import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { generateCabin, generateWishes, wishPosition } from './cabin';
import type { Wish } from './cabin';
import { views } from './chapters';
import type { Chapter } from './chapters';
import { sampleCloud } from './cloud';
import type { SplatCloud, Vec3 } from './cloud';
import { GaussianLayer } from './gaussian';

const cabinCenter: Vec3 = [-0.12, 2.17, -0.08];
const scanCenter: Vec3 = [0, 0, 0];
const scanView = { eye: [7.6, 3.0, 11.6] as Vec3, target: scanCenter };
let cabinSource: SplatCloud | undefined;

interface BezierCurve3 {
  v0: THREE.Vector3;
  v1: THREE.Vector3;
  v2: THREE.Vector3;
  v3: THREE.Vector3;
}

function evalCubicBezier3(curve: BezierCurve3, t: number, out: THREE.Vector3) {
  const u = 1 - t;
  const b0 = u * u * u;
  const b1 = 3 * u * u * t;
  const b2 = 3 * u * t * t;
  const b3 = t * t * t;
  out.set(
    b0 * curve.v0.x + b1 * curve.v1.x + b2 * curve.v2.x + b3 * curve.v3.x,
    b0 * curve.v0.y + b1 * curve.v1.y + b2 * curve.v2.y + b3 * curve.v3.y,
    b0 * curve.v0.z + b1 * curve.v1.z + b2 * curve.v2.z + b3 * curve.v3.z,
  );
}

interface Flight {
  camera: BezierCurve3;
  target: BezierCurve3;
  start: number;
  duration: number;
}

interface StageCallbacks {
  frame: (stage: Stage) => void;
  lost: (lost: boolean) => void;
}

export class Stage {
  readonly limit: number;
  readonly camera = new THREE.PerspectiveCamera(36, 1, 0.05, 150);
  readonly canvas: HTMLCanvasElement;
  readonly controls: OrbitControls;
  count = 0;
  width = 1;
  height = 1;
  isCabin = true;
  time = 0;
  amount = 0.08;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly resolution = new THREE.Vector2();
  private readonly projected = new THREE.Vector3();
  private readonly facing = new THREE.Vector3();
  private readonly observer: ResizeObserver;
  private readonly motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly maxDpr: number;
  private dpr: number;
  private readonly start = performance.now();
  private mounted = true;
  private contextLost = false;
  private layer?: GaussianLayer;
  private wishLayer?: GaussianLayer;
  private cabin?: SplatCloud;
  private wishes: Wish[] = [];
  private frameId = 0;
  private loaded = 0;
  private lastFrame = 0;
  private interaction = 0;
  private averagedFrame = 1 / 60;
  private lastResolutionCheck = 0;
  private flight?: Flight;
  private dragging = false;
  private displayedAmount = this.amount;
  private introStarted = false;

  get ready() {
    return this.layer?.mesh.visible ?? false;
  }

  get anchorsVisible() {
    return this.introStarted && (this.motion.matches || this.time - this.loaded > 1.15) && this.displayedAmount < 0.53;
  }

  constructor(private readonly host: HTMLDivElement, private readonly callbacks: StageCallbacks) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!context) throw new Error('WebGL 2 is unavailable.');
    this.renderer = new THREE.WebGLRenderer({ canvas, context });
    this.renderer.setClearColor(0x080a0f);
    this.canvas = canvas;
    this.canvas.setAttribute('aria-hidden', 'true');
    this.canvas.addEventListener('webglcontextlost', this.onLost);
    this.canvas.addEventListener('webglcontextrestored', this.onRestored);
    host.appendChild(this.canvas);
    const compact = window.matchMedia('(pointer: coarse), (max-width: 700px)').matches;
    this.limit = compact ? 84_000 : 132_000;
    this.maxDpr = Math.min(window.devicePixelRatio || 1, compact ? 1.05 : 1.4);
    this.dpr = this.maxDpr;

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.rotateSpeed = 0.54;
    this.controls.zoomSpeed = 0.76;
    this.controls.panSpeed = 0.66;
    this.controls.minDistance = 1.35;
    this.controls.maxDistance = 28;
    this.controls.minPolarAngle = 0.12;
    this.controls.maxPolarAngle = Math.PI * 0.89;
    this.controls.addEventListener('start', this.onStart);
    this.controls.addEventListener('end', this.onEnd);
    this.camera.position.set(...views.overview.eye);
    this.controls.target.set(...views.overview.target);
    this.controls.update();

    this.observer = new ResizeObserver(this.resize);
    this.observer.observe(host);
    this.resize();
    this.frameId = requestAnimationFrame(this.frame);
  }

  showCabin(animate = false) {
    cabinSource ??= generateCabin();
    this.cabin ??= sampleCloud(cabinSource, this.limit);
    this.replace(this.cabin, true, animate);
  }

  showScan(cloud: SplatCloud) {
    this.replace(cloud, false, true);
  }

  private replace(cloud: SplatCloud, cabin: boolean, animate: boolean) {
    const replacement = new GaussianLayer(cloud, cabin ? cabinCenter : scanCenter, cabin);
    this.layer?.dispose();
    this.layer = replacement;
    this.scene.add(this.layer.mesh);
    this.isCabin = cabin;
    this.count = cloud.count;
    this.loaded = animate ? this.time : -3;
    this.introStarted = !animate;
    this.amount = this.displayedAmount = 0.08;
    this.rebuildWishLayer();
    this.fly('overview', this.time < 0.25);
  }

  fly(chapter: Chapter, immediate = false) {
    const { eye, target } = this.isCabin ? views[chapter] : scanView;
    this.move(eye, target, immediate);
  }

  focusWish(wish: Wish) {
    const [x, y, z] = wish.position;
    this.move([x + 3.4, y + 0.65, z + 4.65], wish.position);
  }

  private move(eye: Vec3, target: Vec3, immediate = false) {
    const destination = new THREE.Vector3(...eye);
    const aim = new THREE.Vector3(...target);
    this.interaction = this.time;
    this.controls.autoRotate = false;
    const damping = this.controls.enableDamping;
    this.controls.enableDamping = false;
    this.controls.update();
    this.controls.enableDamping = damping;
    if (immediate || this.motion.matches) {
      this.flight = undefined;
      this.camera.position.copy(destination);
      this.controls.target.copy(aim);
      this.controls.update();
      return;
    }

    const origin = this.camera.position.clone();
    const startTarget = this.controls.target.clone();
    const distance = origin.distanceTo(destination);
    const lift = Math.min(1.05, distance * 0.12);
    const up = new THREE.Vector3(0, lift, 0);
    this.flight = {
      camera: {
        v0: origin,
        v1: origin.clone().lerp(destination, 0.33).add(up),
        v2: origin.clone().lerp(destination, 0.67).add(up),
        v3: destination,
      },
      target: {
        v0: startTarget,
        v1: startTarget.clone().lerp(aim, 0.25),
        v2: startTarget.clone().lerp(aim, 0.75),
        v3: aim,
      },
      start: this.time,
      duration: Math.min(1.75, 0.95 + distance * 0.065),
    };
  }

  plantWish(message: string) {
    const wish = { message, position: wishPosition(this.wishes.length), birth: this.time };
    this.wishes.push(wish);
    this.rebuildWishLayer();
    return wish;
  }

  private rebuildWishLayer() {
    this.wishLayer?.dispose();
    this.wishLayer = undefined;
    if (this.isCabin && this.wishes.length) {
      this.wishLayer = new GaussianLayer(generateWishes(this.wishes), cabinCenter, true);
      this.wishLayer.mesh.renderOrder = 1;
      this.scene.add(this.wishLayer.mesh);
    }
  }

  project(point: Vec3, facing?: Vec3) {
    this.projected.fromArray(point);
    if (facing && this.facing.fromArray(facing).dot(this.projected.subVectors(this.camera.position, this.projected)) <= 0) {
      return null;
    }
    this.projected.fromArray(point).project(this.camera);
    const { x, y, z } = this.projected;
    if (z < -1 || z > 1 || Math.abs(x) > 1 || Math.abs(y) > 1) return null;
    return { x: (x * 0.5 + 0.5) * this.width, y: (0.5 - y * 0.5) * this.height };
  }

  projectWish(wish: Wish) {
    const age = Math.max(0, this.time - wish.birth);
    if (age < 0.42 && !this.motion.matches) return null;
    const [x, y, z] = wish.position;
    const rise = this.motion.matches ? 0 : -0.95 * Math.exp(-age * 2.7) + Math.sin(this.time * 1.15 + wish.birth) * 0.045;
    return this.project([x, y + rise, z]);
  }

  postcard() {
    if (this.contextLost || !this.layer?.mesh.visible) return null;
    this.renderer.render(this.scene, this.camera);
    const card = document.createElement('canvas');
    card.width = this.canvas.width;
    card.height = this.canvas.height;
    const ink = card.getContext('2d');
    if (!ink) return null;
    ink.drawImage(this.canvas, 0, 0);
    const { width, height } = card;
    const size = Math.min(width, height);
    const inset = Math.round(size * 0.047);
    const shade = ink.createLinearGradient(0, height, 0, height - size * 0.26);
    shade.addColorStop(0, '#080a0f');
    shade.addColorStop(1, '#080a0f00');
    ink.fillStyle = shade;
    ink.fillRect(0, height - size * 0.26, width, size * 0.26);
    ink.strokeStyle = '#d7bd9955';
    ink.lineWidth = Math.max(1, size * 0.001);
    ink.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
    ink.fillStyle = '#f6e8d0';
    ink.textBaseline = 'bottom';
    ink.font = `400 ${Math.round(size * 0.058)}px Georgia, serif`;
    ink.fillText('SPLAT NOËL', inset * 1.6, height - inset * 1.88);
    ink.fillStyle = '#c9b698';
    ink.font = `${Math.round(size * 0.016)}px monospace`;
    ink.fillText(this.isCabin ? 'A WINTER NIGHT, HELD IN LIGHT' : 'A GAUSSIAN STUDY IN LIGHT', inset * 1.64, height - inset * 1.36);
    return card;
  }

  private readonly onLost = (event: Event) => {
    event.preventDefault();
    this.contextLost = true;
    this.callbacks.lost(true);
  };

  private readonly onRestored = () => {
    this.contextLost = false;
    this.callbacks.lost(false);
  };

  private readonly onStart = () => {
    this.flight = undefined;
    this.dragging = true;
    this.interaction = this.time;
    this.controls.autoRotate = false;
  };

  private readonly onEnd = () => {
    this.dragging = false;
    this.interaction = this.time;
  };

  private readonly resize = () => {
    this.width = Math.max(1, this.host.clientWidth);
    this.height = Math.max(1, this.host.clientHeight);
    const aspect = this.width / this.height;
    this.camera.aspect = aspect;
    this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(18)) * Math.max(1, 1.19 / aspect)));
    this.camera.updateProjectionMatrix();
    const pixelCap = Math.sqrt(2_900_000 / (this.width * this.height));
    this.renderer.setPixelRatio(Math.min(this.dpr, pixelCap));
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.getDrawingBufferSize(this.resolution);
  };

  private readonly frame = (now: number) => {
    if (!this.mounted) return;
    this.frameId = requestAnimationFrame(this.frame);
    this.time = (now - this.start) / 1000;
    const delta = Math.min(0.1, this.time - this.lastFrame);
    this.lastFrame = this.time;
    if (this.contextLost) return;

    const reduced = this.motion.matches;
    const flight = this.flight;
    if (flight) {
      const progress = Math.min(1, (this.time - flight.start) / flight.duration);
      const ease = progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
      evalCubicBezier3(flight.camera, ease, this.camera.position);
      evalCubicBezier3(flight.target, ease, this.controls.target);
      if (progress === 1) {
        this.flight = undefined;
        this.interaction = this.time;
      }
    }
    this.controls.autoRotate = !reduced && this.isCabin && !this.flight && !this.dragging && this.time - this.interaction > 5.5;
    this.controls.autoRotateSpeed = 0.09;
    this.controls.update(delta);
    this.camera.updateMatrixWorld();

    if (!this.introStarted && this.layer?.mesh.visible) {
      this.loaded = this.time;
      this.introStarted = true;
    }
    const progress = reduced ? 1 : Math.max(0, Math.min(1, (this.time - this.loaded) / 1.8));
    const intro = 1 - (1 - progress) ** 3.1;
    this.displayedAmount += (this.amount - this.displayedAmount) * (reduced ? 1 : 1 - Math.exp(-10 * delta));
    this.layer?.update(this.camera, this.resolution, this.time, this.displayedAmount, intro, reduced);
    this.wishLayer?.update(this.camera, this.resolution, this.time, this.displayedAmount, intro, reduced);
    this.renderer.render(this.scene, this.camera);
    this.callbacks.frame(this);

    if (this.layer?.mesh.visible && progress > 0.98 && delta > 0) {
      this.averagedFrame += (delta - this.averagedFrame) * 0.045;
      if (this.time - this.lastResolutionCheck > 2.25) {
        this.lastResolutionCheck = this.time;
        if (this.averagedFrame > 0.024 && this.dpr > 0.66) {
          this.dpr = Math.max(0.66, this.dpr * 0.84);
          this.resize();
        }
      }
    }
  };

  dispose() {
    this.mounted = false;
    cancelAnimationFrame(this.frameId);
    this.observer.disconnect();
    this.controls.dispose();
    this.layer?.dispose();
    this.wishLayer?.dispose();
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored);
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }
}
