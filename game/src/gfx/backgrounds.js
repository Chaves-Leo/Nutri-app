// Fundos em paralaxe gerados proceduralmente, com nuvens em massa, montanhas sombreadas,
// cidades em enxaimel, florestas, cristais e névoa entre camadas. Tudo periódico em BG_W px
// (sem emendas) e gerado uma vez por região (cache em World).
import { VIEW_W, VIEW_H } from '../config.js';
import { makeCanvas, px, shade, mix, poly, ellipse, disc, thickLine } from './pixel.js';
import { mulberry32, hashStr } from '../core/math.js';
import { fbm, rampPick, bayer, hash01 } from './noise.js';
import { Raster } from './raster.js';

export const BG_W = 960;
const BG_H = VIEW_H + 40;

// ---------------------------------------------------------------- paletas por região
const PAL = {
  vhalor: {
    sky: ['#05080f', '#08101c', '#0c1828', '#122236', '#1a3044', '#24404f', '#2f5058'],
    cloud: ['#0c1420', '#121e2e', '#1a2a3e', '#26394e', '#3a5468', '#5a7a8a'],
    moon: '#e4ece4', moonGlow: 'rgba(170,210,210,0.10)',
    far: ['#0a131d', '#0f1b28', '#152535', '#1d3141', '#2a4452'],
    mid: ['#0a1018', '#0e1620', '#131d2a', '#1a2634'],
    near: ['#05080c', '#080c12', '#0c121a'],
    wall: ['#2a2e36', '#363b44', '#454b54'], timber: '#140f0e', roof: ['#1a1a26', '#242434', '#30304a', '#3e4060'],
    win: ['#ff9a3a', '#ffc870', '#fff0c0'], fog: [150, 180, 190], stars: 60,
  },
  forest: {
    sky: ['#040a08', '#06100c', '#0a1812', '#0f2219', '#152e21', '#1d3c2a', '#284c34'],
    cloud: ['#08120e', '#0c1a14', '#12241b', '#1a3224', '#284634', '#3c5e44'],
    moon: '#d8f0c8', moonGlow: 'rgba(170,230,150,0.08)',
    far: ['#08140f', '#0c1c15', '#11261b', '#173222', '#1f402c'],
    mid: ['#071009', '#0a170e', '#0e1f13', '#132a19', '#1a3822'],
    near: ['#030805', '#050c08', '#08120c'],
    leaf: ['#0c1e14', '#12301c', '#1a4226', '#265a30', '#3a7a3a', '#5a9a44'], bark: ['#140e0a', '#21170f', '#2e2216'],
    stone: ['#1a2220', '#26302c', '#34403a', '#46544c'], fog: [110, 170, 130], stars: 20,
  },
  drakmor: {
    sky: ['#0a1020', '#101a30', '#182640', '#223450', '#2e4462', '#3e5a78', '#56748e'],
    cloud: ['#1a2638', '#24324a', '#32445e', '#48607a', '#6a8aa4', '#a4c0d4'],
    moon: '#f0f6ff', moonGlow: 'rgba(200,220,255,0.10)',
    far: ['#1c283c', '#26354c', '#32445e', '#425872', '#5a7690'], snow: ['#8aa4bc', '#b4c8da', '#dce8f2'],
    mid: ['#141e2e', '#1a283a', '#223448', '#2c4258'],
    near: ['#0a1018', '#0e1520', '#121c28'], fog: [170, 195, 220], stars: 40,
  },
  forge: {
    sky: ['#0c0302', '#160604', '#220a06', '#320f08', '#48160a', '#64200c', '#8a2e10'],
    cloud: ['#140605', '#200a08', '#30100c', '#4a1a10', '#7a2e14', '#c05420'],
    far: ['#120605', '#1a0907', '#240d09', '#30120b', '#40180d'],
    mid: ['#0c0403', '#120605', '#190907', '#220c08'],
    near: ['#050202', '#080303', '#0c0504'], lava: ['#6a1404', '#b02a06', '#f05a10', '#ffa030', '#ffe080'], fog: [200, 80, 40], stars: 0,
  },
  broken: {
    sky: ['#06030e', '#0b0618', '#120a24', '#1a1032', '#241842', '#302254', '#3e2e66'],
    cloud: ['#0e0818', '#160e26', '#201636', '#2e224a', '#46366a', '#6a5690'],
    moon: '#efe0ff', moonGlow: 'rgba(200,160,255,0.10)',
    far: ['#0e081a', '#140c24', '#1c1230', '#26183e', '#32224e'],
    mid: ['#0a0614', '#0e0a1c', '#140e26', '#1a1430'],
    near: ['#050309', '#08050e', '#0c0814'], crystal: ['#2a1a6a', '#4030a0', '#6a50e0', '#a080ff', '#e0c8ff'],
    crystal2: ['#123060', '#1a4a90', '#2a70d0', '#5aa8ff', '#c8e8ff'], fog: [140, 110, 200], stars: 50,
  },
  throne: {
    sky: ['#080608', '#100c10', '#1a1418', '#261c22', '#34262c', '#463238', '#5a4044'],
    cloud: ['#140f12', '#1e171b', '#2a2026', '#3c2e34', '#5c4448', '#8a6668'],
    moon: '#f8e8d0', moonGlow: 'rgba(255,200,170,0.08)',
    far: ['#0e0b0e', '#151116', '#1d171e', '#261e28', '#322834'],
    mid: ['#09070a', '#0d0a0e', '#120e14', '#18131a'],
    near: ['#040304', '#070507', '#0a080a'], fog: [170, 120, 120], stars: 30,
  },
};

// ---------------------------------------------------------------- utilidades
const wrapX = (x) => ((x % BG_W) + BG_W) % BG_W;
function heightFn(seed, base, amp, scale, oct = 5) {
  return (x) => base - (fbm(wrapX(x), 0.5, { seed, scale, oct, period: BG_W }) - 0.5) * 2 * amp;
}
function rgba([r, g, b], a) { return `rgba(${r},${g},${b},${a})`; }

function fogBand(ctx, y0, y1, fog, a0, a1) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, rgba(fog, a0)); g.addColorStop(1, rgba(fog, a1));
  ctx.fillStyle = g; ctx.fillRect(0, y0, BG_W, y1 - y0);
}

// ---------------------------------------------------------------- céu + nuvens
function makeSky(P, seed, opt = {}) {
  const R = new Raster(VIEW_W, VIEW_H);
  const r = mulberry32(seed);
  for (let y = 0; y < VIEW_H; y++) for (let x = 0; x < VIEW_W; x++) R.set(x, y, rampPick(P.sky, Math.pow(y / VIEW_H, 0.9), x, y, 1.2));
  for (let i = 0; i < (P.stars || 0); i++) {
    const x = Math.floor(r() * VIEW_W), y = Math.floor(r() * VIEW_H * 0.45);
    R.set(x, y, r() < 0.2 ? '#e8f0ff' : '#8a9ab0');
  }
  const c = R.commit();
  const ctx = c.getContext('2d');
  if (P.moon && opt.moon !== false) {
    const mx = opt.moonX ?? 360, my = opt.moonY ?? 50;
    const g = ctx.createRadialGradient(mx, my, 8, mx, my, 90);
    g.addColorStop(0, P.moonGlow.replace(/[\d.]+\)$/, '0.35)')); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(mx - 90, my - 90, 180, 180);
    ellipse(ctx, mx, my, 15, 15, shade(P.moon, -0.25));
    ellipse(ctx, mx, my, 14, 14, P.moon);
    // crateras
    for (const [dx, dy, rr] of [[-5, -3, 3], [4, 4, 2], [5, -6, 2], [-2, 6, 2]]) ellipse(ctx, mx + dx, my + dy, rr, rr, shade(P.moon, -0.12));
    ellipse(ctx, mx + 4, my - 2, 12, 13, 'rgba(255,255,255,0.0)');
  }
  if (P.lava) { // brilho de lava no horizonte
    const g = ctx.createLinearGradient(0, VIEW_H * 0.45, 0, VIEW_H);
    g.addColorStop(0, 'rgba(255,90,20,0)'); g.addColorStop(1, 'rgba(255,110,30,0.35)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  return c;
}

// Nuvens em massa com borda iluminada (luz vinda de cima/direita). Camada com deriva lenta.
function makeClouds(P, seed, { y0 = 10, y1 = 150, cover = 0.5, scale = 110, lightDir = [1, -1] } = {}) {
  const R = new Raster(BG_W, VIEW_H);
  const dens = (x, y) => {
    const band = Math.sin(Math.max(0, Math.min(1, (y - y0) / (y1 - y0))) * Math.PI);
    return fbm(wrapX(x), y * 1.8, { seed, scale, oct: 5, period: BG_W }) * band;
  };
  const th = 1 - cover;
  for (let y = y0; y < y1; y++) {
    for (let x = 0; x < BG_W; x++) {
      const d = dens(x, y);
      if (d < th * 0.62) continue;
      const lit = d - dens(x + lightDir[0] * 3, y + lightDir[1] * 3);
      const depth = (d - th * 0.62) / 0.25;
      const t = Math.max(0, Math.min(1, 0.25 + lit * 6 + (1 - Math.min(1, depth)) * 0.25 - (y - y0) / (y1 - y0) * 0.25));
      R.set(x, y, rampPick(P.cloud, t, x, y, 1));
    }
  }
  return R.commit();
}

// ---------------------------------------------------------------- montanhas / penhascos
function makeRidge(P, seed, { base, amp, scale = 220, ramp, snow = null, rim = null, rough = 1 }) {
  const R = new Raster(BG_W, BG_H);
  const H = heightFn(seed, base, amp, scale, 6);
  const tops = new Float32Array(BG_W);
  for (let x = 0; x < BG_W; x++) tops[x] = H(x);
  for (let x = 0; x < BG_W; x++) {
    const top = Math.round(tops[x]);
    // inclinação suavizada (evita listras verticais) limitada a [-1, 1]
    const slope = Math.max(-1, Math.min(1, (tops[(x + 6) % BG_W] - tops[(x - 6 + BG_W) % BG_W]) / 8));
    for (let y = Math.max(0, top); y < BG_H; y++) {
      const depth = (y - top) / 70;
      // textura anisotrópica: fendas diagonais seguindo a encosta
      const tex = fbm(x + (y - top) * slope * 0.8, y * 1.4, { seed: seed + 7, scale: 22 * rough, oct: 4 }) - 0.5;
      const strata = Math.sin((y + x * slope * 0.5) / 5 + tex * 6) * 0.06;
      let t = 0.5 - slope * 0.32 + tex * 0.75 + strata - depth * 0.5;
      let col = rampPick(ramp, t, x, y, 1);
      if (snow && y - top < 10 + tex * 20 && top < base - amp * 0.15) col = rampPick(snow, 0.6 - slope * 0.2 + tex - (y - top) / 14, x, y, 1);
      R.set(x, y, col);
    }
    if (rim && top >= 0) R.set(x, top, slope < 0 ? rim : ramp[ramp.length - 2]);
  }
  return R.commit();
}

// ---------------------------------------------------------------- cidade em enxaimel
function drawHouse(ctx, x, base, w, h, P, r, detail) {
  const [wD, wM, wL] = P.wall, roof = P.roof, tim = P.timber;
  // fundação de pedra
  px(ctx, x, base - 6, w, 6, shade(wD, -0.25));
  for (let k = 0; k < w; k += 5) px(ctx, x + k + ((base >> 2) & 1) * 2, base - 6, 1, 6, shade(wD, -0.45));
  // parede
  px(ctx, x, base - h, w, h - 6, wM);
  px(ctx, x, base - h, 2, h - 6, wD);
  px(ctx, x + w - 2, base - h, 2, h - 6, shade(wD, -0.2));
  if (detail) {
    // vigas (enxaimel)
    const bays = Math.max(2, Math.round(w / 12));
    for (let k = 0; k <= bays; k++) px(ctx, x + Math.round((k * (w - 2)) / bays), base - h, 2, h - 6, tim);
    px(ctx, x, base - h, w, 2, tim);
    px(ctx, x, base - Math.round(h / 2) - 3, w, 2, tim);
    for (let k = 0; k < bays; k++) {
      if (r() < 0.5) {
        const bx = x + Math.round((k * (w - 2)) / bays) + 2, bw = Math.round((w - 2) / bays) - 2;
        thickLine(ctx, bx, base - h + 2, bx + bw, base - Math.round(h / 2) - 3, 1, tim);
      }
    }
    // reboco com manchas
    for (let k = 0; k < w * h * 0.04; k++) px(ctx, x + 2 + r() * (w - 4), base - h + 2 + r() * (h - 8), 1, 1, r() < 0.5 ? wL : wD);
  }
  // telhado com telhas
  const rh = Math.round(w * 0.55);
  const peakX = x + w / 2;
  for (let yy = 0; yy < rh; yy++) {
    const half = (w / 2 + 4) * (yy / rh);
    const y = base - h - rh + yy;
    const row = Math.floor(yy / 3);
    const col = yy % 3 === 2 ? roof[0] : row % 2 ? roof[1] : roof[2];
    px(ctx, Math.round(peakX - half), y, Math.round(half * 2), 1, col);
    if (detail && yy % 3 !== 2) for (let s = Math.round(peakX - half) + (row % 2) * 2; s < peakX + half; s += 4) px(ctx, s, y, 1, 1, roof[0]);
    px(ctx, Math.round(peakX - half), y, 1, 1, roof[3]); // beiral iluminado pela lua
  }
  px(ctx, x - 4, base - h, w + 8, 1, shade(roof[0], -0.3));
  // chaminé
  if (r() < 0.7) {
    const cx = Math.round(x + w * (0.6 + r() * 0.2)), ch = 10 + r() * 8;
    px(ctx, cx, base - h - rh * 0.6 - ch, 5, ch + rh * 0.3, shade(wD, -0.2));
    px(ctx, cx - 1, base - h - rh * 0.6 - ch, 7, 2, shade(wD, -0.35));
  }
  // janelas
  const rows = Math.max(1, Math.floor((h - 10) / 14));
  const cols = Math.max(1, Math.floor(w / 13));
  const wins = [];
  for (let ry = 0; ry < rows; ry++) for (let cx = 0; cx < cols; cx++) {
    if (r() < 0.25) continue;
    const wx = Math.round(x + 4 + cx * ((w - 8) / cols) + ((w - 8) / cols - 6) / 2), wy = base - h + 5 + ry * 14;
    const lit = r() < 0.75;
    px(ctx, wx - 1, wy - 1, 7, 9, tim);
    if (lit) {
      px(ctx, wx, wy, 5, 7, P.win[0]); px(ctx, wx + 1, wy + 1, 3, 4, P.win[1]); px(ctx, wx + 2, wy + 2, 1, 2, P.win[2]);
      px(ctx, wx + 2, wy, 1, 7, tim); px(ctx, wx, wy + 3, 5, 1, tim);
      wins.push([wx + 2, wy + 3]);
    } else px(ctx, wx, wy, 5, 7, shade(wD, -0.4));
    px(ctx, wx - 1, wy + 7, 7, 1, shade(wL, -0.1));
  }
  return wins;
}

function drawSmoke(ctx, x, y, r, len = 40, alpha = 0.18) {
  for (let i = 0; i < len; i += 2) {
    const t = i / len;
    const rr = 2 + t * 7;
    ctx.fillStyle = `rgba(150,165,175,${alpha * (1 - t)})`;
    const ox = Math.sin(t * 5 + r() * 2) * 4 + t * 14;
    ctx.beginPath(); ctx.arc(Math.round(x + ox), Math.round(y - i), rr, 0, Math.PI * 2); ctx.fill();
  }
}

function makeTown(P, seed, { base, scale = 1, detail = true, fogA = 0, density = 1 }) {
  const [c, ctx] = makeCanvas(BG_W, BG_H);
  const r = mulberry32(seed);
  const H = heightFn(seed + 3, base, 10 * scale, 300, 3);
  // colina
  for (let x = 0; x < BG_W; x++) px(ctx, x, Math.round(H(x)), 1, BG_H, P.mid[1]);
  const glows = [];
  let x = 0;
  const lots = [];
  while (x < BG_W - 20) {
    const w = Math.round((22 + r() * 26) * scale), h = Math.round((22 + r() * 26) * scale);
    lots.push([x, w, h]);
    x += w + Math.round((r() * 10 - 2) * scale / density);
  }
  // torre ocasional
  const towerAt = lots.length > 4 ? Math.floor(r() * lots.length) : -1;
  lots.forEach(([lx, w, h], i) => {
    const b = Math.round(H(lx + w / 2)) + 4;
    let hh = h;
    if (i === towerAt) { hh = Math.round(h * 1.9); w = Math.max(w, 26 * scale); }
    const wins = drawHouse(ctx, lx, b, w, hh, P, r, detail);
    for (const [wx, wy] of wins) glows.push([wx, wy]);
    if (r() < 0.5 && detail) drawSmoke(ctx, lx + w * 0.7, b - hh - w * 0.55 * 0.6 - 16, r, 34, 0.12);
  });
  // brilho das janelas (aditivo e suave)
  ctx.globalCompositeOperation = 'lighter';
  for (const [wx, wy] of glows) {
    const g = ctx.createRadialGradient(wx, wy, 0, wx, wy, 12 * scale);
    g.addColorStop(0, 'rgba(255,150,60,0.22)'); g.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = g; ctx.fillRect(wx - 14 * scale, wy - 14 * scale, 28 * scale, 28 * scale);
  }
  ctx.globalCompositeOperation = 'source-over';
  if (fogA) { ctx.globalCompositeOperation = 'source-atop'; fogBand(ctx, 0, BG_H, P.fog, fogA, fogA * 0.6); ctx.globalCompositeOperation = 'source-over'; }
  return c;
}

// ---------------------------------------------------------------- cais (mastros, barcos)
function makeHarbor(P, seed, base) {
  const [c, ctx] = makeCanvas(BG_W, BG_H);
  const r = mulberry32(seed);
  const [n0, n1, n2] = P.near;
  px(ctx, 0, base, BG_W, BG_H - base, n0);
  for (let x = 0; x < BG_W; x += 18 + Math.floor(r() * 30)) {
    px(ctx, x, base - 20 - r() * 10, 4, 40, n1); px(ctx, x - 1, base - 24, 6, 3, n2);
  }
  for (let k = 0; k < 3; k++) {
    const bx = Math.floor(k * (BG_W / 3) + r() * 120);
    // casco
    poly(ctx, [[bx, base - 14], [bx + 90, base - 14], [bx + 78, base + 2], [bx + 10, base + 2]], n1);
    px(ctx, bx, base - 15, 90, 1, '#26313a');
    // mastros e cordas
    for (const mx of [bx + 30, bx + 58]) {
      px(ctx, mx, base - 110 - r() * 20, 3, 100, n1);
      px(ctx, mx - 18, base - 90, 38, 2, n1);
      ctx.strokeStyle = 'rgba(40,55,65,0.7)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(mx + 1, base - 112); ctx.lineTo(bx + 2, base - 14); ctx.moveTo(mx + 1, base - 112); ctx.lineTo(bx + 88, base - 14); ctx.stroke();
      // vela rasgada
      if (r() < 0.6) poly(ctx, [[mx - 16, base - 88], [mx + 18, base - 88], [mx + 12, base - 50], [mx, base - 58], [mx - 10, base - 48]], 'rgba(70,85,90,0.55)');
    }
    px(ctx, bx + 20, base - 22, 3, 4, '#ffb050');
  }
  // reflexo d'água
  for (let y = base + 4; y < BG_H; y += 3) for (let x = 0; x < BG_W; x += 7) if (hash01(x, y, seed) < 0.18) px(ctx, x, y, 3 + hash01(x, y, 2) * 6, 1, 'rgba(90,140,150,0.25)');
  return c;
}

// ---------------------------------------------------------------- floresta
function makeTrees(P, seed, { base, size = 1, count = 12, layer = 0 }) {
  const [c, ctx] = makeCanvas(BG_W, BG_H);
  const R = new Raster(BG_W, BG_H);
  const r = mulberry32(seed);
  const leaf = P.leaf.map((x) => shade(x, -0.18 * (2 - layer)));
  const bark = P.bark.map((x) => shade(x, -0.1 * (2 - layer)));
  // chão
  const H = heightFn(seed + 1, base, 8, 200, 3);
  for (let x = 0; x < BG_W; x++) for (let y = Math.round(H(x)); y < BG_H; y++) R.set(x, y, rampPick(leaf.slice(0, 3), 0.6 - (y - H(x)) / 40, x, y));
  for (let i = 0; i < count; i++) {
    const tx = Math.floor((i + r() * 0.7) * (BG_W / count));
    const gy = Math.round(H(tx));
    const th = (70 + r() * 70) * size, tw = Math.round((5 + r() * 5) * size);
    // tronco com sombreamento lateral
    for (let y = gy - th; y < gy + 2; y++) for (let k = 0; k < tw; k++) {
      const bend = Math.round(Math.sin((gy - y) / 40 + i) * 3 * size);
      R.set(tx + k + bend, y, bark[k < tw * 0.3 ? 2 : k > tw * 0.75 ? 0 : 1]);
    }
    // copa: aglomerado de bolhas de folhas, sombreado por ruído
    const cr = (26 + r() * 22) * size;
    const cx = tx + tw / 2, cy = gy - th;
    for (let b = 0; b < 7; b++) {
      const bx = cx + (r() - 0.5) * cr * 1.6, by = cy + (r() - 0.6) * cr * 0.9, br = cr * (0.45 + r() * 0.35);
      for (let y = Math.floor(by - br); y < by + br; y++) for (let x = Math.floor(bx - br); x < bx + br; x++) {
        const dx = (x - bx) / br, dy = (y - by) / br;
        const n = fbm(wrapX(x), y, { seed: seed + 9, scale: 8, oct: 3, period: BG_W });
        if (dx * dx + dy * dy > 0.75 + n * 0.5) continue;
        const t = 0.55 - dy * 0.35 - dx * 0.15 + (n - 0.5) * 0.9;
        R.set(wrapX(x), y, rampPick(leaf, t, x, y));
      }
    }
  }
  ctx.drawImage(R.commit(), 0, 0);
  return c;
}

// ---------------------------------------------------------------- elementos especiais
function makeRuins(P, seed, { base, ramp, count = 7, spires = false }) {
  const [c, ctx] = makeCanvas(BG_W, BG_H);
  const r = mulberry32(seed);
  px(ctx, 0, base, BG_W, BG_H - base, ramp[0]);
  for (let i = 0; i < count; i++) {
    const x = Math.floor((i + r() * 0.6) * (BG_W / count));
    const h = 50 + r() * 90;
    if (spires) {
      const w = 22 + r() * 14;
      px(ctx, x, base - h, w, h, ramp[1]); px(ctx, x, base - h, 3, h, ramp[2]);
      poly(ctx, [[x - 3, base - h], [x + w / 2, base - h - 40 - r() * 40], [x + w + 3, base - h]], ramp[1]);
      for (let k = 0; k < 3; k++) { px(ctx, x + w / 2 - 2, base - h + 12 + k * 22, 4, 9, ramp[0]); px(ctx, x + w / 2 - 1, base - h + 13 + k * 22, 2, 3, 'rgba(255,190,120,0.5)'); }
      for (let k = 0; k < 4; k++) poly(ctx, [[x + k * (w / 3) - 2, base - h], [x + k * (w / 3), base - h - 10], [x + k * (w / 3) + 2, base - h]], ramp[1]);
    } else {
      // colunas e arco quebrado
      const w = 12 + r() * 6;
      for (let y = base - h; y < base; y += 6) { px(ctx, x, y, w, 5, ramp[1]); px(ctx, x, y, w, 1, ramp[2]); }
      px(ctx, x - 3, base - h - 5, w + 6, 5, ramp[2]);
      if (r() < 0.6) {
        const x2 = x + 40 + r() * 20;
        for (let y = base - h * 0.6; y < base; y += 6) px(ctx, x2, y, w, 5, ramp[1]);
        ctx.strokeStyle = ramp[1]; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc((x + x2 + w) / 2, base - h * 0.6, (x2 - x) / 2, Math.PI, Math.PI * 1.6); ctx.stroke();
      }
    }
  }
  return c;
}

function makeCrystals(P, seed, { base, count = 9, size = 1 }) {
  const [c, ctx] = makeCanvas(BG_W, BG_H);
  const r = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const x = Math.floor((i + r() * 0.8) * (BG_W / count));
    const ramp = r() < 0.5 ? P.crystal : P.crystal2;
    const n = 2 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) {
      const h = (30 + r() * 60) * size * (k ? 0.6 : 1), w = (8 + r() * 6) * size, ang = (r() - 0.5) * 0.6;
      const bx = x + (k - n / 2) * 8 * size, tx = bx + Math.sin(ang) * h;
      poly(ctx, [[bx - w / 2, base], [bx - w / 2 + Math.sin(ang) * h * 0.8, base - h * 0.8], [tx, base - h], [bx + w / 2 + Math.sin(ang) * h * 0.8, base - h * 0.8], [bx + w / 2, base]], ramp[1]);
      poly(ctx, [[bx, base], [tx, base - h], [bx + w / 2 + Math.sin(ang) * h * 0.8, base - h * 0.8], [bx + w / 2, base]], ramp[2]);
      thickLine(ctx, bx - w / 4, base - 4, tx - 1, base - h + 4, 1, ramp[3]);
      px(ctx, tx - 1, base - h + 2, 2, 2, ramp[4]);
    }
    const g = ctx.createRadialGradient(x, base - 30 * size, 0, x, base - 30 * size, 60 * size);
    g.addColorStop(0, 'rgba(140,110,255,0.18)'); g.addColorStop(1, 'rgba(140,110,255,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 60 * size, base - 90 * size, 120 * size, 120 * size);
  }
  return c;
}

function makeLavaField(P, seed, base) {
  const R = new Raster(BG_W, BG_H);
  for (let y = base; y < BG_H; y++) for (let x = 0; x < BG_W; x++) {
    const n = fbm(x, y * 2.5, { seed, scale: 40, oct: 4, period: BG_W });
    const crack = Math.abs(n - 0.5) < 0.035 + (y - base) / 900;
    R.set(x, y, crack ? rampPick(P.lava, 0.6 + (n - 0.5) * 3, x, y) : rampPick(P.near.concat(P.mid.slice(1, 3)), 0.3 + n * 0.5 - (y - base) / 120, x, y));
  }
  return R.commit();
}

function makeChimneys(P, seed, base) {
  const [c, ctx] = makeCanvas(BG_W, BG_H);
  const r = mulberry32(seed);
  for (let i = 0; i < 6; i++) {
    const x = Math.floor((i + r() * 0.6) * (BG_W / 6)), h = 90 + r() * 80, w = 14 + r() * 10;
    poly(ctx, [[x - 4, base], [x + 2, base - h], [x + w - 2, base - h], [x + w + 4, base]], P.mid[1]);
    px(ctx, x, base - h - 4, w, 5, P.mid[2]);
    px(ctx, x + 3, base - h, 3, h, P.mid[2]);
    const g = ctx.createRadialGradient(x + w / 2, base - h - 6, 0, x + w / 2, base - h - 6, 24);
    g.addColorStop(0, 'rgba(255,110,30,0.5)'); g.addColorStop(1, 'rgba(255,80,20,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 20, base - h - 30, w + 40, 50);
    for (let k = 0; k < 30; k += 2) { ctx.fillStyle = `rgba(40,20,18,${0.35 * (1 - k / 30)})`; ctx.beginPath(); ctx.arc(x + w / 2 + k * 0.8, base - h - 8 - k * 2, 3 + k * 0.4, 0, 7); ctx.fill(); }
  }
  return c;
}

// ---------------------------------------------------------------- cavernas e interiores
function makeCave(P, seed, ground) {
  const layers = [];
  const base = ground.fill;
  const ramp = [shade(base, -0.78), shade(base, -0.66), shade(base, -0.54), shade(base, -0.42), shade(base, -0.3), shade(base, -0.15)];
  const glow = ['#0a2a2c', '#124042', '#1c5a58', '#2a7a72', '#4aa898', '#8ae0cc'];
  // fundo: profundezas com brilho esverdeado de água subterrânea ao longe
  const R0 = new Raster(VIEW_W, VIEW_H);
  for (let y = 0; y < VIEW_H; y++) for (let x = 0; x < VIEW_W; x++) {
    const dx = (x - VIEW_W * 0.55) / VIEW_W, dy = (y - VIEW_H * 0.62) / VIEW_H;
    const d = Math.sqrt(dx * dx * 1.4 + dy * dy * 3);
    R0.set(x, y, rampPick(['#020405', '#04090b', '#071214', '#0b1c1e', '#10282a'], 0.95 - d * 1.6, x, y, 1.2));
  }
  layers.push({ canvas: R0.commit(), factor: 0, fixed: true });
  const rr = mulberry32(seed);
  for (const [f, k, amp] of [[0.12, 0, 46], [0.3, 1, 40], [0.55, 2, 32]]) {
    const R = new Raster(BG_W, BG_H);
    const top = heightFn(seed + k * 11, 34 + k * 10, amp, 110, 5);
    const bot = heightFn(seed + k * 17, BG_H - 46 + k * 8, amp * 0.8, 130, 5);
    const lr = ramp.slice(k, k + 4);
    // colunas (estalactite + estalagmite unidas)
    const cols = [];
    for (let i = 0; i < 5 - k; i++) cols.push([Math.floor((i + rr() * 0.7) * (BG_W / (5 - k))), 10 + rr() * 16 + k * 4]);
    for (let x = 0; x < BG_W; x++) {
      const t0 = top(x), b0 = bot(x);
      let colW = 0;
      for (const [cx, w] of cols) {
        const d = Math.min(Math.abs(x - cx), BG_W - Math.abs(x - cx));
        if (d < w) colW = Math.max(colW, 1 - d / w);
      }
      for (let y = 0; y < BG_H; y++) {
        const mid = (t0 + b0) / 2;
        const pinch = colW > 0 ? (1 - Math.pow(Math.min(1, Math.abs(y - mid) / ((b0 - t0) / 2)), 1.6)) * 0.7 + 0.12 : 0;
        const inCol = colW > 0 && colW > pinch;
        if (y > t0 && y < b0 && !inCol) continue;
        const edge = inCol ? (colW - pinch) * 20 : y <= t0 ? t0 - y : y - b0;
        const n = fbm(x, y * 0.7, { seed: seed + k, scale: 12, oct: 3, period: BG_W });
        // borda voltada para o brilho fica mais clara (luz de aro)
        const rim = edge < 3 ? 0.25 : 0;
        R.set(x, y, rampPick(lr, 0.75 - edge / 28 + (n - 0.5) * 0.9 + rim, x, y));
      }
      if (hash01(x >> 3, k, seed) < 0.25) {
        const L = 6 + hash01(x >> 3, k + 5, seed) * 34, off = Math.abs((x & 7) - 3.5) / 4;
        for (let y = t0; y < t0 + L * (1 - off); y++) R.set(x, Math.round(y), lr[1]);
      }
      if (hash01(x >> 3, k + 9, seed) < 0.2) {
        const L = 4 + hash01(x >> 3, k + 7, seed) * 18, off = Math.abs((x & 7) - 3.5) / 4;
        for (let y = b0; y > b0 - L * (1 - off); y--) R.set(x, Math.round(y), lr[2]);
      }
    }
    const c = R.commit();
    const ctx = c.getContext('2d');
    // cristais e musgo bioluminescentes
    for (let i = 0; i < 16 - k * 3; i++) {
      const x = rr() * BG_W, up = rr() < 0.35, y = up ? top(x) + 1 : bot(x) - 1;
      if (!up && rr() < 0.5) {
        const h = 6 + rr() * 10 + k * 4;
        for (const [dx, hh] of [[0, h], [-3, h * 0.6], [3, h * 0.7]]) {
          poly(ctx, [[x + dx - 2, y], [x + dx, y - hh], [x + dx + 2, y]], glow[2 + k]);
          px(ctx, x + dx, y - hh + 1, 1, hh * 0.6, glow[4]);
        }
      } else px(ctx, x, y, 2, 1, glow[5]);
      ctx.globalCompositeOperation = 'lighter';
      const gg = ctx.createRadialGradient(x, y, 0, x, y, 14 + k * 4);
      gg.addColorStop(0, 'rgba(70,200,180,0.22)'); gg.addColorStop(1, 'rgba(70,200,180,0)');
      ctx.fillStyle = gg; ctx.fillRect(x - 20, y - 20, 40, 40);
      ctx.globalCompositeOperation = 'source-over';
    }
    layers.push({ canvas: c, factor: f });
    if (k < 2) { const [fc, fctx] = makeCanvas(BG_W, BG_H); fogBand(fctx, BG_H * 0.3, BG_H, [50, 130, 125], 0, 0.12); layers.push({ canvas: fc, factor: f + 0.05 }); }
  }
  return layers;
}

function makeIndoor(P, seed, ground) {
  const R = new Raster(BG_W, BG_H);
  const base = ground.fill;
  const ramp = [shade(base, -0.7), shade(base, -0.58), shade(base, -0.46), shade(base, -0.36)];
  for (let y = 0; y < BG_H; y++) {
    const row = Math.floor(y / 9);
    for (let x = 0; x < BG_W; x++) {
      const bx = Math.floor((x + (row % 2) * 9) / 18);
      const mortar = y % 9 === 0 || (x + (row % 2) * 9) % 18 === 0;
      const n = fbm(x, y, { seed, scale: 10, oct: 2, period: BG_W });
      const v = hash01(bx, row, seed) * 0.4 + n * 0.4 + y / BG_H * -0.3;
      R.set(x, y, mortar ? ramp[0] : rampPick(ramp.slice(1), 0.3 + v, x, y));
    }
  }
  const c = R.commit();
  const ctx = c.getContext('2d');
  // janelas em arco com luar
  for (let i = 0; i < 4; i++) {
    const x = 60 + i * 240, y = 70;
    px(ctx, x - 2, y - 2, 24, 62, ramp[0]);
    ellipse(ctx, x + 10, y, 12, 12, ramp[0]);
    px(ctx, x, y, 20, 58, '#16263a'); ellipse(ctx, x + 10, y, 10, 10, '#1c3048');
    px(ctx, x + 9, y - 10, 2, 68, ramp[0]); px(ctx, x, y + 24, 20, 2, ramp[0]);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(120,160,200,0.07)';
    poly(ctx, [[x, y + 58], [x + 20, y + 58], [x + 70, BG_H], [x + 20, BG_H]], 'rgba(120,160,200,0.06)');
    ctx.globalCompositeOperation = 'source-over';
  }
  const [fc, fctx] = makeCanvas(BG_W, BG_H);
  fogBand(fctx, BG_H * 0.5, BG_H, [40, 50, 60], 0, 0.25);
  return [{ canvas: c, factor: 0.25 }, { canvas: fc, factor: 0.3 }];
}

// ---------------------------------------------------------------- composição por região
export function makeBackground(regionId, theme, cave, opt = {}) {
  const seed = hashStr(regionId + (cave ? 'cave' : '') + (opt.indoor ? 'in' : ''));
  const P = PAL[regionId] || PAL.vhalor;
  if (cave) return makeCave(P, seed, theme.ground);
  if (opt.indoor) return makeIndoor(P, seed, theme.ground);
  const L = [];
  const add = (canvas, factor, extra = {}) => L.push({ canvas, factor, ...extra });
  const fogLayer = (y0, a0, a1, factor) => { const [c, ctx] = makeCanvas(BG_W, BG_H); fogBand(ctx, y0, BG_H, P.fog, a0, a1); add(c, factor); };
  add(makeSky(P, seed, { moonX: regionId === 'forge' ? -999 : 350, moonY: 34 }), 0, { fixed: true });
  switch (regionId) {
    case 'vhalor':
      add(makeClouds(P, seed + 1, { y0: 40, y1: 130, cover: 0.5, scale: 130 }), 0.04, { drift: 3 });
      add(makeRidge(P, seed + 2, { base: 128, amp: 40, ramp: P.far, rim: '#3a5866' }), 0.1);
      fogLayer(110, 0.0, 0.16, 0.12);
      add(makeTown(P, seed + 3, { base: 186, scale: 0.75, detail: false, fogA: 0.18, density: 1.3 }), 0.2);
      fogLayer(160, 0.0, 0.12, 0.22);
      add(makeTown(P, seed + 4, { base: 214, scale: 1.05, detail: true }), 0.36);
      add(makeHarbor(P, seed + 5, 246), 0.55);
      break;
    case 'forest':
      add(makeClouds(P, seed + 1, { y0: 0, y1: 90, cover: 0.4 }), 0.03, { drift: 2 });
      add(makeTrees(P, seed + 2, { base: 170, size: 0.7, count: 16, layer: 0 }), 0.12);
      fogLayer(100, 0.0, 0.2, 0.15);
      add(makeRuins(P, seed + 6, { base: 210, ramp: P.stone, count: 4 }), 0.22);
      add(makeTrees(P, seed + 3, { base: 200, size: 0.95, count: 11, layer: 1 }), 0.3);
      fogLayer(150, 0.0, 0.15, 0.35);
      add(makeTrees(P, seed + 4, { base: 245, size: 1.3, count: 7, layer: 2 }), 0.55);
      break;
    case 'drakmor':
      add(makeClouds(P, seed + 1, { y0: 10, y1: 120, cover: 0.5 }), 0.04, { drift: 4 });
      add(makeRidge(P, seed + 2, { base: 110, amp: 70, scale: 180, ramp: P.far, snow: P.snow }), 0.08);
      fogLayer(90, 0.0, 0.25, 0.1);
      add(makeRidge(P, seed + 3, { base: 170, amp: 50, scale: 160, ramp: P.far.map((c) => shade(c, -0.2)), snow: P.snow.map((c) => shade(c, -0.15)) }), 0.2);
      fogLayer(150, 0.0, 0.2, 0.25);
      add(makeRidge(P, seed + 4, { base: 225, amp: 22, scale: 120, ramp: P.mid, rough: 0.6 }), 0.45);
      break;
    case 'forge':
      add(makeClouds(P, seed + 1, { y0: 0, y1: 150, cover: 0.7, lightDir: [0, 1] }), 0.04, { drift: 6 });
      add(makeRidge(P, seed + 2, { base: 150, amp: 40, ramp: P.far, rim: '#7a2a10' }), 0.1);
      add(makeChimneys(P, seed + 3, 220), 0.22);
      add(makeLavaField(P, seed + 4, 232), 0.4);
      break;
    case 'broken':
      add(makeClouds(P, seed + 1, { y0: 0, y1: 130, cover: 0.5 }), 0.04, { drift: 2 });
      add(makeRidge(P, seed + 2, { base: 150, amp: 40, ramp: P.far }), 0.1);
      add(makeRuins(P, seed + 3, { base: 200, ramp: P.mid, count: 6 }), 0.2);
      fogLayer(140, 0.0, 0.2, 0.25);
      add(makeCrystals(P, seed + 4, { base: 250, count: 7, size: 1.2 }), 0.45);
      break;
    case 'throne':
      add(makeClouds(P, seed + 1, { y0: 0, y1: 200, cover: 0.65, scale: 140 }), 0.04, { drift: 5 });
      add(makeRuins(P, seed + 2, { base: 200, ramp: P.far, count: 5, spires: true }), 0.12);
      fogLayer(130, 0.0, 0.25, 0.16);
      add(makeRuins(P, seed + 3, { base: 240, ramp: P.mid, count: 4, spires: true }), 0.3);
      break;
  }
  return L;
}

// Desenha só a parte da imagem que cai dentro da tela (evita rasterizar pixels invisíveis).
export function blit(ctx, img, dx, dy) {
  dx = Math.round(dx); dy = Math.round(dy);
  const sx = Math.max(0, -dx), sy = Math.max(0, -dy);
  const w = Math.min(img.width - sx, VIEW_W - Math.max(0, dx)), h = Math.min(img.height - sy, VIEW_H - Math.max(0, dy));
  if (w > 0 && h > 0) ctx.drawImage(img, sx, sy, w, h, dx + sx, dy + sy, w, h);
}

export function drawBackground(ctx, layers, camX, camY, levelH, time = 0, lite = false) {
  for (const L of layers) {
    if (lite && L.drift) continue; // modo desempenho: sem nuvens móveis
    if (L.fixed || L.factor === 0) { blit(ctx, L.canvas, 0, 0); continue; }
    const W = L.canvas.width;
    const sx = camX * L.factor + (L.drift ? time * L.drift : 0);
    const x = -Math.floor(((sx % W) + W) % W);
    const oy = Math.round(-Math.max(0, camY - (levelH - VIEW_H)) * L.factor * 0.3 + Math.max(0, (levelH - VIEW_H) - camY) * L.factor * 0.25);
    blit(ctx, L.canvas, x, oy);
    if (x + W < VIEW_W) blit(ctx, L.canvas, x + W, oy);
  }
}
