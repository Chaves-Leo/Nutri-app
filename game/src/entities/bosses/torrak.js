// Chefe 3 — Torrak, o Monte que Anda. Um gigante de pedra com o Âmago de Drakmor preso no peito.
// Fase 1: Soco Esmagador (perto; fica com os punhos presos no chão: janela de dano),
//         Salto (aviso no ponto de queda; ondas de choque para os dois lados: pule),
//         Pedregulho (arco até o jogador; estilhaça em lascas ao cair),
//         Avalanche (ajoelha e soca o chão; estalactites caem pela arena, ele fica vulnerável).
// Fase 2 (50%): o núcleo de gelo racha e brilha; Rolagem (vira rocha e atravessa a arena: pule
//         ou esquive; ao bater na parede fica atordoado), salto duplo, dois pedregulhos,
//         morcegos glaciais e gelo caindo de tempos em tempos.
import { Boss } from '../boss.js';
import { Projectile } from '../projectile.js';
import { Enemy } from '../enemy.js';
import { attackAnim } from '../../gfx/rig.js';
import { disc, px } from '../../gfx/pixel.js';
import { bus } from '../../core/events.js';
import { audio } from '../../core/audio.js';
import { approach } from '../../core/math.js';
import { TILE } from '../../config.js';

const look = {
  scale: 2.7, bulk: 1.75, skin: '#6e747e', head: 'helm', helm: '#5a6068', plume: '#7ad8f0', body: '#5e646e', chest: '#4a5058',
  shoulder: '#7e848e', arm: '#6a707a', legs: '#4e545e', boots: '#3a3e46', belt: '#3a3e46', weapon: null, eye: '#9af0ff',
};

const anims = {
  smash: attackAnim({ aUF: 200, aLF: 215, aUB: 195, aLB: 210, lean: -16, bob: -1 }, { aUF: 70, aLF: 40, aUB: 66, aLB: 40, lean: 32, bob: 5, tF: 55, sF: 25, tB: -40, sB: -30 }, { aUF: 60, aLF: 30, aUB: 58, aLB: 30, lean: 30, bob: 5, tF: 50, tB: -35 }),
  throw: attackAnim({ aUF: 175, aLF: 180, aUB: 170, aLB: 178, lean: -12 }, { aUF: 60, aLF: 50, aUB: 70, aLB: 60, lean: 22 }, { aUF: 40, aLF: 50, lean: 10 }),
  crouch: { frames: 1, keys: [[0, { bob: 6, lean: 20, tF: 60, sF: -40, tB: -10, sB: -70, aUF: 40, aLF: 30, aUB: 30, aLB: 20 }]] },
  air: { frames: 1, keys: [[0, { bob: -2, lean: 6, tF: 70, sF: -60, tB: 30, sB: -80, aUF: 160, aLF: 170, aUB: 150, aLB: 160 }]] },
  kneel: { frames: 2, loop: true, fps: 6, keys: [[0, { bob: 8, lean: 26, tF: 80, sF: -10, tB: -20, sB: -100, aUF: 75, aLF: 40, aUB: 70, aLB: 40 }], [1, { bob: 9, lean: 28, tF: 80, sF: -10, tB: -20, sB: -100, aUF: 60, aLF: 20, aUB: 58, aLB: 22 }]] },
  stunned: { frames: 2, loop: true, fps: 3, keys: [[0, { bob: 7, lean: 34, aUF: 20, aLF: 10, tF: 70, sF: 0, tB: -10, sB: -90 }], [1, { bob: 8, lean: 36, aUF: 18, aLF: 8, tF: 70, sF: 0, tB: -10, sB: -90 }]] },
};

export const TORRAK = {
  id: 'torrak', name: 'Torrak', title: 'O Monte que Anda', hp: 4600, atk: 30, def: 12, w: 38, h: 70, speed: 36,
  phase2At: 0.5, idle1: [0.8, 1.2], idle2: [0.45, 0.8], music: 'boss', xp: 1100, gold: 700,
  intro: 'torrak_intro', phase2Scene: 'torrak_phase2', deathScene: 'torrak_death',
  rewards: { items: [['k_amago_drakmor', 1], ['t_granite_heart', 1], ['c_big_potion', 2]], mats: { diamond: 3, iron: 10, vibranium: 1 } },
  sprite: { key: 'boss_torrak', kind: 'humanoid', look, base: { lean: 12, aUF: 20, aLF: 30, aUB: 15, aLB: 25 }, anims, genOpt: { aUF: 20, aLF: 30, aUB: 15, armF: 20, lean: 14 } },
};

const TIMES = {
  smash: (p2) => [p2 ? 0.62 : 0.82, 0.14, p2 ? 0.8 : 1.1],
  throw: (p2) => [p2 ? 0.55 : 0.7, 0.12, 0.6],
};

export class Torrak extends Boss {
  constructor(tx, ty) { super(TORRAK, tx, ty); this.summonT = 9; this.iceT = 7; this.rollA = 0; }

  chooseAttack(world, dist) {
    if (this.phase === 1) {
      if (dist < 100) return this.weighted([['smash', 5], ['stomp', 2], ['avalanche', 1]]);
      return this.weighted([['boulder', 4], ['stomp', 4], ['avalanche', 2]]);
    }
    if (dist < 100) return this.weighted([['smash', 4], ['roll', 2], ['stomp', 2], ['avalanche', 1]]);
    return this.weighted([['roll', 3], ['boulder', 3], ['stomp', 3], ['avalanche', 2]]);
  }

  get groundY() { return this._groundY ?? (this._groundY = this.feetY); }

  update(dt, world) {
    super.update(dt, world);
    if (this.phase === 2 && this.active && !this.dead && this.state !== 'transition') {
      this.summonT -= dt;
      if (this.summonT <= 0) {
        this.summonT = 13;
        const adds = world.entities.filter((e) => e instanceof Enemy && !e.dead).length;
        if (adds < 2) this.summon(world);
      }
      this.iceT -= dt;
      if (this.iceT <= 0 && this.cur !== 'avalanche') { this.iceT = 6.5; this.dropIce(world, world.player.cx + (Math.random() - 0.5) * 60); }
      if (Math.random() < 8 * dt) world.particles.spawn({ x: this.cx + (Math.random() - 0.5) * this.w, y: this.y + 20 + Math.random() * 30, vx: (Math.random() - 0.5) * 20, vy: -30, life: 0.6, color: '#9af0ff', size: 1, add: true });
    }
  }

  summon(world) {
    const tx = Math.random() < 0.5 ? 4 : world.level.w - 5;
    const e = new Enemy('ice_bat', tx, 6);
    e.aggro = true;
    world.addEntity(e);
    world.particles.burst(e.cx, e.cy, 14, { speed: 90, color: '#9ad8f0', life: 0.5, size: 2, add: true });
  }

  // estalactite com aviso no chão
  dropIce(world, x, delay = 0.7) {
    const minX = 2 * TILE + 8, maxX = world.level.pw - 2 * TILE - 8;
    x = Math.max(minX, Math.min(maxX, x));
    bus.emit('debrisWarn', { x });
    world.schedule(delay, () => {
      if (this.dead) return;
      world.addProjectile(new Projectile({ x, y: world.camera.y - 10, w: 10, h: 16, vy: 260, gravity: 520, life: 2, team: 'enemy', kind: 'icicle', trail: false, reflectable: false,
        hit: { source: this, team: 'enemy', power: this.atk, mult: 0.85, poise: 40, knock: [90, -80], status: { chill: 1 } } }));
    });
  }

  shockwaves(world, n = 1, speed = 210) {
    for (let k = 0; k < n; k++) {
      world.schedule(k * 0.28, () => {
        if (this.dead) return;
        for (const dir of [-1, 1]) world.addProjectile(new Projectile({ x: this.cx + dir * 26, y: this.groundY - 8, w: 18, h: 14, vx: dir * speed, life: 1.7, team: 'enemy', kind: 'shockwave', ground: true, pierce: 9, trail: false, reflectable: false,
          hit: { source: this, team: 'enemy', power: this.atk, mult: 0.8, poise: 40, knock: [160, -200] } }));
      });
    }
  }

  throwBoulder(world, lead = 0) {
    const p = world.player;
    const sx = this.cx + this.facing * 10, sy = this.y + 4;
    const tx = p.cx + p.vx * lead - sx;
    const g = 520, T = Math.max(0.55, Math.min(1.2, Math.abs(tx) / 260));
    const vx = tx / T, vy = ((p.feetY - 10) - sy - 0.5 * g * T * T) / T;
    const boss = this;
    const pr = new Projectile({ x: sx, y: sy, w: 18, h: 18, vx, vy, gravity: g, life: 3, team: 'enemy', kind: 'boulder', trail: false,
      hit: { source: this, team: 'enemy', power: this.atk, mult: 1.3, poise: 60, knock: [220, -160] } });
    pr.expire = function (w, impact) {
      if (this.remove) return;
      Projectile.prototype.expire.call(this, w, impact);
      if (!impact || boss.dead) return;
      audio.play('slam'); w.camera.shake(3);
      w.particles.burst(this.cx, this.cy, 16, { speed: 140, color: '#6a7078', life: 0.5, g: 400, size: 2 });
      for (const a of [-2.3, -1.57, -0.85]) {
        w.addProjectile(new Projectile({ x: this.cx, y: this.cy - 6, w: 6, h: 6, vx: Math.cos(a) * 170, vy: Math.sin(a) * 240, gravity: 600, life: 1.2, team: 'enemy', kind: 'shard', trail: false,
          hit: { source: boss, team: 'enemy', power: boss.atk, mult: 0.5, poise: 15, knock: [100, -60] } }));
      }
    };
    world.addProjectile(pr);
  }

  runTransition(dt, world) {
    if (this.step === 0) {
      this.step = 1;
      audio.play('roar'); world.camera.shake(9);
      bus.emit('bossLine', { scene: this.bossDef.phase2Scene });
      this.summon(world); this.summon(world);
      const p = world.player;
      for (let k = 0; k < 4; k++) world.schedule(0.3 + k * 0.3, () => this.dropIce(world, p.cx + (k - 1.5) * 70));
      world.particles.burst(this.cx, this.cy, 30, { speed: 160, color: '#9af0ff', life: 0.6, size: 2, add: true });
    }
  }

  runAttack(name, dt, world) {
    const p2 = this.phase === 2;
    const p = world.player;
    switch (name) {
      case 'smash': {
        const [W, A, R] = TIMES.smash(p2);
        this.telegraphing = this.t < W && this.t > W * 0.35;
        if (this.t < W) { this.vx = approach(this.vx, 0, 600 * dt); if (this.t < 0.2) this.facing = Math.sign(p.cx - this.cx) || this.facing; return false; }
        if (this.step === 0) {
          this.step = 1; audio.play('swingHeavy'); this.vx = this.facing * 60;
        }
        if (this.t < W + A) { this.hitPlayer(world, { x: -10, y: -72, w: 104, h: 72 }, { mult: 1.7, knock: [300, -180] }); return false; }
        if (this.step === 1) {
          this.step = 2; this.vx = 0;
          world.camera.shake(6); bus.emit('slam', { x: this.cx + this.facing * 44, y: this.groundY, big: true }); audio.play('slam');
          if (p2) this.shockwaves(world, 1, 190);
        }
        this.dmgTakenMult = 1.3; // punhos presos no chão
        return this.t >= W + A + R;
      }
      case 'stomp': {
        // 0 agacha · 1 no ar (vai até o ponto marcado) · 2 aterrissa · (fase 2: repete uma vez)
        const crouch = p2 ? 0.38 : 0.5, air = p2 ? 0.62 : 0.75;
        if (this.step === 0) {
          this.vx = approach(this.vx, 0, 800 * dt);
          this.telegraphing = true;
          if (this.t >= crouch) {
            this.step = 1; this.t = 0; this.jumps = (this.jumps || 0) + 1;
            this.fromX = this.x; this.baseY = this.groundY - this.h;
            const minX = 2 * TILE, maxX = world.level.pw - 2 * TILE - this.w;
            this.toX = Math.max(minX, Math.min(maxX, p.cx - this.w / 2));
            bus.emit('debrisWarn', { x: this.toX + this.w / 2 });
            this.noGravity = true; audio.play('jump');
          }
          return false;
        }
        if (this.step === 1) {
          const u = Math.min(1, this.t / air);
          this.vx = 0; this.vy = 0;
          this.x = this.fromX + (this.toX - this.fromX) * u;
          this.y = this.baseY - Math.sin(u * Math.PI) * 96;
          this.facing = Math.sign(this.toX - this.fromX) || this.facing;
          if (u >= 1) {
            this.step = 2; this.t = 0; this.noGravity = false; this.y = this.baseY;
            audio.play('roar'); world.camera.shake(8);
            bus.emit('slam', { x: this.cx, y: this.groundY, big: true });
            this.hitSet = new Set();
            this.hitPlayer(world, { x: -36, y: -50, w: 72, h: 50 }, { mult: 1.5, knock: [260, -260] });
            this.shockwaves(world, 1, p2 ? 240 : 210);
          }
          return false;
        }
        this.vx = approach(this.vx, 0, 800 * dt);
        if (p2 && this.jumps < 2 && this.t >= 0.35) { this.step = 0; this.t = crouch * 0.4; return false; }
        if (this.t >= (p2 ? 0.7 : 0.95)) { this.jumps = 0; return true; }
        return false;
      }
      case 'boulder': {
        const [W, A, R] = TIMES.throw(p2);
        this.telegraphing = this.t < W && this.t > W * 0.4;
        if (this.t < W) {
          this.vx = approach(this.vx, 0, 600 * dt); this.facing = Math.sign(p.cx - this.cx) || this.facing;
          if (this.step === 0) { this.step = 1; world.particles.burst(this.cx + this.facing * 10, this.groundY - 2, 14, { angle: -Math.PI / 2, spread: 1.6, speed: 120, color: '#6a6e76', life: 0.5, g: 400, size: 2 }); }
          return false;
        }
        if (this.step === 1) { this.step = 2; audio.play('swingHeavy'); this.throwBoulder(world, 0); if (p2) world.schedule(0.4, () => { if (!this.dead) this.throwBoulder(world, 0.5); }); }
        return this.t >= W + A + R + (p2 ? 0.3 : 0);
      }
      case 'avalanche': {
        const W = p2 ? 0.55 : 0.7, dur = p2 ? 2.6 : 2.2, n = p2 ? 9 : 6;
        this.vx = approach(this.vx, 0, 800 * dt);
        this.telegraphing = this.t < W && this.t > W * 0.3;
        if (this.step === 0 && this.t >= W) {
          this.step = 1; audio.play('slam'); world.camera.shake(7);
          bus.emit('slam', { x: this.cx, y: this.groundY, big: true });
          const minX = 2 * TILE + 10, maxX = world.level.pw - 2 * TILE - 10;
          for (let k = 0; k < n; k++) {
            world.schedule(0.15 + k * (dur - 0.6) / n, () => {
              if (this.dead) return;
              const x = k % 2 === 0 ? world.player.cx : minX + Math.random() * (maxX - minX);
              this.dropIce(world, x);
            });
          }
        }
        if (this.t >= W) this.dmgTakenMult = 1.45; // ajoelhado socando o chão
        return this.t >= W + dur;
      }
      case 'roll': {
        // 0 enrola · 1 rola até a parede · bate e fica atordoado
        const curl = p2 ? 0.55 : 0.7;
        if (this.step === 0) {
          this.vx = approach(this.vx, 0, 800 * dt); this.telegraphing = true;
          if (this.t < 0.15) this.facing = Math.sign(p.cx - this.cx) || this.facing;
          if (this.t >= curl) { this.step = 1; this.t = 0; this.hitWall = 0; audio.play('roar'); }
          return false;
        }
        this.telegraphing = false;
        this.vx = this.facing * 330;
        this.rollA += dt * 14 * this.facing;
        if (Math.random() < 0.7) world.particles.spawn({ x: this.cx - this.facing * 16, y: this.groundY - 2, vx: -this.facing * 40, vy: -40 - Math.random() * 40, g: 300, life: 0.4, color: '#c8d4e2', size: 2 });
        this.hitPlayer(world, { x: -26, y: -36, w: 52, h: 36 }, { mult: 1.6, knock: [320, -220] });
        const minX = 2 * TILE, maxX = world.level.pw - 2 * TILE - this.w;
        const atWall = (this.facing > 0 && this.x >= maxX - 1) || (this.facing < 0 && this.x <= minX + 1);
        if (atWall || this.t > 2.6) {
          this.vx = -this.facing * 80; this.vy = -160;
          audio.play('slam'); world.camera.shake(9);
          bus.emit('slam', { x: this.cx + this.facing * 20, y: this.groundY, big: true });
          this.dropIce(world, this.cx - this.facing * 60, 0.5); this.dropIce(world, this.cx - this.facing * 140, 0.6);
          this.stun(p2 ? 1.5 : 1.8);
        }
        return false;
      }
      default: return true;
    }
  }

  endAttack() { this.noGravity = false; this.jumps = 0; super.endAttack(); }
  die(hit, world) { this.noGravity = false; super.die(hit, world); }

  animState() {
    switch (this.state) {
      case 'dead': return ['death', { progress: Math.min(1, this.deathT / 1.6) }];
      case 'stunned': return ['stunned', { time: this.t }];
      case 'transition': return ['roar', { time: this.t }];
      case 'attack': {
        const p2 = this.phase === 2;
        if (this.cur === 'stomp') return this.step === 1 ? ['air', {}] : ['crouch', {}];
        if (this.cur === 'avalanche') return this.step === 0 ? ['roar', { time: this.t }] : ['kneel', { time: this.t }];
        if (this.cur === 'roll') return ['crouch', {}];
        const key = this.cur === 'boulder' ? 'throw' : this.cur;
        const [W, A, R] = TIMES[key](p2);
        if (this.t < W) return [key, { phase: 0, progress: this.t / W }];
        if (this.t < W + A) return [key, { phase: 1, progress: (this.t - W) / A }];
        return [key, { phase: 2, progress: Math.min(1, (this.t - W - A) / R) }];
      }
      default: return Math.abs(this.vx) > 10 ? ['walk', { time: this.t }] : ['idle', { time: this.t }];
    }
  }

  draw(ctx, cx, cy, time, world) {
    // rolando: vira um pedregulho gigante
    if (this.state === 'attack' && this.cur === 'roll' && this.step >= 1) {
      const x = Math.round(this.cx - cx), y = Math.round(this.groundY - cy - 22), r = 22;
      disc(ctx, x, y, r, '#2e3238'); disc(ctx, x - 1, y - 1, r - 1, '#5e646e'); disc(ctx, x - 7, y - 8, 8, '#7e848e');
      for (let k = 0; k < 4; k++) { const a = this.rollA + k * 1.57; px(ctx, x + Math.cos(a) * 14, y + Math.sin(a) * 14, 3, 3, k % 2 ? '#3a3e46' : '#9af0ff'); }
      return;
    }
    super.draw(ctx, cx, cy, time, world);
    // pedregulho erguido acima da cabeça antes do arremesso
    if (this.state === 'attack' && this.cur === 'boulder' && this.step === 1) {
      const x = Math.round(this.cx - cx + this.facing * 2), y = Math.round(this.y - cy - 6);
      disc(ctx, x, y, 9, '#2e3238'); disc(ctx, x - 1, y - 1, 8, '#5a5e66'); disc(ctx, x - 3, y - 3, 3, '#8a909a');
    }
    // fase 2: rachaduras com o núcleo de gelo à mostra
    if (this.phase === 2 && !this.dead) {
      const glow = Math.sin(time * 6) > 0 ? '#c8f8ff' : '#7ae0ff';
      const bx = Math.round(this.cx - cx), by = Math.round(this.y - cy);
      px(ctx, bx - 2, by + 26, 4, 6, glow); px(ctx, bx - 6, by + 30, 3, 2, glow); px(ctx, bx + 3, by + 34, 3, 2, glow);
    }
  }
}
