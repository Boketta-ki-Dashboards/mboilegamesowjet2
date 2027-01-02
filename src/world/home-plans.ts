/**
 * Grundrisse der Wohnungen. Gerechnet wird in u (weg vom Treppenhaus) und v (von der Rueckseite zur Strasse), damit derselbe
 * Plan links und rechts gespiegelt passt. Alle Masse in Metern, Innenwaende 15 cm.
 */
export type RoomKind = 'hall' | 'living' | 'kitchen' | 'bed' | 'kid' | 'bath' | 'store' | 'study' | 'niche';
export interface PRoom {
  k: RoomKind;
  u0: number;
  u1: number;
  v0: number;
  v1: number;
}
export interface PLink {
  a: number;
  b: number;
  /** Tuerblatt oder offener Durchgang */ door: boolean;
  w?: number;
  /** Lage auf der gemeinsamen Wand, 0..1 */ at?: number;
}
export interface FlatPlan {
  id: string;
  rooms: PRoom[];
  links: PLink[];
}
/** Masse, in die ein Plan passen muss. */
export interface Fit {
  /** lichte Breite neben dem Treppenhaus */ w: number;
  /** lichte Tiefe des Hauses */ D: number;
  /** rechts: Mitte der Wohnungstuer; links: Vorderkante des Streifens hinter dem Treppenhaus */ v: number;
}
export const T = 0.15;
const R = (k: RoomKind, u0: number, u1: number, v0: number, v1: number): PRoom => ({ k, u0, u1, v0, v1 }),
  L = (a: number, b: number, door = false, at?: number, w?: number): PLink => ({ a, b, door, at, w });
type Maker = (f: Fit) => FlatPlan | null;
/** Rechte Wohnungen: Tuer in der Mitte der Schmalseite, Flur quer durch */
const right =
  (
    id: string,
    min: number,
    max: number,
    back: number,
    fn: (w: number, D: number, h0: number, h1: number, F: number, B: number) => Omit<FlatPlan, 'id'> | null,
  ): Maker =>
  ({ w, D, v }) => {
    const h0 = v - 0.76,
      h1 = v + 0.76,
      B = h0 - T,
      p = w < min || w > max || B < back ? null : fn(w, D, h0, h1, h1 + T, B);
    return p && { id, ...p };
  };
/** Linke Wohnungen: der Flur beginnt hinter dem Treppenhaus; S = Tiefe des hinteren Streifens (0 = keiner) */
const left =
  (id: string, min: number, max: number, fn: (w: number, D: number, h0: number, h1: number, F: number) => Omit<FlatPlan, 'id'>): Maker =>
  ({ w, D, v }) => {
    if (w < min || w > max) return null;
    const h0 = v - 1.56 < 1.7 ? 0 : v - 1.56,
      p = { id, ...fn(w, D, h0, v, v + T) };
    // Hinter dem Flur bleibt bei tiefen Haeusern ein Streifen: Kammer und, wo es reicht, ein Zimmer zum Hof
    if (h0 > 0) {
      const s = h0 - T,
        n = p.rooms.length,
        big = s > 3,
        cut = big ? 1.9 : 3;
      p.rooms.push(R('store', -2.3, 0.2, 0, s), R(big ? 'study' : 'store', 0.35, Math.min(w, big ? 4.6 : cut), 0, s));
      p.links.push(L(0, n, true), L(0, n + 1, big));
    }
    return p;
  };
export const HU = -2.3;
export const RIGHT: Maker[] = [
  // Eine Stube, Kueche und Bad nach hinten
  right('eins', 4.2, 6.9, 2, (w, D, h0, h1, F, B) => {
    const k = Math.min(2.7, w - 1.95);
    return {
      rooms: [R('hall', 0, w, h0, h1), R('living', 0, w, F, D), R('kitchen', 0, k, 0, B), R('bath', k + T, w, 0, B)],
      links: [L(0, 1), L(0, 2), L(0, 3, true)],
    };
  }),
  // Zwei Zimmer beiderseits des Flurs
  right('zwei', 6.9, 8.5, 2, (w, D, h0, h1, F, B) => {
    const l = w * 0.56,
      s = w - 4.9 > 1.3;
    return {
      rooms: [
        R('hall', 0, w, h0, h1),
        R('living', 0, l, F, D),
        R('bed', l + T, w, F, D),
        R('kitchen', 0, 2.8, 0, B),
        R('bath', 2.95, s ? 4.75 : w, 0, B),
        ...(s ? [R('store', 4.9, w, 0, B)] : []),
      ],
      links: [L(0, 1), L(0, 2, true), L(0, 3), L(0, 4, true), ...(s ? [L(0, 5, true)] : [])],
    };
  }),
  // Durchgangszimmer: man muss durch die Stube
  right('tram', 7.6, 11, 2, (w, D, h0, h1, F, B) => {
    const l = Math.min(5.4, w * 0.58);
    return {
      rooms: [
        R('hall', 0, 2.8, h0, h1),
        R('living', 0, l, F, D),
        R('living', 2.95, l, h0, F),
        R('bed', l + T, w, h0, D),
        R('kitchen', 0, 3, 0, B),
        R('bath', 3.15, 4.95, 0, B),
        R(B > 3 ? 'kid' : 'store', 5.1, w, 0, B),
      ],
      links: [L(0, 1), L(1, 3, true), L(0, 4), L(2, 5, true), L(3, 6, true)],
    };
  }),
  // Drei Zimmer
  right('drei', 8.5, 11, 3.2, (w, D, h0, h1, F, B) => {
    const l = w * 0.53;
    return {
      rooms: [
        R('hall', 0, w, h0, h1),
        R('living', 0, l, F, D),
        R('kid', l + T, w, F, D),
        R('kitchen', 0, 2.8, 0, B),
        R('bath', 2.95, 4.65, 0, B),
        R('bed', 4.8, w, 0, B),
      ],
      links: [L(0, 1), L(0, 2, true), L(0, 3), L(0, 4, true), L(0, 5, true)],
    };
  }),
  // Kommunalka: mehrere Mieter, eine Kueche
  right('kommunal', 8.5, 11, 2, (w, D, h0, h1, F, B) => {
    const s = (w - 2 * T) / 3;
    return {
      rooms: [
        R('hall', 0, w, h0, h1),
        R('living', 0, s, F, D),
        R('bed', s + T, 2 * s + T, F, D),
        R('kid', 2 * s + 2 * T, w, F, D),
        R('kitchen', 0, 3.7, 0, B),
        R('bath', 3.85, 5.6, 0, B),
        R('store', 5.75, w, 0, B),
      ],
      links: [L(0, 1, true), L(0, 2, true), L(0, 3, true), L(0, 4), L(0, 5, true), L(0, 6, true)],
    };
  }),
  // Grosse Wohnung mit Arbeitszimmer hinter einem breiten Durchgang
  right('kabinett', 8.5, 11, 2, (w, D, h0, h1, F, B) => {
    const l = w * 0.6;
    return {
      rooms: [
        R('hall', 0, 4.9, h0, h1),
        R('living', 0, l, F, D),
        R('study', l + T, w, F, D),
        R('kitchen', 0, 2.95, 0, B),
        R('bath', 3.1, 4.9, 0, B),
        R('bed', 5.05, w, 0, h1),
      ],
      links: [L(0, 1), L(1, 2, false, 0.5, 1.7), L(0, 3), L(0, 4, true), L(0, 5, true)],
    };
  }),
  // Flache alte Haeuser: hinter dem Flur bleibt nur Platz fuer Bad und Kammer
  right('flach', 8.5, 11, 1.2, (w, D, h0, h1, F, B) =>
    B > 2
      ? null
      : {
          rooms: [
            R('hall', 0, w, h0, h1),
            R('living', 0, 4.2, F, D),
            R('kitchen', 4.35, 6.9, F, D),
            R('bed', 7.05, w, F, D),
            R('bath', 0, 2.5, 0, B),
            R('store', 2.65, 5, 0, B),
          ],
          links: [L(0, 1), L(0, 2), L(0, 3, true), L(0, 4, true), L(0, 5, true)],
        },
  ),
  right('enfilade', 8.5, 11, 1.2, (w, D, h0, h1, F, B) =>
    B > 2
      ? null
      : {
          rooms: [
            R('hall', 0, 5.6, h0, h1),
            R('kitchen', 0, 2.8, F, D),
            R('living', 2.95, 6.6, F, D),
            R('study', 6.75, w, 0, D),
            R('bath', 0, 2.5, 0, B),
            R('store', 2.65, 5.6, 0, B),
          ],
          links: [L(0, 1), L(0, 2), L(2, 3, true, 0.8), L(0, 4, true), L(0, 5, true)],
        },
  ),
];
export const LEFT: Maker[] = [
  // Schmale Wohnung: Stube hinter Kueche, Schlafzimmer gefangen
  left('schmal', 4.2, 6.9, (w, D, h0, h1, F) => {
    const k = w - 2.5;
    return {
      rooms: [
        R('hall', HU, w, h0, h1),
        R('living', 0, k, F, F + 4.2),
        R('kitchen', k + T, w, F, F + 4.2),
        R('bed', 0, w - 1.95, F + 4.35, D),
        R('bath', w - 1.8, w, F + 4.35, D),
      ],
      links: [L(0, 1), L(0, 2), L(1, 3, true), L(2, 4, true)],
    };
  }),
  // Ecke: Kueche und Bad in der Mitte, zwei Zimmer zur Strasse
  left('ecke', 6.2, 11, (w, D, h0, h1, F) => {
    const m = F + 2.9,
      l = w * 0.56;
    return {
      rooms: [
        R('hall', HU, w, h0, h1),
        R('hall', 0, 1.45, h1, m),
        R('kitchen', 1.6, w - 1.95, F, m),
        R('bath', w - 1.8, w, F, m),
        R('living', 0, l, m + T, D),
        R('bed', l + T, w, m + T, D),
      ],
      links: [L(0, 2), L(0, 3, true), L(1, 4), L(4, 5, true)],
    };
  }),
  // Zwei Fluegel
  left('fluegel', 7, 11, (w, D, h0, h1, F) => {
    const l = w * 0.55;
    return {
      rooms: [
        R('hall', HU, w, h0, h1),
        R('living', 0, l, F, F + 4.3),
        R('kid', 0, l, F + 4.45, D),
        R('kitchen', l + T, w, F, F + 2.6),
        R('bed', l + T, w, F + 2.75, F + 5.75),
        R('bath', l + T, w, F + 5.9, D),
      ],
      links: [L(0, 1), L(1, 2, true), L(0, 3), L(1, 4, true, 0.8), L(2, 5, true)],
    };
  }),
  // Mittelgang mit Zimmern auf beiden Seiten
  left('gang', 8.3, 11, (w, D, h0, h1, F) => {
    const c = Math.round((w * 0.5 - 0.7) * 10) / 10;
    return {
      rooms: [
        R('hall', HU, w, h0, h1),
        R('hall', c, c + 1.4, h1, D),
        R('living', 0, c - T, F, F + 4.2),
        R('bed', 0, c - T, F + 4.35, D),
        R('kitchen', c + 1.55, w, F, F + 2.7),
        R('bath', c + 1.55, w, F + 2.85, F + 4.5),
        R('kid', c + 1.55, w, F + 4.65, D),
      ],
      links: [L(1, 2), L(1, 3, true), L(0, 4), L(1, 5, true), L(1, 6, true)],
    };
  }),
];
/** Alle Grundrisse, die links oder rechts eines Treppenhauses passen. */
export const plansFor = (side: 'r' | 'l', L: { r: number; l: number; d: number; f: { yaw: number } }): FlatPlan[] => {
  const f: Fit = { w: L[side] - 0.6, D: L.d - 0.6, v: side === 'r' ? L.d - 6.72 : L.d - 8.42 };
  return (
    (side === 'r' ? RIGHT : LEFT)
      .map((m) => m(f))
      .filter((p): p is FlatPlan => !!p && p.rooms.every((q) => q.u1 - q.u0 > 1 && q.v1 - q.v0 > 1))
      // Schraeg zum Wegenetz ist der schmale Mittelgang zu eng
      .filter((p) => p.id !== 'gang' || Math.abs(Math.sin(2 * L.f.yaw)) < 0.3)
  );
};
/** Lage einer Fensterachse im Grundriss */
export const uOf = (L: { bay0: number; bayW: number; bx: number }, side: 'r' | 'l', bay: number): number =>
  (side === 'r' ? 1 : -1) * (L.bay0 + bay * L.bayW - L.bx) - 2.05;
/** halbe Breite einer Oeffnung samt Mauerrest */ export const OPEN = 0.72;
const ROOMY: RoomKind[] = ['living', 'kitchen', 'bed', 'kid', 'study', 'hall'];
/** Hat das Zimmer an dieser Stelle der Aussenwand Platz fuer ein offenes Fenster oder eine Balkontuer? */
export const opensAt = (q: PRoom, h: { u: number; back: boolean; store?: boolean }, D: number): boolean =>
  (ROOMY.includes(q.k) || (!!h.store && q.k === 'store')) &&
  h.u > q.u0 + OPEN &&
  h.u < q.u1 - OPEN &&
  Math.abs(h.back ? q.v0 : q.v1 - D) < 0.01;
