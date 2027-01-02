import { isExtra } from '../levels/order';
import { rng, type Rng } from '../engine/math';
import type { PaperId } from '../story/ask';
import type { Agent, Bureau } from './bureau';
import { isState, person } from './cast';
import type { Civilian } from './civilians';
import type { GameSession } from './session';
import { Volga } from './volga';

/**
 * Fuenfzehn seltene Ueberwachungsereignisse, der Dienstwagen und die auffindbaren Papiere. Einige Ereignisse sind reine
 * Atmosphaere, andere koennen Folgen haben; von aussen sieht man ihnen das nicht an.
 */
export type WatchId =
  | 'watcher' // 1 Mann am Fenster
  | 'curtain' // 2 Gardine schliesst sich beim Hinsehen
  | 'carWait' // 3 Dienstwagen haelt am Strassenrand
  | 'hush' // 4 zwei Maenner verstummen
  | 'booth' // 5 jemand betritt eine Telefonzelle
  | 'reader' // 6 Blick ueber den Zeitungsrand
  | 'cross' // 7 jemand wechselt die Strassenseite
  | 'lamp' // 8 Ermittler unter der Laterne
  | 'crack' // 9 Wohnungstuer einen Spalt
  | 'ring' // 10 Telefon im leeren Treppenhaus
  | 'radio' // 11 Beschreibung ueber Funk
  | 'carShadow' // 12 Wagen faehrt parallel
  | 'check' // 13 zwei Beamte kontrollieren jemanden
  | 'badge' // 14 Passant zieht einen Ausweis
  | 'again' // 15 bekannter Informant erkennt ihn wieder
  | 'carCall' // der Wagen ist nach einem Anruf unterwegs (0.17)
  | 'carSeen'; // der haltende Wagen hat etwas gemeldet (0.17)
export interface WatchEvent {
  id: WatchId;
  x: number;
  y: number;
  z: number;
  dur: number;
  ref: number;
}
interface Rule {
  id: WatchId;
  /** ab dieser Verdachtsstufe */ min: number;
  w: number;
  /** Kann Folgen haben */ risk: boolean;
  go: (S: Surveil) => boolean;
}
export const PAPER_IDS: readonly PaperId[] = ['pass', 'ticket', 'news', 'coat', 'letter'];
export interface Find {
  id: PaperId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  zone: number;
  taken: boolean;
}
const GAP = { easy: 75, normal: 48, hard: 36 } as const;
export class Surveil {
  readonly car: Volga;
  readonly finds: Find[] = [];
  /** Stellen, an denen Warten niemandem auffaellt */ readonly seats: { x: number; y: number; z: number }[] = [];
  readonly done = new Map<WatchId, number>();
  /** Wohnungstueren, die gerade einen Spalt offen stehen: Kennung und Rest in Sekunden */ readonly cracks = new Map<number, number>();
  /** Gardinen: Fensternummer und Zeitpunkt des Zuziehens */ readonly curtains = new Map<number, number>();
  readonly r: Rng;
  private next: number;
  private pair: { a: Civilian; b: Civilian; t: number; hushed: boolean } | null = null;
  private stage: { A: Agent[]; c: Civilian; t: number } | null = null;
  private gazeAt = -1;
  private gazeT = 0;
  private carGap = 0;
  private ember = 0;
  private winT = 0;
  constructor(
    readonly s: GameSession,
    readonly B: Bureau,
    seed: number,
    taken: readonly number[] = [],
  ) {
    this.r = rng(seed ^ 0x51e7);
    this.car = new Volga(s.level, seed, B.prof.noCar);
    this.next = (isExtra(s.num) ? 16 : 30) + this.r() * 20;
    this.carGap = B.prof.car > 0 ? (isExtra(s.num) ? 38 : 55) + this.r() * 70 : 1e9;
    this.place(taken);
    const N = s.level.nav;
    for (const h of s.night.haunts ?? []) {
      const k = N.nearest(h.x, s.level.b.baseH(h.x, h.z) + 0.2, h.z, 1.6);
      if (k >= 0) this.seats.push({ x: N.x[k], y: N.y[k], z: N.z[k] });
    }
  }
  /** Zwei der fuenf Papiere je Nacht, in Raeumen oder an Hauswaenden, jede Nacht woanders. */
  private place(taken: readonly number[]): void {
    const { nav: N, b, sealed } = this.s.level,
      ids = [...PAPER_IDS].sort(() => this.r() - 0.5).slice(0, 2);
    for (const id of ids)
      for (let i = 0; i < 4000; i++) {
        const k = Math.floor(this.r() * N.size);
        // Zuerst Innenraeume; findet sich dort nichts, eine Stelle dicht an einer Wand
        if (sealed[k] || N.door[k] >= 0 || (i < 2500 ? !N.zone[k] : N.tight[k] < 1.3)) continue;
        const x = N.x[k],
          y = N.y[k],
          z = N.z[k],
          far = (L: readonly { x: number; z: number }[], d: number): boolean => L.every((q) => Math.hypot(q.x - x, q.z - z) > d);
        if (
          !far(b.lockers, 1.6) ||
          !far(b.doors, 1.7) ||
          !far(b.batteries, 2) ||
          !far(b.devices, 1.4) ||
          !far([b.spawn, b.exit], 12) ||
          !far(this.finds, 22)
        )
          continue;
        // Eben muss es sein: auf Treppen laege es in der Luft
        const g = b.col.ground(x, z, y + 0.3).y;
        if (
          [0, 1, 2, 3].some(
            (q) => Math.abs(b.col.ground(x + Math.sin(q * 1.571) * 0.45, z + Math.cos(q * 1.571) * 0.45, y + 0.3).y - g) > 0.015,
          )
        )
          continue;
        const wall = [0, 1.57, 3.14, 4.71].find((a) => !b.col.clear(x + Math.sin(a) * 0.75, z + Math.cos(a) * 0.75, 0.2, y, 1.2).ok);
        if (wall === undefined) continue;
        this.finds.push({
          id,
          x: x + Math.sin(wall) * 0.12,
          y: g,
          z: z + Math.cos(wall) * 0.12,
          yaw: wall + 0.3 * (this.r() - 0.5),
          zone: N.zone[k],
          taken: taken.includes(this.finds.length),
        });
        break;
      }
  }
  get taken(): number[] {
    return this.finds.flatMap((f, i) => (f.taken ? [i] : []));
  }
  take(i: number): void {
    const f = this.finds[i];
    if (!f || f.taken) return;
    f.taken = true;
    if (!this.B.papers.includes(f.id)) this.B.papers.push(f.id);
    this.s.bus.emit('state', { k: 'found', x: f.x, y: f.y, z: f.z, n: i, id: f.id });
  }
  /** Zeitung: Hier faellt niemand auf, der steht und liest. */
  seat(): { x: number; y: number; z: number } | null {
    const p = this.s.player;
    if (!this.B.papers.includes('news') || this.B.reading > 0 || p.speed > 0.5) return null;
    return this.seats.find((q) => Math.hypot(q.x - p.x, q.z - p.z) < 1.7 && Math.abs(q.y - p.y) < 1.2) ?? null;
  }
  emit(id: WatchId, q: { x: number; y: number; z: number }, dur = 4, ref = -1): boolean {
    this.done.set(id, (this.done.get(id) ?? 0) + 1);
    this.s.bus.emit('watch', { id, x: q.x, y: q.y, z: q.z, dur, ref });
    return true;
  }
  update(dt: number): void {
    const s = this.s,
      p = s.player,
      E = { x: p.x, z: p.z, eye: p.eye, vx: p.vx, vz: p.vz };
    // Der Wagen haelt fuer jeden, der im Weg steht
    if (this.car.update(dt, E, [...s.civ.list, s.friend, ...s.foes.filter((e) => e.visible)]) === 'open') this.getOut();
    if (this.car.active) {
      this.car.push(p);
      const slip = 1.6 * dt;
      for (const c of [...s.civ.list, s.friend, ...s.foes.filter((e) => e.visible)]) this.car.push(c, 0.32, slip);
      if ((s.exitOpen || s.stage >= 9) && s.foes.some((e) => e.dangerous)) this.car.leave();
    }
    if (this.due && s.time >= this.due.t) this.arrive();
    this.spying(dt);
    for (const [k, t] of this.cracks) {
      if (t <= dt) this.cracks.delete(k);
      else this.cracks.set(k, t - dt);
    }
    if (!this.planted && s.time > 0.4) this.plant();
    this.pairing(dt);
    this.staging(dt);
    this.gaze(dt);
    const quiet = !s.arbiter.now && !s.danger && !s.talk && s.hidden < 0 && !s.exitOpen && !s.runner;
    if (!quiet) {
      this.next = Math.max(this.next, s.time + 9);
      return;
    }
    if (s.time > this.carGap) this.callCar();
    if (s.time < this.next) return;
    // Ein Ereignis vornehmen und auf den passenden Augenblick warten, statt zu nehmen, was gerade geht
    if (!this.wish || s.time > this.wishT) {
      this.wish = this.choose(this.wish);
      this.wishT = s.time + 16;
    }
    this.next = s.time + 0.6;
    // Kommt der Augenblick nicht, darf nach einer Weile einspringen, was gerade passt
    const late = s.time > this.wishT - 6;
    if (!this.wish?.go(this) && !(late && this.any())) return;
    this.wish = null;
    this.next = s.time + GAP[this.B.difficulty] * (isExtra(s.num) ? 0.6 : 1) * (0.75 + this.r() * 0.6);
  }
  private planted = false;
  /** Informanten an ihren festen Plaetzen, etwa an der Haltestelle; nur ausser Sicht und nur einmal zu Beginn. */
  private plant(): void {
    this.planted = true;
    const s = this.s,
      p = s.player;
    for (const [x, z, yaw] of this.B.prof.plants ?? []) {
      const c = s.civ.list.find(
          (q) => q.persona?.duty === 'informant' && q.role === 'resident' && !q.ctl && q.t < 80 && !s.inView(q.x, q.y + 1.4, q.z),
        ),
        N = s.level.nav,
        k = N.nearest(x, s.level.b.baseH(x, z) + 0.2, z, 2);
      if (!c || k < 0 || Math.hypot(x - p.x, z - p.z) < 20 || s.inView(x, N.y[k] + 1.4, z)) continue;
      Object.assign(c, { x: N.x[k], y: N.y[k], z: N.z[k], yaw, path: [], i: 0, speed: 0, t: 90, pose: 'read' });
    }
  }
  private wish: Rule | null = null;
  private wishT = 0;
  /** Laeuft die Nacht schon? In den Zusatznaechten zaehlt die Zeit, nicht die Zahl der Plakate. */
  get begun(): boolean {
    return this.s.stage >= 1 || (isExtra(this.s.num) && this.s.time > 20);
  }
  private any(): boolean {
    const L = this.B.susp.level,
      few = Math.min(...RULES.map((q) => this.done.get(q.id) ?? 0));
    return RULES.filter((q) => L >= q.min && (this.done.get(q.id) ?? 0) <= few + 1)
      .map((q) => ({ q, k: (this.done.get(q.id) ?? 0) * 2 + this.r() }))
      .sort((a, b) => a.k - b.k)
      .some((c) => c.q.go(this));
  }
  /** Was noch nicht vorkam, zuerst; die Stadt bevorzugt ihre eigenen. */
  private choose(not: Rule | null): Rule | null {
    const L = this.B.susp.level,
      few = Math.min(...RULES.map((q) => this.done.get(q.id) ?? 0)),
      C = RULES.filter((q) => q !== not && L >= q.min && (this.done.get(q.id) ?? 0) <= few + 1).map((q) => ({
        q,
        w: q.w * (this.B.prof.likes?.includes(q.id) ? 2.6 : 1) * ((this.done.get(q.id) ?? 0) > few ? 0.3 : 1),
      }));
    let u = this.r() * C.reduce((a, c) => a + c.w, 0);
    return C.find((c) => (u -= c.w) <= 0)?.q ?? C[0]?.q ?? null;
  }
  /** Fenster, Gardine und Wohnungstuer als kleine Beobachtung zwischendurch */
  peep(k: 'curtain' | 'window' | 'slam'): boolean {
    return this.force(k === 'curtain' ? 'curtain' : k === 'window' ? 'watcher' : 'crack');
  }
  /** Spieltest-Szenen und Tests: ein bestimmtes Ereignis sofort versuchen. */
  force(id: WatchId): boolean {
    return RULES.find((q) => q.id === id)!.go(this);
  }
  // ------------------------------------------------ Wagen
  private callCar(): void {
    const s = this.s,
      L = this.B.susp.level;
    this.carGap = s.time + 9;
    if (!this.begun || s.player.zone > 0) return;
    // Ein gutes Drittel der Begegnungen bleibt folgenlos; anzusehen ist es dem Wagen nicht
    const u = this.r(),
      mode = L >= 3 && this.B.agents.length < 3 && this.r() < 0.5 ? 'drop' : u < 0.38 ? 'wait' : u < 0.74 ? 'watch' : 'shadow';
    if (!this.bring(mode)) return;
    this.carGap = s.time + (330 / this.B.prof.car) * (0.7 + this.r() * 0.6) * (L >= 4 ? 0.7 : 1);
  }
  /** Meldung aus einer Wohnung: Der Wagen macht sich auf den Weg zu diesem Haus. */
  summon(at: { x: number; y: number; z: number }): void {
    if (this.B.prof.car <= 0 || this.due) return;
    this.due = { t: this.s.time + 12 + this.r() * 9, until: this.s.time + 55, at };
  }
  private due: { t: number; until: number; at: { x: number; y: number; z: number } } | null = null;
  /** Ziel der laufenden Anfahrt nach einem Anruf */ private call: { x: number; y: number; z: number; yaw: number } | null = null;
  private arrive(): void {
    const D = this.due!,
      s = this.s,
      p = s.player;
    if (s.time > D.until || s.exitOpen) {
      this.due = null;
      return;
    }
    D.t = s.time + 2.5;
    if (this.car.active) return;
    // Der Hauseingang, zu dem die Wohnung gehoert
    const q = [...s.level.b.portals]
      .filter((k) => k.door >= 0 && !k.to)
      .sort((a, b) => Math.hypot(a.x - D.at.x, a.z - D.at.z) - Math.hypot(b.x - D.at.x, b.z - D.at.z))[0];
    if (!q) return;
    const V = { x: q.x + Math.sin(q.yaw) * 2, y: 0, z: q.z + Math.cos(q.yaw) * 2, yaw: q.yaw + Math.PI };
    V.y = s.level.b.baseH(V.x, V.z);
    if (!this.car.start({ x: p.x, z: p.z, eye: p.eye, vx: p.vx, vz: p.vz }, 'visit', V)) return;
    this.call = V;
    this.due = null;
    this.carGap = Math.max(this.carGap, s.time + 120);
    const c = this.car.pose();
    this.emit('carCall', { x: c.x, y: p.y + 0.6, z: c.z }, 30);
  }
  /**
   * Der haltende Wagen sieht wirklich hin. Gemeldet wird nur, was auffaellt: Rennen, Blenden, Klettern, ein Knall, ein abgerissenes
   * Plakat. Je Halt hoechstens einmal, und der Beamte erfaehrt die Stelle, nicht den weiteren Weg.
   */
  private spying(dt: number): void {
    const C = this.car,
      s = this.s,
      p = s.player;
    this.lookT -= dt;
    if (C.mode !== 'watch' || C.told || this.lookT > 0) return;
    this.lookT = 0.2;
    if (s.hidden >= 0 || p.zone > 0 || this.B.reading > 0) return;
    const odd = p.sprinting || !!s.beam || !!s.leap || s.sack.banged(p.x, p.z) || this.B.scene.poster;
    if (!odd || !C.spies(p)) {
      this.eyed = Math.max(0, this.eyed - 0.1);
      return;
    }
    if ((this.eyed += 0.2) < 1.1) return;
    this.eyed = 0;
    C.told = true;
    C.blink = 1.1;
    const q = C.pose(),
      at = { x: p.x, y: p.y, z: p.z };
    s.speak('KGB_62', 'miliz', { x: q.x, y: p.y + 1, z: q.z });
    this.B.susp.add('linger', s.time);
    this.B.tally.reports++;
    this.emit('carSeen', { x: q.x, y: p.y + 1, z: q.z }, 5);
    s.later(2.4, () => {
      const E = [...s.foes].filter((e) => e.visible && !e.dangerous).sort((a, b) => a.dist(at) - b.dist(at))[0];
      if (s.stage >= 1) E?.tell('radio', at.x, at.y, at.z);
    });
  }
  private lookT = 0;
  private eyed = 0;
  bring(mode: 'wait' | 'watch' | 'shadow' | 'drop'): boolean {
    const p = this.s.player;
    if (!this.car.start({ x: p.x, z: p.z, eye: p.eye, vx: p.vx, vz: p.vz }, mode)) return false;
    const q = this.car.pose();
    return this.emit(mode === 'shadow' ? 'carShadow' : 'carWait', { x: q.x, y: p.y + 0.6, z: q.z }, 30);
  }
  private getOut(): void {
    const q = this.car.exit,
      s = this.s,
      y = s.level.b.baseH(q.x, q.z),
      a = this.B.recruit({ x: q.x, y, z: q.z }, 'emerge', null);
    a.c.x = q.x;
    a.c.z = q.z;
    a.c.yaw = q.yaw;
    a.c.act = 'emerge';
    a.c.actT = 0;
    a.goal = { x: s.player.x, y: s.player.y, z: s.player.z };
    if (this.car.mode === 'visit' && this.call) a.visit = this.call;
    this.call = null;
  }
  // ------------------------------------------------ Szenen, die weiterlaufen
  private pairing(dt: number): void {
    const P = this.pair,
      s = this.s,
      p = s.player;
    if (!P) return;
    P.t += dt;
    const d = Math.hypot(P.a.x - p.x, P.a.z - p.z),
      alive = s.civ.list.includes(P.a) && s.civ.list.includes(P.b) && !P.a.flee && !P.b.flee;
    if (alive)
      for (const [c, o] of [
        [P.a, P.b],
        [P.b, P.a],
      ]) {
        c.speed = 0;
        c.actT += dt;
        if (!P.hushed) c.yaw = Math.atan2(o.x - c.x, o.z - c.z);
      }
    if (alive && !P.hushed && d < 6.5) {
      // Mitten im Satz still, beide Koepfe folgen ihm
      P.hushed = true;
      P.t = 0;
      s.bus.emit('watch', { id: 'hush', x: P.a.x, y: P.a.y + 1.5, z: P.a.z, dur: 0, ref: 1 });
      for (const c of [P.a, P.b]) c.act = 'none';
    }
    if (P.hushed)
      for (const c of [P.a, P.b]) {
        const a = Math.atan2(p.x - c.x, p.z - c.z);
        c.head = Math.max(-1.3, Math.min(1.3, Math.atan2(Math.sin(a - c.yaw), Math.cos(a - c.yaw))));
      }
    if (!alive || (P.hushed && P.t > 9) || P.t > 60 || d > 48) {
      for (const c of [P.a, P.b]) Object.assign(c, { ctl: false, act: 'none', t: 2 + this.r() * 3, path: [], i: 0 });
      this.pair = null;
    }
  }
  private staging(dt: number): void {
    const S = this.stage;
    if (!S) return;
    S.t += dt;
    const s = this.s,
      c = S.c,
      [a, b] = S.A,
      gone = !s.civ.list.includes(c) || c.flee || S.A.some((q) => !this.B.agents.includes(q) || q.st !== 'busy');
    if (!gone) {
      c.speed = 0;
      a.c.act = S.t < 3 ? 'id' : S.t < 9 ? 'none' : 'nod';
      b.c.act = S.t > 4 && S.t < 9 ? 'tell' : 'none';
      c.actT += dt;
    }
    if (gone || S.t > 13) {
      if (s.civ.list.includes(c)) Object.assign(c, { ctl: false, act: 'none', gesture: undefined, t: 0, pose: 'walk' });
      for (const q of S.A) if (this.B.agents.includes(q) && q.st === 'busy') this.B.dismiss(q);
      this.stage = null;
    }
  }
  /** Gardinen: Ein beleuchtetes Fenster, das der Spieler ansieht. In Workuta meldet, wer dahinter steht. */
  private gaze(dt: number): void {
    const s = this.s,
      p = s.player,
      W = s.level.b.windows;
    this.winT -= dt;
    if (this.winT <= 0) {
      this.winT = 0.2;
      const f = p.forward();
      let best = -1,
        bd = 0.985;
      for (let i = 0; i < W.length; i++) {
        const w = W[i],
          dx = w.x - p.x,
          dy = w.y - p.eye,
          dz = w.z - p.z,
          d = Math.hypot(dx, dy, dz);
        if (d < 5 || d > 30 || dx * w.nx + dz * w.nz > -0.2 * d || !s.windowOn(i) || this.curtains.has(i)) continue;
        const c = (dx * f[0] + dy * f[1] + dz * f[2]) / d;
        if (c > bd && s.level.b.col.los(p.x, p.eye, p.z, w.x + w.nx * 0.15, w.y, w.z + w.nz * 0.15)) [bd, best] = [c, i];
      }
      this.gazeT = best >= 0 && best === this.gazeAt ? this.gazeT + 0.2 : 0;
      this.gazeAt = best;
    }
    if (this.armed && this.gazeAt >= 0 && this.gazeT > 0.35 && s.time > this.ember) {
      const w = W[this.gazeAt];
      this.armed = false;
      this.curtains.set(this.gazeAt, s.time);
      this.emit('curtain', w, 1, this.gazeAt);
      if (this.B.prof.windows && s.light.on && this.B.susp.level >= 2) this.B.spotted('linger');
    }
  }
  private armed = false;
  arm(): boolean {
    if (this.armed) return false;
    this.armed = true;
    this.ember = this.s.time;
    return true;
  }
  window(): { i: number; x: number; y: number; z: number } | null {
    const s = this.s,
      p = s.player,
      L = s.level.b.windows
        .map((w, i) => ({ w, i, d: Math.hypot(w.x - p.x, w.z - p.z) }))
        .filter(
          ({ w, i, d }) =>
            d > 8 &&
            d < 40 &&
            s.windowOn(i) &&
            !this.curtains.has(i) &&
            (w.x - p.x) * w.nx + (w.z - p.z) * w.nz < -0.3 * d &&
            s.inView(w.x + w.nx * 0.2, w.y, w.z + w.nz * 0.2) &&
            s.level.b.col.los(p.x, p.eye, p.z, w.x + w.nx * 0.15, w.y, w.z + w.nz * 0.15),
        );
    if (!L.length) return null;
    const q = L[Math.floor(this.r() * L.length)];
    return { i: q.i, x: q.w.x, y: q.w.y, z: q.w.z };
  }
  /** Freie Bewohner in einem Abstandsband */
  folk(min: number, max: number, ok: (c: Civilian) => boolean = () => true): Civilian[] {
    const p = this.s.player;
    return this.s.civ.list
      .filter((c) => {
        const d = Math.hypot(c.x - p.x, c.z - p.z);
        return !!c.persona && c.role === 'resident' && !c.ctl && c.act === 'none' && !c.flee && !c.leaving && d >= min && d <= max && ok(c);
      })
      .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
  }
  startPair(a: Civilian, b: Civilian): boolean {
    if (this.pair) return false;
    // Der zweite steht schon daneben: beide werden ausser Sicht zueinander gestellt
    const col = this.s.level.b.col;
    for (let i = 0; i < 8; i++) {
      const w = (i / 8) * 6.283,
        x = a.x + Math.sin(w) * 0.95,
        z = a.z + Math.cos(w) * 0.95;
      if (!col.clear(x, z, 0.28, a.y, 1.6).ok) continue;
      Object.assign(b, { x, z, y: a.y, path: [], i: 0, speed: 0 });
      for (const c of [a, b]) Object.assign(c, { ctl: true, act: 'chatter', actT: 0, path: [], i: 0, speed: 0, pose: 'stand' });
      this.pair = { a, b, t: 0, hushed: false };
      return this.emit('hush', { x: a.x, y: a.y + 1.5, z: a.z }, 60, 0);
    }
    return false;
  }
  startCheck(c: Civilian): boolean {
    if (this.stage || this.B.agents.length > 1) return false;
    const col = this.s.level.b.col,
      A: Agent[] = [];
    for (let i = 0; i < 12 && A.length < 2; i++) {
      const w = c.yaw + (i % 2 ? -1 : 1) * i * 0.35,
        x = c.x + Math.sin(w) * 1.25,
        z = c.z + Math.cos(w) * 1.25;
      if (!col.clear(x, z, 0.28, c.y, 1.6).ok || A.some((q) => Math.hypot(q.c.x - x, q.c.z - z) < 0.8)) continue;
      const a = this.B.recruit({ x, y: c.y, z }, 'busy', null);
      a.c.x = x;
      a.c.z = z;
      a.c.yaw = Math.atan2(c.x - x, c.z - z);
      A.push(a);
    }
    if (A.length < 2) {
      A.forEach((a) => this.B.dismiss(a));
      return false;
    }
    Object.assign(c, { ctl: true, act: 'none', gesture: 'shrug', path: [], i: 0, speed: 0 });
    this.stage = { A, c, t: 0 };
    return this.emit('check', c, 13);
  }
  /** Ein Passant ist keiner: Er zieht einen Ausweis. */
  startBadge(c: Civilian): boolean {
    const B = this.B,
      s = this.s;
    if (!s.arbiter.can('dialog') || B.agents.some((a) => ['seek', 'approach', 'control', 'reach', 'hold'].includes(a.st))) return false;
    const p =
      c.persona!.duty === 'covert'
        ? c.persona!
        : { ...person(180 + this.done.size, this.r, 'covert'), kind: c.kind, tint: c.tint, size: c.size };
    if (c.persona!.duty !== 'covert') s.bureau.cast.free(c.persona);
    Object.assign(c, { persona: p, role: 'agent', ctl: true, act: 'id', actT: 0, path: [], i: 0, speed: 0 });
    c.yaw = Math.atan2(s.player.x - c.x, s.player.z - c.z);
    B.agents.push({
      c,
      p,
      st: 'show',
      t: 0,
      home: { x: c.x, y: c.y, z: c.z },
      post: null,
      called: false,
      callT: 0,
      lost: 0,
      re: 0,
      shout: 0,
    });
    s.speak('KGB_60', 'civ', c);
    return this.emit('badge', c, 3);
  }
}
/** Haeuser, in denen ein Telefon im Flur haengt; Namen in den Sprachen der Karten */
const RINGS = /подъезд|під.їзд|общежит|дом|контора|архив|aufgang/i;
const RULES: Rule[] = [
  {
    id: 'watcher',
    min: 1,
    w: 2,
    risk: false,
    go: (S) => {
      const w = S.window();
      if (!w) return false;
      S.s.bus.emit('horror', { id: 'silhouette', x: w.x, y: w.y, z: w.z, dur: 9, ref: w.i } as never);
      return S.emit('watcher', w, 9, w.i);
    },
  },
  { id: 'curtain', min: 1, w: 2, risk: false, go: (S) => S.arm() },
  { id: 'carWait', min: 1, w: 1, risk: true, go: (S) => S.begun && S.s.player.zone <= 0 && S.B.prof.car > 0 && S.bring('wait') },
  {
    id: 'hush',
    min: 1,
    w: 2.2,
    risk: false,
    go: (S) => {
      const F = S.folk(13, 46, (c) => !S.s.inView(c.x, c.y + 1.4, c.z));
      return F.length > 1 && S.startPair(F[0], F[F.length - 1]);
    },
  },
  {
    id: 'booth',
    min: 1,
    w: 1.8,
    risk: true,
    go: (S) => {
      const F = S.folk(5, 34);
      return F.some((c) => S.B.idleCall(c)) && S.emit('booth', S.s.player, 20);
    },
  },
  {
    id: 'reader',
    min: 1,
    w: 1.8,
    risk: false,
    go: (S) => {
      const c = S.folk(6, 26, (q) => q.speed < 0.2)[0];
      if (!c) return false;
      Object.assign(c, { pose: 'read', t: 26, glance: 0 });
      c.yaw = Math.atan2(S.s.player.x - c.x, S.s.player.z - c.z);
      c.path = [];
      c.i = 0;
      return S.emit('reader', c, 20, c.id);
    },
  },
  {
    id: 'cross',
    min: 1,
    w: 2,
    risk: false,
    go: (S) => {
      const p = S.s.player,
        c = S.folk(7, 17, (q) => S.s.inView(q.x, q.y + 1.4, q.z))[0];
      if (!c || p.speed < 0.5) return false;
      const d = Math.hypot(c.x - p.x, c.z - p.z) || 1,
        nx = (c.z - p.z) / d,
        nz = -(c.x - p.x) / d;
      for (const k of S.r() < 0.5 ? [8, -8, 6, -6] : [-8, 8, -6, 6])
        if (S.s.civ.send(c, { x: c.x + nx * k + ((c.x - p.x) / d) * 3, y: c.y, z: c.z + nz * k + ((c.z - p.z) / d) * 3 })) {
          c.pose = 'walk';
          c.glance = 1.4;
          return S.emit('cross', c, 6, c.id);
        }
      return false;
    },
  },
  {
    id: 'lamp',
    min: 2,
    w: 2,
    risk: true,
    go: (S) => {
      const s = S.s,
        p = s.player,
        b = s.level.b;
      if (S.B.agents.length > 1) return false;
      const L = b.lamps.filter((l) => {
        const d = Math.hypot(l.x - p.x, l.z - p.z);
        return l.kind === 'street' && d > 17 && d < 38 && !s.inView(l.x, l.y - 3, l.z);
      });
      for (const l of L.slice(0, 5)) {
        const k = s.level.nav.nearest(l.x, b.baseH(l.x, l.z) + 0.2, l.z, 1.6);
        if (k < 0 || s.level.sealed[k]) continue;
        const a = S.B.recruit({ x: s.level.nav.x[k], y: s.level.nav.y[k], z: s.level.nav.z[k] }, 'linger', null);
        a.c.yaw = Math.atan2(p.x - a.c.x, p.z - a.c.z);
        return S.emit('lamp', a.c, 40);
      }
      return false;
    },
  },
  {
    id: 'crack',
    min: 1,
    w: 2,
    risk: false,
    go: (S) => {
      const s = S.s,
        p = s.player,
        q = s.level.b.doors.find(
          (d) =>
            !d.locked &&
            !s.doorOn[d.id] &&
            Math.abs(d.y - p.y) < 2 &&
            Math.hypot(d.x - p.x, d.z - p.z) > 3 &&
            Math.hypot(d.x - p.x, d.z - p.z) < 18 &&
            s.inView(d.x + (p.x - d.x) * 0.12, d.y + 1.2, d.z + (p.z - d.z) * 0.12),
        );
      if (!q) return false;
      S.cracks.set(q.id, 2.6);
      return S.emit('crack', { x: q.x, y: q.y + 1.2, z: q.z }, 2.6, q.id);
    },
  },
  {
    id: 'ring',
    min: 1,
    w: 1.6,
    risk: false,
    go: (S) => {
      const s = S.s,
        p = s.player,
        z = s.level.b.zones,
        d = s.level.b.doors.find((q) => !q.locked && RINGS.test(z[q.zone]?.name ?? '') && Math.hypot(q.x - p.x, q.z - p.z) < 18);
      const inside = p.zone > 0 && RINGS.test(z[p.zone]?.name ?? '');
      if (!d && !inside) return false;
      const y = p.y + (inside ? 3.4 : 1.4);
      return S.emit('ring', d ? { x: d.x, y, z: d.z } : { x: p.x + 1.5, y, z: p.z - 1.5 }, 9);
    },
  },
  {
    id: 'radio',
    min: 2,
    w: 1.4,
    risk: false,
    go: (S) => {
      const s = S.s,
        p = s.player,
        q = S.car.active
          ? { ...S.car.pose(), y: p.y + 1 }
          : (S.B.agents.find((a) => Math.hypot(a.c.x - p.x, a.c.z - p.z) < 26)?.c ??
            s.foes.find((e) => e.visible && e.dist(p) < 30 && e.dist(p) > 12) ??
            s.level.b.spots.find((k) => (k.kind === 'speaker' || k.kind === 'radio') && Math.hypot(k.x - p.x, k.z - p.z) < 26));
      if (!q) return false;
      s.speak(S.car.active && S.r() < 0.5 ? 'KGB_62' : 'KGB_61', 'miliz', { x: q.x, y: q.y, z: q.z });
      return S.emit('radio', q, 5);
    },
  },
  {
    id: 'carShadow',
    min: 2,
    w: 1.4,
    risk: true,
    go: (S) => S.begun && S.s.player.zone <= 0 && S.B.prof.car > 0 && S.bring('shadow'),
  },
  {
    id: 'check',
    min: 2,
    w: 1.6,
    risk: true,
    go: (S) => S.folk(14, 34, (c) => !S.s.inView(c.x, c.y + 1.4, c.z) && !isState(c.persona!.duty)).some((c) => S.startCheck(c)),
  },
  {
    id: 'badge',
    min: 3,
    w: 1.2,
    risk: true,
    go: (S) =>
      S.s.player.zone <= 0 &&
      S.folk(1.2, 7.5, (c) => c.kind !== 'woman' && c.kind !== 'clerk' && S.B.sees(c, 8)).some((c) => S.startBadge(c)),
  },
  {
    id: 'again',
    min: 3,
    w: 2.4,
    risk: true,
    go: (S) => {
      const c = S.folk(
        9,
        24,
        (q) => q.persona!.duty === 'informant' && (q.persona!.knows || q.persona!.met > 0 || q.persona!.calls > 0) && S.B.sees(q, 26),
      )[0];
      return !!c && S.B.again(c) && S.emit('again', c, 4, c.id);
    },
  },
];
export const WATCH_IDS: readonly WatchId[] = RULES.map((q) => q.id);
/** Kann dieses Ereignis Folgen haben? Nur fuer Tests und Dokumentation, nie fuer die Anzeige. */
export const risky = (id: WatchId): boolean => RULES.find((q) => q.id === id)!.risk;
