import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RIDE, type RideKind, type RidePose } from '../gameplay/film';
import { canvas } from './haunt';
import { patch, type Shared } from './material';

/**
 * Bewegliche Fahrzeuge fuer die Abfahrt: Karosserie mit wirklichen Fensteroeffnungen, Innenraum, Fahrer, Tueren, Raeder,
 * Federung und Leuchten. Laengsachse ist +x, rechts ist +z. Jedes Material ergibt genau ein Netz.
 */
type Mat = 'paint' | 'cream' | 'metal' | 'dark' | 'seat' | 'floor' | 'inner' | 'wood';
type Bag = Partial<Record<Mat, THREE.BufferGeometry[]>>;
const COL: Record<Exclude<Mat, 'paint'>, [number, number, number]> = {
  cream: [0xcfc6a8, 0.45, 0.1],
  metal: [0x8c8f90, 0.4, 0.7],
  dark: [0x17181a, 0.85, 0.1],
  seat: [0x5a1c18, 0.7, 0],
  floor: [0x3b3a37, 0.9, 0],
  inner: [0xb5ac90, 0.75, 0],
  wood: [0x6b5236, 0.85, 0],
};
const box = (x: number, y: number, z: number, w: number, h: number, d: number, ry = 0, rz = 0): THREE.BufferGeometry => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  return g.translate(x, y, z);
};
const rod = (a: THREE.Vector3Tuple, b: THREE.Vector3Tuple, r: number): THREE.BufferGeometry => {
  const A = new THREE.Vector3(...a),
    B = new THREE.Vector3(...b),
    g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 7);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  return g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
};
/** Seitenprofil ueber die Breite gezogen, mit leicht gebrochenen Kanten. */
const profile = (P: [number, number][], w: number, bevel = 0.05): THREE.BufferGeometry => {
  const s = new THREE.Shape(P.map((q) => new THREE.Vector2(...q))),
    g = new THREE.ExtrudeGeometry(s, {
      depth: w - bevel * 2,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
      curveSegments: 4,
    });
  return g.translate(0, 0, -w / 2 + bevel);
};

export class Vehicle {
  readonly root = new THREE.Group();
  /** gefederter Aufbau */ private body = new THREE.Group();
  private leaves: { g: THREE.Object3D; dir: number }[] = [];
  private wheels: { spin: THREE.Object3D; steer: THREE.Object3D; front: boolean }[] = [];
  private res: { dispose(): void }[] = [];
  private glass: THREE.MeshStandardMaterial;
  private lamp: THREE.MeshBasicMaterial;
  private head: THREE.MeshBasicMaterial;
  private tail: THREE.MeshBasicMaterial;
  private board: THREE.MeshBasicMaterial;
  private inner!: THREE.MeshStandardMaterial;
  private seatM!: THREE.MeshStandardMaterial;
  private pools: { m: THREE.Mesh; mat: THREE.MeshBasicMaterial; k: number }[] = [];
  private bag: Bag = {};
  private glassG: THREE.BufferGeometry[] = [];
  private lampG: THREE.BufferGeometry[] = [];
  private headG: THREE.BufferGeometry[] = [];
  private tailG: THREE.BufferGeometry[] = [];
  private mats = new Map<Mat, THREE.MeshStandardMaterial>();
  private pitch = 0;
  private roll = 0;
  readonly seat: THREE.Vector3;
  /** Ziel auf der Tafel neu schreiben, wenn es erst aus dem Startwert folgt */ readonly relabel: (text: string) => void;
  constructor(
    readonly kind: RideKind,
    tint: number,
    plate: string,
    readonly side: 1 | -1,
    S: Shared,
    private trailer = false,
    poles = false,
  ) {
    const R = RIDE[kind],
      own = <T extends { dispose(): void }>(o: T): T => {
        this.res.push(o);
        return o;
      };
    this.seat = new THREE.Vector3(R.seat[0], R.seat[1], R.seat[2] * -side);
    this.root.add(this.body);
    // Beschlagene Scheiben: am Rand dichter, mit gewischter Mitte
    const fog = canvas(128, 128),
      g = fog.getContext('2d')!,
      gr = g.createRadialGradient(64, 58, 12, 64, 64, 88);
    gr.addColorStop(0, '#3a3a3a');
    gr.addColorStop(0.55, '#777');
    gr.addColorStop(1, '#d8d8d8');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(30,30,30,.5)';
    for (let i = 0; i < 9; i++) {
      const x = 12 + i * 13;
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(x, 20 + ((i * 37) % 40));
      g.lineTo(x + 1, 70 + ((i * 53) % 56));
      g.stroke();
    }
    const fogT = own(new THREE.CanvasTexture(fog));
    this.glass = own(
      new THREE.MeshStandardMaterial({
        color: 0xaebcc0,
        roughness: 0.35,
        metalness: 0.1,
        transparent: true,
        opacity: 0.62,
        alphaMap: fogT,
        emissive: 0xffc98a,
        emissiveIntensity: 0.3,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    patch(this.glass, S, { snow: 0 });
    this.lamp = own(new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false }));
    this.head = own(new THREE.MeshBasicMaterial({ color: 0xffe6bc, toneMapped: false }));
    this.tail = own(new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false }));
    for (const k of ['paint', 'cream', 'metal', 'dark', 'seat', 'floor', 'inner', 'wood'] as const) {
      const [c, ro, me] = k === 'paint' ? [tint, 0.42, 0.15] : COL[k],
        m = own(new THREE.MeshStandardMaterial({ color: c, roughness: ro, metalness: me }));
      if (k === 'inner' || k === 'seat' || k === 'floor') {
        m.emissive.setHex(k === 'seat' ? 0x3a120d : 0x6a4c2c);
        m.emissiveIntensity = 0.5;
      }
      patch(m, S, { snow: k === 'paint' || k === 'cream' || k === 'wood' ? 0.85 : 0 });
      this.mats.set(k, m);
    }
    this.inner = this.mats.get('inner')!;
    this.seatM = this.mats.get('seat')!;
    // Zieltafel
    const pc = canvas(512, 96),
      p = pc.getContext('2d')!,
      pt = own(new THREE.CanvasTexture(pc));
    pt.colorSpace = THREE.SRGBColorSpace;
    this.relabel = (text) => {
      p.fillStyle = '#0c0d10';
      p.fillRect(0, 0, 512, 96);
      p.fillStyle = '#ffd98c';
      p.font = '600 64px Oswald, sans-serif';
      p.textAlign = 'center';
      p.textBaseline = 'middle';
      p.fillText(text, 256, 51, 480);
      pt.needsUpdate = true;
    };
    this.relabel(plate);
    this.board = own(new THREE.MeshBasicMaterial({ map: pt, toneMapped: false }));
    if (kind === 'bus' || kind === 'tram' || kind === 'train') this.coach(R.L, R.w, own);
    if (poles)
      // Zwei Stromabnehmer schraeg nach hinten zum Fahrdraht
      for (const s of [-1, 1]) this.put('metal', rod([-0.6, 3.15, s * 0.28], [-4.9, 5.35, s * 0.34], 0.03));
    else if (kind === 'truck') this.lorry(own);
    else if (kind === 'ferry') this.ferry(own);
    else if (kind === 'sled') this.sled(own);
    else this.sedan(own);
    for (const [k, l] of Object.entries(this.bag) as [Mat, THREE.BufferGeometry[]][]) this.mesh(l, this.mats.get(k)!, own, k !== 'inner');
    this.mesh(this.glassG, this.glass, own, false).renderOrder = 4;
    this.mesh(this.lampG, this.lamp, own, false);
    this.mesh(this.headG, this.head, own, false);
    this.mesh(this.tailG, this.tail, own, false);
    this.reflections(own);
  }
  private mesh(l: THREE.BufferGeometry[], m: THREE.Material, own: <T extends { dispose(): void }>(o: T) => T, cast: boolean): THREE.Mesh {
    const g = l.length ? own(mergeGeometries(l.map((q) => (q.index ? q.toNonIndexed() : q)).map(strip))) : own(new THREE.BufferGeometry()),
      o = new THREE.Mesh(g, m);
    l.forEach((q) => q.dispose());
    o.castShadow = cast;
    o.receiveShadow = true;
    o.visible = l.length > 0;
    this.body.add(o);
    return o;
  }
  private put(k: Mat, ...g: THREE.BufferGeometry[]): void {
    (this.bag[k] ??= []).push(...g);
  }
  private plate(own: <T extends { dispose(): void }>(o: T) => T, x: number, y: number, z: number, w: number, h: number, ry: number): void {
    const o = new THREE.Mesh(own(new THREE.PlaneGeometry(w, h)), this.board);
    o.position.set(x, y, z);
    o.rotation.y = ry;
    this.body.add(o);
  }
  /** Rad mit Felge; liefert die drehbare und die lenkbare Gruppe. */
  private wheel(x: number, z: number, r: number, t: number, front: boolean, own: <T extends { dispose(): void }>(o: T) => T): void {
    const spin = new THREE.Group(),
      steer = new THREE.Group(),
      rim = [new THREE.CylinderGeometry(r * 0.55, r * 0.55, t * 1.04, 12).rotateX(Math.PI / 2)];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 6.283;
      rim.push(
        new THREE.CylinderGeometry(0.028, 0.028, t * 1.12, 6)
          .rotateX(Math.PI / 2)
          .translate(Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36, 0),
      );
    }
    const tyre = own(new THREE.CylinderGeometry(r, r, t, 20).rotateX(Math.PI / 2)),
      rg = own(mergeGeometries(rim.map((q) => strip(q.toNonIndexed()))));
    spin.add(new THREE.Mesh(tyre, this.mats.get('dark')), new THREE.Mesh(rg, this.mats.get('metal')));
    spin.children.forEach((c) => (c.castShadow = true));
    steer.position.set(x, r, z);
    steer.add(spin);
    this.root.add(steer);
    this.wheels.push({ spin, steer, front });
  }
  /** Zwei schmale Tuerfluegel, die sich nach aussen falten. */
  private door(x: number, y0: number, y1: number, z: number, w: number, own: <T extends { dispose(): void }>(o: T) => T): void {
    const s = Math.sign(z);
    for (const e of [-1, 1]) {
      const hinge = new THREE.Group(),
        hw = w / 2;
      hinge.position.set(x + e * hw, 0, z);
      const frame = [
          box(-e * hw * 0.5, y0 + 0.16, 0, hw, 0.32, 0.05),
          box(-e * hw * 0.5, y1 - 0.06, 0, hw, 0.12, 0.05),
          box(-e * 0.04, (y0 + y1) / 2, 0, 0.08, y1 - y0, 0.05),
          box(-e * (hw - 0.04), (y0 + y1) / 2, 0, 0.08, y1 - y0, 0.05),
          rod([-e * (hw - 0.1), y0 + 0.7, -s * 0.07], [-e * (hw - 0.1), y0 + 1.5, -s * 0.07], 0.018),
        ],
        a = new THREE.Mesh(own(mergeGeometries(frame.map((q) => strip(q.toNonIndexed())))), this.mats.get('paint')),
        b = new THREE.Mesh(
          own(new THREE.PlaneGeometry(hw - 0.14, y1 - y0 - 0.44).translate(-e * hw * 0.5, (y0 + y1) / 2 + 0.1, 0)),
          this.glass,
        );
      a.castShadow = true;
      hinge.add(a, b);
      this.body.add(hinge);
      this.leaves.push({ g: hinge, dir: e * s });
    }
  }
  /** Sitzender Fahrer mit Schirmmuetze, Haende am Lenkrad. */
  private driver(x: number, y: number, z: number): void {
    this.put(
      'dark',
      new THREE.CapsuleGeometry(0.17, 0.34, 5, 12).scale(0.92, 1, 1.32).translate(x - 0.02, y + 0.34, z),
      new THREE.CylinderGeometry(0.13, 0.145, 0.08, 14).translate(x, y + 0.92, z),
      new THREE.CylinderGeometry(0.1, 0.1, 0.016, 12).scale(1.2, 1, 1).translate(x + 0.08, y + 0.885, z),
      new THREE.CylinderGeometry(0.06, 0.09, 0.14, 10).translate(x, y + 0.66, z),
    );
    this.put('inner', new THREE.SphereGeometry(0.115, 12, 10).translate(x + 0.01, y + 0.79, z));
    for (const s of [-1, 1]) this.put('dark', rod([x, y + 0.52, z + s * 0.23], [x + 0.36, y + 0.3, z + s * 0.17], 0.055));
    this.put(
      'metal',
      new THREE.TorusGeometry(0.2, 0.018, 6, 18)
        .rotateY(Math.PI / 2)
        .rotateZ(-0.6)
        .translate(x + 0.42, y + 0.28, z),
      rod([x + 0.42, y + 0.26, z], [x + 0.62, y - 0.2, z], 0.02),
    );
  }
  /** Bus, Tram und Waggon: Kasten mit Fensterband, Sitzreihen, Haltestangen und Deckenleuchten. */
  private coach(L: number, w: number, own: <T extends { dispose(): void }>(o: T) => T): void {
    const k = this.kind,
      R = RIDE[k],
      y0 = k === 'train' ? 1.0 : 0.55,
      fl = R.step,
      wy0 = fl + 0.78,
      wy1 = wy0 + 0.88,
      y1 = wy1 + 0.42,
      hl = L / 2,
      T = 0.06,
      doors = k === 'train' ? [R.door, -R.door] : k === 'tram' ? [R.door, 0.2] : [R.door, -0.5],
      dw = k === 'train' ? 1.3 : 1.15,
      n = Math.round((L - 0.6) / (k === 'train' ? 1.5 : 1.25));
    for (const s of [-1, 1]) {
      // Seitenwand in Abschnitten zwischen den Tueren
      const cut = s === this.side && !this.trailer ? doors : [],
        seg: [number, number][] = [];
      let a = -hl;
      for (const d of [...cut].sort((p, q) => p - q)) {
        seg.push([a, d - dw / 2]);
        a = d + dw / 2;
      }
      seg.push([a, hl]);
      for (const [p, q] of seg) {
        if (q - p < 0.05) continue;
        this.put('paint', box((p + q) / 2, (y0 + wy0) / 2, s * (w - T / 2), q - p, wy0 - y0, T));
        this.put('inner', box((p + q) / 2, (fl + wy0) / 2, s * (w - T - 0.012), q - p, wy0 - fl, 0.02));
        const m = Math.max(1, Math.round(((q - p) / L) * n));
        for (let i = 0; i <= m; i++) this.put('cream', box(p + ((q - p) * i) / m, (wy0 + wy1) / 2, s * (w - T / 2), 0.1, wy1 - wy0, T));
        for (let i = 0; i < m; i++) {
          const c = (q - p) / m;
          this.glassG.push(new THREE.PlaneGeometry(c - 0.08, wy1 - wy0).translate(p + c * (i + 0.5), (wy0 + wy1) / 2, s * (w - T / 2)));
        }
      }
      this.put('cream', box(0, (wy1 + y1) / 2, s * (w - T / 2), L, y1 - wy1, T));
      this.put('metal', box(0, wy0 - 0.03, s * (w + 0.008), L, 0.03, 0.02), box(0, y0 + 0.14, s * (w + 0.008), L, 0.05, 0.02));
      for (const d of cut) this.door(d, fl - 0.18, wy1, s * (w - T / 2), dw, own);
      if (cut.length) for (const d of cut) this.put('metal', box(d, fl - 0.12, s * (w - 0.24), dw - 0.1, 0.05, 0.42));
    }
    for (const e of [-1, 1]) {
      this.put('paint', box(e * (hl - T / 2), (y0 + wy0) / 2, 0, T, wy0 - y0, w * 2 - 0.02));
      this.put('cream', box(e * (hl - T / 2), (wy1 + y1) / 2, 0, T, y1 - wy1, w * 2 - 0.02));
      for (const z of [-w + 0.07, 0, w - 0.07]) this.put('cream', box(e * (hl - T / 2), (wy0 + wy1) / 2, z, T, wy1 - wy0, z ? 0.12 : 0.05));
      for (const z of [-0.5, 0.5])
        this.glassG.push(
          new THREE.PlaneGeometry(w - 0.12, wy1 - wy0).rotateY(Math.PI / 2).translate(e * (hl - T / 2), (wy0 + wy1) / 2, z * w),
        );
      this.put('metal', box(e * (hl + 0.05), y0 + 0.08, 0, 0.12, 0.16, w * 1.9));
    }
    for (const s of [-1, 1]) {
      this.headG.push(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 16).rotateZ(Math.PI / 2).translate(hl + 0.02, y0 + 0.42, s * w * 0.68));
      this.tailG.push(box(-hl - 0.015, y0 + 0.46, s * w * 0.76, 0.03, 0.24, 0.12));
      this.put('metal', new THREE.TorusGeometry(0.15, 0.022, 6, 18).rotateY(Math.PI / 2).translate(hl + 0.02, y0 + 0.42, s * w * 0.68));
    }
    // Dach mit gerundeten Kanten
    this.put(
      'cream',
      profile(
        [
          [-w + 0.02, y1],
          [-w * 0.8, y1 + 0.13],
          [0, y1 + 0.18],
          [w * 0.8, y1 + 0.13],
          [w - 0.02, y1],
        ],
        L - 0.06,
        0.02,
      ).rotateY(Math.PI / 2),
    );
    this.put('inner', box(0, y1 - 0.02, 0, L - 0.2, 0.03, w * 2 - 0.2));
    this.put('floor', box(0, fl - 0.05, 0, L - 0.14, 0.1, w * 2 - 0.14));
    this.put('dark', box(0, y0 - 0.12, 0, L * 0.86, 0.3, w * 1.5));
    for (let i = 0; i < Math.round(L / 2.2); i++) this.lampG.push(box(-hl + 1.1 + i * 2.2, y1 - 0.06, 0, 0.5, 0.05, 0.16));
    // Sitze: zwei Reihen, quer zur Fahrt, die letzte als durchgehende Bank
    const seat = (x: number, z: number, ww: number): void => {
      this.put('seat', box(x, fl + 0.44, z, 0.44, 0.12, ww), box(x - 0.2, fl + 0.78, z, 0.09, 0.62, ww, 0, 0.12));
      this.put(
        'metal',
        rod([x - 0.24, fl + 1.08, z - ww / 2 + 0.05], [x - 0.24, fl + 1.08, z + ww / 2 - 0.05], 0.02),
        rod([x, fl, z], [x, fl + 0.4, z], 0.03),
      );
    };
    for (let x = -hl + 1.35; x < hl - 1.9; x += 0.84)
      for (const s of [-1, 1]) {
        // Neben den Tueren und vor der Rueckbank bleibt Platz zum Stehen
        if (s === this.side && (doors.some((d) => Math.abs(d - x) < dw * 0.8) || x < -hl + 2.6)) continue;
        seat(x, s * (w - 0.55), 0.86);
      }
    seat(-hl + 0.5, 0, w * 2 - 0.3);
    for (const s of [-1, 1]) {
      this.put('metal', rod([-hl + 0.6, y1 - 0.24, s * 0.42], [hl - 1.4, y1 - 0.24, s * 0.42], 0.018));
      for (let x = -hl + 1.8; x < hl - 1.2; x += 1.68) this.put('metal', rod([x, fl, s * 0.42], [x, y1, s * 0.42], 0.018));
    }
    if (!this.trailer) {
      this.driver(hl - 1.15, fl + 0.38, -this.side * 0.5);
      this.put('dark', box(hl - 0.42, fl + 0.55, 0, 0.5, 0.34, w * 1.7), box(hl - 1.2, fl + 0.3, -this.side * 0.5, 0.5, 0.6, 0.5));
      this.plate(own, hl + 0.012, (wy1 + y1) / 2, 0, 1.45, 0.3, Math.PI / 2);
      this.plate(own, 1.2, (wy1 + y1) / 2, this.side * (w + 0.012), 1.5, 0.27, this.side > 0 ? 0 : Math.PI);
    }
    if (k === 'bus')
      for (const [x, f] of [
        [-L * 0.29, false],
        [L * 0.2, true],
      ] as const)
        for (const s of [-1, 1]) this.wheel(x, s * (w - 0.16), R.r, 0.28, f, own);
    else {
      for (const x of [-L * 0.32, L * 0.32]) {
        this.put('dark', box(x, 0.42, 0, 2.3, 0.34, w * 1.25));
        for (const q of [-0.75, 0.75]) for (const s of [-1, 1]) this.wheel(x + q, s * 0.72, R.r, 0.14, false, own);
      }
      if (k === 'tram' || !this.trailer)
        this.put(
          'metal',
          rod([-1.1, y1 + 0.18, 0], [0.5, y1 + 1.0, 0], 0.03),
          rod([0.5, y1 + 1.0, 0], [-0.8, y1 + 1.8, 0], 0.03),
          rod([-0.8, y1 + 1.8, -0.7], [-0.8, y1 + 1.8, 0.7], 0.03),
        );
    }
  }
  /** Lastwagen: Rundhaube, Fahrerhaus mit Fahrer, Pritsche mit Plane, hinten offen. */
  private lorry(own: <T extends { dispose(): void }>(o: T) => T): void {
    const w = 1.12;
    this.put(
      'paint',
      profile(
        [
          [1.55, 0.85],
          [3.05, 0.8],
          [3.12, 1.28],
          [2.7, 1.62],
          [1.6, 1.72],
        ],
        1.3,
        0.12,
      ),
    );
    this.put(
      'paint',
      profile(
        [
          [0.3, 0.85],
          [1.62, 0.85],
          [1.62, 1.7],
          [1.42, 2.5],
          [0.42, 2.52],
          [0.3, 1.7],
        ],
        2.0,
        0.06,
      ),
    );
    for (const s of [-1, 1]) {
      this.put(
        'paint',
        profile(
          [
            [1.5, 0.92],
            [1.62, 1.2],
            [2.1, 1.36],
            [2.62, 1.2],
            [2.8, 0.86],
            [2.66, 0.86],
            [2.5, 1.1],
            [2.1, 1.22],
            [1.74, 1.1],
            [1.64, 0.92],
          ],
          0.42,
          0.02,
        ).translate(0, 0, s * 0.86),
      );
      this.glassG.push(new THREE.PlaneGeometry(0.82, 0.6).translate(0.92, 2.04, s * 1.012));
      this.headG.push(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 16).rotateZ(Math.PI / 2).translate(3.0, 1.2, s * 0.78));
      this.put('metal', new THREE.TorusGeometry(0.145, 0.024, 6, 16).rotateY(Math.PI / 2).translate(3.02, 1.2, s * 0.78));
      this.tailG.push(box(-3.86, 0.86, s * 0.9, 0.04, 0.12, 0.16));
      this.put('wood', box(-1.72, 1.5, s * w, 4.1, 0.6, 0.05));
      this.put('metal', rod([0.5, 1.15, s * 1.1], [0.5, 2.3, s * 1.18], 0.014));
    }
    this.glassG.push(
      new THREE.PlaneGeometry(1.7, 0.62)
        .rotateY(Math.PI / 2)
        .rotateZ(0.24)
        .translate(1.55, 2.08, 0),
    );
    for (let i = 0; i < 6; i++) this.put('dark', box(3.13, 1.05, -0.4 + i * 0.16, 0.03, 0.42, 0.05));
    this.put('metal', box(3.22, 0.7, 0, 0.12, 0.2, 2.1));
    this.put('wood', box(-1.72, 1.16, 0, 4.1, 0.1, 2.26), box(0.32, 1.5, 0, 0.05, 0.6, 2.26), box(-3.76, 0.98, 0, 0.06, 0.34, 2.2));
    // Plane ueber vier Buegeln; hinten haengt sie halb herunter
    const N = 10,
      arc = Array.from({ length: N + 1 }, (_, i): [number, number] => {
        const a = (i / N) * Math.PI;
        return [Math.cos(a) * w, 2.25 + Math.sin(a) ** 0.8 * 0.72];
      });
    for (let i = 0; i < N; i++) {
      const [z0, a] = arc[i],
        [z1, b] = arc[i + 1],
        l = Math.hypot(z1 - z0, b - a),
        g = new THREE.BoxGeometry(4.08, 0.025, l + 0.02).rotateX(Math.atan2(-(b - a), z1 - z0));
      this.put('floor', g.translate(-1.72, (a + b) / 2, (z0 + z1) / 2));
    }
    for (const s of [-1, 1]) this.put('floor', box(-1.72, 2.02, s * w, 4.08, 0.5, 0.025));
    this.put('floor', box(0.3, 2.4, 0, 0.03, 1.2, 2.2));
    for (const x of [-3.7, -2.4, -1.1, 0.2])
      this.put('metal', ...arc.slice(1).map((q, i) => rod([x, arc[i][1] - 0.03, arc[i][0] * 0.98], [x, q[1] - 0.03, q[0] * 0.98], 0.02)));
    for (const s of [-1, 1]) this.put('wood', box(-1.7, 1.55, s * 0.82, 3.9, 0.06, 0.36), box(-1.7, 1.36, s * 0.7, 3.8, 0.3, 0.05));
    this.lampG.push(box(-0.1, 2.78, 0, 0.16, 0.07, 0.16));
    this.driver(0.82, 1.32, -0.45);
    this.put('seat', box(0.7, 1.28, 0, 0.6, 0.14, 1.8), box(0.42, 1.62, 0, 0.1, 0.6, 1.8));
    this.put('dark', box(-0.5, 0.78, 0, 6.2, 0.18, 0.95));
    this.plate(own, 3.2, 0.72, 0, 0.62, 0.16, Math.PI / 2);
    this.plate(own, -3.82, 1.0, -0.5, 0.62, 0.16, -Math.PI / 2);
    for (const [x, f] of [
      [2.12, true],
      [-1.7, false],
      [-2.75, false],
    ] as const)
      for (const s of [-1, 1]) this.wheel(x, s * 0.92, RIDE.truck.r, 0.3, f, own);
  }
  /** Kleine Hafenfaehre: Rumpf, Kajuete mit Fenstern, Bruecke, Schornstein, Reling und Lichterkette. */
  private ferry(own: <T extends { dispose(): void }>(o: T) => T): void {
    const hull = new THREE.Shape();
    hull.moveTo(-10.2, -2.6);
    hull.lineTo(-10.2, 2.6);
    hull.lineTo(4, 3.05);
    hull.quadraticCurveTo(8.6, 2.6, 10.6, 0);
    hull.quadraticCurveTo(8.6, -2.6, 4, -3.05);
    hull.closePath();
    const H = new THREE.ExtrudeGeometry(hull, {
      depth: 2.1,
      bevelEnabled: true,
      bevelSize: 0.12,
      bevelThickness: 0.12,
      bevelSegments: 2,
      curveSegments: 12,
    }).rotateX(-Math.PI / 2);
    this.put('paint', H.translate(0, -0.75, 0));
    const deck = new THREE.ShapeGeometry(hull, 12).rotateX(-Math.PI / 2);
    this.put('wood', deck.translate(0, 1.485, 0));
    this.put('cream', box(0, 1.2, 3.12, 14, 0.1, 0.05), box(0, 1.2, -3.12, 14, 0.1, 0.05));
    const y = 1.5,
      n = 8;
    for (const s of [-1, 1]) {
      this.put('cream', box(-1.8, y + 0.45, s * 1.9, 10, 0.9, 0.08), box(-1.8, y + 2.05, s * 1.9, 10, 0.4, 0.08));
      this.put('inner', box(-1.8, y + 0.45, s * 1.85, 10, 0.9, 0.02));
      for (let i = 0; i <= n; i++) this.put('cream', box(-6.8 + (10 * i) / n, y + 1.38, s * 1.9, 0.16, 0.96, 0.08));
      for (let i = 0; i < n; i++)
        this.glassG.push(new THREE.PlaneGeometry(10 / n - 0.14, 0.96).translate(-6.8 + (10 * (i + 0.5)) / n, y + 1.38, s * 1.9));
      // Reling
      for (const h of [0.45, 0.95]) this.put('metal', rod([-9.8, y + h, s * 2.6], [4.2, y + h, s * 2.95], 0.022));
      for (let i = 0; i <= 11; i++)
        this.put('metal', rod([-9.8 + i * 1.27, y, s * (2.6 + i * 0.03)], [-9.8 + i * 1.27, y + 0.95, s * (2.6 + i * 0.03)], 0.02));
      this.headG.push(new THREE.SphereGeometry(0.09, 10, 8).translate(2.9, y + 4.6, s * 1.5));
      this.tailG.push(new THREE.SphereGeometry(0.09, 10, 8).translate(-10, y + 1.2, s * 0.9));
      this.put('wood', box(-2.2, y + 0.42, s * 1.25, 8.4, 0.07, 0.5), box(-2.2, y + 0.75, s * 1.5, 8.4, 0.5, 0.06));
    }
    for (const x of [-6.8, 3.2]) this.put('cream', box(x, y + 1.12, 0, 0.08, 2.24, 3.8));
    this.put('cream', box(-1.8, y + 2.32, 0, 10.6, 0.14, 4.3));
    // Bruecke
    this.put('cream', box(2, y + 2.75, 0, 2.8, 0.75, 3.2), box(2, y + 4.05, 0, 3.1, 0.14, 3.5));
    for (const s of [-1, 1]) for (const x of [0.65, 2, 3.35]) this.put('cream', box(x, y + 3.55, s * 1.56, 0.12, 0.9, 0.08));
    for (const s of [-1, 1]) this.glassG.push(new THREE.PlaneGeometry(2.6, 0.86).translate(2, y + 3.55, s * 1.56));
    this.glassG.push(new THREE.PlaneGeometry(3, 0.86).rotateY(Math.PI / 2).translate(3.38, y + 3.55, 0));
    this.driver(2.4, y + 2.95, 0);
    this.put('paint', new THREE.CylinderGeometry(0.62, 0.7, 2.1, 18).translate(-3.6, y + 3.4, 0));
    this.put('dark', new THREE.CylinderGeometry(0.63, 0.63, 0.32, 18).translate(-3.6, y + 4.55, 0));
    this.put(
      'metal',
      rod([1.2, y + 4.1, 0], [1.2, y + 7, 0], 0.045),
      rod([-8.6, y, 0], [-8.6, y + 3.2, 0], 0.04),
      rod([1.2, y + 7, 0], [-8.6, y + 3.2, 0], 0.012),
      rod([1.2, y + 7, 0], [10, y + 0.9, 0], 0.012),
    );
    for (let i = 1; i < 9; i++)
      this.lampG.push(
        new THREE.SphereGeometry(0.055, 8, 6).translate(1.2 - (9.8 * i) / 9, y + 7 - (3.8 * i) / 9 - Math.sin((i / 9) * Math.PI) * 0.35, 0),
      );
    for (let i = 0; i < 4; i++) this.lampG.push(box(-5.6 + i * 2.5, y + 2.2, 0, 0.5, 0.05, 0.2));
    for (const x of [-7.6, -4.5, 0.4])
      for (const s of [-1, 1]) this.put('dark', new THREE.TorusGeometry(0.3, 0.11, 8, 16).translate(x, 0.75, s * 3.2));
    this.put('floor', box(-1.8, y + 0.02, 0, 9.9, 0.04, 3.7));
    // Laufsteg auf der Landseite
    this.put('wood', box(RIDE.ferry.door, y - 0.12, this.side * 3.7, 1.2, 0.08, 1.7));
    this.plate(own, 3.26, y + 2.7, 0, 2.4, 0.42, Math.PI / 2);
    this.plate(own, -1.8, y + 2.07, this.side * 1.95, 2.6, 0.32, this.side > 0 ? 0 : Math.PI);
  }
  /** Viertuerige Limousine der siebziger Jahre als Taxi. */
  private sedan(own: <T extends { dispose(): void }>(o: T) => T): void {
    this.put(
      'paint',
      profile(
        [
          [-2.3, 0.42],
          [2.32, 0.42],
          [2.36, 0.82],
          [0.95, 0.96],
          [-1.35, 0.96],
          [-2.34, 0.88],
        ],
        1.72,
        0.07,
      ),
    );
    this.put(
      'paint',
      profile(
        [
          [-0.95, 1.38],
          [0.32, 1.4],
          [0.26, 1.46],
          [-0.88, 1.45],
        ],
        1.36,
        0.03,
      ),
    );
    for (const s of [-1, 1]) {
      this.put(
        'paint',
        rod([0.95, 0.96, s * 0.76], [0.3, 1.42, s * 0.64], 0.03),
        rod([-1.35, 0.96, s * 0.76], [-0.92, 1.42, s * 0.64], 0.05),
        rod([-0.28, 0.96, s * 0.78], [-0.28, 1.42, s * 0.66], 0.03),
      );
      const pane = (a: number, b: number, c: number, d: number): THREE.BufferGeometry => {
        const g = new THREE.BufferGeometry();
        g.setAttribute(
          'position',
          new THREE.Float32BufferAttribute([a, 0.97, s * 0.78, b, 0.97, s * 0.78, c, 1.41, s * 0.655, d, 1.41, s * 0.655], 3),
        );
        g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
        g.setIndex(s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]);
        g.computeVertexNormals();
        return g;
      };
      this.glassG.push(pane(-0.25, 0.9, 0.28, -0.25), pane(-1.3, -0.31, -0.31, -0.9));
      this.headG.push(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 14).rotateZ(Math.PI / 2).translate(2.37, 0.68, s * 0.64));
      this.tailG.push(box(-2.38, 0.7, s * 0.66, 0.03, 0.16, 0.14));
      this.put(
        'metal',
        box(0, 0.62, s * 0.875, 4.4, 0.035, 0.02),
        box(0.2, 0.86, s * 0.88, 0.16, 0.03, 0.03),
        box(-0.7, 0.86, s * 0.88, 0.16, 0.03, 0.03),
      );
      this.put('seat', box(0.22, 0.72, s * 0.36, 0.5, 0.18, 0.56), box(-0.06, 1.0, s * 0.36, 0.12, 0.5, 0.56));
    }
    for (const [x0, x1, y] of [
      [0.95, 0.3, 1.41],
      [-1.36, -0.92, 1.41],
    ] as const) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([x0, 0.97, -0.72, x0, 0.97, 0.72, x1, y, 0.62, x1, y, -0.62], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.computeVertexNormals();
      this.glassG.push(g);
    }
    // Lehne bis unter die Augen (1,2 m): Der Blick zurueck geht durch die Heckscheibe
    this.put('seat', box(-0.9, 0.72, 0, 0.5, 0.18, 1.3), box(-1.18, 0.9, 0, 0.12, 0.34, 1.3));
    this.put('metal', box(2.42, 0.5, 0, 0.08, 0.12, 1.74), box(-2.4, 0.5, 0, 0.08, 0.12, 1.74));
    for (let i = 0; i < 7; i++) this.put('metal', box(2.38, 0.6 + i * 0.03, 0, 0.02, 0.012, 1.0));
    this.driver(0.2, 0.6, -0.36);
    this.lampG.push(box(-0.3, 1.52, 0, 0.12, 0.1, 0.34));
    this.plate(own, -0.23, 1.53, 0, 0.32, 0.09, Math.PI / 2);
    // Schachbrettstreifen des Taxis
    for (let i = 0; i < 26; i++)
      for (const s of [-1, 1])
        this.put(i % 2 ? 'dark' : 'cream', box(-1.1 + i * 0.075, 0.76 + (i % 2 ? 0.02 : -0.02), s * 0.873, 0.075, 0.04, 0.012));
    for (const [x, f] of [
      [1.42, true],
      [-1.38, false],
    ] as const)
      for (const s of [-1, 1]) this.wheel(x, s * 0.72, RIDE.car.r, 0.19, f, own);
  }
  /** Luftschraube der Aerosani; dreht mit dem Motor, nicht mit der Fahrt */
  private screw: THREE.Object3D | null = null;
  /** Aerosani: Blechkabine auf drei Kufen, Sternmotor mit Luftschraube und Schutzbuegel am Heck */
  private sled(own: <T extends { dispose(): void }>(o: T) => T): void {
    const w = RIDE.sled.w;
    this.put(
      'paint',
      profile(
        [
          [2.7, 0.72],
          [3.05, 0.95],
          [2.72, 1.24],
          [2.0, 1.42],
          [1.72, 1.42],
          [1.72, 0.57],
          [2.1, 0.56],
        ],
        w * 2,
        0.06,
      ),
      profile(
        [
          [-1.9, 1.42],
          [-2.5, 1.2],
          [-2.5, 0.78],
          [-1.9, 0.6],
        ],
        w * 2,
        0.06,
      ),
      // Die Kabine ist hohl: Wanne, zwei Waende, auf der Tuerseite eine Oeffnung. Sonst saesse man im Blech
      box(-0.09, 0.6, 0, 3.66, 0.06, w * 2),
      box(-0.09, 1.0, -this.side * (w - 0.03), 3.66, 0.86, 0.06),
      box(-0.94, 1.0, this.side * (w - 0.03), 1.96, 0.86, 0.06),
      box(1.35, 1.0, this.side * (w - 0.03), 0.78, 0.86, 0.06),
      // Dach
      profile(
        [
          [1.2, 2.16],
          [0.9, 2.28],
          [-1.4, 2.28],
          [-1.9, 2.1],
          [-1.9, 2.02],
          [1.2, 2.06],
        ],
        w * 1.9,
        0.06,
      ),
      // Rueckwand mit Heckfenster: Durch die laufende Schraube sieht man den Verfolger
      box(-1.95, 1.41, 0, 0.08, 0.14, w * 1.8),
      box(-1.95, 2.05, 0, 0.08, 0.08, w * 1.8),
      box(-1.95, 1.74, w * 0.82, 0.08, 0.56, w * 0.16),
      box(-1.95, 1.74, -w * 0.82, 0.08, 0.56, w * 0.16),
    );
    this.put(
      'cream',
      box(0.2, 1.3, -this.side * w * 1.005, 4.2, 0.12, 0.02),
      box(-0.92, 1.3, this.side * w * 1.005, 1.96, 0.12, 0.02),
      box(1.63, 1.3, this.side * w * 1.005, 1.34, 0.12, 0.02),
    );
    // Innen: helle Verkleidung bis zur Fensterkante
    this.put(
      'inner',
      box(-0.09, 1.02, -this.side * (w - 0.075), 3.6, 0.76, 0.02),
      box(-0.94, 1.02, this.side * (w - 0.075), 1.9, 0.76, 0.02),
      box(-1.87, 1.0, 0, 0.03, 0.8, w * 1.8),
    );
    for (const s of [-1, 1]) {
      const z = s * w * 0.95;
      for (const [x0, x1] of [
        [1.85, 1.12],
        [0.98, 0.98],
        [0.02, 0.02],
        [-0.95, -0.95],
        [-1.88, -1.88],
      ] as const)
        this.put('paint', rod([x0, 1.4, z], [x1, 2.12, z * 0.97], 0.04));
      if (s !== this.side) this.glassG.push(new THREE.PlaneGeometry(0.9, 0.64).translate(0.5, 1.76, z * 0.985));
      this.glassG.push(
        new THREE.PlaneGeometry(0.9, 0.64).translate(-0.46, 1.76, z * 0.985),
        new THREE.PlaneGeometry(0.86, 0.64).translate(-1.42, 1.76, z * 0.985),
      );
      this.headG.push(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 16).rotateZ(Math.PI / 2).translate(2.96, 1.06, s * 0.5));
      this.tailG.push(box(-2.53, 1.0, s * 0.7, 0.04, 0.14, 0.12));
      // Hintere Kufen an Federbeinen
      this.put('metal', rod([-1.3, 0.66, s * 0.7], [-1.35, 0.1, s * 1.12], 0.045), rod([-1.9, 0.7, s * 0.7], [-1.45, 0.1, s * 1.12], 0.03));
      this.put('wood', box(-1.4, 0.06, s * 1.12, 2.1, 0.05, 0.26), box(-0.28, 0.14, s * 1.12, 0.36, 0.05, 0.26, 0, 0.5));
    }
    this.put('metal', rod([2.0, 0.62, 0], [2.0, 0.1, 0], 0.06));
    this.put('wood', box(2.0, 0.06, 0, 1.7, 0.05, 0.28), box(2.94, 0.14, 0, 0.36, 0.05, 0.28, 0, 0.5));
    const front = new THREE.PlaneGeometry(w * 1.8, 0.84)
      .rotateY(Math.PI / 2)
      .rotateZ(0.78)
      .translate(1.52, 1.76, 0);
    this.glassG.push(front, new THREE.PlaneGeometry(w * 1.5, 0.54).rotateY(-Math.PI / 2).translate(-1.95, 1.74, 0));
    this.put('floor', box(0, 0.66, 0, 3.7, 0.04, w * 1.8));
    this.put('inner', box(-0.4, 2.0, 0, 2.9, 0.03, w * 1.75));
    this.put('seat', box(-1.35, 1.0, 0, 0.5, 0.16, w * 1.7), box(-1.66, 1.24, 0, 0.1, 0.4, w * 1.7));
    this.driver(1.0, 0.8, -0.34);
    this.put('dark', box(1.62, 1.28, 0, 0.3, 0.2, w * 1.7));
    this.lampG.push(box(-0.3, 2.0, 0, 0.2, 0.05, 0.14));
    // Motorstand, Schraube, Schutzbuegel
    this.put('metal', rod([-2.3, 1.2, 0.3], [-2.55, 1.86, 0.12], 0.04), rod([-2.3, 1.2, -0.3], [-2.55, 1.86, -0.12], 0.04));
    this.put('dark', new THREE.CylinderGeometry(0.3, 0.34, 0.6, 14).rotateZ(Math.PI / 2).translate(-2.5, 1.9, 0));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.283;
      this.put('metal', box(-2.5, 1.9 + Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.2, 0.16, 0.16));
    }
    this.put('metal', new THREE.TorusGeometry(1.06, 0.03, 6, 28).rotateY(Math.PI / 2).translate(-2.98, 1.9, 0));
    for (const a of [0.7, 2.45, 3.84, 5.6])
      this.put('metal', rod([-2.6, 1.9, 0], [-2.98, 1.9 + Math.cos(a) * 1.06, Math.sin(a) * 1.06], 0.018));
    const screw = new THREE.Group(),
      blades = own(
        mergeGeometries([
          strip(box(0, 0.48, 0, 0.05, 0.92, 0.15, 0.35).toNonIndexed()),
          strip(box(0, -0.48, 0, 0.05, 0.92, 0.15, -0.35).toNonIndexed()),
          strip(new THREE.ConeGeometry(0.11, 0.26, 10).rotateZ(Math.PI / 2).toNonIndexed()),
        ]),
      ),
      b = new THREE.Mesh(blades, this.mats.get('wood'));
    b.castShadow = true;
    screw.add(b);
    screw.position.set(-2.92, 1.9, 0);
    this.body.add(screw);
    this.screw = screw;
    this.door(RIDE.sled.door, 0.66, 2.1, this.side * w * 0.96, 0.9, own);
    this.plate(own, 0.2, 1.08, w + 0.01, 1.5, 0.3, 0);
    this.plate(own, 0.2, 1.08, -w - 0.01, 1.5, 0.3, Math.PI);
    this.plate(own, 3.0, 0.82, 0, 0.5, 0.12, Math.PI / 2);
  }
  /** Lichtflecken am Boden: rote Schlussleuchten hinten, warmes Fensterlicht seitlich, Scheinwerfer vorn. */
  private reflections(own: <T extends { dispose(): void }>(o: T) => T): void {
    if (this.kind === 'ferry') return;
    const R = RIDE[this.kind],
      c = canvas(64, 64),
      g = c.getContext('2d')!,
      gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.4, 'rgba(255,255,255,.4)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    const tx = own(new THREE.CanvasTexture(c)),
      geo = own(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
    for (const [x, z, sx, sz, col, k] of [
      [
        -R.L / 2 - (this.kind === 'car' ? 0.7 : 1.5),
        0,
        this.kind === 'car' ? 2.4 : 4.4,
        R.w * 3,
        0xff2010,
        this.kind === 'car' ? 0.34 : this.kind === 'truck' ? 0.26 : 0.5,
      ],
      [R.L / 2 + 3.6, 0, 9, R.w * 4.4, 0xffe2b0, this.trailer ? 0 : 0.42],
      [0, R.w + 1.1, R.L * 0.95, 3.2, 0xffb870, 0.24],
      [0, -R.w - 1.1, R.L * 0.95, 3.2, 0xffb870, 0.24],
    ] as const) {
      const m = own(
          new THREE.MeshBasicMaterial({
            map: tx,
            color: col,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            opacity: k,
            polygonOffset: true,
            polygonOffsetFactor: -3,
            polygonOffsetUnits: -3,
          }),
        ),
        o = new THREE.Mesh(geo, m);
      o.position.set(x, 0.035, z);
      o.scale.set(sx, 1, sz);
      o.renderOrder = 3;
      this.root.add(o);
      this.pools.push({ m: o, mat: m, k });
    }
  }
  /** Lage, Federung, Raeder, Tueren und Licht aus dem Filmzustand uebernehmen. */
  update(dt: number, t: number, p: RidePose, ground: (x: number, z: number) => number, y?: number): void {
    const R = RIDE[this.kind],
      c = Math.cos(p.h),
      s = Math.sin(p.h),
      half = R.L * 0.3,
      g = y ?? (ground(p.x + c * half, p.z - s * half) + ground(p.x - c * half, p.z + s * half)) / 2,
      slope = y === undefined ? Math.atan2(ground(p.x + c * half, p.z - s * half) - ground(p.x - c * half, p.z + s * half), half * 2) : 0;
    this.root.position.set(p.x, g, p.z);
    this.root.rotation.set(0, p.h, slope, 'YZX');
    const sea = this.kind === 'ferry',
      rough = Math.min(1, p.v / 3) * (sea || this.kind === 'train' || this.kind === 'tram' ? 0.25 : 1),
      wantP = sea ? Math.sin(t * 0.9) * 0.012 : p.a * 0.011 + Math.sin(p.d * 2.1) * 0.0035 * rough + Math.sin(t * 27) * 0.0006,
      wantR = sea ? Math.sin(t * 0.7 + 1) * 0.02 : -p.steer * p.v * 0.012 + Math.sin(p.d * 1.3 + 2) * 0.004 * rough;
    this.pitch += (wantP - this.pitch) * (1 - Math.exp(-6 * dt));
    this.roll += (wantR - this.roll) * (1 - Math.exp(-5 * dt));
    this.body.rotation.set(this.roll, 0, this.pitch);
    this.body.position.y =
      (sea ? Math.sin(t * 0.8) * 0.06 : Math.sin(p.d * 3.3) * 0.008 * rough) + (p.door > 0.5 && this.kind === 'bus' ? -0.03 : 0);
    for (const w of this.wheels) {
      w.spin.rotation.z = -p.d / R.r;
      w.steer.rotation.y = w.front ? p.steer : 0;
    }
    if (this.screw) this.screw.rotation.x += dt * (p.door > 0.5 ? 9 : 26 + Math.min(20, p.v * 3));
    for (const l of this.leaves) l.g.rotation.y = -l.dir * p.door * 1.45;
    const k = p.light;
    this.glass.emissiveIntensity = 0.42 * k;
    this.inner.emissiveIntensity = 0.75 * k;
    this.mats.get('floor')!.emissiveIntensity = 0.3 * k;
    this.seatM.emissiveIntensity = 0.7 * k;
    this.lamp.color.setRGB(2.6 * k + 0.05, 2.0 * k + 0.05, 1.25 * k + 0.05);
    const drive = this.trailer ? 0 : 1;
    this.head.color.setRGB(3.6 * drive + 0.1, 3.1 * drive + 0.1, 2.3 * drive + 0.1);
    const brake = p.a < -0.4 || p.v < 0.05 ? 3.2 : 1.5;
    this.tail.color.setRGB(brake, brake * 0.09, brake * 0.05);
    this.board.color.setScalar(0.35 + 0.95 * k);
    this.pools.forEach((q, i) => (q.mat.opacity = q.k * (i === 0 ? brake / 3.2 : i === 1 ? 1 : k)));
  }
  dispose(): void {
    this.root.removeFromParent();
    this.res.forEach((r) => r.dispose());
  }
}
/** Nur Position, Normale und UV behalten, damit sich alles verschmelzen laesst. */
function strip(g: THREE.BufferGeometry): THREE.BufferGeometry {
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  if (!g.getAttribute('uv'))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((g.getAttribute('position').count ?? 0) * 2), 2));
  return g;
}
