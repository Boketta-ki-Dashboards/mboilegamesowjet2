import type { L10n } from '../levels/types';
import { type Plan } from '../enemies/plan';
import type { GameSession } from './session';
import type { Agent, AgentState } from './bureau';
import type { Duty } from './cast';
import type { Civilian } from './civilians';

/** Bausteine der Spieltest-Szenen: Figuren aufstellen, Beamte wegschicken, vor Schraenke stellen. */
export const L = (de: string, en: string, ru: string): L10n => ({ de, en, ru }),
  // Der Beamte beginnt weit weg und bekommt erst spaeter einen Hinweis
  away = (s: GameSession, sec: number): void => {
    s.enemy.grace = sec;
  },
  /** Geist `d` Meter voraus, um `a` Bogenmass neben der Blickrichtung. */
  stand = (s: GameSession, d: number, a: number): void => {
    const p = s.player,
      w = p.yaw + a,
      G = s.ghost,
      x = p.x - Math.sin(w) * d,
      z = p.z - Math.cos(w) * d;
    s.clock.left = 0;
    away(s, 60);
    Object.assign(G, {
      x,
      z,
      y: s.level.b.col.ground(x, z, p.y + 0.8).y,
      yaw: Math.atan2(p.x - x, p.z - z),
      t: -1.2,
      state: 'STAND',
      gaze: 0,
    });
  },
  /** Spieler vor den Eingang des Verstecks, mit Blick hinein. */
  lurk = (s: GameSession, P: Plan | undefined, back: number): void => {
    if (!P) return;
    s.clock.left = 0;
    s.enemy.force(P);
    const N = s.level.nav,
      w = N.path(P.door.x, P.door.y, P.door.z, s.level.b.spawn.x, s.level.b.spawn.y, s.level.b.spawn.z, 200000) ?? [];
    let left = back,
      q = w[0],
      at = w[0];
    for (let i = 1; i < w.length && left > 0; i++) {
      const l = Math.hypot(w[i].x - w[i - 1].x, w[i].z - w[i - 1].z),
        u = Math.min(1, left / (l || 1));
      q = { ...w[i], x: w[i - 1].x + (w[i].x - w[i - 1].x) * u, z: w[i - 1].z + (w[i].z - w[i - 1].z) * u };
      // Blick in Laufrichtung: zum letzten Wegpunkt vor diesem
      at = w[i - 1];
      left -= l;
    }
    if (q) s.player.place(q.x, q.y, q.z, Math.atan2(-(at.x - q.x), -(at.z - q.z)));
  };
/** Bewohner mit bestimmter Rolle, `d` Meter voraus und `side` Meter nach rechts, dem Spieler zugewandt */
export const folk = (s: GameSession, duty: Duty, d: number, side = 0, ok: (kind: string) => boolean = () => true): Civilian => {
    const p = s.player,
      q = s.bureau.cast.take((k) => k.duty === duty && ok(k.kind)) ?? s.bureau.cast.take((k) => k.duty === duty)!,
      x = p.x - Math.sin(p.yaw) * d + Math.cos(p.yaw) * side,
      z = p.z - Math.cos(p.yaw) * d - Math.sin(p.yaw) * side,
      c = s.civ.agent(q, { x, y: p.y, z });
    q.curious = false;
    return Object.assign(c, {
      role: 'resident' as const,
      ctl: false,
      yaw: Math.atan2(p.x - c.x, p.z - c.z),
      t: 60,
      pose: 'stand' as const,
      trait: 'quiet' as const,
    });
  },
  man = (s: GameSession, st: AgentState, d: number, side = 0): Agent => {
    const p = s.player,
      a = s.bureau.recruit(
        { x: p.x - Math.sin(p.yaw) * d + Math.cos(p.yaw) * side, y: p.y, z: p.z - Math.cos(p.yaw) * d - Math.sin(p.yaw) * side },
        st,
        null,
      );
    a.c.yaw = Math.atan2(p.x - a.c.x, p.z - a.c.z);
    return a;
  },
  told = (s: GameSession, slot: 'reason' | 'home' | 'job', value: string): void => {
    s.bureau.claims.list.push({ slot, value, t: 0, ears: [1], file: true });
  };
/** Vor den Schrank nahe (x, z) stellen, Gesicht zur Tuer; der Beamte kommt nach `sec` Sekunden aus `far` Metern. */
export const closetAt = (
  s: GameSession,
  x: number,
  z: number,
  far: number,
  sec: number,
): { id: number; at: (d: number, side?: number) => { x: number; y: number; z: number } } => {
  const N = s.level.nav,
    l = [...s.level.b.lockers].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0],
    at = (d: number, side = 0): { x: number; y: number; z: number } => {
      const px = l.x + Math.sin(l.yaw) * d + Math.cos(l.yaw) * side,
        pz = l.z + Math.cos(l.yaw) * d - Math.sin(l.yaw) * side,
        k = N.nearest(px, l.y + 0.1, pz, 4);
      return k < 0 ? { x: px, y: l.y, z: pz } : { x: N.x[k], y: N.y[k], z: N.z[k] };
    },
    p = at(2.4),
    e = at(far, 2);
  s.clock.left = 0;
  s.player.place(p.x, p.y, p.z, l.yaw);
  Object.assign(s.enemy, { ...e, yaw: l.yaw + Math.PI, state: 'PATROL', wait: sec, sighted: true, grace: sec });
  s.enemy.tell('sound', p.x, p.y, p.z);
  return { id: l.id, at };
};
