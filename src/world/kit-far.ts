import { Frame, type WorldBuilder } from './builder';
import type { RGB } from './materials';

/**
 * Fernkulisse (0.14): guenstige Silhouetten hinter der begehbaren Stadt. Alles liegt in einem Material ohne Beleuchtung und ohne
 * Bildnebel. Die Eckfarbe traegt [Dunst 0..1, Licht, Waerme]: Dunst 0 steht dunkel vor dem Himmel, 1 geht im Horizont auf.
 * Winkel wie auf der Karte: 0 = Norden (-z), im Uhrzeigersinn, in Grad.
 */
export interface FarRing {
  /** Mittelpunkt */ x?: number;
  z?: number;
  /** Abstand und Winkelbereich in Grad */ r: number;
  from: number;
  to: number;
  /** Fusshoehe; darunter wird aufgefuellt */ y?: number | ((deg: number) => number);
  /** Hoehe und Breite der Haeuser */ h: [number, number];
  w?: [number, number];
  haze: number;
  /** Anteil heller Fenster */ lit?: number;
  /** Dachform: Plattenbau, Altstadt mit Giebeln, Hallen mit Saegezahndach */ roof?: 'flat' | 'old' | 'saw' | 'mixed';
  /** Anteil der Luecken */ gap?: number;
}
const D = Math.PI / 180;
export const polar = (deg: number, r: number, x = 0, z = 0): [number, number] => [x + Math.sin(deg * D) * r, z - Math.cos(deg * D) * r];
/** Rahmen auf dem Kreis, Vorderseite zur Stadt. */
const face = (deg: number, r: number, y: number, x = 0, z = 0): Frame => {
  const [px, pz] = polar(deg, r, x, z);
  return new Frame(px, y, pz, -deg * D);
};
export function farBox(b: WorldBuilder, f: Frame, x: number, y: number, w: number, h: number, d: number, haze: number, light = 0): void {
  b.box(f, 'far', x, y + h / 2, -d / 2, w, h, d, { tint: [haze, light, 0.5], skip: 'kb' });
}
const tri = (b: WorldBuilder, f: Frame, p: [number, number][], z: number, haze: number): void => {
  const pos: number[] = [],
    nor: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  p.forEach(([x, y], i) => {
    pos.push(x, y, z);
    nor.push(0, 0, 1);
    uv.push(0, 0);
    if (i > 1) idx.push(0, i - 1, i);
  });
  b.mesh(f, 'far', pos, nor, uv, idx, [haze, 0, 0]);
};
/** Einzelne helle Fenster, nie im Raster der ganzen Wand. */
function windows(b: WorldBuilder, f: Frame, x: number, y: number, w: number, h: number, lit: number, haze: number): void {
  const nx = Math.max(1, Math.floor(w / 3.4)),
    ny = Math.max(1, Math.floor(h / 3));
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      if (b.r() > lit) continue;
      const cx = x - w / 2 + ((i + 0.5) * w) / nx,
        cy = y + ((j + 0.55) * h) / ny,
        q = 0.62;
      b.quad(f, 'far', [cx - q, cy - q, 0.12], [cx + q, cy - q, 0.12], [cx + q, cy + q, 0.12], [cx - q, cy + q, 0.12], {
        tint: [haze, 0.34 + b.r() * 0.4, b.r() < 0.8 ? 1 : 0.15],
      });
    }
}
/** Haeuserzeile auf einem Kreisbogen. */
export function skyline(b: WorldBuilder, o: FarRing): void {
  const w = o.w ?? [9, 20],
    kind = o.roof ?? 'flat';
  let a = o.from;
  while (a < o.to) {
    const W = w[0] + b.r() * (w[1] - w[0]),
      step = W / o.r / D,
      m = a + step / 2;
    a += step * (1 + (b.r() < (o.gap ?? 0.12) ? 0.5 + b.r() : 0.02));
    if (m > o.to) break;
    const y = typeof o.y === 'function' ? o.y(m) : (o.y ?? 0),
      f = face(m, o.r + (b.r() - 0.5) * 7, y, o.x, o.z),
      h = o.h[0] + b.r() * b.r() * (o.h[1] - o.h[0]),
      z = Math.min(1, o.haze + (b.r() - 0.5) * 0.08),
      k = kind === 'mixed' ? (['flat', 'old', 'saw'] as const)[Math.floor(b.r() * 2.4)] : kind,
      d = 9;
    farBox(b, f, 0, -16, W, h + 16, d, z);
    if (k === 'old') {
      const t = 1.6 + b.r() * 2;
      tri(
        b,
        f,
        [
          [-W / 2 - 0.4, h],
          [W / 2 + 0.4, h],
          [W / 2 - W * 0.14, h + t],
          [-W / 2 + W * 0.14, h + t],
        ],
        -1,
        z,
      );
      for (let i = 0; i < 2; i++) farBox(b, f, (b.r() - 0.5) * W * 0.6, h + t - 0.4, 0.8, 1.5, 0.8, z);
    } else if (k === 'saw') {
      const n = Math.max(2, Math.round(W / 6));
      for (let i = 0; i < n; i++) {
        const x0 = -W / 2 + (i * W) / n;
        tri(
          b,
          f,
          [
            [x0, h],
            [x0 + W / n, h],
            [x0 + W / n, h + 2.4],
          ],
          -0.5,
          z,
        );
      }
    } else {
      if (b.r() < 0.7) farBox(b, f, (b.r() - 0.5) * W * 0.5, h, 3.2, 2, 3, z);
      // Antennen
      for (let i = 0; i < 1 + b.r() * 3; i++) {
        const x = (b.r() - 0.5) * W * 0.8,
          q = 1.8 + b.r() * 2.4;
        farBox(b, f, x, h, 0.09, q, 0.09, z);
        farBox(b, f, x, h + q * 0.82, 1.1, 0.07, 0.07, z);
      }
    }
    if (o.lit) windows(b, f, 0, 0.5, W - 1.4, h - 1, o.lit, z);
  }
}
/** Hang- oder Waldlinie: Hoehe je Winkel, nach unten aufgefuellt. `jag` zackt die Kante wie Baumwipfel. */
export function farRidge(
  b: WorldBuilder,
  o: {
    r: number;
    from: number;
    to: number;
    x?: number;
    z?: number;
    y0?: number;
    h: (deg: number) => number;
    haze: number;
    jag?: number;
    step?: number;
  },
): void {
  const pos: number[] = [],
    nor: number[] = [],
    uv: number[] = [],
    idx: number[] = [],
    st = o.step ?? 3,
    n = Math.ceil((o.to - o.from) / st);
  for (let i = 0; i <= n; i++) {
    const a = o.from + ((o.to - o.from) * i) / n,
      [x, z] = polar(a, o.r, o.x, o.z),
      h = o.h(a) + (o.jag ? (i % 2 ? 1 : 0.2) * o.jag * (0.5 + b.r() * 0.5) : 0);
    pos.push(x, o.y0 ?? -20, z, x, h, z);
    nor.push(0, 0, 1, 0, 0, 1);
    uv.push(0, 0, 0, 0);
    if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  // Beide Seiten zeichnen: die Hochkamera der Abfahrt sieht auch von schraeg hinten
  b.mesh(new Frame(0, 0, 0, 0), 'far', pos, nor, uv, [...idx, ...idx.map((_, i) => idx[i - (i % 3) + 2 - (i % 3)])], [o.haze, 0, 0]);
}
type At = [deg: number, r: number, y?: number];
export function farChimney(b: WorldBuilder, [a, r, y = 0]: At, h: number, haze: number, red = true): void {
  const f = face(a, r, y);
  // Werkhalle am Fuss, damit der Schlot nie im Dunst schwebt
  farBox(b, f, h * 0.12, -10, h * 0.62, h * 0.17 + 10, h * 0.3, haze, 0.05);
  b.rod(f, 'far', 0, h / 2 - 8, 0, h * 0.045 + 0.6, h * 0.024 + 0.4, h + 16, 8, [haze, 0, 0], false);
  for (const k of [0.8, 0.94]) farBox(b, f.sub(0, 0, 1), 0, h * k, h * 0.06 + 0.8, 1.1, 0.4, Math.min(1, haze + 0.3));
  if (red) lampDot(b, f, 0, h - 0.6, 2, haze, 0.7);
}
/** Kleines Warnlicht oder ferne Leuchte. */
export function lampDot(b: WorldBuilder, f: Frame, x: number, y: number, z: number, haze: number, size = 0.5, warm = -1): void {
  b.quad(f, 'far', [x - size, y - size, z], [x + size, y - size, z], [x + size, y + size, z], [x - size, y + size, z], {
    tint: [haze, 0.8, warm],
  });
}
/** Turmdrehkran oder Hafenkran als Strichfigur. */
export function farCrane(b: WorldBuilder, [a, r, y = 0]: At, h: number, haze: number, port = false): void {
  const f = face(a, r, y),
    s = b.r() < 0.5 ? -1 : 1;
  if (port) {
    for (const x of [-3.2, 3.2]) farBox(b, f, x, -8, 0.8, h * 0.55 + 8, 0.8, haze);
    farBox(b, f, 0, h * 0.55, 8, 3, 5, haze);
    b.box(f, 'far', s * h * 0.34, h * 0.86, 0, h * 0.86, 0.8, 0.8, { tint: [haze, 0, 0], rz: s * 0.62 });
    b.box(f, 'far', s * h * 0.66, h * 0.8, 0, 0.12, h * 0.62, 0.12, { tint: [haze, 0, 0] });
  } else {
    farBox(b, f, 0, -8, 1.3, h + 8, 1.3, haze);
    b.box(f, 'far', s * h * 0.3, h, 0, h * 0.95, 0.9, 0.9, { tint: [haze, 0, 0] });
    farBox(b, f, -s * h * 0.15, h - 1.6, 2.6, 2, 2, haze);
    farBox(b, f, 0, h, 0.6, 5, 0.6, haze);
    b.box(f, 'far', s * h * 0.55, h - 5, 0, 0.12, 10, 0.12, { tint: [haze, 0, 0] });
  }
  lampDot(b, f, 0, h + (port ? 0 : 5), 0.8, haze, 0.45);
}
/** Funk- oder Fernsehturm. */
export function farMast(b: WorldBuilder, [a, r, y = 0]: At, h: number, haze: number): void {
  const f = face(a, r, y);
  for (const s of [-1, 1]) b.box(f, 'far', s * h * 0.05, h * 0.28, 0, 0.5, h * 0.6, 0.5, { tint: [haze, 0, 0], rz: s * 0.17 });
  farBox(b, f, 0, h * 0.55, 1.1, h * 0.45, 1.1, haze);
  for (const k of [0.25, 0.42, 0.58, 0.74]) farBox(b, f, 0, h * k, h * 0.13 * (1.15 - k), 0.5, 0.5, haze);
  lampDot(b, f, 0, h, 1, haze, 0.6);
  lampDot(b, f, 0, h * 0.58, 1, haze, 0.45);
}
/** Kirche mit Kuppel; `tent` = kegelfoermiges Dach wie im Kaukasus. */
export function farChurch(b: WorldBuilder, [a, r, y = 0]: At, h: number, haze: number, tent = false): void {
  const f = face(a, r, y),
    c: RGB = [haze, 0, 0];
  farBox(b, f, 0, -10, h * 0.8, h * 0.45 + 10, h * 0.5, haze);
  b.rod(f, 'far', 0, h * 0.55, -h * 0.2, h * 0.16, h * 0.16, h * 0.32, 8, c, false);
  if (tent) b.rod(f, 'far', 0, h * 0.84, -h * 0.2, h * 0.2, 0.05, h * 0.3, 8, c, false);
  else
    b.lathe(
      f.sub(0, h * 0.68, -h * 0.2),
      'far',
      0,
      0,
      [
        [h * 0.15, 0],
        [h * 0.19, h * 0.07],
        [h * 0.13, h * 0.16],
        [h * 0.03, h * 0.24],
        [0.05, h * 0.32],
      ],
      8,
      c,
    );
}
/** Schiffsrumpf mit Aufbau, liegt quer zum Blick. */
/** Vorland jenseits des Gelaendes: dunkle Flaeche mit Oberkante y, damit der Kartenrand aus der Luft nicht im Nichts endet. */
export function foreland(b: WorldBuilder, x0: number, z0: number, x1: number, z1: number, y: number, haze = 0.36): void {
  const f = new Frame((x0 + x1) / 2, y - 6, (z0 + z1) / 2, 0),
    w = Math.abs(x1 - x0),
    d = Math.abs(z1 - z0);
  b.box(f, 'far', 0, 3, 0, w, 6, d, { tint: [haze, 0, 0.5], skip: 'b' });
}
/** Gestuftes Hochhaus mit Spitze: die Moskauer Fernsilhouette. */
export function farTower(b: WorldBuilder, [a, r, y = 0]: At, h: number, haze: number): void {
  const f = face(a, r, y);
  // Angestrahlt wird der ganze Bau, nach oben schwaecher: ein Turm, keine Stapel verschieden heller Kloetze
  farBox(b, f, 0, -10, h * 0.9, h * 0.3 + 10, h * 0.3, haze, 0.05);
  for (const s of [-1, 1]) farBox(b, f, s * h * 0.32, 0, h * 0.2, h * 0.4, h * 0.2, haze, 0.045);
  farBox(b, f, 0, 0, h * 0.42, h * 0.52, h * 0.26, haze, 0.045);
  farBox(b, f, 0, 0, h * 0.28, h * 0.68, h * 0.2, haze, 0.035);
  farBox(b, f, 0, 0, h * 0.16, h * 0.78, h * 0.14, haze, 0.02);
  b.rod(f, 'far', 0, h * 0.88, -h * 0.07, h * 0.03, 0.05, h * 0.24, 6, [haze, 0, 0], false);
  lampDot(b, f, 0, h * 1.01, 0, haze, 0.5, 0);
}
/** Kuppelbau mit Portal: Medresen und Baeder der alten Staedte Mittelasiens. */
export function farDome(b: WorldBuilder, [a, r, y = 0]: At, h: number, haze: number): void {
  const f = face(a, r, y);
  farBox(b, f, 0, -10, h * 1.5, h * 0.52 + 10, h * 0.9, haze);
  farBox(b, f, 0, -10, h * 0.62, h * 0.86 + 10, h * 0.94, haze);
  b.lathe(
    f,
    'far',
    h * 0.02,
    -h * 0.1,
    Array.from({ length: 9 }, (_, i) => {
      const t = i / 8;
      return [h * 0.3 * Math.cos((t * Math.PI) / 2) ** 0.8, h * 0.6 + h * 0.42 * Math.sin((t * Math.PI) / 2)] as [number, number];
    }),
    12,
    [haze, 0, 0],
  );
}
export function farShip(b: WorldBuilder, [a, r, y = 0]: At, len: number, haze: number): void {
  const f = face(a, r, y);
  tri(
    b,
    f,
    [
      [-len / 2, len * 0.1],
      [-len / 2 + len * 0.07, -2],
      [len / 2 - len * 0.05, -2],
      [len / 2, len * 0.09],
    ],
    0,
    haze,
  );
  farBox(b, f, len * 0.26, len * 0.09, len * 0.2, len * 0.11, 4, haze);
  farBox(b, f, len * 0.22, len * 0.2, len * 0.06, len * 0.08, 3, haze);
  for (const x of [-0.28, -0.02]) farBox(b, f, len * x, len * 0.09, 0.5, len * 0.16, 0.5, haze);
  for (let i = 0; i < 6; i++) lampDot(b, f, len * (0.18 + i * 0.03), len * 0.15, 0.3, haze, 0.28, 1);
  lampDot(b, f, len * -0.28, len * 0.26, 0.3, haze, 0.3, 1);
}
/** Bogen- oder Balkenbruecke zwischen zwei Punkten der Karte. */
export function farBridge(b: WorldBuilder, x0: number, z0: number, x1: number, z1: number, y: number, haze: number, arches = 5): void {
  const L = Math.hypot(x1 - x0, z1 - z0),
    f = new Frame((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0));
  b.box(f, 'far', 0, y, 0, L, 1.4, 5, { tint: [haze, 0, 0] });
  for (let i = 0; i <= arches; i++) b.box(f, 'far', -L / 2 + (i * L) / arches, y / 2 - 6, 0, 1.8, y + 12, 4, { tint: [haze, 0, 0] });
  for (let i = 0; i < arches * 2; i++) {
    const x = -L / 2 + ((i + 0.5) * L) / (arches * 2);
    farBox(b, f, x, y, 0.14, 4, 0.14, haze);
    for (const s of [1, -1]) lampDot(b, s > 0 ? f : new Frame(f.x, 0, f.z, f.yaw + Math.PI), s * x, y + 4, 0.3, haze, 0.3, 1);
  }
}
/**
 * Fernskulptur aus wenigen kantigen Koerpern. Die Faces bekommen ihr Licht aus der Richtung: Scheinwerfer von vorn unten,
 * Himmel von oben. So bleibt sie mattes Metall und keine Leuchtreklame.
 */
export class FarFigure {
  constructor(
    private b: WorldBuilder,
    readonly f: Frame,
    private k: number,
    private haze: number,
    private light = 0.36,
  ) {}
  /** Koerper aus Ringen: Mittelpunkt, halbe Breite, halbe Tiefe je Hoehe; n Ecken. */
  body(rings: [x: number, y: number, z: number, w: number, d: number][], n = 7): void {
    const { b, f, k, haze } = this,
      P = rings.map(([x, y, z, w, d]) =>
        Array.from({ length: n }, (_, i): [number, number, number] => {
          const a = (i / n) * Math.PI * 2 + 0.3;
          return [(x + Math.sin(a) * w) * k, y * k, (z + Math.cos(a) * d) * k];
        }),
      );
    for (let j = 0; j < P.length - 1; j++)
      for (let i = 0; i < n; i++) {
        const p = P[j][i],
          q = P[j][(i + 1) % n],
          r = P[j + 1][(i + 1) % n],
          s = P[j + 1][i],
          u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
          v = [s[0] - p[0], s[1] - p[1], s[2] - p[2]];
        let N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const l = Math.hypot(N[0], N[1], N[2]) || 1;
        N = N.map((c) => c / l);
        const g = Math.pow(Math.max(0, N[2] * 0.6 + N[0] * 0.55 - N[1] * 0.12), 1.4) * 1.1 + 0.04;
        b.quad(f, 'far', p, q, r, s, { tint: [haze, g * this.light, 0.32] });
      }
  }
}
/**
 * Mutter Georgiens: ruhige stehende Frau in langem Kleid mit Kopftuch, in ihrer linken Hand die Schale, in der rechten das Schwert
 * quer vor dem Koerper. Eigene kantige Vereinfachung des Standbilds, das seit 1958 ueber der Altstadt steht.
 */
export function motherOfGeorgia(b: WorldBuilder, x: number, y: number, z: number, h: number, yaw = 0, haze = 0.42): void {
  const F = new FarFigure(b, new Frame(x, y, z, yaw), h / 20, haze);
  // Sockel
  for (const q of [
    [0, 5.2, 4.4, 1.6],
    [1.6, 3.6, 3.2, 2.2],
  ])
    F.body(
      [
        [0, q[0] - 1, 0, q[1] / 2 + 0.6, q[2] / 2 + 0.6],
        [0, q[0] + q[3], 0, q[1] / 2 + 0.4, q[2] / 2 + 0.4],
        [0, q[0] + q[3] + 0.02, 0, 0.01, 0.01],
      ],
      4,
    );
  // Kleid: schmal, unten ausgestellt, senkrechte Falten durch die Kanten
  F.body(
    [
      [0, 3.6, 0, 2.05, 1.5],
      [0, 5.2, 0, 1.75, 1.25],
      [0, 9.4, 0, 1.4, 1.02],
      [0, 11.9, 0, 1.12, 0.86],
      [0, 13.6, 0, 1.42, 0.92],
      [0, 15.4, 0, 1.68, 0.9],
      [0, 16.1, 0, 1.1, 0.66],
      [0, 16.6, 0, 0.46, 0.42],
    ],
    9,
  );
  // Kopf mit Tuch und breitem Reif
  F.body(
    [
      [0, 16.4, 0, 0.46, 0.44],
      [0, 17.2, 0.05, 0.66, 0.66],
      [0, 18.2, 0.03, 0.72, 0.74],
      [0, 18.8, 0, 0.62, 0.64],
      [0, 19.3, 0, 0.1, 0.1],
    ],
    8,
  );
  F.body(
    [
      [0, 18.1, -0.35, 0.78, 0.46],
      [0, 15.6, -0.72, 1.0, 0.36],
      [0, 11.6, -0.95, 0.9, 0.26],
    ],
    6,
  );
  // Linker Arm: Oberarm herab, Unterarm nach vorn oben zur Schale (vom Tal aus rechts)
  F.body(
    [
      [1.62, 15.4, 0, 0.44, 0.44],
      [2.45, 13.5, 0.2, 0.4, 0.4],
      [2.95, 12.7, 0.75, 0.36, 0.36],
    ],
    6,
  );
  F.body(
    [
      [2.75, 12.5, 0.6, 0.36, 0.36],
      [3.35, 13.9, 1.5, 0.3, 0.3],
      [3.5, 14.5, 1.8, 0.24, 0.24],
    ],
    6,
  );
  F.body(
    [
      [3.5, 14.4, 1.8, 0.2, 0.2],
      [3.5, 14.75, 1.8, 0.66, 0.66],
      [3.5, 15.25, 1.8, 0.86, 0.86],
      [3.5, 15.26, 1.8, 0.62, 0.62],
    ],
    8,
  );
  // Rechter Arm: angewinkelt am Koerper, Faust vor der Huefte
  F.body(
    [
      [-1.62, 15.4, 0, 0.44, 0.44],
      [-2.2, 13.2, 0.15, 0.4, 0.4],
      [-2.3, 11.9, 0.5, 0.36, 0.36],
    ],
    6,
  );
  F.body(
    [
      [-2.35, 12.1, 0.4, 0.34, 0.34],
      [-1.75, 11.5, 1.35, 0.3, 0.3],
      [-1.3, 11.45, 1.5, 0.28, 0.28],
    ],
    6,
  );
  // Schwert: Griff an der Faust, Klinge schraeg nach aussen unten
  const f = F.f,
    k = h / 20,
    c = (g: number): RGB => [haze, g, 0.25];
  b.box(f, 'far', -3.15 * k, 9.75 * k, 1.75 * k, 0.34 * k, 5.2 * k, 0.14 * k, { tint: c(0.3), rz: -0.78 });
  b.box(f, 'far', -1.45 * k, 11.5 * k, 1.75 * k, 1.5 * k, 0.26 * k, 0.24 * k, { tint: c(0.2), rz: 0.8 });
  b.box(f, 'far', -1.0 * k, 11.95 * k, 1.75 * k, 0.26 * k, 0.9 * k, 0.24 * k, { tint: c(0.18), rz: -0.78 });
}
