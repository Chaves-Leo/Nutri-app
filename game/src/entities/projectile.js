// Projéteis, áreas de dano e armadilhas.
import { Entity } from './actor.js';
import { bus } from '../core/events.js';
import { overlap } from '../core/math.js';
import { TILE } from '../config.js';
import { px, thickLine, disc } from '../gfx/pixel.js';

const COLORS = {
  bolt: ['#c070ff', '#f0d0ff'], burst: ['#b060ff', '#ffe0ff'], orb: ['#8040ff', '#e8c8ff'], ice: ['#7ad8ff', '#e8faff'],
  arrow: ['#d8c090', '#ffffff'], arrowBig: ['#ffe0a0', '#ffffff'], arrowRain: ['#d8c090', '#ffffff'], knife: ['#c8d0e0', '#ffffff'],
  harpoon: ['#8a8a80', '#d0d0c0'], hook: ['#5a6064', '#9aa0a4'], shockwave: ['#9ad8d0', '#e0fff8'], fire: ['#ff8a2a', '#ffe070'],
  spit: ['#8aff60', '#e0ffd0'], thorn: ['#6a8a3a', '#d8e8a0'], spore: ['#b8e060', '#f0ffc0'], root: ['#5a3a20', '#8a6a3a'], lightning: ['#d0a0ff', '#ffffff'], debris: ['#4a5054', '#7a8084'], icicle: ['#9ad8f0', '#f0fcff'], boulder: ['#5a5e66', '#8a909a'], shard: ['#7a8088', '#c8e8ff'],
  fireball: ['#ff6a1a', '#ffe080'], cinder: ['#c03a08', '#ffb040'], flamepillar: ['#ff7a2a', '#ffe080'], flame: ['#ff6a1a', '#ffd060'], meteor: ['#e04a10', '#ffe080'],
};

export class Projectile extends Entity {
  constructor(o) {
    super(o.x - (o.w || 8) / 2, o.y - (o.h || 6) / 2, o.w || 8, o.h || 6);
    this.vx = o.vx || 0; this.vy = o.vy || 0;
    this.gravity = o.gravity || 0;
    this.life = o.life || 1;
    this.team = o.team;
    this.hitTpl = o.hit;
    this.pierce = o.pierce || 0;
    this.kind = o.kind || 'bolt';
    this.explode = o.explode || 0;
    this.ground = !!o.ground;
    this.ghost = !!o.ghost;
    this.hitSet = new Set();
    this.age = 0;
    this.onHitTarget = o.onHitTarget || null;
    this.trail = o.trail ?? true;
    this.facing = Math.sign(this.vx) || 1;
    this.reflectable = o.reflectable ?? (this.team === 'enemy');
  }

  update(dt, world) {
    this.age += dt;
    this.life -= dt;
    if (this.life <= 0) return this.expire(world, false);
    this.vy += this.gravity * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const lvl = world.level;
    if (this.ground) {
      const ahead = this.cx + Math.sign(this.vx) * 6;
      const footTy = Math.floor((this.y + this.h + 2) / TILE);
      if (lvl.solidAt(Math.floor(ahead / TILE), Math.floor((this.y + this.h - 3) / TILE))) return this.expire(world, true);
      const below = lvl.tile(Math.floor(ahead / TILE), footTy);
      if (below !== 1 && below !== 2) return this.expire(world, true);
      if (Math.random() < 0.6) world.particles.spawn({ x: this.cx + (Math.random() - 0.5) * this.w, y: this.y + this.h - 2, vx: (Math.random() - 0.5) * 30, vy: -40 - Math.random() * 60, g: 200, life: 0.4, color: COLORS[this.kind]?.[0] || '#ccc', size: 2 });
    } else if (!this.ghost && lvl.isSolidPx(this.cx, this.cy)) {
      return this.expire(world, true);
    }
    if (this.trail && Math.random() < 0.7) {
      const c = COLORS[this.kind] || COLORS.bolt;
      world.particles.spawn({ x: this.cx, y: this.cy, vx: -this.vx * 0.05, vy: -this.vy * 0.05, life: 0.25, color: c[0], size: this.kind === 'orb' ? 3 : 1, add: this.kind !== 'arrow' && this.kind !== 'harpoon' });
    }
    for (const t of world.targetsFor(this.team)) {
      if (this.hitSet.has(t) || t.dead || !overlap(this, t)) continue;
      this.hitSet.add(t);
      const res = t.receive({ ...this.hitTpl, dir: Math.sign(this.vx) || this.facing, kind: 'proj', projectile: this }, world);
      if (res?.reflected) return;
      if (res && !res.dodged) {
        if (this.onHitTarget) this.onHitTarget(t, res, world);
        bus.emit('projHit', { kind: this.kind, x: this.cx, y: this.cy });
        if (this.pierce-- <= 0) return this.expire(world, true);
      }
    }
  }

  reflect(newTeam, hitTpl) {
    this.vx = -this.vx * 1.2; this.vy = -Math.abs(this.vy) * 0.3;
    this.team = newTeam; this.hitTpl = hitTpl; this.hitSet.clear(); this.life = Math.max(this.life, 0.8);
    this.facing = Math.sign(this.vx);
  }

  expire(world, impact) {
    if (this.remove) return;
    this.remove = true;
    if (this.explode) world.explode(this.cx, this.cy, this.explode, this.team, this.hitTpl, this.kind === 'fire' || this.kind === 'fireball' || this.kind === 'meteor' ? 'fire' : 'arcane');
    if (impact) bus.emit('projEnd', { kind: this.kind, x: this.cx, y: this.cy });
  }

  draw(ctx, cx, cy, time) {
    const x = Math.round(this.cx - cx), y = Math.round(this.cy - cy);
    const [c0, c1] = COLORS[this.kind] || COLORS.bolt;
    const ang = Math.atan2(this.vy, this.vx);
    const dx = Math.cos(ang), dy = Math.sin(ang);
    switch (this.kind) {
      case 'arrow': case 'arrowRain': case 'arrowBig': case 'knife': case 'harpoon': case 'thorn': {
        const L = this.kind === 'arrowBig' ? 9 : this.kind === 'harpoon' ? 10 : this.kind === 'knife' || this.kind === 'thorn' ? 4 : 6;
        thickLine(ctx, x - dx * L, y - dy * L, x + dx * L * 0.6, y + dy * L * 0.6, this.kind === 'arrowBig' ? 2 : 1, this.kind === 'harpoon' ? '#5a4a34' : c0);
        px(ctx, x + dx * L * 0.6 - 1, y + dy * L * 0.6 - 1, 2, 2, c1);
        if (this.kind !== 'knife' && this.kind !== 'thorn') px(ctx, x - dx * L - 1, y - dy * L - 1, 2, 2, this.kind === 'arrowBig' ? '#ff8a3a' : '#a03030');
        break;
      }
      case 'hook': {
        const src = this.source;
        if (src) {
          ctx.strokeStyle = '#3a4044'; ctx.lineWidth = 1; ctx.setLineDash([2, 2]);
          ctx.beginPath(); ctx.moveTo(Math.round(src.cx - cx), Math.round(src.y + 20 - cy)); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]);
        }
        disc(ctx, x, y, 3, c0); px(ctx, x - 1, y - 1, 2, 2, c1);
        break;
      }
      case 'shockwave': {
        const h = this.h, w = this.w;
        for (let i = 0; i < w; i += 2) {
          const hh = Math.round(h * (0.4 + 0.6 * Math.abs(Math.sin((i / w) * Math.PI + time * 20))));
          px(ctx, x - w / 2 + i, y + h / 2 - hh, 2, hh, i % 4 ? c0 : c1);
        }
        break;
      }
      case 'ice': {
        thickLine(ctx, x - dx * 7, y - dy * 7, x + dx * 7, y + dy * 7, 3, c0);
        thickLine(ctx, x - dx * 4, y - dy * 4, x + dx * 8, y + dy * 8, 1, c1);
        break;
      }
      case 'orb': {
        const r = 5 + Math.sin(time * 20) * 1;
        disc(ctx, x, y, r, c0); disc(ctx, x, y, r - 2, c1);
        break;
      }
      case 'fire': disc(ctx, x, y, 3, c0); px(ctx, x - 1, y - 1, 2, 2, c1); break;
      case 'debris': px(ctx, x - 3, y - 3, 6, 6, c0); px(ctx, x - 2, y - 3, 3, 2, c1); break;
      case 'icicle': {
        // estalactite de gelo: ponta na direção do movimento
        thickLine(ctx, x - dx * 7, y - dy * 7, x + dx * 6, y + dy * 6, this.w > 12 ? 3 : 2, c0);
        thickLine(ctx, x - dx * 5, y - dy * 5 - 1, x + dx * 4, y + dy * 4 - 1, 1, c1);
        px(ctx, x + dx * 7, y + dy * 7, 1, 1, '#ffffff');
        break;
      }
      case 'boulder': {
        const r = this.w / 2;
        disc(ctx, x, y, r, '#2e3238'); disc(ctx, x - 1, y - 1, r - 1, c0);
        disc(ctx, x - r * 0.35, y - r * 0.35, r * 0.45, c1);
        const a = time * 8 * Math.sign(this.vx || 1);
        px(ctx, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, 2, 2, '#3a3e46');
        px(ctx, x + Math.cos(a + 2.4) * r * 0.6, y + Math.sin(a + 2.4) * r * 0.6, 2, 1, '#9ad8f0');
        break;
      }
      case 'shard': px(ctx, x - 2, y - 2, 4, 4, c0); px(ctx, x - 1, y - 2, 2, 1, c1); break;
      case 'fireball': {
        const r = 4 + (Math.sin(time * 30 + this.x) > 0 ? 1 : 0);
        disc(ctx, x - Math.round(dx * 3), y - Math.round(dy * 3), r - 1, '#a02a06');
        disc(ctx, x, y, r, c0); disc(ctx, x + Math.round(dx), y + Math.round(dy), r - 2, c1);
        break;
      }
      case 'cinder': {
        disc(ctx, x, y, 5, '#3a1a12'); disc(ctx, x - 1, y - 1, 4, '#5a2a1a');
        px(ctx, x - 2, y - 1, 2, 2, c1); px(ctx, x + 1, y + 1, 2, 1, c0); px(ctx, x, y - 3, 1, 1, '#ffe080');
        break;
      }
      case 'meteor': {
        const r = Math.round(this.w / 2);
        for (let k = 1; k <= 4; k++) disc(ctx, x - Math.round(dx * k * 4), y - Math.round(dy * k * 4), Math.max(1, r - k), k % 2 ? '#e04a10' : '#ff9a30');
        disc(ctx, x, y, r, '#4a1a0e'); disc(ctx, x - 1, y - 1, r - 2, c0); disc(ctx, x - 2, y - 2, Math.max(1, r - 5), c1);
        break;
      }
      case 'flamepillar': {
        // coluna de fogo que brota do chão (cresce rápido e some no fim)
        const grow = Math.min(1, this.age / 0.1) * Math.min(1, this.life / 0.15);
        const H = Math.round(this.h * grow), bx = Math.round(this.x - cx), by = Math.round(this.y + this.h - cy);
        for (let j = 0; j < H; j++) {
          const half = Math.max(2, Math.round((this.w / 2) * (1 - j / Math.max(1, H) * 0.6)));
          const wob = Math.round(Math.sin(time * 28 + j * 0.45) * 1.5);
          px(ctx, bx + this.w / 2 - half + wob, by - j, half * 2, 1, j < H * 0.3 ? '#ffe080' : j < H * 0.7 ? '#ffa030' : '#e04a10');
        }
        break;
      }
      case 'flame': {
        // chamas rasteiras que ficam queimando no chão
        const bx = Math.round(this.x - cx), by = Math.round(this.y + this.h - cy), fade = Math.min(1, this.life / 0.4);
        for (let k = 0; k < this.w; k += 3) {
          const hh = Math.round((4 + Math.abs(Math.sin(time * 9 + k * 1.3 + this.x)) * (this.h - 4)) * fade);
          px(ctx, bx + k, by - hh, 3, hh, k % 2 ? '#ff7a2a' : '#e04a10'); px(ctx, bx + k + 1, by - Math.round(hh * 0.5), 1, Math.round(hh * 0.5), '#ffd060');
        }
        break;
      }
      case 'rootspike': {
        // raiz pontiaguda que brota do chão (cresce rápido e recolhe no fim)
        const grow = Math.min(1, this.age / 0.12) * Math.min(1, this.life / 0.15);
        const H = Math.round(this.h * grow), bx = Math.round(this.x - cx), by = Math.round(this.y + this.h - cy);
        for (let j = 0; j < H; j++) {
          const half = Math.max(1, Math.round((this.w / 2) * (1 - j / Math.max(1, H)) ));
          px(ctx, bx + this.w / 2 - half, by - j, half * 2, 1, j % 5 === 0 ? '#3a2412' : '#5a3a20');
          px(ctx, bx + this.w / 2 - half, by - j, 1, 1, '#8a6a3a');
        }
        if (H > 6) for (let k = 0; k < 3; k++) px(ctx, bx + this.w / 2 + (k % 2 ? 3 : -4), by - H * (0.3 + k * 0.2), 3, 1, '#6a8a3a');
        break;
      }
      case 'spore': {
        const r = 3 + Math.sin(time * 14 + this.x) * 1;
        disc(ctx, x, y, r + 1, 'rgba(150,200,70,0.45)'); disc(ctx, x, y, r - 1, c0); px(ctx, x - 1, y - 1, 1, 1, c1);
        break;
      }
      default: {
        const r = this.kind === 'burst' ? 4 : 3;
        disc(ctx, x, y, r, c0); px(ctx, x - 1, y - 1, 2, 2, c1);
      }
    }
  }
}

// Área de dano temporária (explosões, golpes de chefe, raios)
export class HitArea {
  constructor(o) {
    this.x = o.x; this.y = o.y; this.w = o.w; this.h = o.h;
    this.team = o.team; this.hitTpl = o.hit; this.delay = o.delay || 0; this.life = o.life ?? 0.1;
    this.hitSet = new Set(); this.remove = false; this.kind = o.kind || null; this.onHitTarget = o.onHitTarget || null;
    this.fired = false; this.fx = o.fx || null;
  }
  update(dt, world) {
    if (this.delay > 0) { this.delay -= dt; return; }
    if (!this.fired) { this.fired = true; if (this.fx) this.fx(world, this); }
    this.life -= dt;
    for (const t of world.targetsFor(this.team)) {
      if (this.hitSet.has(t) || t.dead || !overlap(this, t)) continue;
      this.hitSet.add(t);
      const dir = Math.sign(t.cx - (this.x + this.w / 2)) || 1;
      const res = t.receive({ ...this.hitTpl, dir, kind: 'aoe' }, world);
      if (res && !res.dodged && this.onHitTarget) this.onHitTarget(t, res, world);
    }
    if (this.life <= 0) this.remove = true;
  }
}

// Armadilha do arqueiro
export class Trap extends Entity {
  constructor(x, y, team, hit, root, life) {
    super(x - 8, y - 6, 16, 6);
    this.team = team; this.hitTpl = hit; this.root = root; this.life = life; this.armed = 0.3;
  }
  update(dt, world) {
    this.life -= dt;
    if (this.armed > 0) this.armed -= dt;
    if (this.life <= 0) { this.remove = true; return; }
    if (this.armed > 0) return;
    for (const t of world.targetsFor(this.team)) {
      if (t.dead || !overlap({ x: this.x - 4, y: this.y - 20, w: this.w + 8, h: 26 }, t)) continue;
      t.receive({ ...this.hitTpl, dir: 1, kind: 'aoe', status: { ...(this.hitTpl.status || {}), root: this.root } }, world);
      world.particles.burst(this.cx, this.y, 14, { speed: 120, angle: -Math.PI / 2, spread: 1.4, color: '#a8a070', life: 0.4, g: 300, size: 2 });
      bus.emit('trap', { x: this.cx, y: this.y });
      this.remove = true;
      return;
    }
  }
  draw(ctx, cx, cy, time) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy);
    px(ctx, x, y + 3, 16, 3, '#4a3a22');
    for (let i = 0; i < 4; i++) px(ctx, x + 1 + i * 4, y + (this.armed > 0 ? 3 : 0), 2, 3, '#b0b0a0');
    if (Math.sin(time * 6) > 0.6) px(ctx, x + 7, y + 2, 2, 1, '#e0ffa0');
  }
}
