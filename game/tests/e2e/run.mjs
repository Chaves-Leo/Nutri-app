// Teste de ponta a ponta no navegador (Playwright + Chromium).
// Uso: npm run test:e2e            → testa o código-fonte (servidor local temporário)
//      npm run test:e2e -- --dist  → testa o arquivo único dist/index.html via file://
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.error('Playwright não encontrado. Instale com: npm i -D playwright && npx playwright install chromium'); process.exit(2); }

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const useDist = process.argv.includes('--dist');
const PORT = 8199;
let server = null;
let url = pathToFileURL(path.join(root, 'dist/index.html')).href;
if (!useDist) {
  server = spawn(process.execPath, [path.join(root, 'tools/serve.mjs'), '.', String(PORT)], { stdio: 'ignore' });
  url = `http://localhost:${PORT}/index.html`;
  await new Promise((r) => setTimeout(r, 500));
}

const results = [];
const check = (name, ok, info = '') => { results.push([name, !!ok]); console.log(`${ok ? '✔' : '✘'} ${name}${info ? ' — ' + info : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const st = () => page.evaluate(() => window.__game.state());
  const g = (fn, arg) => page.evaluate(fn, arg);
  const advance = async () => { for (let i = 0; i < 15; i++) { if ((await st()).mode !== 'dialogue') return; await page.keyboard.press('KeyE'); await sleep(110); } };

  await page.goto(url); await sleep(500);
  await g(() => localStorage.clear()); await page.reload(); await sleep(600);
  check('Título carrega', (await st()).mode === 'title');

  // Novo jogo (Guerreiro) só com teclado
  await page.keyboard.press('Enter'); await sleep(200);
  await page.keyboard.press('Enter'); await sleep(250);
  for (let i = 0; i < 6; i++) { await page.keyboard.press('Enter'); await sleep(100); }
  await sleep(600);
  let s = await st();
  check('Novo jogo começa no Porto', s.mode === 'play' && s.area === 'vhalor_porto', `${s.mode} ${s.area}`);

  // Movimento
  const x0 = s.player.x;
  await page.keyboard.down('KeyD'); await sleep(500); await page.keyboard.up('KeyD');
  check('Jogador anda', (await st()).player.x > x0 + 20);

  // Visita todas as áreas da Ilha de Vhalor
  for (const [a, sp] of [['vhalor_cais', 'west'], ['vhalor_gruta', 'entry'], ['vhalor_farol', 'entry'], ['vhalor_porto', 'start']]) {
    await g(([a, sp]) => window.__game.game.travelTo(a, sp, 0), [a, sp]); await sleep(1300);
    s = await st(); check(`Área ${a} carrega`, s.area === a && s.mode !== 'title', s.mode);
    if (a === 'vhalor_farol') { await advance(); await g(() => window.__game.game.travelTo('vhalor_porto', 'start', 0)); await sleep(1200); }
  }

  // Arremesso do Frasco de Piche (tecla F)
  await g(() => window.__game.game.giveItem('c_fire_flask', 2));
  await sleep(200);
  await page.keyboard.press('KeyF'); await sleep(100);
  const flask = await g(() => [window.__game.game.world.projectiles.some((p) => p.kind === 'fire'), window.__game.game.profile.items.find((i) => i.id === 'c_fire_flask')?.qty]);
  check('Frasco de Piche é arremessado', flask[0] && flask[1] === 1, JSON.stringify(flask));

  // Morte e renascimento
  await g(() => { const G = window.__game.game; G.player.hp = 0; G.player.die({ dir: 1 }, G.world); });
  await sleep(2200);
  s = await st(); check('Tela de morte aparece', s.screens.includes('death'));
  await page.keyboard.press('Enter'); await sleep(1500);
  s = await st(); check('Renasce com vida cheia', s.mode === 'play' && s.player.hp === s.player.maxHp);

  // Missão principal até o trem
  await g(() => window.__game.game.talkToNpc('odo')); await sleep(150); await advance();
  await g(() => { const G = window.__game.game; G.setFlag('reached_lighthouse'); G.setFlag('boss_grael'); });
  await g(() => window.__game.game.talkToNpc('odo')); await sleep(150); await advance(); await sleep(300);
  const q = await g(() => [window.__game.game.profile.quests.main_1?.done, window.__game.game.profile.flags.train_restored]);
  check('Capítulo 1 concluído e trem restaurado', q[0] && q[1]);
  await g(() => window.__game.game.talkToNpc('odo')); await sleep(150); await advance(); await sleep(300);
  check('Tela de viagem de trem abre', (await st()).screens.includes('travel'));
  await page.keyboard.press('Escape'); await sleep(200);

  // Região 2: trem até a Floresta dos Exilados, todas as áreas e a chefe Sythra
  check('Estação da floresta liberada', await g(() => !!window.__game.game.profile.stations.forest));
  await g(() => { const G = window.__game.game; G.ui.closeAll(); G.mode = 'play'; G.travelByTrain('forest'); }); await sleep(1500);
  s = await st(); check('Trem leva à Parada do Bosque', s.area === 'forest_gate', s.area);
  await g(() => window.__game.game.talkToNpc('vessa')); await sleep(150); await advance();
  check('Cap. 2 começa com Vessa', await g(() => window.__game.game.profile.quests.main_2?.stage === 1));
  for (const [a, sp] of [['forest_trilha', 'west'], ['forest_toca', 'entry'], ['forest_pantano', 'west'], ['forest_cabana', 'entry']]) {
    await g(([a, sp]) => window.__game.game.travelTo(a, sp, 0), [a, sp]); await sleep(1300);
    s = await st(); check(`Área ${a} carrega`, s.area === a && s.mode !== 'title', s.mode);
  }
  await g(() => window.__game.game.setFlag('reached_heart'));
  await g(() => window.__game.game.travelTo('forest_coracao', 'entry', 1)); await sleep(1300);
  await g(() => window.__game.game.world.placePlayer(14, 13, 1)); await sleep(400); await advance(); await sleep(300);
  check('Sythra desperta ao entrar na arena', await g(() => !!window.__game.game.world.boss?.active));
  await g(() => { const G = window.__game.game; const B = G.world.boss; B.hp = 1; B.invuln = 0; B.hidden = false; B.receive({ source: G.player, team: 'player', power: 999, mult: 1, dir: 1, kind: 'melee' }, G.world); });
  await sleep(3300);
  for (let i = 0; i < 4; i++) { await page.keyboard.press('Enter'); await sleep(200); await advance(); }
  const sy = await g(() => { const p = window.__game.game.profile; return [p.flags.boss_sythra, p.quests.main_2?.stage, p.items.some((i) => i.id === 'k_amago_forest')]; });
  check('Sythra derrotada entrega o Âmago da floresta', sy[0] && sy[1] === 3 && sy[2], JSON.stringify(sy));
  await g(() => { const G = window.__game.game; G.ui.closeAll(); G.mode = 'play'; G.travelTo('forest_gate', 'start', 0); }); await sleep(1400);
  await g(() => window.__game.game.talkToNpc('vessa')); await sleep(150); await advance();
  check('Cap. 2 concluído com Vessa', await g(() => window.__game.game.profile.quests.main_2?.done));

  // Região 3: trem até Drakmor, todas as áreas e o chefe Torrak
  await sleep(600);
  check('Estação de Drakmor liberada', await g(() => !!window.__game.game.profile.stations.drakmor));
  await g(() => { const G = window.__game.game; G.ui.closeAll(); G.mode = 'play'; G.travelByTrain('drakmor'); }); await sleep(1500);
  s = await st(); check('Trem leva à Estação da Mina', s.area === 'drakmor_mine', s.area);
  await g(() => window.__game.game.talkToNpc('brenna')); await sleep(150); await advance();
  check('Cap. 3 começa com Brenna', await g(() => window.__game.game.profile.quests.main_3?.stage === 1));
  for (const [a, sp] of [['drakmor_encosta', 'west'], ['drakmor_galerias', 'entry'], ['drakmor_desfiladeiro', 'west'], ['drakmor_refeitorio', 'entry']]) {
    await g(([a, sp]) => window.__game.game.travelTo(a, sp, 0), [a, sp]); await sleep(1300);
    s = await st(); check(`Área ${a} carrega`, s.area === a && s.mode !== 'title', s.mode);
  }
  await g(() => window.__game.game.setFlag('reached_summit'));
  await g(() => window.__game.game.travelTo('drakmor_cume', 'entry', 1)); await sleep(1300);
  await g(() => window.__game.game.world.placePlayer(15, 13, 1)); await sleep(400); await advance(); await sleep(300);
  check('Torrak desperta ao entrar na arena', await g(() => !!window.__game.game.world.boss?.active));
  await g(() => { const G = window.__game.game; const B = G.world.boss; B.hp = 1; B.invuln = 0; B.receive({ source: G.player, team: 'player', power: 999, mult: 1, dir: 1, kind: 'melee' }, G.world); });
  await sleep(3300);
  for (let i = 0; i < 4; i++) { await page.keyboard.press('Enter'); await sleep(200); await advance(); }
  const tk = await g(() => { const p = window.__game.game.profile; return [p.flags.boss_torrak, p.quests.main_3?.stage, p.items.some((i) => i.id === 'k_amago_drakmor'), p.materials.vibranium]; });
  check('Torrak derrotado entrega o Âmago e o primeiro vibranium', tk[0] && tk[1] === 3 && tk[2] && tk[3] >= 1, JSON.stringify(tk));
  await g(() => { const G = window.__game.game; G.ui.closeAll(); G.mode = 'play'; G.travelTo('drakmor_mine', 'start', 0); }); await sleep(1400);
  await g(() => window.__game.game.talkToNpc('brenna')); await sleep(150); await advance();
  check('Cap. 3 concluído com Brenna', await g(() => window.__game.game.profile.quests.main_3?.done));

  // Região 4: túnel aberto por Brenna, trem até a Forja, perigos de fogo e o chefe Vhorz
  await sleep(600);
  check('Estação da Forja liberada', await g(() => !!window.__game.game.profile.stations.forge));
  await g(() => { const G = window.__game.game; G.ui.closeAll(); G.mode = 'play'; G.travelByTrain('forge'); }); await sleep(1500);
  s = await st(); check('Trem leva à Plataforma da Fundição', s.area === 'forge_gate', s.area);
  await g(() => window.__game.game.talkToNpc('ashka')); await sleep(150); await advance();
  check('Cap. 4 começa com Ashka', await g(() => window.__game.game.profile.quests.main_4?.stage === 1));
  for (const [a, sp] of [['forge_fundicao', 'west'], ['forge_caldeiras', 'entry'], ['forge_rio', 'west'], ['forge_alojamento', 'entry']]) {
    await g(([a, sp]) => window.__game.game.travelTo(a, sp, 0), [a, sp]); await sleep(1300);
    s = await st(); check(`Área ${a} carrega`, s.area === a && s.mode !== 'title', s.mode);
  }
  // grelha de fogo: parado em cima dela, o jogador é atingido e começa a queimar dentro de um ciclo
  await g(() => window.__game.game.travelTo('forge_fundicao', 'west', 0)); await sleep(1300);
  const vent = await g(async () => {
    const G = window.__game.game, W = G.world;
    W.entities = W.entities.filter((e) => e.isBoss);
    const v = W.interactables.find((i) => i.constructor.name === 'FlameVent' || i.period);
    W.placePlayer(v.o.tx, 13, 1); G.player.invuln = 0;
    const hp0 = G.player.hp;
    const t0 = performance.now();
    while (performance.now() - t0 < 3600) { await new Promise((r) => setTimeout(r, 100)); if (G.player.hp < hp0) break; }
    return [hp0, G.player.hp, !!G.player.status.burn];
  });
  check('Grelha de fogo atinge e queima quem fica em cima', vent[1] < vent[0] && vent[2], JSON.stringify(vent));
  await g(() => { const G = window.__game.game; G.player.hp = G.player.maxHp; for (const k in G.player.status) delete G.player.status[k]; });
  await g(() => window.__game.game.travelTo('forge_caldeiras', 'entry', 0)); await sleep(1300);
  check('Veio de vibranium e Halvard (elite) nas Caldeiras', await g(() => { const W = window.__game.game.world; return W.nodes.some((n) => n.mat === 'vibranium') && W.entities.some((e) => e.key === 'elite_forge_caldeiras_84'); }));
  await g(() => window.__game.game.setFlag('reached_core'));
  await g(() => window.__game.game.travelTo('forge_coracao', 'entry', 1)); await sleep(1300);
  await g(() => window.__game.game.world.placePlayer(15, 13, 1)); await sleep(400); await advance(); await sleep(300);
  check('Vhorz desperta ao entrar na arena', await g(() => !!window.__game.game.world.boss?.active));
  const vib0 = await g(() => window.__game.game.profile.materials.vibranium || 0);
  await g(() => { const G = window.__game.game; const B = G.world.boss; B.hp = 1; B.invuln = 0; B.receive({ source: G.player, team: 'player', power: 999, mult: 1, dir: 1, kind: 'melee' }, G.world); });
  await sleep(3300);
  for (let i = 0; i < 4; i++) { await page.keyboard.press('Enter'); await sleep(200); await advance(); }
  const vz = await g(() => { const p = window.__game.game.profile; return [p.flags.boss_vhorz, p.quests.main_4?.stage, p.items.some((i) => i.id === 'k_amago_forge'), p.materials.vibranium]; });
  check('Vhorz derrotada entrega o Âmago da Forja e 2 vibranium', vz[0] && vz[1] === 3 && vz[2] && vz[3] >= vib0 + 2, JSON.stringify(vz));
  await g(() => { const G = window.__game.game; G.ui.closeAll(); G.mode = 'play'; G.travelTo('forge_gate', 'start', 0); }); await sleep(1400);
  await g(() => window.__game.game.talkToNpc('ashka')); await sleep(150); await advance();
  check('Cap. 4 concluído com Ashka', await g(() => window.__game.game.profile.quests.main_4?.done));

  // Save e "Continuar"
  await page.reload(); await sleep(700);
  await page.keyboard.press('Enter'); await sleep(1400);
  s = await st();
  const fl = await g(() => window.__game.game.profile.flags.train_restored);
  check('Continuar restaura o save', s.mode === 'play' && fl);

  check('Sem erros de execução', errors.length === 0, errors.slice(0, 3).join(' | '));
} finally {
  await browser.close();
  server?.kill();
}
const failed = results.filter(([, ok]) => !ok).length;
console.log(`\n${results.length - failed}/${results.length} verificações passaram.`);
process.exit(failed ? 1 : 0);
