// Chefe 1 — Grael, o Carcereiro do Cais.
// Fase 1: Golpe de Âncora (fica preso: janela de dano), Corrente Rasteira (pule), Investida (bate na parede e fica atordoado).
// Fase 2 (50%): invoca afogados, Puxão de Corrente, golpe de âncora gera ondas de choque, mais rápido.
import { Boss } from '../boss.js';
import { Projectile } from '../projectile.js';
import { Enemy } from '../enemy.js';
import { attackAnim } from '../../gfx/rig.js';
import { bus } from '../../core/events.js';
import { audio } from '../../core/audio.js';
import { approach } from '../../core/math.js';
import { TILE } from '../../config.js';

const look = {
  scale: 2.2, bulk: 1.45, skin: '#6e8e80', head: 'helm', helm: '#3a4246', body: '#3a4448', chest: '#5a4a3a', shoulder: '#4a5256',
  arm: '#5e7e70', legs: '#2a3034', boots: '#1a1e20', belt: '#4a3a2a', cape: '#1a2a2a', capeDark: '#101818', weapon: 'anchor', eye: '#c8ff70',
};

const anims = {
  slam: attackAnim({ aUF: 200, aLF: 215, w: 220, aUB: 190, aLB: 205, lean: -16, bob: -1 }, { aUF: 75, aLF: 50, w: 5, aUB: 70, aLB: 50, lean: 30, bob: 4, tF: 55, sF: 25, tB: -40, sB: -30 }, { aUF: 60, aLF: 30, w: 0, lean: 28, bob: 4, tF: 50, tB: -35 }),
  sweep: attackAnim({ aUF: -40, aLF: -60, w: -80, lean: 18, bob: 4, tF: 45, sF: 0, tB: -35, sB: -30 }, { aUF: 100, aLF: 95, w: 95, lean: 22, bob: 4, tF: 45, tB: -35 }, { aUF: 80, aLF: 80, w: 80, lean: 14, bob: 2 }),
  hook: attackAnim({ aUB: 200, aLB: 210, aUF: 20, aLF: 40, w: 60, lean: -8 }, { aUB: 80, aLB: 80, lean: 16 }, { aUB: 40, aLB: 60, lean: 10 }),
  charge: { frames: 6, loop: true, fps: 12, gen: (t) => ({ tF: 40 * Math.sin(t * 6.28), sF: 40 * Math.sin(t * 6.28) - 25, tB: -40 * Math.sin(t * 6.28), sB: -40 * Math.sin(t * 6.28) - 25, lean: 32, aUF: 60, aLF: 70, w: 75, aUB: -30, aLB: 0, cape: 8 }) },
  stunned: { frames: 2, loop: true, fps: 3, keys: [[0, { bob: 6, lean: 36, w: 20, aUF: 20, aLF: 10, tF: 70, sF: 0, tB: -10, sB: -90 }], [1, { bob: 7, lean: 38, w: 18, aUF: 18, aLF: 8, tF: 70, sF: 0, tB: -10, sB: -90 }]] },
};

export const GRAEL = {
  id: 'grael', name: 'Grael', title: 'O Carcereiro do Cais', hp: 2200, atk: 17, def: 6, w: 30, h: 56, speed: 46,
  phase2At: 0.5, idle1: [0.7, 1.1], idle2: [0.35, 0.7], music: 'boss', xp: 420, gold: 300,
  intro: 'grael_intro', phase2Scene: 'grael_phase2', deathScene: 'grael_death',
  rewards: { items: [['k_amago_vhalor', 1], ['t_jailer_link', 1], ['c_potion', 2]], mats: { iron: 6, wood: 4 }, unlockSkill: 'skill2' },
  sprite: { key: 'boss_grael', kind: 'humanoid', look, base: { lean: 14, aUF: 30, aLF: 40, w: 30, aUB: 10, aLB: 30 }, anims, genOpt: { aUF: 30, aLF: 40, aUB: 10, armF: 30, lean: 16 } },
};

export class Grael extends Boss {
  constructor(tx, ty) { super(GRAEL, tx, ty); this.summonT = 12; }

  chooseAttack(world, dist) {
    if (this.phase === 1) {
      if (dist < 100) return this.weighted([['slam', 5], ['sweep', 4], ['charge', 1]]);
      return this.weighted([['charge', 5], ['slam', 2], ['sweep', 1]]);
    }
    if (dist < 100) return this.weighted([['slam', 4], ['sweep', 4], ['hook', 1], ['charge', 1]]);
    return this.weighted([['hook', 4], ['charge', 4], ['sweep', 1]]);
  }

  update(dt, world) {
    super.update(dt, world);
    if (this.phase === 2 && this.active && !this.dead && this.state !== 'transition') {
      this.summonT -= dt;
      if (this.summonT <= 0) {
        this.summonT = 16;
        const adds = world.entities.filter((e) => e instanceof Enemy && !e.dead).length;
        if (adds < 2) this.summon(world, 'rat');
      }
    }
  }

  summon(world, id) {
    const side = Math.random() < 0.5 ? 3 : world.level.w - 4;
    const e = new Enemy(id, side, 13);
    e.aggro = true;
    world.addEntity(e);
    world.particles.burst(e.cx, e.feetY, 14, { speed: 90, angle: -Math.PI / 2, spread: 1.2, color: '#3a7a78', life: 0.5, g: 300, size: 2 });
  }

  runTransition(dt, world) {
    if (this.step === 0) {
      this.step = 1;
      audio.play('roar'); world.camera.shake(8);
      bus.emit('bossLine', { scene: this.bossDef.phase2Scene });
      this.summon(world, 'drowned'); this.summon(world, 'drowned');
    }
  }

  runAttack(name, dt, world) {
    const p2 = this.phase === 2;
    const p = world.player;
    switch (name) {
      case 'slam': {
        const W = p2 ? 0.6 : 0.78, A = 0.14, R = p2 ? 0.75 : 1.1;
        this.telegraphing = this.t < W && this.t > W * 0.4;
        if (this.t < W) { this.vx = approach(this.vx, this.facing * 30, 300 * dt); if (this.t < 0.2) this.facing = Math.sign(p.cx - this.cx) || this.facing; return false; }
        if (this.step === 0) {
          this.step = 1; this.vx = 0;
          audio.play('slam'); world.camera.shake(6);
          bus.emit('slam', { x: this.cx + this.facing * 50, y: this.feetY, big: true });
          if (p2) for (const dir of [-1, 1]) world.addProjectile(new Projectile({ x: this.cx + this.facing * 50 + dir * 10, y: this.feetY - 7, w: 16, h: 14, vx: dir * 210, life: 2.2, team: 'enemy', kind: 'shockwave', ground: true, pierce: 9, trail: false, hit: { source: this, team: 'enemy', power: this.atk, mult: 0.8, poise: 40, knock: [140, -140] } }));
        }
        if (this.t < W + A) { this.hitPlayer(world, { x: 0, y: -70, w: 92, h: 70 }, { mult: 1.9 }); return false; }
        this.dmgTakenMult = 1.3; // âncora presa: janela de punição
        return this.t >= W + A + R;
      }
      case 'sweep': {
        const W = p2 ? 0.5 : 0.62, A = 0.32, R = 0.65;
        this.telegraphing = this.t < W && this.t > W * 0.3;
        if (this.t < W) {
          this.vx = approach(this.vx, 0, 600 * dt);
          if (Math.random() < 0.5) world.particles.spawn({ x: this.cx - this.facing * 30, y: this.feetY - 6, vx: 0, vy: -30, life: 0.3, color: '#c8ff70', add: true });
          return false;
        }
        if (this.step === 0) { this.step = 1; audio.play('chain'); audio.play('swingHeavy'); bus.emit('sweep', { boss: this }); }
        if (this.t < W + A) { this.hitPlayer(world, { x: -100, y: -16, w: 220, h: 16 }, { mult: 1.3, unblockable: true, knock: [160, -180] }); return false; }
        return this.t >= W + A + R;
      }
      case 'charge': {
        const W = p2 ? 0.55 : 0.72;
        this.telegraphing = this.step === 0 && this.t < W;
        if (this.step === 0) {
          this.vx = approach(this.vx, -this.facing * 20, 300 * dt);
          if (this.t > 0.05 && this.t < 0.1) { audio.play('roar'); world.camera.shake(3); }
          if (this.t >= W) { this.step = 1; this.t = 0; this.hitSet = new Set(); }
          return false;
        }
        if (this.step === 1) {
          this.vx = this.facing * (p2 ? 330 : 280);
          if (Math.random() < 0.4) world.particles.spawn({ x: this.cx - this.facing * 10, y: this.feetY - 2, vx: -this.facing * 40, vy: -30, g: 200, life: 0.35, color: '#5a6a6a', size: 2 });
          this.hitPlayer(world, { x: -10, y: -56, w: 42, h: 56 }, { mult: 1.5, knock: [300, -200] });
          if (this.hitWall || this.atWall(world)) {
            this.step = 2; this.vx = -this.facing * 60;
            audio.play('slam'); world.camera.shake(9);
            bus.emit('slam', { x: this.cx + this.facing * 20, y: this.feetY - 30, big: true });
            this.dropDebris(world, p2 ? 5 : 3);
            this.stun(p2 ? 1.5 : 1.9);
            return false;
          }
          const passed = (p.cx - this.cx) * this.facing < -150;
          if (passed || this.t > 2.4) { this.step = 3; this.t = 0; }
          return false;
        }
        this.vx = approach(this.vx, 0, 700 * dt);
        return this.t > 0.6;
      }
      case 'hook': {
        const W = 0.5, R = 0.6;
        this.telegraphing = this.t < W;
        if (this.t < W) { this.facing = Math.sign(p.cx - this.cx) || this.facing; return false; }
        if (this.step === 0) {
          this.step = 1; audio.play('chain');
          const sx = this.cx + this.facing * 16, sy = this.y + 22;
          const ang = Math.atan2(p.cy - sy, p.cx - sx);
          const pr = new Projectile({ x: sx, y: sy, w: 8, h: 8, vx: Math.cos(ang) * 340, vy: Math.sin(ang) * 340, life: 1.0, team: 'enemy', kind: 'hook', trail: false,
            hit: { source: this, team: 'enemy', power: this.atk, mult: 0.6, poise: 60, knock: [0, 0] },
            onHitTarget: (t) => { t.vx = -this.facing * 360; t.vy = -140; this.forceNext = 'slam'; } });
          pr.source = this; pr.reflectable = false;
          world.addProjectile(pr);
        }
        return this.t >= W + R;
      }
      default: return true;
    }
  }

  atWall(world) {
    const ahead = this.facing > 0 ? this.x + this.w + 2 : this.x - 2;
    return world.level.isSolidPx(ahead, this.cy) || (this.facing > 0 ? this.x >= world.level.pw - 2 * TILE - this.w - 1 : this.x <= 2 * TILE + 1);
  }

  dropDebris(world, n) {
    for (let i = 0; i < n; i++) {
      const x = 3 * TILE + Math.random() * (world.level.pw - 6 * TILE);
      world.schedule(0.2 + i * 0.25, () => {
        bus.emit('debrisWarn', { x });
        world.schedule(0.6, () => world.addProjectile(new Projectile({ x, y: 10, w: 10, h: 10, vy: 260, gravity: 400, life: 2, team: 'enemy', kind: 'debris', trail: false, hit: { source: this, team: 'enemy', power: this.atk, mult: 0.9, poise: 40, knock: [80, -60] } })));
      });
    }
  }

  animState() {
    switch (this.state) {
      case 'dead': return ['death', { progress: Math.min(1, this.deathT / 1.5) }];
      case 'stunned': return ['stunned', { time: this.t }];
      case 'transition': return ['roar', { time: this.t }];
      case 'attack': {
        const p2 = this.phase === 2;
        if (this.cur === 'charge') return this.step === 1 ? ['charge', { time: this.t }] : ['roar', { time: this.t }];
        const W = { slam: p2 ? 0.6 : 0.78, sweep: p2 ? 0.5 : 0.62, hook: 0.5 }[this.cur];
        const A = { slam: 0.14, sweep: 0.32, hook: 0.08 }[this.cur];
        const R = { slam: p2 ? 0.75 : 1.1, sweep: 0.65, hook: 0.6 }[this.cur];
        if (this.t < W) return [this.cur, { phase: 0, progress: this.t / W }];
        if (this.t < W + A) return [this.cur, { phase: 1, progress: (this.t - W) / A }];
        return [this.cur, { phase: 2, progress: Math.min(1, (this.t - W - A) / R) }];
      }
      default: return Math.abs(this.vx) > 10 ? ['walk', { time: this.t }] : ['idle', { time: this.t }];
    }
  }
}
