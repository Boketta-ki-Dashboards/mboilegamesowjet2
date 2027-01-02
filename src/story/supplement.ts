import type { Line } from './lines';
import type { Doc } from './homes';
import type { Scene16 } from './everyday';
import type { L10n } from '../levels/types';

/** Inhalte der Staedte aus dem Nachtrag 0.17: Omsk (19), Kasan (20). Zeilen ohne Aufnahme, bis Niklas sie freigibt. */
const T = (de: string, en: string, ru: string): L10n => ({ de, en, ru }),
  L = (id: string, voice: string, ru: string, de: string, en: string): Line => ({ id, voice, ru, de, en });
export const LINES_N: Line[] = [
  L(
    'OMS_01',
    'pendler',
    'Слышишь, провода запели? Через минуту ничего не увидишь.',
    'Hörst du die Leitungen singen? In einer Minute siehst du nichts mehr.',
    'Hear the wires singing? In a minute you won’t see a thing.',
  ),
  L(
    'OMS_02',
    'frau',
    'В буран держитесь фонарей. И не выходите на лёд одна.',
    'Im Sturm halten Sie sich an die Laternen. Und gehen Sie nicht allein aufs Eis.',
    'In the storm, keep to the lamps. And do not go out on the ice alone.',
  ),
  L(
    'OMS_03',
    'pendler',
    'Он идёт по следам. Я видел, как он присел у твоих.',
    'Er geht den Spuren nach. Ich habe gesehen, wie er sich über deine gebeugt hat.',
    'He follows tracks. I saw him bend down over yours.',
  ),
  L(
    'OMS_04',
    'frau',
    'Снег всё заметёт. К утру нас здесь и не было.',
    'Der Schnee deckt alles zu. Morgen früh waren wir nie hier.',
    'The snow covers everything. By morning we were never here.',
  ),
  L(
    'KAS_01',
    'pendler',
    'Улицу перекрыли. Минут пять назад. Идите через двор.',
    'Die Straße ist gesperrt. Seit fünf Minuten. Gehen Sie durch den Hof.',
    'They have closed the street. Five minutes ago. Go through the yard.',
  ),
  L(
    'KAS_02',
    'frau',
    'Сейчас они снимутся и перейдут к Кремлю. Подождите.',
    'Gleich ziehen sie ab und gehen zum Kreml. Warten Sie.',
    'They will move on to the Kremlin any moment. Wait.',
  ),
  L(
    'KAS_03',
    'pendler',
    'Этого города нет на карте. И вас в нём нет.',
    'Diese Stadt steht auf keiner Karte. Und Sie sind nicht hier.',
    'This city is on no map. And you are not in it.',
  ),
  L(
    'KAS_04',
    'frau',
    'Говорите тише. Здесь все кому-то пишут.',
    'Sprechen Sie leiser. Hier schreibt jeder an jemanden.',
    'Keep your voice down. Everybody here writes to somebody.',
  ),
  // Funk der beweglichen Kontrollstellen
  L(
    'KAS_11',
    'miliz',
    'Пост снимается. Следующая точка — Кремль.',
    'Posten rückt ab. Nächster Punkt: Kreml.',
    'Post moving off. Next point: the Kremlin.',
  ),
  L(
    'KAS_12',
    'miliz',
    'Пост снимается. Следующая точка — улица Баумана.',
    'Posten rückt ab. Nächster Punkt: Baumanstraße.',
    'Post moving off. Next point: Bauman street.',
  ),
  L(
    'KAS_13',
    'miliz',
    'Пост снимается. Следующая точка — Чёрное озеро.',
    'Posten rückt ab. Nächster Punkt: Schwarzer See.',
    'Post moving off. Next point: the Black Lake.',
  ),
  L(
    'KAS_14',
    'miliz',
    'Пост снимается. Следующая точка — мост через Булак.',
    'Posten rückt ab. Nächster Punkt: Kanalbrücke.',
    'Post moving off. Next point: the canal bridge.',
  ),
  L(
    'KAS_15',
    'miliz',
    'Пост снимается. Следующая точка — университет.',
    'Posten rückt ab. Nächster Punkt: Universität.',
    'Post moving off. Next point: the university.',
  ),
];
export const DOCS_N: Doc[] = [
  {
    id: 'N19',
    city: 19,
    title: T('Anlage I: Der Wetterposten', 'Annex I: The weather post', 'Приложение И: Метеопост'),
    text: T(
      '„Neun Stürme im Dezember. Nach jedem fehlte eine Spur, die hätte da sein müssen. Der Posten empfiehlt, bei Sturm nicht zu zählen.“',
      '“Nine storms in December. After each one a track was missing that should have been there. The post advises against counting during storms.”',
      '«Девять буранов за декабрь. После каждого не хватало следа, который должен был остаться. Пост рекомендует во время бурана не считать»',
    ),
  },
  {
    id: 'N20',
    city: 20,
    title: T('Anlage K: Die Stadt ohne Eintrag', 'Annex K: The city without an entry', 'Приложение К: Город без записи'),
    text: T(
      '„In Kasan wurden nie Plakate gehängt. Trotzdem sind neun verzeichnet. Der Mann, der sie abnimmt, steht seit 1952 auf unserer Liste.“',
      '“No posters were ever put up in Kazan. Nine are on record all the same. The man taking them down has been on our list since 1952.”',
      '«В Казани плакатов никогда не вешали. Тем не менее их числится девять. Человек, который их снимает, стоит в нашем списке с 1952 года»',
    ),
  },
];
/** Strassenszenen, gebaut wie die uebrigen in everyday.ts */
export const SCENES_N: Scene16[] = [
  {
    id: 'strasseraeumen',
    city: 19,
    at: 'road',
    name: T('Frauen räumen die Schienen frei', 'Women clear the tram rails', 'Женщины чистят трамвайные пути'),
    cast: [
      {
        k: 'woman',
        p: [0.4, 1.6],
        do: [
          ['sweep', 9, { f: [2, 0], tool: 'broom' }],
          ['go', 2.4, 1.8],
          ['sweep', 8, { f: [4, 0], tool: 'broom' }],
          ['go', 0.4, 1.6],
        ],
      },
      {
        k: 'woman',
        p: [3.6, 2.2],
        do: [
          ['shovel', 9, { f: [5, 0.4], tool: 'shovel' }],
          ['warm', 5, { f: [0.4, 1.6] }],
        ],
      },
    ],
    sound: ['chop_1', 2.6],
  },
  {
    id: 'walenkiabend',
    city: 19,
    at: 'front0',
    name: T('Der Filzmacher raucht vor der Tür', 'The felt maker smokes at his door', 'Пимокат курит у двери'),
    things: [['steam', 1.9, 1.6, 1]],
    cast: [
      {
        k: 'worker',
        p: [0.6, 2.4],
        do: [
          ['smoke', 12, { f: [2.4, 3] }],
          ['argue', 5, { f: [2.4, 3] }],
        ],
      },
      {
        k: 'miner',
        p: [2.4, 3],
        do: [
          ['listen', 8, { f: [0.6, 2.4] }],
          ['warm', 7, { f: [1.9, 1.6] }],
        ],
      },
    ],
  },
  {
    id: 'holzhacken19',
    city: 19,
    at: 'back1',
    name: T('Holz für die Nacht', 'Wood for the night', 'Дрова на ночь'),
    things: [['log', 1.6, 2, 1]],
    cast: [
      {
        k: 'man',
        p: [1.6, 2.9],
        do: [
          ['chop', 10, { f: [1.6, 2], tool: 'axe' }],
          ['wipe', 4, { f: [0, 4] }],
        ],
      },
    ],
    loud: 10,
    sound: ['chop_0', 2.1],
  },
  {
    id: 'teekasan',
    city: 20,
    at: 'front0',
    name: T('Tee im Stehen', 'Tea on the doorstep', 'Чай на пороге'),
    things: [['steam', 1.5, 2.5, 1]],
    cast: [
      {
        k: 'man',
        p: [0.6, 2.7],
        do: [
          ['drink', 11, { f: [1.5, 2.5], tool: 'cup' }],
          ['argue', 6, { f: [2.5, 2.8] }],
        ],
      },
      {
        k: 'woman',
        p: [2.5, 2.8],
        do: [
          ['drink', 9, { f: [1.5, 2.5], tool: 'cup' }],
          ['listen', 7, { f: [0.6, 2.7] }],
        ],
      },
    ],
  },
  {
    id: 'buecherkisten',
    city: 20,
    at: 'front1',
    name: T('Jemand trägt Bücher fort, ehe es hell wird', 'Someone carries books away before dawn', 'Кто-то выносит книги до рассвета'),
    things: [['crates', 2.2, 1.6, 2]],
    cast: [
      {
        k: 'clerk',
        p: [0.4, 2.2],
        do: [
          ['go', 2.2, 2.6],
          ['lift', 1.6, { f: [2.2, 1.6], add: [0, -1] }],
          ['go', -2, 3.4, 'case'],
          ['wait', 6, { f: [0, 6] }],
          ['go', 2.2, 2.6],
          ['lift', 1.4, { f: [2.2, 1.6], add: [0, 1] }],
        ],
      },
    ],
  },
  {
    id: 'glaetteis',
    city: 20,
    at: 'road',
    name: T('Ein Hausmeister streut Asche auf das Eis', 'A caretaker spreads ash on the ice', 'Дворник посыпает лёд золой'),
    cast: [
      {
        k: 'worker',
        p: [0.4, 1.4],
        do: [
          ['sweep', 7, { f: [1, 0], tool: 'bucket' }],
          ['go', 3, 1.6],
          ['sweep', 7, { f: [4, 0], tool: 'bucket' }],
          ['smoke', 9, { f: [3, 6] }],
          ['go', 0.4, 1.4],
        ],
      },
    ],
  },
];
export const REGION_N: Record<number, [string, number, number, string][]> = {
  19: [
    ['wires', 24, 1.1, 'wires'],
    ['dog_1', 34, 1, 'dogs'],
    ['tram_bell', 30, 0.8, 'trambell'],
  ],
  20: [
    ['bell_far', 46, 0.9, 'bell'],
    ['tram_bell', 30, 0.8, 'trambell'],
    ['dog_0', 38, 1, 'dogs'],
  ],
};
