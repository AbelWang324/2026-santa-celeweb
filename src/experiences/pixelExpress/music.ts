const TRACKS = [
  {
    name: 'Platform Lights', bpm: 107,
    lead: [76, 0, 79, 81, 79, 76, 74, 0, 72, 0, 74, 76, 72, 67, 69, 0,
      77, 0, 81, 84, 83, 81, 77, 0, 79, 77, 74, 71, 74, 76, 72, 0],
    chords: [[48, 55, 60, 64], [45, 52, 57, 60], [41, 53, 57, 60], [43, 55, 59, 62]],
  },
  {
    name: 'Cocoa by Starlight', bpm: 93,
    lead: [78, 0, 74, 69, 71, 74, 76, 0, 78, 76, 73, 69, 76, 0, 73, 0,
      71, 0, 74, 78, 81, 0, 78, 76, 74, 73, 71, 67, 69, 73, 74, 0],
    chords: [[50, 57, 62, 66], [45, 57, 61, 64], [47, 54, 59, 62], [43, 55, 59, 62]],
  },
  {
    name: 'Snowbound Postcard', bpm: 119,
    lead: [72, 75, 79, 0, 82, 79, 75, 0, 70, 74, 77, 81, 79, 77, 74, 0,
      75, 79, 84, 0, 82, 79, 77, 75, 74, 77, 79, 86, 82, 79, 72, 0],
    chords: [[48, 55, 60, 63], [46, 53, 58, 62], [44, 51, 56, 60], [43, 55, 58, 62]],
  },
];

export const TRACK_NAMES = TRACKS.map(({ name }) => name);

export class Chiptune {
  private context: AudioContext | undefined;
  private output: GainNode | undefined;
  private song: GainNode | undefined;
  private analyzer: AnalyserNode | undefined;
  private bins = new Uint8Array(64);
  private noise: AudioBuffer | undefined;
  private timer: number | undefined;
  private nextBeat = 0;
  private step = 0;
  private track = 0;
  private playing = false;
  private muted = false;

  private open() {
    if (!this.context) {
      try {
        this.context = new AudioContext();
      } catch {
        return false;
      }
      const ctx = this.context;
      this.output = ctx.createGain();
      this.output.gain.value = this.muted ? 0 : .54;
      this.output.connect(ctx.destination);
      this.analyzer = ctx.createAnalyser();
      this.analyzer.fftSize = 128;
      this.analyzer.smoothingTimeConstant = .73;
      this.analyzer.connect(this.output);
      this.noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .19), ctx.sampleRate);
      const samples = this.noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    if (this.context.state === 'suspended') void this.context.resume().catch(() => undefined);
    return true;
  }

  private tone(target: AudioNode, note: number, wave: OscillatorType, at: number, duration: number, volume: number) {
    const ctx = this.context;
    if (!ctx || !note) return;
    const oscillator = ctx.createOscillator();
    oscillator.type = wave;
    oscillator.frequency.value = 440 * 2 ** ((note - 69) / 12);
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(.0001, at);
    envelope.gain.exponentialRampToValueAtTime(volume, at + .012);
    envelope.gain.exponentialRampToValueAtTime(Math.max(.0002, volume * .37), at + duration * .7);
    envelope.gain.exponentialRampToValueAtTime(.0001, at + duration);
    oscillator.connect(envelope);
    envelope.connect(target);
    oscillator.start(at);
    oscillator.stop(at + duration);
  }

  private percussion(target: AudioNode, at: number, length: number, volume: number) {
    const ctx = this.context;
    if (!ctx || !this.noise) return;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = length > .1 ? 1100 : 5100;
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(volume, at);
    envelope.gain.exponentialRampToValueAtTime(.0001, at + length);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(target);
    source.start(at);
    source.stop(at + length);
  }

  private schedule = () => {
    const ctx = this.context;
    if (!ctx || !this.song || ctx.state !== 'running') return;
    const song = TRACKS[this.track];
    const beat = 30 / song.bpm;
    if (this.nextBeat < ctx.currentTime - .2) this.nextBeat = ctx.currentTime + .025;
    while (this.nextBeat < ctx.currentTime + .15) {
      const step = this.step % song.lead.length;
      const chord = song.chords[Math.floor(step / 8)];
      const at = this.nextBeat;
      const note = song.lead[step];
      this.tone(this.song, note, 'square', at, beat * (song.lead[(step + 1) % song.lead.length] ? .7 : 1.24), .053);
      if (step % 2 === 0) this.tone(this.song, chord[step % 8 === 6 ? 1 : 0] - 12, 'triangle', at, beat * 1.55, .094);
      const arp = [1, 2, 3, 2, 1, 3, 2, 3][step % 8];
      this.tone(this.song, chord[arp], 'triangle', at + .035, beat * .68, .047);
      if (step % 8 === 4) this.percussion(this.song, at, .135, .038);
      else if (step % 2 === 1) this.percussion(this.song, at, .062, .021);
      this.nextBeat += beat;
      this.step++;
    }
  };

  private startSong() {
    if (!this.context || !this.analyzer) return;
    this.song = this.context.createGain();
    this.song.gain.setValueAtTime(.001, this.context.currentTime);
    this.song.gain.setTargetAtTime(1, this.context.currentTime, .14);
    this.song.connect(this.analyzer);
    this.nextBeat = this.context.currentTime + .035;
    this.schedule();
    this.timer = window.setInterval(this.schedule, 40);
  }

  private stopSong() {
    if (this.timer !== undefined) window.clearInterval(this.timer);
    this.timer = undefined;
    const song = this.song;
    if (song && this.context) {
      song.gain.setTargetAtTime(.0001, this.context.currentTime, .035);
      window.setTimeout(() => song.disconnect(), 330);
    }
    this.song = undefined;
  }

  play() {
    if (this.playing) return true;
    if (!this.open()) return false;
    this.playing = true;
    this.startSong();
    return true;
  }

  pause() {
    this.playing = false;
    this.stopSong();
  }

  next() {
    this.track = (this.track + 1) % TRACKS.length;
    this.step = 0;
    if (this.playing) {
      this.stopSong();
      this.startSong();
    }
    return this.track;
  }

  mute(muted: boolean) {
    this.muted = muted;
    if (this.output && this.context) this.output.gain.setTargetAtTime(muted ? 0 : .54, this.context.currentTime, .055);
  }

  chime(kind: 'gift' | 'wish' | 'cocoa' | 'train' | 'final') {
    if (this.muted || !this.open() || !this.context || !this.output) return;
    const notes = {
      gift: [76, 81, 85], wish: [72, 76, 79, 84], cocoa: [67, 72, 76],
      train: [57, 64, 69], final: [72, 76, 79, 84, 88, 91, 96],
    }[kind];
    const at = this.context.currentTime + .023;
    notes.forEach((note, i) => {
      this.tone(this.output!, note, kind === 'train' ? 'triangle' : 'square', at + i * .085, .2, .08);
      if (kind === 'final') this.tone(this.output!, note - 12, 'triangle', at + i * .085, .29, .095);
    });
  }

  drawMeter(ctx: CanvasRenderingContext2D) {
    ctx.clearRect(0, 0, 112, 22);
    if (this.analyzer && this.playing && !this.muted) this.analyzer.getByteFrequencyData(this.bins);
    else this.bins.fill(0);
    for (let bar = 0; bar < 16; bar++) {
      const energy = this.bins[bar] * .83 + (this.bins[bar + 12] ?? 0) * .17;
      const height = Math.min(7, Math.round(energy / 21));
      for (let dot = 0; dot < 7; dot++) {
        ctx.fillStyle = dot < height ? (dot < 4 ? '#ffbe5c' : '#f58a53') : '#342942';
        ctx.fillRect(bar * 7, 19 - dot * 3, 5, 2);
      }
    }
  }

  dispose() {
    this.pause();
    if (this.context) void this.context.close().catch(() => undefined);
    this.context = undefined;
    this.analyzer = undefined;
    this.output = undefined;
  }
}
