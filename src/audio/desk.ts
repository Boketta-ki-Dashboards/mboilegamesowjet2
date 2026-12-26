/**
 * Sprecherpult: Es redet immer nur einer. Warnungen schneiden Nebensaechliches ab; Gleichrangiges wartet kurz.
 * Nur Zeilen mit Aufnahme (dur > 0) belegen das Pult; ohne Aufnahme erscheint der Untertitel sofort wie bisher.
 */
export interface Job {
  id: string;
  /** Rang nach story/tone.ts */ pri: number;
  /** Wer spricht; derselbe Mensch faellt sich nicht selbst ins Wort */ who: unknown;
  /** Laenge der Aufnahme in Sekunden, 0 ohne Aufnahme */ dur: number;
  /** Jetzt beginnen: Ton und Untertitel zusammen */ begin(): void;
}
/** So lange darf eine Zeile hoechstens warten, bevor sie die laufende abloest */
export const PATIENCE = 1.5;
const GAP = 0.12;
export class Desk {
  now: Job | null = null;
  private end = 0;
  private next: Job | null = null;
  private since = 0;
  private t = 0;
  constructor(private readonly cut: () => void) {}
  private start(j: Job): void {
    if (this.now) this.cut();
    this.now = j.dur > 0 ? j : null;
    this.end = this.t + j.dur + GAP;
    if (this.next === j) this.next = null;
    j.begin();
  }
  say(j: Job): void {
    const n = this.now;
    if (!(j.dur > 0)) {
      // Keine Aufnahme: nur Text. Er verdraengt keine laufende Warnung vom Bildschirm.
      if (!n || j.pri >= n.pri) j.begin();
      return;
    }
    if (!n) return this.start(j);
    const left = this.end - this.t,
      same = n.who === j.who;
    if (j.pri > n.pri || (j.pri >= 3 && !same) || (same && left > 1)) return this.start(j);
    // Hoechstens eine Zeile wartet; bei gleichem Rang gilt die juengere
    if (!this.next || j.pri >= this.next.pri) {
      this.next = j;
      this.since = this.t;
    }
  }
  update(dt: number): void {
    this.t += dt;
    if (this.now && this.t >= this.end) this.now = null;
    if (this.next && (!this.now || this.t - this.since > PATIENCE)) this.start(this.next);
  }
  clear(): void {
    if (this.now) this.cut();
    this.now = this.next = null;
  }
}
