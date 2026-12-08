// Câmera que segue o jogador com antecipação, limites do nível e tremor controlado.
import { VIEW_W, VIEW_H } from '../config.js';
import { clamp } from '../core/math.js';

export class Camera {
  constructor() { this.x = 0; this.y = 0; this.trauma = 0; this.shakeEnabled = true; this.ox = 0; this.oy = 0; this.focus = null; this.look = 0; }
  snap(tx, ty, level) { this.x = tx - VIEW_W / 2; this.y = ty - VIEW_H * 0.6; this.clamp(level); }
  shake(amount) { if (this.shakeEnabled) this.trauma = Math.min(1, this.trauma + amount * 0.12); }
  update(dt, target, level) {
    let tx, ty;
    if (this.focus) { tx = this.focus.x; ty = this.focus.y; }
    else {
      this.look += ((target.facing * 40) - this.look) * Math.min(1, dt * 2.5);
      tx = target.x + target.w / 2 + this.look;
      ty = target.y + target.h / 2;
    }
    const gx = tx - VIEW_W / 2, gy = ty - VIEW_H * 0.58;
    this.x += (gx - this.x) * Math.min(1, dt * 6);
    this.y += (gy - this.y) * Math.min(1, dt * 4);
    this.clamp(level);
    this.trauma = Math.max(0, this.trauma - dt * 1.6);
    const s = this.trauma * this.trauma * 7;
    this.ox = (Math.random() * 2 - 1) * s;
    this.oy = (Math.random() * 2 - 1) * s;
  }
  clamp(level) {
    this.x = clamp(this.x, 0, Math.max(0, level.pw - VIEW_W));
    this.y = clamp(this.y, Math.min(0, level.ph - VIEW_H), Math.max(0, level.ph - VIEW_H));
    if (level.ph < VIEW_H) this.y = level.ph - VIEW_H;
  }
  get rx() { return Math.round(this.x + this.ox); }
  get ry() { return Math.round(this.y + this.oy); }
}
