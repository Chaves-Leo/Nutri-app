// Mundo de uma área carregada: entidades, projéteis, áreas de dano, interativos, câmera, luz e clima.
// Expõe a API que as entidades usam (targetsFor, addProjectile, explode, schedule, ...).
import { AREAS, getLevel, eliteKey } from './areas/index.js';
import { REGIONS } from '../data/regions.js';
import { Camera } from './camera.js';
import { Particles } from '../gfx/particles.js';
import { Lighting } from '../gfx/lighting.js';
import { bakeTiles, bakeDecor, drawLiquids } from '../gfx/tiles.js';
import { makeBackground, drawBackground, blit } from '../gfx/backgrounds.js';
import { drawText, textWidth } from '../gfx/font.js';
import { Enemy } from '../entities/enemy.js';
import { Boss } from '../entities/boss.js';
import { Grael } from '../entities/bosses/grael.js';
import { Sythra } from '../entities/bosses/sythra.js';
import { Torrak } from '../entities/bosses/torrak.js';
import { Vhorz } from '../entities/bosses/vhorz.js';
import { HitArea } from '../entities/projectile.js';
import { NPC, Door, Lantern, Chest, ResourceNode, Sign, Station, KeyItem, Trigger, Pickup, Icefall, FlameVent } from '../entities/interactables.js';
import { bus } from '../core/events.js';
import { overlap, randInt } from '../core/math.js';
import { TILE, VIEW_W, VIEW_H, ACTIVE_RANGE } from '../config.js';

const NO_LIGHT = new Set(['arrow', 'arrowRain', 'knife', 'debris', 'harpoon', 'thorn', 'rootspike', 'boulder', 'shard']);
const FIRE_KINDS = new Set(['fire', 'fireball', 'cinder', 'flamepillar', 'flame', 'meteor', 'firewhip']);
const NODE_MATS = { T: 'wood', I: 'iron', D: 'diamond', V: 'vibranium' };
export const BOSSES = { grael: Grael, sythra: Sythra, torrak: Torrak, vhorz: Vhorz };

const bakeCache = new Map();
function baked(areaId, level, theme, area) {
  if (!bakeCache.has(areaId)) {
    bakeCache.set(areaId, {
      tiles: bakeTiles(level, theme, !!area.cave),
      decor: bakeDecor(level, theme, area.objects || []),
      bg: makeBackground(area.region, theme, !!area.cave, { indoor: !!area.indoor }),
    });
  }
  return bakeCache.get(areaId);
}

export class World {
  constructor(game, areaId) {
    this.game = game;
    this.areaId = areaId;
    this.area = AREAS[areaId];
    if (!this.area) throw new Error('Área inexistente: ' + areaId);
    this.level = getLevel(areaId);
    this.region = REGIONS[this.area.region];
    this.theme = this.region.theme;
    const b = baked(areaId, this.level, this.theme, this.area);
    this.tilesCanvas = b.tiles; this.decor = b.decor; this.bg = b.bg;
    this.camera = new Camera();
    this.camera.shakeEnabled = game.settings.shake;
    this.particles = new Particles();
    this.particles.density = game.settings.particles * (game.settings.perf ? 0.5 : 1);
    this.lighting = game.lighting;
    this.player = game.player;
    this.entities = []; this.projectiles = []; this.areas = []; this.interactables = []; this.pickups = [];
    this.timers = []; this.bolts = []; this.texts = []; this.foes = [];
    this.nodes = [];
    this.depleted = game.areaState(areaId).depleted;
    this.time = 0; this.hitstop = 0;
    this.boss = null; this.bossLocked = false;
    this.nearInteract = null;
    this.transitioning = false;
    this.ambient = this.area.cave ? 'rgba(3,5,9,0.80)' : this.theme.ambient;
    this.rain = []; this.spores = []; this.snow = []; this.embers = [];
    if (this.theme.weather === 'spores' && !this.area.indoor) for (let i = 0; i < (this.area.cave ? 14 : 34); i++) this.spores.push({ x: Math.random() * VIEW_W, y: Math.random() * VIEW_H, s: 6 + Math.random() * 10, ph: Math.random() * 6, big: Math.random() < 0.25 });
    if (this.theme.weather === 'snow' && !this.area.cave && !this.area.indoor) for (let i = 0; i < 60; i++) this.snow.push({ x: Math.random() * VIEW_W, y: Math.random() * VIEW_H, s: 14 + Math.random() * 26, ph: Math.random() * 6, big: Math.random() < 0.3 });
    if (this.theme.weather === 'embers' && !this.area.indoor) for (let i = 0; i < (this.area.cave ? 20 : 44); i++) this.embers.push({ x: Math.random() * VIEW_W, y: Math.random() * VIEW_H, s: 10 + Math.random() * 26, ph: Math.random() * 6, big: Math.random() < 0.2 });
    if (this.theme.weather === 'rain' && !this.area.cave && !this.area.indoor) for (let i = 0; i < 70; i++) this.rain.push({ x: Math.random() * VIEW_W, y: Math.random() * VIEW_H, s: 280 + Math.random() * 160 });
    this.populate();
  }

  // ------------------------------------------------------------------ montagem
  populate() {
    const a = this.area, p = this.game.profile, lvl = this.level;
    for (const m of lvl.markers) {
      const enemyId = a.legend?.[m.ch];
      if (enemyId) {
        if (a.safe) continue;
        const key = eliteKey(a.id, m, enemyId);
        if (key && p.flags[key]) continue;
        this.entities.push(new Enemy(enemyId, m.tx, m.ty, { key }));
        continue;
      }
      if (m.ch === 'C') this.interactables.push(new Lantern(m.tx, m.ty, a.id));
      else if (NODE_MATS[m.ch]) { const n = new ResourceNode(NODE_MATS[m.ch], m.tx, m.ty, a.id); this.nodes.push(n); this.interactables.push(n); }
      else if (m.ch === 'H') this.interactables.push(new Chest(m.tx, m.ty, a.id, a.chests?.[`${m.tx},${m.ty}`]));
    }
    for (const o of a.objects || []) {
      switch (o.type) {
        case 'npc': this.interactables.push(new NPC(o.id, o.tx, o.ty)); break;
        case 'door': this.interactables.push(new Door(o, lvl)); break;
        case 'sign': this.interactables.push(new Sign(o)); break;
        case 'station': this.interactables.push(new Station(o)); break;
        case 'keyitem': if (!p.flags[o.flag]) this.interactables.push(new KeyItem(o)); break;
        case 'trigger': if (!p.flags[o.flag]) this.interactables.push(new Trigger(o)); break;
        case 'icefall': this.interactables.push(new Icefall(o)); break;
        case 'cinderfall': this.interactables.push(new Icefall({ ...o, fire: true })); break;
        case 'flamevent': this.interactables.push(new FlameVent(o, lvl)); break;
        case 'boss': {
          if (p.flags['boss_' + o.id]) break;
          const B = BOSSES[o.id];
          if (B) { this.boss = new B(o.tx, o.ty); this.boss.facing = -1; this.entities.push(this.boss); }
          break;
        }
        default: break;
      }
    }
  }

  placePlayer(tx, ty, dir = 0) {
    const pl = this.player;
    pl.x = tx * TILE + 8 - pl.w / 2;
    pl.y = (ty + 1) * TILE - pl.h;
    pl.vx = 0; pl.vy = 0;
    if (dir) pl.facing = dir;
    pl.lastSafe = { x: pl.x, y: pl.y };
    this.camera.snap(pl.cx, pl.cy, this.level);
  }

  respawnEnemies() {
    this.entities = this.entities.filter((e) => !(e instanceof Enemy));
    const a = this.area, p = this.game.profile;
    if (a.safe) return;
    for (const m of this.level.markers) {
      const enemyId = a.legend?.[m.ch];
      if (!enemyId) continue;
      const key = eliteKey(a.id, m, enemyId);
      if (key && p.flags[key]) continue;
      this.entities.push(new Enemy(enemyId, m.tx, m.ty, { key }));
    }
  }

  // ------------------------------------------------------------------ API das entidades
  targetsFor(team) {
    if (team === 'player') return this.foes;
    return this.player.dead ? [] : [this.player];
  }
  addProjectile(p) { this.projectiles.push(p); return p; }
  addArea(a) { this.areas.push(a); return a; }
  addEntity(e) { this.entities.push(e); return e; }
  schedule(delay, fn) { this.timers.push({ t: delay, fn }); }

  nearestEnemy(from, range) {
    let best = null, bd = range;
    for (const e of this.foes) {
      const d = Math.hypot(e.cx - from.cx, e.cy - from.cy);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  explode(x, y, r, team, hit, fx = 'arcane') {
    this.addArea(new HitArea({ x: x - r, y: y - r, w: r * 2, h: r * 2, team, hit: { ...hit, poise: (hit?.poise || 10) + 10 }, life: 0.06 }));
    const col = fx === 'fire' ? ['#ff7a20', '#ffd060'] : fx === 'ice' ? ['#7ad8ff', '#e8faff'] : ['#a050ff', '#f0c8ff'];
    this.particles.burst(x, y, 22, { speed: r * 4, color: col[0], life: 0.45, size: 2, drag: 3, add: true });
    this.particles.burst(x, y, 10, { speed: r * 2, color: col[1], life: 0.3, size: 1, add: true });
    this.particles.spawn({ x, y, type: 'ring', size: 4, grow: r * 5, life: 0.22, color: col[1], add: true });
    this.flashLight(x, y, r * 2.2, col[0]);
    this.camera.shake(2);
    bus.emit('explode', { x, y, r, fx });
  }

  lightning(x, team, hit) {
    const top = this.camera.y - 10;
    const gy = this.level.groundBelow(x, Math.max(0, this.player.y - 40)) ?? this.level.ph;
    this.addArea(new HitArea({ x: x - 10, y: top, w: 20, h: gy - top, team, hit, life: 0.08 }));
    const pts = []; let px_ = x;
    for (let y = top; y < gy; y += 10) { pts.push([px_, y]); px_ = x + (Math.random() - 0.5) * 12; }
    pts.push([x, gy]);
    this.bolts.push({ pts, t: 0.2 });
    this.particles.burst(x, gy, 14, { speed: 120, angle: -Math.PI / 2, spread: 2, color: '#e0c8ff', life: 0.35, add: true });
    this.flashLight(x, gy - 20, 120, '#d0a0ff');
    this.camera.shake(2);
    bus.emit('lightning', { x, y: gy });
  }

  flashLight(x, y, r, color) { this.tempLights = this.tempLights || []; this.tempLights.push({ x, y, r, color, t: 0.15, intensity: 0.6 }); }

  hitNodes(box, attack) {
    for (const n of this.nodes) {
      if (n.isDepleted(this) || n.lastAttack === attack.id || !overlap(box, n)) continue;
      n.lastAttack = attack.id; n.hits--; n.shakeT = 0.2;
      this.particles.burst(n.cx, n.cy, 5, { speed: 80, color: n.color, life: 0.35, g: 300, size: 2 });
      bus.emit('nodeHit', { mat: n.mat });
      if (n.hits <= 0) this.harvest(n);
    }
  }

  harvest(node) {
    if (node.isDepleted(this)) return;
    this.depleted.add(node.key);
    node.hits = 3;
    if (node.once) this.game.setFlag('ore_' + node.key);
    const qty = node.mat === 'wood' ? randInt(2, 3) : node.mat === 'diamond' || node.mat === 'vibranium' ? 1 : randInt(1, 2);
    for (let i = 0; i < qty; i++) this.pickups.push(new Pickup('mat', 1, node.cx, node.y + 6, node.mat));
    bus.emit('harvest', { mat: node.mat, x: node.cx, y: node.cy });
  }

  dropLoot(x, y, gold, mats) {
    let left = gold;
    const coins = Math.min(8, Math.max(1, Math.ceil(gold / 8)));
    for (let i = 0; i < coins && left > 0; i++) {
      const v = i === coins - 1 ? left : Math.ceil(gold / coins);
      left -= v;
      this.pickups.push(new Pickup('gold', v, x, y));
    }
    for (const [m, n] of Object.entries(mats || {})) for (let i = 0; i < n; i++) this.pickups.push(new Pickup('mat', 1, x, y, m));
  }

  interact(obj, player) { if (obj && obj.canInteract(this)) obj.interact(this, player); }

  addText(x, y, text, color = '#fff', big = false) {
    if (this.texts.length > 40) this.texts.shift();
    this.texts.push({ x, y, text: String(text), color, t: 0.8, vy: -40, big });
  }

  // ------------------------------------------------------------------ atualização
  update(dt) {
    this.time += dt;
    const pl = this.player;
    if (pl.pendingHitstop) { this.hitstop = Math.max(this.hitstop, Math.min(0.12, pl.pendingHitstop)); pl.pendingHitstop = 0; }
    if (pl.pendingShake) { this.camera.shake(pl.pendingShake); pl.pendingShake = 0; }
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      this.camera.update(dt * 0.5, pl, this.level);
      return;
    }
    this.foes = this.entities.filter((e) => (e instanceof Enemy || e instanceof Boss) && !e.dead && (!(e instanceof Boss) || e.active));
    pl.update(dt, this);
    for (const e of this.entities) {
      if (e instanceof Enemy && !e.aggro && !e.dead && Math.abs(e.cx - pl.cx) > ACTIVE_RANGE) continue; // fora da faixa ativa
      e.update(dt, this);
    }
    for (const p of this.projectiles) p.update(dt, this);
    for (const a of this.areas) a.update(dt, this);
    for (const i of this.interactables) i.update(dt, this);
    for (const k of this.pickups) k.update(dt, this);
    for (let i = this.timers.length - 1; i >= 0; i--) {
      const t = this.timers[i];
      t.t -= dt;
      if (t.t <= 0) { this.timers.splice(i, 1); try { t.fn(); } catch (err) { console.error(err); } }
    }
    this.entities = this.entities.filter((e) => !e.remove || e === this.boss);
    this.projectiles = this.projectiles.filter((p) => !p.remove);
    this.areas = this.areas.filter((a) => !a.remove);
    this.pickups = this.pickups.filter((p) => !p.remove);
    this.interactables = this.interactables.filter((i) => !i.remove);
    for (const b of this.bolts) b.t -= dt;
    this.bolts = this.bolts.filter((b) => b.t > 0);
    if (this.tempLights) { for (const l of this.tempLights) l.t -= dt; this.tempLights = this.tempLights.filter((l) => l.t > 0); }
    for (const t of this.texts) { t.t -= dt; t.y += t.vy * dt; t.vy *= 0.92; }
    this.texts = this.texts.filter((t) => t.t > 0);

    // interação mais próxima
    this.nearInteract = null;
    if (pl.state === 'move' && !pl.dead) {
      let bd = 1e9;
      for (const i of this.interactables) {
        if (!i.near(pl) || !i.canInteract(this)) continue;
        const d = Math.abs(i.cx - pl.cx);
        if (d < bd) { bd = d; this.nearInteract = i; }
      }
    }
    if (this._lastNear && this._lastNear !== this.nearInteract) this._lastNear._near = 0;
    if (this.nearInteract) this.nearInteract._near = 1;
    this._lastNear = this.nearInteract;

    // chefe: ativa ao entrar na arena
    if (this.boss && !this.boss.active && !this.boss.dead && pl.cx > this.level.pw * 0.33) this.game.startBoss(this.boss);
    this.bossLocked = !!(this.boss && this.boss.active && !this.boss.dead);

    this.updateAmbient(dt);
    this.particles.update(dt);
    this.camera.update(dt, pl, this.level);
  }

  updateAmbient(dt) {
    const cx = this.camera.x, cy = this.camera.y;
    for (const em of this.decor.emitters) {
      if (em.x < cx - 40 || em.x > cx + VIEW_W + 40 || em.y < cy - 40 || em.y > cy + VIEW_H + 40) continue;
      if (Math.random() < (em.rate || 6) * dt) {
        if (em.kind === 'fire') this.particles.spawn({ x: em.x + (Math.random() - 0.5) * 8, y: em.y, vx: (Math.random() - 0.5) * 10, vy: -30 - Math.random() * 30, life: 0.5, color: Math.random() < 0.5 ? '#ff8a2a' : '#ffd060', size: 2, add: true });
        else if (em.kind === 'smoke') this.particles.spawn({ x: em.x + (Math.random() - 0.5) * 4, y: em.y, vx: 6 + Math.random() * 6, vy: -10 - Math.random() * 8, life: 2.6, color: Math.random() < 0.5 ? 'rgba(120,130,140,0.22)' : 'rgba(90,98,108,0.25)', size: 3, grow: 3 });
        else this.particles.spawn({ x: em.x + (Math.random() - 0.5) * 12, y: em.y, vx: (Math.random() - 0.5) * 20, vy: -20 - Math.random() * 40, life: 1.2, color: '#ff9a40', size: 1, add: true });
      }
    }
    for (const r of this.rain) {
      r.y += r.s * dt; r.x -= r.s * 0.18 * dt;
      if (r.y > VIEW_H) { r.y = -8; r.x = Math.random() * (VIEW_W + 40); }
      if (r.x < -4) r.x += VIEW_W + 8;
    }
    const wind = this.area.windy ? 38 : 12;
    for (const f of this.snow) {
      f.y += f.s * dt * (f.big ? 1.3 : 1); f.ph += dt; f.x += (Math.sin(f.ph * 1.3) * 10 - wind) * dt;
      if (f.y > VIEW_H + 2) { f.y = -3; f.x = Math.random() * (VIEW_W + 40); }
      if (f.x < -4) f.x += VIEW_W + 8;
    }
    for (const e of this.embers) {
      e.y -= e.s * dt; e.ph += dt * 3; e.x += Math.sin(e.ph * 0.7) * 14 * dt + 6 * dt;
      if (e.y < -4) { e.y = VIEW_H + 4; e.x = Math.random() * VIEW_W; }
      if (e.x > VIEW_W + 4) e.x = -4;
    }
    for (const sp of this.spores) {
      sp.y -= sp.s * dt; sp.ph += dt; sp.x += Math.sin(sp.ph * 0.9) * 8 * dt + 3 * dt;
      if (sp.y < -4) { sp.y = VIEW_H + 4; sp.x = Math.random() * VIEW_W; }
      if (sp.x > VIEW_W + 4) sp.x = -4;
    }
    if (this.area.cave && this.theme.weather !== 'spores' && Math.random() < 2 * dt) {
      this.particles.spawn({ x: cx + Math.random() * VIEW_W, y: cy + Math.random() * VIEW_H, vx: (Math.random() - 0.5) * 6, vy: -4, life: 3, color: '#5ac8c0', size: 1, add: true });
    }
  }

  // ------------------------------------------------------------------ desenho
  render(ctx) {
    const cam = this.camera, cx = cam.rx, cy = cam.ry, t = this.time;
    const lite = !!this.game.settings.perf;
    drawBackground(ctx, this.bg, cam.x, cam.y, this.level.ph, this.time, lite);
    blit(ctx, this.decor.canvas, -cx, -cy);
    blit(ctx, this.tilesCanvas, -cx, -cy);
    for (const i of this.interactables) if (this.onScreen(i, cx, cy)) i.draw(ctx, cx, cy, t, this);
    for (const k of this.pickups) k.draw(ctx, cx, cy, t);
    for (const e of this.entities) if (this.onScreen(e, cx, cy, 80)) e.draw(ctx, cx, cy, t, this);
    this.player.draw(ctx, cx, cy, t);
    drawLiquids(ctx, this.tilesCanvas.liquids, this.theme, cx, cy, t, VIEW_W, VIEW_H);
    for (const p of this.projectiles) p.draw(ctx, cx, cy, t);
    this.particles.draw(ctx, cx, cy);
    for (const b of this.bolts) {
      ctx.strokeStyle = `rgba(230,210,255,${Math.min(1, b.t * 8)})`; ctx.lineWidth = 2;
      ctx.beginPath(); b.pts.forEach(([x, y], k) => (k ? ctx.lineTo(x - cx, y - cy) : ctx.moveTo(x - cx, y - cy))); ctx.stroke();
    }
    // luz
    if (this.lighting.enabled) {
      const lights = [...this.decor.lights];
      for (const i of this.interactables) if (i.light) lights.push(i.light);
      for (const p of this.projectiles) if (!NO_LIGHT.has(p.kind)) lights.push({ x: p.cx, y: p.cy, r: p.kind === 'flamepillar' || p.kind === 'meteor' ? 60 : 34, color: FIRE_KINDS.has(p.kind) ? '#ff8a30' : p.kind === 'ice' || p.kind === 'icicle' ? '#7ad8ff' : p.kind === 'spore' ? '#a8ff60' : '#b070ff', intensity: 0.4 });
      if (this.tempLights) for (const l of this.tempLights) lights.push(l);
      lights.push({ x: this.player.cx, y: this.player.cy - 4, r: this.area.cave ? 90 : 60, color: '#ffd0a0', intensity: 0.12 });
      this.lighting.render(ctx, this.ambient, lights, cx, cy, t, !lite);
    }
    // vinheta sutil (profundidade e foco no centro)
    if (!World.vignette) {
      const c = document.createElement('canvas'); c.width = VIEW_W; c.height = VIEW_H;
      const vctx = c.getContext('2d');
      const g = vctx.createRadialGradient(VIEW_W / 2, VIEW_H * 0.55, VIEW_H * 0.35, VIEW_W / 2, VIEW_H * 0.55, VIEW_W * 0.62);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(2,3,8,0.45)');
      vctx.fillStyle = g; vctx.fillRect(0, 0, VIEW_W, VIEW_H);
      World.vignette = c;
    }
    if (!lite) ctx.drawImage(World.vignette, 0, 0);
    if (this.rain.length) {
      ctx.strokeStyle = 'rgba(160,190,210,0.28)'; ctx.lineWidth = 1; ctx.beginPath();
      for (const r of this.rain) { ctx.moveTo(Math.round(r.x), Math.round(r.y)); ctx.lineTo(Math.round(r.x - 2), Math.round(r.y + 7)); }
      ctx.stroke();
    }
    if (this.snow.length) {
      ctx.fillStyle = 'rgba(235,242,255,0.75)';
      for (const f of this.snow) ctx.fillRect(Math.round(f.x), Math.round(f.y), f.big ? 2 : 1, f.big ? 2 : 1);
    }
    if (this.embers.length) {
      for (const e of this.embers) {
        const a = 0.45 + Math.sin(e.ph * 2) * 0.35;
        ctx.fillStyle = e.big ? `rgba(255,200,90,${a})` : `rgba(255,120,40,${a})`;
        ctx.fillRect(Math.round(e.x), Math.round(e.y), e.big ? 2 : 1, e.big ? 2 : 1);
      }
    }
    if (this.spores.length) {
      for (const sp of this.spores) {
        const a = 0.35 + Math.sin(sp.ph * 2) * 0.25;
        ctx.fillStyle = `rgba(200,255,120,${a})`;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.big ? 2 : 1, sp.big ? 2 : 1);
      }
    }
    for (const e of this.entities) if (e instanceof Enemy && !e.dead && e.hp < e.maxHp && this.onScreen(e, cx, cy)) this.drawEnemyBar(ctx, e, cx, cy);
    for (const tx of this.texts) {
      const s = tx.big ? 2 : 1;
      ctx.globalAlpha = Math.min(1, tx.t * 3);
      drawText(ctx, tx.text, Math.round(tx.x - cx - textWidth(tx.text, s) / 2), Math.round(tx.y - cy), tx.color, s);
      ctx.globalAlpha = 1;
    }
    // indicação de interação (desenhada pela interface, acima do canvas)
    const ni = this.nearInteract;
    this.game.ui.setPrompt(ni && ni.prompt ? ni : null, ni ? ni.cx - cx : 0, ni ? ni.y - cy - 4 : 0, this.game.keyHint('interact'), ni?.prompt || '');
  }

  drawEnemyBar(ctx, e, cx, cy) {
    const w = Math.max(14, Math.min(30, e.w + 4)), x = Math.round(e.cx - cx - w / 2), y = Math.round(e.y - cy - 6);
    ctx.fillStyle = '#0b0910'; ctx.fillRect(x - 1, y - 1, w + 2, 4);
    ctx.fillStyle = '#5a1a1a'; ctx.fillRect(x, y, w, 2);
    ctx.fillStyle = e.elite ? '#ffb030' : '#e04040'; ctx.fillRect(x, y, Math.round(w * e.hp / e.maxHp), 2);
  }

  onScreen(e, cx, cy, pad = 40) {
    return e.x + e.w > cx - pad && e.x < cx + VIEW_W + pad && e.y + e.h > cy - pad && e.y < cy + VIEW_H + pad;
  }
}
