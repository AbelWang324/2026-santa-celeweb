import { randomFrom } from './engraving';

// Ratios, amplitudes and decay times for the hum, prime, tierce and upper partials.
const bronze = [
  [0.5, 0.24, 5.4], [1, 0.23, 4.1], [1.19, 0.14, 3.4], [1.51, 0.085, 2.8],
  [2.01, 0.13, 3.7], [2.42, 0.08, 2.1], [2.74, 0.055, 1.65], [3.91, 0.04, 0.85],
  [5.07, 0.032, 0.42], [6.38, 0.02, 0.29],
];

export function createSanctumAudio() {
  const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Audio) return;
  const audio = new Audio();
  const random = randomFrom(122413);
  const master = audio.createGain();
  const limiter = audio.createDynamicsCompressor();
  master.gain.value = 0.64;
  limiter.threshold.value = -16;
  master.connect(limiter).connect(audio.destination);

  const reverb = audio.createConvolver();
  const wet = audio.createGain();
  const stone = audio.createBiquadFilter();
  stone.type = 'lowpass';
  stone.frequency.value = 1850;
  wet.gain.value = 0.44;
  const impulse = audio.createBuffer(2, Math.round(audio.sampleRate * 5.8), audio.sampleRate);
  for (let channel = 0; channel < impulse.numberOfChannels; channel++) {
    const samples = impulse.getChannelData(channel);
    let previous = 0;
    for (let i = 0; i < samples.length; i++) {
      previous = previous * 0.58 + (random() * 2 - 1) * 0.42;
      const time = i / audio.sampleRate;
      const swell = Math.min(1, time * 23);
      samples[i] = previous * swell * (1 - i / samples.length) ** 3.3;
    }
  }
  reverb.buffer = impulse;
  reverb.connect(stone).connect(wet).connect(master);

  const wind = audio.createBufferSource();
  const noise = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate);
  const samples = noise.getChannelData(0);
  let gust = 0;
  for (let i = 0; i < samples.length; i++) {
    gust = gust * 0.89 + (random() * 2 - 1) * 0.11;
    samples[i] = gust;
  }
  wind.buffer = noise;
  wind.loop = true;
  wind.loopStart = 0.15;
  wind.loopEnd = 3.85;
  const air = audio.createBiquadFilter();
  air.type = 'bandpass';
  air.frequency.value = 260;
  air.Q.value = 0.75;
  const breath = audio.createGain();
  breath.gain.value = 0.18;
  wind.connect(air).connect(breath).connect(master);
  breath.connect(reverb);

  const swell = audio.createOscillator();
  const sweep = audio.createGain();
  const airflow = audio.createGain();
  swell.frequency.value = 0.125;
  sweep.gain.value = 100;
  airflow.gain.value = 0.065;
  swell.connect(sweep).connect(air.frequency);
  swell.connect(airflow).connect(breath.gain);
  swell.start();
  wind.start();

  const drone = audio.createGain();
  drone.gain.value = 0.027;
  drone.connect(master);
  for (const frequency of [47.4, 71.1, 95.3]) {
    const voice = audio.createOscillator();
    voice.type = frequency < 50 ? 'triangle' : 'sine';
    voice.frequency.value = frequency;
    voice.connect(drone);
    voice.start();
  }

  let pending: Promise<void> | undefined;
  function resume() {
    if (audio.state !== 'running') {
      pending ??= audio.resume().catch(() => {}).finally(() => { pending = undefined; });
    }
  }

  return {
    resume,
    setMuted(muted: boolean) {
      if (!muted) resume();
      const now = audio.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(muted ? 0 : 0.64, now, 0.11);
    },
    toll(strength: number, tarot = false) {
      resume();
      const at = audio.currentTime + 0.012;
      const root = tarot ? 218 : 147 - strength * 11;
      for (const [index, [ratio, level, decay]] of bronze.entries()) {
        const partial = audio.createOscillator();
        const envelope = audio.createGain();
        partial.frequency.setValueAtTime(root * ratio, at);
        partial.frequency.exponentialRampToValueAtTime(root * ratio * 0.999, at + 0.23);
        const amplitude = level * strength * (tarot ? 0.55 : 1);
        envelope.gain.setValueAtTime(0.0001, at);
        envelope.gain.exponentialRampToValueAtTime(Math.max(0.00012, amplitude), at + 0.005 + index * 0.0015);
        envelope.gain.exponentialRampToValueAtTime(Math.max(0.00011, amplitude * 0.29), at + decay * 0.3);
        envelope.gain.exponentialRampToValueAtTime(0.0001, at + decay);
        partial.connect(envelope).connect(master);
        envelope.connect(reverb);
        partial.start(at);
        partial.stop(at + decay + 0.035);
        partial.onended = () => { partial.disconnect(); envelope.disconnect(); };
      }
    },
    dispose() { void audio.close().catch(() => {}); },
  };
}
