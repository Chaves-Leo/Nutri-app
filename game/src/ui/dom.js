// Utilitários mínimos de DOM para a interface.
import { STAT_LABELS, itemStats } from '../systems/stats.js';
import { ITEMS, MATERIALS, RARITY, SLOTS } from '../data/items.js';

export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') { for (const [sk, sv] of Object.entries(v)) { if (sk.startsWith('--')) el.style.setProperty(sk, sv); else el.style[sk] = sv; } }
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'nav') el.dataset.nav = '1';
      else if (k === 'html') el.innerHTML = v;
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    }
  }
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function img(src, cls = 'ico') { return src ? h('img', { src, class: cls, alt: '' }) : h('span', { class: cls }); }

export function fmtStat(k, v) {
  if (k === 'crit' || k === 'spd') return `${v > 0 ? '+' : ''}${Math.round(v * 100)}%`;
  if (k === 'critDmg') return `${v > 0 ? '+' : ''}${Math.round(v * 100)}%`;
  return `${v > 0 ? '+' : ''}${v}`;
}

export function statList(def, lvl = 0) {
  const st = itemStats(def, lvl);
  return Object.entries(st).map(([k, v]) => h('div', { class: 'stat' }, h('span', null, STAT_LABELS[k] || k), h('b', null, fmtStat(k, v))));
}

// Comparação entre dois conjuntos de atributos: verde = melhora, vermelho = piora.
export function compareList(a, b) {
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])];
  if (!keys.length) return [h('div', { class: 'muted' }, 'Sem atributos.')];
  return keys.map((k) => {
    const va = a[k] || 0, vb = b[k] || 0, d = +(vb - va).toFixed(3);
    return h('div', { class: 'stat' }, h('span', null, STAT_LABELS[k] || k),
      h('b', null, fmtStat(k, vb).replace('+', '')),
      d ? h('i', { class: d > 0 ? 'up' : 'down' }, (d > 0 ? '▲ ' : '▼ ') + fmtStat(k, Math.abs(d)).replace('+', '')) : h('i', { class: 'same' }, '='));
  });
}

export function rarityColor(def) { return RARITY[def.rarity]?.color || '#c8c2b4'; }
export function itemName(inst) {
  const def = ITEMS[inst.id];
  return def.name + (inst.lvl ? ` +${inst.lvl}` : '');
}
export function itemTypeLabel(def) {
  if (def.slot) return SLOTS[def.slot];
  return def.type === 'consumable' ? 'Consumível' : def.type === 'key' ? 'Item-chave' : '';
}

// Lista de custo com "tem/precisa" colorido.
export function costList(p, cost) {
  const out = [];
  for (const [k, need] of Object.entries(cost || {})) {
    if (!need) continue;
    const have = k === 'gold' ? p.gold : p.materials[k] || 0;
    const name = k === 'gold' ? 'Ouro' : MATERIALS[k].name;
    out.push(h('div', { class: 'cost ' + (have >= need ? 'ok' : 'no') }, h('span', null, name), h('b', null, `${have} / ${need}`)));
  }
  return out;
}

export function isTyping() {
  const a = document.activeElement;
  return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA');
}
