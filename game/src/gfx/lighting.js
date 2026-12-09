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

// Escala da camada de escuridão (1 = resolução do jogo). Meia resolução foi testada:
// sem suavização fica serrilhada e com suavização custa mais caro em navegadores sem GPU.
const LS = 1;
export class Lighting {
  constructor() { [this.canvas, this.ctx] = makeCanvas(Math.ceil(VIEW_W * LS), Math.ceil(VIEW_H * LS)); this.enabled = true; }
  render(target, ambient, lights, camX, camY, time, glow = true) {
    if (!this.enabled || !ambient) return;
    const ctx = this.ctx, W = this.canvas.width, H = this.canvas.height;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = ambient;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'destination-out';
    const hole = holeTex();
    const vis = this.vis || (this.vis = []);
    vis.length = 0;
    for (const L of lights) {
      const x = L.x - camX, y = L.y - camY;
      const fl = L.flicker ? 1 + Math.sin(time * 13 + L.x) * L.flicker * 0.5 + Math.sin(time * 7.3 + L.y) * L.flicker * 0.5 : 1;
      const r = L.r * fl * (L.scale || 1);
      if (x + r < 0 || x - r > VIEW_W || y + r < 0 || y - r > VIEW_H) continue;
      ctx.drawImage(hole, (x - r) * LS, (y - r) * LS, r * 2 * LS, r * 2 * LS);
      if (glow) vis.push(x, y, r, L.color, L.intensity ?? 0.35);
    }
    ctx.globalCompositeOperation = 'source-over';
    const sm = target.imageSmoothingEnabled;
    target.imageSmoothingEnabled = false;
    target.drawImage(this.canvas, 0, 0, W, H, 0, 0, VIEW_W, VIEW_H);
    target.imageSmoothingEnabled = sm;
    if (!glow) return;
    target.globalCompositeOperation = 'lighter';
    for (let i = 0; i < vis.length; i += 5) {
      const x = vis[i], y = vis[i + 1], r = vis[i + 2];
      target.globalAlpha = vis[i + 4];
      target.drawImage(lightTex(vis[i + 3]), x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6);
    }
    target.globalAlpha = 1;
    target.globalCompositeOperation = 'source-over';
  }
}
