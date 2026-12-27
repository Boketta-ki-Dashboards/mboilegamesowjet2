import { angDiff, clamp } from '../engine/math';
import type { BuiltLevel } from '../levels/types';
import type { Pt2 } from './night';
import { along, RIDE, type RideKind, type RidePose } from './film';

/** Linienbus, der waehrend des Spiels vorfaehrt. `path` in Fahrtrichtung, `stop` = Fahrzeugmitte beim Halt. */
export interface ShuttleDef {
  path: Pt2[];
  stop: Pt2;
  side: 1 | -1;
  tint: number;
  plate: string;
  /** Ohne Angabe der Linienbus */ kind?: RideKind;
  /** Sekunden mit offener Tuer */ stand?: number;
  /** haelt nicht, faehrt nur vorbei */ through?: boolean;
}
export type BusState = 'none' | 'in' | 'open' | 'close' | 'out' | 'back';
interface Who {
  x: number;
  z: number;
}
const TOP = 8.6,
  BRAKE = 1.7,
  STAND = 9;
/**
 * Fahrt des Busses im Takt der Simulation: er kommt aus dem Nebel, haelt weich, oeffnet, wartet und faehrt weiter.
 * Er haelt fuer jeden, der im Weg steht, und er schiebt niemanden um.
 */
export class Shuttle {
  state: BusState = 'none';
  /** Meter auf der Strecke */ d = 0;
  v = 0;
  private a = 0;
  private t = 0;
  private door = 0;
  private readonly stopD: number;
  private readonly endD: number;
  /** Masse des Fahrzeugs */ readonly R: (typeof RIDE)[RideKind];
  constructor(
    readonly q: ShuttleDef,
    private L: BuiltLevel,
  ) {
    this.R = RIDE[q.kind ?? 'bus'];
    let best = 1e9,
      s = 0;
    for (let d = 0; d < 400; d += 0.25) {
      const p = along(q.path, d),
        e = Math.hypot(p.x - q.stop[0], p.z - q.stop[1]);
      if (e < best) [best, s] = [e, d];
    }
    this.stopD = s;
    let l = 0;
    while (Math.hypot(along(q.path, l + 1).x - along(q.path, l).x, along(q.path, l + 1).z - along(q.path, l).z) > 0.01 && l < 400) l++;
    this.endD = l;
  }
  get active(): boolean {
    return this.state !== 'none';
  }
  get doorPos(): Pt2 {
    const p = this.at(this.stopD),
      R = this.R,
      lz = this.q.side * (R.w + 0.9);
    return [p.x + R.door * Math.cos(p.h) + lz * Math.sin(p.h), p.z - R.door * Math.sin(p.h) + lz * Math.cos(p.h)];
  }
  private at(d: number): { x: number; z: number; h: number } {
    const ax = this.R.L * 0.3,
      p = along(this.q.path, d),
      f = along(this.q.path, d + ax),
      r = along(this.q.path, Math.max(0, d - ax));
    return { x: p.x, z: p.z, h: d < ax ? p.h : Math.atan2(-(f.z - r.z), f.x - r.x) };
  }
  private hiddenAt(d: number, p: Who & { eye: number }): boolean {
    const q = along(this.q.path, d),
      far = Math.hypot(q.x - p.x, q.z - p.z);
    if (far > this.L.def.env.vis * 1.3) return true;
    const y = this.L.b.baseH(q.x, q.z);
    return far > 16 && [-5, 0, 5].every((k) => [1, 2.6].every((e) => !this.see(p, along(this.q.path, Math.max(0, d + k)), y + e)));
  }
  private see(p: Who & { eye: number }, q: Who, y: number): boolean {
    return this.L.b.col.los(p.x, p.eye, p.z, q.x, y, q.z);
  }
  /** Kann er von hier aus auch ungesehen wieder verschwinden? */
  clears(p: Who & { eye: number }): boolean {
    return this.hiddenAt(this.endD - 0.6, p);
  }
  /** Losfahren, moeglichst nah, aber ausser Sicht. false = er kaeme aus dem Nichts, also diesmal nicht. */
  start(p: Who & { eye: number }): boolean {
    // Kurze Strecke: er faehrt am Anfang los, langsamer
    for (let d = this.stopD - 34 >= 0 || this.stopD < 18 ? this.stopD - 34 : 0; d >= 0; d -= 5)
      if (this.hiddenAt(d, p)) {
        Object.assign(this, { state: 'in', d, v: Math.min(TOP * 0.8, Math.sqrt(2 * BRAKE * 0.7 * (this.stopD - d))), a: 0, t: 0, door: 0 });
        return true;
      }
    return false;
  }
  /** Schaltet um und meldet einmalig, wenn die Tueren offen sind (true). */
  update(dt: number, p: Who & { eye: number }, folk: readonly Who[]): boolean {
    if (this.state === 'none') return false;
    this.t += dt;
    let want = 0,
      opened = false;
    if (this.state === 'in') {
      const left = this.stopD - this.d;
      want = Math.min(TOP, Math.sqrt(Math.max(0, 2 * BRAKE * 0.8 * left)) + 0.12);
      if (this.q.through) {
        want = TOP * 0.7;
        if (left < 3) Object.assign(this, { state: 'out', t: 0 });
      } else if (left < 0.06) Object.assign(this, { state: 'open', t: 0, v: 0, a: 0, d: this.stopD });
    } else if (this.state === 'open') {
      const was = this.door;
      this.door = clamp(this.t / 1.1, 0, 1);
      opened = was < 1 && this.door === 1;
      if (this.t > (this.q.stand ?? STAND)) Object.assign(this, { state: 'close', t: 0 });
    } else if (this.state === 'close') {
      this.door = 1 - clamp(this.t / 1.1, 0, 1);
      if (this.t > 1.8) Object.assign(this, { state: 'out', t: 0 });
    } else if (this.state === 'back') {
      want = 3.4;
      if ((this.t > 2 && this.hiddenAt(this.d, p)) || this.d < 1) {
        // Am Anfang der Strecke steht er im Dunst, wo er hergekommen ist; sieht ihn dort noch jemand, faehrt er wieder vor
        if (this.hiddenAt(this.d, p)) {
          this.state = 'none';
          return false;
        }
        Object.assign(this, { state: 'out', t: 0, v: 0 });
      }
    } else {
      want = Math.min(TOP, Math.sqrt(2 * BRAKE * Math.max(0, this.endD - 0.5 - this.d)));
      if (this.t > 6 && this.hiddenAt(this.d, p)) {
        this.state = 'none';
        return false;
      }
      // Am Ende der Strecke und noch immer im Blick: Er blockiert nicht die Strasse, sondern setzt zurueck, bis ihn niemand sieht
      this.wait = this.q.kind && this.d > this.endD - 1.2 ? this.wait + dt : Math.min(0, this.wait);
      // Ebenso, wenn jemand beharrlich vor der Stossstange steht: erst hupt er (everyday.ts), dann weicht er
      if (this.wait > 5 || (this.q.kind && this.held > 7)) Object.assign(this, { state: 'back', t: 0, v: 0, wait: 0, held: 0 });
    }
    if (this.state === 'back') {
      const wait = this.blocked([p, ...folk]);
      if (wait) want = 0;
      // Hinter ihm geht jemand: Er macht nach vorn Platz, statt ihm die Strasse zu versperren
      this.held = wait ? this.held + dt : 0;
      if (this.held > 2.5) Object.assign(this, { state: 'out', t: 0, v: 0, held: 0, wait: -8 });
      const a = clamp((want - this.v) / Math.max(dt, 1e-4), -4.5, 0.9);
      this.a = -a;
      this.v = Math.max(0, this.v + a * dt);
      this.d = Math.max(0, this.d - this.v * dt);
    }
    if (this.state === 'in' || this.state === 'out') {
      const wait = this.blocked([p, ...folk]);
      this.held = wait && this.v < 0.1 ? this.held + dt : 0;
      if (wait) want = 0;
      const a = clamp((want - this.v) / Math.max(dt, 1e-4), want === 0 ? -4.5 : -BRAKE * 1.4, 1.5);
      this.a = a;
      this.v = Math.max(0, this.v + a * dt);
      this.d = Math.min(this.d + this.v * dt, this.state === 'in' ? this.stopD : this.endD);
    }
    return opened;
  }
  /** Sekunden, die er schon hinter jemandem wartet */ held = 0;
  /** Sekunden, die er sichtbar am Ende der Strecke steht */ private wait = 0;
  /** Steht jemand vor dem Bus? Vorausschau = Bremsweg plus Abstand. */
  blocked(W: readonly Who[]): boolean {
    const q = this.at(this.d),
      c = Math.cos(q.h),
      s = Math.sin(q.h),
      reach = this.R.L / 2 + 1.8 + (this.v * this.v) / 8;
    return W.some((w) => {
      const dx = w.x - q.x,
        dz = w.z - q.z,
        // Rueckwaerts zaehlt, was hinter ihm steht
        f = (dx * c - dz * s) * (this.state === 'back' ? -1 : 1),
        l = dx * s + dz * c;
      return f > 0 && f < reach && Math.abs(l) < this.R.w + 0.55;
    });
  }
  /** Koerper des Busses: verschiebt einen Punkt seitlich nach draussen. */
  push(w: Who, r = 0.34): boolean {
    if (this.state === 'none') return false;
    const q = this.at(this.d),
      c = Math.cos(q.h),
      s = Math.sin(q.h),
      dx = w.x - q.x,
      dz = w.z - q.z,
      f = dx * c - dz * s,
      l = dx * s + dz * c,
      X = this.R.L / 2 + r - Math.abs(f),
      Z = this.R.w + r - Math.abs(l);
    if (X <= 0 || Z <= 0) return false;
    const nf = X < Z ? f + Math.sign(f || 1) * X : f,
      nl = X < Z ? l : l + Math.sign(l || 1) * Z;
    w.x = q.x + nf * c + nl * s;
    w.z = q.z - nf * s + nl * c;
    return true;
  }
  pose(): RidePose {
    const p = this.at(this.d),
      f = along(this.q.path, this.d + this.R.L * 0.3);
    return {
      x: p.x,
      z: p.z,
      h: p.h,
      d: this.d,
      v: this.state === 'back' ? -this.v : this.v,
      a: this.a,
      steer: clamp(angDiff(p.h, f.h) * 1.3, -0.5, 0.5),
      door: this.door,
      light: 1,
      gate: 0,
    };
  }
}
