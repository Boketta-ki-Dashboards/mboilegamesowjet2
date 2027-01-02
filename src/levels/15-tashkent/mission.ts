import { SHOT } from '../../gameplay/film';
import { clamp, rng, smooth } from '../../engine/math';
import { L3, Mission, type Mark, type MissionHost, type MissionSave, type Next, type Paper, type Prompt } from '../../gameplay/mission';
import type { Civilian } from '../../gameplay/civilians';
import type { NightDef, Variant } from '../../gameplay/night';
import type { RuleSign } from '../../gameplay/rules';
import { SHAPES, type Shape } from '../../ui/shapes';
import type { DeviceDef } from '../../world/builder';

/** Warnzeit zwischen den Stockschlaegen und dem geschlossenen Gitter */
export const WARN = 4.6;
/** Ruhe zwischen zwei Gittern */
const PAUSE = 26;
type Gate = { id: number; x: number; z: number; v: number; shut: boolean };
export const enum P {
  Trader,
  Dye,
  Model,
  Row,
  Seal,
  Swap,
  Wheel,
  Home,
}
const STAGE = [0, 1, 2, 4, 6, 7, 8, 9];
/** Gitter der Marktfronten: 0 bis 3 im Sueden, 4 bis 7 im Norden, je Zeile eines */
export const SHUTTERS = 8;
export interface Setup {
  /** Muster des Stoffstreifens */ want: Shape;
  /** Muster der vier Bahnen im Faerberhof und die Kerben ihrer Borten */ cloths: Shape[];
  notch: number[];
  /** Kerben der vier Marktzeilen */ rows: number[];
  row: number;
  /** Gitter, das nach dem Griff als erstes faellt */ first: number;
  /** Siegel am Paket, Reihenfolge auf der Tafel, Ausgabe 0 bis 2 */ seal: Shape;
  board: Shape[];
  window: number;
}
export function setup(seed: number): Setup {
  const r = rng((seed ^ 0x15a7c3) >>> 0),
    pick = (n: number): number => Math.min(n - 1, Math.floor(r() * n)),
    mix = <T>(v: readonly T[]): T[] => {
      const q = [...v];
      for (let i = q.length - 1; i > 0; i--) {
        const j = pick(i + 1);
        [q[i], q[j]] = [q[j], q[i]];
      }
      return q;
    },
    cloths = mix(SHAPES),
    notch = mix([1, 2, 3, 4]),
    k = pick(4),
    rows = mix([1, 2, 3, 4]),
    row = rows.indexOf(notch[k]),
    board = mix(SHAPES).slice(0, 3),
    // Drei feste Varianten der Ausgabe; das erste Gitter faellt nie vor der eigenen Zeile
    window = seed % 3;
  return {
    want: cloths[k],
    cloths,
    notch,
    rows,
    row,
    first: ((row + 1 + pick(3)) % 4) + (seed % 2 ? 4 : 0),
    seal: board[window],
    board,
    window,
  };
}
const bars = (n: number): string => '| '.repeat(n).trim();
export class Tashkent extends Mission {
  readonly cfg: Setup;
  readonly grids: Gate[];
  /** Die beiden Osttore: 0 hell und kurz, 1 gedeckt */ private east: { id: number; v: number; open: boolean }[] = [];
  private pick = -1;
  private next_ = 34;
  private falling: { g: Gate; t: number } | null = null;
  /** Gitter, das er als Naechstes herunterziehen will */ private aimed = -1;
  private wrong = 0;
  private closed = 0;
  /** Wie oft ein Gitter wegen einer Person oder fehlendem Weg offen blieb (Pruefwert) */ spared = 0;
  constructor(m: MissionHost, n: NightDef, v: Variant, seed: number) {
    super(m, n, v, seed);
    const C = (this.cfg = setup(seed)),
      G = m.level.b.doors.filter((q) => q.locked === 'gate');
    this.grids = G.slice(0, SHUTTERS).map((q) => ({ id: q.id, x: q.x, z: q.z, v: 0, shut: false }));
    this.east = G.slice(SHUTTERS).map((q) => ({ id: q.id, v: 0, open: true }));
    this.grids.forEach((g, i) => {
      const d = m.level.b.doors[g.id];
      this.parts.push({
        id: 'grid' + i,
        kind: 'shutter',
        x: d.x,
        y: d.y,
        z: d.z,
        yaw: d.yaw,
        v: 0,
        on: true,
        w: d.w,
        h: 2.9,
        tint: [0.42, 0.44, 0.44],
      });
    });
    this.east.forEach((g, i) => {
      const d = m.level.b.doors[g.id];
      this.parts.push({
        id: 'ost' + i,
        kind: 'shutter',
        x: d.x,
        y: d.y,
        z: d.z,
        yaw: d.yaw,
        v: 0,
        on: true,
        w: d.w,
        h: 2.9,
        tint: i ? [0.3, 0.36, 0.42] : [0.5, 0.44, 0.3],
      });
      const h = this.dev(i ? 'radB' : 'radA');
      this.parts.push({ id: 'rad' + i, kind: 'wheel', x: h.x, y: h.y, z: h.z, yaw: h.yaw, v: 0, on: true, w: 0.42 });
    });
    const panel = (id: string, dev: string, w: number, h: number, text: string[], up = 0, back = 0.02): void => {
      const d = this.dev(dev);
      this.parts.push({
        id,
        kind: 'panel',
        x: d.x - Math.sin(d.yaw) * back,
        y: d.y + up,
        z: d.z - Math.cos(d.yaw) * back,
        yaw: d.yaw,
        v: 0,
        on: true,
        w,
        h,
        text,
      });
    };
    for (let i = 0; i < 4; i++) {
      const d = this.dev('row' + i),
        e = this.dev('borte' + i);
      this.parts.push(
        { id: 'pack' + i, kind: 'parcel', x: d.x, y: d.y - 0.26, z: d.z - 0.32, yaw: 0.1 * i, v: 0, on: true, text: [C.want] },
        { id: 'bahn' + i, kind: 'cloth', x: e.x, y: e.y + 0.2, z: e.z - 0.12, yaw: 0, v: 0, on: true, w: 1.5, h: 1.6, text: [C.cloths[i]] },
      );
      panel('kerbe' + i, 'borte' + i, 0.8, 0.42, ['#' + bars(C.notch[i])], -0.78, 0.08);
    }
    const no = [1, 2, 3, 4];
    panel(
      'plan',
      'modell',
      1.7,
      1.25,
      [
        'БОЗОР',
        '|РЯД|' + no.join('|'),
        '|КЕРТ|' + C.rows.map((q) => bars(q).replace(/ /g, '').replace(/\|/g, 'I')).join('|'),
        '|ШИМ|' + no.map((_, i) => (C.first === i + 4 ? '!×' : '·')).join('|'),
        '|ЖАН|' + no.map((_, i) => (C.first === i ? '!×' : '·')).join('|'),
      ],
      0.75,
      2.72,
    );
    panel('zunft', 'siegel', 1.7, 1.3, ['МУҲРЛАР', '|1|2|3', '^' + C.board.join()], 0.15, 0.03);
    const h = this.dev('trader');
    this.parts.push({
      id: 'strip',
      kind: 'cloth',
      x: h.x - 0.5,
      y: h.y + 0.1,
      z: h.z - 0.42,
      yaw: 0,
      v: 0,
      on: true,
      w: 0.9,
      h: 0.5,
      text: [C.want],
    });
    for (const g of [...this.grids, ...this.east]) m.gate(g.id, true);
  }
  get unit() {
    return this.phase <= P.Model
      ? L3('Muster', 'Pattern', 'Узор')
      : this.phase <= P.Swap
        ? L3('Paket', 'Parcel', 'Свёрток')
        : L3('Osttor', 'East gate', 'Ворота');
  }
  get count(): [number, number] {
    const p = this.phase;
    if (p <= P.Model) return [p, 3];
    if (p <= P.Swap) return [p - P.Row, 3];
    return [p === P.Home ? 1 : 0, 1];
  }
  get stage(): number {
    return STAGE[this.phase];
  }
  get task() {
    const C = this.cfg,
      k = C.notch[C.cloths.indexOf(C.want)];
    switch (this.phase) {
      case P.Trader:
        return L3(
          'Frag die Händlerin am Brunnen nach dem Paket.',
          'Ask the trader by the fountain about the parcel.',
          'Спроси торговку у фонтана о свёртке.',
        );
      case P.Dye:
        return L3(
          'Färberhof im Nordwesten, hinter der trockenen Rinne: Such die Bahn mit demselben Muster und zähl die Kerben an der Borte.',
          'Dyers’ yard in the northwest, beyond the dry channel: find the cloth with the same pattern and count the notches on its border.',
          'Красильня на северо-западе, за сухим арыком: найди полотно с тем же узором и сосчитай зарубки на кайме.',
        );
      case P.Model:
        return L3(
          `Marktkontor neben dem Säulengang: Das Modell zeigt, welche Zeile ${k} ${k === 1 ? 'Kerbe' : 'Kerben'} trägt und welches Gitter zuerst fällt.`,
          `Market office beside the colonnade: the model shows which aisle has ${k} ${k === 1 ? 'notch' : 'notches'} and which shutter falls first.`,
          `Контора у колоннады: на макете видно, у какого ряда зарубок ${k} и какая решётка упадёт первой.`,
        );
      case P.Row:
        return L3(
          `Zeile ${C.row + 1} im Basar: Hol das Paket. Danach fällt ein Gitter.`,
          `Aisle ${C.row + 1} in the bazaar: get the parcel. Then a shutter will fall.`,
          `Ряд ${C.row + 1} на базаре: возьми свёрток. Потом упадёт решётка.`,
        );
      case P.Seal:
        return L3(
          'Teestube im Norden: Die Siegeltafel verrät, zu welcher Ausgabe das Zeichen am Paket gehört.',
          'Teahouse in the north: the seal board tells which hatch the mark on the parcel belongs to.',
          'Чайхана на севере: по доске печатей узнай, к какому окну относится знак на свёртке.',
        );
      case P.Swap:
        return L3(
          `Brothof nebenan, Ausgabe ${C.window + 1}: Tausch das Paket gegen den Fahrschein.`,
          `Bread yard next door, hatch ${C.window + 1}: trade the parcel for the ticket.`,
          `Хлебный двор рядом, окно ${C.window + 1}: обменяй свёрток на билет.`,
        );
      case P.Wheel:
        return L3(
          'Handrad an der Ostmauer des Brothofs: links das helle, kurze Tor, rechts der gedeckte Umweg. Nur eines bleibt offen.',
          'Hand wheels on the east wall of the bread yard: left the short bright gate, right the covered detour. Only one stays open.',
          'Колесо на восточной стене хлебного двора: слева короткие светлые ворота, справа крытый обход. Открытым останется одно.',
        );
    }
    return L3('Zum letzten Trolleybus!', 'To the last trolleybus!', 'К последнему троллейбусу!');
  }
  get marks(): Mark[] {
    switch (this.phase) {
      case P.Trader:
        return [this.mark('trader')];
      case P.Dye:
        return [this.mark('borte1')];
      case P.Model:
        return [this.mark('modell')];
      case P.Row:
        return [this.mark('row' + this.cfg.row)];
      case P.Seal:
        return [this.mark('siegel')];
      case P.Swap:
        return [this.mark('bote' + this.cfg.window)];
      case P.Wheel:
        return [this.mark('radA'), this.mark('radB')];
    }
    return [];
  }
  beat(): [number, number][] | null {
    switch (this.phase) {
      case P.Dye:
        return [
          [-29, -12],
          [-24, -44],
          [0, 21],
          [-8, -38],
        ];
      case P.Model:
        return [
          [28, 20],
          [0, 24],
          [18, 8],
          [30, 2],
        ];
      case P.Seal:
      case P.Swap:
        return [
          [-8, -44],
          [9, -50],
          [24, -48],
          [-24, -50],
        ];
      case P.Wheel:
      case P.Home:
        return [
          [36, -30],
          [24, -46],
          [29, -4],
          [42, 2],
        ];
    }
    return null;
  }
  prompt(d: DeviceDef): Prompt | null {
    const n = d.name,
      p = this.phase;
    if (n === 'trader')
      return p === P.Trader ? { text: L3('Stoffstreifen nehmen', 'Take the cloth strip', 'Взять лоскут'), ok: true } : null;
    if (n.startsWith('borte'))
      return p === P.Dye
        ? { text: L3('Kerben dieser Borte abnehmen', 'Take down the notches of this border', 'Снять зарубки с этой каймы'), ok: true }
        : p < P.Dye
          ? {
              text: L3('Vier Muster. Welches ist gesucht?', 'Four patterns. Which one is wanted?', 'Четыре узора. Какой нужен?'),
              ok: false,
            }
          : null;
    if (n === 'modell')
      return p === P.Model
        ? { text: L3('Am Modell vergleichen', 'Compare on the model', 'Сверить с макетом'), ok: true }
        : p < P.Model
          ? { text: L3('Zeilen nach Kerben. Welche ist es?', 'Aisles by notches. Which one?', 'Ряды по зарубкам. Какой?'), ok: false }
          : null;
    if (n.startsWith('row'))
      return p === P.Row
        ? { text: L3('Paket nehmen', 'Take the parcel', 'Взять свёрток'), ok: true }
        : p < P.Row
          ? {
              text: L3(
                'Vier gleiche Pakete. Erst die Zeile kennen',
                'Four identical parcels. Find the aisle first',
                'Четыре одинаковых свёртка. Сначала узнай ряд',
              ),
              ok: false,
            }
          : null;
    if (n === 'siegel')
      return p === P.Seal
        ? { text: L3('Siegel vergleichen', 'Compare the seal', 'Сверить печать'), ok: true }
        : p < P.Seal
          ? {
              text: L3(
                'Siegel der Zünfte. Erst das Paket holen',
                'Seals of the guilds. Fetch the parcel first',
                'Печати цехов. Сначала свёрток',
              ),
              ok: false,
            }
          : null;
    if (n.startsWith('bote'))
      return p === P.Swap
        ? { text: L3('Paket gegen Fahrschein tauschen', 'Trade the parcel for a ticket', 'Обменять на билет'), ok: true }
        : p < P.Swap
          ? { text: L3('Für wen ist die Lieferung?', 'Who is the delivery for?', 'Для кого доставка?'), ok: false }
          : null;
    if (n === 'radA' || n === 'radB')
      return p === P.Wheel
        ? {
            text:
              n === 'radA'
                ? L3(
                    'Helles Tor festsetzen (kurz, Umweg zu)',
                    'Fix the bright gate (short, detour shut)',
                    'Закрепить светлые ворота (обход закроется)',
                  )
                : L3(
                    'Gedeckten Umweg festsetzen (helles Tor zu)',
                    'Fix the covered detour (bright gate shut)',
                    'Закрепить крытый обход (светлые закроются)',
                  ),
            ok: true,
          }
        : p < P.Wheel
          ? {
              text: L3('Ohne Fahrschein kommst du dort nicht weiter', 'No use without a ticket', 'Без билета там делать нечего'),
              ok: false,
            }
          : null;
    return null;
  }
  hold(d: DeviceDef): number {
    return d.name.startsWith('rad') ? 1.6 : 0;
  }
  protected act(d: DeviceDef): boolean {
    const n = d.name,
      i = Number(n.slice(-1)),
      C = this.cfg;
    if (n === 'trader') {
      this.part('strip').on = false;
      this.sfx('paper_wrap', d, 0.6);
      this.go(P.Dye);
      this.strip();
      return true;
    }
    if (n.startsWith('borte')) {
      if (C.cloths[i] !== C.want)
        return this.miss(
          d,
          13,
          L3(
            'Anderes Muster. Ein Farbeimer kippt um.',
            'Different pattern. A dye bucket tips over.',
            'Не тот узор. Опрокинулось ведро с краской.',
          ),
        );
      this.sfx('page_1', d, 0.8);
      this.go(P.Model);
      this.border();
      return true;
    }
    if (n === 'modell') {
      this.sfx('page_0', d, 0.8);
      this.go(P.Row);
      this.plan();
      return true;
    }
    if (n.startsWith('row')) {
      // Falsche Zeile: das Paket gehoert jemandem, Blechdosen fallen
      if (i !== C.row)
        return this.miss(
          d,
          15,
          L3(
            'Falsche Zeile. Blechdosen scheppern über den Boden.',
            'Wrong aisle. Tins clatter across the floor.',
            'Не тот ряд. По полу гремят банки.',
          ),
        );
      this.part('pack' + i).on = false;
      this.sfx('paper_wrap', d, 1);
      this.go(P.Seal);
      this.parcel();
      this.strike(this.grids[C.first]);
      return true;
    }
    if (n === 'siegel') {
      this.sfx('page_0', d, 0.8);
      this.go(P.Swap);
      this.seals();
      return true;
    }
    if (n.startsWith('bote')) {
      if (i !== C.window)
        return this.miss(
          d,
          13,
          L3('Falsche Ausgabe. Der Laden klappt laut zu.', 'Wrong hatch. The shutter bangs shut.', 'Не то окно. Ставня громко хлопает.'),
        );
      this.sfx('punch', d, 1);
      this.go(P.Wheel);
      this.pass();
      return true;
    }
    this.pick = n === 'radA' ? 0 : 1;
    this.part('rad' + this.pick).v += 1;
    this.sfx('gear_2', d, 1.1);
    this.m.noise(d.x, d.y - 1, d.z, 14);
    this.fix();
    this.go(P.Home);
    return true;
  }
  /** Eines der Osttore bleibt offen, das andere geht zu. */
  private fix(): void {
    this.east.forEach((g, i) => {
      g.open = i === this.pick;
      this.m.gate(g.id, g.open);
      const D = this.m.level.b.doors[g.id];
      this.sfx('shutter', { x: D.x, y: 2.4, z: D.z }, 1.2, i === this.pick ? 'gateOpen' : 'gateShut');
    });
  }
  private miss(d: DeviceDef, r: number, text: ReturnType<typeof L3>): true {
    this.wrong++;
    this.cool[d.id] = 10;
    this.sfx('bin_lid', d, 1.1, 'clank');
    this.m.noise(d.x, d.y - 1, d.z, r);
    this.tell(text, 5);
    return true;
  }
  private show(q: Paper, quiet: boolean): void {
    if (quiet) this.papers.push(q);
    else this.paper(q);
  }
  private strip(quiet = false): void {
    const w = this.cfg.want;
    this.show(
      {
        id: 'strip',
        kind: 'cloth',
        title: L3('Stoffstreifen', 'Cloth strip', 'Лоскут'),
        rows: ['^' + [w, w, w].join(), '^' + [w, w, w].join()],
        note: L3(
          'Achte auf die Form. Dieselbe hängt im Färberhof.',
          'Look at the shape. The same one hangs in the dyers’ yard.',
          'Смотри на форму. Такая же висит в красильне.',
        ),
      },
      quiet,
    );
  }
  private border(quiet = false): void {
    const { want, cloths, notch } = this.cfg,
      k = notch[cloths.indexOf(want)];
    this.show(
      {
        id: 'strip',
        kind: 'cloth',
        title: L3('Borte', 'Border', 'Кайма'),
        rows: ['^' + [want, want, want].join(), '#' + bars(k)],
        note: L3(
          `Kerben: ${k}. Das Modell im Marktkontor kennt die Zeile dazu.`,
          `Notches: ${k}. The model in the market office knows the aisle.`,
          `Зарубок: ${k}. Ряд покажет макет в конторе.`,
        ),
      },
      quiet,
    );
  }
  private plan(quiet = false): void {
    const { row, first } = this.cfg,
      N = first >= 4;
    this.show(
      {
        id: 'plan',
        kind: 'plan',
        title: L3('Marktmodell', 'Market model', 'Макет базара'),
        rows: [`#РЯД ${row + 1}`, `!${N ? '↑' : '↓'} ${(first % 4) + 1} ×`],
        note: L3(
          `Zeile ${row + 1}. Zuerst fällt das ${N ? 'nördliche' : 'südliche'} Gitter vor Zeile ${(first % 4) + 1}.`,
          `Aisle ${row + 1}. The ${N ? 'northern' : 'southern'} shutter at aisle ${(first % 4) + 1} falls first.`,
          `Ряд ${row + 1}. Первой упадёт ${N ? 'северная' : 'южная'} решётка у ряда ${(first % 4) + 1}.`,
        ),
      },
      quiet,
    );
  }
  private parcel(quiet = false): void {
    this.show(
      {
        id: 'parcel',
        kind: 'cargo',
        title: L3('Siegel am Paket', 'Seal on the parcel', 'Печать на свёртке'),
        rows: ['^' + this.cfg.seal],
        note: L3(
          'Wem gehört das Zeichen? In der Teestube hängt eine Tafel.',
          'Whose mark is it? There is a board in the teahouse.',
          'Чей это знак? В чайхане висит доска.',
        ),
      },
      quiet,
    );
  }
  private seals(quiet = false): void {
    const { seal, window: w } = this.cfg;
    this.show(
      {
        id: 'parcel',
        kind: 'cargo',
        title: L3('Siegel am Paket', 'Seal on the parcel', 'Печать на свёртке'),
        rows: ['^' + seal, '#ОКНО ' + (w + 1)],
        note: L3(`Ausgabe ${w + 1} im Brothof.`, `Hatch ${w + 1} in the bread yard.`, `Окно ${w + 1} на хлебном дворе.`),
      },
      quiet,
    );
  }
  private pass(quiet = false): void {
    this.show(
      {
        id: 'pass',
        kind: 'ticket',
        title: L3('Fahrschein', 'Ticket', 'Билет'),
        rows: [' ТОШКЕНТ', '#4', '!ПОСЛЕДНИЙ РЕЙС'],
        note: L3('Trolleybus 4, letzte Fahrt.', 'Trolleybus 4, last run.', 'Троллейбус 4, последний рейс.'),
      },
      quiet,
    );
  }
  /** Zwei Schlaege, dann laeuft das Gitter: auch wenn er gerade nicht daneben steht, hoert man den Stock. */
  private strike(g: Gate): void {
    if (this.falling || g.shut || !this.safe(g)) return;
    this.falling = { g, t: 0 };
    this.sfx('knock', { x: g.x, y: 1.4, z: g.z }, 1.7, 'stick');
    this.sfx('shutter', { x: g.x, y: 2.4, z: g.z }, 1.2);
    this.learn();
  }
  // ------------------------------------------------ Rollgitter
  shut(door: number): boolean {
    const g = this.grids.find((q) => q.id === door);
    if (!g) return this.east.some((q) => q.id === door && !q.open);
    return g.shut || this.falling?.g === g;
  }
  /**
   * Bleibt alles erreichbar, wenn dieses Gitter zugeht? Flutfuellung ab dem Spieler ueber das wirkliche Wegenetz: Mischa,
   * Paket, Tauschstelle, Aufseher und Ausgang muessen darin liegen. Personen unter dem Gitter verbieten es sofort.
   */
  safe(g: Gate): boolean {
    const L = this.m.level,
      N = L.nav,
      p = this.m.player,
      all = [p, this.m.friend, ...this.m.foes.filter((e) => e.visible), ...this.m.civ.list],
      d = L.b.doors[g.id];
    if (all.some((q) => Math.abs(q.y - d.y) < 2 && Math.hypot(q.x - g.x, q.z - g.z) < d.w / 2 + 0.9)) return false;
    const shut = (n: number): boolean => N.door[n] >= 0 && (N.door[n] === g.id || this.shut(N.door[n])),
      s = N.nearest(p.x, p.y, p.z, 2.5);
    if (s < 0) return false;
    const seen = new Uint8Array(N.size),
      q = [s];
    seen[s] = 1;
    for (let i = 0; i < q.length; i++)
      for (let k = 0; k < 8; k++) {
        const m = N.link[q[i] * 8 + k];
        if (m >= 0 && !seen[m] && !shut(m)) {
          seen[m] = 1;
          q.push(m);
        }
      }
    const need: { x: number; y: number; z: number }[] = [
      this.m.friend,
      ...this.m.foes.filter((e) => e.visible),
      ...(this.phase <= P.Row ? [0, 1, 2, 3].map((i) => this.stand('row' + i)) : []),
      ...(this.phase === P.Trader ? [this.stand('trader')] : []),
      ...['modell', 'siegel', 'borte0', 'bote0', 'bote2', 'radA'].map((q) => this.stand(q)),
      L.b.exit,
    ];
    return need.every((t) => {
      const n = N.nearest(t.x, t.y, t.z, 3);
      return n < 0 || seen[n] === 1;
    });
  }
  private stand(name: string): { x: number; y: number; z: number } {
    const d = this.dev(name);
    return {
      x: d.x + Math.sin(d.yaw) * 1.1,
      y: this.m.level.b.col.ground(d.x + Math.sin(d.yaw) * 1.1, d.z + Math.cos(d.yaw) * 1.1, d.y).y,
      z: d.z + Math.cos(d.yaw) * 1.1,
    };
  }
  update(dt: number): void {
    super.update(dt);
    const { enemy: E, time } = this.m;
    if (!this.host && time > 0.05) {
      // Die Haendlerin steht hinter ihrem Tisch; nach dem Gespraech bleibt sie bei ihren Stoffen
      const d = this.dev('trader'),
        y = this.m.level.b.baseH(d.x, d.z);
      this.host = this.m.civ.actor('woman', { x: d.x - 0.5, y, z: d.z - 1.35 });
      Object.assign(this.host, { yaw: 0, t: 1e6 });
    }
    this.east.forEach((g, i) => {
      g.v = clamp(g.v + (g.open ? -1 : 1) * dt * 0.5, 0, 1);
      this.part('ost' + i).v = g.v * 0.97;
    });
    for (const [i, g] of this.grids.entries()) this.part('grid' + i).v = g.v;
    if (this.falling) {
      const F = this.falling;
      F.t += dt;
      // Zwei Schlaege mit dem Stock, dann laeuft das Gitter herunter
      F.g.v = smooth(1.5, WARN, F.t) * 0.96;
      if (F.t < WARN) return;
      if (!this.safe(F.g)) {
        // Jemand steht darunter oder der Weg waere zu: es faehrt wieder hoch und bleibt offen
        this.spared++;
        F.g.v = 0;
        this.falling = null;
        this.next_ = time + 9;
        this.sfx('shutter', { x: F.g.x, y: 2, z: F.g.z }, 0.7);
        return;
      }
      F.g.v = 1;
      F.g.shut = true;
      this.m.gate(F.g.id, false);
      this.closed++;
      this.falling = null;
      this.next_ = time + PAUSE - this.closed * 2;
      this.aimed = -1;
      return;
    }
    if (this.stage < 1 || time < this.next_ || this.phase >= P.Home || !E.visible) return;
    if (this.aimed < 0) {
      // Naechstes offenes Gitter in seiner Naehe, das niemanden einsperrt
      const L = this.grids.map((g, i) => ({ g, i })).filter((q) => !q.g.shut && this.safe(q.g));
      if (!L.length) {
        this.next_ = time + 12;
        return;
      }
      L.sort((a, b) => Math.hypot(a.g.x - E.x, a.g.z - E.z) - Math.hypot(b.g.x - E.x, b.g.z - E.z));
      this.aimed = L[0].i;
      return;
    }
    const g = this.grids[this.aimed];
    if (E.state === 'PATROL' || E.state === 'WATCH' || E.state === 'FOLLOW') {
      if (Math.hypot(E.x - g.x, E.z - g.z) > 4.2) {
        if (E.state !== 'FOLLOW' || E.lead === 'radio') {
          if (time > this.walkT) {
            this.walkT = time + 5;
            E.tell('radio', g.x, this.m.level.b.baseH(g.x, g.z) + 0.2, g.z);
          }
        }
        // Kommt er nicht hin, versucht er es spaeter an einem anderen Gitter
        if (time > this.next_ + 30) {
          this.aimed = -1;
          this.next_ = time + 6;
        }
        return;
      }
      if (!this.safe(g)) {
        this.spared++;
        this.aimed = -1;
        this.next_ = time + 7;
        return;
      }
      this.falling = { g, t: 0 };
      E.point(g.x, g.z, 2.4);
      this.sfx('knock', { x: E.x, y: E.y + 1, z: E.z }, 1.5, 'stick');
      this.sfx('shutter', { x: g.x, y: 2.4, z: g.z }, 1.2);
      this.learn();
    }
  }
  private host: Civilian | null = null;
  private walkT = 0;
  sign(): RuleSign | null {
    return this.falling ? { key: 'rule.shutter', v: 1 - this.falling.t / WARN, good: false } : null;
  }
  /** Schlussbild: alle Gitter unten, dann hebt sich im geschlossenen Markt ein einziges. */
  epilogue(t: number): void {
    this.grids.forEach((_, i) => (this.part('grid' + i).v = i === 3 ? 1 - smooth(SHOT.rise + 3, SHOT.rise + 5.6, t) * 0.8 : 1));
  }
  fact(name: string): boolean {
    if (name === 'closing') return !!this.falling || (this.aimed >= 0 && this.closed < this.grids.length);
    return name === 'awning';
  }
  /** Zeile fuer die Ergebnisakte */
  result() {
    if (this.pick >= 0 && !this.wrong)
      return this.pick
        ? L3('Gedeckten Umweg gewählt, kein Fehlgriff', 'Took the covered detour, no wrong pick', 'Крытый обход, ни одной ошибки')
        : L3('Helles Tor gewählt, kein Fehlgriff', 'Took the bright gate, no wrong pick', 'Светлые ворота, ни одной ошибки');
    return L3(
      `Gitter gefallen: ${this.closed}, Fehlgriffe: ${this.wrong}`,
      `Shutters fallen: ${this.closed}, wrong picks: ${this.wrong}`,
      `Решёток упало: ${this.closed}, ошибок: ${this.wrong}`,
    );
  }
  next(): Next {
    const id = (n: string): Next => ({ device: this.dev(n).id }),
      C = this.cfg;
    switch (this.phase) {
      case P.Trader:
        return id('trader');
      case P.Dye:
        return id('borte' + C.cloths.indexOf(C.want));
      case P.Model:
        return id('modell');
      case P.Row:
        return id('row' + C.row);
      case P.Seal:
        return id('siegel');
      case P.Swap:
        return id('bote' + C.window);
      case P.Wheel:
        return id((this.m.seed >> 1) % 2 ? 'radA' : 'radB');
    }
    return null;
  }
  protected pack(): Record<string, number> {
    return {
      ver: 2,
      wrong: this.wrong,
      pick: this.pick,
      shut: this.grids.reduce((a, g, i) => a | (g.shut ? 1 << i : 0), 0),
    };
  }
  /** 0.13: Streifen, Zeile, Tausch, Osttor. Wer das Paket schon hatte, sucht jetzt den Empfaenger. */
  protected upgrade(s: MissionSave): MissionSave {
    if (s.v.ver === 2) return s;
    return {
      step: [P.Trader, P.Dye, P.Seal, P.Seal, P.Home][s.step] ?? P.Home,
      v: { ver: 2, wrong: s.v.wrong ?? 0, shut: s.v.shut ?? 0, pick: s.step >= 4 ? 0 : -1 },
    };
  }
  protected unpack(v: Record<string, number>): void {
    this.wrong = v.wrong ?? 0;
    this.pick = v.pick ?? -1;
    if (this.phase >= P.Home && this.pick < 0) this.pick = 0;
    this.grids.forEach((g, i) => {
      g.shut = !!((v.shut ?? 0) & (1 << i));
      g.v = g.shut ? 1 : 0;
      this.m.gate(g.id, !g.shut);
      if (g.shut) this.closed++;
    });
    if (this.phase >= P.Home)
      this.east.forEach((g, i) => {
        g.open = i === this.pick;
        g.v = g.open ? 0 : 1;
        this.m.gate(g.id, g.open);
      });
    this.part('strip').on = this.phase < P.Dye;
    if (this.phase === P.Dye) this.strip(true);
    if (this.phase >= P.Model) this.border(true);
    if (this.phase >= P.Row) this.plan(true);
    if (this.phase >= P.Seal) this.part('pack' + this.cfg.row).on = false;
    if (this.phase === P.Seal) this.parcel(true);
    if (this.phase >= P.Swap) this.seals(true);
    if (this.phase >= P.Wheel) this.pass(true);
  }
}
