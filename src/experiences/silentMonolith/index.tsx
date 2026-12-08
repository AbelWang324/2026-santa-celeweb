import React, { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowUpRight, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { ExperienceProps } from '../types';
import { EmbossDialog } from './EmbossDialog';
import { MonolithStage } from './MonolithStage';
import { DAWN, formatTime, getLight, INITIAL_TIME, MIDNIGHT, PRESETS } from './solstice';
import { useFacetAudio } from './useFacetAudio';
import './silentMonolith.css';

const SilentMonolithExperience: React.FC<ExperienceProps> = ({ onBack }) => {
  const [time, setTime] = useState(INITIAL_TIME);
  const [drifting, setDrifting] = useState(false);
  const [editing, setEditing] = useState(false);
  const audio = useFacetAudio();
  const light = useMemo(() => getLight(time), [time]);

  useEffect(() => {
    if (!drifting || time === MIDNIGHT || editing) return;
    const next = window.setTimeout(() => setTime(Math.min(MIDNIGHT, time + 1)), 85);
    return () => window.clearTimeout(next);
  }, [drifting, editing, time]);

  const seek = (minute: number) => {
    setDrifting(false);
    setTime(minute);
  };
  const toggleDrift = () => {
    if (time === MIDNIGHT) {
      setTime(DAWN);
      setDrifting(true);
    } else {
      setDrifting(!drifting);
    }
  };
  const playing = drifting && time < MIDNIGHT;
  const style = {
    '--sm-dark': light.night,
    '--sm-beam': `${49 - (light.azimuth - 149) * 0.13}%`,
  } as CSSProperties;

  return (
    <main className="sm-experience" data-night={light.night >= 0.56} style={style}>
      <div className="sm-shell">
        <header className="sm-bar">
          <a className="sm-hub" href="#/" onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            onBack();
          }}>
            <ArrowLeft size={15} strokeWidth={1.4} aria-hidden="true" />
            Hub
          </a>
          <p className="sm-wordmark">Silent Monolith <span>// 24.12</span></p>
          <div className="sm-tools">
            <button type="button" className="sm-sound" aria-label="Sound" aria-pressed={audio.enabled} onClick={() => { void audio.toggle(); }}>
              {audio.enabled ? <Volume2 size={15} strokeWidth={1.3} aria-hidden="true" /> : <VolumeX size={15} strokeWidth={1.3} aria-hidden="true" />}
              <span>Sound</span>
            </button>
            <button type="button" className="sm-emboss-button" aria-haspopup="dialog" onClick={() => setEditing(true)}>
              Emboss card <ArrowUpRight size={13} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>
        </header>

        <section className="sm-gallery" aria-labelledby="sm-gallery-title">
          <div className="sm-gallery-room" aria-hidden="true" />
          <MonolithStage light={light} onFacet={audio.play} />
          <div className="sm-gallery-copy">
            <p className="sm-figure-label sm-micro">Fig. 01 <span>Folded alabaster</span></p>
            <span className="sm-plumb" aria-hidden="true" />
            <h1 id="sm-gallery-title" className="sm-title">
              <span>Winter</span>{' '}<span>Solstice</span>
            </h1>
            <p className="sm-gallery-instruction sm-micro">{audio.enabled ? 'Brush the folds to play' : 'Brush the folds to move'}</p>
          </div>
        </section>

        <section className="sm-light-controls" aria-label="Solstice light controls">
          <div className="sm-time-panel">
            <label htmlFor="sm-light-time" className="sm-micro">Solstice light</label>
            <output className="sm-clock" htmlFor="sm-light-time" aria-live="off">{formatTime(time)}</output>
          </div>
          <div className="sm-light-track">
            <div className="sm-scrubber">
              <span aria-hidden="true">09:00</span>
              <input id="sm-light-time" className="sm-range" type="range" min={DAWN} max={MIDNIGHT} value={time} aria-valuetext={formatTime(time)} onChange={(event) => seek(event.target.valueAsNumber)} />
              <span aria-hidden="true">23:59</span>
            </div>
            <div className="sm-presets" aria-label="Light presets" role="group">
              {PRESETS.map((preset) => (
                <button key={preset.time} type="button" aria-pressed={time === preset.time} onClick={() => seek(preset.time)}>{preset.label}</button>
              ))}
            </div>
          </div>
          <div className="sm-light-end">
            <button className="sm-drift" type="button" aria-label={playing ? 'Pause time drift' : 'Play time drift'} onClick={toggleDrift}>
              {playing ? <Pause size={13} strokeWidth={1.4} aria-hidden="true" /> : <Play size={13} strokeWidth={1.4} aria-hidden="true" />}
              {playing ? 'Pause' : 'Drift'}
            </button>
            <div className="sm-telemetry">
              <span>Elev {Math.round(light.elevation)}°</span><span>Azim {Math.round(light.azimuth)}°</span><span>No. 01</span>
            </div>
          </div>
        </section>
      </div>
      <EmbossDialog open={editing} onClose={() => setEditing(false)} />
    </main>
  );
};

export default SilentMonolithExperience;
