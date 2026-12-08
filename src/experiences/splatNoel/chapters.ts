import { treeStar } from './cabin';
import type { Vec3 } from './cloud';

export type Chapter = 'overview' | 'hearth' | 'tree' | 'window' | 'table';
export type MemoryId = Exclude<Chapter, 'overview'>;

interface View {
  eye: Vec3;
  target: Vec3;
}

export const views: Record<Chapter, View> = {
  overview: { eye: [8.14, 5.35, 10.75], target: [-0.12, 2.19, -0.07] },
  hearth: { eye: [2.78, 2.63, 2.92], target: [-2.46, 1.68, 0.11] },
  tree: { eye: [2.98, 3.92, 4.74], target: [-0.67, 2.55, -0.95] },
  window: { eye: [3.94, 3.21, 3.17], target: [1.60, 2.47, -2.05] },
  table: { eye: [3.7, 3.08, 4.81], target: [0.48, 1.05, 0.97] },
};

interface Memory {
  id: MemoryId;
  number: string;
  chapter: string;
  label: string;
  title: string;
  text: string;
  point: Vec3;
  facing: Vec3;
  side: 'left' | 'right';
  angle: -1 | 1;
}

export const memories: Memory[] = [
  {
    id: 'hearth', number: '01', chapter: 'Hearth', label: 'Hearth memory', title: 'The fire we kept',
    text: 'Someone laid one more log on the fire. Boots thawed by the stone, and for a while we listened to the wood crackle.',
    point: [-2.25, 0.77, 0.14], facing: [1, 0, 0], side: 'left', angle: -1,
  },
  {
    id: 'tree', number: '02', chapter: 'Tree', label: 'Wish star', title: 'A little light to leave behind',
    text: 'We saved the highest branch for a wish. Leave a few words of your own and watch them rise into the room.',
    point: treeStar, facing: [0, 0, 1], side: 'right', angle: -1,
  },
  {
    id: 'window', number: '03', chapter: 'Window', label: 'Snowy window', title: 'A world gone quiet',
    text: 'Snow had already covered the path to the cabin. At the window, we watched the next flakes settle between the pines.',
    point: [1.76, 2.79, -1.97], facing: [0, 0, 1], side: 'right', angle: -1,
  },
  {
    id: 'table', number: '04', chapter: 'Table', label: 'Mulled wine', title: 'Clove, orange, cinnamon',
    text: 'The cups were still too hot to hold. You could smell the orange peel before you took a sip.',
    point: [1.02, 1.26, 1.46], facing: [0, 1, 0], side: 'right', angle: 1,
  },
];
