// Chefe 2 — Mãe-Raiz Sythra, guardiã do Âmago da floresta.
// Fase 1: Raízes (brotam sob o jogador: saia de cima; ela fica canalizando e vulnerável),
//         Espinhos (leque de projéteis: esquive ou pule), Chicote (golpe largo de perto),
//         Mergulho (some no chão e brota sob o jogador; depois fica presa e atordoada).
// Fase 2 (50%): mais raízes por vez, nuvens de esporos venenosos e mudas de espinheiro.
import { Boss } from '../boss.js';
import { Projectile } from '../projectile.js';
import { Enemy } from '../enemy.js';
import { attackAnim } from '../../gfx/rig.js';
import { bus } from '../../core/events.js';
import { audio } from '../../core/audio.js';
import { approach } from '../../core/math.js';
import { TILE } from '../../config.js';

const look = {
  scale: 2.25, bulk: 1.3, skin: '#6a5a3a', hair: '#2a3a1a', head: 'hood', hood: '#2a4a22', mask: '#3a2a18', eye: '#c8ff70',
  body: '#4a3a24', robe: '#33261a', chest: '#5a4a2a', trim: '#7aa040', arm: '#5a4a30', legs: '#2a2016', boots: '#1a140e',
  belt: '#3a5a22', cape: '#24401e', capeDark: '#142a12', weapon: 'staff', wood: '#3a2a18', glow: '#a0ff60',
};

const anims = {
  thorns: attackAnim({ aUF: 150, aLF: 170, w: 170, aUB: 140, aLB: 160, lean: -10 }, { aUF: 85, aLF: 80, w: 85, aUB: 70, aLB: 70, lean: 18 }, { aUF: 60, aLF: 70, w: 90, lean: 8 }),
  whip: attackAnim({ aUF: -40, aLF: -60, w: -70, lean: 16, bob: 3, tF: 40, tB: -30 }, { aUF: 110, aLF: 100, w: 100, lean: 24, bob: 3, tF: 45, tB: -35 }, { aUF: 80, aLF: 80, w: 90, lean: 12, bob: 1 }),
  stunned: { frames: 2, loop: true, fps: 3, keys: [[0, { bob: 6, lean: 34, w: 20, aUF: 20, aLF: 10, tF: 60, sF: 0, tB: -10, sB: -80 }], [1, { bob: 7, lean: 36, w: 18, aUF: 18, aLF: 8, tF: 60, sF: 0, tB: -10, sB: -80 }]] },
};

export const SYTHRA = {
  id: 'sythra', name: 'Sythra', title: 'A Mãe-Raiz', hp: 3400, atk: 22, def: 8, w: 30, h: 58, speed: 40,
  phase2At: 0.5, idle1: [0.8, 1.2], idle2: [0.45, 0.8], music: 'boss', xp: 700, gold: 450,
  intro: 'sythra_intro', phase2Scene: 'sythra_phase2', deathScene: 'sythra_death',
  rewards: { items: [['k_amago_forest', 1], ['t_root_heart', 1], ['c_big_potion', 2]], mats: { diamond: 2, iron: 6, wood: 8 } },
  sprite: { key: 'boss_sythra', kind: 'humanoid', look, base: { lean: 8, aUF: 40, aLF: 60, w: 70, aUB: 20, aLB: 40 }, anims, genOpt: { aUF: 40, aLF: 60, aUB: 20, armF: 40, lean: 10 } },
};

// tempos de cada ataque: preparação (W), golpe (A), recuperação (R)
const TIMES = {
  roots: (p2) => [p2 ? 0.75 : 0.95, 0.4, p2 ? 0.9 : 1.2],
  thorns: (p2) => [p2 ? 0.5 : 0.65, 0.1, 0.7],
  whip: (p2) => [p2 ? 0.45 : 0.58, 0.25, 0.7],
};

export class Sythra extends Boss {
  constructor(tx, ty) { super(SYTHRA, tx, ty); this.summonT = 10; this.sporeT = 6; this.alphaMul = 1; }

  chooseAttack(world, dist) {
    if (this.phase === 1) {
      if (dist < 90) return this.weighted([['whip', 5], ['roots', 2], ['burrow', 1]]);
      return this.weighted([['roots', 4], ['thorns', 4], ['burrow', 2]]);
    }
    if (dist < 90) return this.weighted([['whip', 4], ['roots', 3], ['burrow', 2]]);
    return this.weighted([['roots', 4], ['thorns', 4], ['burrow', 3]]);
  }

  update(dt, world) {
    super.update(dt, world);
    if (this.phase === 2 && this.active && !this.dead && this.state !== 'transition') {
      this.summonT -= dt;
      if (this.summonT <= 0) {
        this.summonT = 14;
        const adds = world.entities.filter((e) => e instanceof Enemy && !e.dead).length;
        if (adds < 2) this.summon(world);
      }
      this.sporeT -= dt;
      if (this.sporeT <= 0 && this.state !== 'attack') { this.sporeT = 9; this.releaseSpores(world, 4); }
    }
  }

  summon(world) {
    const tx = Math.random() < 0.5 ? 4 : world.level.w - 5;
    const e = new Enemy('thornling', tx, 13);
    e.aggro = true;
    world.addEntity(e);
    world.particles.burst(e.cx, e.feetY, 14, { speed: 90, angle: -Math.PI / 2, spread: 1.2, color: '#5a8a3a', life: 0.5, g: 300, size: 2 });
  }

  releaseSpores(world, n) {
    audio.play('cast');
    for (let i = 0; i < n; i++) {
      const vx = (Math.random() - 0.5) * 220;
      world.addProjectile(new Projectile({ x: this.cx, y: this.y + 10, w: 10, h: 10, vx, vy: -160 - Math.random() * 80, gravity: 120, life: 3.2, team: 'enemy', kind: 'spore', trail: false,
        hit: { source: this, team: 'enemy', power: this.atk, mult: 0.5, poise: 10, knock: [40, -40], status: { poison: 4 } } }));
    }
  }

  runTransition(dt, world) {
    if (this.step === 0) {
      this.step = 1;
      this.alphaMul = 1;
      audio.play('roar'); world.camera.shake(8);
      bus.emit('bossLine', { scene: this.bossDef.phase2Scene });
      this.summon(world); this.summon(world);
      this.releaseSpores(world, 6);
    }
  }


  spawnRoot(world, x) {
    const fy = this.feetY;
    const minX = 2 * TILE + 10, maxX = world.level.pw - 2 * TILE - 10;
    x = Math.max(minX, Math.min(maxX, x));
    world.addProjectile(new Projectile({ x, y: fy - 32, w: 18, h: 64, vx: 0, vy: 0, life: 0.45, team: 'enemy', kind: 'rootspike', ghost: true, trail: false, pierce: 9, reflectable: false,
      hit: { source: this, team: 'enemy', power: this.atk, mult: 1.4, poise: 70, knock: [80, -320] } }));
    world.particles.burst(x, fy - 2, 12, { angle: -Math.PI / 2, spread: 1.4, speed: 150, color: '#5a3a20', life: 0.45, g: 400, size: 2 });
    world.camera.shake(2);
  }

  runAttack(name, dt, world) {
    const p2 = this.phase === 2;
    const p = world.player;
    switch (name) {
      case 'roots': {
        const [W, A, R] = TIMES.roots(p2);
        if (this.step === 0) {
          this.step = 1;
          this.rootXs = p2 ? [p.cx, p.cx - 80, p.cx + 80] : [p.cx];
          audio.play('cast');
          for (const x of this.rootXs) bus.emit('debrisWarn', { x });
        }
        this.vx = approach(this.vx, 0, 600 * dt);
        this.telegraphing = this.t < W && this.t > W * 0.5;
        // a segunda leva de fase 2 segue o jogador
        if (p2 && this.step === 2 && this.t >= W + 0.35) { this.step = 3; this.rootXs = [p.cx]; bus.emit('debrisWarn', { x: p.cx }); this.followT = this.t; }
        if (this.step === 1 && this.t >= W) { this.step = 2; audio.play('slam'); for (const x of this.rootXs) this.spawnRoot(world, x); }
        if (this.step === 3 && this.t >= this.followT + 0.55) { this.step = 4; for (const x of this.rootXs) this.spawnRoot(world, x); }
        if (this.t >= W) this.dmgTakenMult = 1.35; // canalizando: janela de dano
        return this.t >= W + A + R + (p2 ? 0.55 : 0);
      }
      case 'thorns': {
        const [W, A, R] = TIMES.thorns(p2);
        this.telegraphing = this.t < W && this.t > W * 0.4;
        if (this.t < W) { this.vx = approach(this.vx, 0, 600 * dt); this.facing = Math.sign(p.cx - this.cx) || this.facing; return false; }
        if (this.step === 0) {
          this.step = 1; audio.play('arrow');
          const sx = this.cx + this.facing * 20, sy = this.y + 26;
          const base = Math.atan2(p.cy - sy, p.cx - sx);
          const n = p2 ? 5 : 3, spread = p2 ? 0.2 : 0.24;
          for (let i = 0; i < n; i++) {
            const a = base + (i - (n - 1) / 2) * spread;
            const pr = new Projectile({ x: sx, y: sy, w: 8, h: 4, vx: Math.cos(a) * 250, vy: Math.sin(a) * 250, life: 1.8, team: 'enemy', kind: 'thorn',
              hit: { source: this, team: 'enemy', power: this.atk, mult: 0.7, poise: 20, knock: [100, -60] } });
            world.addProjectile(pr);
          }
        }
        return this.t >= W + A + R;
      }
      case 'whip': {
        const [W, A, R] = TIMES.whip(p2);
        this.telegraphing = this.t < W && this.t > W * 0.3;
        if (this.t < W) { this.vx = approach(this.vx, 0, 600 * dt); if (this.t < 0.15) this.facing = Math.sign(p.cx - this.cx) || this.facing; return false; }
        if (this.step === 0) { this.step = 1; audio.play('swingHeavy'); this.vx = this.facing * 90; }
        if (this.t < W + A) { this.hitPlayer(world, { x: -12, y: -56, w: 118, h: 56 }, { mult: 1.5, knock: [260, -160] }); return false; }
        this.vx = approach(this.vx, 0, 600 * dt);
        return this.t >= W + A + R;
      }
      case 'burrow': {
        // 0: afunda (invulnerável) · 1: viaja sob a terra · 2: brota sob o jogador · 3: fica presa
        const sinkT = 0.6, travel = p2 ? 0.5 : 0.75;
        if (this.step === 0) {
          this.vx = 0; this.invuln = 0.2;
          this.alphaMul = Math.max(0, 1 - this.t / sinkT);
          if (Math.random() < 0.6) world.particles.spawn({ x: this.cx + (Math.random() - 0.5) * 30, y: this.feetY - 2, vx: (Math.random() - 0.5) * 60, vy: -60 - Math.random() * 60, g: 300, life: 0.5, color: '#4a3420', size: 2 });
          if (this.t >= sinkT) { this.step = 1; this.t = 0; this.hidden = true; audio.play('slam'); }
          return false;
        }
        if (this.step === 1) {
          this.invuln = 0.2; this.alphaMul = 0;
          this.targetX = p.cx;
          if (Math.random() < 0.5) world.particles.spawn({ x: this.targetX + (Math.random() - 0.5) * 20, y: this.feetY - 2, vx: (Math.random() - 0.5) * 40, vy: -40, g: 200, life: 0.4, color: '#5a3a20', size: 2 });
          if (this.t >= travel) {
            this.step = 2; this.t = 0;
            bus.emit('debrisWarn', { x: this.targetX });
            this.x = Math.max(2 * TILE, Math.min(world.level.pw - 2 * TILE - this.w, this.targetX - this.w / 2));
            this.facing = Math.sign(p.cx - this.cx) || this.facing;
          }
          return false;
        }
        if (this.step === 2) {
          this.invuln = 0.2;
          this.telegraphing = true;
          if (this.t >= 0.55) {
            this.step = 3; this.t = 0; this.hidden = false; this.alphaMul = 1; this.invuln = 0;
            this.hitSet = new Set();
            audio.play('roar'); world.camera.shake(7);
            bus.emit('slam', { x: this.cx, y: this.feetY, big: true });
            this.hitPlayer(world, { x: -40, y: -70, w: 80, h: 70 }, { mult: 1.7, knock: [200, -340] });
            this.spawnRoot(world, this.cx - 50); this.spawnRoot(world, this.cx + 50);
            this.stun(p2 ? 1.2 : 1.6);
          }
          return false;
        }
        return true;
      }
      default: return true;
    }
  }

  endAttack() { this.hidden = false; this.alphaMul = 1; super.endAttack(); }

  animState() {
    switch (this.state) {
      case 'dead': return ['death', { progress: Math.min(1, this.deathT / 1.5) }];
      case 'stunned': return ['stunned', { time: this.t }];
      case 'transition': return ['roar', { time: this.t }];
      case 'attack': {
        const p2 = this.phase === 2;
        if (this.cur === 'burrow') return ['roar', { time: this.t }];
        if (this.cur === 'roots') {
          const [W] = TIMES.roots(p2);
          return ['cast', { phase: this.t < W ? 0 : 2, progress: this.t < W ? this.t / W : Math.min(1, (this.t - W) / 1.2) }];
        }
        const [W, A, R] = TIMES[this.cur](p2);
        if (this.t < W) return [this.cur, { phase: 0, progress: this.t / W }];
        if (this.t < W + A) return [this.cur, { phase: 1, progress: (this.t - W) / A }];
        return [this.cur, { phase: 2, progress: Math.min(1, (this.t - W - A) / R) }];
      }
      default: return Math.abs(this.vx) > 10 ? ['walk', { time: this.t }] : ['idle', { time: this.t }];
    }
  }

  draw(ctx, cx, cy, time, world) {
    if (this.hidden) return;
    if (this.alphaMul < 1) { const a = ctx.globalAlpha; ctx.globalAlpha = a * Math.max(0.05, this.alphaMul); super.draw(ctx, cx, cy, time, world); ctx.globalAlpha = a; return; }
    super.draw(ctx, cx, cy, time, world);
  }
}
