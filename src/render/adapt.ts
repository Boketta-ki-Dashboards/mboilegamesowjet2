/**
 * Anpassbare Aufloesung: Haelt das Geraet 60 Bilder je Sekunde nicht, wird das Bild etwas groeber gerechnet, in festen Stufen und
 * mit Wartezeit. Aufwaerts geht es nur auf Probe. Faellt die Rate danach wieder, bleibt die Stufe fuer laengere Zeit gesperrt,
 * damit das Bild nicht hin und her springt.
 */
export const STEPS = [1, 0.88, 0.77, 0.68, 0.6] as const;
/** Im Raster lohnt nur ein Sprung: zwei Bildpunkte je Kaestchen oder einer */ export const RASTER_STEPS = [1, 0.6] as const;
const WINDOW = 1.5,
  /** langsamer als 54 Bilder: zu schwer */ SLOW = 1 / 54,
  /** ab hier gilt es als fluessig (60 Hz mit etwas Luft) */ GOOD = 1 / 57.5,
  TRY = 14;
export class Adapt {
  private i = 0;
  private t = 0;
  private n = 0;
  private sum = 0;
  private bad = 0;
  private calm = 0;
  private hold = 0;
  private wait = TRY;
  /** Seit der letzten Probe nach oben */ private since = 1e9;
  constructor(private steps: readonly number[] = STEPS) {}
  get scale(): number {
    return this.steps[this.i];
  }
  use(steps: readonly number[]): void {
    if (steps === this.steps) return;
    this.steps = steps;
    this.reset();
  }
  reset(): void {
    this.i = this.t = this.n = this.sum = this.bad = this.calm = this.hold = 0;
    this.wait = TRY;
    this.since = 1e9;
  }
  /** Dauer eines Bildes in Sekunden; true, wenn sich die Stufe geaendert hat. */
  add(raw: number): boolean {
    // Ein einzelner Aussetzer (Laden, Fensterwechsel) sagt nichts ueber die Grafiklast
    if (raw > 0.1 || raw <= 0) return false;
    this.t += raw;
    this.sum += raw;
    this.n++;
    this.hold -= raw;
    this.since += raw;
    if (this.t < WINDOW) return false;
    const m = this.sum / this.n;
    this.t = this.sum = this.n = 0;
    if (m > SLOW) {
      this.calm = 0;
      // Zwei Fenster hintereinander, bei deutlich zu wenig genuegt eines
      if (++this.bad < 2 && m < 1 / 42) return false;
      if (this.i >= this.steps.length - 1) return false;
      this.bad = 0;
      this.i++;
      // Die Probe nach oben ist gescheitert: beim naechsten Mal laenger warten
      if (this.since < 10) this.wait = Math.min(240, this.wait * 3);
      this.hold = this.wait;
      this.since = 1e9;
      return true;
    }
    this.bad = 0;
    this.calm = m < GOOD ? this.calm + WINDOW : 0;
    if (this.i > 0 && this.hold <= 0 && this.calm >= this.wait) {
      this.i--;
      this.calm = this.since = 0;
      return true;
    }
    return false;
  }
}
