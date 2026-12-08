import { randomSource } from './cloud';
import type { Stage } from './stage';

const width = 1600;
const height = 1060;
const frame = { x: 46, y: 66, width: 1508, height: 904 };

function applyGrain(ctx: CanvasRenderingContext2D) {
  const { x, y, width, height } = frame;
  const print = ctx.getImageData(x, y, width, height);
  const data = print.data;
  const random = randomSource(51424);
  for (let row = 0; row < height; row++) {
    const dy = row / height - 0.5;
    for (let column = 0; column < width; column++) {
      const dx = column / width - 0.5;
      const distance = dx * dx + dy * dy;
      const light = 1 - Math.max(0, distance - 0.17) * 0.46;
      const noise = (random() + random() - 1) * 10;
      const index = (row * width + column) * 4;
      data[index] = data[index] * light + noise;
      data[index + 1] = data[index + 1] * light + noise;
      data[index + 2] = data[index + 2] * light + noise;
    }
  }
  ctx.putImageData(print, x, y);
}

export async function exportPrint(stage: Stage, count: number, negative: boolean, grain: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('The contact print could not be prepared.');
  ctx.fillStyle = negative ? '#E9E8E3' : '#161618';
  ctx.fillRect(0, 0, width, height);
  stage.capture(ctx, frame.x, frame.y, frame.width, frame.height, negative);
  if (grain) applyGrain(ctx);

  const ink = negative ? '#242426' : '#F4F3EE';
  ctx.strokeStyle = negative ? '#58585A' : '#A6A5A0';
  ctx.lineWidth = 1;
  ctx.strokeRect(frame.x - 0.5, frame.y - 0.5, frame.width + 1, frame.height + 1);
  ctx.fillStyle = ink;
  ctx.font = '16px monospace';
  ctx.letterSpacing = '3px';
  ctx.fillText('MONOLITH SPLAT // NOIR 3DGS', 46, 42);
  ctx.textAlign = 'right';
  ctx.fillText('ILFORD HP5  /  DEC 24', 1554, 42);
  ctx.textAlign = 'left';
  ctx.font = '14px monospace';
  ctx.fillText(`FRAME 14  /  ${negative ? 'NEGATIVE' : 'POSITIVE'}`, 46, 1021);
  ctx.textAlign = 'right';
  ctx.fillText(`${count.toLocaleString('en-US')} SPLATS`, 1554, 1021);

  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('The contact print could not be saved.');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `monolith-splat-${negative ? 'negative' : 'positive'}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
