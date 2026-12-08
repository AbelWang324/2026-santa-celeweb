import { useCallback, useEffect, useRef, useState } from 'react';

const programs = [
  { notes: [392, 587.33, 523.25, 783.99, 587.33], beat: 0.63, decay: 1.35 },
  { notes: [261.63, 329.63, 392, 493.88, 329.63, 293.66], beat: 0.49, decay: 1.12 },
  { notes: [440, 659.25, 880, 698.46, 587.33], beat: 0.74, decay: 1.72 },
];

type PressSound = 'click' | 'page' | 'stamp';

function noiseBuffer(context: AudioContext) {
  const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index++) {
    const sample = Math.random() * 2 - 1;
    samples[index] = sample * (Math.abs(sample) > 0.993 ? 0.9 : 0.18);
  }
  return buffer;
}

function rustle(context: AudioContext, output: AudioNode, buffer: AudioBuffer,
  start: number, length: number, frequency: number, volume: number) {
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = frequency;
  filter.Q.value = 0.72;
  const envelope = context.createGain();
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(volume, start + 0.014);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + length);
  source.connect(filter).connect(envelope).connect(output);
  source.start(start, Math.random());
  source.stop(start + length + 0.02);
  source.onended = () => {
    source.disconnect();
    filter.disconnect();
    envelope.disconnect();
  };
}

function chime(context: AudioContext, output: AudioNode, frequency: number, start: number,
  duration: number, volume: number, type: OscillatorType = 'sine') {
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(volume, start + 0.009);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(envelope).connect(output);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.01);
  oscillator.onended = () => {
    oscillator.disconnect();
    envelope.disconnect();
  };
}

export function usePressAudio() {
  const [enabled, setEnabled] = useState(false);
  const [playing, setPlaying] = useState<number | null>(null);
  const enabledRef = useRef(false);
  const engine = useRef<{ context: AudioContext; noise: AudioBuffer; output: GainNode } | null>(null);
  const radio = useRef<{ output: GainNode; timer: number } | null>(null);

  const startAudio = useCallback(() => {
    try {
      if (!engine.current) {
        const context = new AudioContext();
        const output = context.createGain();
        output.connect(context.destination);
        engine.current = { context, noise: noiseBuffer(context), output };
      }
      const { context, output } = engine.current;
      output.gain.setTargetAtTime(1, context.currentTime, 0.015);
      void context.resume().catch(() => {});
      return engine.current;
    } catch {
      return null;
    }
  }, []);

  const stopRadio = useCallback(() => {
    if (radio.current) {
      radio.current.output.disconnect();
      window.clearTimeout(radio.current.timer);
      radio.current = null;
    }
    setPlaying(null);
  }, []);

  const playSound = useCallback((sound: PressSound = 'click') => {
    if (!enabledRef.current || !engine.current) return;
    const { context, noise, output } = engine.current;
    const now = context.currentTime;
    if (sound === 'stamp') {
      rustle(context, output, noise, now, 0.18, 400, 0.33);
      chime(context, output, 72, now, 0.12, 0.24, 'triangle');
      rustle(context, output, noise, now + 0.09, 0.22, 1500, 0.16);
    } else if (sound === 'page') {
      rustle(context, output, noise, now, 0.28, 1100, 0.24);
      rustle(context, output, noise, now + 0.045, 0.19, 2300, 0.13);
    } else {
      rustle(context, output, noise, now, 0.065, 1900, 0.3);
      chime(context, output, 138, now, 0.04, 0.07, 'triangle');
    }
  }, []);

  const toggle = () => {
    if (enabledRef.current) {
      stopRadio();
      if (engine.current) {
        const { context, output } = engine.current;
        output.gain.setTargetAtTime(0, context.currentTime, 0.015);
      }
      enabledRef.current = false;
      setEnabled(false);
    } else if (startAudio()) {
      enabledRef.current = true;
      setEnabled(true);
      playSound();
    }
  };

  const tune = (index: number) => {
    stopRadio();
    if (playing === index) return;
    const audio = startAudio();
    if (!audio) return;
    enabledRef.current = true;
    setEnabled(true);

    const { context, noise, output } = audio;
    const program = programs[index];
    const bus = context.createGain();
    bus.connect(output);
    const start = context.currentTime + 0.025;
    const duration = program.notes.length * program.beat + program.decay;
    rustle(context, bus, noise, start, duration, 1450, 0.22);
    program.notes.forEach((note, step) => {
      const when = start + step * program.beat;
      chime(context, bus, note, when, program.decay, 0.115, 'triangle');
      chime(context, bus, note * 2.01, when, program.decay * 0.62, 0.026);
      chime(context, bus, note / 2, when + 0.023, program.decay * 0.92, 0.03);
      rustle(context, bus, noise, when + 0.12, 0.23, 970, 0.09);
    });
    radio.current = {
      output: bus,
      timer: window.setTimeout(stopRadio, (duration + 0.08) * 1000),
    };
    setPlaying(index);
  };

  useEffect(() => () => {
    if (radio.current) window.clearTimeout(radio.current.timer);
    if (engine.current) void engine.current.context.close().catch(() => {});
  }, []);

  return { enabled, playing, toggle, tune, playSound };
}
