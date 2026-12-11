import test from 'node:test';
import assert from 'node:assert/strict';
import { newProfile } from '../../src/systems/profile.js';
import * as inv from '../../src/systems/inventory.js';
import { computeStats } from '../../src/systems/stats.js';
import { craft, recipeStatus, upgrade, upgradeStatus } from '../../src/systems/crafting.js';
import { buy, sell, shopStock, canSell } from '../../src/systems/shop.js';
import { addXp, xpToNext, learnTalent, talentPoints } from '../../src/systems/progression.js';
import * as quests from '../../src/systems/quests.js';
import { serialize, deserialize, sanitizeProfile } from '../../src/systems/save.js';
import { computeDamage } from '../../src/systems/combat.js';
import { CLASS_ORDER } from '../../src/data/classes.js';

test('perfil novo de cada classe tem arma e armadura equipadas', () => {
  for (const c of CLASS_ORDER) {
    const p = newProfile(c);
    assert.ok(p.equipment.weapon, c);
    assert.ok(p.equipment.armor, c);
    assert.equal(inv.countItem(p, 'c_potion'), 3);
    const s = computeStats(p);
    assert.ok(s.maxHp > 50 && s.power > 0, c);
  }
});

test('inventário: pilhas, limite e remoção', () => {
  const p = newProfile('warrior');
  assert.equal(inv.addItem(p, 'c_potion', 10).added, 6); // pilha máx 9
  assert.equal(inv.countItem(p, 'c_potion'), 9);
  assert.equal(inv.addItem(p, 'nao_existe').ok, false);
  assert.equal(inv.addItem(p, 'c_potion', -1).ok, false);
  assert.equal(inv.addItem(p, 'c_potion', 1.5).ok, false);
  assert.ok(inv.removeById(p, 'c_potion', 9));
  assert.equal(inv.countItem(p, 'c_potion'), 0);
  assert.equal(inv.removeById(p, 'c_potion', 1), false);
  // arma equipada não pode ser removida
  assert.equal(inv.removeItem(p, p.equipment.weapon, 1), false);
  // item-chave é único
  inv.addItem(p, 'k_amago_vhalor'); inv.addItem(p, 'k_amago_vhalor');
  assert.equal(inv.countItem(p, 'k_amago_vhalor'), 1);
});

test('materiais respeitam limite e custos são atômicos', () => {
  const p = newProfile('mage');
  assert.equal(inv.addMaterial(p, 'vibranium', 999), 50);
  assert.equal(inv.addMaterial(p, 'ouro', 5), 0);
  assert.equal(inv.addMaterial(p, 'wood', -3), 0);
  p.gold = 10; p.materials.wood = 5;
  assert.equal(inv.payCost(p, { gold: 5, wood: 6 }), false);
  assert.equal(p.gold, 10); assert.equal(p.materials.wood, 5);
  assert.equal(inv.payCost(p, { gold: 5, wood: 5 }), true);
  assert.equal(p.gold, 5); assert.equal(p.materials.wood, 0);
  assert.equal(inv.checkCost(p, { gold: -1 }).ok, false);
});

test('equipar respeita classe e slot', () => {
  const p = newProfile('archer');
  const r = inv.addItem(p, 'w_recruit_sword');
  assert.equal(inv.equip(p, r.uid).ok, false);
  const before = computeStats(p).def;
  const t = inv.addItem(p, 't_iron_ring');
  assert.equal(inv.equip(p, t.uid).ok, true);
  assert.ok(computeStats(p).def > before);
  assert.equal(inv.unequip(p, 'weapon'), false);
});

test('fabricação e melhoria validam requisitos e consomem só ao confirmar', () => {
  const p = newProfile('warrior');
  p.gold = 0;
  assert.equal(recipeStatus(p, 'r_axe').ok, false);
  assert.equal(craft(p, 'r_axe').ok, false);
  p.gold = 100; p.materials.wood = 10;
  const r = craft(p, 'r_axe');
  assert.equal(r.ok, true);
  assert.equal(p.gold, 70); assert.equal(p.materials.wood, 4);
  assert.equal(recipeStatus(p, 'r_ember_rod').ok, false); // outra classe
  assert.equal(recipeStatus(p, 'r_jailer_gs').locked, true); // história
  const st = upgradeStatus(p, r.uid, 3);
  assert.equal(st.to, 1);
  assert.ok(st.after.atk > st.before.atk);
  p.materials.wood = 0;
  assert.equal(upgrade(p, r.uid, 3).ok, false);
  p.materials.wood = 4;
  assert.equal(upgrade(p, r.uid, 3).ok, true);
  assert.equal(upgradeStatus(p, r.uid, 1).ok, false); // limite do ferreiro
});

test('loja: compra, limites, venda e proteção de itens', () => {
  const p = newProfile('assassin');
  p.gold = 30;
  const stock = shopStock(p, 'ysolde');
  const potion = stock.find((s) => s.entry.item === 'c_potion');
  assert.equal(buy(p, 'ysolde', potion.index, 1).ok, true);
  assert.equal(p.gold, 5);
  assert.equal(buy(p, 'ysolde', potion.index, 1).ok, false);
  const big = stock.find((s) => s.entry.item === 'c_big_potion');
  assert.equal(big.available, false);
  p.gold = 1000;
  assert.equal(buy(p, 'ysolde', big.index, 1).ok, false);
  assert.equal(canSell(p, 'ysolde', p.equipment.weapon).ok, false);
  assert.equal(canSell(p, 'bram', p.equipment.weapon).ok, false);
  const extra = inv.addItem(p, 't_iron_ring');
  const g = p.gold;
  assert.equal(sell(p, 'ysolde', extra.uid).ok, true);
  assert.ok(p.gold > g);
  assert.equal(sell(p, 'ysolde', extra.uid).ok, false);
});

test('experiência, níveis e talentos', () => {
  const p = newProfile('warrior');
  assert.equal(addXp(p, xpToNext(1)), 1);
  assert.equal(p.level, 2);
  assert.equal(talentPoints(p), 1);
  assert.equal(learnTalent(p, 'w_parry').ok, false); // requisito
  assert.equal(learnTalent(p, 'w_hp').ok, true);
  assert.equal(learnTalent(p, 'w_hp').ok, false); // sem pontos
  assert.ok(computeStats(p).maxHp > 150);
  addXp(p, 1e9);
  assert.equal(p.level, 30);
});

test('missões: estágios, recompensas únicas e auto-avanço por flag', () => {
  const p = newProfile('mage');
  p.flags.found_locket = true;
  quests.startQuest(p, 'side_locket');
  assert.equal(quests.questStage(p, 'side_locket'), 1); // já tinha o medalhão
  const g = p.gold;
  const ev = quests.talkTo(p, 'side_locket', 'tobb');
  assert.equal(ev.completed, true);
  assert.ok(p.gold > g);
  assert.equal(inv.countItem(p, 't_fisher_locket'), 1);
  assert.equal(quests.talkTo(p, 'side_locket', 'tobb'), null);
  assert.equal(inv.countItem(p, 't_fisher_locket'), 1);
  quests.startQuest(p, 'side_wood');
  assert.equal(quests.deliver(p, 'side_wood'), null);
  p.materials.wood = 7;
  assert.equal(quests.deliver(p, 'side_wood').completed, true);
  assert.equal(p.materials.wood, 1);
  quests.startQuest(p, 'side_captain');
  quests.notifyKill(p, 'drowned');
  assert.equal(quests.questStage(p, 'side_captain'), 0);
  p.flags.elite_vhalor_gruta_56 = true; // Morrow caiu
  quests.notifyFlag(p, 'elite_vhalor_gruta_56');
  assert.equal(quests.questStage(p, 'side_captain'), 1);
});

test('missões: elite morto antes da missão não trava (início e saves antigos)', () => {
  const p = newProfile('warrior');
  p.flags.elite_forest_toca_58 = true; // Presa-Velha já morto
  quests.startQuest(p, 'side_alpha');
  assert.equal(quests.questStage(p, 'side_alpha'), 1);
  // save antigo: missão iniciada antes, flag cumprida depois sem aviso
  const q = newProfile('archer');
  quests.startQuest(q, 'side_captain');
  q.flags.elite_vhalor_gruta_56 = true;
  const ev = quests.resyncQuests(q);
  assert.equal(ev.length, 1);
  assert.equal(quests.questStage(q, 'side_captain'), 1);
  assert.equal(quests.resyncQuests(q).length, 0);
});

test('floresta: áreas, portas, inimigos e chefe consistentes', async () => {
  const { AREAS, resolveSpawn, getLevel } = await import('../../src/world/areas/index.js');
  const { ENEMIES } = await import('../../src/data/enemies.js');
  const { REGIONS } = await import('../../src/data/regions.js');
  const { QUESTS } = await import('../../src/data/quests.js');
  assert.equal(REGIONS.forest.built, true);
  assert.ok(AREAS[REGIONS.forest.station.area]);
  const forest = Object.values(AREAS).filter((a) => a.region === 'forest');
  assert.ok(forest.length >= 6);
  for (const a of forest) {
    const lvl = getLevel(a.id);
    assert.ok(lvl.w > 10 && lvl.h >= 17, a.id);
    for (const o of a.objects) if (o.type === 'door') assert.ok(resolveSpawn(o.to, o.spawn), `${a.id} → ${o.to}:${o.spawn}`);
    for (const v of Object.values(a.legend)) assert.ok(ENEMIES[v], v);
  }
  assert.ok(forest.some((a) => a.objects.some((o) => o.type === 'boss' && o.id === 'sythra')));
  // o elite da toca bate com a flag da missão
  const toca = getLevel('forest_toca');
  const m = toca.markers.find((k) => k.ch === 'M');
  assert.equal(QUESTS.side_alpha.stages[0].obj.flag, `elite_forest_toca_${m.tx}`);
  // diamante existe na região (primeira fonte do material)
  assert.ok(forest.some((a) => getLevel(a.id).markers.some((k) => k.ch === 'D')));
});

test('drakmor: áreas, portas, inimigos, chefe, missões e liberação do trem consistentes', async () => {
  const { AREAS, resolveSpawn, getLevel } = await import('../../src/world/areas/index.js');
  const { ENEMIES } = await import('../../src/data/enemies.js');
  const { REGIONS } = await import('../../src/data/regions.js');
  const { QUESTS } = await import('../../src/data/quests.js');
  const { NPCS } = await import('../../src/data/npcs.js');
  const { SHOPS } = await import('../../src/data/shops.js');
  const { RECIPES } = await import('../../src/data/recipes.js');
  const { ITEMS } = await import('../../src/data/items.js');
  assert.equal(REGIONS.drakmor.built, true);
  assert.ok(AREAS[REGIONS.drakmor.station.area]);
  const dk = Object.values(AREAS).filter((a) => a.region === 'drakmor');
  assert.ok(dk.length >= 6);
  for (const a of dk) {
    const lvl = getLevel(a.id);
    assert.ok(lvl.w > 10 && lvl.h >= 17, a.id);
    for (const o of a.objects) {
      if (o.type === 'door') assert.ok(resolveSpawn(o.to, o.spawn), `${a.id} → ${o.to}:${o.spawn}`);
      if (o.type === 'npc') assert.ok(NPCS[o.id], o.id);
      if (o.type === 'keyitem') assert.ok(ITEMS[o.item], o.item);
    }
    for (const v of Object.values(a.legend)) assert.ok(ENEMIES[v], v);
    for (const k of Object.keys(a.chests || {})) { const [x, y] = k.split(',').map(Number); assert.ok(lvl.markers.some((m) => m.ch === 'H' && m.tx === x && m.ty === y), `${a.id} baú ${k}`); }
  }
  assert.ok(dk.some((a) => a.objects.some((o) => o.type === 'boss' && o.id === 'torrak')));
  const gal = getLevel('drakmor_galerias');
  const m = gal.markers.find((k) => k.ch === 'G');
  assert.equal(QUESTS.side_foreman.stages[0].obj.flag, `elite_drakmor_galerias_${m.tx}`);
  for (const q of Object.values(QUESTS)) assert.ok(NPCS[q.giver], q.giver);
  for (const sh of [SHOPS.sel, SHOPS.korr]) for (const r of sh.recipes || []) assert.ok(RECIPES[r] && ITEMS[RECIPES[r].result], r);
});

test('elites: todo inimigo elite gera a flag da posição, qualquer que seja a letra no mapa (Gorst usa G)', async () => {
  const { AREAS, getLevel, eliteKey } = await import('../../src/world/areas/index.js');
  const { ENEMIES } = await import('../../src/data/enemies.js');
  const { QUESTS } = await import('../../src/data/quests.js');
  const keys = new Set();
  for (const a of Object.values(AREAS)) {
    for (const m of getLevel(a.id).markers) {
      const id = a.legend?.[m.ch];
      if (!id) continue;
      const k = eliteKey(a.id, m, id);
      assert.equal(!!k, !!ENEMIES[id].elite, `${a.id}:${m.ch}`);
      if (k) keys.add(k);
    }
  }
  assert.ok(keys.has('elite_drakmor_galerias_84'), 'Gorst precisa gerar a flag que side_foreman espera');
  // toda missão que espera um elite aponta para um elite que existe no mapa
  for (const q of Object.values(QUESTS)) for (const st of q.stages) {
    if (st.obj.type === 'flag' && st.obj.flag.startsWith('elite_')) assert.ok(keys.has(st.obj.flag), st.obj.flag);
  }
});

test('forja: áreas, portas, perigos, inimigos, chefe, missões, lojas e liberação do trem consistentes', async () => {
  const { AREAS, resolveSpawn, getLevel } = await import('../../src/world/areas/index.js');
  const { ENEMIES } = await import('../../src/data/enemies.js');
  const { REGIONS } = await import('../../src/data/regions.js');
  const { QUESTS } = await import('../../src/data/quests.js');
  const { NPCS, SCENES } = await import('../../src/data/npcs.js');
  const { SHOPS } = await import('../../src/data/shops.js');
  const { RECIPES } = await import('../../src/data/recipes.js');
  const { ITEMS } = await import('../../src/data/items.js');
  assert.equal(REGIONS.forge.built, true);
  assert.ok(AREAS[REGIONS.forge.station.area]);
  const fg = Object.values(AREAS).filter((a) => a.region === 'forge');
  assert.ok(fg.length >= 6);
  let lava = 0, vib = 0, vents = 0;
  for (const a of fg) {
    const lvl = getLevel(a.id);
    assert.ok(lvl.w > 10 && lvl.h >= 17, a.id);
    for (let i = 0; i < lvl.grid.length; i++) if (lvl.grid[i] === 5) lava++;
    vib += lvl.markers.filter((m) => m.ch === 'V').length;
    for (const o of a.objects) {
      if (o.type === 'door') assert.ok(resolveSpawn(o.to, o.spawn), `${a.id} → ${o.to}:${o.spawn}`);
      if (o.type === 'npc') assert.ok(NPCS[o.id], o.id);
      if (o.type === 'keyitem') { assert.ok(ITEMS[o.item], o.item); assert.ok(SCENES[o.scene], o.scene); }
      if (o.type === 'flamevent') {
        vents++;
        assert.ok(o.period > 0.75 + 0.85, `${a.id} grelha ${o.tx}: período curto demais`);
        // a grelha fica sobre chão firme
        const gy = lvl.groundBelow(o.tx * 16 + 8, (o.ty ?? 2) * 16);
        assert.ok(gy !== null && lvl.tile(o.tx, gy / 16) === 1, `${a.id} grelha ${o.tx} sem chão`);
      }
    }
    for (const v of Object.values(a.legend)) assert.ok(ENEMIES[v], v);
    for (const k of Object.keys(a.chests || {})) { const [x, y] = k.split(',').map(Number); assert.ok(lvl.markers.some((m) => m.ch === 'H' && m.tx === x && m.ty === y), `${a.id} baú ${k}`); }
  }
  assert.ok(lava > 100, 'a Forja precisa de lava');
  assert.ok(vib >= 2, 'veios de vibranium');
  assert.ok(vents >= 10, 'grelhas de fogo');
  assert.ok(fg.some((a) => a.objects.some((o) => o.type === 'boss' && o.id === 'vhorz')));
  for (const sc of ['vhorz_intro', 'vhorz_phase2', 'vhorz_death']) assert.ok(SCENES[sc], sc);
  for (const q of ['main_4', 'side_slag', 'side_coal', 'side_overseer', 'side_ribbon']) { assert.ok(QUESTS[q], q); assert.ok(NPCS[QUESTS[q].giver], q); }
  for (const sh of [SHOPS.mila, SHOPS.dorn]) for (const r of sh.recipes || []) assert.ok(RECIPES[r] && ITEMS[RECIPES[r].result], r);
  for (const e of SHOPS.mila.stock) assert.ok(e.mat || ITEMS[e.item], JSON.stringify(e));
  // as quatro armas épicas (tier 4) custam vibranium e só existem na Forja do Dorn
  for (const r of ['r_abyss_edge', 'r_infernal_staff', 'r_cinder_bow', 'r_ember_fangs']) assert.equal(RECIPES[r].cost.vibranium, 1, r);
});

test('save: ida e volta, corrupção detectada e sanitização', () => {
  const p = newProfile('archer');
  p.gold = 321; p.materials.iron = 7; p.flags.boss_grael = true;
  const txt = serialize(p);
  const r = deserialize(txt);
  assert.equal(r.profile.gold, 321);
  assert.equal(r.profile.materials.iron, 7);
  assert.equal(r.profile.flags.boss_grael, true);
  assert.equal(r.profile.equipment.weapon, p.equipment.weapon);
  assert.equal(deserialize(txt.replace('321', '999')).profile, null);
  assert.equal(deserialize('{lixo').profile, null);
  const bad = sanitizeProfile({ classId: 'archer', level: 99, gold: -50, materials: { wood: 1e9, diamond: 'x' }, items: [{ uid: 1, id: 'xx' }, { uid: 2, id: 'c_potion', qty: 500 }, { uid: 2, id: 'c_potion' }], equipment: { weapon: 2 }, talents: { a_crit: 9 }, stations: { lua: true } });
  assert.equal(bad.profile.level, 30);
  assert.equal(bad.profile.gold, 0);
  assert.equal(bad.profile.materials.wood, 999);
  assert.equal(bad.profile.materials.diamond, 0);
  assert.equal(bad.profile.items.find((i) => i.id === 'c_potion').qty, 9);
  assert.ok(bad.profile.equipment.weapon);
  assert.equal(bad.profile.stations.lua, undefined);
  assert.equal(sanitizeProfile({ classId: 'bardo' }).profile, null);
});

test('dano: defesa reduz, mínimo 1, crítico multiplica', () => {
  const r0 = () => 0.5;
  const a = computeDamage({ power: 20, def: 0, rng: r0 });
  const b = computeDamage({ power: 20, def: 60, rng: r0 });
  assert.ok(Math.abs(b.dmg - a.dmg / 2) <= 1);
  assert.equal(computeDamage({ power: 0, def: 999, rng: r0 }).dmg, 1);
  const c = computeDamage({ power: 20, forceCrit: true, critDmg: 2, rng: r0 });
  assert.ok(Math.abs(c.dmg - 2 * a.dmg) <= 1);
});

test('capacete: slot próprio, entra nos atributos e no visual; save antigo recebe o capacete inicial', () => {
  for (const c of CLASS_ORDER) {
    const p = newProfile(c);
    assert.ok(p.equipment.helmet, c);
    const helm = inv.equippedDef(p, 'helmet');
    assert.equal(helm.def.slot, 'helmet');
    const vis = inv.equipVisuals(p);
    assert.ok(vis.some((v) => v.head), 'visual do capacete presente: ' + c);
    // sem capacete a defesa cai
    const def0 = computeStats(p).def;
    assert.ok(inv.unequip(p, 'helmet'));
    assert.ok(computeStats(p).def < def0);
    // save de versão anterior (sem a chave "helmet")
    const raw = JSON.parse(JSON.stringify(newProfile(c)));
    const hid = raw.equipment.helmet;
    raw.items = raw.items.filter((i) => i.uid !== hid);
    delete raw.equipment.helmet;
    const { profile } = sanitizeProfile(raw);
    assert.ok(profile.equipment.helmet, 'migração entrega capacete: ' + c);
    assert.equal(inv.equippedDef(profile, 'helmet').def.slot, 'helmet');
  }
  // capacete de outra classe é recusado
  const w = newProfile('warrior');
  const r = inv.addItem(w, 'h_ember_hood');
  assert.equal(inv.equip(w, r.uid).ok, false);
});

test('missões novas das casas: giver definido e objetivos de abate', () => {
  const p = newProfile('archer');
  quests.startQuest(p, 'side_cellar');
  for (let i = 0; i < 5; i++) quests.notifyKill(p, 'rat');
  assert.equal(p.quests.side_cellar.stage, 0);
  quests.notifyKill(p, 'rat');
  assert.equal(p.quests.side_cellar.stage, 1);
  const ev = quests.talkTo(p, 'side_cellar', 'hilde');
  assert.ok(ev.completed);
  assert.ok(inv.countItem(p, 'c_big_potion') >= 1);
});
