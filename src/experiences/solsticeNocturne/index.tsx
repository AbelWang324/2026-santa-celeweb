import React, { useEffect, useRef, useState } from 'react';
import type { ExperienceProps } from '../types';
import { createSanctumAudio } from './audio';
import { mountSanctum, type LanternState } from './sanctum';
import { TarotRitual } from './TarotRitual';
import './styles.css';

const hours = ['00', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

const SolsticeNocturneExperience: React.FC<ExperienceProps> = ({ onBack }) => {
  const stage = useRef<HTMLCanvasElement>(null);
  const bell = useRef<HTMLButtonElement>(null);
  const renderer = useRef<ReturnType<typeof mountSanctum>>(undefined);
  const audio = useRef<ReturnType<typeof createSanctumAudio>>(undefined);
  const pointer = useRef<LanternState>({ x: 0, y: 0, active: false, full: false, pressedAt: null });
  const strength = useRef(0.72);
  const chimes = useRef(0);
  const [hour, setHour] = useState(0);
  const [full, setFull] = useState(false);
  const [muted, setMuted] = useState(false);
  const [tarotOpen, setTarotOpen] = useState(false);

  useEffect(() => {
    if (stage.current && bell.current) renderer.current = mountSanctum(stage.current, bell.current, pointer.current);
    return () => {
      renderer.current?.dispose();
      renderer.current = undefined;
      audio.current?.dispose();
      audio.current = undefined;
    };
  }, []);

  function awakenAudio() {
    try {
      audio.current ??= createSanctumAudio();
      audio.current?.resume();
      return audio.current;
    } catch {
      // A restricted audio context still leaves the light and chime counter available.
      return undefined;
    }
  }

  function moveLantern(event: React.PointerEvent<HTMLElement>) {
    if (event.pointerType === 'touch' && !event.isPrimary) return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointer.current.x = event.clientX - rect.left;
    pointer.current.y = event.clientY - rect.top;
    pointer.current.active = true;
  }

  function toggleLantern() {
    pointer.current.full = !full;
    setFull(!full);
    if (!muted) awakenAudio();
  }

  function toggleSound() {
    if (muted) awakenAudio()?.setMuted(false);
    else audio.current?.setMuted(true);
    setMuted(!muted);
  }

  function ringBell(event: React.MouseEvent<HTMLButtonElement>) {
    const force = event.detail ? strength.current : 0.72;
    const next = chimes.current % 12 + 1;
    chimes.current = next;
    setHour(next);
    renderer.current?.strike(force, next === 12);
    if (!muted) awakenAudio()?.toll(force);
  }

  function pressBell(event: React.PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    pointer.current.pressedAt = performance.now();
    strength.current = 0.72;
    event.currentTarget.setPointerCapture(event.pointerId);
    if (!muted) awakenAudio();
  }

  function releaseBell() {
    const start = pointer.current.pressedAt;
    if (start === null) return;
    strength.current = 0.72 + 0.68 * Math.min(1, (performance.now() - start) / 1000);
    pointer.current.pressedAt = null;
  }

  return (
    <div className="sn-experience">
      <main
        className="sn-sanctum"
        onPointerMove={moveLantern}
        onPointerDown={moveLantern}
        onPointerLeave={() => { pointer.current.active = false; }}
        onPointerCancel={() => { pointer.current.active = false; }}
        onPointerUp={(event) => { if (event.pointerType === 'touch') pointer.current.active = false; }}
      >
        <canvas ref={stage} className="sn-scene" aria-hidden="true" />
        <div className="sn-edge" aria-hidden="true" />

        <header className="sn-header">
          <a href="#/" className="sn-plain" onClick={(event) => { event.preventDefault(); onBack(); }}>← Hub</a>
          <span className="sn-small sn-date">XII <span>·</span> XXIV <span>·</span> MMXXVI</span>
          <button type="button" className="sn-plain" aria-label="Sound" aria-pressed={!muted} onClick={toggleSound}>
            <span className="sn-sound-dot" data-muted={muted} aria-hidden="true" /> Sound {muted ? 'off' : 'on'}
          </button>
        </header>

        <button
          className="sn-bell"
          ref={bell}
          type="button"
          aria-label="Ring the midnight bell"
          aria-describedby="sn-bell-hint"
          onPointerDown={pressBell}
          onPointerUp={releaseBell}
          onLostPointerCapture={() => { pointer.current.pressedAt = null; }}
          onPointerCancel={() => { pointer.current.pressedAt = null; }}
          onKeyDown={(event) => { if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault(); }}
          onClick={ringBell}
        />
        <div id="sn-bell-hint" className="sn-bell-hint sn-small"><span aria-hidden="true">◇</span> Strike or hold <span aria-hidden="true">◇</span></div>

        <div className="sn-title">
          <h1><span>Solstice</span> Nocturne</h1>
          <p>{hour === 12 ? 'Midnight Solstice Eclipse' : 'The Dark Solstice Sanctum'}</p>
        </div>

        <footer className="sn-controls">
          <div className="sn-lantern">
            <button type="button" className="sn-plain sn-lantern-toggle" aria-label="Full lantern illumination" aria-pressed={full} onClick={toggleLantern}>
              <span className="sn-lantern-mark" aria-hidden="true">✧</span> Lantern <span className="sn-mode">{full ? 'Full' : 'Hand'}</span>
            </button>
            <span className="sn-lantern-help">{full ? 'The sanctum is illuminated' : 'Move or drag to reveal the etching'}</span>
          </div>

          <div className="sn-clock" aria-live="polite" aria-atomic="true">
            <span className="sn-small">Midnight Bell <span className="sn-count">{hours[hour]} / XII</span></span>
            <div className="sn-ticks" aria-hidden="true">
              {hours.slice(1).map((numeral, index) => <span key={numeral} data-lit={index < hour} />)}
            </div>
            {hour === 12 && <span className="sn-sr-only">Midnight Solstice Eclipse</span>}
          </div>

          <button type="button" className="sn-action sn-draw" onClick={() => {
            pointer.current.active = false;
            if (!muted) awakenAudio();
            setTarotOpen(true);
          }}>
            Draw Solstice Tarot <span aria-hidden="true">↗</span>
          </button>
        </footer>
      </main>

      {tarotOpen && <TarotRitual onClose={() => setTarotOpen(false)} onChime={() => {
        if (!muted) awakenAudio()?.toll(0.67, true);
      }} />}
    </div>
  );
};

export default SolsticeNocturneExperience;
