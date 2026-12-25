import { Frame, type P3, type WorldBuilder } from './builder';
import type { RGB } from './materials';
import { rng } from '../engine/math';
import { hall } from './kit-building';
import { ceilingLamp } from './kit-interior';
import { kiosk, loudspeaker, truck } from './kit-props';

/** Milchflasche mit Aluminiumdeckel (weisse Flasche, Silber- oder Gruenkappe). */
export function bottle(b: WorldBuilder, f: Frame, x: number, y: number, z: number, cap: RGB = [0.7, 0.72, 0.74], full = true): void {
  b.lathe(
    f,
    'enamel',
    x,
    z,
    [
      [0.034, 0],
      [0.036, 0.12],
      [0.02, 0.175],
      [0.019, 0.205],
    ],
    7,
    full ? [0.86, 0.87, 0.84] : [0.32, 0.38, 0.36],
    0,
    6.2832,
    y,
  );
  if (full)
    b.lathe(
      f,
      'chrome',
      x,
      z,
      [
        [0.024, 0.2],
        [0.024, 0.216],
        [0.001, 0.218],
      ],
      7,
      cap,
      0,
      6.2832,
      y,
    );
}
/** Drahtkasten mit Flaschen. */
export function bottleCrate(b: WorldBuilder, f: Frame, x: number, y: number, z: number, ry = 0, fill = 0.8, r: () => number = b.r): void {
  const g = f.sub(x, y, z, ry),
    t: RGB = [0.34, 0.36, 0.37];
  for (const h of [0.02, 0.13, 0.22]) {
    for (const s of [-1, 1]) {
      b.box(g, 'metal', 0, h, s * 0.17, 0.46, 0.014, 0.014, { tint: t });
      b.box(g, 'metal', s * 0.23, h, 0, 0.014, 0.014, 0.35, { tint: t });
    }
  }
  for (const s of [-1, 1]) for (const q of [-1, 1]) b.box(g, 'metal', s * 0.23, 0.12, q * 0.17, 0.016, 0.22, 0.016, { tint: t });
  b.box(g, 'metal', 0, 0.012, 0, 0.45, 0.01, 0.33, { tint: [0.2, 0.21, 0.22] });
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++)
      if (r() < fill) bottle(b, g, -0.165 + i * 0.11, 0.02, -0.11 + j * 0.11, r() < 0.4 ? [0.2, 0.42, 0.26] : undefined, r() < 0.75);
}
export function icicles(b: WorldBuilder, f: Frame, x0: number, x1: number, y: number, z: number, n: number, r: () => number = b.r): void {
  for (let i = 0; i < n; i++) {
    const h = 0.1 + r() * r() * 0.55;
    b.lathe(
      f,
      'chrome',
      x0 + (x1 - x0) * ((i + r() * 0.8) / n),
      z + (r() - 0.5) * 0.05,
      [
        [0.002, -h],
        [0.011, -h * 0.5],
        [0.022, 0],
      ],
      5,
      [0.62, 0.72, 0.8],
      0,
      6.2832,
      y,
    );
  }
}
/**
 * Begehbarer Milchladen «МОЛОКО»: Verkaufsraum mit Theke, Bedienseite mit Schrank als Versteck, kleines Lager, Hinterausgang.
 * +z ist die Strassenseite. Liefert den Rahmen der Rueckwand (aussen), an der das Plakat haengt.
 */
export function milkShop(b: WorldBuilder, x: number, z: number, yaw: number): { K: Frame; f: Frame; zone: number } {
  const w = 6.4,
    d = 4.8,
    y0 = 0.12,
    tint: RGB = [0.78, 0.92, 1.0],
    H = hall(b, x, z, yaw, {
      w,
      d,
      h: 3.05,
      mat: 'sheet',
      tint,
      name: 'Milchladen',
      plinth: 0.42,
      plinthMat: 'rough',
      front: [
        { x: -2.2, y: y0 - 0.02, w: 1.16, h: 2.16, k: 'hole' },
        { x: -0.1, y: 1.0, w: 2.1, h: 1.15, k: 'hole' },
      ],
      left: [{ x: 1.0, y: 1.0, w: 1.4, h: 1.15, k: 'hole' }],
      back: [{ x: -2.32, y: y0 - 0.02, w: 1.12, h: 2.12, k: 'hole' }],
      rooms: [
        { x0: -3.02, x1: 1.35, z0: -2.22, z1: 2.22, h: 2.68, wall: 'tileW', floor: 'tile', tint: [0.86, 0.88, 0.86], dado: [1, 1, 1] },
        { x0: 1.58, x1: 3.02, z0: -2.22, z1: 2.22, h: 2.68, wall: 'wallQ', floor: 'concF', dado: [0.72, 0.56, 0.34] },
      ],
      gaps: [
        { x0: -2.76, x1: -1.64, z0: 2.22, z1: 2.4, h: 2.12, door: 'wood' },
        { x0: -1.15, x1: 0.95, z0: 2.22, z1: 2.4, h: 2.1 },
        { x0: -3.2, x1: -3.02, z0: 0.3, z1: 1.7, h: 2.1 },
        { x0: 1.35, x1: 1.58, z0: -1.85, z1: -0.7, h: 2.1, door: 'wood' },
        { x0: 1.78, x1: 2.86, z0: -2.4, z1: -2.22, h: 2.1, door: 'steel' },
      ],
      plan: { y: y0, lamps: false },
    }),
    f = H.f,
    F = H.F,
    r = rng(4711);
  // --- Fenster: Bruestung, beschlagenes Glas, Eis in den Ecken. Man sieht hindurch, in beide Richtungen
  const pane = (g: Frame, w0: number, back: number): void => {
    b.solid(g, 0, back / 2, w0, 0.18, 0, 1.0);
    b.solid(g, 0, back / 2, w0, 0.18, 1.0, 2.3, { see: true });
    b.box(g, 'enamel', 0, 0.98, 0.05, w0 + 0.2, 0.05, 0.2, { tint: [0.66, 0.66, 0.62] });
    for (const q of [-1, -0.33, 0.33, 1])
      b.box(g, 'enamel', (q * (w0 - 0.06)) / 2, 1.57, -0.04, 0.06, 1.16, 0.08, { tint: [0.62, 0.63, 0.6] });
    for (const q of [1.03, 2.12]) b.box(g, 'enamel', 0, q, -0.04, w0, 0.06, 0.08, { tint: [0.62, 0.63, 0.6] });
    b.box(g, 'glass', 0, 1.57, -0.05, w0, 1.1, 0.008, { tint: [0.34, 0.42, 0.47] });
    b.box(g, 'glass', 0, 1.24, -0.055, w0, 0.44, 0.006, { tint: [0.4, 0.45, 0.48], skip: 'k' });
    b.box(g, 'glass', 0, 1.13, -0.058, w0, 0.22, 0.004, { tint: [0.5, 0.55, 0.6], skip: 'k' });
    b.within(H.zone, () => {
      b.box(g, 'tileW', 0, 0.55, back - 0.005, w0, 0.9, 0.02, { tint: [0.8, 0.82, 0.8] });
      b.box(g, 'enamel', 0, 1.01, back / 2, w0, 0.04, 0.2, { tint: [0.7, 0.7, 0.67] });
    });
  };
  pane(F.sub(-0.1, 0, 0), 2.1, -0.18);
  pane(H.L.sub(1.0, 0, 0), 1.4, -0.18);
  b.within(H.zone, () => {
    b.box(f, 'tileW', -0.1, 2.17 + y0, 2.31, 2.1, 0.06, 0.18, { tint: [0.8, 0.8, 0.78] });
  });
  // --- Aussen: Vordach, Leuchtschrift, Preistafel, verwitterte Verkleidung, Kisten
  b.box(F, 'corr', -0.6, 2.62, 0.55, 5.0, 0.06, 1.2, { tint: [0.46, 0.5, 0.52], rx: 0.1 });
  b.box(F, 'enamel', -0.6, 2.58, 1.14, 5.02, 0.16, 0.05, { tint: [0.24, 0.42, 0.55] });
  for (const q of [-3.0, 1.8]) b.box(F, 'metal', q, 2.42, 0.5, 0.04, 0.04, 1.1, { tint: [0.2, 0.21, 0.22], rx: -0.35 });
  icicles(b, F, -3.0, 1.8, 2.52, 1.14, 26, r);
  b.sign(F, 'МОЛОКО', 'neon', -0.5, 3.02, 0.14, 3.6, 0.62);
  b.box(F, 'metal', -0.5, 2.74, 0.1, 3.8, 0.05, 0.08, { tint: [0.15, 0.16, 0.17] });
  b.lamp(F, -0.6, 2.42, 0.8, [1, 0.76, 0.48], 11, 10, { group: 'flick' });
  b.box(F, 'glow', -0.6, 2.53, 0.72, 0.7, 0.04, 0.09, { tint: [1, 0.78, 0.5] });
  b.sign(F, 'prices', 'prices', 1.72, 1.62, 0.02, 0.72, 1.0);
  b.sign(F, 'ПОНЕДЕЛЬНИК — ВЫХОДНОЙ', 'paper', -1.42, 1.72, 0.022, 0.3, 0.2);
  b.sign(F, 'МОЛОКО — ДЕТЯМ!', 'slogan', 2.62, 1.75, 0.02, 0.9, 0.42);
  for (let i = 0; i < 11; i++)
    b.box(F, 'mpaint', -3.08 + i * 0.62, 0.72, 0.006, 0.018, 0.6, 0.014, { tint: [tint[0] * 0.5, tint[1] * 0.5, tint[2] * 0.5] });
  bottleCrate(b, F, 2.35, 0, 0.42, 0.1, 0.5, r);
  bottleCrate(b, F, 2.38, 0.24, 0.4, -0.12, 0.35, r);
  bottleCrate(b, F, 2.88, 0, 0.36, 0.3, 0.2, r);
  b.solid(F, 2.6, 0.4, 1.0, 0.5, 0, 0.5, { see: true });
  b.box(F, 'concrete', -2.2, 0.03, 0.6, 1.7, 0.1, 1.1, { tint: [0.6, 0.6, 0.58] });
  b.walk(F, -2.2, 0.6, 1.7, 1.1, 0.08, 0.08, 'concrete');
  b.spot('radio', f, 0.95, 1.4, -0.1);
  const K = H.B;
  b.box(K, 'metal', 2.32 - 4.64, 2.36, 0.3, 1.4, 0.05, 0.6, { tint: [0.4, 0.42, 0.42], rx: 0.12 });
  for (const s of [1.5, 1.9]) b.prop('metal_jug', K, s, 0, 0.32, s * 3);
  b.prop('wooden_crate_01', K, -0.7, 0, 0.42, 0.3, { s: 0.9 });
  // Eine Milchkiste steht halb vor der Hintertuer und laesst sich wegruecken
  const g = b.device('push', K, -1.4, 0.47, 0.6, 0);
  b.devices[g].box = [
    b.solid(K, -1.4, 0.42, 0.5, 0.5, 0, 0.44, { see: true }),
    b.solid(K, -1.4, 0.42 + 0.75, 0.5, 0.5, 0, 0.44, { see: true }),
  ];
  // --- Innen
  b.within(H.zone, () => {
    const st: RGB = [0.62, 0.72, 0.76],
      wd: RGB = [0.6, 0.5, 0.38];
    // Theke mit Marmorplatte, Kasse, Waage, Kuehlvitrine
    b.box(f, 'enamel', -0.1, y0 + 0.47, -0.05, 2.9, 0.94, 0.5, { tint: st });
    b.box(f, 'marble', -0.1, y0 + 0.97, -0.03, 3.0, 0.06, 0.62, { tint: [0.86, 0.86, 0.84] });
    for (let i = 0; i < 7; i++) b.box(f, 'enamel', -1.4 + i * 0.44, y0 + 0.47, 0.205, 0.03, 0.8, 0.012, { tint: [0.36, 0.46, 0.5] });
    b.solid(f, -0.1, -0.05, 2.96, 0.56, 0, 1.12, { see: true });
    // Klappe am Thekenende: hochgeklappt ist der Durchgang breiter
    const k = b.device('hatch', f, -1.82, y0 + 1.08, 0.2, 0);
    b.devices[k].box = [b.solid(f, -1.82, -0.03, 0.46, 0.5, 0.8, 1.14, { see: true }), -1];
    // Fuer das Wegenetz zaehlt sie nicht: daneben bleibt ein Meter frei. Die Sitzung schaltet sie ein
    b.col.boxes[b.devices[k].box![0]].on = false;
    b.prop('CashRegister_01', f, -1.05, y0 + 1.0, -0.08, Math.PI, { tint: [0.42, 0.41, 0.38] });
    b.box(f, 'enamel', -0.3, y0 + 1.1, -0.05, 0.26, 0.2, 0.24, { tint: [0.2, 0.25, 0.22] });
    b.lathe(
      f.sub(-0.3, y0 + 1.34, -0.05, 0),
      'enamel',
      0,
      0,
      [
        [0.001, -0.12],
        [0.13, -0.1],
        [0.13, 0.1],
        [0.001, 0.12],
      ],
      14,
      [0.34, 0.34, 0.32],
    );
    b.box(f, 'chrome', -0.62, y0 + 1.04, -0.05, 0.26, 0.02, 0.24, { tint: [0.6, 0.62, 0.62] });
    b.box(f, 'enamel', 0.78, y0 + 1.06, -0.05, 0.95, 0.12, 0.5, { tint: [0.4, 0.44, 0.45] });
    b.box(f, 'glass', 0.78, y0 + 1.3, -0.05, 0.95, 0.38, 0.5, { tint: [0.7, 0.8, 0.84] });
    b.box(f, 'chrome', 0.78, y0 + 1.5, -0.05, 0.99, 0.025, 0.54, { tint: [0.6, 0.62, 0.62] });
    for (let i = 0; i < 7; i++)
      bottle(b, f, 0.4 + i * 0.125, y0 + 1.12, -0.02 + (i % 2) * 0.1 - 0.08, i % 3 ? undefined : [0.6, 0.16, 0.12]);
    for (let i = 0; i < 3; i++) b.box(f, 'enamel', 0.45 + i * 0.3, y0 + 1.145, 0.13, 0.13, 0.05, 0.08, { tint: [0.86, 0.8, 0.6], ry: r() });
    // Regale hinter der Theke
    for (const y of [0.55, 1.05, 1.55]) {
      b.box(f, 'wood', -1.75, y0 + y, -2.06, 1.5, 0.035, 0.3, { tint: wd });
      for (let i = 0; i < 9; i++)
        if (r() < 0.62)
          bottle(b, f, -2.4 + i * 0.16, y0 + y + 0.018, -2.08 + r() * 0.06, r() < 0.3 ? [0.2, 0.42, 0.26] : undefined, r() < 0.8);
    }
    for (const x1 of [-2.5, -1.0]) b.box(f, 'wood', x1, y0 + 0.85, -2.06, 0.04, 1.7, 0.3, { tint: wd });
    b.solid(f, -1.75, -2.06, 1.54, 0.32, 0, 1.8, { see: true });
    b.prop('russian_food_cans_01', f, -1.5, y0 + 1.07, -2.05, 0.3, { s: 1 });
    // Kuehlschrank «ЗИЛ» mit runder Schulter
    b.box(f, 'enamel', -0.42, y0 + 0.72, -1.93, 0.66, 1.36, 0.56, { tint: [0.84, 0.85, 0.82] });
    b.box(f, 'enamel', -0.42, y0 + 1.43, -1.93, 0.58, 0.08, 0.5, { tint: [0.84, 0.85, 0.82] });
    b.box(f, 'chrome', -0.18, y0 + 0.98, -1.63, 0.03, 0.3, 0.04, { tint: [0.6, 0.6, 0.58] });
    b.solid(f, -0.42, -1.93, 0.68, 0.58, 0, 1.6);
    b.locker(f, 0.82, y0, -1.9, 0);
    // Waende: Kalender 1976, Preisliste, Zettel, Uhr
    b.sign(f, '1976', 'calendar', -3.005, y0 + 1.62, -0.95, 0.42, 0.62, Math.PI / 2);
    b.sign(f, 'prices', 'prices', -1.95, y0 + 2.12, -2.205, 0.9, 0.56);
    b.sign(f, 'ТАРУ НЕ ПРИНИМАЕМ', 'paper', 1.34, y0 + 1.6, 1.2, 0.36, 0.24, -Math.PI / 2);
    b.sign(f, 'СМЕТАНЫ НЕТ', 'paper', 1.34, y0 + 1.32, 1.56, 0.3, 0.2, -Math.PI / 2);
    b.sign(f, 'ЖАЛОБНАЯ КНИГА У ЗАВЕДУЮЩЕЙ', 'paper', -3.005, y0 + 1.5, -1.6, 0.34, 0.24, Math.PI / 2);
    b.prop('wall_clock', f, 1.33, y0 + 2.05, 0.4, -Math.PI / 2);
    // Kannen und Kisten im Kundenraum
    for (const [x1, z1] of [
      [1.0, 1.85],
      [0.62, 1.95],
      [1.05, 1.45],
    ])
      b.prop('metal_jug', f, x1, y0, z1, x1 * 5);
    b.solid(f, 0.92, 1.78, 0.75, 0.8, 0, 0.6, { see: true });
    // Lager
    for (let i = 0; i < 4; i++) bottleCrate(b, f, 2.72, y0 + i * 0.24, 1.86 - (i % 2) * 0.03, Math.PI / 2 + (i % 2) * 0.08, 0.7, r);
    for (let i = 0; i < 2; i++) bottleCrate(b, f, 2.72, y0 + i * 0.24, 1.32, Math.PI / 2 - 0.05, 0.4, r);
    b.solid(f, 2.72, 1.6, 0.4, 1.1, 0, 0.95, { see: true });
    b.prop('metal_jug', f, 1.85, y0, 1.95, 1);
    b.prop('metal_jug', f, 1.85, y0, 1.6, 2.4);
    b.box(f, 'wood', 1.72, y0 + 1.5, 0.75, 0.26, 0.03, 1.5, { tint: wd });
    b.prop('russian_food_cans_01', f, 1.72, y0 + 1.52, 0.7, 1.6);
    b.prop('rusted_spade_01', f, 2.92, y0, -0.35, 1.2);
    // Flackernde Kugelleuchte ueber der Theke, schwaches Licht im Lager
    ceilingLamp(b, f, -0.6, y0 + 2.68, 0.55, [1, 0.84, 0.6], 4.6, 0.32);
    b.lamps[b.lamps.length - 1].group = 'flick';
    ceilingLamp(b, f, 2.3, y0 + 2.68, 0.2, [1, 0.7, 0.4], 3, 0.2);
  });
  return { K, f, zone: H.zone };
}

// ---------------------------------------------------------------- Strassenmoebel
/** Blauer Briefkasten «ПОЧТА» am Pfosten. */
export function mailbox(b: WorldBuilder, f: Frame): void {
  b.box(f, 'metal', 0, 0.55, 0, 0.06, 1.1, 0.06, { tint: [0.2, 0.22, 0.24] });
  const c: RGB = [0.035, 0.085, 0.2];
  b.box(f, 'enamel', 0, 1.22, 0, 0.4, 0.44, 0.24, { tint: c });
  // Gewoelbter Deckel mit Regenkante, Rueckwand mit Halterung
  for (const [y, w, d] of [
    [1.455, 0.4, 0.24],
    [1.485, 0.36, 0.21],
    [1.51, 0.28, 0.16],
  ])
    b.box(f, 'enamel', 0, y, 0, w, 0.03, d, { tint: c });
  b.box(f, 'enamel', 0, 1.44, 0.02, 0.44, 0.02, 0.3, { tint: [0.05, 0.11, 0.25] });
  for (const y of [1.08, 1.34]) b.box(f, 'metal', 0, y, -0.13, 0.46, 0.04, 0.02, { tint: [0.14, 0.15, 0.17] });
  b.box(f, 'flat', 0, 1.39, 0.124, 0.26, 0.022, 0.01, { tint: [0.01, 0.01, 0.01] });
  b.box(f, 'enamel', 0, 1.13, 0.123, 0.2, 0.11, 0.008, { tint: [0.45, 0.44, 0.4] });
  b.sign(f, 'ПОЧТА', 'street', 0, 1.27, 0.128, 0.3, 0.1);
  b.solid(f, 0, 0, 0.44, 0.3, 0, 1.6, { see: true });
}
/** Teppichstange und Waescheleine: gefrorene Laken bewegen sich kaum. */
export function laundry(b: WorldBuilder, f: Frame, L = 5, r: () => number = b.r): void {
  for (const s of [-1, 1]) {
    b.cyl(f, 'metal', (s * L) / 2, 0, 0, 0.05, 0.045, 2.25, 7, [0.34, 0.36, 0.36]);
    b.box(f, 'metal', (s * L) / 2, 2.22, 0, 0.05, 0.05, 1.1, { tint: [0.34, 0.36, 0.36] });
    b.solid(f, (s * L) / 2, 0, 0.16, 0.16, 0, 2.3, { see: true });
  }
  const C: RGB[] = [
    [0.72, 0.74, 0.76],
    [0.66, 0.68, 0.72],
    [0.5, 0.34, 0.32],
    [0.4, 0.46, 0.56],
    [0.68, 0.64, 0.54],
  ];
  for (const z of [-0.45, 0.45]) {
    b.box(f, 'flat', 0, 2.2, z, L, 0.012, 0.012, { tint: [0.1, 0.1, 0.1] });
    let x = -L / 2 + 0.35;
    while (x < L / 2 - 0.6) {
      const w = 0.45 + r() * 0.9,
        h = w > 0.9 ? 1.25 : 0.55 + r() * 0.4;
      if (r() < 0.62) b.box(f, 'cloth', x + w / 2, 2.19 - h / 2, z, w, h, 0.02, { tint: C[Math.floor(r() * 5)], rx: (r() - 0.5) * 0.08 });
      x += w + 0.12 + r() * 0.4;
    }
  }
}
/** Brotwagen: Lastwagen mit Kastenaufbau «ХЛЕБ». */
export function breadVan(b: WorldBuilder, x: number, z: number, yaw: number): void {
  truck(b, x, z, yaw, [0.42, 0.36, 0.26]);
  const f = b.frame(x, z, yaw, b.baseH(x, z));
  b.box(f, 'enamel', -1.8, 2.45, 0, 4.05, 1.75, 2.28, { tint: [0.55, 0.46, 0.32] });
  b.box(f, 'enamel', -1.8, 2.5, 0, 4.08, 0.22, 2.31, { tint: [0.5, 0.14, 0.09] });
  for (const s of [-1, 1]) b.sign(f, 'ХЛЕБ', 'slogan', -1.8, 2.92, s * 1.165, 2.1, 0.62, s > 0 ? 0 : Math.PI);
  b.solid(f, -1.8, 0, 4.1, 2.3, 0, 3.3);
}
/** Reifen- oder Fussspuren als eingedrueckter, dunklerer Schnee; folgen dem Gelaende. */
export function tracks(b: WorldBuilder, pts: [number, number][], kind: 'tyre' | 'feet', r: () => number = b.r): void {
  const f0 = new Frame(0, 0, 0, 0),
    H = (x: number, z: number): number => b.col.height(x, z);
  let k = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i],
      [bx, bz] = pts[i + 1],
      L = Math.hypot(bx - ax, bz - az),
      dx = (bx - ax) / L,
      dz = (bz - az) / L,
      n = kind === 'tyre' ? Math.ceil(L / 1.25) : Math.ceil(L / 0.62);
    for (let j = 0; j < n; j++) {
      const u = (j / n) * L,
        v = kind === 'tyre' ? ((j + 1) / n) * L : u + 0.27;
      for (const s of kind === 'tyre' ? [-0.72, 0.72] : [k++ % 2 ? 0.1 : -0.1]) {
        const w = kind === 'tyre' ? 0.05 + r() * 0.05 : 0.055,
          o = s + Math.sin(u * 0.21 + i) * 0.25 * (kind === 'tyre' ? 1 : 0.6) + (kind === 'feet' ? (r() - 0.5) * 0.05 : 0),
          o2 = s + Math.sin(v * 0.21 + i) * 0.25 * (kind === 'tyre' ? 1 : 0.6),
          P = (t: number, q: number): [number, number, number] => {
            const x = ax + dx * t - dz * q,
              z = az + dz * t + dx * q;
            return [x, H(x, z) + 0.014, z];
          },
          c: RGB = kind === 'tyre' ? [0.07 + r() * 0.05, 0.08 + r() * 0.05, 0.105 + r() * 0.05] : [0.34, 0.39, 0.48];
        // Festgefahrener Schnee ist nie durchgehend
        if (kind === 'tyre' && r() < 0.42) continue;
        b.quad(f0, 'snow', P(u, o + w), P(v, o2 + w), P(v, o2 - w), P(u, o - w), { tint: c });
      }
    }
  }
}

export interface Dress {
  /** Eigene Aufschriften fuer Zeitungsstand und Tafeln */ news?: number;
  mail?: number;
  speakers?: number;
  laundry?: number;
  props?: [string, number, [number, number, number]][];
  snow?: boolean;
}
const seg = (x: number, z: number, a: [number, number], c: [number, number]): number => {
  const vx = c[0] - a[0],
    vz = c[1] - a[1],
    t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz || 1)));
  return Math.hypot(x - a[0] - vx * t, z - a[1] - vz * t);
};
/**
 * Kleinteile einer bewohnten Stadt, automatisch neben die Wege gesetzt. Laeuft nach dem Gelaende und vor dem Wegenetz; haelt
 * Abstand zu Plakaten, Schraenken, Tueren, Start und Ausgang und laesst jeden Weg frei.
 */
export function dress(b: WorldBuilder, seed: number, o: Dress): void {
  const r = rng(seed ^ 0x6b1),
    done: [number, number][] = [],
    keep = [
      ...b.posters.map((p) => [p.x, p.z, 4.2]),
      ...b.lockers.map((p) => [p.x, p.z, 2.8]),
      ...b.doors.map((p) => [p.x, p.z, 3.6]),
      ...b.batteries.map((p) => [p.x, p.z, 2.2]),
      [b.spawn.x, b.spawn.z, 6],
      [b.exit.x, b.exit.z, 9],
    ];
  const place = (R: number, off: number, far: number, paths: boolean, near?: 'road' | 'path'): Frame | null => {
    for (let i = 0; i < 260; i++) {
      const L = b.paths.filter((p) => (near ? (near === 'road') === (p.kind === 'road') : true)),
        p = L[Math.floor(r() * L.length)];
      if (!p) return null;
      const k = Math.floor(r() * (p.pts.length - 1)),
        a = p.pts[k],
        c = p.pts[k + 1],
        l = Math.hypot(c[0] - a[0], c[1] - a[1]),
        t = r(),
        s = r() < 0.5 ? -1 : 1,
        nx = (-(c[1] - a[1]) / l) * s,
        nz = ((c[0] - a[0]) / l) * s,
        e = p.w / 2 + R + off + r() * far,
        x = a[0] + (c[0] - a[0]) * t + nx * e,
        z = a[1] + (c[1] - a[1]) * t + nz * e,
        g = b.col.ground(x, z, b.baseH(x, z) + 1);
      if (g.zone !== 0 || !b.col.clear(x, z, R + 0.35, g.y, 3).ok) continue;
      if (keep.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + R * 0.5) || done.some((q) => Math.hypot(q[0] - x, q[1] - z) < 9 + R))
        continue;
      if (paths && b.paths.some((q) => q.pts.some((_, m) => m && seg(x, z, q.pts[m - 1], q.pts[m]) < q.w / 2 + R + 0.25))) continue;
      const hs = [0, 1, 2, 3].map((q) => b.col.height(x + Math.cos(q * 1.57) * R, z + Math.sin(q * 1.57) * R));
      if (Math.max(...hs) - Math.min(...hs) > 0.12 + R * 0.12) continue;
      done.push([x, z]);
      return new Frame(x, Math.min(...hs), z, Math.atan2(-nx, -nz));
    }
    return null;
  };
  for (let i = 0; i < (o.news ?? 0); i++) {
    const f = place(1.9, 0.5, 2, true);
    if (f) kiosk(b, f.x, f.z, f.yaw, 'СОЮЗПЕЧАТЬ', [0.46, 0.5, 0.36], f.y);
  }
  for (let i = 0; i < (o.laundry ?? 0); i++) {
    const f = place(2.7, 0.8, 5, true, 'path');
    if (f) laundry(b, f, 4.6, r);
  }
  for (let i = 0; i < (o.mail ?? 0); i++) {
    const f = place(0.4, 0.4, 0.8, true, 'path');
    if (f) mailbox(b, f);
  }
  for (let i = 0; i < (o.speakers ?? 0); i++) {
    const f = place(0.3, 0.6, 1.6, true);
    if (f) loudspeaker(b, f.x, f.z, f.yaw, 5.6, f.y);
  }
  for (const [n, c, box] of o.props ?? [])
    for (let i = 0; i < c; i++) {
      const R = Math.max(box[0], box[1]) / 2,
        f = place(R, 0.7, 2.5, true);
      if (f) b.prop(n, f, 0, 0, 0, (r() - 0.5) * 1.2 + Math.PI / 2, { box });
    }
  if (o.snow) {
    for (const p of b.paths) {
      if (p.kind === 'road') {
        const c: [number, number][] = [];
        p.pts.forEach((q, i) => {
          const a = p.pts[Math.max(0, i - 1)],
            e = p.pts[Math.min(p.pts.length - 1, i + 1)],
            l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1;
          c.push([q[0] - ((e[1] - a[1]) / l) * 1.4, q[1] + ((e[0] - a[0]) / l) * 1.4]);
        });
        tracks(b, c, 'tyre', r);
      } else if (r() < 0.6) tracks(b, p.pts, 'feet', r);
    }
  }
}

/** Abgelegte Nelken: gerade Zahl, wie an Gedenkorten ueblich. Locker nebeneinander, nicht im Strauss. */
export function carnations(b: WorldBuilder, f: Frame, x: number, y: number, z: number, n: number, r: () => number = b.r): void {
  for (let i = 0; i < n; i++) {
    const g = f.sub(x + (i - (n - 1) / 2) * 0.11 + (r() - 0.5) * 0.05, y, z + (r() - 0.5) * 0.1, (r() - 0.5) * 0.7);
    b.box(g, 'flat', 0, 0.012, 0.16, 0.009, 0.009, 0.38, { tint: [0.05, 0.13, 0.05], skip: 'b' });
    b.box(g, 'flat', 0.012, 0.014, 0.16, 0.05, 0.004, 0.03, { tint: [0.06, 0.16, 0.06], skip: 'b', ry: 0.6 });
    b.lathe(
      g,
      'cloth',
      0,
      -0.05,
      [
        [0.012, 0],
        [0.046, 0.022],
        [0.05, 0.036],
        [0.03, 0.054],
        [0.001, 0.05],
      ],
      7,
      i % 5 === 4 ? [0.8, 0.76, 0.72] : [0.62, 0.03, 0.035],
    );
  }
}
/** Flache unregelmaessige Flaeche am Boden (Pfuetze, Schneerest, Schmutz). */
function patch(
  b: WorldBuilder,
  f: Frame,
  m: 'enamel' | 'snow' | 'flat',
  x: number,
  z: number,
  rx: number,
  rz: number,
  y: number,
  tint: RGB,
  r: () => number,
): void {
  const n = 11,
    P: P3[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2,
      k = 0.68 + r() * 0.32;
    P.push([x + Math.cos(a) * rx * k, y, z - Math.sin(a) * rz * k]);
  }
  for (let i = 0; i < n; i++) b.quad(f, m, [x, y, z], P[i], P[(i + 1) % n], P[(i + 1) % n], { tint });
}
/** Gefrorene Pfuetzen: glatte dunkle Flaechen, in denen Lampen und Mosaik als schwacher Schein liegen. */
export function puddles(b: WorldBuilder, f: Frame, L: [number, number, number, number][], y = 0.012, r: () => number = b.r): void {
  for (const [x, z, rx, rz] of L) patch(b, f, 'enamel', x, z, rx, rz, y, [0.035, 0.038, 0.042], r);
}
/** Unregelmaessiger Schneerand entlang einer Kante (lokale x-Laenge). */
export function snowEdge(b: WorldBuilder, f: Frame, x0: number, x1: number, z: number, y = 0.01, w = 0.7, r: () => number = b.r): void {
  for (let x = x0; x < x1;) {
    const L = 0.7 + r() * 1.9;
    if (r() < 0.78) {
      patch(b, f, 'snow', x + L / 2, z + (r() - 0.4) * 0.3, L * 0.62, w * (0.35 + r() * 0.6), y + 0.02, [0.86, 0.88, 0.94], r);
      patch(b, f, 'snow', x + L / 2, z + (r() - 0.5) * 0.2, L * 0.4, w * 0.3, y + 0.05, [0.95, 0.96, 1], r);
    }
    x += L * (0.7 + r() * 0.5);
  }
}
/** Beschaedigte Fugen: gebrochene, leicht gekippte Platten mit dunklen Spalten. */
export function brokenSlabs(b: WorldBuilder, f: Frame, L: [number, number, number][], s = 1.2, r: () => number = b.r): void {
  for (const [x, z, ry] of L) {
    const g = f.sub(x, 0, z, ry);
    b.box(g, 'flat', 0, 0.004, 0, s * 1.08, 0.008, s * 1.08, { tint: [0.03, 0.03, 0.03], skip: 'b' });
    for (const [a, c, w, d] of [
      [-0.27, -0.2, 0.5, 0.56],
      [0.26, -0.27, 0.44, 0.42],
      [-0.22, 0.32, 0.54, 0.32],
      [0.29, 0.22, 0.38, 0.46],
    ])
      if (r() < 0.86)
        b.box(g, 'pavers', a * s, 0.012 + r() * 0.012, c * s, w * s * 0.94, 0.045, d * s * 0.94, {
          tint: [0.62 + r() * 0.2, 0.6 + r() * 0.18, 0.56 + r() * 0.16],
          rx: (r() - 0.5) * 0.05,
          ry: (r() - 0.5) * 0.09,
          skip: 'b',
        });
  }
}
/** Verwittertes Stoffbanner zur Planerfuellung: ausgewaschen, unten ausgefranst, an Oesen gespannt. „|“ trennt zwei Zeilen. */
export function planBanner(b: WorldBuilder, f: Frame, x: number, y: number, z: number, w: number, h: number, text: string): void {
  b.sign(f, text, 'banner', x, y, z, w, h);
  b.box(f, 'metal', x, y + h / 2 + 0.03, z - 0.02, w + 0.3, 0.035, 0.035, { tint: [0.2, 0.2, 0.2] });
  for (let i = 0; i <= 5; i++)
    b.box(f, 'metal', x - w / 2 + (w * i) / 5, y + h / 2 + 0.015, z, 0.03, 0.09, 0.02, { tint: [0.4, 0.4, 0.38] });
}
/** Werktor-Emblem: Medaillon mit Hammer und Sichel im Zahnkranz, auf zwei Stuetzen ueber dem Torbalken. */
export function gateBadge(b: WorldBuilder, f: Frame, x: number, y: number, z: number, s = 1.5): void {
  for (const q of [-1, 1]) b.box(f, 'metal', x + q * s * 0.22, y - s * 0.52, z - 0.03, 0.06, s * 0.3, 0.06, { tint: [0.22, 0.23, 0.23] });
  b.sign(f, 'badge', 'badge', x, y, z + 0.012, s, s);
  b.sign(f, 'badge', 'badge', x, y, z - 0.06, s, s, Math.PI);
}
