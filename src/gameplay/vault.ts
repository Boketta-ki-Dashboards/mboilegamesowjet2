import { clamp, smooth } from '../engine/math';
import type { VaultDef } from '../world/builder';

/** Fenster und niedrige Mauern (0.14). Alle Werte zentral, damit Anleitung, Tests und Spiel dieselben lesen. */
export const VAULT = {
  /** Dauer in Sekunden */ quiet: 1.25,
  fast: 0.55,
  /** Die Miliz ist auf der Jagd fast so schnell wie ein rennender Spieler: ihm bleibt nur ein kleiner Vorteil */ foe: 0.6,
  /** Mischa im Laufschritt; bewusst ein eigener Wert */ pal: 0.8,
  /** Wer es nicht eilig hat: Streife und Mischa im Gehen */ walker: 1.45,
  /** So viele Landungen des Spielers in Folge ... */ series: 3,
  /** ... innerhalb dieser Zeit sperren den Ueberstieg ... */ within: 20,
  /** ... fuer genau diese Dauer. */ lock: 30,
  /** Griffweite zur Kante und Blickwinkel */ reach: 1.2,
  cone: 0.62,
};
interface P3 {
  x: number;
  y: number;
  z: number;
}
/** Ein laufender Ueberstieg. */
export interface Leap {
  id: number;
  from: P3;
  to: P3;
  h: number;
  t: number;
  dur: number;
  fast: boolean;
}
/** Ort waehrend des Ueberstiegs: Fusspunkt am Boden und Anhebung des Koerpers ueber die Kante. */
export function hop(L: Leap): P3 & { lift: number; k: number } {
  const u = clamp(L.t / L.dur, 0, 1),
    // Leise: abstuetzen, Bein heben, hinueber, absetzen. Schnell: ein Schwung
    q = L.fast ? smooth(0, 1, u) * 0.35 + u * 0.65 : smooth(0.08, 0.95, u),
    b = Math.sin(Math.PI * clamp((u - (L.fast ? 0 : 0.1)) / (L.fast ? 1 : 0.85), 0, 1));
  return {
    x: L.from.x + (L.to.x - L.from.x) * q,
    y: L.from.y + (L.to.y - L.from.y) * q,
    z: L.from.z + (L.to.z - L.from.z) * q,
    lift: (L.h + 0.06) * Math.pow(b, 0.72),
    k: b,
  };
}
export interface VaultState {
  /** Alter der letzten Landungen des Spielers in Sekunden, juengste zuletzt */ ages: number[];
  lock: number;
  /** wer gerade darueber steigt */ by: string;
}
/** Zustand aller Ueberstiege einer Karte: Serie, Sperre, Belegung. Die Sperre gilt fuer beide Richtungen und jede Figur. */
export class Vaults {
  readonly st: VaultState[];
  private last = -1;
  constructor(
    readonly defs: readonly VaultDef[],
    saved: [number, number, number, number][] = [],
    private emit: (e: 'jam' | 'free', id: number) => void = () => {},
  ) {
    this.st = defs.map(() => ({ ages: [], lock: 0, by: '' }));
    for (const [id, n, age, lock] of saved) {
      const s = this.st[id];
      if (!s) continue;
      s.lock = lock;
      s.ages = Array.from({ length: Math.min(n, VAULT.series - 1) }, () => age);
      if (s.ages.length) this.last = id;
    }
  }
  tick(dt: number): void {
    this.st.forEach((s, id) => {
      for (let i = 0; i < s.ages.length; i++) s.ages[i] += dt;
      if (s.lock > 0) {
        s.lock -= dt;
        if (s.lock < 1e-6) {
          s.lock = 0;
          this.emit('free', id);
        }
      }
    });
  }
  open(id: number, who = ''): boolean {
    const s = this.st[id];
    return !!s && s.lock <= 0 && (s.by === '' || s.by === who);
  }
  take(id: number, who: string): boolean {
    if (!this.open(id, who)) return false;
    this.st[id].by = who;
    return true;
  }
  /** Gibt frei, ohne zu zaehlen (Abbruch oder eine andere Figur). */
  drop(id: number, who: string): void {
    if (this.st[id]?.by === who) this.st[id].by = '';
  }
  /** Landung. Nur der Spieler zaehlt fuer die Serie; liefert true, wenn damit die Sperre beginnt. */
  land(id: number, who: string): boolean {
    this.drop(id, who);
    if (who !== 'player') return false;
    if (this.last !== id && this.last >= 0) this.st[this.last].ages = [];
    this.last = id;
    const s = this.st[id];
    s.ages = [...s.ages.filter((a) => a <= VAULT.within + 1e-6), 0];
    if (s.ages.length < VAULT.series) return false;
    s.ages = [];
    s.lock = VAULT.lock;
    this.emit('jam', id);
    return true;
  }
  save(): [number, number, number, number][] {
    return this.st.flatMap((s, id): [number, number, number, number][] =>
      s.lock > 0 || s.ages.length ? [[id, s.ages.length, Math.round((s.ages[0] ?? 0) * 10) / 10, Math.round(s.lock * 10) / 10]] : [],
    );
  }
}
/** Was der Spieler vor sich hat: Kante in Griffweite und im Blick. */
export interface VaultAim {
  id: number;
  /** Seite, auf der er steht: +1 = Vorderseite des Rahmens */ side: 1 | -1;
  /** seitlicher Versatz, bleibt beim Ueberstieg erhalten */ off: number;
  /** Abweichung des Blicks von der Kante */ angle: number;
}
export function aim(defs: readonly VaultDef[], p: { x: number; y: number; z: number; yaw: number }): VaultAim | null {
  let best: VaultAim | null = null;
  for (const v of defs) {
    const dx = p.x - v.x,
      dz = p.z - v.z;
    if (Math.abs(dx) + Math.abs(dz) > 4 || Math.abs(p.y - v.y) > 0.55) continue;
    const s = Math.sin(v.yaw),
      c = Math.cos(v.yaw),
      n = dx * s + dz * c,
      off = dx * c - dz * s,
      side = n >= 0 ? 1 : -1;
    if (Math.abs(n) > VAULT.reach || Math.abs(off) > v.w / 2 + 0.1) continue;
    // Blick in Richtung der anderen Seite
    const f = (-Math.sin(p.yaw) * s - Math.cos(p.yaw) * c) * -side;
    if (f < VAULT.cone) continue;
    const angle = Math.acos(clamp(f, -1, 1));
    if (!best || angle < best.angle) best = { id: v.id, side, off: clamp(off, -v.w / 2 + 0.34, v.w / 2 - 0.34), angle };
  }
  return best;
}
/** Landepunkt auf der anderen Seite. */
export function landing(v: VaultDef, side: 1 | -1, off: number): P3 {
  const q = side > 0 ? v.b : v.a;
  return { x: q.x + Math.cos(v.yaw) * off, y: q.y, z: q.z - Math.sin(v.yaw) * off };
}
