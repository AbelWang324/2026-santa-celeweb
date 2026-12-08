import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { FLUTES, flutePoint, PALETTE, TIERS, type SolsticeLight } from './solstice';

const radians = Math.PI / 180;

function foldedGeometry(radius: number, height: number) {
  const positions: number[] = [];
  const bevel = radius * 0.052;
  for (let side = 0; side < FLUTES; side += 1) {
    const a = flutePoint(side);
    const b = flutePoint(side + 1);
    const ax = a.x * radius;
    const az = a.z * radius;
    const bx = b.x * radius;
    const bz = b.z * radius;
    const inset = 0.944;

    positions.push(0, height, 0, ax, bevel, az, bx, bevel, bz);
    positions.push(ax, bevel, az, ax * inset, 0, az * inset, bx, bevel, bz);
    positions.push(bx, bevel, bz, ax * inset, 0, az * inset, bx * inset, 0, bz * inset);
    positions.push(0, 0, 0, bx * inset, 0, bz * inset, ax * inset, 0, az * inset);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

type Solid = THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;

// The canvas renderer uses the same camera, faces, and light if WebGL is unavailable.
function drawCanvas(
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
  camera: THREE.OrthographicCamera,
  solids: Solid[],
  direction: THREE.Vector3,
  ambient: number,
  key: number,
  shadow: number,
) {
  const { width, height } = canvas;
  const cameraDirection = camera.getWorldDirection(new THREE.Vector3());
  const project = (point: THREE.Vector3) => {
    const projected = point.clone().project(camera);
    projected.x = (projected.x + 1) * width / 2;
    projected.y = (1 - projected.y) * height / 2;
    return projected;
  };
  const faces: { points: THREE.Vector3[]; depth: number; color: string }[] = [];
  const cast = new Path2D();

  for (const solid of solids) {
    const vertices = solid.geometry.getAttribute('position');
    const index = solid.geometry.getIndex();
    const vertexAt = (i: number) => new THREE.Vector3()
      .fromBufferAttribute(vertices, index ? index.getX(i) : i)
      .applyMatrix4(solid.matrixWorld);

    for (let i = 0; i < (index?.count ?? vertices.count); i += 3) {
      const points = [vertexAt(i), vertexAt(i + 1), vertexAt(i + 2)];
      const ground = points.map((point) => project(point.clone().addScaledVector(direction, -point.y / direction.y)));
      const [a, b, c] = ground;
      const winding = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
      cast.moveTo(a.x, a.y);
      cast.lineTo(winding < 0 ? c.x : b.x, winding < 0 ? c.y : b.y);
      cast.lineTo(winding < 0 ? b.x : c.x, winding < 0 ? b.y : c.y);
      cast.closePath();

      const normal = points[1].clone().sub(points[0]).cross(points[2].clone().sub(points[0])).normalize();
      if (normal.dot(cameraDirection) >= 0) continue;
      const diffuse = (ambient + key * Math.max(0, normal.dot(direction))) / Math.PI;
      const color = solid.material.color.clone().multiplyScalar(diffuse);
      color.r = Math.min(1, color.r);
      color.g = Math.min(1, color.g);
      color.b = Math.min(1, color.b);
      const projected = points.map(project);
      const depth = (projected[0].z + projected[1].z + projected[2].z) / 3;
      faces.push({ points: projected, depth, color: color.getStyle() });
    }
  }

  context.clearRect(0, 0, width, height);
  context.globalAlpha = shadow;
  context.fillStyle = PALETTE.charcoal;
  context.fill(cast);
  context.globalAlpha = 1;

  faces.sort((a, b) => b.depth - a.depth);
  for (const { points: [a, b, c], color } of faces) {
    context.beginPath();
    context.moveTo(a.x, a.y);
    context.lineTo(b.x, b.y);
    context.lineTo(c.x, c.y);
    context.closePath();
    // Cover antialiasing seams between adjacent coplanar screen edges.
    context.lineWidth = 0.65;
    context.strokeStyle = color;
    context.stroke();
    context.fillStyle = color;
    context.fill();
  }
}

function mountStage(
  host: HTMLDivElement,
  readLight: () => SolsticeLight,
  playFacet: (tier: number, facet: number) => void,
) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-5, 5, 3, -3, 0.1, 90);
  camera.position.set(0, 4.65, 16);
  camera.lookAt(0, 1.77, 0);

  const plaster = new THREE.MeshLambertMaterial({ color: PALETTE.paper, flatShading: true });
  const graphite = new THREE.MeshLambertMaterial({ color: PALETTE.charcoal });
  const tiers = TIERS.map(({ base, radius, height }) => {
    const mesh = new THREE.Mesh(foldedGeometry(radius, height), plaster);
    mesh.position.y = base;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  });
  const tip = TIERS[2].base + TIERS[2].height;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.18, 6), graphite);
  stem.position.y = tip + 0.077;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 8), graphite);
  finial.position.y = tip + 0.17;
  stem.castShadow = true;
  finial.castShadow = true;
  scene.add(stem, finial);
  const solids = [...tiers, stem, finial];

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.ShadowMaterial({ color: PALETTE.charcoal }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.005;
  floor.receiveShadow = true;
  scene.add(floor);

  const room = new THREE.AmbientLight(0xffffff);
  const sun = new THREE.DirectionalLight(0xffffff);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 1, far: 60 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.015;
  sun.shadow.bias = -0.00008;
  scene.add(room, sun);

  const webCanvas = document.createElement('canvas');
  const fallbackCanvas = document.createElement('canvas');
  let renderer: THREE.WebGLRenderer | undefined;
  try {
    const context = webCanvas.getContext('webgl2', { alpha: true, antialias: true });
    if (context) {
      renderer = new THREE.WebGLRenderer({ canvas: webCanvas, context, alpha: true, antialias: true });
      renderer.setClearColor(PALETTE.paper, 0);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      host.prepend(webCanvas);
    }
  } catch {
    renderer?.dispose();
    renderer = undefined;
  }

  const fallbackContext = fallbackCanvas.getContext('2d');
  if (!renderer) host.prepend(fallbackCanvas);
  let contextLost = false;
  let dirty = true;
  let lastLight: SolsticeLight | undefined;
  let activeTier = -1;
  let lastFacet = -1;
  let pointerOffset = 0;
  let keyboardTier = 2;
  let keyboardActive = false;
  let frame = 0;
  let previous = performance.now();
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const springs = tiers.map(() => ({ offset: 0, speed: 0 }));
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const lightDirection = new THREE.Vector3();

  const resize = () => {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    const aspect = width / height;
    const halfHeight = Math.max(2.78, 1.55 / aspect);
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
    if (renderer && !contextLost) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
    }
    if (!renderer || contextLost) {
      fallbackCanvas.width = Math.round(width * ratio);
      fallbackCanvas.height = Math.round(height * ratio);
    }
    dirty = true;
  };

  const onContextLoss = (event: Event) => {
    event.preventDefault();
    contextLost = true;
    webCanvas.hidden = true;
    host.prepend(fallbackCanvas);
    resize();
  };
  const onContextRestored = () => {
    contextLost = false;
    webCanvas.hidden = false;
    fallbackCanvas.remove();
    resize();
  };

  const selectTier = (tier: number) => {
    dirty ||= tier !== activeTier;
    activeTier = tier;
    host.dataset.engaged = String(tier >= 0);
  };
  const clearSelection = () => {
    selectTier(-1);
    lastFacet = -1;
  };
  const trackPointer = (event: PointerEvent) => {
    if (event.type === 'pointermove' && event.pointerType === 'touch') return;
    keyboardActive = false;
    const bounds = host.getBoundingClientRect();
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(tiers, false)[0];
    if (!hit) {
      clearSelection();
      return;
    }
    const tier = tiers.indexOf(hit.object as Solid);
    const facet = Math.floor((hit.faceIndex ?? 0) / 4);
    const offset = Math.max(-1, Math.min(1, hit.point.x / TIERS[tier].radius));
    dirty ||= !motion.matches && Math.abs(offset - pointerOffset) > 0.01;
    pointerOffset = offset;
    if (event.type === 'pointerdown') springs[tier].speed += 2.2;
    if (tier !== activeTier || facet !== lastFacet || event.type === 'pointerdown') playFacet(tier, facet);
    selectTier(tier);
    lastFacet = facet;
  };
  const stopPointer = () => {
    if (!keyboardActive) clearSelection();
  };
  const onPointerUp = (event: PointerEvent) => {
    if (event.pointerType === 'touch') stopPointer();
  };
  const onFocus = () => {
    if (!host.matches(':focus-visible')) return;
    keyboardActive = true;
    pointerOffset = 0;
    selectTier(keyboardTier);
  };
  const onBlur = () => {
    keyboardActive = false;
    clearSelection();
  };
  const onKey = (event: KeyboardEvent) => {
    switch (event.key) {
      case 'ArrowUp':
        keyboardTier = Math.min(tiers.length - 1, keyboardTier + 1);
        break;
      case 'ArrowDown':
        keyboardTier = Math.max(0, keyboardTier - 1);
        break;
      case 'Enter':
      case ' ':
        springs[keyboardTier].speed += 2.2;
        playFacet(keyboardTier, 0);
        break;
      default:
        return;
    }
    event.preventDefault();
    keyboardActive = true;
    pointerOffset = 0;
    selectTier(keyboardTier);
  };

  const draw = (now: number) => {
    const delta = Math.min((now - previous) / 1000, 0.032);
    previous = now;
    const light = readLight();
    if (light !== lastLight) {
      const azimuth = (light.azimuth + 46) * radians;
      const elevation = Math.max(4, light.elevation + 33 * light.night) * radians;
      lightDirection.set(Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), -Math.cos(azimuth) * Math.cos(elevation));
      sun.position.copy(lightDirection).multiplyScalar(28);
      room.intensity = THREE.MathUtils.lerp(1.63, 0.026, light.night);
      sun.intensity = THREE.MathUtils.lerp(2.30, 2.6, light.night);
      floor.material.opacity = THREE.MathUtils.lerp(0.36, 0.65, light.night);
      dirty = true;
      lastLight = light;
    }

    for (const [index, spring] of springs.entries()) {
      const target = index === activeTier && !motion.matches ? 1 : 0;
      const moving = Math.abs(target - spring.offset) > 0.001 || Math.abs(spring.speed) > 0.001;
      if (!moving && index !== activeTier) continue;
      if (motion.matches) {
        spring.offset = 0;
        spring.speed = 0;
      } else {
        spring.speed += ((target - spring.offset) * 78 - spring.speed * 12) * delta;
        spring.offset += spring.speed * delta;
      }
      const tier = tiers[index];
      tier.rotation.y = spring.offset * (0.055 + 0.032 * pointerOffset);
      tier.scale.set(1 + spring.offset * 0.028, 1 + spring.offset * 0.012, 1 + spring.offset * 0.028);
      if (index === tiers.length - 1) {
        const lift = TIERS[index].height * (tier.scale.y - 1);
        stem.position.y = tip + 0.077 + lift;
        finial.position.y = tip + 0.17 + lift;
      }
      dirty ||= moving;
    }

    if (dirty) {
      if (renderer && !contextLost) {
        renderer.render(scene, camera);
      } else if (fallbackContext) {
        scene.updateMatrixWorld();
        drawCanvas(fallbackCanvas, fallbackContext, camera, solids, lightDirection, room.intensity, sun.intensity, floor.material.opacity);
      }
      dirty = false;
    }
    frame = requestAnimationFrame(draw);
  };

  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  frame = requestAnimationFrame(draw);
  webCanvas.addEventListener('webglcontextlost', onContextLoss);
  webCanvas.addEventListener('webglcontextrestored', onContextRestored);
  host.addEventListener('pointermove', trackPointer);
  host.addEventListener('pointerdown', trackPointer);
  host.addEventListener('pointerup', onPointerUp);
  host.addEventListener('pointerleave', stopPointer);
  host.addEventListener('pointercancel', stopPointer);
  host.addEventListener('focus', onFocus);
  host.addEventListener('blur', onBlur);
  host.addEventListener('keydown', onKey);

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    webCanvas.removeEventListener('webglcontextlost', onContextLoss);
    webCanvas.removeEventListener('webglcontextrestored', onContextRestored);
    host.removeEventListener('pointermove', trackPointer);
    host.removeEventListener('pointerdown', trackPointer);
    host.removeEventListener('pointerup', onPointerUp);
    host.removeEventListener('pointerleave', stopPointer);
    host.removeEventListener('pointercancel', stopPointer);
    host.removeEventListener('focus', onFocus);
    host.removeEventListener('blur', onBlur);
    host.removeEventListener('keydown', onKey);
    clearSelection();
    solids.forEach((solid) => solid.geometry.dispose());
    plaster.dispose();
    graphite.dispose();
    floor.geometry.dispose();
    floor.material.dispose();
    sun.shadow.dispose();
    renderer?.dispose();
    renderer?.forceContextLoss();
    webCanvas.remove();
    fallbackCanvas.remove();
  };
}

const SNOW = Array.from({ length: 20 }, (_, index) => ({
  left: `${13 + (index * 53 % 73)}%`,
  top: `${10 + (index * 31 % 72)}%`,
  animationDuration: `${6 + (index * 7 % 8)}s`,
  animationDelay: `${-index * 0.92}s`,
}));

export function MonolithStage({ light, onFacet }: { light: SolsticeLight; onFacet: (tier: number, facet: number) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const currentLight = useRef(light);
  const currentFacet = useRef(onFacet);
  useEffect(() => { currentLight.current = light; }, [light]);
  useEffect(() => { currentFacet.current = onFacet; }, [onFacet]);

  useEffect(() => {
    if (!host.current) return;
    return mountStage(host.current, () => currentLight.current, (tier, facet) => currentFacet.current(tier, facet));
  }, []);

  return (
    <div
      className="sm-stage-canvas"
      ref={host}
      role="group"
      aria-label="Folded alabaster sculpture. Use Up and Down to select a tier. Press Enter to play it."
      tabIndex={0}
    >
      <div className="sm-snow" aria-hidden="true">
        {SNOW.map((style, index) => <i key={index} style={style} />)}
      </div>
    </div>
  );
}
