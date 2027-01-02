import * as THREE from 'three';
import { locomotion, idle } from '../animations/rig';
import { damp } from '../engine/math';
import { beat, BURNING, cues, FLATS, STAGE, tale, type Beat, type Man, type Tale } from '../gameplay/menustory';
import type { BuiltLevel } from '../levels/types';
import type { Assets } from './assets';
import { Character } from './characters';
import { Gaz24 } from './gaz24';
import { canvas, Puffs } from './haunt';
import { castLayers, type LevelView } from './levelview';
import { patch } from './material';
import type { Quality } from './quality';
import { dressAgent } from './stateview';

const V = new THREE.Vector3();
/** Spielt die Menuegeschichte in der gebauten Szene von Workuta. Alles Schwere (Haus, Schnee, Licht) gehoert dem Kapitel. */
export class MenuFilm {
  private root = new THREE.Group();
  private car: Gaz24;
  private men: Character[] = [];
  private puffs: Puffs;
  private res: { dispose(): void }[] = [];
  private S: Tale;
  private run = 0;
  /** Zeit im Durchlauf */ t = 0;
  private B: Beat;
  private cue: ReturnType<typeof cues> = [];
  private panes: { stair: Pane[]; flat: Pane; watch: Pane; shadeS: Shade; shadeF: Shade; shadeW: Shade; drape: THREE.Mesh };
  private prints = [0, 0];
  private ball = [0, 0];
  constructor(
    private L: BuiltLevel,
    private lv: LevelView,
    private A: Assets,
    private q: Quality,
    /** Erster Durchlauf immer der vollstaendige Ablauf, danach zufaellig */ private seeds: () => number = () =>
      1 + Math.floor(Math.random() * 9999),
  ) {
    this.S = tale(0);
    this.B = beat(this.S, 0);
    this.cue = cues(this.S);
    this.car = new Gaz24(lv.shared, true);
    castLayers(this.car.root, () => false);
    this.puffs = new Puffs(lv.shared, 60);
    this.root.add(this.car.root, this.puffs.obj);
    lv.root.add(this.root);
    const own = <T extends { dispose(): void }>(o: T): T => {
        this.res.push(o);
        return o;
      },
      tex = (c: HTMLCanvasElement): THREE.CanvasTexture => {
        const t = own(new THREE.CanvasTexture(c));
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      },
      stair = tex(stairwell()),
      room = tex(parlour()),
      sil = silhouette(),
      pane = (x: number, y: number, map: THREE.Texture, k: number): Pane => {
        const W = L.b.panes.filter((q) => Math.abs(q.z - STAGE.door.z) < 0.4),
          w = W.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a)),
          m = own(new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.15, 0.95, 0.72).multiplyScalar(k) }));
        patch(m, lv.shared, { snow: 0, fogK: 0.55 });
        const o = new THREE.Mesh(own(new THREE.PlaneGeometry(w.w, w.h)), m);
        o.position.set(w.x, w.y, w.z - 0.006);
        o.rotation.y = Math.PI;
        o.visible = false;
        this.root.add(o);
        return { o, m, base: m.color.clone(), v: 0 };
      },
      shade = (p: Pane, size: number): Shade => {
        const t = tex(sil);
        t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
        t.repeat.set(1 / size, 1 / size);
        const m = own(new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false })),
          o = new THREE.Mesh(p.o.geometry, m);
        o.position.copy(p.o.position);
        o.position.z -= 0.004;
        o.rotation.y = Math.PI;
        o.visible = false;
        o.renderOrder = 2;
        this.root.add(o);
        return { o, m, t, size };
      },
      stairs = STAGE.stairs.map((y) => pane(STAGE.stairX, y, stair, 0.9)),
      flat = pane(FLATS[0].x, FLATS[0].y, room, 1),
      watch = pane(-42, 7.9, room, 0.55),
      dm = own(new THREE.MeshBasicMaterial({ map: tex(cloth()), transparent: true, opacity: 0.93 })),
      drape = new THREE.Mesh(own(new THREE.PlaneGeometry(1, 1)), dm);
    drape.rotation.y = Math.PI;
    drape.visible = false;
    this.root.add(drape);
    this.panes = {
      stair: stairs,
      flat,
      watch,
      shadeS: shade(stairs[0], 0.62),
      shadeF: shade(flat, 0.8),
      shadeW: shade(watch, 0.72),
      drape,
    };
    this.near = BURNING.map((q) => {
      let at = 0;
      L.b.windows.forEach((w, i) => {
        const o = L.b.windows[at];
        if (Math.hypot(w.x - q.x, w.y - q.y, w.z - STAGE.door.z) < Math.hypot(o.x - q.x, o.y - q.y, o.z - STAGE.door.z)) at = i;
      });
      return at;
    });
    this.stairWin = L.b.windows.findIndex((w) => Math.hypot(w.x - STAGE.stairX, w.y - STAGE.stairs[0], w.z - STAGE.door.z) < 0.6);
    this.doorI = L.b.doors.findIndex((d) => Math.hypot(d.x - STAGE.door.x, d.z - STAGE.door.z) < 0.3);
    const zone = L.b.doors[this.doorI].zone;
    lv.stage = {
      lampLevel: (i) => (L.b.lamps[i].zone === zone ? Math.max(...this.B.stairs) : 1),
      windowOn: (i) => i !== this.stairWin && (this.near.indexOf(i) < 0 || this.B.burning[this.near.indexOf(i)] > 0),
      door: (i) => (i === this.doorI ? this.B.door : 0),
    };
  }
  private near: number[];
  private stairWin: number;
  private doorI: number;
  async load(): Promise<void> {
    const C = await Promise.all([0, 1].map(() => Character.load(this.A, 'agent', this.lv.shared, this.q)));
    C.forEach((c, i) => {
      dressAgent(c, i * 4, '');
      c.setForm(1);
      c.root.visible = false;
      castLayers(c.root, () => false);
      this.root.add(c.root);
    });
    this.men = C;
  }
  /** Zeit setzen (Bildproben) */
  seek(t: number, seed = 0): void {
    this.S = tale(seed);
    this.cue = cues(this.S);
    this.t = t;
  }
  get beat(): Beat {
    return this.B;
  }
  /** Scheinwerfer: Ort, Richtung und Helligkeit */
  lights(at: THREE.Vector3, dir: THREE.Vector3): number {
    const c = this.B.car;
    if (!c.active) return 0;
    const f = V.set(Math.cos(c.h), 0, -Math.sin(c.h));
    at.set(c.x + f.x * 2.45, 0.72, c.z + f.z * 2.45);
    dir.set(f.x, -0.035, f.z);
    return 1;
  }
  update(dt: number, t: number, play: (id: string, gain: number, x: number, z: number, rate?: number) => void): void {
    const was = this.t;
    this.t += dt;
    for (const c of this.cue) if (c.at > was && c.at <= this.t) play(c.id, c.gain, c.x, c.z, c.rate);
    if (this.t >= this.S.len) {
      this.run++;
      this.seek(this.t - this.S.len, this.seeds());
    }
    const B = (this.B = beat(this.S, this.t)),
      b = this.L.b,
      K = B.car;
    this.car.update(
      dt,
      t,
      {
        active: K.active,
        pose: () => ({ ...K, door: K.doorR, light: 1, gate: 0, mate: B.mate, driver: B.driver, ember: 0 }),
      },
      (x, z) => b.baseH(x, z),
      (x, y, z, vx, vz) => this.puffs.emit(t, x, y, z, vx, 0.03, vz, -0.55),
    );
    this.men.forEach((c, i) => this.pose(c, B.men[i], i, dt, t));
    // ------------------------------------------------ Fenster
    const P = this.panes,
      lamp = (p: Pane, k: number): void => {
        p.v = Math.abs(p.v - k) < 0.01 ? k : damp(p.v, k, k > p.v ? 26 : 18, dt);
        p.o.visible = p.v > 0.02;
        p.m.color.copy(p.base).multiplyScalar(p.v);
      },
      at = (p: Pane, x: number, y: number): void => void p.o.position.set(x, y, p.o.position.z);
    P.stair.forEach((p, i) => lamp(p, B.stairs[i]));
    const F = FLATS[this.S.flat];
    at(P.flat, F.x, F.y);
    lamp(P.flat, B.flat);
    lamp(P.watch, this.S.watcher && this.S.flat !== 4 ? 0.5 + 0.5 * B.watcher : 0);
    const cast = (s: Shade, p: Pane, x: number, y: number, k: number): void => {
      s.o.visible = k > 0.01 && p.o.visible;
      s.o.position.set(p.o.position.x, p.o.position.y, s.o.position.z);
      s.m.opacity = k;
      // Mitte der Figur bei x, Scheitel bei y (Anteile des Fensters, von links und von oben)
      s.t.offset.set(0.5 - x / s.size, 1 - (1 - y) / s.size);
    };
    const [n, u] = B.climb,
      up = P.stair[Math.max(0, n)];
    cast(P.shadeS, up, 0.1 + u * 0.8, 0.5 - u * 0.32, n < 0 ? 0 : 0.9 * Math.min(1, u * 6, (1 - u) * 6));
    const s = B.shade;
    cast(P.shadeF, P.flat, -0.3 + s * 1.5, 0.2, s < 0 ? 0 : 0.78);
    cast(P.shadeW, P.watch, 0.5, 0.24, B.watcher * 0.94);
    const g = P.flat.o.geometry as THREE.PlaneGeometry,
      w = g.parameters.width,
      h = g.parameters.height,
      cw = w * (0.16 + 0.8 * B.curtain);
    P.drape.visible = this.S.curtain && P.flat.o.visible;
    P.drape.scale.set(cw, h, 1);
    P.drape.position.set(F.x - w / 2 + cw / 2, F.y, P.flat.o.position.z - 0.008);
    (P.drape.material as THREE.MeshBasicMaterial).color.setScalar(0.62 * P.flat.v);
  }
  private pose(c: Character, m: Man, i: number, dt: number, t: number): void {
    c.root.visible = m.on;
    if (!m.on) return;
    const r = c.rig,
      y = this.L.b.baseH(m.x, m.z) + (m.z > STAGE.door.z - 0.9 && Math.abs(m.x - STAGE.door.x) < 1.3 ? 0.12 : 0);
    c.root.position.set(m.x, y, m.z);
    c.root.rotation.y = m.a;
    c.root.updateMatrixWorld(true);
    locomotion(r, m.phase, m.v, { crouch: m.bow * 0.85, stiff: 0.35 });
    idle(r, t, i * 3 + 1, 1 - Math.min(1, m.v));
    r.rot('head', -0.42 * m.up - 0.02, Math.sin(t * 0.6 + i * 2) * 0.12 * (1 - m.up), 0);
    r.rot('neck_01', -0.24 * m.up);
    if (m.hand > 0.02) {
      const k = m.hand;
      if (m.smoke) {
        r.aim('upperarm_r', -0.16, -0.95 + 0.25 * k, 0.1 + 0.5 * k);
        r.aim('lowerarm_r', 0.1 * k, -0.5 + 1.25 * k, 0.5 + 0.1 * k);
      } else {
        r.aim('upperarm_r', -0.12, -0.7 * k - 0.1, 0.75 * k);
        r.aim('lowerarm_r', -0.02, -0.15, 1);
      }
    }
    r.apply(dt, 24);
    // Atem und Zigarettenrauch
    this.ball[i] -= dt;
    if (this.ball[i] <= 0) {
      this.ball[i] = m.smoke && m.hand < 0.2 ? 0.5 : 2.6 + i * 0.5;
      const fx = Math.sin(m.a),
        fz = Math.cos(m.a);
      this.puffs.emit(t, m.x + fx * 0.2, y + 1.62 - m.bow * 0.5, m.z + fz * 0.2, fx * 0.3, 0.06, fz * 0.3, m.smoke ? 0.3 : 0.22);
    }
    // Spuren im Schnee
    const n = Math.floor(m.phase / Math.PI);
    if (m.v > 0.3 && n !== this.prints[i] && m.z < STAGE.door.z - 1.4) this.lv.footprint(m.x, y, m.z, m.a + Math.PI, n % 2 === 0);
    this.prints[i] = n;
  }
  dispose(): void {
    this.lv.stage = null;
    this.root.removeFromParent();
    this.car.dispose();
    this.puffs.dispose();
    this.men.forEach((c) => c.dispose());
    this.res.forEach((r) => r.dispose());
  }
}
interface Pane {
  o: THREE.Mesh;
  m: THREE.MeshBasicMaterial;
  base: THREE.Color;
  v: number;
}
interface Shade {
  o: THREE.Mesh;
  m: THREE.MeshBasicMaterial;
  t: THREE.Texture;
  size: number;
}
type G = CanvasRenderingContext2D;
const draw = (w: number, h: number, f: (g: G) => void): HTMLCanvasElement => {
  const c = canvas(w, h);
  f(c.getContext('2d')!);
  return c;
};
/** Treppenhaus: gruener Sockel, heller Putz, nackte Birne, schraeges Gelaender */
const stairwell = (): HTMLCanvasElement =>
  draw(128, 128, (g) => {
    const v = g.createRadialGradient(40, 22, 3, 64, 50, 110);
    v.addColorStop(0, '#fff4cf');
    v.addColorStop(0.22, '#dcb97c');
    v.addColorStop(1, '#5f4a2a');
    g.fillStyle = v;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(62,70,50,.78)';
    g.beginPath();
    g.moveTo(0, 104);
    g.lineTo(128, 62);
    g.lineTo(128, 128);
    g.lineTo(0, 128);
    g.fill();
    g.strokeStyle = '#1d1a12';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, 92);
    g.lineTo(128, 48);
    g.stroke();
    g.lineWidth = 1.4;
    for (let i = 0; i < 9; i++) {
      g.beginPath();
      g.moveTo(8 + i * 14, 90 - i * 4.8);
      g.lineTo(8 + i * 14, 116 - i * 4.8);
      g.stroke();
    }
    g.fillStyle = '#fffbe8';
    g.beginPath();
    g.arc(40, 20, 4, 0, 7);
    g.fill();
  });
/** Zimmer: Tapete, Deckenlampe mit Schirm, Schrank */
const parlour = (): HTMLCanvasElement =>
  draw(128, 128, (g) => {
    const v = g.createRadialGradient(74, 30, 4, 64, 54, 112);
    v.addColorStop(0, '#fff3d0');
    v.addColorStop(0.28, '#e3b878');
    v.addColorStop(1, '#63421f');
    g.fillStyle = v;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(90,50,24,.28)';
    for (let x = 4; x < 128; x += 9) g.fillRect(x, 0, 2, 128);
    g.fillStyle = 'rgba(52,28,12,.82)';
    g.fillRect(8, 50, 34, 78);
    g.fillRect(10, 46, 30, 5);
    g.strokeStyle = '#2a1a0c';
    g.beginPath();
    g.moveTo(74, 0);
    g.lineTo(74, 18);
    g.stroke();
    g.fillStyle = '#c8502c';
    g.beginPath();
    g.moveTo(54, 32);
    g.lineTo(94, 32);
    g.lineTo(82, 18);
    g.lineTo(66, 18);
    g.fill();
  });
/** Schwarze Gestalt mit Hut, Raender weich wie ein Schatten auf Stoff */
const silhouette = (): HTMLCanvasElement =>
  draw(128, 256, (g) => {
    g.filter = 'blur(3px)';
    g.fillStyle = '#0a0705';
    g.beginPath();
    g.ellipse(64, 54, 15, 20, 0, 0, 7);
    g.fill();
    g.fillRect(44, 24, 40, 18);
    g.beginPath();
    g.ellipse(64, 42, 32, 5, 0, 0, 7);
    g.fill();
    g.beginPath();
    g.moveTo(22, 244);
    g.quadraticCurveTo(20, 92, 52, 80);
    g.lineTo(76, 80);
    g.quadraticCurveTo(108, 92, 106, 244);
    g.fill();
  });
const cloth = (): HTMLCanvasElement =>
  draw(128, 32, (g) => {
    for (let x = 0; x < 128; x++) {
      const k = 0.62 + 0.38 * Math.sin(x * 0.42) * Math.sin(x * 0.13 + 1);
      g.fillStyle = `rgb(${200 * k + 30},${140 * k + 20},${80 * k + 10})`;
      g.fillRect(x, 0, 1, 32);
    }
  });
