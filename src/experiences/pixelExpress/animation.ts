import { glow, line, pine, poly, random, rect, sky, star, TREE_LIGHTS } from './art';
import { HEIGHT, WIDTH, type Direction, type Point } from './world';

export type Walker = Point & { direction: Direction; stride: number; moving: boolean };
export type Footprint = Point & { age: number };

export function playerSprite(ctx: CanvasRenderingContext2D, player: Walker, time: number) {
  const { x, y, direction, stride, moving } = player;
  const phase = moving ? Math.floor(stride / 4) % 4 : 0;
  const step = [0, 2, 0, -2][phase];
  const bob = moving ? phase % 2 : Number(Math.sin(time * 2.8) > .71);
  const side = direction === 'left' || direction === 'right';
  const back = direction === 'up';
  const outline = '#262030';
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  poly(ctx, '#707fa2', [-9, 0], [-4, -2], [6, -2], [10, 0], [7, 2], [-5, 2]);
  if (direction === 'left') ctx.scale(-1, 1);
  const spread = side ? 3 : 4;
  const leftFoot = side ? -spread - step : -spread;
  const rightFoot = side ? 0 + step : 1;
  const lift = side ? Number(step < 0) : Math.max(0, -step);
  const otherLift = side ? Number(step > 0) : Math.max(0, step);
  rect(ctx, outline, leftFoot - 1, -6 - lift, 5, 6);
  rect(ctx, '#44506a', leftFoot, -6 - lift, 3, 4);
  rect(ctx, '#866955', leftFoot, -1 - lift, 3, 1);
  rect(ctx, outline, rightFoot - 1, -6 - otherLift, 5, 6);
  rect(ctx, '#59617a', rightFoot, -6 - otherLift, 3, 4);
  rect(ctx, '#aa886b', rightFoot, -1 - otherLift, 3, 1);

  ctx.translate(0, -bob);
  poly(ctx, outline, [-7, -17], [-4, -20], [4, -20], [8, -16], [8, -8], [5, -5],
    [-5, -5], [-8, -8], [-8, -14]);
  poly(ctx, back ? '#755e62' : '#9d7965', [-6, -16], [-3, -18], [4, -18], [7, -15], [6, -8], [3, -6], [-5, -7]);
  rect(ctx, '#c09875', -5, -15, 3, 7);
  rect(ctx, '#6d5458', 4, -14, 2, 7);
  rect(ctx, '#e1be94', -4, -7, 7, 1);
  const glove = side ? step : -step / 2;
  rect(ctx, outline, -8, -14 + glove, 4, 6);
  rect(ctx, '#b48f74', -7, -14 + glove, 2, 5);
  rect(ctx, '#e1b696', -7, -9 + glove, 2, 2);
  if (!side) {
    rect(ctx, outline, 5, -14 - glove, 4, 6);
    rect(ctx, '#8e6e62', 6, -13 - glove, 2, 4);
    rect(ctx, '#c78e76', 6, -9 - glove, 2, 2);
  }
  if (!back) {
    rect(ctx, '#61505b', side ? 3 : -1, -14, 1, 7);
    rect(ctx, '#eec093', side ? 3 : 0, -11, 1, 1);
    rect(ctx, '#eec093', side ? 3 : 0, -8, 1, 1);
  }
  const tail = back || side ? -6 : 4;
  const wave = moving ? step + (side ? 2 : 0) : Math.round(Math.sin(time * 3.4));
  poly(ctx, '#622b3c', [tail - 2, -18], [tail + 2, -18], [tail + 3, -11],
    [tail + wave, -9], [tail - 3 + wave, -10], [tail - 1, -13]);
  line(ctx, '#ff7153', tail - 1, -16, tail - 1 + wave, -11);
  rect(ctx, '#8f2d3e', -7, -19, 14, 4);
  rect(ctx, '#d93829', -6, -18, 12, 2);
  rect(ctx, '#f26246', -5, -18, 8, 1);

  poly(ctx, outline, [-8, -24], [-6, -29], [-2, -31], [4, -30], [8, -27], [9, -23], [7, -19],
    [4, -18], [-5, -19], [-8, -21]);
  poly(ctx, '#5b3c3a', [-7, -24], [-5, -28], [-1, -30], [4, -29], [7, -26], [7, -22],
    [5, -19], [-3, -19], [-7, -22]);
  poly(ctx, '#805746', [-6, -25], [-3, -28], [0, -29], [4, -28], [6, -25], [2, -26], [-1, -25], [-4, -24]);
  rect(ctx, '#9d6951', -3, -28, 5, 1);
  if (back) {
    rect(ctx, '#6f493e', -5, -24, 10, 4);
    rect(ctx, '#8d5c4b', -4, -25, 2, 4);
    rect(ctx, '#8d5c4b', 1, -26, 2, 4);
  } else if (side) {
    poly(ctx, '#f1b58b', [0, -24], [5, -25], [7, -23], [8, -22], [6, -21], [5, -19], [1, -20]);
    rect(ctx, '#392932', 5, -23, 1, 2);
    rect(ctx, '#d27f70', 3, -21, 2, 1);
    rect(ctx, '#aa7060', -2, -23, 2, 3);
  } else {
    poly(ctx, '#edb185', [-5, -24], [-3, -23], [0, -25], [3, -25], [5, -23], [6, -21],
      [4, -19], [-4, -19], [-6, -21]);
    rect(ctx, '#ffcea2', -3, -23, 6, 3);
    const blink = time % 5.3 > 5.14;
    rect(ctx, '#362a35', -3, -23, 1, blink ? 1 : 2);
    rect(ctx, '#362a35', 3, -23, 1, blink ? 1 : 2);
    rect(ctx, '#ce7a6c', -5, -21, 2, 1);
    rect(ctx, '#ce7a6c', 4, -21, 2, 1);
    rect(ctx, '#975b55', -1, -20, 2, 1);
  }
  ctx.restore();
}

const rng = random(11932);
const FLAKES = Array.from({ length: 164 }, (_, i) => ({
  x: rng() * 520, y: rng() * 380, drift: 4 + rng() * 14, fall: 6 + rng() * 14,
  layer: i < 89 ? 0 : i < 144 ? 1 : 2, phase: rng() * 10,
}));
const STARS = Array.from({ length: 27 }, () => ({ x: rng() * WIDTH, y: 25 + rng() * 103, phase: rng() * 8 }));
const wrap = (value: number, period: number) => ((value % period) + period) % period;

export function snowfall(ctx: CanvasRenderingContext2D, time: number, front: boolean) {
  for (const flake of FLAKES) {
    if ((flake.layer === 2) !== front) continue;
    const x = wrap(flake.x + time * flake.drift * (.5 + flake.layer * .35) + Math.sin(time + flake.phase) * 5, 520) - 20;
    const y = wrap(flake.y + time * flake.fall * (.55 + flake.layer * .6), 380) - 47;
    if (flake.layer === 2 && flake.phase < 3.3) star(ctx, x, y, 1, '#becee4');
    else rect(ctx, ['#8295b4', '#b8cce4', '#e3edfa'][flake.layer], x, y, flake.layer === 2 ? 2 : 1, 1);
  }
}

export function twinkleTree(ctx: CanvasRenderingContext2D, time: number) {
  for (const bulb of TREE_LIGHTS) {
    const bright = Math.sin(time * 2.5 + bulb.phase) > -.38;
    if (bright && bulb.size === 2) glow(ctx, bulb.x, bulb.y, 6, '255,188,74');
    rect(ctx, bright ? bulb.color : '#a58552', bulb.x, bulb.y, bright ? bulb.size : 1, bright ? bulb.size : 1);
    if (bright && bulb.size === 2) rect(ctx, '#fff0bd', bulb.x, bulb.y - 1, 1, 1);
  }
  if (Math.sin(time * 2.9) > .18) star(ctx, 304, 99, 2, '#fff3cb');
}

export function vapor(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, large: boolean) {
  for (let i = 0; i < (large ? 9 : 4); i++) {
    const age = wrap(time * (large ? .26 : .5) + i * (large ? .12 : .25), 1);
    const px = x + Math.sin(time * .8 + i + age) * age * (large ? 14 : 4) + age * (large ? 23 : 2);
    const py = y - age * (large ? 36 : 10);
    const size = large ? Math.floor(2 + age * 5) : 1;
    const pale = large ? '163,185,217' : '255,232,189';
    const tone = `rgba(${pale},${(1 - age) * (large ? .31 : .78)})`;
    rect(ctx, tone, px, py, size, Math.max(1, size - 2));
    if (large) rect(ctx, tone, px + 1, py - 1, size - 2, 1);
  }
}

export function footprints(ctx: CanvasRenderingContext2D, prints: Footprint[]) {
  for (const { x, y, age } of prints) {
    const alpha = Math.max(0, 1 - age / 4) * .52;
    rect(ctx, `rgba(60,77,115,${alpha})`, x, y - 1, 2, 2);
    rect(ctx, `rgba(185,210,239,${alpha})`, x, y + 1, 2, 1);
  }
}

export function steamHearts(ctx: CanvasRenderingContext2D, player: Point, time: number, age: number) {
  for (let i = 0; i < 6; i++) {
    const rise = age - i * .24;
    if (rise < 0 || rise > 1.75) continue;
    const x = player.x + Math.sin(time * 2.1 + i * 1.8) * (3 + rise * 7);
    const y = player.y - 33 - rise * 15;
    ctx.globalAlpha = 1 - rise / 1.75;
    const tone = i % 2 ? '#f399a5' : '#fff1cb';
    rect(ctx, tone, x - 2, y, 2, 2);
    rect(ctx, tone, x + 1, y, 2, 2);
    rect(ctx, tone, x - 1, y + 1, 3, 2);
    rect(ctx, tone, x, y + 3, 1, 1);
  }
  ctx.globalAlpha = 1;
}

const FIREWORKS = [
  { x: 87, y: 71, color: '#ffc876', start: 0 }, { x: 332, y: 51, color: '#f498b6', start: .55 },
  { x: 220, y: 71, color: '#89e0ca', start: 1.12 }, { x: 407, y: 87, color: '#ceb6ff', start: 1.65 },
  { x: 137, y: 48, color: '#e9c0ff', start: 2.2 }, { x: 288, y: 88, color: '#ffe6ad', start: 2.65 },
  { x: 184, y: 55, color: '#ffd073', start: 3.3 }, { x: 389, y: 49, color: '#82dec2', start: 3.7 },
];

export function celebration(ctx: CanvasRenderingContext2D, time: number, age: number) {
  const visibility = Math.min(1, Math.max(0, age / 1.25));
  for (let x = 0; x < WIDTH; x += 2) {
    const center = 65 + Math.sin(x / 60 + time * .48) * 15 + Math.cos(x / 28 - time * .2) * 8;
    const height = 8 + (1 + Math.sin(x * .1 + time * .71)) * 9;
    const alpha = (.12 + (1 + Math.sin(x * .045 + time * .6)) * .065) * visibility;
    for (let band = 0; band < 8; band++) {
      rect(ctx, `rgba(${band > 4 ? '124,139,234' : '88,220,174'},${alpha * (8 - band) / 8})`,
        x, center - height * (band / 8), 2, Math.ceil(height / 8));
    }
  }
  for (const { x, y, color, start } of FIREWORKS) {
    const launch = age - start;
    if (launch < 0 || launch > 1.9) continue;
    if (launch < .35) {
      const tip = y + (.35 - launch) * 105;
      rect(ctx, color, x, tip, 1, 6);
      continue;
    }
    const t = (launch - .35) / 1.55;
    const radius = (1 - (1 - t) ** 2) * 27;
    ctx.globalAlpha = 1 - t;
    for (let i = 0; i < 26; i++) {
      const angle = i * 2.39996;
      const speed = .6 + (i % 5) / 9;
      const px = x + Math.cos(angle) * radius * speed;
      const py = y + Math.sin(angle) * radius * speed + t * t * 9;
      rect(ctx, color, px, py, i % 4 === 0 ? 2 : 1, 1);
      if (i % 4 === 0 && t < .55) rect(ctx, '#fff3cd', px, py - 1, 1, 1);
    }
    ctx.globalAlpha = 1;
  }
}

function layer(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function createRide() {
  const backdrop = layer(WIDTH, HEIGHT);
  const bg = backdrop.getContext('2d');
  if (bg) sky(bg);
  const strips = [layer(WIDTH, 65), layer(WIDTH, 89), layer(WIDTH, 109)];
  strips.forEach((canvas, index) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const trees = 22 - index * 4;
    const next = random(328 + index);
    for (let i = -1; i < trees + 1; i++) {
      const seed = wrap(i, trees);
      const item = random(seed * 223 + index + 98);
      pine(ctx, i * WIDTH / trees + item() * 12, canvas.height - 4,
        canvas.height * (.44 + item() * .52), 22 + item() * 22, seed + 26,
        index === 0 ? 'far' : index === 1 ? 'middle' : 'near');
    }
    rect(ctx, ['#61749d', '#738bb1', '#97b5da'][index], 0, canvas.height - 5, WIDTH, 5);
    for (let i = 0; i < 68; i++) rect(ctx, '#a3b8d7', next() * WIDTH, canvas.height - 4 + next() * 3, 1 + Math.floor(next() * 6), 1);
  });
  return { backdrop, strips };
}

export function rideView(ctx: CanvasRenderingContext2D, assets: ReturnType<typeof createRide>, time: number, width: number, height: number) {
  const scale = Math.max(width / WIDTH, height / HEIGHT);
  const viewW = width / scale;
  const viewH = height / scale;
  ctx.save();
  ctx.scale(scale, scale);
  ctx.drawImage(assets.backdrop, 0, 0);
  twinkleSky(ctx, time);
  const shooting = time % 5.8;
  if (shooting < 1.2) {
    const y = viewH * .25 + shooting * 36;
    const x = viewW * .34 + shooting * 63;
    line(ctx, '#5e779c', x - 17, y - 8, x, y);
    line(ctx, '#b4cbe8', x - 8, y - 4, x, y);
    star(ctx, x, y, 1);
  }
  const ground = Math.round(viewH * .78);
  assets.strips.forEach((strip, i) => {
    const offset = -Math.floor((time * [9, 23, 50][i]) % WIDTH);
    const y = ground + (i - 2) * 15 - strip.height;
    ctx.drawImage(strip, offset, y);
    ctx.drawImage(strip, offset + WIDTH, y);
    rect(ctx, ['#61749d', '#738bb1', '#97b5da'][i], 0, y + strip.height - 1, Math.ceil(viewW), Math.ceil(viewH));
  });
  snowfall(ctx, time * 1.5, false);
  const border = Math.floor(Math.min(viewW, viewH) * .06);
  const sill = Math.floor(viewH * .81);
  const top = Math.floor(viewH * .18);
  rect(ctx, '#241c2a', 0, 0, viewW, top);
  rect(ctx, '#211b2a', 0, sill, viewW, viewH - sill + 2);
  rect(ctx, '#2c1e28', 0, top, border + 2, sill - top);
  rect(ctx, '#2c1e28', viewW - border - 2, top, border + 2, sill - top);
  for (const [offset, color] of [[0, '#4b2d2c'], [2, '#714439'], [4, '#a66948'], [5, '#d19661'], [7, '#5c3531']] as const) {
    const edge = border - offset;
    rect(ctx, color, edge, top - offset, viewW - edge * 2, 2);
    rect(ctx, color, edge, sill + offset, viewW - edge * 2, 2);
    rect(ctx, color, edge, top - offset, 2, sill - top + offset * 2);
    rect(ctx, color, viewW - edge - 2, top - offset, 2, sill - top + offset * 2);
  }
  poly(ctx, '#51332f', [border - 4, 0], [border + 12, top], [border + 4, top + 36],
    [border - 1, sill - 7], [0, sill + 5], [0, 0]);
  poly(ctx, '#51332f', [viewW - border + 4, 0], [viewW - border - 12, top], [viewW - border - 4, top + 36],
    [viewW - border + 1, sill - 7], [viewW, sill + 5], [viewW, 0]);
  for (const sign of [-1, 1]) {
    const x = sign === -1 ? 0 : viewW;
    for (let i = 2; i < border + 7; i += 4) line(ctx, i % 8 === 2 ? '#7f4b39' : '#3a2630', x + i * -sign, 0, x + (i - 3) * -sign, sill - 6);
    glow(ctx, x, top - 8, 72, '255,150,74');
  }
  const divider = Math.round(viewW * .66);
  rect(ctx, '#482f30', divider, top, 4, sill - top);
  rect(ctx, '#916149', divider + 1, top, 1, sill - top);
  line(ctx, '#8291a7', border + 14, top + 46, border + 52, top + 8);
  line(ctx, '#667e9f', border + 13, top + 55, border + 43, top + 24);
  const clockX = Math.floor(viewW * .5);
  rect(ctx, '#382830', clockX - 11, top - 28, 23, 16);
  rect(ctx, '#ad784d', clockX - 10, top - 27, 21, 14);
  rect(ctx, '#e5b675', clockX - 8, top - 26, 17, 12);
  rect(ctx, '#5d3b37', clockX - 1, top - 24, 1, 5);
  rect(ctx, '#5d3b37', clockX - 4, top - 20, 4, 1);
  ctx.restore();
}

export function twinkleSky(ctx: CanvasRenderingContext2D, time: number) {
  for (const { x, y, phase } of STARS) {
    const light = Math.sin(time * 1.45 + phase);
    if (light > .84) star(ctx, x, y, light > .97 ? 2 : 1, '#c6d6ee');
    else if (light > -.25) rect(ctx, '#6c7d9c', x, y, 1, 1);
  }
}

export const TOPPINGS = ['Marshmallows', 'Cinnamon', 'Star cookie'] as const;
export type Topping = (typeof TOPPINGS)[number];

export function cocoaCup(ctx: CanvasRenderingContext2D, time: number, toppings: Topping[], brewed: boolean) {
  rect(ctx, '#231d2b', 0, 0, 110, 76);
  glow(ctx, 56, 49, 52, '182,102,64', .62);
  poly(ctx, '#3b2831', [4, 63], [19, 54], [96, 54], [106, 65], [106, 75], [4, 75]);
  for (let i = 0; i < 4; i++) line(ctx, '#59372f', 6, 62 + i * 4, 104, 62 + i * 4);
  poly(ctx, '#724849', [25, 64], [34, 60], [76, 60], [87, 64], [82, 68], [31, 68]);
  poly(ctx, '#cca186', [27, 63], [38, 59], [74, 59], [84, 63], [77, 66], [34, 66]);
  rect(ctx, '#722f39', 68, 38, 12, 15);
  rect(ctx, '#c55e51', 69, 39, 10, 13);
  rect(ctx, '#2c222c', 69, 42, 7, 7);
  poly(ctx, '#832c37', [33, 35], [73, 35], [71, 54], [66, 63], [41, 63], [36, 57]);
  poly(ctx, '#bc4e48', [34, 36], [70, 36], [68, 55], [64, 61], [41, 61], [38, 55]);
  rect(ctx, '#df785f', 40, 43, 3, 12);
  rect(ctx, '#de8467', 43, 59, 20, 1);
  poly(ctx, '#facaa2', [32, 34], [37, 31], [66, 31], [74, 34], [71, 38], [37, 38]);
  poly(ctx, brewed ? '#764632' : '#3d2930', [36, 34], [41, 32], [66, 32], [70, 34], [67, 36], [40, 36]);
  star(ctx, 53, 49, 3, '#ffd28c');
  if (toppings.includes('Marshmallows')) {
    rect(ctx, '#fff0dc', 44, 32, 5, 3);
    rect(ctx, '#dec1c1', 45, 34, 4, 1);
    rect(ctx, '#fff0dc', 50, 33, 4, 2);
  }
  if (toppings.includes('Cinnamon')) {
    rect(ctx, '#bc8262', 54, 33, 8, 1);
    rect(ctx, '#cc926a', 60, 34, 3, 1);
  }
  if (toppings.includes('Star cookie')) star(ctx, 67, 32, 3, '#ffbd72');
  if (brewed) {
    vapor(ctx, 47, 29, time, false);
    vapor(ctx, 55, 27, time + .6, false);
    vapor(ctx, 63, 28, time + 1.2, false);
  }
}
