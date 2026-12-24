import { angDiff, clamp, type Rng } from '../engine/math';
import type { CollisionWorld } from '../world/collision';
import type { NavGrid } from '../world/navgrid';

/**
 * Der Geist: eine menschliche Erinnerung, unabhaengig von der Miliz und nie toedlich.
 *
 * NONE -> STAND (steht still, wartet auf den Blick) -> NOTICE (hebt den Kopf, die Stadt verstummt)
 *      -> RUSH (kommt) -> HIT (Schreck) -> NONE
 *
 * Blickkontakt: Sichtlinie, Entfernung, Bildausschnitt und Winkel werden getrennt geprueft. Waagerecht zaehlt bis 18 Grad
 * schnell, bis 45 Grad langsamer; Herunterschauen bis 35 Grad schwaecht kaum. Was nicht im Bild ist, loest nie aus.
 * Vor dem Ansturm rettet bewusstes Abwenden (70 Grad) oder Deckung fuer 0,4 s. Im Ansturm hilft nur noch Deckung.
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
  /** Halbe Oeffnungswinkel des Bildes (Bogenmass); schmale Anzeigen sehen weniger */ hw?: number;
  hh?: number;
}
/** Warum eine Erscheinung nicht zustande kam oder ungesehen blieb (Testprotokoll). */
export interface GhostNote {
  why: 'kein Platz' | 'nie im Bild' | 'nur am Rand' | 'verdeckt' | 'abgewandt' | 'Deckung' | 'Weg versperrt' | 'Treffer' | 'abgebrochen';
  d: number;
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
/** Laengste Fuehrung der Kamera nach einem Treffer. */
export const HIT_TIME = 0.45;
export const GAZE = { near: 0.314, far: 0.785, turn: 1.222, back: 1.047, hold: 0.4 };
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
  readonly notes: GhostNote[] = [];
  private life = 0;
  private lost = 0;
  private edge = 0;
  private hidT = 0;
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
  private note(why: GhostNote['why'], p: { x: number; z: number }): void {
    this.notes.push({ why, d: Math.round(this.dist(p) * 10) / 10 });
    if (this.notes.length > 40) this.notes.shift();
  }
  /** Waagerechter Abstand zur Blickrichtung, unabhaengig von der Kameraneigung. */
  side(p: Eye): number {
    return Math.abs(angDiff(p.yaw, Math.atan2(-(this.x - p.x), -(this.z - p.z))));
  }
  /** Ist irgendein Teil des Koerpers im Bild? Prueft Breite und Hoehe des tatsaechlichen Sichtfelds. */
  onScreen(p: Eye): boolean {
    const d = Math.max(0.6, this.dist(p)),
      hw = p.hw ?? 0.9,
      hh = p.hh ?? 0.62,
      lo = Math.atan2(this.y - p.ey, d),
      hi = Math.atan2(this.y + HEIGHT - p.ey, d);
    return this.side(p) < hw * 0.96 + 0.3 / d && hi > p.pitch - hh * 0.96 && lo < p.pitch + hh * 0.96;
  }
  /**
   * Staerke des Blickkontakts je Sekunde (1 = ausgeloest). Fast geradeaus 0,35 bis 0,55 s, am Bildrand 0,9 bis 1,3 s,
   * jeweils laenger auf Entfernung. Steil auf den Boden gerichtet laesst der Kontakt nach.
   */
  contact(p: Eye): number {
    const a = this.side(p);
    if (a > GAZE.far || !this.onScreen(p)) return 0;
    const d = this.dist(p),
      far = clamp((d - 4) / 18, 0, 1),
      // Der Rand schmaler Anzeigen ist naeher an der Mitte
      k = clamp((a - GAZE.near) / (Math.min(GAZE.far, (p.hw ?? 0.9) * 0.95) - GAZE.near || 1), 0, 1),
      T = a <= GAZE.near ? 0.35 + 0.2 * far : 0.9 + 0.4 * Math.max(far, k),
      down = Math.atan2(this.y + 1.3 - p.ey, d) - p.pitch,
      tilt = 1 - 0.75 * clamp((Math.abs(down) - 0.61) / 0.5, 0, 1);
    return tilt / T;
  }
  /** Winkel zwischen Kamerablick und Richtung Kamera -> Gesicht. */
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
      // Mehrfach ungesehen geblieben: jetzt nur noch Plaetze, die von hier aus im Bild liegen
      must = this.misses >= 2,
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
      const mist = now && a < Math.min(0.92, (p.hw ?? 0.9) * 0.95);
      if (mist && (inside ? d < (must ? 5 : 8) : d < max * (must ? 0.5 : 0.66) || (a < 0.16 && !must))) continue;
      if (must && !mist) continue;
      const li = inside ? -1 : this.w.lamps.findIndex((l) => Math.hypot(l.x - x, l.z - z) < 3.4);
      // Bevorzugt: auf dem Weg voraus oder fern im Dunst; unter einer Laterne, die dann ausfaellt; an Wandkanten
      const s =
        (soon ? (a < 0.8 ? 2.9 : 1.6) : mist ? 2.7 + (this.seenEver ? 0 : 0.5) : 1.5 - Math.abs(a - 1.1) * 0.9 - near * 0.4) +
        (li >= 0 ? 1.1 : 0) +
        (N.tight[k] > 1.05 ? 0.5 : 0) +
        // Freie Bahn: sonst endet der Ansturm am naechsten Zaun
        (col.los(p.x, p.y + 0.9, p.z, x, N.y[k] + 0.9, z, '', false) ? 0.9 : 0) +
        rng() * 0.9 -
        (d / max) * 0.5;
      if (s > bs) {
        bs = s;
        best = k;
        lamp = li;
      }
    }
    if (best < 0) {
      this.note('kein Platz', p);
      if (must) this.misses = 1;
      return false;
    }
    this.x = N.x[best];
    this.y = N.y[best];
    this.z = N.z[best];
    this.yaw = Math.atan2(p.x - this.x, p.z - this.z);
    this.lamp = lamp;
    this.lift = this.perceived = this.gaze = this.lost = this.edge = this.hidT = 0;
    this.life = 15 + rng() * 8;
    this.set('STAND');
    this.w.emit('appear');
    return true;
  }
  /** Sofort und lautlos entfernen (Miliz greift ein, Schrank, Neustart). */
  clear(): void {
    if (this.state === 'NONE') return;
    this.notes.push({ why: 'abgebrochen', d: 0 });
    this.set('NONE');
    this.lamp = -1;
    this.w.emit('gone');
  }
  update(dt: number, p: Eye): void {
    if (this.state === 'NONE') return;
    this.t += dt;
    const d = this.dist(p),
      a = this.side(p),
      los = this.los(p),
      inView = los && this.onScreen(p) && d < this.w.vis * 0.95;
    if (inView) {
      this.perceived += dt;
      if (this.perceived > 0.25) this.seenEver = true;
    }
    const to = Math.atan2(p.x - this.x, p.z - this.z);
    switch (this.state) {
      case 'STAND': {
        this.yaw += angDiff(this.yaw, to) * (1 - Math.exp(-1.2 * dt));
        const k = inView && this.t > 1.2 ? this.contact(p) : 0;
        if (k > 0) this.gaze += k * dt;
        else {
          this.gaze = Math.max(0, this.gaze - dt * 0.7);
          if (!los) this.hidT += dt;
          else if (inView) this.edge += dt;
        }
        if (this.gaze >= 1 || (d < 3 && inView)) {
          this.gaze = 1;
          this.lost = 0;
          this.set('NOTICE');
          this.w.emit('notice');
        } else if (!inView && this.t > (this.perceived < 0.25 ? 8 : this.life)) {
          const unseen = this.perceived < 0.25;
          if (unseen) this.misses++;
          this.note(unseen ? (this.hidT > this.t * 0.6 ? 'verdeckt' : 'nie im Bild') : 'nur am Rand', p);
          this.set('NONE');
          this.lamp = -1;
          this.w.emit(unseen ? 'missed' : 'gone');
        }
        break;
      }
      case 'NOTICE': {
        // Aufgebauter Kontakt bleibt bestehen, auch wenn der Spieler auf den Boden sieht
        this.yaw += angDiff(this.yaw, to) * (1 - Math.exp(-6 * dt));
        this.lift = clamp(this.t / (NOTICE_TIME * 0.8), 0, 1);
        if (this.shaken(dt, los, a)) break;
        if (this.t >= NOTICE_TIME) {
          this.set('RUSH');
          this.lost = 0;
          this.w.emit('rush');
        }
        break;
      }
      case 'RUSH': {
        this.lift = 1;
        this.yaw = to;
        this.lost = los ? 0 : this.lost + dt;
        if (this.lost > 0.16) {
          this.note('Deckung', p);
          this.fade();
          break;
        }
        const s = Math.min(d, RUSH_SPEED * Math.min(1, 0.25 + this.t * 2.2) * dt),
          nx = this.x + (Math.sin(to) * s * d) / Math.max(d, 0.01),
          nz = this.z + (Math.cos(to) * s * d) / Math.max(d, 0.01),
          c = this.w.col;
        // Feste Waende halten ihn auf: er loest sich an der Deckung auf, statt hindurchzugleiten
        if (!c.los(this.x, this.y + 1, this.z, nx + Math.sin(to) * 0.2, this.y + 1, nz + Math.cos(to) * 0.2, '', false)) {
          this.note('Weg versperrt', p);
          this.fade();
          break;
        }
        this.x = nx;
        this.z = nz;
        const g = c.ground(this.x, this.z, Math.max(this.y, p.y) + 0.4, 1.2).y;
        this.y += (g - this.y) * Math.min(1, dt * 14);
        if (d < 1.35) {
          this.misses = 0;
          this.seenEver = true;
          this.note('Treffer', p);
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
  /**
   * Bewusst abgewandt oder in Deckung? Zwischen 60 und 70 Grad haelt der Zaehler, damit der Zustand an der Grenze nicht
   * flattert; Hinsehen baut ihn schnell wieder ab.
   */
  private shaken(dt: number, los: boolean, a: number): boolean {
    if (!los || a > GAZE.turn) this.lost += dt;
    else if (a < GAZE.back) this.lost = Math.max(0, this.lost - dt * 2.5);
    if (this.lost < GAZE.hold) return false;
    this.note(los ? 'abgewandt' : 'Deckung', { x: this.x, z: this.z });
    this.fade();
    return true;
  }
}
