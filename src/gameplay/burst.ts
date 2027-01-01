import type { Militia } from '../enemies/militia';
import type { LockerDef } from '../world/builder';
import type { Civilian } from './civilians';
import type { GameSession } from './session';

/**
 * Schrankausbruch (Auftrag 0.17, §11): Umschalt + E, wenn jemand unmittelbar vor der Tuer steht. Die Tuer trifft nur, wer wirklich
 * in ihrem Schwenkbereich steht. Zu frueh ist laut und hilft nicht. Je Schrank gelingt es einmal im Lauf, danach haengt die Tuer.
 */
export const BURST = {
  /** Schwenkbereich: halbe Breite, von, bis (vor der Schrankmitte) */ half: 0.86,
  from: 0.25,
  to: 1.55,
  /** Ab hier erscheint der Hinweis */ near: 3.4,
  /** Dauer am Boden samt Aufrichten */ down: [2.5, 3.5] as const,
  /** Hoerweite */ loud: 19,
  miss: 15,
  /** So schnell ist er draussen (Sekunden) */ out: 0.28,
  /** Anlauf nach dem Sprung (m/s) */ rush: 4.4,
};
const local = (l: LockerDef, x: number, z: number): { side: number; front: number } => {
  const dx = x - l.x,
    dz = z - l.z,
    s = Math.sin(l.yaw),
    c = Math.cos(l.yaw);
  return { side: dx * c - dz * s, front: dx * s + dz * c };
};
export class Bursts {
  /** Schraenke, deren Tuer schon ausgehaengt ist */ readonly used = new Set<number>();
  /** Laufender Ausbruch: Schrank, Treffer */ going: { id: number; hit: boolean } | null = null;
  constructor(
    private s: GameSession,
    used: readonly number[] = [],
  ) {
    for (const i of used) if (i < s.level.b.lockers.length) this.used.add(i);
  }
  /** Steht dieser Mensch im Schwenkbereich der Tuer, ohne Wand dazwischen? */
  swings(l: LockerDef, q: { x: number; y: number; z: number }): boolean {
    const v = local(l, q.x, q.z);
    if (Math.abs(v.side) > BURST.half || v.front < BURST.from || v.front > BURST.to || Math.abs(q.y - l.y) > 0.8) return false;
    const fx = l.x + Math.sin(l.yaw) * 0.42,
      fz = l.z + Math.cos(l.yaw) * 0.42;
    return this.s.level.b.col.los(fx, l.y + 1.1, fz, q.x, l.y + 1.1, q.z, 'locker' + l.id);
  }
  private get foes(): Militia[] {
    return this.s.foes.filter((E) => E.visible && !E.over && E.state !== 'STUNNED' && E.state !== 'CAPTURE');
  }
  private agents(l: LockerDef, r: number): Civilian[] {
    return this.s.bureau.agents
      .map((a) => a.c)
      .filter((c) => c.act !== 'down' && Math.hypot(c.x - l.x, c.z - l.z) < r && Math.abs(c.y - l.y) < 1);
  }
  /** Darf er ueberhaupt? Nicht waehrend eines Geistes, einer Fangszene oder beim Ein- und Aussteigen. */
  get able(): boolean {
    const s = this.s;
    return (
      s.hidden >= 0 &&
      s.lockerPhase === 'in' &&
      s.state === 'playing' &&
      !this.used.has(s.hidden) &&
      !s.spirits.closet &&
      !s.ghosting &&
      s.daze <= 0
    );
  }
  /** Hinweis: null = nichts davor, false = nah, aber noch nicht im Schwenkbereich, true = jetzt */
  get chance(): boolean | null {
    if (!this.able) return null;
    const l = this.s.level.b.lockers[this.s.hidden],
      N = [...this.foes, ...this.agents(l, BURST.near)].filter((q) => {
        const v = local(l, q.x, q.z);
        return v.front > 0 && Math.hypot(v.side, v.front) < BURST.near && Math.abs(q.y - l.y) < 1;
      });
    return N.length ? N.some((q) => this.swings(l, q)) : null;
  }
  /** Ausfuehren. false = geht hier nicht, dann steigt er gewoehnlich aus. */
  go(): boolean {
    if (!this.able) return false;
    const s = this.s,
      l = s.level.b.lockers[s.hidden],
      F = this.foes.filter((E) => this.swings(l, E)),
      A = this.agents(l, 2).filter((c) => this.swings(l, c)),
      hit = F.length + A.length > 0;
    // Wer nur so gegen die Tuer tritt, obwohl niemand in der Naehe ist, steigt eben laut aus
    this.going = { id: l.id, hit };
    for (const E of F) {
      const sec = BURST.down[0] + s.rng() * (BURST.down[1] - BURST.down[0]),
        v = local(l, E.x, E.z);
      E.topple(l.yaw + v.side * 0.35, sec, 'fall', { x: l.x + Math.sin(l.yaw) * 0.9, y: l.y, z: l.z + Math.cos(l.yaw) * 0.9 });
      s.bureau.susp.add('breakout', s.time);
    }
    for (const c of A) s.folk.tumble(c, Math.sin(l.yaw), Math.cos(l.yaw), true);
    if (A.length) s.hide.pry = null;
    if (hit) this.used.add(l.id);
    s.clatter(l.x, l.y, l.z, hit ? BURST.loud : BURST.miss);
    s.bus.emit('burst', { id: l.id, hit, x: l.x + Math.sin(l.yaw) * 0.6, y: l.y + 1, z: l.z + Math.cos(l.yaw) * 0.6 });
    return true;
  }
}
