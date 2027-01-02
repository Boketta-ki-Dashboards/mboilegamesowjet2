import * as THREE from 'three';
import type { SignDef, SignStyle } from '../world/builder';
import { rng } from '../engine/math';
import { type C2, drawMosaic, drawMotif, hammerSickle, starRim, unionEmblem, wear } from '../posters/art';

const cv = (w: number, h: number): [HTMLCanvasElement, C2] => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
};
const tex = (c: HTMLCanvasElement, aniso = 4): THREE.CanvasTexture => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
};
/** Bogenweise geladene kyrillische Schriften muessen vor dem Zeichnen bereitstehen. */
export async function loadFonts(): Promise<void> {
  const s = 'ЖДабвWÄ1';
  await Promise.all(
    ['700 20px Oswald', '600 20px Oswald', '500 20px Oswald', '400 20px "PT Serif"', '700 20px "PT Serif"', '400 20px "PT Mono"'].map((f) =>
      document.fonts.load(f, s).catch(() => []),
    ),
  );
}

/** Georgische Schilder: Schrift nur laden, wenn ein Kapitel sie wirklich zeigt. */
export async function georgian(texts: string[]): Promise<void> {
  // Haken und Ringe der tschechischen Schilder liegen in einem eigenen Bogen
  if (texts.some((t) => /[\u0100-\u017f]/.test(t)))
    await Promise.all(
      ['700 20px Oswald', '600 20px Oswald', '500 20px Oswald', '400 20px "PT Serif"', '700 20px "PT Serif"', '400 20px "PT Mono"'].map(
        (f) => document.fonts.load(f, 'ěščřžůďťň').catch(() => []),
      ),
    );
  if (texts.some((t) => /[\u10a0-\u10ff]/.test(t))) await document.fonts.load('600 20px "Noto Sans Georgian"', 'თბილისი').catch(() => []);
}
/** 4x4-Atlas beleuchteter bzw. dunkler Fenster mit Gardinen, Lampen, Pflanzen und seltenen Silhouetten. */
export function windowAtlas(lit: boolean, size = 1024): THREE.Texture {
  const [c, g] = cv(size, size),
    n = 4,
    s = size / n,
    r = rng(lit ? 77 : 78);
  for (let i = 0; i < 16; i++) {
    const x = (i % n) * s,
      y = Math.floor(i / n) * s;
    g.save();
    g.beginPath();
    g.rect(x, y, s, s);
    g.clip();
    g.translate(x, y);
    if (lit) {
      const v = g.createRadialGradient(s * (0.3 + r() * 0.4), s * 0.22, s * 0.04, s * 0.5, s * 0.4, s * 0.95);
      v.addColorStop(0, '#fff6dc');
      v.addColorStop(0.25, '#e9c78f');
      v.addColorStop(1, '#6b4a26');
      g.fillStyle = v;
      g.fillRect(0, 0, s, s);
      g.fillStyle = 'rgba(70,40,18,.45)';
      g.fillRect(0, s * 0.66, s, s * 0.34);
      if (r() < 0.6) {
        g.fillStyle = 'rgba(60,32,14,.7)';
        g.fillRect(s * (0.05 + r() * 0.4), s * 0.42, s * 0.38, s * 0.6);
      }
      if (r() < 0.55) {
        const q = s * (0.3 + r() * 0.4);
        g.strokeStyle = '#2a1a0c';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(q, 0);
        g.lineTo(q, s * 0.16);
        g.stroke();
        g.fillStyle = '#ff9a4a';
        g.beginPath();
        g.moveTo(q - s * 0.13, s * 0.27);
        g.lineTo(q + s * 0.13, s * 0.27);
        g.lineTo(q + s * 0.05, s * 0.15);
        g.lineTo(q - s * 0.05, s * 0.15);
        g.fill();
        g.fillStyle = 'rgba(255,240,200,.9)';
        g.fillRect(q - s * 0.12, s * 0.268, s * 0.24, 4);
      }
      if (i === 6 || i === 13) {
        g.fillStyle = 'rgba(18,10,6,.92)';
        const q = s * 0.62;
        g.beginPath();
        g.ellipse(q, s * 0.45, s * 0.07, s * 0.095, 0, 0, 7);
        g.fill();
        g.beginPath();
        g.moveTo(q - s * 0.17, s);
        g.quadraticCurveTo(q - s * 0.16, s * 0.56, q, s * 0.55);
        g.quadraticCurveTo(q + s * 0.16, s * 0.56, q + s * 0.17, s);
        g.fill();
        if (i === 13) {
          g.fillRect(q - s * 0.1, s * 0.345, s * 0.2, s * 0.035);
          g.beginPath();
          g.ellipse(q, s * 0.33, s * 0.11, s * 0.035, 0, 0, 7);
          g.fill();
        }
      }
      if (r() < 0.4) {
        g.fillStyle = '#1d2a14';
        for (let k = 0; k < 9; k++) {
          g.beginPath();
          g.ellipse(s * (0.72 + r() * 0.2), s * (0.72 + r() * 0.16), s * 0.05, s * 0.016, r() * 3, 0, 7);
          g.fill();
        }
        g.fillStyle = '#5a2c16';
        g.fillRect(s * 0.76, s * 0.86, s * 0.12, s * 0.14);
      }
      const T = r();
      g.globalAlpha = 0.75;
      const col = ['#d8b27a', '#b56a3a', '#8f9a6a', '#c9c0a0'][Math.floor(r() * 4)];
      if (T < 0.75)
        for (const e of [0, 1]) {
          const w = s * (0.16 + r() * 0.16);
          for (let k = 0; k < 6; k++) {
            g.fillStyle = k % 2 ? col : '#7a5330';
            g.fillRect(e ? s - w + (k * w) / 6 : (k * w) / 6, 0, w / 6 + 1, s);
          }
        }
      else {
        g.globalAlpha = 0.5;
        g.fillStyle = '#efe2c0';
        g.fillRect(0, s * 0.5, s, s * 0.5);
      }
      g.globalAlpha = 1;
    } else {
      const v = g.createLinearGradient(0, 0, s, s);
      v.addColorStop(0, '#2b3a4c');
      v.addColorStop(0.5, '#0d131b');
      v.addColorStop(1, '#070a0f');
      g.fillStyle = v;
      g.fillRect(0, 0, s, s);
      g.globalAlpha = 0.2;
      if (r() < 0.7)
        for (const e of [0, 1]) {
          const w = s * (0.18 + r() * 0.2);
          for (let k = 0; k < 6; k++) {
            g.fillStyle = k % 2 ? '#8b93a0' : '#59616c';
            g.fillRect(e ? s - w + (k * w) / 6 : (k * w) / 6, 0, w / 6 + 1, s);
          }
        }
      g.globalAlpha = 0.12;
      g.fillStyle = '#bcd0e6';
      g.beginPath();
      g.moveTo(s * 0.1, s);
      g.lineTo(s * 0.55, 0);
      g.lineTo(s * 0.75, 0);
      g.lineTo(s * 0.3, s);
      g.fill();
      if (i === 9) {
        g.globalAlpha = 0.5;
        g.fillStyle = '#aab';
        g.beginPath();
        g.ellipse(s * 0.5, s * 0.42, s * 0.05, s * 0.075, 0, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    g.restore();
  }
  const t = tex(c);
  t.generateMipmaps = true;
  return t;
}
interface Slot {
  x: number;
  y: number;
  w: number;
  h: number;
  page: number;
}
const FONT: Partial<Record<SignStyle, [string, number]>> = {
  shop: ['Oswald', 600],
  street: ['Oswald', 500],
  plate: ['Oswald', 500],
  slogan: ['Oswald', 700],
  neon: ['Oswald', 700],
  gold: ['PT Serif', 700],
  dark: ['Oswald', 500],
  paper: ['PT Mono', 400],
};
function fit(g: C2, t: string, w: number, h: number, f: [string, number], ls = 0.05): number {
  let s = h;
  g.font = `${f[1]} ${s}px "${f[0]}", "Noto Sans Georgian"`;
  (g as C2 & { letterSpacing: string }).letterSpacing = `${s * ls}px`;
  const m = g.measureText(t).width;
  if (m > w) {
    s *= w / m;
    g.font = `${f[1]} ${s}px "${f[0]}", "Noto Sans Georgian"`;
    (g as C2 & { letterSpacing: string }).letterSpacing = `${s * ls}px`;
  }
  return s;
}
/** Kleine Fotografien im Rahmen: Menschen als Silhouetten mit angedeuteten Gesichtern, vergilbt */
function photo(g: C2, id: string, W: number, H: number, r: () => number): void {
  const k = id[0],
    n = Number(id.slice(1)) || 0,
    v = g.createLinearGradient(0, 0, 0, H);
  v.addColorStop(0, ['#a79c84', '#8f8874', '#9c917a', '#b0a48a', '#888070', '#a0967e'][n % 6]);
  v.addColorStop(1, '#4e483c');
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
  const person = (x: number, y: number, s: number, o: { hat?: number; face?: string; coat?: string; blank?: boolean } = {}): void => {
    g.fillStyle = o.coat ?? '#2a261f';
    g.beginPath();
    g.moveTo(x - s * 0.95, H);
    g.quadraticCurveTo(x - s * 0.85, y + s * 0.9, x, y + s * 0.8);
    g.quadraticCurveTo(x + s * 0.85, y + s * 0.9, x + s * 0.95, H);
    g.fill();
    g.fillStyle = o.face ?? '#c4b89c';
    g.fillRect(x - s * 0.16, y + s * 0.4, s * 0.32, s * 0.5);
    g.beginPath();
    g.ellipse(x, y, s * 0.42, s * 0.54, 0, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(40,34,24,.45)';
    g.beginPath();
    g.ellipse(x + s * 0.2, y, s * 0.24, s * 0.5, 0, 0, 7);
    g.fill();
    if (!o.blank) {
      g.fillStyle = '#231f19';
      g.fillRect(x - s * 0.24, y - s * 0.08, s * 0.15, s * 0.08);
      g.fillRect(x + s * 0.09, y - s * 0.08, s * 0.15, s * 0.08);
      g.fillRect(x - s * 0.12, y + s * 0.26, s * 0.24, s * 0.05);
    }
    g.fillStyle = o.hat === 2 ? '#6b6252' : '#1d1a15';
    g.beginPath();
    g.ellipse(x, y - s * 0.3, s * 0.46, s * 0.34, 0, Math.PI, 0);
    g.fill();
    if (o.hat === 1) {
      // Schirmmuetze
      g.fillRect(x - s * 0.56, y - s * 0.5, s * 1.12, s * 0.2);
      g.fillRect(x - s * 0.4, y - s * 0.32, s * 0.8, s * 0.1);
    } else if (o.hat === 2) g.fillRect(x - s * 0.5, y - s * 0.44, s, s * 0.62 * 0.4);
  };
  if (k === 'f') {
    // Gruppen: Paar, Familie, Brigade, Hochzeit, Schulklasse, Grossmutter mit Kind
    const L = [
      [
        [0.34, 0.42, 0.2],
        [0.66, 0.46, 0.18],
      ],
      [
        [0.26, 0.4, 0.17],
        [0.56, 0.44, 0.16],
        [0.8, 0.6, 0.11],
      ],
      [
        [0.18, 0.42, 0.13],
        [0.4, 0.38, 0.13],
        [0.62, 0.4, 0.13],
        [0.83, 0.43, 0.13],
      ],
      [
        [0.36, 0.4, 0.19],
        [0.64, 0.42, 0.19],
      ],
      [
        [0.14, 0.4, 0.09],
        [0.32, 0.38, 0.09],
        [0.5, 0.39, 0.09],
        [0.68, 0.38, 0.09],
        [0.86, 0.4, 0.09],
        [0.23, 0.6, 0.1],
        [0.5, 0.6, 0.1],
        [0.77, 0.6, 0.1],
      ],
      [
        [0.4, 0.38, 0.2],
        [0.7, 0.62, 0.13],
      ],
    ][n % 6];
    L.forEach(([x, y, s], i) =>
      person(W * x, H * y, Math.min(W, H) * s * 1.25, {
        hat: n === 2 ? 1 : n === 5 && !i ? 2 : 0,
        coat: n === 3 && i ? '#b8b0a0' : undefined,
      }),
    );
  } else if (k === 'm') {
    // Mischa: Schiebermuetze, Schal, das schiefe Laecheln
    person(W * 0.5, H * 0.4, Math.min(W, H) * 0.36, { hat: 1 });
    g.fillStyle = '#7a3028';
    g.fillRect(W * 0.3, H * 0.62, W * 0.4, H * 0.08);
  } else if (k === 's') {
    // Der Spieler, von hinten auf einer leeren Strasse
    g.fillStyle = '#6d6656';
    g.fillRect(0, H * 0.55, W, H * 0.45);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = '#3a362d';
      g.fillRect(W * (0.02 + i * 0.27), H * 0.16, W * 0.17, H * 0.4);
    }
    person(W * 0.52, H * 0.46, Math.min(W, H) * 0.2, { blank: true, face: '#1d1a15', coat: '#171410' });
    g.strokeStyle = '#a3201c';
    g.lineWidth = Math.max(2, W * 0.02);
    g.beginPath();
    g.arc(W * 0.52, H * 0.46, Math.min(W, H) * 0.24, 0, 7);
    g.stroke();
  } else {
    person(W * 0.5, H * 0.42, Math.min(W, H) * 0.42, { hat: n % 3 === 1 ? 1 : n % 3 === 2 ? 2 : 0, blank: k === 'x' });
    if (k === 'x')
      for (let i = 0; i < 26; i++) {
        g.strokeStyle = `rgba(230,220,196,${0.4 + r() * 0.5})`;
        g.lineWidth = 1 + r() * 1.6;
        g.beginPath();
        g.moveTo(W * (0.25 + r() * 0.5), H * (0.2 + r() * 0.4));
        g.lineTo(W * (0.25 + r() * 0.5), H * (0.2 + r() * 0.4));
        g.stroke();
      }
  }
  g.strokeStyle = '#d9cfb4';
  g.lineWidth = Math.max(3, W * 0.05);
  g.strokeRect(0, 0, W, H);
  wear(g, W, H, r, 0.2);
}
/** Einzelnes Foto oder die Gestalt im Spiegel als eigene Textur (Schreckmomente in Wohnungen) */
/** Das veraenderte Plakat: dasselbe Rot, aber niemand arbeitet, niemand laechelt. Alle sehen her. */
export function maskTexture(w = 256, h = 384): THREE.Texture {
  const [c, g] = cv(w, h),
    r = rng(977);
  g.fillStyle = '#7d1c15';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#cbb68f';
  g.fillRect(w * 0.07, h * 0.05, w * 0.86, h * 0.72);
  // Reihen gleicher Gestalten
  for (let y = 0; y < 3; y++)
    for (let x = 0; x < 3 + y; x++) {
      const n = 3 + y,
        cx = w * (0.5 + (x - (n - 1) / 2) * (0.24 - y * 0.012)),
        cy = h * (0.24 + y * 0.18),
        q = w * (0.075 + y * 0.012);
      g.fillStyle = '#161210';
      g.beginPath();
      g.moveTo(cx - q * 1.7, cy + q * 3.6);
      g.quadraticCurveTo(cx - q * 1.6, cy + q * 1.2, cx, cy + q);
      g.quadraticCurveTo(cx + q * 1.6, cy + q * 1.2, cx + q * 1.7, cy + q * 3.6);
      g.fill();
      g.beginPath();
      g.ellipse(cx, cy, q, q * 1.3, 0, 0, 7);
      g.fill();
      g.fillStyle = '#f2ead2';
      for (const s of [-1, 1]) {
        g.beginPath();
        g.ellipse(cx + s * q * 0.38, cy - q * 0.1, q * 0.2, q * 0.12, 0, 0, 7);
        g.fill();
      }
    }
  g.fillStyle = '#efe0b4';
  g.textAlign = 'center';
  g.font = `700 ${h * 0.085}px Oswald, sans-serif`;
  g.fillText('МЫ ТЕБЯ ВИДИМ', w / 2, h * 0.885, w * 0.88);
  for (let i = 0; i < 700; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,240,210'},${0.05 + r() * 0.08})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
  }
  return tex(c);
}
export function photoTexture(id: string, w = 128, h = 168): THREE.Texture {
  const [c, g] = cv(w, h);
  if (id === 'shade') {
    // Nur ein Umriss: Kopf, Schultern, ein Rest von Gesicht
    g.fillStyle = 'rgba(4,5,7,.94)';
    g.beginPath();
    g.ellipse(w * 0.5, h * 0.24, w * 0.15, h * 0.13, 0, 0, 7);
    g.fill();
    g.beginPath();
    g.moveTo(w * 0.16, h);
    g.quadraticCurveTo(w * 0.16, h * 0.42, w * 0.5, h * 0.36);
    g.quadraticCurveTo(w * 0.84, h * 0.42, w * 0.84, h);
    g.fill();
    g.fillStyle = 'rgba(190,196,204,.5)';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(w * (0.5 + s * 0.055), h * 0.23, w * 0.02, h * 0.012, 0, 0, 7);
      g.fill();
    }
  } else photo(g, id, w, h, rng(id.charCodeAt(0) * 31 + id.length));
  return tex(c);
}
function drawSign(g: C2, d: SignDef, W: number, H: number, seed: number): void {
  const r = rng(seed);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const f = FONT[d.style] ?? ['Oswald', 600],
    put = (c: string, w = 0.88, h = 0.72, y = 0.53, ls = 0.05): void => {
      fit(g, d.text, W * w, H * h, f, ls);
      g.fillStyle = c;
      g.fillText(d.text, W / 2, H * y);
    };
  const noise = (n: number, a: number): void => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a * 0.6})`;
      g.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 2);
    }
  };
  switch (d.style) {
    case 'street':
      g.fillStyle = '#1d3a5f';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = '#dfe6ea';
      g.lineWidth = H * 0.05;
      g.strokeRect(H * 0.08, H * 0.08, W - H * 0.16, H - H * 0.16);
      put('#e8edf0', 0.84, 0.56);
      noise(W / 3, 0.18);
      break;
    case 'praha':
      g.fillStyle = '#9c1f1c';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = '#eee6d8';
      g.lineWidth = H * 0.045;
      g.strokeRect(H * 0.07, H * 0.07, W - H * 0.14, H - H * 0.14);
      put('#f3ede0', 0.86, 0.56);
      noise(W / 4, 0.14);
      break;
    case 'shop':
      g.fillStyle = '#22302c';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = '#c9b98a';
      g.lineWidth = H * 0.05;
      g.strokeRect(H * 0.07, H * 0.07, W - H * 0.14, H - H * 0.14);
      put('#e2d6ae', 0.84, 0.6);
      noise(W / 3, 0.2);
      break;
    case 'plate':
      g.fillStyle = '#d6d0bd';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = '#23252a';
      g.lineWidth = H * 0.05;
      g.strokeRect(H * 0.06, H * 0.06, W - H * 0.12, H - H * 0.12);
      put('#1c1f24', 0.82, 0.66);
      noise(W / 3, 0.16);
      break;
    case 'slogan':
      g.fillStyle = '#a3201c';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 20; i++) {
        g.fillStyle = `rgba(0,0,0,${r() * 0.1})`;
        g.fillRect(r() * W, 0, 6 + r() * 26, H);
      }
      put('#f0e2ba', 0.92, 0.66);
      noise(W / 2, 0.12);
      break;
    case 'neon':
      g.clearRect(0, 0, W, H);
      fit(g, d.text, W * 0.96, H * 0.86, f, 0.08);
      g.lineWidth = H * 0.05;
      g.strokeStyle = '#5b130d';
      g.strokeText(d.text, W / 2, H * 0.54);
      g.fillStyle = '#ff5a3a';
      g.fillText(d.text, W / 2, H * 0.54);
      g.fillStyle = 'rgba(255,220,190,.55)';
      g.save();
      g.scale(1, 1);
      g.fillText(d.text, W / 2, H * 0.535);
      g.restore();
      break;
    case 'gold':
      g.clearRect(0, 0, W, H);
      fit(g, d.text, W * 0.94, H * 0.78, f, 0.1);
      g.fillStyle = 'rgba(0,0,0,.75)';
      g.fillText(d.text, W / 2 + H * 0.03, H * 0.56);
      {
        const v = g.createLinearGradient(0, 0, 0, H);
        v.addColorStop(0, '#f3dc97');
        v.addColorStop(0.5, '#c29543');
        v.addColorStop(1, '#8a6426');
        g.fillStyle = v;
      }
      g.fillText(d.text, W / 2, H * 0.53);
      break;
    case 'stencil': {
      g.clearRect(0, 0, W, H);
      put('#8f2a20', 0.9, 0.9, 0.55, 0.02);
      // Schablonenstege und abgeriebene Stellen
      g.globalCompositeOperation = 'destination-out';
      g.fillRect(0, H * 0.48, W, Math.max(1, H * 0.035));
      for (let i = 0; i < (W * H) / 26; i++) {
        g.globalAlpha = 0.5 + r() * 0.5;
        g.fillRect(r() * W, r() * H, 1 + r() * 2.4, 1 + r() * 1.6);
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      break;
    }
    case 'grime': {
      g.clearRect(0, 0, W, H);
      const run = d.text === 'run';
      if (run) {
        // Laufspuren unter der Fensterbank
        for (let i = 0; i < 16; i++) {
          const x = (0.06 + r() * 0.88) * W,
            L = H * (0.25 + r() * 0.75),
            w = W * (0.008 + r() * 0.03),
            v = g.createLinearGradient(0, 0, 0, L);
          v.addColorStop(0, `rgba(38,32,22,${0.18 + r() * 0.26})`);
          v.addColorStop(1, 'rgba(38,32,22,0)');
          g.fillStyle = v;
          g.fillRect(x - w / 2, 0, w, L);
        }
      } else {
        // Stiefel und Taschen streifen die Wand immer auf derselben Hoehe
        for (let i = 0; i < 26; i++) {
          const x = (0.12 + r() * 0.76) * W,
            y = H * (0.45 + r() * 0.5),
            q = H * (0.16 + r() * 0.3),
            v = g.createRadialGradient(x, y, 0, x, y, q);
          v.addColorStop(0, `rgba(34,29,21,${0.05 + r() * 0.12})`);
          v.addColorStop(1, 'rgba(34,29,21,0)');
          g.fillStyle = v;
          g.fillRect(x - q, y - q, q * 2, q * 2);
        }
        g.strokeStyle = 'rgba(24,20,16,.35)';
        for (let i = 0; i < 9; i++) {
          const x = (0.15 + r() * 0.7) * W,
            y = H * (0.6 + r() * 0.3);
          g.lineWidth = 1 + r() * 2;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + W * (0.02 + r() * 0.06), y - H * r() * 0.12);
          g.stroke();
        }
      }
      break;
    }
    case 'banner': {
      g.clearRect(0, 0, W, H);
      // Unterkante ausgefranst, Farbe von der Sonne ausgewaschen
      g.fillStyle = '#8a2a22';
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(W, 0);
      for (let x = W; x >= 0; x -= W / 70) g.lineTo(x, H * (0.965 - r() * 0.045 - (r() < 0.05 ? 0.12 : 0)));
      g.closePath();
      g.fill();
      g.save();
      g.clip();
      for (let i = 0; i < 26; i++) {
        g.fillStyle = r() < 0.55 ? `rgba(20,8,6,${0.05 + r() * 0.13})` : `rgba(214,170,140,${r() * 0.12})`;
        g.fillRect(r() * W, 0, 5 + r() * W * 0.05, H);
      }
      g.strokeStyle = 'rgba(224,204,150,.7)';
      g.lineWidth = H * 0.022;
      g.strokeRect(H * 0.09, H * 0.09, W - H * 0.18, H * 0.78);
      const [a, b2] = d.text.split('|');
      const line = (q: string, y: number, h: number): void => {
        fit(g, q, W * 0.86, H * h, ['Oswald', 700], 0.04);
        g.fillStyle = '#ddcb9e';
        g.fillText(q, W / 2, H * y);
      };
      line(a, b2 ? 0.34 : 0.5, b2 ? 0.34 : 0.5);
      if (b2) line(b2, 0.7, 0.26);
      g.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < (W * H) / 60; i++) {
        g.fillStyle = `rgba(70,24,18,${0.3 + r() * 0.5})`;
        g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
      }
      g.restore();
      break;
    }
    case 'badge': {
      g.clearRect(0, 0, W, H);
      const s = Math.min(W, H) / 2;
      g.translate(W / 2, H / 2);
      // Zahnkranz aus Gusseisen
      g.fillStyle = '#5d5a52';
      for (let i = 0; i < 12; i++) {
        g.save();
        g.rotate((i / 12) * Math.PI * 2);
        g.fillRect(-s * 0.105, -s * 0.98, s * 0.21, s * 0.24);
        g.restore();
      }
      g.beginPath();
      g.arc(0, 0, s * 0.83, 0, 7);
      g.fill();
      g.fillStyle = '#8c1a18';
      g.beginPath();
      g.arc(0, 0, s * 0.66, 0, 7);
      g.fill();
      g.strokeStyle = '#c29a4a';
      g.lineWidth = s * 0.045;
      g.stroke();
      hammerSickle(g, 0, 0, s * 0.92, '#dcb256', '#8c1a18');
      g.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < 400; i++) {
        g.fillStyle = `rgba(30,18,12,${r() * 0.4})`;
        g.fillRect((r() * 2 - 1) * s, (r() * 2 - 1) * s, 1 + r() * 2.5, 1 + r() * 4);
      }
      g.globalCompositeOperation = 'source-over';
      g.setTransform(1, 0, 0, 1, 0, 0);
      break;
    }
    case 'dark':
      g.fillStyle = '#0e1013';
      g.fillRect(0, 0, W, H);
      put('#ffcf8a', 0.86, 0.66);
      break;
    case 'board': {
      g.fillStyle = '#6a5238';
      g.fillRect(0, 0, W, H);
      noise(W, 0.16);
      g.fillStyle = '#8e2018';
      g.fillRect(W * 0.05, H * 0.04, W * 0.9, H * 0.15);
      fit(g, d.text, W * 0.8, H * 0.11, ['Oswald', 600], 0.12);
      g.fillStyle = '#efe0b8';
      g.fillText(d.text, W / 2, H * 0.122);
      const n = W > H * 1.2 ? 4 : 3,
        rows = H < W * 0.45 ? 0 : 2;
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < n; i++) {
          if (r() < 0.12) continue;
          const w = (W / n) * 0.78,
            h = H * 0.33,
            x = (W * (i + 0.5)) / n - w / 2 + (r() - 0.5) * 8,
            y = H * (0.24 + j * 0.37) + (r() - 0.5) * 8;
          g.save();
          g.translate(x, y);
          g.rotate((r() - 0.5) * 0.07);
          g.fillStyle = ['#d9d2ba', '#cfc7a8', '#e0dac6', '#c9b98e'][Math.floor(r() * 4)];
          g.fillRect(0, 0, w, h);
          g.fillStyle = r() < 0.4 ? '#8e2018' : '#2a2a2c';
          g.fillRect(w * 0.1, h * 0.08, w * (0.5 + r() * 0.3), h * 0.08);
          g.fillStyle = 'rgba(30,30,34,.62)';
          for (let k = 0; k < 8; k++) g.fillRect(w * 0.1, h * (0.24 + k * 0.085), w * (0.45 + r() * 0.35), h * 0.028);
          g.fillStyle = '#444';
          g.beginPath();
          g.arc(w / 2, 4, 2.4, 0, 7);
          g.fill();
          g.restore();
        }
      break;
    }
    case 'honor': {
      const k = Number(d.text.slice(1)) || 0;
      g.fillStyle = '#cfc6ad';
      g.fillRect(0, 0, W, H);
      const v = g.createLinearGradient(0, 0, 0, H * 0.75);
      v.addColorStop(0, '#8f8a7c');
      v.addColorStop(1, '#4d4a42');
      g.fillStyle = v;
      g.fillRect(W * 0.07, H * 0.05, W * 0.86, H * 0.72);
      const cx = W * (0.5 + (r() - 0.5) * 0.05),
        cy = H * 0.34;
      if (k % 5 !== 4) {
        g.fillStyle = '#26241f';
        g.beginPath();
        g.moveTo(W * 0.12, H * 0.77);
        g.quadraticCurveTo(W * 0.2, H * 0.54, cx, H * 0.53);
        g.quadraticCurveTo(W * 0.8, H * 0.54, W * 0.88, H * 0.77);
        g.fill();
        g.fillStyle = '#b9b09a';
        g.beginPath();
        g.ellipse(cx, cy, W * 0.14, H * 0.135, 0, 0, 7);
        g.fill();
        g.fillRect(cx - W * 0.06, cy + H * 0.08, W * 0.12, H * 0.12);
        g.fillStyle = 'rgba(40,36,28,.5)';
        g.beginPath();
        g.ellipse(cx + W * 0.06, cy, W * 0.085, H * 0.13, 0, 0, 7);
        g.fill();
        g.fillStyle = '#1e1b17';
        g.beginPath();
        g.ellipse(cx, cy - H * 0.09, W * 0.15, H * 0.07, 0, Math.PI, 0);
        g.fill();
        g.fillRect(cx - W * 0.08, cy - 3, W * 0.05, 4);
        g.fillRect(cx + W * 0.03, cy - 3, W * 0.05, 4);
        g.fillRect(cx - W * 0.03, cy + H * 0.075, W * 0.06, 3);
      } else {
        g.fillStyle = '#17150f';
        g.fillRect(W * 0.07, H * 0.05, W * 0.86, H * 0.72);
      }
      g.fillStyle = '#8e2018';
      g.fillRect(W * 0.07, H * 0.8, W * 0.86, H * 0.05);
      g.fillStyle = 'rgba(30,28,24,.7)';
      g.fillRect(W * 0.2, H * 0.88, W * 0.6, H * 0.025);
      g.fillRect(W * 0.28, H * 0.93, W * 0.44, H * 0.02);
      break;
    }
    case 'relief': {
      g.clearRect(0, 0, W, H);
      const s = Math.min(W, H);
      if (d.text === 'star') {
        starRim(g, W / 2, H / 2 + s * 0.03, s * 0.47, '#a3201c', '#d9b055');
        hammerSickle(g, W / 2, H / 2 + s * 0.04, s * 0.27, '#f0cf74');
      } else {
        g.fillStyle = 'rgba(20,8,6,.5)';
        g.beginPath();
        g.arc(W / 2 + s * 0.012, H / 2 + s * 0.018, s * 0.45, 0, 7);
        g.fill();
        g.fillStyle = '#5c1a14';
        g.beginPath();
        g.arc(W / 2, H / 2, s * 0.445, 0, 7);
        g.fill();
        unionEmblem(g, W / 2, H / 2, s * 0.98);
      }
      // Russ und Laufspuren
      for (let i = 0; i < 30; i++) {
        g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.07})`;
        g.globalCompositeOperation = 'source-atop';
        g.fillRect(W * r(), H * r() * 0.7, 1 + r() * W * 0.02, H * (0.1 + r() * 0.4));
      }
      g.globalCompositeOperation = 'source-over';
      break;
    }
    case 'prices': {
      // Preise von 1976 (staatlich festgesetzt, je nach Zone leicht verschieden)
      g.fillStyle = '#23352f';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = '#b9a878';
      g.lineWidth = Math.max(2, W * 0.012);
      g.strokeRect(W * 0.03, W * 0.03, W * 0.94, H - W * 0.06);
      g.fillStyle = '#efe4c0';
      g.font = `600 ${H * 0.1}px Oswald`;
      g.fillText('ЦЕНЫ', W / 2, H * 0.115);
      const L: [string, string][] = [
        ['Молоко 0,5 л', '16 к.'],
        ['Кефир 0,5 л', '15 к.'],
        ['Ряженка', '18 к.'],
        ['Сливки 10%', '20 к.'],
        ['Сметана 200 г', '35 к.'],
        ['Творог 1 кг', '90 к.'],
        ['Посуда 0,5 л', '15 к.'],
      ];
      const n = H > W ? 7 : 5;
      for (let i = 0; i < n; i++) {
        const y = H * (0.25 + (i * 0.7) / n);
        g.font = `400 ${Math.min((H * 0.52) / n, W * 0.082)}px "PT Serif"`;
        g.textAlign = 'left';
        g.fillStyle = i === 4 ? 'rgba(239,228,192,.35)' : '#e6dbb6';
        g.fillText(L[i][0], W * 0.09, y);
        g.textAlign = 'right';
        g.fillText(L[i][1], W * 0.91, y);
        if (i === 4) {
          g.strokeStyle = 'rgba(239,228,192,.7)';
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(W * 0.08, y);
          g.lineTo(W * 0.92, y - 3);
          g.stroke();
        }
      }
      noise(W / 2, 0.14);
      break;
    }
    case 'calendar': {
      // Wandkalender 1976, aufgeschlagen im Dezember; der 14. war ein Dienstag
      g.fillStyle = '#e3dcc4';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#a3201c';
      g.fillRect(0, 0, W, H * 0.36);
      starRim(g, W * 0.2, H * 0.18, H * 0.1, '#c22a20', '#efd58a');
      g.fillStyle = '#f0e2ba';
      g.font = `700 ${H * 0.2}px Oswald`;
      g.fillText('1976', W * 0.62, H * 0.19);
      g.fillStyle = '#23211c';
      g.font = `600 ${H * 0.075}px Oswald`;
      g.fillText('ДЕКАБРЬ', W / 2, H * 0.425);
      const D = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
        cw = W * 0.128;
      g.font = `400 ${H * 0.045}px "PT Serif"`;
      D.forEach((q, i) => {
        g.fillStyle = i > 4 ? '#a3201c' : '#4a463c';
        g.fillText(q, W * 0.115 + i * cw, H * 0.5);
      });
      for (let q = 1; q <= 31; q++) {
        const k = q + 1, // 1. Dezember 1976 = Mittwoch
          x = W * 0.115 + (k % 7) * cw,
          y = H * (0.57 + Math.floor(k / 7) * 0.082);
        g.fillStyle = k % 7 > 4 ? '#a3201c' : '#23211c';
        g.fillText(String(q), x, y);
        if (q < 14) {
          g.strokeStyle = 'rgba(40,40,60,.6)';
          g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(x - cw * 0.3, y - H * 0.02);
          g.lineTo(x + cw * 0.3, y + H * 0.02);
          g.stroke();
        } else if (q === 14) {
          g.strokeStyle = '#a3201c';
          g.lineWidth = 2.6;
          g.beginPath();
          g.arc(x, y, cw * 0.42, 0, 7);
          g.stroke();
        }
      }
      wear(g, W, H, r, 0.25);
      break;
    }
    case 'timetable': {
      g.fillStyle = '#d6d0bd';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#1d3a5f';
      g.fillRect(0, 0, W, H * 0.2);
      fit(g, d.text, W * 0.86, H * 0.09, ['Oswald', 600]);
      g.fillStyle = '#e8edf0';
      g.fillText(d.text, W / 2, H * 0.105);
      g.fillStyle = '#23252a';
      g.font = `400 ${H * 0.04}px "PT Mono"`;
      for (let i = 0; i < 11; i++) {
        const y = H * (0.26 + i * 0.062);
        g.textAlign = 'left';
        g.fillText(String((6 + i * 1.5) | 0).padStart(2, '0'), W * 0.07, y);
        g.textAlign = 'right';
        // Nach 23 Uhr faehrt nichts mehr
        g.fillText(i > 9 ? '—' : `${10 + Math.floor(r() * 9)}  ${30 + Math.floor(r() * 9)}  ${50 + Math.floor(r() * 9)}`, W * 0.93, y);
      }
      noise(W / 2, 0.2);
      break;
    }
    case 'mosaic':
      drawMosaic(g, W, H, d.text, seed);
      break;
    case 'clock':
      drawMotif(g, 'clock', '#7a1a14', '#1c1f24', '#e8e2cc', '#c29543');
      break;
    case 'news': {
      // Aufgeschlagene Seite: Titelkopf, Schlagzeile, Spalten, zwei gerasterte Bilder
      g.fillStyle = '#cdc6b0';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#1d1b17';
      fit(g, d.text, W * 0.62, H * 0.1, ['Oswald', 700], 0.02);
      g.fillText(d.text, W * 0.42, H * 0.075);
      g.fillStyle = '#7c1b15';
      g.fillRect(W * 0.8, H * 0.03, W * 0.13, H * 0.085);
      g.fillStyle = '#1d1b17';
      g.fillRect(W * 0.05, H * 0.138, W * 0.9, H * 0.006);
      g.fillRect(W * 0.06, H * 0.165, W * (0.6 + r() * 0.2), H * 0.032);
      g.fillRect(W * 0.06, H * 0.21, W * (0.4 + r() * 0.2), H * 0.018);
      const pics = [
        [0, 0.26 + r() * 0.06, 2, 0.24],
        [2 + Math.floor(r() * 2), 0.62 + r() * 0.08, 1, 0.16],
      ];
      for (let c = 0; c < 4; c++)
        for (let y = 0.255; y < 0.95; y += 0.0135) {
          if (pics.some((p) => c >= p[0] && c < p[0] + p[2] && y > p[1] - 0.02 && y < p[1] + p[3] + 0.01)) continue;
          g.fillStyle = `rgba(29,27,23,${0.4 + r() * 0.25})`;
          g.fillRect(W * (0.055 + c * 0.228), H * y, W * (r() < 0.1 ? 0.1 : 0.2), H * 0.006);
        }
      for (const [c, y, n, h] of pics) {
        const x = W * (0.055 + c * 0.228),
          w = W * (n * 0.228 - 0.028),
          q = g.createLinearGradient(0, H * y, 0, H * (y + h));
        q.addColorStop(0, '#8d8878');
        q.addColorStop(1, '#3a372f');
        g.fillStyle = q;
        g.fillRect(x, H * y, w, H * h);
        g.fillStyle = '#2a2822';
        for (let i = 0; i < 5; i++) g.fillRect(x + w * (0.05 + i * 0.19), H * (y + h * (0.35 + r() * 0.3)), w * 0.14, H * h * 0.5);
      }
      wear(g, W, H, r, 0.25);
      break;
    }
    case 'photo':
      photo(g, d.text, W, H, r);
      break;
    case 'tv': {
      // Bildroehre: laufend mit Testbild oder dunkel mit Spiegelung
      const on = d.text === 'on',
        v = g.createRadialGradient(W / 2, H / 2, W * 0.1, W / 2, H / 2, W * 0.7);
      v.addColorStop(0, on ? '#9fb4c4' : '#1d2426');
      v.addColorStop(1, on ? '#3c4c5c' : '#070909');
      g.fillStyle = v;
      g.fillRect(0, 0, W, H);
      if (on) {
        for (let i = 0; i < 7; i++) {
          g.fillStyle = ['#c8d2d8', '#a8b4bc', '#8894a0', '#6c7884', '#505c68', '#38424c', '#20282e'][i];
          g.fillRect(W * (0.12 + i * 0.11), H * 0.3, W * 0.11, H * 0.34);
        }
        g.strokeStyle = 'rgba(230,240,245,.7)';
        g.lineWidth = 2;
        g.beginPath();
        g.arc(W / 2, H * 0.48, H * 0.4, 0, 7);
        g.stroke();
        for (let y = 0; y < H; y += 3) {
          g.fillStyle = 'rgba(0,0,0,.22)';
          g.fillRect(0, y, W, 1);
        }
      } else {
        g.fillStyle = 'rgba(180,200,210,.1)';
        g.beginPath();
        g.moveTo(W * 0.1, H * 0.1);
        g.lineTo(W * 0.4, H * 0.08);
        g.lineTo(W * 0.2, H * 0.6);
        g.fill();
      }
      break;
    }
    case 'paper':
      g.fillStyle = '#d5ccb0';
      g.fillRect(0, 0, W, H);
      put('#23211c', 0.86, 0.3);
      wear(g, W, H, r, 0.3);
      break;
    case 'arrow':
      g.fillStyle = '#d6d0bd';
      g.fillRect(0, 0, W, H);
      put('#8e2018', 0.84, 0.6);
      break;
  }
}
const PPM: Partial<Record<SignStyle, number>> = {
  mosaic: 150,
  slogan: 150,
  neon: 130,
  gold: 170,
  board: 200,
  honor: 210,
  plate: 260,
  relief: 170,
  prices: 420,
  calendar: 520,
  timetable: 420,
  paper: 330,
  photo: 300,
  tv: 260,
};
export interface SignPage {
  tex: THREE.Texture;
  opaque: boolean;
  emissive: boolean;
  /** weiche Kanten: echte Transparenz statt Schwellwert */ soft: boolean;
  items: { d: SignDef; uv: [number, number, number, number] }[];
}
const CUT = new Set(['gold', 'relief', 'stencil', 'banner', 'badge']);
/** Packt alle Schilder in wenige Atlasseiten (getrennt nach Leuchtschrift/transparent/deckend). */
export function buildSigns(signs: SignDef[], maxSize: number, scale: number): SignPage[] {
  const pages: SignPage[] = [];
  for (const kind of ['solid', 'cut', 'glow', 'soft'] as const) {
    const L = signs.filter(
      (s) =>
        (s.style === 'neon' || s.style === 'dark' || (s.style === 'tv' && s.text === 'on')
          ? 'glow'
          : s.style === 'grime'
            ? 'soft'
            : CUT.has(s.style)
              ? 'cut'
              : 'solid') === kind,
    );
    if (!L.length) continue;
    const S = Math.min(2048, maxSize),
      uniq = new Map<string, { d: SignDef; w: number; h: number; s?: Slot }>();
    for (const d of L) {
      const k = `${d.style}|${d.text}|${d.w.toFixed(2)}|${d.h.toFixed(2)}`;
      if (!uniq.has(k)) {
        let p = (PPM[d.style] ?? 170) * scale;
        p = Math.min(p, (S - 8) / d.w, (S - 8) / d.h, 1100 / d.w);
        uniq.set(k, { d, w: Math.max(8, Math.round(d.w * p)), h: Math.max(8, Math.round(d.h * p)) });
      }
    }
    const arr = [...uniq.values()].sort((a, b) => b.h - a.h);
    let page = 0,
      x = 0,
      y = 0,
      rh = 0;
    for (const a of arr) {
      if (x + a.w + 4 > S) {
        x = 0;
        y += rh + 4;
        rh = 0;
      }
      if (y + a.h + 4 > S) {
        page++;
        x = y = rh = 0;
      }
      a.s = { x: x + 2, y: y + 2, w: a.w, h: a.h, page };
      x += a.w + 4;
      rh = Math.max(rh, a.h);
    }
    for (let p = 0; p <= page; p++) {
      const used = arr.filter((a) => a.s!.page === p),
        H = p < page ? S : Math.min(S, 1 << Math.ceil(Math.log2(Math.max(64, ...used.map((a) => a.s!.y + a.s!.h + 2))))),
        [c, g] = cv(S, H);
      used.forEach((a, i) => {
        const s = a.s!;
        const [q, gq] = cv(s.w, s.h);
        drawSign(gq, a.d, s.w, s.h, i * 31 + p * 7 + 5);
        g.drawImage(q, s.x, s.y);
      });
      const t = tex(c);
      pages.push({
        tex: t,
        opaque: kind === 'solid',
        emissive: kind === 'glow',
        soft: kind === 'soft',
        items: L.filter((d) => uniq.get(`${d.style}|${d.text}|${d.w.toFixed(2)}|${d.h.toFixed(2)}`)!.s!.page === p).map((d) => {
          const s = uniq.get(`${d.style}|${d.text}|${d.w.toFixed(2)}|${d.h.toFixed(2)}`)!.s!;
          return { d, uv: [s.x / S, 1 - (s.y + s.h) / H, (s.x + s.w) / S, 1 - s.y / H] };
        }),
      });
    }
  }
  return pages;
}
/** Staatsflagge der UdSSR, Seitenverhaeltnis 1:2; Emblem im oberen Eck am Mast. Verwittert: Falten, Naht, Russ, Ausfransung. */
export function flagTexture(): THREE.Texture {
  const W = 512,
    H = 256,
    [c, g] = cv(W, H),
    r = rng(1922),
    red = '#ab1118';
  g.fillStyle = red;
  g.fillRect(0, 0, W, H);
  // Emblem etwas groesser als das Viertel der Flaggenhoehe, damit es nachts lesbar bleibt
  const q = H * 0.33,
    cx = H / 3 + 4;
  hammerSickle(g, cx, H * 0.36, q, '#e8b93c', red);
  starRim(g, cx, H * 0.125, H * 0.068, '#c2161c', '#e8b93c');
  // Gewebe
  for (let y = 0; y < H; y += 2) {
    g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.05})`;
    g.fillRect(0, y, W, 1);
  }
  for (let x = 0; x < W; x += 3) {
    g.fillStyle = `rgba(255,190,150,${r() * 0.035})`;
    g.fillRect(x, 0, 1, H);
  }
  // Verblichen zum freien Ende, dunkler an Mast und Naht
  const v = g.createLinearGradient(0, 0, W, 0);
  v.addColorStop(0, 'rgba(20,0,0,.4)');
  v.addColorStop(0.05, 'rgba(20,0,0,.05)');
  v.addColorStop(0.35, 'rgba(0,0,0,.12)');
  v.addColorStop(0.62, 'rgba(255,170,130,.06)');
  v.addColorStop(1, 'rgba(60,20,16,.3)');
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#7a0f12';
  g.fillRect(0, 0, 9, H);
  g.strokeStyle = 'rgba(40,0,0,.5)';
  g.lineWidth = 1.4;
  g.setLineDash([5, 3]);
  for (const y of [6, H - 6]) {
    g.beginPath();
    g.moveTo(10, y);
    g.lineTo(W, y);
    g.stroke();
  }
  g.setLineDash([]);
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgba(10,6,6,${0.03 + r() * 0.08})`;
    g.beginPath();
    g.ellipse(r() * W, r() * H, 10 + r() * 46, 4 + r() * 18, r() * 3, 0, 7);
    g.fill();
  }
  // Ausgefranst
  g.globalCompositeOperation = 'destination-out';
  for (let y = 0; y < H; y += 3) {
    const n = 2 + r() * 9 + (r() < 0.07 ? 16 : 0);
    g.fillRect(W - n, y, n, 3);
  }
  g.globalCompositeOperation = 'source-over';
  return tex(c, 8);
}
export function bannerTexture(text: string, w: number, h: number): THREE.Texture {
  const H = 128,
    W = Math.min(2048, Math.round((H * w) / h)),
    [c, g] = cv(W, H);
  drawSign(g, { text, style: 'slogan', w, h, m: [], zone: 0 }, W, H, text.length);
  return tex(c);
}
export function radial(size: number, stops: [number, string][]): THREE.Texture {
  const [c, g] = cv(size, size),
    v = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [a, b] of stops) v.addColorStop(a, b);
  g.fillStyle = v;
  g.fillRect(0, 0, size, size);
  return tex(c, 1);
}
