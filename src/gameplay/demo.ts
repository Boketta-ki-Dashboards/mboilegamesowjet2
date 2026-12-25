import type { BuiltLevel } from '../levels/types';
import type { Militia } from '../enemies/militia';
import type { CivKind, Civilian, Civilians } from './civilians';
import type { Pt2 } from './night';
import { clamp, damp, angDiff } from '../engine/math';

/**
 * Vorfuehrung: In den ersten Sekunden macht jemand die Regel der Stadt sichtbar vor. Bewohner und Beamter gehen wirkliche Wege;
 * es gibt keinen zweiten Beamten, keine Kamerafahrt und keinen Text. Mit dem ersten Fund endet sie und geht in den
 * normalen Ablauf ueber.
 */
export type DemoAct =
  /** kniet am letzten Abdruck */
  | 'kneel'
  /** sieht sich um */
  | 'look'
  /** wendet sich jemandem zu und zeigt */
  | 'point'
  /** dreht ein Handrad oder schlaegt etwas an */
  | 'work'
  /** steht ausser Atem still */
  | 'stop'
  /** haelt sich fest, waehrend es dunkel ist */
  | 'brace'
  /** hebt einen Hoerer ab */
  | 'phone';
export type DemoFx = 'steam' | 'clank' | 'dark' | 'ring' | 'crowd' | 'whistle';
export interface Beat {
  /** Sekunden nach Beginn */ t: number;
  who: 'foe' | number;
  kind?: CivKind;
  path: ([number, number] | [number, number, number])[];
  speed?: number;
  act?: DemoAct;
  hold?: number;
  /** Blickpunkt waehrend der Handlung */ face?: Pt2;
  /** Wirkung bei Ankunft */ fx?: DemoFx;
}
export interface Demo {
  /** Mittelpunkt; die Vorfuehrung beginnt nur, wenn der Spieler in der Naehe ist */ at: Pt2;
  /** Sekunden nach Spielbeginn; `horn` wartet stattdessen auf das Signal */ wait: number | 'horn';
  beats: Beat[];
  /** Von hier aus verlaesst der Beamte die Szene */ away: Pt2;
}
export interface DemoHost {
  level: BuiltLevel;
  enemy: Militia;
  civ: Civilians;
  fx(kind: DemoFx, x: number, y: number, z: number): void;
  /** Abdruck eines Vorfuehrenden */ print(x: number, y: number, z: number, yaw: number, left: boolean): void;
  signal(): string;
}
interface Actor {
  c: Civilian;
  path: { x: number; y: number; z: number }[];
  i: number;
  speed: number;
  beat: Beat | null;
  hold: number;
  step: number;
  left: boolean;
}
export class DemoPlay {
  t = -1;
  done = false;
  /** Protokoll fuer Tests: welche Handlungen wirklich stattfanden */ readonly log: string[] = [];
  private actors = new Map<number, Actor>();
  private next = 0;
  private foe: Beat[] = [];
  private foeBusy = false;
  constructor(
    private h: DemoHost,
    readonly d: Demo,
  ) {
    this.d = { ...d, beats: [...d.beats].sort((a, b) => a.t - b.t) };
  }
  get active(): boolean {
    return this.t >= 0 && !this.done;
  }
  /** Mit dem ersten Fund wird aus der Vorfuehrung das Spiel: Vorfuehrende werden gewoehnliche Bewohner. */
  end(): void {
    if (this.done) return;
    this.done = true;
    for (const a of this.actors.values()) this.release(a);
    this.actors.clear();
  }
  private release(a: Actor): void {
    a.c.role = 'resident';
    a.c.path = [];
    a.c.i = 0;
    a.c.t = 2 + (a.c.id % 5);
    a.c.pose = 'stand';
    a.c.gesture = undefined;
  }
  private route(from: { x: number; y: number; z: number }, P: Beat['path']): { x: number; y: number; z: number }[] {
    const N = this.h.level.nav,
      b = this.h.level.b,
      out: { x: number; y: number; z: number }[] = [];
    let a = from;
    for (const q of P) {
      const y = q.length > 2 ? q[1] : b.baseH(q[0], q[q.length - 1]) + 0.2,
        w = N.path(a.x, a.y, a.z, q[0], y, q[q.length - 1], 120000);
      if (!w) continue;
      out.push(...w.slice(1).map((n) => ({ x: n.x, y: n.y, z: n.z })));
      a = out[out.length - 1] ?? a;
    }
    return out;
  }
  private place(q: Beat['path'][0]): { x: number; y: number; z: number } | null {
    const N = this.h.level.nav,
      k = N.nearest(q[0], q.length > 2 ? q[1] : this.h.level.b.baseH(q[0], q[q.length - 1]) + 0.2, q[q.length - 1], 3);
    return k < 0 ? null : { x: N.x[k], y: N.y[k], z: N.z[k] };
  }
  update(dt: number, time: number, p: { x: number; z: number }): void {
    if (this.done) return;
    const { d, h } = this;
    if (this.t < 0) {
      const ready = d.wait === 'horn' ? h.signal() === 'signal' || h.signal() === 'horn' : time >= d.wait;
      if (!ready || Math.hypot(p.x - d.at[0], p.z - d.at[1]) > 48) {
        // Zu spaet oder zu weit weg: dann erlebt der Spieler die Regel gleich selbst
        if (time > 60) this.done = true;
        return;
      }
      this.t = 0;
    }
    this.t += dt;
    while (this.next < d.beats.length && d.beats[this.next].t <= this.t) this.begin(d.beats[this.next++]);
    for (const a of this.actors.values()) this.act(a, dt);
    this.officer();
    if (this.next >= d.beats.length && !this.foeBusy && [...this.actors.values()].every((a) => !a.beat && a.i >= a.path.length)) {
      this.log.push('ende');
      this.end();
    }
  }
  private begin(b: Beat): void {
    if (b.who === 'foe') {
      this.foe.push(b);
      return;
    }
    let a = this.actors.get(b.who);
    const P = [...b.path];
    if (!a) {
      const s = this.place(P.shift()!);
      if (!s) return;
      const c = this.h.civ.actor(b.kind ?? 'man', s);
      a = { c, path: [], i: 0, speed: 1.3, beat: null, hold: 0, step: 0, left: false };
      this.actors.set(b.who, a);
    }
    a.path = this.route(a.c, P);
    a.i = 0;
    a.speed = b.speed ?? 1.3;
    a.beat = b;
    a.hold = b.hold ?? 0;
    a.c.gesture = undefined;
    if (a.path[0] && a.c.walked === 0) a.c.yaw = Math.atan2(a.path[0].x - a.c.x, a.path[0].z - a.c.z);
  }
  private fire(b: Beat, q: { x: number; y: number; z: number }): void {
    this.log.push(`${b.who === 'foe' ? 'beamter' : 'bewohner'}:${b.act ?? 'geht'}`);
    if (b.fx) {
      this.log.push('fx:' + b.fx);
      this.h.fx(b.fx, b.face?.[0] ?? q.x, q.y, b.face?.[1] ?? q.z);
    }
  }
  private act(a: Actor, dt: number): void {
    const c = a.c,
      col = this.h.level.b.col,
      w = a.path[a.i];
    if (!this.h.civ.list.includes(c)) {
      a.beat = null;
      a.i = a.path.length;
      return;
    }
    if (w) {
      const dx = w.x - c.x,
        dz = w.z - c.z,
        d = Math.hypot(dx, dz);
      if (d < 0.35) {
        a.i++;
        return;
      }
      const turn = angDiff(c.yaw, Math.atan2(dx, dz));
      c.yaw += turn * (1 - Math.exp(-6 * dt));
      c.lean = damp(c.lean, clamp(turn, -0.9, 0.9), 3, dt);
      c.speed = damp(c.speed, a.speed * (Math.abs(turn) > 1 ? 0.35 : 1), 5, dt);
      const s = Math.min(c.speed * dt, d),
        q = col.resolve(c.x + (dx / d) * s, c.z + (dz / d) * s, 0.24, c.y),
        g = col.ground(q.x, q.z, c.y);
      if (Math.abs(g.y - c.y) < 0.6) {
        const m = Math.hypot(q.x - c.x, q.z - c.z);
        c.walked += m;
        a.step += m;
        c.x = q.x;
        c.z = q.z;
        c.y = g.y;
      } else a.i = a.path.length;
      if (a.step > (c.speed > 2.4 ? 1.15 : 0.7)) {
        a.step = 0;
        a.left = !a.left;
        if (g.surface === 'snow') this.h.print(c.x, c.y, c.z, c.yaw + Math.PI, a.left);
      }
      return;
    }
    c.speed = damp(c.speed, 0, 8, dt);
    const b = a.beat;
    if (!b) return;
    if (a.hold === (b.hold ?? 0)) this.fire(b, c);
    c.gesture = b.act;
    if (b.face) c.yaw += angDiff(c.yaw, Math.atan2(b.face[0] - c.x, b.face[1] - c.z)) * (1 - Math.exp(-5 * dt));
    a.hold -= dt;
    if (a.hold <= 0) {
      a.beat = null;
      c.gesture = undefined;
    }
  }
  /** Der Beamte handelt ueber die Miliz selbst: er geht wirklich hin und verlaesst die Szene zu Fuss. */
  private officer(): void {
    const E = this.h.enemy;
    if (E.state === 'SHOW' && E.idle && this.foeBusy) {
      this.foeBusy = false;
      if (!this.foe.length && this.next >= this.d.beats.length) {
        const q = this.place(this.d.away);
        if (q) E.show([q], { speed: 1.55, leave: true });
      }
    }
    if (this.foeBusy || !this.foe.length) return;
    const b = this.foe.shift()!,
      P = [...b.path];
    if (E.state !== 'SHOW') {
      const s = this.place(P.shift()!);
      if (!s) return;
      E.appear(s, P.length ? P[0] : (b.face ?? this.d.at));
    }
    const way = P.map((q) => this.place(q)).filter((q) => q !== null);
    this.foeBusy = true;
    E.show(way, {
      speed: b.speed ?? 1.7,
      act: b.act,
      hold: b.hold ?? 0,
      face: b.face,
      then: () => this.fire(b, E),
    });
  }
}
