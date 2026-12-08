import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { BAYER, INK, PAPER, ditherFlake, makeCanvas, randomSequence } from './screen';

const WIDTH = 960;
const HEIGHT = 640;

const dispatches = [
  {
    time: '23:41',
    title: 'The Last Footprints',
    copy: 'Snow closed the forestry road at dusk. One set of tracks still crosses the clearing, heading into the pines.',
  },
  {
    time: '23:56',
    title: 'A Light at the Switchyard',
    copy: 'The final northbound train has gone. A lamp in the signal box keeps burning for the crew walking home.',
  },
  {
    time: '00:00',
    title: 'First Bell, Christmas Day',
    copy: 'From the ridge, the bell can be heard between gusts. By morning the snow will have covered the steps to the tower.',
  },
];

interface SnowLabProps {
  inverted: boolean;
  playing: number | null;
  onTune: (index: number) => void;
}

export default function SnowLab({ inverted, playing, onTune }: SnowLabProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const typography = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number }>();
  const wind = useRef({ x: WIDTH * 0.5, y: HEIGHT * 0.5, vx: 0, vy: 0, spin: 1, force: 0 });
  const wake = useRef<() => void>();

  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    const type = typography.current;
    if (!context || !type) return;
    const ink = inverted ? PAPER : INK;
    const random = randomSequence(1924);
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const particles = Array.from({ length: 415 }, () => ({
      x: random() * WIDTH,
      y: random() * HEIGHT,
      weight: 0.5 + random() * 1.95,
      phase: random() * Math.PI * 2,
      vx: 0,
      vy: 0,
    }));
    const backdrop = makeCanvas(WIDTH, HEIGHT);
    const halftone = backdrop.getContext('2d')!;
    halftone.fillStyle = ink;
    for (let y = 0; y < HEIGHT / 4; y++) {
      for (let x = 0; x < WIDTH / 4; x++) {
        const edge = Math.hypot((x - 106) / 144, (y - 66) / 97);
        const bands = Math.sin(x * 0.078 + y * 0.054);
        const density = edge * 4.7 + bands * 2.2 - 1.6;
        if (density > BAYER[y & 3][x & 3]) halftone.fillRect(x * 4, y * 4, 2, 2);
      }
    }

    let frame = 0;
    let previousTime = performance.now();
    let time = 0;
    const paint = (dt: number) => {
      time += dt;
      context.clearRect(0, 0, WIDTH, HEIGHT);
      context.drawImage(backdrop, 0, 0);
      const gust = wind.current;
      gust.force *= Math.pow(0.32, dt);
      if (gust.force < 0.01) gust.force = 0;
      type.style.transform = `translate(${gust.vx * gust.force * 0.028}px, ${gust.vy * gust.force * 0.028}px)
        skewX(${gust.spin * gust.force * 3}deg)`;
      context.fillStyle = ink;
      if (gust.force > 0.12) {
        for (let index = 0; index < 96; index++) {
          const turn = index * 0.22 + time * 3 * gust.spin;
          const radius = 26 + index * 1.75;
          ditherFlake(context, gust.x + Math.cos(turn) * radius, gust.y + Math.sin(turn) * radius * 0.7,
            1.5, gust.force * 3.5);
        }
      }
      for (const particle of particles) {
        const dx = particle.x - gust.x;
        const dy = particle.y - gust.y;
        const proximity = gust.force * Math.max(0, 1 - Math.hypot(dx, dy) / 295);
        const response = Math.min(1, dt * 5);
        const targetX = 16 + 23 * Math.sin(time * 1.4 + particle.phase)
          + (gust.vx * 2.45 - dy * gust.spin * 2.9) * proximity;
        const targetY = 12 + particle.weight * 27 + (gust.vy * 2.45 + dx * gust.spin * 2.9) * proximity;
        particle.vx += (targetX - particle.vx) * response;
        particle.vy += (targetY - particle.vy) * response;
        particle.x = (particle.x + particle.vx * dt + WIDTH) % WIDTH;
        particle.y = (particle.y + particle.vy * dt + HEIGHT) % HEIGHT;
        context.fillStyle = particle.x > 92 && particle.x < 820 && particle.y > 130 && particle.y < 415
          && particle.weight > 1.9 ? (inverted ? INK : PAPER) : ink;
        ditherFlake(context, particle.x, particle.y, particle.weight, 3.1 + proximity * 4);
      }
    };

    const animate = (now: number) => {
      frame = 0;
      paint(Math.min(0.045, (now - previousTime) / 1000));
      previousTime = now;
      if (!motion.matches || wind.current.force > 0.06) frame = window.requestAnimationFrame(animate);
    };
    const updateMotion = () => {
      window.cancelAnimationFrame(frame);
      frame = 0;
      paint(0);
      if (!motion.matches) {
        previousTime = performance.now();
        frame = window.requestAnimationFrame(animate);
      }
    };
    wake.current = () => {
      if (!frame) {
        previousTime = performance.now();
        frame = window.requestAnimationFrame(animate);
      }
    };
    updateMotion();
    motion.addEventListener('change', updateMotion);
    return () => {
      motion.removeEventListener('change', updateMotion);
      window.cancelAnimationFrame(frame);
      wake.current = undefined;
    };
  }, [inverted]);

  const gust = (x: number, y: number, dx: number, dy: number) => {
    wind.current = {
      x,
      y,
      vx: Math.max(-85, Math.min(85, dx)),
      vy: Math.max(-85, Math.min(85, dy)),
      spin: dx + dy < 0 ? -1 : 1,
      force: Math.min(1.65, 0.42 + Math.hypot(dx, dy) * 0.036),
    };
    wake.current?.();
  };

  const getPoint = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left) * WIDTH / bounds.width,
      y: (event.clientY - bounds.top) * HEIGHT / bounds.height,
    };
  };

  const beginDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || drag.current) return;
    const point = getPoint(event);
    drag.current = { ...point, id: event.pointerId };
    event.currentTarget.setPointerCapture(event.pointerId);
    gust(point.x, point.y, 8, -5);
  };

  const dragSnow = (event: PointerEvent<HTMLDivElement>) => {
    const previous = drag.current;
    if (previous?.id !== event.pointerId) return;
    const point = getPoint(event);
    gust(point.x, point.y, point.x - previous.x, point.y - previous.y);
    drag.current = { ...previous, ...point };
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id === event.pointerId) drag.current = undefined;
  };

  const keyboardGust = (event: KeyboardEvent<HTMLDivElement>) => {
    const directions: Record<string, [number, number]> = {
      ArrowUp: [0, -68],
      ArrowDown: [0, 68],
      ArrowLeft: [-68, 0],
      ArrowRight: [68, 0],
    };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    gust(WIDTH / 2, HEIGHT / 2, ...direction);
  };

  return (
    <div className="wg-spread">
      <figure className="wg-figure">
        <div className="wg-plate">
          <div className="wg-snow-stage" role="group" aria-label="Interactive snowfall dither"
            aria-describedby="wg-snow-instructions" tabIndex={0}
            onPointerDown={beginDrag} onPointerMove={dragSnow} onPointerUp={endDrag}
            onPointerCancel={endDrag} onLostPointerCapture={endDrag} onKeyDown={keyboardGust}>
            <span className="wg-plate-label">FIELD STUDY 02 · BAYER 4×4</span>
            <div className="wg-snow-type" ref={typography}>Snowfall<br />Dither Lab</div>
            <canvas ref={canvas} width={WIDTH} height={HEIGHT} className="wg-overlay" aria-hidden="true" />
            <span className="wg-snow-coordinates">66° 33′ N<br />WIND REGISTER / 24.12</span>
          </div>
        </div>
        <figcaption className="wg-caption">
          <span>FIG. 02 / WIND STUDY</span>
          <span id="wg-snow-instructions">DRAG OR USE ARROW KEYS TO MAKE A GUST</span>
        </figcaption>
      </figure>
      <section className="wg-column wg-radio" aria-labelledby="wg-radio-title">
        <p className="wg-kicker">P.04 / RADIO COLUMN</p>
        <h2 className="wg-column-title" id="wg-radio-title">Midnight<br />Edition</h2>
        <ol className="wg-dispatches">
          {dispatches.map((dispatch, index) => (
            <li key={dispatch.time}>
              <button type="button" className="wg-dispatch-button" onClick={() => onTune(index)}
                aria-label={`${playing === index ? 'Stop' : 'Play'} ${dispatch.title}`}>
                <span>{dispatch.time}</span>
                <strong>{dispatch.title}</strong>
                <span>{playing === index ? '■ STOP' : '▶ PLAY'}</span>
              </button>
              <p>{dispatch.copy}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
