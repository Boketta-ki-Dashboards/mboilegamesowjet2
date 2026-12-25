import type { Pt2 } from './night';
import { angDiff, clamp, smooth } from '../engine/math';

/**
 * Abfahrtsfilm: was nach dem Ausgang geschieht, als reine Funktion der Zeit. Vier Einstellungen:
 * 0-2 s zur offenen Tuer, 2-5 s von der Rueckbank durch die Scheibe, 5-11 s das fahrende Fahrzeug und die Stadt von oben,
 * 11-13 s das Licht im Wagen erlischt. Gespeichert ist zu diesem Zeitpunkt laengst.
 */
export type RideKind = 'bus' | 'truck' | 'tram' | 'train' | 'ferry' | 'car';
export interface Film {
  kind: RideKind;
  /** Zieltafel */ plate: string;
  /** Lack: Grundfarbe als sRGB-Zahl */ tint: number;
  /** Standplatz: x, z und Fahrtrichtung (0 = Osten, PI/2 = Norden) */ board: [number, number, number];
  /** Seite der Tuer in Fahrtrichtung: 1 = rechts, -1 = links */ side: 1 | -1;
  /** Fahrweg ab dem Standplatz */ path: Pt2[];
  /** Hoechsttempo in m/s */ speed: number;
  /** Stromabnehmer auf dem Dach (Trolleybus) */ poles?: boolean;
  /** Wasserlinie oder Gleishoehe; sonst folgt das Fahrzeug dem Boden */ y?: number;
  crane: { from: V3; to: V3; look: V3; end: V3 };
  /** Tor auf dem Fahrweg: im Spiel geschlossen, im Film offen */ gate?: { x: number; z: number; yaw: number; w: number };
  /** Nebel in der Fernsicht relativ zum Spiel */ fog?: number;
}
type V3 = [number, number, number];
export const SHOT = { door: 0, inside: 2, out: 5, dark: 11, end: 13 };
/** Laenge, halbe Breite, Ort der Tuer in Laengsrichtung, Einstiegshoehe, Radradius (0 = keine Raeder zu sehen). */
export const RIDE: Record<RideKind, { L: number; w: number; door: number; step: number; r: number; seat: V3 }> = {
  bus: { L: 9.2, w: 1.25, door: 3.25, step: 0.75, r: 0.46, seat: [-3.7, 1.95, -0.35] },
  tram: { L: 13, w: 1.25, door: 4.7, step: 0.8, r: 0.34, seat: [-5.4, 2.0, -0.35] },
  train: { L: 19, w: 1.45, door: 5.4, step: 1.05, r: 0.42, seat: [3.6, 2.2, -0.5] },
  truck: { L: 7.2, w: 1.15, door: -4.1, step: 1.05, r: 0.5, seat: [0.1, 2.05, 0.2] },
  ferry: { L: 21, w: 3.1, door: -1, step: 1.5, r: 0, seat: [-2.4, 3.1, -0.9] },
  car: { L: 4.7, w: 0.88, door: -0.35, step: 0.35, r: 0.33, seat: [-0.95, 1.2, -0.5] },
};
/** Strecke nach `t` Sekunden Fahrt: weiches Anfahren bis zum Hoechsttempo. */
export function travel(t: number, v: number): number {
  const a = v / 4.2,
    u = Math.min(t, 4.2);
  return t <= 0 ? 0 : 0.5 * a * u * u + Math.max(0, t - 4.2) * v;
}
/** Punkt und Richtung nach `d` Metern auf einer glatten Kurve durch die Wegpunkte (Catmull-Rom, nach Bogenlaenge). */
export function along(P: Pt2[], d: number): { x: number; z: number; h: number } {
  const q = (i: number): Pt2 => P[clamp(i, 0, P.length - 1)],
    pt = (i: number, u: number): Pt2 => {
      const [a, b, c, e] = [q(i - 1), q(i), q(i + 1), q(i + 2)],
        f = (k: 0 | 1): number =>
          0.5 *
          (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * u ** 3);
      return [f(0), f(1)];
    };
  let left = Math.max(0, d),
    a = P[0];
  for (let i = 0; i < P.length - 1; i++)
    for (let k = 1; k <= 14; k++) {
      const b = pt(i, k / 14),
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l >= left || (i === P.length - 2 && k === 14)) {
        const u = l ? Math.min(1, left / l) : 0;
        return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, h: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) };
      }
      left -= l;
      a = b;
    }
  return { x: a[0], z: a[1], h: 0 };
}
export interface RidePose {
  x: number;
  z: number;
  h: number;
  /** gefahrene Meter: dreht die Raeder */ d: number;
  /** Tempo und Beschleunigung fuer die Federung */ v: number;
  a: number;
  /** Lenkeinschlag */ steer: number;
  /** Tuer 0 zu, 1 offen */ door: number;
  /** Licht im Innenraum 0..1 */ light: number;
  /** Tor auf dem Weg 0 zu, 1 offen */ gate: number;
}
/** Zustand des Fahrzeugs zur Filmzeit; vor dem Film steht es mit offener Tuer am Platz. */
export function ride(f: Film, t: number): RidePose {
  // Der Motor zieht schon an, bevor die Aussenaufnahme beginnt: der Schnitt zeigt ein bereits rollendes Fahrzeug
  const m = t - 4.1,
    d = travel(m, f.speed),
    v = (travel(m + 0.05, f.speed) - travel(m - 0.05, f.speed)) / 0.1,
    a = (travel(m + 0.3, f.speed) - 2 * travel(m, f.speed) + travel(m - 0.3, f.speed)) / 0.09,
    // Zwei Achsen auf der Kurve bestimmen Lage und Richtung; so schneidet das Heck nicht durch Ecken
    ax = RIDE[f.kind].L * 0.3,
    p = along(f.path, d),
    front = along(f.path, d + ax),
    rear = d > ax ? along(f.path, d - ax) : { x: p.x - Math.cos(f.board[2]) * (ax - d), z: p.z + Math.sin(f.board[2]) * (ax - d) },
    h = d < 0.01 ? f.board[2] : Math.atan2(-(front.z - rear.z), front.x - rear.x);
  return {
    x: p.x,
    z: p.z,
    h,
    d,
    v,
    a,
    steer: clamp(angDiff(h, front.h) * 1.3, -0.5, 0.5),
    door: t < 0 ? 1 : 1 - smooth(3.3, 4.1, t),
    light: 1 - smooth(SHOT.dark, SHOT.dark + 0.5, t),
    gate: smooth(3.6, 5.6, t),
  };
}
/** Ort vor der Tuer (draussen) und auf der Stufe. */
export function doorAt(f: Film, out: number): { x: number; z: number } {
  const R = RIDE[f.kind],
    [x, z, h] = f.board,
    c = Math.cos(h),
    s = Math.sin(h),
    // Lastwagen: hinten an der Ladeflaeche; sonst seitlich
    lx = f.kind === 'truck' ? R.door - out : R.door,
    lz = f.kind === 'truck' ? 0 : f.side * (R.w + out);
  return { x: x + lx * c + lz * s, z: z - lx * s + lz * c };
}
