import { clamp, damp } from '../engine/math';
import { type CollisionWorld, MAX_DROP, type Surface } from '../world/collision';

export interface MoveInput {
  mx: number;
  mz: number;
  sprint: boolean;
  crouch: boolean;
}
export const WALK = 2.95,
  SPRINT = 4.55,
  CROUCH = 1.45,
  RADIUS = 0.3,
  /** Verzoegerung der Erholung nach dem Sprint in Sekunden */ REST = 0.6;
export class Player {
  x = 0;
  y = 0;
  z = 0;
  yaw = 0;
  pitch = 0;
  vx = 0;
  vz = 0;
  speed = 0;
  crouch = 0;
  sprinting = false;
  stamina = 1;
  /** Faktor auf die Erholung, z. B. durch Belastung in der Zone */ breath = 1;
  /** Voruebergehende Wirkungen aus der Tasche (satchel.ts); 1 = keine */ boost = { walk: 1, sprint: 1, regen: 1, drain: 1 };
  exhausted = false;
  bob = 0;
  moved = 0;
  surface: Surface = 'snow';
  zone = 0;
  /** weich nachgefuehrte Fusshoehe fuer die Kamera */ vy = 0;
  /** Gangwerte dieses Laufs (Ausruestung); 1 bzw. 0 = Grundwert */ gait = { walk: 1, sprint: 1, regen: 0 };
  /** Schock nach einem Geist: so viele Sekunden kann er nicht rennen; Gehen bleibt moeglich (spirits.ts) */ shock = 0;
  /** Sekunden, bis die Erholung nach einem Sprint einsetzt */ private rest = 0;
  constructor(public staminaMul = 1) {}
  get eye(): number {
    return this.y + this.eyeH;
  }
  get eyeH(): number {
    return 1.64 - 0.62 * this.crouch;
  }
  get height(): number {
    return 1.76 - 0.66 * this.crouch;
  }
  place(x: number, y: number, z: number, yaw: number): void {
    this.x = x;
    this.y = this.vy = y;
    this.z = z;
    this.yaw = yaw;
    this.pitch = 0;
    this.vx = this.vz = this.speed = 0;
  }
  look(dx: number, dy: number): void {
    this.yaw = (this.yaw - dx) % (Math.PI * 2);
    this.pitch = clamp(this.pitch - dy, -1.45, 1.4);
  }
  forward(): [number, number, number] {
    const c = Math.cos(this.pitch);
    return [-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c];
  }
  /** Fester Zeitschritt. Liefert true, wenn in diesem Schritt ein Fuss aufsetzt. */
  update(dt: number, i: MoveInput, w: CollisionWorld): boolean {
    let { mx, mz } = i;
    const l = Math.hypot(mx, mz);
    if (l > 1) {
      mx /= l;
      mz /= l;
    }
    const moving = l > 0.08;
    const wantC = i.crouch || (this.crouch > 0.3 && !w.clear(this.x, this.z, RADIUS * 0.8, this.y, 1.76).ok);
    this.crouch = damp(this.crouch, wantC ? 1 : 0, 10, dt);
    if (this.crouch < 0.005) this.crouch = 0;
    if (this.stamina <= 0) this.exhausted = true;
    else if (this.stamina > 0.28) this.exhausted = false;
    this.sprinting = i.sprint && moving && mz < -0.2 && !this.exhausted && this.crouch < 0.3 && this.shock <= 0;
    // Nach dem letzten Sprintschritt braucht der Atem einen Moment, bevor er zurueckkommt
    this.rest = this.sprinting ? Math.max(0, REST - this.gait.regen) : Math.max(0, this.rest - dt);
    this.stamina = clamp(
      this.stamina +
        (this.sprinting
          ? (-dt * this.boost.drain) / (8.5 * this.staminaMul)
          : this.rest > 0
            ? 0
            : (dt * this.boost.regen * this.breath) / (moving ? 8.4 : 5.6)),
      0,
      1,
    );
    this.shock = Math.max(0, this.shock - dt);
    const sp =
        this.crouch > 0.4
          ? CROUCH
          : this.sprinting
            ? SPRINT * this.gait.sprint * this.boost.sprint
            : WALK * this.gait.walk * this.boost.walk,
      s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      back = mz > 0.3 ? 0.8 : 1,
      tx = moving ? (mx * c + mz * s) * sp * back : 0,
      tz = moving ? (-mx * s + mz * c) * sp * back : 0,
      k = moving ? 11 : 14;
    this.vx = damp(this.vx, tx, k, dt);
    this.vz = damp(this.vz, tz, k, dt);
    const ox = this.x,
      oz = this.z;
    let ok = this.tryMove(this.vx * dt, this.vz * dt, w);
    if (!ok) ok = this.tryMove(this.vx * dt, 0, w) || this.tryMove(0, this.vz * dt, w);
    if (!ok) this.vx = this.vz = 0;
    const d = Math.hypot(this.x - ox, this.z - oz);
    this.speed = damp(this.speed, d / dt, 12, dt);
    this.moved += d;
    this.vy = Math.abs(this.vy - this.y) > 1.2 ? this.y : damp(this.vy, this.y, 13, dt);
    const st = this.sprinting ? 1.5 : this.crouch > 0.4 ? 0.95 : 1.32;
    // Der Fuss setzt auf, wenn der Schrittzyklus 90 Grad (plus n * 180) erreicht: Klang, Kamera und Bein teilen diese Phase
    const was = Math.floor(this.bob / Math.PI - 0.5);
    this.bob += (d / st) * Math.PI;
    if (d < 1e-4) {
      // Aus dem Stand kommt der erste Schritt bald, aber nie zweimal am selben Fleck
      const over = ((((this.bob / Math.PI - 0.5) % 1) + 1) % 1) - 0.6;
      if (over > 0) this.bob -= over * Math.PI;
      return false;
    }
    return Math.floor(this.bob / Math.PI - 0.5) > was;
  }
  private tryMove(dx: number, dz: number, w: CollisionWorld): boolean {
    if (Math.abs(dx) + Math.abs(dz) < 1e-7) return true;
    const p = w.resolve(this.x + dx, this.z + dz, RADIUS, this.y, this.height),
      g = w.ground(p.x, p.z, this.y);
    if (g.y < this.y - MAX_DROP || g.y > this.y + 0.5) return false;
    const l = Math.hypot(dx, dz) || 1,
      q = w.ground(p.x + (dx / l) * 0.42, p.z + (dz / l) * 0.42, g.y);
    if (
      q.y < g.y - 0.58 ||
      (q.zone === 0 &&
        w.height(p.x + (dx / l) * 0.42, p.z + (dz / l) * 0.42) > g.y + 0.5 &&
        q.y < g.y + 0.02 &&
        q.y > g.y - 0.02 &&
        g.zone === 0 &&
        w.height(p.x, p.z) >= g.y - 0.03)
    )
      return false;
    const far = Math.hypot(p.x - this.x, p.z - this.z) - Math.hypot(dx, dz) - 0.25;
    if (far > 0) {
      // Steckt der Koerper schon in einer Kante (vom Podest gestiegen), darf er herausgeschoben werden; sonst waere er gefangen
      const o = w.resolve(this.x, this.z, RADIUS, this.y, this.height);
      if (far > Math.hypot(o.x - this.x, o.z - this.z) + 1e-6) return false;
    }
    this.x = p.x;
    this.z = p.z;
    this.y = g.y;
    this.surface = g.surface;
    this.zone = g.zone;
    return true;
  }
}
/** Hoerradius eines Schritts je Untergrund und Gangart (Meter). */
export const NOISE: Record<Surface, number> = {
  snow: 0.75,
  concrete: 1,
  wood: 1.15,
  metal: 1.75,
  asphalt: 0.95,
  wet: 1.1,
  lino: 0.6,
  gravel: 1.25,
  stone: 1.1,
};
export function stepNoise(s: Surface, sprint: boolean, crouch: number): number {
  return NOISE[s] * (crouch > 0.4 ? 1.8 : sprint ? 13 : 5.5);
}
