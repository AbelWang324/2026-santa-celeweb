import * as THREE from 'three';
import type { Cloud } from './cloud';
import { splatFragment, splatVertex } from './shaders';
import type { SortFrame, SortRequest } from './sort.worker';

interface Frame extends SortFrame {
  film: number;
  scanStrength: number;
  exposure: number;
}

export class GaussianLayer {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  private readonly worker: Worker;
  private readonly textures: THREE.DataTexture[];
  private readonly index: THREE.InstancedBufferAttribute;
  private reusableOrder: ArrayBuffer | null = null;
  private previous: SortFrame | null = null;
  private lastSort = -1;
  private pending = false;

  constructor(cloud: Cloud, onError: () => void) {
    const width = Math.min(1024, cloud.count);
    const height = Math.ceil(cloud.count / width);
    this.textures = [cloud.position, cloud.shape, cloud.rotation, cloud.tone].map(data => {
      const pixels = new Float32Array(width * height * 4);
      pixels.set(data);
      const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat, THREE.FloatType);
      texture.needsUpdate = true;
      return texture;
    });
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    geometry.instanceCount = cloud.count;
    this.index = new THREE.InstancedBufferAttribute(new Float32Array(cloud.count), 1).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('aSplat', this.index);
    const material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: splatVertex,
      fragmentShader: splatFragment,
      transparent: true,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendEquationAlpha: THREE.AddEquation,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
      uniforms: {
        uPoints: { value: this.textures[0] },
        uShapes: { value: this.textures[1] },
        uRotations: { value: this.textures[2] },
        uTones: { value: this.textures[3] },
        uTextureWidth: { value: width },
        uViewport: { value: new THREE.Vector2() },
        uCenter: { value: new THREE.Vector3(...cloud.center) },
        uTime: { value: 0 },
        uCloud: { value: 0 },
        uStorm: { value: 0 },
        uIntro: { value: 0 },
        uScanY: { value: 0 },
        uScanStrength: { value: 0 },
        uFilm: { value: 0 },
        uExposure: { value: 1 },
      },
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.worker = new Worker(new URL('./sort.worker.ts', import.meta.url), { type: 'module' });
    this.worker.onerror = onError;
    this.worker.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => {
      this.index.array.set(new Float32Array(data));
      this.index.needsUpdate = true;
      this.pending = false;
      this.reusableOrder = data;
      this.mesh.visible = true;
    };
    const points = cloud.position.slice();
    const phases = Float32Array.from({ length: cloud.count }, (_, i) => cloud.shape[i * 4 + 3]);
    const request: SortRequest = { type: 'scene', points, phases, center: cloud.center };
    this.worker.postMessage(request, [points.buffer, phases.buffer]);
  }

  setViewport(viewport: THREE.Vector2) {
    this.mesh.material.uniforms.uViewport.value.copy(viewport);
  }

  update(frame: Frame, now: number) {
    const uniforms = this.mesh.material.uniforms;
    uniforms.uTime.value = frame.time;
    uniforms.uCloud.value = frame.cloud;
    uniforms.uStorm.value = frame.storm;
    uniforms.uIntro.value = frame.intro;
    uniforms.uScanY.value = frame.scan;
    uniforms.uScanStrength.value = frame.scanStrength;
    uniforms.uFilm.value = frame.film;
    uniforms.uExposure.value = frame.exposure;

    const last = this.previous;
    if (this.pending || now - this.lastSort < 0.05) return;
    if (last && now - this.lastSort < 0.35 && frame.storm < 0.025 && frame.scanStrength < 0.002
      && Math.abs(last.intro - frame.intro) < 0.025 && Math.abs(last.cloud - frame.cloud) < 0.018
      && frame.direction.every((value, i) => Math.abs(value - last.direction[i]) < 0.0025)) return;
    this.previous = frame;
    this.lastSort = now;
    this.pending = true;
    const reuse = this.reusableOrder;
    const request: SortRequest = { type: 'sort', frame, reuse };
    this.worker.postMessage(request, reuse ? [reuse] : []);
    this.reusableOrder = null;
  }

  dispose() {
    this.worker.terminate();
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.textures.forEach(texture => texture.dispose());
  }
}
