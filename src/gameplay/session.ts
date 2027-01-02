import { Omens } from './omens';
import type { Dose } from './dose';
import { climbOf, isExtra } from '../levels/order';
import { BURST, Bursts } from './burst';
import { Topples } from './topple';
import { TOPPLE, type ToppleKind } from '../world/topple';
import { Bus } from '../engine/events';
import { angDiff, clamp, damp, rng, smooth, type Rng } from '../engine/math';
import type { BuiltLevel, L10n } from '../levels/types';
import type { DeviceKind, LockerDef, PosterSpot } from '../world/builder';
import type { Surface } from '../world/collision';
import { BODY, Militia, type PlayerView } from '../enemies/militia';
import { Player, SPRINT, stepNoise } from '../player/player';
import { Rounds } from './beat';
import { Dread } from './dread';
import { Folk } from './folk';
import { GHOST, SHOCK, Spirits, type SpiritEvent } from './spirits';
import { DIFF, STAGES, type Difficulty } from './difficulty';
import { BEAM, LANDING } from './pursuit';
import { freshSack, Satchel, type SackEvent } from './satchel';
import { ITEM, type ItemId } from '../story/items';
import { Flashlight, STUN_ANGLE, STUN_RANGE } from './flashlight';
import { activeMarkers, canCollect, collect, exitUnlocked, posterId, sanitize } from './progress';
import { SIRENS, type Fx, type SirenKind } from './stages';
import { Civilians, type Civilian } from './civilians';
import { compose, type NightDef, type Variant } from './night';
import { Buran, Gusts, Horn, makeRule, Valve, type CityRule, type RuleEvent, type RuleSign } from './rules';
import { answerTime, shortText, TalkClock, type Talk } from './talk';
import { farewell, gestureOf, holds, opening, reaction, type Know } from '../story/chat';
import { type Mission, type MissionHost, type MissionSave } from './mission';
import type { PaperId } from '../story/ask';
import { mods, NONE, type Loadout, type Mods } from './gear';
import { Friend, gain, type FriendSave } from './friend';
import { DAILY_ACT, Things } from './things';
import { Arbiter } from './arbiter';
import { Bureau, type BureauSave, type StateEvent } from './bureau';
import { freshMore, type MoreSave } from './more';
import { Homes, HOMES, type HomeEvent } from './homes';
import { HideWatch } from './hide';
import { Fate } from './fate';
import { ORDER_LINE, ORDERS } from './orders';
import { TurnWatch, type Scare, type TurnKind } from './turnplan';
import { aim as aimVault, hop, landing, VAULT, Vaults, type Leap, type VaultAim } from './vault';
import { Surveil, type WatchEvent } from './surveil';
import { Everyday, type LifeEvent } from './everyday';
import type { Volga } from './volga';
import { Hours } from './hours';
import { DemoPlay, type DemoFx } from './demo';
import { doorAt, RIDE, SHOT, type Film, type RideKind, ride } from './film';
import type { HintSrc } from '../enemies/militia';
import { choose, portals, type Plan } from '../enemies/plan';
import { HorrorDirector, type HorrorEvent, type HorrorHost } from './horror';
import { type Eye, HIT_TIME, Phantom } from '../enemies/phantom';
import { QuoteDeck } from '../story/quotes';

export interface InputFrame {
  mx: number;
  mz: number;
  lookX: number;
  lookY: number;
  sprint: boolean;
  crouch: boolean;
  interact: boolean;
  light: boolean;
  stun: boolean;
  /** E bzw. A wird gehalten */ holding?: boolean;
  /** Ersatzbatterie einlegen */ spare?: boolean;
  /** Schnellgriff 1 bis 3 */ quick?: 0 | 1 | 2 | 3;
  /** Gegenstand aus der offenen Tasche benutzen */ item?: ItemId;
  /** Antwort auf eine Ansprache: 1 bis 4, 0 oder fehlend = keine */ answer?: 0 | 1 | 2 | 3 | 4;
  /** Einzelner Druck auf Leertaste, A oder die Schaltflaeche: losreissen oder beiseiteschieben */ mash?: boolean;
  /** Mischa rufen: Auftragsmenue in Hoerweite */ ally?: boolean;
  /** Dieselbe Taste wird gehalten; zaehlt nur mit der Barrierehilfe `assist` */ mashing?: boolean;
  assist?: boolean;
}
export const NO_INPUT: InputFrame = {
  mx: 0,
  mz: 0,
  lookX: 0,
  lookY: 0,
  sprint: false,
  crouch: false,
  interact: false,
  light: false,
  stun: false,
};
/** Inszenierung des toedlichen Zugriffs. Genau eine je Tod. */
export type CaptureVariant = 'front' | 'behind' | 'stairs' | 'locker';
export type Opener = 'player' | 'enemy' | 'friend';
export type SessionState = 'playing' | 'capture' | 'gameover' | 'complete';
export interface Focus {
  kind: 'poster' | 'locker' | 'door' | 'battery' | 'device' | 'friend' | 'civ' | 'paper' | 'seat' | 'search' | 'item' | 'phone' | 'topple';
  id: number;
  key: string;
  /** Eigene Beschriftung statt eines Textschluessels */ text?: L10n;
  ok: boolean;
  x: number;
  y: number;
  z: number;
}
interface Spot {
  x: number;
  y: number;
  z: number;
}
export interface SessionEvents {
  collect: { id: string; n: number; total: number };
  stage: { n: number };
  /** Aufgabe der Zusatzkampagne weitergekommen oder zum ersten Mal gestellt */ goal: { phase: number; stage: number };
  mapUpdated: { active: string[] };
  exitUnlocked: object;
  hail: { x: number; y: number; z: number; kind: RideKind };
  hint: { key: string; dur?: number };
  inventory: { swap?: number };
  light: { on: boolean };
  /** Ueberstieg: go = er setzt an, land = drueben, jam = klemmt jetzt, free = wieder frei, no = geht gerade nicht */ vault: {
    e: 'go' | 'land' | 'jam' | 'free' | 'no';
    id: number;
    fast: boolean;
    x: number;
    y: number;
    z: number;
  };
  /** Schrankausbruch: hit = die Tuer hat jemanden getroffen */ burst: { id: number; hit: boolean; x: number; y: number; z: number };
  /** Umwerfbares Hindernis: go = kippt, hit = trifft jemanden, land = Aufschlag, heave = die Miliz raeumt, clear = frei */ topple: {
    e: 'go' | 'land' | 'hit' | 'heave' | 'clear';
    id: number;
    kind: ToppleKind;
    x: number;
    y: number;
    z: number;
  };
  /** Kleiner Hinweis oben rechts */ notice: { key: string; dur: number };
  /** Mischa ist gestorben */ fate: { x: number; y: number; z: number };
  /** Kurzer Schreck beim Umdrehen, ohne Kontrollverlust und ohne Schutzzeit */ scare: {
    k: Exclude<Scare, 'full'>;
    x: number;
    y: number;
    z: number;
  };
  lightDenied: { why: 'cooldown' | 'empty' | 'low' };
  stun: { energy: number; half: boolean };
  /** Der Strahl wird scharf gestellt, trifft (k 0..1) oder verfehlt sein Ziel */ beam: { k: 'on' | 'miss' };
  /** Handgemenge mit einem Buerger auf der Flucht */ clash: {
    k: 'trip' | 'grab';
    e: 'wind' | 'hit' | 'miss' | 'counter' | 'up';
    x: number;
    y: number;
    z: number;
  };
  /** Erscheinungen jenseits des stehenden Geistes */ spirit: SpiritEvent;
  /** Das Bild setzt fuer einen Lidschlag aus */ blink: { dur: number };
  /** Kleine Beobachtung ohne Spielwirkung */ mood: { k: string; x: number; y: number; z: number };
  step: { surface: Surface; sprint: boolean; crouch: boolean };
  enemyStep: { x: number; y: number; z: number; surface: Surface; run: boolean };
  enemy: { e: string; x: number; y: number; z: number };
  /** Neuer Sichtkontakt mit der Miliz: first = zum ersten Mal, turn = beim Umdrehen, close = sehr nah, again = wieder entdeckt. */
  look: { k: number; kind: 'first' | 'turn' | 'close' | 'again' };
  locker: { id: number; phase: 'enter' | 'in' | 'exit' };
  door: { id: number; open: boolean; by: Opener };
  doorLocked: object;
  battery: { id: number };
  fx: { fx: Fx; x: number; y: number; z: number };
  /** Ereignis der Regie (Kategorien A bis C) */ horror: HorrorEvent;
  ghost: { e: 'appear' | 'notice' | 'snap' | 'rush' | 'hit' | 'escaped' | 'missed' | 'gone'; x: number; y: number; z: number };
  /** Nach einem Geist: Nummer in QUOTES */ quote: { i: number };
  siren: { kind: SirenKind; x0: number; z0: number; x1: number; z1: number; cx: number; cz: number; dur: number; gain: number };
  /** Ereignis der Stadtregel, siehe rules.ts */ rule: RuleEvent;
  /** Eine Ansprache beginnt oder endet */ talk: { open: Talk | null; how: 'open' | 'a' | 'b' | 'time' | 'left' | 'danger' };
  /** Staatliche Ueberwachung, siehe bureau.ts */ state: StateEvent;
  /** Alltagsszenen, siehe everyday.ts */ life: LifeEvent;
  /** Ueberwachungsereignis, siehe surveil.ts */ watch: WatchEvent;
  /** Gesprochene Zeile einer Person am Ort; `who` bestimmt Stimme und Abmischung */
  line: {
    id: string;
    who: 'friend' | 'civ' | 'miliz';
    x: number;
    y: number;
    z: number;
    /** Wer spricht: laeuft er, laeuft die Stimme mit */ q: Spot;
  };
  /** Wohnungen: Suche, Funde, Bewohner, Schreckmomente (homes.ts) */ home: HomeEvent;
  /** Umhaengetasche: aufgenommen, benutzt, geworfen, geknallt */ sack: SackEvent;
  /** Die Schutzweste hat einen Griff abgefangen */ vest: { x: number; y: number; z: number };
  /** Mischas Batterie angenommen */ helped: { gain: number; which: 1 | 2 };
  /** Abdruck eines Vorfuehrenden im Schnee */ track: { x: number; y: number; z: number; yaw: number; left: boolean };
  /** Ein Zeuge hat den Beamten verstaendigt */ witness: { x: number; y: number; z: number };
  /** Hinweis auf die beiden Fluchtwege (ab 6/9) */ routes: object;
  /** Knapp entkommen */ escape: { n: number };
  /** Funk, Rufe und Rauschen der Miliz */ say: { id: SayId; mode: 'shout' | 'radio'; x: number; y: number; z: number };
  civLeft: { x: number; y: number; z: number };
  capture: { kind: 'touch' | 'locker'; variant: CaptureVariant };
  gameover: object;
  complete: object;
}
export type SayId = 'stoyat' | 'stoy' | 'on_zdes' | 'podezd' | 'vizhu' | 'ne_upusti' | 'dvor' | 'static';
export interface SessionOpts {
  difficulty?: Difficulty;
  seed?: number;
  collected?: Iterable<string>;
  batteries?: Iterable<number>;
  /** Stand eines geladenen Versuchs; fehlende Werte gelten als unbenutzt */
  energy?: number;
  misha?: Partial<FriendSave>;
  /** Zustaende seit 0.14 aus einem Zwischenstand */ more?: MoreSave;
  /** Mischas Schicksal: off = Erkundung mit abgeschalteter Gefahr, force = nur Tests und Testszenen */ fate?: {
    off?: boolean;
    force?: boolean;
  };
  /** Umdrehplan erzwingen (nur Tests und Testszenen) */ turns?: TurnKind;
  tally?: Partial<Tally>;
  gear?: Loadout;
  spent?: { spare: boolean; vest: boolean };
  /** Stelle des letzten Hinterhalts in dieser Stadt; sie kommt nicht zweimal hintereinander vor */ avoid?: string;
  /** Nur fuer Tests und Spieltest-Szenen: Hinterhalt vorgeben oder ausschliessen */ plan?: Plan | null;
  /** Stand der Aufgabe (Zusatzkampagne) */ mission?: MissionSave | null;
  /** Papiere, die von Anfang an in der Tasche stecken */ papers?: readonly PaperId[];
  /** Verdacht, Aussagen und Gedaechtnis eines geladenen Versuchs (seit 0.13) */ state?: Partial<BureauSave> | null;
  /** Gespraechseinstiege der vorigen Nacht; sie kommen nicht gleich wieder */ talked?: readonly string[];
  /** Was schon in der Sammlung liegt; fehlt die Angabe, liegt heute kein Sammlerstueck aus */ owned?: readonly string[];
  /** Nur fuer Tests: Regie, Geist oder Bewohner abschalten */ quiet?: boolean;
}
/** Gemessene Werte eines Versuchs fuer den Dienstschein. */
export interface Tally {
  /** Erfolgreiche Blendungen */ stuns: number;
  /** Jagden, in denen er auf unter 7 m herankam und doch abgehaengt wurde */ escapes: number;
  /** Ansprachen, die schon stattgefunden haben */ talks: number;
  /** Wie oft bzw. wie lange der Vorteil der Stadt genutzt wurde, je nach Regel in Malen oder Sekunden */ feat: number;
  /** Gefundene Gegenstaende, ohne Zettel (seit 0.17) */ items: number;
}
interface LampFx {
  t0: number;
  t1: number;
  kind: 'flicker' | 'out';
  set: Set<number>;
}
export const CAPTURE_TIME = 2.1;
/** Sekunden, die man E halten muss; ohne Eintrag genuegt ein Druck. */
export const HOLD: Partial<Record<DeviceKind, number>> = { valve: 0.9 };

/** Vollstaendige Spielsimulation eines Kapitels, ohne Rendering/DOM. Fester Zeitschritt durch den Aufrufer. */
export class GameSession {
  readonly bus = new Bus<SessionEvents>();
  /** Ausruestung dieses Laufs; steht nach dem Start fest */ readonly gear: Loadout;
  readonly mods: Mods;
  readonly spent: { spare: boolean; vest: boolean };
  readonly player: Player;
  readonly light: Flashlight;
  /** Alle Gegner. In den zehn Staedten genau einer, in Odessa zwei */ readonly foes: Militia[] = [];
  /** Der fuer den Spieler gerade wichtigste Gegner; bei nur einem immer derselbe */ enemy: Militia;
  readonly rng: Rng;
  get difficulty(): Difficulty {
    return this.o.difficulty ?? 'normal';
  }
  /** Strategische Streife */ readonly rounds: Rounds;
  /** Horrorereignisse mit Ablauf */ readonly dread: Dread;
  /** Geister: Varianten, Schrankgeister, Haeufigkeit */ readonly spirits: Spirits;
  /** Bevoelkerung: Begegnungen, Verfolgung, Beobachtungen */ readonly folk: Folk;
  state: SessionState = 'playing';
  time = 0;
  collected: Set<string>;
  stage: number;
  focus: Focus | null = null;
  hidden = -1;
  lockerT = 0;
  lockerPhase: 'none' | 'enter' | 'in' | 'exit' = 'none';
  lockerOpen: number[];
  lockerFrom = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  doorA: number[];
  doorOn: boolean[];
  /** Umhaengetasche */ readonly sack: Satchel;
  batteriesTaken = new Set<number>();
  threat = 0;
  canSee = false;
  captureT = 0;
  captureKind: 'touch' | 'locker' = 'touch';
  captureVariant: CaptureVariant = 'front';
  readonly tally: Tally;
  lampOut = 0;
  /** Startwert dieses Versuchs; bleibt beim Fortsetzen desselben Spielstands erhalten. */ readonly seed: number;
  readonly night: NightDef;
  readonly variant: Variant;
  readonly rule: CityRule;
  /** Erscheinungen, die nur dieser Stadt gehoeren (Kasan, Prypjat) */ readonly omen: Omens | null;
  readonly friend: Friend;
  readonly clock: TalkClock;
  talk: Talk | null = null;
  /** Mischas seltenes Schicksal */ readonly fate: Fate;
  /** Umdrehplan dieser Nacht */ readonly turn: TurnWatch;
  /** Wer hat den Einstieg in den Schrank gesehen? */ readonly hide: HideWatch;
  /** Fenster und niedrige Mauern */ readonly vaults: Vaults;
  /** Laufender Ueberstieg des Spielers */ leap: Leap | null = null;
  /** Kante vor dem Spieler, sofern er sie jetzt nehmen koennte */ edge:
    (VaultAim & { fast: boolean; wait: number; blocked: boolean }) | null = null;
  /** Halbe Bildwinkel der laufenden Anzeige (setzt die Darstellung); bestimmt nur, was als sichtbar gilt. */
  readonly fov = { w: 0.9, h: 0.62 };
  private readonly script: Fx[][];
  exitOpen = false;
  /** Das wartende Fahrzeug hat die Tuer geoeffnet */ hailed = false;
  readonly civ: Civilians;
  /** Informanten, Ermittler, Kontrollen */ readonly bureau: Bureau;
  /** Verhindert, dass zwei erzwungene Ereignisse zusammenfallen */ readonly arbiter: Arbiter;
  /** Ueberwachungsereignisse, Dienstwagen, auffindbare Papiere */ readonly surveil: Surveil;
  /** Arbeit, Ankuenfte und kleine Szenen der Stadt */ readonly everyday: Everyday;
  /** Wohnungen mit Funden, Bewohnern und Geheimnissen */ readonly homes: Homes;
  /** Umwerfbare Hindernisse */ readonly topples: Topples;
  /** Ausbruch aus dem Schrank */ readonly bursts: Bursts;
  private rushing = false;
  get volga(): Volga {
    return this.surveil.car;
  }
  /** Vorfuehrung der Stadtregel in den ersten Sekunden; null nach dem Laden und in Tests ohne Regie */ readonly demo: DemoPlay | null;
  readonly dir: HorrorDirector;
  readonly ghost: Phantom;
  private readonly deck: QuoteDeck;
  /** Sekunden Benommenheit nach einem Geist; die ersten drei bremsen den Spieler. */ daze = 0;
  /** Erloschene Fenster: Nummer -> Zeitpunkt, an dem wieder Licht brennt. */ readonly winOff = new Map<number, number>();
  private sayT = 6;
  /** Schrank, den die Miliz gerade durchsucht (leer). */ peek = { id: -1, t: 0 };
  private queue: { t: number; fx: Fx }[] = [];
  private fired = new Set<number>();
  private lampFx: LampFx[] = [];
  private dimmed = new Set<number>();
  private lookCd = 0;
  /** Sekunden ohne bzw. mit ununterbrochenem Sichtkontakt zur Miliz (Hysterese). */ private lookOff = 99;
  private lookOn = 0;
  private looks = 0;
  private lookNear = false;
  private turnRate = 0;
  private litCache = 1;
  private litT = 0;
  constructor(
    readonly level: BuiltLevel,
    readonly o: SessionOpts = {},
  ) {
    // eslint-disable-next-line @typescript-eslint/no-this-alias -- Lesezugriffe der Stadtregel auf den einen Spielstand
    const self = this,
      { b, def } = level,
      d = DIFF[o.difficulty ?? 'normal'];
    this.rng = rng((o.seed ?? def.seed) ^ 0x51f15e);
    this.gear = { ...(o.gear ?? NONE) };
    const G = (this.mods = mods(this.gear));
    this.spent = { spare: !!o.spent?.spare, vest: !!o.spent?.vest };
    this.player = new Player(d.stamina * G.stamina);
    this.player.gait = { walk: G.walk, sprint: G.sprint, regen: G.regen };
    this.light = new Flashlight(0.17 * d.drain * G.drain);
    this.collected = sanitize(def.num, o.collected ?? []);
    this.stage = this.collected.size;
    for (const i of o.batteries ?? []) this.batteriesTaken.add(i);
    if (o.energy !== undefined) this.light.energy = clamp(o.energy, 0, 100);
    this.tally = { stuns: 0, escapes: 0, talks: 0, feat: 0, items: 0, ...o.tally };
    const seed = (this.seed = o.seed ?? def.seed);
    this.night = def.night;
    this.variant = def.night.variants[Math.floor(rng(seed ^ 0x1f35)() * def.night.variants.length)];
    this.script = compose(def.night, rng(seed ^ 0x52a7), !!def.mission);
    const shut = (n: number): boolean =>
      (!this.exitOpen && level.sealed[n] === 1) ||
      (!!this.goal && level.nav.door[n] >= 0 && this.goal.shut(level.nav.door[n])) ||
      // Was wie ein Buecherregal aussieht, ist fuer niemanden ein Weg, bis es jemand verschoben hat
      (level.nav.door[n] >= 0 && !!self.homes?.hiddenShelf(level.nav.door[n]));
    this.topples = new Topples(this, o.more?.topple);
    this.bursts = new Bursts(this, o.more?.burst);
    const V = (this.vaults = new Vaults(b.vaults, o.more?.vaults, (e, id) => {
        const q = b.vaults[id];
        this.bus.emit('vault', { e, id, fast: false, x: q.x, y: q.y + q.h, z: q.z });
      })),
      over = {
        open: (id: number) => V.open(id),
        take: (id: number, who: string) => V.take(id, who),
        land: (id: number, who: string) => void V.land(id, who),
        h: (id: number) => b.vaults[id].h,
      };
    this.friend = new Friend(level, def.night.start, def.night.friend, {
      vault: over,
      closed: shut,
      doorOpen: (i) => this.doorOn[i],
      doorLocked: (i) =>
        (b.doors[i].locked === 'exit' && !this.leads(i)) ||
        (b.doors[i].locked === 'gate' && !this.doorOn[i]) ||
        this.homes.shut(i) ||
        this.homes.hiddenShelf(i),
      openDoor: (i) => this.setDoor(i, true, 'friend'),
    });
    this.friend.restore(o.misha, this.collected.size);
    this.friend.say = (id) => this.speak(id, 'friend', this.friend);
    // Nur wo sein Platz wirklich an einem Hauseingang liegt, sagt er das auch
    this.friend.atDoor = b.doors.some((q) => Math.hypot(q.x - this.friend.start.x, q.z - this.friend.start.z) < 6.5);
    this.friend.lastCall = def.num === 7 ? 'BEG_07' : 'MISCHA_03';
    this.clock = new TalkClock(seed);
    this.clock.left = Math.max(0, 2 - this.tally.talks);
    this.lockerOpen = b.lockers.map(() => 0);
    this.doorA = b.doors.map(() => 0);
    this.doorOn = b.doors.map(() => false);
    b.exit = b.exits[0] ?? b.exit;
    for (const q of b.doors) b.col.boxes[q.box].on = true;
    const officer = (k: number): Militia => {
      const dice = k ? rng(seed ^ 0x7a31) : this.rng;
      const E: Militia = new Militia(
        {
          col: b.col,
          inside: (id) => this.hidden === id,
          alarm: () => this.bureau.errors,
          // Ausser im Albtraum bleibt der Sprint immer schneller als die Jagd
          cap: o.difficulty === 'hard' ? undefined : SPRINT * 0.975,
          top: SPRINT,
          level: o.difficulty ?? 'normal',
          plot: () => this.rounds.next(E, dice),
          left: (q) => this.rounds.left(E, q),
          targets: () => this.rounds.current,
          gates: () => this.rounds.gates,
          covered: (id) => this.homes.covers(id),
          litter: this.topples,
          vault: over,
          nav: level.nav,
          rng: dice,
          lockers: b.lockers,
          watch: b.watch,
          patrol: b.patrol,
          get exit() {
            return b.exit;
          },
          lamps: b.lamps.filter((l) => l.kind === 'street'),
          doors: b.doors.filter((q) => !q.locked),
          mods: {
            sight: (def.mods?.sight ?? 1) * climbOf(def.num),
            hearing: (def.mods?.hearing ?? 1) * climbOf(def.num),
            speed: def.mods?.speed ?? 1,
          },
          doorOpen: (i) => this.doorOn[i],
          // Die Miliz hat Schluessel zu jeder Wohnung; nur von den Regalen weiss sie nichts
          doorLocked: (i) =>
            (b.doors[i].locked === 'exit' && !this.leads(i)) ||
            (b.doors[i].locked === 'gate' && !this.doorOn[i]) ||
            this.homes.hiddenShelf(i),
          closed: shut,
          veil: (ax, ay, az, bx, by, bz) => this.rule.veil(ax, ay, az, bx, by, bz),
          beat: () => this.beat(E),
          portals: (z) => portals(level, z),
          open: (P) => P.kind === 'locker' || this.active.includes(posterId(def.num, P.ref)),
          flash: () => this.light.stunReady,
          first: this.variant.first.map(([x, z]) => ({ x, z })),
          openDoor: (i) => this.setDoor(i, true, 'enemy'),
          emit: (e, q) => this.enemyEvent(e, q, E),
        },
        STAGES[this.stage],
        d,
      );
      E.tag = 'foe' + k;
      return E;
    };
    this.foes.push(officer(0));
    if (def.night.pair) this.foes.push(officer(1));
    this.enemy = this.foes[0];
    this.enemy.plan = o.plan !== undefined ? o.plan : o.quiet ? null : choose(level, seed, o.avoid);
    this.civ = new Civilians(level, seed, o.quiet || def.night.deserted ? 0 : (def.civil ?? 0.8), this.variant.folk, def.night.haunts);
    if (def.night.guise === 'unknown') for (const E of this.foes) E.visor = 1.45;
    this.rounds = new Rounds(this);
    this.arbiter = new Arbiter(this);
    this.bureau = new Bureau(this, seed, o.difficulty ?? 'normal', o.state);
    this.homes = new Homes(this, seed, o.more?.homes, o.quiet);
    this.sack = new Satchel(this, o.more?.sack ?? freshSack());
    if (!o.more?.sack) {
      // Ausruestung „Reservebatterie“ und Staende von vor 0.17: Was damals lose Batterie war, liegt jetzt in der Tasche
      const n = (this.mods.spare && !this.spent.spare ? 1 : 0) + (this.homes.bag.get('spare') ?? 0);
      if (n) this.sack.add('battery', n, true);
      this.homes.bag.delete('spare');
    }
    this.bureau.errors = this.warned = o.more?.errors ?? 0;
    this.folk = new Folk(this, this.bureau, seed);
    this.spirits = new Spirits(this, seed);
    this.dread = new Dread(this);
    this.civ.stance = (c) => {
      if (c.ctl) return 'busy';
      return this.folk.stance(c) === 'afraid' ? 'afraid' : 'watch';
    };
    this.civ.gate = {
      ok: (i) => !b.doors[i].locked && !this.homes.shut(i) && !this.homes.hiddenShelf(i),
      open: (i) => this.setDoor(i, true, 'friend'),
    };
    this.hide = new HideWatch(this);
    this.turn = new TurnWatch(seed, o.turns);
    this.fate = new Fate(this, seed, o.more ?? freshMore(), o.fate);
    this.friend.tell = (key) => this.bus.emit('notice', { key, dur: 3 });
    this.friend.free = (id) =>
      this.hidden !== id &&
      this.peek.id !== id &&
      this.hide.pry?.id !== id &&
      !this.foes.some((E) => (E.closed && E.lockerId === id) || (E.plan?.kind === 'locker' && E.plan.ref === id));
    this.surveil = new Surveil(this, this.bureau, seed, o.state?.found);
    this.everyday = new Everyday(this, seed);
    for (const q of o.papers ?? []) if (!this.bureau.papers.includes(q)) this.bureau.papers.push(q);
    if (!o.quiet) this.civ.cast = this.bureau.cast;
    this.civ.mole = !!this.bureau.prof.crowd;
    this.civ.onSay = (c, id, seen) => {
      // Eine Warnung vor dem Beamten gibt es nur, wenn sie stimmt
      this.speak(id.startsWith('WARNUNG') && !holds(id, this.know(c)) ? farewell(c) : id, 'civ', c);
      if (seen && this.state === 'playing') {
        // Gemeldet wird nur, was beobachtet wurde: Ort und Laufrichtung in diesem Moment
        this.bus.emit('witness', { x: c.x, y: c.y, z: c.z });
        const v = Math.hypot(seen.dx, seen.dz),
          k = v > 0.8 ? 4 / v : 0,
          q = level.nav.nearest(seen.x + seen.dx * k, seen.y, seen.z + seen.dz * k, 3),
          N = level.nav,
          to = q >= 0 && !level.sealed[q] ? { x: N.x[q], y: N.y[q], z: N.z[q] } : seen,
          ask = def.night.rule === 'crowd' ? { x: c.x + Math.sin(c.yaw) * 1.4, y: c.y, z: c.z + Math.cos(c.yaw) * 1.4 } : null;
        if (this.enemy.dist(c) < 75) this.enemy.tell('witness', to.x, to.y, to.z, ask);
      }
    };
    this.omen = def.night.omens ? new Omens(this, def.night.omens, rng(seed ^ 0x0e3)) : null;
    this.civ.onlookers = o.quiet || def.night.deserted ? 0 : def.night.rule === 'crowd' ? 4 : 2;
    this.civ.spots = o.quiet ? [] : b.devices.filter((q) => q.kind === 'water').map((q) => ({ x: q.x, y: q.y - 1, z: q.z }));
    this.civ.onLeave = (c) => this.bus.emit('civLeft', { x: c.x, y: c.y, z: c.z });
    const host: MissionHost = {
      level,
      player: this.player,
      get enemy() {
        return self.enemy;
      },
      foes: this.foes,
      friend: this.friend,
      seed,
      noise: (x, y, z, r) => this.heard(x, y, z, r),
      gate: (id, open) => this.gate(id, open),
      view: () => this.view(),
      say: (id, who, q) => this.speak(id, who, q),
      get life() {
        return self.everyday;
      },
      guard: (at) => this.bureau.guard(at),
      quiet: !!o.quiet,
      get omen() {
        return self.omen;
      },
      get aided() {
        return self.friend.first;
      },
      civ: this.civ,
      get time() {
        return self.time;
      },
      get stage() {
        return self.stage;
      },
      get hidden() {
        return self.hidden;
      },
      get lit() {
        return self.litCache;
      },
      get lightOn() {
        return self.light.on && self.lampOut <= 0;
      },
      emit: (e) => {
        // Zaehlbare Vorteile: Spur verloren, Leitung geoeffnet, Alarm geglaubt, Dienstplan gelesen
        if (e.k === 'trailLost' || (e.k === 'use' && this.stage > 0 && this.night.rule === 'valve') || e.k === 'believed' || e.k === 'plan')
          this.tally.feat++;
        // Ein Posten in Kasan hat ihn gemeldet: Das steht in der Akte wie ein verbotener Bereich
        if (e.k === 'post' && e.phase === 'report') this.bureau.susp.add('restricted', this.time);
        this.bus.emit('rule', e);
      },
    };
    const more = o.more ?? freshMore();
    this.foes.forEach((E, i) => (E.blind = more.blind[i] === 1));
    this.goal = def.mission ? def.mission(host, def.night, this.variant, seed) : null;
    this.rule = this.goal ?? makeRule(host, def.night, this.variant, seed);
    if (this.goal) {
      if (o.mission) this.goal.restore(o.mission);
      this.stage = this.goal.stage;
      for (let i = 1; i <= this.stage; i++) this.fired.add(i);
      this.friend.restore(o.misha, this.stage);
    }
    if (o.more) {
      this.friend.resume(o.more.order, o.more.spot, o.more.fate);
      if (o.more.fate === 2) this.fate.bonus();
    }
    this.demo =
      o.quiet || this.stage > 0 || o.plan !== undefined || !def.night.demo
        ? null
        : new DemoPlay(
            {
              level,
              enemy: this.enemy,
              civ: this.civ,
              fx: (k, x, y, z) => this.demoFx(k, x, y, z),
              print: (x, y, z, yaw, left) => this.bus.emit('track', { x, y, z, yaw, left }),
              signal: () => (this.rule instanceof Horn ? this.rule.phase() : ''),
            },
            def.night.demo,
          );
    this.hours = new Hours(level, seed);
    this.small = new Things(level, {
      get time() {
        return self.time;
      },
      noise: (x, y, z, q) => this.heard(x, y, z, q),
      box: (id, on) => void (b.col.boxes[id].on = on),
      sfx: (id, q, gain, cue = '') => this.bus.emit('rule', { k: 'act', id, x: q.x, y: q.y, z: q.z, gain, cue }),
      turn: (x, z, q) => {
        // Der naechste Bewohner bleibt kurz stehen und sieht her
        const c = this.civ.list
          .filter((v) => v.act === 'none' && !v.flee && v.role !== 'actor' && Math.hypot(v.x - x, v.z - z) < q)
          .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
        if (!c) return;
        this.civ.start(c, 'chat');
        c.at = { x, z };
        c.gesture = 'point';
        this.words.push({ t: this.time + 2.6, c, id: '', last: false });
      },
    });
    this.dir = new HorrorDirector(level, seed);
    this.deck = new QuoteDeck(rng(seed ^ 0x3b9));
    const street = b.lamps.map((l) => (l.kind === 'street' && l.group === '' ? l : { x: 1e9, z: 1e9 }));
    this.ghost = new Phantom({
      col: b.col,
      nav: level.nav,
      rng: rng(seed ^ 0x91d5),
      vis: def.env.vis,
      lamps: street,
      keep: [
        ...b.posters.map((q) => ({ x: q.x, z: q.z, r: 2.6 })),
        ...b.lockers.map((q) => ({ x: q.x, z: q.z, r: 1.6 })),
        { x: b.exit.x, z: b.exit.z, r: 8 },
        { x: this.friend.start.x, z: this.friend.start.z, r: 6 },
        { x: this.friend.meetAt.x, z: this.friend.meetAt.z, r: 6 },
      ],
      closed: shut,
      militia: () => (this.enemy.visible ? this.enemy : null),
      emit: (e) => this.ghostEvent(e),
    });
    this.player.place(b.spawn.x, b.spawn.y, b.spawn.z, b.spawn.yaw ?? 0);
    if (this.goal ? this.stage >= 9 : exitUnlocked(def.num, this.collected)) {
      this.unlock();
    }
    if (this.stage > 0) for (const E of this.foes) E.setStage(this.stage, STAGES[this.stage]);
    this.dir.extra = isExtra(def.num);
    if (!o.quiet) {
      this.dir.open();
      if (this.stage >= 3) this.dir.arm(12);
    }
    this.places();
  }
  /** Erfolgreiche Blendungen dieses Versuchs. */
  get stuns(): number {
    return this.tally.stuns;
  }
  get num(): number {
    return this.level.def.num;
  }
  get active(): string[] {
    return this.goal ? [] : activeMarkers(this.num, this.collected);
  }
  /** Alle Aufgaben erfuellt, die Flucht hat begonnen (oder beginnt gleich). */
  get done(): boolean {
    return this.exitOpen || this.stage >= 9;
  }
  spot(id: string): PosterSpot {
    return this.level.b.posters.find((p) => posterId(this.num, p.n) === id)!;
  }
  view(E = this.enemy): PlayerView {
    const p = this.player;
    return {
      x: p.x,
      y: p.y,
      z: p.z,
      yaw: p.yaw,
      height: p.height,
      crouch: p.crouch,
      sprinting: p.sprinting,
      lightOn: this.light.on,
      hidden: this.hidden >= 0 && this.lockerPhase !== 'exit',
      lit: this.litCache * this.rule.sight(E.dist(p)),
      speed: p.speed,
      vx: p.vx,
      vz: p.vz,
      zone: p.zone,
    };
  }

  /** Gewaehlter Ausgang: 0 oder, wenn die Aufgabe ihn freigelegt hat, 1 */ way = 0;
  /** Abfahrt zu diesem Ausgang */
  get film(): Film {
    return (this.way && this.night.film2) || this.night.film;
  }
  /** Fuehrt dieses Tor heute hinaus? */
  private leads(door: number): boolean {
    return this.exitOpen && (this.level.b.doors[door].way ?? 0) === this.way;
  }
  /** Der Weg ist frei. Gibt es zwei Ausgaenge, oeffnet sich nur der, den die Aufgabe vorbereitet hat. */
  private unlock(): void {
    const b = this.level.b;
    this.way = b.exits.length > 1 ? (this.goal?.way ?? 0) : 0;
    b.exit = b.exits[this.way] ?? b.exit;
    this.exitOpen = true;
    for (const q of b.doors) if (q.locked === 'exit' && (q.way ?? 0) === this.way) this.setDoor(q.id, true, 'enemy');
  }
  /** Geraeusch an alle Gegner. */
  private heard(x: number, y: number, z: number, r: number): void {
    for (const E of this.foes) E.hear(x, y, z, r, this.view(E));
  }
  private gate(id: number, open: boolean): void {
    this.doorOn[id] = open;
    this.level.b.col.boxes[this.level.b.doors[id].box].on = !open;
  }
  /** Bei zwei Beamten: Anzeige, Ton und Regie folgen dem, der gerade gefaehrlicher oder deutlich naeher ist. */
  private relevant(): void {
    if (this.foes.length < 2) return;
    const w = (E: Militia): number => (E.visible ? E.dist(this.player) : 400) - (E.dangerous ? 200 : 0) - (E === this.enemy ? 5 : 0);
    this.enemy = this.foes.reduce((a, b) => (w(b) < w(a) ? b : a));
  }
  /** Fortschritt der Aufgabe uebernehmen: Stufe, Mischa, Ereignisse und Anzeige haengen an einer einzigen Zahl. */
  private advance(): void {
    const g = this.goal!,
      old = this.stage,
      n = g.stage,
      key = `${g.phase}|${g.count[0]}`;
    if (n > old) {
      this.stage = n;
      this.demo?.end();
      for (const E of this.foes) E.setStage(n, STAGES[n]);
      this.friend.setCount(n, this.friend.dist(this.player) < 14);
      for (let k = old + 1; k <= n; k++)
        if (!this.fired.has(k)) {
          this.fired.add(k);
          for (const fx of this.script[k - 1]) this.queue.push({ t: this.time + fx.at + (n - k) * 7, fx });
        }
      if (old < 1)
        this.foes.forEach((E, i) => {
          // Dienstbeginn ausser Sicht und weit genug weg; zwei Beamte beginnen an verschiedenen Orten
          const Q = [...this.variant.first, ...this.variant.beat]
            .map(([x, z]) => ({ x, y: this.level.b.baseH(x, z) + 0.2, z }))
            .filter((q) => Math.hypot(q.x - this.player.x, q.z - this.player.z) > 20 && !this.inView(q.x, q.y + 1.5, q.z));
          // Der Unbekannte tritt nicht zum Dienst an: Er beobachtet erst aus der Ferne
          if (Q.length && !this.night.deserted) E.duty(Q[i % Q.length]);
        });
      if (n >= 3) this.report(false);
      this.bus.emit('stage', { n });
      this.places();
    }
    if (key !== this.goalSeen) {
      const first = this.goalSeen === '';
      this.goalSeen = key;
      if (!first || !this.o.mission) this.bus.emit('goal', { phase: g.phase, stage: n });
      // Zusatznacht: hoechstens an einem der spaeteren Auftragspunkte, nie an erfundenen Plakaten
      if (!first && n >= 3 && n < 9 && this.turn.plan.kind !== 'none' && [...this.turn.plan.at][0] === n) this.turn.arm(n, this.player.yaw);
      this.bus.emit('mapUpdated', { active: g.marks.map((q) => q.id) });
    }
  }

  tick(dt: number, i: InputFrame): void {
    if (this.state === 'gameover' || this.state === 'complete') return;
    this.time += dt;
    this.doorAnim(dt);
    if (this.state === 'capture') {
      this.captureT += dt;
      this.enemy.t += dt;
      if (this.captureT >= CAPTURE_TIME) {
        this.state = 'gameover';
        this.bus.emit('gameover', {});
      }
      return;
    }
    const p = this.player,
      b = this.level.b;
    this.arbiter.tick();
    this.vaults.tick(dt);
    i = this.climb(i);
    // Im Bann des Schranks: Fuer einen Atemzug gehorcht der Koerper nicht
    if (this.spirits.closet)
      i = { ...i, mx: 0, mz: 0, sprint: false, lookX: i.lookX * 0.15, lookY: i.lookY * 0.15, interact: false, light: false, stun: false };
    this.recoiling(dt);
    // Festgehalten, im Verhoer oder beim Schieben: die Ueberwachung entscheidet, was von der Eingabe uebrig bleibt
    i = this.bureau.filter(dt, i);
    if ((this.state as SessionState) !== 'playing') return;
    this.quoteDue();
    this.light.update(dt, !!this.beam);
    if (this.lampOut > 0) this.lampOut -= dt;
    this.lookCd = Math.max(0, this.lookCd - dt);
    this.turnRate = damp(this.turnRate, Math.abs(i.lookX) / dt, 7, dt);
    if (this.peek.t > 0) this.peek.t -= dt;
    // --- Spielerzustand: frei ODER im Schrank, nie beides
    if (this.hidden >= 0) this.lockerTick(dt, i);
    else {
      p.look(i.lookX, i.lookY);
      if (this.leap) this.leaping(dt);
      else if (this.goal?.carry(dt, i)) {
        // Die Kabine bewegt ihn; Laufen und Schritte ruhen
      } else if (p.update(dt, i, b.col)) {
        const r =
          stepNoise(p.surface, p.sprinting, p.crouch) * this.rule.noise() * this.mods.steps * this.sack.hush * this.everyday.hush(p.x, p.z);
        this.bus.emit('step', { surface: p.surface, sprint: p.sprinting, crouch: p.crouch > 0.4 });
        this.rule.step(p.surface, p.sprinting);
        if (r > 6.5) this.loud = { x: p.x, y: p.y, z: p.z, t: this.time };
        this.heard(p.x, p.y, p.z, r);
      }
      if (!this.leap) this.bureau.body();
    }
    if (this.state !== 'playing') return;
    this.style.sprint += p.sprinting ? dt : 0;
    // Zeitliche Vorteile: Horn, Menge, Dunkelheit
    if ((['horn', 'crowd', 'gusts'] as string[]).includes(this.night.rule) && this.rule.sign()?.good && p.speed > 0.5)
      this.tally.feat += dt;
    this.style.light += this.light.on && this.lampOut <= 0 && p.zone === 0 ? dt : 0;
    if (this.light.on && p.zone === 0) this.shone = { x: p.x, y: p.y, z: p.z, t: this.time };
    this.focus = this.hidden >= 0 || this.bureau.pinned || this.leap ? null : this.findFocus();
    this.homes.update(dt, i);
    this.pending();
    this.holding(dt, i);
    this.calling(dt, i);
    if (this.talk && i.answer) this.reply(i.answer);
    else if (this.hidden >= 0 && i.mash && this.lockerPhase === 'in' && this.bursts.able) {
      // Controller und Touch haben dafuer eine eigene Taste (Schieben)
      this.rushing = true;
      this.interact();
    } else if (i.interact && !this.bureau.pinned && !this.homes.job && !this.searched) {
      // Umschalt und E: mit Schwung hinaus
      this.rushing = i.sprint;
      this.interact();
    }
    this.searched = !!this.homes.job;
    this.topples.update(dt);
    if (i.light || i.stun) this.lamp(i.stun && !i.light);
    this.beaming(dt);
    this.rounds.update(dt);
    if (i.spare) this.sack.use(this.sack.count('battery') || !this.sack.count('cell50') ? 'battery' : 'cell50');
    this.sack.update(dt, i);
    this.litT -= dt;
    if (this.litT <= 0) {
      this.litT = 0.25;
      this.litCache = this.exposure();
    }
    // --- Gegner
    this.rule.update(dt);
    this.small.update(dt);
    this.hours.at(this.stage, this.time);
    if (this.goal) this.advance();
    this.demo?.update(dt, this.time, p);
    this.relevant();
    this.canSee = this.enemyVisible(this.enemy);
    for (const E of [...this.foes]) {
      if (this.daze > 0 || this.ghosting || this.spirits.closet) E.grace = Math.max(E.grace, 0.6);
      // Waehrend eines erzwungenen Verhoers oder Griffs kann ihn die Miliz nicht toeten
      if (this.bureau.pinned) E.grace = Math.max(E.grace, 1.2);
      E.update(dt, this.view(E), E === this.enemy ? this.canSee : this.enemyVisible(E));
      if (this.state !== 'playing') return;
    }
    this.pursuit();
    for (const E of this.foes) this.separate(E);
    this.people(dt);
    if (!this.night.deserted) {
      if (!this.o.quiet || this.bureau.agents.length) this.bureau.update(dt);
      this.folk.update(dt, this.exitOpen || this.stage >= 9);
    }
    this.hide.update(dt);
    if (!this.o.quiet || this.o.fate?.force) this.fate.update(dt);
    if (!this.o.quiet) this.omen?.update(dt, this.stage < 9 && this.time > 25 && (!this.goal || this.stage >= 2));
    if (!this.o.quiet && !this.night.deserted) this.surveil.update(dt);
    this.everyday.update(dt);
    this.look(dt);
    if (!this.o.quiet) this.haunt(dt);
    this.chatter(dt);
    this.runFx();
    const E = this.enemy,
      d = E.dist(p),
      T =
        E.state === 'CHASE' || (E.state === 'LOCKER_INVESTIGATE' && E.dangerous)
          ? clamp(1.15 - d / 30, 0.45, 1)
          : E.state === 'ALERT'
            ? 0.7
            : E.state === 'SEARCH'
              ? clamp(0.55 - d / 60, 0.1, 0.5)
              : E.visible
                ? clamp(0.3 - d / 90, 0, 0.3)
                : 0;
    this.threat = damp(this.threat, T, T > this.threat ? 3 : 0.5, dt);
    if (this.exitOpen) {
      if (!this.hailed) {
        // Der Fahrer sieht ihn kommen und macht die Tuer auf
        const d = doorAt(this.film, 1);
        if (Math.hypot(p.x - d.x, p.z - d.z) < 13 || Math.hypot(p.x - b.exit.x, p.z - b.exit.z) < 7) {
          this.hailed = true;
          this.bus.emit('hail', { x: d.x, y: p.y + 1, z: d.z, kind: this.film.kind });
        }
      }
      if (this.hidden < 0 && Math.hypot(p.x - b.exit.x, p.z - b.exit.z) < b.exit.r && Math.abs(p.y - b.exit.y) < 1.6) this.finish();
    }
  }
  // ---------------------------------------------------------------- Fenster und niedrige Mauern
  /**
   * Leertaste an einer Kante. Rangfolge: Griff, bindendes Gespraech, dann was der Blick genauer trifft: ein Mensch im Weg oder
   * der Ueberstieg. Waehrend des Steigens gehoert ihm die ganze Eingabe, nur der Blick bleibt frei.
   */
  private climb(i: InputFrame): InputFrame {
    const p = this.player;
    if (this.leap)
      return {
        ...i,
        mx: 0,
        mz: 0,
        lookX: i.lookX * 0.5,
        lookY: i.lookY * 0.5,
        sprint: false,
        crouch: false,
        interact: false,
        light: false,
        stun: false,
        mash: false,
        answer: 0,
      };
    this.edge = null;
    if (this.hidden >= 0 || this.bureau.pinned || this.goal?.riding || this.daze > 2.6) return i;
    const a = aimVault(this.level.b.vaults, p);
    if (!a) return i;
    const v = this.level.b.vaults[a.id],
      to = landing(v, a.side, a.off),
      blocked =
        !this.vaults.open(a.id) ||
        !this.level.b.col.clear(to.x, to.z, 0.27, to.y + 0.02, 1.7).ok ||
        [...this.foes.filter((E) => E.visible), this.friend, ...this.civ.list].some(
          (q) => Math.hypot(q.x - to.x, q.z - to.z) < 0.62 && Math.abs(q.y - to.y) < 1.2,
        );
    this.edge = { ...a, fast: p.sprinting && p.speed > 3, wait: this.vaults.st[a.id].lock, blocked };
    if (!i.mash) return i;
    const c = this.bureau.pushable;
    if (c) {
      const f = p.forward(),
        k =
          ((c.x - p.x) * f[0] + (c.z - p.z) * f[2]) /
          (Math.max(0.01, Math.hypot(c.x - p.x, c.z - p.z)) * Math.max(0.01, Math.hypot(f[0], f[2])));
      if (Math.acos(clamp(k, -1, 1)) < a.angle) return i;
    }
    if (blocked || !this.vaults.take(a.id, 'player')) {
      this.bus.emit('vault', { e: 'no', id: a.id, fast: false, x: v.x, y: v.y + v.h, z: v.z });
      return { ...i, mash: false };
    }
    const fast = this.edge.fast;
    this.leap = { id: a.id, from: { x: p.x, y: p.y, z: p.z }, to, h: v.h, t: 0, dur: fast ? VAULT.fast : VAULT.quiet, fast };
    this.edge = null;
    if (this.talk && !this.talk.opts) this.endTalk('left');
    this.bus.emit('vault', { e: 'go', id: a.id, fast, x: v.x, y: v.y + v.h, z: v.z });
    return { ...i, mx: 0, mz: 0, sprint: false, mash: false, interact: false };
  }
  /** Lief im letzten Schritt noch eine Suche? Der Druck, der sie abbricht, loest nichts Neues aus */ private searched = false;
  private waits: { t: number; f: () => void }[] = [];
  /** Etwas in `sec` Spielsekunden tun */
  later(sec: number, f: () => void): void {
    this.waits.push({ t: this.time + sec, f });
  }
  private pending(): void {
    if (!this.waits.length) return;
    const due = this.waits.filter((w) => w.t <= this.time);
    if (!due.length) return;
    this.waits = this.waits.filter((w) => w.t > this.time);
    for (const w of due) w.f();
  }
  /** Geraeusch an einem Ort, das alle Gegner hoeren koennen */
  clatter(x: number, y: number, z: number, r: number): void {
    this.heard(x, y, z, r);
  }
  /** Eigene Ueberstiege in diesem Lauf */ climbed = 0;
  private leaping(dt: number): void {
    const L = this.leap!,
      p = this.player,
      c = this.level.b.col;
    L.t += dt;
    const q = hop(L);
    p.x = q.x;
    p.z = q.z;
    p.y = q.y;
    // Die Augen heben sich weniger als die Fuesse: er zieht die Knie an und bleibt unter dem Fensterrahmen
    p.vy = q.y + q.lift * 0.42;
    p.crouch = damp(p.crouch, q.k * 0.55, 14, dt);
    p.vx = p.vz = 0;
    p.speed = L.fast ? 3 : 1;
    p.sprinting = false;
    for (const E of this.foes) E.grace = Math.max(E.grace, 0.15);
    if (L.t < L.dur) return;
    this.leap = null;
    // Drueben ist wider Erwarten kein Platz: zurueck auf den sicheren Ausgangspunkt, nie in eine Wand
    const ok = c.clear(L.to.x, L.to.z, 0.25, L.to.y + 0.02, 1.6).ok,
      e = ok ? L.to : L.from,
      g = c.ground(e.x, e.z, e.y + 0.3, 0.5);
    p.x = e.x;
    p.z = e.z;
    p.y = p.vy = Math.abs(g.y - e.y) < 0.6 ? g.y : e.y;
    p.zone = g.zone;
    p.surface = g.surface;
    if (!ok) {
      this.vaults.drop(L.id, 'player');
      return;
    }
    for (const E of this.foes) E.mark(p.x, p.y, p.z, 9);
    if (L.fast) {
      const k = 1.7 / Math.max(0.1, Math.hypot(L.to.x - L.from.x, L.to.z - L.from.z));
      p.vx = (L.to.x - L.from.x) * k;
      p.vz = (L.to.z - L.from.z) * k;
    }
    this.climbed++;
    this.friend.replan();
    this.bus.emit('vault', { e: 'land', id: L.id, fast: L.fast, x: p.x, y: p.y, z: p.z });
    this.vaults.land(L.id, 'player');
    if (L.fast) {
      // Schnell heisst laut: Wer in Hoerweite ist, kommt nachsehen. Bis 0.16 erfuhr es jeder Beamte der Stadt, gleich wie weit weg
      this.heard(p.x, p.y, p.z, LANDING);
      this.loud = { x: p.x, y: p.y, z: p.z, t: this.time };
    } else this.heard(p.x, p.y, p.z, 2.4 * this.mods.steps);
  }
  private lastWord = false;
  /** Wurde der Spieler bis zuletzt gejagt? Dann kommt die Miliz an der Haltestelle zu spaet */ late = false;
  private run: { p: { x: number; y: number; z: number }[]; l: number } | null = null;
  /**
   * Abfahrt zur Filmzeit `t`: Mischa haelt die Tuer, steigt vor dem Spieler ein und sagt den letzten Satz; hinten tritt der Beamte
   * aus dem Licht des Ausgangs und laeuft dem Fahrzeug nach. Uhr, Miliz-KI und Ereignisse stehen dabei still.
   */
  epilogue(dt: number, t: number): void {
    if (this.state !== 'complete') return;
    const F = this.friend,
      f = this.film,
      R = RIDE[f.kind],
      b = this.level.b,
      base = f.y ?? b.baseH(f.board[0], f.board[1]),
      out = doorAt(f, 0.28),
      step = doorAt(f, -0.55),
      c = Math.cos(f.board[2]),
      s = Math.sin(f.board[2]),
      k = smooth(0.9, 1.8, t),
      // Er steht seitlich neben der Oeffnung, gibt sie frei und geht dann nach hinten durch
      sx = out.x - c * 0.98 * (1 - k),
      sz = out.z + s * 0.98 * (1 - k),
      deep = f.kind === 'car' || f.kind === 'truck' ? 0 : 1.7 * smooth(1.7, 2.6, t);
    let x = sx + (step.x - sx) * k - c * deep,
      z = sz + (step.z - sz) * k + s * deep,
      y = (f.y === undefined ? b.baseH(x, z) : Math.max(b.baseH(out.x, out.z), base + R.step)) * (1 - k) + (base + R.step) * k,
      yaw = t < 0.9 ? Math.atan2(this.player.x - x, this.player.z - z) : Math.atan2(step.x - out.x - c * deep, step.z - out.z + s * deep);
    if (t >= SHOT.inside) {
      // Neben der Rueckbank, dem Fenster zugewandt
      const lx = R.seat[0] + (f.kind === 'car' ? 0.15 : 1.15),
        lz = -f.side * (f.kind === 'car' ? 0.42 : 0.05),
        // Er faehrt mit
        p = ride(f, t),
        pc = Math.cos(p.h),
        ps = Math.sin(p.h);
      x = p.x + lx * pc + lz * ps;
      z = p.z - lx * ps + lz * pc;
      y = base + R.step - (f.kind === 'car' ? 0.62 : 0);
      yaw = Math.atan2(b.exit.x - x, b.exit.z - z);
    }
    if (F.absent) {
      // Leerer Platz neben dem Spieler und ein eigener stiller Satz
      F.speed = F.wave = 0;
      if (t >= 4.4 && !this.lastWord) {
        this.lastWord = true;
        this.bus.emit('notice', { key: F.dead ? 'end.dead' : 'end.alone', dur: 5 });
      }
    } else {
      F.speed = t > 0.9 && t < SHOT.inside ? 1.3 : 0;
      Object.assign(F, { x, y, z, yaw, head: 0, duck: 0 });
      F.wave = t < 0.9 ? 1 : 0;
      if (t >= 4.4 && !this.lastWord) {
        this.lastWord = true;
        this.speak('BEG_08', 'friend', F);
      }
    }
    this.straggle(t);
    this.goal?.epilogue(t);
    if (t > SHOT.rise) b.doors.forEach((q, i) => void (q.locked === 'exit' && (this.doorOn[i] = false)));
    for (let i = 0; i < this.doorA.length; i++) this.doorA[i] = damp(this.doorA[i], this.doorOn[i] ? 1 : 0, 1.7, dt);
  }
  /**
   * Der Beamte tritt aus der Tuer. War er dem Spieler dicht auf den Fersen, rennt er noch bis an die Haltestelle und bleibt dort
   * stehen; sonst kommt er nur ein paar Schritte heraus. In Odessa und Grosny sind es zwei.
   */
  private straggle(t: number): void {
    const f = this.film,
      b = this.level.b,
      e = b.exit,
      g = b.doors.find((q) => q.locked === 'exit' && (q.way ?? 0) === this.way) ?? e,
      gx = e.x - g.x,
      gz = e.z - g.z,
      gl = Math.hypot(gx, gz) || 1;
    if (t < SHOT.inside) {
      for (const E of this.foes) if (E.state !== 'DORMANT') E.standDown();
      return;
    }
    if (!this.run) {
      // Der Weg aus der Tuer an die Bordsteinkante; liegt der Einstieg jenseits der begehbaren Flaeche, bis an deren Rand
      const d = doorAt(f, 1.7),
        N = this.level.nav;
      let m = -1,
        best = 1e9;
      for (let i = 0; i < N.size; i++) {
        const q = Math.hypot(N.x[i] - d.x, N.z[i] - d.z) + Math.abs(N.y[i] - e.y) * 0.5;
        if (q < best && Math.abs(N.y[i] - e.y) < 2.5) [m, best] = [i, q];
      }
      const w = m < 0 ? null : N.path(e.x, e.y, e.z, N.x[m], N.y[m], N.z[m], 20000),
        p = [
          { x: g.x - (gx / gl) * 1.2, y: g.y, z: g.z - (gz / gl) * 1.2 },
          { x: g.x + gx, y: e.y, z: g.z + gz },
          ...(w ?? []).map((q) => ({ x: q.x, y: q.y, z: q.z })),
        ];
      let l = 0;
      for (let i = 1; i < p.length; i++) l += Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z);
      this.run = { p, l };
    }
    const W = this.run,
      v = 4.6,
      stop = SHOT.rise - 0.9,
      reach = this.late ? W.l : Math.min(W.l, 4.4);
    this.foes.forEach((E, n) => {
      const a = (n ? 1 : -1) * (this.foes.length > 1 ? 0.75 : 0);
      let x: number,
        z: number,
        yaw = Math.atan2(gx, gz),
        speed: number;
      if (t < SHOT.out) {
        // Einer genuegt am Fenster, der zweite kommt dahinter
        const q = smooth(4.1 + n * 0.7, 6.2 + n * 0.4, t) * 1.9 - 1.6;
        x = g.x + (gx / gl) * q + (gz / gl) * a * 0.6;
        z = g.z + (gz / gl) * q - (gx / gl) * a * 0.6;
        speed = t < 6 ? 1.1 : 0;
      } else {
        // So losgelaufen, dass er genau zu spaet kommt
        const pace = this.late ? v : 1.2,
          left = Math.max(0, (stop + n * 0.25 - t) * pace);
        let d = Math.max(0, reach - left);
        speed = left > 0 && d > 0 ? pace : 0;
        let i = 1;
        while (i < W.p.length - 1 && d > Math.hypot(W.p[i].x - W.p[i - 1].x, W.p[i].z - W.p[i - 1].z)) {
          d -= Math.hypot(W.p[i].x - W.p[i - 1].x, W.p[i].z - W.p[i - 1].z);
          i++;
        }
        const A = W.p[i - 1],
          B = W.p[Math.min(i, W.p.length - 1)],
          s = Math.hypot(B.x - A.x, B.z - A.z) || 1,
          u = Math.min(1, d / s);
        x = A.x + (B.x - A.x) * u + ((B.z - A.z) / s) * a;
        z = A.z + (B.z - A.z) * u - ((B.x - A.x) / s) * a;
        yaw = Math.atan2(B.x - A.x, B.z - A.z);
        if (!speed) {
          // Steht und sieht dem Fahrzeug nach
          const p = ride(f, t);
          yaw = Math.atan2(p.x - x, p.z - z);
        }
      }
      const went = Math.hypot(x - E.x, z - E.z);
      E.speed = speed;
      E.gait += went < 1 ? went / E.pace : 0;
      Object.assign(E, { x, z, y: b.col.ground(x, z, Math.max(e.y, g.y) + 0.5, 0.9).y, state: 'PATROL', yaw, headYaw: 0 });
    });
  }
  /** Ausgang ueberschritten: genau einmal. Uhr steht, alle Gefahren und offenen Einblendungen enden. */
  private finish(): void {
    if (this.state !== 'playing') return;
    this.state = 'complete';
    this.endTalk('left');
    // Er faehrt nur mit, wenn er wirklich da ist
    this.friend.absent = this.friend.dead || !this.friend.following || this.friend.inside || this.friend.dist(this.player) > 12;
    this.queue.length = 0;
    this.ghost.clear();
    this.focus = null;
    this.daze = 0;
    this.threat = 0;
    this.queueQuote = Infinity;
    this.late = this.foes.some((E) => E.sinceSeen < 14);
    for (const E of this.foes) E.standDown();
    this.bus.emit('complete', {});
  }
  // ---------------------------------------------------------------- Interaktion
  private aim(x: number, y: number, z: number, max: number, lateral: number, ignore = '', thin = false): number {
    const p = this.player,
      dx = x - p.x,
      dy = y - p.eye,
      dz = z - p.z,
      d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d > max) return -1;
    const f = p.forward(),
      t = dx * f[0] + dy * f[1] + dz * f[2];
    if (t <= 0) return -1;
    const off = Math.sqrt(Math.max(0, d * d - t * t));
    if (off > lateral) return -1;
    if (!this.level.b.col.los(p.x, p.eye, p.z, x, y, z, ignore, thin)) return -1;
    return off + d * 0.12;
  }
  private findFocus(): Focus | null {
    const p = this.player,
      b = this.level.b;
    let best: Focus | null = null,
      bs = 1e9;
    // Erst pruefen, dann beschreiben: in jedem Schritt dutzende Objekte fuer Dinge ausser Reichweite kosten nur Aufraeumarbeit
    const near = (s: number): boolean => {
      if (s < 0 || s >= bs) return false;
      bs = s;
      return true;
    };
    for (const q of b.posters) {
      if (Math.abs(p.x - q.x) > 3 || Math.abs(p.z - q.z) > 3) continue;
      const id = posterId(this.num, q.n);
      if (this.collected.has(id)) continue;
      if ((p.x - q.x) * q.nx + (p.z - q.z) * q.nz < 0.1) continue;
      const ok = canCollect(this.num, this.collected, id);
      // Spaetere Plakate sagen schon beim Naeherkommen, wann sie an der Reihe sind; E tut dort nichts
      if (!ok) continue;
      if (near(this.aim(q.x + q.nx * 0.06, q.y, q.z + q.nz * 0.06, 2.7, 0.62)))
        best = {
          kind: 'poster',
          id: q.n,
          key: 'prompt.poster',
          ok,
          x: q.x,
          y: q.y,
          z: q.z,
        };
    }
    for (const l of b.lockers) {
      if (Math.abs(p.x - l.x) > 3 || Math.abs(p.z - l.z) > 3) continue;
      // Waehrend er aus diesem Spind kommt, ist er kein Versteck
      if (this.enemy.state === 'CLOSET' && this.enemy.lurk === 'turn' && this.enemy.lockerId === l.id) continue;
      const s = Math.sin(l.yaw),
        c = Math.cos(l.yaw);
      if ((p.x - l.x) * s + (p.z - l.z) * c < 0.25 || Math.abs(p.y - l.y) > 1) continue;
      if (near(this.aim(l.x + s * 0.33, l.y + 1.2, l.z + c * 0.33, 2.2, 0.75, 'locker' + l.id)))
        best = {
          kind: 'locker',
          id: l.id,
          key: 'prompt.locker',
          ok: true,
          x: l.x + s * 0.33,
          y: l.y + 1.25,
          z: l.z + c * 0.33,
        };
    }
    for (const q of b.doors) {
      if (q.locked === 'gate' || Math.abs(p.y - q.y) > 1.2 || Math.abs(p.x - q.x) > 3 || Math.abs(p.z - q.z) > 3) continue;
      const s = this.aim(q.x, q.y + 1.1, q.z, 2.3, 0.85, 'door' + q.id);
      const locked = q.locked === 'exit' && !this.leads(q.id);
      if (near(s < 0 ? s : s + 0.15))
        best = {
          kind: 'door',
          id: q.id,
          key: locked
            ? 'prompt.doorLocked'
            : this.doorOn[q.id]
              ? 'prompt.doorClose'
              : this.homes.shut(q.id)
                ? this.homes.latch(q.id)
                  ? 'prompt.homeLatch'
                  : this.homes.bag.get('key')
                    ? 'prompt.homeUnlock'
                    : 'prompt.homeLocked'
                : this.homes.hiddenShelf(q.id)
                  ? 'prompt.shelf'
                  : 'prompt.doorOpen',
          ok: !locked,
          x: q.x,
          y: q.y + 1.1,
          z: q.z,
        };
    }
    // Moebel, in denen man wuehlen kann
    for (const q of b.searches) {
      if (Math.abs(p.x - q.x) > 3 || Math.abs(p.z - q.z) > 3 || Math.abs(p.y - q.y) > 1.8 || this.homes.done.has(q.id)) continue;
      const at = this.homes.front(q);
      if ((p.x - q.x) * Math.sin(q.yaw) + (p.z - q.z) * Math.cos(q.yaw) < q.front * 0.6) continue;
      // Man greift ueber die Vorderkante: das eigene Moebel steht dem Blick nicht im Weg
      const v = this.aim(
        at.x + Math.sin(q.yaw) * 0.06,
        Math.max(at.y, p.eye - 0.55),
        at.z + Math.cos(q.yaw) * 0.06,
        HOMES.reach + 0.25,
        0.6,
        '',
        true,
      );
      if (near(v < 0 ? v : v + 0.1))
        best = {
          kind: 'search',
          id: q.id,
          key: this.homes.told2.has(q.id) ? 'prompt.secret' : 'prompt.search.' + q.kind,
          ok: true,
          x: at.x,
          y: at.y,
          z: at.z,
        };
    }
    // Hindernis zum Umwerfen: in der Jagd geht es vor allem anderen
    const O = this.topples.aim();
    if (O >= 0) {
      const q = b.topples[O],
        T = TOPPLE[q.kind],
        v = this.aim(
          q.x + Math.sin(q.yaw) * T.d * 0.5,
          q.y + T.h * 0.62,
          q.z + Math.cos(q.yaw) * T.d * 0.5,
          2.6,
          this.danger ? -0.2 : 0.35,
          '',
          true,
        );
      if (near(v < 0 ? v : this.danger ? v - 2 : v + 0.5))
        best = {
          kind: 'topple',
          id: O,
          key: 'prompt.topple',
          ok: !this.topples.busy(O),
          x: q.x + Math.sin(q.yaw) * T.d,
          y: q.y + 1.25,
          z: q.z + Math.cos(q.yaw) * T.d,
        };
    }
    // Wohnungstelefon: laesst sich aus der Wand reissen
    for (const q of this.homes.calls.phones) {
      if (q.home.zone !== p.zone || this.homes.calls.broken.has(q.id) || Math.abs(p.x - q.x) > 3 || Math.abs(p.z - q.z) > 3) continue;
      const v = this.aim(q.x + Math.sin(q.yaw) * 0.1, Math.max(q.y, p.eye - 0.6), q.z + Math.cos(q.yaw) * 0.1, 2.1, 0.55, '', true);
      if (near(v < 0 ? v : v + 0.15)) best = { kind: 'phone', id: q.id, key: 'prompt.smash', ok: true, x: q.x, y: q.y, z: q.z };
    }
    const F = this.friend;
    // Unterwegs nur, wenn er noch etwas hat; Plakat, Tuer und Schrank gehen immer vor
    if (!this.talk && !F.dead && !this.veiled && Math.abs(p.y - F.y) < 1.5) {
      const q = this.aim(F.x, F.y + 1.35, F.z, 2.9, 0.8);
      if (near(q < 0 ? q : q + 0.7))
        best = {
          kind: 'friend',
          id: 0,
          key: this.fate.danger && F.dist(p) < 2.2 ? 'prompt.pull' : F.offer || !F.following ? 'prompt.friend' : 'prompt.order',
          ok: true,
          x: F.x,
          y: F.y + 1.45,
          z: F.z,
        };
    }
    // Bewohner: jeder, der nicht gerade flieht, laesst sich ansprechen; Dinge in der Naehe gehen vor
    if (!this.talk && !this.danger)
      for (const c of this.civ.list) {
        if (
          c.flee ||
          c.role === 'actor' ||
          c.role === 'commuter' ||
          c.role === 'agent' ||
          c.role === 'shade' ||
          (c.role === 'tenant' && this.homes.onPhone(c)) ||
          c.delay > 0 ||
          Math.abs(p.y - c.y) > 1.5
        )
          continue;
        // Wer im Weg steht oder gerade telefoniert, laesst sich ansprechen
        if (c.act !== 'none' && c.act !== 'block' && c.act !== 'phone') continue;
        const q = this.aim(c.x, c.y + 1.35 * c.size, c.z, 2.9, 0.85);
        if (near(q < 0 ? q : q + 0.6)) best = { kind: 'civ', id: c.id, key: 'prompt.talk', ok: true, x: c.x, y: c.y + 1.45, z: c.z };
      }
    for (const q of b.devices) {
      if (Math.abs(p.x - q.x) > 3 || Math.abs(p.z - q.z) > 3) continue;
      if (Math.abs(p.y - q.y) > 2.4 || (p.x - q.x) * Math.sin(q.yaw) + (p.z - q.z) * Math.cos(q.yaw) < 0.05) continue;
      if (q.kind === 'fusebox') {
        if (this.sack.power.has(q.id)) continue;
        const have = this.sack.count('fuse') > 0,
          v = this.aim(q.x + Math.sin(q.yaw) * 0.12, q.y, q.z + Math.cos(q.yaw) * 0.12, 2.2, 0.5);
        if (near(v < 0 ? v : v + 0.3))
          best = { kind: 'device', id: q.id, key: have ? 'prompt.fusebox' : 'prompt.fuseNone', ok: have, x: q.x, y: q.y, z: q.z };
        continue;
      }
      if (DAILY_ACT.has(q.kind)) {
        // Alltagsdinge gehen allem anderen nach
        const k = this.small.prompt(q),
          v = k ? this.aim(q.x + Math.sin(q.yaw) * 0.12, q.y, q.z + Math.cos(q.yaw) * 0.12, 2.2, 0.5) : -1;
        if (k) if (near(v < 0 ? v : v + 0.3)) best = { kind: 'device', id: q.id, key: k, ok: true, x: q.x, y: q.y, z: q.z };
        continue;
      }
      const own = q.kind === 'use' ? this.goal!.prompt(q) : null;
      if (q.kind === 'use' && !own) continue;
      const ok = this.rule.ready(q);
      if (near(this.aim(q.x + Math.sin(q.yaw) * 0.12, q.y, q.z + Math.cos(q.yaw) * 0.12, 2.5, 0.7)))
        best = {
          kind: 'device',
          id: q.id,
          key: ok ? 'prompt.' + q.kind : 'prompt.deviceBusy',
          text: own?.text,
          ok,
          x: q.x,
          y: q.y,
          z: q.z,
        };
    }
    this.surveil.finds.forEach((q, k) => {
      if (!q.taken && Math.abs(q.y - p.y) < 1.5)
        if (near(this.aim(q.x, q.y + 0.14, q.z, 2.4, 0.6)))
          best = {
            kind: 'paper',
            id: k,
            key: 'prompt.paper.' + q.id,
            ok: true,
            x: q.x,
            y: q.y + 0.2,
            z: q.z,
          };
    });
    if (!best) {
      const q = this.surveil.seat(),
        f = p.forward();
      if (q) return { kind: 'seat', id: 0, key: 'prompt.news', ok: true, x: p.x + f[0] * 1.2, y: p.eye - 0.25, z: p.z + f[2] * 1.2 };
    }
    b.batteries.forEach((q, k) => {
      if (!this.batteriesTaken.has(k))
        if (near(this.aim(q.x, q.y + 0.12, q.z, 2.4, 0.6)))
          best = {
            kind: 'battery',
            id: k,
            key: 'prompt.battery',
            ok: true,
            x: q.x,
            y: q.y + 0.2,
            z: q.z,
          };
    });
    this.sack.ground.forEach((q, k) => {
      if (Math.abs(q.y - p.y) < 1.5 && near(this.aim(q.x, q.y + 0.1, q.z, 2.4, 0.6)))
        best = { kind: 'item', id: k, key: 'prompt.item', text: ITEM[q.id].name, ok: true, x: q.x, y: q.y + 0.2, z: q.z };
    });
    return best;
  }
  /** Ein Plakat, das noch nicht zaehlt: Abschnitt und noetige Funde, sobald man es aus der Naehe ansieht. */
  get section(): { n: number; need: number; x: number; y: number; z: number } | null {
    const p = this.player;
    if (this.hidden >= 0 || this.state !== 'playing') return null;
    let best: { n: number; need: number; x: number; y: number; z: number } | null = null,
      bd = 7;
    for (const q of this.level.b.posters) {
      const id = posterId(this.num, q.n),
        d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d >= bd || this.collected.has(id) || canCollect(this.num, this.collected, id)) continue;
      if ((p.x - q.x) * q.nx + (p.z - q.z) * q.nz < 0.1 || !this.inView(q.x + q.nx * 0.06, q.y, q.z + q.nz * 0.06)) continue;
      bd = d;
      best = { n: Math.ceil(q.n / 3), need: Math.floor((q.n - 1) / 3) * 3, x: q.x, y: q.y, z: q.z };
    }
    return best;
  }
  /** Laufendes Festhalten eines Geraets */ hold: { id: number; t: number; need: number } | null = null;
  /** Eingaben, die kein Halten kennen (Tests), loesen sofort aus */ private canHold = false;
  private holding(dt: number, i: InputFrame): void {
    this.canHold = i.holding !== undefined;
    this.holdable = i.holding === true;
    const H = this.hold;
    if (!H) return;
    if (!i.holding || this.focus?.kind !== 'device' || this.focus.id !== H.id || this.hidden >= 0) {
      this.hold = null;
      return;
    }
    H.t += dt;
    if (H.t < H.need) return;
    this.hold = null;
    if (!this.rule.use(this.level.b.devices[H.id])) this.bus.emit('hint', { key: 'hint.deviceBusy', dur: 2 });
  }
  /** Taste liegt auf Mischa: kurz = wie bisher sprechen, gehalten = Auftrag geben */ private palT = -1;
  private calling(dt: number, i: InputFrame): void {
    if (this.palT >= 0) {
      if (this.focus?.kind !== 'friend') this.palT = -1;
      else if (!i.holding) {
        this.palT = -1;
        this.meet();
      } else if ((this.palT += dt) >= 0.35) {
        this.palT = -1;
        this.orders();
      }
    }
    if (i.ally && this.hidden < 0 && !this.bureau.pinned && !this.leap) this.orders();
  }
  /** Auftragsmenue: vier Antworten auf denselben Tasten wie im Gespraech. In Hoerweite, auch waehrend Gefahr. */
  orders(): boolean {
    const F = this.friend,
      p = this.player;
    if (F.dead || this.state !== 'playing' || this.talk) return false;
    if (F.dist(p) > 22 || Math.abs(F.y - p.y) > 7) {
      this.bus.emit('notice', { key: 'order.far', dur: 2.5 });
      return false;
    }
    this.talk = { who: 'friend', id: -1, line: '', a: null, b: null, opts: ORDERS, gain: 0, t: 0, dur: 6 };
    this.bus.emit('talk', { open: this.talk, how: 'open' });
    return true;
  }
  private order(k: number): void {
    const F = this.friend,
      o = (k + 1) as 1 | 2 | 3 | 4;
    if (!F.command(o, this.player)) {
      this.bus.emit('notice', { key: 'order.no' + o, dur: 3 });
      return;
    }
    F.wave = 0.8;
    this.speak(ORDER_LINE[k], 'friend', F);
    this.bus.emit('notice', { key: 'order.go' + o, dur: 2.5 });
  }
  private interact(): void {
    if (this.hidden >= 0) {
      if (this.lockerPhase === 'in') {
        if (this.rushing) this.bursts.go();
        this.rushing = false;
        this.lockerPhase = 'exit';
        this.lockerT = 0;
        this.bus.emit('locker', { id: this.hidden, phase: 'exit' });
      }
      return;
    }
    const f = this.focus;
    if (!f || (this.talk && f.kind !== 'poster' && f.kind !== 'locker')) {
      // Waehrend einer Ansprache bedeutet E die erste Antwort, nie die Taschen
      if (this.talk) {
        if (this.talk.t > 0.35) this.reply(1);
      } else this.bus.emit('inventory', {});
      return;
    }
    if (f.kind === 'friend') {
      if (this.fate.danger && this.friend.dist(this.player) < 2.2) this.fate.pull();
      // Gehaltene Taste oeffnet das Auftragsmenue; ohne diese Auskunft gilt der kurze Druck sofort
      else if (this.holdable) this.palT = 0;
      else this.meet();
      return;
    }
    if (f.kind === 'search') {
      this.homes.start(f.id);
      return;
    }
    if (f.kind === 'topple') {
      if (!this.topples.push(f.id)) this.bus.emit('notice', { key: 'hint.toppleBusy', dur: 2.5 });
      return;
    }
    if (f.kind === 'phone') {
      this.homes.smash(f.id);
      return;
    }
    if (f.kind === 'civ') {
      this.chat(f.id);
      return;
    }
    if (f.kind === 'device') {
      const D = this.level.b.devices[f.id],
        need = f.ok ? (this.goal?.hold(D) ?? HOLD[D.kind] ?? 0) * this.mods.hold : 0;
      if (this.goal && !f.ok) return;
      if (D.kind === 'fusebox') {
        this.sack.plug(D.id);
        return;
      }
      if (DAILY_ACT.has(D.kind)) {
        this.small.use(D);
        return;
      }
      if (need > 0 && this.canHold) {
        // Schwere Dinge haelt man fest, bis sie nachgeben; Loslassen bricht ohne Folgen ab
        this.hold = { id: f.id, t: 0, need };
        return;
      }
      if (!this.rule.use(D)) this.bus.emit('hint', { key: 'hint.deviceBusy', dur: 2 });
      return;
    }
    if (f.kind === 'poster') {
      const id = posterId(this.num, f.id),
        n = collect(this.num, this.collected, id);
      if (!n) {
        this.bus.emit('hint', { key: 'hint.notActive' });
        return;
      }
      this.collected = n;
      this.onCollected(id);
    } else if (f.kind === 'locker') this.enterLocker(this.level.b.lockers[f.id]);
    else if (f.kind === 'door') {
      if (!f.ok) {
        this.bus.emit('doorLocked', {});
        this.bus.emit('hint', { key: 'hint.exitLocked' });
      } else if (this.doorOn[f.id] || !this.homes.door(f.id)) this.setDoor(f.id, !this.doorOn[f.id], 'player');
    } else if (f.kind === 'paper') this.surveil.take(f.id);
    else if (f.kind === 'seat') {
      this.bureau.reading = 26;
      this.light.on = false;
      this.bus.emit('state', { k: 'paper', x: f.x, y: f.y, z: f.z, n: 0, id: 'news' });
    } else if (f.kind === 'item') {
      // Volle Tasche: die Anwendung oeffnet sie zum Tauschen
      if (this.sack.ground[f.id] && !this.sack.fits(this.sack.ground[f.id].id)) this.bus.emit('inventory', { swap: f.id });
      else this.sack.lift(f.id);
    } else {
      if (!this.sack.fits('battery')) {
        this.bus.emit('sack', { k: 'full', id: 'battery' });
        return;
      }
      this.batteriesTaken.add(f.id);
      this.sack.add('battery');
      this.tally.items++;
      this.bus.emit('battery', { id: f.id });
    }
  }
  private onCollected(id: string): void {
    this.stage = this.collected.size;
    const at = this.spot(id);
    this.turn.arm(this.stage, Math.atan2(at.nx, at.nz));
    this.demo?.end();
    this.bureau.note('poster');
    this.bus.emit('collect', { id, n: Number(id.slice(-2)), total: this.stage });
    this.enemy.setStage(this.stage, STAGES[this.stage]);
    this.friend.setCount(this.stage, this.friend.dist(this.player) < 14);
    if (!this.fired.has(this.stage)) {
      this.fired.add(this.stage);
      for (const fx of this.script[this.stage - 1]) this.queue.push({ t: this.time + fx.at, fx });
    }
    const p = this.player,
      seen = this.civ.witness({ x: p.x, y: p.y, z: p.z, eye: p.eye, vx: p.vx, vz: p.vz }, (c) =>
        this.rule.veil(c.x, c.y + 1.5, c.z, p.x, p.eye, p.z),
      );
    this.report(!!seen && seen.trait === 'report');
    this.bus.emit('stage', { n: this.stage });
    this.places();
    this.bus.emit('mapUpdated', { active: this.active });
  }
  private places(): void {
    this.civ.places =
      (this.goal ? this.goal.marks.filter((q) => q.zone === 0).map((q) => ({ x: q.x, y: q.y - 1.5, z: q.z })) : null) ??
      this.active.map((id) => {
        const q = this.spot(id);
        return { x: q.x + q.nx * 4, y: q.y - 1.5, z: q.z + q.nz * 4 };
      });
  }
  // ---------------------------------------------------------------- Hinweise und Spielweise
  /** Zuletzt laute bzw. beleuchtete Stelle und die Spielweise in Sekunden. */
  private loud: { x: number; y: number; z: number; t: number } | null = null;
  private shone: { x: number; y: number; z: number; t: number } | null = null;
  readonly style = { sprint: 0, light: 0 };
  /**
   * Nach einem Fund erfaehrt der Beamte mit Verzoegerung davon. Am Anfang meldet der Funk nur die leere Wand; ab dem vierten
   * Plakat bestimmt die bisherige Spielweise, was gemeldet wird: Laerm, offenes Licht oder die Wand.
   */
  private report(byWitness: boolean): void {
    if (byWitness || this.stage >= 9) return;
    const p = this.player,
      wall = { x: p.x, y: p.y, z: p.z };
    let src: HintSrc = 'radio',
      at = wall,
      wait = 7 + this.rng() * 5;
    if (this.stage >= 4) {
      const T = Math.max(20, this.time),
        s = this.style.sprint / T,
        l = this.style.light / T;
      if (s > 0.16 && s * 2.2 > l && this.loud && this.time - this.loud.t < 25) {
        src = 'sound';
        at = this.loud;
        wait = 3 + this.rng() * 3;
      } else if (l > 0.3 && this.shone && this.time - this.shone.t < 25) {
        src = 'light';
        at = this.shone;
        wait = 4 + this.rng() * 3;
      }
    }
    this.tips = { src, x: at.x, y: at.y, z: at.z, t: this.time + wait };
  }
  private tips: { src: HintSrc; x: number; y: number; z: number; t: number } | null = null;
  /** Posten dieser Nacht und die Umgebung der noch haengenden Plakate; der Ausgang gehoert nicht dazu. */
  private beat(E: Militia): { x: number; y: number; z: number }[] {
    const b = this.level.b,
      e = b.exit,
      P = (this.goal?.beat() ?? this.variant.beat).map(([x, z]) => ({ x, y: b.baseH(x, z) + 0.2, z })),
      A = (this.goal?.marks ?? [])
        .map((q) => ({ x: q.x, y: q.y - 1, z: q.z }))
        .concat(
          this.active.map((id) => {
            const q = this.spot(id);
            return { x: q.x + q.nx * 3, y: q.y - 1.4, z: q.z + q.nz * 3 };
          }),
        );
    return [...P, ...A].filter((q) => Math.hypot(q.x - e.x, q.z - e.z) > 14 && !this.rounds.tired(q, E));
  }
  /** Festnahme durch den Ermittler: Die herbeigerufene Miliz steht hinter dem Spieler, dann gilt der gewohnte Ablauf. */
  arrest(): void {
    if (this.state !== 'playing') return;
    const E = this.enemy,
      p = this.player,
      f = p.forward(),
      l = Math.hypot(f[0], f[2]) || 1,
      q = this.level.b.col.resolve(p.x - (f[0] / l) * 0.9, p.z - (f[2] / l) * 0.9, 0.28, p.y);
    Object.assign(E, { x: q.x, y: p.y, z: q.z, yaw: Math.atan2(p.x - q.x, p.z - q.z), state: 'CAPTURE', t: 0 });
    this.enemyEvent('capture', { kind: 'touch' }, E);
  }
  /** Zaehlt Jagden, die knapp waren und trotzdem abgeschuettelt wurden. */
  private pursuit(): void {
    const E = this.enemy;
    if (this.tips && this.time >= this.tips.t) {
      const q = this.tips;
      this.tips = null;
      E.tell(q.src, q.x, q.y, q.z);
    }
    if (E.state === 'CHASE') this.close = Math.min(this.close, E.dist(this.player));
    else if (E.state === 'PATROL' && this.close < 7) {
      this.tally.escapes++;
      this.close = 99;
      this.bus.emit('escape', { n: this.tally.escapes });
    } else if (E.state === 'PATROL') this.close = 99;
  }
  private close = 99;
  // ---------------------------------------------------------------- Menschen
  /** Unmittelbare Gefahr: dann weicht jedes Gespraech. */
  get danger(): boolean {
    return this.foes.some((E) => E.dangerous || (E.visible && E.dist(this.player) < 11)) || this.daze > 0 || this.ghosting;
  }
  /** Der Geist handelt gerade (vom ersten Blick bis zum Treffer). */
  get ghosting(): boolean {
    const g = this.ghost.state;
    return g === 'NOTICE' || g === 'SNAP' || g === 'RUSH' || g === 'HIT';
  }
  /** Karte offen oder Bild geblendet: der Spieler kann gerade nichts deutlich sehen (setzt die Anwendung). */ covered = false;
  /** Umgebungslicht am Platz des Spielers */
  get ambient(): number {
    return this.litCache;
  }
  /** Wessen Aufnahme gerade laeuft und wie laut: setzt die Tonausgabe, liest nur die Darstellung (Mundbewegung) */
  voiced: { who: unknown; k: number } = { who: null, k: 0 };
  speak(id: string, who: 'friend' | 'civ' | 'miliz', q: Spot): void {
    // Der Unbekannte spricht nicht
    if (who === 'miliz' && this.night.guise === 'unknown') return;
    this.bus.emit('line', { id, who, x: q.x, y: q.y + 1.5, z: q.z, q });
  }
  /** Belastung in der Zone (Prypjat), sonst null */
  get dose(): Dose | null {
    return (this.goal as { dose?: Dose } | null)?.dose ?? null;
  }
  /** Geraeumte Stadt: Mischa ist bis zur letzten Aufgabenphase nicht zu sehen */
  get veiled(): boolean {
    return !!this.night.deserted && this.friend.phase === 'start';
  }
  private people(dt: number): void {
    const p = this.player,
      F = this.friend,
      T = this.talk;
    this.speech();
    F.update(
      dt,
      {
        x: p.x,
        y: p.y,
        z: p.z,
        eye: p.eye,
        yaw: p.yaw,
        vx: p.vx,
        vz: p.vz,
        hidden: this.hidden >= 0,
        seen: (x, y, z) => this.inView(x, y, z),
      },
      this.enemy,
      T?.who === 'friend' ? 'talk' : 'none',
    );
    if (T) {
      T.t += dt;
      if (T.then && T.t >= T.then.at) {
        T.line = T.then.line;
        T.then = undefined;
        this.speak(T.line, 'friend', F);
      }
      const c = T.id >= 0 ? this.civ.list.find((q) => q.id === T.id) : null,
        d = T.who === 'friend' ? F.dist(p) : c ? Math.hypot(c.x - p.x, c.z - p.z) : T.id === -2 ? this.homes.riddleDist : 99;
      if (T.who === 'kgb') {
        // Eine Kontrolle beendet nur der Ermittler oder die Zeit
        if (T.t > T.dur) this.endTalk('time');
      } else if (T.opts === ORDERS ? this.hidden >= 0 || this.state !== 'playing' : (this.danger && !T.haste) || this.hidden >= 0)
        this.endTalk('danger');
      else if (d > (T.opts === ORDERS ? 26 : T.who === 'friend' ? 3.6 : T.haste ? 13 : 6.5)) this.endTalk('left');
      else if (T.t > T.dur) this.endTalk('time');
      return;
    }
    if (this.o.quiet) return;
    // Laeuft gerade jemand auf den Spieler zu?
    const r = this.runner;
    if (r) {
      const d = Math.hypot(r.x - p.x, r.z - p.z);
      if (!this.civ.list.includes(r) || r.flee || this.danger || this.hidden >= 0) {
        if (this.civ.list.includes(r) && !r.flee) this.civ.start(r, 'bye');
        this.runner = null;
        this.clock.retry();
        return;
      }
      this.runT += dt;
      if (d < 2.5 && this.level.b.col.los(p.x, p.eye, p.z, r.x, r.y + 1.5, r.z)) {
        this.runner = null;
        this.civ.start(r, 'ask');
        this.clock.done();
        this.tally.talks++;
        this.folk.mark('asked');
        this.openTalk({ who: 'commuter', id: r.id, line: this.clock.pick() < 0.6 ? 'PENDLER_01' : 'PENDLER_03', a: 'A', b: 'B' });
        // Ein lauter Zuruf auf der Strasse: hoert ihn der Beamte, geht er nachsehen
        this.heard(r.x, r.y, r.z, 26);
      } else if (this.runT > 14) {
        this.civ.start(r, 'bye');
        this.runner = null;
        this.clock.retry();
      } else if ((this.runR -= dt) <= 0) {
        // Er haelt seitlich auf den Spieler zu, nie genau in dessen Laufweg
        this.runR = 0.45;
        const a = Math.atan2(r.x - p.x, r.z - p.z) + 0.5,
          N = this.level.nav,
          k = N.nearest(p.x + Math.sin(a) * 1.9, p.y, p.z + Math.cos(a) * 1.9, 2),
          q = k < 0 ? null : N.path(r.x, r.y, r.z, N.x[k], N.y[k], N.z[k], 6000);
        if (q && q.length > 1 && !q.some((n) => n.door >= 0)) {
          r.path = q;
          r.i = 1;
        }
      }
      return;
    }
    const calm =
      !this.danger &&
      this.hidden < 0 &&
      p.zone === 0 &&
      // In Nowosibirsk gehoert die erste Ansprache zum ersten Buswechsel
      (this.stage >= 1 || (this.night.rule === 'crowd' && this.time > 16)) &&
      this.stage < 9 &&
      !this.ghost.active &&
      this.enemy.state !== 'SEARCH' &&
      (!this.enemy.visible || this.enemy.dist(p) > 20);
    if (!this.clock.tick(dt, calm)) return;
    const w = this.civ.nearby(p, 3.4);
    if (w && w.kind !== 'miner' && this.clock.pick() < 0.7) {
      this.civ.start(w, 'ask');
      this.clock.done();
      this.tally.talks++;
      this.folk.mark('asked');
      this.openTalk({ who: 'woman', id: w.id, line: 'FRAU_01', a: 'D', b: 'C' });
      return;
    }
    this.runner = this.civ.hurry({ x: p.x, y: p.y, z: p.z, yaw: p.yaw, eye: p.eye }, this.enemy);
    this.runT = this.runR = 0;
    if (!this.runner) this.clock.retry();
  }
  /** Liegt ein Punkt wirklich im Bild (Bildausschnitt und freie Sicht)? */
  inView(x: number, y: number, z: number): boolean {
    const p = this.player,
      dx = x - p.x,
      dz = z - p.z,
      d = Math.hypot(dx, dz);
    if (d < 0.5) return true;
    if (Math.abs(angDiff(p.yaw, Math.atan2(-dx, -dz))) > this.fov.w + 0.25 / d) return false;
    return Math.abs(Math.atan2(y - p.eye, d) - p.pitch) < this.fov.h + 1 / d && this.level.b.col.los(p.x, p.eye, p.z, x, y, z);
  }
  runner: Civilian | null = null;
  private runT = 0;
  private runR = 0;
  /** Aufgabe der Zusatzkampagne; in den zehn Staedten null, dort zaehlen die Plakate. */ readonly goal: Mission | null;
  private goalSeen = '';
  private readonly small: Things;
  private readonly hours: Hours;
  /** Bewegliche Kleinteile des Alltags (Glas, Muenze, Pfeil, Skala) */
  get things() {
    return this.small.parts;
  }
  private clankAt = -1e9;
  /** Sekunden, seit ein Blech geschlagen wurde (Vorfuehrung oder Spieler) */
  get clanked(): number {
    return this.time - this.clankAt;
  }
  private know(c: Civilian): Know {
    const E = this.enemy;
    return {
      s: this,
      c,
      sees: E.visible && !E.closed && E.dist(c) < 45 && this.level.b.col.los(c.x, c.y + 1.55, c.z, E.x, E.y + 1.5, E.z),
    };
  }
  /** Saetze, die gleich noch folgen */ private words: { t: number; c: Civilian; id: string; last: boolean }[] = [];
  private tellBy(c: Civilian, id: string): void {
    const g = gestureOf(id, this.know(c));
    c.said = [...(c.said ?? []), id];
    c.gesture = g.at || g.gesture !== 'point' ? g.gesture : undefined;
    c.at = g.at;
    this.speak(id, 'civ', c);
  }
  /** Jemanden ansprechen: er bleibt stehen, wendet sich zu und sagt etwas, das jetzt stimmt. */
  private chat(id: number): void {
    const c = this.civ.list.find((q) => q.id === id);
    if (!c || this.talk) return;
    if (c.role === 'tenant') {
      this.homes.greet(c);
      return;
    }
    // Wer im Weg steht, will ueberredet werden; andere fragen manchmal zurueck
    if (this.bureau.plead(c)) return;
    this.bureau.tally.free++;
    const o = opening(this.know(c));
    if (c.persona && ((c.persona.curious && !c.persona.asked.length) || !o) && this.bureau.converse(c)) return;
    this.civ.start(c, 'chat');
    if (!o) {
      // Alles gesagt: ein Abschied und ein Nicken
      this.tellBy(c, farewell(c));
      c.gesture = 'nod';
      this.words.push({ t: this.time + 2.2, c, id: '', last: true });
      return;
    }
    this.tellBy(c, o.line);
    this.folk.own();
    this.talk = { who: 'civ', id: c.id, line: o.line, a: o.a, b: o.b, gain: 0, dur: 7.5, t: 0, topic: o.topic };
    this.bus.emit('talk', { open: this.talk, how: 'open' });
  }
  /** Eine Reaktion am Ende einer neuen Gespraechssituation; danach geht die Person weiter. */
  tellCiv(c: Civilian, id: string): void {
    if (c.act !== 'chat') this.civ.start(c, 'chat');
    this.tellBy(c, id);
    this.words.push({ t: this.time + 2.4, c, id: '', last: false });
  }
  /** Ein Hinweis, der in diesem Augenblick stimmt, oder nichts. */
  honest(c: Civilian): string | null {
    return opening(this.know(c))?.line ?? null;
  }
  private speech(): void {
    if (!this.words.length) return;
    const due = this.words.filter((w) => w.t <= this.time);
    if (!due.length) return;
    this.words = this.words.filter((w) => w.t > this.time);
    for (const w of due) {
      if (!this.civ.list.includes(w.c) || w.c.act !== 'chat') continue;
      // Was in der Zwischenzeit falsch geworden ist, sagt er nicht mehr
      if (w.id && holds(w.id, this.know(w.c))) this.tellBy(w.c, w.id);
      if (w.last) this.words.push({ t: this.time + (w.id ? 2.4 : 0), c: w.c, id: '', last: false });
      else if (!w.id) this.letGo(w.c);
    }
  }
  letGo(c: Civilian): void {
    Object.assign(c, { act: 'none', gesture: undefined, at: null, t: Math.min(c.t, 2.5) });
  }
  openTalk(t: Pick<Talk, 'who' | 'id' | 'line' | 'a' | 'b' | 'then' | 'opts' | 'haste'> & { gain?: number; dur?: number }): void {
    const D = this.o.difficulty ?? 'normal',
      read = t.opts
        ? t.opts.map((o) => o.t)
        : [t.a, t.b].filter((q): q is 'A' => typeof q === 'string' && /^[A-Z]$/.test(q)).map(shortText);
    this.talk = { gain: 0, dur: t.dur ?? answerTime(t.line, read, D), t: 0, ...t };
    if (t.who === 'home' && t.id >= 0) this.folk.mark('asked');
    if (t.who === 'home') this.homes.note(t.opts ?? []);
    else this.bureau.offered(t.opts ?? []);
    const c = t.id >= 0 ? this.civ.list.find((q) => q.id === t.id) : null;
    if (t.line) this.speak(t.line, t.who === 'friend' ? 'friend' : 'civ', c ?? this.friend);
    this.bus.emit('talk', { open: this.talk, how: 'open' });
  }
  private reply(i: 1 | 2 | 3 | 4): void {
    const T = this.talk;
    // Eine Antwort braucht einen eigenen Druck, und ein Druck gibt nie zwei Antworten
    if (!T || T.t < (T.opts && T.opts !== ORDERS && T.who !== 'home' ? 0.45 : 0.2)) return;
    if (T.opts) {
      if (!T.opts[i - 1]) return;
      const c = this.civ.list.find((q) => q.id === T.id);
      this.talk = null;
      this.bus.emit('talk', { open: null, how: 'a' });
      if (T.opts === ORDERS) {
        this.order(i - 1);
        return;
      }
      if (T.who === 'home') {
        this.homes.answer(i - 1);
        return;
      }
      this.bureau.answer(i - 1);
      if (c?.act === 'chat' && !this.words.some((w) => w.c === c) && !this.folk.pending(c)) this.letGo(c);
      return;
    }
    if (i !== 1 && i !== 2) return;
    if (T.who === 'friend') {
      const F = this.friend,
        which = F.offer;
      if (i === 1 && T.a === 'help' && which) {
        const g = gain(this.light.energy);
        this.light.energy = Math.min(100, this.light.energy + g);
        if (which === 1) F.first = true;
        else F.second = true;
        this.bus.emit('helped', { gain: g, which });
        this.endTalk('a');
        // Am Start verspricht er den zweiten Vorrat; am Treffpunkt gibt es nichts mehr zu versprechen
        if (which === 1) this.speak('BEG_02', 'friend', F);
        return;
      }
      this.endTalk(i === 1 ? 'a' : 'b');
      return;
    }
    const c = this.civ.list.find((q) => q.id === T.id);
    if (c && T.who === 'civ' && T.topic) {
      const L = reaction(this.know(c), T.topic, i);
      this.tellBy(c, L[0]);
      if (L[1]) this.words.push({ t: this.time + 2.7, c, id: L[1], last: true });
      else this.words.push({ t: this.time + 2.4, c, id: '', last: false });
      this.talk = null;
      this.bus.emit('talk', { open: null, how: i === 1 ? 'a' : 'b' });
      return;
    }
    if (c) {
      // Wer hilft, wird gewarnt, falls der Passant den Beamten von hier aus wirklich sieht
      const warn = T.who === 'commuter' && i === 1 && holds('WARNUNG_02', this.know(c));
      this.speak(T.who === 'woman' ? 'FRAU_02' : warn ? 'WARNUNG_02' : 'PENDLER_02', 'civ', c);
    }
    this.endTalk(i === 1 ? 'a' : 'b');
  }
  endTalk(how: SessionEvents['talk']['how']): void {
    const T = this.talk;
    if (!T) return;
    this.talk = null;
    const c = this.civ.list.find((q) => q.id === T.id);
    if (T.opts) {
      this.bus.emit('talk', { open: null, how });
      if (T.who === 'home') {
        this.homes.answer(-1);
        return;
      }
      // Im Verhoer wertet die Kontrolle das Schweigen selbst
      if (T.who === 'ask') this.bureau.answer(-1, how === 'left' || how === 'danger' ? how : undefined);
      if (c?.act === 'chat' && !this.words.some((w) => w.c === c) && !this.folk.pending(c)) this.letGo(c);
      return;
    }
    if (c && T.who === 'civ') {
      if (how === 'time') this.tellBy(c, farewell(c));
      if (how === 'time') this.words.push({ t: this.time + 1.6, c, id: '', last: false });
      else this.letGo(c);
    } else if (c) {
      if (how === 'time') this.speak(T.who === 'woman' ? 'FRAU_02' : 'PENDLER_04', 'civ', c);
      if (T.who === 'commuter' || how === 'danger') this.civ.start(c, 'bye');
      else c.act = 'none';
    }
    this.bus.emit('talk', { open: null, how });
  }
  /** Mischa ansprechen: Er bietet den Vorrat dieser Phase an. Ist keiner mehr da, gibt er seinen Rat zur Stadt. */
  private meet(): void {
    const F = this.friend,
      which = F.offer,
      g = gain(this.light.energy);
    if (this.talk) return;
    F.wave = 1.2;
    if (!which) {
      this.bus.emit('hint', { key: 'friend.tip', dur: 5 });
      return;
    }
    if (!F.met) this.bus.emit('hint', { key: 'friend.hello', dur: 5 });
    F.met = true;
    // BEG_04 spricht von der zweiten Batterie: nur wahr, wenn es die erste wirklich gab
    const line = g <= 0 ? 'MISCHA_05' : which === 2 && F.first ? 'BEG_04' : 'MISCHA_01';
    this.openTalk(
      g > 0
        ? { who: 'friend', id: -1, line, a: 'help', b: 'later', gain: g, dur: F.following ? 6 : 1e9 }
        : { who: 'friend', id: -1, line, a: null, b: 'later', dur: 5 },
    );
  }
  private demoFx(k: DemoFx, x: number, y: number, z: number): void {
    const R = this.rule;
    if (k === 'steam' && R instanceof Valve) R.puff(x, z);
    else if (k === 'dark' && R instanceof Gusts) R.burst(x, z);
    else if (k === 'crowd') this.civ.shift([-35, -44], [16, -41], 6);
    else if (k === 'storm' && R instanceof Buran) R.force('storm', 1.5);
    else if (k === 'clank' || k === 'ring' || k === 'whistle') {
      if (k === 'clank') this.clankAt = this.time;
      this.bus.emit('rule', { k, x, y: y + 1.2, z });
    }
  }
  /** Stumme Dauerhinweise der Stadtregel fuer das HUD. */
  get sign(): RuleSign | null {
    return this.state === 'playing' && this.hidden < 0 ? this.rule.sign() : null;
  }
  /** Jemand schlaegt dem Spieler die Tuer vor der Nase zu. */
  shutDoor(id: number): void {
    this.setDoor(id, false, 'enemy');
  }
  setDoor(id: number, open: boolean, by: Opener): void {
    const q = this.level.b.doors[id];
    if (this.doorOn[id] === open || q.locked === 'gate' || (q.locked === 'exit' && !this.leads(id))) return;
    if (!open) {
      const near = (o: { x: number; y: number; z: number }): boolean =>
        Math.hypot(o.x - q.x, o.z - q.z) < 0.65 && Math.abs(o.y - q.y) < 1.5;
      if (near(this.player) || this.foes.some((E) => E.visible && near(E))) return;
    }
    this.doorOn[id] = open;
    this.level.b.col.boxes[q.box].on = !open;
    // Die letzte Tuer, durch die der Spieler ging: Dort sucht er weiter, wenn er sie mitbekommen hat
    if (open && by === 'player') for (const E of this.foes) E.mark(q.x, q.y, q.z, 8);
    this.bus.emit('door', { id, open, by });
    if (by === 'player') this.heard(q.x, q.y, q.z, 7 * this.mods.handling);
  }
  private doorAnim(dt: number): void {
    for (let i = 0; i < this.doorA.length; i++)
      this.doorA[i] = damp(this.doorA[i], this.doorOn[i] ? 1 : this.surveil.cracks.has(i) ? 0.13 : 0, this.doorOn[i] ? 6 : 4, dt);
    for (let i = 0; i < this.lockerOpen.length; i++) {
      const t =
        (this.hidden === i &&
          ((this.lockerPhase === 'enter' && this.lockerT < 0.42) || (this.lockerPhase === 'exit' && this.lockerT > 0.0))) ||
        (this.peek.id === i && this.peek.t > 0) ||
        (this.state === 'capture' && this.captureKind === 'locker' && this.enemy.lockerId === i)
          ? 1
          : 0;
      // Beim Ausbruch fliegt die Tuer auf
      const B = this.bursts.going?.id === i;
      this.lockerOpen[i] = damp(this.lockerOpen[i], B ? 1.12 : t, B ? 42 : 11, dt);
    }
  }
  // ---------------------------------------------------------------- Schrank
  enterLocker(l: LockerDef): void {
    // Besetzt: er schnellt heraus. Danach bleibt Zeit zu blenden oder zu laufen
    // Mischa sitzt schon darin: er wird nicht verdraengt
    if (this.spirits.occupied(l.id)) return;
    if (this.friend.locker === l.id) {
      this.bus.emit('notice', { key: 'order.taken', dur: 2.5 });
      return;
    }
    const in_ = this.foes.find((E) => E.closed && E.lockerId === l.id);
    if (in_) {
      in_.burst(this.view(in_));
      return;
    }
    const p = this.player,
      seen = this.foes.map((E) => E.visible && E.sees(this.view(E))),
      loud = p.sprinting || p.speed > 3.3;
    this.hide.entry(l.id);
    this.lockerFrom = { x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch };
    this.hidden = l.id;
    this.lockerPhase = 'enter';
    this.lockerT = 0;
    this.light.on = false;
    p.vx = p.vz = p.speed = 0;
    p.crouch = 0;
    this.focus = null;
    this.bus.emit('locker', { id: l.id, phase: 'enter' });
    const r = this.foes.map((E, k) => E.onLocker(l.id, this.view(E), seen[k], loud));
    if (r.includes('caught')) this.bus.emit('hint', { key: 'hint.lockerSeen' });
  }
  /** Ein Ermittler hat die Tuer geoeffnet: der Spieler steht davor, ohne eigene Entscheidung. */
  dragOut(): void {
    const l = this.level.b.lockers[this.hidden];
    if (!l) return;
    const c = this.level.b.col,
      p = this.player,
      q = c.resolve(l.x + Math.sin(l.yaw) * 0.7, l.z + Math.cos(l.yaw) * 0.7, 0.3, l.y),
      g = c.ground(q.x, q.z, l.y);
    Object.assign(p, { x: q.x, z: q.z, y: g.y, vy: g.y, vx: 0, vz: 0, zone: g.zone, yaw: l.yaw + Math.PI, pitch: 0 });
    this.hidden = -1;
    this.lockerPhase = 'none';
    this.bus.emit('locker', { id: l.id, phase: 'exit' });
  }
  private lockerTick(dt: number, i: InputFrame): void {
    const l = this.level.b.lockers[this.hidden],
      p = this.player,
      B = this.lockerPhase === 'exit' ? this.bursts.going : null;
    this.lockerT += B ? (dt * 0.45) / BURST.out : dt;
    const face = l.yaw + Math.PI;
    if (this.lockerPhase === 'enter' && this.lockerT >= 0.8) {
      this.lockerPhase = 'in';
      this.bus.emit('locker', { id: l.id, phase: 'in' });
    }
    if (this.lockerPhase === 'in') {
      p.look(i.lookX * 0.6, i.lookY * 0.6);
      let q = (p.yaw - face) % (Math.PI * 2);
      if (q > Math.PI) q -= Math.PI * 2;
      if (q < -Math.PI) q += Math.PI * 2;
      p.yaw = face + clamp(q, -0.6, 0.6);
      p.pitch = clamp(p.pitch, -0.3, 0.3);
    }
    if (this.lockerPhase !== 'exit') {
      p.x = l.x;
      p.y = p.vy = l.y;
      p.z = l.z;
      if (this.lockerPhase === 'enter') {
        p.yaw = face;
        p.pitch = 0;
      }
    } else {
      const ex = l.x + Math.sin(l.yaw) * 0.82,
        ez = l.z + Math.cos(l.yaw) * 0.82;
      if (this.lockerT >= 0.45) {
        const r = this.level.b.col.resolve(ex, ez, 0.3, l.y),
          g = this.level.b.col.ground(r.x, r.z, l.y);
        p.x = r.x;
        p.z = r.z;
        p.y = p.vy = g.y;
        this.hidden = -1;
        this.lockerPhase = 'none';
        if (B) {
          // Der Schwung traegt ihn weiter
          p.vx = Math.sin(l.yaw) * BURST.rush;
          p.vz = Math.cos(l.yaw) * BURST.rush;
          this.bursts.going = null;
        }
      }
    }
  }
  // ---------------------------------------------------------------- Licht
  stunTarget(): boolean {
    return this.lit() !== null;
  }
  /** Naechster Gegner, den der Lichtkegel gerade wirklich trifft. */
  private lit(): Militia | null {
    if (this.hidden >= 0) return null;
    let best: Militia | null = null,
      bd = STUN_RANGE;
    for (const E of this.foes) {
      if (!E.stunnable) continue;
      const p = this.player,
        tx = E.x,
        ty = E.y + 1.45,
        tz = E.z,
        dx = tx - p.x,
        dy = ty - p.eye,
        dz = tz - p.z,
        d = Math.hypot(dx, dy, dz);
      if (d > bd) continue;
      const f = p.forward();
      if (Math.acos(clamp((dx * f[0] + dy * f[1] + dz * f[2]) / Math.max(d, 0.01), -1, 1)) > STUN_ANGLE + (d < 2 ? 0.3 : 0)) continue;
      if (!this.level.b.col.los(p.x, p.eye, p.z, tx, ty, tz)) continue;
      best = E;
      bd = d;
    }
    return best;
  }
  /** Vorrang: gueltiges Ziel + bereit -> Stun. Sonst schaltet F die Lampe normal; die reine Stun-Taste tut dann nichts. */
  private lamp(stunOnly: boolean): void {
    if (this.hidden >= 0) return;
    if (this.lampOut > 0) {
      this.bus.emit('lightDenied', { why: 'empty' });
      return;
    }
    const aim = this.lit(),
      E = this.light.stunReady ? aim : null;
    if (E) {
      if (this.beam || this.refocus > 0) return;
      // Der Strahl braucht Licht: eine ausgeschaltete Lampe geht dafuer an
      if (!this.light.on) this.light.toggle();
      this.beam = { E, v: 0, t: 0 };
      this.bus.emit('beam', { k: 'on' });
      return;
    }
    if (this.beam) return;
    if (aim && aim.dangerous && !this.light.locked && this.light.energy > 0) {
      // Zu wenig Ladung fuer den Blitz: klare Rueckmeldung, und die Lampe geht deswegen nicht aus
      this.bus.emit('lightDenied', { why: 'low' });
      this.bus.emit('hint', { key: 'hint.stunLow', dur: 2.5 });
      if (stunOnly || this.light.on) return;
    }
    if (stunOnly) {
      this.bus.emit('lightDenied', { why: this.light.locked ? 'cooldown' : 'empty' });
      return;
    }
    if (this.light.toggle()) this.bus.emit('light', { on: this.light.on });
    else this.bus.emit('lightDenied', { why: this.light.locked ? 'cooldown' : 'empty' });
  }
  /** Scharf gestellter Strahl: v ist die Belichtung 0..1. Erst nach BEAM.full Sekunden im Kegel ist er wirklich geblendet. */
  beam: { E: Militia; v: number; t: number } | null = null;
  /** Sekunden bis zum naechsten Versuch nach einem Fehlschlag */ refocus = 0;
  private beaming(dt: number): void {
    const B = this.beam;
    this.refocus = Math.max(0, this.refocus - dt);
    for (const E of this.foes) if (E !== B?.E && E.exposed) E.expose(0);
    if (!B) return;
    const hit = this.lit() === B.E;
    B.t += dt;
    B.v = clamp(B.v + (hit ? dt / (BEAM.full * B.E.visor) : -dt / BEAM.fade), 0, 1);
    B.E.expose(B.v);
    if (
      this.hidden >= 0 ||
      this.lampOut > 0 ||
      !this.light.stunReady ||
      !B.E.stunnable ||
      B.t > BEAM.window * B.E.visor ||
      (B.v <= 0 && B.t > 0.3)
    ) {
      // Verfehlt: das kostet keine Energie, nur einen Augenblick, bis der Strahl wieder scharf steht
      this.refocus = BEAM.miss;
      B.E.expose(0);
      this.beam = null;
      this.bus.emit('beam', { k: 'miss' });
      return;
    }
    if (B.v >= 1) {
      const E = B.E;
      this.beam = null;
      if (this.light.free > 0) this.homes.spend('capacitor');
      this.light.stun();
      // Er taumelt, und man bekommt fuer einen Augenblick wieder Luft
      this.player.stamina = Math.min(1, this.player.stamina + BEAM.breath[this.difficulty]);
      E.expose(0);
      this.tally.stuns++;
      // Auf der Flucht haelt ihn erst der zweite Treffer auf; jeder Verfolger zaehlt fuer sich
      const half = this.stage >= 9 && !E.blind;
      if (half) E.shield(this.view(E));
      else E.stun(this.view(E));
      this.bus.emit('stun', { energy: this.light.energy, half });
      if (half) this.bus.emit('hint', { key: 'hint.twice', dur: 3 });
      else this.speak('JAG_03', 'miliz', E);
      this.bureau.note('stun');
    }
  }
  /** Schutzweste: ein gewoehnlicher Griff geht ins Leere. Er taumelt zurueck, drei Sekunden lang greift er nicht noch einmal zu. */
  private vestHolds(kind: 'touch' | 'locker'): boolean {
    const own = this.mods.vest && !this.spent.vest;
    if ((!own && !this.homes.bag.get('vest')) || kind !== 'touch') return false;
    if (own) this.spent.vest = true;
    else this.homes.spend('vest');
    const E = this.enemy,
      p = this.player,
      c = this.level.b.col,
      a = Math.atan2(E.x - p.x, E.z - p.z);
    E.recoil(a, 3);
    // Der Spieler wird nicht versetzt; nur der Beamte weicht zurueck
    void c;
    this.bus.emit('vest', { x: E.x, y: E.y, z: E.z });
    return true;
  }
  private exposure(): number {
    const p = this.player;
    let s = 0;
    this.level.b.lamps.forEach((l, k) => {
      if (l.int <= 0) return;
      const d = Math.hypot(l.x - p.x, l.z - p.z);
      if (d < l.range && Math.abs(l.y - p.y) < 8) s += this.lampLevel(k) * (1 - d / l.range);
    });
    return clamp(0.84 + s * 0.3, 0.84, 1.18);
  }
  /** Helligkeit einer Leuchte 0..1 zur Spielzeit; Quelle fuer Bild UND Wahrnehmung. */
  lampLevel(k: number): number {
    if (this.dimmed.has(k) || (this.ghost.active && this.ghost.lamp === k)) return 0;
    const home = this.homes.lamp.get(k);
    if (home !== undefined) return home;
    const l = this.level.b.lamps[k],
      t = this.time;
    let v = 1;
    for (const f of this.lampFx)
      if (t >= f.t0 && t < f.t1 && f.set.has(k))
        v = f.kind === 'out' ? 0 : Math.sin(t * 31 + l.phase * 7) + Math.sin(t * 17.3 + l.phase * 3) > -0.4 ? 1 : 0.12;
    if (!this.hours.shop(k)) return 0;
    if (l.group === 'flick') {
      // Alte Leuchte: meist ruhig, dann ein paar Sekunden Zucken
      if (Math.sin(t * 0.83 + l.phase) + Math.sin(t * 0.37 + 2) > 1.05) v *= Math.sin(t * 41) + Math.sin(t * 23) > -0.2 ? 1 : 0.18;
    }
    return this.rule.lamp(k, l.group, v);
  }
  // ---------------------------------------------------------------- Wahrnehmung des Spielers
  private enemyVisible(E: Militia): boolean {
    const p = this.player;
    if (!E.visible || E.closed) return false;
    const dx = E.x - p.x,
      dz = E.z - p.z,
      d = Math.hypot(dx, dz);
    if (d > this.level.def.env.vis * 1.25) return false;
    const f = p.forward(),
      k = (dx * f[0] + dz * f[2]) / (Math.max(d, 0.01) * Math.hypot(f[0], f[2]));
    if (k < 0.64) return false;
    const c = this.level.b.col;
    if (d > 1.5 && this.rule.veil(p.x, p.eye, p.z, E.x, E.y + 1.4, E.z)) return false;
    return c.los(p.x, p.eye, p.z, E.x, E.y + 1.7, E.z) || c.los(p.x, p.eye, p.z, E.x, E.y + 1.1, E.z);
  }
  /**
   * Erkennt echte neue Sichtkontakte. Bis 0.9.0 war der Schreckton an 9 s ohne Sicht gebunden und blieb deshalb meist aus.
   * Jetzt genuegen 1,1 s ohne Sicht; 0,07 s Bestaetigung und eine Sperre von 2,2 s verhindern Flattern an Kanten.
   */
  private look(dt: number): void {
    if (!this.canSee) {
      this.lookOn = 0;
      this.lookOff += dt;
      if (this.lookOff > 1.1) this.lookNear = false;
      return;
    }
    this.lookOn += dt;
    const d = this.enemy.dist(this.player),
      fresh = this.lookOff > 1.1,
      near = d < 7 && !this.lookNear;
    if (this.lookOn < 0.07 || (!fresh && !near)) return;
    const turn = this.turnRate > 1.6;
    this.lookOff = 0;
    if (near) this.lookNear = true;
    if (this.lookCd > (near ? 1.2 : 0)) return;
    this.lookCd = 2.2;
    const kind = this.looks++ === 0 ? 'first' : near ? 'close' : turn ? 'turn' : 'again';
    this.bus.emit('look', { k: clamp(1.25 - d / 38 + (near ? 0.2 : 0), 0.35, 1.2), kind });
  }
  /** Zwei Koerper koennen nicht am selben Ort sein: der Spieler wird um die Figur herumgeschoben, nie hindurchgelassen. */
  private separate(E: Militia): void {
    const p = this.player;
    if (!E.visible || this.hidden >= 0 || Math.abs(E.y - p.y) > 1.3) return;
    if (E.closed || E.over || this.leap) return;
    const R = E.state === 'STUNNED' ? 0.5 : BODY + 0.3,
      dx = p.x - E.x,
      dz = p.z - E.z,
      d = Math.hypot(dx, dz);
    if (d >= R) return;
    const nx = d > 1e-3 ? dx / d : Math.sin(E.yaw),
      nz = d > 1e-3 ? dz / d : Math.cos(E.yaw),
      c = this.level.b.col;
    if (E.state === 'STUNNED') {
      // Geblendet hat der Spieler Vorrang: wer sich an ihm vorbeidraengt, schiebt ihn beiseite
      const q = c.resolve(p.x - nx * R, p.z - nz * R, 0.27, E.y, 1.8);
      if (Math.abs(c.ground(q.x, q.z, E.y).y - E.y) < 0.4) {
        E.x = q.x;
        E.z = q.z;
      }
      return;
    }
    const q = c.resolve(E.x + nx * R, E.z + nz * R, 0.3, p.y, p.height),
      g = c.ground(q.x, q.z, p.y);
    if (Math.abs(g.y - p.y) > 0.5 || Math.hypot(q.x - p.x, q.z - p.z) > R + 0.1) return;
    p.x = q.x;
    p.z = q.z;
    p.y = g.y;
  }
  // ---------------------------------------------------------------- Ereignisse
  private enemyEvent(e: string, q: { kind?: 'touch' | 'locker'; id?: number } | undefined, E: Militia): void {
    if (e === 'step') {
      this.bus.emit('enemyStep', { x: E.x, y: E.y, z: E.z, surface: this.level.b.col.ground(E.x, E.z, E.y).surface, run: E.speed > 2.8 });
      return;
    }
    if (e === 'capture') {
      if (this.state !== 'playing') return;
      // Wer zugreift, ist ab jetzt der eine Gegner im Bild; der andere haelt an
      this.enemy = E;
      if (this.vestHolds(q?.kind ?? 'touch')) return;
      this.state = 'capture';
      this.captureT = 0;
      this.captureKind = q?.kind ?? 'touch';
      this.captureVariant = this.captureHow();
      this.queue.length = 0;
      this.light.on = false;
      this.focus = null;
      this.bus.emit('capture', { kind: this.captureKind, variant: this.captureVariant });
      return;
    }
    if (e === 'empty') {
      this.speak(this.rng() < 0.5 ? 'NEU_04' : 'JGD_05', 'miliz', E);
      this.bus.emit('enemy', { e, x: E.x, y: E.y, z: E.z });
      return;
    }
    if (e === 'rage') {
      // Aufnahmen zuerst; die neuen Saetze stehen bis zu ihrer Aufnahme als Untertitel da
      const k = this.rng();
      if (k < 0.3) this.say('stoy', 'shout');
      else if (k < 0.5) this.speak('MILIZ_03', 'miliz', E);
      else this.speak(k < 0.75 ? 'JGD_01' : 'JGD_02', 'miliz', E);
      this.sayT = 7;
    } else if (e === 'doubted') this.speak('JGD_06', 'miliz', E);
    else if (e === 'closeup' && !E.inspect?.sure && this.rng() < 0.5) this.speak('JGD_04', 'miliz', E);
    if (e === 'peek' && q?.id !== undefined) {
      // Sitzt der Spieler unentdeckt darin, ruettelt er nur am Griff und geht weiter
      if (q.id === this.hidden) e = 'rattle';
      else this.peek = { id: q.id, t: 1.5 };
    }
    if (e === 'chase' && this.sayT < 8) {
      const k = this.rng();
      if (k < 0.4) this.speak('MILIZ_01', 'miliz', E);
      else this.say(k < 0.7 ? 'stoyat' : 'stoy', 'shout');
      this.sayT = 9 + this.rng() * 4;
    } else if (e === 'search') {
      const k = this.rng();
      if (this.stage >= 5 && k < 0.2) this.speak('MILIZ_03', 'miliz', E);
      else if (E.hintZone > 0 && /подъезд|Aufgang|Hanghaus/i.test(this.level.b.zones[E.hintZone].name) && k < 0.6)
        this.speak('JAG_04', 'miliz', E);
      else if (k < 0.35) this.speak('MILIZ_02', 'miliz', E);
      else if (k < 0.6) this.speak('JAG_06', 'miliz', E);
      else this.say(E.hintZone > 0 ? 'podezd' : k < 0.7 ? 'dvor' : 'ne_upusti', 'radio');
      this.sayT = 12;
      this.rule.lost();
    } else if (e === 'told' && E.lead === 'alarm') this.say('dvor', 'radio');
    else if (e === 'told' && E.lead === 'sound' && this.talk) this.speak('MILIZ_03', 'miliz', E);
    else if (e === 'burst' && q?.id !== undefined) this.peek = { id: q.id, t: 2.4 };
    else if (e === 'climb' && q?.id !== undefined) this.peek = { id: q.id, t: 0.7 };
    if (e === 'startle' || e === 'burst') this.ambushed = this.lastPlan;
    if (e === 'cut' && (this.night.rule === 'bridges' || this.night.rule === 'heights')) this.tally.feat++;
    if (e === 'startle') this.speak('JAG_02', 'miliz', E);
    else if (e === 'kneel') this.speak('JAG_05', 'miliz', E);
    else if (e === 'cut' && E.hintZone > 0) this.speak('JAG_01', 'miliz', E);
    else if (e === 'giveup') this.speak('JAG_05', 'miliz', E);
    else if (e === 'moveon' && this.sayT <= 0 && this.rng() < 0.5) this.speak('MILIZ_02', 'miliz', E);
    this.bus.emit('enemy', { e, x: E.x, y: E.y, z: E.z });
  }
  /** Stelle, an der in diesem Versuch wirklich ein Hinterhalt stattfand. */ ambushed = '';
  private get lastPlan(): string {
    return this.enemy.plan?.key ?? '';
  }
  private captureHow(): CaptureVariant {
    if (this.captureKind === 'locker') return 'locker';
    const E = this.enemy,
      p = this.player,
      f = p.forward(),
      k = ((E.x - p.x) * f[0] + (E.z - p.z) * f[2]) / (Math.max(0.01, E.dist(p)) * Math.max(0.01, Math.hypot(f[0], f[2])));
    if (k < 0.1) return 'behind';
    return p.zone > 0 && /подъезд/i.test(this.level.b.zones[p.zone].name) ? 'stairs' : 'front';
  }
  private runFx(): void {
    if (!this.queue.length) return;
    const due = this.queue.filter((q) => q.t <= this.time);
    if (!due.length) return;
    this.queue = this.queue.filter((q) => q.t > this.time);
    const p = this.player,
      L = this.level.b.lamps;
    for (const { fx } of due) {
      let x = p.x,
        y = p.y + 1.4,
        z = p.z;
      if (fx.type === 'sound' && fx.where && fx.where !== 'none') {
        const a = p.yaw + (fx.where === 'behind' ? 0 : fx.where === 'far' ? Math.PI * (0.5 + this.rng()) : this.rng() * 6.28),
          r = fx.where === 'behind' ? 7 : fx.where === 'far' ? 34 : 8;
        x += Math.sin(a) * r;
        z += Math.cos(a) * r;
        y += fx.where === 'far' ? 6 : 0;
      }
      if (fx.type === 'flicker' || fx.type === 'blackout') {
        const set = new Set<number>();
        L.forEach((l, k) => {
          if (l.group !== 'exit' && this.rng() < fx.frac && Math.hypot(l.x - p.x, l.z - p.z) < 60) set.add(k);
        });
        this.lampFx.push({ t0: this.time, t1: this.time + fx.dur, kind: fx.type === 'blackout' ? 'out' : 'flicker', set });
      } else if (fx.type === 'sector') {
        // Stromausfall in einer Himmelsrichtung: ein ganzer Teil des Viertels wird dunkel, der Rest bleibt hell
        const a = this.rng() * 6.283,
          set = new Set<number>();
        L.forEach((l, k) => {
          if (l.group !== 'exit' && !l.group.startsWith('beacon') && (l.x - p.x) * Math.sin(a) + (l.z - p.z) * Math.cos(a) > -4) set.add(k);
        });
        this.lampFx.push({ t0: this.time, t1: this.time + fx.dur, kind: 'out', set });
        this.level.b.windows.forEach((w, k) => {
          if ((w.x - p.x) * Math.sin(a) + (w.z - p.z) * Math.cos(a) > 6 && !this.winOff.has(k)) this.winOff.set(k, this.time + fx.dur);
        });
      } else if (fx.type === 'windows')
        this.level.b.windows.forEach((_, k) => {
          if (this.rng() < fx.frac) this.winOff.set(k, 1e9);
        });
      else if (fx.type === 'phantom') this.dir.arm();
      else if (fx.type === 'siren') this.siren(fx.kind, fx.gain ?? 1);
      else if (fx.type === 'radio') this.say('static', 'radio');
      else if (fx.type === 'dim')
        L.forEach((l, k) => {
          if (l.kind === 'street' && l.group === '' && this.rng() < fx.frac) this.dimmed.add(k);
        });
      else if (fx.type === 'lamp') this.lampOut = fx.dur;
      else if (fx.type === 'routes') this.bus.emit('routes', {});
      else if (fx.type === 'exit') {
        this.unlock();
        this.bus.emit('exitUnlocked', {});
      }
      this.bus.emit('fx', { fx, x, y, z });
    }
    this.lampFx = this.lampFx.filter((f) => f.t1 > this.time);
  }
  // ---------------------------------------------------------------- Regie, Geist, Bewohner
  private haunt(dt: number): void {
    const p = this.player,
      E = this.enemy,
      b = this.level.b,
      G = this.ghost,
      hunted = E.dangerous;
    this.dir.tempo = this.rule.haunt();
    this.civ.update(dt, this.stage, { x: p.x, y: p.y, z: p.z, eye: p.eye, yaw: p.yaw }, E);
    const eye = {
      x: p.x,
      y: p.y,
      z: p.z,
      ey: p.eye,
      yaw: p.yaw,
      pitch: p.pitch,
      zone: p.zone,
      vx: p.vx,
      vz: p.vz,
      hw: this.fov.w,
      hh: this.fov.h,
      blind: this.covered || !!this.talk,
    };
    // Rangfolge: Zugriff und Jagd vor Gespraech vor Geist. Optionales zieht sich zurueck, statt um die Kamera zu streiten
    // Im Notlicht eines versorgten Sicherungskastens haelt es keine Gestalt aus
    if (G.state === 'STAND' && (hunted || this.hidden >= 0 || this.talk || this.sack.lit(G.x, G.y, G.z))) {
      G.clear();
      this.dir.ghostDone('missed', this.stage);
    }
    this.dir.rate = this.friend.dead ? 1.25 : 1;
    this.dir.finale = this.exitOpen;
    G.update(dt, eye);
    this.spirits.update(dt, eye);
    this.dread.update(dt);
    this.turning(dt, eye);
    if (this.daze > 0) this.daze = Math.max(0, this.daze - dt);
    if (this.time >= this.winNext) {
      this.winNext = this.time + 0.1;
      this.winOff.forEach((t, k) => t <= this.time && this.winOff.delete(k));
    }
    if (this.winBack.length) {
      for (const q of this.winBack) if (q.t <= this.time) this.winOff.set(q.k, 1e9);
      this.winBack = this.winBack.filter((q) => q.t > this.time);
    }
    this.hauntHost = {
      stage: this.stage,
      time: this.time,
      p: { x: p.x, y: p.y, z: p.z, eye: p.eye, yaw: p.yaw, zone: p.zone, speed: p.speed },
      hidden: this.hidden >= 0,
      hunted,
      searching: E.state === 'SEARCH' || (E.visible && E.dist(p) < 14),
      threat: this.threat,
      ghost:
        G.active || this.spirits.active || !!this.talk || !!this.runner || this.bureau.pinned || this.bureau.agents.some((a) => a.called),
      dazed: this.daze > 0,
      lampLevel: (k) => this.lampLevel(k),
      windowOn: (k) => this.windowOn(k),
      sees: (x, y, z) => b.col.los(p.x, p.eye, p.z, x, y, z),
      stare: () => this.civ.stare(p),
      view: (x, y, z) => this.inView(x, y, z),
      people: (r) => this.civ.list.filter((c) => c.persona && !c.ctl && Math.hypot(c.x - p.x, c.z - p.z) < r).length,
      hangs: (n) => !this.goal && this.active.includes(posterId(this.num, n)),
      shut: (i) => !this.doorOn[i] && !this.homes.shut(i) && !this.homes.hiddenShelf(i),
      lampsNear: (r) =>
        b.lamps.filter((l, k) => l.kind === 'street' && Math.hypot(l.x - p.x, l.z - p.z) < r && this.lampLevel(k) > 0.6).length,
      friendFar: !this.friend.dead && this.friend.dist(p) > 24 && !this.friend.following,
      foe: E.visible && E.state === 'PATROL' && E.dist(p) > 10 && E.dist(p) < 42 ? { x: E.x, y: E.y, z: E.z } : null,
      summon: () => this.arbiter.can('ghost') && this.spirits.summon(eye),
      emit: (e) => this.horror(e),
    };
    this.dir.update(dt, this.hauntHost);
  }
  /** Lage fuer die Regie, je Schritt neu */ hauntHost!: HorrorHost;
  /** Darf jetzt ein voller Angriff kommen? */
  get fullAllowed(): boolean {
    return (
      this.time - this.lastFull > GHOST.full &&
      this.daze <= 0 &&
      !this.talk &&
      !this.leap &&
      !this.bureau.pinned &&
      !this.folk.fall &&
      !this.folk.clash &&
      !this.goal?.riding &&
      !this.foes.some((E) => E.dangerous || (E.visible && E.dist(this.player) < 9))
    );
  }
  /** Ein Lidschlag: Was eben noch da stand, ist fort. */
  blink(dur = 0.16): void {
    this.bus.emit('blink', { dur });
  }
  /** Zurueckweichen vor dem Schrank, mit echter Kollision */
  private recoiling(dt: number): void {
    const R = this.spirits.recoil;
    if (!R) return;
    const T = 0.28,
      p = this.player,
      k = Math.min(dt, T - R.t) / T,
      q = this.level.b.col.resolve(p.x + R.x * k, p.z + R.z * k, 0.3, p.y);
    p.x = q.x;
    p.z = q.z;
    if ((R.t += dt) >= T) this.spirits.recoil = null;
  }
  private holdable = false;
  private winNext = 0;
  private lastFull = -1e9;
  /**
   * Umdrehen nach dem Abreissen. Ausgeloest wird nur durch eine wirkliche Drehung weg von der Wand; sitzt ihm die Miliz im
   * Nacken oder war gerade erst ein voller Treffer, bleibt es bei einem kurzen Schreck ohne Folgen.
   */
  private turning(dt: number, eye: Eye): void {
    const p = this.player,
      G = this.ghost,
      c = this.level.b.col,
      hunted = this.foes.some((E) => E.dangerous && E.dist(p) < 14),
      free = !this.leap && !this.talk && !this.bureau.pinned && this.hidden < 0 && !this.goal?.riding && !this.covered,
      A = this.turn.update(dt, p.yaw, free);
    if (!A) return;
    if (G.state !== 'NONE') {
      // Steht sie schon irgendwo, verschwindet sie zuerst; nie zwei zugleich
      if (G.state !== 'STAND') return;
      G.clear();
    }
    const fx = -Math.sin(p.yaw),
      fz = -Math.cos(p.yaw),
      clear = (x: number, z: number): boolean => c.clear(x, z, 0.2, p.y, 1.7).ok && c.los(p.x, p.eye, p.z, x, p.y + 1.6, z, '', false);
    let room = 0;
    while (room < 9 && clear(p.x + fx * (room + 0.5), p.z + fz * (room + 0.5))) room += 0.5;
    const door = this.level.b.doors.find((q) => {
        const d = Math.hypot(q.x - p.x, q.z - p.z);
        return (
          !this.doorOn[q.id] &&
          q.locked !== 'gate' &&
          d > 2.5 &&
          d < 12 &&
          Math.abs(q.y - p.y) < 1.5 &&
          Math.abs(angDiff(p.yaw, Math.atan2(-(q.x - p.x), -(q.z - p.z)))) < 0.6 &&
          c.los(p.x, p.eye, p.z, q.x + (p.x - q.x) * (0.7 / d), q.y + 1.5, q.z + (p.z - q.z) * (0.7 / d))
        );
      }),
      full = !hunted && this.time - this.lastFull > GHOST.full && this.daze <= 0 && this.arbiter.can('ghost'),
      k = this.turn.choose(A.n, { room, door: !!door, full }),
      rx = Math.cos(p.yaw),
      rz = -Math.sin(p.yaw),
      s = this.turn.fired.length % 2 ? 1 : -1;
    if (k === 'full' && G.strike(eye, clamp(room, 2.4, 6))) {
      this.spirits.pending = 'poster';
      return;
    }
    this.spirits.done('poster', true);
    let q = { x: p.x + rx * s * 0.75 + fx * 0.55, z: p.z + rz * s * 0.75 + fz * 0.55 };
    if (k === 'crack' && door) {
      const d = Math.hypot(door.x - p.x, door.z - p.z);
      q = { x: door.x + ((p.x - door.x) / d) * 0.45, z: door.z + ((p.z - door.z) / d) * 0.45 };
      G.glimpse(eye, q, q, door.y, 0.7);
      this.surveil.cracks.set(door.id, 1.4);
    } else if (k === 'dash') {
      // Quer durch den Fluchtweg, nur so weit, wie dort wirklich Platz ist
      const d = Math.min(room - 0.6, 6.5),
        at = (w: number): { x: number; z: number } => ({ x: p.x + fx * d + rx * w, z: p.z + fz * d + rz * w });
      let w = 0;
      while (w < 4 && clear(at(w + 0.4).x, at(w + 0.4).z) && clear(at(-w - 0.4).x, at(-w - 0.4).z)) w += 0.4;
      w = Math.max(1, w);
      q = at(0);
      G.glimpse(eye, at(-s * w), at(s * w), p.y, 0.24 + w * 0.09);
    } else G.glimpse(eye, q, q, p.y, 0.34);
    this.bus.emit('scare', { k: k === 'full' ? 'ear' : k, x: q.x, y: p.y, z: q.z });
  }
  private winBack: { k: number; t: number }[] = [];
  windowOn(k: number): boolean {
    const w = this.state === 'complete' ? this.goal?.window(k) : null;
    if (w !== null && w !== undefined) return w;
    if (this.night.deserted) return false;
    return !this.winOff.has(k) && this.hours.window(k, this.time);
  }
  private horror(e: HorrorEvent): void {
    if (e.id === 'lampPass') this.lampFx.push({ t0: this.time, t1: this.time + e.dur, kind: 'out', set: new Set([e.ref]) });
    else if (e.id === 'windowOff') this.winOff.set(e.ref, this.time + e.dur);
    else if (e.id === 'windowOn') {
      // Kurz Licht in einer Wohnung, die laengst dunkel war
      this.winOff.delete(e.ref);
      this.winBack.push({ k: e.ref, t: this.time + e.dur });
    } else if (e.id === 'lockerCreak' && e.ref !== this.hidden) this.peek = { id: e.ref, t: 1.1 };
    this.dread.begin(e);
    this.bus.emit('horror', e);
  }
  /** Kurz Licht in einem Fenster, das dunkel war */
  lightUp(k: number, dur: number): void {
    this.winOff.delete(k);
    this.winBack.push({ k, t: this.time + dur });
  }
  flickerLamp(k: number, dur: number): void {
    this.lampFx.push({ t0: this.time, t1: this.time + dur, kind: 'flicker', set: new Set([k]) });
  }
  /** Die Laternen gehen eine nach der anderen aus, auf den Spieler zu, und kommen wieder. */
  lampsRun(dur: number): void {
    const p = this.player;
    this.level.b.lamps
      .map((l, k) => ({ l, k, d: Math.hypot(l.x - p.x, l.z - p.z) }))
      .filter((q) => q.l.kind === 'street' && q.d < 40)
      .sort((a, b) => b.d - a.d)
      .forEach((q, i) => this.lampFx.push({ t0: this.time + i * 0.55, t1: this.time + dur + i * 0.12, kind: 'out', set: new Set([q.k]) }));
  }
  private ghostEvent(e: SessionEvents['ghost']['e']): void {
    const G = this.ghost;
    this.bus.emit('ghost', { e, x: G.x, y: G.y, z: G.z });
    if (e === 'notice' || e === 'snap') this.enemy.grace = Math.max(this.enemy.grace, 4);
    else if (e === 'hit') {
      // Nicht toedlich, aber teuer: Die Lampe erlischt und bleibt genau zwei Sekunden tot, so lange gibt es keinen Sprint, und die
      // Sicht kehrt erst nach und nach zurueck. Alles laeuft in Spielzeit; Karte, Taschen und Pause aendern nichts daran
      const calm = this.homes.soothe() * this.sack.brave;
      this.daze = SHOCK.view * calm;
      this.light.on = false;
      this.beam = null;
      this.lampOut = Math.max(this.lampOut, SHOCK.torch);
      this.player.shock = SHOCK.sprint * calm;
      this.lastFull = this.time;
      for (const E of this.foes) E.grace = Math.max(E.grace, SHOCK.grace);
      this.queueQuote = this.time + HIT_TIME * 0.6;
      this.spirits.phantom('hit');
      this.dir.ghostDone('hit', this.stage);
    } else if (e === 'escaped' || e === 'missed') {
      this.spirits.phantom(e);
      this.dir.ghostDone(e, this.stage);
    }
  }
  private queueQuote = Infinity;
  /** Nach dem Treffer folgt das Zitat. Blick, Lauf und Sprint gehoeren die ganze Zeit dem Spieler. */
  private quoteDue(): void {
    if (this.time < this.queueQuote) return;
    this.queueQuote = Infinity;
    this.bus.emit('quote', { i: this.deck.next() });
  }
  /** Sirene mit Weg: Bogen um den Spieler, weit ausserhalb der Sichtweite. */
  private siren(kind: SirenKind, gain: number): void {
    if (this.night.deserted) return;
    const S = SIRENS[kind],
      p = this.player,
      plant = this.level.b.spots.find((q) => q.kind === 'plant'),
      a = kind === 'plant' && plant ? Math.atan2(plant.x - p.x, plant.z - p.z) : this.rng() * 6.283,
      c = a + S.arc * (this.rng() < 0.5 ? -1 : 1),
      at = (w: number, d: number): [number, number] => [p.x + Math.sin(w) * d, p.z + Math.cos(w) * d],
      [x0, z0] = at(a, S.from),
      [x1, z1] = at(c, S.to),
      [cx, cz] = at((a + c) / 2, kind === 'pass' ? 24 : (S.from + S.to) / 2);
    this.bus.emit('siren', { kind, x0, z0, x1, z1, cx, cz, dur: S.dur, gain });
    this.civ.siren(x0, z0);
  }
  /** Fehlerstufe, die schon ueber Funk zu hoeren war */ private warned = 0;
  private say(id: SayId, mode: 'shout' | 'radio'): void {
    const E = this.enemy;
    if (mode === 'radio' && this.bureau.errors > this.warned) {
      // Der naechste Funkkontakt traegt die Warnung weiter: ab jetzt hoert man, dass er vorbereitet ist
      this.warned = this.bureau.errors;
      this.bus.emit('state', { k: 'warned', x: E.x, y: E.y, z: E.z, n: this.warned });
    }
    this.bus.emit('say', { id, mode, x: E.x, y: E.y + 1.5, z: E.z });
  }
  /** Funkverkehr auf Streife; Rufe kommen ueber enemyEvent. */
  private chatter(dt: number): void {
    const E = this.enemy;
    this.sayT -= dt;
    if (this.sayT > 0 || !E.visible || this.stage < 2 || E.grace > 0) return;
    const d = E.dist(this.player);
    if (E.state === 'CHASE') {
      if (E.sinceSeen < 0.5) this.say('vizhu', 'radio');
      this.sayT = 10 + this.rng() * 6;
    } else if (d < 34 && (E.state === 'PATROL' || E.state === 'WATCH' || E.state === 'FOLLOW')) {
      this.say(this.stage >= 3 && this.rng() < 0.35 ? 'on_zdes' : 'static', 'radio');
      this.sayT = 20 + this.rng() * 18;
    } else this.sayT = 3;
  }
  /** Fuer Kontrollpunkte (leichter Modus). Nie waehrend einer Capture-Sequenz aufrufen. */
  snapshot(): {
    collected: string[];
    batteries: number[];
    seed: number;
    energy: number;
    misha: FriendSave;
    tally: Tally;
    gear: Loadout;
    spent: { spare: boolean; vest: boolean };
    mission?: MissionSave;
    state: BureauSave;
    more: MoreSave;
  } | null {
    return this.state === 'playing'
      ? {
          collected: [...this.collected],
          batteries: [...this.batteriesTaken],
          seed: this.seed,
          energy: Math.round(this.light.energy * 10) / 10,
          misha: this.friend.save(),
          tally: { ...this.tally },
          gear: { ...this.gear },
          spent: { ...this.spent },
          ...(this.goal ? { mission: this.goal.save() } : {}),
          state: this.bureau.pack(this.surveil.taken),
          more: this.packMore(),
        }
      : null;
  }
  /** Zustaende seit 0.14, siehe more.ts */
  private packMore(): MoreSave {
    const F = this.friend;
    return {
      ...freshMore(),
      order: F.order,
      spot: F.order > 1 || F.dead ? [F.x, F.y, F.z] : null,
      // Eine laufende Bedraengnis gilt nach dem Laden als ueberstanden
      fate: this.fate.danger ? 1 : this.fate.done,
      active: Math.round(this.fate.active),
      homes: this.homes.pack(),
      sack: this.sack.pack(),
      errors: this.bureau.errors,
      vaults: this.vaults.save(),
      topple: this.topples.pack(),
      burst: [...this.bursts.used],
      blind: this.foes.map((E) => (E.blind ? 1 : 0)),
    };
  }
  dispose(): void {
    this.bus.clear();
    this.queue.length = 0;
    this.lampFx.length = 0;
  }
}
