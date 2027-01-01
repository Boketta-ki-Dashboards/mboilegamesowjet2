import { angDiff, clamp, damp, rng, type Rng } from '../engine/math';
import { line } from '../story/lines';
import { REACT17 } from '../story/street17';
import type { Militia } from '../enemies/militia';
import {
  ask,
  CHECK,
  TALKS,
  Claims,
  judge,
  options,
  PAPERS,
  pick,
  POOL,
  STREETS,
  type Ask,
  type Claim,
  type Opt,
  type PaperId,
  type Scene,
} from '../story/ask';
import { Cast, isState, person, womanly, type Persona, type Sight } from './cast';
import type { Civilian } from './civilians';
import type { Difficulty } from './difficulty';
import type { GameSession, InputFrame } from './session';
import { profile, type Post, type StateProfile } from './state-cities';
import { Suspicion, type Deed } from './suspicion';
import { asAgent, CLASH, type Style } from './folk';
import { GRIP, Grip, type GripTune } from './grip';
import { answerTime } from './talk';

/**
 * Staatliche Ueberwachung: Informanten unter den Bewohnern, Ermittler, Personenkontrollen, Griff und Befreiung, versperrte
 * Wege, Wiedererkennung. Alles laeuft in der Simulation und kennt keine Grafik.
 *
 * Grundregeln, die der Code durchsetzt:
 * - Gemeldet wird nur, was jemand wirklich gesehen hat, und nur der Ort dieses Augenblicks.
 * - Eine Kontrolle beginnt nie, solange Miliz, Geist oder ein anderes erzwungenes Ereignis zugreift (arbiter.ts).
 * - Ein Beamter, aus dessen Griff man sich befreit hat, verfolgt nicht. Er bleibt an seinem Ort und erkennt einen wieder.
 */
interface P3 {
  x: number;
  y: number;
  z: number;
}
/** busy = in einer Szene gebunden, linger = wartet unter der Laterne, show = zeigt den Ausweis, emerge = steigt aus, flank = stellt sich dahinter */
export type AgentState =
  | 'busy'
  | 'linger'
  | 'show'
  | 'emerge'
  | 'flank'
  | 'post'
  | 'seek'
  | 'approach'
  | 'control'
  | 'watch'
  | 'reach'
  | 'hold'
  | 'down'
  | 'rise'
  | 'stand'
  | 'leave'
  | /* sieht an einem gemeldeten Haus nach dem Rechten */ 'inspect'
  | /* oeffnet einen Schrank, gefuehrt von hide.ts */ 'pry';
export interface Agent {
  c: Civilian;
  p: Persona;
  st: AgentState;
  t: number;
  home: P3 | null;
  post: Post | null;
  /** Hat den Spieler angesprochen */ called: boolean;
  callT: number;
  /** Sekunden ohne Sicht auf dem Weg zum Spieler */ lost: number;
  re: number;
  /** Sekunden, die er schon dasteht, ohne sprechen zu koennen */ mute?: number;
  /** Gemeldeter Hauseingang, zu dem er geschickt wurde */ visit?: P3 & { yaw?: number };
  /** So lange darf der Weg dorthin dauern */ walk?: number;
  /** Wohin er sucht, solange er den Spieler nicht sieht */ goal?: P3;
  /** Fruehester naechster Ruf nach einer Wiedererkennung */ shout: number;
  /** Kein Beamter: ein Buerger, der zugepackt hat (folk.ts) */ civ?: true;
}
type JobKind = 'tail' | 'phone' | 'militia' | 'agent' | 'mate' | 'block' | 'greet';
export interface Job {
  k: JobKind;
  c: Civilian;
  p: Persona;
  st: 'go' | 'do';
  t: number;
  at: P3;
  re: number;
  mate?: Civilian;
  /** Hat schon kurz gegruesst */ hailed?: boolean;
  /** Wie er auf den Spieler zukommt */ style?: Style;
  agent?: Agent;
  /** Durchgang, den er verstellt */ way?: Passage;
  /** Seitlicher Versatz, wenn sich zwei nebeneinander stellen */ off?: number;
  said?: boolean;
  /** Telefoniert nur; gemeldet wird nichts */ idle?: boolean;
  /** Seite des Spielers zu Beginn: wechselt sie, ist er vorbei */ side?: number;
}
export interface Passage extends P3 {
  /** Laufrichtung durch die Engstelle */ nx: number;
  nz: number;
  /** Tuer, vor der er steht */ door?: number;
}
export interface Control {
  a: Agent;
  n: number;
  i: number;
  strikes: number;
  asked: string[];
  q: Ask | null;
  follow: boolean;
  /** Pause zwischen Antwort und naechster Frage */ wait: number;
  after: 'next' | 'pass' | 'odd' | 'fail' | null;
}
export interface Grab {
  a: Agent;
  /** 1 erster Griff, 2 letzte Gelegenheit */ round: 1 | 2;
  /** Kraftbalken, siehe grip.ts */ g: Grip;
  /** Zwischen beiden Runden haelt er nur fest und ruft */ held: number;
  /** Letzter Tastendruck, fuer die sichtbare Bewegung */ last: number;
}
export type StateEventKind =
  | 'level'
  | 'phone'
  | 'report'
  | 'called'
  | 'control'
  | 'answer'
  | 'passed'
  | 'odd'
  | 'failed'
  | 'grab'
  | 'tug'
  | 'fault'
  | 'warned'
  | 'hail'
  | 'tap'
  | 'held'
  | 'free'
  | 'arrest'
  | 'known'
  | 'block'
  | 'shove'
  | 'clear'
  | 'alibi'
  | 'paper'
  | 'found';
export interface StateEvent {
  k: StateEventKind;
  x: number;
  y: number;
  z: number;
  n: number;
  id?: string;
}
/** Werte fuer die Ergebnisakte. */
export interface StateTally {
  talks: number;
  /** freiwillig begonnene Gespraeche */ free: number;
  passed: number;
  /** davon anspruchsvolle (ab Stufe 3 oder mit Nachfrage) */ tough: number;
  failed: number;
  freed: number;
  reports: number;
  exposed: number;
  blocks: number;
  peak: number;
}
export const NO_STATE: StateTally = {
  talks: 0,
  free: 0,
  passed: 0,
  tough: 0,
  failed: 0,
  freed: 0,
  reports: 0,
  exposed: 0,
  blocks: 0,
  peak: 1,
};
export interface BureauSave {
  v: number;
  max: number;
  claims: Claim[];
  cast: { id: number; knows: boolean; exposed: boolean; asked: string[] }[];
  tally: StateTally;
  alibi: boolean;
  papers: PaperId[];
  found: number[];
}
/** Gespeicherten Stand pruefen; Unbekanntes faellt weg, fehlende Felder erhalten sichere Werte. */
export function cleanBureau(v: unknown): BureauSave | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>,
    n = (q: unknown, hi: number): number => (typeof q === 'number' && isFinite(q) ? Math.min(hi, Math.max(0, q)) : 0),
    obj = (q: unknown): Record<string, unknown> => (q && typeof q === 'object' ? (q as Record<string, unknown>) : {}),
    ints = (q: unknown): number[] => (Array.isArray(q) ? q.filter((k): k is number => Number.isInteger(k)) : []),
    t = obj(o.tally),
    slots = Object.keys(POOL) as Claim['slot'][];
  return {
    v: n(o.v, 100),
    max: n(o.max, 100),
    alibi: o.alibi === true,
    claims: (Array.isArray(o.claims) ? o.claims : []).slice(0, 40).flatMap((q: unknown): Claim[] => {
      const c = obj(q),
        s = slots.find((k) => k === c.slot);
      return s && typeof c.value === 'string' && c.value in POOL[s]
        ? [{ slot: s, value: c.value, t: n(c.t, 1e6), ears: ints(c.ears), file: c.file === true }]
        : [];
    }),
    cast: (Array.isArray(o.cast) ? o.cast : []).flatMap((q: unknown) => {
      const c = obj(q);
      return Number.isInteger(c.id)
        ? [
            {
              id: c.id as number,
              knows: c.knows === true,
              exposed: c.exposed === true,
              asked: Array.isArray(c.asked) ? c.asked.filter((k): k is string => typeof k === 'string') : [],
            },
          ]
        : [];
    }),
    tally: Object.fromEntries(
      Object.entries(NO_STATE).map(([k, d]) => [k, Math.max(d, Math.floor(n(t[k], 1e4)))]),
    ) as unknown as StateTally,
    papers: (Array.isArray(o.papers) ? o.papers : []).filter((q): q is PaperId => typeof q === 'string' && q in PAPERS),
    found: ints(o.found),
  };
}
interface Tune {
  answer: number;
  questions: [number, number];
  gap: number;
  block: number;
  grip: GripTune;
  agents: number;
  /** Ab dieser Summe gilt eine Kontrolle als gescheitert */ fail: number;
  /** Abstand zwischen zwei Meldungen */ calls: number;
}
export const TUNE: Record<Difficulty, Tune> = {
  easy: {
    answer: 17,
    questions: [2, 2],
    gap: 160,
    block: 230,
    grip: GRIP.easy,
    agents: 1,
    fail: 3,
    calls: 45,
  },
  normal: {
    answer: 11,
    questions: [2, 4],
    gap: 58,
    block: 105,
    grip: GRIP.normal,
    agents: 1,
    fail: 2,
    calls: 24,
  },
  hard: {
    answer: 7,
    questions: [3, 4],
    gap: 62,
    block: 60,
    grip: GRIP.hard,
    agents: 2,
    fail: 2,
    calls: 12,
  },
};
export const DOWN = 4.6,
  RISE = 2.4,
  SHOVE = 0.8;
const EYE = 1.55;

/** Schlusssaetze, die an einer bestimmten Antwort haengen (`re`), kommen nie von allein */
const LINKED = new Set(['R17_01', 'R17_02', 'R17_05', 'R17_08', 'R17_09', 'R17_10', 'R17_13', 'R17_14', 'R17_16', 'R17_17', 'R17_18']);
export class Bureau {
  readonly susp: Suspicion;
  readonly cast: Cast;
  readonly claims: Claims;
  readonly tune: Tune;
  readonly prof: StateProfile;
  readonly agents: Agent[] = [];
  readonly jobs: Job[] = [];
  readonly passages: Passage[] = [];
  control: Control | null = null;
  grab: Grab | null = null;
  shove: { c: Civilian; t: number; dur: number; sx: number; sz: number } | null = null;
  /** Papiere in der Tasche */ papers: PaperId[] = [];
  /** Hinter einer Zeitung: Sekunden, die sie noch schuetzt */ reading = 0;
  alibi = false;
  readonly tally: StateTally;
  /** Letzter gemeldeter Ort und wie lange er gilt */ known: (Sight & { until: number }) | null = null;
  /** Gerade von jemandem gesehen, der meldet */ watched = false;
  private r: Rng;
  private lookT = 0;
  private nextJob = 14;
  private nextTail = 9;
  private nextControl = 32;
  private nextBlock = 40;
  /** Diagnose der Begegnungen: wo reisst die Kette ab? Nur fuer Werkzeuge und Tests, nie im HUD. */
  readonly chain = {
    geeignet: 0,
    annaeherung: 0,
    erreicht: 0,
    gefragt: 0,
    beantwortet: 0,
    abgelehnt: 0,
    gefahr: 0,
    ohneFrage: 0,
    zuWeit: 0,
  };
  private misha = 12;
  private level = 1;
  private restrict = 0;
  private linger = 0;
  private openAsk: { c: Civilian; p: Persona; q: Ask; block: Job | null; n: number; haste?: boolean } | null = null;
  /** Eine kurze Frage im Laufen; geoeffnet wird sie von folk.ts */
  openHaste(c: Civilian, p: Persona, q: Ask): void {
    this.openAsk = { c, p, q, block: null, n: 9, haste: true };
  }
  constructor(
    private s: GameSession,
    seed: number,
    readonly difficulty: Difficulty,
    save?: Partial<BureauSave> | null,
  ) {
    this.past.push(...(this.s.o.talked ?? []).filter((id) => ask(id)).slice(-TALKS.last));
    this.old = this.past.length;
    const d = difficulty;
    this.prof = profile(s.num);
    this.r = rng(seed ^ 0x6d21);
    this.susp = new Suspicion(d);
    this.cast = new Cast(seed, d, this.prof.dense);
    this.claims = new Claims(save?.claims?.map((c) => ({ ...c, ears: [...c.ears] })) ?? []);
    this.tune = TUNE[d];
    this.tally = { ...NO_STATE, ...(save?.tally ?? {}) };
    this.nextControl *= d === 'easy' ? 2 : 1;
    if (save) {
      this.susp.set(save.v ?? 0);
      this.susp.max = Math.max(this.susp.max, save.max ?? 0);
      this.alibi = !!save.alibi;
      this.papers = [...(save.papers ?? [])];
      for (const m of save.cast ?? []) {
        const p = this.cast.all[m.id];
        if (p) Object.assign(p, { knows: m.knows, exposed: m.exposed, asked: [...m.asked] });
      }
      this.level = this.susp.level;
    }
    this.ways();
  }
  pack(found: number[]): BureauSave {
    return {
      v: this.susp.v,
      max: this.susp.max,
      claims: this.claims.list.map((c) => ({ ...c, ears: [...c.ears] })),
      cast: this.cast.all
        .filter((p) => p.knows || p.exposed || p.asked.length)
        .map((p) => ({ id: p.id, knows: p.knows, exposed: p.exposed, asked: [...p.asked] })),
      tally: { ...this.tally, peak: Math.max(this.tally.peak, this.susp.peak) },
      alibi: this.alibi,
      papers: [...this.papers],
      found,
    };
  }
  // ------------------------------------------------ Lage
  private get time(): number {
    return this.s.time;
  }
  private emit(k: StateEventKind, q: P3, n = 0, id?: string): void {
    this.s.bus.emit('state', { k, x: q.x, y: q.y, z: q.z, n, id });
  }
  /** Der Spieler steht im Verhoer oder wird festgehalten. */
  get pinned(): boolean {
    return !!this.control || !!this.grab;
  }
  get scene(): Scene {
    return this.sceneOf(null);
  }
  /** Lage aus der Sicht eines bestimmten Menschen: was er selbst gehoert hat, kommt dazu */
  sceneOf(ear: number | null): Scene {
    const s = this.s,
      p = s.player;
    return {
      known: ear === null ? [] : this.claims.known(ear, false).map((c) => `${c.slot}:${c.value}`),
      chased: s.time - this.huntedAt < 90,
      visited: s.time - this.insideAt < 70 && s.time - this.insideAt > 2,
      misha: s.friend.following && s.friend.dist(p) < 9,
      banged: s.sack.banged(p.x, p.z),
      late: s.stage >= 6,
      torch: s.light.on && s.lampOut <= 0,
      ran: this.ranT > 0,
      poster: this.posterT > 0,
      file: [...new Set(this.claims.list.filter((c) => c.file).flatMap((c) => [c.slot, `${c.slot}:${c.value}`]))],
      papers: this.papers,
      city: s.num,
    };
  }
  private ranT = 0;
  private posterT = 0;
  /** Letzte Jagd, letzter Aufenthalt in einer Wohnung */ private huntedAt = -999;
  private insideAt = -999;
  /** Einstiege, aeltester zuerst; der Anfang stammt aus der vorigen Nacht */ readonly past: string[] = [];
  private old = 0;
  /** Schon gehoerte Schlusssaetze */ private readonly replies: string[] = [];
  /** Schlusssatz nach dem Ausgang; `re` der Antwort geht vor */
  private retort(c: Civilian, v: 'good' | 'odd' | 'contradiction' | 'silent', o: Opt | null): string {
    const k = v === 'odd' && o?.tone === 'rude' ? 'rude' : v,
      P = REACT17[k][womanly(c.kind) ? 'f' : 'm'].filter((id) => this.s.num !== 16 || !!line(id).cs),
      F = P.filter((id) => !this.replies.includes(id)),
      // Saetze, die nur als Erwiderung auf eine bestimmte Antwort Sinn ergeben, kommen nicht von allein
      G = (F.length ? F : P).filter((id) => !LINKED.has(id)),
      id = o?.re && (this.s.num !== 16 || line(o.re).cs) ? o.re : (G[Math.floor(this.r() * G.length)] ?? P[0]);
    this.replies.push(id);
    return id;
  }
  private sight(): Sight {
    const p = this.s.player;
    return { x: p.x, y: p.y, z: p.z, dx: p.vx, dz: p.vz, t: this.time };
  }
  /** Kann diese Person den Spieler jetzt wirklich sehen? */
  sees(c: Civilian, range = 19): boolean {
    const s = this.s,
      p = s.player;
    if (s.hidden >= 0 || this.reading > 0) return false;
    const dx = p.x - c.x,
      dz = p.z - c.z,
      d = Math.hypot(dx, dz),
      R = range * (s.light.on && s.lampOut <= 0 ? 1.25 : 0.95) * (p.crouch > 0.4 ? 0.7 : 1) * clamp(s.ambient, 0.7, 1.2);
    if (d > R || Math.abs(p.y - c.y) > 6) return false;
    if (d > 1.4 && Math.abs(angDiff(c.yaw + c.head, Math.atan2(dx, dz))) > 1.7) return false;
    if (s.rule.veil(c.x, c.y + EYE, c.z, p.x, p.eye, p.z)) return false;
    return s.level.b.col.los(c.x, c.y + EYE, c.z, p.x, p.eye - 0.2, p.z);
  }
  /**
   * Eine Handlung des Spielers. Verdacht entsteht nur, wenn jemand sie sieht, der sie auch weitergibt; er merkt sich dabei Ort
   * und Laufrichtung dieses Augenblicks.
   */
  note(deed: Deed, range = 22): boolean {
    const at = this.sight();
    let any = false;
    if (deed === 'poster') {
      this.posterT = 200;
      this.torn = { ...at, until: this.time + 2.6 };
      // Reissendes Papier ist weit zu hoeren: Wer in der Naehe steht, sieht auf
      for (const c of this.s.civ.list)
        if (!c.ctl && c.act === 'none' && Math.hypot(c.x - at.x, c.z - at.z) < 17 && Math.abs(c.y - at.y) < 4) this.hark(c, at);
    }
    for (const c of this.s.civ.list) {
      const p = c.persona;
      if (!p || !(isState(p.duty) || (c.trait === 'report' && deed === 'poster')) || !this.sees(c, range)) continue;
      any = true;
      p.saw.push({ deed, at });
      p.last = at;
    }
    if (any) {
      this.susp.add(deed, this.time);
      if (deed === 'poster') this.torn = null;
    }
    return any;
  }
  private torn: (Sight & { until: number }) | null = null;
  private hark(c: Civilian, at: { x: number; z: number }): void {
    if (c.speed > 1.6 || this.s.hidden >= 0) return;
    // Nur der Kopf: Wer ihm den Ruecken zukehrt, hat trotzdem nichts gesehen
    if (Math.abs(angDiff(c.yaw, Math.atan2(at.x - c.x, at.z - c.z))) < 2.2) c.glance = 2.6;
  }
  // ------------------------------------------------ Eingabe vor der Bewegung
  /** Haelt fest, bremst und nimmt das Befreien entgegen. Liefert die Eingabe, mit der sich der Spieler wirklich bewegt. */
  filter(dt: number, i: InputFrame): InputFrame {
    const s = this.s;
    if (this.grab) {
      this.wrestle(dt, i);
      return {
        ...i,
        mx: 0,
        mz: 0,
        sprint: false,
        lookX: i.lookX * 0.25,
        lookY: i.lookY * 0.25,
        interact: false,
        light: false,
        stun: false,
        answer: 0,
      };
    }
    if (this.control) {
      if (this.control.i === 0 && this.control.a.t < 0.8) this.turnTo(this.control.a.c, dt, 5);
      return { ...i, mx: 0, mz: 0, sprint: false, light: false, stun: false };
    }
    // Der Konter geht allem anderen vor: Inventar, Plakat, Schrank
    if ((i.interact || i.mash) && s.folk.counter()) return { ...i, interact: false, mash: false };
    if (s.folk.fall)
      return {
        ...i,
        mx: 0,
        mz: 0,
        sprint: false,
        crouch: false,
        interact: false,
        light: false,
        stun: false,
        answer: 0,
        lookX: i.lookX * 0.2,
        lookY: i.lookY * 0.2,
      };
    if (i.mash && !this.shove && s.hidden < 0) this.push();
    else if (i.interact && !this.shove && s.hidden < 0 && this.inWay()) {
      this.push();
      if (this.shove) i = { ...i, interact: false };
    }
    if (this.shove) {
      this.shove.t += dt;
      const T = this.shove.dur,
        k = this.shove.t < T * 0.7 ? 0.22 : 0.6;
      this.stagger(dt);
      if (this.shove && this.shove.t >= T) this.shove = null;
      return { ...i, mx: i.mx * k, mz: i.mz * k, sprint: false };
    }
    // Nach einem Zusammenstoss und auf einem gefallenen Hindernis kommt man nur langsam voran
    const slow = Math.min(s.folk.drag, s.topples.drag(s.player.x, s.player.y, s.player.z));
    if (slow < 1) i = { ...i, mx: i.mx * slow, mz: i.mz * slow, sprint: false };
    // Eine Zeitung haelt man im Stehen
    if (this.reading > 0) {
      this.reading -= dt;
      if (Math.abs(i.mx) + Math.abs(i.mz) > 0.2 || i.light || i.stun) this.reading = 0;
    }
    return i;
  }
  /** Koerper: Wer sich in den Weg stellt, wird nicht durchlaufen; wer nur herumsteht, macht einen Schritt zur Seite. */
  body(): void {
    const p = this.s.player,
      col = this.s.level.b.col;
    for (const c of this.s.civ.list) {
      if (!c.persona || this.shove?.c === c || c.act === 'down') continue;
      const dx = p.x - c.x,
        dz = p.z - c.z,
        d = Math.hypot(dx, dz);
      if (d >= 0.62 || Math.abs(p.y - c.y) > 1.2) continue;
      const k = 0.62 / Math.max(d, 0.02);
      if (c.act === 'block' || this.control?.a.c === c || c.act === 'reach') {
        const q = col.resolve(c.x + (d < 0.02 ? 0.62 : dx * k), c.z + (d < 0.02 ? 0 : dz * k), 0.3, p.y);
        p.x = q.x;
        p.z = q.z;
      } else if (c.role === 'agent' && !this.grab) {
        const q = col.resolve(p.x - (d < 0.02 ? 0.62 : dx * k), p.z - (d < 0.02 ? 0 : dz * k), 0.24, c.y);
        c.x = q.x;
        c.z = q.z;
      }
    }
  }
  // ------------------------------------------------ Ablauf
  update(dt: number): void {
    const s = this.s,
      p = s.player;
    this.ranT = Math.max(0, this.ranT - dt);
    if (this.s.foes.some((E) => E.state === 'CHASE')) this.huntedAt = this.time;
    if (this.s.homes.inside) this.insideAt = this.time;
    this.posterT = Math.max(0, this.posterT - dt);
    if (p.sprinting && this.watched) this.ranT = 25;
    this.lookT -= dt;
    if (this.lookT <= 0) {
      this.lookT = 0.25;
      this.observe(0.25);
    }
    for (const j of [...this.jobs]) this.work(j, dt);
    for (const a of [...this.agents]) this.act(a, dt);
    if (this.control) this.question(dt);
    // Verschwundene Plakate sprechen sich herum; das allein bringt nie mehr als Stufe 2
    this.susp.floor = Math.min(36, s.stage * 4);
    if (this.susp.v < this.susp.floor) this.susp.set(Math.min(this.susp.floor, this.susp.v + dt * 0.25));
    this.susp.calm(dt, {
      watched: this.watched,
      crowd: !!(s.rule.sign()?.good && s.night.rule === 'crowd') || this.crowded(),
      paper: this.reading > 0,
      hunted: s.foes.some((E) => E.dangerous) || this.pinned,
      loud: p.sprinting || (s.light.on && this.watched),
    });
    this.tally.peak = Math.max(this.tally.peak, this.susp.peak);
    // Einer Jagd entkommen und eine Weile von niemandem gesehen: Die Aufregung legt sich
    if (s.foes.some((E) => E.state === 'CHASE')) this.fleeT = 0.01;
    else if (this.fleeT > 0) {
      this.fleeT = this.watched ? 0.01 : this.fleeT + dt;
      if (this.fleeT > 14) {
        this.fleeT = 0;
        this.susp.add('escaped', this.time);
      }
    }
    if (this.prof.share && this.time > this.swap) {
      const F = s.foes.find((E) => E.visible && E.dangerous),
        A = this.agents.find((a) => this.susp.level >= 3 && ['post', 'stand', 'watch', 'approach'].includes(a.st) && this.sees(a.c));
      if (F) this.known = { ...this.sight(), until: this.time + 40 };
      else if (A && this.tellMilitia(this.sight(), 60)) {
        A.c.act = A.c.act === 'none' ? 'radio' : A.c.act;
        A.c.actT = 0;
      }
      if (F || A) this.swap = this.time + 45;
    }
    if (this.susp.level !== this.level) {
      const up = this.susp.level > this.level;
      this.level = this.susp.level;
      this.emit('level', p, up ? this.level : -this.level);
    }
    if (s.exitOpen || s.stage >= 9) {
      // Endflucht: keine neuen Kontrollen; wer einen kennt, ruft trotzdem
      if (this.control && !this.grab) this.release('pass');
      return;
    }
    if (s.talk) {
      if (!this.control) this.nextControl = Math.max(this.nextControl, this.time + 12);
    }
    this.direct();
    this.obstruct();
    this.warn(dt);
  }
  /** Untertauchen: mindestens drei Leute in Armnaehe, langsam und ohne Lampe */
  private crowded(): boolean {
    const p = this.s.player;
    return !p.sprinting && !this.s.light.on && this.s.civ.list.filter((c) => !c.ctl && Math.hypot(c.x - p.x, c.z - p.z) < 3.4).length >= 3;
  }
  private observe(dt: number): void {
    const s = this.s,
      p = s.player,
      L = this.susp.level;
    this.watched = false;
    // Noch mit dem Plakat in der Hand vor der leeren Wand: Auch das zaehlt als gesehen
    if (this.torn) {
      if (this.time > this.torn.until || Math.hypot(p.x - this.torn.x, p.z - this.torn.z) > 4) this.torn = null;
      else {
        const keep = this.torn;
        this.note('poster');
        if (this.torn) this.torn = { ...keep };
      }
    }
    for (const c of s.civ.list) {
      const q = c.persona;
      if (!q || c.role === 'actor') continue;
      const see = this.sees(c);
      if (!see) {
        q.eyed = Math.max(0, q.eyed - dt * 0.15);
        // Wer etwas gesehen hat, gibt es auch weiter, wenn der Spieler laengst fort ist
        if (q.saw.length && !c.ctl && c.act === 'none' && !c.flee && (c.role === 'resident' || c.role === 'crowd')) this.consider(c, q);
        continue;
      }
      const state = isState(q.duty);
      q.last = this.sight();
      q.eyed += dt;
      if (state) this.watched = true;
      // Ab Stufe 2 sehen alle laenger her: Wer es ernst meint, faellt dadurch nicht auf
      if (!c.ctl && c.speed < 0.3 && (L >= 2 || state) && this.r() < (L >= 2 ? 0.4 : 0.22)) c.glance = 2.1;
      if (!c.ctl && c.act === 'none' && !c.flee && (c.role === 'resident' || c.role === 'crowd')) this.consider(c, q);
    }
    // Gesperrte Bereiche
    this.restrict -= dt;
    const zone = s.level.b.zones[p.zone]?.name ?? '';
    if (this.restrict <= 0 && this.prof.closed && p.zone > 0 && this.prof.closed.test(zone)) {
      if (this.note('restricted', 16)) this.restrict = 60;
    }
    this.special(dt);
  }
  /** Bewachte Orte der Stadt: Wer dort auffaellig lange steht, faellt auf. */
  private special(dt: number): void {
    const p = this.s.player,
      G = this.prof.guarded ?? [],
      near = G.some((q) => Math.hypot(q[0] - p.x, q[1] - p.z) < q[2]);
    this.linger = near && this.watched && this.s.light.on ? this.linger + dt : Math.max(0, this.linger - dt * 2);
    if (this.linger > 7) {
      this.linger = -30;
      this.note('linger', 30);
    }
    // Workuta: Wer hier meldet, liest auch Spuren
    if (this.prof.tracks) {
      const T = this.s.rule.trail();
      for (const c of this.s.civ.list) {
        const q = c.persona;
        if (!q || q.duty !== 'informant' || c.ctl || q.saw.length || q.calls > 1) continue;
        const i = T.findIndex((k) => Math.hypot(k.x - c.x, k.z - c.z) < 2.2),
          t = T[i];
        if (t && this.time - (q.last?.t ?? -99) > 6 && this.r() < 0.1) {
          // Die Spur verraet auch die Richtung
          const n = T[i + 1] ?? t;
          q.last = { x: n.x, y: n.y, z: n.z, dx: (n.x - t.x) * 2, dz: (n.z - t.z) * 2, t: this.time };
          q.saw.push({ deed: 'linger', at: q.last });
          s2(this.s, c, t);
        }
      }
    }
  }
  // ------------------------------------------------ Informanten
  private consider(c: Civilian, q: Persona): void {
    const s = this.s,
      L = this.susp.level;
    if (!isState(q.duty) || this.pinned || s.talk || this.s.arbiter.now) return;
    const cause = q.saw.length > 0 || (L >= 3 && q.eyed > 2.5 && q.calls < 2);
    if (cause && this.time > this.nextJob && this.jobs.filter((j) => j.k !== 'block').length < (L >= 5 || this.tune.agents > 1 ? 2 : 1)) {
      if (this.tellSomeone(c, q)) this.nextJob = this.time + this.tune.calls;
      return;
    }
    // Eine Weile hinterhergehen, wenn der Spieler sich entfernt
    const p = s.player,
      d = Math.hypot(c.x - p.x, c.z - p.z);
    if (this.time > this.nextTail && q.eyed > 1.5 && d > 6 && d < 15 && p.speed > 0.8 && !this.jobs.length && this.r() < 0.12) {
      this.start({ k: 'tail', c, p: q, st: 'go', t: 0, at: { x: p.x, y: p.y, z: p.z }, re: 0 });
      this.nextTail = this.time + 40 + this.r() * 30;
    }
  }
  start(j: Job): void {
    j.c.ctl = true;
    j.c.act = 'none';
    j.c.path = [];
    j.c.i = 0;
    this.jobs.push(j);
  }
  /** Eine Begegnung ist vorbei; der Mensch gehoert wieder sich selbst. Mitten im Gespraech bleibt er stehen. */
  end2(c: Civilian): void {
    const j = this.jobs.find((q) => q.c === c && q.k === 'greet');
    if (!j) return;
    const chat = c.act === 'chat',
      keep = { act: c.act, gesture: c.gesture, at: c.at };
    this.end(j);
    if (chat) Object.assign(c, keep);
  }
  hail(c: Civilian): void {
    this.emit('hail', c);
  }
  /** Eine Hand auf der Schulter, von hinten */
  tap(c: Civilian): void {
    this.emit('tap', c);
  }
  private end(j: Job): void {
    const i = this.jobs.indexOf(j);
    if (i < 0) return;
    this.jobs.splice(i, 1);
    Object.assign(j.c, { ctl: false, act: 'none', gesture: undefined, at: null, path: [], i: 0, t: 2 + this.r() * 4, pose: 'stand' });
  }
  /** Der naechstliegende Weg, etwas weiterzugeben: Beamter, Miliz, Telefon, Nachbar. Alles geschieht sichtbar zu Fuss. */
  private tellSomeone(c: Civilian, q: Persona): boolean {
    const s = this.s,
      O: { w: number; f: () => Job | null }[] = [],
      dist = (a: { x: number; z: number }): number => Math.hypot(a.x - c.x, a.z - c.z),
      job = (k: JobKind, at: P3, o: Partial<Job> = {}): Job | null =>
        s.civ.send(c, at) ? { k, c, p: q, st: 'go', t: 0, at, re: 0, ...o } : null,
      A = this.agents.find((a) => ['post', 'stand', 'seek', 'watch'].includes(a.st) && dist(a.c) < 34),
      E = s.foes.find((e) => e.visible && !e.closed && !e.dangerous && dist(e) < 30 && Math.abs(e.y - c.y) < 3),
      T = s.level.b.spots.filter((k) => k.kind === 'phone' && k.zone === 0 && dist(k) < 62).sort((a, b) => dist(a) - dist(b))[0],
      M = s.civ.list.find((m) => m !== c && !!m.persona && !m.ctl && m.act === 'none' && !m.flee && m.role === 'resident' && dist(m) < 15);
    if (A) O.push({ w: 3, f: () => job('agent', A.c, { agent: A }) });
    if (E) O.push({ w: 3, f: () => job('militia', E) });
    if (T) O.push({ w: q.duty === 'covert' ? 4 : 3, f: () => job('phone', this.front(T)) });
    if (M) O.push({ w: 1, f: () => job('mate', M, { mate: M }) });
    while (O.length) {
      let u = this.r() * O.reduce((a, o) => a + o.w, 0),
        i = O.findIndex((o) => (u -= o.w) <= 0);
      if (i < 0) i = O.length - 1;
      const j = O.splice(i, 1)[0].f();
      if (j) {
        this.start(j);
        s.civ.send(c, j.at);
        return true;
      }
    }
    return false;
  }
  /** Standplatz vor einer Telefonzelle */
  private front(T: P3): P3 {
    const N = this.s.level.nav,
      k = N.nearest(T.x, this.s.level.b.baseH(T.x, T.z) + 0.2, T.z, 2.6);
    return k < 0 ? T : { x: N.x[k], y: N.y[k], z: N.z[k] };
  }
  private work(j: Job, dt: number): void {
    const s = this.s,
      c = j.c;
    j.t += dt;
    j.re -= dt;
    if (!s.civ.list.includes(c) || c.flee) {
      this.jobs.splice(this.jobs.indexOf(j), 1);
      c.ctl = false;
      return;
    }
    // Wird er angesprochen oder weggestossen, ist die Sache fuer jetzt vorbei
    if (c.act === 'chat' || c.act === 'stagger') {
      if (j.k !== 'block' || c.act === 'stagger') {
        this.jobs.splice(this.jobs.indexOf(j), 1);
        c.ctl = c.act === 'stagger';
        if (j.k === 'block') this.passed(j);
      }
      return;
    }
    const hunt = s.foes.some((E) => E.dangerous && E.dist(c) < 14);
    if (hunt && j.k !== 'block') {
      this.end(j);
      return;
    }
    if (j.k === 'tail') return this.tail(j, dt);
    if (j.k === 'block') return this.standInWay(j, dt);
    if (j.k === 'greet') {
      if (s.folk.walk(j, dt) === 'end') this.end2(c);
      return;
    }
    if (j.st === 'go') {
      const T = j.k === 'agent' ? j.agent!.c : j.k === 'mate' ? j.mate! : j.at,
        near = j.k === 'phone' ? 0.45 : j.k === 'mate' ? 1.4 : 5,
        d = Math.hypot(T.x - c.x, T.z - c.z);
      if (j.k !== 'phone' && j.re <= 0) {
        j.re = 1.2;
        s.civ.send(c, T);
      }
      if (d < near || (s.civ.lead(c, dt, 1.55) && d < near + 1.2)) {
        j.st = 'do';
        j.t = 0;
        c.act = j.k === 'phone' ? 'phone' : 'tell';
        c.actT = 0;
        if (j.k === 'phone') this.emit('phone', c);
      } else if (j.t > 45) this.end(j);
      return;
    }
    c.actT += dt;
    c.speed = damp(c.speed, 0, 8, dt);
    const w = womanly(c.kind),
      T =
        j.k === 'phone'
          ? (s.level.b.spots
              .filter((k) => k.kind === 'phone')
              .sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0] ?? c)
          : j.k === 'agent'
            ? j.agent!.c
            : j.k === 'mate'
              ? j.mate!
              : (s.foes[0] as { x: number; z: number });
    c.yaw += angDiff(c.yaw, Math.atan2(T.x - c.x, T.z - c.z)) * (1 - Math.exp(-5 * dt));
    if (!j.said && j.t > 0.8 && !j.idle) {
      j.said = true;
      if (j.k === 'phone') s.speak(w ? 'INW_22' : 'INF_22', 'civ', c);
      else if (j.k === 'mate') s.speak(w ? 'INW_24' : 'INF_24', 'civ', c);
      else {
        s.speak(w ? 'INW_23' : 'INF_23', 'civ', c);
        c.gesture = 'point';
        c.at = j.p.last;
      }
    }
    if (j.t < (j.k === 'phone' ? 4.8 : 3)) return;
    if (j.idle) {
      this.end(j);
      return;
    }
    if (j.k === 'mate') {
      const m = j.mate!.persona!;
      m.eyed += 2.6;
      if (j.p.last) m.last = j.p.last;
      this.expose(j);
      j.p.saw = [];
    } else this.report(j);
    this.end(j);
  }
  /** Jemand geht telefonieren, ohne dass der Spieler gemeint sein muss. */
  idleCall(c: Civilian): boolean {
    const s = this.s,
      T = s.level.b.spots
        .filter((k) => k.kind === 'phone' && k.zone === 0 && Math.hypot(k.x - c.x, k.z - c.z) < 46)
        .sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0];
    if (!T || this.jobs.some((j) => j.k === 'phone')) return false;
    const at = this.front(T);
    if (!s.civ.send(c, at)) return false;
    this.start({ k: 'phone', c, p: c.persona!, st: 'go', t: 0, at, re: 0, idle: !c.persona!.saw.length });
    s.civ.send(c, at);
    return true;
  }
  /** Ein bekannter Informant erkennt den Spieler ueber die Strasse hinweg. */
  again(c: Civilian): boolean {
    if (this.disguised()) return false;
    const s = this.s,
      p = s.player,
      w = womanly(c.kind);
    s.civ.start(c, 'point');
    c.at = { x: p.x, z: p.z };
    c.yaw = Math.atan2(p.x - c.x, p.z - c.z);
    s.speak(w ? 'INW_23' : 'INF_23', 'civ', c);
    c.persona!.knows = true;
    c.persona!.saw.push({ deed: 'linger', at: this.sight() });
    for (const E of s.foes) if (E.visible && E.dist(c) < 30) E.tell('witness', p.x, p.y, p.z);
    this.emit('known', c, 2);
    return true;
  }
  /** Gesehen von jemandem, der selbst nicht auf der Strasse steht (Fenster, Balkon). */
  spotted(deed: Deed): void {
    this.susp.add(deed, this.time);
    this.known = { ...this.sight(), until: this.time + 45 };
  }
  dismiss(a: Agent): void {
    if (!this.agents.includes(a)) return;
    if (a.p.duty === 'covert' && a.post) a.st = 'post';
    else this.leave(a);
  }
  private expose(j: Job): void {
    if (j.p.exposed || !this.s.inView(j.c.x, j.c.y + 1.4, j.c.z)) return;
    j.p.exposed = true;
    this.tally.exposed++;
  }
  /** Was der Informant gesehen hat, liegt jetzt bei denen, die etwas unternehmen koennen. */
  private report(j: Job): void {
    const q = j.p,
      at = q.saw[q.saw.length - 1]?.at ?? q.last;
    this.expose(j);
    q.saw = [];
    q.calls++;
    this.tally.reports++;
    this.claims.hand(q.id);
    if (!at) return;
    this.known = { ...at, until: this.time + 75 };
    this.emit('report', j.c, this.susp.level);
    if (j.k === 'militia' || this.susp.level >= 5) this.tellMilitia(at, j.k === 'militia' ? 200 : 90);
  }
  tellMilitia(at: { x: number; y: number; z: number; dx?: number; dz?: number }, range: number): boolean {
    const s = this.s,
      N = s.level.nav,
      v = Math.hypot(at.dx ?? 0, at.dz ?? 0),
      k = v > 0.8 ? 4 / v : 0,
      n = N.nearest(at.x + (at.dx ?? 0) * k, at.y, at.z + (at.dz ?? 0) * k, 3),
      to = n >= 0 && !s.level.sealed[n] ? { x: N.x[n], y: N.y[n], z: N.z[n] } : at;
    let any = false;
    // In Odessa erfahren es beide, sonst der eine
    for (const E of s.foes) if (E.visible && E.dist(at) < range) any = E.tell('witness', to.x, to.y, to.z) || any;
    return any;
  }
  private tail(j: Job, dt: number): void {
    const s = this.s,
      c = j.c,
      p = s.player,
      d = Math.hypot(c.x - p.x, c.z - p.z),
      looked = s.inView(c.x, c.y + 1.5, c.z) && d < 16;
    c.actT = looked ? c.actT + dt : 0;
    if (j.t > 15 || d > 24 || s.hidden >= 0 || c.actT > 1.1 || p.zone > 0) {
      // Ertappt: stehenbleiben und so tun, als waere nichts
      this.end(j);
      c.pose = j.p.prop === 'paper' ? 'read' : this.r() < 0.5 ? 'smoke' : 'watch';
      c.t = 9;
      return;
    }
    if (d < 8) {
      c.speed = damp(c.speed, 0, 6, dt);
      return;
    }
    if (j.re <= 0) {
      j.re = 0.9;
      s.civ.send(c, p);
    }
    s.civ.lead(c, dt, 1.5);
  }
  // ------------------------------------------------ Ermittler
  private get most(): number {
    return clamp(this.tune.agents + (this.susp.level >= 5 ? 1 : 0) + (this.prof.dense > 0.8 ? 1 : 0), 1, 3);
  }
  /**
   * Ist Platz fuer einen weiteren Ermittler? Wer einen Spieler wiedererkennt, bleibt fuer den Rest des Versuchs an seinem Ort;
   * steht er weit weg, soll er die uebrige Stadt nicht leer raeumen. Mehr als drei gibt es nie zugleich.
   */
  get room(): boolean {
    const p = this.s.player,
      near = this.agents.filter((a) => !(a.p.knows && a.st === 'stand' && Math.hypot(a.c.x - p.x, a.c.z - p.z) > 40)).length;
    return near < this.most && this.agents.length < 3;
  }
  /** Fuehrung: Wer steht wo, wer geht auf den Spieler zu, wann ist Ruhe. */
  private direct(): void {
    const s = this.s,
      p = s.player,
      L = this.susp.level;
    // Posten der Stadt sind besetzt, bevor man sie sieht
    // Ein Posten weit hinter dem Spieler zieht ab, damit der naechste besetzt ist
    const far = this.agents.find(
      (a) =>
        a.st === 'post' &&
        !this.sent.has(a) &&
        !a.p.knows &&
        Math.hypot(a.c.x - p.x, a.c.z - p.z) > 62 &&
        !s.inView(a.c.x, a.c.y + 1.4, a.c.z),
    );
    if (far) this.drop(far);
    if (this.room)
      for (const q of [...this.prof.posts].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))) {
        if (L < q.min || this.agents.some((a) => a.post === q || (a.home && Math.hypot(a.home.x - q.x, a.home.z - q.z) < 4))) continue;
        const d = Math.hypot(q.x - p.x, q.z - p.z);
        if (d > 52 || d < 15 || s.inView(q.x, this.y(q) + 1.4, q.z)) continue;
        this.recruit({ x: q.x, y: this.y(q), z: q.z }, 'post', q);
        break;
      }
    // Ab Stufe 4 sind einzelne Durchgaenge bewacht, ab Stufe 5 oefter: ein Ermittler steht voraus im Weg, zu sehen und zu umgehen
    if (L >= 4 && this.time > this.nextGuard && this.room && !s.danger && p.speed > 0.8) {
      const v = Math.hypot(p.vx, p.vz) || 1,
        w = this.passages.find((q) => {
          const dx = q.x - p.x,
            dz = q.z - p.z,
            d = Math.hypot(dx, dz);
          return (
            d > 17 &&
            d < 38 &&
            (dx * p.vx + dz * p.vz) / (d * v) > 0.55 &&
            s.level.b.col.ground(q.x, q.z, q.y + 0.5).zone === 0 &&
            !s.inView(q.x, q.y + 1.4, q.z)
          );
        });
      if (w) {
        const sd = Math.sign((p.x - w.x) * w.nx + (p.z - w.z) * w.nz) || 1;
        this.recruit({ x: w.x, y: w.y, z: w.z }, 'post', {
          x: w.x,
          y: w.y,
          z: w.z,
          yaw: Math.atan2(w.nx * sd, w.nz * sd),
          min: 4,
          check: 6,
        });
        this.nextGuard = this.time + this.tune.gap * (L >= 5 ? 0.8 : 1.5);
      }
    }
    const wanted = this.known !== null && this.time < this.known.until,
      busy = this.agents.some((a) => ['seek', 'approach', 'control', 'reach', 'hold'].includes(a.st));
    if (
      busy ||
      this.time < this.nextControl ||
      !(L >= 3 || wanted || (L >= 2 && this.time > this.nextControl + this.tune.gap * 1.3)) ||
      s.arbiter.now ||
      p.zone > 0
    )
      return;
    const at = this.guess(),
      A = this.agents.find((a) => (a.st === 'post' || a.st === 'watch') && !a.p.knows && Math.hypot(a.c.x - p.x, a.c.z - p.z) < 45);
    if (A) {
      A.st = 'seek';
      A.t = A.lost = 0;
      A.called = false;
      return;
    }
    if (!this.room) return;
    const k = this.unseen(at, 14, 34, at);
    if (k) {
      const a = this.recruit(k, 'seek', null);
      a.goal = { x: at.x, y: at.y, z: at.z };
    } else this.nextControl = this.time + 4;
  }
  /**
   * Wo der Spieler nach allem, was gemeldet oder gesehen wurde, jetzt sein duerfte: der letzte bekannte Ort, in seiner damaligen
   * Richtung weitergedacht. Genauer weiss es niemand.
   */
  private guess(): Sight {
    let S: Sight | null = this.known;
    for (const c of this.s.civ.list) {
      const q = c.persona;
      if (q?.last && isState(q.duty) && this.time - q.last.t < 14 && q.last.t > (S?.t ?? -1)) S = q.last;
    }
    S ??= this.sight();
    const u = clamp(this.time - S.t + 4, 0, 13);
    return { ...S, x: S.x + S.dx * u * 0.8, z: S.z + S.dz * u * 0.8 };
  }
  private y(q: Post): number {
    return q.y ?? this.s.level.b.baseH(q.x, q.z);
  }
  /** Punkt ausser Sicht, von dem aus man zu Fuss zum Ziel kommt */
  private unseen(at: { x: number; y: number; z: number }, min: number, max: number, ahead?: Sight): P3 | null {
    const s = this.s,
      N = s.level.nav,
      p = s.player;
    for (let i = 0; i < 90; i++) {
      const k = Math.floor(this.r() * N.size),
        d = Math.hypot(N.x[k] - at.x, N.z[k] - at.z);
      if (d < min || d > max || N.zone[k] || N.tight[k] > 1.05 || N.door[k] >= 0 || s.level.sealed[k]) continue;
      // Er kommt dem Spieler entgegen, statt hinterherzulaufen
      if (ahead && i < 60 && (N.x[k] - p.x) * ahead.dx + (N.z[k] - p.z) * ahead.dz < 0) continue;
      if (Math.hypot(N.x[k] - p.x, N.z[k] - p.z) < 16 || s.inView(N.x[k], N.y[k] + 1.4, N.z[k])) continue;
      if (Math.hypot(N.x[k] - s.level.b.exit.x, N.z[k] - s.level.b.exit.z) < 14) continue;
      return { x: N.x[k], y: N.y[k], z: N.z[k] };
    }
    return null;
  }
  recruit(at: P3, st: AgentState, post: Post | null): Agent {
    const p = person(100 + this.recruits++, this.r, post?.duty ?? (this.susp.level >= 4 ? 'officer' : 'detective')),
      c = this.s.civ.agent(p, at);
    if (post) c.yaw = post.yaw;
    const a: Agent = { c, p, st, t: 0, home: post ? { ...at } : null, post, called: false, callT: 0, lost: 0, re: 0, shout: 0 };
    this.agents.push(a);
    return a;
  }
  /** Posten einer Aufgabe: Ausweiskontrolle an festen Stellen; eine leere Liste zieht sie wieder ab. */
  guard(at: { x: number; z: number; yaw: number }[]): void {
    for (const a of this.agents.filter((q) => q.post && this.sent.has(q))) {
      this.sent.delete(a);
      a.post = null;
      a.home = null;
      if (a.st !== 'control' && a.st !== 'leave') this.leave(a);
    }
    // Andere Posten raeumen den Platz, sofern niemand hinsieht und keiner gerade mit dem Spieler zu tun hat
    for (const a of [...this.agents]) {
      if (this.agents.length + at.length <= 3) break;
      if (['post', 'stand', 'watch', 'leave'].includes(a.st) && !this.s.inView(a.c.x, a.c.y + 1.4, a.c.z)) this.drop(a);
    }
    for (const q of at) {
      if (this.agents.length >= 3) return;
      const y = this.s.level.b.col.ground(q.x, q.z, 1).y,
        seen = this.s.inView(q.x, y + 1.4, q.z),
        from = seen ? this.unseen({ x: q.x, y, z: q.z }, 8, 40) : null;
      if (seen && !from) continue;
      const post: Post = { ...q, y, min: 1, check: 3.4, strict: true, duty: 'officer' },
        a = this.recruit(from ?? { x: q.x, y, z: q.z }, 'post', post);
      a.home = { x: q.x, y, z: q.z };
      this.sent.add(a);
      if (from) this.leave(a);
    }
  }
  private sent = new Set<Agent>();
  private recruits = 0;
  /** Sekunden seit der letzten Jagd, 0 = keine offen */ private fleeT = 0;
  /** Fruehester naechster Wachposten an einer Engstelle */ private nextGuard = 0;
  /** Naechster Austausch zwischen Ermittlern und Miliz */ private swap = 20;
  private drop(a: Agent): void {
    this.agents.splice(this.agents.indexOf(a), 1);
    this.s.civ.remove(a.c);
  }
  face(c: Civilian, x: number, z: number, dt: number, k = 4): void {
    c.yaw += angDiff(c.yaw, Math.atan2(x - c.x, z - c.z)) * (1 - Math.exp(-k * dt));
    c.head = damp(c.head, 0, 6, dt);
  }
  private act(a: Agent, dt: number): void {
    const s = this.s,
      c = a.c,
      p = s.player,
      d = Math.hypot(c.x - p.x, c.z - p.z);
    a.t += dt;
    a.re -= dt;
    if (a.st !== 'approach' && a.st !== 'seek') a.called = false;
    c.actT += dt;
    const idle = (): void => {
        c.speed = damp(c.speed, 0, 8, dt);
      },
      peril = s.foes.some((E) => E.dangerous) || s.arbiter.now === 'ghost';
    switch (a.st) {
      case 'post':
      case 'stand':
      case 'watch': {
        idle();
        const see = this.sees(c, a.post?.far ?? 20);
        if (see) c.head = damp(c.head, clamp(angDiff(c.yaw, Math.atan2(p.x - c.x, p.z - c.z)), -1.2, 1.2), 3, dt);
        else c.head = damp(c.head, Math.sin(this.time * 0.35 + c.id) * 0.5, 1.2, dt);
        if (a.st === 'watch') {
          if (see) this.face(c, p.x, p.z, dt, 2);
          if (a.t > 12) this.leave(a);
        }
        if (see) this.recognise(a, d);
        // Hohe Posten geben weiter, was sie von oben sehen
        if (see && a.post?.far && !a.p.knows && this.time > a.shout && (this.susp.level >= 3 || p.sprinting) && d > 12) {
          a.shout = this.time + 50;
          this.known = { ...this.sight(), until: this.time + 45 };
          s.speak('KGB_61', 'civ', c);
          c.act = 'radio';
          c.actT = 0;
          this.tally.reports++;
          this.emit('report', c, this.susp.level);
        }
        if (c.act === 'radio' && c.actT > 4) c.act = 'none';
        const q = a.post,
          free = !peril && !s.talk && !s.arbiter.now && s.hidden < 0;
        // Verdeckte Posten: ein Haendler oder jemand vom Personal kommt heran und fragt etwas Beilaeufiges
        if (a.st === 'post' && a.p.duty === 'covert' && !a.p.met && free && see && d < 9 && s.surveil.begun && !p.sprinting) {
          if (d < 2.6) {
            if (this.converse(c)) c.act = 'none';
          } else {
            if (a.re <= 0) {
              a.re = 0.8;
              s.civ.send(c, p);
            }
            s.civ.lead(c, dt, 1.5);
          }
          break;
        }
        if (a.st === 'post' && a.p.duty === 'covert' && a.home && Math.hypot(a.home.x - c.x, a.home.z - c.z) > 1.2) {
          if (a.re <= 0) {
            a.re = 2;
            s.civ.send(c, a.home);
          }
          s.civ.lead(c, dt, 1.2);
          break;
        }
        // Kontrollstelle: Wer hier durch will, wird angesprochen
        if (
          a.st === 'post' &&
          a.p.duty !== 'covert' &&
          q?.check &&
          see &&
          !a.p.knows &&
          d < q.check &&
          free &&
          this.time > this.nextControl &&
          s.surveil.begun
        )
          if (this.susp.level >= 2 || q.strict) {
            a.st = 'approach';
            a.t = a.lost = 0;
          }
        break;
      }
      case 'busy':
        idle();
        break;
      case 'linger': {
        // Regungslos im Lichtkreis; ob er etwas will, zeigt sich erst nach einer Weile
        idle();
        c.head = damp(c.head, clamp(angDiff(c.yaw, Math.atan2(p.x - c.x, p.z - c.z)), -0.9, 0.9), 0.8, dt);
        if (a.t > 38 || (d < 5 && a.t > 6 && this.susp.level < 3)) this.leave(a);
        else if (d < 11 && this.susp.level >= 3 && !peril && this.sees(c) && this.time > this.nextControl && s.arbiter.can('dialog')) {
          a.st = 'approach';
          a.t = a.lost = 0;
        }
        break;
      }
      case 'emerge':
        idle();
        if (a.t > 1.3) {
          a.st = a.visit ? 'inspect' : 'seek';
          a.t = 0;
          c.act = 'none';
          this.nextControl = Math.min(this.nextControl, this.time);
        }
        break;
      case 'show':
        idle();
        this.face(c, p.x, p.z, dt, 7);
        if (a.t > 2.3) {
          a.st = 'approach';
          a.t = a.lost = 0;
          a.called = true;
          a.callT = 0.2;
          c.act = 'none';
        }
        break;
      case 'flank': {
        // Moskau: Waehrend der eine fragt, steht der andere im Ruecken
        const f = p.forward(),
          l = Math.hypot(f[0], f[2]) || 1,
          to = { x: p.x - (f[0] / l) * 2.1, y: p.y, z: p.z - (f[2] / l) * 2.1 };
        if (!this.control) {
          this.leave(a);
          break;
        }
        if (Math.hypot(to.x - c.x, to.z - c.z) > 0.6) {
          if (a.re <= 0) {
            a.re = 0.8;
            s.civ.send(c, to);
          }
          s.civ.lead(c, dt, 1.7);
        } else idle();
        if (d < 3) this.face(c, p.x, p.z, dt, 5);
        break;
      }
      case 'seek':
      case 'approach': {
        const see = this.sees(c, 27);
        a.lost = see ? 0 : a.lost + dt;
        if (peril || s.hidden >= 0 || (s.talk && s.talk.who !== 'kgb')) {
          // Die Miliz hat Vorrang: er wartet ab
          idle();
          if (peril && a.t > 1) {
            a.st = 'watch';
            a.t = 0;
            a.called = false;
          }
          if (s.hidden >= 0 && a.lost > 9) this.leave(a);
          break;
        }
        if (see) {
          a.st = 'approach';
          if (!a.called && d < 9.5) {
            a.called = true;
            a.callT = 0;
            c.act = 'halt';
            c.actT = 0;
            s.speak((['KGB_01', 'KGB_02', 'KGB_03', 'KGB_04'] as const)[Math.floor(this.r() * 4)], 'civ', c);
            this.emit('called', c);
          }
        }
        if (a.called) {
          a.callT += dt;
          if (c.act === 'halt' && c.actT > 2) c.act = 'none';
          // Wer jetzt rennt oder sich weit entfernt, laeuft vor der Kontrolle weg
          if ((d > 12 && a.callT > 1.2) || (p.sprinting && a.callT > 0.9 && d > 5.5)) {
            this.fled(a);
            break;
          }
          if (d < 1.95 && see && Math.abs(c.y - p.y) < 1 && s.arbiter.can('dialog') && !s.talk) {
            this.begin(a);
            break;
          }
          // Steht er schon vor dem Spieler und die Miliz ist zu nah, laesst er es sein, statt stumm zu warten
          a.mute = d < 2.4 && !s.arbiter.can('dialog') ? (a.mute ?? 0) + dt : 0;
          if (a.mute > 3) {
            a.st = 'watch';
            a.t = 4;
            this.nextControl = this.time + 15;
            break;
          }
          if (a.callT > 22) this.leave(a);
        } else if (a.lost > 26 || a.t > 60) {
          this.leave(a);
          this.nextControl = this.time + 10;
          break;
        }
        if (see) a.goal = { x: p.x, y: p.y, z: p.z };
        else if (!a.goal || Math.hypot(a.goal.x - c.x, a.goal.z - c.z) < 2.2) a.goal = this.guess();
        const to = a.called ? p : (a.goal ?? this.guess());
        if (a.re <= 0) {
          a.re = 0.7;
          if (!s.civ.send(c, to)) a.lost += 2;
        }
        if (d > 1.7 || !see) s.civ.lead(c, dt, a.called ? 2.05 : 1.9);
        else {
          idle();
          this.face(c, p.x, p.z, dt, 7);
        }
        break;
      }
      case 'control':
        idle();
        this.face(c, p.x, p.z, dt, 7);
        break;
      case 'reach': {
        this.face(c, p.x, p.z, dt, 10);
        if (a.t < 0.45) {
          s.civ.lead(c, dt, 2.2);
          break;
        }
        if (d < 2.05 && s.arbiter.can('grab')) this.seize(a);
        else this.fled(a);
        break;
      }
      case 'hold': {
        // Dicht vor dem Spieler, das Gesicht im Bild
        this.face(c, p.x, p.z, dt, 12);
        idle();
        break;
      }
      case 'pry':
        break;
      case 'down':
        idle();
        c.act = 'down';
        if (a.t > DOWN) {
          a.st = 'rise';
          a.t = 0;
          c.act = 'rise';
          c.actT = 0;
        }
        break;
      case 'rise':
        idle();
        if (a.t > RISE) {
          a.st = 'stand';
          a.t = 0;
          a.home = { x: c.x, y: c.y, z: c.z };
          c.act = 'none';
        }
        break;
      case 'inspect': {
        // Nach einem Anruf: zum gemeldeten Eingang, umsehen, lauschen, wieder fort. Wer ihm dabei auffaellt, wird angesprochen
        const V = a.visit!,
          far = Math.hypot(V.x - c.x, V.z - c.z);
        if (!peril && !s.talk && s.hidden < 0 && d < 15 && this.sees(c, 17) && this.susp.level >= 2 && s.arbiter.can('dialog')) {
          a.st = 'approach';
          a.t = a.lost = 0;
          break;
        }
        const walk = (a.walk ??= 14 + far / 1.3);
        if (far > 1.3 && a.t < walk) {
          if (a.re <= 0) {
            a.re = 2.5;
            s.civ.send(c, V, true);
          }
          s.civ.lead(c, dt, far > 25 ? 2 : 1.6);
          break;
        }
        if (a.t < walk) a.t = walk;
        const at = a.t - walk;
        idle();
        c.head = damp(c.head, Math.sin(at * 0.9) * 1.1, 3, dt);
        this.face(c, V.x + Math.sin(V.yaw ?? 0), V.z + Math.cos(V.yaw ?? 0), dt, 1.5);
        if (at > 3 && at - dt <= 3) s.speak('KGB_61', 'civ', c);
        if (at > 12) this.leave(a);
        break;
      }
      case 'leave': {
        c.act = c.act === 'radio' ? c.act : 'none';
        const there = s.civ.lead(c, dt, 1.25);
        if (there && a.re <= 0) {
          a.re = 3;
          const k = this.unseen(c, 14, 40);
          if (k) s.civ.send(c, k);
        }
        if (d > 15 && a.t > 3 && !s.inView(c.x, c.y + 1.2, c.z)) this.drop(a);
        break;
      }
    }
  }
  private leave(a: Agent): void {
    a.st = 'leave';
    a.t = 0;
    a.re = 0;
    a.called = false;
    a.c.act = 'none';
    const h = a.post && !a.p.knows ? a.home : null;
    if (h && this.s.civ.send(a.c, h)) {
      // Zurueck auf den Posten statt fort
      a.st = 'leave';
    }
  }
  /** Der Spieler entzieht sich der Kontrolle: Er wird nicht gejagt, aber man kennt ihn jetzt. */
  private fled(a: Agent): void {
    const s = this.s;
    this.fault(`flee${a.p.id}:${Math.round(this.nextControl)}`);
    this.susp.add('flee', this.time);
    this.ranT = 120;
    a.p.knows = true;
    a.p.last = this.sight();
    a.st = 'stand';
    a.t = 0;
    a.called = false;
    a.home = { x: a.c.x, y: a.c.y, z: a.c.z };
    this.known = { ...this.sight(), until: this.time + 40 };
    this.nextControl = this.time + this.tune.gap * 0.6;
    a.shout = this.time + 14;
    this.cry(a, 'KGB_53');
    s.bus.emit('state', { k: 'known', x: a.c.x, y: a.c.y, z: a.c.z, n: 1 });
  }
  // ------------------------------------------------ Fehlerstufen
  /**
   * Fehler im Umgang mit den Behoerden, 0 bis 5. Jedes Ereignis zaehlt ueber seine Kennung genau einmal, egal wie oft es als
   * Antwort, Verdacht oder Meldung weiterlaeuft. Der Verdacht selbst bleibt davon getrennt.
   */
  errors = 0;
  private faults = new Set<string>();
  private checks = 0;
  fault(id: string): void {
    if (this.errors >= 5 || this.faults.has(id)) return;
    this.faults.add(id);
    this.errors++;
    this.emit('fault', this.s.player, this.errors);
  }
  // ------------------------------------------------ Kontrolle
  private begin(a: Agent): void {
    this.checks++;
    const [lo, hi] = this.tune.questions,
      L = this.susp.level,
      n = clamp(lo + (L >= 4 ? 1 : 0) + (L >= 5 ? 1 : 0) + (this.prof.long ? 1 : 0), lo, hi + (this.prof.long ? 1 : 0));
    a.st = 'control';
    a.called = false;
    a.t = 0;
    a.c.act = 'none';
    this.control = { a, n, i: 0, strikes: 0, asked: [], q: null, follow: false, wait: 0.9, after: 'next' };
    if (this.prof.team) {
      const B = this.agents.find(
        (q) => q !== a && ['post', 'stand', 'watch', 'linger'].includes(q.st) && Math.hypot(q.c.x - a.c.x, q.c.z - a.c.z) < 42,
      );
      if (B) Object.assign(B, { st: 'flank', t: 0, re: 0 });
    }
    this.emit('control', a.c, n);
  }
  private question(dt: number): void {
    const C = this.control!,
      s = this.s;
    // Ein erzwungenes Gespraech darf nie zur Falle werden: Kommt die Miliz doch, tritt er zurueck
    if (s.foes.some((E) => E.state === 'CHASE' && E.dist(s.player) < 20)) {
      this.release('pass', true);
      return;
    }
    if (C.after === null) {
      if (!s.talk) this.answer(-1);
      return;
    }
    C.wait -= dt;
    if (C.wait > 0) return;
    const k = C.after;
    C.after = null;
    if (k !== 'next') {
      this.release(k);
      return;
    }
    const q = pick(CHECK, 'kgb', this.scene, C.asked, this.r, false, this.claims) ?? ask('KGB_12');
    C.q = q;
    C.asked.push(q.id);
    s.openTalk({
      who: 'kgb',
      id: C.a.c.id,
      line: q.id,
      a: null,
      b: null,
      opts: options(q, this.claims, C.a.p.id, true, this.papers, this.r, this.susp.level >= 4 || this.tune.agents > 1),
      dur: this.tune.answer * (this.prof.long ? 0.9 : 1),
    });
  }
  /** Antwort im Verhoer oder auf der Strasse; -1 = geschwiegen. */
  answer(i: number, how?: 'left' | 'danger'): void {
    if (this.control) this.answerCheck(i);
    else if (this.openAsk) this.answerStreet(i, how);
  }
  private opts: Opt[] = [];
  private answerCheck(i: number): void {
    const C = this.control!,
      s = this.s,
      ear = C.a.p.id,
      o = i >= 0 ? this.lastOpts[i] : null;
    let v: 'good' | 'odd' | 'contradiction' | 'leave' | 'silent' = 'silent';
    if (o) v = judge(o, this.claims, ear, true, this.scene);
    this.emit('answer', C.a.c, v === 'good' ? 1 : v === 'silent' ? 0 : -1);
    if (v === 'leave') {
      // Losreissen, bevor er zugreift: Der Ausgang haengt vom Abstand ab
      this.control = null;
      C.a.st = 'reach';
      C.a.t = 0;
      C.a.c.act = 'reach';
      C.a.c.actT = 0;
      return;
    }
    if (o?.show) this.usePaper(o.show);
    // Er kennt die Aussage nur, wenn sie ihm wirklich gemeldet oder vor ihm gemacht wurde
    const told = o && v === 'contradiction' ? this.claims.conflict(o, ear, true) : null;
    if (o) this.claims.say(o, ear, true, this.time);
    if (v === 'good') {
      if (this.r() < 0.5 || C.strikes === 0) this.susp.add('credible', this.time);
    } else {
      if (v !== 'silent') this.susp.add(v === 'contradiction' ? 'contradiction' : 'odd', this.time);
      this.fault(`check${this.checks}:${C.i}`);
      C.strikes += v === 'contradiction' ? 1.5 : 1;
    }
    C.i++;
    C.wait = 1.1;
    if (o?.show === 'letter' || o?.show === 'forged') {
      C.after = 'pass';
      return;
    }
    if (o?.show === 'pass') C.n = Math.max(C.i, C.n - 1);
    if (C.strikes >= this.tune.fail) {
      const F = s.friend;
      // Mischa steht einmal je Kapitel fuer den Spieler ein, wenn er wirklich danebensteht
      if (!this.alibi && F.following && F.dist(s.player) < 7) {
        this.alibi = true;
        s.speak('KMI_06', 'friend', F);
        F.wave = 1;
        this.emit('alibi', F);
        C.after = 'pass';
        C.wait = 2.6;
        return;
      }
      s.speak('KGB_34', 'civ', C.a.c);
      C.after = 'fail';
      C.wait = 1.5;
      return;
    }
    if (C.i < C.n) {
      C.after = 'next';
      return;
    }
    if (C.strikes === 0) C.after = 'pass';
    else if (!C.follow) {
      C.follow = true;
      C.n++;
      s.speak(told?.slot === 'goal' && told.value === 'home' ? 'NEU_02' : 'KGB_32', 'civ', C.a.c);
      C.wait = 2;
      C.after = 'next';
    } else C.after = 'odd';
  }
  private get lastOpts(): Opt[] {
    return this.opts;
  }
  /** Die Sitzung merkt sich hier, welche Antworten gerade offen sind. */
  offered(o: Opt[]): void {
    this.opts = o;
  }
  private release(how: 'pass' | 'odd' | 'fail', cut = false): void {
    const C = this.control;
    if (!C) return;
    const s = this.s,
      a = C.a;
    this.control = null;
    if (s.talk?.who === 'kgb') s.endTalk('left');
    this.nextControl = this.time + this.tune.gap * (0.85 + this.r() * 0.4) * (this.prof.long ? 1.5 : 1);
    if (cut) {
      a.st = 'watch';
      a.t = 0;
      return;
    }
    if (how === 'pass') {
      this.susp.add('passed', this.time);
      this.tally.passed++;
      if (C.n >= 3 || C.follow || this.tune.agents > 1) this.tally.tough++;
      s.speak(this.r() < 0.6 ? 'KGB_30' : 'KGB_31', 'civ', a.c);
      this.known = null;
      this.emit('passed', a.c);
      a.c.act = 'nod';
      a.c.actT = 0;
      this.leave(a);
    } else if (how === 'odd') {
      this.tally.passed++;
      if (C.follow) this.tally.tough++;
      s.speak('KGB_33', 'civ', a.c);
      this.emit('odd', a.c);
      a.st = 'watch';
      a.t = 0;
    } else {
      this.tally.failed++;
      s.speak('KGB_35', 'civ', a.c);
      this.emit('failed', a.c);
      a.st = 'reach';
      a.t = 0;
      a.c.act = 'reach';
      a.c.actT = 0;
    }
  }
  // ------------------------------------------------ Griff
  /** Ein Buerger packt zu. Er hat kein Amt: Der Griff ist schwaecher, und nur die Miliz kann ihn vollenden. */
  hold(c: Civilian): void {
    const q = c.persona!;
    this.end2(c);
    c.ctl = true;
    if (this.s.talk) this.s.endTalk('left');
    const a = asAgent(c, q);
    q.knows = true;
    this.agents.push(a);
    this.seize(a);
  }
  /** Weggestossen: Wer es sieht und meldet, merkt es sich. */
  shoved(c: Civilian): void {
    const q = c.persona!;
    q.last = this.sight();
    q.knows = true;
    if (isState(q.duty)) q.saw.push({ deed: 'shove', at: this.sight() });
    this.susp.add('shove', this.time);
    this.emit('shove', c);
  }
  /** Jemand hat laut gerufen: Der Ort ist bekannt, und bald kommt ein Ermittler. */
  alarm(): void {
    this.known = { ...this.sight(), until: this.time + 40 };
    this.nextControl = Math.min(this.nextControl, this.time + 6);
  }
  /** Unauffaellig hinterhergehen */
  shadow(c: Civilian): boolean {
    if (this.jobs.length || !c.persona) return false;
    const p = this.s.player;
    this.start({ k: 'tail', c, p: c.persona, st: 'go', t: 0, at: { x: p.x, y: p.y, z: p.z }, re: 0 });
    return true;
  }
  seize(a: Agent, round: 1 | 2 = 1): void {
    const G = this.tune.grip;
    this.grab = { a, round, g: new Grip(a.civ ? { dur: G.dur, gain: G.gain * 1.3, drain: G.drain * 0.75 } : G, round), held: 0, last: -9 };
    a.st = 'hold';
    a.t = 0;
    a.c.act = 'hold';
    a.c.actT = 0;
    // Er steht dicht vor dem Spieler, nie in einer Wand
    const s = this.s,
      p = s.player,
      d = Math.hypot(a.c.x - p.x, a.c.z - p.z) || 1,
      q = s.level.b.col.resolve(p.x + ((a.c.x - p.x) / d) * 0.66, p.z + ((a.c.z - p.z) / d) * 0.66, 0.24, a.c.y);
    a.c.x = q.x;
    a.c.z = q.z;
    s.light.on = s.light.on && this.r() < 0.6;
    if (!a.civ) s.speak(round === 1 ? 'KGB_40' : 'KGB_41', 'civ', a.c);
    this.emit('grab', a.c, round);
  }
  private wrestle(dt: number, i: InputFrame): void {
    const G = this.grab!,
      s = this.s;
    if (G.held > 0) {
      G.held -= dt;
      const E = this.nearestFoe();
      if (E && E.dist(s.player) < 3) {
        this.arrest();
        return;
      }
      if (G.held <= 0) {
        if (E && E.dist(s.player) < 8 && s.level.b.col.los(E.x, E.y + 1.6, E.z, s.player.x, s.player.eye, s.player.z)) this.arrest();
        else this.seize(G.a, 2);
      }
      return;
    }
    this.turnTo(G.a.c, dt, 9);
    if (i.mash && G.g.pull()) {
      G.last = this.time;
      this.emit('tug', G.a.c, G.g.pulls);
    }
    const hold = !!i.assist && !!i.mashing;
    G.g.tick(dt, hold);
    if (hold && this.time - G.last > 0.24) {
      // Barrierehilfe: gehaltene Taste, dieselbe sichtbare Bewegung
      G.last = this.time;
      this.emit('tug', G.a.c, ++G.g.pulls);
    }
    if (G.g.done) {
      this.freed();
      return;
    }
    if (!G.g.over) return;
    if (G.round === 1) {
      // Er haelt fest und ruft; bis jemand kommt, bleibt eine letzte Gelegenheit
      G.held = 1.5;
      s.speak(G.a.civ ? (womanly(G.a.c.kind) ? 'JGD_22' : 'JGD_10') : 'KGB_42', 'civ', G.a.c);
      this.known = { ...this.sight(), until: this.time + 40 };
      this.tellMilitia(this.sight(), 60);
      this.emit('held', G.a.c);
    } else this.arrest();
  }
  /** Er zieht den Spieler zu sich herum; beim Verhoer nur sanft, danach bleibt der Blick frei. */
  private turnTo(c: Civilian, dt: number, k: number): void {
    const p = this.s.player,
      a = Math.atan2(-(c.x - p.x), -(c.z - p.z));
    p.yaw += angDiff(p.yaw, a) * (1 - Math.exp(-k * dt));
    p.pitch = damp(p.pitch, -0.1, k * 0.7, dt);
  }
  private nearestFoe(): Militia | null {
    const p = this.s.player;
    return this.s.foes.filter((E) => E.visible).sort((a, b) => a.dist(p) - b.dist(p))[0] ?? null;
  }
  /** Ein Buerger ist kein Posten: Nach dem Handgemenge gehoert er wieder zur Strasse. */
  private letDown(a: Agent, down: boolean): void {
    const c = a.c,
      p = this.s.player,
      d = Math.hypot(c.x - p.x, c.z - p.z) || 1;
    this.agents.splice(this.agents.indexOf(a), 1);
    this.s.folk.tumble(c, (c.x - p.x) / d, (c.z - p.z) / d, down);
  }
  private freed(): void {
    const { a } = this.grab!,
      s = this.s,
      p = s.player,
      c = a.c;
    this.grab = null;
    this.tally.freed++;
    this.susp.add('breakout', this.time);
    a.p.knows = true;
    if (a.civ) {
      this.letDown(a, true);
      for (const E of s.foes) E.grace = Math.max(E.grace, 1.2);
      this.emit('free', c);
      s.speak(womanly(c.kind) ? 'JGD_17' : 'JGD_16', 'civ', c);
      return;
    }
    a.st = 'down';
    a.t = 0;
    c.act = 'down';
    c.actT = 0;
    // Er stolpert zurueck und faellt; der Weg des Spielers wird frei
    const d = Math.hypot(c.x - p.x, c.z - p.z) || 1,
      col = s.level.b.col;
    for (const k of [1.7, 1.3, 1]) {
      const x = p.x + ((c.x - p.x) / d) * k,
        z = p.z + ((c.z - p.z) / d) * k;
      if (!col.clear(x, z, 0.24, c.y, 1.6).ok) continue;
      c.x = x;
      c.z = z;
      break;
    }
    a.shout = this.time + DOWN + RISE + 3;
    this.nextControl = this.time + this.tune.gap;
    for (const E of s.foes) E.grace = Math.max(E.grace, 2.5);
    this.emit('free', c);
  }
  private arrest(): void {
    const G = this.grab;
    this.grab = null;
    const near = this.nearestFoe();
    if (G?.a.civ && !(near && near.dist(this.s.player) < 12)) {
      // Die Miliz ist zu weit weg: Ihm geht die Kraft aus, aber jetzt wissen alle, wo der Spieler ist
      this.known = { ...this.sight(), until: this.time + 45 };
      this.tellMilitia(this.sight(), 90);
      this.letDown(G.a, false);
      return;
    }
    if (G) {
      G.a.st = 'watch';
      G.a.t = 0;
      G.a.c.act = 'none';
    }
    this.emit('arrest', G?.a.c ?? this.s.player);
    this.s.arrest();
  }
  // ------------------------------------------------ Wiedererkennen
  private recognise(a: Agent, d: number): void {
    if (!a.p.knows || a.st === 'watch' || this.time < a.shout || d > 15 || this.pinned || this.s.arbiter.now) return;
    if (this.disguised()) {
      a.shout = this.time + 30;
      return;
    }
    a.shout = this.time + 22;
    a.p.last = this.sight();
    this.cry(a, (['KGB_50', 'KGB_52', 'KGB_51', 'KGB_53'] as const)[Math.floor(this.r() * 4)]);
    this.emit('known', a.c);
  }
  /** Ruft und zeigt. Nur Miliz in Hoerweite reagiert; er selbst bleibt, wo er ist. */
  private cry(a: Agent, id: string): void {
    const s = this.s,
      p = s.player;
    a.c.act = 'cry';
    a.c.actT = 0;
    a.c.at = { x: p.x, z: p.z };
    s.speak(id, 'civ', a.c);
    for (const E of s.foes) if (E.visible && E.dist(a.c) < 42) E.tell('witness', p.x, p.y, p.z);
  }
  /** Ersatzmantel: verhindert genau eine Wiedererkennung. */
  private disguised(): boolean {
    if (!this.papers.includes('coat')) return false;
    this.usePaper('coat');
    return true;
  }
  private usePaper(p: PaperId): void {
    this.emit('paper', this.s.player, 0, p);
    // Ausweis und Fahrkarte behaelt man, Schreiben und Mantel sind einmalig
    if (p === 'forged') this.s.homes.spend('forged');
    if (p === 'letter' || p === 'coat' || (p === 'forged' && !this.s.homes.bag.get('forged')))
      this.papers = this.papers.filter((q) => q !== p);
  }
  // ------------------------------------------------ Im Weg stehen
  /** Engstellen der Stadt: Hauseingaenge, Durchgaenge, Bruecken und die Wege zum Ausgang. */
  private ways(): void {
    const { b, nav: N, sealed } = this.s.level,
      add = (x: number, y: number, z: number, nx: number, nz: number, exact = false, door = -1): void => {
        const k = N.nearest(x, y + 0.2, z, 1.5);
        if (k < 0 || sealed[k] || Math.hypot(x - b.exit.x, z - b.exit.z) < 10) return;
        if (b.posters.some((q) => Math.hypot(q.x - x, q.z - z) < 2) || b.lockers.some((q) => Math.hypot(q.x - x, q.z - z) < 1.6)) return;
        const l = Math.hypot(nx, nz) || 1;
        this.passages.push({
          x: exact ? x : N.x[k],
          y: N.y[k],
          z: exact ? z : N.z[k],
          nx: nx / l,
          nz: nz / l,
          ...(door >= 0 ? { door } : {}),
        });
      };
    // In der Tuer steht er so dicht vor dem Rahmen, dass links und rechts niemand vorbeikommt
    for (const d of b.doors)
      if (!d.locked)
        for (const s of [-1, 1]) {
          const sx = Math.sin(d.yaw) * s,
            sz = Math.cos(d.yaw) * s;
          if (b.col.clear(d.x + sx * 0.4, d.z + sz * 0.4, 0.24, d.y, 1.6).ok) add(d.x + sx * 0.4, d.y, d.z + sz * 0.4, sx, sz, true, d.id);
        }
    const R = this.s.night.routes.map((q) => q.via);
    for (const V of R)
      for (let i = 0; i < V.length - 1; i++) add(V[i][0], b.baseH(...V[i]), V[i][1], V[i + 1][0] - V[i][0], V[i + 1][1] - V[i][1]);
    for (const q of this.s.night.cuts ?? [])
      for (const [nx, nz] of [
        [1, 0],
        [0, 1],
      ] as const)
        if (!b.col.clear(q.x + nz * 2.2, q.z + nx * 2.2, 0.3, q.y ?? b.baseH(q.x, q.z), 1.6).ok)
          add(q.x, q.y ?? b.baseH(q.x, q.z), q.z, nx, nz);
    // Schmale Gassen und Durchgaenge: links und rechts eine Wand, vor und hinter der Stelle frei
    const gaps: Passage[] = [];
    for (let k = 0; k < N.size; k++) {
      if (N.zone[k] || N.tight[k] < 1.3 || N.door[k] >= 0 || sealed[k]) continue;
      const x = N.x[k],
        z = N.z[k],
        y = N.y[k];
      if (gaps.some((g) => Math.hypot(g.x - x, g.z - z) < 9)) continue;
      const at = (dx: number, dz: number): boolean => b.col.clear(x + dx, z + dz, 0.25, y, 1.6).ok;
      for (const [nx, nz] of [
        [1, 0],
        [0, 1],
      ])
        if (!at(nz * 1.15, nx * 1.15) && !at(-nz * 1.15, -nx * 1.15) && at(nx * 1.6, nz * 1.6) && at(-nx * 1.6, -nz * 1.6)) {
          gaps.push({ x, y, z, nx, nz });
          break;
        }
    }
    for (const g of gaps.slice(0, 14)) add(g.x, g.y, g.z, g.nx, g.nz);
    for (const q of this.prof.narrow ?? []) add(q[0], b.baseH(q[0], q[1]), q[1], q[2], q[3]);
  }
  private obstruct(): void {
    const s = this.s,
      p = s.player,
      v = Math.hypot(p.vx, p.vz);
    if (this.time < this.nextBlock || v < 1 || p.zone > 0 || this.pinned || s.talk || s.stage < 1 || this.jobs.some((j) => j.k === 'block'))
      return;
    if (this.susp.level < (this.tune.agents > 1 ? 1 : 2) && s.stage < 5) return;
    const F = this.nearestFoe(),
      chased = s.foes.some((E) => E.dangerous);
    // Auf der Flucht nur mit genug Vorsprung: Schieben kostet eine knappe Sekunde
    if (s.arbiter.now || (chased && F && F.dist(p) < 9)) return;
    for (const w of this.passages) {
      const dx = w.x - p.x,
        dz = w.z - p.z,
        d = Math.hypot(dx, dz);
      if (d < 6 || d > 14 || Math.abs(w.y - p.y) > 1.5 || (dx * p.vx + dz * p.vz) / (d * v) < 0.8) continue;
      if (Math.abs((dx * w.nx + dz * w.nz) / d) < 0.5) continue;
      const eta = d / Math.max(v, 2.2),
        c = s.civ.list
          .filter(
            (k) =>
              k.persona &&
              !k.ctl &&
              k.act === 'none' &&
              !k.flee &&
              k.role === 'resident' &&
              k.persona.duty !== 'afraid' &&
              k.persona.duty !== 'helpful',
          )
          .map((k) => ({ k, e: Math.hypot(k.x - w.x, k.z - w.z) }))
          .filter((k) => k.e / 1.9 < eta + 0.4 && Math.hypot(k.k.x - p.x, k.k.z - p.z) > 3.5)
          .sort((a, b) => a.e - b.e)[0]?.k;
      if (!c || !this.blockWay(c, w)) continue;
      return;
    }
  }
  /** Waehrend einer Jagd: Tuer, Durchgang oder Schrank in Laufrichtung zustellen, manchmal zu zweit */
  obstruct2(c: Civilian, door: boolean): boolean {
    const s = this.s,
      p = s.player,
      v = Math.hypot(p.vx, p.vz) || 1,
      ahead = (x: number, z: number, d: number): boolean => ((x - p.x) * p.vx + (z - p.z) * p.vz) / (d * v) > 0.6;
    if (this.jobs.some((j) => j.k === 'block')) return false;
    const W: Passage[] = [...this.passages].filter((w) => door || w.door === undefined);
    for (const l of s.level.b.lockers)
      if (!l.zone)
        W.push({ x: l.x + Math.sin(l.yaw) * 0.9, y: l.y, z: l.z + Math.cos(l.yaw) * 0.9, nx: Math.sin(l.yaw), nz: Math.cos(l.yaw) });
    for (const w of W) {
      const d = Math.hypot(w.x - p.x, w.z - p.z),
        e = Math.hypot(w.x - c.x, w.z - c.z);
      if (d < 5 || d > 23 || Math.abs(w.y - p.y) > 1.6 || !ahead(w.x, w.z, d) || e / 3 > d / Math.max(v, 2.4) + 0.3) continue;
      if (!this.blockWay(c, w)) continue;
      // Ein Zweiter stellt sich daneben, wenn er es rechtzeitig schafft
      const m = s.civ.list.find(
        (q) =>
          q !== c &&
          !!q.persona &&
          !q.ctl &&
          !q.flee &&
          q.role === 'resident' &&
          ['block', 'fight', 'help'].includes(s.folk.stance(q)) &&
          Math.hypot(q.x - w.x, q.z - w.z) / 3 < d / Math.max(v, 2.4) + 0.4,
      );
      if (m && this.r() < 0.45) {
        this.blockWay(m, w);
        const J = this.jobs.filter((j) => j.k === 'block' && j.way === w);
        if (J.length > 1) {
          J[0].off = -0.36;
          J[1].off = 0.36;
        }
      }
      return true;
    }
    return false;
  }
  blockWay(c: Civilian, w: Passage): boolean {
    const s = this.s,
      p = s.player;
    // Der letzte Wegpunkt liegt auf der Seite des Spielers: Direkt an der Schwelle beginnt schon der Tuerknoten
    const sd = Math.sign((p.x - w.x) * w.nx + (p.z - w.z) * w.nz) || 1,
      at = { x: w.x + w.nx * sd * 0.85, y: w.y, z: w.z + w.nz * sd * 0.85 };
    if (!s.civ.send(c, at) && (Math.hypot(c.x - w.x, c.z - w.z) > 2.2 || !s.level.b.col.los(c.x, c.y + 1, c.z, w.x, w.y + 1, w.z)))
      return false;
    const j: Job = {
      k: 'block',
      c,
      p: c.persona!,
      st: 'go',
      t: 0,
      at: w,
      re: 0,
      way: w,
      side: Math.sign((p.x - w.x) * w.nx + (p.z - w.z) * w.nz) || 1,
    };
    this.start(j);
    s.civ.send(c, at);
    this.nextBlock = this.time + this.tune.block * (0.8 + this.r() * 0.5);
    return true;
  }
  private standInWay(j: Job, dt: number): void {
    const s = this.s,
      c = j.c,
      p = s.player,
      w = j.way!,
      d = Math.hypot(p.x - c.x, p.z - c.z);
    if (j.st === 'go') {
      const e = Math.hypot(c.x - w.x, c.z - w.z);
      if (e < 1.35 || (!c.path.length && e < 2.2) || s.civ.lead(c, dt, s.danger ? 3.1 : 2)) {
        // Die letzten Schritte genau in die Engstelle
        const ox = w.x + w.nz * (j.off ?? 0),
          oz = w.z - w.nx * (j.off ?? 0);
        if (Math.hypot(c.x - ox, c.z - oz) > 0.08 && e < 2.2 && j.t < 9) {
          this.nudge(c, ox, oz, (s.danger ? 2.6 : 1.7) * dt);
          return;
        }
        if (e >= 2.2) {
          this.end(j);
          return;
        }
        j.st = 'do';
        j.t = 0;
        c.act = 'block';
        c.actT = 0;
        this.emit('block', c);
        if (s.danger) {
          // Tuer zu und davor: Wer hinein will, muss erst an ihm vorbei
          if (w.door !== undefined && s.doorOn[w.door] && this.r() < 0.5) s.shutDoor(w.door);
          s.speak(womanly(c.kind) ? 'JGD_13' : 'JGD_12', 'civ', c);
          j.said = true;
        }
      } else if (j.t > 9) this.end(j);
      return;
    }
    c.speed = damp(c.speed, 0, 9, dt);
    c.actT += dt;
    this.face(c, p.x, p.z, dt, 5);
    // Er tritt dem Spieler vor die Fuesse, solange der langsam geht. Wer rennt, kommt an offenen Stellen an ihm vorbei
    if (d < 3 && !s.talk) {
      const u = clamp((p.x - w.x) * w.nz - (p.z - w.z) * w.nx, -0.8, 0.8) * (j.off ? 0.2 : 1) + (j.off ?? 0);
      this.nudge(c, w.x + w.nz * u, w.z - w.nx * u, 1.15 * dt);
    }
    if (!j.said && d < 4.6) {
      j.said = true;
      const v = c.persona!.voice;
      s.speak(v === 'informant' ? 'INF_26' : v === 'informantin' ? 'INW_26' : v === 'frau' ? 'FRA_11' : 'BUE_11', 'civ', c);
    }
    const side = Math.sign((p.x - w.x) * w.nx + (p.z - w.z) * w.nz);
    if ((side && side !== j.side && Math.abs((p.x - w.x) * w.nx + (p.z - w.z) * w.nz) > 0.7 && d < 6) || (d > 16 && j.t > 4)) {
      this.passed(j);
      this.end(j);
    } else if (j.t > 18 && !s.talk) this.stepAside(j);
  }
  private nudge(c: Civilian, x: number, z: number, step: number): void {
    const d = Math.hypot(x - c.x, z - c.z);
    if (d < 0.02) return;
    const k = Math.min(1, step / d),
      q = this.s.level.b.col.resolve(c.x + (x - c.x) * k, c.z + (z - c.z) * k, 0.24, c.y);
    c.walked += Math.hypot(q.x - c.x, q.z - c.z);
    c.x = q.x;
    c.z = q.z;
  }
  private passed(j: Job): void {
    this.tally.blocks++;
    this.emit('clear', j.c);
  }
  /** Er gibt den Weg frei und geht seiner Wege. */
  private stepAside(j: Job): void {
    const c = j.c,
      w = j.way!,
      v = c.persona!.voice,
      col = this.s.level.b.col;
    this.s.speak(v === 'informant' ? 'INF_27' : v === 'informantin' ? 'INW_27' : v === 'frau' ? 'FRA_12' : 'BUE_12', 'civ', c);
    this.passed(j);
    this.end(j);
    for (const [a, b] of [
      [w.nz, -w.nx],
      [-w.nz, w.nx],
      [w.nx * 2, w.nz * 2],
      [-w.nx * 2, -w.nz * 2],
    ])
      if (col.clear(c.x + a * 1.5, c.z + b * 1.5, 0.3, c.y, 1.6).ok && this.s.civ.send(c, { x: c.x + a * 1.5, y: c.y, z: c.z + b * 1.5 }))
        break;
    c.pose = 'walk';
  }
  /** Verstellt diese Person gerade einen Durchgang? */
  blocks(id: number): boolean {
    return this.jobs.some((j) => j.k === 'block' && j.st === 'do' && j.c.id === id);
  }
  /** Wer direkt vor dem Spieler steht und sich beiseiteschieben liesse */
  get pushable(): Civilian | null {
    const s = this.s,
      p = s.player,
      f = p.forward(),
      l = Math.hypot(f[0], f[2]) || 1;
    let best: Civilian | null = null,
      bd = 1.35;
    for (const c of s.civ.list) {
      if (!c.persona || c.role === 'actor' || Math.abs(c.y - p.y) > 1 || c.act === 'down' || c.act === 'stagger') continue;
      const dx = c.x - p.x,
        dz = c.z - p.z,
        d = Math.hypot(dx, dz);
      if (d < bd && (dx * f[0] + dz * f[2]) / (d * l) > 0.55) {
        bd = d;
        best = c;
      }
    }
    return best;
  }
  /** Auf der Flucht steht jemand im Weg: Dann heisst die Kontexttaste wegschubsen, nicht reden. */
  inWay(): Civilian | null {
    if (!this.s.foes.some((E) => E.dangerous || E.state === 'SEARCH')) return null;
    const c = this.pushable;
    return c && (c.act === 'block' || c.act === 'reach' || c.act === 'trip') ? c : null;
  }
  /** Leertaste: beiseiteschieben. */
  private push(): void {
    const s = this.s,
      p = s.player,
      f = p.forward(),
      l = Math.hypot(f[0], f[2]) || 1,
      c = this.pushable,
      hunted = s.foes.some((E) => E.dangerous || E.state === 'SEARCH');
    if (!c) return;
    const q = c.persona!,
      A = this.agents.find((a) => a.c === c);
    if (s.talk && s.talk.id === c.id) s.endTalk('left');
    if (A) {
      // Einen Ermittler schubst man nicht weg: Er greift zu, wenn er kann
      if (['down', 'rise'].includes(A.st)) return;
      this.susp.add('shove', this.time);
      A.p.knows = true;
    } else {
      const seen = isState(q.duty) || s.civ.list.some((k) => k !== c && !!k.persona && isState(k.persona.duty) && this.sees(k));
      // Wer sich beschwert, wird gehoert; Aengstliche und Hilfsbereite schweigen, wenn niemand zusieht
      if (seen || q.duty === 'citizen') this.susp.add('shove', this.time);
      if (isState(q.duty) || this.r() < 0.4) q.knows = true;
      q.last = this.sight();
      if (isState(q.duty)) q.saw.push({ deed: 'shove', at: this.sight() });
    }
    // Seite: dorthin, wo Platz ist, bei Gleichstand nach rechts
    const nx = -f[2] / l,
      nz = f[0] / l,
      col = s.level.b.col,
      free = (k: number): number => [0.5, 0.9, 1.2].filter((u) => col.clear(c.x + nx * u * k, c.z + nz * u * k, 0.24, c.y, 1.6).ok).length,
      k = free(1) >= free(-1) ? 1 : -1;
    this.shove = { c, t: 0, dur: hunted && !A ? CLASH.shove : SHOVE, sx: nx * k, sz: nz * k };
    c.ctl = true;
    c.act = 'stagger';
    c.actT = 0;
    this.emit('shove', c);
  }
  private stagger(dt: number): void {
    const S = this.shove!,
      c = S.c,
      col = this.s.level.b.col,
      v = S.t < Math.min(0.55, S.dur) ? (S.dur < SHOVE ? 3.4 : 2.4) : 0,
      was = S.t - dt;
    c.actT += dt;
    const q = col.resolve(c.x + S.sx * v * dt, c.z + S.sz * v * dt, 0.24, c.y);
    // Kein Platz zur Seite: dann weicht er nach hinten aus
    if (v && Math.hypot(q.x - c.x, q.z - c.z) < v * dt * 0.3) {
      const p = this.s.player,
        d = Math.hypot(c.x - p.x, c.z - p.z) || 1,
        w = col.resolve(c.x + ((c.x - p.x) / d) * v * dt, c.z + ((c.z - p.z) / d) * v * dt, 0.24, c.y);
      c.x = w.x;
      c.z = w.z;
    } else {
      c.x = q.x;
      c.z = q.z;
    }
    const cry = Math.min(0.4, S.dur * 0.8);
    if (was < cry && S.t >= cry) {
      const o = c.persona!.voice;
      this.s.speak(
        o === 'kgb' ? 'KGB_40' : o === 'informant' ? 'INF_25' : o === 'informantin' ? 'INW_25' : o === 'frau' ? 'FRA_09' : 'BUE_09',
        'civ',
        c,
      );
    }
    if (S.t < S.dur) return;
    const A = this.agents.find((a) => a.c === c);
    c.act = 'none';
    if (A) {
      A.st = 'reach';
      A.t = 0;
      c.act = 'reach';
      c.actT = 0;
    } else if (S.dur < SHOVE) {
      // In der Eile bleibt er taumelnd zurueck, manchmal am Boden
      const p = this.s.player,
        d = Math.hypot(c.x - p.x, c.z - p.z) || 1;
      this.s.folk.tumble(c, (c.x - p.x) / d, (c.z - p.z) / d, this.r() < 0.35);
    } else {
      c.ctl = false;
      c.t = 1.5;
      c.path = [];
    }
  }
  // ------------------------------------------------ Gespraeche auf der Strasse
  /** Punkt vor dem Spieler, seitlich versetzt: niemand stellt sich ihm mitten in den Lauf. */
  ahead(d: number, side = 1): P3 {
    const p = this.s.player,
      v = Math.hypot(p.vx, p.vz),
      a = v > 0.6 ? Math.atan2(p.vx, p.vz) : p.yaw + Math.PI;
    return { x: p.x + Math.sin(a) * d + Math.cos(a) * side * 1.1, y: p.y, z: p.z + Math.cos(a) * d - Math.sin(a) * side * 1.1 };
  }
  /** Geeignete Spielzeit fuer Begegnungen: keine Gefahr, kein anderes Ereignis, nicht in einer fremden Wohnung */
  quietNow(): boolean {
    const s = this.s;
    return (
      !s.talk &&
      !this.pinned &&
      !s.danger &&
      s.hidden < 0 &&
      !s.leap &&
      s.daze <= 0 &&
      !s.goal?.riding &&
      s.state === 'playing' &&
      !s.homes.busy &&
      !s.arbiter.now &&
      !s.runner &&
      !this.agents.some((a) => a.called)
    );
  }
  /** Eroeffnet eine neue Gespraechssituation; false, wenn diese Person nichts Passendes zu fragen hat. */
  converse(c: Civilian, block: Job | null = null, force?: string, n = 1): boolean {
    const s = this.s,
      q = c.persona;
    if (!q || s.talk) return false;
    // Wer von Mischas Tod weiss, fragt danach; alle anderen wissen von nichts
    if (!force && !block && s.friend.dead && q.heard && (q.voice === 'frau' || q.voice === 'informantin') && !q.asked.includes('NEU_10'))
      force = 'NEU_10';
    const a = force
      ? ask(force)
      : (pick(
          this.talks,
          q.voice,
          this.sceneOf(q.id),
          block ? [] : q.asked,
          this.r,
          !!block,
          this.claims,
          q.type,
          block ? [] : this.past,
          this.old,
        ) ??
        // Alles schon gefragt: nach einer Weile darf sich etwas wiederholen, aber nicht das eben Gehoerte
        (block || n > 1
          ? null
          : pick(this.talks, q.voice, this.sceneOf(q.id), q.asked.slice(-3), this.r, false, this.claims, q.type, this.past.slice(-5))));
    if (!a) return false;
    if (!block) {
      s.civ.start(c, 'chat');
      q.asked.push(a.id);
      if (n === 1) this.past.push(a.id);
    }
    if (n === 1) {
      q.met++;
      this.tally.talks++;
    }
    this.openAsk = { c, p: q, q: a, block, n };
    const O = options(a, this.claims, q.id, false, this.papers, this.r);
    s.openTalk({
      who: 'ask',
      id: c.id,
      line: a.id,
      a: null,
      b: null,
      opts: O,
      dur: answerTime(
        a.id,
        O.map((o) => o.t),
        s.o.difficulty ?? 'normal',
      ),
    });
    return true;
  }
  private answerStreet(i: number, how?: 'left' | 'danger'): void {
    const O = this.openAsk!,
      { c, p: q } = O,
      s = this.s,
      o = i >= 0 ? this.lastOpts[i] : null,
      state = isState(q.duty),
      w = q.voice;
    this.openAsk = null;
    if (O.haste) {
      s.folk.hastened(c, !!o && !o.tone);
      return;
    }
    if (how === 'danger') {
      this.chain.gefahr++;
      return;
    }
    if (o) this.chain.beantwortet++;
    else this.chain.abgelehnt++;
    const agent = this.agents.find((a) => a.c === c);
    const v = o ? judge(o, this.claims, q.id, false, this.scene) : how === 'left' ? 'leave' : 'silent';
    if (o && v !== 'leave') {
      this.claims.say(o, q.id, false, this.time);
      this.overheard(c, o);
    }
    if (o?.show) this.usePaper(o.show);
    this.emit('answer', c, v === 'good' ? 1 : v === 'silent' ? 0 : -1);
    if (state) {
      if (v === 'good') this.susp.add('credible', this.time);
      else if (v === 'odd') this.susp.add('odd', this.time);
      else if (v === 'contradiction') {
        this.susp.add('contradiction', this.time);
        q.saw.push({ deed: 'contradiction', at: this.sight() });
      } else if (v === 'leave') this.susp.add('abrupt', this.time);
    }
    if (v === 'contradiction') this.fault(`street${q.id}:${O.q.id}`);
    if (O.block) {
      if (v === 'good') this.stepAside(O.block);
      return;
    }
    if (agent) {
      // Der freundliche Haendler war keiner: Passt die Antwort nicht, zieht er seinen Ausweis
      if (v === 'contradiction' || v === 'odd') {
        agent.st = 'show';
        agent.t = 0;
        c.act = 'id';
        c.actT = 0;
        s.speak('KGB_60', 'civ', c);
      } else s.speak(w === 'informantin' ? 'INW_20' : 'INF_20', 'civ', c);
      return;
    }
    if (how === 'left') return;
    // Kommt noch eine Frage? Dann steht das Ergebnis erst danach fest
    if (v !== 'leave' && s.folk.more(c, O.n, v, o?.then)) return;
    if (s.folk.settle(c, v, O.q)) return;
    // Die Reaktion klingt bei allen gleich beilaeufig; nur ein Widerspruch wird ausgesprochen
    if (v !== 'leave') {
      const hint = v === 'good' && q.duty === 'helpful' && !o?.re ? s.honest(c) : null;
      s.tellCiv(c, hint ?? this.retort(c, v, o));
    }
  }
  /** In Prag wird Tschechisch gesprochen: dort fragt nur, wer eine eigene Fassung hat. */
  private get talks(): readonly Ask[] {
    if (this.s.num !== 16) return STREETS;
    return (this.czech ??= STREETS.filter((a) => !!line(a.id).cs));
  }
  private czech: Ask[] | null = null;
  /** Wer daneben steht, hoert mit. Darauf kann er spaeter zurueckkommen, und nur deshalb weiss er davon. */
  private overheard(c: Civilian, o: Opt): void {
    if (!o.say) return;
    for (const k of this.s.civ.list) {
      const q = k.persona;
      if (!q || k === c || k.flee || Math.abs(k.y - c.y) > 2 || Math.hypot(k.x - c.x, k.z - c.z) > 9) continue;
      if (this.s.level.b.col.los(c.x, c.y + 1.5, c.z, k.x, k.y + 1.5, k.z)) this.claims.say(o, q.id, false, this.time);
    }
  }
  /** Der Spieler spricht jemanden an, der im Weg steht. */
  plead(c: Civilian): boolean {
    const j = this.jobs.find((k) => k.k === 'block' && k.c === c && k.st === 'do');
    if (!j) return false;
    this.tally.free++;
    return this.converse(c, j);
  }
  // ------------------------------------------------ Mischa
  private warn(dt: number): void {
    const s = this.s,
      F = s.friend;
    this.misha -= dt;
    if (this.misha > 0 || !F.following || F.dist(s.player) > 8 || s.talk?.who === 'friend' || s.danger) return;
    const near = s.civ.list.find(
        (c) =>
          !!c.persona &&
          isState(c.persona.duty) &&
          Math.hypot(c.x - F.x, c.z - F.z) < 13 &&
          s.level.b.col.los(F.x, F.y + 1.5, F.z, c.x, c.y + 1.4, c.z),
      ),
      A = this.agents.find((a) => (a.st === 'approach' || a.st === 'seek') && Math.hypot(a.c.x - F.x, a.c.z - F.z) < 16);
    let id = '';
    if (A) id = !this.claims.list.length ? 'KMI_05' : 'KMI_07';
    else if (s.talk?.who === 'ask' && near?.id === s.talk.id && s.talk.t > 2) id = 'KMI_04';
    else if (s.volga?.near(F.x, F.z, 26)) id = 'KMI_03';
    else if (near && !s.talk) id = near.persona!.eyed > 3 || womanly(near.kind) ? 'KMI_02' : 'KMI_01';
    if (!id) return;
    this.misha = 48;
    s.speak(id, 'friend', F);
  }
  /** Spieltest-Szenen: sofort, statt auf die Regie zu warten. */
  hurry(o: { control?: boolean; block?: boolean; talk?: boolean; job?: boolean } = {}): void {
    if (o.control) this.nextControl = 0;
    if (o.block) this.nextBlock = 0;
    if (o.talk) this.s.folk.hurry();
    if (o.job) this.nextJob = 0;
  }
}
/** Der Informant bleibt an der Spur stehen und zeigt darauf. */
function s2(s: GameSession, c: Civilian, t: { x: number; z: number }): void {
  s.civ.start(c, 'point');
  c.at = { x: t.x, z: t.z };
}
