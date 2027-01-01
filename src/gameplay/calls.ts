import { clamp } from '../engine/math';
import type { Home } from '../world/homes';
import type { Civilian } from './civilians';
import type { GameSession } from './session';

/**
 * Telefone in Wohnungen (0.17, Auftrag §9). Wer die Miliz rufen will, muss wirklich hingehen, abheben, waehlen und sprechen. Bis der
 * letzte Satz gesagt ist, laesst sich jeder Schritt verhindern.
 */
export const CALL = {
  /** Sekunden, die er zum Telefon hinuebersieht, bevor er geht */ eye: 1.4,
  lift: 0.9,
  dial: 4.6,
  /** Abstand der Waehlscheibengeraeusche */ tick: 0.92,
  speak: 2.6,
  pace: 1.35,
  /** Halten zum Zerstoeren */ rip: 1.1,
  /** Hoerweite des Zerstoerens und eines Hilferufs */ loud: 13,
  shout: 22,
  /** Laenger sucht er keinen Weg */ lost: 9,
};
export type CallStep = 'eye' | 'go' | 'lift' | 'dial' | 'speak';
export interface Phone {
  id: number;
  home: Home;
  x: number;
  y: number;
  z: number;
  yaw: number;
}
export interface Calling {
  /** Apparat, zu dem er geht */ phone: number;
  st: CallStep;
  t: number;
  tick: number;
  /** Aufstehen: freier Platz neben dem Moebel, danach erst der Weg */ up?: { x: number; z: number } | null;
  /** So lange darf der Weg dauern */ max?: number;
}
export class Calls {
  readonly phones: readonly Phone[];
  readonly broken = new Set<number>();
  constructor(
    private s: GameSession,
    homes: readonly Home[],
    broken: readonly number[] = [],
  ) {
    this.phones = homes
      .flatMap((home) => home.things.filter((q) => q.k === 'phone').map((q) => ({ home, x: q.x, y: q.y, z: q.z, yaw: q.yaw })))
      .map((q, id) => ({ id, ...q }));
    for (const i of broken) if (i < this.phones.length) this.broken.add(i);
  }
  /** Heiler Apparat dieser Wohnung; sonst -1 */
  of(home: Home): number {
    return this.phones.find((q) => q.home === home && !this.broken.has(q.id))?.id ?? -1;
  }
  /** Der naechste heile Apparat im selben Haus, in den man zu Fuss kommt */
  next(home: Home, from: { x: number; y: number; z: number }): number {
    const C = this.phones
      .filter((q) => q.home !== home && q.home.lot === home.lot && !this.broken.has(q.id) && !this.s.homes.shut(q.home.door))
      .sort(
        (a, b) =>
          Math.hypot(a.x - from.x, a.z - from.z) +
          Math.abs(a.y - from.y) * 2 -
          Math.hypot(b.x - from.x, b.z - from.z) -
          Math.abs(b.y - from.y) * 2,
      );
    return C[0]?.id ?? -1;
  }
  front(i: number, d = 0.55): { x: number; y: number; z: number } {
    const q = this.phones[i];
    return { x: q.x + Math.sin(q.yaw) * d, y: q.home.y + 0.05, z: q.z + Math.cos(q.yaw) * d };
  }
  /** Apparat, der gerade abgehoben ist (Darstellung) */
  lifted(i: number): boolean {
    return this.s.homes.folk.some((T) => T.calling?.phone === i && ['lift', 'dial', 'speak'].includes(T.calling.st));
  }
  /** Sucht neben dem Sitzplatz eine freie Stelle, von der aus ein Weg zum Apparat fuehrt. */
  private rise(C: Calling, c: Civilian, at: { x: number; y: number; z: number }): boolean {
    const N = this.s.level.nav,
      z = this.s.level.b.col.ground(c.x, c.z, c.y + 0.3).zone,
      P: { i: number; d: number }[] = [];
    for (let i = 0; i < N.size; i++) {
      const d = Math.hypot(N.x[i] - c.x, N.z[i] - c.z);
      if (d < 2.6 && Math.abs(N.y[i] - c.y) < 0.4 && (N.zone[i] === z || d < 0.6)) P.push({ i, d });
    }
    P.sort((a, b) => a.d - b.d);
    const x0 = c.x,
      z0 = c.z;
    for (const { i } of P.slice(0, 8)) {
      c.x = N.x[i];
      c.z = N.z[i];
      const ok = this.s.civ.send(c, at, true);
      c.x = x0;
      c.z = z0;
      if (!ok) continue;
      let len = 0;
      for (let k = 1; k < c.path.length; k++) len += Math.hypot(c.path[k].x - c.path[k - 1].x, c.path[k].z - c.path[k - 1].z);
      C.up = { x: N.x[i], z: N.z[i] };
      C.max = CALL.lost + len / (CALL.pace * 0.75);
      return true;
    }
    return false;
  }
  begin(phone: number): Calling {
    return { phone, st: 'eye', t: 0, tick: 0 };
  }
  /** Ein Schritt. 'done' = die Meldung ist draussen, 'cut' = der Apparat ist zerstoert, 'lost' = er kommt nicht hin. */
  step(C: Calling, c: Civilian, dt: number): 'go' | 'done' | 'cut' | 'lost' | 'speak' | 'tick' | 'lift' {
    const q = this.phones[C.phone],
      s = this.s,
      at = this.front(C.phone);
    if (this.broken.has(C.phone)) return 'cut';
    C.t += dt;
    const turn = (x: number, z: number, k: number): void => {
      const a = Math.atan2(x - c.x, z - c.z);
      c.yaw += Math.atan2(Math.sin(a - c.yaw), Math.cos(a - c.yaw)) * (1 - Math.exp(-k * dt));
    };
    const near = Math.hypot(at.x - c.x, at.z - c.z);
    if (C.st === 'eye') {
      turn(q.x, q.z, 2.6);
      if (C.t < CALL.eye) return 'go';
      c.pose = 'stand';
      c.act = 'none';
      if (near > 0.7 && !this.rise(C, c, at)) return 'lost';
      C.st = 'go';
      C.t = 0;
      return 'go';
    }
    if (C.st === 'go') {
      if (C.up) {
        // Aus dem Sessel, um den Tisch herum: ein, zwei Schritte ohne Anstossen
        const d = Math.hypot(C.up.x - c.x, C.up.z - c.z),
          k = Math.min(1, (1.3 * dt) / Math.max(d, 1e-3));
        turn(C.up.x, C.up.z, 7);
        c.pose = 'walk';
        c.speed = 1.1;
        c.walked += d * k;
        c.x += (C.up.x - c.x) * k;
        c.z += (C.up.z - c.z) * k;
        if (d < 0.06) C.up = null;
        return 'go';
      }
      c.pose = near > 0.5 ? 'walk' : 'stand';
      const there = near < 0.45 || s.civ.lead(c, dt, CALL.pace);
      if (!there && C.t < (C.max ?? CALL.lost)) return 'go';
      if (near > 1.5) return 'lost';
      c.speed = 0;
      c.pose = 'stand';
      C.st = 'lift';
      C.t = 0;
      s.civ.start(c, 'phone');
      return 'lift';
    }
    turn(q.x, q.z, 6);
    c.speed = 0;
    if (C.st === 'lift') {
      if (C.t > CALL.lift) {
        C.st = 'dial';
        C.t = C.tick = 0;
      }
      return 'go';
    }
    if (C.st === 'dial') {
      if (C.t > CALL.dial) {
        C.st = 'speak';
        C.t = 0;
        return 'speak';
      }
      if (C.t >= C.tick) {
        C.tick += CALL.tick;
        return 'tick';
      }
      return 'go';
    }
    return C.t > CALL.speak ? 'done' : 'go';
  }
  /** Fortschritt bis zur Meldung, 0..1 (Hinweise, Tests) */
  progress(C: Calling): number {
    const all = CALL.lift + CALL.dial + CALL.speak,
      b = { eye: 0, go: 0, lift: 0, dial: CALL.lift, speak: CALL.lift + CALL.dial }[C.st];
    return C.st === 'eye' || C.st === 'go' ? 0 : clamp((b + C.t) / all, 0, 1);
  }
}
