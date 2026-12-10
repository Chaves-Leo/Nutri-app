// Telas: título, classe, introdução, pausa, configurações, menu (equipamento/itens/talentos/missões),
// loja, forja, trem, morte, vitória, confirmação, exportar/importar save.
import { h, img, fmtStat, rarityColor, itemName, itemTypeLabel, costList } from './dom.js';
import { itemIcon, matIcon, goldIcon, skillIcon, statIcon, uiIcon } from './icons.js';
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
import { findInst, equip, unequip, isEquipped, countItem, removeItem, INV_LIMIT, equipVisuals } from '../systems/inventory.js';
import { talentStatus, learnTalent, talentPoints, xpToNext } from '../systems/progression.js';
import { activeQuests } from '../systems/quests.js';
import { shopStock, buy, canSell, sell } from '../systems/shop.js';
import { recipeVisible, recipeStatus, craft, upgradeStatus, upgrade } from '../systems/crafting.js';
import { exportCode, importCode, deleteSave } from '../systems/save.js';
import { validCheckpoint, AREAS } from '../world/areas/index.js';
import { renderWorldMap, REGION_POS, AREA_POS, MAP_W, MAP_H } from './worldmap.js';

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
const ibtn = (icon, label, onclick, o = {}) => btn([img(uiIcon(icon), 'ico ui'), h('span', null, label)], onclick, o);
export function pauseScreen(ui) {
  const g = ui.game, p = g.profile, c = CLASSES[p.classId];
  const pl = g.player;
  const card = h('div', { class: 'pcard' },
    h('div', { class: 'pedestal' }, portrait(g, 3)),
    h('div', { class: 'pc-name' }, c.name), h('div', { class: 'pc-sub' }, c.title),
    h('div', { class: 'pc-lvl' }, h('span', { class: 'lvlbadge' }, String(p.level)), xpBar(p)),
    pl ? h('div', { class: 'minibar hp' }, h('div', { class: 'fill', style: { width: Math.round(100 * pl.hp / pl.maxHp) + '%' } }), h('span', null, `${Math.ceil(pl.hp)} / ${pl.maxHp}`)) : null,
    h('div', { class: 'chips' },
      h('span', { title: 'Tempo de jogo' }, img(uiIcon('hourglass')), fmtTime(p.stats.playTime)),
      h('span', { title: 'Abates' }, img(uiIcon('swords')), String(p.stats.kills)),
      h('span', { title: 'Mortes' }, img(uiIcon('skull')), String(p.stats.deaths))));
  const el = h('div', { class: 'modal pause' }, h('h2', null, 'Pausa'),
    h('div', { class: 'pausegrid' }, card,
      h('div', { class: 'menu icons' },
        ibtn('play', 'Continuar', () => ui.close('pause'), { key: 'resume', cls: 'primary' }),
        ibtn('bag', 'Personagem', () => { ui.close('pause', true); menuScreen(ui, 'inv'); }),
        ibtn('map', 'Mapa e missões', () => { ui.close('pause', true); menuScreen(ui, 'map'); }),
        ibtn('gear', 'Configurações', () => settingsScreen(ui)),
        ibtn('pad', 'Controles', () => controlsScreen(ui)),
        ibtn('export', 'Exportar save', () => { g.saveNow(true); exportScreen(ui); }),
        ibtn('door', 'Salvar e sair', () => confirmScreen(ui, 'O jogo continua da última lanterna acesa. Voltar ao título?', () => { g.saveNow(true); g.world = null; g.player = null; ui.hideBossBar(); titleScreen(ui); })))));
  ui.push('pause', el);
}

// Retrato animado do personagem (quadros "idle" recortados e ampliados).
function portrait(g, scale = 3) {
  const p = g.profile;
  const c = h('canvas', { class: 'portrait' });
  let sp;
  try { sp = g.player?.sprite || getSprite(classSpriteSpec(p.classId, equipVisuals(p))); } catch { return c; }
  const frames = sp.anims.idle.frames.map((f) => f.img);
  if (!sp._bbox) {
    let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0;
    for (const fr of frames) {
      const d = fr.getContext('2d').getImageData(0, 0, fr.width, fr.height).data;
      for (let y = 0; y < fr.height; y++) for (let x = 0; x < fr.width; x++) if (d[(y * fr.width + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    sp._bbox = [x0 - 1, y0 - 1, x1 - x0 + 3, y1 - y0 + 3];
  }
  const [bx, by, bw, bh] = sp._bbox;
  c.width = bw * scale; c.height = bh * scale;
  const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
  let i = 0, seen = false;
  const draw = () => { ctx.clearRect(0, 0, c.width, c.height); ctx.drawImage(frames[i % frames.length], bx, by, bw, bh, 0, 0, bw * scale, bh * scale); };
  draw();
  const fps = sp.anims.idle.fps || 6;
  const timer = setInterval(() => {
    if (c.isConnected) seen = true; else if (seen) { clearInterval(timer); return; }
    i++; draw();
  }, 1000 / fps);
  return c;
}

function xpBar(p) {
  const need = xpToNext(p.level);
  return h('div', { class: 'minibar xp', title: `XP ${p.xp} / ${need}` }, h('div', { class: 'fill', style: { width: Math.min(100, Math.round(100 * p.xp / need)) + '%' } }), h('span', null, `XP ${p.xp} / ${need}`));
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
      toggle('perf', 'Modo desempenho (PCs mais fracos)'),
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
const TABS = [['inv', 'Personagem'], ['talents', 'Talentos'], ['quests', 'Missões'], ['map', 'Mapa']];
const TAB_ALIAS = { equip: 'inv', items: 'inv' };

export function menuScreen(ui, tab = 'inv') {
  const g = ui.game;
  const st = { tab: TAB_ALIAS[tab] || tab, sel: null };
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
      h('div', { class: 'tabhint' }, `${input.label('block')} / ${input.label('heavy')}`),
      h('div', { class: 'gold' }, img(goldIcon()), String(p.gold)),
      h('button', { class: 'xbtn', nav: true, 'data-key': 'close', title: 'Fechar', onclick: () => { audio.play('cancel'); ui.close('menu'); } }, '✕'));
    const body = st.tab === 'inv' ? invTab(ui, rebuild, st) : st.tab === 'talents' ? talentsTab(ui, rebuild) : st.tab === 'map' ? mapTab(ui) : questsTab(ui);
    return h('div', { class: 'modal big menu' }, header, body);
  };
  ui.rerender(entry, build);
  const tabBtn = entry.el.querySelector(`[data-key="tab_${st.tab}"]`);
  if (tabBtn) ui.focus(tabBtn, false);
}

const STAT_ORDER = ['maxHp', 'atk', 'mag', 'def', 'crit', 'critDmg', 'spd', 'resMax'];
const pct = (v) => Math.round(v * 100) + '%';
function statChips(p) {
  const s = computeStats(p), c = CLASSES[p.classId];
  const val = { maxHp: s.maxHp, atk: s.atk, mag: s.mag, def: s.def, crit: pct(s.crit), critDmg: pct(s.critDmg), spd: pct(s.spd), resMax: s.resMax };
  const lab = { ...STAT_LABELS, maxHp: 'Vida', crit: 'Crítico', critDmg: 'Dano crít.', spd: 'Veloc.', resMax: c.resource.name };
  const chips = STAT_ORDER.map((k) => h('div', { class: 'schip', title: lab[k] }, img(statIcon(k, k === 'resMax' ? c.resource.color : undefined), 'ico st'), h('b', null, String(val[k])), h('span', null, lab[k])));
  if (s.effects.thorns) chips.push(h('div', { class: 'schip fx', title: 'Devolve dano corpo a corpo' }, h('b', null, pct(s.effects.thorns)), h('span', null, 'Espinhos')));
  if (s.effects.burnChance) chips.push(h('div', { class: 'schip fx', title: 'Chance de queimar ao acertar' }, h('b', null, pct(s.effects.burnChance)), h('span', null, 'Queimar')));
  return h('div', { class: 'schips' }, chips);
}

// Atributos com ícone; com "base" mostra a diferença para o equipado.
function statRows(cur, base, resColor) {
  const keys = [...new Set([...Object.keys(base || {}), ...Object.keys(cur)])];
  if (!keys.length) return [];
  return h('div', { class: 'srows' }, keys.map((k) => {
    const v = cur[k] || 0, d = base ? +(v - (base[k] || 0)).toFixed(3) : 0;
    return h('div', { class: 'srow' }, img(statIcon(k, k === 'resMax' ? resColor : undefined), 'ico st'), h('span', null, STAT_LABELS[k] || k), h('b', null, fmtStat(k, v)),
      base ? (d ? h('i', { class: d > 0 ? 'up' : 'down' }, (d > 0 ? '▲' : '▼') + fmtStat(k, Math.abs(d)).replace('+', '')) : h('i', { class: 'same' }, '=')) : null);
  }));
}

function detailPanel(p, inst, actions = [], hint = '') {
  if (!inst) return h('div', { class: 'panel detail empty' }, h('div', { class: 'muted' }, 'Passe o cursor sobre um item.'));
  const def = ITEMS[inst.id], rc = rarityColor(def);
  const resColor = CLASSES[p.classId].resource.color;
  const parts = [h('div', { class: 'dhead' }, h('div', { class: 'bigslot', style: { '--rc': rc } }, img(itemIcon(inst.id), 'ico big')),
    h('div', null, h('div', { class: 'dtitle', style: { color: rc } }, itemName(inst)),
      h('div', { class: 'dtags' }, h('span', { style: { color: rc } }, RARITY[def.rarity]?.name || ''), h('span', null, itemTypeLabel(def)), inst.qty > 1 ? h('span', null, '×' + inst.qty) : null)))];
  if (def.desc) parts.push(h('p', { class: 'desc' }, def.desc));
  if (isEquipment(def)) {
    const eqUid = p.equipment[def.slot], eq = eqUid && eqUid !== inst.uid ? findInst(p, eqUid) : null;
    if (eq) parts.push(h('div', { class: 'cmpnote' }, 'vs. ', h('b', { style: { color: rarityColor(ITEMS[eq.id]) } }, itemName(eq))));
    parts.push(statRows(itemStats(def, inst.lvl), eq ? itemStats(ITEMS[eq.id], eq.lvl) : null, resColor));
    if (def.effects?.thorns) parts.push(h('div', { class: 'small good' }, `Devolve ${pct(def.effects.thorns)} do dano corpo a corpo.`));
    if (def.effects?.burnChance) parts.push(h('div', { class: 'small good' }, `${pct(def.effects.burnChance)} de chance de queimar.`));
    if (def.classes) parts.push(h('div', { class: 'small ' + (canClassUse(def, p.classId) ? 'muted' : 'bad') }, (canClassUse(def, p.classId) ? 'Classe: ' : 'Só para: ') + def.classes.map((c) => CLASSES[c].name).join(', ')));
  } else if (def.use?.heal) parts.push(h('div', { class: 'small good' }, `Cura ${pct(def.use.heal)} da vida${def.use.regen ? ` + regeneração por ${def.use.regen} s` : ''}.`));
  return h('div', { class: 'panel detail' }, h('div', { class: 'dbody' }, parts),
    actions.length ? h('div', { class: 'dacts' }, actions) : null, hint ? h('div', { class: 'dhint' }, hint) : null);
}

const itemDetail = (p, inst, actions = []) => detailPanel(p, inst, actions);

function itemHead(id, name) {
  const def = ITEMS[id], rc = rarityColor(def);
  return h('div', { class: 'dhead' }, h('div', { class: 'bigslot', style: { '--rc': rc } }, img(itemIcon(id), 'ico big')),
    h('div', null, h('div', { class: 'dtitle', style: { color: rc } }, name), h('div', { class: 'dtags' }, h('span', { style: { color: rc } }, RARITY[def.rarity]?.name || ''), h('span', null, itemTypeLabel(def)))));
}

function matDetail(p, m) {
  const d = m === 'gold' ? { name: 'Ouro', color: '#ffd040', desc: 'Moeda de comércio: compras, vendas e taxas do ferreiro.', rarity: 'moeda' } : MATERIALS[m];
  const have = m === 'gold' ? p.gold : p.materials[m] || 0;
  return h('div', { class: 'panel detail' }, h('div', { class: 'dbody' },
    h('div', { class: 'dhead' }, h('div', { class: 'bigslot', style: { '--rc': d.color } }, img(m === 'gold' ? goldIcon() : matIcon(m), 'ico big')),
      h('div', null, h('div', { class: 'dtitle', style: { color: d.color } }, d.name), h('div', { class: 'dtags' }, h('span', null, d.rarity[0].toUpperCase() + d.rarity.slice(1)), h('span', null, m === 'gold' ? String(have) : `${have} / ${d.cap}`)))),
    h('p', { class: 'desc' }, d.desc),
    m !== 'gold' ? h('div', { class: 'capbar' }, h('div', { class: 'fill', style: { width: Math.min(100, 100 * have / d.cap) + '%', background: d.color } })) : null));
}

// Aba Personagem: boneco com equipamento + mochila em grade + materiais.
function invTab(ui, rebuild, st) {
  const g = ui.game, p = g.profile, c = CLASSES[p.classId];
  const detail = h('div', { class: 'detailwrap' });
  const show = (node) => detail.replaceChildren(node);
  const doEquip = (inst) => {
    const def = ITEMS[inst.id];
    if (isEquipped(p, inst.uid)) {
      if (def.slot === 'weapon') { audio.play('deny'); ui.toast('A arma não pode ficar vazia.', 'warn'); return; }
      unequip(p, def.slot);
    } else {
      const r = equip(p, inst.uid);
      if (!r.ok) { audio.play('deny'); ui.toast(r.reason || 'Não foi possível equipar.', 'warn'); return; }
    }
    audio.play('confirm');
    g.player?.refreshStats();
    rebuild();
  };
  const useItem = (inst) => {
    const def = ITEMS[inst.id], pl = g.player;
    if (!pl) return;
    if (pl.hp >= pl.maxHp) { audio.play('deny'); ui.toast('Vida cheia.', 'warn'); return; }
    removeItem(p, inst.uid, 1); pl.heal(pl.maxHp * def.use.heal); if (def.use.regen) pl.regenBuff = { t: def.use.regen };
    audio.play('heal'); rebuild();
  };
  const itemActions = (inst) => {
    const def = ITEMS[inst.id];
    if (!def.use?.heal) return [];
    return [btn('Usar', () => useItem(inst), { key: 'use', cls: 'sm' }),
      btn(p.quick === inst.id ? 'No atalho ✓' : `Atalho (${input.label('potion')})`, () => { p.quick = inst.id; audio.play('confirm'); rebuild(); }, { key: 'quick', cls: 'sm', sound: false })];
  };
  const hintFor = (inst) => {
    const def = ITEMS[inst.id];
    if (isEquipment(def)) return isEquipped(p, inst.uid) ? (def.slot === 'weapon' ? 'Equipado' : 'Confirmar: desequipar') : canClassUse(def, p.classId) ? 'Confirmar: equipar' : '';
    return def.use?.heal ? 'Confirmar: escolher ação' : '';
  };
  const tile = (inst, key, onclick, extraCls = '') => {
    const def = ITEMS[inst.id];
    const b = h('button', { class: 'tile ' + extraCls + (isEquipment(def) && !canClassUse(def, p.classId) ? ' unusable' : ''), nav: true, 'data-key': key, style: { '--rc': rarityColor(def) }, onclick },
      img(itemIcon(inst.id), 'ico big'),
      isEquipped(p, inst.uid) && !extraCls.includes('eqslot') ? h('i', { class: 'tb-e' }, 'E') : null,
      inst.lvl ? h('i', { class: 'tb-lvl' }, '+' + inst.lvl) : null,
      inst.qty > 1 ? h('i', { class: 'tb-qty' }, String(inst.qty)) : null,
      p.quick === inst.id ? h('i', { class: 'tb-q' }, input.label('potion')) : null);
    b._onFocus = () => { st.sel = key; show(detailPanel(p, inst, [], hintFor(inst))); };
    return b;
  };

  // ---- boneco
  const slotEl = (slot) => {
    const uid = p.equipment[slot], inst = uid ? findInst(p, uid) : null;
    if (!inst) {
      const b = h('button', { class: 'tile eqslot empty', nav: true, 'data-key': 'slot_' + slot, title: SLOTS[slot] }, h('span', { class: 'ghost' }, '◇'));
      b._onFocus = () => show(h('div', { class: 'panel detail empty' }, h('div', { class: 'muted' }, `${SLOTS[slot]}: vazio. Escolha um item da mochila.`)));
      return h('div', { class: 'eqwrap' }, b, h('div', { class: 'eqlab' }, SLOTS[slot]));
    }
    return h('div', { class: 'eqwrap' }, tile(inst, 'slot_' + slot, () => doEquip(inst), 'eqslot'), h('div', { class: 'eqlab' }, SLOTS[slot]));
  };
  const doll = h('div', { class: 'panel doll' },
    h('div', { class: 'dollhead' }, h('span', { class: 'lvlbadge' }, String(p.level)), h('div', null, h('b', null, c.name), h('div', { class: 'small muted' }, c.title))),
    xpBar(p),
    h('div', { class: 'dollfig' }, h('div', { class: 'eqcol' }, slotEl('weapon'), slotEl('trinket')), h('div', { class: 'pedestal' }, portrait(g, 4)), h('div', { class: 'eqcol' }, slotEl('helmet'), slotEl('armor'))),
    statChips(p));

  // ---- mochila
  const items = [...p.items].sort((a, b) => {
    const da = ITEMS[a.id], db = ITEMS[b.id];
    const oa = isEquipment(da) ? 0 : da.type === 'consumable' ? 1 : 2, ob = isEquipment(db) ? 0 : db.type === 'consumable' ? 1 : 2;
    return oa - ob || (oa === 0 ? (da.slot > db.slot ? 1 : da.slot < db.slot ? -1 : 0) || (db.tier || 0) - (da.tier || 0) : 0);
  });
  const tiles = items.map((inst) => {
    const def = ITEMS[inst.id];
    const key = 'inv_' + inst.uid;
    if (isEquipment(def)) return tile(inst, key, () => doEquip(inst), isEquipped(p, inst.uid) ? 'on' : '');
    return tile(inst, key, () => {
      const acts = itemActions(inst);
      show(detailPanel(p, inst, acts, ''));
      const first = detail.querySelector('[data-nav]');
      if (first) ui.focus(first, false);
    });
  });
  const cols = 6, total = Math.max(INV_LIMIT, Math.ceil(items.length / cols) * cols);
  for (let i = items.length; i < total; i++) tiles.push(h('div', { class: 'tile void' }));
  const matTile = (m) => {
    const isGold = m === 'gold', d = isGold ? null : MATERIALS[m];
    const b = h('button', { class: 'mtile', nav: true, 'data-key': 'mat_' + m, style: { '--rc': isGold ? '#ffd040' : d.color } },
      img(isGold ? goldIcon() : matIcon(m), 'ico mid'), h('b', null, String(isGold ? p.gold : p.materials[m] || 0)));
    b._onFocus = () => { st.sel = 'mat_' + m; show(matDetail(p, m)); };
    return b;
  };
  const bag = h('div', { class: 'panel bag' },
    h('div', { class: 'baghead' }, h('h3', null, 'Mochila'), h('span', { class: 'cap' + (p.items.length >= INV_LIMIT ? ' full' : '') }, `${p.items.length} / ${INV_LIMIT}`)),
    h('div', { class: 'scroll baggrid' }, tiles),
    h('div', { class: 'matstrip' }, [...MATERIAL_ORDER, 'gold'].map(matTile)));

  // detalhe inicial: o que estava selecionado, senão a arma equipada
  const selInst = st.sel?.startsWith('inv_') ? findInst(p, +st.sel.slice(4) || st.sel.slice(4)) : null;
  const wInst = p.equipment.weapon ? findInst(p, p.equipment.weapon) : null;
  if (st.sel?.startsWith('mat_')) show(matDetail(p, st.sel.slice(4)));
  else if (selInst) show(detailPanel(p, selInst, [], hintFor(selInst)));
  else show(wInst ? detailPanel(p, wInst, [], hintFor(wInst)) : detailPanel(p, null));
  return h('div', { class: 'invgrid' }, doll, bag, detail);
}

function talentsTab(ui, rebuild) {
  const g = ui.game, p = g.profile, c = CLASSES[p.classId];
  const pts = talentPoints(p);
  const detail = h('div', { class: 'detailwrap' });
  const show = (node) => detail.replaceChildren(node);
  const byId = Object.fromEntries(c.talents.map((t) => [t.id, t]));
  const pips = (r, max) => h('span', { class: 'pips' }, Array.from({ length: max }, (_, i) => h('i', { class: i < r ? 'on' : '' })));

  // habilidades
  const skillDetail = (k, s) => h('div', { class: 'panel detail' }, h('div', { class: 'dbody' },
    h('div', { class: 'dhead' }, h('div', { class: 'bigslot', style: { '--rc': p.skills[k] ? '#c8a050' : '#4a3a2a' } }, img(skillIcon(s.icon), 'ico big')),
      h('div', null, h('div', { class: 'dtitle', style: { color: '#f0d8a0' } }, s.name), h('div', { class: 'dtags' }, h('span', null, 'Tecla ' + input.label(k)), h('span', null, s.cost ? (s.costAll ? c.resource.name + ' cheia' : `${s.cost} ${c.resource.name}`) : 'Sem custo'), h('span', null, `Recarga ${s.cd}s`)))),
    h('p', { class: 'desc' }, s.desc),
    p.skills[k] ? h('div', { class: 'small good' }, 'Disponível') : h('div', { class: 'small bad' }, '🔒 Bloqueada — derrote o chefe do capítulo 1.')));
  const skills = Object.entries(c.skills).map(([k, s]) => {
    const b = h('button', { class: 'skilltile' + (p.skills[k] ? '' : ' locked'), nav: true, 'data-key': 'sk_' + k },
      img(skillIcon(s.icon), 'ico big'), h('div', null, h('b', null, s.name), h('span', { class: 'keycap' }, input.label(k))), p.skills[k] ? null : h('i', { class: 'lockico' }, '🔒'));
    b._onFocus = () => show(skillDetail(k, s));
    return b;
  });

  // árvore: cada raiz é uma coluna; descendentes descem na coluna da raiz
  const rootOf = (t) => (t.req ? rootOf(byId[t.req]) : t);
  const roots = c.talents.filter((t) => !t.req);
  const used = new Set();
  const place = {};
  for (const t of c.talents) {
    const col = roots.indexOf(rootOf(t)) + 1;
    let row = 1, x = t; while (x.req) { row++; x = byId[x.req]; }
    while (used.has(col + ':' + row)) row++;
    used.add(col + ':' + row); place[t.id] = [col, row];
  }
  const talentDetail = (t) => {
    const s = talentStatus(p, t.id), r = p.talents[t.id] || 0;
    const reqs = [];
    if (t.req) reqs.push(h('div', { class: 'small ' + (p.talents[t.req] ? 'good' : 'bad') }, `${p.talents[t.req] ? '✓' : '✗'} Requer ${byId[t.req].name}`));
    if (t.level) reqs.push(h('div', { class: 'small ' + (p.level >= t.level ? 'good' : 'bad') }, `${p.level >= t.level ? '✓' : '✗'} Nível ${t.level}`));
    return h('div', { class: 'panel detail' }, h('div', { class: 'dbody' },
      h('div', { class: 'dtitle', style: { color: '#f0d8a0', fontSize: '17px' } }, t.name), h('div', { class: 'tlrank' }, pips(r, t.max), h('span', null, `${r} / ${t.max}`)),
      h('p', { class: 'desc' }, t.desc), reqs),
      h('div', { class: 'dhint' }, r >= t.max ? 'Nível máximo' : s.ok ? 'Confirmar: aprender (1 ponto)' : s.reason));
  };
  const nodes = c.talents.map((t) => {
    const s = talentStatus(p, t.id), r = p.talents[t.id] || 0;
    const [col, row] = place[t.id];
    const state = r >= t.max ? 'maxed' : r > 0 ? 'some' : s.ok ? 'can' : (t.req && !p.talents[t.req]) || (t.level && p.level < t.level) ? 'locked' : 'idle';
    const b = h('button', { class: 'tnode ' + state + (t.req ? ' child' + (p.talents[t.req] ? ' linked' : '') : ''), nav: true, 'data-key': 'tal_' + t.id, style: { gridColumn: col, gridRow: row }, onclick: () => {
      if (!s.ok) { audio.play('deny'); ui.toast(s.reason, 'warn'); return; }
      confirmScreen(ui, `Aprender "${t.name}" (${r + 1}/${t.max})? Pontos de talento não podem ser redistribuídos.`, () => { learnTalent(p, t.id); g.player?.refreshStats(); audio.play('levelup'); rebuild(); });
    } }, h('b', null, t.name), pips(r, t.max), state === 'locked' ? h('i', { class: 'lockico' }, '🔒') : null);
    b._onFocus = () => show(talentDetail(t));
    return b;
  });
  const dodge = { roll: 'Rolamento', blink: 'Teleporte', dash: 'Dash' }[c.dodge.type];
  const defense = c.block ? (c.block.type === 'shield' ? 'Escudo + aparar' : 'Barreira (mana)') : 'Sem bloqueio';
  show(h('div', { class: 'panel detail empty' }, h('div', { class: 'muted' }, 'Passe o cursor sobre uma habilidade ou talento.')));
  return h('div', { class: 'talgrid' },
    h('div', { class: 'panel tpanel' },
      h('div', { class: 'skillstrip' }, skills),
      h('div', { class: 'tbar' }, h('span', { class: 'points' + (pts ? ' have' : '') }, pts ? `✦ ${pts} ponto${pts > 1 ? 's' : ''} para gastar` : 'Sem pontos — ganhe níveis'), h('span', { class: 'small muted' }, `Defesa: ${defense} · Esquiva: ${dodge}`)),
      h('div', { class: 'ttree', style: { gridTemplateColumns: `repeat(${roots.length}, 1fr)` } }, nodes)),
    detail);
}

const STATE_TXT = { done: 'Guardião derrotado', here: 'Você está aqui', wip: 'Ainda não alcançado', open: 'Estação liberada', locked: 'Ainda não alcançado' };
function regionState(g, id) {
  const p = g.profile, r = REGIONS[id];
  if (id === g.world?.area.region) return 'here';
  if (p.flags['boss_' + (r.bossId || '')]) return 'done';
  if (!r.built) return 'wip';
  return p.stations[id] ? 'open' : 'locked';
}

function questsTab(ui) {
  const g = ui.game, p = g.profile;
  const qs = activeQuests(p);
  const card = (q) => {
    const st = q.def.stages[q.stage];
    let prog = null;
    if (!q.done && st?.obj?.type === 'kill') prog = [q.progress, st.obj.qty];
    if (!q.done && st?.obj?.type === 'deliver') prog = [Math.min(p.materials[st.obj.mat] || 0, st.obj.qty), st.obj.qty];
    const steps = q.def.stages.length;
    return h('div', { class: 'qcard' + (q.done ? ' done' : '') + (q.def.main ? ' main' : '') },
      h('div', { class: 'qtop' }, h('b', null, (q.def.main ? '★ ' : '') + q.def.name), h('span', { class: 'qstep' }, q.done ? 'Concluída ✓' : `Etapa ${q.stage + 1}/${steps}`)),
      !q.done && st ? h('div', { class: 'qtext' }, st.text) : null,
      h('div', { class: 'qpips' }, Array.from({ length: steps }, (_, i) => h('i', { class: q.done || i < q.stage ? 'on' : i === q.stage ? 'cur' : '' }))),
      prog ? h('div', { class: 'minibar xp' }, h('div', { class: 'fill', style: { width: Math.round(100 * prog[0] / prog[1]) + '%' } }), h('span', null, `${prog[0]} / ${prog[1]}`)) : null);
  };
  const active = qs.filter((q) => !q.done), done = qs.filter((q) => q.done);
  return h('div', { class: 'cols2' },
    h('div', { class: 'panel' }, h('h3', null, 'Em andamento'), h('div', { class: 'scroll', nav: true, 'data-key': 'qscroll', tabindex: -1 }, active.length ? active.map(card) : h('div', { class: 'muted' }, 'Nenhuma missão ativa. Converse com as pessoas do porto.'))),
    h('div', { class: 'panel' }, h('h3', null, 'Concluídas'), h('div', { class: 'scroll' }, done.length ? done.map(card) : h('div', { class: 'muted' }, 'Nenhuma ainda.')),
      h('div', { class: 'chips' }, h('span', null, img(uiIcon('hourglass')), fmtTime(p.stats.playTime)), h('span', null, img(uiIcon('swords')), String(p.stats.kills) + ' abates'), h('span', null, img(uiIcon('skull')), String(p.stats.deaths) + ' mortes'))));
}

function mapTab(ui) {
  const g = ui.game, p = g.profile;
  const state = Object.fromEntries(REGION_ORDER.map((id) => [id, regionState(g, id)]));
  const src = renderWorldMap(state);
  const cv = h('canvas', { class: 'mapcv', width: MAP_W, height: MAP_H });
  cv.getContext('2d').drawImage(src, 0, 0);
  const S = 2;
  const card = h('div', { class: 'mapcard' });
  const curArea = g.world?.areaId;
  const regionCard = (id) => {
    const r = REGIONS[id], stt = state[id], beaten = p.flags['boss_' + (r.bossId || '')];
    const hidden = stt === 'locked' || stt === 'wip';
    const ord = Object.keys(AREA_POS), rank = (a) => (ord.indexOf(a.id) + 1 || 99);
    const areas = Object.values(AREAS).filter((a) => a.region === id && !a.interior).sort((a, b) => rank(a) - rank(b));
    return [h('div', { class: 'mc-title' }, `${r.order}. ${r.name}`),
      h('div', { class: 'dtags' }, h('span', null, 'Nível ' + r.level), h('span', { class: 'st-' + stt }, STATE_TXT[stt]), beaten && stt === 'here' ? h('span', { class: 'st-done' }, 'Guardião derrotado') : null),
      h('div', { class: 'mc-sub' }, hidden ? '???' : r.subtitle),
      h('div', { class: 'guard' + (beaten ? ' beaten' : '') }, img(uiIcon('skull'), 'ico st'), h('span', null, 'Guardião'), h('b', null, hidden ? '???' : r.boss), beaten ? h('i', null, '✓') : null),
      areas.length ? h('div', { class: 'mc-areas' }, areas.map((a) => {
        const v = p.flags['visit_' + a.id];
        return h('span', { class: (a.id === curArea ? 'cur' : v ? 'vis' : 'unk') }, img(uiIcon(a.id === curArea ? 'play' : v ? 'check' : 'lock'), 'ico'), v ? a.name : '???');
      })) : hidden ? h('div', { class: 'small muted' }, stt === 'wip' ? 'Esta região chega nos próximos capítulos.' : 'Restaure a estação para viajar até aqui.') : null];
  };
  const marks = REGION_ORDER.map((id) => {
    const P = REGION_POS[id], stt = state[id], r = REGIONS[id];
    const hidden = stt === 'locked' || stt === 'wip';
    const icon = stt === 'here' ? 'play' : stt === 'done' ? 'check' : hidden ? 'lock' : 'train';
    const b = h('button', { class: 'mapmark ' + stt, nav: true, 'data-key': 'mk_' + id, style: { left: P.x * S + 'px', top: P.y * S + 'px' } },
      h('span', { class: 'pin' }, img(uiIcon(icon), 'ico')), h('span', { class: 'mlabel' }, hidden ? '???' : r.name));
    b._onFocus = () => card.replaceChildren(...regionCard(id));
    return b;
  });
  const dots = Object.values(AREAS).filter((a) => AREA_POS[a.id] && REGION_POS[a.region]).map((a) => {
    const [dx, dy] = AREA_POS[a.id], P = REGION_POS[a.region];
    const v = p.flags['visit_' + a.id];
    return h('span', { class: 'adot ' + (a.id === curArea ? 'cur' : v ? 'vis' : 'unk'), title: v ? a.name : '???', style: { left: (P.x + dx) * S + 'px', top: (P.y + dy) * S + 'px' } }, v || a.id === curArea ? null : img(uiIcon('lock'), 'ico'));
  });
  const startId = state[g.world?.area.region] ? g.world.area.region : REGION_ORDER[0];
  card.replaceChildren(...regionCard(startId));
  return h('div', { class: 'mapwrap', style: { width: MAP_W * S + 'px', height: MAP_H * S + 'px' } }, cv, dots, marks, card,
    h('div', { class: 'maplegend' }, h('span', null, img(uiIcon('play'), 'ico'), 'Você'), h('span', null, img(uiIcon('check'), 'ico'), 'Concluída'), h('span', null, img(uiIcon('train'), 'ico'), 'Estação'), h('span', null, img(uiIcon('lock'), 'ico'), 'Não alcançada')),
    h('div', { class: 'maptitle' }, 'A Linha Velada'));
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
    const doBuy = (q) => { const r = buy(p, shopId, e.index, q); if (r.ok) { audio.play('coin'); if (e.isMat) ui.toast(`${name} ×${q} (−${e.price * q} ouro)`, 'loot', { title: 'Comprado', icon: matIcon(e.entry.mat) }); else ui.itemToast(e.entry.item, q, `Comprado · −${e.price * q} ouro`); g_refresh(ui); rebuild(); } else { audio.play('deny'); ui.toast(r.reason, 'warn'); } };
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
      itemHead(RECIPES[rid].result, def.name + (s.qty > 1 ? ` ×${s.qty}` : '')),
      h('p', { class: 'desc' }, def.desc),
      isEquipment(def) ? [eq ? h('div', { class: 'cmpnote' }, 'vs. ', h('b', { style: { color: rarityColor(ITEMS[eq.id]) } }, itemName(eq))) : null, statRows(itemStats(def, 0), eq ? itemStats(ITEMS[eq.id], eq.lvl) : null, CLASSES[p.classId].resource.color)] : null,
      h('h4', null, 'Custo'), costList(p, s.cost),
      s.reasons.length ? h('div', { class: 'bad small' }, s.reasons.join(' ')) : h('div', { class: 'good small' }, 'Requisitos atendidos.'),
      h('div', { class: 'row' }, btn('Forjar…', () => {
        const s2 = recipeStatus(p, rid);
        if (!s2.ok) { audio.play('deny'); ui.toast(s2.reasons[0], 'warn'); return; }
        confirmScreen(ui, `Forjar ${def.name}${s2.qty > 1 ? ' ×' + s2.qty : ''}? Os materiais abaixo serão consumidos:`, () => {
          const r = craft(p, rid);
          if (r.ok) { audio.play('craft'); ui.itemToast(RECIPES[rid].result, s2.qty || 1, 'Forjado'); g.saveNow(true); } else { audio.play('deny'); ui.toast((r.reasons || ['Falhou.'])[0], 'warn'); }
          rebuild();
        }, { details: costList(p, s2.cost) });
      }, { key: 'docraft', disabled: !s.ok })));
  };

  const upgradePanel = (inst) => {
    const s = upgradeStatus(p, inst.uid, cap), def = ITEMS[inst.id];
    return h('div', { class: 'panel detail' },
      itemHead(inst.id, itemName(inst)),
      s.maxed ? h('div', { class: 'good' }, 'Nível máximo atingido.') : [
        h('div', { class: 'small muted' }, `+${s.from} → +${s.to} (cada nível: +12% dos atributos)`),
        statRows(s.after, s.before, CLASSES[p.classId].resource.color),
        h('h4', null, 'Custo'), costList(p, s.cost || {}),
        s.reasons?.length ? h('div', { class: 'bad small' }, s.reasons.join(' ')) : h('div', { class: 'good small' }, 'Requisitos atendidos.'),
        h('div', { class: 'row' }, btn('Melhorar…', () => {
          const s2 = upgradeStatus(p, inst.uid, cap);
          if (!s2.ok) { audio.play('deny'); ui.toast(s2.reasons[0], 'warn'); return; }
          confirmScreen(ui, `Melhorar ${itemName(inst)} para +${s2.to}? Serão consumidos:`, () => {
            const r = upgrade(p, inst.uid, cap);
            if (r.ok) { audio.play('craft'); ui.itemToast(inst.id, 1, `Melhorado para +${inst.lvl}`); g.player.refreshStats(); g.saveNow(true); } else { audio.play('deny'); ui.toast(r.reasons[0], 'warn'); }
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

