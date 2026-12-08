import { FLUTES, flutePoint, PALETTE, TIERS } from './solstice';

export interface CardDraft {
  recipient: string;
  message: string;
  edition: string;
  angle: number;
}

export const CARD_SERIF = '"Cormorant Garamond", Georgia, serif';
const CARD_MONO = '"JetBrains Mono", Consolas, monospace';
const RELIEF_WIDTH = 420;
const RELIEF_HEIGHT = 535;

export function editionNumber(edition: string) {
  return String(Math.min(999, Math.max(1, Number(edition) || 1))).padStart(3, '0');
}

type Point = { x: number; y: number; depth: number };

function makeDie() {
  const width = RELIEF_WIDTH;
  const height = RELIEF_HEIGHT;
  const depth = new Float32Array(width * height).fill(-Infinity);
  const scale = 135;
  const project = (x: number, y: number, z: number): Point => ({
    x: width / 2 + x * scale,
    y: 515 - (y - z * 0.13) * scale,
    depth: z,
  });
  const triangle = (a: Point, b: Point, c: Point) => {
    const left = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x)));
    const right = Math.min(width - 1, Math.ceil(Math.max(a.x, b.x, c.x)));
    const top = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y)));
    const bottom = Math.min(height - 1, Math.ceil(Math.max(a.y, b.y, c.y)));
    const area = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
    if (Math.abs(area) < 0.01) return;
    for (let y = top; y <= bottom; y += 1) {
      for (let x = left; x <= right; x += 1) {
        const u = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / area;
        const v = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / area;
        const w = 1 - u - v;
        if (Math.min(u, v, w) < -0.0001) continue;
        const index = y * width + x;
        depth[index] = Math.max(depth[index], u * a.depth + v * b.depth + w * c.depth);
      }
    }
  };

  for (const tier of TIERS) {
    const apex = project(0, tier.base + tier.height, 0);
    for (let side = 0; side < FLUTES; side += 1) {
      const a = flutePoint(side);
      const b = flutePoint(side + 1);
      triangle(apex, project(a.x * tier.radius, tier.base, a.z * tier.radius), project(b.x * tier.radius, tier.base, b.z * tier.radius));
    }
  }

  const surface = Float32Array.from(depth, (value) => Number.isFinite(value) ? -4.2 + value * 3.05 : 0);
  for (let y = 33; y < 63; y += 1) {
    for (let x = width / 2 - 7; x <= width / 2 + 7; x += 1) {
      const distance = Math.hypot(x - width / 2, y - 37);
      if (distance <= 5.5 || (Math.abs(x - width / 2) <= 1.15 && y >= 38)) {
        surface[y * width + x] = -2.35;
      }
    }
  }

  // Ease the height step by one fiber's width to give the recess a rounded edge.
  const bevel = new Float32Array(surface.length);
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const i = y * width + x;
      bevel[i] = (surface[i] * 4 + surface[i - 1] + surface[i + 1] + surface[i - width] + surface[i + width]) / 8;
    }
  }
  return bevel;
}

let relief: { die: Float32Array; canvas: HTMLCanvasElement; angle: number } | undefined;

function renderDeboss(angle: number) {
  if (!relief) {
    const canvas = document.createElement('canvas');
    canvas.width = RELIEF_WIDTH;
    canvas.height = RELIEF_HEIGHT;
    relief = { die: makeDie(), canvas, angle: -1 };
  }
  const { canvas, die } = relief;
  if (relief.angle === angle) return canvas;
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  const { width, height } = canvas;
  const image = context.createImageData(width, height);
  const radians = angle / 180 * Math.PI;
  const lightX = Math.sin(radians);
  const lightY = -Math.cos(radians);
  const softenSlope = (slope: number) => slope / (0.46 + Math.abs(slope) * 0.6);

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const i = y * width + x;
      const dx = softenSlope((die[i + 1] - die[i - 1]) * 0.5);
      const dy = softenSlope((die[i + width] - die[i - width]) * 0.5);
      if (dx === 0 && dy === 0 && die[i] === 0) continue;
      const light = (0.60 - (dx * lightX + dy * lightY) * 0.80) / Math.hypot(1, dx, dy);
      const shade = (light - 0.60) * 120 + die[i] * 2.35;
      const highlight = shade >= 0;
      const value = highlight ? 255 : 86;
      const pixel = i * 4;
      image.data[pixel] = value;
      image.data[pixel + 1] = highlight ? 255 : 84;
      image.data[pixel + 2] = highlight ? 255 : 78;
      image.data[pixel + 3] = highlight ? shade * 13 : -shade * 1.65;
    }
  }
  context.putImageData(image, 0, 0);
  relief.angle = angle;
  return canvas;
}

let fibers: HTMLCanvasElement | undefined;

function cottonTexture() {
  if (fibers) return fibers;
  const canvas = document.createElement('canvas');
  canvas.width = 300;
  canvas.height = 400;
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  const texture = context.createImageData(canvas.width, canvas.height);
  let seed = 42;
  for (let i = 0; i < texture.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const grain = seed >>> 24;
    const light = grain > 128 ? 255 : 98;
    texture.data[i] = light;
    texture.data[i + 1] = light;
    texture.data[i + 2] = light;
    texture.data[i + 3] = Math.abs(grain - 128) * 0.115;
  }
  context.putImageData(texture, 0, 0);
  fibers = canvas;
  return canvas;
}

function messageLines(context: CanvasRenderingContext2D, message: string, width: number) {
  return message.trim().split(/\n/).flatMap((paragraph) => {
    const lines: string[] = [];
    let line = '';
    for (const word of paragraph.trim().split(/\s+/)) {
      const joined = line ? `${line} ${word}` : word;
      if (context.measureText(joined).width <= width) {
        line = joined;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      for (const character of word) {
        if (context.measureText(line + character).width > width && line) {
          lines.push(line);
          line = '';
        }
        line += character;
      }
    }
    return [...lines, line];
  });
}

export function drawCard(canvas: HTMLCanvasElement, draft: CardDraft) {
  const context = canvas.getContext('2d');
  if (!context) return false;
  context.setTransform(canvas.width / 1200, 0, 0, canvas.height / 1600, 0, 0);
  const wash = context.createLinearGradient(80, 65, 1020, 1520);
  wash.addColorStop(0, '#FCFBF8');
  wash.addColorStop(0.46, PALETTE.paper);
  wash.addColorStop(1, '#EBE9E2');
  context.fillStyle = wash;
  context.fillRect(0, 0, 1200, 1600);
  context.drawImage(renderDeboss(draft.angle), 268, 112, 664, 846);
  context.drawImage(cottonTexture(), 0, 0, 1200, 1600);

  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  context.fillStyle = PALETTE.charcoal;
  context.font = `600 68px ${CARD_SERIF}`;
  const recipient = draft.recipient.trim();
  if (recipient) context.fillText(recipient, 600, 1070, 984);

  context.font = `400 48px ${CARD_SERIF}`;
  let lines = messageLines(context, draft.message, 952);
  if (lines.length > 5) {
    context.font = `400 37px ${CARD_SERIF}`;
    lines = messageLines(context, draft.message.replace(/\s+/g, ' '), 952);
  }
  lines.forEach((line, index) => context.fillText(line, 600, (recipient ? 1140 : 1090) + index * 48, 952));

  context.fillRect(573, 1395, 54, 1.5);
  context.font = `400 23px ${CARD_MONO}`;
  context.fillText(`SILENT MONOLITH // 24.12  ·  ED. NO. ${editionNumber(draft.edition)}`, 600, 1455, 1032);
  return true;
}

export async function loadCardFonts() {
  await Promise.allSettled([
    document.fonts.load(`600 68px ${CARD_SERIF}`),
    document.fonts.load(`400 48px ${CARD_SERIF}`),
    document.fonts.load(`400 23px ${CARD_MONO}`),
  ]);
}
