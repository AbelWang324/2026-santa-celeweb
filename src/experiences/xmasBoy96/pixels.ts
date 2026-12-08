export const LCD_WIDTH = 160;
export const LCD_HEIGHT = 144;

export const ink = '#182431';
export const frost = '#81979e';
export const snow = '#edf0dc';
export const red = '#d45540';

const alphabet: Record<string, string> = {
  A: '010/101/111/101/101', B: '110/101/110/101/110', C: '011/100/100/100/011',
  D: '110/101/101/101/110', E: '111/100/110/100/111', F: '111/100/110/100/100',
  G: '011/100/101/101/011', H: '101/101/111/101/101', I: '111/010/010/010/111',
  J: '001/001/001/101/010', K: '101/101/110/101/101', L: '100/100/100/100/111',
  M: '10001/11011/10101/10001/10001', N: '1001/1101/1011/1001/1001',
  O: '010/101/101/101/010', P: '110/101/110/100/100', Q: '010/101/101/110/011',
  R: '110/101/110/101/101', S: '011/100/010/001/110', T: '111/010/010/010/010',
  U: '101/101/101/101/111', V: '101/101/101/101/010',
  W: '10001/10001/10101/11011/10001', X: '101/101/010/101/101', Y: '101/101/010/010/010',
  Z: '111/001/010/100/111',
  0: '111/101/101/101/111', 1: '010/110/010/010/111', 2: '110/001/010/100/111',
  3: '110/001/010/001/110', 4: '101/101/111/001/001', 5: '111/100/110/001/110',
  6: '011/100/110/101/010', 7: '111/001/010/010/010', 8: '010/101/010/101/010',
  9: '010/101/011/001/110',
  ' ': '00', '.': '0/0/0/0/1', '·': '0/0/1/0/0', ':': '0/1/0/1/0', "'": '1/1',
  '-': '000/000/111', '+': '000/010/111/010', '/': '001/001/010/100/100',
  '<': '001/010/100/010/001', '>': '100/010/001/010/100', '!': '1/1/1/0/1',
};

const glyphs = Object.fromEntries(
  Object.entries(alphabet).map(([char, pattern]) => [char, pattern.split('/')]),
);

export function rect(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

export function letters(
  ctx: CanvasRenderingContext2D, words: string, x: number, y: number, color = snow, size = 1, centered = false,
) {
  const characters = Array.from(words.toUpperCase(), (char) => glyphs[char] ?? glyphs[' ']);
  const width = characters.reduce((sum, glyph) => sum + glyph[0].length + 1, 0) - 1;
  let left = Math.round(x - (centered ? width * size / 2 : 0));
  ctx.fillStyle = color;
  for (const glyph of characters) {
    glyph.forEach((row, line) => {
      Array.from(row).forEach((pixel, column) => {
        if (pixel === '1') ctx.fillRect(left + column * size, y + line * size, size, size);
      });
    });
    left += (glyph[0].length + 1) * size;
  }
}

export function sprite(
  ctx: CanvasRenderingContext2D, rows: string[], x: number, y: number, size = 1, colors: readonly string[] = [ink, frost, snow, red],
) {
  const left = Math.floor(x);
  const top = Math.floor(y);
  rows.forEach((row, line) => {
    Array.from(row).forEach((pixel, column) => {
      if (pixel === '.') return;
      ctx.fillStyle = colors[Number(pixel)];
      ctx.fillRect(left + column * size, top + line * size, size, size);
    });
  });
}

const pinePixels = [
  '....1....', '....0....', '...020...', '...010...', '..02210..', '...010...',
  '..02110..', '.0221110.', '..01110..', '.0211110.', '022221110', '...00....',
];

export function pine(ctx: CanvasRenderingContext2D, x: number, bottom: number, size = 1, distant = false) {
  sprite(ctx, pinePixels, x, bottom - 12 * size, size, distant ? [frost, snow, frost] : undefined);
}

export const sleighPixels = [
  '......333...........', '.....3332...........', '.....2220...........',
  '....03320...333.....', '..3003330..33333....', '..333333333333330...',
  '...0333333333330...2', '....00000000000...2.', '.....2..2.....2..2..',
  '......22222222222...',
];

const deerPixels = [
  '..........1.1.', '.........111..', '.........11...', '.........1111.',
  '1..11111111...', '.1111111111...', '..11111111....', '..1..1..1.....',
  '.1....1..1....', '1.........1...',
];

export const giftPixels = [
  '...1.1...', '..1.1.1..', '..11111..', '.0000000.', '.3332333.', '.0000000.',
  '..33233..', '..33233..', '..33233..', '..00000..',
];

export function house(ctx: CanvasRenderingContext2D, x: number, base: number, width: number, smoke = false, time = 0) {
  const chimney = x + width - 7;
  rect(ctx, ink, chimney - 1, base - 25, 6, 14);
  rect(ctx, red, chimney, base - 23, 4, 12);
  rect(ctx, ink, x + 1, base - 13, width - 2, 13);
  rect(ctx, red, x + 3, base - 12, width - 6, 12);
  for (let row = 0; row < 9; row++) {
    const edge = Math.floor((9 - row) * width / 20);
    rect(ctx, row < 7 ? snow : ink, x + edge, base - 21 + row, width - edge * 2, 1);
  }
  rect(ctx, ink, x + Math.floor(width / 2) - 2, base - 7, 5, 7);
  rect(ctx, ink, x + 4, base - 10, 5, 5);
  rect(ctx, snow, x + 5, base - 9, 3, 3);
  if (smoke) {
    for (let puff = 0; puff < 3; puff++) {
      const rise = (Math.floor(time * 10) + puff * 5) % 15;
      rect(ctx, rise > 9 ? frost : snow, chimney + Math.sin(rise / 5) * 4, base - 27 - rise, 2, 1);
    }
  }
}

export function sky(ctx: CanvasRenderingContext2D, time: number) {
  rect(ctx, ink, 0, 0, LCD_WIDTH, LCD_HEIGHT);
  for (let i = 0; i < 38; i++) {
    const x = (11 + i * 41) % 155;
    const y = 5 + (i * 19) % 85;
    const bright = (i + Math.floor(time * 2)) % 5 === 0;
    rect(ctx, bright ? snow : frost, x, y, 1, 1);
    if (i % 9 === 0) {
      rect(ctx, bright ? snow : frost, x - 1, y, 3, 1);
      rect(ctx, bright ? snow : frost, x, y - 1, 1, 3);
    }
  }
}

export function hills(ctx: CanvasRenderingContext2D, y: number, offset = 0) {
  for (let x = 0; x < LCD_WIDTH; x += 2) {
    const far = Math.round(y + Math.sin((x + offset) / 17) * 6 + Math.cos((x + offset) / 31) * 5);
    const near = Math.round(y + 17 + Math.cos((x + offset) / 22) * 7);
    rect(ctx, frost, x, far, 2, LCD_HEIGHT - far);
    rect(ctx, snow, x, near, 2, LCD_HEIGHT - near);
  }
}

export function village(ctx: CanvasRenderingContext2D, time: number) {
  sky(ctx, time);
  hills(ctx, 85);
  for (let i = 0; i < 24; i++) pine(ctx, i * 7 - 3, 82 + (i * 13) % 16, 1, true);
  sprite(ctx, sleighPixels, 25 + ((time * 13 + 19) % 232) - 32, 30 + Math.sin(time * 2) * 3);
  const teamX = 25 + ((time * 13 + 19) % 232) - 32;
  const teamY = 30 + Math.sin(time * 2) * 3;
  for (let i = 0; i < 3; i++) {
    rect(ctx, frost, teamX + 18 + i * 22, teamY + 6 - i, 9, 1);
    sprite(ctx, deerPixels, teamX + 25 + i * 22, teamY - 2 - i);
  }
  for (let y = 93; y < 128; y++) {
    const bend = 74 + Math.sin((y - 93) / 7) * ((y - 93) / 3);
    rect(ctx, y < 104 ? snow : frost, bend, y, (y - 92) / 4 + 1, 1);
  }
  house(ctx, 53, 100, 19, true, time);
  house(ctx, 102, 109, 21, true, time + 0.3);
  house(ctx, 24, 121, 30, true, time + 0.6);
  house(ctx, 117, 121, 29, true, time);
  pine(ctx, 5, 124, 2);
  pine(ctx, 88, 117);
  pine(ctx, 141, 130, 2);
}

export function titleScreen(ctx: CanvasRenderingContext2D, time: number) {
  village(ctx, time);
  rect(ctx, snow, 0, 128, LCD_WIDTH, 16);
  rect(ctx, frost, 0, 128, LCD_WIDTH, 1);
  letters(ctx, 'DEC 24 · PRESS START', 80, 132, ink, 2, true);
}
