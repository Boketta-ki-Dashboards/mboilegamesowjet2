import type { Militia } from '../enemies/militia';
import { FALL, TOPPLE, type ToppleDef, type TopplePlace } from '../world/topple';
import type { GameSession } from './session';

/** Umwerfbare Hindernisse im Spiel (Auftrag 0.17, §12). Zustand je Stueck: steht, liegt, geraeumt. */
export const LITTER = {
  /** Griffweite */ grab: 1.75,
  /** Hoerweite */ loud: 20,
  /** Gehtempo auf einem gefallenen Hindernis */ slow: 0.55,
  /** Getroffene taumeln so lange */ reel: [1.5, 2.1] as const,
  /** Umweg, den ein Gegner dafuer in Kauf nimmt: Sekunden mal Tempo */ pace: 4.6,
};
export const enum Lie {
  Stands,
  Fallen,
  Cleared,
}
export class Topples {
  readonly st: Lie[];
  /** Sekunden seit dem Umstossen; -1 = ruht */ readonly t: number[];
  /** Raeumt gerade jemand? Fortschritt 0..1 fuer die Darstellung */ readonly work: number[];
  constructor(
    private s: GameSession,
    saved: readonly number[] = [],
  ) {
    const L = this.list;
    this.st = L.map((_, i) => (saved[i] === 1 ? Lie.Fallen : saved[i] === 2 ? Lie.Cleared : Lie.Stands));
    this.t = L.map(() => -1);
    this.work = L.map(() => 0);
    // Die gebaute Stadt ueberlebt den Lauf: alles auf den Stand dieses Spielstands bringen
    L.forEach((_, i) => this.apply(i));
  }
  get list(): readonly TopplePlace[] {
    return this.s.level.b.topples;
  }
  def(i: number): ToppleDef {
    return TOPPLE[this.list[i].kind];
  }
  /** Lage eines Punktes im Rahmen des Hindernisses */
  local(i: number, x: number, z: number): { side: number; out: number } {
    const q = this.list[i],
      c = Math.cos(q.yaw),
      s = Math.sin(q.yaw),
      dx = x - q.x,
      dz = z - q.z;
    return { side: dx * c - dz * s, out: dx * s + dz * c };
  }
  /** Liegt der Punkt auf der Flaeche, die das Hindernis nach dem Fall bedeckt? */
  covers(i: number, x: number, y: number, z: number, m = 0): boolean {
    const q = this.list[i],
      T = TOPPLE[q.kind],
      v = this.local(i, x, z);
    return Math.abs(v.side) < T.w / 2 + 0.05 + m && v.out > T.d * 0.35 - m && v.out < q.reach + m && Math.abs(y - q.y) < 1;
  }
  private apply(i: number): void {
    const q = this.list[i],
      T = TOPPLE[q.kind],
      C = this.s.level.b.col,
      lies = this.st[i] === Lie.Fallen,
      up = this.st[i] === Lie.Stands || (this.st[i] === Lie.Cleared && T.how === 'shove'),
      F = C.floors[q.floor],
      mid = (T.d * 0.35 + q.reach) / 2;
    C.boxes[q.box].on = up;
    this.down = this.st.filter((v) => v === Lie.Fallen).length;
    F.h0 = F.h1 = lies ? q.y + T.step : Number.NaN;
    this.s.level.nav.weigh(
      q.x + Math.sin(q.yaw) * mid,
      q.y,
      q.z + Math.cos(q.yaw) * mid,
      T.w / 2 + 0.3,
      (q.reach - T.d * 0.35) / 2 + 0.3,
      q.yaw,
      lies ? 1 + (T.delay * LITTER.pace) / (T.w + 0.6) : 1,
    );
  }
  /** Steht jemand dort, wohin es fallen wuerde? Auf Mischa und Unbeteiligte kippt man nichts. */
  busy(i: number): boolean {
    const s = this.s;
    return (
      (!s.friend.dead && this.covers(i, s.friend.x, s.friend.y, s.friend.z, 0.2)) ||
      s.civ.list.some((c) => c.role !== 'shade' && this.covers(i, c.x, c.y, c.z, 0.2))
    );
  }
  /** Naechstes Hindernis in Griffweite, das noch steht */
  aim(): number {
    const p = this.s.player;
    let b = -1,
      bd = LITTER.grab;
    for (let i = 0; i < this.list.length; i++) {
      const q = this.list[i];
      if (this.st[i] !== Lie.Stands || this.t[i] >= 0 || Math.abs(q.y - p.y) > 0.9 || Math.abs(q.x - p.x) > 3 || Math.abs(q.z - p.z) > 3)
        continue;
      const T = TOPPLE[q.kind],
        v = this.local(i, p.x, p.z),
        d = Math.hypot(Math.max(0, Math.abs(v.side) - T.w / 2), Math.max(0, v.out - T.d));
      if (v.out > 0 && d < bd) [b, bd] = [i, d];
    }
    return b;
  }
  /** Umstossen. Der Spieler drueckt sich dabei zur Seite weg, am liebsten fort von seinem Verfolger. */
  push(i: number): boolean {
    if (this.st[i] !== Lie.Stands || this.t[i] >= 0 || this.busy(i)) return false;
    const s = this.s,
      p = s.player,
      q = this.list[i],
      T = TOPPLE[q.kind],
      v = this.local(i, p.x, p.z),
      E = s.foes.filter((e) => e.visible && e.dangerous).sort((a, b) => a.dist(p) - b.dist(p))[0],
      look = -Math.sin(p.yaw) * Math.cos(q.yaw) + Math.cos(p.yaw) * Math.sin(q.yaw);
    let e = Math.abs(v.side) > T.w / 2 - 0.1 ? Math.sign(v.side) : Math.sign(look || 1);
    if (E && E.dist(p) < 14) e = -Math.sign(this.local(i, E.x, E.z).side || -e);
    this.t[i] = 0;
    this.side = { i, to: e * (T.w / 2 + 0.55) };
    s.level.b.col.boxes[q.box].on = false;
    this.emit('go', i);
    return true;
  }
  private side: { i: number; to: number } | null = null;
  /** Gerade dabei, etwas umzustossen (Haende, Kamera) */
  get pushing(): number {
    return this.side ? Math.min(1, this.t[this.side.i] / FALL) : 0;
  }
  private emit(e: 'go' | 'land' | 'hit' | 'heave' | 'clear', i: number): void {
    const q = this.list[i],
      o = TOPPLE[q.kind].d / 2 + (e === 'go' ? 0 : 0.8);
    this.s.bus.emit('topple', { e, id: i, kind: q.kind, x: q.x + Math.sin(q.yaw) * o, y: q.y + 0.6, z: q.z + Math.cos(q.yaw) * o });
  }
  update(dt: number): void {
    const s = this.s,
      p = s.player;
    for (let i = 0; i < this.t.length; i++) {
      if (this.t[i] < 0) continue;
      const was = this.t[i];
      this.t[i] += dt;
      if (this.side?.i === i) {
        const q = this.list[i],
          v = this.local(i, p.x, p.z),
          left = this.side.to - v.side,
          go = Math.sign(left) * Math.min(Math.abs(left), 2.6 * dt);
        if (v.out < q.reach + 0.3 && Math.sign(this.side.to) * v.side < Math.abs(this.side.to)) {
          const r = s.level.b.col.resolve(p.x + Math.cos(q.yaw) * go, p.z - Math.sin(q.yaw) * go, 0.3, p.y);
          p.x = r.x;
          p.z = r.z;
        }
      }
      if (was < FALL && this.t[i] >= FALL) this.land(i);
      if (this.t[i] > 1.4) {
        this.t[i] = -1;
        if (this.side?.i === i) this.side = null;
      }
    }
  }
  private land(i: number): void {
    const s = this.s,
      q = this.list[i];
    this.st[i] = Lie.Fallen;
    this.side = null;
    this.apply(i);
    for (const E of s.foes) {
      if (!E.visible || !E.stunnable || !this.covers(i, E.x, E.y, E.z, 0.25)) {
        // Der Weg hat sich geaendert: neu planen
        E.reroute();
        continue;
      }
      const v = this.local(i, E.x, E.z),
        out = q.yaw + (v.side < 0 ? -1 : 1) * (Math.PI / 2);
      E.topple(out, LITTER.reel[0] + s.rng() * (LITTER.reel[1] - LITTER.reel[0]), 'stagger', {
        x: s.player.x,
        y: s.player.y,
        z: s.player.z,
      });
      this.emit('hit', i);
    }
    s.clatter(q.x, q.y, q.z, LITTER.loud);
    this.emit('land', i);
  }
  get any(): boolean {
    return this.down > 0;
  }
  /** Zahl der liegenden Hindernisse: ohne eines kostet die Abfrage nichts */ private down = 0;
  lies(i: number): boolean {
    return this.st[i] === Lie.Fallen;
  }
  middle(i: number): { x: number; z: number } {
    const q = this.list[i],
      m = (TOPPLE[q.kind].d * 0.35 + q.reach) / 2;
    return { x: q.x + Math.sin(q.yaw) * m, z: q.z + Math.cos(q.yaw) * m };
  }
  taken(i: number, who: Militia): boolean {
    return this.s.foes.some((E) => E !== who && E.heave?.id === i);
  }
  /** Liegt voraus etwas im Weg? Nummer oder -1 */
  ahead(x: number, y: number, z: number, dx: number, dz: number): number {
    const l = Math.hypot(dx, dz) || 1,
      r = Math.min(l, 0.5);
    for (let i = 0; i < this.st.length; i++)
      if (this.st[i] === Lie.Fallen && (this.covers(i, x + (dx / l) * r, y, z + (dz / l) * r, 0.05) || this.covers(i, x, y, z))) return i;
    return -1;
  }
  /** Wie lange braucht er, und wie? */
  cost(i: number): { sec: number; how: 'smash' | 'shove' } {
    const T = this.def(i);
    return { sec: T.delay, how: T.how };
  }
  heave(i: number, k: number): void {
    if (this.work[i] === 0 && k > 0) this.emit('heave', i);
    this.work[i] = k;
  }
  /** Geraeumt: zerschlagen oder zurueck an die Wand gewuchtet. Der Gang ist wieder frei, das Hindernis verbraucht. */
  clear(i: number): void {
    if (this.st[i] !== Lie.Fallen) return;
    this.st[i] = Lie.Cleared;
    this.work[i] = 0;
    this.apply(i);
    this.emit('clear', i);
    for (const E of this.s.foes) E.reroute();
  }
  /** Tempo an dieser Stelle */
  drag(x: number, y: number, z: number): number {
    if (!this.down) return 1;
    for (let i = 0; i < this.st.length; i++) if (this.st[i] === Lie.Fallen && this.covers(i, x, y - 0.3, z, 0.1)) return LITTER.slow;
    return 1;
  }
  pack(): number[] {
    return [...this.st];
  }
}
