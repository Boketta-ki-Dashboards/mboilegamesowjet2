import { rng } from '../engine/math';
import { Frame, type WorldBuilder } from './builder';
import type { Floor } from './collision';
import { D } from './kit-daily';

/** Wo ein Gegenstand steht: frei auf dem Boden, aussen an der Hauswand oder innen an der Wand eines Raums. */
type Where = 'ground' | 'facade' | 'room';
export interface DailyDef {
  id: number;
  name: string;
  /** Breite, Tiefe, Hoehe in Metern */ size: [number, number, number];
  where: Where;
  /** Koerper fuer die Kollision; false = haengt an der Wand */ solid: boolean;
  act?: 'water' | 'arrow' | 'radio';
  /** Unterkante haengender Dinge (fuer die Fensterpruefung) */ y0?: number;
  /** Der Sache nach schon im Spiel; dies ist die geforderte neue Ergaenzung */ extra?: string;
}
const g = (id: number, name: string, size: [number, number, number], o: Partial<DailyDef> = {}): DailyDef => ({
    id,
    name,
    size,
    where: 'ground',
    solid: true,
    ...o,
  }),
  w = (id: number, name: string, size: [number, number, number], where: Where, o: Partial<DailyDef> = {}): DailyDef => ({
    id,
    name,
    size,
    where,
    solid: false,
    ...o,
  });
export const DAILY: readonly DailyDef[] = [
  g(1, 'Mineralwasserautomat mit Münzeinwurf, Glas und Spülmulde', [0.9, 0.7, 1.96], {
    act: 'water',
    extra: 'neben den einfachen Automaten seit 0.9',
  }),
  g(2, 'Gelbes Kwasfass auf Anhänger', [3.4, 1.3, 1.75]),
  g(3, 'Milchverkaufsstand mit Theke, Klappe und Kisten', [3.4, 2.3, 2.5], { extra: 'neben dem begehbaren Milchladen in Workuta' }),
  g(4, 'Milchkannen aus Aluminium', [0.9, 0.5, 0.7]),
  g(5, 'Drahtkasten mit Glasflaschen', [0.95, 0.4, 0.3], { extra: 'neben den Flaschenkästen aus 0.9.1' }),
  g(6, 'Brotwagen mit einschiebbaren Holzblechen', [1.02, 0.7, 1.86]),
  g(7, 'Mechanische Ladenwaage mit Zifferblatt', [1.0, 0.68, 1.5]),
  w(8, 'Einkaufsnetz mit Einkäufen', [0.34, 0.26, 0.6], 'facade', { y0: 0.66 }),
  g(9, 'Zeitungsvitrine, beidseitig', [2.1, 0.5, 2.3]),
  g(10, 'Fahrbarer Eiswagen mit Schirm', [1.5, 1.0, 2.4]),
  g(11, 'Telefonhaube mit schwerem Hörer', [1.0, 0.8, 2.2], { extra: 'neben den Telefonzellen seit 0.9' }),
  g(12, 'Blauer Postkasten mit Leerungsschild', [0.54, 0.4, 1.5], { extra: 'neben den Wandbriefkästen seit 0.9.1' }),
  g(13, 'Emaillierte Haltestellensäule mit Liniennummern', [0.6, 0.45, 2.7]),
  g(14, 'Mechanischer Fahrscheinentwerter', [0.3, 0.3, 2.2], { solid: false }),
  g(15, 'Zeitkartenkasten zur Selbstbedienung', [0.4, 0.3, 1.4], { solid: false }),
  w(16, 'Abfahrtstafel mit fallenden Zeilen', [1.66, 0.2, 0.95], 'facade', { y0: 1.66 }),
  w(17, 'Runde Uhr mit Minutenzeiger am Ausleger', [0.7, 0.9, 0.9], 'facade', { y0: 2.05 }),
  w(18, 'Gepäckschließfächer mit Nummern', [2.0, 0.55, 1.9], 'room', { solid: true }),
  g(19, 'Zweiachsiger Gepäckwagen mit Koffern', [2.4, 0.96, 1.15]),
  g(20, 'Bus der Linie 8 mit betretbarem Innenraum', [9.2, 2.7, 2.8]),
  g(21, 'Teppichklopfstange mit Teppichen', [2.6, 0.5, 1.7]),
  g(22, 'Niedriges Stahlkarussell', [2.0, 2.0, 0.9]),
  g(23, 'Metallrakete zum Klettern', [2.7, 2.7, 4.2]),
  g(24, 'Wippe aus Holz und Stahl', [2.8, 0.7, 1.1]),
  g(25, 'Kinderwagen mit Stoffverdeck', [1.1, 0.6, 1.15]),
  w(26, 'Teppich auf einem verglasten Balkon', [2.4, 1.0, 2.4], 'facade', { y0: 2.66 }),
  g(27, 'Wäscheleine mit Klammern', [3.6, 1.0, 2.0], { extra: 'neben den Leinen aus 0.9.1' }),
  g(28, 'Dominotisch mit Spielsteinen', [1.5, 1.7, 0.84]),
  w(29, 'Eingangsbrett mit handgeschriebenen Zetteln', [1.14, 0.1, 0.9], 'facade', { y0: 1.12 }),
  w(30, 'Abgenutzte Holzski mit Stöcken', [0.6, 0.34, 2.02], 'room', { solid: true }),
  w(31, 'Wand aus nummerierten Metallbriefkästen', [1.36, 0.24, 0.9], 'room', { y0: 0.9 }),
  w(32, 'Zählerschrank mit Porzellansicherungen', [0.9, 0.6, 0.85], 'room', { y0: 1.1 }),
  w(33, 'Gussheizkörper mit Entlüftungsventil', [1.3, 0.26, 0.8], 'room', { solid: true }),
  w(34, 'Küchenradio mit Stofffront und beleuchteter Skala', [0.7, 0.32, 0.5], 'room', { y0: 1.25, act: 'radio' }),
  w(35, 'Standfernseher im Holzgehäuse', [0.8, 0.52, 1.44], 'room', { solid: true }),
  w(36, 'Musterteppich als Wandbehang', [2.0, 0.05, 1.36], 'room', { y0: 0.94 }),
  w(37, 'Garderobe mit Filzstiefeln und Mänteln', [1.36, 0.42, 2.16], 'room', { solid: true }),
  w(38, 'Küchentisch mit Wachstuch', [1.26, 0.86, 0.88], 'room', { solid: true }),
  w(39, 'Emaillierter Teekessel auf dem Kocher', [0.62, 0.44, 1.16], 'room', { solid: true }),
  g(40, 'Stapel alter Koffer mit Anhängern', [0.9, 0.54, 0.68]),
  g(41, 'Ehrentafel mit fiktiven Porträts', [2.5, 0.2, 2.3], { extra: 'neben den Ehrentafeln seit 0.9' }),
  g(42, 'Keramikmosaik mit Bergleuten und Förderturm', [3.5, 0.24, 2.5], { extra: 'neben den Mosaikwänden seit 0.9' }),
  w(43, 'Relief mit Hammer, Sichel und Ähren', [2.7, 0.12, 1.1], 'facade', { y0: 1.96 }),
  w(44, 'Stofffahne mit gefasstem Stern und gesticktem Emblem', [1.3, 0.4, 2.8], 'room', { solid: true }),
  w(45, 'Wandlautsprecher unter einem Blechdach', [0.64, 0.7, 0.9], 'facade', { y0: 2.0 }),
  g(46, 'Pförtnerhäuschen mit Schranke und Telefon', [3.6, 2.0, 2.5]),
  g(47, 'Rollbarer Schweißwagen mit Schläuchen', [1.3, 1.3, 1.45]),
  g(48, 'Fernwärmeleitung mit Dehnungsbogen', [5.3, 1.0, 2.9], { extra: 'neben den Leitungen seit 0.9' }),
  g(49, 'Baustellenleuchte mit Drahtkorb und Kabeltrommel', [1.6, 0.8, 1.95]),
  g(50, 'Von Hand umstellbarer Richtungspfeil', [1.1, 0.4, 2.05], { act: 'arrow' }),
];
/** Ein gestalteter Ort: Hof, Eingang oder Betrieb; die Dinge darin gehoeren zusammen. */
export interface Scene {
  kind: 'hof' | 'eingang' | 'betrieb' | 'innen';
  ids: number[];
  /** Bevorzugte Raeume je Gegenstand (nur innen) */ zones?: number[][];
}
/** Drei neue Orte je Stadt, dazu Dinge in vorhandenen Raeumen. Auswahl nach Klima und Aufgabe der Stadt. */
export const SCENES: Record<number, Scene[]> = {
  1: [
    { kind: 'hof', ids: [21, 24] },
    { kind: 'eingang', ids: [29, 45] },
    { kind: 'betrieb', ids: [42, 48] },
    { kind: 'innen', ids: [32, 30, 37], zones: [[2, 1], [5], [4, 6]] },
  ],
  2: [
    { kind: 'hof', ids: [23, 25] },
    { kind: 'eingang', ids: [43, 29] },
    { kind: 'betrieb', ids: [47, 49] },
    { kind: 'innen', ids: [33, 44, 31], zones: [[2, 3], [4], [3, 2]] },
  ],
  3: [
    { kind: 'hof', ids: [22, 27] },
    { kind: 'eingang', ids: [17, 8] },
    { kind: 'betrieb', ids: [19, 40, 12] },
    { kind: 'innen', ids: [37, 34], zones: [[2], [4, 2]] },
  ],
  4: [
    { kind: 'hof', ids: [28, 21] },
    { kind: 'eingang', ids: [8, 45] },
    { kind: 'betrieb', ids: [1, 9, 11] },
    {
      kind: 'innen',
      ids: [38, 39, 36],
      zones: [[1, 4], [4], [4]],
    },
  ],
  5: [
    { kind: 'hof', ids: [24, 22] },
    { kind: 'eingang', ids: [43, 26] },
    { kind: 'betrieb', ids: [2, 1, 13] },
    {
      kind: 'innen',
      ids: [18, 44],
      zones: [
        [4, 5],
        [4, 5],
      ],
    },
  ],
  6: [
    { kind: 'hof', ids: [28, 12] },
    { kind: 'eingang', ids: [16, 45] },
    { kind: 'betrieb', ids: [46, 50, 41] },
    {
      kind: 'innen',
      ids: [33, 18],
      zones: [
        [1, 2],
        [5, 8],
      ],
    },
  ],
  7: [
    { kind: 'hof', ids: [23, 27] },
    { kind: 'eingang', ids: [26, 29] },
    { kind: 'betrieb', ids: [20] },
    { kind: 'betrieb', ids: [3, 13] },
    {
      kind: 'innen',
      ids: [31, 32],
      zones: [
        [4, 5],
        [5, 4],
      ],
    },
  ],
  8: [
    { kind: 'hof', ids: [21, 25] },
    { kind: 'eingang', ids: [29, 17] },
    { kind: 'betrieb', ids: [6, 7, 5] },
    { kind: 'innen', ids: [36, 35, 30], zones: [[2], [4], [2, 4]] },
  ],
  9: [
    { kind: 'hof', ids: [22, 28] },
    { kind: 'eingang', ids: [26, 8] },
    { kind: 'betrieb', ids: [10, 11, 4] },
    {
      kind: 'innen',
      ids: [35, 39],
      zones: [
        [2, 4],
        [4, 2],
      ],
    },
  ],
  10: [
    { kind: 'hof', ids: [23, 24] },
    { kind: 'eingang', ids: [17, 16] },
    { kind: 'betrieb', ids: [1, 2, 9] },
    { kind: 'innen', ids: [34, 38, 44], zones: [[5], [5], [3, 5]] },
  ],
  // Omsk uebernimmt Magadans Lebensmittel: Brotwagen, Waage, Flaschenkasten
  19: [
    { kind: 'hof', ids: [21, 25] },
    { kind: 'eingang', ids: [29, 17] },
    { kind: 'betrieb', ids: [6, 7, 5] },
    {
      kind: 'innen',
      ids: [37, 33],
      zones: [
        [1, 2],
        [5, 7, 3],
      ],
    },
  ],
  20: [
    { kind: 'hof', ids: [28, 24] },
    { kind: 'eingang', ids: [43, 8] },
    { kind: 'betrieb', ids: [10, 11, 9] },
    { kind: 'innen', ids: [39, 44, 31], zones: [[2], [1, 8], [3, 1]] },
  ],
};
/** Stellen, die zwar frei aussehen, aber hinter einer Absperrung liegen (x, z, Radius); daily.test.ts prueft die Erreichbarkeit. */
const BLOCKED: Record<number, [number, number, number][]> = {
  4: [
    [-68, -4, 16],
    [-48, -9, 9],
  ],
};
/** Tatsaechlich gesetzter Gegenstand; daraus entsteht die Liste in docs/ALLTAG.md. */
export interface Placed {
  id: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  zone: number;
  scene: Scene['kind'];
}
const def = (id: number): DailyDef => DAILY[id - 1];
/** Setzt die Orte einer Stadt. Laeuft nach dress(), haelt alle Wege, Tueren, Plakate und Verstecke frei. */
export function daily(b: WorldBuilder, num: number, seed: number): void {
  const S = SCENES[num];
  if (!S || !b.paths.length) return;
  const r = rng(seed ^ 0xda11),
    keep: [number, number, number][] = [
      ...b.posters.map((p): [number, number, number] => [p.x, p.z, 3.6]),
      ...b.lockers.map((p): [number, number, number] => [p.x, p.z, 2.4]),
      ...b.doors.map((p): [number, number, number] => [p.x, p.z, p.locked ? 9 : 3.4]),
      ...b.batteries.map((p): [number, number, number] => [p.x, p.z, 2]),
      ...b.devices.map((p): [number, number, number] => [p.x, p.z, 3]),
      ...b.keep,
      ...(BLOCKED[num] ?? []),
      [b.spawn.x, b.spawn.z, 5],
      [b.exit.x, b.exit.z, 12],
    ],
    near = (x: number, z: number, R: number): boolean => keep.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + R);
  const put = (d: DailyDef, f: Frame, zone: number, scene: Scene['kind']): void => {
    b.within(zone, () => {
      if (d.id === 4)
        for (const [x, a] of [
          [-0.24, 0.2],
          [0.22, 1],
        ] as const)
          D[4](b, f.sub(x, 0, x * 0.3, a), r);
      else if (d.id === 5)
        for (const [x, y] of [
          [-0.24, 0],
          [0.24, 0],
          [-0.2, 0.28],
        ] as const)
          D[5](b, f.sub(x, y, 0, y ? 0.06 : 0), r);
      else D[d.id](b, f, r);
      if (d.id === 20) bus(b, f);
      else if (d.id === 3) {
        // Offen nach vorn und zur Seite: zwei Auswege
        for (const s of [-1, 1]) b.solid(f, s * 1.5, -0.7, 0.12, 1.0, 0, 2.4);
        b.solid(f, -0.35, 0.3, 2.3, 0.6, 0, 1.08, { see: true });
        b.solid(f, -0.5, -0.78, 1.7, 0.4, 0, 0.5, { see: true });
        b.roofMask(f, 0, -0.05, 3.4, 2.2, 2.4);
      } else if (d.id === 46) {
        b.solid(f, 0, 0, 1.64, 1.56, 0, 2.4);
        b.solid(f, 1.25, 0.5, 0.24, 0.24, 0, 1.1, { see: true });
      } else if (d.id === 48) {
        for (const s of [-1, 1]) b.solid(f, s * 1.75, 0, 1.75, 0.9, 0, 0.9, { see: true });
      } else if (d.solid)
        b.solid(f, 0, d.where === 'room' ? d.size[1] / 2 : 0, d.size[0] * 0.94, d.size[1] * 0.9, 0, d.size[2], {
          see: d.size[2] < 1.3 || [13, 23, 27].includes(d.id),
        });
      if (d.act === 'water') b.device('water', f, 0, 1.0, 0.24, 0);
      else if (d.act === 'arrow') b.device('arrow', f, 0, 1.44, 0.14, 0);
      else if (d.act === 'radio') b.device('radio', f, 0, 1.6, 0.3, 0);
    });
    b.daily.push({ id: d.id, x: f.x, y: f.y, z: f.z, yaw: f.yaw, zone, scene });
    // Entwerter und Zeitkartenkasten haengen im Bus an den Stangen
    if (d.id === 20)
      for (const [id, x] of [
        [14, -1.2],
        [15, 1.4],
      ] as const)
        b.daily.push({ id, x: f.px(x, 0.5), y: f.y + 0.42, z: f.pz(x, 0.5), yaw: f.yaw + Math.PI, zone, scene });
    keep.push([f.x, f.z, d.size[0] / 2]);
  };
  for (const s of S) {
    if (s.kind === 'innen') s.ids.forEach((id, i) => room(b, def(id), r, s.zones?.[i] ?? [], put));
    else if (s.kind === 'eingang') facade(b, s.ids.map(def), r, near, put);
    else ground(b, s, r, near, put);
  }
}
type Near = (x: number, z: number, R: number) => boolean;
type Put = (d: DailyDef, f: Frame, zone: number, scene: Scene['kind']) => void;
/** Innenraum des Busses: Boden mit einer Stufe, Waende mit zwei Tueren, Sitze. */
function bus(b: WorldBuilder, f: Frame): void {
  const F = 0.42;
  b.walk(f, 0, 0, 9, 2.5, F, F, 'metal');
  for (const x of [0, 3.75]) b.walk(f, x, 1.45, 1.7, 0.46, 0.22, 0.22, 'metal');
  b.solid(f, 0, -1.25, 9.1, 0.12, 0, 2.8, { see: true });
  for (const [a, c] of [
    [-4.5, -0.62],
    [0.62, 3.2],
    [4.3, 4.5],
  ] as const)
    b.solid(f, (a + c) / 2, 1.25, c - a, 0.12, 0, 2.8, { see: true });
  for (const s of [-1, 1]) b.solid(f, s * 4.5, 0, 0.12, 2.5, 0, 2.8, { see: true });
  b.solid(f, -1.2, -0.76, 5.3, 0.84, F, F + 0.9, { see: true });
  b.solid(f, 3.4, -0.7, 0.8, 0.6, F, F + 1, { see: true });
  b.roofMask(f, 0, 0, 9, 2.5, 2.7);
}
const seg = (x: number, z: number, a: [number, number], c: [number, number]): number => {
  const vx = c[0] - a[0],
    vz = c[1] - a[1],
    t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz || 1)));
  return Math.hypot(x - a[0] - vx * t, z - a[1] - vz * t);
};
/** Freier Platz neben einem Weg: so nah, dass man ihn sieht, so weit, dass er nichts verstellt. */
function ground(b: WorldBuilder, s: Scene, r: () => number, near: Near, put: Put): void {
  const L = s.ids.map(def),
    gapX = 1.3,
    W = L.reduce((a, d) => a + d.size[0], 0) + gapX * (L.length - 1),
    T = Math.max(...L.map((d) => d.size[1]));
  const walls = b.mapPolys.filter((m) => m.kind === 'building'),
    home = (x: number, z: number): number =>
      Math.min(...walls.flatMap((m) => m.pts.map((q, i) => seg(x, z, q, m.pts[(i + 1) % m.pts.length]))));
  for (const tight of [0, 1, 2]) {
    for (let i = 0; i < 900; i++) {
      const p = b.paths[Math.floor(r() * b.paths.length)],
        k = Math.floor(r() * (p.pts.length - 1)),
        [a, c] = [p.pts[k], p.pts[k + 1]],
        l = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (l < 4) continue;
      const t = r(),
        q = r() < 0.5 ? -1 : 1,
        nx = (-(c[1] - a[1]) / l) * q,
        nz = ((c[0] - a[0]) / l) * q,
        e = p.w / 2 + T / 2 + 0.7 + r() * (5 + tight * 5),
        x = a[0] + (c[0] - a[0]) * t + nx * e,
        z = a[1] + (c[1] - a[1]) * t + nz * e,
        yaw = Math.atan2(-nx, -nz),
        f = new Frame(x, 0, z, yaw),
        H: number[] = [];
      // Hofdinge gehoeren vor die Haeuser, nicht auf den Platz
      if (home(x, z) > (s.kind === 'hof' ? 9 : 16) + tight * 7) continue;
      let ok = true;
      // Ganze Grundflaeche samt Laufrand pruefen
      for (let u = -W / 2 - 0.7; ok && u <= W / 2 + 0.7; u += 0.55)
        for (let v = -T / 2 - 0.7; ok && v <= T / 2 + 0.7; v += 0.55) {
          const px = f.px(u, v),
            pz = f.pz(u, v),
            y = b.baseH(px, pz),
            G = b.col.ground(px, pz, y + 0.6);
          H.push(b.col.height(px, pz));
          if (G.zone || Math.abs(G.y - b.col.height(px, pz)) > 0.05 || !b.col.clear(px, pz, 0.3, G.y, 3.2).ok) ok = false;
        }
      if (!ok || near(x, z, Math.max(W, T) / 2) || Math.max(...H) - Math.min(...H) > 0.22 + tight * 0.12) continue;
      const corners = [
        [-W / 2, -T / 2],
        [W / 2, -T / 2],
        [W / 2, T / 2],
        [-W / 2, T / 2],
        [0, 0],
        [-W / 4, 0],
        [W / 4, 0],
      ];
      if (
        corners.some(([u, v]) =>
          b.paths.some((g2) => g2.pts.some((_, m) => m > 0 && seg(f.px(u, v), f.pz(u, v), g2.pts[m - 1], g2.pts[m]) < g2.w / 2 + 0.35)),
        )
      )
        continue;
      let u = -W / 2;
      for (const d of L) {
        const cx = u + d.size[0] / 2,
          gx = f.px(cx, 0),
          gz = f.pz(cx, 0);
        put(d, new Frame(gx, b.col.height(gx, gz), gz, yaw + (d.size[0] > 3 || d.size[1] < 0.6 ? 0 : (r() - 0.5) * 0.5)), 0, s.kind);
        u += d.size[0] + gapX;
      }
      return;
    }
  }
}
/** Hauswand ohne Fenster, Tuer oder Plakat an dieser Stelle; mehrere Dinge nebeneinander an derselben Wand. */
function facade(b: WorldBuilder, L: DailyDef[], r: () => number, near: Near, put: Put): void {
  const E: { x: number; z: number; nx: number; nz: number; l: number }[] = [];
  for (const m of b.mapPolys)
    if (m.kind === 'building' || m.kind === 'culture') {
      const cx = m.pts.reduce((a, q) => a + q[0], 0) / m.pts.length,
        cz = m.pts.reduce((a, q) => a + q[1], 0) / m.pts.length;
      m.pts.forEach((p, i) => {
        const q = m.pts[(i + 1) % m.pts.length],
          l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        let nx = (q[1] - p[1]) / l,
          nz = -(q[0] - p[0]) / l;
        if ((p[0] + nx - cx) ** 2 + (p[1] + nz - cz) ** 2 < (p[0] - nx - cx) ** 2 + (p[1] - nz - cz) ** 2) [nx, nz] = [-nx, -nz];
        for (let t = 1.2; t < l - 1.2; t += 0.35)
          E.push({ x: p[0] + ((q[0] - p[0]) * t) / l, z: p[1] + ((q[1] - p[1]) * t) / l, nx, nz, l });
      });
    }
  const fits = (d: DailyDef, e: (typeof E)[number]): number | null => {
    const y = b.baseH(e.x + e.nx, e.z + e.nz),
      tx = e.nz,
      tz = -e.nx,
      h0 = d.y0 ?? 0,
      h1 = h0 + d.size[2];
    if (near(e.x, e.z, d.size[0] / 2 + 0.2) || Math.abs(b.col.height(e.x + e.nx * 0.8, e.z + e.nz * 0.8) - y) > 0.5) return null;
    for (const u of [-1, 0, 1]) {
      const x = e.x + tx * u * d.size[0] * 0.5,
        z = e.z + tz * u * d.size[0] * 0.5;
      // Dahinter muss Mauer sein, davor Platz zum Stehen
      for (const v of [h0 + 0.1, (h0 + h1) / 2, h1 - 0.1])
        if (b.col.los(x + e.nx * 0.12, y + v, z + e.nz * 0.12, x - e.nx * 0.5, y + v, z - e.nz * 0.5)) return null;
      const G = b.col.ground(x + e.nx * 1.0, z + e.nz * 1.0, y + 0.5);
      if (G.zone || !b.col.clear(x + e.nx * 1.0, z + e.nz * 1.0, 0.45, G.y, 2.4).ok) return null;
    }
    if (
      b.panes.some(
        (q) =>
          Math.abs((q.x - e.x) * e.nx + (q.z - e.z) * e.nz) < 0.8 &&
          Math.abs((q.x - e.x) * tx + (q.z - e.z) * tz) < (q.w + d.size[0]) / 2 + 0.06 &&
          q.y - q.h / 2 < y + h1 &&
          q.y + q.h / 2 > y + h0,
      )
    )
      return null;
    // Sichtbar von einem Weg aus
    if (!b.paths.some((p) => p.pts.some((_, m) => m > 0 && seg(e.x + e.nx * 2, e.z + e.nz * 2, p.pts[m - 1], p.pts[m]) < p.w / 2 + 9)))
      return null;
    return b.col.height(e.x + e.nx * 0.7, e.z + e.nz * 0.7);
  };
  let last: { x: number; z: number } | null = null;
  for (const d of L) {
    const from = Math.floor(r() * E.length),
      order = E.map((_, i) => E[(i + from) % E.length]);
    if (last) order.sort((a, c) => Math.hypot(a.x - last!.x, a.z - last!.z) - Math.hypot(c.x - last!.x, c.z - last!.z));
    for (const e of order) {
      const y = fits(d, e);
      if (y === null) continue;
      put(d, new Frame(e.x + e.nx * 0.05, y, e.z + e.nz * 0.05, Math.atan2(e.nx, e.nz)), 0, 'eingang');
      last = e;
      break;
    }
  }
}
/** Wandstueck in einem vorhandenen Raum: Mauer dahinter, nichts davor, genug Platz zum Vorbeigehen. */
function room(b: WorldBuilder, d: DailyDef, r: () => number, pref: number[], put: Put): void {
  const F = b.col.floors.filter((q) => q.zone > 0 && q.h0 === q.h1 && q.hx > 0.9 && q.hz > 0.9),
    C: { f: Floor; x: number; z: number; nx: number; nz: number }[] = [];
  for (const q of F)
    for (const [ax, az, len, off] of [
      [0, 1, q.hx, -q.hz],
      [0, -1, q.hx, q.hz],
      [1, 0, q.hz, -q.hx],
      [-1, 0, q.hz, q.hx],
    ] as const)
      for (let t = -len + 0.3; t < len - 0.3; t += 0.3) {
        const lx = ax ? off : t,
          lz = ax ? t : off;
        C.push({ f: q, x: q.x + lx * q.c + lz * q.s, z: q.z - lx * q.s + lz * q.c, nx: ax * q.c + az * q.s, nz: -ax * q.s + az * q.c });
      }
  const from = Math.floor(r() * Math.max(1, C.length)),
    h0 = d.y0 ?? 0,
    rank = (z: number): number => (pref.includes(z) ? pref.indexOf(z) : 99),
    order = C.map((_, i) => C[(i + from) % C.length]).sort((a, c) => rank(a.f.zone) - rank(c.f.zone));
  for (const e of order) {
    const y = e.f.h0,
      tx = e.nz,
      tz = -e.nx;
    if (
      b.posters.some((p) => Math.hypot(p.x - e.x, p.z - e.z) < d.size[0] / 2 + 0.9) ||
      b.lockers.some((p) => Math.hypot(p.x - e.x, p.z - e.z) < d.size[0] / 2 + 0.8)
    )
      continue;
    if (
      b.doors.some((p) => Math.hypot(p.x - e.x, p.z - e.z) < d.size[0] / 2 + p.w / 2 + 0.5 && Math.abs(p.y - y) < 2) ||
      b.devices.some((p) => Math.hypot(p.x - e.x, p.z - e.z) < d.size[0] / 2 + 0.9)
    )
      continue;
    if (b.daily.some((p) => Math.hypot(p.x - e.x, p.z - e.z) < d.size[0] / 2 + def(p.id).size[0] / 2 + 0.4 && Math.abs(p.y - y) < 2))
      continue;
    // Nicht unter oder an einen Treppenlauf
    if (
      b.col.floors.some((q) => {
        if (q.zone !== e.f.zone || q.h0 === q.h1) return false;
        const u = e.x - q.x,
          v = e.z - q.z;
        return Math.abs(u * q.c - v * q.s) < q.hx + 0.3 && Math.abs(u * q.s + v * q.c) < q.hz + 0.3;
      })
    )
      continue;
    // Modelle ohne eigene Kollision (Garderoben, Pflanzen) und Tafeln stehen auch im Weg
    if (
      b.props.some(
        (p) =>
          p.zone === e.f.zone &&
          Math.hypot(p.m[12] - e.x, p.m[14] - e.z) < d.size[0] / 2 + 0.75 &&
          p.m[13] > y - 0.3 &&
          p.m[13] < y + h0 + d.size[2],
      )
    )
      continue;
    if (
      b.signs.some((p) => {
        if (p.zone !== e.f.zone) return false;
        const far = Math.hypot(p.m[12] - e.x, p.m[14] - e.z),
          dy = p.m[13] - y;
        // Tuerschilder mit Nummer stehen fuer eine Wohnungstuer, das Postschild fuer die Kaesten darunter
        if (/^\d+$/.test(p.text) && dy > 0 && dy < 2.6) return far < d.size[0] / 2 + 0.75;
        if (p.text === 'ПОЧТА' && dy > 0 && dy < 2.6) return far < d.size[0] / 2 + 0.85;
        return far < (d.size[0] + p.w) / 2 + 0.1 && Math.abs(dy - h0 - d.size[2] / 2) < (d.size[2] + p.h) / 2;
      })
    )
      continue;
    let ok = true;
    for (const u of [-0.5, -0.25, 0, 0.25, 0.5]) {
      const x = e.x + tx * u * d.size[0],
        z = e.z + tz * u * d.size[0];
      for (const v of [Math.max(0.2, h0), h0 + d.size[2] * 0.5, h0 + d.size[2] - 0.05])
        if (b.col.los(x + e.nx * 0.08, y + v, z + e.nz * 0.08, x - e.nx * 0.16, y + v, z - e.nz * 0.16)) ok = false;
      const g1 = b.col.ground(x + e.nx * (d.size[1] / 2 + 0.05), z + e.nz * (d.size[1] / 2 + 0.05), y + 0.1);
      if (g1.zone !== e.f.zone || Math.abs(g1.y - y) > 0.02) ok = false;
      // Koerperbreite vor dem Gegenstand bleibt frei
      for (const k of [Math.max(0.24, d.size[1] / 2), d.size[1] + 0.5])
        if (!b.col.clear(x + e.nx * k, z + e.nz * k, 0.2, y, 2).ok) ok = false;
      const top = y + h0 + d.size[2];
      if (!b.col.los(x + e.nx * 0.12, y + 0.4, z + e.nz * 0.12, x + e.nx * 0.12, top, z + e.nz * 0.12)) ok = false;
      if (!ok) break;
    }
    if (!ok) continue;
    put(d, new Frame(e.x + e.nx * 0.02, y, e.z + e.nz * 0.02, Math.atan2(e.nx, e.nz)), e.f.zone, 'innen');
    return;
  }
}
