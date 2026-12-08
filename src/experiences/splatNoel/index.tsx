import React, { useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowLeft, ChevronRight, RotateCcw, Sparkles, Upload, Volume2, VolumeX, X } from 'lucide-react';
import type { ExperienceProps } from '../types';
import type { Wish } from './cabin';
import { memories } from './chapters';
import type { Chapter, MemoryId } from './chapters';
import type { Scan } from './scan';
import type { HearthSound } from './sound';
import type { Stage } from './stage';
import './splat-noel.css';

const initialScale = 0;
const numberFormat = new Intl.NumberFormat('en-US');
type OpenCard = { memory: MemoryId } | { wish: Wish };

function placePin(element: HTMLButtonElement | undefined, point: { x: number; y: number } | null) {
  if (!element) return;
  if (element.hidden !== !point) element.hidden = !point;
  if (point) {
    const position = `translate3d(${point.x.toFixed(2)}px, ${point.y.toFixed(2)}px, 0px)`;
    if (element.style.transform !== position) element.style.transform = position;
  }
}

const SplatNoelExperience: React.FC<ExperienceProps> = ({ onBack }) => {
  const host = useRef<HTMLDivElement>(null);
  const upload = useRef<HTMLInputElement>(null);
  const wishInput = useRef<HTMLTextAreaElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const anchor = useRef<HTMLElement | null>(null);
  const stage = useRef<Stage | null>(null);
  const sound = useRef<HearthSound | null>(null);
  const scanWorker = useRef<Worker | null>(null);
  const scanRequest = useRef(0);
  const dragDepth = useRef(0);
  const displayed = useRef(false);
  const pinNodes = useRef(new Map<MemoryId, HTMLButtonElement>());
  const wishNodes = useRef(new Map<Wish, HTMLButtonElement>());

  const [chapter, setChapter] = useState<Chapter>('overview');
  const [card, setCard] = useState<OpenCard | null>(null);
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [writing, setWriting] = useState(false);
  const [message, setMessage] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [SoundEngine, setSoundEngine] = useState<typeof HearthSound | null>(null);
  const [soundPending, setSoundPending] = useState(false);
  const [scale, setScale] = useState(initialScale);
  const [count, setCount] = useState(0);
  const [scan, setScan] = useState<{ name: string; total: number } | null>(null);
  const [ready, setReady] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [lost, setLost] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [reading, setReading] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (!host.current) return;
    let active = true;
    async function initialize() {
      try {
        const [{ Stage }, { HearthSound }] = await Promise.all([import('./stage'), import('./sound')]);
        if (!active || !host.current) return;
        setSoundEngine(() => HearthSound);
        const view = new Stage(host.current, {
          frame: view => {
            if (!displayed.current && view.ready) {
              displayed.current = true;
              setReady(true);
            }
            sound.current?.update(view.camera, view.isCabin);
            for (const memory of memories) {
              const element = pinNodes.current.get(memory.id);
              const point = view.isCabin && view.anchorsVisible ? view.project(memory.point, memory.facing) : null;
              const inFrame = point && point.x > 20 && point.x < view.width - 20
                && point.y > 105 && point.y < view.height - 119;
              if (element && inFrame) {
                const labelWidth = view.width <= 700 ? 52 + memory.label.length * 5 : 116 + memory.label.length * 6.7;
                const edgeDistance = memory.side === 'left' ? point.x : view.width - point.x;
                const opposite = memory.side === 'left' ? 'right' : 'left';
                const side = edgeDistance < labelWidth && edgeDistance < view.width / 2 ? opposite : memory.side;
                if (element.dataset.side !== side) element.dataset.side = side;
              }
              placePin(element, inFrame ? point : null);
            }
            for (const [wish, element] of wishNodes.current) {
              placePin(element, view.isCabin && view.anchorsVisible ? view.projectWish(wish) : null);
            }
          },
          lost: setLost,
        });
        stage.current = view;
        view.showCabin(true);
        setCount(view.count);
      } catch {
        if (!active) return;
        stage.current?.dispose();
        stage.current = null;
        setFallback(true);
      }
    }

    void initialize();

    return () => {
      active = false;
      displayed.current = false;
      scanRequest.current++;
      scanWorker.current?.terminate();
      scanWorker.current = null;
      stage.current?.dispose();
      stage.current = null;
      sound.current?.dispose();
      sound.current = null;
    };
  }, []);

  useEffect(() => {
    if (card) closeButton.current?.focus({ preventScroll: true });
  }, [card]);

  useEffect(() => {
    if (writing) wishInput.current?.focus({ preventScroll: true });
  }, [writing]);

  useEffect(() => {
    if (!status) return;
    const timer = window.setTimeout(() => setStatus(''), 5200);
    return () => window.clearTimeout(timer);
  }, [status]);

  function closeMemory(restoreFocus: boolean) {
    setCard(null);
    setWriting(false);
    if (restoreFocus && anchor.current && !anchor.current.hidden) anchor.current.focus({ preventScroll: true });
  }

  function selectChapter(next: Chapter) {
    stage.current?.fly(next);
    setChapter(next);
    closeMemory(false);
  }

  function openMemory(id: MemoryId, origin: HTMLElement) {
    anchor.current = origin;
    stage.current?.fly(id);
    setChapter(id);
    setWriting(false);
    setCard({ memory: id });
  }

  function openWish(wish: Wish, origin: HTMLElement) {
    anchor.current = origin;
    stage.current?.focusWish(wish);
    setChapter('tree');
    setWriting(false);
    setCard({ wish });
  }

  function plantWish(event: React.FormEvent) {
    event.preventDefault();
    const words = message.trim();
    if (!words || !stage.current) return;
    const wish = stage.current.plantWish(words);
    setWishes(current => [...current, wish]);
    setMessage('');
    setWriting(false);
    setCard({ wish });
    setStatus('Your wish star is in the room.');
  }

  async function toggleSound() {
    if (soundPending || !SoundEngine) return;
    setSoundPending(true);
    try {
      const audio = (sound.current ??= new SoundEngine());
      await audio.setEnabled(!enabled);
      if (sound.current === audio) setEnabled(!enabled);
    } catch {
      setStatus('Sound is unavailable in this browser.');
    } finally {
      setSoundPending(false);
    }
  }

  async function loadFile(file: File) {
    const view = stage.current;
    if (!view) return;
    const request = ++scanRequest.current;
    scanWorker.current?.terminate();
    scanWorker.current = null;
    setReading(false);
    if (!/\.(splat|ply)$/i.test(file.name)) {
      setStatus('Choose a .splat or .ply file.');
      return;
    }
    setStatus('');
    setReading(true);
    try {
      const buffer = await file.arrayBuffer();
      if (request !== scanRequest.current) return;
      const worker = new Worker(new URL('./scan.worker.ts', import.meta.url), { type: 'module' });
      scanWorker.current = worker;
      const complete = (error?: string) => {
        worker.terminate();
        if (request !== scanRequest.current) return;
        scanWorker.current = null;
        setReading(false);
        if (error) setStatus(error);
      };
      worker.onmessage = ({ data }: MessageEvent<{ scan?: Scan; error?: string }>) => {
        if (request !== scanRequest.current) return;
        if (!data.scan) {
          complete(data.error);
          return;
        }
        try {
          view.showScan(data.scan.cloud);
          setCount(view.count);
          setScale(initialScale);
          setScan({ name: file.name, total: data.scan.sourceCount });
          setChapter('overview');
          closeMemory(false);
          complete();
        } catch {
          complete('This scan could not be displayed.');
        }
      };
      worker.onerror = () => complete('This scan could not be opened.');
      worker.postMessage({ name: file.name, buffer, limit: view.limit }, [buffer]);
    } catch {
      if (request === scanRequest.current) {
        scanWorker.current?.terminate();
        scanWorker.current = null;
        setReading(false);
        setStatus('This file could not be read.');
      }
    }
  }

  function restoreCabin() {
    scanRequest.current++;
    scanWorker.current?.terminate();
    scanWorker.current = null;
    setReading(false);
    if (!stage.current) return;
    stage.current.showCabin(true);
    setCount(stage.current.count);
    setScale(initialScale);
    setScan(null);
    setChapter('overview');
    setStatus('');
    closeMemory(false);
  }

  function share() {
    const postcard = stage.current?.postcard();
    if (!postcard) {
      setStatus('The scene is still loading.');
      return;
    }
    postcard.toBlob(blob => {
      if (!blob) {
        setStatus('The postcard could not be captured.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'splat-noel-postcard.png';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
      setStatus('Postcard saved as a PNG.');
    }, 'image/png');
  }

  const memory = card && 'memory' in card ? memories.find(item => item.id === card.memory) : undefined;
  const wish = card && 'wish' in card ? card.wish : undefined;
  const available = ready && !fallback && !lost;
  const scaleStyle = { '--sn-scale': `${scale}%` } as React.CSSProperties;

  return (
    <main
      className="sn-gallery"
      aria-label="Splat Noël"
      onKeyDown={event => {
        if (event.key === 'Escape' && card) closeMemory(true);
      }}
      onDragEnter={event => {
        if (!event.dataTransfer.types.includes('Files') || fallback) return;
        event.preventDefault();
        dragDepth.current++;
        setDragging(true);
      }}
      onDragOver={event => {
        if (!event.dataTransfer.types.includes('Files') || fallback) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
      }}
      onDragLeave={event => {
        if (!event.dataTransfer.types.includes('Files')) return;
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (dragDepth.current === 0) setDragging(false);
      }}
      onDrop={event => {
        if (!event.dataTransfer.types.includes('Files') || fallback) return;
        event.preventDefault();
        dragDepth.current = 0;
        setDragging(false);
        const file = event.dataTransfer.files[0];
        if (file) void loadFile(file);
      }}
    >
      <div className="sn-stage" ref={host} aria-label="Interactive Gaussian splat scene" />
      {fallback && <div className="sn-fallback" aria-hidden="true" />}
      <div className="sn-vignette" aria-hidden="true" />
      <header className="sn-header">
        <div className="sn-identity">
          <button type="button" className="sn-hub" onClick={onBack}><ArrowLeft size={13} /> Hub</button>
          <h1>SPLAT NOËL</h1>
          <div className="sn-telemetry">
            <span className="sn-signal" aria-hidden="true" />
            <span>3D Gaussian Splatting</span>
            {count > 0 && <span className="sn-count">{numberFormat.format(count)} splats</span>}
          </div>
        </div>
        <div className="sn-utilities">
          <button type="button" onClick={toggleSound} disabled={soundPending || !SoundEngine} aria-pressed={enabled}>
            {enabled ? <Volume2 size={15} /> : <VolumeX size={15} />} <span>Sound</span>
          </button>
          <button type="button" onClick={() => upload.current?.click()} disabled={!available}>
            <Upload size={14} /> <span>Drop .splat</span>
          </button>
          <button type="button" onClick={share} disabled={!available}>
            <ArrowDownToLine size={15} /> <span>Share</span>
          </button>
          <input ref={upload} type="file" accept=".splat,.ply" hidden onChange={event => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) void loadFile(file);
          }} />
        </div>
      </header>

      <div className="sn-pins">
        {memories.map(item => (
          <button
            key={item.id}
            className={`sn-pin sn-pin--${item.angle === -1 ? 'above' : 'below'}`}
            data-side={item.side}
            ref={element => {
              if (element) pinNodes.current.set(item.id, element);
              else pinNodes.current.delete(item.id);
            }}
            type="button"
            hidden
            aria-expanded={memory?.id === item.id}
            aria-controls={memory?.id === item.id ? 'sn-memory' : undefined}
            onClick={event => openMemory(item.id, event.currentTarget)}
          >
            <span className="sn-pin-ring" aria-hidden="true" />
            <svg className="sn-pin-line" width="64" height="22" viewBox="0 0 64 22" fill="none" aria-hidden="true">
              <path d="M1 21 L21 1 H64" />
            </svg>
            <span className="sn-pin-label"><span>{item.number}</span> {item.label}</span>
          </button>
        ))}
        {wishes.map((item, index) => (
          <button
            type="button"
            className="sn-wish-pin"
            key={index}
            hidden
            ref={element => {
              if (element) wishNodes.current.set(item, element);
              else wishNodes.current.delete(item);
            }}
            aria-label={`Read wish star ${index + 1}`}
            aria-expanded={wish === item}
            onClick={event => openWish(item, event.currentTarget)}
          ><Sparkles size={12} aria-hidden="true" /></button>
        ))}
      </div>

      {(memory || wish) && !scan && (
        <section className="sn-memory" id="sn-memory" aria-labelledby="sn-memory-title">
          <button ref={closeButton} className="sn-close" type="button" aria-label="Close memory" onClick={() => closeMemory(true)}>
            <X size={16} />
          </button>
          <p className="sn-memory-tag">{memory ? `${memory.number} / ${memory.label}` : '✦ / Planted wish'}</p>
          <h2 id="sn-memory-title">{memory?.title ?? 'A wish in the room'}</h2>
          {memory && <p className="sn-memory-copy">{memory.text}</p>}
          {wish && <blockquote>{wish.message}</blockquote>}
          {memory?.id === 'tree' && (writing ? (
            <form className="sn-wish-form" onSubmit={plantWish}>
              <label htmlFor="sn-wish-message">Your wish</label>
              <textarea
                ref={wishInput} id="sn-wish-message" rows={2} maxLength={140} required
                value={message} onChange={event => setMessage(event.target.value)} placeholder="I wish for…"
              />
              <button type="submit" className="sn-wish-action" disabled={!message.trim()}><Sparkles size={14} /> Plant wish star</button>
            </form>
          ) : (
            <button type="button" className="sn-wish-action" onClick={() => setWriting(true)}>
              <Sparkles size={14} /> Plant wish star <ChevronRight className="sn-wish-arrow" size={14} />
            </button>
          ))}
        </section>
      )}

      {scan && (
        <div className="sn-scan" title={scan.name}>
          <span>{scan.name}</span>
          {scan.total !== count && <small>{numberFormat.format(scan.total)} source points</small>}
          <button type="button" onClick={restoreCabin}><RotateCcw size={14} /> Reset to cabin</button>
        </div>
      )}

      <div className="sn-bottom">
        <div className="sn-gestures" aria-hidden="true">
          <span className="sn-desktop-gestures">Drag to orbit <i /> Shift + drag to pan <i /> Scroll to zoom</span>
          <span className="sn-touch-gestures">Drag to orbit <i /> Pinch to zoom</span>
        </div>
        <div className="sn-dock">
          <nav className="sn-chapters" aria-label="Camera chapters">
            <button type="button" data-active={chapter === 'overview'} aria-pressed={chapter === 'overview'}
              onClick={() => selectChapter('overview')} disabled={!available}>Overview</button>
            {memories.map(item => (
              <button type="button" key={item.id} data-active={chapter === item.id} aria-pressed={chapter === item.id}
                onClick={() => selectChapter(item.id)} disabled={!available || !!scan}>
                <span>{item.number}</span> {item.chapter}
              </button>
            ))}
          </nav>
          <div className="sn-slider" style={scaleStyle}>
            <input id="sn-splat-scale" aria-valuetext={`${scale}% cloud`} type="range" min={0} max={100} value={scale}
              disabled={!available} onChange={event => {
                const next = Number(event.target.value);
                setScale(next);
                if (stage.current) stage.current.amount = next / 100;
              }} />
            <div className="sn-scale-labels">
              <span>Solid</span><label htmlFor="sn-splat-scale">Splat scale</label><span>Cloud</span>
            </div>
          </div>
        </div>
      </div>

      <div className="sn-status" role="status" aria-live="polite">
        {fallback ? 'WebGL 2 is required to explore the cabin in 3D.' : lost ? 'Restoring the 3D scene…' : reading
          ? 'Reading scan…' : !ready ? 'Gathering the cabin in light…' : status}
      </div>
      {dragging && <div className="sn-drop-overlay" aria-hidden="true"><Upload size={24} /><span>Drop a .splat or .ply scan</span></div>}
    </main>
  );
};

export default SplatNoelExperience;
