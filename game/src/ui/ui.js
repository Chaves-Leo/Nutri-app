// Interface em DOM sobre o canvas: HUD, avisos, diálogo, barra de chefe e pilha de telas navegáveis
// por mouse, teclado e gamepad (navegação espacial entre elementos [data-nav]).
import { h, img, isTyping } from './dom.js';
import { input } from '../core/input.js';
import { audio } from '../core/audio.js';
import { CLASSES } from '../data/classes.js';
import { MATERIALS, MATERIAL_ORDER, ITEMS } from '../data/items.js';
import { QUESTS } from '../data/quests.js';
import { xpToNext } from '../systems/progression.js';
import { countItem } from '../systems/inventory.js';
import { currentObjective } from '../systems/quests.js';
import { skillIcon, matIcon, goldIcon, itemIcon, uiIcon } from './icons.js';
import { RARITY } from '../data/items.js';
import * as S from './screens.js';

const DIRS = ['up', 'down', 'left', 'right'];

export class UI {
  constructor(game, root) {
    this.game = game;
    this.root = root;
    root.innerHTML = '';
    this.stack = [];
    this.dlg = null;
    this.toasts = [];
    this.lootRows = [];
    this.hold = { dir: null, t: 0 };
    this.cache = {};
    this.onVictoryClosed = null;
    this.build();
  }

  build() {
    const r = this.root;
    this.hudEl = h('div', { class: 'hud hidden' });
    this.hpBar = h('div', { class: 'fill' }); this.hpLag = h('div', { class: 'lag' }); this.hpTxt = h('span', { class: 'bartxt' });
    this.resBar = h('div', { class: 'fill' }); this.resTxt = h('span', { class: 'bartxt' }); this.resName = h('span', { class: 'resname' });
    this.xpBar = h('div', { class: 'fill' });
    this.lvlEl = h('div', { class: 'lvl' });
    this.skillEls = {};
    const skillRow = h('div', { class: 'skills' });
    for (const k of ['skill1', 'skill2', 'special']) {
      const cd = h('div', { class: 'cd' }), key = h('span', { class: 'key' }), ico = h('img', { class: 'sico', alt: '' }), lock = h('div', { class: 'lock' }, '🔒');
      const el = h('div', { class: 'slot' }, ico, cd, lock, key);
      this.skillEls[k] = { el, cd, key, ico, lock };
      skillRow.append(el);
    }
    this.potEl = h('div', { class: 'slot potion' }, h('img', { class: 'sico', src: itemIcon('c_potion'), alt: '' }), h('span', { class: 'qty' }), h('span', { class: 'key' }));
    skillRow.append(this.potEl);
    this.flaskEl = h('div', { class: 'slot potion' }, h('img', { class: 'sico', src: itemIcon('c_fire_flask'), alt: '' }), h('span', { class: 'qty' }), h('span', { class: 'key' }));
    skillRow.append(this.flaskEl);
    this.goldEl = h('span'); this.matEls = {};
    const mats = h('div', { class: 'mats' }, h('div', { class: 'mat' }, img(goldIcon()), this.goldEl));
    for (const m of MATERIAL_ORDER) { const s = h('span'); this.matEls[m] = s; mats.append(h('div', { class: 'mat', title: MATERIALS[m].name }, img(matIcon(m)), s)); }
    this.objEl = h('div', { class: 'objective' });
    this.hudEl.append(
      h('div', { class: 'bars' }, this.lvlEl,
        h('div', { class: 'col' },
          h('div', { class: 'bar hp' }, this.hpLag, this.hpBar, this.hpTxt),
          h('div', { class: 'bar res' }, this.resBar, this.resTxt, this.resName),
          h('div', { class: 'bar xp' }, this.xpBar))),
      skillRow, mats, this.objEl);
    this.bossEl = h('div', { class: 'bossbar hidden' });
    this.toastEl = h('div', { class: 'toasts' });
    this.lootEl = h('div', { class: 'lootfeed' });
    this.bannerEl = h('div', { class: 'banner' });
    this.barkEl = h('div', { class: 'bark hidden' });
    this.saveEl = h('div', { class: 'saveind' }, '✦ Salvo');
    this.dlgEl = h('div', { class: 'dialogue hidden' });
    this.screenEl = h('div', { class: 'screens' });
    this.fpsEl = h('div', { class: 'fps hidden' });
    this.promptKey = h('span', { class: 'pkey' }); this.promptLbl = h('span', { class: 'plbl' });
    this.promptEl = h('div', { class: 'iprompt hidden' }, this.promptKey, this.promptLbl);
    this.hudEl.append(this.promptEl);
    r.append(this.hudEl, this.bossEl, this.lootEl, this.bannerEl, this.barkEl, this.dlgEl, this.screenEl, this.toastEl, this.saveEl, this.fpsEl);
    this.dlgEl.addEventListener('click', () => this.advanceDialogue());
  }

  // ------------------------------------------------------------------ pilha de telas
  top() { return this.stack[this.stack.length - 1] || null; }
  isOpen(id) { return this.stack.some((s) => s.id === id); }

  push(id, el, opts = {}) {
    this.close(id, true);
    const wrap = h('div', { class: 'screen ' + (opts.cls || '') + (opts.dim === false ? '' : ' dim') }, el);
    const entry = { id, el: wrap, onBack: opts.onBack, focusEl: null, refresh: opts.refresh };
    this.screenEl.append(wrap);
    this.stack.push(entry);
    const g = this.game;
    if (g.mode === 'play' || g.mode === 'dialogue') { entry.prevMode = g.mode; g.mode = 'menu'; }
    wrap.addEventListener('mouseover', (e) => { const t = e.target.closest('[data-nav]'); if (t && wrap.contains(t)) this.focus(t, false); });
    input.clearAll();
    this.focusFirst(opts.focus);
    return entry;
  }

  close(id, silent = false) {
    const i = this.stack.findIndex((s) => s.id === id);
    if (i < 0) return;
    const [s] = this.stack.splice(i, 1);
    s.el.remove();
    if (!silent) this.afterClose(s);
  }

  pop() {
    const s = this.stack.pop();
    if (!s) return;
    s.el.remove();
    this.afterClose(s);
  }

  afterClose(s) {
    input.clearAll();
    const g = this.game;
    if (!this.stack.length && g.mode === 'menu') g.mode = g.world ? 'play' : 'title';
    const t = this.top();
    if (t) { t.refresh?.(); if (!t.focusEl || !t.el.contains(t.focusEl)) this.focusFirst(); else this.focus(t.focusEl, false); }
    s.onClose?.();
  }

  closeAll() {
    for (const s of this.stack) s.el.remove();
    this.stack = [];
    if (this.game.mode === 'menu') this.game.mode = this.game.world ? 'play' : 'title';
  }

  // Recria o conteúdo da tela do topo mantendo o foco pelo seu "data-key".
  rerender(entry, build) {
    const key = entry.focusEl?.dataset.key;
    const scroll = [...entry.el.querySelectorAll('.scroll')].map((e) => e.scrollTop);
    entry.el.replaceChildren(build());
    [...entry.el.querySelectorAll('.scroll')].forEach((e, i) => { e.scrollTop = scroll[i] || 0; });
    const el = key ? entry.el.querySelector(`[data-key="${CSS.escape(key)}"]`) : null;
    if (el) this.focus(el, false); else this.focusFirst();
  }

  navItems(entry = this.top()) {
    if (!entry) return [];
    return [...entry.el.querySelectorAll('[data-nav]')].filter((e) => !e.disabled && e.offsetParent !== null);
  }
  focusFirst(sel) {
    const t = this.top(); if (!t) return;
    const el = (sel && t.el.querySelector(sel)) || t.el.querySelector('[data-autofocus]') || this.navItems()[0];
    if (el) this.focus(el, false);
  }
  focus(el, sound = true) {
    const t = this.top(); if (!t || !el) return;
    if (t.focusEl === el) return;
    t.focusEl?.classList.remove('focus');
    t.focusEl = el;
    el.classList.add('focus');
    el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    if (el._onFocus) el._onFocus();
    if (sound) audio.play('ui');
  }

  move(dir) {
    const t = this.top(); if (!t) return;
    const items = this.navItems();
    if (!items.length) return;
    const cur = t.focusEl && items.includes(t.focusEl) ? t.focusEl : null;
    if (!cur) { this.focus(items[0]); return; }
    const a = cur.getBoundingClientRect();
    const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bs = Infinity;
    for (const el of items) {
      if (el === cur) continue;
      const b = el.getBoundingClientRect();
      const bx = b.left + b.width / 2, by = b.top + b.height / 2;
      const dx = bx - ax, dy = by - ay;
      let main, cross;
      if (dir === 'up') { if (b.bottom > a.top + 2 && dy > -2) continue; main = -dy; cross = Math.abs(dx); }
      else if (dir === 'down') { if (b.top < a.bottom - 2 && dy < 2) continue; main = dy; cross = Math.abs(dx); }
      else if (dir === 'left') { if (b.right > a.left + 2 && dx > -2) continue; main = -dx; cross = Math.abs(dy); }
      else { if (b.left < a.right - 2 && dx < 2) continue; main = dx; cross = Math.abs(dy); }
      if (main <= 0) continue;
      const s = main + cross * 2.2;
      if (s < bs) { bs = s; best = el; }
    }
    if (best) this.focus(best);
  }

  // ------------------------------------------------------------------ atualização por passo
  update(dt) {
    if (this.dlg) this.updateDialogue(dt);
    else if (this.stack.length && !isTyping() && !input.captureCb) this.updateNav(dt);
    this.updateHud(dt);
    this.updateToasts(dt);
    if (this._promptOn && (!this.game.world || this.game.mode !== 'play' || this.dlg)) this.setPrompt(null);
    const mo = this.stack.length > 0;
    if (mo !== this._menuOpen) { this._menuOpen = mo; this.root.classList.toggle('menu-open', mo); }
  }

  updateNav(dt) {
    const t = this.top();
    let moved = false;
    for (const d of DIRS) if (input.pressed(d, 0.15)) { this.move(d); this.hold = { dir: d, t: 0 }; moved = true; }
    if (!moved && this.hold.dir) {
      if (!input.isDown(this.hold.dir)) this.hold.dir = null;
      else { this.hold.t += dt; if (this.hold.t > 0.38) { this.hold.t -= 0.08; this.move(this.hold.dir); } }
    }
    if (input.pressed('interact') || input.pressed('attack') || input.pressed('jump')) {
      const el = t.focusEl;
      if (el && !el.disabled && t.el.contains(el)) el.click();
      return;
    }
    if (input.pressed('pause') || input.pressed('dodge') || (t.id === 'menu' && (input.pressed('inventory') || input.pressed('journal')))) {
      if (t.onBack) t.onBack(); else if (t.id !== 'title') { audio.play('cancel'); this.pop(); }
      return;
    }
    if (t.onKey) for (const a of ['heavy', 'block', 'skill1', 'skill2']) if (input.pressed(a)) t.onKey(a);
  }

  // ------------------------------------------------------------------ HUD
  setText(key, el, v) { if (this.cache[key] !== v) { this.cache[key] = v; el.textContent = v; } }
  setWidth(key, el, frac) { const v = Math.round(Math.max(0, Math.min(1, frac)) * 1000) / 10; if (this.cache[key] !== v) { this.cache[key] = v; el.style.width = v + '%'; } }

  updateHud(dt) {
    const g = this.game, pl = g.player, p = g.profile;
    const show = !!(pl && g.world && g.mode !== 'title');
    this.hudEl.classList.toggle('hidden', !show);
    if (g.settings.showFps) { this.fpsEl.classList.remove('hidden'); this.setText('fps', this.fpsEl, `${g.fps || 0} FPS`); } else this.fpsEl.classList.add('hidden');
    if (!show) return;
    const cls = pl.cls;
    this.setWidth('hp', this.hpBar, pl.hp / pl.maxHp);
    this.lagHp = this.lagHp === undefined ? pl.hp : this.lagHp > pl.hp ? Math.max(pl.hp, this.lagHp - pl.maxHp * 0.5 * dt) : pl.hp;
    this.setWidth('hplag', this.hpLag, this.lagHp / pl.maxHp);
    this.setText('hpt', this.hpTxt, `${Math.ceil(pl.hp)} / ${pl.maxHp}`);
    this.setWidth('res', this.resBar, pl.res / pl.resMax);
    this.setText('rest', this.resTxt, `${Math.floor(pl.res)}`);
    this.setText('resn', this.resName, cls.resource.name);
    if (this.cache.resc !== cls.resource.color) { this.cache.resc = cls.resource.color; this.resBar.style.background = cls.resource.color; }
    this.setWidth('xp', this.xpBar, p.xp / xpToNext(p.level));
    this.setText('lvl', this.lvlEl, String(p.level));
    for (const [k, s] of Object.entries(this.skillEls)) {
      const sk = cls.skills[k];
      if (this.cache['ico' + k] !== sk.icon) { this.cache['ico' + k] = sk.icon; s.ico.src = skillIcon(sk.icon); s.el.title = sk.name; }
      const unlocked = !!p.skills[k];
      s.lock.style.display = unlocked ? 'none' : '';
      const cdMax = pl.skillCd(k) || 1;
      const f = unlocked ? Math.max(0, pl.cds[k]) / cdMax : 0;
      this.setWidth('cd' + k, s.cd, f);
      const cost = pl.skillCost(k);
      s.el.classList.toggle('nores', unlocked && pl.res < cost && f === 0);
      s.el.classList.toggle('ready', unlocked && f === 0 && pl.res >= cost);
      this.setText('key' + k, s.key, input.label(k));
    }
    const pots = countItem(p, 'c_potion') + countItem(p, 'c_big_potion') + countItem(p, 'c_resin_balm');
    const fl = countItem(p, 'c_fire_flask');
    this.flaskEl.style.display = fl > 0 ? '' : 'none';
    this.setText('fl', this.flaskEl.querySelector('.qty'), String(fl));
    this.setText('flk', this.flaskEl.querySelector('.key'), input.label('item'));
    this.setText('pot', this.potEl.querySelector('.qty'), String(pots));
    this.setText('potk', this.potEl.querySelector('.key'), input.label('potion'));
    this.setText('gold', this.goldEl, String(p.gold));
    for (const m of MATERIAL_ORDER) this.setText('m' + m, this.matEls[m], String(p.materials[m] || 0));
    // objetivo da missão principal (ou primeira ativa)
    let obj = '';
    const main = Object.keys(p.quests).find((id) => QUESTS[id].main && !p.quests[id].done);
    const qid = main || Object.keys(p.quests).find((id) => !p.quests[id].done);
    if (qid) { const st = QUESTS[qid].stages[p.quests[qid].stage]; if (st) obj = st.text; }
    else if (!p.quests.main_1) obj = 'Fale com Odo, na estação do porto.';
    this.setText('obj', this.objEl, obj);
    this.objEl.style.display = obj ? '' : 'none';
    if (this.boss) {
      const b = this.boss;
      this.setWidth('bhp', this.bossFill, b.hp / b.maxHp);
      this.bossLag = this.bossLag > b.hp ? Math.max(b.hp, this.bossLag - b.maxHp * 0.25 * dt) : b.hp;
      this.setWidth('blag', this.bossLagEl, this.bossLag / b.maxHp);
      this.bossEl.classList.toggle('p2', b.phase === 2);
    }
  }

  showBossBar(boss) {
    this.boss = boss; this.bossLag = boss.hp;
    this.bossFill = h('div', { class: 'fill' }); this.bossLagEl = h('div', { class: 'lag' });
    const mark = h('div', { class: 'mark', style: { left: (boss.bossDef.phase2At * 100) + '%' } });
    this.bossEl.replaceChildren(h('div', { class: 'bname' }, boss.name, h('small', null, ' — ' + boss.title)), h('div', { class: 'bbar' }, this.bossLagEl, this.bossFill, mark));
    this.bossEl.classList.remove('hidden');
    delete this.cache.bhp; delete this.cache.blag;
  }
  hideBossBar() { this.boss = null; this.bossEl.classList.add('hidden'); }

  // ------------------------------------------------------------------ avisos
  toast(text, kind = 'info', o = {}) {
    let title = o.title;
    if (!title && kind === 'quest') { const i = text.indexOf(': '); if (i > 0 && i < 24) { title = text.slice(0, i); text = text.slice(i + 2); } }
    const icon = o.icon || uiIcon({ quest: 'scroll', level: 'up', warn: 'warn', good: 'flame', loot: 'dot' }[kind] || 'dot');
    const el = h('div', { class: 'toast ' + kind }, h('span', { class: 'tico' }, img(icon, 'ico')),
      h('div', { class: 'ttxt' }, title ? h('div', { class: 'ttitle' }, title) : null, h('div', null, text)));
    this.toastEl.append(el);
    this.toasts.push({ el, t: kind === 'quest' || kind === 'level' || kind === 'item' ? 5 : 3.2 });
    while (this.toasts.length > 5) { const o2 = this.toasts.shift(); o2.el.remove(); }
  }
  // Cartão de item novo: ícone grande com moldura da raridade.
  itemToast(id, n = 1, verb = 'Item obtido') {
    const def = ITEMS[id]; if (!def) return;
    const rc = RARITY[def.rarity]?.color || '#c8c2b4';
    const el = h('div', { class: 'toast item', style: { '--rc': rc } }, h('span', { class: 'bigico' }, img(itemIcon(id), 'ico')),
      h('div', { class: 'ttxt' }, h('div', { class: 'ttitle' }, verb), h('div', { class: 'iname', style: { color: rc } }, def.name + (n > 1 ? ` ×${n}` : '')),
        h('div', { class: 'irar' }, RARITY[def.rarity]?.name || '')));
    this.toastEl.append(el);
    this.toasts.push({ el, t: 4.2 });
    while (this.toasts.length > 5) { const o2 = this.toasts.shift(); o2.el.remove(); }
  }
  loot(name, n, color, icon) {
    const last = this.lootRows[this.lootRows.length - 1];
    if (last && last.name === name && last.t > 0.6) {
      last.n += n; last.t = 2.6; last.num.textContent = `+${last.n}`;
      last.num.classList.remove('bump'); void last.num.offsetWidth; last.num.classList.add('bump');
      return;
    }
    const src = icon === 'gold' ? goldIcon() : MATERIALS[icon] ? matIcon(icon) : ITEMS[icon] ? itemIcon(icon) : null;
    const num = h('b', { class: 'bump' }, `+${n}`);
    const el = h('div', { class: 'loot', style: { '--lc': color } }, src ? h('span', { class: 'lico' }, img(src, 'ico')) : null, h('span', { class: 'lname' }, name), num);
    this.lootEl.append(el);
    this.lootRows.push({ el, name, n, num, t: 2.6 });
    while (this.lootRows.length > 5) this.lootRows.shift().el.remove();
  }
  // Indicação de interação sobre o mundo (coordenadas de tela do jogo → UI 2×).
  setPrompt(target, sx, sy, key, label) {
    if (!target || this.game.mode !== 'play' || this.dlg) {
      if (this._promptOn) { this._promptOn = false; this.promptEl.classList.add('hidden'); }
      return;
    }
    if (!this._promptOn || this._promptTarget !== target) {
      this._promptOn = true; this._promptTarget = target;
      this.promptEl.classList.remove('hidden', 'pop'); void this.promptEl.offsetWidth; this.promptEl.classList.add('pop');
    }
    if (this.promptKey.textContent !== key) { this.promptKey.textContent = key; this.promptKey.classList.toggle('pad', input.lastDevice === 'gamepad'); }
    if (this.promptLbl.textContent !== label) this.promptLbl.textContent = label;
    this.promptEl.style.transform = `translate(${Math.round(sx * 2)}px, ${Math.round(sy * 2)}px)`;
  }
  updateToasts(dt) {
    for (const t of this.toasts) { t.t -= dt; if (t.t < 0.4) t.el.style.opacity = Math.max(0, t.t / 0.4); }
    this.toasts = this.toasts.filter((t) => { if (t.t <= 0) { t.el.remove(); return false; } return true; });
    for (const l of this.lootRows) { l.t -= dt; if (l.t < 0.4) l.el.style.opacity = Math.max(0, l.t / 0.4); }
    this.lootRows = this.lootRows.filter((l) => { if (l.t <= 0) { l.el.remove(); return false; } return true; });
    if (this.bannerT > 0) { this.bannerT -= dt; if (this.bannerT <= 0) this.bannerEl.classList.remove('show'); }
    if (this.barkT > 0) { this.barkT -= dt; if (this.barkT <= 0) this.barkEl.classList.add('hidden'); }
    if (this.saveT > 0) { this.saveT -= dt; if (this.saveT <= 0) this.saveEl.classList.remove('show'); }
  }
  banner(region, area) {
    this.bannerEl.replaceChildren(region ? h('div', { class: 'region' }, region) : '', h('div', { class: 'area' }, area));
    this.bannerEl.classList.add('show');
    this.bannerT = region ? 3.2 : 2.2;
  }
  bark(who, text) {
    this.barkEl.replaceChildren(h('b', null, who + ': '), text);
    this.barkEl.classList.remove('hidden');
    this.barkT = 3;
  }
  saveIndicator(r) {
    this.saveEl.textContent = r.ok ? (r.persistent ? '✦ Progresso salvo' : '⚠ Salvo só nesta sessão (armazenamento bloqueado)') : '⚠ Falha ao salvar';
    this.saveEl.classList.add('show');
    this.saveT = r.persistent ? 1.6 : 3.5;
  }

  // ------------------------------------------------------------------ diálogo
  dialogue(lines, cb) {
    this.dlg = { lines, i: 0, shown: 0, cb };
    this.dlgEl.classList.remove('hidden');
    this.renderDialogue();
  }
  renderDialogue() {
    const d = this.dlg, [who, text] = d.lines[d.i];
    this.dlgText = h('div', { class: 'dtext' });
    this.dlgEl.replaceChildren(h('div', { class: 'dname' }, who), this.dlgText, h('div', { class: 'dnext' }, `${d.i + 1}/${d.lines.length}  ▼ ${input.label('interact')}`));
    d.full = text; d.shown = 0;
  }
  updateDialogue(dt) {
    const d = this.dlg;
    if (d.shown < d.full.length) {
      d.shown = Math.min(d.full.length, d.shown + dt * 70);
      this.dlgText.textContent = d.full.slice(0, Math.floor(d.shown));
    }
    if (input.pressed('interact') || input.pressed('attack') || input.pressed('jump')) this.advanceDialogue();
    else if (input.pressed('pause')) { d.i = d.lines.length - 1; d.shown = d.full.length; this.advanceDialogue(); }
  }
  advanceDialogue() {
    const d = this.dlg;
    if (!d) return;
    if (d.shown < d.full.length) { d.shown = d.full.length; this.dlgText.textContent = d.full; return; }
    audio.play('ui');
    d.i++;
    if (d.i >= d.lines.length) {
      this.dlg = null;
      this.dlgEl.classList.add('hidden');
      d.cb?.();
      return;
    }
    this.renderDialogue();
  }

  // ------------------------------------------------------------------ telas (delegadas)
  showTitle() { S.titleScreen(this); }
  showIntro(cb) { S.introScreen(this, cb); }
  openPause() { S.pauseScreen(this); }
  openMenu(tab) { S.menuScreen(this, tab); }
  openShop(id) { S.shopScreen(this, id); }
  openForge(id) { S.forgeScreen(this, id); }
  openTravel() { S.travelScreen(this); }
  showDeath() { S.deathScreen(this); }
  victory(def, rewards) { S.victoryScreen(this, def, rewards); }
  confirm(text, onYes, opts) { S.confirmScreen(this, text, onYes, opts); }
}

