// Gera (uma vez por área) a camada de tiles e a camada de cenário, com paleta da região.
import { TILE } from '../config.js';
import { T_SOLID, T_ONEWAY, T_SPIKE, T_WATER, T_LAVA } from '../world/level.js';
import { makeCanvas, px, shade, mix, poly, disc, thickLine, ellipse } from './pixel.js';
import { mulberry32, hashStr } from '../core/math.js';

export function bakeTiles(level, theme, cave) {
  const [c, ctx] = makeCanvas(level.pw, level.ph);
  const g = theme.ground;
  const r = mulberry32(hashStr(level.area.id));
  const fill = cave ? shade(g.fill, -0.15) : g.fill;
  for (let ty = 0; ty < level.h; ty++) {
    for (let tx = 0; tx < level.w; tx++) {
      const t = level.grid[ty * level.w + tx];
      const x = tx * TILE, y = ty * TILE;
      if (t === T_SOLID) {
        const up = ty > 0 ? level.grid[(ty - 1) * level.w + tx] : T_SOLID;
        const exposedTop = up !== T_SOLID && ty > 0;
        const left = tx > 0 ? level.grid[ty * level.w + tx - 1] : T_SOLID;
        const right = tx < level.w - 1 ? level.grid[ty * level.w + tx + 1] : T_SOLID;
        const down = ty < level.h - 1 ? level.grid[(ty + 1) * level.w + tx] : T_SOLID;
        // pedra com tijolos irregulares
        px(ctx, x, y, TILE, TILE, fill);
        const off = (ty % 2) * 8;
        ctx.fillStyle = shade(g.brick, -0.25);
        ctx.fillRect(x, y + 7, TILE, 1);
        ctx.fillRect(x + ((off + 3) % 16), y, 1, 7);
        ctx.fillRect(x + ((off + 11) % 16), y + 8, 1, 8);
        for (let k = 0; k < 3; k++) px(ctx, x + r() * 15, y + r() * 15, 1, 1, r() < 0.5 ? g.brick : shade(fill, 0.08));
        if (left !== T_SOLID) px(ctx, x, y, 1, TILE, shade(fill, 0.12));
        if (right !== T_SOLID) px(ctx, x + TILE - 1, y, 1, TILE, g.dark);
        if (down !== T_SOLID && ty < level.h - 1) { px(ctx, x, y + TILE - 2, TILE, 2, g.dark); if (r() < 0.4) px(ctx, x + r() * 14, y + TILE, 1, 2 + r() * 3, g.dark); }
        if (exposedTop) {
          px(ctx, x, y, TILE, 3, g.top);
          px(ctx, x, y, TILE, 1, shade(g.top, 0.25));
          px(ctx, x, y + 3, TILE, 1, shade(g.top, -0.4));
          for (let k = 0; k < 4; k++) { const hx = x + Math.floor(r() * 16); px(ctx, hx, y + 3, 1, 1 + Math.floor(r() * 3), g.accent); }
          if (!cave && r() < 0.5) { const gx = x + Math.floor(r() * 14); px(ctx, gx, y - 2, 1, 2, g.accent); px(ctx, gx + 2, y - 1, 1, 1, g.accent); }
        }
      } else if (t === T_ONEWAY) {
        px(ctx, x, y, TILE, 5, theme.plankDark);
        px(ctx, x, y, TILE, 4, theme.plank);
        px(ctx, x, y, TILE, 1, shade(theme.plank, 0.25));
        px(ctx, x + 7, y, 1, 4, theme.plankDark);
        px(ctx, x + 2, y + 1, 1, 1, '#a0a0a0'); px(ctx, x + 12, y + 1, 1, 1, '#a0a0a0');
        if (tx % 3 === 0) { px(ctx, x + 3, y + 5, 2, 5, theme.plankDark); }
      } else if (t === T_SPIKE) {
        for (let k = 0; k < 4; k++) poly(ctx, [[x + k * 4, y + 16], [x + k * 4 + 2, y + 6], [x + k * 4 + 4, y + 16]], k % 2 ? '#8a8a90' : '#6a6a70');
      } else if (t === T_WATER || t === T_LAVA) {
        const col = t === T_LAVA ? '#a02a08' : theme.water;
        const up = ty > 0 ? level.grid[(ty - 1) * level.w + tx] : 0;
        px(ctx, x, y, TILE, TILE, col);
        if (up !== T_WATER && up !== T_LAVA) px(ctx, x, y, TILE, 3, shade(col, 0.15));
      }
    }
  }
  return c;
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

const DECOR = {
  house(ctx, x, base, th, o, r, lights) {
    const w = (o.w || 6) * TILE, h = (o.h || 4) * TILE;
    const wall = shade(th.mid, 0.25), wallD = shade(th.mid, 0.05);
    px(ctx, x, base - h, w, h, wallD);
    px(ctx, x + 2, base - h, w - 4, h, wall);
    for (let yy = base - h + 6; yy < base; yy += 6) px(ctx, x + 2, yy, w - 4, 1, wallD);
    // telhado
    const roof = o.roof || '#3a2a3a';
    poly(ctx, [[x - 6, base - h], [x + w / 2, base - h - 22], [x + w + 6, base - h]], shade(roof, -0.3));
    poly(ctx, [[x - 4, base - h], [x + w / 2, base - h - 20], [x + w + 4, base - h]], roof);
    px(ctx, x + w * 0.7, base - h - 20, 5, 12, shade(wallD, -0.2));
    // janelas iluminadas
    for (let k = 0; k < Math.floor(w / 36) + 1; k++) {
      const wx = x + 10 + k * 34, wy = base - h + 10;
      if (wx + 10 > x + w - 4) break;
      px(ctx, wx - 1, wy - 1, 11, 12, '#141012');
      px(ctx, wx, wy, 9, 10, '#e8a040'); px(ctx, wx + 4, wy, 1, 10, '#141012'); px(ctx, wx, wy + 5, 9, 1, '#141012');
      lights.push({ x: wx + 5, y: wy + 5, r: 34, color: '#ffb050', flicker: 0.05 });
    }
    px(ctx, x + w - 22, base - 22, 12, 22, '#2a1a12'); px(ctx, x + w - 13, base - 12, 2, 2, '#c0a040');
  },
  stall(ctx, x, base, th, o, r, lights) {
    px(ctx, x, base - 30, 2, 30, '#3a2a1a'); px(ctx, x + 30, base - 30, 2, 30, '#3a2a1a');
    for (let k = 0; k < 6; k++) px(ctx, x - 2 + k * 6, base - 34, 6, 6, k % 2 ? '#8a2a2a' : '#d8c8a0');
    px(ctx, x, base - 12, 32, 3, '#5a3a22'); px(ctx, x + 2, base - 9, 28, 9, '#3a2616');
    px(ctx, x + 4, base - 16, 4, 4, '#c03040'); px(ctx, x + 10, base - 15, 3, 3, '#40a0c0'); px(ctx, x + 22, base - 16, 5, 4, '#a07040');
    lights.push({ x: x + 16, y: base - 26, r: 36, color: '#ffb060', flicker: 0.05 });
  },
  forge(ctx, x, base, th, o, r, lights, em) {
    px(ctx, x, base - 30, 26, 30, '#3a3434'); px(ctx, x + 2, base - 28, 22, 26, '#4a4444');
    px(ctx, x + 6, base - 34, 10, 6, '#3a3434'); px(ctx, x + 8, base - 50, 6, 18, '#2e2a2a');
    px(ctx, x + 6, base - 14, 14, 10, '#1a0a06'); px(ctx, x + 7, base - 12, 12, 8, '#ff7a20'); px(ctx, x + 9, base - 10, 8, 5, '#ffd060');
    // bigorna
    px(ctx, x + 30, base - 10, 14, 4, '#3a3a44'); px(ctx, x + 34, base - 6, 6, 6, '#2a2a30'); px(ctx, x + 28, base - 10, 4, 2, '#3a3a44');
    lights.push({ x: x + 13, y: base - 9, r: 60, color: '#ff8030', flicker: 0.25 });
    em.push({ kind: 'embers', x: x + 11, y: base - 50, rate: 3 });
  },
  fire(ctx, x, base, th, o, r, lights, em) {
    thickLine(ctx, x + 2, base - 1, x + 14, base - 4, 2, '#4a2a16'); thickLine(ctx, x + 2, base - 4, x + 14, base - 1, 2, '#5a3a1e');
    for (let k = 0; k < 6; k++) px(ctx, x - 1 + k * 3, base - 1, 2, 1, '#5a5a5a');
    lights.push({ x: x + 8, y: base - 6, r: 80, color: '#ff9030', flicker: 0.3 });
    em.push({ kind: 'fire', x: x + 8, y: base - 4, rate: 25 });
  },
  lamp(ctx, x, base, th, o, r, lights) {
    px(ctx, x + 7, base - 34, 2, 34, '#2a2224'); px(ctx, x + 4, base - 34, 9, 2, '#2a2224');
    px(ctx, x + 3, base - 32, 5, 7, '#1a1416'); px(ctx, x + 4, base - 31, 3, 5, '#ffcf70');
    lights.push({ x: x + 6, y: base - 28, r: 54, color: th.light || '#ffb060', flicker: 0.08 });
  },
  post(ctx, x, base, th) { px(ctx, x + 5, base - 22, 6, 40, shade(th.plankDark, -0.2)); px(ctx, x + 6, base - 22, 2, 40, th.plankDark); px(ctx, x + 4, base - 24, 8, 3, th.plank); },
  crate(ctx, x, base) { px(ctx, x + 1, base - 14, 14, 14, '#4a3320'); px(ctx, x + 2, base - 13, 12, 12, '#6a4a2c'); thickLine(ctx, x + 3, base - 12, x + 12, base - 3, 1, '#4a3320'); thickLine(ctx, x + 12, base - 12, x + 3, base - 3, 1, '#4a3320'); },
  barrel(ctx, x, base) { ellipse(ctx, x + 8, base - 8, 6, 8, '#4a3020'); ellipse(ctx, x + 8, base - 8, 5, 7, '#6a4428'); px(ctx, x + 2, base - 11, 12, 1, '#3a3a3a'); px(ctx, x + 2, base - 5, 12, 1, '#3a3a3a'); },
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
    const y = base;
    px(ctx, x, y - 6, 150, 4, '#1a1412');
    px(ctx, x + 8, y - 40, 100, 30, '#2a2c30'); px(ctx, x + 8, y - 40, 100, 4, '#4a4c52');
    for (let k = 0; k < 5; k++) px(ctx, x + 14 + k * 20, y - 38, 2, 26, '#8a6a30');
    px(ctx, x + 108, y - 56, 34, 46, '#24262a'); px(ctx, x + 112, y - 52, 12, 12, '#141618'); px(ctx, x + 126, y - 52, 12, 12, '#141618');
    px(ctx, x + 104, y - 60, 42, 6, '#3a3c42');
    px(ctx, x + 20, y - 58, 10, 18, '#1a1a1e'); px(ctx, x + 17, y - 62, 16, 5, '#3a3c42');
    for (let k = 0; k < 5; k++) { ellipse(ctx, x + 22 + k * 26, y - 9, 9, 9, '#141416'); ellipse(ctx, x + 22 + k * 26, y - 9, 6, 6, '#3a3a3e'); px(ctx, x + 21 + k * 26, y - 10, 2, 2, '#8a6a30'); }
    // soquete do Âmago (a luz é desenhada em tempo real pela estação)
    ellipse(ctx, x + 60, y - 25, 8, 8, '#141416'); ellipse(ctx, x + 60, y - 25, 5, 5, '#2a1a1a');
  },
  rock(ctx, x, base, th) { ellipse(ctx, x + 8, base - 5, 9, 6, shade(th.ground.fill, -0.2)); ellipse(ctx, x + 7, base - 6, 7, 4, th.ground.fill); },
};
