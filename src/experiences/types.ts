export type ExperienceId =
  | 'archive94'
  | 'pixel-express'
  | 'xmas-boy-96'
  | 'splat-noel'
  | 'silent-monolith'
  | 'winter-gazette'
  | 'solstice-nocturne'
  | 'monolith-splat';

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
    tagline: '半透明冰晶复古掌机 × 物理拖拽插拔卡带 × 四款像素圣诞微游戏',
    accent: '#E03E2D',
    previewImage: '/concepts/06-xmas-boy-96.jpg',
    tags: ['Translucent Handheld', 'Drag Cartridge', '4 Mini-Games', '8-Bit'],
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
  {
    id: 'silent-monolith',
    schemeNumber: '10',
    title: 'SILENT MONOLITH // 24.12',
    zhTitle: '建筑留白雪境 · 纯白极简',
    tagline: '纯白美术馆折纸几何雕塑 × 冬至日光超长投影 × 无色盲压电子贺卡',
    accent: '#EAE8E1',
    previewImage: '/concepts/10-silent-monolith.svg',
    tags: ['Monochrome White', 'Solstice Shadow', 'Acoustic Facets', 'Blind Emboss'],
  },
  {
    id: 'winter-gazette',
    schemeNumber: '11',
    title: 'THE WINTER GAZETTE',
    zhTitle: '半调墨印圣诞报 · 黑白出版',
    tagline: '先锋黑白粗网点独立艺术报 × 交互式半调放大镜 × 定制《12.24 头版》',
    accent: '#EFECE4',
    previewImage: '/concepts/11-winter-gazette.svg',
    tags: ['Halftone Print', 'Dither Lens', 'Photo-to-Ink', 'Front Page PNG'],
  },
  {
    id: 'solstice-nocturne',
    schemeNumber: '13',
    title: 'SOLSTICE NOCTURNE',
    zhTitle: '哥特冬至圣殿 · 暗黑风',
    tagline: '暗黑蚀刻哥特玫瑰花窗 × 光标提灯照亮雪林 × 午夜钟声与冬至塔罗签',
    accent: '#C45562',
    previewImage: '/concepts/13-solstice-nocturne.svg',
    tags: ['Dark Gothic', 'Lantern Reveal', 'Cathedral Bell', 'Solstice Tarot'],
  },
  {
    id: 'monolith-splat',
    schemeNumber: '14',
    title: 'MONOLITH SPLAT // NOIR 3DGS',
    zhTitle: '银盐高斯雪国 · 黑白 3DGS',
    tagline: '纯黑白银盐 3D 高斯泼溅悬浮教堂岛 × 正负片反相 × 吹散暴雪重组 × 拖入 .splat',
    accent: '#F4F3EE',
    previewImage: '/concepts/14-monolith-splat.svg',
    tags: ['Monochrome 3DGS', 'Pos ↔ Neg Film', 'Splat Storm', 'Drop .splat'],
  },
];
