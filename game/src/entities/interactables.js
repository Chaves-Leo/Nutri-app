// Objetos do mundo com que o jogador interage: NPCs, portas, lanternas (checkpoint), baús,
// recursos coletáveis, placas, estação de trem, itens-chave, gatilhos e coletáveis soltos.
import { Entity } from './actor.js';
import { NPCS } from '../data/npcs.js';
import { MATERIALS } from '../data/items.js';
import { getSprite, frameIndex, drawSprite } from '../gfx/spritebank.js';
import { moveBody } from '../world/level.js';
import { px, disc } from '../gfx/pixel.js';
import { TILE } from '../config.js';
import { overlap } from '../core/math.js';
import { Projectile } from './projectile.js';
import { bus } from '../core/events.js';
import { audio } from '../core/audio.js';

const feet = (ty) => (ty + 1) * TILE;

export class Interactable extends Entity {
  constructor(x, y, w, h) { super(x, y, w, h); this.prompt = 'Interagir'; this.range = 10; this.upInteract = false; }
  canInteract() { return true; }
  update() {}
  interact() {}
  draw() {}
  near(p) { return p.x < this.x + this.w + this.range && p.x + p.w > this.x - this.range && p.y < this.y + this.h && p.y + p.h > this.y - 8; }
}

// ---------------------------------------------------------------- NPC
export class NPC extends Interactable {
  constructor(id, tx, ty) {
    super(tx * TILE + 2, feet(ty) - 26, 12, 26);
    this.npcId = id; this.def = NPCS[id];
    this.prompt = 'Falar'; this.t = Math.random() * 4; this.upInteract = true;
    this.sprite = getSprite({ key: 'npc_' + id, kind: 'humanoid', look: { ...this.def.look } });
    this.hasNews = false;
  }
  update(dt, world) {
    this.t += dt;
    const p = world.player;
    if (Math.abs(p.cx - this.cx) < 70) this.facing = Math.sign(p.cx - this.cx) || this.facing;
  }
  interact(world) { world.game.talkToNpc(this.npcId, this); }
  draw(ctx, cx, cy, time) {
    const anim = this.sprite.anims.idle;
    drawSprite(ctx, this.sprite, 'idle', frameIndex(anim, { time: this.t }), this.cx - cx, this.feetY - cy, this.facing);
    if (this.hasNews) {
      const y = Math.round(this.y - cy - 10 + Math.sin(time * 4) * 1.5), x = Math.round(this.cx - cx);
      px(ctx, x - 1, y, 2, 5, '#ffd040'); px(ctx, x - 1, y + 6, 2, 2, '#ffd040');
    }
  }
}

// ---------------------------------------------------------------- Porta / passagem
const world_near = (d) => d._near > 0;
export class Door extends Interactable {
  constructor(o, level) {
    const edge = o.edge || o.tx <= 1 || o.tx >= level.w - 2;
    super(o.pxc != null ? o.pxc - 12 : o.tx * TILE - (edge ? 0 : 4), feet(o.ty) - 32, edge ? TILE : 24, 32);
    this.o = o; this.edge = edge; this.to = o.to; this.spawn = o.spawn; this.label = o.label || '';
    this.kind = o.cave ? 'cave' : o.gate ? 'gate' : o.boss ? 'boss' : o.house ? 'house' : o.stairs ? 'stairs' : edge ? 'edge' : 'door';
    this.prompt = o.boss ? 'Entrar: ' + (this.label || 'Arena') : o.house ? 'Entrar: ' + this.label : o.stairs ? (o.up ? 'Subir: ' : 'Descer: ') + this.label : 'Ir: ' + this.label;
    this.upInteract = true;
    if (edge) { this.x = o.tx <= 1 ? -4 : level.pw - TILE + 4; this.w = TILE; this.y = 0; this.h = level.ph; }
  }
  canInteract(world) { return !this.edge && !(this.kind === 'gate' && world.bossLocked); }
  update(dt, world) {
    if (!this.edge || world.transitioning) return;
    const p = world.player;
    if (p.dead || p.state === 'locked') return;
    const leftEdge = this.o.tx <= 1;
    if ((leftEdge && p.x < 3 && p.vx <= 0) || (!leftEdge && p.x + p.w > world.level.pw - 3 && p.vx >= 0)) world.game.travelTo(this.to, this.spawn, leftEdge ? -1 : 1);
  }
  interact(world) {
    if (this.kind === 'gate' && world.bossLocked) return;
    world.game.travelTo(this.to, this.spawn, 0);
  }
  draw(ctx, cx, cy, time) {
    if (this.edge) return;
    const x = Math.round(this.x - cx), b = Math.round(this.feetY - cy);
    if (this.kind === 'cave') {
      px(ctx, x - 2, b - 30, 28, 30, '#0a0c10'); px(ctx, x, b - 33, 24, 3, '#0a0c10'); px(ctx, x + 3, b - 35, 18, 2, '#0a0c10');
      px(ctx, x - 4, b - 30, 2, 30, '#2a3034'); px(ctx, x + 26, b - 30, 2, 30, '#2a3034');
      for (let i = 0; i < 3; i++) px(ctx, x + 5 + i * 6, b - 6 - ((time * 8 + i * 5) % 20), 1, 1, '#3a6a68');
    } else if (this.kind === 'gate') {
      px(ctx, x, b - 32, 24, 32, '#16181c');
      const open = !this.lockedVisual;
      for (let i = 0; i < 5; i++) px(ctx, x + 2 + i * 5, open ? b - 32 : b - 30, 2, open ? 6 : 30, '#4a5054');
      px(ctx, x, b - 32, 24, 2, '#5a6064');
    } else if (this.kind === 'boss') {
      px(ctx, x - 4, b - 40, 32, 40, '#1a1c22'); px(ctx, x, b - 36, 24, 36, '#0e0a10');
      px(ctx, x - 6, b - 42, 36, 4, '#3a3a44');
      const g = 0.5 + Math.sin(time * 3) * 0.5;
      px(ctx, x + 9, b - 30, 6, 6, `rgba(200,255,112,${0.4 + g * 0.5})`);
      px(ctx, x + 11, b - 24, 2, 8, `rgba(200,255,112,${0.3 + g * 0.3})`);
    } else if (this.kind === 'house') {
      // a porta já faz parte do desenho da casa: só um brilho na soleira quando o jogador está perto
      if (world_near(this)) { px(ctx, x + 6, b - 1, 12, 1, 'rgba(255,210,120,0.55)'); }
    } else if (this.kind === 'stairs') {
      // vão escuro com degraus descendo (ou subindo)
      px(ctx, x, b - 30, 24, 30, '#140c08'); px(ctx, x - 2, b - 32, 28, 3, '#3a2618'); px(ctx, x - 2, b - 30, 2, 30, '#2a1c12'); px(ctx, x + 24, b - 30, 2, 30, '#2a1c12');
      for (let k = 0; k < 5; k++) { const sy = this.o.up ? b - 6 - k * 5 : b - 26 + k * 5; px(ctx, x + 2 + (this.o.up ? k * 3 : k * 2), sy, 20 - k * 3, 2, k % 2 ? '#3a2818' : '#4a3220'); }
      px(ctx, x + 10, b - 22, 4, 4, `rgba(255,190,90,${0.25 + Math.sin(time * 3) * 0.1})`);
    } else {
      px(ctx, x, b - 30, 24, 30, '#2a1c14'); px(ctx, x + 2, b - 28, 20, 28, '#4a3020');
      px(ctx, x + 11, b - 28, 2, 28, '#2a1c14'); px(ctx, x + 17, b - 15, 2, 2, '#c8a040');
    }
  }
}

// ---------------------------------------------------------------- Lanterna (checkpoint)
export class Lantern extends Interactable {
  constructor(tx, ty, areaId) {
    super(tx * TILE, feet(ty) - 28, 16, 28);
    this.tx = tx; this.areaId = areaId; this.prompt = 'Descansar'; this.upInteract = true;
    this.light = { x: this.cx, y: this.y + 6, r: 70, color: '#ffc060', flicker: 0.12, intensity: 0.45 };
  }
  get spawnName() { return 'cp' + this.tx; }
  isLit(world) { return !!world.game.profile.flags[`cp_${this.areaId}_${this.tx}`]; }
  update(dt, world) { this.lit = this.isLit(world); this.light.r = this.lit ? 70 : 26; }
  interact(world) { world.game.restAt(this); }
  draw(ctx, cx, cy, time) {
    const x = Math.round(this.x - cx), b = Math.round(this.feetY - cy);
    px(ctx, x + 7, b - 22, 2, 22, '#2a2420'); px(ctx, x + 3, b - 2, 10, 2, '#2a2420');
    px(ctx, x + 3, b - 28, 10, 8, '#1a1612'); px(ctx, x + 4, b - 27, 8, 6, this.lit ? '#ffcc60' : '#3a3428');
    if (this.lit) {
      const f = Math.sin(time * 9) > 0 ? '#fff0b0' : '#ffd880';
      px(ctx, x + 6, b - 26, 4, 3, f);
    }
    px(ctx, x + 2, b - 29, 12, 2, '#3a3028');
  }
}

// ---------------------------------------------------------------- Baú
export class Chest extends Interactable {
  constructor(tx, ty, areaId, contents) {
    super(tx * TILE, feet(ty) - 12, 16, 12);
    this.flag = `chest_${areaId}_${tx}_${ty}`; this.contents = contents || { gold: 20 };
    this.prompt = 'Abrir'; this.upInteract = true;
  }
  canInteract(world) { return !world.game.profile.flags[this.flag]; }
  interact(world) { world.game.openChest(this); }
  draw(ctx, cx, cy, time, world) {
    const x = Math.round(this.x - cx), b = Math.round(this.feetY - cy);
    const open = world?.game.profile.flags[this.flag];
    px(ctx, x + 1, b - 9, 14, 9, '#5a3a1e'); px(ctx, x + 1, b - 9, 14, 1, '#7a5a2e');
    px(ctx, x + 1, b - 5, 14, 1, '#3a2410');
    if (open) { px(ctx, x + 1, b - 14, 14, 4, '#4a2e16'); px(ctx, x + 2, b - 9, 12, 2, '#1a0e06'); }
    else {
      px(ctx, x, b - 13, 16, 5, '#6a4422'); px(ctx, x, b - 13, 16, 1, '#8a6432');
      px(ctx, x + 7, b - 9, 2, 3, '#e0b040');
      if (Math.sin(time * 3) > 0.7) px(ctx, x + 12, b - 15, 1, 1, '#fff0a0');
    }
    px(ctx, x + 2, b - 12, 1, 12, '#2a1a0a'); px(ctx, x + 13, b - 12, 1, 12, '#2a1a0a');
  }
}

// ---------------------------------------------------------------- Recurso (árvore / veio de ferro)
export class ResourceNode extends Interactable {
  constructor(kind, tx, ty, areaId) {
    const tree = kind === 'wood';
    super(tx * TILE + (tree ? 0 : 1), feet(ty) - (tree ? 40 : 14), tree ? 16 : 14, tree ? 40 : 14);
    this.mat = kind; this.key = `${areaId}_${tx}_${ty}`;
    this.color = MATERIALS[kind].color;
    this.prompt = tree ? 'Cortar lenha' : kind === 'diamond' ? 'Minerar diamante' : kind === 'vibranium' ? 'Minerar vibranium' : 'Minerar ferro'; this.upInteract = false;
    this.once = kind === 'diamond' || kind === 'vibranium'; // veios raros não voltam ao descansar
    this.hits = 3; this.lastAttack = -1; this.shakeT = 0;
  }
  isDepleted(world) { return world.depleted.has(this.key) || (this.once && !!world.game.profile.flags['ore_' + this.key]); }
  canInteract(world) { return !this.isDepleted(world); }
  interact(world, player) { player.startGather(this); }
  update(dt) { if (this.shakeT > 0) this.shakeT -= dt; }
  draw(ctx, cx, cy, time, world) {
    const dep = world ? this.isDepleted(world) : false;
    const sh = this.shakeT > 0 ? Math.round(Math.sin(time * 80) * 1) : 0;
    const x = Math.round(this.x - cx) + sh, b = Math.round(this.feetY - cy);
    if (this.mat === 'wood') {
      px(ctx, x + 6, b - (dep ? 6 : 22), 5, dep ? 6 : 22, '#4a3020'); px(ctx, x + 6, b - (dep ? 6 : 22), 1, dep ? 6 : 22, '#6a4a30');
      if (dep) { px(ctx, x + 5, b - 7, 7, 2, '#8a6a40'); return; }
      const leaves = [[0, -40, 16, 12], [-3, -32, 22, 10], [1, -24, 14, 6]];
      for (const [lx, ly, lw, lh] of leaves) px(ctx, x + lx, b + ly, lw, lh, '#1e3a2e');
      px(ctx, x + 2, b - 39, 8, 3, '#2e5a44'); px(ctx, x - 1, b - 31, 6, 2, '#2e5a44');
    } else if (this.mat === 'diamond') {
      px(ctx, x, b - 10, 14, 10, '#2a2e34'); px(ctx, x + 2, b - 14, 9, 5, '#363a42'); px(ctx, x + 1, b - 10, 12, 1, '#4a4e56');
      if (!dep) {
        for (const [dx, dy, hh] of [[2, -9, 6], [6, -14, 9], [10, -8, 5]]) { px(ctx, x + dx, b + dy, 3, hh, '#4ac8d8'); px(ctx, x + dx, b + dy, 1, hh, '#c8faff'); px(ctx, x + dx + 1, b + dy - 1, 1, 1, '#ffffff'); }
        if (Math.sin(time * 3 + this.x) > 0.8) px(ctx, x + 7, b - 16, 1, 1, '#ffffff');
      }
    } else if (this.mat === 'vibranium') {
      px(ctx, x, b - 10, 14, 10, '#1e1a26'); px(ctx, x + 2, b - 14, 9, 5, '#2a2434'); px(ctx, x + 1, b - 10, 12, 1, '#3a3248');
      if (!dep) {
        const pulse = 0.5 + Math.sin(time * 4 + this.x) * 0.5;
        for (const [dx, dy, hh] of [[1, -10, 7], [5, -16, 11], [10, -11, 7]]) { px(ctx, x + dx, b + dy, 3, hh, '#7a3ad0'); px(ctx, x + dx + 1, b + dy, 1, hh, pulse > 0.5 ? '#e0b0ff' : '#b070ff'); }
        if (pulse > 0.9) px(ctx, x + 6, b - 18, 1, 1, '#ffffff');
      }
    } else {
      px(ctx, x, b - 10, 14, 10, '#3a3e44'); px(ctx, x + 2, b - 14, 9, 5, '#4a4e54'); px(ctx, x + 1, b - 10, 12, 1, '#5a5e64');
      if (!dep) {
        px(ctx, x + 3, b - 8, 3, 2, '#c8d0dc'); px(ctx, x + 8, b - 12, 2, 2, '#c8d0dc'); px(ctx, x + 9, b - 5, 3, 2, '#9aa4b0');
        if (Math.sin(time * 2 + this.x) > 0.9) px(ctx, x + 4, b - 9, 1, 1, '#ffffff');
      }
    }
  }
}

// ---------------------------------------------------------------- Placa
export class Sign extends Interactable {
  constructor(o) { super(o.tx * TILE + 2, feet(o.ty) - 16, 12, 16); this.text = o.text; this.prompt = 'Ler'; this.upInteract = true; }
  interact(world) { world.game.showSign(this.text); }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), b = Math.round(this.feetY - cy);
    px(ctx, x + 5, b - 10, 2, 10, '#3a2a1a'); px(ctx, x, b - 16, 12, 8, '#6a4a2a'); px(ctx, x, b - 16, 12, 1, '#8a6a3a');
    px(ctx, x + 2, b - 14, 8, 1, '#2a1a0a'); px(ctx, x + 2, b - 12, 6, 1, '#2a1a0a');
  }
}

// ---------------------------------------------------------------- Estação (embarque do trem)
export class Station extends Interactable {
  constructor(o) {
    super(o.tx * TILE, feet(o.ty) - 30, 16, 30); this.region = o.region; this.prompt = 'Embarcar'; this.upInteract = true;
    this.light = { x: this.cx, y: this.y + 8, r: 46, color: '#ff7040', flicker: 0.2, intensity: 0.5 };
  }
  interact(world) { world.game.useStation(this); }
  draw(ctx, cx, cy, time, world) {
    const on = world?.game.profile.flags.train_restored;
    const x = Math.round(this.x - cx), b = Math.round(this.feetY - cy);
    px(ctx, x + 2, b - 30, 12, 30, '#2a2a30'); px(ctx, x, b - 32, 16, 3, '#3a3a44'); px(ctx, x, b - 3, 16, 3, '#3a3a44');
    px(ctx, x + 4, b - 22, 8, 10, '#121216');
    if (on) {
      const p = 0.6 + Math.sin(time * 5) * 0.4;
      disc(ctx, x + 8, b - 17, 3, `rgba(255,110,60,${0.5 + p * 0.5})`); px(ctx, x + 7, b - 18, 2, 2, '#ffe0a0');
    } else px(ctx, x + 6, b - 19, 4, 4, '#3a2420');
  }
}

// ---------------------------------------------------------------- Item-chave no chão
export class KeyItem extends Interactable {
  constructor(o) { super(o.tx * TILE + 3, feet(o.ty) - 10, 10, 10); this.o = o; this.prompt = 'Pegar'; this.upInteract = true; }
  canInteract(world) { return !world.game.profile.flags[this.o.flag]; }
  interact(world) { world.game.pickKeyItem(this.o); }
  draw(ctx, cx, cy, time, world) {
    if (world?.game.profile.flags[this.o.flag]) return;
    const x = Math.round(this.cx - cx), y = Math.round(this.y - cy + 4 + Math.sin(time * 3) * 2);
    disc(ctx, x, y, 3, '#d8b050'); px(ctx, x - 1, y - 1, 2, 2, '#fff0b0');
    if (Math.sin(time * 5) > 0.5) { px(ctx, x + 4, y - 5, 1, 3, '#ffffff'); px(ctx, x + 3, y - 4, 3, 1, '#ffffff'); }
  }
}

// ---------------------------------------------------------------- Gatilho invisível
export class Trigger extends Interactable {
  constructor(o) { super(o.tx * TILE, o.ty * TILE, (o.w || 2) * TILE, (o.h || 2) * TILE); this.o = o; this.fired = false; }
  canInteract() { return false; }
  update(dt, world) {
    if (this.fired) return;
    if (overlap(this, world.player)) { this.fired = true; world.game.setFlag(this.o.flag); }
  }
}

// Gelo instável (ou escória em brasa, com o.fire): enquanto o jogador atravessa a faixa, pedaços caem perto dele (com aviso no chão).
export class Icefall extends Interactable {
  constructor(o) { super(o.tx * TILE, 0, (o.w || 10) * TILE, 9999); this.o = o; this.timer = 1.2; this.prompt = null; }
  canInteract() { return false; }
  near() { return false; }
  update(dt, world) {
    const p = world.player;
    if (p.dead || world.game.mode !== 'play' || p.cx < this.x || p.cx > this.x + this.w) { this.timer = Math.max(this.timer, 0.8); return; }
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = (this.o.every || 2.6) * (0.8 + Math.random() * 0.4);
    // mira um pouco à frente de quem corre, para não dar para ignorar parado nem correndo
    const x = Math.max(this.x + 8, Math.min(this.x + this.w - 8, p.cx + p.vx * 0.45 + (Math.random() - 0.5) * 16));
    bus.emit('debrisWarn', { x });
    const top = world.camera.y - 12;
    const fire = !!this.o.fire;
    world.schedule(0.75, () => world.addProjectile(new Projectile({ x, y: top, w: fire ? 10 : 8, h: fire ? 10 : 14, vx: 0, vy: 240, gravity: 520, life: 2.2, team: 'enemy', kind: fire ? 'cinder' : 'icicle', trail: fire, reflectable: false,
      hit: { source: null, team: 'enemy', power: this.o.power || 22, mult: 1, poise: 40, knock: [90, -80], status: fire ? { burn: 3 } : { chill: 1 } } })));
  }
}

// Grelha de fogo: ciclo fixo (fumaça → aviso aceso → coluna de fogo). Ritmo previsível de propósito:
// o jogador aprende a contar. o.period (s), o.offset (s) e o.power (dano base).
export class FlameVent extends Interactable {
  static WARN = 0.75;
  static BURST = 0.85;
  constructor(o, level) {
    const gy = level.groundBelow(o.tx * TILE + 8, (o.ty ?? 2) * TILE) ?? level.ph; // linha 2: pula o teto das cavernas
    super(o.tx * TILE + 1, gy - 60, 14, 60);
    this.o = o; this.gy = gy; this.prompt = null; this.period = o.period || 3; this.offset = o.offset || 0;
    this.burstId = -1; this.light = null;
  }
  canInteract() { return false; }
  near() { return false; }
  phase(time) { return ((time + this.offset) % this.period + this.period) % this.period; }
  // 'idle' | 'warn' | 'burst'
  stateAt(time) {
    const t = this.phase(time), b = this.period - FlameVent.BURST, w = b - FlameVent.WARN;
    return t >= b ? 'burst' : t >= w ? 'warn' : 'idle';
  }
  update(dt, world) {
    const st = this.stateAt(world.time), p = world.player;
    const vis = Math.abs(this.cx - world.camera.x - 240) < 320;
    this.light = st === 'idle' ? null : { x: this.cx, y: this.gy - (st === 'burst' ? 26 : 4), r: st === 'burst' ? 70 : 30, color: '#ff7a20', flicker: 0.3, intensity: st === 'burst' ? 0.7 : 0.35 };
    if (st === 'warn' && vis && Math.random() < 14 * dt) world.particles.spawn({ x: this.cx + (Math.random() - 0.5) * 10, y: this.gy - 2, vx: (Math.random() - 0.5) * 8, vy: -30 - Math.random() * 20, life: 0.7, color: 'rgba(90,80,80,0.5)', size: 2, grow: 2 });
    if (st !== 'burst') return;
    const id = Math.floor((world.time + this.offset) / this.period);
    if (id !== this.burstId) { this.burstId = id; this.hitDone = false; if (vis) { audio.play('fire', { vol: 0.5 }); } }
    if (vis && Math.random() < 30 * dt) world.particles.spawn({ x: this.cx + (Math.random() - 0.5) * 10, y: this.gy - Math.random() * 50, vx: (Math.random() - 0.5) * 20, vy: -60 - Math.random() * 60, life: 0.4, color: Math.random() < 0.5 ? '#ff8a2a' : '#ffd060', size: 2, add: true });
    if (this.hitDone || p.dead) return;
    const box = { x: this.x - 1, y: this.gy - 56, w: this.w + 2, h: 56 };
    if (overlap(box, p)) {
      this.hitDone = true;
      p.receive({ source: null, team: 'enemy', power: this.o.power || 30, mult: 1, poise: 40, knock: [140, -220], dir: Math.sign(p.cx - this.cx) || 1, kind: 'aoe', status: { burn: 3 } }, world);
    }
  }
  draw(ctx, cx, cy, time, world) {
    const x = Math.round(this.x - cx), b = Math.round(this.gy - cy);
    const st = world ? this.stateAt(world.time) : 'idle';
    // grelha
    px(ctx, x - 1, b - 3, 16, 3, '#2a2224'); px(ctx, x - 1, b - 3, 16, 1, '#5a4a48');
    for (let k = 1; k < 14; k += 3) px(ctx, x + k, b - 2, 1, 2, st === 'idle' ? '#3a1408' : '#ff6a1a');
    if (st === 'warn') {
      const a = this.phase(world.time) - (this.period - FlameVent.BURST - FlameVent.WARN);
      const hh = Math.round(4 + a * 10);
      px(ctx, x + 3, b - 3 - hh, 8, hh, 'rgba(255,90,30,0.35)');
    } else if (st === 'burst') {
      const a = this.phase(world.time) - (this.period - FlameVent.BURST);
      const grow = Math.min(1, a / 0.1) * Math.min(1, (FlameVent.BURST - a) / 0.15);
      const H = Math.round(56 * grow);
      for (let j = 0; j < H; j++) {
        const wob = Math.round(Math.sin(time * 30 + j * 0.5) * 1.5), half = Math.max(2, Math.round(7 - j / H * 4));
        const c = j < H * 0.3 ? '#ffe080' : j < H * 0.65 ? '#ffa030' : '#e04a10';
        px(ctx, x + 7 - half + wob, b - 3 - j, half * 2, 1, c);
      }
    }
  }
}

// ---------------------------------------------------------------- Coletáveis (ouro, materiais, itens)
export class Pickup extends Entity {
  constructor(kind, value, x, y, id = null) {
    super(x - 3, y - 3, 6, 6);
    this.kind = kind; this.value = value; this.id = id;
    this.vx = (Math.random() - 0.5) * 120; this.vy = -120 - Math.random() * 80;
    this.age = 0; this.life = 40;
    this.color = kind === 'gold' ? '#ffd040' : kind === 'mat' ? MATERIALS[id].color : '#e0e0ff';
  }
  update(dt, world) {
    this.age += dt; this.life -= dt;
    if (this.life <= 0) { this.remove = true; return; }
    const p = world.player;
    const dx = p.cx - this.cx, dy = p.cy - this.cy, d = Math.hypot(dx, dy);
    if (this.age > 0.35 && d < 56 && !p.dead) {
      this.noGravity = true;
      const s = 260 + (56 - d) * 6;
      this.vx = (dx / d) * s; this.vy = (dy / d) * s;
      this.x += this.vx * dt; this.y += this.vy * dt;
      if (d < 8) { this.remove = true; world.game.collectPickup(this); }
      return;
    }
    this.noGravity = false;
    moveBody(this, world.level, dt);
    if (this.onGround) this.vx *= 0.8;
  }
  draw(ctx, cx, cy, time) {
    const x = Math.round(this.cx - cx), y = Math.round(this.cy - cy);
    if (this.life < 5 && Math.floor(time * 10) % 2) return;
    if (this.kind === 'gold') { px(ctx, x - 2, y - 2, 4, 4, '#c89a20'); px(ctx, x - 1, y - 2, 2, 1, '#fff0a0'); }
    else { px(ctx, x - 2, y - 2, 5, 5, '#0b0910'); px(ctx, x - 1, y - 1, 3, 3, this.color); px(ctx, x - 1, y - 1, 1, 1, '#ffffff'); }
  }
}

