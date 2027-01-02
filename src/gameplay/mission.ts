import type { Omens } from './omens';
import type { L10n } from '../levels/types';
import type { DeviceDef } from '../world/builder';
import type { Militia, PlayerView } from '../enemies/militia';
import type { InputFrame } from './session';
import type { Friend } from './friend';
import type { Goal } from './goal';
import type { Everyday } from './everyday';
import type { NightDef, Route, Variant } from './night';
import { CityRule, type RuleHost } from './rules';

/** Zwischenstand einer Aufgabe: Schritt und benannte Zahlen. Mehr braucht keine der fuenf Naechte. */
export interface MissionSave {
  step: number;
  v: Record<string, number>;
}
export const L3 = (de: string, en: string, ru: string): L10n => ({ de, en, ru });
/** Zeichen auf der Karte. `zone` > 0: Eingang und Stockwerk werden mitgezeichnet. */
export interface Mark {
  id: string;
  x: number;
  y: number;
  z: number;
  zone: number;
}
export type PartKind =
  | 'tag' /* Zimmerschluessel am Brett */
  | 'sheet' /* Papier auf einem Moebel */
  | 'book'
  | 'curtain'
  | 'cabin'
  | 'weight'
  | 'fuse'
  | 'lever'
  | 'bar' /* Schranke, v = offen */
  | 'lampG' /* Kontrollleuchte, v = an */
  | 'flap' /* Fallblatttafel */
  | 'hand' /* Uhrzeiger, v = Winkel */
  | 'crate'
  | 'hook'
  | 'boom' /* Ausleger, w = Laenge */
  | 'shutter'
  | 'parcel'
  | 'cloth'
  | 'panel' /* Aushang an der Wand, Zeilen wie auf den Papieren */
  | 'dial' /* Zifferblatt */
  | 'glass' /* Trinkglas im Automaten, v = Fuellung */
  | 'coin'
  | 'hatch' /* Thekenklappe, v = 1 hochgeklappt */
  | 'pointer' /* umstellbarer Pfeil, v = Richtung */
  | 'scale' /* Radioskala, v = an */
  | 'board' /* Schichttafel mit drei Lagern */
  | 'wheel' /* Seilrad mit Marke, v = Vierteldrehungen */
  | 'gate' /* zweifluegeliges Gittertor, v = offen */
  | 'cart' /* Waeschewagen mit Zeichen */
  | 'coach' /* Reisezugwagen, w = Laenge */
  | 'tram' /* fahrende Strassenbahn, v = Tuer, yaw = Fahrtrichtung */
  | 'needle' /* Zeigerinstrument, v = Ausschlag */
  | 'set' /* tragbares Funkgeraet */
  | 'plate' /* Emailleschild: Ueberschrift, darunter '^zeichen' oder grosse Schrift; tint = Grund */
  | 'jet'; /* Dampfstrahl aus einer undichten Leitung, v = Staerke, w = Laenge */
/** Bewegliches Teil der Welt. Die Aufgabe setzt Ort und Zustand, die Darstellung liest sie nur. */
export interface Part {
  id: string;
  kind: PartKind;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Zustand 0..1: Vorhang zu, Gitter unten, Hebel umgelegt */ v: number;
  on: boolean;
  w?: number;
  h?: number;
  d?: number;
  tint?: [number, number, number];
  /** Beschriftung, zum Beispiel Zeilen der Tafel */ text?: string[];
}
/** Papier in den Taschen, aus dem sich die Loesung ablesen laesst; gezeichnet in ui/papers.ts. */
export interface Paper {
  id: string;
  kind: 'form' | 'ticket' | 'plan' | 'cargo' | 'cloth' | 'line' | 'note';
  title: L10n;
  /** Zeilen: Ziffern, Zeichen und Muster stehen fuer sich, Russischkenntnisse sind nie noetig */ rows: string[];
  note?: L10n;
}
export interface MissionHost extends RuleHost {
  /** Erscheinungen der Stadt, falls sie welche hat */ readonly omen: Omens | null;
  readonly foes: readonly Militia[];
  readonly friend: Friend;
  readonly seed: number;
  /** Geraeusch, das alle Gegner hoeren koennen */ noise(x: number, y: number, z: number, r: number): void;
  /** Bewegliches Gitter oder Tor oeffnen und schliessen */ gate(id: number, open: boolean): void;
  readonly aided: boolean;
  /** Gesprochene Zeile am Ort einer Figur */ say(id: string, who: 'civ' | 'miliz', q: { x: number; y: number; z: number }): void;
  /** Was der Gegner vom Spieler wahrnehmen kann */ view(): PlayerView;
  /** Alltagsszenen, damit eine Aufgabe eigene Gruppen fuehren kann */ readonly life: Everyday;
  /** Ermittler auf Kontrollposten stellen; leere Liste = abziehen */ guard(at: { x: number; z: number; yaw: number }[]): void;
  /** Pruefstand ohne Regie */ readonly quiet: boolean;
}
export interface Prompt {
  text: L10n;
  ok: boolean;
}
/** Wohin als Naechstes: Bedienpunkt oder begehbare Stelle. Nur fuer den Testspieler. */
export type Next =
  | { device: number; /** letzter Schritt abseits des Wegenetzes, z. B. in die Kabine */ step?: { x: number; y: number; z: number } }
  | { x: number; y: number; z: number }
  | null;

/**
 * Aufgabe einer Zusatznacht. Sie ist zugleich die Regel der Stadt: ein Objekt fuer Ziel, Zaehler, Karte, Zwischenstand und
 * das Verhalten der Welt. `stage` uebersetzt den Fortschritt in dieselben neun Stufen wie in den zehn Staedten: 7 = letzte
 * Aufgabenphase, 8 = letzte Handlung steht bevor, 9 = Flucht frei. Danach richten sich Mischa, Miliz und Ausgang.
 */
export abstract class Mission extends CityRule implements Goal {
  /** Schritt der Aufgabe */ phase = 0;
  parts: Part[] = [];
  papers: Paper[] = [];
  /** Zeitpunkt des letzten Fortschritts */ protected since = 0;
  constructor(
    protected m: MissionHost,
    n: NightDef,
    v: Variant,
    seed: number,
  ) {
    super(m, n, v, seed);
  }
  /** Welcher der beiden Ausgaenge offen steht */ way = 0;
  /** Satz beim Oeffnen des Ausgangs, falls er vom Verlauf abhaengt */
  get exitLine(): L10n | null {
    return null;
  }
  /** Schlusssatz der Abfahrt, falls er vom Verlauf abhaengt */
  get outro(): L10n | null {
    return null;
  }
  /** Was gezaehlt wird, in der echten Einheit */ abstract get unit(): L10n;
  abstract get count(): [number, number];
  abstract get stage(): number;
  /** Was jetzt zu tun ist, ein Satz */ abstract get task(): L10n;
  abstract get marks(): Mark[];
  /** Beschriftung eines Bedienpunkts; null = hier und jetzt nichts zu tun */ abstract prompt(d: DeviceDef): Prompt | null;
  protected abstract act(d: DeviceDef): boolean;
  /** Naechster sinnvoller Schritt des Testspielers */ abstract next(): Next;
  fact(name: string): boolean {
    void name;
    return false;
  }
  /** Nachbild waehrend der Abfahrt zur Filmzeit t (Sekunden) */
  epilogue(t: number): void {
    void t;
  }
  /** Erzwungener Zustand eines Fensters im Film; null = wie im Spiel */
  window(k: number): boolean | null {
    void k;
    return null;
  }
  /** Laufendes Geraeusch einer Maschine (Winde, Kran) mit ihrem Ort */
  get motor(): { id: 'loop_winch' | 'loop_crane' | 'ride_train' | 'ride_tram'; x: number; y: number; z: number } | null {
    return null;
  }
  /** Zieltafel des Fahrzeugs, falls das Ziel aus dem Startwert folgt */
  get plate(): string | null {
    return null;
  }
  /** Haltezeit in Sekunden */
  hold(d: DeviceDef): number {
    void d;
    return 0;
  }
  /** Ist diese bewegliche Tuer geschlossen? Wegsuche von Miliz, Mischa und Geist fragt danach. */
  shut(door: number): boolean {
    void door;
    return false;
  }
  /** Der Spieler wird gerade gefahren: kein Ueberstieg, kein Griff nach aussen */
  get riding(): boolean {
    return false;
  }
  /** Bewegt den Spieler selbst (Kabine); true = der normale Lauf entfaellt. */
  carry(dt: number, i: InputFrame): boolean {
    void [dt, i];
    return false;
  }
  ready(d: DeviceDef): boolean {
    return this.cool[d.id] <= 0 && !!this.prompt(d)?.ok;
  }
  use(d: DeviceDef): boolean {
    if (!this.ready(d) || !this.act(d)) return false;
    this.uses[d.id]++;
    return true;
  }
  protected go(phase: number): void {
    this.phase = phase;
    this.since = this.m.time;
  }
  protected dev(name: string): DeviceDef {
    const d = this.m.level.b.devices.find((q) => q.name === name);
    if (!d) throw new Error(`Bedienpunkt fehlt: ${name}`);
    return d;
  }
  protected mark(name: string): Mark {
    const d = this.dev(name);
    return { id: name, x: d.x, y: d.y + 0.1, z: d.z, zone: d.zone };
  }
  protected part(id: string): Part {
    const p = this.parts.find((q) => q.id === id);
    if (!p) throw new Error(`Teil fehlt: ${id}`);
    return p;
  }
  /** Klang am Ort; `cue` zeigt einen Untertitel mit Richtung (cue.<id>) */
  protected sfx(id: string, q: { x: number; y: number; z: number }, gain = 1, cue = ''): void {
    this.m.emit({ k: 'act', id, x: q.x, y: q.y, z: q.z, gain, cue });
  }
  protected tell(text: L10n, dur = 5): void {
    this.m.emit({ k: 'note', text, dur });
  }
  protected paper(p: Paper): void {
    this.papers = [...this.papers.filter((q) => q.id !== p.id), p];
    this.m.emit({ k: 'paper', id: p.id });
  }
  save(): MissionSave {
    return { step: this.phase, v: this.pack() };
  }
  protected pack(): Record<string, number> {
    return {};
  }
  /** Aeltere Zwischenstaende auf die heutigen Schritte abbilden; ohne Abweichung unveraendert. */
  protected upgrade(s: MissionSave): MissionSave {
    return s;
  }
  /** Eigene Runde des Beamten fuer diesen Schritt; null = Runde aus der Stadtdatei */
  beat(): [number, number][] | null {
    return null;
  }
  /** Fluchtwege, falls sie vom Verlauf abhaengen */
  get routes(): [Route, Route] {
    return this.n.routes;
  }
  /** Eigenes Feld der Ergebnisakte */
  result(): L10n | null {
    return null;
  }
  /** Stand uebernehmen; unpack() stellt Teile, Papiere und Tore wieder her. */
  restore(s: MissionSave): void {
    const q = this.upgrade(s);
    this.phase = q.step;
    this.unpack(q.v);
  }
  protected unpack(v: Record<string, number>): void {
    void v;
  }
}
/** Gespeicherten Stand pruefen: nur Zahlen, sinnvolle Grenzen. */
export function cleanMission(v: unknown): MissionSave | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>,
    r: Record<string, number> = {};
  if (typeof o.step !== 'number' || !Number.isInteger(o.step) || o.step < 0 || o.step > 40) return null;
  if (o.v && typeof o.v === 'object')
    for (const [k, q] of Object.entries(o.v as Record<string, unknown>))
      if (/^[a-z]\w{0,15}$/i.test(k) && typeof q === 'number' && isFinite(q) && Math.abs(q) < 1e6) r[k] = q;
  return { step: o.step, v: r };
}
