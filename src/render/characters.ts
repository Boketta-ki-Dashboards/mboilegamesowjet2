import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { Assets } from './assets';
import type { Quality } from './quality';
import { lodReady, thin } from './lod';
import { patch, type Shared } from './material';
import { idle, locomotion, Rig } from '../animations/rig';
import type { Militia } from '../enemies/militia';
import type { Civilian } from '../gameplay/civilians';
import { statePose, tilt } from './stateview';
import type { Guise } from '../gameplay/night';
import { RAGE } from '../gameplay/pursuit';
import { charmGeo } from './charmkit';
import { partsMaterial } from './parts';
import type { CaptureVariant } from '../gameplay/session';
import { angDiff, damp, lerp, smooth, clamp } from '../engine/math';

export type CharName = 'militia' | 'citizen' | 'ghost' | 'man' | 'woman' | 'worker' | 'miner_npc' | 'misha' | 'agent';
/** Mantelfarben der Bewohner: Grau, Braun, Oliv, Nachtblau, Weinrot. */
const COATS = [0x9a9a9c, 0xa8917c, 0x8f957e, 0x7f8ca6, 0xa07a76, 0x86827a];
/** Wattejacken der Arbeiter: Blaugrau, Schiefer, Rostbraun. Kein Oliv, sonst haelt man sie aus der Naehe fuer Miliz. */
const QUILTED = [0x6a86c0, 0x8c93ac, 0xb08a6a];
/** Alle geladenen Figuren, damit die Darstellung ihnen das Licht ihres Raums geben kann */
export const LIVE = new Set<Character>();
export class Character {
  /** 0 = draussen, 1 = im Raum */ readonly room = { value: 0 };
  readonly root = new THREE.Group();
  readonly rig: Rig;
  readonly head: THREE.Object3D[] = [];
  readonly body: THREE.Object3D[] = [];
  private morphs: THREE.SkinnedMesh[] = [];
  private own: { dispose(): void }[] = [];
  private mats: Record<string, THREE.MeshStandardMaterial> = {};
  /** Drei Fassungen je Netz: voll, fein (Abweichung unter drei Millimetern), fern */ private forms: [
    THREE.Mesh,
    THREE.BufferGeometry[],
  ][] = [];
  private form = 0;
  private constructor(
    scene: THREE.Object3D,
    readonly name: string,
  ) {
    this.root.add(scene);
    scene.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (!m.isMesh) return;
      (m.name.startsWith('H_') ? this.head : this.body).push(m);
      m.castShadow = true;
      m.receiveShadow = true;
      m.frustumCulled = false;
      if (m.morphTargetDictionary) this.morphs.push(m);
    });
    this.rig = new Rig(scene);
  }
  static async load(A: Assets, name: CharName, S: Shared, q: Quality): Promise<Character> {
    const [src, skin, wool, woolN, lea] = await Promise.all([
      A.model('characters/' + name),
      A.texture('skin_' + (name === 'militia' ? name : name === 'woman' || name === 'ghost' ? 'woman' : 'citizen'), true),
      A.texture('poly_wool_herringbone_diff', true),
      A.texture('poly_wool_herringbone_nor', false),
      A.texture('fabric_leather_01_nor', false),
      lodReady(),
    ]);
    skin.flipY = false;
    const c = new Character(SkeletonUtils.clone(src), name);
    const mats: Record<string, THREE.MeshStandardMaterial> = {
      skin: new THREE.MeshStandardMaterial({ map: skin, roughness: 0.55, color: name === 'militia' ? 0xb9bcc0 : 0xffffff }),
      cloth: new THREE.MeshStandardMaterial({
        map: wool,
        normalMap: q.detail ? woolN : null,
        vertexColors: true,
        roughness: 0.96,
        color: 0xffffff,
      }),
      leather: new THREE.MeshStandardMaterial({ normalMap: q.detail ? lea : null, vertexColors: true, roughness: 0.58 }),
      metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.85 }),
      eye: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, emissive: name === 'militia' ? 0x11161a : 0 }),
      teeth: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }),
    };
    mats.cloth.color.setScalar(name === 'militia' ? 0.95 : 2.2);
    if (name === 'miner_npc') mats.skin.color.setRGB(0.5, 0.48, 0.46);
    else if (name === 'man' || name === 'woman' || name === 'worker') mats.skin.color.setRGB(0.78, 0.76, 0.75);
    if (name === 'misha') mats.cloth.color.setScalar(3);
    if (name === 'agent') mats.skin.color.setRGB(0.74, 0.71, 0.69);
    c.mats = mats;
    for (const m of Object.values(mats)) {
      // Schnee liegt auf Schultern und Muetze, nicht auf Handschuhen, Haut und Stiefeln
      patch(m, S, { snow: m === mats.cloth ? 0.24 : 0, room: c.room });
      c.own.push(m);
    }
    for (const o of [...c.head, ...c.body] as THREE.SkinnedMesh[]) {
      const k = (o.material as THREE.Material).name.replace(/\.\d+$/, '');
      o.material = mats[k] ?? mats.cloth;
      c.forms.push([o, [o.geometry, thin(o.geometry, 0.45, 0.0015), thin(o.geometry, 0.2, 0.009)]]);
    }
    LIVE.add(c);
    return c;
  }
  /** Zusaetzliches Teil dieser Figur; wird mit ihr freigegeben. */
  keep<T extends { dispose(): void }>(o: T): T {
    this.own.push(o);
    return o;
  }
  materials(f: (m: THREE.MeshStandardMaterial, kind: string) => void): void {
    for (const [k, m] of Object.entries(this.mats)) f(m, k);
  }
  /** Mantel und Hose einfaerben; Verkaeuferinnen tragen Weiss. */
  tint(k: number, white = false, work = false): void {
    const L = work ? QUILTED : COATS,
      c = this.mats.cloth.color.set(white ? 0xd6d2c8 : L[Math.floor(k * L.length) % L.length]);
    c.multiplyScalar(white ? 4.2 : 3.4 + ((k * 7) % 1) * 1.2);
  }
  /** Detailstufe nach Entfernung, mit etwas Spielraum gegen Flackern an der Grenze. Ganz nah bleibt immer das volle Modell. */
  detail(d: number): void {
    const s = this.form,
      n = d < (s === 0 ? 3.4 : 3) ? 0 : d < (s === 2 ? 10 : 11.5) ? 1 : 2;
    this.setForm(n);
  }
  setForm(n: number): void {
    if (n === this.form) return;
    this.form = n;
    this.rig.far = n === 2;
    for (const [m, g] of this.forms) m.geometry = g[n];
  }
  shadows(v: boolean): void {
    for (const m of [...this.head, ...this.body]) m.castShadow = v;
  }
  morph(n: string, v: number): void {
    for (const m of this.morphs) {
      const i = m.morphTargetDictionary?.[n];
      if (i !== undefined) m.morphTargetInfluences![i] = v;
    }
  }
  /** Unbewegliches Teil aus dem Modell an einen Knochen haengen (Aktentasche an die Hand). */
  hang(node: string, bone: string): THREE.Object3D | null {
    const o = this.root.getObjectByName(node),
      b = this.rig.bone(bone);
    if (!o || !b) return null;
    o.removeFromParent();
    this.root.add(o);
    return o;
  }
  showHead(v: boolean): void {
    this.head.forEach((h) => (h.visible = v));
  }
  dispose(): void {
    LIVE.delete(this);
    this.root.removeFromParent();
    this.own.forEach((o) => o.dispose());
  }
}
/** Messer als stilisiertes Requisit (eigenes Modell). */
export function makeKnife(): THREE.Group {
  const g = new THREE.Group(),
    s = new THREE.Shape();
  s.moveTo(-0.014, 0);
  s.lineTo(0.016, 0);
  s.lineTo(0.018, 0.15);
  s.quadraticCurveTo(0.014, 0.2, -0.012, 0.225);
  s.closePath();
  const bl = new THREE.Mesh(
    new THREE.ExtrudeGeometry(s, { depth: 0.002, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.0015, bevelSegments: 1 }),
    new THREE.MeshStandardMaterial({ color: 0xb8bec4, metalness: 0.95, roughness: 0.22 }),
  );
  const h = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.013, 0.085, 3, 8),
    new THREE.MeshStandardMaterial({ color: 0x1a1210, roughness: 0.6 }),
  );
  h.position.y = -0.06;
  const gd = new THREE.Mesh(
    new THREE.BoxGeometry(0.062, 0.01, 0.018),
    new THREE.MeshStandardMaterial({ color: 0x6a5a34, metalness: 0.8, roughness: 0.4 }),
  );
  g.add(bl, h, gd);
  g.traverse((o) => {
    (o as THREE.Mesh).castShadow = true;
  });
  return g;
}
/** Sowjetische Stabtaschenlampe: geriffeltes Rohr, Reflektorkopf, roter Schieber. */
export function makeTorch(): { g: THREE.Group; lens: THREE.MeshBasicMaterial } {
  const g = new THREE.Group(),
    st = new THREE.MeshStandardMaterial({ color: 0x8b9094, metalness: 0.85, roughness: 0.36 }),
    dk = new THREE.MeshStandardMaterial({ color: 0x2b3029, metalness: 0.3, roughness: 0.6 }),
    pts = [
      [0.001, 0.1],
      [0.017, 0.1],
      [0.019, 0.092],
      [0.019, 0.085],
    ].map(([r, z]) => new THREE.Vector2(r, z));
  for (let i = 0; i < 9; i++) {
    const z = 0.078 - i * 0.014;
    pts.push(new THREE.Vector2(0.0172, z), new THREE.Vector2(0.019, z - 0.005), new THREE.Vector2(0.0172, z - 0.01));
  }
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts.reverse(), 18), dk);
  body.rotation.x = Math.PI / 2;
  const hd = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        [0.018, 0.04],
        [0.021, 0.055],
        [0.033, 0.095],
        [0.0345, 0.118],
        [0.031, 0.122],
        [0.029, 0.112],
      ].map(([r, z]) => new THREE.Vector2(r, z)),
      22,
    ),
    st,
  );
  hd.rotation.x = -Math.PI / 2;
  const lens = new THREE.MeshBasicMaterial({ color: 0x222018, toneMapped: false }),
    l = new THREE.Mesh(new THREE.CircleGeometry(0.029, 20), lens);
  l.position.z = -0.113;
  l.rotation.y = Math.PI;
  const sw = new THREE.Mesh(
    new THREE.BoxGeometry(0.011, 0.007, 0.026),
    new THREE.MeshStandardMaterial({ color: 0x9a1f18, roughness: 0.45 }),
  );
  sw.position.set(0, 0.02, -0.015);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0018, 6, 14), st);
  ring.position.set(0, 0, 0.112);
  g.add(body, hd, l, sw, ring);
  return { g, lens };
}

/** Andenken einer Zusatznacht: haengt an einer kurzen Kette am Ring der Lampe und schwingt mit. */
export function makeCharm(id: string, mat: THREE.Material): THREE.Group {
  const g = new THREE.Group(),
    geo = charmGeo(id);
  if (geo) g.add(new THREE.Mesh(geo, mat));
  return g;
}
const V1 = new THREE.Vector3(),
  V2 = new THREE.Vector3(),
  V3 = new THREE.Vector3(),
  P0 = new THREE.Vector3();
/** Miliz: ordnet jedem KI-Zustand eine Pose zu; Phase folgt der tatsaechlich gelaufenen Strecke. */
/** Arbeitskleidung der Zusatznaechte: Kittel, Weste, Dienstmuetze oder Kappe und ein Gegenstand in der Hand. */
function dressUp(c: Character, g: Exclude<Guise, 'militia'>): THREE.Object3D {
  const m = (col: number, rough = 0.8, metal = 0): THREE.MeshStandardMaterial =>
      c.keep(new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: metal })),
    mesh = (geo: THREE.BufferGeometry, mt: THREE.Material): THREE.Mesh => {
      const o = new THREE.Mesh(c.keep(geo), mt);
      o.castShadow = true;
      return o;
    },
    tool = new THREE.Group(),
    head = c.rig.bone('head'),
    cap = new THREE.Group();
  c.materials((q, k) => {
    if (k === 'cloth')
      if (g === 'porter') q.color.setRGB(6.2, 6, 5.4);
      else if (g === 'lineman') q.color.setRGB(3.4, 1.7, 0.7);
      else if (g === 'inspector') q.color.setRGB(0.7, 1.05, 2.1);
      // Oeffentliche Sicherheit der CSSR: gruengrauer Mantel; Ermittler: dunkler Zivilmantel; Werkschutz: blaugraue Jacke
      else if (g === 'police') q.color.setRGB(1.25, 1.75, 1.15);
      else if (g === 'tracker') q.color.setRGB(1.5, 1.25, 1);
      else if (g === 'guard') q.color.setRGB(0.75, 1, 1.45);
      // Gummierter Schutzanzug, abgewetzt, fast schwarz
      else if (g === 'unknown') {
        q.color.setRGB(0.42, 0.45, 0.38);
        q.roughness = 0.42;
      } else q.color.setRGB(1.6, 2.1, 1.5);
  });
  // Kopfbedeckung im Raum des Kopfknochens: Lage aus der Ruhehaltung
  head.updateWorldMatrix(true, false);
  const inv = head.matrixWorld.clone().invert(),
    top = new THREE.Vector3().setFromMatrixPosition(head.matrixWorld);
  if (g === 'inspector') {
    const navy = m(0x1a2338),
      red = m(0x9c2a1e);
    cap.add(
      mesh(new THREE.CylinderGeometry(0.125, 0.102, 0.05, 20), navy),
      mesh(new THREE.CylinderGeometry(0.104, 0.104, 0.045, 20).translate(0, -0.045, 0), red),
    );
    cap.add(mesh(new THREE.CylinderGeometry(0.11, 0.115, 0.012, 20, 1, false, -1.1, 2.2).translate(0, -0.068, 0.035), m(0x0c0c0e, 0.3)));
  } else if (g === 'overseer') {
    // Tjubeteika: schwarz mit weissem Muster
    cap.add(mesh(new THREE.CylinderGeometry(0.088, 0.103, 0.075, 4, 1).rotateY(0.785), m(0x131417)));
    for (let i = 0; i < 4; i++)
      cap.add(mesh(new THREE.BoxGeometry(0.03, 0.04, 0.006).translate(0, 0, 0.071).rotateY(i * 1.5708), m(0xd8d4c4)));
  } else if (g === 'police') {
    // Hohe Tellermuetze mit heller Paspel und rundem Abzeichen
    const grn = m(0x3a4632),
      pip = m(0xc9c2a4, 0.5);
    cap.add(
      mesh(new THREE.CylinderGeometry(0.142, 0.106, 0.062, 22).rotateX(-0.1), grn),
      mesh(new THREE.CylinderGeometry(0.143, 0.143, 0.006, 22).rotateX(-0.1).translate(0, 0.03, 0), pip),
      mesh(new THREE.CylinderGeometry(0.106, 0.106, 0.042, 22).translate(0, -0.05, 0), m(0x20261c)),
      mesh(new THREE.CylinderGeometry(0.118, 0.126, 0.012, 22, 1, false, -1.15, 2.3).translate(0, -0.074, 0.04), m(0x0b0b0c, 0.22)),
      mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.008, 14).rotateX(1.5).translate(0, -0.012, 0.118), m(0xc8a552, 0.3, 0.8)),
    );
  } else if (g === 'tracker') {
    // Hut und Kopfhoerer: Er hoert mit
    const felt = m(0x2b2622),
      dark = m(0x121214, 0.5);
    cap.add(
      mesh(new THREE.CylinderGeometry(0.088, 0.106, 0.1, 20), felt),
      mesh(new THREE.CylinderGeometry(0.165, 0.168, 0.01, 24).scale(1, 1, 1.12).translate(0, -0.05, 0), felt),
      mesh(new THREE.CylinderGeometry(0.1075, 0.1075, 0.022, 20).translate(0, -0.034, 0), dark),
      mesh(new THREE.TorusGeometry(0.108, 0.007, 6, 20, Math.PI).translate(0, -0.1, -0.005), dark),
    );
    for (const s of [-1, 1])
      cap.add(mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.026, 14).rotateZ(Math.PI / 2).translate(s * 0.104, -0.13, -0.005), dark));
  } else if (g === 'unknown') {
    // Kapuze und Gasmaske mit runden, undurchsichtigen Glaesern, Filterschlauch zur Brust
    const rub = m(0x15171a, 0.5),
      hood = m(0x23261f, 0.55),
      glass = m(0x020303, 0.08, 0.6),
      ring = m(0x5c5f60, 0.35, 0.8),
      can = m(0x3c4234, 0.5, 0.3);
    cap.add(
      mesh(new THREE.SphereGeometry(0.158, 20, 16).scale(1, 1.14, 1.12).translate(0, -0.1, -0.022), hood),
      mesh(new THREE.SphereGeometry(0.122, 20, 14).scale(1, 1.16, 0.86).translate(0, -0.13, 0.062), rub),
      mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.075, 14).rotateX(Math.PI / 2 - 0.34).translate(0, -0.215, 0.168), rub),
      mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.07, 16).rotateX(Math.PI / 2 - 0.34).translate(0, -0.236, 0.216), can),
      mesh(
        new THREE.TorusGeometry(0.165, 0.03, 8, 22)
          .rotateX(Math.PI / 2)
          .scale(1, 1.3, 1)
          .translate(0, -0.275, -0.01),
        hood,
      ),
    );
    for (const s of [-1, 1])
      cap.add(
        mesh(
          new THREE.CylinderGeometry(0.037, 0.037, 0.014, 18)
            .rotateX(Math.PI / 2)
            .rotateY(s * 0.34)
            .translate(s * 0.05, -0.092, 0.158),
          glass,
        ),
        mesh(new THREE.TorusGeometry(0.038, 0.0065, 8, 20).rotateY(s * 0.34).translate(s * 0.05, -0.092, 0.161), ring),
      );
  } else if (g === 'guard') {
    // Schirmmuetze des Werkschutzes, gruenes Band
    cap.add(
      mesh(new THREE.CylinderGeometry(0.128, 0.104, 0.05, 20), m(0x26303a)),
      mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.04, 20).translate(0, -0.044, 0), m(0x2f5a3c)),
      mesh(new THREE.CylinderGeometry(0.113, 0.12, 0.012, 20, 1, false, -1.1, 2.2).translate(0, -0.067, 0.036), m(0x0c0c0e, 0.3)),
    );
  } else if (g === 'lineman')
    cap.add(
      mesh(new THREE.SphereGeometry(0.115, 18, 8, 0, 6.3, 0, 1.5).scale(1, 0.95, 1.12), m(0xd7a52a, 0.45)),
      mesh(new THREE.CylinderGeometry(0.13, 0.135, 0.012, 20), m(0xc49322, 0.45)),
    );
  if (g !== 'porter') {
    cap.position.copy(top).add(new THREE.Vector3(0, g === 'lineman' ? 0.125 : 0.175, 0.012));
    cap.updateMatrix();
    cap.applyMatrix4(inv);
    head.add(cap);
  }
  if (g === 'porter') {
    const br = m(0xb59245, 0.35, 0.8);
    tool.add(mesh(new THREE.TorusGeometry(0.045, 0.004, 6, 20), br));
    for (let i = 0; i < 6; i++)
      tool.add(mesh(new THREE.BoxGeometry(0.012, 0.075, 0.004).translate(0, -0.08, 0).rotateZ((i - 2.5) * 0.24), br));
  } else if (g === 'inspector') {
    const st = m(0x9aa0a4, 0.3, 0.85);
    for (const s of [-1, 1])
      tool.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 7).rotateZ(s * 0.14).translate(s * 0.014, -0.02, 0), st));
    tool.add(mesh(new THREE.BoxGeometry(0.035, 0.05, 0.02).translate(0, 0.08, 0), st));
  } else if (g === 'lineman')
    tool.add(
      mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 8), m(0x8a8f92, 0.4, 0.7)),
      mesh(new THREE.TorusGeometry(0.035, 0.012, 6, 14, 4.6).translate(0, 0.19, 0), m(0x8a8f92, 0.4, 0.7)),
    );
  else if (g === 'tracker') {
    // Handpeiler: Kasten mit Ringantenne
    const bk = m(0x30332c, 0.6),
      cu = m(0xa8703a, 0.35, 0.8);
    tool.add(mesh(new THREE.BoxGeometry(0.11, 0.15, 0.055).translate(0, -0.06, 0), bk));
    tool.add(mesh(new THREE.TorusGeometry(0.1, 0.006, 6, 22).translate(0, 0.13, 0), cu));
  } else if (g === 'guard') {
    // Handlampe des Werkschutzes
    tool.add(mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.2, 10).translate(0, -0.03, 0), m(0x26282a, 0.5, 0.5)));
    tool.add(mesh(new THREE.CylinderGeometry(0.036, 0.024, 0.05, 12).translate(0, 0.095, 0), m(0x9aa0a4, 0.3, 0.8)));
  } else if (g === 'unknown') {
    // Alte Grubenlampe an einem Henkel
    const bk = m(0x1c1e1e, 0.6, 0.4);
    tool.add(mesh(new THREE.BoxGeometry(0.1, 0.15, 0.1).translate(0, -0.13, 0), bk));
    tool.add(mesh(new THREE.TorusGeometry(0.05, 0.006, 6, 18, Math.PI).translate(0, -0.05, 0), bk));
    tool.add(
      mesh(
        new THREE.CylinderGeometry(0.038, 0.038, 0.03, 16).rotateX(Math.PI / 2).translate(0, -0.13, 0.06),
        c.keep(new THREE.MeshBasicMaterial({ color: 0xffe0a8 })),
      ),
    );
  } else if (g === 'police') tool.add(mesh(new THREE.CylinderGeometry(0.013, 0.017, 0.46, 10).translate(0, 0.02, 0), m(0xd8d5c8, 0.5)));
  else tool.add(mesh(new THREE.CylinderGeometry(0.014, 0.018, 1.05, 8).translate(0, -0.3, 0), m(0x5b4024)));
  return tool;
}
export class MilitiaView {
  readonly knife = makeKnife();
  private reach = 0;
  private phase = 0;
  private y = 0;
  private hunch = 0;
  private slack = 0;
  private lean = 0;
  private v = 0;
  private bank = 0;
  private climb = 0;
  private py = 0;
  private wasYaw = 0;
  /** Was er statt des Messers traegt */ private tool: THREE.Object3D | null = null;
  constructor(
    readonly c: Character,
    guise: Guise = 'militia',
  ) {
    const h = c.rig.bone('hand_r');
    if (guise !== 'militia') {
      this.tool = dressUp(c, guise);
    }
    h.add(this.knife);
    this.knife.visible = false;
    c.root.visible = false;
    h.updateWorldMatrix(true, false);
    const f = c.rig.restPos('middle_01_r').clone().sub(c.rig.restPos('hand_r')).normalize(),
      w = c.rig.restPos('index_01_r').clone().sub(c.rig.restPos('pinky_01_r')).normalize();
    const inv = new THREE.Quaternion().setFromRotationMatrix(h.matrixWorld).invert();
    V1.copy(w).applyQuaternion(inv).normalize();
    this.knife.quaternion.setFromUnitVectors(V2.set(0, 1, 0), V1);
    this.knife.position.copy(f.applyQuaternion(inv).multiplyScalar(0.085));
    this.knife.position.addScaledVector(V1, 0.02);
    if (this.tool) {
      this.tool.quaternion.copy(this.knife.quaternion);
      this.tool.position.copy(this.knife.position);
      h.add(this.tool);
    }
  }
  /** Er spricht gerade: Lautstaerke 0 bis 1 */ mouth = 0;
  /** Am Boden: dieselben Haltungen wie bei gestuerzten Passanten, auf seine Zeit gestreckt */
  private lying(m: Militia): Civilian | null {
    const D = m.downed;
    if (!D || D.k !== 'fall') return null;
    const up = 1.5,
      rise = m.t > D.sec - up;
    Object.assign(this.prone, { act: rise ? 'rise' : 'down', actT: rise ? ((m.t - D.sec + up) / up) * 2.4 : m.t * 1.25, size: 1 });
    return this.prone;
  }
  private readonly prone = { act: 'down', actT: 0, size: 1, pose: 'stand' } as unknown as Civilian;
  /** `d` ist die Entfernung zur Kamera; negativ heisst, er kann gerade nicht im Bild sein. */
  update(dt: number, m: Militia, t: number, d = 0): void {
    const c = this.c,
      r = c.rig;
    c.root.visible = m.visible && !m.closed && d >= 0;
    if (!c.root.visible) {
      this.y = m.y;
      this.wasYaw = m.yaw;
      return;
    }
    c.detail(d);
    this.y = Math.abs(this.y - m.y) > 1 ? m.y : damp(this.y, m.y, 14, dt);
    c.root.position.set(m.x, this.y, m.z);
    c.root.rotation.set(0, m.yaw, 0, 'YXZ');
    const fallen = this.lying(m),
      L = m.pace;
    if (fallen) {
      const q = tilt(fallen);
      c.root.rotation.x = q.a;
      c.root.position.y += q.y;
    }
    this.phase = m.gait * Math.PI;
    const S = m.state,
      mood = m.mood,
      // Die ausgestreckten Haende gelten dem, den er sieht; verliert er ihn, laeuft er mit schwingenden Armen und suchendem Kopf
      chase = S === 'CHASE' && mood === 'chase',
      st = Math.sin(t * 0.9) * 0.02,
      acc = dt > 0 ? (m.speed - this.v) / dt : 0;
    this.v = m.speed;
    // Vorlage beim Antritt, Ruecklage beim Bremsen
    this.lean = damp(this.lean, Math.max(-0.16, Math.min(0.2, acc * 0.03)) + (m.speed > 2.8 ? 0.14 : 0.02), 7, dt);
    // Drehung des Koerpers gegen die Laufrichtung: der Oberkoerper kommt in Kurven etwas spaeter
    this.bank = damp(this.bank, dt > 0 ? Math.max(-1, Math.min(1, angDiff(this.wasYaw, m.yaw) / dt / 2.4)) : 0, 5, dt);
    this.wasYaw = m.yaw;
    const ds = Math.abs(m.speed) * dt;
    this.climb = damp(this.climb, ds > 0.004 ? clamp((m.y - this.py) / ds, -0.9, 0.9) : 0, 5, dt);
    this.py = m.y;
    locomotion(r, this.phase, m.speed, {
      stiff: chase || m.speed > 2.8 ? 0 : 0.55,
      lean: this.lean,
      step: L,
      bank: this.bank,
      climb: S === 'STUNNED' ? 0 : this.climb,
    });
    // Im Stand atmet er; nach einem Sprint schwer
    idle(r, t, 3, 1 - clamp(m.speed / 0.7, 0, 1), m.winded || S === 'STUNNED' ? 2.6 : 1);
    if (S === 'AMBUSH') {
      // Lugt um die Ecke
      r.rot('spine_01', 0.04, 0, 0.12 + st);
      r.rot('spine_03', 0.02, 0, 0.1);
    }
    // Suchen: vorgebeugt und wachsam. Aufgegeben: die Schultern sinken, der Blick geht zu Boden
    this.hunch = damp(this.hunch, mood === 'search' || mood === 'investigate' ? 1 : mood === 'lastKnown' ? 0.55 : 0, 4, dt);
    this.slack = damp(this.slack, mood === 'return' ? 1 : 0, 2.2, dt);
    if (this.hunch > 0.01 && S !== 'LOCKER_INVESTIGATE') {
      r.rot('spine_01', 0.1 * this.hunch, 0, 0);
      r.rot('spine_03', 0.07 * this.hunch, m.headYaw * 0.18 * this.hunch, 0);
      r.rot('neck_01', -0.12 * this.hunch, 0, 0);
    }
    if (this.slack > 0.01) {
      r.rot('spine_03', 0.13 * this.slack, 0, 0);
      r.rot('neck_01', 0.14 * this.slack, 0, 0);
      for (const [s, e] of [
        [1, 'l'],
        [-1, 'r'],
      ] as const)
        r.rot('clavicle_' + e, 0, 0, -0.1 * s * this.slack);
    }
    r.rot('neck_01', 0.06 + (chase ? -0.12 : 0), m.headYaw * 0.45, 0);
    r.rot('head', 0.05 + (chase ? -0.1 : 0), m.headYaw * 0.55, S === 'DISTANT_OBSERVE' || S === 'WATCH' ? 0.17 + st : 0.03);
    this.knife.visible = m.knife && !this.tool;
    c.morph('grin', (chase || S === 'ALERT' ? 0.75 : 0) * (1 - this.mouth * 0.7));
    c.morph('scream', this.mouth * 0.42);
    let k = 16;
    if (m.speed < 0.25)
      for (const [s, e] of [
        [1, 'l'],
        [-1, 'r'],
      ] as const) {
        r.aim('upperarm_' + e, s * 0.16, -1, -0.03 + st);
        r.aim('lowerarm_' + e, s * 0.05, -1, 0.1);
        r.aim('hand_' + e, 0, -1, 0.05);
        r.fingers(e, 0.18);
      }
    if (chase || S === 'LOCKER_INVESTIGATE') {
      const q = m.knife ? 0.42 : 0;
      if (m.knife) {
        r.aim('upperarm_r', -0.42, 0.1 + q * 0.3, 0.72);
        r.aim('lowerarm_r', -0.05, 0.92, 0.5 + Math.sin(this.phase) * 0.1);
        r.aim('hand_r', 0.1, 0.8, 0.7);
        r.fingers('r', 1.35);
      } else {
        r.aim('upperarm_r', -0.18, -0.35 + Math.sin(this.phase) * 0.12, 0.9);
        r.aim('lowerarm_r', 0.08, 0.0, 1);
        r.aim('hand_r', 0.1, -0.1, 1);
        r.fingers('r', 0.5, 1);
      }
      if (chase && m.speed > 2) {
        r.aim('upperarm_l', 0.2, -0.4 - Math.sin(this.phase) * 0.12, 0.88);
        r.aim('lowerarm_l', -0.05, 0.1, 1);
        r.aim('hand_l', -0.1, 0.05, 1);
        r.fingers('l', 0.55, 1);
      }
    }
    if (m.knob > 0 && S !== 'STUNNED') {
      // Tuer: Die linke Hand fasst die Klinke und drueckt das Blatt auf, die Schulter geht mit
      const a = smooth(0, 0.7, m.knob);
      r.aim('upperarm_l', 0.1 + 0.1 * (1 - a), -0.9 + 0.5 * a, 0.2 + 0.7 * a);
      r.aim('lowerarm_l', -0.12 * a, -0.6 + 0.62 * a, 0.5 + 0.5 * a);
      r.aim('hand_l', -0.1, -0.1 * a, 1);
      r.fingers('l', 0.35 + 0.75 * a);
      r.rot('spine_03', 0.05 * a, -0.16 * a);
    }
    const V = m.checking;
    if (V && m.speed < 0.4) {
      // Umsehen, stehen bleiben, greifen, aufreissen, hineinsehen
      const g = V.part === 'reach' ? smooth(0, 0.55, V.k) : V.part === 'open' ? 1 : 0,
        o = V.part === 'open' ? smooth(0, 0.18, V.k) * smooth(1, 0.82, V.k) : 0;
      r.aim('upperarm_r', -0.12 - 0.5 * o, -1 + 0.55 * g + 0.1 * o, 0.06 + 0.84 * g - 0.35 * o);
      r.aim('lowerarm_r', 0.02 - 0.55 * o, -0.95 + g, 0.15 + 0.9 * g - 0.3 * o);
      r.aim('hand_r', 0, -1 + g, 0.1 + 0.9 * g);
      r.fingers('r', 0.25 + 0.75 * g);
      r.aim('upperarm_l', 0.16, -1, 0.05 + 0.1 * o);
      r.aim('lowerarm_l', -0.05, -0.8, 0.45 + 0.2 * o);
      r.fingers('l', 0.45);
      // Er beugt sich vor und sucht den Innenraum ab
      r.rot('spine_01', 0.04 + 0.05 * g + 0.2 * o, 0);
      r.rot('spine_03', 0.02 + 0.12 * o, Math.sin(V.k * 7) * 0.14 * o);
      if (o > 0) r.rot('head', 0.16 * o, Math.sin(V.k * 9) * 0.4 * o);
      if (V.part !== 'reach') this.knife.visible = m.knife && !this.tool && V.part === 'open';
      k = V.part === 'open' ? 18 : 9;
    }
    if (m.exposed > 0.2 && S !== 'STUNNED') {
      // Das Licht trifft ihn: erst blinzelt er, dann reisst er den Arm hoch und dreht den Kopf weg
      const a = smooth(0.2, 0.55, m.exposed);
      r.rot('spine_03', -0.08 * a, 0.12 * a);
      r.rot('head', 0.1 * a, 0.45 * a, 0.08 * a);
      r.aim('upperarm_l', 0.4, -0.3 + 0.5 * a, 0.85);
      r.aim('lowerarm_l', -0.62 * a, 0.1 + 0.68 * a, 0.5 - 0.38 * a);
      r.aim('hand_l', -0.85 * a, 0.3 * a, 0.35);
      r.fingers('l', 0.15, 1);
      c.morph('scream', 0.25 * a);
    }
    if (m.rage > 0 && S !== 'STUNNED') {
      // Wut: Hand vom Gesicht, aufrichten, dann tief nach vorn, die Schultern breit, die Arme reissen mit
      const age = RAGE.time - m.rage,
        up = 1 - smooth(0, 0.35, age),
        a = smooth(0.15, 0.5, age) * smooth(0, 0.35, m.rage),
        w = Math.sin(this.phase);
      r.rot('spine_01', 0.2 * a - 0.1 * up, 0.12 * w * a);
      r.rot('spine_03', 0.1 * a, 0.18 * w * a);
      r.rot('head', -0.24 * a + 0.12 * up, 0.25 * up, Math.sin(age * 23) * 0.05 * a);
      if (m.speed > 1.2) {
        r.aim('upperarm_l', 0.42, -0.45 - w * 0.3, 0.4 - w * 0.6);
        r.aim('lowerarm_l', 0.05, 0.25 - w * 0.3, 0.9);
        r.fingers('l', 1.2);
        if (!m.knife) {
          r.aim('upperarm_r', -0.42, -0.45 + w * 0.3, 0.4 + w * 0.6);
          r.aim('lowerarm_r', -0.05, 0.25 + w * 0.3, 0.9);
          r.fingers('r', 1.2);
        }
      }
      c.morph('scream', Math.max(0.45 * a, 0.6 * smooth(0.05, 0.2, age) * smooth(0.9, 0.5, age)));
      k = 20;
    }
    if (S === 'ALERT') {
      r.rot('spine_03', -0.08, 0);
      r.rot('head', -0.12, m.headYaw * 0.55, -0.22 * smooth(0, 0.3, m.t));
    }
    if (fallen) {
      // Von der Schranktuer umgeworfen: liegt, stuetzt sich auf, kommt wieder hoch
      statePose(r, fallen, t, 0);
      c.morph('scream', 0.5 * Math.max(0, 1 - m.t / 0.9));
      c.morph('grin', 0);
      this.knife.visible = false;
      k = m.t < 0.8 ? 20 : 11;
    } else if (m.downed) {
      // Getroffen: knickt ein, faengt sich am Knie ab
      const D = m.downed,
        a = smooth(0, 0.16, m.t) * (1 - smooth(D.sec - 0.7, D.sec, m.t)),
        w = Math.sin(m.t * 13) * 0.1 * Math.max(0, 1 - m.t / 0.8);
      locomotion(r, 0.5, 0, { arms: false, crouch: 0.95 * a });
      r.rot('spine_01', 0.42 * a, 0.16 * a + w, 0.14 * a);
      r.rot('spine_03', 0.14 * a, 0);
      r.rot('head', -0.1 * a, 0.3 * w, 0.1 * a);
      r.aim('upperarm_r', -0.24, -0.8, 0.55 * a);
      r.aim('lowerarm_r', -0.1, -0.95, 0.35 * a);
      r.aim('upperarm_l', 0.3, -0.3, 0.8 * a);
      r.aim('lowerarm_l', -0.5 * a, 0.75 * a - 0.3, 0.3);
      r.aim('hand_l', -0.6, 0.6, 0);
      c.morph('scream', 0.4 * a);
      this.knife.visible = false;
      k = 18;
    } else if (m.heave) {
      // Hindernis: mit dem Stiefel zerschlagen oder mit beiden Armen hochwuchten
      const H = m.heave,
        u = H.t / H.sec;
      if (H.how === 'smash') {
        const q = (H.t * 1.35) % 1,
          up = smooth(0, 0.35, q) * (1 - smooth(0.4, 0.52, q)),
          hit = smooth(0.4, 0.5, q) * (1 - smooth(0.6, 0.95, q));
        r.rot('spine_01', -0.1 * up + 0.28 * hit, 0.1 * up);
        r.aim('thigh_r', -0.1, lerp(-1, 0.05, up) - 0.1 * hit, 1 * up + 0.5 * hit);
        r.aim('calf_r', -0.02, -1, -0.55 * up + 0.05);
        r.aim('upperarm_l', 0.6, -0.5 + 0.2 * up, 0.3);
        r.aim('lowerarm_l', 0.3, 0.1, 0.8);
        r.aim('upperarm_r', -0.6, -0.5 + 0.2 * up, 0.1);
        r.aim('lowerarm_r', -0.25, 0.1, 0.8);
        c.morph('scream', 0.35 * hit);
      } else {
        const s = Math.sin(H.t * 7) * 0.05,
          lift = smooth(0.25, 0.85, u);
        locomotion(r, 0.45, 0, { arms: false, crouch: 1 - 0.85 * lift });
        r.rot('spine_01', 0.62 - 0.5 * lift + s, 0);
        r.rot('head', -0.2, 0);
        for (const [q, e] of [
          [1, 'l'],
          [-1, 'r'],
        ] as const) {
          r.aim('upperarm_' + e, q * 0.22, -0.8 + 0.9 * lift, 0.75);
          r.aim('lowerarm_' + e, q * 0.02, -0.7 + 1.2 * lift, 0.75);
          r.aim('hand_' + e, 0, -0.3 + 1.1 * lift, 0.8);
          r.fingers(e, 1, 0.2);
        }
        c.morph('scream', 0.2);
      }
      this.knife.visible = false;
      k = 15;
    } else if (S === 'STUNNED') {
      // Erst wirft ihn das Licht zurueck, dann steht er gekruemmt da, beide Haende vor den Augen; zum Schluss sinken sie
      const a = Math.max(0, 1 - m.t / Math.max(1.2, m.stunTime * 0.92)),
        back = 1 - smooth(0.35, 1.1, m.t),
        up = 1 - smooth(m.stunTime - 0.55, m.stunTime, m.t),
        w = Math.sin(m.t * 19) * 0.05 * a;
      r.rot('spine_01', -0.3 * back + 0.14 * (1 - back) * up, w + Math.sin(m.t * 2.3) * 0.05 * up, Math.sin(m.t * 7) * 0.1 * back);
      r.rot('spine_03', -0.2 * back + 0.05 * (1 - back) * up, 0.2 * a);
      r.rot('neck_01', 0.05 * up, 0);
      r.rot('head', 0.12 * up, 0.42 * a, 0);
      for (const [s, e] of [
        [1, 'l'],
        [-1, 'r'],
      ] as const) {
        // Ellbogen vorn, Unterarme steil hoch, die Handflaechen quer vor den Augen
        r.aim('upperarm_' + e, s * 0.26, -0.3 + 0.12 * (1 - back) - 0.8 * (1 - up), 0.85 * up + 0.05);
        r.aim('lowerarm_' + e, -s * (0.34 + w), 0.92 * up - 0.4 * (1 - up), 0.06 + 0.12 * (1 - back) * up + 0.2 * (1 - up));
        r.aim('hand_' + e, -s * 0.9, 0.42 * up - 0.4 * (1 - up), -0.12);
        r.fingers(e, 0.22, 0.6);
      }
      c.morph('scream', a * 0.55);
      c.morph('grin', 0);
      this.knife.visible = false;
      k = 13;
    }
    if (m.scan > 0 && m.speed < 0.6) {
      // Er sieht sich um: Kopf und Schultern drehen, dazwischen beugt er sich vor
      const w = Math.sin(m.scan * 2.6),
        b = Math.max(0, Math.sin(m.scan * 1.7));
      r.rot('spine_02', 0.26 * b, w * 0.22);
      r.rot('head', 0.1 * b, w * 0.35);
    }
    if (m.over) {
      // Ueber die Kante: eine Hand abgestuetzt, Knie angezogen, Oberkoerper vorgebeugt
      const a = Math.sin(Math.PI * clamp(m.over.t / m.over.dur, 0, 1));
      locomotion(r, 0.8, 0.25 + 0.5 * (m.over.t / m.over.dur), { arms: false, crouch: 0.95 * a });
      r.rot('spine_01', 0.5 * a, 0);
      r.rot('head', -0.4 * a, 0);
      r.aim('upperarm_r', -0.3, -0.75, 0.55);
      r.aim('lowerarm_r', -0.05, -0.95, 0.2);
      r.aim('upperarm_l', 0.75, 0.1, 0.4);
      r.aim('lowerarm_l', 0.5, 0.2, 0.75);
      k = 16;
    }
    if (m.flinch > 0 && S !== 'STUNNED') {
      // Erster Treffer im Finale: er laeuft weiter, die flache Hand vor den Augen, den Kopf weggedreht
      const a = smooth(0, 0.22, m.flinch) * smooth(1.5, 1.32, m.flinch);
      r.rot('spine_03', -0.06 * a, 0.16 * a);
      r.rot('head', 0.2 * a, 0.62 * a, 0.1 * a);
      r.aim('upperarm_l', 0.42, 0.18, 0.85);
      r.aim('lowerarm_l', -0.62, 0.78, 0.1);
      r.aim('hand_l', -0.85, 0.32, 0.1);
      r.fingers('l', 0.12, 1);
      c.morph('scream', 0.4 * a);
    }
    if (m.gesture && m.speed < 0.6) {
      const G = m.gesture;
      if (G === 'kneel') {
        // Er geht in die Hocke und legt die Hand an den Abdruck
        locomotion(r, 0.4, 0, { arms: false, crouch: 1.05 });
        r.rot('spine_01', 0.5, 0.1);
        r.rot('neck_01', 0.2, 0);
        r.rot('head', 0.3, Math.sin(t * 1.1) * 0.25, 0);
        r.aim('upperarm_r', -0.1, -0.72, 0.7);
        r.aim('lowerarm_r', 0.05, -0.92, 0.4);
        r.aim('hand_r', 0, -0.7, 0.7);
        r.fingers('r', 0.15);
        r.aim('upperarm_l', 0.3, -0.6, 0.7);
        r.aim('lowerarm_l', -0.3, -0.2, 0.9);
        k = 7;
      } else if (G === 'point') {
        r.aim('upperarm_r', -0.12, 0.02, 1);
        r.aim('lowerarm_r', 0.03, 0.05, 1);
        r.aim('hand_r', 0, 0, 1);
        r.fingers('r', 0.35);
        k = 9;
      } else if (G === 'phone') {
        r.aim('upperarm_r', -0.4, -0.4, 0.5);
        r.aim('lowerarm_r', 0.3, 0.9, 0.12);
        r.aim('hand_r', 0.5, 0.6, 0);
        r.fingers('r', 1.1);
        r.rot('head', 0.1, 0.1, -0.2);
        k = 9;
      }
    }
    if ((S === 'LURK' || S === 'CLOSET') && m.lurk !== 'go') {
      if (m.lurk === 'wait') {
        // Halb abgewandt an der Wand, die Schultern hochgezogen
        r.rot('spine_01', 0.05, 0.1 + st);
        r.rot('neck_01', 0.14, -0.1);
        r.rot('head', 0.1 + Math.sin(t * 1.3) * 0.03, -0.2, 0.08);
      } else {
        // Er faehrt zusammen: Schultern hoch, Haende hoch, dann greift er vor
        const j = 1 - smooth(0, 0.55, m.t),
          g = smooth(0.4, 1, m.t);
        r.rot('spine_01', -0.16 * j + 0.1 * g, 0);
        r.rot('head', -0.12 * j, 0, 0.18 * j);
        for (const [s, e] of [
          [1, 'l'],
          [-1, 'r'],
        ] as const) {
          r.aim('upperarm_' + e, s * (0.5 - 0.2 * g), -0.3 + 0.3 * j, 0.75);
          r.aim('lowerarm_' + e, -s * 0.12, 0.7 * j + 0.1, 0.75);
          r.aim('hand_' + e, 0, 0.6 * j, 0.8);
          r.fingers(e, 0.2, 1);
        }
        c.morph('scream', 0.5 * j);
        c.morph('grin', 0.75 * g);
        k = 22;
      }
    }
    r.apply(dt, k);
    void this.reach;
    void V3;
  }
  /** Capture: Figur dringt in den Kamerabereich ein. u = 0..1 */
  capture(
    dt: number,
    u: number,
    cam: THREE.Vector3,
    fwd: THREE.Vector3,
    jitter: number,
    knife: boolean,
    how: CaptureVariant = 'front',
  ): void {
    const c = this.c,
      r = c.rig,
      k = smooth(0, 0.22, u),
      dist = 0.9 - k * 0.44 - smooth(0.3, 0.95, u) * 0.07 + jitter * 0.01;
    c.root.visible = true;
    c.setForm(0);
    V1.set(fwd.x, 0, fwd.z).normalize();
    const eye = 1.735;
    c.root.position.set(cam.x + V1.x * dist, cam.y - eye + 0.012 - (1 - k) * 0.1, cam.z + V1.z * dist);
    c.root.rotation.y = Math.atan2(-V1.x, -V1.z);
    locomotion(r, 0.4, 0, { arms: false });
    r.rot('spine_01', 0.1 * k, 0);
    r.rot('spine_03', 0.06, 0);
    r.rot('neck_01', -0.05, 0, 0.05);
    r.rot('head', 0.005 + Math.sin(u * 60) * 0.03, Math.sin(u * 47) * 0.05, 0.2 * k + Math.sin(u * 53) * 0.05);
    this.knife.visible = knife;
    if (knife) {
      r.aim('upperarm_r', -0.55, 0.35, 0.55);
      r.aim('lowerarm_r', 0.25, 0.85, 0.5);
      r.aim('hand_r', 0.3, 0.5, 0.85);
      r.fingers('r', 1.4);
    } else {
      r.aim('upperarm_r', -0.4, -0.28, 0.85);
      r.aim('lowerarm_r', 0.12, 0.25, 1);
      r.fingers('r', 0.55, 1.5);
    }
    r.aim('upperarm_l', 0.4, -0.3, 0.8);
    r.aim('lowerarm_l', -0.1, 0.2, 1);
    r.aim('hand_l', -0.2, 0.35, 1);
    r.fingers('l', 0.5, 1.6);
    if (how === 'stairs') {
      // Die behandschuhte Hand legt sich ueber das Bild
      const w = smooth(0.42, 0.62, u);
      r.aim('upperarm_l', 0.3 - w * 0.25, -0.2 + w * 0.12, 0.9);
      r.aim('lowerarm_l', -0.12 - w * 0.12, 0.2 + w * 0.12, 1);
      r.aim('hand_l', -0.25, 0.7, 0.7);
      r.fingers('l', 0.18, 1.3);
    }
    c.morph('scream', smooth(0.06, 0.24, u));
    c.morph('grin', 1 - smooth(0.06, 0.2, u));
    r.apply(dt, 30);
  }
  /** Griff von hinten: die Hand kommt ueber die Schulter ins Bild, bevor man herumgerissen wird. */
  grab(dt: number, k: number, cam: THREE.Camera): void {
    const c = this.c,
      r = c.rig;
    c.root.visible = true;
    c.setForm(0);
    V1.set(0, 0, -1).applyQuaternion(cam.quaternion).setY(0).normalize();
    c.root.position.set(cam.position.x - V1.x * 0.3, cam.position.y - 1.7, cam.position.z - V1.z * 0.3);
    c.root.rotation.y = Math.atan2(V1.x, V1.z);
    c.root.updateMatrixWorld(true);
    locomotion(r, 0.4, 0, { arms: false });
    r.rot('spine_01', 0.1, 0);
    r.current('upperarm_l', V2);
    // Zielpunkt im Bildraum: links unten, greift nach der Schulter und zieht dann zurueck
    V3.set(-0.23, -0.2 + 0.05 * k, -0.36 + 0.06 * k)
      .applyQuaternion(cam.quaternion)
      .add(cam.position);
    c.root.worldToLocal(V3);
    r.ik('upperarm_l', 'lowerarm_l', V2, V3, P0.set(0.7, 0.5, -0.1));
    r.aim('hand_l', -0.55, -0.35 - 0.3 * k, 0.75);
    r.fingers('l', 0.3 + 0.65 * k, 0.8);
    r.aim('upperarm_r', -0.2, -0.9, 0.3);
    r.apply(dt, 60);
  }
}
/** Spielerkoerper: gleiches Modell fuer Intro und Ego-Sicht. In der Ego-Sicht ist nur der Kopf verborgen. */
export class PlayerBody {
  readonly torch = makeTorch();
  private charmO: THREE.Group | null = null;
  private readonly charmM = partsMaterial();
  private swing = 0;
  /** Anhaenger wechseln; leer = keiner. */
  charm(id: string): void {
    this.charmO?.removeFromParent();
    this.charmO = id ? makeCharm(id, this.charmM) : null;
    if (!this.charmO) return;
    this.charmO.position.set(0, -0.011, 0.112);
    this.torch.g.add(this.charmO);
  }
  /** Haengt immer nach unten, egal wie die Lampe liegt, und pendelt beim Gehen. */
  dangle(t: number, speed: number): void {
    const o = this.charmO;
    if (!o) return;
    this.swing += (Math.min(1, speed / 3) - this.swing) * 0.05;
    this.torch.g.getWorldQuaternion(o.quaternion).invert();
    o.quaternion.multiply(
      new THREE.Quaternion().setFromEuler(
        new THREE.Euler(
          Math.sin(t * 7) * 0.35 * this.swing,
          t * 0.3 * 0 + Math.sin(t * 1.1) * 0.5,
          Math.sin(t * 5.3 + 1) * 0.25 * this.swing,
        ),
      ),
    );
  }
  private sh = new THREE.Vector3();
  private tgt = new THREE.Vector3();
  private pole = new THREE.Vector3();
  private q = new THREE.Quaternion();
  fp = true;
  constructor(readonly c: Character) {
    c.root.add(this.torch.g);
  }
  setFirstPerson(v: boolean): void {
    this.fp = v;
    this.c.showHead(!v);
    this.arms(!v);
  }
  /** In der Ich-Sicht zeichnet hands.ts die Arme; die des Koerpers verschwinden in den Schultern. Der Spiegel zeigt sie wieder. */
  arms(v: boolean): void {
    for (const e of ['l', 'r']) this.c.rig.bone('upperarm_' + e).scale.setScalar(v ? 1 : 0.0001);
    this.torch.g.visible = v;
  }
  update(
    dt: number,
    p: { x: number; y: number; z: number; yaw: number; pitch: number; bob: number; speed: number; crouch: number; sprinting: boolean },
    o: { lightOn: boolean; hidden: boolean; t: number },
  ): void {
    const c = this.c,
      r = c.rig;
    c.root.visible = !o.hidden;
    this.torch.g.visible = !o.hidden && !this.fp;
    if (o.hidden) return;
    const off = this.fp ? 0.17 + p.crouch * 0.1 + Math.max(0, -p.pitch) * 0.09 : 0;
    c.root.position.set(p.x + Math.sin(p.yaw) * off, p.y, p.z + Math.cos(p.yaw) * off);
    c.root.rotation.y = p.yaw + Math.PI;
    c.root.updateMatrixWorld(true);
    locomotion(r, p.bob, p.speed, { crouch: p.crouch });
    if (!this.fp) idle(r, o.t, 5, 1 - clamp(p.speed / 0.7, 0, 1));
    if (!this.fp) {
      r.rot('head', -0.04, Math.sin(o.t * 0.7) * 0.2, 0);
      r.rot('neck_01', 0.02);
    }
    // Die Haende der Ich-Sicht sind eigene Modelle (hands.ts); hier geht es um den Koerper von aussen
    if (!this.fp) {
      r.current('upperarm_r', this.sh);
      this.tgt.set(-0.24, 1.08, 0.36);
      this.pole.set(-0.5, -0.8, -0.3);
      r.ik('upperarm_r', 'lowerarm_r', this.sh, this.tgt, this.pole);
      r.aim('hand_r', 0.1, -0.08, 1);
    }
    r.fingers('r', 1.15, 0, 1.2);
    r.apply(dt, 30);
    if (this.fp) return;
    const h = r.bone('hand_r'),
      m = r.bone('middle_01_r');
    h.updateWorldMatrix(true, true);
    V1.setFromMatrixPosition(h.matrixWorld);
    V2.setFromMatrixPosition(m.matrixWorld);
    V1.lerp(V2, 0.82);
    V1.y -= 0.02;
    this.q.setFromEuler(new THREE.Euler(-0.06, p.yaw, 0, 'YXZ'));
    c.root.worldToLocal(V1);
    this.torch.g.position.copy(V1);
    this.torch.g.quaternion.copy(c.root.quaternion).invert().multiply(this.q);
    this.torch.lens.color.set(o.lightOn ? 0xfff0cc : 0x1c1a14).multiplyScalar(o.lightOn ? 3 : 1);
  }
  lens(out: THREE.Vector3): THREE.Vector3 {
    this.torch.g.updateWorldMatrix(true, false);
    return out.set(0, 0, -0.13).applyMatrix4(this.torch.g.matrixWorld);
  }
}
