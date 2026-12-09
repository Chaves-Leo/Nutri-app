// Inventário, materiais, ouro e equipamento. Todas as operações validam antes de alterar o estado.
import { ITEMS, MATERIALS, isEquipment, canClassUse } from '../data/items.js';

export const INV_LIMIT = 48;
export const GOLD_CAP = 999999;

const isPosInt = (n) => Number.isInteger(n) && n > 0;

export function findInst(p, uid) { return p.items.find((i) => i.uid === uid) || null; }
export function countItem(p, id) { return p.items.filter((i) => i.id === id).reduce((s, i) => s + i.qty, 0); }

export function addItem(p, id, qty = 1) {
  const def = ITEMS[id];
  if (!def) return { ok: false, reason: 'Item desconhecido.' };
  if (!isPosInt(qty)) return { ok: false, reason: 'Quantidade inválida.' };
  if (def.type === 'key' && countItem(p, id) > 0) return { ok: true, added: 0, uid: p.items.find((i) => i.id === id).uid };
  if (def.stack > 1) {
    let inst = p.items.find((i) => i.id === id);
    if (!inst) {
      if (p.items.length >= INV_LIMIT) return { ok: false, reason: 'Inventário cheio.' };
      inst = { uid: p.nextUid++, id, lvl: 0, qty: 0 };
      p.items.push(inst);
    }
    const room = def.stack - inst.qty;
    const added = Math.min(room, qty);
    inst.qty += added;
    if (inst.qty === 0) p.items.splice(p.items.indexOf(inst), 1);
    return added > 0 ? { ok: true, added, uid: inst.uid } : { ok: false, reason: `Limite de ${def.stack} atingido.` };
  }
  if (p.items.length + qty > INV_LIMIT) return { ok: false, reason: 'Inventário cheio.' };
  let uid = null;
  for (let k = 0; k < qty; k++) { uid = p.nextUid++; p.items.push({ uid, id, lvl: 0, qty: 1 }); }
  return { ok: true, added: qty, uid };
}

export function removeItem(p, uid, qty = 1) {
  const inst = findInst(p, uid);
  if (!inst || !isPosInt(qty) || inst.qty < qty) return false;
  if (Object.values(p.equipment).includes(uid) && inst.qty - qty <= 0) return false;
  inst.qty -= qty;
  if (inst.qty <= 0) p.items.splice(p.items.indexOf(inst), 1);
  return true;
}

export function removeById(p, id, qty = 1) {
  if (countItem(p, id) < qty) return false;
  let left = qty;
  for (const inst of [...p.items]) {
    if (inst.id !== id || left <= 0) continue;
    const take = Math.min(inst.qty, left);
    if (!removeItem(p, inst.uid, take)) return false;
    left -= take;
  }
  return left === 0;
}

export function addMaterial(p, mat, n) {
  const def = MATERIALS[mat];
  if (!def || !Number.isInteger(n) || n < 0) return 0;
  const before = p.materials[mat] || 0;
  p.materials[mat] = Math.min(def.cap, before + n);
  return p.materials[mat] - before;
}

export function addGold(p, n) {
  if (!Number.isFinite(n)) return 0;
  const before = p.gold;
  p.gold = Math.max(0, Math.min(GOLD_CAP, Math.floor(p.gold + n)));
  return p.gold - before;
}

// cost: { gold, wood, iron, diamond, vibranium }
export function checkCost(p, cost) {
  const missing = [];
  for (const [k, v] of Object.entries(cost || {})) {
    if (!Number.isInteger(v) || v < 0) return { ok: false, missing: [{ key: k, have: 0, need: v }], invalid: true };
    const have = k === 'gold' ? p.gold : (p.materials[k] ?? 0);
    if (k !== 'gold' && !MATERIALS[k]) return { ok: false, missing: [{ key: k, have: 0, need: v }], invalid: true };
    if (have < v) missing.push({ key: k, have, need: v });
  }
  return { ok: missing.length === 0, missing };
}

export function payCost(p, cost) {
  if (!checkCost(p, cost).ok) return false;
  for (const [k, v] of Object.entries(cost || {})) {
    if (k === 'gold') p.gold -= v; else p.materials[k] -= v;
  }
  return true;
}

export function equip(p, uid) {
  const inst = findInst(p, uid);
  if (!inst) return { ok: false, reason: 'Item não encontrado.' };
  const def = ITEMS[inst.id];
  if (!isEquipment(def)) return { ok: false, reason: 'Não é equipável.' };
  if (!canClassUse(def, p.classId)) return { ok: false, reason: 'Sua classe não usa este item.' };
  p.equipment[def.slot] = uid;
  return { ok: true, slot: def.slot };
}

export function unequip(p, slot) {
  if (!(slot in p.equipment)) return false;
  if (slot === 'weapon') return false; // sempre há uma arma equipada
  p.equipment[slot] = null;
  return true;
}

export function equippedDef(p, slot) {
  const uid = p.equipment[slot];
  const inst = uid ? findInst(p, uid) : null;
  return inst ? { inst, def: ITEMS[inst.id] } : null;
}

// Sobreposições de aparência do equipamento atual, na ordem de desenho: colete, capacete, arma.
export function equipVisuals(p) {
  const get = (slot) => { const e = equippedDef(p, slot); return e ? (slot === 'weapon' ? e.def.visual : e.def.look) : null; };
  return [get('armor'), get('helmet'), get('weapon')].filter(Boolean);
}

export function isEquipped(p, uid) { return Object.values(p.equipment).includes(uid); }
