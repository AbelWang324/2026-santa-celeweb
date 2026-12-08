import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ExperienceProps } from '../types';
import { ArchiveAudio } from './audio';
import { Rocker, RotaryDial, Snow } from './Hardware';
import { Printer } from './Printer';
import { Radar } from './Radar';
import './archive94.css';

type Sound = 'click' | 'ping' | 'print' | 'stamp' | 'tear';

const Archive94Experience: React.FC<ExperienceProps> = ({ onBack }) => {
  const [rpm, setRpm] = useState(13);
  const [gain, setGain] = useState(57);
  const [aurora, setAurora] = useState(true);
  const [snow, setSnow] = useState(false);
  const [radar, setRadar] = useState(true);
  const [booting, setBooting] = useState(true);
  const [soundOn, setSoundOn] = useState(false);
  const [audio] = useState(() => new ArchiveAudio());
  const soundEnabled = useRef(false);
  const lastTick = useRef(-Infinity);

  useEffect(() => {
    const boot = window.setTimeout(() => setBooting(false), 900);
    return () => window.clearTimeout(boot);
  }, []);

  useEffect(() => () => audio.dispose(), [audio]);

  const play = useCallback((sound: Sound) => {
    if (soundEnabled.current) audio[sound]();
  }, [audio]);

  const ping = useCallback(() => play('ping'), [play]);
  const selectCity = useCallback(() => play('click'), [play]);

  function toggleSound() {
    if (soundEnabled.current) {
      audio.mute();
      soundEnabled.current = false;
    } else {
      soundEnabled.current = audio.enable();
    }
    setSoundOn(soundEnabled.current);
  }

  function dialTick() {
    const now = performance.now();
    if (now - lastTick.current < 53) return;
    lastTick.current = now;
    play('click');
  }

  return (
    <div className="a94">
      <header className="a94-status-bar">
        <button type="button" className="a94-back" onClick={onBack}><span aria-hidden="true">←</span> HUB</button>
        <span className="a94-date">NP-ARCHIVE <i>//</i> DEC 24 1994</span>
        <span className="a94-coordinate">90.00°N ARCTIC STATION</span>
        <span className="a94-telemetry" data-active={radar}><i /> SLEIGH TELEMETRY<span className="a94-telemetry-state">: {radar ? 'ACTIVE' : 'STANDBY'}</span></span>
        <button type="button" className="a94-audio" aria-pressed={soundOn} aria-label={`Turn audio ${soundOn ? 'off' : 'on'}`} onClick={toggleSound}>
          <svg width="17" height="14" viewBox="0 0 17 14" fill="none" aria-hidden="true">
            <path d="M1 5h3l4-3v10L4 9H1z" stroke="currentColor" strokeLinejoin="round" />
            {soundOn ? <path d="M10 4a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10" stroke="currentColor" /> : <path d="m11 5 4 4m0-4-4 4" stroke="currentColor" />}
          </svg>
          AUDIO {soundOn ? 'ON' : 'OFF'}
        </button>
      </header>

      <main className="a94-console">
        <section className="a94-radar-panel" aria-labelledby="a94-title">
          <header className="a94-title-block">
            <p><span>FIELD OFFICE N° 01</span> NORTH POLE ARCHIVE &apos;94</p>
            <h1 id="a94-title">NORTH POLE LOGISTICS</h1>
          </header>
          <Radar rpm={rpm} gain={gain} aurora={aurora} active={radar && !booting} onPing={ping} onSelect={selectCity} />
        </section>

        <div className="a94-deck">
          <section className="a94-controls a94-panel" aria-labelledby="a94-controls-heading">
            <header className="a94-panel-header">
              <div><span className="a94-panel-code">EC–02</span><h2 id="a94-controls-heading">Environmental Controls</h2></div>
              <span className="a94-control-hint">DRAG / SCROLL DIALS</span>
            </header>
            <div className="a94-hardware">
              <div className="a94-dial-bank">
                <RotaryDial label="SWEEP RPM / AURORA FREQ" value={rpm} unit="RPM" min={3} max={24} onChange={(value) => { setRpm(value); dialTick(); }} />
                <RotaryDial label="SNOW DENSITY / GAIN" value={gain} unit="%" min={12} max={100} metal onChange={(value) => { setGain(value); dialTick(); }} />
              </div>
              <div className="a94-rocker-bank">
                <Rocker label="AURORA" enabled={aurora} onChange={() => { setAurora(!aurora); play('click'); }} />
                <Rocker label="SNOW" enabled={snow} onChange={() => { setSnow(!snow); play('click'); }} />
                <Rocker label="RADAR" enabled={radar} onChange={() => { setRadar(!radar); play('click'); if (!radar) ping(); }} />
              </div>
            </div>
          </section>
          <Printer play={play} />
        </div>
      </main>
      {snow && <Snow gain={gain} />}
      {booting && (
        <button className="a94-boot" type="button" aria-label="Skip Sleigh OS self-test" onClick={() => setBooting(false)}>
          <span className="a94-boot-text">
            <strong>NP-ARCHIVE // BIOS 09.04</strong>
            <span>BOOTING SLEIGH OS v9.4…</span>
            <span>POLAR RELAY <b>OK</b></span>
            <span>THERMAL FEED <b>OK</b></span>
            <span className="a94-boot-progress" />
            <small>CLICK TO SKIP</small>
          </span>
        </button>
      )}
    </div>
  );
};

export default Archive94Experience;
