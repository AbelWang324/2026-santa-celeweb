import { addSplat, makeCloud, normalizedRotation, seededRandom, upright } from './cloud';
import type { Rotation, SplatCloud, Vec3 } from './cloud';

export interface Scan {
  cloud: SplatCloud;
  sourceCount: number;
}

const SH_DC = 0.28209479177387814;
const typeNames = {
  char: 'int8', int8: 'int8', uchar: 'uint8', uint8: 'uint8',
  short: 'int16', int16: 'int16', ushort: 'uint16', uint16: 'uint16',
  int: 'int32', int32: 'int32', uint: 'uint32', uint32: 'uint32',
  float: 'float32', float32: 'float32', double: 'float64', float64: 'float64',
} as const;
type Scalar = (typeof typeNames)[keyof typeof typeNames];

const scalarBytes: Record<Scalar, number> = {
  int8: 1, uint8: 1, int16: 2, uint16: 2, int32: 4, uint32: 4, float32: 4, float64: 8,
};

interface Property {
  name: string;
  type: Scalar;
  list?: Scalar;
}

interface Element {
  name: string;
  count: number;
  properties: Property[];
}

function scalarType(name: string): Scalar {
  if (!Object.prototype.hasOwnProperty.call(typeNames, name)) throw new Error('Unsupported PLY property type.');
  return typeNames[name as keyof typeof typeNames];
}

function binaryValue(view: DataView, offset: number, type: Scalar, littleEndian: boolean): number {
  switch (type) {
    case 'int8': return view.getInt8(offset);
    case 'uint8': return view.getUint8(offset);
    case 'int16': return view.getInt16(offset, littleEndian);
    case 'uint16': return view.getUint16(offset, littleEndian);
    case 'int32': return view.getInt32(offset, littleEndian);
    case 'uint32': return view.getUint32(offset, littleEndian);
    case 'float32': return view.getFloat32(offset, littleEndian);
    case 'float64': return view.getFloat64(offset, littleEndian);
  }
}

function readBounds(cloud: SplatCloud) {
  // Use robust bounds for framing since scans often contain a few very distant floaters.
  const sampleSize = Math.min(4096, cloud.count);
  const lower: Vec3 = [0, 0, 0];
  const upper: Vec3 = [0, 0, 0];
  for (let axis = 0; axis < 3; axis++) {
    const values = Float32Array.from({ length: sampleSize }, (_, i) =>
      cloud.position[Math.floor(i * cloud.count / sampleSize) * 4 + axis]).sort();
    const margin = Math.floor(sampleSize * 0.006);
    lower[axis] = values[margin];
    upper[axis] = values[sampleSize - 1 - margin];
  }
  return { lower, upper };
}

function frameCloud(cloud: SplatCloud) {
  if (cloud.count === 0) throw new Error('The scan contains no visible points.');
  const { lower, upper } = readBounds(cloud);
  const span: Vec3 = [upper[0] - lower[0], upper[1] - lower[1], upper[2] - lower[2]];
  const extent = Math.max(...span);
  const gain = extent > 1e-12 ? 6.15 / extent : 1;
  const center: Vec3 = lower.map((value, axis) => value + span[axis] / 2) as Vec3;
  const volumetric = span.filter(value => value > extent * 0.1).length > 2;
  const fallback = Math.max(0.007, Math.min(0.34, 3.65 / cloud.count ** (volumetric ? 0.40 : 0.50)));
  for (let index = 0; index < cloud.count * 4; index += 4) {
    for (let axis = 0; axis < 3; axis++) {
      cloud.position[index + axis] = Math.max(-1800, Math.min(1800, (cloud.position[index + axis] - center[axis]) * gain));
      const standardDeviation = cloud.scale[index + axis] * gain;
      cloud.scale[index + axis] = Number.isFinite(standardDeviation) && standardDeviation > 0
        ? Math.max(0.00005, Math.min(24, standardDeviation)) : fallback;
    }
  }
}

function makeSampler(total: number, limit: number) {
  const step = Math.max(1, total / limit);
  const random = seededRandom(732);
  let slot = 0;
  let next = step === 1 ? 0 : Math.floor(random() * step);
  return {
    current: () => next,
    advance: () => {
      slot++;
      next = step === 1 ? slot : Math.max(next + 1, Math.floor((slot + random()) * step));
    },
  };
}

function parseSplat(buffer: ArrayBuffer, limit: number): Scan {
  const bytes = 32;
  if (buffer.byteLength === 0 || buffer.byteLength % bytes !== 0) {
    throw new Error('Invalid .splat file. Each Gaussian must occupy 32 bytes.');
  }
  const sourceCount = buffer.byteLength / bytes;
  const cloud = makeCloud(Math.min(sourceCount, limit));
  const view = new DataView(buffer);
  const sampler = makeSampler(sourceCount, limit);
  const random = seededRandom(424);
  const coverage = Math.min(2.2, Math.sqrt(sourceCount / cloud.position.length * 4));
  for (let i = 0; i < cloud.position.length / 4; i++) {
    const offset = sampler.current() * bytes;
    if (offset >= buffer.byteLength) break;
    sampler.advance();
    const point: Vec3 = [view.getFloat32(offset, true), view.getFloat32(offset + 4, true), view.getFloat32(offset + 8, true)];
    const alpha = view.getUint8(offset + 27);
    if (!point.every(Number.isFinite) || alpha === 0) continue;
    const radii: Vec3 = [view.getFloat32(offset + 12, true) * coverage,
      view.getFloat32(offset + 16, true) * coverage, view.getFloat32(offset + 20, true) * coverage];
    const rotation = normalizedRotation(view.getUint8(offset + 29) - 128, view.getUint8(offset + 30) - 128,
      view.getUint8(offset + 31) - 128, view.getUint8(offset + 28) - 128);
    addSplat(cloud, point, radii, rotation, [view.getUint8(offset + 24), view.getUint8(offset + 25), view.getUint8(offset + 26)],
      alpha / 255, undefined, random());
  }
  frameCloud(cloud);
  return { cloud, sourceCount };
}

function plyHeader(buffer: ArrayBuffer) {
  const raw = new TextDecoder().decode(new Uint8Array(buffer, 0, Math.min(1_048_576, buffer.byteLength)));
  const match = /(?:^|\r?\n)end_header[ \t]*\r?\n/.exec(raw);
  if (!match || !/^ply\r?\n/.test(raw)) throw new Error('Invalid PLY header.');
  const header = raw.slice(0, match.index + match[0].length);
  const offset = new TextEncoder().encode(header).byteLength;
  const elements: Element[] = [];
  let encoding = '';
  for (const line of header.split(/\r?\n/)) {
    const [kind, field, first, second, third] = line.trim().split(/\s+/);
    if (kind === 'format') encoding = field;
    if (kind === 'element') {
      const count = Number(first);
      if (!Number.isSafeInteger(count) || count < 0) throw new Error('Invalid PLY element count.');
      elements.push({ name: field, count, properties: [] });
    }
    if (kind === 'property') {
      const element = elements[elements.length - 1];
      if (!element) throw new Error('Invalid PLY property declaration.');
      element.properties.push(field === 'list'
        ? { name: third, type: scalarType(second), list: scalarType(first) }
        : { name: first, type: scalarType(field) });
    }
  }
  if (encoding !== 'ascii' && encoding !== 'binary_little_endian' && encoding !== 'binary_big_endian') {
    throw new Error('Unknown PLY encoding.');
  }
  return { elements, encoding, offset };
}

function readVertices(
  buffer: ArrayBuffer, header: ReturnType<typeof plyHeader>,
  sampler: ReturnType<typeof makeSampler>, receive: (values: Float64Array) => void,
) {
  const { encoding, elements } = header;
  const view = new DataView(buffer);
  let offset = header.offset;
  const littleEndian = encoding === 'binary_little_endian';
  const ascii = encoding === 'ascii' ? new TextDecoder().decode(new Uint8Array(buffer, offset)) : null;
  const tokens = /\S+/g;
  function read(type: Scalar) {
    if (ascii !== null) {
      const token = tokens.exec(ascii);
      if (!token) throw new Error('Incomplete ASCII PLY data.');
      return Number(token[0]);
    }
    const value = binaryValue(view, offset, type, littleEndian);
    offset += scalarBytes[type];
    return value;
  }
  function skip(count: number, type: Scalar) {
    if (!Number.isSafeInteger(count) || count < 0 || count > buffer.byteLength) throw new Error('Invalid PLY list length.');
    if (ascii === null) {
      offset += count * scalarBytes[type];
      if (offset > buffer.byteLength) throw new Error('Incomplete binary PLY list.');
      return;
    }
    for (let i = 0; i < count; i++) read(type);
  }
  for (const element of elements) {
    const vertex = element.name === 'vertex';
    const values = new Float64Array(element.properties.length);
    const byteStride = ascii === null && element.properties.every(property => !property.list)
      ? element.properties.reduce((sum, property) => sum + scalarBytes[property.type], 0) : 0;
    if (element.count > 0 && !element.properties.length) throw new Error('PLY element has no properties.');
    if (byteStride && element.count * byteStride > buffer.byteLength - offset) throw new Error('Incomplete binary PLY data.');
    if (!vertex && byteStride) {
      offset += element.count * byteStride;
      continue;
    }
    const start = offset;
    for (let i = 0; i < element.count; i++) {
      if (vertex && byteStride) {
        i = sampler.current();
        if (i >= element.count) break;
        offset = start + i * byteStride;
      }
      const selected = vertex && i === sampler.current();
      for (let p = 0; p < element.properties.length; p++) {
        const property = element.properties[p];
        if (property.list) skip(read(property.list), property.type);
        else values[p] = read(property.type);
      }
      if (selected) {
        receive(values);
        sampler.advance();
      }
    }
    if (vertex) break;
  }
}

function parsePly(buffer: ArrayBuffer, limit: number): Scan {
  const header = plyHeader(buffer);
  const vertex = header.elements.find(element => element.name === 'vertex');
  if (!vertex?.count || vertex.count > buffer.byteLength) throw new Error('No valid vertices in this PLY file.');
  const fields = new Map(vertex.properties.flatMap((property, index) => property.list ? [] : [[property.name, index] as const]));
  const find = (...names: string[]) => names.map(name => fields.get(name)).find(index => index !== undefined) ?? -1;
  const x = find('x'), y = find('y'), z = find('z');
  if (Math.min(x, y, z) < 0) throw new Error('PLY vertices must contain x, y and z coordinates.');
  const red = find('red', 'r', 'diffuse_red'), green = find('green', 'g', 'diffuse_green'), blue = find('blue', 'b', 'diffuse_blue');
  const dc0 = find('f_dc_0'), dc1 = find('f_dc_1'), dc2 = find('f_dc_2');
  const sx = find('scale_0'), sy = find('scale_1'), sz = find('scale_2');
  const rw = find('rot_0'), rx = find('rot_1'), ry = find('rot_2'), rz = find('rot_3');
  const opacity = find('opacity'), alpha = find('alpha', 'a');
  const gaussian = Math.min(sx, sy, sz) >= 0;
  const sourceCount = vertex.count;
  const cloud = makeCloud(Math.min(sourceCount, limit));
  const coverage = Math.min(2.2, Math.sqrt(sourceCount / cloud.position.length * 4));
  const random = seededRandom(523);

  function colorChannel(values: Float64Array, index: number, fallback: number) {
    if (index < 0 || !Number.isFinite(values[index])) return fallback;
    const type = vertex!.properties[index].type;
    if (type === 'uint16') return values[index] / 257;
    if ((type === 'float32' || type === 'float64') && values[index] <= 1) return values[index] * 255;
    return values[index];
  }

  readVertices(buffer, header, makeSampler(sourceCount, limit), values => {
    const point: Vec3 = [values[x], values[y], values[z]];
    const transparency = opacity >= 0
      ? gaussian ? 1 / (1 + Math.exp(-values[opacity])) : values[opacity] > 1 ? values[opacity] / 255 : values[opacity]
      : colorChannel(values, alpha, 255) / 255;
    if (!point.every(value => Number.isFinite(Math.fround(value))) || !Number.isFinite(transparency) || transparency <= 0.002) return;
    const radii: Vec3 = gaussian
      ? [Math.exp(values[sx]) * coverage, Math.exp(values[sy]) * coverage, Math.exp(values[sz]) * coverage] : [0, 0, 0];
    const rotation: Rotation = Math.min(rw, rx, ry, rz) >= 0
      ? normalizedRotation(values[rx], values[ry], values[rz], values[rw]) : upright;
    const color: Vec3 = Math.min(dc0, dc1, dc2) >= 0
      ? [(0.5 + SH_DC * values[dc0]) * 255, (0.5 + SH_DC * values[dc1]) * 255, (0.5 + SH_DC * values[dc2]) * 255]
      : [colorChannel(values, red, 207), colorChannel(values, green, 194), colorChannel(values, blue, 174)];
    addSplat(cloud, point, radii, rotation, color, transparency, undefined, random());
  });
  frameCloud(cloud);
  return { cloud, sourceCount };
}

export function parseScan(name: string, buffer: ArrayBuffer, limit: number): Scan {
  if (/\.splat$/i.test(name)) return parseSplat(buffer, limit);
  if (/\.ply$/i.test(name)) return parsePly(buffer, limit);
  throw new Error('Choose a .splat or .ply file.');
}
