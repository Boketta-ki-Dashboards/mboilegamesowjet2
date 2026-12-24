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
/** Woher er weiss, wo er suchen soll. Er kennt nur Orte, die er selbst bemerkt hat oder die ihm jemand gemeldet hat. */
export type HintSrc = 'sight' | 'sound' | 'light' | 'prints' | 'witness' | 'alarm' | 'radio';
export interface Hint {
  x: number;
  y: number;
  z: number;
  /** Alter in Sekunden */ age: number;
  src: HintSrc;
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
  /** Dampf oder Schneefahne zwischen zwei Punkten nimmt beiden Seiten die Sicht. */
  veil?(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean;
  /** Runde ohne Hinweis: noch haengende Plakate und Posten der heutigen Nacht. */ beat?(): Node3[];
  /** Orte, an denen er in dieser Nacht zum ersten Mal zu sehen sein soll. */ first?: { x: number; z: number }[];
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
      | 'winded'
      | 'told'
      | 'doubt'
      | 'listen'
      | 'cut'
      | 'arrive',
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
  /** Schrittzyklus in halben Umlaeufen */ gait = 0;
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
  /** Juengster Hinweis; bleibt nach dem Verlust des Sichtkontakts stehen und altert. */ hint: Hint | null = null;
  /** Er steht still und lauscht: hoert dann deutlich besser. */ ear = 0;
  /** Was ihn gerade fuehrt, solange er einem Hinweis nachgeht. */ lead: HintSrc | null = null;
  private legs: Node3[] = [];
  private pause = 0;
  private campT = 0;
  private lastZone = 0;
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
  /** Schrittlaenge der laufenden Gangart. */
  get pace(): number {
    return this.speed > 2.8 ? 1.5 : 0.86;
  }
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

  /** Zone, in der er den Spieler zuletzt gesehen hat (0 = draussen). */
  get hintZone(): number {
    return this.lastZone;
  }
  /** Kapitel geschafft: er bleibt stehen und ist keine Gefahr mehr. */
  standDown(): void {
    if (this.state === 'CAPTURE') return;
    this.state = 'DORMANT';
    this.dormantT = 1e9;
    this.path = [];
    this.speed = 0;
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
    if (d > 1.3 && this.w.veil?.(this.x, e, this.z, p.x, p.y + p.height * 0.8, p.z)) return false;
    return (
      this.w.col.los(this.x, e, this.z, p.x, p.y + p.height * 0.93, p.z) ||
      this.w.col.los(this.x, e, this.z, p.x, p.y + p.height * 0.62, p.z)
    );
  }
  sightRange(p: PlayerView): number {
    const k = this.dazzle > 0 ? 0.42 : 1;
    return k * this.p.sight * this.d.sight * this.w.mods.sight * (p.lightOn ? 1.25 : 0.92) * (p.crouch > 0.4 ? 0.7 : 1) * p.lit;
  }
  /** Geraeusch an Position: er merkt sich den Ort und geht nachsehen. */
  hear(x: number, y: number, z: number, r: number, p: PlayerView): void {
    if (this.stage < 1 || p.hidden || this.grace > 0 || !this.visible) return;
    const R = r * this.p.hearing * this.w.mods.hearing * (this.cool > 0 ? 0.7 : 1) * (this.ear > 0 ? 1.55 : 1),
      d = Math.hypot(x - this.x, z - this.z);
    if (d > R) return;
    if (d > R * 0.55 && !this.w.col.los(this.x, this.y + 1.7, this.z, x, y + 1, z)) return;
    if (this.state === 'FOLLOW' && d >= 9 && this.lead !== 'sound') return;
    this.tell('sound', x, y, z);
  }
  /**
   * Ein Hinweis erreicht ihn: selbst gehoert, Spur, Zeuge, Klingel oder Funk. Er geht zu Fuss hin; `via` wird vorher geprueft.
   * Wer gerade gesehen wird, lenkt ihn damit nicht ab.
   */
  tell(src: HintSrc, x: number, y: number, z: number, via?: Node3 | null): boolean {
    const S = this.state;
    if (S === 'CAPTURE' || S === 'LOCKER_INVESTIGATE' || S === 'ALERT' || (S === 'CHASE' && this.sinceSeen < 2.2)) return false;
    // Eine laufende eigene Beobachtung wiegt schwerer als ein aelterer Bericht
    if (this.hint && this.hint.src === 'sight' && this.hint.age < 3 && src === 'radio') return false;
    this.hint = { x, y, z, age: 0, src };
    this.lx = x;
    this.ly = y;
    this.lz = z;
    if (S === 'DORMANT' || S === 'STUNNED' || S === 'DISTANT_OBSERVE' || S === 'RETREAT') return true;
    if (S === 'WATCH' && src !== 'witness' && src !== 'alarm') return true;
    if (S === 'SEARCH' && src === 'sound') {
      this.points.unshift({ x, y, z, locker: -1 });
      this.path = [];
      this.wait = 0;
      return true;
    }
    this.legs = via ? [via, { x, y, z }] : [{ x, y, z }];
    this.lead = src;
    this.pause = src === 'alarm' || src === 'witness' ? 0.9 : src === 'prints' ? 0.35 : 0.2;
    this.set('FOLLOW');
    this.path = [];
    this.w.emit('told');
    return true;
  }
  /** Er bleibt stehen und horcht. */
  listen(sec: number): void {
    if (this.state !== 'PATROL' && this.state !== 'SEARCH') return;
    this.ear = sec;
    this.wait = Math.max(this.wait, sec);
    this.w.emit('listen');
  }
  /**
   * Abschneiden: aus der zuletzt beobachteten Laufrichtung schliesst er auf den naechsten Engpass und laeuft wirklich dorthin.
   * Wer nach dem Abbiegen anders weiterlaeuft, spielt diese Annahme aus.
   */
  cutoff(P: Node3[], sec = 6): boolean {
    if (!P.length || this.sinceSeen > 9 || (this.state !== 'SEARCH' && this.state !== 'PATROL')) return false;
    const qx = this.lx + this.lvx * sec,
      qz = this.lz + this.lvz * sec,
      q = [...P].sort((a, b) => Math.hypot(a.x - qx, a.z - qz) - Math.hypot(b.x - qx, b.z - qz))[0];
    if (Math.hypot(q.x - this.x, q.z - this.z) < 3) return false;
    this.go(q.x, q.y, q.z);
    if (this.path.length < 2) return false;
    this.set('AMBUSH');
    this.guard = Math.atan2(this.lx - q.x, this.lz - q.z);
    this.wait = 0;
    this.haste = 2.1;
    this.w.emit('cut');
    return true;
  }
  private haste = 1.5;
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
    // Halbe Schrittzyklen: bei n + 0,5 setzt ein Stiefel auf. Darstellung und Klang lesen denselben Wert
    const was = Math.floor(this.gait - 0.5);
    this.gait += m / this.pace;
    if (Math.floor(this.gait - 0.5) > was) w.emit('step');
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
  /** Streift im Ring um einen bekannten Ort (letzter Hinweis oder eigener Standort). */
  private wander(q: { x: number; y: number; z: number }, r0: number, r1: number): void {
    const N = this.w.nav;
    let best: { x: number; y: number; z: number } | null = null;
    for (let i = 0; i < 70 && !best; i++) {
      const k = Math.floor(this.w.rng() * N.size),
        d = Math.hypot(N.x[k] - q.x, N.z[k] - q.z);
      if (d >= r0 && d <= r1 && N.tight[k] < 1.2 && !this.w.closed(k) && Math.abs(N.y[k] - q.y) < 6)
        best = { x: N.x[k], y: N.y[k], z: N.z[k] };
    }
    if (!best) best = { x: q.x, y: q.y, z: q.z };
    this.go(best.x, best.y, best.z);
    if (!this.path.length) this.wait = 0.5;
  }
  /** Naechster Punkt seiner Runde: noch haengende Plakate und Posten dieser Nacht, nie zweimal derselbe. */
  private round(far = 0): boolean {
    const B = this.w.beat?.() ?? this.w.patrol;
    if (!B.length) return false;
    let best: Node3 | null = null,
      bs = -1e9;
    for (const q of B) {
      const d = Math.hypot(q.x - this.x, q.z - this.z),
        h = this.hint ? Math.hypot(q.x - this.hint.x, q.z - this.hint.z) : 0;
      if (d < 5 || h < far) continue;
      const s = this.w.rng() * 34 - d * 0.42 - (Math.hypot(q.x - this.lastBeat.x, q.z - this.lastBeat.z) < 4 ? 60 : 0);
      if (s > bs) {
        bs = s;
        best = q;
      }
    }
    if (!best) return false;
    this.lastBeat = best;
    const a = this.w.rng() * 6.283,
      k = this.w.nav.nearest(best.x + Math.sin(a) * 2.4, best.y, best.z + Math.cos(a) * 2.4, 3);
    if (k < 0 || this.w.closed(k)) return false;
    this.go(this.w.nav.x[k], this.w.nav.y[k], this.w.nav.z[k]);
    return this.path.length > 1;
  }
  private lastBeat: { x: number; z: number } = { x: 1e9, z: 1e9 };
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
      const lamp =
        (w.lamps.some((l) => Math.hypot(l.x - N.x[b], l.z - N.z[b]) < 5) ? 1.5 : 0) +
        (w.first?.some((l) => Math.hypot(l.x - N.x[b], l.z - N.z[b]) < 8) ? 2.2 : 0);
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
  /** Abfangpunkt voraus in der zuletzt beobachteten Laufrichtung, von dort nicht einsehbar. */
  private flank(): boolean {
    const N = this.w.nav,
      v = Math.hypot(this.lvx, this.lvz);
    if (v < 0.5 || this.sinceSeen > 25) return false;
    const hx = this.lvx / v,
      hz = this.lvz / v;
    let best = -1,
      bs = -1e9;
    for (let i = 0; i < 50; i++) {
      const k = Math.floor(this.w.rng() * N.size),
        dx = N.x[k] - this.lx,
        dz = N.z[k] - this.lz,
        d = Math.hypot(dx, dz);
      if (d < 11 || d > 26 || N.tight[k] > 1.2 || this.w.closed(k) || Math.abs(N.y[k] - this.ly) > 5) continue;
      const f = (dx * hx + dz * hz) / d;
      if (f < 0.55 || this.w.col.los(this.lx, this.ly + 1.5, this.lz, N.x[k], N.y[k] + 1.6, N.z[k])) continue;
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
  private ambush(): boolean {
    if (!this.lastZone || this.sinceSeen > 50) return false;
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
      this.haste = 1.5;
      return true;
    }
    return false;
  }
  private guard = 0;
  /**
   * Naechstes Ziel einer Patrouille. Ein frischer Hinweis zieht ihn an, ein alter wird zu einem groesseren Suchring,
   * ohne Hinweis geht er seine Runde. Die wirkliche Position des Spielers geht hier nie ein.
   */
  private roam(): void {
    const H = this.hint;
    if (this.cool > 0) {
      if (!this.round(26)) this.wander(this.lx || this.lz ? { x: this.lx, y: this.ly, z: this.lz } : this, 20, 42);
      return;
    }
    if (this.stage >= 6 && this.w.rng() < 0.45 && this.ambush()) return;
    if (this.stage >= 2 && this.w.rng() < 0.42 && this.flank()) return;
    if (H && H.age < 26 + this.stage * 3 && this.w.rng() < 0.72) {
      this.wander(H, 3, Math.min(24, 8 + H.age * 0.55));
      return;
    }
    if (!this.round()) this.wander(this, 8, 26);
  }

  update(dt: number, p: PlayerView, playerSees: boolean): void {
    if (this.state === 'CAPTURE') {
      this.t += dt;
      return;
    }
    this.t += dt;
    this.cool = Math.max(0, this.cool - dt);
    this.grace = Math.max(0, this.grace - dt);
    this.ear = Math.max(0, this.ear - dt);
    if (this.hint) this.hint.age += dt;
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
      this.lastZone = p.zone;
      if (this.hint) Object.assign(this.hint, { x: p.x, y: p.y, z: p.z, age: 0, src: 'sight' });
      else this.hint = { x: p.x, y: p.y, z: p.z, age: 0, src: 'sight' };
    } else this.sinceSeen += dt;
    if (playerSees) {
      this.seenByPlayer += dt;
      this.unseen = 0;
      if (this.seenByPlayer > 0.5) this.sighted = true;
    } else this.unseen += dt;
    const d = this.dist(p),
      // Wohin er blickt: zum Spieler nur, solange einer den anderen sieht, sonst zum letzten Hinweis
      at = sees || playerSees ? p : { x: this.lx, z: this.lz },
      look = angDiff(this.yaw, Math.atan2(at.x - this.x, at.z - this.z)),
      ahead = this.path[Math.min(this.pi + 1, this.path.length - 1)];
    // Kopf fuehrt den Koerper: erst Blick, dann Drehung
    const turn = ahead && this.speed > 0.4 ? clamp(angDiff(this.yaw, Math.atan2(ahead.x - this.x, ahead.z - this.z)) * 1.2, -1, 1) : 0;
    this.headYaw = damp(
      this.headYaw,
      (sees || this.state === 'DISTANT_OBSERVE' || this.state === 'WATCH' || this.state === 'RETREAT') && Math.abs(look) < 1.5
        ? clamp(look, -1.1, 1.1)
        : this.ear > 0
          ? Math.sin(this.t * 0.45) * 0.35
          : this.state === 'SEARCH' || this.state === 'PATROL' || this.state === 'AMBUSH'
            ? clamp(turn + Math.sin(this.t * 1.1) * 0.5, -1.1, 1.1)
            : turn,
      5,
      dt,
    );
    if (this.urgent(dt, p, sees)) return;
    // Er bewacht den Ausgang nicht: nach kurzem Aufenthalt zieht er weiter und meidet die Stelle eine Weile
    if (this.state === 'PATROL' || this.state === 'SEARCH' || this.state === 'AMBUSH') {
      const near = Math.hypot(this.w.exit.x - this.x, this.w.exit.z - this.z) < 15;
      this.campT = near ? this.campT + dt : Math.max(0, this.campT - dt * 0.5);
      if (this.campT > 7 && !sees) {
        this.campT = 0;
        this.hint = null;
        this.set('PATROL');
        this.wait = 0;
        const far = (this.w.beat?.() ?? this.w.patrol)
          .filter((q) => Math.hypot(q.x - this.w.exit.x, q.z - this.w.exit.z) > 28)
          .sort((a, b) => Math.hypot(a.x - this.x, a.z - this.z) - Math.hypot(b.x - this.x, b.z - this.z))[0];
        if (far) this.go(far.x, far.y, far.z);
        else this.wander(this, 26, 44);
      }
    }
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
        this.faceP(at, 3, dt);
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
        else if (!this.sighted && this.unseen > 6) this.vanish(0.4, 0.4);
        else if (this.sighted && this.unseen > 9) this.leave(3);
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
        this.faceP(at, 4, dt);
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
              this.roam();
            }
          }
        }
        break;
      }
      case 'RETREAT': {
        // Nur Stufe 1 und nach der ersten kurzen Jagd: er ueberquert langsam die Strasse und verschwindet hinter einem Haus
        this.walk(this.p.walk * (this.stage === 1 ? 1 : 1.4), dt);
        if (!playerSees && this.t > 2 && !this.w.col.los(this.x, this.y + 1.7, this.z, p.x, p.y + 1.5, p.z))
          this.leave(this.stage === 1 ? 6 : 3);
        else if (this.unseen > 4 && this.t > 6) this.leave(3);
        else if (this.arrived()) this.retreat(p);
        break;
      }
      case 'AMBUSH': {
        if (this.notice(p, dt * 1.3, sees)) break;
        if (!this.arrived(0.6) && this.t < 26) {
          this.walk(this.p.walk * this.haste, dt);
          break;
        }
        this.face(this.guard, 5, dt);
        this.speed = damp(this.speed, 0, 9, dt);
        this.wait += dt;
        if (this.wait > 7 + this.stage * 0.5 || (this.haste < 2 && !this.lastZone && this.wait > 2.5)) {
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
          if (this.wait <= 0) this.roam();
          break;
        }
        this.walk(this.p.walk * (this.stage < 3 || (this.hint && this.hint.age < 30) ? 1.3 : 1.12), dt);
        if (this.arrived()) {
          this.wait = 0.6 + this.w.rng() * 1.9;
          if (this.w.rng() < 0.3) {
            this.ear = this.wait + 1.2;
            this.wait = this.ear;
            this.w.emit('listen');
          }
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
        if (this.pause > 0) {
          // Sichtbare Reaktion: er haelt inne und dreht sich zum Hinweis, bevor er losgeht
          this.pause -= dt;
          this.speed = damp(this.speed, 0, 9, dt);
          const g = this.legs[0];
          if (g) this.faceP(g, 5, dt);
          if (this.pause <= 0 && g) this.go(g.x, g.y, g.z);
          break;
        }
        this.walk(this.p.walk * (this.lead === 'sound' ? 1.45 : 1.7), dt);
        if (this.arrived(1.2) || this.t > 60) {
          this.legs.shift();
          if (this.legs.length) {
            // Erst die Abzweigung: er sieht sich um, dann geht er weiter
            this.pause = 2.6;
            this.ear = 2.6;
            this.w.emit('doubt');
            break;
          }
          this.w.emit('arrive');
          this.lead = null;
          if (this.stage >= 3) this.beginSearch(false);
          else {
            this.set('PATROL');
            this.wait = 2.2;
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
          } else if (this.stage >= 3) {
            // Er prueft zuerst die Richtung, in die er ihn zuletzt laufen sah
            const k = this.w.nav.nearest(this.lx + this.lvx * 1.6, this.ly, this.lz + this.lvz * 1.6, 2);
            if (k >= 0 && !this.w.closed(k)) {
              this.lx = this.w.nav.x[k];
              this.ly = this.w.nav.y[k];
              this.lz = this.w.nav.z[k];
            }
            this.beginSearch();
          } else this.retreat(p);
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
      this.roam();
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
        if (this.w.rng() < 0.35) this.ear = 1.6;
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
  /** Geht um die Ecke und nimmt nach einer Pause seine Runde wieder auf. Er bleibt dabei immer an einem wirklichen Ort. */
  private leave(t: number): void {
    this.enterTo = null;
    this.set('PATROL');
    this.path = [];
    this.wait = t + this.w.rng() * 4;
    this.seenByPlayer = 0;
    this.w.emit('vanish');
  }
}
