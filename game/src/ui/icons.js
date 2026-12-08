// Ícones procedurais (pixel art) para itens, materiais e habilidades. Cacheados como data URL.
import { makeCanvas, px, thickLine, disc, outline, poly } from '../gfx/pixel.js';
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
      poly(c, [[3, 3], [6, 2], [10, 2], [13, 3], [13, 8], [11, 14], [5, 14], [3, 8]], '#5a5a66');
      px(c, 5, 4, 6, 8, rc); px(c, 7, 4, 2, 9, '#2a2a30');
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
