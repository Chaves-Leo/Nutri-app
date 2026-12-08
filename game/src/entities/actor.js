// Base para tudo que luta: vida, defesa, postura (poise), efeitos de estado e recepção de golpes.
import { bus } from '../core/events.js';
import { computeDamage } from '../systems/combat.js';

let hitIdSeq = 1;
export const newAttackId = () => hitIdSeq++;

export class Entity {
  constructor(x, y, w, h) {
    this.x = x; this.y = y; this.w = w; this.h = h;
    this.vx = 0; this.vy = 0; this.facing = 1;
    this.dead = false; this.remove = false; this.onGround = false;
  }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }
  get feetY() { return this.y + this.h; }
}

export class Actor extends Entity {
  constructor(x, y, w, h) {
    super(x, y, w, h);
    this.hp = 1; this.maxHp = 1; this.def = 0;
    this.poise = 1; this.maxPoise = 1; this.poiseRegen = 0;
    this.flash = 0; this.invuln = 0;
    this.status = {}; // burn/poison {t, dps, acc}, chill {stacks, t}, stun {t}, root {t}, freeze {t}
    this.superArmor = false;
    this.team = 'enemy';
    this.mass = 1;
    this.dmgTakenMult = 1;
    this.freezeAt = 3;
  }

  get stunned() { return (this.status.stun?.t > 0) || (this.status.freeze?.t > 0); }
  get rooted() { return this.status.root?.t > 0; }
  get slowMult() { return this.status.freeze?.t > 0 ? 0 : this.status.chill?.t > 0 ? 0.6 : 1; }

  // Retorna { dmg, crit, blocked, parried, dodged, killed }
  receive(hit, world) {
    if (this.dead) return null;
    if (this.invuln > 0) return { dodged: true };
    const behind = hit.dir === this.facing; // golpe vindo das costas
    let bonus = hit.bonus || 1;
    if (behind && hit.backstab) bonus *= 1 + hit.backstab;
    if (hit.execute && this.hp / this.maxHp < 0.3) bonus *= 1 + hit.execute;
    bonus *= this.dmgTakenMult;
    const forceCrit = hit.forceCrit || (behind && hit.backstab ? Math.random() < 0.25 : false);
    const r = computeDamage({ power: hit.power, mult: hit.mult, def: this.def, crit: hit.crit || 0, critDmg: hit.critDmg || 1.5, forceCrit, bonus });
    let dmg = r.dmg;
    if (hit.ambush && hit.ambush > 1) dmg = Math.round(dmg * hit.ambush);
    this.hp = Math.max(0, this.hp - dmg);
    this.flash = 0.12;
    this.applyStatus(hit, world);
    const res = { dmg, crit: r.crit || hit.ambush > 1, behind };
    // postura
    this.poise -= hit.poise || 0;
    if (this.hp > 0 && this.poise <= 0 && !this.superArmor) {
      this.poise = this.maxPoise;
      res.staggered = true;
      this.onStagger(hit, world);
    } else if (this.hp > 0 && !this.superArmor && hit.knock) {
      this.vx += hit.dir * hit.knock[0] * 0.25 / this.mass;
    }
    bus.emit('hit', { target: this, source: hit.source, x: this.cx, y: this.cy, dir: hit.dir, element: hit.element, magic: hit.magic, kind: hit.kind, team: this.team, heavy: (hit.poise || 0) >= 30, ...res });
    if (hit.onHit) hit.onHit(this, res);
    if (this.hp <= 0) { res.killed = true; this.die(hit, world); }
    return res;
  }

  applyStatus(hit, world) {
    const s = hit.status;
    if (!s) return;
    const power = hit.power || 10;
    if (s.burn) this.status.burn = { t: s.burn, dps: power * 0.22 * (1 + (hit.burnBonus || 0)), acc: 0 };
    if (s.poison) this.status.poison = { t: s.poison, dps: power * 0.18 * (1 + (hit.poisonBonus || 0)), acc: 0 };
    if (s.stun && !this.stunImmune) this.status.stun = { t: s.stun };
    if (s.root) this.status.root = { t: s.root };
    if (s.chill) {
      const c = this.status.chill || { stacks: 0, t: 0 };
      c.stacks += s.chill; c.t = 3;
      if (c.stacks >= (hit.freezeAt || this.freezeAt) && !this.freezeImmune) { this.status.freeze = { t: 1.5 }; c.stacks = 0; bus.emit('freeze', { target: this }); }
      this.status.chill = c;
    }
  }

  updateStatus(dt, world) {
    for (const k of ['burn', 'poison']) {
      const st = this.status[k];
      if (!st) continue;
      st.t -= dt; st.acc += dt;
      if (st.acc >= 0.5) {
        st.acc -= 0.5;
        const d = Math.max(1, Math.round(st.dps * 0.5));
        if (!this.dead) {
          this.hp = Math.max(0, this.hp - d);
          bus.emit('dot', { target: this, dmg: d, kind: k, x: this.cx, y: this.y });
          if (this.hp <= 0) this.die({ dir: this.facing, dot: true }, world);
        }
      }
      if (st.t <= 0) delete this.status[k];
    }
    for (const k of ['stun', 'root', 'freeze', 'chill']) {
      const st = this.status[k];
      if (st) { st.t -= dt; if (st.t <= 0) delete this.status[k]; }
    }
    if (this.flash > 0) this.flash -= dt;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.poise < this.maxPoise) this.poise = Math.min(this.maxPoise, this.poise + this.maxPoise * 0.25 * dt);
  }

  onStagger() {}
  die() { this.dead = true; }

  statusTint() {
    if (this.status.freeze) return '#9ae0ff';
    if (this.flash > 0) return '#ffffff';
    return null;
  }
}
