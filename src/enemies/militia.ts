import { angDiff, clamp, damp, type Rng } from '../engine/math';
import type { CollisionWorld } from '../world/collision';
import type { NavGrid, NavPoint } from '../world/navgrid';
import type { DiffMods, StageParams } from '../gameplay/difficulty';
import type { LockerDef, Node3 } from '../world/builder';

/** Zustaende der Verfolgergestalt. CAPTURE ist endgueltig; STUNNED unterbricht alles ausser CAPTURE. */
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
}
export interface MWorld {
  col: CollisionWorld;
  nav: NavGrid;
  rng: Rng;
  lockers: LockerDef[];
  watch: Node3[];
  patrol: Node3[];
  exit: Node3;
  mods: { sight: number; hearing: number; speed: number };
  doorOpen(id: number): boolean;
  openDoor(id: number): void;
  doorLocked(id: number): boolean;
  /** Netzknoten liegt hinter dem noch gesperrten Ausgang. */ closed(node: number): boolean;
  emit(
    e: 'alert' | 'chase' | 'lost' | 'search' | 'capture' | 'handle' | 'step' | 'spawn' | 'vanish' | 'rattle',
    d?: { kind?: 'touch' | 'locker' },
  ): void;
}
export const CONTACT = 0.95;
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
    if (n >= 1 && this.state === 'DORMANT') this.dormantT = Math.min(this.dormantT, n === 1 ? 2.5 : 5);
    if (n >= 3 && (this.state === 'DISTANT_OBSERVE' || this.state === 'WATCH' || this.state === 'RETREAT')) {
      this.set('PATROL');
      this.path = [];
    }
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
    return this.p.sight * this.d.sight * this.w.mods.sight * (p.lightOn ? 1.25 : 0.92) * (p.crouch > 0.4 ? 0.7 : 1) * p.lit;
  }
  /** Geraeusch an Position; loest ab Stufe 2 Neugier aus. */
  hear(x: number, y: number, z: number, r: number, p: PlayerView): void {
    if (this.stage < 2 || p.hidden || this.cool > 0) return;
    const R = r * this.p.hearing * this.w.mods.hearing,
      d = Math.hypot(x - this.x, z - this.z);
    if (d > R) return;
    if (d > R * 0.55 && !this.w.col.los(this.x, this.y + 1.7, this.z, x, y + 1, z)) return;
    if (this.state === 'PATROL' || this.state === 'WATCH' || (this.state === 'FOLLOW' && d < 9)) {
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
  private place(p: PlayerView, min: number, max: number, wantLos: boolean): boolean {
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
      c.push({ x, y, z, s: bonus + (los === wantLos ? 3 : 0) + w.rng() * 1.5 - Math.abs(d - (min + max) / 2) / max });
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
    if (wide && near.length && this.stage >= 4) {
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
  /** Sichtkontakt haelt an -> ab Stufe 2 Jagd. */
  private notice(p: PlayerView, dt: number, sees: boolean): boolean {
    const r = this.sightRange(p),
      d = this.dist(p);
    if (sees) this.aware = clamp(this.aware + (dt / (this.p.react * this.d.react)) * (1.7 - d / r + (d < 6 ? 1.2 : 0)), 0, 1);
    else this.aware = clamp(this.aware - dt * 0.35, 0, 1);
    if (this.aware >= 1) {
      this.lx = p.x;
      this.ly = p.y;
      this.lz = p.z;
      this.set('ALERT');
      this.path = [];
      this.w.emit('alert');
      return true;
    }
    return false;
  }

  update(dt: number, p: PlayerView, playerSees: boolean): void {
    if (this.state === 'CAPTURE') {
      this.t += dt;
      return;
    }
    this.t += dt;
    this.cool = Math.max(0, this.cool - dt);
    if (this.stage < 1) return;
    const sees = this.visible && this.state !== 'STUNNED' && this.sees(p);
    if (sees) {
      this.sinceSeen = 0;
      this.lx = p.x;
      this.ly = p.y;
      this.lz = p.z;
    } else this.sinceSeen += dt;
    if (playerSees) {
      this.seenByPlayer += dt;
      this.unseen = 0;
    } else this.unseen += dt;
    const d = this.dist(p),
      look = angDiff(this.yaw, Math.atan2(p.x - this.x, p.z - this.z));
    this.headYaw = damp(
      this.headYaw,
      (sees || this.state === 'DISTANT_OBSERVE' || this.state === 'WATCH') && Math.abs(look) < 1.5
        ? clamp(look, -1.1, 1.1)
        : this.state === 'SEARCH' || this.state === 'PATROL'
          ? Math.sin(this.t * 1.1) * 0.5
          : 0,
      5,
      dt,
    );
    switch (this.state) {
      case 'DORMANT': {
        this.dormantT -= dt;
        if (this.dormantT > 0) break;
        const S = this.stage,
          ok = S === 1 ? this.place(p, 20, 40, true) : S === 2 ? this.place(p, 15, 30, true) : this.place(p, 24, 48, false);
        if (!ok) {
          this.dormantT = 1.5;
          break;
        }
        this.seenByPlayer = 0;
        this.unseen = 0;
        this.set(S === 1 ? 'DISTANT_OBSERVE' : S === 2 ? 'WATCH' : 'PATROL');
        this.w.emit('spawn');
        break;
      }
      case 'DISTANT_OBSERVE':
        this.faceP(p, 3, dt);
        this.speed = damp(this.speed, 0, 8, dt);
        if (d < 3.2 && sees && this.notice(p, dt * 2, true)) break;
        if (this.seenByPlayer > 2.6 || d < 12) this.retreat(p);
        else if (this.unseen > 24) this.vanish(4);
        break;
      case 'WATCH': {
        this.faceP(p, 4, dt);
        if (d < 9 && sees) {
          if (this.notice(p, dt * (d < 5.5 ? 1.5 : 0.45), true)) break;
          if (d > 4) {
            if (this.repath <= 0) {
              this.go(p.x, p.y, p.z);
              this.repath = 0.8;
            }
            this.repath -= dt;
            this.walk(1.0, dt);
          }
        } else {
          this.speed = damp(this.speed, 0, 8, dt);
          if (this.seenByPlayer > 5.5) this.retreat(p);
          else if (this.t > 14 && this.unseen > 5) {
            this.set('PATROL');
            this.wander(p, 12, 26);
          }
        }
        break;
      }
      case 'RETREAT': {
        this.walk(this.p.walk * 1.25, dt);
        if (this.stage >= 2 && d < 4.5 && this.notice(p, dt, sees)) break;
        if (
          (!playerSees && this.t > 2.2 && !this.w.col.los(this.x, this.y + 1.7, this.z, p.x, p.y + 1.5, p.z)) ||
          (this.unseen > 3 && this.t > 5)
        )
          this.vanish(this.stage === 1 ? 9 : 6);
        else if (this.arrived()) this.retreat(p);
        break;
      }
      case 'PATROL': {
        if (this.stage >= 3 ? this.cool <= 0 && this.notice(p, dt, sees) : d < 7 && this.notice(p, dt, sees)) break;
        if (this.stage < 3 && sees && d < 20) {
          this.set('WATCH');
          this.seenByPlayer = 0;
          break;
        }
        if (this.wait > 0) {
          this.wait -= dt;
          this.speed = damp(this.speed, 0, 8, dt);
          if (this.wait <= 0) {
            if (this.cool > 0) this.wander(p, 20, 40);
            else this.wander(p, Math.min(6, this.p.follow * 0.4), this.p.follow * 1.35);
          }
          break;
        }
        this.walk(this.p.walk, dt);
        if (this.arrived()) this.wait = 0.8 + this.w.rng() * 2.4;
        if (this.unseen > 16 && d > 46 && this.cool <= 0 && this.place(p, 24, 40, false)) {
          this.unseen = 6;
          this.wander(p, 5, this.p.follow);
        }
        break;
      }
      case 'FOLLOW':
        if (this.cool <= 0 && (this.stage >= 3 || d < 7) && this.notice(p, dt, sees)) break;
        this.walk(this.p.walk * 1.35, dt);
        if (this.arrived(1.2)) {
          if (this.stage >= 3) this.beginSearch(false);
          else {
            this.set('PATROL');
            this.wait = 1.5;
          }
        }
        break;
      case 'ALERT':
        this.faceP(p, 9, dt);
        this.speed = damp(this.speed, 0, 10, dt);
        if (d < CONTACT && sees) {
          this.capture('touch');
          break;
        }
        if (this.t >= 0.6 * this.d.react) {
          this.set('CHASE');
          this.repath = 0;
          this.sinceSeen = Math.min(this.sinceSeen, 0.5);
          this.w.emit('chase');
        }
        break;
      case 'CHASE': {
        if (p.hidden) {
          this.beginSearch();
          break;
        }
        if (
          d < CONTACT &&
          Math.abs(p.y - this.y) < 1.1 &&
          this.w.col.los(this.x, this.y + 1.4, this.z, p.x, p.y + Math.min(1.2, p.height), p.z)
        ) {
          this.capture('touch');
          break;
        }
        const know = this.sinceSeen < 1.1;
        if (know) {
          this.lx = p.x;
          this.ly = p.y;
          this.lz = p.z;
        }
        this.repath -= dt;
        if (this.repath <= 0 || this.pi >= this.path.length) {
          this.go(this.lx, this.ly, this.lz);
          this.repath = d < 5 ? 0.18 : 0.45;
        }
        const max = this.p.tire / this.d.react;
        const sp = this.p.chase * this.d.speed * this.w.mods.speed;
        if (know && d < 2.4 && Math.abs(p.y - this.y) < 0.6) {
          this.path = [
            { x: this.x, y: this.y, z: this.z, door: -1 },
            { x: p.x, y: p.y, z: p.z, door: -1 },
          ];
          this.pi = 1;
        }
        this.walk(sp, dt);
        if (this.t > max && d > 3) {
          this.cool = 10;
          this.w.emit('lost');
          if (this.stage < 3) this.retreat(p);
          else {
            this.set('PATROL');
            this.wander(p, 20, 42);
          }
          break;
        }
        if (this.sinceSeen > this.p.lose && (this.arrived(1) || this.sinceSeen > this.p.lose + 5)) {
          this.w.emit('lost');
          this.beginSearch();
        }
        break;
      }
      case 'SEARCH': {
        if (this.notice(p, dt * 1.6, sees)) break;
        if (this.t > this.p.search * this.d.search) {
          this.cool = this.stage >= 8 ? 6 : 11;
          this.set('PATROL');
          this.wander(p, 20, 40);
          break;
        }
        if (this.wait > 0) {
          this.wait -= dt;
          this.speed = damp(this.speed, 0, 9, dt);
          this.yaw += Math.sin(this.t * 1.7) * dt * 0.9;
          break;
        }
        if (!this.path.length || this.arrived(0.7)) {
          if (this.path.length) {
            const q = this.points[0];
            this.points.shift();
            this.path = [];
            this.wait = q && q.locker >= 0 ? 2.2 : 1 + this.w.rng() * 1.2;
            if (q && q.locker >= 0) this.w.emit('rattle');
            break;
          }
          const n = this.points[0];
          if (!n) {
            this.t = 999;
            break;
          }
          this.go(n.x, n.y, n.z);
          if (!this.path.length) this.points.shift();
          break;
        }
        this.walk(this.p.walk * 1.3, dt);
        break;
      }
      case 'STUNNED':
        this.speed = damp(this.speed, 0, 12, dt);
        if (this.t >= this.d.stun) {
          if (!p.hidden && this.stage >= 2 && this.sees(p, this.sightRange(p) * 1.1)) {
            this.set('CHASE');
            this.sinceSeen = 0;
            this.repath = 0;
            this.w.emit('chase');
          } else if (this.stage >= 3) this.beginSearch();
          else this.retreat(p);
        }
        break;
      case 'LOCKER_INVESTIGATE': {
        const L = this.w.lockers[this.lockerId];
        if (this.wait > 0) {
          this.face(L.yaw + Math.PI, 9, dt);
          this.speed = damp(this.speed, 0, 12, dt);
          this.wait -= dt;
          if (this.wait <= 0) this.capture('locker');
          break;
        }
        this.walk(Math.max(2.6, this.p.chase * 0.8), dt);
        if (Math.hypot(this.goal.x - this.x, this.goal.z - this.z) < 0.5 || this.t > 4 || this.pi >= this.path.length) {
          this.wait = 0.95;
          this.w.emit('handle');
        }
        if (!p.hidden) {
          this.lockerId = -1;
          this.set('CHASE');
          this.sinceSeen = 0;
          this.repath = 0;
          this.w.emit('chase');
        }
        break;
      }
    }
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
  private vanish(t: number): void {
    this.set('DORMANT');
    this.dormantT = t + this.w.rng() * 6;
    this.seenByPlayer = 0;
    this.path = [];
    this.w.emit('vanish');
  }
  /** Regie: kontrollierter Auftritt ausser Sicht (z. B. Stufe 4: Schatten in der Gasse). */
  relocateNear(p: PlayerView, min: number, max: number): boolean {
    if (this.state !== 'PATROL' && this.state !== 'DORMANT' && this.state !== 'WATCH') return false;
    if (this.visible && this.unseen < 1.5) return false;
    if (!this.place(p, min, max, false)) return false;
    this.unseen = 2;
    this.set('PATROL');
    this.go(p.x, p.y, p.z);
    this.path = this.path.slice(0, Math.max(2, this.path.length - 2));
    return true;
  }
}
