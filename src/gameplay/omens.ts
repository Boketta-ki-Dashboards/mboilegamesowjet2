import type { Civilian } from './civilians';
import type { NightDef } from './night';
import type { GameSession } from './session';

/**
 * Erscheinungen, die nur einer Stadt gehoeren (Prypjat und Kasan): Wer an einer Stelle vorbeikommt, sieht oder hoert einmal etwas,
 * das nicht sein kann. Nie waehrend einer Verfolgung, nie zweimal dasselbe, und wer hingeht, findet niemanden.
 */
export type Omen = NonNullable<NightDef['omens']>[number];
export class Omens {
  /** Bis zur naechsten Gelegenheit */ private wait = 70;
  readonly seen: string[] = [];
  private figure: { c: Civilian; t: number } | null = null;
  /** Sekunden, in denen das Licht der Erscheinung noch brennt */ glow = 0;
  constructor(
    private s: GameSession,
    private L: readonly Omen[],
    private dice: () => number,
  ) {}
  /** Ist die Gestalt gerade zu sehen? */
  get shown(): Civilian | null {
    return this.figure?.c ?? null;
  }
  update(dt: number, active: boolean): void {
    const p = this.s.player;
    this.glow = Math.max(0, this.glow - dt);
    if (this.figure) {
      const f = this.figure,
        d = Math.hypot(p.x - f.c.x, p.z - f.c.z);
      f.t -= dt;
      if (f.t <= 0 || d < 11) {
        this.s.civ.remove(f.c);
        this.figure = null;
        if (d < 11) this.sfx('gh_gone', p.x, p.y, p.z, 0.4);
      }
      return;
    }
    if (!active || this.s.enemy.dangerous) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    const ok = this.L.filter((o) => !this.seen.includes(o.id) && Math.hypot(o.near[0] - p.x, o.near[1] - p.z) < o.near[2]);
    if (!ok.length) {
      this.wait = 4;
      return;
    }
    this.show(ok[Math.floor(this.dice() * ok.length)]);
  }
  show(o: Omen): void {
    this.seen.push(o.id);
    this.wait = 80 + this.dice() * 60;
    if (o.figure) {
      const [x, z, yaw] = o.figure,
        y = o.y ?? this.s.level.b.col.ground(x, z, 1).y,
        c = this.s.civ.shade(o.kind ?? 'man', { x, y, z });
      Object.assign(c, { x, y, z, yaw });
      this.figure = { c, t: 9 };
    }
    if (o.glow) this.glow = 7;
    if (o.sound) this.sfx(o.sound, o.at[0], o.at[2], o.at[1], 1.2, o.cue ?? '');
  }
  private sfx(id: string, x: number, y: number, z: number, v: number, cue = ''): void {
    this.s.bus.emit('rule', { k: 'act', id, x, y, z, gain: v, cue });
  }
}
