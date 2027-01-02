import * as THREE from 'three';
import type { BuiltLevel } from '../levels/types';
import type { Live, Thing } from '../gameplay/everyday';
import type { GameSession } from '../gameplay/session';
import { EVERYDAY, type ThingKind } from '../story/everyday';
import { clamp, damp } from '../engine/math';
import { Parts, partsMaterial } from './parts';
import type { Shared } from './material';
import { Vehicle } from './vehicle';

/** Dinge der Alltagsszenen, die mehr oder weniger werden: Kisten, Saecke, Waesche, Feuer, Dampf, Voegel; dazu das Fahrzeug der Stadt. */
const W = 0x6a4c2c,
  D = 0x3a2b1c,
  IRON = 0x35383a;
/** Einzelstuecke eines Stapels: Lage der Stuecke in Reihen */
const PILE: Partial<Record<ThingKind, { geo: (p: Parts) => Parts; at: (i: number) => [number, number, number, number] }>> = {
  crates: {
    geo: (p) => {
      for (const y of [0.07, 0.19, 0.31])
        for (const s of [-1, 1]) p.box(W, 0, y, s * 0.19, 0.56, 0.09, 0.02).box(W, s * 0.28, y, 0, 0.02, 0.09, 0.38);
      return p.box(D, 0, 0.33, 0, 0.52, 0.02, 0.36);
    },
    at: (i) => [(i % 3) * 0.62 - 0.62, Math.floor(i / 3) * 0.37, 0, ((i * 37) % 11) * 0.02 - 0.1],
  },
  sacks: {
    geo: (p) =>
      p
        .ball(0x8a7450, 0, 0.17, 0, 0.3, 0.56)
        .ball(0x7c6846, 0.12, 0.15, 0.04, 0.26, 0.55)
        .rod(D, -0.27, 0.2, 0, 0.05, 0.03, 0.1, 0, 0, 1.4),
    at: (i) => [(i % 3) * 0.56 - 0.5 + (i > 2 ? 0.26 : 0), Math.floor(i / 3) * 0.27, (i % 2) * 0.12, i * 1.3],
  },
  pots: {
    geo: (p) => p.ball(0x9a5c38, 0, 0.2, 0, 0.19, 1.05).rod(0x9a5c38, 0, 0.43, 0, 0.1, 0.08, 0.12, 0, 0, 0, 10),
    at: (i) => [(i % 4) * 0.44 - 0.6, 0, Math.floor(i / 4) * 0.42, i],
  },
  loaves: {
    geo: (p) =>
      p.ball(0x7d5c38, 0, 0.05, 0, 0.13, 0.36).ball(0x7d5c38, 0.12, 0.045, 0, 0.1, 0.36).ball(0x7d5c38, -0.12, 0.045, 0, 0.1, 0.36),
    at: (i) => [(i % 3) * 0.3 - 0.3, 0.84 + Math.floor(i / 3) * 0.09, (i % 2) * 0.05, i],
  },
};
/** Feste Teile, die nur solange dastehen, wie die Szene laeuft */
const SOLID: Partial<Record<ThingKind, (p: Parts) => Parts>> = {
  line: (p) => {
    for (const s of [-1, 1]) p.rod(W, s * 1.7, 1, 0, 0.035, 0.045, 2, 0, 0, 0, 6);
    return p.rod(0xb8b0a0, 0, 1.93, 0, 0.006, 0.006, 3.4, 0, 0, Math.PI / 2, 4);
  },
  fire: (p) =>
    p
      .rod(IRON, 0, 0.42, 0, 0.29, 0.29, 0.84, 0, 0, 0, 12)
      .rod(0x54301c, 0, 0.6, 0, 0.3, 0.3, 0.05, 0, 0, 0, 12)
      .rod(0x120a06, 0, 0.845, 0, 0.26, 0.26, 0.01, 0, 0, 0, 12),
  carpet: (p) => {
    for (const s of [-1, 1]) p.rod(IRON, s * 1.05, 0.8, 0, 0.03, 0.035, 1.6, 0, 0, 0, 6);
    p.rod(IRON, 0, 1.58, 0, 0.026, 0.026, 2.1, 0, 0, Math.PI / 2, 6);
    for (const s of [-1, 1]) {
      p.box(0x5a1a16, 0, 1.0, s * 0.05, 1.5, 1.18, 0.02)
        .box(0xa8843c, 0, 1.0, s * 0.063, 1.2, 0.9, 0.004)
        .box(0x2a2c4a, 0, 1.0, s * 0.067, 0.9, 0.62, 0.004);
      for (const k of [-0.3, 0, 0.3]) p.box(0xb8a06a, k, 1.0, s * 0.071, 0.16, 0.2, 0.004, 0, 0, Math.PI / 4);
    }
    return p.box(0x5a1a16, 0, 1.6, 0, 1.5, 0.02, 0.12);
  },
  log: (p) => {
    for (const s of [-1, 1]) for (const q of [-1, 1]) p.box(W, s * 0.5, 0.36, 0, 0.06, 0.9, 0.06, q * 0.5);
    return p.rod(0x7a5a38, 0, 0.66, 0, 0.09, 0.09, 1.5, 0, 0, Math.PI / 2, 9).box(0xc8a878, 0.76, 0.66, 0, 0.01, 0.13, 0.13);
  },
  antenna: (p) => {
    p.rod(IRON, 0, 1.6, 0, 0.03, 0.045, 3.2, 0, 0, 0, 7);
    for (const y of [2.2, 2.6, 3.0]) p.rod(0x8d9294, 0, y, 0, 0.01, 0.01, 1.3 - (y - 2.2) * 0.6, 0, 0, Math.PI / 2, 4);
    for (let i = 0; i < 3; i++)
      p.rod(
        0x2a2a2a,
        Math.sin(i * 2.1) * 0.6,
        0.98,
        Math.cos(i * 2.1) * 0.6,
        0.004,
        0.004,
        2.3,
        Math.cos(i * 2.1) * -0.54,
        0,
        Math.sin(i * 2.1) * 0.54,
        4,
      );
    return p;
  },
  hood: (p) => p.box(0x55584a, 0, 1.22, -0.28, 1.4, 0.03, 0.78, -0.95).rod(IRON, 0.5, 1.05, 0, 0.008, 0.008, 0.5, 0.2, 0, 0, 4),
  loaves: (p) => {
    for (const s of [-1, 1]) p.box(W, s * 0.5, 0.4, 0, 0.05, 0.8, 0.4);
    return p.box(W, 0, 0.81, 0, 1.15, 0.05, 0.5);
  },
};
interface Node {
  t: Thing;
  g: THREE.Group;
  bits: THREE.Object3D[];
  v: number;
}
const M4 = new THREE.Matrix4(),
  V = new THREE.Vector3(),
  Q = new THREE.Quaternion(),
  S1 = new THREE.Vector3(1, 1, 1),
  E1 = new THREE.Euler();
export class EverydayView {
  readonly root = new THREE.Group();
  private geo = new Map<string, THREE.BufferGeometry>();
  private mat = partsMaterial();
  private cloth: THREE.MeshStandardMaterial;
  private glow: THREE.SpriteMaterial;
  private puff: THREE.SpriteMaterial;
  private nodes: Node[] = [];
  private bird: THREE.InstancedMesh | null = null;
  private flock: { x: number; y: number; z: number; a: number; s: number; up: number }[] = [];
  private car: Vehicle | null = null;
  private carT = 0;
  private flash = 0;
  private bulb: THREE.Sprite;
  private off: (() => void) | null = null;
  constructor(
    private L: BuiltLevel,
    shared: Shared,
  ) {
    this.cloth = new THREE.MeshStandardMaterial({ color: 0x8f8b80, roughness: 0.95, side: THREE.DoubleSide });
    const dot = (inner: string, outer: string): THREE.CanvasTexture => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d')!,
        r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
      r.addColorStop(0, inner);
      r.addColorStop(1, outer);
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    };
    this.glow = new THREE.SpriteMaterial({
      map: dot('rgba(255,170,80,.95)', 'rgba(255,90,20,0)'),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    });
    this.puff = new THREE.SpriteMaterial({
      map: dot('rgba(200,205,210,.32)', 'rgba(200,205,210,0)'),
      depthWrite: false,
      transparent: true,
    });
    this.bulb = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: dot('rgba(255,255,255,1)', 'rgba(220,235,255,0)'),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    );
    this.bulb.visible = false;
    this.root.add(this.bulb);
    // Das Fahrzeug der Stadt entsteht beim Laden, nicht erst, wenn es kommt
    const R = EVERYDAY.find((q) => q.city === L.def.num && q.ride)?.ride;
    if (R && !L.def.bare) {
      this.car = new Vehicle(R.kind, R.tint, R.plate, 1, shared);
      this.car.root.visible = false;
      this.root.add(this.car.root);
    }
  }
  attach(s: GameSession): void {
    this.off?.();
    this.reset();
    this.off = s.bus.on('life', (e) => {
      if (e.k !== 'sound') return;
      if (e.id === 'camera') {
        this.flash = 0.16;
        this.bulb.position.set(e.x, e.y + 0.65, e.z);
      }
    });
  }
  reset(): void {
    for (const n of this.nodes) n.g.removeFromParent();
    this.nodes = [];
    this.flock = [];
    if (this.bird) this.bird.visible = false;
    if (this.car) this.car.root.visible = false;
  }
  private shape(k: string, make: (p: Parts) => Parts): THREE.BufferGeometry {
    let g = this.geo.get(k);
    if (!g) this.geo.set(k, (g = make(new Parts()).done()));
    return g;
  }
  private build(t: Thing): Node {
    const g = new THREE.Group(),
      n: Node = { t, g, bits: [], v: 0 };
    g.position.set(t.x, t.y, t.z);
    g.rotation.y = t.yaw;
    const F = SOLID[t.k],
      P = PILE[t.k];
    if (F) g.add(new THREE.Mesh(this.shape('fest:' + t.k, F), this.mat));
    if (P)
      for (let i = 0; i < 9; i++) {
        const m = new THREE.Mesh(this.shape(t.k, P.geo), this.mat),
          [x, y, z, a] = P.at(i);
        m.position.set(x, y, z);
        m.rotation.y = a;
        g.add(m);
        n.bits.push(m);
      }
    if (t.k === 'line')
      for (let i = 0; i < 3; i++) {
        const q = new THREE.PlaneGeometry(0.86, 1.15, 3, 4).translate(0, -0.575, 0);
        this.geo.set('tuch' + i, q);
        const m = new THREE.Mesh(q, this.cloth);
        m.position.set(-1.05 + i * 1.05, 1.93, 0);
        g.add(m);
        n.bits.push(m);
      }
    if (t.k === 'fire' || t.k === 'steam')
      for (let i = 0; i < (t.k === 'fire' ? 3 : 4); i++) {
        const m = new THREE.Sprite(t.k === 'fire' ? this.glow : this.puff);
        g.add(m);
        n.bits.push(m);
      }
    this.root.add(g);
    return n;
  }
  private birds(t: Thing, dt: number, time: number): void {
    if (!this.bird) {
      const v = new Float32Array([0, 0, 0.1, 0, 0, -0.12, 0.26, 0.02, -0.03, 0, 0, -0.12, 0, 0, 0.1, -0.26, 0.02, -0.03]),
        g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(v, 3));
      g.computeVertexNormals();
      this.geo.set('vogel', g);
      this.bird = new THREE.InstancedMesh(g, this.cloth, 12);
      this.bird.frustumCulled = false;
      this.root.add(this.bird);
    }
    if (!this.flock.length)
      for (let i = 0; i < 12; i++)
        this.flock.push({
          x: Math.sin(i * 2.4) * (0.5 + (i % 4) * 0.34),
          y: 0,
          z: Math.cos(i * 2.4) * (0.5 + (i % 3) * 0.4),
          a: i * 1.9,
          s: 0.7 + (i % 5) * 0.12,
          up: 0,
        });
    this.bird.visible = true;
    const away = t.n <= 0;
    this.flock.forEach((b, i) => {
      b.up = away ? Math.min(b.up + dt, 9) : Math.max(0, b.up - dt * 1.6);
      const u = Math.max(0, b.up - i * 0.06),
        r = u * 3.4,
        x = t.x + b.x + Math.sin(b.a + u * 0.5) * r,
        z = t.z + b.z + Math.cos(b.a + u * 0.5) * r,
        y = t.y + 0.1 + u * 2.1 + (u ? 0 : Math.abs(Math.sin(time * 1.3 + i * 2)) * 0.03),
        flap = u ? Math.sin(time * 26 + i) * 0.7 : 0.05;
      E1.set(u ? -0.3 : 0.1 + Math.max(0, Math.sin(time * 1.1 + i * 3)) * 0.5, b.a + u * 0.5, flap * 0.3);
      M4.compose(V.set(x, y, z), Q.setFromEuler(E1), S1.set(b.s, b.s * (1 + flap), b.s));
      this.bird!.setMatrixAt(i, M4);
    });
    this.bird.instanceMatrix.needsUpdate = true;
  }
  update(dt: number, t: number, s: GameSession, p: THREE.Vector3): void {
    const live: Live[] = s.everyday.live,
      want = live.flatMap((L) => L.things);
    for (const n of this.nodes) if (!want.includes(n.t)) n.g.removeFromParent();
    this.nodes = this.nodes.filter((n) => want.includes(n.t));
    let birds = false;
    for (const q of want) {
      if (q.k === 'birds') {
        birds = true;
        this.birds(q, dt, t);
        continue;
      }
      let n = this.nodes.find((v) => v.t === q);
      if (!n) this.nodes.push((n = this.build(q)));
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      n.g.visible = d < 60;
      if (!n.g.visible) continue;
      n.v = damp(n.v, q.n, 6, dt);
      if (PILE[q.k]) n.bits.forEach((b, i) => (b.visible = i < q.n));
      else if (q.k === 'line')
        n.bits.forEach((b, i) => {
          b.visible = i < q.n;
          b.rotation.x = Math.sin(t * 1.4 + i) * 0.1;
        });
      else if (q.k === 'fire')
        n.bits.forEach((b, i) => {
          const f = 0.8 + Math.sin(t * 13 + i * 2.1) * 0.12 + Math.sin(t * 7.3 + i) * 0.1;
          b.position.set(Math.sin(t * 5 + i * 2) * 0.05, 0.92 + i * 0.17 * f, Math.cos(t * 4 + i) * 0.04);
          b.scale.setScalar((i ? 0.42 - i * 0.08 : 1.5) * f);
        });
      else if (q.k === 'steam')
        n.bits.forEach((b, i) => {
          const u = (t * 0.32 + i / 4) % 1;
          b.position.set(Math.sin(u * 4 + i) * 0.12, 0.95 + u * 1.3, Math.cos(u * 3 + i) * 0.08);
          b.scale.setScalar((0.25 + u * 0.8) * Math.sin(Math.PI * clamp(u * 1.02, 0, 1)));
        });
    }
    if (this.bird && !birds) {
      this.bird.visible = false;
      this.flock = [];
    }
    this.flash = Math.max(0, this.flash - dt);
    this.bulb.visible = this.flash > 0;
    if (this.bulb.visible) this.bulb.scale.setScalar(5 * (this.flash / 0.16));
    const R = s.everyday.ride;
    if (this.car) {
      this.car.root.visible = !!R?.active;
      if (R?.active) {
        this.carT += dt;
        this.car.update(dt, this.carT, R.pose(), (x, z) => this.L.b.baseH(x, z));
      }
    }
  }
  dispose(): void {
    this.off?.();
    this.car?.dispose();
    this.bird?.dispose();
    this.geo.forEach((g) => g.dispose());
    for (const m of [this.mat, this.cloth]) m.dispose();
    for (const m of [this.glow, this.puff, this.bulb.material]) {
      m.map?.dispose();
      m.dispose();
    }
  }
}
