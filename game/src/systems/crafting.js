// Fabricação e melhoria. Sempre: status (pré-visualização) → confirmação na UI → execução atômica.
import { RECIPES, upgradeCost, MAX_UPGRADE } from '../data/recipes.js';
import { ITEMS, canClassUse, isEquipment } from '../data/items.js';
import { checkCost, payCost, addItem, findInst, INV_LIMIT } from './inventory.js';
import { itemStats } from './stats.js';

function reqReasons(p, req) {
  const out = [];
  if (!req) return out;
  if (req.level && p.level < req.level) out.push(`Requer nível ${req.level}.`);
  if (req.flag && !p.flags[req.flag]) out.push('Ainda bloqueado pela história.');
  return out;
}

function hasRoomFor(p, id, qty) {
  const def = ITEMS[id];
  if (def.stack > 1) {
    const inst = p.items.find((i) => i.id === id);
    if (inst) return inst.qty + qty <= def.stack;
    return p.items.length < INV_LIMIT;
  }
  return p.items.length + qty <= INV_LIMIT;
}

export function recipeVisible(p, rid) {
  const r = RECIPES[rid];
  return !!r && canClassUse(ITEMS[r.result], p.classId);
}

export function recipeStatus(p, rid) {
  const r = RECIPES[rid];
  if (!r) return { ok: false, reasons: ['Receita inexistente.'] };
  const def = ITEMS[r.result];
  const qty = r.qty || 1;
  const reasons = reqReasons(p, r.req);
  if (!canClassUse(def, p.classId)) reasons.push('Sua classe não usa este item.');
  const cc = checkCost(p, r.cost);
  if (!cc.ok) reasons.push('Materiais ou ouro insuficientes.');
  if (!hasRoomFor(p, r.result, qty)) reasons.push('Sem espaço no inventário.');
  return { ok: reasons.length === 0, reasons, missing: cc.missing, cost: r.cost, def, qty, locked: reqReasons(p, r.req).length > 0 };
}

export function craft(p, rid) {
  const st = recipeStatus(p, rid);
  if (!st.ok) return st;
  if (!payCost(p, st.cost)) return { ok: false, reasons: ['Falha ao pagar.'] };
  const res = addItem(p, RECIPES[rid].result, st.qty);
  return { ok: res.ok, uid: res.uid, def: st.def };
}

export function upgradeStatus(p, uid, cap = MAX_UPGRADE) {
  const inst = findInst(p, uid);
  if (!inst) return { ok: false, reasons: ['Item não encontrado.'] };
  const def = ITEMS[inst.id];
  if (!isEquipment(def)) return { ok: false, reasons: ['Só equipamentos podem ser melhorados.'] };
  const to = inst.lvl + 1;
  if (inst.lvl >= MAX_UPGRADE) return { ok: false, reasons: ['Nível máximo (+5).'], inst, def, maxed: true };
  const reasons = [];
  if (to > cap) reasons.push(`Este ferreiro só melhora até +${cap}.`);
  const cost = upgradeCost(def.tier, to);
  const cc = checkCost(p, cost);
  if (!cc.ok) reasons.push('Materiais ou ouro insuficientes.');
  return { ok: reasons.length === 0, reasons, missing: cc.missing, cost, inst, def, from: inst.lvl, to, before: itemStats(def, inst.lvl), after: itemStats(def, to) };
}

export function upgrade(p, uid, cap) {
  const st = upgradeStatus(p, uid, cap);
  if (!st.ok) return st;
  if (!payCost(p, st.cost)) return { ok: false, reasons: ['Falha ao pagar.'] };
  st.inst.lvl = st.to;
  return { ok: true, inst: st.inst, def: st.def };
}
