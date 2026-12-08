const midiFrequency = (note: number) => 440 * 2 ** ((note - 69) / 12);

export class PocketAudio {
  private context?: AudioContext;
  private output?: GainNode;
  private noise?: AudioBuffer;
  private enabled = true;

  wake() {
    if (!this.enabled) return;
    if (!this.context) {
      const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Audio) return;
      try {
        this.context = new Audio();
        this.output = this.context.createGain();
        this.output.gain.value = 0.62;
        this.output.connect(this.context.destination);
      } catch {
        return;
      }
    }
    if (this.context.state === 'suspended') void this.context.resume().catch(() => undefined);
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (enabled) this.wake();
    if (this.context && this.output) {
      this.output.gain.setTargetAtTime(enabled ? 0.62 : 0, this.context.currentTime, 0.012);
    }
  }

  dispose() {
    if (this.context) void this.context.close().catch(() => undefined);
    this.context = undefined;
    this.output = undefined;
    this.noise = undefined;
  }

  private tone(note: number, length: number, volume: number, type: OscillatorType, delay = 0, endNote = note) {
    const ctx = this.context;
    if (!this.enabled || !ctx || !this.output) return;
    const start = ctx.currentTime + delay;
    const end = start + length;
    const oscillator = ctx.createOscillator();
    const envelope = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(midiFrequency(note), start);
    if (endNote !== note) oscillator.frequency.exponentialRampToValueAtTime(midiFrequency(endNote), end);
    envelope.gain.setValueAtTime(0.001, start);
    envelope.gain.linearRampToValueAtTime(volume, start + 0.004);
    envelope.gain.exponentialRampToValueAtTime(0.001, end);
    oscillator.connect(envelope).connect(this.output);
    oscillator.start(start);
    oscillator.stop(end + 0.005);
  }

  private hiss(length: number, volume: number, frequency: number, delay = 0) {
    const ctx = this.context;
    if (!this.enabled || !ctx || !this.output) return;
    if (!this.noise) {
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const samples = this.noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const start = ctx.currentTime + delay;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(volume, start);
    envelope.gain.exponentialRampToValueAtTime(0.001, start + length);
    source.connect(filter).connect(envelope).connect(this.output);
    source.start(start, Math.random() * 0.7);
    source.stop(start + length + 0.005);
  }

  click() {
    this.hiss(0.034, 0.14, 1100);
    this.tone(47, 0.026, 0.055, 'triangle', 0, 39);
  }

  insert() {
    this.hiss(0.08, 0.36, 1850);
    this.tone(54, 0.053, 0.17, 'triangle', 0, 35);
    this.tone(76, 0.08, 0.1, 'square', 0.42);
    this.tone(88, 0.39, 0.13, 'square', 0.54);
    this.tone(76, 0.24, 0.045, 'triangle', 0.57);
  }

  reward() {
    [72, 76, 79].forEach((note, i) => this.tone(note, 0.14, 0.085, 'square', i * 0.06));
  }

  bump() {
    this.hiss(0.14, 0.18, 850);
    this.tone(57, 0.17, 0.13, 'square', 0, 35);
  }

  drop() {
    this.tone(72, 0.15, 0.1, 'square', 0, 49);
  }

  bell() {
    this.tone(93, 0.21, 0.075, 'square');
    this.tone(100, 0.13, 0.04, 'triangle', 0.028);
  }

  fill() {
    for (let i = 0; i < 3; i++) this.hiss(0.09, 0.16, 1200 + i * 900, i * 0.062);
    this.tone(93, 0.22, 0.085, 'square', 0.19);
  }

  track(channel: number, note: number, duration: number, step: number) {
    if (channel === 3) {
      this.hiss(step % 4 === 0 ? 0.12 : 0.055, 0.16, step % 4 === 0 ? 700 : 3300);
      if (step % 4 === 0) this.tone(45, 0.09, 0.16, 'triangle', 0, 28);
      return;
    }
    this.tone(note, duration * (channel === 1 ? 0.65 : 0.9), [0.105, 0.06, 0.15][channel], channel === 2 ? 'triangle' : 'square');
  }
}
