// Criaturas não humanoides: quadrúpedes, voadores, espectros e plantas.
import { thickLine, disc, ellipse, poly, px, shade } from './pixel.js';

// pose: {t (fase), stretch, open (boca), rot, squash}
export function drawQuad(ctx, look, pose, ox, oy) {
  const s = look.scale || 1;
  const L = (look.len || 12) * s, H = (look.height || 5) * s, leg = (look.leg || 4) * s;
  const st = pose.stretch || 0;
  const bodyY = oy - leg - H / 2 + (pose.bob || 0) * s;
  const flip = pose.dead ? -1 : 1;
  const ph = (pose.t || 0) * Math.PI * 2;
  const legX = [-L * 0.35, -L * 0.2, L * 0.25, L * 0.38];
  const legPh = [0, Math.PI, Math.PI, 0];
  const dark = look.bodyDark || shade(look.body, -0.35);
  // cauda
  if (look.tail) thickLine(ctx, ox - L / 2, bodyY, ox - L / 2 - (look.tail * s), bodyY - flip * Math.sin(ph) * 2 * s - 2 * s * flip, Math.max(1, Math.round(s)), look.tailColor || dark);
  // pernas (trás primeiro, mais escuras)
  for (let i = 0; i < 4; i++) {
    if (pose.dead) continue;
    const sw = Math.sin(ph + legPh[i]) * (pose.moving ? 3 * s : 0.3 * s);
    const x = ox + legX[i] * (1 + st * 0.4);
    thickLine(ctx, x, bodyY + H * 0.3, x + sw, oy - 1, Math.max(1, Math.round(1.6 * s)), i % 2 === 0 ? dark : (look.legColor || look.body));
  }
  // corpo
  ellipse(ctx, ox, bodyY, (L / 2) * (1 + st * 0.35), H / 2 * (1 - (pose.squash || 0) * 0.3), dark);
  ellipse(ctx, ox + 0.5 * s, bodyY - 0.5 * s, (L / 2) * (1 + st * 0.35) - 1, H / 2 - 1, look.body);
  if (look.belly) ellipse(ctx, ox, bodyY + H * 0.25 * flip, L * 0.3, Math.max(1, H * 0.15), look.belly);
  if (look.spikes) for (let i = -2; i <= 2; i++) px(ctx, ox + i * 2.5 * s, bodyY - H / 2 - 1.5 * s, Math.max(1, Math.round(s)), Math.ceil(2 * s), look.spikes);
  // cabeça
  const hx = ox + L / 2 * (1 + st * 0.35) + 1 * s, hy = bodyY - H * 0.2 * flip;
  disc(ctx, hx, hy, (look.head || 2.8) * s, look.body);
  // focinho/boca
  const open = pose.open || 0;
  px(ctx, hx + 1.5 * s, hy - 0.5 * s, Math.ceil(2.5 * s), Math.ceil(1.5 * s), look.snout || dark);
  if (open > 0) px(ctx, hx + 1.5 * s, hy + 1 * s, Math.ceil(2.5 * s), Math.ceil(open * 2 * s), '#3a0c10');
  if (look.ears) px(ctx, hx - 1 * s, hy - (look.head || 2.8) * s - 1.5 * s, Math.ceil(1.5 * s), Math.ceil(2 * s), dark);
  if (look.horns) thickLine(ctx, hx, hy - 2 * s, hx + 3 * s, hy - 5 * s, Math.max(1, Math.round(s)), look.horns);
  px(ctx, hx + 0.8 * s, hy - 1.3 * s, Math.max(1, Math.round(s)), Math.max(1, Math.round(s)), look.eye || '#ff3a2a');
}

// Voadores: pose {flap (0..1), dive, rot}
export function drawFlyer(ctx, look, pose, ox, oy) {
  const s = look.scale || 1;
  const cy = oy - 8 * s;
  const wing = (look.wing || 9) * s;
  const f = Math.sin((pose.flap || 0) * Math.PI * 2);
  const dark = look.bodyDark || shade(look.body, -0.35);
  const tilt = (pose.dive || 0) * 6 * s;
  // asa de trás
  poly(ctx, [[ox - 1 * s, cy], [ox - wing * 0.6, cy - f * wing * 0.7 - 2 * s], [ox - wing, cy - f * wing * 0.4 + 1 * s], [ox - 2 * s, cy + 2 * s]], dark);
  if (look.trail) thickLine(ctx, ox - 2 * s, cy + 1 * s, ox - 7 * s, cy + 3 * s + tilt * 0.3, Math.max(1, Math.round(s)), look.trail);
  ellipse(ctx, ox, cy + tilt * 0.3, (look.bodyLen || 4) * s, (look.bodyH || 2.6) * s, look.body);
  disc(ctx, ox + (look.bodyLen || 4) * s, cy - 1 * s + tilt * 0.6, (look.head || 2) * s, look.headColor || look.body);
  if (look.beak) px(ctx, ox + (look.bodyLen || 4) * s + 1.5 * s, cy - 0.5 * s + tilt * 0.6, Math.ceil(2.5 * s), Math.max(1, Math.round(s)), look.beak);
  px(ctx, ox + (look.bodyLen || 4) * s + 0.5 * s, cy - 1.8 * s + tilt * 0.6, Math.max(1, Math.round(s)), Math.max(1, Math.round(s)), look.eye || '#ffdf40');
  // asa da frente
  poly(ctx, [[ox + 1 * s, cy], [ox - wing * 0.3, cy - f * wing * 0.8 - 1 * s], [ox - wing * 0.8, cy - f * wing * 0.5 + 2 * s], [ox, cy + 2 * s]], look.wingColor || look.body);
  if (look.glowCore) disc(ctx, ox, cy, 1.5 * s, look.glowCore);
}

// Massa de raízes/planta (inimigos fixos ou mudas)
export function drawPlant(ctx, look, pose, ox, oy) {
  const s = look.scale || 1;
  const h = (look.h || 14) * s * (1 - (pose.squash || 0) * 0.4);
  const sway = Math.sin((pose.t || 0) * Math.PI * 2) * 2 * s + (pose.lunge || 0) * 6 * s;
  const dark = shade(look.body, -0.35);
  thickLine(ctx, ox - 2 * s, oy, ox - 1 * s + sway * 0.5, oy - h * 0.6, Math.ceil(3 * s), dark);
  thickLine(ctx, ox + 2 * s, oy, ox + sway, oy - h, Math.ceil(3 * s), look.body);
  disc(ctx, ox + sway, oy - h, 3.5 * s * (1 + (pose.open || 0) * 0.3), look.bloom || '#8a3a5a');
  if (pose.open) px(ctx, ox + sway + 1 * s, oy - h - 1 * s, Math.ceil(3 * s), Math.ceil(2 * s), '#200a10');
  px(ctx, ox + sway + 1 * s, oy - h - 2 * s, Math.max(1, Math.round(s)), Math.max(1, Math.round(s)), look.eye || '#e8ff60');
  for (let i = -1; i <= 1; i += 2) thickLine(ctx, ox, oy - h * 0.4, ox + i * 5 * s + sway * 0.3, oy - h * 0.55, Math.max(1, Math.round(s)), dark);
}

export const QUAD_ANIMS = {
  idle: { frames: 2, loop: true, fps: 3, gen: (t) => ({ t, bob: Math.sin(t * 6.28) * 0.4 }) },
  run: { frames: 4, loop: true, fps: 14, gen: (t) => ({ t, moving: 1, bob: -Math.abs(Math.sin(t * 6.28)) }) },
  walk: { frames: 4, loop: true, fps: 8, gen: (t) => ({ t, moving: 1 }) },
  attack: { frames: 8, segments: [3, 2, 3], gen: (t) => (t < 0.35 ? { squash: t * 2, open: t } : t < 0.6 ? { stretch: 1, open: 1, bob: -2 } : { stretch: 1 - (t - 0.6) * 2.5, open: 0.3 }) },
  hurt: { frames: 1, gen: () => ({ squash: 0.5, bob: 1 }) },
  death: { frames: 3, gen: (t) => ({ dead: 1, bob: 2 + t * 2 }) },
};
export const FLY_ANIMS = {
  idle: { frames: 4, loop: true, fps: 10, gen: (t) => ({ flap: t }) },
  run: { frames: 4, loop: true, fps: 14, gen: (t) => ({ flap: t }) },
  attack: { frames: 8, segments: [3, 2, 3], gen: (t) => (t < 0.35 ? { flap: t * 3, dive: -0.5 } : t < 0.6 ? { flap: 0.25, dive: 1 } : { flap: t * 4, dive: 0.3 }) },
  hurt: { frames: 1, gen: () => ({ flap: 0.6, dive: -1 }) },
  death: { frames: 3, gen: (t) => ({ flap: 0.75, dive: 1 + t }) },
};
export const PLANT_ANIMS = {
  idle: { frames: 4, loop: true, fps: 4, gen: (t) => ({ t }) },
  run: { frames: 4, loop: true, fps: 4, gen: (t) => ({ t }) },
  attack: { frames: 8, segments: [3, 2, 3], gen: (t) => (t < 0.35 ? { squash: t * 2, open: 0.5 } : t < 0.6 ? { lunge: 1, open: 1 } : { lunge: 1 - (t - 0.6) * 2.5 }) },
  hurt: { frames: 1, gen: () => ({ squash: 0.6 }) },
  death: { frames: 3, gen: (t) => ({ squash: 0.4 + t * 0.6 }) },
};
