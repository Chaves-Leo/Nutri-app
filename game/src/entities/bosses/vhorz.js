// Chefe 4 — Vhorz, a Infernarca. A última Alta que ainda dormia, presa ao trilho por uma corrente de ferro negro.
// Fase 1: Chicote de Brasa (varre o chão à frente: pule ou role; recuperação longa = janela de dano),
//         Pilares (colunas de fogo brotam em linha até o jogador, com aviso no chão: saia da linha),
//         Chuva de Meteoros (flutua e chama meteoros nos pontos marcados; o chão fica queimando;
//         ao descer fica ajoelhada e vulnerável),
//         Investida (vira uma bola de fogo rente ao chão e cruza a arena deixando rastro: pule por cima).
// Fase 2 (50%): a corrente derrete; Nova (carrega e explode em volta de si: fuja ou role no tempo certo;
//         depois fica exausta), chicote duplo, pilares para os dois lados, investida de ida e volta,
//         fagulhas errantes e escória caindo de tempos em tempos.
import { Boss } from '../boss.js';
import { Projectile } from '../projectile.js';
import { Enemy } from '../enemy.js';
import { attackAnim } from '../../gfx/rig.js';
import { disc, px, thickLine } from '../../gfx/pixel.js';
import { bus } from '../../core/events.js';
import { audio } from '../../core/audio.js';
import { approach } from '../../core/math.js';
import { TILE } from '../../config.js';

const look = {
  scale: 2.3, bulk: 1.15, skin: '#2e1814', hair: '#ff6a1a', body: '#3a1410', robe: '#4a1410', chest: '#c08a3a', trim: '#ffb040',
  arm: '#2e1814', legs: '#1a0a08', boots: '#120806', belt: '#ffb040', cape: '#8a1a0a', weapon: 'staff', glow: '#ff7a2a', wood: '#1a0a08', eye: '#ffe080',
};

const anims = {
  whip: attackAnim({ aUF: 200, aLF: 210, aUB: 30, aLB: 40, lean: -14 }, { aUF: 70, aLF: 60, aUB: 20, aLB: 30, lean: 26, tF: 50, sF: 20, tB: -30, sB: -20 }, { aUF: 50, aLF: 40, lean: 18, tF: 40, tB: -25 }),
  cast: { frames: 2, loop: true, fps: 6, keys: [[0, { bob: -1, lean: -6, aUF: 170, aLF: 175, aUB: 160, aLB: 170 }], [1, { bob: -2, lean: -8, aUF: 175, aLF: 180, aUB: 165, aLB: 175 }]] },
  crouch: { frames: 1, keys: [[0, { bob: 6, lean: 30, tF: 60, sF: -40, tB: -10, sB: -70, aUF: 20, aLF: 20, aUB: 30, aLB: 20 }]] },
  kneel: { frames: 2, loop: true, fps: 4, keys: [[0, { bob: 8, lean: 28, tF: 80, sF: -10, tB: -20, sB: -100, aUF: 40, aLF: 20, aUB: 30, aLB: 20 }], [1, { bob: 9, lean: 30, tF: 80, sF: -10, tB: -20, sB: -100, aUF: 36, aLF: 18, aUB: 28, aLB: 18 }]] },
  stunned: { frames: 2, loop: true, fps: 3, keys: [[0, { bob: 7, lean: 34, aUF: 20, aLF: 10, tF: 70, sF: 0, tB: -10, sB: -90 }], [1, { bob: 8, lean: 36, aUF: 18, aLF: 8, tF: 70, sF: 0, tB: -10, sB: -90 }]] },
};

export const VHORZ = {
  id: 'vhorz', name: 'Vhorz', title: 'A Infernarca', hp: 5400, atk: 36, def: 14, w: 30, h: 62, speed: 44,
  phase2At: 0.5, idle1: [0.75, 1.1], idle2: [0.45, 0.75], music: 'boss', xp: 1600, gold: 950,
  intro: 'vhorz_intro', phase2Scene: 'vhorz_phase2', deathScene: 'vhorz_death',
  rewards: { items: [['k_amago_forge', 1], ['t_infernal_heart', 1], ['c_big_potion', 2]], mats: { diamond: 3, iron: 10, vibranium: 2 } },
  sprite: { key: 'boss_vhorz', kind: 'humanoid', look, base: { lean: 8, aUF: 30, aLF: 50, aUB: 15, aLB: 25, w: 90 }, anims, genOpt: { aUF: 30, aLF: 50, aUB: 15, armF: 30, lean: 10 } },
};

const WHIP = (p2) => [p2 ? 0.55 : 0.75, 0.18, p2 ? 0.6 : 0.85];

export class Vhorz extends Boss {
  constructor(tx, ty) { super(VHORZ, tx, ty); this.summonT = 10; this.cinderT = 6; this.groundY = this.feetY; this.hover = 0; this.dashA = 0; }

  chooseAttack(world, dist) {
    if (this.phase === 1) {
      if (dist < 120) return this.weighted([['whip', 5], ['pillars', 2], ['dash', 1]]);
      return this.weighted([['pillars', 3], ['meteor', 3], ['dash', 3], ['whip', 1]]);
    }
    if (dist < 120) return this.weighted([['whip', 4], ['nova', 3], ['pillars', 2], ['dash', 1]]);
    return this.weighted([['meteor', 3], ['dash', 3], ['pillars', 3], ['nova', 1]]);
  }

  get minX() { return 2 * TILE; }
  maxX(world) { return world.level.pw - 2 * TILE - this.w; }

  update(dt, world) {
    super.update(dt, world);
    if (this.phase === 2 && this.active && !this.dead && this.state !== 'transition') {
      this.summonT -= dt;
      if (this.summonT <= 0) {
        this.summonT = 14;
        const adds = world.entities.filter((e) => e instanceof Enemy && !e.dead).length;
        if (adds < 2) this.summon(world);
      }
      this.cinderT -= dt;
      if (this.cinderT <= 0 && this.cur !== 'meteor') { this.cinderT = 7; this.dropCinder(world, world.player.cx + (Math.random() - 0.5) * 50); }
    }
    if (!this.dead && this.active && Math.random() < (this.phase === 2 ? 14 : 6) * dt) {
      world.particles.spawn({ x: this.cx + (Math.random() - 0.5) * 12, y: this.y + 2, vx: (Math.random() - 0.5) * 20, vy: -50 - Math.random() * 30, life: 0.5, color: Math.random() < 0.5 ? '#ff8a2a' : '#ffd060', size: 2, add: true });
    }
  }

  summon(world) {
    const tx = Math.random() < 0.5 ? 4 : world.level.w - 5;
    const e = new Enemy('ember_wisp', tx, 6);
    e.aggro = true;
    world.addEntity(e);
    world.particles.burst(e.cx, e.cy, 14, { speed: 90, color: '#ffb040', life: 0.5, size: 2, add: true });
  }

  clampX(world, x) { return Math.max(this.minX + 8, Math.min(world.level.pw - 2 * TILE - 8, x)); }

  // escória em brasa caindo do teto (aviso no chão)
  dropCinder(world, x, delay = 0.7) {
    x = this.clampX(world, x);
    bus.emit('fireWarn', { x, y: this.groundY, life: delay });
    world.schedule(delay, () => {
      if (this.dead) return;
      world.addProjectile(new Projectile({ x, y: world.camera.y - 10, w: 10, h: 10, vy: 260, gravity: 520, life: 2, team: 'enemy', kind: 'cinder', reflectable: false,
        hit: { source: this, team: 'enemy', power: this.atk, mult: 0.8, poise: 40, knock: [90, -80], status: { burn: 2 } } }));
    });
  }

  // chamas rasteiras que ficam queimando no chão
  flamePatch(world, x, life = 2) {
    x = this.clampX(world, x);
    world.addProjectile(new Projectile({ x, y: this.groundY - 6, w: 24, h: 12, vx: 0, vy: 0, life, team: 'enemy', kind: 'flame', ghost: true, trail: false, pierce: 9, reflectable: false,
      hit: { source: this, team: 'enemy', power: this.atk, mult: 0.45, poise: 10, knock: [60, -140], status: { burn: 2 } } }));
  }

  // coluna de fogo com aviso
  pillar(world, x, delay) {
    x = this.clampX(world, x);
    bus.emit('fireWarn', { x, y: this.groundY, life: delay });
    world.schedule(delay, () => {
      if (this.dead) return;
      world.addProjectile(new Projectile({ x, y: this.groundY - 32, w: 18, h: 64, vx: 0, vy: 0, life: 0.5, team: 'enemy', kind: 'flamepillar', ghost: true, trail: false, pierce: 9, reflectable: false,
        hit: { source: this, team: 'enemy', power: this.atk, mult: 1.2, poise: 60, knock: [80, -300], status: { burn: 3 } } }));
      world.particles.burst(x, this.groundY - 2, 10, { angle: -Math.PI / 2, spread: 1.2, speed: 150, color: '#ffa030', life: 0.45, g: 300, size: 2, add: true });
      audio.play('fire'); world.camera.shake(2);
    });
  }

  meteor(world, x, delay) {
    x = this.clampX(world, x);
    bus.emit('fireWarn', { x, y: this.groundY, wide: true, life: delay });
    const boss = this;
    world.schedule(delay - 0.45, () => {
      if (this.dead) return;
      const pr = new Projectile({ x: x - 30, y: world.camera.y - 20, w: 16, h: 16, vx: 66, vy: 420, gravity: 300, life: 2, team: 'enemy', kind: 'meteor', trail: true, reflectable: false,
        hit: { source: this, team: 'enemy', power: this.atk, mult: 1.35, poise: 60, knock: [160, -200], status: { burn: 3 } } });
      pr.expire = function (w, impact) {
        if (this.remove) return;
        Projectile.prototype.expire.call(this, w, impact);
        if (!impact || boss.dead) return;
        audio.play('explode'); w.camera.shake(4);
        w.particles.burst(this.cx, this.cy, 18, { speed: 160, color: '#ff8a2a', life: 0.5, g: 400, size: 2, add: true });
        boss.flamePatch(w, this.cx, boss.phase === 2 ? 2.6 : 2.0);
      };
      world.addProjectile(pr);
    });
  }

  runTransition(dt, world) {
    if (this.step === 0) {
      this.step = 1;
      audio.play('roar'); world.camera.shake(9);
      bus.emit('bossLine', { scene: this.bossDef.phase2Scene });
      this.summon(world); this.summon(world);
      for (let k = 1; k <= 3; k++) { this.pillar(world, this.cx - k * 46, 0.4 + k * 0.15); this.pillar(world, this.cx + k * 46, 0.4 + k * 0.15); }
      world.particles.burst(this.cx, this.cy, 34, { speed: 170, color: '#ffb040', life: 0.6, size: 2, add: true });
    }
  }

  runAttack(name, dt, world) {
    const p2 = this.phase === 2;
    const p = world.player;
    switch (name) {
      case 'whip': {
        const [W, A, R] = WHIP(p2);
        const t = this.t - (this.step >= 3 ? this.t2 : 0);
        this.telegraphing = t < W && t > W * 0.3;
        if (t < W) { this.vx = approach(this.vx, 0, 600 * dt); if (t < 0.2) this.facing = Math.sign(p.cx - this.cx) || this.facing; return false; }
        if (this.step === 0 || this.step === 3) { this.step++; audio.play('fire'); audio.play('swingHeavy'); this.vx = this.facing * 40; }
        if (t < W + A) { this.hitPlayer(world, { x: 0, y: -26, w: 140, h: 24 }, { mult: 1.45, knock: [260, -160], status: { burn: 3 } }); return false; }
        if (this.step === 1 || this.step === 4) {
          this.step++; this.vx = 0;
          for (let k = 0; k < 6; k++) world.particles.spawn({ x: this.cx + this.facing * (30 + k * 20), y: this.groundY - 4, vx: (Math.random() - 0.5) * 30, vy: -40, life: 0.4, color: '#ffb040', size: 2, add: true });
        }
        // fase 2: segundo golpe logo depois
        if (p2 && this.step === 2 && t >= W + A + 0.25) { this.step = 3; this.t2 = this.t - W * 0.45; this.hitSet = new Set(); return false; }
        this.dmgTakenMult = 1.25;
        return t >= W + A + R;
      }
      case 'pillars': {
        const W = p2 ? 0.45 : 0.6, n = p2 ? 7 : 6;
        this.vx = approach(this.vx, 0, 800 * dt);
        this.telegraphing = this.t < W;
        if (this.step === 0 && this.t >= W) {
          this.step = 1; audio.play('cast'); world.camera.shake(3);
          const dir = Math.sign(p.cx - this.cx) || this.facing;
          for (let k = 0; k < n; k++) this.pillar(world, this.cx + dir * (34 + k * 34), 0.5 + k * 0.14);
          if (p2) for (let k = 0; k < 4; k++) this.pillar(world, this.cx - dir * (34 + k * 34), 0.65 + k * 0.14);
        }
        return this.t >= W + 0.5 + n * 0.14 + 0.3;
      }
      case 'meteor': {
        // 0 sobe · 1 flutua e chama meteoros · 2 desce · 3 ajoelhada (vulnerável)
        const n = p2 ? 6 : 4, rise = 0.5, hoverT = p2 ? 1.6 : 1.4;
        if (this.step === 0) {
          this.vx = approach(this.vx, 0, 800 * dt); this.telegraphing = true;
          this.noGravity = true; this.vy = 0;
          this.hover = Math.min(1, this.t / rise); this.y = this.groundY - this.h - this.hover * 64;
          if (this.t >= rise) {
            this.step = 1; this.t = 0; audio.play('cast');
            for (let k = 0; k < n; k++) {
              const x = k % 2 === 0 ? p.cx + p.vx * 0.3 : this.minX + 20 + Math.random() * (this.maxX(world) - this.minX);
              this.meteor(world, x, 0.9 + k * 0.22);
            }
          }
          return false;
        }
        if (this.step === 1) {
          this.telegraphing = false; this.vx = 0; this.vy = 0;
          this.y = this.groundY - this.h - 64 + Math.sin(this.t * 4) * 3;
          if (this.t >= hoverT) { this.step = 2; this.t = 0; }
          return false;
        }
        if (this.step === 2) {
          this.vy = 0; this.telegraphing = false;
          this.hover = Math.max(0, 1 - this.t / 0.3); this.y = this.groundY - this.h - this.hover * 64;
          if (this.t >= 0.3) {
            this.step = 3; this.t = 0; this.noGravity = false; this.y = this.groundY - this.h; this.hover = 0;
            audio.play('slam'); world.camera.shake(5); bus.emit('slam', { x: this.cx, y: this.groundY, big: true });
            this.hitSet = new Set(); this.hitPlayer(world, { x: -30, y: -30, w: 60, h: 30 }, { mult: 1.1, knock: [200, -200] });
          }
          return false;
        }
        this.vx = approach(this.vx, 0, 800 * dt);
        this.dmgTakenMult = 1.4; // ajoelhada, sem fôlego
        return this.t >= (p2 ? 1.0 : 1.3);
      }
      case 'dash': {
        // 0 concentra · 1 investe até a parede (fase 2: volta uma vez) · 2 tonta
        const charge = p2 ? 0.45 : 0.6;
        if (this.step === 0) {
          this.vx = approach(this.vx, 0, 800 * dt); this.telegraphing = true;
          if (this.t < 0.15) this.facing = Math.sign(p.cx - this.cx) || this.facing;
          if (Math.random() < 20 * dt) world.particles.spawn({ x: this.cx + (Math.random() - 0.5) * 40, y: this.groundY - Math.random() * 40, vx: 0, vy: 0, life: 0.3, color: '#ffb040', size: 2, add: true, type: 'ring', grow: -20 });
          if (this.t >= charge) { this.step = 1; this.t = 0; this.passes = 0; this.lastPatch = this.cx; audio.play('fire'); audio.play('roar'); }
          return false;
        }
        if (this.step === 1) {
          this.telegraphing = false;
          this.vx = this.facing * 370;
          this.dashA += dt * 16 * this.facing;
          if (Math.abs(this.cx - this.lastPatch) >= 40) { this.lastPatch = this.cx; this.flamePatch(world, this.cx - this.facing * 10, p2 ? 2.2 : 1.6); }
          this.hitPlayer(world, { x: -22, y: -30, w: 44, h: 30 }, { mult: 1.4, knock: [300, -220], status: { burn: 3 } });
          const atWall = (this.facing > 0 && this.x >= this.maxX(world) - 1) || (this.facing < 0 && this.x <= this.minX + 1);
          if (atWall || this.t > 2.4) {
            this.passes++;
            audio.play('slam'); world.camera.shake(5); bus.emit('slam', { x: this.cx + this.facing * 16, y: this.groundY, big: false });
            if (p2 && this.passes < 2) { this.facing = -this.facing; this.t = 0; this.hitSet = new Set(); this.lastPatch = this.cx; return false; }
            this.step = 2; this.t = 0; this.vx = -this.facing * 60; this.vy = -120;
          }
          return false;
        }
        this.vx = approach(this.vx, 0, 600 * dt);
        this.dmgTakenMult = 1.25;
        return this.t >= (p2 ? 0.6 : 0.8);
      }
      case 'nova': {
        // 0 carrega (anel cresce) · 1 explode · 2 exausta
        const charge = 1.25, R = 118;
        if (this.step === 0) {
          this.vx = approach(this.vx, 0, 800 * dt); this.telegraphing = true;
          this.novaR = R * Math.min(1, this.t / charge);
          if (Math.random() < 30 * dt) {
            const a = Math.random() * Math.PI * 2;
            world.particles.spawn({ x: this.cx + Math.cos(a) * R, y: this.cy + Math.sin(a) * R * 0.6, vx: -Math.cos(a) * 120, vy: -Math.sin(a) * 70, life: 0.5, color: '#ffb040', size: 2, add: true });
          }
          if (this.t >= charge) {
            this.step = 1; this.t = 0; this.novaR = 0;
            audio.play('explode'); audio.play('roar'); world.camera.shake(10);
            world.particles.spawn({ x: this.cx, y: this.cy, type: 'ring', size: 10, grow: 420, life: 0.3, color: '#ffb040', add: true });
            world.particles.burst(this.cx, this.cy, 40, { speed: 260, color: '#ff8a2a', life: 0.5, size: 2, add: true });
            const d = Math.hypot(p.cx - this.cx, (p.cy - this.cy) * 1.4);
            if (d < R && !p.dead) p.receive({ source: this, team: 'enemy', power: this.atk, mult: 1.9, poise: 90, knock: [340, -260], dir: Math.sign(p.cx - this.cx) || 1, kind: 'aoe', status: { burn: 4 } }, world);
            this.flamePatch(world, this.cx - 50, 2.4); this.flamePatch(world, this.cx + 50, 2.4);
          }
          return false;
        }
        this.vx = approach(this.vx, 0, 800 * dt); this.telegraphing = false;
        this.dmgTakenMult = 1.5; // exausta depois da explosão
        return this.t >= 1.6;
      }
      default: return true;
    }
  }

  endAttack() { this.noGravity = false; this.hover = 0; this.novaR = 0; this.passes = 0; this.telegraphing = false; super.endAttack(); }
  die(hit, world) { this.noGravity = false; this.novaR = 0; super.die(hit, world); }

  animState() {
    switch (this.state) {
      case 'dead': return ['death', { progress: Math.min(1, this.deathT / 1.6) }];
      case 'stunned': return ['stunned', { time: this.t }];
      case 'transition': return ['roar', { time: this.t }];
      case 'attack': {
        const p2 = this.phase === 2;
        if (this.cur === 'pillars') return ['cast', { time: this.t }];
        if (this.cur === 'meteor') return this.step === 3 ? ['kneel', { time: this.t }] : ['cast', { time: this.t }];
        if (this.cur === 'dash') return this.step === 2 ? ['stunned', { time: this.t }] : ['crouch', {}];
        if (this.cur === 'nova') return this.step === 0 ? ['cast', { time: this.t }] : ['kneel', { time: this.t }];
        const [W, A, R] = WHIP(p2);
        const t = this.t - (this.step >= 3 ? this.t2 : 0);
        if (t < W) return ['whip', { phase: 0, progress: t / W }];
        if (t < W + A) return ['whip', { phase: 1, progress: (t - W) / A }];
        return ['whip', { phase: 2, progress: Math.min(1, (t - W - A) / R) }];
      }
      default: return Math.abs(this.vx) > 10 ? ['walk', { time: this.t }] : ['idle', { time: this.t }];
    }
  }

  draw(ctx, cx, cy, time, world) {
    // investida: vira uma bola de fogo rente ao chão
    if (this.state === 'attack' && this.cur === 'dash' && this.step === 1) {
      const x = Math.round(this.cx - cx), y = Math.round(this.groundY - cy - 15), r = 15;
      for (let k = 1; k <= 4; k++) disc(ctx, x - this.facing * k * 7, y, r - k * 2, k % 2 ? '#e04a10' : '#ff9a30');
      disc(ctx, x, y, r, '#7a1a06'); disc(ctx, x, y, r - 2, '#ff6a1a'); disc(ctx, x + this.facing * 2, y - 2, r - 7, '#ffe080');
      for (let k = 0; k < 3; k++) { const a = this.dashA + k * 2.1; px(ctx, x + Math.cos(a) * 9, y + Math.sin(a) * 9, 2, 2, '#fff0a0'); }
      return;
    }
    // anel da nova crescendo (aviso)
    if (this.novaR > 4) {
      const r = this.novaR, ex = Math.round(this.cx - cx), ey = Math.round(this.cy - cy);
      ctx.save(); ctx.strokeStyle = Math.sin(time * 20) > 0 ? 'rgba(255,170,60,0.8)' : 'rgba(255,90,30,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(ex, ey, r, r * 0.7, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    // sombra no chão enquanto flutua
    if (this.hover > 0.05) { const sx = Math.round(this.cx - cx), sy = Math.round(this.groundY - cy - 1); px(ctx, sx - 12, sy, 24, 2, 'rgba(0,0,0,0.4)'); }
    super.draw(ctx, cx, cy, time, world);
    // chicote de brasa: do cajado até o alcance, ondulando
    if (this.state === 'attack' && this.cur === 'whip') {
      const [W, A] = WHIP(this.phase === 2);
      const t = this.t - (this.step >= 3 ? this.t2 : 0);
      if (t >= W && t < W + A + 0.12) {
        const hx = this.cx - cx + this.facing * 14, hy = this.groundY - cy - 30;
        const reach = 140 * Math.min(1, (t - W) / (A * 0.6));
        let lx = hx, ly = hy;
        for (let k = 1; k <= 14; k++) {
          const u = k / 14, nx = hx + this.facing * reach * u, ny = this.groundY - cy - 14 + Math.sin(time * 40 + u * 8) * 3 * (1 - u) - (1 - u) * (1 - u) * 16;
          thickLine(ctx, lx, ly, nx, ny, k < 10 ? 2 : 1, k % 3 ? '#ff7a2a' : '#ffe080');
          lx = nx; ly = ny;
        }
      }
    }
    // coroa de chamas (mais alta na fase 2)
    if (!this.dead) {
      const hx = Math.round(this.cx - cx), hy = Math.round(this.y - cy + 4);
      const hh = this.phase === 2 ? 9 : 6;
      for (let k = -2; k <= 2; k++) {
        const f = hh - Math.abs(k) * 2 + (Math.sin(time * 18 + k * 2) > 0 ? 1 : 0);
        px(ctx, hx + k * 3 - 1, hy - f, 2, f, k % 2 ? '#ffb040' : '#ff6a1a'); px(ctx, hx + k * 3 - 1, hy - f, 1, 1, '#fff0a0');
      }
    }
  }
}
