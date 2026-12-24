import { levelIds } from './progress';
import type { GameSession, SessionOpts } from './session';
import { Crowd } from './rules';

/**
 * Spieltest-Szenen: kurze, klar getrennte Einstiege zum Ausprobieren. Sie lesen und schreiben den Spielstand nie.
 * Aufruf im Spiel unter „Kapitel auswählen“ oder ueber die Adresse mit #spieltest.
 */
export interface Probe {
  id: 'tor4' | 'licht' | 'pendler' | 'geist';
  level: number;
  posters: number;
  at: { x: number; z: number; yaw: number };
  seed: number;
  setup?: (s: GameSession) => void;
}
const away = (s: GameSession, sec: number): void => {
  // Der Beamte beginnt weit weg und bekommt erst spaeter einen Hinweis
  s.enemy.grace = sec;
};
export const PROBES: Probe[] = [
  { id: 'tor4', level: 2, posters: 8, at: { x: 58, z: -34, yaw: -0.8 }, seed: 5, setup: (s) => away(s, 20) },
  { id: 'licht', level: 5, posters: 8, at: { x: -16, z: -34, yaw: -0.15 }, seed: 3, setup: (s) => away(s, 12) },
  {
    id: 'pendler',
    level: 7,
    posters: 2,
    at: { x: 27, z: 19, yaw: -0.5 },
    seed: 4,
    setup: (s) => {
      away(s, 25);
      if (s.rule instanceof Crowd) s.rule.soon(4);
      s.clock.soon(11);
    },
  },
  {
    id: 'geist',
    level: 1,
    posters: 4,
    at: { x: -30, z: 34, yaw: 0.4 },
    seed: 9,
    setup: (s) => {
      away(s, 60);
      s.dir.arm(5);
      s.clock.left = 0;
    },
  },
];
export const probeOpts = (p: Probe): SessionOpts => ({ seed: p.seed, collected: levelIds(p.level).slice(0, p.posters) });
export function beginProbe(p: Probe, s: GameSession): void {
  const c = s.level.b.col,
    y = c.ground(p.at.x, p.at.z, s.level.b.baseH(p.at.x, p.at.z) + 0.8, 0.9).y,
    q = c.resolve(p.at.x, p.at.z, 0.35, y);
  s.player.place(q.x, y, q.z, p.at.yaw);
  p.setup?.(s);
}
