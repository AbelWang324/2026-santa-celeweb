import { Vector3 } from 'three';
import type { Camera } from 'three';
import { seededRandom } from './cloud';

const hearth = new Vector3(-2.3, 0.7, 0.15);
const windowPosition = new Vector3(1.6, 2.5, -2.0);
const notes = [261.63, 329.63, 392, 523.25, 587.33, 659.25];

export class HearthSound {
  private readonly context = new AudioContext();
  private readonly master = this.context.createGain();
  private readonly heat = this.context.createGain();
  private readonly air = this.context.createGain();
  private readonly firePan = this.context.createStereoPanner();
  private readonly windowPan = this.context.createStereoPanner();
  private readonly direction = new Vector3();
  private readonly offset = new Vector3();
  private readonly random = seededRandom(481);
  private active = false;
  private nextMix = 0;
  private nextNote = 0;

  constructor() {
    const audio = this.context;
    this.master.gain.value = 0;
    this.heat.gain.value = 0.09;
    this.air.gain.value = 0.08;
    this.master.connect(audio.destination);
    this.heat.connect(this.firePan).connect(this.master);
    this.air.connect(this.windowPan).connect(this.master);
    this.noise(true).connect(this.heat);
    this.noise(false).connect(this.air);
  }

  private noise(crackle: boolean) {
    const audio = this.context;
    const length = audio.sampleRate * 6;
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const sound = buffer.getChannelData(0);
    let tail = 0;
    let breeze = 0;
    for (let i = 0; i < length; i++) {
      const sample = this.random() * 2 - 1;
      breeze = breeze * 0.92 + sample * 0.08;
      if (crackle) {
        if (this.random() > 0.99946) tail += this.random() * 0.67;
        sound[i] = sample * (0.048 + tail) + breeze * 0.33;
        tail *= 0.991;
      } else {
        sound[i] = breeze * (0.48 + 0.18 * Math.sin(i / length * Math.PI * 4));
      }
    }
    const loop = audio.createBufferSource();
    loop.buffer = buffer;
    loop.loop = true;
    const filter = audio.createBiquadFilter();
    filter.type = crackle ? 'lowpass' : 'bandpass';
    filter.frequency.value = crackle ? 1630 : 360;
    filter.Q.value = 0.54;
    loop.connect(filter);
    loop.start();
    return filter;
  }

  async setEnabled(enabled: boolean) {
    if (enabled) await this.context.resume();
    if (this.context.state === 'closed') return;
    this.active = enabled;
    const now = this.context.currentTime;
    this.master.gain.setTargetAtTime(enabled ? 0.49 : 0, now, 0.17);
    if (enabled) this.nextNote = now + 0.16;
  }

  update(camera: Camera, inCabin: boolean) {
    const now = this.context.currentTime;
    if (!this.active || now < this.nextMix) return;
    this.nextMix = now + 0.09;
    const fireDistance = camera.position.distanceTo(hearth);
    const windowDistance = camera.position.distanceTo(windowPosition);
    this.direction.setFromMatrixColumn(camera.matrixWorld, 0);
    this.heat.gain.setTargetAtTime(inCabin ? 0.09 + 4.8 / (8 + fireDistance ** 2) : 0.09, now, 0.24);
    this.air.gain.setTargetAtTime(inCabin ? 0.055 + 4.2 / (10 + windowDistance ** 2) : 0.11, now, 0.24);
    this.firePan.pan.setTargetAtTime(this.offset.subVectors(hearth, camera.position).normalize().dot(this.direction) * 0.82, now, 0.2);
    this.windowPan.pan.setTargetAtTime(this.offset.subVectors(windowPosition, camera.position).normalize().dot(this.direction) * 0.82, now, 0.2);
    if (now >= this.nextNote) {
      this.chime(now, inCabin ? 0.052 + 0.19 / (2 + windowDistance) : 0.08);
      this.nextNote = now + 2.65 + this.random() * 3.75;
    }
  }

  private chime(now: number, loudness: number) {
    const audio = this.context;
    const fundamental = notes[Math.floor(this.random() * notes.length)];
    for (const [multiple, level, release] of [[1, 0.29, 4.6], [2.002, 0.1, 2.2], [3.008, 0.043, 1.17]]) {
      const voice = audio.createOscillator();
      const envelope = audio.createGain();
      voice.frequency.value = fundamental * multiple;
      envelope.gain.setValueAtTime(0.0001, now);
      envelope.gain.exponentialRampToValueAtTime(loudness * level, now + 0.17);
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + release);
      voice.connect(envelope).connect(this.windowPan);
      voice.start(now);
      voice.stop(now + release + 0.02);
    }
  }

  dispose() {
    this.active = false;
    void this.context.close().catch(() => undefined);
  }
}
