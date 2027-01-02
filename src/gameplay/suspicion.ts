import { clamp } from '../engine/math';
import type { Difficulty } from './difficulty';

/** Was den Verdacht bewegt. Grundwerte der Stufe „Standard“, siehe docs/ARCHITECTURE.md, Abschnitt Ueberwachung. */
export const DEED = {
  /** auffaellige Antwort */ odd: 10,
  /** widerspruechliche Aussage */ contradiction: 20,
  /** Gespraech abrupt abgebrochen */ abrupt: 5,
  /** vor einer Kontrolle weggerannt */ flee: 25,
  /** jemanden beiseitegeschoben */ shove: 15,
  /** beobachtetes Abreissen */ poster: 30,
  /** beobachtetes Blenden */ stun: 25,
  /** aus dem Griff befreit */ breakout: 35,
  /** beim Betreten eines gesperrten Bereichs gesehen */ restricted: 15,
  /** auffaellig lange an einem bewachten Ort */ linger: 8,
  /** einer Jagd entkommen und danach nicht mehr gesehen */ escaped: -12,
  credible: -10,
  passed: -20,
} as const;
export type Deed = keyof typeof DEED;
export type Level = 1 | 2 | 3 | 4 | 5;
/** Untere Grenzen der fuenf Stufen. */
export const LEVELS: readonly number[] = [0, 20, 40, 60, 80];
const HARSH: Record<Difficulty, number> = { easy: 0.7, normal: 1, hard: 1.15 };
/** Sekunden ohne Beobachter, bis der Verdacht nachlaesst */
export const COOL_AFTER = 18;

/** Interner Verdacht 0 bis 100. Gilt je Kapitelversuch und wird nie als Zahl angezeigt. */
export class Suspicion {
  v = 0;
  /** Hoechster Wert dieses Versuchs */ max = 0;
  /** Allgemeiner Druck der Nacht: Darunter faellt der Verdacht nicht von allein */ floor = 0;
  readonly log: { t: number; deed: Deed; v: number }[] = [];
  /** Sekunden seit der letzten Beobachtung */ private unseen = 0;
  /** Dienstmantel: Anteil, der vom Zuwachs bleibt */ ease = 1;
  constructor(private d: Difficulty) {}
  get level(): Level {
    let n = 1;
    for (let i = 1; i < 5; i++) if (this.v >= LEVELS[i]) n = i + 1;
    return n as Level;
  }
  get peak(): Level {
    let n = 1;
    for (let i = 1; i < 5; i++) if (this.max >= LEVELS[i]) n = i + 1;
    return n as Level;
  }
  add(deed: Deed, t: number): number {
    const k = DEED[deed],
      was = this.v;
    this.set(this.v + (k > 0 ? k * HARSH[this.d] * this.ease : k));
    this.log.push({ t, deed, v: this.v });
    if (this.log.length > 40) this.log.shift();
    if (k > 0) this.unseen = 0;
    return this.v - was;
  }
  set(v: number): void {
    this.v = clamp(v, 0, 100);
    this.max = Math.max(this.max, this.v);
  }
  /**
   * Unauffaelliges Verhalten laesst den Verdacht langsam sinken: am schnellsten in der Menge oder hinter einer Zeitung, sonst
   * erst nach einer Weile ohne Beobachter. Waehrend einer Jagd oder Kontrolle ruht er.
   */
  calm(dt: number, o: { watched: boolean; crowd: boolean; paper: boolean; hunted: boolean; loud: boolean }): void {
    this.unseen = o.watched || o.hunted ? 0 : this.unseen + dt;
    if (o.hunted || o.loud) return;
    const k = o.paper ? 2 : o.crowd ? 1.2 : this.unseen > COOL_AFTER ? 0.4 : o.watched ? 0 : 0.08;
    if (k && this.v > this.floor) this.set(Math.max(this.floor, this.v - k * dt));
  }
}
