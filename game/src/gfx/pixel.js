// Primitivas de pixel art: linhas grossas, discos, contorno, silhueta de flash e espelhamento.
// opts.read: canvas de trabalho lido com getImageData (fica na CPU, leitura barata).
export function makeCanvas(w, h, opts) {
  const c = typeof OffscreenCanvas !== 'undefined' && !globalThis.__forceDomCanvas
    ? new OffscreenCanvas(w, h)
    : Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = opts?.read ? c.getContext('2d', { willReadFrequently: true }) : c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

export function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

export function thickLine(ctx, x0, y0, x1, y1, w, color) {
  ctx.fillStyle = color;
  const dx = x1 - x0, dy = y1 - y0;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 2));
  const off = w / 2;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    ctx.fillRect(Math.round(x0 + dx * t - off), Math.round(y0 + dy * t - off), w, w);
  }
}

export function disc(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  const r2 = r * r;
  for (let y = -Math.ceil(r); y <= Math.ceil(r); y++) {
    for (let x = -Math.ceil(r); x <= Math.ceil(r); x++) {
      if (x * x + y * y <= r2 + r * 0.6) ctx.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1);
    }
  }
}

export function ellipse(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  for (let y = -Math.ceil(ry); y <= Math.ceil(ry); y++) {
    const span = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01))));
    if (span > 0) ctx.fillRect(Math.round(cx - span), Math.round(cy + y), span * 2, 1);
  }
}

export function poly(ctx, pts, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(Math.round(pts[0][0]), Math.round(pts[0][1]));
  for (let i = 1; i < pts.length; i++) ctx.lineTo(Math.round(pts[i][0]), Math.round(pts[i][1]));
  ctx.closePath();
  ctx.fill();
}

// Contorno de 1px ao redor dos pixels opacos (dá o acabamento de pixel art).
export function outline(canvas, color = '#0b0910') {
  const ctx = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  const img = ctx.getImageData(0, 0, w, h);
  outlineData(img.data, w, h, color);
  ctx.putImageData(img, 0, 0);
}
export function outlineData(d, w, h, color = '#0b0910') {
  const [r, g, b] = hexToRgb(color);
  const solid = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) solid[i] = d[i * 4 + 3] > 40 ? 1 : 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (solid[i]) continue;
      if ((x > 0 && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (y > 0 && solid[i - w]) || (y < h - 1 && solid[i + w])) {
        d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255;
      }
    }
  }
}

// Volume automático: luz do alto/esquerda (brilho de aro azulado), sombra embaixo/direita
// e um leve gradiente vertical. Aplicado antes do contorno.
export function shadeVolume(canvas, strength = 1) {
  const ctx = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  const img = ctx.getImageData(0, 0, w, h);
  shadeVolumeData(img.data, w, h, strength);
  ctx.putImageData(img, 0, 0);
}
export function shadeVolumeData(d, w, h, strength = 1) {
  const op = new Uint8Array(w * h);
  let minY = h, maxY = 0;
  for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] > 40) { op[i] = 1; const y = (i / w) | 0; if (y < minY) minY = y; if (y > maxY) maxY = y; }
  if (maxY <= minY) return;
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : op[y * w + x]);
  const out = new Uint8ClampedArray(d);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!op[i]) continue;
    const k = i * 4;
    let r = d[k], g = d[k + 1], b = d[k + 2];
    const lum = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
    let m = 1;
    const up = !at(x, y - 1), left = !at(x - 1, y), down = !at(x, y + 1), right = !at(x + 1, y);
    const down2 = !at(x, y + 2), right2 = !at(x + 2, y);
    if (up || left) {
      // brilho de aro (puxa para um branco frio), mais forte em superfícies claras (metal)
      const a = (up && left ? 0.32 : 0.22) * strength * (0.6 + lum * 0.6);
      r += (225 - r) * a; g += (235 - g) * a; b += (255 - b) * a;
    } else if (down || right) m -= 0.28 * strength;
    else if (down2 || right2) m -= 0.12 * strength;
    const vy = (y - minY) / (maxY - minY);
    m -= Math.max(0, vy - 0.55) * 0.25 * strength;
    out[k] = r * m; out[k + 1] = g * m; out[k + 2] = b * m;
  }
  d.set(out);
}

export function silhouette(canvas, color = '#ffffff') {
  const [c, ctx] = makeCanvas(canvas.width, canvas.height);
  ctx.drawImage(canvas, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

export function mirror(canvas) {
  const [c, ctx] = makeCanvas(canvas.width, canvas.height);
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(canvas, 0, 0);
  return c;
}

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function shade(hex, amt) {
  const [r, g, b] = hexToRgb(hex);
  const f = (v) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  return '#' + [f(r), f(g), f(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

export function mix(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
