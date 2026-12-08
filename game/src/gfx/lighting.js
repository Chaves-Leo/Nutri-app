// Iluminação: camada de escuridão com "furos" nas luzes + brilho aditivo. Texturas pré-geradas.
import { VIEW_W, VIEW_H } from '../config.js';
import { makeCanvas } from './pixel.js';

const texCache = new Map();
function lightTex(color) {
  if (texCache.has(color)) return texCache.get(color);
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  texCache.set(color, c);
  return c;
}
const holeTex = (() => { let c = null; return () => {
  if (c) return c;
  const [cc, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.5, 'rgba(0,0,0,0.75)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  c = cc; return c;
}; })();

export class Lighting {
  constructor() { [this.canvas, this.ctx] = makeCanvas(VIEW_W, VIEW_H); this.enabled = true; }
  render(target, ambient, lights, camX, camY, time) {
    if (!this.enabled || !ambient) return;
    const ctx = this.ctx;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = ambient;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.globalCompositeOperation = 'destination-out';
    const hole = holeTex();
    const vis = [];
    for (const L of lights) {
      const x = L.x - camX, y = L.y - camY;
      const fl = L.flicker ? 1 + Math.sin(time * 13 + L.x) * L.flicker * 0.5 + Math.sin(time * 7.3 + L.y) * L.flicker * 0.5 : 1;
      const r = L.r * fl * (L.scale || 1);
      if (x + r < 0 || x - r > VIEW_W || y + r < 0 || y - r > VIEW_H) continue;
      ctx.drawImage(hole, x - r, y - r, r * 2, r * 2);
      vis.push([x, y, r, L.color, L.intensity ?? 0.35]);
    }
    ctx.globalCompositeOperation = 'source-over';
    target.drawImage(this.canvas, 0, 0);
    target.globalCompositeOperation = 'lighter';
    for (const [x, y, r, color, a] of vis) {
      target.globalAlpha = a;
      target.drawImage(lightTex(color), x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6);
    }
    target.globalAlpha = 1;
    target.globalCompositeOperation = 'source-over';
  }
}
