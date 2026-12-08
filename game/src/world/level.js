// Tilemap a partir de mapas ASCII + física AABB contra a grade.
import { TILE, GRAVITY, MAX_FALL } from '../config.js';

export const T_EMPTY = 0, T_SOLID = 1, T_ONEWAY = 2, T_SPIKE = 3, T_WATER = 4, T_LAVA = 5;

// Caracteres reservados do mapa
const TILE_CHARS = { '#': T_SOLID, '=': T_ONEWAY, '^': T_SPIKE, '~': T_WATER, '%': T_LAVA };

export class Level {
  constructor(area) {
    this.area = area;
    const rows = area.map;
    this.h = rows.length;
    this.w = Math.max(...rows.map((r) => r.length));
    this.grid = new Uint8Array(this.w * this.h);
    this.markers = []; // {ch, tx, ty}
    for (let y = 0; y < this.h; y++) {
      const row = rows[y];
      for (let x = 0; x < this.w; x++) {
        const ch = row[x] || '.';
        const t = TILE_CHARS[ch];
        if (t !== undefined) this.grid[y * this.w + x] = t;
        else if (ch !== '.' && ch !== ' ') this.markers.push({ ch, tx: x, ty: y });
      }
    }
    this.pw = this.w * TILE;
    this.ph = this.h * TILE;
  }

  tile(tx, ty) {
    if (tx < 0 || tx >= this.w) return T_SOLID; // paredes invisíveis nas bordas
    if (ty < 0) return T_EMPTY;
    if (ty >= this.h) return T_EMPTY;
    return this.grid[ty * this.w + tx];
  }
  solidAt(tx, ty) { return this.tile(tx, ty) === T_SOLID; }
  isSolidPx(x, y) { return this.solidAt(Math.floor(x / TILE), Math.floor(y / TILE)); }

  // Primeiro chão sólido abaixo de (x,y) em pixels
  groundBelow(x, y) {
    const tx = Math.floor(x / TILE);
    for (let ty = Math.max(0, Math.floor(y / TILE)); ty < this.h; ty++) {
      const t = this.tile(tx, ty);
      if (t === T_SOLID || t === T_ONEWAY) return ty * TILE;
    }
    return null;
  }

  // Varredura de tiles perigosos sob um retângulo
  hazardUnder(e) {
    const x0 = Math.floor((e.x + 2) / TILE), x1 = Math.floor((e.x + e.w - 3) / TILE);
    const y0 = Math.floor((e.y + e.h * 0.5) / TILE), y1 = Math.floor((e.y + e.h - 1) / TILE);
    let found = 0;
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const t = this.tile(tx, ty);
      if (t === T_SPIKE || t === T_WATER || t === T_LAVA) found = Math.max(found, t);
    }
    return found;
  }
}

// Move a entidade resolvendo colisões. e: {x,y,w,h,vx,vy,onGround,dropTimer,noGravity,gravityScale}
export function moveBody(e, level, dt) {
  if (!e.noGravity) {
    e.vy += GRAVITY * (e.gravityScale ?? 1) * dt;
    if (e.vy > MAX_FALL) e.vy = MAX_FALL;
  }
  e.hitWall = 0;
  // eixo X
  e.x += e.vx * dt;
  const y0 = Math.floor(e.y / TILE), y1 = Math.floor((e.y + e.h - 1) / TILE);
  if (e.vx > 0) {
    const tx = Math.floor((e.x + e.w) / TILE);
    for (let ty = y0; ty <= y1; ty++) if (level.solidAt(tx, ty)) { e.x = tx * TILE - e.w; e.vx = 0; e.hitWall = 1; break; }
  } else if (e.vx < 0) {
    const tx = Math.floor(e.x / TILE);
    for (let ty = y0; ty <= y1; ty++) if (level.solidAt(tx, ty)) { e.x = (tx + 1) * TILE; e.vx = 0; e.hitWall = -1; break; }
  }
  // eixo Y
  const prevBottom = e.y + e.h;
  e.y += e.vy * dt;
  const wasGround = e.onGround;
  e.onGround = false;
  e.groundType = 0;
  const x0 = Math.floor((e.x + 1) / TILE), x1 = Math.floor((e.x + e.w - 2) / TILE);
  if (e.vy > 0) {
    const ty = Math.floor((e.y + e.h) / TILE);
    for (let tx = x0; tx <= x1; tx++) {
      const t = level.tile(tx, ty);
      const top = ty * TILE;
      if (t === T_SOLID || (t === T_ONEWAY && prevBottom <= top + 0.5 && !(e.dropTimer > 0))) {
        e.y = top - e.h; e.vy = 0; e.onGround = true; e.groundType = t; break;
      }
    }
  } else if (e.vy < 0) {
    const ty = Math.floor(e.y / TILE);
    for (let tx = x0; tx <= x1; tx++) if (level.solidAt(tx, ty)) { e.y = (ty + 1) * TILE; e.vy = 0; break; }
  }
  if (e.dropTimer > 0) e.dropTimer -= dt;
  e.justLanded = !wasGround && e.onGround;
  return e;
}
