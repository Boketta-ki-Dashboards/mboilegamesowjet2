import type { L10n } from '../levels/types';
/** Andenken der Zusatznaechte: haengen am Lampenriemen, rein kosmetisch und ohne jeden Vorteil. */
export interface Charm {
  level: number;
  name: L10n;
  /** Woher es stammt */ note: L10n;
  /** Farbe des Anhaengers und Form */ tint: number;
  shape: 'tag' | 'bell' | 'leaf' | 'anchor' | 'tile';
}
const T = (de: string, en: string, ru: string): L10n => ({ de, en, ru });
export const CHARMS: readonly Charm[] = [
  {
    level: 11,
    name: T('Zimmeranhänger', 'Room tag', 'Бирка от ключа'),
    note: T(
      'Messing, ohne Nummer. Hing in Sotschi am leeren Haken.',
      'Brass, no number. It hung on the empty hook in Sochi.',
      'Латунь без номера. Висела в Сочи на пустом крючке.',
    ),
    tint: 0xb9924a,
    shape: 'tag',
  },
  {
    level: 12,
    name: T('Kleine Glocke', 'Little bell', 'Колокольчик'),
    note: T(
      'Der Klöppel fehlt. Vom Schaltkasten der Seilbahn in Tbilissi.',
      'The clapper is missing. From the cable car switch box in Tbilisi.',
      'Без язычка. С пульта канатной дороги в Тбилиси.',
    ),
    tint: 0xa8763a,
    shape: 'bell',
  },
  {
    level: 13,
    name: T('Kastanienblatt', 'Chestnut leaf', 'Каштановый лист'),
    note: T(
      'Aus Blech gestanzt. Lag in Kiew unter der falschen Anzeigetafel.',
      'Punched from tin. It lay beneath the wrong departure board in Kyiv.',
      'Штамповка из жести. Лежал в Киеве под неверным табло.',
    ),
    tint: 0x5d7f3a,
    shape: 'leaf',
  },
  {
    level: 14,
    name: T('Anker', 'Anchor', 'Якорёк'),
    note: T(
      'Gusseisen, eine Spitze abgebrochen. Vom Haken des Krans in Odessa.',
      'Cast iron, one tip broken off. From the crane hook in Odesa.',
      'Чугун, один рог отломан. С крюка крана в Одессе.',
    ),
    tint: 0x55606a,
    shape: 'anchor',
  },
  {
    level: 15,
    name: T('Blaue Kachel', 'Blue tile', 'Синий изразец'),
    note: T(
      'Ein Splitter mit weißem Stern. Vom trockenen Brunnen in Taschkent.',
      'A shard with a white star. From the dry fountain in Tashkent.',
      'Осколок с белой звездой. От сухого фонтана в Ташкенте.',
    ),
    tint: 0x2c5fa0,
    shape: 'tile',
  },
];
export const charmOf = (n: number): Charm | undefined => CHARMS.find((q) => q.level === n);
