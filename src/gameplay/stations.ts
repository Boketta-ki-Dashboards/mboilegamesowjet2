import type { L10n } from '../levels/types';
import type { DeviceDef } from '../world/builder';
import { L3, Mission, type Mark, type MissionHost, type MissionSave, type Next, type Paper, type Prompt } from './mission';
import type { NightDef, Pt2, Variant } from './night';

/** Was an einem Bedienpunkt schiefgeht */
export interface Slip {
  text: L10n;
  /** Hoerweite */ noise: number;
  sfx?: string;
  cool?: number;
}
type Of<T> = T | ((n: string) => T);
const val = <T>(v: Of<T>, n: string): T => (typeof v === 'function' ? (v as (n: string) => T)(n) : v);
/**
 * Eine Station der Aufgabe. Der Text sagt, was zu tun ist; `use` nennt die Bedienpunkte, die dafuer in Frage kommen. Sind es
 * mehrere, entscheidet `wrong`, welcher nicht stimmt. Mit `all` muss jeder einmal benutzt werden, die Reihenfolge ist frei.
 */
export interface Station {
  id: string;
  /** Entspricht einer der neun Stufen der Hauptkapitel, 0 bis 8 */ stage: number;
  task: () => L10n;
  use: () => string[];
  all?: boolean;
  /** Beschriftung des Bedienpunkts */ say: Of<L10n>;
  hold?: Of<number>;
  sfx?: Of<string>;
  gain?: number;
  wrong?: (n: string) => Slip | null;
  /** Hier und jetzt nicht: Grund als Beschriftung (die Bahn steht nicht, der Strom fehlt) */ block?: (n: string) => L10n | null;
  done?: (n: string) => void;
  beat?: Pt2[];
  /** Zeichen auf der Karte, wenn es nicht alle Bedienpunkte sein sollen */ marks?: () => string[];
  /** Richtiger naechster Griff des Testspielers, falls er vom Zustand abhaengt */ next?: () => Next;
}
/** Ein Bedienpunkt neben der Hauptaufgabe: Ablenkung, Abkuerzung, freiwilliger Hinweis */
export interface Side {
  name: RegExp;
  say: (n: string) => Prompt | null;
  hold?: number;
  act: (d: DeviceDef) => boolean;
}
/** Aufgabe aus aufeinanderfolgenden Stationen; die Stadt liefert Stationen, Papiere und ihre eigene Mechanik. */
export abstract class StationMission extends Mission {
  protected abstract readonly S: Station[];
  protected sides: Side[] = [];
  /** Schon benutzte Bedienpunkte der laufenden Station (bei `all`) */ protected seen: string[] = [];
  protected wrong = 0;
  /** Papiere je Station, in der sie entstehen: dieselbe Funktion baut sie beim Laden wieder auf */
  protected notes: Record<string, (quiet: boolean) => void> = {};
  constructor(m: MissionHost, n: NightDef, v: Variant, seed: number) {
    super(m, n, v, seed);
  }
  protected get now(): Station | undefined {
    return this.S[this.phase];
  }
  protected at(id: string): number {
    return this.S.findIndex((q) => q.id === id);
  }
  /** Station `id` schon erledigt? */
  protected past(id: string): boolean {
    return this.phase > this.at(id);
  }
  get unit(): L10n {
    return L3('Station', 'Stop', 'Этап');
  }
  get count(): [number, number] {
    return [Math.min(this.phase, this.S.length), this.S.length];
  }
  get stage(): number {
    return this.now?.stage ?? 9;
  }
  get task(): L10n {
    return this.now?.task() ?? this.exitLine ?? L3('Der Weg ist frei.', 'The way is clear.', 'Путь свободен.');
  }
  get marks(): Mark[] {
    const q = this.now;
    if (!q) return [];
    return (q.marks?.() ?? q.use().filter((n) => !this.seen.includes(n))).map((n) => this.mark(n));
  }
  beat(): Pt2[] | null {
    return this.now?.beat ?? this.homeBeat;
  }
  /** Runde waehrend der Flucht */ protected homeBeat: Pt2[] | null = null;
  prompt(d: DeviceDef): Prompt | null {
    const n = d.name,
      q = this.now;
    if (q && q.use().includes(n) && !this.seen.includes(n)) {
      const no = q.block?.(n);
      return no ? { text: no, ok: false } : { text: val(q.say, n), ok: true };
    }
    for (const s of this.sides) if (s.name.test(n)) return s.say(n);
    // Was spaeter dran ist, sagt das auch: kein stummer Gegenstand, der aussieht wie vergessen
    const k = this.S.findIndex((v, i) => i > this.phase && v.use().includes(n));
    if (k < 0) return null;
    const a = q ? val(q.say, q.use()[0]) : null;
    return {
      text: a
        ? { de: `Noch nicht. Erst: ${a.de}`, en: `Not yet. First: ${a.en}`, ru: `Пока рано. Сначала: ${a.ru}` }
        : L3('Noch nicht.', 'Not yet.', 'Пока рано.'),
      ok: false,
    };
  }
  hold(d: DeviceDef): number {
    const q = this.now;
    if (q?.use().includes(d.name)) return q.hold === undefined ? 0 : val(q.hold, d.name);
    return this.sides.find((s) => s.name.test(d.name))?.hold ?? 0;
  }
  protected act(d: DeviceDef): boolean {
    const n = d.name,
      q = this.now;
    if (!q || !q.use().includes(n) || this.seen.includes(n)) {
      const s = this.sides.find((v) => v.name.test(n));
      return s ? s.act(d) : false;
    }
    const bad = q.wrong?.(n);
    if (bad) {
      this.wrong++;
      this.cool[d.id] = bad.cool ?? 3.5;
      this.sfx(bad.sfx ?? 'bin_lid', d, 0.9);
      this.m.noise(d.x, d.y - 1, d.z, bad.noise);
      this.tell(bad.text, 5);
      return true;
    }
    if (q.sfx) this.sfx(val(q.sfx, n), d, q.gain ?? 0.9);
    if (q.all) {
      this.seen.push(n);
      q.done?.(n);
      if (q.use().some((k) => !this.seen.includes(k))) return true;
    } else q.done?.(n);
    this.advance();
    return true;
  }
  /** Zur naechsten Station; das Papier, das hier entsteht, landet in den Taschen */
  protected advance(): void {
    const id = this.now?.id ?? '';
    this.seen = [];
    this.go(this.phase + 1);
    this.notes[id]?.(false);
    this.entered();
  }
  /** Zustand der Welt zur laufenden Station (Tore, Lampen, Teile); gilt auch nach dem Laden */
  protected entered(): void {}
  protected note(q: Paper, quiet: boolean): void {
    if (quiet) this.papers = [...this.papers.filter((k) => k.id !== q.id), q];
    else this.paper(q);
  }
  next(): Next {
    const q = this.now;
    if (!q) return null;
    if (q.next) return q.next();
    const n = q.use().find((k) => !this.seen.includes(k) && !q.block?.(k) && !q.wrong?.(k)) ?? q.use()[0];
    return { device: this.dev(n).id };
  }
  /** Eigene Zahlen der Stadt fuer den Zwischenstand */
  protected own(): Record<string, number> {
    return {};
  }
  protected take(v: Record<string, number>): void {
    void v;
  }
  protected pack(): Record<string, number> {
    const q = this.now;
    return {
      ver: 1,
      wrong: this.wrong,
      way: this.way,
      seen: q?.all ? q.use().reduce((a, n, i) => a | (this.seen.includes(n) ? 1 << i : 0), 0) : 0,
      ...this.own(),
    };
  }
  protected upgrade(s: MissionSave): MissionSave {
    return { step: Math.min(s.step, this.S.length), v: s.v };
  }
  protected unpack(v: Record<string, number>): void {
    this.wrong = v.wrong ?? 0;
    this.way = v.way ? 1 : 0;
    this.take(v);
    const q = this.now;
    if (q?.all) this.seen = q.use().filter((_, i) => ((v.seen ?? 0) >> i) & 1);
    for (let i = 0; i < this.phase; i++) this.notes[this.S[i].id]?.(true);
    this.entered();
  }
}
