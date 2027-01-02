import { isExtra } from '../levels/order';
import { angDiff, clamp, damp, rng, type Rng } from '../engine/math';
import type { Militia } from '../enemies/militia';
import { answerTime } from './talk';
import type { Agent, Bureau, Passage } from './bureau';
import { isState, womanly, type Persona } from './cast';
import type { Civilian } from './civilians';
import type { Difficulty } from './difficulty';
import type { GameSession } from './session';
import { ask, options } from '../story/ask';
import { TEMPER, type Stance } from '../story/street';

/** Die Bevoelkerung (0.16): alle Stellwerte fuer Begegnungen und Verfolgungen an einer Stelle. */
export const FOLK = {
  /** Erste aktive Begegnung nach so vielen Sekunden geeigneter Spielzeit */ first: { main: [10, 25], extra: [8, 20] } as Span,
  /** Abstand zwischen zwei Begegnungen, von Beginn zu Beginn */ every: { main: [21, 36], extra: [17, 29] } as Span,
  /** Nach einem gescheiterten Versuch gleich den naechsten suchen */ retry: 1.5,
  /** So lange vor dem Termin geht jemand los, damit er rechtzeitig da ist */ lead: 8,
  /** Suchradius in Metern: am Anfang und wenn lange niemand kam */ reach: [24, 52] as [number, number],
  /** Dieselbe Person laesst ihn so lange in Ruhe */ again: 80,
  /** Hoechstens so viele Fragen hintereinander */ questions: 3,
  /** Pause nach einem Gespraech, das der Spieler selbst begonnen hat */ rest: 12,
  /** Anteil der Begegnungen, die ein Zuruf oder Hinweis sind statt einer Frage */ tips: 0.2,
  /** So viele Kontrollgriffe eines Buergers sind in einer Nacht hoechstens moeglich */ grabs: 3,
};
type Span = Record<'main' | 'extra', [number, number]>;
export const CLASH = {
  /** Erste Gelegenheit nach so vielen Sekunden Jagd */ first: [4, 8] as [number, number],
  /** Wahrscheinlichkeit je geeigneter Gelegenheit */ chance: { main: 0.35, extra: 0.45 },
  /** Kurze Frage im Vorbeilaufen: haelt niemanden fest und hat deshalb ihre eigene, kuerzere Pause */ haste: {
    chance: 0.5,
    every: [11, 19] as [number, number],
  },
  /** Danach ist fuer alle Ruhe */ cooldown: { main: [18, 30], extra: [15, 25] } as Span,
  /** Zeit zum Kontern in Sekunden */ window: { easy: 1, normal: 0.85, hard: 0.7 } as Record<Difficulty, number>,
  /** Echte Reichweite von Bein und Arm */ range: 1.3,
  /** Sturz bis zur vollen Kontrolle */ fall: 1.6,
  /** So lange muss die Miliz noch brauchen, damit es fair bleibt: Sturz, Griff, kurze Frage, Versperren */ eta: {
    trip: 2.6,
    grab: 4.6,
    haste: 2.2,
    block: 1.9,
  },
  /** Verzoegerung beim Wegschubsen */ shove: 0.35,
  /** Wie schnell er auf den Schnittpunkt zulaeuft */ run: 3.7,
};
interface P3 {
  x: number;
  y: number;
  z: number;
}
export interface FolkStats {
  /** wirksame Begegnungen: Gespraeche, Hinweise, Zurufe */ active: number;
  asked: number;
  /** davon Nachfragen derselben Person */ questions: number;
  tips: number;
  failed: number;
  /** geeignete Spielzeit bis zur ersten, in Sekunden */ first: number;
  /** geeignete Spielzeit insgesamt */ calm: number;
  trips: number;
  countered: number;
  dodged: number;
  fallen: number;
  grabs: number;
  blocks: number;
  haste: number;
  pointed: number;
  allies: number;
  moods: number;
}
/** Laufender Angriff eines Buergers: anlaufen, ausholen, treffen oder abprallen */
export interface Clash {
  c: Civilian;
  k: 'trip' | 'grab';
  st: 'run' | 'wind';
  t: number;
  win: number;
  re: number;
  to: P3;
}
export type Style = 'ask' | 'tap' | 'front' | 'along';
/** Was bei jemandem gerade noch nachkommt: eine Frage oder das Ergebnis */
interface Next {
  c: Civilian;
  id: string | null;
  at: number;
  n: number;
}
export const MOODS = [
  'heads',
  'doorway',
  'follow',
  'hush',
  'whisper',
  'slam',
  'curtain',
  'growl',
  'silence',
  'pockets',
  'again',
  'window',
] as const;
export type Mood = (typeof MOODS)[number];

export class Folk {
  readonly stats: FolkStats = {
    active: 0,
    asked: 0,
    questions: 0,
    tips: 0,
    failed: 0,
    first: -1,
    calm: 0,
    trips: 0,
    countered: 0,
    dodged: 0,
    fallen: 0,
    grabs: 0,
    blocks: 0,
    haste: 0,
    pointed: 0,
    allies: 0,
    moods: 0,
  };
  /** Laufender Angriff mit Konterfenster */ clash: Clash | null = null;
  /** Der Spieler liegt: Sekunden seit dem Sturz, Seite */ fall: { t: number; side: number } | null = null;
  readonly r: Rng;
  private readonly extra: boolean;
  private due: number;
  private pause = 0;
  private readonly met = new Map<number, number>();
  private next: Next | null = null;
  // Verfolgung
  private chaseT = 0;
  private first = 5;
  private cool = 0;
  private look = 0;
  private cry = 0;
  private readonly stances = new Map<number, { s: Stance; until: number }>();
  private readonly grudge: { c: Civilian; at: number }[] = [];
  private readonly lying: { c: Civilian; t: number }[] = [];
  private slow = 0;
  // Stimmung
  private mood = 14;
  private last: Mood[] = [];
  private pair: { a: Civilian; b: Civilian; t: number; hushed: boolean; whisper: boolean } | null = null;
  constructor(
    private s: GameSession,
    private b: Bureau,
    seed: number,
  ) {
    this.r = rng(seed ^ 0x7e0b);
    this.extra = isExtra(s.num);
    this.due = this.span(FOLK.first);
  }
  /** Ein Knall: Wer nah steht, laeuft weg; wer weiter steht, sieht hin. Wer fuer den Staat arbeitet, merkt sich, wer da gerade war. */
  startle(x: number, y: number, z: number): void {
    for (const c of this.s.civ.list) {
      const d = Math.hypot(c.x - x, c.z - z);
      if (d > 20 || Math.abs(c.y - y) > 5 || c.ctl || c.role === 'shade' || c.role === 'agent') continue;
      c.glance = 2.6;
      if (c.act !== 'none') continue;
      if (d < 8 && this.r() < 0.7) this.s.civ.start(c, 'away');
      else c.yaw = Math.atan2(x - c.x, z - c.z);
    }
  }
  private span(q: Span): number {
    const [a, b] = q[this.extra ? 'extra' : 'main'];
    return a + this.r() * (b - a);
  }
  private get time(): number {
    return this.s.time;
  }
  /** Diese Person ist noch nicht fertig: Gleich kommt eine Nachfrage. */
  pending(c: Civilian): boolean {
    return this.next?.c === c;
  }
  /** Eine wirksame Begegnung hat stattgefunden, gleich durch wen. */
  mark(k: 'asked' | 'tips' | null): void {
    const S = this.stats;
    S.active++;
    if (k) S[k]++;
    if (S.first < 0) S.first = S.calm;
    this.due = S.calm + this.span(FOLK.every) * (this.s.friend.dead ? 0.85 : 1);
  }
  /** Ein selbst begonnenes Gespraech: kurze Ruhe, aber keine lange Sperre */
  own(): void {
    this.due = Math.max(this.due, this.stats.calm + FOLK.rest);
  }
  // ------------------------------------------------ Ablauf
  update(dt: number, over: boolean): void {
    const s = this.s,
      quiet = this.b.quietNow();
    if (quiet) this.stats.calm += dt;
    this.cool = Math.max(0, this.cool - dt);
    this.cry = Math.max(0, this.cry - dt);
    this.slow = Math.max(0, this.slow - dt);
    this.aftermath(dt);
    this.nextQuestion();
    this.beside(dt);
    if (this.clash) this.strike(dt);
    const hunt = s.foes.some((E) => E.state === 'CHASE');
    this.chaseT = hunt ? this.chaseT + dt : s.foes.some((E) => E.state === 'SEARCH' || E.state === 'STUNNED') ? this.chaseT : 0;
    if (this.chaseT <= 0) this.first = CLASH.first[0] + this.r() * (CLASH.first[1] - CLASH.first[0]);
    if (this.chaseT > 0) this.hunted(dt);
    if (over || s.o.quiet) return;
    if (quiet) {
      if (s.talk || this.next) this.pause = 0;
      else if (this.stats.calm > this.due - FOLK.lead && (this.pause -= dt) <= 0) this.seek();
      this.moods(dt);
    }
    if (this.pair) this.gossip(dt);
  }
  // ------------------------------------------------ Aktive Begegnungen
  /** Wie ueberfaellig ist die naechste? 0 = eben faellig, 1 = lange niemand */
  private get late(): number {
    return clamp((this.stats.calm - this.due) / 14, 0, 1);
  }
  private fresh(c: Civilian): boolean {
    return this.time - (this.met.get(c.persona?.id ?? -1) ?? -999) > FOLK.again;
  }
  /** In dieser Suche schon versucht */ private readonly asked = new Set<number>();
  private strangers = 0;
  private seek(): void {
    const s = this.s,
      p = s.player,
      b = this.b;
    if (b.jobs.some((j) => j.k === 'greet')) return;
    const R = FOLK.reach[0] + (FOLK.reach[1] - FOLK.reach[0]) * this.late,
      v = Math.hypot(p.vx, p.vz),
      L = s.civ.list
        .filter(
          (c) =>
            c.persona &&
            !c.ctl &&
            c.act === 'none' &&
            !c.flee &&
            !c.leaving &&
            (c.role === 'resident' || (c.role === 'crowd' && c.delay <= 0)) &&
            Math.abs(c.y - p.y) < 8 &&
            this.fresh(c),
        )
        .map((c) => {
          const d = Math.hypot(c.x - p.x, c.z - p.z),
            ahead = v > 0.6 ? ((c.x - p.x) * p.vx + (c.z - p.z) * p.vz) / Math.max(d * v, 0.1) : 0;
          return { c, d, w: d - ahead * 7 - (c.persona!.curious ? 5 : 0) - (b.sees(c, 26) ? 7 : 0) + c.persona!.met * 6 };
        })
        .filter((q) => q.d < R && q.d > 2)
        .sort((a, q) => a.w - q.w);
    // Eine Wegsuche je Schritt: Vier Versuche und fuenf Fremde auf einmal waeren als Ruckler zu sehen
    const next = L.find(({ c }) => !this.asked.has(c.id));
    if (next && this.asked.size < 4) {
      this.asked.add(next.c.id);
      if (this.approach(next.c)) this.asked.clear();
      return;
    }
    // Niemand in der Naehe: Jemand kommt des Weges, ausser Sicht und mit einem wirklichen Fussweg
    const c = s.civ.visitor({ x: p.x, y: p.y, z: p.z, eye: p.eye }, s.enemy, (x, y, z) => s.inView(x, y, z), 30 + 26 * this.late);
    if (c && this.approach(c)) {
      this.asked.clear();
      this.strangers = 0;
      return;
    }
    if (++this.strangers < 5) return;
    this.asked.clear();
    this.strangers = 0;
    this.pause = FOLK.retry;
  }
  /** Er geht los. Gezaehlt wird erst, wenn er den Spieler wirklich erreicht. */
  approach(c: Civilian): boolean {
    if (!c.persona) return false;
    const s = this.s,
      p = s.player;
    if (!s.civ.send(c, p, true)) return false;
    let l = 0;
    for (let i = 1; i < c.path.length; i++) l += Math.hypot(c.path[i].x - c.path[i - 1].x, c.path[i].z - c.path[i - 1].z);
    if (l > 62) {
      c.path = [];
      return false;
    }
    const T = c.persona!.type,
      u = this.r(),
      style: Style =
        T === 'soldier' || T === 'suspicious' || T === 'janitor' || T === 'conductor'
          ? u < 0.45
            ? 'front'
            : u < 0.75
              ? 'tap'
              : 'ask'
          : u < 0.4
            ? 'along'
            : u < 0.52
              ? 'tap'
              : 'ask';
    this.b.start({ k: 'greet', c, p: c.persona!, st: 'go', t: 0, at: { x: p.x, y: p.y, z: p.z }, re: 0, style });
    s.civ.send(c, p, true);
    return true;
  }
  private rush = 0;
  private told = false;
  /** Der Weg zum Spieler. Ein kurzer Sprint schreckt nicht ab; wer davonlaeuft, hat sich entzogen, und bald versucht es ein anderer. */
  walk(j: { c: Civilian; t: number; re: number; hailed?: boolean; style?: Style; lost?: number; near?: number }, dt: number): 'go' | 'end' {
    const s = this.s,
      b = this.b,
      c = j.c,
      p = s.player,
      d = Math.hypot(c.x - p.x, c.z - p.z);
    this.rush = p.sprinting ? this.rush + dt : Math.max(0, this.rush - dt * 2);
    const far = d > 58 || (this.rush > 4 && d > 9) || (j.lost ?? 0) > 3;
    if (!b.quietNow() || far || j.t > 18) {
      if (s.danger) b.chain.gefahr++;
      else b.chain.zuWeit++;
      this.rush = 0;
      this.stats.failed++;
      // Kein verbrauchter Versuch: Gleich wird ein anderer gesucht
      this.pause = s.danger ? 4 : FOLK.retry;
      if (!s.danger) this.met.set(c.persona!.id, this.time - FOLK.again + 25);
      return 'end';
    }
    if (!j.hailed && d < 12 && b.sees(c, 14)) {
      j.hailed = true;
      c.gesture = 'nod';
      b.hail(c);
    }
    // Er geht schon neben ihm her: Dann genuegt freie Sicht, den Kopf wendet er ihm beim Reden zu
    const by = d < 2.9 && Math.abs(c.y - p.y) < 1.4 && s.level.b.col.los(c.x, c.y + 1.6, c.z, p.x, p.eye - 0.2, p.z);
    j.near = by ? (j.near ?? 0) + dt : 0;
    const reach = j.style === 'tap' ? 1.25 : 2.6;
    if (d < reach && Math.abs(c.y - p.y) < 1.4 && (b.sees(c, 6) || j.near > 0.4 || j.style === 'tap')) {
      this.met.set(c.persona!.id, this.time);
      if (j.style === 'tap' && Math.abs(angDiff(p.yaw + Math.PI, Math.atan2(c.x - p.x, c.z - p.z))) > 1.2) b.tap(c);
      // Nie zwei blosse Zurufe nacheinander: Der Naechste stellt eine Frage. Nur der erste Kontakt einer Nacht ist immer harmlos
      const tip = !this.told && (this.r() < FOLK.tips || !s.surveil.begun) ? this.tip(c) : false;
      this.told = !!tip;
      if (tip) return 'end';
      b.end2(c);
      if (b.converse(c)) {
        b.chain.erreicht++;
        b.chain.gefragt++;
        s.tally.talks++;
        this.mark('asked');
      } else if (this.tip(c)) return 'end';
      else {
        b.chain.ohneFrage++;
        this.pause = FOLK.retry;
      }
      return 'end';
    }
    if (j.re <= 0) {
      j.re = 0.5;
      const side = c.persona!.id % 2 ? 1 : -1;
      // Der Punkt vor ihm liegt am Hang oder hinter einem Gelaender? Dann geradewegs zu ihm. Geht auch das nicht, sucht gleich ein anderer
      const ok =
        (d > 3.4 && s.civ.send(c, b.ahead(Math.min(7, 1.2 + p.speed * 1.3), j.style === 'front' ? 0 : side), true)) ||
        s.civ.send(c, p, true);
      j.lost = ok ? 0 : (j.lost ?? 0) + 1;
    }
    // Wer ihm hinterhergeht, muss schneller sein als er, sonst holt er ihn nie ein; nach ein paar Sekunden beeilt er sich
    const hurry = p.speed > 1.5 && d > 1 ? p.speed + clamp((j.t - 4) * 0.15, 0.25, 1.1) : 0;
    if (d > reach * 0.8) s.civ.lead(c, dt, Math.min(4, Math.max(hurry, 1.65 + p.speed * 0.5 + (d > 14 ? 0.4 : 0))));
    else b.face(c, p.x, p.z, dt, 6);
    return 'go';
  }
  /** Beim Reden geht er mit, wenn der Spieler weitergeht: Niemand muss stehen bleiben. */
  private beside(dt: number): void {
    const s = this.s,
      T = s.talk,
      p = s.player;
    if (T ? T.who !== 'ask' : !this.next) return;
    const c = T ? s.civ.list.find((q) => q.id === T.id) : this.next!.c;
    if (!c || c.act !== 'chat' || c.role === 'agent') return;
    const d = Math.hypot(c.x - p.x, c.z - p.z);
    if (d < 2 || d > (T?.haste ? 13 : 6.4) || (p.speed < 0.3 && d < 3.2)) return;
    const a = Math.atan2(p.x - c.x, p.z - c.z);
    s.civ.walk(c, { x: c.x + Math.sin(a) * 2, y: c.y, z: c.z + Math.cos(a) * 2 }, Math.min(3, Math.max(1.2, p.speed * 0.95)), dt);
  }
  // ------------------------------------------------ Mehrere Fragen
  /** Nach einer Antwort: Kommt noch etwas? Liefert true, wenn die Person weiterfragt. */
  more(c: Civilian, n: number, verdict: 'good' | 'odd' | 'contradiction' | 'silent', then?: string): boolean {
    const q = c.persona!,
      P = q.type ? TEMPER[q.type].probe : 0.3;
    if (n >= FOLK.questions || !this.s.civ.list.includes(c)) return false;
    if (then) {
      this.next = { c, id: then, at: this.time + 1.5, n: n + 1 };
      return true;
    }
    const w = verdict === 'good' ? P * (this.extra ? 0.62 : 0.42) : verdict === 'silent' ? P * 0.6 : P;
    if (this.r() >= w) return false;
    this.next = { c, id: null, at: this.time + 1.9, n: n + 1 };
    return true;
  }
  private nextQuestion(): void {
    const N = this.next,
      s = this.s;
    if (!N) return;
    const p = s.player,
      gone = !s.civ.list.includes(N.c) || N.c.flee || Math.hypot(N.c.x - p.x, N.c.z - p.z) > 6.5 || s.danger || s.hidden >= 0;
    if (!gone && this.time < N.at) return;
    this.next = null;
    if (gone || s.talk || !this.b.converse(N.c, null, N.id ?? undefined, N.n)) {
      if (s.civ.list.includes(N.c)) s.letGo(N.c);
      return;
    }
    this.stats.questions++;
  }
  /** Spieltest-Szenen: sofort, statt auf die Regie zu warten. */
  hurry(): void {
    this.due = 0;
    this.pause = 0;
  }
  private held = 0;
  /**
   * Das Ergebnis eines Gespraechs. Gute Antworten bleiben nie zufaellig strafbar; bei schlechten entscheidet das Wesen des Menschen,
   * ob er zupackt, zeigt, hinterhergeht oder es auf sich beruhen laesst. Liefert true, wenn damit alles gesagt ist.
   */
  settle(c: Civilian, v: 'good' | 'odd' | 'contradiction' | 'silent' | 'leave', a: { help?: true }): boolean {
    const s = this.s,
      q = c.persona!,
      state = isState(q.duty),
      M = q.type ? TEMPER[q.type] : null,
      u = this.r();
    if (v === 'leave' || !M) return false;
    if (v === 'good') {
      const E = s.enemy;
      if (state) {
        if (u > 0.16 || !E.visible || E.dist(s.player) < 18 || E.dist(s.player) > 60) return false;
        this.call(c, womanly(c.kind) ? 'LEB_53' : 'LEB_52', E);
        return true;
      }
      if (!a.help && u > (q.duty === 'helpful' || q.type === 'kind' ? 0.6 : 0.14)) return false;
      const known = s.honest(c),
        H = this.shelter(c);
      if (known && (!H || this.r() < 0.5)) s.tellCiv(c, known);
      else if (H) this.call(c, womanly(c.kind) ? 'LEB_51' : 'LEB_50', H);
      else return false;
      return true;
    }
    const bad = v === 'contradiction' ? 1 : v === 'odd' ? 0.55 : 0.35;
    if (u < M.grab * bad * (this.extra ? 0.9 : 0.7) && this.held < FOLK.grabs && s.arbiter.can('grab')) {
      this.held++;
      this.stats.grabs++;
      this.b.hold(c);
      s.speak(womanly(c.kind) ? 'JGD_22' : 'JGD_21', 'civ', c);
      return true;
    }
    if (v === 'contradiction' && (state || M.chase.help >= 25) && this.r() < 0.55) {
      // Er ruft um Hilfe: die Miliz, wenn sie ihn hoert, sonst einen Ermittler
      s.letGo(c);
      this.pointAt(c);
      this.b.alarm();
      return true;
    }
    if (this.r() < 0.45) s.later(3, () => s.civ.list.includes(c) && !c.ctl && c.act === 'none' && this.b.shadow(c));
    return false;
  }
  // ------------------------------------------------ Hinweise ohne Frage
  /** Ein Zuruf im Vorbeigehen. Hinweise stimmen, ausser ein Informant schickt ihn mit Absicht falsch. */
  tip(c: Civilian): boolean {
    const s = this.s,
      q = c.persona!,
      w = womanly(c.kind),
      E = s.enemy,
      p = s.player,
      near = E.visible && E.dist(p) < 60,
      O: { w: number; f: () => boolean }[] = [];
    if (isState(q.duty)) {
      if (near && E.dist(p) > 16)
        O.push({
          w: 3,
          f: () => {
            this.call(c, w ? 'LEB_53' : 'LEB_52', E);
            return true;
          },
        });
      if (s.stage > 0 && !w) O.push({ w: 2, f: () => (this.call(c, 'LEB_57', null), true) });
    } else {
      const H = this.shelter(c);
      if (H && q.duty !== 'afraid')
        O.push({ w: q.type === 'kind' || q.duty === 'helpful' ? 4 : 1.2, f: () => (this.call(c, w ? 'LEB_51' : 'LEB_50', H), true) });
      if (near && E.dist(p) < 45 && !w) O.push({ w: 2.5, f: () => (this.call(c, 'LEB_54', E), true) });
      const known = s.honest(c);
      if (known) O.push({ w: q.duty === 'helpful' ? 4 : 1.5, f: () => (s.tellCiv(c, known), true) });
      if (q.knows && w) O.push({ w: 4, f: () => (this.call(c, 'LEB_58', null), true) });
      if (q.met > 0 && !w) O.push({ w: 2, f: () => (this.call(c, 'LEB_55', null), true) });
      if (w && q.duty === 'afraid') O.push({ w: 2, f: () => (this.call(c, 'LEB_56', null), true) });
    }
    let u = this.r() * O.reduce((a, o) => a + o.w, 0);
    for (const o of O)
      if ((u -= o.w) <= 0) {
        this.b.end2(c);
        o.f();
        q.met++;
        this.mark('tips');
        return true;
      }
    return false;
  }
  /** Er sagt es, zeigt gegebenenfalls hin und geht weiter. */
  private call(c: Civilian, id: string, at: { x: number; z: number } | null): void {
    this.s.tellCiv(c, id);
    if (at) {
      c.gesture = 'point';
      c.at = { x: at.x, z: at.z };
    }
  }
  /** Ein Versteck, das es in der Naehe wirklich gibt */
  private shelter(c: Civilian): P3 | null {
    const L = this.s.level.b.lockers
      .filter((l) => Math.hypot(l.x - c.x, l.z - c.z) < 32 && Math.abs(l.y - c.y) < 5)
      .sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z));
    return L[0] ?? null;
  }
  // ------------------------------------------------ Verfolgung
  /** Haltung dieses Menschen, solange gejagt wird: einmal gewuerfelt, dann bleibt er dabei. */
  stance(c: Civilian): Stance {
    const id = c.persona?.id ?? -1,
      had = this.stances.get(id);
    if (had && had.until > this.time) return had.s;
    const q = c.persona;
    let s: Stance = 'afraid';
    if (q && c.role !== 'agent') {
      const w = { ...(q.type ? TEMPER[q.type].chase : TEMPER.pensioner.chase) };
      if (q.duty === 'informant' || q.duty === 'covert') {
        w.help += 25;
        w.ally = 0;
        w.afraid = 0;
      } else if (q.duty === 'helpful') {
        w.ally += 14;
        w.fight *= 0.4;
      } else if (q.duty === 'afraid') {
        w.afraid += 45;
        w.fight *= 0.3;
      }
      if (this.extra) {
        w.block *= 1.3;
        w.fight *= 1.3;
      }
      const K = Object.keys(w) as Stance[];
      let u = this.r() * K.reduce((a, k) => a + w[k], 0);
      s = K[K.length - 1];
      for (const k of K)
        if ((u -= w[k]) <= 0) {
          s = k;
          break;
        }
    }
    this.stances.set(id, { s, until: this.time + 55 });
    return s;
  }
  /** Sekunden, bis die Miliz hier sein kann: wirklicher Fussweg durch ihr Tempo */
  eta(): number {
    const s = this.s,
      p = s.player;
    let best = 99;
    for (const E of s.foes) {
      if (!E.visible || E.state === 'DORMANT') continue;
      const d = E.dist(p),
        rest = E.state === 'STUNNED' ? Math.max(0, E.stunTime - E.t) : 0;
      if (d > 60) continue;
      const way = d < 4 ? d : s.level.nav.distance(E.x, E.y, E.z, p.x, p.y, p.z);
      best = Math.min(best, rest + (Number.isFinite(way) ? Math.max(d, way) : 60) / 4.1);
    }
    return best;
  }
  /** Geglaettete Laufrichtung: ein kurzer Haken aendert nicht, wohin er offenbar will */ private vx = 0;
  private vz = 0;
  private hunted(dt: number): void {
    const s = this.s,
      p = s.player;
    this.vx = damp(this.vx, p.vx, 2.2, dt);
    this.vz = damp(this.vz, p.vz, 2.2, dt);
    this.look -= dt;
    this.hasteT -= dt;
    if (this.look > 0) return;
    this.look = 0.25;
    this.shouts();
    if (
      this.clash ||
      this.fall ||
      s.hidden >= 0 ||
      s.leap ||
      s.talk ||
      this.b.pinned ||
      s.daze > 0 ||
      s.ghosting ||
      s.goal?.riding ||
      p.speed < 1.4 ||
      s.homes.busy
    )
      return;
    if (this.chaseT > 2.5 && this.hasteT <= 0 && this.calling()) return;
    if (this.chaseT < this.first || this.cool > 0) {
      // Schon vor der ersten Gelegenheit kommt jemand vom Laerm angelockt um die Ecke
      if (this.cool < 6) this.summon();
      return;
    }
    const C = this.reachable();
    if (!C.length) {
      this.summon();
      return;
    }
    // Eine Gelegenheit, ein Wurf: faellt er schlecht, kommt erst nach ein paar Sekunden die naechste
    if (this.r() > CLASH.chance[this.extra ? 'extra' : 'main'] * (s.exitOpen ? 0.7 : 1)) {
      this.cool = 3 + this.r() * 2;
      return;
    }
    const eta = this.eta();
    for (const q of C) if (this.commit(q.c, q.to, eta)) return;
    this.cool = 2;
  }
  private hasteT = 0;
  /** Jemand am Weg ruft ihm eine Frage zu. Er kann antworten oder einfach weiterlaufen. */
  private calling(): boolean {
    const s = this.s,
      p = s.player,
      v = Math.hypot(this.vx, this.vz) || 1;
    if (this.eta() <= CLASH.eta.haste) return false;
    const c = s.civ.list.find((q) => {
      if (!q.persona || q.ctl || q.flee || q.leaving || !['none', 'point'].includes(q.act) || (q.role !== 'resident' && q.role !== 'crowd'))
        return false;
      const dx = q.x - p.x,
        dz = q.z - p.z,
        d = Math.hypot(dx, dz);
      return (
        d > 3 &&
        d < 10.5 &&
        Math.abs(q.y - p.y) < 1.8 &&
        (dx * this.vx + dz * this.vz) / (d * v) > 0.1 &&
        !['ally', 'afraid'].includes(this.stance(q)) &&
        this.b.sees(q, 14)
      );
    });
    if (!c) return false;
    const [a, b] = CLASH.haste.every;
    this.hasteT = a + this.r() * (b - a);
    if (this.r() > CLASH.haste.chance) {
      this.hasteT = 4;
      return false;
    }
    return this.question(c);
  }
  private summonT = 0;
  /** Die Strasse vor ihm ist leer: Um die naechste Ecke steht jemand, der den Laerm gehoert hat. Nie im Bild, nie dicht vor ihm. */
  private summon(): void {
    const s = this.s,
      p = s.player,
      N = s.level.nav,
      v = Math.hypot(p.vx, p.vz);
    if (this.time < this.summonT || v < 1.4) return;
    this.summonT = this.time + 2;
    if (
      s.civ.list.filter(
        (c) => c.persona && c.role === 'resident' && ['fight', 'block'].includes(this.stance(c)) && Math.hypot(c.x - p.x, c.z - p.z) < 24,
      ).length > 1
    )
      return;
    for (let i = 0; i < 160; i++) {
      const k = Math.floor(this.r() * N.size),
        dx = N.x[k] - p.x,
        dz = N.z[k] - p.z,
        d = Math.hypot(dx, dz);
      if (d < 11 || d > 27 || N.zone[k] || N.door[k] >= 0 || N.tight[k] > 1.05 || s.level.sealed[k] || Math.abs(N.y[k] - p.y) > 1.5)
        continue;
      if ((dx * p.vx + dz * p.vz) / (d * v) < 0.15 || s.inView(N.x[k], N.y[k] + 1.2, N.z[k])) continue;
      if (s.foes.some((E) => E.visible && E.dist({ x: N.x[k], z: N.z[k] }) < 12)) continue;
      const c = s.civ.bystander(k);
      c.yaw = Math.atan2(-dx, -dz);
      c.pose = 'watch';
      c.t = 20;
      // Wer aus dem Haus kommt, weil er Laerm gehoert hat, will sich einmischen
      if (c.persona && c.persona.duty !== 'afraid' && c.persona.duty !== 'helpful')
        this.stances.set(c.persona.id, { s: this.r() < 0.6 ? 'fight' : 'block', until: this.time + 60 });
      return;
    }
  }
  /** Wer koennte dem Spieler den Weg abschneiden, bevor er vorbei ist? */
  private reachable(): { c: Civilian; to: P3; t: number }[] {
    const s = this.s,
      p = s.player,
      col = s.level.b.col,
      out: { c: Civilian; to: P3; t: number }[] = [];
    for (const c of s.civ.list) {
      if (!c.persona || c.ctl || c.flee || c.leaving || !['none', 'point'].includes(c.act) || (c.role !== 'resident' && c.role !== 'crowd'))
        continue;
      const st = this.stance(c);
      if (st !== 'fight' && st !== 'block' && !(st === 'help' && c.persona.id % 3 === 0)) continue;
      const d = Math.hypot(c.x - p.x, c.z - p.z);
      if (d < 4.5 || d > 21 || Math.abs(c.y - p.y) > 1.6) continue;
      if (this.time - (this.met.get(c.persona.id + 1000) ?? -99) < 60) continue;
      for (let t = 0.8; t < 4.2; t += 0.2) {
        const x = p.x + this.vx * t,
          z = p.z + this.vz * t;
        if (Math.hypot(x - c.x, z - c.z) > CLASH.run * (t - 0.2)) continue;
        // Von ihm zum Schnittpunkt muss der Weg frei sein; der Spieler laeuft notfalls noch um eine Ecke
        if (!col.los(c.x, c.y + 0.7, c.z, x, p.y + 0.7, z)) break;
        out.push({ c, to: { x, y: p.y, z }, t });
        break;
      }
    }
    return out.sort((a, b) => a.t - b.t).slice(0, 3);
  }
  private commit(c: Civilian, to: P3, eta: number): boolean {
    const st = this.stance(c),
      E = CLASH.eta,
      u = this.r();
    // Die kurze Frage haelt niemanden fest: Man kann weiterlaufen, deshalb darf sie auch knapp vor ihm kommen
    if (eta > E.haste && u < 0.3 && this.question(c)) return true;
    if ((st !== 'fight' || u > 0.8) && eta > E.block && this.b.obstruct2(c, true)) {
      this.stats.blocks++;
      this.rest(c);
      return true;
    }
    if (eta < E.trip) return false;
    const grab = eta > E.grab && this.r() < 0.35 && this.stats.grabs < FOLK.grabs * 2;
    this.clash = { c, k: grab ? 'grab' : 'trip', st: 'run', t: 0, win: 0, re: 0, to };
    c.ctl = true;
    c.act = 'none';
    c.path = [];
    this.stats[grab ? 'grabs' : 'trips']++;
    this.rest(c);
    if (this.cry <= 0) this.shout(c, womanly(c.kind) ? 'JGD_11' : 'JGD_10');
    return true;
  }
  private rest(c: Civilian): void {
    const [a, b] = CLASH.cooldown[this.extra ? 'extra' : 'main'];
    this.cool = a + this.r() * (b - a);
    this.met.set((c.persona?.id ?? 0) + 1000, this.time);
  }
  private shout(c: Civilian, id: string): void {
    this.s.speak(id, 'civ', c);
    this.cry = 4.5;
  }
  /** Nur fuer Spieltest-Szenen: sofort angreifen. */
  force(c: Civilian, k: Clash['k']): void {
    this.clash = { c, k, st: 'run', t: 0, win: 0, re: 0, to: { x: c.x, y: c.y, z: c.z } };
    c.ctl = true;
    c.act = 'none';
    this.stats[k === 'grab' ? 'grabs' : 'trips']++;
  }
  /** Anlaufen, ausholen, treffen. Alles geschieht mit wirklichen Wegen und Abstaenden. */
  private strike(dt: number): void {
    const X = this.clash!,
      s = this.s,
      c = X.c,
      p = s.player,
      d = Math.hypot(c.x - p.x, c.z - p.z),
      quit = (dodged: boolean): void => {
        this.clash = null;
        this.release(c, 1.4);
        if (dodged) this.stats.dodged++;
      };
    X.t += dt;
    if (!s.civ.list.includes(c) || c.flee || s.hidden >= 0 || s.state !== 'playing') {
      this.clash = null;
      if (s.civ.list.includes(c)) this.release(c, 1);
      return;
    }
    if (X.st === 'run') {
      if (X.t > 5 || d > 18 || s.talk || this.b.pinned || s.ghosting || Math.abs(c.y - p.y) > 1.6) {
        quit(X.t > 1.5);
        return;
      }
      X.re -= dt;
      if (X.re <= 0) {
        X.re = 0.2;
        const k = clamp(d / (CLASH.run + Math.max(0.5, p.speed)), 0.15, 1.3);
        X.to = { x: p.x + p.vx * k, y: p.y, z: p.z + p.vz * k };
      }
      s.civ.walk(c, X.to, CLASH.run, dt);
      const close = d / Math.max(1.2, p.speed);
      if (d < 3.3 && (d < 2.2 || close < 0.95)) {
        X.st = 'wind';
        X.t = 0;
        X.win = CLASH.window[s.difficulty];
        c.act = X.k === 'grab' ? 'reach' : 'trip';
        c.actT = 0;
        s.bus.emit('clash', { k: X.k, e: 'wind', x: c.x, y: c.y, z: c.z });
      }
      return;
    }
    // Er holt aus: Jetzt laesst er sich wegstossen
    c.actT += dt;
    this.b.face(c, p.x, p.z, dt, 9);
    if (d > 1.05) s.civ.walk(c, { x: p.x, y: p.y, z: p.z }, 2.2, dt);
    if (X.t < X.win) return;
    // Die Zeit ist um. Getroffen wird nur, wer wirklich in Reichweite ist; und nie, wenn die Miliz schon zugreifen koennte
    if (d > CLASH.range || this.eta() < CLASH.fall + 0.35) {
      s.bus.emit('clash', { k: X.k, e: 'miss', x: c.x, y: c.y, z: c.z });
      quit(true);
      return;
    }
    this.clash = null;
    if (X.k === 'grab') {
      s.speak(womanly(c.kind) ? 'JGD_22' : 'JGD_21', 'civ', c);
      this.b.hold(c);
      return;
    }
    this.stats.fallen++;
    this.fall = { t: 0, side: this.r() < 0.5 ? -1 : 1 };
    s.bus.emit('clash', { k: 'trip', e: 'hit', x: c.x, y: c.y, z: c.z });
    this.release(c, 2.5);
    s.later(0.7, () => s.civ.list.includes(c) && s.speak('JGD_20', 'civ', c));
  }
  /** Taste gedrueckt, waehrend er ausholt: weg mit ihm. */
  counter(): boolean {
    const X = this.clash,
      s = this.s;
    if (!X || X.st !== 'wind') return false;
    const c = X.c,
      p = s.player,
      d = Math.hypot(c.x - p.x, c.z - p.z) || 1;
    if (d > 3.4) return false;
    this.clash = null;
    this.stats.countered++;
    this.slow = 0.35;
    this.tumble(c, (c.x - p.x) / d, (c.z - p.z) / d, this.r() < 0.55);
    s.bus.emit('clash', { k: X.k, e: 'counter', x: c.x, y: c.y, z: c.z });
    this.s.speak(womanly(c.kind) ? 'JGD_17' : 'JGD_16', 'civ', c);
    this.b.shoved(c);
    return true;
  }
  /** Er taumelt oder faellt; Richtung vom Spieler weg, nie durch eine Wand. */
  tumble(c: Civilian, nx: number, nz: number, down: boolean): void {
    const col = this.s.level.b.col;
    for (const k of [1.3, 0.9, 0.5]) {
      if (!col.clear(c.x + nx * k, c.z + nz * k, 0.24, c.y, 1.6).ok) continue;
      this.push.push({ c, vx: (nx * k) / 0.45, vz: (nz * k) / 0.45, t: 0.45 });
      break;
    }
    c.ctl = true;
    c.act = down ? 'down' : 'stagger';
    c.actT = 0;
    this.lying.push({ c, t: down ? 3.4 : 0.9 });
    // Spaeter ist er wuetend: Er zeigt auf den Spieler oder ruft die Miliz
    if (this.r() < 0.6) this.grudge.push({ c, at: this.time + 4 + this.r() * 4 });
  }
  private readonly push: { c: Civilian; vx: number; vz: number; t: number }[] = [];
  private release(c: Civilian, t: number): void {
    Object.assign(c, { ctl: false, act: 'none', path: [], i: 0, t, pose: 'watch', gesture: undefined, at: null });
  }
  /** Alles, was nach einem Zusammenstoss noch ablaeuft */
  private aftermath(dt: number): void {
    const s = this.s,
      col = s.level.b.col;
    for (const q of [...this.push]) {
      const w = col.resolve(q.c.x + q.vx * dt, q.c.z + q.vz * dt, 0.24, q.c.y);
      q.c.x = w.x;
      q.c.z = w.z;
      if ((q.t -= dt) <= 0) this.push.splice(this.push.indexOf(q), 1);
    }
    for (const q of [...this.lying]) {
      q.c.actT += dt;
      q.c.speed = 0;
      q.t -= dt;
      if (q.t > 0) continue;
      this.lying.splice(this.lying.indexOf(q), 1);
      if (!s.civ.list.includes(q.c)) continue;
      if (q.c.act === 'down') {
        q.c.act = 'rise';
        q.c.actT = 0;
        this.lying.push({ c: q.c, t: 2.4 });
      } else this.release(q.c, 2);
    }
    for (const g of [...this.grudge]) {
      if (this.time < g.at) continue;
      this.grudge.splice(this.grudge.indexOf(g), 1);
      const c = g.c;
      if (!s.civ.list.includes(c) || c.ctl || c.flee || !this.b.sees(c, 26)) continue;
      this.pointAt(c);
    }
    if (this.fall) {
      this.fall.t += dt;
      if (this.fall.t >= CLASH.fall) {
        this.fall = null;
        s.bus.emit('clash', { k: 'trip', e: 'up', x: s.player.x, y: s.player.y, z: s.player.z });
      }
    }
  }
  /** Tempo nach einem Konter: ein kurzer Verlust, kein Halt */
  get drag(): number {
    return this.slow > 0 ? 0.55 : 1;
  }
  /** Er zeigt auf den Spieler und ruft. Wer in Hoerweite ist, erfaehrt den Ort, an dem er ihn gerade sieht. */
  private pointAt(c: Civilian): void {
    const s = this.s,
      p = s.player;
    s.civ.start(c, 'point');
    c.at = { x: p.x, z: p.z };
    c.yaw = Math.atan2(p.x - c.x, p.z - c.z);
    this.shout(c, womanly(c.kind) ? 'JGD_11' : 'JGD_10');
    this.stats.pointed++;
    for (const E of s.foes) if (E.visible && E.dist(c) < 42 && E.sinceSeen > 0.8) E.tell('witness', p.x, p.y, p.z);
  }
  /** Zeigen, rufen, irrefuehren: ohne Eingriff in die Steuerung */
  private shouts(): void {
    if (this.cry > 0 || this.s.hidden >= 0) return;
    const s = this.s,
      p = s.player,
      blind = s.foes.every((E) => !E.visible || E.sinceSeen > 1),
      near = s.foes.some((E) => E.visible && E.dist(p) < 48);
    if (!near) return;
    for (const c of s.civ.list) {
      if (!c.persona || c.ctl || c.flee || c.act !== 'none' || c.role === 'actor' || c.role === 'agent') continue;
      const d = Math.hypot(c.x - p.x, c.z - p.z);
      if (d > 26 || this.time - (this.met.get(c.persona.id + 2000) ?? -99) < 18) continue;
      const st = this.stance(c);
      if (st === 'ally') {
        const E = s.enemy;
        if (blind && E.visible && E.dist(c) < 17 && !s.inView(E.x, E.y + 1.5, E.z)) {
          // Er schickt die Miliz in die falsche Richtung
          const l = Math.hypot(c.x - p.x, c.z - p.z) || 1,
            k = s.level.nav.nearest(c.x + ((c.x - p.x) / l) * 20, c.y, c.z + ((c.z - p.z) / l) * 20, 6);
          if (k < 0) continue;
          const N = s.level.nav;
          this.met.set(c.persona.id + 2000, this.time);
          s.civ.start(c, 'point');
          c.at = { x: N.x[k], z: N.z[k] };
          this.shout(c, 'JGD_19');
          E.tell('witness', N.x[k], N.y[k], N.z[k]);
          this.stats.allies++;
          return;
        }
        const H = this.shelter(c);
        if (blind && H && d < 13 && this.b.sees(c, 15) && this.r() < 0.5) {
          this.met.set(c.persona.id + 2000, this.time);
          s.civ.start(c, 'point');
          c.at = { x: H.x, z: H.z };
          c.yaw = Math.atan2(H.x - c.x, H.z - c.z);
          this.shout(c, 'JGD_18');
          this.stats.allies++;
          return;
        }
        continue;
      }
      if (st !== 'help' && st !== 'fight' && st !== 'block') continue;
      if (this.r() > (blind ? 0.5 : 0.1) || !this.b.sees(c, 26)) continue;
      this.met.set(c.persona.id + 2000, this.time);
      this.pointAt(c);
      return;
    }
  }
  /** Eine kurze Frage im Laufen. Sie sperrt nichts; wer weiterrennt, bekommt nur einen Fingerzeig hinterher. */
  private question(c: Civilian): boolean {
    const s = this.s,
      b = this.b,
      A = ask(womanly(c.kind) ? 'JGD_15' : 'JGD_14'),
      q = c.persona!;
    if (Math.hypot(c.x - s.player.x, c.z - s.player.z) > 11) return false;
    const O = options(A, b.claims, q.id, false, [], this.r).slice(0, 3);
    b.openHaste(c, q, A);
    s.civ.start(c, 'chat');
    c.brave = true;
    c.gesture = undefined;
    s.openTalk({
      who: 'ask',
      id: c.id,
      line: A.id,
      a: null,
      b: null,
      opts: O,
      dur: Math.min(
        5.2,
        answerTime(
          A.id,
          O.map((o) => o.t),
          s.difficulty,
        ),
      ),
      haste: true,
    });
    this.stats.haste++;
    // Eine Frage ist kein Hindernis: Beinstellen und Blockaden warten danach nur kurz
    this.cool = Math.max(this.cool, 3);
    this.met.set(q.id + 1000, this.time);
    return true;
  }
  /** Jemand fragt mitten in der Verfolgung (auch fuer Spieltest-Szenen) */
  askHaste(c: Civilian): boolean {
    return !this.s.talk && this.question(c);
  }
  /** Ergebnis der kurzen Frage */
  hastened(c: Civilian, good: boolean): void {
    c.brave = false;
    if (!this.s.civ.list.includes(c)) return;
    this.s.letGo(c);
    if (good) return;
    this.pointAt(c);
  }
  // ------------------------------------------------ Kleine Beobachtungen ohne Spielwirkung
  private moods(dt: number): void {
    this.mood -= dt;
    if (this.mood > 0 || this.pair || this.s.talk || this.s.stage < 1) return;
    this.mood = 3;
    const L = MOODS.filter((m) => !this.last.includes(m));
    for (let i = L.length - 1; i > 0; i--) {
      const j = Math.floor(this.r() * (i + 1));
      [L[i], L[j]] = [L[j], L[i]];
    }
    for (const m of L) if (this.stage(m)) return;
  }
  /** Beginnt eine Beobachtung; false, wenn sie hier gerade nicht moeglich ist. */
  stage(m: Mood): boolean {
    const s = this.s,
      p = s.player,
      near = (r0: number, r1: number): Civilian[] =>
        s.civ.list
          .filter(
            (c) => c.persona && !c.ctl && c.act === 'none' && !c.flee && !c.leaving && c.role === 'resident' && Math.abs(c.y - p.y) < 4,
          )
          .filter((c) => {
            const d = Math.hypot(c.x - p.x, c.z - p.z);
            return d > r0 && d < r1;
          }),
      seen = (c: Civilian): boolean => s.inView(c.x, c.y + 1.5, c.z),
      done = (c: P3): boolean => {
        this.last = [m, ...this.last].slice(0, 5);
        this.mood = 16 + this.r() * 18;
        this.stats.moods++;
        s.bus.emit('mood', { k: m, x: c.x, y: c.y, z: c.z });
        return true;
      },
      turn = (c: Civilian, t: number): void => {
        c.freeze = Math.max(c.freeze, t);
        c.head = clamp(angDiff(c.yaw, Math.atan2(p.x - c.x, p.z - c.z)), -1.25, 1.25);
      };
    if (m === 'heads' || m === 'silence') {
      const L = near(4, 24).filter(seen);
      if (L.length < (m === 'heads' ? 2 : 3)) return false;
      for (const c of L) turn(c, 2.6);
      return done(L[0]);
    }
    if (m === 'pockets') {
      const c = near(2, 8).find((q) => seen(q) && s.stage > 0);
      if (!c) return false;
      turn(c, 2.2);
      if (!womanly(c.kind)) s.speak('LEB_57', 'civ', c);
      return done(c);
    }
    if (m === 'growl') {
      const E = s.enemy,
        c = near(3, 11).find((q) => seen(q) && !womanly(q.kind) && !isState(q.persona!.duty));
      if (!c || !E.visible || E.dist(p) > 45) return false;
      this.call(c, 'LEB_54', E);
      return done(c);
    }
    if (m === 'again') {
      const c = near(5, 16).find((q) => seen(q) && q.persona!.met > 0 && !womanly(q.kind));
      if (!c) return false;
      this.call(c, 'LEB_55', null);
      return done(c);
    }
    if (m === 'follow') {
      const c = near(7, 18).find((q) => !seen(q));
      return !!c && this.b.shadow(c) && done(c);
    }
    if (m === 'hush' || m === 'whisper') {
      const L = near(9, 30);
      for (const a of L)
        for (const b of L) {
          if (a === b || Math.hypot(a.x - b.x, a.z - b.z) > 14) continue;
          if (!s.civ.send(a, b)) continue;
          a.ctl = b.ctl = true;
          this.pair = { a, b, t: 0, hushed: false, whisper: m === 'whisper' };
          return done(a);
        }
      return false;
    }
    if (m === 'doorway') {
      // Jemand steht in einem Hauseingang und sieht herueber
      const D = s.level.b.doors.find((d) => {
          const q = Math.hypot(d.x - p.x, d.z - p.z);
          return q > 12 && q < 30 && !d.locked && Math.abs(d.y - p.y) < 3 && !s.inView(d.x, d.y + 1.5, d.z);
        }),
        c = D && near(6, 60).find((q) => !seen(q));
      if (!D || !c) return false;
      const x = D.x + Math.sin(D.yaw) * 0.9,
        z = D.z + Math.cos(D.yaw) * 0.9;
      if (!s.level.b.col.clear(x, z, 0.26, D.y, 1.6).ok || s.level.b.col.ground(x, z, D.y).zone) return false;
      Object.assign(c, {
        x,
        z,
        y: s.level.b.col.ground(x, z, D.y).y,
        yaw: Math.atan2(p.x - x, p.z - z),
        pose: 'watch',
        t: 30,
        path: [],
        i: 0,
      });
      return done(c);
    }
    return s.surveil.peep(m) && done(p);
  }
  /** Zwei reden leise; kommt der Spieler naeher, verstummen sie. */
  private gossip(dt: number): void {
    const P = this.pair!,
      s = this.s,
      p = s.player,
      { a, b } = P;
    P.t += dt;
    const end = (): void => {
        this.pair = null;
        for (const c of [a, b]) if (s.civ.list.includes(c)) this.release(c, 3 + this.r() * 4);
      },
      gone = !s.civ.list.includes(a) || !s.civ.list.includes(b);
    if (gone || P.t > 34 || s.danger) {
      end();
      return;
    }
    const d = Math.hypot(a.x - b.x, a.z - b.z);
    if (d > 1.5 && P.t < 14) {
      s.civ.lead(a, dt, 1.15);
      b.speed = damp(b.speed, 0, 6, dt);
      if (a.i >= a.path.length && d > 2.4) end();
      return;
    }
    const q = Math.min(Math.hypot(a.x - p.x, a.z - p.z), Math.hypot(b.x - p.x, b.z - p.z));
    a.speed = damp(a.speed, 0, 8, dt);
    b.speed = damp(b.speed, 0, 8, dt);
    if (!P.hushed && q < 7.5) {
      P.hushed = true;
      P.t = 29;
      if (P.whisper) {
        a.gesture = 'point';
        a.at = { x: p.x, z: p.z };
      }
      s.bus.emit('mood', { k: 'hush', x: a.x, y: a.y, z: a.z });
    }
    for (const [c, o] of [
      [a, b],
      [b, a],
    ] as const) {
      c.act = P.hushed ? 'none' : 'chatter';
      c.actT += dt;
      const t = P.hushed ? p : o;
      if (!P.hushed) this.b.face(c, t.x, t.z, dt, 4);
      else c.head = damp(c.head, clamp(angDiff(c.yaw, Math.atan2(p.x - c.x, p.z - c.z)), -1.25, 1.25), 6, dt);
    }
  }
}
/** Ein Buerger als Greifer: dieselbe Mechanik wie beim Ermittler, nur schwaecher und ohne Amt */
export const asAgent = (c: Civilian, p: Persona): Agent => ({
  c,
  p,
  st: 'hold',
  t: 0,
  home: null,
  post: null,
  called: false,
  callT: 0,
  lost: 0,
  re: 0,
  shout: 0,
  civ: true,
});
export type { Militia, Passage };
