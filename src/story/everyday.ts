import { REGION_N, SCENES_N } from './supplement';
import type { L10n } from '../levels/types';
import type { CivKind } from '../gameplay/civilians';
import type { RideKind } from '../gameplay/film';

/**
 * Alltag der fuenfzehn Staedte (Nachtrag 0.15, Abschnitt 2): 45 eigene Situationen, drei je Stadt, keine kommt zweimal vor.
 * Jede ist eine kleine Bewegungsfolge mit Werkzeug, Dingen und Geraeusch. Lagen gelten im Rahmen des Ortes: x laeuft an der
 * Hauswand entlang, z zeigt von ihr weg; die Tuer liegt bei x = -1.2.
 */
export type Work =
  | 'sweep'
  | 'shovel'
  | 'hammer'
  | 'saw'
  | 'chop'
  | 'mend'
  | 'repair'
  | 'hang'
  | 'lift'
  | 'drink'
  | 'warm'
  | 'play'
  | 'dance'
  | 'argue'
  | 'knock'
  | 'beat'
  | 'stir'
  | 'pull'
  | 'push'
  | 'wave'
  | 'tap'
  | 'photo'
  | 'look'
  | 'write'
  | 'deal'
  | 'wipe'
  | 'hold'
  | 'paste'
  | 'listen'
  | 'smoke'
  | 'read'
  | 'wait'
  | 'sit';
export type Tool =
  | 'broom'
  | 'shovel'
  | 'hammer'
  | 'saw'
  | 'axe'
  | 'crate'
  | 'sack'
  | 'basket'
  | 'cup'
  | 'bayan'
  | 'beater'
  | 'paddle'
  | 'camera'
  | 'board'
  | 'tray'
  | 'bucket'
  | 'pot'
  | 'lantern'
  | 'barrow'
  | 'case'
  | 'rope'
  | 'wrench'
  | 'net';
/** Dinge, die sich waehrend der Szene veraendern */
export type ThingKind =
  'crates' | 'sacks' | 'line' | 'fire' | 'steam' | 'birds' | 'pots' | 'carpet' | 'log' | 'antenna' | 'hood' | 'loaves';
export interface WorkOpt {
  /** Blickpunkt; sonst zur Hauswand */ f?: [number, number];
  tool?: Tool;
  /** Ding Nummer i veraendert sich danach um d */ add?: [number, number];
  /** Genauer Platz abseits des Wegenetzes, zum Beispiel auf einer Bank */ at?: [number, number];
  /** Sitzhoehe ueber dem ueblichen Stuhl */ up?: number;
}
export type Do = ['go', number, number, Tool?] | [Work, number, WorkOpt?];
export interface Role {
  k: CivKind;
  /** Anfang im Rahmen des Ortes */ p: [number, number];
  do: Do[];
}
export interface Scene16 {
  id: string;
  city: number;
  /** Vorder- oder Rueckseite eines Nebenorts, eine Strasse, ein geparktes Auto, eine Telefonzelle oder ein fester Punkt */ at:
    'front0' | 'back0' | 'front1' | 'back1' | 'road' | 'car' | 'phone' | [number, number, number];
  name: L10n;
  cast: Role[];
  things?: [ThingKind, number, number, number][];
  ride?: { kind: RideKind; tint: number; plate: string; /** faehrt nur vorbei */ through?: boolean };
  /** In diesem Umkreis gehen eigene Schritte im Laerm unter */ loud?: number;
  /** Laute der Szene mit Abstand in Sekunden */ sound?: [string, number];
}
const T = (de: string, en: string, ru: string): L10n => ({ de, en, ru }),
  /** Einen Stapel Stueck fuer Stueck umsetzen: nehmen, tragen, abstellen, zuruecklaufen */
  haul = (tool: Tool, a: [number, number], b: [number, number], from: number, to: number): Do[] => [
    ['go', a[0], a[1]],
    ['lift', 1.6, { f: [a[0], a[1] - 1], add: [from, -1] }],
    ['go', b[0], b[1], tool],
    ['lift', 1.4, { f: [b[0], b[1] - 1], add: [to, 1] }],
  ];
export const EVERYDAY: readonly Scene16[] = [
  ...SCENES_N,
  // ------------------------------------------------------------------ 1 Workuta
  {
    id: 'schicht',
    city: 1,
    at: 'front0',
    name: T('Schichtende in der Trockenkammer', 'End of shift at the drying room', 'Конец смены у сушилки'),
    cast: [
      {
        k: 'miner',
        p: [-0.4, 2.6],
        do: [
          ['smoke', 14, { f: [1.4, 3.4] }],
          ['argue', 4, { f: [1.4, 3.4] }],
        ],
      },
      {
        k: 'miner',
        p: [1.4, 3.4],
        do: [
          ['listen', 8, { f: [-0.4, 2.6] }],
          ['smoke', 10, { f: [-0.4, 2.6] }],
        ],
      },
      {
        k: 'miner',
        p: [2.6, 2],
        do: [
          ['drink', 9, { f: [1.4, 3.4], tool: 'cup' }],
          ['warm', 6, { f: [1.4, 3.4] }],
        ],
      },
      {
        k: 'worker',
        p: [-3, 3.2],
        do: [
          ['go', -1.2, 1.2],
          ['knock', 3],
          ['go', -3, 4.4],
          ['wait', 9, { f: [-1.2, 0] }],
        ],
      },
    ],
  },
  {
    id: 'kohle',
    city: 1,
    at: 'front1',
    name: T('Der Heizer schaufelt Kohle', 'The stoker shovels coal', 'Кочегар грузит уголь'),
    cast: [
      {
        k: 'worker',
        p: [1.1, 2],
        do: [
          ['shovel', 11, { f: [1.1, 0.6], tool: 'shovel' }],
          ['smoke', 5, { f: [1, 5] }],
        ],
      },
      {
        k: 'miner',
        p: [2.8, 2.6],
        do: [
          ['go', 2.4, 2.2, 'barrow'],
          ['wait', 5, { tool: 'barrow' }],
          ['go', -2.6, 2.4, 'barrow'],
          ['lift', 2.4, { tool: 'barrow' }],
        ],
      },
    ],
    loud: 13,
    sound: ['shovel', 1.7],
  },
  {
    id: 'werksbus',
    city: 1,
    at: 'road',
    name: T('Der Schachtbus setzt die Nachtschicht ab', 'The pit bus drops the night shift', 'Шахтный автобус высаживает смену'),
    ride: { kind: 'bus', tint: 0x6a3220, plate: 'ШАХТА 9' },
    cast: [
      {
        k: 'miner',
        p: [0, 0.4],
        do: [
          ['go', 0.6, 5],
          ['smoke', 7, { f: [0, 9] }],
        ],
      },
      {
        k: 'miner',
        p: [0, 0.4],
        do: [
          ['go', -2, 6],
          ['wait', 5, { f: [0.6, 5] }],
        ],
      },
      {
        k: 'worker',
        p: [0, 0.4],
        do: [
          ['go', 3, 7],
          ['look', 4],
        ],
      },
    ],
  },
  // ------------------------------------------------------------------ 2 Norilsk
  {
    id: 'feuertonne',
    city: 2,
    at: 'back0',
    name: T('Hände über der Feuertonne', 'Hands above the fire barrel', 'Руки над бочкой с огнём'),
    things: [['fire', 1.6, 3.6, 1]],
    cast: [
      {
        k: 'worker',
        p: [0.7, 3.6],
        do: [
          ['warm', 16, { f: [1.6, 3.6] }],
          ['argue', 3, { f: [2.5, 3.6] }],
        ],
      },
      { k: 'woman', p: [1.6, 4.5], do: [['warm', 21, { f: [1.6, 3.6] }]] },
      {
        k: 'man',
        p: [2.5, 3.5],
        do: [
          ['warm', 9, { f: [1.6, 3.6] }],
          ['drink', 6, { f: [1.6, 3.6], tool: 'cup' }],
        ],
      },
    ],
  },
  {
    id: 'erzproben',
    city: 2,
    at: 'front1',
    name: T('Erzproben werden ins Labor getragen', 'Ore samples are carried into the lab', 'Пробы руды несут в лабораторию'),
    things: [
      ['crates', 3, 3.4, 6],
      ['crates', -2.6, 0.7, 0],
    ],
    cast: [
      { k: 'worker', p: [2.6, 3], do: haul('crate', [3, 4.2], [-2.6, 1.6], 0, 1) },
      {
        k: 'clerk',
        p: [-0.6, 2.4],
        do: [
          ['write', 14, { f: [-2.6, 0.7], tool: 'board' }],
          ['look', 3],
        ],
      },
    ],
  },
  {
    id: 'eisbus',
    city: 2,
    at: 'road',
    name: T('Der beheizte Bus nimmt Frierende mit', 'The heated bus picks up the freezing', 'Тёплый автобус подбирает замёрзших'),
    ride: { kind: 'bus', tint: 0x2f5a78, plate: '11 КОМБИНАТ' },
    cast: [
      {
        k: 'woman',
        p: [0, 0.4],
        do: [
          ['go', 1.4, 6],
          ['warm', 6, { f: [1.4, 9] }],
        ],
      },
      {
        k: 'worker',
        p: [0, 0.4],
        do: [
          ['go', -1.8, 5],
          ['wave', 3, { f: [0, 0] }],
        ],
      },
    ],
  },
  // ------------------------------------------------------------------ 3 Murmansk
  {
    id: 'netze',
    city: 3,
    at: 'front0',
    name: T('Zwei Fischer flicken ein Netz', 'Two fishermen mend a net', 'Двое рыбаков чинят сеть'),
    cast: [
      {
        k: 'man',
        p: [0.8, 2.6],
        do: [
          ['mend', 24, { f: [2, 2.6], tool: 'net' }],
          ['smoke', 5, { f: [2, 5] }],
        ],
      },
      {
        k: 'worker',
        p: [2.6, 2.6],
        do: [
          ['mend', 17, { f: [1.4, 2.6], tool: 'net' }],
          ['argue', 4, { f: [0.8, 2.6] }],
        ],
      },
    ],
  },
  {
    id: 'fang',
    city: 3,
    at: 'road',
    name: T('Ein Lastwagen bringt den Fang', 'A lorry brings the catch', 'Грузовик привёз улов'),
    ride: { kind: 'truck', tint: 0x36565e, plate: 'РЫБА' },
    things: [
      ['crates', -1.2, 1.2, 5],
      ['crates', 2.4, 6, 0],
    ],
    cast: [
      { k: 'worker', p: [0, 1], do: haul('crate', [-1.2, 2], [2.4, 5.2], 0, 1) },
      { k: 'man', p: [0.8, 1.2], do: haul('crate', [-0.6, 2], [3, 5.2], 0, 1) },
    ],
  },
  {
    id: 'moewen',
    city: 3,
    at: 'front1',
    name: T(
      'Eine Frau füttert Möwen, bis das Horn sie verscheucht',
      'A woman feeds gulls until the horn scares them off',
      'Женщина кормит чаек, пока их не спугнёт гудок',
    ),
    things: [['birds', 1.4, 5, 9]],
    cast: [
      {
        k: 'woman',
        p: [1.2, 2.6],
        do: [
          ['deal', 13, { f: [1.4, 5], tool: 'bucket' }],
          ['look', 6, { f: [1.4, 9], add: [0, -9] }],
          ['wait', 8, { f: [1.4, 5], add: [0, 9] }],
        ],
      },
    ],
    sound: ['gull', 6],
  },
  // ------------------------------------------------------------------ 4 Leningrad
  {
    id: 'antiquar',
    city: 4,
    at: 'front0',
    name: T('Der Antiquar feilscht um ein Buch', 'The bookseller haggles over a book', 'Букинист торгуется из-за книги'),
    cast: [
      {
        k: 'clerk',
        p: [0, 1.7],
        do: [
          ['argue', 7, { f: [1.4, 2.6] }],
          ['listen', 6, { f: [1.4, 2.6] }],
        ],
      },
      {
        k: 'man',
        p: [1.4, 2.6],
        do: [
          ['read', 7, { f: [0, 1.7] }],
          ['argue', 5, { f: [0, 1.7] }],
        ],
      },
      {
        k: 'woman',
        p: [2.8, 2],
        do: [
          ['read', 15, { f: [2.8, 5] }],
          ['go', 3.2, 3.4],
          ['go', 2.8, 2],
        ],
      },
    ],
  },
  {
    id: 'waeschehof',
    city: 4,
    at: 'back1',
    name: T('Wäsche im Hinterhof, obwohl es regnet', 'Washing in the back yard, though it rains', 'Бельё во дворе, хотя идёт дождь'),
    things: [['line', 0, 3.4, 0]],
    cast: [
      {
        k: 'woman',
        p: [-1.4, 4.1],
        do: [
          ['go', -1.2, 4.1, 'basket'],
          ['hang', 5, { f: [-1.2, 3.4], add: [0, 1] }],
          ['go', -0.2, 4.1, 'basket'],
          ['hang', 5, { f: [-0.2, 3.4], add: [0, 1] }],
          ['go', 0.9, 4.1, 'basket'],
          ['hang', 5, { f: [0.9, 3.4], add: [0, 1] }],
          ['look', 5, { f: [0, 9] }],
          ['hang', 6, { f: [0.9, 3.4], add: [0, -3] }],
        ],
      },
    ],
  },
  {
    id: 'letztebahn',
    city: 4,
    at: 'road',
    name: T('Die letzte Straßenbahn fährt vorbei', 'The last tram goes past', 'Проходит последний трамвай'),
    ride: { kind: 'tram', tint: 0x7a2a1e, plate: '34 В ПАРК', through: true },
    cast: [],
    sound: ['tram_bell', 9],
  },
  // ------------------------------------------------------------------ 5 Wolgograd
  {
    id: 'rahmen',
    city: 5,
    at: 'front0',
    name: T('Der Tischler sägt einen Rahmen', 'The joiner saws a frame', 'Столяр пилит раму'),
    things: [['log', 1.6, 3, 1]],
    cast: [
      {
        k: 'worker',
        p: [1.6, 3.7],
        do: [
          ['saw', 12, { f: [1.6, 3], tool: 'saw' }],
          ['hammer', 6, { f: [1.6, 3], tool: 'hammer' }],
        ],
      },
      {
        k: 'man',
        p: [0.4, 2.4],
        do: [
          ['hold', 12, { f: [1.6, 3] }],
          ['smoke', 6, { f: [0, 6] }],
        ],
      },
    ],
    loud: 14,
    sound: ['saw', 1.5],
  },
  {
    id: 'kahn',
    city: 5,
    at: 'front1',
    name: T('Ein Kahn wird abgedichtet', 'A rowing boat is caulked', 'Лодку конопатят'),
    cast: [
      {
        k: 'man',
        p: [1.8, 2.1],
        do: [
          ['hammer', 9, { f: [1.8, 0.9], tool: 'hammer' }],
          ['mend', 8, { f: [1.8, 0.9] }],
        ],
      },
      {
        k: 'worker',
        p: [0, 2.4],
        do: [
          ['pull', 7, { f: [1.8, 2], tool: 'rope' }],
          ['drink', 7, { f: [1.8, 2], tool: 'cup' }],
        ],
      },
    ],
    loud: 11,
    sound: ['hammer', 1.1],
  },
  {
    id: 'veteran',
    city: 5,
    at: 'road',
    name: T('Der Bus der Veteranen hält', 'The veterans’ bus stops', 'Останавливается автобус ветеранов'),
    ride: { kind: 'bus', tint: 0x8a7a3a, plate: 'ВЕТЕРАНЫ' },
    cast: [
      {
        k: 'man',
        p: [0, 0.4],
        do: [
          ['go', 0, 5],
          ['play', 12, { f: [0, 9], tool: 'bayan' }],
        ],
      },
      {
        k: 'woman',
        p: [0, 0.4],
        do: [
          ['go', 1.6, 6],
          ['listen', 12, { f: [0, 5] }],
        ],
      },
      {
        k: 'man',
        p: [0, 0.4],
        do: [
          ['go', -1.8, 6],
          ['listen', 12, { f: [0, 5] }],
        ],
      },
    ],
  },
  // ------------------------------------------------------------------ 6 Swerdlowsk
  {
    id: 'ausgabe',
    city: 6,
    at: 'front0',
    name: T('Schlange vor der Werkzeugausgabe', 'Queue at the tool store', 'Очередь за инструментом'),
    cast: [
      {
        k: 'clerk',
        p: [-1.2, 1.2],
        do: [
          ['write', 9, { f: [-1.2, 3], tool: 'board' }],
          ['argue', 4, { f: [-1.2, 3] }],
        ],
      },
      {
        k: 'worker',
        p: [-1.2, 2.5],
        do: [
          ['wait', 9, { f: [-1.2, 0] }],
          ['argue', 4, { f: [-1.2, 0] }],
        ],
      },
      { k: 'worker', p: [-0.7, 3.5], do: [['listen', 12, { f: [-1.2, 0] }]] },
      {
        k: 'miner',
        p: [-0.2, 4.5],
        do: [
          ['smoke', 13, { f: [-1.2, 0] }],
          ['look', 3],
        ],
      },
    ],
  },
  {
    id: 'hausmeister',
    city: 6,
    at: 'front1',
    name: T('Der Hausmeister fegt, eine Frau schimpft', 'The caretaker sweeps, a woman scolds', 'Дворник метёт, женщина ругается'),
    cast: [
      {
        k: 'janitor',
        p: [-1.4, 2],
        do: [
          ['sweep', 12, { tool: 'broom' }],
          ['go', 1.6, 2.4],
          ['sweep', 10, { tool: 'broom' }],
          ['go', -1.4, 2],
        ],
      },
      {
        k: 'woman',
        p: [0.2, 3.8],
        do: [
          ['argue', 9, { f: [-1, 2] }],
          ['wait', 5, { f: [0, 2] }],
        ],
      },
    ],
    sound: ['sweep', 1.3],
  },
  {
    id: 'moskwitsch',
    city: 6,
    at: 'car',
    name: T('Jemand repariert seinen Moskwitsch', 'Someone repairs his Moskvich', 'Кто-то чинит «Москвич»'),
    things: [['hood', 0, -0.75, 1]],
    cast: [
      {
        k: 'man',
        p: [0.1, 0.62],
        do: [
          ['repair', 17, { f: [0, -1], tool: 'wrench' }],
          ['wipe', 4, { f: [1.4, 1] }],
        ],
      },
      {
        k: 'worker',
        p: [1.3, 0.7],
        do: [
          ['hold', 14, { f: [0, -0.6], tool: 'lantern' }],
          ['argue', 4, { f: [0, 0.6] }],
        ],
      },
    ],
    sound: ['hammer', 3.4],
  },
  // ------------------------------------------------------------------ 7 Nowosibirsk
  {
    id: 'geschlossen',
    city: 7,
    at: 'front0',
    name: T('Drei Leute vor dem geschlossenen Laden', 'Three people outside the closed shop', 'Трое у закрытой мастерской'),
    cast: [
      {
        k: 'man',
        p: [-1.2, 1.3],
        do: [
          ['knock', 4],
          ['look', 5, { f: [-1.2, 0] }],
          ['argue', 5, { f: [0.2, 2.6] }],
        ],
      },
      {
        k: 'woman',
        p: [0.2, 2.6],
        do: [
          ['wait', 11, { f: [-1.2, 0] }],
          ['argue', 4, { f: [-1.2, 1.3] }],
        ],
      },
      {
        k: 'clerk',
        p: [1.6, 2.2],
        do: [
          ['read', 13, { f: [-1.2, 1] }],
          ['wait', 5, { f: [-1.2, 0] }],
        ],
      },
    ],
    sound: ['clock_tick', 1],
  },
  {
    id: 'fotograf',
    city: 7,
    at: 'front1',
    name: T('Ein Paar lässt sich fotografieren', 'A couple has its picture taken', 'Пара снимается на память'),
    cast: [
      {
        k: 'man',
        p: [0.2, 4.4],
        do: [
          ['photo', 6, { f: [0.4, 1.4], tool: 'camera' }],
          ['wave', 4, { f: [0.4, 1.4] }],
        ],
      },
      {
        k: 'woman',
        p: [0, 1.5],
        do: [
          ['hold', 10, { f: [0.2, 4.4] }],
          ['argue', 3, { f: [0.9, 1.5] }],
        ],
      },
      {
        k: 'worker',
        p: [0.9, 1.5],
        do: [
          ['hold', 10, { f: [0.2, 4.4] }],
          ['listen', 3, { f: [0, 1.5] }],
        ],
      },
    ],
    sound: ['camera', 10],
  },
  {
    id: 'telefonzelle',
    city: 7,
    at: 'phone',
    name: T('Zwei Männer an der Telefonzelle', 'Two men at the phone box', 'Двое у телефонной будки'),
    cast: [
      {
        k: 'man',
        p: [-0.3, 1.3],
        do: [
          ['argue', 8, { f: [1.2, 1.6] }],
          ['listen', 6, { f: [1.2, 1.6] }],
        ],
      },
      {
        k: 'clerk',
        p: [1.2, 1.6],
        do: [
          ['smoke', 9, { f: [-0.3, 1.3] }],
          ['argue', 5, { f: [-0.3, 1.3] }],
        ],
      },
    ],
  },
  // ------------------------------------------------------------------ 8 Magadan
  {
    id: 'expedition',
    city: 8,
    at: 'road',
    name: T('Die Expedition wird abgeladen', 'The expedition is unloaded', 'Экспедицию разгружают'),
    ride: { kind: 'truck', tint: 0x4a4a32, plate: 'ГЕО-7' },
    things: [
      ['sacks', -1.4, 1.3, 5],
      ['sacks', 2.6, 6, 0],
    ],
    cast: [
      { k: 'worker', p: [0, 1], do: haul('sack', [-1.4, 2.1], [2.6, 5.2], 0, 1) },
      {
        k: 'miner',
        p: [1.2, 1.4],
        do: [
          ['go', 1.6, 4],
          ['write', 12, { f: [2.6, 6], tool: 'board' }],
        ],
      },
    ],
  },
  {
    id: 'antenne',
    city: 8,
    at: 'front1',
    name: T('Der Funker richtet die Antenne', 'The operator aligns the aerial', 'Радист правит антенну'),
    things: [['antenna', 2, 3.4, 1]],
    cast: [
      {
        k: 'worker',
        p: [2, 4.1],
        do: [
          ['pull', 9, { f: [2, 3.4], tool: 'rope' }],
          ['look', 5, { f: [2, 3.4] }],
        ],
      },
      {
        k: 'clerk',
        p: [0.2, 2.2],
        do: [
          ['listen', 7, { f: [2, 3.4] }],
          ['wave', 4, { f: [2, 4] }],
          ['write', 6, { tool: 'board' }],
        ],
      },
    ],
    sound: ['wires', 11],
  },
  {
    id: 'brennholz',
    city: 8,
    at: 'front0',
    name: T('Geologen hacken Brennholz', 'Geologists chop firewood', 'Геологи колют дрова'),
    things: [['log', 1.8, 3.4, 1]],
    cast: [
      {
        k: 'miner',
        p: [1.8, 4.2],
        do: [
          ['chop', 13, { f: [1.8, 3.4], tool: 'axe' }],
          ['wipe', 4, { f: [1.8, 7] }],
        ],
      },
      {
        k: 'man',
        p: [0.2, 2.4],
        do: [
          ['lift', 4, { f: [1.4, 3.4] }],
          ['go', -0.4, 1.5, 'crate'],
          ['lift', 3],
          ['go', 0.2, 2.6],
        ],
      },
    ],
    loud: 15,
    sound: ['chop', 2],
  },
  // ------------------------------------------------------------------ 9 Wladiwostok
  {
    id: 'taucherseil',
    city: 9,
    at: 'front0',
    name: T('Taucher holen ein Seil ein, an dem nichts hängt', 'Divers haul in a rope with nothing on it', 'Водолазы тянут пустой канат'),
    cast: [
      {
        k: 'worker',
        p: [0.6, 2.6],
        do: [
          ['pull', 14, { f: [0.6, 7], tool: 'rope' }],
          ['look', 4, { f: [0.6, 7] }],
        ],
      },
      {
        k: 'miner',
        p: [0.8, 1.6],
        do: [
          ['pull', 14, { f: [0.6, 7] }],
          ['argue', 4, { f: [0.6, 2.6] }],
        ],
      },
      {
        k: 'man',
        p: [2.6, 2.2],
        do: [
          ['write', 11, { f: [0.6, 3], tool: 'board' }],
          ['smoke', 6, { f: [0.6, 5] }],
        ],
      },
    ],
    sound: ['chain', 5],
  },
  {
    id: 'teerunde',
    city: 9,
    at: 'front1',
    name: T('Matrosen trinken Tee im Stehen', 'Sailors drink tea standing up', 'Матросы пьют чай стоя'),
    cast: [
      {
        k: 'man',
        p: [0.2, 2.4],
        do: [
          ['drink', 12, { f: [1.4, 2.8], tool: 'cup' }],
          ['argue', 4, { f: [1.4, 2.8] }],
        ],
      },
      {
        k: 'worker',
        p: [1.4, 2.8],
        do: [
          ['drink', 9, { f: [0.2, 2.4], tool: 'cup' }],
          ['listen', 6, { f: [0.2, 2.4] }],
        ],
      },
      {
        k: 'woman',
        p: [-1.2, 1.4],
        do: [
          ['wipe', 7, { f: [0, 3] }],
          ['wait', 8, { f: [0, 3] }],
        ],
      },
    ],
    sound: ['glasses', 5],
  },
  {
    id: 'postwagen',
    city: 9,
    at: 'road',
    name: T('Der Postwagen lädt Säcke ab', 'The mail van drops its sacks', 'Почтовая машина выгружает мешки'),
    ride: { kind: 'truck', tint: 0x2c4a7a, plate: 'ПОЧТА' },
    things: [
      ['sacks', -1.4, 1.3, 4],
      ['sacks', 2.2, 6, 0],
    ],
    cast: [{ k: 'clerk', p: [0, 1], do: haul('sack', [-1.4, 2.1], [2.2, 5.2], 0, 1) }],
  },
  // ------------------------------------------------------------------ 10 Moskau
  {
    id: 'schuhschlange',
    city: 10,
    at: 'front0',
    name: T('Schlange beim Schuster', 'Queue at the cobbler’s', 'Очередь к сапожнику'),
    cast: [
      {
        k: 'woman',
        p: [-1.2, 1.4],
        do: [
          ['knock', 2.5],
          ['wait', 10],
          ['argue', 3, { f: [-0.8, 2.5] }],
        ],
      },
      {
        k: 'clerk',
        p: [-0.8, 2.5],
        do: [
          ['look', 6, { f: [-1.2, 0] }],
          ['wait', 9, { f: [-1.2, 0] }],
        ],
      },
      { k: 'man', p: [-0.4, 3.6], do: [['read', 15, { f: [-1.2, 0] }]] },
      {
        k: 'woman',
        p: [0, 4.7],
        do: [
          ['wait', 12, { f: [-1.2, 0] }],
          ['argue', 4, { f: [-0.4, 3.6] }],
        ],
      },
    ],
  },
  {
    id: 'kulissen',
    city: 10,
    at: 'back1',
    name: T('Bühnenarbeiter tragen Kulissen hinaus', 'Stagehands carry props out', 'Рабочие сцены выносят реквизит'),
    things: [
      ['crates', 1.9, 1.1, 5],
      ['crates', -2.4, 4, 0],
    ],
    cast: [
      { k: 'worker', p: [1.4, 2.2], do: haul('case', [1.7, 2], [-2.4, 3.2], 0, 1) },
      { k: 'miner', p: [0, 3.4], do: haul('crate', [2.2, 2], [-1.8, 3.2], 0, 1) },
      {
        k: 'clerk',
        p: [-0.6, 2.2],
        do: [
          ['argue', 6, { f: [1.7, 2] }],
          ['write', 8, { f: [-2.4, 4], tool: 'board' }],
        ],
      },
    ],
  },
  {
    id: 'trolleybus',
    city: 10,
    at: 'road',
    name: T('Der Nachtbus der Linie B hält', 'Night bus line B stops', 'Останавливается ночной «Б»'),
    ride: { kind: 'bus', tint: 0x2a5a8a, plate: 'Б КОЛЬЦО' },
    cast: [
      {
        k: 'woman',
        p: [0, 0.4],
        do: [
          ['go', 2, 6],
          ['look', 5, { f: [2, 9] }],
        ],
      },
      {
        k: 'clerk',
        p: [0, 0.4],
        do: [
          ['go', -1.4, 5],
          ['read', 8, { f: [-1.4, 9] }],
        ],
      },
      {
        k: 'man',
        p: [0, 0.4],
        do: [
          ['go', 0.4, 7],
          ['smoke', 7, { f: [2, 6] }],
        ],
      },
    ],
  },
  // ------------------------------------------------------------------ 11 Sotschi
  {
    id: 'liegen',
    city: 11,
    at: 'front0',
    name: T('Der Bademeister zählt Liegestühle', 'The attendant counts deck chairs', 'Пляжник считает лежаки'),
    cast: [
      {
        k: 'worker',
        p: [1, 2],
        do: [
          ['write', 8, { f: [1, 0.6], tool: 'board' }],
          ['lift', 4, { f: [1, 0.6] }],
          ['go', 2.6, 2],
          ['write', 7, { f: [2.6, 0.6], tool: 'board' }],
          ['go', 1, 2],
        ],
      },
      {
        k: 'woman',
        p: [-0.4, 3.6],
        do: [
          ['wait', 10, { f: [1, 2] }],
          ['argue', 5, { f: [1, 2] }],
        ],
      },
    ],
  },
  {
    id: 'kuechenhof',
    city: 11,
    at: 'back1',
    name: T('Der Koch raucht zwischen Obstkisten', 'The cook smokes between fruit crates', 'Повар курит между ящиков с фруктами'),
    things: [
      ['crates', 2.6, 3, 5],
      ['crates', -0.6, 0.8, 0],
    ],
    cast: [
      {
        k: 'clerk',
        p: [0.4, 2.6],
        do: [
          ['smoke', 11, { f: [0.4, 6] }],
          ['wipe', 5, { f: [2.4, 3] }],
        ],
      },
      { k: 'woman', p: [2, 3.6], do: haul('basket', [2.6, 3.8], [-0.4, 1.6], 0, 1) },
    ],
  },
  {
    id: 'tanz',
    city: 11,
    at: 'back0',
    name: T('Ein Paar tanzt ohne Musik', 'A couple dances without music', 'Пара танцует без музыки'),
    cast: [
      { k: 'woman', p: [0, 3], do: [['dance', 40, { f: [0.62, 3] }]] },
      { k: 'man', p: [0.62, 3], do: [['dance', 40, { f: [0, 3] }]] },
    ],
  },
  // ------------------------------------------------------------------ 12 Tbilissi
  {
    id: 'brotschlange',
    city: 12,
    at: 'front0',
    name: T('Heißes Brot aus der Tone', 'Hot bread from the tone oven', 'Горячий хлеб из тонэ'),
    things: [
      ['loaves', 0.6, 1, 6],
      ['steam', 0.6, 1, 1],
    ],
    cast: [
      {
        k: 'worker',
        p: [-0.2, 1.4],
        do: [
          ['deal', 6, { f: [0.6, 1], tool: 'tray', add: [0, -1] }],
          ['argue', 4, { f: [0.4, 3] }],
          ['stir', 6, { f: [0.6, 1], tool: 'paddle', add: [0, 1] }],
        ],
      },
      {
        k: 'woman',
        p: [0.4, 2.8],
        do: [
          ['wait', 9, { f: [0, 1] }],
          ['argue', 5, { f: [0, 1] }],
        ],
      },
      { k: 'man', p: [1, 3.8], do: [['smoke', 13, { f: [0, 1] }]] },
    ],
  },
  {
    id: 'teppichklopfen',
    city: 12,
    at: 'front1',
    name: T('Zwei Frauen klopfen einen Teppich', 'Two women beat a carpet', 'Две женщины выбивают ковёр'),
    things: [['carpet', 1.6, 3.6, 1]],
    cast: [
      {
        k: 'woman',
        p: [1.2, 4.5],
        do: [
          ['beat', 11, { f: [1.4, 3.6], tool: 'beater' }],
          ['wipe', 4, { f: [1.4, 7] }],
        ],
      },
      {
        k: 'woman',
        p: [2.2, 2.7],
        do: [
          ['beat', 8, { f: [1.8, 3.6], tool: 'beater' }],
          ['argue', 5, { f: [1.2, 4.5] }],
        ],
      },
    ],
    loud: 14,
    sound: ['beat', 1.2],
  },
  {
    id: 'nardi',
    city: 12,
    at: 'road',
    name: T(
      'Der Linienbus hält, und die Nardi-Spieler streiten weiter',
      'The bus stops and the nardi players go on arguing',
      'Автобус остановился, а игроки в нарды спорят дальше',
    ),
    ride: { kind: 'bus', tint: 0x8a5a2a, plate: '21 ВАКЕ' },
    cast: [
      {
        k: 'man',
        p: [0, 0.4],
        do: [
          ['go', 0.4, 4.6],
          ['argue', 7, { f: [1.8, 5] }],
          ['deal', 6, { f: [1.8, 5] }],
        ],
      },
      {
        k: 'man',
        p: [0, 0.4],
        do: [
          ['go', 1.8, 5],
          ['deal', 6, { f: [0.4, 4.6] }],
          ['argue', 7, { f: [0.4, 4.6] }],
        ],
      },
      {
        k: 'worker',
        p: [0, 0.4],
        do: [
          ['go', 1, 6.2],
          ['listen', 12, { f: [1, 4.6] }],
        ],
      },
    ],
  },
  // ------------------------------------------------------------------ 13 Kiew
  {
    id: 'buffet',
    city: 13,
    at: 'front0',
    name: T(
      'Das Buffet schließt nie, sagt die Kellnerin',
      'The buffet never closes, says the waitress',
      'Буфет не закрывается, говорит буфетчица',
    ),
    things: [['steam', 0.8, 1.3, 1]],
    cast: [
      {
        k: 'woman',
        p: [0, 1.5],
        do: [
          ['deal', 6, { f: [1.2, 2.6], tool: 'tray' }],
          ['wipe', 6, { f: [1.2, 2.6] }],
          ['argue', 4, { f: [1.2, 2.6] }],
        ],
      },
      {
        k: 'man',
        p: [1.2, 2.6],
        do: [
          ['drink', 13, { f: [0, 1.5], tool: 'cup' }],
          ['read', 7, { f: [0, 5] }],
        ],
      },
      {
        k: 'clerk',
        p: [2.6, 2],
        do: [
          ['drink', 9, { f: [1.2, 2.6], tool: 'cup' }],
          ['look', 4, { f: [0, 6] }],
        ],
      },
    ],
    sound: ['glasses', 6],
  },
  {
    id: 'achsen',
    city: 13,
    at: [-18, 1.4, 0],
    name: T('Der Wagenmeister klopft Achsen ab', 'The wheel-tapper checks the axles', 'Осмотрщик стучит по осям'),
    cast: [
      {
        k: 'worker',
        p: [0, 0],
        do: [
          ['tap', 5, { f: [0, -3], tool: 'hammer' }],
          ['go', 3.5, 0, 'lantern'],
          ['tap', 5, { f: [3.5, -3], tool: 'hammer' }],
          ['go', 7, 0, 'lantern'],
          ['tap', 5, { f: [7, -3], tool: 'hammer' }],
          ['go', 0, 0, 'lantern'],
        ],
      },
    ],
    loud: 10,
    sound: ['wheel_tap', 2.6],
  },
  {
    id: 'bahnhofsbus',
    city: 13,
    at: 'road',
    name: T(
      'Der Bahnhofsbus bringt späte Reisende',
      'The station bus brings late travellers',
      'Вокзальный автобус привёз поздних пассажиров',
    ),
    ride: { kind: 'bus', tint: 0x4a6a3a, plate: 'ВОКЗАЛ' },
    cast: [
      {
        k: 'woman',
        p: [0, 0.4],
        do: [
          ['go', 0.6, 5, 'case'],
          ['look', 5, { f: [0.6, 1] }],
        ],
      },
      {
        k: 'man',
        p: [0, 0.4],
        do: [
          ['go', -1.4, 6, 'case'],
          ['argue', 6, { f: [0.6, 5] }],
        ],
      },
    ],
  },
  // ------------------------------------------------------------------ 14 Odessa
  {
    id: 'weinfass',
    city: 14,
    at: 'front0',
    name: T('Wein wird probiert, bevor er verschwindet', 'Wine is tasted before it disappears', 'Вино пробуют, пока оно не исчезло'),
    cast: [
      {
        k: 'man',
        p: [0.4, 2.2],
        do: [
          ['drink', 9, { f: [1.6, 2.6], tool: 'cup' }],
          ['argue', 5, { f: [1.6, 2.6] }],
        ],
      },
      {
        k: 'worker',
        p: [1.6, 2.6],
        do: [
          ['deal', 5, { f: [1.4, 0.8], tool: 'pot' }],
          ['drink', 8, { f: [0.4, 2.2], tool: 'cup' }],
        ],
      },
    ],
    sound: ['glasses', 7],
  },
  {
    id: 'segeltuch',
    city: 14,
    at: 'front1',
    name: T('Zwei halten ein schwarzes Segel gegen das Licht', 'Two hold a black sail to the light', 'Двое держат чёрный парус на свету'),
    things: [['line', 1.2, 3.4, 3]],
    cast: [
      {
        k: 'woman',
        p: [0, 4],
        do: [
          ['hang', 12, { f: [0.4, 3.4] }],
          ['argue', 4, { f: [2.4, 4] }],
        ],
      },
      {
        k: 'worker',
        p: [2.4, 4],
        do: [
          ['mend', 9, { f: [1.8, 3.4] }],
          ['look', 6, { f: [1.2, 3.4] }],
        ],
      },
    ],
  },
  {
    id: 'hafenbahn',
    city: 14,
    at: 'road',
    name: T('Eine leere Straßenbahn rollt zum Hafen', 'An empty tram rolls to the harbour', 'Пустой трамвай идёт в порт'),
    ride: { kind: 'tram', tint: 0x8a6a2a, plate: '28 ПОРТ', through: true },
    cast: [],
    sound: ['tram_bell', 8],
  },
  // ------------------------------------------------------------------ 15 Taschkent
  {
    id: 'tonkruege',
    city: 15,
    at: 'front0',
    name: T('Der Töpfer stellt Krüge zum Trocknen', 'The potter sets out jugs to dry', 'Гончар ставит кувшины сушиться'),
    things: [
      ['pots', 2.4, 3.2, 1],
      ['pots', -2.4, 0.9, 5],
    ],
    cast: [
      { k: 'worker', p: [-2.4, 1.9], do: haul('pot', [-2.4, 1.7], [2.4, 4], 1, 0) },
      {
        k: 'woman',
        p: [1, 3],
        do: [
          ['wipe', 9, { f: [2.4, 3.2] }],
          ['listen', 5, { f: [-2.4, 2] }],
        ],
      },
    ],
  },
  {
    id: 'kasan',
    city: 15,
    at: 'front1',
    name: T('Plow im großen Kessel', 'Pilaf in the big cauldron', 'Плов в большом казане'),
    things: [
      ['steam', 1.6, 3.2, 1],
      ['fire', 1.6, 3.2, 1],
    ],
    cast: [
      {
        k: 'worker',
        p: [1.6, 4.1],
        do: [
          ['stir', 15, { f: [1.6, 3.2], tool: 'paddle' }],
          ['wipe', 4, { f: [0, 4] }],
        ],
      },
      {
        k: 'man',
        p: [0.2, 3.2],
        do: [
          ['wait', 9, { f: [1.6, 3.2] }],
          ['argue', 5, { f: [1.6, 4.1] }],
        ],
      },
      {
        k: 'man',
        p: [0.6, 4.6],
        do: [
          ['drink', 9, { f: [1.6, 4.1], tool: 'cup' }],
          ['smoke', 7, { f: [1.6, 3.2] }],
        ],
      },
    ],
  },
  {
    id: 'baumwolle',
    city: 15,
    at: 'road',
    name: T('Ein Wagen mit Baumwolle wird entladen', 'A lorry of cotton is unloaded', 'Разгружают хлопок'),
    ride: { kind: 'truck', tint: 0x5a6a3a, plate: 'ХЛОПОК' },
    things: [
      ['sacks', -1.4, 1.3, 5],
      ['sacks', 2.4, 6, 0],
    ],
    cast: [
      { k: 'worker', p: [0, 1], do: haul('sack', [-1.4, 2.1], [2.4, 5.2], 0, 1) },
      {
        k: 'man',
        p: [1, 1.4],
        do: [
          ['go', 0.4, 5.4],
          ['argue', 7, { f: [2.4, 5] }],
          ['smoke', 7, { f: [2.4, 6] }],
        ],
      },
    ],
  },
  // ------------------------------------------------------------------ 16 Prag
  {
    id: 'leierkasten',
    city: 16,
    at: 'front0',
    name: T('Zwei Männer spielen Schach unter der Laterne', 'Two men play chess beneath the lamp', 'Двое играют в шахматы под фонарём'),
    things: [['crates', 1.2, 2.7, 1]],
    cast: [
      {
        k: 'man',
        p: [0.5, 2.7],
        do: [
          ['play', 13, { f: [1.2, 2.7] }],
          ['smoke', 6, { f: [1.2, 2.7] }],
        ],
      },
      {
        k: 'worker',
        p: [1.9, 2.7],
        do: [
          ['play', 11, { f: [1.2, 2.7] }],
          ['drink', 5, { f: [0.5, 2.7], tool: 'cup' }],
        ],
      },
    ],
  },
  {
    id: 'kehrlaub',
    city: 16,
    at: 'front1',
    name: T(
      'Die Hausmeisterin kehrt Laub und Kohlenstaub',
      'The concierge sweeps leaves and coal dust',
      'Дворничиха метёт листья и угольную пыль',
    ),
    cast: [
      {
        k: 'woman',
        p: [1.4, 2.6],
        do: [
          ['sweep', 11, { f: [0.6, 3.4], tool: 'broom' }],
          ['go', -1.6, 3],
          ['sweep', 9, { f: [-0.6, 3.6], tool: 'broom' }],
          ['go', 1.4, 2.6],
        ],
      },
      {
        k: 'man',
        p: [-0.4, 4.4],
        do: [
          ['argue', 7, { f: [1.4, 2.6] }],
          ['listen', 8, { f: [1.4, 2.6] }],
        ],
      },
    ],
    sound: ['rustle_1', 2],
  },
  {
    id: 'brueckenmaler',
    city: 16,
    at: [-12, 47.6, Math.PI],
    name: T('Ein Mann zeichnet die Brücke im Dunkeln', 'A man draws the bridge in the dark', 'Человек рисует мост в темноте'),
    cast: [
      {
        k: 'man',
        p: [0, 0],
        do: [
          ['write', 16, { f: [0, -4] }],
          ['look', 7, { f: [5, -6] }],
        ],
      },
    ],
  },
  // ------------------------------------------------------------------ 17 Ordschonikidse
  {
    id: 'dachantenne',
    city: 17,
    at: 'front0',
    name: T('Zwei Männer richten eine Antenne aus', 'Two men align an aerial', 'Двое настраивают антенну'),
    things: [['antenna', 2, 2.6, 1]],
    cast: [
      {
        k: 'worker',
        p: [2, 3.4],
        do: [
          ['repair', 12, { f: [2, 2.6], tool: 'wrench' }],
          ['look', 5, { f: [3, -4] }],
        ],
      },
      {
        k: 'man',
        p: [0.2, 2.8],
        do: [
          ['listen', 9, { f: [2, 2.6] }],
          ['wave', 4, { f: [2, 3.4] }],
        ],
      },
    ],
    sound: ['rad_static_1', 5],
  },
  {
    id: 'pirogi',
    city: 17,
    at: 'front1',
    name: T('Ossetische Pirogge aus dem Ofen', 'Ossetian pies from the oven', 'Осетинские пироги из печи'),
    things: [
      ['loaves', 1.8, 2.4, 3],
      ['steam', 1.8, 2.4, 1],
    ],
    cast: [
      {
        k: 'woman',
        p: [1.8, 3.3],
        do: [
          ['wipe', 8, { f: [1.8, 2.4] }],
          ['deal', 7, { f: [0.4, 3.6] }],
        ],
      },
      {
        k: 'man',
        p: [0.4, 3.8],
        do: [
          ['wait', 9, { f: [1.8, 3.3] }],
          ['drink', 7, { f: [1.8, 3.3], tool: 'cup' }],
        ],
      },
    ],
  },
  {
    id: 'bergfuehrer',
    city: 17,
    at: 'road',
    name: T('Bergsteiger laden Seile aus einem Lastwagen', 'Climbers unload ropes from a lorry', 'Альпинисты выгружают верёвки'),
    ride: { kind: 'truck', tint: 0x4a5a48, plate: 'АЛЬПЛАГЕРЬ' },
    things: [
      ['sacks', -1.4, 1.3, 4],
      ['sacks', 2.4, 6, 0],
    ],
    cast: [
      { k: 'man', p: [0, 1], do: haul('rope', [-1.4, 2.1], [2.4, 5.2], 0, 1) },
      {
        k: 'worker',
        p: [1.2, 1.5],
        do: [
          ['go', 0.6, 5.3],
          ['argue', 7, { f: [2.4, 5] }],
          ['smoke', 8, { f: [2.4, 6] }],
        ],
      },
    ],
  },
  // ------------------------------------------------------------------ 18 Grosny
  {
    id: 'schichttee',
    city: 18,
    at: 'front0',
    name: T('Die Nachtschicht trinkt Tee auf Kisten', 'The night shift drinks tea on crates', 'Ночная смена пьёт чай на ящиках'),
    things: [
      ['crates', 1.6, 2.6, 2],
      ['steam', 1.6, 2.6, 1],
    ],
    cast: [
      {
        k: 'worker',
        p: [0.7, 2.8],
        do: [
          ['drink', 11, { f: [1.6, 2.6], tool: 'cup' }],
          ['argue', 6, { f: [2.5, 2.8] }],
        ],
      },
      {
        k: 'worker',
        p: [2.5, 2.8],
        do: [
          ['drink', 9, { f: [1.6, 2.6], tool: 'cup' }],
          ['smoke', 8, { f: [0.7, 2.8] }],
        ],
      },
    ],
  },
  {
    id: 'rohrflicken',
    city: 18,
    at: 'front1',
    name: T('Ein Schlosser flickt ein Rohr', 'A fitter patches a pipe', 'Слесарь латает трубу'),
    things: [['steam', 1.8, 2, 1]],
    cast: [
      {
        k: 'worker',
        p: [1.8, 2.9],
        do: [
          ['hammer', 8, { f: [1.8, 2], tool: 'hammer' }],
          ['repair', 9, { f: [1.8, 2], tool: 'wrench' }],
          ['wipe', 4, { f: [0, 4] }],
        ],
      },
    ],
    loud: 13,
    sound: ['hammer_0', 1.7],
  },
  {
    id: 'schichtbus',
    city: 18,
    at: 'road',
    name: T('Der Schichtbus bringt müde Männer', 'The works bus brings tired men', 'Вахтовый автобус привозит усталых людей'),
    ride: { kind: 'bus', tint: 0x8a5a2a, plate: 'ВАХТА' },
    cast: [
      {
        k: 'worker',
        p: [0.4, 1.2],
        do: [
          ['go', 2.6, 5],
          ['smoke', 10, { f: [0, 6] }],
          ['wait', 6, { f: [0, 0] }],
        ],
      },
      {
        k: 'worker',
        p: [-0.6, 1.2],
        do: [
          ['go', 1.4, 5.2],
          ['argue', 8, { f: [2.6, 5] }],
          ['smoke', 9, { f: [2.6, 5] }],
        ],
      },
    ],
  },
];
/** Drei zusaetzliche Klaenge der Gegend je Stadt: Klang, Abstand in Metern, Lautstaerke. Untertitel: cue.<schluessel> */
export const REGION: Record<number, [string, number, number, string][]> = {
  ...REGION_N,
  1: [
    ['rail_far', 46, 1.5, 'coaltrain'],
    ['dog_0', 34, 1.1, 'dogs'],
    ['wires', 24, 0.9, 'wires'],
  ],
  2: [
    ['engine_far', 40, 1.5, 'smelter'],
    ['chain', 30, 0.9, 'crane'],
    ['wires', 22, 1.1, 'wires'],
  ],
  3: [
    ['gull_0', 26, 1, 'gulls'],
    ['chain', 32, 1.1, 'anchor'],
    ['rail_far', 50, 1.2, 'freight'],
  ],
  4: [
    ['bell_far', 48, 1.1, 'bell'],
    ['gull_1', 34, 0.8, 'gulls'],
    ['bayan_0', 30, 0.5, 'bayan'],
  ],
  5: [
    ['bayan_1', 34, 0.5, 'bayan'],
    ['rail_far', 48, 1.3, 'freight'],
    ['crow_0', 26, 0.9, 'crows'],
  ],
  6: [
    ['hammer_1', 34, 1.1, 'forge'],
    ['rail_far', 42, 1.4, 'coaltrain'],
    ['dog_1', 30, 1, 'dogs'],
  ],
  7: [
    ['rail_far', 40, 1.5, 'transsib'],
    ['crow_1', 24, 0.9, 'crows'],
    ['bell_far', 50, 0.8, 'bell'],
  ],
  8: [
    ['wires', 26, 1.2, 'wires'],
    ['dog_0', 36, 1.2, 'dogs'],
    ['chop_1', 34, 0.9, 'wood'],
  ],
  9: [
    ['gull_1', 24, 1, 'gulls'],
    ['chain', 28, 1.1, 'anchor'],
    ['engine_far', 38, 1.2, 'ferry'],
  ],
  10: [
    ['engine_far', 34, 1.3, 'limousine'],
    ['bell_far', 46, 1, 'chimes'],
    ['crow_0', 26, 0.8, 'crows'],
  ],
  11: [
    ['crickets', 12, 0.7, 'crickets'],
    ['gull_0', 30, 0.8, 'gulls'],
    ['bayan_0', 32, 0.45, 'bayan'],
  ],
  12: [
    ['dog_1', 30, 1, 'dogs'],
    ['crickets', 12, 0.6, 'crickets'],
    ['bell_far', 42, 1, 'bell'],
  ],
  13: [
    ['rail_far', 34, 1.6, 'freight'],
    ['wheel_tap', 24, 0.9, 'axles'],
    ['crow_1', 26, 0.8, 'crows'],
  ],
  14: [
    ['gull_0', 24, 1, 'gulls'],
    ['chain', 30, 1.1, 'anchor'],
    ['bayan_1', 28, 0.5, 'bayan'],
  ],
  15: [
    ['crickets', 12, 0.8, 'crickets'],
    ['dog_0', 34, 1, 'dogs'],
    ['engine_far', 36, 1.2, 'tractor'],
  ],
  16: [
    ['tram_bell', 26, 0.9, 'trambell'],
    ['bell_far', 40, 1, 'bell'],
    ['engine_far', 44, 0.9, 'barge'],
  ],
  17: [
    ['wires', 22, 1.2, 'wires'],
    ['dog_0', 34, 1.1, 'dogs'],
    ['rail_far', 40, 1.4, 'freight'],
  ],
  18: [
    ['far_clank_0', 24, 1.1, 'clank'],
    ['rail_far', 36, 1.4, 'freight'],
    ['hammer_1', 30, 1, 'forge'],
  ],
};
