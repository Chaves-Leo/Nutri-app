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

  // ---------------- Região 3 ----------------
  main_3: {
    name: 'Cap. 3 — O Ferro Sob a Neve', main: true, region: 'drakmor', giver: 'brenna',
    stages: [
      { text: 'Fale com Brenna, a chefe da mina, na Estação da Mina.', obj: { type: 'talk', npc: 'brenna' } },
      { text: 'Suba a Encosta Gelada e atravesse o Desfiladeiro do Vento até o Cume.', obj: { type: 'flag', flag: 'reached_summit' } },
      { text: 'Derrote Torrak, o Monte que Anda.', obj: { type: 'flag', flag: 'boss_torrak' } },
      { text: 'Leve o Fragmento de Âmago até Brenna, na Estação da Mina.', obj: { type: 'talk', npc: 'brenna' } },
    ],
    rewards: { xp: 420, gold: 320, mats: { diamond: 2 } },
  },
  side_ghouls: {
    name: 'Seis Pratos Virados', region: 'drakmor', giver: 'tess',
    stages: [
      { text: 'Derrote 6 mineiros soterrados na Encosta ou nas Galerias Fundas.', obj: { type: 'kill', enemy: 'ghoul_miner', qty: 6 } },
      { text: 'Volte ao Refeitório dos Mineiros e fale com Tess.', obj: { type: 'talk', npc: 'tess' } },
    ],
    rewards: { xp: 200, gold: 120, items: [['t_miner_lamp', 1], ['c_big_potion', 2]] },
  },
  side_ore: {
    name: 'Ferro para a Forja', region: 'drakmor', giver: 'korr',
    stages: [{ text: 'Entregue 10 de Ferro a Korr, o ferreiro da Estação da Mina.', obj: { type: 'deliver', mat: 'iron', qty: 10, npc: 'korr' } }],
    rewards: { xp: 150, gold: 160, items: [['h_miner_helm', 1]] },
  },
  side_foreman: {
    name: 'O Capataz no Escuro', region: 'drakmor', giver: 'korr', giverAfter: 'side_ore', giverLevel: 9,
    stages: [
      { text: 'Encontre Gorst, o capataz, no fundo das Galerias Fundas (entrada no meio da Encosta Gelada).', obj: { type: 'flag', flag: 'elite_drakmor_galerias_84' } },
      { text: 'Conte a Korr o que aconteceu com Gorst.', obj: { type: 'talk', npc: 'korr' } },
    ],
    rewards: { xp: 320, gold: 220, items: [['t_frost_core', 1]] },
  },
  side_journal: {
    name: 'Obras da Linha', region: 'drakmor', giver: 'teodor',
    stages: [
      { text: 'Procure o diário de Teodor na plataforma mais alta das Galerias Fundas.', obj: { type: 'flag', flag: 'found_journal' } },
      { text: 'Leve o diário a Teodor, perto do trem na Estação da Mina.', obj: { type: 'talk', npc: 'teodor' } },
    ],
    rewards: { xp: 240, gold: 180, mats: { diamond: 1 } },
  },
  // ---------------- Região 4 ----------------
  main_4: {
    name: 'Cap. 4 — O Fogo Que Não Queima', main: true, region: 'forge', giver: 'ashka',
    stages: [
      { text: 'Fale com Ashka, a Mestra-Fundidora, na Plataforma da Fundição.', obj: { type: 'talk', npc: 'ashka' } },
      { text: 'Atravesse a Fundição Velha e o Rio de Magma até o Coração da Forja.', obj: { type: 'flag', flag: 'reached_core' } },
      { text: 'Derrote Vhorz, a Infernarca.', obj: { type: 'flag', flag: 'boss_vhorz' } },
      { text: 'Leve o Fragmento de Âmago até Ashka, na Plataforma da Fundição.', obj: { type: 'talk', npc: 'ashka' } },
    ],
    rewards: { xp: 650, gold: 480, mats: { vibranium: 1 } },
  },
  side_slag: {
    name: 'Cinzas do Turno', region: 'forge', giver: 'orla',
    stages: [
      { text: 'Derrote 8 servos de escória na Fundição Velha, nas Caldeiras ou no Rio de Magma.', obj: { type: 'kill', enemy: 'slag_thrall', qty: 8 } },
      { text: 'Volte ao Alojamento dos Fundidores e fale com Orla.', obj: { type: 'talk', npc: 'orla' } },
    ],
    rewards: { xp: 300, gold: 180, items: [['t_slag_charm', 1], ['c_big_potion', 2]] },
  },
  side_coal: {
    name: 'Pó de Diamante', region: 'forge', giver: 'dorn',
    stages: [{ text: 'Entregue 3 Diamantes a Dorn, o forjador da Plataforma da Fundição.', obj: { type: 'deliver', mat: 'diamond', qty: 3, npc: 'dorn' } }],
    rewards: { xp: 260, gold: 200, items: [['h_forge_mask', 1]] },
  },
  side_overseer: {
    name: 'O Martelo Atrás da Parede', region: 'forge', giver: 'dorn', giverAfter: 'side_coal', giverLevel: 13,
    stages: [
      { text: 'Encontre Halvard, o Mestre-Fundidor, no fundo das Caldeiras Submersas (entrada no meio da Fundição Velha).', obj: { type: 'flag', flag: 'elite_forge_caldeiras_84' } },
      { text: 'Conte a Dorn o que aconteceu com Halvard.', obj: { type: 'talk', npc: 'dorn' } },
    ],
    rewards: { xp: 480, gold: 300, items: [['t_overseer_seal', 1]], mats: { vibranium: 1 } },
  },
  side_ribbon: {
    name: 'O Nome da Chave', region: 'forge', giver: 'imra',
    stages: [
      { text: 'Procure o que a menina deixou cair numa plataforma alta do Rio de Magma.', obj: { type: 'flag', flag: 'found_ribbon' } },
      { text: 'Leve a fita a Imra, perto do trem na Plataforma da Fundição.', obj: { type: 'talk', npc: 'imra' } },
    ],
    rewards: { xp: 320, gold: 260, mats: { diamond: 1 } },
  },
};
