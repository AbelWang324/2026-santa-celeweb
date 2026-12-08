export type ExperienceId =
  | 'archive94'
  | 'pixel-express'
  | 'xmas-boy-96'
  | 'splat-noel';

export interface ExperienceProps {
  onBack: () => void;
}

export interface ExperienceMeta {
  id: ExperienceId;
  schemeNumber: string;
  title: string;
  zhTitle: string;
  tagline: string;
  accent: string;
  previewImage: string;
  tags: string[];
}

export const EXPERIENCES: ExperienceMeta[] = [
  {
    id: 'archive94',
    schemeNumber: '02',
    title: "NORTH POLE ARCHIVE '94",
    zhTitle: '零下二十度实验室',
    tagline: '博朗工业复古终端 × CRT 极地雪橇雷达 × 可撕取热敏愿望小票',
    accent: '#E6392E',
    previewImage: '/concepts/02-north-pole-archive.jpg',
    tags: ['Swiss Grid', 'CRT Radar', 'Thermal Receipt', 'Web Audio'],
  },
  {
    id: 'pixel-express',
    schemeNumber: '05',
    title: 'SILENT PIXEL EXPRESS',
    zhTitle: '雪夜像素电车小镇',
    tagline: '高精 16-bit 落雪广场 × 可操控小人探索 × 16×16 像素画板挂树',
    accent: '#FFBE5C',
    previewImage: '/concepts/05-silent-pixel-express.jpg',
    tags: ['16-bit Canvas', 'WASD Explore', 'Pixel Draw', 'Chiptune'],
  },
  {
    id: 'xmas-boy-96',
    schemeNumber: '06',
    title: "XMAS BOY '96",
    zhTitle: '圣诞口袋卡带机',
    tagline: '半透明冰晶复古掌机 × 物理拖拽插拔卡带 × 三款像素圣诞微游戏',
    accent: '#E03E2D',
    previewImage: '/concepts/06-xmas-boy-96.jpg',
    tags: ['Translucent Handheld', 'Drag Cartridge', '3 Mini-Games', '8-Bit'],
  },
  {
    id: 'splat-noel',
    schemeNumber: '07',
    title: 'SPLAT NOËL',
    zhTitle: '冬夜记忆切片 · 3DGS',
    tagline: 'WebGL 3D 高斯泼溅木屋实景 × 实景↔星尘变形 × 支持拖入 .splat',
    accent: '#F5B45B',
    previewImage: '/concepts/07-splat-noel.jpg',
    tags: ['3D Gaussian Splatting', 'Solid ↔ Cloud', 'Spatial Pins', 'Drop .splat'],
  },
];
