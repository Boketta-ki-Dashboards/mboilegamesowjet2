import { clamp } from '../engine/math';

export type Surface = 'snow' | 'concrete' | 'wood' | 'metal' | 'asphalt' | 'wet' | 'lino' | 'gravel' | 'stone';
/** Um Y gedrehter Kasten. `see`: blockiert Bewegung, aber keine Sicht (Gelaender, Zaeune, Glas). */
export interface Box {
  x: number;
  z: number;
  hx: number;
  hz: number;
  c: number;
  s: number;
  y0: number;
  y1: number;
  see: boolean;
  /** Umgekehrt: nimmt die Sicht, haelt aber niemanden auf (Vorhang, Planen) */ soft: boolean;
  on: boolean;
  tag: string;
  door: number;
  r: number;
}
/** Begehbare Flaeche/Rampe. h0 = Hoehe bei lokal -hz, h1 = Hoehe bei lokal +hz. */
export interface Floor {
  x: number;
  z: number;
  hx: number;
  hz: number;
  c: number;
  s: number;
  h0: number;
  h1: number;
  surface: Surface;
  zone: number;
}
export interface Ground {
  y: number;
  surface: Surface;
  zone: number;
}
export type HeightFn = (x: number, z: number) => number;
export type SurfaceFn = (x: number, z: number) => Surface;

const CELL = 4;
const key = (ix: number, iz: number): number => (ix + 2048) * 4096 + (iz + 2048);
export const STEP_UP = 0.46;
export const MAX_DROP = 0.7;

export class CollisionWorld {
  boxes: Box[] = [];
  floors: Floor[] = [];
  private bh = new Map<number, Box[]>();
  private fh = new Map<number, Floor[]>();
  constructor(
    public height: HeightFn = () => 0,
    public surface: SurfaceFn = () => 'snow',
    public bounds = { x0: -150, x1: 150, z0: -150, z1: 150 },
  ) {}

  addBox(
    x: number,
    z: number,
    w: number,
    d: number,
    yaw: number,
    y0: number,
    y1: number,
    o: { see?: boolean; tag?: string; door?: number; soft?: boolean } = {},
  ): Box {
    const b: Box = {
      x,
      z,
      hx: w / 2,
      hz: d / 2,
      c: Math.cos(yaw),
      s: Math.sin(yaw),
      y0,
      y1,
      see: !!o.see,
      soft: !!o.soft,
      on: true,
      tag: o.tag ?? '',
      door: o.door ?? -1,
      r: Math.hypot(w, d) / 2,
    };
    this.boxes.push(b);
    this.insert(this.bh, b, x, z, b.hx, b.hz, b.c, b.s);
    return b;
  }
  addFloor(x: number, z: number, w: number, d: number, yaw: number, h0: number, h1: number, surface: Surface, zone = 0): Floor {
    const f: Floor = { x, z, hx: w / 2, hz: d / 2, c: Math.cos(yaw), s: Math.sin(yaw), h0, h1, surface, zone };
    this.floors.push(f);
    this.insert(this.fh, f, x, z, f.hx, f.hz, f.c, f.s);
    return f;
  }
  private insert<T>(h: Map<number, T[]>, o: T, x: number, z: number, hx: number, hz: number, c: number, s: number): void {
    const ex = Math.abs(c) * hx + Math.abs(s) * hz + 0.6,
      ez = Math.abs(s) * hx + Math.abs(c) * hz + 0.6;
    for (let i = Math.floor((x - ex) / CELL); i <= Math.floor((x + ex) / CELL); i++)
      for (let j = Math.floor((z - ez) / CELL); j <= Math.floor((z + ez) / CELL); j++) {
        const k = key(i, j);
        const a = h.get(k);
        if (a) a.push(o);
        else h.set(k, [o]);
      }
  }
  private near<T>(h: Map<number, T[]>, x: number, z: number): readonly T[] {
    return h.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? EMPTY;
  }

  /** Hoechste begehbare Flaeche, die von Fusshoehe y aus mit einem Schritt erreichbar ist. */
  ground(x: number, z: number, y: number, up = STEP_UP): Ground {
    const t = this.height(x, z);
    let best = -Infinity;
    let surface: Surface = 'snow',
      zone = 0;
    if (t <= y + up) {
      best = t;
      surface = this.surface(x, z);
    }
    for (const f of this.near(this.fh, x, z) as readonly Floor[]) {
      const dx = x - f.x,
        dz = z - f.z,
        lx = dx * f.c - dz * f.s,
        lz = dx * f.s + dz * f.c;
      if (Math.abs(lx) > f.hx || Math.abs(lz) > f.hz) continue;
      const h = f.h0 + (f.h1 - f.h0) * ((lz + f.hz) / (2 * f.hz));
      if (h <= y + up && h > best - 0.001) {
        best = h;
        surface = f.surface;
        zone = f.zone;
      }
    }
    if (best === -Infinity) return { y: t, surface: this.surface(x, z), zone: 0 };
    return { y: best, surface, zone };
  }
  /** Kreis (Kapselquerschnitt) aus allen festen Kaesten schieben. Liefert die korrigierte Position. */
  resolve(x: number, z: number, r: number, y: number, h = 1.75): { x: number; z: number; hit: boolean } {
    let hit = false;
    for (let it = 0; it < 4; it++) {
      let moved = false;
      for (const b of this.near(this.bh, x, z) as readonly Box[]) {
        if (!b.on || b.soft || b.y1 <= y + STEP_UP * 0.6 || b.y0 >= y + h) continue;
        const dx = x - b.x,
          dz = z - b.z;
        if (dx * dx + dz * dz > (b.r + r) * (b.r + r)) continue;
        const lx = dx * b.c - dz * b.s,
          lz = dx * b.s + dz * b.c,
          qx = clamp(lx, -b.hx, b.hx),
          qz = clamp(lz, -b.hz, b.hz);
        let ex = lx - qx,
          ez = lz - qz;
        const d2 = ex * ex + ez * ez;
        if (d2 >= r * r - 1e-9) continue;
        if (d2 > 1e-10) {
          const d = Math.sqrt(d2),
            k = (r - d) / d;
          ex *= k;
          ez *= k;
        } else {
          const px = b.hx - Math.abs(lx),
            pz = b.hz - Math.abs(lz);
          if (px < pz) {
            ex = (lx < 0 ? -1 : 1) * (px + r);
            ez = 0;
          } else {
            ez = (lz < 0 ? -1 : 1) * (pz + r);
            ex = 0;
          }
        }
        x += ex * b.c + ez * b.s;
        z += -ex * b.s + ez * b.c;
        moved = hit = true;
      }
      if (!moved) break;
    }
    const B = this.bounds;
    if (x < B.x0 + r) {
      x = B.x0 + r;
      hit = true;
    }
    if (x > B.x1 - r) {
      x = B.x1 - r;
      hit = true;
    }
    if (z < B.z0 + r) {
      z = B.z0 + r;
      hit = true;
    }
    if (z > B.z1 - r) {
      z = B.z1 - r;
      hit = true;
    }
    return { x, z, hit };
  }
  /** Ist hier Platz fuer einen Koerper? Tueren zaehlen als frei; ihre id wird gemeldet. */
  clear(x: number, z: number, r: number, y: number, h = 1.75): { ok: boolean; door: number } {
    let door = -1;
    const B = this.bounds;
    if (x < B.x0 + r || x > B.x1 - r || z < B.z0 + r || z > B.z1 - r) return { ok: false, door };
    for (const b of this.near(this.bh, x, z) as readonly Box[]) {
      if (b.soft || b.y1 <= y + STEP_UP * 0.6 || b.y0 >= y + h) continue;
      const dx = x - b.x,
        dz = z - b.z,
        lx = dx * b.c - dz * b.s,
        lz = dx * b.s + dz * b.c,
        ex = Math.max(0, Math.abs(lx) - b.hx),
        ez = Math.max(0, Math.abs(lz) - b.hz);
      if (ex * ex + ez * ez < r * r) {
        if (b.door >= 0) door = b.door;
        else return { ok: false, door };
      }
    }
    return { ok: true, door };
  }
  /** Freie Sichtlinie? `ignore` blendet Kaesten mit diesem Tag aus (z. B. den angesehenen Schrank). */
  los(ax: number, ay: number, az: number, bx: number, by: number, bz: number, ignore = '', solidOnly = true): boolean {
    const dx = bx - ax,
      dy = by - ay,
      dz = bz - az,
      len = Math.hypot(dx, dz),
      n = Math.max(1, Math.ceil(len / (CELL * 0.5)));
    const seen = new Set<Box>(),
      decks = new Set<Floor>(),
      under = ay < this.height(ax, az) - 0.5 || by < this.height(bx, bz) - 0.5;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        px = ax + dx * t,
        pz = az + dz * t;
      if (!under && i > 0 && i < n && this.height(px, pz) > ay + dy * t + 0.05) return false;
      for (const b of this.near(this.bh, px, pz) as readonly Box[]) {
        if (!b.on || (solidOnly && b.see) || seen.has(b) || (ignore && b.tag === ignore)) continue;
        seen.add(b);
        if (segBox(b, ax, ay, az, dx, dy, dz)) return false;
      }
      // Geschossdecken, Podeste und Treppenlaeufe: niemand sieht oder greift durch einen Boden
      if (Math.abs(dy) > 0.02)
        for (const f of this.near(this.fh, px, pz) as readonly Floor[]) {
          if (decks.has(f)) continue;
          decks.add(f);
          if (segFloor(f, ax, ay, az, dx, dy, dz)) return false;
        }
    }
    return true;
  }
}
const EMPTY: readonly never[] = [];
/** Durchstoesst die Strecke die begehbare Flaeche (auch schraeg)? Beruehren an den Endpunkten zaehlt nicht. */
function segFloor(f: Floor, ax: number, ay: number, az: number, dx: number, dy: number, dz: number): boolean {
  const ox = ax - f.x,
    oz = az - f.z,
    lz = ox * f.s + oz * f.c,
    vz = dx * f.s + dz * f.c,
    k = (f.h1 - f.h0) / (2 * f.hz),
    // Abstand zur Flaeche am Anfang und seine Aenderung entlang der Strecke
    g0 = ay - (f.h0 + k * (lz + f.hz)),
    g1 = dy - k * vz;
  if (Math.abs(g1) < 1e-9) return false;
  const t = -g0 / g1;
  if (t <= 0.004 || t >= 0.996) return false;
  const lx = ox * f.c - oz * f.s + (dx * f.c - dz * f.s) * t;
  return Math.abs(lx) <= f.hx - 0.02 && Math.abs(lz + vz * t) <= f.hz - 0.02;
}
function segBox(b: Box, ax: number, ay: number, az: number, dx: number, dy: number, dz: number): boolean {
  const ox = ax - b.x,
    oz = az - b.z,
    lx = ox * b.c - oz * b.s,
    lz = ox * b.s + oz * b.c,
    vx = dx * b.c - dz * b.s,
    vz = dx * b.s + dz * b.c;
  let t0 = 0,
    t1 = 1;
  const slab = (o: number, v: number, lo: number, hi: number): boolean => {
    if (Math.abs(v) < 1e-9) return o >= lo && o <= hi;
    let a = (lo - o) / v,
      c = (hi - o) / v;
    if (a > c) {
      const q = a;
      a = c;
      c = q;
    }
    t0 = Math.max(t0, a);
    t1 = Math.min(t1, c);
    return t0 <= t1;
  };
  return slab(lx, vx, -b.hx, b.hx) && slab(lz, vz, -b.hz, b.hz) && slab(ay, dy, b.y0, b.y1);
}
