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
      { text: 'Derrote o Capitão Morrow na gruta da maré.', obj: { type: 'flag', flag: 'elite_vhalor_gruta_56' } },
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
  side_guard: {
    name: 'Ferro para a Guarda', region: 'vhalor', giver: 'huld',
    stages: [{ text: 'Entregue 5 de Ferro ao Sargento Huld, na Casa da Guarda do porto.', obj: { type: 'deliver', mat: 'iron', qty: 5, npc: 'huld' } }],
    rewards: { xp: 70, gold: 90, items: [['c_fire_flask', 2]] },
  },

  // ---------------- Região 2 ----------------
  main_2: {
    name: 'Cap. 2 — Raízes Exiladas', main: true, region: 'forest', giver: 'vessa',
    stages: [
      { text: 'Fale com Vessa, líder dos exilados, na Parada do Bosque.', obj: { type: 'talk', npc: 'vessa' } },
      { text: 'Atravesse a Trilha dos Banidos e o Brejo das Raízes até o Coração da Mata.', obj: { type: 'flag', flag: 'reached_heart' } },
      { text: 'Derrote Sythra, a Mãe-Raiz.', obj: { type: 'flag', flag: 'boss_sythra' } },
      { text: 'Leve o Fragmento de Âmago até Vessa, na Parada do Bosque.', obj: { type: 'talk', npc: 'vessa' } },
    ],
    rewards: { xp: 260, gold: 200, mats: { diamond: 1 } },
  },
  side_wolves: {
    name: 'A Matilha Cinzenta', region: 'forest', giver: 'dag',
    stages: [
      { text: 'Derrote 6 lobos cinzentos na floresta.', obj: { type: 'kill', enemy: 'wolf', qty: 6 } },
      { text: 'Volte à Parada do Bosque e fale com Dag.', obj: { type: 'talk', npc: 'dag' } },
    ],
    rewards: { xp: 120, gold: 80, items: [['h_wolf_hood', 1]] },
  },
  side_scout: {
    name: 'O Batedor Perdido', region: 'forest', giver: 'dag', giverAfter: 'side_wolves',
    stages: [
      { text: 'Procure o mapa do batedor Fenn no Brejo das Raízes.', obj: { type: 'flag', flag: 'found_scout_map' } },
      { text: 'Leve o mapa a Dag, na Parada do Bosque.', obj: { type: 'talk', npc: 'dag' } },
    ],
    rewards: { xp: 140, gold: 160, mats: { iron: 5 } },
  },
  side_alpha: {
    name: 'Presa-Velha', region: 'forest', giver: 'ilka', giverLevel: 5,
    stages: [
      { text: 'Derrote Presa-Velha, o alfa, na Toca do Alfa (entrada no meio da Trilha dos Banidos).', obj: { type: 'flag', flag: 'elite_forest_toca_58' } },
      { text: 'Conte a Ilka que o alfa caiu.', obj: { type: 'talk', npc: 'ilka' } },
    ],
    rewards: { xp: 200, gold: 150, items: [['t_alpha_fang', 1]] },
  },
  side_moths: {
    name: 'Pó nas Asas', region: 'forest', giver: 'mirra',
    stages: [
      { text: 'Derrote 5 mariposas pálidas na trilha e no brejo.', obj: { type: 'kill', enemy: 'moth', qty: 5 } },
      { text: 'Volte à Cabana da Ervanária e fale com Mirra.', obj: { type: 'talk', npc: 'mirra' } },
    ],
    rewards: { xp: 110, gold: 60, items: [['t_herb_pouch', 1], ['c_big_potion', 1]] },
  },
};
