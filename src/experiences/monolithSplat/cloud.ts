export type Vec3 = [number, number, number];
export type Quat = [number, number, number, number];

export const enum Particle {
  Surface,
  Erosion,
  Snow,
  Halo,
  Scan,
}

export interface Cloud {
  count: number;
  subjectCount: number;
  position: Float32Array;
  shape: Float32Array;
  rotation: Float32Array;
  tone: Float32Array;
  center: Vec3;
  scanRadius: number;
  yRange: [number, number];
}

export const scanCount = 1152;
export const tau = Math.PI * 2;
export const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const normalize = (v: Vec3): Vec3 => {
  const length = Math.hypot(...v) || 1;
  return [v[0] / length, v[1] / length, v[2] / length];
};

export function randomSource(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ seed >>> 15, seed | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}

export function unitQuaternion(x: number, y: number, z: number, w: number): Quat {
  const length = Math.hypot(x, y, z, w);
  return length > 0 && Number.isFinite(length) ? [x / length, y / length, z / length, w / length] : [0, 0, 0, 1];
}

export function surfaceRotation(x: Vec3, y: Vec3, z: Vec3): Quat {
  const trace = x[0] + y[1] + z[2];
  if (trace > 0) return unitQuaternion(y[2] - z[1], z[0] - x[2], x[1] - y[0], 1 + trace);
  if (x[0] >= y[1] && x[0] >= z[2]) return unitQuaternion(1 + x[0] - y[1] - z[2], x[1] + y[0], x[2] + z[0], y[2] - z[1]);
  if (y[1] >= z[2]) return unitQuaternion(x[1] + y[0], 1 + y[1] - x[0] - z[2], y[2] + z[1], z[0] - x[2]);
  return unitQuaternion(x[2] + z[0], y[2] + z[1], 1 + z[2] - x[0] - y[1], x[1] - y[0]);
}

export function createCloud(subjectCount: number): Cloud {
  const count = subjectCount + scanCount;
  return {
    count,
    subjectCount,
    position: new Float32Array(count * 4),
    shape: new Float32Array(count * 4),
    rotation: new Float32Array(count * 4),
    tone: new Float32Array(count * 4),
    center: [0, 0.35, 0],
    scanRadius: 5.9,
    yRange: [-4.5, 5.5],
  };
}

export class CloudWriter {
  cursor = 0;

  constructor(readonly cloud: Cloud, private readonly random: () => number) {}

  add(point: Vec3, scale: Vec3, rotation: Quat, light: number, opacity: number, kind = Particle.Surface, phase = this.random()) {
    const offset = this.cursor++ * 4;
    const { position, shape, tone } = this.cloud;
    position.set(point, offset);
    position[offset + 3] = kind;
    shape.set(scale, offset);
    shape[offset + 3] = phase;
    this.cloud.rotation.set(rotation, offset);
    tone[offset] = clamp(light);
    tone[offset + 1] = clamp(opacity);
  }
}

export function appendScan(writer: CloudWriter) {
  const { center, scanRadius } = writer.cloud;
  for (let i = 0; i < scanCount; i++) {
    const phase = (i % (scanCount / 2)) / (scanCount / 2);
    const angle = phase * tau;
    const outer = i >= scanCount / 2;
    const radius = scanRadius * (outer ? 1.036 : 1);
    const rotation: Quat = [0, Math.sin(-angle / 2), 0, Math.cos(angle / 2)];
    writer.add([center[0] + Math.cos(angle) * radius, center[1], center[2] + Math.sin(angle) * radius],
      [outer ? 0.035 : 0.009, outer ? 0.045 : 0.012, 0.054], rotation,
      outer ? 0.71 : 0.99, outer ? 0.12 : 0.69, Particle.Scan, phase);
  }
}
