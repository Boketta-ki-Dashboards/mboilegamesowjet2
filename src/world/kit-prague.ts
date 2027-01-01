import { Frame, type WorldBuilder } from './builder';
import type { RGB } from './materials';
import { farBox, lampDot } from './kit-far';

/** Bausteine fuer Prag: Fernsilhouetten, Oberleitung, Laubengang, Plakatsaeule. */
const tri = (b: WorldBuilder, f: Frame, x: number, y: number, w: number, h: number, z: number, haze: number): void => {
  // Spitzdach aus zwei Flaechen, nur von vorn zu sehen
  b.quad(f, 'far', [x - w / 2, y, z], [x + w / 2, y, z], [x + 0.05, y + h, z], [x - 0.05, y + h, z], { tint: [haze, 0, 0] });
};
/** Burg mit Dom ueber der Stadt: langer Riegel, drei spitze Tuerme. Vorderseite zur Stadt. */
export function farCastle(b: WorldBuilder, x: number, z: number, yaw: number, y: number, haze = 0.42, k = 1): void {
  const f = new Frame(x, y, z, yaw),
    B = (px: number, py: number, w: number, h: number, d = 6, l = 0): void => farBox(b, f, px * k, py * k, w * k, h * k, d, haze, l);
  // Palastreihe mit Dachkante
  B(-34, -12, 26, 24);
  B(-8, -12, 30, 23);
  B(24, -12, 34, 22);
  B(50, -12, 20, 19);
  for (const [px, w, py] of [
    [-34, 26, 12],
    [-8, 30, 11],
    [24, 34, 10],
    [50, 20, 7],
  ])
    b.quad(
      f,
      'far',
      [(px - w / 2 - 0.5) * k, py * k, 1],
      [(px + w / 2 + 0.5) * k, py * k, 1],
      [(px + w / 2 - 3) * k, (py + 3.2) * k, 1],
      [(px - w / 2 + 3) * k, (py + 3.2) * k, 1],
      { tint: [haze, 0, 0] },
    );
  // Dom: Langhaus, Strebewerk, zwei Westtuerme, hoher Suedturm
  B(4, 10, 26, 15, 5);
  tri(b, f, 4 * k, 25 * k, 27 * k, 7 * k, -1, haze);
  for (let i = 0; i < 7; i++) {
    B(-8 + i * 4, 10, 0.7, 17, 5);
    tri(b, f, (-8 + i * 4) * k, 27 * k, 1.2 * k, 3.4 * k, 3, haze);
  }
  for (const px of [-13.5, -9.5]) {
    B(px, 10, 3, 24, 5);
    tri(b, f, px * k, 34 * k, 3.2 * k, 13 * k, 3, haze);
  }
  B(9, 10, 5.6, 27, 6);
  B(9, 37, 4.4, 4, 6);
  tri(b, f, 9 * k, 41 * k, 4.6 * k, 5 * k, 3.5, haze);
  B(9, 45, 1.6, 2.4, 6);
  tri(b, f, 9 * k, 47.4 * k, 1.8 * k, 5 * k, 3.5, haze);
  // Sankt Georg: zwei schlanke Tuerme im Osten
  for (const px of [33, 37]) {
    B(px, 9, 2, 15, 5);
    tri(b, f, px * k, 24 * k, 2.2 * k, 6 * k, 3, haze);
  }
  for (let i = 0; i < 16; i++) lampDot(b, f, (-42 + ((i * 37) % 100)) * k, (-4 + ((i * 7) % 11)) * k, 3.4, haze, 0.5, 1);
}
/** Steinerne Bogenbruecke mit Figuren auf der Bruestung und einem Torturm an jedem Ende. */
export function farStoneBridge(b: WorldBuilder, x0: number, z0: number, x1: number, z1: number, y: number, haze: number, arches = 9): void {
  const L = Math.hypot(x1 - x0, z1 - z0),
    f = new Frame((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0)),
    T: { tint: RGB } = { tint: [haze, 0, 0] };
  b.box(f, 'far', 0, y, 0, L, 1.5, 7, T);
  b.box(f, 'far', 0, y + 1.1, 3.4, L, 0.8, 0.4, T);
  const s = L / arches;
  for (let i = 0; i <= arches; i++) b.box(f, 'far', -L / 2 + i * s, y / 2 - 6, 0, s * 0.24, y + 12, 8.4, T);
  // Boegen: Zwickel aus Stufen statt glatter Rundung, auf die Ferne reicht das
  for (let i = 0; i < arches; i++)
    for (let k = 0; k < 6; k++) {
      const u = (k + 0.5) / 6,
        h = (1 - Math.sqrt(1 - u * u)) * 2.6;
      for (const q of [-1, 1])
        b.box(f, 'far', -L / 2 + (i + 0.5) * s + q * u * s * 0.38, y - 0.7 - h / 2, 0, (s * 0.38) / 6 + 0.05, h + 0.3, 6.6, T);
    }
  for (let i = 0; i < arches * 2; i++) {
    const x = -L / 2 + ((i + 0.5) * L) / (arches * 2);
    // Figurengruppen
    farBox(b, f, x, y + 1.4, 0.9, 1, 0.8, haze);
    farBox(b, f, x, y + 2.3, 0.55 + (i % 3) * 0.2, 1.9 + (i % 2) * 0.5, 0.5, haze);
    if (i % 3 === 1) lampDot(b, f, x + s * 0.24, y + 3.4, 3.6, haze, 0.35, 1);
  }
  for (const q of [-1, 1]) {
    const x = q * (L / 2 + 3);
    farBox(b, f, x, y - 2, 8.5, 17, 8, haze);
    b.quad(f, 'far', [x - 5, y + 15, 4.2], [x + 5, y + 15, 4.2], [x + 1.6, y + 24, 4.2], [x - 1.6, y + 24, 4.2], T);
    for (const e of [-4, 4]) {
      farBox(b, f, x + e, y + 15, 1.1, 3, 1.1, haze);
      tri(b, f, x + e, y + 18, 1.3, 3.6, 4.4, haze);
    }
  }
}
/** Oberleitung: Masten am Rand, Querdraht, Fahrdraht ueber jedem Gleis. */
export function tramWires(b: WorldBuilder, x0: number, x1: number, z: [number, number], edge: [number, number], step = 24): void {
  const DK: RGB = [0.09, 0.09, 0.1];
  for (let x = x0 + 4; x <= x1 - 2; x += step) {
    const o = b.frame(x, 0, 0, 0);
    for (const e of edge) {
      const f = b.frame(x, e, 0);
      b.cyl(f, 'metal', 0, 0, 0, 0.11, 0.08, 7.2, 9, [0.24, 0.27, 0.25]);
      b.rod(f, 'metal', 0, 0.35, 0, 0.17, 0.15, 0.7, 9, [0.24, 0.27, 0.25]);
      b.solid(f, 0, 0, 0.26, 0.26, 0, 6, { see: true });
    }
    b.tube(
      o,
      'flat',
      [
        [0, 6.9, edge[0]],
        [0, 6.15, (edge[0] + edge[1]) / 2],
        [0, 6.9, edge[1]],
      ],
      0.014,
      4,
      DK,
    );
  }
  for (const q of z)
    b.tube(
      b.frame(0, q, 0, 0),
      'flat',
      [
        [x0 - 20, 5.75, 0],
        [(x0 + x1) / 2, 5.7, 0],
        [x1 + 20, 5.75, 0],
      ],
      0.012,
      4,
      DK,
    );
}
/** Runde Plakatsaeule mit Haube */
export function column(b: WorldBuilder, x: number, z: number, texts: [string, string, string]): void {
  const f = b.frame(x, z, 0);
  b.cyl(f, 'concrete', 0, 0, 0, 0.72, 0.72, 0.35, 22, [0.5, 0.5, 0.47]);
  b.cyl(f, 'flat', 0, 0.35, 0, 0.64, 0.64, 2.5, 22, [0.62, 0.56, 0.44]);
  b.cyl(f, 'mgreen', 0, 2.85, 0, 0.76, 0.7, 0.18, 22, [0.3, 0.4, 0.34]);
  b.cyl(f, 'mgreen', 0, 3.03, 0, 0.7, 0.1, 0.5, 22, [0.3, 0.4, 0.34]);
  texts.forEach((t, i) => b.sign(f.sub(0, 0, 0, (i * Math.PI * 2) / 3), t, 'paper', 0, 1.6, 0.655, 0.86, 1.5));
  b.solid(f, 0, 0, 1.35, 1.35, 0, 3);
}
/** Laubengang: Rundbogen auf Pfeilern vor der Fassade */
export function arcade(b: WorldBuilder, f: Frame, w: number, n: number, dep: number, tint: RGB): void {
  const s = w / n,
    H = 3.3;
  for (let i = 0; i <= n; i++) {
    const x = -w / 2 + i * s;
    b.box(f, 'plaster2', x, H / 2, dep, 0.62, H, 0.62, { tint });
    b.box(f, 'stone', x, 0.22, dep, 0.74, 0.44, 0.74, { tint: [0.55, 0.52, 0.46] });
    b.solid(f, x, dep, 0.62, 0.62, 0, H);
  }
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * s,
      r = (s - 0.62) / 2;
    for (let k = 0; k < 8; k++) {
      const u0 = k / 8,
        u1 = (k + 1) / 8,
        y0 = H - 0.75 * r * (1 - Math.sqrt(1 - u0 * u0)) * 1.25,
        y1 = H - 0.75 * r * (1 - Math.sqrt(Math.max(0, 1 - u1 * u1))) * 1.25;
      for (const q of [-1, 1])
        b.box(
          f,
          'plaster2',
          x + q * r * ((u0 + u1) / 2),
          (H + Math.min(y0, y1)) / 2 + 0.02,
          dep,
          r / 8 + 0.01,
          H - Math.min(y0, y1) + 0.06,
          0.5,
          { tint },
        );
    }
  }
  b.box(f, 'plaster2', 0, H + 0.3, dep / 2 + 0.1, w + 0.7, 0.62, dep + 0.5, { tint });
  b.box(f, 'roof', 0, H + 0.68, dep / 2 + 0.16, w + 1, 0.14, dep + 0.8, { tint: [0.62, 0.32, 0.22], rx: 0.1 });
  b.roofMask(f, 0, dep / 2, w, dep + 0.5, H);
}
