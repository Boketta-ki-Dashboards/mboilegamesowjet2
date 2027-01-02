import { NO_INPUT, type GameSession } from '../../src/gameplay/session';

/**
 * Seit 0.16 blendet kein Tastendruck mehr allein: Der Strahl wird scharf gestellt und muss 1,1 Sekunden auf seinem Gesicht bleiben.
 * Dieser Helfer drueckt die Taste und haelt danach auf ihn, wie es ein Spieler tut. Ergebnis: Sekunden bis zum Ende des Versuchs.
 */
export function flash(s: GameSession, key: 'stun' | 'light' = 'stun'): number {
  const t = s.time;
  s.tick(1 / 60, { ...NO_INPUT, [key]: true });
  for (let i = 0; i < 240 && s.beam && s.state === 'playing'; i++) {
    const E = s.beam.E,
      p = s.player,
      dx = E.x - p.x,
      dz = E.z - p.z;
    p.yaw = Math.atan2(-dx, -dz);
    p.pitch = Math.atan2(E.y + 1.45 - p.eye, Math.hypot(dx, dz));
    s.tick(1 / 60, NO_INPUT);
  }
  return s.time - t;
}
