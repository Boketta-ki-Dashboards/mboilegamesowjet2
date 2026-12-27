import type { GameSession } from './session';

/**
 * Zentrale Ereignisverwaltung. Diese Dinge greifen dem Spieler in die Steuerung oder beenden den Versuch; es laeuft immer
 * hoechstens eines, und zwischen zweien liegt eine Pause. Der Zustand wird bei jeder Frage aus dem Spiel selbst abgelesen,
 * damit nie eine vergessene Sperre haengen bleibt.
 */
export type Forced = 'ghost' | 'grab' | 'dialog' | 'closet' | 'clash' | 'capture' | 'finish';
/** Mindestabstand in Sekunden nach dem Ende eines Ereignisses, bevor ein anderes beginnt */
const GAP: Record<Forced, number> = { ghost: 7, grab: 5, dialog: 3, closet: 6, clash: 4, capture: 0, finish: 0 };
export class Arbiter {
  private last: { k: Forced; t: number } | null = null;
  constructor(private s: GameSession) {}
  get now(): Forced | null {
    const s = this.s;
    if (s.state === 'capture' || s.state === 'gameover') return 'capture';
    if (s.state === 'complete') return 'finish';
    if (s.bureau?.grab) return 'grab';
    if (s.folk?.fall || s.folk?.clash?.st === 'wind') return 'clash';
    if (s.ghosting || s.daze > 2.5) return 'ghost';
    if (s.bureau?.control) return 'dialog';
    if (s.foes.some((E) => E.state === 'CLOSET' || (E.state === 'AMBUSH' && E.dist(s.player) < 9))) return 'closet';
    return null;
  }
  tick(): void {
    const k = this.now;
    if (k) this.last = { k, t: this.s.time };
  }
  /** Darf jetzt ein Ereignis dieser Art beginnen? */
  can(k: Forced): boolean {
    const s = this.s,
      n = this.now;
    // Der Griff folgt unmittelbar auf eine gescheiterte Kontrolle; sonst schliesst eines das andere aus
    if (n && !(k === 'grab' && n === 'dialog')) return false;
    const L = this.last;
    if (L && L.k !== k && !(k === 'grab' && L.k === 'dialog') && s.time - L.t < GAP[L.k]) return false;
    if (k === 'dialog' || k === 'grab') {
      // Kein erzwungenes Gespraech, wenn die Miliz gerade zugreifen koennte
      if (s.hidden >= 0 || s.daze > 0) return false;
      if (s.foes.some((E) => E.dangerous || (E.visible && !E.lurking && E.dist(s.player) < (k === 'grab' ? 9 : 16)))) return false;
    }
    if (k === 'ghost' && s.talk) return false;
    return true;
  }
}
