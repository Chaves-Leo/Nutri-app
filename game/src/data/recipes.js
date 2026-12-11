// Receitas de fabricação. Custos usam somente ouro + os quatro materiais.
export const RECIPES = {
  r_axe: { result: 'w_woodcutter_axe', cost: { gold: 30, wood: 6 } },
  r_ember_rod: { result: 'w_ember_rod', cost: { gold: 30, wood: 6 } },
  r_longbow: { result: 'w_yew_longbow', cost: { gold: 30, wood: 7 } },
  r_thorn: { result: 'w_thorn_knives', cost: { gold: 30, wood: 5 } },
  r_blackiron: { result: 'w_blackiron_blade', cost: { gold: 110, wood: 3, iron: 8 }, req: { level: 3 } },
  r_tidecaller: { result: 'w_tidecaller', cost: { gold: 110, wood: 3, iron: 8 }, req: { level: 3 } },
  r_recurve: { result: 'w_iron_recurve', cost: { gold: 110, wood: 4, iron: 7 }, req: { level: 3 } },
  r_fangs: { result: 'w_iron_fangs', cost: { gold: 110, wood: 2, iron: 8 }, req: { level: 3 } },
  r_jailer_gs: { result: 'w_jailer_greatsword', cost: { gold: 200, iron: 12, wood: 4 }, req: { flag: 'boss_grael' } },
  r_jailer_grim: { result: 'w_chain_grimoire', cost: { gold: 200, iron: 12, wood: 4 }, req: { flag: 'boss_grael' } },
  r_gullwing: { result: 'w_gullwing_bow', cost: { gold: 200, iron: 10, wood: 8 }, req: { flag: 'boss_grael' } },
  r_kris: { result: 'w_drowned_kris', cost: { gold: 200, iron: 12, wood: 3 }, req: { flag: 'boss_grael' } },
  r_rootcleaver: { result: 'w_rootcleaver', cost: { gold: 160, wood: 6, iron: 8, diamond: 1 }, req: { level: 5 } },
  r_thornwood: { result: 'w_thornwood_staff', cost: { gold: 160, wood: 8, iron: 6, diamond: 1 }, req: { level: 5 } },
  r_exile_bow: { result: 'w_exile_longbow', cost: { gold: 160, wood: 9, iron: 5, diamond: 1 }, req: { level: 5 } },
  r_wolfbite: { result: 'w_wolfbite', cost: { gold: 160, wood: 4, iron: 8, diamond: 1 }, req: { level: 5 } },
  r_barkhide: { result: 'a_barkhide', cost: { gold: 120, wood: 12, iron: 4 }, req: { level: 4 } },
  r_wolf_hood: { result: 'h_wolf_hood', cost: { gold: 90, wood: 4, iron: 3 }, req: { level: 4 } },
  r_drakmor_hammer: { result: 'w_drakmor_hammer', cost: { gold: 300, iron: 12, diamond: 2 }, req: { level: 8 } },
  r_crystal_scepter: { result: 'w_crystal_scepter', cost: { gold: 300, iron: 8, wood: 4, diamond: 2 }, req: { level: 8 } },
  r_diamond_bow: { result: 'w_diamond_bow', cost: { gold: 300, iron: 8, wood: 6, diamond: 2 }, req: { level: 8 } },
  r_diamond_fangs: { result: 'w_diamond_fangs', cost: { gold: 300, iron: 10, diamond: 2 }, req: { level: 8 } },
  r_frostiron: { result: 'a_frostiron_plate', cost: { gold: 260, iron: 14, diamond: 1 }, req: { level: 8 } },
  r_miner_helm: { result: 'h_miner_helm', cost: { gold: 140, iron: 8, wood: 4 }, req: { level: 7 } },
  r_abyss_edge: { result: 'w_abyss_edge', cost: { gold: 650, iron: 14, diamond: 3, vibranium: 1 }, req: { level: 12 } },
  r_infernal_staff: { result: 'w_infernal_staff', cost: { gold: 650, iron: 10, wood: 6, diamond: 3, vibranium: 1 }, req: { level: 12 } },
  r_cinder_bow: { result: 'w_cinder_bow', cost: { gold: 650, iron: 10, wood: 8, diamond: 3, vibranium: 1 }, req: { level: 12 } },
  r_ember_fangs: { result: 'w_ember_fangs', cost: { gold: 650, iron: 12, diamond: 3, vibranium: 1 }, req: { level: 12 } },
  r_magma_plate: { result: 'a_magma_plate', cost: { gold: 520, iron: 18, diamond: 2, vibranium: 1 }, req: { level: 12 } },
  r_forge_mask: { result: 'h_forge_mask', cost: { gold: 300, iron: 10, diamond: 2 }, req: { level: 11 } },
  r_leather_cap: { result: 'h_leather_cap', cost: { gold: 15, wood: 5 } },
  r_balm: { result: 'c_resin_balm', qty: 2, cost: { wood: 3 } },
  r_flask: { result: 'c_fire_flask', qty: 1, cost: { gold: 10, wood: 2, iron: 1 } },
};

// Custo para levar um equipamento ao nível alvo (1..5). Multiplica pelo tier do item.
export function upgradeCost(tier, target) {
  const m = tier + 1;
  switch (target) {
    case 1: return { gold: 20 * m, wood: 4 };
    case 2: return { gold: 40 * m, wood: 4, iron: 3 };
    case 3: return { gold: 80 * m, iron: 6, diamond: 1 };
    case 4: return { gold: 150 * m, iron: 4, diamond: 3 };
    case 5: return { gold: 300 * m, diamond: 4, vibranium: 2 };
    default: return null;
  }
}
export const UPGRADE_BONUS = 0.12; // +12% dos atributos base por nível
export const MAX_UPGRADE = 5;
