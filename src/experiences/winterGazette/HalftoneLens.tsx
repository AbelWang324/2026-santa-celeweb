import { useEffect, useMemo, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { plateToneMap } from './artwork';
import { ANGLES, INK, MODES, PAPER, PITCHES, ditherFlake, makeCanvas, randomSequence,
  renderScreen, type ScreenSettings } from './screen';

const WIDTH = 960;
const HEIGHT = 640;
const RADIUS = 116;
const MAGNIFICATION = 2.45;

interface LensProps {
  screen: ScreenSettings;
  inverted: boolean;
  onScreenChange: (screen: ScreenSettings) => void;
}

export default function HalftoneLens({ screen, inverted, onScreenChange }: LensProps) {
  const artwork = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const position = useRef({ x: 775, y: 194 });
  const redraw = useRef<() => void>();
  const source = useMemo(() => plateToneMap('stag', WIDTH, HEIGHT), []);

  useEffect(() => {
    const base = artwork.current?.getContext('2d');
    const context = overlay.current?.getContext('2d');
    if (!base || !context) return;
    renderScreen(base, source, screen, inverted);
    const loupe = makeCanvas(RADIUS * 2, RADIUS * 2).getContext('2d')!;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const random = randomSequence(74);
    const flakes = Array.from({ length: 134 }, () => ({
      x: random() * WIDTH,
      y: random() * HEIGHT,
      speed: 9 + random() * 29,
      size: 0.7 + random() * 1.45,
      phase: random() * Math.PI * 2,
    }));
    const dark = inverted ? PAPER : INK;
    const light = inverted ? INK : PAPER;
    let screenedX = -1;
    let screenedY = -1;
    let frame = 0;
    let seconds = 0;
    let previousTime = performance.now();

    const paint = () => {
      const { x, y } = position.current;
      if (screenedX !== x || screenedY !== y) {
        renderScreen(loupe, source, screen, inverted, {
          x: x - RADIUS / MAGNIFICATION,
          y: y - RADIUS / MAGNIFICATION,
          zoom: MAGNIFICATION,
          mesh: 2.25,
        });
        screenedX = x;
        screenedY = y;
      }
      context.clearRect(0, 0, WIDTH, HEIGHT);
      const snowfall = flakes.map(flake => ({
        x: (flake.x + seconds * flake.speed * 0.3 + Math.sin(seconds + flake.phase) * 16) % WIDTH,
        y: (flake.y + seconds * flake.speed) % HEIGHT,
        size: flake.size,
      }));
      for (const flake of snowfall) {
        context.fillStyle = flake.y < 443 ? light : dark;
        ditherFlake(context, flake.x, flake.y, flake.size, 3.2);
      }

      context.save();
      context.beginPath();
      context.arc(x, y, RADIUS, 0, Math.PI * 2);
      context.clip();
      context.drawImage(loupe.canvas, Math.round(x - RADIUS), Math.round(y - RADIUS));
      for (const flake of snowfall) {
        const dx = (flake.x - x) * MAGNIFICATION;
        const dy = (flake.y - y) * MAGNIFICATION;
        if (Math.abs(dx) <= RADIUS && Math.abs(dy) <= RADIUS) {
          context.fillStyle = flake.y < 443 ? light : dark;
          ditherFlake(context, x + dx, y + dy, flake.size * MAGNIFICATION, 3.2);
        }
      }
      context.restore();
      context.lineWidth = 6;
      context.strokeStyle = light;
      context.stroke();
      context.lineWidth = 2.5;
      context.strokeStyle = dark;
      context.stroke();
      context.beginPath();
      context.arc(x, y, RADIUS + 10, 0, Math.PI * 2);
      context.setLineDash([5, 6]);
      context.lineWidth = 1.5;
      context.stroke();
      context.setLineDash([]);
      context.beginPath();
      context.moveTo(x - 9, y);
      context.lineTo(x + 9, y);
      context.moveTo(x, y - 9);
      context.lineTo(x, y + 9);
      context.lineWidth = 3.5;
      context.strokeStyle = light;
      context.stroke();
      context.lineWidth = 1;
      context.strokeStyle = dark;
      context.stroke();
    };

    const animate = (time: number) => {
      seconds += Math.min((time - previousTime) / 1000, 0.05);
      previousTime = time;
      paint();
      frame = window.requestAnimationFrame(animate);
    };
    const updateMotion = () => {
      window.cancelAnimationFrame(frame);
      paint();
      if (!motion.matches) {
        previousTime = performance.now();
        frame = window.requestAnimationFrame(animate);
      }
    };
    redraw.current = () => {
      if (motion.matches) paint();
    };
    updateMotion();
    motion.addEventListener('change', updateMotion);
    return () => {
      motion.removeEventListener('change', updateMotion);
      window.cancelAnimationFrame(frame);
      redraw.current = undefined;
    };
  }, [source, screen, inverted]);

  const move = (x: number, y: number) => {
    position.current = {
      x: Math.round(Math.max(0, Math.min(WIDTH, x))),
      y: Math.round(Math.max(0, Math.min(HEIGHT, y))),
    };
    redraw.current?.();
  };

  const handlePointer = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    move((event.clientX - bounds.left) * WIDTH / bounds.width,
      (event.clientY - bounds.top) * HEIGHT / bounds.height);
  };

  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const stride = event.shiftKey ? 56 : 16;
    const { x, y } = position.current;
    switch (event.key) {
      case 'ArrowLeft': move(x - stride, y); break;
      case 'ArrowRight': move(x + stride, y); break;
      case 'ArrowUp': move(x, y - stride); break;
      case 'ArrowDown': move(x, y + stride); break;
      default: return;
    }
    event.preventDefault();
  };

  return (
    <figure className="wg-figure">
      <div className="wg-plate">
        <div className="wg-lens-stage" role="group" aria-label="Interactive halftone lens"
          aria-describedby="wg-lens-instructions" tabIndex={0} onKeyDown={handleKey}
          onPointerMove={handlePointer} onPointerDown={handlePointer}>
          <canvas ref={artwork} width={WIDTH} height={HEIGHT} role="img"
            aria-label="A stag stands in snowy pines beneath a crescent moon." />
          <canvas ref={overlay} width={WIDTH} height={HEIGHT} aria-hidden="true" className="wg-overlay" />
          <span className="wg-plate-label">HALFTONE LENS · {screen.angle}°</span>
        </div>
      </div>
      <figcaption className="wg-caption">
        <span>FIG. 01 / STAG IN SNOW</span>
        <span id="wg-lens-instructions">MOVE POINTER OR USE ARROW KEYS</span>
      </figcaption>
      <div className="wg-screen-controls">
        <fieldset>
          <legend>SCREEN ANGLE</legend>
          {ANGLES.map(angle => (
            <button key={angle} type="button" aria-pressed={screen.angle === angle}
              onClick={() => onScreenChange({ ...screen, angle })}>{angle}°</button>
          ))}
        </fieldset>
        <fieldset>
          <legend>DOT PITCH</legend>
          {PITCHES.map(pitch => (
            <button key={pitch} type="button" aria-pressed={screen.pitch === pitch}
              onClick={() => onScreenChange({ ...screen, pitch })}>{pitch}</button>
          ))}
        </fieldset>
        <fieldset>
          <legend>DITHER MODE</legend>
          {MODES.map(mode => (
            <button key={mode} type="button" aria-pressed={screen.mode === mode}
              onClick={() => onScreenChange({ ...screen, mode })}>{mode}</button>
          ))}
        </fieldset>
      </div>
    </figure>
  );
}
