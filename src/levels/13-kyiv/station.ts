import { rng, type Rng } from '../../engine/math';
import type { Live } from '../../gameplay/everyday';
import { L3, type MissionHost, type Part } from '../../gameplay/mission';
import type { Do, Role, Scene16 } from '../../story/everyday';
import type { L10n } from '../types';
import { BENCHES, CLOCKS, EXPRESS } from './decor';

/**
 * Betrieb des Kiewer Bahnhofs (Nachtrag 0.15, Abschnitt 1). Sieben Zustaende loesen einander ab. Jeder bewegt andere Menschen,
 * und jeder aendert, was der Spieler tun kann: Deckung in der Menge, Laerm eines Zugs, besetzte Sperren, leere Bahnsteige.
 */
export const OPS = ['nacht', 'zug', 'umstieg', 'verspaetung', 'kontrolle', 'stille', 'leer'] as const;
export type Op = (typeof OPS)[number];
/** Dauer in Sekunden, von bis */
export const OP_TIME: Record<Op, readonly [number, number]> = {
  nacht: [26, 38],
  zug: [13, 13],
  umstieg: [30, 36],
  verspaetung: [42, 56],
  kontrolle: [44, 58],
  stille: [13, 17],
  leer: [36, 48],
};
/** Wirkung auf Hoeren, Sehen und Geister; die Menge deckt zusaetzlich, siehe cover() */
export const OP_FX: Record<Op, { noise: number; ghost: number; lamps: number }> = {
  nacht: { noise: 1, ghost: 1, lamps: 1 },
  zug: { noise: 0.35, ghost: 1, lamps: 1 },
  umstieg: { noise: 0.55, ghost: 1, lamps: 1 },
  verspaetung: { noise: 0.8, ghost: 1, lamps: 1 },
  kontrolle: { noise: 1, ghost: 1.3, lamps: 1.15 },
  stille: { noise: 1.6, ghost: 0.5, lamps: 0.55 },
  leer: { noise: 1.15, ghost: 0.6, lamps: 0.5 },
};
/** Eingaenge fuer Menschen, die erst kommen: Vorplatz, Unterfuehrung, Westende, Diensttreppe, Bruecke */
const FROM = [
  [0, 27],
  [-36, 27],
  [-25, 5],
  [38, 9.6],
  [25, 4.6],
  [-26, -14.4],
  [44, -13],
] as const;
const sit = (i: number, dx = 0): Do => {
    const [x, z, y] = BENCHES[i];
    return ['sit', 26, { at: [x + dx, z], f: [x + dx + Math.sin(y) * 3, z + Math.cos(y) * 3] }];
  },
  G = (id: string, name: L10n, cast: Role[], o: Partial<Scene16> = {}): Scene16 => ({ id, city: 13, at: [0, 0, 0], name, cast, ...o });
/** Gruppen des Bahnhofs; Lagen in Weltkoordinaten */
const GROUPS = {
  schalter: G('schalter', L3('Schlange an Kasse 1', 'Queue at ticket window 1', 'Очередь в кассу 1'), [
    {
      k: 'woman',
      p: [-10.4, 16.9],
      do: [
        ['argue', 5, { f: [-12, 16.9] }],
        ['wait', 9, { f: [-12, 16.9] }],
      ],
    },
    {
      k: 'man',
      p: [-9.4, 17],
      do: [
        ['wait', 12, { f: [-12, 16.9] }],
        ['look', 4, { f: [-11.5, 13.4] }],
      ],
    },
    {
      k: 'clerk',
      p: [-8.4, 17.2],
      do: [
        ['read', 15, { f: [-12, 16.9] }],
        ['look', 3, { f: [-11.5, 13.4] }],
      ],
    },
  ]),
  familie: G('familie', L3('Eine Familie wartet auf den Morgenzug', 'A family waits for the morning train', 'Семья ждёт утренний поезд'), [
    { k: 'woman', p: [4.1, 18.1], do: [['sit', 34, { at: [4.05, 17.34], f: [4.05, 20], up: 0.17 }]] },
    {
      k: 'man',
      p: [5.6, 20.4],
      do: [
        ['read', 13, { f: [3.6, 18] }],
        ['argue', 5, { f: [4, 17.4] }],
        ['look', 4, { f: [-11.5, 13.4] }],
      ],
    },
  ]),
  putzfrau: G('putzfrau', L3('Die Halle wird gefegt', 'The hall is being swept', 'Зал подметают'), [
    {
      k: 'janitor',
      p: [6, 11.6],
      do: [
        ['sweep', 9, { tool: 'broom', f: [6, 10] }],
        ['go', 2.6, 13],
        ['sweep', 10, { tool: 'broom', f: [2.6, 11] }],
        ['go', -4, 12],
        ['sweep', 8, { tool: 'broom', f: [-4, 10] }],
        ['go', 6, 11.6],
      ],
    },
  ]),
  traeger: G('traeger', L3('Der Gepäckträger fährt Koffer aus', 'The porter wheels out the luggage', 'Носильщик везёт багаж'), [
    {
      k: 'worker',
      p: [17, 6.4],
      do: [
        ['go', 9, 6.2, 'barrow'],
        ['lift', 3, { tool: 'barrow', f: [9, 8] }],
        ['go', -15, 6.8, 'barrow'],
        ['lift', 4, { f: [-16.4, 6.1] }],
        ['go', 17, 6.4, 'barrow'],
        ['smoke', 6, { f: [17, 2] }],
      ],
    },
  ]),
  gleis1: G('gleis1', L3('Zwei auf Bahnsteig 1', 'Two on platform 1', 'Двое на первой платформе'), [
    { k: 'man', p: [-13.6, 6.4], do: [sit(0, 0.4), ['smoke', 9, { f: [-13, 2] }]] },
    {
      k: 'woman',
      p: [-10.4, 4.4],
      do: [
        ['wait', 11, { f: [-10, 0] }],
        ['look', 5, { f: [-30, 0] }],
      ],
    },
  ]),
  insel: G('insel', L3('Reisende auf der Insel', 'Travellers on the island platform', 'Пассажиры на островной платформе'), [
    { k: 'worker', p: [-6, -12.2], do: [sit(2, 0.4), ['smoke', 8, { f: [-4, -20] }]] },
    {
      k: 'woman',
      p: [1, -16.6],
      do: [
        ['wait', 12, { f: [1, -21] }],
        ['look', 5, { f: [-30, -21] }],
      ],
    },
    {
      k: 'man',
      p: [9, -16.2],
      do: [
        ['read', 14, { f: [9, -21] }],
        ['wait', 6, { f: [9, -21] }],
      ],
    },
  ]),
  winken: G('winken', L3('Jemand winkt dem Nachtzug', 'Someone waves at the night train', 'Кто-то машет ночному поезду'), [
    {
      k: 'woman',
      p: [4.6, -17.4],
      do: [
        ['wave', 7, { f: [4.6, -22] }],
        ['look', 4, { f: [-20, -21] }],
      ],
    },
    {
      k: 'clerk',
      p: [14, -17],
      do: [
        ['write', 8, { f: [14, -21], tool: 'board' }],
        ['wave', 3, { f: [27, -21] }],
      ],
    },
  ]),
  gedraenge: G('gedraenge', L3('Gedränge vor den Schaltern', 'A crush at the ticket windows', 'Давка у касс'), [
    {
      k: 'woman',
      p: [-10.4, 16.9],
      do: [
        ['argue', 9, { f: [-12, 16.9] }],
        ['wait', 4, { f: [-12, 16.9] }],
      ],
    },
    {
      k: 'man',
      p: [-10.3, 21.4],
      do: [
        ['argue', 7, { f: [-12, 21.6] }],
        ['knock', 3, { f: [-12, 21.6] }],
      ],
    },
    {
      k: 'worker',
      p: [-9.2, 17.8],
      do: [
        ['argue', 6, { f: [-10.4, 16.9] }],
        ['listen', 6, { f: [-12, 17] }],
      ],
    },
    {
      k: 'man',
      p: [-8.6, 16.3],
      do: [
        ['look', 7, { f: [-11.5, 13.4] }],
        ['argue', 4, { f: [-9.2, 17.8] }],
      ],
    },
    {
      k: 'clerk',
      p: [-8.8, 20.4],
      do: [
        ['wait', 9, { f: [-12, 21] }],
        ['argue', 5, { f: [-10.3, 21.4] }],
      ],
    },
    {
      k: 'woman',
      p: [-7.4, 18.4],
      do: [
        ['wait', 12, { f: [-11, 17] }],
        ['look', 4, { f: [-11.5, 13.4] }],
      ],
    },
  ]),
  sperre: G(
    'sperre',
    L3('Ausweiskontrolle an der Hallensperre', 'Papers checked at the hall barrier', 'Проверка документов на выходе к поездам'),
    [
      {
        k: 'man',
        p: [0.4, 10.2],
        do: [
          ['hold', 9, { f: [1.4, 7.4] }],
          ['argue', 4, { f: [1.4, 7.4] }],
        ],
      },
      { k: 'woman', p: [0.2, 11.3], do: [['wait', 13, { f: [0.4, 8] }]] },
      {
        k: 'worker',
        p: [0.5, 12.4],
        do: [
          ['smoke', 10, { f: [0.4, 8] }],
          ['look', 4, { f: [-11.5, 13.4] }],
        ],
      },
    ],
  ),
  allein: G('allein', L3('Ein Einziger wartet noch', 'Only one is still waiting', 'Ждёт только один'), [
    { k: 'man', p: [20.6, -14.4], do: [sit(3, -0.4)] },
  ]),
} satisfies Record<string, Scene16>;
type GroupId = keyof typeof GROUPS;
const SET: Record<Op, GroupId[]> = {
  nacht: ['schalter', 'familie', 'putzfrau', 'traeger', 'insel', 'gleis1'],
  zug: ['schalter', 'traeger', 'insel', 'winken', 'gleis1'],
  umstieg: ['schalter', 'traeger', 'insel', 'winken'],
  verspaetung: ['gedraenge', 'familie', 'putzfrau'],
  kontrolle: ['sperre', 'schalter', 'gleis1'],
  stille: [],
  leer: ['allein'],
};
/** Was der Bahnhof von der Aufgabe braucht */
export interface Desk {
  m: MissionHost;
  sfx(id: string, q: { x: number; y: number; z: number }, gain?: number, cue?: string): void;
  tell(text: L10n, dur?: number): void;
  part(id: string): Part;
  /** Zugnummer und wirkliches Gleis */ no(): string;
  real(): number;
  /** Schon so weit, dass das richtige Gleis nichts mehr verraet, was man nicht selbst finden koennte */ told(): boolean;
  /** Uebergang frei: kein Zug darf mehr einfahren */ done(): boolean;
}
export class Station {
  op: Op = 'nacht';
  t = 0;
  need = 24;
  readonly log: Op[] = [];
  private bag: Op[] = [];
  private r: Rng;
  private groups = new Map<GroupId | 'umsteiger', Live>();
  private begun = false;
  /** Nachtzug: 0 fort, 1 kommt, 2 steht, 3 faehrt ab */ train: 0 | 1 | 2 | 3 = 0;
  private x: number = EXPRESS.far;
  private tt = 0;
  private boarded = false;
  private guards = false;
  private clock = 0;
  private said = 0;
  constructor(
    private d: Desk,
    seed: number,
  ) {
    this.r = rng(seed ^ 0x51a7);
    this.need = 14 + this.r() * 8;
    // Beim Neustart steht kein Zug vom letzten Versuch mehr da
    d.m.level.b.col.boxes.find((q) => q.tag === 'express')!.on = false;
  }
  /** Teile, die missionview.ts zeichnet: drei Wagen, Lokomotive, zwei beidseitige Uhren */
  static parts(): Part[] {
    const P: Part[] = EXPRESS.x.map((x, i) => ({
      id: 'gast' + i,
      kind: 'coach',
      x,
      y: 0,
      z: EXPRESS.z,
      yaw: 0,
      v: 0,
      on: false,
      w: 14,
      text: ['КИЇВ — ЛЬВІВ', 'gast' + i],
    }));
    P.push({ id: 'lok', kind: 'coach', x: EXPRESS.loco, y: 0, z: EXPRESS.z, yaw: 0, v: 0, on: false, w: 11.6, text: ['ЧС4-076', 'lok'] });
    CLOCKS.forEach(([x, z, y], i) => {
      for (const s of [1, -1]) {
        const k = `${i}${s > 0 ? 'a' : 'b'}`,
          o = { x: x + s * 0.09, y, z, yaw: (s * Math.PI) / 2, v: 0, on: true };
        P.push(
          { ...o, id: 'uhr' + k, kind: 'dial', w: 0.8 },
          { ...o, id: 'umin' + k, kind: 'hand', x: x + s * 0.105, w: 0.03, h: 0.3 },
          { ...o, id: 'ustd' + k, kind: 'hand', x: x + s * 0.1, w: 0.04, h: 0.2 },
        );
      }
    });
    return P;
  }
  get fx(): (typeof OP_FX)[Op] {
    return OP_FX[this.op];
  }
  /** Steht oder faehrt der Zug, hoert man in seiner Naehe kaum Schritte. */
  noise(x: number, z: number): number {
    const roar = this.train === 1 || this.train === 3 ? 0.3 : this.train === 2 ? 0.7 : 1;
    return this.fx.noise * (Math.abs(z - EXPRESS.z) < 26 && Math.abs(x) < 46 ? roar : 1);
  }
  /** Deckung in der Menge: mindestens drei Menschen dicht um den Spieler, der nicht rennt und kein Licht macht. */
  cover(): boolean {
    const { m } = this.d,
      p = m.player;
    if (p.sprinting || m.lightOn || m.hidden >= 0) return false;
    let n = 0;
    for (const c of m.civ.list)
      if (c.role !== 'agent' && c.role !== 'shade' && Math.abs(c.y - p.y) < 1.5 && Math.hypot(c.x - p.x, c.z - p.z) < 3) n++;
    return n >= 3;
  }
  /** Runde des Kontrolleurs, solange der Betrieb sie bestimmt */
  beat(): [number, number][] | null {
    if (this.op === 'verspaetung')
      return [
        [-6, 14],
        [4, 12],
        [-8, 19],
        [0, 27],
      ];
    if (this.op === 'leer')
      return [
        [10, -14],
        [-14, -14],
        [-6, 5],
        [16, 5],
      ];
    return null;
  }
  /** Zeile der Tafel fuer den eigenen Zug */
  get late(): boolean {
    return this.op === 'verspaetung';
  }
  /** Steht der Nachtzug am Bahnsteig oder faehrt er gerade? */
  get moving(): { x: number; y: number; z: number } | null {
    return this.train === 1 || this.train === 3 ? { x: Math.max(-48, Math.min(48, 4.6 + this.x)), y: 2, z: EXPRESS.z } : null;
  }
  private next(): Op {
    if (this.op === 'zug') return 'umstieg';
    if (this.op !== 'nacht') return this.op === 'stille' ? 'leer' : 'nacht';
    if (!this.bag.length) {
      // Alle kommen dran, bevor sich etwas wiederholt
      const B: Op[] = ['zug', 'verspaetung', 'kontrolle', 'stille'];
      for (let i = B.length - 1; i > 0; i--) {
        const j = Math.floor(this.r() * (i + 1));
        [B[i], B[j]] = [B[j], B[i]];
      }
      if (B[0] === this.log.filter((q) => q !== 'nacht' && q !== 'umstieg' && q !== 'leer').at(-1)) B.push(B.shift()!);
      this.bag = B;
    }
    const n = this.bag.shift()!;
    // Solange der Uebergang gebraucht wird, faehrt kein Zug mehr ein
    return n === 'zug' && this.d.done() ? this.next() : n;
  }
  /** Zustand sofort setzen (Spieltest-Szenen, Tests) */
  set(op: Op): void {
    const { m } = this.d,
      E = m.life,
      [a, b] = OP_TIME[op];
    this.op = op;
    this.t = 0;
    this.need = a + this.r() * (b - a);
    this.log.push(op);
    E.still = op === 'stille';
    for (const i of [0, 1, 2]) this.d.part('gast' + i).v = op === 'stille' ? 1 : 0;
    if (op !== 'stille') {
      const want = new Set<GroupId | 'umsteiger'>(SET[op]);
      if (op === 'umstieg') want.add('umsteiger');
      for (const [k, L] of this.groups)
        if (!want.has(k) || !E.live.includes(L)) {
          if (E.live.includes(L)) E.end(L);
          this.groups.delete(k);
        }
      for (const k of SET[op])
        if (!this.groups.has(k)) {
          const L = E.place(GROUPS[k], FROM);
          if (L) this.groups.set(k, L);
        }
    }
    if (op === 'kontrolle') {
      m.guard([
        { x: 1.9, z: 7, yaw: 0.2 },
        { x: 26.4, z: 5.6, yaw: -1.4 },
      ]);
      this.guards = true;
    } else if (this.guards) {
      m.guard([]);
      this.guards = false;
    }
    if (op === 'zug') {
      this.train = 1;
      this.tt = 0;
      this.boarded = false;
    }
    this.announce(op);
  }
  private announce(op: Op): void {
    const { d } = this,
      q = d.m.level.b.spots.find((v) => v.kind === 'speaker') ?? { x: 0, y: 4, z: 5 },
      say = (de: string, en: string, ru: string): void => {
        d.sfx('gong', q, 0.7);
        d.sfx(`announce_${this.said++ % 2}`, q, 0.8);
        d.tell(L3(`[Durchsage] «${de}»`, `[Announcement] “${en}”`, `[Объявление] «${ru}»`), 6);
      };
    if (op === 'zug')
      say(
        'Der Nachtzug nach Lwiw fährt ein. Treten Sie von der Bahnsteigkante zurück.',
        'The night train to Lviv is arriving. Stand back from the platform edge.',
        'Прибывает ночной поезд на Львов. Отойдите от края платформы.',
      );
    else if (op === 'umstieg')
      say(
        'Nachtzug nach Lwiw, eine halbe Minute Aufenthalt. Bitte zusteigen.',
        'Night train to Lviv, stopping for half a minute. All aboard.',
        'Ночной поезд на Львов, стоянка полминуты. Занимайте места.',
      );
    else if (op === 'verspaetung') {
      // Beim Widerruf nennt der Lautsprecher ein einziges Mal das wirkliche Gleis
      if (d.told())
        say(
          `Zug ${d.no()} hat 45 Minuten Verspätung. Das Gleis bleibt ${d.real()}. Auskunft nur am Schalter.`,
          `Train ${d.no()} is 45 minutes late. The track remains ${d.real()}. Enquiries at the ticket window only.`,
          `Поезд ${d.no()} опаздывает на 45 минут. Путь прежний, ${d.real()}. Справки только в кассе.`,
        );
      else
        say(
          'Mehrere Züge haben Verspätung. Auskunft nur am Schalter.',
          'Several trains are delayed. Enquiries at the ticket window only.',
          'Несколько поездов опаздывают. Справки только в кассе.',
        );
      d.sfx('flap_board', d.part('flap'), 1, 'flap');
    } else if (op === 'kontrolle')
      say(
        'Ausweiskontrolle an der Hallensperre und an der Brücke. Halten Sie die Papiere bereit.',
        'Papers are being checked at the hall barrier and the footbridge. Have them ready.',
        'Проверка документов на выходе к поездам и у моста. Приготовьте паспорта.',
      );
    else if (op === 'stille') {
      d.sfx('crowd_stop', d.m.player, 0.8);
      d.tell(
        L3(
          'Der Bahnhof verstummt. Alle sehen dich an.',
          'The station falls silent. Everyone is looking at you.',
          'Вокзал замолкает. Все смотрят на тебя.',
        ),
        4.5,
      );
    } else if (op === 'leer')
      say(
        'Der Bahnhof ist geschlossen. Es befinden sich keine Reisenden mehr im Gebäude.',
        'The station is closed. There are no passengers left in the building.',
        'Вокзал закрыт. Пассажиров в здании больше нет.',
      );
  }
  private shift(x: number): void {
    this.x = x;
    const { d } = this;
    EXPRESS.x.forEach((q, i) => {
      const c = d.part('gast' + i);
      c.x = q + x;
      c.on = Math.abs(c.x) < 52 && this.train > 0;
      // In der Stille stehen alle Fahrgaeste am Fenster
      c.v = this.op === 'stille' ? 1 : 0;
    });
    const l = d.part('lok');
    l.x = EXPRESS.loco + x;
    l.on = Math.abs(l.x) < 51 && this.train > 0;
    d.m.level.b.col.boxes.find((q) => q.tag === 'express')!.on = this.train === 2;
  }
  private rail(dt: number): void {
    const { d } = this,
      { m } = d;
    if (!this.train) return;
    this.tt += dt;
    const p = m.player;
    if (this.train === 1) {
      const u = Math.min(1, this.tt / 11);
      this.shift(-EXPRESS.far * (1 - u) ** 2);
      if (u >= 1) {
        this.train = 2;
        this.tt = 0;
        this.shift(0);
        d.sfx('train_brake', { x: 6, y: 1, z: EXPRESS.z }, 1.1, 'brake');
        this.unload();
      }
    } else if (this.train === 2) {
      this.load();
      // Er bleibt stehen, bis die Umsteiger durch sind, aber nie laenger, als der Uebergang frei sein muss
      if ((this.tt > 27 && this.op !== 'stille') || d.done()) {
        this.train = 3;
        this.tt = 0;
        d.sfx('train_door', { x: 2, y: 1, z: EXPRESS.z + 1.6 }, 1);
      }
    } else {
      const u = Math.min(1, Math.max(0, this.tt - 1.2) / 10);
      this.shift(EXPRESS.far * u * u);
      if (u >= 1) {
        this.train = 0;
        this.shift(EXPRESS.far);
      }
    }
    // Niemand kommt unter die Raeder: Der Fahrtwind drueckt auf den Bahnsteig zurueck
    if (Math.abs(p.z - EXPRESS.z) < 2.1 && Math.abs(p.x) < 48) {
      const lo = d.part('gast0').x - 8,
        hi = d.part('lok').x + 8;
      if (p.x > lo && p.x < hi) p.z += (EXPRESS.z + 2.3 - p.z) * Math.min(1, 9 * dt);
    }
  }
  private unload(): void {
    const X = [-10, -3.4, 0.6, 5.2, 11, 16],
      K = ['man', 'woman', 'worker', 'clerk', 'woman', 'man'] as const,
      { m } = this.d;
    this.d.sfx('train_door', { x: 2, y: 1, z: EXPRESS.z + 1.6 }, 1, 'crowd');
    // Sie treten aus den Wagentueren, gehen zur Unterfuehrung und weiter auf Bahnsteig 1
    const L = m.life.place(
      G(
        'umsteiger',
        L3('Reisende steigen aus', 'Travellers get off', 'Пассажиры выходят'),
        X.map((x, i) => {
          const t = i % 2 ? ('case' as const) : undefined;
          return {
            k: K[i],
            p: [x, -18.8] as [number, number],
            do: [
              ['go', -20 - (i % 3), -14.2 - (i % 2), t],
              ['look', 3, { f: [-36, -14] }],
              ['go', i % 2 ? -6 : 6, 5.6, t],
              ['wait', 20],
            ] as Do[],
          };
        }),
      ),
      [],
      true,
    );
    if (L) this.groups.set('umsteiger', L);
  }
  /** Wer auf der Insel gewartet hat, steigt ein und ist fort. */
  private load(): void {
    const { m } = this.d,
      L = this.groups.get('insel');
    if (!L || !m.life.live.includes(L)) return;
    if (!this.boarded && this.tt > 6) {
      this.boarded = true;
      m.life.order(L, (i) => [
        ['go', [-9.6, 1.2, 10.8][i] ?? 1, -18.9, 'case'],
        ['wait', 30, { f: [0, -22] }],
      ]);
    }
    if (this.boarded)
      for (const a of [...L.cast])
        if (a.do[0][0] === 'go' && a.i > 0) {
          m.civ.remove(a.c);
          this.d.sfx('step_metal_0', { x: a.c.x, y: 0.4, z: -19.6 }, 0.7);
        }
  }
  update(dt: number): void {
    const { m } = this.d;
    if (m.quiet) return;
    if (!this.begun) {
      this.begun = true;
      const need = this.need;
      this.set('nacht');
      this.need = need;
    }
    this.rail(dt);
    // Uhren: In der Stille stehen sie, danach springen sie weiter
    if (this.op !== 'stille') this.clock = m.time;
    const min = 88 + this.clock / 60;
    for (const k of ['0a', '0b', '1a', '1b']) {
      this.d.part('umin' + k).v = ((min % 60) / 60) * 6.2832;
      this.d.part('ustd' + k).v = ((min % 720) / 720) * 6.2832;
    }
    const hunt = m.foes.some((E) => E.dangerous);
    if (!hunt) this.t += dt;
    else if (this.op === 'stille') m.life.still = false;
    // Gegen Ende der Aufgabe bleibt der Bahnhof, wie er ist: Dann bestimmt die Flucht
    if (this.t < this.need || (this.op === 'umstieg' && this.train !== 0) || (this.op === 'zug' && this.train === 1)) return;
    if (this.d.done()) {
      if (this.op !== 'nacht') this.set('nacht');
      return;
    }
    this.set(this.next());
  }
}
