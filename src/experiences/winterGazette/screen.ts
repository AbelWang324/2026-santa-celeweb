export const PAPER = '#EFECE4';
export const INK = '#111111';

export const ANGLES = [15, 45, 75] as const;
export const PITCHES = ['FINE', 'COARSE', 'RISO'] as const;
export const MODES = ['HALFTONE', 'BAYER', 'LINES'] as const;

export interface ScreenSettings {
  angle: (typeof ANGLES)[number];
  pitch: (typeof PITCHES)[number];
  mode: (typeof MODES)[number];
}

export interface ToneMap {
  width: number;
  height: number;
  pixels: Uint8ClampedArray;
}

export const DEFAULT_SCREEN: ScreenSettings = { angle: 45, pitch: 'FINE', mode: 'HALFTONE' };

export const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

export function ditherFlake(context: CanvasRenderingContext2D, x: number, y: number,
  size: number, strength: number) {
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 4; column++) {
      const distance = Math.hypot(row - 1.5, column - 1.5);
      if (strength * (2.65 - distance) > BAYER[row][column]) {
        context.fillRect(Math.round(x + (column - 2) * size), Math.round(y + (row - 2) * size),
          Math.ceil(size), Math.ceil(size));
      }
    }
  }
}

const pitchSize = { FINE: 5.5, COARSE: 8, RISO: 11 };
const paperRGB = [239, 236, 228];
const inkRGB = [17, 17, 17];

export function makeCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function darkness(source: ToneMap, x: number, y: number) {
  const column = Math.max(0, Math.min(source.width - 1, Math.round(x)));
  const row = Math.max(0, Math.min(source.height - 1, Math.round(y)));
  return 1 - source.pixels[(row * source.width + column) * 4] / 255;
}

export function renderScreen(
  context: CanvasRenderingContext2D,
  source: ToneMap,
  settings: ScreenSettings,
  inverted: boolean,
  view = { x: 0, y: 0, zoom: 1, mesh: 1 },
) {
  const { width, height } = context.canvas;
  const image = context.createImageData(width, height);
  const spacing = pitchSize[settings.pitch] * view.mesh;
  const radians = settings.angle * Math.PI / 180;
  const cosine = Math.cos(radians);
  const sine = Math.sin(radians);
  const cellSize = Math.max(1.15, spacing * 0.31);
  const colors = inverted ? [inkRGB, paperRGB] : [paperRGB, inkRGB];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x * cosine + y * sine;
      const v = y * cosine - x * sine;
      const sourceX = view.x + x / view.zoom;
      const sourceY = view.y + y / view.zoom;
      let ink: boolean;

      if (settings.mode === 'BAYER') {
        const column = Math.floor(u / cellSize);
        const row = Math.floor(v / cellSize);
        const cellU = (column + 0.5) * cellSize;
        const cellV = (row + 0.5) * cellSize;
        const tone = darkness(source, view.x + (cellU * cosine - cellV * sine) / view.zoom,
          view.y + (cellU * sine + cellV * cosine) / view.zoom);
        ink = tone * 16 > BAYER[row & 3][column & 3] + 0.5;
      } else if (settings.mode === 'LINES') {
        const lineOffset = v - Math.round(v / spacing) * spacing;
        const tone = darkness(source, sourceX + lineOffset * sine / view.zoom,
          sourceY - lineOffset * cosine / view.zoom);
        ink = tone > 0.96 || Math.abs(lineOffset) < tone * spacing * 0.5;
      } else {
        const offsetU = u - Math.round(u / spacing) * spacing;
        const offsetV = v - Math.round(v / spacing) * spacing;
        const tone = darkness(source, sourceX - (offsetU * cosine - offsetV * sine) / view.zoom,
          sourceY - (offsetU * sine + offsetV * cosine) / view.zoom);
        const radiusSquared = Math.min(tone, 1 - tone) * spacing * spacing / Math.PI;
        if (tone <= 0.5) {
          ink = offsetU * offsetU + offsetV * offsetV < radiusSquared;
        } else {
          const holeU = spacing / 2 - Math.abs(offsetU);
          const holeV = spacing / 2 - Math.abs(offsetV);
          ink = holeU * holeU + holeV * holeV >= radiusSquared;
        }
      }

      const index = (y * width + x) * 4;
      const color = colors[Number(ink)];
      image.data[index] = color[0];
      image.data[index + 1] = color[1];
      image.data[index + 2] = color[2];
      image.data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
}

export function photoToneMap(image: HTMLImageElement, width: number, height: number): ToneMap {
  const canvas = makeCanvas(width, height);
  const context = canvas.getContext('2d')!;
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const scaledWidth = image.naturalWidth * scale;
  const scaledHeight = image.naturalHeight * scale;
  context.fillStyle = PAPER;
  context.fillRect(0, 0, width, height);
  context.drawImage(image, (width - scaledWidth) / 2, (height - scaledHeight) / 2,
    scaledWidth, scaledHeight);
  const { data } = context.getImageData(0, 0, width, height);
  for (let index = 0; index < data.length; index += 4) {
    const luminance = data[index] * 0.2126 + data[index + 1] * 0.7152 + data[index + 2] * 0.0722;
    data[index] = (luminance - 127.5) * 1.3 + 127.5;
  }
  return { width, height, pixels: data };
}

export function lockToInkPalette(context: CanvasRenderingContext2D) {
  const { width, height } = context.canvas;
  const image = context.getImageData(0, 0, width, height);
  for (let index = 0; index < image.data.length; index += 4) {
    const color = image.data[index] < 128 ? inkRGB : paperRGB;
    image.data[index] = color[0];
    image.data[index + 1] = color[1];
    image.data[index + 2] = color[2];
  }
  context.putImageData(image, 0, 0);
}

export function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
