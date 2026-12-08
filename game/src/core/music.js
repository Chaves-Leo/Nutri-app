// Música procedural: drone + baixo + melodia em escala modal, com camada de percussão para chefes.
import { audio } from './audio.js';
import { mulberry32, hashStr } from './math.js';

const SCALES = {
  aeolian: [0, 2, 3, 5, 7, 8, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
  locrian: [0, 1, 3, 5, 6, 8, 10],
};

// Temas musicais por região/situação.
export const TRACKS = {
  title: { root: 50, scale: 'aeolian', bpm: 62, lead: 0.5, perc: 0, drone: 1, bright: 900 },
  vhalor: { root: 50, scale: 'aeolian', bpm: 70, lead: 0.45, perc: 0, drone: 1, bright: 1100 },
  vhalor_town: { root: 53, scale: 'dorian', bpm: 76, lead: 0.6, perc: 0, drone: 0.6, bright: 1600 },
  forest: { root: 52, scale: 'dorian', bpm: 66, lead: 0.5, perc: 0, drone: 1, bright: 1300 },
  mountain: { root: 48, scale: 'aeolian', bpm: 60, lead: 0.4, perc: 0.2, drone: 1, bright: 800 },
  forge: { root: 45, scale: 'phrygian', bpm: 84, lead: 0.4, perc: 0.5, drone: 1, bright: 700 },
  broken: { root: 51, scale: 'locrian', bpm: 58, lead: 0.5, perc: 0, drone: 1, bright: 1800 },
  throne: { root: 47, scale: 'harmonic', bpm: 72, lead: 0.55, perc: 0.3, drone: 1, bright: 1500 },
  boss: { root: 45, scale: 'phrygian', bpm: 128, lead: 0.55, perc: 1, drone: 1, bright: 1400 },
  final_boss: { root: 47, scale: 'harmonic', bpm: 140, lead: 0.6, perc: 1, drone: 1, bright: 1800 },
  victory: { root: 55, scale: 'dorian', bpm: 70, lead: 0.7, perc: 0, drone: 0.7, bright: 2000 },
};

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

class Music {
  constructor() { this.track = null; this.name = null; this.timer = null; this.step = 0; this.nextTime = 0; this.droneNodes = []; this.gain = null; }

  play(name) {
    if (this.name === name) return;
    this.name = name;
    if (!audio.ctx) return; // será iniciado quando o áudio for desbloqueado
    this._start();
  }
  resume() { if (audio.ctx && this.name && !this.timer) this._start(); }

  stop(fade = 0.8) {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (this.gain && audio.ctx) {
      const g = this.gain, t = audio.ctx.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(0, t + fade);
      const nodes = this.droneNodes;
      setTimeout(() => { nodes.forEach((n) => { try { n.stop(); } catch { /* já parado */ } }); try { g.disconnect(); } catch { /* ok */ } }, fade * 1000 + 100);
    }
    this.droneNodes = []; this.gain = null;
  }

  _start() {
    this.stop(0.6);
    const tr = TRACKS[this.name];
    if (!tr) return;
    const ctx = audio.ctx;
    this.track = tr;
    this.rng = mulberry32(hashStr(this.name));
    this.gain = ctx.createGain();
    this.gain.gain.value = 0;
    this.gain.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.5);
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass'; this.filter.frequency.value = tr.bright; this.filter.Q.value = 0.7;
    this.filter.connect(this.gain); this.gain.connect(audio.music);
    // drone
    if (tr.drone > 0) {
      for (const det of [-6, 5, 1200]) {
        const o = ctx.createOscillator(); o.type = det === 1200 ? 'triangle' : 'sawtooth';
        o.frequency.value = midi(tr.root - 24); o.detune.value = det;
        const g = ctx.createGain(); g.gain.value = 0.05 * tr.drone * (det === 1200 ? 0.6 : 1);
        o.connect(g); g.connect(this.filter); o.start();
        this.droneNodes.push(o);
      }
    }
    this.step = 0;
    this.nextTime = ctx.currentTime + 0.1;
    this.phrase = this._makePhrase();
    this.timer = setInterval(() => this._schedule(), 90);
  }

  _makePhrase() {
    const r = this.rng, out = [];
    let deg = 0;
    for (let i = 0; i < 16; i++) {
      if (r() < 0.55) { deg += Math.floor(r() * 5) - 2; deg = Math.max(-2, Math.min(9, deg)); out.push(deg); } else out.push(null);
    }
    return out;
  }

  _note(deg, oct) {
    const sc = SCALES[this.track.scale];
    const o = Math.floor(deg / sc.length);
    const idx = ((deg % sc.length) + sc.length) % sc.length;
    return this.track.root + sc[idx] + 12 * (o + oct);
  }

  _schedule() {
    const ctx = audio.ctx; if (!ctx || !this.track) return;
    const tr = this.track, spb = 60 / tr.bpm / 2; // colcheias
    while (this.nextTime < ctx.currentTime + 0.35) {
      const s = this.step % 16, bar = Math.floor(this.step / 16);
      const t = this.nextTime;
      if (s === 0 && bar % 4 === 0 && bar > 0) this.phrase = this._makePhrase();
      // baixo
      if (s % 8 === 0 || (tr.perc > 0.5 && s % 4 === 2)) {
        const prog = [0, 0, 5, 3, 0, 4, 5, 6];
        this._voice('triangle', midi(this._note(prog[bar % 8], -1)), t, spb * (tr.perc > 0.5 ? 1.5 : 6), 0.12);
      }
      // melodia
      const d = this.phrase[s];
      if (d !== null && this.rng() < tr.lead + 0.3) this._voice('square', midi(this._note(d, 1)), t, spb * 1.6, 0.035);
      if (s % 4 === 0 && this.rng() < 0.3) this._voice('sine', midi(this._note(d ?? 2, 2)), t, spb * 3, 0.03);
      // percussão
      if (tr.perc > 0) {
        if (s % 4 === 0) this._kick(t, 0.35 * tr.perc);
        if (s % 8 === 4) this._snare(t, 0.18 * tr.perc);
        if (tr.perc > 0.5 && s % 2 === 1) this._hat(t, 0.05);
      }
      this.nextTime += spb; this.step++;
    }
  }

  _voice(type, f, t, dur, peak) {
    const ctx = audio.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.filter); o.start(t); o.stop(t + dur + 0.05);
  }
  _kick(t, peak) {
    const ctx = audio.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(35, t + 0.18);
    g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    o.connect(g); g.connect(this.gain); o.start(t); o.stop(t + 0.3);
  }
  _noiseHit(t, peak, type, freq, dur) {
    const ctx = audio.ctx, s = ctx.createBufferSource(); s.buffer = audio.noise;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.gain); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  _snare(t, p) { this._noiseHit(t, p, 'bandpass', 1800, 0.15); }
  _hat(t, p) { this._noiseHit(t, p, 'highpass', 7000, 0.04); }
}

export const music = new Music();
