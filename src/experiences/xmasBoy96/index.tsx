import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import type { ExperienceProps } from '../types';
import { PocketAudio } from './audio';
import { gameFactories } from './games';
import { CartridgeLabel, DpadPlate, Internals, SlotGuide } from './Hardware';
import { cartridges, type Cartridge, type Control, type Game } from './model';
import { frost, ink, LCD_HEIGHT, LCD_WIDTH, letters, rect, red, snow, titleScreen } from './pixels';
import './styles.css';

const initialCartridges: Cartridge[] = ['snowman', 'carol', 'gift'];
const konami: Control[] = ['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right', 'b', 'a'];
const keymap: Partial<Record<string, Control>> = {
  arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down',
  arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right',
  z: 'a', j: 'a', ' ': 'a', x: 'b', k: 'b', enter: 'start', shift: 'select',
};
const controlLabels: Record<Control, string> = {
  up: 'Up', down: 'Down', left: 'Left', right: 'Right',
  a: 'A', b: 'B', start: 'Start', select: 'Select',
};
const keyShortcuts: Record<Control, string> = {
  up: 'ArrowUp W', down: 'ArrowDown S', left: 'ArrowLeft A', right: 'ArrowRight D',
  a: 'Z J Space', b: 'X K', start: 'Enter', select: 'Shift',
};

interface DragOrigin {
  id: Cartridge;
  pointer: number;
  x: number;
  y: number;
  width: number;
  offsetX: number;
  offsetY: number;
  moved: boolean;
}

interface DragImage {
  id: Cartridge;
  x: number;
  y: number;
  width: number;
  snap: boolean;
}

function bootScreen(ctx: CanvasRenderingContext2D, elapsed: number, cartridge: Cartridge) {
  rect(ctx, elapsed % 0.21 < 0.035 && elapsed < 0.35 ? frost : snow, 0, 0, LCD_WIDTH, LCD_HEIGHT);
  const y = Math.min(60, Math.floor(elapsed * 160) - 13);
  letters(ctx, "XMAS BOY '96", LCD_WIDTH / 2, y, ink, 2, true);
  if (elapsed > 0.42) {
    rect(ctx, red, 53, 78, 54, 2);
    letters(ctx, `${cartridges[cartridge].number} · ${cartridges[cartridge].name}`, 80, 87, ink, 1, true);
  }
}

function downloadPostcard(canvas: HTMLCanvasElement, label: string, fileName: string) {
  const card = document.createElement('canvas');
  card.width = 184 * 4;
  card.height = 199 * 4;
  const ctx = card.getContext('2d');
  if (!ctx) return false;
  ctx.scale(4, 4);
  ctx.imageSmoothingEnabled = false;
  rect(ctx, '#d7d2c4', 0, 0, 184, 199);
  rect(ctx, '#f3efe3', 2, 2, 180, 195);
  letters(ctx, "XMAS BOY '96", 12, 9, ink);
  letters(ctx, 'DEC 24 1996', 130, 9, ink);
  rect(ctx, ink, 10, 18, 164, 148);
  ctx.drawImage(canvas, 12, 20);
  rect(ctx, red, 12, 173, 3, 10);
  letters(ctx, label, 19, 173, ink, 2);
  letters(ctx, 'WINTER EDITION', 117, 187, ink);
  const link = document.createElement('a');
  link.download = fileName;
  link.href = card.toDataURL('image/png');
  document.body.append(link);
  link.click();
  link.remove();
  return true;
}

const XmasBoy96Experience: React.FC<ExperienceProps> = ({ onBack }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const slot = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const audio = useRef<PocketAudio | null>(null);
  const game = useRef<Game | null>(null);
  const gameId = useRef<Cartridge | null>(null);
  const bootStarted = useRef(0);
  const sequence = useRef<Control[]>([]);
  const secretFound = useRef(false);
  const sources = useRef(new Map<string, Control>());
  const held = useRef(new Set<Control>());
  const dragOrigin = useRef<DragOrigin | null>(null);
  const lastTap = useRef<{ id: Cartridge; time: number } | null>(null);
  const [inserted, setInserted] = useState<Cartridge | null>(null);
  const [secret, setSecret] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [cardReady, setCardReady] = useState(false);
  const [pressed, setPressed] = useState<ReadonlySet<Control>>(() => new Set());
  const [drag, setDrag] = useState<DragImage | null>(null);
  const [status, setStatus] = useState('');
  const [slotMotion, setSlotMotion] = useState(0);

  const insert = useCallback((id: Cartridge) => {
    const speaker = audio.current;
    if (!speaker) return;
    speaker.wake();
    speaker.insert();
    game.current = gameFactories[id](speaker);
    gameId.current = id;
    bootStarted.current = performance.now();
    sequence.current = [];
    setInserted(id);
    setSlotMotion((motion) => motion + 1);
    setCardReady(false);
    setStatus(`${cartridges[id].name} inserted`);
  }, []);

  const eject = () => {
    if (!gameId.current) {
      setStatus('Drag a cartridge into the slot or press Start');
      return;
    }
    audio.current?.wake();
    audio.current?.click();
    game.current = null;
    gameId.current = null;
    sequence.current = [];
    setInserted(null);
    setCardReady(false);
    setStatus('Cartridge ejected. Title screen');
  };

  const pressGame = useCallback((control: Control, repeat = false) => {
    if (game.current) {
      if (performance.now() - bootStarted.current < 890) return;
      game.current.press(control);
      setCardReady(Boolean(game.current.cardReady));
      return;
    }
    if (repeat) return;
    if (control === 'start') {
      insert('snowman');
      return;
    }
    if (secretFound.current) return;
    sequence.current = [...sequence.current.slice(-9), control];
    if (sequence.current.length === konami.length && konami.every((key, index) => sequence.current[index] === key)) {
      secretFound.current = true;
      setSecret(true);
      setStatus('Secret cartridge unlocked. 04 Starlight');
      audio.current?.reward();
    }
  }, [insert]);

  const release = useCallback((source: string) => {
    if (!sources.current.delete(source)) return;
    held.current = new Set(sources.current.values());
    setPressed(held.current);
  }, []);

  const clearControls = useCallback(() => {
    sources.current.clear();
    held.current = new Set();
    setPressed(held.current);
  }, []);

  const press = useCallback((control: Control, source: string, repeat = false) => {
    if (dialog.current?.open) return;
    if (repeat) {
      if (source && sources.current.has(source) && ['up', 'down', 'left', 'right'].includes(control)) pressGame(control, true);
      return;
    }
    if (sources.current.has(source)) return;
    sources.current.set(source, control);
    held.current = new Set(sources.current.values());
    setPressed(held.current);
    audio.current?.wake();
    audio.current?.click();
    pressGame(control);
  }, [pressGame]);

  useEffect(() => {
    const speaker = new PocketAudio();
    audio.current = speaker;
    const ctx = canvas.current?.getContext('2d', { alpha: false });
    if (!ctx) return () => { speaker.dispose(); audio.current = null; };
    ctx.imageSmoothingEnabled = false;
    let frame = 0;
    let last = performance.now();
    const origin = last;
    let wasPaused = false;
    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      const time = (now - origin) / 1000;
      last = now;
      const paused = Boolean(dialog.current?.open);
      if (!paused) {
        const cartridge = gameId.current;
        if (game.current && cartridge) {
          const elapsed = (now - bootStarted.current) / 1000;
          if (elapsed < 0.89) {
            bootScreen(ctx, elapsed, cartridge);
          } else {
            if (!wasPaused) game.current.update?.(dt, held.current);
            game.current.draw(ctx, time);
          }
        } else {
          titleScreen(ctx, time);
        }
      }
      wasPaused = paused;
      frame = requestAnimationFrame(draw);
    };
    titleScreen(ctx, 0);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      speaker.dispose();
      audio.current = null;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || dialog.current?.open) return;
      if ((event.key === 'Enter' || event.key === ' ') && event.target instanceof Element
        && event.target.matches('button:focus-visible, a:focus-visible')) return;
      const control = keymap[event.key.toLowerCase()];
      if (!control) return;
      event.preventDefault();
      press(control, `key-${event.code || event.key}`, event.repeat);
    };
    const onKeyUp = (event: KeyboardEvent) => release(`key-${event.code || event.key}`);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearControls);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearControls);
    };
  }, [clearControls, press, release]);

  const nearSlot = (x: number, y: number) => {
    const area = slot.current?.getBoundingClientRect();
    return Boolean(area && x >= area.left - 34 && x <= area.right + 34 && y >= area.top - 36 && y <= area.bottom + 58);
  };

  const beginDrag = (event: PointerEvent<HTMLButtonElement>, id: Cartridge) => {
    if (event.button !== 0 || dragOrigin.current) return;
    const area = event.currentTarget.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragOrigin.current = {
      id, pointer: event.pointerId, x: event.clientX, y: event.clientY,
      width: area.width, offsetX: event.clientX - area.left, offsetY: event.clientY - area.top, moved: false,
    };
  };

  const moveDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const origin = dragOrigin.current;
    if (!origin || origin.pointer !== event.pointerId) return;
    if (!origin.moved && Math.hypot(event.clientX - origin.x, event.clientY - origin.y) < 7) return;
    origin.moved = true;
    const snap = nearSlot(event.clientX, event.clientY);
    const area = snap ? slot.current?.getBoundingClientRect() : undefined;
    setDrag({
      id: origin.id, width: origin.width, snap,
      x: area ? area.left + (area.width - origin.width) / 2 : event.clientX - origin.offsetX,
      y: area ? area.top - origin.width * 0.76 : event.clientY - origin.offsetY,
    });
  };

  const endDrag = (event: PointerEvent<HTMLButtonElement>, cancelled = false) => {
    const origin = dragOrigin.current;
    if (!origin || origin.pointer !== event.pointerId) return;
    dragOrigin.current = null;
    setDrag(null);
    if (cancelled || origin.moved) {
      lastTap.current = null;
      if (!cancelled && nearSlot(event.clientX, event.clientY)) insert(origin.id);
      return;
    }
    const now = performance.now();
    if (lastTap.current?.id === origin.id && now - lastTap.current.time < 460) {
      lastTap.current = null;
      insert(origin.id);
      return;
    }
    lastTap.current = { id: origin.id, time: now };
  };

  const download = (holiday = false) => {
    if (!canvas.current) return;
    const label = holiday ? 'HAPPY HOLIDAYS' : inserted ? cartridges[inserted].name : 'CHRISTMAS EVE';
    const file = holiday ? 'snowman-holiday-card' : inserted ?? 'christmas-eve';
    if (downloadPostcard(canvas.current, label, `xmas-boy-96-${file}.png`)) setStatus('Postcard PNG downloaded');
  };

  const hardwareButton = (control: Control, className: string, content?: ReactNode) => (
    <button
      type="button"
      className={`xb-control ${className}`}
      aria-label={controlLabels[control]}
      aria-keyshortcuts={keyShortcuts[control]}
      data-pressed={pressed.has(control)}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        press(control, `pointer-${event.pointerId}`);
      }}
      onPointerUp={(event) => release(`pointer-${event.pointerId}`)}
      onPointerCancel={(event) => release(`pointer-${event.pointerId}`)}
      onLostPointerCapture={(event) => release(`pointer-${event.pointerId}`)}
      onClick={(event) => {
        if (event.detail !== 0) return;
        press(control, 'activation');
        release('activation');
      }}
    >
      {content}
    </button>
  );

  return (
    <main className="xb-experience">
      <header className="xb-header">
        <div className="xb-brand">
          <a className="xb-hub" href="#/" onClick={(event) => { event.preventDefault(); onBack(); }}>← HUB</a>
          <h1>XMAS BOY &apos;96</h1>
        </div>
        <nav className="xb-nav" aria-label="Handheld tools">
          <button type="button" aria-pressed={soundOn} onClick={() => {
            audio.current?.setEnabled(!soundOn);
            setSoundOn(!soundOn);
            if (!soundOn) audio.current?.click();
          }}>SOUND <span className="xb-sound-dot" aria-hidden="true" /></button>
          <button type="button" onClick={() => { clearControls(); dialog.current?.showModal(); }}>MANUAL</button>
          <button type="button" onClick={() => download()}>SHARE</button>
        </nav>
      </header>

      <div className="xb-desk">
        <section className="xb-handheld" aria-label="XMAS BOY '96 handheld">
          <div className="xb-console">
            <div className="xb-shell">
              <Internals />
              <span className="xb-frost" aria-hidden="true" />
            </div>
            <button type="button" ref={slot} className="xb-slot" data-snap={drag?.snap ?? false} onClick={eject}
              aria-label={inserted ? `Eject ${cartridges[inserted].name}` : 'Empty cartridge slot'}
              title={inserted ? 'Eject cartridge' : 'Cartridge slot'}>
              {inserted && <span key={slotMotion} className="xb-seated" data-cartridge={inserted} aria-hidden="true">{cartridges[inserted].number} {cartridges[inserted].name}</span>}
            </button>
            <div className="xb-bezel">
              <div className="xb-power" aria-hidden="true"><i /><span>POWER</span></div>
              <div className="xb-lcd">
                <canvas width={LCD_WIDTH} height={LCD_HEIGHT} ref={canvas} aria-label={inserted ? `${cartridges[inserted].name} LCD` : 'Snowy Christmas Eve title screen. Press Start to play.'} />
              </div>
              <span className="xb-bezel-print" aria-hidden="true">DOT MATRIX DISPLAY</span>
            </div>
            <div className="xb-dpad" data-up={pressed.has('up')} data-down={pressed.has('down')}
              data-left={pressed.has('left')} data-right={pressed.has('right')} role="group" aria-label="Directional pad">
              <DpadPlate />
              {hardwareButton('up', 'xb-up')}
              {hardwareButton('left', 'xb-left')}
              {hardwareButton('right', 'xb-right')}
              {hardwareButton('down', 'xb-down')}
            </div>
            <div className="xb-actions" role="group" aria-label="Action buttons">
              {hardwareButton('b', 'xb-b', <><i /><span>B</span></>)}
              {hardwareButton('a', 'xb-a', <><i /><span>A</span></>)}
            </div>
            <div className="xb-system" role="group" aria-label="System buttons">
              {hardwareButton('select', 'xb-select', <><i /><span>SELECT</span></>)}
              {hardwareButton('start', 'xb-start', <><i /><span>START</span></>)}
            </div>
            <div className="xb-speaker" aria-hidden="true"><div>{Array.from({ length: 19 }, (_, i) => <i key={i} />)}</div></div>
          </div>
          {cardReady && <button className="xb-save" type="button" onClick={() => download(true)}>↓ SAVE PNG</button>}
        </section>

        <section className="xb-dock" aria-label="Game cartridges">
          <div className="xb-guide"><span>DRAG CARTRIDGE INTO SLOT</span><SlotGuide /></div>
          <div className="xb-cartridges">
            {(secret ? [...initialCartridges, 'starlight' as const] : initialCartridges).map((id) => (
              <button
                type="button" className="xb-cartridge" key={id} data-cartridge={id}
                data-inserted={inserted === id} data-dragging={drag?.id === id}
                aria-label={`${cartridges[id].number} ${cartridges[id].name}${inserted === id ? ', inserted' : ''}`}
                title={`Double-click to load ${cartridges[id].name}`}
                onPointerDown={(event) => beginDrag(event, id)}
                onPointerMove={moveDrag}
                onPointerUp={(event) => endDrag(event)}
                onPointerCancel={(event) => endDrag(event, true)}
                onLostPointerCapture={(event) => endDrag(event, true)}
                onClick={(event) => { if (event.detail === 0) insert(id); }}
              >
                <span className="xb-grip" aria-hidden="true" />
                <CartridgeLabel cartridge={id} />
                <span className="xb-cart-arrow" aria-hidden="true" />
              </button>
            ))}
          </div>
          <p className="xb-dock-note">Double-click or double-tap to load{inserted && <> <span>·</span> Click slot to eject</>}</p>
        </section>
      </div>

      {drag && (
        <div className="xb-cartridge xb-drag-image" data-cartridge={drag.id} data-snap={drag.snap}
          style={{ left: drag.x, top: drag.y, width: drag.width }} aria-hidden="true">
          <span className="xb-grip" />
          <CartridgeLabel cartridge={drag.id} />
          <span className="xb-cart-arrow" />
        </div>
      )}
      <p className="xb-sr" role="status">{status}</p>

      <dialog className="xb-manual" ref={dialog} aria-labelledby="xb-manual-title" onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}>
        <div className="xb-booklet">
          <section className="xb-manual-page">
            <div className="xb-manual-mark">WINTER EDITION / DEC 1996</div>
            <h2 id="xb-manual-title">XMAS BOY &apos;96</h2>
            <p className="xb-manual-subtitle">Instruction booklet</p>
            <p>Drag a cartridge into the top slot or double-click or double-tap it to load. Click the slot to eject. START on the title screen loads Snowman.</p>
            <dl className="xb-keys">
              <dt>D-PAD</dt><dd>Arrows / WASD</dd>
              <dt>A</dt><dd>Z / J / Space</dd>
              <dt>B</dt><dd>X / K</dd>
              <dt>START</dt><dd>Enter</dd>
              <dt>SELECT</dt><dd>Shift</dd>
            </dl>
            <p className="xb-manual-hint">A note in the margin reads “↑ ↑ ↓ ↓ …”. Some old codes work on Christmas Eve.</p>
          </section>
          <section className="xb-manual-page">
            <form method="dialog"><button className="xb-manual-close" aria-label="Close manual" autoFocus>×</button></form>
            {initialCartridges.map((id) => (
              <div className="xb-manual-game" key={id}>
                <h3>{cartridges[id].number} {cartridges[id].name}</h3>
                <p>{id === 'snowman' ? 'Up and Down choose a part. Left and Right or A and B change its style. SELECT resets the part. START frames your card for SAVE PNG.'
                  : id === 'carol' ? 'Move to a step and toggle it with A. B plays a fill. SELECT cycles songs, and START plays or stops. In the tempo row, A speeds up and B slows down.'
                    : 'Press START to fly. Steer with the D-pad and drop presents with A. Aim just ahead of a chimney and keep delivering to build a combo.'}</p>
              </div>
            ))}
            {secret && <div className="xb-manual-game"><h3>04 STARLIGHT</h3><p>Move the sight with the D-pad. A fires, B clears, SELECT changes the aurora, and START launches the finale.</p></div>}
            <p className="xb-manual-hint">SHARE prints the current LCD frame as a PNG postcard.</p>
          </section>
        </div>
      </dialog>
    </main>
  );
};

export default XmasBoy96Experience;
