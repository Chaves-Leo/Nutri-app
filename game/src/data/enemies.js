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

  // ---------------- Região 2: Floresta dos Exilados ----------------
  wolf: {
    name: 'Lobo Cinzento', behavior: 'lunger', hp: 52, atk: 15, def: 1, poise: 12, speed: 118, xp: 20, gold: [3, 8],
    drops: [{ mat: 'wood', chance: 0.1, qty: [1, 1] }], w: 18, h: 12, aggro: 170,
    attack: { range: 70, windup: 0.4, active: 0.24, recovery: 0.55, mult: 1, hb: { x: -2, y: -13, w: 22, h: 13 }, knock: [130, -70], cd: 1.1, lunge: 300, sfx: 'swing' },
    sprite: { key: 'en_wolf', kind: 'quad', frameW: 44, frameH: 28, look: { body: '#5e5a58', belly: '#8e8880', bodyDark: '#34302e', len: 14, height: 6.5, leg: 4.5, head: 3.3, tail: 8, ears: true, eye: '#ffd040', snout: '#2a2624' } },
  },
  boar: {
    name: 'Javali Espinhento', behavior: 'lunger', hp: 96, atk: 19, def: 4, poise: 60, speed: 70, xp: 32, gold: [5, 12],
    drops: [{ mat: 'wood', chance: 0.3, qty: [1, 2] }], w: 22, h: 14, aggro: 150,
    attack: { range: 110, windup: 0.75, active: 0.45, recovery: 0.9, mult: 1.3, hb: { x: -4, y: -15, w: 28, h: 15 }, knock: [260, -140], cd: 1.8, lunge: 360, sfx: 'swingHeavy' },
    sprite: { key: 'en_boar', kind: 'quad', frameW: 48, frameH: 30, look: { body: '#5a3e2c', belly: '#7a5a40', bodyDark: '#2e1e14', len: 16, height: 8, leg: 3.5, head: 4, tail: 3, horns: '#e8e0c8', spikes: '#a8a070', eye: '#ff5030', snout: '#3a2418' } },
  },
  exile_archer: {
    name: 'Exilado Arqueiro', behavior: 'ranged', hp: 46, atk: 14, def: 2, poise: 16, speed: 46, xp: 24, gold: [5, 11],
    drops: [{ mat: 'wood', chance: 0.35, qty: [1, 2] }, { mat: 'iron', chance: 0.12, qty: [1, 1] }],
    w: 12, h: 26, aggro: 230, keepAway: 120,
    attack: { range: 220, windup: 0.7, active: 0.05, recovery: 0.6, mult: 1, cd: 1.7, proj: { kind: 'arrow', speed: 300, w: 10, h: 3, oy: -18, gravity: 140, life: 1.6 }, sfx: 'arrow' },
    sprite: { key: 'en_exile_archer', kind: 'humanoid', look: { skin: '#c8a080', hair: '#3a2a1a', head: 'hood', hood: '#3a4a2a', mask: '#2a3420', body: '#4a5230', chest: '#7a6a42', arm: '#3e4628', legs: '#2e2a20', boots: '#1a1612', belt: '#5a3a22', cape: '#2a3a20', weapon: 'bow', wood: '#5a4028', eye: '#e8d890' },
      base: { lean: 4, aUF: 30, aLF: 50, w: 70 },
      anims: { atk: attackAnim({ aUF: 88, aLF: 90, w: 90, aUB: 82, aLB: -70, draw: 1, lean: 2 }, { aUF: 90, aLF: 90, w: 90, aUB: 70, aLB: -110, draw: 0, lean: 4 }, { aUF: 60, aLF: 70, w: 80, draw: 0 }) },
      genOpt: { aUF: 30, aLF: 50, armF: 30, lean: 6 } },
  },
  exile_brute: {
    name: 'Lenhador Banido', behavior: 'brute', hp: 200, atk: 24, def: 6, poise: 100, speed: 34, xp: 70, gold: [14, 28],
    drops: [{ mat: 'wood', chance: 0.8, qty: [2, 4] }, { mat: 'iron', chance: 0.6, qty: [1, 3] }],
    w: 20, h: 38, aggro: 170,
    attack: { range: 42, windup: 0.8, active: 0.12, recovery: 0.85, mult: 1.6, hb: { x: -6, y: -42, w: 50, h: 42 }, knock: [280, -170], cd: 1.5, shockwave: true, sfx: 'slam', shake: 4 },
    sprite: { key: 'en_exile_brute', kind: 'humanoid', look: { scale: 1.45, bulk: 1.6, skin: '#b88a68', hair: '#5a3a1a', beard: '#6a4422', body: '#4a3a28', chest: '#6a4a2a', arm: '#b88a68', legs: '#3a3022', boots: '#1e1812', belt: '#2a1a10', weapon: 'axe', wood: '#4a3020', steel: '#8a8a86' }, base: { lean: 12, aUF: 10, aLF: 20, w: 20 }, anims: bruteAnims, genOpt: { aUF: 10, aLF: 20, armF: 10, lean: 14 } },
  },
  thornling: {
    name: 'Espinheiro', behavior: 'turret', hp: 40, atk: 13, def: 3, poise: 30, speed: 0, xp: 16, gold: [2, 6],
    drops: [{ mat: 'wood', chance: 0.6, qty: [1, 2] }], w: 12, h: 18, aggro: 200,
    attack: { range: 190, windup: 0.8, active: 0.05, recovery: 0.6, mult: 1, cd: 2.0, proj: { kind: 'thorn', speed: 230, w: 8, h: 4, oy: -16, gravity: 220, life: 1.8 }, sfx: 'gather' },
    sprite: { key: 'en_thornling', kind: 'plant', frameW: 32, frameH: 34, look: { body: '#3a5a2a', bloom: '#7a2a4a', eye: '#e8ff60', h: 15 } },
  },
  moth: {
    name: 'Mariposa Pálida', behavior: 'flyer', hp: 28, atk: 11, def: 0, poise: 6, speed: 78, xp: 14, gold: [1, 5],
    drops: [], w: 14, h: 10, aggro: 200, flying: true,
    attack: { range: 120, windup: 0.55, active: 0.45, recovery: 0.6, mult: 0.9, hb: { x: -4, y: -14, w: 18, h: 12 }, knock: [90, -40], cd: 1.5, dive: 220, status: { poison: 3 }, sfx: 'swing' },
    sprite: { key: 'en_moth', kind: 'flyer', frameW: 40, frameH: 30, look: { body: '#c8c8a0', wingColor: '#d8e0b0', bodyDark: '#6a7050', headColor: '#e0e0c0', eye: '#ff6040', wing: 11, bodyLen: 3.5, glowCore: '#d8ff80' } },
  },
  alpha_wolf: {
    name: 'Presa-Velha, o Alfa', elite: true, behavior: 'lunger', hp: 460, atk: 21, def: 5, poise: 140, speed: 125, xp: 200, gold: [70, 110],
    drops: [{ mat: 'diamond', chance: 1, qty: [1, 1] }, { mat: 'iron', chance: 1, qty: [2, 4] }], w: 26, h: 18, aggro: 190,
    attack: { range: 120, windup: 0.5, active: 0.3, recovery: 0.55, mult: 1.35, hb: { x: -4, y: -20, w: 32, h: 20 }, knock: [240, -140], cd: 0.9, lunge: 380, combo: 2, sfx: 'swingHeavy' },
    sprite: { key: 'en_alpha_wolf', kind: 'quad', frameW: 44, frameH: 28, look: { scale: 1.6, body: '#8a8680', belly: '#c8c0b4', bodyDark: '#4a4642', len: 14, height: 6.5, leg: 4.5, head: 3.4, tail: 8, ears: true, eye: '#ff3a20', snout: '#2a2624', spikes: '#d8d0c0' } },
  },
  // ---------------- Região 3: Montanhas de Drakmor ----------------
  ghoul_miner: {
    name: 'Mineiro Soterrado', behavior: 'melee', hp: 92, atk: 21, def: 4, poise: 30, speed: 50, xp: 36, gold: [6, 13],
    drops: [{ mat: 'iron', chance: 0.35, qty: [1, 2] }], w: 12, h: 26, aggro: 160,
    attack: { range: 30, windup: 0.5, active: 0.1, recovery: 0.55, mult: 1.1, hb: { x: 0, y: -28, w: 28, h: 26 }, knock: [170, -90], cd: 1.0, lunge: 80, combo: 2, sfx: 'swing' },
    sprite: { key: 'en_ghoul_miner', kind: 'humanoid', look: { skin: '#8a9aa8', hair: '#2a3038', head: 'cap', helm: '#7a6a3a', body: '#4a4e58', chest: '#6a5a40', arm: '#5a6270', legs: '#2e3038', boots: '#1a1c22', belt: '#3a2a1a', weapon: 'pick', wood: '#5a4a34', steel: '#8a9098', eye: '#9ad8ff' }, base: { lean: 16, aUF: 10, aLF: 30, w: 40, aUB: 5, aLB: 20 }, anims: meleeAnims, genOpt: { aUF: 10, aLF: 30, aUB: 5, armF: 10, lean: 18 } },
  },
  frost_hunter: {
    name: 'Caçador das Neves', behavior: 'ranged', hp: 72, atk: 19, def: 3, poise: 18, speed: 48, xp: 38, gold: [7, 14],
    drops: [{ mat: 'iron', chance: 0.25, qty: [1, 2] }, { mat: 'wood', chance: 0.3, qty: [1, 2] }], w: 12, h: 26, aggro: 240, keepAway: 125,
    attack: { range: 230, windup: 0.65, active: 0.05, recovery: 0.6, mult: 1, cd: 1.7, proj: { kind: 'icicle', speed: 290, w: 12, h: 4, oy: -20, gravity: 150, life: 1.6 }, status: { chill: 1 }, sfx: 'swing' },
    sprite: { key: 'en_frost_hunter', kind: 'humanoid', look: { skin: '#c8a888', hair: '#e0e0e0', head: 'hood', hood: '#d8dce4', mask: '#8a96a8', body: '#9aa4b4', chest: '#c8ccd4', arm: '#8a94a4', legs: '#4a505a', boots: '#2a2c32', belt: '#5a4030', cape: '#b8c0cc', weapon: 'harpoon', wood: '#6a5a44', steel: '#a8e0ff', eye: '#2a3a4a' }, base: { lean: 10, aUF: 30, aLF: 60, w: 100 }, anims: throwAnims, genOpt: { aUF: 30, aLF: 60, armF: 30, lean: 12 } },
  },
  goat: {
    name: 'Bode Chifre-de-Ferro', behavior: 'lunger', hp: 120, atk: 24, def: 5, poise: 70, speed: 80, xp: 40, gold: [5, 11],
    drops: [{ mat: 'iron', chance: 0.2, qty: [1, 1] }], w: 20, h: 16, aggro: 170,
    attack: { range: 120, windup: 0.7, active: 0.42, recovery: 0.85, mult: 1.3, hb: { x: -4, y: -17, w: 26, h: 17 }, knock: [330, -190], cd: 1.7, lunge: 360, sfx: 'swingHeavy' },
    sprite: { key: 'en_goat', kind: 'quad', frameW: 46, frameH: 32, look: { body: '#c8c0b0', belly: '#e8e2d8', bodyDark: '#7a7468', len: 14, height: 8, leg: 5, head: 3.4, tail: 2, horns: '#5a5e66', eye: '#ffb030', snout: '#5a5048' } },
  },
  golem: {
    name: 'Golem de Cascalho', behavior: 'brute', hp: 320, atk: 30, def: 11, poise: 150, speed: 30, xp: 95, gold: [16, 30],
    drops: [{ mat: 'iron', chance: 0.9, qty: [2, 4] }, { mat: 'diamond', chance: 0.08, qty: [1, 1] }], w: 22, h: 40, aggro: 170,
    attack: { range: 44, windup: 0.85, active: 0.12, recovery: 0.9, mult: 1.6, hb: { x: -6, y: -44, w: 52, h: 44 }, knock: [300, -180], cd: 1.6, shockwave: true, sfx: 'slam', shake: 5 },
    sprite: { key: 'en_golem', kind: 'humanoid', look: { scale: 1.5, bulk: 1.75, skin: '#6a7078', hair: null, body: '#5a6068', chest: '#4a5058', shoulder: '#7a828c', arm: '#6a7078', legs: '#4a5058', boots: '#3a3e46', belt: '#3a3e46', weapon: 'club', wood: '#4e535c', eye: '#7ae8ff' }, base: { lean: 10, aUF: 10, aLF: 20, w: 20 }, anims: bruteAnims, genOpt: { aUF: 10, aLF: 20, armF: 10, lean: 12 } },
  },
  ice_bat: {
    name: 'Morcego Glacial', behavior: 'flyer', hp: 42, atk: 17, def: 1, poise: 8, speed: 92, xp: 22, gold: [2, 6],
    drops: [], w: 14, h: 10, aggro: 210, flying: true,
    attack: { range: 130, windup: 0.5, active: 0.45, recovery: 0.55, mult: 0.9, hb: { x: -4, y: -14, w: 18, h: 12 }, knock: [100, -50], cd: 1.4, dive: 250, status: { chill: 1 }, sfx: 'swing' },
    sprite: { key: 'en_ice_bat', kind: 'flyer', frameW: 40, frameH: 30, look: { body: '#4a5a72', wingColor: '#7a9ac0', bodyDark: '#2a3448', headColor: '#5a6a84', eye: '#c8f4ff', wing: 11, bodyLen: 3.2, glowCore: '#a8e8ff' } },
  },
  sentinel: {
    name: 'Sentinela de Pedra', behavior: 'shield', hp: 150, atk: 23, def: 10, poise: 90, speed: 34, xp: 50, gold: [9, 18],
    drops: [{ mat: 'iron', chance: 0.5, qty: [1, 3] }], w: 14, h: 28, aggro: 160,
    attack: { range: 28, windup: 0.55, active: 0.12, recovery: 0.7, mult: 1.2, hb: { x: 0, y: -28, w: 24, h: 26 }, knock: [240, -100], cd: 1.3, lunge: 120, sfx: 'swingHeavy' },
    sprite: { key: 'en_sentinel', kind: 'humanoid', look: { scale: 1.1, skin: '#7a808a', head: 'helm', helm: '#6a707a', plume: '#3a7a9a', body: '#5a606a', chest: '#8a909a', shoulder: '#9aa0aa', arm: '#6a707a', legs: '#4a505a', boots: '#30343a', offhand: 'shield', shield: '#5a606a', shieldDark: '#3a3e46', shieldBoss: '#7ad8ff', weapon: null, eye: '#7ae8ff' }, base: { lean: 10, aUB: 80, aLB: 92, aUF: 10, aLF: 30 }, anims: bashAnims, genOpt: { aUF: 10, aLF: 30, aUB: 80, armF: 10, lean: 12 } },
  },
  foreman: {
    name: 'Gorst, o Capataz', elite: true, behavior: 'melee', hp: 900, atk: 27, def: 9, poise: 220, speed: 56, xp: 340, gold: [110, 160],
    drops: [{ mat: 'diamond', chance: 1, qty: [2, 2] }, { mat: 'iron', chance: 1, qty: [4, 6] }], w: 16, h: 34, aggro: 180,
    attack: { range: 36, windup: 0.55, active: 0.12, recovery: 0.55, mult: 1.45, hb: { x: 0, y: -38, w: 36, h: 36 }, knock: [260, -140], cd: 0.9, lunge: 110, combo: 3, sfx: 'swingHeavy' },
    sprite: { key: 'en_foreman', kind: 'humanoid', look: { scale: 1.3, bulk: 1.35, skin: '#8a9aa8', hair: '#1a1e24', beard: '#c8d0d8', head: 'cap', helm: '#a08a3a', body: '#3a3e48', chest: '#5a4a30', shoulder: '#7a7a80', arm: '#6a7684', legs: '#2a2c34', boots: '#16181e', belt: '#6a4a20', cape: '#2a3040', weapon: 'pick', wood: '#4a3a28', steel: '#b8c8d8', eye: '#7ae8ff' }, base: { lean: 12, aUF: 20, aLF: 60, w: 110 }, anims: meleeAnims, genOpt: { aUF: 20, aLF: 60, armF: 20, lean: 12 } },
  },
};

export function enemyDef(id) { return ENEMIES[id] || null; }
