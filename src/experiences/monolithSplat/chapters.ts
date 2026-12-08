import type { Vec3 } from './cloud';

export interface Chapter {
  name: string;
  eye: Vec3;
  look: Vec3;
}

export const chapters: Chapter[] = [
  { name: 'Overview', eye: [7.4, 5.8, 15.0], look: [0.38, 0.54, 0] },
  { name: 'Spire', eye: [4.2, 4.9, 7.9], look: [0, 2.75, 0.3] },
  { name: 'Pines', eye: [-7.2, 2.8, 7.5], look: [-2.2, 1.05, 0.1] },
  { name: 'Cliff', eye: [8.0, -3.1, 9.8], look: [0.5, -1.59, 0.1] },
];

export const landmarks: { title: string; point: Vec3; caption: string; side: 'left' | 'right' }[] = [
  { title: 'Chapel spire', point: [0, 4.73, 0.38], caption: 'Silver light catches the steep roof and spills through a row of narrow lancets.', side: 'right' },
  { title: 'Frosted pines', point: [-2.92, 1.82, 0.70], caption: 'Snow catches on the exposed needles above the dark surface of the frozen terrace.', side: 'left' },
  { title: 'Abyssal edge', point: [2.04, -2.17, 1.65], caption: 'Fractured layers of basalt give way to a windborne trail of silver grains.', side: 'right' },
];
