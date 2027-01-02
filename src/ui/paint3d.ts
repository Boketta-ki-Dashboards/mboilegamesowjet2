import * as THREE from 'three';

/**
 * Zeichnet ein kleines Netz ohne Grafikkarte auf eine Leinwand: flach schattierte Dreiecke mit eigenem Tiefenpuffer. Ein Bild
 * kostet wenige Millisekunden, braucht keinen zweiten WebGL-Kontext und sieht aus wie eine Darstellung von damals. Bloss nach
 * Tiefe zu sortieren genuegte nicht: Flache Scheiben uebereinander (Uhr, Medaille) tauschten beim Drehen die Plaetze.
 */
export interface Face {
  /** Ecken */ v: [THREE.Vector3, THREE.Vector3, THREE.Vector3];
  n: THREE.Vector3;
  c: [number, number, number];
}
export interface Solid {
  faces: Face[];
  r: number;
  mid: THREE.Vector3;
}
/** Dreiecke eines Netzes oder einer Gruppe mit ihren Farben */
export function solid(o: THREE.Object3D | THREE.BufferGeometry): Solid {
  const faces: Face[] = [],
    box = new THREE.Box3(),
    add = (g: THREE.BufferGeometry, m: THREE.Matrix4, tint: THREE.Color | null): void => {
      const P = g.attributes.position,
        C = g.attributes.color as THREE.BufferAttribute | undefined,
        I = g.index,
        n = I ? I.count : P.count;
      for (let i = 0; i < n; i += 3) {
        const k = [0, 1, 2].map((q) => (I ? I.getX(i + q) : i + q)),
          v = k.map((q) => new THREE.Vector3().fromBufferAttribute(P, q).applyMatrix4(m)) as Face['v'],
          u = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0]));
        if (u.lengthSq() < 1e-16) continue;
        const col = new THREE.Color(1, 1, 1);
        if (C) {
          col.setRGB(0, 0, 0);
          for (const q of k) {
            col.r += C.getX(q) / 3;
            col.g += C.getY(q) / 3;
            col.b += C.getZ(q) / 3;
          }
        }
        if (tint) col.multiply(tint);
        faces.push({ v, n: u.normalize(), c: [col.r, col.g, col.b] });
        v.forEach((q) => box.expandByPoint(q));
      }
    };
  if (o instanceof THREE.BufferGeometry) add(o, new THREE.Matrix4(), null);
  else {
    o.updateMatrixWorld(true);
    const inv = o.matrixWorld.clone().invert();
    o.traverse((q) => {
      const m = q as THREE.Mesh;
      if (!m.isMesh) return;
      const t = m.material as THREE.MeshStandardMaterial;
      add(m.geometry, inv.clone().multiply(m.matrixWorld), t.color ?? null);
    });
  }
  const mid = box.getCenter(new THREE.Vector3());
  return { faces, mid, r: Math.max(1e-4, box.getSize(new THREE.Vector3()).length() / 2) };
}
const L = new THREE.Vector3(-0.45, 0.75, 0.62).normalize(),
  M = new THREE.Matrix4(),
  E = new THREE.Euler(),
  N = new THREE.Vector3();
/** Fuellt `px` (RGBA, kleinstes Byte zuerst) mit dem Bild des Koerpers; `zb` ist der Tiefenpuffer derselben Groesse. */
export function raster(
  s: Solid,
  yaw: number,
  pitch: number,
  zoom: number,
  back: boolean,
  w: number,
  h: number,
  px: Uint32Array,
  zb: Float32Array,
): void {
  const k = ((Math.min(w, h) * 0.47) / s.r) * zoom,
    // Was buendig aufliegt, kam spaeter dazu und gehoert nach oben
    eps = s.r * k * 2e-4;
  px.fill(0);
  zb.fill(-1e9);
  M.makeRotationFromEuler(E.set(pitch, yaw, 0, 'XYZ'));
  for (const f of s.faces) {
    N.copy(f.n).transformDirection(M);
    if (N.z <= 0.01 && !back) continue;
    if (N.z < 0) N.negate();
    for (let i = 0; i < 3; i++) {
      V.copy(f.v[i]).sub(s.mid).applyMatrix4(M);
      T[i * 3] = w / 2 + V.x * k;
      T[i * 3 + 1] = h / 2 - V.y * k;
      T[i * 3 + 2] = V.z * k;
    }
    const [x0, y0, z0, x1, y1, z1, x2, y2, z2] = T,
      area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (Math.abs(area) < 1e-6) continue;
    const l = 0.34 + 0.8 * Math.max(0, N.dot(L)) + 0.14 * N.z,
      q = (v: number): number => Math.round(255 * Math.min(1, Math.pow(Math.min(1, v * l), 1 / 2.2))),
      c = ((255 << 24) | (q(f.c[2]) << 16) | (q(f.c[1]) << 8) | q(f.c[0])) >>> 0,
      xa = Math.max(0, Math.floor(Math.min(x0, x1, x2) - 0.5)),
      xb = Math.min(w - 1, Math.ceil(Math.max(x0, x1, x2) - 0.5)),
      ya = Math.max(0, Math.floor(Math.min(y0, y1, y2) - 0.5)),
      yb = Math.min(h - 1, Math.ceil(Math.max(y0, y1, y2) - 0.5));
    for (let y = ya; y <= yb; y++)
      for (let x = xa; x <= xb; x++) {
        const X = x + 0.5,
          Y = y + 0.5,
          a = ((x1 - X) * (y2 - Y) - (x2 - X) * (y1 - Y)) / area,
          b = ((x2 - X) * (y0 - Y) - (x0 - X) * (y2 - Y)) / area,
          d = 1 - a - b;
        if (a < -1e-4 || b < -1e-4 || d < -1e-4) continue;
        const z = a * z0 + b * z1 + d * z2,
          i = y * w + x;
        if (z < zb[i] - eps) continue;
        zb[i] = z;
        px[i] = c;
      }
  }
}
const T = new Float64Array(9);
/** Zwischenbild je Groesse; die Sammlung braucht zwei, die Tasche eines */
const sheets = new Map<string, { cv: HTMLCanvasElement; img: ImageData; px: Uint32Array; zb: Float32Array }>();
/** Malt den Koerper in die Mitte der Leinwand. `back`: auch abgewandte Flaechen (offene Formen). */
export function paint(cv: HTMLCanvasElement, s: Solid, yaw: number, pitch: number, zoom = 1, back = true): void {
  const g = cv.getContext('2d')!,
    W = cv.width,
    H = cv.height,
    // Doppelt so fein gerechnet und verkleinert: glatte Kanten. Auf grossen Leinwaenden sind die Bildpunkte fein genug
    S = W * H < 2e5 ? 2 : 1,
    w = W * S,
    h = H * S,
    id = w + 'x' + h;
  let B = sheets.get(id);
  if (!B) {
    if (sheets.size > 5) sheets.clear();
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const img = c.getContext('2d')!.createImageData(w, h);
    B = { cv: c, img, px: new Uint32Array(img.data.buffer), zb: new Float32Array(w * h) };
    sheets.set(id, B);
  }
  raster(s, yaw, pitch, zoom, back, w, h, B.px, B.zb);
  B.cv.getContext('2d')!.putImageData(B.img, 0, 0);
  g.clearRect(0, 0, W, H);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(B.cv, 0, 0, W, H);
}
const V = new THREE.Vector3();
