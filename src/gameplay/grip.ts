import type { Difficulty } from './difficulty';

/**
 * Losreissen (0.14): ein stufenloser Kraftbalken statt gezaehlter Tastendruecke. Jeder Druck fuellt einen kleinen
 * Kraftspeicher, der von selbst abklingt; solange er wirkt, steigt der Balken. Pausen lassen ihn sinken. Der gezeigte Wert ist der
 * Simulationswert, es gibt kein verborgenes Zaehlziel.
 */
export interface GripTune {
  /** Zeitfenster in Sekunden */ dur: number;
  /** Fuellung je vollem Kraftspeicher und Sekunde */ gain: number;
  /** Verlust je Sekunde nach einer Pause */ drain: number;
}
export const GRIP: Record<Difficulty, GripTune> = {
  easy: { dur: 4.2, gain: 0.76, drain: 0.4 },
  normal: { dur: 3.2, gain: 0.6, drain: 0.6 },
  hard: { dur: 2.9, gain: 0.54, drain: 0.8 },
};
/** Abklingzeit des Kraftspeichers */ const TAU = 0.22,
  /** Mehr als das fasst er nicht: Hineinhaemmern bringt kaum mehr als ein guter Takt */ CAP = 1.55,
  /** Schnellere Anschlaege zaehlen nicht als eigener Druck */ SPACING = 0.065,
  /** Ab dieser Pause sinkt der Balken */ PAUSE = 0.3,
  /** Letzte Gelegenheit: etwas schwerer */ LAST = 0.84;
export class Grip {
  /** 0 bis 1 */ fill = 0;
  /** Kraftspeicher */ power = 0;
  t = 0;
  /** Sekunden seit dem letzten Druck */ gap = 9;
  /** wirksame Anschlaege, nur fuer Bild und Ton */ pulls = 0;
  readonly dur: number;
  private gain: number;
  constructor(
    private tune: GripTune,
    readonly round: 1 | 2,
  ) {
    this.dur = tune.dur;
    this.gain = tune.gain * (round === 2 ? LAST : 1);
  }
  get done(): boolean {
    return this.fill >= 1;
  }
  get over(): boolean {
    return this.t >= this.dur;
  }
  /** Neuer Tastendruck; false, wenn er zu schnell auf den letzten folgt. */
  pull(): boolean {
    if (this.gap < SPACING) return false;
    this.power = Math.min(CAP, this.power + 1);
    this.gap = 0;
    this.pulls++;
    return true;
  }
  /**
   * Zeitschritt. Das Abklingen wird geschlossen integriert, damit 30, 60 und 120 Schritte je Sekunde denselben Verlauf ergeben.
   * `hold`: Barrierehilfe, gehaltene Taste wirkt wie ein ruhiger guter Takt.
   */
  tick(dt: number, hold = false): void {
    this.t += dt;
    if (hold) {
      this.fill = Math.min(1, this.fill + dt / (this.dur * 0.62));
      this.gap = 0;
      return;
    }
    const e = Math.exp(-dt / TAU),
      work = this.power * TAU * (1 - e) * this.gain;
    this.power *= e;
    const before = this.gap;
    this.gap += dt;
    const idle = Math.max(0, this.gap - Math.max(before, PAUSE));
    this.fill = Math.min(1, Math.max(0, this.fill + work - idle * this.tune.drain));
    if (this.fill > 1 - 1e-6) this.fill = 1;
  }
}
