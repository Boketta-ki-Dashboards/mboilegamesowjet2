import * as THREE from 'three';
import type { BuiltLevel } from '../levels/types';
import type { GameSession } from '../gameplay/session';
import { doorAt, kerbside, ride, RIDE, SHOT, type Film } from '../gameplay/film';
import { clamp, lerp, smooth } from '../engine/math';
import type { LevelView } from './levelview';
import { patch } from './material';
import { Vehicle } from './vehicle';

const V = new THREE.Vector3(),
  W = new THREE.Vector3(),
  Q = new THREE.Quaternion();
/** Fahrzeug, Tor und Kamera der Abfahrt. Das Fahrzeug steht schon waehrend des Spiels mit offener Tuer am Platz. */
export class FilmView {
  readonly root = new THREE.Group();
  private cars: Vehicle[] = [];
  private gate: { l: THREE.Group; r: THREE.Group } | null = null;
  private res: { dispose(): void }[] = [];
  readonly f: Film;
  /** Lichtstaerke im Wagen, fuer die eine Punktleuchte */ light = 1;
  /** Zieltafel dieser Nacht */
  attach(plate: string): void {
    this.cars[0].relabel(plate);
  }
  constructor(
    private L: BuiltLevel,
    lv: LevelView,
    f: Film = L.def.night.film,
  ) {
    this.f = f;
    this.cars.push(new Vehicle(f.kind, f.tint, f.plate, f.side, lv.shared, false, f.poles));
    if (f.kind === 'train') this.cars.push(new Vehicle('train', f.tint, '', f.side, lv.shared, true));
    this.cars.forEach((c) => this.root.add(c.root));
    if (f.gate) {
      const m = new THREE.MeshStandardMaterial({ color: 0x39463f, roughness: 0.6, metalness: 0.4 });
      patch(m, lv.shared, { snow: 0.4 });
      this.res.push(m);
      const w = f.gate.w / 2,
        g = new THREE.BoxGeometry(1, 1, 1);
      this.res.push(g);
      const leaf = (s: 1 | -1): THREE.Group => {
        const o = new THREE.Group(),
          b = (x: number, y: number, sx: number, sy: number, sz = 0.06): void => {
            const q = new THREE.Mesh(g, m);
            q.position.set(x, y, 0);
            q.scale.set(sx, sy, sz);
            q.castShadow = true;
            o.add(q);
          };
        b(-s * w * 0.5, 0.25, w, 0.1);
        b(-s * w * 0.5, 2.15, w, 0.1);
        for (let i = 0; i <= 12; i++) b(-s * ((w * i) / 12), 1.2, i % 12 ? 0.035 : 0.1, 1.95, i % 12 ? 0.035 : 0.08);
        b(-s * w * 0.5, 1.2, w, 0.05);
        o.position.set(s * w, 0, 0);
        return o;
      };
      const base = new THREE.Group();
      base.position.set(f.gate.x, L.b.baseH(f.gate.x, f.gate.z), f.gate.z);
      base.rotation.y = f.gate.yaw;
      this.gate = { l: leaf(-1), r: leaf(1) };
      base.add(this.gate.l, this.gate.r);
      this.root.add(base);
    }
    this.pose(0, 0, -1);
  }
  private ground = (x: number, z: number): number => this.L.b.baseH(x, z);
  /** Oeffnung der Tuer am wartenden Fahrzeug */ private open = 0;
  /** Im Spiel: Die Tuer geht auf, sobald der Spieler in die Naehe kommt */
  hail(dt: number, clock: number, on: boolean): void {
    if (!on || this.open >= 1 || !this.root.visible) return;
    this.open = Math.min(1, this.open + dt / 0.9);
    this.pose(dt, clock, -1);
  }
  /** Zustand zur Filmzeit t; negative Zeiten = geparkt. */
  pose(dt: number, clock: number, t: number): void {
    const f = this.f,
      p = ride(f, t);
    if (t < 0) p.door = smooth(0, 1, this.open);
    this.light = p.light;
    if (t >= 0) this.root.visible = true;
    this.cars[0].update(dt, clock, p, this.ground, f.y);
    if (this.cars[1]) {
      // Zweiter Wagen: derselbe Weg, eine Wagenlaenge dahinter
      const gap = RIDE.train.L + 0.7,
        q = ride({ ...f, path: [[f.board[0] - Math.cos(f.board[2]) * gap, f.board[1] + Math.sin(f.board[2]) * gap], ...f.path] }, t);
      this.cars[1].update(dt, clock, { ...q, h: p.h * 0.5 + q.h * 0.5 }, this.ground, f.y);
    }
    if (this.gate) {
      this.gate.l.rotation.y = p.gate * 1.45;
      this.gate.r.rotation.y = -p.gate * 1.45;
    }
  }
  near(x: number, z: number, vis: number): void {
    this.root.visible = Math.hypot(x - this.f.board[0], z - this.f.board[1]) < vis + RIDE[this.f.kind].L;
  }
  /** Punkt im Wagen in Weltkoordinaten. */
  inside(x: number, y: number, z: number, o: THREE.Vector3): THREE.Vector3 {
    this.cars[0].root.updateMatrixWorld(true);
    return this.cars[0].root.localToWorld(o.set(x, y, z));
  }
  private kerb: { x: number; y: number; z: number } | null = null;
  /** Freier Standort an der Haltestelle mit Blick auf Tuer und Fahrzeug, Werte in film.ts */
  place(): { x: number; y: number; z: number } {
    return kerbside(this.f, this.L.b, this.L.b.exit);
  }
  /** Kamera zur Filmzeit t. `still`: ruhige, stehende Einstellungen statt Fahrten. */
  shoot(cam: THREE.PerspectiveCamera, t: number, clock: number, s: GameSession, still: boolean): void {
    const f = this.f,
      R = RIDE[f.kind],
      b = this.L.b,
      gy = f.y === undefined ? this.ground(f.board[0], f.board[1]) : f.y,
      P = s.player;
    if (t < SHOT.inside) {
      // Vom letzten Schritt des Spielers auf die offene Tuer zu, dann die Stufe hinauf
      const a = doorAt(f, 1.9),
        d = doorAt(f, -0.3),
        h = f.board[2],
        k = still ? 0.75 : smooth(0, 1.95, t),
        // In einen Wagen ohne Stufe beugt man sich nur hinein
        up = still || f.kind === 'car' || f.kind === 'truck' ? 0 : smooth(1.75, 2.7, t),
        // Liegt der Anleger weiter weg, beginnt die Einstellung ein paar Meter vor der Tuer: der Schnitt ueberbrueckt den Rest
        l = Math.hypot(P.x - a.x, P.z - a.z),
        m = Math.min(1, 7 / Math.max(l, 0.01));
      V.set(a.x + (P.x - a.x) * m * (1 - k), 0, a.z + (P.z - a.z) * m * (1 - k));
      const g = Math.max(P.y, b.baseH(V.x, V.z));
      V.y = g + 1.64 + (still ? 0 : -Math.abs(Math.sin(t * 8.6)) * 0.035);
      // Tuer und Mischa daneben gemeinsam im Bild
      W.set(d.x - Math.cos(h) * 0.42, gy + R.step + 0.72, d.z + Math.sin(h) * 0.42);
      if (up) {
        const q = doorAt(f, 0.15);
        V.x = lerp(V.x, q.x, up);
        V.z = lerp(V.z, q.z, up);
        V.y = lerp(V.y, gy + R.step + 1.5, up);
        W.x = lerp(W.x, doorAt(f, -2.4).x - Math.cos(h) * 1.6, up);
        W.z = lerp(W.z, doorAt(f, -2.4).z + Math.sin(h) * 1.6, up);
        W.y = lerp(W.y, gy + R.step + 1.25, up);
      }
      cam.position.copy(V);
      cam.lookAt(W);
      cam.fov = 66;
    } else if (t < SHOT.out) {
      // Vom Platz aus: erst die Tuer, die sich schliesst, dann durch die beschlagene Scheibe zurueck zum Ausgang
      const u = (t - SHOT.inside) / (SHOT.out - SHOT.inside),
        e = b.exit,
        turn = still ? 1 : smooth(SHOT.pan - 0.5, SHOT.pan + 0.5, t);
      this.inside(R.seat[0], R.seat[1], R.seat[2] * -f.side, V);
      cam.position.copy(V);
      if (!still) cam.position.y += Math.sin(clock * 1.3) * 0.006;
      W.set(e.x, Math.max(e.y, 0) + 1.15, e.z);
      cam.lookAt(W);
      if (turn < 1) {
        Q.copy(cam.quaternion);
        this.inside(R.door, R.step + 1.05, f.side * R.w, W);
        cam.lookAt(W);
        cam.quaternion.slerp(Q, turn);
      }
      cam.fov = still ? 52 : lerp(60, 49, smooth(0, 1, u));
    } else if (t < SHOT.rise) {
      // An der Haltestelle: Das Fahrzeug zieht an, der Beamte kommt zu spaet
      const K = (this.kerb ??= this.place()),
        u = smooth(SHOT.out, SHOT.rise, t),
        car = this.cars[0].root.position,
        d = doorAt(f, 1.2);
      cam.position.set(K.x, K.y + (still ? 0 : u * 0.35), K.z);
      V.set(car.x, car.y + R.step + 0.7, car.z);
      W.set(d.x, gy + 1.1, d.z).lerp(V, still ? 0.5 : 0.35 + 0.4 * u);
      cam.lookAt(W);
      cam.fov = lerp(62, 54, still ? 0.5 : u);
    } else {
      const t0 = f.stay?.until ?? SHOT.rise,
        u = clamp((t - t0) / (SHOT.end - t0), 0, 1),
        k = still ? 0.55 : smooth(0.06, 0.95, u),
        c = f.crane,
        car = this.cars[0].root.position,
        at = still ? 0.55 : smooth(0.3, 0.92, u);
      cam.position.set(lerp(c.from[0], c.to[0], k), lerp(c.from[1], c.to[1], k ** 0.85), lerp(c.from[2], c.to[2], k));
      cam.position.y += Math.max(0, this.ground(c.from[0], c.from[2])) * (1 - k * 0.5);
      V.set(car.x, car.y + 1.5, car.z);
      W.set(...c.look);
      if (!f.stay) W.lerp(V, smooth(0, 0.25, u));
      else if (!still) W.x += Math.sin(clock * 0.5) * 0.12;
      W.lerp(V.set(...c.end), at * 0.86);
      cam.lookAt(W);
      cam.fov = lerp(50, 60, k);
    }
    cam.near = t >= SHOT.inside - 0.6 && t < SHOT.out ? 0.04 : 0.1;
    cam.far = t >= SHOT.rise ? 420 : cam.far;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  dispose(): void {
    this.cars.forEach((c) => c.dispose());
    this.res.forEach((r) => r.dispose());
    this.root.removeFromParent();
  }
}
