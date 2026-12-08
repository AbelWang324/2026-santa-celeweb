import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { chapters, landmarks } from './chapters';
import { clamp, mix } from './cloud';
import type { Cloud } from './cloud';
import { GaussianLayer } from './gaussians';
import { skyFragment, skyVertex } from './shaders';

interface Flight {
  start: number;
  from: THREE.Vector3;
  bendOut: THREE.Vector3;
  bendIn: THREE.Vector3;
  to: THREE.Vector3;
  targetFrom: THREE.Vector3;
  targetTo: THREE.Vector3;
}

function cubicBezier(out: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, t: number) {
  const s = 1 - t;
  return out.copy(a).multiplyScalar(s * s * s).addScaledVector(b, 3 * s * s * t)
    .addScaledVector(c, 3 * s * t * t).addScaledVector(d, t * t * t);
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const baseFov = (aspect: number) => THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(19)) * Math.max(1, 1.03 / aspect)));

export class Stage {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(38, 1, 0.05, 170);
  private readonly controls: OrbitControls;
  private readonly sky: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly resizeObserver: ResizeObserver;
  private readonly motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly size = new THREE.Vector2();
  private readonly sight = new THREE.Vector3();
  private readonly projected = new THREE.Vector3();
  private readonly started = performance.now() / 1000;
  private readonly dprCap: number;
  private layer: GaussianLayer | null = null;
  private cloud: Cloud | null = null;
  private flight: Flight | null = null;
  private frame = 0;
  private last = 0;
  private loaded = 0;
  private scanStart = -10;
  private film = 0;
  private scale = 0;
  private storm = 0;
  private exposure = 1;
  private cost = 0.016;
  private adaptiveAt = 0;
  private dragging = false;
  private imported = false;
  private contextUnavailable = false;
  negative = false;
  cloudy = 0;
  storming = false;
  grain = true;

  constructor(private readonly host: HTMLElement, private readonly pins: (index: number, x: number, y: number, visible: boolean) => void,
    private readonly onError: (message: string) => void, mobile: boolean) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!context) throw new Error('WebGL2 is required to develop this print.');
    this.renderer = new THREE.WebGLRenderer({ canvas, context });
    this.dprCap = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.65);
    this.renderer.setPixelRatio(this.dprCap);
    canvas.setAttribute('aria-label', 'Interactive monochrome Gaussian splat scene');
    canvas.addEventListener('webglcontextlost', this.contextLost);
    canvas.addEventListener('webglcontextrestored', this.contextRestored);
    host.appendChild(canvas);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.078;
    this.controls.enablePan = true;
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 44;
    this.controls.minPolarAngle = 0.21;
    this.controls.maxPolarAngle = Math.PI - 0.21;
    this.controls.rotateSpeed = 0.57;
    this.controls.autoRotateSpeed = 0.16;
    this.controls.addEventListener('start', this.beginOrbit);
    this.controls.addEventListener('end', this.endOrbit);
    const overview = chapters[0];
    this.camera.position.set(...overview.eye);
    this.controls.target.set(...overview.look);
    this.controls.update();

    this.sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: skyVertex,
      fragmentShader: skyFragment,
      depthWrite: false,
      depthTest: false,
      uniforms: { uFilm: { value: 0 }, uFrameAspect: { value: 1 } },
    }));
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -10;
    this.scene.add(this.sky);
    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(host);
    this.resize();
    this.frame = requestAnimationFrame(this.draw);
  }

  get ready() { return Boolean(this.layer?.mesh.visible) && !this.contextUnavailable; }

  setCloud(cloud: Cloud, imported: boolean) {
    this.layer?.dispose();
    this.cloud = cloud;
    this.imported = imported;
    this.loaded = performance.now() / 1000;
    this.scanStart = -10;
    this.layer = new GaussianLayer(cloud, () => this.onError('The depth-sort worker could not start.'));
    this.scene.add(this.layer.mesh);
    this.layer.setViewport(this.size);
    if (imported) this.fly(0);
  }

  fly(index: number) {
    const shot = this.imported ? { eye: [7.4, 4.8, 15.0] as const, look: [0, 0, 0] as const } : chapters[index];
    const to = new THREE.Vector3(...shot.eye);
    const targetTo = new THREE.Vector3(...shot.look);
    if (this.motion.matches) {
      this.camera.position.copy(to);
      this.controls.target.copy(targetTo);
      this.controls.update();
      this.flight = null;
      return;
    }
    const from = this.camera.position.clone();
    const distance = from.distanceTo(to);
    const rise = Math.min(2.3, distance * 0.18);
    const bendOut = from.clone().lerp(to, 0.18).add(new THREE.Vector3(0, rise, Math.min(3.3, distance * 0.23)));
    const bendIn = to.clone().lerp(from, 0.15).add(new THREE.Vector3(0, -rise * 0.34, Math.min(2.1, distance * 0.16)));
    this.flight = { start: performance.now() / 1000, from, bendOut, bendIn, to, targetFrom: this.controls.target.clone(), targetTo };
  }

  pulse() {
    if (this.cloud) this.scanStart = performance.now() / 1000;
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.layer?.dispose();
    this.sky.geometry.dispose();
    this.sky.material.dispose();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.contextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.contextRestored);
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  capture(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, negative: boolean) {
    const layer = this.layer;
    if (!this.ready || !layer) throw new Error('Wait for the splats to develop before exporting.');
    const dpr = this.renderer.getPixelRatio();
    const fov = this.camera.fov;
    const skyFilm = this.sky.material.uniforms.uFilm;
    const subjectFilm = layer.mesh.material.uniforms.uFilm;
    try {
      skyFilm.value = subjectFilm.value = Number(negative);
      this.renderer.setPixelRatio(1);
      this.setSize(width, height);
      this.camera.fov = Math.max(this.camera.fov, fov * 0.85);
      this.camera.updateProjectionMatrix();
      this.renderer.render(this.scene, this.camera);
      ctx.drawImage(this.renderer.domElement, x, y, width, height);
    } finally {
      skyFilm.value = subjectFilm.value = this.film;
      this.renderer.setPixelRatio(dpr);
      this.resize();
      this.renderer.render(this.scene, this.camera);
    }
  }

  private beginOrbit = () => {
    this.dragging = true;
    this.flight = null;
  };

  private endOrbit = () => { this.dragging = false; };

  private contextLost = () => {
    this.contextUnavailable = true;
    this.onError('The graphics context was interrupted.');
  };

  private contextRestored = () => { this.contextUnavailable = false; };

  private setSize(width: number, height: number) {
    this.renderer.setSize(width, height, false);
    this.renderer.getDrawingBufferSize(this.size);
    this.camera.aspect = width / height;
    this.camera.fov = baseFov(this.camera.aspect);
    this.camera.updateProjectionMatrix();
    this.sky.material.uniforms.uFrameAspect.value = this.camera.aspect;
    this.layer?.setViewport(this.size);
  }

  private resize = () => this.setSize(Math.max(1, this.host.clientWidth), Math.max(1, this.host.clientHeight));

  private draw = (ms: number) => {
    this.frame = requestAnimationFrame(this.draw);
    if (this.contextUnavailable) return;
    const now = ms / 1000;
    const dt = this.last ? clamp(now - this.last, 0, 0.06) : 0.016;
    this.last = now;
    const elapsed = now - this.started;
    const reduced = this.motion.matches;
    if (this.flight) {
      const { start, from, bendOut, bendIn, to, targetFrom, targetTo } = this.flight;
      const progress = reduced ? 1 : clamp((now - start) / 1.72);
      const eased = smooth(progress);
      cubicBezier(this.camera.position, from, bendOut, bendIn, to, eased);
      this.controls.target.lerpVectors(targetFrom, targetTo, eased);
      this.camera.lookAt(this.controls.target);
      if (progress === 1) this.flight = null;
    } else {
      this.controls.autoRotate = !reduced && !this.dragging && !this.storming && !this.imported;
      this.controls.update(dt);
    }
    this.camera.updateMatrixWorld();
    this.film = mix(this.film, Number(this.negative), reduced ? 1 : 1 - Math.exp(-dt * 7));
    this.scale = mix(this.scale, this.cloudy, 1 - Math.exp(-dt * 12));
    this.storm = mix(this.storm, Number(this.storming), 1 - Math.exp(-dt * (this.storming ? 3.7 : 6.4)));
    if (this.storm < 0.0002) this.storm = 0;
    this.exposure = mix(this.exposure, this.grain ? 0.92 : 1.03, 1 - Math.exp(-dt * 8));
    this.sky.material.uniforms.uFilm.value = this.film;
    const scan = clamp((now - this.scanStart) / 2.18);
    const scanY = mix(this.cloud?.yRange[0] ?? -4.5, this.cloud?.yRange[1] ?? 5.5, scan);
    const scanStrength = smooth(clamp(scan * 12)) * smooth(clamp((1 - scan) * 9));
    const intro = reduced ? 1 : 1 - Math.pow(1 - clamp((now - this.loaded) / 1.6), 3);
    this.camera.getWorldDirection(this.sight);
    this.layer?.update({ direction: this.sight.toArray(), time: reduced ? 0 : elapsed, storm: this.storm,
      intro, cloud: this.scale, scan: scanY, film: this.film, scanStrength, exposure: this.exposure }, now);
    this.renderer.render(this.scene, this.camera);
    for (const [index, landmark] of landmarks.entries()) {
      this.projected.set(...landmark.point).project(this.camera);
      const { x, y, z } = this.projected;
      this.pins(index, (x * 0.5 + 0.5) * 100, (0.5 - y * 0.5) * 100,
        Boolean(this.layer?.mesh.visible) && !this.imported && intro > 0.93 && this.storm < 0.34 && Math.abs(x) < 0.88 && Math.abs(y) < 0.85 && z > -1 && z < 1);
    }
    if (this.layer?.mesh.visible && !document.hidden) this.adapt(dt, elapsed);
  };

  private adapt(dt: number, elapsed: number) {
    this.cost = mix(this.cost, dt, 0.038);
    if (elapsed - this.adaptiveAt < 2.5) return;
    const dpr = this.renderer.getPixelRatio();
    const next = this.cost > 0.031 ? Math.max(0.72, dpr * 0.86) : this.cost < 0.019 ? Math.min(this.dprCap, dpr * 1.11) : dpr;
    this.adaptiveAt = elapsed;
    if (Math.abs(next - dpr) < 0.04) return;
    this.renderer.setPixelRatio(next);
    this.resize();
  }
}
