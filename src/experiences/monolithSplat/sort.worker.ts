import { Particle, tau } from './cloud';
import type { Vec3 } from './cloud';

export interface SortFrame {
  direction: Vec3;
  time: number;
  storm: number;
  intro: number;
  cloud: number;
  scan: number;
}

export type SortRequest = { type: 'scene'; points: Float32Array; phases: Float32Array; center: Vec3 }
  | { type: 'sort'; frame: SortFrame; reuse: ArrayBuffer | null };

const worker = self as unknown as {
  onmessage: (event: MessageEvent<SortRequest>) => void;
  postMessage: (order: ArrayBuffer, transfer: Transferable[]) => void;
};

const buckets = new Uint32Array(16384);
let points: Float32Array;
let phases: Float32Array;
let center: Vec3;
let depths: Float32Array;
let slots: Uint16Array;

worker.onmessage = ({ data }) => {
  if (data.type === 'scene') {
    ({ points, phases, center } = data);
    depths = new Float32Array(phases.length);
    slots = new Uint16Array(phases.length);
    return;
  }
  const { direction, time, storm, intro, cloud, scan } = data.frame;
  const disperse = storm * 6.2 + (1 - intro) * 7.2 + cloud * cloud * 1.35;
  const spin = storm * 3.2 + (1 - intro) * 2.6;
  const clock = time * 1.3;
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < depths.length; i++) {
    const offset = i * 4;
    let x = points[offset];
    let y = points[offset + 1];
    let z = points[offset + 2];
    const kind = points[offset + 3];
    const phase = phases[i];
    const angle = phase * tau;
    if (kind === Particle.Scan) y = scan;
    if (kind === Particle.Erosion) {
      x += Math.sin(angle + time * 0.55) * 0.25;
      y += Math.cos(angle + time * 0.68) * 0.18;
      z += Math.sin(angle - time * 0.43) * 0.24;
    }
    if (kind === Particle.Snow) {
      const fall = y + 7.5 - time * (0.19 + phase * 0.50);
      y = fall - 15 * Math.floor(fall / 15) - 7.5;
      x += Math.sin(angle + time * 0.64) * 0.64;
    }
    if (kind !== Particle.Scan && disperse > 0.0001) {
      const rx = x - center[0];
      const ry = y - center[1];
      const rz = z - center[2];
      const weight = (0.32 + phase * 0.68) * disperse / Math.max(0.28, Math.hypot(rx, ry * 0.78, rz));
      const turn = spin * (0.51 + phase * 0.81) + storm * (clock + ry * 0.36) + cloud * (phase - 0.5) * 0.64;
      const sine = Math.sin(turn);
      const cosine = Math.cos(turn);
      x += (rx * cosine - rz * sine) * weight + storm * Math.sin(angle + clock) * 0.71;
      y += ry * weight * 0.78 + storm * Math.sin(turn + angle) * 1.5;
      z += (rx * sine + rz * cosine) * weight + storm * Math.cos(angle + clock) * 0.71;
    }
    // Keep distant scan outliers from consuming the depth precision of the visible volume.
    const depth = Math.max(-170, Math.min(170, x * direction[0] + y * direction[1] + z * direction[2]));
    depths[i] = depth;
    min = Math.min(min, depth);
    max = Math.max(max, depth);
  }
  const scale = (buckets.length - 1) / Math.max(max - min, 1e-7);
  buckets.fill(0);
  for (let i = 0; i < depths.length; i++) {
    const bin = Math.max(0, Math.min(buckets.length - 1, Math.floor((depths[i] - min) * scale)));
    slots[i] = bin;
    buckets[bin]++;
  }
  let cursor = 0;
  for (let bin = buckets.length - 1; bin >= 0; bin--) {
    const count = buckets[bin];
    buckets[bin] = cursor;
    cursor += count;
  }
  const buffer = data.reuse ?? new ArrayBuffer(depths.length * 4);
  const order = new Float32Array(buffer);
  for (let i = 0; i < depths.length; i++) order[buckets[slots[i]]++] = i;
  worker.postMessage(buffer, [buffer]);
};
