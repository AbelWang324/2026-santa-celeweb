import type { PocketAudio } from './audio';

export type Control = 'up' | 'down' | 'left' | 'right' | 'a' | 'b' | 'start' | 'select';
export type Cartridge = 'snowman' | 'carol' | 'gift' | 'starlight';

export const cartridges = {
  snowman: { number: '01', name: 'SNOWMAN' },
  carol: { number: '02', name: 'CAROL MIX' },
  gift: { number: '03', name: 'GIFT DROP' },
  starlight: { number: '04', name: 'STARLIGHT' },
} satisfies Record<Cartridge, { number: string; name: string }>;

export interface Game {
  press: (control: Control) => void;
  update?: (seconds: number, held: ReadonlySet<Control>) => void;
  draw: (ctx: CanvasRenderingContext2D, time: number) => void;
  cardReady?: boolean;
}

export type GameFactory = (audio: PocketAudio) => Game;

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
