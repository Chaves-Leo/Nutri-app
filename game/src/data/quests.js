// Missões principais e secundárias. Objetivos: talk, flag, kill, deliver.
export const QUESTS = {
  main_1: {
    name: 'Cap. 1 — A Maré Negra', main: true, region: 'vhalor', giver: 'odo',
    stages: [
      { text: 'Fale com Odo, o chefe da estação, no Porto de Vhalor.', obj: { type: 'talk', npc: 'odo' } },
      { text: 'Atravesse o Cais Afogado até o Farol Quebrado.', obj: { type: 'flag', flag: 'reached_lighthouse' } },
      { text: 'Derrote Grael, o Carcereiro do Cais.', obj: { type: 'flag', flag: 'boss_grael' } },
      { text: 'Leve o Fragmento de Âmago até Odo, na estação.', obj: { type: 'talk', npc: 'odo' } },
    ],
    rewards: { xp: 120, gold: 100 },
  },
  side_wood: {
    name: 'Lenha para a Vigília', region: 'vhalor', giver: 'maren',
    stages: [{ text: 'Entregue 6 de Madeira a Maren, na fogueira do porto.', obj: { type: 'deliver', mat: 'wood', qty: 6, npc: 'maren' } }],
    rewards: { xp: 40, gold: 50, items: [['c_potion', 2]] },
  },
  side_locket: {
    name: 'O Filho de Tobb', region: 'vhalor', giver: 'tobb',
    stages: [
      { text: 'Procure o filho de Tobb na gruta sob o cais.', obj: { type: 'flag', flag: 'found_locket' } },
      { text: 'Leve o medalhão a Tobb, no píer do porto.', obj: { type: 'talk', npc: 'tobb' } },
    ],
    rewards: { xp: 80, gold: 40, items: [['t_fisher_locket', 1]] },
  },
  side_captain: {
    name: 'O Capitão Que Não Afundou', region: 'vhalor', giver: 'bram', giverLevel: 2,
    stages: [
      { text: 'Derrote o Capitão Morrow na gruta da maré.', obj: { type: 'kill', enemy: 'drowned_captain', qty: 1 } },
      { text: 'Conte a Bram que o capitão caiu.', obj: { type: 'talk', npc: 'bram' } },
    ],
    rewards: { xp: 120, gold: 150, mats: { iron: 6 } },
  },
  side_cellar: {
    name: 'Ratos no Porão', region: 'vhalor', giver: 'hilde',
    stages: [
      { text: 'Desça ao porão da Casa da Curandeira e derrote 6 ratazanas.', obj: { type: 'kill', enemy: 'rat', qty: 6 } },
      { text: 'Avise Hilde que o porão está limpo.', obj: { type: 'talk', npc: 'hilde' } },
    ],
    rewards: { xp: 60, gold: 40, items: [['c_big_potion', 1], ['c_potion', 2]] },
  },
  side_harpoon: {
    name: 'A Rede dos Arpoadores', region: 'vhalor', giver: 'corvin',
    stages: [
      { text: 'Derrote 4 arpoadores afogados no Cais Afogado.', obj: { type: 'kill', enemy: 'harpooner', qty: 4 } },
      { text: 'Volte à Taverna do Arpão e fale com Corvin.', obj: { type: 'talk', npc: 'corvin' } },
    ],
    rewards: { xp: 80, gold: 90, items: [['h_leather_cap', 1]] },
  },
};
