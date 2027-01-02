import * as THREE from 'three';
/** Prozedurales Posen eines GLB-Skeletts in Modellkoordinaten (x links, y oben, z vorn).
 *  Zielposen werden pro Frame berechnet und weich angenaehert: jeder Zustandswechsel ist damit ein Crossfade. */
const D = new THREE.Quaternion(),
  P = new THREE.Quaternion(),
  T = new THREE.Quaternion(),
  A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  C = new THREE.Vector3(),
  X = new THREE.Vector3(),
  RW = new THREE.Quaternion(),
  E = new THREE.Euler();
interface BoneInfo {
  b: THREE.Bone;
  parent: number;
  restW: THREE.Quaternion;
  restL: THREE.Quaternion;
  pos: THREE.Vector3;
  dir: THREE.Vector3;
  delta: THREE.Quaternion;
  q: THREE.Quaternion;
  len: number;
  /** Fingerglied */ fine: boolean;
  /** Kleine Zusatzdrehung dieses Bildes: Atem, Gewicht */ plus: THREE.Quaternion;
  has: boolean;
  /** Gelenk mit Grenze */ hinge: 0 | 1 | 2;
}
/** Anatomische Grenzen in Bogenmass */
export const LIMIT = {
  /** Ellbogen: weiter klappt kein Unterarm */ elbow: 2.55,
  /** Knie: beugt nur nach hinten */ knee: 2.45,
  /** Schnellste Drehung eines Gelenks je Sekunde; Schreckbewegungen duerfen doppelt so schnell sein */ speed: 15,
};
const CHILD: Record<string, string> = {
  upperarm_l: 'lowerarm_l',
  lowerarm_l: 'hand_l',
  hand_l: 'middle_01_l',
  thigh_l: 'calf_l',
  calf_l: 'foot_l',
  foot_l: 'ball_l',
  upperarm_r: 'lowerarm_r',
  lowerarm_r: 'hand_r',
  hand_r: 'middle_01_r',
  thigh_r: 'calf_r',
  calf_r: 'foot_r',
  foot_r: 'ball_r',
  spine_01: 'spine_02',
  spine_02: 'spine_03',
  spine_03: 'neck_01',
  neck_01: 'head',
};
export type BoneName = string;
export class Rig {
  private info: BoneInfo[] = [];
  private idx = new Map<string, number>();
  /** Auftrag je Knochen, fest angelegt: 1 ausrichten, 2 drehen, 0 Ruhe */
  private ops: { on: 0 | 1 | 2; aim: THREE.Vector3; rot: THREE.Quaternion }[] = [];
  /** Weit weg: Finger behalten ihre Haltung, niemand saehe die Bewegung */ far = false;
  private pelvis: number;
  readonly offset = new THREE.Vector3();
  private restPelvis = new THREE.Vector3();
  private first = true;
  constructor(readonly root: THREE.Object3D) {
    root.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert(),
      m = new THREE.Matrix4(),
      rq = new THREE.Quaternion(),
      bones: THREE.Bone[] = [];
    root.traverse((o) => {
      if ((o as THREE.Bone).isBone) bones.push(o as THREE.Bone);
    });
    bones.forEach((b, i) => this.idx.set(b.name, i));
    for (const b of bones) {
      m.multiplyMatrices(inv, b.matrixWorld);
      const pos = new THREE.Vector3(),
        q = new THREE.Quaternion();
      m.decompose(pos, q, new THREE.Vector3());
      rq.identity();
      this.info.push({
        b,
        parent: this.idx.get(b.parent?.name ?? '') ?? -1,
        restW: q,
        restL: b.quaternion.clone(),
        pos,
        dir: new THREE.Vector3(0, -1, 0),
        delta: new THREE.Quaternion(),
        q: b.quaternion.clone(),
        len: 0.1,
        fine: /^(thumb|index|middle|ring|pinky)_/.test(b.name),
        plus: new THREE.Quaternion(),
        has: false,
        hinge: /^lowerarm_/.test(b.name) ? 1 : /^calf_/.test(b.name) ? 2 : 0,
      });
      this.ops.push({ on: 0, aim: new THREE.Vector3(), rot: new THREE.Quaternion() });
    }
    for (const i of this.info) {
      const c = this.idx.get(CHILD[i.b.name] ?? '');
      if (c !== undefined) {
        i.dir.copy(this.info[c].pos).sub(i.pos);
        i.len = i.dir.length();
        i.dir.normalize();
      }
    }
    this.pelvis = this.idx.get('pelvis') ?? 0;
    this.restPelvis.copy(this.info[this.pelvis].b.position);
  }
  has(n: string): boolean {
    return this.idx.has(n);
  }
  bone(n: string): THREE.Bone {
    return this.info[this.idx.get(n)!].b;
  }
  length(n: string): number {
    return this.info[this.idx.get(n)!].len;
  }
  restPos(n: string): THREE.Vector3 {
    return this.info[this.idx.get(n)!].pos;
  }
  /** Knochen in eine Richtung (Modellraum) ausrichten. */
  aim(n: BoneName, x: number, y: number, z: number): void {
    const i = this.idx.get(n);
    if (i === undefined) return;
    const o = this.ops[i];
    o.on = 1;
    o.aim.set(x, y, z).normalize();
  }
  /** Relative Drehung zum Elternknochen um Modellachsen. */
  rot(n: BoneName, x: number, y = 0, z = 0): void {
    const i = this.idx.get(n);
    if (i === undefined) return;
    const o = this.ops[i];
    o.on = 2;
    o.rot.setFromEuler(E.set(x, y, z, 'YXZ'));
  }
  /** Kleine Drehung obendrauf, egal welche Haltung gerade gilt (Atem, Gewichtsverlagerung) */
  add(n: BoneName, x: number, y = 0, z = 0): void {
    const i = this.idx.get(n);
    if (i === undefined) return;
    const o = this.info[i];
    o.plus.setFromEuler(E.set(x, y, z, 'YXZ'));
    o.has = true;
  }
  /** Winkel zwischen Oberarm und Unterarm bzw. Oberschenkel und Unterschenkel nach der letzten Anwendung; Knie mit Vorzeichen */
  bend(low: string): number {
    const i = this.info[this.idx.get(low)!],
      p = this.info[i.parent];
    A.copy(p.dir).applyQuaternion(p.delta);
    B.copy(i.dir).applyQuaternion(i.delta);
    if (i.hinge !== 2) return A.angleTo(B);
    return Math.atan2(C.crossVectors(A, B).dot(X.set(1, 0, 0)), A.dot(B));
  }
  /** Haelt ein Gelenk in seinen Grenzen: Knie nie nach vorn, nichts klappt durch sich selbst. */
  private limit(i: BoneInfo, p: BoneInfo): void {
    A.copy(p.dir).applyQuaternion(p.delta);
    B.copy(i.dir).applyQuaternion(i.delta);
    if (i.hinge === 1) {
      const a = A.angleTo(B);
      if (a <= LIMIT.elbow) return;
      C.crossVectors(A, B);
      if (C.lengthSq() < 1e-8) return;
      i.delta.premultiply(T.setFromAxisAngle(C.normalize(), LIMIT.elbow - a));
      return;
    }
    C.crossVectors(A, B);
    const s = Math.atan2(C.dot(X.set(1, 0, 0)), A.dot(B)),
      to = Math.min(LIMIT.knee, Math.max(0, s));
    if (Math.abs(to - s) < 0.002) return;
    i.delta.premultiply(T.setFromAxisAngle(X, to - s));
  }
  fingers(side: 'l' | 'r', curl: number, spread = 0, thumb = curl * 0.5): void {
    if (this.far) return;
    const H = (this.hand[side] ??= this.knuckles(side));
    for (const h of H) {
      const o = this.ops[h.i];
      o.on = 2;
      o.rot.setFromAxisAngle(h.ax, h.k < 0 ? thumb * 0.6 : curl * (h.j === 1 ? 0.8 : 1.1) + (h.j === 1 ? (h.k - 1.5) * spread * 0.1 : 0));
    }
  }
  /** Fingerglieder einer Hand mit ihrer Beugeachse; k = Finger (-1 Daumen), j = Glied. */
  private hand: Partial<Record<'l' | 'r', { i: number; k: number; j: number; ax: THREE.Vector3 }[]>> = {};
  private knuckles(e: 'l' | 'r'): { i: number; k: number; j: number; ax: THREE.Vector3 }[] {
    const s = e === 'l' ? 1 : -1,
      out: { i: number; k: number; j: number; ax: THREE.Vector3 }[] = [];
    if (['hand_', 'middle_01_', 'index_01_', 'pinky_01_'].some((n) => !this.has(n + e))) return out;
    const h = this.restPos('hand_' + e),
      f = this.restPos('middle_01_' + e)
        .clone()
        .sub(h)
        .normalize(),
      w = this.restPos('index_01_' + e)
        .clone()
        .sub(this.restPos('pinky_01_' + e))
        .normalize(),
      palm = f.clone().cross(w).multiplyScalar(s).normalize(),
      ax = f.clone().cross(palm).normalize();
    ['thumb', 'index', 'middle', 'ring', 'pinky'].forEach((n, k) => {
      for (let j = 1; j <= 3; j++) {
        const i = this.idx.get(`${n}_0${j}_${e}`);
        if (i === undefined) continue;
        out.push({
          i,
          k: k - 1,
          j,
          ax: k
            ? ax
            : ax
                .clone()
                .lerp(f, -0.6 * s)
                .normalize(),
        });
      }
    });
    return out;
  }
  /** Zwei-Knochen-IK fuer Arm oder Bein. t = Ziel, pole = Ellbogenrichtung (Modellraum). from = aktuelle Schulterposition. */
  ik(up: string, low: string, from: THREE.Vector3, t: THREE.Vector3, pole: THREE.Vector3): void {
    const a = this.length(up),
      b = this.length(low);
    A.copy(t).sub(from);
    const d = Math.min(A.length(), (a + b) * 0.999),
      c = Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d)));
    A.normalize();
    B.copy(pole).addScaledVector(A, -pole.dot(A)).normalize();
    const s = Math.sqrt(1 - c * c),
      ex = A.x * c * a + B.x * s * a,
      ey = A.y * c * a + B.y * s * a,
      ez = A.z * c * a + B.z * s * a;
    this.aim(up, ex, ey, ez);
    this.aim(low, t.x - from.x - ex, t.y - from.y - ey, t.z - from.z - ez);
  }
  /** Aktuelle Position eines Gelenks im Modellraum nach der letzten Anwendung. */
  current(n: string, out: THREE.Vector3): THREE.Vector3 {
    const b = this.bone(n);
    b.updateWorldMatrix(true, false);
    out.setFromMatrixPosition(b.matrixWorld);
    return this.root.worldToLocal(out);
  }
  apply(dt: number, k = 18): void {
    for (let n = 0; n < this.info.length; n++) {
      const i = this.info[n];
      if (this.far && i.fine) continue;
      const o = this.ops[n],
        p = i.parent >= 0 ? this.info[i.parent] : null;
      P.copy(p ? p.delta : D.identity());
      if (o.on === 1) {
        A.copy(i.dir).applyQuaternion(P);
        T.setFromUnitVectors(A, o.aim);
        i.delta.copy(T).multiply(P);
      } else if (o.on === 2) {
        i.delta.copy(P).multiply(o.rot);
      } else i.delta.copy(P);
      if (i.has) {
        i.delta.multiply(i.plus);
        i.has = false;
      }
      if (i.hinge && p) this.limit(i, p);
      if (p) D.copy(p.delta).multiply(p.restW).invert();
      else D.identity().copy(i.restW).multiply(T.copy(i.restL).invert()).invert();
      i.q.copy(D).multiply(T.copy(i.delta).multiply(i.restW));
    }
    const f = this.first ? 1 : 1 - Math.exp(-k * dt),
      // Kein Sprung zwischen zwei Haltungen: Kein Gelenk dreht schneller, als ein Mensch es koennte
      most = this.first ? 9 : LIMIT.speed * Math.max(1, k / 20) * dt;
    this.first = false;
    for (const i of this.info) {
      if (i.fine) {
        if (!this.far) i.b.quaternion.slerp(i.q, f);
        continue;
      }
      const a = i.b.quaternion.angleTo(i.q);
      if (a > 1e-4) i.b.quaternion.slerp(i.q, Math.min(f, most / a));
    }
    const pb = this.info[this.pelvis],
      pp = pb.b.parent!;
    A.copy(this.offset);
    pp.updateWorldMatrix(true, false);
    T.setFromRotationMatrix(pp.matrixWorld).invert();
    A.applyQuaternion(T.multiply(RW.setFromRotationMatrix(this.root.matrixWorld)));
    B.copy(this.restPelvis).add(A);
    pb.b.position.lerp(B, f);
    for (const o of this.ops) o.on = 0;
  }
}
const LEG = 0.87;
/** Anteil des halben Laufzyklus mit Bodenkontakt: Gehen fast durchgehend, im Sprint mit Flugphase. */
export const contact = (run: number): number => 0.94 - 0.34 * run;
/**
 * Beinstellung ohne Rutschen. phase: 90 Grad = Fuss setzt vorn auf, 270 Grad = hebt hinten ab. Waehrend des Bodenkontakts
 * wandert der Fuss genau so weit nach hinten, wie der Koerper vorankommt; `step` ist die Strecke je halbem Zyklus.
 */
export function legAt(phase: number, step: number, run: number): { x: number; down: boolean } {
  const cf = contact(run),
    X = (step * cf) / 2,
    u = ((((phase - Math.PI / 2) / Math.PI) % 2) + 2) % 2;
  if (u < 1) return { x: X * (1 - (2 * Math.min(u, cf)) / cf), down: u < cf };
  const t = u - 1;
  return { x: X * (-1 + 2 * (t * t * (3 - 2 * t))), down: false };
}
/** Gehen/Laufen: phase in Radiant (PI = ein Schritt), v in m/s, step = Laenge eines Schritts in Metern. */
export function locomotion(
  r: Rig,
  phase: number,
  v: number,
  o: {
    lean?: number;
    arms?: boolean;
    stiff?: number;
    crouch?: number;
    step?: number;
    bank?: number;
    /** Steigung in Laufrichtung: Hoehe je Meter, Treppe hinauf rund 0,6 */ climb?: number;
  } = {},
): void {
  const w = Math.min(1, v / 1.2),
    run = Math.min(1, Math.max(0, (v - 2.4) / 1.6)),
    K = (0.75 + run * 0.95) * w,
    c = o.crouch ?? 0,
    step = (o.step ?? 0.82 + run * 0.6) * w,
    // Auf Treppen hebt das vordere Bein hoeher, hinab streckt es sich; der Koerper legt sich in den Hang
    cl = Math.max(-0.8, Math.min(0.8, o.climb ?? 0)) * w;
  let drop = 0;
  for (const [s, e, p] of [
    [1, 'l', phase],
    [-1, 'r', phase + Math.PI],
  ] as const) {
    const g = legAt(p, step, run),
      q = Math.max(-0.8, Math.min(0.8, g.x / LEG)),
      swing = Math.max(0, Math.cos(p - 0.25)) ** 1.3,
      // Das vordere Standbein steht auf der hoeheren Stufe und ist entsprechend gebeugt
      up = Math.max(0, cl) * (0.75 * swing + 1.15 * Math.max(0, q)),
      dn = Math.max(0, -cl) * (0.5 * Math.max(0, -q) + 0.18),
      a = Math.asin(q) + run * 0.07 * w + c * 0.95 + up * 0.85 - dn * 0.1,
      k = 0.06 + run * 0.18 * w + K * swing + c * 1.75 + up * 1.7 + dn * 1.1,
      tx = s * 0.075;
    if (g.down) drop = Math.max(drop, LEG * (1 - Math.sqrt(1 - q * q)));
    r.aim('thigh_' + e, tx, -Math.cos(a), Math.sin(a));
    r.aim('calf_' + e, tx * 0.6, -Math.cos(a - k), Math.sin(a - k));
    const ft = -0.12 + 0.5 * w * Math.max(0, -Math.sin(p)) * Math.max(0, Math.cos(p) + 0.6) + (a - k) * 0.25;
    r.aim('foot_' + e, s * 0.12, -0.42 - ft * 0.7, 0.9 - ft * 0.3);
    if (o.arms !== false) {
      const st = 1 - (o.stiff ?? 0),
        // Der Arm schwingt dem Bein eine Spur hinterher
        b = -Math.sin(p - 0.18) * (0.42 + run * 0.4) * w * st;
      r.aim('upperarm_' + e, s * 0.19, -Math.cos(b), Math.sin(b) - 0.04);
      const f = b + 0.16 + run * 1.05 * st;
      r.aim('lowerarm_' + e, s * 0.1, -Math.cos(f), Math.sin(f));
      r.aim('hand_' + e, s * 0.05, -Math.cos(f + 0.1), Math.sin(f + 0.1));
      r.fingers(e, 0.25 + run * 0.5);
    }
  }
  const tw = Math.sin(phase) * 0.09 * w,
    bk = o.bank ?? 0;
  // In Kurven dreht erst die Huefte, der Oberkoerper folgt und legt sich leicht hinein
  r.rot(
    'spine_01',
    (o.lean ?? 0) + run * 0.12 + c * 0.45 + Math.max(0, cl) * 0.26 - Math.max(0, -cl) * 0.1,
    -tw - bk * 0.16,
    -bk * 0.07 * (0.4 + run),
  );
  r.rot('spine_03', run * 0.05, tw * 1.9 - bk * 0.1, 0);
  r.offset.set(0, -(0.008 + run * 0.02) * w - drop * 0.62 - c * 0.42 + run * 0.045 * Math.abs(Math.cos(phase)) * w, 0);
}
/**
 * Stand: Brust und Schultern atmen, das Gewicht wandert langsam von einem Bein aufs andere, der Kopf gleicht aus. Wirkt zusaetzlich
 * zu jeder Haltung; `k` blendet es beim Loslaufen aus.
 */
export function idle(r: Rig, t: number, seed: number, k: number, puff = 1): void {
  if (k <= 0.01) return;
  const b = Math.sin(t * (1.25 + (seed % 5) * 0.06) * puff + seed * 1.7),
    // Selten und nicht gleichmaessig: Er steht eine Weile und tritt dann um
    w = Math.sin(t * 0.21 + seed * 2.3) + 0.45 * Math.sin(t * 0.37 + seed),
    s = Math.max(-1, Math.min(1, w * 1.6)) * k,
    a = 0.018 * k * Math.min(2.2, puff);
  r.add('spine_03', -a * b * 1.3, 0, 0);
  r.add('neck_01', a * b * 0.9, 0, -0.012 * s);
  r.add('upperarm_l', 0, 0, a * b * 0.8);
  r.add('upperarm_r', 0, 0, -a * b * 0.8);
  // Huefte zur Seite, Beine gegenlaeufig, Oberkoerper bleibt ueber den Fuessen
  r.offset.x += 0.03 * s;
  r.add('thigh_l', 0, 0, -0.034 * s);
  r.add('thigh_r', 0, 0, -0.034 * s);
  r.add('spine_01', 0, 0, 0.03 * s);
}
