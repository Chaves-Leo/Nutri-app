// Áudio sintetizado via WebAudio: nenhum arquivo externo, nenhuma licença envolvida.
class AudioSystem {
  constructor() {
    this.ctx = null;
    this.master = null; this.sfx = null; this.music = null;
    this.vol = { master: 0.8, music: 0.55, sfx: 0.8 };
    this.last = {};
    this.noise = null;
  }

  // Precisa ser chamado a partir de um gesto do usuário.
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.sfx = this.ctx.createGain();
      this.music = this.ctx.createGain();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4;
      this.sfx.connect(this.master); this.music.connect(this.master);
      this.master.connect(comp); comp.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.applyVolumes();
    } catch (e) { console.warn('Áudio indisponível', e); this.ctx = null; }
  }

  setVolumes(v) { Object.assign(this.vol, v); this.applyVolumes(); }
  applyVolumes() {
    if (!this.ctx) return;
    this.master.gain.value = this.vol.master;
    this.sfx.gain.value = this.vol.sfx;
    this.music.gain.value = this.vol.music * 0.5;
  }

  _env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  _osc(type, f0, f1, dur, peak, dest = this.sfx, delay = 0) {
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    this._env(g, t, 0.004, peak, dur);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + dur + 0.05);
  }
  _noise(dur, peak, filterType, f0, f1, q = 1, delay = 0, dest = this.sfx) {
    const c = this.ctx, t = c.currentTime + delay;
    const s = c.createBufferSource(); s.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = filterType; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = c.createGain();
    this._env(g, t, 0.003, peak, dur);
    s.connect(f); f.connect(g); g.connect(dest);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }

  play(name, opt = {}) {
    if (!this.ctx || this.vol.sfx <= 0) return;
    const now = performance.now();
    if (this.last[name] && now - this.last[name] < (opt.gap ?? 35)) return;
    this.last[name] = now;
    const fn = SFX[name];
    if (fn) { try { fn(this, opt); } catch (e) { /* som nunca derruba o jogo */ } }
  }
}

const SFX = {
  swing: (a) => a._noise(0.12, 0.25, 'bandpass', 1800, 600, 1.5),
  swingHeavy: (a) => { a._noise(0.22, 0.35, 'bandpass', 900, 250, 1.2); a._osc('sine', 120, 60, 0.2, 0.15); },
  hit: (a) => { a._noise(0.08, 0.5, 'lowpass', 3000, 400); a._osc('square', 180, 70, 0.08, 0.18); },
  hitHeavy: (a) => { a._noise(0.18, 0.7, 'lowpass', 2000, 150); a._osc('sine', 110, 35, 0.25, 0.5); },
  crit: (a) => { a._noise(0.1, 0.5, 'highpass', 2500, 1200); a._osc('triangle', 900, 1400, 0.12, 0.15); },
  block: (a) => { a._osc('square', 520, 380, 0.07, 0.2); a._noise(0.06, 0.3, 'highpass', 3000, 2000); },
  parry: (a) => { a._osc('triangle', 1200, 1800, 0.18, 0.3); a._osc('triangle', 1800, 2400, 0.2, 0.15, a.sfx, 0.04); },
  hurt: (a) => { a._osc('sawtooth', 220, 90, 0.18, 0.25); a._noise(0.1, 0.4, 'lowpass', 1500, 300); },
  dodge: (a) => a._noise(0.16, 0.2, 'bandpass', 600, 2200, 0.8),
  jump: (a) => a._osc('square', 220, 420, 0.08, 0.06),
  land: (a) => a._noise(0.06, 0.18, 'lowpass', 600, 200),
  step: (a) => a._noise(0.03, 0.05, 'lowpass', 900, 300),
  pickup: (a) => { a._osc('triangle', 660, 660, 0.06, 0.15); a._osc('triangle', 990, 990, 0.08, 0.15, a.sfx, 0.05); },
  coin: (a) => { a._osc('square', 1300, 1300, 0.04, 0.06); a._osc('square', 1750, 1750, 0.08, 0.06, a.sfx, 0.04); },
  craft: (a) => { for (let i = 0; i < 3; i++) { a._osc('square', 700 - i * 90, 300, 0.09, 0.15, a.sfx, i * 0.11); a._noise(0.06, 0.4, 'highpass', 4000, 2000, 1, i * 0.11); } },
  levelup: (a) => { [523, 659, 784, 1046].forEach((f, i) => a._osc('triangle', f, f, 0.2, 0.18, a.sfx, i * 0.09)); },
  cast: (a) => { a._osc('sine', 300, 900, 0.18, 0.18); a._noise(0.15, 0.15, 'bandpass', 2000, 4000, 2); },
  fire: (a) => { a._noise(0.35, 0.45, 'lowpass', 1200, 200); a._osc('sawtooth', 90, 40, 0.3, 0.2); },
  ice: (a) => { a._osc('triangle', 1600, 800, 0.2, 0.15); a._noise(0.2, 0.2, 'highpass', 5000, 3000, 2); },
  arrow: (a) => { a._noise(0.07, 0.25, 'highpass', 2500, 5000); a._osc('triangle', 900, 300, 0.06, 0.08); },
  arrowHit: (a) => { a._osc('square', 300, 120, 0.05, 0.15); },
  stealth: (a) => { a._osc('sine', 600, 150, 0.4, 0.2); a._noise(0.4, 0.15, 'bandpass', 3000, 300, 3); },
  enemyDie: (a) => { a._osc('sawtooth', 160, 40, 0.35, 0.2); a._noise(0.3, 0.3, 'lowpass', 900, 100); },
  roar: (a) => { a._osc('sawtooth', 90, 55, 1.0, 0.4); a._osc('sawtooth', 93, 50, 1.0, 0.3); a._noise(0.9, 0.3, 'lowpass', 600, 120); },
  slam: (a) => { a._osc('sine', 80, 28, 0.5, 0.8); a._noise(0.4, 0.6, 'lowpass', 800, 60); },
  chain: (a) => { for (let i = 0; i < 4; i++) a._osc('square', 1400 + Math.random() * 600, 900, 0.04, 0.06, a.sfx, i * 0.04); },
  ui: (a) => a._osc('square', 880, 880, 0.03, 0.05),
  confirm: (a) => { a._osc('square', 660, 660, 0.05, 0.07); a._osc('square', 990, 990, 0.07, 0.07, a.sfx, 0.05); },
  cancel: (a) => a._osc('square', 440, 330, 0.07, 0.06),
  deny: (a) => { a._osc('square', 160, 140, 0.12, 0.1); },
  checkpoint: (a) => { [392, 523, 659].forEach((f, i) => a._osc('sine', f, f, 0.6, 0.15, a.sfx, i * 0.12)); },
  chest: (a) => { a._noise(0.2, 0.3, 'lowpass', 600, 200); [523, 784].forEach((f, i) => a._osc('triangle', f, f, 0.25, 0.15, a.sfx, 0.15 + i * 0.1)); },
  train: (a) => { for (let i = 0; i < 6; i++) a._noise(0.12, 0.3, 'lowpass', 500, 150, 1, i * 0.22); a._osc('sawtooth', 300, 280, 1.2, 0.08); },
  explode: (a) => { a._noise(0.6, 0.8, 'lowpass', 1500, 60); a._osc('sine', 70, 25, 0.6, 0.6); },
  gather: (a) => a._noise(0.07, 0.3, 'bandpass', 900, 500, 2),
  heal: (a) => { a._osc('sine', 500, 1000, 0.35, 0.15); a._osc('sine', 750, 1500, 0.35, 0.08, a.sfx, 0.05); },
  thunder: (a) => { a._noise(1.4, 0.5, 'lowpass', 400, 60); },
};

export const audio = new AudioSystem();
