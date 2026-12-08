// Ruído de valor periódico + fBm + dithering ordenado (Bayer 4x4).
// Base do visual "pintado em pixel": massas de nuvens, folhagem e rochas com 3–5 tons.

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

function hash2(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const fade = (t) => t * t * (3 - 2 * t);

// Ruído de valor 2D, periódico em x com período `px` (em células).
export function valueNoise(x, y, seed = 0, px = 0) {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const fx = fade(x - x0), fy = fade(y - y0);
  const wx = (v) => (px ? ((v % px) + px) % px : v);
  const a = hash2(wx(x0), y0, seed), b = hash2(wx(x0 + 1), y0, seed);
  const c = hash2(wx(x0), y0 + 1, seed), d = hash2(wx(x0 + 1), y0 + 1, seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

// fBm periódico: `period` é a largura em pixels em que o padrão se repete.
export function fbm(x, y, { seed = 0, scale = 64, oct = 4, period = 0, gain = 0.5 } = {}) {
  let s = 0, a = 1, norm = 0, f = 1 / scale;
  for (let i = 0; i < oct; i++) {
    const p = period ? Math.max(1, Math.round(period * f)) : 0;
    s += a * valueNoise(x * f, y * f, seed + i * 31, p);
    norm += a; a *= gain; f *= 2;
  }
  return s / norm;
}

// Escolhe um tom de uma rampa (escuro → claro) com dithering no limiar.
export function rampPick(ramp, t, x, y, dither = 1) {
  const n = ramp.length;
  const v = Math.max(0, Math.min(0.9999, t)) * n + (bayer(x, y) - 0.5) * dither;
  return ramp[Math.max(0, Math.min(n - 1, Math.floor(v)))];
}

export function hash01(x, y, seed = 0) { return hash2(x | 0, y | 0, seed); }
