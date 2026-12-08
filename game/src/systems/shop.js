// Compra e venda. Impede compras sem ouro, vendas de itens equipados/chave e estoques bloqueados.
import { SHOPS } from '../data/shops.js';
import { ITEMS, MATERIALS, canClassUse, isEquipment } from '../data/items.js';
import { addItem, addMaterial, addGold, findInst, removeItem, isEquipped, INV_LIMIT } from './inventory.js';

function entryAvailable(p, e) {
  if (!e.req) return true;
  if (e.req.flag && !p.flags[e.req.flag]) return false;
  if (e.req.level && p.level < e.req.level) return false;
  return true;
}

export function shopStock(p, shopId) {
  const shop = SHOPS[shopId];
  if (!shop) return [];
  return shop.stock.map((e, index) => {
    const def = e.item ? ITEMS[e.item] : MATERIALS[e.mat];
    if (!def) return null;
    if (e.item && isEquipment(def) && !canClassUse(def, p.classId)) return null;
    return { index, entry: e, def, price: e.price, isMat: !!e.mat, available: entryAvailable(p, e), req: e.req };
  }).filter(Boolean);
}

export function buy(p, shopId, index, qty = 1) {
  const shop = SHOPS[shopId];
  const e = shop?.stock[index];
  if (!e) return { ok: false, reason: 'Item indisponível.' };
  if (!Number.isInteger(qty) || qty <= 0 || qty > 99) return { ok: false, reason: 'Quantidade inválida.' };
  if (!entryAvailable(p, e)) return { ok: false, reason: 'Ainda não disponível.' };
  const total = e.price * qty;
  if (p.gold < total) return { ok: false, reason: 'Ouro insuficiente.' };
  if (e.mat) {
    const cap = MATERIALS[e.mat].cap;
    if ((p.materials[e.mat] || 0) + qty > cap) return { ok: false, reason: 'Limite do material atingido.' };
    addGold(p, -total); addMaterial(p, e.mat, qty);
    return { ok: true };
  }
  const def = ITEMS[e.item];
  if (isEquipment(def) && !canClassUse(def, p.classId)) return { ok: false, reason: 'Sua classe não usa este item.' };
  if (def.stack > 1) {
    const inst = p.items.find((i) => i.id === e.item);
    if ((inst ? inst.qty : 0) + qty > def.stack) return { ok: false, reason: `Você só pode carregar ${def.stack}.` };
    if (!inst && p.items.length >= INV_LIMIT) return { ok: false, reason: 'Inventário cheio.' };
  } else if (p.items.length + qty > INV_LIMIT) return { ok: false, reason: 'Inventário cheio.' };
  addGold(p, -total);
  const r = addItem(p, e.item, qty);
  if (!r.ok) { addGold(p, total); return { ok: false, reason: r.reason }; }
  return { ok: true, uid: r.uid };
}

export function sellPrice(inst) {
  const def = ITEMS[inst.id];
  if (!def || def.type === 'key') return 0;
  return Math.max(1, Math.floor(def.value * 0.4 * (1 + 0.25 * (inst.lvl || 0))));
}

export function canSell(p, shopId, uid) {
  const shop = SHOPS[shopId];
  const inst = findInst(p, uid);
  if (!shop?.buys) return { ok: false, reason: 'Este comerciante não compra itens.' };
  if (!inst) return { ok: false, reason: 'Item não encontrado.' };
  const def = ITEMS[inst.id];
  if (def.type === 'key') return { ok: false, reason: 'Itens-chave não podem ser vendidos.' };
  if (isEquipped(p, uid)) return { ok: false, reason: 'Desequipe antes de vender.' };
  return { ok: true, price: sellPrice(inst), inst, def };
}

export function sell(p, shopId, uid, qty = 1) {
  const st = canSell(p, shopId, uid);
  if (!st.ok) return st;
  if (!Number.isInteger(qty) || qty <= 0 || qty > st.inst.qty) return { ok: false, reason: 'Quantidade inválida.' };
  const price = st.price * qty;
  if (!removeItem(p, uid, qty)) return { ok: false, reason: 'Não foi possível vender.' };
  addGold(p, price);
  return { ok: true, gold: price };
}
