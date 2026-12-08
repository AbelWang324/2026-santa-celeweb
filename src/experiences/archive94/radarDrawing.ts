export const cities = [
  { code: 'KEF', name: 'Reykjavík', x: -0.37, y: -0.36, weather: '−08°C / SLEET', report: 'Geothermal flue. Set marshmallows to medium.' },
  { code: 'LHR', name: 'London', x: -0.22, y: -0.70, weather: '+03°C / FOG', report: 'Chimneys clear. Mind the rooftop TV aerials.' },
  { code: 'RVN', name: 'Rovaniemi', x: 0.26, y: -0.29, weather: '−21°C / ICE FOG', report: 'Ground crew reports reindeer double-parked.' },
  { code: 'NRT', name: 'Tokyo', x: 0.51, y: 0.56, weather: '+05°C / CLEAR', report: 'Chimney scarce. Balcony delivery authorised.' },
  { code: 'JFK', name: 'New York', x: -0.68, y: 0.33, weather: '−04°C / FLURRIES', report: 'Rooftops clear. Avoid the blinking fax antenna.' },
  { code: 'SHA', name: 'Shanghai', x: 0.76, y: 0.21, weather: '+02°C / HAZE', report: 'South window cracked. Quiet-hoof approach.' },
] as const;

export type RadarCity = (typeof cities)[number];
type Point = [number, number];
const TAU = Math.PI * 2;

function terrain(x: number, y: number) {
  const u = x + Math.sin(y * 10 + x * 4) * 0.035 + Math.sin(y * 21 - x * 14) * 0.018;
  const v = y + Math.sin(x * 12 - y * 5) * 0.045 + Math.cos(x * 22 + y * 15) * 0.015;
  const ridge = (cx: number, cy: number, width: number, height: number) => (
    Math.exp(-(((u - cx) / width) ** 2 + ((v - cy) / height) ** 2))
  );
  return ridge(-0.19, 0.11, 0.40, 0.40) * 1.12
    + ridge(0.10, -0.20, 0.23, 0.38) * 0.65
    + ridge(-0.59, -0.23, 0.19, 0.27) * 0.47
    + ridge(0.40, 0.43, 0.21, 0.27) * 0.57
    + ridge(0.61, -0.40, 0.23, 0.34) * 0.25
    + ridge(-0.64, 0.57, 0.30, 0.33) * 0.20;
}

let contourPaths: Path2D[] | undefined;

function buildContours() {
  const size = 94;
  const step = 2 / size;
  const samples = Array.from({ length: size + 1 }, (_, row) => (
    Array.from({ length: size + 1 }, (_, column) => terrain(column * step - 1, row * step - 1))
  ));

  return Array.from({ length: 16 }, (_, level) => {
    const height = (level + 1) * 0.079;
    const path = new Path2D();
    for (let row = 0; row < size; row++) {
      for (let column = 0; column < size; column++) {
        const values = [samples[row][column], samples[row][column + 1], samples[row + 1][column + 1], samples[row + 1][column]];
        const x = column * step - 1;
        const y = row * step - 1;
        const corners: Point[] = [[x, y], [x + step, y], [x + step, y + step], [x, y + step]];
        const crossed: Point[] = [];

        values.forEach((value, i) => {
          const next = (i + 1) % 4;
          if ((value < height) === (values[next] < height)) return;
          const t = (height - value) / (values[next] - value);
          crossed.push([
            corners[i][0] + (corners[next][0] - corners[i][0]) * t,
            corners[i][1] + (corners[next][1] - corners[i][1]) * t,
          ]);
        });
        if (crossed.length === 4 && (terrain(x + step / 2, y + step / 2) >= height) === (values[0] >= height)) {
          crossed.push(crossed[0]);
          crossed.shift();
        }
        for (let i = 0; i < crossed.length; i += 2) {
          path.moveTo(...crossed[i]);
          path.lineTo(...crossed[i + 1]);
        }
      }
    }
    return path;
  });
}

export function paintRadarPlate(ctx: CanvasRenderingContext2D, width: number, height: number, radius: number) {
  const glow = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, Math.max(height, width) * 0.62);
  glow.addColorStop(0, '#112c20');
  glow.addColorStop(0.6, '#09180f');
  glow.addColorStop(1, '#050c08');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(radius, radius);
  ctx.lineWidth = 0.8 / radius;
  ctx.beginPath();
  ctx.arc(0, 0, 0.997, 0, TAU);
  ctx.save();
  ctx.clip();
  contourPaths ??= buildContours();
  contourPaths.forEach((path, level) => {
    ctx.strokeStyle = level % 4 === 0 ? '#75e193b9' : '#53c47a8c';
    ctx.stroke(path);
  });
  ctx.restore();

  for (const ring of [0.25, 0.5, 0.75, 1, 1.18, 1.42]) {
    ctx.beginPath();
    ctx.arc(0, 0, ring, 0, TAU);
    ctx.strokeStyle = ring === 1 ? '#89efa8d9' : ring < 1 ? '#5ac8807b' : '#4679556e';
    if (ring === 1) {
      ctx.shadowBlur = 9;
      ctx.shadowColor = '#39ff88';
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  ctx.font = `${Math.max(9, Math.min(12, radius * 0.061)) / radius}px 'JetBrains Mono', monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let angle = 0; angle < 360; angle += 5) {
    const theta = angle / 360 * TAU - Math.PI / 2;
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    const major = angle % 30 === 0;
    const from = major ? 0.95 : 0.973;
    ctx.beginPath();
    ctx.moveTo(c * from, s * from);
    ctx.lineTo(c, s);
    ctx.strokeStyle = major ? '#82dda0be' : '#63bf83a3';
    ctx.stroke();

    if (major) {
      ctx.fillStyle = '#9ad9a5';
      ctx.fillText(String(angle).padStart(3, '0'), c * 1.115, s * 1.073);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(c * 0.94, s * 0.94);
      ctx.strokeStyle = angle % 90 === 0 ? '#72d68d8f' : '#5eaa7260';
      ctx.stroke();
    }
  }
  ctx.restore();
}

function route(t: number): Point {
  const r = 0.82 - t * 0.24 + 0.06 * Math.sin(t * TAU * 1.5);
  const theta = 2.45 + t * 3.2;
  return [r * Math.cos(theta), r * Math.sin(theta)];
}

export interface RadarSignals {
  angle: number;
  time: number;
  enabled: boolean;
  aurora: boolean;
  frequency: number;
  gain: number;
}

export function paintRadarSignals(ctx: CanvasRenderingContext2D, width: number, height: number, radius: number, signals: RadarSignals) {
  const { angle, time, enabled, aurora, frequency, gain } = signals;
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(radius, radius);
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, TAU);
  ctx.clip();

  if (aurora) {
    for (let line = 0; line < 5; line++) {
      ctx.beginPath();
      for (let point = 0; point <= 85; point++) {
        const x = point / 42.5 - 1;
        const wave = Math.sin(x * (3 + frequency / 22) + time * 0.9 + line * 0.21) * 0.14;
        const y = -0.43 + line * 0.047 + wave + Math.sin(x * 9 - time * 0.55) * 0.037;
        if (point === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(94,255,158,${0.13 + gain * 0.0015 - line * 0.014})`;
      ctx.lineWidth = (2.8 - line * 0.4) / radius;
      ctx.shadowColor = '#51fc98';
      ctx.shadowBlur = 11;
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }

  if (enabled) {
    const intensity = 0.12 + gain * 0.003;
    for (let band = 22; band >= 0; band--) {
      const tip = angle - band * 0.042;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 1, tip - 0.044, tip);
      ctx.closePath();
      ctx.fillStyle = `rgba(65,255,126,${intensity * (1 - band / 23) ** 2})`;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle), Math.sin(angle));
    ctx.lineWidth = 1.25 / radius;
    ctx.strokeStyle = '#abffbcd1';
    ctx.shadowColor = '#56ff8d';
    ctx.shadowBlur = 7;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  ctx.beginPath();
  for (let i = 0; i <= 45; i++) {
    const point = route(i / 45);
    if (i === 0) ctx.moveTo(...point);
    else ctx.lineTo(...point);
  }
  ctx.strokeStyle = '#a0ffb3bb';
  ctx.lineWidth = 1.35 / radius;
  ctx.setLineDash([6 / radius, 5 / radius]);
  ctx.lineDashOffset = -time * 9 / radius;
  ctx.stroke();
  ctx.setLineDash([]);

  const t = 0.10 + ((time / 15 + 0.68) % 1) * 0.88;
  const [x, y] = route(t);
  const [nextX, nextY] = route(t + 0.01);
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(nextY - y, nextX - x));
  ctx.scale(1 / radius, 1 / radius);
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-5, 4.5);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-5, -4.5);
  ctx.closePath();
  ctx.shadowBlur = 13;
  ctx.shadowColor = '#39ff88';
  ctx.fillStyle = '#d1ffdb';
  ctx.fill();
  ctx.restore();
}
