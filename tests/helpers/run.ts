import { Bot } from '../../src/gameplay/bot';
import { type GameSession, type InputFrame } from '../../src/gameplay/session';
export const DT = 1 / 60;
/** Simuliert mit echten Eingaben, bis eine Bedingung erfuellt ist oder die Zeit ablaeuft. */
export function play(s: GameSession, max: number, until: () => boolean, bot = new Bot(s)): number {
  const t0 = s.time;
  while (s.time - t0 < max && !until() && s.state !== 'gameover' && s.state !== 'complete') s.tick(DT, bot.step());
  return s.time - t0;
}
export function idle(s: GameSession, t: number, f: Partial<InputFrame> = {}): void {
  const n = Math.round(t / DT);
  for (let i = 0; i < n; i++)
    s.tick(DT, { mx: 0, mz: 0, lookX: 0, lookY: 0, sprint: false, crouch: false, interact: false, light: false, stun: false, ...f });
}
export function press(s: GameSession, k: 'interact' | 'light' | 'stun'): void {
  idle(s, DT, { [k]: true });
}
