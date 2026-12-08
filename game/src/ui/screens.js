// Telas: título, classe, introdução, pausa, configurações, menu (equipamento/itens/talentos/missões),
// loja, forja, trem, morte, vitória, confirmação, exportar/importar save.
import { h, img, fmtStat, statList, compareList, rarityColor, itemName, itemTypeLabel, costList } from './dom.js';
import { itemIcon, matIcon, goldIcon, skillIcon } from './icons.js';
import { input, ACTIONS, ACTION_LABELS, keyLabel } from '../core/input.js';
import { audio } from '../core/audio.js';
import { music } from '../core/music.js';
import { CLASSES, CLASS_ORDER, classSpriteSpec } from '../data/classes.js';
import { ITEMS, MATERIALS, MATERIAL_ORDER, RARITY, SLOTS, isEquipment, canClassUse } from '../data/items.js';
import { REGIONS, REGION_ORDER } from '../data/regions.js';
import { QUESTS } from '../data/quests.js';
import { SHOPS } from '../data/shops.js';
import { RECIPES, MAX_UPGRADE } from '../data/recipes.js';
import { INTRO_TEXT } from '../data/npcs.js';
import { getSprite } from '../gfx/spritebank.js';
import { computeStats, itemStats, STAT_LABELS } from '../systems/stats.js';
import { findInst, equip, unequip, isEquipped, countItem, removeItem, INV_LIMIT } from '../systems/inventory.js';
import { talentStatus, learnTalent, talentPoints, xpToNext } from '../systems/progression.js';
import { activeQuests } from '../systems/quests.js';
import { shopStock, buy, canSell, sell } from '../systems/shop.js';
import { recipeVisible, recipeStatus, craft, upgradeStatus, upgrade } from '../systems/crafting.js';
import { exportCode, importCode, deleteSave } from '../systems/save.js';
import { validCheckpoint } from '../world/areas/index.js';

const btn = (label, onclick, o = {}) => h('button', { class: 'btn ' + (o.cls || ''), nav: true, onclick: (e) => { if (o.sound !== false) audio.play('confirm'); onclick(e); }, 'data-key': o.key || label, disabled: o.disabled, title: o.title }, label);
const fmtTime = (s) => { s = Math.floor(s); const hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60); return `${hh}h ${String(mm).padStart(2, '0')}min`; };

// ====================================================================== Título
export function titleScreen(ui) {
  const g = ui.game;
  g.mode = 'title';
  ui.closeAll();
  const has = g.hasSave();
  const el = h('div', { class: 'title' },
    h('div', { class: 'logo' }, h('span', { class: 'l1' }, 'Cinzas'), h('span', { class: 'l2' }, 'do'), h('span', { class: 'l1' }, 'Trono')),
    h('div', { class: 'tagline' }, 'Os deuses morreram há trezentos anos. Seus corações ainda não.'),
    h('div', { class: 'menu' },
      has ? btn('Continuar', () => { g.continueGame(); }, { key: 'continue' }) : null,
      btn('Novo jogo', () => (has ? confirmScreen(ui, 'Começar um novo jogo substitui o save atual quando você salvar. Continuar?', () => classScreen(ui), { danger: true }) : classScreen(ui)), { key: 'new' }),
      btn('Importar save', () => importScreen(ui)),
      btn('Configurações', () => settingsScreen(ui)),
      btn('Controles', () => controlsScreen(ui))),
    h('div', { class: 'foot' }, 'Protótipo jogável · Capítulo 1: Ilha de Vhalor · Salva nas lanternas e ao trocar de área'));
  ui.push('title', el, { dim: false, cls: 'titlewrap', onBack: () => {} });
  music.play('title');
}

// ====================================================================== Classe
function spriteThumb(classId) {
  const c = h('canvas', { class: 'thumb' });
  try {
    const sp = getSprite(classSpriteSpec(classId));
    const fr = sp.anims.idle.frames[0].img;
    // recorta a área opaca do quadro e amplia por um fator inteiro (pixels nítidos)
    const d = fr.getContext('2d').getImageData(0, 0, fr.width, fr.height).data;
    let x0 = fr.width, y0 = fr.height, x1 = 0, y1 = 0;
    for (let y = 0; y < fr.height; y++) for (let x = 0; x < fr.width; x++) if (d[(y * fr.width + x) * 4 + 3] > 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const pad = 2, w = x1 - x0 + 1 + pad * 2, hh = y1 - y0 + 1 + pad * 2;
    const scale = Math.max(2, Math.floor(104 / hh));
    c.width = w * scale; c.height = hh * scale;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(fr, x0 - pad, y0 - pad, w, hh, 0, 0, w * scale, hh * scale);
  } catch { /* sem prévia */ }
  return c;
}

function statBar(label, v, max) {
  return h('div', { class: 'sbar' }, h('span', null, label), h('div', { class: 'track' }, h('div', { class: 'fill', style: { width: Math.round(Math.min(1, v / max) * 100) + '%' } })));
}

export function classScreen(ui) {
  const g = ui.game;
  const cards = CLASS_ORDER.map((id) => {
    const c = CLASSES[id];
    const mob = { roll: 'Rolamento', blink: 'Teleporte', dash: 'Dash' }[c.dodge.type];
    const def = c.block ? (c.block.type === 'shield' ? 'Escudo + aparar' : 'Barreira mágica') : 'Sem bloqueio';
    return h('button', { class: 'card', nav: true, 'data-key': id, onclick: () => { audio.play('confirm'); g.newGame(id); } },
      spriteThumb(id),
      h('div', { class: 'cname' }, c.name), h('div', { class: 'ctitle' }, c.title),
      h('div', { class: 'cdiff' }, 'Dificuldade: ' + c.difficulty),
      h('p', { class: 'blurb' }, c.blurb),
      h('ul', null, c.playstyle.map((s) => h('li', null, s))),
      h('div', { class: 'cstats' },
        statBar('Vida', c.base.maxHp, 150), statBar(c.base.mag > c.base.atk ? 'Magia' : 'Ataque', Math.max(c.base.atk, c.base.mag), 15),
        statBar('Defesa', c.base.def, 10), statBar('Crítico', c.base.crit, 0.2)),
      h('div', { class: 'cmeta' }, `Esquiva: ${mob} · Defesa: ${def} · Recurso: ${c.resource.name}`),
      h('div', { class: 'cskills' }, Object.values(c.skills).map((s) => h('span', { title: s.desc }, img(skillIcon(s.icon), 'sico'), s.name))));
  });
  const el = h('div', { class: 'classsel' }, h('h2', null, 'Escolha seu Juramentado'), h('div', { class: 'cards' }, cards),
    h('div', { class: 'hint' }, 'A classe define combos, habilidades, recurso e equipamentos exclusivos. Não pode ser trocada depois.'));
  ui.push('class', el);
}

// ====================================================================== Introdução
export function introScreen(ui, cb) {
  let i = 0;
  const text = h('p', { class: 'introline' });
  const next = () => {
    if (i >= INTRO_TEXT.length) { ui.close('intro', true); ui.game.mode = 'play'; cb(); return; }
    text.textContent = INTRO_TEXT[i++];
    text.classList.remove('fadein'); void text.offsetWidth; text.classList.add('fadein');
  };
  const el = h('div', { class: 'intro' }, text,
    h('div', { class: 'row' }, btn('Continuar ▸', next, { key: 'next', sound: false }), btn('Pular', () => { i = INTRO_TEXT.length; next(); }, { key: 'skip' })));
  ui.game.mode = 'menu';
  ui.push('intro', el, { onBack: () => { i = INTRO_TEXT.length; next(); }, cls: 'black' });
  next();
}

// ====================================================================== Confirmação
export function confirmScreen(ui, text, onYes, o = {}) {
  const el = h('div', { class: 'modal confirm' },
    h('p', null, text),
    o.details ? h('div', { class: 'details' }, o.details) : null,
    h('div', { class: 'row' },
      btn(o.yes || 'Confirmar', () => { ui.close('confirm'); onYes(); }, { key: 'yes', cls: o.danger ? 'danger' : 'primary' }),
      btn(o.no || 'Cancelar', () => { audio.play('cancel'); ui.close('confirm'); o.onNo?.(); }, { key: 'no', sound: false })));
  ui.push('confirm', el, { focus: o.danger ? '[data-key="no"]' : '[data-key="yes"]', cls: 'top' });
}

function choiceScreen(ui, text, choices, o = {}) {
  const el = h('div', { class: 'modal confirm' }, h('p', null, text), o.details ? h('div', { class: 'details' }, o.details) : null,
    h('div', { class: 'row wrap' }, choices.map(([label, fn, dis]) => btn(label, () => { ui.close('choice'); fn(); }, { disabled: dis })),
      btn('Cancelar', () => { audio.play('cancel'); ui.close('choice'); }, { key: 'no', sound: false })));
  ui.push('choice', el, { cls: 'top' });
}

// ====================================================================== Pausa
export function pauseScreen(ui) {
  const g = ui.game;
  const el = h('div', { class: 'modal pause' }, h('h2', null, 'Pausa'),
    h('div', { class: 'menu' },
      btn('Continuar', () => ui.close('pause'), { key: 'resume' }),
      btn('Inventário e personagem', () => { ui.close('pause', true); menuScreen(ui, 'equip'); }),
      btn('Missões e mapa', () => { ui.close('pause', true); menuScreen(ui, 'quests'); }),
      btn('Configurações', () => settingsScreen(ui)),
      btn('Controles', () => controlsScreen(ui)),
      btn('Exportar save', () => { g.saveNow(true); exportScreen(ui); }),
      btn('Salvar e voltar ao título', () => confirmScreen(ui, 'O jogo continua da última lanterna acesa. Voltar ao título?', () => { g.saveNow(true); g.world = null; g.player = null; ui.hideBossBar(); titleScreen(ui); }))),
    h('div', { class: 'muted small' }, `Tempo de jogo: ${fmtTime(g.profile.stats.playTime)} · Abates: ${g.profile.stats.kills} · Mortes: ${g.profile.stats.deaths}`));
  ui.push('pause', el);
}

// ====================================================================== Configurações
export function settingsScreen(ui) {
  const g = ui.game, s = g.settings;
  const entry = ui.push('settings', h('div'), { refresh: () => ui.rerender(entry, build) });
  const set = (k, v) => { s[k] = v; g.saveSettings(); if (k === 'scale') g.onResize?.(); ui.rerender(entry, build); };
  const vol = (k, label) => h('div', { class: 'setrow' }, h('span', null, label),
    btn('−', () => set(k, Math.max(0, Math.round((s[k] - 0.1) * 10) / 10)), { key: k + '-', cls: 'sm' }),
    h('div', { class: 'track' }, h('div', { class: 'fill', style: { width: Math.round(s[k] * 100) + '%' } })),
    btn('+', () => set(k, Math.min(1, Math.round((s[k] + 0.1) * 10) / 10)), { key: k + '+', cls: 'sm' }),
    h('b', null, Math.round(s[k] * 100) + '%'));
  const toggle = (k, label, on = 'Ligado', off = 'Desligado') => h('div', { class: 'setrow' }, h('span', null, label), btn(s[k] ? on : off, () => set(k, !s[k]), { key: k }));
  const scales = [0, 1, 2, 3, 4, 5, 6];
  const parts = [[1, 'Alta'], [0.6, 'Média'], [0.35, 'Baixa']];
  const build = () => h('div', { class: 'modal settings' }, h('h2', null, 'Configurações'),
    h('div', { class: 'scroll' },
      h('h3', null, 'Áudio'), vol('master', 'Volume geral'), vol('music', 'Música'), vol('sfx', 'Efeitos'),
      h('h3', null, 'Vídeo'),
      h('div', { class: 'setrow' }, h('span', null, 'Escala de pixels'), btn(s.scale ? `${s.scale}×` : 'Automática', () => set('scale', scales[(scales.indexOf(s.scale) + 1) % scales.length]), { key: 'scale' })),
      h('div', { class: 'setrow' }, h('span', null, 'Tela cheia'), btn(document.fullscreenElement ? 'Sair da tela cheia' : 'Entrar em tela cheia', () => {
        const p = document.fullscreenElement ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.();
        Promise.resolve(p).then(() => setTimeout(() => ui.rerender(entry, build), 200)).catch(() => ui.toast('O navegador bloqueou a tela cheia aqui. Tente F11.', 'warn'));
      }, { key: 'fs' })),
      toggle('shake', 'Tremor de tela'), toggle('lighting', 'Iluminação dinâmica'),
      h('div', { class: 'setrow' }, h('span', null, 'Partículas'), btn(parts.find((p) => p[0] === s.particles)?.[1] || 'Alta', () => { const i = parts.findIndex((p) => p[0] === s.particles); set('particles', parts[(i + 1) % parts.length][0]); }, { key: 'particles' })),
      toggle('showFps', 'Mostrar FPS'),
      h('h3', null, 'Controles'),
      h('div', { class: 'muted small' }, 'Clique num campo e pressione a nova tecla ou botão do mouse. Esc cancela, Backspace limpa. Gamepad padrão é detectado automaticamente.'),
      ACTIONS.map((a) => h('div', { class: 'setrow bind' }, h('span', null, ACTION_LABELS[a]),
        [0, 1].map((idx) => btn(keyLabel(input.bindings[a][idx]) || '—', (e) => capture(e.currentTarget, a, idx), { key: `bind_${a}_${idx}`, cls: 'key' })))),
      h('div', { class: 'row' }, btn('Restaurar controles padrão', () => { input.resetBindings(); g.saveSettings(); ui.rerender(entry, build); }, { key: 'resetkeys' }))),
    h('div', { class: 'row' }, btn('Voltar', () => ui.close('settings'), { key: 'back' })));
  const capture = (el, action, idx) => {
    el.textContent = 'Pressione…';
    el.classList.add('capturing');
    const onMouse = (ev) => { if (input.captureCb) { ev.preventDefault(); ev.stopPropagation(); const cb = input.captureCb; input.captureCb = null; cb('Mouse' + ev.button); } };
    entry.el.addEventListener('mousedown', onMouse, { capture: true, once: true });
    setTimeout(() => input.captureNext((code) => {
      entry.el.removeEventListener('mousedown', onMouse, { capture: true });
      if (code === 'Escape') { /* cancela */ } else if (code === 'Backspace') { input.bindings[action][idx] = ''; } else input.setBinding(action, idx, code);
      g.saveSettings(); input.clearAll();
      ui.rerender(entry, build);
    }), 30);
  };
  ui.rerender(entry, build);
}

export function controlsScreen(ui) {
  const g = ui.game;
  const cls = g.profile ? CLASSES[g.profile.classId] : null;
  const el = h('div', { class: 'modal controls' }, h('h2', null, 'Controles'),
    h('div', { class: 'scroll grid2' }, ACTIONS.map((a) => h('div', { class: 'stat' }, h('span', null, ACTION_LABELS[a]), h('b', null, input.bindings[a].filter(Boolean).map(keyLabel).join(' / ') || '—')))),
    h('div', { class: 'tips' },
      h('p', null, '• Encadeie o ataque rápido para combos; o ataque pesado no meio do combo vira finalizador.'),
      h('p', null, '• Esquiva tem invencibilidade no início. Inimigos piscam em vermelho antes de golpear.'),
      h('p', null, '• Cima + ataque = golpe para cima. No ar, ataque = golpe aéreo. ↓ + pular desce de plataformas.'),
      h('p', null, '• Bata em árvores e veios de ferro (ou segure Interagir) para coletar materiais.'),
      cls ? h('p', null, `• ${cls.name}: ${cls.blurb}`) : null,
      h('p', null, '• Gamepad: A pular, B esquiva, X ataque, Y pesado, LB bloquear, RB/LT/RT habilidades, R3 poção, baixo + R3 arremessa item, L3 interagir, Start pausa, Select inventário.')),
    h('div', { class: 'row' }, btn('Voltar', () => ui.close('controls'))));
  ui.push('controls', el);
}

// ====================================================================== Menu do personagem
const TABS = [['equip', 'Equipamento'], ['items', 'Itens e materiais'], ['talents', 'Talentos'], ['quests', 'Missões e mapa']];

export function menuScreen(ui, tab = 'equip') {
  const g = ui.game;
  const st = { tab, detail: null };
  const entry = ui.push('menu', h('div'), { refresh: () => ui.rerender(entry, build) });
  entry.onKey = (a) => {
    const i = TABS.findIndex((t) => t[0] === st.tab);
    if (a === 'heavy') st.tab = TABS[(i + 1) % TABS.length][0];
    else if (a === 'block') st.tab = TABS[(i + TABS.length - 1) % TABS.length][0];
    else return;
    audio.play('ui'); ui.rerender(entry, build);
  };
  const rebuild = () => ui.rerender(entry, build);
  const build = () => {
    const p = g.profile;
    const header = h('div', { class: 'tabs' }, TABS.map(([id, label]) => h('button', { class: 'tab' + (st.tab === id ? ' on' : ''), nav: true, 'data-key': 'tab_' + id, onclick: () => { st.tab = id; audio.play('ui'); rebuild(); } }, label)),
      h('div', { class: 'tabhint' }, `${input.label('block')} / ${input.label('heavy')} trocam de aba`),
      h('div', { class: 'gold' }, img(goldIcon()), String(p.gold)));
    const body = st.tab === 'equip' ? equipTab(ui, rebuild) : st.tab === 'items' ? itemsTab(ui, rebuild) : st.tab === 'talents' ? talentsTab(ui, rebuild) : questsTab(ui);
    return h('div', { class: 'modal big menu' }, header, body, h('div', { class: 'row' }, btn('Fechar', () => ui.close('menu'), { key: 'close' })));
  };
  ui.rerender(entry, build);
  const tabBtn = entry.el.querySelector(`[data-key="tab_${tab}"]`);
  if (tabBtn) ui.focus(tabBtn, false);
}

function statsPanel(p) {
  const s = computeStats(p);
  const c = CLASSES[p.classId];
  const rows = [['Vida', s.maxHp], ['Ataque', s.atk], ['Poder mágico', s.mag], ['Defesa', s.def], ['Crítico', Math.round(s.crit * 100) + '%'], ['Dano crítico', Math.round(s.critDmg * 100) + '%'], ['Velocidade', Math.round(s.spd * 100) + '%'], [c.resource.name + ' máx.', s.resMax]];
  return h('div', { class: 'panel stats' }, h('h3', null, `${c.name} · Nível ${p.level}`),
    h('div', { class: 'muted small' }, `XP ${p.xp} / ${xpToNext(p.level)}`),
    rows.map(([k, v]) => h('div', { class: 'stat' }, h('span', null, k), h('b', null, String(v)))),
    s.effects.thorns ? h('div', { class: 'stat' }, h('span', null, 'Espinhos'), h('b', null, Math.round(s.effects.thorns * 100) + '%')) : null,
    s.effects.burnChance ? h('div', { class: 'stat' }, h('span', null, 'Chance de queimar'), h('b', null, Math.round(s.effects.burnChance * 100) + '%')) : null);
}

function itemDetail(p, inst, actions = []) {
  if (!inst) return h('div', { class: 'panel detail muted' }, 'Selecione um item para ver detalhes.');
  const def = ITEMS[inst.id];
  const parts = [h('div', { class: 'dname', style: { color: rarityColor(def) } }, img(itemIcon(inst.id)), itemName(inst)),
    h('div', { class: 'muted small' }, `${itemTypeLabel(def)} · ${RARITY[def.rarity]?.name || ''}${def.classes ? ' · ' + def.classes.map((c) => CLASSES[c].name).join(', ') : ''}`),
    h('p', { class: 'desc' }, def.desc || '')];
  if (isEquipment(def)) {
    const eqUid = p.equipment[def.slot];
    const eq = eqUid ? findInst(p, eqUid) : null;
    if (eq && eq.uid !== inst.uid) {
      parts.push(h('div', { class: 'small muted' }, `Comparado com o equipado (${itemName(eq)}):`));
      parts.push(...compareList(itemStats(ITEMS[eq.id], eq.lvl), itemStats(def, inst.lvl)));
    } else parts.push(...statList(def, inst.lvl));
    if (def.effects?.thorns) parts.push(h('div', { class: 'small good' }, `Devolve ${Math.round(def.effects.thorns * 100)}% do dano corpo a corpo.`));
    if (def.effects?.burnChance) parts.push(h('div', { class: 'small good' }, `${Math.round(def.effects.burnChance * 100)}% de chance de queimar.`));
    if (!canClassUse(def, p.classId)) parts.push(h('div', { class: 'bad small' }, 'Sua classe não pode usar.'));
  } else if (def.use?.heal) parts.push(h('div', { class: 'small good' }, `Cura ${Math.round(def.use.heal * 100)}% da vida${def.use.regen ? ` + regeneração por ${def.use.regen} s` : ''}.`));
  return h('div', { class: 'panel detail' }, parts, actions.length ? h('div', { class: 'row' }, actions) : null);
}

function equipTab(ui, rebuild) {
  const g = ui.game, p = g.profile;
  const detail = h('div', { class: 'detailwrap' }, itemDetail(p, null));
  const show = (inst) => detail.replaceChildren(itemDetail(p, inst));
  const doEquip = (inst) => {
    const def = ITEMS[inst.id];
    if (isEquipped(p, inst.uid)) {
      if (def.slot === 'weapon') { ui.toast('A arma não pode ficar vazia.', 'warn'); return; }
      unequip(p, def.slot);
    } else {
      const r = equip(p, inst.uid);
      if (!r.ok) { audio.play('deny'); ui.toast(r.reason || 'Não foi possível equipar.', 'warn'); return; }
    }
    audio.play('confirm');
    g.player.refreshStats();
    rebuild();
  };
  const slots = h('div', { class: 'panel slots' }, h('h3', null, 'Equipado'), Object.entries(SLOTS).map(([slot, label]) => {
    const uid = p.equipment[slot], inst = uid ? findInst(p, uid) : null;
    const b = h('button', { class: 'row-item', nav: true, 'data-key': 'slot_' + slot, onclick: () => inst && doEquip(inst) },
      inst ? img(itemIcon(inst.id)) : h('span', { class: 'ico empty' }), h('span', { class: 'sl' }, label), h('b', { style: inst ? { color: rarityColor(ITEMS[inst.id]) } : null }, inst ? itemName(inst) : '— vazio —'));
    b._onFocus = () => show(inst);
    return b;
  }), statsPanel(p));
  const list = p.items.filter((i) => isEquipment(ITEMS[i.id])).sort((a, b) => (ITEMS[a.id].slot > ITEMS[b.id].slot ? 1 : -1) || (ITEMS[b.id].tier - ITEMS[a.id].tier));
  const rows = list.map((inst) => {
    const def = ITEMS[inst.id], usable = canClassUse(def, p.classId), eq = isEquipped(p, inst.uid);
    const b = h('button', { class: 'row-item' + (usable ? '' : ' unusable') + (eq ? ' equipped' : ''), nav: true, 'data-key': 'inv_' + inst.uid, onclick: () => doEquip(inst) },
      img(itemIcon(inst.id)), h('b', { style: { color: rarityColor(def) } }, itemName(inst)), h('span', { class: 'sl' }, SLOTS[def.slot]), eq ? h('i', { class: 'badge' }, 'E') : null);
    b._onFocus = () => show(inst);
    return b;
  });
  return h('div', { class: 'cols3' }, slots,
    h('div', { class: 'panel list' }, h('h3', null, `Equipamentos (${p.items.length}/${INV_LIMIT} itens no inventário)`), h('div', { class: 'scroll' }, rows.length ? rows : h('div', { class: 'muted' }, 'Nenhum equipamento.')),
      h('div', { class: 'muted small' }, 'Clique/confirme para equipar ou desequipar.')),
    detail);
}

function itemsTab(ui, rebuild) {
  const g = ui.game, p = g.profile;
  const detail = h('div', { class: 'detailwrap' }, itemDetail(p, null));
  const show = (inst) => {
    const def = ITEMS[inst.id];
    const acts = [];
    if (def.use?.heal) acts.push(btn('Usar agora', () => {
      const pl = g.player;
      if (pl.hp >= pl.maxHp) { ui.toast('Vida cheia.', 'warn'); return; }
      removeItem(p, inst.uid, 1); pl.heal(pl.maxHp * def.use.heal); if (def.use.regen) pl.regenBuff = { t: def.use.regen };
      audio.play('heal'); rebuild();
    }, { key: 'use' }));
    if (def.use?.heal) acts.push(btn(p.quick === inst.id ? 'Atalho atual ✓' : `Definir no atalho (${input.label('potion')})`, () => { p.quick = inst.id; rebuild(); }, { key: 'quick' }));
    detail.replaceChildren(itemDetail(p, inst, acts));
  };
  const nonEq = p.items.filter((i) => !isEquipment(ITEMS[i.id]));
  const rows = nonEq.map((inst) => {
    const def = ITEMS[inst.id];
    const b = h('button', { class: 'row-item', nav: true, 'data-key': 'it_' + inst.uid, onclick: () => show(inst) },
      img(itemIcon(inst.id)), h('b', { style: { color: rarityColor(def) } }, def.name), h('span', { class: 'sl' }, inst.qty > 1 ? '×' + inst.qty : itemTypeLabel(def)), p.quick === inst.id ? h('i', { class: 'badge' }, 'R') : null);
    b._onFocus = () => show(inst);
    return b;
  });
  const mats = h('div', { class: 'panel mats' }, h('h3', null, 'Materiais'), MATERIAL_ORDER.map((m) => {
    const d = MATERIALS[m];
    return h('div', { class: 'matrow', title: d.desc }, img(matIcon(m)), h('b', { style: { color: d.color } }, d.name), h('span', null, `${p.materials[m] || 0} / ${d.cap}`), h('div', { class: 'muted small' }, `${d.rarity[0].toUpperCase() + d.rarity.slice(1)} — ${d.desc}`));
  }), h('div', { class: 'matrow' }, img(goldIcon()), h('b', { style: { color: '#ffd040' } }, 'Ouro'), h('span', null, String(p.gold)), h('div', { class: 'muted small' }, 'Moeda de comércio: compras, vendas e taxas do ferreiro.')));
  return h('div', { class: 'cols3' }, h('div', { class: 'panel list' }, h('h3', null, 'Consumíveis e itens-chave'), h('div', { class: 'scroll' }, rows.length ? rows : h('div', { class: 'muted' }, 'Vazio.'))), mats, detail);
}

function talentsTab(ui, rebuild) {
  const g = ui.game, p = g.profile, c = CLASSES[p.classId];
  const pts = talentPoints(p);
  const skills = h('div', { class: 'panel' }, h('h3', null, 'Habilidades'), Object.entries(c.skills).map(([k, s]) => h('div', { class: 'skillrow' + (p.skills[k] ? '' : ' locked') },
    img(skillIcon(s.icon), 'sico big'), h('div', null, h('b', null, `${s.name} `), h('span', { class: 'keycap' }, input.label(k)),
      h('div', { class: 'small' }, s.desc), h('div', { class: 'muted small' }, `${s.cost ? (s.costAll ? c.resource.name + ' cheia' : s.cost + ' ' + c.resource.name) : 'Sem custo'} · recarga ${s.cd}s${p.skills[k] ? '' : ' · BLOQUEADA (derrote o chefe do capítulo 1)'}`)))),
  h('div', { class: 'muted small' }, `Defesa: ${c.block ? (c.block.type === 'shield' ? 'escudo com aparar no tempo certo' : 'barreira que gasta mana') : 'sem bloqueio — use a esquiva'}. Esquiva: ${{ roll: 'rolamento', blink: 'teleporte curto', dash: 'dash rápido' }[c.dodge.type]}.`));
  const tal = c.talents.map((t) => {
    const s = talentStatus(p, t.id), r = p.talents[t.id] || 0;
    const req = t.req ? c.talents.find((x) => x.id === t.req)?.name : null;
    const b = h('button', { class: 'talent' + (r >= t.max ? ' maxed' : s.ok ? ' can' : ''), nav: true, 'data-key': 'tal_' + t.id, onclick: () => {
      if (!s.ok) { audio.play('deny'); ui.toast(s.reason, 'warn'); return; }
      confirmScreen(ui, `Aprender "${t.name}" (${r + 1}/${t.max})? Pontos de talento não podem ser redistribuídos.`, () => { learnTalent(p, t.id); g.player.refreshStats(); audio.play('levelup'); rebuild(); });
    } },
    h('div', { class: 'tname' }, t.name, h('span', null, ` ${r}/${t.max}`)), h('div', { class: 'small' }, t.desc),
    (req || t.level) ? h('div', { class: 'muted small' }, [req ? 'Requer: ' + req : '', t.level ? `Nível ${t.level}` : ''].filter(Boolean).join(' · ')) : null);
    return b;
  });
  return h('div', { class: 'cols2' }, h('div', null, h('div', { class: 'points' + (pts ? ' have' : '') }, `Pontos disponíveis: ${pts}`), h('div', { class: 'talentgrid scroll' }, tal)), skills);
}

function questsTab(ui) {
  const g = ui.game, p = g.profile;
  const qs = activeQuests(p);
  const qEls = qs.length ? qs.map((q) => {
    const st = q.def.stages[q.stage];
    return h('div', { class: 'quest' + (q.done ? ' done' : '') + (q.def.main ? ' main' : '') },
      h('b', null, (q.def.main ? '★ ' : '') + q.def.name + (q.done ? ' — concluída' : '')),
      !q.done && st ? h('div', { class: 'small' }, `▸ ${st.text}${st.obj?.type === 'kill' ? ` (${q.progress}/${st.obj.qty})` : ''}${st.obj?.type === 'deliver' ? ` (${p.materials[st.obj.mat] || 0}/${st.obj.qty})` : ''}`) : null);
  }) : [h('div', { class: 'muted' }, 'Nenhuma missão. Converse com as pessoas do porto.')];
  const curRegion = g.world?.area.region;
  const regions = REGION_ORDER.map((id) => {
    const r = REGIONS[id];
    const status = id === curRegion ? 'Você está aqui' : !r.built ? 'Em construção (próximas fases)' : p.stations[id] ? 'Estação liberada' : 'Bloqueada';
    return h('div', { class: 'region' + (id === curRegion ? ' here' : '') + (r.built ? '' : ' wip') }, h('b', null, `${r.order}. ${r.name}`), h('span', { class: 'small muted' }, ` Nível ${r.level}`), h('div', { class: 'small' }, `${r.subtitle} — ${status}`), h('div', { class: 'small muted' }, `Guardião: ${p.flags['boss_' + (r.bossId || '')] ? r.boss + ' (derrotado)' : r.boss}`));
  });
  return h('div', { class: 'cols2' }, h('div', { class: 'panel' }, h('h3', null, 'Missões'), h('div', { class: 'scroll', nav: true, 'data-key': 'qscroll', tabindex: -1 }, qEls)),
    h('div', { class: 'panel' }, h('h3', null, 'A Linha Velada'), h('div', { class: 'scroll' }, regions),
      h('div', { class: 'muted small' }, `Tempo: ${fmtTime(p.stats.playTime)} · Abates: ${p.stats.kills} · Mortes: ${p.stats.deaths}`)));
}

// ====================================================================== Loja
function buyRow(ui, p, shopId, e, rebuild, show) {
  const name = e.isMat ? e.def.name : e.def.name;
  const icon = e.isMat ? matIcon(e.entry.mat) : itemIcon(e.entry.item);
  const owned = e.isMat ? p.materials[e.entry.mat] || 0 : countItem(p, e.entry.item);
  const b = h('button', { class: 'row-item' + (e.available ? '' : ' unusable'), nav: true, 'data-key': 'buy_' + e.index, onclick: () => {
    if (!e.available) { audio.play('deny'); ui.toast(e.req?.level ? `Requer nível ${e.req.level}.` : 'Disponível mais adiante na história.', 'warn'); return; }
    const stack = e.isMat ? 99 : e.def.stack || 1;
    const qtys = stack > 1 ? [1, 5, 10].filter((q) => q <= stack) : [1];
    const doBuy = (q) => { const r = buy(p, shopId, e.index, q); if (r.ok) { audio.play('coin'); ui.toast(`Comprado: ${name}${q > 1 ? ' ×' + q : ''} (−${e.price * q} ouro)`, 'loot'); g_refresh(ui); rebuild(); } else { audio.play('deny'); ui.toast(r.reason, 'warn'); } };
    if (qtys.length > 1) choiceScreen(ui, `Comprar ${name}? (${e.price} ouro cada · você tem ${p.gold})`, qtys.map((q) => [`×${q} — ${e.price * q} ouro`, () => doBuy(q), p.gold < e.price * q]));
    else confirmScreen(ui, `Comprar ${name} por ${e.price} ouro? (você tem ${p.gold})`, () => doBuy(1));
  } }, img(icon), h('b', { style: { color: e.isMat ? e.def.color : rarityColor(e.def) } }, name), h('span', { class: 'sl' }, `possui ${owned}`), h('span', { class: 'price' + (p.gold >= e.price ? '' : ' no') }, img(goldIcon()), String(e.price)));
  b._onFocus = () => show(e);
  return b;
}
const g_refresh = (ui) => { ui.game.player?.refreshStats(); ui.game.refreshNpcMarkers?.(); };

function stockDetail(p, e) {
  if (!e) return h('div', { class: 'panel detail muted' }, 'Selecione um item.');
  if (e.isMat) return h('div', { class: 'panel detail' }, h('div', { class: 'dname', style: { color: e.def.color } }, img(matIcon(e.entry.mat)), e.def.name), h('p', { class: 'desc' }, e.def.desc), h('div', { class: 'small' }, `Você tem ${p.materials[e.entry.mat] || 0} / ${e.def.cap}`));
  return itemDetail(p, { id: e.entry.item, lvl: 0, uid: -1, qty: 1 });
}

export function shopScreen(ui, shopId) {
  const g = ui.game, p = g.profile, shop = SHOPS[shopId];
  const st = { tab: 'buy' };
  const entry = ui.push('shop', h('div'), { refresh: () => ui.rerender(entry, build) });
  const rebuild = () => ui.rerender(entry, build);
  const build = () => {
    const detail = h('div', { class: 'detailwrap' }, stockDetail(p, null));
    const show = (e) => detail.replaceChildren(stockDetail(p, e));
    let list;
    if (st.tab === 'buy') list = shopStock(p, shopId).map((e) => buyRow(ui, p, shopId, e, rebuild, show));
    else {
      list = p.items.filter((i) => ITEMS[i.id].type !== 'key').map((inst) => {
        const s = canSell(p, shopId, inst.uid), def = ITEMS[inst.id];
        const b = h('button', { class: 'row-item' + (s.ok ? '' : ' unusable'), nav: true, 'data-key': 'sell_' + inst.uid, onclick: () => {
          if (!s.ok) { audio.play('deny'); ui.toast(s.reason, 'warn'); return; }
          confirmScreen(ui, `Vender 1 × ${itemName(inst)} por ${s.price} ouro?`, () => { const r = sell(p, shopId, inst.uid, 1); if (r.ok) { audio.play('coin'); ui.toast(`Vendido por ${r.gold} ouro.`, 'loot'); } else ui.toast(r.reason, 'warn'); rebuild(); });
        } }, img(itemIcon(inst.id)), h('b', { style: { color: rarityColor(def) } }, itemName(inst)), h('span', { class: 'sl' }, inst.qty > 1 ? '×' + inst.qty : (isEquipped(p, inst.uid) ? 'equipado' : '')), h('span', { class: 'price' }, img(goldIcon()), String(s.price || 0)));
        b._onFocus = () => detail.replaceChildren(itemDetail(p, inst));
        return b;
      });
    }
    return h('div', { class: 'modal big shop' },
      h('div', { class: 'tabs' }, h('div', { class: 'shopname' }, shop.name, h('small', null, ' — ' + shop.title)),
        h('button', { class: 'tab' + (st.tab === 'buy' ? ' on' : ''), nav: true, 'data-key': 'tbuy', onclick: () => { st.tab = 'buy'; rebuild(); } }, 'Comprar'),
        shop.buys ? h('button', { class: 'tab' + (st.tab === 'sell' ? ' on' : ''), nav: true, 'data-key': 'tsell', onclick: () => { st.tab = 'sell'; rebuild(); } }, 'Vender') : null,
        h('div', { class: 'gold' }, img(goldIcon()), String(p.gold))),
      h('p', { class: 'greet' }, `“${shop.greeting}”`),
      h('div', { class: 'cols2w' }, h('div', { class: 'panel list' }, h('div', { class: 'scroll' }, list.length ? list : h('div', { class: 'muted' }, 'Nada aqui.'))), detail),
      h('div', { class: 'row' }, btn('Sair', () => ui.close('shop'), { key: 'close' })));
  };
  ui.rerender(entry, build);
}

// ====================================================================== Forja
export function forgeScreen(ui, smithId) {
  const g = ui.game, p = g.profile, shop = SHOPS[smithId];
  const cap = shop.maxUpgrade || MAX_UPGRADE;
  const st = { tab: 'craft' };
  const entry = ui.push('forge', h('div'), { refresh: () => ui.rerender(entry, build) });
  const rebuild = () => ui.rerender(entry, build);

  const recipePanel = (rid) => {
    const s = recipeStatus(p, rid), def = s.def;
    const eqUid = def.slot ? p.equipment[def.slot] : null, eq = eqUid ? findInst(p, eqUid) : null;
    return h('div', { class: 'panel detail' },
      h('div', { class: 'dname', style: { color: rarityColor(def) } }, img(itemIcon(RECIPES[rid].result)), def.name + (s.qty > 1 ? ` ×${s.qty}` : '')),
      h('p', { class: 'desc' }, def.desc),
      isEquipment(def) ? (eq ? [h('div', { class: 'small muted' }, `Comparado com ${itemName(eq)}:`), ...compareList(itemStats(ITEMS[eq.id], eq.lvl), itemStats(def, 0))] : statList(def, 0)) : null,
      h('h4', null, 'Custo'), costList(p, s.cost),
      s.reasons.length ? h('div', { class: 'bad small' }, s.reasons.join(' ')) : h('div', { class: 'good small' }, 'Requisitos atendidos.'),
      h('div', { class: 'row' }, btn('Forjar…', () => {
        const s2 = recipeStatus(p, rid);
        if (!s2.ok) { audio.play('deny'); ui.toast(s2.reasons[0], 'warn'); return; }
        confirmScreen(ui, `Forjar ${def.name}${s2.qty > 1 ? ' ×' + s2.qty : ''}? Os materiais abaixo serão consumidos:`, () => {
          const r = craft(p, rid);
          if (r.ok) { audio.play('craft'); ui.toast(`Forjado: ${def.name}`, 'loot'); g.saveNow(true); } else { audio.play('deny'); ui.toast((r.reasons || ['Falhou.'])[0], 'warn'); }
          rebuild();
        }, { details: costList(p, s2.cost) });
      }, { key: 'docraft', disabled: !s.ok })));
  };

  const upgradePanel = (inst) => {
    const s = upgradeStatus(p, inst.uid, cap), def = ITEMS[inst.id];
    return h('div', { class: 'panel detail' },
      h('div', { class: 'dname', style: { color: rarityColor(def) } }, img(itemIcon(inst.id)), itemName(inst)),
      s.maxed ? h('div', { class: 'good' }, 'Nível máximo atingido.') : [
        h('div', { class: 'small muted' }, `+${s.from} → +${s.to} (cada nível: +12% dos atributos)`),
        ...compareList(s.before, s.after),
        h('h4', null, 'Custo'), costList(p, s.cost || {}),
        s.reasons?.length ? h('div', { class: 'bad small' }, s.reasons.join(' ')) : h('div', { class: 'good small' }, 'Requisitos atendidos.'),
        h('div', { class: 'row' }, btn('Melhorar…', () => {
          const s2 = upgradeStatus(p, inst.uid, cap);
          if (!s2.ok) { audio.play('deny'); ui.toast(s2.reasons[0], 'warn'); return; }
          confirmScreen(ui, `Melhorar ${itemName(inst)} para +${s2.to}? Serão consumidos:`, () => {
            const r = upgrade(p, inst.uid, cap);
            if (r.ok) { audio.play('craft'); ui.toast(`${itemName(inst)} melhorado!`, 'loot'); g.player.refreshStats(); g.saveNow(true); } else { audio.play('deny'); ui.toast(r.reasons[0], 'warn'); }
            rebuild();
          }, { details: costList(p, s2.cost) });
        }, { key: 'doup', disabled: !s.ok }))]);
  };

  const build = () => {
    const detail = h('div', { class: 'detailwrap' }, h('div', { class: 'panel detail muted' }, 'Selecione uma opção.'));
    let list;
    if (st.tab === 'craft') {
      list = Object.keys(RECIPES).filter((rid) => shop.recipes.includes(rid) && recipeVisible(p, rid)).map((rid) => {
        const s = recipeStatus(p, rid), def = s.def;
        const b = h('button', { class: 'row-item' + (s.locked ? ' unusable' : '') + (s.ok ? ' can' : ''), nav: true, 'data-key': 'r_' + rid },
          img(itemIcon(RECIPES[rid].result)), h('b', { style: { color: rarityColor(def) } }, def.name + (s.qty > 1 ? ` ×${s.qty}` : '')), h('span', { class: 'sl' }, s.locked ? 'bloqueado' : s.ok ? 'pronto' : 'faltam itens'));
        b._onFocus = () => detail.replaceChildren(recipePanel(rid));
        b.onclick = () => { b._onFocus(); const d = detail.querySelector('[data-key="docraft"]'); if (d && !d.disabled) ui.focus(d); };
        return b;
      });
    } else if (st.tab === 'upgrade') {
      const eqs = p.items.filter((i) => isEquipment(ITEMS[i.id]) && canClassUse(ITEMS[i.id], p.classId)).sort((a, b) => (isEquipped(p, b.uid) - isEquipped(p, a.uid)));
      list = eqs.map((inst) => {
        const b = h('button', { class: 'row-item' + (isEquipped(p, inst.uid) ? ' equipped' : ''), nav: true, 'data-key': 'u_' + inst.uid },
          img(itemIcon(inst.id)), h('b', { style: { color: rarityColor(ITEMS[inst.id]) } }, itemName(inst)), h('span', { class: 'sl' }, SLOTS[ITEMS[inst.id].slot]), isEquipped(p, inst.uid) ? h('i', { class: 'badge' }, 'E') : null);
        b._onFocus = () => detail.replaceChildren(upgradePanel(inst));
        b.onclick = () => { b._onFocus(); const d = detail.querySelector('[data-key="doup"]'); if (d && !d.disabled) ui.focus(d); };
        return b;
      });
    } else {
      const show = (e) => detail.replaceChildren(stockDetail(p, e));
      list = shopStock(p, smithId).map((e) => buyRow(ui, p, smithId, e, rebuild, show));
    }
    return h('div', { class: 'modal big forge' },
      h('div', { class: 'tabs' }, h('div', { class: 'shopname' }, shop.name, h('small', null, ' — ' + shop.title)),
        [['craft', 'Forjar'], ['upgrade', `Melhorar (até +${cap})`], ['buy', 'Comprar']].map(([id, label]) => h('button', { class: 'tab' + (st.tab === id ? ' on' : ''), nav: true, 'data-key': 'tab_' + id, onclick: () => { st.tab = id; rebuild(); } }, label)),
        h('div', { class: 'gold' }, img(goldIcon()), String(p.gold))),
      h('div', { class: 'matsline' }, MATERIAL_ORDER.map((m) => h('span', { title: MATERIALS[m].name }, img(matIcon(m)), String(p.materials[m] || 0)))),
      h('div', { class: 'cols2w' }, h('div', { class: 'panel list' }, h('div', { class: 'scroll' }, list.length ? list : h('div', { class: 'muted' }, 'Nada disponível.'))), detail),
      h('div', { class: 'row' }, btn('Sair', () => ui.close('forge'), { key: 'close' })));
  };
  ui.rerender(entry, build);
}

// ====================================================================== Trem
export function travelScreen(ui) {
  const g = ui.game, p = g.profile;
  const cur = g.world?.area.region;
  const rows = REGION_ORDER.map((id) => {
    const r = REGIONS[id];
    const unlocked = !!p.stations[id];
    let status, can = false;
    if (id === cur) status = 'Você está aqui';
    else if (!r.built) status = 'Trilhos ainda em reconstrução (região das próximas fases)';
    else if (!unlocked) status = 'Estação bloqueada — avance na história';
    else { status = 'Embarcar'; can = true; }
    return h('button', { class: 'row-item trv' + (can ? ' can' : ' unusable'), nav: true, 'data-key': 'r_' + id, onclick: () => {
      if (!can) { audio.play('deny'); ui.toast(status, 'warn'); return; }
      confirmScreen(ui, `Viajar para ${r.station.name}, ${r.name}?`, () => g.travelByTrain(id));
    } }, h('b', null, `${r.order}. ${r.name}`), h('span', { class: 'sl' }, `Nível ${r.level}`), h('div', { class: 'small muted' }, status));
  });
  const el = h('div', { class: 'modal travel' }, h('h2', null, 'Linha Velada — Estações'),
    h('p', { class: 'muted small' }, 'O trem só alcança estações cujo Âmago foi recuperado. Viagens rápidas entre estações liberadas são gratuitas.'),
    h('div', { class: 'scroll' }, rows), h('div', { class: 'row' }, btn('Fechar', () => ui.close('travel'), { key: 'close' })));
  ui.push('travel', el);
}

// ====================================================================== Morte / vitória
const DEATH_LINES = ['O mar não devolve os fracos. Mas às vezes devolve os teimosos.', 'A lanterna ainda queima. Volte.', 'Juramentos não morrem tão fácil.'];
export function deathScreen(ui) {
  const g = ui.game;
  const el = h('div', { class: 'death' }, h('h1', null, 'Você caiu'), h('p', null, DEATH_LINES[Math.floor(Math.random() * DEATH_LINES.length)]),
    h('p', { class: 'muted small' }, 'Você mantém ouro, materiais, itens e experiência. Os inimigos retornam.'),
    h('div', { class: 'menu' }, btn('Renascer na última lanterna', () => g.respawn(), { key: 'respawn' }),
      btn('Voltar ao título', () => { g.world = null; g.player = null; ui.hideBossBar(); titleScreen(ui); })));
  ui.push('death', el, { onBack: () => {}, cls: 'red' });
}

export function victoryScreen(ui, def, r) {
  const items = [];
  if (r.xp) items.push(`+${r.xp} XP`);
  if (r.gold) items.push(`+${r.gold} ouro`);
  for (const [m, n] of Object.entries(r.mats || {})) items.push(`+${n} ${MATERIALS[m].name}`);
  for (const it of r.items || []) items.push(it);
  const close = () => { ui.close('victory'); const cb = ui.onVictoryClosed; ui.onVictoryClosed = null; cb?.(); };
  const el = h('div', { class: 'victory' }, h('div', { class: 'vsub' }, 'Guardião derrotado'), h('h1', null, def.name), h('div', { class: 'vtitle' }, def.title),
    h('ul', null, items.map((t) => h('li', null, t))),
    r.skill ? h('div', { class: 'newskill' }, `Nova habilidade desbloqueada: ${r.skill}`) : null,
    h('div', { class: 'menu' }, btn('Continuar', close, { key: 'ok' })));
  ui.push('victory', el, { onBack: close, cls: 'gold' });
}

// ====================================================================== Exportar / importar
export function exportScreen(ui) {
  const code = exportCode(ui.game.profile);
  const ta = h('textarea', { class: 'code', readonly: true, rows: 6 }, code);
  const el = h('div', { class: 'modal' }, h('h2', null, 'Exportar save'),
    h('p', { class: 'small' }, 'Guarde este código para continuar em outro navegador (Título → Importar save).'), ta,
    h('div', { class: 'row' }, btn('Copiar', () => {
      ta.select();
      const done = () => ui.toast('Código copiado.', 'good');
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(code).then(done, () => { try { document.execCommand('copy'); done(); } catch { ui.toast('Selecione e copie manualmente (Ctrl+C).', 'warn'); } });
      else { try { document.execCommand('copy'); done(); } catch { ui.toast('Selecione e copie manualmente (Ctrl+C).', 'warn'); } }
    }), btn('Fechar', () => ui.close('export'), { key: 'close' })));
  ui.push('export', el);
}

export function importScreen(ui) {
  const g = ui.game;
  const ta = h('textarea', { class: 'code', rows: 6, placeholder: 'Cole aqui o código exportado…' });
  const el = h('div', { class: 'modal' }, h('h2', null, 'Importar save'),
    h('p', { class: 'small' }, 'O save importado substitui o atual. O código é validado antes de carregar.'), ta,
    h('div', { class: 'row' }, btn('Carregar', () => {
      const r = importCode(ta.value || '', { validCheckpoint });
      if (!r.profile) { audio.play('deny'); ui.toast(r.warnings?.[0] || 'Código inválido.', 'warn'); return; }
      confirmScreen(ui, `Carregar ${CLASSES[r.profile.classId].name} nível ${r.profile.level}? O save atual será substituído.`, () => {
        ta.blur();
        g.startFromProfile(r.profile);
        g.saveNow();
      }, { danger: true });
    }, { key: 'load' }), btn('Fechar', () => { ta.blur(); ui.close('import'); }, { key: 'close' })));
  ui.push('import', el);
}

