// Atributos finais = base da classe + crescimento por nível + equipamentos (+melhorias) + talentos.
import { CLASSES } from '../data/classes.js';
import { ITEMS } from '../data/items.js';
import { UPGRADE_BONUS } from '../data/recipes.js';
import { findInst } from './inventory.js';

export const STAT_LABELS = {
  maxHp: 'Vida', atk: 'Ataque', mag: 'Poder Mágico', def: 'Defesa', spd: 'Velocidade', crit: 'Crítico', critDmg: 'Dano Crítico', resMax: 'Recurso máx.',
};

export function itemStats(def, lvl = 0) {
  const out = {};
  for (const [k, v] of Object.entries(def.stats || {})) {
    const m = 1 + UPGRADE_BONUS * lvl;
    out[k] = Number.isInteger(v) ? Math.round(v * m) : +(v * m).toFixed(3);
  }
  return out;
}

export function talentMods(p) {
  const c = CLASSES[p.classId];
  const mods = {};
  for (const t of c.talents) {
    const r = p.talents[t.id] || 0;
    if (!r) continue;
    for (const [k, v] of Object.entries(t.mods)) mods[k] = (mods[k] || 0) + v * r;
  }
  return mods;
}

export function computeStats(p) {
  const c = CLASSES[p.classId];
  const lv = p.level - 1;
  const s = { ...c.base, resMax: c.resource.max };
  for (const [k, v] of Object.entries(c.growth)) s[k] = (s[k] || 0) + v * lv;
  const effects = {};
  for (const slot of ['weapon', 'helmet', 'armor', 'trinket']) {
    const inst = p.equipment[slot] ? findInst(p, p.equipment[slot]) : null;
    if (!inst) continue;
    const def = ITEMS[inst.id];
    for (const [k, v] of Object.entries(itemStats(def, inst.lvl))) s[k] = (s[k] || 0) + v;
    for (const [k, v] of Object.entries(def.effects || {})) effects[k] = (effects[k] || 0) + v;
  }
  const m = talentMods(p);
  s.maxHp = Math.round(s.maxHp * (1 + (m.hpPct || 0)));
  s.atk = Math.round(s.atk * (1 + (m.atkPct || 0)));
  s.mag = Math.round(s.mag);
  s.def = Math.round(s.def);
  s.crit = Math.min(0.75, s.crit + (m.crit || 0));
  s.critDmg = s.critDmg + (m.critDmg || 0);
  s.spd = s.spd + (m.spd || 0);
  s.resMax = Math.round(s.resMax + (m.resMax || 0));
  s.resRegen = c.resource.regen * (c.resource.regen > 0 ? 1 + (m.resRegen || 0) : 1);
  s.mods = m;
  s.effects = effects;
  s.power = c.base.mag > c.base.atk ? s.mag : s.atk; // atributo ofensivo principal
  return s;
}
