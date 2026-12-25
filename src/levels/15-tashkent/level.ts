import type { LevelDef } from '../types';
import { at } from '../types';
import { block } from '../../world/kit-building';
import { DADO, notice } from '../../world/kit-interior';
import {
  bench,
  busStop,
  car,
  fence,
  kiosk,
  loudspeaker,
  phoneBooth,
  sodaMachine,
  trash,
  truck,
  AMBER,
  WHITEL,
} from '../../world/kit-props';
import { awning, leafTree, pillar, stall } from '../../world/kit-south';
import { baseLight } from '../../world/kit-light';
import { exitGate, farBlock, lampRow, lamps, perimeter } from '../common';
import type { Frame, WorldBuilder } from '../../world/builder';
import type { RGB } from '../../world/materials';
import { night } from './night';
import { Tashkent } from './mission';

const BLUE: RGB = [0.16, 0.36, 0.66],
  CREAM: RGB = [0.86, 0.78, 0.6],
  ROW = [-18, -6, 6, 18];
/** Sonnenschutz vor der Fassade: Gitter aus Rauten, typisch fuer die Stadt nach dem Wiederaufbau. */
function panjara(b: WorldBuilder, f: Frame, x: number, y: number, z: number, w: number, h: number, tint: RGB = CREAM): void {
  const n = Math.round(w / 0.9),
    m = Math.round(h / 0.9),
    a = w / n,
    c = h / m,
    l = Math.hypot(a, c);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++)
      for (const s of [-1, 1])
        b.box(f, 'plaster2', x - w / 2 + (i + 0.5) * a, y + (j + 0.5) * c, z, l, 0.07, 0.09, {
          rz: s * Math.atan2(c, a),
          tint,
          skip: 'lr',
        });
  for (const q of [0, h]) b.box(f, 'plaster2', x, y + q, z, w + 0.1, 0.12, 0.16, { tint });
  for (const q of [-w / 2, w / 2]) b.box(f, 'plaster2', x + q, y + h / 2, z, 0.12, h, 0.16, { tint });
}
/** Kachelband: weisse Sterne auf Blau, als Relief aus kleinen Flaechen. */
function tiles(b: WorldBuilder, f: Frame, x: number, y: number, z: number, w: number, h: number): void {
  b.box(f, 'enamel', x, y, z, w, h, 0.04, { tint: BLUE });
  const n = Math.round(w / h);
  for (let i = 0; i < n; i++) {
    const q = x - w / 2 + ((i + 0.5) * w) / n;
    for (const r of [0, Math.PI / 4]) b.box(f, 'enamel', q, y, z + 0.025, h * 0.46, h * 0.46, 0.012, { rz: r, tint: [0.88, 0.88, 0.82] });
    b.box(f, 'enamel', q, y, z + 0.034, h * 0.2, h * 0.2, 0.012, { rz: Math.PI / 4, tint: BLUE });
  }
}
export const level: LevelDef = {
  num: 15,
  id: 'l15',
  slug: '15-tashkent',
  date: '2. Oktober 1976, 00:35',
  seed: 1976151,
  city: { de: 'Taschkent', en: 'Tashkent', ru: 'Ташкент' },
  title: { de: 'Der Markt schließt', en: 'The Market Is Closing', ru: 'Базар закрывается' },
  mechanicText: {
    de: 'Der Markt wird kleiner, solange du darin bist.',
    en: 'The market shrinks while you are inside.',
    ru: 'Базар сжимается, пока ты внутри.',
  },
  intro: {
    de: 'Jemand schlug zweimal auf Blech. Dann war ein Weg weniger da.',
    en: 'Someone rapped twice on tin. Then there was one path less.',
    ru: 'Кто-то дважды ударил по жести. И одним проходом стало меньше.',
  },
  outro: {
    de: 'Der Markt war zu. Nur ein Gitter ging langsam wieder hoch.',
    en: 'The market was shut. Only one shutter slowly rose again.',
    ru: 'Базар был закрыт. Лишь одна решётка медленно поднялась снова.',
  },
  exitText: {
    de: 'Durch das Osttor zum Trolleybus 4!',
    en: 'Through the east gate to trolleybus 4!',
    ru: 'Через восточные ворота к троллейбусу 4!',
  },
  env: {
    fog: [0.088, 0.074, 0.06],
    fogDensity: 0.0135,
    skyTop: [0.022, 0.026, 0.052],
    skyLow: [0.13, 0.1, 0.078],
    hemiSky: [0.5, 0.46, 0.46],
    hemiGround: [0.32, 0.25, 0.17],
    hemi: 0.54,
    moon: [0.86, 0.82, 0.72],
    moonInt: 0.58,
    moonDir: [0.46, 0.66, 0.4],
    weather: 'clear',
    precip: 0,
    wind: [0.4, 0.2],
    wet: 0.05,
    snowCover: 0,
    groundTex: 'gravel_floor',
    roadTex: 'asphalt_02',
    paveTex: 'square_concrete_pavers',
    pathTex: 'concrete_pavers',
    sat: 1.0,
    tint: [1.06, 1.0, 0.92],
    gain: 1.12,
    ambience: 'amb_city',
    echo: 0.4,
    vis: 34,
  },
  civil: 0.6,
  terrain: { half: 60, base: () => 0, drift: 0.05, berm: 0, ground: 'gravel', pathSurf: 'stone', roadSurf: 'asphalt' },
  night,
  mission: (h, n, v, s) => new Tashkent(h, n, v, s),
  build(b) {
    b.path('road', 7, [-56, 46], [49, 46]);
    b.path('road', 8, [57.6, 62], [57.6, -8], [58.4, -24], [66, -42], [84, -56]);
    b.plaza('pave', [-24, 20], [24, 20], [24, 41], [-24, 41]);
    b.plaza('pave', [-26, -20], [26, -20], [26, 16], [-26, 16]);
    b.path('pave', 5, [28, 18], [42, 9], [49, 9]);
    b.path('pave', 4, [28, -2], [39, -4], [40, -18]);
    b.path('pave', 4, [39, -4], [42, 8]);
    b.path('pave', 4, [-46, 40], [-34, 20], [-29, -2]);
    b.path('pave', 3.4, [-29, -2], [-29, -26], [32, -26], [32, -2]);
    // ------------------------------------------------ Ueberdachter Basar
    const M = b.frame(0, -2, 0, 0),
      W = 52,
      D = 36;
    b.mapRect('culture', M, 0, 0, W, D);
    b.label('БОЗОР · БАЗАР', 0, -2, 12);
    // Dach aus fuenf flachen Tonnen, dazwischen Oberlichter
    for (let i = 0; i < 5; i++) {
      const x = -W / 2 + (i + 0.5) * (W / 5),
        w = W / 5;
      for (let k = 0; k < 6; k++) {
        const a = -1 + k / 3,
          c = -1 + (k + 1) / 3,
          y = (q: number): number => 5.4 + 1.5 * Math.sqrt(Math.max(0, 1 - q * q * 0.95));
        b.quad(
          M,
          'corr',
          [x + (a * w) / 2, y(a), D / 2],
          [x + (c * w) / 2, y(c), D / 2],
          [x + (c * w) / 2, y(c), -D / 2],
          [x + (a * w) / 2, y(a), -D / 2],
          { tint: [0.46, 0.44, 0.4] },
        );
        b.quad(
          M,
          'plaster2',
          [x + (a * w) / 2, y(a) - 0.05, -D / 2],
          [x + (c * w) / 2, y(c) - 0.05, -D / 2],
          [x + (c * w) / 2, y(c) - 0.05, D / 2],
          [x + (a * w) / 2, y(a) - 0.05, D / 2],
          { tint: [0.6, 0.56, 0.46] },
        );
      }
      for (const s of [-1, 1]) {
        const f = M.sub(x, 0, (s * D) / 2, s > 0 ? 0 : Math.PI);
        b.prism(
          f,
          'plaster2',
          [
            [-w / 2, 4.6],
            [w / 2, 4.6],
            [w / 2, 5.5],
            [w * 0.3, 6.5],
            [0, 6.9],
            [-w * 0.3, 6.5],
            [-w / 2, 5.5],
          ],
          -0.15,
          0.02,
          { tint: CREAM },
        );
        tiles(b, f, 0, 5.2, 0.06, w - 0.6, 0.6);
      }
    }
    b.roofMask(M, 0, 0, W, D, 5);
    // Seitenwaende mit je einer Oeffnung, die nie geschlossen wird
    for (const s of [-1, 1]) {
      for (const [z0, z1] of [
        [-D / 2, -2.2],
        [2.2, D / 2],
      ] as const) {
        b.box(M, 'plaster2', (s * W) / 2, 2.4, (z0 + z1) / 2, 0.3, 4.8, z1 - z0, { tint: CREAM });
        b.solid(M, (s * W) / 2, (z0 + z1) / 2, 0.3, z1 - z0, 0, 5);
      }
      b.box(M, 'plaster2', (s * W) / 2, 4.1, 0, 0.3, 1.4, 4.4, { tint: CREAM });
      const f = M.sub((s * W) / 2, 0, 0, (s * Math.PI) / 2);
      b.sign(f, 'ВСЕГДА ОТКРЫТО', 'plate', 0, 3.75, 0.17, 2, 0.3);
      tiles(b, f, -9.4, 2.6, 0.17, 7, 0.7);
      tiles(b, f, 9.4, 2.6, 0.17, 7, 0.7);
      panjara(b, f, -9.4, 0.6, 0.2, 7, 1.5);
      panjara(b, f, 9.4, 0.6, 0.2, 7, 1.5);
    }
    // Stirnseiten: vier Tore je Seite mit Rollgittern, dazwischen Mauerpfeiler
    for (const s of [1, -1]) {
      const z = s > 0 ? D / 2 : -D / 2;
      let x0 = -W / 2;
      for (const x of [...ROW, W / 2 + 2.3]) {
        const x1 = x - 2.3;
        b.box(M, 'plaster2', (x0 + x1) / 2, 2.4, z, x1 - x0, 4.8, 0.4, { tint: CREAM });
        b.solid(M, (x0 + x1) / 2, z, x1 - x0, 0.4, 0, 5);
        if (x < W / 2) b.box(M, 'plaster2', x, 3.95, z, 4.6, 1.7, 0.4, { tint: CREAM });
        x0 = x + 2.3;
      }
      for (const x of ROW) {
        b.barrier(M.sub(x, 0, z, 0), 0, 0, 4.6, 0.3, 0, 3);
        const f = M.sub(x, 0, z + s * 0.21, s > 0 ? 0 : Math.PI);
        tiles(b, f, 0, 3.6, 0.02, 4.4, 0.42);
      }
    }
    // Zwischen den Zeilen stehen Staende Ruecken an Ruecken; in der Mitte bleibt ein Quergang
    const cl: RGB[] = [
      [0.62, 0.16, 0.12],
      [0.14, 0.3, 0.5],
      [0.66, 0.48, 0.12],
      [0.16, 0.38, 0.26],
    ];
    for (const [k, x] of [-12, 0, 12].entries())
      for (const [z0, z1] of [
        [-15.4, -3],
        [3, 14.6],
      ] as const) {
        b.box(M, 'woodG', x, 1.2, (z0 + z1) / 2, 0.12, 2.4, z1 - z0, { tint: [0.46, 0.38, 0.28] });
        b.solid(M, x, (z0 + z1) / 2, 0.14, z1 - z0, 0, 2.4);
        for (let z = z0 + 1.6; z < z1 - 0.8; z += 3.1)
          for (const s of [-1, 1]) stall(b, M, x + s * 1.15, z, (s * Math.PI) / 2, cl[(k + Math.round(z) + (s > 0 ? 1 : 0) + 40) % 4], 2.6);
      }
    for (const s of [-1, 1])
      for (const [z0, z1] of [
        [-15.4, -3.4],
        [3.4, 14.6],
      ] as const)
        for (let z = z0 + 1.6; z < z1 - 0.8; z += 3.1) stall(b, M, s * 24.6, z, (-s * Math.PI) / 2, cl[(Math.round(z) + 41) % 4], 2.6);
    for (const x of [-12, 0, 12]) for (const z of [-2.4, 2.4]) pillar(b, M, x, z, 5.4, 0.26, 'plaster2', CREAM);
    // Paketausgabe mitten in jeder Zeile; darueber haengt das Stoffmuster
    ROW.forEach((x, i) => {
      const f = M.sub(x, 0, -8, 0);
      b.box(f, 'woodD', 0, 0.45, -0.3, 1.5, 0.9, 0.7, { tint: [0.56, 0.42, 0.3] });
      b.box(f, 'woodD', 0, 0.92, -0.3, 1.6, 0.05, 0.8, { tint: [0.66, 0.5, 0.36] });
      b.solid(f, 0, -0.3, 1.5, 0.7, 0, 1, { see: true });
      b.use('row' + i, f, 0, 1.2, 0.08, 0);
      b.sign(f, `РЯД ${i + 1}`, 'plate', 0, 0.55, 0.07, 0.8, 0.22);
      for (const z of [-8, 8]) {
        const q = M.sub(x, 0, z, 0);
        b.cyl(q, 'flat', 0, 5.2, 1.2, 0.012, 0.012, 2.2, 4, [0.1, 0.1, 0.1], false);
        b.lathe(
          q,
          'enamel',
          0,
          1.2,
          [
            [0.34, 4.0],
            [0.1, 4.18],
            [0.04, 4.3],
          ],
          12,
          [0.2, 0.28, 0.24],
        );
        b.box(q, 'glow', 0, 3.98, 1.2, 0.18, 0.06, 0.18, { tint: [1, 0.8, 0.5] });
        b.lamp(q, 0, 3.8, 1.2, AMBER, 15, 12, { cone: true, group: i === 2 && z > 0 ? 'flick' : '' });
      }
    });
    for (const [x, z, y] of [
      [-23.4, -16.8, 0],
      [23.4, -16.8, 0],
      [13.2, 16.6, Math.PI],
    ] as const)
      b.locker(M, x, 0, z, y);
    // ------------------------------------------------ Platz mit trockenem Brunnen
    const F = b.frame(0, 31, 0, 0);
    b.lathe(
      F,
      'plaster2',
      0,
      0,
      [
        [4.4, 0],
        [4.4, 0.55],
        [4.1, 0.6],
        [3.9, 0.5],
        [3.9, 0.1],
      ],
      8,
      CREAM,
    );
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) * (Math.PI / 4);
      tiles(b, F.sub(Math.sin(a) * 4.08, 0, Math.cos(a) * 4.08, a), 0, 0.3, 0.02, 2.9, 0.36);
    }
    b.lathe(
      F,
      'enamel',
      0,
      0,
      [
        [0.9, 0.06],
        [0.5, 0.3],
        [0.3, 1.2],
        [1.4, 1.5],
        [1.5, 1.62],
        [0.2, 1.56],
        [0.16, 2.3],
        [0.02, 2.4],
      ],
      12,
      BLUE,
    );
    b.quad(F, 'tileW', [-3.9, 0.09, 3.9], [3.9, 0.09, 3.9], [3.9, 0.09, -3.9], [-3.9, 0.09, -3.9], { tint: [0.4, 0.56, 0.7] });
    b.solid(F, 0, 0, 7.4, 7.4, 0, 0.7, { see: true, ry: 0.4 });
    b.landmarks.push({ x: 0, z: 31, name: 'ФОНТАН' });
    // Haendlerin mit Stoffen
    const T = b.frame(9.6, 28.4, 0, 0);
    b.box(T, 'woodG', 0, 0.42, -0.5, 2.6, 0.84, 0.9, { tint: [0.5, 0.4, 0.3] });
    b.solid(T, 0, -0.5, 2.6, 0.9, 0, 0.9, { see: true });
    for (let i = 0; i < 7; i++)
      b.cyl(
        T.sub(-1 + i * 0.33, 0.96, -0.5, 0),
        'cloth',
        0,
        0,
        0,
        0.1,
        0.1,
        0.7,
        10,
        [
          [1.2, 0.3, 0.2],
          [0.3, 0.6, 1.2],
          [1.3, 1.0, 0.3],
          [0.3, 0.9, 0.5],
        ][i % 4] as RGB,
      );
    awning(b, T, 0, 2.7, -1.2, 3.2, 1.7, [0.6, 0.18, 0.3]);
    for (const s of [-1, 1]) b.box(T, 'woodG', s * 1.5, 1.35, -1.1, 0.07, 2.7, 0.07, { tint: [0.4, 0.33, 0.25] });
    b.use('trader', T, 0.5, 1.05, 0.02, 0);
    baseLight(b, T, 0, 2.4, 0.2, AMBER, 9, 9);
    // Zwei Zugaenge: links bunte Markisen, rechts der Saeulengang
    for (let i = 0; i < 4; i++) {
      const f = b.frame(-31, 30 - i * 5, Math.PI / 2, 0);
      awning(b, f, 0, 3, -1.4, 4.4, 2.6, cl[i]);
      for (const s of [-1, 1])
        for (const z of [-1.3, 1.1]) b.box(f, 'woodG', s * 2.1, 1.3, z, 0.07, 2.6, 0.07, { tint: [0.4, 0.33, 0.25] });
      if (i % 2) stall(b, f, 0, -1.6, 0, cl[(i + 1) % 4], 2.4);
    }
    const C = b.frame(31, 24, 0, 0);
    for (let i = 0; i < 6; i++) for (const s of [-1.9, 1.9]) pillar(b, C, s, -12 + i * 4.4, 4.2, 0.26, 'plaster2', [0.9, 0.84, 0.7]);
    b.box(C, 'concrete', 0, 4.35, -1, 5.2, 0.3, 25, { tint: CREAM });
    for (const s of [-1, 1]) tiles(b, C.sub(s * 2.62, 0, -1, (s * Math.PI) / 2), 0, 4.35, 0, 24, 0.34);
    b.roofMask(C, 0, -1, 5.2, 25, 4.2);
    for (let i = 0; i < 3; i++) b.lamp(C, 0, 3.9, -9 + i * 8, WHITEL, 12, 11);
    // ------------------------------------------------ Tauschstelle am Osttor
    const K = kiosk(b, 40, -21, 0, 'КАССА · ПАТТА', [0.2, 0.44, 0.6]);
    b.use('booth', K, 0, 1.45, 1.35, 0);
    baseLight(b, K, 0, 2.7, 1.5, AMBER, 8, 9);
    exitGate(b, 50, 9, -Math.PI / 2, { title: 'ТРОЛЛЕЙБУС 4', mat: 'plasterY', tint: [0.94, 0.86, 0.66], w: 4.4, h: 3.8 });
    busStop(b, 47, 16.4, -Math.PI / 2, 'ЧОРСУ БОЗОРИ', { modern: true });
    for (const x of [-20, 6]) {
      const f = b.frame(x, 41.4, 0, 0);
      b.sign(f, 'ТОШКЕНТ · ТАШКЕНТ', 'street', 0, 2.2, 0.02, 2.2, 0.4);
      b.box(f, 'metal', 0, 1.1, 0, 0.07, 2.2, 0.07, { tint: [0.5, 0.52, 0.52] });
    }
    // Aryki: schmale Rinnen am Strassenrand, darueber Trittplatten
    for (const z of [42, 50]) {
      const f = b.frame(-4, z, 0, 0);
      for (const s of [-1, 1]) b.box(f, 'concrete', 0, 0.05, s * 0.36, 100, 0.12, 0.14, { tint: [0.7, 0.66, 0.56] });
      b.box(f, 'flat', 0, 0.012, 0, 100, 0.02, 0.58, { tint: [0.05, 0.06, 0.07] });
      for (let x = -46; x < 50; x += 12) b.box(f, 'concrete', x, 0.1, 0, 1.6, 0.06, 0.9, { tint: [0.74, 0.7, 0.6] });
    }
    // ------------------------------------------------ Haeuser mit Sonnengittern, Maulbeerbaeume
    for (const [x, z, y, len, fl, t] of [
      [-34, 56, Math.PI, 30, 4, [0.92, 0.84, 0.68]],
      [2, 56, Math.PI, 34, 4, [0.86, 0.86, 0.8]],
      [36, 56, Math.PI, 26, 4, [0.94, 0.8, 0.64]],
      [-50, 4, Math.PI / 2, 36, 4, [0.9, 0.86, 0.74]],
    ] as [number, number, number, number, number, RGB][]) {
      const H = block(b, x, z, y, {
        len,
        d: 10,
        style: 'plaster',
        floors: fl,
        tint: t,
        lit: 0.24,
        entries:
          x === 2
            ? [{ bay: 3, num: 2, dado: DADO.blue, name: 'Подъезд 2' }]
            : x === -50
              ? [{ bay: 5, num: 5, dado: DADO.ochre, name: 'Подъезд 5' }]
              : [],
      });
      const f = H.front(0, 0.5);
      for (let i = 0; i < Math.floor(len / 8); i++)
        panjara(b, f, -len / 2 + 5 + i * 8, 3.9, 0, 5.2, 5.4, i % 2 ? CREAM : [0.62, 0.74, 0.8]);
    }
    for (const [x, z] of [
      [-18, 38],
      [18, 38],
      [-20, 24],
      [20, 24],
      [38, 28],
      [-40, 30],
      [-38, -14],
      [34, -14],
      [0, -30],
      [-20, -30],
      [22, -30],
    ] as const)
      leafTree(b, x, z, 6.6 + b.r() * 1.6, [0.14, 0.19, 0.08]);
    for (const [x, z, y] of [
      [-8, 38.4, 0],
      [8, 38.4, 0],
      [-7, 24.6, Math.PI],
      [36, 20, -Math.PI / 2],
    ] as const)
      bench(b, x, z, y);
    sodaMachine(b, b.frame(-14, 22, Math.PI), 0, 0);
    phoneBooth(b, b.frame(24, 40, 0), 0, 0);
    truck(b, 6, -26.4, 0.04, [0.3, 0.42, 0.5]);
    car(b, -30, 44.4, 0.02, [0.7, 0.66, 0.52]);
    trash(b, b.frame(-4, 21.6, 0), 0, 0);
    b.locker(b.frame(-33, -22, 0.2), 0, 0, 0);
    b.locker(b.frame(44.6, -10, -Math.PI / 2), 0, 0, 0);
    b.locker(b.frame(44, 24, -Math.PI / 2), 0, 0, 0);
    b.locker(b.frame(-42.8, 22, Math.PI / 2), 0, 0, 0);
    notice(b, b.frame(-27, -1.4, -Math.PI / 2), 6, 1.7, -0.8, 0, 1.4, 1, 'ҚОИДА');
    loudspeaker(b, -16, 34, 0);
    loudspeaker(b, 34, -4, 0);
    fence(
      b,
      [
        [45.6, -4],
        [45.6, -30],
      ],
      'mesh',
      2,
    );
    lampRow(b, [-46, 41.2], [46, 41.2], 6, 0.4, { kind: 1, h: 4.4, int: 22, color: WHITEL, range: 14 });
    lamps(
      b,
      [
        [-13, 28, 0],
        [14, 33, 0],
        [-33, 8, Math.PI / 2],
        [-33, -12, Math.PI / 2],
        [36, -6, 0],
        [46, 4.4, 0],
        [-10, -23.4, 0],
        [14, -23.4, 0],
        [36, 13, 0],
      ],
      { kind: 1, h: 3.6, int: 17, range: 13, color: AMBER },
    );
    perimeter(
      b,
      [
        [50, 5.7],
        [50, -33],
        [-45, -33],
        [-45, -13.6],
      ],
      'concrete',
      2.6,
    );
    perimeter(
      b,
      [
        [50, 12.3],
        [50, 51],
      ],
      'concrete',
      2.6,
    );
    perimeter(
      b,
      [
        [-45, 21.8],
        [-45, 32],
        [-56, 32],
        [-56, 51],
      ],
      'concrete',
      2.6,
    );
    for (const [x0, x1] of [
      [-56.2, -48.6],
      [-19.4, -14.6],
      [18.6, 23.4],
      [48.6, 50.2],
    ] as const)
      perimeter(
        b,
        [
          [x0, 51.4],
          [x1, 51.4],
        ],
        'concrete',
        2.6,
      );
    for (const [x, z, y, w, h] of [
      [-30, -72, 0, 50, 22],
      [30, -74, 0.05, 56, 26],
      [96, 10, 1.5, 60, 20],
      [-98, 20, 1.57, 50, 18],
    ] as const)
      farBlock(b, x, z, y, w, h, 12, 0.2, [0.44, 0.38, 0.3]);
    b.spawn = { x: -42, y: 0.3, z: 39.4, yaw: -Math.PI / 2 };
    b.batteries.push({ x: 38, y: 0.3, z: -26 }, { x: -38, y: 0.3, z: -6 }, { x: 40, y: 0.3, z: 36 });
    b.patrol = [
      at(b, 0, 21),
      at(b, -18, 8),
      at(b, -6, -1),
      at(b, 6, 8),
      at(b, 18, -1),
      at(b, 30, -2),
      at(b, 32, -20),
      at(b, 0, -24),
      at(b, -29, -12),
      at(b, -30, 4),
      at(b, 28, 20),
      at(b, 0, 38),
    ];
    b.watch = [
      at(b, -10, 24),
      at(b, 12, 24),
      at(b, 34, 4),
      at(b, -30, 12),
      at(b, 20, -24),
      at(b, -18, -1),
      at(b, 40, 16),
      at(b, -24, 38),
      at(b, 24, 34),
      at(b, -24, -25),
    ];
  },
};
