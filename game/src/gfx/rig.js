// Rig humanoide procedural em pixel art.
// Ângulos em graus, medidos a partir de "para baixo", positivos na direção em que o personagem olha.
// 0 = baixo, 90 = frente, 180 = cima, -90 = trás.
import { thickLine, disc, poly, px, shade } from './pixel.js';

const D2R = Math.PI / 180;
const dir = (a, len) => [Math.sin(a * D2R) * len, Math.cos(a * D2R) * len];
const add = (p, q) => [p[0] + q[0], p[1] + q[1]];

export const BASE_POSE = {
  bob: 0, lean: 4, rot: 0,
  tF: 12, sF: 4, tB: -10, sB: -4,
  aUF: 18, aLF: 55, aUB: 20, aLB: 45,
  w: 120, wB: 100, draw: 0, cape: 0, hideW: 0, hideB: 0, glow: 0, open: 0, squash: 0,
};

// Desenha um humanoide. look descreve aparência; pose, a postura.
export function drawHumanoid(ctx, look, pose, ox, oy) {
  const s = look.scale || 1;
  const bulk = look.bulk || 1;
  const P = pose;
  const LEG_T = 6.5 * s * (look.legLen || 1), LEG_S = 6.5 * s * (look.legLen || 1);
  const TORSO = 9 * s * (look.torsoLen || 1), ARM_U = 5 * s * (look.armLen || 1), ARM_L = 5 * s * (look.armLen || 1);
  const pivot = [0, -11 * s];
  const rot = P.rot || 0;
  const cr = Math.cos(rot * D2R), sr = Math.sin(rot * D2R);
  const T = (p) => {
    // gira em torno do centro do corpo e translada para a origem do quadro
    const x = p[0] - pivot[0], y = p[1] - pivot[1];
    return [ox + pivot[0] + x * cr - y * sr, oy + pivot[1] + x * sr + y * cr];
  };

  const hip = [0, -(LEG_T + LEG_S) + P.bob * s];
  const tAng = 180 - P.lean;
  const neck = add(hip, dir(tAng, TORSO));
  const head = add(neck, dir(tAng, 3.6 * s));
  const shF = add(add(neck, dir(tAng, -1.2 * s)), [0.8 * s, 0]);
  const shB = add(add(neck, dir(tAng, -1.2 * s)), [-0.8 * s, 0]);
  const kneeF = add(hip, dir(P.tF, LEG_T)), footF = add(kneeF, dir(P.sF, LEG_S));
  const kneeB = add(hip, dir(P.tB, LEG_T)), footB = add(kneeB, dir(P.sB, LEG_S));
  const elbF = add(shF, dir(P.aUF, ARM_U)), handF = add(elbF, dir(P.aLF, ARM_L));
  const elbB = add(shB, dir(P.aUB, ARM_U)), handB = add(elbB, dir(P.aLB, ARM_L));

  const legW = Math.max(2, Math.round(2.6 * s * bulk));
  const armW = Math.max(2, Math.round(2.2 * s * bulk));
  const torsoW = Math.max(3, Math.round(5.5 * s * bulk));
  const line = (a, b, w, c) => { const A = T(a), B = T(b); thickLine(ctx, A[0], A[1], B[0], B[1], w, c); };

  // capa (atrás de tudo)
  if (look.cape) {
    const sway = (P.cape || 0) * s;
    const top1 = add(neck, [-1 * s, 0]), top2 = add(neck, [1.5 * s, 0]);
    const bot1 = add(hip, [-2 * s - sway * 0.5, 7 * s]);
    const bot2 = add(hip, [-7 * s - sway, 4 * s]);
    poly(ctx, [T(top1), T(top2), T(add(hip, [0, 6 * s])), T(bot1), T(bot2)], look.capeDark || shade(look.cape, -0.3));
    poly(ctx, [T(top1), T(add(neck, [0.5 * s, 0])), T(add(hip, [-1 * s, 5 * s])), T(bot2)], look.cape);
  }

  // braço de trás + arma secundária
  const armBack = look.armDark || shade(look.arm || look.body, -0.35);
  if (look.offhand === 'dagger' && !P.hideB) drawWeapon(ctx, 'dagger', T, handB, P.wB + rot, s, look, true);
  line(shB, elbB, armW, armBack);
  line(elbB, handB, armW, armBack);
  if (look.offhand === 'book') { const H = T(handB); px(ctx, H[0] - 2 * s, H[1] - 2 * s, Math.ceil(4 * s), Math.ceil(5 * s), look.offColor || '#5a2a3a'); }

  // perna de trás
  const legDark = look.legsDark || shade(look.legs, -0.35);
  line(hip, kneeB, legW, legDark);
  line(kneeB, footB, legW, legDark);
  boot(ctx, T(footB), s, shade(look.boots || '#2a2228', -0.3), P.rot);

  // tronco com sombreamento
  line(hip, neck, torsoW, look.bodyDark || shade(look.body, -0.35));
  line(add(hip, [0.8 * s, 0]), add(neck, [0.8 * s, 0]), Math.max(2, torsoW - 2), look.body);
  if (look.chest) line(add(hip, [1.5 * s, -2 * s]), add(neck, [1.5 * s, 2 * s]), Math.max(1, Math.round(s)), look.chest);
  if (look.belt) { const a = T(add(hip, [-torsoW / 2, -1 * s])); px(ctx, a[0], a[1], torsoW + 1, Math.max(1, Math.round(s)), look.belt); }

  // perna da frente
  line(hip, kneeF, legW, look.legs);
  line(kneeF, footF, legW, look.legs);
  boot(ctx, T(footF), s, look.boots || '#2a2228', P.rot);

  // túnica/manto sobre as pernas
  if (look.robe) {
    const kF = add(hip, dir(P.tF, LEG_T * 1.25)), kB = add(hip, dir(P.tB, LEG_T * 1.25));
    poly(ctx, [T(add(hip, [-3 * s, -1 * s])), T(add(hip, [3 * s, -1 * s])), T(add(kF, [2.5 * s, 1 * s])), T(add(kB, [-2.5 * s, 1 * s]))], look.robe);
    line(add(hip, [-2 * s, 0]), add(kB, [-1.5 * s, 0]), Math.max(1, Math.round(s)), shade(look.robe, -0.3));
  }

  // escudo
  if (look.offhand === 'shield') {
    const H = T(handB);
    const sw = Math.round(4 * s), sh = Math.round(9 * s);
    px(ctx, H[0] - sw / 2, H[1] - sh / 2, sw, sh, look.shieldDark || '#4a3a2a');
    px(ctx, H[0] - sw / 2 + 1, H[1] - sh / 2 + 1, sw - 2, sh - 2, look.shield || '#7a6040');
    px(ctx, H[0] - 1, H[1] - 1, 2, 2, look.shieldBoss || '#c8b070');
  }

  // cabeça
  drawHead(ctx, look, T(head), s, P);

  // arma principal e braço da frente
  if (look.weapon && !P.hideW) drawWeapon(ctx, look.weapon, T, handF, P.w + rot, s, look, false, P);
  line(shF, elbF, armW, look.arm || look.body);
  line(elbF, handF, armW, look.arm || look.body);
  const hf = T(handF);
  px(ctx, hf[0] - 1, hf[1] - 1, 2, 2, look.glove || look.skin);
  if (look.shoulder) { const sp = T(shF); disc(ctx, sp[0], sp[1], 1.8 * s * bulk, look.shoulder); }
  return { hand: hf, head: T(head) };
}

function boot(ctx, p, s, color) {
  px(ctx, p[0] - 1.5 * s, p[1] - 1.5 * s, Math.max(2, Math.round(3.5 * s)), Math.max(2, Math.round(2 * s)), color);
}

function drawHead(ctx, look, c, s, P) {
  const r = 3.3 * s * (look.headScale || 1);
  const [x, y] = c;
  const kind = look.head || 'hair';
  if (kind === 'hood') {
    disc(ctx, x - 0.6 * s, y - 0.4 * s, r + 0.9 * s, look.hood || '#3a2a4a');
    disc(ctx, x + 0.9 * s, y + 0.5 * s, r * 0.7, look.skin);
    px(ctx, x - r - 1.5 * s, y + 0.5 * s, Math.ceil(2 * s), Math.ceil(3 * s), look.hood || '#3a2a4a');
  } else if (kind === 'helm') {
    disc(ctx, x, y, r, look.skin);
    disc(ctx, x - 0.3 * s, y - 0.5 * s, r + 0.4 * s, look.helm || '#8a8f98');
    px(ctx, x - 0.5 * s, y - 0.3 * s, Math.ceil(r + 1.5 * s), Math.max(1, Math.round(s)), '#101018');
    if (look.plume) { px(ctx, x - 2 * s, y - r - 2.5 * s, Math.ceil(3 * s), Math.ceil(2.5 * s), look.plume); px(ctx, x - 4 * s, y - r - 1.5 * s, Math.ceil(3 * s), Math.ceil(2 * s), look.plume); }
  } else if (kind === 'skull') {
    disc(ctx, x, y, r, look.skin);
    px(ctx, x + 0.5 * s, y - 0.5 * s, Math.ceil(1.5 * s), Math.ceil(1.5 * s), look.eye || '#c0ff60');
    px(ctx, x - 1 * s, y + 1.5 * s, Math.ceil(3 * s), Math.max(1, Math.round(s)), shade(look.skin, -0.4));
  } else {
    disc(ctx, x, y, r, look.skin);
    if (look.hair) { disc(ctx, x - 0.8 * s, y - 0.9 * s, r * 0.95, look.hair); px(ctx, x - r, y - 0.5 * s, Math.ceil(1.6 * s), Math.ceil(r + 1.5 * s), look.hair); }
  }
  if (look.ears) px(ctx, x - r * 0.4, y - r - 1.6 * s, Math.max(1, Math.round(s)), Math.ceil(2.2 * s), look.skin);
  if (look.mask) px(ctx, x - 0.2 * s, y + 0.5 * s, Math.ceil(r + 1 * s), Math.ceil(r * 0.8), look.mask);
  if (look.horns) {
    thickLine(ctx, x - 1 * s, y - r, x - 3.5 * s, y - r - 4 * s, Math.max(1, Math.round(s)), look.horns);
    thickLine(ctx, x + 1.5 * s, y - r, x + 3 * s, y - r - 4.5 * s, Math.max(1, Math.round(s)), look.horns);
  }
  if (kind !== 'skull') px(ctx, x + r * 0.55, y - 0.4 * s, Math.max(1, Math.round(s)), Math.max(1, Math.round(s)), look.eye || '#16121a');
}

function drawWeapon(ctx, kind, T, hand, angle, s, look, back, P = {}) {
  const H0 = hand;
  const L = (from, to, w, c) => { const A = T(add(H0, dir(angle, from))), B = T(add(H0, dir(angle, to))); thickLine(ctx, A[0], A[1], B[0], B[1], w, c); };
  const steel = look.steel || '#c9ced8', steelD = shade(steel, -0.35);
  const wood = look.wood || '#6b4a2b';
  const glow = look.glow || '#ff9a3c';
  const w1 = Math.max(1, Math.round(s));
  const w2 = Math.max(2, Math.round(2 * s));
  switch (kind) {
    case 'sword': {
      L(-2 * s, 1.5 * s, w2, wood);
      const g = T(add(H0, dir(angle, 1.5 * s)));
      const p1 = dir(angle + 90, 2.4 * s);
      thickLine(ctx, g[0] - p1[0], g[1] - p1[1], g[0] + p1[0], g[1] + p1[1], w1, look.guard || '#b08a3a');
      L(2 * s, 12 * s, w2, steelD);
      L(2 * s, 11.5 * s, w1, steel);
      break;
    }
    case 'greatsword': {
      L(-3 * s, 2 * s, w2, wood);
      const g = T(add(H0, dir(angle, 2 * s)));
      const p1 = dir(angle + 90, 3 * s);
      thickLine(ctx, g[0] - p1[0], g[1] - p1[1], g[0] + p1[0], g[1] + p1[1], w2, look.guard || '#b08a3a');
      L(3 * s, 17 * s, Math.max(3, Math.round(3 * s)), steelD);
      L(3 * s, 16 * s, w1, steel);
      break;
    }
    case 'axe': {
      L(-3 * s, 11 * s, w2, wood);
      const tip = add(H0, dir(angle, 9 * s));
      const p = dir(angle - 90, 4 * s), q = dir(angle, 3 * s);
      ctx.save();
      const pts = [tip, add(tip, q), add(add(tip, q), p), add(tip, [p[0] * 1.2 - q[0] * 0.6, p[1] * 1.2 - q[1] * 0.6])].map(T);
      poly(ctx, pts, steel);
      ctx.restore();
      break;
    }
    case 'staff': {
      L(-9 * s, 11 * s, w2, wood);
      const orb = T(add(H0, dir(angle, 12 * s)));
      disc(ctx, orb[0], orb[1], 2.4 * s, shade(glow, -0.2));
      disc(ctx, orb[0], orb[1], 1.4 * s, glow);
      px(ctx, orb[0] - 1, orb[1] - 1, 1, 1, '#ffffff');
      break;
    }
    case 'bow': {
      const C = add(H0, dir(angle, 1 * s));
      const pts = [];
      for (let k = -1; k <= 1.001; k += 0.125) pts.push(T(add(add(C, dir(angle + 90, 8 * s * k)), dir(angle, 3.2 * s * (1 - k * k)))));
      for (let i = 0; i < pts.length - 1; i++) thickLine(ctx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w2, wood);
      const top = pts[0], bot = pts[pts.length - 1];
      const pull = T(add(C, dir(angle, -(P.draw || 0) * 7 * s)));
      ctx.globalAlpha = 0.9;
      thickLine(ctx, top[0], top[1], pull[0], pull[1], 1, '#e8e0c8');
      thickLine(ctx, bot[0], bot[1], pull[0], pull[1], 1, '#e8e0c8');
      ctx.globalAlpha = 1;
      if ((P.draw || 0) > 0.2) { const tip = T(add(C, dir(angle, 6 * s))); thickLine(ctx, pull[0], pull[1], tip[0], tip[1], 1, look.arrow || '#d8c090'); }
      break;
    }
    case 'dagger': {
      L(-1 * s, 1 * s, w2, look.guard || '#3a2a30');
      L(1 * s, 7 * s, w1 + (s > 1 ? 1 : 0), back ? steelD : steel);
      break;
    }
    case 'harpoon': {
      L(-8 * s, 14 * s, w1 + 1, wood);
      L(14 * s, 18 * s, w2, steel);
      const b = T(add(H0, dir(angle, 15 * s))), pp = dir(angle - 140, 3 * s);
      thickLine(ctx, b[0], b[1], b[0] + pp[0], b[1] + pp[1], 1, steel);
      break;
    }
    case 'club': {
      L(-2 * s, 6 * s, w2, wood);
      L(5 * s, 11 * s, Math.max(3, Math.round(4 * s)), shade(wood, -0.15));
      break;
    }
    case 'anchor': {
      L(-4 * s, 17 * s, Math.max(2, Math.round(1.6 * s)), '#3c4448');
      const tip = add(H0, dir(angle, 17 * s));
      const cb = dir(angle + 90, 4 * s);
      const cbA = T(add(add(H0, dir(angle, 6 * s)), cb)), cbB = T(add(add(H0, dir(angle, 6 * s)), [-cb[0], -cb[1]]));
      thickLine(ctx, cbA[0], cbA[1], cbB[0], cbB[1], Math.max(2, Math.round(s)), '#3c4448');
      const fl = dir(angle + 90, 7 * s), back2 = dir(angle, -5 * s);
      const t = T(tip), f1 = T(add(add(tip, fl), back2)), f2 = T(add(add(tip, [-fl[0], -fl[1]]), back2));
      thickLine(ctx, t[0], t[1], f1[0], f1[1], Math.max(2, Math.round(1.5 * s)), '#566064');
      thickLine(ctx, t[0], t[1], f2[0], f2[1], Math.max(2, Math.round(1.5 * s)), '#566064');
      disc(ctx, f1[0], f1[1], 1.2 * s, '#6e787c'); disc(ctx, f2[0], f2[1], 1.2 * s, '#6e787c');
      break;
    }
    case 'scythe': {
      L(-8 * s, 14 * s, w2, wood);
      const tip = add(H0, dir(angle, 14 * s));
      const pts = [];
      for (let k = 0; k <= 1.001; k += 0.2) pts.push(T(add(tip, add(dir(angle - 90, 9 * s * k), dir(angle, -3 * s * k * k)))));
      for (let i = 0; i < pts.length - 1; i++) thickLine(ctx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w2, steel);
      break;
    }
    case 'claw': {
      for (let i = -1; i <= 1; i++) L(1 * s, 5 * s, 1, steel);
      break;
    }
    default: break;
  }
}

// ---------- Animações ----------

// Ciclo de corrida gerado matematicamente.
export function runPose(t, opt = {}) {
  const ph = t * Math.PI * 2, A = opt.amp ?? 38;
  const sn = Math.sin(ph);
  return {
    tF: A * sn, sF: A * sn - 18 - 22 * Math.max(0, -Math.cos(ph)),
    tB: -A * sn, sB: -A * sn - 18 - 22 * Math.max(0, Math.cos(ph)),
    aUF: -28 * sn + (opt.armF ?? 20), aLF: -28 * sn + (opt.armF ?? 20) + 50,
    aUB: 28 * sn + 10, aLB: 28 * sn + 50,
    bob: -Math.abs(Math.cos(ph)) * 1.2, lean: opt.lean ?? 10, cape: 4 + 2 * Math.abs(sn),
  };
}
export function idlePose(t, opt = {}) {
  const b = Math.sin(t * Math.PI * 2);
  return { bob: b * 0.6 + (opt.bob || 0), aUF: (opt.aUF ?? 18) + b * 3, aLF: (opt.aLF ?? 55) + b * 4, aUB: (opt.aUB ?? 20) - b * 3, cape: 1 + b };
}

export const COMMON_ANIMS = {
  idle: { frames: 4, loop: true, fps: 5, gen: (t, o) => idlePose(t, o) },
  run: { frames: 8, loop: true, fps: 14, gen: (t, o) => runPose(t, o) },
  walk: { frames: 8, loop: true, fps: 9, gen: (t, o) => ({ ...runPose(t, { ...o, amp: 22 }), bob: 0 }) },
  jump: { frames: 1, loop: false, keys: [[0, { tF: 60, sF: -10, tB: -20, sB: -60, aUF: 140, aLF: 150, aUB: 120, aLB: 140, bob: -1, cape: 6, lean: 6 }]] },
  fall: { frames: 2, loop: true, fps: 8, keys: [[0, { tF: 30, sF: 10, tB: -30, sB: -10, aUF: 110, aLF: 130, aUB: 100, aLB: 120, cape: -3 }], [1, { tF: 34, sF: 12, tB: -26, sB: -8, aUF: 118, aLF: 140, aUB: 106, aLB: 126, cape: -5 }]] },
  dodge: { frames: 6, loop: false, keys: [[0, { tF: 70, sF: -20, tB: 50, sB: -40, aUF: 90, aLF: 120, aUB: 80, aLB: 100, bob: 5, rot: 0, lean: 30 }], [1, { tF: 70, sF: -20, tB: 50, sB: -40, aUF: 90, aLF: 120, aUB: 80, aLB: 100, bob: 5, rot: 360, lean: 30 }]] },
  hurt: { frames: 2, loop: false, keys: [[0, { lean: -18, aUF: 130, aLF: 160, aUB: 150, aLB: 170, tF: 20, tB: -25, bob: 1, cape: 6 }], [1, { lean: -10, aUF: 100, aLF: 120, aUB: 120, aLB: 140, tF: 15, tB: -18 }]] },
  death: { frames: 6, loop: false, keys: [[0, { lean: -20, aUF: 140, aLF: 160, bob: 0 }], [0.5, { lean: -40, rot: -45, bob: 3, aUF: 160, aLF: 170 }], [1, { lean: -40, rot: -90, bob: 8, aUF: 170, aLF: 180, tF: 10, tB: -10, sF: 10, sB: -10 }]] },
  block: { frames: 1, loop: false, keys: [[0, { aUB: 85, aLB: 95, aUF: 10, aLF: 40, w: 150, lean: 8, bob: 1, tF: 25, sF: 0, tB: -20, sB: -10 }]] },
  cast: { frames: 4, loop: false, segments: [2, 1, 1], keys: [[0, { aUF: 30, aLF: 60 }], [0.5, { aUF: 170, aLF: 175, w: 180, glow: 1, aUB: 150, aLB: 160, lean: -6 }], [0.7, { aUF: 100, aLF: 95, w: 100, lean: 10 }], [1, { aUF: 60, aLF: 70, w: 110 }]] },
  roar: { frames: 4, loop: true, fps: 10, keys: [[0, { aUF: 120, aLF: 150, aUB: 120, aLB: 150, lean: -15, bob: 0 }], [0.5, { aUF: 128, aLF: 160, aUB: 128, aLB: 160, lean: -18, bob: -1 }], [1, { aUF: 120, aLF: 150, aUB: 120, aLB: 150, lean: -15, bob: 0 }]] },
};

// Ataque padrão em 3 segmentos (preparação, golpe, recuperação) sincronizados com a lógica.
export function attackAnim(windup, strike, recover, extra = {}) {
  return { frames: 8, loop: false, segments: [3, 2, 3], keys: [[0, recover || {}], [0.35, windup], [0.6, strike], [1, recover || {}]], ...extra };
}

function interpKeys(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [ta, a] = keys[i], [tb, b] = keys[i + 1];
    if (t <= tb) {
      const k = (t - ta) / Math.max(1e-6, tb - ta);
      const out = {};
      const names = new Set([...Object.keys(a), ...Object.keys(b)]);
      for (const n of names) {
        const va = a[n] ?? b[n], vb = b[n] ?? a[n];
        out[n] = va + (vb - va) * k;
      }
      return out;
    }
  }
  return keys[keys.length - 1][1];
}

// Amostra a pose de uma animação no quadro i.
export function samplePose(anim, i, base, genOpt) {
  const n = anim.frames;
  let t;
  if (anim.segments) {
    // quadros distribuídos: 3 na preparação (0..0.35), 2 no golpe (0.35..0.6), 3 na recuperação
    const [a, b, c] = anim.segments;
    const marks = [];
    for (let k = 0; k < a; k++) marks.push(0.35 * (k + 1) / a);
    for (let k = 0; k < b; k++) marks.push(0.35 + 0.25 * (k + 1) / b);
    for (let k = 0; k < c; k++) marks.push(0.6 + 0.4 * (k + 0.5) / c);
    t = marks[i];
  } else t = anim.loop ? i / n : n === 1 ? 0 : i / (n - 1);
  const p = anim.gen ? anim.gen(t, genOpt || {}) : interpKeys(anim.keys, t);
  return { ...BASE_POSE, ...base, ...p };
}
