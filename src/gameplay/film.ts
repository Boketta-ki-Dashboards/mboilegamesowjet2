import type { Pt2 } from './night';
import { angDiff, clamp, smooth } from '../engine/math';

/**
 * Abfahrtsfilm: was nach dem Ausgang geschieht, als reine Funktion der Zeit. Vier Einstellungen:
 * 0-2 s zur offenen Tuer, 2-5 s von der Rueckbank durch die Scheibe, 5-11 s das fahrende Fahrzeug und die Stadt von oben,
 * 11-13 s das Licht im Wagen erlischt. Gespeichert ist zu diesem Zeitpunkt laengst.
 */
export type RideKind = 'bus' | 'truck' | 'tram' | 'train' | 'ferry' | 'car' | 'sled';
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
  /** Die Kamera bleibt bis `until` (Filmzeit) am Anfangspunkt der Kranfahrt stehen und sieht dem Wagen nicht nach */ stay?: {
    look: V3;
    until: number;
  };
  /** Tor auf dem Fahrweg: im Spiel geschlossen, im Film offen */ gate?: { x: number; z: number; yaw: number; w: number };
  /** Nebel in der Fernsicht relativ zum Spiel */ fog?: number;
}
type V3 = [number, number, number];
/**
 * Einstellungen der Abfahrt: auf die Tuer zu, von innen (Tuer schliesst, Blick zurueck), an der Haltestelle mit dem anfahrenden
 * Fahrzeug, dann der Aufstieg ueber die Stadt.
 */
export const SHOT = { door: 0, inside: 2.6, pan: 4.2, out: 6.4, rise: 9.8, dark: 16.4, end: 17.8 };
/** Beginn der Fahrt und Zeitmass: Der Weg reicht so bis ins letzte Bild */
const DRIVE = 6.9,
  PACE = 0.76;
/** Laenge, halbe Breite, Ort der Tuer in Laengsrichtung, Einstiegshoehe, Radradius (0 = keine Raeder zu sehen). */
export const RIDE: Record<RideKind, { L: number; w: number; door: number; step: number; r: number; seat: V3 }> = {
  bus: { L: 9.2, w: 1.25, door: 3.25, step: 0.75, r: 0.46, seat: [-3.7, 1.95, -0.35] },
  tram: { L: 13, w: 1.25, door: 4.7, step: 0.8, r: 0.34, seat: [-5.4, 2.0, -0.35] },
  train: { L: 19, w: 1.45, door: 5.4, step: 1.05, r: 0.42, seat: [3.6, 2.2, -0.5] },
  truck: { L: 7.2, w: 1.15, door: -4.1, step: 1.05, r: 0.5, seat: [0.1, 2.05, 0.2] },
  ferry: { L: 21, w: 3.1, door: -1, step: 1.5, r: 0, seat: [-2.4, 3.1, -0.9] },
  // Aerosani: Kabine auf drei Kufen, Luftschraube am Heck
  sled: { L: 6.4, w: 0.95, door: 0.5, step: 0.55, r: 0, seat: [-1.2, 1.55, -0.3] },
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
  const S = sampled(P),
    n = S.length / 3;
  let left = Math.max(0, d);
  for (let i = 1; i < n; i++) {
    const l = S[i * 3 + 2];
    if (l >= left || i === n - 1) {
      const u = l ? Math.min(1, left / l) : 0,
        ax = S[i * 3 - 3],
        az = S[i * 3 - 2],
        dx = S[i * 3] - ax,
        dz = S[i * 3 + 1] - az;
      return { x: ax + dx * u, z: az + dz * u, h: Math.atan2(-dz, dx) };
    }
    left -= l;
  }
  return { x: P[0][0], z: P[0][1], h: 0 };
}
/** Stelle des Weges, die dem Punkt am naechsten liegt, und seine ganze Laenge; in einem Durchgang. */
export function locate(P: Pt2[], x: number, z: number): { at: number; length: number } {
  const S = sampled(P);
  let best = 1e18,
    at = 0,
    length = 0;
  for (let i = 1; i < S.length / 3; i++) {
    const ax = S[i * 3 - 3],
      az = S[i * 3 - 2],
      dx = S[i * 3] - ax,
      dz = S[i * 3 + 1] - az,
      l = S[i * 3 + 2],
      u = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))) : 0,
      e = (ax + dx * u - x) ** 2 + (az + dz * u - z) ** 2;
    if (e < best) [best, at] = [e, length + l * u];
    length += l;
  }
  return { at, length };
}
/** Abgetastete Kurve je Weg [x, z, Laenge des Stuecks]: Strassenbahn und Wolga fragen sie in jedem Schritt mehrfach ab. */
const curves = new WeakMap<Pt2[], Float64Array>();
function sampled(P: Pt2[]): Float64Array {
  const old = curves.get(P);
  if (old) return old;
  const q = (i: number): Pt2 => P[clamp(i, 0, P.length - 1)],
    out = [P[0][0], P[0][1], 0];
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b, c, e] = [q(i - 1), q(i), q(i + 1), q(i + 2)];
    for (let k = 1; k <= 14; k++) {
      const u = k / 14,
        f = (j: 0 | 1): number =>
          0.5 *
          (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * u ** 3),
        x = f(0),
        z = f(1),
        m = out.length;
      out.push(x, z, Math.hypot(x - out[m - 3], z - out[m - 2]));
    }
  }
  const S = Float64Array.from(out);
  curves.set(P, S);
  return S;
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
  const m = (t - DRIVE) * PACE,
    d = travel(m, f.speed),
    v = ((travel(m + 0.05, f.speed) - travel(m - 0.05, f.speed)) / 0.1) * PACE,
    a = ((travel(m + 0.3, f.speed) - 2 * travel(m, f.speed) + travel(m - 0.3, f.speed)) / 0.09) * PACE * PACE,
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
    door: t < 0 ? 1 : 1 - smooth(3.1, 3.9, t),
    light: 1 - smooth(SHOT.dark, SHOT.dark + 0.5, t),
    gate: smooth(6.4, 8.4, t),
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

interface Ground {
  baseH(x: number, z: number): number;
  col: {
    boxes: { x: number; z: number; c: number; s: number; hx: number; hz: number; y0: number; y1: number; on: boolean }[];
    los(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean;
  };
}
/**
 * Kameraplatz an der Haltestelle: auf der Seite der Tuer, mit freier Sicht auf Einstieg und Fahrzeug. Gerechnet statt von Hand
 * gesetzt, damit er auch stimmt, wenn sich eine Karte aendert.
 */
export function kerbside(f: Film, b: Ground, exit?: { x: number; z: number }): { x: number; y: number; z: number; ok: boolean } {
  const R = RIDE[f.kind],
    [bx, bz, h] = f.board,
    c = Math.cos(h),
    s = Math.sin(h),
    gy = f.y ?? b.baseH(bx, bz),
    d = doorAt(f, 1.2),
    door = f.kind === 'truck' ? -R.L / 2 : R.door,
    sea = f.kind === 'ferry',
    front = ride(f, SHOT.rise - 0.6),
    /** Ort auf dem Dach des stehenden Fahrzeugs: auf einem Boot sieht man die Tuer hinter der Kaimauer oft nicht */
    roof = [bx, gy + (sea ? 3.4 : 2.2), bz] as const,
    Q = b.col.boxes.filter((q) => q.on && Math.hypot(q.x - bx, q.z - bz) < 40 + Math.max(q.hx, q.hz)),
    hit = (x: number, y: number, z: number, m: number): boolean =>
      Q.some((q) => {
        if (q.y1 < y - m || q.y0 > y + m) return false;
        const dx = x - q.x,
          dz = z - q.z;
        return Math.abs(dx * q.c - dz * q.s) < q.hx + m && Math.abs(dx * q.s + dz * q.c) < q.hz + m;
      });
  let best = { x: d.x, y: gy + 2, z: d.z, ok: false },
    bs = -1e9;
  for (const along of [-9, -7, -5.5, 6, 8, -11, 10])
    for (const off of sea ? [3.4, 4.6, 6.2, 8, -10, -13] : [3.4, 4.6, 6.2, 8])
      for (const up of [1.55, 2.6, 4.2]) {
        const lx = door + along,
          lz = f.side * (off > 0 ? R.w + off : off - R.w),
          x = bx + lx * c + lz * s,
          z = bz - lx * s + lz * c,
          wet = b.baseH(x, z) < gy - 0.3,
          y = Math.max(b.baseH(x, z), wet ? gy : -99) + up;
        // Ueber dem Wasser nur an einem Anleger, nie in einer Wand
        if ((wet && !sea) || hit(x, y, z, 0.45)) continue;
        const see = (px: number, py: number, pz: number): number => (b.col.los(x, y, z, px, py, pz) ? 1 : 0),
          sd = see(d.x, gy + 1.2, d.z),
          sr = see(...roof);
        // Gitter, Zaeune und Gelaender versperren nicht die Sicht der Miliz, aber das Bild
        let bars = 0;
        for (const [tx, ty, tz] of [[d.x, gy + 1.2, d.z] as const, roof, [front.x, gy + 2, front.z] as const])
          for (let k = 1; k <= 12; k++) {
            const u = (k * 0.5) / Math.hypot(tx - x, tz - z);
            if (u < 1 && hit(x + (tx - x) * u, y + (ty - y) * u, z + (tz - z) * u, 0.08)) {
              bars++;
              break;
            }
          }
        const e = exit ? Math.hypot(x - exit.x, z - exit.z) : 99,
          score =
            sd * 5 +
            sr * 4 +
            see(front.x, gy + 2.4, front.z) * 2 -
            bars * 2.2 -
            (e < 4.5 ? (4.5 - e) * 1.4 : 0) -
            (along > 0 ? 0.6 : 0) -
            (up - 1.55) * 0.25 -
            Math.abs(Math.abs(off) - 4.6) * 0.1;
        if (score > bs) {
          bs = score;
          best = { x, y, z, ok: sd === 1 || (sea && sr === 1) };
        }
      }
  return best;
}
