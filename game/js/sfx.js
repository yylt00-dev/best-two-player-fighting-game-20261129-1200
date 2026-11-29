// Ember Clash — synthesised sound effects (WebAudio, no audio files).
// Every sound is built from oscillators and filtered noise at run time,
// so the game ships no samples and makes no network request.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._master = null;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this._master = this.ctx.createGain();
      this._master.gain.value = 0.35;
      this._master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() { this.muted = !this.muted; return this.muted; }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this._master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  _noise(dur, vol, filterFreq, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(filterFreq, t);
    if (slideTo) f.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(this._master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  jab() { this._noise(0.07, 0.5, 1800, 500); this._tone(180, 0.08, 'sine', 0.5, 90); }
  heavy() { this._noise(0.14, 0.7, 900, 200); this._tone(120, 0.16, 'square', 0.35, 55); this._tone(2400, 0.1, 'triangle', 0.2, 1200); }
  block() { this._tone(700, 0.06, 'triangle', 0.3, 500); this._noise(0.05, 0.25, 3000, 2000); }
  special() { this._noise(0.35, 0.5, 600, 2400); this._tone(220, 0.3, 'sawtooth', 0.2, 880); }
  jump() { this._tone(300, 0.12, 'sine', 0.18, 520); }
  ko() { this._noise(0.5, 0.8, 400, 80); this._tone(70, 0.5, 'sine', 0.7, 35); }
  bell() { this._tone(880, 0.5, 'sine', 0.4); this._tone(1320, 0.4, 'sine', 0.25); }
  select() { this._tone(520, 0.08, 'triangle', 0.3, 780); }
}
