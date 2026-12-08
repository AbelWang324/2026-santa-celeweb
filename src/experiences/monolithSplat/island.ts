import { appendScan, clamp, CloudWriter, createCloud, cross, mix, normalize, Particle, randomSource, sub, surfaceRotation, tau } from './cloud';
import type { Quat, Vec3 } from './cloud';

interface Facet {
  a: Vec3;
  ab: Vec3;
  ac: Vec3;
  rotation: Quat;
  shade: (point: Vec3) => number;
  area: number;
}

const identity: Quat = [0, 0, 0, 1];
const sun = normalize([-0.48, 0.78, 0.52]);
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const ground = (x: number, z: number) => {
  const ice = Math.hypot((x - 0.28) / 2.03, (z - 1.72) / 0.94);
  const drift = 0.20 + 0.14 * Math.sin(x * 1.48 + z * 0.55) + 0.085 * Math.sin(z * 2.98 - x * 0.74);
  return mix(0.13, drift, clamp((ice - 0.83) * 2.45));
};

class Sculpture {
  private readonly facets: Facet[] = [];
  private area = 0;

  triangle(a: Vec3, b: Vec3, c: Vec3, tone: number, detail?: (p: Vec3) => number) {
    const ab = sub(b, a);
    const ac = sub(c, a);
    const normal = cross(ab, ac);
    const area = Math.hypot(...normal) * 0.5;
    if (area < 1e-7) return;
    const z = normalize(normal);
    const x = normalize(ab);
    const rotation = surfaceRotation(x, cross(z, x), z);
    const light = 0.64 + Math.max(0, dot(z, sun)) * 0.39;
    this.area += area;
    this.facets.push({ a, ab, ac, rotation, area: this.area, shade: point => (detail ? detail(point) : tone) * light });
  }

  quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, tone: number, detail?: (p: Vec3) => number) {
    this.triangle(a, b, c, tone, detail);
    this.triangle(a, c, d, tone, detail);
  }

  fill(writer: CloudWriter, count: number, random: () => number, width = 1, opacity = 0.96) {
    const spacing = Math.sqrt(this.area / Math.max(1, count)) * width;
    const r2a = 0.7548776662466927;
    const r2b = 0.5698402909980532;
    const seedA = random();
    const seedB = random();
    for (let i = 0; i < count; i++) {
      const area = (i + 0.15 + random() * 0.7) / count * this.area;
      let start = 0;
      let end = this.facets.length - 1;
      while (start < end) {
        const middle = (start + end) >>> 1;
        if (area < this.facets[middle].area) end = middle;
        else start = middle + 1;
      }
      const { a, ab, ac, rotation, shade } = this.facets[start];
      const q1 = (seedA + (i + 1) * r2a) % 1;
      const q2 = (seedB + (i + 1) * r2b) % 1;
      const u = Math.sqrt(q1);
      const v = u * q2;
      const point: Vec3 = [a[0] + ab[0] * (u - v) + ac[0] * v, a[1] + ab[1] * (u - v) + ac[1] * v, a[2] + ab[2] * (u - v) + ac[2] * v];
      const size = spacing * (0.94 + random() * 0.28);
      writer.add(point, [size, size * (0.78 + random() * 0.26), size * 0.24], rotation,
        shade(point) * (0.93 + random() * 0.14), clamp(opacity * (0.92 + random() * 0.08)));
    }
  }
}

function rockAndSnow(writer: CloudWriter, snowCount: number, rockCount: number, random: () => number) {
  const snow = new Sculpture();
  const rock = new Sculpture();
  const facets = 32;
  const outline = Array.from({ length: facets }, (_, i) => {
    const a = i / facets * tau;
    const edge = 1 + Math.sin(3 * a + 0.4) * 0.108 + Math.sin(7 * a) * 0.06 + (random() - 0.5) * 0.115;
    return [Math.cos(a) * edge, Math.sin(a) * edge] as const;
  });
  const top = Array.from({ length: 14 }, (_, row) => outline.map(([x, z], i): Vec3 => {
    const r = row / 13;
    const px = x * r * 5.18;
    const pz = z * r * 2.85;
    return [px, ground(px, pz) + Math.pow(r, 4) * (Math.sin(i * 1.6 + row * 0.35) * 0.2 + 0.03), pz];
  }));
  const rings = [top[13], ...[0.99, 0.84, 0.70, 0.55, 0.39, 0.22, 0.045].map((r, layer) => outline.map(([x, z], i): Vec3 => {
    const level = [-0.35, -0.94, -1.57, -2.22, -2.85, -3.46, -3.95][layer];
    const fault = Math.sin(i * 2.27) * 0.13 + Math.sin(i * 0.71 + layer) * 0.16;
    return [x * (r + fault * r) * 5.18 - layer * 0.032, level + Math.sin(i * 0.88 + layer * 0.38) * (0.30 - layer * 0.026), z * (r + fault * 0.40) * 2.85 - layer * 0.058];
  }))];

  const snowTone = ([x, y, z]: Vec3) => {
    const ice = Math.hypot((x - 0.28) / 2.03, (z - 1.72) / 0.94);
    const grain = Math.sin(z * 157 + x * 1.5) * 0.021 + Math.sin(z * 34 + x * 2) * 0.028;
    const iceTone = 0.085 + grain + 0.23 * Math.exp(-Math.pow((x + 0.12 + z * 0.08) * 3.8, 2)) * clamp((2.7 - z) * 0.5);
    const drift = 0.74 + 0.16 * Math.sin(x * 1.7 + z * 1.8) * Math.sin(z * 2.8) + y * 0.17;
    return mix(iceTone, drift, clamp((ice - 0.92) * 12));
  };
  for (let row = 1; row < top.length; row++) {
    for (let i = 0; i < facets; i++) {
      const next = (i + 1) % facets;
      snow.quad(top[row - 1][i], top[row - 1][next], top[row][next], top[row][i], 0, snowTone);
    }
  }
  for (let row = 1; row < rings.length; row++) {
    for (let i = 0; i < facets; i++) {
      const next = (i + 1) % facets;
      const mineral = (0.31 + random() * 0.32) * (1.07 - row * 0.096);
      const strata = ([x, y, z]: Vec3) => {
        const bands = Math.sin(y * 22.5 - x * 1.3 + z * 1.74 + Math.sin(x * 12) * 0.35);
        const vein = Math.pow(Math.max(0, bands), 12) * (0.2 - row * 0.011);
        const fracture = 0.59 + 0.41 * Math.pow(Math.abs(Math.sin(x * 8.9 - y * 3.15 + z * 5.5)), 0.35);
        return mineral * fracture + vein + (row === 1 ? 0.35 * clamp(y * 2.4 + 0.58) : 0);
      };
      rock.quad(rings[row - 1][i], rings[row - 1][next], rings[row][next], rings[row][i], 0, strata);
    }
  }
  snow.fill(writer, snowCount, random, 1.42, 0.99);
  rock.fill(writer, rockCount, random, 1.56, 0.98);
}

function chapel(writer: CloudWriter, count: number, random: () => number) {
  const walls = new Sculpture();
  const roof = new Sculpture();
  const windows = new Sculpture();
  const front = 0.91;
  const back = -1.47;
  const base = 0.17;
  const eaves = 1.53;
  const ridge = 3.06;
  const left = -0.91;
  const right = 0.91;
  const boards = ([x, y, z]: Vec3) => 0.30 + 0.075 * Math.pow(Math.abs(Math.sin(x * 78 + z * 42)), 2) + Math.sin(y * 43.0) * 0.022;
  const frontWindow = (x: number, lo: number, hi: number, half: number) => {
    const z = front + 0.013;
    windows.quad([x - half, lo, z], [x + half, lo, z], [x + half, hi - half * 2, z], [x - half, hi - half * 2, z], 1.0);
    windows.triangle([x - half, hi - half * 2, z], [x + half, hi - half * 2, z], [x, hi, z], 1.0);
  };
  walls.quad([left, base, front], [right, base, front], [right, eaves, front], [left, eaves, front], 0, boards);
  walls.triangle([left, eaves, front], [right, eaves, front], [0, ridge, front], 0, boards);
  walls.quad([right, base, back], [left, base, back], [left, eaves, back], [right, eaves, back], 0, boards);
  walls.triangle([right, eaves, back], [left, eaves, back], [0, ridge, back], 0, boards);
  walls.quad([right, base, front], [right, base, back], [right, eaves, back], [right, eaves, front], 0, boards);
  walls.quad([left, base, back], [left, base, front], [left, eaves, front], [left, eaves, back], 0, boards);
  const roofSnow = ([x, y, z]: Vec3) => 0.72 + 0.13 * Math.pow(Math.abs(Math.cos(z * 8 + x * 11)), 3) + 0.15 * clamp(y - 2.05);
  for (const sign of [-1, 1]) {
    const a: Vec3 = [0, ridge + 0.05, front + 0.15];
    const b: Vec3 = [0, ridge + 0.05, back - 0.11];
    const c: Vec3 = [sign * 1.08, eaves - 0.11, back - 0.11];
    const d: Vec3 = [sign * 1.08, eaves - 0.11, front + 0.15];
    if (sign > 0) roof.quad(d, c, b, a, 0, roofSnow);
    else roof.quad(a, b, c, d, 0, roofSnow);
    roof.quad(d, a, [0, ridge - 0.01, front + 0.15], [sign * 1.08, eaves - 0.18, front + 0.15], 0.91);
  }
  frontWindow(-0.34, 0.65, 1.75, 0.047);
  frontWindow(0.34, 0.65, 1.75, 0.047);
  frontWindow(0, 1.47, 2.30, 0.062);
  for (const x of [left - 0.013, right + 0.013]) {
    for (const z of [0.37, -0.24, -0.85]) {
      const low = 0.63;
      const high = 1.35;
      const a: Vec3 = [x, low, z + 0.06];
      const b: Vec3 = [x, low, z - 0.06];
      const c: Vec3 = [x, high - 0.13, z - 0.06];
      const d: Vec3 = [x, high - 0.13, z + 0.06];
      const tip: Vec3 = [x, high, z];
      windows.quad(a, b, c, d, 1);
      windows.triangle(d, c, tip, 1);
    }
  }
  const tower = (y: number, width: number): Vec3[] => [[-width, y, 0.38 + width], [width, y, 0.38 + width], [width, y, 0.38 - width], [-width, y, 0.38 - width]];
  const shaft = tower(2.63, 0.31);
  const cap = tower(3.75, 0.22);
  const bell = tower(3.62, 0.27);
  const tip: Vec3 = [0, 5.47, 0.38];
  for (let i = 0; i < 4; i++) {
    const next = (i + 1) % 4;
    walls.quad(shaft[i], shaft[next], bell[next], bell[i], 0.60);
    roof.quad(bell[i], bell[next], cap[next], cap[i], 0.85);
    roof.triangle(cap[i], cap[next], tip, i === 0 ? 0.96 : 0.69);
  }
  windows.quad([-0.044, 3.08, 0.667], [0.044, 3.08, 0.667], [0.044, 3.47, 0.657], [-0.044, 3.47, 0.657], 1);
  windows.triangle([-0.044, 3.47, 0.657], [0.044, 3.47, 0.657], [0, 3.56, 0.655], 1);
  const wallCount = Math.floor(count * 0.43);
  const roofCount = Math.floor(count * 0.48);
  walls.fill(writer, wallCount, random, 1.48, 0.99);
  roof.fill(writer, roofCount, random, 1.54, 1.0);
  windows.fill(writer, count - roofCount - wallCount, random, 1.68, 1.0);
}

function pines(writer: CloudWriter, count: number, random: () => number) {
  const grove = new Sculpture();
  const trees = [
    [-3.88, 0.31, 1.35], [-2.92, 0.62, 2.13], [-2.14, 0.11, 2.39], [-3.26, -1.04, 1.73], [-1.8, -1.53, 1.36],
    [1.7, -1.60, 1.44], [2.57, -0.62, 2.03], [3.33, 0.27, 2.24], [4.21, 0.37, 1.49], [2.62, 1.2, 1.24], [3.28, -1.16, 1.33],
  ];
  for (const [x, z, height] of trees) {
    const y = ground(x, z) - 0.05;
    const lean = (random() - 0.47) * height * 0.12;
    const layers = 9;
    const forks = 12;
    for (let layer = 0; layer < layers; layer++) {
      const level = layer / layers;
      const span = (1 - level) * height * (0.25 + random() * 0.055);
      const cy = y + 0.13 + level * (height - 0.12);
      const peak: Vec3 = [x + lean * (level + 0.16), cy + Math.min(height * 0.25, height * (1 - level)), z];
      const skirt = Array.from({ length: forks }, (_, n): Vec3 => {
        const angle = n / forks * tau + layer * 0.91;
        const length = span * (0.67 + random() * 0.49) * (n % 2 === 0 ? 1 : 0.72);
        return [x + Math.cos(angle) * length + lean * level, cy + (random() - 0.58) * span * 0.49, z + Math.sin(angle) * length];
      });
      for (let i = 0; i < forks; i++) {
        const a = skirt[i];
        const b = skirt[(i + 1) % forks];
        const fork = 0.12 + random() * 0.17;
        grove.triangle(peak, b, a, 0, ([px, py, pz]) => {
          const frost = clamp((py - cy) / (height * 0.17));
          const needles = Math.pow(Math.abs(Math.sin(px * 75 + py * 52 - pz * 66)), 3.8);
          return fork + (0.15 + frost * 0.25) * needles + (i % 3 === 0 ? 0.18 : 0);
        });
        grove.triangle([x + lean * level, cy - 0.13, z], a, b, 0.10 + random() * 0.10);
      }
    }
  }
  grove.fill(writer, count, random, 1.72, 0.96);
}

function atmosphere(writer: CloudWriter, count: number, random: () => number) {
  const erosion = Math.floor(count * 0.81);
  const snowEnd = Math.floor(count * 0.95);
  for (let i = 0; i < erosion; i++) {
    const slip = Math.pow(random(), 1.12);
    const turn = (i % 3) * tau / 3 + random() * 1.5 + slip * 5.45;
    const leeward = random() < 0.40;
    const radius = (leeward ? 0.51 + random() * 0.86 : 0.58 + random() * 0.84) + slip * 1.15;
    const x = Math.cos(turn) * radius + slip * (3.0 + random() * 1.75) + (leeward ? 3.58 : 0.15);
    const y = (leeward ? -0.38 : -3.03) - slip * (leeward ? 2.7 : 1.45) + Math.sin(turn) * 0.53 - random() * 0.48;
    const z = Math.sin(turn) * radius * 0.68 + Math.cos(slip * 7.1) * 0.19;
    const fleck = random() < 0.065;
    const width = fleck ? 0.043 + random() * 0.076 : 0.009 + Math.pow(random(), 3.4) * 0.047;
    const tilt = 0.22 * Math.sin(turn) - slip * 0.34;
    writer.add([x, y, z], [width * 1.58, width * 0.43, width * 0.66], [0, 0, Math.sin(tilt), Math.cos(tilt)],
      mix(0.29, 0.96, Math.pow(random(), 1.49)), (0.18 + random() * (fleck ? 0.49 : 0.37)) * (1 - slip * 0.57), Particle.Erosion);
  }
  for (let i = erosion; i < snowEnd; i++) {
    const width = 0.006 + Math.pow(random(), 4) * 0.022;
    writer.add([(random() - 0.5) * 21, random() * 15 - 7.5, (random() - 0.53) * 14],
      [width * 0.7, width * 1.34, width * 0.67], identity, 0.39 + random() * 0.52, 0.12 + random() * 0.29, Particle.Snow);
  }
  for (let i = snowEnd; i < count; i++) {
    const reflection = i % 3 === 0;
    const spread = Math.pow(random(), 1.7) * 0.63;
    const turn = random() * tau;
    const point: Vec3 = reflection
      ? [(random() - 0.5) * 0.7, 0.14, 1.09 + random() * 1.42]
      : [Math.cos(turn) * spread, 5.37 + Math.sin(turn) * spread, 0.39 + (random() - 0.5) * 0.36];
    writer.add(point, reflection ? [0.018 + random() * 0.095, 0.004, 0.012] : [0.055, 0.066, 0.032], identity,
      0.66 + random() * 0.30, reflection ? 0.075 : 0.012 * (1 - spread), Particle.Halo);
  }
}

export function buildIsland(total: number) {
  const cloud = createCloud(total);
  const random = randomSource(141224);
  const writer = new CloudWriter(cloud, random);
  const snow = Math.floor(cloud.subjectCount * 0.23);
  const rock = Math.floor(cloud.subjectCount * 0.32);
  const church = Math.floor(cloud.subjectCount * 0.185);
  const trees = Math.floor(cloud.subjectCount * 0.195);
  rockAndSnow(writer, snow, rock, random);
  chapel(writer, church, random);
  pines(writer, trees, random);
  atmosphere(writer, cloud.subjectCount - writer.cursor, random);
  appendScan(writer);
  return cloud;
}
