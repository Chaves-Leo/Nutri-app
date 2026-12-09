// Jogador: máquina de estados (mover, atacar, habilidade, esquiva, bloqueio, dano, coleta, morte).
import { Actor, newAttackId } from './actor.js';
import { Projectile, HitArea, Trap } from './projectile.js';
import { CLASSES, classSpriteSpec } from '../data/classes.js';
import { ITEMS } from '../data/items.js';
import { getSprite, frameIndex, drawSprite } from '../gfx/spritebank.js';
import { moveBody, T_SOLID, T_ONEWAY } from '../world/level.js';
import { input } from '../core/input.js';
import { bus } from '../core/events.js';
import { audio } from '../core/audio.js';
import { computeStats } from '../systems/stats.js';
import { countItem, removeById, equipVisuals } from '../systems/inventory.js';
import { approach, clamp } from '../core/math.js';

const RUN = 118, JUMP = 395, AIR_JUMP = 350;
const TRAILS = { atk1: [-110, 40], atk2: [50, -120], atk3: [-130, 50], heavy: [-140, 60], spin: [-180, 180], air: [-60, 100], up: [60, -150], atk4: [-120, 50], lunge: [-10, 10], bash: [-20, 20] };

export class Player extends Actor {
  constructor(profile) {
    super(0, 0, 12, 26);
    this.team = 'player';
    this.profile = profile;
    this.cls = CLASSES[profile.classId];
    this.state = 'move'; this.stateT = 0;
    this.cds = { skill1: 0, skill2: 0, special: 0, dodge: 0, potion: 0 };
    this.jumpsLeft = this.cls.jumps; this.coyote = 0; this.jumpHeld = false;
    this.buffs = {};
    this.attack = null;
    this.lastSafe = { x: 0, y: 0 }; this.safeT = 0;
    this.maxPoise = this.poise = 1;
    this.afterimages = [];
    this.hidden = 0;
    this.lastStandUsed = false;
    this.inCombatT = 0;
    this.regenBuff = null;
    this.refreshStats(true);
    const rc = this.cls.resource;
    this.res = rc.start >= rc.max ? this.resMax : rc.start;
  }

  refreshStats(full = false) {
    const s = computeStats(this.profile);
    this.stats = s;
    this.maxHp = s.maxHp; this.def = s.def; this.resMax = s.resMax;
    if (full) this.hp = this.profile.hp ? Math.min(this.profile.hp, this.maxHp) : this.maxHp;
    this.hp = Math.min(this.hp, this.maxHp);
    if (this.res > this.resMax) this.res = this.resMax;
    this.sprite = getSprite(classSpriteSpec(this.profile.classId, equipVisuals(this.profile)));
  }

  get resource() { return this.cls.resource; }
  hasBuff(id) { return this.buffs[id] && this.buffs[id].t > 0; }

  // -------------------------------------------------------------------------
  update(dt, world) {
    this.updateStatus(dt, world);
    this.stateT += dt;
    for (const k in this.cds) if (this.cds[k] > 0) this.cds[k] -= dt;
    for (const k in this.buffs) { this.buffs[k].t -= dt; if (this.buffs[k].t <= 0) { delete this.buffs[k]; bus.emit('buffEnd', { id: k }); } }
    this.inCombatT -= dt;
    this.superArmor = this.hasBuff('titan') || (this.state === 'attack' && this.attack?.def.superArmor && this.attack.phase < 2);
    this.updateResource(dt);
    this.updateJumpTimers(dt);
    if (this.regenBuff) { this.regenBuff.t -= dt; this.heal(this.maxHp * 0.01 * dt * 3); if (this.regenBuff.t <= 0) this.regenBuff = null; }
    if (this.hidden > 0) this.hidden -= dt;
    for (const a of this.afterimages) a.t -= dt;
    this.afterimages = this.afterimages.filter((a) => a.t > 0);

    if (this.state === 'dead') { this.vx = approach(this.vx, 0, 600 * dt); moveBody(this, world.level, dt); return; }
    if (this.state === 'locked') { this.vx = approach(this.vx, 0, 900 * dt); moveBody(this, world.level, dt); return; }
    if (this.stunned) { this.vx = approach(this.vx, 0, 900 * dt); moveBody(this, world.level, dt); this.attack = null; if (this.state !== 'hurt') this.state = 'move'; return; }

    switch (this.state) {
      case 'move': this.updateMove(dt, world); break;
      case 'attack': case 'skill': this.updateAttack(dt, world); break;
      case 'dodge': if (this.tryJump(world)) { this.vx *= 0.8; this.setState('move'); break; } this.updateDodge(dt, world); break;
      case 'block': this.updateBlock(dt, world); break;
      case 'hurt': this.vx = approach(this.vx, 0, 500 * dt); if (this.stateT > 0.14 && this.tryJump(world)) { this.setState('move'); break; } if (this.stateT > 0.3) this.setState('move'); break;
      case 'gather': this.updateGather(dt, world); break;
      default: this.setState('move');
    }
    this.gravityScale = (this.state === 'attack' && this.attack?.def.hover && this.attack.phase < 2) ? 0.15 : (this.state === 'dodge' && this.cls.dodge.type === 'blink') ? 0 : 1;
    const wasAir = !this.onGround;
    const vyBefore = this.vy;
    moveBody(this, world.level, dt);
    if (this.onGround && wasAir && vyBefore > 200) { bus.emit('land', { x: this.cx, y: this.feetY, hard: vyBefore > 400 }); }
    this.checkHazards(dt, world);
  }

  setState(s) { this.state = s; this.stateT = 0; if (s !== 'attack' && s !== 'skill') this.attack = null; }

  updateResource(dt) {
    const rc = this.cls.resource;
    if (this.state === 'block' && this.cls.block?.drain) return;
    if (rc.regen > 0) this.res = Math.min(this.resMax, this.res + this.stats.resRegen * dt);
    else if (this.inCombatT <= 0 && !this.hasBuff('titan')) this.res = Math.max(0, this.res + rc.regen * dt);
  }

  heal(n) { if (n > 0 && !this.dead) this.hp = Math.min(this.maxHp, this.hp + n); }

  // --------------------------- Movimento ---------------------------------
  updateMove(dt, world) {
    const ax = this.rooted ? 0 : input.axisX();
    const spd = RUN * this.stats.spd * (this.hasBuff('veil') ? 1.3 : 1) * this.slowMult;
    const accel = this.onGround ? 1700 : 1100;
    this.vx = approach(this.vx, ax * spd, accel * dt);
    if (ax !== 0) this.facing = ax;
    this.tryJump(world);
    if (this.tryActions(world)) return;
  }

  // Tempo de "coyote", pulos restantes e altura variável: roda em todo quadro, em qualquer estado.
  updateJumpTimers(dt) {
    if (this.onGround) { this.coyote = 0.1; this.jumpsLeft = this.cls.jumps; }
    else if (this.coyote > 0) { this.coyote -= dt; if (this.coyote <= 0) this.jumpsLeft = Math.min(this.jumpsLeft, this.cls.jumps - 1); }
    if (this.jumpHeld && !input.isDown('jump') && this.vy < -140) { this.vy = -140; this.jumpHeld = false; }
    if (this.vy >= 0) this.jumpHeld = false;
  }

  // Tenta pular agora. A pressão fica no buffer por 0,12 s: apertar um pouco antes de tocar o chão também vale.
  tryJump(world) {
    if (this.rooted || !input.peek('jump', 0.12)) return false;
    if (input.isDown('down') && this.onGround && this.groundType === T_ONEWAY) {
      input.consume('jump'); this.dropTimer = 0.25; this.vy = 40; this.onGround = false; return true;
    }
    if (this.coyote > 0) {
      input.consume('jump');
      this.vy = -JUMP; this.coyote = 0; this.jumpsLeft = this.cls.jumps - 1; this.jumpHeld = true; this.onGround = false;
      bus.emit('jump', { x: this.cx, y: this.feetY });
      return true;
    }
    if (this.jumpsLeft > 0 && !this.onGround) {
      input.consume('jump');
      this.vy = -AIR_JUMP; this.jumpsLeft--; this.jumpHeld = true;
      bus.emit('jump', { x: this.cx, y: this.feetY, air: true });
      return true;
    }
    return false;
  }

  tryActions(world) {
    return this.tryDodge(world) || this.trySkill('special', world) || this.trySkill('skill1', world) || this.trySkill('skill2', world)
      || this.tryAttack('heavy', world) || this.tryAttack('attack', world) || this.tryBlock(world) || this.tryPotion(world) || this.tryThrow(world) || this.tryInteract(world);
  }

  // --------------------------- Ataques -----------------------------------
  tryAttack(key, world, chainFrom = null) {
    if (!input.pressed(key, chainFrom ? 0.32 : 0.12)) return false;
    const A = this.cls.attacks;
    let def;
    if (key === 'heavy') def = chainFrom?.heavyNext ? A[chainFrom.heavyNext] : A.heavy;
    else if (!this.onGround && A.air && !chainFrom) def = A.air;
    else if (input.isDown('up') && A.up && !chainFrom) def = A.up;
    else if (chainFrom?.next) def = A[chainFrom.next];
    else def = A.l1;
    if (!def) return false;
    const ax = input.axisX(); if (ax) this.facing = ax;
    this.beginAction(def, 'attack', world);
    return true;
  }

  // --------------------------- Mira (mouse / analógico direito) ----------
  isRanged(def) { return !!def.proj || def.type === 'projectile' || def.type === 'aoe' || def.type === 'rain'; }

  // Ângulo (rad) de (ox, oy) até a mira, compensando a queda de projéteis com gravidade; null sem mira ativa.
  aimAngle(world, ox, oy, g = 0, speed = 300) {
    const mode = input.aimMode();
    if (mode === 'stick') return Math.atan2(input.stick.y, input.stick.x);
    if (mode !== 'mouse') return null;
    const dx = world.camera.x + input.mouse.x - ox;
    let dy = world.camera.y + input.mouse.y - oy;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) return null;
    if (g) { const t = dist / speed; dy -= 0.5 * g * t * t; }
    return Math.atan2(dy, dx);
  }

  // Ponto mirado no mundo (para magias de área); null sem mira ativa.
  aimPoint(world) {
    const mode = input.aimMode();
    if (mode === 'stick') return { x: this.cx + input.stick.x * 90, y: this.cy + input.stick.y * 60 };
    if (mode === 'mouse') return { x: world.camera.x + input.mouse.x, y: world.camera.y + input.mouse.y };
    return null;
  }

  beginAction(def, state, world, skillKey = null) {
    this.attack = { def, id: newAttackId(), t: 0, phase: 0, hitSet: new Set(), fired: false, skillKey, hit: this.makeHit(def, skillKey) };
    if (this.isRanged(def)) {
      const ang = this.aimAngle(world, this.cx, this.feetY + (def.proj?.oy ?? -18));
      if (ang != null) {
        const dx = Math.cos(ang);
        if (Math.abs(dx) > 0.08) this.facing = Math.sign(dx);
        this.attack.aimed = true;
        // mirando bem para cima: usa a pose de disparo para o alto, se a classe tiver
        if (def.proj && Math.sin(ang) < -0.7 && this.cls.attacks.up?.anim) this.attack.anim = this.cls.attacks.up.anim;
      }
    }
    this.state = state; this.stateT = 0;
    if (def.hover && this.vy > 0) this.vy *= 0.2;
    if (this.onGround) this.vx *= 0.3;
  }

  makeHit(def, skillKey) {
    const s = this.stats, m = s.mods;
    const isHeavy = def === this.cls.attacks.heavy || def === this.cls.attacks.fin;
    let mult = def.mult;
    if (isHeavy) mult *= 1 + (m.heavyDmg || 0);
    if (skillKey && def.id === 'pierce') mult *= 1 + (m.pierceDmg || 0);
    let bonus = 1;
    if (this.hasBuff('titan')) bonus *= 1 + this.buffs.titan.dmg;
    if (def.magic) bonus *= 1 + (m.magDmg || 0);
    if (this.hasBuff('parry')) { bonus *= 1.6; delete this.buffs.parry; }
    if (this.hasBuff('roll') && (def.proj)) { bonus *= 1 + (m.rollBuff || 0); delete this.buffs.roll; }
    const status = { ...(def.status || {}), ...(def.proj?.status || {}) };
    if (s.effects.burnChance && Math.random() < s.effects.burnChance) status.burn = 3;
    if (skillKey && def.id === 'bash' && m.bashStun) status.stun = m.bashStun;
    const ambush = this.hasBuff('veil') ? this.buffs.veil.ambush : 0;
    return {
      source: this, team: 'player', power: def.magic ? s.mag : s.atk, mult, poise: def.poise || 10, knock: def.knock || [80, -40],
      crit: s.crit, critDmg: s.critDmg, forceCrit: !!def.forceCrit, guardBreak: !!def.guardBreak, status: Object.keys(status).length ? status : null,
      magic: !!def.magic, element: def.proj?.element || def.element, backstab: this.cls.backstab || 0, execute: m.execute || 0, ambush,
      burnBonus: m.burnDmg || 0, poisonBonus: m.poisonDmg || 0, freezeAt: m.freezeAt || 3, bonus, hitstop: def.hitstop ?? 0.035, shake: def.shake || 0,
      onHit: (t, res) => this.onDealt(t, res, def),
    };
  }

  onDealt(target, res, def) {
    if (!res || res.dodged || res.blocked) return;
    const rc = this.cls.resource;
    this.inCombatT = 4;
    if (rc.onHit) this.res = Math.min(this.resMax, this.res + rc.onHit * (def.poise >= 30 ? 1.6 : 1));
    const ls = (this.stats.mods.lifesteal || 0) + (this.hasBuff('titan') ? this.buffs.titan.lifesteal || 0 : 0);
    if (ls > 0) this.heal(res.dmg * ls);
    if (this.hasBuff('veil')) { delete this.buffs.veil; bus.emit('buffEnd', { id: 'veil' }); }
    if (res.killed && this.stats.mods.killEnergy) this.res = Math.min(this.resMax, this.res + this.stats.mods.killEnergy);
    this.pendingHitstop = Math.max(this.pendingHitstop || 0, (def.hitstop ?? 0.035) * (res.crit ? 1.5 : 1));
    if (def.shake || res.crit) this.pendingShake = Math.max(this.pendingShake || 0, (def.shake || 1) + (res.crit ? 1 : 0));
  }

  updateAttack(dt, world) {
    const a = this.attack;
    if (!a) return this.setState('move');
    const d = a.def;
    // Pulo cancela golpes a qualquer momento; habilidades, só depois de soltas (o custo já foi pago).
    if ((this.state === 'attack' || a.phase >= 1) && this.tryJump(world)) { this.setState('move'); return; }
    a.t += dt;
    // movimento durante ataque
    if (!(d.type === 'dash' && a.phase === 1)) this.vx = approach(this.vx, 0, (this.onGround ? 900 : 300) * dt);
    if (a.phase === 0 && a.t >= d.startup) { a.phase = 1; a.t -= d.startup; this.onActiveStart(world); }
    if (a.phase === 1) {
      if (d.plunge) { this.vy = d.plunge; if (this.onGround) { a.t = d.active; bus.emit('land', { x: this.cx, y: this.feetY, hard: true }); } }
      if (d.type === 'dash') { this.vx = this.facing * d.speed; if (d.iframes) this.invuln = Math.max(this.invuln, 0.05); }
      if (d.hb) this.meleeHits(d, a, world);
      if (a.t >= d.active) { a.phase = 2; a.t -= d.active; if (d.type === 'dash') this.vx *= 0.3; }
    }
    if (a.phase === 2) {
      // janelas de cancelamento: combo, esquiva
      if (this.state === 'attack' && (d.next || d.heavyNext)) {
        if (d.next && this.tryAttack('attack', world, d)) return;
        if (d.heavyNext && this.tryAttack('heavy', world, d)) return;
      }
      if (this.tryDodge(world)) return;
      if (a.t >= d.recovery) { this.setState('move'); return; }
      if (a.t >= d.recovery * 0.5 && (this.trySkill('skill1', world) || this.trySkill('skill2', world))) return;
    } else if (a.phase === 0 && this.stateT > 0.02 && !d.superArmor && this.tryDodge(world)) return;
  }

  hitboxRect(hb) {
    const fx = this.cx, fy = this.feetY;
    return { x: this.facing > 0 ? fx + hb.x : fx - hb.x - hb.w, y: fy + hb.y, w: hb.w, h: hb.h };
  }

  meleeHits(d, a, world) {
    const box = this.hitboxRect(d.hb);
    for (const t of world.targetsFor('player')) {
      if (a.hitSet.has(t) || t.dead) continue;
      if (box.x < t.x + t.w && box.x + box.w > t.x && box.y < t.y + t.h && box.y + box.h > t.y) {
        a.hitSet.add(t);
        t.receive({ ...a.hit, dir: this.facing, kind: 'melee' }, world);
      }
    }
    // recursos também podem ser golpeados (árvores/veios)
    world.hitNodes?.(box, a);
  }

  onActiveStart(world) {
    const a = this.attack, d = a.def;
    if (d.lunge && this.onGround) this.vx = this.facing * d.lunge;
    if (d.sfx) audio.play(d.sfx);
    if (d.shake) world.camera.shake(d.shake * 0.5);
    if (d.proj && d.type !== 'rain') this.spawnProjectiles(d.proj, a.hit, world, d);
    if (a.skillKey) this.executeSkill(d, a, world);
  }

  spawnProjectiles(pd, hit, world, def) {
    let count = pd.count || 1;
    if (def === this.cls.attacks.l3 && this.stats.mods.volley) count = 3;
    const spread = pd.spread || 0;
    const sp = pd.speed || 300;
    const ox = this.cx + this.facing * (pd.ox || 10), oy = this.feetY + (pd.oy || -16);
    const aim = this.attack?.aimed ? this.aimAngle(world, ox, oy, pd.gravity || 0, sp) : null;
    for (let i = 0; i < count; i++) {
      const off = count > 1 ? (i - (count - 1) / 2) * spread : 0;
      let vx, vy;
      if (aim != null) {
        const ang = aim + off * Math.PI / 180;
        vx = Math.cos(ang) * sp; vy = Math.sin(ang) * sp;
      } else {
        const ang = ((pd.angle || 0) + off) * Math.PI / 180;
        vx = Math.cos(ang) * sp * this.facing; vy = Math.sin(ang) * sp + (pd.vy || 0);
      }
      world.addProjectile(new Projectile({
        x: ox, y: oy,
        w: pd.w, h: pd.h, vx, vy,
        gravity: pd.gravity || 0, life: pd.life || 1, team: 'player', kind: pd.kind, pierce: pd.pierce || 0, explode: pd.explode || 0,
        hit: { ...hit, knock: pd.knock || hit.knock },
      }));
    }
  }

  // --------------------------- Habilidades -------------------------------
  skillCost(key) {
    const sk = this.cls.skills[key];
    let cost = sk.cost || 0;
    if (sk.id === 'shadowstep' && this.stats.mods.stepCd) cost = Math.max(0, cost - 10);
    return cost;
  }
  skillCd(key) {
    const sk = this.cls.skills[key];
    let cd = sk.cd;
    if (sk.id === 'shadowstep') cd -= this.stats.mods.stepCd || 0;
    return Math.max(0.5, cd);
  }
  skillReady(key) {
    const sk = this.cls.skills[key];
    if (!sk || !this.profile.skills[key]) return false;
    return this.cds[key] <= 0 && this.res >= this.skillCost(key);
  }

  trySkill(key, world) {
    const sk = this.cls.skills[key];
    if (!input.peek(key)) return false;
    if (!sk || !this.profile.skills[key]) { input.consume(key); bus.emit('toast', { text: 'Habilidade ainda bloqueada.', kind: 'warn' }); return false; }
    if (this.cds[key] > 0) { input.consume(key); bus.emit('deny', { reason: 'cooldown' }); return false; }
    const cost = this.skillCost(key);
    if (this.res < cost) { input.consume(key); bus.emit('deny', { reason: 'resource', key }); return false; }
    let target = null;
    if (sk.type === 'teleport') {
      target = world.nearestEnemy(this, sk.range);
      if (!target) { input.consume(key); bus.emit('toast', { text: 'Nenhum alvo próximo.', kind: 'warn' }); return false; }
    }
    input.consume(key);
    if (sk.costAll) this.res = 0; else this.res -= cost;
    this.cds[key] = this.skillCd(key);
    const ax = input.axisX(); if (ax && sk.type !== 'teleport') this.facing = ax;
    if (target) this.teleportBehind(target, world);
    this.beginAction(sk, 'skill', world, key);
    bus.emit('skill', { key, id: sk.id, x: this.cx, y: this.cy });
    return true;
  }

  teleportBehind(t, world) {
    const side = -t.facing;
    let nx = t.cx + side * (t.w / 2 + 10) - this.w / 2;
    const ny = t.feetY - this.h;
    if (world.level.isSolidPx(nx + this.w / 2, ny + this.h / 2)) nx = t.cx - side * (t.w / 2 + 10) - this.w / 2;
    world.particles.burst(this.cx, this.cy, 16, { speed: 60, color: '#6a2a7a', life: 0.4, size: 2 });
    this.x = nx; this.y = ny; this.vx = 0; this.vy = 0;
    this.facing = Math.sign(t.cx - this.cx) || 1;
    world.particles.burst(this.cx, this.cy, 16, { speed: 60, color: '#a04ac0', life: 0.4, size: 2 });
  }

  executeSkill(sk, a, world) {
    const m = this.stats.mods;
    switch (sk.type) {
      case 'shockwave': {
        const waves = 1 + (m.quakeWaves || 0);
        const range = sk.range * (m.quakeWaves ? 1.4 : 1);
        for (let w = 0; w < waves; w++) {
          for (const dir of sk.dirs) {
            const spawn = () => world.addProjectile(new Projectile({ x: this.cx + dir * 12, y: this.feetY - 8, w: 18, h: 14, vx: dir * sk.speed, life: range / sk.speed, team: 'player', kind: 'shockwave', ground: true, pierce: 99, trail: false, hit: { ...a.hit, status: { stun: 0.4 } } }));
            if (w === 0) spawn(); else world.schedule(0.22 * w, spawn);
          }
        }
        world.addArea(new HitArea({ x: this.cx - 26, y: this.feetY - 26, w: 52, h: 26, team: 'player', hit: a.hit, life: 0.05 }));
        break;
      }
      case 'aoe': {
        const r = sk.radius * (1 + (sk.id === 'fireburst' ? m.fireRadius || 0 : 0));
        let x = this.cx + this.facing * sk.at, y = this.cy;
        const p = a.aimed && this.aimPoint(world);
        if (p) { x = clamp(p.x, this.cx - sk.at * 1.7, this.cx + sk.at * 1.7); y = clamp(p.y, this.cy - 50, this.cy + 30); }
        world.explode(x, y, r, 'player', { ...a.hit, status: sk.status ? { ...sk.status } : a.hit.status }, sk.fx || 'fire');
        break;
      }
      case 'rain': {
        const count = sk.count + (sk.id === 'storm' ? m.stormExtra || 0 : 0) + (sk.id === 'rain' ? m.rainExtra || 0 : 0);
        let cx = this.cx + this.facing * sk.at;
        const p = a.aimed && this.aimPoint(world);
        if (p) cx = clamp(p.x, this.cx - sk.at * 2, this.cx + sk.at * 2);
        for (let i = 0; i < count; i++) {
          const x = cx + (Math.random() - 0.5) * sk.spread;
          world.schedule(i * sk.interval, () => {
            if (sk.proj.kind === 'lightning') world.lightning(x, 'player', { ...a.hit, status: sk.proj.status });
            else world.addProjectile(new Projectile({ x, y: world.camera.y - 8, w: 4, h: 10, vx: this.facing * 30, vy: 460, life: 1.4, team: 'player', kind: 'arrowRain', hit: a.hit, ghost: false }));
          });
        }
        break;
      }
      case 'trap': {
        const traps = world.entities.filter((e) => e instanceof Trap && !e.remove);
        if (traps.length >= sk.max) traps[0].remove = true;
        const tx = this.cx + this.facing * sk.at;
        const gy = world.level.groundBelow(tx, this.y) ?? this.feetY;
        const status = m.trapPoison ? { poison: 5 } : null;
        world.addEntity(new Trap(tx, gy, 'player', { ...a.hit, status }, sk.root, sk.life));
        break;
      }
      case 'buff': {
        const b = { ...sk.buff };
        if (b.id === 'titan') b.dur += m.titanDur || 0;
        if (b.id === 'veil') b.dur += m.veilDur || 0;
        this.buffs[b.id] = { ...b, t: b.dur };
        bus.emit('buff', { id: b.id, x: this.cx, y: this.cy });
        break;
      }
      case 'projectile': this.spawnProjectiles(sk.proj, a.hit, world, sk); break;
      default: break;
    }
  }

  // --------------------------- Defesa ------------------------------------
  tryDodge(world) {
    if (!input.pressed('dodge', 0.12)) return false;
    if (this.cds.dodge > 0 || this.rooted) return false;
    const d = this.cls.dodge;
    const ax = input.axisX();
    const dir = ax || this.facing;
    this.facing = dir;
    this.cds.dodge = d.cd * (1 + (this.stats.mods.dodgeCd || 0)) + d.dur;
    this.setState('dodge');
    this.dodgeDir = dir;
    this.invuln = Math.max(this.invuln, d.iframes);
    if (d.type === 'blink') {
      const from = { x: this.cx, y: this.cy };
      let moved = 0;
      while (moved < d.dist) {
        const nx = this.x + dir * 4;
        const lvl = world.level;
        if (lvl.isSolidPx(dir > 0 ? nx + this.w : nx, this.y + 2) || lvl.isSolidPx(dir > 0 ? nx + this.w : nx, this.y + this.h - 2)) break;
        this.x = nx; moved += 4;
      }
      this.vx = 0; this.vy = 0; this.hidden = d.dur;
      bus.emit('blink', { from, to: { x: this.cx, y: this.cy } });
    } else {
      this.vx = dir * d.speed;
      if (!this.onGround) this.vy = Math.min(this.vy, 40);
      bus.emit('dodge', { x: this.cx, y: this.feetY, dir });
    }
    if (this.stats.mods.rollBuff) this.buffs.roll = { t: 2 };
    return true;
  }

  updateDodge(dt, world) {
    const d = this.cls.dodge;
    if (d.type !== 'blink') {
      this.vx = this.dodgeDir * d.speed * (1 - (this.stateT / d.dur) * 0.4);
      if (d.afterimage && Math.floor(this.stateT * 60) % 3 === 0) this.afterimages.push({ x: this.cx, y: this.feetY, f: this.facing, t: 0.25 });
    }
    if (this.stateT >= d.dur) { this.vx *= 0.5; this.setState('move'); }
  }

  tryBlock(world) {
    const b = this.cls.block;
    if (!b || !input.isDown('block')) return false;
    if (b.drain && this.res < 5) return false;
    this.setState('block');
    return true;
  }

  updateBlock(dt, world) {
    const b = this.cls.block;
    this.vx = approach(this.vx, 0, 900 * dt);
    this.tryJump(world);
    if (b.drain) {
      this.res -= b.drain * dt;
      if (Math.floor(this.stateT * 20) % 2 === 0) world.particles.spawn({ x: this.cx + (Math.random() - 0.5) * 30, y: this.cy + (Math.random() - 0.5) * 34, vx: 0, vy: -20, life: 0.4, color: '#7ab0ff', add: true });
    }
    const ax = input.axisX(); if (ax) this.facing = ax;
    if (!input.isDown('block') || (b.drain && this.res <= 0)) { this.res = Math.max(0, this.res); this.setState('move'); return; }
    if (this.tryDodge(world) || this.tryAttack('attack', world) || this.tryAttack('heavy', world)) return;
  }

  tryPotion(world) {
    if (!input.pressed('potion')) return false;
    if (this.cds.potion > 0) return false;
    if (this.hp >= this.maxHp) { bus.emit('toast', { text: 'Vida cheia.', kind: 'warn' }); return false; }
    const order = [this.profile.quick, 'c_potion', 'c_big_potion', 'c_resin_balm'].filter(Boolean);
    const id = order.find((i) => ITEMS[i]?.use?.heal && countItem(this.profile, i) > 0);
    if (!id) { bus.emit('toast', { text: 'Sem poções.', kind: 'warn' }); return false; }
    removeById(this.profile, id, 1);
    const u = ITEMS[id].use;
    this.heal(this.maxHp * u.heal);
    if (u.regen) this.regenBuff = { t: u.regen };
    this.cds.potion = 1.0;
    bus.emit('heal', { x: this.cx, y: this.cy, item: id });
    return true;
  }

  // Ação "item" (F / 5; no gamepad: baixo + poção) arremessa o consumível de arremesso.
  tryThrow(world) {
    const padCombo = input.lastDevice === 'gamepad' && input.isDown('down') && input.peek('potion');
    if (!input.pressed('item') && !padCombo) return false;
    if (padCombo) input.consume('potion');
    if (this.cds.potion > 0) return false;
    const q = this.profile.quick;
    const id = q && ITEMS[q]?.use?.throw && countItem(this.profile, q) > 0 ? q : Object.keys(ITEMS).find((i) => ITEMS[i].use?.throw && countItem(this.profile, i) > 0);
    if (!id) { bus.emit('toast', { text: 'Nenhum item de arremesso.', kind: 'warn' }); return false; }
    return this.throwItem(id, world);
  }

  // Arremesso de consumível (Frasco de Piche): arco com gravidade, explode ao tocar chão/inimigo.
  throwItem(id, world) {
    removeById(this.profile, id, 1);
    const magic = this.stats.mag > this.stats.atk;
    const hit = this.makeHit({ mult: 1.8, poise: 35, status: { burn: 4 }, element: 'fire', magic, knock: [110, -90], shake: 2 });
    world.addProjectile(new Projectile({
      x: this.cx + this.facing * 8, y: this.cy - 8, vx: this.facing * 230 + this.vx * 0.3, vy: -210, gravity: 640,
      w: 6, h: 6, life: 1.6, team: 'player', hit, kind: 'fire', explode: 30,
    }));
    this.cds.potion = 0.6;
    bus.emit('skill', { id: 'throw', x: this.cx, y: this.cy, sfx: 'swing' });
    return true;
  }

  tryInteract(world) {
    if (!input.pressed('interact') && !(input.peek('up') && world.nearInteract?.upInteract)) return false;
    input.consume('up');
    const target = world.nearInteract;
    if (!target) return false;
    world.interact(target, this);
    return true;
  }

  startGather(node) { this.setState('gather'); this.gatherNode = node; this.vx = 0; }
  updateGather(dt, world) {
    this.vx = 0;
    if (Math.floor(this.stateT * 6) !== Math.floor((this.stateT - dt) * 6)) { audio.play('gather'); world.particles.burst(this.gatherNode.cx, this.gatherNode.cy, 3, { speed: 60, color: this.gatherNode.color, life: 0.3, g: 300 }); }
    if (input.axisX() !== 0 || input.pressed('dodge', 0.05, false) || this.tryJump(world)) { this.setState('move'); return; }
    if (this.stateT >= 0.7) { world.harvest(this.gatherNode); this.setState('move'); }
  }

  // --------------------------- Receber dano ------------------------------
  receive(hit, world) {
    if (this.state === 'dead' || this.dead) return null;
    if (this.invuln > 0 || this.hidden > 0) return { dodged: true };
    const b = this.cls.block;
    if (this.state === 'block' && b && !hit.unblockable) {
      const frontal = hit.dir === -this.facing;
      if (b.type === 'shield' && frontal) {
        if (this.stateT <= b.parry && hit.kind !== 'aoe') {
          const src = hit.source;
          if (src && src.onParried) src.onParried(this, world);
          this.res = Math.min(this.resMax, this.res + 15 + (this.stats.mods.parryFury || 0));
          if (this.stats.mods.parryFury) this.buffs.parry = { t: 3 };
          if (hit.projectile && hit.projectile.reflectable) hit.projectile.reflect('player', this.makeHit(this.cls.attacks.l1));
          this.invuln = 0.25;
          bus.emit('parry', { x: this.cx + this.facing * 8, y: this.cy - 4 });
          return { parried: true, reflected: !!hit.projectile };
        }
        this.res = Math.min(this.resMax, this.res + 4);
        this.vx = hit.dir * 90;
        bus.emit('block', { x: this.cx + this.facing * 8, y: this.cy - 4 });
        return this.applyDamage({ ...hit, mult: hit.mult * (1 - b.reduction), poise: 0, status: null }, world, true);
      }
      if (b.type === 'barrier') {
        if (hit.projectile && hit.projectile.reflectable && this.stats.mods.reflect) {
          hit.projectile.reflect('player', this.makeHit(this.cls.attacks.l1));
          bus.emit('block', { x: this.cx, y: this.cy, barrier: true });
          return { reflected: true };
        }
        const res = this.applyDamage({ ...hit, mult: hit.mult * (1 - b.reduction), poise: 0, status: null }, world, true);
        if (res) this.res = Math.max(0, this.res - res.dmg * b.hitCost);
        bus.emit('block', { x: this.cx, y: this.cy, barrier: true });
        return res;
      }
    }
    return this.applyDamage(hit, world, false);
  }

  applyDamage(hit, world, blocked) {
    let mult = hit.mult;
    if (this.hasBuff('titan')) mult *= 1 - this.buffs.titan.dr;
    const res = super.receive({ ...hit, mult }, world);
    if (!res) return res;
    res.blocked = blocked;
    this.inCombatT = 4;
    const rc = this.cls.resource;
    if (rc.onHurt) this.res = Math.min(this.resMax, this.res + rc.onHurt);
    if (!blocked) this.invuln = Math.max(this.invuln, 0.55);
    const thorns = this.stats.effects.thorns;
    if (thorns && hit.kind === 'melee' && hit.source && hit.source.receive && !hit.source.dead) {
      hit.source.hp = Math.max(1, hit.source.hp - Math.round(res.dmg * thorns));
    }
    bus.emit('playerHurt', { dmg: res.dmg, blocked });
    return res;
  }

  onStagger(hit) {
    if (this.state === 'dead') return;
    this.setState('hurt');
    this.vx = hit.dir * (hit.knock ? hit.knock[0] : 120) * 0.8;
    this.vy = hit.knock ? Math.min(-60, hit.knock[1] * 0.7) : -80;
  }

  die(hit, world) {
    if (this.stats.mods.lastStand && !this.lastStandUsed) {
      this.lastStandUsed = true; this.hp = 1; this.invuln = 1.5;
      bus.emit('toast', { text: 'Vontade Inquebrável!', kind: 'good' });
      return;
    }
    this.dead = true;
    this.setState('dead');
    this.vx = (hit?.dir || 0) * 80;
    bus.emit('playerDeath', {});
  }

  checkHazards(dt, world) {
    const lvl = world.level;
    const hz = lvl.hazardUnder(this);
    const fell = this.y > lvl.ph + 40;
    if (hz || fell) {
      if (hz === 3 && !fell) { // espinhos: dano e pulo
        if (this.invuln <= 0) { this.applyDamage({ power: this.maxHp * 0.08, mult: 1, poise: 0, dir: -this.facing, kind: 'hazard' }, world, false); this.vy = -260; }
        return;
      }
      if (this.dead) return;
      const dmg = Math.round(this.maxHp * (hz === 5 ? 0.25 : 0.12));
      this.hp = Math.max(0, this.hp - dmg);
      bus.emit('hazard', { x: this.cx, y: this.cy, kind: hz === 5 ? 'lava' : 'water', dmg });
      if (this.hp <= 0) { this.die({ dir: 0 }, world); if (this.dead) return; }
      this.x = this.lastSafe.x; this.y = this.lastSafe.y; this.vx = 0; this.vy = 0;
      this.invuln = 1.0; this.setState('move');
      return;
    }
    if (this.onGround && (this.groundType === T_SOLID || this.groundType === T_ONEWAY)) {
      this.safeT += dt;
      if (this.safeT > 0.2) {
        // só registra se houver chão (sólido ou plataforma) sob as duas bordas
        const firm = (x) => { const t = lvl.tile(Math.floor(x / 16), Math.floor((this.feetY + 1) / 16)); return t === T_SOLID || t === T_ONEWAY; };
        const l = firm(this.x + 1), r = firm(this.x + this.w - 1);
        if (l && r) { this.lastSafe.x = this.x; this.lastSafe.y = this.y; }
        this.safeT = 0;
      }
    }
  }

  // --------------------------- Desenho -----------------------------------
  animState() {
    const a = this.attack;
    switch (this.state) {
      case 'dead': return ['death', { progress: Math.min(1, this.stateT / 0.8) }];
      case 'hurt': return ['hurt', { progress: Math.min(1, this.stateT / 0.3) }];
      case 'dodge': return ['dodge', { progress: this.stateT / this.cls.dodge.dur }];
      case 'block': return ['block', {}];
      case 'gather': return ['cast', { progress: (this.stateT * 2) % 1 }];
      case 'attack': case 'skill': {
        const d = a.def;
        const dur = a.phase === 0 ? d.startup : a.phase === 1 ? d.active : d.recovery;
        return [a.anim || d.anim, { phase: a.phase, progress: a.t / Math.max(0.001, dur) }];
      }
      default:
        if (!this.onGround) return [this.vy < 0 ? 'jump' : 'fall', { time: this.stateT }];
        if (Math.abs(this.vx) > 12) return ['run', { time: this.stateT * (Math.abs(this.vx) / RUN) }];
        return ['idle', { time: this.stateT }];
    }
  }

  draw(ctx, cx, cy, time) {
    if (this.hidden > 0) return;
    const sp = this.sprite;
    for (const ai of this.afterimages) {
      const anim = sp.anims.dodge;
      drawSprite(ctx, sp, 'dodge', anim.frames.length - 1, ai.x - cx, ai.y - cy, ai.f, { flash: true, flashColor: '#8a3aa0', alpha: ai.t * 2.4 });
    }
    const [name, opt] = this.animState();
    const anim = sp.anims[name] || sp.anims.idle;
    const idx = frameIndex(anim, opt);
    let alpha = 1;
    if (this.hasBuff('veil')) alpha = 0.35 + Math.sin(time * 10) * 0.05;
    if (this.invuln > 0 && this.state !== 'dodge' && Math.floor(time * 20) % 2 === 0 && this.state !== 'skill') alpha *= 0.5;
    const tint = this.statusTint();
    if (this.hasBuff('titan')) drawSprite(ctx, sp, name, idx, this.cx - cx, this.feetY - cy + 1, this.facing, { flash: true, flashColor: '#ff4020', alpha: 0.5 + Math.sin(time * 14) * 0.2 });
    drawSprite(ctx, sp, name, idx, this.cx - cx, this.feetY - cy, this.facing, { alpha, flash: !!tint, flashColor: tint });
    this.drawTrail(ctx, cx, cy);
    if (this.state === 'block' && this.cls.block?.type === 'barrier') {
      ctx.strokeStyle = 'rgba(120,170,255,0.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(Math.round(this.cx - cx), Math.round(this.cy - cy), 20 + Math.sin(time * 12), 0, Math.PI * 2); ctx.stroke();
    }
  }

  drawTrail(ctx, cx, cy) {
    const a = this.attack;
    if (!a || a.phase !== 1 || !a.def.hb) return;
    const tr = TRAILS[a.def.anim];
    if (!tr) return;
    const p = Math.min(1, a.t / Math.max(0.01, a.def.active));
    const r = Math.max(a.def.hb.w, a.def.hb.h) * 0.62;
    const ox = Math.round(this.cx - cx), oy = Math.round(this.y + 10 - cy);
    const conv = (deg) => { const rad = deg * Math.PI / 180; return this.facing > 0 ? rad : Math.PI - rad; };
    const a0 = tr[0], a1 = tr[0] + (tr[1] - tr[0]) * (0.35 + p * 0.65);
    const col = this.hasBuff('titan') ? '255,120,80' : this.profile.classId === 'assassin' ? '220,140,255' : '235,240,255';
    for (let k = 0; k < 3; k++) {
      ctx.strokeStyle = `rgba(${col},${0.75 - k * 0.22})`;
      ctx.lineWidth = 3 - k;
      ctx.beginPath();
      const s0 = conv(a0), s1 = conv(a1);
      const ccw = this.facing > 0 ? a1 < a0 : a1 > a0;
      ctx.arc(ox, oy, r - k * 2, s0, s1, ccw);
      ctx.stroke();
    }
  }
}
