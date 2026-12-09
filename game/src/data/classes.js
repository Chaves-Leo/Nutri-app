// Definição das quatro classes: atributos, recurso, golpes, habilidades e aparência.
import { attackAnim } from '../gfx/rig.js';
import { ITEMS } from './items.js';

// Aparência base (sem capacete nem colete). Capacete e colete equipados sobrepõem estas cores
// (campo "look" dos itens em items.js); a arma sobrepõe com o campo "visual".
const warriorLook = {
  skin: '#e0b090', hair: '#4a3020', beard: true, body: '#6a5440', arm: '#5a4636', legs: '#4a4048', boots: '#2a2228', belt: '#3a2a20',
  weapon: 'sword', steel: '#d6dce6', guard: '#b08a3a', wood: '#5a3a20', offhand: 'shield', shield: '#6a4a2a',
  shieldDark: '#3a2a18', shieldBoss: '#c8a050', bulk: 1.15,
};
const mageLook = {
  skin: '#dcb49a', hair: '#9a9aa8', beard: '#aeaeb8', body: '#4a3a52', arm: '#4a3a52', legs: '#2a1a30',
  boots: '#22161e', weapon: 'staff', wood: '#4a3020', glow: '#ff8a2a', belt: '#c09a40',
};
const archerLook = {
  skin: '#e8c8a0', hair: '#d8c070', ears: true, body: '#6a5a3a', arm: '#5a4a30', legs: '#3c3222',
  boots: '#2a2018', weapon: 'bow', wood: '#8a6234', belt: '#6a4a2a', arrow: '#e0c890',
};
const assassinLook = {
  skin: '#c8a088', hair: '#1a1418', body: '#3a3440', arm: '#2e2a36', legs: '#1e1a24',
  boots: '#141018', weapon: 'dagger', offhand: 'dagger', steel: '#c0c8d8', guard: '#7a2a3a', belt: '#5a2a3a',
};

export const CLASSES = {
  warrior: {
    id: 'warrior', name: 'Guerreiro', title: 'Juramentado de Ferro',
    blurb: 'Muralha viva. Combos de espada, ataques pesados que quebram a guarda e um escudo capaz de aparar golpes no tempo certo.',
    playstyle: ['Muita vida e defesa', 'Escudo com aparar (parry)', 'Pesado quebra guarda', 'Fúria enche ao lutar'],
    difficulty: 'Fácil',
    base: { maxHp: 150, atk: 12, mag: 0, def: 10, spd: 1.0, crit: 0.05, critDmg: 1.5 },
    growth: { maxHp: 14, atk: 2.2, def: 1.6 },
    resource: { id: 'fury', name: 'Fúria', max: 100, start: 0, regen: -3, onHit: 7, onHurt: 10, color: '#d8462a' },
    jumps: 1,
    dodge: { type: 'roll', dur: 0.34, speed: 250, iframes: 0.24, cd: 0.35 },
    block: { type: 'shield', reduction: 0.85, front: true, parry: 0.16, drain: 0 },
    startWeapon: 'w_recruit_sword', startArmor: 'a_guard_mail', startHelmet: 'h_guard_helm',
    attacks: {
      l1: { anim: 'atk1', startup: 0.1, active: 0.08, recovery: 0.2, mult: 1.0, poise: 14, hb: { x: 4, y: -28, w: 28, h: 26 }, lunge: 70, next: 'l2', heavyNext: 'fin', knock: [110, -40], sfx: 'swing' },
      l2: { anim: 'atk2', startup: 0.08, active: 0.08, recovery: 0.2, mult: 1.05, poise: 14, hb: { x: 4, y: -34, w: 28, h: 32 }, lunge: 70, next: 'l3', heavyNext: 'fin', knock: [110, -60], sfx: 'swing' },
      l3: { anim: 'atk3', startup: 0.16, active: 0.1, recovery: 0.32, mult: 1.6, poise: 30, hb: { x: 2, y: -34, w: 34, h: 34 }, lunge: 110, knock: [220, -120], sfx: 'swingHeavy', hitstop: 0.07, shake: 3 },
      fin: { anim: 'spin', startup: 0.12, active: 0.16, recovery: 0.3, mult: 1.9, poise: 40, hb: { x: -22, y: -30, w: 52, h: 30 }, lunge: 60, knock: [240, -160], sfx: 'swingHeavy', hitstop: 0.07, shake: 3, guardBreak: true },
      heavy: { anim: 'heavy', startup: 0.38, active: 0.1, recovery: 0.36, mult: 2.3, poise: 60, hb: { x: 0, y: -40, w: 38, h: 40 }, lunge: 90, knock: [260, -140], sfx: 'swingHeavy', hitstop: 0.1, shake: 5, guardBreak: true, superArmor: true },
      air: { anim: 'air', startup: 0.1, active: 0.2, recovery: 0.2, mult: 1.3, poise: 20, hb: { x: -4, y: -20, w: 26, h: 30 }, knock: [80, 140], sfx: 'swing', plunge: 380 },
      up: { anim: 'up', startup: 0.1, active: 0.1, recovery: 0.24, mult: 1.2, poise: 20, hb: { x: -2, y: -58, w: 30, h: 48 }, knock: [40, -260], sfx: 'swing' },
    },
    skills: {
      skill1: { id: 'seismic', name: 'Impacto Sísmico', desc: 'Golpeia o chão e solta ondas de choque para os dois lados.', icon: 'quake', cost: 0, cd: 7, anim: 'heavy', startup: 0.3, active: 0.1, recovery: 0.35, type: 'shockwave', mult: 1.5, poise: 45, dirs: [-1, 1], speed: 260, range: 150, shake: 5, sfx: 'slam' },
      skill2: { id: 'bash', name: 'Investida de Escudo', desc: 'Avança com o escudo, atravessando ataques e derrubando quem estiver na frente.', icon: 'bash', cost: 0, cd: 6, anim: 'bash', startup: 0.1, active: 0.28, recovery: 0.25, type: 'dash', speed: 420, mult: 1.2, poise: 60, hb: { x: 0, y: -28, w: 20, h: 28 }, knock: [300, -120], iframes: true, guardBreak: true, sfx: 'swingHeavy' },
      special: { id: 'titan', name: 'Fúria Titânica', desc: 'Com a Fúria cheia: 8 s de superarmadura, +40% de dano, 30% de redução de dano e roubo de vida.', icon: 'titan', cost: 100, costAll: true, cd: 2, anim: 'roar', startup: 0.4, active: 0.05, recovery: 0.2, type: 'buff', buff: { id: 'titan', dur: 8, dmg: 0.4, dr: 0.3, superArmor: true, lifesteal: 0.05, tint: '#ff5030' }, sfx: 'roar', shake: 4 },
    },
    talents: [
      { id: 'w_hp', name: 'Pele de Ferro', desc: '+8% de vida máxima por nível.', max: 2, mods: { hpPct: 0.08 } },
      { id: 'w_heavy', name: 'Golpe Brutal', desc: '+12% de dano em ataques pesados por nível.', max: 2, mods: { heavyDmg: 0.12 } },
      { id: 'w_parry', name: 'Aparar Vingativo', desc: 'Aparar devolve 30 de Fúria e o próximo golpe causa +60%.', max: 1, req: 'w_hp', mods: { parryFury: 30 } },
      { id: 'w_quake', name: 'Terremoto', desc: 'Impacto Sísmico solta uma segunda onda e alcança 40% mais longe.', max: 1, req: 'w_heavy', mods: { quakeWaves: 1 } },
      { id: 'w_leech', name: 'Sede de Batalha', desc: 'Golpes recuperam 2% do dano causado como vida.', max: 1, mods: { lifesteal: 0.02 } },
      { id: 'w_titan', name: 'Fúria Inesgotável', desc: 'Fúria Titânica dura 3 s a mais.', max: 1, req: 'w_leech', mods: { titanDur: 3 } },
      { id: 'w_bash', name: 'Investida Avassaladora', desc: 'Investida de Escudo atordoa por 1,2 s.', max: 1, mods: { bashStun: 1.2 } },
      { id: 'w_last', name: 'Vontade Inquebrável', desc: 'Uma vez por descanso, sobrevive a um golpe fatal com 1 de vida.', max: 1, req: 'w_parry', level: 8, mods: { lastStand: 1 } },
    ],
    look: warriorLook,
    base_pose: { aUF: 20, aLF: 60, w: 120, aUB: 32, aLB: 82 },
    anims: {
      atk1: attackAnim({ aUF: 165, aLF: 195, w: 215, lean: -4 }, { aUF: 65, aLF: 45, w: 25, lean: 16, tF: 40, sF: 10, tB: -25, sB: -15 }, { aUF: 30, aLF: 50, w: 70, lean: 8 }),
      atk2: attackAnim({ aUF: 40, aLF: 10, w: -40, lean: 12, tF: 35, tB: -25 }, { aUF: 150, aLF: 165, w: 175, lean: -4 }, { aUF: 60, aLF: 75, w: 120 }),
      atk3: attackAnim({ aUF: 190, aLF: 215, w: 235, lean: -12, bob: -1, tF: 20, tB: -20 }, { aUF: 70, aLF: 40, w: 5, lean: 24, bob: 3, tF: 55, sF: 20, tB: -35, sB: -25 }, { aUF: 40, aLF: 40, w: 30, lean: 14, bob: 2 }),
      heavy: attackAnim({ aUF: 200, aLF: 225, w: 250, lean: -16, bob: -2, tF: 25, tB: -30, cape: 6 }, { aUF: 65, aLF: 35, w: 0, lean: 28, bob: 4, tF: 60, sF: 25, tB: -40, sB: -30 }, { aUF: 40, aLF: 30, w: 20, lean: 16, bob: 2 }),
      spin: attackAnim({ rot: 0, aUF: 95, aLF: 95, w: 95, lean: 10 }, { rot: 360, aUF: 95, aLF: 95, w: 95, lean: 10 }, { aUF: 40, aLF: 50, w: 80 }),
      air: attackAnim({ tF: 80, sF: -20, tB: 60, sB: -40, aUF: 170, aLF: 190, w: 200 }, { aUF: 40, aLF: 20, w: 5, tF: 60, sF: -10, tB: 40, sB: -30 }, { aUF: 40, aLF: 20, w: 5, tF: 40, tB: -20 }),
      up: attackAnim({ aUF: 10, aLF: 0, w: -20, bob: 2, lean: 10 }, { aUF: 175, aLF: 185, w: 185, bob: -2, lean: -6 }, { aUF: 120, aLF: 140, w: 150 }),
      bash: attackAnim({ aUB: 60, aLB: 80, lean: 4, aUF: 10, aLF: 30, w: 100 }, { aUB: 95, aLB: 95, lean: 30, tF: 50, sF: 10, tB: -45, sB: -40, aUF: 10, aLF: 30, w: 100 }, { aUB: 70, aLB: 85, lean: 12 }),
      block: { frames: 1, keys: [[0, { aUB: 85, aLB: 95, aUF: 10, aLF: 40, w: 150, lean: 8, bob: 1, tF: 25, sF: 0, tB: -20, sB: -10 }]] },
    },
  },

  mage: {
    id: 'mage', name: 'Mago', title: 'Herege das Brasas',
    blurb: 'Controle e destruição à distância. Magias de gelo, fogo e arcano, uma barreira que consome mana e um teleporte no lugar da esquiva.',
    playstyle: ['Ataques à distância', 'Gelo congela, fogo queima', 'Barreira em todas as direções', 'Pouca defesa'],
    difficulty: 'Média',
    base: { maxHp: 90, atk: 4, mag: 15, def: 4, spd: 1.0, crit: 0.05, critDmg: 1.5 },
    growth: { maxHp: 8, mag: 2.6, def: 0.8 },
    resource: { id: 'mana', name: 'Mana', max: 100, start: 100, regen: 9, onHit: 0, onHurt: 0, color: '#3a7ae0' },
    jumps: 1,
    dodge: { type: 'blink', dist: 76, dur: 0.16, iframes: 0.24, cd: 0.55 },
    block: { type: 'barrier', reduction: 0.6, front: false, parry: 0, drain: 14, hitCost: 0.4 },
    startWeapon: 'w_ash_staff', startArmor: 'a_ember_robe', startHelmet: 'h_ember_hood',
    attacks: {
      l1: { anim: 'atk1', startup: 0.1, active: 0.05, recovery: 0.2, mult: 0.85, poise: 8, proj: { kind: 'bolt', speed: 330, life: 0.7, w: 8, h: 6, ox: 14, oy: -19, element: 'arcane' }, next: 'l2', sfx: 'cast', magic: true },
      l2: { anim: 'atk2', startup: 0.08, active: 0.05, recovery: 0.2, mult: 0.85, poise: 8, proj: { kind: 'bolt', speed: 330, life: 0.7, w: 8, h: 6, ox: 14, oy: -17, element: 'arcane' }, next: 'l3', sfx: 'cast', magic: true },
      l3: { anim: 'atk3', startup: 0.16, active: 0.05, recovery: 0.34, mult: 1.5, poise: 25, proj: { kind: 'burst', speed: 260, life: 0.8, w: 12, h: 10, ox: 14, oy: -19, element: 'arcane', explode: 26 }, sfx: 'fire', magic: true, shake: 2 },
      heavy: { anim: 'heavy', startup: 0.36, active: 0.05, recovery: 0.34, mult: 2.2, poise: 40, proj: { kind: 'orb', speed: 200, life: 1.2, w: 14, h: 14, ox: 16, oy: -20, element: 'arcane', pierce: 4 }, sfx: 'cast', magic: true, superArmor: false },
      air: { anim: 'atk1', startup: 0.08, active: 0.05, recovery: 0.2, mult: 0.85, poise: 8, proj: { kind: 'bolt', speed: 330, life: 0.7, w: 8, h: 6, ox: 14, oy: -19, element: 'arcane', vy: 140 }, sfx: 'cast', magic: true, hover: true },
      up: { anim: 'up', startup: 0.1, active: 0.05, recovery: 0.22, mult: 0.95, poise: 8, proj: { kind: 'bolt', speed: 330, life: 0.7, w: 8, h: 6, ox: 6, oy: -30, element: 'arcane', angle: -70 }, sfx: 'cast', magic: true },
    },
    skills: {
      skill1: { id: 'icelance', name: 'Lança de Gelo', desc: 'Lança perfurante que deixa lento; três acertos congelam o alvo.', icon: 'ice', cost: 18, cd: 2.5, anim: 'atk1', startup: 0.14, active: 0.05, recovery: 0.22, type: 'projectile', mult: 1.3, poise: 15, magic: true, proj: { kind: 'ice', speed: 380, life: 0.8, w: 16, h: 6, ox: 14, oy: -19, element: 'ice', pierce: 3, status: { chill: 1 } }, sfx: 'ice' },
      skill2: { id: 'fireburst', name: 'Explosão Ígnea', desc: 'Detona uma explosão à frente que queima tudo na área.', icon: 'fire', cost: 32, cd: 7, anim: 'cast', startup: 0.3, active: 0.12, recovery: 0.3, type: 'aoe', mult: 2.2, poise: 50, magic: true, at: 70, radius: 42, status: { burn: 4 }, sfx: 'explode', shake: 4, fx: 'fire' },
      special: { id: 'storm', name: 'Tempestade Arcana', desc: 'Raios caem sobre a área à frente por 1,5 s, atordoando inimigos.', icon: 'storm', cost: 55, cd: 22, anim: 'cast', startup: 0.35, active: 0.05, recovery: 0.3, type: 'rain', count: 10, interval: 0.15, at: 90, spread: 110, mult: 1.0, poise: 20, magic: true, proj: { kind: 'lightning', element: 'arcane', status: { stun: 0.5 } }, sfx: 'thunder', shake: 3 },
    },
    talents: [
      { id: 'm_mana', name: 'Mente Vasta', desc: '+20 de mana máxima por nível.', max: 2, mods: { resMax: 20 } },
      { id: 'm_power', name: 'Canalização', desc: '+12% de dano mágico por nível.', max: 2, mods: { magDmg: 0.12 } },
      { id: 'm_freeze', name: 'Inverno Eterno', desc: 'Dois acertos de gelo já congelam.', max: 1, req: 'm_mana', mods: { freezeAt: 2 } },
      { id: 'm_burn', name: 'Combustão', desc: 'Queimaduras causam +50% e a Explosão Ígnea fica 25% maior.', max: 1, req: 'm_power', mods: { burnDmg: 0.5, fireRadius: 0.25 } },
      { id: 'm_regen', name: 'Fluxo Arcano', desc: '+30% de regeneração de mana.', max: 1, mods: { resRegen: 0.3 } },
      { id: 'm_reflect', name: 'Barreira Refletora', desc: 'A barreira devolve projéteis inimigos.', max: 1, req: 'm_regen', mods: { reflect: 1 } },
      { id: 'm_blink', name: 'Piscar Duplo', desc: 'Recarga do teleporte 40% menor.', max: 1, mods: { dodgeCd: -0.4 } },
      { id: 'm_storm', name: 'Sobrecarga', desc: 'Tempestade Arcana dispara 5 raios a mais.', max: 1, req: 'm_freeze', level: 8, mods: { stormExtra: 5 } },
    ],
    look: mageLook,
    base_pose: { aUF: 14, aLF: 40, w: 172, aUB: 18, aLB: 40 },
    anims: {
      atk1: attackAnim({ aUF: 150, aLF: 170, w: 185, lean: -4 }, { aUF: 88, aLF: 90, w: 92, lean: 12 }, { aUF: 40, aLF: 60, w: 150 }),
      atk2: attackAnim({ aUF: 30, aLF: 20, w: 60, aUB: 90, aLB: 100 }, { aUF: 95, aLF: 100, w: 98, aUB: 30, aLB: 40, lean: 14 }, { aUF: 40, aLF: 60, w: 150 }),
      atk3: attackAnim({ aUF: 175, aLF: 185, w: 190, aUB: 160, aLB: 170, lean: -10, bob: -1 }, { aUF: 90, aLF: 88, w: 90, aUB: 80, aLB: 85, lean: 18 }, { aUF: 40, aLF: 60, w: 150 }),
      heavy: attackAnim({ aUF: 185, aLF: 190, w: 195, aUB: 170, aLB: 175, lean: -14, bob: -2 }, { aUF: 92, aLF: 90, w: 90, aUB: 92, aLB: 90, lean: 22, tF: 45, tB: -30 }, { aUF: 50, aLF: 60, w: 140 }),
      up: attackAnim({ aUF: 60, aLF: 40, w: 100 }, { aUF: 160, aLF: 165, w: 165, lean: -8 }, { aUF: 60, aLF: 60, w: 160 }),
      block: { frames: 1, keys: [[0, { aUF: 60, aLF: 120, w: 170, aUB: 90, aLB: 90, lean: 4, bob: 1 }]] },
    },
  },

  archer: {
    id: 'archer', name: 'Arqueiro', title: 'Elfo do Último Bosque',
    blurb: 'Precisão e mobilidade. Flechas rápidas, disparos carregados que atravessam inimigos, armadilhas e pulo duplo.',
    playstyle: ['Ataca de longe', 'Pulo duplo e rolamento longo', 'Armadilhas imobilizam', 'Fraco no corpo a corpo'],
    difficulty: 'Média',
    base: { maxHp: 105, atk: 11, mag: 0, def: 6, spd: 1.1, crit: 0.1, critDmg: 1.6 },
    growth: { maxHp: 10, atk: 2.1, def: 1.0, crit: 0.002 },
    resource: { id: 'focus', name: 'Foco', max: 100, start: 100, regen: 12, onHit: 0, onHurt: 0, color: '#5ac85a' },
    jumps: 2,
    dodge: { type: 'roll', dur: 0.36, speed: 285, iframes: 0.26, cd: 0.3 },
    block: null,
    startWeapon: 'w_ash_bow', startArmor: 'a_scout_leather', startHelmet: 'h_scout_hood',
    attacks: {
      l1: { anim: 'shoot', startup: 0.1, active: 0.04, recovery: 0.16, mult: 0.8, poise: 6, proj: { kind: 'arrow', speed: 460, life: 0.75, w: 10, h: 3, ox: 12, oy: -18, gravity: 120 }, next: 'l2', sfx: 'arrow' },
      l2: { anim: 'shoot', startup: 0.08, active: 0.04, recovery: 0.16, mult: 0.8, poise: 6, proj: { kind: 'arrow', speed: 460, life: 0.75, w: 10, h: 3, ox: 12, oy: -18, gravity: 120 }, next: 'l3', sfx: 'arrow' },
      l3: { anim: 'shoot', startup: 0.12, active: 0.04, recovery: 0.3, mult: 0.75, poise: 10, proj: { kind: 'arrow', speed: 460, life: 0.75, w: 10, h: 3, ox: 12, oy: -18, gravity: 120, count: 2, spread: 7 }, sfx: 'arrow' },
      heavy: { anim: 'shootHeavy', startup: 0.42, active: 0.04, recovery: 0.26, mult: 2.4, poise: 35, proj: { kind: 'arrowBig', speed: 620, life: 0.8, w: 14, h: 4, ox: 12, oy: -18, pierce: 3 }, sfx: 'arrow', shake: 2 },
      air: { anim: 'shoot', startup: 0.08, active: 0.04, recovery: 0.16, mult: 0.8, poise: 6, proj: { kind: 'arrow', speed: 460, life: 0.75, w: 10, h: 3, ox: 12, oy: -18, angle: 25 }, sfx: 'arrow', hover: true },
      up: { anim: 'shootUp', startup: 0.1, active: 0.04, recovery: 0.2, mult: 0.85, poise: 6, proj: { kind: 'arrow', speed: 460, life: 0.75, w: 10, h: 3, ox: 6, oy: -26, angle: -60 }, sfx: 'arrow' },
    },
    skills: {
      skill1: { id: 'trap', name: 'Armadilha de Espinhos', desc: 'Arma uma armadilha no chão: prende e fere o primeiro inimigo que pisar.', icon: 'trap', cost: 22, cd: 5, anim: 'kneel', startup: 0.2, active: 0.05, recovery: 0.2, type: 'trap', mult: 1.6, poise: 30, at: 26, root: 2.2, life: 20, max: 2, sfx: 'gather' },
      skill2: { id: 'pierce', name: 'Flecha Perfurante', desc: 'Disparo pesado que atravessa a fila inteira e empurra os alvos.', icon: 'pierce', cost: 28, cd: 4, anim: 'shootHeavy', startup: 0.22, active: 0.05, recovery: 0.25, type: 'projectile', mult: 2.6, poise: 45, proj: { kind: 'arrowBig', speed: 700, life: 0.9, w: 16, h: 5, ox: 12, oy: -18, pierce: 99, knock: [200, -60] }, sfx: 'arrow', shake: 2 },
      special: { id: 'rain', name: 'Chuva de Flechas', desc: 'Dezenas de flechas caem sobre a área à frente.', icon: 'rain', cost: 45, cd: 18, anim: 'shootUp', startup: 0.3, active: 0.05, recovery: 0.25, type: 'rain', count: 16, interval: 0.07, at: 100, spread: 120, mult: 0.75, poise: 8, proj: { kind: 'arrowRain' }, sfx: 'arrow' },
    },
    talents: [
      { id: 'a_crit', name: 'Olho de Falcão', desc: '+6% de chance de crítico por nível.', max: 2, mods: { crit: 0.06 } },
      { id: 'a_charge', name: 'Corda Tensa', desc: '+20% de dano no disparo carregado por nível.', max: 2, mods: { heavyDmg: 0.2 } },
      { id: 'a_poison', name: 'Espinhos Venenosos', desc: 'Armadilhas envenenam.', max: 1, req: 'a_crit', mods: { trapPoison: 1 } },
      { id: 'a_volley', name: 'Aljava Farta', desc: 'O terceiro disparo do combo solta três flechas.', max: 1, req: 'a_charge', mods: { volley: 1 } },
      { id: 'a_speed', name: 'Passo Leve', desc: '+10% de velocidade de movimento.', max: 1, mods: { spd: 0.1 } },
      { id: 'a_roll', name: 'Rolamento Tático', desc: 'Depois de rolar, o próximo disparo causa +40%.', max: 1, req: 'a_speed', mods: { rollBuff: 0.4 } },
      { id: 'a_pierce', name: 'Ponta de Ferro', desc: 'Flecha Perfurante causa +25%.', max: 1, mods: { pierceDmg: 0.25 } },
      { id: 'a_rain', name: 'Tempestade de Aço', desc: 'Chuva de Flechas solta 8 flechas a mais.', max: 1, req: 'a_volley', level: 8, mods: { rainExtra: 8 } },
    ],
    look: archerLook,
    base_pose: { aUF: 40, aLF: 60, w: 75, aUB: 20, aLB: 50 },
    anims: {
      shoot: attackAnim({ aUF: 88, aLF: 90, w: 90, aUB: 82, aLB: -70, draw: 1, lean: 2 }, { aUF: 90, aLF: 90, w: 90, aUB: 70, aLB: -110, draw: 0, lean: 4 }, { aUF: 60, aLF: 70, w: 80, draw: 0 }),
      shootHeavy: attackAnim({ aUF: 90, aLF: 90, w: 90, aUB: 88, aLB: -80, draw: 1, lean: -8, tF: 35, sF: 10, tB: -30, sB: -20 }, { aUF: 90, aLF: 90, w: 90, aUB: 60, aLB: -120, draw: 0, lean: -2 }, { aUF: 60, aLF: 70, w: 80, draw: 0 }),
      shootUp: attackAnim({ aUF: 135, aLF: 140, w: 140, aUB: 120, aLB: 10, draw: 1, lean: -6 }, { aUF: 140, aLF: 140, w: 140, aUB: 100, aLB: -20, draw: 0, lean: -6 }, { aUF: 60, aLF: 70, w: 80, draw: 0 }),
      kneel: attackAnim({ bob: 4, aUF: 60, aLF: 20, tF: 80, sF: 0, tB: -10, sB: -90, lean: 20 }, { bob: 4, aUF: 70, aLF: 10, tF: 80, sF: 0, tB: -10, sB: -90, lean: 24 }, { bob: 1 }),
    },
  },

  assassin: {
    id: 'assassin', name: 'Assassino', title: 'Lâmina da Maré',
    blurb: 'Velocidade e letalidade. Combos de adagas, críticos pelas costas, um dash sombrio que atravessa inimigos e o Véu da invisibilidade.',
    playstyle: ['Muito rápido', 'Crítico ×2 pelas costas', 'Dash atravessa inimigos', 'Vida baixa: erre pouco'],
    difficulty: 'Difícil',
    base: { maxHp: 95, atk: 10, mag: 0, def: 5, spd: 1.2, crit: 0.15, critDmg: 2.0 },
    growth: { maxHp: 9, atk: 2.1, def: 0.9, crit: 0.003 },
    resource: { id: 'energy', name: 'Energia', max: 100, start: 100, regen: 18, onHit: 0, onHurt: 0, color: '#c84ad8' },
    jumps: 1,
    dodge: { type: 'dash', dur: 0.26, speed: 350, iframes: 0.3, cd: 0.25, passThrough: true, afterimage: true },
    block: null,
    backstab: 0.5,
    startWeapon: 'w_tide_daggers', startArmor: 'a_shadow_garb', startHelmet: 'h_shadow_hood',
    attacks: {
      l1: { anim: 'atk1', startup: 0.06, active: 0.06, recovery: 0.12, mult: 0.7, poise: 8, hb: { x: 4, y: -26, w: 22, h: 20 }, lunge: 90, next: 'l2', heavyNext: 'heavy', knock: [60, -20], sfx: 'swing' },
      l2: { anim: 'atk2', startup: 0.05, active: 0.06, recovery: 0.12, mult: 0.7, poise: 8, hb: { x: 4, y: -26, w: 22, h: 20 }, lunge: 90, next: 'l3', heavyNext: 'heavy', knock: [60, -20], sfx: 'swing' },
      l3: { anim: 'spin', startup: 0.06, active: 0.12, recovery: 0.12, mult: 0.9, poise: 12, hb: { x: -16, y: -28, w: 40, h: 26 }, lunge: 60, next: 'l4', knock: [90, -60], sfx: 'swing' },
      l4: { anim: 'atk4', startup: 0.1, active: 0.08, recovery: 0.26, mult: 1.4, poise: 22, hb: { x: 2, y: -30, w: 28, h: 30 }, lunge: 120, knock: [180, -100], sfx: 'swingHeavy', hitstop: 0.06, shake: 2 },
      heavy: { anim: 'lunge', startup: 0.22, active: 0.1, recovery: 0.26, mult: 1.9, poise: 30, hb: { x: 4, y: -24, w: 30, h: 16 }, lunge: 300, knock: [160, -60], sfx: 'swingHeavy', hitstop: 0.06, shake: 2 },
      air: { anim: 'air', startup: 0.06, active: 0.16, recovery: 0.16, mult: 0.9, poise: 12, hb: { x: -6, y: -22, w: 26, h: 30 }, knock: [60, 140], sfx: 'swing', plunge: 420 },
      up: { anim: 'up', startup: 0.06, active: 0.08, recovery: 0.18, mult: 0.9, poise: 12, hb: { x: -4, y: -52, w: 28, h: 44 }, knock: [30, -240], sfx: 'swing' },
    },
    skills: {
      skill1: { id: 'shadowstep', name: 'Passo Sombrio', desc: 'Teleporta para as costas do inimigo mais próximo e golpeia (crítico garantido).', icon: 'step', cost: 25, cd: 4, anim: 'atk4', startup: 0.08, active: 0.08, recovery: 0.2, type: 'teleport', range: 170, mult: 1.6, poise: 25, hb: { x: 2, y: -30, w: 28, h: 30 }, knock: [140, -80], forceCrit: true, sfx: 'stealth' },
      skill2: { id: 'fan', name: 'Leque de Lâminas', desc: 'Arremessa cinco facas envenenadas em leque.', icon: 'fan', cost: 28, cd: 5, anim: 'atk2', startup: 0.08, active: 0.05, recovery: 0.2, type: 'projectile', mult: 0.7, poise: 6, proj: { kind: 'knife', speed: 400, life: 0.5, w: 8, h: 3, ox: 10, oy: -18, count: 5, spread: 12, status: { poison: 4 } }, sfx: 'swing' },
      special: { id: 'veil', name: 'Véu', desc: 'Invisível por 3 s: inimigos perdem o alvo e o próximo golpe causa crítico ×3.', icon: 'veil', cost: 40, cd: 16, anim: 'cast', startup: 0.15, active: 0.05, recovery: 0.1, type: 'buff', buff: { id: 'veil', dur: 3, invisible: true, spd: 0.3, ambush: 3 }, sfx: 'stealth' },
    },
    talents: [
      { id: 's_atk', name: 'Lâminas Afiadas', desc: '+8% de ataque por nível.', max: 2, mods: { atkPct: 0.08 } },
      { id: 's_crit', name: 'Golpe Fatal', desc: '+25% de dano crítico por nível.', max: 2, mods: { critDmg: 0.25 } },
      { id: 's_veil', name: 'Sombra Persistente', desc: 'O Véu dura 1,5 s a mais.', max: 1, req: 's_crit', mods: { veilDur: 1.5 } },
      { id: 's_poison', name: 'Veneno Letal', desc: 'Venenos causam +60% de dano.', max: 1, req: 's_atk', mods: { poisonDmg: 0.6 } },
      { id: 's_dodge', name: 'Reflexos', desc: 'Recarga do dash 35% menor.', max: 1, mods: { dodgeCd: -0.35 } },
      { id: 's_exec', name: 'Execução', desc: '+40% de dano contra inimigos abaixo de 30% de vida.', max: 1, req: 's_dodge', mods: { execute: 0.4 } },
      { id: 's_step', name: 'Passo Duplo', desc: 'Passo Sombrio recarrega 1,5 s mais rápido e custa 10 a menos.', max: 1, mods: { stepCd: 1.5 } },
      { id: 's_reaper', name: 'Ceifador', desc: 'Abates devolvem 20 de Energia.', max: 1, req: 's_exec', level: 8, mods: { killEnergy: 20 } },
    ],
    look: assassinLook,
    base_pose: { lean: 14, bob: 1.5, aUF: 50, aLF: 100, w: 110, aUB: 40, aLB: 100, wB: 120 },
    anims: {
      atk1: attackAnim({ aUF: 30, aLF: 50, w: 50, lean: 10 }, { aUF: 95, aLF: 92, w: 92, lean: 24, tF: 40, tB: -30 }, { aUF: 50, aLF: 100, w: 110 }),
      atk2: attackAnim({ aUB: 150, aLB: 190, wB: 210, lean: 8 }, { aUB: 75, aLB: 80, wB: 60, lean: 22, tF: 40, tB: -30 }, { aUB: 40, aLB: 100, wB: 120 }),
      spin: attackAnim({ rot: 0, aUF: 90, aLF: 90, w: 90, aUB: -60, aLB: -80, wB: -80 }, { rot: 360, aUF: 90, aLF: 90, w: 90, aUB: -60, aLB: -80, wB: -80 }, { aUF: 50, aLF: 100, w: 110 }),
      atk4: attackAnim({ aUF: 170, aLF: 190, w: 200, aUB: 165, aLB: 185, wB: 200, bob: -1, lean: 0 }, { aUF: 80, aLF: 50, w: 20, aUB: 75, aLB: 45, wB: 15, lean: 26, bob: 3 }, { aUF: 50, aLF: 80, w: 90 }),
      lunge: attackAnim({ lean: -5, aUF: -20, aLF: 20, w: 60, bob: 2 }, { lean: 38, aUF: 92, aLF: 92, w: 92, tF: 70, sF: 40, tB: -50, sB: -60 }, { lean: 20 }),
      air: attackAnim({ tF: 80, sF: -10, tB: 60, sB: -50, aUF: 140, aLF: 160, w: 180 }, { aUF: 20, aLF: 10, w: 0, wB: 0, aUB: 20, aLB: 10, tF: 50, tB: 30 }, { aUF: 20, aLF: 10, w: 0, wB: 0 }),
      up: attackAnim({ aUF: 10, aLF: 0, w: -10, bob: 2 }, { aUF: 170, aLF: 180, w: 175, bob: -2, lean: -4 }, { aUF: 100, aLF: 120, w: 140 }),
      dodge: { frames: 3, keys: [[0, { lean: 40, aUF: -60, aLF: -80, aUB: -70, aLB: -90, tF: 60, sF: 30, tB: -60, sB: -70, cape: 8 }], [1, { lean: 44, aUF: -70, aLF: -90, aUB: -80, aLB: -100, tF: 64, sF: 34, tB: -64, sB: -74, cape: 10 }]] },
    },
  },
};

export const CLASS_ORDER = ['warrior', 'mage', 'archer', 'assassin'];

// Visuais do equipamento inicial (tela de escolha de classe, retratos sem perfil).
export function startVisuals(classId) {
  const c = CLASSES[classId];
  return [ITEMS[c.startArmor]?.look, ITEMS[c.startHelmet]?.look].filter(Boolean);
}

// visuals: lista de sobreposições aplicadas em ordem (colete, capacete, arma).
export function classSpriteSpec(classId, visuals = startVisuals(classId)) {
  const c = CLASSES[classId];
  const list = (Array.isArray(visuals) ? visuals : [visuals]).filter(Boolean);
  const look = Object.assign({}, c.look, ...list);
  const key = 'pc_' + classId + JSON.stringify(list);
  const g = c.base_pose;
  return { key, kind: 'humanoid', look, base: c.base_pose, anims: c.anims, genOpt: { aUF: g.aUF, aLF: g.aLF, aUB: g.aUB, armF: g.aUF, lean: (g.lean || 4) + 6 } };
}
