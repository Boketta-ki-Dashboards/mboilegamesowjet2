import { clamp } from '../engine/math';
import { RIDE } from './film';

/** Strassenbahn auf gerader Strecke entlang x: faehrt hin und zurueck, haelt, wartet auf jeden, der im Weg steht. */
export interface LineDef {
  /** Gleismitte fuer die Fahrt nach Osten und nach Westen (Rechtsverkehr) */ z: [number, number];
  /** Ende der sichtbaren Strecke im Westen und Osten */ x: [number, number];
  /** Haltestellen (Wagenmitte) */ stops: number[];
  dwell: number;
  /** Sekunden ausser Sicht vor der Rueckfahrt */ away: number;
  top: number;
}
interface Body {
  x: number;
  z: number;
}
const A = 1.1,
  BRAKE = 2.1,
  L = RIDE.tram.L / 2,
  W = RIDE.tram.w;
export class LineTram {
  x: number;
  /** 1 = nach Osten */ dir: 1 | -1 = 1;
  v = 0;
  door = 0;
  state: 'run' | 'stand' | 'away' = 'away';
  /** Sekunden im Zustand */ t = 0;
  /** gefahrene Meter */ d = 0;
  /** steht, weil jemand im Gleis ist */ held = false;
  /** An dieser Haltestelle steht er gerade; -1 = nirgends */ at = -1;
  private last = -1;
  /** So lange steht er schon vor jemandem */ private wait = 0;
  constructor(
    readonly q: LineDef,
    /** Sekunden bis zur ersten Fahrt */ first = 4,
  ) {
    this.x = q.x[0] - 8;
    this.t = q.away - first;
  }
  get z(): number {
    return this.q.z[this.dir > 0 ? 0 : 1];
  }
  /** Fahrtrichtung wie in film.ts: 0 = Osten */
  get h(): number {
    return this.dir > 0 ? 0 : Math.PI;
  }
  get seen(): boolean {
    return this.state !== 'away';
  }
  /** Meldet 'stop' beim Oeffnen der Tueren, 'bell' beim Anfahren oder wenn jemand im Weg steht */
  update(dt: number, folk: readonly Body[]): 'stop' | 'bell' | 'go' | null {
    const q = this.q;
    this.t += dt;
    if (this.state === 'away') {
      if (this.t < q.away) return null;
      this.state = 'run';
      this.t = 0;
      this.v = q.top;
      this.last = -1;
      return 'bell';
    }
    if (this.state === 'stand') {
      this.v = 0;
      this.door = clamp(Math.min(this.t / 1, (q.dwell - this.t) / 1), 0, 1);
      if (this.t < q.dwell) return null;
      this.state = 'run';
      this.t = 0;
      this.last = this.at;
      this.at = -1;
      return 'go';
    }
    const s = this.dir,
      // Naechster Halt voraus
      S = q.stops.map((x, i) => ({ i, d: (x - this.x) * s })).filter((k) => k.d > -0.3 && k.i !== this.last),
      n = S.sort((a, b) => a.d - b.d)[0];
    let want = q.top;
    if (n) want = Math.min(want, Math.sqrt(Math.max(0, 2 * A * n.d)) + 0.1);
    // Wer im Gleis steht, wird gesehen: Er bremst rechtzeitig und klingelt
    let free = 99;
    for (const p of folk) {
      if (Math.abs(p.z - this.z) > W + 0.45) continue;
      const d = (p.x - this.x) * s - L;
      if (d > -1 && d < free) free = d;
    }
    const was = this.held;
    this.held = free < this.v ** 2 / (2 * BRAKE) + 2.2;
    this.wait = this.held && (this.v < 0.3 || this.wait > 2.5) ? this.wait + dt : 0;
    // Klingeln, warten, dann im Schritt weiter: Wer stehen bleibt, wird sanft beiseitegeschoben, niemand sperrt die Strecke
    if (this.held) want = this.wait > 2.5 ? 0.8 : Math.min(want, Math.sqrt(Math.max(0, 2 * BRAKE * (free - 1.3))));
    if (this.wait > 2.5) this.wait = 2.6;
    this.v += clamp(want - this.v, -BRAKE * 1.6 * dt, A * dt);
    if (this.v < 0.02 && want < 0.05) this.v = 0;
    this.x += this.v * s * dt;
    this.d += this.v * dt;
    if (n && Math.abs(n.d) < 0.18 && this.v < 0.5) {
      this.x = q.stops[n.i];
      this.v = 0;
      this.state = 'stand';
      this.t = 0;
      this.at = n.i;
      return 'stop';
    }
    if (s > 0 ? this.x > q.x[1] + 8 : this.x < q.x[0] - 8) {
      this.state = 'away';
      this.t = 0;
      this.dir = s > 0 ? -1 : 1;
      this.v = 0;
    }
    return this.held && !was ? 'bell' : null;
  }
  /** Steht er gerade zwischen zwei Punkten? */
  between(ax: number, az: number, bx: number, bz: number): boolean {
    if (!this.seen) return false;
    let t0 = 0,
      t1 = 1;
    for (const [a, b, c, h] of [
      [ax, bx, this.x, L],
      [az, bz, this.z, W],
    ]) {
      const d = b - a;
      if (Math.abs(d) < 1e-6) {
        if (Math.abs(a - c) > h) return false;
        continue;
      }
      const u = (c - h - a) / d,
        w = (c + h - a) / d;
      t0 = Math.max(t0, Math.min(u, w));
      t1 = Math.min(t1, Math.max(u, w));
    }
    return t0 < t1;
  }
  /** Niemand geht durch den Wagen hindurch. */
  push(p: Body, r = 0.34): boolean {
    if (!this.seen) return false;
    const dx = p.x - this.x,
      dz = p.z - this.z,
      ox = L + r - Math.abs(dx),
      oz = W + r - Math.abs(dz);
    if (ox <= 0 || oz <= 0) return false;
    if (oz < ox) p.z += oz * (dz < 0 ? -1 : 1);
    else p.x += ox * (dx < 0 ? -1 : 1);
    return true;
  }
  /** Abstand eines Punktes zum Wagen */
  dist(x: number, z: number): number {
    return Math.hypot(Math.max(0, Math.abs(x - this.x) - L), Math.max(0, Math.abs(z - this.z) - W));
  }
  /** Platz vor der offenen vorderen Tuer, auf dem Gehsteig rechts in Fahrtrichtung */
  get step(): { x: number; z: number } {
    return { x: this.x + this.dir * RIDE.tram.door, z: this.z + this.dir * (W + 0.75) };
  }
}
