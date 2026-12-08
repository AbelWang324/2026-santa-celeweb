import { parseScan } from './scan';

const worker = self as unknown as {
  onmessage: ((event: MessageEvent<{ name: string; buffer: ArrayBuffer; limit: number }>) => void) | null;
  postMessage(message: unknown, transfer?: ArrayBuffer[]): void;
};

worker.onmessage = ({ data }) => {
  try {
    const scan = parseScan(data.name, data.buffer, data.limit);
    const { position, scale, rotation, color } = scan.cloud;
    worker.postMessage({ scan }, [position.buffer, scale.buffer, rotation.buffer, color.buffer]);
  } catch (error) {
    const message = error instanceof RangeError ? 'The scan is incomplete or too large to read.'
      : error instanceof Error ? error.message : 'The scan could not be opened.';
    worker.postMessage({ error: message });
  }
};
