// Mapa-múndi em pixel art gerado proceduralmente: mar, ilha de Vhalor, continente com
// biomas por região, linha férrea, névoa sobre o que ainda não foi alcançado.
import { makeCanvas, px, disc, poly, thickLine, shade } from '../gfx/pixel.js';
import { fbm, hash01, bayer } from '../gfx/noise.js';

export const MAP_W = 440, MAP_H = 200;

// Centro de cada região (também posição da estação) e raio de terra.
export const REGION_POS = {
  vhalor: { x: 62, y: 148, r: 34, island: true },
  forest: { x: 142, y: 120, r: 46 },
  drakmor: { x: 206, y: 58, r: 46 },
  forge: { x: 288, y: 132, r: 44 },
  broken: { x: 346, y: 70, r: 42 },
  throne: { x: 404, y: 34, r: 36 },
};
// Posição das áreas dentro da região (relativa ao centro).
export const AREA_POS = {
  vhalor_porto: [-10, 6], vhalor_cais: [8, -2], vhalor_gruta: [2, 14], vhalor_farol: [22, -12],
  forest_gate: [-24, 10], forest_trilha: [-6, 2], forest_toca: [-4, 16], forest_pantano: [12, -6], forest_coracao: [26, -16],
  drakmor_mine: [-22, 12], drakmor_encosta: [-6, 2], drakmor_galerias: [-2, 16], drakmor_desfiladeiro: [10, -8], drakmor_cume: [24, -18],
  forge_gate: [-24, 8], forge_fundicao: [-8, 2], forge_caldeiras: [-4, 16], forge_rio: [10, -6], forge_coracao: [24, -14],
};

const BIOME = {
  vhalor: { ramp: ['#2e3a34', '#3e4e44', '#4e6252', '#62785e'], edge: '#7a8a6a' },
  forest: { ramp: ['#16261a', '#1e3422', '#2a462a', '#385a32'], edge: '#4a6a3a' },
  drakmor: { ramp: ['#3a4250', '#566070', '#8a96a8', '#d8e0ea'], edge: '#a8b4c4' },
  forge: { ramp: ['#1e0e0c', '#341814', '#4a2218', '#6a2e1a'], edge: '#8a3a1a' },
  broken: { ramp: ['#241c30', '#342844', '#4a3a5e', '#625078'], edge: '#7a64a0' },
  throne: { ramp: ['#2a2010', '#40321a', '#5a4824', '#7a6430'], edge: '#c8a040' },
};

const ORDER = ['vhalor', 'forest', 'drakmor', 'forge', 'broken', 'throne'];

// Campo de terra: 0 = mar. Retorna [valor, região mais próxima].
function landAt(x, y) {
  let best = -9, reg = 'forest';
  let cont = -9;
  for (const id of ORDER) {
    const P = REGION_POS[id];
    const d = Math.hypot((x - P.x) / P.r, (y - P.y) / (P.r * 0.85));
    const v = 1 - d;
    if (v > best) { best = v; reg = id; }
    if (!P.island) cont = Math.max(cont, v);
  }
  const n = fbm(x, y, { seed: 77, scale: 26, oct: 4 }) - 0.5;
  const isl = 1 - Math.hypot((x - REGION_POS.vhalor.x) / REGION_POS.vhalor.r, (y - REGION_POS.vhalor.y) / (REGION_POS.vhalor.r * 0.75));
  // continente: une as regiões e encosta nas bordas norte/leste
  const edge = Math.max(0, (x - 120) / 320) * 0.5 + Math.max(0, (60 - y) / 60) * 0.25 * (x > 150 ? 1 : 0);
  const contV = Math.max(cont + 0.25, edge - 0.15) + n * 0.55;
  const islV = isl + n * 0.5;
  return [Math.max(contV, islV), reg];
}

let BASE = null;
function buildBase() {
  const [c, ctx] = makeCanvas(MAP_W, MAP_H, { read: true });
  const img = ctx.createImageData(MAP_W, MAP_H), d = img.data;
  const land = new Float32Array(MAP_W * MAP_H), regs = new Array(MAP_W * MAP_H);
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) { const [v, r] = landAt(x, y); land[y * MAP_W + x] = v; regs[y * MAP_W + x] = r; }
  const isLand = (x, y) => x >= 0 && y >= 0 && x < MAP_W && y < MAP_H && land[y * MAP_W + x] > 0.18;
  const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  const sea = ['#06141a', '#0a1e26', '#0e2830', '#14343c'].map(hex);
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    const i = y * MAP_W + x, k = i * 4;
    let col;
    if (isLand(x, y)) {
      const reg = regs[i], B = BIOME[reg];
      const shore = !isLand(x - 1, y) || !isLand(x + 1, y) || !isLand(x, y - 1) || !isLand(x, y + 1);
      if (shore) col = hex('#0a0a0c');
      else {
        let t = fbm(x, y, { seed: 9 + ORDER.indexOf(reg), scale: 9, oct: 3 });
        if (reg === 'drakmor') t = t * 0.6 + Math.max(0, (70 - y) / 70) * 0.5; // neve no alto
        t = Math.min(0.999, Math.max(0, t + (bayer(x, y) - 0.5) * 0.18));
        col = hex(B.ramp[Math.floor(t * B.ramp.length)]);
        // luz do noroeste nas encostas
        if (!isLand(x - 1, y - 1)) col = col.map((v) => Math.min(255, v + 26));
      }
    } else {
      // mar: profundidade pela distância da costa + ondas pontilhadas
      let near = 0;
      for (let r = 1; r <= 4 && !near; r++) if (isLand(x - r, y) || isLand(x + r, y) || isLand(x, y - r) || isLand(x, y + r)) near = r;
      let t = near ? 0.75 - near * 0.12 : 0.15 + fbm(x, y, { seed: 3, scale: 30, oct: 2 }) * 0.2;
      col = sea[Math.min(3, Math.max(0, Math.floor((t + (bayer(x, y) - 0.5) * 0.15) * 4)))];
      if (near === 2 && bayer(x, y) > 0.6) col = hex('#3a6a6a');
      if (!near && hash01(x >> 2, y, 5) > 0.985 && x % 4 < 2) col = hex('#2a4a50');
    }
    d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  decorate(ctx, isLand);
  BASE = { canvas: c, regs, isLand };
  return BASE;
}

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function decorate(ctx, isLand) {
  const R = REGION_POS;
  // Vhalor: casinhas e farol
  for (const [dx, dy] of [[-14, 4], [-9, 2], [-6, 7], [-12, 9]]) { const x = R.vhalor.x + dx, y = R.vhalor.y + dy; px(ctx, x, y, 3, 2, '#c8b89a'); px(ctx, x, y - 1, 3, 1, '#7a3a2a'); px(ctx, x + 1, y, 1, 1, '#ffc860'); }
  { const x = R.vhalor.x + 22, y = R.vhalor.y - 14; px(ctx, x, y - 6, 2, 7, '#d8d0c0'); px(ctx, x, y - 3, 2, 1, '#a83a2a'); px(ctx, x - 1, y - 7, 4, 1, '#3a3030'); px(ctx, x, y - 8, 2, 1, '#ffd060'); }
  // Floresta: pinheiros
  let r = rng(11);
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * R.forest.r * 0.8;
    const x = Math.round(R.forest.x + Math.cos(a) * rr), y = Math.round(R.forest.y + Math.sin(a) * rr * 0.8);
    if (!isLand(x, y + 2) || !isLand(x - 2, y) || !isLand(x + 2, y)) continue;
    poly(ctx, [[x, y - 4], [x + 2.5, y + 1], [x - 2.5, y + 1]], r() > 0.5 ? '#2a5a2a' : '#1e4420');
    px(ctx, x, y - 3, 1, 1, '#4a8a3a'); px(ctx, x, y + 1, 1, 1, '#3a2418');
  }
  // Drakmor: picos nevados
  r = rng(23);
  for (let i = 0; i < 16; i++) {
    const x = Math.round(R.drakmor.x - 34 + r() * 68), y = Math.round(R.drakmor.y - 16 + r() * 32), h = 5 + r() * 7;
    if (!isLand(x, y + 1)) continue;
    poly(ctx, [[x, y - h], [x + h * 0.8, y + 1], [x - h * 0.8, y + 1]], '#4a5262');
    poly(ctx, [[x, y - h], [x + h * 0.8, y + 1], [x, y + 1]], '#363c48');
    poly(ctx, [[x, y - h], [x + h * 0.3, y - h * 0.6], [x - h * 0.3, y - h * 0.6]], '#eef2f8');
  }
  // Forja: vulcão com lava
  { const x = R.forge.x, y = R.forge.y; poly(ctx, [[x - 6, y - 12], [x + 6, y - 12], [x + 18, y + 4], [x - 18, y + 4]], '#2a1410'); poly(ctx, [[x - 6, y - 12], [x, y - 12], [x - 6, y + 4], [x - 18, y + 4]], '#3a1c14');
    px(ctx, x - 4, y - 13, 8, 2, '#ff6a20'); px(ctx, x - 2, y - 14, 4, 1, '#ffd060');
    thickLine(ctx, x, y - 11, x + 6, y + 2, 1, '#e04a14'); thickLine(ctx, x - 2, y - 11, x - 9, y + 1, 1, '#c83a10'); }
  r = rng(31);
  for (let i = 0; i < 20; i++) { const x = Math.round(R.forge.x - 30 + r() * 60), y = Math.round(R.forge.y - 10 + r() * 34); if (isLand(x, y) && isLand(x + 3, y)) px(ctx, x, y, 3, 1, r() > 0.5 ? '#c83a10' : '#ff7a20'); }
  // Reino Partido: colunas quebradas
  r = rng(41);
  for (let i = 0; i < 14; i++) { const x = Math.round(R.broken.x - 28 + r() * 56), y = Math.round(R.broken.y - 16 + r() * 34), h = 3 + Math.floor(r() * 6); if (!isLand(x, y + 1)) continue; px(ctx, x, y - h, 2, h, '#9a88b8'); px(ctx, x + 1, y - h, 1, h, '#6a5a88'); px(ctx, x - 1, y, 4, 1, '#4a3a5e'); }
  // Trono: torre dourada
  { const x = R.throne.x, y = R.throne.y + 4; poly(ctx, [[x, y - 22], [x + 5, y], [x - 5, y]], '#c8a040'); poly(ctx, [[x, y - 22], [x + 5, y], [x, y]], '#8a6a24'); px(ctx, x - 1, y - 24, 2, 2, '#fff0a0'); px(ctx, x - 8, y, 16, 2, '#5a4824'); }
}

// Linha férrea: trilho escuro com dormentes; ponte sobre o mar até a ilha.
function drawRail(ctx, isLand, upTo) {
  const pts = ORDER.map((id) => [REGION_POS[id].x, REGION_POS[id].y]);
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const reached = i < upTo;
    const n = Math.ceil(Math.hypot(bx - ax, by - ay));
    for (let s = 0; s <= n; s++) {
      const t = s / n;
      // leve curva
      const x = Math.round(ax + (bx - ax) * t + Math.sin(t * Math.PI) * (i % 2 ? 6 : -6));
      const y = Math.round(ay + (by - ay) * t);
      const water = !isLand(x, y);
      if (water) { px(ctx, x - 1, y + 1, 3, 1, '#3a2a1a'); if (s % 3 === 0) px(ctx, x, y + 2, 1, 2, '#2a1e14'); }
      if (s % 3 === 0) px(ctx, x - 1, y, 3, 1, '#2a1e14');
      px(ctx, x, y, 1, 1, reached ? '#c8a060' : '#6a5a48');
    }
  }
}

// Gera o mapa para o estado atual. state[id] = 'here' | 'done' | 'open' | 'locked' | 'wip'
export function renderWorldMap(state) {
  const base = BASE || buildBase();
  const [c, ctx] = makeCanvas(MAP_W, MAP_H, { read: true });
  ctx.drawImage(base.canvas, 0, 0);
  let upTo = 0;
  ORDER.forEach((id, i) => { if (state[id] !== 'locked' && state[id] !== 'wip') upTo = i; });
  drawRail(ctx, base.isLand, upTo);
  // névoa sobre regiões não alcançadas
  const img = ctx.getImageData(0, 0, MAP_W, MAP_H), d = img.data;
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    const i = y * MAP_W + x, reg = base.regs[i], st = state[reg];
    if (st !== 'locked' && st !== 'wip') continue;
    // só cobre a terra e o mar próximo da região
    const P = REGION_POS[reg];
    const dd = Math.hypot((x - P.x) / (P.r * 1.3), (y - P.y) / (P.r * 1.1));
    if (dd > 1.15) continue;
    const cloud = fbm(x, y, { seed: 101, scale: 14, oct: 3 });
    const a = Math.min(0.88, 0.55 + cloud * 0.4) * Math.min(1, (1.15 - dd) * 4);
    const k = i * 4, f = 1 - a;
    const g = (bayer(x, y) > 0.5 ? 18 : 12) * cloud;
    d[k] = d[k] * f + (14 + g) * a; d[k + 1] = d[k + 1] * f + (12 + g) * a; d[k + 2] = d[k + 2] * f + (18 + g) * a;
  }
  ctx.putImageData(img, 0, 0);
  // moldura
  ctx.strokeStyle = '#5a4430'; ctx.lineWidth = 1; ctx.strokeRect(0.5, 0.5, MAP_W - 1, MAP_H - 1);
  ctx.strokeStyle = '#1a1208'; ctx.strokeRect(1.5, 1.5, MAP_W - 3, MAP_H - 3);
  // rosa dos ventos
  { const x = MAP_W - 22, y = MAP_H - 22; poly(ctx, [[x, y - 9], [x + 2, y], [x, y + 9], [x - 2, y]], '#c8a060'); poly(ctx, [[x - 9, y], [x, y - 2], [x + 9, y], [x, y + 2]], '#8a6a40'); disc(ctx, x, y, 1.5, '#ffe0a0'); px(ctx, x - 1, y - 14, 3, 3, '#c8a060'); }
  return c;
}

export const shadeHex = shade;
