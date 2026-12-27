import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

interface Bin {
  parent: THREE.Object3D;
  mat: THREE.Material;
  mask: number;
  parts: { id: number; g: THREE.BufferGeometry }[];
}
/**
 * Bewegliches in Ruhe (0.16): Geschlossene Tueren, Schraenke und Schubladen stecken je Stoff und Gegend in einem gemeinsamen Netz.
 * Bewegt sich eines davon, verschwinden seine Dreiecke dort, und das eigene bewegliche Modell uebernimmt. So kosten hundert
 * geschlossene Schubladen so viel wie eine einzige.
 */
export class Rest {
  private readonly bins = new Map<string, Bin>();
  private readonly items: {
    o: THREE.Object3D | null;
    awake: boolean;
    cut: { b: THREE.BufferAttribute; from: number; idx: Uint32Array }[];
  }[] = [];
  /** Nur fuer die Tiefe; entsteht beim ersten Gebrauch */ private flat: THREE.Material | null = null;
  private get dark(): THREE.Material {
    return (this.flat ??= this.own(new THREE.MeshBasicMaterial()));
  }
  constructor(private readonly own: <T extends { dispose(): void }>(o: T) => T) {}
  /** `o` steht in Ruhestellung. `area` trennt Raeume und Gegenden, `fixed`: es bewegt sich nie. Liefert die Kennung fuer wake(). */
  add(o: THREE.Object3D, parent: THREE.Object3D, area: string, mask: number, skip?: THREE.Object3D, fixed = false): number {
    const id = this.items.length,
      gone: THREE.Object3D[] = [];
    this.items.push({ o: fixed ? null : o, awake: false, cut: [] });
    o.updateMatrixWorld(true);
    parent.updateMatrixWorld(true);
    const inv = parent.matrixWorld.clone().invert(),
      walk = (q: THREE.Object3D): void => {
        if (q === skip) return;
        const m = q as THREE.Mesh;
        if (m.isMesh) {
          const mat = m.material as THREE.Material,
            key = area + '|' + mat.uuid;
          let b = this.bins.get(key);
          if (!b) this.bins.set(key, (b = { parent, mat, mask: 1, parts: [] }));
          const g = m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
          b.parts.push({ id, g });
          // Schatten brauchen weder Farbe noch Stoff: je Gegend genau ein Koerper
          let c = this.bins.get(area);
          if (!c) this.bins.set(area, (c = { parent, mat: this.dark, mask: mask & ~1, parts: [] }));
          const q = new THREE.BufferGeometry();
          q.setAttribute('position', g.attributes.position.clone());
          q.setIndex(g.index!.clone());
          c.parts.push({ id, g: q });
          gone.push(m);
        }
        q.children.forEach(walk);
      };
    walk(o);
    if (fixed) gone.forEach((m) => m.removeFromParent());
    else o.visible = false;
    return id;
  }
  /** Netze bauen; danach kommt nichts mehr hinzu. */
  seal(): THREE.Mesh[] {
    const out: THREE.Mesh[] = [];
    for (const b of this.bins.values()) {
      const g = this.own(mergeGeometries(b.parts.map((q) => q.g))),
        index = g.index!,
        m = new THREE.Mesh(g, b.mat);
      let at = 0;
      for (const q of b.parts) {
        const n = q.g.index!.count;
        this.items[q.id].cut.push({ b: index, from: at, idx: new Uint32Array(index.array.slice(at, at + n)) });
        at += n;
        q.g.dispose();
      }
      g.computeBoundingSphere();
      m.castShadow = b.mat === this.dark;
      m.receiveShadow = !m.castShadow;
      m.matrixAutoUpdate = false;
      m.layers.mask = b.mask;
      b.parent.add(m);
      b.parts = [];
      out.push(m);
    }
    this.bins.clear();
    return out;
  }
  awake(id: number): boolean {
    return this.items[id].awake;
  }
  /** Wechselt zwischen gemeinsamem Netz und eigenem Modell. */
  wake(id: number, on: boolean): void {
    const q = this.items[id];
    if (!q.o || q.awake === on) return;
    q.awake = on;
    q.o.visible = on;
    for (const c of q.cut) {
      const a = c.b.array as Uint16Array | Uint32Array;
      if (on) a.fill(0, c.from, c.from + c.idx.length);
      else a.set(c.idx, c.from);
      c.b.addUpdateRange(c.from, c.idx.length);
      c.b.needsUpdate = true;
    }
  }
}
