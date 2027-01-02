import type { L10n } from '../levels/types';

/** Was in die Umhaengetasche passt (0.17, Auftrag §3 und §4). Alle Werte an einer Stelle. */
export type ItemId = 'battery' | 'cell50' | 'ration' | 'tonic' | 'protein' | 'cracker' | 'pradio' | 'felt' | 'thermos' | 'fuse';
export type FxId = 'ration' | 'tonic' | 'protein' | 'felt' | 'thermos';
const T = (de: string, en: string, ru: string): L10n => ({ de, en, ru });
export interface ItemDef {
  /** Stapelgrenze */ max: number;
  /** Sekunden, bis die Wirkung eintritt: so lange sind die Haende beschaeftigt */ use: number;
  rarity: 'common' | 'rare' | 'epic';
  name: L10n;
  /** Was drauf steht */ label: string;
  effect: L10n;
  text: L10n;
}
export const ITEM: Record<ItemId, ItemDef> = {
  battery: {
    max: 3,
    use: 1.2,
    rarity: 'common',
    name: T('Ersatzbatterie', 'Spare battery', 'Запасная батарейка'),
    label: 'КРОНА 9 В',
    effect: T('Lampe +38 %', 'Torch +38%', 'Фонарь +38 %'),
    text: T(
      'Flache Batterie mit Blechmantel. Passt in jede Dienstlampe.',
      'A flat battery in a tin jacket. Fits any service torch.',
      'Плоская батарейка в жестяном корпусе. Подходит к любому фонарю.',
    ),
  },
  cell50: {
    max: 1,
    use: 1.2,
    rarity: 'rare',
    name: T('Militärbatterie', 'Military battery', 'Армейская батарея'),
    label: 'МО СССР',
    effect: T('Lampe +60 %', 'Torch +60%', 'Фонарь +60 %'),
    text: T(
      'Aus Armeebeständen, schwer und verlässlich. Gehört dir nicht.',
      'From army stock, heavy and reliable. Not yours to have.',
      'Из армейских запасов, тяжёлая и надёжная. Не твоя.',
    ),
  },
  ration: {
    max: 2,
    use: 1.7,
    rarity: 'common',
    name: T('Feldration', 'Field ration', 'Сухой паёк'),
    label: 'СУХОЙ ПАЁК № 4',
    effect: T(
      'Ausdauer +55 %, 25 s lang erholst du dich schneller',
      'Stamina +55%, recover faster for 25 s',
      'Выносливость +55 %, 25 с быстрее отдых',
    ),
    text: T(
      'Hartkeks, Zucker, Tee. Auf der Verpackung steht ein Datum von vor acht Jahren.',
      'Hardtack, sugar, tea. The date on the wrapper is eight years old.',
      'Галеты, сахар, чай. На упаковке дата восьмилетней давности.',
    ),
  },
  tonic: {
    max: 2,
    use: 1.5,
    rarity: 'common',
    name: T('Tonikum „Sajany“', '“Sayany” tonic', 'Тоник «Саяны»'),
    label: 'САЯНЫ',
    effect: T('14 s lang 12 % schneller rennen', 'Sprint 12% faster for 14 s', '14 с бег быстрее на 12 %'),
    text: T(
      'Limonade mit Wurzelauszug, in der Glasflasche. Hält wach, wenn man wach bleiben muss.',
      'Lemonade with root extract, in a glass bottle. Keeps you awake when you have to be.',
      'Лимонад с экстрактом левзеи в стеклянной бутылке. Бодрит, когда спать нельзя.',
    ),
  },
  protein: {
    max: 1,
    use: 1.6,
    rarity: 'rare',
    name: T('Sportnahrung', 'Athlete’s mix', 'Спортивное питание'),
    label: 'БЕЛОК · СПОРТ',
    effect: T('9 s lang 10 % schneller und ausdauernder', 'Faster and fitter by 10% for 9 s', '9 с: скорость и выносливость +10 %'),
    text: T(
      'Dose aus einem Sportinternat. Das Pulver ist für die Auswahl bestimmt.',
      'A tin from a sports boarding school. The powder is meant for the national squad.',
      'Банка из спортинтерната. Порошок предназначен для сборной.',
    ),
  },
  cracker: {
    max: 3,
    use: 0.35,
    rarity: 'common',
    name: T('Knallkörper', 'Firecracker', 'Петарда'),
    label: 'ХЛОПУШКА',
    effect: T(
      'Werfen: lenkt ab, kurz nach dem Aufprall',
      'Throw: distracts, shortly after landing',
      'Бросить: отвлекает вскоре после падения',
    ),
    text: T(
      'Selbst gedreht, mit Zündschnur. Wer immer dieselbe Ecke nimmt, täuscht bald niemanden mehr.',
      'Home-made, with a fuse. Use the same corner twice and you will fool no one.',
      'Самодельная, с фитилём. Кто бросает в один и тот же угол, скоро никого не обманет.',
    ),
  },
  pradio: {
    max: 1,
    use: 0.9,
    rarity: 'rare',
    name: T('Taschenradio', 'Pocket radio', 'Карманный приёмник'),
    label: 'НЕЙВА',
    effect: T('Hinstellen: spielt nach 4 s, 16 s lang', 'Set down: plays after 4 s, for 16 s', 'Поставить: через 4 с играет 16 с'),
    text: T(
      'Der Drehknopf klemmt auf voller Lautstärke. Genau das brauchst du.',
      'The dial is stuck on full volume. Exactly what you need.',
      'Ручку заело на полной громкости. То, что нужно.',
    ),
  },
  felt: {
    max: 1,
    use: 1.4,
    rarity: 'rare',
    name: T('Filzsohlen', 'Felt soles', 'Войлочные стельки'),
    label: 'ВОЙЛОК',
    effect: T('20 s lang sind Schritte kaum zu hören', 'Footsteps barely audible for 20 s', '20 с шаги почти не слышны'),
    text: T(
      'Zum Überziehen, aus einem Museum mit Parkettboden. Reißen schnell.',
      'Slip-ons from a museum with parquet floors. They tear quickly.',
      'Надеваются поверх обуви, из музея с паркетом. Быстро рвутся.',
    ),
  },
  thermos: {
    max: 1,
    use: 1.8,
    rarity: 'rare',
    name: T('Thermoskanne', 'Thermos flask', 'Термос'),
    label: 'ЧАЙ',
    effect: T(
      'Ausdauer voll, 45 s lang trifft dich ein Geist nur halb',
      'Stamina full, ghost shock halved for 45 s',
      'Полная выносливость, 45 с шок вдвое слабее',
    ),
    text: T(
      'Noch warm. Jemand hat sie für die Nachtschicht gefüllt.',
      'Still warm. Somebody filled it for the night shift.',
      'Ещё тёплый. Кто-то наполнил его для ночной смены.',
    ),
  },
  fuse: {
    max: 2,
    use: 0.3,
    rarity: 'rare',
    name: T('Sicherung', 'Fuse', 'Предохранитель'),
    label: 'ПН-2 25 А',
    effect: T(
      'In einen Sicherungskasten: Notlicht hält Geister fern, eine Wohnung im Haus geht auf',
      'For a fuse box: emergency light keeps ghosts away, one flat in the house unlocks',
      'В электрощит: аварийный свет отпугивает призраков, одна квартира открывается',
    ),
    text: T(
      'Porzellan, unversehrt. Solche fehlen in jedem zweiten Kasten.',
      'Porcelain, intact. Every other box is missing one.',
      'Фарфоровый, целый. В каждом втором щите такого не хватает.',
    ),
  },
};
export const ITEMS = Object.keys(ITEM) as ItemId[];
/** Stellwerte der Wirkungen. Dauer in Sekunden, Anteile als Faktor oder Zuschlag. */
export const FX = {
  /** Ladung je Schwierigkeit; in der Spanne des Auftrags (35 bis 40) */ battery: { easy: 40, normal: 38, hard: 35 },
  cell50: 60,
  /** Unter dieser Ladung ist noch Platz fuer eine Batterie */ room: 97,
  ration: { now: 0.55, regen: 1.35, t: 25 },
  tonic: { sprint: 1.12, t: 14 },
  protein: { speed: 1.1, stamina: 1.1, t: 9 },
  felt: { steps: 0.4, t: 20 },
  thermos: { now: 1, shock: 0.5, t: 45 },
  /** Dauerhaftes und Voruebergehendes zusammen nie schneller als das */ cap: 1.18,
  cracker: {
    /** Wurf: vorwaerts und aufwaerts in m/s */ throw: [7.5, 2.6],
    /** Sekunden vom Wurf bis zum Knall */ fuse: 1.6,
    /** Hoerweite */ loud: 34,
    /** Wirkung beim ersten, zweiten und jedem weiteren Mal im selben Umkreis */ fade: [1, 0.5, 0.15],
    near: 13,
  },
  pradio: { wait: 4, t: 16, loud: 24, every: 3 },
};
export const SLOTS = 8;
export const QUICK = 3;
export const isItem = (k: unknown): k is ItemId => typeof k === 'string' && k in ITEM;
