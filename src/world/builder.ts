import type { TopplePlace } from './topple';
import type { Place } from './places';
import type { Placed } from './daily';
import type { Home } from './homes';
import { CollisionWorld, type Surface } from './collision';
import { type Mat, type RGB, def } from './materials';
import { clamp, lerp, rng, segDist, smooth, vnoise, type Rng } from '../engine/math';

export interface Batch {
  key: string;
  pos: number[];
  nor: number[];
  uv: number[];
  col: number[];
  idx: number[];
  mat: Mat;
  zone: number;
  cx: number;
  cz: number;
}
export type P3 = [number, number, number];
export interface LampDef {
  x: number;
  y: number;
  z: number;
  color: RGB;
  int: number;
  range: number;
  kind: 'street' | 'indoor' | 'window' | 'accent';
  group: string;
  zone: number;
  cone: boolean;
  phase: number;
}
export type SignStyle =
  | 'street'
  /** Strassenschild in Prag: rotes Email, weisse Schrift */
  | 'praha'
  | 'shop'
  | 'plate'
  | 'slogan'
  | 'neon'
  | 'board'
  | 'gold'
  | 'dark'
  | 'mosaic'
  | 'relief'
  | 'honor'
  | 'clock'
  | 'paper'
  | 'arrow'
  | 'prices'
  | 'calendar'
  | 'timetable'
  | 'news'
  /** Schwarz-Weiss-Foto: f0-f5 Gruppen, p0-p5 Portraets, m0 Mischa, s0 der Spieler, x0 verkratzt */
  | 'photo'
  /** Bildschirm: on, off */
  | 'tv'
  /** aufschabloniert: abgewetzte Farbe ohne Grund */
  | 'stencil'
  /** Schmutz- und Laufspuren */
  | 'grime'
  /** verwittertes Stoffbanner */
  | 'banner'
  /** Werktor-Emblem: Hammer und Sichel im Zahnkranz */
  | 'badge';
export interface SignDef {
  text: string;
  style: SignStyle;
  w: number;
  h: number;
  m: number[];
  zone: number;
}
export interface PropDef {
  name: string;
  m: number[];
  zone: number;
  tint?: RGB;
  bronze?: boolean;
}
export interface PosterSpot {
  n: number;
  x: number;
  y: number;
  z: number;
  nx: number;
  nz: number;
  yaw: number;
  w: number;
  h: number;
  zone: number;
  place: string;
}
export interface LockerDef {
  id: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  zone: number;
  /** Kleiderschrank statt Blechspind */ look?: 'wardrobe';
}
export interface DoorDef {
  id: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  w: number;
  h: number;
  /** flat = gepolsterte Wohnungstuer, home = weisse Zimmertuer, shelf = Buecherregal vor einem Durchgang */ style:
    'wood' | 'steel' | 'glass' | 'grate' | 'flat' | 'home' | 'shelf';
  double: boolean;
  box: number;
  /** exit: bis zur Flucht zu; gate: oeffnet und schliesst nur die Aufgabe */ locked: 'exit' | 'gate' | false;
  /** Zu welchem der beiden Ausgaenge das Tor gehoert; fehlt = 0 */ way?: number;
  zone: number;
}
/**
 * Ueberstieg (0.14): verbindet zwei Standpunkte beiderseits einer niedrigen Mauer oder eines offenen Fensters. `a` liegt auf der
 * Seite +z des Rahmens, `b` auf der Seite -z.
 */
export interface VaultDef {
  id: number;
  kind: 'wall' | 'window';
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** nutzbare Breite */ w: number;
  /** Hoehe der Kante ueber dem Boden */ h: number;
  a: { x: number; y: number; z: number };
  b: { x: number; y: number; z: number };
  zone: number;
}
/**
 * Oeffnung eines Raums nach draussen. Nur durch sie sieht man hinein und hinaus: Innenfenster sind undurchsichtige Bilder.
 * Die Darstellung blendet danach aus, was hinter Waenden liegt (render/visibility.ts). `yaw` zeigt nach draussen.
 */
export interface PortalDef {
  zone: number;
  /** Mitte */ x: number;
  y: number;
  z: number;
  yaw: number;
  w: number;
  h: number;
  /** Tuernummer oder -1 = immer offen */ door: number;
  /** Raum auf der anderen Seite; 0 = draussen */ to: number;
}
/** Bedienbares Geraet einer Stadtregel. */
export type DeviceKind =
  'valve' | 'bell' | 'clock' | 'phone' | 'plan' | 'sheet' | 'use' | 'water' | 'arrow' | 'radio' | 'hatch' | 'push' | 'fusebox';
export interface DeviceDef {
  id: number;
  kind: DeviceKind;
  x: number;
  y: number;
  z: number;
  yaw: number;
  zone: number;
  /** Name fuer die Aufgaben der Zusatzkampagne (kind 'use') */ name: string;
  /** Wo es wirkt: Dampfaustritt oder Ort, den die Miliz pruefen soll */ at: Node3;
  /** Abzweigung, die beim zweiten gleichen Versuch zuerst geprueft wird */ fork: Node3 | null;
  /** Kollision vorher / nachher (Klappe, Kiste); -1 = keine */ box?: [number, number];
}
export interface MapPoly {
  kind: 'building' | 'culture' | 'road' | 'path' | 'plaza' | 'water' | 'stairs' | 'fence' | 'room' | 'park' | 'rail';
  pts: [number, number][];
  w?: number;
}
export interface MapLabel {
  text: string;
  x: number;
  z: number;
  size: number;
  rot?: number;
}
export interface Node3 {
  x: number;
  y: number;
  z: number;
  yaw?: number;
}
export interface PathDef {
  pts: [number, number][];
  w: number;
  kind: 'road' | 'path' | 'pave' | 'gravel';
}
export interface ZoneDef {
  id: number;
  name: string;
  x: number;
  z: number;
  r: number;
  y0: number;
  y1: number;
  /** Hauptraum desselben Hauses: eine Wohnung gehoert zu ihrem Treppenhaus. Ohne Eintrag ist der Raum sein eigenes Haus */ house?: number;
}
/** Haus mit begehbarem Treppenhaus und Platz fuer Wohnungen; gefuellt in homes.ts. */
export interface Lot {
  /** Rahmen des Hauses: Mitte, +z = Strassenseite */ f: Frame;
  /** Mitte des Treppenhauses */ bx: number;
  w: number;
  d: number;
  /** Raum des Treppenhauses */ zone: number;
  /** erste Wohnungsnummer */ no: number;
  st: string;
  /** Fensterachsen: Mitte der ersten und Abstand */ bay0: number;
  bayW: number;
  bays: number;
  /** Breite rechts und links samt Aussenwand; 0 = keine Wohnung */ r: number;
  l: number;
  /** Offene Fenster im Hochparterre */ out: { side: 'r' | 'l'; face: 'front' | 'back'; bay: number }[];
  cfg: LotCfg;
}
/** Je Haus fest vorgegeben, weil die Fassade die Oeffnungen kennen muss, bevor die Wohnungen entstehen. */
export interface LotCfg {
  /** Moegliche Achsen fuer ein offenes Fenster im Hochparterre, je Seite: f3 = Strassenseite, Achse 3; b = Hofseite */ r?: string[];
  l?: string[];
  /** Laubengang im ersten Stock hinten: verbindet beide Wohnungen */ link?: boolean;
  /** Stahltreppe vom Laubengang in den Hof, auf der Seite der rechten oder linken Wohnung */ steps?: 'r' | 'l';
  /** Geschosse mit geheimem Durchgang hinter dem Treppenhaus */ pass?: number[];
  /** Keine Wohnung auf dieser Seite */ no?: 'r' | 'l';
}
/** Durchsuchbares Moebel. Das Gehaeuse steht im Raum, die beweglichen Teile zeichnet homeview.ts. */
export interface SearchDef {
  id: number;
  /** Nummer der Wohnung in `homes`; -1 = Nebenort ohne Bewohner */ home: number;
  kind: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  zone: number;
  /** Hoehe, auf die man blickt und greift */ eye: number;
  /** Abstand der Vorderkante von der Wand: x, y, z ist der Punkt an der Wand */ front: number;
  parts: SearchPart[];
}
export interface SearchPart {
  /** drawer = nach vorn, door = um die senkrechte Kante, lid = nach oben, slide = zur Seite */ how: 'drawer' | 'door' | 'lid' | 'slide';
  /** Mitte in Moebelkoordinaten */ x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  mat: Mat;
  tint: RGB;
  /** Angel links (-1) oder rechts (1) */ side?: 1 | -1;
  /** Weg in Metern bzw. Winkel */ to: number;
}
export interface BoxOpt {
  tint?: RGB;
  ry?: number;
  rx?: number;
  rz?: number;
  skip?: string;
  uv?: number;
}

/** Lokales Koordinatensystem (Position + Drehung um Y). */
export class Frame {
  readonly c: number;
  readonly s: number;
  constructor(
    readonly x: number,
    readonly y: number,
    readonly z: number,
    readonly yaw: number,
  ) {
    this.c = Math.cos(yaw);
    this.s = Math.sin(yaw);
  }
  px(x: number, z: number): number {
    return this.x + x * this.c + z * this.s;
  }
  pz(x: number, z: number): number {
    return this.z - x * this.s + z * this.c;
  }
  sub(x: number, y: number, z: number, yaw = 0): Frame {
    return new Frame(this.px(x, z), this.y + y, this.pz(x, z), this.yaw + yaw);
  }
}
export interface GroundMask {
  n: number;
  cell: number;
  x0: number;
  z0: number;
  data: Uint8Array;
}
export interface TerrainOpt {
  half: number;
  base?: (x: number, z: number) => number;
  drift: number;
  berm: number;
  ground: Surface;
  pathSurf: Surface;
  roadSurf: Surface;
}

export class WorldBuilder {
  readonly col: CollisionWorld;
  readonly r: Rng;
  batches = new Map<string, Batch>();
  lamps: LampDef[] = [];
  signs: SignDef[] = [];
  props: PropDef[] = [];
  posters: PosterSpot[] = [];
  lockers: LockerDef[] = [];
  doors: DoorDef[] = [];
  mapPolys: MapPoly[] = [];
  labels: MapLabel[] = [];
  landmarks: { x: number; z: number; name: string }[] = [];
  zones: ZoneDef[] = [{ id: 0, name: 'outside', x: 0, z: 0, r: 1e9, y0: -99, y1: 99 }];
  paths: PathDef[] = [];
  plazas: { pts: [number, number][]; kind: PathDef['kind'] }[] = [];
  roofs: { x: number; z: number; hx: number; hz: number; c: number; s: number; y: number }[] = [];
  flats: { x: number; z: number; hx: number; hz: number; c: number; s: number; y: number; m: number }[] = [];
  spawn: Node3 = { x: 0, y: 0, z: 0, yaw: 0 };
  /** Ausgang dieser Nacht. Gibt es zwei, setzt die Sitzung den gewaehlten ein; `exits` behaelt beide. */
  exit = { x: 0, y: 0, z: 0, r: 2.4 };
  exit2: { x: number; y: number; z: number; r: number } | null = null;
  exits: { x: number; y: number; z: number; r: number }[] = [];
  patrol: Node3[] = [];
  batteries: Node3[] = [];
  watch: Node3[] = [];
  animated: { kind: 'flag' | 'banner' | 'swing' | 'crane'; m: number[]; w: number; h: number; text?: string }[] = [];
  holes: { x0: number; x1: number; z0: number; z1: number }[] = [];
  /** Beleuchtete Fenster: einzeln schaltbar (Horrorereignisse, Ausfaelle). `k`/`v`: Stapel und erster Eckpunkt. */
  windows: { x: number; y: number; z: number; nx: number; nz: number; w: number; h: number; k: string; v: number; lit: boolean }[] = [];
  /** Klang- und Ereignisquellen: Telefonzelle, Radio, Lautsprecher, Schaukel, Dampf, Werk. */
  spots: {
    kind: 'phone' | 'radio' | 'speaker' | 'swing' | 'steam' | 'plant' | 'hum' | 'platform';
    x: number;
    y: number;
    z: number;
    zone: number;
  }[] = [];
  devices: DeviceDef[] = [];
  /** Haeuser mit Wohnungen und ihre festen Vorgaben (levels/types.ts setzt sie vor dem Bau) */ lots: Lot[] = [];
  lotCfg: readonly LotCfg[] = [];
  searches: SearchDef[] = [];
  /** Nebenorte 0.16 */ places: Place[] = [];
  /** Geparkte Wagen: Mitte, Drehung (Laengsachse = x) und Laenge */ cars: { x: number; z: number; yaw: number; L: number }[] = [];
  homes: Home[] = [];
  /** Wohnungen ohne passenden Grundriss; muss leer bleiben (tests/unit/homes.test.ts) */ misfit: string[] = [];
  /** Schmale Durchgaenge, die das Wegenetz sicher finden muss */ gates: { x: number; y: number; z: number; yaw: number; door: number }[] =
    [];
  /** Tuer-, Fenster- und Plakatwaende der Treppenhaeuser bleiben, wie sie waren */ private sink: Batch | null = null;
  /** Alle Fensterscheiben der Aussenwaende, auch dunkle */ panes: { x: number; y: number; z: number; w: number; h: number }[] = [];
  /** Gesetzte Alltagsgegenstaende, siehe daily.ts */ daily: Placed[] = [];
  /** Alltagsmotive aus 0.14, siehe life.ts */ life: { id: string; x: number; y: number; z: number; zone: number }[] = [];
  /** Ueberstiege: niedrige Mauern und offene Fenster */ vaults: VaultDef[] = [];
  /** Umwerfbare Hindernisse (0.17) */ topples: TopplePlace[] = [];
  /** Plaetze auf Bahnsteigbaenken: dort sitzt manchmal jemand, der nicht reist (spirits.ts) */ riders: {
    x: number;
    y: number;
    z: number;
    yaw: number;
  }[] = [];
  portals: PortalDef[] = [];
  /** Stellen, die frei bleiben muessen: Mischas Plaetze, Treffpunkte, Engstellen (x, z, Radius) */ keep: [number, number, number][] = [];
  zone = 0;
  mask!: GroundMask;
  hgrid!: { n: number; cell: number; x0: number; data: Float32Array };
  constructor(
    readonly terrain: TerrainOpt,
    seed: number,
  ) {
    this.r = rng(seed);
    const h = terrain.half;
    this.col = new CollisionWorld(
      (x, z) => {
        for (const q of this.holes) if (x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1) return -30;
        return this.hgrid ? this.sampleH(x, z) : this.rawHeight(x, z);
      },
      (x, z) => this.surfaceAt(x, z),
      { x0: -h, x1: h, z0: -h, z1: h },
    );
  }
  frame(x: number, z: number, yaw = 0, y?: number): Frame {
    return new Frame(x, y ?? this.baseH(x, z), z, yaw);
  }
  // ---------------------------------------------------------------- Zonen / Innenraeume
  room(name: string, f: Frame, lx: number, lz: number, r: number, h: number): number {
    const id = this.zones.length;
    this.zones.push({ id, name: this.tongue ? this.tongue(name) : name, x: f.px(lx, lz), z: f.pz(lx, lz), r, y0: f.y - 1, y1: f.y + h });
    return id;
  }
  /** Ruft fn auf, ohne dass etwas entsteht: haelt die Zufallsfolge gleich, wenn eine Oeffnung ersetzt wird. */
  mute(fn: () => void): void {
    const L = [this.windows, this.panes, this.lamps, this.signs, this.props] as unknown[][],
      n = L.map((q) => q.length),
      s = this.sink;
    this.sink = { key: '', pos: [], nor: [], uv: [], col: [], idx: [], mat: 'flat', zone: 0, cx: 0, cz: 0 };
    fn();
    this.sink = s;
    L.forEach((q, i) => (q.length = n[i]));
  }
  /** Nummer des Hauses, zu dem ein Raum gehoert. */
  house(zone: number): number {
    return this.zones[zone]?.house ?? zone;
  }
  within(zone: number, fn: () => void): void {
    const z = this.zone;
    this.zone = zone;
    fn();
    this.zone = z;
  }
  // ---------------------------------------------------------------- Geometrie
  private batch(mat: Mat, x: number, z: number): Batch {
    if (this.sink) return this.sink;
    // Die Fernkulisse teilt sich nur in Viertel, sonst kostet jede Haeuserzeile viele Zeichenaufrufe
    const c = mat === 'far' ? 1000 : 40,
      cx = this.zone ? 0 : Math.floor(x / c),
      cz = this.zone ? 0 : Math.floor(z / c),
      k = `${mat}|${this.zone}|${cx}|${cz}`;
    let b = this.batches.get(k);
    if (!b)
      this.batches.set(
        k,
        (b = { key: k, pos: [], nor: [], uv: [], col: [], idx: [], mat, zone: this.zone, cx: (cx + 0.5) * c, cz: (cz + 0.5) * c }),
      );
    return b;
  }
  spot(kind: (typeof this.spots)[number]['kind'], f: Frame, x: number, y: number, z: number): void {
    this.spots.push({ kind, x: f.px(x, z), y: f.y + y, z: f.pz(x, z), zone: this.zone });
  }
  /** Fensterscheibe in lokaler Ebene z, Blick nach +z; merkt sich ihre Eckpunkte. */
  pane(f: Frame, x: number, y: number, z: number, w: number, h: number, lit: boolean, tint: RGB, uv: number[]): void {
    const mat: Mat = lit ? 'winLit' : 'winDark',
      B = this.batch(mat, f.px(x - w / 2, z), f.pz(x - w / 2, z)),
      v = B.pos.length / 3;
    this.quad(f, mat, [x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z], {
      uv,
      tint,
    });
    if (!this.zone && w > 0.3) this.panes.push({ x: f.px(x, z), y: f.y + y, z: f.pz(x, z), w, h });
    if (!this.zone && lit && w > 0.4)
      this.windows.push({ x: f.px(x, z), y: f.y + y, z: f.pz(x, z), nx: f.s, nz: f.c, w, h, k: B.key, v, lit });
  }
  /** Viereck aus lokalen Punkten (gegen den Uhrzeigersinn von aussen gesehen). */
  quad(f: Frame, mat: Mat, a: P3, b: P3, c: P3, d: P3, o: { tint?: RGB; uv?: number[]; tints?: RGB[] } = {}): void {
    const B = this.batch(mat, f.px(a[0], a[2]), f.pz(a[0], a[2])),
      n = B.pos.length / 3,
      u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let nx = u[1] * v[2] - u[2] * v[1],
      ny = u[2] * v[0] - u[0] * v[2],
      nz = u[0] * v[1] - u[1] * v[0];
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    const wx = nx * f.c + nz * f.s,
      wz = -nx * f.s + nz * f.c,
      t = def(mat).tile,
      P = [a, b, c, d];
    for (let i = 0; i < 4; i++) {
      const p = P[i];
      B.pos.push(f.px(p[0], p[2]), f.y + p[1], f.pz(p[0], p[2]));
      B.nor.push(wx, ny, wz);
      const q = o.tints ? o.tints[i] : o.tint;
      if (q) B.col.push(q[0], q[1], q[2]);
      else B.col.push(1, 1, 1);
      if (o.uv) B.uv.push(o.uv[i * 2], o.uv[i * 2 + 1]);
      else if (Math.abs(ny) > 0.8) B.uv.push(p[0] / t, p[2] / t);
      else if (Math.abs(nx) > Math.abs(nz)) B.uv.push(p[2] / t, p[1] / t);
      else B.uv.push(p[0] / t, p[1] / t);
    }
    B.idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  /** Beliebiges Dreiecksnetz in lokalen Koordinaten. */
  mesh(f: Frame, mat: Mat, pos: number[], nor: number[], uv: number[], idx: number[], tint: RGB = [1, 1, 1]): void {
    const B = this.batch(mat, f.x, f.z),
      n = B.pos.length / 3;
    for (let i = 0; i < pos.length; i += 3) {
      B.pos.push(f.px(pos[i], pos[i + 2]), f.y + pos[i + 1], f.pz(pos[i], pos[i + 2]));
      B.nor.push(nor[i] * f.c + nor[i + 2] * f.s, nor[i + 1], -nor[i] * f.s + nor[i + 2] * f.c);
      B.col.push(tint[0], tint[1], tint[2]);
    }
    for (const v of uv) B.uv.push(v);
    for (const i of idx) B.idx.push(n + i);
  }
  /** Quader; cy = Mitte. skip: Flaechen weglassen ("b" unten, "t" oben, "k" hinten, "f" vorn, "l", "r"). */
  box(f: Frame, mat: Mat, cx: number, cy: number, cz: number, w: number, h: number, d: number, o: BoxOpt = {}): void {
    const x = w / 2,
      y = h / 2,
      z = d / 2,
      s = o.skip ?? '';
    const R = o.rx || o.ry || o.rz ? rotM(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0) : null;
    const p = (a: number, b: number, c: number): P3 => {
      a *= x;
      b *= y;
      c *= z;
      return R
        ? [cx + R[0] * a + R[1] * b + R[2] * c, cy + R[3] * a + R[4] * b + R[5] * c, cz + R[6] * a + R[7] * b + R[8] * c]
        : [cx + a, cy + b, cz + c];
    };
    const t = def(mat).tile * (o.uv ?? 1),
      U = (a: number, b: number, ou: number, ov: number): number[] => [
        ou / t,
        ov / t,
        (ou + a) / t,
        ov / t,
        (ou + a) / t,
        (ov + b) / t,
        ou / t,
        (ov + b) / t,
      ],
      q = { tint: o.tint };
    const F = (a: P3, b: P3, c: P3, e: P3, uv: number[]): void => this.quad(f, mat, a, b, c, e, { ...q, uv });
    if (!s.includes('f')) F(p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1), U(w, h, cx - x, cy - y));
    if (!s.includes('k')) F(p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1), U(w, h, cx - x, cy - y));
    if (!s.includes('r')) F(p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), U(d, h, cz - z, cy - y));
    if (!s.includes('l')) F(p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1), U(d, h, cz - z, cy - y));
    if (!s.includes('t')) F(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), U(w, d, cx - x, cz - z));
    if (!s.includes('b')) F(p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1), U(w, d, cx - x, cz - z));
  }
  /** Drehkoerper um die lokale Y-Achse: Profil [r, y] von unten nach oben. arc < 2PI fuer Teilkoerper. */
  lathe(
    f: Frame,
    mat: Mat,
    cx: number,
    cz: number,
    prof: [number, number][],
    seg = 12,
    tint?: RGB,
    a0 = 0,
    arc = Math.PI * 2,
    y0 = 0,
  ): void {
    const pos: number[] = [],
      nor: number[] = [],
      uv: number[] = [],
      idx: number[] = [],
      t = def(mat).tile;
    let L = 0;
    for (let i = 0; i < prof.length; i++) {
      const [r, y] = prof[i],
        q = prof[Math.min(i + 1, prof.length - 1)],
        p = prof[Math.max(i - 1, 0)],
        dy = q[1] - p[1],
        dr = q[0] - p[0],
        l = Math.hypot(dy, dr) || 1;
      if (i) L += Math.hypot(r - prof[i - 1][0], y - prof[i - 1][1]);
      for (let j = 0; j <= seg; j++) {
        const a = a0 + (arc * j) / seg,
          c = Math.sin(a),
          s = Math.cos(a);
        pos.push(cx + c * r, y0 + y, cz + s * r);
        nor.push((c * dy) / l, -dr / l, (s * dy) / l);
        uv.push((a * Math.max(r, 0.15)) / t, L / t);
      }
    }
    const n = seg + 1;
    for (let i = 0; i < prof.length - 1; i++)
      for (let j = 0; j < seg; j++) {
        const a = i * n + j,
          b = a + n;
        idx.push(a, a + 1, b + 1, a, b + 1, b);
      }
    this.mesh(f, mat, pos, nor, uv, idx, tint);
  }
  /** Wie cyl, aber cy ist die Mitte der Hoehe. */
  rod(f: Frame, mat: Mat, cx: number, cy: number, cz: number, r0: number, r1: number, h: number, seg = 10, tint?: RGB, cap = true): void {
    this.cyl(f, mat, cx, cy - h / 2, cz, r0, r1, h, seg, tint, cap);
  }
  /** Runde Scheibe mit Achse nach vorn (+z): Raeder, Manometer, Klingeln. cz ist die Mitte der Dicke d. */
  disc(f: Frame, mat: Mat, cx: number, cy: number, cz: number, r: number, d: number, seg = 14, tint?: RGB): void {
    const pos: number[] = [],
      nor: number[] = [],
      uv: number[] = [],
      idx: number[] = [],
      t = def(mat).tile;
    for (const s of [1, -1]) {
      const c = pos.length / 3;
      pos.push(cx, cy, cz + (s * d) / 2);
      nor.push(0, 0, s);
      uv.push(0, 0);
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        pos.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz + (s * d) / 2);
        nor.push(0, 0, s);
        uv.push((Math.cos(a) * r) / t, (Math.sin(a) * r) / t);
        if (i) idx.push(c, s > 0 ? c + i : c + i + 1, s > 0 ? c + i + 1 : c + i);
      }
    }
    const c = pos.length / 3;
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      for (const s of [1, -1]) {
        pos.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz + (s * d) / 2);
        nor.push(Math.cos(a), Math.sin(a), 0);
        uv.push((a * r) / t, (s * d) / 2 / t);
      }
      if (i) {
        const k = c + i * 2;
        idx.push(k - 2, k - 1, k + 1, k - 2, k + 1, k);
      }
    }
    this.mesh(f, mat, pos, nor, uv, idx, tint);
  }
  cyl(f: Frame, mat: Mat, cx: number, cy: number, cz: number, r0: number, r1: number, h: number, seg = 10, tint?: RGB, cap = true): void {
    const p: [number, number][] = [
      [r0, 0],
      [r1, h],
    ];
    if (cap) {
      p.unshift([0.001, 0]);
      p.push([0.001, h]);
      const e = 0.0005;
      this.lathe(
        f,
        mat,
        cx,
        cz,
        [
          [r0, 0],
          [r1, h],
        ],
        seg,
        tint,
        0,
        Math.PI * 2,
        cy,
      );
      this.lathe(
        f,
        mat,
        cx,
        cz,
        [
          [r1, h],
          [0.001, h + e],
        ],
        seg,
        tint,
        0,
        Math.PI * 2,
        cy,
      );
    } else this.lathe(f, mat, cx, cz, p, seg, tint, 0, Math.PI * 2, cy);
  }
  /** Rohr entlang lokaler Punkte. */
  tube(f: Frame, mat: Mat, pts: P3[], r: number, seg = 7, tint?: RGB): void {
    const pos: number[] = [],
      nor: number[] = [],
      uv: number[] = [],
      idx: number[] = [],
      t = def(mat).tile;
    let L = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(pts.length - 1, i + 1)];
      let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const l = Math.hypot(d[0], d[1], d[2]) || 1;
      d = d.map((q) => q / l);
      if (i) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
      const up = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      let e = [up[1] * d[2] - up[2] * d[1], up[2] * d[0] - up[0] * d[2], up[0] * d[1] - up[1] * d[0]];
      const m = Math.hypot(e[0], e[1], e[2]);
      e = e.map((q) => q / m);
      const g = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
      for (let j = 0; j <= seg; j++) {
        const w = (j / seg) * Math.PI * 2,
          c = Math.cos(w),
          s = Math.sin(w),
          n = [e[0] * c + g[0] * s, e[1] * c + g[1] * s, e[2] * c + g[2] * s];
        pos.push(pts[i][0] + n[0] * r, pts[i][1] + n[1] * r, pts[i][2] + n[2] * r);
        nor.push(n[0], n[1], n[2]);
        uv.push((j / seg) * Math.max(1, Math.round((r * 6.28) / t)), L / t);
      }
    }
    const n = seg + 1;
    for (let i = 0; i < pts.length - 1; i++)
      for (let j = 0; j < seg; j++) {
        const a = i * n + j,
          b = a + n;
        idx.push(a, a + 1, b + 1, a, b + 1, b);
      }
    this.mesh(f, mat, pos, nor, uv, idx, tint);
  }
  /** Konvexes/sternfoermiges Polygon [x,y] extrudiert entlang +z (Giebel, Sterne, Bogen). */
  prism(
    f: Frame,
    mat: Mat,
    poly: [number, number][],
    z0: number,
    z1: number,
    o: { tint?: RGB; center?: [number, number]; back?: boolean } = {},
  ): void {
    const n = poly.length,
      t = def(mat).tile,
      pos: number[] = [],
      nor: number[] = [],
      uv: number[] = [],
      idx: number[] = [];
    const c = o.center ?? [poly.reduce((a, p) => a + p[0], 0) / n, poly.reduce((a, p) => a + p[1], 0) / n];
    let area = 0;
    for (let i = 0; i < n; i++) {
      const a = poly[i],
        b = poly[(i + 1) % n];
      area += a[0] * b[1] - b[0] * a[1];
    }
    const P = area < 0 ? [...poly].reverse() : poly;
    for (const [z, s] of (o.back
      ? [
          [z1, 1],
          [z0, -1],
        ]
      : [[z1, 1]]) as [number, number][]) {
      const k = pos.length / 3;
      pos.push(c[0], c[1], z);
      nor.push(0, 0, s);
      uv.push(c[0] / t, c[1] / t);
      for (const p of P) {
        pos.push(p[0], p[1], z);
        nor.push(0, 0, s);
        uv.push(p[0] / t, p[1] / t);
      }
      for (let i = 0; i < n; i++) {
        const a = k + 1 + i,
          b = k + 1 + ((i + 1) % n);
        if (s > 0) idx.push(k, a, b);
        else idx.push(k, b, a);
      }
    }
    for (let i = 0; i < n; i++) {
      const a = P[i],
        b = P[(i + 1) % n],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        nx = (b[1] - a[1]) / l,
        ny = -(b[0] - a[0]) / l,
        k = pos.length / 3;
      for (const [p, z, u] of [
        [a, z1, 0],
        [a, z0, 0],
        [b, z0, l],
        [b, z1, l],
      ] as [[number, number], number, number][]) {
        pos.push(p[0], p[1], z);
        nor.push(nx, ny, 0);
        uv.push(u / t, z / t);
      }
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    this.mesh(f, mat, pos, nor, uv, idx, o.tint);
  }
  star(f: Frame, mat: Mat, x: number, y: number, z: number, r: number, depth: number, tint: RGB): void {
    // facettierter Stern (Reliefkante)
    const pos: number[] = [],
      nor: number[] = [],
      uv: number[] = [],
      idx: number[] = [];
    for (let i = 0; i < 10; i++) {
      const p = (k: number): [number, number] => {
          const a = Math.PI / 2 + (k * Math.PI) / 5,
            q = k % 2 ? r * 0.4 : r;
          return [x + Math.cos(a) * q, y + Math.sin(a) * q];
        },
        a = p(i),
        b = p(i + 1),
        e = [a[0] - x, a[1] - y, -depth],
        g = [b[0] - x, b[1] - y, -depth],
        n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]],
        l = Math.hypot(n[0], n[1], n[2]),
        k = pos.length / 3;
      pos.push(x, y, z + depth, a[0], a[1], z, b[0], b[1], z);
      for (let q = 0; q < 3; q++) {
        nor.push(n[0] / l, n[1] / l, n[2] / l);
        uv.push(0, 0);
      }
      idx.push(k, k + 1, k + 2);
    }
    this.mesh(f, mat, pos, nor, uv, idx, tint);
  }
  // ---------------------------------------------------------------- Logik
  solid(
    f: Frame,
    cx: number,
    cz: number,
    w: number,
    d: number,
    y0: number,
    y1: number,
    o: { see?: boolean; tag?: string; door?: number; ry?: number; soft?: boolean } = {},
  ): number {
    this.col.addBox(f.px(cx, cz), f.pz(cx, cz), w, d, f.yaw + (o.ry ?? 0), f.y + y0, f.y + y1, o);
    return this.col.boxes.length - 1;
  }
  /** Begehbare Flaeche; h0 bei lokal z-min, h1 bei z-max. */
  walk(f: Frame, cx: number, cz: number, w: number, d: number, h0: number, h1: number, s: Surface): void {
    this.col.addFloor(f.px(cx, cz), f.pz(cx, cz), w, d, f.yaw, f.y + h0, f.y + h1, s, this.zone);
  }
  lamp(f: Frame, x: number, y: number, z: number, color: RGB, int: number, range: number, o: Partial<LampDef> = {}): void {
    this.lamps.push({
      x: f.px(x, z),
      y: f.y + y,
      z: f.pz(x, z),
      color,
      int,
      range,
      kind: this.zone ? 'indoor' : 'street',
      group: '',
      zone: this.zone,
      cone: false,
      phase: this.r() * 10,
      ...o,
    });
  }
  /** Uebersetzt fest eingebaute Aufschriften der Bausteine (Prag): russischer Text -> Landessprache */ tongue:
    ((t: string) => string) | null = null;
  sign(f: Frame, text: string, style: SignStyle, x: number, y: number, z: number, w: number, h: number, ry = 0): void {
    if (this.tongue) text = this.tongue(text);
    this.signs.push({ text, style, w, h, m: mat4(f.sub(x, y, z, ry)), zone: this.zone });
  }
  prop(
    name: string,
    f: Frame,
    x: number,
    y: number,
    z: number,
    ry = 0,
    o: { s?: number; sy?: number; box?: [number, number, number]; see?: boolean; tint?: RGB; bronze?: boolean } = {},
  ): void {
    const g = f.sub(x, y, z, ry);
    this.props.push({ name, m: mat4(g, o.s ?? 1, o.sy), zone: this.zone, tint: o.tint, bronze: o.bronze });
    if (o.box) this.solid(g, 0, 0, o.box[0], o.box[1], 0, o.box[2], { see: o.see ?? o.box[2] < 1.3 });
  }
  /** Plakat Nr. n (1..9) an einer Wand: Punkt + Blickrichtung (Normale = lokales +z des Rahmens nach ry). */
  poster(n: number, f: Frame, x: number, y: number, z: number, ry: number, place: string, w = 0.62, h = 0.93): void {
    const g = f.sub(x, y, z, ry);
    this.posters.push({
      n,
      x: g.x + g.s * 0.012,
      y: g.y,
      z: g.z + g.c * 0.012,
      nx: g.s,
      nz: g.c,
      yaw: g.yaw,
      w,
      h,
      zone: this.zone,
      place,
    });
  }
  locker(f: Frame, x: number, y: number, z: number, ry = 0, look?: LockerDef['look']): void {
    const g = f.sub(x, y, z, ry),
      id = this.lockers.length;
    this.lockers.push({ id, x: g.x, y: g.y, z: g.z, yaw: g.yaw, zone: this.zone, look });
    this.solid(g, 0, 0, 0.94, 0.62, 0, 2.02, { tag: 'locker' + id });
  }
  door(
    f: Frame,
    x: number,
    y: number,
    z: number,
    ry: number,
    w: number,
    h: number,
    style: DoorDef['style'] = 'wood',
    o: { double?: boolean; locked?: 'exit'; way?: number } = {},
  ): number {
    const g = f.sub(x, y, z, ry),
      id = this.doors.length,
      box = this.solid(g, 0, 0, w, 0.12, 0, h, { door: id, see: style === 'grate', tag: 'door' + id });
    this.doors.push({
      id,
      x: g.x,
      y: g.y,
      z: g.z,
      yaw: g.yaw,
      w,
      h,
      style,
      double: !!o.double,
      box,
      locked: o.locked ?? false,
      ...(o.way ? { way: o.way } : {}),
      zone: this.zone,
    });
    return id;
  }
  /** Oeffnung nach draussen; x, y, z = Mitte, +z des Rahmens zeigt hinaus. */
  portal(zone: number, f: Frame, x: number, y: number, z: number, ry: number, w: number, h: number, door = -1, to = 0): void {
    const g = f.sub(x, y, z, ry);
    this.portals.push({ zone, x: g.x, y: g.y, z: g.z, yaw: g.yaw, w, h, door, to });
  }
  /**
   * Bewegliche Sperre einer Aufgabe (Rollgitter, Kiste): fester Kasten, den nur die Aufgabe ein- und ausschaltet. Das
   * Wegenetz laeuft hindurch und fragt zur Laufzeit, ob er gerade steht. Liefert die Tuernummer.
   */
  barrier(f: Frame, x: number, z: number, w: number, d: number, y0: number, y1: number): number {
    const id = this.doors.length,
      box = this.solid(f, x, z, w, d, y0, y1, { door: id, tag: 'barrier' + id });
    this.doors.push({
      id,
      x: f.px(x, z),
      y: f.y + y0,
      z: f.pz(x, z),
      yaw: f.yaw,
      w,
      h: y1 - y0,
      style: 'grate',
      double: false,
      box,
      locked: 'gate',
      zone: this.zone,
    });
    return id;
  }
  /** Ueberstieg an einer Kante der Hoehe h; Mauer oder Fensterrahmen baut der Aufrufer. */
  vault(
    kind: VaultDef['kind'],
    f: Frame,
    x: number,
    z: number,
    ry: number,
    w: number,
    h: number,
    reach = 0.85,
    /** Hoehe der Standpunkte ueber dem Rahmen, vorn und hinten */ rise: [number, number] = [0, 0],
  ): number {
    const g = f.sub(x, 0, z, ry),
      id = this.vaults.length,
      p = (s: number): VaultDef['a'] => ({ x: g.x + g.s * reach * s, y: f.y + rise[s > 0 ? 0 : 1], z: g.z + g.c * reach * s });
    this.vaults.push({ id, kind, x: g.x, y: f.y, z: g.z, yaw: g.yaw, w, h, a: p(1), b: p(-1), zone: this.zone });
    return id;
  }
  /** Bedienpunkt (Handrad, Klingel, Hoerer) in Rahmenkoordinaten; `at` und `fork` in Weltkoordinaten. */
  device(kind: DeviceKind, f: Frame, x: number, y: number, z: number, ry: number, at?: [number, number], fork?: [number, number]): number {
    const g = f.sub(x, y, z, ry),
      id = this.devices.length,
      n = (p: [number, number]): Node3 => ({ x: p[0], y: this.baseH(p[0], p[1]) + 0.3, z: p[1] });
    this.devices.push({
      id,
      kind,
      name: '',
      x: g.x,
      y: g.y,
      z: g.z,
      yaw: g.yaw,
      zone: this.zone,
      at: at ? n(at) : { x: g.x + g.s * 0.9, y: f.y + 0.3, z: g.z + g.c * 0.9 },
      fork: fork ? n(fork) : null,
    });
    return id;
  }
  /** Benannter Bedienpunkt einer Aufgabe. */
  use(name: string, f: Frame, x: number, y: number, z: number, ry = 0): number {
    const id = this.device('use', f, x, y, z, ry);
    this.devices[id].name = name;
    return id;
  }
  roofMask(f: Frame, cx: number, cz: number, w: number, d: number, y: number): void {
    this.roofs.push({ x: f.px(cx, cz), z: f.pz(cx, cz), hx: w / 2, hz: d / 2, c: f.c, s: f.s, y: f.y + y });
  }
  flatten(f: Frame, cx: number, cz: number, w: number, d: number, m = 2.5): void {
    this.flats.push({ x: f.px(cx, cz), z: f.pz(cx, cz), hx: w / 2, hz: d / 2, c: f.c, s: f.s, y: f.y, m });
  }
  mapRect(kind: MapPoly['kind'], f: Frame, cx: number, cz: number, w: number, d: number): void {
    const q = (a: number, b: number): [number, number] => [
      f.px(cx + (a * w) / 2, cz + (b * d) / 2),
      f.pz(cx + (a * w) / 2, cz + (b * d) / 2),
    ];
    this.mapPolys.push({ kind, pts: [q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)] });
  }
  label(text: string, x: number, z: number, size = 12, rot = 0): void {
    this.labels.push({ text, x, z, size, rot });
  }
  path(kind: PathDef['kind'], w: number, ...pts: [number, number][]): void {
    this.paths.push({ kind, w, pts });
    this.mapPolys.push({ kind: kind === 'road' ? 'road' : 'path', pts, w });
  }
  plaza(kind: PathDef['kind'], ...pts: [number, number][]): void {
    this.plazas.push({ kind, pts });
    this.mapPolys.push({ kind: 'plaza', pts });
  }
  // ---------------------------------------------------------------- Gelaende
  baseH(x: number, z: number): number {
    return this.terrain.base ? this.terrain.base(x, z) : 0;
  }
  private roadDist(x: number, z: number): number {
    let d = 1e9;
    for (const p of this.paths)
      for (let i = 0; i < p.pts.length - 1; i++)
        d = Math.min(d, segDist(x, z, p.pts[i][0], p.pts[i][1], p.pts[i + 1][0], p.pts[i + 1][1]) - p.w / 2);
    for (const q of this.plazas) if (inPoly(q.pts, x, z)) d = Math.min(d, -1);
    return d;
  }
  private rawHeight(x: number, z: number): number {
    const T = this.terrain;
    let h = this.baseH(x, z);
    const d = this.roadDist(x, z),
      off = smooth(0, 3.5, d);
    h += T.drift * off * (vnoise(x * 0.11 + 7, z * 0.11) * 1.3 + vnoise(x * 0.33, z * 0.33 + 3) * 0.45 - 0.75);
    h += T.berm * Math.exp(-(((d - 0.7) / 0.55) ** 2)) * (0.55 + 0.75 * vnoise(x * 0.4, z * 0.4));
    let w = 0,
      y = 0;
    for (const f of this.flats) {
      const dx = x - f.x,
        dz = z - f.z,
        lx = Math.abs(dx * f.c - dz * f.s) - f.hx,
        lz = Math.abs(dx * f.s + dz * f.c) - f.hz,
        o = Math.hypot(Math.max(lx, 0), Math.max(lz, 0));
      if (o < f.m) {
        const k = 1 - smooth(f.m * 0.35, f.m, o);
        if (k > w) {
          w = k;
          y = f.y;
        }
      }
    }
    return lerp(h, y - 0.02 * w, w);
  }
  private sampleH(x: number, z: number): number {
    const g = this.hgrid,
      u = clamp((x - g.x0) / g.cell, 0, g.n - 1.001),
      v = clamp((z - g.x0) / g.cell, 0, g.n - 1.001),
      i = Math.floor(u),
      j = Math.floor(v),
      a = u - i,
      b = v - j,
      d = g.data,
      o = j * g.n + i;
    return a > b
      ? d[o] + (d[o + 1] - d[o]) * a + (d[o + g.n + 1] - d[o + 1]) * b
      : d[o] + (d[o + g.n + 1] - d[o + g.n]) * a + (d[o + g.n] - d[o]) * b;
  }
  surfaceAt(x: number, z: number): Surface {
    const m = this.mask;
    if (!m) return this.terrain.ground;
    const i = Math.floor((x - m.x0) / m.cell),
      j = Math.floor((z - m.z0) / m.cell);
    if (i < 0 || j < 0 || i >= m.n || j >= m.n) return this.terrain.ground;
    const o = (j * m.n + i) * 4,
      d = m.data;
    if (d[o] > 110) return this.terrain.roadSurf;
    if (d[o + 2] > 110) return this.terrain.pathSurf;
    if (d[o + 1] > 110 && this.terrain.ground !== 'snow') return 'gravel';
    return this.terrain.ground;
  }
  /** Nach dem Platzieren aufrufen: Hoehenraster und Bodenmaske aus denselben Wegdaten ableiten. */
  /**
   * Fasst kleine Buendel desselben Materials zusammen: Ein Eimer hier und ein Rohr dort kosten sonst je einen Zeichenaufruf und
   * noch einen im Schatten. Grosse Flaechen behalten ihre 40-m-Zellen, damit Unsichtbares wegfaellt.
   */
  private pack(): void {
    const C = 80,
      small = 2600,
      to = new Map<string, Batch>(),
      // Fenster merken sich Buendel und Eckpunkt; beides wandert mit
      moved = new Map<string, [string, number]>();
    for (const [k, b] of [...this.batches]) {
      if (b.zone || b.mat === 'far' || b.pos.length / 3 >= small) continue;
      const cx = Math.floor(b.cx / C),
        cz = Math.floor(b.cz / C),
        q = `${b.mat}|0|p|${cx}|${cz}`,
        t = to.get(q);
      this.batches.delete(k);
      if (!t) {
        moved.set(k, [q, 0]);
        to.set(q, { ...b, key: q, cx: (cx + 0.5) * C, cz: (cz + 0.5) * C });
        continue;
      }
      const o = t.pos.length / 3;
      moved.set(k, [q, o]);
      for (const v of b.pos) t.pos.push(v);
      for (const v of b.nor) t.nor.push(v);
      for (const v of b.uv) t.uv.push(v);
      for (const v of b.col) t.col.push(v);
      for (const v of b.idx) t.idx.push(v + o);
    }
    for (const [k, b] of to) this.batches.set(k, b);
    for (const w of this.windows) {
      const m = moved.get(w.k);
      if (m) [w.k, w.v] = [m[0], w.v + m[1]];
    }
  }
  finish(): void {
    this.pack();
    const T = this.terrain,
      S = T.half + 30,
      cell = 1.25,
      n = Math.ceil((2 * S) / cell) + 1,
      data = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) data[j * n + i] = this.rawHeight(-S + i * cell, -S + j * cell);
    this.hgrid = { n, cell, x0: -S, data };
    const mc = 0.4,
      mn = Math.ceil((2 * S) / mc),
      m = new Uint8Array(mn * mn * 4),
      ch = { road: 0, path: 1, gravel: 1, pave: 2 };
    const put = (i: number, j: number, c: number, v: number): void => {
      if (i < 0 || j < 0 || i >= mn || j >= mn || v <= 0) return;
      const o = (j * mn + i) * 4 + c;
      if (v * 255 > m[o]) m[o] = v * 255;
    };
    for (const p of this.paths)
      for (let k = 0; k < p.pts.length - 1; k++) {
        const [a, b] = [p.pts[k], p.pts[k + 1]],
          r = p.w / 2 + 1;
        for (let j = Math.floor((Math.min(a[1], b[1]) - r + S) / mc); j <= (Math.max(a[1], b[1]) + r + S) / mc; j++)
          for (let i = Math.floor((Math.min(a[0], b[0]) - r + S) / mc); i <= (Math.max(a[0], b[0]) + r + S) / mc; i++) {
            const x = -S + (i + 0.5) * mc,
              z = -S + (j + 0.5) * mc,
              d = segDist(x, z, a[0], a[1], b[0], b[1]) - p.w / 2 + (vnoise(x * 0.7, z * 0.7) - 0.5) * (p.kind === 'pave' ? 0.1 : 0.9);
            put(i, j, ch[p.kind], smooth(0.45, -0.45, d));
          }
      }
    for (const q of this.plazas) {
      let x0 = 1e9,
        x1 = -1e9,
        z0 = 1e9,
        z1 = -1e9;
      for (const p of q.pts) {
        x0 = Math.min(x0, p[0]);
        x1 = Math.max(x1, p[0]);
        z0 = Math.min(z0, p[1]);
        z1 = Math.max(z1, p[1]);
      }
      for (let j = Math.floor((z0 + S) / mc); j <= (z1 + S) / mc; j++)
        for (let i = Math.floor((x0 + S) / mc); i <= (x1 + S) / mc; i++)
          if (inPoly(q.pts, -S + (i + 0.5) * mc, -S + (j + 0.5) * mc)) put(i, j, ch[q.kind], 1);
    }
    this.mask = { n: mn, cell: mc, x0: -S, z0: -S, data: m };
  }
}
export function inPoly(p: [number, number][], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
}
export function mat4(f: Frame, s = 1, sy = s): number[] {
  return [f.c * s, 0, -f.s * s, 0, 0, sy, 0, 0, f.s * s, 0, f.c * s, 0, f.x, f.y, f.z, 1];
}
function rotM(x: number, y: number, z: number): number[] {
  const a = Math.cos(x),
    b = Math.sin(x),
    c = Math.cos(y),
    d = Math.sin(y),
    e = Math.cos(z),
    f = Math.sin(z);
  return [c * e, -c * f, d, a * f + b * e * d, a * e - b * f * d, -b * c, b * f - a * e * d, b * e + a * f * d, a * c];
}
