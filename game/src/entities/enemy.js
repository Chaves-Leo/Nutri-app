// Inimigo genérico com comportamentos reutilizáveis (melee, ranged, lunger, shield, brute, flyer).
// Ataques sempre têm preparação visível (telegrafia) antes do golpe.
import { Actor, newAttackId } from './actor.js';
import { Projectile } from './projectile.js';
import { ENEMIES } from '../data/enemies.js';
import { getSprite, frameIndex, drawSprite } from '../gfx/spritebank.js';
import { moveBody } from '../world/level.js';
import { bus } from '../core/events.js';
import { audio } from '../core/audio.js';
import { approach } from '../core/math.js';
import { TILE } from '../config.js';
import { px } from '../gfx/pixel.js';

export class Enemy extends Actor {
  constructor(id, tx, ty, opts = {}) {
    const d = ENEMIES[id];
    if (!d) throw new Error('Inimigo desconhecido: ' + id);
    super(tx * TILE + 8 - d.w / 2, (ty + 1) * TILE - d.h, d.w, d.h);
    this.id = id; this.d = d;
    this.maxHp = this.hp = Math.round(d.hp * (opts.hpMult || 1));
    this.atk = d.atk; this.def = d.def;
    this.maxPoise = this.poise = d.poise;
    this.mass = d.poise >= 80 ? 3 : d.poise >= 30 ? 1.5 : 1;
    this.sprite = getSprite(d.sprite);
    this.state = 'idle'; this.t = 0; this.cd = 0.5 + Math.random();
    this.homeX = this.x; this.patrolDir = Math.random() < 0.5 ? -1 : 1;
    this.facing = this.patrolDir;
    this.aggro = false;
    this.flying = !!d.flying;
    this.noGravity = this.flying;
    this.hoverT = Math.random() * 6;
    this.elite = !!d.elite;
    this.key = opts.key || null;
    this.deathT = 0;
    this.comboLeft = 0;
    if (this.flying) this.y -= 20;
  }

  get player() { return this._world?.player; }

  update(dt, world) {
    this._world = world;
    this.updateStatus(dt, world);
    this.t += dt;
    if (this.cd > 0) this.cd -= dt;
    if (this.dead) {
      this.deathT += dt;
      this.vx = approach(this.vx, 0, 400 * dt);
      if (!this.flying || this.onGround) this.noGravity = false; else this.noGravity = false;
      moveBody(this, world.level, dt);
      if (this.deathT > 1.0) this.remove = true;
      return;
    }
    const p = world.player;
    const dx = p.cx - this.cx, dy = p.cy - this.cy;
    const dist = Math.abs(dx);
    const canSee = !p.dead && !p.hasBuff?.('veil');
    // detecção
    if (!this.aggro && canSee && dist < this.d.aggro && Math.abs(dy) < (this.flying ? 160 : 70)) { this.aggro = true; bus.emit('aggro', { enemy: this }); }
    if (this.aggro && (!canSee || dist > this.d.aggro * 1.9)) { this.aggro = false; if (this.state === 'chase') this.setState('idle'); }

    if (this.stunned) { this.vx = approach(this.vx, 0, 600 * dt); if (['windup', 'attack'].includes(this.state)) this.setState('recover'); this.physics(dt, world); return; }

    const B = BEHAVIORS[this.d.behavior] || BEHAVIORS.melee;
    switch (this.state) {
      case 'idle': case 'patrol': B.idle(this, dt, world); break;
      case 'chase': B.chase(this, dt, world, dx, dy, dist); break;
      case 'windup': this.vx = approach(this.vx, 0, 700 * dt); if (B.windupMove) B.windupMove(this, dt, world, dx); if (this.t >= this.d.attack.windup) this.beginStrike(world, B); break;
      case 'attack': B.attack(this, dt, world); if (this.t >= this.d.attack.active) { this.setState('recover'); if (B.endAttack) B.endAttack(this, world); } break;
      case 'recover': this.vx = approach(this.vx, 0, 500 * dt); if (B.recoverMove) B.recoverMove(this, dt, world); if (this.t >= this.d.attack.recovery) this.afterRecover(); break;
      case 'hurt': this.vx = approach(this.vx, 0, 500 * dt); if (this.t >= 0.45) this.setState(this.aggro ? 'chase' : 'idle'); break;
      case 'guardbroken': this.vx = approach(this.vx, 0, 500 * dt); if (this.t >= 1.3) this.setState('chase'); break;
      default: this.setState('idle');
    }
    if (this.aggro && (this.state === 'idle' || this.state === 'patrol')) this.setState('chase');
    this.superArmor = (this.d.behavior === 'brute' || this.elite) && (this.state === 'windup' || this.state === 'attack');
    this.physics(dt, world);
  }

  afterRecover() {
    if (this.comboLeft > 0) { this.comboLeft--; this.setState('windup'); this.t = this.d.attack.windup * 0.45; return; }
    this.setState(this.aggro ? 'chase' : 'idle');
  }

  physics(dt, world) {
    if (this.flying) { this.x += this.vx * dt; this.y += this.vy * dt; this.clampFlyer(world); }
    else moveBody(this, world.level, dt);
    if (this.y > world.level.ph + 60) { this.hp = 0; this.die({ dir: 1 }, world); }
    const hz = !this.flying && world.level.hazardUnder(this);
    if (hz === 4 || hz === 5) { this.hp = 0; this.die({ dir: 1 }, world); }
  }

  clampFlyer(world) {
    const lvl = world.level;
    if (lvl.isSolidPx(this.cx, this.y)) this.y += 2;
    if (lvl.isSolidPx(this.cx, this.y + this.h)) this.y -= 2;
    if (lvl.isSolidPx(this.x, this.cy)) this.x += 2;
    if (lvl.isSolidPx(this.x + this.w, this.cy)) this.x -= 2;
    this.y = Math.max(4, this.y);
  }

  setState(s) { this.state = s; this.t = 0; }

  startWindup() {
    this.setState('windup');
    this.facing = Math.sign(this.player.cx - this.cx) || this.facing;
    this.attackId = newAttackId();
    this.hitSet = new Set();
    bus.emit('telegraph', { enemy: this, x: this.cx, y: this.y - 6, big: this.d.behavior === 'brute' || this.elite });
  }

  beginStrike(world, B) {
    this.setState('attack');
    const a = this.d.attack;
    if (a.sfx) audio.play(a.sfx);
    if (a.lunge) this.vx = this.facing * a.lunge;
    if (B.strike) B.strike(this, world);
    this.cd = a.cd;
  }

  makeHit() {
    const a = this.d.attack;
    return { source: this, team: 'enemy', power: this.atk, mult: a.mult, poise: 50, knock: a.knock || [120, -60], crit: 0, critDmg: 1.5, hitstop: 0.05, status: a.status || null };
  }

  meleeCheck(world) {
    const a = this.d.attack;
    const hb = a.hb; if (!hb) return;
    const fx = this.cx, fy = this.feetY;
    const box = { x: this.facing > 0 ? fx + hb.x : fx - hb.x - hb.w, y: fy + hb.y, w: hb.w, h: hb.h };
    const p = world.player;
    if (this.hitSet.has(p) || p.dead) return;
    if (box.x < p.x + p.w && box.x + box.w > p.x && box.y < p.y + p.h && box.y + box.h > p.y) {
      this.hitSet.add(p);
      p.receive({ ...this.makeHit(), dir: this.facing, kind: 'melee' }, world);
    }
  }

  // ledge/wall check para inimigos que andam
  canWalk(dir, world) {
    const lvl = world.level;
    const ahead = dir > 0 ? this.x + this.w + 2 : this.x - 2;
    const footTy = Math.floor((this.feetY + 2) / TILE);
    const t = lvl.tile(Math.floor(ahead / TILE), footTy);
    const wall = lvl.solidAt(Math.floor(ahead / TILE), Math.floor((this.feetY - 4) / TILE));
    return (t === 1 || t === 2) && !wall;
  }

  walk(dir, speed, dt, world) {
    if (this.rooted) { this.vx = 0; return; }
    if (!this.canWalk(dir, world) && this.onGround) { this.vx = approach(this.vx, 0, 900 * dt); return false; }
    this.vx = approach(this.vx, dir * speed * this.slowMult, 600 * dt);
    this.facing = dir;
    return true;
  }

  // Escudo: bloqueia golpes frontais quando não está atacando
  receive(hit, world) {
    if (this.d.behavior === 'shield' && !this.dead && !this.stunned && ['idle', 'patrol', 'chase', 'recover'].includes(this.state) && hit.dir === -this.facing && hit.kind !== 'aoe') {
      if (hit.guardBreak) {
        this.setState('guardbroken');
        this.vx = hit.dir * 120;
        bus.emit('guardBreak', { x: this.cx, y: this.cy - 6 });
        return super.receive({ ...hit, bonus: (hit.bonus || 1) * 1.3 }, world);
      }
      bus.emit('block', { x: this.cx - this.facing * -8, y: this.cy - 4, enemy: true });
      this.vx = hit.dir * 40;
      return { blocked: true, dmg: 0 };
    }
    if (!this.aggro) { this.aggro = true; this.facing = -hit.dir || this.facing; }
    return super.receive(hit, world);
  }

  onStagger(hit) {
    this.setState('hurt');
    this.vx = hit.dir * (hit.knock ? hit.knock[0] : 100) / this.mass;
    if (!this.flying) this.vy = Math.min(this.vy, (hit.knock ? hit.knock[1] : -60) / this.mass);
    this.comboLeft = 0;
  }

  onParried(by) {
    this.setState('hurt');
    this.t = -0.5; // atordoamento mais longo
    this.vx = -this.facing * 80;
    this.poise = 0;
  }

  die(hit, world) {
    if (this.dead) return;
    this.dead = true;
    this.state = 'dead';
    this.vx = (hit?.dir || 0) * 90;
    this.vy = -80;
    this.noGravity = false;
    bus.emit('enemyKilled', { enemy: this, id: this.id, x: this.cx, y: this.cy, key: this.key });
  }

  animState() {
    switch (this.state) {
      case 'dead': return ['death', { progress: Math.min(1, this.deathT / 0.5) }];
      case 'hurt': case 'guardbroken': return ['hurt', { progress: 0 }];
      case 'windup': return [this.sprite.anims.atk ? 'atk' : 'attack', { phase: 0, progress: this.t / this.d.attack.windup }];
      case 'attack': return [this.sprite.anims.atk ? 'atk' : 'attack', { phase: 1, progress: this.t / this.d.attack.active }];
      case 'recover': return [this.sprite.anims.atk ? 'atk' : 'attack', { phase: 2, progress: this.t / this.d.attack.recovery }];
      default:
        if (this.d.behavior === 'shield' && this.state === 'chase' && this.sprite.anims.block) return ['block', {}];
        if (Math.abs(this.vx) > 8 || this.flying) return [this.d.behavior === 'lunger' || this.flying ? 'run' : 'walk', { time: this.t }];
        return ['idle', { time: this.t + this.hoverT }];
    }
  }

  draw(ctx, cx, cy, time) {
    const [name, opt] = this.animState();
    const anim = this.sprite.anims[name] || this.sprite.anims.idle;
    const idx = frameIndex(anim, opt);
    let tint = this.statusTint();
    // telegrafia: pisca vermelho perto do fim da preparação
    if (this.state === 'windup' && this.t > this.d.attack.windup * 0.45 && Math.floor(time * 18) % 2 === 0) tint = '#ff3a2a';
    const alpha = this.dead ? Math.max(0, 1 - (this.deathT - 0.5) * 2) : 1;
    drawSprite(ctx, this.sprite, name, idx, this.cx - cx, this.feetY - cy, this.facing, { flash: !!tint, flashColor: tint, alpha });
    if (this.status.burn && Math.random() < 0.3) this._world?.particles.spawn({ x: this.cx + (Math.random() - 0.5) * this.w, y: this.y + Math.random() * this.h, vy: -40, life: 0.4, color: '#ff8a2a', add: true });
    if (this.status.poison && Math.random() < 0.25) this._world?.particles.spawn({ x: this.cx + (Math.random() - 0.5) * this.w, y: this.y + Math.random() * this.h, vy: -20, life: 0.5, color: '#7aff5a' });
    if (this.rooted) px(ctx, Math.round(this.cx - cx - 7), Math.round(this.feetY - cy - 3), 14, 3, '#8a7a4a');
  }
}

// ---------------------------------------------------------------------------
// Comportamentos
const idleWalk = (e, dt, world, speedMul = 0.45) => {
  if (e.flying) { BEHAVIORS.flyer.idle(e, dt, world); return; }
  const far = Math.abs(e.x - e.homeX) > 48;
  if (far) e.patrolDir = Math.sign(e.homeX - e.x);
  if (e.t > 2.5) { e.t = 0; if (Math.random() < 0.4) e.patrolDir *= -1; }
  if (e.t < 1.4) { if (e.walk(e.patrolDir, e.d.speed * speedMul, dt, world) === false) e.patrolDir *= -1; }
  else e.vx = approach(e.vx, 0, 400 * dt);
};

export const BEHAVIORS = {
  melee: {
    idle: (e, dt, w) => idleWalk(e, dt, w),
    chase(e, dt, w, dx, dy, dist) {
      const a = e.d.attack;
      if (dist <= a.range + 4 && Math.abs(dy) < 30) {
        e.vx = approach(e.vx, 0, 800 * dt);
        e.facing = Math.sign(dx) || e.facing;
        if (e.cd <= 0) { e.startWindup(); e.comboLeft = (a.combo || 1) - 1; }
      } else e.walk(Math.sign(dx), e.d.speed, dt, w);
    },
    attack: (e, dt, w) => e.meleeCheck(w),
  },
  ranged: {
    idle: (e, dt, w) => idleWalk(e, dt, w),
    chase(e, dt, w, dx, dy, dist) {
      const a = e.d.attack;
      e.facing = Math.sign(dx) || e.facing;
      if (dist < e.d.keepAway) { if (!e.walk(-Math.sign(dx), e.d.speed, dt, w)) e.vx = 0; e.facing = Math.sign(dx) || e.facing; }
      else if (dist > a.range) e.walk(Math.sign(dx), e.d.speed, dt, w);
      else e.vx = approach(e.vx, 0, 600 * dt);
      if (dist <= a.range && e.cd <= 0) e.startWindup();
    },
    strike(e, w) {
      const a = e.d.attack, pr = a.proj, p = w.player;
      const sx = e.cx + e.facing * 8, sy = e.feetY + pr.oy;
      const tx = p.cx - sx, ty = p.cy - sy;
      const T = Math.max(0.3, Math.abs(tx) / pr.speed);
      const vx = Math.sign(tx) * pr.speed;
      const vy = (ty - 0.5 * (pr.gravity || 0) * T * T) / T;
      w.addProjectile(new Projectile({ x: sx, y: sy, w: pr.w, h: pr.h, vx, vy: Math.max(-320, Math.min(200, vy)), gravity: pr.gravity || 0, life: pr.life, team: 'enemy', kind: pr.kind, hit: e.makeHit() }));
    },
    attack() {},
  },
  // Planta fixa: não anda, só se vira para o jogador e cospe espinhos em arco.
  turret: {
    idle(e, dt) { e.vx = approach(e.vx, 0, 900 * dt); },
    chase(e, dt, w, dx, dy, dist) {
      e.vx = approach(e.vx, 0, 900 * dt);
      e.facing = Math.sign(dx) || e.facing;
      if (dist <= e.d.attack.range && Math.abs(dy) < 120 && e.cd <= 0) e.startWindup();
    },
    strike: (e, w) => BEHAVIORS.ranged.strike(e, w),
    attack() {},
  },
  lunger: {
    idle: (e, dt, w) => idleWalk(e, dt, w, 0.3),
    chase(e, dt, w, dx, dy, dist) {
      const a = e.d.attack;
      if (dist <= a.range && Math.abs(dy) < 24 && e.cd <= 0) { e.facing = Math.sign(dx) || e.facing; e.startWindup(); }
      else if (dist > 24) e.walk(Math.sign(dx), e.d.speed, dt, w);
      else e.vx = approach(e.vx, -Math.sign(dx) * 40, 400 * dt);
    },
    strike(e) { e.vx = e.facing * e.d.attack.lunge; e.vy = -150; },
    attack: (e, dt, w) => e.meleeCheck(w),
  },
  shield: {
    idle: (e, dt, w) => idleWalk(e, dt, w, 0.35),
    chase(e, dt, w, dx, dy, dist) {
      const a = e.d.attack;
      e.facing = Math.sign(dx) || e.facing;
      if (dist <= a.range + 6 && Math.abs(dy) < 30) { e.vx = approach(e.vx, 0, 800 * dt); if (e.cd <= 0) e.startWindup(); }
      else e.walk(Math.sign(dx), e.d.speed, dt, w);
    },
    attack: (e, dt, w) => e.meleeCheck(w),
  },
  brute: {
    idle: (e, dt, w) => idleWalk(e, dt, w, 0.4),
    chase(e, dt, w, dx, dy, dist) {
      const a = e.d.attack;
      if (dist <= a.range + 8 && Math.abs(dy) < 40) { e.vx = approach(e.vx, 0, 800 * dt); e.facing = Math.sign(dx) || e.facing; if (e.cd <= 0) e.startWindup(); }
      else e.walk(Math.sign(dx), e.d.speed, dt, w);
    },
    strike(e, w) {
      const a = e.d.attack;
      if (a.shake) w.camera.shake(a.shake);
      if (a.shockwave) {
        for (const dir of [-1, 1]) w.addProjectile(new Projectile({ x: e.cx + dir * 20, y: e.feetY - 6, w: 14, h: 10, vx: dir * 170, life: 0.9, team: 'enemy', kind: 'shockwave', ground: true, pierce: 9, trail: false, hit: { ...e.makeHit(), mult: 0.6, poise: 30 } }));
      }
      bus.emit('slam', { x: e.cx + e.facing * 18, y: e.feetY });
    },
    attack: (e, dt, w) => e.meleeCheck(w),
  },
  flyer: {
    idle(e, dt) {
      e.hoverT += dt;
      e.vx = Math.cos(e.hoverT * 0.8) * 30; e.vy = Math.sin(e.hoverT * 2) * 20;
      e.facing = Math.sign(e.vx) || e.facing;
    },
    chase(e, dt, w, dx, dy, dist) {
      e.hoverT += dt;
      const p = w.player;
      const tx = p.cx - Math.sign(dx || 1) * 50, ty = p.y - 50 + Math.sin(e.hoverT * 3) * 10;
      e.vx = approach(e.vx, Math.sign(tx - e.cx) * Math.min(e.d.speed, Math.abs(tx - e.cx) * 3), 300 * dt);
      e.vy = approach(e.vy, Math.sign(ty - e.cy) * Math.min(e.d.speed, Math.abs(ty - e.cy) * 3), 300 * dt);
      e.facing = Math.sign(dx) || e.facing;
      if (dist < e.d.attack.range && e.cd <= 0) e.startWindup();
    },
    windupMove(e, dt) { e.vy = approach(e.vy, -30, 200 * dt); e.vx = approach(e.vx, -e.facing * 20, 200 * dt); },
    strike(e, w) {
      const p = w.player;
      const ang = Math.atan2(p.cy - e.cy, p.cx - e.cx);
      e.vx = Math.cos(ang) * e.d.attack.dive; e.vy = Math.sin(ang) * e.d.attack.dive;
      e.facing = Math.sign(e.vx) || e.facing;
    },
    attack: (e, dt, w) => e.meleeCheck(w),
    endAttack(e) { e.vy = -60; },
    recoverMove(e, dt) { e.vx = approach(e.vx, 0, 200 * dt); e.vy = approach(e.vy, -40, 200 * dt); },
  },
};
