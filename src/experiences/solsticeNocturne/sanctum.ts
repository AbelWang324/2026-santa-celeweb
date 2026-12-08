import { circle, iron, obsidian, pine, pointedArch, randomFrom, rose, silver, stag, turn } from './engraving';

export interface LanternState {
  x: number;
  y: number;
  active: boolean;
  full: boolean;
  pressedAt: number | null;
}

interface Strike {
  at: number;
  strength: number;
  ash: { x: number; y: number; drift: number; fall: number; size: number }[];
}

interface Mote {
  x: number;
  y: number;
  drift: number;
  speed: number;
  size: number;
  light: number;
}

const frost = (opacity: number) => `rgba(220, 217, 208, ${opacity})`;

function glow(
  ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'transparent');
  ctx.fillStyle = gradient;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function beam(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, h: number, energy: number) {
  const gradient = ctx.createLinearGradient(x, y, x + r * 0.3, h * 0.92);
  gradient.addColorStop(0, frost(0.09 * energy));
  gradient.addColorStop(0.35, frost(0.037 * energy));
  gradient.addColorStop(1, frost(0));
  ctx.fillStyle = gradient;
  for (let i = 0; i < 7; i++) {
    const offset = (i - 3) / 3;
    ctx.beginPath();
    ctx.moveTo(x + offset * r * 0.35 - r * 0.24, y);
    ctx.lineTo(x + offset * r * 0.35 + r * 0.24, y);
    ctx.lineTo(x + r * (1.4 + offset * 0.73), h);
    ctx.lineTo(x + r * (0.15 + offset * 0.73), h);
    ctx.fill();
  }
}

function drawAtmosphere(ctx: CanvasRenderingContext2D, w: number, h: number, y: number, r: number) {
  ctx.fillStyle = obsidian;
  ctx.fillRect(0, 0, w, h);
  glow(ctx, w * 0.5, h * 0.94, w * 0.48, h * 0.37, 'rgba(110, 24, 34, 0.19)');
  glow(ctx, w * 0.5, y * 1.14, w * 0.47, h * 0.7, frost(0.14));
  glow(ctx, w * 0.5, y, r * 2.3, r * 2.9, frost(0.11));
  beam(ctx, w * 0.5, y, r, h, 0.66);

  const random = randomFrom(1224);
  ctx.fillStyle = frost(0.075);
  for (let i = 0; i < w * h * 0.073; i++) {
    ctx.fillRect(random() * w, random() * h, random() * 1.25, random() * 1.3);
  }
}

function masonry(ctx: CanvasRenderingContext2D, x: number, y: number, half: number, rise: number, h: number) {
  ctx.strokeStyle = iron;
  for (let i = 0; i < 6; i++) {
    ctx.globalAlpha = i === 1 || i === 4 ? 0.79 : 0.4;
    ctx.lineWidth = i === 1 ? 1.8 : 0.68;
    pointedArch(ctx, x, y + i * 3.5, half - i * 3.9, rise, h);
  }

  ctx.beginPath();
  ctx.lineWidth = 0.65;
  ctx.globalAlpha = 0.65;
  for (const side of [-1, 1]) {
    const pillar = x + side * half;
    for (let course = y + rise + 12; course < h; course += 17) {
      ctx.moveTo(pillar - side * 19, course + 3);
      ctx.lineTo(pillar + side * 2, course);
      for (let j = 1; j < 5; j++) {
        ctx.moveTo(pillar - side * j * 4, course + 4);
        ctx.lineTo(pillar - side * (j * 4 + 2), course + 13);
      }
    }
    for (const band of [y + rise + 3, y + rise + 11, h * 0.77]) {
      ctx.moveTo(pillar + side * 7, band);
      ctx.lineTo(pillar - side * 25, band + 3);
    }
  }
  ctx.stroke();
}

function thorn(ctx: CanvasRenderingContext2D, x: number, y: number, length: number, side: number, seed: number) {
  const random = randomFrom(seed);
  ctx.beginPath();
  const endX = x + side * length * 0.55;
  for (let i = 0; i < 5; i++) {
    ctx.moveTo(x + side * i * 3, y);
    ctx.bezierCurveTo(x - side * length * 0.29, y - length * 0.38, endX, y - length * 0.68, endX, y - length);
  }
  for (let i = 0; i < 16; i++) {
    const t = i / 18;
    const yBranch = y - length * t;
    const xBranch = x + side * length * (0.78 * t ** 2 - 0.26 * t);
    const direction = (i % 2 ? side : -side);
    const spread = direction * (1 - t) * length * (0.16 + random() * 0.28);
    const lift = length * (0.06 + random() * 0.1);
    for (let j = 0; j < 3; j++) {
      ctx.moveTo(xBranch + j * direction * 2, yBranch);
      ctx.quadraticCurveTo(xBranch + spread * 0.75, yBranch - lift * 0.4, xBranch + spread, yBranch - lift);
    }
    for (let j = 1; j <= 5; j++) {
      ctx.moveTo(xBranch + spread * j / 6, yBranch - lift * j / 7);
      ctx.lineTo(xBranch + spread * (j / 6 + 0.15), yBranch - lift * (j / 7 + 0.6));
    }
  }
  ctx.stroke();
}

function drawEtching(ctx: CanvasRenderingContext2D, w: number, h: number, roseY: number, r: number) {
  const random = randomFrom(131224);
  const center = w / 2;
  const aisle = Math.max(r * 1.36, w * 0.145);
  const archTip = Math.max(28, roseY - r * 1.57);
  const rise = roseY - archTip + r * 0.38;
  masonry(ctx, center, archTip, aisle, rise, h * 0.94);
  for (const side of [-1, 1]) {
    const bay = center + side * (aisle + w * 0.13 + 9);
    masonry(ctx, bay, h * 0.19, w * 0.124 + 8, h * 0.26, h * 0.89);
    masonry(ctx, center + side * w * 0.48, h * 0.12, w * 0.095 + 14, h * 0.35, h);
    ctx.globalAlpha = 0.49;
    ctx.lineWidth = 0.8;
    pointedArch(ctx, bay, h * 0.28, w * 0.067 + 5, h * 0.18, h * 0.74);
    pointedArch(ctx, bay, h * 0.31, w * 0.045 + 4, h * 0.16, h * 0.73);
    circle(ctx, bay, h * 0.44, Math.max(5, w * 0.014));
    ctx.stroke();
  }

  ctx.strokeStyle = iron;
  ctx.globalAlpha = 0.48;
  ctx.lineWidth = 0.68;
  ctx.beginPath();
  for (let i = -18; i <= 18; i++) {
    ctx.moveTo(center + i * 3, h * 0.63);
    ctx.lineTo(center + i * w * 0.067, h);
  }
  for (let i = 0; i < 28; i++) {
    const step = i / 28;
    const y = h * (0.66 + 0.35 * step ** 2);
    ctx.moveTo(0, y + 4);
    ctx.quadraticCurveTo(center, y - h * 0.04 * step, w, y + 4);
  }
  ctx.stroke();

  for (let i = 0; i < 74; i++) {
    const side = i % 2 ? -1 : 1;
    const edge = random();
    const x = center + side * (w * (0.12 + 0.42 * edge));
    const foot = h * (0.73 + random() * 0.24);
    const height = h * (0.09 + random() * (0.21 + edge * 0.35));
    ctx.strokeStyle = i % 3 ? iron : silver;
    ctx.globalAlpha = 0.18 + edge * 0.15 + random() * 0.28;
    ctx.lineWidth = 0.48 + random() * 0.45;
    pine(ctx, x, foot, height, 1300 + i * 239);
  }

  ctx.strokeStyle = silver;
  ctx.globalAlpha = 0.56;
  ctx.lineWidth = 0.62;
  thorn(ctx, w * 0.075, h * 0.96, h * 0.42, 1, 804);
  thorn(ctx, w * 0.92, h * 0.97, h * 0.47, -1, 224);
  thorn(ctx, w * 0.15, h * 1.03, h * 0.3, -1, 322);
  thorn(ctx, w * 0.88, h * 1.04, h * 0.32, 1, 509);

  ctx.globalAlpha = 1;
}

function drawInscriptions(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const stagScale = Math.min(h * 0.00125, w * 0.00135, 1.1);
  const stagX = w * (w > 700 ? 0.82 : 0.77);
  ctx.save();
  ctx.translate(stagX - 117 * stagScale, h * 0.79 - 224 * stagScale);
  ctx.scale(stagScale, stagScale);
  ctx.globalAlpha = 0.94;
  ctx.strokeStyle = silver;
  ctx.lineWidth = 1.03;
  stag(ctx);
  ctx.restore();

  ctx.globalAlpha = 0.8;
  ctx.font = `${Math.max(8, Math.min(w * 0.012, 13))}px Georgia, serif`;
  ctx.letterSpacing = '0.18em';
  ctx.textAlign = 'center';
  ctx.fillStyle = silver;
  ctx.fillText('LUX IN TENEBRIS', w * 0.17, h * 0.44);
  ctx.fillText('SOLSTITIUM HIEMIS', w * 0.83, h * 0.41);
  ctx.fillText('XII · XXIV', w / 2, h * 0.82);
  ctx.letterSpacing = '0px';
  ctx.globalAlpha = 1;
}

export function mountSanctum(canvas: HTMLCanvasElement, bell: HTMLButtonElement, lantern: LanternState) {
  const ctx = canvas.getContext('2d');
  const atmosphere = document.createElement('canvas');
  const etching = document.createElement('canvas');
  const inscriptions = document.createElement('canvas');
  const reveal = document.createElement('canvas');
  const tracery = document.createElement('canvas');
  const air = atmosphere.getContext('2d');
  const ink = etching.getContext('2d');
  const marks = inscriptions.getContext('2d');
  const mask = reveal.getContext('2d');
  const glass = tracery.getContext('2d');
  if (!ctx || !air || !ink || !marks || !mask || !glass) return;

  const random = randomFrom(240013);
  const motes: Mote[] = Array.from({ length: 145 }, () => ({
    x: random(), y: random(), drift: random(), speed: 5 + random() * 21,
    size: 0.36 + random() ** 2 * 1.3, light: 0.18 + random() * 0.68,
  }));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let w = 1;
  let h = 1;
  let roseY = 1;
  let radius = 1;
  let rosePlate = 1;
  let px = 0;
  let py = 0;
  let pointerLight = 0;
  let fullLight = 0;
  let eclipseAt: number | null = null;
  let strikes: Strike[] = [];
  let frame = 0;

  function resize() {
    if (!ctx || !air || !ink || !marks || !mask || !glass) return;
    const stage = canvas.getBoundingClientRect();
    const target = bell.getBoundingClientRect();
    w = Math.max(1, stage.width);
    h = Math.max(1, stage.height);
    roseY = target.top + target.height / 2 - stage.top;
    radius = Math.max(1, target.width * 0.485);
    const ratio = Math.min(window.devicePixelRatio || 1, 1.65);
    rosePlate = Math.ceil(radius * 2.12);
    tracery.width = tracery.height = Math.ceil(rosePlate * ratio);
    glass.scale(ratio, ratio);
    rose(glass, rosePlate / 2, rosePlate / 2, radius);
    for (const surface of [canvas, atmosphere, etching, inscriptions, reveal]) {
      surface.width = Math.round(w * ratio);
      surface.height = Math.round(h * ratio);
    }
    for (const context of [ctx, air, ink, marks, mask]) context.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawAtmosphere(air, w, h, roseY, radius);
    drawEtching(ink, w, h, roseY, radius);
    drawInscriptions(marks, w, h);
  }

  function paint(now: number) {
    if (!ctx || !mask) return;
    const still = reduced.matches;
    const time = still ? 0 : now / 1000;
    const x = w / 2;
    strikes = strikes.filter(({ at }) => now - at < 4300);
    const pulse = Math.min(2.1, strikes.reduce((sum, strike) => sum + strike.strength * Math.exp((strike.at - now) / 690), 0));
    const eclipseAge = eclipseAt === null ? Infinity : (now - eclipseAt) / 1000;
    const eclipse = eclipseAge < 11 ? Math.sin(Math.PI * Math.min(eclipseAge / 11, 1)) ** 0.7 : 0;
    const easing = still ? 1 : 0.13;
    px += (lantern.x - px) * easing;
    py += (lantern.y - py) * easing;
    fullLight += (Number(lantern.full) - fullLight) * easing;
    pointerLight += (Number(lantern.active) - pointerLight) * easing;

    ctx.drawImage(atmosphere, 0, 0, w, h);
    ctx.globalAlpha = 0.17 + fullLight * 0.57 + pulse * 0.028;
    ctx.drawImage(etching, 0, 0, w, h);
    if (fullLight > 0.008) {
      ctx.globalAlpha = fullLight * 0.76;
      ctx.drawImage(inscriptions, 0, 0, w, h);
    }
    ctx.globalAlpha = 1;

    if (pointerLight > 0.008 && fullLight < 0.995) {
      const breath = 1 + Math.sin(time * 2.1) * 0.065;
      const reach = Math.min(310, Math.max(128, Math.min(w, h) * 0.37)) * breath;
      glow(ctx, px, py, reach, reach, frost(pointerLight * (1 - fullLight) * 0.16));
      mask.clearRect(0, 0, w, h);
      mask.drawImage(etching, 0, 0, w, h);
      mask.drawImage(inscriptions, 0, 0, w, h);
      mask.globalCompositeOperation = 'destination-in';
      const light = mask.createRadialGradient(px, py, reach * 0.1, px, py, reach);
      light.addColorStop(0, frost(1));
      light.addColorStop(0.55, frost(0.62));
      light.addColorStop(1, frost(0));
      mask.fillStyle = light;
      mask.fillRect(0, 0, w, h);
      mask.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = pointerLight * (1 - fullLight) * 0.92;
      ctx.drawImage(reveal, 0, 0, w, h);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = frost(pointerLight * (1 - fullLight) * 0.52);
      ctx.lineWidth = 0.68;
      circle(ctx, px, py, 4.5);
      ctx.stroke();
    }

    if (pulse > 0.012) {
      glow(ctx, x, roseY, radius * 1.8, h * 0.56, frost(pulse * 0.13));
      beam(ctx, x, roseY, radius, h, pulse * 0.46);
    }

    if (eclipse > 0) {
      ctx.fillStyle = `rgba(4, 4, 6, ${eclipse * 0.48})`;
      ctx.fillRect(0, 0, w, h);
      glow(ctx, x, roseY, radius * 2.75, radius * 2.75, frost(eclipse * 0.46));
      beam(ctx, x, roseY, radius, h, eclipse * 0.82);
    }

    ctx.globalAlpha = Math.min(0.95, 0.59 + pulse * 0.29 + eclipse * 0.25);
    ctx.drawImage(tracery, x - rosePlate / 2, roseY - rosePlate / 2, rosePlate, rosePlate);
    ctx.globalAlpha = 1;

    if (eclipse > 0) {
      const diskRadius = radius * (0.58 + eclipse * 0.2);
      circle(ctx, x, roseY, diskRadius);
      ctx.strokeStyle = frost(eclipse * 0.96);
      ctx.lineWidth = 1.35;
      ctx.shadowColor = silver;
      ctx.shadowBlur = 14 * eclipse;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = `rgba(4, 4, 6, ${eclipse})`;
      ctx.fill();
    }

    if (lantern.pressedAt !== null) {
      const charge = Math.min(1, (now - lantern.pressedAt) / 1000);
      ctx.strokeStyle = frost(0.65);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(x, roseY, radius + 7, -turn / 4, turn * (charge - 0.25));
      ctx.stroke();
    }

    for (const strike of strikes) {
      const seconds = (now - strike.at) / 1000;
      const strength = strike.strength;
      ctx.strokeStyle = frost((1 - seconds / 4.3) ** 2 * 0.33 * strength);
      ctx.lineWidth = 0.85;
      for (const ring of [0, 1]) {
        const size = radius * (1 + ring * 0.23) + (still ? 25 : seconds * (72 + strength * 36));
        ctx.beginPath();
        for (let i = 0; i < 12; i++) {
          const a = turn * i / 12;
          ctx.lineTo(x + Math.sin(a) * size, roseY + Math.cos(a) * size);
        }
        ctx.closePath();
        ctx.stroke();
      }
      if (!still && seconds < 2.8) {
        const spread = 1 + seconds * 0.37;
        ctx.fillStyle = frost(0.75 * (1 - seconds / 2.8));
        for (const mote of strike.ash) {
          const sx = x + mote.x * radius * spread + mote.drift * seconds * 24;
          const sy = roseY + mote.y * radius + seconds * mote.fall + seconds ** 2 * 18;
          ctx.fillRect(sx, sy, mote.size, mote.size * 1.5);
        }
      }
    }

    for (const mote of motes) {
      const sx = mote.x * w + Math.sin(time * 0.49 + mote.drift * 17) * (9 + mote.drift * 24);
      const sy = (mote.y * h + time * mote.speed) % h;
      const shaft = Math.max(0, 1 - Math.abs(sx - x) / (w * 0.43));
      const besidePointer = Math.max(0, 1 - Math.hypot(sx - px, sy - py) / 185) * pointerLight;
      const opacity = Math.min(1, (0.15 + shaft * 0.65 + besidePointer * 0.6 + pulse * 0.65) * mote.light);
      ctx.fillStyle = frost(opacity);
      ctx.fillRect(sx, sy, mote.size, mote.size * (1 + pulse * 0.3));
    }

    frame = requestAnimationFrame(paint);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  observer.observe(bell);
  resize();
  frame = requestAnimationFrame(paint);

  return {
    strike(strength: number, eclipse: boolean) {
      const at = performance.now();
      const ash = Array.from({ length: Math.round(38 * strength) }, () => ({
        x: (random() - 0.5) * 2.25, y: (random() - 0.5) * 1.65,
        drift: random() - 0.5, fall: 18 + random() * 58, size: 0.6 + random() * 1.5,
      }));
      strikes = [...strikes.slice(-11), { at, strength, ash }];
      if (eclipse) eclipseAt = at;
    },
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
    },
  };
}
