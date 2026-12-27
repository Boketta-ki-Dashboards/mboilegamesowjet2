import { angDiff, clamp, type Rng } from '../engine/math';
import type { CollisionWorld } from '../world/collision';
import type { NavGrid } from '../world/navgrid';

/**
 * Der Geist: eine menschliche Erinnerung, unabhaengig von der Miliz und nie toedlich.
 *
 * NONE -> STAND (steht still, wartet auf den Blick)
 *      -> SNAP (direkt angesehen: der Kopf schnellt hoch, der Raumton reisst ab) -> RUSH (kommt) -> HIT (Schreck) -> NONE
 *      -> NOTICE (am Bildrand bemerkt: er holt Luft und dreht den Kopf; Abwenden rettet) -> SNAP ...
 *
 * Was nicht im Bild ist, loest nie aus. Nach der Entscheidung hilft kein Wegsehen mehr, nur eine geschlossene Tuer oder Wand.
 */
export type PState =
  | /** kurzer Schreck ohne Folgen: huscht vorbei oder steht einen Augenblick da */ 'GLIMPSE'
  | /** steht im Schrank, gleich dahinter */ 'LOOM'
  | 'NONE'
  | 'STAND'
  | 'NOTICE'
  | 'SNAP'
  | 'RUSH'
  | 'HIT'
  | 'FADE';
/** Alle Zeiten (Sekunden) und Winkel (Bogenmass) des Blickkontakts an einer Stelle. */
export const GAZE = {
  /** bis hier gilt ein Blick als direkt (12 Grad) */ centre: 0.2094,
  /** bis hier wirkt er vom Rand (45 Grad) */ far: 0.785,
  /** direkter Blick bis zur Entscheidung */ decide: 0.13,
  /** Kopf schnellt hoch, der Raumton reisst ab */ snap: 0.05,
  /** Weg bis ins Gesicht: ganz nah und an der Sichtgrenze */ reach: [0.11, 0.15],
  /** Blick vom Rand: nah der Mitte und ganz aussen */ edge: [0.65, 1.1],
  /** Abwenden: ab diesem Winkel zaehlt es, darunter haelt der Zaehler */ turn: 1.222,
  back: 1.047,
  hold: 0.28,
  /** Aufprall: so lange fuellt das Gesicht das Bild */ hit: 0.45,
} as const;
export const HIT_TIME = GAZE.hit;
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
  /** Gespraech, Karte oder Blende: der Spieler kann ihn gerade nicht ansehen */ blind?: boolean;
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
  emit(e: 'appear' | 'notice' | 'snap' | 'rush' | 'hit' | 'escaped' | 'missed' | 'gone'): void;
}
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
  /** Sekunden zusammenhaengenden direkten Blicks */ direct = 0;
  private from = { x: 0, y: 0, z: 0, T: 0.3 };
  private hidT = 0;
  constructor(private w: PhantomWorld) {}
  get active(): boolean {
    return this.state !== 'NONE';
  }
  /** Wo er steht: bestimmt, als welche Erscheinung er zaehlt */ place: 'street' | 'stairs' | 'closet' = 'street';
  /** Fruehe Erscheinung: Er hebt den Kopf und loest sich auf, statt zu kommen. */ private tame = false;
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
  /** Kopf oder Oberkoerper wirklich im Bild und frei zu sehen? Beine allein zaehlen nicht als direkter Blick. */
  private upper(p: Eye): boolean {
    const d = Math.max(0.6, this.dist(p)),
      hh = (p.hh ?? 0.62) * 0.94,
      c = this.w.col;
    return [HEIGHT - 0.2, 1.45].some(
      (h) => Math.abs(Math.atan2(this.y + h - p.ey, d) - p.pitch) < hh && c.los(p.x, p.ey, p.z, this.x, this.y + h, this.z),
    );
  }
  /** Blickt der Spieler ihn direkt an? */
  centred(p: Eye): boolean {
    return !p.blind && this.side(p) <= GAZE.centre && this.onScreen(p) && this.upper(p);
  }
  /** Blick vom Rand: Anteil je Sekunde, 1 = er kommt. Den Blick zu senken hilft wenig, solange er im Bild ist. */
  contact(p: Eye): number {
    const a = this.side(p);
    if (p.blind || a > GAZE.far || !this.onScreen(p)) return 0;
    // Der Rand schmaler Anzeigen ist naeher an der Mitte
    const lim = Math.min(GAZE.far, (p.hw ?? 0.9) * 0.95),
      k = Math.max(clamp((a - GAZE.centre) / (lim - GAZE.centre || 1), 0, 1), clamp((this.dist(p) - 8) / 16, 0, 1) * 0.6),
      down = Math.atan2(this.y + 1.3 - p.ey, Math.max(0.6, this.dist(p))) - p.pitch,
      tilt = 1 - 0.3 * clamp((Math.abs(down) - 0.61) / 0.5, 0, 1);
    return tilt / (GAZE.edge[0] + (GAZE.edge[1] - GAZE.edge[0]) * k);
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
    this.lift = this.perceived = this.gaze = this.lost = this.edge = this.hidT = this.direct = 0;
    this.place = 'street';
    this.tame = false;
    this.life = 15 + rng() * 8;
    this.set('STAND');
    this.w.emit('appear');
    return true;
  }
  /** Regungslos auf einem Treppenabsatz. */
  stand(p: Eye, q: { x: number; y: number; z: number }, serious: boolean): boolean {
    if (this.state !== 'NONE') return false;
    this.at(q.x, q.y, q.z, p);
    this.place = 'stairs';
    this.tame = !serious;
    this.life = 13;
    this.set('STAND');
    this.w.emit('appear');
    return true;
  }
  /** Eine Gestalt, die eben noch ein Mensch schien, stuerzt sich auf ihn. */
  burst(p: Eye, q: { x: number; y: number; z: number }): boolean {
    if (this.state !== 'NONE') return false;
    this.at(q.x, q.y, q.z, p);
    this.place = 'street';
    this.tame = false;
    this.decide();
    return true;
  }
  /** Wartet im Schrank, einen Schritt vor dem Gesicht. */
  wait(q: { x: number; y: number; z: number; yaw: number }): void {
    Object.assign(this, { x: q.x, y: q.y, z: q.z, yaw: q.yaw, lamp: -1, place: 'closet', lift: 0.2 });
    this.set('LOOM');
  }
  /** Sofort im Gesicht: aus dem Schrank heraus bleibt kein Weg, den man versperren koennte. */
  slam(): void {
    this.seenEver = true;
    this.misses = 0;
    this.lift = 1;
    this.set('HIT');
    this.w.emit('hit');
  }
  /** Steht beim Umdrehen schon da: `d` Meter voraus, ohne Wartezeit. Er kommt sofort. */
  strike(p: Eye, d: number): boolean {
    if (this.state !== 'NONE') return false;
    this.at(p.x - Math.sin(p.yaw) * d, p.y, p.z - Math.cos(p.yaw) * d, p);
    this.lamp = -1;
    this.decide();
    return true;
  }
  private sweep: { x0: number; z0: number; x1: number; z1: number; T: number } | null = null;
  /** Kurzer Schreck ohne Folgen: von a nach b in T Sekunden, danach ist nichts mehr da. */
  glimpse(p: Eye, a: { x: number; z: number }, b: { x: number; z: number }, y: number, T: number): boolean {
    if (this.state !== 'NONE') return false;
    this.at(a.x, y, a.z, p);
    this.lift = 1;
    this.sweep = { x0: a.x, z0: a.z, x1: b.x, z1: b.z, T };
    this.set('GLIMPSE');
    return true;
  }
  private at(x: number, y: number, z: number, p: Eye): void {
    this.place = 'street';
    this.tame = false;
    Object.assign(this, { x, y, z, yaw: Math.atan2(p.x - x, p.z - z), lamp: -1 });
    this.lift = this.perceived = this.gaze = this.lost = this.edge = this.hidT = this.direct = 0;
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
        // Er muss sich erst sichtbar verdichtet haben
        const there = inView && this.t > 1;
        if (there && this.stared(dt, p, d)) break;
        const k = there ? this.contact(p) : 0;
        if (k > 0) this.gaze += k * dt;
        else {
          this.gaze = Math.max(0, this.gaze - dt * 0.7);
          if (!los) this.hidT += dt;
          else if (inView) this.edge += dt;
        }
        if (this.gaze >= 0.12) {
          this.lost = 0;
          this.set('NOTICE');
          this.w.emit('notice');
        } else if (!inView && this.t > (this.perceived < 0.25 ? 6 : this.life)) {
          const unseen = this.perceived < 0.25;
          if (unseen) this.misses++;
          this.note(unseen ? (this.hidT > this.t * 0.6 ? 'verdeckt' : 'nie im Bild') : 'nur am Rand', p);
          this.set('NONE');
          this.lamp = -1;
          // Gesehen, aber nie angesehen: Auch das war eine Begegnung, und die naechste darf kommen
          this.w.emit(unseen ? 'missed' : 'gone');
          if (!unseen) this.w.emit('escaped');
        } else if (this.t > this.life + 8) {
          // Er steht noch am Rand des Bildes: Er loest sich dort auf, statt ewig zu warten
          this.note('nur am Rand', p);
          this.fade();
        }
        break;
      }
      case 'NOTICE': {
        // Er dreht den Kopf und holt Luft. Wer jetzt direkt hinsieht, loest ihn sofort aus; wer sich abwendet, entkommt
        this.yaw += angDiff(this.yaw, to) * (1 - Math.exp(-4 * dt));
        this.lift = Math.max(this.lift, clamp(this.gaze * 0.75, 0, 0.75));
        if (inView && this.stared(dt, p, d)) break;
        if (this.shaken(dt, los, a)) break;
        // Aufgebauter Kontakt waechst weiter, auch wenn der Spieler nur auf den Boden sieht
        const k = p.blind ? 0 : Math.max(this.contact(p), los && a < GAZE.far ? 0.55 / GAZE.edge[1] : 0);
        this.gaze = k > 0 ? this.gaze + k * dt : Math.max(0, this.gaze - dt * 0.3);
        if (this.gaze >= 1 && inView) this.decide();
        break;
      }
      case 'SNAP':
        this.yaw = to;
        this.lift = clamp(this.t / GAZE.snap, this.lift, 1);
        if (this.t >= GAZE.snap) {
          this.from = {
            x: this.x,
            y: this.y,
            z: this.z,
            T: GAZE.reach[0] + (GAZE.reach[1] - GAZE.reach[0]) * clamp(d / 22, 0, 1),
          };
          this.set('RUSH');
          this.w.emit('rush');
        }
        break;
      case 'RUSH': {
        this.lift = 1;
        this.yaw = to;
        // Er wirft sich koerperlich nach vorn und wird schneller; das Ziel bleibt das Gesicht, auch wenn der Spieler laeuft
        const u = clamp(this.t / this.from.T, 0, 1),
          s = u ** 1.55,
          near = Math.max(0, d - 0.5) / Math.max(d, 0.01),
          tx = this.x + (p.x - this.x) * near,
          tz = this.z + (p.z - this.z) * near,
          nx = this.from.x + (tx - this.from.x) * s,
          nz = this.from.z + (tz - this.from.z) * s,
          c = this.w.col,
          ny = this.from.y + (p.y - this.from.y) * s;
        // Nur Waende und geschlossene Tueren halten ihn auf: er loest sich an der Deckung auf
        if (
          !c.los(this.x, this.y + 1.3, this.z, nx, ny + 1.3, nz) ||
          (!c.los(this.x, this.y + 1.5, this.z, p.x, p.ey, p.z) && !c.los(this.x, this.y + 0.9, this.z, p.x, p.ey - 0.5, p.z))
        ) {
          this.note('Deckung', p);
          this.fade();
          break;
        }
        this.x = nx;
        this.y = ny;
        this.z = nz;
        if (u >= 1) {
          this.misses = 0;
          this.seenEver = true;
          this.note('Treffer', p);
          this.set('HIT');
          this.w.emit('hit');
        }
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
      case 'LOOM':
        this.lift = Math.min(1, this.lift + dt * 2.4);
        break;
      case 'GLIMPSE': {
        const S = this.sweep!,
          u = clamp(this.t / S.T, 0, 1);
        this.x = S.x0 + (S.x1 - S.x0) * u;
        this.z = S.z0 + (S.z1 - S.z0) * u;
        this.yaw = to;
        if (u >= 1) {
          this.sweep = null;
          this.set('NONE');
        }
        break;
      }
      case 'FADE':
        this.lift = Math.max(0, this.lift - dt);
        if (this.t > 0.9) {
          this.set('NONE');
          this.lamp = -1;
        }
        break;
    }
  }
  /** Direkter Blick: nach GAZE.decide ohne Unterbrechung ist die Entscheidung gefallen. */
  private stared(dt: number, p: Eye, d: number): boolean {
    this.direct = this.centred(p) ? this.direct + dt : 0;
    if (this.direct < GAZE.decide - 1e-6 && !(d < 2.2 && this.direct > 0)) return false;
    this.decide();
    return true;
  }
  private decide(): void {
    if (this.tame) {
      this.lift = 1;
      this.note('abgebrochen', { x: this.x, z: this.z });
      this.fade();
      return;
    }
    this.gaze = 1;
    this.lost = 0;
    this.set('SNAP');
    this.w.emit('snap');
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
