import { randomSource } from './cloud';

export class WinterSound {
  private readonly context = new AudioContext();
  private readonly master = this.context.createGain();
  private readonly windLevel = this.context.createGain();
  private readonly sources: AudioScheduledSourceNode[] = [];

  constructor() {
    const ctx = this.context;
    const random = randomSource(2414);
    const length = Math.floor(ctx.sampleRate * 4);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
      const samples = buffer.getChannelData(channel);
      let wind = 0;
      for (let i = 0; i < samples.length; i++) {
        wind = (wind + (random() * 2 - 1) * 0.024) / 1.024;
        samples[i] = wind * Math.min(1, i / 300, (samples.length - i) / 300);
      }
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const wind = ctx.createBiquadFilter();
    wind.type = 'bandpass';
    wind.frequency.value = 380;
    wind.Q.value = 0.48;
    this.windLevel.gain.value = 0.9;
    noise.connect(wind).connect(this.windLevel).connect(this.master);
    noise.start();
    this.sources.push(noise);

    const breath = ctx.createOscillator();
    const windMotion = ctx.createGain();
    breath.frequency.value = 0.12;
    windMotion.gain.value = 0.28;
    breath.connect(windMotion).connect(this.windLevel.gain);
    breath.start();
    this.sources.push(breath);

    for (const [i, frequency] of [147.3, 220.5, 332.9, 591.4].entries()) {
      const resonator = ctx.createOscillator();
      const level = ctx.createGain();
      const pan = ctx.createStereoPanner();
      const swell = ctx.createOscillator();
      const depth = ctx.createGain();
      resonator.frequency.value = frequency;
      level.gain.value = 0.011 / (i + 1);
      pan.pan.value = i % 2 === 0 ? -0.47 : 0.48;
      swell.frequency.value = 0.069 + i * 0.023;
      depth.gain.value = level.gain.value * 0.61;
      swell.connect(depth).connect(level.gain);
      resonator.connect(level).connect(pan).connect(this.master);
      resonator.start();
      swell.start();
      this.sources.push(resonator, swell);
    }
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);
  }

  async setEnabled(enabled: boolean) {
    if (enabled) await this.context.resume();
    if (this.context.state !== 'closed') this.master.gain.setTargetAtTime(enabled ? 0.65 : 0, this.context.currentTime, 0.17);
  }

  storm(active: boolean) {
    if (this.context.state !== 'closed') this.windLevel.gain.setTargetAtTime(active ? 2.05 : 0.9, this.context.currentTime, 0.25);
  }

  dispose() {
    this.sources.forEach(source => source.stop());
    void this.context.close();
  }
}
