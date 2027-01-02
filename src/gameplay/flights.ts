/**
 * Ankunftsfahrt je Stadt (Auftrag 0.17, 15.5): eigener Weg durch die echte Karte, danach eine ruhige Schleife am letzten
 * Punkt, dann der Uebergang zum Startplatz. Hoehen sind absolute Weltmasse. tests/unit/flights.test.ts prueft, dass keine
 * Fahrt durch Haus, Mauer oder Boden fuehrt.
 */
export type P3 = [number, number, number];
export interface Flight {
  /** Kamerapunkte; der erste liegt hoch, der letzte nahe am Startplatz mit freiem Weg dorthin */ path: P3[];
  /** Blickpunkte, gleichmaessig ueber die Fahrt verteilt */ look: P3[];
  /** Sekunden bis zur Schleife */ dur: number;
  fov?: [number, number];
  /** Fahrzeug, das durchs Bild faehrt */ ride?: {
    kind: 'car' | 'bus' | 'tram' | 'truck' | 'train';
    tint: number;
    plate: string;
    path: [number, number][];
    speed: number;
    from: number;
    y?: number;
  };
  /** Nebel relativ zum Spiel: die Uebersicht braucht Weitsicht */ fog?: number;
}
const cr = (a: number, b: number, c: number, d: number, t: number): number =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** Punkt auf der Kurve, u 0..1 */
export function curve(P: readonly P3[], u: number): P3 {
  const n = P.length - 1,
    q = Math.min(n - 1e-6, Math.max(0, u * n)),
    i = Math.floor(q),
    t = q - i,
    at = (k: number): P3 => P[Math.min(n, Math.max(0, k))];
  return [0, 1, 2].map((j) => cr(at(i - 1)[j], at(i)[j], at(i + 1)[j], at(i + 2)[j], t)) as P3;
}
const ease = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
/** Stellung der Kamera nach t Sekunden; hinter `dur` laeuft eine 14 Sekunden lange, nahtlose Schleife */
export function pose(f: Flight, t: number, still = false): { at: P3; look: P3; fov: number } {
  const u = still ? 1 : Math.min(1, t / f.dur),
    // Weich anfahren, lange gleichmaessig, weich ausrollen
    k = still ? 1 : 0.18 * ease(u) + 0.82 * (1 - (1 - u) ** 2.1),
    at = curve(f.path, k),
    look = curve(f.look, k),
    o = still ? 0 : Math.max(0, t - f.dur),
    a = (o / 14) * 6.2832,
    m = Math.min(1, o / 3);
  at[0] += Math.sin(a) * 0.32 * m;
  at[1] += Math.sin(a * 2) * 0.1 * m;
  at[2] += (1 - Math.cos(a)) * 0.22 * m;
  look[0] += Math.sin(a) * 0.9 * m;
  look[1] += Math.sin(a * 2 + 1) * 0.16 * m - Math.sin(1) * 0.16 * m;
  const v = f.fov ?? [46, 58];
  return { at, look, fov: v[0] + (v[1] - v[0]) * k };
}
export const FLIGHTS: Record<number, Flight> = {
  // Workuta: vom Schacht ueber den Obelisken in den Hof
  1: {
    path: [
      [62, 32, -70],
      [30, 22, -34],
      [2, 14, 8],
      [-24, 8, 32],
      [-34.8, 3.6, 41],
    ],
    look: [
      [0, 8, -14],
      [0, 6, -14],
      [-16, 4, 24],
      [-34, 2, 48],
      [-33, 1.7, 58],
    ],
    dur: 10,
  },
  // Norilsk: an den Schornsteinen vorbei zum Denkmal
  2: {
    path: [
      [58, 34, 58],
      [14, 25, 38],
      [-26, 15, 42],
      [-62, 9, 37],
      [-67.4, 7.4, 41],
      [-70, 3.7, 44.8],
    ],
    look: [
      [-24, 16, -14],
      [-10, 7, 18],
      [-40, 5, 30],
      [-68, 2.5, 50],
      [-66, 1.7, 60],
    ],
    dur: 11,
  },
  // Murmansk: vom Hafen den Hang hinauf
  3: {
    path: [
      [40, 31, -80],
      [30, 27, -36],
      [14, 24, 8],
      [-1, 18, 31],
      [-7.4, 12.9, 43.4],
    ],
    look: [
      [-6, 2, -50],
      [-20, 6, -20],
      [-30, 12, 18],
      [-16, 10, 10],
      [-9, 10.5, 22],
    ],
    dur: 10,
  },
  // Leningrad: den Kanal entlang, ueber die Daecher auf den Prospekt
  4: {
    path: [
      [72, 24, -22],
      [40, 24, -6],
      [26, 25, 34],
      [4, 11, 57],
      [-17.8, 3.5, 55.4],
    ],
    look: [
      [0, 2, -14],
      [0, 4, -10],
      [-6, 6, 50],
      [-24, 4, 50],
      [-28, 1.7, 41],
    ],
    dur: 11,
  },
  // Wolgograd: um den Obelisken herum ueber den leeren Platz
  5: {
    path: [
      [40, 26, -78],
      [14, 22, -44],
      [-8, 15, -10],
      [-38, 8, 20],
      [-54, 3.8, 24.4],
    ],
    look: [
      [-30, 14, -39],
      [-30, 13, -39],
      [-32, 9, -36],
      [-56, 4, 22],
      [-68, 1.7, 25],
    ],
    dur: 10,
  },
  // Swerdlowsk: Werkhof, Mauerkante, Hinterhof
  6: {
    path: [
      [48, 33, 90],
      [22, 29, 52],
      [-8, 23, 44],
      [-34, 12, 50],
      [-46.8, 3.7, 43.4],
    ],
    look: [
      [16, 4, 58],
      [-16, 5, 34],
      [-70, 14, 46],
      [-79, 13, 48],
      [-76, 8, 47.6],
    ],
    dur: 12,
    fov: [52, 60],
    fog: 0.55,
  },
  // Nowosibirsk: weit ueber den Opernplatz
  7: {
    path: [
      [62, 36, 14],
      [24, 27, -18],
      [-12, 17, -40],
      [-30, 8, -56],
      [-33.6, 3.6, -64.6],
    ],
    look: [
      [0, 12, -74],
      [0, 10, -74],
      [0, 8, -70],
      [-6, 5, -62],
      [-16, 1.9, -55],
    ],
    dur: 10,
  },
  // Magadan: von der Bucht her
  8: {
    path: [
      [-80, 26, -58],
      [-56, 23, -24],
      [-46, 16, 14],
      [-56, 8, 46],
      [-59.4, 3.6, 60.2],
    ],
    look: [
      [10, 6, -20],
      [0, 7, -21],
      [-10, 6, 20],
      [-44, 4, 40],
      [-50, 1.9, 43],
    ],
    dur: 10,
  },
  // Wladiwostok: vom Meer zur oberen Stadt
  9: {
    path: [
      [36, 34, 74],
      [16, 36, 30],
      [-4, 34, -10],
      [-16, 26, -36],
      [-15.8, 18.6, -47],
    ],
    look: [
      [0, 6, 10],
      [0, 12, -22],
      [-6, 16, -50],
      [-10, 16, -62],
      [-10, 16.6, -64],
    ],
    dur: 10,
  },
  // Moskau: Skyline, Fenster, ein schwarzer Wolga, dann der Innenhof
  10: {
    path: [
      [66, 36, -8],
      [26, 30, 8],
      [-14, 28, 46],
      [-42, 15, 56],
      [-61.5, 3.7, 60.6],
    ],
    look: [
      [-14, 2, 3],
      [-24, 4, 4],
      [-42, 6, 30],
      [-62, 3, 52],
      [-67, 1.8, 48],
    ],
    dur: 12,
    ride: {
      kind: 'car',
      tint: 0x0b0b0e,
      plate: 'МОС 19-76',
      path: [
        [44, 3.4],
        [-92, 5.8],
      ],
      speed: 9,
      from: 0,
    },
  },
  // Sotschi: ueber das Meer zum Sanatorium
  11: {
    path: [
      [46, 20, 62],
      [16, 16, 52],
      [-18, 9, 44],
      [-43, 3.5, 36.4],
    ],
    look: [
      [0, 6, 0],
      [-4, 5, 2],
      [-18, 3, 20],
      [-30, 1.8, 36],
    ],
    dur: 9,
  },
  // Tbilissi: vom Grat hinab in die Gasse
  12: {
    path: [
      [26, 42, -46],
      [-2, 34, -14],
      [-34, 25, 10],
      [-52, 12, 38],
      [-47, 3.5, 45.6],
    ],
    look: [
      [6, 12, 14],
      [2, 8, 34],
      [-10, 5, 44],
      [-26, 2.8, 46],
      [-34, 1.8, 46],
    ],
    dur: 11,
  },
  // Kiew: Gleise, Steg, Bahnhofsvorplatz
  13: {
    path: [
      [14, 28, -44],
      [-16, 24, -14],
      [-41, 17, 12],
      [-47.4, 10, 31],
      [-47, 3.5, 38.4],
    ],
    look: [
      [34, 2, -10],
      [16, 3, 10],
      [-2, 3, 24],
      [-22, 2.2, 36],
      [-34, 1.8, 38],
    ],
    dur: 10,
  },
  // Odessa: Hafen, Kraene, Lichter, dann die dunkle Gasse der Oberstadt
  14: {
    path: [
      [58, 32, -60],
      [24, 30, -26],
      [-14, 25, 6],
      [-50, 15.6, 40],
      [-45, 12.6, 38.6],
    ],
    look: [
      [6, 4, -50],
      [-6, 5, -20],
      [-20, 9, 30],
      [-26, 10.4, 39],
      [-32, 10.8, 38],
    ],
    dur: 11,
  },
  // Taschkent: ueber die Hoefe der Altstadt zum Brunnen
  15: {
    path: [
      [14, 30, -52],
      [-12, 23, -26],
      [-34, 16, 6],
      [-43, 10.5, 28],
      [-47, 3.5, 39],
    ],
    look: [
      [30, 3, -24],
      [16, 3, 0],
      [0, 2, 24],
      [-22, 2, 37],
      [-34, 1.8, 39],
    ],
    dur: 10,
  },
  // Prag: Daecher der Altstadt, Strassenbahn, nasses Pflaster, Fassaden
  16: {
    path: [
      [-44, 25, -34],
      [-26, 17, 4],
      [0, 11, 8],
      [30, 9.4, 8.6],
      [44.6, 8, 20],
      [44.6, 3.6, 46.2],
    ],
    look: [
      [-4, 9, -46],
      [4, 5, 8],
      [34, 4, 8],
      [46, 3, 14],
      [43, 2, 46],
      [34, 1.8, 46],
    ],
    dur: 13,
    ride: {
      kind: 'tram',
      tint: 0x9c2f22,
      plate: '22',
      path: [
        [72, 6.5],
        [-60, 6.5],
      ],
      speed: 8,
      from: 0,
    },
  },
  // Ordschonikidse: das Terektal mit dem Kaukasus dahinter
  17: {
    path: [
      [2, 36, -66],
      [14, 27, -56],
      [28, 17, -52.4],
      [37.4, 3.6, -51],
    ],
    look: [
      [-10, 34, 100],
      [14, 26, 100],
      [34, 12, 60],
      [38, 2.6, 0],
    ],
    dur: 10,
    fov: [52, 60],
  },
  // Grosny: Fackel, Kolonnen, Halle, Denkmal
  18: {
    path: [
      [56, 36, 22],
      [22, 28, -8],
      [-14, 24, -36],
      [-42, 15, -46],
      [-50.2, 3.7, -69],
    ],
    look: [
      [50, 24, -44],
      [36, 12, -34],
      [-20, 6, -20],
      [-50, 5, -30],
      [-51, 1.8, -44],
    ],
    dur: 11,
  },
  // Omsk: vom Eis des Irtysch ueber das Ufer in die Strassenbahnallee, der alte Wagen faehrt voraus
  19: {
    path: [
      [-80, 33, 18],
      [-64, 27, 40],
      [-40, 23, 52],
      [-16, 14, 68],
      [-9.5, 3.6, 80],
    ],
    look: [
      [-50, 6, -40],
      [-20, 8, -30],
      [6, 7, -10],
      [-6, 4, 20],
      [-8, 2, 40],
    ],
    dur: 11,
    fov: [50, 58],
  },
  // Kasan: am Zirkus vorbei, Kreml und Turm im Blick, dann hinab in die Allee
  20: {
    path: [
      [18, 40, -84],
      [24, 31, -44],
      [30, 22, -2],
      [30, 13, 40],
      [35.6, 3.7, 73],
    ],
    look: [
      [-58, 16, -62],
      [-52, 14, -54],
      [-34, 10, -24],
      [10, 5, 20],
      [34, 2.4, 40],
    ],
    dur: 12,
    fov: [44, 58],
  },
  // Prypjat: das Riesenrad zuerst, dann rueckwaerts ueber Palast und Allee, als zoege sich die Stadt zurueck
  21: {
    path: [
      [-18, 21, -92],
      [-2, 24, -66],
      [4, 25, -20],
      [5, 15, 44],
      [3.4, 3.7, 106],
    ],
    look: [
      [-50, 15, -76],
      [-50, 12, -78],
      [-22, 6, -72],
      [-4, 4, -20],
      [1, 2.2, 60],
    ],
    dur: 13,
    fov: [50, 60],
    fog: 0.5,
  },
};
