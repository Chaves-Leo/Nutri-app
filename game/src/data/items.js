// Materiais, itens e equipamentos. Tudo que o inventário aceita precisa existir aqui.

// Nomes isolados aqui para facilitar renomear (ex.: "Vibranium" antes de uma publicação comercial).
export const MATERIALS = {
  wood: { id: 'wood', name: 'Madeira', rarity: 'comum', cap: 999, color: '#a8743c', desc: 'Armas básicas, flechas e as primeiras melhorias.' },
  iron: { id: 'iron', name: 'Ferro', rarity: 'incomum', cap: 999, color: '#9aa4b0', desc: 'Armas intermediárias, armaduras e melhorias.' },
  diamond: { id: 'diamond', name: 'Diamante', rarity: 'raro', cap: 99, color: '#7ae8f0', desc: 'Melhorias avançadas e equipamentos raros.' },
  vibranium: { id: 'vibranium', name: 'Vibranium', rarity: 'lendário', cap: 50, color: '#b070ff', desc: 'Metal vivo dos Altos. Equipamentos lendários.' },
};
export const MATERIAL_ORDER = ['wood', 'iron', 'diamond', 'vibranium'];

export const RARITY = {
  comum: { name: 'Comum', color: '#c8c2b4' },
  incomum: { name: 'Incomum', color: '#6ad06a' },
  raro: { name: 'Raro', color: '#5aa8ff' },
  épico: { name: 'Épico', color: '#c070ff' },
  lendário: { name: 'Lendário', color: '#ffb030' },
};

export const SLOTS = { weapon: 'Arma', helmet: 'Capacete', armor: 'Colete', trinket: 'Amuleto' };
export const SLOT_ORDER = ['weapon', 'helmet', 'armor', 'trinket'];

// stats possíveis: atk, mag, def, maxHp, crit, critDmg, spd, resMax
// visual (armas) / look (capacetes e coletes): o que muda no desenho do personagem quando equipado
const W = (o) => ({ type: 'weapon', slot: 'weapon', stack: 1, ...o });
const A = (o) => ({ type: 'armor', slot: 'armor', stack: 1, ...o });
const H = (o) => ({ type: 'helmet', slot: 'helmet', stack: 1, ...o });
const T = (o) => ({ type: 'trinket', slot: 'trinket', stack: 1, ...o });

export const ITEMS = {
  // ---------------- Guerreiro ----------------
  w_recruit_sword: W({ name: 'Espada de Recruta', classes: ['warrior'], tier: 0, rarity: 'comum', stats: { atk: 6 }, value: 20, desc: 'Lâmina padrão da Guarda de Vhalor. Cega, mas honesta.' }),
  w_woodcutter_axe: W({ name: 'Machado do Lenhador', classes: ['warrior'], tier: 1, rarity: 'comum', stats: { atk: 10, crit: 0.03 }, value: 60, visual: { weapon: 'axe' }, desc: 'Pesado na ponta. Corta árvores e afogados com a mesma facilidade.' }),
  w_blackiron_blade: W({ name: 'Lâmina de Ferro Negro', classes: ['warrior'], tier: 2, rarity: 'incomum', stats: { atk: 16, def: 2 }, value: 180, visual: { steel: '#8a92a4' }, desc: 'Forjada por Bram com o ferro do cais. Equilibrada e resistente.' }),
  w_jailer_greatsword: W({ name: 'Montante do Carcereiro', classes: ['warrior'], tier: 2, rarity: 'raro', stats: { atk: 20, maxHp: 15 }, value: 320, visual: { weapon: 'greatsword', steel: '#6e7c84' }, desc: 'Refundida a partir das correntes de Grael. Golpes pesados ganham alcance.' }),
  w_drakmor_hammer: W({ name: 'Martelo de Drakmor', classes: ['warrior'], tier: 3, rarity: 'raro', stats: { atk: 30, def: 4 }, value: 650, visual: { weapon: 'club', wood: '#5a5a66' }, desc: 'Cabeça de pedra-viva incrustada de diamantes.' }),
  w_abyss_edge: W({ name: 'Gume do Abismo', classes: ['warrior'], tier: 4, rarity: 'épico', stats: { atk: 42, crit: 0.05 }, value: 1300, visual: { weapon: 'greatsword', steel: '#ff7a3a' }, effects: { burnChance: 0.2 }, desc: 'Ainda brilha com o calor da Forja. Pode incendiar inimigos.' }),
  w_vibrant_executioner: W({ name: 'Executora Vibrante', classes: ['warrior'], tier: 5, rarity: 'lendário', stats: { atk: 58, maxHp: 40, def: 6 }, value: 2600, visual: { weapon: 'greatsword', steel: '#c890ff' }, desc: 'A lâmina canta quando um Alto está perto.' }),
  a_guard_mail: A({ name: 'Cota da Guarda', classes: ['warrior'], tier: 0, rarity: 'comum', stats: { def: 4, maxHp: 10 }, value: 20, look: { body: '#6a707c', chest: '#a8aeb8', shoulder: '#9aa0aa', arm: '#5a606c', cape: '#8a1c1c' }, desc: 'Malha de anéis enferrujada.' }),
  h_guard_helm: H({ name: 'Elmo da Guarda', classes: ['warrior'], tier: 0, rarity: 'comum', stats: { def: 2 }, value: 20, look: { head: 'helm', helm: '#8a909a', plume: '#a82020' }, desc: 'Amassado em três lugares. Ainda serve.' }),
  h_iron_greathelm: H({ name: 'Elmo Fechado de Ferro', classes: ['warrior'], tier: 2, rarity: 'incomum', stats: { def: 6, maxHp: 15 }, value: 170, look: { head: 'helm', helm: '#c4cad4', plume: '#d8b040' }, desc: 'Visão estreita, cabeça inteira.' }),
  a_iron_plate: A({ name: 'Placas de Ferro', classes: ['warrior'], tier: 2, rarity: 'incomum', stats: { def: 10, maxHp: 30 }, value: 200, look: { body: '#7a808e', chest: '#d4dae4', shoulder: '#c4ccd8', arm: '#6a7080', cape: '#1c3a6a', armor: true }, desc: 'Pesada, mas segura.' }),

  // ---------------- Mago ----------------
  w_ash_staff: W({ name: 'Cajado de Freixo', classes: ['mage'], tier: 0, rarity: 'comum', stats: { mag: 6 }, value: 20, desc: 'Um galho com uma brasa presa na ponta.' }),
  w_ember_rod: W({ name: 'Vara de Brasas', classes: ['mage'], tier: 1, rarity: 'comum', stats: { mag: 10, resMax: 10 }, value: 60, visual: { glow: '#ffb040' }, desc: 'Madeira tratada em resina. Aquece as mãos.' }),
  w_tidecaller: W({ name: 'Chamador de Marés', classes: ['mage'], tier: 2, rarity: 'incomum', stats: { mag: 16, resMax: 15 }, value: 180, visual: { glow: '#4ad8ff' }, desc: 'Ferro e coral. Sussurra quando chove.' }),
  w_chain_grimoire: W({ name: 'Grimório Acorrentado', classes: ['mage'], tier: 2, rarity: 'raro', stats: { mag: 21, crit: 0.04 }, value: 320, visual: { glow: '#a0ff70', offhand: 'book', offColor: '#3a4a3a' }, desc: 'Páginas presas pelas correntes de Grael. Algo lá dentro ainda lê.' }),
  w_crystal_scepter: W({ name: 'Cetro de Cristal', classes: ['mage'], tier: 3, rarity: 'raro', stats: { mag: 31, resMax: 20 }, value: 650, visual: { glow: '#9af0ff' }, desc: 'Diamante lapidado em lente.' }),
  w_infernal_staff: W({ name: 'Cajado Infernal', classes: ['mage'], tier: 4, rarity: 'épico', stats: { mag: 44, crit: 0.05 }, value: 1300, visual: { glow: '#ff4a1a' }, effects: { burnChance: 0.25 }, desc: 'Arde sem consumir-se.' }),
  w_star_of_altos: W({ name: 'Estrela dos Altos', classes: ['mage'], tier: 5, rarity: 'lendário', stats: { mag: 60, resMax: 40, maxHp: 20 }, value: 2600, visual: { glow: '#d090ff' }, desc: 'Um pedaço de céu antigo.' }),
  a_ember_robe: A({ name: 'Manto de Brasas', classes: ['mage'], tier: 0, rarity: 'comum', stats: { def: 2, resMax: 10 }, value: 20, look: { body: '#5a2a6e', robe: '#40205a', arm: '#5a2a6e', chest: '#c09a40' }, desc: 'Barra chamuscada de tanto treinar.' }),
  h_ember_hood: H({ name: 'Capuz de Brasas', classes: ['mage'], tier: 0, rarity: 'comum', stats: { def: 1, resMax: 5 }, value: 20, look: { head: 'hood', hood: '#40205a', eye: '#ffb040' }, desc: 'Cheira a fumaça e a livros velhos.' }),
  h_scholar_hood: H({ name: 'Capuz do Erudito', classes: ['mage'], tier: 2, rarity: 'incomum', stats: { def: 3, mag: 3, resMax: 10 }, value: 170, look: { head: 'hood', hood: '#1e2a52', eye: '#7ad8ff' }, desc: 'O forro tem fórmulas costuradas.' }),
  a_scholar_robe: A({ name: 'Veste do Erudito', classes: ['mage'], tier: 2, rarity: 'incomum', stats: { def: 5, mag: 4, resMax: 20 }, value: 200, look: { body: '#2a3a6a', robe: '#1e2a52', arm: '#2a3a6a', chest: '#d8b860', trim: '#d8b860' }, desc: 'Bordada com runas de foco.' }),

  // ---------------- Arqueiro ----------------
  w_ash_bow: W({ name: 'Arco de Freixo', classes: ['archer'], tier: 0, rarity: 'comum', stats: { atk: 6 }, value: 20, desc: 'Simples e confiável.' }),
  w_yew_longbow: W({ name: 'Arco Longo de Teixo', classes: ['archer'], tier: 1, rarity: 'comum', stats: { atk: 10, crit: 0.03 }, value: 60, visual: { wood: '#a07038' }, desc: 'Mais tensão, mais alcance.' }),
  w_iron_recurve: W({ name: 'Recurvo de Ferro', classes: ['archer'], tier: 2, rarity: 'incomum', stats: { atk: 16, crit: 0.04 }, value: 180, visual: { wood: '#7a808a' }, desc: 'Pontas reforçadas com ferro do cais.' }),
  w_gullwing_bow: W({ name: 'Asa de Gaivota', classes: ['archer'], tier: 2, rarity: 'raro', stats: { atk: 19, spd: 0.05, crit: 0.05 }, value: 320, visual: { wood: '#d8d0c0' }, desc: 'Leve como o vento do farol.' }),
  w_diamond_bow: W({ name: 'Arco Diamantino', classes: ['archer'], tier: 3, rarity: 'raro', stats: { atk: 29, crit: 0.06 }, value: 650, visual: { wood: '#8ae0f0' }, desc: 'A corda vibra em nota pura.' }),
  w_cinder_bow: W({ name: 'Arco das Cinzas', classes: ['archer'], tier: 4, rarity: 'épico', stats: { atk: 41, crit: 0.08 }, value: 1300, visual: { wood: '#c04a20' }, effects: { burnChance: 0.2 }, desc: 'Flechas saem em brasa.' }),
  w_skyrender: W({ name: 'Rasga-Céus', classes: ['archer'], tier: 5, rarity: 'lendário', stats: { atk: 56, crit: 0.1, spd: 0.05 }, value: 2600, visual: { wood: '#b080ff' }, desc: 'Dizem que derrubou um Alto em voo.' }),
  a_scout_leather: A({ name: 'Couro de Batedor', classes: ['archer', 'assassin'], tier: 0, rarity: 'comum', stats: { def: 3, maxHp: 5 }, value: 20, look: { body: '#4e5e32', arm: '#3e4c28', chest: '#8a7a4a', cape: '#2a3c22' }, desc: 'Leve e silencioso.' }),
  h_scout_hood: H({ name: 'Capuz de Batedor', classes: ['archer'], tier: 0, rarity: 'comum', stats: { def: 1, crit: 0.01 }, value: 20, look: { head: 'hood', hood: '#30502c' }, desc: 'Verde-musgo. Some entre as árvores.' }),
  h_hunter_hood: H({ name: 'Capuz de Caçador', classes: ['archer'], tier: 2, rarity: 'incomum', stats: { def: 4, crit: 0.03 }, value: 170, look: { head: 'hood', hood: '#5a3a22', mask: '#3a2a1a' }, desc: 'Couro curtido, com máscara contra o vento.' }),
  a_hunter_leather: A({ name: 'Couro de Caçador', classes: ['archer'], tier: 2, rarity: 'incomum', stats: { def: 7, crit: 0.03, maxHp: 15 }, value: 200, look: { body: '#5a4028', arm: '#4a3420', chest: '#9a7a48', shoulder: '#80848c', cape: '#3a2a1a' }, desc: 'Reforços de ferro nos ombros.' }),

  // ---------------- Assassino ----------------
  w_tide_daggers: W({ name: 'Adagas da Maré', classes: ['assassin'], tier: 0, rarity: 'comum', stats: { atk: 5, crit: 0.02 }, value: 20, desc: 'Duas lâminas curtas de pescador.' }),
  w_thorn_knives: W({ name: 'Facas de Espinheiro', classes: ['assassin'], tier: 1, rarity: 'comum', stats: { atk: 9, crit: 0.04 }, value: 60, desc: 'Cabo de madeira dura, lâmina fina.' }),
  w_iron_fangs: W({ name: 'Presas de Ferro', classes: ['assassin'], tier: 2, rarity: 'incomum', stats: { atk: 15, crit: 0.05 }, value: 180, visual: { steel: '#9aa2b0' }, desc: 'Serrilhadas. Feitas para não soltar.' }),
  w_drowned_kris: W({ name: 'Kris dos Afogados', classes: ['assassin'], tier: 2, rarity: 'raro', stats: { atk: 18, crit: 0.06, critDmg: 0.2 }, value: 320, visual: { steel: '#6ad0b0' }, desc: 'Lâminas onduladas tiradas do cais. Sempre úmidas.' }),
  w_diamond_fangs: W({ name: 'Presas Diamantinas', classes: ['assassin'], tier: 3, rarity: 'raro', stats: { atk: 27, crit: 0.07 }, value: 650, visual: { steel: '#9af0ff' }, desc: 'Cortam pedra.' }),
  w_ember_fangs: W({ name: 'Presas de Brasa', classes: ['assassin'], tier: 4, rarity: 'épico', stats: { atk: 38, crit: 0.08, critDmg: 0.2 }, value: 1300, visual: { steel: '#ff7a3a' }, effects: { burnChance: 0.2 }, desc: 'Cauterizam o corte que abrem.' }),
  w_void_fangs: W({ name: 'Presas do Vazio', classes: ['assassin'], tier: 5, rarity: 'lendário', stats: { atk: 52, crit: 0.12, critDmg: 0.4 }, value: 2600, visual: { steel: '#b070ff' }, desc: 'Não refletem luz alguma.' }),
  a_shadow_garb: A({ name: 'Traje das Sombras', classes: ['assassin'], tier: 0, rarity: 'comum', stats: { def: 2, crit: 0.02 }, value: 20, look: { body: '#2c2634', arm: '#24202c', cape: '#4a1430' }, desc: 'Tecido escuro, costuras abafadas.' }),
  h_shadow_hood: H({ name: 'Capuz das Sombras', classes: ['assassin'], tier: 0, rarity: 'comum', stats: { def: 1, crit: 0.01 }, value: 20, look: { head: 'hood', hood: '#1c1a24', mask: '#3a1830', eye: '#ff4060' }, desc: 'Só os olhos ficam de fora.' }),
  h_night_cowl: H({ name: 'Capuz Noturno', classes: ['assassin'], tier: 2, rarity: 'incomum', stats: { def: 3, crit: 0.03, critDmg: 0.1 }, value: 170, look: { head: 'hood', hood: '#101622', mask: '#202838', eye: '#7af0ff' }, desc: 'Tingido com tinta de lula.' }),
  a_night_leather: A({ name: 'Couro Noturno', classes: ['assassin'], tier: 2, rarity: 'incomum', stats: { def: 6, crit: 0.04, spd: 0.04 }, value: 200, look: { body: '#1c2230', arm: '#161a26', chest: '#3a4458', shoulder: '#2a3242', cape: '#141a2a' }, desc: 'Absorve a luz das lanternas.' }),

  // ---------------- Floresta dos Exilados (tier 3, primeiro diamante) ----------------
  w_rootcleaver: W({ name: 'Fende-Raiz', classes: ['warrior'], tier: 3, rarity: 'raro', stats: { atk: 24, def: 2, maxHp: 10 }, value: 420, visual: { weapon: 'axe', steel: '#a8c890', wood: '#3a2a18' }, desc: 'Machado de lenhador exilado, gume de diamante. Abre caminho e costelas.' }),
  w_thornwood_staff: W({ name: 'Cajado de Espinheira', classes: ['mage'], tier: 3, rarity: 'raro', stats: { mag: 25, resMax: 15 }, value: 420, visual: { glow: '#a0ff60', wood: '#3a2a18' }, desc: 'Um galho vivo da Mata. A ponta ainda floresce.' }),
  w_exile_longbow: W({ name: 'Arco do Exílio', classes: ['archer'], tier: 3, rarity: 'raro', stats: { atk: 23, crit: 0.05 }, value: 420, visual: { wood: '#4a6a2a' }, desc: 'Teixo da floresta e corda de tripa de lobo. Não erra duas vezes.' }),
  w_wolfbite: W({ name: 'Mordida de Lobo', classes: ['assassin'], tier: 3, rarity: 'raro', stats: { atk: 22, crit: 0.06, critDmg: 0.15 }, value: 420, visual: { steel: '#d8d0b0' }, desc: 'Presas do alfa presas em cabo de osso.' }),
  a_barkhide: A({ name: 'Couraça de Casca', classes: null, tier: 3, rarity: 'incomum', stats: { def: 9, maxHp: 25 }, value: 260, look: { body: '#4a3a24', chest: '#6a5a3a', shoulder: '#5a4a30', arm: '#3e3020', cape: '#2a4020' }, desc: 'Casca endurecida em resina, presa com tiras de couro. Qualquer classe veste.' }),
  h_wolf_hood: H({ name: 'Capuz de Lobo', classes: null, tier: 3, rarity: 'incomum', stats: { def: 4, crit: 0.03, maxHp: 8 }, value: 200, look: { head: 'hood', hood: '#6a6662', mask: '#3a3632' }, desc: 'Pele de lobo cinzento. Os outros lobos hesitam.' }),
  t_alpha_fang: T({ name: 'Presa do Alfa', classes: null, tier: 3, rarity: 'raro', stats: { atk: 4, mag: 4, crit: 0.05 }, value: 280, desc: 'O dente de Presa-Velha. Ilka o furou e passou um cordão.' }),
  t_root_heart: T({ name: 'Coração de Raiz', classes: null, tier: 3, rarity: 'raro', stats: { maxHp: 40, def: 3, resMax: 10 }, value: 400, desc: 'Um nó de raiz que ainda pulsa. Tirado do peito de Sythra.' }),
  t_herb_pouch: T({ name: 'Bolsa de Ervas', classes: null, tier: 2, rarity: 'incomum', stats: { maxHp: 20, resMax: 10 }, value: 150, desc: 'Mirra costurou ervas secas no forro. Cheira a chuva.' }),

  // ---------------- Montanhas de Drakmor (tier 3–4, diamante e o primeiro vibranium) ----------------
  a_frostiron_plate: A({ name: 'Couraça de Ferro-Gelo', classes: null, tier: 3, rarity: 'raro', stats: { def: 13, maxHp: 40 }, value: 480, look: { body: '#5a6a80', chest: '#b8c8dc', shoulder: '#9ab0c8', arm: '#4a5a70', cape: '#2a4a6a', armor: true }, desc: 'Ferro temperado na neve de Drakmor. Fria ao toque, quente por dentro.' }),
  h_miner_helm: H({ name: 'Capacete de Mineiro', classes: null, tier: 3, rarity: 'incomum', stats: { def: 5, maxHp: 15, crit: 0.02 }, value: 220, look: { head: 'cap', helm: '#a08a3a' }, desc: 'Latão amassado com uma lamparina apagada na frente. Korr jura que dá sorte.' }),
  t_miner_lamp: T({ name: 'Lamparina de Mineiro', classes: null, tier: 2, rarity: 'incomum', stats: { maxHp: 20, crit: 0.04 }, value: 160, desc: 'Tess acendeu com o último óleo da cozinha. Não apaga com vento.' }),
  t_frost_core: T({ name: 'Núcleo de Geada', classes: null, tier: 3, rarity: 'raro', stats: { atk: 6, mag: 6, resMax: 15 }, value: 360, desc: 'Arrancado da picareta de Gorst. Uma pedra de gelo que não derrete.' }),
  t_granite_heart: T({ name: 'Coração de Granito', classes: null, tier: 4, rarity: 'épico', stats: { maxHp: 60, def: 6 }, value: 700, desc: 'Um pedaço do peito de Torrak. Pesa como uma promessa.' }),

  // ---------------- Forja do Abismo (tier 4, vibranium) ----------------
  a_magma_plate: A({ name: 'Couraça de Magma-Aço', classes: null, tier: 4, rarity: 'épico', stats: { def: 18, maxHp: 60 }, value: 900, look: { body: '#4a2a24', chest: '#8a3a1a', shoulder: '#6a5a58', arm: '#3a2622', cape: '#6a1a0a', armor: true }, desc: 'Aço temperado em lava, com veios de vibranium. Ainda está morna.' }),
  h_forge_mask: H({ name: 'Máscara de Fundidor', classes: null, tier: 4, rarity: 'raro', stats: { def: 8, maxHp: 25, atk: 3, mag: 3 }, value: 420, look: { head: 'helm', helm: '#3a3034', plume: '#ff7a2a' }, desc: 'Ferro grosso com uma fenda estreita. Feita para olhar dentro da fornalha.' }),
  t_slag_charm: T({ name: 'Amuleto de Escória', classes: null, tier: 3, rarity: 'raro', stats: { maxHp: 35, def: 4, resMax: 10 }, value: 380, desc: 'Escória fundida em forma de gota. Orla diz que espanta o calor.' }),
  t_overseer_seal: T({ name: 'Selo do Mestre-Fundidor', classes: null, tier: 4, rarity: 'épico', stats: { atk: 8, mag: 8, crit: 0.04 }, value: 760, desc: 'O selo que Halvard punha em cada lâmina aprovada. Nenhuma voltou.' }),
  t_infernal_heart: T({ name: 'Coração Infernal', classes: null, tier: 4, rarity: 'épico', stats: { atk: 6, mag: 6, maxHp: 30 }, value: 900, effects: { burnChance: 0.1 }, desc: 'Uma brasa da coroa de Vhorz. Seus golpes às vezes incendeiam.' }),

  // ---------------- Comuns a todas as classes ----------------
  a_padded_coat: A({ name: 'Gibão Acolchoado', classes: null, tier: 1, rarity: 'comum', stats: { def: 4, maxHp: 12 }, value: 70, look: { body: '#7a6a4a', arm: '#6a5a3a', chest: '#a89060' }, desc: 'Qualquer um veste. Ninguém fica bonito.' }),
  h_leather_cap: H({ name: 'Elmo de Couro', classes: null, tier: 1, rarity: 'comum', stats: { def: 2, maxHp: 6 }, value: 45, look: { head: 'cap', helm: '#7a5a38' }, desc: 'Couro fervido e rebites. Melhor que nada.' }),
  t_lantern_charm: T({ name: 'Amuleto da Lanterna', classes: null, tier: 1, rarity: 'comum', stats: { maxHp: 15 }, value: 80, desc: 'Um caco de vidro do farol, ainda morno.' }),
  t_iron_ring: T({ name: 'Anel de Ferro', classes: null, tier: 1, rarity: 'comum', stats: { def: 3, atk: 2, mag: 2 }, value: 90, desc: 'Grosso e sem adornos.' }),
  t_jailer_link: T({ name: 'Elo do Carcereiro', classes: null, tier: 2, rarity: 'raro', stats: { maxHp: 30, def: 4 }, value: 300, effects: { thorns: 0.15 }, desc: 'Um elo da corrente de Grael. Devolve 15% do dano corpo a corpo recebido.' }),
  t_fisher_locket: T({ name: 'Medalhão do Pescador', classes: null, tier: 1, rarity: 'incomum', stats: { crit: 0.05, resMax: 10 }, value: 120, desc: 'Tem o retrato de um menino. Tobb o deu a você.' }),

  // ---------------- Consumíveis ----------------
  c_potion: { type: 'consumable', name: 'Poção de Cura', stack: 9, rarity: 'comum', value: 25, use: { heal: 0.4 }, desc: 'Recupera 40% da vida.' },
  c_big_potion: { type: 'consumable', name: 'Poção Grande', stack: 5, rarity: 'incomum', value: 70, use: { heal: 0.8 }, desc: 'Recupera 80% da vida.' },
  c_resin_balm: { type: 'consumable', name: 'Bálsamo de Resina', stack: 9, rarity: 'comum', value: 12, use: { heal: 0.2, regen: 10 }, desc: 'Recupera 20% da vida e regenera por 10 s. Feito com madeira.' },
  c_fire_flask: { type: 'consumable', name: 'Frasco de Piche', stack: 5, rarity: 'incomum', value: 40, use: { throw: 'fire' }, desc: 'Arremessa piche em chamas (dano em área + queimadura).' },

  // ---------------- Itens-chave ----------------
  k_amago_vhalor: { type: 'key', name: 'Fragmento de Âmago (Vhalor)', stack: 1, rarity: 'lendário', value: 0, desc: 'Um coração de deus do tamanho de um punho. Ainda bate.' },
  k_amago_forest: { type: 'key', name: 'Fragmento de Âmago (Floresta)', stack: 1, rarity: 'lendário', value: 0, desc: 'Verde e quente como seiva. Bate devagar, como quem dorme.' },
  k_amago_drakmor: { type: 'key', name: 'Fragmento de Âmago (Drakmor)', stack: 1, rarity: 'lendário', value: 0, desc: 'Azul e gelado. Bate forte, como um martelo na bigorna.' },
  k_amago_forge: { type: 'key', name: 'Fragmento de Âmago (Forja)', stack: 1, rarity: 'lendário', value: 0, desc: 'Vermelho e quente demais para segurar sem luva. Bate rápido, como quem tem pressa.' },
  k_ember_ribbon: { type: 'key', name: 'Fita Chamuscada', stack: 1, rarity: 'raro', value: 0, desc: 'Uma fita de cabelo cor de brasa, queimada nas pontas. Bordado: "L."' },
  k_engineer_journal: { type: 'key', name: 'Diário do Engenheiro', stack: 1, rarity: 'raro', value: 0, desc: 'Capa de couro congelada. Plantas dos trilhos e anotações sobre "o Maquinista".' },
  k_scout_map: { type: 'key', name: 'Mapa do Batedor', stack: 1, rarity: 'incomum', value: 0, desc: 'Couro riscado a carvão. Mostra trilhas até as montanhas de Drakmor.' },
  k_tobb_locket: { type: 'key', name: 'Medalhão Encharcado', stack: 1, rarity: 'comum', value: 0, desc: 'Encontrado nas grutas sob o cais. Pertence ao filho de Tobb.' },
};

export function itemDef(id) { return ITEMS[id] || null; }
export function isEquipment(def) { return !!def && (def.type === 'weapon' || def.type === 'helmet' || def.type === 'armor' || def.type === 'trinket'); }
export function canClassUse(def, classId) { return !!def && (!def.classes || def.classes.includes(classId)); }
