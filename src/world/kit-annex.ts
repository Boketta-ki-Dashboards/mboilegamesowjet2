import type { RGB } from './materials';
import { Frame, type WorldBuilder } from './builder';
import type { Mat } from './materials';
import { hall, type HallInfo } from './kit-building';
import { DADO, notice, type Gap } from './kit-interior';
import { baseLight } from './kit-light';
import { AMBER } from './kit-props';

/**
 * Nebenorte der Hauptstaedte: kleine begehbare Haeuser mit zwei Ausgaengen und einem Fenster zum Hinaussteigen, dazu
 * Hofmauern mit Durchgang und huefthohen Uebersteigstellen. Alles in Rahmenkoordinaten, damit schraege Hoefe moeglich sind.
 */
export interface WallGap {
  /** Abstand vom Anfang */ at: number;
  w: number;
  /** huefthoch, zum Uebersteigen */ low?: boolean;
}
export function yardWall(
  b: WorldBuilder,
  f: Frame,
  a: [number, number],
  c: [number, number],
  gaps: WallGap[] = [],
  o: { mat?: Mat; tint?: RGB; h?: number; cap?: RGB; kind?: 'wall' | 'steel' } = {},
): void {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]),
    ux = (c[0] - a[0]) / L,
    uz = (c[1] - a[1]) / L,
    ry = Math.atan2(-uz, ux),
    H = o.h ?? 2.3,
    mat = o.mat ?? 'brickR',
    tint = o.tint ?? [0.62, 0.56, 0.5],
    cap = o.cap ?? [0.6, 0.6, 0.58],
    at = (m: number): Frame => {
      const lx = a[0] + ux * m,
        lz = a[1] + uz * m;
      return new Frame(f.px(lx, lz), b.baseH(f.px(lx, lz), f.pz(lx, lz)), f.pz(lx, lz), f.yaw + ry);
    },
    part = (p: number, q: number, h: number): void => {
      // Kurze Stuecke folgen dem Gelaende
      const n = Math.max(1, Math.round((q - p) / 6));
      for (let i = 0; i < n; i++) {
        const s = p + ((q - p) * i) / n,
          e = p + ((q - p) * (i + 1)) / n,
          g = at((s + e) / 2);
        if (e - s < 0.05) continue;
        b.box(g, mat, 0, h / 2 - 0.4, 0, e - s, h + 0.8, 0.34, { tint });
        b.box(g, 'concrete', 0, h + 0.03, 0, e - s + 0.02, 0.08, 0.46, { tint: cap });
        b.solid(g, 0, 0, e - s, 0.4, -1.5, h, h < 1.4 ? { see: true } : {});
      }
      const A = at(p),
        B = at(q);
      b.mapPolys.push({
        kind: 'fence',
        pts: [
          [A.x, A.z],
          [B.x, B.z],
        ],
        w: h < 1.4 ? 0.6 : 1,
      });
    };
  let s = 0;
  for (const g of [...gaps].sort((p, q) => p.at - q.at)) {
    part(s, g.at, H);
    if (g.low) {
      part(g.at, g.at + g.w, 0.96);
      b.vault('wall', at(g.at + g.w / 2), 0, 0, 0, Math.min(1.8, g.w), 0.96);
    } else
      for (const q of [g.at, g.at + g.w]) {
        const p = at(q);
        b.box(p, mat, 0, H / 2, 0, 0.44, H + 0.3, 0.52, { tint });
        b.solid(p, 0, 0, 0.44, 0.52, -1, H + 0.1);
      }
    s = g.at + g.w;
  }
  part(s, L, H);
}
type Side = 'front' | 'back' | 'left' | 'right';
export interface AnnexOpt {
  w: number;
  d: number;
  h?: number;
  mat?: Mat;
  tint?: RGB;
  roof?: 'flat' | 'gable';
  name: string;
  /** Schild ueber der Tuer und Name auf der Karte */ sign: string;
  label?: string;
  /** Zwei Ausgaenge: Seite und Lage auf der Seite (Rahmen x fuer vorn/hinten, z fuer die Giebel) */ doors: [
    Side,
    number,
    ('wood' | 'steel' | 'glass')?,
  ][];
  /** Fenster zum Hinaussteigen */ window?: [Side, number];
  floor?: 'concF' | 'woodF' | 'tile' | 'lino';
  dado?: RGB | null;
  wall?: Mat;
  light?: RGB;
  /** Aushang mit der kleinen Geschichte des Ortes: Titel, x, z, Drehung */ note?: [string, number, number, number];
  locker?: [number, number, number];
}
/** Begehbares Nebengebaeude: Oeffnungen, Fensterueberstieg, Licht, Schild, Kartenname. `inside` richtet den Raum ein. */
/** Fluchtfenster in einem Haus, das sonst nur eine Tuer haette (0.16). Die Oeffnung selbst steht in `gaps`; `ax` ist die Wand: quer oder laengs. */
export function escape(b: WorldBuilder, f: Frame, x: number, z: number, ax: 'x' | 'z'): void {
  b.vault('window', new Frame(f.x, f.y + 0.12, f.z, f.yaw), x, z, ax === 'x' ? Math.PI / 2 : 0, 1.2, 0.95, 0.9);
}
export function annex(b: WorldBuilder, x: number, z: number, yaw: number, o: AnnexOpt, inside: (f: Frame, y: number) => void): HallInfo {
  const { w, d } = o,
    T = 0.3,
    X = w / 2,
    Z = d / 2,
    face: Record<Side, { x: number; y: number; w: number; h: number; k: 'hole' | 'win3'; lit?: boolean }[]> = {
      front: [],
      back: [],
      left: [],
      right: [],
    },
    // Lage auf der Fassade: hinten und rechts laeuft die Fassadenachse gegen den Raum
    sgn: Record<Side, number> = { front: 1, back: -1, left: 1, right: -1 },
    gap = (s: Side, m: number, half: number, more: Partial<Gap>): Gap => {
      const q = { h: 2.3, ...more } as Gap;
      if (s === 'front') return { ...q, x0: m - half, x1: m + half, z0: Z - T, z1: Z };
      if (s === 'back') return { ...q, x0: m - half, x1: m + half, z0: -Z, z1: -Z + T };
      if (s === 'left') return { ...q, x0: -X, x1: -X + T, z0: m - half, z1: m + half };
      return { ...q, x0: X - T, x1: X, z0: m - half, z1: m + half };
    },
    gaps: Gap[] = [];
  for (const [s, m, door] of o.doors) {
    face[s].push({ x: m * sgn[s], y: 0.08, w: 1.6, h: 2.4, k: 'hole' });
    gaps.push(gap(s, m, 0.75, door ? { door } : {}));
  }
  if (o.window) {
    const [s, m] = o.window;
    face[s].push({ x: m * sgn[s], y: 0.95, w: 1.3, h: 1.35, k: 'hole' });
    gaps.push(gap(s, m, 0.65, { sill: 0.95, h: 1.35 }));
  }
  // Beleuchtete Fenster dort, wo noch Platz ist
  for (const s of ['front', 'back'] as const)
    for (const q of [-X + 1.9, X - 1.9])
      if (face[s].every((e) => Math.abs(e.x - q) > 1.9)) face[s].push({ x: q, y: 1.05, w: 1.7, h: 1.4, k: 'win3', lit: q > 0 });
  const H = hall(b, x, z, yaw, {
      w,
      d,
      h: o.h ?? 4,
      mat: (o.mat ?? 'brickR') as never,
      tint: o.tint,
      roof: o.roof === 'gable' ? 'gable' : undefined,
      name: o.name,
      lit: 0.5,
      ...face,
      rooms: [
        {
          x0: -X + T,
          x1: X - T,
          z0: -Z + T,
          z1: Z - T,
          h: 3,
          floor: o.floor ?? 'concF',
          dado: o.dado === undefined ? DADO.green : o.dado,
          ...(o.wall ? { wall: o.wall } : {}),
        },
      ] as never,
      gaps,
    }),
    f = H.f,
    side: Record<Side, Frame> = { front: H.F, back: H.B, left: H.L, right: H.R };
  for (const [i, [s, m]] of o.doors.entries()) {
    b.lamp(side[s], m * sgn[s], 2.7, 0.9, i ? [1, 0.7, 0.42] : AMBER, i ? 6 : 9, 9);
    b.box(side[s], 'enamel', m * sgn[s], 2.86, 0.14, 0.22, 0.2, 0.24, { tint: [0.5, 0.5, 0.46] });
  }
  const [s0, m0] = o.doors[0];
  b.sign(side[s0], o.sign, 'shop', m0 * sgn[s0], 3.24, 0.06, Math.min(w - 1.4, 0.5 + o.sign.length * 0.2), 0.34);
  b.label(o.label ?? o.sign, x, z, 8);
  b.within(H.zone, () => {
    if (o.window) {
      const [s, m] = o.window,
        g = new Frame(f.x, f.y + 0.12, f.z, f.yaw);
      if (s === 'left' || s === 'right') b.vault('window', g, (s === 'left' ? -1 : 1) * (X - T / 2), m, Math.PI / 2, 1.2, 0.95, 0.9);
      else b.vault('window', g, m, (s === 'front' ? 1 : -1) * (Z - T / 2), 0, 1.2, 0.95, 0.9);
    }
    baseLight(b, f, 0, 2.75, 0, o.light ?? [1, 0.82, 0.56], 8, 9);
    if (o.note) notice(b, f, o.note[1], 1.65, o.note[2], o.note[3], 1.1, 0.8, o.note[0]);
    if (o.locker) b.locker(f, o.locker[0], 0.12, o.locker[1], o.locker[2]);
    inside(f, 0.12);
  });
  return H;
}
