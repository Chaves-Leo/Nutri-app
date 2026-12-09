// Perfil persistente do jogador (tudo que vai para o save). Sistemas puros operam sobre ele.
import { SAVE_VERSION } from '../config.js';
import { CLASSES } from '../data/classes.js';
import { addItem, equip } from './inventory.js';

export function newProfile(classId) {
  if (!CLASSES[classId]) throw new Error('Classe inválida: ' + classId);
  const p = {
    version: SAVE_VERSION,
    classId,
    level: 1,
    xp: 0,
    gold: 40,
    materials: { wood: 0, iron: 0, diamond: 0, vibranium: 0 },
    items: [],
    nextUid: 1,
    equipment: { weapon: null, helmet: null, armor: null, trinket: null },
    talents: {},
    skills: { skill1: true, skill2: false, special: true },
    quests: {},
    flags: {},
    stations: { vhalor: true },
    checkpoint: { area: 'vhalor_porto', spawn: 'start' },
    hp: null,
    stats: { kills: 0, deaths: 0, playTime: 0 },
    created: Date.now(),
  };
  const c = CLASSES[classId];
  const w = addItem(p, c.startWeapon, 1); if (w.uid) equip(p, w.uid);
  const a = addItem(p, c.startArmor, 1); if (a.uid) equip(p, a.uid);
  const hm = addItem(p, c.startHelmet, 1); if (hm.uid) equip(p, hm.uid);
  addItem(p, 'c_potion', 3);
  return p;
}

export const hasFlag = (p, f) => !!p.flags[f];
export function setFlag(p, f) {
  if (typeof f !== 'string' || !f) return false;
  if (p.flags[f]) return false;
  p.flags[f] = true;
  return true;
}
