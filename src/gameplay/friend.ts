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
export type Phase = 'start' | 'moving' | 'meet' | 'join' | 'follow';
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
    return this.phase === 'start' ? (this.first ? 0 : 1) : this.second ? 0 : 2;
  }
  get following(): boolean {
    return this.phase === 'join' || this.phase === 'follow';
  }
  save(): FriendSave {
    return { phase: this.phase, first: this.first, second: this.second, met: this.met };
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
    if (!this.following) return;
    this.trail.length = 0;
    this.phase = 'join';
    this.path = [];
    this.re = this.gap = 0;
  }
  private plan(x: number, y: number, z: number, E: Militia): boolean {
    const N = this.L.nav,
      q = N.path(
        this.x,
        this.y,
        this.z,
        x,
        y,
        z,
        160000,
        (n) =>
          this.W.closed(n) || (N.door[n] >= 0 && this.W.doorLocked(N.door[n]))
            ? 600
            : E.visible && Math.hypot(N.x[n] - E.x, N.z[n] - E.z) < 8
              ? 5
              : 1,
        this.W.vault ? (id) => (this.W.vault!.open(id) ? 4 : Infinity) : undefined,
      );
    if (!q || q.length < 2 || q.some((n: NavPoint) => n.door >= 0 && this.W.doorLocked(n.door))) return false;
    this.path = q.slice(1).map((n) => ({ x: n.x, y: n.y, z: n.z }));
    this.door = q.slice(1).map((n) => (n.door >= 0 ? n.door : undefined));
    this.hops = q.slice(1).map((n) => n.vault);
    return true;
  }
  /** Zeit fuer einen neuen Plan? Ohne Weg frueher, aber nie in jedem Schritt: eine Suche ueber die ganze Karte ist teuer. */
  private due(dt: number): boolean {
    this.re -= dt;
    this.gap -= dt;
    return this.gap <= 0 && (this.re <= 0 || !this.path.length);
  }
  private gap = 0;
  private aim(q: P3, every: number, E: Militia): void {
    this.re = every;
    // Kein Weg (Tor zu, Kran schwenkt): kurz warten statt dauernd suchen
    this.gap = this.plan(q.x, q.y, q.z, E) ? 0.3 : 1.2;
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
    if (pose === 'talk') this.speed *= Math.exp(-10 * dt);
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
