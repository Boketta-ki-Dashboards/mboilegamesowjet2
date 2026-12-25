import type { Answer } from '../story/lines';
import type { Reply, Opening } from '../story/chat';
import { rng, type Rng } from '../engine/math';

/** Hoechstens eine Ansprache gleichzeitig; der Spieler behaelt dabei Blick und Bewegung. */
export interface Talk {
  who: 'commuter' | 'woman' | 'friend' | 'civ';
  /** Bewohner-Nummer, bei Mischa -1 */ id: number;
  line: string;
  /** Folgezeile nach dieser vielen Sekunden (Begruessung, dann Angebot) */ then?: { line: string; at: number };
  /** Beschriftungen: Antwortschluessel oder die Batteriehilfe */ a: Answer | Reply | 'help' | null;
  b: Answer | Reply | 'later' | null;
  /** Zugewinn in Prozentpunkten, vor der Annahme sichtbar */ gain: number;
  t: number;
  /** Freiwilliges Gespraech: bestimmt die Reaktion */ topic?: Opening['topic'];
  /** Zeit bis zur neutralen Verabschiedung; Infinity bei Mischa */ dur: number;
}
export const ANSWER_TIME = 3.2;
/** Direkte Ansprachen: hoechstens zwei je Kapitel, 45 bis 75 Sekunden Abstand, nie waehrend der Endflucht. */
export class TalkClock {
  left = 2;
  private r: Rng;
  private t: number;
  constructor(seed: number) {
    this.r = rng(seed ^ 0x6b1d);
    this.t = 30 + this.r() * 22;
  }
  /** `calm`: weder Gefahr noch ein anderes Ereignis. Liefert true, wenn jetzt jemand kommen darf. */
  tick(dt: number, calm: boolean): boolean {
    this.t -= dt;
    return this.left > 0 && this.t <= 0 && calm;
  }
  done(): void {
    this.left--;
    this.t = 45 + this.r() * 30;
  }
  /** Naechste Ansprache in `sec` Sekunden (Spieltest-Szene). */
  soon(sec: number): void {
    this.t = sec;
  }
  /** Kein geeigneter Platz: in ein paar Sekunden erneut versuchen, ohne eine Ansprache zu verbrauchen. */
  retry(): void {
    this.t = 4;
  }
  pick(): number {
    return this.r();
  }
}
