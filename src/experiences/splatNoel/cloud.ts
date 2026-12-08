export type Vec3 = [number, number, number];
export type Rotation = [number, number, number, number];

export interface SplatCloud {
  count: number;
  // Packed RGBA texels. The fourth position and scale channels carry motion and phase.
  position: Float32Array<ArrayBuffer>;
  scale: Float32Array<ArrayBuffer>;
  rotation: Float32Array<ArrayBuffer>;
  color: Uint8Array<ArrayBuffer>;
}

export const upright: Rotation = [0, 0, 0, 1];

export const Motion = {
  still: 0,
  dust: 1,
  lights: 2,
  flame: 3,
  snow: 4,
  steam: 5,
  wish: 6,
  ember: 7,
};

export function makeCloud(capacity: number): SplatCloud {
  return {
    count: 0,
    position: new Float32Array(capacity * 4),
    scale: new Float32Array(capacity * 4),
    rotation: new Float32Array(capacity * 4),
    color: new Uint8Array(capacity * 4),
  };
}

export function addSplat(
  cloud: SplatCloud,
  point: Vec3,
  radii: Vec3,
  rotation: Rotation,
  color: Vec3,
  opacity: number,
  motion = Motion.still,
  phase = 0,
) {
  const index = cloud.count * 4;
  if (index >= cloud.position.length) return;
  cloud.position.set(point, index);
  cloud.position[index + 3] = motion;
  cloud.scale.set(radii, index);
  cloud.scale[index + 3] = phase;
  cloud.rotation.set(rotation, index);
  for (let channel = 0; channel < 3; channel++) {
    cloud.color[index + channel] = Math.round(Math.max(0, Math.min(255, color[channel])));
  }
  cloud.color[index + 3] = Math.round(Math.max(0, Math.min(1, opacity)) * 255);
  cloud.count++;
}

export function normalizedRotation(x: number, y: number, z: number, w: number): Rotation {
  const length = Math.hypot(x, y, z, w);
  return Number.isFinite(length) && length > 0
    ? [x / length, y / length, z / length, w / length]
    : upright;
}

export function seededRandom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let bits = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    bits ^= bits + Math.imul(bits ^ (bits >>> 7), 61 | bits);
    return ((bits ^ (bits >>> 14)) >>> 0) / 4294967296;
  };
}

export function sampleCloud(source: SplatCloud, limit: number): SplatCloud {
  if (source.count <= limit) return source;
  const cloud = makeCloud(limit);
  cloud.count = limit;
  const ratio = source.count / limit;
  const random = seededRandom(702);
  for (let i = 0; i < limit; i++) {
    const from = Math.floor((i + random()) * ratio) * 4;
    const to = i * 4;
    const coverage = source.position[from + 3] === Motion.still ? Math.sqrt(ratio) : 1;
    for (let channel = 0; channel < 4; channel++) {
      cloud.position[to + channel] = source.position[from + channel];
      cloud.rotation[to + channel] = source.rotation[from + channel];
      cloud.color[to + channel] = source.color[from + channel];
      cloud.scale[to + channel] = source.scale[from + channel] * (channel < 3 ? coverage : 1);
    }
  }
  return cloud;
}
