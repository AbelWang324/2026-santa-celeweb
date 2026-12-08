import { Motion } from './cloud';
import type { Vec3 } from './cloud';

type SortRequest = { type: 'scene'; position: Float32Array; phase: Float32Array } |
  { type: 'sort'; eye: Vec3; center: Vec3; spread: number; rotate: number; twist: number; time: number; previous: ArrayBuffer | null };

const worker = self as unknown as {
  onmessage: ((event: MessageEvent<SortRequest>) => void) | null;
  postMessage(order: ArrayBuffer, transfer: ArrayBuffer[]): void;
};
const bins = new Uint32Array(4096);
let position: Float32Array;
let phase: Float32Array;
let depths: Float32Array;

worker.onmessage = ({ data }) => {
  if (data.type === 'scene') {
    position = data.position;
    phase = data.phase;
    depths = new Float32Array(phase.length);
    return;
  }
  const { eye, center, spread, rotate, twist, time, previous } = data;
  let low = Infinity;
  let high = -Infinity;
  for (let i = 0; i < phase.length; i++) {
    const offset = i * 4;
    let x = position[offset];
    let y = position[offset + 1];
    let z = position[offset + 2];
    if (spread > 0) {
      const rx = x - center[0], ry = y - center[1] + 0.26, rz = z - center[2];
      const amount = spread * (0.32 + phase[i] * 0.68) / Math.max(0.35, Math.sqrt(rx * rx + ry * ry + rz * rz));
      const turning = rotate + (phase[i] - 0.5) * twist;
      const cosine = Math.cos(turning);
      const sine = Math.sin(turning);
      x += (cosine * rx + sine * rz) * amount;
      y += ry * amount * 0.76;
      z += (-sine * rx + cosine * rz) * amount;
    }
    // Falling flakes can move by an entire pane while staying very close to the glass.
    // Use their animated height so they continue to sort in front of the window backing.
    if (position[offset + 3] === Motion.snow) {
      const fall = position[offset + 1] - 1.25 - time * (0.15 + phase[i] * 0.12);
      y += (1.25 + fall - 2.72 * Math.floor(fall / 2.72)) - position[offset + 1];
      x += Math.sin(time * 0.93 + phase[i] * Math.PI * 2) * 0.035;
    }
    const depth = x * eye[0] + y * eye[1] + z * eye[2];
    depths[i] = depth;
    low = Math.min(low, depth);
    high = Math.max(high, depth);
  }
  const toBin = (bins.length - 1) / Math.max(high - low, 0.00001);
  bins.fill(0);
  for (let i = 0; i < depths.length; i++) bins[Math.min(bins.length - 1, Math.max(0, Math.floor((depths[i] - low) * toBin)))]++;
  let offset = 0;
  // The viewing direction points away from the camera, so larger depths blend first.
  for (let i = bins.length - 1; i >= 0; i--) {
    const count = bins[i];
    bins[i] = offset;
    offset += count;
  }
  const order = new Float32Array(previous ?? new ArrayBuffer(depths.length * 4));
  for (let i = 0; i < depths.length; i++) {
    const bin = Math.min(bins.length - 1, Math.max(0, Math.floor((depths[i] - low) * toBin)));
    order[bins[bin]++] = i;
  }
  worker.postMessage(order.buffer, [order.buffer]);
};
