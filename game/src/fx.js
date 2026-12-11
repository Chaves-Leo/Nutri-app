// Ligação entre eventos de jogo e retorno audiovisual (partículas, sons, números de dano, tremor, hitstop).
// Mantém o combate desacoplado da apresentação.
import { bus } from './core/events.js';
import { audio } from './core/audio.js';

export function attachFx(game) {
  const W = () => game.world;
  const on = (ev, fn) => bus.on(ev, (d) => { const w = W(); if (w) fn(d || {}, w); });

  on('hit', (d, w) => {
    const toPlayer = d.team === 'player';
    if (toPlayer) {
      w.addText(d.x, d.y - 14, d.dmg, '#ff5a4a');
      return;
    }
    const big = d.crit || d.heavy || d.staggered;
    const col = d.element === 'fire' ? '#ffa040' : d.element === 'ice' ? '#a0e8ff' : d.element === 'lightning' ? '#e0c0ff' : d.magic ? '#d090ff' : '#fff2c0';
    w.particles.burst(d.x, d.y, big ? 12 : 6, { angle: d.dir > 0 ? 0 : Math.PI, spread: 1.6, speed: big ? 200 : 140, color: col, life: 0.22, size: 1, type: 'streak', add: true });
    w.particles.burst(d.x, d.y, 4, { speed: 70, color: '#8a1a1a', life: 0.4, g: 400, size: 2 });
    if (d.crit) w.particles.spawn({ x: d.x, y: d.y, type: 'ring', size: 3, grow: 120, life: 0.15, color: '#ffe080', add: true });
    w.addText(d.x + (Math.random() - 0.5) * 8, d.y - 16, d.dmg + (d.crit ? '!' : ''), d.crit ? '#ffd040' : '#ffffff', !!d.crit);
    audio.play(d.crit ? 'crit' : d.heavy ? 'hitHeavy' : 'hit');
    if (d.staggered && !d.crit) w.addText(d.x, d.y - 26, 'ATORDOADO', '#ffe080');
  });
  on('playerHurt', (d, w) => {
    audio.play(d.blocked ? 'block' : 'hurt');
    if (!d.blocked) { w.hitstop = Math.max(w.hitstop, 0.06); w.camera.shake(3); game.flashHurt(); }
  });
  on('dot', (d, w) => w.addText(d.x, d.y - 4, d.dmg, d.kind === 'burn' ? '#ff9a40' : '#8aff60'));
  on('freeze', (d, w) => { audio.play('ice'); w.addText(d.target.cx, d.target.y - 10, 'CONGELADO', '#a0e8ff'); w.particles.burst(d.target.cx, d.target.cy, 14, { speed: 80, color: '#c8f4ff', life: 0.5, size: 2 }); });
  on('block', (d, w) => { audio.play('block'); w.particles.burst(d.x, d.y, 6, { speed: 110, color: d.barrier ? '#8ab8ff' : '#ffe0a0', life: 0.2, add: true }); });
  on('parry', (d, w) => {
    audio.play('parry'); w.hitstop = Math.max(w.hitstop, 0.12); w.camera.shake(3);
    w.particles.burst(d.x, d.y, 18, { speed: 220, color: '#fff0a0', life: 0.3, type: 'streak', size: 3, add: true });
    w.particles.spawn({ x: d.x, y: d.y, type: 'ring', size: 4, grow: 160, life: 0.2, color: '#ffffff', add: true });
    w.addText(d.x, d.y - 18, 'APARADO!', '#fff0a0', true);
  });
  on('guardBreak', (d, w) => { audio.play('hitHeavy'); w.addText(d.x, d.y - 16, 'GUARDA QUEBRADA', '#ffb050'); w.particles.burst(d.x, d.y, 12, { speed: 160, color: '#c8c8d0', life: 0.3, g: 300, size: 2 }); });
  on('telegraph', (d, w) => { if (d.big) w.particles.spawn({ x: d.x, y: d.y, type: 'ring', size: 2, grow: 40, life: 0.2, color: '#ff4030', add: true }); });
  on('aggro', (d, w) => { if (!d.enemy.elite) w.addText(d.enemy.cx, d.enemy.y - 8, '!', '#ff5040'); else w.addText(d.enemy.cx, d.enemy.y - 10, 'ELITE', '#ffb030'); });
  on('slam', (d, w) => {
    w.particles.burst(d.x, d.y - 2, d.big ? 26 : 14, { angle: -Math.PI / 2, spread: 2.6, speed: d.big ? 180 : 120, color: '#7a7468', life: 0.5, g: 400, size: 2 });
    if (!d.big) audio.play('slam');
  });
  on('debrisWarn', (d, w) => {
    const gy = w.level.groundBelow(d.x, 0) ?? w.level.ph;
    for (let i = 0; i < 6; i++) w.particles.spawn({ x: d.x + (i - 2.5) * 3, y: gy - 1, vy: -10, life: 0.6, color: '#ff5030', size: 2, add: true });
    w.particles.spawn({ x: d.x, y: gy - 2, type: 'ring', size: 10, grow: -12, life: 0.6, color: '#ff4030', add: true });
    w.particles.burst(d.x, w.camera.y + 2, 4, { angle: Math.PI / 2, spread: 0.6, speed: 60, color: '#6a6458', life: 0.6, g: 300, size: 2 });
  });
  // aviso de fogo vindo do chão (pilares, meteoros): brilho e anel no ponto, sem entulho caindo
  on('fireWarn', (d, w) => {
    const gy = d.y ?? (w.level.groundBelow(d.x, w.camera.y) ?? w.level.ph);
    const n = d.wide ? 10 : 6;
    for (let i = 0; i < n; i++) w.particles.spawn({ x: d.x + (i - (n - 1) / 2) * 3, y: gy - 1, vy: -14, life: d.life || 0.6, color: '#ffb040', size: 2, add: true });
    w.particles.spawn({ x: d.x, y: gy - 2, type: 'ring', size: d.wide ? 16 : 10, grow: -12, life: d.life || 0.6, color: '#ff6a20', add: true });
  });
  on('jump', (d, w) => { audio.play('jump'); w.particles.burst(d.x, d.y, d.air ? 6 : 4, { angle: d.air ? Math.PI / 2 : -Math.PI / 2, spread: 2.2, speed: 50, color: d.air ? '#c8d0ff' : '#8a8070', life: 0.3, size: 1 }); });
  on('land', (d, w) => { audio.play('land'); w.particles.burst(d.x, d.y, d.hard ? 10 : 4, { angle: -Math.PI / 2, spread: 2.8, speed: d.hard ? 90 : 50, color: '#8a8070', life: 0.3, g: 200, size: 1 }); if (d.hard) w.camera.shake(1); });
  on('dodge', (d, w) => { audio.play('dodge'); w.particles.burst(d.x, d.y, 6, { angle: d.dir > 0 ? Math.PI : 0, spread: 1, speed: 70, color: '#8a8070', life: 0.3, size: 1 }); });
  on('blink', (d, w) => {
    audio.play('stealth');
    for (const p of [d.from, d.to]) w.particles.burst(p.x, p.y, 14, { speed: 80, color: '#a070ff', life: 0.35, size: 2, add: true });
  });
  on('skill', () => audio.play('cast'));
  on('buff', (d, w) => { audio.play('cast'); w.particles.spawn({ x: d.x, y: d.y, type: 'ring', size: 6, grow: 90, life: 0.3, color: d.id === 'titan' ? '#ff6030' : '#b080ff', add: true }); });
  on('heal', (d, w) => { audio.play('heal'); w.particles.burst(d.x, d.y, 14, { angle: -Math.PI / 2, spread: 1.6, speed: 50, color: '#6aff8a', life: 0.6, size: 2, add: true }); });
  on('deny', (d) => {
    audio.play('deny');
    if (d.reason === 'resource') game.ui.toast(`${game.player.resource.name} insuficiente.`, 'warn');
  });
  on('toast', (d) => game.ui.toast(d.text, d.kind));
  on('hazard', (d, w) => {
    audio.play('hurt'); game.flashHurt();
    w.particles.burst(d.x, d.y, 18, { angle: -Math.PI / 2, spread: 1.4, speed: 140, color: d.kind === 'lava' ? '#ff6a20' : '#5ab0b8', life: 0.5, g: 400, size: 2 });
    w.addText(d.x, d.y - 16, d.dmg, '#ff5a4a');
  });
  on('projHit', (d) => { if (d.kind === 'arrow' || d.kind === 'arrowBig' || d.kind === 'knife') audio.play('arrowHit'); });
  on('projEnd', (d, w) => { w.particles.burst(d.x, d.y, 5, { speed: 60, color: '#c8c0b0', life: 0.25, size: 1 }); });
  on('trap', () => audio.play('chain'));
  on('explode', (d) => audio.play(d.fx === 'fire' ? 'fire' : 'explode'));
  on('lightning', () => audio.play('thunder'));
  on('enemyKilled', (d, w) => {
    audio.play('enemyDie');
    w.particles.burst(d.x, d.y, 16, { speed: 110, color: '#2a3a3a', life: 0.6, g: 120, size: 2, drag: 2 });
    w.particles.burst(d.x, d.y, 8, { speed: 60, angle: -Math.PI / 2, spread: 1.2, color: '#7ad8c0', life: 0.8, size: 1, add: true });
  });
  on('bossStunned', (d, w) => { w.addText(d.boss.cx, d.boss.y - 12, 'ATORDOADO!', '#ffe080', true); audio.play('parry'); });
  on('bossPhase', (d, w) => { w.camera.shake(6); });
  on('nodeHit', () => audio.play('gather'));
  on('harvest', (d, w) => w.addText(d.x, d.y - 20, { wood: 'MADEIRA', iron: 'FERRO', diamond: 'DIAMANTE' }[d.mat] || '', { wood: '#d8a060', iron: '#c8d0dc', diamond: '#7ae8f0' }[d.mat] || '#fff'));
}
