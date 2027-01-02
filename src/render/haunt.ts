import * as THREE from 'three';
import type { BuiltLevel } from '../levels/types';
import type { GameSession } from '../gameplay/session';
import type { Civilian } from '../gameplay/civilians';
import type { HorrorEvent } from '../gameplay/horror';
import { idle, locomotion } from '../animations/rig';
import { damp, lerp, smooth, clamp } from '../engine/math';
import type { Friend } from '../gameplay/friend';
import { HIT_TIME } from '../enemies/phantom';
import type { Assets } from './assets';
import type { Quality } from './quality';
import { patch, type Shared } from './material';
import { Character, type CharName } from './characters';
import type { LevelView } from './levelview';
import { dressAgent, StateProps, statePose, tilt } from './stateview';
import { WatchView } from './watchview';
import { EverydayView } from './everydayview';
import { ToolBox } from './tools16';
import { carryPose, workPose } from './workpose';
import type { Tool } from '../story/everyday';
import { assign } from './slots';

export const canvas = (w: number, h: number): HTMLCanvasElement => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
const V = new THREE.Vector3(),
  W = new THREE.Vector3(),
  H = new THREE.Vector3(),
  M = new THREE.Matrix4();

/** Atemwolken und Dampf: ein Instanzpuffer, Bewegung vollstaendig in der Grafikkarte. */
export class Puffs {
  readonly obj: THREE.Mesh;
  private g: THREE.InstancedBufferGeometry;
  private a: THREE.InstancedBufferAttribute;
  private b: THREE.InstancedBufferAttribute;
  private n = 0;
  private m: THREE.ShaderMaterial;
  constructor(
    S: Shared,
    private cap: number,
  ) {
    const p = new THREE.PlaneGeometry(1, 1);
    this.g = new THREE.InstancedBufferGeometry();
    this.g.index = p.index;
    this.g.setAttribute('position', p.attributes.position);
    this.g.setAttribute('uv', p.attributes.uv);
    // a: Ort + Startzeit, b: Drift + Groesse (negativ = Dampf, langlebig)
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4).fill(-999), 4);
    this.b = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    this.a.setUsage(THREE.DynamicDrawUsage);
    this.b.setUsage(THREE.DynamicDrawUsage);
    this.g.setAttribute('a', this.a);
    this.g.setAttribute('b', this.b);
    this.m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: S.uTime, uFogC: S.uFogC, uFogD: S.uFogD },
      vertexShader:
        'attribute vec4 a, b; varying vec2 u; varying float k; uniform float uTime, uFogD; void main(){ u = uv; float st = step(b.w, 0.0), life = mix(1.7, 3.6, st), t = clamp((uTime - a.w) / life, 0.0, 1.0); float s = abs(b.w) * mix(0.35, 1.5 + st * 0.8, sqrt(t)); vec3 p = a.xyz + b.xyz * (1.0 - exp(-t * 2.2)) + vec3(0.0, t * (0.16 + st * 1.1), 0.0); vec4 mv = viewMatrix * vec4(p, 1.0); float d = -mv.z; k = smoothstep(0.0, 0.14, t) * (1.0 - t) * (1.0 - t) * smoothstep(0.25, 1.1, d) * exp(-d * uFogD * 1.2) * mix(0.34, 0.30, st) * step(0.001, 1.0 - t); float r = a.x * 9.0 + t * 0.9; vec2 q = mat2(cos(r), -sin(r), sin(r), cos(r)) * position.xy; mv.xy += q * s; gl_Position = projectionMatrix * mv; }',
      fragmentShader:
        'varying vec2 u; varying float k; uniform vec3 uFogC; float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); } void main(){ float r = length(u - 0.5) * 2.0; float w = (1.0 - smoothstep(0.15, 1.0, r)) * (0.45 + 0.75 * n(u * 5.0 + k * 3.0)); gl_FragColor = vec4(uFogC * 1.9 + vec3(0.075, 0.08, 0.088), clamp(w * k, 0.0, 1.0)); }',
    });
    this.obj = new THREE.Mesh(this.g, this.m);
    this.obj.frustumCulled = false;
    this.obj.renderOrder = 5;
    this.g.instanceCount = cap;
  }
  emit(t: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number): void {
    const i = this.n++ % this.cap;
    this.a.setXYZW(i, x, y, z, t);
    this.b.setXYZW(i, vx, vy, vz, size);
    this.a.needsUpdate = this.b.needsUpdate = true;
  }
  dispose(): void {
    this.g.dispose();
    this.m.dispose();
  }
}

/** Dunkler, sich aufloesender Koerper: Raender und Saum gehen in Nebel ueber. */
function shade(c: Character, S: Shared, base: number, eye: number): { value: number } {
  const u = { value: 0 };
  c.materials((m, kind) => {
    m.transparent = true;
    m.depthWrite = true;
    m.color.setScalar(kind === 'cloth' ? base : kind === 'skin' ? 0.52 : 1);
    if (kind === 'skin') m.color.setRGB(0.15, 0.172, 0.185);
    if (kind === 'teeth') m.color.setScalar(0.02);
    if (kind === 'eye') {
      m.color.setScalar(0.45);
      m.emissive.setRGB(0.55, 0.68, 0.72);
      m.emissiveIntensity = eye;
      m.roughness = 0.15;
    }
    patch(m, S, { snow: 0, fogK: kind === 'eye' ? 0.45 : 0.9 });
    const f = m.onBeforeCompile,
      soft = kind === 'cloth';
    m.onBeforeCompile = (sh, r) => {
      f.call(m, sh, r);
      sh.uniforms.uBody = u;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uBody;')
        .replace(
          '#include <dithering_fragment>',
          `#include <dithering_fragment>\n { float vz = abs(dot(normalize(vNormal), normalize(vViewPosition))); float wsp = vn(vWp.xz * 5.0 + vWp.y * 3.0) * 0.6 + vn(vWp.xy * 11.0) * 0.4; float al = ${soft ? 'smoothstep(0.02, 0.42, vz + (wsp - 0.5) * 0.34) * smoothstep(0.0, 1.1, vWp.y - uFogH + 0.05 + (wsp - 0.5) * 0.5)' : '1.0'}; gl_FragColor.a = clamp(al * smoothstep(wsp * 0.75, wsp * 0.75 + 0.25, uBody), 0.0, 1.0); }`,
        );
    };
    const key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => key + 'ghost' + kind;
  });
  return u;
}

/** So weit oeffnet sich der Mund beim lautesten Laut (1 waere ein Schrei) */
const TALK = 0.36;
/** Abstand des Gesichts beim Aufprall: fuellt rund vier Fuenftel des Bildes und bleibt vor der nahen Schnittebene. */
const FACE_DIST = 0.235;
class GhostView {
  private body: { value: number };
  private lift = 0;
  private face = new THREE.Object3D();
  constructor(
    readonly c: Character,
    S: Shared,
  ) {
    this.body = shade(c, S, 0.85, 0.2);
    // Bezugspunkt zwischen Augen und Mund, am Kopfknochen befestigt
    const h = c.rig.bone('head');
    c.root.updateMatrixWorld(true);
    this.face.position.copy(
      h.worldToLocal(
        c.rig
          .restPos('head')
          .clone()
          .add(V.set(0, 0.0, 0.1))
          .applyMatrix4(c.root.matrixWorld),
      ),
    );
    h.add(this.face);
    c.root.visible = false;
    c.root.renderOrder = 4;
  }
  update(dt: number, s: GameSession, t: number, cam: THREE.PerspectiveCamera, scare: number): void {
    const G = s.ghost,
      c = this.c,
      r = c.rig;
    c.root.visible = G.active;
    if (!G.active) {
      this.body.value = 0;
      this.lift = 0;
      return;
    }
    this.body.value = G.body;
    this.lift = damp(this.lift, G.lift, G.state === 'SNAP' ? 48 : 7, dt);
    const rush = G.state === 'RUSH',
      hit = G.state === 'HIT',
      L = this.lift,
      snap = G.state === 'SNAP',
      tw = Math.sin(t * 37) * (snap ? 0.09 : G.state === 'NOTICE' ? 0.03 * L : 0),
      // Greifen: die Arme schlagen abwechselnd nach vorn, der Kopf stoesst mit
      gr = rush ? Math.sin(G.t * 26) : 0;
    if (hit) {
      // Kommt aus der Hoehe herab, bis das Gesicht das Bild fuellt
      V.set(0, 0, -1).applyQuaternion(cam.quaternion);
      W.set(V.x, 0, V.z).normalize();
      c.root.position.set(cam.position.x + W.x, cam.position.y - 2, cam.position.z + W.z);
      c.root.rotation.y = Math.atan2(-W.x, -W.z);
    } else if (G.state === 'LOOM') {
      // Im Schrank: gebueckt unter dem Blech, das Gesicht schiebt sich ins Licht
      const k = smooth(0, 0.5, G.t);
      c.root.position.set(G.x + Math.sin(G.yaw) * 0.16 * k, G.y - 0.34 + 0.04 * k, G.z + Math.cos(G.yaw) * 0.16 * k);
      c.root.rotation.y = G.yaw;
    } else {
      const sway = Math.sin(t * 0.6) * 0.02;
      c.root.position.set(G.x + sway, G.y - (1 - G.body) * 0.15, G.z);
      c.root.rotation.y = G.yaw;
    }
    // Gleitet: die Beine bleiben unter dem Mantel still
    locomotion(r, rush ? G.t * 24 : 0, rush ? 2.6 : 0, { arms: false });
    const f = rush || hit ? 1 : 0;
    r.rot('spine_01', 0.08 + f * 0.26, 0);
    r.rot('spine_03', 0.16 * (1 - L) + f * 0.12, 0);
    r.rot('neck_01', 0.42 * (1 - L) - f * (0.3 + gr * 0.14), 0, 0.16 + tw + gr * 0.12);
    r.rot(
      'head',
      0.42 * (1 - L) - f * 0.16 + (hit ? Math.sin(t * 51) * 0.05 * scare : 0),
      Math.sin(t * 0.31) * 0.08 * (1 - L),
      0.42 - f * 0.22 + tw,
    );
    for (const [q, e] of [
      [1, 'l'],
      [-1, 'r'],
    ] as const) {
      const w = Math.sin(t * 0.8 + q) * 0.03;
      if (f) {
        r.aim('upperarm_' + e, q * 0.34, -0.12 + w + gr * q * 0.3, 0.9);
        r.aim('lowerarm_' + e, q * (hit ? -0.12 : 0.1), 0.16 + gr * q * 0.42, 1);
        r.aim('hand_' + e, q * (hit ? -0.3 : 0), 0.24, 1);
        r.fingers(e, 0.35 + (rush ? 0.3 * Math.max(0, gr * q) : 0), 1.2);
      } else {
        r.aim('upperarm_' + e, q * 0.1, -1, 0.05 + w);
        r.aim('lowerarm_' + e, q * 0.02, -1, 0.12 + L * 0.12);
        r.aim('hand_' + e, 0, -1, 0.16);
        r.fingers(e, 0.22 + 0.5 * L);
      }
    }
    c.morph('scream', f ? smooth(0, 0.16, hit ? G.t + 0.2 : G.t) : snap ? 0.3 : 0.12 * L);
    r.apply(dt, f || snap ? 40 : 9);
    if (hit) {
      // Am Kopfknochen ausrichten: das Gesicht sitzt unabhaengig von der Pose genau vor der Kamera
      const k = smooth(0, 0.07, G.t),
        d = lerp(0.5, FACE_DIST, k) - smooth(0.07, HIT_TIME, G.t) * 0.015;
      c.root.updateMatrixWorld(true);
      H.setFromMatrixPosition(this.face.matrixWorld);
      V.set(0, 0, -1).applyQuaternion(cam.quaternion);
      c.root.position.x += cam.position.x + V.x * d - H.x;
      c.root.position.y += cam.position.y + V.y * d - 0.004 + (1 - k) * 0.1 - H.y;
      c.root.position.z += cam.position.z + V.z * d - H.z;
      c.root.updateMatrixWorld(true);
    }
  }
}

/** Geste Mischas, 0..1 eingeblendet; `act` bestimmt die Schlusshandlung. */
type Act = 'gate' | 'wave' | 'lantern' | 'point' | 'door' | 'nod';
class FriendView {
  private phase = 0;
  private x = 0;
  private z = 0;
  private wave = 0;
  private actK = 0;
  private climb = 0;
  private y = 0;
  private lantern = new THREE.Group();
  private v = 0;
  private glow: THREE.MeshBasicMaterial;
  private res: { dispose(): void }[] = [];
  constructor(readonly c: Character) {
    const fr = new THREE.MeshStandardMaterial({ color: 0x2c2a26, metalness: 0.7, roughness: 0.5 });
    this.glow = new THREE.MeshBasicMaterial({ color: 0xffc070, toneMapped: false });
    const a = new THREE.CylinderGeometry(0.055, 0.06, 0.03, 10),
      b = new THREE.CylinderGeometry(0.042, 0.042, 0.11, 10),
      d = new THREE.TorusGeometry(0.06, 0.005, 5, 16);
    for (const [g, m, y] of [
      [a, fr, 0],
      [b, this.glow, 0.07],
      [a, fr, 0.14],
      [d, fr, 0.2],
    ] as const) {
      const o = new THREE.Mesh(g, m);
      o.position.y = y - 0.24;
      this.lantern.add(o);
    }
    this.res.push(fr, this.glow, a, b, d);
    c.root.add(this.lantern);
    this.lantern.visible = false;
  }
  update(dt: number, t: number, f: Friend, act: Act | null, talking: boolean): void {
    const c = this.c,
      r = c.rig,
      v = dt > 0 ? Math.min(3, Math.hypot(f.x - this.x, f.z - this.z) / dt) : 0;
    if (this.x === 0 && this.z === 0) this.phase = 0;
    else this.phase += (Math.min(0.3, Math.hypot(f.x - this.x, f.z - this.z)) / (0.75 + clamp((v - 2.2) / 2.2, 0, 1) * 0.62)) * Math.PI;
    this.x = f.x;
    this.z = f.z;
    // Im Schrank versteckt oder nicht mit an Bord
    c.root.visible = !f.inside && !(act && f.absent);
    // Liegt reglos auf der Seite; mehr zeigt das Spiel nicht
    const fa = f.fall * f.fall;
    c.root.position.set(f.x, f.y + 0.16 * fa, f.z);
    c.root.rotation.set(-1.5 * fa, f.yaw, 0, 'YXZ');
    const sw = Math.sin(t * 0.85) * 0.02;
    this.v = damp(this.v, v > 0.15 ? Math.min(v, 5) : 0, 12, dt);
    const u = this.v;
    const ds = v * dt;
    this.climb = damp(this.climb, ds > 0.004 ? clamp((f.y - this.y) / ds, -0.9, 0.9) : 0, 5, dt);
    this.y = f.y;
    locomotion(r, this.phase, u, { lean: 0.04, step: 0.75 + clamp((u - 2.2) / 2.2, 0, 1) * 0.62, crouch: f.duck * 0.8, climb: this.climb });
    if (fa < 0.05) idle(r, t, 11, 1 - clamp(u / 0.6, 0, 1), 1.1);
    r.rot('neck_01', 0.06, f.head * 0.4, 0);
    r.rot(
      'head',
      0.05 + (act === 'nod' ? Math.max(0, Math.sin(t * 5)) * 0.22 : 0) + (talking ? Math.sin(t * 3.1) * 0.04 : 0),
      f.head * 0.6,
      sw,
    );
    // Haende in den Jackentaschen, Gewicht von einem Bein aufs andere
    if (u <= 0.4) {
      for (const [k, e] of [
        [1, 'l'],
        [-1, 'r'],
      ] as const) {
        r.aim('upperarm_' + e, k * 0.36, -0.95, -0.14);
        r.aim('lowerarm_' + e, -k * 0.34, -0.72, 0.62);
        r.aim('hand_' + e, -k * 0.5, -0.6, 0.55);
        r.fingers(e, 0.9);
      }
      r.rot('spine_01', 0.03, 0, Math.sin(t * 0.55) * 0.035);
    }
    this.wave = damp(this.wave, f.wave > 0 || act === 'wave' ? 1 : 0, 8, dt);
    this.actK = damp(this.actK, act ? 1 : 0, 4, dt);
    const w = this.wave,
      k = this.actK;
    if (w > 0.03 && act !== 'lantern' && act !== 'gate' && act !== 'door') {
      // Seine Handbewegung: kurzes Winken aus dem Handgelenk, zwei Finger voran
      const q = Math.sin(t * 10.5);
      r.aim('upperarm_r', lerp(-0.36, -0.62, w), lerp(-0.95, 0.12, w), lerp(-0.14, 0.42, w));
      r.aim('lowerarm_r', lerp(0.34, -0.22 + q * 0.22, w), lerp(-0.72, 0.95, w), lerp(0.62, 0.24, w));
      r.aim('hand_r', q * 0.4, 0.9, 0.2);
      r.fingers('r', 0.12 + 0.1 * q, 0.6);
    }
    if (act === 'gate' || act === 'door') {
      const p = Math.sin(Math.min(1, t * 0.4) * Math.PI) * 0.1;
      for (const [s, e] of [
        [1, 'l'],
        [-1, 'r'],
      ] as const) {
        r.aim('upperarm_' + e, s * 0.16, -0.18, 0.95 + p);
        r.aim('lowerarm_' + e, s * 0.02, 0.06, 1);
        r.aim('hand_' + e, 0, 0.5, 0.8);
        r.fingers(e, 0.25);
      }
      r.rot('spine_01', 0.24 * k, 0);
    } else if (act === 'point') {
      r.aim('upperarm_l', 0.7, -0.05, 0.6);
      r.aim('lowerarm_l', 0.75, 0.05, 0.6);
      r.aim('hand_l', 0.75, 0.02, 0.6);
      r.fingers('l', 0.12);
    }
    const lit = act === 'lantern';
    this.lantern.visible = lit;
    if (lit) {
      r.aim('upperarm_r', -0.42, 0.34 * k, 0.72);
      r.aim('lowerarm_r', -0.2, 0.75 * k, 0.6);
      r.aim('hand_r', 0, 0.2, 0.9);
      r.fingers('r', 1.3);
    }
    r.apply(dt, 11);
    if (lit) {
      r.current('hand_r', H);
      this.lantern.position.copy(H);
      this.lantern.rotation.z = Math.sin(t * 2.2) * 0.12;
      this.glow.color.setRGB(3.2 + Math.sin(t * 13) * 0.3, 1.9, 0.8);
    }
  }
  get light(): THREE.Object3D | null {
    return this.lantern.visible ? this.lantern : null;
  }
  dispose(): void {
    this.res.forEach((q) => q.dispose());
    this.c.dispose();
  }
}
/** Einkaufsnetz (Awosska) mit Milchflasche und Brot. */
function makeBag(own: (o: { dispose(): void }) => void): THREE.Group {
  const g = new THREE.Group(),
    net = new THREE.MeshStandardMaterial({ color: 0x9a8a64, roughness: 0.95, wireframe: true }),
    milk = new THREE.MeshStandardMaterial({ color: 0xd6d4cc, roughness: 0.35 }),
    bread = new THREE.MeshStandardMaterial({ color: 0x6a4526, roughness: 0.9 }),
    a = new THREE.SphereGeometry(0.13, 9, 7),
    b = new THREE.CylinderGeometry(0.036, 0.04, 0.2, 9),
    c = new THREE.BoxGeometry(0.1, 0.11, 0.2),
    n = new THREE.Mesh(a, net),
    m = new THREE.Mesh(b, milk),
    q = new THREE.Mesh(c, bread);
  n.scale.set(0.85, 1.3, 1.1);
  n.position.y = -0.26;
  m.position.set(0.02, -0.25, 0.05);
  q.position.set(-0.01, -0.28, -0.04);
  g.add(n, m, q);
  [net, milk, bread, a, b, c].forEach(own);
  return g;
}
interface Slot {
  bag: THREE.Group;
  c: Character;
  name: CharName;
  id: number;
  phase: number;
  walked: number;
  broom: THREE.Group;
  tick: number;
  breath: number;
  acc: number;
  props: StateProps;
  /** Aktentasche des Ermittlers */ case: THREE.Object3D | null;
  /** Ruck des Spielers im Griff */ strain: number;
  /** Steigung des Wegs und Beschleunigung, geglaettet */ climb: number;
  y: number;
  v: number;
  lean: number;
  /** Uebergang vom Gehen ins Stehen */ rest: number;
  /** Werkzeug in der Hand */ tool: { k: Tool; m: THREE.Mesh } | null;
}
/** Glimmende Papirossa und Besen: kleine Requisiten der Bewohner. */
function makeBroom(own: (o: { dispose(): void }) => void): THREE.Group {
  const g = new THREE.Group(),
    w = new THREE.MeshStandardMaterial({ color: 0x4a3a28, roughness: 0.9 }),
    tw = new THREE.MeshStandardMaterial({ color: 0x3a2d1c, roughness: 1 }),
    a = new THREE.CylinderGeometry(0.014, 0.016, 1.25, 6),
    b = new THREE.ConeGeometry(0.13, 0.55, 9, 1, true),
    st = new THREE.Mesh(a, w),
    br = new THREE.Mesh(b, tw);
  br.position.y = -0.86;
  g.add(st, br);
  [w, tw, a, b].forEach(own);
  return g;
}

/** Alles, was die Regie sichtbar macht: Geist, Schatten, Bewohner, Atem, Dampf, Fenster, zweite Spur. */
export class HauntView {
  readonly root = new THREE.Group();
  ghost!: GhostView;
  friend!: FriendView;
  private shadow!: {
    c: Character;
    body: { value: number };
    t: number;
    dur: number;
    x: number;
    y: number;
    z: number;
    dx: number;
    dz: number;
    ph: number;
  };
  private slots: Slot[] = [];
  private puffs: Puffs;
  readonly watch: WatchView;
  readonly life: EverydayView;
  private tools = new ToolBox();
  private sil: { m: THREE.Mesh; t: number; dur: number; gaze: number; ref?: number; stay?: boolean }[] = [];
  private blobs: THREE.InstancedMesh;
  private res: { dispose(): void }[] = [];
  private steamT: number[] = [];
  private foeBreath = 1;
  /** Schatten im Eingang eines Zimmers, in dem er wartet */ private omen!: THREE.Mesh;
  private omenK = 0;
  private prints = 0;
  private printN = 0;
  private frame = 0;
  private fr = new THREE.Frustum();
  private sp = new THREE.Sphere(new THREE.Vector3(), 1.3);
  constructor(
    private L: BuiltLevel,
    private lv: LevelView,
    private q: Quality,
  ) {
    this.puffs = new Puffs(lv.shared, q.particles > 5000 ? 150 : 80);
    this.root.add(this.puffs.obj);
    this.watch = new WatchView(L, lv);
    this.life = new EverydayView(L, lv.shared);
    this.root.add(this.life.root);
    this.root.add(this.watch.root);
    // Silhouette hinter der Gardine
    const cv = canvas(96, 128),
      g = cv.getContext('2d')!;
    g.filter = 'blur(2px)';
    g.fillStyle = '#fff';
    g.beginPath();
    g.ellipse(48, 42, 15, 20, 0, 0, 7);
    g.fill();
    g.beginPath();
    g.moveTo(8, 128);
    g.bezierCurveTo(10, 78, 34, 74, 41, 66);
    g.lineTo(55, 66);
    g.bezierCurveTo(62, 74, 86, 78, 88, 128);
    g.fill();
    const tx = new THREE.CanvasTexture(cv),
      pg = new THREE.PlaneGeometry(1, 1);
    this.res.push(tx, pg);
    for (let i = 0; i < 2; i++) {
      const m = new THREE.MeshBasicMaterial({
          color: 0x060403,
          alphaMap: tx,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -4,
          polygonOffsetUnits: -4,
        }),
        o = new THREE.Mesh(pg, m);
      this.res.push(m);
      o.visible = false;
      this.root.add(o);
      this.sil.push({ m: o, t: 0, dur: 0, gaze: 0 });
    }
    {
      const m = new THREE.MeshBasicMaterial({
        color: 0x020304,
        alphaMap: tx,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -5,
        polygonOffsetUnits: -5,
      });
      this.omen = new THREE.Mesh(pg, m);
      this.omen.visible = false;
      this.omen.rotation.order = 'YXZ';
      this.res.push(m);
      this.root.add(this.omen);
      const n = m.clone();
      this.flat = new THREE.Mesh(pg, n);
      this.flat.visible = false;
      this.flat.rotation.order = 'YXZ';
      this.res.push(n);
      this.root.add(this.flat);
    }
    // Weiche Kontaktschatten; der Mondschatten der Welt wird nur beim Gehen erneuert und passt nicht zu Laufenden
    const bt = canvas(64, 64),
      bg = bt.getContext('2d')!,
      gr = bg.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,.62)');
    gr.addColorStop(0.5, 'rgba(0,0,0,.3)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    bg.fillStyle = gr;
    bg.fillRect(0, 0, 64, 64);
    const btx = new THREE.CanvasTexture(bt),
      bp = new THREE.PlaneGeometry(1.15, 0.95).rotateX(-Math.PI / 2),
      bm = new THREE.MeshBasicMaterial({
        map: btx,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      });
    this.blobs = new THREE.InstancedMesh(bp, bm, 18);
    this.blobs.count = 0;
    this.blobs.frustumCulled = false;
    this.blobs.renderOrder = 2;
    this.root.add(this.blobs);
    this.res.push(btx, bp, bm, { dispose: () => this.blobs.dispose() });
  }
  async load(A: Assets): Promise<void> {
    const S = this.lv.shared,
      many = Math.ceil(5 * (this.L.def.civil ?? 0.8)) > 2,
      // Beim Buswechsel sind bis zu sechs Pendler zusaetzlich unterwegs
      crowd: CharName[] = this.L.def.night.crowd || this.L.def.night.busy ? ['man', 'woman', 'miner_npc', 'man', 'worker'] : [],
      names: CharName[] = [
        ...(many
          ? (['man', 'woman', 'worker', 'miner_npc', 'man', 'woman', 'worker', 'woman', 'man'] as const)
          : (['man', 'woman', 'worker', 'man', 'woman'] as const)),
        ...crowd,
        // Der Doppelgaenger; verdeckt kostet er nichts
        'misha',
      ],
      // Ermittler: hoechstens drei zugleich (bureau.ts)
      staff: CharName[] = ['agent', 'agent', 'agent'],
      [gh, sh, fr, ...cs] = await Promise.all([
        Character.load(A, 'ghost', S, this.q),
        Character.load(A, 'man', S, this.q),
        Character.load(A, 'misha', S, this.q),
        ...[...names, ...staff].map((n) => Character.load(A, n, S, this.q)),
      ]);
    this.ghost = new GhostView(gh, S);
    this.root.add(gh.root);
    this.friend = new FriendView(fr);
    this.root.add(fr.root);
    this.shadow = { c: sh, body: shade(sh, S, 0.05, 0), t: 9, dur: 0, x: 0, y: 0, z: 0, dx: 0, dz: 0, ph: 0 };
    sh.root.visible = false;
    this.root.add(sh.root);
    const own = (o: { dispose(): void }): void => void this.res.push(o);
    cs.forEach((c, i) => {
      const br = makeBroom(own);
      br.visible = false;
      c.root.add(br);
      const bag = makeBag(own);
      bag.visible = false;
      c.root.add(bag);
      c.root.visible = false;
      this.root.add(c.root);
      const props = new StateProps(own);
      c.root.add(props.paper, props.badge, props.set);
      const name = [...names, ...staff][i];
      this.slots.push({
        bag,
        c,
        name,
        id: -1,
        phase: 0,
        walked: 0,
        broom: br,
        tick: i,
        breath: i * 0.4,
        acc: 0,
        props,
        case: name === 'agent' ? c.hang('P_case', 'hand_l') : null,
        strain: 0,
        climb: 0,
        y: 0,
        v: 0,
        lean: 0,
        rest: 1,
        tool: null,
      });
    });
  }
  /** Figuren, die nicht in den nur gelegentlich erneuerten Mondschatten gehoeren. */
  get actors(): Character[] {
    return [this.ghost.c, this.shadow.c, this.friend.c, ...this.slots.map((s) => s.c)];
  }
  attach(s: GameSession): void {
    this.life.attach(s);
    this.shadow.t = 9;
    this.prints = 0;
    this.foeBreath = 1;
    this.slots.forEach((q) => (q.id = -1));
    this.sil.forEach((q) => {
      q.dur = 0;
      q.m.visible = false;
    });
    s.bus.on('horror', (e) => this.event(e, s));
    s.bus.on('spirit', (e) => {
      if (e.k !== 'resident') return;
      if (e.e === 'show') {
        this.show(e.ref, 30);
        const q = this.sil.find((k) => k.ref === e.ref && k.dur > 0);
        if (q) q.stay = true;
      } else if (e.e === 'gone')
        for (const q of this.sil)
          if (q.ref === e.ref && q.dur > 0) {
            q.stay = false;
            q.dur = q.t;
          }
    });
    s.bus.on('step', (e) => {
      if (this.prints <= 0 || e.surface !== 'snow') return;
      // Neben der eigenen Spur entsteht eine zweite
      const p = s.player,
        l = this.printN++ % 2 === 0;
      this.lv.footprint(
        p.x + Math.sin(p.yaw) * 1.1 + Math.cos(p.yaw) * 0.62,
        p.y,
        p.z + Math.cos(p.yaw) * 1.1 - Math.sin(p.yaw) * 0.62,
        p.yaw,
        l,
      );
    });
  }
  private now = 0;
  /** Schatten am Boden, der gegen das Licht laeuft */ private wrong: {
    t: number;
    dur: number;
    x: number;
    y: number;
    z: number;
    a: number;
  } | null = null;
  /** Gestalt unter der flackernden Laterne: nur sichtbar, solange das Licht aus ist */ private blinkAt: {
    x: number;
    y: number;
    z: number;
    t: number;
    dur: number;
  } | null = null;
  private flat!: THREE.Mesh;
  private show(ref: number, dur: number): void {
    const w = this.L.b.windows[ref],
      q = this.sil.find((k) => k.dur <= 0) ?? this.sil[0];
    if (!w) return;
    const h = Math.min(1.15, w.h * 0.9);
    q.m.scale.set(Math.min(w.w * 0.86, h * 0.8), h, 1);
    q.m.position.set(w.x + w.nx * 0.03, w.y - (w.h - h) / 2, w.z + w.nz * 0.03);
    q.m.rotation.y = Math.atan2(w.nx, w.nz);
    q.t = q.gaze = 0;
    q.dur = dur;
    q.ref = ref;
    q.m.visible = true;
  }
  private event(e: HorrorEvent, s: GameSession): void {
    if (e.id === 'silhouette') this.show(e.ref, e.dur);
    else if (e.id === 'shadowRun') {
      const p = s.player,
        c = this.L.b.col,
        d = Math.hypot(e.x - p.x, e.z - p.z) || 1,
        sg = e.ref < 0 ? -1 : 1;
      let dx = (sg * -(e.z - p.z)) / d,
        dz = (sg * (e.x - p.x)) / d;
      if (!c.los(e.x, e.y + 0.9, e.z, e.x + dx * 6, e.y + 0.9, e.z + dz * 6, '', false)) {
        dx = -dx;
        dz = -dz;
        if (!c.los(e.x, e.y + 0.9, e.z, e.x + dx * 6, e.y + 0.9, e.z + dz * 6, '', false)) return;
      }
      Object.assign(this.shadow, { t: 0, dur: 1.5, x: e.x, y: e.y, z: e.z, dx, dz, ph: 0 });
    } else if (e.id === 'curtainFace') this.show(e.ref, e.dur);
    else if (e.id === 'snowStop') this.lv.freezeSnow(e.dur);
    else if (e.id === 'posterFace') this.lv.maskPoster(e.ref, e.dur);
    else if (e.id === 'breathEar') {
      // Atem, der nicht der eigene ist, zieht von der Seite ins Bild
      const p = s.player;
      for (let i = 0; i < 6; i++)
        this.puffs.emit(
          this.now + i * 0.09,
          e.x,
          p.eye - 0.04,
          e.z,
          -Math.sin(p.yaw) * (0.4 + i * 0.05),
          0.02,
          -Math.cos(p.yaw) * (0.4 + i * 0.05),
          0.2 + i * 0.04,
        );
    } else if (e.id === 'printsLead') {
      const p = s.player,
        a = Math.atan2(-(p.x - e.x), -(p.z - e.z));
      for (let i = 0; i < 11; i++) {
        const k = i / 12;
        this.lv.footprint(e.x + (p.x - e.x) * k, p.y, e.z + (p.z - e.z) * k, a, i % 2 === 0);
      }
    } else if (e.id === 'doubleMilitia') {
      // Neben dem Beamten steht derselbe Umriss noch einmal
      const E = s.enemy;
      Object.assign(this.shadow, {
        t: 0,
        dur: e.dur,
        x: E.x + Math.cos(E.yaw) * 1.7,
        y: E.y,
        z: E.z - Math.sin(E.yaw) * 1.7,
        dx: Math.sin(E.yaw) * 0.001,
        dz: Math.cos(E.yaw) * 0.001,
        ph: 0,
      });
    } else if (e.id === 'shadowWrong') {
      const p = s.player;
      this.wrong = { t: 0, dur: e.dur, x: e.x, y: e.y, z: e.z, a: Math.atan2(e.x - p.x, e.z - p.z) + 1.4 };
    } else if (e.id === 'lampFigure') {
      this.blinkAt = { x: e.x + 0.8, y: e.y, z: e.z + 0.4, t: 0, dur: e.dur };
    } else if (e.id === 'prints') this.prints = e.dur;
    else if (e.id === 'swing') this.lv.swell(e.x, e.z);
  }
  update(dt: number, t: number, s: GameSession, cam: THREE.PerspectiveCamera, scare: number): void {
    const p = cam.position,
      E = s.enemy;
    this.frame++;
    this.now = t;
    this.fr.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    this.ghost.update(dt, s, t, cam, scare);
    this.prints = Math.max(0, this.prints - dt);
    // Schatten in der Ferne
    const h = this.shadow;
    if (h.t < h.dur) {
      h.t += dt;
      const v = Math.hypot(h.dx, h.dz) > 0.5 ? 5.4 : 0;
      h.x += h.dx * v * dt;
      h.z += h.dz * v * dt;
      h.ph += ((v * dt) / 1.5) * Math.PI;
      h.body.value = Math.min(1, h.t * 5) * Math.min(1, Math.max(0, h.dur - h.t) * 4);
      h.c.root.visible = true;
      h.c.root.position.set(h.x, this.L.b.col.ground(h.x, h.z, h.y).y, h.z);
      h.c.root.rotation.y = Math.atan2(h.dx, h.dz);
      locomotion(h.c.rig, h.ph, v, v ? { lean: 0.2, step: 1.5 } : {});
      h.c.rig.apply(dt, 20);
    } else h.c.root.visible = false;
    // Unter der Laterne: im Dunkel zwischen zwei Lichtstoessen steht jemand da
    const bl = this.blinkAt;
    if (bl) {
      bl.t += dt;
      if (bl.t > bl.dur) this.blinkAt = null;
      else if (Math.sin(bl.t * 41) > 0.1 && h.t >= h.dur) {
        h.body.value = 0.95;
        h.c.root.visible = true;
        h.c.root.position.set(bl.x, bl.y, bl.z);
        h.c.root.rotation.y = Math.atan2(p.x - bl.x, p.z - bl.z);
        locomotion(h.c.rig, 0, 0, {});
        h.c.rig.apply(dt, 60);
      }
    }
    // Ein Schatten ohne Koerper, der auf das Licht zulaeuft statt von ihm weg
    const wr = this.wrong;
    this.flat.visible = !!wr;
    if (wr) {
      wr.t += dt;
      const k = Math.sin(clamp(wr.t / wr.dur, 0, 1) * Math.PI);
      wr.x += Math.sin(wr.a) * 2.1 * dt;
      wr.z += Math.cos(wr.a) * 2.1 * dt;
      this.flat.position.set(wr.x, this.L.b.col.ground(wr.x, wr.z, wr.y + 0.3).y + 0.03, wr.z);
      this.flat.rotation.set(-Math.PI / 2, wr.a, 0);
      this.flat.scale.set(0.95, 2.4 + Math.sin(wr.t * 7) * 0.15, 1);
      (this.flat.material as THREE.MeshBasicMaterial).opacity = 0.55 * k;
      if (wr.t >= wr.dur) this.wrong = null;
    }
    // Silhouetten verschwinden, sobald man genau hinsieht
    for (const q of this.sil) {
      if (q.dur <= 0) continue;
      q.t += dt;
      V.copy(q.m.position).sub(p).normalize();
      const a = V.dot(W.set(0, 0, -1).applyQuaternion(cam.quaternion));
      if (a > 0.993 && q.t > 0.8 && !q.stay) q.gaze += dt;
      if (q.gaze > 0.55 || q.t > q.dur) q.dur = Math.min(q.dur, q.t);
      const m = q.m.material as THREE.MeshBasicMaterial;
      m.opacity = damp(m.opacity, q.t < q.dur ? 0.9 : 0, q.t < q.dur ? 2.2 : 16, dt);
      if (q.t >= q.dur && m.opacity < 0.02) {
        q.dur = 0;
        q.m.visible = false;
      }
    }
    this.people(dt, t, s, p);
    this.watch.update(dt, t, s, cam, (x, y, z, vx, vz, k) => this.puffs.emit(t, x, y, z, vx, 0.03, vz, k));
    this.life.update(dt, t, s, p);
    // Atem der Miliz: im Lauf stossweise, nach dem Sprint schwer
    if (E.visible && s.state === 'playing') {
      this.foeBreath -= dt;
      const run = E.speed > 2.8;
      if (this.foeBreath <= 0 && E.dist(s.player) < 26) {
        this.foeBreath = run ? 0.42 : 2.5;
        const k = run ? 3 : 4;
        for (let i = 0; i < k; i++)
          this.puffs.emit(
            t + i * 0.06,
            E.x + Math.sin(E.yaw + E.headYaw) * 0.17,
            E.y + 1.66,
            E.z + Math.cos(E.yaw + E.headYaw) * 0.17,
            Math.sin(E.yaw + E.headYaw) * (0.2 + i * 0.05),
            0.02,
            Math.cos(E.yaw + E.headYaw) * (0.2 + i * 0.05),
            0.17 + i * 0.045,
          );
      }
    }
    // Er wartet in einem Zimmer: sein Schatten faellt durch den Eingang und bewegt sich leicht
    {
      const P = E.lurking && E.plan?.kind === 'room' ? E.plan : null,
        near = P ? Math.hypot(P.door.x - p.x, P.door.z - p.z) : 99,
        m = this.omen.material as THREE.MeshBasicMaterial;
      this.omenK = damp(this.omenK, P && near < 16 ? 1 : 0, 2.5, dt);
      this.omen.visible = this.omenK > 0.02 && !!E.plan;
      if (this.omen.visible && E.plan) {
        const D = E.plan.door,
          a = Math.atan2(D.x - E.x, D.z - E.z),
          sway = Math.sin(t * 0.7) * 0.16 + Math.sin(t * 0.23) * 0.1;
        this.omen.position.set(D.x + Math.sin(a) * 0.9 + Math.cos(a) * sway, D.y + 0.035, D.z + Math.cos(a) * 0.9 - Math.sin(a) * sway);
        this.omen.rotation.set(-Math.PI / 2, a + Math.PI, 0);
        // Der Kopf des Schattens zeigt vom Zimmer weg
        this.omen.scale.set(0.95, 2.1 + Math.sin(t * 0.9) * 0.12, 1);
        m.opacity = 0.62 * this.omenK;
      }
    }
    // Fernwaerme: Dampf an den undichten Stellen
    let k = -1;
    for (const q of this.L.b.spots) {
      if (q.kind !== 'steam') continue;
      k++;
      this.steamT[k] = (this.steamT[k] ?? k * 0.23) - dt;
      if (this.steamT[k] > 0) continue;
      this.steamT[k] = 0.34;
      if (Math.hypot(q.x - p.x, q.z - p.z) < 36)
        this.puffs.emit(t, q.x, q.y, q.z, 0.18 + Math.sin(t * 0.7 + k) * 0.2, 0.1, Math.cos(t * 0.5 + k) * 0.16, -0.62);
    }
    // Kontaktschatten
    let n = 0;
    const put = (x: number, y: number, z: number, sc: number): void => {
      if (n >= 18) return;
      this.blobs.setMatrixAt(n++, M.makeScale(sc, 1, sc).setPosition(x, y + 0.02, z));
    };
    if (E.visible) put(E.x, E.y, E.z, 1);
    for (const c of s.civ.list) put(c.x, c.y, c.z, 0.92);
    if (!s.veiled) put(s.friend.x, s.friend.y, s.friend.z, 0.92);
    const fd = Math.hypot(s.friend.x - p.x, s.friend.z - p.z);
    this.sp.center.set(s.friend.x, s.friend.y + 0.95, s.friend.z);
    if (
      fd < 80 &&
      !s.veiled &&
      (fd < 4 ||
        this.act ||
        ((this.fr.intersectsSphere(this.sp) || (this.lv.mirrored && fd < 16)) && this.lv.shows(s.friend.x, s.friend.y, s.friend.z)))
    ) {
      this.friend.c.detail(fd);
      this.friend.update(dt, t, s.friend, s.state === 'complete' ? this.act : null, s.talk?.who === 'friend');
      this.friend.c.morph('talk', s.voiced.who === s.friend ? s.voiced.k * TALK : 0);
      this.friend.c.shadows(fd < 13 && this.q.shadow > 512);
    } else this.friend.c.root.visible = false;
    this.blobs.count = n;
    if (n) this.blobs.instanceMatrix.needsUpdate = true;
  }
  /** Mischas Handlung im Schlussbild. */ act: Act | null = null;
  private people(dt: number, t: number, s: GameSession, p: THREE.Vector3): void {
    const live = s.civ.list;
    for (const q of this.slots) if (q.id >= 0 && !live.some((c) => c.id === q.id)) this.free(q);
    // Die Naechsten bekommen immer ein Modell, siehe slots.ts
    const seat = assign(this.slots, live, p);
    this.slots.forEach((q, i) => q.id >= 0 && seat.get(i)?.id !== q.id && this.free(q));
    for (const [i, c] of seat) {
      const q = this.slots[i];
      if (q.id !== c.id) {
        q.id = c.id;
        q.walked = c.walked;
        q.y = c.y;
        q.climb = q.lean = 0;
        q.v = c.speed;
        if (q.name === 'agent') dressAgent(q.c, c.persona!.id, c.persona!.prop);
        else q.c.tint(c.tint, c.kind === 'clerk', q.name === 'worker');
        q.c.root.scale.setScalar(c.size);
        q.bag.visible = c.bag && c.kind !== 'janitor' && q.name !== 'woman' && q.name !== 'agent';
      }
      q.broom.visible = c.kind === 'janitor' && q.name === 'worker' && c.role === 'resident' && !c.work && !c.tool;
      const d = Math.hypot(c.x - p.x, c.z - p.z);
      q.acc += dt;
      this.sp.center.set(c.x, c.y + 0.95, c.z);
      const vis =
        d < 75 && (d < 4 || ((this.fr.intersectsSphere(this.sp) || (this.lv.mirrored && d < 16)) && this.lv.shows(c.x, c.y, c.z)));
      q.c.root.visible = vis;
      if (!vis) {
        q.walked = c.walked;
        q.acc = 0;
        continue;
      }
      const tl = tilt(c);
      q.c.root.position.set(c.x, c.y + tl.y, c.z);
      q.c.root.rotation.set(tl.a, c.yaw, 0, 'YXZ');
      const G = s.bureau.grab;
      q.strain = damp(q.strain, G && G.a.c === c && s.time - G.last < 0.16 ? 1 : 0, 18, dt);
      // Ferne Figuren bewegen sich mit halber oder viertel Bildrate
      const every = d < 15 ? 1 : d < 30 ? 2 : 4;
      if ((this.frame + q.tick) % every === 0) {
        this.pose(q, c, t, Math.min(0.1, q.acc));
        q.acc = 0;
      }
      q.c.morph('talk', s.voiced.who === c ? s.voiced.k * TALK : 0);
      q.c.shadows(d < 13 && this.q.shadow > 512);
      q.c.detail(d);
      if (d < 15 && (q.breath -= dt) <= 0) {
        // Wer gerannt ist, atmet sichtbar schneller
        q.breath = c.role === 'commuter' && c.act !== 'bye' ? 0.7 : 2.6 + (c.id % 5) * 0.25;
        const y = c.yaw + c.head;
        for (let i = 0; i < 2; i++)
          this.puffs.emit(
            t + i * 0.08,
            c.x + Math.sin(y) * 0.16,
            c.y + 1.54 * c.size,
            c.z + Math.cos(y) * 0.16,
            Math.sin(y) * 0.2,
            0.02,
            Math.cos(y) * 0.2,
            c.pose === 'smoke' ? 0.26 : 0.16,
          );
      }
    }
  }
  /** Gibt dem Platz das Werkzeug, das die Person gerade braucht. */
  private arm(q: Slot, k: Tool | null): void {
    if (q.tool?.k === k || (!q.tool && !k)) return;
    if (q.tool) this.tools.give(q.tool.k, q.tool.m);
    q.tool = k ? { k, m: this.tools.take(k) } : null;
    if (q.tool) q.c.root.add(q.tool.m);
  }
  private free(q: Slot): void {
    q.id = -1;
    this.arm(q, null);
    q.c.root.visible = false;
    q.broom.visible = q.bag.visible = false;
    q.props.hide();
  }
  private pose(q: Slot, c: Civilian, t: number, dt: number): void {
    const r = q.c.rig,
      old = c.kind === 'woman',
      ph = t * 0.8 + c.id * 1.7,
      sw = Math.sin(ph) * 0.02;
    const step = c.speed > 2.4 ? 1.25 : (old ? 0.55 : 0.6) + c.speed * 0.13;
    const ds = c.walked - q.walked;
    q.phase += (ds / (step * c.size)) * Math.PI;
    q.walked = c.walked;
    // Treppe oder Hang unter den Fuessen, Vorlage beim Losgehen, Ruecklage beim Anhalten
    q.climb = damp(q.climb, ds > 0.004 ? clamp((c.y - q.y) / ds, -0.9, 0.9) : 0, 5, dt);
    q.y = c.y;
    q.lean = damp(q.lean, dt > 0 ? clamp(((c.speed - q.v) / dt) * 0.045, -0.13, 0.16) : 0, 5, dt);
    q.v = c.speed;
    q.rest = damp(q.rest, c.speed < 0.15 ? 1 : 0, 4, dt);
    locomotion(r, q.phase, c.speed, {
      stiff: old ? 0.5 : 0.15,
      lean: (c.flee ? 0.16 : old ? 0.12 : 0.04) + q.lean,
      step,
      bank: c.lean,
      climb: q.climb,
    });
    // Erscheinungen atmen nicht
    if (c.role !== 'shade' && c.act !== 'down' && c.pose !== 'sit')
      idle(r, t, c.id, q.rest, c.speed > 2.4 || (c.role === 'commuter' && c.act !== 'bye') ? 2.4 : 1);
    if (old) r.rot('spine_03', 0.14, 0);
    r.rot('neck_01', 0.05, c.head * 0.4, 0);
    r.rot('head', 0.04, c.head * 0.6, 0);
    if (c.pose === 'sit') {
      // Im Sessel: Oberschenkel waagerecht, Haende im Schoss oder am Hoerer
      for (const [k, e] of [
        [1, 'l'],
        [-1, 'r'],
      ] as const) {
        r.aim('thigh_' + e, k * 0.12, -0.08, 1);
        r.aim('calf_' + e, k * 0.05, -1, 0.06);
        r.aim('foot_' + e, k * 0.1, -0.4, 0.9);
        r.aim('upperarm_' + e, k * 0.2, -0.9, 0.34);
        r.aim('lowerarm_' + e, -k * 0.34, -0.3, 0.86);
        r.fingers(e, 0.6);
      }
      r.rot('spine_01', -0.1 + sw * 0.6, 0);
      r.rot('spine_03', 0.12, 0);
      if (c.act === 'phone') {
        r.aim('upperarm_r', -0.32, -0.62, 0.5);
        r.aim('lowerarm_r', 0.34, 0.92, 0.12);
        r.fingers('r', 1);
      } else if (c.gesture === 'point') {
        r.aim('upperarm_r', -0.2, -0.1, 1);
        r.aim('lowerarm_r', 0, 0.02, 1);
        r.fingers('r', 0.3);
      }
    } else if (c.work && c.speed < 0.35 && workPose(r, c, t)) {
      // Alltagsarbeit
    } else if (statePose(r, c, t, q.strain)) {
      // Haltung steht
    } else if (c.speed < 0.2) {
      for (const [k, e] of [
        [1, 'l'],
        [-1, 'r'],
      ] as const) {
        r.aim('upperarm_' + e, k * 0.17, -1, sw);
        r.aim('lowerarm_' + e, k * 0.04, -1, 0.14);
        r.fingers(e, 0.35);
      }
      const u = (ph * 0.32) % 1;
      if (c.act === 'point' && c.actT > 0.25) {
        // Erst der Blick, dann der ausgestreckte Arm
        const k = smooth(0.25, 0.7, c.actT) * (1 - smooth(2.9, 3.4, c.actT));
        r.aim('upperarm_r', lerp(-0.17, -0.12, k), lerp(-1, 0.02, k), lerp(0, 1, k));
        r.aim('lowerarm_r', lerp(-0.04, 0.02, k), lerp(-1, 0.05, k), lerp(0.14, 1, k));
        r.aim('hand_r', 0, 0.02, 1);
        r.fingers('r', 0.35);
        r.rot('spine_01', 0.05 * k, 0);
      } else if (c.act === 'ask') {
        // Ausser Atem: die Brust hebt sich, beide Haende offen und sichtbar
        const b = Math.sin(t * 6.2) * (c.role === 'commuter' ? 1 : 0.25),
          k = smooth(0.1, 0.6, c.actT);
        r.rot('spine_01', 0.1 * k + b * 0.02, 0);
        r.rot('spine_03', -b * 0.05, 0);
        for (const [s, e] of [
          [1, 'l'],
          [-1, 'r'],
        ] as const) {
          r.aim('upperarm_' + e, s * lerp(0.17, 0.3, k), -1, lerp(0, 0.34, k));
          r.aim('lowerarm_' + e, s * lerp(0.04, 0.44, k), lerp(-1, -0.1, k) + b * 0.03, lerp(0.14, 0.9, k));
          r.aim('hand_' + e, s * 0.5, 0.18, 0.85);
          r.fingers(e, 0.14, 0.8);
        }
      } else if (c.act === 'warn') {
        const k = smooth(0, 0.4, c.actT);
        r.rot('spine_01', 0.14 * k, 0);
        r.aim('upperarm_l', 0.1, lerp(-1, -0.5, k), lerp(0, 0.7, k));
        r.aim('lowerarm_l', -0.25, lerp(-1, 0.72, k), lerp(0.14, 0.5, k));
        r.aim('hand_l', -0.2, 0.9, 0.2);
        r.fingers('l', 0.1);
      } else if (c.gesture === 'point') {
        const sw2 = Math.sin(t * 1.7) * 0.06;
        r.aim('upperarm_r', -0.12, -0.12 + sw2, 1);
        r.aim('lowerarm_r', 0.04, -0.1 + sw2, 1);
        r.aim('hand_r', 0, -0.1, 1);
        r.fingers('r', 0.3);
        r.rot('spine_01', 0.1, 0);
      } else if (c.gesture === 'work') {
        // Beide Haende am Rad oder am Blech
        const w = Math.sin(t * 5.2);
        for (const [s, e] of [
          [1, 'l'],
          [-1, 'r'],
        ] as const) {
          r.aim('upperarm_' + e, s * 0.2, -0.55 + s * w * 0.18, 0.8);
          r.aim('lowerarm_' + e, -s * 0.12, 0.12 + s * w * 0.24, 1);
          r.aim('hand_' + e, -s * 0.2, 0.1, 1);
          r.fingers(e, 1.1);
        }
        r.rot('spine_01', 0.18, w * 0.1);
      } else if (c.gesture === 'stop') {
        // Vornuebergebeugt, die Haende auf den Knien, ausser Atem
        const b = Math.sin(t * 5.4) * 0.05;
        r.rot('spine_01', 0.42 + b, 0);
        r.rot('spine_03', 0.16, 0);
        r.rot('head', -0.35, c.head * 0.6, 0);
        for (const [s, e] of [
          [1, 'l'],
          [-1, 'r'],
        ] as const) {
          r.aim('upperarm_' + e, s * 0.2, -0.84, 0.5);
          r.aim('lowerarm_' + e, -s * 0.05, -0.92, 0.3);
          r.fingers(e, 0.5);
        }
      } else if (c.gesture === 'brace') {
        // Arm vor dem Gesicht gegen Wind oder Licht, die andere Hand haelt die Muetze
        r.rot('spine_01', 0.2, 0.18);
        r.rot('head', 0.2, 0.2, 0);
        r.aim('upperarm_l', 0.34, 0.2, 0.9);
        r.aim('lowerarm_l', -0.85, 0.5, 0.1);
        r.fingers('l', 0.2);
        r.aim('upperarm_r', -0.5, 0.35, 0.6);
        r.aim('lowerarm_r', 0.4, 0.9, -0.1);
        r.fingers('r', 0.9);
      } else if (c.gesture === 'nod' || c.gesture === 'shake' || c.gesture === 'shrug') {
        const w = Math.sin(t * 6.4);
        if (c.gesture === 'nod') r.rot('head', 0.08 + Math.max(0, w) * 0.24, c.head * 0.6, 0);
        else if (c.gesture === 'shake') r.rot('head', 0.06, c.head * 0.6 + w * 0.3, 0);
        else {
          r.rot('head', 0, c.head * 0.6, 0.16);
          for (const [s, e] of [
            [1, 'l'],
            [-1, 'r'],
          ] as const) {
            r.aim('upperarm_' + e, s * 0.36, -0.92, 0.16);
            r.aim('lowerarm_' + e, s * 0.62, -0.05, 0.75);
            r.aim('hand_' + e, s * 0.8, 0.2, 0.5);
            r.fingers(e, 0.1, 0.8);
          }
        }
      } else if (c.freeze > 0 || c.act === 'notice') {
        // Erstarrt: Arme eng, Kopf ruhig
      } else if (c.pose === 'smoke') {
        const up = u < 0.3 ? Math.sin((u / 0.3) * Math.PI) : 0;
        r.aim('upperarm_r', -0.2, lerp(-1, -0.72, up), lerp(0.05, 0.6, up));
        r.aim('lowerarm_r', lerp(-0.04, 0.34, up), lerp(-0.95, 0.9, up), lerp(0.2, 0.42, up));
        r.fingers('r', 0.8);
        r.rot('head', -0.06 * up, c.head * 0.6, 0);
      } else if (c.pose === 'watch') {
        const up = u < 0.22 ? Math.sin((u / 0.22) * Math.PI) : 0;
        r.aim('upperarm_l', 0.2, lerp(-1, -0.62, up), lerp(0.05, 0.62, up));
        r.aim('lowerarm_l', lerp(0.04, -0.72, up), lerp(-0.95, 0.42, up), lerp(0.2, 0.52, up));
        r.rot('head', 0.04 + 0.34 * up, c.head * 0.6 + 0.16 * up, 0);
      } else if (c.pose === 'wait') {
        // Von einem Fuss auf den anderen, Haende vor dem Bauch
        r.aim('upperarm_l', 0.12, -0.95, 0.22);
        r.aim('lowerarm_l', -0.55, -0.12, 0.8);
        r.aim('upperarm_r', -0.12, -0.95, 0.22);
        r.aim('lowerarm_r', 0.55, -0.16, 0.8);
        r.rot('spine_01', 0.02, 0, Math.sin(ph * 0.9) * 0.05);
      }
      if (q.broom.visible && c.act === 'none') {
        const w = Math.sin(t * 1.9 + c.id);
        r.aim('upperarm_r', -0.12, -0.75, 0.5);
        r.aim('lowerarm_r', 0.35 + w * 0.12, -0.35, 0.85);
        r.aim('upperarm_l', 0.12, -0.55, 0.62);
        r.aim('lowerarm_l', -0.5 + w * 0.12, 0.05, 0.85);
        r.rot('spine_01', 0.16, w * 0.16, 0);
        q.broom.position.set(-0.03 + w * 0.12, 0.98, 0.48);
        q.broom.rotation.set(-0.36, 0, w * 0.22);
      }
    } else if (q.broom.visible) {
      q.broom.position.set(-0.3, 1.0, 0.12);
      q.broom.rotation.set(-0.5, 0, 0.1);
    }
    if (c.tool && !c.work) carryPose(r, c);
    // Schnelle Schlaege brauchen schnelle Gelenke
    r.apply(dt, c.speed > 0.2 ? 14 : c.work ? 13 : c.act !== 'none' || c.gesture ? 9 : 6);
    this.arm(q, c.tool ?? null);
    if (q.tool) this.tools.place(q.tool.k, q.tool.m, r);
    if (c.pose === 'sit') q.bag.visible = false;
    if (q.bag.visible) {
      r.current('middle_01_l', H);
      q.bag.position.copy(H);
      q.bag.rotation.x = Math.sin(q.phase) * 0.12 * Math.min(1, c.speed);
    }
    q.props.update(r, c, t);
    if (q.case && c.persona?.prop === 'case') {
      // Zum Zugreifen laesst er sie fallen; sie steht neben ihm im Schnee, bis er wieder steht
      const drop = c.act === 'reach' || c.act === 'hold' || c.act === 'down' || c.act === 'rise';
      q.case.visible = !drop;
    }
    if (q.case?.visible) {
      // Am Boden liegt sie neben ihm, sonst haengt sie senkrecht an der Hand
      r.current('middle_01_l', q.case.position);
      q.case.position.y -= 0.02;
      q.case.rotation.set(Math.sin(q.phase) * 0.08 * Math.min(1, c.speed), 0, 0);
    }
  }
  dispose(): void {
    this.puffs.dispose();
    this.watch.dispose();
    this.life.dispose();
    this.tools.dispose();
    this.res.forEach((r) => r.dispose());
    this.friend?.dispose();
    [this.ghost?.c, this.shadow?.c, ...this.slots.map((q) => q.c)].forEach((c) => c?.dispose());
    this.root.clear();
  }
}
