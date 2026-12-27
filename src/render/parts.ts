import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Kleine Gegenstaende aus gefaerbten Grundkoerpern, jeder am Ende ein einziges Netz mit einem gemeinsamen Material. */
export class Parts {
  private list: THREE.BufferGeometry[] = [];
  private put(g: THREE.BufferGeometry, color: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): this {
    const q = g.index ? g.toNonIndexed() : g,
      c = new THREE.Color(color).convertSRGBToLinear(),
      n = q.attributes.position.count,
      a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    q.setAttribute('color', new THREE.BufferAttribute(a, 3));
    q.deleteAttribute('uv');
    q.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
    if (q !== g) g.dispose();
    this.list.push(q);
    return this;
  }
  box(c: number, x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, ry = 0, rz = 0): this {
    return this.put(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz);
  }
  rod(c: number, x: number, y: number, z: number, r0: number, r1: number, h: number, rx = 0, ry = 0, rz = 0, n = 7): this {
    return this.put(new THREE.CylinderGeometry(r0, r1, h, n), c, x, y, z, rx, ry, rz);
  }
  ball(c: number, x: number, y: number, z: number, r: number, sy = 1): this {
    return this.put(new THREE.SphereGeometry(r, 8, 6).scale(1, sy, 1), c, x, y, z);
  }
  done(): THREE.BufferGeometry {
    const g = mergeGeometries(this.list)!;
    this.list.forEach((q) => q.dispose());
    this.list = [];
    return g;
  }
}
/** Ein Material fuer alles Kleine: Farbe steckt in den Ecken. */
export const partsMaterial = (side: THREE.Side = THREE.FrontSide): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.05, side });
