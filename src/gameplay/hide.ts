import { angDiff } from '../engine/math';
import { isState } from './cast';
import type { Civilian } from './civilians';
import type { Agent } from './bureau';
import type { GameSession } from './session';

/** So lange weiss ein Zeuge noch, welcher Schrank es war. */
export const RECALL = 40;
/** Reichweite, in der er einen Beamten anspricht */ const CALL = 13;
interface Memory {
  c: Civilian;
  /** Nummer des Schranks, den er wirklich gesehen hat */ id: number;
  t: number;
  told: boolean;
  /** Hat er die Fuehrung ueber diese Figur uebernommen? */ mine: boolean;
}
/**
 * Wer sah den Einstieg? Beobachter merken sich genau einen Schrank, bleiben in der Naehe und verraten ihn erst, wenn ein Beamter
 * in Rufweite steht. Wer spaeter kommt, weiss nichts. Es uebernimmt immer nur einer die Suche.
 */
export class HideWatch {
  mem: Memory[] = [];
  /** Ein Ermittler oeffnet selbst */ pry: { a: Agent; id: number; t: number; at: boolean } | null = null;
  constructor(private s: GameSession) {}
  /** Vor dem Schliessen der Tuer aufrufen: jetzt ist der Spieler noch zu sehen. */
  entry(id: number): Civilian[] {
    const s = this.s,
      l = s.level.b.lockers[id],
      fx = l.x + Math.sin(l.yaw) * 0.7,
      fz = l.z + Math.cos(l.yaw) * 0.7,
      out: Civilian[] = [];
    this.clear();
    for (const c of s.civ.list) {
      if (!c.persona || c.flee || c.role === 'actor') continue;
      if (!s.bureau.sees(c, 17)) continue;
      // Freie Sicht auf die Schranktuer selbst, nicht nur auf den Menschen davor
      if (!s.level.b.col.los(c.x, c.y + 1.55, c.z, fx, l.y + 1.2, fz)) continue;
      out.push(c);
      // Waehrend einer Jagd zeigen auch Buerger auf das Versteck, die der Miliz helfen wollen
      if (!isState(c.persona.duty) && c.trait !== 'report' && !(s.danger && ['help', 'block', 'fight'].includes(s.folk.stance(c))))
        continue;
      const mine = !c.ctl;
      if (mine) c.ctl = true;
      this.mem.push({ c, id, t: 0, told: false, mine });
    }
    return out;
  }
  private free(m: Memory): void {
    if (m.mine) m.c.ctl = false;
    if (m.c.act === 'cry') m.c.act = 'none';
  }
  clear(): void {
    for (const m of this.mem) this.free(m);
    this.mem = [];
  }
  get busy(): boolean {
    return !!this.pry || this.s.foes.some((E) => E.state === 'LOCKER_INVESTIGATE' || E.state === 'CAPTURE');
  }
  update(dt: number): void {
    const s = this.s;
    if (this.pry) this.opening(dt);
    for (const m of [...this.mem]) {
      m.t += dt;
      const c = m.c,
        l = s.level.b.lockers[m.id];
      if (m.t > RECALL || !s.civ.list.includes(c) || c.flee || (m.told && m.t > 4)) {
        this.free(m);
        this.mem = this.mem.filter((q) => q !== m);
        continue;
      }
      if (m.mine) {
        // Er bleibt stehen und schaut immer wieder hin
        c.speed *= Math.exp(-8 * dt);
        const E = s.enemy,
          to = m.told || Math.sin(m.t * 0.7) > -0.4 ? l : E.visible ? E : l;
        c.yaw += angDiff(c.yaw, Math.atan2(to.x - c.x, to.z - c.z)) * (1 - Math.exp(-4 * dt));
      }
      if (m.told || this.busy || m.t < 0.8) continue;
      const E = s.foes.find(
        (q) =>
          q.visible &&
          !q.over &&
          ['PATROL', 'SEARCH', 'FOLLOW', 'AMBUSH', 'WATCH'].includes(q.state) &&
          Math.hypot(q.x - c.x, q.z - c.z) < CALL &&
          Math.abs(q.y - c.y) < 2.5 &&
          s.level.b.col.los(c.x, c.y + 1.6, c.z, q.x, q.y + 1.6, q.z),
      );
      if (E) {
        m.told = true;
        m.t = 0;
        c.act = 'cry';
        c.actT = 0;
        c.at = { x: l.x, z: l.z };
        s.speak('NEU_03', 'civ', c);
        s.bus.emit('hint', { key: 'hint.betrayed', dur: 3 });
        E.tip(m.id);
        continue;
      }
      // Ein Ermittler braucht keine Miliz: er geht selbst hin
      const a = s.bureau.agents.find((q) => q.c === c);
      if (a && m.t > 2.5 && !s.arbiter.now && !s.foes.some((q) => q.dangerous)) {
        this.pry = { a, id: m.id, t: 0, at: false };
        a.st = 'pry';
        a.t = 0;
        this.mem = this.mem.filter((q) => q !== m);
      }
    }
  }
  private opening(dt: number): void {
    const s = this.s,
      P = this.pry!,
      { c } = P.a,
      l = s.level.b.lockers[P.id],
      fx = l.x + Math.sin(l.yaw) * 0.9,
      fz = l.z + Math.cos(l.yaw) * 0.9,
      d = Math.hypot(c.x - fx, c.z - fz),
      stop = (): void => {
        this.pry = null;
        P.a.st = 'watch';
        P.a.t = 0;
      };
    P.t += dt;
    if (P.a.st !== 'pry' || !s.civ.list.includes(c) || s.foes.some((E) => E.dangerous) || P.t > 26) {
      stop();
      return;
    }
    if (!P.at) {
      // Ist der Spieler schon draussen und in Sicht, gilt wieder das gewoehnliche Verhalten
      if (s.hidden < 0 && s.bureau.sees(c, 14)) {
        stop();
        return;
      }
      if (d > 0.55 && P.t < 18) {
        if (Math.floor(P.t / 0.8) !== Math.floor((P.t - dt) / 0.8) || P.t <= dt) s.civ.send(c, { x: fx, y: l.y, z: fz });
        s.civ.lead(c, dt, 1.75);
        return;
      }
      if (d > 1.3 || Math.abs(c.y - l.y) > 1) {
        stop();
        return;
      }
      P.at = true;
      P.t = 0;
      s.bus.emit('enemy', { e: 'quiet', x: c.x, y: c.y, z: c.z });
    }
    c.speed = 0;
    c.yaw += angDiff(c.yaw, l.yaw + Math.PI) * (1 - Math.exp(-9 * dt));
    if (P.t > 0.7 && P.t - dt <= 0.7) s.bus.emit('enemy', { e: 'handle', x: c.x, y: c.y, z: c.z });
    if (P.t < 1.5) return;
    this.pry = null;
    s.peek = { id: P.id, t: 1.6 };
    if (s.hidden === P.id && s.arbiter.can('grab')) {
      s.dragOut();
      s.bureau.seize(P.a);
    } else stopEmpty(s, P.a);
  }
}
function stopEmpty(s: GameSession, a: Agent): void {
  s.bus.emit('enemy', { e: 'empty', x: a.c.x, y: a.c.y, z: a.c.z });
  a.st = 'watch';
  a.t = 0;
}
