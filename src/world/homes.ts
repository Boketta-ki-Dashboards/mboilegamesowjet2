import { Frame, type Lot, type WorldBuilder } from './builder';
import { FLAT, floorPlan, innerWindow, radiator, railing, stairsVis, STOREY, DADO, type Gap, type Room } from './kit-interior';
import { GLASSDOOR, PANE } from './kit-building';
import { ceiling, curtains, HOME, item, type Item, type ItemId, type Look } from './kit-home';
import { HU, OPEN, opensAt, plansFor, T, uOf, type FlatPlan, type RoomKind } from './home-plans';
import { STORIES, type HomeType, type Story, TYPES } from './home-stories';
import { CACHE, type Cache } from '../story/homes';
import type { Mat, RGB } from './materials';
import { rng, type Rng } from '../engine/math';

/**
 * Begehbare Wohnungen (0.16). Laeuft nach dem Bau der Stadt, damit alles Bisherige samt Tuer- und Schranknummern bleibt, wo es war.
 * Grundriss, Einrichtung und Geschichte haengen nur an Stadt, Haus und Geschoss: dieselbe Wohnung sieht jede Nacht gleich aus.
 * Was in den Schubladen liegt und wer zu Hause ist, entscheidet erst der Startwert des Versuchs (gameplay/homes.ts).
 */
export interface Pt3 {
  x: number;
  y: number;
  z: number;
  yaw: number;
}
export interface HomeRoom {
  k: RoomKind;
  /** Mitte in der Welt */ x: number;
  z: number;
  w: number;
  d: number;
}
export interface Home {
  id: number;
  zone: number;
  /** Treppenhaus */ stair: number;
  lot: number;
  side: 'r' | 'l';
  storey: 0 | 1;
  no: number;
  type: HomeType;
  story: string;
  plan: string;
  y: number;
  /** Wohnungstuer */ door: number;
  /** Punkt im Flur hinter der Tuer */ in: Pt3;
  rooms: HomeRoom[];
  searches: number[];
  lockers: number[];
  /** Fluchtwege ausser der Wohnungstuer */ outs: { kind: 'window' | 'balcony' | 'pass'; id: number }[];
  /** Plaetze fuer Bewohner und Erscheinungen */ seats: (Pt3 & { sit: boolean; room: RoomKind })[];
  /** Dinge, an denen etwas geschehen kann */ things: {
    k: 'tv' | 'radio' | 'phone' | 'tap' | 'mirror' | 'photo' | 'rocker' | 'cradle' | 'cupboard' | 'clock';
    x: number;
    y: number;
    z: number;
    yaw: number;
  }[];
  /** brennt Licht? */ lit: boolean;
  /** Lampen dieser Wohnung: Nummern in b.lamps */ lamps: number[];
  /** Geheimfach: grosses Geheimnis der Stadt oder ein kleines; Nummer in b.searches */ cache: {
    kind: Cache;
    main: boolean;
    search: number;
  } | null;
}
const PAPERS: Record<HomeType, Mat[]> = {
  babuschka: ['tapA', 'tapC'],
  worker: ['tapB', 'tapE'],
  militia: ['tapF', 'tapB'],
  informant: ['tapF', 'tapD'],
  empty: ['tapF', 'wallQ'],
  rail: ['tapE', 'tapB'],
  collector: ['tapD', 'tapC'],
  musician: ['tapC', 'tapE'],
  functionary: ['tapD', 'tapA'],
  uncanny: ['tapF', 'tapA'],
};
const LOOKS: Record<HomeType, Omit<Look, 'k' | 'lit'>> = {
  babuschka: { wood: [0.66, 0.42, 0.26], cloth: [0.6, 0.34, 0.26], accent: [0.62, 0.5, 0.3], paint: [0.62, 0.72, 0.6], worn: false },
  worker: { wood: [0.72, 0.52, 0.34], cloth: [0.36, 0.44, 0.34], accent: [0.66, 0.36, 0.2], paint: [0.56, 0.66, 0.74], worn: false },
  militia: { wood: [0.5, 0.36, 0.26], cloth: [0.3, 0.34, 0.42], accent: [0.5, 0.12, 0.1], paint: [0.6, 0.64, 0.6], worn: false },
  informant: { wood: [0.44, 0.33, 0.26], cloth: [0.34, 0.32, 0.3], accent: [0.3, 0.34, 0.4], paint: [0.62, 0.6, 0.54], worn: false },
  empty: { wood: [0.42, 0.37, 0.32], cloth: [0.36, 0.34, 0.3], accent: [0.4, 0.36, 0.3], paint: [0.5, 0.52, 0.48], worn: true },
  rail: { wood: [0.6, 0.44, 0.3], cloth: [0.28, 0.38, 0.34], accent: [0.6, 0.2, 0.14], paint: [0.54, 0.68, 0.58], worn: false },
  collector: { wood: [0.54, 0.34, 0.22], cloth: [0.5, 0.3, 0.2], accent: [0.6, 0.46, 0.2], paint: [0.7, 0.66, 0.54], worn: false },
  musician: { wood: [0.56, 0.36, 0.24], cloth: [0.42, 0.2, 0.24], accent: [0.34, 0.4, 0.56], paint: [0.7, 0.68, 0.62], worn: false },
  functionary: { wood: [0.46, 0.27, 0.17], cloth: [0.44, 0.14, 0.12], accent: [0.66, 0.5, 0.24], paint: [0.74, 0.72, 0.66], worn: false },
  uncanny: { wood: [0.4, 0.32, 0.27], cloth: [0.34, 0.3, 0.32], accent: [0.4, 0.14, 0.14], paint: [0.52, 0.56, 0.54], worn: false },
};
/** Grundausstattung je Raum; `on` stellt etwas auf das zuletzt gebaute Moebel mit Platte. Reihenfolge = Vorrang. */
type Want = ItemId | `on:${ItemId}` | 'hide' | 'chair:dining' | 'chair:kTable' | 'chair:desk';
const BASE: Record<RoomKind, Want[]> = {
  living: [
    'wallUnit',
    'sofa',
    'tapestry',
    'tv',
    'floorLamp',
    'rug',
    'armchair',
    'coffee',
    'on:letters',
    'plant',
    'photos',
    'clock',
    'sillPlants',
  ],
  kitchen: ['kitchen', 'stove', 'sink', 'kTable', 'chair:kTable', 'fridge', 'tinShelf', 'stool', 'jars', 'calendar', 'sacks'],
  bed: ['bed', 'hide', 'night', 'wardrobe', 'dresser', 'patchRug', 'portrait', 'mirror', 'clothes', 'sillPlants'],
  kid: ['cot', 'hide', 'night', 'dresser', 'patchRug', 'photos', 'stool'],
  bath: ['bath', 'washline', 'basin', 'toilet', 'geyser', 'towels', 'washer'],
  hall: ['coatRack', 'phone', 'satchel', 'shoes', 'mirror', 'umbrella', 'runner', 'switch', 'broom'],
  store: ['toolbox', 'tinShelf', 'sacks', 'ladder', 'jars', 'broom', 'bicycle'],
  study: ['desk', 'chair:desk', 'tinShelf', 'bookcase', 'armchair', 'rug', 'globe', 'hide', 'photos'],
  niche: [],
};
const EMPTY_BASE: Partial<Record<RoomKind, Want[]>> = {
  living: ['debris', 'shrouded', 'bookcase', 'tv', 'floorLamp', 'plant', 'portrait', 'suitcase'],
  kitchen: ['kitchen', 'sink', 'debris', 'kTable', 'jars', 'fridge'],
  bed: ['ironBed', 'hide', 'wardrobe', 'debris', 'night', 'mirror'],
  kid: ['cot', 'debris', 'hide', 'chest'],
  hall: ['shoes', 'mirror', 'umbrella', 'coatRack', 'switch'],
};
/** Platten, auf denen etwas stehen kann */
const TOP: Partial<Record<ItemId, number>> = {
  dining: 0.768,
  kTable: 0.755,
  coffee: 0.51,
  desk: 0.776,
  radiola: 0.82,
  dresser: 0.888,
  sewing: 0.76,
};
/** Kindermoebel und Gestelle, die homeview.ts bewegt */
interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}
const hit = (a: Rect, b: Rect, m = 0): boolean => a.x0 < b.x1 - m && a.x1 > b.x0 + m && a.z0 < b.z1 - m && a.z1 > b.z0 + m;
interface Wall {
  /** Rahmen am linken Ende der Wand, x laeuft an ihr entlang, +z ins Zimmer */ f: (t: number, y: number) => Frame;
  L: number;
  /** belegte Flaechen an der Wand: von, bis, unten, oben */ use: [number, number, number, number][];
  window: boolean;
  rect: (t0: number, t1: number, d: number) => Rect;
}
/** Ein Zimmer beim Einrichten: Waende, belegter Boden, Tueren. */
export class Fitting {
  readonly walls: Wall[];
  readonly solid: Rect[] = [];
  /** Tuerbereiche bleiben frei */ readonly doors: { r: Rect; x: number; z: number }[] = [];
  readonly soft: Rect[] = [];
  lastTop: { f: Frame; y: number; w: number } | null = null;
  constructor(
    readonly f: Frame,
    readonly r: Rect,
    readonly k: RoomKind,
    /** halbe Breite, die ein Weg mindestens behaelt */ private readonly way: number,
  ) {
    const { x0, x1, z0, z1 } = r,
      W = x1 - x0,
      D = z1 - z0;
    this.walls = [
      {
        f: (t, y) => f.sub(x0 + t, y, z0, 0),
        L: W,
        use: [],
        window: false,
        rect: (a, c, d) => ({ x0: x0 + a, x1: x0 + c, z0, z1: z0 + d }),
      },
      {
        f: (t, y) => f.sub(x1 - t, y, z1, Math.PI),
        L: W,
        use: [],
        window: false,
        rect: (a, c, d) => ({ x0: x1 - c, x1: x1 - a, z0: z1 - d, z1 }),
      },
      {
        f: (t, y) => f.sub(x0, y, z1 - t, Math.PI / 2),
        L: D,
        use: [],
        window: false,
        rect: (a, c, d) => ({ x0, x1: x0 + d, z0: z1 - c, z1: z1 - a }),
      },
      {
        f: (t, y) => f.sub(x1, y, z0 + t, -Math.PI / 2),
        L: D,
        use: [],
        window: false,
        rect: (a, c, d) => ({ x0: x1 - d, x1, z0: z0 + a, z1: z0 + c }),
      },
    ];
  }
  /** Sperrt eine Oeffnung in einer Wand; x, z = Mitte der Oeffnung an der Wand */
  open(x: number, z: number, w: number, top = 2.3, bottom = 0): void {
    const { x0, x1, z0, z1 } = this.r,
      e = 0.2;
    const i = Math.abs(z - z0) < e ? 0 : Math.abs(z - z1) < e ? 1 : Math.abs(x - x0) < e ? 2 : 3,
      W = this.walls[i],
      t = i === 0 ? x - x0 : i === 1 ? x1 - x : i === 2 ? z1 - z : z - z0;
    W.use.push([t - w / 2 - 0.1, t + w / 2 + 0.1, bottom, top]);
    if (bottom > 0.3) {
      W.window = true;
      return;
    }
    const q = W.rect(t - w / 2 - 0.08, t + w / 2 + 0.08, 0.95),
      c = W.rect(t, t, 1.1);
    this.doors.push({
      r: q,
      x: i > 1 ? (i === 2 ? c.x1 : c.x0) : (c.x0 + c.x1) / 2,
      z: i < 2 ? (i === 0 ? c.z1 : c.z0) : (c.z0 + c.z1) / 2,
    });
  }
  /** Bleiben alle Tueren und der Punkt p miteinander verbunden, wenn auch `add` steht? */
  linked(add: Rect[], p: { x: number; z: number }[] = []): boolean {
    const S = [...this.solid, ...add],
      { x0, x1, z0, z1 } = this.r,
      c = 0.2,
      m = this.way,
      nx = Math.max(1, Math.floor((x1 - x0) / c)),
      nz = Math.max(1, Math.floor((z1 - z0) / c)),
      free = new Uint8Array(nx * nz);
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const x = x0 + (i + 0.5) * c,
          z = z0 + (j + 0.5) * c;
        const door = this.doors.some((d) => x > d.r.x0 && x < d.r.x1 && z > d.r.z0 && z < d.r.z1),
          wall = !door && (x < x0 + m || x > x1 - m || z < z0 + m || z > z1 - m);
        if (wall) continue;
        let ok = true;
        for (const q of S) {
          const ex = Math.max(q.x0 - x, 0, x - q.x1),
            ez = Math.max(q.z0 - z, 0, z - q.z1);
          if (ex * ex + ez * ez < m * m) {
            ok = false;
            break;
          }
        }
        if (ok) free[j * nx + i] = 1;
      }
    const near = (x: number, z: number, r: number): number => {
      let b = -1,
        bd = r * r;
      for (let j = 0; j < nz; j++)
        for (let i = 0; i < nx; i++) {
          if (!free[j * nx + i]) continue;
          const d = (x0 + (i + 0.5) * c - x) ** 2 + (z0 + (j + 0.5) * c - z) ** 2;
          if (d < bd) {
            bd = d;
            b = j * nx + i;
          }
        }
      return b;
    };
    const D = this.doors.map((d) => near(d.x, d.z, 0.55)),
      P = p.map((q) => near(q.x, q.z, 0.62));
    if (!D.length || D.some((d) => d < 0) || P.some((d) => d < 0)) return false;
    const seen = new Uint8Array(nx * nz),
      Q = [D[0]];
    seen[D[0]] = 1;
    for (let h = 0; h < Q.length; h++) {
      const i = Q[h] % nx,
        j = (Q[h] / nx) | 0;
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const u = i + a,
          v = j + b;
        if (u < 0 || v < 0 || u >= nx || v >= nz) continue;
        const n = v * nx + u;
        if (free[n] && !seen[n]) {
          seen[n] = 1;
          Q.push(n);
        }
      }
    }
    return [...D, ...P].every((d) => seen[d]);
  }
  /** Punkte, die auch spaeter erreichbar bleiben muessen (vor Schraenken und Schubladen) */ readonly fronts: { x: number; z: number }[] =
    [];
  /** Stellt ein Stueck an die beste freie Wand; null, wenn es nirgends passt. */
  place(
    it: Pick<Item, 'w' | 'd' | 'h' | 'hang' | 'flat'>,
    r: Rng,
    front: boolean,
    only?: (w: Wall) => boolean,
  ): { f: Frame; w: number; rect: Rect } | null {
    const lo = it.hang !== undefined ? it.hang - it.h / 2 : 0,
      hi = lo + it.h,
      C: { W: Wall; t: number; s: number }[] = [];
    for (const W of this.walls) {
      if (W.L < it.w + 0.04 || (only && !only(W))) continue;
      const T = new Set<number>([it.w / 2 + 0.03, W.L - it.w / 2 - 0.03, W.L / 2]);
      for (const u of W.use) {
        T.add(u[0] - it.w / 2 - 0.03);
        T.add(u[1] + it.w / 2 + 0.03);
      }
      for (let t = it.w / 2 + 0.03; t <= W.L - it.w / 2; t += 0.35) T.add(t);
      for (const t of T) {
        const a = t - it.w / 2,
          c = t + it.w / 2;
        if (a < 0.01 || c > W.L - 0.01) continue;
        if (W.use.some((u) => u[0] < c - 0.01 && u[1] > a + 0.01 && u[2] < hi - 0.01 && u[3] > lo + 0.01)) continue;
        // Nah an Ecken und Nachbarn wohnt es sich dichter; Bilder haengen dagegen lieber mittig
        let gap = Math.min(a, W.L - c);
        for (const u of W.use) if (u[2] < hi && u[3] > lo) gap = Math.min(gap, Math.abs(u[0] - c), Math.abs(a - u[1]));
        const mid = Math.abs(t - W.L / 2);
        C.push({ W, t, s: (it.hang !== undefined ? mid * 0.5 : Math.min(gap, 0.8) * 1.2) + r() * 0.9 });
      }
    }
    C.sort((p, q) => p.s - q.s);
    for (const { W, t } of C.slice(0, 40)) {
      const off = W.window && it.hang === undefined && !it.flat ? 0.16 : 0,
        q = W.rect(t - it.w / 2, t + it.w / 2, it.d + off);
      if (it.hang === undefined && !it.flat) {
        if (q.x0 < this.r.x0 - 0.01 || q.x1 > this.r.x1 + 0.01 || q.z0 < this.r.z0 - 0.01 || q.z1 > this.r.z1 + 0.01) continue;
        if (this.solid.some((k) => hit(q, k, 0.005)) || this.doors.some((d) => hit(q, d.r))) continue;
        // Punkt vor dem Moebel in Zimmerkoordinaten
        const g = W.f(t, 0),
          px = g.x + g.s * (it.d + off + 0.5),
          pz = g.z + g.c * (it.d + off + 0.5),
          l = this.local(px, pz);
        if (!this.linked([q], [...this.fronts, ...(front ? [l] : [])])) continue;
        this.solid.push(q);
        if (front) this.fronts.push(l);
      } else if (front) {
        // Was an der Wand haengt und sich oeffnen laesst, braucht davor einen freien Platz, auch spaeter noch
        const g = W.f(t, 0),
          l = this.local(g.x + g.s * (it.d + 0.42), g.z + g.c * (it.d + 0.42)),
          R0 = { x0: l.x - 0.3, x1: l.x + 0.3, z0: l.z - 0.3, z1: l.z + 0.3 };
        if (this.solid.some((k) => hit(R0, k)) || !this.linked([], [...this.fronts, l])) continue;
        this.fronts.push(l);
      }
      W.use.push([t - it.w / 2, t + it.w / 2, lo, hi]);
      const f = W.f(t, 0);
      return { f: off ? f.sub(0, 0, off) : f, w: it.w, rect: q };
    }
    return null;
  }
  local(x: number, z: number): { x: number; z: number } {
    const dx = x - this.f.x,
      dz = z - this.f.z;
    return { x: dx * this.f.c - dz * this.f.s, z: dx * this.f.s + dz * this.f.c };
  }
  /** Mitten ins Zimmer, mit Platz ringsum; Teppiche brauchen keinen. */
  centre(it: Item, r: Rng): Frame | null {
    const { x0, x1, z0, z1 } = this.r,
      W = x1 - x0,
      D = z1 - z0,
      turn = it.w > it.d && D > W ? 1 : 0,
      w = turn ? it.d : it.w,
      d = turn ? it.w : it.d;
    if (it.flat) {
      if (w > W - 0.3 || d > D - 0.3) return null;
      return this.f.sub((x0 + x1) / 2, 0, (z0 + z1) / 2, turn * (Math.PI / 2)).sub(0, 0, -it.d / 2);
    }
    let best: Frame | null = null,
      bs = 0;
    for (let i = 0; i < 40; i++) {
      const x = x0 + 0.9 + w / 2 + r() * Math.max(0, W - w - 1.8),
        z = z0 + 0.9 + d / 2 + r() * Math.max(0, D - d - 1.8);
      if (x + w / 2 > x1 - 0.85 || z + d / 2 > z1 - 0.85) continue;
      const q = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 };
      if (this.doors.some((k) => hit(q, k.r))) continue;
      let m = 9;
      for (const k of this.solid) m = Math.min(m, Math.hypot(Math.max(k.x0 - q.x1, q.x0 - k.x1, 0), Math.max(k.z0 - q.z1, q.z0 - k.z1, 0)));
      if (m < 0.5 || m <= bs || !this.linked([q], this.fronts)) continue;
      bs = m;
      best = this.f.sub(x, 0, z, turn * (Math.PI / 2)).sub(0, 0, -it.d / 2);
    }
    if (best) {
      const c = this.local(best.px(0, it.d / 2), best.pz(0, it.d / 2));
      this.solid.push({ x0: c.x - w / 2, x1: c.x + w / 2, z0: c.z - d / 2, z1: c.z + d / 2 });
    }
    return best;
  }
}
const RUGS: Mat[] = ['tapA', 'tapB', 'tapC', 'tapD', 'tapE', 'tapF'];
/** Baut alle Wohnungen einer Stadt. */
export function homes(b: WorldBuilder, num: number, seed: number): void {
  const types = TYPES[num] ?? [],
    used = new Map<string, number>();
  let i = 0;
  // Das grosse Geheimnis liegt nie in der ersten Wohnung am Weg; zwei kleinere Faecher kommen dazu, wo es genug Wohnungen gibt
  const count = b.lots.reduce((a, L) => a + (L.r ? 2 : 0) + (L.l ? 2 : 0), 0),
    main = count > 2 ? 1 + ((num * 5 + 2) % (count - 1)) : count - 1,
    KINDS: Cache[] = ['wallSafe', 'looseBoard', 'hollowRadio'],
    caches = new Map<number, { kind: Cache; main: boolean }>();
  if (count > 3) for (const k of [(main + 2) % count, (main + 5) % count]) caches.set(k, { kind: KINDS[(num + k) % 3], main: false });
  caches.set(main, { kind: CACHE[num], main: true });
  // Ein Haus am Kartenrand kann mit einer Ecke ueber die Spielgrenze reichen: Wohnungen gehoeren ganz dazu
  for (const L of b.lots)
    for (const x of [L.bx - 1.75 - L.l, L.bx + 1.75 + L.r])
      for (const z of [-L.d / 2, L.d / 2]) {
        const B = b.col.bounds,
          [X, Z] = [L.f.px(x, z), L.f.pz(x, z)];
        B.x0 = Math.min(B.x0, X);
        B.x1 = Math.max(B.x1, X);
        B.z0 = Math.min(B.z0, Z);
        B.z1 = Math.max(B.z1, Z);
      }
  b.lots.forEach((L, li) => {
    if (L.cfg.link && L.r && L.l) gallery(b, L);
    const taken = new Set<string>();
    for (const storey of [0, 1] as const)
      for (const side of ['r', 'l'] as const) {
        const W = side === 'r' ? L.r : L.l;
        if (!W) continue;
        const type = types[i % types.length],
          r = rng(seed * 31 + num * 977 + li * 131 + storey * 17 + (side === 'l' ? 7 : 0)),
          P = plansFor(side, L),
          // Die Oeffnungen der Fassade stehen fest: der Grundriss muss dort ein passendes Zimmer haben
          fits = P.filter((p) => holes(L, side, storey).every((h) => p.rooms.some((q) => opensAt(q, h, L.d - 0.6)))),
          fresh = fits.filter((p) => !taken.has(p.id)),
          pool = fresh.length ? fresh : fits,
          // Seltene Grundrisse zuerst: jede Stadt soll moeglichst viele verschiedene zeigen
          plan = [...pool].sort((p, q) => (used.get(p.id) ?? 0) - (used.get(q.id) ?? 0) || (r() < 0.5 ? -1 : 1))[0];
        if (!plan) {
          b.misfit.push(`Haus ${li} ${side}${storey}`);
          continue;
        }
        taken.add(plan.id);
        used.set(plan.id, (used.get(plan.id) ?? 0) + 1);
        const S = STORIES.filter((q) => q.type === type),
          story = S[(num + i) % S.length];
        flat(b, L, li, storey, side, type, story, plan, r, caches.get(i) ?? null);
        i++;
      }
  });
}
/** Offene Fenster und Balkontueren, die diese Wohnung bedienen muss. */
function holes(L: Lot, side: 'r' | 'l', storey: 0 | 1): { u: number; back: boolean; store?: boolean }[] {
  const e = Math.round((L.bx - L.bay0) / L.bayW);
  if (storey === 1) return L.cfg.link ? [{ u: uOf(L, side, side === 'r' ? e + 1 : e - 1), back: true, store: true }] : [];
  return L.out.filter((o) => o.side === side).map((o) => ({ u: uOf(L, side, o.bay), back: o.face === 'back' }));
}
function flat(
  b: WorldBuilder,
  L: Lot,
  li: number,
  storey: 0 | 1,
  side: 'r' | 'l',
  type: HomeType,
  story: Story,
  plan: FlatPlan,
  r: Rng,
  cache: { kind: Cache; main: boolean } | null,
): void {
  const R = side === 'r',
    y = STOREY[storey],
    W = R ? L.r : L.l,
    // Mitte des Wohnungsstreifens; links reicht er hinter dem Treppenhaus durch
    xa = R ? L.bx + 1.75 : L.bx - 1.75 - W,
    xb = R ? L.bx + 1.75 + W : L.bx + 1.75,
    cx = (xa + xb) / 2,
    f = L.f.sub(cx, 0, 0),
    X = (u: number): number => (R ? L.bx + 2.05 + u : L.bx - 2.05 - u) - cx,
    Z = (v: number): number => -L.d / 2 + 0.3 + v,
    h = 2.5,
    lit = story.lit ?? (type !== 'empty' && r() < 0.8),
    look: Look = { ...LOOKS[type], k: r(), lit },
    no = L.no + storey * 3 + (R ? 2 : 0),
    zone = b.room(`Кв. ${no}`, L.f, L.bx + (R ? 1 : -1) * (1.75 + W / 2), 0, Math.hypot(W, L.d) / 2 + 2, y + 2.6),
    home: Home = {
      id: b.homes.length,
      zone,
      stair: L.zone,
      lot: li,
      side,
      storey,
      no,
      type,
      story: story.id,
      plan: plan.id,
      y: L.f.y + y,
      door: -1,
      in: { x: 0, y: 0, z: 0, yaw: 0 },
      rooms: [],
      searches: [],
      lockers: [],
      outs: [],
      seats: [],
      things: [],
      lit,
      lamps: [],
      cache: cache && { ...cache, search: -1 },
    };
  b.homes.push(home);
  b.zones[zone].house = L.zone;
  b.zones[zone].y0 = L.f.y + y - 0.2;
  const pap = PAPERS[type],
    rects: Rect[] = plan.rooms.map((q) => ({
      x0: Math.min(X(q.u0), X(q.u1)),
      x1: Math.max(X(q.u0), X(q.u1)),
      z0: Z(q.v0),
      z1: Z(q.v1),
    })),
    style = (k: RoomKind): Partial<Room> =>
      k === 'kitchen'
        ? { wall: 'wallP', floor: 'check', dado: look.paint, tint: [0.86, 0.84, 0.76] }
        : k === 'bath'
          ? { wall: 'tileW', floor: 'tile', dado: DADO.none, tint: look.worn ? [0.5, 0.5, 0.44] : [0.72, 0.76, 0.74] }
          : k === 'store' || k === 'niche'
            ? { wall: 'wallQ', floor: 'woodG', dado: DADO.none, tint: [0.7, 0.68, 0.62] }
            : k === 'hall'
              ? { wall: pap[1], floor: 'lino', dado: DADO.none, tint: [0.86, 0.84, 0.8] }
              : {
                  wall: k === 'living' ? pap[0] : RUGS[(plan.id.length + storey * 2 + li + (R ? 0 : 3)) % 6],
                  floor: type === 'functionary' || type === 'collector' || type === 'musician' ? 'parq' : 'woodF',
                  dado: DADO.none,
                  tint: look.worn ? [0.7, 0.66, 0.6] : [1, 1, 1],
                },
    // Das Wegenetz liegt auf einem Halbmeterraster. Steht das Haus schraeg dazu, braucht ein Durchgang mehr Breite
    slant = Math.abs(Math.sin(2 * L.f.yaw)) > 0.3,
    DW = slant ? 1.36 : 1.14,
    rooms: Room[] = plan.rooms.map((q, i) => ({ ...rects[i], h, ...style(q.k) })),
    gaps: Gap[] = [],
    fit = rects.map((q, i) => new Fitting(f.sub(0, y, 0), q, plan.rooms[i].k, slant ? 0.68 : 0.54)),
    doors: {
      x: number;
      z: number;
      ry: number;
      w: number;
      h: number;
      style: 'home' | 'flat' | 'glass' | 'shelf';
      to?: number;
      out?: number;
    }[] = [];
  // Durchgaenge zwischen den Zimmern
  for (const l of plan.links) {
    const a = rects[l.a],
      c = rects[l.b],
      w = l.w ?? DW,
      side2 = a.x1 < c.x0 + 0.01 || c.x1 < a.x0 + 0.01,
      t = l.at ?? 0.5;
    if (side2) {
      const p = a.x1 < c.x0 + 0.01 ? [a.x1, c.x0] : [c.x1, a.x0],
        z0 = Math.max(a.z0, c.z0) + 0.2 + w / 2,
        z1 = Math.min(a.z1, c.z1) - 0.2 - w / 2,
        z = Math.max(Math.min(z0, z1), Math.min(Math.max(z0, z1), z0 + (z1 - z0) * t));
      gaps.push({ x0: p[0], x1: p[1], z0: z - w / 2, z1: z + w / 2, h: 2.08 });
      fit[l.a].open(p[0] === a.x1 ? a.x1 : a.x0, z, w);
      fit[l.b].open(p[0] === a.x1 ? c.x0 : c.x1, z, w);
      if (l.door) doors.push({ x: (p[0] + p[1]) / 2, z, ry: Math.PI / 2, w, h: 2.06, style: 'home' });
    } else {
      const p = a.z1 < c.z0 + 0.01 ? [a.z1, c.z0] : [c.z1, a.z0],
        x0 = Math.max(a.x0, c.x0) + 0.2 + w / 2,
        x1 = Math.min(a.x1, c.x1) - 0.2 - w / 2,
        x = Math.max(Math.min(x0, x1), Math.min(Math.max(x0, x1), x0 + (x1 - x0) * t));
      gaps.push({ x0: x - w / 2, x1: x + w / 2, z0: p[0], z1: p[1], h: 2.08 });
      fit[l.a].open(x, p[0] === a.z1 ? a.z1 : a.z0, w);
      fit[l.b].open(x, p[0] === a.z1 ? c.z0 : c.z1, w);
      if (l.door) doors.push({ x, z: (p[0] + p[1]) / 2, ry: 0, w, h: 2.06, style: 'home' });
    }
  }
  // Winkel im Flur oder in der Stube: zwei Rechtecke ohne Wand dazwischen halten den Uebergang frei
  rects.forEach((a, i) =>
    rects.forEach((c, j) => {
      if (j <= i) return;
      const x0 = Math.max(a.x0, c.x0),
        x1 = Math.min(a.x1, c.x1),
        z0 = Math.max(a.z0, c.z0),
        z1 = Math.min(a.z1, c.z1);
      if (x1 - x0 > 0.5 && Math.abs(z1 - z0) < 0.01) for (const q of [fit[i], fit[j]]) q.open((x0 + x1) / 2, z0, x1 - x0 - 0.16);
      else if (z1 - z0 > 0.5 && Math.abs(x1 - x0) < 0.01) for (const q of [fit[i], fit[j]]) q.open(x0, (z0 + z1) / 2, z1 - z0 - 0.16);
    }),
  );
  // Wohnungstuer
  const D2 = L.d / 2;
  if (R) {
    const z = D2 - 0.32 - FLAT.s;
    gaps.push({ x0: X(-0.3), x1: X(0), z0: z - FLAT.w / 2, z1: z + FLAT.w / 2, h: FLAT.h });
    fit[0].open(X(0), z, FLAT.w);
    doors.push({ x: X(-0.16), z, ry: Math.PI / 2, w: FLAT.w, h: FLAT.h - 0.02, style: 'flat', to: L.zone });
  } else {
    const x = L.bx + FLAT.x - cx,
      z = D2 - 7.82;
    gaps.push({ x0: x - FLAT.w / 2, x1: x + FLAT.w / 2, z0: z - 0.3, z1: z, h: FLAT.h });
    fit[0].open(x, z - 0.3, FLAT.w);
    doors.push({ x, z: z - 0.14, ry: 0, w: FLAT.w, h: FLAT.h - 0.02, style: 'flat', to: L.zone });
  }
  // Geheimer Durchgang hinter dem Treppenhaus: Regal links im Flur, Nische, Regal rechts in der Kueche
  if (L.cfg.pass?.includes(storey) && L.r && L.l) {
    const v0 = Math.max(0, L.d - 8.42 - 1.35),
      z0 = Z(v0),
      z1 = z0 + 1.2;
    if (R) {
      gaps.push({ x0: X(-0.3), x1: X(0), z0, z1, h: 2.08 });
      const k = rects.findIndex((q) => Math.abs(q.x0 - X(0)) < 0.01 && q.z0 < z0 + 0.01 && q.z1 > z1 - 0.01);
      if (k >= 0) fit[k].open(X(0), (z0 + z1) / 2, 1.2);
      doors.push({ x: X(-0.06), z: (z0 + z1) / 2, ry: Math.PI / 2, w: 1.2, h: 2.06, style: 'shelf' });
    } else {
      const n: Rect = { x0: X(HU - T), x1: L.bx + 1.75 - cx, z0, z1 };
      rects.push(n);
      rooms.push({ ...n, h, ...style('niche') });
      gaps.push({ x0: X(HU), x1: X(HU - T), z0, z1, h: 2.08 });
      fit[0].open(X(HU), (z0 + z1) / 2, 1.2);
      doors.push({ x: X(HU - 0.07), z: (z0 + z1) / 2, ry: Math.PI / 2, w: 1.2, h: 2.06, style: 'shelf' });
    }
  }
  // Fenster an den Fensterachsen des Hauses; eines im Hochparterre steht offen
  const panes: { x: number; z: number; ry: number; w: number; out: boolean; fi: number }[] = [];
  plan.rooms.forEach((q, i) => {
    if (q.k === 'niche') return;
    for (const back of [true, false]) {
      const z = back ? Z(0) : Z(L.d - 0.6);
      if (Math.abs((back ? rects[i].z0 : rects[i].z1) - z) > 0.01) continue;
      for (let k = 0; k < L.bays; k++) {
        const x = L.bay0 + k * L.bayW - cx;
        if (x < rects[i].x0 + OPEN || x > rects[i].x1 - OPEN) continue;
        const e = Math.round((L.bx - L.bay0) / L.bayW),
          hole = storey === 0 && L.out.some((o) => o.side === side && (o.face === 'back') === back && o.bay === k),
          balc = storey === 1 && back && !!L.cfg.link && Math.abs(k - e) === 1;
        if (hole) {
          gaps.push({ x0: x - PANE.w / 2, x1: x + PANE.w / 2, z0: back ? z - 0.3 : z, z1: back ? z : z + 0.3, h: PANE.h, sill: PANE.sill });
          fit[i].open(x, z, PANE.w);
        } else if (balc) {
          gaps.push({ x0: x - GLASSDOOR.w / 2, x1: x + GLASSDOOR.w / 2, z0: z - 0.3, z1: z, h: GLASSDOOR.h });
          fit[i].open(x, z, GLASSDOOR.w);
          doors.push({ x, z: z - 0.12, ry: 0, w: GLASSDOOR.w, h: GLASSDOOR.h - 0.02, style: 'glass', to: 0, out: Math.PI });
        } else if (x > rects[i].x0 + 0.8 && x < rects[i].x1 - 0.8) {
          const w = q.k === 'bath' || q.k === 'store' ? 0.6 : 1.35;
          panes.push({ x, z, ry: back ? 0 : Math.PI, w, out: false, fi: i });
          fit[i].open(x, z, w + 0.5, 2.45, 0.85);
        }
        if (hole) panes.push({ x, z, ry: back ? 0 : Math.PI, w: PANE.w, out: true, fi: i });
      }
    }
  });
  floorPlan(b, f, { w: xb - xa, d: L.d, solidH: 6.7 }, rooms, gaps, zone, {
    y,
    lamps: false,
    dado: DADO.none,
    own: true,
    gapLike: { ...rooms[0], wall: 'wallP', tint: [0.72, 0.68, 0.58], floor: 'woodG' },
    solid: storey ? [STOREY[1] - 0.02, 6.7] : [STOREY[0] - 0.2, STOREY[1] - 0.02],
    hollow: R ? undefined : { x0: L.bx - 1.75 - cx, x1: L.bx + 1.75 - cx, z0: D2 - 7.82, z1: D2 },
  });
  const g = f.sub(0, y, 0),
    lamp0 = b.lamps.length,
    gate = (x: number, z: number, ry: number, door: number): void => {
      b.gates.push({ x: g.px(x, z), y: g.y, z: g.pz(x, z), yaw: g.yaw + ry, door });
    };
  for (const q of gaps)
    if (!q.sill && !doors.some((d) => d.x > q.x0 - 0.01 && d.x < q.x1 + 0.01 && d.z > q.z0 - 0.01 && d.z < q.z1 + 0.01))
      gate((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2, q.x1 - q.x0 > q.z1 - q.z0 ? 0 : Math.PI / 2, -1);
  b.within(zone, () => {
    for (const d of doors) {
      const id = b.door(g, d.x, 0, d.z, d.ry, d.w, d.h, d.style);
      gate(d.x, d.z, d.ry, id);
      if (d.style === 'flat') {
        // Zwei Haelften: Vom Treppenhaus aus ist die Wohnung hinter der geschlossenen Tuer nicht gezeichnet, die Laibung davor muss da sein
        const out = R ? Math.sign(X(-0.3) - X(-0.16)) : 1,
          deep = 0.152,
          c: RGB = [0.4, 0.3, 0.22];
        casing(b, g, d.x, d.z, d.ry, d.w, d.h, c, -out * 0.03, 0.06);
        b.within(L.zone, () => {
          casing(b, g, d.x, d.z, d.ry, d.w, d.h, c, (out * deep) / 2, deep);
          // Schwelle: Der Boden im Tuerrahmen gehoert sonst zur Wohnung
          b.box(g.sub(d.x, 0, d.z, d.ry), 'woodG', 0, 0.006, out * (deep / 2 - 0.02), d.w + 0.02, 0.03, deep + 0.04, {
            tint: [0.3, 0.22, 0.16],
          });
        });
      } else casing(b, g, d.x, d.z, d.ry, d.w, d.h, [0.72, 0.7, 0.64]);
      if (d.style === 'flat') {
        home.door = id;
        // Das Schild haengt im Treppenhaus
        const q = R
          ? L.f.sub(L.bx + 1.75 - 0.012, y + 1.66, D2 - 0.32 - FLAT.s - 0.78, -Math.PI / 2)
          : L.f.sub(L.bx + FLAT.x - 0.8, y + 1.66, D2 - 7.82 + 0.012, 0);
        b.within(L.zone, () => b.sign(q, String(no), 'plate', 0, 0, 0, 0.14, 0.1));
        // Von der Wohnung ins Treppenhaus
        b.portal(zone, g, d.x, d.h / 2, d.z, R ? -Math.PI / 2 : 0, d.w, d.h, id, L.zone);
      } else if (d.to === 0) {
        b.portal(zone, g, d.x, d.h / 2, d.z, Math.PI, d.w, d.h, id);
        home.outs.push({ kind: 'balcony', id });
      } else if (d.style === 'shelf') {
        home.outs.push({ kind: 'pass', id });
        // Die Nische gehoert zur linken Wohnung. Das Regal der rechten oeffnet sich in sie hinein: Ohne diese Oeffnung saehe man ins Leere
        const mate = R ? null : b.homes.find((q) => q.lot === li && q.storey === storey && q.zone !== zone),
          shelf = mate?.outs.find((q) => q.kind === 'pass'),
          q = shelf && b.doors[shelf.id];
        if (mate && q) b.portal(mate.zone, new Frame(q.x, q.y, q.z, L.f.yaw), 0, q.h / 2, 0, -Math.PI / 2, q.w, q.h, q.id, zone);
      }
    }
    for (const p of panes) {
      const q = g.sub(p.x, 0, p.z, p.ry);
      if (p.out) {
        b.portal(zone, q, 0, PANE.sill + PANE.h / 2, -0.3, Math.PI, PANE.w, PANE.h);
        const n = q.sub(0, 0, -0.3, Math.PI);
        b.within(0, () => hatch(b, n.sub(0, -STOREY[0], 0)));
        // Kante auf dem Fensterbrett; draussen steht man auf dem Kellerhals, drinnen auf dem Boden der Wohnung
        const e = n.sub(0, -0.25, -0.15);
        home.outs.push({
          kind: 'window',
          id: b.vault('window', e, 0, 0, 0, 1.15, PANE.sill + 0.3, 0.85, [HATCH - STOREY[0] + 0.25, 0.25]),
        });
        continue;
      }
      const small = p.w < 1;
      innerWindow(b, q, 0, 1.6, 0.005, 0, p.w, small ? 0.6 : 1.35);
      if (!small && !look.worn) curtains(b, q, 1.6, p.w, 1.35, look.accent, type === 'informant' || type === 'uncanny' ? 1 : r() * 0.6, r);
      if (!small) radiator(b, q, 0, 0, 0, 0, 7);
    }
  });
  furnish(b, g, home, plan, fit, look, story, r, zone);
  const L0 = home.lamps;
  for (let k = lamp0; k < b.lamps.length; k++) L0.push(k);
  plan.rooms.forEach((q, i) => {
    const c = rects[i];
    home.rooms.push({
      k: q.k,
      x: f.px((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2),
      z: f.pz((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2),
      w: c.x1 - c.x0,
      d: c.z1 - c.z0,
    });
  });
  const e = fit[0].doors[doorAt(fit[0], doors)];
  home.in = { x: g.px(e.x, e.z), y: g.y, z: g.pz(e.x, e.z), yaw: 0 };
}
/** Hoehe des Kellerhalses unter einem offenen Fenster */
const HATCH = 0.62;
/** Kellerhals: Betonkasten mit schraegem Blechdeckel. Man geht hinauf und steht auf Armlaenge am Fensterbrett. +z = von der Wand weg. */
function hatch(b: WorldBuilder, f: Frame): void {
  const w = 1.7,
    d = 1.1,
    l = 1.25,
    c: RGB = [0.62, 0.62, 0.6],
    tin: RGB = [0.62, 0.56, 0.5];
  b.box(f, 'concrete', 0, HATCH / 2 - 0.12, d / 2, w, HATCH + 0.2, d, { tint: c, skip: 'bk' });
  b.quad(f, 'rust', [-w / 2, 0.02, d + l], [w / 2, 0.02, d + l], [w / 2, HATCH, d], [-w / 2, HATCH, d], { tint: tin });
  for (const s of [-1, 1]) {
    const x = (s * w) / 2,
      a: [number, number, number][] = [
        [x, -0.2, d + l],
        [x, 0.02, d + l],
        [x, HATCH, d],
        [x, -0.2, d],
      ];
    if (s > 0) b.quad(f, 'concrete', a[0], a[3], a[2], a[1], { tint: c });
    else b.quad(f, 'concrete', a[3], a[0], a[1], a[2], { tint: c });
    b.box(f, 'metal', x - s * 0.05, HATCH + 0.01, d / 2, 0.08, 0.03, d, { tint: [0.4, 0.4, 0.4] });
  }
  b.box(f, 'rust', 0, HATCH + 0.012, d / 2, w - 0.2, 0.02, d - 0.06, { tint: tin });
  for (const x of [-0.4, 0.4]) b.box(f, 'metal', x, HATCH + 0.035, d - 0.2, 0.16, 0.03, 0.05, { tint: [0.25, 0.25, 0.26] });
  b.walk(f, 0, d / 2, w, d + 0.04, HATCH, HATCH, 'metal');
  b.walk(f, 0, d + l / 2, w, l + 0.02, HATCH, 0.02, 'metal');
  b.solid(f, 0, d / 2 - 0.05, w, d - 0.1, -1, HATCH - 0.03, { see: true });
}
/** Laubengang hinter dem ersten Stock: verbindet beide Wohnungen; eine Stahltreppe fuehrt in den Hof. */
function gallery(b: WorldBuilder, L: Lot): void {
  const Y = STOREY[1],
    W = L.bayW + 1.05,
    D = 1.45,
    // Rueckseite: +z zeigt in den Hof, die rechte Wohnung liegt damit bei -x
    f = L.f.sub(L.bx, 0, -L.d / 2, Math.PI),
    s = L.cfg.steps ? (L.cfg.steps === 'r' ? -1 : 1) : 0,
    c: RGB = [0.66, 0.66, 0.64],
    M: RGB = [0.3, 0.34, 0.34];
  b.within(0, () => {
    b.box(f, 'concrete', 0, Y - 0.08, D / 2, W * 2, 0.16, D, { tint: c, skip: 'k' });
    b.walk(f, 0, D / 2, W * 2, D, Y, Y, 'concrete');
    for (const x of [-W + 0.1, W - 0.1]) {
      b.cyl(f, 'metal', x, 0, D - 0.12, 0.06, 0.06, Y - 0.16, 7, M);
      b.solid(f, x, D - 0.12, 0.14, 0.14, -0.5, Y - 0.2, { see: true });
    }
    railing(
      b,
      f,
      [
        ...(s === -1 ? [] : ([[-W + 0.03, Y, 0.06]] as [number, number, number][])),
        [-W + 0.03, Y, D - 0.05],
        [W - 0.03, Y, D - 0.05],
        ...(s === 1 ? [] : ([[W - 0.03, Y, 0.06]] as [number, number, number][])),
      ],
      1.0,
      0.16,
      false,
    );
    b.solid(f, 0, D - 0.03, W * 2, 0.08, Y - 0.1, Y + 1.05, { see: true });
    for (const q of [-1, 1]) if (q !== s) b.solid(f, q * (W - 0.03), D / 2, 0.08, D, Y - 0.1, Y + 1.05, { see: true });
    b.lamp(f, 0, Y + 2.1, 0.35, [1, 0.72, 0.42], 5, 8);
    b.box(f, 'enamel', 0, Y + 2.2, 0.12, 0.16, 0.12, 0.2, { tint: [0.3, 0.3, 0.3] });
    b.box(f, 'glow', 0, Y + 2.13, 0.16, 0.1, 0.04, 0.1, { tint: [1, 0.72, 0.42] });
    // Leine mit steif gefrorener Waesche und ein Schlitten
    b.box(f, 'woodG', 0.9, Y + 0.35, 0.12, 0.34, 0.7, 0.08, { tint: [0.8, 0.5, 0.35], rx: 0.14 });
    if (!s) return;
    const len = 6.5,
      g = f.sub(s * W, 0, D / 2, (s * Math.PI) / 2),
      w = 1.24;
    stairsVis(b, g, -w / 2, w / 2, 0, len, Y, 0.02, 'metal');
    b.walk(g, 0, len / 2, w, len + 0.04, Y, 0.02, 'metal');
    for (const q of [-1, 1]) {
      railing(
        b,
        g,
        [
          [(q * w) / 2, Y, 0.02],
          [(q * w) / 2, 0.02, len],
        ],
        0.95,
        0.42,
        false,
      );
      for (let k = 0; k < 5; k++) {
        const z0 = (len * k) / 5,
          y0 = Y - (Y * (k + 1)) / 5,
          y1 = Y - (Y * k) / 5;
        b.solid(g, (q * w) / 2 + q * 0.04, z0 + len / 10, 0.08, len / 5, y0 - 0.25, y1 + 0.95, { see: true });
        // Wo die Treppe niedriger ist als ein Mensch, kommt niemand darunter
        if (q > 0 && y1 < 2.6) b.solid(g, 0, z0 + len / 10, w, len / 5, -0.5, Math.max(-0.2, y0 - 0.12), { see: true });
      }
    }
  });
}
/** Welche Tueroeffnung des Flurs ist die Wohnungstuer? */
function doorAt(F: Fitting, doors: { x: number; z: number; style: string }[]): number {
  const d = doors.find((q) => q.style === 'flat')!;
  let b = 0,
    m = 1e9;
  F.doors.forEach((q, i) => {
    const l = Math.hypot(q.x - d.x, q.z - d.z);
    if (l < m) {
      m = l;
      b = i;
    }
  });
  return b;
}
/** Tuerrahmen auf beiden Seiten der Wand */
function casing(b: WorldBuilder, g: Frame, x: number, z: number, ry: number, w: number, h: number, c: RGB, at = 0, deep = 0.12): void {
  const q = g.sub(x, 0, z, ry);
  for (const s of [-1, 1]) b.box(q, 'woodG', s * (w / 2 - 0.015), h / 2, at, 0.05, h, deep, { tint: c, skip: 'tb' });
  b.box(q, 'woodG', 0, h + 0.005, at, w, 0.05, deep, { tint: c });
}
function furnish(
  b: WorldBuilder,
  g: Frame,
  home: Home,
  plan: FlatPlan,
  fit: Fitting[],
  look: Look,
  story: Story,
  r: Rng,
  zone: number,
): void {
  const built = new Map<ItemId, Frame>();
  b.within(zone, () => {
    // Das Geheimfach zuerst, damit kein Schrank davor steht
    const C = home.cache;
    if (C)
      for (const k of ['living', 'bed', 'study', 'kid', 'hall'] as RoomKind[]) {
        const F = fit[plan.rooms.findIndex((q) => q.k === k)];
        if (!F) continue;
        const it = item(C.kind),
          p = F.place(
            C.kind === 'casket' ? HOME.coffee : { w: it.w + 0.1, d: Math.max(it.d, 0.12), h: C.kind === 'wallSafe' ? 2.2 : it.h },
            r,
            true,
          );
        if (!p) continue;
        C.search = b.searches.length;
        if (C.kind === 'casket') {
          make('coffee', HOME.coffee, p.f, k, F);
          make('casket', it, p.f.sub(0.1, TOP.coffee!, 0.06), k, F);
        } else make(C.kind, it, p.f, k, F);
        F.lastTop = null;
        break;
      }
    // Dann ein Versteck: ohne Schrank waere die Wohnung in der Verfolgung eine Falle
    for (const k of ['bed', 'study', 'kid', 'living', 'hall'] as RoomKind[]) {
      const F = fit[plan.rooms.findIndex((q) => q.k === k)];
      if (F && put('hide', F, k)) break;
    }
    plan.rooms.forEach((room, i) => {
      const F = fit[i],
        base = (look.worn ? EMPTY_BASE[room.k] : undefined) ?? BASE[room.k],
        extra = (story.items[room.k] ?? []) as Want[],
        skip = new Set(story.without ?? []),
        // Das Besondere der Wohnung bekommt den Vorrang vor dem Ueblichen; einen Schlafplatz gibt es immer
        list = [...extra, ...base.filter((q) => !extra.includes(q) && !skip.has(q as ItemId))],
        area = (F.r.x1 - F.r.x0) * (F.r.z1 - F.r.z0);
      // Ein zweiter Raum derselben Art (Winkel im Flur) bekommt keine zweite Garnitur
      if (plan.rooms.findIndex((q) => q.k === room.k) !== i && room.k !== 'bed' && room.k !== 'store') {
        lampIn(b, g, F, room.k, look);
        return;
      }
      let n = 0;
      for (const w of list) {
        if (n > 5 + area * 0.7) break;
        if (put(w, F, room.k)) n++;
      }
      lampIn(b, g, F, room.k, look);
    });
    // Enge Wohnungen: was noch passt, damit sich das Suchen lohnt
    const small: ItemId[] = ['night', 'suitcase', 'toolbox', 'chest', 'desk', 'dresser'];
    for (let n = 0; n < plan.rooms.length * small.length && home.searches.length < 7; n++) {
      const i = n % plan.rooms.length,
        k = plan.rooms[i].k;
      if (k !== 'bath' && k !== 'niche') put(small[Math.floor(n / plan.rooms.length)], fit[i], k);
    }
  });
  function put(w: Want, F: Fitting, k: RoomKind): boolean {
    if (w === 'hide') {
      // Zwei Verstecke genuegen
      if (home.lockers.length > 1) return false;
      const p = F.place({ w: 0.98, d: 0.68, h: 2.06 }, r, true);
      // Vor dem Schrank muss man auch mit Verfolger im Nacken stehen koennen
      if (!p) return false;
      home.lockers.push(b.lockers.length);
      b.locker(p.f, 0, 0, 0.34, 0, 'wardrobe');
      return true;
    }
    if (w.startsWith('on:')) {
      const id = w.slice(3) as ItemId,
        T0 = F.lastTop;
      if (!T0) return false;
      const it = item(id),
        x = (r() < 0.5 ? -1 : 1) * Math.max(0, T0.w / 2 - it.w / 2 - 0.08);
      const q = T0.f.sub(x, T0.y, 0.03);
      make(id, it, q, k, F);
      F.lastTop = null;
      return true;
    }
    if (w.startsWith('chair:')) {
      const q = built.get(w.slice(6) as ItemId);
      if (!q) return false;
      const t = item(w.slice(6) as ItemId);
      let any = false;
      for (const s of w === 'chair:desk' ? [0] : [-1, 1]) {
        // An den freien Seiten des Tisches, mit dem Gesicht zur Platte
        const c = s ? q.sub(s * (t.w / 2 + 0.42), 0, t.d / 2, (-s * Math.PI) / 2) : q.sub(-0.1, 0, t.d + 0.42, Math.PI),
          m = F.local(c.px(0, 0.24), c.pz(0, 0.24)),
          R0 = { x0: m.x - 0.22, x1: m.x + 0.22, z0: m.z - 0.22, z1: m.z + 0.22 };
        if (R0.x0 < F.r.x0 + 0.05 || R0.x1 > F.r.x1 - 0.05 || R0.z0 < F.r.z0 + 0.05 || R0.z1 > F.r.z1 - 0.05) continue;
        if (F.solid.some((e) => hit(R0, e, 0.02)) || F.doors.some((e) => hit(R0, e.r)) || !F.linked([R0], F.fronts)) continue;
        F.solid.push(R0);
        HOME.chair.make(b, c, r, look);
        b.solid(c, 0, 0.25, 0.4, 0.42, 0, 0.9, { see: true });
        home.seats.push({ x: c.px(0, 0.3), y: c.y, z: c.pz(0, 0.3), yaw: c.yaw, sit: true, room: k });
        any = true;
      }
      return any;
    }
    const id = w as ItemId,
      it = item(id);
    if (it.free) {
      const q = F.centre(it, r);
      if (q) {
        make(id, it, q, k, F);
        return true;
      }
      if (it.flat) return false;
    }
    const nearWindow = id === 'sillPlants';
    const p = F.place(it, r, !!it.search, nearWindow ? (W) => W.window : undefined);
    if (!p) return false;
    make(id, it, p.f, k, F);
    return true;
  }
  function make(id: ItemId, it: Item, f: Frame, k: RoomKind, F: Fitting): void {
    const at = it.hang !== undefined ? f.sub(0, it.hang, 0) : f,
      parts = it.make(b, at, r, look);
    built.set(id, f);
    const t = TOP[id];
    if (t !== undefined) F.lastTop = { f, y: t, w: it.w };
    if (it.hang === undefined && !it.flat && at.y - home.y < 0.3)
      b.solid(f, 0, it.d / 2, it.w - 0.04, it.d - 0.02, 0, it.h, { see: it.h < 1.35 });
    if (it.search && parts) {
      home.searches.push(b.searches.length);
      b.searches.push({
        id: b.searches.length,
        home: home.id,
        kind: it.search[0],
        x: at.x,
        y: at.y,
        z: at.z,
        yaw: at.yaw,
        zone,
        eye: it.search[1],
        front: it.d,
        parts,
      });
    }
    const T0: Partial<Record<ItemId, Home['things'][number]['k']>> = {
        tv: 'tv',
        radiola: 'radio',
        radioTable: 'radio',
        phone: 'phone',
        sink: 'tap',
        basin: 'tap',
        mirror: 'mirror',
        vanity: 'mirror',
        photos: 'photo',
        portrait: 'photo',
        rocker: 'rocker',
        cradle: 'cradle',
        kitchen: 'cupboard',
        clock: 'clock',
      },
      e = T0[id];
    if (e)
      home.things.push({
        k: e,
        x: at.px(0, it.d * 0.6),
        y: at.y + (it.hang === undefined ? it.h * 0.7 : 0),
        z: at.pz(0, it.d * 0.6),
        yaw: at.yaw,
      });
    if (id === 'armchair' || id === 'sofa' || id === 'rocker')
      home.seats.push({ x: at.px(0, 0.42), y: at.y, z: at.pz(0, 0.42), yaw: at.yaw, sit: true, room: k });
    if (id === 'stove' || id === 'desk')
      home.seats.push({ x: at.px(0, it.d + 0.5), y: at.y, z: at.pz(0, it.d + 0.5), yaw: at.yaw + Math.PI, sit: false, room: k });
  }
}
function lampIn(b: WorldBuilder, g: Frame, F: Fitting, k: RoomKind, look: Look): void {
  const x = (F.r.x0 + F.r.x1) / 2,
    z = (F.r.z0 + F.r.z1) / 2;
  ceiling(
    b,
    g,
    x,
    2.5,
    z,
    look.worn || k === 'bath' || k === 'store' ? 'bulb' : k === 'living' || k === 'bed' ? 'shade' : 'ball',
    look.lit,
    k === 'living' ? 7 : 4.5,
  );
}
