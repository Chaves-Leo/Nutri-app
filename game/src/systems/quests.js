// Missões: estágios com objetivos; recompensas concedidas uma única vez (flag "rewarded").
import { QUESTS } from '../data/quests.js';
import { addItem, addMaterial, addGold, checkCost, payCost } from './inventory.js';
import { addXp } from './progression.js';

export function questStage(p, id) {
  const q = p.quests[id];
  if (!q) return -1;
  return q.done ? 'done' : q.stage;
}
export function currentObjective(p, id) {
  const q = p.quests[id];
  if (!q || q.done) return null;
  return QUESTS[id].stages[q.stage]?.obj || null;
}

export function startQuest(p, id) {
  if (!QUESTS[id] || p.quests[id]) return null;
  p.quests[id] = { stage: 0, progress: 0, done: false, rewarded: false };
  return autoAdvance(p, id);
}

// Avança um estágio; ao concluir a missão concede recompensas (uma vez). Retorna eventos.
export function advance(p, id) {
  const q = p.quests[id];
  if (!q || q.done) return null;
  const def = QUESTS[id];
  q.stage++;
  q.progress = 0;
  const events = { quest: id, stage: q.stage, completed: false, rewards: null, levels: 0 };
  if (q.stage >= def.stages.length) {
    q.done = true;
    q.stage = def.stages.length - 1;
    events.completed = true;
    if (!q.rewarded) {
      q.rewarded = true;
      events.rewards = def.rewards || {};
      events.levels = grantRewards(p, def.rewards || {});
    }
    return events;
  }
  const more = autoAdvance(p, id);
  return more && more.completed ? more : events;
}

function autoAdvance(p, id) {
  const o = currentObjective(p, id);
  if (o && o.type === 'flag' && p.flags[o.flag]) return advance(p, id);
  return { quest: id, stage: p.quests[id].stage, completed: false };
}

export function grantRewards(p, r) {
  let levels = 0;
  if (r.gold) addGold(p, r.gold);
  if (r.xp) levels = addXp(p, r.xp);
  for (const [m, n] of Object.entries(r.mats || {})) addMaterial(p, m, n);
  for (const [id, n] of r.items || []) addItem(p, id, n);
  return levels;
}

export function notifyFlag(p, flag) {
  const out = [];
  for (const id of Object.keys(p.quests)) {
    const o = currentObjective(p, id);
    if (o && o.type === 'flag' && o.flag === flag) { const e = advance(p, id); if (e) out.push(e); }
  }
  return out;
}

export function notifyKill(p, enemyId) {
  const out = [];
  for (const id of Object.keys(p.quests)) {
    const o = currentObjective(p, id);
    if (o && o.type === 'kill' && o.enemy === enemyId) {
      p.quests[id].progress++;
      if (p.quests[id].progress >= o.qty) { const e = advance(p, id); if (e) out.push(e); }
    }
  }
  return out;
}

// Recupera missões travadas: objetivos de flag que já foram cumpridos (ex.: elite morto antes da missão).
export function resyncQuests(p) {
  const out = [];
  for (const id of Object.keys(p.quests)) {
    if (!QUESTS[id]) continue;
    let guard = 0;
    while (guard++ < 8) {
      const o = currentObjective(p, id);
      if (!o || o.type !== 'flag' || !p.flags[o.flag]) break;
      const e = advance(p, id);
      if (!e) break;
      out.push(e);
      if (e.completed) break;
    }
  }
  return out;
}

export function talkTo(p, id, npc) {
  const o = currentObjective(p, id);
  if (!o || o.type !== 'talk' || o.npc !== npc) return null;
  return advance(p, id);
}

export function deliver(p, id) {
  const o = currentObjective(p, id);
  if (!o || o.type !== 'deliver') return null;
  const cost = { [o.mat]: o.qty };
  if (!checkCost(p, cost).ok) return null;
  payCost(p, cost);
  return advance(p, id);
}

export function activeQuests(p) {
  return Object.entries(p.quests).map(([id, q]) => ({ id, def: QUESTS[id], ...q }))
    .sort((a, b) => (a.done - b.done) || ((b.def.main ? 1 : 0) - (a.def.main ? 1 : 0)));
}
