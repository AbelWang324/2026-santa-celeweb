import { addSplat, makeCloud, Motion, normalizedRotation, seededRandom, upright } from './cloud';
import type { Rotation, SplatCloud, Vec3 } from './cloud';

type Surface = 'wood' | 'stone' | 'cloth' | 'metal' | 'plain';
type Space = (point: Vec3) => Vec3;
type Tone = (point: Vec3) => Vec3;

const COUNT = 132_000;
const TAU = Math.PI * 2;
const identity: Space = point => point;
const fireLight: Vec3 = [-2.32, 0.65, 0.13];
const windowLight: Vec3 = [1.73, 2.45, -2.04];
const pineLight: Vec3 = [-0.68, 2.1, -0.94];
const tableLight: Vec3 = [0.52, 1.24, 1.1];
export const treeStar: Vec3 = [-0.69, 4.12, -1.04];

const gold: Vec3 = [255, 190, 96];
const cream: Vec3 = [255, 226, 172];
const walnut: Vec3 = [127, 76, 43];
const darkWood: Vec3 = [93, 51, 30];
const oldGold: Vec3 = [191, 131, 56];

function mix(a: Vec3, b: Vec3, t: number): Vec3 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function tint(color: Vec3, factor: number): Vec3 {
  return [color[0] * factor, color[1] * factor, color[2] * factor];
}

function azimuth(angle: number): Rotation {
  return [0, Math.sin(angle / 2), 0, Math.cos(angle / 2)];
}

function multiply(a: Rotation, b: Rotation): Rotation {
  const [x, y, z, w] = a;
  const [i, j, k, l] = b;
  return [w * i + x * l + y * k - z * j, w * j - x * k + y * l + z * i,
    w * k + x * j - y * i + z * l, w * l - x * i - y * j - z * k];
}

function needleRotation(dx: number, dy: number, dz: number): Rotation {
  const length = Math.hypot(dx, dy, dz);
  if (dx / length < -0.99999) return [0, 1, 0, 0];
  return normalizedRotation(0, -dz, dy, length + dx);
}

function light(point: Vec3, normal: Vec3, source: Vec3, reach: number) {
  const dx = source[0] - point[0];
  const dy = source[1] - point[1];
  const dz = source[2] - point[2];
  const distance = Math.hypot(dx, dy, dz);
  return Math.max(0, (dx * normal[0] + dy * normal[1] + dz * normal[2]) / Math.max(0.01, distance))
    / (1 + distance * distance / reach);
}

class Cabin {
  readonly cloud = makeCloud(COUNT);
  readonly random = seededRandom(70224);
  space: Space = identity;
  turn = 0;

  range(min: number, max: number) {
    return min + this.random() * (max - min);
  }

  paint(point: Vec3, normal: Vec3, base: Vec3, surface: Surface) {
    const [x, y, z] = point;
    const grain = surface === 'wood'
      ? 0.95 + 0.065 * Math.sin(z * 89 + y * 137 + Math.sin(x * 5 + y * 8) * 2.8)
        + 0.055 * Math.sin(z * 22 + y * 53 + Math.sin(x * 2) * 2)
      : surface === 'stone'
        ? 0.94 + 0.09 * Math.sin(x * 21 - z * 15 + Math.sin(y * 14) * 3)
        : surface === 'cloth' ? 0.95 + 0.07 * Math.sin(x * 103) * Math.sin(z * 117) : 1;
    const flame = light(point, normal, fireLight, 1.55);
    const glass = light(point, normal, windowLight, 2.3);
    const candles = light(point, normal, tableLight, 0.64);
    const pine = light(point, normal, pineLight, 1.1);
    const cavity = Math.min(1, 0.82 + Math.max(0, y) * 0.26);
    const soft = (normal[1] * 0.17 + normal[2] * 0.1 + normal[0] * 0.06 + 0.79) * cavity;
    const variation = grain * this.range(surface === 'stone' ? 0.76 : 0.88, 1.13);
    const warmth = flame * 0.63 + candles * 0.55 + pine * 0.26;
    const shine = surface === 'metal' ? Math.pow(Math.max(0, normal[1] * 0.46 + normal[2] * 0.77), 6) * 60 : 0;
    return [
      base[0] * variation * (soft + warmth * 0.57 + glass * 0.12) + warmth * 46 + shine,
      base[1] * variation * (soft + warmth * 0.37 + glass * 0.18) + warmth * 25 + shine * 0.71,
      base[2] * variation * (soft + warmth * 0.16 + glass * 0.43) + glass * 20 + shine * 0.44,
    ] as Vec3;
  }

  splat(point: Vec3, radii: Vec3, rotation: Rotation, color: Vec3,
    alpha = 1, motion = Motion.still, phase = this.random()) {
    addSplat(this.cloud, this.space(point), radii,
      this.turn ? multiply(azimuth(this.turn), rotation) : rotation, color, alpha, motion, phase);
  }

  box(center: Vec3, size: Vec3, color: Vec3 | Tone, count: number, surface: Surface = 'plain', bevel = 0) {
    const area = 2 * (size[0] * size[1] + size[1] * size[2] + size[2] * size[0]);
    for (let axis = 0; axis < 3; axis++) {
      const u = (axis + 1) % 3;
      const v = (axis + 2) % 3;
      const faceCount = Math.max(2, Math.round(count * size[u] * size[v] / area));
      const across = Math.max(1, Math.round(Math.sqrt(faceCount * size[u] / size[v])));
      const down = Math.ceil(faceCount / across);
      const sigma = Math.sqrt(size[u] * size[v] / faceCount) * 0.98;
      const rotation: Rotation = axis === 0 ? [0, Math.SQRT1_2, 0, Math.SQRT1_2]
        : axis === 1 ? [Math.SQRT1_2, 0, 0, Math.SQRT1_2] : upright;
      const radii: Vec3 = surface === 'wood' && axis !== 0
        ? [sigma * 1.28, sigma * 0.96, sigma * 0.24] : [sigma * 1.06, sigma * 1.02, sigma * 0.24];
      for (const sign of [-1, 1]) {
        const normal: Vec3 = [0, 0, 0];
        normal[axis] = sign;
        const worldNormal: Vec3 = this.turn ? [normal[2], normal[1], -normal[0]] : normal;
        for (let i = 0; i < across * down; i++) {
          const point = [...center] as Vec3;
          const du = ((i % across + this.range(0.22, 0.78)) / across - 0.5) * size[u];
          const dv = ((Math.floor(i / across) + this.range(0.22, 0.78)) / down - 0.5) * size[v];
          const rim = Math.max(0, bevel - Math.min(size[u] / 2 - Math.abs(du), size[v] / 2 - Math.abs(dv)));
          point[axis] += sign * (size[axis] * 0.5 - rim * 0.65 + this.range(-0.004, 0.004));
          point[u] += du;
          point[v] += dv;
          const base = typeof color === 'function' ? color(point) : color;
          this.splat(point, radii, rotation, this.paint(this.space(point), worldNormal, base, surface), 0.99);
        }
      }
    }
  }

  ellipsoid(center: Vec3, size: Vec3, color: Vec3, count: number, surface: Surface = 'plain') {
    const sigma = Math.sqrt((size[0] * size[1] + size[0] * size[2] + size[1] * size[2]) * 4 / count) * 1.15;
    for (let i = 0; i < count; i++) {
      const y = 1 - 2 * (i + this.random() * 0.5) / count;
      const angle = i * 2.39996323;
      const ring = Math.sqrt(1 - y * y);
      const normal: Vec3 = [Math.cos(angle) * ring, y, Math.sin(angle) * ring];
      const point: Vec3 = [center[0] + size[0] * normal[0], center[1] + size[1] * y, center[2] + size[2] * normal[2]];
      const [x, , z] = normal;
      const rotation = normalizedRotation(-y, x, 0, 1 + z);
      const worldNormal: Vec3 = this.turn ? [z, y, -x] : normal;
      this.splat(point, [sigma, sigma, sigma * 0.3], rotation,
        this.paint(this.space(point), worldNormal, color, surface), 0.98);
    }
  }

  cylinder(center: Vec3, radius: number, height: number, color: Vec3, count: number,
    profile = (_height: number) => 1, surface: Surface = 'plain', lid = true) {
    const sides = Math.floor(count * (lid ? 0.73 : 1));
    const sigma = Math.sqrt(TAU * radius * height / sides) * 1.06;
    for (let i = 0; i < sides; i++) {
      const h = (i + this.random()) / sides;
      const angle = i * 2.39996323;
      const dx = Math.cos(angle);
      const dz = Math.sin(angle);
      const r = radius * profile(h);
      const point: Vec3 = [center[0] + r * dx, center[1] + (h - 0.5) * height, center[2] + r * dz];
      const normal: Vec3 = this.turn ? [dz, 0, -dx] : [dx, 0, dz];
      this.splat(point, [sigma, sigma, sigma * 0.28], azimuth(Math.PI / 2 - angle),
        this.paint(this.space(point), normal, color, surface), 0.99);
    }
    if (!lid) return;
    const topRadius = radius * profile(1);
    const capSigma = topRadius / Math.sqrt(Math.max(1, count - sides)) * 1.38;
    for (let i = sides; i < count; i++) {
      const r = topRadius * Math.sqrt((i - sides + this.random()) / (count - sides));
      const angle = i * 2.39996323;
      const point: Vec3 = [center[0] + Math.cos(angle) * r, center[1] + height * 0.5, center[2] + Math.sin(angle) * r];
      this.splat(point, [capSigma, capSigma, capSigma * 0.22], [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
        this.paint(this.space(point), [0, 1, 0], color, surface));
    }
  }

  strand(from: Vec3, to: Vec3, radius: number, color: Vec3, count: number, alpha = 1) {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const dz = to[2] - from[2];
    const rotation = needleRotation(dx, dy, dz);
    const sigma = Math.max(radius, Math.hypot(dx, dy, dz) / count * 0.72);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      this.splat([from[0] + dx * t, from[1] + dy * t, from[2] + dz * t], [sigma, radius, radius],
        rotation, tint(color, this.range(0.82, 1.16)), alpha);
    }
  }

  glow(point: Vec3, size: number, phase = this.random()) {
    this.splat(point, [size, size * 1.15, size], upright, [255, 239, 191], 0.95, Motion.lights, phase);
    this.splat(point, [size * 3.1, size * 3.7, size * 2.9], upright, gold, 0.23, Motion.lights, phase);
    this.splat(point, [size * 6.4, size * 5.3, size * 5.2], upright, [250, 132, 47], 0.05, Motion.lights, phase);
  }
}

function room(cabin: Cabin) {
  for (let i = 0; i < 15; i++) {
    const z = -2.39 + 0.348 * i;
    const color = tint([157, 101, 61], cabin.range(0.77, 1.22));
    const ends = 3.38 + cabin.range(-0.07, 0.05);
    cabin.box([-0.02, -0.105, z], [ends * 2, 0.215, 0.337], color, 760, 'wood', 0.027);
    if (i % 3 === 1) {
      for (const x of [-3.15, 3.12]) cabin.ellipsoid([x, 0.008, z], [0.022, 0.008, 0.022], [55, 38, 27], 8);
    }
  }
  cabin.box([0, -0.255, 0.06], [6.63, 0.105, 5.10], [82, 49, 33], 1100, 'wood', 0.035);
  for (let i = 0; i < 14; i++) {
    const y = 0.18 + i * 0.334;
    const hue = tint([116, 72, 43], cabin.range(0.80, 1.18));
    const leftEnd = 2.35 + cabin.range(-0.11, 0.14);
    cabin.box([-3.35, y, -0.03], [0.26, 0.316, leftEnd * 2], hue, 440, 'wood', 0.078);
    cabin.box([-0.08, y, -2.42], [6.71 + cabin.range(-0.13, 0.17), 0.316, 0.26], hue, 550, 'wood', 0.072);
  }
  cabin.box([-3.29, 0.14, 0.04], [0.2, 0.22, 4.84], darkWood, 280, 'wood');
  cabin.box([0.03, 0.14, -2.27], [6.56, 0.22, 0.19], darkWood, 330, 'wood');

  cabin.box([0.23, 0.027, 1.09], [4.71, 0.04, 2.9], point => {
    const x = Math.abs(point[0] - 0.23) / 2.355;
    const z = Math.abs(point[2] - 1.09) / 1.45;
    const edge = Math.max(x, z);
    if (edge > 0.96) return [130, 103, 83];
    if (edge > 0.89) return [77, 50, 42];
    if (edge > 0.865) return [179, 132, 93];
    if (edge > 0.78) return Math.sin(x * 49) * Math.cos(z * 46) > 0.09 ? [149, 109, 77] : [100, 64, 54];
    if (edge > 0.756) return [196, 155, 110];
    const medallion = Math.abs(Math.sin(point[0] * 3.3) * Math.sin(point[2] * 5.2));
    return medallion > 0.53 ? [129, 94, 76] : [158, 123, 94];
  }, 4200, 'cloth', 0.025);
  for (const z of [-0.37, 2.55]) {
    for (let i = 0; i < 106; i++) {
      const x = -2.1 + i * 0.044;
      cabin.strand([x, 0.036, z], [x + cabin.range(-0.025, 0.025), 0.033, z + Math.sign(z) * cabin.range(0.05, 0.12)],
        0.007, [159, 128, 99], 3, 0.86);
    }
  }
}

function candle(cabin: Cabin, x: number, y: number, z: number, radius: number, height: number) {
  cabin.cylinder([x, y + height / 2, z], radius, height, [238, 195, 131], 140, h => 1 - h * 0.06);
  cabin.cylinder([x, y + height + 0.002, z], radius * 0.55, 0.006, [255, 205, 121], 32);
  cabin.strand([x, y + height, z], [x, y + height + 0.031, z], 0.007, [80, 48, 25], 3);
  cabin.splat([x, y + height + 0.062, z], [0.017, 0.033, 0.017], upright, [255, 231, 153], 0.92, Motion.lights);
  cabin.splat([x, y + height + 0.067, z], [0.052, 0.081, 0.055], upright, [255, 149, 61], 0.26, Motion.lights);
  cabin.splat([x, y + height + 0.067, z], [0.14, 0.19, 0.13], upright, [255, 126, 40], 0.08, Motion.lights);
}

function hearth(cabin: Cabin) {
  cabin.space = ([x, y, z]) => [-3.23 + z, y, 0.14 - x];
  cabin.turn = Math.PI / 2;
  cabin.box([0, 2.83, 0.13], [1.97, 3.55, 0.38], [171, 148, 120], 5050, 'stone', 0.054);
  cabin.box([0, 0.085, 0.57], [2.4, 0.16, 1.34], [137, 108, 78], 700, 'stone', 0.05);
  cabin.box([0, 0.67, 0.31], [1.57, 1.11, 0.05], [37, 23, 17], 620, 'stone');
  for (const sign of [-1, 1]) {
    for (let row = 0; row < 7; row++) {
      const y = 0.23 + row * 0.178;
      const color = tint([129, 107, 86], cabin.range(0.7, 1.21));
      cabin.box([sign * cabin.range(0.84, 0.88), y, 0.53], [cabin.range(0.31, 0.49), 0.163, cabin.range(0.63, 0.82)],
        color, 139, 'stone', 0.048);
      cabin.box([sign * 0.63, y, 0.43], [0.105, 0.164, 0.61], tint([155, 112, 69], cabin.range(0.78, 1.19)),
        65, 'stone', 0.018);
    }
  }
  for (let row = 0; row < 3; row++) {
    for (let col = -1; col <= 1; col++) {
      cabin.box([col * 0.38 + (row % 2) * 0.06, 0.28 + row * 0.22, 0.36], [0.37, 0.203, 0.065],
        tint([134, 73, 40], cabin.range(0.61, 0.93)), 54, 'stone', 0.019);
    }
  }
  for (let i = -4; i <= 4; i++) {
    const y = 1.29 + Math.cos(i * 0.22) * 0.14;
    cabin.box([i * 0.218, y, 0.69], [0.211, 0.3, 0.45], tint([153, 124, 96], cabin.range(0.83, 1.1)), 108, 'stone', 0.039);
  }
  cabin.box([0, 1.57, 0.63], [2.37, 0.17, 0.91], walnut, 620, 'wood', 0.026);
  cabin.box([0, 1.48, 0.64], [2.23, 0.075, 0.76], darkWood, 280, 'wood');
  for (const x of [-0.82, 0.85]) candle(cabin, x, 1.66, 0.77, 0.038, 0.32);
  candle(cabin, 0.66, 1.66, 0.86, 0.043, 0.2);
  for (let i = 0; i < 160; i++) {
    const x = cabin.range(-1.07, 1.07);
    cabin.splat([x, 1.68 + cabin.range(0, 0.08), 0.79 + cabin.range(-0.12, 0.12)],
      [0.053, 0.018, 0.024], azimuth(cabin.range(-1, 1)), tint([70, 89, 49], cabin.range(0.65, 1.35)), 0.85);
    if (i % 16 === 0) cabin.glow([x, 1.73, 0.88], 0.016);
  }
  for (let i = 0; i < 1550; i++) {
    const angle = cabin.range(0, TAU);
    const r = cabin.range(0.29, 0.48);
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r + 2.84;
    const z = 0.34 + cabin.range(0, 0.13);
    cabin.splat([x, y, z], [cabin.range(0.026, 0.072), 0.016, 0.015],
      needleRotation(Math.sin(angle + 0.48), -Math.cos(angle + 0.48), cabin.range(-0.35, 0.35)),
      tint([74, 99, 49], cabin.range(0.49, 1.53)), 0.88);
    if (i % 43 === 0) cabin.ellipsoid([x, y, z + 0.075], [0.025, 0.025, 0.021], [179, 46, 37], 12, 'metal');
    if (i % 71 === 0) cabin.glow([x, y, z + 0.078], 0.012);
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 72; i++) {
      const t = cabin.random();
      cabin.splat([sign * (0.02 + Math.sin(t * Math.PI) * 0.15), 2.42 + Math.sin(t * TAU) * 0.062, 0.51],
        [0.031, 0.018, 0.015], azimuth(sign * 0.4), tint([160, 47, 34], cabin.range(0.75, 1.35)), 0.85);
    }
  }
  for (const x of [-0.52, 0.52]) {
    cabin.strand([x, 0.17, 1.02], [x, 0.59, 1.02], 0.018, [60, 42, 30], 18);
  }
  for (const y of [0.22, 0.35, 0.46]) {
    cabin.strand([-0.55, y, 1.02], [0.55, y, 1.02], 0.015, [73, 49, 34], 27);
  }
  for (let i = 0; i < 6; i++) {
    const y = 0.25 + 0.05 * i;
    const z = 0.57 + 0.06 * (i % 4);
    cabin.box([0.01, y, z], [0.94 - i * 0.07, 0.08, 0.084], [69, 37, 23], 72, 'wood', 0.032);
  }
  for (let i = 0; i < 710; i++) {
    const tongue = i % 7;
    const rise = cabin.random() ** 1.6;
    const base = (tongue - 3) * 0.133;
    const height = 0.83 - Math.abs(base) * 0.7 + 0.13 * Math.cos(tongue * 1.69);
    const x = base + Math.sin(tongue * 3.7 + rise * 2.4) * rise * 0.11 + cabin.range(-0.12, 0.12) * (1 - rise * 0.86);
    const phase = cabin.random();
    const y = 0.28 + rise * height;
    const intensity = Math.min(1, rise * 0.78 + cabin.range(0, 0.24));
    const z = 0.79 + 0.091 * Math.cos(tongue * 2.5) + cabin.range(-0.048, 0.048);
    const rotation = normalizedRotation(0, 0, Math.sin(tongue * 1.8) * rise * 0.24, 1);
    cabin.splat([x, y, z], [cabin.range(0.016, 0.032), cabin.range(0.039, 0.086), 0.027], rotation,
      mix([255, 248, 173], [242, 98, 18], intensity), cabin.range(0.22, 0.64) * (1 - rise * 0.58), Motion.flame, phase);
    if (i % 16 === 0) {
      cabin.splat([x, y, 0.73], [0.125, 0.17, 0.095], upright, [255, 118, 20], 0.07, Motion.flame, phase);
      cabin.splat([x, 0.29, cabin.range(0.63, 0.99)], [0.01, 0.017, 0.011], upright,
        [255, 171, 53], 0.67, Motion.ember, phase);
    }
  }
  cabin.space = identity;
  cabin.turn = 0;
}

function winterWindow(cabin: Cabin) {
  const center = 1.59;
  cabin.box([center, 2.62, -2.255], [2.13, 2.85, 0.075], point => {
    const [x, y] = point;
    let skyline = 1.53 + 0.27 * Math.sin(x * 4.8 + 0.3) + 0.23 * Math.sin(x * 8);
    for (let i = 0; i < 8; i++) {
      const trunk = 0.65 + i * 0.28;
      const branch = Math.abs(x - trunk) * (4 + i % 3) + 0.09 * Math.sin(y * 31 + i);
      skyline = Math.max(skyline, 1.98 + (i % 3) * 0.34 - branch);
    }
    if (y < 1.45 + 0.09 * Math.sin(x * 7)) return [100, 117, 129];
    if (y < skyline) return [37, 50, 64];
    return mix([71, 96, 123], [19, 28, 46], (y - 1.45) / 2.9);
  }, 2350, 'plain');
  for (let i = 0; i < 480; i++) {
    const r = cabin.range(0.007, 0.026);
    cabin.splat([center + cabin.range(-0.99, 0.99), cabin.range(1.25, 3.98), cabin.range(-2.208, -2.17)],
      [r, r * 1.23, r * 0.42], upright, mix([164, 190, 213], [247, 234, 213], cabin.random()),
      cabin.range(0.34, 0.82), Motion.snow);
  }
  for (const x of [center - 1.04, center + 1.04]) {
    cabin.box([x, 2.62, -2.10], [0.22, 2.95, 0.27], [169, 123, 77], 450, 'wood', 0.029);
    cabin.box([x, 2.64, -1.952], [0.081, 2.91, 0.049], [106, 69, 41], 174, 'wood');
  }
  for (const y of [1.21, 4.04]) {
    cabin.box([center, y, -2.09], [2.29, 0.19, 0.3], [173, 120, 73], 460, 'wood', 0.032);
  }
  for (const x of [center - 0.35, center + 0.35]) {
    cabin.box([x, 2.63, -2.071], [0.052, 2.65, 0.11], [176, 132, 87], 206, 'wood');
  }
  for (const y of [1.95, 2.65, 3.35]) {
    cabin.box([center, y, -2.068], [2, 0.052, 0.1], [168, 121, 78], 153, 'wood');
  }
  cabin.box([center, 1.13, -1.99], [2.39, 0.096, 0.52], walnut, 415, 'wood', 0.022);
  candle(cabin, 2.27, 1.18, -1.85, 0.048, 0.16);
  candle(cabin, 1.94, 1.18, -1.9, 0.033, 0.12);
  cabin.strand([0.33, 4.18, -1.86], [2.83, 4.18, -1.86], 0.023, [113, 80, 48], 62);
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 1300; i++) {
      const t = cabin.random();
      const y = cabin.range(1.06, 4.16);
      const pleat = (1 + Math.cos(t * TAU * 4.5)) / 2;
      const x = center + sign * (1.03 + (t - 0.5) * (0.36 + 0.13 * Math.abs(y - 2.75)));
      const z = -1.932 + pleat * 0.105 + cabin.range(-0.012, 0.012);
      cabin.splat([x, y, z], [0.019, 0.044, 0.012], upright,
        tint([180, 155, 129], 0.65 + pleat * 0.37 + cabin.range(-0.12, 0.13)), 0.94);
    }
  }
  cabin.box([-2.14, 2.77, -2.25], [0.58, 0.82, 0.11], oldGold, 220, 'wood', 0.02);
  cabin.box([-2.14, 2.77, -2.185], [0.472, 0.7, 0.033], point => {
    const silhouette = Math.abs(point[0] + 2.16) * 3.4 + point[1] - 2.49;
    return silhouette < 0.36 + Math.sin(point[1] * 50) * 0.045 ? [109, 83, 57] : [175, 143, 104];
  }, 240, 'cloth');
}

function star(cloud: SplatCloud, center: Vec3, size: number, random: () => number, birth?: number) {
  const motion = birth === undefined ? Motion.lights : Motion.wish;
  const phase = birth ?? random();
  for (let i = 0; i < 260; i++) {
    const arm = Math.floor(random() * 10);
    const angleA = Math.PI / 2 + arm * TAU / 10;
    const angleB = angleA + TAU / 10;
    const rA = arm % 2 === 0 ? size : size * 0.43;
    const rB = arm % 2 === 0 ? size * 0.43 : size;
    const u = Math.sqrt(random());
    const v = random();
    const x = u * ((1 - v) * Math.cos(angleA) * rA + v * Math.cos(angleB) * rB);
    const y = u * ((1 - v) * Math.sin(angleA) * rA + v * Math.sin(angleB) * rB);
    const z = (random() - 0.5) * size * 0.21;
    const r = size * (0.038 + random() * 0.042);
    addSplat(cloud, [center[0] + x, center[1] + y, center[2] + z], [r, r, r], upright,
      mix(cream, [255, 177, 52], Math.min(1, Math.hypot(x, y) / size)), 0.87, motion, phase);
  }
  addSplat(cloud, center, [size * 0.65, size * 0.7, size * 0.48], upright, cream, 0.52, motion, phase);
  addSplat(cloud, center, [size * 1.32, size * 1.4, size], upright, gold, 0.23, motion, phase);
  addSplat(cloud, center, [size * 2.65, size * 2.65, size * 2.1], upright, [255, 125, 38], 0.078, motion, phase);
}

function tree(cabin: Cabin) {
  const [x, , z] = treeStar;
  cabin.cylinder([x, 1.65, z], 0.095, 3.35, [94, 57, 31], 1160, h => 1 - h * 0.75, 'wood');
  const layers = 29;
  for (let layer = 0; layer < layers; layer++) {
    const height = 0.42 + layer * 0.121;
    const envelope = (1 - layer / (layers + 1)) ** 0.82 * 1.47;
    const branches = 5 + Math.floor(envelope * 5);
    for (let branch = 0; branch < branches; branch++) {
      const angle = branch * TAU / branches + layer * 2.4 + cabin.range(-0.37, 0.37);
      const length = envelope * cabin.range(0.71, 1.08);
      const dx = Math.cos(angle);
      const dz = Math.sin(angle);
      const slope = cabin.range(-0.26, 0.11) * length;
      const amount = Math.round(47 + length * 57);
      cabin.strand([x + dx * 0.04, height, z + dz * 0.04],
        [x + dx * length, height + slope, z + dz * length], Math.max(0.009, length * 0.026), [87, 78, 40], 10);
      for (let i = 0; i < amount; i++) {
        const t = cabin.range(0.17, 1.08);
        const spread = cabin.range(-1, 1) * (0.19 * length * (1.12 - 0.65 * t) + 0.026);
        const h = height + slope * t + cabin.range(-0.16, 0.19) * (1 - t * 0.37);
        const px = x + dx * length * t - dz * spread;
        const pz = z + dz * length * t + dx * spread;
        const twig = angle + spread * 4 + cabin.range(-0.6, 0.6);
        const normal: Vec3 = [Math.cos(twig) * 0.7, 0.63, Math.sin(twig) * 0.7];
        const base = mix([33, 54, 32], [89, 113, 62], cabin.range(0, t * 0.83));
        const radii: Vec3 = [cabin.range(0.046, 0.108), cabin.range(0.019, 0.034), 0.018];
        cabin.splat([px, h, pz], radii, needleRotation(normal[0], cabin.range(-0.14, 0.45), normal[2]),
          cabin.paint([px, h, pz], normal, base, 'plain'), 0.97);
      }
    }
  }
  for (let i = 0; i < 590; i++) {
    const h = cabin.range(0.41, 3.87);
    const radius = ((3.97 - h) / 3.65) ** 0.82 * 1.52;
    const angle = i * 2.39996323;
    const r = radius * cabin.range(0.60, 1.02);
    const point: Vec3 = [x + Math.cos(angle) * r, h, z + Math.sin(angle) * r];
    cabin.glow(point, cabin.range(0.011, 0.027));
    if (i % 13 === 0) {
      const size = cabin.range(0.045, 0.095);
      const center: Vec3 = [point[0], point[1] - size * 1.15, point[2]];
      cabin.ellipsoid(center, [size, size * 1.09, size], i % 3 ? [165, 49, 31] : [209, 146, 54], 65, 'metal');
      cabin.ellipsoid(point, [size * 0.42, size * 0.30, size * 0.42], oldGold, 12, 'metal');
    }
  }
  star(cabin.cloud, treeStar, 0.25, cabin.random);
}

function gift(cabin: Cabin, x: number, y: number, z: number, size: Vec3, paper: Vec3, ribbon: Vec3) {
  const [w, h, d] = size;
  cabin.box([x, y + h * 0.5, z], size, paper, 210, 'cloth', 0.024);
  cabin.box([x, y + h, z], [w * 1.035, 0.048, d * 1.035], tint(paper, 1.09), 105, 'cloth');
  cabin.box([x, y + h + 0.026, z], [w * 0.15, 0.008, d * 1.04], ribbon, 47, 'metal');
  cabin.box([x, y + h + 0.028, z], [w * 1.04, 0.008, d * 0.14], ribbon, 47, 'metal');
  cabin.box([x, y + h * 0.51, z + d * 0.52], [w * 0.15, h, 0.008], ribbon, 46, 'metal');
  cabin.box([x + w * 0.52, y + h * 0.51, z], [0.008, h, d * 0.14], ribbon, 44, 'metal');
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 30; i++) {
      const angle = i / 30 * TAU;
      const point: Vec3 = [x + sign * (0.012 + (1 - Math.cos(angle)) * w * 0.13),
        y + h + 0.039 + Math.sin(angle) * w * 0.105, z + Math.sin(angle) * 0.042];
      cabin.splat(point, [0.021, 0.011, 0.014], azimuth(sign * 0.4), ribbon, 0.93);
    }
  }
}

function mug(cabin: Cabin, x: number, y: number, z: number) {
  cabin.cylinder([x, y + 0.013, z], 0.15, 0.028, [180, 136, 91], 172, h => 0.88 + h * 0.12, 'metal');
  cabin.cylinder([x, y + 0.137, z], 0.105, 0.217, [129, 47, 32], 270,
    h => 0.71 + Math.sin(h * Math.PI * 0.55) * 0.29, 'metal', false);
  cabin.cylinder([x, y + 0.211, z], 0.098, 0.012, [72, 30, 18], 100);
  for (let i = 0; i < 94; i++) {
    const angle = i * TAU / 94;
    cabin.splat([x + Math.cos(angle) * 0.105, y + 0.246, z + Math.sin(angle) * 0.105],
      [0.011, 0.011, 0.011], upright, [225, 175, 113], 0.94);
    cabin.splat([x + 0.13 + Math.cos(angle) * 0.055, y + 0.143 + Math.sin(angle) * 0.068, z],
      [0.013, 0.013, 0.013], upright, [143, 62, 33], 0.92);
  }
  cabin.strand([x - 0.041, y + 0.156, z - 0.016], [x - 0.013, y + 0.268, z + 0.018], 0.014, [171, 101, 57], 11);
  for (let i = 0; i < 106; i++) {
    const phase = cabin.random();
    cabin.splat([x + cabin.range(-0.045, 0.045), y + 0.25, z + cabin.range(-0.043, 0.043)],
      [cabin.range(0.017, 0.034), cabin.range(0.028, 0.057), 0.024], upright,
      [224, 204, 175], cabin.range(0.05, 0.135), Motion.steam, phase);
  }
}

function furnishings(cabin: Cabin) {
  const x = 0.53, z = 1.23;
  cabin.box([x, 0.95, z], [2.1, 0.105, 1.19], [115, 66, 39], 2920, 'wood', 0.041);
  cabin.box([x, 0.878, z], [2.00, 0.048, 1.095], darkWood, 420, 'wood');
  for (const ix of [-1, 1]) {
    cabin.box([x + ix * 0.9, 0.79, z], [0.11, 0.18, 1.04], darkWood, 305, 'wood', 0.015);
    cabin.box([x, 0.79, z + ix * 0.46], [1.87, 0.18, 0.09], [100, 55, 34], 390, 'wood', 0.018);
    cabin.box([x, 0.22, z + ix * 0.45], [1.77, 0.062, 0.066], [97, 59, 34], 185, 'wood');
    for (const iz of [-1, 1]) {
      cabin.cylinder([x + ix * 0.87, 0.43, z + iz * 0.44], 0.092, 0.76, [105, 60, 33], 315,
        h => 0.61 + 0.25 * Math.cos(h * 8 * Math.PI) ** 6 + 0.28 * h, 'wood');
    }
  }
  cabin.box([x, 0.22, z], [0.079, 0.065, 0.91], darkWood, 155, 'wood');
  cabin.box([x, 1.005, z], [0.47, 0.012, 1.04], [159, 123, 89], 270, 'cloth');
  for (const zOffset of [-0.42, 0.42]) {
    cabin.box([x, 1.013, z + zOffset], [0.45, 0.008, 0.046], [119, 60, 45], 54, 'cloth');
  }
  mug(cabin, x - 0.58, 1.01, z - 0.13);
  mug(cabin, x + 0.49, 1.01, z + 0.21);
  candle(cabin, x + 0.1, 1.012, z - 0.17, 0.089, 0.27);
  candle(cabin, x - 0.14, 1.012, z + 0.04, 0.06, 0.19);
  candle(cabin, x + 0.27, 1.012, z - 0.26, 0.058, 0.17);
  gift(cabin, x + 0.64, 1.01, z - 0.29, [0.3, 0.16, 0.27], [134, 60, 39], [222, 169, 93]);
  gift(cabin, -1.64, 0.04, 0.11, [0.52, 0.4, 0.53], [147, 55, 39], [227, 168, 89]);
  gift(cabin, -1.78, 0.42, 0.17, [0.33, 0.24, 0.31], [176, 124, 76], [223, 194, 139]);
  gift(cabin, -0.98, 0.04, 0.64, [0.53, 0.30, 0.41], [77, 100, 68], [216, 159, 79]);
  gift(cabin, 0.3, 0.02, -0.31, [0.49, 0.32, 0.48], [166, 62, 42], [223, 183, 109]);
  gift(cabin, 0.41, 0.33, -0.34, [0.36, 0.28, 0.38], [156, 105, 70], [217, 180, 113]);
  gift(cabin, 1.02, 0.025, -0.71, [0.56, 0.56, 0.49], [122, 74, 52], [235, 190, 124]);
  for (const xLeg of [1.65, 2.81]) {
    cabin.box([xLeg, 0.31, -1.37], [0.13, 0.61, 0.14], darkWood, 138, 'wood');
    cabin.box([xLeg, 0.32, -0.62], [0.13, 0.59, 0.14], darkWood, 138, 'wood');
    cabin.box([xLeg, 0.69, -1.4], [0.14, 0.77, 0.13], walnut, 168, 'wood', 0.022);
    cabin.box([xLeg, 0.8, -0.96], [0.13, 0.078, 0.89], walnut, 156, 'wood', 0.025);
  }
  cabin.box([2.22, 0.51, -0.99], [1.41, 0.14, 0.94], walnut, 475, 'wood', 0.029);
  cabin.box([2.22, 0.62, -1.02], [1.19, 0.16, 0.79], [149, 104, 76], 460, 'cloth', 0.054);
  cabin.box([2.22, 0.92, -1.39], [1.41, 0.29, 0.12], walnut, 325, 'wood', 0.03);
  cabin.ellipsoid([2.57, 0.84, -1.27], [0.29, 0.26, 0.105], [119, 53, 44], 318, 'cloth');
  cabin.box([1.98, 0.67, -0.93], [0.44, 0.106, 0.83], point => {
    const line = Math.cos(point[2] * 49) * Math.sin(point[0] * 19);
    return line > 0.39 ? [133, 93, 72] : [186, 152, 119];
  }, 380, 'cloth', 0.039);
}

function dissolution(cabin: Cabin) {
  const colors: Vec3[] = [[250, 179, 91], [234, 198, 143], [240, 218, 180], [255, 231, 185], [158, 109, 63]];
  const count = COUNT - cabin.cloud.count;
  for (let i = 0; i < count; i++) {
    const edge = i % 8;
    const t = cabin.random();
    const amount = cabin.random();
    const drift = (cabin.random() ** 1.76) * 2.6 - 0.08;
    const jitter = cabin.range(-0.23, 0.23);
    const curl = Math.sin(t * TAU * 2.3) * 0.21 + Math.cos(t * TAU * 3.8) * 0.14;
    let point: Vec3;
    if (edge < 3) {
      point = [-3.39 - drift + curl, -0.24 + t * 4.95 + jitter, 2.25 + drift * 0.62 + jitter];
    } else if (edge < 5) {
      point = [3.35 + drift - curl, -0.22 + t * 4.92 + jitter, -2.39 + drift * 0.75 + jitter];
    } else if (edge < 7) {
      point = [cabin.range(-3.42, 3.42), -0.18 - drift * 0.54 + jitter,
        t < 0.7 ? 2.56 + drift : cabin.range(-2.48, 2.6)];
    } else {
      point = [t < 0.5 ? -3.4 - drift * 0.47 : cabin.range(-3.4, 3.4),
        4.56 + drift * 0.42 + jitter, t < 0.5 ? cabin.range(-2.45, 2.65) : -2.4 - drift * 0.63];
    }
    const large = amount > 0.956;
    const radius = large ? cabin.range(0.041, 0.113) : cabin.range(0.005, 0.019);
    const alpha = (large ? cabin.range(0.18, 0.73) : cabin.range(0.12, 0.49)) * (1 - drift * 0.19);
    cabin.splat(point, [radius * cabin.range(1, 1.72), radius * cabin.range(0.5, 0.97), radius * 0.81],
      needleRotation(cabin.range(-1, 1), cabin.range(-1, 1), cabin.range(-1, 1)),
      colors[Math.floor(cabin.random() * colors.length)], alpha, Motion.dust);
    if (large && i + 1 < count) {
      cabin.splat(point, [radius * 1.76, radius * 1.56, radius], upright, gold, alpha * 0.18, Motion.dust);
      i++;
    }
  }
}

export function generateCabin(): SplatCloud {
  const cabin = new Cabin();
  room(cabin);
  hearth(cabin);
  winterWindow(cabin);
  tree(cabin);
  furnishings(cabin);
  dissolution(cabin);
  return cabin.cloud;
}

export interface Wish {
  message: string;
  position: Vec3;
  birth: number;
}

export function wishPosition(index: number): Vec3 {
  const angle = index * 2.39996323 + 0.52;
  const radius = 0.75 + (index % 4) * 0.18;
  return [treeStar[0] + Math.cos(angle) * radius, 3.34 + (index % 5) * 0.27, treeStar[2] + Math.sin(angle) * radius + 0.29];
}

export function generateWishes(wishes: Wish[]): SplatCloud {
  const cloud = makeCloud(wishes.length * 298);
  const random = seededRandom(777);
  for (const wish of wishes) {
    star(cloud, wish.position, 0.14, random, wish.birth);
    for (let i = 0; i < 34; i++) {
      const [x, y, z] = wish.position;
      addSplat(cloud, [x + (random() - 0.5) * 0.5, y - random() * 0.53, z + (random() - 0.5) * 0.45],
        [0.025, 0.04, 0.025], upright, gold, 0.32, Motion.wish, wish.birth);
    }
  }
  return cloud;
}
