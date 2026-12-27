import { clamp, rng } from '../../engine/math';
import { L3, Mission, type Mark, type MissionHost, type MissionSave, type Next, type Paper, type Prompt } from '../../gameplay/mission';
import type { NightDef, Variant } from '../../gameplay/night';
import type { RuleSign } from '../../gameplay/rules';
import { SHAPES, type Shape } from '../../ui/shapes';
import type { DeviceDef } from '../../world/builder';
import { Station } from './station';

/** Sperren: Durchgang als Strecke quer zum Weg. Wer dieselbe zweimal passiert und dabei gesehen wird, faellt auf. */
export const GATES: { id: string; ax: number; az: number; bx: number; bz: number; side: 'x' | 'z' }[] = [
  { id: 'Halle', ax: -2.4, az: 8.2, bx: 2.4, bz: 8.2, side: 'z' },
  { id: 'Brücke', ax: 28.2, az: 4, bx: 28.2, bz: 6, side: 'x' },
  { id: 'Tunnel', ax: -39.4, az: 7, bx: -32.6, bz: 7, side: 'z' },
  { id: 'Übergang', ax: 26, az: -23.2, bx: 34, bz: -23.2, side: 'z' },
];
export const enum P {
  Ticket,
  Board,
  Tag,
  Roster,
  Stamp,
  Climb,
  Signal,
  Home,
}
const STAGE = [0, 1, 2, 4, 6, 7, 8, 9];
/** Ziele: Anzeige auf der Tafel und Kuerzel am Anhaenger */
export const DEST = [
  ['ОДЕСА', 'ОДС'],
  ['ЛЬВІВ', 'ЛЬВ'],
  ['ХАРКІВ', 'ХРК'],
] as const;
export interface Setup {
  /** Zugnummern der beiden Kandidaten; der erste ist der richtige */ no: [string, string];
  /** Ziele dazu */ dest: [number, number];
  real: number;
  /** falsches Gleis auf der Tafel und in der Durchsage */ board: number;
  voice: number;
  /** Zeichen auf der Fahrkarte und an den vier Koffern */ mark: Shape;
  cases: Shape[];
  /** Ziele an den vier Anhaengern */ tags: number[];
  /** Wagenreihung der drei Abschnitte und der richtige Hebel */ rows: Shape[][];
  lever: number;
}
const other = (r: () => number, not: number[], from = [1, 2, 3, 4]): number => {
  const q = from.filter((v) => !not.includes(v));
  return q[Math.min(q.length - 1, Math.floor(r() * q.length))];
};
export function setup(seed: number): Setup {
  const r = rng((seed ^ 0x13c41e) >>> 0),
    pick = (n: number): number => Math.min(n - 1, Math.floor(r() * n)),
    mix = <T>(v: readonly T[]): T[] => {
      const q = [...v];
      for (let i = q.length - 1; i > 0; i--) {
        const j = pick(i + 1);
        [q[i], q[j]] = [q[j], q[i]];
      }
      return q;
    },
    // Drei feste Varianten der Strecke: Insel Nord, Insel Sued, Hinterbahnsteig
    real = [2, 3, 4][seed % 3],
    mid = mix(['2', '3', '6', '8']),
    dest = mix([0, 1, 2]) as [number, number, number],
    cases = mix(SHAPES),
    k = pick(4),
    tags = cases.map((_, i) => (i === k ? dest[0] : dest[1 + ((i + k) % 2)])),
    rows = [cases.slice(0, 3), [cases[1], cases[0], cases[2]], [cases[2], cases[1], cases[0]]],
    board = other(r, [real]);
  return {
    no: [`1${mid[0]}7`, `1${mid[1]}7`],
    dest: [dest[0], dest[1]],
    real,
    board,
    voice: other(r, [real, board]),
    mark: cases[k],
    cases,
    tags,
    rows: mix(rows),
    lever: pick(3),
  };
}
const TRACK1 = [-11, 3, 17, 31];
const FAR = -92;
export class Kyiv extends Mission {
  readonly cfg: Setup;
  readonly passes = GATES.map(() => 0);
  private side = GATES.map(() => 0);
  private marked = -1;
  private markT = -99;
  /** gueltiger Stempel: einmal darf man legal an ihm vorbei */ pass = false;
  private clip = 5;
  private wrong = 0;
  private checks = 0;
  private surge = -1;
  private call = 0;
  /** Vorortzug: Versatz zur Halteposition, FAR = im Tunnel */ private train = FAR;
  private run: 0 | 1 | -1 = 0;
  private runT = 0;
  private bars: number[] = [];
  private clear = false;
  /** Betrieb des Bahnhofs: sieben Zustaende */ readonly station: Station;
  constructor(m: MissionHost, n: NightDef, v: Variant, seed: number) {
    super(m, n, v, seed);
    const C = (this.cfg = setup(seed)),
      b = this.dev('flap'),
      t = this.dev('ticket'),
      k = this.dev('clock');
    this.parts.push(
      {
        id: 'flap',
        kind: 'flap',
        x: b.x + Math.sin(b.yaw) * 0.1,
        y: b.y + 1.55,
        z: b.z + Math.cos(b.yaw) * 0.1,
        yaw: b.yaw,
        v: 0,
        on: true,
        w: 5.2,
        h: 1.9,
        text: this.rows(false),
      },
      { id: 'ticket', kind: 'sheet', x: t.x, y: t.y - 0.05, z: t.z, yaw: t.yaw + 0.4, v: 0, on: true, w: 0.17, d: 0.09 },
      { id: 'dial', kind: 'dial', x: k.x, y: k.y, z: k.z + 0.01, yaw: k.yaw, v: 0, on: true, w: 1.7 },
      { id: 'min', kind: 'hand', x: k.x, y: k.y, z: k.z + 0.02, yaw: k.yaw, v: 0, on: true, w: 0.05, h: 0.62 },
      { id: 'hour', kind: 'hand', x: k.x, y: k.y, z: k.z + 0.015, yaw: k.yaw, v: 0, on: true, w: 0.07, h: 0.4 },
    );
    const ro = this.dev('roster'),
      panel = (id: string, x: number, y: number, z: number, yaw: number, w: number, h: number, text: string[]): void => {
        this.parts.push({ id, kind: 'panel', x, y, z, yaw, v: 0, on: true, w, h, text });
      };
    panel('sheet', ro.x - Math.sin(ro.yaw) * 0.01, ro.y + 0.05, ro.z, ro.yaw, 1.2, 1.1, ['ГРАФИК', ...this.duty()]);
    for (let i = 0; i < 4; i++) {
      const d = this.dev('koffer' + i);
      panel('zettel' + i, d.x, d.y - 0.32, d.z - 0.2, d.yaw, 0.34, 0.36, ['БАГАЖ', '^' + C.cases[i]]);
    }
    for (let i = 0; i < 3; i++) {
      const d = this.dev('hebel' + i);
      panel('reihe' + i, d.x, d.y + 1.2, d.z - 0.98, d.yaw, 1.5, 0.94, ['ВАГОНЫ', '^' + C.rows[i].join()]);
      this.parts.push({ id: 'H' + i, kind: 'lever', x: d.x, y: d.y - 0.5, z: d.z - 0.34, yaw: d.yaw, v: 0, on: true, h: 0.9 });
    }
    for (let i = 1; i <= 4; i++) {
      const d = this.dev('stamp' + i);
      this.lampAt('ready' + i, d.x, d.y + 0.28, d.z, d.yaw, 0.09, [1, 0.72, 0.3]);
    }
    for (const [i, x] of TRACK1.entries())
      this.parts.push({ id: 'zug' + i, kind: 'coach', x, y: 0, z: -2.6, yaw: 0, v: 0, on: false, w: 14, text: ['ПРИМІСЬКИЙ'] });
    const D = m.level.b.doors.filter((q) => q.locked === 'gate');
    this.bars = D.map((q) => q.id);
    for (const [i, q] of D.entries()) {
      this.parts.push({ id: 'bar' + i, kind: 'bar', x: q.x - 4.1, y: 1.05, z: q.z, yaw: 0, v: 0, on: true, w: 8.1 });
      this.lampAt('sig' + i, q.x + 4.3, 1.55, q.z, 0, 0.16, [1, 0.12, 0.06]);
    }
    this.parts.push(...Station.parts());
    this.open(false);
    this.shift(FAR);
    this.station = new Station(
      {
        m,
        sfx: (id, q, gain, cue) => this.sfx(id, q, gain, cue),
        tell: (text, dur) => this.tell(text, dur),
        part: (id) => this.part(id),
        no: () => this.cfg.no[0],
        real: () => this.cfg.real,
        told: () => this.phase >= P.Roster,
        done: () => this.phase >= P.Signal,
      },
      seed,
    );
  }
  private lampAt(id: string, x: number, y: number, z: number, yaw: number, w: number, tint: [number, number, number]): void {
    this.parts.push({ id, kind: 'lampG', x, y, z, yaw, v: 1, on: true, w, tint });
  }
  private open(v: boolean): void {
    this.clear = v;
    this.bars.forEach((id, i) => {
      this.m.gate(id, v);
      this.part('bar' + i).v = v ? 1 : 0;
      this.part('sig' + i).tint = v ? [0.2, 1, 0.35] : [1, 0.12, 0.06];
    });
  }
  shut(door: number): boolean {
    return !this.clear && this.bars.includes(door);
  }
  private shift(x: number): void {
    this.train = x;
    TRACK1.forEach((q, i) => {
      const c = this.part('zug' + i);
      c.x = q + x;
      c.on = c.x > -55;
    });
    // Nur der stehende Zug zaehlt als Sichtschutz
    this.m.level.b.col.boxes.find((q) => q.tag === 'zug')!.on = x > -5;
  }
  /** Zeilen der Tafel; nach dem Stromstoss stimmt das Gleis nicht mehr. */
  private rows(bad: boolean): string[] {
    const { no, dest, real, board, voice } = this.cfg,
      // Bei Verspaetung klappt statt der Uhrzeit die Wartezeit herunter
      late = this.station?.late,
      R: [string, string, string, number][] = [
        ['105', 'КРИМ', '01:10', 1],
        [no[0], DEST[dest[0]][0], late ? '+45ХВ' : '01:40', bad ? board : real],
        [no[1], DEST[dest[1]][0], late ? '+20ХВ' : '01:45', bad ? real : voice],
        ['198', 'ЧОП', '05:20', 1],
      ];
    // Reihenfolge der beiden Kandidaten haengt nicht davon ab, welcher stimmt
    if (no[0] > no[1]) [R[1], R[2]] = [R[2], R[1]];
    return ['№   КУДИ   ЧАС  К', ...R.map(([a, c, t, g]) => `${a} ${c.padEnd(6)} ${t}  ${g}`)];
  }
  private duty(): string[] {
    const { no, real, voice } = this.cfg,
      Q = [`|${no[0]}|!${real}`, `|${no[1]}|!${voice}`];
    if (no[0] > no[1]) Q.reverse();
    return ['|№|ПУТЬ', '|105|1', ...Q, '|198|1'];
  }
  get unit() {
    return this.phase <= P.Board
      ? L3('Fahrkarte', 'Ticket', 'Билет')
      : this.phase <= P.Roster
        ? L3('Belege', 'Evidence', 'Улики')
        : this.phase === P.Stamp
          ? L3('Stempel', 'Stamp', 'Штамп')
          : L3('Signal', 'Signal', 'Сигнал');
  }
  get count(): [number, number] {
    const p = this.phase;
    if (p <= P.Board) return [p, 2];
    if (p <= P.Roster) return [p - 1, 3];
    return [p === P.Home ? 1 : 0, 1];
  }
  get stage(): number {
    return STAGE[this.phase];
  }
  get task() {
    const { no, real } = this.cfg;
    switch (this.phase) {
      case P.Ticket:
        return L3(
          'Such im Gepäckraum rechts der Halle nach einer vergessenen Fahrkarte.',
          'Look for a forgotten ticket in the luggage room, right of the hall.',
          'Поищи забытый билет в багажной, справа от зала.',
        );
      case P.Board:
        return L3(
          'Vergleich die Ziffern mit der Abfahrtstafel in der Halle.',
          'Compare the digits with the departure board in the hall.',
          'Сверь цифры с табло в зале.',
        );
      case P.Tag:
        return L3(
          'Zwei Züge passen. Such im Gepäckkeller am Vorplatz den Koffer mit dem Zeichen der Fahrkarte.',
          'Two trains fit. In the luggage cellar on the forecourt, find the case with the ticket’s mark.',
          'Подходят два поезда. В подвале багажа на площади найди чемодан со знаком билета.',
        );
      case P.Roster:
        return L3(
          `Zug ${no[0]}. Tafel und Durchsage lügen. Der Dienstplan im Schalterraum kennt das Gleis: durch die Halle oder vom Bahnsteig durchs Fenster im Dienstgang.`,
          `Train ${no[0]}. Board and announcement lie. The duty sheet in the ticket office knows the track: through the hall, or from the platform through the service corridor window.`,
          `Поезд ${no[0]}. Табло и диктор врут. Путь есть в графике в кассе: через зал или с платформы через окно служебного коридора.`,
        );
      case P.Stamp:
        return L3(
          `Zug ${no[0]}: am richtigen Gleis stempeln. Unterführung oder Fußgängerbrücke.`,
          `Train ${no[0]}: stamp it at the right track. Underpass or footbridge.`,
          `Поезд ${no[0]}: поставь штамп на нужном пути. Тоннель или мост.`,
        );
      case P.Climb:
      case P.Signal:
        return L3(
          'Stellwerk am Hang hinter den Gleisen: Zieh den Hebel mit derselben Wagenreihung wie auf deiner Karte.',
          'Signal box on the slope behind the tracks: pull the lever with the same carriage order as on your ticket.',
          'Пост на склоне за путями: потяни рычаг с тем же порядком вагонов, что на билете.',
        );
    }
    return L3(
      `Gleis ${real} ist frei. Zum letzten Zug am Ostende der Insel: Unterführung oder Gepäckübergang.`,
      `Track ${real} is clear. To the last train at the island’s east end: underpass or luggage crossing.`,
      `Путь ${real} свободен. К последнему поезду на восточном конце: тоннель или переход.`,
    );
  }
  get marks(): Mark[] {
    switch (this.phase) {
      case P.Ticket:
        return [this.mark('ticket')];
      case P.Board:
        return [this.mark('flap')];
      case P.Tag:
        return [this.mark('koffer1')];
      case P.Roster:
        return [this.mark('roster'), this.mark('luke')];
      case P.Stamp:
        // Der Dienstplan nennt das Gleis; die Karte zeigt alle vier Stempel, ausgesucht wird selbst
        return [1, 2, 3, 4].map((i) => this.mark('stamp' + i));
      case P.Climb:
      case P.Signal:
        return [this.mark('hebel1')];
    }
    return [];
  }
  beat(): [number, number][] | null {
    const own = this.phase < P.Climb ? this.station.beat() : null;
    if (own) return own;
    switch (this.phase) {
      case P.Tag:
        return [
          [0, 27],
          [22, 30],
          [0, 16],
          [-16, 30],
        ];
      case P.Roster:
        return [
          [0, 16],
          [-6, 5],
          [16, 5],
          [0, 27],
        ];
      case P.Climb:
      case P.Signal:
        return [
          [10, -14],
          [-24, -14],
          [-10, -35],
          [30, -35],
        ];
      case P.Home:
        return [
          [36, -14],
          [10, -14],
          [-20, -14],
          [10, -14],
        ];
    }
    return null;
  }
  prompt(d: DeviceDef): Prompt | null {
    const n = d.name,
      p = this.phase;
    if (n === 'ticket') return p === P.Ticket ? { text: L3('Fahrkarte nehmen', 'Take the ticket', 'Взять билет'), ok: true } : null;
    if (n === 'flap')
      return p === P.Board ? { text: L3('Mit der Tafel abgleichen', 'Compare with the board', 'Сверить с табло'), ok: true } : null;
    if (n.startsWith('koffer'))
      return p === P.Tag
        ? { text: L3('Anhänger umdrehen', 'Turn over the tag', 'Перевернуть бирку'), ok: true }
        : p < P.Tag
          ? {
              text: L3(
                'Ein Anhänger mit Zeichen. Wozu gehört es?',
                'A tag with a mark. What does it belong to?',
                'Бирка со знаком. К чему он?',
              ),
              ok: false,
            }
          : null;
    if (n === 'roster' || n === 'luke') {
      if (p === P.Roster)
        return n === 'roster'
          ? { text: L3('Dienstplan lesen', 'Read the duty sheet', 'Прочитать график'), ok: true }
          : {
              text: L3('Dienstplan durchs Fenster entziffern', 'Make out the duty sheet through the window', 'Разобрать график через окно'),
              ok: true,
            };
      return p < P.Roster
        ? { text: L3('Dienstplan: erst den Zug klären', 'Duty sheet: find the train first', 'График: сначала узнай поезд'), ok: false }
        : null;
    }
    if (n.startsWith('stamp')) {
      const g = n.slice(-1);
      if (p === P.Stamp) return { text: L3(`Am Gleis ${g} stempeln`, `Stamp at track ${g}`, `Штамп на пути ${g}`), ok: true };
      return p >= P.Board && p < P.Stamp
        ? { text: L3('Erst das Gleis finden', 'Find the track first', 'Сначала найди путь'), ok: false }
        : null;
    }
    if (n.startsWith('hebel')) {
      if (p === P.Signal || p === P.Climb) return { text: L3('Abschnitt freigeben', 'Clear this section', 'Открыть участок'), ok: true };
      return p < P.Climb ? { text: L3('Erst den Stempel holen', 'Get the stamp first', 'Сначала поставь штамп'), ok: false } : null;
    }
    return null;
  }
  hold(d: DeviceDef): number {
    return d.name === 'luke' ? 2.4 : d.name.startsWith('hebel') ? 0.8 : 0;
  }
  protected act(d: DeviceDef): boolean {
    const n = d.name,
      C = this.cfg;
    if (n === 'ticket') {
      this.part('ticket').on = false;
      this.go(P.Board);
      this.ticket();
      return true;
    }
    if (n === 'flap') {
      this.go(P.Tag);
      this.plan();
      return true;
    }
    if (n.startsWith('koffer')) {
      const i = Number(n[6]);
      if (C.cases[i] !== C.mark) {
        this.miss(
          d,
          12,
          L3(
            'Fremder Koffer, er kippt vom Bock. Das Zeichen steht auf der Fahrkarte (I).',
            'Someone else’s case, it topples off the trestle. The mark is on the ticket (I).',
            'Чужой чемодан, он падает с козел. Знак на билете (I).',
          ),
        );
        this.sfx('crate', d, 0.8, 'crate');
        return true;
      }
      this.sfx('page_0', d, 0.9);
      this.go(P.Roster);
      this.tag();
      this.surge = this.m.time + 1.6;
      return true;
    }
    if (n === 'roster' || n === 'luke') {
      this.go(P.Stamp);
      this.roster();
      return true;
    }
    if (n.startsWith('hebel')) {
      const i = Number(n[5]);
      this.sfx('lever', d, 1);
      if (i !== C.lever) {
        this.miss(
          d,
          16,
          L3(
            'Falsche Reihung. Der Hebel springt zurück, das Läutewerk schlägt an.',
            'Wrong order. The lever jumps back and the bell strikes.',
            'Не тот порядок. Рычаг отскочил, ударил звонок.',
          ),
        );
        this.sfx('works_bell', d, 1.1);
        this.m.enemy.tell('alarm', d.x, d.y - 1, d.z);
        return true;
      }
      this.part('H' + i).v = 1;
      this.go(P.Home);
      this.depart();
      return true;
    }
    const g = Number(n.slice(-1));
    this.sfx('punch', d, 1.1);
    if (g === C.real) {
      this.pass = true;
      this.part('ready' + g).tint = [0.3, 1, 0.4];
      this.go(P.Climb);
      this.stamped();
      return true;
    }
    // Falsches Gleis: ein Umweg und mehr Aufmerksamkeit, aber kein Ende
    this.part('ready' + g).v = 0;
    this.m.enemy.tell('alarm', d.x, d.y - 1, d.z);
    this.miss(
      d,
      14,
      L3(
        'Falsches Gleis. Die Lampe erlischt, und jemand hat es gehört.',
        'Wrong track. The lamp goes out, and someone heard it.',
        'Не тот путь. Лампа гаснет, и кто-то это услышал.',
      ),
    );
    this.cool[d.id] = 12;
    return true;
  }
  private miss(d: DeviceDef, r: number, text: ReturnType<typeof L3>): void {
    this.wrong++;
    this.cool[d.id] = 3;
    this.m.noise(d.x, d.y - 1, d.z, r);
    this.tell(text, 5);
  }
  /** Signal frei: der Vorortzug faehrt ab, der Uebergang oeffnet, die Wartenden kehren um. */
  private depart(): void {
    this.run = -1;
    this.runT = 0;
    this.sfx('gong', { x: 10, y: 4, z: -14 }, 0.9);
    this.m.civ.siren(30, -14);
    this.m.civ.shift([26, -14], [-22, -14], 4);
    this.tell(
      L3(
        `[Durchsage] «Zug ${this.cfg.no[0]}: Einstieg am Ostende. Bahnsteig räumen.»`,
        `[Announcement] “Train ${this.cfg.no[0]}: board at the east end. Clear the platform.”`,
        `[Объявление] «Поезд ${this.cfg.no[0]}: посадка на восточном конце. Освободите платформу».`,
      ),
      6,
    );
  }
  lamp(k: number, group: string, v: number): number {
    if (group === 'ost') return this.phase >= P.Home ? v * 1.15 : v * 0.25;
    return super.lamp(k, group, v) * this.station.fx.lamps;
  }
  get plate(): string {
    return DEST[this.cfg.dest[0]][0];
  }
  /** Zuege und Menge verschlucken Schritte, die Stille traegt sie weiter. */
  noise(): number {
    return this.station.noise(this.m.player.x, this.m.player.z);
  }
  /** In der Stille und im leeren Bahnhof kommen sie schneller. */
  haunt(): number {
    return this.station.fx.ghost;
  }
  private wasLate = false;
  private hid = 0;
  /** Zeit, bei der die Uhren in der Stille stehen bleiben */ private stop = 0;
  sight(d: number): number {
    return this.hid > 0.4 && d > 4.5 ? 0.38 : 1;
  }
  get motor() {
    const n = this.station.moving;
    if (n) return { id: 'ride_train' as const, ...n };
    return this.run && this.train > -88 ? { id: 'ride_train' as const, x: clamp(17 + this.train, -50, 40), y: 2, z: -2.6 } : null;
  }
  private show(p: Paper, quiet: boolean): void {
    if (quiet) this.papers.push(p);
    else this.paper(p);
  }
  private ticket(quiet = false): void {
    const { no, mark } = this.cfg;
    this.show(
      {
        id: 'ticket',
        kind: 'ticket',
        title: L3('Fahrkarte', 'Ticket', 'Билет'),
        rows: [' КИЇВ → ▒▒▒▒▒', `~${no[0][0]} ▒ ${no[0][2]}`, '>01:4▒', '^' + mark],
        note: L3(
          'Ziel und mittlere Ziffer sind verwischt. Unten das Zeichen des aufgegebenen Koffers.',
          'Destination and middle digit are smudged. Below, the mark of the checked case.',
          'Место и средняя цифра размыты. Внизу знак сданного чемодана.',
        ),
      },
      quiet,
    );
  }
  private plan(quiet = false): void {
    const { no, dest } = this.cfg,
      Q = [
        [no[0], DEST[dest[0]][0]],
        [no[1], DEST[dest[1]][0]],
      ].sort((a, b) => (a[0] < b[0] ? -1 : 1));
    this.show(
      {
        id: 'plan',
        kind: 'plan',
        title: L3('Abfahrtstafel', 'Departure board', 'Табло'),
        rows: ['|№|КУДИ', ...Q.map(([a, c]) => `|!${a}|!${c}`)],
        note: L3(
          'Beide Züge passen auf die Fahrkarte. Das Ziel entscheidet, und das steht am Koffer.',
          'Both trains fit the ticket. The destination decides, and that is on the case.',
          'Оба поезда подходят. Решает место, а оно на чемодане.',
        ),
      },
      quiet,
    );
  }
  private tag(quiet = false): void {
    const { no, dest, mark } = this.cfg,
      [name, code] = DEST[dest[0]];
    this.show(
      {
        id: 'tag',
        kind: 'ticket',
        title: L3('Kofferanhänger', 'Luggage tag', 'Багажная бирка'),
        rows: ['^' + mark, '#' + code],
        note: L3(
          `${code}: ${name}. Also Zug ${no[0]}.`,
          `${code}: ${name}. So it is train ${no[0]}.`,
          `${code}: ${name}. Значит, поезд ${no[0]}.`,
        ),
      },
      quiet,
    );
  }
  private roster(quiet = false): void {
    this.show(
      {
        id: 'roster',
        kind: 'plan',
        title: L3('Dienstplan', 'Duty sheet', 'График'),
        rows: this.duty(),
        note: L3(
          `Von Hand geschrieben. Links der Zug, rechts das Gleis. Dein Zug ist ${this.cfg.no[0]}.`,
          `Written by hand. Train on the left, track on the right. Yours is ${this.cfg.no[0]}.`,
          `Написано от руки. Слева поезд, справа путь. Твой поезд ${this.cfg.no[0]}.`,
        ),
      },
      quiet,
    );
  }
  private stamped(quiet = false): void {
    const { no, real, dest, rows, lever } = this.cfg;
    this.show(
      {
        id: 'ticket',
        kind: 'ticket',
        title: L3('Fahrkarte', 'Ticket', 'Билет'),
        rows: [` КИЇВ → ${DEST[dest[0]][0]}`, '#' + no[0], `!ШТАМП · ${real}`, '^' + rows[lever].join()],
        note: L3(
          'Gültig gestempelt, einmal lässt der Kontrolleur dich damit vorbei. Darunter die Wagenreihung.',
          'Validly stamped, the inspector will let you pass once. Below, the order of the carriages.',
          'Штамп действителен, контролёр пропустит один раз. Ниже порядок вагонов.',
        ),
      },
      quiet,
    );
  }
  private observed(): boolean {
    const { enemy: E, player: p } = this.m;
    return E.visible && !E.closed && E.dist(p) < 30 && this.m.level.b.col.los(E.x, E.y + 1.65, E.z, p.x, p.eye, p.z);
  }
  update(dt: number): void {
    super.update(dt);
    const { player: p, enemy: E, time } = this.m;
    this.station.update(dt);
    const op = this.station.op,
      late = this.station.late;
    if (late !== this.wasLate) this.part('flap').text = this.rows(this.surge < 0 && this.phase >= P.Roster);
    this.wasLate = late;
    this.hid = this.station.cover() ? Math.min(1, this.hid + dt * 2) : Math.max(0, this.hid - dt);
    // Uhr: laeuft, springt nach dem Stromstoss einmal um elf Minuten zurueck
    const min = 88 + (op === 'stille' ? this.stop : (this.stop = time)) / 60 - (this.surge < 0 && this.phase >= P.Roster ? 11 : 0);
    this.part('min').v = ((min % 60) / 60) * 6.2832;
    this.part('hour').v = ((min % 720) / 720) * 6.2832;
    if (this.surge > 0 && time > this.surge) {
      this.surge = -1;
      const f = this.part('flap');
      f.text = this.rows(true);
      this.sfx('fuse', { x: p.x, y: p.y + 2.6, z: p.z }, 0.8);
      this.sfx('flap_board', f, 1.2, 'flap');
      this.call = time + 5;
      this.run = 1;
      this.runT = 0;
      this.learn();
    }
    if (this.call && time > this.call && this.phase < P.Climb) {
      this.call = time + 55;
      const s = this.m.level.b.spots.find((q) => q.kind === 'speaker') ?? p;
      this.sfx('gong', { x: s.x, y: (s as { y: number }).y, z: s.z }, 0.8);
      const { no, voice } = this.cfg;
      this.tell(
        L3(
          `[Durchsage] «Zug ${no[0]} fährt ab von Gleis ${voice}.»`,
          `[Announcement] “Train ${no[0]} departs from track ${voice}.”`,
          `[Объявление] «Поезд ${no[0]} отправляется с пути ${voice}».`,
        ),
        6,
      );
    }
    // Vorortzug: laeuft in elf Sekunden ein, faehrt in neun wieder ab
    if (this.run) {
      this.runT += dt;
      const u = Math.min(1, this.runT / (this.run > 0 ? 11 : 9));
      this.shift(this.run > 0 ? FAR * (1 - u) ** 2 : FAR * u * u);
      if (u >= 1) {
        if (this.run < 0) this.open(true);
        else this.sfx('brake_air', { x: 0, y: 1, z: -2 }, 0.7);
        this.run = 0;
      }
    }
    if (this.phase === P.Climb && p.zone === this.dev('hebel1').zone) this.go(P.Signal);
    // Zange: kuendigt ihn an, bevor man ihn sieht
    this.clip -= dt * (E.speed > 0.2 ? 1 : 0.4);
    if (this.clip <= 0 && E.visible) {
      this.clip = 4.2 + this.r() * 2.4;
      const d = E.dist(p);
      if (d < 30) this.m.emit({ k: 'act', id: 'punch', x: E.x, y: E.y + 1, z: E.z, gain: 0.9, cue: d < 20 ? 'pliers' : '' });
    }
    // Sperren zaehlen: jeder Seitenwechsel in der Oeffnung ist ein Durchgang
    GATES.forEach((g, i) => {
      const x = g.side === 'x',
        v = x ? p.x - g.ax : p.z - g.az,
        near = (x ? p.z > g.az - 0.3 && p.z < g.bz + 0.3 && p.y < 1.5 : p.x > g.ax - 0.3 && p.x < g.bx + 0.3) && Math.abs(v) < 2.5;
      if (!near) {
        this.side[i] = 0;
        return;
      }
      const s = v > 0.35 ? 1 : v < -0.35 ? -1 : 0;
      if (s && this.side[i] && s !== this.side[i]) {
        this.passes[i]++;
        if (this.passes[i] >= 2 && this.stage >= 1 && this.observed()) {
          // Er merkt sich die Sperre und stellt sich dorthin, wo man wieder herauskommen muesste
          this.marked = i;
          this.markT = time;
          this.checks++;
          this.learn();
          const cx = x ? g.ax - s * 1.5 : (g.ax + g.bx) / 2,
            cz = x ? (g.az + g.bz) / 2 : g.az - s * 1.5;
          E.tell('radio', cx, this.m.level.b.baseH(cx, cz) + 0.2, cz);
        }
      }
      if (s) this.side[i] = s;
    });
    // Gueltiger Stempel: einmal legal vorbei
    if (this.pass && E.visible && E.state !== 'STUNNED' && E.dist(p) < 6.5 && Math.abs(E.y - p.y) < 1.4 && E.sees(this.m.view())) {
      this.pass = false;
      E.pardon(9);
      this.sfx('punch', { x: E.x, y: E.y + 1.2, z: E.z }, 1.2);
      this.tell(
        L3(
          'Er knipst deine Karte und nickt. Ein zweites Mal gilt sie nicht.',
          'He clips your ticket and nods. It won’t work a second time.',
          'Он пробивает билет и кивает. Во второй раз не сработает.',
        ),
        5,
      );
    }
  }
  sign(): RuleSign | null {
    const a = this.m.time - this.markT;
    if (a < 6 && this.marked >= 0) return { key: 'rule.gate', v: 1 - a / 6, good: false };
    if (this.hid > 0.4) return { key: 'rule.crowd', v: 1, good: true };
    return this.pass ? { key: 'rule.pass', v: 1, good: true } : null;
  }
  result() {
    return this.checks
      ? L3('An einer Sperre wiedererkannt: ' + this.checks, 'Recognised at a barrier: ' + this.checks, 'Узнали у турникета: ' + this.checks)
      : this.wrong
        ? L3('Falsche Belege geprüft: ' + this.wrong, 'Wrong evidence checked: ' + this.wrong, 'Ложных улик: ' + this.wrong)
        : L3('Jeder Beleg beim ersten Mal richtig', 'Every piece of evidence right the first time', 'Все улики верны с первого раза');
  }
  fact(name: string): boolean {
    if (name.startsWith('op:')) return this.station.op === name.slice(3);
    if (name === 'train') return this.station.train === 2;
    return name === 'mixup' && this.phase >= P.Roster && this.surge < 0;
  }
  next(): Next {
    const id = (n: string): Next => ({ device: this.dev(n).id }),
      C = this.cfg;
    switch (this.phase) {
      case P.Ticket:
        return id('ticket');
      case P.Board:
        return id('flap');
      case P.Tag:
        return id('koffer' + C.cases.indexOf(C.mark));
      case P.Roster:
        return id(this.m.seed % 2 ? 'luke' : 'roster');
      case P.Stamp:
        return id('stamp' + C.real);
      case P.Climb:
      case P.Signal:
        return id('hebel' + C.lever);
    }
    return null;
  }
  protected pack(): Record<string, number> {
    return {
      ver: 2,
      wrong: this.wrong,
      checks: this.checks,
      pass: this.pass ? 1 : 0,
      a: this.passes[0],
      b: this.passes[1],
      c: this.passes[2],
      d: this.passes[3],
    };
  }
  /** 0.13: Karte, Tafel, Dienstplan, Stempel, Heimweg. Kofferanhaenger und Signal gab es noch nicht. */
  protected upgrade(s: MissionSave): MissionSave {
    if (s.v.ver === 2) return s;
    return {
      step: [P.Ticket, P.Board, P.Tag, P.Stamp, P.Home][s.step] ?? P.Home,
      v: { ver: 2, wrong: s.v.wrong ?? 0, pass: s.v.pass ?? 0 },
    };
  }
  protected unpack(v: Record<string, number>): void {
    if (this.phase === P.Signal) this.phase = P.Climb;
    this.wrong = v.wrong ?? 0;
    this.checks = v.checks ?? 0;
    this.pass = v.pass === 1 && this.phase >= P.Climb;
    ['a', 'b', 'c', 'd'].forEach((k, i) => (this.passes[i] = v[k] ?? 0));
    this.part('ticket').on = this.phase < P.Board;
    if (this.phase >= P.Tag) this.plan(true);
    if (this.phase >= P.Roster) {
      this.tag(true);
      this.part('flap').text = this.rows(true);
      this.call = this.m.time + 12;
      this.shift(this.phase >= P.Home ? FAR : 0);
    }
    if (this.phase >= P.Stamp) this.roster(true);
    if (this.phase >= P.Climb) {
      this.stamped(true);
      this.part('ready' + this.cfg.real).tint = [0.3, 1, 0.4];
    } else if (this.phase >= P.Board) this.ticket(true);
    if (this.phase >= P.Home) {
      this.part('H' + this.cfg.lever).v = 1;
      this.open(true);
    }
  }
}
