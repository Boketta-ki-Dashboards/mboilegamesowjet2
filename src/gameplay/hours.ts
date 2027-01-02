import { rng } from '../engine/math';
import type { BuiltLevel } from '../levels/types';

/**
 * Die Stadt lebt durch die Nacht: Kuechen gehen an, Wohnungen gehen schlafen, Laeden schliessen nacheinander.
 * Alles haengt am Fortschritt (0..9), nicht an der Uhr, und steht mit dem Startwert der Nacht fest.
 */
export class Hours {
  /** an ab / aus ab Fortschritt */
  private from: Uint8Array;
  private to: Uint8Array;
  private wait: Float32Array;
  /** Lampen von Laeden: Nummer -> Fortschritt, ab dem geschlossen ist */ readonly shut = new Map<number, number>();
  private stage = 0;
  private t0 = -1e9;
  constructor(L: BuiltLevel, seed: number) {
    const W = L.b.windows,
      r = rng(seed ^ 0x40a5);
    this.from = new Uint8Array(W.length);
    this.to = new Uint8Array(W.length).fill(99);
    this.wait = new Float32Array(W.length);
    L.b.lamps.forEach((l, i) => {
      if (l.group === 'shop') this.shut.set(i, 3 + Math.floor(r() * 5));
    });
    const shops = [...this.shut].map(([i, n]) => ({ q: L.b.lamps[i], n }));
    W.forEach((w, i) => {
      const h = r(),
        s = shops.find((k) => Math.hypot(k.q.x - w.x, k.q.z - w.z) < 2.6 && Math.abs(k.q.y - w.y) < 1.6);
      this.wait[i] = 2 + r() * 38;
      if (s) {
        this.to[i] = s.n;
        this.wait[i] = 0;
      } else if (h < 0.07) this.from[i] = 1 + Math.floor(r() * 6);
      else if (h < 0.42) this.to[i] = 2 + Math.floor(r() * 7);
    });
  }
  /** Neuer Fortschritt: die Fenster folgen nach und nach. */
  at(stage: number, t: number): void {
    if (stage === this.stage) return;
    // Beim Laden eines Spielstands ist die Nacht schon so weit
    this.t0 = stage - this.stage > 1 ? -1e9 : t;
    this.stage = stage;
  }
  window(k: number, t: number): boolean {
    const s = t - this.t0 > this.wait[k] ? this.stage : this.stage - 1;
    return s >= this.from[k] && s < this.to[k];
  }
  shop(k: number): boolean {
    const n = this.shut.get(k);
    return n === undefined || this.stage < n;
  }
}
