import { createTown, giftSprite, glow, ornamentSprite, random, rect, star } from './art';
import { celebration, createRide, footprints, playerSprite, rideView, snowfall, steamHearts, twinkleSky, twinkleTree, vapor, type Footprint } from './animation';
import { Chiptune } from './music';
import { canWalk, distance, findPath, GIFTS, HEIGHT, LANDMARKS, nearby, ORIGIN, treeOrnaments, WIDTH,
  type Direction, type Interaction, type Ornament, type Point } from './world';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const foregroundSnow = Array.from({ length: 225 }, (_, index) => {
  const rng = random(8 + index * 1491);
  return { x: rng() * WIDTH, y: HEIGHT + rng() * 40, width: 1 + Math.floor(rng() * 10), tone: rng() > .5 ? '#9eb6d9' : '#7b91b6' };
});

export class TownGame {
  readonly sound = new Chiptune();
  readonly directions = new Map<string, Direction>();
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly meter: CanvasRenderingContext2D | null;
  private readonly town = createTown();
  private readonly resizeObserver: ResizeObserver;
  private readonly onNearby: (interaction: Interaction | null) => void;
  private readonly getPrompt: () => HTMLElement | null;
  private readonly player = { ...ORIGIN, direction: 'down' as Direction, stride: 0, moving: false };
  private readonly prints: Footprint[] = [];
  private ornaments: ReturnType<typeof treeOrnaments> = [];
  private gifts: Set<number>;
  private view = { x: 0, y: 0 };
  private route: Point[] = [];
  private destination: Point | null = null;
  private arrival: (() => void) | null = null;
  private hint: Interaction | null = null;
  private ride: ReturnType<typeof createRide> | null = null;
  private mode: 'town' | 'paused' | 'ride' = 'town';
  private time = 0;
  private lastFrame = 0;
  private rideStart = 0;
  private lastTransition = -100;
  private lastDrink = -100;
  private party = -100;
  private previousPrint = 0;
  private frame = 0;
  private reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    meter: CanvasRenderingContext2D | null,
    gifts: Set<number>,
    onNearby: (interaction: Interaction | null) => void,
    getPrompt: () => HTMLElement | null,
  ) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.meter = meter;
    this.gifts = gifts;
    this.onNearby = onNearby;
    this.getPrompt = getPrompt;
    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(canvas);
    this.resize();
    this.paint(0);
    this.frame = requestAnimationFrame(this.tick);
  }

  private resize = () => {
    const { width, height } = this.canvas.getBoundingClientRect();
    if (!width || !height) return;
    const baseHeight = width / height < 1.32 ? 348 : HEIGHT;
    const scale = Math.max(width / WIDTH, height / baseHeight);
    this.canvas.width = Math.max(1, Math.round(width / scale));
    this.canvas.height = Math.max(1, Math.round(height / scale));
    this.ctx.imageSmoothingEnabled = false;
    this.view.x = this.cameraTarget();
    this.view.y = Math.round((HEIGHT - this.canvas.height) * .68);
  };

  private cameraTarget() {
    return clamp(this.player.x - this.canvas.width / 2, 0, WIDTH - this.canvas.width);
  }

  toWorld(clientX: number, clientY: number) {
    const bounds = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - bounds.left) * this.canvas.width / bounds.width + Math.round(this.view.x),
      y: (clientY - bounds.top) * this.canvas.height / bounds.height + this.view.y,
    };
  }

  ornamentAt(point: Point) {
    return this.ornaments.find(({ x, y, ornament }) => {
      const localX = Math.floor(point.x - x + 8);
      const localY = Math.floor(point.y - y + 8);
      if (localX < 0 || localX >= 16 || localY < 0 || localY >= 16) return false;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const px = localX + dx;
          const py = localY + dy;
          if (px >= 0 && px < 16 && py >= 0 && py < 16 && ornament.pixels[py * 16 + px] >= 0) return true;
        }
      }
      return false;
    })?.ornament;
  }

  moveTo(destination: Point, arrival: (() => void) | null = null) {
    if (this.mode !== 'town') return;
    this.route = findPath(this.player, destination);
    this.destination = this.route[this.route.length - 1] ?? null;
    this.arrival = this.route.length ? arrival : null;
  }

  private stopWalking() {
    this.route = [];
    this.destination = null;
    this.arrival = null;
    this.player.moving = false;
  }

  setMode(mode: typeof this.mode) {
    if (mode === this.mode) return;
    if (mode === 'ride') {
      this.ride ??= createRide();
      this.rideStart = this.time;
    }
    if (mode === 'ride' || this.mode === 'ride') this.lastTransition = this.time;
    this.mode = mode;
    this.directions.clear();
    this.stopWalking();
  }

  interaction() {
    return nearby(this.player, this.gifts);
  }

  setWishes(wishes: Ornament[], page: number) {
    this.ornaments = treeOrnaments(wishes, page);
  }

  setGifts(gifts: Set<number>) {
    this.gifts = gifts;
  }

  drink() {
    this.lastDrink = this.time;
  }

  celebrate() {
    this.party = this.time;
  }

  private move(dt: number) {
    let dx = 0;
    let dy = 0;
    const active = new Set(this.directions.values());
    if (active.size) {
      this.stopWalking();
      dx = Number(active.has('right')) - Number(active.has('left'));
      dy = Number(active.has('down')) - Number(active.has('up'));
    } else {
      const next = this.route[0];
      if (next) {
        dx = next.x - this.player.x;
        dy = next.y - this.player.y;
        if (Math.hypot(dx, dy) <= 1.25) {
          this.player.x = next.x;
          this.player.y = next.y;
          this.route.shift();
          if (!this.route.length) {
            const arrive = this.arrival;
            this.stopWalking();
            arrive?.();
          }
          return;
        }
      }
    }
    const magnitude = Math.hypot(dx, dy);
    this.player.moving = false;
    if (!magnitude) return;
    const length = Math.min(54 * dt, active.size ? Infinity : magnitude);
    const vx = (dx / magnitude) * length;
    const vy = (dy / magnitude) * length;
    let moved = 0;
    const next = { x: this.player.x + vx, y: this.player.y + vy };
    if (!active.size && canWalk(next)) {
      this.player.x = next.x;
      this.player.y = next.y;
      moved = length;
    } else {
      if (vx && canWalk({ x: next.x, y: this.player.y })) {
        this.player.x = next.x;
        moved += Math.abs(vx);
      }
      if (vy && canWalk({ x: this.player.x, y: next.y })) {
        this.player.y = next.y;
        moved += Math.abs(vy);
      }
    }
    this.player.direction = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    this.player.moving = moved > .01;
    this.player.stride += moved;
    if (this.player.stride - this.previousPrint > 5.7) {
      const side = Math.floor(this.player.stride / 6) % 2 ? -2 : 2;
      this.prints.push({ x: this.player.x + side, y: this.player.y + 1, age: 0 });
      this.previousPrint = this.player.stride;
    }
  }

  private updatePrompt() {
    const next = this.interaction();
    if (next?.kind !== this.hint?.kind || (next?.kind === 'gift' && (this.hint?.kind !== 'gift' || next.index !== this.hint.index))) {
      this.hint = next;
      this.onNearby(next);
    }
    const element = this.getPrompt();
    if (!element || !next) return;
    const points = { tree: { x: 304, y: 88 }, tram: { x: 124, y: 100 }, cocoa: { x: 425, y: 109 } };
    const anchor = next.kind === 'gift' ? { x: GIFTS[next.index].x, y: GIFTS[next.index].y - 10 } : points[next.kind];
    const margin = (element.offsetWidth / 2 + 8) * this.canvas.width / this.canvas.clientWidth;
    const clampedX = clamp(anchor.x - Math.round(this.view.x), margin, this.canvas.width - margin);
    const left = `${(100 * clampedX) / this.canvas.width}%`;
    const top = `${100 * (anchor.y - this.view.y) / this.canvas.height}%`;
    if (element.style.left !== left) element.style.left = left;
    if (element.style.top !== top) element.style.top = top;
  }

  private paint = (dt: number) => {
    const ctx = this.ctx;
    const time = this.time;
    const artTime = this.reduceMotion ? time * .47 : time;
    if (this.mode === 'ride' && this.ride) {
      rideView(ctx, this.ride, this.reduceMotion ? (time - this.rideStart) * .38 : time - this.rideStart, this.canvas.width, this.canvas.height);
    } else {
      this.view.x += (this.cameraTarget() - this.view.x) * Math.min(1, dt * 10);
      ctx.save();
      ctx.translate(-Math.round(this.view.x), -this.view.y);
      rect(ctx, '#13172b', 0, -80, WIDTH, 80);
      rect(ctx, '#a4bbdb', 0, HEIGHT, WIDTH, 75);
      if (this.view.y + this.canvas.height > HEIGHT) {
        for (const { x, y, width, tone } of foregroundSnow) rect(ctx, tone, x, y, width, 1);
      }
      ctx.drawImage(this.town.backdrop, 0, 0);
      twinkleSky(ctx, artTime);
      if (this.gifts.size === GIFTS.length) celebration(ctx, artTime, this.reduceMotion ? 100 : time - this.party);
      ctx.drawImage(this.town.scenery, 0, 0);
      snowfall(ctx, artTime, false);
      twinkleTree(ctx, artTime);
      vapor(ctx, 128, 104, artTime, true);
      vapor(ctx, 454, 60, artTime + .45, true);
      [412, 428, 443].forEach((x, i) => vapor(ctx, x, 161, artTime + i * .35, false));
      for (const { ornament, x, y } of this.ornaments) {
        if (Math.sin(artTime * 2.2 + x) > .3) glow(ctx, x, y, 9, '255,202,111');
        ornamentSprite(ctx, ornament.pixels, x - 8, y - 8);
      }
      GIFTS.forEach((gift, i) => {
        if (!this.gifts.has(i)) giftSprite(ctx, gift, gift.color, artTime, i);
      });
      footprints(ctx, this.prints);
      if (this.destination && distance(this.player, this.destination) > 4) {
        const { x, y } = this.destination;
        ctx.globalAlpha = .65;
        star(ctx, x, y, 2, '#fff0bd');
        ctx.globalAlpha = 1;
      }
      playerSprite(ctx, this.player, artTime);
      steamHearts(ctx, this.player, artTime, time - this.lastDrink);
      snowfall(ctx, artTime, true);
      ctx.restore();
      this.updatePrompt();
    }
    const elapsed = time - this.lastTransition;
    if (elapsed < .5 && !this.reduceMotion) rect(ctx, `rgba(18,19,32,${1 - elapsed * 2})`, 0, 0, this.canvas.width, this.canvas.height);
    if (this.meter) this.sound.drawMeter(this.meter);
  };

  private tick = (timestamp: number) => {
    const dt = this.lastFrame ? Math.min((timestamp - this.lastFrame) / 1000, .04) : 0;
    this.lastFrame = timestamp;
    this.time += dt;
    if (this.mode === 'town') this.move(dt);
    this.prints.forEach((print) => { print.age += dt; });
    while (this.prints.length && this.prints[0].age >= 4) this.prints.shift();
    this.paint(dt);
    this.frame = requestAnimationFrame(this.tick);
  };

  dispose() {
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.sound.dispose();
  }
}

export function clickedLandmark(point: Point): keyof typeof LANDMARKS | null {
  const { x, y } = point;
  if (x >= 260 && x <= 347 && y >= 99 && y <= 203) return 'tree';
  if (x >= 94 && x <= 195 && y >= 114 && y <= 209) return 'tram';
  if (x >= 359 && x <= 468 && y >= 65 && y <= 190) return 'cocoa';
  return null;
}
