import { level as l01 } from '../../src/levels/01-vorkuta/level';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { GameSession, type SessionOpts } from '../../src/gameplay/session';
import { posterId } from '../../src/gameplay/progress';
import type { MState } from '../../src/enemies/militia';
import type { NightDef } from '../../src/gameplay/night';
import type { WorldBuilder } from '../../src/world/builder';

/**
 * Kleine, flache Testwelt mit bekannten Massen, damit Regeln unabhaengig vom Leveldesign geprueft werden:
 * Plakatwand bei z=-20 (P1..P9 von x=-16 bis 16), Schrank 0 bei (12, 10), Schrank 1 bei (-12, 10),
 * freistehende Tuer 0 bei (0, 12), gesperrter Ausgang (Tuer 1) mit Hof bei z=+24..29.
 */
export function buildArena(night: Partial<NightDef> = {}, extra: (b: WorldBuilder) => void = () => {}): BuiltLevel {
  return buildLevel({
    ...l01,
    night: {
      ...l01.night,
      friend: { x: -26, z: 20, yaw: 1.5 },
      variants: [
        {
          id: 'a',
          first: [[-15, 0]],
          beat: [
            [-15, 0],
            [15, 0],
            [0, -12],
          ],
          folk: ['report'],
          phase: 0,
        },
        {
          id: 'b',
          first: [[15, 0]],
          beat: [
            [15, 4],
            [-15, 4],
            [0, 8],
          ],
          folk: ['quiet'],
          phase: 9,
        },
      ],
      haunts: [],
      // Die Vorfuehrung hat eigene Tests auf den echten Karten
      demo: { at: [999, 999], wait: 1e9, beats: [], away: [0, 0] },
      foreign: undefined,
      ...night,
    },
    seed: 7,
    bare: true,
    mods: undefined,
    terrain: { half: 30, drift: 0, berm: 0, ground: 'concrete', pathSurf: 'concrete', roadSurf: 'concrete' },
    build(b) {
      const f = b.frame(0, 0, 0, 0);
      b.solid(f, 0, -20.2, 36, 0.4, 0, 4);
      for (let n = 1; n <= 9; n++) b.poster(n, f, -20 + n * 4, 1.6, -20, 0, 'Testwand');
      b.locker(f, 12, 0, 10, Math.PI);
      b.locker(f, -12, 0, 10, Math.PI);
      b.solid(f, -2.7, 12, 4, 0.2, 0, 3);
      b.solid(f, 2.7, 12, 4, 0.2, 0, 3);
      b.door(f, 0, 0, 12, 0, 1.4, 2.1);
      // Ausgangshof: geschlossen bis auf die gesperrte Tuer
      b.solid(f, -10.7, 24, 20, 0.3, 0, 3);
      b.solid(f, 10.7, 24, 20, 0.3, 0, 3);
      b.solid(f, -20.7, 27, 0.3, 6, 0, 3);
      b.solid(f, 20.7, 27, 0.3, 6, 0, 3);
      b.door(f, 0, 0, 24, 0, 1.4, 2.1, 'grate', { locked: 'exit' });
      b.batteries.push({ x: 6, y: 0, z: 0 });
      b.watch.push({ x: -20, y: 0, z: -5 }, { x: 20, y: 0, z: -5 });
      b.patrol.push({ x: -15, y: 0, z: 0 }, { x: 15, y: 0, z: 0 });
      b.spawn = { x: 0, y: 0, z: 0, yaw: 0 };
      b.exit = { x: 0, y: 0, z: 27, r: 1.6 };
      extra(b);
    },
  });
}
/** Sitzung in einer Testwelt mit anderer Stadtregel oder zusaetzlichen Bauten. */
export const arenaWith = (o: SessionOpts, night: Partial<NightDef>, extra?: (b: WorldBuilder) => void): GameSession =>
  new GameSession(buildArena(night, extra), { seed: 1, ...o });
let cached: BuiltLevel | null = null;
/** Neue Sitzung auf derselben gebauten Welt, wie beim Neustart im Spiel. */
export function arena(o: SessionOpts = {}): GameSession {
  cached ??= buildArena();
  return new GameSession(cached, { seed: 1, ...o });
}
/** Erste n Plakate als bereits gesammelt. */
export const have = (n: number, level = 1): string[] => Array.from({ length: n }, (_, i) => posterId(level, i + 1));
/** Setzt die Figur gezielt in einen Zustand. */
export function setEnemy(s: GameSession, x: number, z: number, state: MState, yaw?: number): void {
  const E = s.enemy;
  E.x = x;
  E.z = z;
  E.y = 0;
  E.state = state;
  E.t = 0;
  E.sinceSeen = 0;
  E.yaw = yaw ?? Math.atan2(s.player.x - x, s.player.z - z);
}
/** Blick auf einen Punkt richten. */
export function lookAt(s: GameSession, x: number, y: number, z: number): void {
  const p = s.player;
  p.yaw = Math.atan2(-(x - p.x), -(z - p.z));
  p.pitch = Math.atan2(y - p.eye, Math.hypot(x - p.x, z - p.z));
}
export function facePoster(s: GameSession, n: number): void {
  s.player.place(-20 + n * 4, 0, -18.6, 0);
  lookAt(s, -20 + n * 4, 1.6, -20);
}
