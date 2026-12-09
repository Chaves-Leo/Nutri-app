// Entrada: teclado, mouse e gamepad, com ações remapeáveis e buffer de comandos.
import { VIEW_W, VIEW_H } from '../config.js';
export const ACTIONS = [
  'left', 'right', 'up', 'down', 'jump', 'attack', 'heavy', 'dodge', 'block',
  'skill1', 'skill2', 'special', 'potion', 'item', 'interact', 'inventory', 'journal', 'pause',
];

export const ACTION_LABELS = {
  left: 'Esquerda', right: 'Direita', up: 'Cima', down: 'Baixo', jump: 'Pular',
  attack: 'Ataque rápido', heavy: 'Ataque pesado', dodge: 'Esquiva', block: 'Bloquear / Barreira',
  skill1: 'Habilidade 1', skill2: 'Habilidade 2', special: 'Especial', potion: 'Usar poção', item: 'Arremessar item',
  interact: 'Interagir', inventory: 'Inventário', journal: 'Missões / Mapa', pause: 'Pausa',
};

export const DEFAULT_BINDINGS = {
  left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'],
  jump: ['Space', 'KeyZ'], attack: ['KeyJ', 'Mouse0'], heavy: ['KeyK', 'Mouse2'], dodge: ['KeyL', 'ShiftLeft'],
  block: ['KeyQ', 'Mouse1'], skill1: ['KeyU', 'Digit1'], skill2: ['KeyI', 'Digit2'], special: ['KeyO', 'Digit3'],
  potion: ['KeyR', 'Digit4'], item: ['KeyF', 'Digit5'], interact: ['KeyE', 'Enter'], inventory: ['Tab', 'KeyB'], journal: ['KeyM'],
  pause: ['Escape', 'KeyP'],
};

// Botões padrão (layout "standard" da Gamepad API).
const PAD = {
  jump: [0], dodge: [1], attack: [2], heavy: [3], block: [4], skill1: [5], skill2: [6], special: [7],
  inventory: [8], pause: [9], potion: [11], interact: [10],
  up: [12], down: [13], left: [14], right: [15],
};

export function keyLabel(code) {
  if (!code) return '—';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  const map = {
    Space: 'Espaço', ShiftLeft: 'Shift', ShiftRight: 'Shift D', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑',
    ArrowDown: '↓', Escape: 'Esc', Enter: 'Enter', Tab: 'Tab', Mouse0: 'Clique E', Mouse1: 'Clique M',
    Mouse2: 'Clique D', ControlLeft: 'Ctrl', AltLeft: 'Alt',
  };
  return map[code] || code;
}

export class Input {
  constructor() {
    this.bindings = structuredClone(DEFAULT_BINDINGS);
    this.down = new Set();          // códigos físicos pressionados
    this.actionDown = {};           // estado por ação (teclado + pad)
    this.pressAt = {};              // instante da última pressão por ação
    this.consumed = {};             // pressões já consumidas
    this.releasedAt = {};
    this.time = 0;
    this.listeners = [];
    this.captureCb = null;
    this.padPrev = {};
    this.padAxisX = 0;
    this.padAxisY = 0;
    this.enabled = true;
    this.lastDevice = 'keyboard';
    // Mira: posição do mouse em coordenadas da tela lógica (480×270) e analógico direito.
    this.mouse = { x: VIEW_W / 2, y: VIEW_H / 2, at: -99 };
    this.stick = null;
    for (const a of ACTIONS) { this.actionDown[a] = false; this.pressAt[a] = -1; this.consumed[a] = true; }
  }

  attach(target, canvas) {
    const kd = (e) => {
      if (this.captureCb) { e.preventDefault(); const cb = this.captureCb; this.captureCb = null; cb(e.code); return; }
      if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && !isTextField(e.target)) e.preventDefault();
      if (e.repeat) return;
      this.lastDevice = 'keyboard';
      this._codeDown(e.code);
    };
    const ku = (e) => this._codeUp(e.code);
    const md = (e) => {
      if (this.captureCb) { e.preventDefault(); const cb = this.captureCb; this.captureCb = null; cb('Mouse' + e.button); return; }
      this.lastDevice = 'keyboard';
      this._codeDown('Mouse' + e.button);
    };
    const mu = (e) => this._codeUp('Mouse' + e.button);
    const mm = (e) => {
      const r = canvas.getBoundingClientRect();
      if (!r.width) return;
      this.mouse.x = (e.clientX - r.left) / r.width * VIEW_W;
      this.mouse.y = (e.clientY - r.top) / r.height * VIEW_H;
      this.mouse.at = this.time;
      if (this.lastDevice === 'gamepad') this.lastDevice = 'keyboard';
    };
    target.addEventListener('mousemove', mm);
    canvas.addEventListener('mousedown', mm);
    const blur = () => { for (const c of [...this.down]) this._codeUp(c); };
    target.addEventListener('keydown', kd);
    target.addEventListener('keyup', ku);
    canvas.addEventListener('mousedown', md);
    target.addEventListener('mouseup', mu);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    target.addEventListener('blur', blur);
  }

  _actionsFor(code) {
    const out = [];
    for (const a of ACTIONS) if (this.bindings[a]?.includes(code)) out.push(a);
    return out;
  }
  _codeDown(code) {
    if (this.down.has(code)) return;
    this.down.add(code);
    for (const a of this._actionsFor(code)) this._press(a);
  }
  _codeUp(code) {
    this.down.delete(code);
    for (const a of this._actionsFor(code)) this._recompute(a);
  }
  _press(a) {
    if (!this.actionDown[a]) { this.pressAt[a] = this.time; this.consumed[a] = false; }
    this.actionDown[a] = true;
    for (const fn of this.listeners) fn(a);
  }
  _recompute(a) {
    const was = this.actionDown[a];
    const now = this.bindings[a].some((c) => this.down.has(c)) || !!this.padPrev[a];
    this.actionDown[a] = now;
    if (was && !now) this.releasedAt[a] = this.time;
  }

  // Chamado uma vez por passo fixo.
  update(dt) {
    this.time += dt;
    this._pollPad();
  }

  _pollPad() {
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads && [...pads].find((p) => p && p.connected);
    if (!pad) { this.padAxisX = 0; this.padAxisY = 0; this.stick = null; return; }
    const rx = pad.axes[2] || 0, ry = pad.axes[3] || 0;
    this.stick = Math.hypot(rx, ry) > 0.45 ? { x: rx, y: ry } : null;
    if (this.stick) this.lastDevice = 'gamepad';
    const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0;
    this.padAxisX = Math.abs(ax) > 0.3 ? ax : 0;
    this.padAxisY = Math.abs(ay) > 0.5 ? ay : 0;
    const state = {};
    for (const [a, btns] of Object.entries(PAD)) state[a] = btns.some((b) => pad.buttons[b]?.pressed);
    state.left = state.left || this.padAxisX < -0.3;
    state.right = state.right || this.padAxisX > 0.3;
    state.up = state.up || this.padAxisY < -0.5;
    state.down = state.down || this.padAxisY > 0.5;
    for (const a of Object.keys(state)) {
      if (state[a] && !this.padPrev[a]) { this.lastDevice = 'gamepad'; this.padPrev[a] = true; this._press(a); }
      else if (!state[a] && this.padPrev[a]) { this.padPrev[a] = false; this._recompute(a); }
    }
  }

  isDown(a) { return this.enabled && !!this.actionDown[a]; }
  // Pressão "fresca" dentro da janela de buffer; consome por padrão.
  pressed(a, buffer = 0.12, consume = true) {
    if (!this.enabled || this.consumed[a]) return false;
    if (this.time - this.pressAt[a] > buffer) return false;
    if (consume) this.consumed[a] = true;
    return true;
  }
  peek(a, buffer = 0.12) { return this.pressed(a, buffer, false); }
  consume(a) { this.consumed[a] = true; }
  clearAll() { for (const a of ACTIONS) this.consumed[a] = true; }
  axisX() {
    if (!this.enabled) return 0;
    return (this.isDown('right') ? 1 : 0) - (this.isDown('left') ? 1 : 0);
  }
  // Mira ativa: analógico direito inclinado, ou mouse mexido/clicado nos últimos 4 s.
  aimMode() {
    if (!this.enabled) return null;
    if (this.stick) return 'stick';
    if (this.lastDevice !== 'gamepad' && this.time - this.mouse.at < 4) return 'mouse';
    return null;
  }
  onAction(fn) { this.listeners.push(fn); return () => { this.listeners = this.listeners.filter((f) => f !== fn); }; }

  captureNext(cb) { this.captureCb = cb; }
  setBinding(action, index, code) {
    if (!ACTIONS.includes(action) || typeof code !== 'string') return false;
    // remove o código de outras ações para evitar conflito
    for (const a of ACTIONS) this.bindings[a] = this.bindings[a].map((c, i) => (c === code && !(a === action && i === index) ? '' : c));
    const list = this.bindings[action];
    while (list.length <= index) list.push('');
    list[index] = code;
    return true;
  }
  loadBindings(obj) {
    this.bindings = structuredClone(DEFAULT_BINDINGS);
    if (!obj || typeof obj !== 'object') return;
    for (const a of ACTIONS) {
      if (Array.isArray(obj[a]) && obj[a].every((c) => typeof c === 'string')) this.bindings[a] = obj[a].slice(0, 2);
    }
  }
  resetBindings() { this.bindings = structuredClone(DEFAULT_BINDINGS); }
  label(action) { return keyLabel(this.bindings[action]?.find((c) => c)); }
}

function isTextField(el) { return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA'); }

export const input = new Input();
