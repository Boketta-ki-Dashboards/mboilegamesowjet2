import { Frame, type WorldBuilder } from './builder';
import type { Mat, RGB } from './materials';
import { hall, type HallInfo, type HallOpt } from './kit-building';
import { railing } from './kit-interior';
import { AMBER, SODA } from './kit-props';

/**
 * Omsk im Winter 1976. Vorbilder, die es damals gab: Feuerwache mit Wachturm (1915), Flussbahnhof mit Nadel (1964), Leningrader
 * Bruecke ueber den Irtysch (1959), Dramentheater (1905), Tobolsker Tor der alten Festung (1791), geschnitzte Holzhaeuser. Nach
 * Ansichten vereinfacht. Das Tarsker Tor fehlt mit Absicht: Es war 1959 abgerissen und wurde erst 1991 wieder aufgebaut.
 */
const BRICK: RGB = [0.72, 0.5, 0.42],
  LIME: RGB = [0.95, 0.93, 0.88];

/** Feuerturm: achteckig-rund, nach oben schmaler, offene Laterne mit Umgang und Signalmast. */
export function fireTower(b: WorldBuilder, x: number, z: number, yaw = 0): void {
  const f = b.frame(x, z, yaw),
    H = 21;
  b.flatten(f, 0, 0, 7, 7, 2);
  b.lathe(
    f,
    'brickR',
    0,
    0,
    [
      [3.1, 0],
      [3.1, 1.2],
      [2.8, 1.4],
      [2.5, 8],
      [2.62, 8.1],
      [2.62, 8.5],
      [2.4, 8.6],
      [2.15, H - 2.2],
      [2.3, H - 2],
      [2.9, H - 1.1],
      [2.9, H - 0.7],
      [0.01, H - 0.65],
    ],
    20,
    BRICK,
  );
  for (const a of [0, Math.PI / 4]) b.solid(f.sub(0, 0, 0, a), 0, 0, 5.9, 5.9, -1, 1.5);
  b.solid(f, 0, 0, 4.9, 4.9, -1, H);
  for (const a of [0, 2.1, 4.2]) {
    const g = f.sub(Math.sin(a) * 2.62, 0, Math.cos(a) * 2.62, a);
    for (const y of [3.4, 6.2, 11, 14.2, 17])
      b.box(g, y === 14.2 && !a ? 'winLit' : 'winDark', 0, y, y > 8 ? -0.22 : 0, 0.62, 1.2, 0.16, { uv: 3, skip: 'kb' });
  }
  // Laterne mit Pfosten, Gelaender und Blechhaube
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    b.rod(f, 'metal', Math.sin(a) * 1.7, H + 0.5, Math.cos(a) * 1.7, 0.07, 0.07, 2.4, 6, [0.24, 0.24, 0.24]);
  }
  const ring = (r: number, y: number): [number, number, number][] =>
    Array.from({ length: 17 }, (_, i) => [Math.sin((i / 8) * Math.PI) * r, y, Math.cos((i / 8) * Math.PI) * r]);
  for (const y of [H - 0.1, H + 0.35]) b.tube(f, 'metal', ring(2.7, y), 0.03, 5, [0.2, 0.2, 0.2]);
  b.lathe(
    f,
    'sheet',
    0,
    0,
    [
      [2.1, H + 1.7],
      [1.9, H + 1.85],
      [1.1, H + 2.7],
      [0.3, H + 3.3],
      [0.06, H + 3.4],
      [0.05, H + 7],
      [0.01, H + 7.05],
    ],
    16,
    [0.36, 0.42, 0.4],
  );
  b.lathe(
    f,
    'glow',
    0,
    0,
    [
      [0.001, H + 0.6],
      [0.2, H + 0.8],
      [0.001, H + 1.05],
    ],
    8,
    [1, 0.5, 0.2],
  );
  b.lamp(f, 0, H + 0.6, 0, [1, 0.56, 0.28], 20, 24, { kind: 'accent' });
  b.landmarks.push({ x, z, name: 'КАЛАНЧА' });
}

/** Holzhaus mit geschnitzten Fensterrahmen, Laeden, Schornsteinrauch-Stutzen und Vorbau. `inside` macht es begehbar. */
export function izba(
  b: WorldBuilder,
  x: number,
  z: number,
  yaw: number,
  o: {
    w?: number;
    d?: number;
    tint?: RGB;
    trim?: RGB;
    lit?: number;
    name?: string;
    rooms?: HallOpt['rooms'];
    gaps?: HallOpt['gaps'];
    back?: HallOpt['back'];
  } = {},
): HallInfo {
  const w = o.w ?? 9,
    d = o.d ?? 8,
    h = 3.3,
    trim = o.trim ?? [0.72, 0.82, 0.9],
    in_ = !!o.rooms,
    H = hall(b, x, z, yaw, {
      w,
      d,
      h,
      mat: 'woodG',
      tint: o.tint ?? [0.5, 0.42, 0.35],
      roof: 'gable',
      roofMat: 'corr',
      name: o.name ?? 'Деревянный дом',
      lit: o.lit ?? 0.5,
      plinth: 0.45,
      front: in_ ? [{ x: w / 2 - 1.5, y: 0.08, w: 1.4, h: 2.15, k: 'hole' }] : [],
      back: o.back,
      rooms: o.rooms,
      gaps: o.gaps,
    }),
    win = (F: Frame, q: number): void => {
      const lit = b.r() < (o.lit ?? 0.5);
      b.box(F, lit ? 'winLit' : 'winDark', q, 1.72, 0.02, 0.86, 1.16, 0.03, { uv: 3, skip: 'kb' });
      b.box(F, 'flat', q, 1.72, 0.04, 0.05, 1.16, 0.02, { tint: LIME, skip: 'kb' });
      b.box(F, 'flat', q, 2.02, 0.04, 0.86, 0.05, 0.02, { tint: LIME, skip: 'kb' });
      for (const s of [-1, 1]) {
        b.box(F, 'flat', q + s * 0.53, 1.74, 0.05, 0.16, 1.46, 0.07, { tint: trim, skip: 'k' });
        // Laden, offen an der Wand
        b.box(F, 'woodG', q + s * 0.86, 1.72, 0.04, 0.44, 1.2, 0.05, { tint: [trim[0] * 0.5, trim[1] * 0.55, trim[2] * 0.62], skip: 'k' });
      }
      // Bekroenung: Giebelbrett mit ausgesaegten Zacken
      b.prism(
        F,
        'flat',
        [
          [q - 0.76, 2.46],
          [q + 0.76, 2.46],
          [q + 0.6, 2.62],
          [q + 0.26, 2.66],
          [q, 2.92],
          [q - 0.26, 2.66],
          [q - 0.6, 2.62],
        ],
        0.02,
        0.1,
        { tint: trim },
      );
      for (let i = 0; i < 6; i++) b.box(F, 'flat', q - 0.55 + i * 0.22, 1.03, 0.07, 0.1, 0.16, 0.05, { tint: trim, skip: 'k' });
      b.box(F, 'flat', q, 1.1, 0.08, 1.24, 0.08, 0.14, { tint: trim, skip: 'k' });
    };
  for (const q of in_ ? [-w / 2 + 1.5, -w / 2 + 3.9] : [-w / 2 + 1.4, 0, w / 2 - 1.4]) win(H.F, q);
  win(H.L, 0);
  win(H.R, d > 7 && !in_ ? 1 : 0);
  // Balkenkoepfe an den Ecken und Traufbrett mit Spitzen
  for (const sx of [-1, 1])
    for (let i = 0; i < 9; i++)
      b.box(H.F, 'woodG', (sx * w) / 2, 0.66 + i * 0.3, 0.1, 0.24, 0.22, 0.26, { tint: [0.44, 0.36, 0.3], skip: 'k' });
  for (let i = 0; i < Math.floor(w / 0.3); i++)
    b.box(H.F, 'flat', -w / 2 + 0.15 + i * 0.3, h - 0.02 - (i % 2) * 0.05, 0.14, 0.17, 0.26, 0.03, { tint: trim, skip: 'k' });
  // Schornstein
  const c = H.f.sub(w * 0.18, 0, -d * 0.18);
  b.box(c, 'brickR', 0, h + w * 0.2, 0, 0.56, 2, 0.56, { tint: [0.7, 0.56, 0.5] });
  b.box(c, 'concrete', 0, h + w * 0.2 + 1.02, 0, 0.7, 0.1, 0.7, { tint: [0.5, 0.5, 0.5] });
  return H;
}

/** Eisflaeche: blanke, freigewehte Stellen ueber verschneitem Grund. */
export function ice(b: WorldBuilder, x: number, z: number, rx: number, rz: number, y: number): void {
  const o = new Frame(0, 0, 0, 0),
    n = 18,
    P: [number, number][] = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2,
        k = 0.78 + b.r() * 0.3;
      return [x + Math.cos(a) * rx * k, z + Math.sin(a) * rz * k];
    }),
    pos = [x, y, z],
    nor = [0, 1, 0],
    uv = [x / 3, z / 3],
    idx: number[] = [];
  for (const [a, c] of P) {
    pos.push(a, y, c);
    nor.push(0, 1, 0);
    uv.push(a / 3, c / 3);
  }
  for (let i = 0; i < n; i++) idx.push(0, 1 + ((i + 1) % n), 1 + i);
  b.mesh(o, 'marble', pos, nor, uv, idx, [0.42, 0.56, 0.68]);
}
/** Aufgetuermte Eisschollen; begrenzen die begehbare Flaeche auf dem Fluss. */
export function hummocks(
  b: WorldBuilder,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  y: (x: number, z: number) => number,
  gap = 1.9,
): void {
  const L = Math.hypot(x1 - x0, z1 - z0),
    n = Math.ceil(L / gap);
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      x = x0 + (x1 - x0) * t,
      z = z0 + (z1 - z0) * t;
    for (let k = 0; k < 2; k++) {
      const g = new Frame(x + (b.r() - 0.5) * 0.9, y(x, z), z + (b.r() - 0.5) * 0.9, b.r() * 6.28),
        h = 1.1 + b.r() * 1.2;
      b.box(g, 'marble', 0, h * 0.36, 0, 0.35 + b.r() * 0.5, h, 1.3 + b.r() * 1.1, {
        tint: [0.62, 0.74, 0.84],
        rz: (b.r() - 0.5) * 1.3,
        ry: b.r() * 3,
      });
    }
  }
  const f = new Frame((x0 + x1) / 2, y((x0 + x1) / 2, (z0 + z1) / 2), (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0));
  // Die Schollen liegen bis anderthalb Meter neben der Linie
  b.solid(f, 0, 0, L + 0.6, 2.9, -2, 2.4, { see: true });
  b.mapPolys.push({
    kind: 'fence',
    pts: [
      [x0, z0],
      [x1, z1],
    ],
    w: 1,
  });
}
/** Zelt der Eisangler mit Sitzkiste, Laterne und Loch im Eis. */
export function fishTent(b: WorldBuilder, x: number, z: number, yaw: number, y: number, tint: RGB): void {
  const f = new Frame(x, y, z, yaw);
  for (let i = 0; i < 4; i++) {
    const g = f.sub(0, 0, 0, (i * Math.PI) / 2);
    if (i === 0) {
      // Eingang bleibt offen
      for (const s of [-1, 1]) b.quad(g, 'cloth', [s * 1.25, 0, 1.25], [s * 0.42, 0, 1.25], [s * 0.1, 2, 0.1], [s * 0.1, 2, 0.1], { tint });
      continue;
    }
    b.quad(g, 'cloth', [-1.25, 0, 1.25], [1.25, 0, 1.25], [0.05, 2.05, 0.05], [-0.05, 2.05, 0.05], { tint });
  }
  b.solid(f, 0, -1.05, 2.4, 0.3, 0, 1.3, { see: true });
  for (const s of [-1, 1]) b.solid(f, s * 1.1, -0.1, 0.3, 2, 0, 1.3, { see: true });
  b.disc(new Frame(x, y + 0.02, z, 0), 'flat', 0, 0, 0, 0.01, 0.01, 6, [0, 0, 0]);
  b.rod(f, 'flat', 0, 0.03, 0.1, 0.17, 0.17, 0.02, 14, [0.02, 0.05, 0.08]);
  b.box(f, 'woodD', -0.5, 0.2, -0.5, 0.5, 0.4, 0.34, { tint: [0.5, 0.36, 0.26] });
  b.lamp(f, 0.4, 1, -0.3, AMBER, 5, 8);
  b.lathe(
    f,
    'glow',
    0.4,
    -0.3,
    [
      [0.001, 0.3],
      [0.07, 0.36],
      [0.06, 0.48],
      [0.001, 0.52],
    ],
    8,
    AMBER,
  );
}
/**
 * Strassenbruecke: Auffahrt vom Ufer, Fahrbahn auf Pfeilern, Gelaender, Laternen. `f` schaut flussauswaerts: +z ist die Richtung
 * von der Stadt weg. Unter der Fahrbahn kann man hindurchgehen.
 */
export function bridge(
  b: WorldBuilder,
  f: Frame,
  o: { ramp: number; len: number; w: number; top: number; bed: number; piers: number[]; lamps: number[] },
): void {
  const { ramp, len, w, top, bed } = o,
    C: RGB = [0.58, 0.57, 0.55],
    a = Math.atan2(top, ramp);
  b.box(f, 'asphalt', 0, top / 2 - 0.02, ramp / 2, w, 0.14, Math.hypot(ramp, top) + 0.1, { tint: [0.5, 0.5, 0.52], rx: -a });
  b.walk(f, 0, ramp / 2, w, ramp + 0.06, 0.04, top + 0.06, 'asphalt');
  b.box(f, 'asphalt', 0, top, ramp + len / 2, w, 0.16, len, { tint: [0.5, 0.5, 0.52] });
  b.walk(f, 0, ramp + len / 2, w, len + 0.06, top + 0.08, top + 0.08, 'asphalt');
  b.box(f, 'concrete', 0, top - 0.42, ramp + len / 2, w + 0.7, 0.7, len, { tint: C });
  for (const s of [-1, 1]) {
    b.box(f, 'concrete', (s * (w - 1.6)) / 2, top - 1, ramp + len / 2, 0.5, 0.6, len, { tint: [0.5, 0.49, 0.47] });
    // Bordsteine und Gelaender auf ganzer Laenge, auch an der Rampe
    b.box(f, 'concrete', s * (w / 2 + 0.16), top + 0.2, ramp + len / 2, 0.36, 0.3, len, { tint: C });
    const q = f.sub(s * (w / 2 + 0.16), 0, 0, Math.PI / 2);
    railing(
      b,
      q,
      [
        [-ramp, top + 0.32, 0],
        [-ramp - len, top + 0.32, 0],
      ],
      1,
      0.5,
      false,
    );
    b.solid(f, s * (w / 2 + 0.16), ramp + len / 2, 0.36, len, top - 1.4, top + 1.4, { see: true });
    for (let i = 0; i < 5; i++) {
      const z = (ramp * (i + 0.5)) / 5,
        h = (top * z) / ramp;
      b.box(f, 'graniteW', s * (w / 2 + 0.16), h / 2 + 0.3, z, 0.4, h + 0.9, ramp / 5 + 0.02, { tint: [0.6, 0.6, 0.6] });
    }
    b.solid(f, s * (w / 2 + 0.16), ramp / 2, 0.4, ramp, -2, top + 1.1, { see: true });
  }
  // Widerlager am Ufer, Pfeiler mit Eisbrecher
  b.box(f, 'graniteW', 0, (bed + top) / 2 - 0.4, ramp + 0.5, w + 0.8, top - bed - 0.6, 1, { tint: [0.56, 0.56, 0.56] });
  b.solid(f, 0, ramp + 0.5, w + 0.8, 1, bed - 1, top - 0.6);
  for (const z of o.piers) {
    b.box(f, 'graniteW', 0, (bed + top - 1.3) / 2, z, w - 1, top - 1.3 - bed, 1.6, { tint: [0.56, 0.56, 0.56] });
    b.solid(f, 0, z, w - 1, 1.6, bed - 1, top - 1);
    for (const s of [-1, 1])
      b.rod(f, 'graniteW', (s * (w - 1)) / 2, (bed + top - 1.3) / 2, z, 0.8, 0.8, top - 1.3 - bed, 12, [0.56, 0.56, 0.56]);
  }
  for (const z of o.lamps)
    for (const s of [-1, 1]) {
      const g = f.sub(s * (w / 2 + 0.16), top + 0.3, z, 0);
      b.rod(g, 'metal', 0, 2.2, 0, 0.09, 0.06, 4.4, 8, [0.24, 0.26, 0.27]);
      b.lathe(
        g,
        'glow',
        0,
        0,
        [
          [0.001, 4.3],
          [0.2, 4.45],
          [0.2, 4.7],
          [0.001, 4.85],
        ],
        10,
        SODA,
      );
      b.lamp(g, 0, 4.3, 0, SODA, 20, 17, { kind: 'street', cone: true });
    }
}
/** Tobolsker Tor: gedrungener weisser Torbau mit Rundbogen, 1791. Durchgang entlang der lokalen z-Achse. */
export function tobolskGate(b: WorldBuilder, x: number, z: number, yaw: number): Frame {
  const f = b.frame(x, z, yaw),
    W = 9.4,
    D = 4.6,
    H = 5.2,
    gw = 3;
  b.flatten(f, 0, 0, W + 2, D + 4, 3);
  for (const s of [-1, 1]) {
    b.box(f, 'plaster2', s * (W / 4 + gw / 4), H / 2, 0, W / 2 - gw / 2, H, D, { tint: LIME });
    b.solid(f, s * (W / 4 + gw / 4), 0, W / 2 - gw / 2, D, -1, H);
    for (const q of [-1, 1]) {
      const g = f.sub(0, 0, (q * D) / 2, q > 0 ? 0 : Math.PI);
      b.box(g, 'plaster2', s * 1.95, H / 2, 0.1, 0.55, H, 0.22, { tint: [0.9, 0.87, 0.8], skip: 'k' });
      b.box(g, 'plaster2', s * 4.3, H / 2, 0.1, 0.6, H, 0.22, { tint: [0.9, 0.87, 0.8], skip: 'k' });
      b.box(g, 'winDark', s * 3.1, 2.5, 0.02, 0.8, 1.3, 0.04, { uv: 3, skip: 'kb' });
    }
  }
  // Bogen aus Keilen ueber der Durchfahrt
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * ((i + 0.5) / 7),
      cx = Math.cos(a) * (gw / 2 + 0.25),
      cy = 2.7 + Math.sin(a) * (gw / 2 + 0.25);
    b.box(f, 'plaster2', cx, cy, 0, 0.86, 0.6, D, { tint: LIME, rz: a - Math.PI / 2 });
  }
  b.box(f, 'plaster2', 0, H - 0.35, 0, gw + 0.4, 0.9, D, { tint: LIME });
  b.box(f, 'plaster2', 0, H + 0.14, 0, W + 0.5, 0.3, D + 0.5, { tint: [0.9, 0.87, 0.8] });
  b.prism(
    f,
    'sheet',
    [
      [-W / 2 - 0.3, H + 0.3],
      [W / 2 + 0.3, H + 0.3],
      [0, H + 2.3],
    ],
    -D / 2 - 0.2,
    D / 2 + 0.2,
    { tint: [0.42, 0.34, 0.3] },
  );
  b.solid(f, 0, 0, gw, D, 4.3, H + 1);
  b.roofMask(f, 0, 0, W, D, H);
  for (const q of [-1, 1]) b.lamp(f, 0, 3.4, q * (D / 2 + 0.9), AMBER, 9, 11);
  b.mapRect('building', f, -3.1, 0, 3.2, D);
  b.mapRect('building', f, 3.1, 0, 3.2, D);
  b.landmarks.push({ x, z, name: 'ВОРОТА' });
  return f;
}
/** Nadel des Flussbahnhofs: schlanker Stahlmast mit Stern und Ruderrad */
export function spire(b: WorldBuilder, f: Frame, y: number, h = 15): void {
  b.box(f, 'concrete', 0, y + 0.8, 0, 2.6, 1.6, 2.6, { tint: [0.7, 0.7, 0.68] });
  b.rod(f, 'metal', 0, y + 1.6 + h / 2, 0, 0.3, 0.05, h, 8, [0.7, 0.72, 0.74]);
  for (const s of [-1, 1]) b.rod(f, 'metal', s * 0.42, y + 1.6 + h * 0.28, 0, 0.1, 0.03, h * 0.56, 6, [0.6, 0.62, 0.64]);
  b.star(f, 'glow', 0, y + 1.9 + h, 0, 0.55, 0.12, [1, 0.24, 0.16]);
  for (let i = 0; i < 2; i++)
    b.disc(f.sub(0, y + 3.4, 0.35 + i * 0.01, 0), 'metal', 0, 0, 0, 0.9 - i * 0.18, 0.05, 20, i ? [0.2, 0.3, 0.4] : [0.66, 0.68, 0.7]);
  b.lamp(f, 0, y + 1.9 + h, 0.6, [1, 0.3, 0.2], 9, 16, { kind: 'accent' });
}
/** Gefluegelter Genius auf dem Dachfirst des Dramentheaters */
export function genius(b: WorldBuilder, f: Frame, y: number, s = 1): void {
  const M: Mat = 'bronze',
    T: RGB = [0.44, 0.5, 0.44];
  b.lathe(
    f,
    M,
    0,
    0,
    [
      [0.5 * s, y],
      [0.42 * s, y + 0.5 * s],
      [0.24 * s, y + 1.1 * s],
      [0.3 * s, y + 1.6 * s],
      [0.12 * s, y + 1.9 * s],
      [0.17 * s, y + 2.1 * s],
      [0.01, y + 2.34 * s],
    ],
    10,
    T,
  );
  for (const q of [-1, 1]) {
    b.prism(
      f,
      M,
      [
        [q * 0.2 * s, y + 1.3 * s],
        [q * 0.5 * s, y + 2.3 * s],
        [q * 1.3 * s, y + 2.9 * s],
        [q * 1.05 * s, y + 1.9 * s],
        [q * 0.5 * s, y + 1.1 * s],
      ],
      -0.28 * s,
      -0.16 * s,
      { tint: T },
    );
    b.tube(
      f,
      M,
      [
        [q * 0.24 * s, y + 1.6 * s, 0],
        [q * 0.5 * s, y + (q > 0 ? 2 : 1.3) * s, 0.2 * s],
        [q * 0.44 * s, y + (q > 0 ? 2.6 : 1.1) * s, 0.45 * s],
      ],
      0.07 * s,
      6,
      T,
    );
  }
}
