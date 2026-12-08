import * as THREE from 'three';
import type { SplatCloud, Vec3 } from './cloud';

const vertexShader = /* glsl */ `
  uniform sampler2D uPosition;
  uniform sampler2D uScale;
  uniform sampler2D uRotation;
  uniform sampler2D uColor;
  uniform int uTextureWidth;
  uniform vec2 uViewport;
  uniform vec3 uCenter;
  uniform float uTime;
  uniform float uReduced;
  uniform float uCloud;
  uniform float uSpread;
  uniform float uSwirl;
  uniform float uIntro;
  uniform float uCabin;
  in float aIndex;
  out vec2 vUv;
  out vec4 vColor;

  vec3 rotateQuaternion(vec3 value, vec4 q) {
    return value + 2.0 * cross(q.xyz, cross(q.xyz, value) + q.w * value);
  }

  void main() {
    int index = int(aIndex);
    ivec2 texel = ivec2(index % uTextureWidth, index / uTextureWidth);
    vec4 source = texelFetch(uPosition, texel, 0);
    vec4 shape = texelFetch(uScale, texel, 0);
    vec3 point = source.xyz;
    float kind = source.w;
    float phase = shape.w * 6.2831853;
    float flicker = 1.0;
    float effectScale = 1.0;
    vUv = position.xy;
    vColor = texelFetch(uColor, texel, 0);

    if (kind == 1.0) {
      point += vec3(sin(phase + uTime * 0.44), cos(phase + uTime * 0.66), sin(phase + uTime * 0.34)) * 0.084;
      flicker = 0.76 + 0.24 * sin(phase + uTime * 1.7);
    } else if (kind == 2.0) {
      flicker = 0.81 + sin(phase + uTime * 3.4) * 0.12 + sin(phase * 2.1 + uTime * 8.3) * 0.07;
    } else if (kind == 3.0) {
      point.xz += vec2(sin(phase + uTime * 10.1), cos(phase + uTime * 8.7)) * 0.055;
      point.y += sin(phase + uTime * 7.3) * 0.092;
      flicker = 0.69 + 0.31 * sin(phase + uTime * 13.2);
    } else if (kind == 4.0) {
      point.y = 1.25 + mod(point.y - 1.25 - uTime * (0.15 + shape.w * 0.12), 2.72);
      point.x += sin(uTime * 0.93 + phase) * 0.035;
      flicker = smoothstep(1.25, 1.36, point.y) * (1.0 - smoothstep(3.86, 3.97, point.y));
    } else if (kind == 5.0 || kind == 7.0) {
      float rise = fract(shape.w + uTime * (kind == 5.0 ? 0.36 : 0.63));
      point += vec3(sin(phase + rise * 4.0) * rise * 0.12, rise * 0.6, cos(phase + rise * 5.0) * rise * 0.09);
      flicker = sin(rise * 3.14159265) * (1.0 - rise * 0.58);
      effectScale = kind == 5.0 ? 0.65 + rise : 1.0 - rise * 0.4;
    } else if (kind == 6.0) {
      float age = max(0.0, uTime - shape.w);
      point.y += (-0.95 * exp(-age * 2.7) + sin(uTime * 1.15 + shape.w) * 0.045) * (1.0 - uReduced);
      flicker = mix(smoothstep(0.0, 0.7, age) * (0.87 + 0.13 * sin(uTime * 3.2 + shape.w)), 1.0, uReduced);
    }

    vec3 radial = source.xyz - uCenter + vec3(0.0, 0.26, 0.0);
    float grain = fract(shape.w);
    float turning = uSwirl + uCloud * uCloud * (grain - 0.5) * 2.1;
    float cosine = cos(turning);
    float sine = sin(turning);
    radial /= max(0.35, length(radial));
    vec3 outward = vec3(cosine * radial.x + sine * radial.z, radial.y * 0.76, -sine * radial.x + cosine * radial.z);
    point += outward * uSpread * (0.32 + grain * 0.68);
    point += uCloud * uCloud * vec3(sin(phase + uTime * 0.84), cos(phase - uTime * 0.51), sin(phase + uTime * 0.46)) * 0.32;

    vec4 viewPoint = modelViewMatrix * vec4(point, 1.0);
    vec4 clip = projectionMatrix * viewPoint;
    if (clip.w < 0.055 || abs(clip.x) > clip.w * 1.65 || abs(clip.y) > clip.w * 1.65) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    // Project the three principal axes of the 3D covariance through the perspective Jacobian.
    // dot(row, row) gives the diagonal of the resulting screen covariance.
    vec4 orientation = texelFetch(uRotation, texel, 0);
    float solidTight = kind == 0.0 ? mix(1.20, 1.0, smoothstep(0.0, 0.35, uCloud)) : 1.0;
    float bloom = 1.0 + 1.15 * sin(uCloud * 3.14159265);
    float fine = mix(1.0, 0.47, smoothstep(0.58, 1.0, uCloud));
    vec3 radii = shape.xyz * solidTight * bloom * fine * effectScale;
    vec3 u = mat3(modelViewMatrix) * rotateQuaternion(vec3(radii.x, 0.0, 0.0), orientation);
    vec3 v = mat3(modelViewMatrix) * rotateQuaternion(vec3(0.0, radii.y, 0.0), orientation);
    vec3 w = mat3(modelViewMatrix) * rotateQuaternion(vec3(0.0, 0.0, radii.z), orientation);
    vec2 focal = vec2(projectionMatrix[0][0], projectionMatrix[1][1]) * uViewport * 0.5;
    vec2 perspective = clamp(viewPoint.xy / clip.w, vec2(-2.0), vec2(2.0));
    vec3 projectX = (vec3(u.x, v.x, w.x) + perspective.x * vec3(u.z, v.z, w.z)) * focal.x / clip.w;
    vec3 projectY = (vec3(u.y, v.y, w.y) + perspective.y * vec3(u.z, v.z, w.z)) * focal.y / clip.w;
    float xx = dot(projectX, projectX) + 0.18;
    float xy = dot(projectX, projectY);
    float yy = dot(projectY, projectY) + 0.18;
    float halfTrace = (xx + yy) * 0.5;
    float delta = length(vec2((xx - yy) * 0.5, xy));
    float major = halfTrace + delta;
    float minor = max(0.18, halfTrace - delta);
    vec2 eigen = vec2(xy, major - xx);
    vec2 axis = dot(eigen, eigen) > 0.000001 ? normalize(eigen) : vec2(1.0, 0.0);
    vec2 pixelOffset = axis * position.x * min(128.0, sqrt(major) * 2.12132)
      + vec2(-axis.y, axis.x) * position.y * min(128.0, sqrt(minor) * 2.12132);
    gl_Position = clip + vec4(pixelOffset * 2.0 * clip.w / uViewport, 0.0, 0.0);

    if (uCabin > 0.5) {
      vColor.rgb = mix(vColor.rgb, mix(vec3(0.57, 0.37, 0.23), vec3(1.0, 0.83, 0.55), grain), uCloud * 0.57);
    }
    vColor.a *= flicker * mix(0.28 + grain * 0.48, 1.0, uIntro) * (1.0 - uCloud * 0.56);
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uCloud;
  in vec2 vUv;
  in vec4 vColor;
  out vec4 outColor;
  void main() {
    float distance2 = dot(vUv, vUv);
    float softness = clamp(uCloud * 1.15, 0.0, 1.0);
    float decay = mix(2.7, 4.5, softness);
    float coreBoost = mix(1.42, 1.0, softness);
    float gaussian = exp(-0.5 * distance2 * decay);
    float alpha = clamp(gaussian * coreBoost * (1.0 - smoothstep(0.75, 1.0, distance2)) * vColor.a, 0.0, 1.0);
    if (alpha < 0.004) discard;
    outColor = vec4(vColor.rgb, alpha);
  }
`;

export class GaussianLayer {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  private readonly worker: Worker;
  private readonly index: THREE.InstancedBufferAttribute;
  private readonly textures: THREE.DataTexture[];
  private readonly direction = new THREE.Vector3();
  private readonly lastDirection = new THREE.Vector3();
  private previous: ArrayBuffer | null = null;
  private pending = false;
  private lastSpread = -1;
  private lastRotate = -1;
  private lastSort = -1;

  constructor(cloud: SplatCloud, center: Vec3, private readonly cabin: boolean) {
    const width = Math.min(1024, Math.max(1, cloud.count));
    const height = Math.ceil(cloud.count / width);
    this.textures = [cloud.position, cloud.scale, cloud.rotation, cloud.color].map(data => {
      const length = width * height * 4;
      const array = data instanceof Float32Array ? new Float32Array(length) : new Uint8Array(length);
      array.set(data.subarray(0, cloud.count * 4));
      const texture = new THREE.DataTexture(array, width, height, THREE.RGBAFormat,
        data instanceof Float32Array ? THREE.FloatType : THREE.UnsignedByteType);
      texture.needsUpdate = true;
      return texture;
    });

    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    geometry.instanceCount = cloud.count;
    this.index = new THREE.InstancedBufferAttribute(Float32Array.from({ length: cloud.count }, (_, i) => i), 1);
    this.index.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('aIndex', this.index);

    const material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
      uniforms: {
        uPosition: { value: this.textures[0] },
        uScale: { value: this.textures[1] },
        uRotation: { value: this.textures[2] },
        uColor: { value: this.textures[3] },
        uTextureWidth: { value: width },
        uViewport: { value: new THREE.Vector2(1, 1) },
        uCenter: { value: new THREE.Vector3(...center) },
        uTime: { value: 0 },
        uReduced: { value: 0 },
        uCloud: { value: 0 },
        uSpread: { value: 0 },
        uSwirl: { value: 0 },
        uIntro: { value: 1 },
        uCabin: { value: cabin ? 1 : 0 },
      },
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;

    this.worker = new Worker(new URL('./sort.worker.ts', import.meta.url), { type: 'module' });
    const position = cloud.position.slice(0, cloud.count * 4);
    const phase = Float32Array.from({ length: cloud.count }, (_, i) => cloud.scale[i * 4 + 3] % 1);
    this.worker.postMessage({ type: 'scene', position, phase }, [position.buffer, phase.buffer]);
    this.worker.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => {
      const order = new Float32Array(data);
      this.index.array.set(order);
      this.index.needsUpdate = true;
      this.previous = data;
      this.pending = false;
      this.mesh.visible = true;
    };
  }

  update(camera: THREE.Camera, viewport: THREE.Vector2, time: number, cloud: number, intro: number, reduced: boolean) {
    const spread = cloud * cloud * 3.45 + (1 - intro) * 7.0;
    const rotate = (1 - intro) * 1.42 + cloud * (0.35 + (reduced ? 0 : Math.sin(time * 0.32) * 0.34));
    const uniforms = this.mesh.material.uniforms;
    uniforms.uViewport.value.copy(viewport);
    uniforms.uTime.value = reduced ? 0 : time;
    uniforms.uReduced.value = reduced ? 1 : 0;
    uniforms.uCloud.value = cloud;
    uniforms.uIntro.value = intro;
    uniforms.uSpread.value = spread;
    uniforms.uSwirl.value = rotate;
    this.sort(camera, time, spread, rotate, cloud, reduced);
  }

  private sort(camera: THREE.Camera, time: number, spread: number, rotate: number, cloud: number, reduced: boolean) {
    if (this.pending || time - this.lastSort < 0.05) return;
    camera.getWorldDirection(this.direction);
    if (this.lastDirection.dot(this.direction) > 0.99997 && Math.abs(spread - this.lastSpread) < 0.093
      && (spread < 0.01 || Math.abs(rotate - this.lastRotate) < 0.035)
      && (!this.cabin || reduced || time - this.lastSort < 0.24)) return;
    this.lastDirection.copy(this.direction);
    this.lastSpread = spread;
    this.lastRotate = rotate;
    this.lastSort = time;
    this.pending = true;
    this.worker.postMessage({
      type: 'sort',
      eye: this.direction.toArray(),
      center: this.mesh.material.uniforms.uCenter.value.toArray(),
      spread,
      rotate,
      twist: cloud * cloud * 2.1,
      time: reduced ? 0 : time,
      previous: this.previous,
    }, this.previous ? [this.previous] : []);
    this.previous = null;
  }

  dispose() {
    this.worker.terminate();
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.textures.forEach(texture => texture.dispose());
  }
}
