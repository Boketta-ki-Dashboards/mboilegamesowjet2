import { clamp } from '../engine/math';

/**
 * Belastung in der Zone (Nachtrag 0.17, §7). Alles hier ist eine Spielmechanik mit erfundenen Zahlen und keine Nachbildung
 * wirklicher Strahlung: vier Stufen, ein Messgeraet, das man hoert, und Folgen, die sich ankuendigen. Es gibt keinen ploetzlichen
 * Tod und keine Maske, die vor Strahlung schuetzt; ein Umhang haelt nur Staub ab.
 */
export type Zone = 1 | 2 | 3 | 4;
export interface Spot {
  x: number;
  z: number;
  /** Ausdehnung in Metern und Staerke in der Mitte */ r: number;
  p: number;
}
export const DOSE = {
  /** Untergrenzen der Stufen 2 bis 4 auf der Skala 0..1 */ edge: [0.16, 0.42, 0.78] as const,
  /** Zuwachs der Belastung je Sekunde und Stufe (0..100) */ rate: [-0.35, 0.55, 1.9, 6.5] as const,
  /** Ruhe: in Stufe 1 klingt sie langsam ab, aber nicht unter diesen Anteil des Hoechststands */ rest: 0.35,
  /** Ab hier stoert das Bild, ab hier erholt sich die Ausdauer langsamer, ab hier hustet man */ mild: 30,
  weak: 52,
  cough: 82,
  /** Umhang: Anteil, der bei Staub (Stufe 2 und 3) bleibt */ cape: 0.72,
  /** Waschstelle */ wash: 60,
};
export class Dose {
  /** Belastung 0..100 */ v = 0;
  /** Hoechststand dieses Versuchs */ max = 0;
  /** Messwert am Ort 0..1 */ here = 0;
  /** Zaehler eingeschaltet und gefunden */ armed = false;
  cape = false;
  /** Sekunden in jeder Stufe, fuer die Ergebnisakte */ readonly spent = [0, 0, 0, 0];
  constructor(readonly spots: readonly Spot[]) {}
  level(x: number, z: number): number {
    let s = 0.05;
    for (const q of this.spots) {
      const d = Math.hypot(x - q.x, z - q.z);
      if (d < q.r) s += q.p * Math.pow(1 - d / q.r, 0.85);
    }
    return Math.min(1, s);
  }
  static zone(k: number): Zone {
    return k >= DOSE.edge[2] ? 4 : k >= DOSE.edge[1] ? 3 : k >= DOSE.edge[0] ? 2 : 1;
  }
  get zone(): Zone {
    return Dose.zone(this.here);
  }
  /** `shelter` 0..1: dicke Mauern daempfen den Messwert */
  update(dt: number, x: number, z: number, shelter: number): void {
    this.here = this.level(x, z) * (1 - shelter * 0.55);
    const q = this.zone,
      r = DOSE.rate[q - 1];
    this.spent[q - 1] += dt;
    if (r < 0) {
      const low = this.max * DOSE.rest;
      if (this.v > low) this.v = Math.max(low, this.v + r * dt);
    } else this.v = clamp(this.v + r * (this.cape && q < 4 ? DOSE.cape : 1) * dt, 0, 100);
    this.max = Math.max(this.max, this.v);
  }
  wash(): void {
    this.v = Math.max(0, this.v - DOSE.wash);
    this.max = this.v;
  }
  /** Faktor auf die Erholung der Ausdauer */
  get breath(): number {
    return this.v < DOSE.weak ? 1 : 1 - 0.5 * clamp((this.v - DOSE.weak) / 40, 0, 1);
  }
  /** Bildstoerung 0..1: laengere Zeit in Stufe 2, deutlich in Stufe 3 und 4 */
  get haze(): number {
    return clamp(clamp((this.v - DOSE.mild) / 70, 0, 1) * 0.7 + [0, 0.02, 0.16, 0.4][this.zone - 1] * clamp(this.v / 12, 0, 1), 0, 1);
  }
  /** Mittlere Zahl der Klicks je Sekunde */
  get clicks(): number {
    return this.armed ? 0.5 + 46 * Math.pow(this.here, 1.7) : 0;
  }
}
