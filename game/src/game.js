// Orquestração: modos de jogo, carregamento de áreas, diálogos, chefes, saque, missões e save.
import { VIEW_W, VIEW_H, SETTINGS_KEY } from './config.js';
import { World } from './world/world.js';
import { AREAS, resolveSpawn, validCheckpoint } from './world/areas/index.js';
import { REGIONS } from './data/regions.js';
import { NPCS, SCENES } from './data/npcs.js';
import { QUESTS } from './data/quests.js';
import { ITEMS, MATERIALS } from './data/items.js';
import { CLASSES } from './data/classes.js';
import { Player } from './entities/player.js';
import { Lighting } from './gfx/lighting.js';
import { makeBackground, drawBackground } from './gfx/backgrounds.js';
import { input } from './core/input.js';
import { audio } from './core/audio.js';
import { music } from './core/music.js';
import { bus } from './core/events.js';
import { storage } from './core/storage.js';
import { newProfile, setFlag as pSetFlag } from './systems/profile.js';
import { addItem, addMaterial, addGold } from './systems/inventory.js';
import { addXp } from './systems/progression.js';
import { questStage, startQuest, talkTo, deliver, notifyFlag, notifyKill, resyncQuests } from './systems/quests.js';
import { saveGame, loadGame } from './systems/save.js';
import { randInt } from './core/math.js';
import { attachFx } from './fx.js';
import { UI } from './ui/ui.js';

export const DEFAULT_SETTINGS = { master: 0.8, music: 0.55, sfx: 0.8, scale: 0, fullscreen: false, shake: true, particles: 1, lighting: true, bindings: null, showFps: false, perf: false, perfAsked: false };

export function loadSettings() {
  const s = { ...DEFAULT_SETTINGS };
  try {
    const raw = JSON.parse(storage.get(SETTINGS_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      for (const k of ['master', 'music', 'sfx']) if (typeof raw[k] === 'number') s[k] = Math.min(1, Math.max(0, raw[k]));
      if ([0, 1, 2, 3, 4, 5, 6].includes(raw.scale)) s.scale = raw.scale;
      for (const k of ['shake', 'lighting', 'showFps', 'perf', 'perfAsked']) if (typeof raw[k] === 'boolean') s[k] = raw[k];
      if ([0.35, 0.6, 1].includes(raw.particles)) s.particles = raw.particles;
      if (raw.bindings && typeof raw.bindings === 'object') s.bindings = raw.bindings;
    }
  } catch { /* configurações corrompidas: usa padrão */ }
  return s;
}

export class Game {
  constructor(canvas, uiRoot) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.ctx.imageSmoothingEnabled = false;
    this.settings = loadSettings();
    input.loadBindings(this.settings.bindings);
    audio.setVolumes(this.settings);
    this.lighting = new Lighting();
    this.lighting.enabled = this.settings.lighting;
    this.profile = null; this.player = null; this.world = null;
    this.mode = 'title';
    this.areaStates = {};
    this.fade = 0; this.fadeTarget = 0; this.fadeCb = null; this.fadeSpeed = 3;
    this.hurtT = 0; this.deathT = 0; this.time = 0;
    this.seenIntro = {};
    this.ui = new UI(this, uiRoot);
    attachFx(this);
    this.wire();
  }

  // ------------------------------------------------------------------ eventos globais
  wire() {
    bus.on('enemyKilled', (d) => this.onEnemyKilled(d));
    bus.on('bossDefeated', (d) => this.onBossDefeated(d));
    bus.on('bossLine', (d) => { const l = SCENES[d.scene]; if (l) this.ui.bark(l[0][0], l[0][1]); });
    bus.on('playerDeath', () => { if (this.profile) this.profile.stats.deaths++; this.deathT = 0; });
  }

  saveSettings() {
    this.settings.bindings = input.bindings;
    storage.set(SETTINGS_KEY, JSON.stringify(this.settings));
    audio.setVolumes(this.settings);
    this.lighting.enabled = this.settings.lighting;
    if (this.world) { this.world.camera.shakeEnabled = this.settings.shake; this.world.particles.density = this.settings.particles * (this.settings.perf ? 0.5 : 1); }
  }

  keyHint(action) {
    const l = input.label(action);
    return /^[A-Z0-9]$/.test(l) ? l : (input.lastDevice === 'gamepad' ? 'A' : l.slice(0, 1).toUpperCase());
  }

  areaState(id) {
    if (!this.areaStates[id]) this.areaStates[id] = { depleted: new Set() };
    return this.areaStates[id];
  }

  // ------------------------------------------------------------------ início
  loadOpts() { return { validCheckpoint }; }
  hasSave() { return !!loadGame(this.loadOpts()).profile; }

  newGame(classId) {
    this.profile = newProfile(classId);
    this.areaStates = {};
    this.seenIntro = {};
    this.player = new Player(this.profile);
    this.ui.closeAll();
    this.ui.showIntro(() => {
      this.enterArea(this.profile.checkpoint.area, this.profile.checkpoint.spawn, 1);
      this.saveNow();
      this.ui.toast('Fale com Odo, perto do trem.', 'info');
    });
  }

  continueGame() {
    const r = loadGame(this.loadOpts());
    if (!r.profile) { this.ui.toast('Nenhum save válido encontrado.', 'warn'); return false; }
    this.startFromProfile(r.profile);
    if (r.fromBackup) this.ui.toast('Save principal danificado: backup carregado.', 'warn');
    if (r.warnings?.length) console.warn(r.warnings);
    return true;
  }

  startFromProfile(profile) {
    this.profile = profile;
    this.areaStates = {};
    this.player = new Player(profile);
    this.ui.closeAll();
    const cp = profile.checkpoint;
    this.enterArea(cp.area, cp.spawn, 1);
    this.unlockStations(true);
    const fixed = resyncQuests(profile);
    if (fixed.length) this.handleQuestEvents(fixed);
  }

  // Estações liberadas pela história (também corrige saves antigos).
  unlockStations(quiet = false) {
    const p = this.profile;
    const want = [];
    if (p.flags.train_restored) want.push('forest');
    if (p.flags.tracks_drakmor || p.quests.main_2?.done) want.push('drakmor');
    if (p.flags.tracks_forge || p.quests.main_3?.done) want.push('forge');
    for (const id of want) {
      if (p.stations[id] || !REGIONS[id]?.built) continue;
      p.stations[id] = true;
      if (!quiet) { this.ui.toast(`O trem agora vai até ${REGIONS[id].station.name} (${REGIONS[id].name}).`, 'good', { title: 'Estação liberada' }); audio.play('train'); }
    }
  }

  // ------------------------------------------------------------------ áreas
  enterArea(areaId, spawnName, dir = 0) {
    if (!AREAS[areaId]) { areaId = 'vhalor_porto'; spawnName = 'start'; }
    const sp = resolveSpawn(areaId, spawnName) || Object.values(AREAS[areaId].spawns)[0];
    const prevRegion = this.world?.area.region;
    this.world = new World(this, areaId);
    this.profile.flags['visit_' + areaId] = true;
    this.player.setState('move'); this.player.attack = null; this.player.dead = false;
    this.world.placePlayer(sp[0], sp[1], dir);
    this.profile.area = areaId;
    const area = this.world.area;
    const track = area.music === undefined ? this.world.theme.music : area.music;
    if (track) music.play(track); else music.stop(1.2);
    this.mode = 'play';
    this.ui.hideBossBar();
    if (prevRegion !== area.region) this.ui.banner(REGIONS[area.region].name, area.name);
    else this.ui.banner(null, area.name);
    this.refreshNpcMarkers();
    input.clearAll();
  }

  travelTo(areaId, spawn, dir) {
    if (this.mode !== 'play' || this.world.transitioning) return;
    this.world.transitioning = true;
    this.player.setState('locked');
    this.fadeOut(() => {
      this.profile.hp = this.player.hp;
      this.enterArea(areaId, spawn, dir || this.player.facing);
      this.saveNow(true);
      this.fadeIn();
    });
  }

  fadeOut(cb, speed = 3.5) { this.fadeTarget = 1; this.fadeCb = cb; this.fadeSpeed = speed; this.mode = this.mode === 'play' ? 'transition' : this.mode; }
  fadeIn(speed = 3) { this.fadeTarget = 0; this.fadeSpeed = speed; }

  // ------------------------------------------------------------------ interações
  queryCtx() {
    const p = this.profile;
    return { stage: (id) => questStage(p, id), progress: (id) => p.quests[id]?.progress || 0, flag: (f) => !!p.flags[f], mat: (m) => p.materials[m] || 0, level: p.level };
  }

  talkToNpc(id, npc) {
    const def = NPCS[id];
    if (!def) return;
    const r = def.talk(this.queryCtx());
    this.dialogue(r.lines, () => this.applyActions(r.actions || [], id), def.name);
  }

  applyActions(actions, npcId) {
    for (const a of actions) {
      if (a.quest === 'start') {
        const ev = startQuest(this.profile, a.id);
        if (ev) { this.ui.toast('Nova missão: ' + QUESTS[a.id].name, 'quest'); audio.play('confirm'); if (ev.completed) this.handleQuestEvents([ev]); }
      } else if (a.quest === 'talk') {
        const ev = talkTo(this.profile, a.id, npcId);
        if (ev) this.handleQuestEvents([ev]);
      } else if (a.quest === 'deliver') {
        const ev = deliver(this.profile, a.id);
        if (ev) this.handleQuestEvents([ev]); else this.ui.toast('Materiais insuficientes.', 'warn');
      } else if (a.flag) this.setFlag(a.flag);
      else if (a.open === 'shop') this.ui.openShop(a.id);
      else if (a.open === 'forge') this.ui.openForge(a.id);
      else if (a.open === 'travel') this.ui.openTravel();
    }
    this.refreshNpcMarkers();
    this.saveNow(true);
  }

  handleQuestEvents(list) {
    for (const e of list || []) {
      if (!e) continue;
      const q = QUESTS[e.quest];
      if (e.completed) {
        audio.play('levelup');
        const r = e.rewards || {};
        const parts = [];
        if (r.xp) parts.push(`+${r.xp} XP`);
        if (r.gold) parts.push(`+${r.gold} ouro`);
        for (const [m, n] of Object.entries(r.mats || {})) parts.push(`+${n} ${MATERIALS[m].name}`);
        for (const [id, n] of r.items || []) parts.push(`${ITEMS[id].name}${n > 1 ? ' ×' + n : ''}`);
        this.ui.toast(`${q.name}${parts.length ? ' — ' + parts.join(', ') : ''}`, 'quest', { title: 'Missão concluída' });
        if (e.levels) this.onLevelUp(e.levels);
      } else {
        const st = q.stages[e.stage];
        if (st) this.ui.toast('Objetivo: ' + st.text, 'quest');
      }
    }
    this.player?.refreshStats();
    this.refreshNpcMarkers();
  }

  refreshNpcMarkers() {
    if (!this.world) return;
    const p = this.profile;
    for (const i of this.world.interactables) {
      if (!i.npcId) continue;
      const id = i.npcId;
      let news = false;
      for (const [qid, q] of Object.entries(QUESTS)) {
        const st = p.quests[qid];
        if (!st) { if (q.giver === id && p.level >= (q.giverLevel || 1) && (!q.giverAfter || p.quests[q.giverAfter]?.done)) news = true; continue; }
        if (st.done) continue;
        const o = q.stages[st.stage]?.obj;
        if (o && (o.type === 'talk' || o.type === 'deliver') && o.npc === id) {
          if (o.type === 'deliver' && (p.materials[o.mat] || 0) < o.qty) continue;
          news = true;
        }
      }
      i.hasNews = news;
    }
  }

  setFlag(f) {
    if (!pSetFlag(this.profile, f)) return false;
    this.handleQuestEvents(notifyFlag(this.profile, f));
    if (f === 'train_restored' || f === 'tracks_drakmor' || f === 'tracks_forge') this.unlockStations();
    return true;
  }

  showSign(text) { this.dialogue([['Placa', text]]); }

  restAt(lantern) {
    const p = this.profile, w = this.world;
    const first = this.setFlag(`cp_${w.areaId}_${lantern.tx}`);
    p.checkpoint = { area: w.areaId, spawn: lantern.spawnName };
    this.player.hp = this.player.maxHp;
    this.player.res = this.player.cls.resource.start >= this.player.cls.resource.max ? this.player.resMax : this.player.res;
    this.player.lastStandUsed = false;
    for (const k in this.player.status) delete this.player.status[k];
    w.respawnEnemies();
    w.depleted.clear();
    audio.play('checkpoint');
    w.particles.burst(lantern.cx, lantern.y + 6, 24, { speed: 70, color: '#ffd070', life: 0.8, size: 2, add: true });
    this.saveNow();
    this.ui.toast(first ? 'Lanterna acesa. Vida restaurada e progresso salvo.' : 'Você descansou. Os inimigos retornaram.', 'good');
  }

  openChest(chest) {
    if (!this.setFlag(chest.flag)) return;
    const c = chest.contents;
    audio.play('chest');
    this.world.dropLoot(chest.cx, chest.y, c.gold || 0, c.mats);
    for (const [id, n] of c.items || []) this.giveItem(id, n);
    this.saveNow(true);
  }

  giveItem(id, n = 1) {
    const r = addItem(this.profile, id, n);
    if (r.ok) this.ui.itemToast(id, n);
    else this.ui.toast(`${ITEMS[id].name}: ${r.reason || 'sem espaço'}`, 'warn');
    return r.ok;
  }

  pickKeyItem(o) {
    if (this.profile.flags[o.flag]) return;
    this.giveItem(o.item, 1);
    audio.play('pickup');
    const it = this.world.interactables.find((i) => i.o === o);
    if (it) it.remove = true;
    const after = () => { this.setFlag(o.flag); this.saveNow(true); };
    if (o.scene && SCENES[o.scene]) this.dialogue(SCENES[o.scene], after); else after();
  }

  useStation() {
    if (!this.profile.flags.train_restored) { this.dialogue(SCENES.train_locked); return; }
    this.ui.openTravel();
  }

  travelByTrain(regionId) {
    const r = REGIONS[regionId];
    if (!r?.built || !this.profile.stations[regionId]) return;
    this.ui.closeAll();
    audio.play('train');
    this.mode = 'play';
    this.travelTo(r.station.area, r.station.spawn, 1);
  }

  collectPickup(pk) {
    const p = this.profile;
    if (pk.kind === 'gold') { addGold(p, pk.value); audio.play('coin'); this.ui.loot('Ouro', pk.value, '#ffd040', 'gold'); }
    else if (pk.kind === 'mat') {
      const got = addMaterial(p, pk.id, pk.value);
      if (got > 0) { audio.play('pickup'); this.ui.loot(MATERIALS[pk.id].name, got, MATERIALS[pk.id].color, pk.id); }
      else this.ui.toast(`Limite de ${MATERIALS[pk.id].name} atingido.`, 'warn');
      this.refreshNpcMarkers();
    }
  }

  // ------------------------------------------------------------------ combate / progresso
  onEnemyKilled(d) {
    if (!this.profile || !this.world) return;
    const p = this.profile, def = d.enemy.d;
    p.stats.kills++;
    const lv = addXp(p, def.xp || 0);
    this.world.addText(d.x, d.y - 26, `+${def.xp} XP`, '#9ad0ff');
    const gold = def.gold ? randInt(def.gold[0], def.gold[1]) : 0;
    const mats = {};
    for (const dr of def.drops || []) if (Math.random() < dr.chance) mats[dr.mat] = (mats[dr.mat] || 0) + randInt(dr.qty[0], dr.qty[1]);
    this.world.dropLoot(d.x, d.y, gold, mats);
    this.handleQuestEvents(notifyKill(p, d.id));
    if (d.key) this.setFlag(d.key);
    if (lv) this.onLevelUp(lv);
  }

  onLevelUp(n) {
    const pl = this.player;
    pl.refreshStats();
    pl.hp = pl.maxHp;
    audio.play('levelup');
    this.ui.toast(`+${n} ponto${n > 1 ? 's' : ''} de talento (Tab → Talentos)`, 'level', { title: `Nível ${this.profile.level}!` });
    if (this.world) this.world.particles.burst(pl.cx, pl.cy, 30, { angle: -Math.PI / 2, spread: 1.4, speed: 90, color: '#ffe080', life: 0.9, size: 2, add: true });
  }

  startBoss(boss) {
    if (this.mode !== 'play') return;
    const def = boss.bossDef;
    this.world.camera.focus = { x: (boss.cx + this.player.cx) / 2, y: boss.cy };
    this.player.vx = 0;
    const go = () => {
      this.world.camera.focus = null;
      boss.activate();
      music.play(def.music || 'boss');
      this.ui.showBossBar(boss);
      audio.play('roar');
      this.world.camera.shake(5);
    };
    const lines = SCENES[def.intro];
    if (lines && !this.seenIntro[def.id]) { this.seenIntro[def.id] = true; this.dialogue(lines, go); }
    else go();
  }

  onBossDefeated(d) {
    const p = this.profile, boss = d.boss, def = boss.bossDef;
    music.stop(0.6);
    audio.play('roar');
    this.world.camera.shake(8);
    this.world.hitstop = 0.25;
    pSetFlag(p, 'boss_' + def.id);
    const lv = addXp(p, def.xp || 0);
    addGold(p, def.gold || 0);
    const r = def.rewards || {};
    for (const [m, n] of Object.entries(r.mats || {})) addMaterial(p, m, n);
    const gained = [];
    for (const [id, n] of r.items || []) { const ok = addItem(p, id, n); if (ok.ok) gained.push(`${ITEMS[id].name}${n > 1 ? ' ×' + n : ''}`); }
    let skillMsg = null;
    if (r.unlockSkill && !p.skills[r.unlockSkill]) { p.skills[r.unlockSkill] = true; skillMsg = CLASSES[p.classId].skills[r.unlockSkill].name; }
    this.player.hp = this.player.maxHp;
    this.world.schedule(2.6, () => {
      this.ui.hideBossBar();
      music.play('victory');
      this.ui.victory(def, { xp: def.xp, gold: def.gold, mats: r.mats, items: gained, skill: skillMsg });
      const after = () => {
        this.handleQuestEvents(notifyFlag(p, 'boss_' + def.id));
        if (lv) this.onLevelUp(lv);
        this.player.refreshStats();
        this.saveNow();
        const area = this.world.area;
        const track = this.world.theme.music;
        if (area.music !== null) music.play(track); else music.play(track);
      };
      const lines = SCENES[def.deathScene];
      this.ui.onVictoryClosed = () => (lines ? this.dialogue(lines, after) : after());
    });
  }

  respawn() {
    const p = this.profile;
    p.hp = null;
    this.player = new Player(p);
    this.ui.closeAll();
    const cp = p.checkpoint;
    this.fade = 1;
    this.enterArea(cp.area, cp.spawn, 1);
    this.fadeIn(2);
    this.saveNow(true);
  }

  // ------------------------------------------------------------------ diálogo e save
  dialogue(lines, onDone, speaker) {
    if (!lines || !lines.length) { onDone?.(); return; }
    const prev = this.mode;
    this.mode = 'dialogue';
    input.clearAll();
    this.ui.dialogue(lines, () => {
      if (this.mode === 'dialogue') this.mode = prev === 'dialogue' ? 'play' : prev;
      input.clearAll();
      onDone?.();
    });
  }

  saveNow(quiet = false) {
    if (!this.profile) return false;
    if (this.player) this.profile.hp = this.player.dead ? null : Math.round(this.player.hp);
    const r = saveGame(this.profile);
    if (!quiet || !r.persistent) this.ui.saveIndicator(r);
    return r.ok;
  }

  flashHurt() { this.hurtT = 0.35; }

  // ------------------------------------------------------------------ laço
  update(dt) {
    this.time += dt;
    input.update(dt);
    this.ui.update(dt);
    if (this.fade !== this.fadeTarget) {
      const d = this.fadeSpeed * dt;
      this.fade = this.fade < this.fadeTarget ? Math.min(this.fadeTarget, this.fade + d) : Math.max(this.fadeTarget, this.fade - d);
      if (this.fade === 1 && this.fadeCb) { const cb = this.fadeCb; this.fadeCb = null; cb(); }
    }
    if (this.hurtT > 0) this.hurtT -= dt;
    if (this.mode === 'transition' && this.fade === 0 && this.fadeTarget === 0) this.mode = 'play';
    if (this.mode === 'play' && this.world) {
      if (!this.player.dead) {
        if (input.pressed('pause')) { this.ui.openPause(); return; }
        if (input.pressed('inventory')) { this.ui.openMenu('equip'); return; }
        if (input.pressed('journal')) { this.ui.openMenu('map'); return; }
      }
      this.world.update(dt);
      this.profile.stats.playTime += dt;
      if (this.player.dead) {
        this.deathT += dt;
        if (this.deathT > 1.6 && !this.ui.isOpen('death')) { this.mode = 'dead'; this.ui.showDeath(); music.stop(1); }
      }
    } else if (this.mode === 'transition' && this.world) {
      this.world.particles.update(dt);
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    if (this.world && this.mode !== 'title') {
      this.world.render(ctx);
    } else {
      this.renderTitleBg(ctx);
    }
    if (this.hurtT > 0) {
      const a = Math.min(0.45, this.hurtT);
      const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.35, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.6);
      g.addColorStop(0, 'rgba(120,0,0,0)'); g.addColorStop(1, `rgba(160,10,10,${a})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    if (this.player && this.player.hp < this.player.maxHp * 0.25 && !this.player.dead && this.mode === 'play') {
      const a = 0.18 + Math.sin(this.time * 6) * 0.08;
      ctx.fillStyle = `rgba(120,0,0,${a})`;
      ctx.fillRect(0, 0, VIEW_W, 3); ctx.fillRect(0, VIEW_H - 3, VIEW_W, 3); ctx.fillRect(0, 0, 3, VIEW_H); ctx.fillRect(VIEW_W - 3, 0, 3, VIEW_H);
    }
    if (this.fade > 0) { ctx.fillStyle = `rgba(0,0,0,${this.fade})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  }

  renderTitleBg(ctx) {
    const t = this.time;
    if (!this.titleBg) this.titleBg = makeBackground('vhalor', REGIONS.vhalor.theme, false);
    drawBackground(ctx, this.titleBg, t * 14, 0, VIEW_H, t);
    // escurece para dar contraste ao menu
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, 'rgba(4,3,8,0.55)'); g.addColorStop(0.5, 'rgba(4,3,8,0.25)'); g.addColorStop(1, 'rgba(10,4,4,0.7)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    for (let i = 0; i < 40; i++) {
      const x = (i * 97 + t * (10 + (i % 5) * 6)) % VIEW_W;
      const y = VIEW_H - ((t * (14 + (i % 7) * 5) + i * 37) % (VIEW_H + 20));
      ctx.fillStyle = i % 3 ? '#ff7a2a' : '#ffd060';
      ctx.globalAlpha = 0.3 + (i % 4) * 0.15;
      ctx.fillRect(Math.round(x + Math.sin(t + i) * 6), Math.round(y), i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
    }
    ctx.globalAlpha = 1;
  }
}
