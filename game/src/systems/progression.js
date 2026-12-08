// Experiência, níveis e talentos.
import { MAX_LEVEL } from '../config.js';
import { CLASSES } from '../data/classes.js';

export const xpToNext = (level) => Math.round(60 + 40 * level + 8 * level * level);

export function addXp(p, n) {
  if (!Number.isFinite(n) || n <= 0) return 0;
  if (p.level >= MAX_LEVEL) return 0;
  p.xp += Math.floor(n);
  let gained = 0;
  while (p.level < MAX_LEVEL && p.xp >= xpToNext(p.level)) {
    p.xp -= xpToNext(p.level);
    p.level++;
    gained++;
  }
  if (p.level >= MAX_LEVEL) p.xp = 0;
  return gained;
}

export function spentPoints(p) { return Object.values(p.talents).reduce((a, b) => a + b, 0); }
export function talentPoints(p) { return Math.max(0, p.level - 1 - spentPoints(p)); }

export function talentStatus(p, tid) {
  const t = CLASSES[p.classId].talents.find((x) => x.id === tid);
  if (!t) return { ok: false, reason: 'Talento inexistente.' };
  const r = p.talents[tid] || 0;
  if (r >= t.max) return { ok: false, reason: 'Nível máximo.', t, rank: r };
  if (talentPoints(p) <= 0) return { ok: false, reason: 'Sem pontos de talento.', t, rank: r };
  if (t.req && !p.talents[t.req]) {
    const rq = CLASSES[p.classId].talents.find((x) => x.id === t.req);
    return { ok: false, reason: `Requer ${rq ? rq.name : t.req}.`, t, rank: r };
  }
  if (t.level && p.level < t.level) return { ok: false, reason: `Requer nível ${t.level}.`, t, rank: r };
  return { ok: true, t, rank: r };
}

export function learnTalent(p, tid) {
  const st = talentStatus(p, tid);
  if (!st.ok) return st;
  p.talents[tid] = (p.talents[tid] || 0) + 1;
  return { ok: true };
}
