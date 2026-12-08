import { HEIGHT, PALETTE, WIDTH, type Point } from './world';

type XY = readonly [number, number];

export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function rect(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

export function path(ctx: CanvasRenderingContext2D, points: readonly XY[]) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
}

// Draw diagonal edges in world pixels, including their stair steps in the baked layer.
export function poly(ctx: CanvasRenderingContext2D, color: string, ...points: XY[]) {
  ctx.fillStyle = color;
  const top = Math.floor(Math.min(...points.map((point) => point[1])));
  const bottom = Math.ceil(Math.max(...points.map((point) => point[1])));
  for (let y = top; y < bottom; y++) {
    const scan = y + 0.5;
    const edges: number[] = [];
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [x1, y1] = points[j];
      const [x2, y2] = points[i];
      if ((y1 > scan) !== (y2 > scan)) edges.push(x1 + (scan - y1) * (x2 - x1) / (y2 - y1));
    }
    edges.sort((a, b) => a - b);
    for (let i = 0; i + 1 < edges.length; i += 2) {
      const left = Math.round(edges[i]);
      ctx.fillRect(left, y, Math.round(edges[i + 1]) - left, 1);
    }
  }
}

export function line(ctx: CanvasRenderingContext2D, color: string, x1: number, y1: number, x2: number, y2: number) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))));
  ctx.fillStyle = color;
  for (let i = 0; i <= steps; i++) {
    ctx.fillRect(Math.round(x1 + (x2 - x1) * i / steps), Math.round(y1 + (y2 - y1) * i / steps), 1, 1);
  }
}

export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, flatten = 1) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(1, flatten);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  gradient.addColorStop(0, `rgba(${color},0.55)`);
  gradient.addColorStop(0.35, `rgba(${color},0.23)`);
  gradient.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(-r, -r, 2 * r, 2 * r);
  ctx.restore();
}

const GOLD = '255,174,76';
const SKY_BANDS = ['#13172b', '#151a30', '#172039', '#1d2742', '#222e4c', '#273653', '#2d3d5d'];
const SNOW = ['#64759e', '#7f92bb', '#a8c4e8', '#c4d6ee', '#dae7f6'];

export function star(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, pale = '#fff1be') {
  rect(ctx, pale, x - size, y, size * 2 + 1, 1);
  rect(ctx, pale, x, y - size, 1, size * 2 + 1);
  if (size >= 3) {
    rect(ctx, pale, x - 1, y - 1, 3, 3);
    rect(ctx, '#fff9e2', x, y, 1, 1);
  }
}

export function sky(ctx: CanvasRenderingContext2D) {
  rect(ctx, SKY_BANDS[0], 0, 0, WIDTH, HEIGHT);
  const rng = random(52);
  for (let band = 1; band < SKY_BANDS.length; band++) {
    const edge = 38 + band * 15;
    rect(ctx, SKY_BANDS[band], 0, edge, WIDTH, HEIGHT - edge);
    for (let i = 0; i < 940; i++) {
      const rise = rng() ** 2 * 11;
      rect(ctx, SKY_BANDS[band], rng() * WIDTH, edge - rise, 1, 1);
    }
  }
  for (let i = 0; i < 255; i++) {
    const x = rng() * WIDTH;
    const y = rng() * 145;
    const tone = rng();
    rect(ctx, tone < 0.45 ? '#394668' : tone < 0.86 ? '#63708f' : '#a9b5cf', x, y, tone > 0.97 ? 2 : 1, 1);
    if (tone > 0.97) rect(ctx, '#687896', x, y - 1, 1, 3);
  }
  const ridge: XY[] = [[0, 105], [18, 110], [51, 99], [70, 105], [92, 113], [114, 110],
    [153, 113], [182, 101], [231, 122], [274, 110], [315, 119], [357, 101], [388, 95], [429, 115], [480, 103]];
  poly(ctx, '#303e60', ...ridge, [480, 155], [0, 155]);
  for (let i = 0; i < 580; i++) {
    const x = rng() * WIDTH;
    const y = 110 + rng() * 52;
    rect(ctx, rng() > 0.55 ? '#35466a' : '#293754', x, y, 1 + Math.floor(rng() * 3), 1);
  }
}

export function pine(ctx: CanvasRenderingContext2D, x: number, y: number, height: number, width: number, seed: number, layer: 'far' | 'middle' | 'near' | 'tree') {
  const colors = {
    far: ['#273550', '#304666', '#3d5376', '#557096', '#7387ac'],
    middle: ['#202b48', '#2c4161', '#3f587b', '#667fa9', '#8ba5cc'],
    near: ['#15283d', '#203d50', '#315569', '#8baad1', '#b6cdef'],
    tree: ['#142c2b', '#1c3d34', '#315a49', '#527b67', '#a8c4c3'],
  }[layer];
  const rng = random(seed);
  const crown = y - height;
  const tiers = layer === 'tree' ? 8 : 6;
  poly(ctx, '#282333', [x - 3, y], [x - 3, y - 17], [x + 3, y - 19], [x + 5, y], [x + 1, y + 3]);
  rect(ctx, '#61473f', x - 1, y - 8, 2, 9);
  for (let tier = tiers - 1; tier >= 0; tier--) {
    const top = Math.round(crown + (tier / tiers) * height * 0.82);
    const depth = Math.round(height * (tier === 0 ? 0.26 : 0.23));
    const tip = x + Math.round((rng() - 0.5) * 4);
    const reach = Math.round(width * (tier + 2.2) / (tiers + 1.2) / 2);
    const left = tip - reach;
    const right = tip + reach;
    const base = top + depth;
    poly(ctx, colors[0], [tip, top], [tip + 3, top + 5], [right - 6, base - 7], [right, base - 4],
      [right - 3, base - 2], [right + 1, base], [right - 7, base + 3], [tip + 3, base], [tip, base + 3],
      [left + 5, base + 2], [left - 2, base], [left + 2, base - 3], [left - 1, base - 4], [left + 6, base - 7]);
    poly(ctx, colors[1], [tip, top], [right - 5, base - 6], [right - 1, base - 3], [right - 9, base - 1],
      [tip + 4, base - 3], [tip, base], [left + 5, base - 2], [left + 1, base - 3], [left + 7, base - 8]);
    poly(ctx, colors[2], [tip, top + 2], [tip + 3, top + 6], [right - 4, base - 5], [tip + 6, base - 6],
      [tip, base - 3], [left + 7, base - 4], [left + 3, base - 5], [left + 9, base - 9]);
    for (const direction of [-1, 1]) {
      for (let spray = 1; spray <= 3; spray++) {
        const px = tip + direction * reach * (0.25 + 0.21 * spray);
        const py = top + depth * (0.43 + 0.13 * spray);
        const length = Math.max(2, Math.floor(reach * (0.19 + rng() * 0.22)));
        poly(ctx, colors[3], [px - length * direction, py - 4], [px - direction, py - 1], [px + length * direction, py + 1],
          [px + length * direction, py + 3], [px, py + 2], [px - length * direction, py + 1]);
        if (layer !== 'tree' || (tier + spray) % 3 === 0) line(ctx, colors[4], px - length * direction, py - 3, px + length * direction, py + 1);
      }
    }
    if (tier === 0) poly(ctx, colors[4], [tip, top], [tip + 2, top + 6], [tip + 5, top + 10],
      [tip + 1, top + 9], [tip, top + 12], [tip - 2, top + 8], [tip - 4, top + 10]);
    for (let i = 0; i < reach / 1.25; i++) {
      const px = tip + (rng() - 0.5) * reach * 1.65;
      const py = base - 2 - rng() * (depth * 0.33);
      rect(ctx, rng() > 0.57 ? colors[2] : colors[0], px, py, rng() > 0.75 ? 2 : 1, 1);
    }
    if (layer === 'tree') {
      for (let i = 0; i < reach; i++) {
        const px = tip + (rng() - .5) * reach * 1.4;
        const py = top + depth * (.65 + rng() * .28);
        const shade = rng() > .47 ? '#557553' : '#244837';
        line(ctx, shade, px, py, px + (px > tip ? 2 : -2), py + 1);
      }
    }
  }
}

function pineForest(ctx: CanvasRenderingContext2D) {
  const rng = random(601);
  for (let i = 0; i < 56; i++) {
    pine(ctx, i * 9 + rng() * 7 - 12, 164 + rng() * 10, 28 + rng() * 38, 12 + rng() * 13, i + 29, 'far');
  }
  for (const [x, y, height, width] of [
    [5, 151, 110, 53], [37, 152, 100, 46], [67, 151, 89, 39], [99, 158, 69, 33],
    [184, 164, 64, 34], [225, 162, 63, 30], [249, 159, 55, 24], [327, 154, 66, 42],
    [353, 162, 111, 58], [381, 158, 97, 44], [443, 156, 100, 49], [478, 154, 109, 43],
  ]) pine(ctx, x, y, height, width, x + 7, 'middle');
  for (const [x, y, height, width] of [[11, 159, 122, 54], [44, 153, 94, 39], [356, 168, 119, 62], [468, 169, 104, 49]]) {
    pine(ctx, x, y, height, width, x + 29, 'near');
  }
}

function snowBank(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const points: XY[] = [[x, y], [x + w * .17, y - h * .62], [x + w * .32, y - h * .7],
    [x + w * .51, y - h], [x + w * .7, y - h * .72], [x + w * .86, y - h * .62],
    [x + w, y], [x + w * .83, y + h * .35], [x + w * .54, y + h * .55], [x + w * .15, y + h * .3]];
  poly(ctx, SNOW[0], ...points);
  poly(ctx, SNOW[2], ...points.slice(0, 7), [x + w * .55, y + h * .2], [x + w * .18, y + h * .23]);
  poly(ctx, SNOW[3], ...points.slice(1, 6), [x + w * .77, y - h * .15], [x + w * .32, y + h * .05]);
}

function ground(ctx: CanvasRenderingContext2D) {
  rect(ctx, SNOW[1], 0, 153, WIDTH, HEIGHT - 153);
  poly(ctx, '#526489', [0, 153], [88, 146], [159, 154], [216, 145], [264, 158],
    [343, 153], [398, 146], [480, 157], [480, 173], [0, 173]);
  poly(ctx, '#8fa7cc', [0, 181], [51, 173], [139, 173], [199, 157], [223, 157], [241, 161],
    [326, 165], [387, 159], [480, 169], [480, 255], [411, 259], [337, 247], [192, 248], [157, 258], [0, 252]);
  const rng = random(3789);
  for (let i = 0; i < 210; i++) {
    const x = rng() * WIDTH - 12;
    const y = 163 + rng() * (HEIGHT - 161);
    const w = 3 + rng() * 23;
    poly(ctx, SNOW[Math.floor(rng() * 4)], [x, y], [x + w * .2, y - 1], [x + w * .73, y - 1], [x + w, y + 1],
      [x + w * .55, y + 2], [x + 2, y + 1]);
  }
}

function pool(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  const h = Math.round(w * 0.2);
  poly(ctx, '#b9c9e3', [x - w, y], [x - w * .74, y - h * .7], [x - w * .27, y - h], [x + w * .45, y - h * .8],
    [x + w * .78, y - h * .5], [x + w, y + h * .2], [x + w * .63, y + h * .7], [x + w * .08, y + h],
    [x - w * .6, y + h * .76]);
  poly(ctx, '#e0cfba', [x - w * .67, y], [x - w * .5, y - h * .6], [x + w * .17, y - h * .68],
    [x + w * .65, y - h * .16], [x + w * .56, y + h * .46], [x, y + h * .69], [x - w * .44, y + h * .48]);
  glow(ctx, x, y, w, '255,199,118', 0.34);
}

function cobblestone(ctx: CanvasRenderingContext2D) {
  const edge: XY[] = [[247, 155], [266, 155], [270, 164], [254, 179], [267, 193], [310, 202],
    [349, 192], [365, 186], [396, 182], [480, 196], [480, 255], [462, 263], [426, 264],
    [408, 270], [212, 270], [224, 257], [209, 250], [188, 245], [176, 236], [183, 226],
    [197, 217], [224, 213], [229, 205], [238, 199], [237, 191], [241, 185], [229, 177], [240, 171]];
  ctx.save();
  path(ctx, edge);
  ctx.clip();
  rect(ctx, '#323c5a', 168, 153, 312, 120);
  const rng = random(98);
  const faces = ['#464e6b', '#505974', '#57617e', '#666d83', '#586583', '#3e4866', '#6d7186', '#696784'];
  let row = 0;
  for (let y = 154; y < 273; row++) {
    const depth = 1 + (y - 154) / 90;
    const h = Math.round(3.2 * depth);
    for (let x = 155 - (row % 2) * 8; x < WIDTH; ) {
      const w = Math.round((6 + rng() * 6) * depth);
      const offset = (rng() > .5 ? 1 : 0);
      const yy = y + offset;
      poly(ctx, faces[Math.floor(rng() * faces.length)], [x + 2, yy], [x + w - 1, yy], [x + w, yy + h - 2],
        [x + w - 2, yy + h - 1], [x, yy + h - 1], [x, yy + 2]);
      rect(ctx, rng() < .22 ? '#9a9daf' : '#686f88', x + 2, yy, w - 4, 1);
      if (rng() < .3) rect(ctx, '#343c56', x + 3 + rng() * (w - 4), yy + h - 2, 2, 1);
      x += w + 1;
    }
    y += h;
  }
  for (let i = 0; i < 138; i++) {
    const x = 172 + rng() * 308;
    const y = 154 + rng() * 111;
    const w = 2 + rng() * 13;
    poly(ctx, rng() < .2 ? '#c1d1e8' : '#8c9bbb', [x, y], [x + 3, y - 1], [x + w, y - 1],
      [x + w + 2, y], [x + w * .7, y + 1], [x + 1, y + 1]);
  }
  ctx.restore();
}

function rails(ctx: CanvasRenderingContext2D) {
  poly(ctx, '#5b6584', [223, 151], [230, 151], [116, 270], [6, 270], [55, 238], [134, 203]);
  const rng = random(35);
  for (let i = 0; i < 20; i++) {
    const t = (i / 19) ** 2.45;
    const y = 152 + t * 119;
    const x = 223 - t * 218;
    const w = 6 + t * 109;
    const h = 1 + t * 4;
    poly(ctx, '#343044', [x - 2, y], [x + w, y], [x + w - 4, y + h + 1], [x - 6, y + h + 1]);
    line(ctx, i % 3 === 0 ? '#99b1d1' : '#7b6766', x + rng() * 3, y, x + w - 3, y);
  }
  for (const [start, end] of [[223, 8], [230, 112]]) {
    poly(ctx, '#202539', [start - 1, 151], [start + 2, 151], [end + 4, 270], [end - 3, 270]);
    line(ctx, '#a3a9ba', start, 153, end - 1, 269);
    line(ctx, '#596982', start + 1, 153, end + 1, 269);
  }
}

function chimney(ctx: CanvasRenderingContext2D, x: number, y: number, h: number) {
  rect(ctx, '#342735', x, y, 12, h);
  rect(ctx, '#61443d', x + 1, y + 2, 8, h - 2);
  for (let i = 3; i < h; i += 4) {
    rect(ctx, '#45343d', x + 1, y + i, 9, 1);
    rect(ctx, '#7b5246', x + (i % 3) + 1, y + i + 1, 4, 1);
  }
  rect(ctx, '#231f30', x - 2, y - 1, 16, 3);
  rect(ctx, '#a8c4e8', x - 2, y - 3, 15, 2);
  rect(ctx, '#d4e5f7', x + 1, y - 4, 9, 1);
}

function boards(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number, vertical = false) {
  const rng = random(seed);
  const tones = ['#4a3035', '#5a3b39', '#65443d', '#705048', '#84543f', '#523536'];
  rect(ctx, tones[0], x, y, w, h);
  const cross = vertical ? w : h;
  const along = vertical ? h : w;
  for (let r = 0; r < cross; r += 5) {
    const color = tones[Math.floor(rng() * tones.length)];
    if (vertical) rect(ctx, color, x + r, y, Math.min(4, cross - r), h);
    else rect(ctx, color, x, y + r, w, Math.min(4, cross - r));
    for (let n = 0; n < along / 12; n++) {
      const grain = 2 + Math.floor(rng() * Math.min(along, 9));
      const start = rng() * (along - grain);
      const groove = tones[rng() < .5 ? 0 : 4];
      if (vertical) rect(ctx, groove, x + r + 1, y + start, 1, grain);
      else rect(ctx, groove, x + start, y + r + 1, grain, 1);
    }
  }
}

function pane(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, columns: number, rows: number) {
  rect(ctx, '#251e2b', x - 3, y - 3, w + 6, h + 6);
  rect(ctx, '#976b4d', x - 2, y - 2, w + 4, h + 4);
  rect(ctx, '#3e282d', x - 1, y - 1, w + 2, h + 2);
  rect(ctx, '#ffbe5c', x, y, w, h);
  rect(ctx, '#ffd490', x + 1, y + 1, w - 2, h - 2);
  rect(ctx, '#ffebae', x + 1, y + 1, 2, h - 3);
  rect(ctx, '#fff2bd', x + 1, y + 1, w - 2, 1);
  rect(ctx, '#e1924c', x + 1, y + h - 3, w - 2, 2);
  for (let i = 1; i < columns; i++) rect(ctx, '#624034', x + (w / columns) * i, y, 1, h);
  for (let i = 1; i < rows; i++) rect(ctx, '#734532', x, y + (h / rows) * i, w, 1);
  rect(ctx, '#b1825b', x - 3, y + h + 1, w + 6, 2);
}

function chalet(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  chimney(ctx, 22, -69, 20);
  poly(ctx, '#312939', [-26, -1], [-26, -42], [0, -68], [25, -44], [43, -45], [43, -2]);
  boards(ctx, -24, -45, 49, 44, 13);
  boards(ctx, 25, -45, 17, 41, 28, true);
  poly(ctx, '#825e53', [-24, -43], [0, -67], [25, -43]);
  poly(ctx, '#697ca1', [-35, -44], [-4, -75], [23, -73], [52, -47], [27, -43], [0, -67], [-26, -40]);
  poly(ctx, SNOW[3], [-34, -47], [-5, -77], [24, -75], [51, -50], [29, -47], [0, -71], [-29, -43]);
  line(ctx, '#d5e4f6', -33, -47, -5, -77);
  line(ctx, '#b3c9e4', -5, -77, 25, -74);
  pane(ctx, -6, -52, 11, 13, 2, 2);
  pane(ctx, 29, -30, 8, 11, 2, 2);
  rect(ctx, '#302631', -11, -30, 18, 30);
  rect(ctx, '#795346', -9, -28, 14, 28);
  rect(ctx, '#47343b', -7, -25, 10, 12);
  rect(ctx, '#724e44', -6, -24, 8, 10);
  rect(ctx, '#ba956b', 1, -12, 2, 2);
  rect(ctx, '#8d7882', -13, -2, 22, 2);
  rect(ctx, '#514f63', -15, 0, 26, 2);
  glow(ctx, 0, -46, 15, GOLD);
  ctx.restore();
}

function bench(ctx: CanvasRenderingContext2D, x: number, y: number, width: number) {
  poly(ctx, '#525979', [x - 5, y + 1], [x + width - 5, y + 1], [x + width + 6, y + 5], [x + 4, y + 5]);
  rect(ctx, '#242437', x + 2, y - 12, 2, 14);
  rect(ctx, '#242437', x + width - 5, y - 13, 2, 14);
  rect(ctx, '#372b33', x, y - 11, width, 6);
  rect(ctx, '#86604d', x, y - 11, width, 2);
  rect(ctx, '#65483f', x + 1, y - 8, width - 2, 1);
  poly(ctx, '#573f39', [x, y - 5], [x + width, y - 5], [x + width + 2, y - 2], [x + 1, y - 2]);
  rect(ctx, '#221f30', x + 1, y - 2, width + 1, 2);
  rect(ctx, '#adc3e0', x - 1, y - 12, width - 4, 1);
}

function lamp(ctx: CanvasRenderingContext2D, x: number, y: number, h: number) {
  const top = y - h;
  glow(ctx, x, top + 7, h * 0.49, GOLD);
  rect(ctx, '#25263b', x - 5, y - 2, 11, 3);
  rect(ctx, '#333348', x - 3, y - 8, 7, 7);
  rect(ctx, '#62617a', x - 2, y - 8, 1, 6);
  rect(ctx, '#242638', x - 2, top + 12, 5, h - 20);
  rect(ctx, '#575367', x - 1, top + 15, 1, h - 26);
  rect(ctx, '#1b2034', x + 1, top + 14, 2, h - 23);
  rect(ctx, '#857060', x - 3, top + 16, 7, 1);
  rect(ctx, '#4e4b60', x - 4, y - 9, 9, 1);
  poly(ctx, '#251f2d', [x - 7, top + 2], [x + 7, top + 2], [x + 4, top + 13], [x + 2, top + 16], [x - 2, top + 16], [x - 5, top + 12]);
  poly(ctx, '#ffbe5c', [x - 5, top + 4], [x + 5, top + 4], [x + 3, top + 12], [x - 3, top + 12]);
  poly(ctx, '#fff0bd', [x - 3, top + 4], [x + 2, top + 4], [x + 1, top + 12], [x - 2, top + 12]);
  line(ctx, '#9b603d', x + 3, top + 4, x + 2, top + 12);
  poly(ctx, '#242031', [x - 8, top + 3], [x - 6, top], [x, top - 5], [x + 6, top], [x + 8, top + 3]);
  line(ctx, '#665361', x - 5, top, x, top - 4);
  rect(ctx, '#292638', x - 1, top - 7, 3, 2);
  rect(ctx, '#937764', x - 5, top + 3, 11, 1);
  rect(ctx, '#afc5df', x - 6, y + 1, 13, 1);
}

const LETTERS: Record<string, string[]> = {
  A: ['010', '101', '111', '101', '101'], C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'],
  H: ['101', '101', '111', '101', '101'], I: ['111', '010', '010', '010', '111'],
  M: ['101', '111', '111', '101', '101'], N: ['101', '111', '111', '111', '101'],
  O: ['010', '101', '101', '101', '010'], P: ['110', '101', '110', '100', '100'],
  R: ['110', '101', '110', '101', '101'], S: ['011', '100', '010', '001', '110'],
  T: ['111', '010', '010', '010', '010'], W: ['101', '101', '111', '111', '101'],
};

function letters(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, scale = 1) {
  Array.from(text).forEach((letter, i) => {
    LETTERS[letter]?.forEach((row, py) => {
      Array.from(row).forEach((dot, px) => {
        if (dot === '1') rect(ctx, color, x + (i * 4 + px) * scale, y + py * scale, scale, scale);
      });
    });
  });
}

function sign(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, scale = 1) {
  const w = (text.length * 4 - 1) * scale + 10;
  const h = 5 * scale + 8;
  rect(ctx, '#271f2b', x, y, w, h);
  rect(ctx, '#957050', x + 1, y + 1, w - 2, h - 2);
  rect(ctx, '#c58e61', x + 3, y + 2, w - 6, h - 4);
  rect(ctx, '#e1ad76', x + 4, y + 2, w - 8, 1);
  rect(ctx, '#71503d', x + 3, y + h - 3, w - 6, 1);
  rect(ctx, '#d2ddeb', x + 3, y - 1, w - 8, 1);
  letters(ctx, text, x + 5, y + 4, '#432932', scale);
}

function station(ctx: CanvasRenderingContext2D) {
  const platform: XY[] = [[-18, 184], [56, 168], [110, 166], [96, 188], [52, 207], [-12, 245]];
  poly(ctx, '#211f33', [-12, 246], [51, 204], [95, 187], [95, 197], [53, 217], [-12, 258]);
  for (const [x, y, h] of [[12, 234, 17], [35, 222, 15], [53, 211, 16], [70, 205, 11], [88, 197, 11]]) {
    rect(ctx, '#3a2932', x, y, 5, h);
    rect(ctx, '#6d4c43', x, y, 2, h - 2);
  }
  ctx.save();
  path(ctx, platform);
  ctx.clip();
  boards(ctx, -18, 167, 130, 77, 818);
  for (const [x, y, w] of [[1, 205, 26], [22, 202, 25], [2, 221, 12], [36, 211, 10], [39, 193, 16], [72, 179, 17], [47, 183, 9]]) {
    snowBank(ctx, x - 8, y, w, 3);
  }
  ctx.restore();
  line(ctx, '#875e4e', 0, 238, 54, 206);
  line(ctx, '#9c735c', 54, 206, 96, 187);
  ctx.save();
  path(ctx, [[-19, 183], [-19, 112], [21, 83], [73, 124], [73, 180], [38, 188]]);
  ctx.clip();
  boards(ctx, -20, 84, 100, 106, 52);
  poly(ctx, '#6d463c', [-18, 122], [21, 83], [67, 123]);
  for (let x = -6; x < 67; x += 6) line(ctx, '#51353a', x, 94, x, 122);
  ctx.restore();
  pane(ctx, 3, 139, 21, 21, 2, 2);
  rect(ctx, '#2b2634', 42, 138, 14, 42);
  rect(ctx, '#8e634a', 43, 139, 12, 1);
  rect(ctx, '#573b3a', 44, 141, 10, 38);
  for (let y = 143; y <= 158; y += 3) rect(ctx, '#a39483', 46, y, y % 2 ? 6 : 5, 1);
  for (const [x, y] of [[-2, 124], [32, 123], [65, 123], [91, 131]]) {
    rect(ctx, '#2b222e', x, y, 6, 61 - (x > 64 ? 13 : 0));
    rect(ctx, '#8e5c46', x + 1, y + 1, 2, 58 - (x > 64 ? 13 : 0));
    line(ctx, '#9f6b51', x + 3, y + 13, x + 13, y + 2);
  }
  poly(ctx, '#2a2433', [-20, 122], [17, 77], [49, 80], [101, 114], [112, 130], [70, 128], [20, 86], [-20, 131]);
  poly(ctx, '#845541', [-17, 121], [20, 82], [74, 124], [71, 128], [21, 88], [-18, 128]);
  poly(ctx, SNOW[1], [-19, 118], [16, 75], [52, 78], [100, 112], [114, 125], [73, 125], [20, 80], [-19, 125]);
  poly(ctx, SNOW[3], [-18, 114], [15, 72], [53, 76], [101, 111], [112, 122], [77, 121], [69, 117], [19, 78], [-19, 122]);
  poly(ctx, '#b6cbed', [21, 75], [55, 76], [101, 111], [110, 121], [85, 120], [64, 108]);
  line(ctx, '#e1edfc', -10, 108, 15, 73);
  line(ctx, '#e4efff', 15, 73, 29, 74);
  sign(ctx, 'STATION', 18, 118);
  bench(ctx, 52, 175, 27);
  glow(ctx, 13, 152, 26, GOLD);
}

function tram(ctx: CanvasRenderingContext2D) {
  poly(ctx, '#283044', [96, 201], [155, 175], [193, 154], [207, 159], [173, 194], [146, 217], [101, 216]);
  poly(ctx, '#231f2b', [147, 143], [194, 117], [197, 165], [155, 204]);
  poly(ctx, '#56372f', [151, 136], [195, 115], [195, 164], [151, 194]);
  poly(ctx, '#78503c', [152, 139], [194, 119], [194, 158], [151, 185]);
  for (let i = 0; i < 6; i++) {
    const x = 154 + i * 6.7;
    const y = 137 - i * 2.7;
    poly(ctx, '#2b222c', [x - 1, y - 1], [x + 6, y - 4], [x + 6, y + 27], [x - 1, y + 33]);
    poly(ctx, '#d58a48', [x, y + 1], [x + 5, y - 2], [x + 5, y + 24], [x, y + 28]);
    poly(ctx, '#ffd48a', [x + 1, y + 1], [x + 4, y - 1], [x + 4, y + 19], [x + 1, y + 23]);
    line(ctx, '#fff0b3', x + 1, y + 2, x + 1, y + 16);
    line(ctx, '#9f6542', x, y + 11, x + 5, y + 7);
  }
  line(ctx, '#b67b50', 151, 177, 195, 144);
  line(ctx, '#392932', 153, 183, 193, 153);
  line(ctx, '#a37049', 154, 186, 194, 155);
  line(ctx, '#b8895c', 154, 196, 195, 162);
  for (const [x, y] of [[164, 194], [182, 178], [190, 169]]) {
    rect(ctx, '#1c2030', x, y, 6, 8);
    rect(ctx, '#514553', x + 1, y + 2, 3, 4);
  }
  poly(ctx, '#30242e', [97, 134], [104, 127], [148, 127], [156, 134], [154, 201], [149, 208],
    [103, 207], [96, 201]);
  rect(ctx, '#573531', 99, 135, 53, 64);
  rect(ctx, '#92604a', 100, 137, 51, 35);
  rect(ctx, '#674034', 101, 173, 49, 25);
  rect(ctx, '#be8c5a', 101, 175, 49, 1);
  rect(ctx, '#523039', 104, 177, 43, 20);
  rect(ctx, '#a06b49', 105, 178, 41, 1);
  rect(ctx, '#3e2731', 105, 196, 40, 1);
  pane(ctx, 103, 139, 12, 28, 1, 1);
  pane(ctx, 119, 138, 14, 29, 1, 1);
  pane(ctx, 137, 139, 10, 28, 1, 1);
  poly(ctx, '#8b5339', [119, 167], [120, 161], [124, 156], [125, 152], [123, 151], [123, 148],
    [127, 147], [129, 149], [131, 150], [130, 152], [132, 156], [133, 158], [133, 167]);
  line(ctx, '#aa6842', 120, 163, 126, 157);
  rect(ctx, '#4e3535', 121, 165, 12, 2);
  rect(ctx, '#392a2e', 109, 164, 6, 3);
  rect(ctx, '#c29162', 100, 171, 53, 2);
  rect(ctx, '#2b2939', 97, 201, 57, 8);
  rect(ctx, '#b4c8dd', 97, 200, 57, 2);
  rect(ctx, '#7183a0', 99, 203, 54, 2);
  rect(ctx, '#292838', 100, 208, 51, 6);
  for (let x = 103; x < 150; x += 5) rect(ctx, '#525267', x, 209, 2, 3);
  rect(ctx, '#1f2332', 112, 213, 30, 2);
  poly(ctx, '#312534', [96, 133], [101, 124], [114, 121], [154, 121], [190, 108], [201, 113],
    [197, 124], [156, 137], [98, 137]);
  poly(ctx, '#ab7a55', [101, 124], [105, 120], [152, 119], [187, 108], [199, 112], [196, 117], [155, 131], [97, 132]);
  poly(ctx, SNOW[1], [95, 131], [100, 124], [110, 121], [152, 121], [189, 109], [198, 111], [199, 114],
    [157, 129], [108, 128], [99, 132]);
  poly(ctx, SNOW[3], [99, 126], [104, 122], [111, 120], [153, 120], [189, 108], [198, 111],
    [157, 126], [111, 125]);
  poly(ctx, '#392831', [111, 120], [113, 114], [136, 113], [183, 103], [194, 107], [187, 113], [143, 121]);
  rect(ctx, '#ffcc7c', 117, 115, 18, 3);
  for (let i = 0; i < 7; i++) rect(ctx, '#f2b267', 142 + i * 6, 116 - i * 1.5, 4, 3);
  poly(ctx, '#acbfdc', [108, 114], [116, 111], [139, 110], [184, 101], [193, 105], [155, 113], [135, 114]);
  rect(ctx, '#35313e', 124, 105, 9, 7);
  rect(ctx, '#6b5451', 124, 104, 10, 2);
  line(ctx, '#222438', 159, 107, 151, 88);
  line(ctx, '#222438', 151, 88, 159, 80);
  line(ctx, '#4a4353', 159, 80, 177, 80);
  line(ctx, '#27293c', 169, 80, 174, 103);
  line(ctx, '#24283c', 58, 42, 161, 80);
  line(ctx, '#262b40', 175, 80, 233, 99);
  glow(ctx, 122, 150, 43, GOLD);
  glow(ctx, 125, 187, 29, GOLD);
  rect(ctx, '#372b32', 119, 183, 13, 8);
  rect(ctx, '#a86640', 120, 182, 11, 10);
  rect(ctx, '#ffbe5c', 121, 183, 9, 8);
  rect(ctx, '#fff1ba', 123, 184, 5, 6);
  rect(ctx, '#fff7dd', 124, 185, 3, 4);
  rect(ctx, '#dec694', 155, 165, 2, 17);
  rect(ctx, '#493843', 157, 167, 1, 15);
}

function cocoa(ctx: CanvasRenderingContext2D) {
  const facade: XY[] = [[367, 188], [367, 128], [415, 72], [466, 126], [466, 190], [422, 195]];
  poly(ctx, '#302638', ...facade, [480, 187], [480, 161], [466, 125]);
  ctx.save();
  path(ctx, facade);
  ctx.clip();
  boards(ctx, 367, 79, 100, 118, 212, true);
  rect(ctx, '#755044', 368, 120, 100, 4);
  rect(ctx, '#412c36', 367, 125, 100, 3);
  rect(ctx, '#946048', 368, 128, 99, 1);
  ctx.restore();
  boards(ctx, 466, 131, 14, 56, 10);
  rect(ctx, '#372936', 464, 129, 4, 59);
  rect(ctx, '#8b5945', 465, 132, 1, 53);
  pane(ctx, 472, 138, 8, 27, 1, 2);
  chimney(ctx, 449, 62, 32);
  poly(ctx, '#2d2431', [359, 130], [410, 69], [433, 67], [480, 112], [480, 138], [468, 131], [414, 79], [369, 137]);
  poly(ctx, '#8e5b42', [361, 132], [414, 73], [469, 130], [465, 135], [415, 82], [368, 135]);
  line(ctx, '#b27b51', 370, 130, 415, 78);
  line(ctx, '#b27b51', 415, 78, 462, 128);
  poly(ctx, SNOW[1], [355, 127], [407, 65], [429, 64], [480, 110], [480, 134], [468, 129], [415, 74], [362, 134]);
  poly(ctx, SNOW[3], [355, 123], [405, 63], [430, 62], [480, 104], [480, 131], [469, 125], [415, 70], [359, 129]);
  poly(ctx, '#a5badb', [410, 64], [430, 63], [480, 104], [480, 128], [469, 123], [463, 112], [451, 105]);
  line(ctx, '#ebf1ff', 359, 122, 406, 64);
  line(ctx, '#e0edff', 406, 64, 430, 63);
  pane(ctx, 410, 93, 13, 16, 2, 2);
  sign(ctx, 'COCOA', 393, 113, 2);
  rect(ctx, '#282330', 373, 140, 27, 49);
  rect(ctx, '#ae7651', 374, 141, 25, 2);
  rect(ctx, '#79513f', 376, 143, 21, 45);
  rect(ctx, '#422c33', 377, 144, 19, 43);
  rect(ctx, '#69453d', 378, 146, 17, 39);
  pane(ctx, 380, 147, 14, 14, 2, 2);
  rect(ctx, '#4e3437', 380, 170, 13, 12);
  rect(ctx, '#815542', 381, 171, 11, 10);
  rect(ctx, '#e4b570', 393, 167, 2, 2);
  rect(ctx, '#3d2c37', 371, 188, 31, 3);
  rect(ctx, '#9a8d83', 370, 188, 32, 1);
  pane(ctx, 404, 142, 49, 32, 3, 2);
  for (let x = 405; x <= 451; x++) {
    const y = 143 + Math.sin((x - 405) * Math.PI / 15.5) ** 2 * 4;
    rect(ctx, '#8b623a', x, y, 1, 1);
    if (x % 4 === 1) rect(ctx, x % 8 === 1 ? '#a4473d' : '#60724d', x, y + 1, 2, 2);
  }
  for (const [x, tone] of [[409, '#ac6549'], [425, '#bc443c'], [440, '#825648']] as const) {
    rect(ctx, '#b9774c', x, 171, 11, 2);
    rect(ctx, '#6c493b', x + 1, 165, 7, 6);
    rect(ctx, tone, x + 1, 164, 6, 6);
    rect(ctx, '#f7cb8d', x + 1, 164, 5, 1);
    rect(ctx, '#df945f', x + 1, 166, 1, 3);
    rect(ctx, tone, x + 7, 166, 2, 1);
    rect(ctx, tone, x + 8, 167, 1, 2);
  }
  rect(ctx, '#b7835d', 401, 175, 55, 2);
  rect(ctx, '#643d36', 403, 177, 52, 2);
  rect(ctx, '#ffe1a2', 403, 174, 49, 1);
  glow(ctx, 428, 157, 49, GOLD);
  glow(ctx, 416, 100, 20, GOLD);
  glow(ctx, 387, 152, 21, GOLD);
  snowBank(ctx, 361, 193, 20, 5);
  snowBank(ctx, 415, 196, 47, 6);
}

export const TREE_LIGHTS: { x: number; y: number; color: string; phase: number; size: number }[] = [];
const lightRandom = random(901);
for (let row = 0; row < 7; row++) {
  const width = 8 + row * 5.6;
  const count = 4 + row * 2;
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1);
    TREE_LIGHTS.push({
      x: 304 + (u * 2 - 1) * width, y: 112 + row * 11.9 + Math.sin(u * Math.PI) * (4 + row * .7) - u * 3,
      color: ['#ffcc7b', '#ffdc91', '#ffe6ad', '#f69155', '#caffd5'][Math.floor(lightRandom() * 5)],
      phase: lightRandom() * 7, size: lightRandom() > .6 ? 2 : 1,
    });
  }
}

function christmasTree(ctx: CanvasRenderingContext2D) {
  snowBank(ctx, 258, 207, 94, 8);
  pool(ctx, 306, 205, 46);
  poly(ctx, '#8b7b82', [285, 204], [311, 204], [329, 210], [307, 213], [277, 210]);
  pine(ctx, 304, 203, 102, 98, 75, 'tree');
  for (let i = 1; i < TREE_LIGHTS.length; i++) {
    const a = TREE_LIGHTS[i - 1];
    const b = TREE_LIGHTS[i];
    if (b.x > a.x) line(ctx, '#73694a', a.x, a.y, b.x, b.y);
  }
  const rng = random(9);
  for (let i = 0; i < 40; i++) {
    const y = 117 + rng() * 82;
    const x = 304 + (rng() - .5) * (y - 98) * .83;
    const colors = ['#c74345', '#eabd61', '#7298d2', '#ba8bdb', '#eb8165'];
    const color = colors[i % colors.length];
    if (i % 3 === 0) {
      rect(ctx, '#192b2d', x - 2, y, 5, 3);
      rect(ctx, '#d6a86a', x, y - 2, 1, 1);
      rect(ctx, color, x - 1, y - 1, 3, 4);
      rect(ctx, color, x - 2, y, 5, 2);
      rect(ctx, '#ffdeaa', x - 1, y, 1, 1);
    } else {
      rect(ctx, '#192b2d', x - 1, y, 4, 3);
      rect(ctx, color, x, y - 1, 2, 3);
      rect(ctx, color, x - 1, y, 4, 1);
      rect(ctx, '#ffdeaa', x, y - 1, 1, 1);
    }
  }
  glow(ctx, 304, 100, 29, GOLD);
  poly(ctx, '#b56e39', [304, 91], [306, 97], [313, 97], [308, 102], [310, 108], [304, 105],
    [298, 108], [300, 103], [295, 98], [301, 97]);
  poly(ctx, '#ffbe5c', [304, 92], [306, 98], [311, 98], [307, 102], [308, 106], [304, 104],
    [299, 106], [301, 102], [297, 99], [302, 98]);
  star(ctx, 304, 100, 3);
}

export function createTown() {
  const backdrop = document.createElement('canvas');
  backdrop.width = WIDTH;
  backdrop.height = HEIGHT;
  const skyContext = backdrop.getContext('2d');
  if (skyContext) sky(skyContext);
  const scenery = document.createElement('canvas');
  scenery.width = WIDTH;
  scenery.height = HEIGHT;
  const ctx = scenery.getContext('2d');
  if (!ctx) return { backdrop, scenery };
  pineForest(ctx);
  ground(ctx);
  rails(ctx);
  cobblestone(ctx);
  chalet(ctx, 110, 151, .91);
  chalet(ctx, 143, 146, .68);
  chalet(ctx, 249, 166, .9);
  snowBank(ctx, 220, 167, 20, 3);
  station(ctx);
  tram(ctx);
  cocoa(ctx);
  bench(ctx, 349, 181, 27);
  bench(ctx, 451, 195, 29);
  for (const [x, y, width, height] of [[17, 197, 27, 63], [191, 204, 29, 70], [214, 174, 15, 41], [470, 211, 23, 72]]) {
    pool(ctx, x, y, width);
    lamp(ctx, x, y, height);
  }
  christmasTree(ctx);
  snowBank(ctx, 4, 247, 38, 6);
  snowBank(ctx, 202, 237, 31, 5);
  snowBank(ctx, 446, 222, 15, 3);
  snowBank(ctx, 454, 252, 38, 6);
  return { backdrop, scenery };
}

export function ornamentSprite(ctx: CanvasRenderingContext2D, pixels: number[], x: number, y: number) {
  pixels.forEach((value, i) => {
    if (value >= 0) rect(ctx, PALETTE[value], x + i % 16, y + Math.floor(i / 16), 1, 1);
  });
}

export function giftSprite(ctx: CanvasRenderingContext2D, { x, y }: Point, color: string, time: number, index: number) {
  rect(ctx, '#687695', x - 4, y + 2, 9, 1);
  rect(ctx, '#38364d', x - 3, y - 3, 7, 5);
  rect(ctx, color, x - 2, y - 2, 5, 4);
  rect(ctx, '#80626b', x - 3, y - 3, 7, 1);
  rect(ctx, '#f2bd78', x, y - 3, 1, 5);
  rect(ctx, '#ffd991', x - 1, y - 4, 3, 1);
  if (Math.sin(time * 2.8 + index * 1.8) > .84) star(ctx, x + 3, y - 5, 1, '#fff2c4');
}
