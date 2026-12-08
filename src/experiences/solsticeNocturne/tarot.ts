import { circle, crimson, iron, obsidian, pine, pointedArch, randomFrom, rose, seal, silver, stag, strokePath, turn } from './engraving';

export const arcana = [
  { numeral: 'I', title: 'The Frosted Stag', prophecy: 'At the edge of the white wood, follow the tracks that turn away from your own. The path you have overlooked is already open.' },
  { numeral: 'II', title: 'The Midnight Bell', prophecy: 'When the last bronze note fades, listen to what the silence holds. What you have waited to say will find a room of its own.' },
  { numeral: 'III', title: 'The Lantern Bearer', prophecy: 'Carry only enough light for the next step. Someone on the far side of the snow will know you by that small flame.' },
  { numeral: 'IV', title: 'The Rose of Ash', prophecy: 'Let the ashes lie where the flower fell. When the frost lifts, look for the new thorn growing from the old root.' },
  { numeral: 'V', title: 'The Silent Cathedral', prophecy: 'Set your burden on the cold stone. In the hour when no prayer is spoken, the vault will hold the weight with you.' },
  { numeral: 'VI', title: 'The Winter Eclipse', prophecy: 'While the moon covers the light, lay down one name you no longer answer to. Let the returning rim of silver find you unnamed.' },
  { numeral: 'VII', title: 'The Silver Pine', prophecy: 'The bough that bends beneath the snow will be the first to rise. Give what weighs on you time to melt.' },
] as const;

export type Arcana = typeof arcana[number];

export function drawThree() {
  const deck: Arcana[] = [...arcana];
  for (let i = 0; i < 3; i++) {
    const j = i + Math.floor(Math.random() * (deck.length - i));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(0, 3);
}

function plate(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.fillStyle = obsidian;
  ctx.fillRect(0, 0, width, height);
  const wash = ctx.createRadialGradient(width / 2, height * 0.4, 0, width / 2, height * 0.4, height * 0.56);
  wash.addColorStop(0, '#181619');
  wash.addColorStop(1, obsidian);
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, height);
  const noise = randomFrom(661224);
  ctx.fillStyle = 'rgba(220, 217, 208, 0.11)';
  for (let i = 0; i < width * height * 0.14; i++) {
    ctx.fillRect(noise() * width, noise() * height, noise() * 1.5, noise() * 1.6);
  }
}

function ornament(ctx: CanvasRenderingContext2D) {
  strokePath(ctx, 'M 0 50 V 0 H 50 M 5 40 V 5 H 40 M 2 31 Q 18 31 17 17 Q 31 18 31 2 M 8 22 Q 25 22 22 8 M 7 13 Q 19 18 13 7');
  circle(ctx, 6, 6, 2.5);
  ctx.stroke();
}

function filigree(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  ctx.strokeStyle = iron;
  ctx.lineWidth = 0.55;
  for (const margin of [6, 9, 14]) ctx.strokeRect(margin, margin, w - margin * 2, h - margin * 2);
  for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
      ctx.save();
      ctx.translate(x > 0 ? 9 : w - 9, y > 0 ? 9 : h - 9);
      ctx.scale(x, y);
      ornament(ctx);
      ctx.restore();
    }
  }
  ctx.beginPath();
  for (let x = 56; x < w - 52; x += 3) {
    ctx.moveTo(x, 10);
    ctx.lineTo(x + 2, 13);
    ctx.moveTo(x, h - 10);
    ctx.lineTo(x + 2, h - 13);
  }
  for (let y = 56; y < h - 52; y += 3) {
    ctx.moveTo(10, y);
    ctx.lineTo(13, y + 2);
    ctx.moveTo(w - 10, y);
    ctx.lineTo(w - 13, y + 2);
  }
  ctx.stroke();
  ctx.restore();
}

function bell(ctx: CanvasRenderingContext2D) {
  const bronze = new Path2D('M 116 63 V 54 Q 120 44 124 54 V 63 M 76 156 C 91 141 91 123 93 103 C 95 77 104 65 120 63 C 136 65 145 77 147 103 C 149 123 149 141 164 156 Q 172 162 169 170 Q 120 191 71 170 Q 68 162 76 156 Z');
  ctx.fillStyle = '#101013';
  ctx.fill(bronze);
  ctx.stroke(bronze);
  ctx.save();
  ctx.clip(bronze);
  ctx.lineWidth = 0.45;
  ctx.beginPath();
  for (let i = -10; i <= 10; i++) {
    ctx.moveTo(120 + i, 68);
    ctx.bezierCurveTo(120 + i * 2.8, 98, 120 + i * 2.56, 147, 120 + i * 4.9, 167);
  }
  ctx.stroke();
  ctx.restore();
  strokePath(ctx, 'M 75 157 Q 120 174 165 157 M 71 166 Q 120 185 169 166 M 92 121 Q 120 130 148 121 M 92 125 Q 120 134 148 125 M 115 181 V 190 Q 120 199 125 190 V 181');
  strokePath(ctx, 'M 69 116 Q 56 132 54 151 M 59 110 Q 44 130 41 151 M 171 116 Q 184 132 186 151 M 181 110 Q 196 130 199 151');
}

function lantern(ctx: CanvasRenderingContext2D) {
  const metal = new Path2D('M 96 103 L 90 165 L 105 179 H 135 L 150 165 L 144 103 M 101 105 L 100 162 L 109 174 M 139 105 L 140 162 L 131 174 M 90 165 Q 120 173 150 165 M 105 179 L 101 186 H 139 L 135 179 M 90 103 L 99 87 L 120 75 L 141 87 L 150 103 Q 120 113 90 103 Z M 114 77 Q 108 58 120 56 Q 132 58 126 77');
  ctx.stroke(metal);
  const glow = ctx.createRadialGradient(120, 135, 1, 120, 135, 40);
  glow.addColorStop(0, 'rgba(220, 217, 208, 0.37)');
  glow.addColorStop(1, 'rgba(220, 217, 208, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(80, 95, 80, 80);
  strokePath(ctx, 'M 120 153 Q 104 150 115 136 Q 122 129 121 121 Q 135 140 126 151 Z M 119 150 Q 117 147 121 140 Q 126 146 122 150');
  ctx.beginPath();
  for (let i = 0; i < 20; i++) {
    const angle = turn * i / 20;
    ctx.moveTo(120 + Math.cos(angle) * 37, 135 + Math.sin(angle) * 45);
    ctx.lineTo(120 + Math.cos(angle) * 51, 135 + Math.sin(angle) * 57);
  }
  ctx.stroke();
}

function ashRose(ctx: CanvasRenderingContext2D) {
  strokePath(ctx, 'M 120 138 Q 104 172 127 206 M 116 150 Q 95 131 78 159 Q 99 151 115 162 M 119 180 Q 142 153 159 175 Q 140 173 122 188 M 118 164 L 112 158 L 119 158 M 125 201 L 117 196 L 122 195');
  ctx.save();
  ctx.translate(120, 108);
  for (let i = 0; i < 16; i++) {
    ctx.strokeStyle = i > 8 ? iron : silver;
    const reach = 41 - i * 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.bezierCurveTo(-reach, -reach * 0.14, -reach * 0.52, -reach * 1.35, reach * 0.32, -reach);
    ctx.bezierCurveTo(reach * 0.67, -reach * 0.83, reach * 0.23, -reach * 0.13, 0, 5);
    ctx.stroke();
    ctx.rotate(turn / 7.65);
  }
  ctx.fillStyle = crimson;
  circle(ctx, 0, 0, 4.5);
  ctx.fill();
  ctx.restore();
}

function cathedral(ctx: CanvasRenderingContext2D) {
  const facade = new Path2D('M 55 194 V 99 L 58 95 L 62 58 L 66 95 L 70 99 V 134 L 88 116 L 120 72 L 152 116 L 170 134 V 99 L 174 95 L 178 58 L 182 95 L 186 99 V 194 Z');
  ctx.fillStyle = '#0b0b0e';
  ctx.fill(facade);
  ctx.stroke(facade);
  ctx.save();
  ctx.clip(facade);
  ctx.beginPath();
  for (let i = 0; i < 31; i++) {
    const y = 78 + i * 3.8;
    ctx.moveTo(55, y);
    ctx.lineTo(186, y);
    for (let j = 0; j < 19; j++) {
      const x = 55 + j * 7 + i % 2 * 3.5;
      ctx.moveTo(x, y);
      ctx.lineTo(x + 1, y + 3.8);
    }
  }
  ctx.globalAlpha = 0.29;
  ctx.stroke();
  ctx.restore();
  rose(ctx, 120, 128, 17);
  for (const [x, top, half] of [[62, 109, 4], [178, 109, 4], [120, 151, 24], [120, 157, 17], [79, 152, 8], [161, 152, 8]]) {
    pointedArch(ctx, x, top, half, half * 0.94, 193);
  }
  strokePath(ctx, 'M 120 60 V 72 M 115 65 H 125 M 52 194 H 188 M 48 199 H 192 M 43 204 H 197');
}

function eclipse(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.translate(120, 122);
  ctx.beginPath();
  for (let i = 0; i < 144; i++) {
    const angle = turn * i / 144;
    const length = 59 + Math.cos(angle * 11) * 3 + Math.sin(angle * 7) * 4 + Math.cos(angle * 3) * 8;
    ctx.moveTo(Math.cos(angle) * 42, Math.sin(angle) * 42);
    ctx.quadraticCurveTo(Math.cos(angle + 0.075) * length, Math.sin(angle + 0.075) * length, Math.cos(angle + 0.11) * (length + 3), Math.sin(angle + 0.11) * (length + 3));
  }
  ctx.stroke();
  ctx.strokeStyle = crimson;
  circle(ctx, 0, 0, 47);
  ctx.stroke();
  ctx.fillStyle = obsidian;
  ctx.strokeStyle = silver;
  circle(ctx, 0, 0, 41.5);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function illustration(ctx: CanvasRenderingContext2D, card: Arcana) {
  ctx.save();
  const random = randomFrom(1300 + arcana.indexOf(card));
  ctx.strokeStyle = iron;
  ctx.lineWidth = 0.45;
  ctx.globalAlpha = 0.67;
  pointedArch(ctx, 120, 22, 78, 67, 214);
  pointedArch(ctx, 120, 28, 72, 65, 210);
  circle(ctx, 120, 121, 70);
  ctx.stroke();
  ctx.fillStyle = silver;
  for (let i = 0; i < 340; i++) {
    const x = 43 + random() * 154;
    const y = 43 + random() * 169;
    if (Math.hypot(x - 120, y - 122) < 79) ctx.fillRect(x, y, 0.3 + random() * 0.65, 0.5);
  }
  ctx.beginPath();
  for (let i = 0; i < 21; i++) {
    const x = 21 + i * 9.3;
    ctx.moveTo(x, 214 - random() * 8);
    ctx.lineTo(x + 11 + random() * 10, 207 - random() * 6);
  }
  ctx.stroke();

  ctx.globalAlpha = 0.94;
  ctx.strokeStyle = silver;
  ctx.lineWidth = 0.8;
  switch (card.numeral) {
    case 'I':
      ctx.globalAlpha = 0.42;
      pine(ctx, 66, 198, 98, 41);
      pine(ctx, 182, 197, 81, 942);
      ctx.globalAlpha = 0.94;
      ctx.translate(16, 7);
      ctx.scale(0.89, 0.89);
      stag(ctx);
      break;
    case 'II': bell(ctx); break;
    case 'III': lantern(ctx); break;
    case 'IV': ashRose(ctx); break;
    case 'V': cathedral(ctx); break;
    case 'VI': eclipse(ctx); break;
    case 'VII':
      ctx.globalAlpha = 0.36;
      pine(ctx, 77, 198, 84, 1);
      pine(ctx, 168, 197, 101, 51);
      ctx.globalAlpha = 0.94;
      pine(ctx, 120, 205, 163, 612);
      break;
  }
  ctx.restore();
}

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, spacing = '0px') {
  ctx.textAlign = 'center';
  ctx.letterSpacing = spacing;
  ctx.fillText(text, x, y);
  ctx.letterSpacing = '0px';
}

export function paintCard(canvas: HTMLCanvasElement, card?: Arcana) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(canvas.width / 240, 0, 0, canvas.height / 384, 0, 0);
  plate(ctx, 240, 384);
  filigree(ctx, 240, 384);
  ctx.fillStyle = silver;
  ctx.font = '18px Georgia, serif';
  label(ctx, card?.numeral ?? 'XIII', 120, 63, '3px');

  if (card) {
    ctx.save();
    ctx.translate(0, 60);
    illustration(ctx, card);
    ctx.restore();
    ctx.font = '15px Georgia, serif';
    label(ctx, card.title.toUpperCase(), 120, 309, '0.7px');
  } else {
    ctx.strokeStyle = iron;
    ctx.lineWidth = 0.65;
    pointedArch(ctx, 120, 84, 84, 78, 294);
    pointedArch(ctx, 120, 91, 78, 77, 290);
    ctx.globalAlpha = 0.81;
    rose(ctx, 120, 187, 65);
    ctx.globalAlpha = 1;
    for (const y of [97, 277]) {
      strokePath(ctx, `M 120 ${y - 9} l 5 9 -5 9 -5 -9 Z`);
    }
    ctx.font = '11px Georgia, serif';
    label(ctx, 'SOLSTICE TAROT', 120, 319, '2px');
  }
  ctx.fillStyle = iron;
  ctx.font = '8px monospace';
  label(ctx, 'XII · XXIV', 120, 344, '2px');
}

function centeredParagraph(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, lineHeight: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/u)) {
    const joined = line ? `${line} ${word}` : word;
    if (ctx.measureText(joined).width <= width) {
      line = joined;
      continue;
    }
    if (line) lines.push(line);
    line = '';
    for (const character of word) {
      if (ctx.measureText(line + character).width > width && line) {
        lines.push(line);
        line = '';
      }
      line += character;
    }
  }
  if (line) lines.push(line);
  lines.forEach((value, i) => label(ctx, value, x, y + i * lineHeight));
}

export async function downloadTarot(card: Arcana, dedication: string) {
  const poster = document.createElement('canvas');
  poster.width = 1000;
  poster.height = 1600;
  const ctx = poster.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable');
  plate(ctx, 1000, 1600);
  ctx.save();
  ctx.scale(4, 4);
  filigree(ctx, 250, 400);
  ctx.restore();

  ctx.fillStyle = iron;
  ctx.font = '21px monospace';
  label(ctx, 'SOLSTICE NOCTURNE', 500, 119, '7px');
  ctx.fillStyle = silver;
  ctx.font = '66px Georgia, serif';
  label(ctx, card.numeral, 500, 229, '7px');

  ctx.save();
  ctx.translate(116, 209);
  ctx.scale(3.2, 3.2);
  illustration(ctx, card);
  ctx.restore();

  ctx.font = '46px Georgia, serif';
  label(ctx, card.title.toUpperCase(), 500, 964, '3px');
  ctx.strokeStyle = iron;
  strokePath(ctx, 'M 270 1011 H 480 M 520 1011 H 730 M 500 1004 l 7 7 -7 7 -7 -7 Z');
  ctx.font = 'italic 36px Georgia, serif';
  centeredParagraph(ctx, card.prophecy, 500, 1083, 710, 53);

  if (dedication.trim()) {
    ctx.fillStyle = silver;
    ctx.font = '27px Georgia, serif';
    centeredParagraph(ctx, `For ${dedication.trim()}`, 500, 1301, 730, 37);
  }
  ctx.fillStyle = iron;
  ctx.font = '19px monospace';
  label(ctx, 'XII · XXIV', 500, 1491, '5px');
  seal(ctx, 804, 1397, 66);

  const blob = await new Promise<Blob>((resolve, reject) => {
    poster.toBlob((result) => result ? resolve(result) : reject(new Error('PNG encoding failed')), 'image/png');
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `solstice-nocturne-${card.numeral.toLowerCase()}.png`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
