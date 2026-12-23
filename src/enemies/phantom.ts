import { angDiff, clamp, type Rng } from '../engine/math';
import type { CollisionWorld } from '../world/collision';
import type { NavGrid } from '../world/navgrid';

/**
 * Der Geist: eine menschliche Erinnerung, unabhaengig von der Miliz und nie toedlich.
 *
 * NONE -> STAND (steht still, wartet auf den Blick) -> NOTICE (hebt den Kopf, die Stadt verstummt)
 *      -> RUSH (kommt) -> HIT (Schreck) -> NONE
 * Wegsehen oder eine gebrochene Sichtlinie waehrend NOTICE und zu Beginn von RUSH laesst ihn verblassen (FADE).
 */
export type PState = 'NONE' | 'STAND' | 'NOTICE' | 'RUSH' | 'HIT' | 'FADE';
export interface Eye {
  x: number;
  y: number;
  z: number;
  /** Augenhoehe absolut */ ey: number;
  yaw: number;
  pitch: number;
  zone: number;
  vx: number;
  vz: number;
}
export interface PhantomWorld {
  col: CollisionWorld;
  nav: NavGrid;
  rng: Rng;
  vis: number;
  lamps: { x: number; z: number }[];
  /** Punkte, die frei bleiben muessen (Plakate, Schraenke, Ausgang). */ keep: { x: number; z: number; r: number }[];
  closed(node: number): boolean;
  militia(): { x: number; z: number } | null;
  emit(e: 'appear' | 'notice' | 'rush' | 'hit' | 'escaped' | 'missed' | 'gone'): void;
}
export const NOTICE_TIME = 1.7;
export const HIT_TIME = 0.95;
export const RUSH_SPEED = 13.5;
const HEIGHT = 2.24;
export class Phantom {
  state: PState = 'NONE';
  x = 0;
  y = 0;
  z = 0;
  yaw = 0;
  t = 0;
  /** 0 = Kopf gesenkt, 1 = sieht den Spieler an */ lift = 0;
  /** Sekunden, in denen er wirklich im Bild und sichtbar war */ perceived = 0;
  gaze = 0;
  misses = 0;
  seenEver = false;
  /** Leuchte in seiner Naehe, die waehrend der Erscheinung ausfaellt */ lamp = -1;
  private life = 0;
  private lost = 0;
  constructor(private w: PhantomWorld) {}
  get active(): boolean {
    return this.state !== 'NONE';
  }
  /** 0..1: er verdichtet sich aus dem Nebel und loest sich wieder auf. */
  get body(): number {
    return this.state === 'STAND' ? clamp(this.t / 1.8, 0, 1) : this.state === 'FADE' ? clamp(1 - this.t / 0.9, 0, 1) : 1;
  }
  /** Hoehe des Gesichts ueber dem Boden. */
  get face(): number {
    return this.y + HEIGHT - 0.17 + this.lift * 0.05;
  }
  private set(s: PState): void {
    this.state = s;
    this.t = 0;
  }
  dist(p: { x: number; z: number }): number {
    return Math.hypot(p.x - this.x, p.z - this.z);
  }
  private los(p: Eye, x = this.x, y = this.y, z = this.z): boolean {
    const c = this.w.col;
    return c.los(p.x, p.ey, p.z, x, y + HEIGHT - 0.2, z) || c.los(p.x, p.ey, p.z, x, y + 1.3, z);
  }
  /** Winkel zwischen Kamerablick und Richtung Kamera -> Gesicht (die alte Fassung rechnete genau andersherum). */
  angle(p: Eye): number {
    const dx = this.x - p.x,
      dy = this.face - p.ey,
      dz = this.z - p.z,
      l = Math.hypot(dx, dy, dz) || 1,
      c = Math.cos(p.pitch);
    return Math.acos(clamp((-Math.sin(p.yaw) * c * dx + Math.sin(p.pitch) * dy - Math.cos(p.yaw) * c * dz) / l, -1, 1));
  }
  /**
   * Sucht einen Platz, der von hier oder ein paar Schritte weiter auf dem Laufweg wirklich zu sehen ist. Er entsteht neben dem
   * Blickfeld, hinter einer Ecke oder verdichtet sich weit entfernt langsam aus dem Nebel; nie ploetzlich vor der Kamera.
   */
  appear(p: Eye): boolean {
    const { nav: N, col, rng } = this.w,
      inside = p.zone > 0,
      near = Math.min(2, this.misses),
      min = inside ? 4.2 : 10 - near * 1.5,
      max = inside ? 14 : Math.min(this.w.vis * 0.62, 23 - near * 3),
      v = Math.hypot(p.vx, p.vz),
      hx = v > 0.6 ? p.vx / v : -Math.sin(p.yaw),
      hz = v > 0.6 ? p.vz / v : -Math.cos(p.yaw),
      M = this.w.militia(),
      ahead = { ...p, x: p.x + hx * 6, z: p.z + hz * 6 },
      can = col.los(p.x, p.y + 0.9, p.z, ahead.x, p.y + 0.9, ahead.z, '', false);
    if (can) {
      ahead.y = col.ground(ahead.x, ahead.z, p.y).y;
      ahead.ey = ahead.y + (p.ey - p.y);
    }
    let best = -1,
      bs = -1e9,
      lamp = -1;
    for (let i = 0; i < 170; i++) {
      const k = Math.floor(rng() * N.size),
        x = N.x[k],
        z = N.z[k],
        d = Math.hypot(x - p.x, z - p.z);
      if (d < min || d > max || this.w.closed(k) || N.door[k] >= 0) continue;
      if (inside ? N.zone[k] !== p.zone || Math.abs(N.y[k] - p.y) > 1.6 : N.zone[k] !== 0 || Math.abs(N.y[k] - p.y) > 4.5) continue;
      if (M && Math.hypot(M.x - x, M.z - z) < 12) continue;
      if (this.w.keep.some((q) => Math.hypot(q.x - x, q.z - z) < q.r)) continue;
      if (!col.clear(x, z, 0.32, N.y[k], HEIGHT).ok) continue;
      const now = this.los(p, x, N.y[k], z),
        soon = !now && can && this.los(ahead, x, N.y[k], z);
      if (!now && !soon) continue;
      const a = Math.abs(angDiff(p.yaw, Math.atan2(-(x - p.x), -(z - p.z))));
      const mist = now && a < 0.92;
      if (mist && (inside ? d < 8 : d < max * 0.66 || a < 0.16)) continue;
      const li = inside ? -1 : this.w.lamps.findIndex((l) => Math.hypot(l.x - x, l.z - z) < 3.4);
      // Bevorzugt: auf dem Weg voraus oder fern im Dunst; unter einer Laterne, die dann ausfaellt; an Wandkanten
      const s =
        (soon ? (a < 0.8 ? 2.9 : 1.6) : mist ? 2.7 + (this.seenEver ? 0 : 0.5) : 1.5 - Math.abs(a - 1.1) * 0.9 - near * 0.4) +
        (li >= 0 ? 1.1 : 0) +
        (N.tight[k] > 1.05 ? 0.5 : 0) +
        rng() * 0.9 -
        (d / max) * 0.5;
      if (s > bs) {
        bs = s;
        best = k;
        lamp = li;
      }
    }
    if (best < 0) return false;
    this.x = N.x[best];
    this.y = N.y[best];
    this.z = N.z[best];
    this.yaw = Math.atan2(p.x - this.x, p.z - this.z);
    this.lamp = lamp;
    this.lift = this.perceived = this.gaze = this.lost = 0;
    this.life = 15 + rng() * 8;
    this.set('STAND');
    this.w.emit('appear');
    return true;
  }
  /** Sofort und lautlos entfernen (Miliz greift ein, Schrank, Neustart). */
  clear(): void {
    if (this.state === 'NONE') return;
    this.set('NONE');
    this.lamp = -1;
    this.w.emit('gone');
  }
  update(dt: number, p: Eye): void {
    if (this.state === 'NONE') return;
    this.t += dt;
    const d = this.dist(p),
      a = this.angle(p),
      los = this.los(p),
      inView = los && a < 0.75;
    if (inView) {
      this.perceived += dt;
      if (this.perceived > 0.25) this.seenEver = true;
    }
    const to = Math.atan2(p.x - this.x, p.z - this.z);
    switch (this.state) {
      case 'STAND': {
        this.yaw += angDiff(this.yaw, to) * (1 - Math.exp(-1.2 * dt));
        // Direkter Blick: enger Winkel, freie Sicht. Aus der Ferne muss man laenger hinsehen.
        if (los && a < 0.3) this.gaze += dt;
        else this.gaze = Math.max(0, this.gaze - dt * 0.7);
        if ((this.gaze > 0.45 + d * 0.012 && this.t > 1.6) || (d < 3 && los)) {
          this.set('NOTICE');
          this.w.emit('notice');
        } else if (!inView && this.t > (this.perceived < 0.25 ? 8 : this.life)) {
          if (this.perceived < 0.25) this.misses++;
          this.w.emit(this.perceived < 0.25 ? 'missed' : 'gone');
          this.set('NONE');
          this.lamp = -1;
        }
        break;
      }
      case 'NOTICE': {
        this.yaw += angDiff(this.yaw, to) * (1 - Math.exp(-6 * dt));
        this.lift = clamp(this.t / (NOTICE_TIME * 0.8), 0, 1);
        if (this.shaken(dt, los, a, 0.8)) break;
        if (this.t >= NOTICE_TIME) {
          this.set('RUSH');
          this.w.emit('rush');
        }
        break;
      }
      case 'RUSH': {
        this.lift = 1;
        this.yaw = to;
        if (this.t < 0.45 || !los) if (this.shaken(dt, los, a, 1.05)) break;
        const s = Math.min(d, RUSH_SPEED * Math.min(1, 0.25 + this.t * 2.2) * dt);
        this.x += (Math.sin(to) * s * d) / Math.max(d, 0.01);
        this.z += (Math.cos(to) * s * d) / Math.max(d, 0.01);
        const g = this.w.col.ground(this.x, this.z, Math.max(this.y, p.y) + 0.4, 1.2).y;
        this.y += (g - this.y) * Math.min(1, dt * 14);
        if (d < 1.35) {
          this.misses = 0;
          this.seenEver = true;
          this.set('HIT');
          this.w.emit('hit');
        } else if (this.t > 3.5) this.fade();
        break;
      }
      case 'HIT':
        this.yaw = to;
        if (this.t >= HIT_TIME) {
          this.set('NONE');
          this.lamp = -1;
          this.w.emit('gone');
        }
        break;
      case 'FADE':
        this.lift = Math.max(0, this.lift - dt);
        if (this.t > 0.9) {
          this.set('NONE');
          this.lamp = -1;
        }
        break;
    }
  }
  private fade(): void {
    this.misses = 0;
    this.set('FADE');
    this.w.emit('escaped');
  }
  /** Weggesehen oder verdeckt? Eine kurze Bestaetigung verhindert, dass ein Pfosten im Bild schon reicht. */
  private shaken(dt: number, los: boolean, a: number, lim: number): boolean {
    this.lost = !los || a > lim ? this.lost + dt : 0;
    if (this.lost < 0.16) return false;
    this.fade();
    return true;
  }
}
