import { angDiff, clamp, damp, type Rng } from '../engine/math';
import type { CollisionWorld } from '../world/collision';
import type { NavGrid, NavPoint } from '../world/navgrid';
import type { DiffMods, StageParams } from '../gameplay/difficulty';
import type { LockerDef, Node3 } from '../world/builder';

/**
 * Zustaende der Verfolgergestalt. CAPTURE ist endgueltig; STUNNED unterbricht alles ausser CAPTURE.
 *
 * Vor jeder Zustandslogik laeuft `urgent()`: koerperliche Naehe und Bedraengung zaehlen immer, auch waehrend einer
 * Abklingzeit, beim Beobachten oder beim Rueckzug. Bis 0.9.0 war er nach jeder Jagd 6 bis 11 s lang blind.
 */
export type MState =
  | 'DORMANT'
  | 'DISTANT_OBSERVE'
  | 'WATCH'
  | 'PATROL'
  | 'FOLLOW'
  | 'ALERT'
  | 'CHASE'
  | 'SEARCH'
  | 'STUNNED'
  | 'LOCKER_INVESTIGATE'
  | 'RETREAT'
  | 'AMBUSH'
  | 'CAPTURE';
export interface PlayerView {
  x: number;
  y: number;
  z: number;
  yaw: number;
  height: number;
  crouch: number;
  sprinting: boolean;
  lightOn: boolean;
  hidden: boolean;
  lit: number;
  speed: number;
  /** Bewegungsrichtung in m/s, fuer das Abfangen */ vx: number;
  vz: number;
  zone: number;
}
export interface MWorld {
  col: CollisionWorld;
  nav: NavGrid;
  rng: Rng;
  lockers: LockerDef[];
  watch: Node3[];
  patrol: Node3[];
  exit: Node3;
  /** Leuchten: die erste Erscheinung steht gern im Lichtschein. */ lamps: { x: number; z: number }[];
  doors: { x: number; y: number; z: number; yaw: number; zone: number }[];
  mods: { sight: number; hearing: number; speed: number };
  doorOpen(id: number): boolean;
  openDoor(id: number): void;
  doorLocked(id: number): boolean;
  /** Netzknoten liegt hinter dem noch gesperrten Ausgang. */ closed(node: number): boolean;
  emit(
    e:
      | 'alert'
      | 'chase'
      | 'lost'
      | 'search'
      | 'capture'
      | 'handle'
      | 'step'
      | 'spawn'
      | 'vanish'
      | 'rattle'
      | 'peek'
      | 'quiet'
      | 'knife'
      | 'winded',
    d?: { kind?: 'touch' | 'locker'; id?: number },
  ): void;
}
export const CONTACT = 0.95;
/** Radius seines Koerpers; der Spieler (0,3 m) kommt nie naeher als die Summe heran. */
export const BODY = 0.34;
const VIEW_COS = Math.cos(1.08);

export class Militia {
  x = 0;
  y = 0;
  z = 0;
  yaw = 0;
  speed = 0;
  state: MState = 'DORMANT';
  t = 0;
  stage = 0;
  aware = 0;
  stride = 0;
  walked = 0;
  headYaw = 0;
  lx = 0;
  ly = 0;
  lz = 0;
  sinceSeen = 99;
  captureKind: 'touch' | 'locker' = 'touch';
  cool = 0;
  seenByPlayer = 0;
  unseen = 0;
  lockerId = -1;
  blocked = 0;
  /** Sekunden, in denen er weder reagiert noch zugreift (Geist hat dem Spieler gerade die Kontrolle genommen). */ grace = 0;
  /** Die erste Sichtung hat wirklich stattgefunden. */ sighted = false;
  /** Luft 1..0; bei 0 ist er kurz ausser Atem. */ breath = 1;
  winded = false;
  /** Nach dem Blenden sieht er noch einige Sekunden schlecht. */ dazzle = 0;
  private touchT = 0;
  private misses = 0;
  private lvx = 0;
  private lvz = 0;
  private enterTo: { x: number; y: number; z: number } | null = null;
  private path: NavPoint[] = [];
  private pi = 0;
  private goal = { x: 1e9, y: 0, z: 0 };
  private repath = 0;
  private stuck = 0;
  private wait = 0;
  private points: { x: number; y: number; z: number; locker: number }[] = [];
  private doorT = 0;
  private retreatAt = { x: 0, y: 0, z: 0 };
  private dormantT = 0;
  constructor(
    private w: MWorld,
    public p: StageParams,
    public d: DiffMods,
  ) {}
  get visible(): boolean {
    return this.state !== 'DORMANT';
  }
  /** Dauer der Blendung auf dieser Schwierigkeit. */
  get stunTime(): number {
    return this.d.stun;
  }
  get dangerous(): boolean {
    return this.state === 'CHASE' || this.state === 'ALERT' || this.state === 'LOCKER_INVESTIGATE';
  }
  get stunnable(): boolean {
    return this.visible && this.state !== 'CAPTURE' && this.state !== 'STUNNED' && this.state !== 'DISTANT_OBSERVE';
  }
  get knife(): boolean {
    return this.p.knife && (this.state === 'CHASE' || this.state === 'ALERT' || this.state === 'CAPTURE');
  }
  private set(s: MState): void {
    if (this.state === 'CAPTURE') return;
    this.state = s;
    this.t = 0;
  }
  dist(p: { x: number; z: number }): number {
    return Math.hypot(p.x - this.x, p.z - this.z);
  }

  /** Neue Eskalationsstufe. Stufe 1 weckt die Figur; hoehere Stufen aendern nur Parameter, nie laufende Jagden. */
  setStage(n: number, p: StageParams): void {
    this.stage = n;
    this.p = p;
    // Jede Stufe wirkt sofort, auch auf eine bereits anwesende Figur
    if (n >= 1 && this.state === 'DORMANT') this.dormantT = Math.min(this.dormantT, n === 1 ? 2.5 : 1.2);
    if (n === 2 && (this.state === 'DISTANT_OBSERVE' || this.state === 'RETREAT')) {
      this.set('WATCH');
      this.path = [];
      this.seenByPlayer = 0;
    }
    if (n >= 3 && (this.state === 'DISTANT_OBSERVE' || this.state === 'WATCH' || this.state === 'RETREAT')) {
      this.set('PATROL');
      this.path = [];
    }
    if (n >= 3) this.cool = 0;
    if (n === 5 && this.visible) this.w.emit('knife');
  }

  /** Sieht die Figur den Spieler? (Sichtkegel + echte Sichtlinie auf Kopf oder Brust) */
  sees(p: PlayerView, range = this.sightRange(p)): boolean {
    if (p.hidden) return false;
    const dx = p.x - this.x,
      dz = p.z - this.z,
      d = Math.hypot(dx, dz);
    if (d > range || Math.abs(p.y - this.y) > 7) return false;
    if (d > 1.6 && (dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) / d < VIEW_COS - (this.state === 'CHASE' ? 0.45 : 0)) return false;
    const e = this.y + 1.72;
    return (
      this.w.col.los(this.x, e, this.z, p.x, p.y + p.height * 0.93, p.z) ||
      this.w.col.los(this.x, e, this.z, p.x, p.y + p.height * 0.62, p.z)
    );
  }
  sightRange(p: PlayerView): number {
    const k = this.dazzle > 0 ? 0.42 : 1;
    return k * this.p.sight * this.d.sight * this.w.mods.sight * (p.lightOn ? 1.25 : 0.92) * (p.crouch > 0.4 ? 0.7 : 1) * p.lit;
  }
  /** Geraeusch an Position; loest ab Stufe 2 Neugier aus. */
  hear(x: number, y: number, z: number, r: number, p: PlayerView): void {
    if (this.stage < 2 || p.hidden || this.grace > 0) return;
    const R = r * this.p.hearing * this.w.mods.hearing * (this.cool > 0 ? 0.7 : 1),
      d = Math.hypot(x - this.x, z - this.z);
    if (d > R) return;
    if (d > R * 0.55 && !this.w.col.los(this.x, this.y + 1.7, this.z, x, y + 1, z)) return;
    if (this.state === 'PATROL' || this.state === 'WATCH' || this.state === 'AMBUSH' || (this.state === 'FOLLOW' && d < 9)) {
      this.lx = x;
      this.ly = y;
      this.lz = z;
      this.set('FOLLOW');
      this.go(x, y, z);
    } else if (this.state === 'SEARCH') {
      this.lx = x;
      this.ly = y;
      this.lz = z;
      this.points.unshift({ x, y, z, locker: -1 });
      this.path = [];
      this.wait = 0;
    }
  }
  stun(): void {
    if (this.state === 'CAPTURE') return;
    this.set('STUNNED');
    this.path = [];
    this.speed = 0;
    this.touchT = 0;
    // Er taumelt aus dem Licht zurueck und gibt damit auch enge Gaenge frei
    const r = this.w.col.resolve(this.x - Math.sin(this.yaw) * 0.55, this.z - Math.cos(this.yaw) * 0.55, 0.27, this.y, 1.8),
      g = this.w.col.ground(r.x, r.z, this.y);
    if (Math.abs(g.y - this.y) < 0.4) {
      this.x = r.x;
      this.z = r.z;
      this.y = g.y;
    }
  }
  /** Spieler steigt in einen Schrank. Schwelle: Sichtkontakt innerhalb der letzten 0,6 s und Naehe laut Stufe -> er weiss es. */
  onLocker(id: number, p: PlayerView, inSight: boolean): 'caught' | 'suspicious' | 'safe' {
    if (!this.visible || this.state === 'STUNNED' || this.state === 'DISTANT_OBSERVE' || this.state === 'RETREAT') {
      if (this.state === 'STUNNED') this.lockerId = -1;
      return 'safe';
    }
    const d = this.dist(p),
      hunting = this.state === 'CHASE' || this.state === 'ALERT',
      L = this.w.lockers[id];
    if (d <= this.p.seenLocker && (inSight || (hunting && this.sinceSeen < 0.6))) {
      this.lockerId = id;
      this.set('LOCKER_INVESTIGATE');
      this.path = [];
      this.wait = 0;
      this.go(L.x + Math.sin(L.yaw) * 0.85, L.y, L.z + Math.cos(L.yaw) * 0.85);
      return 'caught';
    }
    if (hunting || inSight) {
      this.lx = L.x + Math.sin(L.yaw) * 2.2;
      this.ly = L.y;
      this.lz = L.z + Math.cos(L.yaw) * 2.2;
      this.beginSearch(false);
      return 'suspicious';
    }
    return 'safe';
  }
  private go(x: number, y: number, z: number): void {
    this.goal = { x, y, z };
    this.pi = 1;
    this.repath = 0;
    // Unerreichbare Ziele sofort verwerfen: eine Suche danach wuerde jedes Mal das ganze Netz absuchen.
    const n = this.w.nav.nearest(x, y, z);
    if (n < 0 || this.w.closed(n)) {
      this.path = [];
      return;
    }
    this.path =
      this.w.nav.path(this.x, this.y, this.z, x, y, z, 90000, (n) =>
        this.w.nav.door[n] >= 0 && this.w.doorLocked(this.w.nav.door[n]) ? 500 : 1,
      ) ?? [];
  }
  private arrived(r = 0.6): boolean {
    return Math.hypot(this.goal.x - this.x, this.goal.z - this.z) < r || this.pi >= this.path.length;
  }
  private face(yaw: number, k: number, dt: number): void {
    this.yaw += angDiff(this.yaw, yaw) * (1 - Math.exp(-k * dt));
  }
  private faceP(p: { x: number; z: number }, k: number, dt: number): void {
    this.face(Math.atan2(p.x - this.x, p.z - this.z), k, dt);
  }

  /** Entlang des Pfades gehen: Tueren werden geoeffnet, nie durchschritten. */
  private walk(sp: number, dt: number): void {
    const w = this.w;
    if (this.doorT > 0) {
      this.doorT -= dt;
      this.speed = damp(this.speed, 0, 14, dt);
      if (this.doorT <= 0) w.openDoor(this.blocked);
      return;
    }
    if (this.pi >= this.path.length) {
      this.speed = damp(this.speed, 0, 9, dt);
      return;
    }
    const n = this.path[this.pi],
      dx = n.x - this.x,
      dz = n.z - this.z,
      d = Math.hypot(dx, dz);
    if (d < 0.32) {
      this.pi++;
      return;
    }
    for (let k = this.pi; k < Math.min(this.path.length, this.pi + 3); k++) {
      const q = this.path[k];
      if (q.door >= 0 && !w.doorOpen(q.door) && Math.hypot(q.x - this.x, q.z - this.z) < 1.35) {
        if (w.doorLocked(q.door)) {
          this.path = [];
          this.speed = 0;
          return;
        }
        this.blocked = q.door;
        this.doorT = this.state === 'CHASE' ? 0.45 : 0.9;
        w.emit('handle');
        return;
      }
    }
    const a = Math.atan2(dx, dz),
      turn = Math.abs(angDiff(this.yaw, a));
    this.face(a, this.state === 'CHASE' ? 11 : 6.5, dt);
    this.speed = damp(this.speed, sp * (turn > 1.1 ? 0.35 : 1), this.state === 'CHASE' ? 4.5 : 6, dt);
    const s = Math.min(this.speed * dt, d),
      ox = this.x,
      oz = this.z;
    const r = w.col.resolve(this.x + (dx / d) * s, this.z + (dz / d) * s, 0.27, this.y, 1.8),
      g = w.col.ground(r.x, r.z, this.y);
    if (Math.abs(g.y - this.y) < 0.62) {
      this.x = r.x;
      this.z = r.z;
      this.y = g.y;
    }
    const m = Math.hypot(this.x - ox, this.z - oz);
    this.walked += m;
    this.stride += m;
    if (m < s * 0.25) {
      this.stuck += dt;
      if (this.stuck > 0.9) {
        this.stuck = 0;
        const k = w.nav.nearest(this.x, this.y, this.z);
        if (k >= 0 && Math.hypot(w.nav.x[k] - this.x, w.nav.z[k] - this.z) < 0.9) {
          this.x = w.nav.x[k];
          this.y = w.nav.y[k];
          this.z = w.nav.z[k];
        }
        this.go(this.goal.x, this.goal.y, this.goal.z);
      }
    } else this.stuck = 0;
    const L = this.speed > 2.8 ? 1.55 : 0.92;
    if (this.stride > L) {
      this.stride -= L;
      w.emit('step');
    }
  }
  /** Platzierung ausserhalb des Blickfelds, mit Mindestabstand, nie am Ausgang. */
  private place(p: PlayerView, min: number, max: number, wantLos: boolean, lit = false): boolean {
    const w = this.w,
      N = w.nav,
      c: { x: number; y: number; z: number; s: number }[] = [];
    const test = (x: number, y: number, z: number, bonus: number): void => {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < min || d > max || Math.abs(y - p.y) > 9) return;
      if (Math.hypot(x - w.exit.x, z - w.exit.z) < 18) return;
      for (const l of w.lockers) if (Math.hypot(l.x - x, l.z - z) < 1.5) return;
      const f = (-(x - p.x) * Math.sin(p.yaw) - (z - p.z) * Math.cos(p.yaw)) / d,
        los = w.col.los(x, y + 1.7, z, p.x, p.y + 1.5, p.z);
      if (los && f > 0.3) return;
      // Nur Punkte, von denen aus die Figur auch weitergehen kann
      const k = N.nearest(x, y, z, 1);
      if (k < 0 || Math.abs(N.y[k] - y) > 0.6 || w.closed(k)) return;
      const lamp = lit && w.lamps.some((l) => Math.hypot(l.x - x, l.z - z) < 4.5) ? 1.6 : 0;
      c.push({ x, y, z, s: bonus + lamp + (los === wantLos ? 3 : 0) + w.rng() * 1.5 - Math.abs(d - (min + max) / 2) / max });
    };
    for (const q of w.watch) test(q.x, q.y, q.z, 1.6);
    for (let i = 0; i < 46; i++) {
      const k = Math.floor(w.rng() * N.size);
      if (N.zone[k] === 0 && N.tight[k] < 1.2 && !w.closed(k)) test(N.x[k], N.y[k], N.z[k], 0);
    }
    if (!c.length) return false;
    c.sort((a, b) => b.s - a.s);
    this.x = c[0].x;
    this.y = c[0].y;
    this.z = c[0].z;
    this.path = [];
    this.speed = 0;
    this.aware = 0;
    this.stuck = 0;
    this.doorT = 0;
    this.faceP(p, 999, 1);
    return true;
  }
  private wander(p: PlayerView, r0: number, r1: number): void {
    const N = this.w.nav;
    let best: { x: number; y: number; z: number } | null = null;
    if (this.w.rng() < 0.35 && this.w.patrol.length) {
      const q = this.w.patrol[Math.floor(this.w.rng() * this.w.patrol.length)];
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d > r0 && d < r1 * 1.8) best = q;
    }
    for (let i = 0; i < 60 && !best; i++) {
      const k = Math.floor(this.w.rng() * N.size),
        d = Math.hypot(N.x[k] - p.x, N.z[k] - p.z);
      if (d >= r0 && d <= r1 && N.tight[k] < 1.2 && !this.w.closed(k) && Math.abs(N.y[k] - p.y) < 6)
        best = { x: N.x[k], y: N.y[k], z: N.z[k] };
    }
    if (!best) best = { x: p.x, y: p.y, z: p.z };
    this.go(best.x, best.y, best.z);
    if (!this.path.length) this.wait = 0.5;
  }
  private beginSearch(wide = true): void {
    this.points = [{ x: this.lx, y: this.ly, z: this.lz, locker: -1 }];
    const N = this.w.nav;
    const near = this.w.lockers
      .map((l) => ({ l, d: Math.hypot(l.x - this.lx, l.z - this.lz) }))
      .filter((q) => q.d < 13)
      .sort((a, b) => a.d - b.d);
    if (wide && near.length && this.stage >= 5) {
      const l = near[0].l;
      this.points.push({ x: l.x + Math.sin(l.yaw) * 1.1, y: l.y, z: l.z + Math.cos(l.yaw) * 1.1, locker: l.id });
    }
    for (let i = 0; i < 80 && this.points.length < 6; i++) {
      const k = Math.floor(this.w.rng() * N.size),
        d = Math.hypot(N.x[k] - this.lx, N.z[k] - this.lz);
      if (d > 4 && d < 13 && Math.abs(N.y[k] - this.ly) < 4 && !this.w.closed(k))
        this.points.push({ x: N.x[k], y: N.y[k], z: N.z[k], locker: -1 });
    }
    this.set('SEARCH');
    this.path = [];
    this.wait = 0;
    this.w.emit('search');
  }
  private capture(kind: 'touch' | 'locker'): void {
    if (this.state === 'CAPTURE') return;
    this.captureKind = kind;
    this.state = 'CAPTURE';
    this.t = 0;
    this.speed = 0;
    this.w.emit('capture', { kind });
  }
  /** Freier, begehbarer Weg fuer einen Griff: Zaeune und Gelaender halten ihn auf, obwohl man hindurchsieht. */
  private reachable(p: PlayerView): boolean {
    const c = this.w.col,
      top = Math.min(this.y, p.y);
    return (
      Math.abs(p.y - this.y) < 1.1 &&
      c.los(this.x, this.y + 1.4, this.z, p.x, p.y + Math.min(1.2, p.height), p.z, '', false) &&
      c.los(this.x, top + 0.85, this.z, p.x, top + 0.85, p.z, '', false)
    );
  }
  private startAlert(p: PlayerView): void {
    this.lx = p.x;
    this.ly = p.y;
    this.lz = p.z;
    this.set('ALERT');
    this.path = [];
    this.w.emit('alert');
  }
  private startChase(): void {
    this.set('CHASE');
    this.repath = 0;
    this.breath = 1;
    this.winded = false;
    this.w.emit('chase');
  }
  /** Sichtkontakt fuellt die Aufmerksamkeit; voll -> ALERT -> Jagd. Eine Abklingzeit macht ihn nur etwas traeger. */
  private notice(p: PlayerView, dt: number, sees: boolean): boolean {
    const r = this.sightRange(p),
      d = this.dist(p);
    if (sees)
      this.aware = clamp(
        this.aware + (dt / (this.p.react * this.d.react * (this.cool > 0 ? 1.6 : 1))) * (1.7 - d / r + (d < 6 ? 1.2 : 0)),
        0,
        1,
      );
    else this.aware = clamp(this.aware - dt * 0.35, 0, 1);
    if (this.aware >= 1) {
      this.startAlert(p);
      return true;
    }
    return false;
  }
  /**
   * Zentrale Gefahrenpruefung, laeuft vor jeder Patrouillen-, Beobachtungs- oder Rueckzugsentscheidung.
   * 1. Koerperkontakt ist in jedem aktiven Zustand gefaehrlich. Ausserhalb der Jagd gibt es einen kurzen Moment zum Reagieren.
   * 2. Wer ihm zu nahe kommt, wird bemerkt: im Blickfeld immer, im Ruecken durch hoerbare Bewegung.
   */
  private urgent(dt: number, p: PlayerView, sees: boolean): boolean {
    const S = this.state;
    if (p.hidden || this.grace > 0 || S === 'DORMANT' || S === 'STUNNED' || S === 'LOCKER_INVESTIGATE') {
      this.touchT = 0;
      return false;
    }
    const d = this.dist(p),
      hunting = S === 'CHASE' || S === 'ALERT';
    if (d < CONTACT && this.reachable(p)) {
      this.touchT += dt;
      if (this.touchT > (S === 'CHASE' ? 0 : S === 'ALERT' ? 0.15 : 0.35) * (hunting && S === 'CHASE' ? 1 : this.d.react)) {
        this.capture('touch');
        return true;
      }
      this.faceP(p, 14, dt);
      if (!hunting) this.startAlert(p);
      return true;
    }
    this.touchT = Math.max(0, this.touchT - dt * 2);
    if (hunting || d > this.p.near || Math.abs(p.y - this.y) > 2.4) return false;
    const felt =
      !sees && d < 3.4 && p.speed > 0.7 && p.crouch < 0.4 && this.w.col.los(this.x, this.y + 1.5, this.z, p.x, p.y + p.height * 0.7, p.z);
    if (!sees && !felt) return false;
    this.aware = clamp(this.aware + dt / (0.34 * this.d.react), 0, 1);
    if (this.aware >= 1) {
      this.startAlert(p);
      return true;
    }
    this.faceP(p, felt ? 7 : 5, dt);
    return false;
  }
  /** Erster Auftritt: tritt ausserhalb des Blickfelds hinter einer Ecke hervor und bleibt sichtbar stehen. */
  private enter(p: PlayerView, min: number, max: number): boolean {
    const w = this.w,
      N = w.nav,
      e = p.y + 1.5,
      v = Math.hypot(p.vx, p.vz);
    // Zweiter Standpunkt: ein paar Schritte weiter auf dem Laufweg
    let ax = p.x,
      az = p.z;
    if (v > 1) {
      const qx = p.x + (p.vx / v) * 9,
        qz = p.z + (p.vz / v) * 9;
      if (w.col.los(p.x, p.y + 0.9, p.z, qx, p.y + 0.9, qz, '', false)) {
        ax = qx;
        az = qz;
      }
    }
    let best: { a: number; b: number; s: number } | null = null;
    for (let i = 0; i < 170; i++) {
      const b = Math.floor(w.rng() * N.size),
        d = Math.hypot(N.x[b] - p.x, N.z[b] - p.z);
      if (d < min || d > max || N.zone[b] !== 0 || N.tight[b] > 1.2 || w.closed(b) || Math.abs(N.y[b] - p.y) > 6) continue;
      const f = (-(N.x[b] - p.x) * Math.sin(p.yaw) - (N.z[b] - p.z) * Math.cos(p.yaw)) / d;
      if (f < 0.35 || Math.hypot(N.x[b] - w.exit.x, N.z[b] - w.exit.z) < 18) continue;
      const [sx, sz] = i % 2 ? [ax, az] : [p.x, p.z];
      if (!w.col.los(sx, e, sz, N.x[b], N.y[b] + 1.2, N.z[b])) continue;
      const lamp = w.lamps.some((l) => Math.hypot(l.x - N.x[b], l.z - N.z[b]) < 5) ? 1.5 : 0;
      for (let k = 0; k < 10; k++) {
        const g = w.rng() * 6.283,
          q = 1.8 + w.rng() * 5,
          a = N.nearest(N.x[b] + Math.sin(g) * q, N.y[b], N.z[b] + Math.cos(g) * q, 1.5);
        if (a < 0 || N.zone[a] !== 0 || w.closed(a) || Math.hypot(N.x[a] - p.x, N.z[a] - p.z) < min * 0.8) continue;
        if (w.col.los(p.x, e, p.z, N.x[a], N.y[a] + 1.7, N.z[a]) || w.col.los(p.x, e, p.z, N.x[a], N.y[a] + 0.7, N.z[a])) continue;
        const s = lamp + f + w.rng() * 0.6 - q * 0.05;
        if (!best || s > best.s) best = { a, b, s };
        break;
      }
    }
    if (!best) return false;
    this.x = N.x[best.a];
    this.y = N.y[best.a];
    this.z = N.z[best.a];
    this.speed = this.aware = this.stuck = this.doorT = 0;
    this.enterTo = { x: N.x[best.b], y: N.y[best.b], z: N.z[best.b] };
    this.go(this.enterTo.x, this.enterTo.y, this.enterTo.z);
    if (this.path.length < 2 || this.path.length > 12) {
      this.enterTo = null;
      return false;
    }
    this.yaw = Math.atan2(this.enterTo.x - this.x, this.enterTo.z - this.z);
    return true;
  }
  /** Abfangpunkt voraus auf dem Laufweg des Spielers, den dieser gerade nicht sehen kann. */
  private flank(p: PlayerView): boolean {
    const N = this.w.nav,
      v = Math.hypot(p.vx, p.vz),
      hx = v > 0.5 ? p.vx / v : -Math.sin(p.yaw),
      hz = v > 0.5 ? p.vz / v : -Math.cos(p.yaw);
    let best = -1,
      bs = -1e9;
    for (let i = 0; i < 50; i++) {
      const k = Math.floor(this.w.rng() * N.size),
        dx = N.x[k] - p.x,
        dz = N.z[k] - p.z,
        d = Math.hypot(dx, dz);
      if (d < 11 || d > 26 || N.tight[k] > 1.2 || this.w.closed(k) || Math.abs(N.y[k] - p.y) > 5) continue;
      const f = (dx * hx + dz * hz) / d;
      if (f < 0.55 || this.w.col.los(p.x, p.y + 1.5, p.z, N.x[k], N.y[k] + 1.6, N.z[k])) continue;
      const s = f * 6 - Math.hypot(N.x[k] - this.x, N.z[k] - this.z) * 0.12 + this.w.rng();
      if (s > bs) {
        bs = s;
        best = k;
      }
    }
    if (best < 0) return false;
    this.go(N.x[best], N.y[best], N.z[best]);
    return this.path.length > 1;
  }
  /** Lauert vor der Tuer des Gebaeudes, in dem er den Spieler zuletzt verloren hat. */
  private ambush(p: PlayerView): boolean {
    if (!p.zone || this.sinceSeen > 50) return false;
    const D = this.w.doors.filter((q) => Math.hypot(q.x - this.lx, q.z - this.lz) < 14);
    if (!D.length) return false;
    const q = D[Math.floor(this.w.rng() * D.length)];
    for (const s of [1, -1]) {
      const x = q.x + Math.sin(q.yaw) * 3 * s,
        z = q.z + Math.cos(q.yaw) * 3 * s,
        k = this.w.nav.nearest(x, q.y, z, 1.5);
      if (k < 0 || this.w.nav.zone[k] !== 0 || this.w.closed(k)) continue;
      this.go(x, q.y, z);
      if (!this.path.length) continue;
      this.set('AMBUSH');
      this.guard = Math.atan2(q.x - x, q.z - z);
      this.wait = 0;
      return true;
    }
    return false;
  }
  private guard = 0;
  /** Naechstes Ziel einer Patrouille: lauern, abschneiden oder streifen. */
  private roam(p: PlayerView): void {
    if (this.cool > 0) {
      this.wander(p, 20, 42);
      return;
    }
    if (this.stage >= 6 && this.w.rng() < 0.45 && this.ambush(p)) return;
    if (this.stage >= 2 && this.w.rng() < 0.42 && this.flank(p)) return;
    this.wander(p, Math.min(6, this.p.follow * 0.4), this.p.follow * 1.35);
  }

  update(dt: number, p: PlayerView, playerSees: boolean): void {
    if (this.state === 'CAPTURE') {
      this.t += dt;
      return;
    }
    this.t += dt;
    this.cool = Math.max(0, this.cool - dt);
    this.grace = Math.max(0, this.grace - dt);
    if (this.state !== 'STUNNED') this.dazzle = Math.max(0, this.dazzle - dt);
    if (this.stage < 1) return;
    const sees = this.visible && this.state !== 'STUNNED' && this.grace <= 0 && this.sees(p);
    if (sees) {
      this.sinceSeen = 0;
      this.lx = p.x;
      this.ly = p.y;
      this.lz = p.z;
      this.lvx = p.vx;
      this.lvz = p.vz;
    } else this.sinceSeen += dt;
    if (playerSees) {
      this.seenByPlayer += dt;
      this.unseen = 0;
      if (this.seenByPlayer > 0.5) this.sighted = true;
    } else this.unseen += dt;
    const d = this.dist(p),
      look = angDiff(this.yaw, Math.atan2(p.x - this.x, p.z - this.z)),
      ahead = this.path[Math.min(this.pi + 1, this.path.length - 1)];
    // Kopf fuehrt den Koerper: erst Blick, dann Drehung
    const turn = ahead && this.speed > 0.4 ? clamp(angDiff(this.yaw, Math.atan2(ahead.x - this.x, ahead.z - this.z)) * 1.2, -1, 1) : 0;
    this.headYaw = damp(
      this.headYaw,
      (sees || this.state === 'DISTANT_OBSERVE' || this.state === 'WATCH' || this.state === 'RETREAT') && Math.abs(look) < 1.5
        ? clamp(look, -1.1, 1.1)
        : this.state === 'SEARCH' || this.state === 'PATROL' || this.state === 'AMBUSH'
          ? clamp(turn + Math.sin(this.t * 1.1) * 0.5, -1.1, 1.1)
          : turn,
      5,
      dt,
    );
    if (this.urgent(dt, p, sees)) return;
    switch (this.state) {
      case 'DORMANT': {
        this.dormantT -= dt;
        if (this.dormantT > 0) break;
        const S = this.stage;
        let ok: boolean;
        if (S === 1) ok = this.enter(p, 18, 31) || (this.misses > 2 && this.place(p, 18, 32, true, true));
        else if (S === 2) ok = this.enter(p, 14, 27) || this.place(p, 15, 28, true);
        else ok = this.place(p, 22, 44, false);
        if (!ok) {
          this.misses++;
          this.dormantT = 1;
          break;
        }
        this.seenByPlayer = 0;
        this.unseen = 0;
        this.set(S === 1 ? 'DISTANT_OBSERVE' : S === 2 ? 'WATCH' : 'PATROL');
        this.w.emit('spawn');
        break;
      }
      case 'DISTANT_OBSERVE': {
        if (this.enterTo && !this.arrived(0.5) && this.t < 14) {
          this.walk(this.p.walk, dt);
          break;
        }
        if (this.enterTo) this.unseen = 0;
        this.enterTo = null;
        this.faceP(p, 3, dt);
        // Kommt der Spieler naeher, weicht er nicht: er wartet und geht dann selbst einen Schritt entgegen
        if (d < 12 && sees && this.t > 3) {
          if (this.repath <= 0) {
            this.go(p.x, p.y, p.z);
            this.repath = 0.8;
          }
          this.repath -= dt;
          this.walk(0.9, dt);
          this.notice(p, dt * 0.35, true);
          break;
        }
        this.speed = damp(this.speed, 0, 8, dt);
        if (this.seenByPlayer > 3.2) this.retreat(p);
        else if (this.unseen > (this.sighted ? 12 : 6)) this.vanish(this.sighted ? 6 : 0.4, this.sighted ? 6 : 0.4);
        break;
      }
      case 'WATCH': {
        if (this.enterTo) {
          if (!this.arrived(0.5) && this.t < 12) {
            this.walk(this.p.walk, dt);
            break;
          }
          this.enterTo = null;
        }
        this.faceP(p, 4, dt);
        if (sees && d < 24) {
          // Er kommt naeher, langsam und ohne den Blick zu wenden; haelt der Blickkontakt an, bricht er los
          if (this.notice(p, dt * (d < 14 ? 0.42 : 0.16), true)) break;
          if (d > 5) {
            if (this.repath <= 0) {
              this.go(p.x, p.y, p.z);
              this.repath = 0.8;
            }
            this.repath -= dt;
            this.walk(playerSees ? 1.15 : this.p.walk * 1.25, dt);
          } else this.speed = damp(this.speed, 0, 8, dt);
        } else {
          this.speed = damp(this.speed, 0, 8, dt);
          if (this.t > (this.sighted ? 3.5 : 7)) {
            if (!this.sighted) this.vanish(0.3, 0.3);
            else {
              this.set('PATROL');
              this.roam(p);
            }
          }
        }
        break;
      }
      case 'RETREAT': {
        // Nur Stufe 1 und nach der ersten kurzen Jagd: er ueberquert langsam die Strasse und verschwindet hinter einem Haus
        this.walk(this.p.walk * (this.stage === 1 ? 1 : 1.4), dt);
        if (!playerSees && this.t > 2 && !this.w.col.los(this.x, this.y + 1.7, this.z, p.x, p.y + 1.5, p.z))
          this.vanish(this.stage === 1 ? 7 : 3, 5);
        else if (this.unseen > 4 && this.t > 6) this.vanish(4, 4);
        else if (this.arrived()) this.retreat(p);
        break;
      }
      case 'AMBUSH': {
        if (this.notice(p, dt * 1.3, sees)) break;
        if (!this.arrived(0.6) && this.t < 22) {
          this.walk(this.p.walk * 1.5, dt);
          break;
        }
        this.face(this.guard, 5, dt);
        this.speed = damp(this.speed, 0, 9, dt);
        this.wait += dt;
        if (this.wait > 7 + this.stage * 0.5 || (!p.zone && this.wait > 2.5)) {
          this.set('PATROL');
          this.wait = 0.4;
        }
        break;
      }
      case 'PATROL': {
        if (this.stage >= 3 && this.notice(p, dt, sees)) break;
        if (this.stage < 3 && sees && d < 26) {
          this.set('WATCH');
          this.repath = 0;
          break;
        }
        if (this.wait > 0) {
          this.wait -= dt;
          this.speed = damp(this.speed, 0, 8, dt);
          if (this.wait <= 0) this.roam(p);
          break;
        }
        this.walk(this.p.walk * (this.stage < 3 || d > 24 ? 1.3 : 1), dt);
        if (this.arrived()) this.wait = 0.6 + this.w.rng() * 1.9;
        if (this.unseen > 14 && d > 42 && this.cool <= 0 && this.place(p, 22, 36, false)) {
          this.unseen = 6;
          this.wander(p, 5, this.p.follow);
        }
        break;
      }
      case 'FOLLOW':
        if (this.stage >= 3 && this.notice(p, dt, sees)) break;
        if (this.stage < 3 && sees && d < 20) {
          this.set('WATCH');
          this.repath = 0;
          break;
        }
        this.walk(this.p.walk * 1.45, dt);
        if (this.arrived(1.2)) {
          if (this.stage >= 3) this.beginSearch(false);
          else {
            this.set('PATROL');
            this.wait = 1.2;
          }
        }
        break;
      case 'ALERT':
        this.faceP(p, 10, dt);
        this.speed = damp(this.speed, 0, 10, dt);
        if (this.t >= (this.stage < 3 ? 0.55 : 0.26) * this.d.react) {
          this.sinceSeen = Math.min(this.sinceSeen, 0.5);
          this.startChase();
        }
        break;
      case 'CHASE':
        this.hunt(dt, p, d, sees);
        break;
      case 'SEARCH':
        this.search(dt, p, sees);
        break;
      case 'STUNNED':
        this.speed = damp(this.speed, 0, 12, dt);
        if (this.t >= this.d.stun) {
          // Nachbild auf der Netzhaut: wer die Zeit zur Flucht nutzt, entkommt; wer stehen bleibt, wird weiter gejagt
          this.aware = 0;
          this.dazzle = 3.5;
          if (!p.hidden && this.sees(p)) {
            this.sinceSeen = 0;
            this.startChase();
          } else if (this.stage >= 3) this.beginSearch();
          else this.retreat(p);
        }
        break;
      case 'LOCKER_INVESTIGATE': {
        const L = this.w.lockers[this.lockerId];
        if (!p.hidden) {
          this.lockerId = -1;
          this.sinceSeen = 0;
          this.startChase();
          break;
        }
        if (this.wait > 0) {
          this.face(L.yaw + Math.PI, 9, dt);
          this.speed = damp(this.speed, 0, 12, dt);
          const was = this.wait;
          this.wait -= dt;
          // Stille, dann der Griff, dann die Tuer
          if (was > 0.62 && this.wait <= 0.62) this.w.emit('handle');
          if (this.wait <= 0) this.capture('locker');
          break;
        }
        const left = Math.hypot(this.goal.x - this.x, this.goal.z - this.z);
        this.walk(left < 2.6 ? 1.35 : Math.max(2.6, this.p.chase * 0.8), dt);
        if (left < 0.5 || this.t > 6 || this.pi >= this.path.length) {
          this.wait = 1.7;
          this.w.emit('quiet');
        }
        break;
      }
    }
  }
  /** Jagd: bricht bei bestehendem Sichtkontakt nie ab. Nach langem Sprint geht ihm kurz die Luft aus. */
  private hunt(dt: number, p: PlayerView, d: number, sees: boolean): void {
    if (p.hidden) {
      this.beginSearch();
      return;
    }
    if (this.winded) {
      this.breath += dt / 5;
      if (this.breath >= 1) this.winded = false;
    } else if (this.speed > 2.5) {
      this.breath -= (dt * this.d.react) / this.p.tire;
      if (this.breath <= 0) {
        this.breath = 0;
        this.winded = true;
        this.w.emit('winded');
      }
    }
    const know = this.sinceSeen < 1.1;
    if (know) {
      this.lx = p.x;
      this.ly = p.y;
      this.lz = p.z;
    }
    this.repath -= dt;
    if (this.repath <= 0 || this.pi >= this.path.length) {
      // Vorhalten, solange er ihn sieht; danach laeuft er dorthin, wohin der Spieler zuletzt unterwegs war
      const k = know ? (d > 8 ? Math.min(1.1, d / 12) : 0) : this.sinceSeen < 2.4 ? 1.4 : 0,
        ax = this.lx + this.lvx * k,
        az = this.lz + this.lvz * k;
      this.go(ax, this.ly, az);
      if (!this.path.length && k) this.go(this.lx, this.ly, this.lz);
      this.repath = d < 5 ? 0.18 : 0.45;
    }
    if (know && d < 2.4 && Math.abs(p.y - this.y) < 0.6) {
      this.path = [
        { x: this.x, y: this.y, z: this.z, door: -1 },
        { x: p.x, y: p.y, z: p.z, door: -1 },
      ];
      this.pi = 1;
    }
    this.walk(this.p.chase * this.d.speed * this.w.mods.speed * (this.winded ? 0.7 : 1), dt);
    // Stufe 2: die erste Jagd ist kurz. Ausser Atem laesst er ab und verschwindet.
    if (this.stage < 3 && this.winded && d > 4) {
      this.cool = 6;
      this.w.emit('lost');
      this.retreat(p);
      return;
    }
    if (!sees && this.sinceSeen > this.p.lose * (this.winded ? 0.6 : 1) && (this.arrived(1) || this.sinceSeen > this.p.lose + 5)) {
      this.w.emit('lost');
      if (this.stage < 3) {
        this.cool = 5;
        this.retreat(p);
      } else this.beginSearch();
    }
  }
  private search(dt: number, p: PlayerView, sees: boolean): void {
    if (this.notice(p, dt * 1.6, sees)) return;
    if (this.t > this.p.search * this.d.search) {
      // Atempause: er streift weiter weg, reagiert aber auf jede Begegnung
      this.cool = this.stage >= 8 ? 9 : this.stage >= 6 ? 12 : 15;
      this.set('PATROL');
      this.roam(p);
      return;
    }
    if (this.wait > 0) {
      this.wait -= dt;
      this.speed = damp(this.speed, 0, 9, dt);
      this.yaw += Math.sin(this.t * 1.7) * dt * 0.9;
      return;
    }
    if (!this.path.length || this.arrived(0.7)) {
      if (this.path.length) {
        const q = this.points[0];
        this.points.shift();
        this.path = [];
        this.wait = q && q.locker >= 0 ? 2.2 : 0.8 + this.w.rng() * 1.1;
        if (q && q.locker >= 0) this.w.emit('peek', { id: q.locker });
        return;
      }
      const n = this.points[0];
      if (!n) {
        this.t = 999;
        return;
      }
      this.go(n.x, n.y, n.z);
      if (!this.path.length) this.points.shift();
      return;
    }
    this.walk(this.p.walk * 1.35, dt);
  }
  private retreat(p: PlayerView): void {
    const N = this.w.nav;
    let b = -1,
      bs = -1e9;
    for (let i = 0; i < 40; i++) {
      const k = Math.floor(this.w.rng() * N.size),
        d = Math.hypot(N.x[k] - this.x, N.z[k] - this.z),
        e = Math.hypot(N.x[k] - p.x, N.z[k] - p.z);
      if (d < 6 || d > 26 || N.zone[k] !== 0 || this.w.closed(k)) continue;
      const s = e * 0.4 - d * 0.5 + (this.w.col.los(p.x, p.y + 1.5, p.z, N.x[k], N.y[k] + 1.6, N.z[k]) ? 0 : 12);
      if (s > bs) {
        bs = s;
        b = k;
      }
    }
    if (this.state !== 'RETREAT') this.set('RETREAT');
    if (b >= 0) {
      this.retreatAt = { x: N.x[b], y: N.y[b], z: N.z[b] };
      this.go(this.retreatAt.x, this.retreatAt.y, this.retreatAt.z);
    } else this.path = [];
  }
  private vanish(t: number, spread = 6): void {
    this.set('DORMANT');
    this.enterTo = null;
    this.dormantT = t + this.w.rng() * spread;
    this.seenByPlayer = 0;
    this.path = [];
    this.w.emit('vanish');
  }
  /** Regie: kontrollierter Auftritt ausser Sicht (z. B. Stufe 4: Schatten in der Gasse). */
  relocateNear(p: PlayerView, min: number, max: number): boolean {
    if (this.state !== 'PATROL' && this.state !== 'DORMANT' && this.state !== 'WATCH' && this.state !== 'RETREAT') return false;
    if (this.visible && this.unseen < 1.5) return false;
    if (!this.place(p, min, max, false)) return false;
    this.unseen = 2;
    this.set('PATROL');
    this.go(p.x, p.y, p.z);
    this.path = this.path.slice(0, Math.max(2, this.path.length - 2));
    return true;
  }
}
