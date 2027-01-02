/** Gemeinsame Schnittstelle fuer Ziele, die keine neun Plakate sind (Zusatzkampagne). */
export interface Goal {
  /** Beobachtbare Tatsache fuer wahrheitsgemaesse Hinweise, z. B. `bell`: die Klingel ging gerade. */
  fact(name: string): boolean;
}
