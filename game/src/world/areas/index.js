// Registro de áreas. Cada região exporta suas áreas; o jogo carrega uma área por vez.
import * as vhalor from './vhalor.js';
import * as forest from './forest.js';
import * as drakmor from './drakmor.js';
import * as forge from './forge.js';
import { Level } from '../level.js';
import { enemyDef } from '../../data/enemies.js';

export const AREAS = { ...vhalor, ...forest, ...drakmor, ...forge };

// Elites (def.elite) têm uma flag por posição: morto uma vez, não volta, e missões podem esperar por ela.
export function eliteKey(areaId, marker, enemyId) {
  return enemyDef(enemyId)?.elite ? `elite_${areaId}_${marker.tx}` : null;
}

const levelCache = new Map();
export function getLevel(areaId) {
  if (!AREAS[areaId]) return null;
  if (!levelCache.has(areaId)) levelCache.set(areaId, new Level(AREAS[areaId]));
  return levelCache.get(areaId);
}

// Resolve um ponto de nascimento: nome em spawns, ou "cpX" (lanterna na coluna X).
export function resolveSpawn(areaId, name) {
  const area = AREAS[areaId];
  if (!area) return null;
  if (area.spawns[name]) return area.spawns[name];
  const m = /^cp(\d+)$/.exec(name || '');
  if (m) {
    const lvl = getLevel(areaId);
    const mk = lvl.markers.find((k) => k.ch === 'C' && k.tx === Number(m[1]));
    if (mk) return [mk.tx, mk.ty];
  }
  return null;
}
export const validCheckpoint = (area, spawn) => !!resolveSpawn(area, spawn);
