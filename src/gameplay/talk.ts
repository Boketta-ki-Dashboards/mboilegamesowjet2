import { answer, line, type Answer } from '../story/lines';
import type { L10n } from '../levels/types';
import type { Difficulty } from './difficulty';
import type { Reply, Opening } from '../story/chat';
import type { Opt } from '../story/ask';
import { rng, type Rng } from '../engine/math';

/** Hoechstens eine Ansprache gleichzeitig; der Spieler behaelt dabei Blick und Bewegung. */
export interface Talk {
  /** ask = neue Gespraechssituation mit bis zu vier Antworten, kgb = Personenkontrolle */
  /** home = Bewohner in seiner Wohnung oder das Zahlenschloss einer Schatulle (id -2) */
  who: 'commuter' | 'woman' | 'friend' | 'civ' | 'ask' | 'kgb' | 'home';
  /** Bewohner-Nummer, bei Mischa -1 */ id: number;
  line: string;
  /** Folgezeile nach dieser vielen Sekunden (Begruessung, dann Angebot) */ then?: { line: string; at: number };
  /** Beschriftungen: Antwortschluessel oder die Batteriehilfe */ a: Answer | Reply | 'help' | null;
  b: Answer | Reply | 'later' | null;
  /** Bis zu vier Antworten; ersetzt a und b */ opts?: Opt[];
  /** Zugewinn in Prozentpunkten, vor der Annahme sichtbar */ gain: number;
  t: number;
  /** Kurze Frage waehrend einer Jagd: sperrt nichts und laeuft trotz Gefahr weiter */ haste?: boolean;
  /** Freiwilliges Gespraech: bestimmt die Reaktion */ topic?: Opening['topic'];
  /** Zeit bis zur neutralen Verabschiedung; Infinity bei Mischa */ dur: number;
}
/** So viele Sekunden bleiben zum Antworten, nachdem Frage und Antworten vollstaendig gelesen sind. */
export const WINDOW: Record<Difficulty, number> = { easy: 7, normal: 4, hard: 3 };
/** Lese- bzw. Hoerdauer der Frage, Lesedauer der Antworten, dann das Antwortfenster. Die laengste Sprachfassung zaehlt. */
export function answerTime(id: string, options: L10n[], d: Difficulty): number {
  const len = (q: L10n): number => Math.max(q.de.length, q.en.length, q.ru.length),
    hear = 0.6 + len(line(id)) * 0.058,
    read = options.reduce((a, o) => a + 0.25 + len(o) * 0.024, 0);
  return Math.min(18, hear + read + WINDOW[d]);
}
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
/** Beschriftung einer kurzen Antwort in allen Sprachen (nur fuer die Lesezeit). */
export const shortText = (a: Answer): L10n => ({ de: answer(a, 'de'), en: answer(a, 'en'), ru: answer(a, 'ru') });
