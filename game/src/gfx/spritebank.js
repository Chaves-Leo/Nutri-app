// Banco de sprites: gera (uma vez) e cacheia quadros de animação a partir de especificações de dados.
// Para trocar por arte final, basta devolver o mesmo formato {W,H,ox,oy,anims{frames[{img,flip}]}}.
import { makeCanvas, silhouette, mirror, shadeVolumeData, outlineData } from './pixel.js';
import { drawHumanoid, samplePose, COMMON_ANIMS } from './rig.js';
import { drawQuad, drawFlyer, drawPlant, QUAD_ANIMS, FLY_ANIMS, PLANT_ANIMS } from './creatures.js';

const cache = new Map();
const KINDS = {
  humanoid: { draw: drawHumanoid, anims: COMMON_ANIMS },
  quad: { draw: drawQuad, anims: QUAD_ANIMS },
  flyer: { draw: drawFlyer, anims: FLY_ANIMS },
  plant: { draw: drawPlant, anims: PLANT_ANIMS },
};

export function getSprite(spec) {
  if (!spec || !spec.key) throw new Error('Especificação de sprite sem "key"');
  let sp = cache.get(spec.key);
  if (!sp) { sp = bake(spec); cache.set(spec.key, sp); }
  return sp;
}
export function clearSpriteCache() { cache.clear(); }

function bake(spec) {
  const kind = KINDS[spec.kind || 'humanoid'];
  if (!kind) throw new Error('Tipo de sprite desconhecido: ' + spec.kind);
  const s = spec.look.scale || 1;
  const W = Math.ceil((spec.frameW || 72) * s), H = Math.ceil((spec.frameH || 64) * s);
  const ox = Math.floor(W / 2), oy = H - Math.ceil(6 * s);
  const anims = { ...kind.anims, ...(spec.anims || {}) };
  const out = { W, H, ox, oy, anims: {} };
  // Desenha num canvas de trabalho na CPU, processa os pixels uma vez e copia para o quadro final.
  const [sc, sctx] = makeCanvas(W, H, { read: true });
  for (const [name, anim] of Object.entries(anims)) {
    const frames = [];
    for (let i = 0; i < anim.frames; i++) {
      const pose = samplePose(anim, i, spec.base || {}, spec.genOpt);
      sctx.clearRect(0, 0, W, H);
      kind.draw(sctx, spec.look, pose, ox, oy);
      const img = sctx.getImageData(0, 0, W, H);
      if (spec.shade !== false) shadeVolumeData(img.data, W, H, spec.shadeStrength ?? 1);
      outlineData(img.data, W, H, spec.outline || '#0b0910');
      const [c, ctx] = makeCanvas(W, H);
      ctx.putImageData(img, 0, 0);
      frames.push({ img: c, flip: mirror(c), flash: null, flashFlip: null });
    }
    out.anims[name] = { frames, fps: anim.fps || 10, loop: !!anim.loop, segments: anim.segments || null };
  }
  return out;
}

// Seleciona o índice do quadro.
// - loop: por tempo
// - com segmentos: phase (0 preparação, 1 golpe, 2 recuperação) + progress 0..1
// - sem segmentos: por progresso 0..1 ou tempo
export function frameIndex(anim, { time = 0, phase = -1, progress = -1 } = {}) {
  const n = anim.frames.length;
  if (anim.loop) return Math.floor(time * anim.fps) % n;
  if (anim.segments && phase >= 0) {
    const [a, b, c] = anim.segments;
    const p = Math.min(0.999, Math.max(0, progress));
    if (phase === 0) return Math.floor(p * a);
    if (phase === 1) return a + Math.floor(p * b);
    return a + b + Math.floor(p * c);
  }
  if (progress >= 0) return Math.min(n - 1, Math.floor(progress * n));
  return Math.min(n - 1, Math.floor(time * anim.fps));
}

export function drawSprite(ctx, sprite, animName, idx, x, y, facing, opts = {}) {
  const anim = sprite.anims[animName] || sprite.anims.idle;
  const fr = anim.frames[Math.max(0, Math.min(anim.frames.length - 1, idx | 0))];
  let img;
  if (opts.flash) {
    if (facing >= 0) img = fr.flash || (fr.flash = silhouette(fr.img, opts.flashColor || '#ffffff'));
    else img = fr.flashFlip || (fr.flashFlip = silhouette(fr.flip, opts.flashColor || '#ffffff'));
  } else img = facing >= 0 ? fr.img : fr.flip;
  const dx = facing >= 0 ? x - sprite.ox : x - (sprite.W - sprite.ox);
  if (opts.alpha !== undefined && opts.alpha < 1) {
    const a = ctx.globalAlpha; ctx.globalAlpha = a * opts.alpha;
    ctx.drawImage(img, Math.round(dx), Math.round(y - sprite.oy));
    ctx.globalAlpha = a;
  } else ctx.drawImage(img, Math.round(dx), Math.round(y - sprite.oy));
}
