import { useCallback, useEffect, useRef, useState } from 'react';

interface Instrument {
  context: AudioContext;
  gain: GainNode;
  lastNote: number;
}

const PITCHES = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];

export function useFacetAudio() {
  const instrument = useRef<Instrument>();
  const active = useRef(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => () => {
    const audio = instrument.current;
    active.current = false;
    instrument.current = undefined;
    if (audio) void audio.context.close().catch(() => {});
  }, []);

  const toggle = useCallback(async () => {
    let audio = instrument.current;
    if (active.current && audio) {
      const now = audio.context.currentTime;
      audio.gain.gain.setTargetAtTime(0, now, 0.020);
      active.current = false;
      setEnabled(false);
      return;
    }

    try {
      if (!audio) {
        const context = new AudioContext();
        const gain = context.createGain();
        gain.gain.value = 0;
        gain.connect(context.destination);
        audio = { context, gain, lastNote: -Infinity };
        instrument.current = audio;
      }
      active.current = true;
      await audio.context.resume();
      if (instrument.current !== audio || !active.current) return;
      audio.gain.gain.setTargetAtTime(0.55, audio.context.currentTime, 0.020);
      setEnabled(true);
    } catch {
      active.current = false;
      setEnabled(false);
    }
  }, []);

  const play = useCallback((tier: number, facet: number) => {
    const audio = instrument.current;
    if (!active.current || !audio || audio.context.state !== 'running') return;
    const now = audio.context.currentTime;
    if (now - audio.lastNote < 0.10) return;
    audio.lastNote = now;
    const frequency = PITCHES[tier * 2 + facet % 3];
    const partials = [
      { ratio: 1, amplitude: 0.085, attack: 0.014, release: 2.15 },
      { ratio: 2.002, amplitude: 0.019, attack: 0.011, release: 1.20 },
      { ratio: 3.99, amplitude: 0.008, attack: 0.009, release: 0.46 },
    ];
    for (const partial of partials) {
      const harmonic = audio.context.createOscillator();
      const envelope = audio.context.createGain();
      harmonic.frequency.value = frequency * partial.ratio;
      envelope.gain.setValueAtTime(0.0001, now);
      envelope.gain.exponentialRampToValueAtTime(partial.amplitude, now + partial.attack);
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + partial.release);
      harmonic.connect(envelope).connect(audio.gain);
      harmonic.start(now);
      harmonic.stop(now + partial.release + 0.01);
      harmonic.onended = () => { harmonic.disconnect(); envelope.disconnect(); };
    }
  }, []);

  return { enabled, toggle, play };
}
