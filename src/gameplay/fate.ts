import { rng } from '../engine/math';
import type { Militia } from '../enemies/militia';
import type { GameSession } from './session';

/**
 * Mischas seltenes Schicksal (0.14). Es droht nur in sehr langen Laeufen, hoechstens einmal, mit Vorwarnung und immer mit einer
 * erreichbaren Rettung. Zeitablauf allein toetet niemanden.
 */
export const FATE = {
  /** Anteil der langen Laeufe, in denen es ueberhaupt droht */ chance: 0.12,
  /** frueheste aktive Spielzeit in Sekunden */ floor: 720,
  /** und mindestens das Anderthalbfache der typischen Dauer dieser Stadt */ factor: 1.5,
  /** ab Fortschritt */ from: 7,
  /** Ruf und Armzeichen, bevor er losgeht */ warn: 3.2,
  /** so lange muss er Mischa ununterbrochen halten */ hold: 3.4,
};
/** Typische Dauer eines geglueckten Laufs auf Standard in Sekunden: Median des Testspielers aus docs/messungen mal 1,5. */
export const TYPICAL: Record<number, number> = {
  1: 660,
  2: 515,
  3: 540,
  4: 435,
  5: 520,
  6: 435,
  7: 560,
  8: 450,
  9: 600,
  10: 560,
  11: 540,
  12: 540,
  13: 540,
  14: 600,
  15: 540,
  16: 600,
  17: 620,
  18: 600,
  19: 560,
  20: 620,
  21: 1100,
};
export type FateStage = 'idle' | 'warn' | 'press';
export class Fate {
  st: FateStage = 'idle';
  t = 0;
  foe: Militia | null = null;
  /** 0 nichts, 1 gerettet, 2 tot */ done: 0 | 1 | 2;
  /** aktive Sekunden; Stillstand, Menues und Szenen zaehlen nicht */ active: number;
  readonly chosen: boolean;
  private hidT = 0;
  private spread = 0;
  constructor(
    private s: GameSession,
    seed: number,
    saved: { fate: number; active: number },
    private o: { off?: boolean; force?: boolean } = {},
  ) {
    this.done = saved.fate === 2 ? 2 : saved.fate === 1 ? 1 : 0;
    this.active = saved.active;
    this.chosen = !!o.force || rng((seed ^ 0x66d1f3) >>> 0)() < FATE.chance;
  }
  get threshold(): number {
    return this.o.force ? 0 : Math.max(FATE.floor, FATE.factor * (TYPICAL[this.s.level.def.num] ?? 540));
  }
  /** Fuer Anzeige und Griff: droht gerade etwas? */
  get danger(): boolean {
    return this.st !== 'idle';
  }
  update(dt: number): void {
    const s = this.s,
      p = s.player,
      F = s.friend;
    if (p.speed > 0.4 || s.foes.some((E) => E.dangerous)) this.active += dt;
    if (F.dead) {
      this.rumour(dt);
      return;
    }
    if (this.done || this.o.off || !this.chosen) return;
    if (this.st === 'idle') {
      if (s.stage < FATE.from || this.active < this.threshold || !this.fair()) return;
      const E = s.foes.find((q) => this.sees(q));
      if (!E) return;
      this.foe = E;
      this.st = 'warn';
      this.t = this.hidT = 0;
      E.prey = { x: F.x, y: F.y, z: F.z, hold: 0, wait: FATE.warn };
      F.scared = true;
      s.speak('NEU_09', 'friend', F);
      s.bus.emit('notice', { key: 'fate.warn', dur: 6 });
      return;
    }
    const E = this.foe!;
    this.t += dt;
    // Jede Ablenkung hat ihm das Ziel genommen: Blitz, Laerm, der Spieler selbst oder Mischas Deckung
    if (!E.prey) {
      this.saved();
      return;
    }
    Object.assign(E.prey, { x: F.x, y: F.y, z: F.z });
    this.hidT = F.inside || !this.sees(E, 20) ? this.hidT + dt : 0;
    if (this.hidT > 1.6 || this.t > 30 || F.dist(p) > 45) {
      E.prey = null;
      E.lose(F);
      this.saved();
      return;
    }
    if (this.st === 'warn' && this.t > FATE.warn) this.st = 'press';
    if (this.st === 'press' && E.prey.hold >= FATE.hold) this.dies();
  }
  /** Nur mit echter Rettungschance: Spieler nah, handlungsfaehig, gleiche Ebene, kein anderes Ereignis. */
  private fair(): boolean {
    const s = this.s,
      F = s.friend,
      p = s.player;
    return (
      s.state === 'playing' &&
      !F.inside &&
      !F.over &&
      !F.ride &&
      !s.leap &&
      !s.goal?.riding &&
      s.hidden < 0 &&
      !s.bureau.pinned &&
      s.daze <= 0 &&
      !s.arbiter.now &&
      F.dist(p) < 24 &&
      Math.abs(F.y - p.y) < 2 &&
      s.level.nav.distance(p.x, p.y, p.z, F.x, F.y, F.z) < 34
    );
  }
  private sees(E: Militia, r = 14): boolean {
    const F = this.s.friend,
      d = E.dist(F);
    if (!E.visible || E.closed || E.over || d > r || Math.abs(E.y - F.y) > 1.6) return false;
    if (this.st === 'idle' && (d < 4 || !['PATROL', 'SEARCH', 'WATCH', 'FOLLOW'].includes(E.state))) return false;
    return this.s.level.b.col.los(E.x, E.y + 1.6, E.z, F.x, F.y + 1.4, F.z);
  }
  /** Wegziehen im Nahbereich: kostet nichts, lenkt den Beamten aber auf den Spieler. */
  pull(): boolean {
    const E = this.foe;
    if (this.st === 'idle' || !E?.prey) return false;
    E.prey = null;
    E.grace = Math.max(E.grace, 1.1);
    E.hunts(this.s.player);
    this.saved();
    return true;
  }
  private saved(): void {
    const F = this.s.friend;
    this.st = 'idle';
    this.done = 1;
    this.foe = null;
    F.scared = false;
    F.command(1);
    this.s.bus.emit('notice', { key: 'fate.saved', dur: 4 });
  }
  private dies(): void {
    const s = this.s,
      F = s.friend,
      E = this.foe!;
    this.st = 'idle';
    this.done = 2;
    this.foe = null;
    E.prey = null;
    E.grace = Math.max(E.grace, 5);
    E.lose(F);
    F.die();
    this.bonus();
    // Nur wer es gesehen hat, weiss davon
    for (const c of s.civ.list)
      if (c.persona && Math.hypot(c.x - F.x, c.z - F.z) < 22 && s.level.b.col.los(c.x, c.y + 1.5, c.z, F.x, F.y + 1, F.z))
        c.persona.heard = true;
    s.bus.emit('fate', { x: F.x, y: F.y, z: F.z });
    s.bus.emit('notice', { key: 'fate.dead', dur: 7 });
  }
  /** Einmalig zehn Prozent mehr Ausdauer; der Fuellstand ist ein Anteil und bleibt deshalb gleich. */
  bonus(): void {
    this.s.player.staminaMul *= 1.1;
  }
  /** Wer spaeter am Ort vorbeikommt oder davon erzaehlt bekommt, weiss es auch. */
  private rumour(dt: number): void {
    this.spread += dt;
    if (this.spread < 4) return;
    this.spread = 0;
    const s = this.s,
      F = s.friend,
      L = s.civ.list.filter((c) => c.persona && !c.flee);
    for (const c of L)
      if (
        !c.persona!.heard &&
        (Math.hypot(c.x - F.x, c.z - F.z) < 7 || L.some((q) => q.persona!.heard && q !== c && Math.hypot(q.x - c.x, q.z - c.z) < 2.6))
      )
        c.persona!.heard = true;
  }
}
