import { Shuttle } from './shuttle';
import { clamp, rng, segDist, smooth, type Rng } from '../engine/math';
import type { BuiltLevel, L10n } from '../levels/types';
import type { DeviceDef, Node3 } from '../world/builder';
import type { Surface } from '../world/collision';
import type { HintSrc, Militia } from '../enemies/militia';
import type { Civilians } from './civilians';
import type { Player } from '../player/player';
import type { NightDef, Variant } from './night';

/**
 * Die zehn Stadtregeln. Jede gibt dem Spieler einen Vorteil und ein Risiko und wirkt auf dieselben Groessen, die auch die
 * Miliz benutzt: Geraeusch, Licht, Sichtlinie und gemeldete Orte. Eine Regel haelt nur ihren eigenen kleinen Zustand;
 * Spieler, Beamter und Bewohner bleiben die einzigen Quellen ihrer Werte.
 */
export type RuleEvent =
  | { k: 'print'; x: number; y: number; z: number; yaw: number }
  | { k: 'trail' | 'trailLost'; x: number; y: number; z: number }
  | { k: 'steam'; x: number; y: number; z: number; dur: number; r: number }
  | { k: 'signal' | 'horn' | 'hornEnd'; x: number; y: number; z: number; dur: number }
  | { k: 'clank' | 'ring' | 'whistle'; x: number; y: number; z: number }
  | { k: 'use'; x: number; y: number; z: number; id: number }
  | { k: 'believed' | 'doubted'; x: number; y: number; z: number }
  | { k: 'crowd'; x: number; y: number; z: number }
  /** Prypjat: ein Klick des Zaehlers, v = Messwert 0..1; und ein Sammlerstueck, das jemand ueberreicht */
  | { k: 'tick'; v: number }
  | { k: 'piece'; id: string }
  /** Kasan: Kontrollstelle angekuendigt, umgezogen oder Meldung eines Postens */
  | { k: 'post'; phase: 'call' | 'move' | 'report'; x: number; y: number; z: number; n: number }
  /** Omsk: eine neue Wetterphase beginnt */
  | { k: 'weather'; f: 'calm' | 'wind' | 'storm' | 'ease'; x: number; y: number; z: number }
  /** Werkssirene ruft die Schicht an ein Tor (Jekaterinburg) */
  | { k: 'shift'; x: number; y: number; z: number; gate: number }
  /** Linienbus: -1 kommt, 0 schliesst, 1 faehrt ab */
  | { k: 'bus'; x: number; y: number; z: number; v: number }
  | { k: 'gustSign' | 'gust'; x: number; y: number; z: number; group: number }
  | { k: 'plan'; x: number; y: number; z: number; route: number }
  | { k: 'learn' }
  /** Klang, Satz oder Papier aus einer Aufgabe der Zusatzkampagne */
  | { k: 'act'; id: string; x: number; y: number; z: number; gain: number; cue: string }
  | { k: 'note'; text: L10n; dur: number }
  | { k: 'paper'; id: string };
export interface RuleHost {
  readonly level: BuiltLevel;
  readonly player: Player;
  readonly enemy: Militia;
  readonly civ: Civilians;
  readonly time: number;
  readonly stage: number;
  readonly hidden: number;
  readonly lit: number;
  readonly lightOn: boolean;
  emit(e: RuleEvent): void;
  /** Schranken, Wachen und gesprochene Zeilen; nur wo eine Stadt sie braucht */
  gate?(id: number, open: boolean): void;
  guard?(at: { x: number; z: number; yaw: number }[]): void;
  say?(id: string, who: 'civ' | 'miliz', q: { x: number; y: number; z: number }): void;
}
/** Dauerhafte, stumme Anzeige einer wirkenden Regel (auch ohne Ton verstaendlich). `v` 0..1 = verbleibender Anteil. */
export interface RuleSign {
  key: string;
  v: number;
  good: boolean;
}
/** Wie lange ein Abdruck lesbar bleibt: Rennen tritt tief ein, Gehen flach, geduckt kaum. */
export const TRACK = { run: 48, walk: 20, crouch: 11 };
export const trackLife = (p: { sprinting: boolean; crouch: number }): number =>
  p.sprinting ? TRACK.run : p.crouch > 0.5 ? TRACK.crouch : TRACK.walk;
export const HORN = { period: 38, warn: 3.2, dur: 6.5, noise: 0.22 };
export const STEAM = { dur: 15, r: 6.2, cool: 26 };
export const GUST = { period: 34, sign: 4.5, dur: 10 };
export const CROWD = { period: 54, first: 20 };
const V0 = { x: 0, y: 0, z: 0 };

export class CityRule {
  protected readonly r: Rng;
  learned = false;
  /** Sperrzeit je Geraet und wie oft es schon benutzt wurde */
  readonly cool: number[];
  readonly uses: number[];
  constructor(
    protected h: RuleHost,
    readonly n: NightDef,
    readonly v: Variant,
    seed: number,
  ) {
    this.r = rng(seed ^ 0x4c11);
    this.cool = h.level.b.devices.map(() => 0);
    this.uses = h.level.b.devices.map(() => 0);
  }
  /** Regelzeit: durch die Variante verschoben, damit derselbe Takt nicht jede Nacht gleich beginnt. */
  get t(): number {
    return this.h.time + this.v.phase;
  }
  protected learn(): void {
    if (this.learned) return;
    this.learned = true;
    this.h.emit({ k: 'learn' });
  }
  update(dt: number): void {
    for (let i = 0; i < this.cool.length; i++) this.cool[i] = Math.max(0, this.cool[i] - dt);
  }
  step(s: Surface, sprint: boolean): void {
    void [s, sprint];
  }
  /** Faktor auf die Lautstaerke eigener Schritte. */
  noise(): number {
    return 1;
  }
  /** Faktor auf die Abstaende zwischen Erscheinungen; unter 1 = haeufiger */
  haunt(): number {
    return 1;
  }
  /** Faktor auf die Sichtweite des Beamten, bezogen auf den Spieler. */
  sight(d: number): number {
    void d;
    return 1;
  }
  veil(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
    void [ax, ay, az, bx, by, bz];
    return false;
  }
  lamp(_k: number, group: string, v: number): number {
    void group;
    return v;
  }
  /** Er hat den Spieler gerade aus den Augen verloren. */
  lost(): void {}
  /** Lesbare Spuren des Spielers, juengste zuletzt */
  trail(): readonly { x: number; y: number; z: number; t: number }[] {
    return [];
  }
  sign(): RuleSign | null {
    return null;
  }
  ready(d: DeviceDef): boolean {
    return this.cool[d.id] <= 0;
  }
  use(d: DeviceDef): boolean {
    if (!this.ready(d)) return false;
    this.uses[d.id]++;
    this.h.emit({ k: 'use', x: d.x, y: d.y, z: d.z, id: d.id });
    return true;
  }
  protected node(p: { x: number; y?: number; z: number }): Node3 {
    return { x: p.x, y: p.y ?? this.h.level.b.baseH(p.x, p.z) + 0.2, z: p.z };
  }
}

/** 01 Workuta: Im frischen Schnee bleibt eine Spur. Findet er sie, folgt er dem letzten sichtbaren Abschnitt. */
export class Prints extends CityRule {
  tracks: { x: number; y: number; z: number; t: number; life: number }[] = [];
  private at = -1;
  private seenAt = -1e9;
  /** Sekunden, seit er zuletzt einer Spur des Spielers folgte */
  get follower(): number {
    return this.h.time - this.seenAt;
  }
  trail(): readonly { x: number; y: number; z: number; t: number }[] {
    return this.tracks;
  }
  private scan = 0;
  private given = -1;
  /** So nah muss er davorstehen, um eine Spur zu lesen */
  protected reach(): number {
    return 7.5;
  }
  /** Neuschnee: weder Weg noch Platz noch Strasse. */
  fresh(x: number, z: number): boolean {
    const m = this.h.level.b.mask,
      i = Math.floor((x - m.x0) / m.cell),
      j = Math.floor((z - m.z0) / m.cell);
    if (i < 0 || j < 0 || i >= m.n || j >= m.n) return true;
    const o = (j * m.n + i) * 4;
    return m.data[o] < 90 && m.data[o + 1] < 90 && m.data[o + 2] < 90;
  }
  step(s: Surface): void {
    const p = this.h.player;
    if (s !== 'snow' || p.zone > 0 || !this.fresh(p.x, p.z)) return;
    this.tracks.push({ x: p.x, y: p.y, z: p.z, t: this.h.time, life: trackLife(p) });
    if (this.tracks.length > 90) {
      this.tracks.shift();
      this.at--;
    }
    if (this.tracks.length > 7) this.learn();
  }
  update(dt: number): void {
    super.update(dt);
    const { enemy: E, level: L, time } = this.h,
      T = this.tracks;
    // Die aelteste zuerst; im Wind kann auch eine juengere flache schon verweht sein, sie faellt beim naechsten Mal heraus
    while (T.length && time - T[0].t > T[0].life) {
      T.shift();
      this.at--;
      this.given--;
    }
    this.scan -= dt;
    if (this.scan > 0 || !E.visible || this.h.stage < 1) return;
    this.scan = 0.3;
    const S = E.state;
    if (S !== 'PATROL' && S !== 'SEARCH' && !(S === 'FOLLOW' && (E.lead === 'prints' || E.lead === 'radio'))) return;
    // Juengster Abdruck, den er aus der Naehe wirklich sieht
    const R = this.reach();
    let k = -1;
    for (let i = T.length - 1; i > Math.max(this.given, -1); i--) {
      const q = T[i],
        d = Math.hypot(q.x - E.x, q.z - E.z);
      if (time - q.t < q.life && d < R && Math.abs(q.y - E.y) < 2 && L.b.col.los(E.x, E.y + 1.7, E.z, q.x, q.y + 0.15, q.z)) {
        k = i;
        break;
      }
    }
    if (k < 0) {
      if (this.at >= 0 && S !== 'FOLLOW') {
        this.at = -1;
        this.h.emit({ k: 'trailLost', x: E.x, y: E.y, z: E.z });
      }
      return;
    }
    // Der Faehrte entlang, solange die Abstaende stimmen; auf Asphalt reisst sie ab
    let e = k;
    while (e + 1 < T.length && e - k < 6 && Math.hypot(T[e + 1].x - T[e].x, T[e + 1].z - T[e].z) < 4) e++;
    const first = this.at < 0;
    this.at = e;
    this.given = e;
    this.seenAt = time;
    if (E.tell('prints', T[e].x, T[e].y, T[e].z) && first) this.h.emit({ k: 'trail', x: E.x, y: E.y, z: E.z });
  }
  sign(): RuleSign | null {
    const p = this.h.player,
      T = this.tracks,
      l = T[T.length - 1];
    return p.speed > 0.8 && l && this.h.time - l.t < 1.4
      ? { key: l.life > TRACK.walk ? 'rule.prints' : 'rule.printsSoft', v: l.life / TRACK.run, good: l.life <= TRACK.walk }
      : null;
  }
}

export const BURAN = { calm: 46, rise: 24, storm: 36, ease: 12, veil: 12.5, reach: 6.5 };
/**
 * 19 Omsk (Nachtrag 0.17, §3): drei Wetterphasen. Ruhige Nacht: weite Sicht, auch fuer ihn, und jede Spur bleibt stehen. Starker
 * Wind: Schritte gehen unter, Spuren verwehen schneller. Schneesturm: Auf mehr als ein paar Schritte sieht niemand etwas, nur unter
 * einer Laterne bleibt man sichtbar. Spuren liest er nur, wenn er wirklich davorsteht.
 */
export class Buran extends Prints {
  /** Verschiebung, damit Testszenen und Vorfuehrung eine Phase herbeirufen koennen */
  private skew = 0;
  private was = '';
  static readonly period = BURAN.calm + BURAN.rise + BURAN.storm + BURAN.ease;
  /** f = Phase, w = Wind 0..1, s = Sturm 0..1, left = Sekunden bis zur naechsten Phase */
  weather(): { f: 'calm' | 'wind' | 'storm' | 'ease'; w: number; s: number; left: number } {
    const P = Buran.period,
      u = (((this.t + this.skew) % P) + P) % P,
      a = BURAN.calm,
      b = a + BURAN.rise,
      c = b + BURAN.storm;
    if (u < a) return { f: 'calm', w: 0.16, s: 0, left: a - u };
    if (u < b) return { f: 'wind', w: 0.16 + 0.6 * smooth(a, a + 9, u), s: 0.3 * smooth(b - 6, b, u), left: b - u };
    if (u < c) return { f: 'storm', w: 0.76 + 0.24 * smooth(b, b + 4, u), s: 0.3 + 0.7 * smooth(b, b + 4.5, u), left: c - u };
    const k = smooth(c, P, u);
    return { f: 'ease', w: 1 - 0.84 * k, s: 1 - smooth(c, c + BURAN.ease * 0.7, u), left: P - u };
  }
  /** Die Phase beginnt in `sec` Sekunden (Vorfuehrung, Testszenen) */
  force(f: 'calm' | 'wind' | 'storm', sec = 0): void {
    const at = f === 'calm' ? 0 : f === 'wind' ? BURAN.calm : BURAN.calm + BURAN.rise;
    this.skew = at - sec - this.t;
  }
  protected reach(): number {
    return BURAN.reach * (1 - 0.45 * this.weather().s);
  }
  update(dt: number): void {
    const q = this.weather();
    // Wind und Schneefall tragen die Spuren ab: im Sturm ist eine frische nach wenigen Sekunden fort
    const wear = q.w < 0.2 ? 0 : 1.1 * q.w + 5.5 * q.s;
    if (wear > 0) for (const t of this.tracks) t.life -= wear * dt;
    super.update(dt);
    if (q.f === this.was) return;
    const first = this.was === '';
    this.was = q.f;
    if (first) return;
    const p = this.h.player,
      W = this.h.level.def.env.wind,
      n = Math.hypot(W[0], W[1]) || 1;
    // Aus der Richtung, aus der der Wind kommt
    this.h.emit({ k: 'weather', f: q.f, x: p.x - (W[0] / n) * 26, y: p.y + 9, z: p.z - (W[1] / n) * 26 });
    if (q.f === 'wind') this.learn();
    if (q.f === 'storm') this.h.enemy.listen(3);
  }
  noise(): number {
    const q = this.weather();
    return this.h.player.zone > 0 ? 1 : 1 - 0.72 * q.w;
  }
  sight(): number {
    if (this.h.player.zone > 0) return 1;
    const q = this.weather(),
      lamp = this.h.lit > 0.9 || this.h.lightOn;
    // Unter einer Laterne steht man auch im Sturm im Hellen
    return (1.14 - 0.3 * q.w) * (1 - q.s * (lamp ? 0.32 : 0.68));
  }
  veil(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
    void [ay, by];
    const s = this.weather().s;
    return s > 0.5 && this.h.player.zone === 0 && Math.hypot(ax - bx, az - bz) > BURAN.veil / s;
  }
  sign(): RuleSign | null {
    const q = this.weather();
    if (q.f === 'storm') return { key: 'rule.storm', v: q.left / BURAN.storm, good: true };
    if (q.f === 'wind') return { key: 'rule.wind', v: 1 - q.left / BURAN.rise, good: false };
    return super.sign();
  }
}

export const POSTS = { first: 30, stay: 46, call: 11, see: 14, fill: 2.3, cool: 16, active: 2 };
/**
 * 20 Kasan (Nachtrag 0.17, §4.3): die geschlossene Stadt. Zwei von fuenf Kontrollstellen stehen zugleich: Schranke zu, Posten davor,
 * Strasse gesperrt. Alle knappe Minute zieht eine um. Die Reihenfolge liegt fuer die ganze Nacht fest und ist vorher zu erfahren:
 * ueber Funk, von Bewohnern und am Blinklicht der naechsten Stelle. Ein Posten verfolgt niemanden, er meldet nur.
 */
export class Closed extends CityRule {
  private readonly posts = this.n.posts ?? [];
  private readonly door: number[];
  /** Reihenfolge der Nacht; next laeuft sie im Kreis ab */
  readonly order: readonly number[];
  private k: number = POSTS.active;
  /** Besetzte Stellen, laengste zuerst */
  on: number[];
  /** Angekuendigt: diese Stelle wird als naechste besetzt */
  due: number | null = null;
  private at = POSTS.first + (this.v.phase % 9);
  private cool2 = 0;
  /** 0..1: wie weit ein Posten schon sicher ist, jemanden gesehen zu haben */
  seen = 0;
  private by = -1;
  private look = 0;
  private hit = false;
  private last = false;
  constructor(h: RuleHost, n: NightDef, v: Variant, seed: number) {
    super(h, n, v, seed);
    const D = h.level.b.doors;
    this.door = this.posts.map((p) => {
      const g = D.filter((d) => d.locked === 'gate').sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
      return g && Math.hypot(g.x - p.x, g.z - p.z) < 4 ? g.id : -1;
    });
    // Der Startwert waehlt Anfang und Drehsinn; benachbarte Stellen folgen nie unmittelbar aufeinander
    const N = this.posts.length,
      a = Math.floor(this.r() * N),
      s = this.r() < 0.5 ? 2 : N - 2;
    this.order = Array.from({ length: N }, (_, i) => (a + i * s) % N);
    this.on = this.order.slice(0, POSTS.active);
  }
  /** Ort einer Stelle; die Wache steht vor der Schranke */
  guards(): { x: number; z: number; yaw: number }[] {
    return this.on.map((i) => this.posts[i].guard);
  }
  get next(): number {
    return this.order[this.k % this.order.length];
  }
  left(): number {
    return this.at - this.h.time;
  }
  soon(sec: number): void {
    this.at = this.h.time + sec;
  }
  private first = true;
  private set(): void {
    this.posts.forEach((_, i) => this.door[i] >= 0 && this.h.gate?.(this.door[i], !this.on.includes(i)));
    this.h.guard?.(this.guards());
  }
  update(dt: number): void {
    super.update(dt);
    const t = this.h.time,
      p = this.h.player;
    if (!this.posts.length) return;
    if (this.first) {
      this.first = false;
      this.set();
    }
    if (this.h.stage >= 9 && !this.last) {
      // Flucht: Die Trupps ruecken ab, nur die Stelle, die am weitesten weg ist, bleibt zu
      this.last = true;
      this.due = null;
      const far = [...this.posts.keys()].sort(
        (a, b) => Math.hypot(this.posts[b].x - p.x, this.posts[b].z - p.z) - Math.hypot(this.posts[a].x - p.x, this.posts[a].z - p.z),
      )[0];
      this.on = [far];
      this.set();
    }
    if (this.due === null && t >= this.at - POSTS.call && this.h.stage < 9) {
      this.due = this.next;
      const q = this.posts[this.due],
        o = this.posts[this.on[0]];
      this.h.emit({ k: 'post', phase: 'call', x: q.x, y: 2, z: q.z, n: this.due });
      this.h.say?.(q.call, 'miliz', { x: o.guard.x, y: this.h.level.b.baseH(o.guard.x, o.guard.z), z: o.guard.z });
    }
    if (this.due !== null && t >= this.at) {
      const q = this.posts[this.due];
      // Niemand wird von einer Schranke getroffen: Steht jemand darin, wartet der Trupp
      if (Math.hypot(p.x - q.x, p.z - q.z) < 3.2) this.at = t + 1.5;
      else {
        this.on = [...this.on.slice(1), this.due];
        this.k++;
        this.due = null;
        this.at = t + POSTS.stay + this.r() * 10;
        this.set();
        this.h.emit({ k: 'post', phase: 'move', x: q.x, y: 2, z: q.z, n: this.on[this.on.length - 1] });
      }
    }
    this.watch(dt);
  }
  /** Ein Posten sieht, wer im Freien nah oder unter einer Laterne vorbeigeht. Er ruft, er laeuft nicht hinterher. */
  private watch(dt: number): void {
    const p = this.h.player,
      L = this.h.level.b;
    this.cool2 = Math.max(0, this.cool2 - dt);
    if ((this.look -= dt) <= 0) {
      this.look = 0.15;
      this.by = -1;
      const R = POSTS.see * (this.h.lit > 0.9 || this.h.lightOn ? 1 : 0.62) * (p.crouch > 0.5 ? 0.7 : 1);
      if (p.zone === 0 && this.h.hidden < 0)
        for (const i of this.on) {
          const g = this.posts[i].guard,
            dx = p.x - g.x,
            dz = p.z - g.z,
            d = Math.hypot(dx, dz),
            y = L.baseH(g.x, g.z);
          // Von hinten bemerkt er nur, wer ihm fast auf die Fuesse tritt
          if (d > R || ((Math.sin(g.yaw) * dx + Math.cos(g.yaw) * dz) / (d || 1) < -0.2 && d > 4)) continue;
          if (L.col.los(g.x, y + 1.7, g.z, p.x, p.eye, p.z)) this.by = i;
        }
      if (!this.learned)
        for (const i of [...this.on, ...(this.due === null ? [] : [this.due])])
          if (Math.hypot(p.x - this.posts[i].x, p.z - this.posts[i].z) < 26) this.learn();
    }
    this.seen = clamp(this.seen + (this.by >= 0 && this.cool2 <= 0 ? dt / POSTS.fill : -dt * 0.55), 0, 1);
    if (this.seen < 1) return;
    const g = this.posts[this.by].guard;
    this.seen = 0;
    this.cool2 = POSTS.cool;
    this.hit = true;
    this.h.emit({ k: 'post', phase: 'report', x: g.x, y: 2, z: g.z, n: this.by });
    if (this.h.enemy.visible) this.h.enemy.tell('radio', p.x, p.y, p.z);
  }
  get reported(): boolean {
    return this.hit;
  }
  sign(): RuleSign | null {
    if (this.seen > 0.05) return { key: 'rule.postSee', v: this.seen, good: false };
    return this.due !== null ? { key: 'rule.post' + this.due, v: clamp(this.left() / POSTS.call, 0, 1), good: true } : null;
  }
}

/** 02 Norilsk: Das Ventil macht beiden Seiten die Sicht zu und lockt ihn an die Quelle. */
export class Valve extends CityRule {
  clouds: { x: number; y: number; z: number; t0: number }[] = [];
  private seen = 0;
  /** Dichte 0..1 einer Wolke zur Spielzeit. */
  dens(c: { t0: number }): number {
    const u = this.h.time - c.t0;
    return smooth(0, 1.6, u) * (1 - smooth(STEAM.dur - 3, STEAM.dur, u));
  }
  use(d: DeviceDef): boolean {
    if (!super.use(d)) return false;
    this.cool[d.id] = STEAM.cool;
    this.clouds.push({ x: d.at.x, y: d.at.y, z: d.at.z, t0: this.h.time });
    this.h.emit({ k: 'steam', x: d.at.x, y: d.at.y, z: d.at.z, dur: STEAM.dur, r: STEAM.r });
    this.h.enemy.tell('alarm', d.at.x, d.at.y, d.at.z);
    return true;
  }
  /** Vorfuehrung: Dampf aus der naechsten Leitung, ohne den Beamten zu verstaendigen; er kommt dort von selbst. */
  puff(x: number, z: number): void {
    const d = [...this.h.level.b.devices].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    if (!d) return;
    this.cool[d.id] = STEAM.cool * 0.7;
    this.clouds.push({ x: d.at.x, y: d.at.y, z: d.at.z, t0: this.h.time });
    this.h.emit({ k: 'use', x: d.x, y: d.y, z: d.z, id: d.id });
    this.h.emit({ k: 'steam', x: d.at.x, y: d.at.y, z: d.at.z, dur: STEAM.dur, r: STEAM.r });
  }
  update(dt: number): void {
    super.update(dt);
    this.clouds = this.clouds.filter((c) => this.h.time - c.t0 < STEAM.dur);
    // Beim Vorbeigehen am ersten Ventil erklaert sich die Regel
    if (!this.learned) {
      const p = this.h.player,
        d = this.h.level.b.devices.find((q) => Math.hypot(q.x - p.x, q.z - p.z) < 5 && Math.abs(q.y - p.y) < 2.5);
      this.seen = d ? this.seen + dt : 0;
      if (this.seen > 0.4) this.learn();
    }
  }
  veil(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
    for (const c of this.clouds) {
      const k = this.dens(c);
      if (k < 0.45 || Math.min(ay, by) > c.y + 5) continue;
      const R = STEAM.r * (0.55 + 0.45 * k),
        in0 = Math.hypot(ax - c.x, az - c.z) < R,
        in1 = Math.hypot(bx - c.x, bz - c.z) < R;
      // Quer hindurch sieht niemand; aus der Wolke heraus oder hinein nur auf kurze Entfernung
      if (in0 || in1) {
        if (Math.hypot(ax - bx, az - bz) > 3.4) return true;
      } else if (segDist(c.x, c.z, ax, az, bx, bz) < R * 0.8) return true;
    }
    return false;
  }
  sign(): RuleSign | null {
    const p = this.h.player;
    for (const c of this.clouds)
      if (Math.hypot(p.x - c.x, p.z - c.z) < STEAM.r) return { key: 'rule.steam', v: 1 - (this.h.time - c.t0) / STEAM.dur, good: true };
    return null;
  }
}

/** 03 Murmansk: Waehrend des Horns hoert er schlecht, sieht aber gut. Ein Hafenlicht kuendigt es an. */
export class Horn extends CityRule {
  private was = '';
  phase(): 'quiet' | 'signal' | 'horn' {
    const u = (((this.t % HORN.period) + HORN.period) % HORN.period) - (HORN.period - HORN.warn - HORN.dur);
    return u < 0 ? 'quiet' : u < HORN.warn ? 'signal' : 'horn';
  }
  /** Sekunden seit Beginn der laufenden Phase bzw. bis zum Signal. */
  left(): number {
    const u = ((this.t % HORN.period) + HORN.period) % HORN.period;
    return this.phase() === 'horn' ? HORN.period - u : this.phase() === 'signal' ? HORN.period - HORN.dur - u : 0;
  }
  update(dt: number): void {
    super.update(dt);
    const f = this.phase(),
      q = this.n.horn ?? [0, 0],
      at = { x: q[0], y: 8, z: q[1] };
    if (f === this.was) return;
    const first = this.was === '';
    this.was = f;
    if (f === 'signal') this.h.emit({ k: 'signal', ...at, dur: HORN.warn });
    else if (f === 'horn') {
      this.h.emit({ k: 'horn', ...at, dur: HORN.dur });
      this.learn();
    } else if (!first) {
      this.h.emit({ k: 'hornEnd', ...at, dur: 0 });
      // Verstummt es, bleibt er stehen und horcht umso genauer
      this.h.enemy.listen(3.2);
    }
  }
  noise(): number {
    return this.phase() === 'horn' ? HORN.noise : 1;
  }
  lamp(_k: number, group: string, v: number): number {
    if (group !== 'horn') return v;
    const f = this.phase();
    return f === 'horn' ? 1 : f === 'signal' ? (Math.sin(this.left() * 9.5) > -0.1 ? 1 : 0.05) : 0.1;
  }
  sign(): RuleSign | null {
    const f = this.phase();
    if (f === 'quiet') return null;
    return f === 'horn'
      ? { key: 'rule.horn', v: this.left() / HORN.dur, good: true }
      : { key: 'rule.hornSoon', v: this.left() / HORN.warn, good: false };
  }
}

/** 04 Leningrad und 09 Wladiwostok: Er laeuft zum Engpass, den die beobachtete Laufrichtung nahelegt. */
export class Cutoff extends CityRule {
  private next = 0;
  lost(): void {
    if (this.h.time < this.next || this.h.stage < 2) return;
    const C = (this.n.cuts ?? []).map((q) => this.node(q));
    if (!this.h.enemy.cutoff(C, this.n.rule === 'heights' ? 5 : 7)) return;
    this.next = this.h.time + 24;
    this.learn();
  }
  sign(): RuleSign | null {
    const E = this.h.enemy;
    if (E.state !== 'AMBUSH' || !E.visible) return null;
    const p = this.h.player,
      d = Math.hypot(E.x - p.x, E.z - p.z),
      c = this.h.level.b.col;
    return d < 60 && c.los(p.x, p.eye, p.z, E.x, E.y + 1.6, E.z)
      ? { key: this.n.rule === 'heights' ? 'rule.stairs' : 'rule.bridge', v: 1, good: false }
      : null;
  }
}

/** 05 Wolgograd (und der Hof in 10): Wanderndes Licht. Im Kegel sieht er Bewegung frueher, braucht aber freie Sicht. */
export class Sweep extends CityRule {
  /** Mittelpunkt des Lichts am Boden. */
  beam(i: number, later = 0): { x: number; z: number; r: number; src: [number, number, number] } {
    const B = this.n.beams![i],
      N = B.pts.length - 1,
      u = ((((B.sync ? this.h.time + later : this.t + later) / B.period) % 1) + 1) % 1,
      // Hin und zurueck, an den Enden kurz verweilend
      w = smooth(0.03, 0.47, u) - smooth(0.53, 0.97, u),
      s = clamp(w, 0, 0.9999) * N,
      k = Math.floor(s),
      a = B.pts[k],
      b = B.pts[Math.min(N, k + 1)],
      f = s - k;
    return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, r: B.r, src: B.src };
  }
  /** Liegt der Punkt in `sec` Sekunden (mit Sicherheitsabstand) im Licht? */
  ahead(x: number, z: number, sec: number, margin = 0): boolean {
    for (let i = 0; i < (this.n.beams?.length ?? 0); i++) {
      const q = this.beam(i, sec);
      if (Math.hypot(q.x - x, q.z - z) < q.r + margin) return true;
    }
    return false;
  }
  inside(x: number, y: number, z: number): boolean {
    const c = this.h.level.b.col;
    for (let i = 0; i < (this.n.beams?.length ?? 0); i++) {
      const q = this.beam(i);
      if (Math.hypot(q.x - x, q.z - z) < q.r && c.los(q.src[0], q.src[1], q.src[2], x, y + 1.3, z)) return true;
    }
    return false;
  }
  private lit = false;
  private lt = 0;
  update(dt: number): void {
    super.update(dt);
    this.lt -= dt;
    if (this.lt > 0) return;
    this.lt = 0.12;
    const p = this.h.player;
    this.lit = p.zone === 0 && this.inside(p.x, p.y, p.z);
    if (this.lit) this.learn();
    else if (!this.learned)
      for (let i = 0; i < (this.n.beams?.length ?? 0); i++) {
        const q = this.beam(i);
        if (Math.hypot(q.x - p.x, q.z - p.z) < q.r + 9) this.learn();
      }
  }
  sight(): number {
    return this.lit ? 1.75 : 0.82;
  }
  sign(): RuleSign | null {
    return this.lit ? { key: 'rule.beam', v: 1, good: false } : null;
  }
}

/** 06 Swerdlowsk (und das Telefon in 10): Falscher Alarm. Beim zweiten gleichen Versuch prueft er erst die Abzweigung. */
export class Alarm extends CityRule {
  private seen = 0;
  private last = -1e9;
  /** Sekunden seit dem letzten Alarm */
  get ago(): number {
    return this.h.time - this.last;
  }
  use(d: DeviceDef): boolean {
    if (d.kind === 'plan') return this.plan(d);
    if (!super.use(d)) return false;
    this.cool[d.id] = 24;
    this.last = this.h.time;
    const again = this.uses[d.id] > 1,
      q = this.h.level.nav.nearest(d.at.x, d.at.y, d.at.z, 3),
      N = this.h.level.nav,
      to = q < 0 ? d.at : { x: N.x[q], y: N.y[q], z: N.z[q] };
    const ok = this.h.enemy.tell('alarm', to.x, to.y, to.z, again ? d.fork : null);
    if (ok && this.h.enemy.visible) this.h.emit({ k: again ? 'doubted' : 'believed', x: d.x, y: d.y, z: d.z });
    return true;
  }
  protected plan(d: DeviceDef): boolean {
    this.h.emit({ k: 'use', x: d.x, y: d.y, z: d.z, id: d.id });
    return true;
  }
  update(dt: number): void {
    super.update(dt);
    if (this.learned) return;
    const p = this.h.player,
      d = this.h.level.b.devices.find((q) => q.kind !== 'plan' && Math.hypot(q.x - p.x, q.z - p.z) < 5 && Math.abs(q.y - p.y) < 2.5);
    this.seen = d ? this.seen + dt : 0;
    if (this.seen > 0.4) this.learn();
  }
}

export const SHIFT = { first: 24, period: 62, flow: 15, call: 2.4 };
/**
 * 06 Jekaterinburg (Nachtrag 0.17): Vier Werkstore und ein Schichtwechsel, der nie zweimal am selben Tor stattfindet. Solange eine
 * Schicht durch ein Tor geht, kontrolliert er dort Ausweise. Verliert er einen in dieser Zeit, glaubt er, man sei mit ihr gegangen;
 * sonst laeuft er zu dem Tor, das die letzte Laufrichtung nahelegt. Die Stempeluhr ruft die Schicht sofort.
 */
type Flow = NonNullable<NightDef['crowd']>[number];
export class Works extends Alarm {
  private next = SHIFT.first + (this.v.phase % 11);
  private gate = -1;
  private due: { q: Flow; t: number } | null = null;
  /** Laufende Schicht: Tor und Ende */
  flow: { gate: number; until: number } | null = null;
  private cutAt = 0;
  private readonly gates = this.n.gates ?? [];
  /** Naechster Wechsel in `sec` Sekunden (Spieltest-Szene) */
  soon(sec: number): void {
    this.next = Math.min(this.next, this.h.time + sec);
  }
  private pick(near?: { x: number; z: number }): Flow | null {
    const C = (this.n.crowd ?? []).filter((c) => c.gate !== undefined && c.gate !== this.gate),
      G = this.gates,
      d = (c: Flow, p: { x: number; z: number }): number => Math.hypot(G[c.gate!].x - p.x, G[c.gate!].z - p.z);
    if (!C.length) return null;
    if (near) return [...C].sort((a, b) => d(a, near) - d(b, near))[0];
    // Die Lage entscheidet: Steht er nah an einem Tor, kommt die Schicht meist an einem anderen heraus
    const E = this.h.enemy;
    return E.visible && this.r() < 0.65 ? [...C].sort((a, b) => d(b, E) - d(a, E))[0] : C[Math.floor(this.r() * C.length)];
  }
  private call(q: Flow, sec: number): void {
    const g = this.gates[q.gate!];
    this.due = { q, t: this.h.time + sec };
    this.gate = q.gate!;
    this.next = this.h.time + SHIFT.period + this.r() * 16;
    this.h.emit({ k: 'shift', x: g.x, y: 6, z: g.z, gate: q.gate! });
  }
  use(d: DeviceDef): boolean {
    if (!super.use(d)) return false;
    if (d.kind === 'clock' && !this.due && !this.flow) {
      const q = this.pick(d);
      if (q) this.call(q, SHIFT.call);
    }
    return true;
  }
  update(dt: number): void {
    super.update(dt);
    const t = this.h.time,
      E = this.h.enemy;
    if (this.flow && t > this.flow.until) this.flow = null;
    if (!this.due && !this.flow && t >= this.next && this.h.stage < 9) {
      const q = this.pick();
      if (q) this.call(q, 4);
      else this.next = t + 20;
    }
    if (!this.due || t < this.due.t) return;
    const q = this.due.q,
      g = this.gates[q.gate!];
    this.due = null;
    if (!this.h.civ.shift(q.from, q.to, 6)) return;
    this.flow = { gate: q.gate!, until: t + SHIFT.flow };
    this.learn();
    // Er geht die Ausweise kontrollieren, solange er niemanden verfolgt und es nicht am anderen Ende der Stadt ist
    if (E.visible && (E.state === 'PATROL' || E.state === 'SEARCH') && Math.hypot(E.x - g.x, E.z - g.z) < 62) {
      const p = this.node(g);
      E.tell('alarm', p.x, p.y, p.z);
    }
  }
  lost(): void {
    const t = this.h.time;
    if (t < this.cutAt || this.h.stage < 2 || !this.gates.length) return;
    const G = this.gates.map((g) => this.node(g)),
      q = this.flow ? G[this.flow.gate] : null;
    if (q && Math.hypot(q.x - this.h.player.x, q.z - this.h.player.z) < 40) {
      // Er haelt ihn fuer einen aus der Schicht und laeuft dem Tor hinterher, auch wenn man laengst ein anderes nimmt
      if (this.h.enemy.tell('alarm', q.x, q.y, q.z)) this.h.emit({ k: 'believed', x: q.x, y: 1, z: q.z });
      this.cutAt = t + 18;
    } else if (this.h.enemy.cutoff(G, 6)) this.cutAt = t + 24;
  }
  sign(): RuleSign | null {
    const f = this.flow;
    return f ? { key: 'rule.shift' + f.gate, v: (f.until - this.h.time) / SHIFT.flow, good: true } : null;
  }
}

/** 07 Nowosibirsk: In der Menge der Pendler taucht man unter, solange man geht und die Lampe aus ist. */
export class Crowd extends CityRule {
  private next = -1;
  /** Naechster Buswechsel in `sec` Sekunden (Spieltest-Szene). */
  soon(sec: number): void {
    this.next = this.h.time + sec;
  }
  /** Der Bus kommt sofort, moeglichst mit der Schicht, die ihn nimmt (Spieltest-Szene). */
  arrive(): void {
    this.sure = true;
    this.next = this.h.time + 0.5;
  }
  private sure = false;
  private cover = 0;
  private due: { from: [number, number]; to: [number, number]; bus?: boolean } | null = null;
  readonly bus: Shuttle | null = this.n.shuttle ? new Shuttle(this.n.shuttle, this.h.level) : null;
  private drive(dt: number): void {
    const B = this.bus;
    if (!B?.active) return;
    const h = this.h,
      was = B.state,
      // Erscheinungen halten keinen Bus auf
      folk = [...h.civ.list.filter((c) => c.role !== 'shade'), ...(h.enemy.visible ? [h.enemy] : [])];
    if (B.update(dt, h.player, folk) && this.due) {
      // Tueren offen: die einen steigen aus, wer an der Haltestelle gewartet hat, steigt ein
      const [x, z] = B.doorPos;
      if (h.civ.shift([x, z], this.due.to, 6)) h.emit({ k: 'crowd', x, y: 1, z });
      h.civ.board(x, z, 12);
      this.due = null;
    }
    // Wer vertraeumt auf der Fahrbahn steht, merkt nach zwei Sekunden, dass hinter ihm ein Bus wartet
    if (B.held > 2) for (const c of h.civ.list) if (c.role === 'resident' && !c.ctl && B.blocked([c])) h.civ.aside(c, B.pose());
    if (h.player.zone === 0) B.push(h.player);
    for (const c of h.civ.list) if (c.role !== 'crowd') B.push(c);
    if (B.state !== was) {
      const p = B.pose();
      if (B.state === 'close') h.emit({ k: 'bus', x: p.x, y: 1, z: p.z, v: 0 });
      else if (B.state === 'out') h.emit({ k: 'bus', x: p.x, y: 1, z: p.z, v: 1 });
    }
  }
  update(dt: number): void {
    super.update(dt);
    this.drive(dt);
    const C = this.n.crowd ?? [];
    if (this.next < 0) this.next = CROWD.first + (this.v.phase % 12);
    if (this.h.time >= this.next && C.length && this.h.stage < 9) {
      const L = this.sure ? C.filter((c) => c.bus) : C,
        q = L[Math.floor(this.r() * L.length)];
      this.sure = false;
      if (q.bus && this.bus && !this.bus.active && this.bus.start(this.h.player)) {
        // Der Bus kommt gerade an; die Schicht beginnt, wenn seine Tueren offen sind
        this.due = q;
        this.next = this.h.time + CROWD.period + this.r() * 14;
        const p = this.bus.pose();
        this.h.emit({ k: 'bus', x: p.x, y: 1, z: p.z, v: -1 });
      } else if (this.h.civ.shift(q.from, q.to, 6)) {
        this.next = this.h.time + CROWD.period + this.r() * 14;
        this.h.emit({ k: 'crowd', x: q.from[0], y: 1, z: q.from[1] });
      } else this.next = this.h.time + 4;
    }
    const p = this.h.player,
      n = this.h.civ.list.filter((c) => c.role === 'crowd' && Math.hypot(c.x - p.x, c.z - p.z) < 3.2).length;
    this.cover = n >= 2 && !p.sprinting && !this.h.lightOn && p.zone === 0 ? 1 : 0;
    if (n >= 1) this.learn();
  }
  sight(d: number): number {
    return this.cover && d > 5.5 ? 0.34 : 1;
  }
  sign(): RuleSign | null {
    return this.cover ? { key: 'rule.crowd', v: 1, good: true } : null;
  }
}

/** 08 Magadan: Die Boe kuendigt an, welche Lampengruppe ausfaellt. Im Dunkeln sieht er schlecht, horcht aber. */
export class Gusts extends CityRule {
  static readonly GROUPS = 3;
  private localDone = false;
  private was = '';
  phase(): { f: 'calm' | 'sign' | 'dark'; g: number; u: number } {
    const t = this.t + GUST.period * 40,
      u = t % GUST.period,
      g = (Math.floor(t / GUST.period) * (this.v.id.endsWith('b') ? 2 : 1)) % Gusts.GROUPS,
      a = GUST.period - GUST.sign - GUST.dur;
    return u < a ? { f: 'calm', g, u } : u < a + GUST.sign ? { f: 'sign', g, u: u - a } : { f: 'dark', g, u: u - a - GUST.sign };
  }
  /** Mittelpunkt einer Lampengruppe, fuer Schneefahne und Klang. */
  centre(g: number): { x: number; y: number; z: number } {
    const L = this.h.level.b.lamps.filter((l) => l.group === 'gust' + g);
    if (!L.length) return V0;
    return {
      x: L.reduce((a, l) => a + l.x, 0) / L.length,
      y: L.reduce((a, l) => a + l.y, 0) / L.length,
      z: L.reduce((a, l) => a + l.z, 0) / L.length,
    };
  }
  update(dt: number): void {
    super.update(dt);
    if (this.local && this.localPhase() === 2 && !this.localDone) {
      this.localDone = true;
      this.h.emit({ k: 'gust', x: this.local.x, y: this.h.level.b.baseH(this.local.x, this.local.z) + 5, z: this.local.z, group: -1 });
      this.learn();
    }
    const q = this.phase(),
      k = q.f + q.g;
    if (k === this.was) return;
    const first = this.was === '';
    this.was = k;
    if (first) return;
    if (q.f === 'sign') {
      this.h.emit({ k: 'gustSign', ...this.centre(q.g), group: q.g });
      this.learn();
    } else if (q.f === 'dark') {
      this.h.emit({ k: 'gust', ...this.centre(q.g), group: q.g });
      this.h.enemy.listen(4);
    }
  }
  /** Vorfuehrung: eine einzelne Boe um einen Punkt, unabhaengig vom Takt. */
  private local: { x: number; z: number; t0: number; set: Set<number> } | null = null;
  burst(x: number, z: number): void {
    const y = this.h.level.b.baseH(x, z) + 5,
      set = new Set<number>();
    this.h.level.b.lamps.forEach((l, k) => {
      if (l.kind === 'street' && Math.hypot(l.x - x, l.z - z) < 26) set.add(k);
    });
    this.local = { x, z, t0: this.h.time, set };
    this.h.emit({ k: 'gustSign', x, y, z, group: -1 });
  }
  /** 0 = nichts, 1 = kuendigt sich an, 2 = dunkel */
  private localPhase(): 0 | 1 | 2 {
    const u = this.local ? this.h.time - this.local.t0 : 99;
    return u < GUST.sign * 0.8 ? 1 : u < GUST.sign * 0.8 + 7.5 ? 2 : 0;
  }
  lamp(k: number, group: string, v: number): number {
    const L = this.local;
    if (L?.set.has(k)) {
      const f = this.localPhase(),
        u = this.h.time - L.t0;
      if (f === 1) return Math.sin(u * 23) + Math.sin(u * 41) > -0.3 ? v : 0.35;
      if (f === 2) return 0;
    }
    if (!group.startsWith('gust')) return v;
    const q = this.phase();
    if (group !== 'gust' + q.g) return v;
    return q.f === 'sign' ? (Math.sin(q.u * 23) + Math.sin(q.u * 41) > -0.3 ? 1 : 0.35) : q.f === 'dark' ? 0 : v;
  }
  /** Ohne Laterne in der Naehe ist es am Hang wirklich finster. */
  sight(): number {
    return this.h.lit < 0.9 && !this.h.lightOn ? 0.58 : 1;
  }
  sign(): RuleSign | null {
    const q = this.phase();
    if (q.f === 'sign') return { key: 'rule.gust', v: 1 - q.u / GUST.sign, good: false };
    return this.sight() < 1 ? { key: 'rule.dark', v: q.f === 'dark' ? 1 - q.u / GUST.dur : 1, good: true } : null;
  }
}

/** 10 Moskau: zwei vertraute Mittel, Licht im Hof und das Telefon als Ablenkung. Der Wachplan verraet den ruhigeren Weg. */
export class Archive extends Alarm {
  readonly beamRule: Sweep;
  constructor(h: RuleHost, n: NightDef, v: Variant, seed: number) {
    super(h, n, v, seed);
    this.beamRule = new Sweep(h, n, v, seed);
    this.beamRule.learned = true;
  }
  /** Weg, der in dieser Nacht laenger unbeobachtet bleibt: 0 = Hof, 1 = Registratur. */
  get quiet(): number {
    return this.v.id.endsWith('b') ? 1 : 0;
  }
  planRead = false;
  protected plan(d: DeviceDef): boolean {
    super.plan(d);
    this.planRead = true;
    this.h.emit({ k: 'plan', x: d.x, y: d.y, z: d.z, route: this.quiet });
    return true;
  }
  update(dt: number): void {
    super.update(dt);
    this.beamRule.update(dt);
  }
  sight(): number {
    return this.beamRule.sight();
  }
  sign(): RuleSign | null {
    return this.beamRule.sign();
  }
}

export function makeRule(h: RuleHost, n: NightDef, v: Variant, seed: number): CityRule {
  const K: Partial<Record<NightDef['rule'], typeof CityRule>> = {
    prints: Prints,
    valve: Valve,
    horn: Horn,
    bridges: Cutoff,
    heights: Cutoff,
    sweep: Sweep,
    alarm: Works,
    crowd: Crowd,
    gusts: Gusts,
    buran: Buran,
    closed: Closed,
    archive: Archive,
  };
  return new (K[n.rule] ?? CityRule)(h, n, v, seed);
}
export type { HintSrc };
