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

// ---------- Primitivas com volume ----------
// Luz vem do alto/esquerda no espaço do sprite (o espelhamento ao virar é aceitável em pixel art).
const LIGHT = [-0.7071, -0.7071];
function litNormal(A, B) {
  const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1;
  let n = [-dy / L, dx / L];
  if (n[0] * LIGHT[0] + n[1] * LIGHT[1] < 0) n = [-n[0], -n[1]];
  return n;
}
// Membro cilíndrico em 3 tons: sombra, tom médio deslocado para a luz e filete de brilho.
function limb(ctx, A, B, w, base, opt = {}) {
  const dark = opt.dark || shade(base, -0.32), light = opt.light || shade(base, 0.24);
  thickLine(ctx, A[0], A[1], B[0], B[1], w, dark);
  if (w >= 2) {
    const n = litNormal(A, B), o = 0.5;
    thickLine(ctx, A[0] + n[0] * o, A[1] + n[1] * o, B[0] + n[0] * o, B[1] + n[1] * o, w - 1, base);
    if (w >= 3) { const h = w / 2 - 0.5; thickLine(ctx, A[0] + n[0] * h, A[1] + n[1] * h, B[0] + n[0] * h, B[1] + n[1] * h, 1, light); }
  }
}
// Polígono sem antisserrilhado (pixels nítidos).
function polyPx(ctx, pts, color) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  ctx.fillStyle = color;
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
    const cy = y + 0.5; let inside = [];
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > cy) !== (yj > cy)) inside.push(xi + ((cy - yi) / (yj - yi)) * (xj - xi));
    }
    inside.sort((a, b) => a - b);
    for (let k = 0; k + 1 < inside.length; k += 2) {
      const a = Math.round(inside[k]), b = Math.round(inside[k + 1]);
      if (b > a) ctx.fillRect(a, y, b - a, 1);
    }
  }
}
const lerp2 = (A, B, k) => [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k];
const off = (P, v, k) => [P[0] + v[0] * k, P[1] + v[1] * k];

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
    const x = p[0] - pivot[0], y = p[1] - pivot[1];
    return [ox + pivot[0] + x * cr - y * sr, oy + pivot[1] + x * sr + y * cr];
  };

  const hip = [0, -(LEG_T + LEG_S) + P.bob * s];
  const tAng = 180 - P.lean;
  const neck = add(hip, dir(tAng, TORSO));
  const head = add(neck, dir(tAng, 4 * s));
  const shF = add(add(neck, dir(tAng, -1.4 * s)), [1 * s, 0]);
  const shB = add(add(neck, dir(tAng, -1.4 * s)), [-1 * s, 0]);
  const kneeF = add(hip, dir(P.tF, LEG_T)), footF = add(kneeF, dir(P.sF, LEG_S));
  const kneeB = add(hip, dir(P.tB, LEG_T)), footB = add(kneeB, dir(P.sB, LEG_S));
  const elbF = add(shF, dir(P.aUF, ARM_U)), handF = add(elbF, dir(P.aLF, ARM_L));
  const elbB = add(shB, dir(P.aUB, ARM_U)), handB = add(elbB, dir(P.aLB, ARM_L));

  const legW = Math.max(2, Math.round(2.8 * s * bulk));
  const armW = Math.max(2, Math.round(2.4 * s * bulk));
  const torsoW = Math.max(4, Math.round(6 * s * bulk));
  const L = (a, b, w, c, o) => limb(ctx, T(a), T(b), w, c, o);
  const armored = !!look.shoulder || look.armor;

  // eixo do tronco em coordenadas do quadro
  const H = T(hip), N = T(neck);
  const u0 = [N[0] - H[0], N[1] - H[1]], ul = Math.hypot(u0[0], u0[1]) || 1;
  const u = [u0[0] / ul, u0[1] / ul];
  const v = [-u[1], u[0]]; // aponta para a frente do personagem
  const vf = v[0] >= 0 ? v : [-v[0], -v[1]];

  // capa (atrás de tudo), com dobras e barra esfarrapada
  if (look.cape) {
    const sway = (P.cape || 0) * s;
    const capeD = look.capeDark || shade(look.cape, -0.35);
    const top1 = T(add(neck, [-1.6 * s, 0.6 * s])), top2 = T(add(neck, [1.4 * s, 0.4 * s]));
    const len = 9 * s;
    const botA = T(add(hip, [0.5 * s - sway * 0.3, len * 0.85]));
    const botB = T(add(hip, [-4 * s - sway * 0.7, len * 0.75]));
    const botC = T(add(hip, [-7.5 * s - sway, len * 0.45]));
    polyPx(ctx, [top1, top2, botA, botB, botC], capeD);
    polyPx(ctx, [top1, lerp2(top1, top2, 0.5), lerp2(botA, botB, 0.4), botC], look.cape);
    // dobras
    thickLine(ctx, ...lerp2(top1, top2, 0.4), ...lerp2(botB, botC, 0.3), 1, capeD);
    thickLine(ctx, ...lerp2(top1, top2, 0.15), ...lerp2(botB, botC, 0.75), 1, shade(look.cape, 0.18));
    // barra esfarrapada
    for (let k = 0.15; k < 1; k += 0.3) { const p = lerp2(botA, botC, k); polyPx(ctx, [[p[0] - 1.2 * s, p[1] - 0.5], [p[0] + 1.2 * s, p[1] - 0.5], [p[0], p[1] + 1.8 * s]], capeD); }
  }

  // braço de trás + arma secundária
  const armBack = look.armDark || shade(look.arm || look.body, -0.38);
  if (look.offhand === 'dagger' && !P.hideB) drawWeapon(ctx, 'dagger', T, handB, P.wB + rot, s, look, true);
  L(shB, elbB, armW, armBack);
  L(elbB, handB, armW, armBack);
  if (look.offhand === 'book') {
    const Hb = T(handB);
    px(ctx, Hb[0] - 2 * s, Hb[1] - 2.5 * s, Math.ceil(4.5 * s), Math.ceil(5.5 * s), shade(look.offColor || '#5a2a3a', -0.3));
    px(ctx, Hb[0] - 1.5 * s, Hb[1] - 2 * s, Math.ceil(3.5 * s), Math.ceil(4.5 * s), look.offColor || '#5a2a3a');
    px(ctx, Hb[0] + 1.5 * s, Hb[1] - 2 * s, 1, Math.ceil(4.5 * s), '#e8dcc0');
  }

  // perna de trás
  const legDark = look.legsDark || shade(look.legs, -0.38);
  L(hip, kneeB, legW, legDark);
  L(kneeB, footB, legW, legDark);
  L(lerp2(kneeB, footB, 0.5), footB, legW, shade(look.boots || '#2a2228', -0.3));
  boot(ctx, T(footB), s, shade(look.boots || '#2a2228', -0.3));

  // tronco: ombros largos, cintura estreita, em 3 tons
  const body = look.body, bodyD = look.bodyDark || shade(body, -0.35), bodyL = shade(body, 0.2);
  const hs = torsoW * 0.62, hw = torsoW * 0.42;
  const sh = off(N, u, -0.6 * s);
  const tq = [off(sh, v, hs), off(sh, v, -hs), off(H, v, -hw), off(H, v, hw)];
  polyPx(ctx, tq, bodyD);
  polyPx(ctx, [off(sh, v, hs - 1), off(sh, v, -hs + 0.5), off(H, v, -hw + 0.5), off(H, v, hw - 1)], body);
  thickLine(ctx, ...off(sh, v, -hs + 1), ...off(H, v, -hw + 1), 1, bodyL);
  const chestC = look.chest;
  if (chestC) {
    if (armored) {
      // peitoral em placas sobrepostas
      const cp = [off(off(sh, u, -1), v, hs - 1.5), off(off(sh, u, -1), v, -hs + 1.5), off(off(H, u, 2.5 * s), v, -hw + 1), off(off(H, u, 2.5 * s), v, hw - 1)];
      polyPx(ctx, cp, shade(chestC, -0.25));
      polyPx(ctx, [cp[0], lerp2(cp[0], cp[1], 0.65), lerp2(cp[3], cp[2], 0.65), cp[3]], chestC);
      for (let k = 0.3; k < 1; k += 0.3) thickLine(ctx, ...lerp2(cp[1], cp[2], k), ...lerp2(cp[0], cp[3], k), 1, shade(chestC, -0.35));
      const hl = lerp2(cp[0], cp[1], 0.35); px(ctx, hl[0], hl[1], 1, 1, shade(chestC, 0.45));
    } else {
      // gola/colete e cordões
      thickLine(ctx, ...off(sh, v, 0.5), ...off(H, v, hw * 0.4), Math.max(1, Math.round(s)), chestC);
      const c1 = off(off(sh, u, -1.5 * s), v, 0.8);
      px(ctx, c1[0], c1[1], 1, 1, shade(chestC, 0.3));
    }
  }
  // cinto com fivela
  if (look.belt) {
    const b0 = off(off(H, u, 1.2 * s), v, -hw - 0.5), b1 = off(off(H, u, 1.2 * s), v, hw + 0.5);
    thickLine(ctx, b0[0], b0[1], b1[0], b1[1], Math.max(1, Math.round(1.2 * s)), look.belt);
    const bk = lerp2(b0, b1, 0.62); px(ctx, bk[0], bk[1] - 0.5, 1, Math.max(1, Math.round(s)), '#e0c060');
  }
  // fraldão da túnica (quebra a silhueta "palito" entre tronco e pernas)
  if (!look.robe && look.skirt !== false) {
    const skirt = look.skirt || (armored ? shade(look.chest || body, -0.2) : bodyD);
    const sk = [off(H, v, -hw - 0.5), off(H, v, hw + 0.5), off(off(H, u, -3.4 * s), v, hw + 1.4 + Math.max(0, P.tF) * 0.02 * s), off(off(H, u, -3 * s), v, -hw - 1.2)];
    polyPx(ctx, sk, skirt);
    thickLine(ctx, ...lerp2(sk[0], sk[1], 0.5), ...lerp2(sk[2], sk[3], 0.5), 1, shade(skirt, -0.3));
    thickLine(ctx, ...sk[3], ...sk[2], 1, shade(skirt, -0.25));
  }

  // perna da frente
  L(hip, kneeF, legW, look.legs);
  L(kneeF, footF, legW, look.legs);
  L(lerp2(kneeF, footF, 0.5), footF, legW, look.boots || '#2a2228');
  { const cuff = T(lerp2(kneeF, footF, 0.5)); px(ctx, cuff[0] - legW / 2, cuff[1] - 0.5, legW, 1, shade(look.boots || '#2a2228', 0.35)); }
  if (armored) { const K = T(kneeF); px(ctx, K[0] - 1, K[1] - 1, 2, 2, look.shoulder); }
  boot(ctx, T(footF), s, look.boots || '#2a2228');

  // manto sobre as pernas, com dobras e barra
  if (look.robe) {
    const kF = add(hip, dir(P.tF, LEG_T * 1.3)), kB = add(hip, dir(P.tB, LEG_T * 1.3));
    const pts = [T(add(hip, [-3.2 * s, -1 * s])), T(add(hip, [3.2 * s, -1 * s])), T(add(kF, [3 * s, 1.5 * s])), T(add(kB, [-3 * s, 1.5 * s]))];
    polyPx(ctx, pts, shade(look.robe, -0.3));
    polyPx(ctx, [pts[0], lerp2(pts[0], pts[1], 0.75), lerp2(pts[3], pts[2], 0.7), pts[3]], look.robe);
    thickLine(ctx, ...lerp2(pts[0], pts[1], 0.45), ...lerp2(pts[3], pts[2], 0.4), 1, shade(look.robe, -0.4));
    thickLine(ctx, ...lerp2(pts[0], pts[1], 0.2), ...lerp2(pts[3], pts[2], 0.15), 1, shade(look.robe, 0.2));
    thickLine(ctx, ...pts[3], ...pts[2], 1, look.trim || look.belt || shade(look.robe, 0.35));
  }

  // escudo redondo com aro e umbo
  if (look.offhand === 'shield') {
    const Hs = T(handB);
    const rr = 4.6 * s;
    disc(ctx, Hs[0], Hs[1], rr, look.shieldDark || '#4a3a2a');
    disc(ctx, Hs[0] - 0.4, Hs[1] - 0.4, rr - 1.2, look.shield || '#7a6040');
    for (let k = -1; k <= 1; k += 2) thickLine(ctx, Hs[0] + k * rr * 0.45, Hs[1] - rr + 1.5, Hs[0] + k * rr * 0.45, Hs[1] + rr - 1.5, 1, shade(look.shield || '#7a6040', -0.25));
    disc(ctx, Hs[0], Hs[1], 1.4 * s, look.shieldBoss || '#c8b070');
    px(ctx, Hs[0] - 1, Hs[1] - 1, 1, 1, '#fff4c8');
    px(ctx, Hs[0] - rr * 0.6, Hs[1] - rr * 0.6, 1, 1, shade(look.shield || '#7a6040', 0.4));
  }

  // cabeça
  drawHead(ctx, look, T(head), s, P);

  // arma principal e braço da frente
  if (look.weapon && !P.hideW) drawWeapon(ctx, look.weapon, T, handF, P.w + rot, s, look, false, P);
  const armC = look.arm || look.body;
  L(shF, elbF, armW, armC);
  L(elbF, handF, armW, armC);
  if (armored) { const E = T(elbF); px(ctx, E[0] - 1, E[1] - 1, 2, 2, look.shoulder); }
  const hf = T(handF);
  const glove = look.glove || look.skin;
  px(ctx, hf[0] - 1.5, hf[1] - 1.5, 3, 3, shade(glove, -0.3)); px(ctx, hf[0] - 1.5, hf[1] - 1.5, 2, 2, glove);
  if (look.shoulder) {
    // ombreira em camadas
    const sp = T(shF), r0 = 2.2 * s * bulk;
    disc(ctx, sp[0], sp[1], r0, shade(look.shoulder, -0.35));
    disc(ctx, sp[0] - 0.5, sp[1] - 0.6, r0 - 0.9, look.shoulder);
    px(ctx, sp[0] - r0 * 0.5, sp[1] - r0 * 0.6, 1, 1, shade(look.shoulder, 0.5));
    thickLine(ctx, sp[0] - r0, sp[1] + r0 * 0.3, sp[0] + r0, sp[1] + r0 * 0.3, 1, shade(look.shoulder, -0.4));
  }
  return { hand: hf, head: T(head) };
}

function boot(ctx, p, s, color) {
  const w = Math.max(3, Math.round(4 * s)), h = Math.max(2, Math.round(2.4 * s));
  const x = Math.round(p[0] - 1.6 * s), y = Math.round(p[1] - 1.6 * s);
  px(ctx, x, y, w, h, color);
  px(ctx, x + w - 1, y + 1, 1, h - 1, shade(color, -0.25));       // biqueira
  px(ctx, x, y + h - 1, w, 1, shade(color, -0.45));               // sola
  px(ctx, x, y, Math.max(1, w - 2), 1, shade(color, 0.3));        // brilho do couro
}

function drawHead(ctx, look, c, s, P) {
  const r = 3.7 * s * (look.headScale || 1);
  const [x, y] = c;
  const kind = look.head || 'hair';
  const skin = look.skin, skinD = shade(skin, -0.28);
  const eyeAt = [x + r * 0.5, y - 0.2 * s];
  const glowEye = look.eye && /^#(?:[c-f]|[89ab][0-9a-f][c-f])/i.test(look.eye);
  if (kind === 'hood') {
    const hood = look.hood || '#3a2a4a', hoodD = shade(hood, -0.35);
    // caimento do capuz sobre os ombros
    polyPx(ctx, [[x - r - 1.2 * s, y - 0.5 * s], [x + r * 0.2, y + r * 0.6], [x + r * 0.3, y + r + 2.2 * s], [x - r - 1.8 * s, y + r + 1.2 * s]], hoodD);
    disc(ctx, x - 0.6 * s, y - 0.5 * s, r + 1 * s, hoodD);
    disc(ctx, x - 0.9 * s, y - 0.9 * s, r + 0.2 * s, hood);
    px(ctx, x - r * 0.5, y - r - 0.5 * s, Math.ceil(r * 0.6), 1, shade(hood, 0.3));
    // ponta do capuz
    polyPx(ctx, [[x - r * 0.6, y - r - 0.2 * s], [x - r - 2.5 * s, y - r + 1.2 * s], [x - r * 0.2, y - r * 0.4]], hood);
    // rosto na sombra do capuz
    disc(ctx, x + 1.1 * s, y + 0.6 * s, r * 0.66, shade(skin, -0.42));
    disc(ctx, x + 1.5 * s, y + 1.1 * s, r * 0.45, skinD);
    if (look.mask) px(ctx, x + 0.2 * s, y + 1 * s, Math.ceil(r * 1.1), Math.ceil(r * 0.7), look.mask);
    px(ctx, eyeAt[0], eyeAt[1], 1, 1, glowEye ? look.eye : '#0a080c');
    if (glowEye) px(ctx, eyeAt[0] - 2 * s, eyeAt[1], 1, 1, shade(look.eye, -0.3));
  } else if (kind === 'helm') {
    const helm = look.helm || '#8a8f98';
    disc(ctx, x, y + 0.5 * s, r * 0.9, skinD);
    disc(ctx, x - 0.3 * s, y - 0.5 * s, r + 0.5 * s, shade(helm, -0.38));
    disc(ctx, x - 0.8 * s, y - 1 * s, r - 0.3 * s, helm);
    px(ctx, x - r * 0.6, y - r * 0.7, 2, 1, shade(helm, 0.5)); px(ctx, x - r * 0.75, y - r * 0.4, 1, 1, shade(helm, 0.35));
    // viseira com fenda e guarda-nariz
    px(ctx, x - 0.2 * s, y - 0.4 * s, Math.ceil(r + 1.6 * s), Math.max(1, Math.round(s)), '#0a0a10');
    px(ctx, x + r * 0.55, y - 0.4 * s, 1, Math.ceil(2.6 * s), shade(helm, -0.15));
    px(ctx, x - r * 0.2, y + r * 0.5, Math.ceil(r), 1, shade(helm, -0.45));
    if (glowEye) px(ctx, eyeAt[0], eyeAt[1] - 0.4 * s, 1, 1, look.eye);
    if (look.plume) {
      const sway = (P.cape || 0) * 0.3 * s;
      for (let k = 0; k < 5; k++) {
        const px_ = x - 0.5 * s - k * 1.4 * s - sway * k * 0.2, py = y - r - 1.4 * s + k * k * 0.25 * s;
        disc(ctx, px_, py, (1.6 - k * 0.15) * s, k % 2 ? shade(look.plume, -0.25) : look.plume);
      }
      px(ctx, x - 1 * s, y - r - 2.6 * s, Math.ceil(1.5 * s), 1, shade(look.plume, 0.35));
    }
  } else if (kind === 'skull') {
    disc(ctx, x, y, r, shade(skin, -0.25));
    disc(ctx, x - 0.4, y - 0.4, r - 0.8, skin);
    px(ctx, x + 0.3 * s, y - 0.6 * s, Math.ceil(1.6 * s), Math.ceil(1.6 * s), '#0a0808');
    px(ctx, x + 0.6 * s, y - 0.3 * s, 1, 1, look.eye || '#c0ff60');
    px(ctx, x - 1 * s, y + 1.6 * s, Math.ceil(3 * s), Math.max(1, Math.round(s)), shade(skin, -0.45));
  } else if (kind === 'cap') {
    // elmo aberto: rosto à mostra, calota com faixa e rebites
    disc(ctx, x, y, r, skinD);
    disc(ctx, x + 0.5, y - 0.3, r - 0.7, skin);
    if (look.beard && look.hair) polyPx(ctx, [[x - 0.5 * s, y + 1 * s], [x + r + 0.5, y + 0.8 * s], [x + r * 0.4, y + r + 2 * s], [x - 0.8 * s, y + r]], look.beard === true ? look.hair : look.beard);
    px(ctx, eyeAt[0], eyeAt[1], 1, Math.max(1, Math.round(1.2 * s)), '#16121a');
    const cap = look.helm || '#7a5a38', capD = shade(cap, -0.38);
    ctx.save(); ctx.beginPath(); ctx.rect(x - r - 4 * s, y - r - 5 * s, 2 * r + 8 * s, r + 4.3 * s); ctx.clip();
    disc(ctx, x - 0.4 * s, y - 0.6 * s, r + 0.6 * s, capD);
    disc(ctx, x - 0.8 * s, y - 1.1 * s, r - 0.2 * s, cap);
    ctx.restore();
    px(ctx, x - r - 0.6 * s, y - 0.8 * s, Math.ceil(2 * r + 1.4 * s), Math.max(1, Math.round(s)), capD);
    px(ctx, x - r * 0.5, y - r * 0.75, 2, 1, shade(cap, 0.45));
    px(ctx, x + r * 0.3, y - 0.8 * s, 1, 1, shade(cap, 0.55)); px(ctx, x - r * 0.4, y - 0.8 * s, 1, 1, shade(cap, 0.55));
  } else {
    // rosto: lado de trás na sombra, bochecha clara, orelha
    disc(ctx, x, y, r, skinD);
    disc(ctx, x + 0.5, y - 0.3, r - 0.7, skin);
    px(ctx, x - 0.5 * s, y + 0.2 * s, 1, Math.ceil(1.4 * s), shade(skin, -0.4));
    if (look.hair) {
      const hair = look.hair, hairD = shade(hair, -0.35), hairL = shade(hair, 0.3);
      disc(ctx, x - 0.9 * s, y - 1 * s, r * 0.98, hairD);
      disc(ctx, x - 1.2 * s, y - 1.5 * s, r * 0.78, hair);
      px(ctx, x - r, y - 0.5 * s, Math.ceil(1.8 * s), Math.ceil(r + 2 * s), hairD);
      px(ctx, x + r * 0.1, y - r * 0.9, Math.ceil(r * 0.8), Math.ceil(1.2 * s), hair); // franja
      px(ctx, x - r * 0.5, y - r * 0.75, 2, 1, hairL);
      px(ctx, x - r * 0.1, y - r * 0.55, 1, 1, hairL);
      if (look.beard) { polyPx(ctx, [[x - 0.5 * s, y + 1 * s], [x + r + 0.5, y + 0.8 * s], [x + r * 0.4, y + r + 2 * s], [x - 0.8 * s, y + r]], look.beard === true ? hair : look.beard); }
    }
    px(ctx, eyeAt[0], eyeAt[1], 1, Math.max(1, Math.round(1.2 * s)), look.eye || '#16121a');
    px(ctx, eyeAt[0] - 0.5, eyeAt[1] - 1.2 * s, 2, 1, shade(look.hair || skin, -0.2)); // sobrancelha
  }
  if (look.ears) { polyPx(ctx, [[x - r * 0.2, y - 0.5 * s], [x - r * 0.9, y - r - 2.2 * s], [x - r * 0.6, y + 0.5 * s]], skin); }
  if (look.mask && kind !== 'hood') px(ctx, x - 0.2 * s, y + 0.5 * s, Math.ceil(r + 1 * s), Math.ceil(r * 0.8), look.mask);
  if (look.horns) {
    thickLine(ctx, x - 1 * s, y - r, x - 3.5 * s, y - r - 4 * s, Math.max(2, Math.round(1.4 * s)), shade(look.horns, -0.3));
    thickLine(ctx, x + 1.5 * s, y - r, x + 3 * s, y - r - 4.5 * s, Math.max(2, Math.round(1.4 * s)), look.horns);
    px(ctx, x + 3 * s, y - r - 4.5 * s, 1, 1, shade(look.horns, 0.4));
  }
}

function drawWeapon(ctx, kind, T, hand, angle, s, look, back, P = {}) {
  const H0 = hand;
  const seg = (from, to) => [T(add(H0, dir(angle, from))), T(add(H0, dir(angle, to)))];
  const L = (from, to, w, c) => { const [A, B] = seg(from, to); thickLine(ctx, A[0], A[1], B[0], B[1], w, c); };
  const LL = (from, to, w, c, o) => { const [A, B] = seg(from, to); limb(ctx, A, B, w, c, o); };
  const steel = look.steel || '#c9ced8', steelD = shade(steel, -0.38), steelL = shade(steel, 0.35);
  const wood = look.wood || '#6b4a2b';
  const glow = look.glow || '#ff9a3c';
  const w1 = Math.max(1, Math.round(s));
  const w2 = Math.max(2, Math.round(2 * s));
  const edge = (from, to, sideK, c) => { // filete paralelo à lâmina
    const [A, B] = seg(from, to); const n = litNormal(A, B);
    thickLine(ctx, A[0] + n[0] * sideK, A[1] + n[1] * sideK, B[0] + n[0] * sideK, B[1] + n[1] * sideK, 1, c);
  };
  switch (kind) {
    case 'sword': {
      L(-2.2 * s, 1.5 * s, w2, shade(wood, -0.2));
      const pm = T(add(H0, dir(angle, -2.6 * s))); px(ctx, pm[0] - 1, pm[1] - 1, 2, 2, look.guard || '#b08a3a');
      const g = T(add(H0, dir(angle, 1.6 * s)));
      const p1 = dir(angle + 90, 2.8 * s);
      thickLine(ctx, g[0] - p1[0], g[1] - p1[1], g[0] + p1[0], g[1] + p1[1], w2, shade(look.guard || '#b08a3a', -0.25));
      thickLine(ctx, g[0] - p1[0], g[1] - p1[1], g[0] + p1[0], g[1] + p1[1], w1, look.guard || '#b08a3a');
      L(2 * s, 12.5 * s, w2 + (s >= 1.3 ? 1 : 0), steelD);
      L(2 * s, 11.5 * s, w1, steel);
      edge(2.5 * s, 11 * s, 0.6, steelL);
      const tip = T(add(H0, dir(angle, 12.6 * s))); px(ctx, tip[0], tip[1], 1, 1, '#ffffff');
      break;
    }
    case 'greatsword': {
      L(-4 * s, 2 * s, w2, shade(wood, -0.2));
      const g = T(add(H0, dir(angle, 2.2 * s)));
      const p1 = dir(angle + 90, 3.4 * s);
      thickLine(ctx, g[0] - p1[0], g[1] - p1[1], g[0] + p1[0], g[1] + p1[1], w2, look.guard || '#b08a3a');
      L(3 * s, 17.5 * s, Math.max(3, Math.round(3.2 * s)), steelD);
      L(3 * s, 16.5 * s, w2, steel);
      edge(3.5 * s, 16 * s, 1, steelL);
      L(4 * s, 12 * s, 1, steelD); // sulco
      break;
    }
    case 'axe': {
      LL(-3 * s, 11 * s, w2, wood);
      const tip = add(H0, dir(angle, 9 * s));
      const p = dir(angle - 90, 4.5 * s), q = dir(angle, 3.4 * s);
      const pts = [tip, add(tip, q), add(add(tip, q), p), add(tip, [p[0] * 1.2 - q[0] * 0.6, p[1] * 1.2 - q[1] * 0.6])].map(T);
      polyPx(ctx, pts, steelD);
      polyPx(ctx, [pts[0], pts[1], lerp2(pts[1], pts[2], 0.7), lerp2(pts[0], pts[3], 0.7)], steel);
      thickLine(ctx, ...pts[2], ...pts[3], 1, steelL);
      break;
    }
    case 'staff': {
      LL(-9 * s, 10.5 * s, w2, wood);
      for (let k = -6; k < 10; k += 4) { const q = T(add(H0, dir(angle, k * s))); px(ctx, q[0] - 1, q[1], 2, 1, shade(wood, 0.35)); }
      // garras que seguram o cristal
      const base = add(H0, dir(angle, 10.5 * s));
      for (const sgn of [-1, 1]) { const a = T(base), b = T(add(base, add(dir(angle, 3 * s), dir(angle + 90, sgn * 2.4 * s)))); thickLine(ctx, a[0], a[1], b[0], b[1], 1, shade(wood, -0.2)); }
      const c = T(add(H0, dir(angle, 13 * s)));
      const R = 2.4 * s;
      polyPx(ctx, [[c[0], c[1] - R - 1], [c[0] + R, c[1]], [c[0], c[1] + R + 1], [c[0] - R, c[1]]], shade(glow, -0.35));
      polyPx(ctx, [[c[0], c[1] - R], [c[0] + R * 0.5, c[1]], [c[0], c[1] + R * 0.6], [c[0] - R * 0.7, c[1]]], glow);
      px(ctx, c[0] - 1, c[1] - R * 0.4, 1, 2, '#fff6dc');
      break;
    }
    case 'bow': {
      const C = add(H0, dir(angle, 1 * s));
      const pts = [];
      for (let k = -1; k <= 1.001; k += 0.125) {
        const curl = Math.abs(k) > 0.85 ? -1.2 * s : 0; // pontas recurvadas
        pts.push(T(add(add(C, dir(angle + 90, 8.5 * s * k)), dir(angle, 3.4 * s * (1 - k * k) + curl))));
      }
      for (let i = 0; i < pts.length - 1; i++) limb(ctx, pts[i], pts[i + 1], w2, wood);
      const mid = pts[Math.floor(pts.length / 2)]; px(ctx, mid[0] - 1, mid[1] - 1, 2, 3, '#3a2418');
      const top = pts[0], bot = pts[pts.length - 1];
      const pull = T(add(C, dir(angle, -(P.draw || 0) * 7 * s)));
      thickLine(ctx, top[0], top[1], pull[0], pull[1], 1, '#e8e0c8');
      thickLine(ctx, bot[0], bot[1], pull[0], pull[1], 1, '#e8e0c8');
      if ((P.draw || 0) > 0.2) {
        const tip = T(add(C, dir(angle, 7 * s)));
        thickLine(ctx, pull[0], pull[1], tip[0], tip[1], 1, look.arrow || '#d8c090');
        px(ctx, tip[0] - 1, tip[1] - 1, 2, 2, '#d0d4dc');
        px(ctx, pull[0] - 1, pull[1] - 1, 2, 2, '#a03030');
      }
      break;
    }
    case 'dagger': {
      L(-1.4 * s, 1 * s, w2, look.guard || '#3a2a30');
      const g = T(add(H0, dir(angle, 1.2 * s))), p1 = dir(angle + 90, 1.6 * s);
      thickLine(ctx, g[0] - p1[0], g[1] - p1[1], g[0] + p1[0], g[1] + p1[1], 1, shade(steel, -0.2));
      L(1 * s, 7.5 * s, w1 + (s > 1 ? 1 : 0) + 1, back ? shade(steelD, -0.2) : steelD);
      L(1.2 * s, 7 * s, 1, back ? steelD : steel);
      if (!back) { const tip = T(add(H0, dir(angle, 7.6 * s))); px(ctx, tip[0], tip[1], 1, 1, '#ffffff'); }
      break;
    }
    case 'harpoon': {
      LL(-8 * s, 14 * s, w1 + 1, wood);
      L(14 * s, 18.5 * s, w2, steelD); L(14 * s, 18 * s, 1, steel);
      for (const sgn of [-1, 1]) { const b = T(add(H0, dir(angle, 15 * s))), pp = dir(angle - 140 * sgn, 3 * s); thickLine(ctx, b[0], b[1], b[0] + pp[0], b[1] + pp[1], 1, steel); }
      for (let k = -4; k < 12; k += 5) { const q = T(add(H0, dir(angle, k * s))); px(ctx, q[0], q[1], 1, 1, '#2a2018'); }
      break;
    }
    case 'club': {
      LL(-2 * s, 6 * s, w2, wood);
      LL(5 * s, 11.5 * s, Math.max(3, Math.round(4.4 * s)), shade(wood, -0.1));
      for (let k = 6; k < 11; k += 2.2) { const q = T(add(add(H0, dir(angle, k * s)), dir(angle + 90, 2.2 * s))); px(ctx, q[0], q[1], 1, 1, '#8a8a90'); }
      break;
    }
    case 'pick': {
      LL(-3 * s, 11 * s, w2, wood);
      const tip = add(H0, dir(angle, 10 * s));
      const n = dir(angle + 90, 5.5 * s), back = dir(angle, -1.6 * s);
      const A = T(add(add(tip, n), back)), B = T(add(add(tip, [-n[0], -n[1]]), back)), C = T(tip);
      thickLine(ctx, C[0], C[1], A[0], A[1], w2, steelD); thickLine(ctx, C[0], C[1], B[0], B[1], w2, steelD);
      thickLine(ctx, C[0], C[1], A[0], A[1], w1, steel); px(ctx, B[0], B[1], 1, 1, steelL);
      break;
    }
    case 'anchor': {
      LL(-4 * s, 17 * s, Math.max(3, Math.round(2 * s)), '#3c4448');
      const tip = add(H0, dir(angle, 17 * s));
      const cb = dir(angle + 90, 4 * s);
      const cbA = T(add(add(H0, dir(angle, 6 * s)), cb)), cbB = T(add(add(H0, dir(angle, 6 * s)), [-cb[0], -cb[1]]));
      limb(ctx, cbA, cbB, Math.max(2, Math.round(1.4 * s)), '#3c4448');
      const fl = dir(angle + 90, 7 * s), back2 = dir(angle, -5 * s);
      const t = T(tip), f1 = T(add(add(tip, fl), back2)), f2 = T(add(add(tip, [-fl[0], -fl[1]]), back2));
      limb(ctx, t, f1, Math.max(3, Math.round(1.8 * s)), '#566064');
      limb(ctx, t, f2, Math.max(3, Math.round(1.8 * s)), '#566064');
      disc(ctx, f1[0], f1[1], 1.3 * s, '#6e787c'); disc(ctx, f2[0], f2[1], 1.3 * s, '#6e787c');
      // ferrugem e algas
      px(ctx, t[0], t[1] - 1, 2, 1, '#7a4a2a'); px(ctx, cbA[0], cbA[1] + 1, 1, 2, '#3a6a4a');
      break;
    }
    case 'scythe': {
      LL(-8 * s, 14 * s, w2, wood);
      const tip = add(H0, dir(angle, 14 * s));
      const pts = [];
      for (let k = 0; k <= 1.001; k += 0.2) pts.push(T(add(tip, add(dir(angle - 90, 9 * s * k), dir(angle, -3 * s * k * k)))));
      for (let i = 0; i < pts.length - 1; i++) { thickLine(ctx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w2, steelD); thickLine(ctx, pts[i][0], pts[i][1] - 0.5, pts[i + 1][0], pts[i + 1][1] - 0.5, 1, steelL); }
      break;
    }
    case 'claw': {
      for (let i = -1; i <= 1; i++) { const a = T(add(add(H0, dir(angle, 1 * s)), dir(angle + 90, i * 1.2 * s))), b = T(add(add(H0, dir(angle, 5 * s)), dir(angle + 90, i * 1.6 * s))); thickLine(ctx, a[0], a[1], b[0], b[1], 1, steel); }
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
