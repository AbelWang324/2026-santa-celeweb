import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';

interface DialProps {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  metal?: boolean;
  onChange: (value: number) => void;
}

const ticks = Array.from({ length: 25 }, (_, index) => -135 + index * 11.25);

export function RotaryDial({ label, value, unit, min, max, metal, onChange }: DialProps) {
  const control = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointer: number; x: number; y: number; value: number } | null>(null);
  const angle = -135 + ((value - min) / (max - min)) * 270;

  function setValue(next: number) {
    const bounded = Math.min(max, Math.max(min, Math.round(next)));
    if (bounded !== value) onChange(bounded);
  }

  useEffect(() => {
    const dial = control.current;
    if (!dial) return;
    const wheel = (event: WheelEvent) => {
      if (!event.deltaY || event.ctrlKey) return;
      event.preventDefault();
      const step = Math.max(1, Math.round((max - min) / 24));
      const next = Math.min(max, Math.max(min, value - step * Math.sign(event.deltaY)));
      if (next !== value) onChange(next);
    };
    dial.addEventListener('wheel', wheel, { passive: false });
    return () => dial.removeEventListener('wheel', wheel);
  }, [value, min, max, onChange]);

  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = Math.max(1, Math.round((max - min) / 24));
    const values: Record<string, number> = {
      ArrowUp: value + step, ArrowRight: value + step,
      ArrowDown: value - step, ArrowLeft: value - step,
      PageUp: value + step * 4, PageDown: value - step * 4,
      Home: min, End: max,
    };
    if (!(event.key in values)) return;
    event.preventDefault();
    setValue(values[event.key]);
  }

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || drag.current) return;
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, value };
  }

  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.pointer !== event.pointerId) return;
    const travel = (event.clientX - start.x) * 0.63 + start.y - event.clientY;
    setValue(start.value + travel * (max - min) / 138);
  }

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointer === event.pointerId) drag.current = null;
  };

  return (
    <div className="a94-dial-unit">
      <div
        className={`a94-dial${metal ? ' a94-dial-metal' : ''}`}
        ref={control}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`${value} ${unit}`}
        style={{ '--dial-turn': `${angle}deg` } as CSSProperties}
        onKeyDown={keyDown}
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
      >
        <div className="a94-dial-ticks" aria-hidden="true">
          {ticks.map((tick, index) => <i key={tick} data-major={index % 6 === 0} style={{ rotate: `${tick}deg` }} />)}
        </div>
        <div className="a94-knob"><div className="a94-knob-face"><i /></div></div>
      </div>
      <div className="a94-dial-caption" aria-hidden="true">
        <strong>{String(value).padStart(2, '0')} <small>{unit}</small></strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

export function Rocker({ label, enabled, onChange }: { label: string; enabled: boolean; onChange: () => void }) {
  return (
    <button className="a94-rocker" type="button" role="switch" aria-checked={enabled} onClick={onChange}>
      <span>{label}</span>
      <span className="a94-switch-housing" aria-hidden="true"><i /></span>
      <span className="a94-lamp" aria-hidden="true" />
    </button>
  );
}

export function Snow({ gain }: { gain: number }) {
  return (
    <div className="a94-snow" aria-hidden="true">
      {Array.from({ length: Math.floor(gain / 2.4) }, (_, index) => (
        <i key={index} style={{
          '--flake-x': `${(index * 37.73) % 100}%`,
          '--flake-size': `${1.3 + (index % 5) * 0.68}px`,
          '--flake-time': `${10 + (index * 7) % 13}s`,
          '--flake-phase': `${-(index * 2.71) % 22}s`,
          '--flake-wind': `${28 + (index * 31) % 110}px`,
          '--flake-opacity': 0.34 + (index % 5) * 0.12,
        } as CSSProperties} />
      ))}
    </div>
  );
}
