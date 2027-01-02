import * as THREE from 'three';
import type { GameSession } from '../gameplay/session';
import { ITEM, ITEMS } from '../story/items';
import { itemGeo, phoneGeo } from './itemkit';
import { partsMaterial } from './parts';
import { patch, type Shared } from './material';

/** Abgelegtes, Geworfenes und der Knall. Alle Netze teilen ein Material; was nicht gebraucht wird, ist unsichtbar statt neu. */
export class SackView {
  readonly root = new THREE.Group();
  readonly mat: THREE.MeshStandardMaterial;
  private pool: THREE.Mesh[] = [];
  private used = 0;
  private flash: THREE.Sprite;
  private spark: THREE.Sprite;
  private smoke: THREE.Sprite[] = [];
  private boom: { x: number; y: number; z: number; t: number } | null = null;
  private tex: THREE.Texture[] = [];
  private off: (() => void) | null = null;
  constructor(shared: Shared, room: { value: number }) {
    this.mat = partsMaterial(THREE.DoubleSide);
    patch(this.mat, shared, { snow: 0, room });
    const dot = (a: string, b: string): THREE.Texture => {
        const c = document.createElement('canvas');
        c.width = c.height = 32;
        const g = c.getContext('2d')!,
          r = g.createRadialGradient(16, 16, 1, 16, 16, 15.5);
        r.addColorStop(0, a);
        r.addColorStop(1, b);
        g.fillStyle = r;
        g.fillRect(0, 0, 32, 32);
        const t = new THREE.CanvasTexture(c);
        this.tex.push(t);
        return t;
      },
      sprite = (map: THREE.Texture, add: boolean): THREE.Sprite => {
        const s = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map,
            transparent: true,
            depthWrite: false,
            blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
          }),
        );
        s.visible = false;
        this.root.add(s);
        return s;
      },
      hot = dot('rgba(255,236,190,1)', 'rgba(255,120,30,0)'),
      grey = dot('rgba(150,150,150,.5)', 'rgba(120,120,120,0)');
    this.flash = sprite(hot, true);
    this.spark = sprite(hot, true);
    for (let i = 0; i < 6; i++) this.smoke.push(sprite(grey, false));
    // Schon hinter dem Ladebild anlegen: Sonst uebersetzt die Grafik beim ersten Telefon oder Gegenstand mitten im Lauf
    for (let i = 0; i < 4; i++) this.take().visible = false;
    for (const k of ['on', 'off', 'broken'] as const) for (const q of [true, false]) phoneGeo(k, q);
    for (const id of ITEMS) itemGeo(id);
  }
  attach(s: GameSession): void {
    this.off?.();
    this.boom = null;
    this.off = s.bus.on('sack', (e) => {
      if (e.k === 'bang') this.boom = { x: e.x, y: e.y, z: e.z, t: 0 };
    });
  }
  private take(): THREE.Mesh {
    let m = this.pool[this.used++];
    if (!m) {
      m = new THREE.Mesh(itemGeo('battery'), this.mat);
      m.castShadow = false;
      this.pool.push(m);
      this.root.add(m);
    }
    m.visible = true;
    return m;
  }
  update(dt: number, t: number, s: GameSession, cam: THREE.Vector3): void {
    this.used = 0;
    const far = (x: number, z: number): boolean => Math.hypot(x - cam.x, z - cam.z) > 34;
    for (const q of s.sack.ground) {
      if (far(q.x, q.z)) continue;
      const m = this.take();
      m.geometry = itemGeo(q.id);
      // Flaschen und Dosen stehen, alles andere liegt
      const up = q.id === 'tonic' || q.id === 'thermos' || q.id === 'protein';
      m.position.set(q.x, q.y + (up ? 0.085 : 0.035), q.z);
      m.rotation.set(up ? 0 : q.id === 'felt' ? 0 : -Math.PI / 2, q.x * 7.3 + q.z * 3.1, 0);
      m.scale.setScalar(ITEM[q.id].rarity === 'common' ? 1.35 : 1.25);
    }
    let lit: { x: number; y: number; z: number } | null = null;
    for (const q of s.sack.live) {
      if (far(q.x, q.z)) continue;
      const m = this.take();
      m.geometry = itemGeo(q.k);
      m.scale.setScalar(1.25);
      m.position.set(q.x, q.y + (q.k === 'pradio' ? 0.045 : 0.01), q.z);
      if (q.k === 'cracker') {
        m.rotation.set(q.down ? Math.PI / 2 : q.t * 13, q.t * 4, 0);
        lit = { x: q.x, y: q.y + 0.04, z: q.z };
      } else m.rotation.set(0, q.x * 3 + Math.sin(t * 38) * 0.02, 0);
    }
    // Wohnungstelefone: nur die in der Naehe, im selben Stockwerk
    const K = s.homes.calls;
    for (const q of K.phones) {
      if (Math.abs(q.x - cam.x) > 15 || Math.abs(q.z - cam.z) > 15 || Math.abs(q.y + 0.6 - cam.y) > 2.2) continue;
      const m = this.take();
      m.geometry = phoneGeo(K.broken.has(q.id) ? 'broken' : K.lifted(q.id) ? 'off' : 'on', q.id % 2 === 1);
      // Der Ankerpunkt liegt 24 cm vor der Wand
      m.position.set(q.x - Math.sin(q.yaw) * 0.24, q.y, q.z - Math.cos(q.yaw) * 0.24);
      const J = s.homes.job;
      const shake = J?.kind === 'phone' && J.id === q.id ? Math.sin(t * 47) * 0.05 * Math.min(1, J.t * 2) : 0;
      m.rotation.set(0, q.yaw + shake, shake * 0.6);
      m.scale.setScalar(1);
    }
    for (let i = this.used; i < this.pool.length; i++) this.pool[i].visible = false;
    this.spark.visible = !!lit;
    if (lit) {
      this.spark.position.set(lit.x, lit.y, lit.z);
      this.spark.scale.setScalar(0.07 + Math.random() * 0.08);
    }
    const B = this.boom;
    if (B) {
      B.t += dt;
      const f = 1 - B.t / 0.16;
      this.flash.visible = f > 0;
      this.flash.position.set(B.x, B.y + 0.25, B.z);
      this.flash.scale.setScalar(1.2 + (1 - Math.max(0, f)) * 4.5);
      this.flash.material.opacity = Math.max(0, f);
      const k = B.t / 2.6;
      this.smoke.forEach((q, i) => {
        q.visible = k < 1;
        const a = i * 1.05;
        q.position.set(
          B.x + Math.sin(a) * (0.15 + k * 0.75),
          B.y + 0.2 + k * (0.7 + (i % 3) * 0.28),
          B.z + Math.cos(a) * (0.15 + k * 0.75),
        );
        q.scale.setScalar(0.45 + k * 1.5);
        q.material.opacity = (1 - k) * 0.75;
      });
      if (k >= 1) this.boom = null;
    }
  }
  dispose(): void {
    this.off?.();
    this.mat.dispose();
    for (const q of [this.flash, this.spark, ...this.smoke]) q.material.dispose();
    this.tex.forEach((q) => q.dispose());
  }
}
