export const DAWN = 9 * 60;
export const MIDNIGHT = 24 * 60 - 1;
export const INITIAL_TIME = 13 * 60 + 20;

export const PRESETS = [
  { label: 'Dawn', time: DAWN },
  { label: 'Noon', time: 13 * 60 },
  { label: 'Dusk', time: 16 * 60 + 30 },
  { label: 'Midnight', time: MIDNIGHT },
];

const ARC = [
  { time: DAWN, elevation: 9, azimuth: 149 },
  { time: 13 * 60, elevation: 32, azimuth: 190 },
  { time: 15 * 60 + 40, elevation: 14, azimuth: 218 },
  { time: 16 * 60 + 30, elevation: 7, azimuth: 236 },
  { time: 18 * 60, elevation: 2, azimuth: 256 },
  { time: 21 * 60, elevation: -12, azimuth: 292 },
  { time: MIDNIGHT, elevation: -24, azimuth: 314 },
];

export const PALETTE = {
  paper: '#F6F5F1',
  mist: '#D6D4CC',
  concrete: '#B8B6AD',
  stone: '#8E8C85',
  charcoal: '#0E0E0E',
};

// Each tier shares its proportions with the die used for the card.
export const TIERS = [
  { base: 0, radius: 1.13, height: 1.72 },
  { base: 0.96, radius: 0.85, height: 1.59 },
  { base: 1.86, radius: 0.57, height: 1.51 },
];

export const FLUTES = 16;

export function flutePoint(index: number) {
  const angle = index / FLUTES * Math.PI * 2 + Math.PI / 16;
  const depth = index % 2 === 0 ? 1 : 0.81;
  return { x: Math.sin(angle) * depth, z: Math.cos(angle) * depth };
}

function ease(value: number) {
  return value * value * (3 - 2 * value);
}

export function getLight(time: number) {
  const endIndex = ARC.findIndex((sample) => time <= sample.time && sample.time > DAWN);
  const end = ARC[endIndex];
  const start = ARC[endIndex - 1];
  const amount = (time - start.time) / (end.time - start.time);
  const elevation = start.elevation + (end.elevation - start.elevation) * amount;
  const azimuth = start.azimuth + (end.azimuth - start.azimuth) * amount;
  const night = ease(Math.max(0, Math.min(1, (time - 17 * 60) / (MIDNIGHT - 17 * 60))));
  return { elevation, azimuth, night };
}

export type SolsticeLight = ReturnType<typeof getLight>;

export function formatTime(time: number) {
  const hours = Math.floor(time / 60).toString().padStart(2, '0');
  const minutes = (time % 60).toString().padStart(2, '0');
  return `${hours}:${minutes}`;
}
