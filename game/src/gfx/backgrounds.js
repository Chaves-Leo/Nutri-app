// Fundos em paralaxe gerados proceduralmente e sem emendas (funções periódicas em 480px).
import { VIEW_W, VIEW_H } from '../config.js';
import { makeCanvas, px, shade, poly, ellipse } from './pixel.js';
import { mulberry32, hashStr } from '../core/math.js';

function ridge(r, octaves) {
  const terms = [];
  for (let i = 0; i < octaves; i++) terms.push({ k: 1 + Math.floor(r() * (2 + i * 3)), a: 1 / (i + 1), p: r() * Math.PI * 2 });
  return (x) => terms.reduce((s, t) => s + t.a * Math.sin((x / VIEW_W) * Math.PI * 2 * t.k + t.p), 0);
}

export function makeBackground(regionId, theme, cave) {
  const r = mulberry32(hashStr(regionId + (cave ? 'cave' : '')));
  const layers = [];
  // céu
  const [sky, sctx] = makeCanvas(VIEW_W, VIEW_H);
  const grad = sctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, cave ? '#06080a' : theme.sky[0]);
  grad.addColorStop(1, cave ? shade(theme.ground.fill, -0.6) : theme.sky[1]);
  sctx.fillStyle = grad; sctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (!cave) {
    for (let i = 0; i < 70; i++) px(sctx, r() * VIEW_W, r() * VIEW_H * 0.5, 1, 1, `rgba(220,230,240,${0.15 + r() * 0.4})`);
    if (regionId === 'vhalor' || regionId === 'drakmor') { ellipse(sctx, 360, 46, 18, 18, 'rgba(210,225,220,0.25)'); ellipse(sctx, 360, 46, 14, 14, 'rgba(225,235,230,0.55)'); }
  }
  layers.push({ canvas: sky, factor: 0, fixed: true });

  if (cave) {
    for (const [f, col, y0, amp] of [[0.2, shade(theme.ground.fill, -0.55), 0, 40], [0.45, shade(theme.ground.fill, -0.45), 0, 55]]) {
      const [c, ctx] = makeCanvas(VIEW_W, VIEW_H);
      const h = ridge(r, 4);
      for (let x = 0; x < VIEW_W; x++) {
        const top = y0 + 30 + h(x) * amp * 0.4;
        px(ctx, x, 0, 1, Math.max(0, top), col);
        const bot = VIEW_H - 40 - h(x + 120) * amp * 0.4;
        px(ctx, x, bot, 1, VIEW_H - bot, col);
      }
      for (let i = 0; i < 30; i++) px(ctx, r() * VIEW_W, r() * VIEW_H, 1, 1, 'rgba(120,220,210,0.25)');
      layers.push({ canvas: c, factor: f });
    }
    return layers;
  }

  const profiles = {
    vhalor: [[0.12, theme.far, 150, 30, 'cliff'], [0.3, theme.mid, 175, 18, 'town'], [0.55, theme.near, 215, 10, 'posts']],
    forest: [[0.12, theme.far, 120, 30, 'trees'], [0.3, theme.mid, 150, 24, 'trees'], [0.55, theme.near, 190, 16, 'trees']],
    drakmor: [[0.1, theme.far, 90, 60, 'peaks'], [0.28, theme.mid, 140, 40, 'peaks'], [0.55, theme.near, 200, 16, 'cliff']],
    forge: [[0.12, theme.far, 120, 30, 'chimneys'], [0.3, theme.mid, 160, 24, 'cliff'], [0.55, theme.near, 210, 10, 'cliff']],
    broken: [[0.12, theme.far, 130, 30, 'ruins'], [0.3, theme.mid, 160, 24, 'ruins'], [0.55, theme.near, 210, 12, 'cliff']],
    throne: [[0.12, theme.far, 110, 30, 'spires'], [0.3, theme.mid, 160, 24, 'ruins'], [0.55, theme.near, 210, 12, 'cliff']],
  }[regionId] || [];

  for (const [f, col, y0, amp, style] of profiles) {
    const [c, ctx] = makeCanvas(VIEW_W, VIEW_H);
    const h = ridge(r, 4);
    for (let x = 0; x < VIEW_W; x++) {
      const top = Math.round(y0 + h(x) * amp * 0.5);
      px(ctx, x, top, 1, VIEW_H - top, col);
    }
    const n = style === 'town' ? 9 : style === 'trees' ? 16 : style === 'posts' ? 6 : style === 'chimneys' ? 5 : style === 'ruins' ? 6 : style === 'spires' ? 4 : 0;
    for (let i = 0; i < n; i++) {
      const x = Math.floor((i + r() * 0.6) * (VIEW_W / n));
      const top = Math.round(y0 + h(x) * amp * 0.5);
      if (style === 'town') {
        const w = 18 + r() * 22, hh = 14 + r() * 24;
        px(ctx, x, top - hh, w, hh + 4, col);
        poly(ctx, [[x - 3, top - hh], [x + w / 2, top - hh - 12], [x + w + 3, top - hh]], col);
        if (r() < 0.7) px(ctx, x + 5, top - hh + 6, 3, 3, 'rgba(255,170,70,0.55)');
        if (r() < 0.4) px(ctx, x + w - 10, top - hh + 10, 3, 3, 'rgba(255,170,70,0.45)');
      } else if (style === 'trees') {
        const hh = 30 + r() * 50;
        px(ctx, x + 4, top - hh * 0.4, 3, hh * 0.4 + 4, col);
        poly(ctx, [[x - 10, top - hh * 0.3], [x + 5, top - hh], [x + 20, top - hh * 0.3]], col);
        poly(ctx, [[x - 7, top - hh * 0.55], [x + 5, top - hh * 1.1], [x + 17, top - hh * 0.55]], col);
      } else if (style === 'posts') {
        px(ctx, x, top - 30, 4, 34, col); px(ctx, x - 3, top - 32, 10, 3, col);
      } else if (style === 'peaks') {
        poly(ctx, [[x - 30, top + 10], [x, top - 50 - r() * 30], [x + 30, top + 10]], col);
        poly(ctx, [[x - 8, top - 30], [x, top - 50], [x + 8, top - 30]], 'rgba(230,240,250,0.35)');
      } else if (style === 'chimneys') {
        px(ctx, x, top - 70, 10, 74, col); px(ctx, x - 2, top - 74, 14, 5, col);
        px(ctx, x + 2, top - 80, 6, 6, 'rgba(255,120,40,0.35)');
      } else if (style === 'ruins') {
        const hh = 30 + r() * 50;
        px(ctx, x, top - hh, 10, hh + 4, col); px(ctx, x + 22, top - hh * 0.6, 8, hh * 0.6 + 4, col); px(ctx, x - 2, top - hh - 4, 34, 5, col);
      } else if (style === 'spires') {
        const hh = 90 + r() * 60;
        poly(ctx, [[x - 8, top + 4], [x, top - hh], [x + 8, top + 4]], col);
        px(ctx, x - 1, top - hh * 0.6, 2, 2, 'rgba(255,210,100,0.7)');
      }
    }
    if (style === 'cliff' && regionId === 'vhalor' && f < 0.2) {
      // farol distante
      const lx = 300, top = Math.round(y0 + h(lx) * amp * 0.5);
      px(ctx, lx, top - 60, 8, 62, shade(col, 0.15));
      px(ctx, lx - 1, top - 66, 10, 6, shade(col, 0.2));
      px(ctx, lx + 2, top - 64, 4, 3, 'rgba(255,220,140,0.9)');
    }
    layers.push({ canvas: c, factor: f });
  }
  return layers;
}

export function drawBackground(ctx, layers, camX, camY, levelH) {
  for (const L of layers) {
    if (L.fixed || L.factor === 0) { ctx.drawImage(L.canvas, 0, 0); continue; }
    const ox = -((camX * L.factor) % VIEW_W);
    const oy = Math.round(-Math.max(0, camY - (levelH - VIEW_H)) * L.factor * 0.3 + Math.max(0, (levelH - VIEW_H) - camY) * L.factor * 0.25);
    const x = Math.floor(ox);
    ctx.drawImage(L.canvas, x, oy);
    ctx.drawImage(L.canvas, x + VIEW_W, oy);
    if (oy > 0) { ctx.fillStyle = '#000'; }
  }
}
