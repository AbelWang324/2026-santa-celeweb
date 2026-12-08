const film = /* glsl */ `
  vec3 film(float value, float inversion) {
    vec3 voidTone = vec3(5.0, 5.0, 6.0) / 255.0;
    vec3 paper = vec3(244.0, 243.0, 238.0) / 255.0;
    vec3 ink = vec3(10.0, 10.0, 12.0) / 255.0;
    return mix(mix(voidTone, paper, value), mix(paper, ink, value), inversion);
  }
`;

export const skyVertex = /* glsl */ `
  out vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`;

export const skyFragment = /* glsl */ `
  uniform float uFilm;
  uniform float uFrameAspect;
  in vec2 vUv;
  out vec4 outColor;
  ${film}
  void main() {
    vec2 d = (vUv - vec2(0.48, 0.55)) * vec2(max(1.0, uFrameAspect * 0.77), 1.0);
    float light = 0.064 * exp(-dot(d, d) * 10.5) + 0.019 * exp(-dot(d, d) * 2.9);
    outColor = vec4(film(light * (1.0 - uFilm * 0.65), uFilm), 1.0);
  }
`;

export const splatVertex = /* glsl */ `
  uniform sampler2D uPoints;
  uniform sampler2D uShapes;
  uniform sampler2D uRotations;
  uniform sampler2D uTones;
  uniform int uTextureWidth;
  uniform vec2 uViewport;
  uniform vec3 uCenter;
  uniform float uTime;
  uniform float uCloud;
  uniform float uStorm;
  uniform float uIntro;
  uniform float uScanY;
  uniform float uScanStrength;
  uniform float uExposure;
  in float aSplat;
  out vec2 vDelta;
  flat out vec4 vConicOpacity;
  flat out float vTone;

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
    // EWA low-pass anti-aliasing filter (+0.3 px^2 on diagonal)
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
    int i = int(aSplat);
    ivec2 coord = ivec2(i % uTextureWidth, i / uTextureWidth);
    vec4 source = texelFetch(uPoints, coord, 0);
    float kind = source.w;
    if (kind == 4.0 && uScanStrength < 0.001) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    vec4 shape = texelFetch(uShapes, coord, 0);
    vec2 tone = texelFetch(uTones, coord, 0).rg;
    float phase = shape.w;
    float angle = phase * 6.28318530718;
    float clock = uTime * 1.3;
    float flicker = 1.0;
    float dispersion = uStorm * 6.2 + (1.0 - uIntro) * 7.2 + uCloud * uCloud * 1.35;
    vec3 point = source.xyz;

    if (kind == 1.0) {
      point += vec3(sin(angle + uTime * 0.55) * 0.25, cos(angle + uTime * 0.68) * 0.18, sin(angle - uTime * 0.43) * 0.24);
      flicker = 0.81 + sin(angle + uTime * 1.52) * 0.19;
    } else if (kind == 2.0) {
      point.y = mod(point.y + 7.5 - uTime * (0.19 + phase * 0.50), 15.0) - 7.5;
      point.x += sin(angle + uTime * 0.64) * 0.64;
      flicker = smoothstep(-7.5, -6.0, point.y) * (1.0 - smoothstep(6.0, 7.5, point.y));
    }
    if (kind == 4.0) {
      point.y = uScanY;
      flicker = uScanStrength * (0.65 + 0.35 * cos(angle * 3.0 - clock));
    } else if (dispersion > 0.0001) {
      vec3 radial = point - uCenter;
      float weight = (0.32 + phase * 0.68) * dispersion / max(0.28, length(radial * vec3(1.0, 0.78, 1.0)));
      float spin = uStorm * 3.2 + (1.0 - uIntro) * 2.6;
      float turn = spin * (0.51 + phase * 0.81) + uStorm * (clock + radial.y * 0.36) + uCloud * (phase - 0.5) * 0.64;
      float sine = sin(turn);
      float cosine = cos(turn);
      point += vec3(radial.x * cosine - radial.z * sine, radial.y * 0.78, radial.x * sine + radial.z * cosine) * weight;
      point += uStorm * vec3(sin(angle + clock) * 0.71, sin(turn + angle) * 1.5, cos(angle + clock) * 0.71);
    }

    vec4 view = modelViewMatrix * vec4(point, 1.0);
    if (view.z > -0.15) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    vec4 clip = projectionMatrix * view;
    if (clip.w < 0.06 || abs(clip.x) > clip.w * 1.35 || abs(clip.y) > clip.w * 1.35) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    vec4 rotation = texelFetch(uRotations, coord, 0);
    float bokeh = 1.0 + sin(uCloud * 3.14159265) * 1.15;
    float cloudScale = bokeh * mix(1.0, 0.43, smoothstep(0.55, 1.0, uCloud));
    vec3 scale = shape.xyz * (kind == 4.0 ? 1.0 : cloudScale * (1.0 + uStorm * (0.42 + 0.68 * phase)));
    if (kind != 4.0) scale.x *= 1.0 + uStorm * 1.85;

    mat3 R = quatToMat3(rotation);
    mat3 M = mat3(R[0] * scale.x, R[1] * scale.y, R[2] * scale.z);
    mat3 cov3D = M * transpose(M);

    float tanFovX = 1.0 / projectionMatrix[0][0];
    float tanFovY = 1.0 / projectionMatrix[1][1];
    float focalX = uViewport.x * 0.5 * projectionMatrix[0][0];
    float focalY = uViewport.y * 0.5 * projectionMatrix[1][1];
    vec3 cov = computeCov2D(view.xyz, focalX, focalY, tanFovX, tanFovY, cov3D, modelViewMatrix);

    float det = cov.x * cov.z - cov.y * cov.y;
    if (det <= 1e-8) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    vec3 conic = vec3(cov.z, -cov.y, cov.x) / det;

    float opacity = tone.y * flicker;
    if (kind != 4.0) {
      opacity *= mix(0.29 + phase * 0.33, 1.0, uIntro) * (1.0 - uCloud * 0.44) * (1.0 - uStorm * 0.18);
    }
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
    gl_Position = clip + vec4(2.0 * clip.w * delta / uViewport, 0.0, 0.0);

    float band = abs(point.y - uScanY);
    float scanLight = exp(-band * band * 24.0) * uScanStrength;
    float developed = pow(clamp(tone.x, 0.0, 1.0), uExposure);
    float silver = mix(developed, mix(0.35, 0.97, phase), uStorm * 0.49);
    vTone = kind == 4.0 ? tone.x : min(1.0, silver + scanLight * (0.31 + 0.21 * phase));
    vConicOpacity = vec4(conic, opacity);
    vDelta = delta;
  }
`;

export const splatFragment = /* glsl */ `
  uniform float uFilm;
  in vec2 vDelta;
  flat in vec4 vConicOpacity;
  flat in float vTone;
  out vec4 outColor;
  ${film}
  void main() {
    // Exact EWA conic resampling (cf. Zwicker et al. 2001 & splat-frag.glsl)
    float power = -0.5 * (vConicOpacity.x * vDelta.x * vDelta.x + vConicOpacity.z * vDelta.y * vDelta.y)
                  - vConicOpacity.y * vDelta.x * vDelta.y;
    if (power > 0.0) discard;
    if (power < -6.0 && vConicOpacity.w <= 1.0) discard;

    float alpha = min(0.99, vConicOpacity.w * exp(power));
    if (alpha < 0.004) discard;

    vec3 color = film(vTone, uFilm);
    // Premultiplied alpha compositing matching production 3DGS
    outColor = vec4(color * alpha, alpha);
  }
`;
