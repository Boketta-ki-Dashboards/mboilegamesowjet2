import { Frame, type WorldBuilder } from './builder';
import type { RGB } from './materials';
import { baseLight } from './kit-light';

/** Bedienbare Geraete und Bauten der Stadtregeln. Jedes steht an einem erreichbaren Platz und ist aus der Naehe lesbar. */
type P2 = [number, number];
const RED: RGB = [0.62, 0.1, 0.07],
  GREY: RGB = [0.34, 0.36, 0.36];

/** Absperrventil: Standrohr mit rotem Handrad, Warnschild und kleiner Leuchte. `at` = Dampfaustritt. */
export function valve(b: WorldBuilder, x: number, z: number, yaw: number, at: P2): void {
  const f = b.frame(x, z, yaw, b.baseH(x, z));
  b.flatten(f, 0, 0, 2.4, 2.4, 1.5);
  b.cyl(f, 'sheet', 0, 0, 0, 0.13, 0.13, 1.15, 10, [0.55, 0.52, 0.46]);
  b.cyl(f, 'metal', 0, 1.02, 0, 0.2, 0.2, 0.14, 12, GREY);
  b.tube(
    f,
    'sheet',
    [
      [0, 0.45, 0],
      [0, 0.45, -0.9],
      [0, 0.1, -1.3],
    ],
    0.11,
    8,
    [0.55, 0.52, 0.46],
  );
  // Handrad, dem Bedienenden zugewandt
  const n = 16,
    R = 0.27,
    ring = Array.from({ length: n + 1 }, (_, i): [number, number, number] => [
      Math.cos((i / n) * 6.2832) * R,
      1.22 + Math.sin((i / n) * 6.2832) * R,
      0.26,
    ]);
  b.tube(f, 'enamel', ring, 0.026, 7, RED);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.2832;
    b.tube(
      f,
      'enamel',
      [
        [0, 1.22, 0.26],
        [Math.cos(a) * R, 1.22 + Math.sin(a) * R, 0.26],
      ],
      0.016,
      5,
      RED,
    );
  }
  b.tube(
    f,
    'metal',
    [
      [0, 1.22, 0.29],
      [0, 1.22, 0],
      [0, 1.1, 0],
    ],
    0.03,
    7,
    GREY,
  );
  b.box(f, 'metal', 0.55, 1.0, -0.1, 0.06, 2.0, 0.06, { tint: GREY });
  b.sign(f, 'ВЕНТИЛЬ · ПАР', 'plate', 0.55, 1.78, -0.05, 0.62, 0.22);
  baseLight(b, f, 0.55, 2.02, 0, [1, 0.42, 0.22], 7, 8);
  b.solid(f, 0, -0.05, 0.42, 0.5, 0, 1.4, { see: true });
  b.device('valve', f, 0, 1.2, 0.26, 0, at);
}
/** Werksglocke am Mast: Zugseil, Glocke, Schild. */
export function worksBell(b: WorldBuilder, f: Frame, at: P2, fork: P2): void {
  b.box(f, 'mgreen', 0, 1.45, 0.05, 0.42, 0.62, 0.12, { tint: [0.5, 0.56, 0.5] });
  b.lathe(
    f,
    'gold',
    0,
    0.16,
    [
      [0.02, 0.22],
      [0.09, 0.2],
      [0.13, 0.06],
      [0.17, 0],
    ],
    14,
    [0.62, 0.48, 0.2],
    0,
    6.2832,
    1.86,
  );
  b.box(f, 'enamel', 0, 1.3, 0.125, 0.12, 0.12, 0.05, { tint: RED });
  b.sign(f, 'ЗВОНОК', 'plate', 0, 1.62, 0.115, 0.34, 0.12);
  baseLight(b, f, 0, 2.32, 0.24, [1, 0.62, 0.32], 6, 8);
  b.device('bell', f, 0, 1.34, 0.12, 0, at, fork);
}
/** Stempeluhr: Kasten mit Zifferblatt und Kartenfach. */
export function timeClock(b: WorldBuilder, f: Frame, at: P2, fork: P2): void {
  b.box(f, 'woodD', 0, 1.42, 0.1, 0.44, 0.92, 0.2, { tint: [0.6, 0.42, 0.28] });
  b.sign(f, '23:12', 'clock', 0, 1.62, 0.204, 0.34, 0.34);
  b.box(f, 'chrome', 0, 1.24, 0.21, 0.24, 0.05, 0.05, { tint: [0.6, 0.6, 0.56] });
  b.box(f, 'enamel', 0, 1.12, 0.21, 0.1, 0.1, 0.04, { tint: RED });
  b.sign(f, 'ТАБЕЛЬ', 'plate', 0, 1.95, 0.1, 0.42, 0.13);
  for (let i = 0; i < 6; i++)
    b.box(f, 'flat', -0.62 + (i % 2) * 0.13, 1.7 - Math.floor(i / 2) * 0.24, 0.03, 0.1, 0.2, 0.03, { tint: [0.68, 0.62, 0.48] });
  baseLight(b, f, 0, 2.2, 0.26, [1, 0.72, 0.42], 5, 7);
  b.device('clock', f, 0, 1.18, 0.22, 0, at, fork);
}
/** Diensttelefon an der Wand. */
export function wallPhone(b: WorldBuilder, f: Frame, at: P2, fork: P2): void {
  b.box(f, 'woodD', 0, 1.45, 0.02, 0.4, 0.6, 0.04, { tint: [0.5, 0.36, 0.26] });
  b.box(f, 'enamel', 0, 1.42, 0.09, 0.24, 0.34, 0.14, { tint: [0.06, 0.06, 0.07] });
  b.tube(
    f,
    'enamel',
    [
      [-0.13, 1.6, 0.19],
      [0, 1.63, 0.2],
      [0.13, 1.6, 0.19],
    ],
    0.026,
    7,
    [0.05, 0.05, 0.06],
  );
  b.cyl(f.sub(0, 1.4, 0.165, 0), 'chrome', 0, 0, 0, 0.07, 0.07, 0.008, 14, [0.5, 0.5, 0.48]);
  b.sign(f, 'ДЕЖУРНЫЙ', 'plate', 0, 1.86, 0.02, 0.4, 0.12);
  b.device('phone', f, 0, 1.46, 0.16, 0, at, fork);
}
/** Lose Blechtafel an einem Pfahl: schlaegt man dagegen, hallt es weit. `yaw` zeigt zu dem, der davorsteht. */
export function looseSheet(b: WorldBuilder, x: number, z: number, yaw: number, at: P2, fork: P2, use = true): void {
  const f = b.frame(x, z, yaw, b.baseH(x, z));
  for (const s of [-1, 1]) b.box(f, 'woodD', s * 0.62, 0.85, -0.08, 0.09, 1.7, 0.09, { tint: [0.42, 0.34, 0.26] });
  b.box(f, 'sheet', 0.03, 0.98, 0, 1.42, 1.12, 0.018, { tint: [0.62, 0.6, 0.54] });
  for (let i = 0; i < 6; i++) b.box(f, 'sheet', -0.6 + i * 0.25, 0.98, 0.014, 0.05, 1.1, 0.02, { tint: [0.5, 0.42, 0.34] });
  b.box(f, 'enamel', 0, 1.12, 0.03, 0.5, 0.2, 0.012, { tint: RED });
  b.sign(f, 'НЕ СТУЧАТЬ', 'plate', 0, 1.12, 0.04, 0.48, 0.17);
  // Eine herausgebrochene Ecke haengt an einem Nagel
  b.box(f, 'sheet', 0.52, 0.34, 0.06, 0.4, 0.3, 0.012, { tint: [0.55, 0.45, 0.36] });
  b.solid(f, 0, 0, 1.45, 0.16, 0, 1.6, { see: true });
  if (use) b.device('sheet', f, 0, 1.1, 0.05, 0, at, fork);
}
/** Aushang des Wachplans mit Leselampe. */
export function guardPlan(b: WorldBuilder, f: Frame): void {
  b.box(f, 'woodD', 0, 1.6, 0.02, 1.1, 0.86, 0.04, { tint: [0.55, 0.4, 0.3] });
  b.sign(f, 'ГРАФИК ОБХОДА', 'timetable', 0, 1.6, 0.045, 0.96, 0.74);
  b.sign(f, 'ГРАФИК ОБХОДА', 'plate', 0, 2.12, 0.03, 0.9, 0.14);
  b.lamp(f, 0, 2.3, 0.45, [1, 0.8, 0.52], 5, 6);
  b.device('plan', f, 0, 1.6, 0.05, 0);
}
/** Scheinwerfermast. Der Kegel selbst ist beweglich und gehoert der Stadtregel. */
export function lightMast(b: WorldBuilder, x: number, z: number, h: number, yaw: number): void {
  const f = b.frame(x, z, yaw, b.baseH(x, z)),
    w = 0.62;
  for (const [a, c] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    b.tube(
      f,
      'metal',
      [
        [a * w, 0, c * w],
        [a * 0.24, h, c * 0.24],
      ],
      0.045,
      5,
      GREY,
    );
  for (let i = 0; i < Math.floor(h / 1.7); i++) {
    const y = i * 1.7 + 0.2,
      k = w - ((w - 0.24) * y) / h,
      s = i % 2 ? 1 : -1;
    for (const q of [-1, 1]) {
      b.tube(
        f,
        'metal',
        [
          [-k * s, y, q * k],
          [k * s, y + 1.6, q * k * 0.94],
        ],
        0.022,
        4,
        GREY,
      );
      b.tube(
        f,
        'metal',
        [
          [q * k, y, -k * s],
          [q * k * 0.94, y + 1.6, k * s],
        ],
        0.022,
        4,
        GREY,
      );
    }
  }
  b.box(f, 'metal', 0, h + 0.05, 0, 1.3, 0.08, 1.3, { tint: GREY });
  b.cyl(f.sub(0, h + 0.55, 0.1, 0), 'metal', 0, -0.3, 0, 0.34, 0.4, 0.6, 14, [0.2, 0.21, 0.22]);
  b.box(f, 'glow', 0, h + 0.55, 0.52, 0.5, 0.5, 0.04, { tint: [1, 0.92, 0.72] });
  b.solid(f, 0, 0, 1.3, 1.3, -1, h, { see: true });
}
/** Signallicht des Hafens: hoher Mast mit gruenem Kopf, in der Stadt von mehreren Ebenen zu sehen. */
export function hornLight(b: WorldBuilder, x: number, y: number, z: number, mast = 0): void {
  const f = new Frame(x, y, z, 0);
  if (mast) {
    b.cyl(f, 'metal', 0, 0, 0, 0.11, 0.07, mast, 8, [0.3, 0.33, 0.33]);
    b.solid(f, 0, 0, 0.3, 0.3, -1, mast, { see: true });
    b.lathe(
      f,
      'enamel',
      0.45,
      0,
      [
        [0.03, -0.7],
        [0.06, -0.45],
        [0.16, -0.1],
        [0.24, 0],
      ],
      12,
      [0.5, 0.12, 0.08],
      0,
      6.2832,
      mast - 0.3,
    );
  }
  b.box(f, 'metal', 0, mast + 0.18, 0, 0.34, 0.36, 0.34, { tint: [0.16, 0.18, 0.18] });
  b.lamps.push({
    x,
    y: y + mast + 0.42,
    z,
    color: [0.35, 1, 0.62],
    int: 24,
    range: 22,
    kind: 'accent',
    group: 'horn',
    zone: 0,
    cone: false,
    phase: 0,
  });
  b.box(f, 'glow', 0, mast + 0.42, 0, 0.26, 0.12, 0.26, { tint: [0.35, 1, 0.62] });
}
/** Handlauf mit roten Marken und Rueckstrahlern, auch bei grober Aufloesung und Dunkelheit zu finden. */
export function handrail(b: WorldBuilder, pts: P2[]): void {
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, c] = [pts[i], pts[i + 1]],
      L = Math.hypot(c[0] - a[0], c[1] - a[1]),
      n = Math.max(1, Math.round(L / 2.6)),
      yaw = Math.atan2(c[0] - a[0], c[1] - a[1]);
    for (let k = 0; k < n; k++) {
      const p = (t: number): [number, number, number] => {
          const x = a[0] + (c[0] - a[0]) * t,
            z = a[1] + (c[1] - a[1]) * t;
          return [x, b.baseH(x, z), z];
        },
        q = p(k / n),
        e = p((k + 1) / n),
        g = new Frame(q[0], q[1], q[2], yaw);
      b.cyl(g, 'metal', 0, 0, 0, 0.035, 0.035, 1.15, 6, [0.5, 0.5, 0.48]);
      b.box(g, 'enamel', 0, 1.02, 0, 0.12, 0.2, 0.12, { tint: [0.8, 0.12, 0.08] });
      b.box(g, 'glow', 0, 0.86, 0, 0.1, 0.05, 0.1, { tint: [0.9, 0.2, 0.12] });
      b.tube(
        new Frame(0, 0, 0, 0),
        'enamel',
        [
          [q[0], q[1] + 1.12, q[2]],
          [e[0], e[1] + 1.12, e[2]],
        ],
        0.024,
        6,
        [0.72, 0.7, 0.64],
      );
    }
    const m = b.frame((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, yaw, Math.min(b.baseH(a[0], a[1]), b.baseH(c[0], c[1])));
    b.solid(m, 0, 0, 0.12, L, -1, Math.abs(b.baseH(a[0], a[1]) - b.baseH(c[0], c[1])) + 1.2, { see: true });
    b.mapPolys.push({ kind: 'fence', pts: [a, c], w: 0.5 });
  }
}
/** Gangway: ansteigende Planke mit Gelaender. */
export function gangway(b: WorldBuilder, x: number, z: number, yaw: number, L: number, h: number): void {
  const f = b.frame(x, z, yaw, b.baseH(x, z)),
    a = Math.atan2(h, L);
  b.box(f, 'metal', 0, h / 2 + 0.05, L / 2, 1.5, 0.1, Math.hypot(L, h), { rx: -a, tint: [0.42, 0.44, 0.44] });
  for (let i = 0; i < 9; i++)
    b.box(f, 'woodG', 0, (h * (i + 0.5)) / 9 + 0.13, (L * (i + 0.5)) / 9, 1.3, 0.04, 0.09, { rx: -a, tint: [0.6, 0.5, 0.4] });
  for (const s of [-0.74, 0.74]) {
    b.tube(
      f,
      'enamel',
      [
        [s, 1.05, 0],
        [s, h + 1.05, L],
      ],
      0.03,
      6,
      [0.8, 0.78, 0.7],
    );
    for (let i = 0; i <= 5; i++) b.box(f, 'metal', s, (h * i) / 5 + 0.55, (L * i) / 5, 0.04, 1.0, 0.04, { tint: GREY });
  }
}
/** Anschlagtafel fuer das neunte Plakat an einer nachvollziehbaren Wand. */
export type { P2 };
