// Partículas com pool fixo (sem alocação por quadro). Qualidade ajustável nas configurações.
const MAX = 600;

export class Particles {
  constructor() {
    this.pool = [];
    for (let i = 0; i < MAX; i++) this.pool.push({ alive: false });
    this.cursor = 0;
    this.density = 1;
  }
  spawn(o) {
    if (this.density < 1 && Math.random() > this.density) return;
    for (let k = 0; k < MAX; k++) {
      const p = this.pool[(this.cursor + k) % MAX];
      if (!p.alive) { this.cursor = (this.cursor + k + 1) % MAX; return this._init(p, o); }
    }
    const p = this.pool[this.cursor]; this.cursor = (this.cursor + 1) % MAX;
    return this._init(p, o);
  }
  _init(p, o) {
    p.alive = true; p.x = o.x; p.y = o.y; p.vx = o.vx || 0; p.vy = o.vy || 0;
    p.life = p.max = o.life || 0.5; p.color = o.color || '#fff'; p.size = o.size || 1;
    p.g = o.g || 0; p.drag = o.drag ?? 0; p.type = o.type || 'px'; p.grow = o.grow || 0; p.add = !!o.add;
    return p;
  }
  burst(x, y, n, o) {
    for (let i = 0; i < n; i++) {
      const a = (o.angle ?? 0) + (Math.random() - 0.5) * (o.spread ?? Math.PI * 2);
      const sp = (o.speed ?? 80) * (0.4 + Math.random() * 0.8);
      this.spawn({ ...o, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: (o.life ?? 0.4) * (0.6 + Math.random() * 0.6) });
    }
  }
  update(dt) {
    for (const p of this.pool) {
      if (!p.alive) continue;
      p.life -= dt;
      if (p.life <= 0) { p.alive = false; continue; }
      p.vy += p.g * dt;
      if (p.drag) { const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vy *= d; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.size += p.grow * dt;
    }
  }
  draw(ctx, cx, cy) {
    let additive = false;
    for (const p of this.pool) {
      if (!p.alive) continue;
      const x = p.x - cx, y = p.y - cy;
      if (x < -20 || y < -20 || x > 500 || y > 290) continue;
      const t = p.life / p.max;
      if (p.add !== additive) { ctx.globalCompositeOperation = p.add ? 'lighter' : 'source-over'; additive = p.add; }
      ctx.globalAlpha = Math.min(1, t * 1.5);
      ctx.fillStyle = p.color;
      if (p.type === 'streak') {
        ctx.fillRect(Math.round(x), Math.round(y), 1, Math.max(1, Math.round(p.size)));
      } else if (p.type === 'ring') {
        ctx.strokeStyle = p.color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(Math.round(x), Math.round(y), Math.max(1, p.size), 0, Math.PI * 2); ctx.stroke();
      } else {
        const s = Math.max(1, Math.round(p.size));
        ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s);
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  clear() { for (const p of this.pool) p.alive = false; }
}
