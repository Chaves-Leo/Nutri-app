// Lojas gerais e exclusivas. "req" condiciona o estoque ao progresso (sem economia dinâmica).
export const SHOPS = {
  ysolde: {
    id: 'ysolde', name: 'Ysolde', title: 'Mercadora do Porto', kind: 'general', region: 'vhalor', buys: true,
    greeting: 'Tudo encharcado, tudo honesto. Quase tudo.',
    stock: [
      { item: 'c_potion', price: 25 },
      { item: 'c_resin_balm', price: 14 },
      { item: 'c_big_potion', price: 70, req: { flag: 'boss_grael' } },
      { mat: 'wood', price: 6 },
      { mat: 'iron', price: 26 },
      { item: 'a_padded_coat', price: 70 },
      { item: 'h_leather_cap', price: 45 },
      { item: 't_lantern_charm', price: 80 },
    ],
  },
  bram: {
    id: 'bram', name: 'Bram', title: 'Ferreiro de Vhalor', kind: 'smith', region: 'vhalor', buys: false, forge: true, maxUpgrade: 3,
    greeting: 'Ferro do cais é ruim. Mas é ferro.',
    stock: [
      { item: 't_iron_ring', price: 90 },
      { item: 'a_iron_plate', price: 210, req: { level: 3 } },
      { item: 'a_scholar_robe', price: 210, req: { level: 3 } },
      { item: 'a_hunter_leather', price: 210, req: { level: 3 } },
      { item: 'a_night_leather', price: 210, req: { level: 3 } },
      { item: 'h_iron_greathelm', price: 170, req: { level: 3 } },
      { item: 'h_scholar_hood', price: 170, req: { level: 3 } },
      { item: 'h_hunter_hood', price: 170, req: { level: 3 } },
      { item: 'h_night_cowl', price: 170, req: { level: 3 } },
    ],
    recipes: ['r_axe', 'r_ember_rod', 'r_longbow', 'r_thorn', 'r_blackiron', 'r_tidecaller', 'r_recurve', 'r_fangs',
      'r_jailer_gs', 'r_jailer_grim', 'r_gullwing', 'r_kris', 'r_leather_cap', 'r_balm', 'r_flask'],
  },
};
