import { Vehicle } from './vehicle';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { GameSession } from '../gameplay/session';
import type { Part } from '../gameplay/mission';
import { drawPaper, shape } from '../ui/papers';
import { SHAPE_COLOR, type Shape } from '../ui/shapes';
import { damp } from '../engine/math';
import { canvas } from './haunt';
import type { LevelView } from './levelview';
import { patch, type Shared } from './material';

type Upd = (p: Part, dt: number, t: number) => void;
const C = {
  brass: [0xb08a44, 0.38, 0.75],
  steel: [0x6d7274, 0.5, 0.65],
  dark: [0x1b1c1e, 0.8, 0.2],
  paper: [0xe0d5b4, 0.9, 0],
  red: [0xa52a1e, 0.6, 0.05],
  wood: [0x7a5a38, 0.85, 0],
  cream: [0xd6ccae, 0.6, 0],
  china: [0xe6e2d6, 0.25, 0],
  blue: [0x35608c, 0.55, 0.1],
  zinc: [0x8b9194, 0.55, 0.55],
} as const;
type Col = keyof typeof C;
/** Bewegliche Teile der Zusatznaechte. Liest nur `Part` und entscheidet nichts. */
export class MissionView {
  readonly root = new THREE.Group();
  private list: { p: Part; o: THREE.Group; f: Upd }[] = [];
  private res: { dispose(): void }[] = [];
  private mats = new Map<string, THREE.MeshStandardMaterial>();
  private S: Shared;
  constructor(lv: LevelView) {
    this.S = lv.shared;
  }
  private own<T extends { dispose(): void }>(o: T): T {
    this.res.push(o);
    return o;
  }
  private mat(c: Col, tint?: [number, number, number]): THREE.MeshStandardMaterial {
    const k = c + (tint?.join() ?? '');
    let m = this.mats.get(k);
    if (!m) {
      m = this.own(new THREE.MeshStandardMaterial({ color: C[c][0], roughness: C[c][1], metalness: C[c][2], side: THREE.DoubleSide }));
      if (tint) m.color.setRGB(...tint);
      patch(m, this.S, { snow: 0 });
      this.mats.set(k, m);
    }
    return m;
  }
  private box(
    o: THREE.Object3D,
    c: Col,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint?: [number, number, number],
  ): THREE.Mesh {
    const m = new THREE.Mesh(this.own(new THREE.BoxGeometry(w, h, d)), this.mat(c, tint));
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    o.add(m);
    return m;
  }
  private cyl(o: THREE.Object3D, c: Col, x: number, y: number, z: number, r0: number, r1: number, h: number, n = 14): THREE.Mesh {
    const m = new THREE.Mesh(this.own(new THREE.CylinderGeometry(r1, r0, h, n)), this.mat(c));
    m.position.set(x, y, z);
    m.castShadow = true;
    o.add(m);
    return m;
  }
  /** Beschriftete Flaeche; `draw` zeichnet auf eine Leinwand, `glow` leuchtet selbst. */
  /** Drehgestelle, Kasten und Dach, wie sie alle Wagen teilen */
  private chassis(o: THREE.Object3D, W: number, tint: [number, number, number], h = 2.72): void {
    this.box(o, 'dark', 0, 0.72, 0, W - 0.3, 0.5, 2.3);
    this.box(o, 'dark', 0, 0.94 + h / 2, 0, W - 0.2, h, 2.78, tint);
    this.box(o, 'steel', 0, 0.94 + h + 0.06, 0, W - 0.3, 0.18, 2.5, [0.16, 0.17, 0.17]);
    const wheels = [-W * 0.34 - 0.9, -W * 0.34 + 0.9, W * 0.34 - 0.9, W * 0.34 + 0.9].map((x) =>
      new THREE.CylinderGeometry(0.44, 0.44, 1.7, 12).rotateX(Math.PI / 2).translate(x, 0.46, 0),
    );
    o.add(new THREE.Mesh(this.own(mergeGeometries(wheels)), this.mat('dark')));
    wheels.forEach((q) => q.dispose());
  }
  /** Schlafwagen mit beleuchteten Abteilen und Fahrgaesten; in der Stille (v = 1) stehen alle am Fenster und sehen heraus. */
  private sleeper(o: THREE.Object3D, W: number, title: string, seed: number): (q: Part, dt: number) => void {
    this.chassis(o, W, [0.05, 0.12, 0.08]);
    const sides: [THREE.Mesh, THREE.Mesh][] = [];
    for (const s of [0, Math.PI]) {
      const q = new THREE.Group();
      q.rotation.y = s;
      o.add(q);
      const make = (stare: boolean): THREE.Mesh => {
        const m = this.face(
          q,
          W - 0.2,
          2.72,
          1.395,
          70,
          (g, w, h) => {
            g.fillStyle = '#1d3a28';
            g.fillRect(0, 0, w, h);
            g.fillStyle = '#c2a14e';
            g.fillRect(0, h * 0.6, w, h * 0.03);
            g.fillRect(0, h * 0.09, w, h * 0.014);
            const n = 10;
            for (let i = 0; i < n; i++) {
              const x = ((i + 0.5) * w) / n,
                door = i === 0 || i === n - 1,
                a = x - w * 0.036,
                ww = w * 0.072,
                y = h * 0.17,
                hh = h * 0.38,
                k = (i * 7 + seed * 5 + (s ? 3 : 0)) % 11,
                dark = !door && k === 4;
              g.fillStyle = '#0c1610';
              g.fillRect(a - 3, y - 3, ww + 6, (door ? h * 0.76 : hh) + 6);
              const l = g.createLinearGradient(0, y, 0, y + hh);
              l.addColorStop(0, dark ? '#1a2430' : '#ffd890');
              l.addColorStop(1, dark ? '#0c1218' : '#b07434');
              g.fillStyle = l;
              g.fillRect(a, y, ww, hh);
              if (door) continue;
              // Vorhang, Tischlampe, Fahrgaeste
              if (!dark) {
                g.fillStyle = 'rgba(120,40,26,.85)';
                g.fillRect(a, y, ww * 0.14, hh);
                g.fillRect(a + ww * 0.86, y, ww * 0.14, hh);
                g.fillStyle = '#fff0c0';
                g.beginPath();
                g.arc(x, y + hh * 0.86, ww * 0.07, 0, 7);
                g.fill();
              }
              const folk = stare ? 2 : k % 3;
              for (let j = 0; j < folk; j++) {
                const px = a + ww * (folk === 1 ? 0.3 + (k % 2) * 0.4 : 0.3 + j * 0.42),
                  up = stare ? 0.4 : 0.56 + ((k + j) % 3) * 0.06,
                  r = ww * 0.12;
                g.fillStyle = stare ? '#0a0806' : '#2a1a10';
                g.beginPath();
                g.arc(px, y + hh * up, r, 0, 7);
                g.fill();
                g.beginPath();
                g.ellipse(px, y + hh * (up + 0.42), r * 1.9, hh * 0.32, 0, Math.PI, 0);
                g.fill();
                g.fillRect(px - r * 1.9, y + hh * (up + 0.42), r * 3.8, hh * (0.58 - up));
                if (!stare && (k + j) % 2) {
                  g.fillStyle = '#3a2a1c';
                  g.fillRect(px - r * 1.2, y + hh * up - r * 1.25, r * 2.4, r * 0.7);
                }
                if (stare) {
                  // Blasse Gesichter ohne Zuege, dicht an der Scheibe
                  g.fillStyle = '#b9b0a0';
                  g.beginPath();
                  g.ellipse(px, y + hh * up, r * 0.62, r * 0.84, 0, 0, 7);
                  g.fill();
                  g.fillStyle = '#120c08';
                  for (const e of [-1, 1]) {
                    g.beginPath();
                    g.arc(px + e * r * 0.26, y + hh * up - r * 0.1, r * 0.13, 0, 7);
                    g.fill();
                  }
                }
              }
              g.fillStyle = '#0c1610';
              g.fillRect(a, y + hh * 0.24, ww, 2);
            }
            g.fillStyle = '#d8cfae';
            g.font = `600 ${h * 0.085}px Oswald, sans-serif`;
            g.textAlign = 'center';
            g.fillText(title, w / 2, h * 0.075);
            g.fillText('СПАЛЬНИЙ', w * 0.24, h * 0.74);
            g.fillText(`ВАГОН ${seed + 4}`, w * 0.74, h * 0.74);
          },
          0.62,
        ).m;
        m.position.y = 2.3;
        return m;
      };
      sides.push([make(false), make(true)]);
    }
    return (q) => {
      for (const [a, c] of sides) {
        a.visible = q.v < 0.5;
        c.visible = !a.visible;
      }
    };
  }
  /** Elektrolok ЧС4: roter Kasten, heller Streifen, drei Scheinwerfer nach Osten */
  private loco(o: THREE.Object3D, W: number, title: string): () => void {
    this.chassis(o, W, [0.24, 0.05, 0.04], 2.9);
    for (const s of [0, Math.PI]) {
      const q = new THREE.Group();
      q.rotation.y = s;
      o.add(q);
      this.face(
        q,
        W - 0.2,
        2.9,
        1.395,
        60,
        (g, w, h) => {
          g.fillStyle = '#6e1c14';
          g.fillRect(0, 0, w, h);
          g.fillStyle = '#d8c48a';
          g.fillRect(0, h * 0.52, w, h * 0.07);
          for (let i = 0; i < 5; i++) {
            g.fillStyle = '#14100e';
            g.fillRect(w * (0.24 + i * 0.12), h * 0.18, w * 0.07, h * 0.18);
          }
          for (const x of [0.05, 0.89]) {
            g.fillStyle = '#ffdf9a';
            g.fillRect(w * x, h * 0.14, w * 0.06, h * 0.26);
          }
          g.fillStyle = '#efe2b8';
          g.font = `700 ${h * 0.12}px Oswald, sans-serif`;
          g.textAlign = 'center';
          g.fillText(title, w / 2, h * 0.76);
        },
        0.35,
      ).m.position.y = 2.39;
    }
    const f = new THREE.Group();
    f.position.x = W / 2 - 0.1;
    f.rotation.y = Math.PI / 2;
    o.add(f);
    this.face(
      f,
      2.76,
      2.9,
      0.02,
      60,
      (g, w, h) => {
        g.fillStyle = '#6e1c14';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#d8c48a';
        g.fillRect(0, h * 0.52, w, h * 0.07);
        g.fillStyle = '#2a3338';
        g.fillRect(w * 0.08, h * 0.14, w * 0.38, h * 0.28);
        g.fillRect(w * 0.54, h * 0.14, w * 0.38, h * 0.28);
        g.fillStyle = '#fff6da';
        for (const [x, y, r] of [
          [0.5, 0.06, 0.06],
          [0.16, 0.7, 0.07],
          [0.84, 0.7, 0.07],
        ]) {
          g.beginPath();
          g.arc(w * x, h * y, w * r, 0, 7);
          g.fill();
        }
      },
      0.9,
    ).m.position.y = 2.39;
    return () => {};
  }
  private face(
    o: THREE.Object3D,
    w: number,
    h: number,
    z: number,
    res: number,
    draw: (g: CanvasRenderingContext2D, W: number, H: number) => void,
    glow = 0,
    dim = 0.5,
  ): { redraw: () => void; m: THREE.Mesh } {
    const c = canvas(Math.round(w * res), Math.round(h * res)),
      tx = this.own(new THREE.CanvasTexture(c));
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 4;
    const mt = this.own(
      new THREE.MeshStandardMaterial({
        map: tx,
        roughness: 0.8,
        emissive: glow ? 0xffffff : 0,
        emissiveMap: glow ? tx : null,
        emissiveIntensity: glow,
      }),
    );
    patch(mt, this.S, { snow: 0 });
    const m = new THREE.Mesh(this.own(new THREE.PlaneGeometry(w, h)), mt);
    // Helle Flaechen direkt unter Lampen sollen lesbar bleiben, nicht ausbrennen
    if (!glow) mt.color.setScalar(dim);
    m.position.z = z;
    o.add(m);
    const redraw = (): void => {
      draw(c.getContext('2d')!, c.width, c.height);
      tx.needsUpdate = true;
    };
    redraw();
    return { redraw, m };
  }
  attach(s: GameSession): void {
    this.clear();
    for (const p of [...(s.goal?.parts ?? []), ...s.things]) {
      const o = new THREE.Group(),
        f = this.make(p, o);
      this.root.add(o);
      this.list.push({ p, o, f });
      f(p, 1, 0);
    }
  }
  update(dt: number, t: number): void {
    for (const q of this.list) {
      const { p, o } = q;
      o.visible = p.on;
      if (!p.on) continue;
      o.position.set(p.x, p.y, p.z);
      o.rotation.y = p.yaw;
      q.f(p, dt, t);
    }
  }
  private make(p: Part, o: THREE.Group): Upd {
    const W = p.w ?? 1,
      H = p.h ?? 1,
      D = p.d ?? 0.1;
    let v = p.v;
    switch (p.kind) {
      case 'tag': {
        this.cyl(o, 'steel', 0, 0.03, 0.02, 0.006, 0.006, 0.05).rotation.x = 1.57;
        this.box(o, 'steel', 0, -0.03, 0.012, 0.012, 0.07, 0.006);
        const g = new THREE.Group();
        g.position.y = -0.11;
        o.add(g);
        this.box(g, 'brass', 0, 0, 0.012, 0.075, 0.09, 0.012);
        this.face(g, 0.07, 0.085, 0.0195, 1100, (c, w, h) => {
          c.fillStyle = '#b8944f';
          c.fillRect(0, 0, w, h);
          c.fillStyle = '#20180c';
          c.font = `700 ${h * 0.5}px Oswald, sans-serif`;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(p.text?.[0] ?? '', w / 2, h * 0.54, w * 0.92);
        });
        return () => {};
      }
      case 'sheet': {
        const b = this.box(o, 'paper', 0, 0, 0, W, 0.006, D);
        b.castShadow = false;
        for (let i = 0; i < 5; i++) this.box(o, 'dark', 0, 0.0035, -D * 0.34 + i * D * 0.16, W * (i ? 0.7 : 0.5), 0.0012, D * 0.02);
        return () => {};
      }
      case 'book':
        this.box(o, 'red', 0, 0.022, 0, 0.21, 0.044, 0.29);
        this.box(o, 'paper', 0.006, 0.022, 0, 0.205, 0.032, 0.28);
        return () => {};
      case 'parcel': {
        this.box(o, 'wood', 0, 0.13, 0, 0.42, 0.26, 0.3, [0.56, 0.43, 0.27]);
        this.box(o, 'paper', 0, 0.13, 0, 0.03, 0.268, 0.308);
        this.box(o, 'paper', 0, 0.13, 0, 0.428, 0.268, 0.025);
        const s = p.text?.[0] as Shape | undefined;
        if (s) {
          const g = new THREE.Group();
          g.position.set(0.1, 0.262, 0.06);
          g.rotation.x = -Math.PI / 2;
          o.add(g);
          this.face(g, 0.13, 0.13, 0.002, 700, (c, w, h) => {
            c.fillStyle = '#d9ccaa';
            c.fillRect(0, 0, w, h);
            shape(c, s, w / 2, h / 2, w * 0.32);
          });
        }
        return () => {};
      }
      case 'cloth': {
        // Stoffbahn mit Muster: Form und Farbe zugleich
        const s = (p.text?.[0] ?? 'raute') as Shape;
        this.face(o, W, H, 0, 220 / Math.max(W, 0.6), (c, w, h) => {
          c.fillStyle = '#d3c6a2';
          c.fillRect(0, 0, w, h);
          const n = Math.max(2, Math.round((W / H) * 2)),
            m = Math.max(1, Math.round((n * h) / w));
          for (let j = 0; j < m; j++)
            for (let i = 0; i < n; i++) shape(c, s, ((i + 0.5) * w) / n, ((j + 0.5) * h) / m, Math.min(w / n, h / m) * 0.34);
          c.fillStyle = SHAPE_COLOR[s];
          c.fillRect(0, 0, w, h * 0.05);
          c.fillRect(0, h * 0.95, w, h * 0.05);
        });
        ((o.children[0] as THREE.Mesh).material as THREE.Material).side = THREE.DoubleSide;
        return () => {};
      }
      case 'curtain': {
        const n = 64,
          g = this.own(new THREE.PlaneGeometry(1, H, n, 1)),
          a = g.attributes.position;
        for (let i = 0; i < a.count; i++)
          a.setXYZ(i, a.getX(i) + 0.5, a.getY(i) - H / 2, Math.sin((a.getX(i) + 0.5) * 62) * 0.045 * (a.getY(i) < 0 ? 1.15 : 0.8));
        g.computeVertexNormals();
        const m = new THREE.Mesh(g, this.mat('cream', p.tint ?? [0.5, 0.17, 0.13]));
        m.castShadow = m.receiveShadow = true;
        m.position.set(-W / 2, 0, 0);
        o.add(m);
        this.cyl(o, 'brass', 0, 0.03, 0, 0.014, 0.014, W + 0.2).rotation.z = 1.5708;
        return (q, dt) => {
          v = damp(v, q.v, 6, dt);
          m.scale.set(W * (0.16 + 0.84 * v), 1, 1.9 - 1.1 * v);
        };
      }
      case 'fuse':
        this.cyl(o, 'china', 0, 0.05, 0, 0.032, 0.03, 0.1);
        this.cyl(o, 'brass', 0, 0.105, 0, 0.022, 0.022, 0.02);
        this.cyl(o, 'brass', 0, -0.005, 0, 0.022, 0.022, 0.02);
        if (p.text) {
          // Papierfahne mit dem Zeichen; gross genug, um es aus zwei Schritten zu lesen
          const T = p.text;
          this.face(o, 0.15, 0.15, 0.05, 700, (g, w, h) => {
            g.fillStyle = '#e2d8b8';
            g.fillRect(0, 0, w, h);
            shape(g, T[0] as Shape, w / 2, h / 2, w * 0.34);
          }).m.position.y = 0.2;
        }
        return () => {};
      case 'cart': {
        // Korbwagen auf Rollen, darueber ein Berg Laken; das Zeichen sitzt auf beiden Laengsseiten
        for (const x of [-0.52, 0.52]) for (const z of [-0.33, 0.33]) this.box(o, 'steel', x, 0.55, z, 0.04, 0.9, 0.04);
        for (const y of [0.24, 0.98]) for (const z of [-0.33, 0.33]) this.box(o, 'steel', 0, y, z, 1.06, 0.04, 0.04);
        this.box(o, 'cream', 0, 0.6, 0, 1.0, 0.66, 0.62, [0.62, 0.58, 0.46]);
        for (const [x, y, r] of [
          [-0.22, 1.02, 0.1],
          [0.24, 1.06, -0.14],
          [0, 1.2, 0.05],
        ])
          this.box(o, 'cream', x, y, 0, 0.62, 0.2, 0.56, [0.9, 0.88, 0.8]).rotation.y = r;
        for (const x of [-0.42, 0.42]) this.cyl(o, 'dark', x, 0.07, 0, 0.07, 0.07, 0.6).rotation.x = Math.PI / 2;
        for (const s of [0, Math.PI]) {
          const q = new THREE.Group();
          q.rotation.y = s;
          o.add(q);
          this.face(q, 0.34, 0.34, 0.33, 420, (g, w, h) => {
            g.fillStyle = '#e2d8b8';
            g.fillRect(0, 0, w, h);
            shape(g, p.text![0] as Shape, w / 2, h / 2, w * 0.36);
          }).m.position.y = 0.66;
        }
        return () => {};
      }
      case 'coach': {
        const kind = p.text?.[1] ?? '';
        if (kind === 'lok') return this.loco(o, W, p.text?.[0] ?? '');
        if (kind.startsWith('gast')) return this.sleeper(o, W, p.text?.[0] ?? '', Number(kind.slice(4)));
        // Vorortzug: gestreckter Kasten, Fenster und Tueren auf einer gemeinsamen Leinwand
        this.box(o, 'dark', 0, 0.72, 0, W - 0.3, 0.5, 2.3);
        this.box(o, 'dark', 0, 2.3, 0, W - 0.2, 2.72, 2.78, [0.05, 0.12, 0.08]);
        this.box(o, 'steel', 0, 3.72, 0, W - 0.3, 0.18, 2.5, [0.16, 0.17, 0.17]);
        const wheels = [-W * 0.34 - 0.9, -W * 0.34 + 0.9, W * 0.34 - 0.9, W * 0.34 + 0.9].map((x) =>
          new THREE.CylinderGeometry(0.44, 0.44, 1.7, 12).rotateX(Math.PI / 2).translate(x, 0.46, 0),
        );
        o.add(new THREE.Mesh(this.own(mergeGeometries(wheels)), this.mat('dark')));
        wheels.forEach((q) => q.dispose());
        for (const s of [0, Math.PI]) {
          const q = new THREE.Group();
          q.rotation.y = s;
          o.add(q);
          this.face(
            q,
            W - 0.2,
            2.72,
            1.395,
            64,
            (g, w, h) => {
              g.fillStyle = '#1d3a28';
              g.fillRect(0, 0, w, h);
              g.fillStyle = '#b9a45a';
              g.fillRect(0, h * 0.62, w, h * 0.035);
              g.fillStyle = '#132a1c';
              for (let i = 0; i < 24; i++) g.fillRect((i * w) / 24, h * 0.7, 2, h * 0.3);
              const n = 9;
              for (let i = 0; i < n; i++) {
                const x = ((i + 0.5) * w) / n,
                  door = i === 1 || i === n - 2;
                g.fillStyle = '#0c1610';
                g.fillRect(x - w * 0.036, h * 0.16, w * 0.072, h * (door ? 0.78 : 0.4));
                const a = g.createLinearGradient(0, h * 0.18, 0, h * 0.54);
                a.addColorStop(0, i % 4 === 3 ? '#4a3a1c' : '#ffd890');
                a.addColorStop(1, i % 4 === 3 ? '#241c10' : '#b8803c');
                g.fillStyle = a;
                g.fillRect(x - w * 0.031, h * 0.19, w * 0.062, h * 0.34);
              }
              g.fillStyle = '#d8cfae';
              g.font = `600 ${h * 0.1}px Oswald, sans-serif`;
              g.textAlign = 'center';
              g.fillText(p.text?.[0] ?? '', w / 2, h * 0.1);
            },
            0.55,
          ).m.position.y = 2.3;
        }
        return () => {};
      }
      case 'gate': {
        // Zwei Gitterfluegel, die sich vom Betrachter weg oeffnen
        const L: THREE.Group[] = [];
        for (const s of [-1, 1]) {
          const a = new THREE.Group();
          a.position.x = (s * W) / 2;
          const n = Math.max(4, Math.round(W / 0.26));
          for (const y of [0.16, H * 0.55, H - 0.06]) this.box(a, 'dark', (-s * W) / 4, y, 0, W / 2, 0.05, 0.04);
          for (let i = 0; i <= n / 2; i++) this.box(a, 'dark', -s * ((i * W) / n), H / 2, 0, 0.026, H - (i % 2 ? 0 : 0.14), 0.026);
          o.add(a);
          L.push(a);
        }
        return (q, dt) => {
          v = damp(v, q.v, 2.6, dt);
          L[0].rotation.y = v * 1.5;
          L[1].rotation.y = -v * 1.5;
        };
      }
      case 'wheel': {
        // Umlenkscheibe: Kranz, sechs Speichen, eine cremeweisse Marke auf dem Kranz
        const a = new THREE.Group(),
          R = W / 2,
          rim = new THREE.Mesh(this.own(new THREE.TorusGeometry(R * 0.9, R * 0.085, 7, 28)), this.mat('steel'));
        rim.castShadow = true;
        a.add(rim);
        for (let i = 0; i < 3; i++) this.box(a, 'dark', 0, 0, 0, R * 1.7, 0.09, 0.07).rotation.z = (i * Math.PI) / 3;
        this.cyl(a, 'steel', 0, 0, 0, 0.16, 0.16, 0.24).rotation.x = Math.PI / 2;
        this.box(a, 'cream', 0, R * 0.9, 0.09, 0.2, 0.3, 0.06);
        this.box(a, 'red', 0, R * 0.9, 0.125, 0.08, 0.2, 0.02);
        o.add(a);
        v = p.v;
        return (q, dt) => {
          v = damp(v, q.v, 3.4, dt);
          a.rotation.z = -v * (Math.PI / 2);
        };
      }
      case 'board': {
        const T = p.text!;
        this.face(
          o,
          W,
          H,
          0.004,
          420,
          (g, w, h) => {
            g.fillStyle = '#24332e';
            g.fillRect(0, 0, w, h);
            g.strokeStyle = '#8d9a86';
            g.lineWidth = w * 0.008;
            g.strokeRect(w * 0.015, w * 0.015, w * 0.97, h - w * 0.03);
            g.fillStyle = '#e8e2cc';
            g.textBaseline = 'middle';
            g.font = `600 ${h * 0.11}px Oswald, sans-serif`;
            g.textAlign = 'center';
            g.fillText('СМЕНА · 21.VIII', w * 0.36, h * 0.12);
            for (let i = 0; i < 3; i++) {
              const y = h * (0.34 + i * 0.23);
              g.fillStyle = '#e2d8b8';
              g.fillRect(w * 0.05, y - h * 0.085, w * 0.075, h * 0.17);
              g.fillStyle = '#1c2622';
              g.font = `700 ${h * 0.13}px Oswald, sans-serif`;
              g.textAlign = 'center';
              g.fillText('АБВ'[i], w * 0.0875, y + h * 0.008);
              g.fillStyle = '#e8e2cc';
              g.textAlign = 'left';
              g.font = `500 ${h * 0.1}px Oswald, sans-serif`;
              g.fillText(T[i].toUpperCase(), w * 0.15, y);
              // Betriebslichter: gruen = Ersatzteile, rot = Posten
              for (const [k, c, fx] of [
                [Number(T[3]), '#58e06a', 0.5],
                [Number(T[4]), '#ff4a30', 0.58],
              ] as const) {
                g.fillStyle = k === i ? c : '#17201c';
                g.beginPath();
                g.arc(w * fx, y, h * 0.052, 0, 7);
                g.fill();
              }
            }
            // Musterkarte der passenden Sicherung
            g.fillStyle = '#e2d8b8';
            g.fillRect(w * 0.68, h * 0.24, w * 0.26, h * 0.62);
            g.fillStyle = '#4a3a24';
            g.font = `600 ${h * 0.075}px Oswald, sans-serif`;
            g.textAlign = 'center';
            g.fillText('ПРЕДОХР.', w * 0.81, h * 0.32);
            shape(g, T[5] as Shape, w * 0.81, h * 0.6, h * 0.17);
          },
          0,
          0.42,
        );
        return () => {};
      }
      case 'lampG': {
        const mt = this.own(new THREE.MeshBasicMaterial({ color: 0xffffff })),
          m = new THREE.Mesh(this.own(new THREE.SphereGeometry(W * 0.5, 12, 8)), mt),
          T = p.tint ?? [0.3, 1, 0.4];
        o.add(m);
        return (q, dt) => {
          v = damp(v, q.v, 18, dt);
          mt.color.setRGB(T[0] * (0.05 + v * 1.6), T[1] * (0.05 + v * 1.6), T[2] * (0.05 + v * 1.6));
        };
      }
      case 'lever': {
        this.box(o, 'steel', 0, 0, 0, 0.2, 0.34, 0.1);
        const a = new THREE.Group();
        a.position.z = 0.07;
        o.add(a);
        this.box(a, 'steel', 0, 0.19 * H, 0, 0.035, 0.38 * H, 0.03);
        this.cyl(a, 'red', 0, 0.42 * H, 0, 0.034, 0.028, 0.12);
        return (q, dt) => {
          v = damp(v, q.v, 7, dt);
          a.rotation.z = 0.8 - v * 1.6;
        };
      }
      case 'glass': {
        const g = this.own(new THREE.CylinderGeometry(0.034, 0.028, 0.1, 12, 1, true)),
          m = new THREE.Mesh(
            g,
            this.own(
              new THREE.MeshStandardMaterial({ color: 0xdfe8ea, roughness: 0.1, transparent: true, opacity: 0.45, side: THREE.DoubleSide }),
            ),
          );
        m.position.y = 0.05;
        const w = new THREE.Mesh(
            this.own(new THREE.CylinderGeometry(0.031, 0.027, 0.085, 12)),
            this.own(new THREE.MeshStandardMaterial({ color: 0x9fc4cc, roughness: 0.15, transparent: true, opacity: 0.75 })),
          ),
          jet = new THREE.Mesh(this.own(new THREE.CylinderGeometry(0.004, 0.006, 0.3, 6)), w.material);
        jet.position.y = 0.24;
        o.add(m, w, jet);
        return (q) => {
          w.visible = q.v > 0.02;
          w.scale.y = Math.max(0.02, q.v);
          w.position.y = 0.006 + 0.0425 * q.v;
          jet.visible = q.v > 0.02 && q.v < 0.98;
        };
      }
      case 'hatch': {
        // Brett am Thekenende, Scharnier links
        const a = new THREE.Group();
        o.add(a);
        this.box(a, 'wood', -0.23, 0, 0, 0.46, 0.035, 0.5);
        this.box(a, 'zinc', -0.03, 0.02, 0.16, 0.08, 0.008, 0.04);
        this.box(a, 'zinc', -0.03, 0.02, -0.16, 0.08, 0.008, 0.04);
        this.box(a, 'zinc', -0.4, 0.03, 0, 0.03, 0.03, 0.12);
        return (q, dt) => {
          v = damp(v, q.v, 7, dt);
          a.rotation.z = -v * 1.72;
        };
      }
      case 'coin':
        this.cyl(o, 'brass', 0, 0, 0, 0.012, 0.012, 0.003, 14);
        return () => {};
      case 'pointer': {
        const a = new THREE.Group();
        o.add(a);
        this.box(a, 'red', -0.06, 0, 0, 0.44, 0.07, 0.014);
        const s = new THREE.Mesh(this.own(new THREE.ConeGeometry(0.09, 0.16, 3).rotateZ(-Math.PI / 2).scale(1, 1, 0.12)), this.mat('red'));
        s.position.x = 0.22;
        a.add(s);
        return (q, dt) => {
          v = damp(v, q.v, 7, dt);
          a.rotation.z = Math.PI * (1 - v) + Math.sin(v * Math.PI) * 0.1;
        };
      }
      case 'scale': {
        const mt = this.own(new THREE.MeshBasicMaterial({ color: 0xffffff })),
          m = new THREE.Mesh(this.own(new THREE.PlaneGeometry(0.11, 0.06)), mt);
        o.add(m);
        return (q, dt) => {
          v = damp(v, q.v, 6, dt);
          mt.color.setRGB(0.25 + v * 1.5, 0.16 + v * 0.9, 0.05 + v * 0.3);
        };
      }
      case 'bar': {
        // Schranke: dreht um den Pfosten nach oben
        this.box(o, 'steel', 0, -0.4, 0, 0.12, 1.1, 0.12);
        const a = new THREE.Group();
        o.add(a);
        // Drei rote und drei helle Felder, je Farbe ein Koerper
        for (const c of [0, 1]) {
          const G = [0, 1, 2].map((i) => new THREE.BoxGeometry(W / 6, 0.09, 0.06).translate(((i * 2 + c + 0.5) * W) / 6, 0, 0)),
            m = new THREE.Mesh(this.own(mergeGeometries(G)), this.mat(c ? 'cream' : 'red'));
          G.forEach((q) => q.dispose());
          a.add(m);
        }
        return (q, dt) => {
          v = damp(v, q.v, 5, dt);
          a.rotation.z = v * 1.35;
        };
      }
      case 'hand': {
        const m = this.box(o, 'dark', 0, H * 0.42, 0, W, H, 0.012);
        m.castShadow = false;
        return (q) => {
          o.rotation.z = -q.v;
        };
      }
      case 'flap': {
        // Fallblatttafel: schwarze Klappen, weisse Schrift; beim Wechsel blaettern die Zeilen kurz durch
        this.box(o, 'dark', 0, 0, -0.06, W + 0.16, H + 0.16, 0.12);
        const rows = 5,
          cols = Math.max(13, ...(p.text ?? []).map((q) => q.length));
        let shown = p.text ?? [],
          spin = 0,
          tick = 0;
        const f = this.face(
          o,
          W,
          H,
          0.004,
          1024 / W,
          (c, w, h) => {
            c.fillStyle = '#0d0e10';
            c.fillRect(0, 0, w, h);
            const rh = h / rows,
              cw = w / cols;
            for (let j = 0; j < rows; j++) {
              const line = (shown[j] ?? '').padEnd(cols);
              for (let i = 0; i < cols; i++) {
                c.fillStyle = '#1c1e21';
                c.fillRect(i * cw + 2, j * rh + 4, cw - 4, rh - 8);
                let ch = line[i];
                if (spin > 0 && ch !== ' ' && (i * 7 + j * 13) % 10 < spin * 10)
                  ch = 'АБВГДЕЖЗИКЛМНОПРСТУ0123456789'[Math.floor((i * 17 + j * 5 + tick * 11) % 29)];
                c.fillStyle = j ? '#e9e2cd' : '#d8a53a';
                c.font = `600 ${rh * 0.66}px Oswald, sans-serif`;
                c.textAlign = 'center';
                c.textBaseline = 'middle';
                c.fillText(ch, (i + 0.5) * cw, (j + 0.54) * rh);
                c.fillStyle = 'rgba(0,0,0,.55)';
                c.fillRect(i * cw + 2, (j + 0.5) * rh - 1, cw - 4, 2);
              }
            }
          },
          0.5,
        );
        let acc = 0;
        return (q, dt) => {
          if (q.text && q.text.join() !== shown.join()) {
            shown = [...q.text];
            spin = 1;
          }
          if (spin <= 0) return;
          acc += dt;
          if (acc < 0.05) return;
          acc = 0;
          tick++;
          spin -= 0.05;
          f.redraw();
        };
      }
      case 'panel':
        this.box(o, 'dark', 0, 0, -0.012, W + 0.06, H + 0.06, 0.02);
        this.face(o, W, H, 0.004, 420 / Math.max(W, 0.5), (c, w, h) => {
          const q = drawPaper({
            id: p.id,
            kind: 'plan',
            title: { de: p.text![0], en: p.text![0], ru: p.text![0] },
            rows: p.text!.slice(1),
          });
          c.drawImage(q, 0, 0, w, h);
        });
        return () => {};
      case 'dial':
        this.cyl(o, 'dark', 0, 0, -0.03, W * 0.54, W * 0.54, 0.06, 32).rotation.x = Math.PI / 2;
        this.face(
          o,
          W,
          W,
          0.004,
          360 / W,
          (c, w) => {
            const r = w / 2;
            c.fillStyle = '#17181a';
            c.fillRect(0, 0, w, w);
            c.fillStyle = '#e8e2cc';
            c.beginPath();
            c.arc(r, r, r * 0.98, 0, 7);
            c.fill();
            for (let i = 0; i < 60; i++) {
              const a = (i / 60) * 6.2832,
                k = i % 5 ? 0.9 : 0.78;
              c.strokeStyle = '#1b1a17';
              c.lineWidth = i % 5 ? 2 : 7;
              c.beginPath();
              c.moveTo(r + Math.sin(a) * r * k, r - Math.cos(a) * r * k);
              c.lineTo(r + Math.sin(a) * r * 0.95, r - Math.cos(a) * r * 0.95);
              c.stroke();
            }
          },
          0.35,
        );
        return () => {};
      case 'crate': {
        // Bretterkiste: gemalte Planken auf allen Seiten, Zeichen auf jeder, damit man sie im Vorbeigehen lesen kann
        const txt = p.text ?? [],
          paint =
            (marks: boolean) =>
            (c: CanvasRenderingContext2D, w: number, h: number): void => {
              const n = Math.max(4, Math.round(h / 58)),
                T = p.tint ?? [0.42, 0.33, 0.22];
              for (let i = 0; i < n; i++) {
                const q = 0.72 + ((i * 37) % 11) / 34,
                  rgb = T.map((v2) => Math.round(255 * Math.min(1, v2 * q * 1.25)));
                c.fillStyle = `rgb(${rgb.join()})`;
                c.fillRect(0, (i * h) / n, w, h / n + 1);
                c.fillStyle = 'rgba(0,0,0,.18)';
                for (let k = 0; k < 9; k++)
                  c.fillRect(((k * 71 + i * 53) % 97) * (w / 97), (i * h) / n + ((k * 29) % 13) * (h / n / 14), w * 0.18, 1.5);
                c.fillStyle = 'rgba(0,0,0,.6)';
                c.fillRect(0, (i * h) / n, w, 3);
                c.fillStyle = 'rgba(20,18,14,.8)';
                for (const x of [0.05, 0.95]) c.fillRect(w * x - 3, ((i + 0.5) * h) / n - 3, 6, 6);
              }
              if (!marks) return;
              c.textAlign = 'center';
              c.textBaseline = 'middle';
              txt.forEach((q, i) => {
                const y = h * 0.14 + ((i + 0.5) * h * 0.72) / txt.length,
                  s = (h * 0.72) / txt.length;
                if (q.startsWith('^')) shape(c, q.slice(1) as Shape, w / 2, y, s * 0.4, '#12100c');
                else {
                  c.fillStyle = '#12100c';
                  c.font = `700 ${s * 0.78}px Oswald, sans-serif`;
                  c.fillText(q, w / 2, y + s * 0.04, w * 0.86);
                }
              });
            },
          all: { redraw: () => void }[] = [];
        for (const [r, w, d] of [
          [0, W, D],
          [Math.PI, W, D],
          [Math.PI / 2, D, W],
          [-Math.PI / 2, D, W],
        ] as const) {
          const g = new THREE.Group();
          g.rotation.y = r;
          g.position.y = H / 2;
          o.add(g);
          all.push(this.face(g, w, H, d / 2, 210, paint(true)));
        }
        const lid = new THREE.Group();
        lid.rotation.x = -Math.PI / 2;
        lid.position.y = H;
        o.add(lid);
        all.push(this.face(lid, W, D, 0, 120, paint(false)));
        for (const x of [-1, 1])
          for (const z of [-1, 1]) this.box(o, 'wood', (x * W) / 2, H / 2, (z * D) / 2, 0.12, H + 0.04, 0.12, [0.16, 0.12, 0.08]);
        for (const y of [0.05, H - 0.04]) {
          for (const z of [-1, 1]) this.box(o, 'wood', 0, y, (z * (D + 0.04)) / 2, W, 0.12, 0.05, [0.16, 0.12, 0.08]);
          for (const x of [-1, 1]) this.box(o, 'wood', (x * (W + 0.04)) / 2, y, 0, 0.05, 0.12, D, [0.16, 0.12, 0.08]);
        }
        let was = p.tint;
        return (q) => {
          if (q.tint === was) return;
          was = q.tint;
          all.forEach((f) => f.redraw());
        };
      }
      case 'hook': {
        // Seil vom Ausleger (Hoehe h ueber dem Haken) und der Haken selbst
        const r = this.cyl(o, 'dark', 0, 0.5, 0, 0.02, 0.02, 1, 6);
        this.box(o, 'steel', 0, 0.12, 0, 0.3, 0.34, 0.22);
        const k = new THREE.Mesh(this.own(new THREE.TorusGeometry(0.16, 0.035, 8, 18, 4.4)), this.mat('steel'));
        k.position.y = -0.16;
        o.add(k);
        return (q) => {
          r.scale.y = q.h ?? 5;
          r.position.y = (q.h ?? 5) / 2 + 0.25;
        };
      }
      case 'boom': {
        // Ausleger des Krans: Fachwerk in Laengsrichtung +x, Laenge folgt der Last
        const g = new THREE.Group();
        o.add(g);
        for (const [y, z] of [
          [0, -0.5],
          [0, 0.5],
          [1.1, 0],
        ] as const)
          this.box(g, 'steel', 0.5, y, z, 1, 0.12, 0.12);
        for (let i = 0; i < 9; i++)
          for (const s of [-1, 1]) this.box(g, 'steel', (i + 0.5) / 9, 0.55, s * 0.25, 0.012, 1.2, 0.08).rotation.x = s * 0.42;
        this.box(o, 'zinc', -1.2, 0.4, 0, 2.6, 2.0, 1.9, [0.42, 0.33, 0.12]);
        return (q) => void g.scale.set(q.w ?? 10, 1, 1);
      }
      case 'shutter': {
        // Rollgitter: haengt oben am Kasten und laeuft nach unten
        this.box(o, 'zinc', 0, H + 0.14, 0, W + 0.1, 0.32, 0.34);
        const n = Math.round(H / 0.14),
          g = this.own(new THREE.PlaneGeometry(W, 1, 1, n * 2)),
          a = g.attributes.position;
        for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i), a.getY(i) - 0.5, Math.floor(i / 2) % 2 ? 0.028 : -0.012);
        g.computeVertexNormals();
        const m = new THREE.Mesh(g, this.mat('zinc', p.tint));
        m.castShadow = m.receiveShadow = true;
        m.position.y = H;
        o.add(m);
        const bar = this.box(o, 'steel', 0, H, 0, W, 0.09, 0.07);
        return (q) => {
          m.scale.y = Math.max(0.03, q.v * H);
          bar.position.y = H - Math.max(0.03, q.v * H) + 0.04;
        };
      }
      case 'tram': {
        // Ganzer Wagen; er steht in Weltkoordinaten, die Gruppe bleibt im Ursprung
        const c = new Vehicle('tram', p.tint ? new THREE.Color(...p.tint).getHex() : 0x9c2f22, p.text?.[0] ?? '', 1, this.S);
        this.cars.push(c);
        this.root.add(c.root);
        let px = p.x,
          d = 0,
          u = 0;
        return (q, dt, t) => {
          const s = Math.abs(q.x - px) > 5 ? 0 : Math.abs(q.x - px),
            sp = dt > 0 ? s / dt : 0;
          px = q.x;
          d += s;
          const a = dt > 0 ? (sp - u) / dt : 0;
          u = sp;
          o.visible = false;
          c.root.visible = q.on;
          c.update(
            dt,
            t,
            { x: q.x, z: q.z, h: q.yaw, d, v: sp, a: Math.max(-2, Math.min(2, a)), steer: 0, door: q.v, light: 1, gate: 0 },
            () => q.y,
          );
        };
      }
      case 'set': {
        // Tornisterfunkgeraet: Blechgehaeuse, Skala, Knoepfe, Hoerer, Stabantenne
        const g: [number, number, number] = [0.2, 0.27, 0.18];
        this.box(o, 'dark', 0, 0.16, 0, 0.36, 0.32, 0.17, g);
        this.box(o, 'dark', 0, 0.33, 0, 0.38, 0.02, 0.19, [0.14, 0.19, 0.13]);
        this.box(o, 'cream', -0.06, 0.24, 0.087, 0.16, 0.07, 0.004);
        this.box(o, 'red', -0.03, 0.24, 0.0895, 0.004, 0.06, 0.002);
        for (const x of [-0.12, -0.03, 0.06, 0.13]) this.cyl(o, 'dark', x, 0.13, 0.098, 0.021, 0.021, 0.025, 12).rotation.x = Math.PI / 2;
        this.cyl(o, 'dark', 0.14, 0.72, -0.05, 0.005, 0.003, 0.8, 6);
        this.cyl(o, 'dark', 0.26, 0.05, 0.06, 0.034, 0.034, 0.2, 10).rotation.z = Math.PI / 2;
        return () => {};
      }
      case 'plate': {
        const t = p.tint ?? [0.93, 0.9, 0.82],
          light = t[0] + t[1] + t[2] > 1.5,
          ink = light ? '#16181c' : '#f3eee0',
          old = { t: p.text!.join('|') };
        this.box(o, 'dark', 0, 0, -0.01, W + 0.03, H + 0.03, 0.016);
        const F = this.face(o, W, H, 0.004, 300 / Math.max(W, H), (c, w, h) => {
          const [cap, big] = p.text!;
          c.fillStyle = `rgb(${t.map((v) => Math.round(v * 255)).join()})`;
          c.fillRect(0, 0, w, h);
          c.strokeStyle = ink;
          c.lineWidth = Math.min(w, h) * 0.022;
          c.strokeRect(w * 0.045, w * 0.045, w * 0.91, h - w * 0.09);
          const top = cap ? h * 0.24 : 0;
          c.fillStyle = ink;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          const fit = (v: string, max: number, y: number): void => {
            let k = max;
            do c.font = `600 ${k}px Oswald, sans-serif`;
            while (c.measureText(v).width > w * 0.84 && (k *= 0.92) > 8);
            c.fillText(v, w / 2, y);
          };
          if (cap) fit(cap, h * 0.15, h * 0.17);
          if (big.startsWith('^')) shape(c, big.slice(1) as Shape, w / 2, top + (h - top) / 2, Math.min(w, h - top) * 0.33);
          else fit(big, (h - top) * 0.78, top + (h - top) * 0.5);
        });
        return (q) => {
          const t2 = q.text!.join('|');
          if (t2 === old.t) return;
          old.t = t2;
          F.redraw();
        };
      }
      case 'needle': {
        // Messinstrument: Gehaeuse, Blatt, Zeiger
        this.cyl(o, 'dark', 0, 0, 0, W * 0.5, W * 0.5, 0.05, 20).rotation.x = Math.PI / 2;
        this.cyl(o, 'cream', 0, 0, 0.026, W * 0.43, W * 0.43, 0.004, 20).rotation.x = Math.PI / 2;
        for (let i = 0; i < 7; i++) {
          const a = -1.05 + i * 0.35,
            m = this.box(o, i > 4 ? 'red' : 'dark', Math.sin(a) * W * 0.36, Math.cos(a) * W * 0.36, 0.029, 0.007, W * 0.09, 0.002);
          m.rotation.z = -a;
        }
        const n = new THREE.Group();
        n.position.z = 0.032;
        o.add(n);
        this.box(n, 'red', 0, W * 0.17, 0, 0.008, W * 0.36, 0.003);
        return (q, dt, t) => {
          v = damp(v, q.v, 3.5, dt);
          n.rotation.z = 1.05 - v * 2.1 + Math.sin(t * 9) * 0.012 * (0.3 + v);
        };
      }
      case 'jet': {
        // Dampfstrahl: ein Dutzend Wolken laufen vom Leck weg, werden groesser und lichter
        if (!this.mist) {
          const c = document.createElement('canvas');
          c.width = c.height = 64;
          const g = c.getContext('2d')!,
            r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
          r.addColorStop(0, 'rgba(235,235,232,.85)');
          r.addColorStop(0.5, 'rgba(215,215,212,.35)');
          r.addColorStop(1, 'rgba(200,200,200,0)');
          g.fillStyle = r;
          g.fillRect(0, 0, 64, 64);
          this.mist = this.own(new THREE.CanvasTexture(c));
        }
        const P = Array.from({ length: 12 }, (_, i) => {
          const s = new THREE.Sprite(
            this.own(new THREE.SpriteMaterial({ map: this.mist!, transparent: true, depthWrite: false, opacity: 0 })),
          );
          s.material.rotation = i * 1.7;
          o.add(s);
          return s;
        });
        return (q, dt, t) => {
          v = damp(v, q.v, q.v > v ? 6 : 1.6, dt);
          P.forEach((s, i) => {
            const u = (t * 0.85 + i / 12) % 1;
            s.visible = v > 0.02;
            s.position.set(Math.sin(i * 2.4 + t) * 0.16 * u, Math.cos(i * 1.9) * 0.14 * u + u * u * 0.35, u * W);
            s.scale.setScalar(0.35 + u * 1.7);
            s.material.opacity = v * 0.62 * Math.min(1, u * 6) * (1 - u) ** 0.7;
          });
        };
      }
      case 'weight':
      case 'cabin': {
        const c: [number, number, number] = p.kind === 'cabin' ? [0.62, 0.16, 0.12] : [0.2, 0.36, 0.52];
        const L = 2.9,
          B = 2.1,
          hh = 2.25;
        this.box(o, 'dark', 0, -0.06, 0, L, 0.12, B);
        this.box(o, 'cream', 0, hh + 0.04, 0, L + 0.1, 0.1, B + 0.1);
        for (const z of [-1, 1]) {
          for (const [x, w] of z > 0
            ? [
                [-1.05, 0.8],
                [1.05, 0.8],
              ]
            : [[0, L]])
            this.box(o, 'red', x, 0.46, (z * B) / 2, w, 0.92, 0.05, c);
          this.box(o, 'cream', 0, hh - 0.12, (z * B) / 2, L, 0.24, 0.05);
        }
        for (const x of [-1, 1]) {
          this.box(o, 'red', (x * L) / 2, 0.46, 0, 0.05, 0.92, B, c);
          this.box(o, 'cream', (x * L) / 2, hh - 0.12, 0, 0.05, 0.24, B);
          for (const z of [-1, 1]) this.box(o, 'cream', (x * (L - 0.06)) / 2, 1.5, (z * (B - 0.04)) / 2, 0.07, 1.2, 0.07);
        }
        for (const x of [-0.62, 0.62]) this.box(o, 'cream', x, 1.5, B / 2, 0.06, 1.2, 0.05);
        // Gehaenge und Laufwerk
        this.box(o, 'steel', 0, hh + 0.75, 0, 0.12, 1.4, 0.16);
        this.box(o, 'steel', 0, hh + 1.5, 0, 1.5, 0.12, 0.2);
        for (const x of [-0.6, 0.6]) this.cyl(o, 'dark', x, hh + 1.62, 0, 0.14, 0.14, 0.1).rotation.x = 1.5708;
        const door = [
          this.box(o, 'red', -0.31, 1.0, B / 2 + 0.03, 0.6, 2.0, 0.04, c),
          this.box(o, 'red', 0.31, 1.0, B / 2 + 0.03, 0.6, 2.0, 0.04, c),
        ];
        const mt = this.own(new THREE.MeshBasicMaterial({ color: 0xffd79a })),
          lm = new THREE.Mesh(this.own(new THREE.SphereGeometry(0.09, 10, 8)), mt);
        lm.position.set(0, hh - 0.08, 0);
        o.add(lm);
        return (q, dt, t) => {
          v = damp(v, q.v, 5, dt);
          door[0].position.x = -0.31 - v * 0.6;
          door[1].position.x = 0.31 + v * 0.6;
          o.rotation.z = Math.sin(t * 1.1) * 0.012;
        };
      }
    }
  }
  private cars: Vehicle[] = [];
  private mist: THREE.Texture | null = null;
  private clear(): void {
    this.cars.forEach((v) => v.dispose());
    this.cars = [];
    this.root.clear();
    this.list = [];
    this.res.forEach((r) => r.dispose());
    this.res = [];
    this.mist = null;
    this.mats.clear();
  }
  dispose(): void {
    this.clear();
    this.root.removeFromParent();
  }
}
