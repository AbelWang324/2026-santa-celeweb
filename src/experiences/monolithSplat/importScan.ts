import { appendScan, clamp, CloudWriter, createCloud, randomSource, unitQuaternion } from './cloud';
import type { Quat, Vec3 } from './cloud';

interface Sample {
  point: Vec3;
  axes?: Vec3;
  rotation?: Quat;
  light: number;
  opacity: number;
}

const luminance = (r: number, g: number, b: number) => clamp(0.2126 * r + 0.7152 * g + 0.0722 * b);
const halide = (value: number) => clamp((value - 0.5) * 1.31 + 0.53, 0.023, 1);
const sigmoid = (value: number) => 1 / (1 + Math.exp(-value));
const identity: Quat = [0, 0, 0, 1];

function readSplat(buffer: ArrayBuffer, limit: number): Sample[] {
  if (!buffer.byteLength || buffer.byteLength % 32) throw new Error('A .splat file must contain complete 32-byte records.');
  const view = new DataView(buffer);
  const rows = buffer.byteLength / 32;
  const count = Math.min(limit, rows);
  return Array.from({ length: count }, (_, i) => {
    const offset = Math.floor(i * rows / count) * 32;
    return {
      point: [view.getFloat32(offset, true), view.getFloat32(offset + 4, true), view.getFloat32(offset + 8, true)],
      axes: [view.getFloat32(offset + 12, true), view.getFloat32(offset + 16, true), view.getFloat32(offset + 20, true)],
      light: luminance(view.getUint8(offset + 24) / 255, view.getUint8(offset + 25) / 255, view.getUint8(offset + 26) / 255),
      opacity: view.getUint8(offset + 27) / 255,
      rotation: unitQuaternion(view.getUint8(offset + 29) - 128, view.getUint8(offset + 30) - 128,
        view.getUint8(offset + 31) - 128, view.getUint8(offset + 28) - 128),
    };
  });
}

type Scalar = [size: number, read: (view: DataView, offset: number, little: boolean) => number];
const signedByte: Scalar = [1, (v, o) => v.getInt8(o)];
const byte: Scalar = [1, (v, o) => v.getUint8(o)];
const short: Scalar = [2, (v, o, l) => v.getInt16(o, l)];
const ushort: Scalar = [2, (v, o, l) => v.getUint16(o, l)];
const int: Scalar = [4, (v, o, l) => v.getInt32(o, l)];
const uint: Scalar = [4, (v, o, l) => v.getUint32(o, l)];
const float: Scalar = [4, (v, o, l) => v.getFloat32(o, l)];
const double: Scalar = [8, (v, o, l) => v.getFloat64(o, l)];
const scalars: Record<string, Scalar> = {
  char: signedByte, int8: signedByte, uchar: byte, uint8: byte, short, int16: short, ushort, uint16: ushort,
  int, int32: int, uint, uint32: uint, float, float32: float, double, float64: double,
};

interface Property {
  name: string;
  scalar: Scalar;
  list?: Scalar;
}

interface Element {
  name: string;
  count: number;
  properties: Property[];
}

function readHeader(buffer: ArrayBuffer) {
  const prefix = new TextDecoder().decode(new Uint8Array(buffer, 0, Math.min(buffer.byteLength, 262144)));
  const end = /^end_header[ \t]*\r?\n/m.exec(prefix);
  if (!end || !/^ply\r?\n/.test(prefix)) throw new Error('The PLY header is missing or incomplete.');
  const header = prefix.slice(0, end.index + end[0].length);
  const offset = new TextEncoder().encode(header).byteLength;
  const elements: Element[] = [];
  let format = '';
  for (const line of header.split(/\r?\n/)) {
    const [keyword, a, b, c, d] = line.trim().split(/\s+/);
    if (keyword === 'format') format = a;
    if (keyword === 'element') {
      const count = Number(b);
      if (!Number.isSafeInteger(count) || count < 0) throw new Error('The PLY contains an invalid element count.');
      elements.push({ name: a, count, properties: [] });
    }
    if (keyword === 'property') {
      const scalar = scalars[a === 'list' ? c : a];
      const list = a === 'list' ? scalars[b] : undefined;
      const element = elements[elements.length - 1];
      if (!scalar || (a === 'list' && !list) || !element) throw new Error('The PLY uses an unsupported property type.');
      element.properties.push({ scalar, name: a === 'list' ? d : b, list });
    }
  }
  if (!['ascii', 'binary_little_endian', 'binary_big_endian'].includes(format)) throw new Error('The PLY encoding is unsupported.');
  return { elements, format, offset };
}

function decodeVertex(properties: Property[]) {
  const index = (name: string) => properties.findIndex(property => property.name === name && !property.list);
  const xyz = ['x', 'y', 'z'].map(index);
  if (xyz.some(i => i < 0)) throw new Error('The PLY has no x, y, z vertex coordinates.');
  const rgb = ['red', 'green', 'blue'].map((name, i) => index(name) >= 0 ? index(name) : index(['r', 'g', 'b'][i]));
  const dc = ['f_dc_0', 'f_dc_1', 'f_dc_2'].map(index);
  const logScale = ['scale_0', 'scale_1', 'scale_2'].map(index);
  const rotation = ['rot_0', 'rot_1', 'rot_2', 'rot_3'].map(index);
  const opacity = index('opacity');
  const alpha = index('alpha');
  const channel = (values: Float64Array, i: number) => {
    const value = values[i];
    const type = properties[i].scalar;
    if (type === byte || type === signedByte) return value / 255;
    if (type === ushort) return value / 65535;
    return value > 1 ? value / 255 : value;
  };
  const hasDc = dc.every(i => i >= 0);
  const hasRgb = rgb.every(i => i >= 0);
  const hasScale = logScale.every(i => i >= 0);
  const hasRotation = rotation.every(i => i >= 0);
  return (values: Float64Array): Sample => {
    let light = 0.78;
    if (hasDc) light = 0.5 + 0.2820947918 * (0.2126 * values[dc[0]] + 0.7152 * values[dc[1]] + 0.0722 * values[dc[2]]);
    if (!hasDc && hasRgb) light = luminance(...rgb.map(i => channel(values, i)) as Vec3);
    return {
      point: xyz.map(i => values[i]) as Vec3,
      axes: hasScale ? logScale.map(i => Math.exp(clamp(values[i], -30, 30))) as Vec3 : undefined,
      rotation: hasRotation ? unitQuaternion(values[rotation[1]], values[rotation[2]], values[rotation[3]], values[rotation[0]]) : undefined,
      light,
      opacity: opacity >= 0 ? (hasScale || hasDc ? sigmoid(values[opacity]) : channel(values, opacity)) : alpha >= 0 ? channel(values, alpha) : 0.89,
    };
  };
}

function readPly(buffer: ArrayBuffer, limit: number): Sample[] {
  const { elements, format, offset } = readHeader(buffer);
  const view = new DataView(buffer);
  const little = format === 'binary_little_endian';
  const ascii = format === 'ascii' ? new TextDecoder().decode(new Uint8Array(buffer, offset)) : null;
  const tokens = /\S+/g;
  let cursor = offset;
  const read = (scalar: Scalar) => {
    if (ascii !== null) {
      const token = tokens.exec(ascii);
      if (!token) throw new Error('The PLY vertex data is incomplete.');
      return Number(token[0]);
    }
    const value = scalar[1](view, cursor, little);
    cursor += scalar[0];
    return value;
  };
  for (const element of elements) {
    const vertex = element.name === 'vertex';
    const decode = vertex ? decodeVertex(element.properties) : null;
    const count = Math.min(element.count, limit);
    const stride = ascii === null && element.properties.every(property => !property.list)
      ? element.properties.reduce((sum, property) => sum + property.scalar[0], 0) : 0;
    if (stride && cursor + element.count * stride > buffer.byteLength) throw new Error('The PLY element data is incomplete.');
    if (stride && !decode) {
      cursor += element.count * stride;
      continue;
    }
    const start = cursor;
    const samples: Sample[] = [];
    const fields = new Float64Array(element.properties.length);
    const rows = stride && decode ? count : element.count;
    for (let row = 0; row < rows; row++) {
      const wanted = decode !== null && (stride > 0 || row === Math.floor(samples.length * element.count / count));
      if (stride) cursor = start + Math.floor(row * element.count / count) * stride;
      for (const [field, property] of element.properties.entries()) {
        if (property.list) {
          const length = read(property.list);
          if (!Number.isSafeInteger(length) || length < 0) throw new Error('The PLY contains an invalid list length.');
          if (ascii === null) {
            cursor += length * property.scalar[0];
            if (cursor > buffer.byteLength) throw new Error('The PLY list data is incomplete.');
          } else {
            for (let i = 0; i < length; i++) read(property.scalar);
          }
        } else {
          fields[field] = read(property.scalar);
        }
      }
      if (wanted) samples.push(decode(fields));
    }
    if (vertex) return samples;
  }
  throw new Error('The PLY has no vertex element.');
}

export function importScan(name: string, buffer: ArrayBuffer, limit: number) {
  const ext = name.slice(name.lastIndexOf('.') + 1).toLowerCase();
  if (ext !== 'ply' && ext !== 'splat') throw new Error('Choose a .splat or .ply file.');
  const samples = (ext === 'splat' ? readSplat : readPly)(buffer, limit)
    .filter(sample => sample.point.every(Number.isFinite) && Number.isFinite(sample.opacity) && sample.opacity > 0.001);
  if (!samples.length) throw new Error('The file contains no visible, valid splats.');
  const span: Vec3 = [0, 0, 0];
  const origin: Vec3 = [0, 0, 0];
  for (let axis = 0; axis < 3; axis++) {
    const values = Float64Array.from(samples, sample => sample.point[axis]).sort();
    const cut = samples.length >= 600 ? Math.floor((samples.length - 1) * 0.0025) : 0;
    const low = values[cut];
    const high = values[values.length - 1 - cut];
    span[axis] = high - low;
    origin[axis] = low * 0.5 + high * 0.5;
  }
  const extent = Math.max(...span);
  const fit = Number.isFinite(extent) && extent > 1e-12 ? 8.8 / extent : 1;
  const fallback = clamp(7 / Math.sqrt(samples.length), 0.014, 0.18);
  const cloud = createCloud(samples.length);
  cloud.center = [0, 0, 0];
  cloud.scanRadius = clamp(Math.hypot(span[0] * fit, span[2] * fit) * 0.57, 1.8, 7.3);
  const halfHeight = clamp(span[1] * fit * 0.5 + 0.5, 0.9, 5.3);
  cloud.yRange = [-halfHeight, halfHeight];
  const writer = new CloudWriter(cloud, randomSource(2424));
  for (const sample of samples) {
    const point = sample.point.map((value, axis) => clamp((value - origin[axis]) * fit, -1e5, 1e5)) as Vec3;
    const shape: Vec3 = sample.axes?.every(axis => Number.isFinite(axis) && axis > 0)
      ? sample.axes.map(axis => clamp(axis * fit, 0.00005, 6)) as Vec3 : [fallback, fallback * 0.82, fallback * 0.71];
    writer.add(point, shape, sample.rotation ?? identity, halide(Number.isFinite(sample.light) ? sample.light : 0.78), sample.opacity);
  }
  appendScan(writer);
  return cloud;
}
