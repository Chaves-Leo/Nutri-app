// Inimigos: atributos + comportamento reutilizável + aparência.
// Comportamentos disponíveis (entities/behaviors.js): melee, ranged, lunger, shield, brute, flyer.
import { attackAnim } from '../gfx/rig.js';

const meleeAnims = {
  atk: attackAnim({ aUF: 165, aLF: 195, w: 215, lean: 0 }, { aUF: 65, aLF: 45, w: 25, lean: 18, tF: 40, sF: 10, tB: -25, sB: -15 }, { aUF: 20, aLF: 30, w: 40, lean: 14 }),
};
const throwAnims = {
  atk: attackAnim({ aUF: 200, aLF: 200, w: 95, lean: -8, aUB: 90, aLB: 90 }, { aUF: 70, aLF: 70, w: 80, lean: 18, hideW: 1 }, { aUF: 30, aLF: 40, w: 60, lean: 10, hideW: 1 }),
};
const bashAnims = {
  atk: attackAnim({ aUB: 50, aLB: 70, lean: 0 }, { aUB: 95, aLB: 95, lean: 26, tF: 45, tB: -40 }, { aUB: 70, aLB: 85, lean: 10 }),
  block: { frames: 1, keys: [[0, { aUB: 85, aLB: 95, lean: 10, bob: 1 }]] },
};
const bruteAnims = {
  atk: attackAnim({ aUF: 200, aLF: 220, w: 230, aUB: 190, aLB: 210, lean: -14, bob: -1 }, { aUF: 80, aLF: 50, w: 10, aUB: 80, aLB: 50, lean: 26, bob: 3 }, { aUF: 40, aLF: 30, w: 20, lean: 16, bob: 2 }),
};

const drownedLook = { skin: '#7a9a88', hair: '#24302c', body: '#4a5a52', chest: '#7a5a3a', arm: '#5a6a5e', legs: '#3a443e', boots: '#1e2422', weapon: 'sword', steel: '#8f8068', guard: '#5a4a30', eye: '#c8ff70', belt: '#3a2a20' };

export const ENEMIES = {
  // ---------------- Região 1: Ilha de Vhalor ----------------
  drowned: {
    name: 'Afogado', behavior: 'melee', hp: 46, atk: 12, def: 2, poise: 22, speed: 46, xp: 14, gold: [3, 8],
    drops: [{ mat: 'wood', chance: 0.12, qty: [1, 1] }, { mat: 'iron', chance: 0.1, qty: [1, 1] }],
    w: 12, h: 26, aggro: 150,
    attack: { range: 28, windup: 0.5, active: 0.1, recovery: 0.6, mult: 1, hb: { x: 0, y: -28, w: 26, h: 26 }, knock: [150, -80], cd: 1.1, lunge: 60, sfx: 'swing' },
    sprite: { key: 'en_drowned', kind: 'humanoid', look: drownedLook, base: { lean: 14, aUF: 10, aLF: 30, w: 40, aUB: 5, aLB: 20 }, anims: meleeAnims, genOpt: { aUF: 10, aLF: 30, aUB: 5, armF: 10, lean: 16 } },
  },
  harpooner: {
    name: 'Arpoador Afogado', behavior: 'ranged', hp: 34, atk: 11, def: 1, poise: 14, speed: 42, xp: 16, gold: [4, 9],
    drops: [{ mat: 'wood', chance: 0.25, qty: [1, 2] }],
    w: 12, h: 26, aggro: 210, keepAway: 110,
    attack: { range: 200, windup: 0.65, active: 0.05, recovery: 0.7, mult: 1, cd: 1.8, proj: { kind: 'harpoon', speed: 260, w: 14, h: 4, oy: -20, gravity: 160, life: 1.6 }, sfx: 'swing' },
    sprite: { key: 'en_harpooner', kind: 'humanoid', look: { ...drownedLook, head: 'hood', hood: '#344640', weapon: 'harpoon', wood: '#5a4a34', steel: '#8a8a80' }, base: { lean: 10, aUF: 30, aLF: 60, w: 100 }, anims: throwAnims, genOpt: { aUF: 30, aLF: 60, armF: 30, lean: 12 } },
  },
  rat: {
    name: 'Rato do Cais', behavior: 'lunger', hp: 20, atk: 8, def: 0, poise: 6, speed: 95, xp: 7, gold: [1, 4],
    drops: [], w: 14, h: 9, aggro: 140,
    attack: { range: 60, windup: 0.35, active: 0.22, recovery: 0.5, mult: 1, hb: { x: -2, y: -10, w: 18, h: 10 }, knock: [100, -60], cd: 1.0, lunge: 260, sfx: 'swing' },
    sprite: { key: 'en_rat', kind: 'quad', frameW: 34, frameH: 22, look: { body: '#5e4c48', belly: '#8a7066', len: 11, height: 5.5, leg: 3, head: 2.8, tail: 8, ears: true, eye: '#ff3020' } },
  },
  shield_drowned: {
    name: 'Escudeiro Afogado', behavior: 'shield', hp: 60, atk: 12, def: 5, poise: 40, speed: 34, xp: 22, gold: [5, 11],
    drops: [{ mat: 'iron', chance: 0.3, qty: [1, 2] }],
    w: 13, h: 26, aggro: 150,
    attack: { range: 26, windup: 0.55, active: 0.12, recovery: 0.7, mult: 1.1, hb: { x: 0, y: -26, w: 22, h: 24 }, knock: [220, -90], cd: 1.3, lunge: 120, sfx: 'swingHeavy' },
    sprite: { key: 'en_shield', kind: 'humanoid', look: { ...drownedLook, head: 'helm', helm: '#5a5040', offhand: 'shield', shield: '#4a3a28', shieldDark: '#2a2018', shieldBoss: '#7a6a3a', weapon: null }, base: { lean: 10, aUB: 80, aLB: 92, aUF: 10, aLF: 30 }, anims: bashAnims, genOpt: { aUF: 10, aLF: 30, aUB: 80, armF: 10, lean: 12 } },
  },
  brute: {
    name: 'Estivador Inchado', behavior: 'brute', hp: 140, atk: 18, def: 4, poise: 90, speed: 30, xp: 45, gold: [12, 24],
    drops: [{ mat: 'iron', chance: 0.6, qty: [1, 3] }, { mat: 'wood', chance: 0.5, qty: [1, 3] }],
    w: 20, h: 38, aggro: 160,
    attack: { range: 40, windup: 0.85, active: 0.12, recovery: 0.9, mult: 1.6, hb: { x: -6, y: -40, w: 48, h: 40 }, knock: [260, -160], cd: 1.6, shockwave: true, sfx: 'slam', shake: 4 },
    sprite: { key: 'en_brute', kind: 'humanoid', look: { ...drownedLook, scale: 1.45, bulk: 1.55, skin: '#8aa492', weapon: 'club', wood: '#4a3a2a', body: '#5a665a', chest: '#3a2a22' }, base: { lean: 12, aUF: 10, aLF: 20, w: 20 }, anims: bruteAnims, genOpt: { aUF: 10, aLF: 20, armF: 10, lean: 14 } },
  },
  gull: {
    name: 'Gaivota Carniceira', behavior: 'flyer', hp: 22, atk: 10, def: 0, poise: 6, speed: 70, xp: 10, gold: [1, 5],
    drops: [], w: 14, h: 10, aggro: 190, flying: true,
    attack: { range: 120, windup: 0.5, active: 0.45, recovery: 0.6, mult: 1, hb: { x: -4, y: -14, w: 18, h: 12 }, knock: [120, -60], cd: 1.4, dive: 230, sfx: 'swing' },
    sprite: { key: 'en_gull', kind: 'flyer', frameW: 40, frameH: 30, look: { body: '#d0d0c8', wingColor: '#a4a49c', bodyDark: '#7a7a74', beak: '#e0a030', headColor: '#e8e8e0', eye: '#101010', wing: 10, bodyLen: 4.5 } },
  },
  drowned_captain: {
    name: 'Capitão Morrow', elite: true, behavior: 'melee', hp: 260, atk: 17, def: 6, poise: 120, speed: 52, xp: 120, gold: [60, 90],
    drops: [{ mat: 'iron', chance: 1, qty: [3, 5] }], w: 14, h: 30, aggro: 170,
    attack: { range: 32, windup: 0.5, active: 0.12, recovery: 0.5, mult: 1.4, hb: { x: 0, y: -34, w: 32, h: 32 }, knock: [220, -120], cd: 0.9, lunge: 90, combo: 2, sfx: 'swingHeavy' },
    sprite: { key: 'en_captain', kind: 'humanoid', look: { ...drownedLook, scale: 1.15, bulk: 1.2, head: 'helm', helm: '#3a4a52', plume: '#2a6a5a', cape: '#1e3a34', weapon: 'greatsword', steel: '#7aa8a0', chest: '#a08a4a' }, base: { lean: 8, aUF: 20, aLF: 60, w: 120 }, anims: meleeAnims, genOpt: { aUF: 20, aLF: 60, armF: 20, lean: 10 } },
  },
};

export function enemyDef(id) { return ENEMIES[id] || null; }
