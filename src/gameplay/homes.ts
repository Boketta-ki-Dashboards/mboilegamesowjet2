import {
  BASE,
  GREET,
  OUTCOME,
  PROBE,
  SAYS17,
  STAGES17,
  tier,
  type Fate17,
  type StageId,
  type TAnswer,
  type Want,
} from '../story/tenants17';
import { CALL, Calls, type Calling } from './calls';
import { findable } from '../story/collection';
import { FX, type ItemId } from '../story/items';
import type { GameSession, InputFrame } from './session';
import type { Civilian, CivKind } from './civilians';
import type { Home } from '../world/homes';
import type { SearchDef } from '../world/builder';
import type { Militia } from '../enemies/militia';
import type { Opt } from '../story/ask';
import {
  ASKS,
  cityDoc,
  DOCS,
  FEMALE,
  LOOT,
  RIDDLES,
  SAYS,
  SILENTLY,
  TENANTS,
  type Fate7,
  type LootId,
  type TenantKind,
} from '../story/homes';
import { STORIES } from '../world/home-stories';
import { angDiff, clamp, damp, rng, type Rng } from '../engine/math';
import { freshHomes, type HomesSave } from './more';

/** Wohnungen: alle Stellwerte an einer Stelle. */
export const HOMES = {
  /** Suchdauer je Moebelart in Sekunden */ time: {
    night: 1.2,
    medicine: 1,
    coats: 1.4,
    fridge: 1.3,
    case: 1.6,
    tools: 1.6,
    pouch: 1.3,
    tin: 1.4,
    kitchen: 1.9,
    dresser: 2.1,
    wardrobe: 2.2,
    desk: 2.3,
    bedbox: 2.6,
    books: 3,
    secret: 2.8,
  } as Record<string, number>,
  /** So weit hoert man das Wuehlen */ noise: 5.5,
  /** Reichweite zum Moebel */ reach: 2,
  /** Anteil bewohnter Wohnungen (mit moeglichen Bewohnern) */ lived: 0.65,
  /** je Wohnung: seltene Funde; je Stadt: sehr seltene */ rare: 0.55,
  epic: (flats: number): number => (flats > 5 ? 2 : 1),
  /** Weitere gewoehnliche Funde je Moebel */ extra: 0.13,
  /** Kleine Dokumente je Nacht, die irgendwo liegen */ docs: 2,
  /** Anteil der Haeuser mit einer verschlossenen Wohnung, sofern man sie auch anders erreicht */ locked: 0.45,
  /** Sekunden, die man nach der Aufforderung zu gehen noch hat */ leave: 16,
  /** So lange deckt ein Bewohner den Versteckten */ cover: 50,
  /** Anruf bei der Miliz: so lange dauert er, bis die Meldung draussen ist */ call: 18,
  /** Funkgeraet und Einsatzakte in Sekunden */ radio: 20,
  plan: 60,
  /** Nuetzliches fuer die Tasche je Wohnung */ supply: 0.6,
  /** Dienstmantel: so viel des Verdachts bleibt */ coat: 0.6,
  /** Abstand der Schreckmomente in Wohnungen */ scare: [26, 48] as [number, number],
};
export type HomeEventKind =
  | 'start'
  | 'stop'
  | 'empty'
  | 'loot'
  | 'unlock'
  | 'locked'
  | 'shelf'
  | 'riddle'
  | 'wrong'
  | 'phone'
  | 'called'
  | 'scare'
  | 'gift'
  | 'spent'
  /** Hoerer abgehoben, Waehlscheibe, Apparat zerstoert, Ausgang gezeigt, jemand haelt Wache */
  | 'lift'
  | 'tick'
  | 'smash'
  | 'exit'
  | 'lookout';
export interface HomeEvent {
  k: HomeEventKind;
  /** Fund, Moebelart, Schreckart */ id: string;
  /** Dokument oder Zettel */ doc?: string;
  x: number;
  y: number;
  z: number;
}
/** 0 = noch nicht bemerkt, 1 = darf bleiben, 2 = soll gehen, 3 = Miliz gerufen, 4 = versteckt ihn */
export type Mood = 0 | 1 | 2 | 3 | 4;
export interface Tenant {
  home: Home;
  kind: TenantKind;
  mood: Mood;
  /** hat gefragt und eine Antwort bekommen */ asked: boolean;
  /** Sekunden, die er den Fremden schon bemerkt hat */ aware: number;
  /** Zaehler der laufenden Stimmung */ t: number;
  thefts: number;
  /** Vertrauen, das die Antworten gebracht oder gekostet haben */ trust: number;
  /** Gespraechsstufen bisher */ steps: number;
  want: Want;
  /** Wie das Gespraech ausging */ fate: string;
  /** Auf dem Weg zum Telefon oder schon daran */ calling: Calling | null;
  /** Ruft er schon wieder? Ruhezeit */ cried: number;
  /** War der Fremde seit dem Gespraech draussen? */ away: boolean;
  /** Naechste Stufe und wann sie kommt */ next: { id: StageId; at: number } | null;
  /** Stufen, die es schon gab */ said: StageId[];
  warned: boolean;
  /** wurde diese Suche schon von der Miliz befragt */ quizzed: number;
  c: Civilian | null;
}
export type ScareKind =
  'tv' | 'slam' | 'rocker' | 'ring' | 'tap' | 'whisper' | 'vanish' | 'doorway' | 'photo' | 'mirror' | 'sitting' | 'scratch' | 'light';
export const SCARES: readonly ScareKind[] = [
  'tv',
  'slam',
  'rocker',
  'ring',
  'tap',
  'whisper',
  'vanish',
  'doorway',
  'photo',
  'mirror',
  'sitting',
  'scratch',
  'light',
];
const KIND: Record<TenantKind, CivKind> = {
  babuschka: 'woman',
  worker: 'worker',
  pensioner: 'man',
  janitor: 'janitor',
  offduty: 'man',
  informant: 'man',
  nervous: 'clerk',
  helper: 'miner',
  idle: 'man',
  loyal: 'clerk',
};
interface P3 {
  x: number;
  y: number;
  z: number;
}
/** Wo jemand etwas Kleines aufhebt */
const HIDES: SearchDef['kind'][] = ['tin', 'night', 'desk', 'dresser', 'case', 'bedbox', 'books', 'pouch', 'medicine'];
/** Alltaegliches und Seltenes fuer die Tasche */
const STAPLE: LootId[] = ['cell', 'food'],
  SUPPLY: LootId[] = ['tonic', 'cracker', 'felt', 'thermos', 'protein', 'pradio', 'fuse'];
/** Was man in welchem Moebel erwartet (Auftrag 0.17, §5): passt es, liegt es dort viermal so oft, sonst nur ausnahmsweise. */
const SUITS: Partial<Record<SearchDef['kind'], LootId[]>> = {
  kitchen: ['food', 'tonic', 'thermos'],
  fridge: ['food', 'tonic', 'protein'],
  tools: ['cell', 'fuse', 'cracker'],
  night: ['cell', 'pradio'],
  medicine: ['protein', 'thermos'],
  desk: ['cell', 'cracker', 'pradio'],
  dresser: ['felt', 'cell', 'cracker'],
  wardrobe: ['felt', 'tonic'],
  coats: ['cracker', 'cell', 'tonic'],
  case: ['food', 'felt', 'thermos'],
  bedbox: ['cracker', 'felt', 'tonic'],
  books: ['pradio', 'cell'],
  pouch: ['food', 'tonic', 'cracker'],
  tin: ['cell', 'fuse', 'cell50'],
};
export const suits = (kind: SearchDef['kind'], id: LootId): number => (SUITS[kind] ? (SUITS[kind].includes(id) ? 4 : 0.5) : 1);
const fit = (kind: SearchDef['kind'], L: LootId[], r: Rng): LootId => {
  const w = L.map((id) => LOOT[id].w * suits(kind, id));
  let u = r() * w.reduce((a, q) => a + q, 0);
  for (let i = 0; i < L.length; i++) if ((u -= w[i]) <= 0) return L[i];
  return L[L.length - 1];
};
/** Funde, die in die Tasche gehoeren */
export const ITEM_OF: Partial<Record<LootId, ItemId>> = {
  cell: 'battery',
  spare: 'battery',
  cell50: 'cell50',
  food: 'ration',
  tonic: 'tonic',
  protein: 'protein',
  cracker: 'cracker',
  pradio: 'pradio',
  felt: 'felt',
  thermos: 'thermos',
  fuse: 'fuse',
};
export class Homes {
  readonly list: readonly Home[];
  readonly defs: readonly SearchDef[];
  /** Wie weit jedes Moebel offen steht, 0..1 */ readonly open: number[];
  readonly done = new Set<number>();
  /** Inhalt je Moebel, steht vor dem ersten Schritt fest */ readonly loot: { id: LootId; doc?: string }[][];
  /** Laufende Suche */ job: { id: number; t: number; need: number; kind: 'search' | 'shelf' | 'unlock' | 'phone' } | null = null;
  readonly bag = new Map<LootId, number>();
  /** Zettel und Geheimnisse dieses Laufs */ docs: string[] = [];
  readonly folk: Tenant[] = [];
  /** Telefone aller Wohnungen */ readonly calls: Calls;
  /** Verschlossene Wohnungen (Nummer in list) */ readonly locked = new Set<number>();
  /** Buecherregale, hinter denen schon jemand war */ readonly found = new Set<number>();
  /** Restzeit der Ortung und der Karte */ radio = 0;
  plan = 0;
  /** Wohnung, deren Schaukelstuhl sich gerade bewegt */ rocking = -1;
  /** Laufender Schreckmoment */ scare: {
    k: ScareKind;
    t: number;
    dur: number;
    home: number;
    x: number;
    y: number;
    z: number;
    seen: boolean;
    c: Civilian | null;
  } | null = null;
  /** Lampen, die ein Schreckmoment ein- oder ausgeschaltet hat: Nummer -> Helligkeit */ readonly lamp = new Map<number, number>();
  /** Wohnungen, in denen der Fernseher von selbst laeuft */ readonly tv = new Set<number>();
  private readonly told = new Set<ScareKind>();
  private scareT: number;
  private r: Rng;
  private riddle: number | null = null;
  private riddleCd = 0;
  constructor(
    private s: GameSession,
    seed: number,
    save: HomesSave = freshHomes(),
    private quiet = false,
  ) {
    const b = s.level.b;
    this.list = b.homes;
    this.defs = b.searches;
    this.r = rng(seed ^ 0x40e5);
    this.open = b.searches.map(() => 0);
    this.loot = b.searches.map(() => []);
    this.scareT = 9 + this.r() * 12;
    this.calls = new Calls(s, this.list, save.phones);
    this.deal();
    for (const g of this.gems) this.loot[g.at].push({ id: 'piece', doc: g.doc });
    this.lock();
    for (const h of this.list) {
      // Geraeumte Stadt: niemand oeffnet, niemand kommt nach Hause
      if (s.night.deserted) continue;
      const K = TENANTS[h.type],
        u = this.r(),
        k = this.r();
      // Wer zu Hause ist, hat Licht an; nur der Beobachter am Fenster sitzt lieber im Dunkeln
      if ((h.lit || h.type === 'informant') && K.length && u < HOMES.lived)
        this.folk.push({
          home: h,
          kind: K[Math.floor(k * K.length)],
          mood: 0,
          asked: false,
          aware: 0,
          t: 0,
          thefts: 0,
          trust: 0,
          steps: 0,
          want: null,
          fate: '',
          calling: null,
          cried: 0,
          away: false,
          next: null,
          said: [],
          warned: false,
          quizzed: 0,
          c: null,
        });
    }
    // Dunkle Wohnungen bleiben dunkel, bis etwas darin das Licht anmacht
    for (const h of this.list) if (!h.lit) for (const l of h.lamps) this.lamp.set(l, 0);
    // Vor 0.17 standen die Moebel in anderer Reihenfolge; lieber einmal zu viel suchen als vor leeren Schraenken stehen
    for (const id of s.o.more && !s.o.more.sack ? [] : save.done)
      if (id < this.open.length) {
        this.done.add(id);
        this.open[id] = 1;
        this.loot[id] = [];
      }
    this.docs = [...save.docs];
    for (const [k, n] of save.bag) if (k in LOOT) this.bag.set(k as LootId, n);
    for (const [i, m] of save.folk) {
      const T = this.folk.find((q) => q.home.id === i);
      if (T) Object.assign(T, { mood: m, asked: m > 0, away: true });
    }
    for (const [i, v] of save.trust) {
      const T = this.folk.find((q) => q.home.id === i);
      if (T) T.trust = v - 10;
    }
    for (const i of save.keys) this.locked.delete(i);
    if (this.bag.get('shoes')) this.wear('shoes');
    if (this.bag.get('coat')) this.wear('coat');
    if (this.bag.get('capacitor')) this.wear('capacitor');
    if (this.bag.get('forged')) this.wear('forged');
  }
  pack(): HomesSave {
    return {
      done: [...this.done],
      docs: [...this.docs],
      bag: [...this.bag].filter(([, n]) => n > 0),
      folk: this.folk.filter((T) => T.mood > 0).map((T) => [T.home.id, T.mood === 4 ? 1 : T.mood]),
      keys: this.list.filter((h) => this.unlocked.has(h.id)).map((h) => h.id),
      phones: [...this.calls.broken],
      trust: this.folk.filter((T) => T.trust).map((T) => [T.home.id, Math.max(0, Math.min(20, Math.round(T.trust) + 10))]),
    };
  }
  private readonly unlocked = new Set<number>();
  // ---------------------------------------------------------------- Verteilung
  /** Verteilt die Funde: jede Wohnung lohnt sich, Seltenes bleibt selten, nichts liegt zweimal gleich. */
  private deal(): void {
    // Nebenorte (world/places.ts): immer etwas Brauchbares, eigener Zufall, damit die Wohnungen bleiben, wie sie sind
    const q = rng(this.s.seed ^ 0x16a5);
    for (const P of this.s.level.b.places) {
      const S = [...P.searches].sort(() => q() - 0.5);
      S.forEach((i, k) => {
        const u = q();
        const K = this.defs[i].kind;
        if (k === 0) this.loot[i].push({ id: u < 0.12 ? 'calm' : fit(K, u < 0.72 ? STAPLE : SUPPLY, q) });
        else if (u < 0.45) this.loot[i].push({ id: fit(K, u < 0.25 ? STAPLE : SUPPLY, q) });
      });
    }
    this.collectibles();
    const r = this.r,
      H = this.list,
      num = this.s.level.def.num,
      free = (h: Home): number[] => h.searches.filter((i) => this.defs[i].kind !== 'secret' && !this.loot[i].length),
      pick = <T>(L: readonly T[]): T | undefined => L[Math.floor(r() * L.length)],
      weigh = (L: LootId[], type?: string): LootId => {
        const w = L.map((k) => LOOT[k].w * (type && LOOT[k].likes?.includes(type as never) ? 3 : 1));
        let u = r() * w.reduce((a, q) => a + q, 0);
        for (let i = 0; i < L.length; i++) if ((u -= w[i]) <= 0) return L[i];
        return L[L.length - 1];
      };
    if (!H.length) return;
    // Jede Wohnung: ein sicherer brauchbarer Fund und der Zettel ihrer Geschichte
    for (const h of H) {
      // Das Sichere liegt in einem Moebel, in dem man es erwartet
      const F = free(h),
        a = pick(F.filter((i) => STAPLE.some((id) => suits(this.defs[i].kind, id) > 1))) ?? pick(F);
      if (a !== undefined) this.loot[a].push({ id: fit(this.defs[a].kind, STAPLE, r) });
      const n = pick(free(h));
      if (n !== undefined) this.loot[n].push({ id: 'note', doc: 'Z' + h.story });
    }
    const put = (id: LootId, doc?: string): void => {
      // Passende Wohnungen dreimal so oft; nie zwei seltene Stuecke in derselben, solange es andere gibt
      const C = H.filter((h) => free(h).length),
        W = C.map(
          (h) =>
            (LOOT[id].likes?.includes(h.type) ? 3 : 1) /
            (1 + 9 * h.searches.reduce((a, i) => a + this.loot[i].filter((q) => LOOT[q.id].rarity !== 'common').length, 0)),
        );
      let u = r() * W.reduce((a, q) => a + q, 0);
      const h = C.find((_, i) => (u -= W[i]) <= 0) ?? C[C.length - 1];
      if (!h) return;
      const i = pick(free(h));
      if (i !== undefined) this.loot[i].push({ id, doc });
    };
    const epics: LootId[] = ['shoes', 'coat', 'capacitor', 'vest', 'plan'];
    for (let k = 0; k < HOMES.epic(H.length); k++) {
      const id = weigh(epics);
      epics.splice(epics.indexOf(id), 1);
      put(id);
    }
    const rares: LootId[] = ['cell50', 'spare', 'key', 'forged', 'calm', 'radio'];
    for (let k = 0; k < Math.max(1, Math.round(H.length * HOMES.rare)); k++) {
      const id = weigh(rares);
      if (rares.length > 2) rares.splice(rares.indexOf(id), 1);
      put(id);
    }
    // Nuetzliches fuer die Tasche: liegt dort, wo man es suchen wuerde. Knallkoerper und Sicherung gibt es in jeder Nacht
    const kit: LootId[] = ['cracker', 'fuse'];
    while (kit.length < Math.max(4, Math.round(H.length * HOMES.supply))) kit.push(weigh(SUPPLY));
    for (const id of kit) {
      const C = H.flatMap(free),
        W = C.map((i) => suits(this.defs[i].kind, id));
      let u = r() * W.reduce((a, q) => a + q, 0);
      const i = C.find((_, k) => (u -= W[k]) <= 0);
      if (i !== undefined) this.loot[i].push({ id });
    }
    const small = DOCS.filter((d) => !d.city).map((d) => d.id);
    for (let k = 0; k < Math.min(HOMES.docs, H.length); k++) put('doc', small.splice(Math.floor(r() * small.length), 1)[0]);
    for (const h of H) {
      for (const i of free(h))
        if (r() < HOMES.extra * (STAPLE.some((id) => suits(this.defs[i].kind, id) > 1) ? 1.25 : 0.4))
          this.loot[i].push({ id: fit(this.defs[i].kind, STAPLE, r) });
      const C = h.cache;
      if (!C || C.search < 0) continue;
      if (C.main) this.loot[C.search] = [{ id: 'doc', doc: cityDoc(num).id }, { id: weigh(epics.length ? epics : ['cell50']) }];
      else this.loot[C.search] = [{ id: 'doc', doc: small.splice(Math.floor(r() * small.length), 1)[0] }, { id: weigh(rares) }];
    }
  }
  /**
   * Sammlerstuecke: Was dieser Stadt gehoert und noch fehlt, liegt in jeder Nacht irgendwo; dazu oft eines, das es ueberall gibt. Eigener
   * Zufall, damit die uebrigen Funde davon unberuehrt bleiben.
   */
  private collectibles(): void {
    const own = this.s.o.owned;
    if (!own) return;
    const q = rng(this.s.seed ^ 0x5c01),
      L = findable(this.s.level.def.num).filter((p) => !own.includes(p.id)),
      any = L.filter((p) => !p.city),
      put = L.filter((p) => p.city);
    if (any.length && q() < 0.55) put.push(any[Math.floor(q() * any.length)]);
    const taken = new Set<number>();
    for (const p of put) {
      const C = this.defs.filter((d) => d.kind !== 'secret' && !taken.has(d.id)),
        W = C.map((d) => (HIDES.includes(d.kind) ? 3 : 0.6));
      let u = q() * W.reduce((a, w) => a + w, 0);
      const d = C.find((_, i) => (u -= W[i]) <= 0);
      if (!d) continue;
      taken.add(d.id);
      this.gems.push({ at: d.id, doc: p.id });
    }
  }
  private readonly gems: { at: number; doc: string }[] = [];
  /** Zahl der Geheimnisse, die heute zu finden sind (ohne Zettel) */
  get secrets(): number {
    return this.loot.reduce((a, L) => a + L.filter((q) => q.id === 'doc').length, 0) + this.docs.filter((d) => d[0] !== 'Z').length;
  }
  get secretsFound(): number {
    return this.docs.filter((d) => d[0] !== 'Z').length;
  }
  /** Verschliesst je Haus hoechstens eine Wohnung, in die man auch durch Nachbarwohnung, Balkon oder Fenster kommt. */
  private lock(): void {
    for (const lot of new Set(this.list.map((h) => h.lot))) {
      const u = this.r(),
        k = this.r(),
        C = this.list.filter(
          (h) =>
            h.lot === lot &&
            h.outs.length > 0 &&
            this.list.some((o) => o.lot === lot && o.storey === h.storey && o !== h) &&
            // Ein Fenster zaehlt als eigener Weg; Regal und Balkon nur, wenn die andere Seite offen bleibt (hoechstens eine je Haus)
            h.outs.some((o) => o.kind !== 'pass'),
        );
      if (C.length && u < HOMES.locked) this.locked.add(C[Math.floor(k * C.length)].id);
    }
  }
  /** Tuer einer verschlossenen Wohnung? */
  shut(door: number): boolean {
    for (const i of this.locked) if (this.list[i].door === door) return true;
    return false;
  }
  /** Steht der Spieler hinter dieser verschlossenen Tuer, also in der Wohnung? Dann genuegt der Riegel. */
  latch(door: number): boolean {
    return this.shut(door) && this.here?.door === door;
  }
  /** Ein Regal, von dem noch niemand weiss, dass es eine Tuer ist */
  hiddenShelf(door: number): boolean {
    return this.s.level.b.doors[door]?.style === 'shelf' && !this.found.has(door);
  }
  home(zone: number): Home | null {
    return zone > 0 ? (this.list.find((h) => h.zone === zone) ?? null) : null;
  }
  get here(): Home | null {
    return this.home(this.s.player.zone);
  }
  private emit(k: HomeEventKind, id: string, q: P3, doc?: string): void {
    this.s.bus.emit('home', { k, id, doc, x: q.x, y: q.y, z: q.z });
  }
  front(q: SearchDef, d = 0): P3 {
    return { x: q.x + Math.sin(q.yaw) * (q.front + d), y: q.y + q.eye, z: q.z + Math.cos(q.yaw) * (q.front + d) };
  }
  // ---------------------------------------------------------------- Suchen
  /** Beginnt eine Suche; ein zweiter Druck bricht sie ab. */
  start(id: number): void {
    const q = this.defs[id];
    if (!q || this.done.has(id)) return;
    if (q.kind === 'secret' && this.list[q.home]?.cache?.kind === 'casket') {
      this.ask(id);
      return;
    }
    this.job = { id, t: 0, need: (HOMES.time[q.kind] ?? 2) * this.s.mods.hold, kind: 'search' };
    const p = this.front(q);
    this.emit('start', q.kind, p);
    this.noise(p, HOMES.noise);
    this.caught(q);
  }
  private noise(p: P3, r: number): void {
    this.s.clatter(p.x, p.y - 0.6, p.z, r * this.s.mods.handling);
  }
  /** Regal oder Schloss: dieselbe Fortschrittsanzeige wie beim Suchen */
  door(id: number): boolean {
    const d = this.s.level.b.doors[id];
    if (this.latch(id)) {
      this.job = { id, t: 0, need: 0.7, kind: 'unlock' };
      this.emit('start', 'key', { x: d.x, y: d.y + 1, z: d.z });
      return true;
    }
    if (this.shut(id)) {
      if (!this.bag.get('key')) {
        this.emit('locked', 'key', { x: d.x, y: d.y + 1, z: d.z });
        // Drinnen hoert man das Ruetteln
        const T = this.folk.find((q) => q.home.door === id);
        if (T && T.mood === 0) T.aware = Math.max(T.aware, 0.4);
        return true;
      }
      this.job = { id, t: 0, need: 1.4, kind: 'unlock' };
      this.emit('start', 'key', { x: d.x, y: d.y + 1, z: d.z });
      return true;
    }
    if (this.hiddenShelf(id)) {
      this.job = { id, t: 0, need: 1.8, kind: 'shelf' };
      this.emit('start', 'shelf', { x: d.x, y: d.y + 1, z: d.z });
      return true;
    }
    return false;
  }
  stop(): void {
    const J = this.job;
    if (!J) return;
    this.job = null;
    const p = this.spot(J);
    if (J.kind === 'search') this.open[J.id] = 0;
    this.emit('stop', J.kind, p);
  }
  private spot(J: { id: number; kind: string }): P3 {
    return J.kind === 'search' ? this.front(this.defs[J.id]) : J.kind === 'phone' ? this.calls.phones[J.id] : this.s.level.b.doors[J.id];
  }
  /** Telefon aus der Wand reissen: halten, laut, endgueltig */
  smash(id: number): void {
    if (this.calls.broken.has(id) || !this.calls.phones[id]) return;
    this.job = { id, t: 0, need: CALL.rip * this.s.mods.hold, kind: 'phone' };
    this.emit('start', 'phone', this.calls.phones[id]);
  }
  private smashed(id: number): void {
    const q = this.calls.phones[id];
    this.calls.broken.add(id);
    this.emit('smash', 'phone', q);
    this.noise({ x: q.x, y: q.y, z: q.z }, CALL.loud);
    // Folgen hat es nur, wenn es jemand mitbekommt. Ein Anruf, der schon durch ist, bleibt durch
    for (const T of this.folk) {
      const c = T.c;
      if (!c) continue;
      const d = Math.hypot(c.x - q.x, c.z - q.z);
      if (T.calling?.phone === id || (T.home === q.home && d < 9)) this.upset(T);
    }
  }
  private upset(T: Tenant): void {
    const s = this.s;
    T.calling = null;
    T.asked = true;
    T.trust -= 4;
    if (T.c) s.civ.start(T.c, 'none');
    if (s.talk?.who === 'home') s.endTalk('left');
    this.say(T, this.line17(T, 'mine'));
    s.bureau.susp.add('odd', s.time);
    const stern = ['loyal', 'offduty', 'pensioner', 'informant', 'janitor'].includes(T.kind);
    this.mood(T, 2);
    if (stern || T.kind === 'nervous' || T.kind === 'worker')
      s.later(1.9, () => {
        if (!T.c || T.calling) return;
        // Der Nachbar hat auch ein Telefon; sonst bleibt nur die Stimme
        const k = stern ? this.calls.next(T.home, T.c) : -1;
        if (k >= 0) this.ring(T, k);
        else this.shout(T);
      });
  }
  /** Laut um Hilfe rufen: Wer in der Naehe Dienst hat, kommt nachsehen. */
  private shout(T: Tenant): void {
    if (!T.c || T.cried > 0) return;
    T.cried = 20;
    T.fate = 'shout';
    if (T.mood !== 3) this.mood(T, 2);
    this.say(T, this.line17(T, 'shout'));
    this.s.clatter(T.c.x, T.c.y, T.c.z, CALL.shout);
  }
  private line17(T: Tenant, k: keyof typeof SAYS17): string {
    return SAYS17[k][FEMALE[T.kind] ? 0 : 1];
  }
  private work(dt: number, i: InputFrame): void {
    const J = this.job;
    if (!J) return;
    const p = this.s.player,
      at = this.spot(J),
      far = Math.hypot(at.x - p.x, at.z - p.z) > HOMES.reach + 0.5 || Math.abs(at.y - p.y) > 2.2;
    // Weggehen, umdrehen oder Gefahr am Koerper bricht ab
    if (
      far ||
      Math.hypot(i.mx, i.mz) > 0.35 ||
      this.s.hidden >= 0 ||
      this.s.bureau.pinned ||
      this.s.leap ||
      (J.kind === 'phone' ? i.holding === false : i.interact && J.t > 0.15)
    ) {
      this.stop();
      return;
    }
    J.t += dt;
    if (J.kind === 'search') this.open[J.id] = clamp(J.t / (J.need * 0.55), 0, 1);
    if (J.t < J.need) return;
    this.job = null;
    if (J.kind === 'phone') {
      this.smashed(J.id);
      return;
    }
    if (J.kind === 'unlock') {
      const h = this.list.find((q) => q.door === J.id)!;
      this.locked.delete(h.id);
      this.unlocked.add(h.id);
      // Von innen kostet es keinen Schluessel
      if (this.here !== h) this.bag.set('key', (this.bag.get('key') ?? 1) - 1);
      this.emit('unlock', 'key', at);
      this.s.setDoor(J.id, true, 'player');
      return;
    }
    if (J.kind === 'shelf') {
      this.reveal(J.id);
      this.s.setDoor(J.id, true, 'player');
      this.emit('shelf', 'open', at);
      return;
    }
    this.finish(J.id);
  }
  /** Beide Regale eines Durchgangs sind ab jetzt bekannt, auch der Miliz: ein offener Weg ist kein Geheimnis mehr. */
  reveal(door: number): void {
    const d = this.s.level.b.doors[door];
    for (const q of this.s.level.b.doors)
      if (q.style === 'shelf' && Math.hypot(q.x - d.x, q.z - d.z) < 3 && Math.abs(q.y - d.y) < 1) this.found.add(q.id);
  }
  private finish(id: number): void {
    const q = this.defs[id],
      L = this.loot[id];
    this.done.add(id);
    this.open[id] = 1;
    this.loot[id] = [];
    const p = this.front(q);
    if (!L.length) this.emit('empty', q.kind, p);
    for (const l of L) this.give(l.id, p, l.doc);
    this.caught(q);
  }
  /** Gegenstand uebergeben und sofort wirken lassen, was sofort wirkt. */
  give(id: LootId, p: P3, doc?: string): void {
    const s = this.s;
    // Dauerhaftes gibt es nur einmal: ein zweites Paar Schuhe wird zu etwas Brauchbarem
    if (
      (id === 'shoes' && (s.mods.sprint > 1 || this.bag.get('shoes'))) ||
      (id === 'coat' && this.bag.get('coat')) ||
      (id === 'vest' && this.vest)
    )
      id = 'cell50';
    const item = ITEM_OF[id];
    // Was man brauchen kann, wandert in die Tasche; wann es wirkt, entscheidet der Spieler
    if (item) s.sack.find(item);
    else if (id === 'piece') {
      // Gehoert nicht in die Tasche dieser Nacht, sondern fuer immer dem Spieler; gespeichert wird in der Anwendung
    } else if (id === 'note' || id === 'doc') {
      if (doc && !this.docs.includes(doc)) this.docs.push(doc);
    } else {
      const max = id === 'forged' || id === 'calm' ? 2 : 1;
      this.bag.set(id, Math.min(max, (this.bag.get(id) ?? 0) + (id === 'forged' ? 2 : 1)));
      this.wear(id);
    }
    if (id !== 'note' && id !== 'doc') s.tally.items++;
    this.emit('loot', id, p, doc);
  }
  /** Wohnungen, in denen heute etwas durchsucht wurde */
  get combed(): number {
    return new Set([...this.done].map((i) => this.defs[i].home)).size;
  }
  private feed(): void {
    const p = this.s.player;
    p.stamina = 1;
    p.exhausted = false;
    this.s.sack.fx.set('ration', FX.ration.t);
  }
  private wear(id: LootId): void {
    const s = this.s;
    if (id === 'shoes') s.player.gait.sprint = s.mods.sprint = Math.max(1.1, s.mods.sprint);
    else if (id === 'coat') s.bureau.susp.ease = HOMES.coat;
    else if (id === 'capacitor') s.light.free = 1;
    else if (id === 'forged' && !s.bureau.papers.includes('forged')) s.bureau.papers.push('forged');
    else if (id === 'plan') {
      this.plan = HOMES.plan;
      this.bag.delete('plan');
    }
  }
  /** Strom im Haus: Die naechste verschlossene Wohnung springt auf. */
  powered(d: P3): void {
    const L = [...this.locked].map((i) => ({
        i,
        d: Math.hypot(this.s.level.b.doors[this.list[i].door].x - d.x, this.s.level.b.doors[this.list[i].door].z - d.z),
      })),
      q = L.sort((a, b) => a.d - b.d)[0];
    if (!q || q.d > 24) return;
    this.locked.delete(q.i);
    this.unlocked.add(q.i);
    const t = this.s.level.b.doors[this.list[q.i].door];
    this.emit('unlock', 'fuse', { x: t.x, y: t.y + 1, z: t.z });
  }
  get vest(): boolean {
    return (this.bag.get('vest') ?? 0) > 0 || (this.s.mods.vest && !this.s.spent.vest);
  }
  /** Einen Gegenstand verbrauchen; false, wenn keiner da ist. */
  spend(id: LootId): boolean {
    const n = this.bag.get(id) ?? 0;
    if (n <= 0) return false;
    this.bag.set(id, n - 1);
    this.emit('spent', id, this.s.player);
    return true;
  }
  // ---------------------------------------------------------------- Zahlenraetsel
  private ask(id: number): void {
    const s = this.s,
      R = RIDDLES[s.num];
    if (s.talk || !R) return;
    if (this.riddleCd > 0) {
      this.emit('wrong', 'wait', this.front(this.defs[id]));
      return;
    }
    const L = [R.code, ...R.wrong].slice(0, 4);
    for (let i = L.length - 1; i > 0; i--) {
      const k = Math.floor(this.r() * (i + 1));
      [L[i], L[k]] = [L[k], L[i]];
    }
    this.riddle = id;
    this.emit('riddle', 'casket', this.front(this.defs[id]));
    s.openTalk({ who: 'home', id: -2, line: '', a: null, b: null, opts: L.map((c): Opt => ({ t: { de: c, en: c, ru: c } })), dur: 20 });
  }
  /** Abstand zur offenen Schatulle */
  get riddleDist(): number {
    if (this.riddle === null) return 99;
    const q = this.front(this.defs[this.riddle]);
    return Math.hypot(q.x - this.s.player.x, q.z - this.s.player.z);
  }
  // ---------------------------------------------------------------- Bewohner
  /** Der Spieler spricht ihn von sich aus an. */
  greet(c: Civilian): void {
    const T = this.folk.find((q) => q.c === c);
    if (!T || T.mood === 3 || this.s.talk) return;
    if (T.calling) return;
    if (!T.asked) this.question(T);
    else this.say(T, T.mood === 2 ? this.line(T, 'leave') : FEMALE[T.kind] ? 'HEIM_10' : 'HEIM_11');
  }
  private at(T: Tenant): { x: number; y: number; z: number; yaw: number; sit: boolean } {
    const S = T.home.seats;
    return S.find((q) => q.sit && q.room === 'living') ?? S.find((q) => q.sit) ?? S[0] ?? { ...T.home.in, sit: false };
  }
  private appear(T: Tenant): void {
    const q = this.at(T),
      c = this.s.civ.tenant(KIND[T.kind], q, T.home.id);
    c.yaw = q.yaw;
    c.pose = q.sit ? 'sit' : 'stand';
    if (T.kind === 'babuschka') c.size = 0.93;
    T.c = c;
  }
  private say(T: Tenant, id: string): void {
    if (T.c) this.s.speak(id, 'civ', T.c);
  }
  private line(T: Tenant, k: keyof typeof SAYS): string {
    return SAYS[k][FEMALE[T.kind] ? 0 : 1];
  }
  /** Wer sieht oder hoert, dass jemand an seinen Sachen ist? */
  private caught(q: SearchDef): void {
    const T = this.folk.find((k) => k.home.id === q.home),
      c = T?.c;
    if (!T || !c || T.mood === 3) return;
    const p = this.s.player,
      d = Math.hypot(c.x - p.x, c.z - p.z),
      sees = d < 9 && this.s.level.b.col.los(c.x, c.y + 1.3, c.z, p.x, p.eye, p.z);
    if (!sees && d > 4) return;
    T.thefts++;
    T.trust -= 2;
    T.asked = true;
    T.next = null;
    if (this.s.talk?.who === 'home') this.s.endTalk('left');
    this.say(T, this.line(T, 'steal'));
    this.s.bureau.susp.add('odd', this.s.time);
    // Freunde sehen einmal darueber hinweg, danach reicht es auch ihnen
    if (T.thefts >= (T.kind === 'helper' || T.kind === 'babuschka' ? 3 : 2)) this.phone(T);
    else this.mood(T, 2);
  }
  private mood(T: Tenant, m: Mood): void {
    T.mood = m;
    T.t = 0;
  }
  /** Ruft jetzt die Miliz (Testszenen) */
  alarm(T: Tenant): void {
    this.phone(T);
  }
  /** Er will melden. Ohne heilen Apparat geht er zum Nachbarn, und wenn es dort keinen gibt, ruft er laut. */
  private phone(T: Tenant): void {
    if (T.calling) return;
    const own = this.calls.of(T.home),
      k = own >= 0 ? own : T.c ? this.calls.next(T.home, T.c) : -1;
    this.mood(T, 3);
    if (k < 0) {
      this.shout(T);
      return;
    }
    this.ring(T, k);
  }
  private ring(T: Tenant, k: number): void {
    if (!T.c) this.appear(T);
    this.mood(T, 3);
    T.calling = this.calls.begin(k);
    if (this.calls.phones[k].home !== T.home) this.say(T, this.line17(T, 'next'));
    this.emit('phone', T.kind, T.c!);
  }
  private dialing(T: Tenant, dt: number): void {
    const C = T.calling!,
      q = this.calls.phones[C.phone],
      e = this.calls.step(C, T.c!, dt);
    if (e === 'lift' || e === 'tick') this.emit(e, 'phone', q);
    else if (e === 'speak') this.say(T, this.line17(T, 'line'));
    else if (e === 'done') {
      T.calling = null;
      this.reported(T);
    } else if (e === 'cut') this.upset(T);
    else if (e === 'lost') {
      T.calling = null;
      this.shout(T);
    }
  }
  /** Antwort auf die Frage des Bewohners oder auf das Zahlenschloss. -1 = geschwiegen oder gegangen */
  answer(i: number): void {
    const s = this.s;
    if (this.riddle !== null) {
      const id = this.riddle,
        q = this.defs[id],
        o = this.offered[i];
      this.riddle = null;
      if (i < 0 || !o) return;
      if (o.t.de === RIDDLES[s.num].code) this.finish(id);
      else {
        this.riddleCd = 15;
        this.emit('wrong', 'casket', this.front(q));
        this.noise(this.front(q), 7);
      }
      return;
    }
    const T = this.asking;
    this.asking = null;
    if (!T) return;
    T.asked = true;
    const o = this.shown[i];
    if (!o) {
      // Schweigen oder wortlos gehen: er wartet, dass der Fremde verschwindet
      T.trust -= 1;
      this.outcome(T, T.kind === 'offduty' || T.kind === 'loyal' ? 'call' : T.kind === 'idle' ? 'let' : 'leave');
      return;
    }
    T.trust += typeof o.v === 'number' ? o.v : (o.v[T.kind] ?? 0);
    if (o.want) T.want = o.want;
    if (o.deny && (T.thefts > 0 || T.home.searches.some((k) => this.done.has(k)))) T.trust -= 2;
    if (o.say) s.bureau.claims.say({ t: o.t, say: o.say }, 1000 + T.home.id, T.kind === 'informant' || T.kind === 'offduty', s.time);
    // Zwei bis vier Stufen: Wer misstraut, fragt nach, auch wenn die Antwort genuegt haette
    const more: StageId | null = T.kind === 'idle' ? null : (o.then ?? (T.steps < 3 && this.r() < PROBE[T.kind] ? 'trust' : null));
    if (!o.go && more && T.steps < 4 && !T.said.includes(more) && (T.steps < 2 || this.r() < 0.35 + PROBE[T.kind] * 0.6)) {
      T.next = { id: more, at: s.time + 0.9 };
      return;
    }
    this.decide(T, !!o.go);
  }
  /** Was er tut, folgt aus Wesen und Vertrauen; worum er gebeten wurde, gibt den Ausschlag, wenn er helfen will. */
  private decide(T: Tenant, go: boolean): void {
    const s = this.s,
      v = BASE[T.kind] + T.trust - (s.bureau.susp.level >= 3 ? 1 : 0) - T.thefts * 2,
      F = OUTCOME[T.kind][tier(v)],
      wish = T.want === 'cell' ? 'gift' : T.want === 'food' ? 'tea' : T.want === 'exit' ? 'exit' : T.want === 'hide' ? 'hide' : null;
    if (go && v >= -2) this.outcome(T, T.kind === 'informant' ? 'let' : 'leave');
    else if (wish && tier(v) === 0 && T.kind !== 'loyal' && T.kind !== 'offduty' && T.kind !== 'informant') this.outcome(T, wish);
    else this.outcome(T, F[Math.floor(this.r() * F.length)]);
  }
  private asking: Tenant | null = null;
  private shown: TAnswer[] = [];
  private offered: Opt[] = [];
  /** Merkt sich die gezeigten Antworten des Zahlenschlosses (openTalk ruft das auf) */
  note(o: Opt[]): void {
    this.offered = o;
  }
  private question(T: Tenant): void {
    // Hat der Fremde hier schon gewuehlt, geht es zuerst darum
    const mess = T.home.searches.some((i) => this.done.has(i)) && T.kind !== 'idle',
      A = [...(GREET[T.kind] ?? []), ...ASKS[T.kind]];
    this.stage(T, mess ? 'mess' : 'door', mess ? undefined : A[Math.floor(this.r() * A.length)]);
  }
  private stage(T: Tenant, id: StageId, line?: string): void {
    const S = STAGES17[id],
      O = [...S.o],
      w = FEMALE[T.kind] ? S.f : S.m;
    // Die Plaetze wechseln: auswendig gelernte Tasten helfen nicht
    for (let i = O.length - 1; i > 0; i--) {
      const k = Math.floor(this.r() * (i + 1));
      [O[i], O[k]] = [O[k], O[i]];
    }
    T.steps++;
    T.said.push(id);
    T.next = null;
    this.shown = O;
    this.asking = T;
    this.s.openTalk({
      who: 'home',
      id: T.c!.id,
      line: line ?? w[Math.floor(this.r() * w.length)],
      a: null,
      b: null,
      opts: [...O.map((o): Opt => ({ t: o.t })), ...(O.length < 4 ? [SILENTLY] : [])],
    });
  }
  private outcome(T: Tenant, f: Fate7 | Fate17): void {
    const s = this.s,
      c = T.c,
      pass = T.home.outs.find((o) => o.kind === 'pass'),
      shelf = pass && !this.found.has(pass.id);
    if (f === 'open' && !shelf) f = 'exit';
    if (f === 'exit' && shelf) f = 'open';
    const way = f === 'exit' ? this.wayOut(T.home) : null;
    if (f === 'exit' && !way) f = 'hide';
    if (f === 'hint' && !(T.home.cache && T.home.cache.search >= 0 && !this.done.has(T.home.cache.search))) f = 'tea';
    T.fate = f;
    if (f === 'shout') {
      this.shout(T);
      s.bureau.tally.free++;
      return;
    }
    this.say(T, f in SAYS17 ? this.line17(T, f as Fate17) : this.line(T, f as Fate7));
    s.bureau.tally.free++;
    if (f === 'let' || f === 'watch') this.mood(T, 1);
    else if (f === 'hide' || f === 'warn') this.mood(T, 4);
    else if (f === 'gift') {
      this.mood(T, 1);
      this.give('cell', c ?? s.player);
    } else if (f === 'tea') {
      this.mood(T, 1);
      this.feed();
      this.emit('gift', 'tea', c ?? s.player);
    } else if (f === 'leave') this.mood(T, 2);
    else if (f === 'call') this.phone(T);
    else if (f === 'exit') {
      this.mood(T, 1);
      this.emit('exit', 'way', way!);
      if (c) Object.assign(c, { gesture: 'point', at: { x: way!.x, z: way!.z } });
    } else if (f === 'false') {
      // Er zeigt auf den Hof. Ob dort wirklich niemand ist, weiss er besser als er sagt
      this.mood(T, 1);
      const d = s.level.b.doors[T.home.door];
      if (c) Object.assign(c, { gesture: 'point', at: { x: d.x, z: d.z } });
    } else if (f === 'open') {
      this.mood(T, 1);
      this.reveal(pass!.id);
      s.setDoor(pass!.id, true, 'friend');
      const d = s.level.b.doors[pass!.id];
      this.emit('shelf', 'told', { x: d.x, y: d.y + 1, z: d.z });
      if (c) Object.assign(c, { gesture: 'point', at: { x: d.x, z: d.z } });
    } else {
      this.mood(T, 1);
      const q = this.defs[T.home.cache!.search];
      this.told2.add(q.id);
      if (c) Object.assign(c, { gesture: 'point', at: { x: q.x, z: q.z } });
    }
  }
  /** Fenster oder Balkon dieser Wohnung, durch die man hinauskommt */
  private wayOut(h: Home): P3 | null {
    const b = this.s.level.b;
    for (const o of h.outs) {
      if (o.kind === 'pass') continue;
      const v = o.kind === 'window' ? b.vaults[o.id] : undefined,
        d = v ?? b.doors[o.id];
      if (d) return { x: d.x, y: d.y + 1, z: d.z };
    }
    return null;
  }
  /** Geht gerade zum Telefon oder spricht schon hinein: Mit dem redet man nicht mehr */
  onPhone(c: Civilian): boolean {
    return this.folk.some((T) => T.c === c && !!T.calling);
  }
  /** Geheimfaecher, auf die jemand hingewiesen hat: Die Anzeige nennt sie beim Namen */ readonly told2 = new Set<number>();
  /** Wohnung, in der der Spieler gerade steht */
  get inside(): Home | null {
    const z = this.s.player.zone;
    return z > 0 ? (this.list.find((h) => h.zone === z) ?? null) : null;
  }
  /** Beruhigungsmittel: Der naechste Schock geht fast spurlos vorbei; nur die Lampe bleibt gleich lang dunkel. Liefert den Faktor. */
  soothe(): number {
    if (!this.bag.get('calm')) return 1;
    this.spend('calm');
    return 0.25;
  }
  /** Wohnt hier heute jemand? */
  tenant(zone: number): boolean {
    return this.folk.some((T) => T.home.zone === zone);
  }
  /** In fremden Zimmern und beim Durchsuchen spricht ihn niemand von der Strasse an. */
  get busy(): boolean {
    return !!this.job || !!this.inside;
  }
  /** Deckt ein Bewohner das Versteck in diesem Schrank? */
  covers(locker: number): boolean {
    const T = this.folk.find((q) => q.home.lockers.includes(locker));
    return !!T && T.mood === 4 && T.t < HOMES.cover && T.kind !== 'informant';
  }
  private tenants(dt: number): void {
    const s = this.s,
      p = s.player;
    for (const T of this.folk) {
      const h = T.home,
        q = this.at(T),
        d = Math.hypot(q.x - p.x, q.z - p.z),
        inside = p.zone === h.zone;
      if (!T.c) {
        // Erst in der Naehe gibt es ihn wirklich: ferne Wohnungen kosten keine Rechenzeit
        if (inside || (d < 15 && Math.abs(h.y - p.y) < 1.8 && p.zone > 0)) this.appear(T);
        else continue;
      }
      const c = T.c!;
      if (!inside && (d > 26 || !p.zone) && !T.calling) {
        s.civ.remove(c);
        T.c = null;
        continue;
      }
      T.t += dt;
      const dp = Math.hypot(c.x - p.x, c.z - p.z),
        sees = inside && s.hidden < 0 && dp < 8 && s.level.b.col.los(c.x, c.y + 1.25, c.z, p.x, p.eye, p.z),
        hears = inside && dp < 5 && (p.sprinting || (p.speed > 1.6 && p.crouch < 0.4));
      if (sees || hears) T.aware += dt * (p.crouch > 0.4 && !sees ? 0.4 : 1);
      // Kopf und Koerper folgen dem Fremden
      const to = angDiff(c.yaw, Math.atan2(p.x - c.x, p.z - c.z));
      c.actT += dt;
      c.head = damp(c.head, sees ? clamp(to, -1.2, 1.2) : 0, 5, dt);
      if (c.pose !== 'sit' && sees && !T.calling && Math.abs(to) > 0.9) c.yaw += to * (1 - Math.exp(-3 * dt));
      T.cried = Math.max(0, T.cried - dt);
      if (T.calling) {
        this.dialing(T, dt);
        continue;
      }
      if (T.asked && !inside && T.t > 1) T.away = true;
      if (T.next) {
        // Die Nachfrage faellt aus, wenn der Fremde geht oder die Lage ernst wird
        if (!inside || s.danger || s.hidden >= 0 || (s.talk && s.talk.who !== 'home')) {
          T.next = null;
          this.decide(T, !inside);
        } else if (s.time >= T.next.at && !s.talk) this.stage(T, T.next.id);
        continue;
      }
      this.lookout(T, inside);
      const foe = s.foes.find((E) => E.visible && this.zoneOf(E) === h.zone && E.state !== 'STUNNED' && E.state !== 'CHASE');
      if (foe && T.quizzed <= 0 && Math.hypot(foe.x - c.x, foe.z - c.z) < 7) this.quiz(T, foe);
      T.quizzed = Math.max(0, T.quizzed - dt);
      // Ein Wiedersehen: Er weiss noch, wie das letzte Mal ausging
      if (T.away && sees && !s.talk && T.mood !== 3) {
        T.away = false;
        const v = tier(BASE[T.kind] + T.trust);
        if (v === 2 || (T.thefts > 1 && T.kind !== 'helper')) {
          this.say(T, this.line17(T, 'again'));
          this.phone(T);
          continue;
        }
        if (v === 0) {
          this.say(T, this.line17(T, 'back'));
          this.mood(T, 4);
        }
      }
      // Wer ihn im Auge behaelt, verliert nach einer halben Minute die Geduld
      if (T.fate === 'watch' && inside && T.mood === 1 && T.t > 30) this.phone(T);
      if (!T.asked && T.aware > 0.8 && sees && !s.talk && !s.danger && !this.job) {
        this.question(T);
        continue;
      }
      // Hat er die Frage im Tumult nicht stellen koennen, gilt die erste Reaktion
      if (T.mood === 2 && inside && T.t > HOMES.leave) this.phone(T);
      if (T.mood === 2 && !inside) this.mood(T, 1);
      // Der Informant wartet, bis der Fremde ihn nicht mehr sieht
      if (T.kind === 'informant' && T.asked && T.mood !== 3 && T.t > 7 && !sees && (inside || d < 14)) this.phone(T);
    }
  }
  /** Wache am Fenster: Einmal je Besuch sagt er Bescheid, wenn die Streife ans Haus kommt. */
  private lookout(T: Tenant, inside: boolean): void {
    if (T.fate !== 'warn' || !T.c) return;
    if (!inside) {
      T.warned = false;
      return;
    }
    const d = this.s.level.b.doors[T.home.door],
      E = T.warned ? null : this.s.foes.find((q) => q.visible && q.state !== 'STUNNED' && Math.hypot(q.x - d.x, q.z - d.z) < 17);
    if (!E) return;
    T.warned = true;
    this.say(T, this.line17(T, 'coming'));
    this.emit('lookout', 'foe', E);
  }
  private zoneOf(E: Militia): number {
    return this.s.level.b.col.ground(E.x, E.z, E.y + 0.3).zone;
  }
  /** Die Meldung ist draussen. */
  private reported(T: Tenant): void {
    const s = this.s,
      p = s.player,
      c = T.c;
    if (c) s.civ.start(c, 'none');
    s.bureau.tally.reports++;
    s.bureau.susp.add('restricted', s.time);
    const at = p.zone === T.home.zone ? p : T.home.in;
    this.emit('called', T.kind, at);
    s.bus.emit('witness', { x: at.x, y: T.home.y, z: at.z });
    // Der Anruf geht an die Wache und von dort an den schwarzen Wagen
    s.surveil.summon({ x: at.x, y: T.home.y, z: at.z });
    if (s.stage < 1) return;
    const E = [...s.foes].filter((q) => q.visible).sort((a, b) => a.dist(at) - b.dist(at))[0];
    E?.tell('witness', at.x, T.home.y, at.z);
  }
  /** Ein Beamter fragt den Bewohner. Wer den Spieler mag, deckt ihn; wer die Miliz gerufen hat, zeigt auf den Schrank. */
  private quiz(T: Tenant, E: Militia): void {
    const s = this.s,
      c = T.c!;
    T.quizzed = 14;
    s.speak('HEIM_26', 'miliz', E);
    const hidden = s.hidden >= 0 && T.home.lockers.includes(s.hidden),
      inside = s.player.zone === T.home.zone,
      against = T.mood === 3 || T.kind === 'informant' || T.kind === 'offduty' || (T.mood === 2 && T.kind !== 'babuschka');
    c.yaw = Math.atan2(E.x - c.x, E.z - c.z);
    s.later(1.3, () => {
      if (!T.c) return;
      if (against && (hidden || inside)) {
        this.say(T, hidden ? (FEMALE[T.kind] ? 'HEIM_30' : 'HEIM_29') : 'HEIM_30');
        if (hidden) E.tip(s.hidden);
        else E.tell('witness', s.player.x, s.player.y, s.player.z);
      } else {
        this.say(T, this.line(T, 'cover'));
        if (T.mood === 4 && hidden) E.calmed(9);
      }
    });
  }
  // ---------------------------------------------------------------- Schreckmomente
  /** Beginnt einen Schreckmoment; ohne Angabe einen, der hier noch nicht vorkam und zur Wohnung passt. */
  haunt(k?: ScareKind): boolean {
    // Waehrend jemand telefoniert, gehoert die Aufmerksamkeit ihm
    if (this.folk.some((q) => q.calling)) return false;
    const s = this.s,
      p = s.player,
      h = this.here;
    if (!h || this.scare) return false;
    const T = this.folk.find((q) => q.home === h),
      th = (q: Home['things'][number]['k']): Home['things'][number] | undefined => h.things.find((t) => t.k === q),
      eye = (x: number, y: number, z: number): boolean => s.inView(x, y, z),
      room = (q: string): Home['rooms'][number] | undefined => h.rooms.find((t) => t.k === q),
      los = (q: P3): boolean => s.level.b.col.los(p.x, p.eye, p.z, q.x, q.y, q.z);
    // Wo der Moment geschieht; null = passt hier gerade nicht
    const place = (q: ScareKind): (P3 & { c?: CivKind; pose?: Civilian['pose']; yaw?: number }) | null => {
      const y = h.y;
      switch (q) {
        case 'tv':
          return th('tv') ?? null;
        case 'slam': {
          const d = s.level.b.doors.find(
            (o) => o.zone === h.zone && o.style === 'home' && s.doorOn[o.id] && Math.hypot(o.x - p.x, o.z - p.z) > 1.6,
          );
          return d ? { x: d.x, y: d.y + 1, z: d.z } : null;
        }
        case 'rocker':
          return th('rocker') ?? th('cradle') ?? null;
        case 'ring':
          return this.calls.of(h) >= 0 ? (th('phone') ?? null) : null;
        case 'tap':
          return th('tap') ?? null;
        case 'whisper': {
          const a = p.yaw + Math.PI * 0.6;
          return { x: p.x + Math.sin(a) * 2.6, y: p.eye, z: p.z + Math.cos(a) * 2.6 };
        }
        case 'photo':
          return th('photo') ?? null;
        case 'mirror':
          return th('mirror') ?? null;
        case 'scratch':
          return th('cupboard') ?? null;
        case 'light': {
          const l = h.lamps.length ? s.level.b.lamps[h.lamps[0]] : null;
          return l && !h.lit ? l : null;
        }
        case 'vanish':
          return T?.c && T.mood !== 3 && Math.hypot(T.c.x - p.x, T.c.z - p.z) > 3 && !eye(T.c.x, T.c.y + 1, T.c.z) ? T.c : null;
        case 'doorway': {
          // In der offenen Kuechentuer, im Blick, aber nicht im Weg
          const kitchen = room('kitchen');
          if (!kitchen || Math.hypot(kitchen.x - p.x, kitchen.z - p.z) < 3.4) return null;
          const at = { x: kitchen.x, y: y + 1.4, z: kitchen.z };
          return los(at) ? { x: at.x, y, z: at.z, c: 'man', pose: 'stand', yaw: Math.atan2(p.x - at.x, p.z - at.z) } : null;
        }
        case 'sitting': {
          const S = h.seats.find((o) => o.sit && Math.hypot(o.x - p.x, o.z - p.z) > 2.6 && !eye(o.x, y + 1, o.z));
          return S && !T ? { ...S, c: 'woman', pose: 'sit' } : null;
        }
      }
    };
    const L = (k ? [k] : SCARES.filter((q) => !this.told.has(q))).map((q) => ({ q, at: place(q) })).filter((q) => q.at);
    if (!L.length) return false;
    const { q, at } = L[Math.floor(this.r() * L.length)];
    this.told.add(q);
    const dur = {
      tv: 14,
      slam: 1,
      rocker: 9,
      ring: 9,
      tap: 12,
      whisper: 3,
      vanish: 0.1,
      doorway: 6,
      photo: 8,
      mirror: 4,
      sitting: 30,
      scratch: 5,
      light: 12,
    }[q];
    let c: Civilian | null = null;
    if (at!.c) {
      c = s.civ.shade(at!.c, at!);
      c.yaw = at!.yaw ?? 0;
      c.pose = at!.pose ?? 'stand';
    }
    this.scare = { k: q, t: 0, dur, home: h.id, x: at!.x, y: at!.y, z: at!.z, seen: false, c };
    if (q === 'tv') this.tv.add(h.id);
    if (q === 'rocker') this.rocking = h.id;
    if (q === 'light') for (const l of h.lamps) this.lamp.set(l, 1);
    if (q === 'slam') {
      const d = s.level.b.doors.find((o) => Math.hypot(o.x - at!.x, o.z - at!.z) < 0.1 && Math.abs(o.y - h.y) < 0.5);
      if (d) s.setDoor(d.id, false, 'friend');
    }
    if (q === 'vanish' && T?.c) {
      s.civ.remove(T.c);
      T.c = null;
      this.folk.splice(this.folk.indexOf(T), 1);
    }
    this.emit('scare', q, at!);
    return true;
  }
  private scares(dt: number): void {
    const S = this.scare,
      s = this.s;
    if (S) {
      S.t += dt;
      const see = s.inView(S.x, S.y + (S.c ? 1.4 : 0), S.z);
      S.seen ||= see;
      // Gestalten verschwinden, sobald man wegsieht oder zu nahe kommt
      const near = Math.hypot(S.x - s.player.x, S.z - s.player.z) < 1.9;
      if (S.c && S.seen && (!see || near)) S.t = 1e9;
      if (S.t < S.dur) return;
      if (S.c) s.civ.remove(S.c);
      if (S.k === 'rocker') this.rocking = -1;
      if (S.k === 'light') for (const l of this.list[S.home].lamps) this.lamp.set(l, 0);
      this.scare = null;
      this.scareT = HOMES.scare[0] + this.r() * (HOMES.scare[1] - HOMES.scare[0]);
      return;
    }
    if (!this.here || s.talk || s.danger || s.hidden >= 0 || s.ghosting || this.job) return;
    this.scareT -= dt;
    // Leere und unheimliche Wohnungen kommen schneller zur Sache
    if (this.here.type === 'empty' || this.here.type === 'uncanny') this.scareT -= dt * 0.8;
    if (this.scareT <= 0 && !this.haunt()) this.scareT = 4;
  }
  get ghostly(): boolean {
    return this.here?.type === 'empty' || this.here?.type === 'uncanny';
  }
  update(dt: number, i: InputFrame): void {
    this.riddleCd = Math.max(0, this.riddleCd - dt);
    if (this.plan > 0) this.plan -= dt;
    this.work(dt, i);
    if (!this.list.length) return;
    // Das Funkgeraet meldet sich von selbst, wenn die Streife nach ihm sucht und er sie nicht sieht
    const E = this.s.enemy;
    if (this.radio > 0) this.radio -= dt;
    else if ((this.bag.get('radio') ?? 0) > 0 && !this.s.canSee && E.visible && ['SEARCH', 'ALERT', 'CHASE'].includes(E.state)) {
      this.spend('radio');
      this.radio = HOMES.radio;
    }
    if (this.quiet) return;
    this.tenants(dt);
    this.scares(dt);
  }
  /** Zettel einer Wohnung */
  static noteOf(id: string): (typeof STORIES)[number] | undefined {
    return STORIES.find((q) => 'Z' + q.id === id);
  }
}
