// Gera (uma vez por área) a camada de tiles e a camada de cenário, com paleta da região.
import { TILE } from '../config.js';
import { T_EMPTY, T_SOLID, T_ONEWAY, T_SPIKE, T_WATER, T_LAVA } from '../world/level.js';
import { makeCanvas, px, shade, mix, poly, disc, thickLine, ellipse } from './pixel.js';
import { mulberry32, hashStr } from '../core/math.js';
import { Raster } from './raster.js';
import { fbm, rampPick, hash01 } from './noise.js';
import { INTERIOR_DECOR, interiorTilePixel } from './interior.js';

// Paleta derivada do tema: rampas de pedra, grama/musgo e madeira.
function ramps(theme, cave) {
  const g = theme.ground;
  const f = cave ? shade(g.fill, -0.1) : g.fill;
  return {
    stone: [shade(f, -0.62), shade(f, -0.45), shade(f, -0.28), shade(f, -0.12), f, shade(f, 0.14), shade(f, 0.3)],
    mortar: shade(f, -0.7),
    grass: [shade(g.top, -0.55), shade(g.top, -0.3), g.top, shade(g.accent, 0.05), shade(g.accent, 0.3)],
    soil: [shade(g.brick, -0.55), shade(g.brick, -0.35), shade(g.brick, -0.15)],
    wood: [shade(theme.plankDark, -0.4), theme.plankDark, shade(theme.plank, -0.12), theme.plank, shade(theme.plank, 0.22)],
  };
}

export function bakeTiles(level, theme, cave) {
  const W = level.pw, H = level.ph;
  const R = new Raster(W, H);
  const P = ramps(theme, cave);
  const seed = hashStr(level.area.id);
  const interior = !!level.area.interior;
  const T = (tx, ty) => (tx < 0 || tx >= level.w || ty < 0 || ty >= level.h ? (ty < 0 ? T_EMPTY : T_SOLID) : level.grid[ty * level.w + tx]);
  const solid = (tx, ty) => T(tx, ty) === T_SOLID;
  // profundidade (em tiles) até o ar mais próximo: dá volume aos maciços
  const depth = new Uint8Array(level.w * level.h).fill(9);
  const q = [];
  for (let ty = 0; ty < level.h; ty++) for (let tx = 0; tx < level.w; tx++) {
    if (!solid(tx, ty)) continue;
    if (!solid(tx - 1, ty) || !solid(tx + 1, ty) || !solid(tx, ty - 1) || (ty < level.h - 1 && !solid(tx, ty + 1))) { depth[ty * level.w + tx] = 0; q.push(tx, ty); }
  }
  for (let i = 0; i < q.length; i += 2) {
    const tx = q[i], ty = q[i + 1], d = depth[ty * level.w + tx];
    for (const [nx, ny] of [[tx + 1, ty], [tx - 1, ty], [tx, ty + 1], [tx, ty - 1]]) {
      if (nx < 0 || ny < 0 || nx >= level.w || ny >= level.h || !solid(nx, ny)) continue;
      const k = ny * level.w + nx;
      if (depth[k] > d + 1) { depth[k] = d + 1; q.push(nx, ny); }
    }
  }
  // distância (px) até a superfície de cima, quando ela está a no máximo 2 tiles
  const surfAbove = (tx, ty, py) => {
    if (ty > 0 && !solid(tx, ty - 1)) return py;
    if (ty > 1 && solid(tx, ty - 1) && !solid(tx, ty - 2)) return py + TILE;
    return 99;
  };

  for (let ty = 0; ty < level.h; ty++) for (let tx = 0; tx < level.w; tx++) {
    const t = T(tx, ty);
    const x0 = tx * TILE, y0 = ty * TILE;
    if (t === T_SOLID) {
      const airUp = !solid(tx, ty - 1) && ty > 0, airL = !solid(tx - 1, ty), airR = !solid(tx + 1, ty), airD = ty < level.h - 1 && !solid(tx, ty + 1);
      const d0 = depth[ty * level.w + tx];
      if (interior) {
        for (let py = 0; py < TILE; py++) for (let px_ = 0; px_ < TILE; px_++) R.set(x0 + px_, y0 + py, interiorTilePixel(P, x0 + px_, y0 + py, px_, py, d0, airUp, airD, airL, airR, seed));
        continue;
      }
      for (let py = 0; py < TILE; py++) for (let px_ = 0; px_ < TILE; px_++) {
        const x = x0 + px_, y = y0 + py;
        // blocos irregulares: fileiras de 8 px, larguras variáveis
        const row = y >> 3, ry = y & 7;
        const shift = Math.floor(hash01(row, 0, seed) * 16);
        const bw = 10 + Math.floor(hash01(row, 1, seed) * 3) * 3;
        const bx = Math.floor((x + shift) / bw), rx = (x + shift) % bw;
        const n = fbm(x, y, { seed, scale: 6, oct: 2 });
        let v = 0.62 + (hash01(bx, row, seed + 3) - 0.5) * 0.35 + (n - 0.5) * 0.5;
        if (ry === 0 || rx === 0) v = -1; // argamassa
        else if (ry === 1 || rx === 1) v += 0.18; // aresta iluminada
        else if (ry === 7 || rx === bw - 1) v -= 0.22; // aresta sombreada
        // rachaduras ocasionais
        if (hash01(bx, row, seed + 9) < 0.12 && Math.abs(rx - bw / 2 - (ry - 4) * 0.8) < 0.6) v -= 0.35;
        // volume: escurece com a profundidade e com a borda direita/inferior
        v -= Math.min(4, d0) * 0.13;
        if (airL && px_ < 2) v += 0.22;
        if (airR && px_ > 13) v -= 0.25;
        if (airD && py > 12) v -= 0.3;
        let col = v < 0 ? (d0 > 2 ? P.stone[0] : P.mortar) : rampPick(P.stone, v, x, y, 0.9);
        // faixa de terra + grama/musgo no topo exposto (borda inferior ondulada)
        if (!cave || airUp) {
          const sd = surfAbove(tx, ty, py);
          if (sd < 99) {
            const wave = 3 + Math.round(fbm(x, 0, { seed: seed + 5, scale: 5, oct: 2 }) * 4);
            if (sd < wave) col = rampPick(P.grass, 0.95 - sd / wave * 0.8 + (n - 0.5) * 0.6, x, y);
            else if (sd < wave + 2) col = P.grass[0];
            else if (sd < wave + 5 && hash01(x, row, seed + 11) < 0.35) col = P.soil[1];
          }
        }
        // musgo escorrendo pelas laterais
        if ((airL && px_ < 2 || airR && px_ > 13) && hash01(tx * 3 + (airL ? 0 : 1), ty, seed) < 0.3 && py < 4 + hash01(tx, ty, seed + 4) * 12) col = P.grass[1];
        R.set(x, y, col);
      }
      // tufos de grama acima da superfície e raízes/musgo pendente abaixo
      if (airUp) {
        for (let k = 0; k < TILE; k++) {
          const x = x0 + k, hh = hash01(x, ty, seed + 21);
          if (hh < 0.55) {
            const len = 1 + Math.floor(hash01(x, ty, seed + 22) * (cave ? 2 : 4));
            for (let j = 1; j <= len; j++) R.set(x + (j > 2 && hh < 0.2 ? 1 : 0), y0 - j, j === len ? P.grass[4] : P.grass[3]);
          }
          if (!cave && hh > 0.985) { R.set(x, y0 - 3, '#d8c060'); R.set(x, y0 - 2, P.grass[2]); }
          if (!cave && hh > 0.97 && hh <= 0.985) { R.set(x, y0 - 3, '#c070b0'); R.set(x, y0 - 2, P.grass[2]); }
        }
      }
      if (airD) {
        for (let k = 0; k < TILE; k++) {
          const x = x0 + k, hh = hash01(x, ty, seed + 31);
          if (hh < 0.18) { const len = 2 + Math.floor(hash01(x, ty, seed + 32) * 9); for (let j = 0; j < len; j++) R.set(x + (j % 5 === 4 ? 1 : 0), y0 + TILE + j, j < len - 2 ? P.grass[1] : P.grass[2]); }
          else if (hh < 0.24) { const len = 2 + Math.floor(hash01(x, ty, seed + 33) * 4); for (let j = 0; j < len; j++) R.set(x, y0 + TILE + j, P.stone[1]); }
        }
      }
    } else if (t === T_ONEWAY) {
      // tábuas com veios, pregos e vigas de apoio
      const plankW = 8;
      for (let py = 0; py < 6; py++) for (let px_ = 0; px_ < TILE; px_++) {
        const x = x0 + px_, y = y0 + py;
        const pi = Math.floor(x / plankW);
        let v = 0.55 + (hash01(pi, ty, seed + 41) - 0.5) * 0.4 + Math.sin(x * 0.9 + pi * 3 + py * 0.3) * 0.08;
        if (py === 0) v += 0.35; if (py >= 4) v -= 0.4; if (x % plankW === 0) v = 0;
        R.set(x, y, rampPick(P.wood, v, x, y, 0.8));
      }
      for (const nx of [2, 10]) R.set(x0 + nx, y0 + 2, '#8a8a8a');
      if (tx % 3 === 0) {
        let maxD = 0;
        for (let k = 1; k < 8; k++) { const below = T(tx, ty + k); if (below === T_SOLID || below === T_WATER || below === T_LAVA) { maxD = k; break; } }
        const len = maxD ? maxD * TILE : 10;
        for (let y = y0 + 6; y < y0 + 6 + len; y++) for (let k = 0; k < 4; k++) R.set(x0 + 5 + k, y, P.wood[k === 0 ? 2 : k === 3 ? 0 : 1]);
        if (maxD) for (let k = 0; k < 10; k++) R.set(x0 + 3 + k, y0 + 7 + k, P.wood[0]); // escora diagonal
      }
    } else if (t === T_SPIKE) {
      for (let k = 0; k < 4; k++) for (let py = 0; py < 10; py++) {
        const half = (py / 10) * 2;
        for (let px_ = -Math.floor(half); px_ <= Math.ceil(half); px_++) {
          const x = x0 + k * 4 + 2 + px_, y = y0 + 6 + py;
          R.set(x, y, px_ < 0 ? '#9a9aa4' : py > 7 ? '#3a3a40' : '#6a6a74');
        }
        R.set(x0 + k * 4 + 2, y0 + 6, '#d8d8e0');
        R.set(x0 + k * 4 + 2, y0 + 7, '#8a2a2a');
      }
    }
  }
  const canvas = R.commit();
  // superfícies de líquido (desenhadas animadas pelo World)
  const liquids = [];
  for (let ty = 0; ty < level.h; ty++) for (let tx = 0; tx < level.w; tx++) {
    const t = T(tx, ty);
    if (t !== T_WATER && t !== T_LAVA) continue;
    const top = T(tx, ty - 1) !== t;
    liquids.push({ tx, ty, lava: t === T_LAVA, top });
  }
  canvas.liquids = liquids;
  return canvas;
}

// Água/lava animadas: corpo translúcido, faixas de luz e espuma na superfície.
export function drawLiquids(ctx, liquids, theme, cx, cy, time, vw, vh) {
  const water = theme.water, top = theme.waterTop;
  for (const L of liquids) {
    const x = L.tx * TILE - cx, y = L.ty * TILE - cy;
    if (x < -TILE || x > vw || y < -TILE || y > vh) continue;
    if (L.lava) {
      ctx.fillStyle = '#7a1a04'; ctx.fillRect(x, y, TILE, TILE);
      for (let k = 0; k < 4; k++) {
        const yy = y + 2 + k * 4 + Math.round(Math.sin(time * 1.5 + L.tx + k) * 1);
        ctx.fillStyle = k % 2 ? '#d04010' : '#ff8a20';
        ctx.fillRect(x + ((Math.floor(time * 6) + k * 5 + L.tx * 3) % 12), yy, 4, 1);
      }
      if (L.top) { ctx.fillStyle = '#ffd060'; ctx.fillRect(x, y + Math.round(Math.sin(time * 3 + L.tx) * 0.8), TILE, 2); }
      continue;
    }
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = water; ctx.fillRect(x, y, TILE, TILE);
    ctx.globalAlpha = 1;
    // reflexos que deslizam
    for (let k = 0; k < 3; k++) {
      const ph = (time * (8 + k * 5) + L.tx * 7 + k * 11) % 24;
      if (ph < 16) { ctx.fillStyle = `rgba(140,200,200,${0.10 + (L.top ? 0.08 : 0)})`; ctx.fillRect(x + ph, y + 4 + k * 4, 3 + k, 1); }
    }
    if (L.top) {
      const wv = Math.round(Math.sin(time * 2.2 + L.tx * 0.9) * 1);
      ctx.fillStyle = top; ctx.fillRect(x, y + 1 + wv, TILE, 1);
      ctx.fillStyle = 'rgba(210,240,235,0.55)';
      const f = (Math.floor(time * 4) + L.tx * 5) % 16; ctx.fillRect(x + f, y + wv, 3, 1);
    }
  }
}

// Cenário (objetos decorativos). Retorna canvas + luzes + emissores animados.
export function bakeDecor(level, theme, objects) {
  const [c, ctx] = makeCanvas(level.pw, level.ph);
  const lights = [];
  const emitters = [];
  const r = mulberry32(hashStr(level.area.id + 'decor'));
  for (const o of objects) {
    if (o.type === 'light') { lights.push({ x: o.tx * TILE + 8, y: o.ty * TILE + 8, r: o.r || 60, color: o.color || theme.light, flicker: 0.1 }); continue; }
    if (o.type !== 'decor') continue;
    const x = o.tx * TILE, base = (o.ty + 1) * TILE;
    const fn = DECOR[o.kind];
    if (fn) fn(ctx, x, base, theme, o, r, lights, emitters);
  }
  return { canvas: c, lights, emitters };
}

// Preenche um retângulo com textura (ruído + dithering) a partir de uma rampa de tons.
function texRect(ctx, x, y, w, h, ramp, seed, { scale = 5, bias = 0.5, amp = 0.8, grad = 0 } = {}) {
  x = Math.round(x); y = Math.round(y);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const n = fbm(x + i, y + j, { seed, scale, oct: 2 });
    ctx.fillStyle = rampPick(ramp, bias + (n - 0.5) * amp - (j / h) * grad, x + i, y + j, 0.9);
    ctx.fillRect(x + i, y + j, 1, 1);
  }
}
function beam(ctx, x, y, w, h, col) { px(ctx, x, y, w, h, col); px(ctx, x, y, w, 1, shade(col, 0.35)); px(ctx, x, y + h - 1, w, 1, shade(col, -0.35)); }
function vbeam(ctx, x, y, w, h, col) { px(ctx, x, y, w, h, col); px(ctx, x, y, 1, h, shade(col, 0.35)); px(ctx, x + w - 1, y, 1, h, shade(col, -0.35)); }

function litWindow(ctx, wx, wy, ww, wh, lights, opt = {}) {
  const frame = '#1a1210', glow = ['#e07a28', '#ffa848', '#ffd890', '#fff4d0'];
  px(ctx, wx - 2, wy - 2, ww + 4, wh + 4, frame);
  for (let j = 0; j < wh; j++) for (let i = 0; i < ww; i++) {
    const d = Math.hypot((i - ww / 2) / ww, (j - wh * 0.45) / wh);
    ctx.fillStyle = rampPick(glow, 0.95 - d * 1.6, wx + i, wy + j, 1); ctx.fillRect(wx + i, wy + j, 1, 1);
  }
  px(ctx, wx + Math.floor(ww / 2), wy, 1, wh, frame); px(ctx, wx, wy + Math.floor(wh / 2), ww, 1, frame);
  // cortina
  if (opt.curtain) { px(ctx, wx, wy, 2, wh, '#7a2a24'); px(ctx, wx + ww - 2, wy, 2, wh, '#7a2a24'); }
  // persianas e parapeito
  px(ctx, wx - 6, wy - 2, 4, wh + 4, '#2e3a34'); px(ctx, wx + ww + 2, wy - 2, 4, wh + 4, '#2e3a34');
  for (let k = 0; k < wh + 4; k += 2) { px(ctx, wx - 6, wy - 2 + k, 4, 1, '#3a4a42'); px(ctx, wx + ww + 2, wy - 2 + k, 4, 1, '#3a4a42'); }
  px(ctx, wx - 3, wy + wh + 2, ww + 6, 2, '#4a3a2c');
  if (opt.flowers) for (let k = 0; k < ww + 2; k += 2) { px(ctx, wx - 1 + k, wy + wh, 2, 2, '#2a4a2a'); if (k % 4 === 0) px(ctx, wx - 1 + k, wy + wh - 1, 1, 1, k % 8 ? '#d05060' : '#e0c050'); }
  lights.push({ x: wx + ww / 2, y: wy + wh / 2, r: 40 + ww, color: '#ffa850', flicker: 0.04, intensity: 0.45 });
}

const DECOR = {
  ...INTERIOR_DECOR,
  // Casa em enxaimel: fundação de pedra, reboco texturizado, vigas, andar superior em balanço,
  // telhado de telhas com cumeeira, chaminé com fumaça, janelas acesas com persianas e porta em arco.
  house(ctx, x, base, th, o, r, lights, em) {
    const w = (o.w || 6) * TILE, h = (o.h || 4) * TILE;
    const seed = x * 7 + base;
    const roofC = o.roof || '#3a2a3a';
    const roofRamp = [shade(roofC, -0.55), shade(roofC, -0.3), shade(roofC, -0.1), shade(roofC, 0.15), shade(roofC, 0.4)];
    const plaster = ['#3c3a38', '#4a4744', '#58544e', '#686258', '#78705f'];
    const stone = ['#1e2226', '#2a3034', '#363e42', '#444c50', '#56605e'];
    const wood = '#2a1c14';
    const found = 10, jetty = 3, upper = Math.round(h * 0.5);
    // fundação
    texRect(ctx, x, base - found, w, found, stone, seed, { scale: 3, bias: 0.55 });
    for (let k = 0; k < w; k += 9) px(ctx, x + k + ((k / 9) % 2) * 4, base - found, 1, found, stone[0]);
    px(ctx, x, base - Math.round(found / 2), w, 1, stone[0]); px(ctx, x, base - found, w, 1, stone[4]);
    // térreo
    texRect(ctx, x + 1, base - h, w - 2, h - found, plaster, seed + 1, { scale: 4, bias: 0.6, grad: 0.3 });
    // andar superior em balanço
    texRect(ctx, x - jetty, base - h - upper, w + jetty * 2, upper, plaster, seed + 2, { scale: 4, bias: 0.62, grad: 0.25 });
    px(ctx, x - jetty, base - h, w + jetty * 2, 3, wood); px(ctx, x - jetty, base - h + 3, w + jetty * 2, 2, 'rgba(0,0,0,0.35)');
    for (let k = 0; k < w + jetty * 2; k += 8) px(ctx, x - jetty + k, base - h + 3, 2, 2, shade(wood, 0.2)); // pontas de viga
    // estrutura de vigas
    const bays = Math.max(2, Math.round(w / 22));
    const bw = (w + jetty * 2) / bays;
    for (let k = 0; k <= bays; k++) {
      const vx = Math.round(x - jetty + k * bw - (k === bays ? 3 : 0));
      vbeam(ctx, vx, base - h - upper, 3, upper, wood);
      if (k < bays) {
        const x0 = vx + 3, x1 = Math.round(x - jetty + (k + 1) * bw) - (k + 1 === bays ? 3 : 0);
        const midY = base - h - Math.round(upper * 0.45);
        beam(ctx, x0, midY, x1 - x0, 2, wood);
        if ((k + seed) % 2 === 0) { thickLine(ctx, x0, base - h - 1, x1 - 1, midY + 2, 2, wood); }
        else { thickLine(ctx, x0, midY, x1 - 1, base - h - upper + 1, 2, wood); }
      }
    }
    beam(ctx, x - jetty, base - h - upper, w + jetty * 2, 3, wood);
    const gb = Math.max(2, Math.round(w / 26));
    for (let k = 0; k <= gb; k++) vbeam(ctx, Math.round(x + 1 + k * ((w - 5) / gb)), base - h, 3, h - found, wood);
    // telhado de telhas
    const rh = Math.round((w + 12) * 0.48), peak = x + w / 2, top = base - h - upper - rh;
    for (let yy = 0; yy < rh; yy++) {
      const half = (w / 2 + jetty + 6) * ((yy + 1) / rh);
      const y = top + yy, row = Math.floor(yy / 4);
      const x0 = Math.round(peak - half), x1 = Math.round(peak + half);
      for (let xx = x0; xx < x1; xx++) {
        const tileEdge = yy % 4 === 3 || ((xx + (row % 2) * 3) % 6 === 0);
        const lightSide = (xx - x0) / Math.max(1, x1 - x0);
        const n = fbm(xx, y, { seed: seed + 5, scale: 3, oct: 2 });
        let v = 0.75 - lightSide * 0.45 + (n - 0.5) * 0.4;
        if (tileEdge) v -= 0.45;
        ctx.fillStyle = rampPick(roofRamp, v, xx, y, 0.8); ctx.fillRect(xx, y, 1, 1);
      }
      px(ctx, x0, y, 1, 1, roofRamp[4]); px(ctx, x1 - 1, y, 1, 1, roofRamp[0]);
    }
    px(ctx, Math.round(peak - 2), top - 1, 4, 2, roofRamp[0]);
    px(ctx, x - jetty - 7, base - h - upper, w + jetty * 2 + 14, 2, roofRamp[0]);
    // musgo no telhado
    for (let k = 0; k < w * 0.4; k++) { const mx = peak + (r() - 0.5) * w, my = top + rh * (0.4 + r() * 0.55); if (Math.abs(mx - peak) < (w / 2) * ((my - top) / rh)) px(ctx, mx, my, 2, 1, '#2e4a36'); }
    // chaminé
    const chx = Math.round(x + w * 0.72), chy = top + Math.round(rh * 0.35);
    texRect(ctx, chx, chy - 16, 8, 22, stone, seed + 9, { scale: 2, bias: 0.5 });
    px(ctx, chx - 1, chy - 18, 10, 3, stone[1]); px(ctx, chx - 1, chy - 18, 10, 1, stone[4]);
    em.push({ kind: 'smoke', x: chx + 4, y: chy - 20, rate: 2 });
    // janelas
    const nW = Math.max(1, Math.floor(w / 34));
    for (let k = 0; k < nW; k++) {
      const wx = Math.round(x + (k + 0.5) * (w / nW) - 5);
      litWindow(ctx, wx, base - h - upper + 6, 10, 11, lights, { curtain: (k + seed) % 3 === 0, flowers: (k + seed) % 2 === 0 });
    }
    // janelas do térreo
    for (let k = 0; k < Math.max(1, Math.floor((w - 30) / 36)); k++) litWindow(ctx, Math.round(x + 10 + k * 36), base - h + 10, 10, 10, lights, { flowers: (k + seed) % 2 === 1 });
    // porta em arco com dobradiças e lanterna
    const dx = Math.round(x + w - 22), dh = Math.min(26, h - found - 2);
    px(ctx, dx - 2, base - found - dh + 2, 16, dh + found - 2, stone[1]);
    ellipse(ctx, dx + 6, base - found - dh + 6, 8, 6, stone[1]);
    for (let k = 0; k < 12; k += 3) px(ctx, dx + k, base - found - dh + 4, 3, dh + found - 4, k % 6 ? '#3a2618' : '#4a301e');
    ellipse(ctx, dx + 6, base - found - dh + 6, 6, 4, '#4a301e');
    px(ctx, dx, base - found - dh + 10, 12, 1, '#1a1a1e'); px(ctx, dx, base - 8, 12, 1, '#1a1a1e');
    px(ctx, dx + 9, base - found - 6, 2, 2, '#c8a040');
    px(ctx, dx - 4, base - 2, 20, 2, stone[3]);
    if (!o.noLamp) {
      px(ctx, dx - 7, base - found - dh, 4, 1, '#1a1416'); px(ctx, dx - 7, base - found - dh, 1, 4, '#1a1416');
      px(ctx, dx - 9, base - found - dh + 3, 5, 6, '#1a1416'); px(ctx, dx - 8, base - found - dh + 4, 3, 4, '#ffd27a');
      lights.push({ x: dx - 6, y: base - found - dh + 6, r: 46, color: '#ffb060', flicker: 0.08, intensity: 0.5 });
    }
    // placa pendurada
    if (o.sign) {
      px(ctx, x - jetty - 12, base - h + 4, 12, 2, wood);
      px(ctx, x - jetty - 12, base - h + 8, 12, 9, '#5a3a22'); px(ctx, x - jetty - 11, base - h + 9, 10, 7, '#6e4a2c');
      px(ctx, x - jetty - 8, base - h + 11, 4, 3, o.sign);
    }
  },
  stall(ctx, x, base, th, o, r, lights) {
    const wood = ['#2a1a10', '#3e2818', '#543820'];
    vbeam(ctx, x, base - 34, 3, 34, wood[1]); vbeam(ctx, x + 32, base - 34, 3, 34, wood[1]);
    // toldo listrado ondulado
    for (let k = 0; k < 8; k++) {
      const col = k % 2 ? '#7a2226' : '#c8b890', colD = k % 2 ? '#5a161a' : '#9a8a68';
      px(ctx, x - 3 + k * 5, base - 40, 5, 7, col); px(ctx, x - 3 + k * 5, base - 34, 5, 1, colD);
      ellipse(ctx, x - 1 + k * 5, base - 33, 2, 2, col);
    }
    px(ctx, x - 4, base - 41, 42, 1, '#2a1a10');
    // balcão
    px(ctx, x - 1, base - 14, 38, 3, wood[2]); px(ctx, x - 1, base - 14, 38, 1, '#7a5634');
    texRect(ctx, x + 1, base - 11, 34, 11, ['#24160c', '#301e10', '#3e2816', '#4a301a'], x, { scale: 2 });
    // mercadorias: frascos, maçãs, sacos
    const goods = [['#c03040', 3, 5], ['#40a0c0', 3, 4], ['#d0a030', 2, 3], ['#6ac060', 3, 4], ['#a070d0', 2, 5]];
    goods.forEach(([c, w, h], k) => { px(ctx, x + 3 + k * 6, base - 14 - h, w, h, c); px(ctx, x + 3 + k * 6, base - 14 - h, 1, 1, '#ffffff'); px(ctx, x + 3 + k * 6 + Math.floor(w / 2), base - 15 - h, 1, 1, '#c8c0b0'); });
    ellipse(ctx, x + 40, base - 5, 5, 5, '#6a5236'); ellipse(ctx, x + 40, base - 7, 4, 3, '#7e6444');
    // lanterna pendurada
    px(ctx, x + 17, base - 32, 1, 4, '#1a1416'); px(ctx, x + 15, base - 28, 5, 5, '#1a1416'); px(ctx, x + 16, base - 27, 3, 3, '#ffd27a');
    lights.push({ x: x + 17, y: base - 26, r: 48, color: '#ffb060', flicker: 0.06, intensity: 0.5 });
  },
  forge(ctx, x, base, th, o, r, lights, em) {
    const stone = ['#1e1c1e', '#2a2628', '#3a3436', '#4a4446', '#5e5658'];
    texRect(ctx, x, base - 32, 28, 32, stone, x + 3, { scale: 3, bias: 0.55 });
    for (let j = 0; j < 32; j += 6) for (let k = (j / 6) % 2 * 4; k < 28; k += 8) px(ctx, x + k, base - 32 + j, 1, 6, stone[0]);
    for (let j = 0; j < 32; j += 6) px(ctx, x, base - 32 + j, 28, 1, stone[0]);
    // chaminé
    texRect(ctx, x + 8, base - 58, 10, 28, stone, x + 4, { scale: 2, bias: 0.45 });
    px(ctx, x + 6, base - 60, 14, 3, stone[2]); px(ctx, x + 6, base - 60, 14, 1, stone[4]);
    // boca da forja com brasas
    ellipse(ctx, x + 14, base - 12, 9, 8, '#140604');
    for (let j = 0; j < 9; j++) for (let i = -7; i <= 7; i++) {
      if (i * i / 49 + (j - 4) * (j - 4) / 25 > 1) continue;
      ctx.fillStyle = rampPick(['#6a1404', '#c03a08', '#ff7a1a', '#ffc040', '#fff0a0'], 0.9 - Math.hypot(i / 7, (j - 5) / 5) * 0.8, x + 14 + i, base - 16 + j); ctx.fillRect(x + 14 + i, base - 16 + j, 1, 1);
    }
    // fole, bigorna e ferramentas
    poly(ctx, [[x - 14, base - 18], [x - 2, base - 14], [x - 2, base - 8], [x - 14, base - 4]], '#4a3220'); px(ctx, x - 14, base - 18, 2, 14, '#2a1a10');
    px(ctx, x + 32, base - 12, 16, 4, '#3a3a44'); px(ctx, x + 32, base - 12, 16, 1, '#7a7a88'); px(ctx, x + 28, base - 11, 5, 2, '#3a3a44');
    px(ctx, x + 36, base - 8, 8, 3, '#2a2a30'); px(ctx, x + 34, base - 5, 12, 5, '#4a3220');
    thickLine(ctx, x + 50, base - 22, x + 50, base - 2, 1, '#3a2a1a'); px(ctx, x + 48, base - 24, 5, 3, '#6a6a74');
    lights.push({ x: x + 14, y: base - 12, r: 80, color: '#ff8030', flicker: 0.25, intensity: 0.6 });
    em.push({ kind: 'embers', x: x + 13, y: base - 60, rate: 4 });
    em.push({ kind: 'smoke', x: x + 13, y: base - 62, rate: 2 });
  },
  fire(ctx, x, base, th, o, r, lights, em) {
    thickLine(ctx, x + 2, base - 1, x + 14, base - 4, 2, '#4a2a16'); thickLine(ctx, x + 2, base - 4, x + 14, base - 1, 2, '#5a3a1e');
    for (let k = 0; k < 6; k++) px(ctx, x - 1 + k * 3, base - 1, 2, 1, '#5a5a5a');
    lights.push({ x: x + 8, y: base - 6, r: 80, color: '#ff9030', flicker: 0.3 });
    em.push({ kind: 'fire', x: x + 8, y: base - 4, rate: 25 });
  },
  lamp(ctx, x, base, th, o, r, lights) {
    // poste de ferro fundido com lanterna de vidro
    const iron = '#1c1a1e', ironL = '#3a3640';
    px(ctx, x + 5, base - 3, 6, 3, iron); px(ctx, x + 4, base - 1, 8, 1, ironL);
    px(ctx, x + 7, base - 40, 2, 38, iron); px(ctx, x + 7, base - 40, 1, 38, ironL);
    px(ctx, x + 6, base - 20, 4, 2, ironL);
    px(ctx, x + 4, base - 42, 8, 2, iron);
    // lanterna
    px(ctx, x + 3, base - 52, 10, 2, iron); px(ctx, x + 5, base - 54, 6, 2, iron); px(ctx, x + 7, base - 56, 2, 2, ironL);
    px(ctx, x + 3, base - 50, 10, 8, iron);
    px(ctx, x + 4, base - 49, 8, 6, '#ffb24a'); px(ctx, x + 5, base - 48, 6, 4, '#ffd88a'); px(ctx, x + 7, base - 47, 2, 2, '#fff6d8');
    px(ctx, x + 7, base - 50, 2, 8, iron);
    lights.push({ x: x + 8, y: base - 46, r: 64, color: th.light || '#ffb060', flicker: 0.06, intensity: 0.55 });
  },
  post(ctx, x, base, th) { px(ctx, x + 5, base - 22, 6, 40, shade(th.plankDark, -0.2)); px(ctx, x + 6, base - 22, 2, 40, th.plankDark); px(ctx, x + 4, base - 24, 8, 3, th.plank); },
  crate(ctx, x, base) {
    const c = ['#2a1c10', '#3e2a18', '#52381f', '#684a2a', '#7e5c36'];
    texRect(ctx, x + 1, base - 14, 14, 14, c, x * 3 + base, { scale: 2, bias: 0.6, amp: 0.5 });
    px(ctx, x + 1, base - 14, 14, 2, c[3]); px(ctx, x + 1, base - 2, 14, 2, c[1]); px(ctx, x + 1, base - 14, 2, 14, c[3]); px(ctx, x + 13, base - 14, 2, 14, c[1]);
    thickLine(ctx, x + 3, base - 12, x + 12, base - 3, 1, c[1]);
    px(ctx, x + 2, base - 13, 1, 1, '#8a8a8a'); px(ctx, x + 13, base - 13, 1, 1, '#8a8a8a'); px(ctx, x + 2, base - 2, 1, 1, '#8a8a8a'); px(ctx, x + 13, base - 2, 1, 1, '#8a8a8a');
  },
  barrel(ctx, x, base) {
    const c = ['#2a180c', '#3e2614', '#56361c', '#6e4826', '#8a5e34'];
    for (let j = 0; j < 16; j++) {
      const bulge = Math.round(Math.sin((j / 15) * Math.PI) * 2);
      for (let i = -5 - bulge; i <= 5 + bulge; i++) {
        const v = 0.75 - (i + 5 + bulge) / (10 + bulge * 2) * 0.6 + ((i + 20) % 3 === 0 ? -0.25 : 0);
        ctx.fillStyle = rampPick(c, v, x + 8 + i, base - 16 + j, 0.9); ctx.fillRect(x + 8 + i, base - 16 + j, 1, 1);
      }
    }
    for (const yy of [3, 12]) { px(ctx, x + 2, base - 16 + yy, 12, 1, '#3a3a40'); px(ctx, x + 3, base - 16 + yy, 3, 1, '#6a6a72'); }
    ellipse(ctx, x + 8, base - 16, 5, 1, c[1]);
  },
  mast(ctx, x, base, th) {
    px(ctx, x + 6, base - 120, 4, 120, '#2a2018'); px(ctx, x - 20, base - 100, 48, 3, '#2a2018');
    poly(ctx, [[x - 16, base - 97], [x + 24, base - 97], [x + 18, base - 60], [x + 6, base - 66], [x - 10, base - 58]], 'rgba(150,150,130,0.55)');
  },
  lighthouse(ctx, x, base) {
    poly(ctx, [[x - 18, base], [x - 8, base - 150], [x + 24, base - 150], [x + 34, base]], '#2a2c30');
    poly(ctx, [[x - 14, base], [x - 6, base - 146], [x + 8, base - 146], [x + 8, base]], '#34373c');
    for (let k = 1; k < 6; k++) px(ctx, x - 14 + k, base - k * 26, 44 - k * 2, 4, '#5a2a26');
    px(ctx, x - 12, base - 170, 40, 20, '#1e2024'); px(ctx, x - 8, base - 166, 32, 12, '#3a2a1a');
    poly(ctx, [[x - 14, base - 170], [x + 8, base - 186], [x + 30, base - 170]], '#2a2c30');
    px(ctx, x + 2, base - 24, 10, 24, '#140e0c');
  },
  lighthouse_inner(ctx, x, base) {
    for (const dx of [-150, -70, 70, 150]) { px(ctx, x + dx, base - 220, 18, 220, '#22262a'); px(ctx, x + dx + 2, base - 220, 6, 220, '#2c3136'); }
    ellipse(ctx, x + 8, base - 190, 30, 30, '#1a1c20'); ellipse(ctx, x + 8, base - 190, 22, 22, '#3a3020'); ellipse(ctx, x + 8, base - 190, 10, 10, '#8a6a30');
    for (let k = 0; k < 8; k++) px(ctx, x - 60 + k * 16, base - 4 - k * 2, 16, 4 + k * 2, '#1e2226');
  },
  stalactite(ctx, x, base, th) {
    const y = base - TILE;
    poly(ctx, [[x, y], [x + 16, y], [x + 9, y + 26], [x + 6, y + 18]], shade(th.ground.fill, -0.1));
    poly(ctx, [[x + 2, y], [x + 8, y], [x + 7, y + 14]], shade(th.ground.fill, 0.1));
  },
  train(ctx, x, base) {
    // locomotiva a vapor + vagão, com rebites, caldeira sombreada e trilhos
    const y = base;
    const iron = ['#121418', '#1c2026', '#272c34', '#353c46', '#4a525e', '#66707c'];
    const brass = ['#5a3e14', '#8a6420', '#c09030', '#f0c860'];
    // trilhos e dormentes
    for (let k = 0; k < 160; k += 7) px(ctx, x + k, y - 3, 5, 3, '#2a1c12');
    px(ctx, x, y - 5, 160, 2, '#4a4a52'); px(ctx, x, y - 5, 160, 1, '#7a7a84');
    // vagão
    texRect(ctx, x + 4, y - 44, 70, 30, ['#20120e', '#2e1a12', '#3e2418', '#4e2e1e'], x + 1, { scale: 3, bias: 0.55, grad: 0.4 });
    for (let k = 0; k < 70; k += 7) px(ctx, x + 4 + k, y - 44, 1, 30, '#1a0e0a');
    px(ctx, x + 2, y - 46, 74, 3, iron[3]); px(ctx, x + 2, y - 46, 74, 1, iron[5]);
    for (let k = 0; k < 3; k++) { px(ctx, x + 12 + k * 20, y - 38, 10, 9, '#0e0a0a'); px(ctx, x + 13 + k * 20, y - 37, 8, 7, k === 1 ? '#3a2a1a' : '#161212'); }
    px(ctx, x + 2, y - 15, 74, 2, iron[2]);
    // caldeira cilíndrica
    for (let j = 0; j < 24; j++) {
      const v = 0.85 - Math.abs(j - 7) / 16;
      for (let i = 0; i < 58; i++) { ctx.fillStyle = rampPick(iron, v + (i % 14 === 0 ? -0.3 : 0), x + 84 + i, y - 40 + j); ctx.fillRect(x + 84 + i, y - 40 + j, 1, 1); }
    }
    for (let k = 0; k < 58; k += 14) for (let j = 2; j < 22; j += 4) px(ctx, x + 85 + k, y - 40 + j, 1, 1, iron[5]);
    px(ctx, x + 84, y - 30, 58, 2, brass[1]); px(ctx, x + 84, y - 30, 58, 1, brass[3]);
    // cabine
    texRect(ctx, x + 132, y - 62, 26, 46, iron.slice(0, 4), x + 2, { scale: 3, bias: 0.6, grad: 0.3 });
    px(ctx, x + 129, y - 64, 32, 3, iron[4]); px(ctx, x + 129, y - 64, 32, 1, iron[5]);
    px(ctx, x + 137, y - 56, 14, 12, iron[0]); px(ctx, x + 138, y - 55, 12, 10, '#2a1e14');
    // chaminé e domo
    px(ctx, x + 92, y - 62, 10, 24, iron[2]); px(ctx, x + 92, y - 62, 2, 24, iron[4]);
    px(ctx, x + 88, y - 66, 18, 5, iron[3]); px(ctx, x + 88, y - 66, 18, 1, iron[5]);
    ellipse(ctx, x + 118, y - 41, 6, 5, brass[1]); ellipse(ctx, x + 117, y - 42, 4, 3, brass[2]); px(ctx, x + 116, y - 44, 2, 1, brass[3]);
    // farol frontal e grade
    px(ctx, x + 142, y - 34, 6, 6, iron[0]); px(ctx, x + 143, y - 33, 4, 4, '#3a3a2a');
    poly(ctx, [[x + 142, y - 16], [x + 160, y - 6], [x + 142, y - 6]], iron[1]);
    // rodas raiadas
    for (let k = 0; k < 6; k++) {
      const wx = x + 14 + k * (k < 3 ? 22 : 26) + (k >= 3 ? 30 : 0), r = k >= 3 ? 9 : 7;
      ellipse(ctx, wx, y - 11, r, r, iron[0]); ellipse(ctx, wx, y - 11, r - 1, r - 1, iron[2]); ellipse(ctx, wx, y - 11, r - 3, r - 3, iron[1]);
      for (let a = 0; a < 6; a++) thickLine(ctx, wx, y - 11, wx + Math.cos(a) * (r - 2), y - 11 + Math.sin(a) * (r - 2), 1, iron[3]);
      px(ctx, wx - 1, y - 12, 2, 2, brass[2]);
    }
    thickLine(ctx, x + 114, y - 11, x + 166 - 14, y - 11, 2, iron[4]); // biela
    // soquete do Âmago (a luz é desenhada em tempo real pela estação)
    ellipse(ctx, x + 60, y - 25, 8, 8, '#141416'); ellipse(ctx, x + 60, y - 25, 5, 5, '#2a1a1a');
  },

  // ---------------- Floresta ----------------
  tent(ctx, x, base, th, o) {
    const c = o.color || '#6a5a3a', w = (o.w || 4) * TILE, h = Math.round(w * 0.6);
    poly(ctx, [[x, base], [x + w / 2, base - h], [x + w, base]], shade(c, -0.25));
    poly(ctx, [[x + 3, base], [x + w / 2, base - h + 4], [x + w / 2, base]], c);
    poly(ctx, [[x + w / 2 - 6, base], [x + w / 2, base - h * 0.55], [x + w / 2 + 6, base]], '#120c08');
    thickLine(ctx, x + w / 2, base - h, x + w / 2 - 4, base - h - 6, 1, '#3a2818'); thickLine(ctx, x + w / 2, base - h, x + w / 2 + 4, base - h - 6, 1, '#3a2818');
    for (let k = 1; k < 4; k++) px(ctx, x + w / 2 - k * w / 9, base - h + k * h / 4, 2, 1, shade(c, 0.25));
    thickLine(ctx, x - 4, base, x + 4, base - h * 0.4, 1, '#c8b890'); thickLine(ctx, x + w + 4, base, x + w - 4, base - h * 0.4, 1, '#c8b890');
  },
  oak(ctx, x, base, th, o, r) {
    const P = { bark: ['#140e0a', '#21170f', '#2e2216', '#3e2e1e'], leaf: ['#0a1a10', '#0f2616', '#16341e', '#204628', '#2e5a32'] };
    const tw = o.thick || 14, hgt = (o.h || 7) * TILE;
    texRect(ctx, x, base - hgt, tw, hgt, P.bark, x + 13, { scale: 3, bias: 0.5, amp: 0.9 });
    px(ctx, x, base - hgt, 2, hgt, P.bark[0]); px(ctx, x + tw - 2, base - hgt, 2, hgt, P.bark[0]);
    for (let k = 0; k < hgt; k += 9) px(ctx, x + 3 + (k * 7) % (tw - 6), base - hgt + k, 2, 5, P.bark[0]);
    // raízes
    poly(ctx, [[x - 10, base], [x + 2, base - 14], [x + 4, base]], P.bark[1]);
    poly(ctx, [[x + tw + 10, base], [x + tw - 2, base - 12], [x + tw - 4, base]], P.bark[1]);
    // copa em massas
    const cx0 = x + tw / 2, cy0 = base - hgt;
    for (let i = 0; i < 9; i++) {
      const ox = (r() - 0.5) * 70, oy = (r() - 0.7) * 30, rr = 16 + r() * 12;
      ellipse(ctx, cx0 + ox, cy0 + oy, rr, rr * 0.7, P.leaf[1]);
    }
    for (let i = 0; i < 9; i++) {
      const ox = (r() - 0.5) * 60, oy = (r() - 0.8) * 26, rr = 10 + r() * 9;
      ellipse(ctx, cx0 + ox, cy0 + oy, rr, rr * 0.65, P.leaf[2 + (i % 2)]);
      ellipse(ctx, cx0 + ox + 2, cy0 + oy - 3, rr * 0.5, rr * 0.3, P.leaf[4]);
    }
  },
  mushroom(ctx, x, base, th, o, r, lights) {
    const glow = o.color || '#9aff70';
    for (const [dx, hh, rr] of [[3, 7, 4], [9, 11, 5], [13, 5, 3]]) {
      px(ctx, x + dx, base - hh, 2, hh, '#c8c0a8');
      ellipse(ctx, x + dx + 1, base - hh, rr, rr * 0.6, shade(glow, -0.35));
      ellipse(ctx, x + dx + 1, base - hh - 1, rr - 1, (rr - 1) * 0.5, glow);
      px(ctx, x + dx, base - hh - 2, 1, 1, '#ffffff');
    }
    lights.push({ x: x + 9, y: base - 10, r: 34, color: glow, flicker: 0.05, intensity: 0.45 });
  },
  log(ctx, x, base) {
    const c = ['#1e140c', '#2e2014', '#3e2c1c', '#4e3a26'];
    texRect(ctx, x, base - 10, 44, 10, c, x + 7, { scale: 3, bias: 0.55 });
    for (let k = 4; k < 44; k += 7) px(ctx, x + k, base - 10, 1, 10, c[0]);
    ellipse(ctx, x + 44, base - 5, 4, 5, c[3]); ellipse(ctx, x + 44, base - 5, 2, 3, '#6a5034');
    px(ctx, x + 8, base - 11, 10, 1, '#3a5a2a'); px(ctx, x + 24, base - 11, 6, 1, '#3a5a2a');
  },
  totem(ctx, x, base, th, o, r, lights) {
    const c = ['#20160e', '#33241a', '#46342a', '#5a4434'];
    texRect(ctx, x + 4, base - 44, 9, 44, c, x + 3, { scale: 2, bias: 0.55 });
    for (const yy of [10, 24, 36]) { px(ctx, x + 3, base - yy, 11, 2, c[0]); px(ctx, x + 6, base - yy - 5, 2, 2, '#c8ff70'); px(ctx, x + 10, base - yy - 5, 2, 2, '#c8ff70'); }
    // galhada no topo
    thickLine(ctx, x + 6, base - 44, x - 2, base - 56, 1, '#d8d0c0'); thickLine(ctx, x + 11, base - 44, x + 19, base - 56, 1, '#d8d0c0');
    thickLine(ctx, x + 1, base - 50, x - 3, base - 49, 1, '#d8d0c0'); thickLine(ctx, x + 16, base - 50, x + 20, base - 49, 1, '#d8d0c0');
    lights.push({ x: x + 8, y: base - 30, r: 30, color: '#c8ff70', flicker: 0.1, intensity: 0.35 });
  },
  vines(ctx, x, base, th, o, r) {
    const top = o.ty * TILE, len = (o.len || 4) * TILE;
    for (let k = 0; k < (o.n || 4); k++) {
      const vx = x + k * 5 + Math.round(r() * 3), L = len * (0.5 + r() * 0.5);
      for (let j = 0; j < L; j++) px(ctx, vx + Math.round(Math.sin(j / 7 + k) * 1.5), top + j, 1, 1, j % 9 < 2 ? '#3a6a2a' : '#24401c');
      for (let j = 6; j < L; j += 9) px(ctx, vx + 1, top + j, 2, 1, '#4a8a34');
    }
  },
  heart_tree(ctx, x, base, th, o, r, lights) {
    const bark = ['#120c08', '#1e150e', '#2a1e14', '#382a1c'];
    texRect(ctx, x - 26, base - 250, 52, 250, bark, x, { scale: 4, bias: 0.5, amp: 1 });
    for (let k = 0; k < 6; k++) thickLine(ctx, x - 20 + k * 8, base, x - 60 + k * 24, base - 6, 3, bark[1]);
    // fenda com o Âmago brilhando
    ellipse(ctx, x, base - 120, 10, 20, '#0a0604');
    ellipse(ctx, x, base - 120, 6, 13, '#4a8a20'); ellipse(ctx, x, base - 120, 3, 7, '#c8ff70');
    lights.push({ x, y: base - 120, r: 110, color: '#a8ff60', flicker: 0.15, intensity: 0.55 });
    for (const side of [-1, 1]) for (let k = 0; k < 4; k++) thickLine(ctx, x + side * 24, base - 230 + k * 30, x + side * (70 + k * 20), base - 250 + k * 26, 3, bark[2]);
  },

  // ---------------- Drakmor ----------------
  pine(ctx, x, base, th, o, r) {
    const hgt = (o.h || 6) * TILE, w = (o.w || 3) * TILE;
    const bark = ['#1a120c', '#2a1e14', '#3a2a1c'];
    px(ctx, x + w / 2 - 3, base - hgt * 0.35, 6, hgt * 0.35, bark[1]); px(ctx, x + w / 2 - 3, base - hgt * 0.35, 2, hgt * 0.35, bark[2]);
    const tiers = 5;
    for (let k = 0; k < tiers; k++) {
      const ty0 = base - hgt * 0.22 - k * hgt * 0.16, half = (w / 2 + 6) * (1 - k / (tiers + 1));
      const cx0 = x + w / 2;
      poly(ctx, [[cx0 - half, ty0], [cx0, ty0 - hgt * 0.28], [cx0 + half, ty0]], '#142a26');
      poly(ctx, [[cx0 - half + 3, ty0 - 1], [cx0, ty0 - hgt * 0.26], [cx0, ty0 - 1]], '#1e3a32');
      // neve nas pontas
      poly(ctx, [[cx0 - half, ty0], [cx0 - half * 0.4, ty0 - 4], [cx0 + half * 0.1, ty0 - 2], [cx0 + half, ty0], [cx0 + half * 0.3, ty0 + 1]], '#d8e4f0');
      px(ctx, cx0 - half * 0.6, ty0 - 2, Math.max(2, half * 0.5), 1, '#f4f8ff');
    }
    poly(ctx, [[x + w / 2 - 3, base - hgt * 0.95], [x + w / 2, base - hgt - 2], [x + w / 2 + 3, base - hgt * 0.95]], '#e8f0f8');
    if (r() < 0.6) ellipse(ctx, x + w / 2 + 4, base - 2, 12, 3, '#c8d4e2');
  },
  minecart(ctx, x, base) {
    px(ctx, x - 4, base - 2, 34, 2, '#3a3a40'); px(ctx, x - 4, base - 2, 34, 1, '#6a6a72');
    poly(ctx, [[x, base - 18], [x + 26, base - 18], [x + 23, base - 6], [x + 3, base - 6]], '#4a3a2a');
    px(ctx, x, base - 18, 26, 2, '#7a6a50'); px(ctx, x + 2, base - 15, 22, 1, '#3a2a1c');
    for (const dx of [6, 18]) { disc(ctx, x + dx + 1, base - 4, 3, '#1c1c20'); px(ctx, x + dx, base - 5, 2, 2, '#6a6a72'); }
    for (let k = 0; k < 5; k++) { px(ctx, x + 4 + k * 4, base - 22 + (k % 2), 4, 4, k % 2 ? '#5a6068' : '#4a5058'); }
    px(ctx, x + 10, base - 22, 2, 2, '#7ae8f0');
  },
  rails(ctx, x, base, th, o) {
    const w = (o.w || 6) * TILE;
    for (let k = 0; k < w; k += 6) px(ctx, x + k, base - 2, 4, 2, '#3a2a1c');
    px(ctx, x, base - 3, w, 1, '#6a6a72');
  },
  crystal(ctx, x, base, th, o, r, lights) {
    const c = o.color || '#7ad8ff', d = shade(c, -0.4), l = shade(c, 0.5);
    const shards = [[4, 18, -0.2], [9, 26, 0.05], [14, 14, 0.3]];
    for (const [dx, hh, lean] of shards) {
      const bx = x + dx, tipx = bx + lean * hh;
      poly(ctx, [[bx - 3, base], [tipx, base - hh], [bx + 3, base]], d);
      poly(ctx, [[bx - 1, base], [tipx, base - hh + 2], [bx + 2, base]], c);
      px(ctx, tipx, base - hh + 3, 1, Math.round(hh * 0.4), l);
    }
    lights.push({ x: x + 9, y: base - 14, r: 44, color: c, flicker: 0.04, intensity: 0.45 });
  },
  brazier(ctx, x, base, th, o, r, lights, em) {
    px(ctx, x + 6, base - 14, 4, 14, '#2a2a30'); px(ctx, x + 3, base - 2, 10, 2, '#3a3a42');
    poly(ctx, [[x, base - 20], [x + 16, base - 20], [x + 13, base - 13], [x + 3, base - 13]], '#3a3a42');
    px(ctx, x, base - 21, 16, 1, '#6a6a72');
    px(ctx, x + 3, base - 22, 10, 2, '#ff8a2a');
    lights.push({ x: x + 8, y: base - 24, r: 74, color: '#ff9a40', flicker: 0.25 });
    em.push({ kind: 'fire', x: x + 8, y: base - 22, rate: 18 });
  },
  timber(ctx, x, base, th, o) {
    // escoramento de mina: dois pilares e uma viga
    const h = (o.h || 5) * TILE, w = (o.w || 4) * TILE, c = '#4a3622', d = '#2a1e12';
    vbeam(ctx, x, base - h, 6, h, c); vbeam(ctx, x + w - 6, base - h, 6, h, c);
    beam(ctx, x - 3, base - h - 6, w + 6, 6, c);
    thickLine(ctx, x + 6, base - h + 10, x + 16, base - h, 2, d); thickLine(ctx, x + w - 6, base - h + 10, x + w - 16, base - h, 2, d);
  },
  mine_mouth(ctx, x, base, th) {
    // entrada de mina na encosta, centrada no tile (a porta 'cave' desenha o vão escuro por cima)
    const c = x + 8;
    poly(ctx, [[c - 40, base], [c - 26, base - 52], [c + 22, base - 58], [c + 40, base]], shade(th.ground.fill, -0.15));
    px(ctx, c - 18, base - 40, 36, 40, '#08090c');
    vbeam(ctx, c - 22, base - 42, 6, 42, '#4a3622'); vbeam(ctx, c + 16, base - 42, 6, 42, '#4a3622');
    beam(ctx, c - 26, base - 48, 52, 7, '#5a4228');
    poly(ctx, [[c - 28, base - 48], [c, base - 56], [c + 28, base - 48]], '#d8e4f0');
  },
  icewall(ctx, x, base, th, o) {
    const h = (o.h || 4) * TILE;
    for (let k = 0; k < 7; k++) {
      const hh = h * (0.5 + ((k * 37) % 50) / 100), bx = x + k * 5;
      poly(ctx, [[bx, base], [bx + 2.5, base - hh], [bx + 5, base]], k % 2 ? '#5a8aa8' : '#7ab0cc');
      px(ctx, bx + 2, base - hh + 4, 1, hh * 0.5, '#d8f4ff');
    }
  },
  banner(ctx, x, base, th, o) {
    const c = o.color || '#2a4a6a';
    px(ctx, x + 7, base - 52, 2, 52, '#2a2a30');
    poly(ctx, [[x + 9, base - 50], [x + 24, base - 50], [x + 24, base - 26], [x + 16, base - 31], [x + 9, base - 26]], c);
    px(ctx, x + 14, base - 44, 6, 6, '#c8d8e8'); px(ctx, x + 16, base - 46, 2, 10, '#c8d8e8');
  },
  giant_bones(ctx, x, base) {
    // costelas de um gigante de pedra antigo, meio enterradas na neve
    for (let k = 0; k < 5; k++) {
      const bx = x + k * 14;
      for (let j = 0; j < 30 - Math.abs(k - 2) * 5; j++) px(ctx, bx + Math.round(Math.sin(j / 9) * 6), base - j, 4, 1, j % 6 ? '#8a8e96' : '#6a6e76');
    }
    ellipse(ctx, x + 30, base - 2, 40, 4, '#c8d4e2');
  },

  // ---------------- Forja do Abismo ----------------
  chimney(ctx, x, base, th, o, r, lights, em) {
    // chaminé de tijolo escuro com boca acesa
    const h = (o.h || 9) * TILE, w = 14, brick = ['#1a0e0c', '#2a1612', '#3a201a', '#4a2a20'];
    texRect(ctx, x + 1, base - h, w, h, brick, x + 7, { scale: 3, bias: 0.5 });
    for (let j = 0; j < h; j += 5) { px(ctx, x + 1, base - h + j, w, 1, brick[0]); for (let k = (j / 5) % 2 * 3; k < w; k += 7) px(ctx, x + 1 + k, base - h + j, 1, 5, brick[0]); }
    px(ctx, x - 1, base - h - 3, w + 4, 4, '#2a1a16'); px(ctx, x - 1, base - h - 3, w + 4, 1, '#5a3a2e');
    px(ctx, x + 3, base - h - 1, w - 4, 1, '#ff7a2a');
    em.push({ kind: 'smoke', x: x + 8, y: base - h - 4, rate: 2.5 });
    em.push({ kind: 'embers', x: x + 8, y: base - h - 2, rate: 3 });
    lights.push({ x: x + 8, y: base - h, r: 40, color: '#ff7a30', flicker: 0.2, intensity: 0.4 });
  },
  anvil(ctx, x, base) {
    px(ctx, x + 4, base - 6, 8, 6, '#2a2628'); px(ctx, x + 2, base - 2, 12, 2, '#3a3436');
    px(ctx, x, base - 11, 16, 5, '#3a3a44'); px(ctx, x, base - 11, 16, 1, '#8a8a98');
    poly(ctx, [[x + 16, base - 11], [x + 22, base - 9], [x + 16, base - 7]], '#3a3a44');
    px(ctx, x + 5, base - 13, 6, 2, '#ff8a3a'); px(ctx, x + 6, base - 13, 3, 1, '#ffe0a0');
  },
  crucible(ctx, x, base, th, o, r, lights, em) {
    poly(ctx, [[x, base - 16], [x + 18, base - 16], [x + 15, base], [x + 3, base]], '#2a2224');
    px(ctx, x + 1, base - 16, 16, 1, '#5a4a48'); px(ctx, x + 2, base - 12, 14, 2, '#3a3032');
    px(ctx, x + 2, base - 17, 14, 2, '#ff6a1a'); px(ctx, x + 5, base - 17, 6, 1, '#ffd060');
    thickLine(ctx, x - 2, base - 22, x + 20, base - 22, 1, '#3a3436'); px(ctx, x - 3, base - 22, 1, 8, '#3a3436'); px(ctx, x + 20, base - 22, 1, 8, '#3a3436');
    lights.push({ x: x + 9, y: base - 18, r: 50, color: '#ff7030', flicker: 0.2, intensity: 0.5 });
    em.push({ kind: 'embers', x: x + 9, y: base - 18, rate: 2 });
  },
  pipes(ctx, x, base, th, o) {
    const w = (o.w || 6) * TILE, y = base - 24;
    px(ctx, x, y, w, 6, '#3a2e2a'); px(ctx, x, y, w, 1, '#6a5a52'); px(ctx, x, y + 5, w, 1, '#1a1210');
    for (let k = 0; k < w; k += 24) { px(ctx, x + k, y - 1, 3, 8, '#4a3a34'); px(ctx, x + k + 1, y + 6, 1, 18, '#2a201c'); }
    disc(ctx, x + Math.floor(w / 2), y - 3, 3, '#7a2a1a'); px(ctx, x + Math.floor(w / 2), y - 7, 1, 4, '#3a2e2a');
  },
  lavafall(ctx, x, base, th, o, r, lights, em) {
    // cascata de lava ao fundo (escorre de uma fenda até uma poça)
    const h = (o.h || 10) * TILE, ramp = ['#5a1004', '#a02a06', '#e05a10', '#ffa030', '#ffe080'];
    for (let j = 0; j < h; j++) for (let i = 0; i < 10; i++) {
      const v = 0.45 + Math.sin(j * 0.35 + i * 1.7) * 0.18 + (i > 2 && i < 7 ? 0.2 : -0.1) + hash01(x + i, j, 5) * 0.15;
      ctx.fillStyle = rampPick(ramp, v, x + 3 + i, base - h + j); ctx.fillRect(x + 3 + i, base - h + j, 1, 1);
    }
    poly(ctx, [[x - 2, base - h], [x + 18, base - h], [x + 14, base - h + 6], [x + 2, base - h + 6]], '#1a0c0a');
    ellipse(ctx, x + 8, base - 2, 14, 3, '#c03a08'); ellipse(ctx, x + 8, base - 2, 8, 2, '#ffa030');
    lights.push({ x: x + 8, y: base - h / 2, r: 70, color: '#ff6a20', flicker: 0.12, intensity: 0.45 });
    em.push({ kind: 'embers', x: x + 8, y: base - 4, rate: 5 });
  },
  furnace_mouth(ctx, x, base) {
    // boca de fornalha gigante na encosta da fundição (a porta 'cave' desenha o vão escuro por cima)
    const c = x + 8, brick = ['#1a0e0c', '#2a1612', '#3a201a', '#4a2a20'];
    texRect(ctx, c - 34, base - 60, 68, 60, brick, c, { scale: 3, bias: 0.5 });
    for (let j = 0; j < 60; j += 6) px(ctx, c - 34, base - 60 + j, 68, 1, brick[0]);
    ellipse(ctx, c, base - 30, 22, 24, '#3a2a24');
    px(ctx, c - 18, base - 38, 36, 38, '#0a0504');
    ellipse(ctx, c, base - 38, 18, 10, '#0a0504');
    for (let k = -16; k <= 16; k += 8) px(ctx, c + k, base - 46, 2, 46, '#2a2226');
    px(ctx, c - 20, base - 4, 40, 4, '#ff6a1a'); px(ctx, c - 14, base - 3, 28, 2, '#ffc050');
  },
  chains(ctx, x, base, th, o) {
    const top = o.ty * TILE, len = (o.h || 5) * TILE;
    for (let j = 0; j < len; j += 4) { px(ctx, x + 7, top + j, 3, 3, j % 8 ? '#3a3436' : '#5a5254'); px(ctx, x + 8, top + j + 1, 1, 1, '#1a1416'); }
    thickLine(ctx, x + 8, top + len, x + 12, top + len + 6, 1, '#6a6264'); px(ctx, x + 11, top + len + 6, 2, 2, '#6a6264');
  },
  obsidian(ctx, x, base) {
    for (const [dx, hh, w] of [[0, 12, 5], [5, 20, 6], [11, 9, 5]]) {
      poly(ctx, [[x + dx, base], [x + dx + w / 2, base - hh], [x + dx + w, base]], '#14101a');
      px(ctx, x + dx + Math.floor(w / 2), base - hh + 3, 1, Math.floor(hh / 2), '#6a4aa0');
    }
  },

  rock(ctx, x, base, th) { ellipse(ctx, x + 8, base - 5, 9, 6, shade(th.ground.fill, -0.2)); ellipse(ctx, x + 7, base - 6, 7, 4, th.ground.fill); },
};
