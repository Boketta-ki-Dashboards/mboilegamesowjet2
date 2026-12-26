import { rng, type Rng } from '../engine/math';
/** Originale, zeitinspirierte Plakatgrafik. Alle Motive sind fuer dieses Spiel gezeichnet; keine Nachzeichnung historischer Entwuerfe. */
export type C2 = CanvasRenderingContext2D;
export type Motif =
  | 'miner'
  | 'hammer'
  | 'sickle'
  | 'factory'
  | 'gear'
  | 'rocket'
  | 'orbit'
  | 'ship'
  | 'anchor'
  | 'crane'
  | 'train'
  | 'tram'
  | 'mother'
  | 'worker'
  | 'hush'
  | 'eye'
  | 'book'
  | 'dove'
  | 'atom'
  | 'dam'
  | 'bulb'
  | 'bread'
  | 'hands'
  | 'mask'
  | 'dancer'
  | 'skier'
  | 'ear'
  | 'clock'
  | 'light'
  | 'compass'
  | 'drill'
  | 'flake'
  | 'peaks'
  | 'sword'
  | 'carnation'
  | 'tower'
  | 'metro'
  | 'flask'
  | 'star'
  | 'lamp'
  | 'fish'
  | 'violin'
  | 'pylon'
  | 'ladle'
  | 'you'
  | 'door'
  | 'letter'
  | 'coat';
export type Layout = 'burst' | 'diag' | 'circle' | 'horizon' | 'stripes' | 'type' | 'frame' | 'night';
export interface PosterSpec {
  motif: Motif;
  second?: Motif;
  layout: Layout;
  pal: number;
  top?: string;
  main: string;
  sub?: string;
  year: number;
}
const PAL: [string, string, string, string, string][] = [
  // Papier, Hauptfarbe, Dunkel, Akzent, Hell
  ['#d9cba4', '#a8231f', '#1f1c1a', '#c08a2e', '#efe3c2'],
  ['#cfc6ae', '#8c1c1c', '#232c38', '#4d6d86', '#ece3cc'],
  ['#1f2a3a', '#b5291f', '#0f141c', '#d0a13c', '#e2d7b8'],
  ['#d6b36a', '#9c2018', '#2a1c14', '#3d5b52', '#f0dfae'],
  ['#c9d0c8', '#24504e', '#17211f', '#b0321f', '#eef0e4'],
  ['#b22a20', '#e4d3a6', '#241312', '#d99a2b', '#f5e9c6'],
  ['#dccfb2', '#2b4c6f', '#161d27', '#b22c22', '#f3ead2'],
  ['#2a2320', '#a32419', '#120e0c', '#cf9434', '#d9c9a4'],
  ['#cdbf9f', '#5c3a24', '#211710', '#a92a1e', '#ece0c0'],
  ['#a9b6bd', '#1c3248', '#101820', '#a8271d', '#e9eef0'],
];
const poly = (g: C2, p: number[], c: string): void => {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
  g.fill();
};
const circ = (g: C2, x: number, y: number, r: number, c: string): void => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
};
const ell = (g: C2, x: number, y: number, a: number, b: number, c: string, r = 0): void => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, a, b, r, 0, 7);
  g.fill();
};
const line = (g: C2, p: number[], w: number, c: string): void => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.stroke();
};
const path = (g: C2, d: string, c: string): void => {
  g.fillStyle = c;
  g.fill(new Path2D(d));
};
export function starPath(g: C2, x: number, y: number, r: number, c: string, k = 0.4): void {
  const p: number[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5,
      q = i % 2 ? r * k : r;
    p.push(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  poly(g, p, c);
}
/**
 * Hammer und Sichel nach dem Muster der Staatsflagge: Sichelgriff unten links, Schneide nach rechts oben geschwungen und zur
 * Spitze hin schmaler; der Hammer liegt darueber, Kopf oben links, Stiel nach unten rechts. s = Seitenlaenge des Quadrats.
 * `bg` zieht eine feine Trennlinie um den Hammer, wo er die Sichel kreuzt.
 */
export function hammerSickle(g: C2, x: number, y: number, s: number, c: string, bg?: string): void {
  g.save();
  g.translate(x, y);
  g.scale(s / 100, s / 100);
  g.fillStyle = c;
  // Schneide: aeusserer Kreis, innere Kante versetzt; Dicke waechst bis zur Mitte und laeuft in die Spitze aus
  const N = 44,
    a0 = -2.12,
    a1 = 2.28,
    R = 43,
    out: number[] = [],
    inn: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N,
      a = a0 + (a1 - a0) * t,
      w = 15.5 * Math.sin(Math.PI * Math.pow(t, 0.72)) ** 0.8 * (1 - 0.18 * t) + 5.2 * t ** 3,
      ox = 4 + Math.cos(a) * R,
      oy = -4 + Math.sin(a) * R * 0.98;
    out.push(ox, oy);
    inn.push(4 + Math.cos(a) * (R - w), -4 + Math.sin(a) * (R - w) * 0.98);
  }
  const P = [...out];
  for (let i = N; i >= 0; i--) P.push(inn[i * 2], inn[i * 2 + 1]);
  poly(g, P, c);
  // Zwinge und Griff
  g.save();
  g.translate(-23.5, 28.5);
  g.rotate((Math.PI / 4) * 3);
  g.fillRect(-3, -3.6, 9, 7.2);
  g.beginPath();
  g.moveTo(5, -4.6);
  g.lineTo(23, -6.4);
  g.quadraticCurveTo(28.5, 0, 23, 6.4);
  g.lineTo(5, 4.6);
  g.fill();
  g.restore();
  // Hammer
  g.rotate(-Math.PI / 4);
  const H = (): void => {
    g.beginPath();
    g.rect(-4.6, -34, 9.2, 86);
    g.moveTo(-20, -52);
    g.lineTo(15, -52);
    g.lineTo(23, -43);
    g.lineTo(23, -34);
    g.lineTo(-20, -34);
    g.closePath();
  };
  if (bg) {
    H();
    g.strokeStyle = bg;
    g.lineWidth = 4.4;
    g.lineJoin = 'round';
    g.stroke();
  }
  g.fillStyle = c;
  H();
  g.fill();
  g.restore();
}
/** Roter Stern mit goldener Einfassung, wie auf der Staatsflagge. */
export function starRim(g: C2, x: number, y: number, r: number, red: string, gold: string): void {
  starPath(g, x, y, r, gold, 0.382);
  starPath(g, x, y, r * 0.68, red, 0.382);
}
/** Staatswappen der UdSSR, vereinfacht: Globus vor der aufgehenden Sonne, Aehrenkranz mit rotem Band, Stern. Radius s/2. */
export function unionEmblem(g: C2, x: number, y: number, s: number, W = '#d9b055', D = '#8a6426', RED = '#a3201c'): void {
  g.save();
  g.translate(x, y);
  g.scale(s / 200, s / 200);
  // Sonne mit Strahlen
  g.save();
  g.beginPath();
  g.arc(0, 0, 76, 0, 7);
  g.clip();
  for (let i = -8; i <= 8; i++) {
    const a = -Math.PI / 2 + i * 0.155;
    poly(
      g,
      [
        Math.cos(a - 0.028) * 20,
        62 + Math.sin(a - 0.028) * 20,
        Math.cos(a) * 92,
        62 + Math.sin(a) * 92,
        Math.cos(a + 0.028) * 20,
        62 + Math.sin(a + 0.028) * 20,
      ],
      W,
    );
  }
  g.restore();
  g.fillStyle = W;
  g.beginPath();
  g.arc(0, 66, 24, Math.PI, 0);
  g.fill();
  // Globus
  const v = g.createRadialGradient(-12, -18, 4, 0, -4, 46);
  v.addColorStop(0, '#9fb6c2');
  v.addColorStop(1, '#41606f');
  g.fillStyle = v;
  g.beginPath();
  g.arc(0, -4, 42, 0, 7);
  g.fill();
  g.strokeStyle = 'rgba(226,204,140,.75)';
  g.lineWidth = 1.4;
  for (const k of [0, 0.42, 0.8, 1]) {
    g.beginPath();
    g.ellipse(0, -4, 42 * k + 0.01, 42, 0, 0, 7);
    g.stroke();
  }
  for (const k of [-0.62, -0.3, 0, 0.3, 0.62]) {
    g.beginPath();
    g.moveTo(-42 * Math.sqrt(1 - k * k), -4 + 42 * k);
    g.lineTo(42 * Math.sqrt(1 - k * k), -4 + 42 * k);
    g.stroke();
  }
  g.fillStyle = 'rgba(190,158,84,.8)';
  for (const [a, b, c, d, e] of [
    [-12, -26, 15, 8, 0.3],
    [16, -18, 17, 11, -0.2],
    [-16, 0, 9, 13, 0.5],
    [14, 8, 9, 14, 0.15],
  ]) {
    g.beginPath();
    g.ellipse(a, b, c, d, e, 0, 7);
    g.fill();
  }
  hammerSickle(g, 0, -4, 66, '#f0cf74', '#5a1712');
  // Aehrenkranz, je Seite acht Windungen des Bandes
  for (const q of [-1, 1]) {
    for (let i = 0; i < 24; i++) {
      const t = i / 23,
        a = Math.PI / 2 - q * (0.24 + t * 2.42),
        r = 76 + Math.sin(t * Math.PI) * 5,
        px = Math.cos(a) * r,
        py = Math.sin(a) * r;
      for (const k of [-1, 0, 1]) {
        g.save();
        g.translate(px, py);
        g.rotate(a - q * (Math.PI / 2 + k * 0.62));
        g.fillStyle = k ? W : D;
        g.beginPath();
        g.ellipse(5, k * 3.4, 8.6, 2.9, 0, 0, 7);
        g.fill();
        g.restore();
      }
    }
    for (let i = 0; i < 7; i++) {
      const a = Math.PI / 2 - q * (0.34 + i * 0.3);
      g.save();
      g.translate(Math.cos(a) * 79, Math.sin(a) * 79);
      g.rotate(a + q * 0.42);
      g.fillStyle = RED;
      g.fillRect(-15, -4.6, 30, 9.2);
      g.fillStyle = 'rgba(255,220,160,.35)';
      g.fillRect(-15, -4.6, 30, 1.6);
      g.restore();
    }
  }
  poly(g, [-30, 74, 30, 74, 22, 96, 0, 88, -22, 96], RED);
  poly(g, [-30, 74, 30, 74, 27, 82, -27, 82], '#c23a2c');
  starRim(g, 0, -84, 15, '#c22a20', '#f0cf74');
  g.restore();
}
/** Motive im Feld -100..100 (x), -100..100 (y). a = Hauptfarbe, d = dunkel, h = hell, k = Akzent. */
const M: Record<Motif, (g: C2, a: string, d: string, h: string, k: string) => void> = {
  miner: (g, a, d, h, k) => {
    path(g, 'M-70 100 L-62 44 Q-40 22 -18 18 L18 18 Q44 22 64 46 L74 100Z', d);
    path(g, 'M-26 24 L-30 -22 Q-30 -48 0 -50 Q32 -48 32 -20 L26 8 Q14 32 -2 32 Q-18 32 -26 24Z', h);
    path(g, 'M4 -50 Q32 -46 32 -20 L26 8 Q14 32 0 32 L6 6 L18 0 L8 -14Z', a);
    path(g, 'M-40 -34 Q-38 -78 0 -80 Q40 -78 42 -34 L52 -28 L-50 -28Z', d);
    circ(g, 0, -52, 12, k);
    circ(g, 0, -52, 6, h);
    poly(g, [-14, -14, -2, -14, -2, -9, -14, -9], d);
    poly(g, [10, -14, 24, -14, 24, -9, 10, -9], d);
    line(g, [-10, 16, 12, 16], 3, d);
    line(g, [50, 88, 78, -60], 8, k);
    path(g, 'M40 -58 Q78 -92 112 -50 Q78 -72 44 -48Z', d);
  },
  hammer: (g, a, d, h, k) => {
    path(g, 'M-30 100 L-24 20 L30 20 L38 100Z', a);
    path(g, 'M-34 34 Q-42 -6 -22 -14 L26 -16 Q44 -8 38 34 Q2 48 -34 34Z', h);
    for (let i = 0; i < 4; i++) line(g, [-22 + i * 15, -8, -20 + i * 15, 18], 3, d);
    g.save();
    g.rotate(0.35);
    poly(g, [-7, -92, 7, -92, 7, 60, -7, 60], k);
    poly(g, [-44, -98, 40, -98, 40, -64, -44, -64], d);
    poly(g, [-44, -98, -30, -98, -30, -64, -44, -64], a);
    g.restore();
  },
  sickle: (g, a, d, h, k) => {
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const x = s * (18 + i * 16);
        line(g, [0, 96, x, -30 + i * 14], 4, k);
        for (let j = 0; j < 6; j++)
          for (const q of [-1, 1]) ell(g, x * (0.62 + j * 0.076) + q * 6, 18 - j * 15 + i * 12, 4.5, 10, k, q * 0.5);
      }
    g.strokeStyle = d;
    g.lineWidth = 13;
    g.beginPath();
    g.arc(0, -8, 56, -0.9, 2.6);
    g.stroke();
    line(g, [-50, 22, -74, 52], 15, a);
    void h;
  },
  factory: (g, a, d, h, k) => {
    circ(g, 30, -34, 46, k);
    path(g, 'M-100 100 V10 L-70 -14 V10 L-40 -14 V10 L-10 -14 V10 H20 V-10 H100 V100Z', d);
    for (const [x, t] of [
      [-60, -70],
      [-20, -90],
      [54, -64],
    ]) {
      poly(g, [x - 7, 20, x - 5, t, x + 5, t, x + 7, 20], a);
      for (let i = 0; i < 5; i++) ell(g, x + 8 + i * 11, t - 6 - i * 5, 9 + i * 3.4, 6 + i * 2, h, -0.2);
    }
    for (let i = 0; i < 8; i++) poly(g, [-88 + i * 24, 40, -74 + i * 24, 40, -74 + i * 24, 58, -88 + i * 24, 58], i % 3 ? h : k);
  },
  gear: (g, a, d, h, k) => {
    for (let i = 0; i < 12; i++) {
      g.save();
      g.rotate((i * Math.PI) / 6);
      g.fillStyle = d;
      g.fillRect(-10, -92, 20, 26);
      g.restore();
    }
    circ(g, 0, 0, 74, d);
    circ(g, 0, 0, 50, h);
    circ(g, 0, 0, 46, a);
    starPath(g, 0, 0, 36, k);
  },
  rocket: (g, a, d, h, k) => {
    path(g, 'M-20 60 Q0 130 20 60Z', k);
    path(g, 'M-10 60 Q0 100 10 60Z', h);
    path(g, 'M0 -100 Q28 -58 24 20 L20 62 H-20 L-24 20 Q-28 -58 0 -100Z', h);
    path(g, 'M0 -100 Q28 -58 24 20 L20 62 H0Z', a);
    path(g, 'M-24 14 L-50 70 L-20 56Z', d);
    path(g, 'M24 14 L50 70 L20 56Z', d);
    circ(g, 0, -34, 11, d);
    circ(g, 0, -34, 6, k);
  },
  orbit: (g, a, d, h, k) => {
    circ(g, 0, 26, 62, d);
    path(g, 'M-40 4 Q-16 -18 8 0 Q26 20 2 36 Q-26 40 -40 4Z', a);
    g.strokeStyle = h;
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(0, 26, 98, 34, -0.45, 0, 7);
    g.stroke();
    circ(g, 62, -36, 14, k);
    for (const q of [0.4, 0.8, 1.2, 1.6]) line(g, [62, -36, 62 + Math.cos(q) * 48, -36 - Math.sin(q) * 40], 2.4, h);
    starPath(g, -58, -66, 14, k);
  },
  ship: (g, a, d, h, k) => {
    path(g, 'M0 -70 L52 -40 Q48 40 0 84 Q-48 40 -52 -40Z', d);
    path(g, 'M0 -70 L52 -40 Q48 40 0 84Z', a);
    poly(g, [-26, -52, -26, -92, 26, -92, 26, -52, 0, -68], h);
    poly(g, [-9, -92, -7, -112, 7, -112, 9, -92], k);
    circ(g, -26, -20, 5, h);
    circ(g, 26, -20, 5, h);
    for (let i = 0; i < 3; i++)
      path(
        g,
        `M-100 ${62 + i * 14} Q-75 ${48 + i * 14} -50 ${62 + i * 14} T0 ${62 + i * 14} T50 ${62 + i * 14} T100 ${62 + i * 14} V${70 + i * 14} H-100Z`,
        i % 2 ? h : k,
      );
  },
  anchor: (g, a, d, h, k) => {
    g.strokeStyle = d;
    g.lineWidth = 12;
    g.beginPath();
    g.arc(0, -70, 16, 0, 7);
    g.stroke();
    line(g, [0, -54, 0, 76], 14, d);
    line(g, [-36, -34, 36, -34], 12, d);
    g.lineWidth = 14;
    g.beginPath();
    g.arc(0, 18, 60, 0.2, Math.PI - 0.2);
    g.stroke();
    poly(g, [-78, 8, -44, 18, -66, 48], d);
    poly(g, [78, 8, 44, 18, 66, 48], d);
    g.strokeStyle = a;
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(0, -84);
    g.bezierCurveTo(80, -60, -70, -10, 10, 20);
    g.bezierCurveTo(70, 44, -30, 60, 20, 98);
    g.stroke();
    void h;
    void k;
  },
  crane: (g, a, d, h, k) => {
    circ(g, -34, -40, 38, k);
    poly(g, [-10, 100, 0, -80, 12, -80, 22, 100], d);
    for (let i = 0; i < 6; i++) line(g, [-8 + i, 80 - i * 28, 18 - i * 1.4, 56 - i * 28], 3, h);
    poly(g, [-70, -82, 100, -74, 100, -64, -70, -66], a);
    line(g, [4, -112, 92, -74], 3, d);
    line(g, [4, -112, -66, -80], 3, d);
    poly(g, [-74, -66, -50, -66, -50, -42, -74, -42], d);
    line(g, [80, -66, 80, 0], 2.4, d);
    poly(g, [54, 0, 106, 0, 106, 18, 54, 18], a);
  },
  train: (g, a, d, h, k) => {
    path(g, 'M-56 90 L-46 -40 Q0 -86 46 -40 L56 90Z', d);
    path(g, 'M0 -64 Q26 -62 46 -40 L56 90 H0Z', a);
    poly(g, [-34, -28, -5, -34, -5, -4, -36, -2], h);
    poly(g, [5, -34, 34, -28, 36, -2, 5, -4], h);
    starPath(g, 0, 24, 20, k);
    circ(g, -32, 56, 10, k);
    circ(g, 32, 56, 10, k);
    circ(g, 0, -52, 7, k);
    poly(g, [-64, 90, 64, 90, 78, 104, -78, 104], d);
  },
  tram: (g, a, d, h, k) => {
    line(g, [-90, -84, 90, -96], 2.4, d);
    line(g, [0, -60, -18, -76, 6, -90], 4, d);
    path(g, 'M-50 84 V-46 Q-50 -60 -34 -60 H34 Q50 -60 50 -46 V84Z', a);
    poly(g, [-50, 14, 50, 14, 50, 84, -50, 84], d);
    poly(g, [-40, -44, -4, -44, -4, 4, -40, 4], h);
    poly(g, [4, -44, 40, -44, 40, 4, 4, 4], h);
    circ(g, 0, 40, 13, k);
    poly(g, [-60, 84, 60, 84, 60, 92, -60, 92], d);
  },
  mother: (g, a, d, h, k) => {
    path(g, 'M-64 100 Q-66 26 -28 6 Q-40 -30 -14 -58 Q20 -76 34 -44 Q42 -20 26 0 Q60 20 62 100Z', a);
    ell(g, 2, -30, 20, 27, h, 0.12);
    path(g, 'M-20 -30 Q-20 -64 8 -62 Q34 -58 26 -26 Q18 -48 -2 -46 Q-16 -44 -20 -30Z', d);
    ell(g, 26, 34, 17, 19, h);
    path(g, 'M8 40 Q10 14 30 14 Q48 18 44 40 Q36 26 22 28Z', k);
    path(g, 'M-34 40 Q0 78 50 52 L54 70 Q0 100 -44 62Z', d);
  },
  worker: (g, a, d, h, k) => {
    path(g, 'M-78 100 Q-70 46 -24 34 L30 30 Q66 44 80 100Z', d);
    path(g, 'M-24 40 L-26 -4 Q-34 -44 -4 -62 L30 -58 L42 -20 L36 4 L30 28 L6 38Z', h);
    path(g, 'M-4 -62 L-26 -40 L-26 -4 L-24 40 L4 36 L-4 6 L8 -10 L-8 -26Z', a);
    path(g, 'M-36 -40 Q-36 -84 6 -84 Q40 -80 44 -48 L58 -40 L-20 -34Z', d);
    poly(g, [14, -26, 34, -26, 32, -20, 16, -20], d);
    line(g, [18, 12, 34, 10], 3, d);
    starPath(g, 6, -62, 9, k);
  },
  hush: (g, a, d, h, k) => {
    path(g, 'M-74 100 Q-62 40 -20 30 L24 30 Q60 42 72 100Z', d);
    path(g, 'M-34 -10 Q-34 -66 2 -68 Q38 -66 36 -8 Q30 42 2 44 Q-28 40 -34 -10Z', h);
    path(g, 'M2 -68 Q38 -66 36 -8 Q30 42 2 44 L6 14 L16 4 L4 -20Z', k);
    path(g, 'M-46 6 Q-56 -90 4 -92 Q62 -88 48 10 Q48 -46 10 -54 Q-30 -48 -46 6Z', a);
    poly(g, [-20, -20, -6, -20, -6, -15, -20, -15], d);
    poly(g, [12, -20, 26, -20, 26, -15, 12, -15], d);
    ell(g, 3, 20, 12, 5, a);
    path(g, 'M-3 100 L-4 14 Q2 6 8 14 L12 100Z', h);
    line(g, [-4, 30, -4, 96], 2.4, d);
  },
  eye: (g, a, d, h, k) => {
    path(g, 'M-98 0 Q0 -84 98 0 Q0 84 -98 0Z', h);
    circ(g, 0, 0, 42, a);
    circ(g, 0, 0, 22, d);
    circ(g, -10, -12, 8, h);
    g.strokeStyle = d;
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(-98, 0);
    g.quadraticCurveTo(0, -84, 98, 0);
    g.stroke();
    for (let i = -4; i <= 4; i++) line(g, [i * 19, -46 + Math.abs(i) * 4.4, i * 25, -76 + Math.abs(i) * 6], 5, d);
    void k;
  },
  book: (g, a, d, h, k) => {
    for (let i = 0; i < 9; i++) {
      const q = -Math.PI * (0.12 + i * 0.095);
      poly(g, [0, 0, Math.cos(q) * 110, Math.sin(q) * 110, Math.cos(q - 0.12) * 110, Math.sin(q - 0.12) * 110], k);
    }
    path(g, 'M0 18 Q-44 -8 -90 8 V72 Q-44 56 0 82Z', h);
    path(g, 'M0 18 Q44 -8 90 8 V72 Q44 56 0 82Z', a);
    path(g, 'M-90 72 Q-44 56 0 82 Q44 56 90 72 V82 Q44 66 0 92 Q-44 66 -90 82Z', d);
    for (let i = 0; i < 4; i++) line(g, [-76, 22 + i * 11, -16, 28 + i * 12], 3, d);
  },
  dove: (g, a, d, h, k) => {
    path(
      g,
      'M-92 6 Q-50 24 -20 6 Q-54 -52 -26 -92 Q14 -56 24 -14 Q50 -40 74 -22 L94 -18 L76 -8 Q70 34 20 44 Q-6 64 -58 58 Q-34 46 -28 36 Q-64 34 -92 6Z',
      h,
    );
    path(g, 'M-20 6 Q-54 -52 -26 -92 Q14 -56 24 -14 Q8 8 -20 6Z', a);
    circ(g, 66, -16, 3.6, d);
    line(g, [92, -16, 108, 4, 100, 18], 3, d);
    ell(g, 108, 0, 4, 9, k, 0.4);
  },
  atom: (g, a, d, h, k) => {
    for (let i = 0; i < 3; i++) {
      g.strokeStyle = [a, d, h][i];
      g.lineWidth = 7;
      g.beginPath();
      g.ellipse(0, 0, 92, 32, (i * Math.PI) / 3, 0, 7);
      g.stroke();
      circ(g, Math.cos((i * Math.PI) / 3) * 92, Math.sin((i * Math.PI) / 3) * 92, 9, k);
    }
    circ(g, 0, 0, 19, a);
    circ(g, -5, -5, 6, h);
  },
  dam: (g, a, d, h, k) => {
    poly(g, [-100, -20, 100, -44, 100, 60, -100, 84], d);
    for (let i = 0; i < 6; i++) {
      path(g, `M${-90 + i * 32} ${4 - i * 4} h18 L${-68 + i * 32} ${78 - i * 4} h-26Z`, h);
    }
    poly(g, [-100, -32, 100, -56, 100, -44, -100, -20], a);
    circ(g, 48, -80, 18, k);
    path(g, 'M-100 80 Q-50 66 0 80 T100 70 V100 H-100Z', a);
  },
  bulb: (g, a, d, h, k) => {
    for (let i = 0; i < 16; i++) {
      const q = (i * Math.PI) / 8;
      line(g, [Math.cos(q) * 66, -20 + Math.sin(q) * 66, Math.cos(q) * 96, -20 + Math.sin(q) * 96], 6, k);
    }
    path(g, 'M-20 46 Q-22 24 -38 8 Q-58 -22 -38 -52 Q0 -84 38 -52 Q58 -22 38 8 Q22 24 20 46Z', h);
    line(g, [-14, 40, -14, -6, -6, -18, 0, -6, 6, -18, 14, -6, 14, 40], 3.4, a);
    for (let i = 0; i < 4; i++) poly(g, [-20, 50 + i * 9, 20, 47 + i * 9, 20, 53 + i * 9, -20, 56 + i * 9], d);
  },
  bread: (g, a, d, h, k) => {
    path(g, 'M-84 40 Q-92 -26 -30 -34 Q40 -50 80 -10 Q96 20 78 46 Q0 66 -84 40Z', k);
    path(g, 'M-84 40 Q-92 -26 -30 -34 Q-60 0 -40 50Z', a);
    for (let i = 0; i < 4; i++) line(g, [-22 + i * 26, -32 + i * 5, -34 + i * 28, 4 + i * 4], 6, d);
    for (const s of [-1, 1]) {
      line(g, [s * 30, 96, s * 86, -70], 3, d);
      for (let j = 0; j < 5; j++) ell(g, s * (64 + j * 5), -6 - j * 15, 4.5, 9, h, s * 0.5);
    }
  },
  hands: (g, a, d, h, k) => {
    path(g, 'M-100 -26 L-40 -22 L6 -8 L30 14 L20 30 L-6 18 L-14 34 L-100 40Z', a);
    path(g, 'M100 -30 L44 -26 L0 -14 L-26 10 L-14 26 L10 14 L40 34 L100 34Z', h);
    for (let i = 0; i < 3; i++) line(g, [10 + i * 9, 20 + i * 3, 0 + i * 10, 34 + i * 3], 8, h);
    poly(g, [-100, -34, -78, -34, -78, 48, -100, 48], d);
    poly(g, [78, -38, 100, -38, 100, 42, 78, 42], k);
  },
  mask: (g, a, d, h, k) => {
    path(g, 'M-70 -60 Q-20 -40 24 -62 Q34 20 -18 54 Q-68 26 -70 -60Z', h);
    path(g, 'M-20 -50 Q24 -30 78 -46 Q80 40 26 70 Q4 58 -8 40 Q28 10 20 -42Z', a);
    path(g, 'M-54 -30 Q-42 -42 -30 -30 Q-42 -22 -54 -30Z', d);
    path(g, 'M-12 -32 Q0 -44 12 -34 Q0 -24 -12 -32Z', d);
    path(g, 'M-46 8 Q-20 40 6 6 Q-20 20 -46 8Z', d);
    path(g, 'M34 -16 Q46 -6 58 -16 Q46 -26 34 -16Z', d);
    path(g, 'M14 40 Q34 18 58 34 Q34 30 14 40Z', d);
    starPath(g, -20, -84, 13, k);
  },
  dancer: (g, a, d, h, k) => {
    circ(g, 6, -74, 10, d);
    path(g, 'M-2 -62 L14 -62 L16 -22 L0 -22Z', h);
    ell(g, 8, -14, 58, 13, a, -0.1);
    ell(g, 8, -18, 44, 8, h, -0.1);
    line(g, [10, -8, 12, 40, 8, 96], 8, h);
    line(g, [6, -8, -30, 24, 6, 44], 7, h);
    line(g, [2, -58, -30, -84, -14, -104], 6, h);
    line(g, [12, -58, 46, -84, 26, -106], 6, h);
    void d;
    void k;
  },
  skier: (g, a, d, h, k) => {
    path(g, 'M-100 60 L100 10 V100 H-100Z', h);
    circ(g, 20, -56, 12, k);
    path(g, 'M-6 6 L6 -44 L30 -42 L24 4Z', a);
    line(g, [0, 4, 24, 26, 4, 44], 11, d);
    line(g, [14, 2, -20, 24, -40, 46], 11, d);
    line(g, [-70, 60, 58, 22], 5, d);
    line(g, [-40, 74, 86, 40], 5, d);
    line(g, [28, -36, 48, -14], 8, a);
    line(g, [48, -20, 26, 46], 3, d);
    line(g, [6, -38, -22, -20], 8, a);
    line(g, [-22, -26, -56, 40], 3, d);
  },
  ear: (g, a, d, h, k) => {
    path(g, 'M-30 80 Q-62 10 -48 -40 Q-26 -92 26 -78 Q74 -56 54 -2 Q44 22 22 34 Q10 70 -8 84Z', h);
    g.strokeStyle = d;
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(-20, 52);
    g.bezierCurveTo(-36, -20, -30, -56, 12, -54);
    g.bezierCurveTo(44, -44, 34, -8, 8, 8);
    g.stroke();
    for (let i = 0; i < 3; i++) {
      g.strokeStyle = a;
      g.lineWidth = 6;
      g.beginPath();
      g.arc(-70, -10, 26 + i * 16, 2.4, 3.9);
      g.stroke();
    }
    path(g, 'M62 40 h34 v14 h-10 v20 h-14 v-20 h-10Z', k);
  },
  clock: (g, a, d, h, k) => {
    circ(g, 0, 0, 84, d);
    circ(g, 0, 0, 74, h);
    for (let i = 0; i < 12; i++) {
      g.save();
      g.rotate((i * Math.PI) / 6);
      g.fillStyle = d;
      g.fillRect(-3, -70, 6, i % 3 ? 9 : 17);
      g.restore();
    }
    line(g, [0, 0, -23, -40], 9, a);
    line(g, [0, 0, 56, 18], 6, d);
    circ(g, 0, 0, 8, k);
  },
  light: (g, a, d, h, k) => {
    poly(g, [0, -58, 112, -96, 112, -26], k);
    poly(g, [0, -58, -112, -80, -112, -40], k);
    path(g, 'M-24 78 L-14 -40 H14 L24 78Z', h);
    path(g, 'M-22 50 L-19 16 H19 L22 50Z', a);
    path(g, 'M-17 -10 L-15 -36 H15 L17 -10Z', a);
    poly(g, [-18, -46, 18, -46, 18, -38, -18, -38], d);
    poly(g, [-12, -70, 12, -70, 12, -46, -12, -46], h);
    path(g, 'M-15 -70 L0 -88 L15 -70Z', d);
    path(g, 'M-90 100 Q-60 70 0 74 Q60 70 90 100Z', d);
  },
  compass: (g, a, d, h, k) => {
    circ(g, 0, 0, 86, d);
    circ(g, 0, 0, 77, h);
    for (let i = 0; i < 8; i++) {
      const q = (i * Math.PI) / 4,
        r = i % 2 ? 38 : 68;
      poly(g, [Math.cos(q) * r, Math.sin(q) * r, Math.cos(q + 0.4) * 14, Math.sin(q + 0.4) * 14, 0, 0], a);
      poly(g, [Math.cos(q) * r, Math.sin(q) * r, Math.cos(q - 0.4) * 14, Math.sin(q - 0.4) * 14, 0, 0], d);
    }
    circ(g, 0, 0, 7, k);
  },
  drill: (g, a, d, h, k) => {
    path(g, 'M-60 100 L-52 20 Q-20 6 8 18 L40 30 L30 100Z', d);
    circ(g, -14, -16, 21, h);
    path(g, 'M-40 -20 Q-36 -48 -12 -48 Q14 -46 16 -20 L26 -14 L-44 -12Z', a);
    line(g, [10, 32, 56, 34], 16, d);
    poly(g, [48, 18, 92, 24, 92, 48, 48, 50], a);
    poly(g, [92, 30, 116, 35, 92, 42], d);
    for (let i = 0; i < 6; i++) line(g, [112, 36, 100 + i * 5, 4 + i * 13], 2.6, k);
  },
  flake: (g, a, d, h, k) => {
    for (let i = 0; i < 6; i++) {
      g.save();
      g.rotate((i * Math.PI) / 3);
      line(g, [0, 0, 0, -92], 7, h);
      for (const y of [-36, -58, -76]) {
        line(g, [0, y, -17, y - 15], 6, h);
        line(g, [0, y, 17, y - 15], 6, h);
      }
      g.restore();
    }
    starPath(g, 0, 0, 24, a);
    void d;
    void k;
  },
  peaks: (g, a, d, h, k) => {
    circ(g, 36, -56, 24, k);
    poly(g, [-112, 70, -44, -58, 14, 34, 44, -22, 112, 70], d);
    poly(g, [-44, -58, -62, -24, -46, -32, -36, -18, -22, -24], h);
    poly(g, [44, -22, 34, -4, 46, -8, 56, -4], h);
    poly(g, [-112, 70, -44, -58, -50, 70], a);
    path(g, 'M-112 70 H112 V100 H-112Z', a);
  },
  sword: (g, a, d, h, k) => {
    for (let i = 0; i < 9; i++) {
      const q = -Math.PI / 2 + (i - 4) * 0.3;
      poly(g, [0, 30, Math.cos(q) * 125, 30 + Math.sin(q) * 125, Math.cos(q + 0.13) * 125, 30 + Math.sin(q + 0.13) * 125], k);
    }
    poly(g, [0, -108, 10, -86, 8, 40, -8, 40, -10, -86], h);
    poly(g, [0, -108, 10, -86, 8, 40, 0, 40], d);
    poly(g, [-34, 40, 34, 40, 34, 50, -34, 50], a);
    poly(g, [-6, 50, 6, 50, 6, 84, -6, 84], a);
    starPath(g, 0, 45, 13, k);
    circ(g, 0, 90, 9, a);
  },
  carnation: (g, a, d, h, k) => {
    for (const [x, y, r] of [
      [-30, -50, -0.25],
      [28, -62, 0.2],
      [2, -26, 0],
    ] as const) {
      line(g, [x, y, x * 0.3, 96], 5, d);
      g.save();
      g.translate(x, y);
      g.rotate(r);
      for (let i = 0; i < 9; i++) ell(g, Math.cos(i * 0.7) * 13, Math.sin(i * 0.7) * 10, 13, 9, i % 2 ? a : k, i * 0.7);
      circ(g, 0, 0, 9, a);
      path(g, 'M-9 12 L9 12 L5 32 L-5 32Z', d);
      g.restore();
    }
    path(g, 'M-40 100 Q0 60 40 100Z', h);
  },
  tower: (g, a, d, h, k) => {
    circ(g, 0, -20, 74, k);
    path(g, 'M-90 100 V44 H-62 V22 H-40 V-14 H-24 V-44 H-12 V-70 L0 -108 L12 -70 V-44 H24 V-14 H40 V22 H62 V44 H90 V100Z', d);
    path(g, 'M0 -108 L12 -70 V-44 H24 V-14 H40 V22 H62 V44 H90 V100 H0Z', a);
    for (let j = 0; j < 6; j++)
      for (let i = -2; i <= 2; i++)
        if (Math.abs(i) * 10 < 12 + j * 12)
          poly(g, [i * 11 - 2.4, -36 + j * 21, i * 11 + 2.4, -36 + j * 21, i * 11 + 2.4, -25 + j * 21, i * 11 - 2.4, -25 + j * 21], h);
    starPath(g, 0, -108, 11, a);
  },
  metro: (g, a, d, h, k) => {
    circ(g, 0, 0, 90, d);
    circ(g, 0, 0, 66, h);
    path(g, 'M-80 100 L-26 20 H26 L80 100Z', d);
    path(g, 'M-58 44 L-34 -48 L0 14 L34 -48 L58 44 H40 L30 2 L6 44 H-6 L-30 2 L-40 44Z', a);
    circ(g, -46, 92, 6, k);
    circ(g, 46, 92, 6, k);
  },
  flask: (g, a, d, h, k) => {
    path(g, 'M-16 -80 H16 V-28 L58 66 Q58 86 36 88 H-36 Q-58 86 -58 66 L-16 -28Z', h);
    path(g, 'M-34 14 H34 L58 66 Q58 86 36 88 H-36 Q-58 86 -58 66Z', a);
    poly(g, [-22, -90, 22, -90, 22, -78, -22, -78], d);
    circ(g, -12, 46, 9, k);
    circ(g, 14, 60, 6, h);
    circ(g, 8, 32, 5, h);
    circ(g, 0, -4, 5, k);
  },
  star: (g, a, d, h, k) => {
    starPath(g, 0, 0, 98, d);
    starPath(g, 0, 0, 86, a);
    starPath(g, 0, 0, 38, k);
    void h;
  },
  lamp: (g, a, d, h, k) => {
    poly(g, [-40, -44, -96, 100, 16, 100], k);
    line(g, [40, 100, 40, -66, 8, -86, -40, -66], 9, d);
    path(g, 'M-66 -44 Q-64 -72 -40 -72 Q-16 -72 -14 -44Z', a);
    ell(g, -40, -43, 17, 6, h);
    path(g, 'M-52 100 L-48 40 Q-40 28 -32 40 L-28 100Z', d);
    circ(g, -40, 24, 10, d);
  },
  fish: (g, a, d, h, k) => {
    for (const [y, s] of [
      [-46, 1],
      [6, -1],
      [56, 1],
    ]) {
      g.save();
      g.translate(0, y);
      g.scale(s, 1);
      path(g, 'M-84 0 Q-30 -36 44 -4 L84 -26 L76 0 L84 26 L44 4 Q-30 36 -84 0Z', s > 0 ? h : a);
      circ(g, -58, -4, 5, d);
      for (let i = 0; i < 4; i++) {
        g.strokeStyle = d;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(-36 + i * 18, 0, 12, -1, 1);
        g.stroke();
      }
      g.restore();
    }
    void k;
  },
  violin: (g, a, d, h, k) => {
    g.save();
    g.rotate(0.5);
    path(g, 'M0 -20 Q34 -26 32 4 Q24 18 32 32 Q48 80 0 86 Q-48 80 -32 32 Q-24 18 -32 4 Q-34 -26 0 -20Z', a);
    poly(g, [-6, -108, 6, -108, 5, 36, -5, 36], d);
    for (const x of [-3, 0, 3]) line(g, [x, -100, x, 66], 1, h);
    for (const s of [-1, 1]) line(g, [s * 16, 18, s * 13, 42], 4, d);
    g.restore();
    line(g, [-86, 40, 80, -56], 5, k);
  },
  pylon: (g, a, d, h, k) => {
    circ(g, 0, -30, 58, k);
    for (const [x, s] of [
      [0, 1],
      [-70, 0.55],
      [66, 0.45],
    ]) {
      g.save();
      g.translate(x, 100);
      g.scale(s, s);
      line(g, [-30, 0, -5, -170, 5, -170, 30, 0], 6, d);
      for (let i = 0; i < 6; i++) {
        const w = 27 - i * 3.8,
          q = 27 - (i + 1) * 3.8;
        line(g, [-w, -10 - i * 24, q, -34 - i * 24], 3, d);
        line(g, [w, -10 - i * 24, -q, -34 - i * 24], 3, d);
      }
      line(g, [-44, -136, 44, -136], 6, a);
      line(g, [-32, -162, 32, -162], 6, a);
      g.restore();
    }
    line(g, [-110, -10, 0, -36, 110, -14], 2.4, d);
    void h;
  },
  ladle: (g, a, d, h, k) => {
    path(g, 'M-20 -92 L60 -92 L48 -30 L-8 -30Z', d);
    line(g, [20, -112, 20, -92], 8, d);
    path(g, 'M-8 -36 Q-40 -20 -44 60 L-26 60 Q-22 -10 10 -30Z', k);
    path(g, 'M-4 -34 Q-34 -16 -38 60 L-31 60 Q-26 -10 6 -30Z', h);
    poly(g, [-84, 60, 16, 60, 6, 100, -74, 100], a);
    for (let i = 0; i < 12; i++)
      line(g, [-34, 58, -34 + Math.cos(i * 0.55 + 3.3) * 50, 58 - Math.abs(Math.sin(i * 0.55 + 3.3)) * 46], 2.4, k);
    circ(g, 72, 30, 14, h);
    path(g, 'M46 100 Q50 46 74 44 Q98 46 100 100Z', d);
  },
  you: (g, a, d, h, k) => {
    path(g, 'M-78 100 Q-70 44 -26 34 L28 34 Q70 44 80 100Z', d);
    path(g, 'M-28 -18 L30 -18 Q34 28 2 42 Q-30 30 -28 -18Z', h);
    path(g, 'M2 -18 H30 Q34 28 2 42Z', a);
    path(g, 'M-48 -14 Q-58 -76 0 -80 Q58 -76 50 -14 L34 -16 L32 -30 H-30 L-32 -16Z', d);
    path(g, 'M-34 -30 Q0 -66 36 -30Z', k);
    circ(g, -11, -2, 5.4, '#050505');
    circ(g, 15, -2, 5.4, '#050505');
    line(g, [-6, 24, 12, 24], 3, d);
  },
  door: (g, a, d, h, k) => {
    poly(g, [-48, 100, -48, -90, 48, -90, 48, 100], d);
    poly(g, [-38, 100, -38, -80, 38, -80, 38, 100], '#060606');
    poly(g, [-38, 100, -38, -80, 4, -62, 4, 100], a);
    circ(g, -6, 14, 5, k);
    poly(g, [4, 100, 38, 100, 92, 118, 30, 118], h);
    path(g, 'M14 100 L15 30 Q21 18 27 30 L29 100Z', d);
    circ(g, 21, 14, 8, d);
  },
  letter: (g, a, d, h, k) => {
    g.save();
    g.rotate(-0.12);
    poly(g, [-84, -46, 84, -46, 84, 56, -84, 56], h);
    poly(g, [-84, -46, 0, 18, 84, -46], a);
    line(g, [-84, 56, -16, 8], 3, d);
    line(g, [84, 56, 16, 8], 3, d);
    poly(g, [48, 18, 76, 18, 76, 48, 48, 48], k);
    g.restore();
    path(g, 'M20 100 L34 34 L46 34 L58 100Z', d);
    circ(g, 40, 24, 11, d);
  },
  coat: (g, a, d, h, k) => {
    circ(g, 0, -40, 70, k);
    path(g, 'M-20 100 L-26 30 Q-52 20 -56 -20 L-58 100Z', d);
    path(g, 'M-58 100 L-50 -14 Q-40 -44 -14 -48 L14 -48 Q40 -44 50 -14 L58 100Z', d);
    path(g, 'M-26 -78 Q-34 -96 0 -98 Q34 -96 26 -78 L22 -70 H-22Z', d);
    poly(g, [-25, -78, 25, -78, 23, -70, -23, -70], a);
    path(g, 'M-17 -70 H17 L13 -48 Q0 -42 -13 -48Z', '#0a0808');
    for (let i = 0; i < 4; i++) {
      circ(g, -10, -26 + i * 26, 3.4, h);
      circ(g, 12, -26 + i * 26, 3.4, h);
    }
    poly(g, [-50, 14, 50, 14, 51, 24, -51, 24], a);
  },
};
function text(g: C2, t: string, x: number, y: number, size: number, max: number, c: string, sp = 0.04, font = 'Oswald', w = 700): number {
  g.font = `${w} ${size}px ${font}, "Arial Narrow", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  const setLs = (v: number): void => {
    (g as C2 & { letterSpacing: string }).letterSpacing = `${v}px`;
  };
  setLs(size * sp);
  const m = g.measureText(t).width;
  if (m > max) {
    size *= max / m;
    g.font = `${w} ${size}px ${font}, "Arial Narrow", sans-serif`;
    setLs(size * sp);
  }
  g.fillStyle = c;
  g.fillText(t, x + (size * sp) / 2, y);
  setLs(0);
  return size;
}
export function wear(g: C2, W: number, H: number, r: Rng, k = 1): void {
  for (let i = 0; i < 1500 * k; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(20,14,8,${0.05 + r() * 0.09})` : `rgba(255,248,225,${0.04 + r() * 0.08})`;
    g.fillRect(r() * W, r() * H, 1 + r() * 2.5, 1 + r() * 1.5);
  }
  for (let i = 0; i < 7; i++) {
    const x = r() * W,
      y = r() * H,
      q = 24 + r() * 90,
      v = g.createRadialGradient(x, y, 0, x, y, q);
    v.addColorStop(0, `rgba(70,48,20,${0.05 + r() * 0.1})`);
    v.addColorStop(0.85, `rgba(70,48,20,${0.08 + r() * 0.08})`);
    v.addColorStop(1, 'rgba(70,48,20,0)');
    g.fillStyle = v;
    g.fillRect(x - q, y - q, 2 * q, 2 * q);
  }
  g.globalAlpha = 0.5 * k;
  for (const [a, b, c, d] of [
    [W / 2, 0, W / 2 + 1, H],
    [0, H / 3, W, H / 3 + 2],
    [0, (2 * H) / 3, W, (2 * H) / 3 - 1],
  ]) {
    line(g, [a, b, c, d], 1.4, 'rgba(40,28,14,.45)');
    line(g, [a + 2, b + 2, c + 2, d + 2], 1, 'rgba(255,250,232,.35)');
  }
  g.globalAlpha = 1;
  const v = g.createLinearGradient(0, 0, 0, H);
  v.addColorStop(0, 'rgba(60,44,20,.20)');
  v.addColorStop(0.2, 'rgba(0,0,0,0)');
  v.addColorStop(0.8, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(40,28,12,.3)');
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
}
const rgbOf = (c: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
const lum = (c: string): number => {
  const [a, b, d] = rgbOf(c).map((v) => {
    const q = v / 255;
    return q <= 0.03928 ? q / 12.92 : ((q + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * a + 0.7152 * b + 0.0722 * d;
};
/** Kontrastverhaeltnis zweier Druckfarben (WCAG). */
export const contrast = (a: string, b: string): number => {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
/** Erste lesbare Farbe aus der Palette; bis 0.9.1 standen fuenf Losungen Ton in Ton auf dem Grund. */
const ink = (bg: string, need: number, ...c: string[]): string =>
  c.find((q) => contrast(q, bg) >= need) ?? [...c, '#efe4c6', '#14100e'].sort((a, b) => contrast(b, bg) - contrast(a, bg))[0];
/** Grund, auf dem die Losung steht. */
export function groundOf(s: PosterSpec): string {
  const [paper, main, dark] = PAL[s.pal % PAL.length];
  return s.layout === 'burst' || s.layout === 'type'
    ? main
    : s.layout === 'horizon' || s.layout === 'stripes'
      ? dark
      : s.layout === 'night'
        ? '#0b0b0e'
        : paper;
}
export const sloganInk = (s: PosterSpec): string => {
  const [paper, main, dark, , lite] = PAL[s.pal % PAL.length];
  return ink(
    groundOf(s),
    4,
    ...(s.layout === 'frame' ? [main, dark, lite] : s.layout === 'diag' || s.layout === 'circle' ? [dark, lite] : [lite, paper, dark]),
  );
};
/** Rasterdruck: Punkte unter 45 Grad statt weicher Verlaeufe. k(x, y) liefert die Deckung 0..1. */
function halftone(g: C2, W: number, H: number, c: string, k: (x: number, y: number) => number): void {
  const d = W / 54;
  g.fillStyle = c;
  g.beginPath();
  for (let j = 0; j * d * 0.5 < H + d; j++)
    for (let i = 0; i * d < W + d; i++) {
      const x = (i + (j % 2) * 0.5) * d,
        y = j * d * 0.5,
        a = k(x / W, y / H);
      if (a < 0.03) continue;
      const q = Math.sqrt(Math.min(1, a)) * d * 0.56;
      g.moveTo(x + q, y);
      g.arc(x, y, q, 0, 6.3);
    }
  g.fill();
}
/** Stadtsilhouette als lokale Zeile unter dem Motiv: Punkte in Hundertsteln der Breite, Hoehe nach oben. */
const CITY = ['Воркута', 'Норильск', 'Мурманск', 'Ленинград', 'Волгоград', 'Свердловск', 'Новосибирск', 'Магадан', 'Владивосток', 'Москва'];
const SKY: number[][][] = [
  // Workuta: Halde, Foerderturm, Wohnblock
  [
    [0, 0, 0, 5, 14, 17, 22, 14, 30, 4, 36, 0],
    [70, 0, 74, 21, 73, 21, 73, 24, 81, 24, 81, 21, 80, 21, 86, 0],
    [88, 0, 88, 11, 100, 11, 100, 0],
  ],
  // Norilsk: drei Schlote und Hallen
  [
    [0, 0, 0, 9, 10, 9, 10, 13, 18, 9, 18, 13, 26, 9, 26, 0],
    [68, 0, 70, 30, 73, 30, 75, 0],
    [78, 0, 79.5, 25, 82.5, 25, 84, 0],
    [87, 0, 88, 34, 91, 34, 93, 0, 93, 8, 100, 8, 100, 0],
  ],
  // Murmansk: Portalkraene und Schiff
  [
    [0, 0, 3, 7, 26, 7, 30, 0],
    [8, 7, 8, 13, 17, 13, 17, 7],
    [70, 0, 73, 16, 71, 18, 98, 27, 98, 25, 77, 16, 80, 0, 77.5, 0, 75, 12, 72.5, 0],
    [90, 0, 90, 9, 100, 9, 100, 0],
  ],
  // Leningrad: Nadelspitze, Kuppel, Daecher
  [
    [0, 0, 0, 10, 8, 12, 14, 10, 14, 0],
    [16, 0, 16, 14, 19, 14, 20.4, 36, 21.8, 14, 25, 14, 25, 0],
    [72, 0, 72, 10, 76, 10, 77, 17, 82, 23, 82.8, 28, 83.6, 23, 88, 17, 89, 10, 100, 10, 100, 0],
  ],
  // Wolgograd: Figur mit Schwert auf dem Huegel, Staudamm
  [
    [0, 0, 8, 7, 14, 10, 15, 22, 12.6, 38, 13.4, 38, 16.8, 25, 19, 26, 19.6, 22, 24, 20, 19.6, 18, 21, 10, 28, 6, 36, 0],
    [68, 0, 68, 8, 72, 8, 72, 5, 76, 5, 76, 8, 80, 8, 80, 5, 84, 5, 84, 8, 88, 8, 88, 5, 92, 5, 92, 8, 100, 8, 100, 0],
  ],
  // Swerdlowsk: Walzwerk mit Saegedach
  [
    [0, 0, 0, 14, 7, 8, 7, 14, 14, 8, 14, 14, 21, 8, 21, 14, 28, 8, 28, 0],
    [72, 0, 72, 12, 80, 12, 80, 27, 84, 27, 84, 12, 88, 12, 88, 21, 91, 21, 91, 12, 100, 12, 100, 0],
  ],
  // Nowosibirsk: grosse Theaterkuppel, Bus
  [
    [0, 0, 0, 9, 4, 9, 5, 15, 11, 21, 18, 22, 25, 21, 31, 15, 32, 9, 38, 9, 38, 0],
    [74, 1, 74, 9, 97, 9, 98, 5, 98, 1],
  ],
  // Magadan: Bergkette und Leitungsmast
  [
    [0, 0, 0, 10, 9, 20, 16, 12, 24, 24, 34, 8, 40, 0],
    [78, 0, 82, 26, 76, 23, 76, 22, 82, 23.4, 83, 30, 84, 23.4, 90, 22, 90, 23, 84, 26, 88, 0, 85.5, 0, 83, 16, 80.5, 0],
  ],
  // Wladiwostok: Huegelhaeuser, Kran, Bucht
  [
    [0, 0, 0, 20, 7, 20, 7, 15, 14, 15, 14, 10, 22, 10, 22, 5, 32, 5, 36, 0],
    [74, 0, 76, 19, 73, 21, 99, 30, 99, 28, 80, 19, 83, 0, 80.4, 0, 78.6, 12, 76.8, 0],
  ],
  // Moskau: Hochhaus im Zuckerbaeckerstil und Turm
  [
    [0, 0, 0, 10, 6, 10, 6, 17, 11, 17, 11, 25, 14, 25, 16, 38, 18, 25, 21, 25, 21, 17, 26, 17, 26, 10, 32, 10, 32, 0],
    [80, 0, 80, 18, 83, 18, 83, 22, 86, 32, 89, 22, 89, 18, 92, 18, 92, 0],
  ],
];
function skyline(g: C2, level: number, W: number, y: number, c: string): void {
  for (const q of SKY[level - 1] ?? [])
    poly(
      g,
      q.map((v, i) => (i % 2 ? y - (v / 100) * W * 0.62 + 1 : (v / 100) * W)),
      c,
    );
}
/** Druckerzeichen aller Sammelplakate: neun Striche im Kreis, unten rechts. Klein, aber immer an derselben Stelle. */
export function nineMark(g: C2, x: number, y: number, r: number, c: string): void {
  g.strokeStyle = c;
  g.lineCap = 'butt';
  g.lineWidth = r * 0.2;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 - Math.PI / 2;
    g.beginPath();
    g.moveTo(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62);
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    g.stroke();
  }
  circ(g, x, y, r * 0.34, c);
}
export function drawPoster(g: C2, W: number, H: number, s: PosterSpec, seed: number, torn = true): void {
  const [paper, main, dark, acc, lite] = PAL[s.pal % PAL.length],
    r = rng(seed * 7919 + 13),
    m = W * 0.045,
    city = Math.floor(seed / 10);
  g.save();
  g.fillStyle = paper;
  g.fillRect(0, 0, W, H);
  let cx = W / 2,
    cy = H * 0.42,
    sc = W * 0.0037;
  const tc = sloganInk(s),
    bg = groundOf(s);
  const pm = (x: number, y: number, k: number, q: Motif, a = main, d = dark, h = lite, c = acc): void => {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    M[q](g, a, d, h, c);
    g.restore();
  };
  switch (s.layout) {
    case 'burst':
      {
        // Strahlen steigen aus einer Ecke auf: eine Diagonale statt einer Zielscheibe
        const ox = [W * 0.5, W * 0.06, W * 0.94][seed % 3],
          oy = seed % 3 ? H * 0.7 : cy,
          R = Math.hypot(W, H);
        for (let i = 0; i < 28; i++) {
          const a = (i / 28) * Math.PI * 2;
          poly(
            g,
            [ox, oy, ox + Math.cos(a) * R, oy + Math.sin(a) * R, ox + Math.cos(a + 0.112) * R, oy + Math.sin(a + 0.112) * R],
            i % 2 ? acc : paper,
          );
        }
        skyline(g, city, W, H * 0.74, main);
        g.fillStyle = main;
        g.fillRect(0, H * 0.74, W, H * 0.26);
      }
      break;
    case 'diag':
      poly(g, [0, 0, W, 0, W, H * 0.22, 0, H * 0.7], main);
      poly(g, [0, H * 0.7, W, H * 0.22, W, H * 0.27, 0, H * 0.75], dark);
      cx = W * 0.52;
      sc = W * 0.0038;
      halftone(g, W, H * 0.5, dark, (x, y) => Math.max(0, 0.42 - x * 0.35 - y * 1.1));
      break;
    case 'circle':
      circ(g, cx, cy, W * 0.42, dark);
      circ(g, cx, cy, W * 0.395, main);
      circ(g, cx, cy, W * 0.335, paper);
      sc = W * 0.0029;
      break;
    case 'horizon': {
      g.fillStyle = main;
      g.fillRect(0, 0, W, H);
      halftone(g, W, H * 0.68, acc, (_x, y) => (y - 0.42) * 1.5);
      halftone(g, W, H * 0.5, dark, (_x, y) => 1.15 - y * 1.9);
      skyline(g, city, W, H * 0.665, dark);
      poly(g, [0, H * 0.66, W, H * 0.6, W, H, 0, H], dark);
      break;
    }
    case 'stripes':
      for (let i = 0; i < 9; i++)
        if (i % 2) {
          g.fillStyle = i % 4 === 1 ? main : acc;
          g.fillRect((i * W) / 9, 0, W / 9, H * 0.76);
        }
      skyline(g, city, W, H * 0.76, dark);
      g.fillStyle = dark;
      g.fillRect(0, H * 0.76, W, H * 0.24);
      break;
    case 'type':
      g.fillStyle = main;
      g.fillRect(0, 0, W, H);
      poly(g, [0, H * 0.12, W, H * 0.02, W, H * 0.62, 0, H * 0.72], paper);
      cy = H * 0.37;
      sc = W * 0.0033;
      break;
    case 'frame':
      g.fillStyle = main;
      g.fillRect(0, 0, W, H);
      g.fillStyle = paper;
      g.fillRect(m * 1.6, m * 1.6, W - m * 3.2, H - m * 3.2);
      g.strokeStyle = acc;
      g.lineWidth = W * 0.012;
      g.strokeRect(m * 2.3, m * 2.3, W - m * 4.6, H - m * 4.6);
      sc = W * 0.0032;
      break;
    case 'night': {
      g.fillStyle = main;
      g.fillRect(0, 0, W, H);
      const q = H / W;
      halftone(g, W, H, acc, (x, y) => 0.75 - Math.hypot(x - 0.5, (y - 0.42) * q) * 2.3);
      halftone(g, W, H, '#0b0b0e', (x, y) => (Math.hypot(x - 0.5, (y - 0.42) * q) - 0.4) * 1.75);
      for (let i = 0; i < 34; i++) circ(g, r() * W, r() * H * 0.5, W * (0.0015 + r() * 0.003), lite);
      skyline(g, city, W, H * 0.755, '#0b0b0e');
      g.fillStyle = '#0b0b0e';
      g.fillRect(0, H * 0.75, W, H * 0.25);
      break;
    }
  }
  if (s.second) {
    g.globalAlpha = 0.34;
    pm(cx + W * 0.16, cy - H * 0.1, sc * 1.35, s.second, s.layout === 'horizon' || s.layout === 'night' ? dark : acc, dark, paper, acc);
    g.globalAlpha = 1;
  }
  g.save();
  const inv = s.layout === 'diag' || s.layout === 'horizon' || s.layout === 'night';
  g.translate(cx, cy);
  if (s.layout === 'diag' || s.layout === 'burst') g.rotate(seed % 2 ? -0.09 : -0.045);
  g.translate(-cx, -cy);
  // Passerfehler: die zweite Farbe sitzt eine Haaresbreite daneben, wie im Offsetdruck
  const mis = s.layout === 'diag' || s.layout === 'type' || s.layout === 'burst' ? dark : acc;
  g.globalAlpha = 0.85;
  pm(cx + W * 0.0095, cy + W * 0.0075, sc, s.motif, mis, mis, mis, mis);
  g.globalAlpha = 1;
  pm(cx, cy, sc, s.motif, inv ? (s.layout === 'diag' ? acc : main) : main, inv ? '#14100e' : dark, lite, acc);
  g.restore();
  if (s.top) {
    const bar = s.layout === 'burst' || s.layout === 'stripes' || s.layout === 'circle';
    if (bar) {
      g.fillStyle = dark;
      g.fillRect(0, H * 0.03, W, H * 0.075);
    }
    text(
      g,
      s.top,
      W / 2,
      H * (s.layout === 'frame' ? 0.125 : 0.087),
      H * 0.052,
      W * 0.86,
      ink(bar ? dark : s.layout === 'horizon' || s.layout === 'night' ? '#241210' : s.layout === 'frame' ? paper : main, 3.6, lite, dark),
      0.12,
      'Oswald',
      600,
    );
  }
  const L = s.main.split('\n'),
    n = L.length,
    hh = n > 2 ? 0.062 : n > 1 ? 0.082 : 0.112,
    y0 = s.layout === 'frame' ? (s.sub ? 0.86 : 0.895) : s.sub ? 0.905 : 0.945;
  if (s.layout === 'diag' || s.layout === 'circle') {
    g.fillStyle = main;
    g.fillRect(W * 0.08, H * (y0 - n * hh * 1.04 - 0.012), W * 0.84, H * 0.007);
  }
  L.forEach((t, i) => text(g, t, W / 2, H * (y0 - (n - 1 - i) * hh * 1.04), H * hh, W * (s.layout === 'frame' ? 0.78 : 0.88), tc));
  if (s.sub)
    text(
      g,
      s.sub,
      W / 2,
      H * (s.layout === 'frame' ? 0.902 : 0.955),
      H * 0.03,
      W * 0.84,
      ink(bg, 3.4, ...(s.layout === 'diag' || s.layout === 'circle' || s.layout === 'frame' ? [dark, acc] : [acc, lite])),
      0.1,
      'Oswald',
      500,
    );
  text(
    g,
    `Изд. «Заря» · ${CITY[city - 1] ?? 'Москва'} · ${s.year} · 15 коп.`,
    W / 2,
    H * 0.984,
    H * 0.0125,
    W * 0.7,
    ink(s.layout === 'frame' ? main : bg, 3, dark, lite),
    0.05,
    'PT Serif',
    400,
  );
  // Immer unten rechts, in der Farbe der Losung
  nineMark(g, W * 0.93, H * (s.layout === 'frame' ? 0.978 : 0.972), W * 0.027, s.layout === 'frame' ? ink(main, 3, lite, dark) : tc);
  if (s.layout !== 'frame') {
    g.strokeStyle = lite;
    g.globalAlpha = 0.55;
    g.lineWidth = W * 0.01;
    g.strokeRect(W * 0.018, W * 0.018, W * 0.964, H - W * 0.036);
    g.globalAlpha = 1;
  }
  wear(g, W, H, r);
  if (torn) {
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = '#000';
    for (const [x, y, a] of [
      [0, 0, 0],
      [W, 0, 1],
      [W, H, 2],
      [0, H, 3],
    ])
      if (r() < 0.6) {
        const q = W * (0.03 + r() * 0.06),
          sx = a === 0 || a === 3 ? 1 : -1,
          sy = a < 2 ? 1 : -1;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + sx * q, y);
        g.lineTo(x + sx * q * 0.6, y + sy * q * 0.5);
        g.lineTo(x, y + sy * q * 0.9);
        g.closePath();
        g.fill();
      }
  }
  g.restore();
}
/** Mosaik: Motiv klein rastern und als unregelmaessige Smalten setzen. */
export function drawMosaic(g: C2, W: number, H: number, motif: string, seed: number): void {
  const c = document.createElement('canvas'),
    n = 5.2,
    w = Math.round(W / n),
    h = Math.round(H / n);
  c.width = w;
  c.height = h;
  const q = c.getContext('2d', { willReadFrequently: true })!,
    r = rng(seed);
  const v = q.createLinearGradient(0, 0, 0, h);
  const A = MOS[motif] ?? MOS.stop;
  v.addColorStop(0, A.sky[0]);
  v.addColorStop(1, A.sky[1]);
  q.fillStyle = v;
  q.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    if (i % 2)
      poly(
        q,
        [
          w / 2,
          h * 0.52,
          w / 2 + Math.cos(a) * w,
          h * 0.52 + Math.sin(a) * w,
          w / 2 + Math.cos(a + 0.24) * w,
          h * 0.52 + Math.sin(a + 0.24) * w,
        ],
        A.ray,
      );
  }
  A.items.forEach(([m, x, y, s, a, d, l, k]) => {
    q.save();
    q.translate(w * x, h * y);
    const z = (h * s) / 200;
    q.scale(z, z);
    M[m](q, a, d, l, k);
    q.restore();
  });
  const D = q.getImageData(0, 0, w, h).data;
  g.fillStyle = '#4a4640';
  g.fillRect(0, 0, W, H);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      if (r() < 0.012) continue;
      const o = (j * w + i) * 4,
        f = 0.72 + r() * 0.5;
      g.fillStyle = `rgb(${Math.min(255, D[o] * f)},${Math.min(255, D[o + 1] * f)},${Math.min(255, D[o + 2] * f)})`;
      g.save();
      g.translate((i + 0.5) * n, (j + 0.5) * n);
      g.rotate((r() - 0.5) * 0.35);
      g.fillRect(-n * 0.43, -n * 0.43, n * 0.86, n * 0.86);
      g.restore();
    }
  g.strokeStyle = '#6b5a30';
  g.lineWidth = 7;
  g.strokeRect(3, 3, W - 6, H - 6);
}
type Item = [Motif, number, number, number, string, string, string, string];
const MOS: Record<string, { sky: [string, string]; ray: string; items: Item[] }> = {
  miners: {
    sky: ['#27466b', '#c98a3a'],
    ray: 'rgba(230,170,80,.35)',
    items: [['headless' as Motif, 0, 0, 0, '', '', '', '']].slice(1) as Item[],
  },
  cosmos: {
    sky: ['#0e2340', '#2d6a86'],
    ray: 'rgba(90,150,180,.3)',
    items: [
      ['orbit', 0.2, 0.5, 0.9, '#b23a26', '#1c4a6a', '#e8dcb8', '#e0a83c'],
      ['rocket', 0.52, 0.5, 1.02, '#b8301f', '#1a2430', '#ece2c6', '#e8ae3e'],
      ['worker', 0.83, 0.56, 0.95, '#c4642e', '#18303f', '#e3b98c', '#e8b040'],
    ],
  },
  sea: {
    sky: ['#1b4a66', '#7fae9f'],
    ray: 'rgba(210,220,190,.25)',
    items: [
      ['ship', 0.3, 0.52, 1, '#b8412c', '#183142', '#ece4cc', '#d9a441'],
      ['light', 0.68, 0.5, 0.98, '#b8301f', '#20303c', '#efe7d2', '#e6c15a'],
      ['fish', 0.9, 0.72, 0.5, '#7aa3a0', '#1c2a33', '#dfe6dc', '#c98'],
    ],
  },
  steel: {
    sky: ['#3a1a16', '#c4601f'],
    ray: 'rgba(240,160,50,.35)',
    items: [
      ['ladle', 0.24, 0.55, 1, '#8c2a1a', '#1a1412', '#f3d79a', '#f0a030'],
      ['gear', 0.55, 0.5, 0.72, '#b2331f', '#2b2422', '#d9c79c', '#e8b040'],
      ['worker', 0.82, 0.55, 1, '#c86a30', '#251c1a', '#e8bd8c', '#e8b040'],
    ],
  },
  music: {
    sky: ['#2a2a4c', '#9a5a6a'],
    ray: 'rgba(230,190,160,.25)',
    items: [
      ['violin', 0.22, 0.5, 0.95, '#a8502a', '#241a1c', '#ecdcb8', '#d8a848'],
      ['dancer', 0.52, 0.52, 0.98, '#d0c2c8', '#2a1c24', '#f0e2d4', '#c44'],
      ['mask', 0.82, 0.5, 0.9, '#b5402c', '#241a1c', '#ecdcb8', '#d8a848'],
    ],
  },
  peace: {
    sky: ['#2f5f86', '#d8c27a'],
    ray: 'rgba(250,230,150,.35)',
    items: [
      ['mother', 0.26, 0.56, 1, '#b23a2a', '#2a2028', '#ecc7a0', '#e8c060'],
      ['dove', 0.6, 0.38, 0.75, '#c9d6da', '#28343c', '#f4f2ea', '#5a7a3c'],
      ['sickle', 0.86, 0.58, 0.9, '#8c3a1c', '#3a4048', '#eee', '#dca83a'],
    ],
  },
  metro: {
    sky: ['#5a1614', '#b8862e'],
    ray: 'rgba(240,200,110,.32)',
    items: [
      ['worker', 0.18, 0.56, 1, '#b8502c', '#26181a', '#e8c090', '#e8b848'],
      ['tower', 0.5, 0.5, 1.02, '#a02a1e', '#2b1a1a', '#f0dca0', '#e0a83a'],
      ['mother', 0.82, 0.56, 1, '#8c2a24', '#2a1c20', '#ecc7a0', '#e8c060'],
    ],
  },
  stop: {
    sky: ['#2b6078', '#a9b88a'],
    ray: 'rgba(240,240,200,.25)',
    items: [['skier', 0.5, 0.52, 1, '#b8371f', '#203040', '#f0eee2', '#e0a040']],
  },
};
MOS.miners.items = [
  ['miner', 0.2, 0.55, 1.02, '#b8603a', '#1c2028', '#e6bd92', '#f0b840'],
  ['star', 0.5, 0.32, 0.46, '#b32518', '#5a1410', '#f0d080', '#e8b040'],
  ['drill', 0.52, 0.68, 0.72, '#b0381f', '#20242c', '#e8c39a', '#f0c050'],
  ['miner', 0.82, 0.55, 1.02, '#a8482a', '#1c2430', '#e0b48a', '#f0b840'],
];
export const drawMotif = (g: C2, m: Motif, a: string, d: string, h: string, k: string): void => M[m](g, a, d, h, k);
