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
  out vec2 vDelta;
  flat out vec4 vConicOpacity;
  flat out vec3 vRgb;

  mat3 quatToMat3(vec4 q) {
    float x = q.x, y = q.y, z = q.z, w = q.w;
    float xx = x * x, yy = y * y, zz = z * z;
    float xy = x * y, xz = x * z, yz = y * z;
    float wx = w * x, wy = w * y, wz = w * z;
    return mat3(
      1.0 - 2.0 * (yy + zz), 2.0 * (xy + wz),       2.0 * (xz - wy),
      2.0 * (xy - wz),       1.0 - 2.0 * (xx + zz), 2.0 * (yz + wx),
      2.0 * (xz + wy),       2.0 * (yz - wx),       1.0 - 2.0 * (xx + yy)
    );
  }

  // Kerbl et al. (2023) & Zwicker EWA 2D covariance projection (compute_cov.glsl)
  vec3 computeCov2D(vec3 viewPos, float focalX, float focalY, float tanFovX, float tanFovY, mat3 cov3D, mat4 viewMatrix) {
    vec3 t = viewPos;
    float limx = 1.3 * tanFovX;
    float limy = 1.3 * tanFovY;
    float txtz = t.x / t.z;
    float tytz = t.y / t.z;
    t.x = clamp(txtz, -limx, limx) * t.z;
    t.y = clamp(tytz, -limy, limy) * t.z;

    mat3 J = mat3(
      focalX / t.z, 0.0, -(focalX * t.x) / (t.z * t.z),
      0.0, focalY / t.z, -(focalY * t.y) / (t.z * t.z),
      0.0, 0.0, 0.0
    );
    mat3 W = transpose(mat3(viewMatrix));
    mat3 T = W * J;
    mat3 cov = transpose(T) * cov3D * T;
    cov[0][0] += 0.3;
    cov[1][1] += 0.3;
    return vec3(cov[0][0], cov[0][1], cov[1][1]);
  }

  // Conservative tight splat extent (tight-splat-bounds.glsl)
  vec2 conservativeExtent(vec3 conic, float opacity, float legacyRadius) {
    float ac = conic.x * conic.z;
    float det = ac - conic.y * conic.y;
    if (!(det > max(1e-20, 0.001 * ac))) return vec2(legacyRadius);
    vec2 variance = vec2(conic.z, conic.x) / det;
    if (any(lessThanEqual(variance, vec2(0.0)))) return vec2(legacyRadius);
    float support = max(0.0, 2.0 * log(max(opacity, 0.005) / 0.005)) * 1.02;
    vec2 padded = ceil(sqrt(variance * support)) + vec2(2.0);
    return min(vec2(legacyRadius), padded);
  }

  void main() {
    int index = int(aIndex);
    ivec2 texel = ivec2(index % uTextureWidth, index / uTextureWidth);
    vec4 source = texelFetch(uPosition, texel, 0);
    vec4 shape = texelFetch(uScale, texel, 0);
    vec4 rawColor = texelFetch(uColor, texel, 0);
    vec3 point = source.xyz;
    float kind = source.w;
    float phase = shape.w * 6.2831853;
    float flicker = 1.0;
    float effectScale = 1.0;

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
    if (viewPoint.z > -0.15) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    vec4 clip = projectionMatrix * viewPoint;
    if (clip.w < 0.055 || abs(clip.x) > clip.w * 1.35 || abs(clip.y) > clip.w * 1.35) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    vec4 orientation = texelFetch(uRotation, texel, 0);
    float bloom = 1.0 + 1.15 * sin(uCloud * 3.14159265);
    float fine = mix(1.0, 0.47, smoothstep(0.58, 1.0, uCloud));
    vec3 radii = shape.xyz * bloom * fine * effectScale;

    mat3 R = quatToMat3(orientation);
    mat3 M = mat3(R[0] * radii.x, R[1] * radii.y, R[2] * radii.z);
    mat3 cov3D = M * transpose(M);

    float tanFovX = 1.0 / projectionMatrix[0][0];
    float tanFovY = 1.0 / projectionMatrix[1][1];
    float focalX = uViewport.x * 0.5 * projectionMatrix[0][0];
    float focalY = uViewport.y * 0.5 * projectionMatrix[1][1];
    vec3 cov = computeCov2D(viewPoint.xyz, focalX, focalY, tanFovX, tanFovY, cov3D, modelViewMatrix);

    float det = cov.x * cov.z - cov.y * cov.y;
    if (det <= 1e-8) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    vec3 conic = vec3(cov.z, -cov.y, cov.x) / det;

    float opacity = rawColor.a * flicker * mix(0.28 + grain * 0.48, 1.0, uIntro) * (1.0 - uCloud * 0.56);
    if (opacity < 0.004) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    float mid = 0.5 * (cov.x + cov.z);
    float disc = sqrt(max(0.1, mid * mid - det));
    float lambda1 = mid + disc;
    float lambda2 = mid - disc;
    float radius = min(140.0, ceil(3.0 * sqrt(max(lambda1, lambda2))));
    vec2 extent = conservativeExtent(conic, opacity, radius);

    vec2 delta = extent * position.xy;
    gl_Position = clip + vec4(delta * 2.0 * clip.w / uViewport, 0.0, 0.0);

    vec3 rgb = rawColor.rgb;
    if (uCabin > 0.5) {
      rgb = mix(rgb, mix(vec3(0.57, 0.37, 0.23), vec3(1.0, 0.83, 0.55), grain), uCloud * 0.57);
    }
    vRgb = rgb;
    vConicOpacity = vec4(conic, opacity);
    vDelta = delta;
  }
`;

const fragmentShader = /* glsl */ `
  in vec2 vDelta;
  flat in vec4 vConicOpacity;
  flat in vec3 vRgb;
  out vec4 outColor;
  void main() {
    // Exact EWA conic resampling (cf. Zwicker et al. 2001 & splat-frag.glsl)
    float power = -0.5 * (vConicOpacity.x * vDelta.x * vDelta.x + vConicOpacity.z * vDelta.y * vDelta.y)
                  - vConicOpacity.y * vDelta.x * vDelta.y;
    if (power > 0.0) discard;
    if (power < -6.0 && vConicOpacity.w <= 1.0) discard;

    float alpha = min(0.99, vConicOpacity.w * exp(power));
    if (alpha < 0.004) discard;
    // Premultiplied alpha compositing matching production 3DGS
    outColor = vec4(vRgb * alpha, alpha);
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
