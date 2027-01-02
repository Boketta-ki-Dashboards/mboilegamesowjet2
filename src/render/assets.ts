import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export const BASE = import.meta.env.BASE_URL + __ASSET_DIR__;
/** Laedt und zaehlt Assets. Alles relativ zur eigenen Auslieferung, keine Fremdserver. */
export class Assets {
  private tex = new Map<string, Promise<THREE.Texture>>();
  private glb = new Map<string, Promise<THREE.Group>>();
  private loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private tl = new THREE.TextureLoader();
  total = 0;
  done = 0;
  failed: string[] = [];
  onProgress: (f: number) => void = () => {};
  aniso = 4;
  private track<T>(u: string, p: () => Promise<T>): Promise<T> {
    this.total++;
    const t = (n: number): Promise<T> =>
      p().catch((e) => {
        if (n > 0) return new Promise<T>((r, j) => setTimeout(() => t(n - 1).then(r, j), 400));
        this.failed.push(u);
        throw new Error(`Asset nicht ladbar: ${u} (${String(e)})`);
      });
    return t(2).then((r) => {
      this.done++;
      this.onProgress(this.done / Math.max(1, this.total));
      return r;
    });
  }
  texture(name: string, srgb: boolean): Promise<THREE.Texture> {
    const k = name + (srgb ? '|s' : '');
    let p = this.tex.get(k);
    if (!p) {
      const u = `${BASE}textures/${name}.webp`;
      p = this.track(u, () => this.tl.loadAsync(u)).then((t) => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        t.anisotropy = this.aniso;
        return t;
      });
      this.tex.set(k, p);
    }
    return p;
  }
  model(path: string): Promise<THREE.Group> {
    let p = this.glb.get(path);
    if (!p) {
      const u = `${BASE}${path}.glb`;
      p = this.track(u, () => this.loader.loadAsync(u)).then((g) => {
        if (path.includes('props/')) rigid(g.scene);
        // Modelle bleiben ueber Kapitelwechsel im Speicher; die Szenenfreigabe laesst sie unangetastet.
        g.scene.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh) return;
          m.geometry.userData.cached = true;
          for (const q of [m.material].flat()) q.userData.cached = true;
        });
        return g.scene as THREE.Group;
      });
      this.glb.set(path, p);
    }
    return p;
  }
  reset(): void {
    this.total = this.done = 0;
    this.failed = [];
  }
  /** Freigabe beim Levelwechsel. `keep` haelt Texturen, die das naechste Level sofort wieder braucht. */
  release(keep: (k: string) => boolean = () => false): void {
    for (const [k, p] of this.tex)
      if (!keep(k)) {
        void p.then(
          (t) => t.dispose(),
          () => {},
        );
        this.tex.delete(k);
      }
  }
}
/**
 * Requisiten werden als starre Kopien gezeichnet. Hat ein Modell Gelenke (Schraubstock), stehen seine Punkte ohne sie in einem
 * verpackten Zahlenraum und ergeben einen Klumpen; deshalb die Ruhepose einmal fest einrechnen.
 */
function rigid(root: THREE.Object3D): void {
  const L: THREE.SkinnedMesh[] = [];
  root.updateMatrixWorld(true);
  root.traverse((o) => void ((o as THREE.SkinnedMesh).isSkinnedMesh && L.push(o as THREE.SkinnedMesh)));
  const v = new THREE.Vector3();
  for (const m of L) {
    m.skeleton.update();
    const g = m.geometry.clone(),
      n = g.getAttribute('position').count,
      p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) m.getVertexPosition(i, v).toArray(p, i * 3);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.deleteAttribute('skinIndex');
    g.deleteAttribute('skinWeight');
    // Die gepackten Normalen (8 Bit) wuerden beim Neuberechnen zu null gerundet
    g.deleteAttribute('normal');
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const s = new THREE.Mesh(g, m.material);
    m.updateMatrixWorld();
    s.matrixAutoUpdate = false;
    s.matrix.copy(m.matrix);
    m.parent!.add(s);
    m.removeFromParent();
  }
  root.updateMatrixWorld(true);
}
