import * as THREE from 'three';

/**
 * Zeichnet ein kleines Netz ohne Grafikkarte auf eine Leinwand: Dreiecke, nach Tiefe sortiert, flach schattiert. Ein Bild kostet
 * Bruchteile einer Millisekunde, braucht keinen zweiten WebGL-Kontext und sieht aus wie eine Darstellung von damals.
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
/** Malt den Koerper in die Mitte der Leinwand. `back`: auch abgewandte Flaechen (offene Formen). */
export function paint(cv: HTMLCanvasElement, s: Solid, yaw: number, pitch: number, zoom = 1, back = true): void {
  const g = cv.getContext('2d')!,
    W = cv.width,
    H = cv.height,
    k = ((Math.min(W, H) * 0.47) / s.r) * zoom;
  g.clearRect(0, 0, W, H);
  M.makeRotationFromEuler(E.set(pitch, yaw, 0, 'XYZ'));
  const D: { z: number; p: number[]; f: string }[] = [];
  for (const f of s.faces) {
    N.copy(f.n).transformDirection(M);
    if (N.z <= 0.01 && !back) continue;
    if (N.z < 0) N.negate();
    const p: number[] = [];
    let z = 0;
    for (const v of f.v) {
      const q = V.copy(v).sub(s.mid).applyMatrix4(M);
      z += q.z;
      p.push(W / 2 + q.x * k, H / 2 - q.y * k);
    }
    const l = 0.34 + 0.8 * Math.max(0, N.dot(L)) + 0.14 * N.z,
      c = f.c.map((q) => Math.round(255 * Math.min(1, Math.pow(Math.min(1, q * l), 1 / 2.2))));
    D.push({ z, p, f: `rgb(${c.join()})` });
  }
  D.sort((a, b) => a.z - b.z);
  g.lineWidth = 0.7;
  g.lineJoin = 'round';
  for (const { p, f } of D) {
    g.fillStyle = g.strokeStyle = f;
    g.beginPath();
    g.moveTo(p[0], p[1]);
    g.lineTo(p[2], p[3]);
    g.lineTo(p[4], p[5]);
    g.closePath();
    g.fill();
    g.stroke();
  }
}
const V = new THREE.Vector3();
