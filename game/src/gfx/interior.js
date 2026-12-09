// Cenário de interiores (casas, taverna, porão): parede de fundo e mobília em pixel art.
// Cada função segue a assinatura do DECOR de tiles.js: (ctx, x, base, theme, objeto, rng, luzes, emissores).
import { TILE } from '../config.js';
import { px, shade, disc, ellipse, thickLine, poly } from './pixel.js';
import { fbm, rampPick, hash01 } from './noise.js';

const WOOD = ['#1e130c', '#2c1c12', '#3c2718', '#4e341f', '#634328', '#7a5634'];
const IRON = '#1c1a1e';

function tex(ctx, x, y, w, h, ramp, seed, bias = 0.55, amp = 0.7, scale = 4) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const n = fbm(x + i, y + j, { seed, scale, oct: 2 });
    ctx.fillStyle = rampPick(ramp, bias + (n - 0.5) * amp, x + i, y + j, 0.9);
    ctx.fillRect(x + i, y + j, 1, 1);
  }
}
const beamV = (ctx, x, y, w, h, c) => { px(ctx, x, y, w, h, c); px(ctx, x, y, 1, h, shade(c, 0.3)); px(ctx, x + w - 1, y, 1, h, shade(c, -0.35)); };
const beamH = (ctx, x, y, w, h, c) => { px(ctx, x, y, w, h, c); px(ctx, x, y, w, 1, shade(c, 0.3)); px(ctx, x, y + h - 1, w, 1, shade(c, -0.35)); };
function candle(ctx, x, y, lights, r = 34) {
  px(ctx, x, y - 4, 2, 4, '#e8dcc0'); px(ctx, x, y - 6, 2, 2, '#ffd27a'); px(ctx, x, y - 7, 1, 1, '#fff6d8');
  lights.push({ x: x + 1, y: y - 6, r, color: '#ffb060', flicker: 0.12, intensity: 0.45 });
}

export const INTERIOR_DECOR = {
  // Parede de fundo do cômodo: reboco em cima, lambri de tábuas embaixo, vigas e rodapé.
  // o.w / o.h em tiles; o.tone: cor do reboco; o.wood: cor do lambri.
  roomwall(ctx, x, base, th, o) {
    const w = (o.w || 20) * TILE, h = (o.h || 8) * TILE, top = base - h;
    const tone = o.tone || '#5a4a3c';
    const plaster = [shade(tone, -0.45), shade(tone, -0.3), shade(tone, -0.15), tone, shade(tone, 0.12)];
    const seed = x + base;
    tex(ctx, x, top, w, h, plaster, seed, 0.5, 0.8, 6);
    // manchas de umidade
    for (let k = 0; k < w / 40; k++) { const mx = x + hash01(k, 1, seed) * w, my = top + 6 + hash01(k, 2, seed) * h * 0.4; ellipse(ctx, mx, my, 6 + hash01(k, 3, seed) * 8, 4, shade(tone, -0.38)); }
    // lambri de tábuas verticais
    const wh = Math.round(h * 0.38), wood = o.wood || '#4a3020';
    const wr = [shade(wood, -0.5), shade(wood, -0.3), shade(wood, -0.12), wood, shade(wood, 0.15)];
    tex(ctx, x, base - wh, w, wh, wr, seed + 3, 0.55, 0.6, 3);
    for (let k = 0; k < w; k += 7) px(ctx, x + k, base - wh, 1, wh, wr[0]);
    beamH(ctx, x, base - wh - 3, w, 3, WOOD[3]);
    px(ctx, x, base - 3, w, 3, WOOD[1]);
    // vigas verticais e viga do teto
    for (let k = 0; k <= w; k += o.bay || 96) beamV(ctx, x + Math.min(k, w - 5), top, 5, h, WOOD[2]);
    beamH(ctx, x, top, w, 6, WOOD[2]);
    for (let k = 10; k < w; k += 32) { px(ctx, x + k, top + 6, 4, 3, WOOD[1]); }
    // sombra no pé da parede e no teto
    for (let j = 0; j < 8; j++) { ctx.fillStyle = `rgba(0,0,0,${0.32 - j * 0.04})`; ctx.fillRect(x, top + 6 + j, w, 1); }
  },

  // Lareira de pedra com fogo e consolo de madeira.
  fireplace(ctx, x, base, th, o, r, lights, em) {
    const stone = ['#1a1a1c', '#26262a', '#34343a', '#44444a', '#56565c'];
    tex(ctx, x, base - 46, 44, 46, stone, x + 11, 0.55, 0.8, 3);
    for (let j = 0; j < 46; j += 7) { px(ctx, x, base - 46 + j, 44, 1, stone[0]); for (let k = (j / 7) % 2 * 5; k < 44; k += 11) px(ctx, x + k, base - 46 + j, 1, 7, stone[0]); }
    beamH(ctx, x - 4, base - 36, 52, 4, WOOD[3]);
    px(ctx, x + 8, base - 32, 28, 32, '#0c0606');
    ellipse(ctx, x + 22, base - 32, 14, 5, '#0c0606');
    // brasas
    for (let j = 0; j < 12; j++) for (let i = -10; i <= 10; i++) {
      if (i * i / 100 + (j - 12) * (j - 12) / 144 > 1) continue;
      const v = 0.95 - Math.hypot(i / 10, (j - 12) / 12) * 0.9;
      ctx.fillStyle = rampPick(['#4a0e04', '#a82e08', '#f06a14', '#ffb83a', '#fff0a0'], v, x + 22 + i, base - 12 + j);
      ctx.fillRect(x + 22 + i, base - 12 + j, 1, 1);
    }
    thickLine(ctx, x + 12, base - 2, x + 32, base - 5, 2, '#3a2012'); thickLine(ctx, x + 14, base - 5, x + 32, base - 2, 2, '#4a2a16');
    // objetos no consolo
    px(ctx, x + 2, base - 42, 4, 6, '#6a3a2a'); px(ctx, x + 2, base - 42, 4, 1, '#8a5a3a');
    candle(ctx, x + 38, base - 36, lights, 26);
    lights.push({ x: x + 22, y: base - 12, r: 96, color: '#ff8a30', flicker: 0.3, intensity: 0.7 });
    em.push({ kind: 'fire', x: x + 22, y: base - 6, rate: 18 });
  },

  // Cama com cabeceira, colchão, cobertor e travesseiro.
  bed(ctx, x, base, th, o) {
    const blanket = o.color || '#6a2a2e';
    beamV(ctx, x, base - 24, 4, 24, WOOD[3]); beamV(ctx, x + 44, base - 16, 4, 16, WOOD[3]);
    px(ctx, x + 4, base - 8, 40, 4, WOOD[2]); px(ctx, x + 4, base - 8, 40, 1, WOOD[4]);
    px(ctx, x + 4, base - 14, 40, 6, '#c8bca0'); px(ctx, x + 4, base - 14, 40, 1, '#e0d6bc');
    px(ctx, x + 6, base - 18, 11, 5, '#e8e0cc'); px(ctx, x + 6, base - 18, 11, 1, '#fff8e8'); px(ctx, x + 6, base - 14, 11, 1, '#b0a488');
    px(ctx, x + 16, base - 15, 30, 9, blanket); px(ctx, x + 16, base - 15, 30, 1, shade(blanket, 0.3));
    for (let k = 20; k < 46; k += 6) px(ctx, x + k, base - 13, 1, 7, shade(blanket, -0.25));
    px(ctx, x + 44, base - 15, 3, 10, shade(blanket, -0.35));
    px(ctx, x + 2, base - 4, 3, 4, WOOD[1]); px(ctx, x + 43, base - 4, 3, 4, WOOD[1]);
  },

  // Mesa com pernas torneadas, caneca, prato e vela.
  table(ctx, x, base, th, o, r, lights) {
    const w = o.wide ? 52 : 36;
    beamH(ctx, x, base - 17, w, 4, WOOD[4]);
    px(ctx, x + 2, base - 13, w - 4, 2, WOOD[1]);
    for (const lx of [x + 3, x + w - 6]) { px(ctx, lx, base - 13, 3, 13, WOOD[2]); px(ctx, lx, base - 13, 1, 13, WOOD[3]); }
    // banquinhos
    if (!o.noChairs) for (const sx of [x - 12, x + w + 2]) { beamH(ctx, sx, base - 10, 10, 3, WOOD[3]); px(ctx, sx + 1, base - 7, 2, 7, WOOD[1]); px(ctx, sx + 7, base - 7, 2, 7, WOOD[1]); }
    // objetos
    px(ctx, x + 6, base - 22, 5, 5, '#8a6a40'); px(ctx, x + 6, base - 22, 5, 1, '#e8dcb0'); px(ctx, x + 11, base - 21, 2, 3, '#6a4a2a');
    ellipse(ctx, x + w / 2 + 2, base - 18, 6, 1, '#b8b0a0'); px(ctx, x + w / 2, base - 20, 5, 2, '#a85a2a');
    candle(ctx, x + w - 10, base - 17, lights);
  },

  // Estante de livros e potes.
  shelf(ctx, x, base, th, o) {
    beamV(ctx, x, base - 48, 3, 48, WOOD[2]); beamV(ctx, x + 29, base - 48, 3, 48, WOOD[2]);
    px(ctx, x + 3, base - 48, 26, 48, WOOD[0]);
    const cols = ['#7a2a2a', '#2a4a6a', '#5a6a2a', '#8a6a2a', '#4a2a5a', '#2a5a4a', '#9a8a6a'];
    for (let s = 0; s < 3; s++) {
      const sy = base - 48 + s * 16;
      beamH(ctx, x + 3, sy + 13, 26, 3, WOOD[3]);
      let bx = x + 4;
      while (bx < x + 27) {
        const kind = hash01(bx, s, x);
        const bw = 2 + Math.floor(hash01(bx, s + 9, x) * 3), bh = 7 + Math.floor(hash01(bx, s + 5, x) * 5);
        if (o.jars && kind < 0.45) {
          disc(ctx, bx + 2, sy + 10, 2.5, cols[(bx + s) % cols.length]); px(ctx, bx + 1, sy + 5, 3, 2, '#b0a090'); px(ctx, bx + 1, sy + 8, 1, 1, '#ffffff'); bx += 6; continue;
        }
        const c = cols[Math.floor(kind * cols.length)];
        px(ctx, bx, sy + 13 - bh, bw, bh, c); px(ctx, bx, sy + 13 - bh, 1, bh, shade(c, 0.25)); px(ctx, bx, sy + 15 - bh, bw, 1, shade(c, -0.4));
        bx += bw + (kind > 0.85 ? 2 : 0);
      }
    }
  },

  // Tapete no chão.
  rug(ctx, x, base, th, o) {
    const c = o.color || '#6a2a2a', w = (o.w || 4) * TILE;
    px(ctx, x, base - 2, w, 2, c); px(ctx, x, base - 2, w, 1, shade(c, 0.25));
    for (let k = 2; k < w - 2; k += 4) px(ctx, x + k, base - 2, 2, 1, shade(c, -0.3));
    for (let k = 0; k < w; k += 3) px(ctx, x + k, base, 1, 1, shade(c, -0.2));
  },

  // Janela interna com noite chuvosa e cortinas.
  iwindow(ctx, x, base, th, o, r, lights) {
    const y = base - 26;
    px(ctx, x - 2, y - 2, 24, 26, WOOD[1]);
    px(ctx, x, y, 20, 22, '#14202e');
    for (let k = 0; k < 9; k++) px(ctx, x + 2 + ((k * 7) % 17), y + ((k * 5) % 15), 1, 4, '#3a5068');
    disc(ctx, x + 15, y + 5, 2.5, '#c8d0c0');
    px(ctx, x + 9, y, 2, 22, WOOD[2]); px(ctx, x, y + 10, 20, 2, WOOD[2]);
    beamH(ctx, x - 4, y + 22, 28, 3, WOOD[3]);
    // cortinas
    const cc = o.curtain || '#7a3a3a';
    poly(ctx, [[x - 4, y - 4], [x + 4, y - 4], [x + 1, y + 12], [x - 3, y + 22]], cc);
    poly(ctx, [[x + 16, y - 4], [x + 24, y - 4], [x + 23, y + 22], [x + 19, y + 12]], shade(cc, -0.2));
    px(ctx, x - 6, y - 5, 32, 2, IRON);
    lights.push({ x: x + 10, y: y + 12, r: 34, color: '#6a90c0', flicker: 0, intensity: 0.25 });
  },

  // Lampião pendurado por corrente (o.drop: comprimento da corrente em px).
  hanglamp(ctx, x, base, th, o, r, lights) {
    const drop = o.drop || 40, ly = base;
    for (let k = 0; k < drop; k += 3) px(ctx, x + 7, ly - 12 - drop + k, 1, 2, '#2a2628');
    px(ctx, x + 4, ly - 12, 8, 2, IRON); px(ctx, x + 3, ly - 10, 10, 9, IRON);
    px(ctx, x + 4, ly - 9, 8, 7, '#ffb24a'); px(ctx, x + 5, ly - 8, 6, 5, '#ffd88a'); px(ctx, x + 7, ly - 7, 2, 2, '#fff6d8');
    px(ctx, x + 7, ly - 10, 1, 9, IRON); px(ctx, x + 5, ly - 1, 6, 1, IRON);
    lights.push({ x: x + 8, y: ly - 6, r: o.r || 80, color: '#ffb060', flicker: 0.05, intensity: 0.55 });
  },

  // Caldeirão de ervas da curandeira, com brilho verde.
  cauldron(ctx, x, base, th, o, r, lights, em) {
    thickLine(ctx, x + 2, base, x + 6, base - 6, 1, IRON); thickLine(ctx, x + 22, base, x + 18, base - 6, 1, IRON);
    ellipse(ctx, x + 12, base - 9, 11, 8, '#16141a'); ellipse(ctx, x + 11, base - 10, 9, 6, '#24222a');
    px(ctx, x + 3, base - 14, 18, 2, '#3a3842');
    ellipse(ctx, x + 12, base - 15, 8, 2, '#4ac860'); px(ctx, x + 9, base - 16, 3, 1, '#a0ff90');
    lights.push({ x: x + 12, y: base - 16, r: 44, color: '#60e070', flicker: 0.15, intensity: 0.45 });
    em.push({ kind: 'smoke', x: x + 12, y: base - 18, rate: 2 });
    // ervas penduradas acima
    for (let k = 0; k < 4; k++) {
      const hx = x - 6 + k * 10, hy = base - 64;
      px(ctx, hx + 2, hy - 8, 1, 8, '#3a2a1a');
      poly(ctx, [[hx, hy], [hx + 5, hy], [hx + 3, hy + 9]], k % 2 ? '#4a6a2a' : '#6a7a3a');
      px(ctx, hx + 1, hy + 1, 1, 3, k % 2 ? '#8aa04a' : '#a0a060');
    }
  },

  // Balcão da taverna com prateleira de garrafas atrás.
  counter(ctx, x, base, th, o, r, lights) {
    const w = (o.w || 6) * TILE;
    // prateleira de garrafas na parede
    beamH(ctx, x + 4, base - 52, w - 8, 3, WOOD[3]); beamH(ctx, x + 4, base - 38, w - 8, 3, WOOD[3]);
    const bc = ['#2a5a2a', '#6a2a1a', '#3a3a6a', '#7a6a2a', '#5a1a3a'];
    for (const sy of [base - 52, base - 38]) for (let k = x + 8; k < x + w - 10; k += 7) {
      const c = bc[(k + sy) % bc.length], bh = 7 + ((k * 3 + sy) % 4);
      px(ctx, k, sy - bh, 4, bh, c); px(ctx, k + 1, sy - bh - 3, 2, 3, shade(c, -0.2)); px(ctx, k, sy - bh + 2, 1, 3, '#ffffff60');
    }
    // balcão
    tex(ctx, x, base - 20, w, 20, WOOD.slice(0, 5), x + 7, 0.5, 0.5, 3);
    for (let k = 0; k < w; k += 16) beamV(ctx, x + k, base - 20, 3, 20, WOOD[1]);
    beamH(ctx, x - 3, base - 23, w + 6, 4, WOOD[4]);
    // canecas
    for (let k = 0; k < 3; k++) { const mx = x + 14 + k * 26; px(ctx, mx, base - 29, 6, 6, '#8a6a40'); px(ctx, mx, base - 29, 6, 1, '#f0e8c8'); px(ctx, mx + 6, base - 27, 2, 3, '#6a4a2a'); }
    lights.push({ x: x + w / 2, y: base - 40, r: 70, color: '#ffa850', flicker: 0.05, intensity: 0.3 });
  },

  // Alçapão/escada descendo para o porão (puramente visual; a passagem é uma porta "stairs").
  hatch(ctx, x, base) {
    px(ctx, x - 2, base - 2, 28, 2, WOOD[4]);
    px(ctx, x, base, 24, 6, '#050304');
  },

  // Teia de aranha no canto.
  web(ctx, x, base, th, o) {
    const y = base - 16, f = o.flip ? -1 : 1, ox = o.flip ? x + 16 : x;
    for (let k = 0; k < 4; k++) thickLine(ctx, ox, y, ox + f * (4 + k * 4), y + 16 - k * 4, 1, 'rgba(200,200,210,0.35)');
    for (let k = 1; k < 4; k++) thickLine(ctx, ox + f * k * 4, y, ox, y + k * 4, 1, 'rgba(200,200,210,0.25)');
  },
};

// Pinta um tile sólido de interior: tábuas no piso e no teto, vigas nas paredes, escuro por fora.
export function interiorTilePixel(P, x, y, px_, py, d0, airUp, airD, airL, airR, seed) {
  const wood = P.wood;
  if (d0 <= 1 && (airUp || airD)) {
    const row = y >> 2, ry = y & 3;
    const shift = Math.floor(hash01(row, 3, seed) * 24);
    const join = (x + shift) % 26 === 0;
    let v = 0.55 + (hash01(Math.floor((x + shift) / 26), row, seed) - 0.5) * 0.4 + (fbm(x, y, { seed, scale: 5, oct: 1 }) - 0.5) * 0.3;
    if (ry === 3 || join) v = -1;
    if (airUp && py === 0) return wood[4];
    if (airUp && py < 2) v += 0.2;
    return v < 0 ? wood[0] : rampPick(wood, v, x, y, 0.9);
  }
  if (d0 <= 1 && (airL || airR)) {
    const col = x >> 2, rx = x & 3;
    let v = 0.4 + (hash01(col, 7, seed) - 0.5) * 0.3;
    if (rx === 0) v = -1;
    if ((airL && px_ < 2) || (airR && px_ > 13)) v += 0.25;
    return v < 0 ? wood[0] : rampPick(wood, v, x, y, 0.9);
  }
  if (d0 <= 2) return shade(wood[0], -0.3);
  return '#0a0706';
}
