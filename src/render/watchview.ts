import * as THREE from 'three';
import type { BuiltLevel } from '../levels/types';
import type { GameSession } from '../gameplay/session';
import type { PaperId } from '../story/ask';
import { smooth } from '../engine/math';
import { Gaz24 } from './gaz24';
import { canvas } from './haunt';
import type { LevelView } from './levelview';
import { patch } from './material';

type Puff = (x: number, y: number, z: number, vx: number, vz: number, size: number) => void;
/** Sichtbare Seite der Ueberwachung: Dienstwagen, Gardinen, Papiere und die aufgeschlagene Zeitung vor dem Spieler. */
export class WatchView {
  readonly root = new THREE.Group();
  readonly car: Gaz24;
  private res: { dispose(): void }[] = [];
  private cur: { w: number; l: THREE.Mesh; r: THREE.Mesh }[] = [];
  private items: THREE.Object3D[] = [];
  private made: GameSession | null = null;
  private news: THREE.Group;
  private newsK = 0;
  private mats: Record<'paper' | 'red' | 'card' | 'coat' | 'cloth', THREE.MeshStandardMaterial>;
  private geo: Record<PaperId, THREE.BufferGeometry[]>;
  constructor(
    private L: BuiltLevel,
    lv: LevelView,
  ) {
    const own = <T extends { dispose(): void }>(o: T): T => {
        this.res.push(o);
        return o;
      },
      S = lv.shared,
      mat = (c: number, r = 0.9): THREE.MeshStandardMaterial => {
        const m = own(new THREE.MeshStandardMaterial({ color: c, roughness: r, side: THREE.DoubleSide }));
        patch(m, S, { snow: 0 });
        return m;
      };
    this.car = new Gaz24(S);
    this.root.add(this.car.root);
    this.mats = { paper: mat(0xcfc7ad), red: mat(0x7a1a16, 0.6), card: mat(0x9db3a3), coat: mat(0x3a3f4a), cloth: mat(0x8f8674) };
    this.mats.cloth.emissive.setHex(0x3a2a14);
    // Gardinen: zwei Bahnen je Fenster, die zur Mitte gezogen werden
    const pl = own(new THREE.PlaneGeometry(1, 1, 7, 1));
    {
      const p = pl.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) + 0.5) * 22) * 0.012);
      pl.computeVertexNormals();
    }
    for (let i = 0; i < 4; i++) {
      const mk = (): THREE.Mesh => {
        const o = new THREE.Mesh(pl, this.mats.cloth);
        o.visible = false;
        this.root.add(o);
        return o;
      };
      this.cur.push({ w: -1, l: mk(), r: mk() });
    }
    const bx = (w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0): THREE.BufferGeometry =>
      own(new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y + h / 2, z));
    this.geo = {
      pass: [bx(0.105, 0.012, 0.15), bx(0.05, 0.002, 0.05, 0, 0.012, 0.02)],
      ticket: [bx(0.06, 0.004, 0.13), bx(0.052, 0.002, 0.02, 0, 0.004, -0.04)],
      news: [bx(0.3, 0.026, 0.21), bx(0.29, 0.004, 0.05, 0, 0.026, -0.06)],
      forged: [bx(0.105, 0.012, 0.15), bx(0.05, 0.002, 0.05, 0, 0.012, 0.02)],
      coat: [bx(0.42, 0.1, 0.3), bx(0.38, 0.05, 0.14, 0.01, 0.1, -0.05, 0.1)],
      letter: [bx(0.22, 0.006, 0.13), bx(0.026, 0.008, 0.026, 0, 0.006, 0)],
    };
    // Aufgeschlagene Zeitung im Blickfeld
    const cv = canvas(512, 352),
      g = cv.getContext('2d')!;
    g.fillStyle = '#a8a18c';
    g.fillRect(0, 0, 512, 352);
    g.fillStyle = '#211f1b';
    g.font = '700 46px serif';
    g.fillText('ВЕЧЕРНИЕ ИЗВЕСТИЯ', 14, 46, 484);
    for (let c = 0; c < 6; c++)
      for (let l = 0; l < 44; l++) g.fillRect(12 + c * 83 + (c > 2 ? 4 : 0), 68 + l * 6.3, 70 * (l % 9 === 8 ? 0.5 : 1), 2.4);
    g.fillStyle = '#5f5b50';
    g.fillRect(98, 100, 150, 104);
    const tx = own(new THREE.CanvasTexture(cv));
    tx.colorSpace = THREE.SRGBColorSpace;
    const nm = own(new THREE.MeshStandardMaterial({ map: tx, roughness: 0.95, side: THREE.DoubleSide, color: 0xb0a998 }));
    this.news = new THREE.Group();
    for (const s of [-1, 1]) {
      const q = own(new THREE.PlaneGeometry(0.33, 0.44).translate(s * 0.165, 0, 0)),
        uv = q.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < 4; i++) uv.setX(i, uv.getX(i) * 0.5 + (s > 0 ? 0.5 : 0));
      const o = new THREE.Mesh(q, nm);
      o.rotation.y = -s * 0.32;
      this.news.add(o);
    }
    this.news.visible = false;
    this.root.add(this.news);
  }
  private build(s: GameSession): void {
    this.made = s;
    for (const o of this.items) o.removeFromParent();
    const M = this.mats,
      A: Record<PaperId, THREE.Material[]> = {
        pass: [M.red, M.paper],
        ticket: [M.card, M.red],
        news: [M.paper, M.card],
        coat: [M.coat, M.coat],
        letter: [M.paper, M.red],
        forged: [M.red, M.paper],
      };
    this.items = s.surveil.finds.map((f) => {
      const o = new THREE.Group();
      this.geo[f.id].forEach((g, i) => {
        const m = new THREE.Mesh(g, A[f.id][i]);
        m.receiveShadow = true;
        o.add(m);
      });
      o.position.set(f.x, f.y + 0.006, f.z);
      o.rotation.y = f.yaw;
      this.root.add(o);
      return o;
    });
  }
  update(dt: number, t: number, s: GameSession, cam: THREE.PerspectiveCamera, puff: Puff): void {
    if (this.made !== s) this.build(s);
    const b = this.L.b;
    this.car.update(
      dt,
      t,
      s.surveil.car,
      (x, z) => b.baseH(x, z),
      (x, y, z, vx, vz) => puff(x, y, z, vx, vz, -0.5),
    );
    this.items.forEach((o, i) => (o.visible = !s.surveil.finds[i].taken));
    // Zugezogene Gardinen: die letzten vier Fenster behalten sie
    const C = [...s.surveil.curtains].slice(-4);
    this.cur.forEach((q, i) => {
      const e = C[i];
      q.l.visible = q.r.visible = !!e;
      if (!e) return;
      const w = b.windows[e[0]],
        k = smooth(0, 0.55, s.time - e[1]) * 0.5 * w.w,
        a = Math.atan2(w.nx, w.nz),
        rx = Math.cos(a),
        rz = -Math.sin(a);
      for (const [o, sg] of [
        [q.l, -1],
        [q.r, 1],
      ] as const) {
        const off = sg * (w.w / 2 - k / 2);
        o.scale.set(Math.max(0.02, k), w.h * 0.97, 1);
        o.position.set(w.x + w.nx * 0.035 + rx * off, w.y, w.z + w.nz * 0.035 + rz * off);
        o.rotation.y = a;
      }
    });
    this.newsK += ((s.bureau.reading > 0 ? 1 : 0) - this.newsK) * (1 - Math.exp(-7 * dt));
    this.news.visible = this.newsK > 0.02 && s.state === 'playing';
    if (this.news.visible) {
      this.news.position
        .set(0, -0.62 + this.newsK * 0.38, -0.46)
        .applyQuaternion(cam.quaternion)
        .add(cam.position);
      this.news.quaternion.copy(cam.quaternion);
      this.news.rotateX(-0.28 + Math.sin(t * 0.9) * 0.012);
    }
  }
  dispose(): void {
    this.car.dispose();
    this.res.forEach((r) => r.dispose());
    this.root.clear();
  }
}
