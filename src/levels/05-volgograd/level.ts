import { escape } from '../../world/kit-annex';
import { brokenSlabs, carnations, puddles, snowEdge } from '../../world/kit-street';
import type { LevelDef } from '../types';
import { lightMast } from '../../world/kit-devices';
import { night } from './night';
import { at } from '../types';
import {
  AMBER,
  bench,
  board,
  bus,
  busStop,
  car,
  fence,
  flagpole,
  honorBoard,
  kiosk,
  monument,
  mosaicWall,
  obelisk,
  spruce,
  trash,
  tree,
  utility,
  wallBanner,
  WHITEL,
  streetBanner,
} from '../../world/kit-props';
import { archHouse, block, column, hall, portico, row } from '../../world/kit-building';
import { Frame } from '../../world/builder';
import { DADO, notice, stairPoster } from '../../world/kit-interior';
import { closedRoad, desk, farBlock, gapAt, lampRow, lamps, perimeter, shelfRow, statueAt, table, terminal, terrace } from '../common';
import { smooth } from '../../engine/math';
import { quarter } from './quarter';

/** 05 — ВОЛГОГРАД „Das Denkmal im Dunst“. Breite Nord-Sued-Achse mit Alleen, monumentale Treppe im Norden, Park im Suedwesten. Weite Sichtachsen exponieren den Spieler. */
export const level: LevelDef = {
  num: 5,
  id: 'l05',
  slug: '05-volgograd',
  seed: 19760505,
  date: '9. III. 1977 · 23:12',
  city: { de: 'Wolgograd', en: 'Volgograd', ru: 'Волгоград' },
  title: { de: 'Das Denkmal im Dunst', en: 'The Monument in the Haze', ru: 'Монумент во мгле' },
  mechanicText: {
    de: 'Ein Licht wandert über den Platz. Warte, bis es vorbei ist.',
    en: 'A light moves across the square. Wait until it has passed.',
    ru: 'По площади ползёт луч. Подожди, пока он пройдёт.',
  },
  intro: {
    de: 'Eine einzige Laterne brannte auf dem Platz. Ich hatte sie nicht angezündet.',
    en: 'A single lamp burned on the square. I had not lit it.',
    ru: 'На площади горел один фонарь. Не я его зажёг.',
  },
  outro: {
    de: 'Im Archiv lag meine Akte offen. Die Tinte war noch feucht.',
    en: 'My file lay open in the archive. The ink was still wet.',
    ru: 'В архиве лежало раскрытое моё дело. Чернила ещё не высохли.',
  },
  exitText: {
    de: 'Ins Stadtteilarchiv im Nordosten!',
    en: 'Into the district archive, north-east!',
    ru: 'В районный архив, на северо-восток!',
  },
  env: {
    fog: [0.082, 0.076, 0.07],
    fogDensity: 0.0165,
    skyTop: [0.018, 0.019, 0.026],
    skyLow: [0.115, 0.098, 0.082],
    hemiSky: [0.42, 0.42, 0.46],
    hemiGround: [0.26, 0.22, 0.18],
    hemi: 0.6,
    moon: [0.66, 0.64, 0.6],
    moonInt: 0.55,
    moonDir: [-0.35, 0.62, -0.6],
    weather: 'mist',
    precip: 0.55,
    wind: [0.6, 0.2],
    wet: 0.1,
    snowCover: 0.12,
    groundTex: 'brown_mud_02',
    roadTex: 'asphalt_02',
    paveTex: 'square_concrete_pavers',
    pathTex: 'gravel_floor',
    sat: 0.84,
    tint: [1.05, 1, 0.94],
    gain: 1.12,
    ambience: 'amb_city',
    amb2: 'amb_snow',
    echo: 0.45,
    vis: 44,
  },
  civil: 0.5,
  dress: { news: 1, mail: 2, speakers: 2, laundry: 1 },
  terrain: {
    half: 100,
    drift: 0.2,
    berm: 0,
    ground: 'gravel',
    pathSurf: 'stone',
    roadSurf: 'asphalt',
    base: (x, z) => 3.6 * (1 - smooth(-53.6, -52.4, z)) + (x < -30 && z > 10 ? 0.5 * Math.sin(x * 0.12) * Math.sin(z * 0.1) : 0),
  },
  mods: { sight: 1.12 },
  night,
  build(b) {
    b.path('road', 9, [-14, 104], [-14, -34]);
    b.path('road', 9, [14, 104], [14, -34]);
    b.path('pave', 12, [0, 100], [0, -40]);
    b.path('road', 9, [-104, -30], [104, -30]);
    b.path('road', 7, [-104, 58], [-18, 56]);
    b.path('road', 7, [18, 54], [104, 50]);
    b.plaza('pave', [-46, -26], [46, -26], [46, -50], [-46, -50]);
    b.plaza('pave', [-60, -58], [60, -58], [60, -92], [-60, -92]);
    b.path('gravel', 3, [-22, 40], [-44, 32], [-62, 14], [-50, -6], [-24, -14]);
    b.path('gravel', 3, [-44, 32], [-74, 38], [-86, 10], [-62, 14]);
    b.path('gravel', 2.4, [-50, -6], [-82, -14]);
    b.path('pave', 3, [20, 30], [36, 28], [44, 6], [70, 2]);
    b.path('pave', 2.6, [44, 6], [40, -20]);
    b.path('pave', 2.6, [36, 28], [38, 50]);
    b.mapPolys.push({
      kind: 'park',
      pts: [
        [-96, 50],
        [-22, 48],
        [-22, -22],
        [-96, -22],
      ],
    });
    // Allee
    for (let z = 90; z > -24; z -= 11)
      for (const s of [-1, 1]) {
        tree(b, s * 7.6, z, 7.5 + b.r() * 1.5, false);
        if (Math.round(z) % 2 === 0) bench(b, s * 5.2, z - 5, (-s * Math.PI) / 2);
      }
    lampRow(b, [0, 94], [0, -26], 6, 9.2, { kind: 1, h: 4.6, int: 26, range: 18 }, [2, 4]);
    lampRow(b, [0, 94], [0, -26], 6, -9.2, { kind: 1, h: 4.6, int: 26, range: 18 }, [1, 3]);
    // Park mit Pavillon
    const P = b.frame(-60, 28, 0.7);
    b.flatten(P, 0, 0, 9, 9, 3);
    b.lathe(
      P,
      'granite',
      0,
      0,
      [
        [4.3, 0],
        [4.3, 0.2],
        [0.01, 0.2],
      ],
      24,
      [0.75, 0.72, 0.66],
    );
    b.walk(P, 0, 0, 7.6, 7.6, 0.2, 0.2, 'stone');
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + 0.39;
      column(b, P, Math.sin(a) * 3.6, Math.cos(a) * 3.6, 0.2, 3.3, 0.2, 'plaster2', [0.95, 0.9, 0.78]);
    }
    b.lathe(
      P,
      'plaster2',
      0,
      0,
      [
        [4.2, 3.5],
        [4.35, 3.7],
        [4.2, 3.95],
        [3.6, 4.0],
      ],
      24,
      [0.95, 0.9, 0.78],
    );
    b.lathe(
      P,
      'corr',
      0,
      0,
      [
        [4.1, 3.95],
        [3, 4.9],
        [1.2, 5.5],
        [0.01, 5.65],
      ],
      24,
      [0.4, 0.5, 0.44],
    );
    b.lathe(
      P,
      'plaster2',
      0,
      0,
      [
        [0.01, 3.6],
        [4.2, 3.55],
      ],
      24,
      [0.6, 0.56, 0.48],
    );
    b.star(P.sub(0, 0, 0), 'gold', 0, 6.2, 0, 0.5, 0.1, [0.7, 0.52, 0.2]);
    b.roofMask(P, 0, 0, 7.4, 7.4, 3.5);
    b.lamp(P, 0, 3.2, 0, AMBER, 13, 12);
    b.lathe(
      P,
      'glow',
      0,
      0,
      [
        [0.001, 3.1],
        [0.14, 3.2],
        [0.1, 3.45],
      ],
      10,
      AMBER,
    );
    b.mapRect('building', P, 0, 0, 6, 6);
    b.box(P, 'woodG', -2.2, 1.45, -1.4, 2.1, 1.5, 0.07, { tint: [0.6, 0.5, 0.4], ry: 0 });
    b.solid(P, -2.2, -1.4, 2.1, 0.14, 0, 2.3);
    for (const q of [-3.2, -1.2]) b.box(P, 'metal', q, 1.2, -1.4, 0.07, 2.1, 0.07, { tint: [0.2, 0.26, 0.24] });
    b.poster(1, P, -2.2, 1.55, -1.36, 0, 'Pavillon-Aushang');
    b.spawn = { x: P.px(0.6, 2.2), y: 0.5, z: P.pz(0.6, 2.2), yaw: P.yaw + 0.5 };
    for (const [x, z, h] of [
      [-32, 24, 8],
      [-40, 6, 7],
      [-72, 4, 9],
      [-84, 26, 8],
      [-70, 46, 8.5],
      [-36, 44, 8],
      [-52, 44, 7.5],
      [-88, -4, 8],
      [-30, -4, 7.6],
      [-66, -14, 8.4],
      [-46, 18, 8],
    ] as const)
      (b.r() < 0.4 ? spruce : tree)(b, x, z, h);
    for (const [x, z, y] of [
      [-50, 36, 2.8],
      [-70, 22, 1.2],
      [-56, 4, -0.6],
    ] as const)
      bench(b, x, z, y);
    lamps(
      b,
      [
        [-46, 28, 1],
        [-66, 8, 2],
        [-80, 32, 0],
        [-44, -10, 3],
        [-30, 36, 1.4],
      ],
      { kind: 1, h: 3.8, int: 18, range: 13 },
    );
    const Sv = hall(b, -84, -14, Math.PI / 2 + 0.1, {
      w: 12,
      d: 7,
      h: 3.4,
      mat: 'brickW',
      tint: [0.8, 0.74, 0.62],
      roof: 'gable',
      name: 'Парковая служба',
      lit: 0.4,
      front: [
        { x: -3, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
        { x: 2.6, y: 1.2, w: 1.6, h: 1.3, k: 'win3', lit: true },
      ],
      left: [{ x: 0, y: 1.2, w: 1.3, h: 1.3, k: 'win' }],
      rooms: [{ x0: -5.6, x1: 5.6, z0: -3.1, z1: 3.2, h: 2.8, floor: 'concF', dado: DADO.green }],
      gaps: [{ x0: -3.75, x1: -2.25, z0: 3.2, z1: 3.5, h: 2.15, door: 'wood' }],
    });
    b.poster(6, Sv.F, 0.6, 1.6, 0.02, 0, 'Wand des Parkdienstes');
    b.lamp(Sv.F, -3, 2.7, 1, AMBER, 9, 10);
    b.within(Sv.zone, () => {
      const g = Sv.f;
      b.locker(g, 5.2, 0.12, -1.6, -Math.PI / 2);
      b.prop('wooden_ladder', g, 3, 0.12, -2.6, 0.2, { s: 1 });
      b.prop('rusted_spade_01', g, -4.8, 0.12, -2.6, 0.5, { s: 1 });
      b.prop('steel_frame_shelves_01', g, 0, 0.12, -2.8, 0, { s: 1, box: [1, 0.5, 1.8] });
      table(b, g, 1.4, 0.12, 1.4, 0.2, 1);
    });
    // Westliche und oestliche Bebauung
    const A = block(b, -62, 74, Math.PI, {
      len: 54,
      style: 'stalin',
      floors: 5,
      tint: [1, 0.86, 0.66],
      lit: 0.24,
      entries: [
        { bay: 4, num: 1, stair: false },
        { bay: 11, num: 2, stair: false },
      ],
      shop: { bays: [6, 9], name: 'УНИВЕРМАГ' },
      label: 'пр. Ленина, 4',
    });
    b.poster(2, A.front(-A.w / 2 + 3.6 * 5, 0.02), 0, 1.6, 0, 0, 'Wohnblockeingang am Prospekt');
    const AH = archHouse(b, 62, 76, Math.PI, {
      len: 56,
      gap: 4,
      style: 'stalin',
      floors: 5,
      tint: [0.96, 0.84, 0.7],
      lit: 0.2,
      entries: [{ bay: 2, num: 1, stair: false }],
      label: 'пр. Ленина, 5',
    });
    void AH;
    const C = block(b, 66, 22, Math.PI + 0.02, {
      len: 46,
      style: 'brickW',
      floors: 5,
      tint: [0.86, 0.78, 0.64],
      balcTint: [0.56, 0.44, 0.34],
      lit: 0.18,
      entries: [
        { bay: 3, num: 1, stair: false },
        { bay: 9, num: 2, dado: DADO.blue, name: 'Дом 27, подъезд 2' },
      ],
      label: 'Дом 27',
    });
    stairPoster(b, C.doors.get(2)!, C.zones.get(2)!, 8, 1, 'Blockflur, Haus 27');
    b.locker(C.front(-9, 0.36), 0, 0, 0);
    block(b, 88, -10, -Math.PI / 2, {
      len: 26,
      style: 'panel',
      floors: 5,
      tint: [0.8, 0.76, 0.66],
      lit: 0.14,
      entries: [{ bay: 3, num: 1, stair: false }],
    });
    for (const [x, z] of [
      [30, 12],
      [52, -4],
      [30, 40],
      [60, 38],
      [80, 8],
    ])
      tree(b, x, z, 7, b.r() < 0.5);
    const G = hall(b, 36, 14, Math.PI / 2, {
      w: 9,
      d: 6.4,
      h: 3.3,
      mat: 'brickW',
      tint: [0.8, 0.72, 0.6],
      name: 'Сторожка',
      lit: 0.9,
      front: [
        { x: -2.2, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
        { x: 2, y: 1.1, w: 2.2, h: 1.3, k: 'win3', lit: true },
      ],
      left: [{ x: 0, y: 1.1, w: 1.8, h: 1.3, k: 'win3', lit: true }],
      rooms: [{ x0: -4.1, x1: 4.1, z0: -2.8, z1: 2.9, h: 2.8, floor: 'lino', dado: DADO.blue }],
      gaps: [
        { x0: -2.95, x1: -1.45, z0: 2.9, z1: 3.2, h: 2.15, door: 'wood' },
        { x0: 2.7, x1: 3.9, z0: -3.2, z1: -2.8, sill: 0.95, h: 1.35 }, // Fluchtfenster (0.16)
      ],
    });
    b.sign(G.F, 'ВАХТА', 'shop', 1.9, 2.8, 0.03, 1.6, 0.34);
    b.lamp(G.F, -2.2, 2.6, 0.9, AMBER, 8, 9);
    b.within(G.zone, () => {
      const g = G.f;
      b.poster(5, g, 4.08, 1.6, 0.4, -Math.PI / 2, 'Pförtnerraum');
      escape(b, g, 3.3, -3, 'z');
      desk(b, g, 1.6, 0.12, -1.6, 0.1, true);
      b.locker(g, -3.7, 0.12, 0.2, Math.PI / 2);
      b.prop('old_bed_frame', g, -2.2, 0.12, -2.2, Math.PI / 2, { s: 1, box: [0.9, 1.9, 0.7] });
      b.prop('wall_clock', g, 1.6, 2.2, -2.77, 0, { s: 1 });
    });
    // Platz und monumentale Treppe
    terrace(
      b,
      -52.4,
      -100,
      100,
      0,
      3.6,
      [
        { x: 0, w: 14, run: 8 },
        { x: -74, w: 3 },
        { x: 74, w: 3 },
      ],
      'stone',
      [0.95, 0.88, 0.76],
      true,
    );
    const ob = b.frame(-30, -39);
    obelisk(b, ob, 12, 'ВЕЧНАЯ СЛАВА');
    b.landmarks.push({ x: -30, z: -39, name: 'ОБЕЛИСК' });
    const pb = board(b, 24, -28.6, 0, 'ВЕСТНИК', 2.4);
    b.poster(3, pb, 0, 1.5, 0.01, 0, 'Anschlagtafel am Platz');
    for (let i = 0; i < 4; i++) {
      flagpole(b, -40 + i * 3.4, -47.6);
      flagpole(b, 28 + i * 3.4, -47.6);
    }
    honorBoard(b, 33, -38, 0.3, 'ИМИ ГОРДИТСЯ ГОРОД', 7);
    const m = new Frame(0, 3.6, -76, 0);
    monument(b, m, 'soldier', { h: 3.4, s: 2.7, ped: 2, text: '1942 – 1943' });
    b.label('МЕМОРИАЛ', 0, -80, 14);
    for (const s of [-1, 1]) {
      mosaicWall(b, s * 21, -86, s * -0.25, s < 0 ? 'peace' : 'steel', 8, 3.8);
      for (const z of [-62, -70, -78]) spruce(b, s * 34, z, 7);
      b.lamp(new Frame(s * 5, 3.6, -70, 0), 0, 0.8, 0, WHITEL, 22, 14, { kind: 'accent' });
    }
    // Die Achse Mosaik – Schwert bleibt frei. Nur an den Raendern: Nelken, gebrochene Platten, Schneereste, vereiste Pfuetzen
    {
      const at = (x: number, z: number, yaw = 0): Frame => b.frame(x, z, yaw, b.baseH(x, z) + 0.015);
      for (const s of [-1, 1]) {
        const M = at(s * 21, -85.2, s * -0.25);
        carnations(b, M, -1.1, 0.02, 0.1, 4);
        carnations(b, M, 1.5, 0.02, 0.2, 2);
        carnations(b, M, 2.7, 0.02, 0.05, 6);
        snowEdge(b, M, -4.4, 4.4, -0.3, 0, 0.42);
        // Vereiste Stellen nur dicht am Scheinwerfer: dort liegt ein schwacher Reflex, die Flaeche davor bleibt matt
        puddles(b, at(s * 21 + 0.6, -83.4), [
          [-0.9, 0, 0.7, 0.34],
          [0.9, 0.7, 0.5, 0.26],
        ]);
        brokenSlabs(b, at(s * 21 - 4.2, -82.4, 0.1), [[0, 0, 0]]);
        brokenSlabs(b, at(s * 21 + 4.4, -83.2, -0.05), [
          [0, 0, 0],
          [1.3, 0.9, 0.24],
        ]);
      }
      carnations(b, at(-0.7, -72.6), 0, 0.02, 0, 8);
      carnations(b, at(1.2, -72.4), 0, 0.02, 0, 4);
      for (const s of [-1, 1]) for (let x = 9; x < 46; x += 6) snowEdge(b, at(s * (x + 3), -53.3), -3, 3, 0, 0, 0.55);
      for (const [x, z, y] of [
        [-10.4, -57.5, 0],
        [-17.6, -60.1, 0.02],
        [12.8, -58.4, 0],
        [24.4, -66.2, -0.03],
        [-27.2, -69.8, 0.04],
      ])
        brokenSlabs(b, at(x, z, y), [[0, 0, 0]]);
    }
    statueAt(b, 'rodina', new Frame(-34, 22, -150, 0.25), 11);
    b.box(new Frame(-34, 0, -150, 0.25), 'rough', 0, 10, 0, 22, 26, 18, { tint: [0.24, 0.23, 0.22] });
    for (const s of [-1, 1])
      b.lamps.push({
        x: -34 + s * 12,
        y: 24,
        z: -138,
        color: [1, 0.86, 0.66],
        int: 0,
        range: 1,
        kind: 'accent',
        group: 'star',
        zone: 0,
        cone: false,
        phase: 0,
      });
    const K = hall(b, -72, -76, Math.PI / 2, {
      w: 28,
      d: 15,
      h: 8.6,
      mat: 'stone',
      tint: [1, 0.92, 0.78],
      name: 'Дворец культуры',
      kind: 'culture',
      ped: true,
      plinth: 0.8,
      lit: 0.35,
      front: [
        ...row(7, 28, 1.6, 1.6, 2.4, 'win3', { skip: [2, 3, 4] }),
        { x: 0, y: 0.78, w: 2.4, h: 2.7, k: 'hole' },
        ...row(7, 28, 5.4, 1.6, 2, 'win3'),
      ],
      left: row(3, 15, 1.6, 1.4, 2.2, 'win3'),
      right: row(3, 15, 1.6, 1.4, 2.2, 'win3'),
      rooms: [{ x0: -9, x1: 9, z0: -4.4, z1: 7.2, h: 5, floor: 'marble', wall: 'plaster2', tint: [0.9, 0.82, 0.68], dado: DADO.red }],
      gaps: [{ x0: -1.2, x1: 1.2, z0: 7.2, z1: 7.5, h: 2.65, door: 'glass', double: true }],
      plan: { y: 0.8, int: 1.2 },
    });
    portico(b, K.F, 13, 0.8, 5, 5, 3.4, { mat: 'stone', title: 'ДВОРЕЦ КУЛЬТУРЫ', tint: [1, 0.94, 0.8] });
    b.label('ДК', -72, -76, 14, -Math.PI / 2);
    b.within(K.zone, () => {
      const g = K.f;
      b.sign(g, 'peace', 'mosaic', -1, 3.4, -4.37, 7.6, 3.4);
      b.poster(4, g, 4.6, 2.4, -4.38, 0, 'Kulturhausfoyer');
      b.locker(g, 8.62, 0.8, -3, -Math.PI / 2);
      for (const s of [-1, 1])
        for (const z of [-0.4, 4]) {
          b.lathe(
            g,
            'plaster2',
            s * 5.4,
            z,
            [
              [0.38, 0.8],
              [0.3, 1.2],
              [0.28, 5.4],
              [0.42, 5.8],
            ],
            14,
            [0.9, 0.84, 0.72],
          );
          b.solid(g, s * 5.4, z, 0.6, 0.6, 0, 6);
        }
      b.prop('sofa_02', g, -8.1, 0.8, 2, Math.PI / 2, { s: 1, box: [1.4, 0.8, 0.9] });
      b.prop('marble_bust_01', g, 7.8, 1.95, 5.6, -2.4, { s: 1.4 });
      b.box(g, 'graniteW', 7.8, 1.36, 5.6, 0.7, 1.15, 0.7, { tint: [0.6, 0.55, 0.54] });
      b.solid(g, 7.8, 5.6, 0.7, 0.7, 0, 2.4);
      notice(b, g, -8.98, 2.5, -2, Math.PI / 2, 1.8, 1.1, 'КОНЦЕРТЫ');
    });
    for (const x of [-10, 10]) b.lamp(K.F, x, 0.8, 4.4, WHITEL, 18, 13, { kind: 'accent' });
    const t = terminal(b, 74, -82, 0, {
      w: 17,
      d: 10,
      h: 7,
      mat: 'stone',
      tint: [0.94, 0.84, 0.7],
      title: 'АРХИВ',
      name: 'Stadtteilarchiv',
      dado: DADO.green,
    });
    b.label('АРХИВ', 74, -78, 12);
    // Letztes Plakat am Fuss der grossen Treppe, mitten im wandernden Licht
    const tb = board(b, -12.4, -49.6, 0, 'МЕМОРИАЛ', 2.4);
    b.poster(9, tb, 0, 1.5, 0.01, 0, 'Tafel am Fuß der Freitreppe');
    lightMast(b, 0, -92, 17, 0);
    lightMast(b, -34.5, 20.5, 7, 1.2);
    b.within(t.zone, () => {
      shelfRow(b, t.f, 3, 7.6, 0.12, -4.2, 0, 3);
    });
    fence(
      b,
      [
        [60, -77.4],
        [65.4, -77.4],
      ],
      'iron',
      2.6,
    );
    fence(
      b,
      [
        [82.6, -77.4],
        [99, -77.4],
      ],
      'iron',
      2.6,
    );
    fence(
      b,
      [
        [60, -77.4],
        [60, -99],
      ],
      'iron',
      2.6,
    );
    busStop(b, 58, -45.4, 0, 'ПАНОРАМА', { mosaic: true });
    const b7 = board(b, 82, -47, 0.3, 'МАРШРУТ 9', 2);
    b.poster(7, b7, 0, 1.5, 0.01, 0, 'Bushaltestelle an der Stützmauer');
    bus(b, 66, -31, 0.02, [0.66, 0.5, 0.22]);
    kiosk(b, 42, -14, -0.4, 'МОРОЖЕНОЕ', [0.5, 0.62, 0.64]);
    car(b, -14, 40, Math.PI / 2, [0.12, 0.12, 0.13], true);
    car(b, 15, 8, Math.PI / 2 + 0.03, [0.44, 0.5, 0.46]);
    trash(b, b.frame(22, -20, 0), 0, 0);
    utility(b, b.frame(-22, -18, 0), 0, 0);
    b.locker(b.frame(-90, -50.8, 0), 0, 0, 0);
    b.locker(b.frame(55, -50.6, 0), 0, 0, 0);
    b.locker(b.frame(-20.4, 60.4, Math.PI), 0, 0, 0);
    streetBanner(b, 0, 60, 0, 13, 'МИР · ТРУД · МАЙ', 6);
    wallBanner(b, A.f.sub(0, 0, A.d / 2 + 0.05), 0, 12.6, 0.05, 14, 1.2, 'СЛАВА ГОРОДУ-ГЕРОЮ');
    lampRow(b, [-94, -24], [94, -24], 7, 0.01, { kind: 0, int: 30 }, [1, 4]);
    lampRow(b, [24, 54], [96, 50], 3, 4.6);
    lampRow(b, [-94, 58], [-26, 56], 3, 4.6);
    lamps(
      b,
      [
        [-50, -62, 0],
        [50, -62, 0],
        [-20, -60, 0.3],
        [20, -60, -0.3],
        [66, -72, 0.4],
      ].map(([x, z, y]) => [x, z, y] as [number, number, number]),
      { kind: 1, h: 4.6 },
    );
    lamps(
      b,
      [
        [46, 0, 1],
        [72, 6, 0],
        [40, 34, 2],
      ],
      { kind: 2 },
    );
    perimeter(
      b,
      [
        [-99, 62],
        [-99, 99],
        [99, 99],
        [99, 55],
      ],
      'iron',
      2.8,
    );
    perimeter(
      b,
      [
        [-99, 53],
        [-99, -25],
      ],
      'iron',
      2.8,
    );
    perimeter(
      b,
      [
        [-99, -36],
        [-99, -99],
        [99, -99],
        [99, -36],
      ],
      'iron',
      2.8,
    );
    perimeter(
      b,
      [
        [99, -24],
        [99, 45],
      ],
      'iron',
      2.8,
    );
    closedRoad(b, -96.5, 57.6, Math.PI / 2, 8);
    closedRoad(b, 96.5, 50, -Math.PI / 2, 8);
    closedRoad(b, -96.5, -30, Math.PI / 2, 10);
    closedRoad(b, 96.5, -30, -Math.PI / 2, 10);
    for (const x of [-14, 14]) closedRoad(b, x, 96.5, 0, 9);
    for (const [x, z, y, w, h] of [
      [-130, 20, 1.57, 60, 18],
      [130, 10, 1.57, 70, 20],
      [-60, 128, 0, 70, 20],
      [60, 128, 0, 70, 27],
      [132, -80, 1.57, 50, 18],
    ] as const)
      farBlock(b, x, z, y, w, h, 14, 0.13, [0.36, 0.32, 0.28]);
    quarter(b);
    b.batteries.push({ x: -40, y: 0.6, z: 40 }, { x: 52, y: 0.4, z: 32 }, { x: 44, y: 4, z: -64 });
    b.patrol = [
      at(b, 0, 60),
      at(b, 0, 10),
      at(b, 0, -36),
      at(b, -44, 30),
      at(b, -60, 10),
      at(b, 44, 4),
      at(b, 60, 50),
      at(b, -40, -30),
      at(b, 60, -34),
      at(b, 0, -64),
      at(b, -50, -70),
      at(b, 50, -66),
    ];
    b.watch = [
      at(b, 0, 36),
      at(b, 0, -20),
      at(b, -28, -30),
      at(b, 40, -34),
      at(b, -50, 8),
      at(b, -76, 34),
      at(b, 30, 48),
      at(b, 70, 6),
      at(b, 12, -60),
      at(b, -40, -64),
      at(b, 56, -58),
      at(b, -80, -34),
      at(b, -4, 80),
    ];
    void gapAt;
  },
};
