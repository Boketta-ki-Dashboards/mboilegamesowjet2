import { angDiff, clamp } from '../engine/math';
import type { BuiltLevel } from '../levels/types';
import type { Militia } from '../enemies/militia';
import type { NavPoint } from '../world/navgrid';
import { hop, VAULT, type Leap } from './vault';

/** Mischas Hilfe: zwei getrennte Vorraete je Kapitelversuch, jeder bis zu 25 Prozentpunkte. */
export const HELP = 25;
export const gain = (energy: number): number => Math.round(clamp(100 - energy, 0, HELP));

/**
 * start:  wartet in Startnaehe (0 bis 6 Funde)
 * moving: laeuft sichtbar zum Treffpunkt auf der Ausgangsseite (ab 7)
 * meet:   wartet dort
 * join:   laeuft zum Spieler (ab 8, egal welches Plakat)
 * follow: bleibt schraeg hinter ihm bis zur Flucht
 */
export type Phase = 'start' | 'moving' | 'meet' | 'join' | 'follow' | /* fuehrt einen Auftrag aus */ 'order';
export interface FriendSave {
  phase: Phase;
  first: boolean;
  second: boolean;
  met: boolean;
}
export interface FriendEye {
  x: number;
  y: number;
  z: number;
  eye: number;
  yaw: number;
  vx: number;
  vz: number;
  hidden: boolean;
  /** Steht der Punkt gerade im Bild? */ seen(x: number, y: number, z: number): boolean;
}
export interface FriendWorld {
  closed(node: number): boolean;
  doorOpen(id: number): boolean;
  doorLocked(id: number): boolean;
  openDoor(id: number): void;
  /** Ueberstiege, siehe vault.ts */ vault?: {
    open(id: number): boolean;
    take(id: number, who: string): boolean;
    land(id: number, who: string): void;
    h(id: number): number;
  };
}
export type FriendLine = 'MISCHA_02' | 'MISCHA_03' | 'BEG_01' | 'BEG_03' | 'BEG_05' | 'BEG_06' | 'BEG_07';
interface P3 {
  x: number;
  y: number;
  z: number;
}
const RUN = 4.75,
  JOG = 3.1;

/** Auftrag an Mischa: 0 keiner, 1 mitkommen, 2 warten, 3 verstecken, 4 auf sich aufpassen */
export type Order = 0 | 1 | 2 | 3 | 4;
/** Mischa: genau einer je Versuch. Kein Schutz, kein Hindernis, loest nichts aus und verraet niemanden. */
export class Friend {
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed = 0;
  /** Kopfdrehung zum Spieler */ head = 0;
  /** Restdauer der Winkbewegung */ wave = 0;
  /** 0 aufrecht, 1 geduckt */ duck = 0;
  phase: Phase = 'start';
  /** Erster Vorrat (Start) angenommen */ first = false;
  /** Zweiter Vorrat (Treffpunkt oder unterwegs) angenommen */ second = false;
  met = false;
  /** Pruefwert: wie oft er ausserhalb des Bildes angeschlossen werden musste */ snaps = 0;
  readonly start: { x: number; z: number; yaw: number };
  readonly meetAt: { x: number; y: number; z: number; yaw: number };
  private home: { x: number; z: number; yaw: number };
  private next = 2;
  private warnT = 0;
  private callT = 0;
  private count = 0;
  private path: P3[] = [];
  private door: (number | undefined)[] = [];
  private re = 0;
  private wait = 0;
  private stuck = 0;
  private lx = 0;
  private lz = 0;
  private checkT = 0;
  /** Spur des Spielers: genau den Weg, den er wirklich gegangen ist, geht Mischa nach */ private trail: P3[] = [];
  private passed: P3[] = [];
  private called = 0;
  private side = 1;
  /** Sein Startplatz liegt an einem Hauseingang */ atDoor = false;
  /** Zuruf kurz vor der Abfahrt, passend zur Stadt */ lastCall: FriendLine = 'MISCHA_03';
  private greeted = false;
  private urged = false;
  say: (id: FriendLine) => void = () => {};
  // ------------------------------------------------ Auftraege (0.14)
  /** 0 = von sich aus, 1 mitkommen, 2 warten, 3 verstecken, 4 auf sich aufpassen */ order: Order = 0;
  /** wirklicher Zustand des Auftrags */ doing: 'none' | 'going' | 'there' | 'evade' = 'none';
  /** reservierter Schrank */ locker = -1;
  /** sitzt gerade darin und ist nicht zu sehen */ inside = false;
  /** wird bedraengt */ scared = false;
  dead = false;
  /** 0..1: liegt am Boden */ fall = 0;
  /** faehrt nicht mit: allein am Treffpunkt oder tot */ absent = false;
  /** Wo der Spieler ihn zuletzt gesehen oder hinbeordert hat; steht so auf der Karte */ known: P3 = { x: 0, y: 0, z: 0 };
  /** Rueckmeldung an den Spieler: Schluessel aus strings.ts */ tell: (key: string) => void = () => {};
  /** Schrank frei? Die Sitzung kennt Spieler und Miliz */ free: (id: number) => boolean = () => true;
  private target: P3 | null = null;
  private calm = 0;
  private evadeT = 0;
  /** Der ausdrueckliche Auftrag gilt sofort und vor allem, was er von sich aus taete. */
  command(o: Order, p?: P3): boolean {
    if (this.dead) return false;
    if (this.inside) this.leaveLocker();
    if (o <= 1) {
      this.order = o;
      this.locker = -1;
      this.doing = 'none';
      this.target = null;
      this.phase = 'join';
      this.path = [];
      this.trail = [];
      this.re = this.gap = 0;
      return true;
    }
    const at = o === 2 ? this.waitSpot() : o === 3 ? this.cover(p) : { x: this.x, y: this.y, z: this.z };
    if (!at) return false;
    this.order = o;
    this.target = at;
    this.doing = o === 4 ? 'evade' : 'going';
    this.calm = 0;
    this.phase = 'order';
    this.path = [];
    this.trail = [];
    this.re = this.gap = 0;
    this.known = { ...at };
    return true;
  }
  private leaveLocker(): void {
    const l = this.L.b.lockers[this.locker];
    this.inside = false;
    this.locker = -1;
    if (l) {
      const q = this.L.b.col.resolve(l.x + Math.sin(l.yaw) * 0.85, l.z + Math.cos(l.yaw) * 0.85, 0.28, l.y);
      Object.assign(this, { x: q.x, z: q.z, y: this.L.b.col.ground(q.x, q.z, l.y + 0.3, 0.6).y });
    }
  }
  /** Naher Punkt am Rand, nie im Tuerbereich und nie im Ausgang. */
  private waitSpot(): P3 | null {
    const N = this.L.nav,
      b = this.L.b;
    let best = -1,
      bs = -1e9;
    for (let i = 0; i < N.size; i++) {
      const d = Math.hypot(N.x[i] - this.x, N.z[i] - this.z);
      if (d > 5 || Math.abs(N.y[i] - this.y) > 0.8 || N.door[i] >= 0 || this.W.closed(i)) continue;
      if (b.doors.some((q) => Math.hypot(q.x - N.x[i], q.z - N.z[i]) < 1.7) || Math.hypot(b.exit.x - N.x[i], b.exit.z - N.z[i]) < 6)
        continue;
      const s = (N.tight[i] > 1.2 ? 1.5 : 0) - d * 0.35;
      if (s > bs) {
        bs = s;
        best = i;
      }
    }
    return best < 0 ? { x: this.x, y: this.y, z: this.z } : { x: N.x[best], y: N.y[best], z: N.z[best] };
  }
  /** Erreichbarer freier Schrank oder eine Nische, die der Weg nicht einsieht. */
  private cover(p?: P3): P3 | null {
    const N = this.L.nav,
      b = this.L.b,
      c = b.col,
      L = b.lockers
        .filter((l) => this.free(l.id) && Math.hypot(l.x - this.x, l.z - this.z) < 34)
        .map((l) => ({ l, q: { x: l.x + Math.sin(l.yaw) * 0.8, y: l.y, z: l.z + Math.cos(l.yaw) * 0.8 } }))
        .map((k) => ({ ...k, d: N.distance(this.x, this.y, this.z, k.q.x, k.q.y, k.q.z) }))
        .filter((k) => k.d < 42)
        .sort((a, z) => a.d - z.d)[0];
    if (L) {
      this.locker = L.l.id;
      return L.q;
    }
    let best = -1,
      bs = 4;
    for (let i = 0; i < N.size; i += 2) {
      const d = Math.hypot(N.x[i] - this.x, N.z[i] - this.z);
      if (d > 20 || Math.abs(N.y[i] - this.y) > 3 || N.tight[i] < 1.2 || N.door[i] >= 0 || this.W.closed(i)) continue;
      let shut = 0;
      for (let a = 0; a < 8; a++)
        if (
          !c.los(
            N.x[i],
            N.y[i] + 1.2,
            N.z[i],
            N.x[i] + Math.sin((a * Math.PI) / 4) * 4.5,
            N.y[i] + 1.2,
            N.z[i] + Math.cos((a * Math.PI) / 4) * 4.5,
          )
        )
          shut++;
      const s = shut - d * 0.12 - (p && Math.hypot(N.x[i] - p.x, N.z[i] - p.z) < 1.5 ? 3 : 0);
      if (shut >= 5 && s > bs) {
        bs = s;
        best = i;
      }
    }
    return best < 0 ? null : { x: N.x[best], y: N.y[best], z: N.z[best] };
  }
  /** Auftrag ausfuehren. Liefert true, solange er unterwegs ist. */
  private obey(dt: number, E: Militia): boolean {
    if (this.inside) {
      this.speed = 0;
      return false;
    }
    if (this.order === 4) {
      const c = this.L.b.col,
        seen = E.visible && !E.closed && E.dist(this) < 17 && c.los(E.x, E.y + 1.6, E.z, this.x, this.y + 1.4, this.z);
      this.evadeT -= dt;
      this.calm = seen ? 0 : this.calm + dt;
      if (seen && this.evadeT <= 0) {
        // Sichtlinie brechen und Abstand gewinnen
        const N = this.L.nav;
        let best = -1,
          bs = -1e9;
        for (let i = Math.floor(this.calm * 7) % 5; i < N.size; i += 9) {
          const d = Math.hypot(N.x[i] - this.x, N.z[i] - this.z);
          if (d < 6 || d > 26 || Math.abs(N.y[i] - this.y) > 5 || N.door[i] >= 0 || this.W.closed(i)) continue;
          const e = Math.hypot(N.x[i] - E.x, N.z[i] - E.z);
          if (e < 12 || c.los(E.x, E.y + 1.6, E.z, N.x[i], N.y[i] + 1.4, N.z[i])) continue;
          const s = e - d * 0.7;
          if (s > bs) {
            bs = s;
            best = i;
          }
        }
        this.evadeT = 2.5;
        if (best >= 0) {
          this.target = { x: N.x[best], y: N.y[best], z: N.z[best] };
          this.path = [];
          this.gap = this.re = 0;
          this.doing = 'evade';
        }
      } else if (this.calm > 5 && this.doing === 'evade') {
        // Entwarnung: am bekannten Treffpunkt warten, wenn er nicht zu weit ist, sonst hier
        this.target =
          this.L.nav.distance(this.x, this.y, this.z, this.meetAt.x, this.meetAt.y, this.meetAt.z) < 90
            ? { ...this.meetAt }
            : { x: this.x, y: this.y, z: this.z };
        this.known = { ...this.target };
        this.path = [];
        this.gap = this.re = 0;
        this.doing = 'going';
      }
    }
    const T = this.target;
    if (!T || this.doing === 'there') {
      this.speed *= Math.exp(-8 * dt);
      return false;
    }
    if (Math.hypot(T.x - this.x, T.z - this.z) < 0.7 && Math.abs(T.y - this.y) < 1.2) {
      if (this.order === 4 && this.doing === 'evade') {
        this.speed *= Math.exp(-8 * dt);
        return false;
      }
      this.doing = 'there';
      this.path = [];
      if (this.order === 3 && this.locker >= 0) {
        const l = this.L.b.lockers[this.locker];
        if (!this.free(this.locker)) {
          // Inzwischen besetzt: er sagt Bescheid und bleibt in der Naehe
          this.locker = -1;
          this.tell('order.no3');
          return false;
        }
        this.inside = true;
        Object.assign(this, { x: l.x, y: l.y, z: l.z, yaw: l.yaw, speed: 0 });
      }
      this.known = { x: this.x, y: this.y, z: this.z };
      this.tell('order.at' + this.order);
      return false;
    }
    if (this.due(dt)) this.aim(T, 2, E);
    this.walk(this.doing === 'evade' || E.dangerous ? RUN : JOG, dt);
    return true;
  }
  die(): void {
    this.dead = true;
    this.absent = true;
    this.phase = 'start';
    this.inside = false;
    this.locker = -1;
    this.scared = false;
    this.order = 0;
    this.doing = 'none';
    this.path = [];
    this.trail = [];
    this.speed = 0;
    this.wave = 0;
  }
  /** Auftrag aus einem Zwischenstand; der Ort wird auf den naechsten gueltigen Punkt gesetzt. */
  resume(order: number, spot: [number, number, number] | null, fate: number): void {
    if (fate === 2) {
      this.die();
      this.fall = 1;
      const q = spot ?? [this.x, this.y, this.z];
      Object.assign(this, { x: q[0], y: q[1], z: q[2] });
      return;
    }
    if (!order) return;
    if (order === 1) {
      this.order = 1;
      this.phase = 'join';
      return;
    }
    const N = this.L.nav,
      k = spot ? N.nearest(spot[0], spot[1], spot[2], 6) : -1;
    if (k < 0 || this.W.closed(k)) return;
    Object.assign(this, { x: N.x[k], y: N.y[k], z: N.z[k], order, phase: 'order', doing: 'there' });
    this.target = { x: this.x, y: this.y, z: this.z };
    this.known = { ...this.target };
  }
  constructor(
    private L: BuiltLevel,
    start: { x: number; z: number; yaw: number },
    meet: { x: number; z: number; yaw: number },
    private W: FriendWorld,
  ) {
    const s = this.spot(start),
      m = this.spot(meet);
    this.start = { x: s.x, z: s.z, yaw: start.yaw };
    this.meetAt = { ...m, yaw: meet.yaw };
    this.home = this.start;
    this.x = s.x;
    this.y = s.y;
    this.z = s.z;
    this.yaw = start.yaw;
  }
  /** Erhoehte Boeden zaehlen: erst die Hoehe, dann der freie Platz. */
  private spot(at: { x: number; z: number }): P3 {
    const c = this.L.b.col,
      y = c.ground(at.x, at.z, this.L.b.baseH(at.x, at.z) + 1.2, 0.3).y,
      q = c.resolve(at.x, at.z, 0.3, y);
    return { x: q.x, y: c.ground(q.x, q.z, y + 0.1).y, z: q.z };
  }
  /** Welcher Vorrat ist jetzt zu haben: 1, 2 oder keiner. */
  get offer(): 0 | 1 | 2 {
    // Gaben haengen am Fortschritt, nie am Auftrag: kein Befehl und kein Laden schenkt etwas doppelt
    if (this.dead || this.inside) return 0;
    return this.count < 7 ? (this.first ? 0 : 1) : this.second ? 0 : 2;
  }
  get following(): boolean {
    return this.phase === 'join' || this.phase === 'follow';
  }
  save(): FriendSave {
    const phase =
      this.phase === 'order' || (this.order === 1 && this.count < 8)
        ? this.count >= 8
          ? 'join'
          : this.count === 7
            ? 'meet'
            : 'start'
        : this.phase;
    return { phase, first: this.first, second: this.second, met: this.met };
  }
  /** Geladener Stand: Verbrauch uebernehmen, Ort aus der Zahl der Funde neu bestimmen (gepruefte Punkte, nie gespeicherte Koordinaten). */
  restore(q: Partial<FriendSave> | undefined, count: number): void {
    this.first = !!q?.first;
    this.second = !!q?.second;
    this.met = !!q?.met || this.first || this.second;
    this.count = count;
    if (count < 7) return;
    this.phase = count === 7 ? 'meet' : 'join';
    this.home = this.meetAt;
    Object.assign(this, { x: this.meetAt.x, y: this.meetAt.y, z: this.meetAt.z, yaw: this.meetAt.yaw });
  }
  /** Neue Zahl der Funde. Es zaehlt nur die Anzahl, nie welches Plakat. */
  setCount(n: number, heard: boolean): void {
    if (n === this.count) return;
    this.count = n;
    if (n >= 7) this.home = this.meetAt;
    // Ein ausdruecklicher Auftrag geht vor: er wartet, bis er gerufen wird
    if (this.dead || this.order > 0) return;
    if (n >= 8) {
      if (!this.following) {
        this.phase = 'join';
        this.path = [];
        this.re = 0;
      }
    } else if (n === 7 && this.phase === 'start') {
      this.phase = 'moving';
      this.home = this.meetAt;
      this.path = [];
      this.re = 0;
      if (heard) this.say('BEG_03');
    }
  }
  dist(p: { x: number; z: number }): number {
    return Math.hypot(p.x - this.x, p.z - this.z);
  }
  /** Laufender Ueberstieg */ over: Leap | null = null;
  private hops: (number | undefined)[] = [];
  /** Der Spieler ist gerade irgendwo hinueber: Mischa sucht sich den Weg selbst, statt gegen die Mauer zu laufen. */
  replan(): void {
    if (!this.following || this.dead) return;
    this.trail.length = 0;
    this.phase = 'join';
    this.path = [];
    this.re = this.gap = 0;
  }
  /** Laufende Wegsuche; gilt nur, solange er noch auf dem Weg ist, mit dem sie begann. */
  private job: { next: (n: number) => NavPoint[] | null | undefined; base: P3[] } | null = null;
  /** Hoechstens so viele Knoten je Schritt: Wege ueber die ganze Karte verteilen sich auf mehrere Bilder. */
  private seek(): void {
    const J = this.job;
    if (!J) return;
    if (J.base !== this.path) {
      this.job = null;
      return;
    }
    const q = J.next(2200);
    if (q === undefined) return;
    this.job = null;
    // Kein Weg (Tor zu, Kran schwenkt): kurz warten statt dauernd suchen
    this.gap = 1.2;
    if (!q || q.length < 2 || q.some((n) => n.door >= 0 && this.W.doorLocked(n.door))) return;
    this.gap = 0.3;
    q.shift();
    this.path = q.map((n) => ({ x: n.x, y: n.y, z: n.z }));
    this.door = q.map((n) => (n.door >= 0 ? n.door : undefined));
    this.hops = q.map((n) => n.vault);
  }
  /** Zeit fuer einen neuen Plan? Ohne Weg frueher, aber nie in jedem Schritt: eine Suche ueber die ganze Karte ist teuer. */
  private due(dt: number): boolean {
    this.re -= dt;
    this.gap -= dt;
    return !this.job && this.gap <= 0 && (this.re <= 0 || !this.path.length);
  }
  private gap = 0;
  private aim(q: P3, every: number, E: Militia): void {
    const N = this.L.nav;
    this.re = every;
    this.job = {
      base: this.path,
      next: N.slow(
        this,
        q,
        160000,
        (n) =>
          this.W.closed(n) || (N.door[n] >= 0 && this.W.doorLocked(N.door[n]))
            ? 600
            : E.visible && Math.abs(N.x[n] - E.x) < 8 && Math.hypot(N.x[n] - E.x, N.z[n] - E.z) < 8
              ? 5
              : 1,
        this.W.vault ? (id) => (this.W.vault!.open(id) ? 4 : Infinity) : undefined,
      ),
    };
    this.seek();
  }
  /** Einen Schritt auf einen Punkt zu. Nur er weicht aus, der Spieler nie. */
  private step(to: P3, sp: number, dt: number): boolean {
    const c = this.L.b.col,
      dx = to.x - this.x,
      dz = to.z - this.z,
      d = Math.hypot(dx, dz);
    if (d < 0.28) return true;
    const a = Math.atan2(dx, dz),
      turn = Math.abs(angDiff(this.yaw, a));
    this.yaw += angDiff(this.yaw, a) * (1 - Math.exp(-9 * dt));
    this.speed += (sp * (turn > 1.3 ? 0.45 : 1) - this.speed) * (1 - Math.exp(-7 * dt));
    const s = Math.min(this.speed * dt, d),
      q = c.resolve(this.x + (dx / d) * s, this.z + (dz / d) * s, 0.24, this.y, 1.7),
      g = c.ground(q.x, q.z, this.y);
    if (Math.abs(g.y - this.y) < 0.62) {
      this.x = q.x;
      this.z = q.z;
      this.y = g.y;
    }
    return false;
  }
  /** Dem geplanten Weg folgen; Tueren oeffnet er, bevor er hindurchgeht. */
  private walk(sp: number, dt: number): boolean {
    if (this.wait > 0) {
      this.wait -= dt;
      this.speed *= Math.exp(-10 * dt);
      return false;
    }
    for (let k = 0; k < Math.min(3, this.path.length); k++) {
      const id = this.door[k];
      if (id !== undefined && !this.W.doorOpen(id) && Math.hypot(this.path[k].x - this.x, this.path[k].z - this.z) < 1.3) {
        this.W.openDoor(id);
        this.wait = 0.45;
        return false;
      }
    }
    if (!this.path.length) return true;
    const V = this.hops[0];
    if (V !== undefined) {
      if (!this.W.vault?.take(V, 'pal')) {
        this.path = [];
        return false;
      }
      this.over = {
        id: V,
        from: { x: this.x, y: this.y, z: this.z },
        to: this.path[0],
        h: this.W.vault.h(V),
        t: 0,
        dur: sp > 3 ? VAULT.foe : VAULT.walker,
        fast: sp > 3,
      };
      this.path.shift();
      this.door.shift();
      this.hops.shift();
      return false;
    }
    if (this.step(this.path[0], sp, dt)) {
      this.path.shift();
      this.door.shift();
      this.hops.shift();
    }
    return !this.path.length;
  }
  /** In der Kabine: Ort und Blick kommen von dort, der eigene Weg ruht. */ ride: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    speed: number;
  } | null = null;
  update(dt: number, p: FriendEye, E: Militia, pose: 'none' | 'talk' = 'none'): void {
    if (this.dead) {
      this.fall = Math.min(1, this.fall + dt / 0.55);
      return;
    }
    if (this.ride) {
      const r = this.ride;
      Object.assign(this, { x: r.x, y: r.y, z: r.z, yaw: r.yaw, speed: r.speed, head: 0, duck: 0 });
      this.passed = [{ x: r.x, y: r.y, z: r.z }];
      return;
    }
    if (this.over) {
      const L = this.over;
      L.t += dt;
      const q = hop(L);
      Object.assign(this, { x: q.x, y: q.y + q.lift * 0.92, z: q.z, speed: 1.4, duck: q.k * 0.8 });
      this.yaw += angDiff(this.yaw, Math.atan2(L.to.x - L.from.x, L.to.z - L.from.z)) * (1 - Math.exp(-12 * dt));
      if (L.t >= L.dur) {
        Object.assign(this, { x: L.to.x, y: L.to.y, z: L.to.z, duck: 0 });
        this.over = null;
        this.W.vault!.land(L.id, 'pal');
      }
      return;
    }
    this.seek();
    const c = this.L.b.col,
      d = this.dist(p),
      level = Math.abs(p.y - this.y) < 2.2,
      sees = d < 34 && Math.abs(p.y - this.y) < 6 && c.los(p.x, p.eye, p.z, this.x, this.y + 1.55, this.z),
      danger = E.visible && E.dist(this) < 15,
      hunted = E.dangerous && E.dist(p) < 17;
    this.wave = Math.max(0, this.wave - dt);
    this.next -= dt;
    this.warnT -= dt;
    this.callT -= dt;
    // Der Weg des Spielers wird immer mitgeschrieben: daraus entsteht sein Rueckweg durch Tueren und ueber Treppen
    const last = this.passed[this.passed.length - 1];
    if (!p.hidden && (!last || Math.hypot(last.x - p.x, last.z - p.z) > 0.45 || Math.abs(last.y - p.y) > 0.3)) {
      const q = { x: p.x, y: p.y, z: p.z };
      this.passed.push(q);
      if (this.passed.length > 90) this.passed.shift();
      if (this.phase === 'follow') this.trail.push(q);
    }
    const x0 = this.x,
      z0 = this.z;
    let want = false;
    if (d < 26 && sees && !this.inside) this.known = { x: this.x, y: this.y, z: this.z };
    if (this.scared && this.order !== 3 && this.order !== 1) this.speed *= Math.exp(-10 * dt);
    else if (pose === 'talk') this.speed *= Math.exp(-10 * dt);
    else if (this.phase === 'order') want = this.obey(dt, E);
    else if (this.phase === 'moving') {
      if (this.due(dt)) this.aim(this.meetAt, 4, E);
      want = true;
      if (this.walk(JOG, dt) && Math.hypot(this.meetAt.x - this.x, this.meetAt.z - this.z) < 0.8) {
        this.phase = 'meet';
        this.path = [];
      }
    } else if (this.phase === 'join') {
      // Kurze Wege oft, lange selten neu planen
      if (this.due(dt)) this.aim(p, d < 12 ? 0.5 : d < 30 ? 1.2 : 2.6, E);
      want = d > 3;
      if (want) this.walk(RUN, dt);
      if (d < 3.4 && level && sees) {
        this.phase = 'follow';
        this.path = [];
        this.trail = [];
      }
    } else if (this.phase === 'follow') want = this.follow(dt, p, d, sees, level);
    else this.speed *= Math.exp(-8 * dt);
    this.unstick(dt, want, p, E, x0, z0);
    this.duck += ((this.following && (hunted || p.hidden) ? 1 : 0) - this.duck) * (1 - Math.exp(-6 * dt));
    // Blick: erst der Kopf, bei Annaeherung der Koerper
    const to = Math.atan2(p.x - this.x, p.z - this.z);
    if (this.speed < 0.3) {
      if ((sees && d < 9) || this.following) this.yaw += angDiff(this.yaw, to) * (1 - Math.exp(-3 * dt));
      else this.yaw += angDiff(this.yaw, this.home.yaw) * (1 - Math.exp(-1.2 * dt));
    }
    this.head += ((sees ? clamp(angDiff(this.yaw, to), -1.1, 1.1) : 0) - this.head) * (1 - Math.exp(-5 * dt));
    this.voice(p, d, sees, danger, E);
    if (this.phase === 'start' || this.phase === 'meet') this.makeRoom(dt, p, d);
  }
  /** Auf der Spur des Spielers bleiben, rund 2,5 m dahinter und leicht versetzt. */
  private follow(dt: number, p: FriendEye, d: number, sees: boolean, level: boolean): boolean {
    const c = this.L.b.col,
      T = this.trail,
      v = Math.hypot(p.vx, p.vz);
    if (d < 1.35 && level) {
      // Der Spieler kommt zurueck: quer zu seiner Laufrichtung Platz machen
      T.length = 0;
      const hx = v > 0.4 ? p.vx / v : -Math.sin(p.yaw),
        hz = v > 0.4 ? p.vz / v : -Math.cos(p.yaw);
      for (const s of [this.side, -this.side]) {
        const q = { x: p.x - hz * s * 1.5, y: this.y, z: p.z + hx * s * 1.5 };
        if (!c.clear(q.x, q.z, 0.26, this.y, 1.7).ok) continue;
        this.side = s;
        this.step(q, 2.6, dt);
        break;
      }
      return false;
    }
    while (T.length && Math.hypot(T[0].x - this.x, T[0].z - this.z) < 0.55 && Math.abs(T[0].y - this.y) < 0.8) T.shift();
    if (p.hidden) {
      // Neben dem Schrank warten, nie davor
      this.speed *= Math.exp(-8 * dt);
      return false;
    }
    let L = 0,
      a: P3 = { x: this.x, y: this.y, z: this.z };
    for (const q of T) {
      L += Math.hypot(q.x - a.x, q.z - a.z);
      a = q;
    }
    L += Math.hypot(p.x - a.x, p.z - a.z);
    if (d > 9 || (!sees && d > 5 && T.length < 2)) {
      this.phase = 'join';
      this.path = [];
      this.re = 0;
      return true;
    }
    // Umweg der Spur laenger als noetig und freie Bahn: direkt aufschliessen
    if (sees && level && L > d * 1.8 + 1 && c.los(this.x, this.y + 0.5, this.z, p.x, p.y + 0.5, p.z, '', false)) {
      T.length = 0;
      L = d;
    }
    if (L < 2.5) {
      this.speed *= Math.exp(-8 * dt);
      return false;
    }
    const sp = L > 5.5 ? RUN : L > 3.4 ? Math.max(1.9, v + 0.5) : Math.max(1.3, v * 0.95),
      n = T[0] ?? p,
      b = Math.atan2(n.x - this.x, n.z - this.z),
      off = { x: n.x + Math.cos(b) * 0.55 * this.side, y: n.y, z: n.z - Math.sin(b) * 0.55 * this.side };
    this.step(T.length > 2 && c.clear(off.x, off.z, 0.3, this.y, 1.7).ok ? off : n, sp, dt);
    return true;
  }
  /**
   * Kommt er nicht voran, plant er neu. Erst wenn das mehrfach scheitert und weder er noch der neue Ort im Bild sind,
   * schliesst er an einen Punkt an, den der Spieler schon passiert hat.
   */
  private unstick(dt: number, want: boolean, p: FriendEye, E: Militia, x0: number, z0: number): void {
    void x0;
    void z0;
    if (!want) {
      this.stuck = 0;
      this.checkT = 0;
      this.lx = this.x;
      this.lz = this.z;
      return;
    }
    this.checkT += dt;
    if (this.checkT < 1.2) return;
    const m = Math.hypot(this.x - this.lx, this.z - this.lz);
    this.checkT = 0;
    this.lx = this.x;
    this.lz = this.z;
    if (m > 0.5) {
      this.stuck = 0;
      return;
    }
    this.stuck++;
    this.trail.length = 0;
    this.path = [];
    this.re = 0;
    const N = this.L.nav,
      k = N.nearest(this.x, this.y, this.z, 1.2);
    if (k >= 0 && Math.hypot(N.x[k] - this.x, N.z[k] - this.z) < 0.7) {
      this.x = N.x[k];
      this.y = N.y[k];
      this.z = N.z[k];
    }
    if (this.phase === 'follow') this.phase = 'join';
    if (this.stuck < 4 || !this.following || p.seen(this.x, this.y + 1, this.z)) return;
    for (let i = this.passed.length - 1; i >= 0; i--) {
      const q = this.passed[i],
        d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d < 4.5 || p.seen(q.x, q.y + 1, q.z) || (E.visible && E.dist(q) < 4)) continue;
      const j = N.nearest(q.x, q.y, q.z, 0.8);
      if (j < 0) continue;
      this.x = N.x[j];
      this.y = N.y[j];
      this.z = N.z[j];
      this.stuck = 0;
      this.snaps++;
      return;
    }
  }
  private voice(p: FriendEye, d: number, sees: boolean, danger: boolean, E: Militia): void {
    const c = this.L.b.col;
    if (!this.following && sees && !danger && this.next <= 0 && d > 4) {
      this.wave = 1.7;
      this.next = 8;
    }
    if (this.following) {
      // Er ruft erst in Hoerweite, und von hinten anders als von vorn
      const near = d < 12 && Math.abs(p.y - this.y) < 4,
        behind = !p.seen(this.x, this.y + 1.4, this.z);
      if (this.called === 0 && near && !danger) {
        this.called = behind ? 1 : 2;
        this.callT = 3.2;
        this.wave = 1.2;
        this.say(behind || this.count >= 9 ? 'BEG_06' : 'BEG_05');
      } else if (this.called === 1 && this.count === 8 && this.phase === 'follow' && this.callT <= 0 && !danger) {
        this.called = 2;
        this.say('BEG_05');
      }
    }
    // Zu Beginn macht er einmal auf sich aufmerksam
    if (!this.greeted && this.phase === 'start' && !this.met && this.count === 0 && sees && d < 16 && !danger && this.atDoor) {
      this.greeted = true;
      this.wave = 1.7;
      this.say('BEG_01');
    }
    // Am offenen Ausgang treibt er zur Eile
    const e = this.L.b.exit;
    if (!this.urged && this.count >= 9 && this.following && d < 10 && Math.hypot(p.x - e.x, p.z - e.z) < 22) {
      this.urged = true;
      this.wave = 1.2;
      this.say(this.lastCall);
    }
    // Warnen kann er nur vor dem, was er selbst sieht
    if (
      danger &&
      E.dist(p) < 18 &&
      d < 7 &&
      this.warnT <= 0 &&
      !E.dangerous &&
      c.los(this.x, this.y + 1.6, this.z, E.x, E.y + 1.6, E.z) &&
      !c.los(p.x, p.eye, p.z, E.x, E.y + 1.6, E.z)
    ) {
      this.warnT = 22;
      this.say('MISCHA_02');
    }
  }
  /** Platz machen und danach zuruecktreten. */
  private makeRoom(dt: number, p: FriendEye, d: number): void {
    const c = this.L.b.col;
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
