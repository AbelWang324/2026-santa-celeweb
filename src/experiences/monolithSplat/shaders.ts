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
  out vec2 vUv;
  flat out vec2 vTone;

  vec3 rotateVector(vec3 value, vec4 q) {
    return value + 2.0 * cross(q.xyz, cross(q.xyz, value) + q.w * value);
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
    vec4 clip = projectionMatrix * view;
    if (clip.w < 0.06 || abs(clip.x) > clip.w * 1.45 || abs(clip.y) > clip.w * 1.45) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    vec4 rotation = texelFetch(uRotations, coord, 0);
    float solidTight = kind == 0.0 ? mix(1.22, 1.0, smoothstep(0.0, 0.35, uCloud)) : 1.0;
    float bokeh = 1.0 + sin(uCloud * 3.14159265) * 1.2;
    float cloudScale = solidTight * bokeh * mix(1.0, 0.43, smoothstep(0.55, 1.0, uCloud));
    vec3 scale = shape.xyz * (kind == 4.0 ? 1.0 : cloudScale * (1.0 + uStorm * (0.42 + 0.68 * phase)));
    if (kind != 4.0) scale.x *= 1.0 + uStorm * 1.9;

    // The covariance is B B^T, where each column of B is a rotated, scaled principal axis.
    // Apply the perspective Jacobian to those columns before building the 2D covariance.
    mat3 basis = mat3(modelViewMatrix) * mat3(
      rotateVector(vec3(scale.x, 0.0, 0.0), rotation),
      rotateVector(vec3(0.0, scale.y, 0.0), rotation),
      rotateVector(vec3(0.0, 0.0, scale.z), rotation)
    );
    vec2 focal = vec2(projectionMatrix[0][0], projectionMatrix[1][1]) * uViewport * 0.5 / clip.w;
    vec2 tilt = view.xy / clip.w;
    vec3 axisZ = vec3(basis[0].z, basis[1].z, basis[2].z);
    vec3 screenX = (vec3(basis[0].x, basis[1].x, basis[2].x) + tilt.x * axisZ) * focal.x;
    vec3 screenY = (vec3(basis[0].y, basis[1].y, basis[2].y) + tilt.y * axisZ) * focal.y;
    float xx = dot(screenX, screenX) + 0.19;
    float yy = dot(screenY, screenY) + 0.19;
    float xy = dot(screenX, screenY);
    float mean = (xx + yy) * 0.5;
    float spread = length(vec2((xx - yy) * 0.5, xy));
    float major = mean + spread;
    float minor = max(0.19, mean - spread);
    vec2 eigen = vec2(major - yy, xy);
    vec2 u = dot(eigen, eigen) > 1e-8 ? normalize(eigen) : (yy > xx ? vec2(0, 1) : vec2(1, 0));
    vec2 offset = u * position.x * min(96.0, sqrt(major) * 2.12132034)
      + vec2(-u.y, u.x) * position.y * min(96.0, sqrt(minor) * 2.12132034);
    gl_Position = clip + vec4(2.0 * clip.w * offset / uViewport, 0.0, 0.0);

    float band = abs(point.y - uScanY);
    float scanLight = exp(-band * band * 24.0) * uScanStrength;
    float developed = pow(clamp(tone.x, 0.0, 1.0), uExposure);
    float silver = mix(developed, mix(0.35, 0.97, phase), uStorm * 0.49);
    vTone.x = kind == 4.0 ? tone.x : min(1.0, silver + scanLight * (0.31 + 0.21 * phase));
    vTone.y = tone.y * flicker;
    if (kind != 4.0) vTone.y *= mix(0.29 + phase * 0.33, 1.0, uIntro) * (1.0 - uCloud * 0.44) * (1.0 - uStorm * 0.18);
    vUv = position.xy;
  }
`;

export const splatFragment = /* glsl */ `
  uniform float uFilm;
  uniform float uCloud;
  uniform float uStorm;
  in vec2 vUv;
  flat in vec2 vTone;
  out vec4 outColor;
  ${film}
  void main() {
    float radius2 = dot(vUv, vUv);
    float softness = clamp(uCloud * 1.15 + uStorm * 1.4, 0.0, 1.0);
    float decay = mix(2.65, 4.5, softness);
    float coreBoost = mix(1.48, 1.0, softness);
    float gaussian = exp(-0.5 * radius2 * decay);
    float opacity = clamp(vTone.y * gaussian * coreBoost * (1.0 - smoothstep(0.76, 1.0, radius2)), 0.0, 1.0);
    if (opacity < 0.003) discard;
    outColor = vec4(film(vTone.x, uFilm), opacity);
  }
`;
