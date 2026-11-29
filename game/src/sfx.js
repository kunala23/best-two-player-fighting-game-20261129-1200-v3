// Synthesised sound for Cinder Clash. No audio files: every effect is an
// oscillator or a burst of filtered noise, and the music is a small
// step-sequenced loop built from the same pieces. Nothing here runs until
// the player first presses a key or clicks, so autoplay rules never bite.

const MUSIC_BPM = 116;
const EIGHTH = 60 / MUSIC_BPM / 2;
// A-minor climb for the bass, pentatonic sparkle on top.
const BASS_LINE = [110, 0, 110, 130.81, 98, 0, 98, 116.54, 87.31, 0, 87.31, 98, 110, 0, 130.81, 146.83];
const SPARK_LINE = [440, 523.25, 659.25, 523.25, 440, 0, 587.33, 659.25, 523.25, 440, 0, 523.25, 659.25, 880, 659.25, 523.25];

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.muted = false;
    this.musicOn = false;
    this.musicTimer = null;
    this.step = 0;
    this.nextStepTime = 0;
  }

  // Call from a user gesture. Safe to call repeatedly; safe to never call.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.16;
      this.musicGain.connect(this.master);
    } catch {
      this.ctx = null;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.5, this.ctx.currentTime, 0.02);
    }
  }

  tone(freq, endFreq, dur, type, vol, dest) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(dest || this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, filterFreq) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  jab() { this.noise(0.07, 0.35, 2600); this.tone(210, 120, 0.06, 'square', 0.12); }
  kick() { this.noise(0.11, 0.5, 1500); this.tone(150, 60, 0.12, 'square', 0.2); }
  sweep() { this.noise(0.13, 0.42, 1100); this.tone(120, 55, 0.14, 'sawtooth', 0.14); }
  block() { this.tone(880, 660, 0.05, 'square', 0.12); this.noise(0.05, 0.2, 4200); }
  jump() { this.tone(280, 520, 0.14, 'sine', 0.12); }
  dash() { this.noise(0.09, 0.22, 3200); }
  bolt() { this.tone(720, 180, 0.22, 'sawtooth', 0.16); this.noise(0.14, 0.2, 2400); }
  clash() { this.noise(0.2, 0.55, 3200); this.tone(320, 70, 0.2, 'square', 0.18); }
  hurt() { this.tone(190, 90, 0.1, 'sawtooth', 0.16); }
  ko() {
    this.noise(0.5, 0.6, 900);
    this.tone(220, 38, 0.55, 'sawtooth', 0.28);
    this.tone(110, 55, 0.6, 'square', 0.18);
  }
  roundStart() { this.tone(523.25, 523.25, 0.1, 'square', 0.14); this.tone(783.99, 783.99, 0.22, 'square', 0.14); }
  click() { this.tone(660, 660, 0.05, 'sine', 0.12); }
  win() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      if (!this.ctx) return;
      const t0 = this.ctx.currentTime + i * 0.13;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.16, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + 0.32);
    });
  }

  startMusic() {
    if (!this.ctx || this.musicOn) return;
    this.musicOn = true;
    this.step = 0;
    this.nextStepTime = this.ctx.currentTime + 0.05;
    this.musicTimer = window.setInterval(() => this.scheduleMusic(), 90);
  }

  stopMusic() {
    this.musicOn = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  scheduleMusic() {
    if (!this.ctx || !this.musicOn) return;
    while (this.nextStepTime < this.ctx.currentTime + 0.25) {
      const i = this.step % 16;
      const bass = BASS_LINE[i];
      const spark = SPARK_LINE[i];
      const t0 = this.nextStepTime;
      if (bass) this.noteAt(bass, t0, EIGHTH * 0.95, 'triangle', 0.5, this.musicGain);
      if (spark && this.step % 2 === 0) this.noteAt(spark, t0, EIGHTH * 0.5, 'sine', 0.16, this.musicGain);
      if (this.step % 4 === 2) this.noiseAt(t0, 0.03, 0.05, 6000);
      this.nextStepTime += EIGHTH;
      this.step += 1;
    }
  }

  noteAt(freq, t0, dur, type, vol, dest) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noiseAt(t0, dur, vol, filterFreq) {
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(t0);
  }
}
