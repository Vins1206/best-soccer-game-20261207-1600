// Synthesised sound effects with WebAudio: whistle, boot, crowd cheer.
// No audio files are loaded, so the game stays fully offline.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) return;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctor();
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur);
    } catch {
      // Sound is garnish; a failed beep must never break the match.
    }
  }

  noise(dur, vol, filterFreq) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filter).connect(gain).connect(this.ctx.destination);
      src.start(t);
    } catch {
      // See tone(): sound must never break the match.
    }
  }

  kick(power) {
    this.tone(150 + power * 90, 0.09, 'sine', 0.25, 60);
    this.noise(0.06, 0.12, 900);
  }

  whistle(long) {
    this.tone(2350, long ? 0.7 : 0.28, 'square', 0.06);
    this.tone(2450, long ? 0.7 : 0.28, 'square', 0.04);
  }

  cheer() {
    this.noise(1.6, 0.3, 1100);
    this.tone(523, 0.5, 'triangle', 0.08, 784);
  }

  click() {
    this.tone(660, 0.05, 'triangle', 0.08);
  }
}
