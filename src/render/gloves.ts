import * as THREE from 'three';

/** Handschuhe (0.17): dieselbe Hand, andere Haut. Faerbt die Ecken um und traegt den Stoff etwas auf; kein zusaetzliches Netz. */
interface Glove {
  base: number;
  /** zweite Farbe: Handflaeche, Streifen, Naht */ trim?: number;
  cuff: number;
  /** Staerke des Stoffs in Metern */ thick: number;
  rough: number;
  style: 'plain' | 'knit' | 'palm' | 'seam' | 'stripe' | 'zigzag' | 'stain' | 'holes' | 'ikat' | 'tips' | 'rope' | 'mosaic' | 'worn';
}
export const GLOVES: Record<string, Glove> = {
  'g-wolle': { base: 0x45474a, cuff: 0x36383b, thick: 0.0016, rough: 1, style: 'knit' },
  'g-leder': { base: 0x6b4327, cuff: 0x4e301b, thick: 0.0009, rough: 0.52, style: 'seam', trim: 0x3a2413 },
  'g-arbeit': { base: 0x23252a, cuff: 0x17181b, thick: 0.0013, rough: 0.85, style: 'palm', trim: 0x101113 },
  'g-winter': { base: 0xb3a283, cuff: 0x8e7f62, thick: 0.0024, rough: 1, style: 'knit' },
  'g-stoff': { base: 0x59603a, cuff: 0x474d2e, thick: 0.0011, rough: 0.96, style: 'seam', trim: 0x3f4428 },
  'g-mechanik': { base: 0x7d7a70, cuff: 0x4b4a45, thick: 0.0012, rough: 0.9, style: 'stain', trim: 0x1b1a18 },
  'g-polar': { base: 0x3d4a58, cuff: 0xd8d2c4, thick: 0.0028, rough: 1, style: 'plain' },
  'g-hafen': { base: 0xa89b78, cuff: 0x7a6e50, thick: 0.0015, rough: 0.97, style: 'palm', trim: 0x6a4a2a },
  'g-rot': { base: 0x5e1519, cuff: 0x420d10, thick: 0.0008, rough: 0.4, style: 'seam', trim: 0x2f0709 },
  'g-naht': { base: 0x6d6257, cuff: 0x564c43, thick: 0.0014, rough: 1, style: 'zigzag', trim: 0xc7b48a },
  'g-schutz': { base: 0xb9bcb6, cuff: 0x8c8f8a, thick: 0.0026, rough: 0.72, style: 'palm', trim: 0xa8481c },
  'g-schaffner': { base: 0x1e2c48, cuff: 0x8f959c, thick: 0.0011, rough: 0.9, style: 'stripe', trim: 0x8f959c },
  'g-muster': { base: 0x7e2724, cuff: 0xe2d9c4, thick: 0.0019, rough: 1, style: 'zigzag', trim: 0xe2d9c4 },
  'g-matrose': { base: 0xc9c9c2, cuff: 0x24406a, thick: 0.0011, rough: 0.96, style: 'stripe', trim: 0x24406a },
  'g-fahrer': { base: 0x3a2a1e, cuff: 0x2a1d14, thick: 0.0008, rough: 0.48, style: 'holes', trim: 0xb08873 },
  'g-ikat': { base: 0x9a2c4a, cuff: 0x2a5d6e, thick: 0.0012, rough: 0.8, style: 'ikat', trim: 0xe3b23a },
  'g-samt': { base: 0x161d3a, cuff: 0xa98b4a, thick: 0.001, rough: 0.7, style: 'plain' },
  'g-berg': { base: 0x59574f, cuff: 0x403e38, thick: 0.0026, rough: 1, style: 'rope', trim: 0xb02a1c },
  g20: { base: 0x14503c, cuff: 0xc9a24a, thick: 0.0011, rough: 0.42, style: 'mosaic', trim: 0xd9b04a },
  'g-zone': { base: 0x56604e, cuff: 0x3d4538, thick: 0.0021, rough: 0.6, style: 'worn', trim: 0xa9aea0 },
  'g-oel': { base: 0xc99a1e, cuff: 0x8f6c12, thick: 0.0018, rough: 0.55, style: 'tips', trim: 0x17150f },
};
const LUMA = (r: number, g: number, b: number): number => 0.3 * r + 0.55 * g + 0.15 * b,
  SKIN = new THREE.Color(0xb08873),
  S0 = LUMA(SKIN.r, SKIN.g, SKIN.b),
  hash = (x: number, y: number): number => {
    const q = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return q - Math.floor(q);
  };
/** Merkt sich die nackte Hand eines Netzes, damit sich Handschuhe beliebig oft wechseln lassen. */
interface Bare {
  pos: Float32Array;
  col: Float32Array;
}
const bare = new WeakMap<THREE.BufferGeometry, Bare>();
/**
 * `along`: Richtung der Finger, `back`: Richtung des Handrueckens im Raum des Netzes, `off`: Versatz, damit die Knoechel bei 0,087
 * liegen. id leer = nackte Hand.
 */
export function dress(g: THREE.BufferGeometry, id: string, along: THREE.Vector3, back: THREE.Vector3, off = 0): void {
  const P = g.attributes.position as THREE.BufferAttribute,
    C = g.attributes.color as THREE.BufferAttribute,
    N = g.attributes.normal as THREE.BufferAttribute;
  let B = bare.get(g);
  if (!B) bare.set(g, (B = { pos: (P.array as Float32Array).slice(), col: (C.array as Float32Array).slice() }));
  const G = GLOVES[id],
    p = new THREE.Vector3(),
    n = new THREE.Vector3(),
    a = new THREE.Color(),
    t = new THREE.Color(),
    side = along.clone().cross(back).normalize();
  for (let i = 0; i < P.count; i++) {
    p.fromArray(B.pos, i * 3);
    n.fromBufferAttribute(N, i);
    if (!G) {
      P.setXYZ(i, p.x, p.y, p.z);
      C.setXYZ(i, B.col[i * 3], B.col[i * 3 + 1], B.col[i * 3 + 2]);
      continue;
    }
    const u = p.dot(along) + off,
      w = p.dot(side),
      up = n.dot(back),
      // Falten und Gelenke der Hand zeichnen sich durch den Stoff schwaecher ab
      shade = 1 + (Math.min(1.2, LUMA(B.col[i * 3], B.col[i * 3 + 1], B.col[i * 3 + 2]) / S0) - 1) * 0.6;
    a.set(G.base);
    t.set(G.trim ?? G.base);
    let k = 0,
      m = 1,
      th = G.thick;
    if (G.style === 'knit') m = 0.84 + 0.16 * Math.cos(w * 2600) * Math.cos(u * 900);
    else if (G.style === 'palm') k = up < -0.15 ? 1 : 0;
    else if (G.style === 'seam') k = up > 0.55 && Math.abs(Math.cos(w * 260)) < 0.16 ? 0.9 : 0;
    else if (G.style === 'stripe') k = up > 0.25 && Math.abs(((u * 62) % 1) - 0.5) < 0.1 && u < 0.085 ? 1 : 0;
    else if (G.style === 'zigzag') k = Math.abs(((u * 95 + Math.abs(((w * 70) % 1) - 0.5)) % 1) - 0.5) < 0.17 ? 1 : 0;
    else if (G.style === 'stain')
      k = Math.min(1, Math.max(0, hash(Math.round(u * 110), Math.round(w * 110)) * 1.6 - 0.75 + (up < 0 ? 0.3 : 0)));
    else if (G.style === 'holes') k = up > 0.4 && Math.abs(u - 0.085) < 0.0075 ? 1 : 0;
    else if (G.style === 'ikat') {
      const q = (((u * 46 + Math.sin(w * 190) * 0.3) % 1) + 1) % 1;
      k = q < 0.3 ? 1 : 0;
      if (q > 0.55 && q < 0.8) a.set(G.cuff);
    } else if (G.style === 'tips') k = u > 0.118 || up < -0.5 ? 0.9 : 0;
    else if (G.style === 'rope') k = Math.abs(u - 0.03) < 0.004 || Math.abs(u - 0.088) < 0.0035 ? 1 : 0;
    else if (G.style === 'mosaic') {
      // Ledermosaik: Ranken in Rot und Blau auf Gruen, jede Flaeche mit Goldfaden umstochen
      const q = Math.sin(w * 230 + Math.sin(u * 150) * 1.5) * Math.cos(u * 128 - Math.sin(w * 160));
      if (q > 0.34) a.set(0x8e1f2a);
      else if (q < -0.46) a.set(0x1f3f78);
      k = Math.abs(q - 0.34) < 0.11 || Math.abs(q + 0.46) < 0.1 ? 0.95 : 0;
      if (up < -0.35) {
        k = 0;
        a.set(0x5a2f1c);
      }
    } else if (G.style === 'worn')
      k = Math.min(0.85, Math.max(0, (u - 0.1) * 16) + (hash(Math.round(u * 160), Math.round(w * 160)) > 0.82 ? 0.35 : 0));
    if (G.style === 'holes' && k) th = 0;
    if (G.style === 'rope' && k) th += 0.0012;
    a.lerp(t, k).multiplyScalar(shade * m);
    P.setXYZ(i, p.x + n.x * th, p.y + n.y * th, p.z + n.z * th);
    C.setXYZ(i, a.r, a.g, a.b);
  }
  P.needsUpdate = C.needsUpdate = true;
}
