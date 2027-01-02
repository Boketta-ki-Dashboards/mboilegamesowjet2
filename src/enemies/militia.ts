import { angDiff, clamp, damp, type Rng } from '../engine/math';
import { STUN_LOCK } from '../gameplay/flashlight';
import { BEAM, CAMP, CLOSET, drawn, EAR, FINALE, PRESSURE, RAGE, TRAIL, within, type Beat } from '../gameplay/pursuit';
import { hop, VAULT, type Leap } from '../gameplay/vault';
import type { CollisionWorld } from '../world/collision';
import type { NavGrid, NavPoint } from '../world/navgrid';
import type { DiffMods, StageParams } from '../gameplay/difficulty';
import type { LockerDef, Node3 } from '../world/builder';
import type { Plan, Portal } from './plan';
import type { DemoAct } from '../gameplay/demo';

/**
 * Zustaende der Verfolgergestalt. CAPTURE ist endgueltig; STUNNED unterbricht alles ausser CAPTURE.
 *
 * Vor jeder Zustandslogik laeuft `urgent()`: koerperliche Naehe und Bedraengung zaehlen immer, auch waehrend einer
 * Abklingzeit, beim Beobachten oder beim Rueckzug. Bis 0.9.0 war er nach jeder Jagd 6 bis 11 s lang blind.
 */
export type MState =
  | 'DORMANT'
  | 'DISTANT_OBSERVE'
  | 'WATCH'
  | 'PATROL'
  | 'FOLLOW'
  | 'ALERT'
  | 'CHASE'
  | 'SEARCH'
  | 'STUNNED'
  | 'LOCKER_INVESTIGATE'
  | 'RETREAT'
  | 'AMBUSH'
  /** geplanter Zimmerhinterhalt: hingehen, seitlich warten, erschrocken umdrehen */
  | 'LURK'
  /** geplanter Spindschreck: hineinsteigen, warten, herausschnellen */
  | 'CLOSET'
  /** Vorfuehrung vor dem ersten Fund: sichtbar, aber noch ohne Wahrnehmung des Spielers */
  | 'SHOW'
  | 'CAPTURE';
export interface PlayerView {
  x: number;
  y: number;
  z: number;
  yaw: number;
  height: number;
  crouch: number;
  sprinting: boolean;
  lightOn: boolean;
  hidden: boolean;
  lit: number;
  speed: number;
  /** Bewegungsrichtung in m/s, fuer das Abfangen */ vx: number;
  vz: number;
  zone: number;
}
/** Woher er weiss, wo er suchen soll. Er kennt nur Orte, die er selbst bemerkt hat oder die ihm jemand gemeldet hat. */
/**
 * Was ein Spieler an ihm ablesen koennen soll (0.17). Haltung, Blick, Schritte, Funk und Musik richten sich danach; der innere Zustand
 * `MState` ist feiner.
 */
export type Mood = 'away' | 'patrol' | 'suspicious' | 'investigate' | 'chase' | 'lastKnown' | 'search' | 'stunned' | 'return';
export type HintSrc = 'sight' | 'sound' | 'light' | 'prints' | 'witness' | 'alarm' | 'radio';
export interface Hint {
  x: number;
  y: number;
  z: number;
  /** Alter in Sekunden */ age: number;
  src: HintSrc;
}
export interface MWorld {
  col: CollisionWorld;
  nav: NavGrid;
  rng: Rng;
  lockers: LockerDef[];
  watch: Node3[];
  patrol: Node3[];
  exit: Node3;
  /** Leuchten: die erste Erscheinung steht gern im Lichtschein. */ lamps: { x: number; z: number }[];
  doors: { x: number; y: number; z: number; yaw: number; zone: number }[];
  mods: { sight: number; hearing: number; speed: number };
  doorOpen(id: number): boolean;
  openDoor(id: number): void;
  doorLocked(id: number): boolean;
  /** Netzknoten liegt hinter dem noch gesperrten Ausgang. */ closed(node: number): boolean;
  /** Dampf oder Schneefahne zwischen zwei Punkten nimmt beiden Seiten die Sicht. */
  veil?(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean;
  /** Ausgaenge einer Zone ins Freie */ portals?(zone: number): Portal[];
  /** Taugt das Plakat dieses Zimmers noch als Ziel, und hat der Spieler Licht zum Blenden? */ open?(p: Plan): boolean;
  flash?(): boolean;
  /** Runde ohne Hinweis: noch haengende Plakate und Posten der heutigen Nacht. */ beat?(): Node3[];
  /** Orte, an denen er in dieser Nacht zum ersten Mal zu sehen sein soll. */ first?: { x: number; z: number }[];
  /** Fehlerstufe 0 bis 5 aus Gespraechen und Kontrollen; gilt fuer jeden Beamten genau einmal */ alarm?(): number;
  /** Hoechsttempo der Jagd auf dieser Schwierigkeit */ cap?: number;
  /** Sprint des Spielers: Grenze fuer den Wutmodus */ top?: number;
  /** Schwierigkeit, fuer Wahrscheinlichkeiten im Wertebereich */ level?: 'easy' | 'normal' | 'hard';
  /** Naechste Art der Streife mit einem Ort dazu; null = frei */ plot?(): { k: Beat; at: Node3; locker?: number } | null;
  /** Ein bewachter Ort wird frei und bleibt es eine Weile */ left?(at: { x: number; z: number }): void;
  /** Pflichtziele dieser Nacht, an denen er nicht wohnen darf */ targets?(): readonly Node3[];
  /** Andere Zugaenge und Abkuerzungen */ gates?(): readonly Node3[];
  /** Deckt jemand glaubhaft diesen Schrank? */ covered?(id: number): boolean;
  /** Sitzt der Spieler wirklich in diesem Schrank? Gefragt wird erst, wenn die Tuer offen ist. */ inside?(id: number): boolean;
  /** Gefallene Hindernisse, siehe gameplay/topple.ts */ litter?: {
    readonly any: boolean;
    lies(i: number): boolean;
    ahead(x: number, y: number, z: number, dx: number, dz: number): number;
    cost(i: number): { sec: number; how: 'smash' | 'shove' };
    middle(i: number): { x: number; z: number };
    /** Raeumt schon ein anderer? */ taken(i: number, who: Militia): boolean;
    heave(i: number, k: number): void;
    clear(i: number): void;
    drag(x: number, y: number, z: number): number;
  };
  /** Ueberstiege: Belegung und Sperre fuehrt die Sitzung */ vault?: {
    open(id: number): boolean;
    take(id: number, who: string): boolean;
    land(id: number, who: string): void;
    h(id: number): number;
  };
  emit(
    e:
      | 'alert'
      | 'chase'
      | 'lost'
      | 'search'
      | 'capture'
      | 'handle'
      | 'step'
      | 'spawn'
      | 'vanish'
      | 'rattle'
      | 'peek'
      | 'quiet'
      | 'knife'
      | 'winded'
      | 'told'
      | 'doubt'
      | 'listen'
      | 'cut'
      | 'arrive'
      | 'lurk'
      | 'tell'
      | 'startle'
      | 'burst'
      | 'reel'
      | 'climb'
      | 'kneel'
      | 'flinch'
      | 'vault'
      | 'landed'
      | 'empty'
      | 'rage'
      | 'squint'
      | 'doubted'
      | 'moveon'
      | 'giveup'
      | 'closeup'
      /** von der Schranktuer umgeworfen, vom Hindernis getroffen, wieder auf den Beinen */
      | 'fell'
      | 'bump'
      | 'upright',
    d?: { kind?: 'touch' | 'locker'; id?: number },
  ): void;
}
export const CONTACT = 0.95;
/** Radius seines Koerpers; der Spieler (0,3 m) kommt nie naeher als die Summe heran. */
export const BODY = 0.34;
/** Wirkung je Fehlerstufe, immer vom Grundwert: Tempo, Suchdauer, Dauer des Rueckzugs */
export const ERR = { speed: 0.01, search: 0.04, rest: 0.01 };
/** Dauer und Tempo nach dem ersten Treffer im Finale */
export const FLINCH = 1.5;
export const FLINCH_PACE = 0.8;
/** In Gebaeuden wirkt eine volle Blendung so viele Sekunden laenger; dafuer bleibt er dort */
export const ROOM_STUN = 1;
/** Bei freier Sicht bis zu dieser Entfernung erkennt er den Spieler trotz Nachbild sofort wieder */
export const KNOWN = 5.5;
/** So lange taumelt er zurueck */
export const REEL = 0.85;
const VIEW_COS = Math.cos(1.08);
/** Dauer der heissen Spur */
const HOT = 24;

export class Militia {
  x = 0;
  y = 0;
  z = 0;
  yaw = 0;
  speed = 0;
  state: MState = 'DORMANT';
  t = 0;
  stage = 0;
  aware = 0;
  /** Schrittzyklus in halben Umlaeufen */ gait = 0;
  walked = 0;
  headYaw = 0;
  lx = 0;
  ly = 0;
  lz = 0;
  sinceSeen = 99;
  captureKind: 'touch' | 'locker' = 'touch';
  cool = 0;
  seenByPlayer = 0;
  unseen = 0;
  lockerId = -1;
  blocked = 0;
  /** Sekunden, in denen er weder reagiert noch zugreift (Geist hat dem Spieler gerade die Kontrolle genommen). */ grace = 0;
  /** Die erste Sichtung hat wirklich stattgefunden. */ sighted = false;
  /** Luft 1..0; bei 0 ist er kurz ausser Atem. */ breath = 1;
  winded = false;
  /** Nach dem Blenden sieht er noch einige Sekunden schlecht. */ dazzle = 0;
  /** Finale: der erste Treffer sitzt schon, der naechste haelt ihn wirklich auf. */ blind = false;
  /** Sekunden, in denen er mit der Hand vor den Augen weiterlaeuft */ flinch = 0;
  /** Juengster Hinweis; bleibt nach dem Verlust des Sichtkontakts stehen und altert. */ hint: Hint | null = null;
  /** Er steht still und lauscht: hoert dann deutlich besser. */ ear = 0;
  /** Was ihn gerade fuehrt, solange er einem Hinweis nachgeht. */ lead: HintSrc | null = null;
  /** Geplanter Hinterhalt dieser Nacht; null, sobald er verbraucht ist oder nie geplant war. */ plan: Plan | null = null;
  /** go: unterwegs, wait: wartet, turn: hat den Spieler bemerkt und dreht sich um */ lurk: 'go' | 'wait' | 'turn' = 'go';
  /** Reaktionszeit, die der Spieler nach dem Erschrecken mindestens hat */ static readonly FAIR = 1.15;
  private tellT = 0;
  private plannedAt = 0;
  /** Er wurde in einem Gebaeude geblendet */ private indoors = false;
  private staggers = false;
  /** Heisse Spur in Sekunden: nach Jagd oder Blendung reagiert er auf erneuten Sichtkontakt ohne Bedenkzeit */ hot = 0;
  /** Gerade erst wieder zu sich gekommen: ein Augenblick, bevor er zugreift */ private woke = 0;
  /** Seit wann er ihn nicht mehr gehoert hat */ private sinceHeard = 99;
  /** Wohin der Spieler beim Verlust des Sichtkontakts unterwegs war, soweit man es sehen konnte */
  private track: { x: number; y: number; z: number } | null = null;
  /** Fluchtwege dieser Nacht: wo er ihn verlor und wo er ihn danach wiedersah */
  private routes: { x: number; y: number; z: number; to: { x: number; y: number; z: number } | null }[] = [];
  private knelt = false;
  private legs: Node3[] = [];
  private pause = 0;
  private campT = 0;
  /** Zeit am selben Pflichtziel, ihre Grenze und wann er das naechste Mal nachsieht */ private siege = { t: 0, max: 0, next: 0 };
  /** Nach einem Sichtverlust: wie lange er nachsetzt und danach sucht */ private patience = { follow: 0, search: 10 };
  /** Sekunden der laufenden Suche samt Schrankkontrollen, und ob ihr eine Jagd vorausging */ private sought = 0;
  private after = false;
  /** Er hat gerade aufgegeben und geht zurueck auf Streife */ back = 0;
  /** Gehoertes liegt fuer eine Weile um denselben Betrag daneben */ private blur = { a: 0, k: 0, t: 0 };
  private lastZone = 0;
  private touchT = 0;
  private misses = 0;
  private lvx = 0;
  private lvz = 0;
  private enterTo: { x: number; y: number; z: number } | null = null;
  private path: NavPoint[] = [];
  private pi = 0;
  private goal = { x: 1e9, y: 0, z: 0 };
  private repath = 0;
  private stuck = 0;
  /**
   * Mischa im Visier: er zeigt auf ihn, geht hin und haelt ihn fest. Jeder Blitz, jeder Hinweis und der Spieler selbst brechen das
   * sofort ab.
   */
  prey: { x: number; y: number; z: number; hold: number; wait: number } | null = null;
  /** Laufender Ueberstieg; solange er dauert, entscheidet er nichts anderes. */ over: Leap | null = null;
  /** Wer zuletzt wo hinueberstieg: gegen endloses Hin und Her */ private crossed: { id: number; n: number; t: number } = {
    id: -1,
    n: 0,
    t: 0,
  };
  /** Kennung fuer Belegungen */ tag = 'foe0';
  private wait = 0;
  private points: { x: number; y: number; z: number; locker: number; look?: number }[] = [];
  private doorT = 0;
  /** Hand an der Klinke, 0 bis 1: greift beim Oeffnen zu und laesst danach los */ knob = 0;
  private retreatAt = { x: 0, y: 0, z: 0 };
  private dormantT = 0;
  constructor(
    private w: MWorld,
    public p: StageParams,
    public d: DiffMods,
  ) {}
  /** Schrittlaenge der laufenden Gangart. */
  get pace(): number {
    return this.speed > 2.8 ? 1.5 : 0.86;
  }
  get visible(): boolean {
    return this.state !== 'DORMANT';
  }
  /** Dauer der Blendung auf dieser Schwierigkeit; am Boden die Zeit bis zum Aufstehen. */
  get stunTime(): number {
    if (this.downed) return this.downed.sec;
    return (this.d.stun * this.rest + (this.indoors ? ROOM_STUN : 0)) / this.visor;
  }
  private get alarm(): number {
    return Math.min(5, this.w.alarm?.() ?? 0);
  }
  /** Gewarnt kehrt er nach dem Blenden etwas frueher zurueck. */
  private get rest(): number {
    return 1 - ERR.rest * this.alarm;
  }
  /** Abstand zum Spieler beim letzten Schritt */ private gap = 99;
  /**
   * Er ist wirklich hinter dem Spieler her. Die beilaeufige Schrankkontrolle einer Runde weit weg zaehlt nicht dazu: Dabei laeuft
   * keine Verfolgungsmusik, und Stadt, Ermittler und Geist leben weiter.
   */
  get dangerous(): boolean {
    if (this.state !== 'LOCKER_INVESTIGATE') return this.state === 'CHASE' || this.state === 'ALERT';
    return !!this.inspect?.sure || this.gap < 9 || !!this.w.inside?.(this.lockerId);
  }
  get stunnable(): boolean {
    return (
      this.visible &&
      this.state !== 'CAPTURE' &&
      this.state !== 'STUNNED' &&
      this.state !== 'DISTANT_OBSERVE' &&
      this.state !== 'SHOW' &&
      !this.closed &&
      !this.over
    );
  }
  /** Er sitzt im geschlossenen Spind und ist nicht zu sehen. */
  get closed(): boolean {
    return this.state === 'CLOSET' && this.lurk === 'wait';
  }
  /** Er wartet still an seinem Platz; nur Vorzeichen verraten ihn. */
  get lurking(): boolean {
    return (this.state === 'LURK' || this.state === 'CLOSET') && this.lurk === 'wait';
  }
  get knife(): boolean {
    return this.p.knife && (this.state === 'CHASE' || this.state === 'ALERT' || this.state === 'CAPTURE');
  }
  private set(s: MState): void {
    if (this.state === 'CAPTURE') return;
    if (s !== 'SHOW' && s !== this.state) this.gesture = '';
    this.state = s;
    this.t = 0;
  }
  dist(p: { x: number; z: number }): number {
    return Math.hypot(p.x - this.x, p.z - this.z);
  }

  get mood(): Mood {
    switch (this.state) {
      case 'CHASE':
        return this.sinceSeen < 0.6 ? 'chase' : 'lastKnown';
      case 'CAPTURE':
        return 'chase';
      case 'STUNNED':
        return 'stunned';
      case 'ALERT':
        return 'suspicious';
      case 'FOLLOW':
        return this.pause > 0 ? 'suspicious' : 'investigate';
      case 'LOCKER_INVESTIGATE':
        return 'investigate';
      case 'SEARCH':
      case 'AMBUSH':
        return 'search';
      case 'DORMANT':
      case 'LURK':
      case 'CLOSET':
        return 'away';
      case 'PATROL':
        return this.back > 0 ? 'return' : this.aware > 0.25 || this.ear > 0 ? 'suspicious' : 'patrol';
      default:
        return 'patrol';
    }
  }
  /** Sekunden seit dem letzten Hinweis; 999 = keiner */
  get hintAge(): number {
    return this.hint?.age ?? 999;
  }
  /** Diesen Schrank hat er gerade erst geprueft oder bewusst ausgelassen. */
  knows(locker: number): boolean {
    return this.checked.has(locker);
  }
  /** Zone, in der er den Spieler zuletzt gesehen hat (0 = draussen). */
  get hintZone(): number {
    return this.lastZone;
  }
  /** Kapitel geschafft: er bleibt stehen und ist keine Gefahr mehr. */
  standDown(): void {
    if (this.state === 'CAPTURE') return;
    this.state = 'DORMANT';
    this.dormantT = 1e9;
    this.path = [];
    this.speed = 0;
  }

  /** Neue Eskalationsstufe. Stufe 1 weckt die Figur; hoehere Stufen aendern nur Parameter, nie laufende Jagden. */
  setStage(n: number, p: StageParams): void {
    this.stage = n;
    this.p = p;
    // Jede Stufe wirkt sofort, auch auf eine bereits anwesende Figur
    if (n >= 1 && this.state === 'SHOW') {
      // Aus der Vorfuehrung wird Ernst: er ist schon da und hat aufgehorcht
      this.script = null;
      this.gesture = '';
      this.set('DISTANT_OBSERVE');
      this.unseen = 0;
    }
    if (n >= 1 && this.state === 'DORMANT') this.dormantT = Math.min(this.dormantT, n === 1 ? 2.5 : 1.2);
    if (n === 2 && (this.state === 'DISTANT_OBSERVE' || this.state === 'RETREAT')) {
      this.set('WATCH');
      this.path = [];
      this.seenByPlayer = 0;
    }
    if (n >= 3 && (this.state === 'DISTANT_OBSERVE' || this.state === 'WATCH' || this.state === 'RETREAT')) {
      this.set('PATROL');
      this.path = [];
    }
    if (n >= 3) this.cool = 0;
    if (n === 5 && this.visible) this.w.emit('knife');
  }

  /** Sieht die Figur den Spieler? (Sichtkegel + echte Sichtlinie auf Kopf oder Brust) */
  sees(p: PlayerView, range = this.sightRange(p)): boolean {
    if (p.hidden) return false;
    const dx = p.x - this.x,
      dz = p.z - this.z,
      d = Math.hypot(dx, dz);
    if (d > range || Math.abs(p.y - this.y) > 7) return false;
    if (d > 1.6 && (dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) / d < VIEW_COS - (this.state === 'CHASE' ? 0.45 : 0)) return false;
    const e = this.y + 1.72;
    if (d > 1.3 && this.w.veil?.(this.x, e, this.z, p.x, p.y + p.height * 0.8, p.z)) return false;
    return (
      this.w.col.los(this.x, e, this.z, p.x, p.y + p.height * 0.93, p.z) ||
      this.w.col.los(this.x, e, this.z, p.x, p.y + p.height * 0.62, p.z)
    );
  }
  sightRange(p: PlayerView): number {
    const R = this.p.sight * this.d.sight * this.w.mods.sight * (p.lightOn ? 1.25 : 0.92) * (p.crouch > 0.4 ? 0.7 : 1) * p.lit;
    // Das Nachbild nimmt ihm die Ferne, nicht die Naehe
    return this.dazzle > 0 ? Math.max(R * 0.42, Math.min(R, KNOWN)) : R;
  }
  /** Freie Sicht auf kurze Distanz, gleich wohin er gerade blickt: er sieht sich um. Durch Waende geht das nie. */
  private beside(p: PlayerView): boolean {
    const e = this.y + 1.72;
    if (p.hidden || this.dist(p) > KNOWN || Math.abs(p.y - this.y) > 2.4) return false;
    if (this.dist(p) > 1.3 && this.w.veil?.(this.x, e, this.z, p.x, p.y + p.height * 0.8, p.z)) return false;
    return (
      this.w.col.los(this.x, e, this.z, p.x, p.y + p.height * 0.93, p.z) ||
      this.w.col.los(this.x, e, this.z, p.x, p.y + p.height * 0.62, p.z)
    );
  }
  /** Geraeusch an Position: er merkt sich den Ort und geht nachsehen. */
  hear(x: number, y: number, z: number, r: number, p: PlayerView): void {
    // Der kurze Schutz waehrend eines Ueberstiegs (0,15 s) macht ihn nicht taub fuer den Aufprall
    if (this.stage < 1 || p.hidden || this.grace > 0.2 || !this.visible) return;
    const R =
        r *
        this.p.hearing *
        this.w.mods.hearing *
        (this.cool > 0 ? 0.7 : 1) *
        (this.ear > 0 ? 1.55 : 1) *
        // Geblendet hoert er fast so gut wie sonst: wer wegrennt, verraet die Richtung
        (this.state === 'STUNNED' ? 0.85 : 1),
      d = Math.hypot(x - this.x, z - this.z);
    if (d > R) return;
    if (d > R * 0.55 && !this.w.col.los(this.x, this.y + 1.7, this.z, x, y + 1, z)) return;
    if (this.state === 'FOLLOW' && d >= 9 && this.lead !== 'sound') return;
    if (this.state === 'CHASE') {
      // Auf der Jagd bleibt er in Bewegung: Schritte hinter der Ecke fuehren ihn weiter, solange er sie hoert
      if (this.sinceSeen < 0.3) return;
      this.sinceHeard = 0;
      const q = this.guess(x, y, z, d);
      this.lx = q.x;
      this.ly = y;
      this.lz = q.z;
      this.track = null;
      this.repath = Math.min(this.repath, 0.25);
      this.hint = { ...q, y, age: 0, src: 'sound' };
      return;
    }
    const q = this.guess(x, y, z, d);
    this.tell('sound', q.x, y, q.z);
  }
  /**
   * Ohren sind keine Augen: aus der Naehe und bei freier Linie weiss er den Ort, sonst nur die Gegend. Der Irrtum bleibt einige
   * Sekunden derselbe, sonst wuerden viele Schritte ihn herausmitteln.
   */
  private guess(x: number, y: number, z: number, d: number): { x: number; z: number } {
    const clear = this.w.col.los(this.x, this.y + 1.7, this.z, x, y + 1, z);
    if (clear && d < EAR.clear) return { x, z };
    const B = this.blur;
    if (B.t <= 0) Object.assign(B, { a: this.w.rng() * 6.283, k: 0.45 + this.w.rng() * 0.55, t: EAR.hold });
    const r = Math.min(EAR.max, d * EAR.per + (clear ? 0 : EAR.wall)) * B.k,
      k = this.w.nav.nearest(x + Math.sin(B.a) * r, y, z + Math.cos(B.a) * r, 2.5);
    return k >= 0 && !this.w.closed(k) ? { x: this.w.nav.x[k], z: this.w.nav.z[k] } : { x, z };
  }
  /**
   * Ein Hinweis erreicht ihn: selbst gehoert, Spur, Zeuge, Klingel oder Funk. Er geht zu Fuss hin; `via` wird vorher geprueft.
   * Wer gerade gesehen wird, lenkt ihn damit nicht ab.
   */
  tell(src: HintSrc, x: number, y: number, z: number, via?: Node3 | null): boolean {
    const S = this.state;
    // Eine blosse Routinekontrolle laesst er fuer eine Glocke oder einen Zuruf liegen, solange die Tuer noch zu ist
    const idle =
      S === 'LOCKER_INVESTIGATE' && !!this.inspect && !this.inspect.sure && this.inspect.open < 0 && (src === 'alarm' || src === 'witness');
    if (S === 'CAPTURE' || (S === 'LOCKER_INVESTIGATE' && !idle) || S === 'ALERT' || (S === 'CHASE' && this.sinceSeen < 2.2)) return false;
    if (idle) {
      this.inspect = null;
      this.lockerId = -1;
    }
    // Eine laufende eigene Beobachtung wiegt schwerer als ein aelterer Bericht
    if (this.hint && this.hint.src === 'sight' && this.hint.age < 3 && src === 'radio') return false;
    this.prey = null;
    this.hint = { x, y, z, age: 0, src };
    this.lx = x;
    this.ly = y;
    this.lz = z;
    if (S === 'DORMANT' || S === 'STUNNED' || S === 'DISTANT_OBSERVE' || S === 'RETREAT' || S === 'CLOSET' || S === 'LURK') return true;
    if (S === 'WATCH' && src !== 'witness' && src !== 'alarm') return true;
    if (S === 'SEARCH' && src === 'sound') {
      this.points.unshift({ x, y, z, locker: -1 });
      this.path = [];
      this.wait = 0;
      return true;
    }
    this.legs = via ? [via, { x, y, z }] : [{ x, y, z }];
    this.knelt = false;
    this.gesture = '';
    this.lead = src;
    this.pause = src === 'alarm' || src === 'witness' ? 0.9 : src === 'prints' ? 0.35 : 0.2;
    this.set('FOLLOW');
    this.path = [];
    this.w.emit('told');
    return true;
  }
  /**
   * Ablenkung: Knall oder Radio. `k` ist die Wirkung (1 = frisch, faellt mit jeder Wiederholung an derselben Stelle). Wer den Spieler
   * deutlich sieht, zuckt nur; wer ihn kaum noch sieht, zoegert; wer ihn nicht sieht, geht nachsehen.
   */
  decoy(x: number, y: number, z: number, r: number, k: number, loud: boolean): 'gone' | 'jolt' | 'none' {
    if (this.stage < 1 || !this.visible || this.state === 'STUNNED' || this.state === 'CAPTURE' || this.lurking) return 'none';
    const d = Math.hypot(x - this.x, z - this.z);
    if (d > r * Math.min(1.25, this.p.hearing * this.w.mods.hearing) || (loud && this.w.rng() > k)) return 'none';
    if (this.state === 'CHASE' && this.sinceSeen < 0.8) {
      if (!loud) return 'none';
      const clear = this.gap < 10 && this.dazzle <= 0;
      this.jolt = Math.max(this.jolt, clear ? 0.35 : 1.1);
      // Nur ein Schemen in der Ferne: Der Knall ist die bessere Spur
      if (clear || this.w.rng() > 0.6 * k) return 'jolt';
      this.sinceSeen = 0.8;
    }
    if (this.state === 'LOCKER_INVESTIGATE' && !loud) return 'none';
    this.inspect = null;
    this.lockerId = -1;
    this.hint = { x, y, z, age: 0, src: 'sound' };
    Object.assign(this, { lx: x, ly: y, lz: z });
    this.track = null;
    this.legs = [{ x, y, z }];
    this.lead = 'sound';
    this.knelt = false;
    this.gesture = '';
    this.pause = loud ? 0.45 : 0.25;
    if (this.state !== 'FOLLOW') this.set('FOLLOW');
    this.path = [];
    this.w.emit('told');
    return 'gone';
  }
  /** Zusammengezuckt: fuer diesen Moment fast auf der Stelle */ jolt = 0;
  /** Er bleibt stehen und horcht. */
  listen(sec: number): void {
    if (this.state !== 'PATROL' && this.state !== 'SEARCH') return;
    this.ear = sec;
    this.wait = Math.max(this.wait, sec);
    this.w.emit('listen');
  }
  /**
   * Abschneiden: aus der zuletzt beobachteten Laufrichtung schliesst er auf den naechsten Engpass und laeuft wirklich dorthin.
   * Wer nach dem Abbiegen anders weiterlaeuft, spielt diese Annahme aus.
   */
  cutoff(P: Node3[], sec = 6): boolean {
    // Nach einer Blendung sucht er erst dort, wo er ihn zuletzt sah
    if (!P.length || this.sinceSeen > 9 || this.dazzle > 0 || (this.state !== 'SEARCH' && this.state !== 'PATROL')) return false;
    const qx = this.lx + this.lvx * sec,
      qz = this.lz + this.lvz * sec,
      q = [...P].sort((a, b) => Math.hypot(a.x - qx, a.z - qz) - Math.hypot(b.x - qx, b.z - qz))[0];
    if (Math.hypot(q.x - this.x, q.z - this.z) < 3) return false;
    this.go(q.x, q.y, q.z);
    if (this.path.length < 2) return false;
    this.set('AMBUSH');
    this.guard = Math.atan2(this.lx - q.x, this.lz - q.z);
    this.wait = 0;
    this.haste = 2.1;
    this.w.emit('cut');
    return true;
  }
  /** Zu zweit auf den Fersen waere kein Spiel: Dieser hier bricht ab und laeuft zu einem Engpass voraus. */
  detour(q: Node3, p: { x: number; z: number }): boolean {
    if (this.state !== 'CHASE' && this.state !== 'SEARCH') return false;
    this.go(q.x, q.y, q.z);
    if (this.path.length < 2) return false;
    this.set('AMBUSH');
    this.guard = Math.atan2(p.x - q.x, p.z - q.z);
    this.wait = 0;
    this.haste = 2.1;
    this.w.emit('cut');
    return true;
  }
  private haste = 1.5;
  private get press(): (typeof PRESSURE)['normal'] {
    return PRESSURE[this.w.level ?? 'normal'];
  }
  /** Heisse Spur: Er hat den Spieler gerade erst verloren und hoert ihn laufen, sieht frische Abdruecke oder sein Licht. */
  private get keen(): boolean {
    return (
      (this.lead === 'sound' || this.lead === 'prints' || this.lead === 'light') && (this.rage > 0 || this.hot > HOT - this.press.trail)
    );
  }
  /** Volles Jagdtempo; ausser im Albtraum immer unter dem Sprint des Spielers. */
  private get full(): number {
    const v = this.p.chase * this.d.speed * this.w.mods.speed * (1 + ERR.speed * this.alarm) * this.surge,
      cap = this.w.cap ?? 99;
    // Wut: ein fester Aufschlag, der sich weder mit sich selbst noch mit anderen Zuschlaegen aufschaukelt
    if (this.rage > 0) return Math.min(Math.max(cap, (this.w.top ?? cap) * RAGE.cap), Math.min(cap, v) * RAGE.speed);
    return Math.min(cap, v) * this.glare;
  }
  /** Restzeit des Wutmodus nach einer vollen Blendung */ rage = 0;
  /** Dunkle Sichtglaeser: So viel laenger muss man ihn anleuchten, und so viel kuerzer haelt es ihn auf (1 = Miliz) */ visor = 1;
  /** Ploetzlich schneller oder ungewoehnlich ruhig (1 = wie jeder); die Obergrenze der Schwierigkeit gilt weiter */ surge = 1;
  /** Belichtung durch die Lampe, 0..1; ab BEAM.react wehrt er ab (session.ts fuehrt sie) */ exposed = 0;
  /** Tempo waehrend der Belichtung */
  private get glare(): number {
    const r = BEAM.react / BEAM.full;
    if (this.exposed <= r) return 1;
    const k = clamp((this.exposed - r) / (1 - r), 0, 1);
    return BEAM.slow[0] + (BEAM.slow[1] - BEAM.slow[0]) * k;
  }
  /** Der Kegel trifft sein Gesicht (0..1). Der Moment, in dem er den Arm hochreisst, ist zu hoeren. */
  expose(v: number): void {
    const r = BEAM.react / BEAM.full;
    if (this.exposed < r && v >= r) this.w.emit('squint');
    this.exposed = v;
  }
  /**
   * Was er im Augenblick der Blendung wusste. Nur daran knuepft er danach wieder an: kein Punkt davon stammt aus der Zeit, in der er
   * nichts sah, ausser er hat etwas gehoert.
   */
  memory: {
    state: MState;
    at: { x: number; y: number; z: number };
    dir: { x: number; z: number };
    sound: { x: number; y: number; z: number } | null;
    zone: number;
    storey: number;
    way: { x: number; y: number; z: number } | null;
    /** Verfolgungsdruck 0..1: wie lange und wie knapp die Jagd schon lief */ press: number;
    goal: { x: number; y: number; z: number } | null;
  } | null = null;
  /** Zuletzt benutzte Tuer oder Kante des Spielers, soweit er sie gesehen oder gehoert hat */ private way: {
    x: number;
    y: number;
    z: number;
    t: number;
  } | null = null;
  /** Sekunden der laufenden Jagd */ private chased = 0;
  /** Der Spieler ging durch eine Tuer oder ueber eine Kante. Er merkt es sich nur, wenn er es mitbekommen konnte. */
  mark(x: number, y: number, z: number, loud: number): void {
    if (!this.visible || this.stage < 1) return;
    const d = Math.hypot(x - this.x, z - this.z);
    if (this.sinceSeen < 1.2 || d < loud * this.p.hearing * this.w.mods.hearing) this.way = { x, y, z, t: 0 };
  }
  /** Auf Funkspruch ein Tor sichern: er laeuft wirklich hin, wartet dort und sieht in die gemeldete Richtung. */
  hold(q: Node3, from: { x: number; y: number; z: number }): boolean {
    if (!['PATROL', 'SEARCH', 'WATCH', 'FOLLOW', 'RETREAT', 'DISTANT_OBSERVE'].includes(this.state)) return false;
    this.lx = from.x;
    this.ly = from.y;
    this.lz = from.z;
    if (Math.hypot(q.x - this.x, q.z - this.z) > 2) {
      this.go(q.x, q.y, q.z);
      if (this.path.length < 2) return false;
    }
    this.set('AMBUSH');
    this.guard = Math.atan2(from.x - q.x, from.z - q.z);
    this.wait = 0;
    this.haste = 2.1;
    return true;
  }
  /**
   * Erster Treffer im Finale: kein Halt, kein Rueckzug. Er hebt die Hand, wendet den Kopf ab und laeuft anderthalb Sekunden
   * langsamer weiter auf den Ort zu, an dem er den Spieler gerade gesehen hat.
   */
  shield(p: PlayerView): void {
    if (this.state === 'CAPTURE') return;
    this.prey = null;
    this.blind = true;
    this.flinch = FLINCH;
    this.touchT = 0;
    this.lx = p.x;
    this.ly = p.y;
    this.lz = p.z;
    this.sinceSeen = 0;
    if (this.state !== 'CHASE') this.startChase();
    this.w.emit('flinch');
  }
  /** Umgeworfen: fall = Schranktuer, stagger = Hindernis getroffen. `yaw`: Richtung, in die es ihn wirft */
  downed: { k: 'fall' | 'stagger'; sec: number; yaw: number } | null = null;
  /** Raeumt gerade ein Hindernis aus dem Weg */ heave: { id: number; t: number; sec: number; how: 'smash' | 'shove' } | null = null;
  /**
   * Er verliert das Gleichgewicht. Wissen und Spur bleiben wie bei einer Blendung: Danach jagt er weiter, wenn er den Spieler
   * sieht, und sucht sonst dort, woher der Schlag kam.
   */
  topple(yaw: number, sec: number, k: 'fall' | 'stagger', from: { x: number; y: number; z: number }): void {
    if (this.state === 'CAPTURE' || !this.visible) return;
    this.stun({ ...from, vx: 0, vz: 0, zone: this.lastZone });
    this.staggers = false;
    this.indoors = false;
    this.downed = { k, sec, yaw };
    // Er faellt nach hinten und sieht dabei die Tuer, die ihn traf
    this.yaw = yaw + Math.PI;
    this.w.emit(k === 'fall' ? 'fell' : 'bump');
  }
  /** Der Weg hat sich geaendert (Hindernis gefallen oder geraeumt): beim naechsten Schritt neu planen. */
  reroute(): void {
    if (this.state !== 'CHASE' && this.state !== 'SEARCH' && this.state !== 'PATROL') return;
    this.repath = 0;
    if (this.state !== 'CHASE' && this.path.length > this.pi) this.go(this.goal.x, this.goal.y, this.goal.z);
  }
  /** Der Stoss traegt ihn einen Schritt zurueck, nie durch eine Wand. */
  private tumble(dt: number): void {
    const D = this.downed!,
      u = this.t / 0.42;
    this.speed = 0;
    if (u >= 1) return;
    const v = (D.k === 'fall' ? 2.9 : 2.2) * (1 - u),
      r = this.w.col.resolve(this.x + Math.sin(D.yaw) * v * dt, this.z + Math.cos(D.yaw) * v * dt, 0.27, this.y, 1.8),
      g = this.w.col.ground(r.x, r.z, this.y);
    if (Math.abs(g.y - this.y) > 0.5) return;
    this.x = r.x;
    this.z = r.z;
    this.y = g.y;
  }
  /** Volle Blendung. `from`: woher das Licht kam; diesen Ort kennt er danach als letzten Aufenthalt. */
  stun(from?: { x: number; y: number; z: number; vx: number; vz: number; zone: number }): void {
    if (this.state === 'CAPTURE') return;
    if (from) {
      Object.assign(this, { lx: from.x, ly: from.y, lz: from.z, lvx: from.vx, lvz: from.vz, sinceSeen: 0 });
      this.lastZone = from.zone;
    }
    this.memory = {
      state: this.state,
      at: { x: this.lx, y: this.ly, z: this.lz },
      dir: { x: this.lvx, z: this.lvz },
      sound: null,
      zone: this.lastZone,
      storey: this.ly,
      way: this.way && this.way.t < 12 ? { x: this.way.x, y: this.way.y, z: this.way.z } : null,
      press: clamp(this.chased / 20 + (this.sinceSeen < 1 ? 0.4 : 0), 0, 1),
      goal: this.hint ? { x: this.hint.x, y: this.hint.y, z: this.hint.z } : null,
    };
    this.prey = null;
    this.downed = null;
    this.heave = null;
    this.blind = false;
    this.flinch = 0;
    this.exposed = 0;
    this.rage = 0;
    this.hint = null;
    const k = this.w.nav.nearest(this.x, this.y, this.z, 1.5);
    this.indoors = k >= 0 && this.w.nav.zone[k] > 0;
    // Ein Hinterhalt endet mit der Blendung; danach ist es eine gewoehnliche Verfolgung
    if (this.state === 'LURK' || this.state === 'CLOSET') {
      this.plan = null;
      this.lockerId = -1;
    }
    this.set('STUNNED');
    this.staggers = true;
    this.path = [];
    this.track = null;
    this.speed = 0;
    this.touchT = this.doorT = 0;
    this.hot = HOT;
    if (this.indoors) this.w.emit('reel');
  }
  /** Er taumelt aus dem Licht zurueck, Schritt fuer Schritt und nie durch eine Wand; das gibt auch enge Gaenge frei. */
  private reel(dt: number): void {
    const u = this.t / REEL;
    if (u >= 1 || !this.staggers) {
      this.speed = damp(this.speed, 0, 12, dt);
      return;
    }
    const v = 2.1 * (1 - u) * (0.55 + 0.45 * Math.abs(Math.cos(u * 5.2))),
      a = this.yaw + Math.sin(u * 6) * 0.35,
      r = this.w.col.resolve(this.x - Math.sin(a) * v * dt, this.z - Math.cos(a) * v * dt, 0.27, this.y, 1.8),
      g = this.w.col.ground(r.x, r.z, this.y);
    this.speed = v;
    if (Math.abs(g.y - this.y) > 0.4) return;
    const was = Math.floor(this.gait - 0.5);
    // Rueckwaerts laeuft auch der Schrittzyklus rueckwaerts
    this.gait -= Math.hypot(r.x - this.x, r.z - this.z) / 0.5;
    if (Math.floor(this.gait - 0.5) < was) this.w.emit('step');
    this.x = r.x;
    this.z = r.z;
    this.y = g.y;
  }
  /**
   * Die Blendung laesst nach. Wer noch in seiner Naehe steht oder zu sehen ist, wird sofort weiter gejagt; sonst sucht er dort, wo
   * er den Spieler zuletzt gesehen hat, zuerst in dessen Laufrichtung. Wo der Spieler inzwischen ist, weiss er nicht.
   */
  private recover(p: PlayerView): void {
    this.aware = 0;
    // Das Nachbild haelt so lange wie die Sperre der Lampe und schadet nur auf Entfernung
    // Ein Sturz blendet nicht
    const fell = !!this.downed;
    if (!fell) this.dazzle = Math.max(3.5, STUN_LOCK - this.stunTime + 0.6);
    this.downed = null;
    this.indoors = false;
    this.hot = HOT;
    const M = this.memory,
      H = this.hint as { x: number; y: number; z: number; src: HintSrc } | null;
    // Hand vom Gesicht, aufrichten, los: zwei Sekunden lang entschlossener als sonst
    this.rage = fell ? 0 : this.press.rage;
    this.w.emit(fell ? 'upright' : 'rage');
    if (this.beside(p) || this.sees(p)) {
      this.sinceSeen = 0;
      this.lx = p.x;
      this.ly = p.y;
      this.lz = p.z;
      this.startChase();
      this.woke = 0.3;
      return;
    }
    // Hoerte er ihn weglaufen, geht er dem Geraeusch nach; sonst dorthin, wo er ihn zuletzt sah, und in dessen Laufrichtung weiter
    if (H && H.src !== 'sight') {
      this.track = { x: H.x, y: H.y, z: H.z };
      if (M) M.sound = this.track;
    } else this.track = this.ahead();
    this.beginSearch();
    // Danach die Tuer oder das Fenster, durch das er zuletzt verschwunden ist
    if (M?.way && Math.hypot(M.way.x - this.x, M.way.z - this.z) > 2) this.points.splice(1, 0, { ...M.way, locker: -1, look: 0.6 });
  }
  /**
   * Spieler steigt in einen Schrank. Nur wer den Einstieg sieht, kennt den Schrank. Ein lautes, sehr spaetes Einsteigen verraet
   * die Gegend, nicht die Tuer. Sonst verliert er die Spur und zieht weiter.
   */
  onLocker(id: number, p: PlayerView, inSight: boolean, loud = false): 'caught' | 'suspicious' | 'safe' {
    if (!this.visible || this.state === 'STUNNED' || this.state === 'DISTANT_OBSERVE' || this.state === 'RETREAT') {
      if (this.state === 'STUNNED') this.lockerId = -1;
      return 'safe';
    }
    const d = this.dist(p),
      hunting = this.state === 'CHASE' || this.state === 'ALERT',
      L = this.w.lockers[id],
      fx = L.x + Math.sin(L.yaw) * 0.7,
      fz = L.z + Math.cos(L.yaw) * 0.7,
      // Freie Sicht auf die Tuer selbst, auf derselben Etage
      door =
        Math.abs(L.y - this.y) < 3 &&
        this.w.col.los(this.x, this.y + 1.72, this.z, fx, L.y + 1.3, fz) &&
        !this.w.veil?.(this.x, this.y + 1.7, this.z, fx, L.y + 1.3, fz);
    if (door && d <= this.p.seenLocker && (inSight || (hunting && this.sinceSeen < 0.6)) && this.w.rng() < CLOSET.seen) {
      this.toLocker(id, true);
      return 'caught';
    }
    if (inSight && door) {
      // Aus der Ferne gesehen: er kennt die Reihe und ruettelt dort nach
      this.lx = L.x + Math.sin(L.yaw) * 2.2;
      this.ly = L.y;
      this.lz = L.z + Math.cos(L.yaw) * 2.2;
      this.beginSearch(false);
      this.points.splice(1, 0, { x: L.x + Math.sin(L.yaw) * 1.1, y: L.y, z: L.z + Math.cos(L.yaw) * 1.1, locker: id });
      return 'suspicious';
    }
    if (hunting && loud && d < 10) {
      const a = this.w.rng() * 6.283;
      this.lx = L.x + Math.sin(L.yaw) * 2.2 + Math.sin(a) * 2;
      this.ly = L.y;
      this.lz = L.z + Math.cos(L.yaw) * 2.2 + Math.cos(a) * 2;
      this.beginSearch(false);
      return 'suspicious';
    }
    if (hunting) this.loseTrail(L);
    return 'safe';
  }
  /** Zuletzt gepruefte oder ausgeloste Schraenke mit Sekunden seitdem */ private readonly checked = new Map<number, number>();
  /** Lohnt sich dieser Schrank? Ein Wurf je Gelegenheit; danach ist er fuer eine Weile erledigt. */
  private roll(id: number, kind: 'routine' | 'suspicious' | 'told'): boolean {
    if (this.checked.has(id)) return false;
    this.checked.set(id, 0);
    const p =
      within(CLOSET[kind], this.w.level ?? 'normal') *
      (kind === 'told' ? 1 : this.press.closet) *
      (this.w.covered?.(id) ? CLOSET.covered : 1);
    return this.w.rng() < p;
  }
  /** Ein Buerger oder Ermittler zeigt auf einen Schrank. Meist glaubt er ihm, nicht immer. */
  tip(id: number): boolean {
    const L = this.w.lockers[id];
    if (!L) return false;
    this.checked.delete(id);
    if (this.roll(id, 'told')) return this.toLocker(id);
    this.w.emit('doubted');
    this.tell('witness', L.x + Math.sin(L.yaw) * 1.6, L.y, L.z + Math.cos(L.yaw) * 1.6);
    return false;
  }
  /** Schraenke in der Umgebung, die er sich nach verlorener Spur wirklich ansieht: hoechstens zwei */
  private suspects(x: number, y: number, z: number): { x: number; y: number; z: number; locker: number }[] {
    const out: { x: number; y: number; z: number; locker: number }[] = [];
    if (this.stage < 3) return out;
    const L = this.w.lockers
      .map((l) => ({ l, d: Math.hypot(l.x - x, l.z - z) }))
      .filter((q) => q.d < CLOSET.around && Math.abs(q.l.y - y) < 1.6)
      .sort((a, b) => a.d - b.d);
    for (const { l } of L.slice(0, 5)) {
      if (out.length > 1) break;
      if (this.roll(l.id, 'suspicious'))
        out.push({ x: l.x + Math.sin(l.yaw) * 0.85, y: l.y, z: l.z + Math.cos(l.yaw) * 0.85, locker: l.id });
    }
    return out;
  }
  private passT = 0;
  /** Streife im Vorbeigehen: steht hier ein Schrank, schaut er selten hinein. */
  private passing(dt: number): boolean {
    if (this.stage < 2 || (this.passT -= dt) > 0) return false;
    this.passT = 0.5;
    for (const l of this.w.lockers) {
      if (Math.abs(l.x - this.x) > CLOSET.near || Math.abs(l.z - this.z) > CLOSET.near || Math.abs(l.y - this.y) > 1.2) continue;
      if (Math.hypot(l.x - this.x, l.z - this.z) > CLOSET.near || this.checked.has(l.id)) continue;
      const fx = l.x + Math.sin(l.yaw) * 0.7,
        fz = l.z + Math.cos(l.yaw) * 0.7;
      if (!this.w.col.los(this.x, this.y + 1.6, this.z, fx, l.y + 1.3, fz)) continue;
      if (this.roll(l.id, 'routine')) return this.toLocker(l.id);
    }
    return false;
  }
  /** Laufende Schrankkontrolle: Sekunden seit der Ankunft, seit dem Oeffnen, und ob er den Einstieg gesehen hat */
  inspect: { t: number; open: number; sure: boolean } | null = null;
  /** Wann greift er zu, wann oeffnet er? Wer den Einstieg gesehen hat, sieht sich nicht mehr lange um. */
  private get steps(): { reach: number; open: number } {
    const a = this.inspect?.sure ? 0.55 : CLOSET.look + CLOSET.still;
    return { reach: a, open: a + (this.inspect?.sure ? 0.7 : CLOSET.reach) };
  }
  /** Fuer die Darstellung: umsehen, stehen, greifen, hineinsehen; k laeuft je Abschnitt von 0 bis 1 */
  get checking(): { part: 'look' | 'still' | 'reach' | 'open'; k: number } | null {
    const I = this.inspect;
    if (!I || this.state !== 'LOCKER_INVESTIGATE') return null;
    const S = this.steps;
    if (I.open >= 0) return { part: 'open', k: clamp(I.open / CLOSET.inside, 0, 1) };
    if (I.t >= S.reach) return { part: 'reach', k: clamp((I.t - S.reach) / (S.open - S.reach), 0, 1) };
    if (!I.sure && I.t < CLOSET.look) return { part: 'look', k: I.t / CLOSET.look };
    return { part: 'still', k: 0 };
  }
  /** Ein bestimmter Schrank ist verdaechtig: selbst gesehen oder von einem Zeugen gezeigt. */
  toLocker(id: number, sure = false): boolean {
    const L = this.w.lockers[id];
    if (!L || !this.visible || this.over || ['STUNNED', 'CAPTURE', 'SHOW', 'DORMANT'].includes(this.state)) return false;
    this.lockerId = id;
    this.checked.set(id, 0);
    this.set('LOCKER_INVESTIGATE');
    this.inspect = { t: 0, open: -1, sure };
    this.path = [];
    this.wait = 0;
    this.go(L.x + Math.sin(L.yaw) * 0.85, L.y, L.z + Math.cos(L.yaw) * 0.85);
    return true;
  }
  /** Jemand hat ihm glaubhaft gesagt, dass hier niemand ist: er bricht die Suche ab und sieht eine Weile woanders nach. */
  calmed(sec: number): void {
    if (!['SEARCH', 'PATROL', 'ROOM', 'WATCH'].includes(this.state)) return;
    this.hint = null;
    this.cool = Math.max(this.cool, sec);
    this.set('PATROL');
    this.roam();
  }
  /** Sekunden, die er noch steht und nach links und rechts schaut */ scan = 0;
  /**
   * Spur verloren: langsam zum letzten gesehenen Ort, umsehen, einen falschen Durchgang pruefen und dann wirklich weggehen. Den
   * Schrank kennt er nicht und steuert ihn deshalb auch nicht an.
   */
  private loseTrail(hide: { x: number; z: number }): void {
    const N = this.w.nav,
      pick = (cx: number, cz: number, cy: number, lo: number, hi: number, score: (k: number) => number): number => {
        let b = -1,
          bs = -1e9;
        for (let i = 0; i < 140; i++) {
          const k = Math.floor(this.w.rng() * N.size),
            d = Math.hypot(N.x[k] - cx, N.z[k] - cz);
          if (d < lo || d > hi || Math.abs(N.y[k] - cy) > 3.5 || this.w.closed(k)) continue;
          const s = score(k);
          if (s > bs) {
            bs = s;
            b = k;
          }
        }
        return b;
      },
      wrong = pick(this.lx, this.lz, this.ly, 3.5, 9, (k) => Math.min(9, Math.hypot(N.x[k] - hide.x, N.z[k] - hide.z)) + this.w.rng() * 3),
      from = wrong >= 0 ? { x: N.x[wrong], y: N.y[wrong], z: N.z[wrong] } : { x: this.lx, y: this.ly, z: this.lz },
      away = pick(from.x, from.z, from.y, 13, 24, (k) => Math.hypot(N.x[k] - hide.x, N.z[k] - hide.z));
    this.points = [{ x: this.lx, y: this.ly, z: this.lz, locker: -1, look: 2.4 }];
    if (wrong >= 0) this.points.push({ ...from, locker: -1, look: 1.1 });
    // Unbemerkt versteckt: meist zieht er weiter. Manchmal sieht er in einem der Schraenke am Weg nach, ohne zu wissen, in welchem
    this.points.push(...this.suspects(this.lx, this.ly, this.lz));
    if (away >= 0) this.points.push({ x: N.x[away], y: N.y[away], z: N.z[away], locker: -1, look: 0.4 });
    this.hint = null;
    // Eine Schrankkontrolle mitten in der Suche verlaengert sie nicht
    this.patience.search = this.sought > 0 ? Math.max(5, this.patience.search - this.sought) : this.span('search');
    this.set('SEARCH');
    this.path = [];
    this.wait = 0;
    this.w.emit('search');
  }
  go(x: number, y: number, z: number): void {
    if (this.state !== 'SHOW') this.gesture = '';
    this.goal = { x, y, z };
    this.pi = 1;
    this.repath = 0;
    // Unerreichbare Ziele sofort verwerfen: eine Suche danach wuerde jedes Mal das ganze Netz absuchen.
    const n = this.w.nav.nearest(x, y, z);
    if (n < 0 || this.w.closed(n)) {
      this.path = [];
      return;
    }
    this.path =
      this.w.nav.path(
        this.x,
        this.y,
        this.z,
        x,
        y,
        z,
        90000,
        (n) => (this.w.nav.door[n] >= 0 && this.w.doorLocked(this.w.nav.door[n]) ? 500 : 1),
        this.climbs ? (id) => this.toll(id) : undefined,
      ) ?? [];
  }
  /** Ueber Mauern steigt er nur, wenn er es eilig hat; auf Streife geht er aussen herum. */
  private get climbs(): boolean {
    return !!this.w.vault && (this.state === 'CHASE' || this.state === 'SEARCH' || this.state === 'FOLLOW' || this.state === 'AMBUSH');
  }
  /** Mehrkosten eines Ueberstiegs in Metern: gesperrt oder gerade zweimal benutzt heisst aussen herum oder abfangen. */
  private toll(id: number): number {
    if (!this.w.vault!.open(id)) return Infinity;
    if (this.crossed.id === id && this.crossed.n >= 2 && this.crossed.t < 12) return Infinity;
    return this.state === 'CHASE' ? 2.4 : 5;
  }
  /** Einen Schritt des Ueberstiegs. Kein Sprung ueber die Karte: er bewegt sich sichtbar ueber die Kante. */
  private crossing(dt: number): void {
    const L = this.over!;
    L.t += dt;
    const q = hop(L);
    this.x = q.x;
    this.z = q.z;
    this.y = q.y + q.lift * 0.92;
    // Im Schwung behaelt er sein Tempo und laeuft nach der Landung ohne Pause weiter
    this.speed = L.fast ? Math.max(2.4, this.speed) : 1.6;
    this.face(Math.atan2(L.to.x - L.from.x, L.to.z - L.from.z), 14, dt);
    if (L.t < L.dur) return;
    const g = this.w.col.ground(L.to.x, L.to.z, L.to.y + 0.3, 0.5);
    this.x = L.to.x;
    this.z = L.to.z;
    this.y = Math.abs(g.y - L.to.y) < 0.6 ? g.y : L.to.y;
    this.over = null;
    this.crossed = this.crossed.id === L.id && this.crossed.t < 12 ? { id: L.id, n: this.crossed.n + 1, t: 0 } : { id: L.id, n: 1, t: 0 };
    this.w.vault!.land(L.id, this.tag);
    this.repath = 0;
    this.w.emit('landed');
  }
  private arrived(r = 0.6): boolean {
    return Math.hypot(this.goal.x - this.x, this.goal.z - this.z) < r || this.pi >= this.path.length;
  }
  private face(yaw: number, k: number, dt: number): void {
    this.yaw += angDiff(this.yaw, yaw) * (1 - Math.exp(-k * dt));
  }
  private faceP(p: { x: number; z: number }, k: number, dt: number): void {
    this.face(Math.atan2(p.x - this.x, p.z - this.z), k, dt);
  }

  /** Entlang des Pfades gehen: Tueren werden geoeffnet, nie durchschritten. */
  /** Ein gefallenes Hindernis liegt im Weg: auf der Jagd und bei der Suche raeumt er es, auf Streife steigt er langsam darueber. */
  private litter(dt: number): boolean {
    const Q = this.w.litter,
      H = this.heave;
    if (!Q) return false;
    if (H) {
      if ((this.state !== 'CHASE' && this.state !== 'SEARCH') || !Q.lies(H.id)) {
        Q.heave(H.id, 0);
        this.heave = null;
        return false;
      }
      H.t += dt;
      this.speed = damp(this.speed, 0, 14, dt);
      Q.heave(H.id, Math.min(1, H.t / H.sec));
      const c = Q.middle(H.id);
      this.face(Math.atan2(c.x - this.x, c.z - this.z), 9, dt);
      if (H.t >= H.sec) {
        this.heave = null;
        Q.clear(H.id);
      }
      return true;
    }
    const n = this.path[this.pi];
    if (!n || (this.state !== 'CHASE' && this.state !== 'SEARCH')) return false;
    const i = Q.ahead(this.x, this.y, this.z, n.x - this.x, n.z - this.z);
    if (i < 0 || Q.taken(i, this)) return false;
    const c = Q.cost(i);
    this.heave = { id: i, t: 0, sec: c.sec, how: c.how };
    return true;
  }
  private walk(sp: number, dt: number): void {
    const w = this.w;
    const hunt = this.state === 'CHASE';
    if ((w.litter?.any || this.heave) && this.litter(dt)) return;
    if (w.litter?.any) sp *= w.litter.drag(this.x, this.y, this.z);
    if (this.doorT > 0) {
      this.knob = Math.min(1, this.knob + dt * 10);
      this.doorT -= dt;
      if (this.doorT <= 0) w.openDoor(this.blocked);
      // Auf der Jagd stoesst er sie im Laufen auf
      if (!hunt) {
        this.speed = damp(this.speed, 0, 14, dt);
        return;
      }
    }
    if (this.pi >= this.path.length) {
      this.speed = damp(this.speed, 0, 9, dt);
      return;
    }
    const n = this.path[this.pi],
      dx = n.x - this.x,
      dz = n.z - this.z,
      d = Math.hypot(dx, dz);
    if (n.vault !== undefined) {
      const V = w.vault;
      if (!V || !V.take(n.vault, this.tag)) {
        // Klemmt oder besetzt: neu planen, nie davor stehen bleiben
        this.path = [];
        this.repath = 0;
        return;
      }
      this.over = {
        id: n.vault,
        from: { x: this.x, y: this.y, z: this.z },
        to: { x: n.x, y: n.y, z: n.z },
        h: V.h(n.vault),
        t: 0,
        dur: hunt ? VAULT.foe : VAULT.walker,
        fast: hunt,
      };
      this.pi++;
      w.emit('vault');
      return;
    }
    if (d < 0.32) {
      this.pi++;
      return;
    }
    // Auch die Tuer, in deren Rahmen er gerade steht: faellt sie zu, stoesst er sie wieder auf
    for (let k = Math.max(0, this.pi - 1); k < Math.min(this.path.length, this.pi + 3); k++) {
      const q = this.path[k];
      if (q.door >= 0 && !w.doorOpen(q.door) && this.doorT <= 0 && Math.hypot(q.x - this.x, q.z - this.z) < (hunt ? 1.9 : 1.35)) {
        if (w.doorLocked(q.door)) {
          this.path = [];
          this.speed = 0;
          return;
        }
        this.blocked = q.door;
        this.doorT = hunt ? 0.24 : this.state === 'PATROL' || this.state === 'LURK' ? 0.9 : 0.55;
        w.emit('handle');
        if (hunt) break;
        return;
      }
    }
    const a = Math.atan2(dx, dz),
      turn = Math.abs(angDiff(this.yaw, a));
    this.face(a, hunt ? 14 : 6.5, dt);
    this.speed = damp(this.speed, sp * (turn > 1.1 ? (hunt ? 0.6 : 0.35) : 1), hunt ? 5 : 6, dt);
    const s = Math.min(this.speed * dt, d),
      ox = this.x,
      oz = this.z;
    const r = w.col.resolve(this.x + (dx / d) * s, this.z + (dz / d) * s, 0.27, this.y, 1.8),
      g = w.col.ground(r.x, r.z, this.y);
    if (Math.abs(g.y - this.y) < 0.62) {
      this.x = r.x;
      this.z = r.z;
      this.y = g.y;
    }
    const m = Math.hypot(this.x - ox, this.z - oz);
    this.walked += m;
    if (m < s * 0.25) {
      this.stuck += dt;
      if (this.stuck > (hunt ? 0.35 : 0.9)) {
        this.stuck = 0;
        const k = w.nav.nearest(this.x, this.y, this.z);
        if (k >= 0 && Math.hypot(w.nav.x[k] - this.x, w.nav.z[k] - this.z) < 0.9) {
          this.x = w.nav.x[k];
          this.y = w.nav.y[k];
          this.z = w.nav.z[k];
        }
        this.go(this.goal.x, this.goal.y, this.goal.z);
      }
    } else this.stuck = 0;
    // Halbe Schrittzyklen: bei n + 0,5 setzt ein Stiefel auf. Darstellung und Klang lesen denselben Wert
    const was = Math.floor(this.gait - 0.5);
    this.gait += m / this.pace;
    if (Math.floor(this.gait - 0.5) > was) w.emit('step');
  }
  private pressing(dt: number, p: PlayerView): void {
    const Q = this.prey!,
      d = Math.hypot(Q.x - this.x, Q.z - this.z);
    // Der Spieler steht ihm vor der Nase: der ist ihm wichtiger
    if (this.grace <= 0 && !p.hidden && this.dist(p) < 5.5 && this.sees(p)) {
      this.prey = null;
      this.sinceSeen = 0;
      this.startChase();
      return;
    }
    if (Q.wait > 0) {
      Q.wait -= dt;
      this.speed = damp(this.speed, 0, 10, dt);
      this.face(Math.atan2(Q.x - this.x, Q.z - this.z), 7, dt);
      this.gesture = 'point';
      return;
    }
    this.gesture = '';
    if (d < 1.15 && Math.abs(Q.y - this.y) < 1) {
      Q.hold += dt;
      this.speed = damp(this.speed, 0, 10, dt);
      this.face(Math.atan2(Q.x - this.x, Q.z - this.z), 9, dt);
      return;
    }
    Q.hold = Math.max(0, Q.hold - dt * 2);
    this.repath -= dt;
    if (this.repath <= 0 || this.pi >= this.path.length) {
      this.go(Q.x, Q.y, Q.z);
      this.repath = 0.5;
    }
    this.walk(this.p.walk * 1.45, dt);
  }
  /** Mischa ist weg: er sucht kurz dort, wo er ihn zuletzt sah. */
  lose(q: { x: number; y: number; z: number }): void {
    this.prey = null;
    this.gesture = '';
    this.lx = q.x;
    this.ly = q.y;
    this.lz = q.z;
    this.beginSearch(false);
  }
  /** Der Spieler hat sich eingemischt. */
  hunts(p: { x: number; y: number; z: number }): void {
    this.gesture = '';
    this.lx = p.x;
    this.ly = p.y;
    this.lz = p.z;
    this.sinceSeen = 0;
    this.startChase();
  }
  // ---------------------------------------------------------------- Vorfuehrung und Gesten
  /** Sichtbare Geste: knien, zeigen, umsehen, telefonieren. */ gesture: DemoAct | '' = '';
  private script: {
    legs: Node3[];
    speed: number;
    act?: DemoAct;
    hold: number;
    face?: [number, number];
    then?: () => void;
    leave?: boolean;
  } | null = null;
  /** Wartet auf die naechste Anweisung der Vorfuehrung. */
  get idle(): boolean {
    return !this.script;
  }
  appear(at: Node3, face: ArrayLike<number>): void {
    this.x = at.x;
    this.y = at.y;
    this.z = at.z;
    this.yaw = Math.atan2(face[0] - at.x, face[face.length - 1] - at.z);
    this.speed = this.aware = this.stuck = this.doorT = 0;
    this.path = [];
    this.set('SHOW');
  }
  show(
    legs: Node3[],
    o: { speed: number; act?: DemoAct; hold?: number; face?: [number, number]; then?: () => void; leave?: boolean },
  ): void {
    if (this.state !== 'SHOW') return;
    this.script = { ...o, legs: [...legs], hold: o.hold ?? 0 };
    this.path = [];
    this.gesture = '';
    if (legs[0]) this.go(legs[0].x, legs[0].y, legs[0].z);
  }
  private showing(dt: number, p: PlayerView, playerSees: boolean): void {
    const S = this.script;
    this.headYaw = damp(this.headYaw, this.gesture === 'look' ? Math.sin(this.t * 1.5) * 0.9 : 0, 5, dt);
    if (playerSees) this.seenByPlayer += dt;
    if (!S) {
      this.speed = damp(this.speed, 0, 8, dt);
      return;
    }
    if (S.legs.length) {
      this.gesture = '';
      this.walk(S.speed, dt);
      if (this.arrived(0.45)) {
        S.legs.shift();
        const n = S.legs[0];
        if (n) this.go(n.x, n.y, n.z);
        else if (S.leave) this.script = { ...S, act: undefined, hold: 1e9 };
        else S.then?.();
      }
      // Ausser Sicht verlaesst er die Szene; spaeter tritt er an anderer Stelle wieder auf
      if (S.leave && !playerSees && this.dist(p) > 24 && !this.w.col.los(p.x, p.y + 1.5, p.z, this.x, this.y + 1.5, this.z))
        this.offstage();
      return;
    }
    this.speed = damp(this.speed, 0, 9, dt);
    if (S.leave) {
      if (!playerSees) this.offstage();
      return;
    }
    if (S.face) this.face(Math.atan2(S.face[0] - this.x, S.face[1] - this.z), 5, dt);
    this.gesture = S.act ?? '';
    S.hold -= dt;
    if (S.hold <= 0) {
      this.gesture = '';
      this.script = null;
    }
  }
  private offstage(): void {
    this.script = null;
    this.gesture = '';
    this.path = [];
    this.speed = 0;
    this.seenByPlayer = 0;
    this.set('DORMANT');
    this.dormantT = 1;
  }
  /** Platzierung ausserhalb des Blickfelds, mit Mindestabstand, nie am Ausgang. */
  private place(p: PlayerView, min: number, max: number, wantLos: boolean, lit = false): boolean {
    const w = this.w,
      N = w.nav,
      c: { x: number; y: number; z: number; s: number }[] = [];
    const test = (x: number, y: number, z: number, bonus: number): void => {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < min || d > max || Math.abs(y - p.y) > 9) return;
      if (Math.hypot(x - w.exit.x, z - w.exit.z) < 18) return;
      for (const l of w.lockers) if (Math.hypot(l.x - x, l.z - z) < 1.5) return;
      const f = (-(x - p.x) * Math.sin(p.yaw) - (z - p.z) * Math.cos(p.yaw)) / d,
        los = w.col.los(x, y + 1.7, z, p.x, p.y + 1.5, p.z);
      if (los && f > 0.3) return;
      // Nur Punkte, von denen aus die Figur auch weitergehen kann
      const k = N.nearest(x, y, z, 1);
      if (k < 0 || Math.abs(N.y[k] - y) > 0.6 || w.closed(k)) return;
      const lamp = lit && w.lamps.some((l) => Math.hypot(l.x - x, l.z - z) < 4.5) ? 1.6 : 0;
      c.push({ x, y, z, s: bonus + lamp + (los === wantLos ? 3 : 0) + w.rng() * 1.5 - Math.abs(d - (min + max) / 2) / max });
    };
    for (const q of w.watch) test(q.x, q.y, q.z, 1.6);
    for (let i = 0; i < 46; i++) {
      const k = Math.floor(w.rng() * N.size);
      if (N.zone[k] === 0 && N.tight[k] < 1.2 && !w.closed(k)) test(N.x[k], N.y[k], N.z[k], 0);
    }
    if (!c.length) return false;
    c.sort((a, b) => b.s - a.s);
    this.x = c[0].x;
    this.y = c[0].y;
    this.z = c[0].z;
    this.path = [];
    this.speed = 0;
    this.aware = 0;
    this.stuck = 0;
    this.doorT = 0;
    this.faceP(p, 999, 1);
    return true;
  }
  /** Streift im Ring um einen bekannten Ort (letzter Hinweis oder eigener Standort). */
  private wander(q: { x: number; y: number; z: number }, r0: number, r1: number): void {
    const N = this.w.nav;
    let best: { x: number; y: number; z: number } | null = null;
    for (let i = 0; i < 70 && !best; i++) {
      const k = Math.floor(this.w.rng() * N.size),
        d = Math.hypot(N.x[k] - q.x, N.z[k] - q.z);
      if (d >= r0 && d <= r1 && N.tight[k] < 1.2 && !this.w.closed(k) && Math.abs(N.y[k] - q.y) < 6)
        best = { x: N.x[k], y: N.y[k], z: N.z[k] };
    }
    if (!best) best = { x: q.x, y: q.y, z: q.z };
    this.go(best.x, best.y, best.z);
    if (!this.path.length) this.wait = 0.5;
  }
  /** Naechster Punkt seiner Runde: noch haengende Plakate und Posten dieser Nacht, nie zweimal derselbe. */
  private round(far = 0): boolean {
    const B = this.w.beat?.() ?? this.w.patrol;
    if (!B.length) return false;
    let best: Node3 | null = null,
      bs = -1e9;
    for (const q of B) {
      const d = Math.hypot(q.x - this.x, q.z - this.z),
        h = this.hint ? Math.hypot(q.x - this.hint.x, q.z - this.hint.z) : 0;
      if (d < 5 || h < far) continue;
      const s = this.w.rng() * 34 - d * 0.42 - (Math.hypot(q.x - this.lastBeat.x, q.z - this.lastBeat.z) < 4 ? 60 : 0);
      if (s > bs) {
        bs = s;
        best = q;
      }
    }
    if (!best) return false;
    this.lastBeat = best;
    const a = this.w.rng() * 6.283,
      k = this.w.nav.nearest(best.x + Math.sin(a) * 2.4, best.y, best.z + Math.cos(a) * 2.4, 3);
    if (k < 0 || this.w.closed(k)) return false;
    this.go(this.w.nav.x[k], this.w.nav.y[k], this.w.nav.z[k]);
    return this.path.length > 1;
  }
  private lastBeat: { x: number; z: number } = { x: 1e9, z: 1e9 };
  /** Geduld nach einem Sichtverlust in Sekunden, je Verlust neu ausgelost */
  private span(k: 'follow' | 'search'): number {
    return drawn(TRAIL[this.w.level ?? 'normal'][k], this.stage, this.w.rng()) * (this.stage >= 9 ? FINALE : 1);
  }
  private beginSearch(wide = true): void {
    // Zuerst dorthin, wohin er zuletzt lief; ohne Laufrichtung an den letzten gesehenen Ort
    const q = this.track ?? { x: this.lx, y: this.ly, z: this.lz };
    this.points = [{ x: q.x, y: q.y, z: q.z, locker: -1, look: this.track ? 0.7 : undefined }];
    if (wide) this.points.push(...this.suspects(this.lx, this.ly, this.lz));
    this.track = null;
    this.spread(4, 13, 6 - this.points.length);
    this.patience.search = this.span('search');
    this.sought = 0;
    this.set('SEARCH');
    this.path = [];
    this.wait = 0;
    this.w.emit('search');
  }
  /** Weitere Suchpunkte um den letzten bekannten Ort: zuerst in Laufrichtung, dann der Reihe nach statt im Zickzack. */
  private spread(lo: number, hi: number, n: number): boolean {
    const N = this.w.nav,
      v = this.sinceSeen < 14 ? Math.hypot(this.lvx, this.lvz) : 0,
      c: { x: number; y: number; z: number; s: number }[] = [];
    for (let i = 0; i < 80 && c.length < n * 2; i++) {
      const k = Math.floor(this.w.rng() * N.size),
        dx = N.x[k] - this.lx,
        dz = N.z[k] - this.lz,
        d = Math.hypot(dx, dz);
      if (d > lo && d < hi && Math.abs(N.y[k] - this.ly) < 4 && !this.w.closed(k))
        c.push({ x: N.x[k], y: N.y[k], z: N.z[k], s: v > 0.6 ? (dx * this.lvx + dz * this.lvz) / (d * v) : 0 });
    }
    c.sort((a, b) => b.s - a.s);
    c.length = Math.min(c.length, n);
    let at: { x: number; z: number } = this.points[this.points.length - 1] ?? this;
    const had = c.length > 0;
    while (c.length) {
      let b = 0;
      for (let i = 1; i < c.length; i++)
        if (Math.hypot(c[i].x - at.x, c[i].z - at.z) - c[i].s * 5 < Math.hypot(c[b].x - at.x, c[b].z - at.z) - c[b].s * 5) b = i;
      const [q] = c.splice(b, 1);
      this.points.push({ x: q.x, y: q.y, z: q.z, locker: -1 });
      at = q;
    }
    return had;
  }
  /** Sein Griff rutscht ab: er stolpert zurueck und braucht `sec` Sekunden, bis er wieder zugreift. */
  recoil(away: number, sec: number): void {
    this.state = 'STUNNED';
    this.indoors = false;
    this.t = Math.max(0, this.stunTime - sec);
    this.staggers = false;
    this.path = [];
    this.speed = 0;
    this.touchT = 0;
    this.grace = Math.max(this.grace, sec);
    for (const k of [1.4, 1, 0.6]) {
      const q = this.w.col.resolve(this.x + Math.sin(away) * k, this.z + Math.cos(away) * k, 0.27, this.y, 1.8),
        g = this.w.col.ground(q.x, q.z, this.y);
      if (Math.abs(g.y - this.y) > 0.4 || !this.w.col.los(this.x, this.y + 1, this.z, q.x, g.y + 1, q.z, '', false)) continue;
      this.x = q.x;
      this.z = q.z;
      this.y = g.y;
      break;
    }
  }
  /** Zusatznaechte: er ist von Anfang an im Dienst und geht seine Runde, statt erst aus der Ferne aufzutauchen. */
  duty(at: Node3): void {
    if (this.state !== 'DORMANT' && this.state !== 'DISTANT_OBSERVE') return;
    this.x = at.x;
    this.y = this.w.col.ground(at.x, at.z, at.y + 0.3, 0.8).y;
    this.z = at.z;
    this.sighted = true;
    this.dormantT = 0;
    this.path = [];
    this.set('PATROL');
    this.w.emit('spawn');
  }
  /** Er bleibt stehen und zeigt auf einen Ort (Aufseher am Rollgitter). */
  point(x: number, z: number, sec: number): void {
    this.set('PATROL');
    this.path = [];
    this.speed = 0;
    this.wait = sec;
    this.yaw = Math.atan2(x - this.x, z - this.z);
    this.gesture = 'point';
  }
  /** Er laesst den Spieler ziehen (gueltige Fahrkarte) und beachtet ihn `sec` Sekunden lang nicht. */
  pardon(sec: number): void {
    if (this.state === 'CAPTURE') return;
    this.set('PATROL');
    this.path = [];
    this.hint = this.lead = null;
    this.aware = 0;
    this.speed = 0;
    this.wait = 1.6;
    this.grace = Math.max(this.grace, sec);
  }
  private capture(kind: 'touch' | 'locker'): void {
    if (this.state === 'CAPTURE') return;
    this.captureKind = kind;
    this.state = 'CAPTURE';
    this.t = 0;
    this.speed = 0;
    this.w.emit('capture', { kind });
  }
  /** Freier, begehbarer Weg fuer einen Griff: Zaeune und Gelaender halten ihn auf, obwohl man hindurchsieht. */
  private reachable(p: PlayerView): boolean {
    const c = this.w.col,
      top = Math.min(this.y, p.y);
    return (
      Math.abs(p.y - this.y) < 1.1 &&
      c.los(this.x, this.y + 1.4, this.z, p.x, p.y + Math.min(1.2, p.height), p.z, '', false) &&
      c.los(this.x, top + 0.85, this.z, p.x, top + 0.85, p.z, '', false)
    );
  }
  private startAlert(p: PlayerView): void {
    this.lx = p.x;
    this.ly = p.y;
    this.lz = p.z;
    this.set('ALERT');
    this.path = [];
    this.w.emit('alert');
  }
  private startChase(): void {
    this.set('CHASE');
    this.repath = 0;
    this.breath = 1;
    this.winded = false;
    this.w.emit('chase');
  }
  /** Sichtkontakt fuellt die Aufmerksamkeit; voll -> ALERT -> Jagd. Eine Abklingzeit macht ihn nur etwas traeger. */
  private notice(p: PlayerView, dt: number, sees: boolean): boolean {
    const r = this.sightRange(p),
      d = this.dist(p);
    if (sees)
      this.aware = clamp(
        this.aware +
          (dt / (this.p.react * this.d.react * (this.cool > 0 && this.hot <= 0 ? 1.6 : 1))) *
            (1.7 - d / r + (d < 6 ? 1.2 : 0)) *
            (this.hot > 0 && !this.d.gentle ? 1.6 : 1),
        0,
        1,
      );
    else this.aware = clamp(this.aware - dt * 0.35, 0, 1);
    if (this.aware >= 1) {
      this.spot(p);
      return true;
    }
    return false;
  }
  /** Bemerkt: beim ersten Mal stutzt er kurz, auf heisser Spur laeuft er sofort los. */
  private spot(p: PlayerView): void {
    if (this.hot <= 0 || this.d.gentle) {
      this.startAlert(p);
      return;
    }
    this.lx = p.x;
    this.ly = p.y;
    this.lz = p.z;
    this.sinceSeen = 0;
    this.startChase();
  }
  /**
   * Zentrale Gefahrenpruefung, laeuft vor jeder Patrouillen-, Beobachtungs- oder Rueckzugsentscheidung.
   * 1. Koerperkontakt ist in jedem aktiven Zustand gefaehrlich. Ausserhalb der Jagd gibt es einen kurzen Moment zum Reagieren.
   * 2. Wer ihm zu nahe kommt, wird bemerkt: im Blickfeld immer, im Ruecken durch hoerbare Bewegung.
   */
  private urgent(dt: number, p: PlayerView, sees: boolean): boolean {
    const S = this.state;
    if (
      p.hidden ||
      this.grace > 0 ||
      S === 'DORMANT' ||
      S === 'STUNNED' ||
      S === 'LOCKER_INVESTIGATE' ||
      S === 'CLOSET' ||
      (S === 'LURK' && this.lurk !== 'go')
    ) {
      this.touchT = 0;
      return false;
    }
    const d = this.dist(p),
      hunting = S === 'CHASE' || S === 'ALERT';
    if (d < CONTACT && this.reachable(p)) {
      // Mit dem Arm vor den Augen greift er langsamer zu
      this.touchT += this.exposed > BEAM.react / BEAM.full ? dt * 0.4 : dt;
      // Eben erst wieder zu sich gekommen, greift er nicht im selben Augenblick zu
      if (
        this.touchT >
        (S === 'CHASE' ? Math.max(this.woke, this.exposed > BEAM.react / BEAM.full ? 0.18 : 0) : S === 'ALERT' ? 0.15 : 0.35) *
          (hunting && S === 'CHASE' ? 1 : this.d.react)
      ) {
        this.capture('touch');
        return true;
      }
      this.faceP(p, 14, dt);
      if (!hunting) this.spot(p);
      return true;
    }
    this.touchT = Math.max(0, this.touchT - dt * 2);
    if (hunting || d > this.p.near || Math.abs(p.y - this.y) > 2.4) return false;
    const felt =
      !sees && d < 3.4 && p.speed > 0.7 && p.crouch < 0.4 && this.w.col.los(this.x, this.y + 1.5, this.z, p.x, p.y + p.height * 0.7, p.z);
    if (!sees && !felt) return false;
    // Auf heisser Spur genuegt ein Blick aus der Naehe
    if (sees && this.hot > 0 && d <= (this.d.gentle ? 4 : KNOWN) && S !== 'SHOW') {
      this.sinceSeen = 0;
      this.startChase();
      return true;
    }
    this.aware = clamp(this.aware + dt / (0.34 * this.d.react), 0, 1);
    if (this.aware >= 1) {
      this.spot(p);
      return true;
    }
    this.faceP(p, felt ? 7 : 5, dt);
    return false;
  }
  /** Erster Auftritt: tritt ausserhalb des Blickfelds hinter einer Ecke hervor und bleibt sichtbar stehen. */
  private enter(p: PlayerView, min: number, max: number): boolean {
    const w = this.w,
      N = w.nav,
      e = p.y + 1.5,
      v = Math.hypot(p.vx, p.vz);
    // Zweiter Standpunkt: ein paar Schritte weiter auf dem Laufweg
    let ax = p.x,
      az = p.z;
    if (v > 1) {
      const qx = p.x + (p.vx / v) * 9,
        qz = p.z + (p.vz / v) * 9;
      if (w.col.los(p.x, p.y + 0.9, p.z, qx, p.y + 0.9, qz, '', false)) {
        ax = qx;
        az = qz;
      }
    }
    let best: { a: number; b: number; s: number } | null = null;
    for (let i = 0; i < 170; i++) {
      const b = Math.floor(w.rng() * N.size),
        d = Math.hypot(N.x[b] - p.x, N.z[b] - p.z);
      if (d < min || d > max || N.zone[b] !== 0 || N.tight[b] > 1.2 || w.closed(b) || Math.abs(N.y[b] - p.y) > 6) continue;
      const f = (-(N.x[b] - p.x) * Math.sin(p.yaw) - (N.z[b] - p.z) * Math.cos(p.yaw)) / d;
      if (f < 0.35 || Math.hypot(N.x[b] - w.exit.x, N.z[b] - w.exit.z) < 18) continue;
      const [sx, sz] = i % 2 ? [ax, az] : [p.x, p.z];
      if (!w.col.los(sx, e, sz, N.x[b], N.y[b] + 1.2, N.z[b])) continue;
      const lamp =
        (w.lamps.some((l) => Math.hypot(l.x - N.x[b], l.z - N.z[b]) < 5) ? 1.5 : 0) +
        (w.first?.some((l) => Math.hypot(l.x - N.x[b], l.z - N.z[b]) < 8) ? 2.2 : 0);
      for (let k = 0; k < 10; k++) {
        const g = w.rng() * 6.283,
          q = 1.8 + w.rng() * 5,
          a = N.nearest(N.x[b] + Math.sin(g) * q, N.y[b], N.z[b] + Math.cos(g) * q, 1.5);
        if (a < 0 || N.zone[a] !== 0 || w.closed(a) || Math.hypot(N.x[a] - p.x, N.z[a] - p.z) < min * 0.8) continue;
        if (w.col.los(p.x, e, p.z, N.x[a], N.y[a] + 1.7, N.z[a]) || w.col.los(p.x, e, p.z, N.x[a], N.y[a] + 0.7, N.z[a])) continue;
        const s = lamp + f + w.rng() * 0.6 - q * 0.05;
        if (!best || s > best.s) best = { a, b, s };
        break;
      }
    }
    if (!best) return false;
    this.x = N.x[best.a];
    this.y = N.y[best.a];
    this.z = N.z[best.a];
    this.speed = this.aware = this.stuck = this.doorT = 0;
    this.enterTo = { x: N.x[best.b], y: N.y[best.b], z: N.z[best.b] };
    this.go(this.enterTo.x, this.enterTo.y, this.enterTo.z);
    if (this.path.length < 2 || this.path.length > 12) {
      this.enterTo = null;
      return false;
    }
    this.yaw = Math.atan2(this.enterTo.x - this.x, this.enterTo.z - this.z);
    return true;
  }
  /** Abfangpunkt voraus in der zuletzt beobachteten Laufrichtung, von dort nicht einsehbar. */
  private flank(): boolean {
    const N = this.w.nav,
      v = Math.hypot(this.lvx, this.lvz);
    if (v < 0.5 || this.sinceSeen > 25) return false;
    const hx = this.lvx / v,
      hz = this.lvz / v;
    let best = -1,
      bs = -1e9;
    for (let i = 0; i < 50; i++) {
      const k = Math.floor(this.w.rng() * N.size),
        dx = N.x[k] - this.lx,
        dz = N.z[k] - this.lz,
        d = Math.hypot(dx, dz);
      if (d < 11 || d > 26 || N.tight[k] > 1.2 || this.w.closed(k) || Math.abs(N.y[k] - this.ly) > 5) continue;
      const f = (dx * hx + dz * hz) / d;
      if (f < 0.55 || this.w.col.los(this.lx, this.ly + 1.5, this.lz, N.x[k], N.y[k] + 1.6, N.z[k])) continue;
      const s = f * 6 - Math.hypot(N.x[k] - this.x, N.z[k] - this.z) * 0.12 + this.w.rng();
      if (s > bs) {
        bs = s;
        best = k;
      }
    }
    if (best < 0) return false;
    this.go(N.x[best], N.y[best], N.z[best]);
    return this.path.length > 1;
  }
  /**
   * Stellt sich vor einen Ausgang des Gebaeudes, in dem er den Spieler zuletzt gesehen hat. `rear`: der Ausgang, an dem er
   * ihn nicht gesehen hat (Hinterausgang); sonst kehrt er zur letzten Tuer zurueck.
   */
  private ambush(rear = false): boolean {
    if (!this.lastZone || this.sinceSeen > 50) return false;
    const P = (this.w.portals?.(this.lastZone) ?? [])
      .map((q) => ({ q, d: Math.hypot(q.x - this.lx, q.z - this.lz) + Math.abs(q.y - this.ly) }))
      .sort((a, b) => (rear ? b.d - a.d : a.d - b.d));
    if (!P.length || (rear && P.length < 2)) return false;
    const q = P[0].q,
      l = Math.hypot(q.ox - q.x, q.oz - q.z) || 1;
    for (const r of [3, 2, 4.5]) {
      const x = q.ox + ((q.ox - q.x) / l) * r,
        z = q.oz + ((q.oz - q.z) / l) * r,
        k = this.w.nav.nearest(x, q.oy, z, 1.5);
      if (k < 0 || this.w.nav.zone[k] !== 0 || this.w.closed(k)) continue;
      this.go(this.w.nav.x[k], this.w.nav.y[k], this.w.nav.z[k]);
      if (this.path.length < 2) continue;
      this.set('AMBUSH');
      this.guard = Math.atan2(q.x - this.goal.x, q.z - this.goal.z);
      this.wait = 0;
      this.haste = rear ? 1.9 : 1.5;
      if (rear) this.w.emit('cut');
      return true;
    }
    return false;
  }
  private guard = 0;
  /**
   * Naechstes Ziel einer Patrouille. Ein frischer Hinweis zieht ihn an, ein alter wird zu einem groesseren Suchring,
   * ohne Hinweis geht er seine Runde. Die wirkliche Position des Spielers geht hier nie ein.
   */
  private roam(): void {
    this.beat = null;
    const H = this.hint;
    if (this.cool > 0) {
      if (!this.round(26)) this.wander(this.lx || this.lz ? { x: this.lx, y: this.ly, z: this.lz } : this, 20, 42);
      return;
    }
    if (this.stage >= 6 && this.w.rng() < 0.45 && this.ambush()) return;
    // Jede zweite Runde gilt einem Ort, der sich lohnt: Ziel, Abkuerzung, Haus oder Schrank
    const plan = this.stage >= 2 && this.w.rng() < 0.5;
    if (!plan && this.stage >= 2 && this.w.rng() < 0.42 && this.flank()) return;
    if (!plan && H && H.age < 26 + this.stage * 3 && this.w.rng() < 0.72) {
      this.wander(H, 3, Math.min(24, 8 + H.age * 0.55));
      return;
    }
    const R = this.stage >= 2 ? this.w.plot?.() : null;
    if (R) {
      if (R.locker !== undefined) {
        if (this.toLocker(R.locker)) return;
      } else {
        const a = this.w.rng() * 6.283,
          k = this.w.nav.nearest(R.at.x + Math.sin(a) * 1.8, R.at.y, R.at.z + Math.cos(a) * 1.8, 3);
        if (k >= 0 && !this.w.closed(k)) {
          this.go(this.w.nav.x[k], this.w.nav.y[k], this.w.nav.z[k]);
          if (this.path.length > 1) {
            this.beat = R;
            return;
          }
        }
        // Unerreichbar: nicht gleich noch einmal
        this.w.left?.(R.at);
      }
    }
    if (!this.round()) this.wander(this, 8, 26);
  }
  /** Laufende strategische Streife: Ziel und Art */ beat: { k: Beat; at: Node3 } | null = null;

  update(dt: number, p: PlayerView, playerSees: boolean): void {
    this.gap = Math.hypot(p.x - this.x, p.z - this.z);
    if (this.state === 'CAPTURE') {
      this.t += dt;
      return;
    }
    this.crossed.t += dt;
    if (this.over) {
      this.crossing(dt);
      return;
    }
    this.t += dt;
    this.cool = Math.max(0, this.cool - dt);
    this.grace = Math.max(0, this.grace - dt);
    this.flinch = Math.max(0, this.flinch - dt);
    this.jolt = Math.max(0, this.jolt - dt);
    this.hot = this.state === 'CHASE' ? HOT : Math.max(0, this.hot - dt);
    this.rage = Math.max(0, this.rage - dt);
    this.knob = Math.max(0, this.knob - dt * 3);
    this.chased = this.state === 'CHASE' ? this.chased + dt : this.state === 'STUNNED' ? this.chased : Math.max(0, this.chased - dt * 0.5);
    if (this.way) this.way.t += dt;
    for (const [k, v] of this.checked)
      if (v > CLOSET.again) this.checked.delete(k);
      else this.checked.set(k, v + dt);
    this.woke = Math.max(0, this.woke - dt);
    if (this.state === 'CHASE') {
      this.sought = 0;
      this.after = true;
    } else if (this.state === 'SEARCH' || this.state === 'LOCKER_INVESTIGATE') this.sought += dt;
    this.back = this.state === 'PATROL' ? Math.max(0, this.back - dt) : 0;
    this.blur.t -= dt;
    this.sinceHeard += dt;
    this.scan = this.state === 'SEARCH' ? Math.max(0, this.scan - dt) : 0;
    this.ear = Math.max(0, this.ear - dt);
    if (this.hint) this.hint.age += dt;
    if (this.state !== 'STUNNED') this.dazzle = Math.max(0, this.dazzle - dt);
    if (this.state === 'SHOW') {
      this.showing(dt, p, playerSees);
      return;
    }
    if (this.prey) {
      this.pressing(dt, p);
      return;
    }
    if (this.stage < 1) return;
    const sees = this.visible && this.state !== 'STUNNED' && !this.lurking && this.grace <= 0 && this.sees(p);
    if (sees) {
      this.learn(p);
      this.track = null;
      this.sinceSeen = 0;
      this.lx = p.x;
      this.ly = p.y;
      this.lz = p.z;
      this.lvx = p.vx;
      this.lvz = p.vz;
      this.lastZone = p.zone;
      if (this.hint) Object.assign(this.hint, { x: p.x, y: p.y, z: p.z, age: 0, src: 'sight' });
      else this.hint = { x: p.x, y: p.y, z: p.z, age: 0, src: 'sight' };
    } else this.sinceSeen += dt;
    if (playerSees) {
      this.seenByPlayer += dt;
      this.unseen = 0;
      if (this.seenByPlayer > 0.5) this.sighted = true;
    } else this.unseen += dt;
    const d = this.dist(p),
      // Wohin er blickt: zum Spieler nur, solange einer den anderen sieht, sonst zum letzten Hinweis
      at = sees || playerSees ? p : { x: this.lx, z: this.lz },
      look = angDiff(this.yaw, Math.atan2(at.x - this.x, at.z - this.z)),
      ahead = this.path[Math.min(this.pi + 1, this.path.length - 1)];
    // Kopf fuehrt den Koerper: erst Blick, dann Drehung
    const turn = ahead && this.speed > 0.4 ? clamp(angDiff(this.yaw, Math.atan2(ahead.x - this.x, ahead.z - this.z)) * 1.2, -1, 1) : 0;
    this.headYaw = damp(
      this.headYaw,
      (sees || this.state === 'DISTANT_OBSERVE' || this.state === 'WATCH' || this.state === 'RETREAT') && Math.abs(look) < 1.5
        ? clamp(look, -1.1, 1.1)
        : this.checking?.part === 'look'
          ? Math.sin(this.checking.k * Math.PI * 2) * 1.05
          : this.state === 'CHASE'
            ? // Eben aus den Augen verloren: Der Kopf geht beim Laufen hin und her
              clamp(turn + Math.sin(this.t * 4.2) * 0.8, -1.1, 1.1)
            : this.ear > 0
              ? Math.sin(this.t * 0.45) * 0.35
              : this.state === 'SEARCH' || this.state === 'PATROL' || this.state === 'AMBUSH'
                ? this.scan > 0
                  ? Math.sin(this.scan * 2.6) * 1.1
                  : clamp(turn + Math.sin(this.t * 1.1) * 0.5, -1.1, 1.1)
                : turn,
      5,
      dt,
    );
    if (this.urgent(dt, p, sees)) return;
    // Er bewacht den Ausgang nicht: nach kurzem Aufenthalt zieht er weiter und meidet die Stelle eine Weile
    if (this.state === 'PATROL' || this.state === 'SEARCH' || this.state === 'AMBUSH') {
      const near = Math.hypot(this.w.exit.x - this.x, this.w.exit.z - this.z) < 15;
      this.campT = near ? this.campT + dt : Math.max(0, this.campT - dt * 0.5);
      if (this.campT > (this.state === 'SEARCH' ? 14 : 7) && !sees) {
        this.campT = 0;
        this.hint = null;
        this.set('PATROL');
        this.wait = 0;
        const far = (this.w.beat?.() ?? this.w.patrol)
          .filter((q) => Math.hypot(q.x - this.w.exit.x, q.z - this.w.exit.z) > 28)
          .sort((a, b) => Math.hypot(a.x - this.x, a.z - this.z) - Math.hypot(b.x - this.x, b.z - this.z))[0];
        if (far) this.go(far.x, far.y, far.z);
        else this.wander(this, 26, 44);
      }
    }
    this.encamped(dt, sees);
    this.planned(p, playerSees);
    switch (this.state) {
      case 'LURK':
        this.lurks(dt, p, sees);
        break;
      case 'CLOSET':
        this.closet(dt, p);
        break;
      case 'DORMANT': {
        this.dormantT -= dt;
        if (this.dormantT > 0) break;
        const S = this.stage;
        let ok: boolean;
        if (S === 1) ok = this.enter(p, 18, 31) || (this.misses > 2 && this.place(p, 18, 32, true, true));
        else if (S === 2) ok = this.enter(p, 14, 27) || this.place(p, 15, 28, true);
        else ok = this.place(p, 22, 44, false);
        if (!ok) {
          this.misses++;
          this.dormantT = 1;
          break;
        }
        this.seenByPlayer = 0;
        this.unseen = 0;
        this.set(S === 1 ? 'DISTANT_OBSERVE' : S === 2 ? 'WATCH' : 'PATROL');
        this.w.emit('spawn');
        break;
      }
      case 'DISTANT_OBSERVE': {
        if (this.enterTo && !this.arrived(0.5) && this.t < 14) {
          this.walk(this.p.walk, dt);
          break;
        }
        if (this.enterTo) this.unseen = 0;
        this.enterTo = null;
        this.faceP(at, 3, dt);
        // Kommt der Spieler naeher, weicht er nicht: er wartet und geht dann selbst einen Schritt entgegen
        if (d < 12 && sees && this.t > 3) {
          if (this.repath <= 0) {
            this.go(p.x, p.y, p.z);
            this.repath = 0.8;
          }
          this.repath -= dt;
          this.walk(0.9, dt);
          this.notice(p, dt * 0.35, true);
          break;
        }
        this.speed = damp(this.speed, 0, 8, dt);
        if (this.seenByPlayer > 3.2) this.retreat(p);
        else if (!this.sighted && this.unseen > 6) this.vanish(0.4, 0.4);
        else if (this.sighted && this.unseen > 9) this.leave(3);
        break;
      }
      case 'WATCH': {
        if (this.enterTo) {
          if (!this.arrived(0.5) && this.t < 12) {
            this.walk(this.p.walk, dt);
            break;
          }
          this.enterTo = null;
        }
        this.faceP(at, 4, dt);
        if (sees && d < 24) {
          // Er kommt naeher, langsam und ohne den Blick zu wenden; haelt der Blickkontakt an, bricht er los
          if (this.notice(p, dt * (d < 14 ? 0.42 : 0.16), true)) break;
          if (d > 5) {
            if (this.repath <= 0) {
              this.go(p.x, p.y, p.z);
              this.repath = 0.8;
            }
            this.repath -= dt;
            this.walk(playerSees ? 1.15 : this.p.walk * 1.25, dt);
          } else this.speed = damp(this.speed, 0, 8, dt);
        } else {
          this.speed = damp(this.speed, 0, 8, dt);
          if (this.t > (this.sighted ? 3.5 : 7)) {
            if (!this.sighted) this.vanish(0.3, 0.3);
            else {
              this.set('PATROL');
              this.roam();
            }
          }
        }
        break;
      }
      case 'RETREAT': {
        // Nur Stufe 1 und nach der ersten kurzen Jagd: er ueberquert langsam die Strasse und verschwindet hinter einem Haus
        this.walk(this.p.walk * (this.stage === 1 ? 1 : 1.4), dt);
        if (!playerSees && this.t > 2 && !this.w.col.los(this.x, this.y + 1.7, this.z, p.x, p.y + 1.5, p.z))
          this.leave(this.stage === 1 ? 6 : 3);
        else if (this.unseen > 4 && this.t > 6) this.leave(3);
        else if (this.arrived()) this.retreat(p);
        break;
      }
      case 'AMBUSH': {
        if (this.notice(p, dt * 1.3, sees)) break;
        if (!this.arrived(0.6) && this.t < 26) {
          this.walk(Math.min(this.full, this.p.walk * this.haste), dt);
          break;
        }
        this.face(this.guard, 5, dt);
        this.speed = damp(this.speed, 0, 9, dt);
        this.wait += dt;
        if (this.wait > 7 + this.stage * 0.5 || (this.haste < 2 && !this.lastZone && this.wait > 2.5)) {
          this.set('PATROL');
          this.wait = 0.4;
        }
        break;
      }
      case 'PATROL': {
        if (this.stage >= 3 && this.notice(p, dt, sees)) break;
        if (this.stage < 3 && sees && d < 26) {
          this.set('WATCH');
          this.repath = 0;
          break;
        }
        if (this.wait > 0) {
          this.wait -= dt;
          this.speed = damp(this.speed, 0, 8, dt);
          if (this.wait <= 0) this.roam();
          break;
        }
        if (this.passing(dt)) break;
        // Eben erst aufgegeben: er schlendert, statt zu eilen
        this.walk(this.p.walk * (this.back > 0 ? 0.95 : this.stage < 3 || (this.hint && this.hint.age < 30) ? 1.3 : 1.12), dt);
        if (this.arrived()) {
          this.wait = 0.6 + this.w.rng() * 1.9;
          if (this.beat) {
            // Am Ziel bleibt er einige Sekunden und sieht sich um; danach meidet er es, damit nichts dauerhaft besetzt ist
            const [a, b] = CAMP.stay;
            if (this.beat.k === 'mission') this.wait = a + this.w.rng() * (b - a) * 0.5;
            else if (this.beat.k === 'building') this.wait = 1.5 + this.w.rng() * 2;
            this.w.left?.(this.beat.at);
            this.beat = null;
          }
          if (this.w.rng() < 0.3) {
            this.ear = this.wait + 1.2;
            this.wait = this.ear;
            this.w.emit('listen');
          }
        }
        break;
      }
      case 'FOLLOW':
        if (this.stage >= 3 && this.notice(p, dt, sees)) break;
        if (this.stage < 3 && sees && d < 20) {
          this.set('WATCH');
          this.repath = 0;
          break;
        }
        // Eben noch auf der Jagd, und er hoert ihn weglaufen: kein Innehalten, er rennt dem Geraeusch nach
        if (this.keen && this.pause > 0) {
          this.pause = 0;
          const g = this.legs[0];
          if (g) this.go(g.x, g.y, g.z);
        }
        if (this.pause > 0) {
          // Sichtbare Reaktion: er haelt inne und dreht sich zum Hinweis, bevor er losgeht
          this.pause -= dt;
          this.speed = damp(this.speed, 0, 9, dt);
          const g = this.legs[0];
          if (g) this.faceP(g, 5, dt);
          if (this.pause <= 0 && g) this.go(g.x, g.y, g.z);
          break;
        }
        this.walk(this.keen ? this.full * (this.rage > 0 ? 1 : this.press.keen) : this.p.walk * (this.lead === 'sound' ? 1.45 : 1.7), dt);
        if (this.arrived(1.2) || this.t > 60) {
          this.legs.shift();
          if (this.legs.length) {
            // Erst die Abzweigung: er sieht sich um, dann geht er weiter
            this.pause = 2.6;
            this.ear = 2.6;
            this.w.emit('doubt');
            break;
          }
          if (this.lead === 'prints' && !this.knelt && !this.keen) {
            // Am letzten Abdruck kniet er nieder und liest die Richtung
            this.knelt = true;
            this.gesture = 'kneel';
            this.pause = 1.9;
            this.legs = [{ x: this.x + Math.sin(this.yaw) * 0.2, y: this.y, z: this.z + Math.cos(this.yaw) * 0.2 }];
            this.w.emit('kneel');
            break;
          }
          this.gesture = '';
          this.w.emit('arrive');
          this.lead = null;
          if (this.stage >= 3) this.beginSearch(false);
          else {
            this.set('PATROL');
            this.wait = 2.2;
          }
        }
        break;
      case 'ALERT':
        this.faceP(p, 10, dt);
        this.speed = damp(this.speed, 0, 10, dt);
        if (this.t >= (this.stage < 3 ? 0.55 : 0.26) * this.d.react) {
          this.sinceSeen = Math.min(this.sinceSeen, 0.5);
          this.startChase();
        }
        break;
      case 'CHASE':
        this.hunt(dt, p, d, sees);
        break;
      case 'SEARCH':
        this.search(dt, p, sees);
        break;
      case 'STUNNED':
        if (this.downed) this.tumble(dt);
        else this.reel(dt);
        // Zum Schluss sucht sein Blick die Stelle, von der das Licht kam
        if (this.t > this.stunTime - 0.7 && this.sinceSeen < 9) this.faceP({ x: this.lx, z: this.lz }, 9, dt);
        if (this.t >= this.stunTime) this.recover(p);
        break;
      case 'LOCKER_INVESTIGATE': {
        const L = this.w.lockers[this.lockerId];
        if (!p.hidden && (sees || (d < 2.6 && Math.abs(p.y - this.y) < 1.2))) {
          this.lockerId = -1;
          this.sinceSeen = 0;
          this.startChase();
          break;
        }
        const V = (this.inspect ??= { t: 0, open: -1, sure: false });
        if (this.wait > 0) {
          this.face(L.yaw + Math.PI, 9, dt);
          this.speed = damp(this.speed, 0, 12, dt);
          if (V.open >= 0) {
            // Er sieht hinein, dann faellt die Tuer wieder zu
            V.open += dt;
            if (V.open < CLOSET.inside) break;
            this.wait = 0;
            this.inspect = null;
            this.w.emit('empty', { id: this.lockerId });
            this.lx = this.x;
            this.ly = this.y;
            this.lz = this.z;
            this.lockerId = -1;
            this.cool = Math.max(this.cool, 6);
            this.loseTrail(L);
            break;
          }
          const was = V.t,
            S = this.steps;
          V.t += dt;
          // Umsehen, Stille, dann der Griff, dann die Tuer
          if (was < S.reach && V.t >= S.reach) this.w.emit('closeup');
          if (was < S.open - 0.5 && V.t >= S.open - 0.5) this.w.emit('handle');
          if (V.t < S.open) break;
          if ((this.w.inside?.(this.lockerId) ?? p.hidden) && Math.abs(L.y - this.y) < 1 && Math.hypot(L.x - this.x, L.z - this.z) < 1.9)
            this.capture('locker');
          else {
            // Leer: der Hinweis war veraltet oder falsch
            V.open = 0;
            this.w.emit('peek', { id: this.lockerId });
          }
          break;
        }
        const left = Math.hypot(this.goal.x - this.x, this.goal.z - this.z);
        // Je naeher, desto langsamer; auf Streife eilt es ihm ohnehin nicht
        this.walk(
          left < 1.4 ? 0.95 : left < 2.8 ? 1.35 : V.sure || this.hot > 0 ? Math.max(2.6, this.p.chase * 0.8) : this.p.walk * 1.2,
          dt,
        );
        if (left < 0.5 || this.t > (V.sure ? 6 : 14) || this.pi >= this.path.length) {
          this.wait = 1;
          V.t = 0;
          this.w.emit('quiet');
        }
        break;
      }
    }
  }
  // ---------------------------------------------------------------- Kein Belagern
  /** Zu lange am selben Pflichtziel, ohne etwas zu sehen oder zu wissen: dann prueft er einen anderen Zugang. */
  private encamped(dt: number, sees: boolean): void {
    const S = this.siege;
    S.next -= dt;
    if (S.next > 0) return;
    S.next = 0.25;
    const on = this.state === 'PATROL' || this.state === 'SEARCH' || this.state === 'AMBUSH' || this.state === 'WATCH',
      q = on ? this.w.targets?.().find((k) => Math.hypot(k.x - this.x, k.z - this.z) < CAMP.zone && Math.abs(k.y - this.y) < 6) : undefined;
    if (!q) {
      if (on) S.t = Math.max(0, S.t - 0.5);
      return;
    }
    if (S.t <= 0) S.max = CAMP.stay[0] + this.w.rng() * (CAMP.stay[1] - CAMP.stay[0]);
    S.t += 0.25;
    const H = this.hint,
      // Was ihn hierher gefuehrt hat, gilt eine Weile als guter Grund; ein alter Verdacht nicht
      due = sees || this.aware > 0.3 || (!!H && H.age < CAMP.fresh && Math.hypot(H.x - q.x, H.z - q.z) < 24);
    if (due || S.t < S.max) return;
    S.t = 0;
    this.w.left?.(q);
    this.hint = null;
    this.hot = 0;
    this.set('PATROL');
    this.wait = 0;
    this.points = [];
    if (!this.depart(q)) this.wander(q, CAMP.away[0], CAMP.away[1] + 8);
    this.w.emit('moveon');
  }
  /** Weg vom Ziel: lieber an einen anderen Zugang als ins Leere */
  private depart(q: { x: number; z: number }): boolean {
    const [a, b] = CAMP.away,
      G = (this.w.gates?.() ?? [])
        .filter((k) => {
          const d = Math.hypot(k.x - q.x, k.z - q.z);
          return d >= a && d <= b;
        })
        .map((k) => ({ k, s: this.w.rng() * 20 + Math.hypot(k.x - this.x, k.z - this.z) * 0.1 }))
        .sort((x, y) => x.s - y.s);
    for (const { k } of G.slice(0, 3)) {
      const n = this.w.nav.nearest(k.x, k.y, k.z, 2.5);
      if (n < 0 || this.w.closed(n)) continue;
      this.go(this.w.nav.x[n], this.w.nav.y[n], this.w.nav.z[n]);
      if (this.path.length > 1) {
        this.beat = { k: 'shortcut', at: k };
        return true;
      }
    }
    return false;
  }
  // ---------------------------------------------------------------- Geplante Hinterhalte
  /** Beginnt den Hinterhalt dieser Nacht, wenn er gerade nichts Besseres weiss und der Spieler ihn nicht sieht. */
  private planned(p: PlayerView, playerSees: boolean): void {
    const P = this.plan;
    if (!P || this.state !== 'PATROL' || this.stage < (P.kind === 'room' ? 2 : 3) || this.stage >= 9) return;
    // Am einzigen Ziel, das noch fehlt, lauert er nicht
    const T = this.w.targets?.();
    if (T?.length === 1 && Math.hypot(T[0].x - P.x, T[0].z - P.z) < CAMP.zone) return;
    if (playerSees || this.sinceSeen < 7 || this.cool > 0 || (this.hint && this.hint.age < 9)) return;
    if ((this.plannedAt -= 1 / 60) > 0) return;
    this.plannedAt = 1.5;
    const far = Math.hypot(P.x - p.x, P.z - p.z);
    if (far < 15 || far > 90 || !(this.w.open?.(P) ?? true) || this.w.flash?.() === false) return;
    if (this.w.col.los(p.x, p.y + 1.5, p.z, P.x, P.y + 1.2, P.z)) return;
    this.go(P.x, P.y, P.z);
    if (this.path.length < 2) return;
    // Er muss vor dem Spieler dort sein koennen
    let l = 0;
    for (let i = 1; i < this.path.length; i++) l += Math.hypot(this.path[i].x - this.path[i - 1].x, this.path[i].z - this.path[i - 1].z);
    if (l > far * 2.4 + 12) return;
    this.lurk = 'go';
    this.set(P.kind === 'room' ? 'LURK' : 'CLOSET');
    this.w.emit('lurk');
  }
  /** Nur fuer Tests und Spieltest-Szenen: sofort an seinem Platz. */
  force(P: Plan): void {
    this.plan = P;
    this.x = P.x;
    this.y = P.y;
    this.z = P.z;
    this.path = [];
    this.lurk = 'wait';
    this.set(P.kind === 'room' ? 'LURK' : 'CLOSET');
    this.settle(P);
  }
  private settle(P: Plan): void {
    this.lurk = 'wait';
    this.t = 0;
    this.speed = 0;
    this.tellT = 1.2;
    this.aware = 0;
    if (P.kind === 'room') this.yaw = Math.atan2(this.x - P.door.x, this.z - P.door.z) + 0.5;
    else {
      const L = this.w.lockers[P.ref];
      this.lockerId = P.ref;
      this.x = L.x;
      this.y = L.y;
      this.z = L.z;
      this.yaw = L.yaw;
    }
  }
  /** Vorzeichen: Atem, Funkknacken, ein Schatten im Licht der Tuer. Nur hoerbar und sichtbar, wenn der Spieler nah ist. */
  private tells(dt: number, d: number): void {
    this.tellT -= dt;
    if (d < 15 && this.tellT <= 0) {
      this.tellT = 2.1 + this.w.rng() * 1.6;
      this.w.emit('tell');
    }
  }
  private abandon(): void {
    this.plan = null;
    this.lockerId = -1;
    this.set('PATROL');
    this.path = [];
    this.wait = 0.5;
  }
  private lurks(dt: number, p: PlayerView, sees: boolean): void {
    const P = this.plan,
      d = this.dist(p);
    if (this.lurk === 'turn') return this.startled(dt, p);
    if (!P) return this.abandon();
    if (this.lurk === 'go') {
      if (this.stage >= 3 && this.notice(p, dt, sees)) return;
      this.walk(this.p.walk * 1.5, dt);
      if (Math.hypot(P.x - this.x, P.z - this.z) < 0.55 && Math.abs(P.y - this.y) < 0.8) this.settle(P);
      else if (this.t > 70 || (this.pi >= this.path.length && this.t > 1)) this.abandon();
      return;
    }
    if (this.lurk === 'wait') {
      this.tells(dt, d);
      const inside = Math.abs(p.y - this.y) < 1.6 && !p.hidden,
        near =
          inside &&
          ((d < 6.2 && this.w.col.los(p.x, p.y + p.height * 0.9, p.z, this.x, this.y + 1.5, this.z) && (p.zone === P.zone || d < 3.5)) ||
            d < 1.6);
      if (near && this.grace <= 0) {
        this.lurk = 'turn';
        this.t = 0;
        this.w.emit('startle');
        return;
      }
      // Kommt niemand, gibt er die Stelle auf; ohne Licht zum Blenden waere es unfair
      if (this.t > 80 || (d > 9 && (!(this.w.open?.(P) ?? true) || this.w.flash?.() === false))) this.abandon();
    }
  }
  /** Er faehrt zusammen und dreht sich um; erst nach FAIR Sekunden beginnt die Jagd. */
  private startled(dt: number, p: PlayerView): void {
    this.faceP(p, this.t < 0.18 ? 2 : 13, dt);
    this.speed = damp(this.speed, 0, 12, dt);
    const need = Militia.FAIR * Math.max(1, this.d.react) + (this.w.flash?.() === false ? 1.1 : 0);
    if (this.t < need) return;
    this.plan = null;
    this.lockerId = -1;
    this.lx = p.x;
    this.ly = p.y;
    this.lz = p.z;
    this.sinceSeen = 0.4;
    this.startChase();
  }
  private closet(dt: number, p: PlayerView): void {
    const P = this.plan,
      d = this.dist(p);
    if (!P) return this.abandon();
    const L = this.w.lockers[P.ref];
    if (this.lurk === 'go') {
      if (this.notice(p, dt, this.sees(p))) return;
      this.walk(this.p.walk * 1.5, dt);
      if (Math.hypot(P.x - this.x, P.z - this.z) < 0.5) {
        // Hinein geht er nur ungesehen
        if (d > 11 && !this.w.col.los(p.x, p.y + 1.5, p.z, this.x, this.y + 1.3, this.z)) {
          this.w.emit('climb', { id: P.ref });
          this.settle(P);
        } else this.abandon();
      } else if (this.t > 70 || (this.pi >= this.path.length && this.t > 1)) this.abandon();
      return;
    }
    if (this.lurk === 'wait') {
      this.tells(dt, d);
      const fx = Math.sin(L.yaw),
        fz = Math.cos(L.yaw),
        front = (p.x - L.x) * fx + (p.z - L.z) * fz;
      if (Math.abs(p.y - this.y) < 1.2 && !p.hidden && d < 1.75 && front > 0.2 && this.t > 2 && this.grace <= 0) this.burst(p);
      else if (this.t > 75 && d > 13) {
        // Er steigt wieder aus, ohne jemanden erschreckt zu haben
        this.x = P.x;
        this.z = P.z;
        this.y = P.y;
        this.w.emit('climb', { id: P.ref });
        this.abandon();
      }
      return;
    }
    // Aus dem Spind heraus einen Schritt nach vorn, dann derselbe faire Moment
    if (this.t < 0.22) {
      const q = this.w.col.resolve(
        this.x + (P.x - this.x) * Math.min(1, dt * 14),
        this.z + (P.z - this.z) * Math.min(1, dt * 14),
        0.05,
        this.y,
        1.8,
      );
      this.x = q.x;
      this.z = q.z;
    } else if (Math.hypot(this.x - P.x, this.z - P.z) > 0.05) {
      this.x = P.x;
      this.z = P.z;
      this.y = P.y;
    }
    this.startled(dt, p);
  }
  /** Der Spieler oeffnet den besetzten Spind oder kommt ihm zu nah. */
  burst(p: PlayerView): void {
    if (!this.closed) return;
    this.lurk = 'turn';
    this.t = 0;
    this.lx = p.x;
    this.ly = p.y;
    this.lz = p.z;
    this.w.emit('burst', { id: this.lockerId });
  }
  // ---------------------------------------------------------------- Spur
  /**
   * Letzte Laufrichtung: vom letzten gesehenen Ort geradeaus, so weit man von dort sehen und gehen kann. Mehr weiss er nicht; er
   * laeuft bis dorthin und sieht sich um.
   */
  private ahead(): { x: number; y: number; z: number } | null {
    const v = Math.hypot(this.lvx, this.lvz),
      N = this.w.nav;
    if (v < 0.6) return null;
    const ux = this.lvx / v,
      uz = this.lvz / v,
      far = Math.min(10, 3 + v * 1.6);
    let best: { x: number; y: number; z: number } | null = null,
      y = this.ly;
    for (let r = 1; r <= far; r += 0.75) {
      const x = this.lx + ux * r,
        z = this.lz + uz * r,
        k = N.nearest(x, y, z, 0.9);
      if (k < 0 || this.w.closed(k) || Math.abs(N.y[k] - y) > 0.7) break;
      if (!this.w.col.los(this.lx, this.ly + 1.4, this.lz, N.x[k], N.y[k] + 1.2, N.z[k], '', false)) {
        // Eine Tuer in Laufrichtung: dahinter sieht er nach
        const near = N.door[k] >= 0 || (best && N.door[N.nearest(best.x, best.y, best.z, 0.9)] >= 0);
        if (!near) break;
      }
      y = N.y[k];
      best = { x: N.x[k], y, z: N.z[k] };
    }
    return best;
  }
  /** Er sieht ihn wieder: hat er ihn vorhin verloren, kennt er jetzt beide Enden dieses Fluchtwegs. */
  private learn(p: PlayerView): void {
    const R = this.routes[this.routes.length - 1];
    if (!R || R.to || this.sinceSeen < 1.5) return;
    if (Math.hypot(R.x - p.x, R.z - p.z) < 5 && Math.abs(R.y - p.y) < 2) this.routes.pop();
    else R.to = { x: p.x, y: p.y, z: p.z };
  }
  /**
   * Spur verloren. War der Spieler hier schon einmal verschwunden, laeuft er gleich an das andere Ende des Weges; aus einem Gebaeude
   * nimmt er oefter den zweiten Ausgang. Sonst sucht er weiter.
   */
  private lost(): void {
    this.w.emit('lost');
    const at = { x: this.lx, y: this.ly, z: this.lz },
      old = this.routes.find((r) => r.to && Math.hypot(r.x - at.x, r.z - at.z) < 6 && Math.abs(r.y - at.y) < 2.5);
    if (!old) {
      const last = this.routes[this.routes.length - 1];
      if (last && !last.to) this.routes.pop();
      this.routes.push({ ...at, to: null });
      if (this.routes.length > 12) this.routes.shift();
    }
    if (this.stage >= 3 && old?.to && !this.d.gentle && this.intercept(old.to, at)) return;
    if (this.stage >= 4 && this.w.rng() < this.d.cut && this.ambush(true)) return;
    this.beginSearch();
  }
  private intercept(to: { x: number; y: number; z: number }, from: { x: number; z: number }): boolean {
    if (Math.hypot(to.x - this.x, to.z - this.z) < 3) return false;
    this.go(to.x, to.y, to.z);
    if (this.path.length < 2) return false;
    this.set('AMBUSH');
    this.guard = Math.atan2(from.x - to.x, from.z - to.z);
    this.wait = 0;
    this.haste = 2.1;
    this.w.emit('cut');
    return true;
  }
  /** Jagd: bricht bei bestehendem Sichtkontakt nie ab. Nach langem Sprint geht ihm kurz die Luft aus. */
  private hunt(dt: number, p: PlayerView, d: number, sees: boolean): void {
    if (p.hidden) {
      this.beginSearch();
      return;
    }
    if (this.winded) {
      this.breath += dt / 5;
      if (this.breath >= 1) this.winded = false;
    } else if (this.speed > 2.5) {
      this.breath -= (dt * this.d.react) / this.p.tire;
      if (this.breath <= 0) {
        this.breath = 0;
        this.winded = true;
        this.w.emit('winded');
      }
    }
    // Gleich nach dem Verlust rechnet er nur mit dem, was er zuletzt sah; der wirkliche Ort geht hier nicht ein
    if (!sees && !this.track && this.sinceSeen < 1 && this.sinceHeard > this.sinceSeen) {
      this.track = this.ahead() ?? { x: this.lx, y: this.ly, z: this.lz };
      this.repath = 0;
    }
    if (sees) this.patience.follow = 0;
    else if (!this.patience.follow) this.patience.follow = this.span('follow');
    this.repath -= dt;
    if (this.repath <= 0 || this.pi >= this.path.length) {
      if (sees) {
        // Vorhalten, solange er ihn sieht
        const k = d > 8 ? Math.min(1.1, d / 12) : 0;
        this.go(this.lx + this.lvx * k, this.ly, this.lz + this.lvz * k);
        if (!this.path.length && k) this.go(this.lx, this.ly, this.lz);
      } else {
        const q = this.track ?? { x: this.lx, y: this.ly, z: this.lz };
        this.go(q.x, q.y, q.z);
        if (!this.path.length && this.track) this.go(this.lx, this.ly, this.lz);
      }
      this.repath = d < 5 ? 0.18 : 0.45;
    }
    if (sees && d < 2.4 && Math.abs(p.y - this.y) < 0.6 && this.reachable(p)) {
      this.path = [
        { x: this.x, y: this.y, z: this.z, door: -1 },
        { x: p.x, y: p.y, z: p.z, door: -1 },
      ];
      this.pi = 1;
    }
    this.walk(this.full * (this.winded && this.rage <= 0 ? 0.7 : 1) * (this.flinch > 0 ? FLINCH_PACE : 1) * (this.jolt > 0 ? 0.25 : 1), dt);
    // Nur in der Erkundung: die erste Jagd ist kurz, ausser Atem laesst er ab und verschwindet
    if (this.stage < 3 && this.d.gentle && this.winded && d > 4) {
      this.cool = 6;
      this.w.emit('lost');
      this.retreat(p);
      return;
    }
    // Gehoerte Schritte halten ihn auf der Spur, aber nicht beliebig lange: Wer die Sicht bricht, kann ihn loswerden
    const lim = this.patience.follow + (this.sinceHeard < 1.4 ? TRAIL[this.w.level ?? 'normal'].ear : 0);
    if (
      !sees &&
      this.sinceSeen > 0.6 &&
      (this.arrived(1) && this.sinceHeard > 1.4 ? this.sinceSeen > Math.min(lim, 1.6) : this.sinceSeen > lim)
    ) {
      if (this.stage < 3 && this.d.gentle) {
        this.w.emit('lost');
        this.cool = 5;
        this.retreat(p);
      } else this.lost();
    }
  }
  private search(dt: number, p: PlayerView, sees: boolean): void {
    if (this.notice(p, dt * 1.6, sees)) return;
    const T = this.patience.search * (1 + ERR.search * this.alarm);
    if (this.t > T) {
      // Er gibt auf: man hoert den Funk, die Schultern sinken, und wer ihm jetzt begegnet, muss erst wieder auffallen
      this.cool = (this.stage >= 8 ? 9 : this.stage >= 6 ? 12 : 15) / Math.max(1, this.d.search);
      if (this.after) {
        this.after = false;
        this.back = 6;
        this.w.emit('giveup');
      }
      this.hot = 0;
      this.set('PATROL');
      this.roam();
      return;
    }
    if (this.wait > 0) {
      this.wait -= dt;
      this.speed = damp(this.speed, 0, 9, dt);
      this.yaw += Math.sin(this.t * 1.7) * dt * 0.9;
      return;
    }
    if (!this.path.length || this.arrived(0.7)) {
      if (this.path.length) {
        const q = this.points[0];
        this.points.shift();
        this.path = [];
        // Vor einem verdaechtigen Schrank: jetzt die ganze Kontrolle, Schritt fuer Schritt
        if (q && q.locker >= 0 && this.toLocker(q.locker)) return;
        this.wait = q?.look ?? 0.8 + this.w.rng() * 1.1;
        this.scan = this.wait;
        const k = this.w.nav.nearest(this.x, this.y, this.z, 1);
        // Im Treppenhaus und in Raeumen bleibt er stehen und horcht, wohin die Schritte gehen
        if (k >= 0 && this.w.nav.zone[k] > 0) this.listen(2.4);
        else if (this.w.rng() < 0.35) this.ear = 1.6;
        return;
      }
      const n = this.points[0];
      if (!n) {
        // Alles abgelaufen, aber die Zeit ist noch nicht um: er weitet den Kreis
        if (this.t < T - 3 && this.spread(6, 17, 3)) return;
        this.t = 999;
        return;
      }
      this.go(n.x, n.y, n.z);
      if (!this.path.length) this.points.shift();
      return;
    }
    // In der Wut rennt er auch zum letzten bekannten Ort
    this.walk(this.rage > 0 ? this.full * 0.9 : Math.min(this.full, this.p.walk * (this.hot > 0 ? 1.55 : 1.35)), dt);
  }
  private retreat(p: PlayerView): void {
    const N = this.w.nav;
    let b = -1,
      bs = -1e9;
    for (let i = 0; i < 40; i++) {
      const k = Math.floor(this.w.rng() * N.size),
        d = Math.hypot(N.x[k] - this.x, N.z[k] - this.z),
        e = Math.hypot(N.x[k] - p.x, N.z[k] - p.z);
      if (d < 6 || d > 26 || N.zone[k] !== 0 || this.w.closed(k)) continue;
      const s = e * 0.4 - d * 0.5 + (this.w.col.los(p.x, p.y + 1.5, p.z, N.x[k], N.y[k] + 1.6, N.z[k]) ? 0 : 12);
      if (s > bs) {
        bs = s;
        b = k;
      }
    }
    if (this.state !== 'RETREAT') this.set('RETREAT');
    if (b >= 0) {
      this.retreatAt = { x: N.x[b], y: N.y[b], z: N.z[b] };
      this.go(this.retreatAt.x, this.retreatAt.y, this.retreatAt.z);
    } else this.path = [];
  }
  private vanish(t: number, spread = 6): void {
    this.set('DORMANT');
    this.enterTo = null;
    this.dormantT = t + this.w.rng() * spread;
    this.seenByPlayer = 0;
    this.path = [];
    this.w.emit('vanish');
  }
  /** Geht um die Ecke und nimmt nach einer Pause seine Runde wieder auf. Er bleibt dabei immer an einem wirklichen Ort. */
  private leave(t: number): void {
    this.enterTo = null;
    this.set('PATROL');
    this.path = [];
    this.wait = t + this.w.rng() * 4;
    this.seenByPlayer = 0;
    this.w.emit('vanish');
  }
}
