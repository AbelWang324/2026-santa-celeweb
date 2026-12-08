import type { Cloud } from './cloud';
import { importScan } from './importScan';
import { buildIsland } from './island';

export type SceneRequest = { id: number; limit: number } & ({ type: 'island' } | { type: 'import'; name: string; buffer: ArrayBuffer });
export type SceneReply = { id: number; cloud: Cloud } | { id: number; error: string };

const worker = self as unknown as {
  onmessage: (event: MessageEvent<SceneRequest>) => void;
  postMessage: (reply: SceneReply, transfer?: Transferable[]) => void;
};

worker.onmessage = ({ data }) => {
  try {
    const cloud = data.type === 'island' ? buildIsland(data.limit) : importScan(data.name, data.buffer, data.limit);
    worker.postMessage({ id: data.id, cloud }, [cloud.position.buffer, cloud.shape.buffer, cloud.rotation.buffer, cloud.tone.buffer]);
  } catch (error) {
    const reason = error instanceof RangeError ? 'The scan is incomplete or exceeds the available memory.'
      : error instanceof Error ? error.message : 'The scene could not be developed.';
    worker.postMessage({ id: data.id, error: reason });
  }
};
