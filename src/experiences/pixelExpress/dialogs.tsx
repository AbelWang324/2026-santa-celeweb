import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { cocoaCup, TOPPINGS, type Topping } from './animation';
import { ornamentSprite } from './art';
import { EMPTY_SPRITE, GIFTS, PALETTE, PRESETS, type Ornament } from './world';

type DialogProps = { title: string; caption: string; onClose: () => void; children: ReactNode; className?: string };

export function Dialog({ title, caption, onClose, children, className = '' }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const label = useId();
  useLayoutEffect(() => {
    const node = ref.current;
    node?.showModal();
    return () => { if (node?.open) node.close(); };
  }, []);

  return (
    <dialog
      className={`pxe-dialog ${className}`}
      ref={ref}
      aria-labelledby={label}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onClose();
        }
      }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="pxe-dialog-content">
        <header className="pxe-dialog-heading">
          <div>
            <p className="pxe-caption">{caption}</p>
            <h2 id={label}>{title}</h2>
          </div>
          <button type="button" className="pxe-icon" onClick={onClose} aria-label="Close dialog">×</button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

type Brush = 'pencil' | 'eraser';
const COLOR_NAMES = [
  'Cream', 'Snow white', 'Ice blue', 'Periwinkle', 'Indigo', 'Chestnut', 'Honey', 'Gold',
  'Coral', 'Vermilion', 'Cranberry', 'Rose', 'Lavender', 'Mint', 'Spruce', 'Evergreen',
];

export function OrnamentStudio({ onClose, onHang, onRead }: { onClose: () => void; onHang: (pixels: number[], note: string) => void; onRead: () => void }) {
  const [pixels, setPixels] = useState(EMPTY_SPRITE);
  const [selected, setSelected] = useState(9);
  const [brush, setBrush] = useState<Brush>('pencil');
  const [mirror, setMirror] = useState(false);
  const [note, setNote] = useState('');
  const [cursor, setCursor] = useState({ x: 7, y: 7 });
  const canvas = useRef<HTMLCanvasElement>(null);
  const stroke = useRef<{ pointer: number; x: number; y: number } | null>(null);

  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 16, 16);
    ornamentSprite(ctx, pixels, 0, 0);
  }, [pixels]);

  function draw(from: { x: number; y: number }, to = from) {
    const value = brush === 'eraser' ? -1 : selected;
    const steps = Math.max(1, Math.abs(to.x - from.x), Math.abs(to.y - from.y));
    setPixels((previous) => {
      const next = [...previous];
      for (let i = 0; i <= steps; i++) {
        const x = Math.round(from.x + (to.x - from.x) * i / steps);
        const y = Math.round(from.y + (to.y - from.y) * i / steps);
        next[y * 16 + x] = value;
        if (mirror) next[y * 16 + 15 - x] = value;
      }
      return next;
    });
  }

  function gridPoint(event: PointerEvent<HTMLCanvasElement>) {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const axis = (offset: number, size: number) => Math.min(15, Math.max(0, Math.floor(offset / size * 16)));
    return { x: axis(event.clientX - left, width), y: axis(event.clientY - top, height) };
  }

  function keyboardDraw(event: KeyboardEvent<HTMLCanvasElement>) {
    const offsets: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const offset = offsets[event.key];
    if (!offset && event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    if (!offset) draw(cursor);
    else setCursor({ x: Math.min(15, Math.max(0, cursor.x + offset[0])), y: Math.min(15, Math.max(0, cursor.y + offset[1])) });
  }

  return (
    <Dialog title="Ornament studio" caption="THE WISHING TREE" onClose={onClose} className="pxe-studio">
      <div className="pxe-studio-workbench">
        <div className="pxe-grid-frame">
          <div className="pxe-pixel-grid">
            <canvas
              ref={canvas}
              width={16}
              height={16}
              tabIndex={0}
              aria-label={`16 by 16 pixel editor. Cell ${cursor.x + 1}, ${cursor.y + 1}. Use arrows and Space to paint.`}
              onKeyDown={keyboardDraw}
              onPointerDown={(event) => {
                if (event.button !== 0 || stroke.current) return;
                event.preventDefault();
                event.currentTarget.setPointerCapture(event.pointerId);
                const point = gridPoint(event);
                stroke.current = { ...point, pointer: event.pointerId };
                setCursor(point);
                draw(point);
              }}
              onPointerMove={(event) => {
                if (stroke.current?.pointer !== event.pointerId) return;
                const point = gridPoint(event);
                if (point.x === stroke.current.x && point.y === stroke.current.y) return;
                draw(stroke.current, point);
                stroke.current = { ...point, pointer: event.pointerId };
                setCursor(point);
              }}
              onLostPointerCapture={(event) => { if (stroke.current?.pointer === event.pointerId) stroke.current = null; }}
            />
            <span className="pxe-cell-cursor" style={{ left: `${cursor.x * 6.25}%`, top: `${cursor.y * 6.25}%` }} />
          </div>
          <span className="pxe-grid-size">16 × 16</span>
        </div>
        <div className="pxe-studio-tools">
          <div className="pxe-tool-buttons" aria-label="Drawing tools" role="group">
            <button type="button" aria-pressed={brush === 'pencil'} onClick={() => setBrush('pencil')}>Pencil</button>
            <button type="button" aria-pressed={brush === 'eraser'} onClick={() => setBrush('eraser')}>Eraser</button>
            <button type="button" aria-pressed={mirror} onClick={() => setMirror(!mirror)}>Mirror</button>
            <button type="button" onClick={() => setPixels(EMPTY_SPRITE())}>Clear</button>
          </div>
          <div className="pxe-swatches" aria-label="Ornament colors" role="group">
            {PALETTE.map((color, i) => <button
              key={color} type="button" aria-label={COLOR_NAMES[i]} title={COLOR_NAMES[i]}
              style={{ backgroundColor: color }} aria-pressed={i === selected && brush === 'pencil'}
              onClick={() => { setSelected(i); setBrush('pencil'); }}
            />)}
          </div>
          <div className="pxe-presets" aria-label="Ornament presets" role="group">
            {PRESETS.map((preset) => <button
              key={preset.name} type="button" aria-label={`Use ${preset.name} preset`} title={preset.name}
              onClick={() => setPixels([...preset.pixels])}
            ><OrnamentImage pixels={preset.pixels} /></button>)}
          </div>
        </div>
      </div>
      <label className="pxe-note">
        <span>Leave a winter wish <small>{note.length}/96</small></span>
        <input value={note} onChange={(event) => setNote(event.target.value)} maxLength={96} placeholder="A little warmth for the longest night…" />
      </label>
      <button className="pxe-primary" type="button" disabled={pixels.every((color) => color < 0)} onClick={() => onHang(pixels, note.trim())}>
        Hang on tree
      </button>
      <button className="pxe-read-wishes" type="button" onClick={onRead}>Read tree wishes</button>
    </Dialog>
  );
}

function OrnamentImage({ pixels }: { pixels: number[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 16, 16);
    ornamentSprite(ctx, pixels, 0, 0);
  }, [pixels]);
  return <canvas width={16} height={16} ref={ref} aria-hidden="true" />;
}

export function TreeWish({ ornament, position, total, onPage, onDraw, onClose }: {
  ornament: Ornament;
  position: number;
  total: number;
  onPage: (offset: number) => void;
  onDraw: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog title="A wish on the tree" caption="THE WISHING TREE" onClose={onClose} className="pxe-wish">
      <div className="pxe-wish-sprite"><OrnamentImage pixels={ornament.pixels} /></div>
      {ornament.note && <blockquote>{ornament.note}</blockquote>}
      <div className="pxe-pager">
        <button type="button" onClick={() => onPage(-1)} aria-label="Previous ornament">←</button>
        <span>{position + 1} / {total}</span>
        <button type="button" onClick={() => onPage(1)} aria-label="Next ornament">→</button>
      </div>
      <button type="button" className="pxe-primary" onClick={onDraw}>Draw an ornament</button>
    </Dialog>
  );
}

export function CocoaBar({ onClose, onDrink, onBrew }: { onClose: () => void; onDrink: () => void; onBrew: () => void }) {
  const [toppings, setToppings] = useState<Topping[]>([]);
  const [brewed, setBrewed] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    let frame = 0;
    function draw(timestamp: number) {
      if (!ctx) return;
      cocoaCup(ctx, timestamp / 1000, toppings, brewed);
      if (brewed) frame = requestAnimationFrame(draw);
    }
    draw(performance.now());
    return () => cancelAnimationFrame(frame);
  }, [toppings, brewed]);

  return (
    <Dialog title="Hot cocoa" caption="COCOA COTTAGE" onClose={onClose} className="pxe-cocoa">
      <canvas ref={ref} width={110} height={76} aria-label={brewed ? 'Steaming mug of cocoa' : 'Cocoa mug'} role="img" />
      <div className="pxe-toppings" role="group" aria-label="Cocoa toppings">
        {TOPPINGS.map((topping) => <button
          key={topping} type="button" aria-pressed={toppings.includes(topping)}
          onClick={() => setToppings((previous) => previous.includes(topping) ? previous.filter((item) => item !== topping) : [...previous, topping])}
        >{topping}</button>)}
      </div>
      <button type="button" className="pxe-primary" onClick={() => {
        if (brewed) onDrink();
        else { setBrewed(true); onBrew(); }
      }}>{brewed ? 'Drink cocoa' : 'Brew cocoa'}</button>
    </Dialog>
  );
}

export function GiftJournal({ gifts, onClose, onReplay }: { gifts: Set<number>; onClose: () => void; onReplay: () => void }) {
  return (
    <Dialog title="Winter gifts" caption={`${String(gifts.size).padStart(2, '0')} / ${GIFTS.length} FOUND`} onClose={onClose} className="pxe-journal">
      <ol>
        {GIFTS.map(({ title, color, message }, i) => <li key={title}>
          <span className={`pxe-gift-icon ${gifts.has(i) ? '' : 'pxe-unfound'}`} style={{ color: gifts.has(i) ? color : undefined }} aria-hidden="true" />
          <div>{gifts.has(i) ? <><strong>{title}</strong><p>{message}</p></> : <span className="pxe-hidden-gift">Hidden in the snow</span>}</div>
        </li>)}
      </ol>
      {gifts.size === GIFTS.length && <button className="pxe-primary" type="button" onClick={onReplay}>Watch the lights again</button>}
    </Dialog>
  );
}
