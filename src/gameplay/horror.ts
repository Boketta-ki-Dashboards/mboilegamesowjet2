import { clamp, rng, type Rng } from '../engine/math';
import type { BuiltLevel } from '../levels/types';
import { GHOST } from './spirits';
import { DREAD, DREAD_RULES, type DreadId } from './dread';

/**
 * Zentrale Regie. Entscheidet, wann etwas Unheimliches geschieht, und verhindert, dass alles gleichzeitig passiert.
 *
 * A  stille Veraenderung der Umgebung      B  Geraeusch ohne Ursache
 * C  sichtbar und unerklaerlich            D  Geist
 * E  Miliz jagt oder sucht: dann schweigt die Regie vollstaendig und laesst danach eine Atempause
 */
export type Cat = 'A' | 'B' | 'C' | 'D' | 'E';
export type HorrorId =
  | 'lampPass'
  | 'windowOff'
  | 'windowOn'
  | 'swing'
  | 'silhouette'
  | 'lockerCreak'
  | 'shadowRun'
  | 'prints'
  | 'stare'
  | 'stepsBehind'
  | 'stepsAbove'
  | 'phone'
  | 'radio'
  | 'speaker'
  | 'car'
  | 'doorSlam'
  | 'whistle'
  | 'knock'
  | DreadId;
export interface HorrorEvent {
  id: HorrorId;
  cat: Cat;
  x: number;
  y: number;
  z: number;
  dur: number;
  /** Fenster-, Lampen- oder Schranknummer, je nach Ereignis */ ref: number;
}
export interface HorrorHost {
  stage: number;
  time: number;
  p: { x: number; y: number; z: number; eye: number; yaw: number; zone: number; speed: number };
  hidden: boolean;
  /** Miliz ist in Alarm, Jagd oder an einem Schrank */ hunted: boolean;
  searching: boolean;
  threat: number;
  ghost: boolean;
  /** Kontrollverlust nach einem Geist */ dazed: boolean;
  lampLevel(k: number): number;
  windowOn(k: number): boolean;
  sees(x: number, y: number, z: number): boolean;
  stare(): { x: number; y: number; z: number } | null;
  /** Wirklich im Bild (Ausschnitt und freie Sicht) */ view(x: number, y: number, z: number): boolean;
  /** Leute in diesem Umkreis */ people(r: number): number;
  /** Haengt Plakat Nummer n noch? */ hangs(n: number): boolean;
  shut(door: number): boolean;
  lampsNear(r: number): number;
  friendFar: boolean;
  foe: { x: number; y: number; z: number } | null;
  /** Gibt es einen freien Platz fuer den Geist? Bringt ihn dann selbst hervor. */ summon(): boolean;
  emit(e: HorrorEvent): void;
}
interface Rule {
  id: HorrorId;
  cat: 'A' | 'B' | 'C';
  min: number;
  max: number;
  w: number;
  cd: number;
  where: 'in' | 'out' | 'any';
  dur: number;
  big?: true;
  /** Liefert Ort und Bezug oder null, wenn es gerade nicht passt. */ pick(h: HorrorHost, d: HorrorDirector): Partial<HorrorEvent> | null;
}
const behind = (h: HorrorHost, r: number, off = 0): Partial<HorrorEvent> => ({
  x: h.p.x + Math.sin(h.p.yaw + off) * r,
  y: h.p.y + 0.1,
  z: h.p.z + Math.cos(h.p.yaw + off) * r,
});
const spot =
  (kind: string, max: number, min = 0) =>
  (h: HorrorHost, d: HorrorDirector): Partial<HorrorEvent> | null => {
    const l = d.L.b.spots
      .map((s, i) => ({ s, i, d: Math.hypot(s.x - h.p.x, s.z - h.p.z) }))
      .filter((q) => q.s.kind === kind && q.d <= max && q.d >= min);
    if (!l.length) return null;
    const q = l[Math.floor(d.r() * l.length)];
    return { x: q.s.x, y: q.s.y, z: q.s.z, ref: q.i };
  };
const RULES: Rule[] = [
  {
    // Eine Laterne erlischt genau dann, wenn man an ihr vorbei ist
    id: 'lampPass',
    cat: 'A',
    min: 1,
    max: 9,
    w: 3.6,
    cd: 38,
    where: 'out',
    dur: 24,
    pick: (h, d) => {
      const k = d.L.b.lamps.findIndex(
        (l, i) =>
          l.kind === 'street' &&
          l.group === '' &&
          Math.hypot(l.x - h.p.x, l.z - h.p.z) < 5.5 &&
          h.lampLevel(i) > 0.8 &&
          (l.x - h.p.x) * Math.sin(h.p.yaw) + (l.z - h.p.z) * Math.cos(h.p.yaw) > 0.5,
      );
      return k < 0 || h.p.speed < 1 ? null : { x: d.L.b.lamps[k].x, y: d.L.b.lamps[k].y, z: d.L.b.lamps[k].z, ref: k };
    },
  },
  {
    // Ein beleuchtetes Fenster geht aus, waehrend man hinsieht
    id: 'windowOff',
    cat: 'A',
    min: 1,
    max: 9,
    w: 3,
    cd: 26,
    where: 'out',
    dur: 40,
    pick: (h, d) => d.window(h, true, 9, 42),
  },
  { id: 'windowOn', cat: 'A', min: 3, max: 9, w: 1.6, cd: 45, where: 'out', dur: 2.4, pick: (h, d) => d.window(h, false, 12, 46) },
  { id: 'swing', cat: 'A', min: 0, max: 9, w: 2.4, cd: 70, where: 'out', dur: 14, pick: spot('swing', 34, 4) },
  { id: 'silhouette', cat: 'C', min: 1, max: 9, w: 3, cd: 48, where: 'out', dur: 6, pick: (h, d) => d.window(h, true, 8, 30) },
  {
    id: 'lockerCreak',
    cat: 'C',
    min: 4,
    max: 9,
    w: 2,
    cd: 80,
    where: 'any',
    dur: 3,
    pick: (h, d) => {
      const l = d.L.b.lockers.find(
        (q) => Math.hypot(q.x - h.p.x, q.z - h.p.z) < 9 && Math.hypot(q.x - h.p.x, q.z - h.p.z) > 2.2 && Math.abs(q.y - h.p.y) < 1.5,
      );
      return l ? { x: l.x, y: l.y + 1.2, z: l.z, ref: l.id } : null;
    },
  },
  {
    // Ein Schatten laeuft in der Ferne vorbei
    id: 'shadowRun',
    cat: 'C',
    min: 2,
    max: 9,
    w: 3,
    cd: 60,
    where: 'out',
    dur: 2.6,
    pick: (h, d) => {
      const N = d.L.nav;
      for (let i = 0; i < 40; i++) {
        const k = Math.floor(d.r() * N.size),
          dist = Math.hypot(N.x[k] - h.p.x, N.z[k] - h.p.z);
        if (dist < 15 || dist > 27 || N.zone[k] !== 0 || N.tight[k] > 1.1 || Math.abs(N.y[k] - h.p.y) > 4) continue;
        if (h.sees(N.x[k], N.y[k] + 1.4, N.z[k])) return { x: N.x[k], y: N.y[k], z: N.z[k], ref: d.r() < 0.5 ? -1 : 1 };
      }
      return null;
    },
  },
  { id: 'prints', cat: 'C', min: 3, max: 9, w: 1.6, cd: 100, where: 'out', dur: 16, pick: (h) => (h.p.speed > 1 ? behind(h, 1) : null) },
  { id: 'stare', cat: 'C', min: 1, max: 6, w: 1.8, cd: 90, where: 'out', dur: 5, pick: (h) => h.stare() },
  { id: 'stepsBehind', cat: 'B', min: 1, max: 9, w: 3.2, cd: 34, where: 'any', dur: 3, pick: (h, d) => behind(h, 6.5, d.r() - 0.5) },
  {
    id: 'stepsAbove',
    cat: 'B',
    min: 2,
    max: 9,
    w: 4,
    cd: 40,
    where: 'in',
    dur: 4,
    pick: (h) => ({ x: h.p.x + 1.5, y: h.p.y + 3.2, z: h.p.z + 1 }),
  },
  { id: 'phone', cat: 'B', min: 1, max: 9, w: 2.6, cd: 85, where: 'any', dur: 11, pick: spot('phone', 30, 5) },
  { id: 'radio', cat: 'B', min: 0, max: 9, w: 2, cd: 75, where: 'any', dur: 9, pick: spot('radio', 24, 2) },
  { id: 'speaker', cat: 'B', min: 2, max: 9, w: 1.8, cd: 95, where: 'out', dur: 6, pick: spot('speaker', 60) },
  { id: 'car', cat: 'B', min: 2, max: 8, w: 1.6, cd: 110, where: 'out', dur: 8, pick: (h, d) => behind(h, 38, (d.r() - 0.5) * 2) },
  { id: 'doorSlam', cat: 'B', min: 1, max: 9, w: 2, cd: 50, where: 'any', dur: 1, pick: (h, d) => behind(h, 15, (d.r() - 0.5) * 1.6) },
  { id: 'whistle', cat: 'B', min: 2, max: 9, w: 1.8, cd: 60, where: 'out', dur: 2, pick: (h, d) => behind(h, 34, d.r() * 6.28) },
  { id: 'knock', cat: 'B', min: 4, max: 9, w: 1.6, cd: 55, where: 'in', dur: 2, pick: (h, d) => behind(h, 5, d.r() * 6.28) },
];
export class HorrorDirector {
  readonly r: Rng;
  /** Letzte Ausloesung je Regel und je Kategorie (Spielzeit). */ readonly last = new Map<string, number>();
  log: { t: number; id: string; cat: Cat }[] = [];
  /** Haeufigkeit des Geistes; nach Mischas Tod 1,25 */ rate = 1;
  private nextT = 14;
  private ghostT = Infinity;
  /** Zusatznacht: eigene, kuerzere Abstaende */ extra = false;
  /** Die Flucht laeuft */ finale = false;
  /** Sekunden, seit denen eine Erscheinung faellig ist */ private late = 0;
  private probe = 0;
  /** Spielzeit und Beginn der letzten Erscheinung: Der Abstand zaehlt von Beginn zu Beginn */ private now = 0;
  private began = -1e9;
  private calm = 0;
  ghosts = 0;
  constructor(
    readonly L: BuiltLevel,
    seed: number,
  ) {
    this.r = rng(seed ^ 0x77a1);
  }
  /** Ab jetzt duerfen sie kommen; ohne Angabe in 25 bis 48 Sekunden. */
  open(): void {
    this.ghostT = GHOST.first[0] + this.r() * (GHOST.first[1] - GHOST.first[0]);
  }
  /** Nach dem dritten Plakat: die naechste Erscheinung wird in 8 bis 15 Sekunden vorbereitet. */
  arm(delay = 8 + this.r() * 7): void {
    this.ghostT = Math.min(this.ghostT, delay);
  }
  /** Pause bis zur naechsten Erscheinung, vom Fortschritt abhaengig; Mischas Tod und die Flucht verkuerzen sie, aber nie unter 14 s. */
  /** Tempo der Gegend: Faktor auf den Abstand (rules.ts haunt) */ tempo = 1;
  ghostGap(stage: number): number {
    const k = clamp((stage - 3) / 5, 0, 1),
      G = GHOST.gap,
      a = this.extra ? G.extra[0] : G.early[0] + (G.late[0] - G.early[0]) * k,
      b = this.extra ? G.extra[1] : G.early[1] + (G.late[1] - G.early[1]) * k;
    return Math.max(14, ((a + this.r() * (b - a)) / this.rate) * (this.finale ? GHOST.finale : 1));
  }
  /** Der Geist ist vorueber (getroffen, entkommen, verpasst). */
  ghostDone(kind: 'hit' | 'escaped' | 'missed', stage: number): void {
    this.ghostT =
      kind === 'missed'
        ? GHOST.retry[0] + this.r() * (GHOST.retry[1] - GHOST.retry[0])
        : Math.max(GHOST.breath, this.ghostGap(stage) * this.tempo - (this.now - this.began));
    this.calm = Math.max(this.calm, kind === 'missed' ? 0 : 6);
  }
  note(cat: Cat, id: string, t: number): void {
    this.last.set(cat, t);
    this.last.set(id, t);
    this.log.push({ t, id, cat });
    if (this.log.length > 60) this.log.shift();
  }
  since(k: string, t: number): number {
    return t - (this.last.get(k) ?? -1e9);
  }
  window(h: HorrorHost, lit: boolean, min: number, max: number): Partial<HorrorEvent> | null {
    const W = this.L.b.windows;
    if (!W.length) return null;
    for (let i = 0; i < 160; i++) {
      const k = Math.floor(this.r() * W.length),
        w = W[k],
        d = Math.hypot(w.x - h.p.x, w.z - h.p.z);
      if (d < min || d > max || h.windowOn(k) !== lit) continue;
      // Fenster zeigt zum Spieler und liegt nahe der Bildmitte
      if ((h.p.x - w.x) * w.nx + (h.p.z - w.z) * w.nz < d * 0.3) continue;
      const f = (-(w.x - h.p.x) * Math.sin(h.p.yaw) - (w.z - h.p.z) * Math.cos(h.p.yaw)) / d;
      if (f < 0.82 || !h.sees(w.x + w.nx * 0.35, w.y, w.z + w.nz * 0.35)) continue;
      return { x: w.x, y: w.y, z: w.z, ref: k };
    }
    return null;
  }
  update(dt: number, h: HorrorHost): void {
    this.now = h.time;
    if (h.hunted) {
      // Kategorie E hat Vorrang; danach bleibt es erst einmal ruhig
      if (this.since('E', h.time) > 5) this.note('E', 'militia', h.time);
      else this.last.set('E', h.time);
      this.calm = Math.max(this.calm, 7);
      return;
    }
    this.calm = Math.max(0, this.calm - dt);
    // Die Zeit laeuft auch waehrend eines Gespraechs weiter; begonnen wird erst, wenn nichts anderes geschieht
    this.ghostT -= dt;
    this.late = this.ghostT <= 0 ? this.late + dt : 0;
    if (this.ghostT <= 0 && !h.ghost && !h.hidden && !h.dazed && (this.probe -= dt) <= 0) {
      this.probe = 0.7;
      // Kommt lange keine zustande, wartet sie nicht mehr auf den schoensten Augenblick
      const wait = this.late < 14 && this.ghosts > 0 && (this.calm > 0 || h.searching || this.since('C', h.time) < 5);
      if (!wait && h.summon()) {
        this.ghosts++;
        this.began = h.time;
        this.late = 0;
        this.ghostT = Infinity;
        this.note('D', 'ghost', h.time);
        this.nextT = Math.max(this.nextT, 9);
      }
    }
    if (h.ghost || h.dazed || h.hidden) return;
    this.nextT -= dt;
    if (this.nextT > 0 || this.calm > 0) return;
    const inside = h.p.zone > 0,
      ok = [...RULES, ...(DREAD_RULES as Rule[])].filter(
        (q) =>
          h.stage >= q.min &&
          h.stage <= q.max &&
          (q.where === 'any' || (q.where === 'in') === inside) &&
          this.since(q.id, h.time) > q.cd &&
          (q.cat !== 'C' || this.since('C', h.time) > 24) &&
          !(h.searching && q.cat !== 'A') &&
          (!q.big || this.since('big', h.time) > DREAD.big),
      );
    for (let i = 0; i < 4 && ok.length; i++) {
      let w = this.r() * ok.reduce((a, q) => a + q.w, 0),
        k = 0;
      while (k < ok.length - 1 && (w -= ok[k].w) > 0) k++;
      const q = ok.splice(k, 1)[0],
        e = q.pick(h, this);
      if (!e) continue;
      this.note(q.cat, q.id, h.time);
      if (q.big) this.last.set('big', h.time);
      this.nextT = DREAD.gap[0] + this.r() * (DREAD.gap[1] - DREAD.gap[0]) - h.stage;
      h.emit({ id: q.id, cat: q.cat, x: e.x ?? 0, y: e.y ?? 0, z: e.z ?? 0, ref: e.ref ?? -1, dur: q.dur });
      return;
    }
    this.nextT = 3;
  }
}
