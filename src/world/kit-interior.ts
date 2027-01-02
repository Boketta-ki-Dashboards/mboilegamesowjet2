import { Frame, type WorldBuilder, type P3 } from './builder';
import { type Mat, type RGB, def } from './materials';

export interface Room {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  h: number;
  wall?: Mat;
  floor?: Mat;
  tint?: RGB;
  dado?: RGB;
  noFloor?: boolean;
  noCeil?: boolean;
}
export interface Gap {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  h?: number;
  /** Bruestung: offenes Fenster statt Durchgang; siehe WorldBuilder.vault */ sill?: number;
  door?: 'wood' | 'steel' | 'glass';
  double?: boolean;
}
export interface PlanOpt {
  y?: number;
  lamps?: boolean;
  dado?: RGB;
  light?: RGB;
  int?: number;
  /** Hoehenbereich der Mauern (mehrere Geschosse uebereinander) */ solid?: [number, number];
  /** Flaeche, die einem anderen Raum gehoert (Treppenhaus): weder Mauer noch Zimmer */ hollow?: {
    x0: number;
    x1: number;
    z0: number;
    z1: number;
  };
  /** Oeffnungen am Rand legt der Aufrufer selbst an */ own?: boolean;
  /** Mauer der Durchbrueche */ gapLike?: Room;
}
export const DADO = {
  green: [0.33, 0.52, 0.42] as RGB,
  blue: [0.34, 0.47, 0.62] as RGB,
  ochre: [0.72, 0.56, 0.34] as RGB,
  red: [0.5, 0.24, 0.2] as RGB,
  none: [1, 1, 1] as RGB,
};

/** Grundriss aus freien Rechtecken: leitet Waende, Boeden, Decken und Kollision aus derselben Quelle ab. */
export function floorPlan(
  b: WorldBuilder,
  f: Frame,
  fp: { w: number; d: number; solidH: number },
  rooms: Room[],
  gaps: Gap[],
  zone: number,
  o: PlanOpt = {},
): void {
  const y = o.y ?? 0.12,
    V = o.hollow,
    all = [
      ...rooms.map((r) => ({ ...r, g: false })),
      ...gaps.map((g) => ({
        ...g,
        h: (g.h ?? 2.15) + (g.sill ?? 0),
        g: true,
        wall: undefined,
        floor: undefined,
        tint: undefined,
        dado: undefined,
        noFloor: false,
        noCeil: false,
      })),
    ];
  const cut = (v: number[]): number[] => [...new Set(v.map((q) => Math.round(q * 1000) / 1000))].sort((a, c) => a - c),
    W = fp.w / 2,
    D = fp.d / 2;
  const xs = cut([-W, W, ...(V ? [V.x0, V.x1] : []), ...all.flatMap((r) => [r.x0, r.x1])]).filter((v) => v >= -W - 0.001 && v <= W + 0.001),
    zs = cut([-D, D, ...(V ? [V.z0, V.z1] : []), ...all.flatMap((r) => [r.z0, r.z1])]).filter((v) => v >= -D - 0.001 && v <= D + 0.001);
  const at = (x: number, z: number) => {
    let q: (typeof all)[number] | null = null;
    for (const r of all) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 && (!q || (q.g && !r.g))) q = r;
    return q;
  };
  const nx = xs.length - 1,
    nz = zs.length - 1,
    cell = (i: number, j: number) => (i < 0 || j < 0 || i >= nx || j >= nz ? null : at((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2));
  /** Zelle im fremden Raum */
  const away = (i: number, j: number): boolean =>
    !!V &&
    i >= 0 &&
    j >= 0 &&
    i < nx &&
    j < nz &&
    (xs[i] + xs[i + 1]) / 2 > V.x0 &&
    (xs[i] + xs[i + 1]) / 2 < V.x1 &&
    (zs[j] + zs[j + 1]) / 2 > V.z0 &&
    (zs[j] + zs[j + 1]) / 2 < V.z1;
  // Kollision: feste Zellen spaltenweise zusammenfassen
  const done = new Set<number>();
  if (V) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (away(i, j)) done.add(j * nx + i);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      if (cell(i, j) || done.has(j * nx + i)) continue;
      let e = i;
      while (e + 1 < nx && !cell(e + 1, j) && !done.has(j * nx + e + 1)) e++;
      let k = j;
      for (;;) {
        let ok = k + 1 < nz;
        for (let q = i; ok && q <= e; q++) if (cell(q, k + 1) || done.has((k + 1) * nx + q)) ok = false;
        if (!ok) break;
        k++;
      }
      for (let a = j; a <= k; a++) for (let q = i; q <= e; q++) done.add(a * nx + q);
      b.solid(
        f,
        (xs[i] + xs[e + 1]) / 2,
        (zs[j] + zs[k + 1]) / 2,
        xs[e + 1] - xs[i],
        zs[k + 1] - zs[j],
        o.solid?.[0] ?? -1,
        o.solid?.[1] ?? fp.solidH,
      );
    }
  b.within(zone, () => {
    const wall = (r: (typeof all)[number], x0: number, z0: number, x1: number, z1: number, y0: number, y1: number): void => {
      const own = r.g ? (o.gapLike ?? rooms[0]) : r,
        m = own.wall ?? 'wallP',
        t = own.tint ?? [0.86, 0.85, 0.8],
        dd = own.dado ?? o.dado ?? DADO.green,
        split = y + 1.45,
        L = Math.hypot(x1 - x0, z1 - z0),
        T = def(m).tile,
        u0 = (Math.abs(x1 - x0) > Math.abs(z1 - z0) ? x0 : z0) / T;
      const q = (a: number, c: number, tint: RGB): void => {
        if (c - a < 0.01) return;
        b.quad(f, m, [x0, a, z0], [x1, a, z1], [x1, c, z1], [x0, c, z0], {
          uv: [u0, a / T, u0 + L / T, a / T, u0 + L / T, c / T, u0, c / T],
          tints: [
            a < y + 0.05 ? [tint[0] * 0.55, tint[1] * 0.55, tint[2] * 0.55] : tint,
            a < y + 0.05 ? [tint[0] * 0.55, tint[1] * 0.55, tint[2] * 0.55] : tint,
            tint,
            tint,
          ],
        });
      };
      if (dd !== DADO.none && y0 < split && y1 > split) {
        q(y0, y0 + 0.35, dd);
        q(y0 + 0.35, split, dd);
        q(split, split + 0.04, [0.12, 0.12, 0.12]);
        q(split + 0.04, y1, t);
      } else {
        q(y0, y1, y0 > split ? t : dd === DADO.none ? t : dd);
      }
    };
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const r = cell(i, j);
        if (!r) continue;
        const x0 = xs[i],
          x1 = xs[i + 1],
          z0 = zs[j],
          z1 = zs[j + 1],
          top = y + r.h,
          own = r.g ? (o.gapLike ?? rooms[0]) : r;
        const side = (n: ReturnType<typeof cell>, ax: number, az: number, bx: number, bz: number, edge: boolean): void => {
          if (edge) return;
          if (!n) wall(r, ax, az, bx, bz, y, top);
          else if (n.h < r.h - 0.01) wall(r, ax, az, bx, bz, y + n.h, top);
        };
        side(cell(i - 1, j), x0, z1, x0, z0, r.g && (i === 0 || away(i - 1, j)));
        side(cell(i + 1, j), x1, z0, x1, z1, r.g && (i === nx - 1 || away(i + 1, j)));
        side(cell(i, j - 1), x0, z0, x1, z0, r.g && (j === 0 || away(i, j - 1)));
        side(cell(i, j + 1), x1, z1, x0, z1, r.g && (j === nz - 1 || away(i, j + 1)));
        if (!r.noFloor) {
          const m = own.floor ?? 'lino';
          b.quad(f, m, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], { tint: [0.9, 0.9, 0.9] });
        }
        if (!r.noCeil) b.quad(f, 'plaster2', [x0, top, z0], [x1, top, z0], [x1, top, z1], [x0, top, z1], { tint: [0.62, 0.62, 0.6] });
      }
    for (const r of all) {
      if (r.noFloor) continue;
      const own = r.g ? (o.gapLike ?? rooms[0]) : r;
      b.walk(
        f,
        (r.x0 + r.x1) / 2,
        (r.z0 + r.z1) / 2,
        r.x1 - r.x0 + 0.02,
        r.z1 - r.z0 + 0.02,
        y,
        y,
        def(own.floor ?? 'lino').surf ?? 'concrete',
      );
      if (y > 0.4 && !o.solid) b.solid(f, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, r.x1 - r.x0, r.z1 - r.z0, -1.5, y - 0.04, { see: true });
    }
    if (o.lamps !== false)
      for (const r of rooms) {
        const w = r.x1 - r.x0,
          d = r.z1 - r.z0,
          n = Math.max(1, Math.round(Math.max(w, d) / 6.5));
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n,
            lx = w > d ? r.x0 + w * t : (r.x0 + r.x1) / 2,
            lz = w > d ? (r.z0 + r.z1) / 2 : r.z0 + d * t;
          ceilingLamp(b, f, lx, y + r.h, lz, o.light ?? [1, 0.78, 0.5], (o.int ?? 1) * 7);
        }
      }
  });
  /** Fuehrt der Durchbruch durch die Aussenwand, ist er eine Oeffnung nach draussen. */
  const out = (g: Gap, door: number): void => {
    if (o.own) return;
    const e = 0.02,
      h = (g.h ?? 2.15) + (g.sill ?? 0),
      cx = (g.x0 + g.x1) / 2,
      cz = (g.z0 + g.z1) / 2;
    for (const [on, x, z, ry, w] of [
      [g.x0 <= -W + e, -W, cz, -Math.PI / 2, g.z1 - g.z0],
      [g.x1 >= W - e, W, cz, Math.PI / 2, g.z1 - g.z0],
      [g.z0 <= -D + e, cx, -D, Math.PI, g.x1 - g.x0],
      [g.z1 >= D - e, cx, D, 0, g.x1 - g.x0],
    ] as const)
      if (on && zone) b.portal(zone, f, x, y + h / 2, z, ry, w, h, door);
  };
  for (const g of gaps)
    if (g.sill) {
      // Offenes Fenster: gemauerte Bruestung, abgewetztes Holzbrett, Fluegel nach innen aufgeschlagen
      const s = g.sill,
        ax = g.x1 - g.x0 >= g.z1 - g.z0,
        cx = (g.x0 + g.x1) / 2,
        cz = (g.z0 + g.z1) / 2,
        gw = ax ? g.x1 - g.x0 : g.z1 - g.z0,
        gd = ax ? g.z1 - g.z0 : g.x1 - g.x0,
        q = f.sub(cx, y, cz, ax ? (cz > 0 ? 0 : Math.PI) : cx > 0 ? Math.PI / 2 : -Math.PI / 2),
        t = o.dado && o.dado !== DADO.none ? o.dado : DADO.green,
        c: RGB = [0.62, 0.5, 0.36];
      b.within(zone, () => {
        b.box(q, 'wallP', 0, s / 2, -0.02, gw + 0.01, s, gd, { tint: t });
        b.box(q, 'woodG', 0, s + 0.02, -0.02, gw + 0.06, 0.05, gd + 0.16, { tint: c });
        const top = g.h ?? 2.15;
        for (const k of [-1, 1]) {
          b.box(q, 'woodG', k * (gw / 2 - 0.03), s + top / 2, 0, 0.06, top, 0.1, { tint: c });
          const v = q.sub(k * (gw / 2 - 0.05), s + 0.06, -gd / 2 - 0.02, k * 1.92);
          for (const [x, w, yy, h] of [
            [0.03, 0.05, top / 2 - 0.04, top - 0.12],
            [gw / 2 - 0.05, 0.05, top / 2 - 0.04, top - 0.12],
            [gw / 4, gw / 2 - 0.05, 0.03, 0.06],
            [gw / 4, gw / 2 - 0.05, top - 0.11, 0.06],
          ])
            b.box(v, 'woodG', -k * x, yy, 0, w, h, 0.035, { tint: c });
        }
        b.box(q, 'woodG', 0, s + top - 0.03, 0, gw, 0.06, 0.1, { tint: c });
      });
      b.solid(f, cx, cz, g.x1 - g.x0, g.z1 - g.z0, -1, y + s, { see: true });
      out(g, -1);
    } else if (g.door) {
      const alongX = g.x1 - g.x0 >= g.z1 - g.z0,
        cx = (g.x0 + g.x1) / 2,
        cz = (g.z0 + g.z1) / 2;
      out(g, b.door(f, cx, y, cz, alongX ? 0 : Math.PI / 2, alongX ? g.x1 - g.x0 : g.z1 - g.z0, g.h ?? 2.15, g.door, { double: g.double }));
    } else out(g, -1);
}
export function ceilingLamp(
  b: WorldBuilder,
  f: Frame,
  x: number,
  y: number,
  z: number,
  c: RGB = [1, 0.78, 0.5],
  int = 7,
  drop = 0.35,
): void {
  b.cyl(f, 'flat', x, y - drop, z, 0.012, 0.012, drop, 5, [0.1, 0.1, 0.1], false);
  b.lathe(
    f,
    'enamel',
    x,
    z,
    [
      [0.02, 0.06],
      [0.06, 0.05],
      [0.17, -0.03],
    ],
    12,
    [0.55, 0.55, 0.5],
    0,
    6.2832,
    y - drop,
  );
  b.lathe(
    f,
    'glow',
    x,
    z,
    [
      [0.001, -0.075],
      [0.045, -0.055],
      [0.055, -0.01],
      [0.03, 0.03],
    ],
    8,
    c,
    0,
    6.2832,
    y - drop,
  );
  b.lamp(f, x, y - drop - 0.12, z, c, int, 9);
}
export function stairsVis(
  b: WorldBuilder,
  f: Frame,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  h0: number,
  h1: number,
  mat: Mat = 'terr',
  under = true,
): void {
  // Stufen von z0 (h0) nach z1 (h1)
  const n = Math.max(2, Math.round(Math.abs(h1 - h0) / 0.165)),
    dz = (z1 - z0) / n,
    dh = (h1 - h0) / n,
    w = x1 - x0,
    cx = (x0 + x1) / 2;
  for (let i = 0; i < n; i++) {
    const top = h0 + dh * (i + 1),
      a = z0 + dz * i,
      c = a + dz,
      lo = Math.min(a, c),
      hi = Math.max(a, c);
    b.quad(f, mat, [x0, top, hi], [x1, top, hi], [x1, top, lo], [x0, top, lo], { tint: [0.82, 0.82, 0.8] });
    const e = dz > 0 ? a : a;
    if (dz > 0) b.quad(f, mat, [x1, top - dh, e], [x0, top - dh, e], [x0, top, e], [x1, top, e], { tint: [0.5, 0.5, 0.48] });
    else b.quad(f, mat, [x0, top - dh, e], [x1, top - dh, e], [x1, top, e], [x0, top, e], { tint: [0.5, 0.5, 0.48] });
    // Wangen: geschlossene Seitenflaeche von der Laufplatte bis zur Trittkante, nichts ragt durch die Wand
    const low = (z: number): number => (under ? h0 + ((z - z0) / (z1 - z0)) * (h1 - h0) - 0.17 : Math.min(h0, h1) - 0.2),
      side = { tint: [0.62, 0.62, 0.6] as RGB };
    b.quad(f, 'concrete', [x1, low(hi), hi], [x1, low(lo), lo], [x1, top, lo], [x1, top, hi], side);
    b.quad(f, 'concrete', [x0, low(lo), lo], [x0, low(hi), hi], [x0, top, hi], [x0, top, lo], side);
    // Abgetretene Kante faengt das Streiflicht
    if (under)
      b.box(f, 'enamel', cx, top - 0.011, a + Math.sign(dz) * 0.012, w - 0.02, 0.026, 0.032, { tint: [0.66, 0.6, 0.5], skip: 'lr' });
  }
  if (under) {
    const s: P3[] =
      dz > 0
        ? [
            [x0, h0 - 0.17, z0],
            [x1, h0 - 0.17, z0],
            [x1, h1 - 0.17, z1],
            [x0, h1 - 0.17, z1],
          ]
        : [
            [x0, h1 - 0.17, z1],
            [x1, h1 - 0.17, z1],
            [x1, h0 - 0.17, z0],
            [x0, h0 - 0.17, z0],
          ];
    // Geweisste Untersicht: im dunklen Treppenhaus als Lauf erkennbar, nicht als schwebende Platte
    b.quad(f, 'plaster2', s[0], s[1], s[2], s[3], { tint: [0.84, 0.84, 0.8] });
  }
}
export function railing(b: WorldBuilder, f: Frame, pts: P3[], h = 0.92, step = 0.16, wood = true): void {
  const top = pts.map((p) => [p[0], p[1] + h, p[2]] as P3);
  b.tube(f, wood ? 'woodD' : 'metal', top, wood ? 0.032 : 0.022, 6, wood ? [0.7, 0.42, 0.3] : [0.35, 0.37, 0.38]);
  // Blanke Stellen, wo seit Jahren Haende greifen
  if (wood)
    for (let i = 0; i < top.length - 1; i++) {
      const [a, c] = [top[i], top[i + 1]],
        at = (t: number): P3 => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
      for (const [p, q] of [
        [0.05, 0.2],
        [0.46, 0.55],
        [0.8, 0.93],
      ])
        b.tube(f, 'woodD', [at(p), at(q)], 0.0335, 6, [1.5, 1.2, 0.92]);
    }
  b.tube(
    f,
    'flat',
    pts.map((p) => [p[0], p[1] + 0.1, p[2]] as P3),
    0.014,
    4,
    [0.12, 0.13, 0.14],
  );
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i],
      c = pts[i + 1],
      L = Math.hypot(c[0] - a[0], c[2] - a[2]),
      n = Math.max(1, Math.round(L / step));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      b.box(f, 'flat', a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t + h / 2, a[2] + (c[2] - a[2]) * t, 0.016, h, 0.016, {
        tint: [0.12, 0.13, 0.14],
        skip: 'tb',
      });
    }
  }
}
export function mailboxes(b: WorldBuilder, f: Frame, x: number, y: number, z: number, ry: number): void {
  const g = f.sub(x, y, z, ry);
  b.box(g, 'enamel', 0, 0, 0.09, 1.25, 0.8, 0.18, { tint: [0.16, 0.27, 0.36] });
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 4; j++) {
      b.box(g, 'enamel', -0.5 + i * 0.25, -0.29 + j * 0.195, 0.186, 0.225, 0.17, 0.016, {
        tint: j === 1 && i === 3 ? [0.1, 0.12, 0.14] : [0.2, 0.34, 0.44],
      });
      b.box(g, 'flat', -0.5 + i * 0.25, -0.24 + j * 0.195, 0.197, 0.13, 0.014, 0.006, { tint: [0.02, 0.02, 0.02] });
    }
  b.sign(g, 'ПОЧТА', 'plate', 0, 0.5, 0.1, 0.5, 0.13);
}
export function radiator(b: WorldBuilder, f: Frame, x: number, y: number, z: number, ry: number, n = 9): void {
  const g = f.sub(x, y, z, ry);
  for (let i = 0; i < n; i++) b.box(g, 'enamel', (i - (n - 1) / 2) * 0.082, 0.4, 0.09, 0.062, 0.56, 0.13, { tint: [0.55, 0.55, 0.5] });
  b.tube(
    g,
    'enamel',
    [
      [-n * 0.041 - 0.25, 0.16, 0.09],
      [n * 0.041, 0.16, 0.09],
    ],
    0.022,
    6,
    [0.5, 0.5, 0.46],
  );
  b.tube(
    g,
    'enamel',
    [
      [-n * 0.041 - 0.25, 0.64, 0.09],
      [n * 0.041, 0.64, 0.09],
    ],
    0.022,
    6,
    [0.5, 0.5, 0.46],
  );
}
export function flatDoor(
  b: WorldBuilder,
  f: Frame,
  x: number,
  y: number,
  z: number,
  ry: number,
  num: string,
  tint: RGB = [0.32, 0.17, 0.1],
): void {
  const g = f.sub(x, y, z, ry);
  b.box(g, 'woodD', 0, 1.03, 0.02, 1.02, 2.1, 0.05, { tint: [0.5, 0.5, 0.48], skip: 'k' });
  b.box(g, 'leather', 0, 1.0, 0.05, 0.86, 1.96, 0.05, { tint, skip: 'k' });
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 6; j++)
      b.box(g, 'gold', -0.3 + i * 0.3 + (j % 2) * 0.0, 0.25 + j * 0.3, 0.078, 0.018, 0.018, 0.01, { tint: [0.6, 0.5, 0.3] });
  b.cyl(g, 'chrome', 0.34, 0.98, 0.085, 0.022, 0.022, 0.05, 8, [0.6, 0.6, 0.55]);
  b.sign(g, num, 'plate', 0, 1.62, 0.082, 0.13, 0.09);
}
export function notice(
  b: WorldBuilder,
  f: Frame,
  x: number,
  y: number,
  z: number,
  ry: number,
  w = 1.3,
  h = 0.95,
  title = 'ОБЪЯВЛЕНИЯ',
): void {
  const g = f.sub(x, y, z, ry);
  b.box(g, 'woodD', 0, 0, 0.02, w + 0.1, h + 0.1, 0.04, { tint: [0.55, 0.4, 0.3], skip: 'k' });
  b.sign(g, title, 'board', 0, 0, 0.044, w, h);
}
export function innerWindow(b: WorldBuilder, f: Frame, x: number, y: number, z: number, ry: number, w = 1.4, h = 1.5, sill = true): void {
  const g = f.sub(x, y, z, ry);
  b.box(g, 'winDark', 0, 0, 0.01, w, h, 0.02, { tint: [0.6, 0.7, 0.9], skip: 'kltrb' });
  for (const q of [-1, 0, 1]) b.box(g, 'enamel', (q * w) / 2, 0, 0.035, 0.07, h + 0.07, 0.05, { tint: [0.6, 0.6, 0.57], skip: 'k' });
  for (const q of [-1, 0.45, 1]) b.box(g, 'enamel', 0, (q * h) / 2, 0.035, w, 0.07, 0.05, { tint: [0.6, 0.6, 0.57], skip: 'k' });
  if (sill) b.box(g, 'enamel', 0, -h / 2 - 0.05, 0.1, w + 0.2, 0.05, 0.2, { tint: [0.62, 0.62, 0.6] });
}

/**
 * Podjezd: Windfang, Postkaesten, sechs Stufen zum Hochparterre, Zwischenpodest mit Fenster, erster Stock.
 * Rahmenursprung = Mitte der Tueroeffnung in der Fassadenebene, +z zeigt nach draussen.
 */
export const STAIR = { w: 3.5, d: 7.5, inset: 0.32 };
/** Podeste mit Wohnungen: Hochparterre und erster Stock */
export const STOREY = [1.2, 4.0] as const;
/** Wohnungstueren: rechts bei Tiefe s in der Seitenwand, links bei x in der Rueckwand; Breite und Hoehe im Licht */
export const FLAT = { s: 6.1, x: -0.75, w: 1.14, h: 2.08 };
/** Zerlegt eine Wandflaeche a..c mal ya..yb in Streifen rund um rechteckige Oeffnungen. */
function pierce(
  a: number,
  c: number,
  ya: number,
  yb: number,
  cuts: readonly { a: number; c: number; y0: number; y1: number }[],
): [number, number, number, number][] {
  const L = cuts.filter((q) => q.y0 < yb - 1e-6 && q.y1 > ya + 1e-6 && q.a < c && q.c > a);
  if (!L.length) return [[a, c, ya, yb]];
  // Alle Tueren einer Wand stehen uebereinander: gleiche Breite, verschiedene Hoehen
  const [l, r] = [L[0].a, L[0].c],
    out: [number, number, number, number][] = [
      [a, l, ya, yb],
      [r, c, ya, yb],
    ];
  let y = ya;
  for (const q of [...L].sort((p, k) => p.y0 - k.y0)) {
    if (q.y0 > y) out.push([l, r, y, q.y0]);
    y = Math.max(y, q.y1);
  }
  if (y < yb) out.push([l, r, y, yb]);
  return out;
}
export function stairwell(
  b: WorldBuilder,
  f: Frame,
  o: {
    num: number;
    dado?: RGB;
    name?: string;
    locker?: boolean;
    blocked?: boolean;
    flats?: number;
    /** Echte Wohnungstueren: rechts neben dem Podest, links in der Rueckwand */ homes?: { r: boolean; l: boolean };
  },
): number {
  const zone = b.room(o.name ?? 'Подъезд ' + o.num, f, 0, -4, 6.5, 7),
    W = STAIR.w / 2,
    y0 = 0.12,
    dado = o.dado ?? DADO.green,
    IN = -STAIR.inset,
    B = IN - STAIR.d,
    L1 = 1.2,
    H = 2.82,
    L2 = 4.0,
    top = 6.7,
    no = o.flats ?? o.num * 4 - 3;
  const z = (s: number): number => IN - s,
    tint: RGB = [0.84, 0.83, 0.77];
  const H2 = o.homes ?? { r: false, l: false },
    /** Oeffnungen der Wohnungstueren in der rechten Wand (z) und in der Rueckwand (x) */
    cutR = H2.r ? [L1, L2].map((y) => ({ a: z(FLAT.s) - FLAT.w / 2, c: z(FLAT.s) + FLAT.w / 2, y0: y, y1: y + FLAT.h })) : [],
    cutB = H2.l ? [L1, L2].map((y) => ({ a: FLAT.x - FLAT.w / 2, c: FLAT.x + FLAT.w / 2, y0: y, y1: y + FLAT.h })) : [];
  b.within(zone, () => {
    const wallX = (x: number, dir: number, za: number, zb: number, ya: number, yb: number, t: RGB): void => {
      for (const [a, c, e, g] of pierce(Math.min(za, zb), Math.max(za, zb), ya, yb, dir < 0 ? cutR : []))
        if (dir > 0) b.quad(f, 'wallP', [x, e, c], [x, e, a], [x, g, a], [x, g, c], { tint: t });
        else b.quad(f, 'wallP', [x, e, a], [x, e, c], [x, g, c], [x, g, a], { tint: t });
    };
    for (const [x, dir] of [
      [-W, 1],
      [W, -1],
    ] as const) {
      wallX(x, dir, IN, B, 0, y0 + 1.45, dado);
      wallX(x, dir, IN, B, y0 + 1.45, L1 + 1.45, dado);
      wallX(x, dir, IN, B, L1 + 1.45, L1 + 1.5, [0.1, 0.1, 0.1]);
      wallX(x, dir, IN, B, L1 + 1.5, L2, tint);
      wallX(x, dir, IN, B, L2, L2 + 1.45, dado);
      wallX(x, dir, IN, B, L2 + 1.45, top, tint);
    }
    const back = (ya: number, yb: number, t: RGB): void => {
      for (const [a, c, e, g] of pierce(-W, W, ya, yb, cutB)) b.quad(f, 'wallP', [a, e, B], [c, e, B], [c, g, B], [a, g, B], { tint: t });
    };
    back(L1, L1 + 1.45, dado);
    back(L1 + 1.45, L2, tint);
    back(L2, L2 + 1.45, dado);
    back(L2 + 1.45, top, tint);
    const fr = (xa: number, xb: number, ya: number, yb: number, t: RGB): void =>
      b.quad(f, 'wallP', [xb, ya, IN], [xa, ya, IN], [xa, yb, IN], [xb, yb, IN], { tint: t });
    fr(-W, -0.68, 0, 1.57, dado);
    fr(0.68, W, 0, 1.57, dado);
    fr(-W, -0.68, 1.57, H, tint);
    fr(0.68, W, 1.57, H, tint);
    fr(-0.68, 0.68, 2.27, H, tint);
    fr(-W, W, H, H + 1.45, dado);
    fr(-W, W, H + 1.45, top, tint);
    for (const s of [-1, 1])
      b.quad(
        f,
        'wallP',
        s < 0 ? [-0.68, 0, 0] : [0.68, 0, IN],
        s < 0 ? [-0.68, 0, IN] : [0.68, 0, 0],
        s < 0 ? [-0.68, 2.27, IN] : [0.68, 2.27, 0],
        s < 0 ? [-0.68, 2.27, 0] : [0.68, 2.27, IN],
        { tint: dado },
      );
    b.quad(f, 'wallP', [-0.68, 2.27, IN], [0.68, 2.27, IN], [0.68, 2.27, 0], [-0.68, 2.27, 0], { tint });
    const fl = (xa: number, xb: number, sa: number, sb: number, y: number, m: Mat = 'tile'): void => {
      b.quad(f, m, [xa, y, z(sa)], [xb, y, z(sa)], [xb, y, z(sb)], [xa, y, z(sb)], { tint: [0.85, 0.85, 0.82] });
      b.walk(f, (xa + xb) / 2, (z(sa) + z(sb)) / 2, xb - xa + 0.02, sb - sa + 0.04, y, y, 'stone');
    };
    const ce = (sa: number, sb: number, y: number): void =>
      b.quad(f, 'plaster2', [-W, y, z(sb)], [W, y, z(sb)], [W, y, z(sa)], [-W, y, z(sa)], { tint: [0.6, 0.6, 0.58] });
    fl(-W, W, -0.4, 2.65, y0);
    fl(-W, W, 4.6, STAIR.d, L1);
    fl(-W, W, 0, 2.0, H, 'terr');
    fl(-W, W, 4.6, STAIR.d, L2, 'terr');
    ce(0, 2.0, H - 0.16);
    ce(4.6, STAIR.d, L2 - 0.16);
    ce(0, STAIR.d, top);
    for (const [s, y] of [
      [2.0, H],
      [4.6, L2],
    ] as const)
      b.box(f, 'concrete', 0, y - 0.08, z(s), W * 2, 0.17, 0.04, { tint: [0.6, 0.6, 0.58] });
    // Laeufe: 1 links hoch, 2 rechts zurueck, 3 links hoch
    stairsVis(b, f, -W, -0.06, z(2.6), z(4.6), y0, L1);
    b.walk(f, (-W - 0.06) / 2, z(3.6), W - 0.06, 2.04, L1, y0, 'stone');
    stairsVis(b, f, 0.06, W, z(4.6), z(2.0), L1, H);
    b.walk(f, (W + 0.06) / 2, z(3.3), W - 0.06, 2.64, L1, H, 'stone');
    stairsVis(b, f, -W, -0.06, z(2.0), z(4.6), H, L2);
    b.walk(f, (-W - 0.06) / 2, z(3.3), W - 0.06, 2.64, L2, H, 'stone');
    // Abstellnische unter Lauf 2 verschlossen
    b.box(f, 'wallP', (W + 0.06) / 2, 0.75, z(2.67), W - 0.06, 1.3, 0.06, { tint: dado });
    b.box(f, 'woodD', 0.95, 0.72, z(2.63), 0.8, 1.15, 0.04, { tint: [0.45, 0.4, 0.35] });
    b.solid(f, (W + 0.06) / 2, z(3.65), W - 0.02, 1.96, 0, 1.25);
    railing(b, f, [
      [-0.04, y0, z(2.6)],
      [-0.04, L1, z(4.6)],
    ]);
    railing(b, f, [
      [0.04, L1, z(4.6)],
      [0.04, H, z(2.0)],
    ]);
    railing(b, f, [
      [-0.04, H, z(2.0)],
      [-0.04, L2, z(4.6)],
      [W, L2, z(4.6)],
    ]);
    // Pfosten an jedem Knick, damit der Handlauf sichtbar an einer Stufe endet und nicht im Boden verschwindet
    for (const [x, y, s] of [
      [-0.04, y0, 2.6],
      [-0.04, L1, 4.6],
      [0.04, L1, 4.6],
      [0.04, H, 2.0],
      [-0.04, H, 2.0],
      [-0.04, L2, 4.6],
    ] as const) {
      b.box(f, 'metal', x, y + 0.49, z(s), 0.05, 0.98, 0.05, { tint: [0.2, 0.21, 0.22] });
      b.box(f, 'metal', x, y + 0.012, z(s), 0.11, 0.024, 0.11, { tint: [0.3, 0.31, 0.31] });
    }
    b.solid(f, 0, z(3.6), 0.07, 2.0, 0, 1.9, { see: true });
    b.solid(f, 0, z(3.3), 0.07, 2.6, 1.6, 4.9, { see: true });
    b.solid(f, W / 2, z(4.6), W, 0.07, L2 - 0.1, L2 + 0.95, { see: true });
    mailboxes(b, f, -W + 0.0, 1.35, z(1.15), Math.PI / 2);
    radiator(b, f, W, y0, z(1.7), -Math.PI / 2);
    // Zwischenfenster neben dem oberen Lauf, mit Laibung, Sturz und Fensterbank
    const wx = 0.78,
      wy = H + 1.42,
      ww = 1.34,
      wh = 1.5,
      dep = 0.17,
      reveal: RGB = [0.92, 0.91, 0.86];
    for (const s of [-1, 1])
      b.box(f, 'plaster2', wx + s * (ww / 2 + 0.05), wy, IN - dep / 2, 0.1, wh + 0.2, dep, { tint: reveal, skip: 'f' });
    b.box(f, 'plaster2', wx, wy + wh / 2 + 0.05, IN - dep / 2, ww, 0.1, dep, { tint: reveal, skip: 'f' });
    b.box(f, 'enamel', wx, wy - wh / 2 - 0.03, IN - 0.17, ww + 0.26, 0.05, 0.34, { tint: [0.74, 0.73, 0.68] });
    innerWindow(b, f, wx, wy, IN - 0.005, Math.PI, ww, wh, false);
    b.sign(f, 'run', 'grime', wx, wy - wh / 2 - 0.36, IN - 0.004, ww, 0.6, Math.PI);
    radiator(b, f, wx, H, IN, Math.PI, 8);
    for (const [y, k] of [
      [L1, 0],
      [L2, 3],
    ] as const) {
      if (!H2.l) flatDoor(b, f, -0.75, y, B, 0, String(no + k));
      flatDoor(b, f, 0.75, y, B, 0, String(no + k + 1), [0.14, 0.18, 0.14]);
      if (!H2.r) flatDoor(b, f, W, y, z(6.1), -Math.PI / 2, String(no + k + 2), [0.2, 0.2, 0.22]);
      // Zaehlerkasten: in die Wand eingelassen, nur Rahmen und Tuerblatt stehen einen Fingerbreit vor
      b.box(f, 'enamel', -W + 0.012, y + 1.5, z(5.1), 0.024, 0.66, 0.52, { tint: [0.24, 0.26, 0.25] });
      b.box(f, 'enamel', -W + 0.028, y + 1.5, z(5.1), 0.018, 0.56, 0.42, { tint: [0.36, 0.38, 0.36] });
      b.box(f, 'flat', -W + 0.038, y + 1.62, z(5.1), 0.006, 0.12, 0.22, { tint: [0.03, 0.035, 0.04] });
      b.box(f, 'metal', -W + 0.044, y + 1.47, z(5.1) + 0.16, 0.018, 0.08, 0.02, { tint: [0.6, 0.6, 0.58] });
      b.sign(f, '220 В', 'plate', -W + 0.0385, y + 1.4, z(5.1) - 0.03, 0.17, 0.075, Math.PI / 2);
      // Kabelkanal vom Kasten zur Decke
      b.box(f, 'enamel', -W + 0.014, y + 2.15, z(5.1), 0.028, 0.66, 0.05, { tint: [0.68, 0.67, 0.62] });
      b.sign(f, k ? '2 ЭТАЖ' : '1 ЭТАЖ', 'stencil', -W + 0.004, y + 1.98, z(6.35), 0.95, 0.3, Math.PI / 2);
      b.sign(f, 'foot', 'grime', -W + 0.003, y + 0.3, z(5.9), 2.2, 0.6, Math.PI / 2);
    }
    b.box(f, 'cloth', -0.75, L1 + 0.012, B + 0.42, 0.7, 0.02, 0.42, { tint: [0.35, 0.2, 0.15] });
    b.box(f, 'cloth', 0.75, L2 + 0.012, B + 0.42, 0.7, 0.02, 0.42, { tint: [0.2, 0.25, 0.2] });
    ceilingLamp(b, f, 0, H - 0.17, z(1.0), [1, 0.76, 0.46], 5, 0.12);
    ceilingLamp(b, f, 0, L2 - 0.17, z(6.1), [1, 0.74, 0.44], 6, 0.12);
    ceilingLamp(b, f, 0, top, z(5.8), [1, 0.8, 0.55], 6, 0.2);
  });
  // Wandkollision
  b.solid(f, -(W + 0.15), IN - STAIR.d / 2, 0.3, STAIR.d, -1, 8);
  for (const [a, c, e, g] of pierce(B, IN, -1, 8, cutR)) b.solid(f, W + 0.15, (a + c) / 2, 0.3, c - a, e, g);
  for (const [a, c, e, g] of pierce(-W, W, -1, 8, cutB)) b.solid(f, (a + c) / 2, B - 0.15, c - a, 0.3, e, g);
  for (const s of [-1, 1]) b.solid(f, s * (0.68 + (W - 0.68) / 2), IN / 2, W - 0.68, STAIR.inset, -1, 8);
  b.solid(f, 0, IN / 2, 1.36, STAIR.inset, 2.3, 8);
  b.within(zone, () => {
    b.portal(zone, f, 0, 1.14, 0, 0, 1.36, 2.28, b.door(f, 0, y0, -0.12, 0, 1.36, 2.12, 'wood', { double: true }));
    if (o.locker !== false) b.locker(f, W - 0.33, y0, z(0.68), -Math.PI / 2);
  });
  b.mapRect('room', f, 0, IN - STAIR.d / 2, STAIR.w, STAIR.d);
  return zone;
}
/** Position der Plakatwand im Treppenhaus: 0 = Schwarzes Brett Erdgeschoss, 1 = Hochparterre, 2 = erster Stock. */
export function stairPoster(b: WorldBuilder, f: Frame, zone: number, n: number, level: 0 | 1 | 2, place: string): void {
  b.within(zone, () => {
    const W = STAIR.w / 2,
      z = (s: number): number => -STAIR.inset - s;
    if (level === 0) b.poster(n, f, -W, 1.55, z(2.18), Math.PI / 2, place);
    else b.poster(n, f, -W, (level === 1 ? 1.2 : 4.0) + 1.5, z(6.35), Math.PI / 2, place);
  });
}
