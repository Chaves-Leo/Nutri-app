// Missões principais e secundárias. Objetivos: talk, flag, kill, deliver.
export const QUESTS = {
  main_1: {
    name: 'Cap. 1 — A Maré Negra', main: true, region: 'vhalor',
    stages: [
      { text: 'Fale com Odo, o chefe da estação, no Porto de Vhalor.', obj: { type: 'talk', npc: 'odo' } },
      { text: 'Atravesse o Cais Afogado até o Farol Quebrado.', obj: { type: 'flag', flag: 'reached_lighthouse' } },
      { text: 'Derrote Grael, o Carcereiro do Cais.', obj: { type: 'flag', flag: 'boss_grael' } },
      { text: 'Leve o Fragmento de Âmago até Odo, na estação.', obj: { type: 'talk', npc: 'odo' } },
    ],
    rewards: { xp: 120, gold: 100 },
  },
  side_wood: {
    name: 'Lenha para a Vigília', region: 'vhalor',
    stages: [{ text: 'Entregue 6 de Madeira a Maren, na fogueira do porto.', obj: { type: 'deliver', mat: 'wood', qty: 6, npc: 'maren' } }],
    rewards: { xp: 40, gold: 50, items: [['c_potion', 2]] },
  },
  side_locket: {
    name: 'O Filho de Tobb', region: 'vhalor',
    stages: [
      { text: 'Procure o filho de Tobb na gruta sob o cais.', obj: { type: 'flag', flag: 'found_locket' } },
      { text: 'Leve o medalhão a Tobb, no píer do porto.', obj: { type: 'talk', npc: 'tobb' } },
    ],
    rewards: { xp: 80, gold: 40, items: [['t_fisher_locket', 1]] },
  },
  side_captain: {
    name: 'O Capitão Que Não Afundou', region: 'vhalor',
    stages: [
      { text: 'Derrote o Capitão Morrow na gruta da maré.', obj: { type: 'kill', enemy: 'drowned_captain', qty: 1 } },
      { text: 'Conte a Bram que o capitão caiu.', obj: { type: 'talk', npc: 'bram' } },
    ],
    rewards: { xp: 120, gold: 150, mats: { iron: 6 } },
  },
};
