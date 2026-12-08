export const obsidian = '#040406';
export const silver = '#DCD9D0';
export const iron = '#8B867E';
export const crimson = '#6E1822';
export const turn = 2 * Math.PI;

export function randomFrom(seed: number) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

export function circle(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, turn);
}

export function strokePath(ctx: CanvasRenderingContext2D, path: string) {
  ctx.stroke(new Path2D(path));
}

export function pointedArch(
  ctx: CanvasRenderingContext2D, x: number, tip: number, half: number, rise: number, bottom: number,
) {
  const shoulder = tip + rise;
  ctx.beginPath();
  ctx.moveTo(x - half, bottom);
  ctx.lineTo(x - half, shoulder);
  ctx.bezierCurveTo(x - half, tip + rise * 0.41, x - half * 0.38, tip + rise * 0.28, x, tip);
  ctx.bezierCurveTo(x + half * 0.38, tip + rise * 0.28, x + half, tip + rise * 0.41, x + half, shoulder);
  ctx.lineTo(x + half, bottom);
  ctx.stroke();
}

export function rose(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(radius / 100, radius / 100);
  ctx.strokeStyle = iron;
  ctx.lineWidth = 0.65;
  for (const ring of [18, 49, 83, 91, 98, 102]) {
    circle(ctx, 0, 0, ring);
    ctx.stroke();
  }

  ctx.strokeStyle = silver;
  ctx.lineWidth = 1.1;
  for (const ring of [12, 23, 87, 95, 100]) {
    circle(ctx, 0, 0, ring);
    ctx.stroke();
  }

  const petal = new Path2D('M 0 -24 C -7 -35 -20 -50 -17 -66 Q -15 -77 0 -86 Q 15 -77 17 -66 C 20 -50 7 -35 0 -24 Z');
  const lancet = new Path2D('M 0 -39 Q -17 -63 0 -80 Q 17 -63 0 -39 Z');
  const rib = new Path2D('M 0 -14 V -22 M 0 -54 V -79 M -4 -94 L 0 -88 L 4 -94');
  for (let i = 0; i < 12; i++) {
    ctx.lineWidth = 1.15;
    ctx.stroke(petal);
    ctx.lineWidth = 0.58;
    ctx.stroke(lancet);
    ctx.stroke(rib);

    for (let j = 0; j < 5; j++) {
      const yMark = -51 - j * 4;
      ctx.beginPath();
      ctx.moveTo(-6 - j * 0.3, yMark);
      ctx.lineTo(-2, yMark - 3);
      ctx.moveTo(2, yMark - 3);
      ctx.lineTo(6 + j * 0.3, yMark);
      ctx.stroke();
    }

    ctx.save();
    ctx.rotate(turn / 24);
    strokePath(ctx, 'M 0 -87 Q -8 -78 0 -70 Q 8 -78 0 -87 Z M 0 -33 L -3 -43 L 0 -48 L 3 -43 Z');
    ctx.restore();
    ctx.rotate(turn / 12);
  }

  ctx.lineWidth = 1.1;
  for (let i = 0; i < 4; i++) {
    strokePath(ctx, 'M 0 0 Q -9 -8 0 -13 Q 9 -8 0 0');
    ctx.rotate(turn / 4);
  }
  ctx.restore();
}

export function pine(ctx: CanvasRenderingContext2D, x: number, foot: number, height: number, seed: number) {
  const random = randomFrom(seed);
  const drift = (random() - 0.5) * 19;
  ctx.beginPath();
  ctx.moveTo(x - height * 0.015, foot);
  ctx.quadraticCurveTo(x + drift * 0.2, foot - height * 0.5, x + drift, foot - height);
  ctx.quadraticCurveTo(x + drift * 0.43, foot - height * 0.53, x + height * 0.013, foot);
  for (let i = 0; i < 22; i++) {
    const level = (i + 2) / 25;
    const y = foot - height * (1 - level * 0.93);
    const center = x + drift * (1 - level) ** 2;
    for (const side of [-1, 1]) {
      const spread = height * level * side * (0.11 + random() * 0.15);
      const bend = height * level * (0.035 + random() * 0.085);
      ctx.moveTo(center, y);
      ctx.quadraticCurveTo(center + spread * 0.68, y + bend * 0.81, center + spread, y + bend * 0.64);
      for (let j = 1; j <= 5; j++) {
        const along = j / 6;
        const branchX = center + along * spread;
        const branchY = y + bend * along * (1.6 - along);
        const needle = spread * (1 - along) * (0.16 + random() * 0.24);
        ctx.moveTo(branchX, branchY);
        ctx.lineTo(branchX + needle, branchY - height * (0.014 + random() * 0.016));
        ctx.moveTo(branchX, branchY);
        ctx.lineTo(branchX + needle * 0.65, branchY + height * (0.015 + random() * 0.018));
      }
    }
  }
  ctx.stroke();
}

export function stag(ctx: CanvasRenderingContext2D) {
  const body = new Path2D('M 46 174 C 39 162 47 143 66 138 C 83 131 100 143 116 138 C 135 133 135 113 144 99 L 140 91 Q 146 87 155 92 L 166 88 Q 172 91 178 93 L 189 93 Q 190 99 183 103 L 168 108 C 159 126 160 152 147 175 L 143 197 L 145 226 L 139 228 L 133 201 L 132 175 Q 110 185 87 174 L 72 197 L 63 222 L 55 224 L 61 196 L 65 174 Q 58 169 54 163 Q 47 170 46 174 Z');
  ctx.save();
  ctx.fillStyle = obsidian;
  ctx.fill(body);
  ctx.stroke(body);
  ctx.save();
  ctx.clip(body);
  ctx.globalAlpha *= 0.72;
  ctx.lineWidth *= 0.57;
  ctx.beginPath();
  for (let i = 0; i < 52; i++) {
    const x = 28 + i * 3.4;
    ctx.moveTo(x, 108);
    ctx.bezierCurveTo(x - 9, 146, x + 32, 165, x - 8, 232);
  }
  ctx.stroke();
  ctx.restore();

  strokePath(ctx, 'M 90 176 L 83 195 L 84 217 L 78 219 L 73 198 M 147 175 L 154 191 L 153 219 L 147 220 M 150 99 Q 152 103 161 106 M 164 96 L 171 95 M 177 99 L 184 98');
  strokePath(ctx, 'M 156 94 Q 161 81 159 73 Q 147 65 145 50 L 148 35 M 159 73 Q 174 58 168 43 Q 164 36 166 23 M 167 57 Q 180 51 183 37 M 169 43 Q 181 37 180 26 M 153 67 Q 141 66 136 61 L 130 49 M 146 55 Q 137 53 134 43 M 149 91 Q 150 82 142 75 Q 132 65 132 55 M 143 77 Q 146 64 142 61 M 141 75 Q 130 77 119 64 L 115 52 M 129 73 Q 122 70 109 71 L 100 63 M 142 76 Q 138 65 141 55');
  ctx.restore();
}

export function seal(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.save();
  ctx.translate(x, y);
  const light = ctx.createLinearGradient(-radius, -radius, radius, radius);
  light.addColorStop(0, '#a44c55');
  light.addColorStop(0.36, crimson);
  light.addColorStop(1, '#26090e');
  ctx.fillStyle = light;
  ctx.shadowColor = obsidian;
  ctx.shadowBlur = radius * 0.24;
  ctx.shadowOffsetY = radius * 0.13;
  ctx.beginPath();
  for (let i = 0; i < 96; i++) {
    const angle = i * turn / 96;
    const edge = radius * (0.94 + 0.038 * Math.cos(angle * 7) + 0.027 * Math.sin(angle * 11));
    ctx.lineTo(Math.cos(angle) * edge, Math.sin(angle) * edge);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = '#af5961';
  ctx.lineWidth = radius * 0.027;
  circle(ctx, 0, 0, radius * 0.73);
  ctx.stroke();
  ctx.strokeStyle = '#28090d';
  ctx.lineWidth = radius * 0.07;
  circle(ctx, 0, 0, radius * 0.78);
  ctx.stroke();
  ctx.globalAlpha *= 0.43;
  rose(ctx, 0, 0, radius * 0.6);
  ctx.restore();
}
