import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ExperienceProps } from '../types';
import { CocoaBar, GiftJournal, OrnamentStudio, TreeWish } from './dialogs';
import { clickedLandmark, TownGame } from './game';
import { TRACK_NAMES } from './music';
import { distance, GIFTS, LANDMARKS, POSTCARDS, readGifts, readWishes, saveGifts, saveWishes, STARTERS,
  WISHES_PER_PAGE, type Direction, type Interaction, type Ornament } from './world';
import './pixelExpress.css';

type Panel = 'studio' | 'wish' | 'cocoa' | 'gifts' | 'ride';
const MOVEMENT_KEYS: Record<string, Direction> = {
  w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down',
  a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right',
};
const DIRECTIONS = [['up', '↑'], ['left', '←'], ['down', '↓'], ['right', '→']] as const;

const PixelExpressExperience: React.FC<ExperienceProps> = ({ onBack }) => {
  const scene = useRef<HTMLCanvasElement>(null);
  const meter = useRef<HTMLCanvasElement>(null);
  const prompt = useRef<HTMLButtonElement>(null);
  const exitTram = useRef<HTMLButtonElement>(null);
  const game = useRef<TownGame | null>(null);
  const [gifts, setGifts] = useState(readGifts);
  const [wishes, setWishes] = useState(readWishes);
  const [treePage, setTreePage] = useState(0);
  const [wishId, setWishId] = useState<string>(STARTERS[0].id);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [hint, setHint] = useState<Interaction | null>(null);
  const [toast, setToast] = useState<{ title: string; message: string; celebration?: boolean } | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [track, setTrack] = useState(0);
  const [postcard, setPostcard] = useState(0);
  const [canvasAvailable, setCanvasAvailable] = useState(true);

  useLayoutEffect(() => {
    const canvas = scene.current;
    const ctx = canvas?.getContext('2d', { alpha: false });
    if (!canvas || !ctx) {
      setCanvasAvailable(false);
      return;
    }
    const town = new TownGame(canvas, ctx, meter.current?.getContext('2d') ?? null, gifts, setHint, () => prompt.current);
    game.current = town;
    return () => {
      town.dispose();
      game.current = null;
    };
  }, []);

  useLayoutEffect(() => { game.current?.setWishes(wishes, treePage); }, [wishes, treePage]);
  useLayoutEffect(() => { game.current?.setGifts(gifts); }, [gifts]);
  useLayoutEffect(() => {
    game.current?.setMode(panel === 'ride' ? 'ride' : panel ? 'paused' : 'town');
  }, [panel]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), toast.celebration ? 6300 : 4050);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (panel !== 'ride') return;
    exitTram.current?.focus();
    const timer = window.setInterval(() => setPostcard((previous) => (previous + 1) % POSTCARDS.length), 7400);
    return () => window.clearInterval(timer);
  }, [panel]);

  function collectGift(index: number) {
    if (gifts.has(index)) return;
    const next = new Set([...gifts, ...readGifts(), index]);
    const saved = saveGifts(next);
    setGifts(next);
    const gift = GIFTS[index];
    const complete = next.size === GIFTS.length;
    const message = complete ? `${gift.message} All twelve gifts are home. Look up!` : gift.message;
    setToast({ title: gift.title, message: saved ? message : `${message} This gift is saved for this visit.`, celebration: complete });
    game.current?.sound.chime(complete ? 'final' : 'gift');
    if (complete) game.current?.celebrate();
  }

  function interact(action = game.current?.interaction()) {
    if (!action) return;
    switch (action.kind) {
      case 'tree':
        setPanel('studio');
        break;
      case 'cocoa':
        setPanel('cocoa');
        break;
      case 'tram':
        setPostcard(0);
        setPanel('ride');
        game.current?.sound.chime('train');
        break;
      case 'gift':
        collectGift(action.index);
        break;
    }
  }

  function approach(kind: keyof typeof LANDMARKS) {
    if (game.current?.interaction()?.kind === kind) interact({ kind });
    else game.current?.moveTo(LANDMARKS[kind], () => interact({ kind }));
  }

  function closePanel() {
    setPanel(null);
  }

  useEffect(() => {
    function keyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || !game.current) return;
      const key = event.key.toLowerCase();
      if (panel === 'ride' && (key === 'e' || key === 'escape')) {
        event.preventDefault();
        if (!event.repeat) closePanel();
        return;
      }
      if (panel) return;
      if (MOVEMENT_KEYS[key]) {
        event.preventDefault();
        game.current.directions.set(key, MOVEMENT_KEYS[key]);
      } else if (key === 'p' || key === 'e') {
        event.preventDefault();
        if (event.repeat) return;
        if (key === 'p') setPanel('studio');
        else interact();
      }
    }
    function keyUp(event: KeyboardEvent) {
      game.current?.directions.delete(event.key.toLowerCase());
    }
    function release() { game.current?.directions.clear(); }
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', release);
    return () => {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', release);
      document.removeEventListener('visibilitychange', release);
    };
  }, [panel, gifts]);

  function hang(pixels: number[], note: string) {
    const ornament: Ornament = { id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`, pixels, note };
    const merged = new Map(wishes.map((wish) => [wish.id, wish]));
    readWishes().forEach((wish) => merged.set(wish.id, wish));
    const next = [...merged.values(), ornament];
    const saved = saveWishes(next);
    setWishes(next);
    setTreePage(Math.floor((next.length - 1) / WISHES_PER_PAGE));
    setToast({ title: 'A new light on the tree', message: saved ? 'Your ornament is hanging on the wishing tree.' : 'Your ornament is hanging on the tree for this visit.' });
    game.current?.sound.chime('wish');
    closePanel();
  }

  function clickScene(event: React.PointerEvent<HTMLCanvasElement>) {
    const town = game.current;
    if (!town || panel || event.button !== 0) return;
    const point = town.toWorld(event.clientX, event.clientY);
    const ornament = town.ornamentAt(point);
    if (ornament) {
      setWishId(ornament.id);
      setPanel('wish');
      return;
    }
    const gift = GIFTS.findIndex((location, index) => !gifts.has(index) && distance(location, point) <= 6.5);
    if (gift >= 0) {
      if (town.interaction()?.kind === 'gift' && hint?.kind === 'gift' && hint.index === gift) collectGift(gift);
      else town.moveTo(GIFTS[gift], () => collectGift(gift));
      return;
    }
    const place = clickedLandmark(point);
    if (place) approach(place);
    else if (point.y >= 157) town.moveTo(point);
  }

  function toggleMusic() {
    const sound = game.current?.sound;
    if (playing) {
      sound?.pause();
      setPlaying(false);
    } else if (sound?.play()) {
      setPlaying(true);
    } else {
      setToast({ title: 'Audio unavailable', message: 'Explore the town with the sound off.' });
    }
  }

  const allWishes = [...STARTERS, ...wishes];
  const wishPosition = Math.max(0, allWishes.findIndex((wish) => wish.id === wishId));
  const pageCount = Math.max(1, Math.ceil(wishes.length / WISHES_PER_PAGE));
  const riding = panel === 'ride';
  const hintLabel = hint?.kind === 'gift' ? 'OPEN GIFT' : hint ? LANDMARKS[hint.kind].label : '';

  return (
    <main className={`pxe ${riding ? 'pxe-riding' : ''}`} aria-label="Silent Pixel Express">
      <canvas className="pxe-scene" ref={scene} width={480} height={270} aria-hidden="true"
        onPointerDown={clickScene}
        onPointerMove={(event) => {
          const town = game.current;
          if (!town || panel || event.pointerType !== 'mouse') return;
          const point = town.toWorld(event.clientX, event.clientY);
          event.currentTarget.style.cursor = town.ornamentAt(point) || clickedLandmark(point)
            || GIFTS.some((gift, i) => !gifts.has(i) && distance(gift, point) <= 6.5) ? 'pointer' : point.y >= 157 ? 'crosshair' : 'default';
        }}
      />
      <header className="pxe-top">
        <div className="pxe-brand">
          <button type="button" className="pxe-hud pxe-hub" onClick={onBack}>← HUB</button>
          <div className="pxe-masthead">
            <span className="pxe-brand-star" aria-hidden="true" />
            <h1>SILENT PIXEL<br className="pxe-title-break" /> EXPRESS</h1>
          </div>
        </div>
        <section className="pxe-hud pxe-music" aria-label="Chiptune player">
          <canvas width={112} height={22} ref={meter} aria-hidden="true" />
          <strong>8-BIT WINTER.MOD</strong>
          <span className="pxe-track" aria-live="polite">{TRACK_NAMES[track]}</span>
          <div className="pxe-music-controls">
            <button type="button" aria-label={playing ? 'Pause music' : 'Play music'} title={playing ? 'Pause music' : 'Play music'}
              onClick={toggleMusic}><span className={playing ? 'pxe-pause-icon' : 'pxe-play-icon'} aria-hidden="true" /></button>
            <button type="button" aria-label="Next track" title="Next track" onClick={() => setTrack(game.current?.sound.next() ?? 0)}>
              <span className="pxe-next-icon" aria-hidden="true" /></button>
            <button type="button" aria-label={muted ? 'Unmute sound' : 'Mute sound'} title={muted ? 'Unmute sound' : 'Mute sound'}
              onClick={() => { game.current?.sound.mute(!muted); setMuted(!muted); }}>
              <span className={`pxe-sound-icon ${muted ? 'pxe-muted' : ''}`} aria-hidden="true">{muted ? '×' : '›'}</span>
            </button>
          </div>
        </section>
      </header>

      {!canvasAvailable && <p className="pxe-no-canvas" role="status">This town needs a browser with Canvas 2D support.</p>}

      {riding ? (
        <section className="pxe-ride-controls" aria-label="Midnight tram">
          <div className="pxe-postcard pxe-hud">
            <div className="pxe-postcard-heading">
              <span className="pxe-caption">POSTCARDS FROM THE MIDNIGHT LINE</span>
              <span>{postcard + 1}/{POSTCARDS.length}</span>
            </div>
            <blockquote key={postcard} aria-live="polite">{POSTCARDS[postcard]}</blockquote>
            <button type="button" onClick={() => setPostcard((postcard + 1) % POSTCARDS.length)}>Next postcard →</button>
          </div>
          <button className="pxe-hud pxe-exit" ref={exitTram} type="button" onClick={closePanel}><kbd>E / ESC</kbd> EXIT TRAM</button>
        </section>
      ) : (
        <>
          {hint && !panel && <button className="pxe-hud pxe-prompt" ref={prompt} type="button" onClick={() => interact()}>
            <kbd>E</kbd> {hintLabel}
          </button>}
          {toast && !panel && <div className={`pxe-hud pxe-toast ${toast.celebration ? 'pxe-celebration' : ''}`} role="status">
            <strong>{toast.title}</strong><p>{toast.message}</p>
          </div>}
          <footer className="pxe-bottom">
            <div className="pxe-desktop-help" aria-label="Town controls">
              <span className="pxe-hud"><kbd>WASD</kbd> <kbd>↑↓←→</kbd> WALK</span>
              <button className="pxe-hud" type="button" onClick={() => interact()} disabled={!hint}><kbd>E</kbd> INTERACT</button>
              <button className="pxe-hud" type="button" onClick={() => setPanel('studio')}><kbd>P</kbd> PIXEL DRAW</button>
            </div>
            <div className="pxe-mobile-controls" aria-label="Touch controls">
              <div className="pxe-dpad">{DIRECTIONS.map(([direction, glyph]) => (
                <button key={direction} className={`pxe-hud pxe-dir-${direction}`} type="button" aria-label={`Walk ${direction}`}
                  onPointerDown={(event) => {
                    event.preventDefault();
                    event.currentTarget.setPointerCapture(event.pointerId);
                    game.current?.directions.set(`touch-${event.pointerId}`, direction);
                  }}
                  onLostPointerCapture={(event) => game.current?.directions.delete(`touch-${event.pointerId}`)}
                >{glyph}</button>
              ))}</div>
              <div className="pxe-mobile-actions">
                <button type="button" className="pxe-hud" disabled={!hint} aria-label="Interact" onClick={() => interact()}>E</button>
                <button type="button" className="pxe-hud" aria-label="Draw an ornament" onClick={() => setPanel('studio')}>P</button>
              </div>
            </div>
            <div className="pxe-progress">
              <nav className="pxe-locations" aria-label="Town landmarks">
                {(['tram', 'tree', 'cocoa'] as const).map((kind) => <button key={kind} type="button" className="pxe-hud"
                  aria-label={LANDMARKS[kind].title} onClick={() => approach(kind)}>{kind}</button>)}
              </nav>
              {pageCount > 1 && <div className="pxe-hud pxe-tree-pages">
                <button onClick={() => setTreePage((treePage + pageCount - 1) % pageCount)} type="button" aria-label="Previous tree page">←</button>
                <span>WISHES {treePage + 1}/{pageCount}</span>
                <button onClick={() => setTreePage((treePage + 1) % pageCount)} type="button" aria-label="Next tree page">→</button>
              </div>}
              <button className="pxe-hud pxe-gifts" type="button" aria-label={`Gifts ${gifts.size} of ${GIFTS.length}. Open gift journal`}
                onClick={() => setPanel('gifts')}>
                <span className="pxe-gift-icon" aria-hidden="true" /> GIFTS <strong>{String(gifts.size).padStart(2, '0')}/{GIFTS.length}</strong>
              </button>
            </div>
          </footer>
        </>
      )}

      {panel === 'studio' && <OrnamentStudio onClose={closePanel} onHang={hang} onRead={() => setPanel('wish')} />}
      {panel === 'wish' && <TreeWish ornament={allWishes[wishPosition]} position={wishPosition} total={allWishes.length}
        onClose={closePanel} onDraw={() => setPanel('studio')}
        onPage={(offset) => setWishId(allWishes[(wishPosition + offset + allWishes.length) % allWishes.length].id)} />}
      {panel === 'cocoa' && <CocoaBar onClose={closePanel} onBrew={() => game.current?.sound.chime('cocoa')} onDrink={() => {
        game.current?.drink();
        game.current?.sound.chime('cocoa');
        closePanel();
      }} />}
      {panel === 'gifts' && <GiftJournal gifts={gifts} onClose={closePanel} onReplay={() => {
        game.current?.celebrate();
        game.current?.sound.chime('final');
        closePanel();
      }} />}
    </main>
  );
};

export default PixelExpressExperience;
