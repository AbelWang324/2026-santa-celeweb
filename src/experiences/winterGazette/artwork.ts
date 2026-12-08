import { makeCanvas, randomSequence, type ToneMap } from './screen';

export const PLATES = [
  { id: 'stag', name: 'Stag in Snow' },
  { id: 'pine', name: 'Pine Cathedral' },
  { id: 'stars', name: 'Winter Constellation' },
] as const;

export type Plate = (typeof PLATES)[number]['id'];

function tone(light: number) {
  const value = Math.round(light);
  return `rgb(${value}, ${value}, ${value})`;
}

function fill(context: CanvasRenderingContext2D, path: string, light: number) {
  context.fillStyle = tone(light);
  context.fill(new Path2D(path));
}

function stroke(context: CanvasRenderingContext2D, path: string, light: number, width: number) {
  context.strokeStyle = tone(light);
  context.lineWidth = width;
  context.stroke(new Path2D(path));
}

function pine(context: CanvasRenderingContext2D, x: number, ground: number, height: number,
  width: number, shade: number, seed: number) {
  const random = randomSequence(seed);
  context.save();
  context.translate(x, ground - height);
  context.scale(width / 120, height / 250);
  const lean = random() * 16 - 8;
  fill(context, `M${lean} 14 L6 250 -8 250Z`, shade);
  for (let tier = 9; tier >= 0; tier--) {
    const top = tier * 19;
    const span = 7 + tier * 5.8;
    const left = -span * (0.82 + random() * 0.33);
    const right = span * (0.82 + random() * 0.33);
    const tip = lean * (1 - tier / 10);
    const bottom = top + 39 + tier * 3;
    fill(context, `M${tip} ${top} Q${left * 0.28} ${top + 19} ${left} ${bottom}
      L${left * 0.62} ${bottom - 5} ${left * 0.79} ${bottom + 4} ${left * 0.32} ${bottom - 2}
      ${left * 0.54} ${bottom + 8} 0 ${bottom + 2} ${right * 0.64} ${bottom + 8}
      ${right * 0.43} ${bottom - 1} ${right} ${bottom + 2}
      Q${right * 0.32} ${top + 19} ${tip} ${top}Z`, shade);
    if (tier > 1 && shade < 135) {
      stroke(context, `M${left * 0.8} ${bottom - 5} Q${left * 0.35} ${bottom - 13}
        ${tip - 4} ${top + 19} M${right * 0.2} ${top + 23}
        Q${right * 0.39} ${bottom - 10} ${right * 0.66} ${bottom - 5}`,
      shade + 110, 2.6);
    }
  }
  context.restore();
}

function sky(context: CanvasRenderingContext2D, dark: boolean) {
  const gradient = context.createLinearGradient(44, 0, 255, 523);
  gradient.addColorStop(0, dark ? tone(35) : tone(90));
  gradient.addColorStop(0.4, dark ? tone(74) : tone(136));
  gradient.addColorStop(0.77, dark ? tone(134) : tone(194));
  gradient.addColorStop(1, tone(246));
  context.fillStyle = gradient;
  context.fillRect(0, 0, 960, 640);

  for (let band = 0; band < 20; band++) {
    const y = 30 + band * 12;
    stroke(context, `M-20 ${y + 112} C220 ${y - 67}, 477 ${y + 160}, 985 ${y - 47}`,
      (dark ? 82 : 143) + band * 4.1, 1 + band * 0.12);
  }
}

function crescent(context: CanvasRenderingContext2D, x: number, y: number, size: number) {
  context.save();
  context.translate(x, y);
  context.scale(size, size);
  fill(context, 'M21 -57 A62 62 0 1 0 51 31 C13 49 -27 9 -10 -27 Q-2 -47 21 -57Z', 255);
  context.restore();
}

function stars(context: CanvasRenderingContext2D, count: number) {
  const random = randomSequence(811);
  for (let index = 0; index < count; index++) {
    const x = random() * 960;
    const y = random() * 465;
    const size = 0.7 + random() * 2.9;
    context.fillStyle = tone(212 + random() * 43);
    context.fillRect(x, y, size, size);
  }
}

function snowRidges(context: CanvasRenderingContext2D) {
  fill(context, 'M0 376 Q165 390 288 318 Q378 273 486 341 Q661 418 960 295 V640 H0Z', 169);
  fill(context, 'M0 423 Q103 347 239 379 Q373 423 515 357 Q647 296 960 381 V640 H0Z', 210);
  stroke(context, 'M0 423 Q103 347 239 379 Q373 423 515 357 Q647 296 960 381', 121, 2.5);

  const random = randomSequence(732);
  for (let index = 0; index < 52; index++) {
    const x = index * 19 + random() * 13;
    const y = 411 + Math.sin(x * 0.012) * 26 + random() * 16;
    const height = 26 + random() * 102;
    pine(context, x, y, height, height * 0.35, 108 + random() * 62, index + 17);
  }
  fill(context, 'M0 468 C205 389 294 472 430 454 C603 430 729 384 960 431 V640 H0Z', 239);
  stroke(context, 'M0 468 C205 389 294 472 430 454 C603 430 729 384 960 431', 104, 2.6);
  fill(context, 'M0 581 Q163 521 299 531 C503 548 612 641 960 521 V640 H0Z', 253);
  stroke(context, 'M0 581 Q163 521 299 531 C503 548 612 641 960 521', 91, 3);
  for (let line = 0; line < 12; line++) {
    const y = 454 + line * 14;
    stroke(context, `M-10 ${y + 45} C${220 + line * 9} ${y - 52} 389 ${y + 74} 613 ${y + 39}
      S791 ${y + 20} 972 ${y - 17}`, 191 + (line % 4) * 12, 1.8 + (line % 3));
  }
  for (let index = 0; index < 290; index++) {
    const x = random() * 960;
    const y = 479 + random() * 161;
    context.fillStyle = tone(165 + random() * 63);
    context.fillRect(x, y, 1 + random() * 5, 1 + random() * 2);
  }
}

function stag(context: CanvasRenderingContext2D) {
  context.save();
  context.translate(324, 236);
  context.scale(1.14, 1.14);
  context.lineJoin = 'round';
  context.lineCap = 'round';

  fill(context, 'M37 262 Q146 246 320 263 Q299 281 116 279 Q34 279 37 262Z', 181);
  fill(context, 'M46 159 Q61 144 79 144 Q105 137 133 141 Q165 145 181 135 C199 125 202 103 215 79 Q220 58 241 54 Q247 51 264 62 L293 68 Q303 73 295 82 Q281 93 257 86 Q245 105 241 132 Q238 169 220 188 L211 213 215 252 224 265 209 267 200 259 196 223 195 200 182 200 172 225 172 251 179 264 163 265 157 256 157 221 165 194 Q136 202 110 190 Q99 208 85 227 L79 251 88 264 72 268 64 260 67 231 76 204 75 190 Q62 186 54 177 L36 175 29 164 42 165Z', 10);
  fill(context, 'M105 185 Q120 181 123 190 L113 220 114 245 123 255 109 257 101 248 98 219Z', 70);
  fill(context, 'M257 62 Q233 56 211 36 Q233 33 248 49 L258 57Z M253 60 Q259 35 281 35 Q281 48 264 63Z', 18);
  stroke(context, 'M248 61 C231 53 217 34 208 16 Q200 -2 180 -21 M217 35 Q194 30 174 11 Q166 3 164 -8 M204 10 Q204 -6 193 -22 L191 -38 M179 13 Q163 12 150 1 M250 56 Q264 41 267 19 Q272 -9 292 -28 M267 22 Q289 17 308 -1 Q315 -9 315 -19 M271 1 Q263 -14 268 -34 M293 13 Q311 11 326 -2 M289 -23 L288 -39', 11, 6);
  stroke(context, 'M243 55 Q223 46 212 23 M261 49 Q270 29 271 12 M289 -22 L289 -34 M175 10 L165 0', 114, 1.7);

  fill(context, 'M54 157 Q75 149 98 149 C131 145 164 158 185 144 Q209 128 215 103 Q224 89 236 82 Q228 112 229 126 Q223 164 200 178 Q156 193 115 178 Q83 184 54 167Z', 89);
  fill(context, 'M85 151 Q142 142 178 151 C188 152 199 143 208 135 Q191 167 170 164 Q133 155 97 163Z', 145);
  fill(context, 'M223 96 Q242 71 258 66 L291 74 285 82 257 80 Q240 93 236 111 Q229 142 214 156 Q227 121 223 96Z', 147);
  fill(context, 'M163 189 Q202 179 215 155 Q220 183 197 203 L188 217 180 214 184 197Z', 168);
  stroke(context, 'M50 157 Q86 139 133 144 Q179 157 200 128 M237 56 Q244 56 253 62 L281 69 M219 44 Q231 47 243 54 M63 176 Q83 183 115 175 M70 237 L72 255 M204 222 L210 251', 220, 2.6);
  fill(context, 'M258 69 Q264 65 269 70 Q263 75 259 73Z M289 72 L299 73 294 80 286 78Z', 4);
  context.fillStyle = tone(249);
  context.fillRect(263, 68, 3, 3);

  const random = randomSequence(942);
  for (let index = 0; index < 64; index++) {
    const x = 72 + random() * 140;
    const y = 151 + random() * 23;
    if (x > 181 && y > 169) continue;
    stroke(context, `M${x} ${y} l${2 + random() * 7} ${-1 + random() * 2}`, 122 + random() * 88, 1.6);
  }
  context.restore();
}

function stagPlate(context: CanvasRenderingContext2D) {
  sky(context, false);
  stars(context, 136);
  crescent(context, 239, 141, 1.08);
  snowRidges(context);
  pine(context, 90, 547, 397, 197, 15, 31);
  pine(context, 176, 490, 235, 111, 41, 33);
  pine(context, 18, 596, 290, 160, 23, 34);
  pine(context, 887, 538, 388, 177, 10, 51);
  pine(context, 800, 476, 208, 101, 48, 52);
  pine(context, 957, 573, 272, 145, 27, 53);
  stag(context);
}

function pinePlate(context: CanvasRenderingContext2D) {
  sky(context, true);
  stars(context, 260);
  const halo = context.createRadialGradient(480, 258, 20, 480, 258, 190);
  halo.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  context.fillStyle = halo;
  context.fillRect(0, 0, 960, 460);
  crescent(context, 480, 225, 0.58);
  snowRidges(context);
  for (let index = 0; index < 6; index++) {
    const x = 38 + index * 70;
    const y = 621 - index * 32;
    const height = 579 - index * 82;
    const width = 308 - index * 38;
    pine(context, x, y, height, width, index * 22 + 5, index * 14);
    pine(context, 960 - x, y + 13, height + 9, width, index * 22 + 7, index * 15);
  }
  stroke(context, 'M338 640 Q358 568 473 528 Q511 511 498 474 M585 639 Q448 577 494 549 Q545 515 502 474', 95, 4.5);
}

function starsPlate(context: CanvasRenderingContext2D) {
  sky(context, true);
  stars(context, 482);
  crescent(context, 718, 128, 0.93);
  const points = [[220, 268], [318, 220], [398, 249], [458, 181], [486, 294], [590, 238], [644, 310]];
  context.setLineDash([5, 7]);
  stroke(context, 'M220 268 L318 220 398 249 458 181 486 294 590 238 644 310 M398 249 L486 294', 239, 2.9);
  context.setLineDash([]);
  points.forEach(([x, y], index) => {
    fill(context, `M${x} ${y - 17} l3 13 12 4 -12 3 -3 14 -3 -14 -12 -3 12 -4Z`, 255);
    context.fillStyle = tone(235);
    context.font = '12px monospace';
    context.fillText(`0${index + 1}`, x + 15, y + 20);
  });
  snowRidges(context);
  [76, 147, 225, 740, 815, 907].forEach((x, index) => {
    const height = [264, 185, 124, 133, 220, 299][index];
    pine(context, x, 566 - (index % 3) * 16, height, height * 0.53, 26, index * 9);
  });
}

const drawPlate = { stag: stagPlate, pine: pinePlate, stars: starsPlate };

export function plateToneMap(plate: Plate, width: number, height: number): ToneMap {
  const canvas = makeCanvas(width, height);
  const context = canvas.getContext('2d')!;
  context.scale(width / 960, height / 640);
  drawPlate[plate](context);
  return { width, height, pixels: context.getImageData(0, 0, width, height).data };
}
