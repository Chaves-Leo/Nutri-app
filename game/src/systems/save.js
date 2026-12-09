// Salvamento versionado com validação/sanitização. Arquivo inválido nunca impede o jogo de iniciar.
import { SAVE_KEY, SAVE_BACKUP_KEY, SAVE_VERSION, MAX_LEVEL } from '../config.js';
import { storage } from '../core/storage.js';
import { CLASSES } from '../data/classes.js';
import { ITEMS, MATERIALS, canClassUse, isEquipment } from '../data/items.js';
import { QUESTS } from '../data/quests.js';
import { REGIONS } from '../data/regions.js';
import { MAX_UPGRADE } from '../data/recipes.js';
import { INV_LIMIT, GOLD_CAP } from './inventory.js';
import { newProfile } from './profile.js';

function checksum(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}

const int = (v, lo, hi, d) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : d);

// Migrações entre versões do formato (v1 é a primeira; o mapa já existe para as próximas).
const MIGRATIONS = {
  // 1: (raw) => { ...; raw.version = 2; return raw; },
};

export function migrate(raw) {
  let v = Number(raw.version) || 1;
  while (v < SAVE_VERSION && MIGRATIONS[v]) { raw = MIGRATIONS[v](raw); v = raw.version; }
  return raw;
}

// Reconstrói um perfil limpo a partir de dados não confiáveis.
export function sanitizeProfile(raw, opts = {}) {
  const warnings = [];
  if (!raw || typeof raw !== 'object' || !CLASSES[raw.classId]) return { profile: null, warnings: ['Classe inválida.'] };
  const p = newProfile(raw.classId);
  p.items = []; p.nextUid = 1; p.equipment = { weapon: null, helmet: null, armor: null, trinket: null };
  const c = CLASSES[raw.classId];

  p.level = int(raw.level, 1, MAX_LEVEL, 1);
  p.xp = int(raw.xp, 0, 1e7, 0);
  p.gold = int(raw.gold, 0, GOLD_CAP, 0);
  for (const m of Object.keys(MATERIALS)) p.materials[m] = int(raw.materials?.[m], 0, MATERIALS[m].cap, 0);

  const seen = new Set();
  let maxUid = 0;
  for (const it of Array.isArray(raw.items) ? raw.items : []) {
    if (p.items.length >= INV_LIMIT) { warnings.push('Itens além do limite descartados.'); break; }
    const def = ITEMS[it?.id];
    const uid = int(it?.uid, 1, 1e9, 0);
    if (!def || !uid || seen.has(uid)) { warnings.push('Item inválido descartado.'); continue; }
    if (def.type === 'key' && p.items.some((x) => x.id === it.id)) continue;
    seen.add(uid); maxUid = Math.max(maxUid, uid);
    p.items.push({ uid, id: it.id, lvl: isEquipment(def) ? int(it.lvl, 0, MAX_UPGRADE, 0) : 0, qty: int(it.qty, 1, def.stack, 1) });
  }
  p.nextUid = Math.max(int(raw.nextUid, 1, 1e9, 1), maxUid + 1);

  for (const slot of Object.keys(p.equipment)) {
    const uid = raw.equipment?.[slot];
    const inst = p.items.find((i) => i.uid === uid);
    const def = inst && ITEMS[inst.id];
    if (inst && def.slot === slot && canClassUse(def, p.classId)) p.equipment[slot] = uid;
  }
  // saves anteriores ao slot de capacete: entrega e equipa o capacete inicial da classe
  if (raw.equipment && typeof raw.equipment === 'object' && !('helmet' in raw.equipment) && c.startHelmet && p.items.length < INV_LIMIT) {
    const uid = p.nextUid++;
    p.items.push({ uid, id: c.startHelmet, lvl: 0, qty: 1 });
    p.equipment.helmet = uid;
  }
  if (!p.equipment.weapon) {
    // garante uma arma: reequipa a inicial se possível
    let inst = p.items.find((i) => ITEMS[i.id].slot === 'weapon' && canClassUse(ITEMS[i.id], p.classId));
    if (!inst) { const uid = p.nextUid++; inst = { uid, id: c.startWeapon, lvl: 0, qty: 1 }; p.items.push(inst); }
    p.equipment.weapon = inst.uid;
    warnings.push('Arma reequipada.');
  }

  let spent = 0;
  for (const t of c.talents) {
    const r = int(raw.talents?.[t.id], 0, t.max, 0);
    if (r) { p.talents[t.id] = r; spent += r; }
  }
  if (spent > p.level - 1) { p.talents = {}; warnings.push('Talentos redefinidos.'); }

  for (const k of ['skill1', 'skill2', 'special']) if (typeof raw.skills?.[k] === 'boolean') p.skills[k] = raw.skills[k];
  p.skills.skill1 = true;

  for (const [id, q] of Object.entries(raw.quests || {})) {
    if (!QUESTS[id] || !q || typeof q !== 'object') continue;
    p.quests[id] = { stage: int(q.stage, 0, QUESTS[id].stages.length - 1, 0), progress: int(q.progress, 0, 999, 0), done: !!q.done, rewarded: !!q.rewarded || !!q.done };
  }
  let nflags = 0;
  for (const [k, v] of Object.entries(raw.flags || {})) {
    if (v === true && typeof k === 'string' && k.length < 64 && nflags++ < 1000) p.flags[k] = true;
  }
  p.stations = { vhalor: true };
  for (const [k, v] of Object.entries(raw.stations || {})) if (REGIONS[k] && v === true) p.stations[k] = true;

  const cp = raw.checkpoint;
  const valid = opts.validCheckpoint || (() => true);
  if (cp && typeof cp.area === 'string' && typeof cp.spawn === 'string' && valid(cp.area, cp.spawn)) p.checkpoint = { area: cp.area, spawn: cp.spawn };
  else warnings.push('Ponto de retorno redefinido para o porto.');

  p.hp = Number.isFinite(raw.hp) && raw.hp > 0 ? raw.hp : null;
  p.stats = { kills: int(raw.stats?.kills, 0, 1e9, 0), deaths: int(raw.stats?.deaths, 0, 1e9, 0), playTime: Number.isFinite(raw.stats?.playTime) ? Math.max(0, raw.stats.playTime) : 0 };
  p.created = Number.isFinite(raw.created) ? raw.created : Date.now();
  return { profile: p, warnings };
}

export function serialize(profile) {
  const body = JSON.stringify(profile);
  return JSON.stringify({ v: SAVE_VERSION, t: Date.now(), sum: checksum(body), body });
}

export function deserialize(text, opts) {
  let env;
  try { env = JSON.parse(text); } catch { return { profile: null, warnings: ['Arquivo corrompido.'] }; }
  if (!env || typeof env.body !== 'string') return { profile: null, warnings: ['Formato desconhecido.'] };
  if (checksum(env.body) !== env.sum) return { profile: null, warnings: ['Soma de verificação não confere.'] };
  if (env.v > SAVE_VERSION) return { profile: null, warnings: ['Save de uma versão mais nova do jogo.'] };
  let raw;
  try { raw = JSON.parse(env.body); } catch { return { profile: null, warnings: ['Conteúdo corrompido.'] }; }
  return sanitizeProfile(migrate(raw), opts);
}

export function saveGame(profile) {
  try {
    const prev = storage.get(SAVE_KEY);
    if (prev) storage.set(SAVE_BACKUP_KEY, prev);
    const ok = storage.set(SAVE_KEY, serialize(profile));
    return { ok: true, persistent: ok };
  } catch (e) {
    console.error('Falha ao salvar', e);
    return { ok: false };
  }
}

// Tenta o save principal; se inválido, usa o backup. Nunca lança exceção.
export function loadGame(opts) {
  for (const key of [SAVE_KEY, SAVE_BACKUP_KEY]) {
    const txt = storage.get(key);
    if (!txt) continue;
    const r = deserialize(txt, opts);
    if (r.profile) return { ...r, fromBackup: key === SAVE_BACKUP_KEY };
    console.warn('Save ignorado:', key, r.warnings);
  }
  return { profile: null, warnings: [] };
}

export function hasSave(opts) { return !!loadGame(opts).profile; }
export function deleteSave() { storage.remove(SAVE_KEY); storage.remove(SAVE_BACKUP_KEY); }

// Código de exportação (para copiar/colar entre navegadores)
export function exportCode(profile) {
  const s = serialize(profile);
  return btoa(unescape(encodeURIComponent(s)));
}
export function importCode(code, opts) {
  try { return deserialize(decodeURIComponent(escape(atob(code.trim()))), opts); } catch { return { profile: null, warnings: ['Código inválido.'] }; }
}
