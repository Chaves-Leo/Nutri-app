// Ponto de entrada: escala da tela, laço de passo fixo (60 Hz) e API de depuração para testes.
import { VIEW_W, VIEW_H, STEP } from './config.js';
import { Game } from './game.js';
import { input } from './core/input.js';
import { audio } from './core/audio.js';
import { music } from './core/music.js';

const canvas = document.getElementById('game');
const uiRoot = document.getElementById('ui');
const stage = document.getElementById('stage');

const game = new Game(canvas, uiRoot);
input.attach(window, canvas);

function resize() {
  const W = window.innerWidth, H = window.innerHeight;
  const fit = Math.min(W / VIEW_W, H / VIEW_H);
  let s = game.settings.scale ? Math.min(game.settings.scale, Math.max(1, Math.floor(fit))) : Math.floor(fit);
  if (s < 1) s = fit; // janela menor que a resolução lógica: escala fracionária
  const cw = Math.round(VIEW_W * s), ch = Math.round(VIEW_H * s);
  canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
  stage.style.width = cw + 'px'; stage.style.height = ch + 'px';
  stage.style.left = Math.round((W - cw) / 2) + 'px'; stage.style.top = Math.round((H - ch) / 2) + 'px';
  uiRoot.style.transform = `scale(${s / 2})`;
  game.scale = s;
}
game.onResize = resize;
window.addEventListener('resize', resize);
document.addEventListener('fullscreenchange', resize);
resize();

// Áudio só pode iniciar após um gesto do usuário.
const unlock = () => { audio.unlock(); music.resume?.(); };
window.addEventListener('pointerdown', unlock);
window.addEventListener('keydown', unlock);

// Laço com passo fixo: lógica determinística, desenho a cada quadro.
let acc = 0, last = performance.now(), frames = 0, fpsT = 0;
let paused = false;
let slowSecs = 0;
function frame(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25; // evita "espiral da morte" após aba inativa
  // Monitores de 60 Hz entregam intervalos com pequena variação; sem este ajuste,
  // alguns quadros rodam 0 passos e outros 2, o que aparece como "tranco".
  if (Math.abs(dt - STEP) < 0.002) dt = STEP;
  let steps = 0;
  if (!paused) {
    acc += dt;
    while (acc >= STEP && steps < 5) { safeUpdate(STEP); acc -= STEP; steps++; }
    if (steps === 5) acc = 0;
  }
  // Em monitores de 120/144 Hz não há o que redesenhar se a lógica não avançou.
  if (steps > 0 || paused) {
    try { game.render(); } catch (e) { reportError(e); }
    frames++;
  }
  fpsT += dt;
  if (fpsT >= 1) {
    game.fps = Math.round(frames / fpsT); frames = 0; fpsT = 0;
    autoPerf();
  }
  requestAnimationFrame(frame);
}

// Se o jogo ficar abaixo de ~45 FPS por alguns segundos durante a partida, liga o modo desempenho (uma vez).
function autoPerf() {
  const s = game.settings;
  if (s.perf || s.perfAsked || game.mode !== 'play' || document.hidden) { slowSecs = 0; return; }
  slowSecs = game.fps < 45 ? slowSecs + 1 : 0;
  if (slowSecs >= 4) {
    s.perf = true; s.perfAsked = true; game.saveSettings();
    game.ui.toast('FPS baixo detectado: ativei o Modo desempenho (pode desligar em Configurações).', 'warn', { title: 'Desempenho' });
  }
}

let errCount = 0;
function safeUpdate(dt) {
  try { game.update(dt); } catch (e) { reportError(e); }
}
function reportError(e) {
  errCount++;
  window.__errors = window.__errors || [];
  if (window.__errors.length < 50) window.__errors.push(String(e && e.stack || e));
  if (errCount < 5) console.error(e);
  if (errCount === 1) game.ui.toast('Erro interno registrado no console. O jogo tentará continuar.', 'warn');
}

game.ui.showTitle();
requestAnimationFrame(frame);

// API de depuração/testes (usada pelos testes E2E). Não afeta o jogo normal.
window.__game = {
  game,
  input,
  pause(v = true) { paused = v; },
  step(n = 1) { for (let i = 0; i < n; i++) safeUpdate(STEP); game.render(); },
  press(action, hold = 0) { input._press(action); if (!hold) setTimeout(() => input._recompute(action), 16); },
  hold(action, on = true) { if (on) input._press(action); else { input.actionDown[action] = false; } },
  state() {
    const g = game, p = g.player, w = g.world;
    return {
      mode: g.mode, area: w?.areaId, screens: g.ui.stack.map((s) => s.id), dialogue: !!g.ui.dlg,
      player: p && { x: Math.round(p.x), y: Math.round(p.y), hp: Math.round(p.hp), maxHp: p.maxHp, state: p.state, res: Math.round(p.res), dead: p.dead, onGround: p.onGround },
      enemies: w ? w.entities.filter((e) => !e.dead && e.hp !== undefined).map((e) => ({ id: e.id, x: Math.round(e.x), hp: Math.round(e.hp), state: e.state })) : [],
      profile: g.profile && { level: g.profile.level, xp: g.profile.xp, gold: g.profile.gold, materials: { ...g.profile.materials }, quests: JSON.parse(JSON.stringify(g.profile.quests)), flags: Object.keys(g.profile.flags), checkpoint: g.profile.checkpoint, items: g.profile.items.map((i) => i.id + (i.qty > 1 ? 'x' + i.qty : '') + (i.lvl ? '+' + i.lvl : '')) },
      errors: (window.__errors || []).length,
    };
  },
};
