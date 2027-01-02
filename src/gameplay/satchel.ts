import { clamp } from '../engine/math';
import { FX, type FxId, ITEM, isItem, type ItemId, QUICK, SLOTS } from '../story/items';
import type { InputFrame, GameSession } from './session';

export interface Stack {
  id: ItemId;
  n: number;
}
/** Abgelegtes und Liegengebliebenes */
export interface Dropped extends Stack {
  x: number;
  y: number;
  z: number;
}
/** Stand der Tasche in einem Zwischenstand. Gilt nur fuer diesen Lauf. */
export interface SackSave {
  slots: ([ItemId, number] | 0)[];
  quick: (ItemId | 0)[];
  fx: [FxId, number][];
  ground: [ItemId, number, number, number, number][];
  /** versorgte Sicherungskaesten */ power: number[];
}
export const freshSack = (): SackSave => ({
  slots: [['battery', 1]],
  quick: ['battery', 'ration', 'cracker'],
  fx: [],
  ground: [],
  power: [],
});
export function cleanSack(v: unknown): SackSave {
  const r = freshSack();
  if (!v || typeof v !== 'object') return r;
  const o = v as Record<string, unknown>,
    num = (q: unknown, lo: number, hi: number): number => (typeof q === 'number' && isFinite(q) ? clamp(q, lo, hi) : lo),
    arr = (q: unknown): unknown[] => (Array.isArray(q) ? q : []);
  if (Array.isArray(o.slots))
    r.slots = Array.from({ length: SLOTS }, (_, i) => {
      const q = (o.slots as unknown[])[i];
      return Array.isArray(q) && isItem(q[0]) ? [q[0], Math.round(num(q[1], 1, ITEM[q[0]].max))] : 0;
    });
  if (Array.isArray(o.quick))
    r.quick = Array.from({ length: QUICK }, (_, i) => (isItem((o.quick as unknown[])[i]) ? (o.quick as ItemId[])[i] : 0));
  r.fx = arr(o.fx)
    .filter((q): q is [FxId, number] => Array.isArray(q) && typeof q[0] === 'string' && q[0] in FX && typeof FX[q[0] as FxId] === 'object')
    .map(([k, t]) => [k, num(t, 0, FX[k].t)]);
  r.ground = arr(o.ground)
    .filter((q): q is [ItemId, number, number, number, number] => Array.isArray(q) && isItem(q[0]) && q.length === 5)
    .slice(0, 40)
    .map(([k, n, x, y, z]) => [k, Math.round(num(n, 1, ITEM[k].max)), num(x, -400, 400), num(y, -60, 90), num(z, -400, 400)]);
  r.power = arr(o.power).filter((q): q is number => Number.isInteger(q) && (q as number) >= 0 && (q as number) < 999);
  return r;
}
export type SackEvent =
  | { k: 'got'; id: ItemId; n: number }
  | { k: 'full'; id: ItemId }
  | { k: 'use' | 'done' | 'stop'; id: ItemId }
  | { k: 'refuse'; id: ItemId; why: 'charged' | 'box' | 'busy' }
  | { k: 'drop'; id: ItemId }
  | { k: 'land' | 'bang' | 'radio' | 'radioOff' | 'power'; x: number; y: number; z: number }
  | { k: 'end'; id: FxId };
/** Geworfener Knallkoerper oder spielendes Radio in der Welt */
export interface Live {
  k: 'cracker' | 'pradio';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  t: number;
  down: boolean;
}
/**
 * Die Umhaengetasche: acht Plaetze, drei Schnellgriffe, Wirkungen auf Zeit. Was der Aufgabe dient (Plakate, Papiere, Schluessel) und
 * was man am Koerper traegt, liegt nicht hier und nimmt deshalb nie einen Platz weg.
 */
export class Satchel {
  readonly slots: (Stack | null)[];
  readonly quick: (ItemId | null)[];
  readonly fx = new Map<FxId, number>();
  readonly ground: Dropped[] = [];
  readonly live: Live[] = [];
  readonly power = new Set<number>();
  /** Laufende Benutzung; so lange sind die Haende beschaeftigt */ act: { id: ItemId; t: number; dur: number } | null = null;
  /** Wo es in dieser Nacht schon geknallt hat */ private bangs: { x: number; z: number }[] = [];
  private beatT = 0;
  private bangT = -999;
  /** Hat es hier in der letzten halben Minute geknallt? */
  banged(x: number, z: number): boolean {
    const q = this.bangs[this.bangs.length - 1];
    return !!q && this.s.time - this.bangT < 35 && Math.hypot(q.x - x, q.z - z) < 30;
  }
  constructor(
    private s: GameSession,
    save: SackSave,
  ) {
    this.slots = Array.from({ length: SLOTS }, (_, i) => {
      const q = save.slots[i];
      return q ? { id: q[0], n: q[1] } : null;
    });
    this.quick = Array.from({ length: QUICK }, (_, i) => save.quick[i] || null);
    for (const [k, t] of save.fx) if (t > 0) this.fx.set(k, t);
    for (const [id, n, x, y, z] of save.ground) this.ground.push({ id, n, x, y, z });
    for (const i of save.power) this.power.add(i);
    s.level.b.lamps.forEach((l, i) => {
      if (l.group.startsWith('fuse')) s.homes.lamp.set(i, this.power.has(Number(l.group.slice(4))) ? 1 : 0);
    });
  }
  pack(): SackSave {
    return {
      slots: this.slots.map((q) => (q ? [q.id, q.n] : 0)),
      quick: this.quick.map((q) => q ?? 0),
      fx: [...this.fx].map(([k, t]) => [k, Math.round(t * 10) / 10]),
      ground: this.ground.map((q) => [q.id, q.n, q.x, q.y, q.z]),
      power: [...this.power],
    };
  }
  private emit(e: SackEvent): void {
    this.s.bus.emit('sack', e);
  }
  count(id: ItemId): number {
    return this.slots.reduce((a, q) => a + (q?.id === id ? q.n : 0), 0);
  }
  /** Platz fuer wenigstens ein Stueck? */
  fits(id: ItemId): boolean {
    return this.slots.some((q) => !q || (q.id === id && q.n < ITEM[id].max));
  }
  /** Nimmt auf, was passt, und liefert den Rest. */
  add(id: ItemId, n = 1, quiet = false): number {
    let left = n;
    const max = ITEM[id].max;
    for (const q of this.slots)
      if (q?.id === id && left > 0) {
        const k = Math.min(left, max - q.n);
        q.n += k;
        left -= k;
      }
    for (let i = 0; i < SLOTS && left > 0; i++)
      if (!this.slots[i]) {
        const k = Math.min(left, max);
        this.slots[i] = { id, n: k };
        left -= k;
      }
    if (left < n && !quiet) this.emit({ k: 'got', id, n: n - left });
    return left;
  }
  /** Fund: was nicht passt, liegt danach zu seinen Fuessen. Nichts geht verloren. */
  find(id: ItemId, n = 1): void {
    const left = this.add(id, n);
    if (!left) return;
    this.lay(id, left);
    this.emit({ k: 'full', id });
  }
  private lay(id: ItemId, n: number): void {
    const p = this.s.player,
      c = this.s.level.b.col;
    // Neben die Fuesse, nie in eine Wand und nie ueber eine Kante
    for (let i = 0; i < 9; i++) {
      const a = p.yaw + Math.PI + i * 0.7,
        r = i === 8 ? 0 : 0.55,
        x = p.x - Math.sin(a) * r,
        z = p.z - Math.cos(a) * r,
        g = c.ground(x, z, p.y + 0.3, 0.6);
      if (r && (!c.clear(x, z, 0.1, p.y + 0.05, 0.4).ok || Math.abs(g.y - p.y) > 0.3)) continue;
      if (this.ground.some((q) => Math.hypot(q.x - x, q.z - z) < 0.3 && Math.abs(q.y - g.y) < 0.5) && i < 7) continue;
      this.ground.push({ id, n, x, y: r ? g.y : p.y, z });
      return;
    }
  }
  /** Aufheben. Passt nicht alles, bleibt der Rest liegen; `swap` legt dafuer einen Platz ab. */
  lift(k: number, swap = -1): boolean {
    const q = this.ground[k];
    if (!q) return false;
    if (swap >= 0 && this.slots[swap] && !this.fits(q.id)) this.drop(swap);
    const left = this.add(q.id, q.n);
    if (left === q.n) {
      this.emit({ k: 'full', id: q.id });
      return false;
    }
    if (left) q.n = left;
    else this.ground.splice(this.ground.indexOf(q), 1);
    return true;
  }
  /** Den ganzen Stapel ablegen */
  drop(i: number): boolean {
    const q = this.slots[i];
    if (!q) return false;
    this.slots[i] = null;
    this.lay(q.id, q.n);
    this.emit({ k: 'drop', id: q.id });
    return true;
  }
  /** Platz wechseln: gleiche Stapel legen sich zusammen, verschiedene tauschen */
  move(a: number, b: number): void {
    const p = this.slots[a],
      q = this.slots[b];
    if (a === b || !p) return;
    if (q?.id === p.id) {
      const k = Math.min(p.n, ITEM[p.id].max - q.n);
      q.n += k;
      p.n -= k;
      if (p.n <= 0) this.slots[a] = null;
      if (k) return;
    }
    this.slots[a] = q;
    this.slots[b] = p;
  }
  /** Schnellgriff belegen; derselbe Gegenstand liegt nie auf zweien */
  bind(i: number, id: ItemId | null): void {
    for (let k = 0; k < QUICK; k++) if (this.quick[k] === id) this.quick[k] = null;
    this.quick[i] = id;
  }
  /** Sind die Haende frei? Gespraech, Griff, Schrank und Ueberstieg gehen vor. */
  get free(): boolean {
    const s = this.s;
    return (
      s.state === 'playing' &&
      !this.act &&
      !s.bureau.pinned &&
      !s.leap &&
      !s.beam &&
      !s.spirits.closet &&
      !(s.talk?.opts && s.bureau.control)
    );
  }
  /** Benutzen: beginnt die Handlung. Verbraucht wird erst, wenn sie gelingt. */
  use(id: ItemId): boolean {
    if (!this.count(id)) return false;
    if (!this.free || (this.s.hidden >= 0 && (id === 'cracker' || id === 'pradio'))) {
      this.emit({ k: 'refuse', id, why: 'busy' });
      return false;
    }
    if ((id === 'battery' || id === 'cell50') && this.s.light.energy > FX.room) {
      this.emit({ k: 'refuse', id, why: 'charged' });
      return false;
    }
    if (id === 'fuse') {
      this.emit({ k: 'refuse', id, why: 'box' });
      return false;
    }
    this.act = { id, t: 0, dur: ITEM[id].use * (id === 'battery' || id === 'cell50' ? this.s.mods.hold : 1) };
    this.emit({ k: 'use', id });
    return true;
  }
  /** Ein Stueck aus der Tasche nehmen; zuletzt angebrochene Stapel zuerst */
  take(id: ItemId): boolean {
    let b = -1;
    for (let i = 0; i < SLOTS; i++) if (this.slots[i]?.id === id && (b < 0 || this.slots[i]!.n < this.slots[b]!.n)) b = i;
    if (b < 0) return false;
    if (--this.slots[b]!.n <= 0) this.slots[b] = null;
    return true;
  }
  stop(): void {
    if (!this.act) return;
    this.emit({ k: 'stop', id: this.act.id });
    this.act = null;
  }
  private finish(id: ItemId): void {
    const s = this.s,
      p = s.player;
    if (!this.take(id)) return;
    if (id === 'battery') s.light.energy = Math.min(100, s.light.energy + FX.battery[s.difficulty]);
    else if (id === 'cell50') s.light.energy = Math.min(100, s.light.energy + FX.cell50);
    else if (id === 'ration' || id === 'thermos') {
      p.stamina = Math.min(1, p.stamina + FX[id].now);
      if (p.stamina > 0.28) p.exhausted = false;
      this.fx.set(id, FX[id].t);
    } else if (id === 'cracker') this.throw();
    else if (id === 'pradio') {
      const f = p.forward(),
        l = Math.hypot(f[0], f[2]) || 1,
        q = s.level.b.col.resolve(p.x + (f[0] / l) * 0.5, p.z + (f[2] / l) * 0.5, 0.12, p.y, 0.5),
        g = s.level.b.col.ground(q.x, q.z, p.y + 0.3, 0.6);
      this.live.push({ k: 'pradio', x: q.x, y: Math.abs(g.y - p.y) < 0.5 ? g.y : p.y, z: q.z, vx: 0, vy: 0, vz: 0, t: 0, down: true });
    } else if (id !== 'fuse') this.fx.set(id, FX[id].t);
    this.emit({ k: 'done', id });
  }
  private throw(): void {
    const p = this.s.player,
      f = p.forward(),
      [v, up] = FX.cracker.throw;
    this.live.push({
      k: 'cracker',
      x: p.x,
      y: p.eye - 0.15,
      z: p.z,
      vx: f[0] * v + p.vx * 0.5,
      vy: f[1] * v * 0.8 + up,
      vz: f[2] * v + p.vz * 0.5,
      t: 0,
      down: false,
    });
  }
  // ---------------------------------------------------------------- Sicherungskaesten
  /** Notlicht in der Naehe? Dort halten sich Geister fern. */
  lit(x: number, y: number, z: number): boolean {
    for (const i of this.power) {
      const d = this.s.level.b.devices[i];
      if (d && Math.hypot(d.x - x, d.z - z) < 17 && Math.abs(d.y - y) < 7) return true;
    }
    return false;
  }
  /** Sicherung einsetzen */
  plug(device: number): boolean {
    const d = this.s.level.b.devices[device];
    if (this.power.has(device) || !d) return false;
    if (!this.take('fuse')) {
      this.emit({ k: 'refuse', id: 'fuse', why: 'box' });
      return false;
    }
    this.power.add(device);
    this.s.level.b.lamps.forEach((l, i) => l.group === 'fuse' + device && this.s.homes.lamp.set(i, 1));
    this.s.homes.powered(d);
    this.emit({ k: 'power', x: d.x, y: d.y, z: d.z });
    return true;
  }
  // ---------------------------------------------------------------- Zeit
  update(dt: number, i: InputFrame): void {
    const s = this.s,
      p = s.player;
    if (i.quick) {
      const id = this.quick[i.quick - 1];
      if (id) this.use(id);
    }
    if (i.item) this.use(i.item);
    const A = this.act;
    if (A) {
      // Ein Griff, ein Ueberstieg oder ein Geist reisst ihm die Sache aus der Hand; sie bleibt in der Tasche
      if (s.bureau.pinned || s.leap || s.daze > 0 || s.spirits.closet) this.stop();
      else if ((A.t += dt) >= A.dur) {
        this.act = null;
        this.finish(A.id);
      }
    }
    for (const [k, t] of this.fx) {
      if (t > dt) this.fx.set(k, t - dt);
      else {
        this.fx.delete(k);
        this.emit({ k: 'end', id: k });
      }
    }
    const has = (k: FxId): boolean => (this.fx.get(k) ?? 0) > 0,
      G = p.gait,
      // Kein Aufsummieren: der staerkere Trank zaehlt, und mit der Ausruestung zusammen ist bei FX.cap Schluss
      run = Math.max(has('tonic') ? FX.tonic.sprint : 1, has('protein') ? FX.protein.speed : 1),
      walk = has('protein') ? FX.protein.speed : 1;
    p.boost.sprint = Math.min(run, Math.max(1, FX.cap / G.sprint));
    p.boost.walk = Math.min(walk, Math.max(1, FX.cap / G.walk));
    p.boost.regen = has('ration') ? FX.ration.regen : 1;
    p.boost.drain = has('protein') ? 1 / FX.protein.stamina : 1;
    this.world(dt);
  }
  /** So laut sind Schritte gerade */
  get hush(): number {
    return (this.fx.get('felt') ?? 0) > 0 ? FX.felt.steps : 1;
  }
  /** Anteil des Geisterschocks, der ankommt */
  get brave(): number {
    return (this.fx.get('thermos') ?? 0) > 0 ? FX.thermos.shock : 1;
  }
  private world(dt: number): void {
    const c = this.s.level.b.col;
    for (let k = this.live.length - 1; k >= 0; k--) {
      const q = this.live[k];
      q.t += dt;
      if (q.k === 'cracker') {
        if (!q.down) {
          q.vy -= 9.81 * dt;
          const nx = q.x + q.vx * dt,
            nz = q.z + q.vz * dt,
            r = c.resolve(nx, nz, 0.05, q.y - 0.05, 0.1),
            hit = Math.hypot(r.x - nx, r.z - nz) > 0.01;
          // Von einer Wand prallt er zurueck, statt darin zu verschwinden
          if (hit || !c.los(q.x, q.y, q.z, nx, q.y, nz, '', false)) {
            q.vx *= -0.25;
            q.vz *= -0.25;
          } else {
            q.x = nx;
            q.z = nz;
          }
          q.y += q.vy * dt;
          const g = c.ground(q.x, q.z, q.y + 0.35, 1.2).y;
          if (q.y <= g + 0.03) {
            q.y = g + 0.03;
            if (q.vy < -2) this.emit({ k: 'land', x: q.x, y: q.y, z: q.z });
            q.vy = q.vy < -2 ? -q.vy * 0.22 : 0;
            q.vx *= 0.45;
            q.vz *= 0.45;
            if (!q.vy) q.down = true;
          }
        }
        if (q.t >= FX.cracker.fuse) {
          this.live.splice(k, 1);
          this.bang(q);
        }
        continue;
      }
      // Radio: spielt nach kurzer Stille und verraet dann seinen Platz, bis es jemand ausschaltet
      const on = q.t >= FX.pradio.wait,
        end = q.t >= FX.pradio.wait + FX.pradio.t,
        foe =
          on &&
          this.s.foes.find(
            (E) => E.visible && E.state !== 'STUNNED' && Math.hypot(E.x - q.x, E.z - q.z) < 1.5 && Math.abs(E.y - q.y) < 1.5,
          );
      if (on && q.t - dt < FX.pradio.wait) {
        this.emit({ k: 'radio', x: q.x, y: q.y, z: q.z });
        this.beatT = 0;
      }
      if (end || foe) {
        this.live.splice(k, 1);
        this.emit({ k: 'radioOff', x: q.x, y: q.y, z: q.z });
        continue;
      }
      if (on && (this.beatT -= dt) <= 0) {
        this.beatT = FX.pradio.every;
        this.lure(q, FX.pradio.loud, false);
      }
    }
  }
  private bang(q: Live): void {
    this.emit({ k: 'bang', x: q.x, y: q.y, z: q.z });
    this.lure(q, FX.cracker.loud, true);
    this.bangs.push({ x: q.x, z: q.z });
    this.bangT = this.s.time;
    this.s.folk.startle(q.x, q.y, q.z);
  }
  /** Beamte in Hoerweite. Dieselbe Stelle wirkt von Mal zu Mal schlechter. */
  private lure(q: { x: number; y: number; z: number }, r: number, loud: boolean): void {
    const n = loud ? this.bangs.filter((o) => Math.hypot(o.x - q.x, o.z - q.z) < FX.cracker.near).length : 0,
      k = FX.cracker.fade[Math.min(n, FX.cracker.fade.length - 1)];
    for (const E of this.s.foes) E.decoy(q.x, q.y, q.z, r, k, loud);
  }
}
