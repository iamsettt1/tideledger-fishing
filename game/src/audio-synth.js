// audio-synth.js — every sound in Tideledger is synthesised with WebAudio:
// cast whoosh, plop, nibble tick, the bite ding, reel clicks, line strain,
// splash, catch chime and the snap. No audio files, no network. M mutes.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientOn = false;
  }

  ensureStarted() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startAmbient();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol = 0.15, filterFreq = 900, delay = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t0);
    if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  castWhoosh() { this.noise(0.45, 0.16, 500, 0, 2400); }
  plop() { this.tone(320, 0.18, 'sine', 0.22, 90); this.noise(0.12, 0.08, 700); }
  nibble() { this.tone(880, 0.07, 'triangle', 0.08); }
  biteDing() { this.tone(1320, 0.28, 'sine', 0.3); this.tone(1760, 0.34, 'sine', 0.22, null, 0.07); }
  hookSet() { this.noise(0.15, 0.2, 1600, 0, 500); this.tone(520, 0.16, 'triangle', 0.2, 760); }
  reelClick() { this.noise(0.03, 0.05, 2600); }
  strain(level) { this.tone(90 + level * 160, 0.14, 'sawtooth', 0.035 + level * 0.05, 70 + level * 120); }
  splash(big = false) { this.noise(big ? 0.5 : 0.28, big ? 0.3 : 0.16, 800, 0, 300); }
  snap() { this.noise(0.08, 0.35, 3200); this.tone(1400, 0.3, 'square', 0.12, 200); }
  escape() { this.tone(600, 0.4, 'sine', 0.16, 240); this.splash(false); }
  coin() { this.tone(1568, 0.12, 'square', 0.08); this.tone(2093, 0.22, 'square', 0.08, null, 0.08); }
  catchChime(rarity = 1) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => this.tone(f * (1 + (rarity - 1) * 0.06), 0.34, 'triangle', 0.2, null, i * 0.09));
    this.coin();
  }
  buy() { this.coin(); this.tone(880, 0.18, 'triangle', 0.16, null, 0.12); }
  denied() { this.tone(220, 0.2, 'square', 0.1, 180); }

  startAmbient() {
    if (!this.ctx || this.ambientOn) return;
    this.ambientOn = true;
    // Gentle water: filtered noise swelling slowly, plus a soft low pad.
    const len = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; data[i] = last * 3; }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer; src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    const gain = this.ctx.createGain(); gain.gain.value = 0.16;
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.11;
    const lfoGain = this.ctx.createGain(); lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain).connect(gain.gain);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(); lfo.start();
  }
}
