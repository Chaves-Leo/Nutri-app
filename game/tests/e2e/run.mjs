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
