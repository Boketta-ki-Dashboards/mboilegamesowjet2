import { angDiff, clamp } from '../engine/math';
import type { BuiltLevel } from '../levels/types';
import type { Militia } from '../enemies/militia';

/** Mischas Hilfe: einmal je Kapitelversuch bis zu 50 Prozentpunkte. */
export const HELP = 50;
export const gain = (energy: number): number => Math.round(clamp(100 - energy, 0, HELP));

/**
 * Mischa wartet in jeder Stadt am Anlaufpunkt vor dem Ausgang. Er ist kein Schutz, steht nie im Weg und verschwindet nicht.
 * Er winkt, wenn man ihn sehen kann, und fluestert eine Warnung, wenn der Beamte hinter der Ecke steht.
 */
export class Friend {
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Kopfdrehung zum Spieler */ head = 0;
  /** Restdauer der Winkbewegung */ wave = 0;
  /** Hilfe in diesem Versuch schon angenommen */ used = false;
  met = false;
  private home: { x: number; z: number; yaw: number };
  private next = 2;
  private warnT = 0;
  private callT = 0;
  say: (id: 'MISCHA_02' | 'MISCHA_03') => void = () => {};
  constructor(
    private L: BuiltLevel,
    at: { x: number; z: number; yaw: number },
  ) {
    // Erhoehte Boeden (Sockelgeschosse) zaehlen: erst die Hoehe, dann der freie Platz
    const y = L.b.col.ground(at.x, at.z, L.b.baseH(at.x, at.z) + 1.2, 0.3).y,
      q = L.b.col.resolve(at.x, at.z, 0.3, y);
    this.x = q.x;
    this.z = q.z;
    this.yaw = at.yaw;
    this.y = L.b.col.ground(q.x, q.z, y + 0.1).y;
    this.home = { x: q.x, z: q.z, yaw: at.yaw };
  }
  dist(p: { x: number; z: number }): number {
    return Math.hypot(p.x - this.x, p.z - this.z);
  }
  update(dt: number, stage: number, p: { x: number; y: number; z: number; eye: number }, E: Militia): void {
    const c = this.L.b.col,
      d = this.dist(p),
      near = d < 34 && Math.abs(p.y - this.y) < 6,
      sees = near && c.los(p.x, p.eye, p.z, this.x, this.y + 1.55, this.z);
    this.wave = Math.max(0, this.wave - dt);
    this.next -= dt;
    this.warnT -= dt;
    this.callT -= dt;
    const to = Math.atan2(p.x - this.x, p.z - this.z);
    // Er dreht sich erst mit dem Kopf, bei Annaeherung mit dem Koerper
    if (sees && d < 9) this.yaw += angDiff(this.yaw, to) * (1 - Math.exp(-3 * dt));
    else this.yaw += angDiff(this.yaw, this.home.yaw) * (1 - Math.exp(-1.2 * dt));
    this.head += ((sees ? clamp(angDiff(this.yaw, to), -1.1, 1.1) : 0) - this.head) * (1 - Math.exp(-5 * dt));
    const danger = E.visible && E.dist(this) < 15;
    if (sees && !danger && this.next <= 0 && d > 4) {
      this.wave = 1.7;
      this.next = stage >= 9 ? 3.4 : 8;
    }
    if (stage >= 9 && sees && d < 24 && d > 5 && this.callT <= 0 && !danger) {
      this.callT = 9;
      this.say('MISCHA_03');
    } else if (danger && E.dist(p) < 18 && d < 7 && this.warnT <= 0 && !c.los(p.x, p.eye, p.z, E.x, E.y + 1.6, E.z)) {
      this.warnT = 22;
      this.say('MISCHA_02');
    }
    // Platz machen und danach zuruecktreten
    if (d < 0.7 && Math.abs(p.y - this.y) < 1.2) {
      const q = c.resolve(
        p.x + ((this.x - p.x) / Math.max(d, 0.01)) * 0.72,
        p.z + ((this.z - p.z) / Math.max(d, 0.01)) * 0.72,
        0.25,
        this.y,
      );
      this.x = q.x;
      this.z = q.z;
    } else if (d > 1.6) {
      const k = 1 - Math.exp(-1.5 * dt);
      this.x += (this.home.x - this.x) * k;
      this.z += (this.home.z - this.z) * k;
    }
  }
}
