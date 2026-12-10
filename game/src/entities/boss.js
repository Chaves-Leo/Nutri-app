// Base de chefes: ativação, fases, escolha de ataques sem repetição excessiva, janelas de vulnerabilidade.
import { Actor, newAttackId } from './actor.js';
import { getSprite, frameIndex, drawSprite } from '../gfx/spritebank.js';
import { moveBody } from '../world/level.js';
import { bus } from '../core/events.js';
import { approach } from '../core/math.js';
import { TILE } from '../config.js';

export class Boss extends Actor {
  constructor(def, tx, ty) {
    super(tx * TILE + 8 - def.w / 2, (ty + 1) * TILE - def.h, def.w, def.h);
    this.def = def; this.id = def.id;
    this.maxHp = this.hp = def.hp;
    this.atk = def.atk; this.def_ = def.def; this.def = def.def;
    this.bossDef = def;
    this.maxPoise = this.poise = 9999;
    this.superArmor = true;
    this.mass = 6;
    this.freezeImmune = true;
    this.sprite = getSprite(def.sprite);
    this.active = false;
    this.phase = 1;
    this.state = 'dormant'; this.t = 0;
    this.cur = null; this.history = [];
    this.facing = -1;
    this.deathT = 0;
    this.isBoss = true;
    this.hitSet = new Set();
  }

  get name() { return this.bossDef.name; }
  get title() { return this.bossDef.title; }

  activate() { if (this.active) return; this.active = true; this.setState('idle'); this.idleFor = 1.0; }
  setState(s) { this.state = s; this.t = 0; }

  update(dt, world) {
    this._world = world;
    this.updateStatus(dt, world);
    if (this.status.stun) this.status.stun.t = Math.min(this.status.stun.t, 0.25);
    this.t += dt;
    if (this.dead) { this.deathT += dt; this.vx = 0; moveBody(this, world.level, dt); return; }
    if (!this.active) { moveBody(this, world.level, dt); return; }
    const p = world.player;
    const dx = p.cx - this.cx;
    if (this.phase === 1 && this.hp <= this.maxHp * this.bossDef.phase2At && this.state !== 'attack') return this.startTransition(world);
    switch (this.state) {
      case 'idle': {
        this.dmgTakenMult = 1;
        this.facing = Math.sign(dx) || this.facing;
        const speed = this.bossDef.speed * (this.phase === 2 ? 1.25 : 1);
        if (Math.abs(dx) > 70) this.vx = approach(this.vx, Math.sign(dx) * speed, 500 * dt);
        else this.vx = approach(this.vx, 0, 600 * dt);
        if (this.t >= this.idleFor && !p.dead) this.beginAttack(this.chooseAttack(world, Math.abs(dx)), world);
        break;
      }
      case 'attack': {
        const done = this.runAttack(this.cur, dt, world);
        if (done) this.endAttack();
        break;
      }
      case 'stunned': {
        this.vx = approach(this.vx, 0, 800 * dt);
        this.dmgTakenMult = 1.5;
        if (this.t >= this.stunFor) { this.dmgTakenMult = 1; this.endAttack(); }
        break;
      }
      case 'transition': {
        this.vx = 0;
        this.invuln = 0.2;
        this.runTransition(dt, world);
        if (this.t >= 1.8) { this.endAttack(); }
        break;
      }
      default: this.setState('idle');
    }
    moveBody(this, world.level, dt);
    this.clampArena(world);
  }

  clampArena(world) {
    const minX = 2 * TILE, maxX = world.level.pw - 2 * TILE - this.w;
    if (this.x < minX) { this.x = minX; this.hitWall = -1; }
    if (this.x > maxX) { this.x = maxX; this.hitWall = 1; }
  }

  beginAttack(name, world) {
    this.cur = name; this.history.push(name); if (this.history.length > 4) this.history.shift();
    this.setState('attack'); this.step = 0; this.hitSet = new Set(); this.attackId = newAttackId();
    this.facing = Math.sign(world.player.cx - this.cx) || this.facing;
    bus.emit('telegraph', { enemy: this, x: this.cx, y: this.y - 6, big: true });
  }
  endAttack() {
    this.cur = null; this.setState('idle');
    const base = this.phase === 2 ? this.bossDef.idle2 : this.bossDef.idle1;
    this.idleFor = base[0] + Math.random() * (base[1] - base[0]);
    if (this.forceNext) { const n = this.forceNext; this.forceNext = null; this.idleFor = 0.15; this.queued = n; }
  }
  stun(seconds) { this.setState('stunned'); this.stunFor = seconds; bus.emit('bossStunned', { boss: this }); }

  startTransition(world) {
    this.phase = 2; this.setState('transition'); this.cur = null;
    bus.emit('bossPhase', { boss: this, phase: 2 });
  }

  // pick com pesos, evitando repetir o mesmo ataque 3 vezes
  weighted(options) {
    if (this.queued) { const q = this.queued; this.queued = null; return q; }
    const last2 = this.history.slice(-2);
    const opts = options.filter(([n]) => !(last2.length === 2 && last2[0] === n && last2[1] === n));
    const total = opts.reduce((s, o) => s + o[1], 0);
    let r = Math.random() * total;
    for (const [n, w] of opts) { if ((r -= w) <= 0) return n; }
    return opts[0][0];
  }

  box(hb) {
    const fx = this.cx, fy = this.feetY;
    return { x: this.facing > 0 ? fx + hb.x : fx - hb.x - hb.w, y: fy + hb.y, w: hb.w, h: hb.h };
  }
  hitPlayer(world, hb, extra = {}) {
    const b = this.box(hb), p = world.player;
    if (this.hitSet.has(p) || p.dead) return false;
    if (b.x < p.x + p.w && b.x + b.w > p.x && b.y < p.y + p.h && b.y + b.h > p.y) {
      this.hitSet.add(p);
      p.receive({ source: this, team: 'enemy', power: this.atk, mult: 1, poise: 60, knock: [200, -120], dir: this.facing, kind: 'melee', ...extra }, world);
      return true;
    }
    return false;
  }

  onParried() { if (this.state === 'attack') { this.stun(1.0); } }
  onStagger() {}

  die(hit, world) {
    if (this.dead) return;
    this.dead = true; this.state = 'dead'; this.deathT = 0;
    // invocações morrem com o chefe (sem saque extra)
    for (const e of world?.entities || []) {
      if (e === this || e.dead || !e.d) continue;
      e.dead = true; e.state = 'dead'; e.deathT = 0; e.vy = -60;
      world.particles.burst(e.cx, e.cy, 10, { speed: 70, color: '#5a6a4a', life: 0.5, size: 2 });
    }
    bus.emit('bossDefeated', { boss: this, id: this.id, x: this.cx, y: this.cy });
  }

  animState() { return ['idle', { time: this.t }]; }

  draw(ctx, cx, cy, time) {
    const [name, opt] = this.animState();
    const anim = this.sprite.anims[name] || this.sprite.anims.idle;
    const idx = frameIndex(anim, opt);
    let tint = this.statusTint();
    if (this.state === 'attack' && this.telegraphing && Math.floor(time * 16) % 2 === 0) tint = '#ff3a2a';
    if (this.state === 'stunned' && Math.floor(time * 6) % 2 === 0) tint = tint || '#ffe080';
    const alpha = this.dead ? Math.max(0, 1 - (this.deathT - 2.2)) : 1;
    drawSprite(ctx, this.sprite, name, idx, this.cx - cx, this.feetY - cy, this.facing, { flash: !!tint, flashColor: tint, alpha: tint === '#ffe080' ? 0.85 : alpha });
  }
}
