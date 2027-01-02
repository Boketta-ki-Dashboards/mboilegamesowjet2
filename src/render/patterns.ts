import * as THREE from 'three';
import type { Pattern } from '../world/materials';
import { rng } from '../engine/math';

/** Gezeichnete Muster fuer Wohnungen: Tapeten, Teppiche, Stoffe. Klein gehalten, damit sie zum groben PS1-Bild passen. */
type C2 = CanvasRenderingContext2D;
const N = 128;
/** Orientteppich: Rand, Fries, Mittelmedaillon */
function carpet(g: C2, a: string, b: string, c: string, d: string): void {
  g.fillStyle = a;
  g.fillRect(0, 0, N, N);
  g.fillStyle = b;
  g.fillRect(5, 5, N - 10, N - 10);
  g.fillStyle = c;
  for (let i = 0; i < 15; i++)
    for (const [x, y] of [
      [8 + i * 8, 8],
      [8 + i * 8, N - 13],
      [8, 8 + i * 8],
      [N - 13, 8 + i * 8],
    ]) {
      if (x > N - 12 || y > N - 12) continue;
      g.fillRect(x, y, i % 2 ? 5 : 3, i % 2 ? 3 : 5);
    }
  g.fillStyle = a;
  g.fillRect(17, 17, N - 34, N - 34);
  // Mittelfeld mit gespiegelten Zacken
  for (const [r, q] of [
    [38, d],
    [31, b],
    [24, c],
    [16, a],
    [9, d],
    [4, c],
  ] as const) {
    g.fillStyle = q;
    for (let y = -r; y <= r; y += 2) {
      const w = Math.round((r - Math.abs(y)) / 3) * 3 + 2;
      g.fillRect(N / 2 - w, N / 2 + y, w * 2, 2);
    }
  }
  g.fillStyle = c;
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      for (const [x, y, w] of [
        [36, 36, 6],
        [28, 40, 3],
        [40, 28, 3],
        [42, 42, 3],
        [12, 41, 4],
        [41, 12, 4],
      ])
        g.fillRect(N / 2 + sx * x - w / 2, N / 2 + sy * y - w / 2, w, w);
}
function paper(g: C2, base: string): void {
  g.fillStyle = base;
  g.fillRect(0, 0, N, N);
}
function age(g: C2, seed: number, k = 1): void {
  const r = rng(seed);
  for (let i = 0; i < 260 * k; i++) {
    g.fillStyle = r() < 0.55 ? `rgba(40,28,10,${0.04 + r() * 0.07})` : `rgba(255,245,220,${0.03 + r() * 0.05})`;
    g.fillRect(Math.floor(r() * N), Math.floor(r() * N), 1 + Math.floor(r() * 3), 1 + Math.floor(r() * 3));
  }
}
function flower(g: C2, x: number, y: number, s: number, c: string, h: string, leaf: string): void {
  for (const [ox, oy] of [
    [0, 0],
    [N, 0],
    [0, N],
    [-N, 0],
    [0, -N],
  ]) {
    const X = x + ox,
      Y = y + oy;
    if (X < -20 || Y < -20 || X > N + 20 || Y > N + 20) continue;
    g.fillStyle = leaf;
    g.fillRect(X - 1, Y, 2, s * 2.2);
    g.fillRect(X - s, Y + s * 1.2, s, 2);
    g.fillRect(X, Y + s * 1.6, s, 2);
    g.fillStyle = c;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 6.2832;
      g.beginPath();
      g.arc(X + Math.sin(a) * s * 0.6, Y + Math.cos(a) * s * 0.6, s * 0.48, 0, 7);
      g.fill();
    }
    g.fillStyle = h;
    g.fillRect(X - 1.5, Y - 1.5, 3, 3);
  }
}
const DRAW: Record<Pattern, (g: C2) => void> = {
  // Streifen mit kleinen Rosen, ockergelb
  tapA: (g) => {
    paper(g, '#b49a68');
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#a98d5a' : '#bfa878';
      g.fillRect(i * 16, 0, 16, N);
      g.fillStyle = '#8c7244';
      g.fillRect(i * 16, 0, 1, N);
    }
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 2; k++) flower(g, i * 32 + 8, k * 64 + (i % 2) * 32 + 16, 5, '#8f3a2c', '#e0c070', '#5c6a3a');
    age(g, 1);
  },
  // Rauten, gruen
  tapB: (g) => {
    paper(g, '#6f8465');
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        const cx = x * 32 + 16,
          cy = y * 32 + 16;
        for (const [r, c] of [
          [15, '#7f9572'],
          [10, '#5d7255'],
          [5, '#a9a878'],
        ] as const)
          for (let q = -r; q <= r; q++) {
            g.fillStyle = c;
            g.fillRect(cx - (r - Math.abs(q)), cy + q, (r - Math.abs(q)) * 2, 1);
          }
      }
    age(g, 2);
  },
  // Blaue Blumen auf hellem Grund
  tapC: (g) => {
    paper(g, '#a6a894');
    const r = rng(33);
    for (let i = 0; i < 9; i++)
      flower(g, (i % 3) * 43 + 14 + r() * 8, Math.floor(i / 3) * 43 + 12 + r() * 6, 7, i % 2 ? '#3f5a86' : '#5c749a', '#d8c98a', '#5f7050');
    age(g, 3);
  },
  // Dunkelrot mit Ornament, fuer Funktionaere
  tapD: (g) => {
    paper(g, '#5a2520');
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++) {
        const cx = x * 64 + 32 - (y ? 32 : 0),
          cy = y * 64 + 32;
        for (const ox of [0, N]) {
          g.fillStyle = '#7c4030';
          for (let q = -24; q <= 24; q++) {
            const w = Math.round(12 * Math.cos((q / 24) * 1.57) + 4 * Math.cos((q / 24) * 7));
            g.fillRect(cx + ox - w, cy + q, w * 2, 1);
          }
          g.fillStyle = '#9a6a3e';
          for (let q = -16; q <= 16; q++) {
            const w = Math.round(6 * Math.cos((q / 16) * 1.57));
            g.fillRect(cx + ox - w, cy + q, w * 2, 1);
          }
          g.fillStyle = '#5a2520';
          g.fillRect(cx + ox - 2, cy - 5, 4, 10);
        }
      }
    age(g, 4);
  },
  // Grosses Kreismuster der Siebziger, orange-braun
  tapE: (g) => {
    paper(g, '#8a6a3e');
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++)
        for (const [r, c] of [
          [30, '#a07c42'],
          [22, '#a85a28'],
          [14, '#6a4326'],
          [7, '#c09a54'],
        ] as const) {
          g.fillStyle = c;
          g.beginPath();
          g.arc(x * 64 + 32, y * 64 + 32, r, 0, 7);
          g.fill();
        }
    age(g, 5);
  },
  // Schmale Streifen, graublau, mit Wasserflecken
  tapF: (g) => {
    paper(g, '#7c8488');
    for (let i = 0; i < 16; i++) {
      g.fillStyle = i % 2 ? '#8d949a' : '#6f777c';
      g.fillRect(i * 8, 0, i % 4 ? 3 : 6, N);
    }
    const r = rng(6);
    for (let i = 0; i < 5; i++) {
      g.fillStyle = `rgba(70,54,24,${0.1 + r() * 0.12})`;
      g.beginPath();
      g.ellipse(24 + r() * 80, 24 + r() * 80, 6 + r() * 16, 5 + r() * 14, 0, 0, 7);
      g.fill();
    }
    age(g, 7, 2);
  },
  rugRed: (g) => {
    carpet(g, '#7a1a18', '#2a1a1c', '#c8a05a', '#b8402c');
    age(g, 11);
  },
  rugWine: (g) => {
    carpet(g, '#4c1420', '#8c2a26', '#d8bc84', '#28324a');
    age(g, 12);
  },
  rugBlue: (g) => {
    carpet(g, '#22304e', '#5a1e22', '#c2ac7a', '#6e8094');
    age(g, 13);
  },
  rugGreen: (g) => {
    carpet(g, '#2c4030', '#5c2a1e', '#c4a864', '#8a6034');
    age(g, 14);
  },
  // Laeufer: rot mit gruenen Randstreifen
  rugRun: (g) => {
    g.fillStyle = '#7c1f1a';
    g.fillRect(0, 0, N, N);
    for (const [y, h, c] of [
      [0, 6, '#26382a'],
      [8, 3, '#c0a060'],
      [N - 6, 6, '#26382a'],
      [N - 11, 3, '#c0a060'],
    ] as const) {
      g.fillStyle = c;
      g.fillRect(0, y, N, h);
    }
    g.fillStyle = '#8f2c22';
    for (let i = 0; i < 4; i++) g.fillRect(i * 32 + 8, 52, 16, 24);
    age(g, 15, 2);
  },
  // Wachstuch: Karo mit Blumen
  oil: (g) => {
    paper(g, '#cfc7ac');
    g.fillStyle = 'rgba(150,40,30,.5)';
    for (let i = 0; i < 4; i++) {
      g.fillRect(i * 32, 0, 14, N);
      g.fillRect(0, i * 32, N, 14);
    }
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 4; k++) if ((i + k) % 2) flower(g, i * 32 + 23, k * 32 + 20, 4, '#a83028', '#f0d060', '#4c6a3a');
    age(g, 16);
  },
  // Steppdecke
  quilt: (g) => {
    paper(g, '#7c3438');
    const C = ['#7c3438', '#a8824c', '#3c4e6a', '#8c5a3e'];
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        g.fillStyle = C[(x + y * 3) % 4];
        g.fillRect(x * 32, y * 32, 32, 32);
        g.fillStyle = 'rgba(255,240,210,.16)';
        for (let q = -10; q <= 10; q++) g.fillRect(x * 32 + 16 - (10 - Math.abs(q)), y * 32 + 16 + q, (10 - Math.abs(q)) * 2, 1);
        g.strokeStyle = 'rgba(20,10,10,.4)';
        g.strokeRect(x * 32 + 0.5, y * 32 + 0.5, 31, 31);
      }
    age(g, 17);
  },
  // Haekelspitze: Loecher sind durchsichtig
  lace: (g) => {
    g.fillStyle = '#b9b4a4';
    g.fillRect(0, 0, N, N);
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = '#000';
    // Feines Netz; Blueten und Boegen bleiben dicht
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        const u = x - 15.5,
          v = (y % 16) - 7.5,
          r = Math.hypot(u % 16 < 0 ? (u % 16) + 8 : (u % 16) - 8, v),
          rosette = r < 5.4 && r > 1.6 && Math.cos(Math.atan2(v, (u % 16) - 8) * 6) > -0.35;
        if (rosette || y % 16 === 15) continue;
        g.fillRect(x * 4 + 1, y * 4 + 1, 2, 2);
      }
    g.globalCompositeOperation = 'source-over';
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++) {
        g.fillStyle = '#d2ccba';
        g.beginPath();
        g.arc(x * 64 + 30, y * 64 + 30, 7, 0, 7);
        g.fill();
      }
  },
  // Fischgraetparkett
  parq: (g) => {
    paper(g, '#7a5430');
    const r = rng(18);
    for (let y = -1; y < 9; y++)
      for (let x = 0; x < 4; x++)
        for (const s of [0, 1]) {
          const v = 96 + Math.floor(r() * 46);
          g.fillStyle = `rgb(${v + 26},${Math.floor(v * 0.72) + 6},${Math.floor(v * 0.42)})`;
          g.beginPath();
          const X = x * 32 + s * 16,
            Y = y * 16;
          if (s) {
            g.moveTo(X, Y + 16);
            g.lineTo(X + 16, Y);
            g.lineTo(X + 16, Y + 14.5);
            g.lineTo(X, Y + 30.5);
          } else {
            g.moveTo(X, Y);
            g.lineTo(X + 16, Y + 16);
            g.lineTo(X + 16, Y + 30.5);
            g.lineTo(X, Y + 14.5);
          }
          g.fill();
        }
    age(g, 19);
  },
  // Kuechenlinoleum, zwei Farben
  check: (g) => {
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        g.fillStyle = (x + y) % 2 ? '#8a7f66' : '#4e4438';
        g.fillRect(x * 32, y * 32, 32, 32);
      }
    age(g, 20, 3);
  },
};
export function patternTexture(p: Pattern): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = N;
  DRAW[p](c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
