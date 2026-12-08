import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { cities, paintRadarPlate, paintRadarSignals, type RadarCity } from './radarDrawing';

type RadarProps = {
  rpm: number;
  gain: number;
  aurora: boolean;
  active: boolean;
  onPing: () => void;
  onSelect: () => void;
};

export function Radar(props: RadarProps) {
  const [selected, setSelected] = useState<RadarCity>(cities[2]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const settings = useRef(props);

  useEffect(() => {
    settings.current = props;
  }, [props]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    const plate = document.createElement('canvas');
    const plateContext = plate.getContext('2d');
    if (!canvas || !context || !plateContext) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let width = 0;
    let height = 0;
    let radius = 0;
    let last = 0;
    let time = 0;
    const revolution = Math.PI * 2;
    let angle = -Math.PI * 0.29;

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = bounds.width;
      height = bounds.height;
      radius = Math.min(width, height) * 0.414;
      plate.width = canvas.width = Math.round(width * dpr);
      plate.height = canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      plateContext.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintRadarPlate(plateContext, width, height, radius);
    };

    const render = (now: number) => {
      frame = requestAnimationFrame(render);
      if (!radius || (motion.matches && now - last < 120)) return;
      const delta = last ? Math.min((now - last) / 1000, 0.16) : 0;
      last = now;
      time += delta;

      const { rpm, gain, aurora, active, onPing } = settings.current;
      if (active) {
        angle += (rpm * revolution * delta) / 60;
        if (angle >= revolution) {
          angle %= revolution;
          onPing();
        }
      }

      context.drawImage(plate, 0, 0, width, height);
      paintRadarSignals(context, width, height, radius, {
        angle: motion.matches ? -Math.PI * 0.29 : angle,
        time: motion.matches ? 0 : time,
        enabled: active,
        aurora,
        frequency: rpm,
        gain,
      });
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    frame = requestAnimationFrame(render);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      <div className="a94-monitor">
        <div className="a94-tube">
          <canvas ref={canvasRef} aria-hidden="true" />
          <div className="a94-glass" aria-hidden="true" />
          <div className="a94-scope-id" aria-hidden="true">NPA–04 <span>POLAR SCOPE</span></div>
          <div className="a94-scope-range" aria-hidden="true">RNG <span>8,000 KM</span></div>
          <div className="a94-scope-transponder" aria-hidden="true"><i /> SLEIGH 01</div>
          {cities.map((city) => (
            <button
              key={city.code}
              type="button"
              className="a94-blip"
              style={{ '--city-x': city.x, '--city-y': city.y } as CSSProperties}
              aria-label={`Read ${city.name} dispatch`}
              aria-pressed={selected === city}
              onClick={() => {
                setSelected(city);
                props.onSelect();
              }}
            >
              <span className="a94-blip-dot" />
              <span className="a94-blip-code">{city.code}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="a94-city-report" aria-live="polite" aria-atomic="true">
        <div className="a94-city-id">
          <span className="a94-crosshair" aria-hidden="true">⊕</span>
          <div><strong>{selected.name}</strong><span>{selected.weather}</span></div>
        </div>
        <p>{selected.report}</p>
      </div>
    </>
  );
}
