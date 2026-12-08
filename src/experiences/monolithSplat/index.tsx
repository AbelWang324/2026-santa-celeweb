import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';
import { ArrowDownToLine, ArrowLeft, AudioLines, MoveUpRight, ScanLine, Upload, Wind, X } from 'lucide-react';
import type { ExperienceProps } from '../types';
import { chapters, landmarks } from './chapters';
import type { Cloud } from './cloud';
import { exportPrint } from './print';
import type { SceneReply, SceneRequest } from './scene.worker';
import { WinterSound } from './sound';
import { Stage } from './stage';
import './monolith-splat.css';

const MonolithSplatExperience: React.FC<ExperienceProps> = ({ onBack }) => {
  const view = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const pinRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const stage = useRef<Stage | null>(null);
  const worker = useRef<Worker | null>(null);
  const island = useRef<Cloud | null>(null);
  const sound = useRef<WinterSound | null>(null);
  const currentRequest = useRef(0);
  const nextRequest = useRef(0);
  const quality = useRef(180_000);
  const dragDepth = useRef(0);
  const stormSources = useRef(new Set<string>());
  const [negative, setNegative] = useState(false);
  const [grain, setGrain] = useState(true);
  const [audio, setAudio] = useState(false);
  const [storm, setStorm] = useState(false);
  const [scan, setScan] = useState(false);
  const [scale, setScale] = useState(0);
  const [chapter, setChapter] = useState(0);
  const [memory, setMemory] = useState<number | null>(null);
  const [count, setCount] = useState(0);
  const [imported, setImported] = useState('');
  const [loading, setLoading] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState('');
  const [unavailable, setUnavailable] = useState(false);
  const scanTimer = useRef(0);
  const filename = useRef('');

  const hold = useCallback((source: string, down: boolean) => {
    const sources = stormSources.current;
    if (down) sources.add(source);
    else sources.delete(source);
    const active = sources.size > 0;
    if (stage.current) stage.current.storming = active;
    sound.current?.storm(active);
    setStorm(active);
  }, []);

  const pulse = useCallback(() => {
    stage.current?.pulse();
    setScan(true);
    window.clearTimeout(scanTimer.current);
    scanTimer.current = window.setTimeout(() => setScan(false), 2180);
  }, []);

  useEffect(() => {
    const host = view.current;
    if (!host) return;
    const mobile = window.matchMedia('(pointer: coarse), (max-width: 640px)').matches;
    quality.current = mobile ? 96_000 : 180_000;
    let live: Stage;
    let loader: Worker;
    try {
      live = new Stage(host, (index, x, y, visible) => {
        const button = pinRefs.current[index];
        if (!button) return;
        button.hidden = !visible;
        if (visible) {
          button.style.left = `${x.toFixed(2)}%`;
          button.style.top = `${y.toFixed(2)}%`;
        }
      }, setNotice, mobile);
      stage.current = live;
      loader = new Worker(new URL('./scene.worker.ts', import.meta.url), { type: 'module' });
      worker.current = loader;
    } catch (error) {
      stage.current?.dispose();
      stage.current = null;
      setUnavailable(true);
      setLoading(false);
      setNotice(error instanceof Error ? error.message : 'The darkroom could not open.');
      return;
    }
    loader.onmessage = ({ data }: MessageEvent<SceneReply>) => {
      if (data.id === 0 && 'cloud' in data) island.current = data.cloud;
      if (data.id !== currentRequest.current) return;
      setLoading(false);
      if ('error' in data) {
        if (data.id !== 0 && island.current && !live.ready) {
          live.setCloud(island.current, false);
          setCount(island.current.subjectCount);
        }
        setNotice(data.error);
        return;
      }
      try {
        live.setCloud(data.cloud, data.id !== 0);
      } catch (error) {
        setNotice(error instanceof Error ? error.message : 'The scene could not be displayed.');
        return;
      }
      setCount(data.cloud.subjectCount);
      setImported(data.id !== 0 ? filename.current : '');
      setChapter(0);
      setMemory(null);
      setNotice('');
    };
    loader.onerror = () => {
      setLoading(false);
      setNotice('The darkroom worker could not start.');
    };
    const request: SceneRequest = { id: 0, type: 'island', limit: quality.current };
    loader.postMessage(request);

    let pointer: { id: number; x: number; y: number; time: number; moved: boolean } | null = null;
    let previousTap = { time: -1000, x: 0, y: 0 };
    let holdTimer = 0;
    let pointerModality = false;
    const down = (event: PointerEvent) => {
      pointerModality = true;
      if (event.target !== host.querySelector('canvas') || !event.isPrimary || event.button !== 0) return;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, time: performance.now(), moved: false };
      holdTimer = window.setTimeout(() => hold('scene', true), 400);
    };
    const move = (event: PointerEvent) => {
      if (!pointer || event.pointerId !== pointer.id || Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) < 10) return;
      pointer.moved = true;
      window.clearTimeout(holdTimer);
    };
    const up = (event: PointerEvent) => {
      if (!pointer || event.pointerId !== pointer.id) return;
      const time = performance.now();
      if (event.type === 'pointerup' && !pointer.moved && time - pointer.time < 350) {
        const { clientX: x, clientY: y } = event;
        if (time - previousTap.time < 350 && Math.hypot(x - previousTap.x, y - previousTap.y) < 24) {
          pulse();
          previousTap.time = -1000;
        } else previousTap = { time, x, y };
      }
      pointer = null;
      window.clearTimeout(holdTimer);
      hold('scene', false);
    };
    const keyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (event.code === 'Tab') pointerModality = false;
      if (target instanceof HTMLElement && (target.isContentEditable || target.matches('input, textarea, select'))) return;
      if (event.code === 'KeyW' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) pulse();
      const button = target instanceof HTMLElement ? target.closest<HTMLButtonElement>('button') : null;
      if (event.code === 'Space' && (!button || pointerModality || button.dataset.holdStorm)) {
        event.preventDefault();
        if (!event.repeat) hold('key', true);
      }
    };
    const keyUp = (event: KeyboardEvent) => { if (event.code === 'Space') hold('key', false); };
    const blur = () => {
      pointer = null;
      window.clearTimeout(holdTimer);
      stormSources.current.clear();
      hold('key', false);
    };
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', blur);
      window.clearTimeout(holdTimer);
      window.clearTimeout(scanTimer.current);
      currentRequest.current = 0;
      loader.terminate();
      live.dispose();
      sound.current?.dispose();
      sound.current = null;
      island.current = null;
      stage.current = null;
      worker.current = null;
    };
  }, [hold, pulse]);

  async function openFile(file?: File) {
    const loader = worker.current;
    if (!file || !loader) return;
    if (!/\.(splat|ply)$/i.test(file.name)) {
      setNotice('Choose a .splat or .ply file.');
      return;
    }
    const id = ++nextRequest.current;
    currentRequest.current = id;
    filename.current = file.name;
    setLoading(true);
    setNotice('');
    try {
      const buffer = await file.arrayBuffer();
      if (currentRequest.current !== id || worker.current !== loader) return;
      const request: SceneRequest = { id, type: 'import', name: file.name, buffer, limit: quality.current };
      loader.postMessage(request, [buffer]);
    } catch {
      if (currentRequest.current !== id) return;
      setNotice('The file could not be read.');
      setLoading(false);
    }
  }

  function selectChapter(index: number, pin: number | null = null) {
    stage.current?.fly(index);
    setChapter(index);
    setMemory(pin);
  }

  function reset() {
    currentRequest.current = 0;
    setNotice('');
    if (!island.current) {
      setLoading(true);
      return;
    }
    stage.current?.setCloud(island.current, false);
    setCount(island.current.subjectCount);
    setImported('');
    setLoading(false);
    selectChapter(0);
  }

  function invert(value: boolean) {
    if (stage.current) stage.current.negative = value;
    setNegative(value);
  }

  async function toggleSound() {
    const next = !audio;
    try {
      sound.current ??= new WinterSound();
      sound.current.storm(storm);
      await sound.current.setEnabled(next);
      setAudio(next);
    } catch {
      setNotice('Audio playback is unavailable in this browser.');
    }
  }

  async function download() {
    if (!stage.current || exporting) return;
    setExporting(true);
    setNotice('');
    try {
      await exportPrint(stage.current, count, negative, grain);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The contact print could not be saved.');
    } finally {
      setExporting(false);
    }
  }

  const countText = count ? `${count.toLocaleString('en-US')} SPLATS` : 'DEVELOPING';
  return (
    <section className={`ms-darkroom${negative ? ' ms-negative' : ''}`} aria-label="Monolith Splat darkroom"
      onDragEnter={event => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        dragDepth.current++;
        setDragging(true);
      }}
      onDragOver={event => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
      }}
      onDragLeave={() => {
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (!dragDepth.current) setDragging(false);
      }}
      onDrop={event => {
        event.preventDefault();
        dragDepth.current = 0;
        setDragging(false);
        void openFile(event.dataTransfer.files[0]);
      }}>
      <header className="ms-header">
        <div className="ms-toolbar">
          <button className="ms-hub" type="button" onClick={onBack}><ArrowLeft size={13} /> HUB</button>
          <div className="ms-film" role="group" aria-label="Film polarity">
            <button type="button" aria-pressed={!negative} onClick={() => invert(false)}>POS</button>
            <span aria-hidden="true">/</span>
            <button type="button" aria-pressed={negative} onClick={() => invert(true)}>NEG</button>
          </div>
          <button className="ms-drop" type="button" onClick={() => input.current?.click()} disabled={unavailable}>
            <Upload size={13} /> DROP .SPLAT
          </button>
          <input ref={input} type="file" accept=".splat,.ply" aria-label="Open a .splat or .ply scan" hidden onChange={event => {
            void openFile(event.currentTarget.files?.[0]);
            event.currentTarget.value = '';
          }} />
        </div>
        <div className="ms-title-row">
          <div>
            <h1>MONOLITH SPLAT<span> // NOIR 3DGS</span></h1>
            <p className="ms-credit">ILFORD HP5 <i /> DEC 24 <i /> {countText}</p>
          </div>
          <div className="ms-polarity"><span />{negative ? 'NEGATIVE' : 'POSITIVE'}</div>
        </div>
      </header>

      <div className="ms-plate">
        <div className="ms-view" ref={view} />
        {grain && <div className="ms-grain" aria-hidden="true" />}
        <div className="ms-frame" aria-hidden="true"><span /><span /><span /><span /></div>
        <div className="ms-pins">
          {landmarks.map((pin, index) => (
            <button type="button" key={pin.title} ref={element => { pinRefs.current[index] = element; }}
              className={`ms-pin ms-pin-${pin.side}`} hidden onClick={() => selectChapter(index + 1, index)}>
              <span className="ms-pin-dot" aria-hidden="true" /><span className="ms-pin-line" aria-hidden="true" />
              <span className="ms-pin-label"><b>0{index + 1}</b> {pin.title}</span>
            </button>
          ))}
        </div>
        {memory !== null && (
          <aside className="ms-caption" aria-label={landmarks[memory].title}>
            <span>0{memory + 1} / {landmarks[memory].title}</span>
            <button type="button" aria-label="Close caption" onClick={() => setMemory(null)}><X size={15} /></button>
            <p>{landmarks[memory].caption}</p>
          </aside>
        )}
        {loading && <p className="ms-status" role="status">Developing splats…</p>}
        {notice && <p className="ms-status" role="status">{notice}</p>}
        {imported && <div className="ms-source"><span title={imported}>{imported}</span><button type="button" onClick={reset}>RESET ISLAND</button></div>}
        {dragging && <div className="ms-drag"><Upload size={22} /><span>DROP .SPLAT OR .PLY</span></div>}
        <div className="ms-orbit" aria-hidden="true"><MoveUpRight size={12} /><span>DRAG TO ORBIT <i /> SCROLL TO ZOOM</span></div>
      </div>

      <footer className="ms-dock" aria-label="Darkroom controls">
        <div className="ms-dock-settings">
          <nav className="ms-chapters" aria-label="Camera chapters">
            {chapters.map(({ name }, index) => <button type="button" key={name} disabled={Boolean(imported) && index !== 0}
              aria-pressed={chapter === index} onClick={() => selectChapter(index)}><b>0{index + 1}</b> {name}</button>)}
          </nav>
          <label className="ms-slider">
            <span>SPLAT SCALE</span>
            <div><span>SOLID</span><input type="range" min="0" max="100" value={scale} onChange={event => {
              const value = Number(event.currentTarget.value);
              setScale(value);
              if (stage.current) stage.current.cloudy = value / 100;
            }} /><span>CLOUD</span></div>
          </label>
          <div className="ms-toggles">
            <button type="button" aria-pressed={grain} onClick={() => {
              if (stage.current) stage.current.grain = !grain;
              setGrain(!grain);
            }}><span className="ms-toggle-light" /> HP5 GRAIN</button>
            <button type="button" aria-pressed={audio} onClick={() => void toggleSound()}><AudioLines size={14} /> SOUND</button>
          </div>
        </div>
        <div className="ms-dock-actions">
          <button type="button" className="ms-action" data-hold-storm="true" aria-pressed={storm} title="Hold Space or press and hold"
            onPointerDown={event => {
              if (event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              hold(`button-${event.pointerId}`, true);
            }} onPointerUp={event => hold(`button-${event.pointerId}`, false)}
            onPointerCancel={event => hold(`button-${event.pointerId}`, false)}
            onLostPointerCapture={event => hold(`button-${event.pointerId}`, false)}
            onKeyDown={event => { if (event.key === 'Enter' && !event.repeat) hold('enter', true); }}
            onKeyUp={event => { if (event.key === 'Enter') hold('enter', false); }} onBlur={() => hold('enter', false)}>
            <Wind size={16} /><span><small>[HOLD]</small> SPLAT STORM</span>
          </button>
          <button type="button" className="ms-action" data-active={scan} onClick={pulse} title="Press W or double-tap the scene">
            <ScanLine size={16} /><span><small>[PULSE]</small> SCAN WAVE</span>
          </button>
          <button type="button" className="ms-export" onClick={() => void download()} disabled={!count || loading || exporting}>
            <ArrowDownToLine size={16} />{exporting ? 'PRINTING…' : 'EXPORT PRINT'}
          </button>
        </div>
      </footer>
    </section>
  );
};

export default MonolithSplatExperience;
