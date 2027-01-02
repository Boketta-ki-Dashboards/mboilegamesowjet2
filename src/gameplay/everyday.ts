import { angDiff, clamp, damp, rng, type Rng } from '../engine/math';
import { EVERYDAY, type Do, type Scene16, type ThingKind, type Work } from '../story/everyday';
import { Frame, type WorldBuilder } from '../world/builder';
import type { Civilian } from './civilians';
import { along, RIDE } from './film';
import type { GameSession } from './session';
import { Shuttle } from './shuttle';

/** Takt des Alltags. Szenen an Haeusern laufen schon, wenn man dazukommt; Fahrzeuge kommen an, waehrend man da ist. */
export const LIFE16 = {
  /** Sekunden bis zur ersten Pruefung und zwischen zwei Anfaengen */ first: 1.5,
  gap: [9, 20] as const,
  /** Fahrzeuge: fruehestens nach, danach im Abstand von */ ride: [26, 55] as const,
  rideGap: [95, 150] as const,
  /** Entfernung, in der eine Szene beginnen darf */ near: 13,
  far: 58,
  /** Dauer nach der ersten Sichtung, danach loest sie sich auf */ stay: [55, 95] as const,
  /** Hoechstens so viele Szenen und Menschen zugleich */ most: 2,
  people: 17,
  /** Laerm verdeckt eigene Schritte bis auf diesen Anteil */ mask: 0.5,
} as const;
/** begin: Szene laeuft an; ride: Fahrzeug kommt (-1), haelt (0), faehrt an (1); sound: Geraeusch der Arbeit */
export interface LifeEvent {
  id: string;
  k: 'begin' | 'ride' | 'sound';
  x: number;
  y: number;
  z: number;
  v?: number;
}
export interface Thing {
  k: ThingKind;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Anzahl oder Menge */ n: number;
}
interface Actor {
  c: Civilian;
  do: Do[];
  i: number;
  t: number;
  /** Arbeitet gerade am Platz */ on: boolean;
  /** macht Pause, weil der Spieler vor ihm steht */ off: boolean;
  delay: number;
  /** Weg vom Eingang zum eigenen Platz, einmalig */ pre: Do | null;
}
export interface Live {
  q: Scene16;
  f: Frame;
  cast: Actor[];
  things: Thing[];
  t: number;
  /** Sekunden, die der Spieler sie schon sehen konnte */ seen: number;
  stay: number;
  noise: number;
  /** Gefuehrt von einer Aufgabe (Bahnhof Kiew): endet nur auf deren Wunsch */ held?: boolean;
}
/** Freie Fahrspuren fuer ein Fahrzeug dieser Breite: rechts, ohne Hindernis und ohne Stufe */
function lanes(s: GameSession, w: number, L: number): { p: [number, number][]; h: number[] }[] {
  const b = s.level.b,
    col = b.col,
    F = s.level.def.night.film,
    out: { p: [number, number][]; h: number[] }[] = [],
    fits = (x: number, z: number, h: number): boolean => {
      const y = b.baseH(x, z);
      for (const k of [-L * 0.36, 0, L * 0.36]) {
        const px = x + Math.cos(h) * k,
          pz = z - Math.sin(h) * k;
        if (!col.clear(px, pz, w + 0.12, y + 0.15, 1.5).ok || Math.abs(b.baseH(px, pz) - y) > 0.7) return false;
      }
      return ![...b.exits, { x: F.board[0], z: F.board[1] }].some((q) => Math.hypot(q.x - x, q.z - z) < 11);
    };
  for (const q of b.paths.filter((v) => v.kind === 'road'))
    for (const dir of [1, -1]) {
      const P = dir > 0 ? q.pts : [...q.pts].reverse(),
        off = clamp(q.w / 4, 1.3, 3.2);
      let p: [number, number][] = [],
        h: number[] = [];
      const flush = (): void => {
        if (p.length > 40) out.push({ p, h });
        p = [];
        h = [];
      };
      for (let d = 0; d < 420; d++) {
        const c = along(P, d);
        if (d > 2 && Math.hypot(c.x - along(P, d - 1).x, c.z - along(P, d - 1).z) < 0.05) break;
        const x = c.x + Math.sin(c.h) * off,
          z = c.z + Math.cos(c.h) * off;
        if (fits(x, z, c.h)) {
          p.push([x, z]);
          h.push(c.h);
        } else flush();
      }
      flush();
    }
  return out;
}
/** Fahrspuren je gebauter Karte: einmal beim Laden suchen, nicht mitten im Spiel */
const LANES = new WeakMap<GameSession['level'], ReturnType<typeof lanes>>();
export class Everyday {
  live: Live[] = [];
  /** Fahrzeug der Stadt, solange es unterwegs ist */ ride: Shuttle | null = null;
  readonly list: readonly Scene16[];
  /** Was in dieser Nacht schon zu sehen war, fuer Statistik und Test */ readonly shown: string[] = [];
  private wait: number;
  private rideT: number;
  private r: Rng;
  private tracks: ReturnType<typeof lanes> = [];
  /** Laufende Suche nach einer Haltestelle: je Schritt wird eine geprueft */ private quest: {
    q: Scene16;
    C: { t: number; d: number; e: number }[];
    i: number;
  } | null = null;
  private coming: Scene16 | null = null;
  private cool = new Map<string, number>();
  constructor(
    private s: GameSession,
    seed: number,
  ) {
    this.r = rng(seed ^ 0x3e7d);
    const n = s.level.def.num;
    this.list = s.level.def.bare ? [] : EVERYDAY.filter((q) => q.city === n);
    this.wait = LIFE16.first;
    this.rideT = LIFE16.ride[0] + this.r() * (LIFE16.ride[1] - LIFE16.ride[0]);
    const kind = this.list.find((q) => q.ride)?.ride?.kind;
    if (kind) {
      this.tracks = LANES.get(s.level) ?? lanes(s, RIDE[kind].w, RIDE[kind].L);
      LANES.set(s.level, this.tracks);
    }
  }
  private get b(): WorldBuilder {
    return this.s.level.b;
  }
  /** Rahmen einer Szene; bei mehreren Moeglichkeiten die naechste ausser Sicht */
  private frame(q: Scene16): Frame | null {
    const b = this.b,
      p = this.s.player,
      best = (F: Frame[]): Frame | null =>
        F.sort((u, v) => Math.hypot(u.x - p.x, u.z - p.z) - Math.hypot(v.x - p.x, v.z - p.z)).find((f) => this.unseen(q, f)) ?? null;
    if (typeof q.at !== 'string') {
      const [x, z, yaw] = q.at;
      return best([new Frame(x, b.baseH(x, z), z, yaw)]);
    }
    if (q.at === 'road') return null;
    if (q.at === 'car')
      return best(
        b.cars.flatMap((c) =>
          [1, -1].map(
            (e) =>
              new Frame(
                c.x + Math.cos(c.yaw) * e * (c.L / 2 + 0.1),
                b.baseH(c.x, c.z),
                c.z - Math.sin(c.yaw) * e * (c.L / 2 + 0.1),
                c.yaw + (e * Math.PI) / 2,
              ),
          ),
        ),
      );
    if (q.at === 'phone') {
      return best(
        b.spots
          .filter((v) => v.kind === 'phone' && v.zone === 0)
          .flatMap((v) => [0, 1, 2, 3].map((k) => new Frame(v.x, b.baseH(v.x, v.z), v.z, (k * Math.PI) / 2))),
      );
    }
    const P = b.places[Number(q.at.slice(-1))];
    if (!P) return null;
    const e = q.at.startsWith('front') ? 1 : -1,
      yaw = P.yaw + (e > 0 ? 0 : Math.PI);
    return best([new Frame(P.x + (Math.sin(yaw) * P.d) / 2, P.y, P.z + (Math.cos(yaw) * P.d) / 2, yaw)]);
  }
  /** Darf hier jetzt etwas aufgebaut werden, ohne dass es jemand sieht? */
  private unseen(q: Scene16, f: Frame): boolean {
    const s = this.s,
      p = s.player,
      d = Math.hypot(f.x - p.x, f.z - p.z);
    if (d < LIFE16.near || d > LIFE16.far) return false;
    if (s.foes.some((E) => E.visible && Math.hypot(E.x - f.x, E.z - f.z) < 9)) return false;
    const N = s.level.nav;
    return q.cast.every(({ p: [x, z] }) => {
      const px = f.px(x, z),
        pz = f.pz(x, z),
        k = N.nearest(px, f.y + 0.2, pz, 1.4);
      return k >= 0 && !N.zone[k] && !s.level.sealed[k] && !s.inView(px, f.y + 1.4, pz) && !s.inView(px, f.y + 0.5, pz);
    });
  }
  /** Beginnt eine Szene sofort, wenn der Ort es erlaubt (auch fuer Spieltest-Szenen und Tests). */
  begin(q: Scene16): boolean {
    if (this.live.some((L) => L.q === q)) return false;
    if (q.at === 'road') return this.arrive(q);
    const f = this.frame(q);
    if (!f) return false;
    this.stage(q, f, false);
    return true;
  }
  private stage(q: Scene16, f: Frame, late: boolean): Live {
    const L: Live = {
      q,
      f,
      cast: [],
      things: (q.things ?? []).map(([k, x, z, n]) => ({
        k,
        x: f.px(x, z),
        y: this.b.baseH(f.px(x, z), f.pz(x, z)),
        z: f.pz(x, z),
        yaw: f.yaw,
        n,
      })),
      t: 0,
      seen: 0,
      stay: LIFE16.stay[0] + this.r() * (LIFE16.stay[1] - LIFE16.stay[0]),
      noise: 1 + this.r() * 2,
    };
    q.cast.forEach((R, i) => {
      const c = this.s.civ.hire(R.k, { x: f.px(...R.p), y: f.y, z: f.pz(...R.p) });
      if (!c) return;
      c.yaw = f.yaw + (late ? 0 : Math.PI);
      // Bei laufenden Szenen steht jeder schon mitten in seiner Arbeit
      const i0 = late
        ? 0
        : Math.max(
            0,
            R.do.findIndex((d) => d[0] !== 'go'),
          );
      L.cast.push({ c, do: R.do, i: i0, t: late ? 0 : this.r() * 3, on: false, off: false, delay: late ? i * 1.1 : 0, pre: null });
    });
    this.live.push(L);
    this.shown.push(q.id);
    this.s.bus.emit('life', { id: q.id, x: f.x, y: f.y + 1, z: f.z, k: 'begin' });
    return L;
  }
  /** Alle halten inne und sehen her, bis sie wieder losgelassen werden */ still = false;
  /**
   * Eine Gruppe fuer einen Betriebszustand: Wo gerade niemand hinsieht, steht sie schon da; sonst kommt jeder zu Fuss von einem
   * der Eingaenge `from`.
   */
  place(
    q: Scene16,
    from: readonly (readonly [number, number, number?])[],
    /** Sie treten aus einer Tuer, auch vor aller Augen */ born = false,
  ): Live | null {
    const s = this.s,
      N = s.level.nav,
      f = new Frame(0, this.b.baseH(0, 0), 0, 0),
      L: Live = {
        q,
        f,
        cast: [],
        things: (q.things ?? []).map(([k, x, z, n]) => ({ k, x, y: this.b.col.ground(x, z, 1).y, z, yaw: 0, n })),
        t: 0,
        seen: 0,
        stay: 1e9,
        noise: 2,
        held: true,
      };
    // Platz schaffen: Wer ohnehin nur unterwegs ist und nicht gesehen wird, geht zuerst
    const spare = s.civ.list
      .filter(
        (c) =>
          c.role === 'resident' &&
          !c.ctl &&
          !s.inView(c.x, c.y + 1.4, c.z) &&
          Math.hypot(c.x - s.player.x, c.z - s.player.z) > 9 &&
          s.talk?.id !== c.id,
      )
      .sort((a, c) => Math.hypot(c.x - s.player.x, c.z - s.player.z) - Math.hypot(a.x - s.player.x, a.z - s.player.z));
    while (spare.length && s.civ.list.length + q.cast.length > LIFE16.people) s.civ.remove(spare.shift()!);
    for (const [i, R] of q.cast.entries()) {
      if (s.civ.list.length >= LIFE16.people + 6) break;
      const y = this.b.col.ground(R.p[0], R.p[1], 1).y,
        hidden = born || (!s.inView(R.p[0], y + 1.4, R.p[1]) && Math.hypot(R.p[0] - s.player.x, R.p[1] - s.player.z) > 5),
        door = from.find(([x, z, h = 0]) => !s.inView(x, h + 1.4, z) && Math.hypot(x - s.player.x, z - s.player.z) > 7);
      if (!hidden && !door) continue;
      const a = hidden ? R.p : door!,
        c = s.civ.hire(R.k, { x: a[0], y: hidden ? y : (door![2] ?? 0), z: a[1] });
      if (!c || N.zone.length === 0) continue;
      c.yaw = Math.atan2(R.p[0] - c.x, R.p[1] - c.z);
      L.cast.push({
        c,
        do: R.do,
        i: 0,
        t: hidden && !born ? this.r() * 4 : 0,
        on: false,
        off: false,
        delay: hidden && !born ? 0 : i * 0.9,
        pre: hidden ? null : ['go', R.p[0], R.p[1]],
      });
    }
    if (!L.cast.length && !L.things.length) return null;
    this.live.push(L);
    this.shown.push(q.id);
    return L;
  }
  /** Neue Anweisung fuer alle einer Gruppe */
  order(L: Live, make: (i: number, c: Civilian) => Do[]): void {
    L.cast.forEach((a, i) => Object.assign(a, { do: make(i, a.c), i: 0, t: 0, on: false, pre: null, delay: i * 0.5 }));
  }
  // ---------------------------------------------------------------- Fahrzeuge
  /** Moegliche Haltepunkte sammeln; geprueft werden sie danach einzeln in search(). */
  private arrive(q: Scene16): boolean {
    const R = q.ride,
      p = this.s.player;
    if (!R || this.ride?.active || this.quest) return false;
    const C: { t: number; d: number; e: number }[] = [];
    this.tracks.forEach((T, t) => {
      for (let d = 20; d < T.p.length - 9; d += 4) {
        const e = Math.hypot(T.p[d][0] - p.x, T.p[d][1] - p.z);
        if (e > (R.through ? 9 : 11) && e < 46) C.push({ t, d, e: e + this.r() * 8 });
      }
    });
    C.sort((a, b) => a.e - b.e);
    this.quest = { q, C: C.slice(0, 22), i: 0 };
    return true;
  }
  /** Sucht ohne Verteilung zu Ende; nur fuer Pruefwerkzeuge und Tests. */
  settle(): boolean {
    while (this.quest) this.search();
    return !!this.ride?.active;
  }
  /** Ein Haltepunkt je Schritt: Kommt und geht das Fahrzeug dort ungesehen? */
  private search(): void {
    const Q = this.quest;
    if (!Q) return;
    const c = Q.C[Q.i++],
      s = this.s,
      p = s.player,
      R = Q.q.ride!;
    if (!c || this.ride?.active) {
      // Nichts gefunden: in fuenf Sekunden steht der Spieler woanders
      this.quest = null;
      this.rideT = 5;
      return;
    }
    const T = this.tracks[c.t],
      S = new Shuttle(
        {
          path: T.p,
          stop: T.p[c.d],
          side: 1,
          tint: R.tint,
          plate: R.plate,
          kind: R.kind,
          stand: R.kind === 'truck' ? 34 : 9,
          through: R.through,
        },
        s.level,
      );
    if (!S.clears(p) || !S.start(p)) return;
    this.quest = null;
    this.ride = S;
    this.coming = Q.q;
    if (R.through) this.shown.push(Q.q.id);
    const at = S.pose();
    s.bus.emit('life', { id: Q.q.id, x: at.x, y: 1.2, z: at.z, k: 'ride', v: -1 });
  }
  private drive(dt: number): void {
    const B = this.ride,
      s = this.s;
    if (!B) return;
    const was = B.state,
      held = B.held,
      folk = [...s.civ.list.filter((c) => c.role !== 'shade'), ...s.foes.filter((E) => E.visible)];
    if (B.update(dt, s.player, folk) && this.coming) {
      const [x, z] = B.doorPos;
      this.stage(this.coming, new Frame(x, this.b.baseH(x, z), z, B.pose().h), true);
      this.coming = null;
    }
    if (B.held > 2) for (const c of s.civ.list) if (c.role === 'resident' && !c.ctl && B.blocked([c])) s.civ.aside(c, B.pose());
    if (held < 2.5 && B.held >= 2.5) {
      const p = B.pose();
      s.bus.emit('life', { id: 'car_horn', x: p.x, y: 1.2, z: p.z, k: 'sound' });
    }
    if (B.active) {
      if (s.player.zone === 0) B.push(s.player);
      for (const c of s.civ.list) B.push(c);
    }
    if (B.state !== was) {
      const p = B.pose();
      if (B.state === 'close' || B.state === 'out')
        s.bus.emit('life', { id: 'ride', x: p.x, y: 1.2, z: p.z, k: 'ride', v: B.state === 'out' ? 1 : 0 });
      if (!B.active) this.ride = null;
    }
  }
  // ---------------------------------------------------------------- Ablauf
  has(c: Civilian): boolean {
    return this.live.some((L) => L.cast.some((a) => a.c === c && !a.off));
  }
  /** Laerm in der Naehe verschluckt eigene Schritte. */
  hush(x: number, z: number): number {
    return this.live.some((L) => L.q.loud && L.cast.some((a) => a.on) && Math.hypot(L.f.x - x, L.f.z - z) < L.q.loud) ? LIFE16.mask : 1;
  }
  private free(a: Actor): void {
    const c = a.c;
    Object.assign(c, { ctl: false, work: null, tool: null, gesture: undefined, path: [], i: 0, t: 4 + this.r() * 8 });
    if (c.pose === 'walk' || c.pose === 'sit') c.pose = 'stand';
  }
  /** Szene aufloesen: Alle werden wieder gewoehnliche Bewohner und gehen ihrer Wege. */
  end(L: Live): void {
    for (const a of L.cast) if (!a.off && this.s.civ.list.includes(a.c)) this.free(a);
    this.live = this.live.filter((q) => q !== L);
    this.cool.set(L.q.id, this.s.time + 90);
  }
  clear(): void {
    for (const L of [...this.live]) this.end(L);
    this.ride = null;
    this.coming = null;
  }
  update(dt: number): void {
    const s = this.s,
      p = s.player;
    if (s.o.quiet || s.state !== 'playing' || !this.list.length) return;
    const hunt = s.foes.some((E) => E.visible && (E.state === 'CHASE' || E.state === 'ALERT')),
      calm = !hunt && !s.ghosting && s.stage < 9 && !s.exitOpen;
    this.drive(dt);
    if (calm) this.search();
    else this.quest = null;
    this.wait -= dt;
    this.rideT -= dt;
    if (calm && this.wait <= 0) {
      this.wait = 2.2;
      const free = this.live.filter((L) => !L.held).length,
        room = s.civ.list.length,
        C = this.list
          .filter(
            (q) =>
              q.at !== 'road' &&
              !this.live.some((L) => L.q === q) &&
              (this.cool.get(q.id) ?? 0) < s.time &&
              room + q.cast.length <= LIFE16.people,
          )
          .sort((a, b) => this.shown.filter((i) => i === a.id).length - this.shown.filter((i) => i === b.id).length || this.r() - 0.5);
      if (free < LIFE16.most && C.some((q) => this.begin(q))) this.wait = LIFE16.gap[0] + this.r() * (LIFE16.gap[1] - LIFE16.gap[0]);
    }
    if (calm && this.rideT <= 0 && !this.ride && p.zone === 0) {
      const q = this.list.find((v) => v.at === 'road');
      this.rideT =
        q && s.civ.list.length + q.cast.length <= LIFE16.people && this.begin(q)
          ? LIFE16.rideGap[0] + this.r() * (LIFE16.rideGap[1] - LIFE16.rideGap[0])
          : 5;
    }
    for (const L of [...this.live]) this.play(L, dt, hunt);
  }
  private play(L: Live, dt: number, hunt: boolean): void {
    const s = this.s,
      p = s.player,
      d = Math.hypot(L.f.x - p.x, L.f.z - p.z);
    L.t += dt;
    L.cast = L.cast.filter((a) => s.civ.list.includes(a.c));
    if (d < 34 && s.inView(L.f.px(0, 2), L.f.y + 1.2, L.f.pz(0, 2))) L.seen += dt;
    // Eine Verfolgung in der Naehe, Alarm oder genug gesehen: Der Alltag ist vorbei
    const scared = hunt && s.foes.some((E) => E.visible && Math.hypot(E.x - L.f.x, E.z - L.f.z) < 24);
    if (L.held ? scared : scared || !L.cast.length || L.seen > L.stay || (d > 78 && L.t > 20) || (L.t > 240 && d > 30)) {
      this.end(L);
      return;
    }
    if (L.q.sound && d < 45 && L.cast.some((a) => a.on)) {
      L.noise -= dt;
      if (L.noise <= 0) {
        L.noise = L.q.sound[1] * (0.85 + this.r() * 0.35);
        const a = L.cast.find((q) => q.on)!;
        s.bus.emit('life', { id: L.q.sound[0], x: a.c.x, y: a.c.y + 1, z: a.c.z, k: 'sound' });
      }
    }
    for (const a of L.cast) this.act(L, a, dt, p);
  }
  private act(L: Live, a: Actor, dt: number, p: { x: number; y: number; z: number; yaw: number }): void {
    const s = this.s,
      c = a.c,
      dp = Math.hypot(c.x - p.x, c.z - p.z);
    if (a.off) {
      // Er hat sich dem Spieler zugewandt; sind sie fertig, geht die Arbeit weiter
      if (dp > 5 && !c.ctl && !c.flee && !c.leaving && c.act === 'none' && c.role === 'resident' && !s.talk) {
        a.off = false;
        c.ctl = true;
        a.on = false;
      }
      return;
    }
    if (!c.ctl) {
      a.off = true;
      return;
    }
    if (this.still) {
      // Mitten in der Bewegung stehen geblieben; nur der Kopf folgt dem Spieler
      c.speed = damp(c.speed, 0, 12, dt);
      c.work = null;
      c.head = damp(c.head, clamp(angDiff(c.yaw, Math.atan2(p.x - c.x, p.z - c.z)), -1.3, 1.3), 2.2, dt);
      return;
    }
    if (dp < 2.3 && Math.abs(c.y - p.y) < 1.2 && !s.talk && s.inView(c.x, c.y + 1.4, c.z)) {
      // Ansprechbar wie jeder andere: Er laesst die Arbeit sinken und sieht her
      this.free(a);
      c.t = 12;
      c.pose = 'stand';
      c.yaw += angDiff(c.yaw, Math.atan2(p.x - c.x, p.z - c.z)) * 0.5;
      a.off = true;
      a.on = false;
      return;
    }
    if (a.delay > 0) {
      a.delay -= dt;
      return;
    }
    const D = a.pre ?? a.do[a.i % a.do.length];
    if (D[0] === 'go') {
      const [, x, z, tool] = D as ['go', number, number, Civilian['tool']?],
        to = { x: L.f.px(x, z), y: c.y + 0.2, z: L.f.pz(x, z) };
      c.work = null;
      c.tool = tool ?? null;
      if (!a.on) {
        a.on = true;
        a.t = 0;
        // Kein Weg: Er bleibt, wo er ist, und macht mit dem Naechsten weiter
        if (Math.hypot(to.x - c.x, to.z - c.z) < 0.5 || !s.civ.send(c, to)) return this.next(a);
      }
      a.t += dt;
      if (s.civ.lead(c, dt, tool === 'barrow' || tool === 'crate' || tool === 'sack' ? 0.85 : 1.1) || a.t > 45) this.next(a);
      return;
    }
    const [w, sec, o = {}] = D as [Work, number, import('../story/everyday').WorkOpt?];
    if (!a.on) {
      a.on = true;
      c.path = [];
      c.pose = w === 'smoke' || w === 'read' || w === 'wait' || w === 'sit' ? w : 'stand';
      c.work = c.pose === 'stand' ? w : null;
      c.tool = o.tool ?? null;
      c.act = 'none';
    }
    a.t += dt;
    c.speed = damp(c.speed, 0, 8, dt);
    const f = o.f ?? [c.x, -1],
      yaw = o.f ? Math.atan2(L.f.px(f[0], f[1]) - c.x, L.f.pz(f[0], f[1]) - c.z) : L.f.yaw + Math.PI;
    if (w === 'dance') {
      // Beide drehen sich langsam umeinander
      const q = o.f!,
        cx = L.f.px((q[0] + (q[0] ? 0 : 0.62)) / 2, q[1]),
        cz = L.f.pz((q[0] + (q[0] ? 0 : 0.62)) / 2, q[1]),
        g = L.t * 0.42 + (q[0] ? 0 : Math.PI) + L.f.yaw,
        px = cx + Math.cos(g) * 0.31,
        pz = cz - Math.sin(g) * 0.31;
      c.walked += Math.hypot(px - c.x, pz - c.z) * 0.6;
      c.x = px;
      c.z = pz;
      c.yaw = Math.atan2(cx - px, cz - pz);
    } else c.yaw += angDiff(c.yaw, yaw) * (1 - Math.exp(-4 * dt));
    if (o.at) {
      // Auf die Bank: der letzte halbe Schritt fuehrt neben das Wegenetz
      const k = 1 - Math.exp(-5 * dt);
      if (o.up) c.y += (this.b.col.ground(...([L.f.px(...o.at), L.f.pz(...o.at)] as const), L.f.y + 0.6).y + o.up - c.y) * k;
      c.x += (L.f.px(...o.at) - c.x) * k;
      c.z += (L.f.pz(...o.at) - c.z) * k;
    }
    c.head = damp(c.head, w === 'look' ? 0 : Math.sin(L.t * 0.4 + c.id) * 0.25, 3, dt);
    if (a.t >= sec) {
      if (o.add) {
        const Q = L.things[o.add[0]],
          full = L.q.things![o.add[0]][3];
        if (Q) Q.n = clamp(Q.n + o.add[1], 0, 9);
        // Ist der eine Stapel leer, wandert er wieder zurueck: der naechste Wagen, die naechste Kiste
        if (Q && Q.n === 0 && full > 0 && !['line', 'birds'].includes(Q.k) && o.add[1] < 0)
          for (const [i, T] of L.things.entries()) if (T.k === Q.k) T.n = L.q.things![i][3];
      }
      this.next(a);
    }
  }
  private next(a: Actor): void {
    if (a.pre) a.pre = null;
    else a.i = (a.i + 1) % a.do.length;
    a.t = 0;
    a.on = false;
  }
}
