export const WIDTH = 480;
export const HEIGHT = 270;

export type Point = { x: number; y: number };
export type Direction = 'up' | 'down' | 'left' | 'right';

export const LANDMARKS = {
  tree: { x: 311, y: 210, radius: 43, label: 'HANG ORNAMENT', title: 'The wishing tree' },
  tram: { x: 91, y: 191, radius: 27, label: 'BOARD TRAM', title: 'Midnight station' },
  cocoa: { x: 407, y: 203, radius: 29, label: 'DRINK COCOA', title: 'Cocoa cottage' },
} as const;

export const GIFTS = [
  { x: 24, y: 205, color: '#bd6d53', title: 'The First Flake', message: 'A snowflake lands before anyone thinks to make a wish.' },
  { x: 62, y: 174, color: '#b45665', title: 'Lost Mitten', message: 'Its twin is keeping a snowman warm.' },
  { x: 81, y: 232, color: '#7fa4b4', title: 'The Last Ticket', message: 'Valid for one ride to wherever the lights are still on.' },
  { x: 164, y: 226, color: '#aa8274', title: 'Lamp Oil', message: 'A little light goes a long way in a town this quiet.' },
  { x: 203, y: 181, color: '#a782c5', title: 'The Night Porter', message: 'The porter saves the very first hello for the last train.' },
  { x: 217, y: 241, color: '#719f97', title: 'Pine Post', message: 'The address reads “Somewhere warm, in care of the snow.”' },
  { x: 248, y: 205, color: '#c86d69', title: 'Bell in a Pocket', message: 'It makes the sound of someone coming home.' },
  { x: 274, y: 236, color: '#b881b4', title: 'Quiet Carol', message: 'A song you can hum softly enough to hear the snow.' },
  { x: 326, y: 224, color: '#a36e56', title: 'Paper Star', message: 'Folded from a map that led two friends to the same door.' },
  { x: 363, y: 190, color: '#79aab9', title: 'A Winter Seat', message: 'Someone brushed the snow off this bench for you.' },
  { x: 461, y: 199, color: '#c07959', title: 'One More Cookie', message: 'The baker put it aside for the next person through the door.' },
  { x: 437, y: 236, color: '#7f9abb', title: 'Night of a Thousand Lights', message: 'Look up. The sky has been waiting for you.' },
] as const;

export const POSTCARDS = [
  'The snow remembers every footstep, right up until morning.',
  'In the dark between stations, every lit window looks like home.',
  'We passed a forest so still you could hear the stars falling.',
  'If a light is left on, there is always a reason to come back.',
];

export const PALETTE = [
  '#fff1cb', '#ffffff', '#a8c4e8', '#536caa',
  '#292640', '#70473e', '#e9a162', '#ffcf5f',
  '#ff865d', '#d93829', '#8e2849', '#ec9fc4',
  '#bca4f2', '#87dab3', '#3e9678', '#1c3d34',
] as const;

export type Ornament = { id: string; pixels: number[]; note: string };
export const EMPTY_SPRITE = () => Array<number>(256).fill(-1);

function sprite(rows: string[]) {
  const pixels = EMPTY_SPRITE();
  const top = Math.floor((16 - rows.length) / 2);
  const left = Math.floor((16 - rows[0].length) / 2);
  rows.forEach((row, y) => Array.from(row).forEach((value, x) => {
    if (value !== '.') pixels[(top + y) * 16 + left + x] = Number.parseInt(value, 16);
  }));
  return pixels;
}

export const PRESETS = [
  { name: 'Star', pixels: sprite(['....7....', '....0....', '...707...', '770000077', '.7000007.', '..70007..', '..77077..', '.77...77.']) },
  { name: 'Holly', pixels: sprite(['..e....d.', '.fedd.de.', 'ffeedeeff', '.ff99ee..', '..9a89...', '...aa....']) },
  { name: 'Snowflake', pixels: sprite(['.2..1..2.', '..2.1.2..', '.2.111.2.', '..11111..', '111121111', '..11111..', '.2.111.2.', '..2.1.2..', '.2..1..2.']) },
  { name: 'Bauble', pixels: sprite(['...77...', '...66...', '..9999..', '.889999.', '.8b999a.', '.9999aa.', '.999aaa.', '..aaaa..']) },
  { name: 'Candy Cane', pixels: sprite(['...1991', '..19911', '..99.11', '..11...', '..99...', '..11...', '..99...', '..11...']) },
];

const STARTER_WISHES = [
  'May the last train always wait for you.',
  'For old friends and new footsteps.',
  'Wishing you a very quiet morning.',
  'A little warmth for the longest night.',
  'Save something sweet for the ride home.',
];

export const STARTERS: Ornament[] = PRESETS.map((preset, index) => ({
  id: `station-${index}`, pixels: preset.pixels, note: STARTER_WISHES[index],
}));

const STARTER_SLOTS = [
  { x: 305, y: 120 }, { x: 295, y: 140 }, { x: 320, y: 155 },
  { x: 277, y: 178 }, { x: 329, y: 184 },
];
const WISH_SLOTS = [
  { x: 314, y: 137 }, { x: 301, y: 158 }, { x: 281, y: 158 },
  { x: 295, y: 180 }, { x: 312, y: 179 }, { x: 347, y: 189 },
  { x: 285, y: 197 }, { x: 304, y: 197 }, { x: 321, y: 201 },
];
export const WISHES_PER_PAGE = WISH_SLOTS.length;

export function treeOrnaments(ornaments: Ornament[], page: number) {
  return [
    ...STARTERS.map((ornament, index) => ({ ornament, ...STARTER_SLOTS[index] })),
    ...ornaments.slice(page * WISHES_PER_PAGE, (page + 1) * WISHES_PER_PAGE)
      .map((ornament, index) => ({ ornament, ...WISH_SLOTS[index] })),
  ];
}

const WISH_KEY = 'silent-pixel-express:wishes:v1';
const GIFT_KEY = 'silent-pixel-express:gifts:v1';

function readStorage(key: string): unknown[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export function readWishes() {
  return readStorage(WISH_KEY).filter((value): value is Ornament => {
    if (typeof value !== 'object' || value === null) return false;
    const { id, note, pixels } = value as Partial<Ornament>;
    return typeof id === 'string' && typeof note === 'string' && Array.isArray(pixels)
      && pixels.length === 256 && pixels.every((color) => Number.isInteger(color) && color >= -1 && color < PALETTE.length);
  });
}

export function readGifts() {
  return new Set(readStorage(GIFT_KEY).filter((value): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < GIFTS.length));
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const saveWishes = (wishes: Ornament[]) => save(WISH_KEY, wishes);
export const saveGifts = (gifts: Set<number>) => save(GIFT_KEY, Array.from(gifts));
export const ORIGIN: Point = { x: 351, y: 216 };
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

const OBSTACLES = [
  [11, 155, 66, 169], [106, 151, 196, 209], [263, 161, 348, 183],
  [279, 183, 333, 203], [376, 146, 453, 189], [350, 173, 376, 184],
  [187, 176, 195, 207], [466, 173, 474, 216], [14, 172, 20, 200],
];

export function canWalk({ x, y }: Point) {
  return x >= 9 && x <= 471 && y >= 164 && y <= 253
    && !OBSTACLES.some(([left, top, right, bottom]) => x >= left && x <= right && y >= top && y <= bottom);
}

function clearPath(from: Point, to: Point) {
  const steps = Math.ceil(distance(from, to) / 2);
  for (let step = 1; step <= steps; step++) {
    const ratio = step / steps;
    if (!canWalk({ x: from.x + (to.x - from.x) * ratio, y: from.y + (to.y - from.y) * ratio })) return false;
  }
  return true;
}

const GRID_SIZE = 4;
const COLUMNS = 116;
const ROWS = 23;
const GRID = Array.from({ length: COLUMNS * ROWS }, (_, index) => ({
  x: 9 + (index % COLUMNS) * GRID_SIZE,
  y: 165 + Math.floor(index / COLUMNS) * GRID_SIZE,
}));

export function findPath(from: Point, to: Point): Point[] {
  if (canWalk(to) && clearPath(from, to)) return [to];

  let start = -1;
  let nearest = Infinity;
  GRID.forEach((point, index) => {
    const gap = distance(from, point);
    if (gap < nearest && canWalk(point) && clearPath(from, point)) {
      start = index;
      nearest = gap;
    }
  });
  if (start < 0) return [];

  const previous = new Int16Array(GRID.length).fill(-1);
  const queue = [start];
  previous[start] = start;
  let closest = start;
  let closestGap = distance(GRID[start], to);
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const index = queue[cursor];
    const point = GRID[index];
    const gap = distance(point, to);
    if (gap < closestGap) {
      closest = index;
      closestGap = gap;
    }
    if (gap <= GRID_SIZE && canWalk(to) && clearPath(point, to)) {
      closest = index;
      break;
    }
    const column = index % COLUMNS;
    const neighbors = [index - COLUMNS, index + COLUMNS];
    if (column > 0) neighbors.push(index - 1);
    if (column < COLUMNS - 1) neighbors.push(index + 1);
    for (const neighbor of neighbors) {
      if (GRID[neighbor] && previous[neighbor] < 0 && canWalk(GRID[neighbor])) {
        previous[neighbor] = index;
        queue.push(neighbor);
      }
    }
  }

  const route = [GRID[closest]];
  while (closest !== start) {
    closest = previous[closest];
    route.push(GRID[closest]);
  }
  route.reverse();
  if (canWalk(to) && clearPath(route[route.length - 1], to)) route.push(to);

  const turns: Point[] = [];
  let anchor = from;
  for (let index = 0; index < route.length; index++) {
    let next = index;
    while (next + 1 < route.length && clearPath(anchor, route[next + 1])) next++;
    anchor = route[next];
    turns.push(anchor);
    index = next;
  }
  return turns;
}

export type Interaction = { kind: keyof typeof LANDMARKS } | { kind: 'gift'; index: number };

export function nearby(point: Point, gifts: Set<number>): Interaction | null {
  const gift = GIFTS.findIndex((location, index) => !gifts.has(index) && distance(location, point) <= 10);
  if (gift >= 0) return { kind: 'gift', index: gift };
  for (const kind of Object.keys(LANDMARKS) as (keyof typeof LANDMARKS)[]) {
    const place = LANDMARKS[kind];
    if (distance(place, point) <= place.radius) return { kind };
  }
  return null;
}
