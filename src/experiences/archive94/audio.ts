export class ArchiveAudio {
  private context: AudioContext | null = null;
  private output: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private motorNodes: AudioScheduledSourceNode[] = [];

  enable() {
    const WindowAudio = window.AudioContext ?? (window as Window & {
      webkitAudioContext?: typeof AudioContext;
    }).webkitAudioContext;
    if (!WindowAudio) return false;

    try {
      if (!this.context) {
        const context = new WindowAudio();
        this.context = context;
        const output = context.createGain();
        output.gain.value = 0;
        output.connect(context.destination);
        this.output = output;

        const relay = context.createOscillator();
        const relayGain = context.createGain();
        relay.type = 'triangle';
        relay.frequency.value = 55;
        relayGain.gain.value = 0.024;
        relay.connect(relayGain).connect(output);
        relay.start();

        const noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        this.noiseBuffer = noise;
      }

      void this.context.resume().catch(() => undefined);
      this.setVolume(0.55);
      this.click(true);
      return true;
    } catch {
      this.dispose();
      return false;
    }
  }

  private setVolume(volume: number) {
    if (!this.context || !this.output) return;
    const time = this.context.currentTime;
    this.output.gain.cancelScheduledValues(time);
    this.output.gain.setTargetAtTime(volume, time, 0.018);
  }

  mute() {
    this.setVolume(0);
    this.stopMotor();
  }

  dispose() {
    this.stopMotor();
    if (this.context) void this.context.close().catch(() => undefined);
    this.context = null;
    this.output = null;
    this.noiseBuffer = null;
  }

  private tone(type: OscillatorType, from: number, to: number, duration: number, volume: number, delay = 0) {
    const context = this.context;
    if (!context || !this.output) return;
    const start = context.currentTime + delay;
    const voice = context.createOscillator();
    const envelope = context.createGain();
    voice.type = type;
    voice.frequency.setValueAtTime(from, start);
    voice.frequency.exponentialRampToValueAtTime(to, start + duration);
    envelope.gain.setValueAtTime(0.001, start);
    envelope.gain.linearRampToValueAtTime(volume, start + 0.004);
    envelope.gain.exponentialRampToValueAtTime(0.001, start + duration);
    voice.connect(envelope).connect(this.output);
    voice.onended = () => envelope.disconnect();
    voice.start(start);
    voice.stop(start + duration);
    return voice;
  }

  private noise(frequency: number, duration: number, volume: number, delay = 0) {
    const context = this.context;
    if (!context || !this.output || !this.noiseBuffer) return;
    const start = context.currentTime + delay;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    source.buffer = this.noiseBuffer;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(frequency, start);
    filter.frequency.exponentialRampToValueAtTime(frequency * 0.55, start + duration);
    envelope.gain.setValueAtTime(0.001, start);
    envelope.gain.linearRampToValueAtTime(volume, start + 0.005);
    envelope.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(filter).connect(envelope).connect(this.output);
    source.onended = () => envelope.disconnect();
    source.start(start, Math.random() * 0.5);
    source.stop(start + duration);
    return source;
  }

  click(relay = false) {
    this.noise(relay ? 1700 : 2800, 0.035, relay ? 0.36 : 0.23);
    this.tone('triangle', relay ? 165 : 380, 95, 0.036, 0.14);
    if (relay) this.noise(1000, 0.03, 0.17, 0.044);
  }

  ping() {
    this.tone('sine', 1050, 680, 0.3, 0.13);
    this.tone('sine', 1750, 1580, 0.12, 0.035, 0.055);
  }

  print() {
    this.stopMotor();
    for (let step = 0; step < 20; step++) {
      const delay = 0.09 + step * 0.048;
      const motor = this.tone('square', 140 + (step % 4) * 31, 115, 0.039, 0.037, delay);
      const paper = this.noise(1650, 0.032, 0.095, delay);
      if (motor && paper) this.motorNodes.push(motor, paper);
    }
  }

  private stopMotor() {
    for (const node of this.motorNodes) node.stop();
    this.motorNodes = [];
  }

  stamp() {
    this.tone('triangle', 125, 43, 0.12, 0.3);
    this.noise(780, 0.09, 0.35);
  }

  tear() {
    for (let tooth = 0; tooth < 8; tooth++) {
      this.noise(3800 - tooth * 235, 0.052, 0.35 - tooth * 0.026, tooth * 0.022);
    }
  }
}
