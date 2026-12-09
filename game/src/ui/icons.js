// Ícones procedurais (pixel art) para itens, materiais e habilidades. Cacheados como data URL.
import { makeCanvas, px, thickLine, disc, outline, poly, shade } from '../gfx/pixel.js';
import { ITEMS, MATERIALS, RARITY } from '../data/items.js';

const cache = new Map();

function render(key, fn, size = 16) {
  if (cache.has(key)) return cache.get(key);
  let url = '';
  try {
    const [c, ctx] = makeCanvas(size, size);
    fn(ctx, size);
    outline(c, '#0b0910');
    if (c.toDataURL) url = c.toDataURL();
    else {
      // OffscreenCanvas: copia para um canvas DOM
      const d = document.createElement('canvas'); d.width = size; d.height = size;
      d.getContext('2d').drawImage(c, 0, 0); url = d.toDataURL();
    }
  } catch { url = ''; }
  cache.set(key, url);
  return url;
}

const WEAPON_DRAW = {
  sword: (c, col) => { thickLine(c, 3, 13, 12, 4, 2, col.steel); px(c, 2, 10, 5, 2, col.guard); px(c, 2, 12, 2, 2, col.grip); },
  greatsword: (c, col) => { thickLine(c, 3, 13, 13, 3, 3, col.steel); px(c, 2, 9, 6, 2, col.guard); px(c, 1, 12, 3, 3, col.grip); },
  axe: (c, col) => { thickLine(c, 3, 14, 11, 4, 1, col.grip); poly(c, [[9, 2], [14, 5], [12, 9], [8, 5]], col.steel); },
  club: (c, col) => { thickLine(c, 3, 14, 10, 6, 2, col.grip); px(c, 8, 2, 6, 6, col.steel); },
  staff: (c, col) => { thickLine(c, 3, 14, 11, 4, 1, '#6a4a2a'); disc(c, 12, 3, 2.5, col.glow); px(c, 11, 2, 1, 1, '#ffffff'); },
  bow: (c, col) => { c.strokeStyle = col.wood; c.lineWidth = 2; c.beginPath(); c.arc(4, 8, 7, -1.2, 1.2); c.stroke(); thickLine(c, 6, 2, 6, 14, 1, '#d8d0c0'); },
  dagger: (c, col) => { thickLine(c, 2, 13, 8, 7, 1, col.steel); thickLine(c, 8, 13, 14, 7, 1, col.steel); px(c, 2, 12, 2, 2, col.grip); px(c, 8, 12, 2, 2, col.grip); },
  book: (c, col) => { px(c, 3, 3, 10, 11, col.off); px(c, 4, 4, 8, 9, '#d8d0b0'); px(c, 7, 4, 1, 9, '#8a7a5a'); disc(c, 8, 8, 1.5, col.glow); },
};

const CLASS_WEAPON = { warrior: 'sword', mage: 'staff', archer: 'bow', assassin: 'dagger' };

export function itemIcon(id) {
  const def = ITEMS[id];
  if (!def) return '';
  return render('it_' + id, (c) => {
    const rc = RARITY[def.rarity]?.color || '#c8c2b4';
    if (def.type === 'weapon') {
      const v = def.visual || {};
      let kind = v.weapon || CLASS_WEAPON[def.classes?.[0]] || 'sword';
      if (v.offhand === 'book') kind = 'book';
      const col = { steel: v.steel || '#c8ccd4', guard: '#a08040', grip: '#4a3020', glow: v.glow || '#ffb040', wood: v.wood || '#8a5a2a', off: v.offColor || '#4a3a2a' };
      (WEAPON_DRAW[kind] || WEAPON_DRAW.sword)(c, col);
    } else if (def.type === 'armor') {
      const L = def.look || {};
      const main = L.robe || L.body || '#5a5a66', acc = L.chest || rc, sh = L.shoulder;
      poly(c, [[3, 3], [6, 2], [10, 2], [13, 3], [13, 8], [11, 14], [5, 14], [3, 8]], main);
      px(c, 5, 4, 6, 8, acc); px(c, 7, 4, 2, 9, '#2a2a30'); px(c, 5, 4, 1, 3, '#ffffff40');
      if (sh) { disc(c, 3.5, 4, 2.5, sh); disc(c, 12.5, 4, 2.5, sh); }
      px(c, 5, 13, 6, 1, rc);
    } else if (def.type === 'helmet') {
      const L = def.look || {};
      if (L.head === 'hood') {
        const hood = L.hood || '#3a2a4a';
        poly(c, [[8, 1], [14, 7], [13, 14], [3, 14], [2, 7]], hood);
        disc(c, 8, 9, 3.5, '#0e0a10');
        if (L.mask) px(c, 5, 10, 6, 3, L.mask);
        px(c, 6, 8, 1, 1, L.eye || '#c8c0b0'); px(c, 9, 8, 1, 1, L.eye || '#c8c0b0');
        px(c, 6, 2, 3, 1, '#ffffff30');
      } else {
        const m = L.helm || '#8a909a';
        disc(c, 8, 8, 6, m); px(c, 2, 8, 12, 6, m);
        if (L.head === 'cap') { px(c, 2, 10, 12, 4, '#00000000'); c.clearRect(2, 10, 12, 5); px(c, 2, 9, 12, 2, shade(m, -0.35)); }
        else { px(c, 4, 8, 9, 2, '#0a0a10'); px(c, 8, 8, 1, 5, m); }
        px(c, 5, 4, 3, 1, '#ffffff60');
        if (L.plume) { disc(c, 5, 2, 2, L.plume); disc(c, 3, 3, 1.6, L.plume); }
      }
      px(c, 3, 14, 10, 1, rc);
    } else if (def.type === 'trinket') {
      c.strokeStyle = '#c8a040'; c.lineWidth = 2; c.beginPath(); c.arc(8, 9, 4, 0, Math.PI * 2); c.stroke();
      disc(c, 8, 4, 2.2, rc); thickLine(c, 3, 1, 8, 4, 1, '#8a7a5a'); thickLine(c, 13, 1, 8, 4, 1, '#8a7a5a');
    } else if (def.type === 'consumable') {
      const liquid = id === 'c_fire_flask' ? '#ff7a20' : id === 'c_resin_balm' ? '#c89a40' : id === 'c_big_potion' ? '#ff3a5a' : '#e03a3a';
      px(c, 6, 1, 4, 3, '#8a6a40'); px(c, 5, 4, 6, 2, '#a8b8c0');
      disc(c, 8, 10, id === 'c_big_potion' ? 5 : 4, '#a8b8c0'); disc(c, 8, 10, id === 'c_big_potion' ? 4 : 3, liquid); px(c, 6, 8, 1, 2, '#ffffff');
    } else if (def.type === 'key') {
      if (id.startsWith('k_amago')) { disc(c, 8, 8, 5, '#ff5a2a'); disc(c, 8, 8, 3, '#ffc060'); px(c, 7, 6, 2, 2, '#ffffff'); }
      else { disc(c, 8, 9, 4, '#d8b050'); disc(c, 8, 9, 2, '#8a6a30'); px(c, 7, 2, 2, 4, '#c8a040'); }
    }
  });
}

export function matIcon(mat) {
  const m = MATERIALS[mat];
  if (!m) return '';
  return render('mat_' + mat, (c) => {
    if (mat === 'wood') { px(c, 2, 6, 12, 5, '#7a4a24'); px(c, 2, 6, 12, 1, '#a8743c'); disc(c, 13, 8, 2.5, '#c89a60'); px(c, 3, 9, 8, 1, '#5a3418'); }
    else if (mat === 'iron') { poly(c, [[2, 12], [5, 5], [12, 4], [14, 11], [9, 14]], '#6a7078'); px(c, 5, 7, 3, 2, '#c8d0dc'); px(c, 9, 9, 2, 2, '#9aa4b0'); }
    else if (mat === 'diamond') { poly(c, [[8, 2], [14, 7], [8, 14], [2, 7]], '#4ac8d8'); poly(c, [[8, 2], [11, 7], [8, 14], [5, 7]], '#9af0ff'); px(c, 7, 4, 1, 2, '#ffffff'); }
    else { poly(c, [[8, 1], [13, 5], [12, 12], [8, 15], [4, 12], [3, 5]], '#7a3ad0'); poly(c, [[8, 3], [11, 6], [8, 12], [5, 6]], '#c890ff'); px(c, 7, 5, 2, 2, '#ffffff'); }
  });
}

export function goldIcon() {
  return render('gold', (c) => { disc(c, 6, 9, 4, '#c89a20'); disc(c, 10, 7, 4, '#ffd040'); px(c, 9, 5, 2, 1, '#fff0a0'); });
}

const SKILL_DRAW = {
  quake: (c) => { px(c, 1, 12, 14, 2, '#8a7a68'); for (let i = 0; i < 3; i++) { c.strokeStyle = '#e0d0b0'; c.lineWidth = 1; c.beginPath(); c.arc(8, 13, 3 + i * 3, Math.PI, 0); c.stroke(); } },
  bash: (c) => { poly(c, [[4, 2], [12, 2], [12, 9], [8, 14], [4, 9]], '#5a6a7a'); px(c, 7, 4, 2, 7, '#c8a040'); thickLine(c, 13, 6, 15, 6, 1, '#ffffff'); thickLine(c, 13, 9, 15, 9, 1, '#ffffff'); },
  titan: (c) => { poly(c, [[8, 1], [12, 7], [11, 14], [5, 14], [4, 7]], '#d8462a'); poly(c, [[8, 5], [10, 9], [9, 13], [7, 13], [6, 9]], '#ffc060'); },
  ice: (c) => { poly(c, [[2, 14], [12, 3], [14, 2], [13, 5], [3, 15]], '#7ad8ff'); thickLine(c, 4, 13, 12, 4, 1, '#e8faff'); },
  fire: (c) => { disc(c, 8, 9, 5, '#ff6a20'); disc(c, 8, 9, 3, '#ffd060'); for (const [x, y] of [[2, 3], [13, 3], [2, 14], [14, 13]]) px(c, x, y, 2, 2, '#ff8a2a'); },
  storm: (c) => { poly(c, [[9, 1], [4, 9], [8, 9], [6, 15], [12, 6], [8, 6]], '#e0c0ff'); },
  trap: (c) => { px(c, 1, 11, 14, 3, '#6a5a3a'); for (let i = 0; i < 4; i++) poly(c, [[2 + i * 3.5, 11], [3.5 + i * 3.5, 5], [5 + i * 3.5, 11]], '#c8c8b8'); },
  pierce: (c) => { thickLine(c, 1, 14, 14, 1, 2, '#e0c890'); poly(c, [[15, 0], [10, 2], [13, 5]], '#ffffff'); px(c, 1, 12, 3, 3, '#ff8a3a'); },
  rain: (c) => { for (let i = 0; i < 4; i++) { thickLine(c, 3 + i * 3, 2 + (i % 2) * 3, 3 + i * 3, 9 + (i % 2) * 3, 1, '#e0c890'); px(c, 2 + i * 3, 9 + (i % 2) * 3, 3, 2, '#ffffff'); } },
  step: (c) => { disc(c, 5, 9, 3, '#6a2a7a'); disc(c, 11, 7, 3, '#b070ff'); thickLine(c, 5, 9, 11, 7, 1, '#e0c0ff'); },
  veil: (c) => { disc(c, 8, 8, 6, '#3a2a4a'); disc(c, 8, 8, 4, '#6a4a8a'); px(c, 6, 7, 1, 2, '#e0c0ff'); px(c, 10, 7, 1, 2, '#e0c0ff'); },
  fan: (c) => { for (const a of [-0.5, 0, 0.5]) thickLine(c, 3, 12, 3 + Math.cos(a - 0.6) * 11, 12 + Math.sin(a - 0.6) * 11, 1, '#c8d0e0'); },
};

export function skillIcon(icon) {
  return render('sk_' + icon, (c) => {
    px(c, 0, 0, 16, 16, '#1a1620');
    (SKILL_DRAW[icon] || ((cc) => disc(cc, 8, 8, 4, '#c8c2b4')))(c);
  });
}

// Ícones de atributos (painel do personagem).
const STAT_DRAW = {
  maxHp: (c) => { disc(c, 5, 6, 3.2, '#d83a3a'); disc(c, 11, 6, 3.2, '#d83a3a'); poly(c, [[2, 7], [14, 7], [8, 14]], '#d83a3a'); px(c, 4, 4, 2, 2, '#ff9a8a'); },
  atk: (c) => { thickLine(c, 3, 13, 12, 4, 2, '#d8dce4'); px(c, 2, 10, 5, 2, '#c8a040'); px(c, 2, 12, 2, 2, '#6a4020'); px(c, 11, 3, 2, 2, '#ffffff'); },
  mag: (c) => { poly(c, [[8, 1], [10, 6], [15, 8], [10, 10], [8, 15], [6, 10], [1, 8], [6, 6]], '#b07aff'); disc(c, 8, 8, 2, '#f0e0ff'); },
  def: (c) => { poly(c, [[3, 2], [13, 2], [13, 8], [8, 14], [3, 8]], '#6a7a8a'); poly(c, [[5, 4], [11, 4], [11, 8], [8, 12], [5, 8]], '#9aaabb'); px(c, 7, 4, 2, 8, '#c8a040'); },
  crit: (c) => { c.strokeStyle = '#ffd060'; c.lineWidth = 2; c.beginPath(); c.arc(8, 8, 5, 0, Math.PI * 2); c.stroke(); px(c, 7, 1, 2, 4, '#ffd060'); px(c, 7, 11, 2, 4, '#ffd060'); px(c, 1, 7, 4, 2, '#ffd060'); px(c, 11, 7, 4, 2, '#ffd060'); px(c, 7, 7, 2, 2, '#ff4a2a'); },
  critDmg: (c) => { poly(c, [[8, 0], [10, 5], [16, 4], [11, 8], [15, 14], [8, 11], [2, 15], [5, 8], [0, 3], [6, 5]], '#ff7a2a'); disc(c, 8, 8, 2.5, '#ffe080'); },
  spd: (c) => { poly(c, [[4, 3], [9, 3], [9, 10], [14, 11], [14, 14], [4, 14]], '#8a6a4a'); px(c, 4, 12, 10, 2, '#4a3424'); thickLine(c, 0, 6, 3, 6, 1, '#e0e8f0'); thickLine(c, 0, 9, 3, 9, 1, '#e0e8f0'); },
  resMax: (c, col = '#3a7ae0') => { poly(c, [[8, 1], [13, 9], [8, 15], [3, 9]], col); disc(c, 8, 10, 4.6, col); px(c, 6, 8, 1, 3, '#ffffff'); },
};
export function statIcon(k, color) {
  return render('st_' + k + (color || ''), (c) => (STAT_DRAW[k] || STAT_DRAW.atk)(c, color));
}

// Ícones do menu de pausa.
const UI_DRAW = {
  play: (c) => poly(c, [[4, 2], [13, 8], [4, 14]], '#f0d090'),
  bag: (c) => { poly(c, [[3, 6], [13, 6], [14, 14], [2, 14]], '#8a5a34'); px(c, 3, 6, 10, 2, '#a8743c'); c.strokeStyle = '#5a3a20'; c.lineWidth = 1.5; c.beginPath(); c.arc(8, 6, 3, Math.PI, 0); c.stroke(); px(c, 7, 9, 2, 2, '#e0c060'); },
  map: (c) => { poly(c, [[1, 3], [6, 1], [10, 3], [15, 1], [15, 13], [10, 15], [6, 13], [1, 15]], '#d8c8a0'); px(c, 6, 1, 1, 12, '#a89870'); px(c, 10, 3, 1, 12, '#a89870'); px(c, 11, 6, 2, 2, '#d83a2a'); thickLine(c, 3, 11, 8, 6, 1, '#8a5a3a'); },
  gear: (c) => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; px(c, 8 + Math.cos(a) * 5.5 - 1, 8 + Math.sin(a) * 5.5 - 1, 2, 2, '#a8a8b0'); } disc(c, 8, 8, 4.5, '#a8a8b0'); disc(c, 8, 8, 2, '#1a1620'); },
  pad: (c) => { poly(c, [[2, 5], [14, 5], [15, 12], [12, 13], [10, 10], [6, 10], [4, 13], [1, 12]], '#8a8494'); px(c, 4, 7, 3, 1, '#1a1620'); px(c, 5, 6, 1, 3, '#1a1620'); px(c, 11, 6, 1, 1, '#d84a3a'); px(c, 12, 8, 1, 1, '#4ad85a'); },
  export: (c) => { px(c, 2, 7, 2, 7, '#a89880'); px(c, 2, 12, 12, 2, '#a89880'); px(c, 12, 7, 2, 7, '#a89880'); thickLine(c, 8, 10, 8, 2, 2, '#8ad0ff'); poly(c, [[4, 5], [8, 1], [12, 5]], '#8ad0ff'); },
  door: (c) => { px(c, 3, 1, 10, 14, '#4a3424'); px(c, 4, 2, 8, 13, '#7a5434'); px(c, 7, 2, 1, 13, '#5a3a24'); px(c, 10, 8, 1, 1, '#e0c060'); },
  skull: (c) => { disc(c, 8, 7, 5, '#d8d0c0'); px(c, 5, 11, 6, 3, '#d8d0c0'); px(c, 5, 6, 2, 2, '#1a1620'); px(c, 9, 6, 2, 2, '#1a1620'); px(c, 7, 12, 1, 2, '#1a1620'); },
  hourglass: (c) => { px(c, 3, 1, 10, 2, '#a07a3a'); px(c, 3, 13, 10, 2, '#a07a3a'); poly(c, [[4, 3], [12, 3], [8, 8], [12, 13], [4, 13], [8, 8]], '#c8d8e0'); poly(c, [[6, 11], [10, 11], [11, 13], [5, 13]], '#e0b860'); },
  scroll: (c) => { px(c, 3, 3, 10, 10, '#e0d0a8'); px(c, 2, 2, 12, 2, '#b89a68'); px(c, 2, 12, 12, 2, '#b89a68'); px(c, 5, 6, 6, 1, '#8a6a40'); px(c, 5, 8, 5, 1, '#8a6a40'); px(c, 5, 10, 4, 1, '#8a6a40'); },
  up: (c) => { poly(c, [[8, 1], [14, 8], [10, 8], [10, 15], [6, 15], [6, 8], [2, 8]], '#8ad0ff'); px(c, 7, 3, 2, 3, '#e8f6ff'); },
  warn: (c) => { poly(c, [[8, 1], [15, 14], [1, 14]], '#e0703a'); px(c, 7, 5, 2, 5, '#1a0a04'); px(c, 7, 11, 2, 2, '#1a0a04'); },
  flame: (c) => { poly(c, [[8, 1], [13, 8], [12, 13], [8, 15], [4, 13], [3, 8]], '#ff7a2a'); poly(c, [[8, 6], [11, 11], [8, 14], [5, 11]], '#ffd060'); },
  dot: (c) => { disc(c, 8, 8, 4, '#c8b8a0'); disc(c, 7, 7, 1.5, '#ffffff'); },
  lock: (c) => { c.strokeStyle = '#a8a0b0'; c.lineWidth = 2; c.beginPath(); c.arc(8, 7, 3.5, Math.PI, 0); c.stroke(); px(c, 4, 7, 2, 1, '#a8a0b0'); px(c, 10, 7, 2, 1, '#a8a0b0'); px(c, 3, 7, 10, 8, '#c8a040'); px(c, 3, 7, 10, 2, '#e8c860'); px(c, 7, 10, 2, 3, '#3a2a10'); },
  train: (c) => { px(c, 2, 5, 9, 6, '#6a3a2a'); px(c, 3, 6, 3, 3, '#ffd060'); px(c, 11, 3, 3, 8, '#3a3a44'); px(c, 11, 1, 3, 2, '#8a8a90'); disc(c, 5, 12, 2, '#2a2a30'); disc(c, 11, 12, 2, '#2a2a30'); px(c, 1, 11, 14, 1, '#8a7a6a'); },
  check: (c) => { thickLine(c, 3, 8, 6, 12, 2, '#7ae07a'); thickLine(c, 6, 12, 13, 3, 2, '#7ae07a'); },
  swords: (c) => { thickLine(c, 2, 2, 13, 13, 1, '#d8dce4'); thickLine(c, 13, 2, 2, 13, 1, '#d8dce4'); px(c, 3, 10, 3, 1, '#c8a040'); px(c, 10, 10, 3, 1, '#c8a040'); },
};
export function uiIcon(k) { return render('ui_' + k, (c) => (UI_DRAW[k] || UI_DRAW.play)(c)); }
