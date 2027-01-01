import type { LevelDef, L10n } from './types';
import type { RuleId } from '../gameplay/night';
export interface LevelEntry {
  num: number;
  id: string;
  slug: string;
  city: L10n;
  /** Der eine Satz auf dem Kapitelblatt und die Regel dazu */ motto: L10n;
  rule: RuleId;
  load: () => Promise<LevelDef>;
}
/** Name in der Landessprache: sowjetische Staedte russisch, Prag tschechisch */
export const native = (q: { num: number; city: L10n }): string => (q.num === 16 ? 'Praha' : q.city.ru);
const E = (
  num: number,
  slug: string,
  de: string,
  en: string,
  ru: string,
  rule: RuleId,
  motto: [string, string, string],
  load: () => Promise<LevelDef>,
): LevelEntry => ({
  num,
  id: `l${String(num).padStart(2, '0')}`,
  slug,
  city: { de, en, ru },
  rule,
  motto: { de: motto[0], en: motto[1], ru: motto[2] },
  load,
});
/** Reihenfolge der Kampagne. Jede Stadt ist ein eigener, dynamisch geladener Chunk. */
export const LEVELS: LevelEntry[] = [
  E(
    1,
    '01-vorkuta',
    'Workuta',
    'Vorkuta',
    'Воркута',
    'prints',
    ['Lass deine Spur auf dem Asphalt enden.', 'Let your tracks end on the asphalt.', 'Пусть твой след оборвётся на асфальте.'],
    () => import('./01-vorkuta/level').then((m) => m.level),
  ),
  E(
    2,
    '02-norilsk',
    'Norilsk',
    'Norilsk',
    'Норильск',
    'valve',
    [
      'Dreh das Ventil auf und verschwinde aus dem Dampf.',
      'Open the valve and vanish from the steam.',
      'Открой вентиль и исчезни из пара.',
    ],
    () => import('./02-norilsk/level').then((m) => m.level),
  ),
  E(
    3,
    '03-murmansk',
    'Murmansk',
    'Murmansk',
    'Мурманск',
    'horn',
    ['Lauf, wenn das Horn ertönt.', 'Run when the horn sounds.', 'Беги, когда гудит гудок.'],
    () => import('./03-murmansk/level').then((m) => m.level),
  ),
  E(
    4,
    '04-leningrad',
    'Leningrad',
    'Leningrad',
    'Ленинград',
    'bridges',
    ['Zeig ihm die falsche Brücke.', 'Show him the wrong bridge.', 'Покажи ему не тот мост.'],
    () => import('./04-leningrad/level').then((m) => m.level),
  ),
  E(
    5,
    '05-volgograd',
    'Wolgograd',
    'Volgograd',
    'Волгоград',
    'sweep',
    ['Überquere den Platz hinter dem Licht.', 'Cross the square behind the light.', 'Пересеки площадь вслед за лучом.'],
    () => import('./05-volgograd/level').then((m) => m.level),
  ),
  E(
    6,
    '06-sverdlovsk',
    'Swerdlowsk',
    'Sverdlovsk',
    'Свердловск',
    'alarm',
    ['Schick ihn zum falschen Werkstor.', 'Send him to the wrong works gate.', 'Отправь его не к тем воротам.'],
    () => import('./06-sverdlovsk/level').then((m) => m.level),
  ),
  E(
    7,
    '07-novosibirsk',
    'Nowosibirsk',
    'Novosibirsk',
    'Новосибирск',
    'crowd',
    ['Geh im Takt der Schicht.', 'Walk in step with the shift.', 'Иди в такт смене.'],
    () => import('./07-novosibirsk/level').then((m) => m.level),
  ),
  E(
    8,
    '08-magadan',
    'Magadan',
    'Magadan',
    'Магадан',
    'gusts',
    ['Lies den Wind an den Leitungen.', 'Read the wind in the wires.', 'Читай ветер по проводам.'],
    () => import('./08-magadan/level').then((m) => m.level),
  ),
  E(
    9,
    '09-vladivostok',
    'Wladiwostok',
    'Vladivostok',
    'Владивосток',
    'heights',
    ['Verwechsle Nähe nicht mit derselben Etage.', 'Don’t mistake nearness for the same level.', 'Рядом — ещё не значит на том же этаже.'],
    () => import('./09-vladivostok/level').then((m) => m.level),
  ),
  E(
    10,
    '10-moscow',
    'Moskau',
    'Moscow',
    'Москва',
    'archive',
    ['Finde heraus, wer heute Dienst hat.', 'Find out who is on duty tonight.', 'Узнай, кто сегодня на посту.'],
    () => import('./10-moscow/level').then((m) => m.level),
  ),
];
export const LEVEL_COUNT = 10;
/** Zusatzkampagne „Acht Naechte ausser Plan“: eigene Nummern 11 bis 18, im Spiel 01/08 bis 08/08. */
export const EXTRA_FIRST = 11;
export const EXTRA: LevelEntry[] = [
  E(
    11,
    '11-sochi',
    'Sotschi',
    'Sochi',
    'Сочи',
    'mirrors',
    ['Trau keinem Spiegel und zieh den Vorhang zu.', 'Trust no mirror and draw the curtain.', 'Не верь зеркалам и задёрни штору.'],
    () => import('./11-sochi/level').then((m) => m.level),
  ),
  E(
    12,
    '12-tbilisi',
    'Tbilissi',
    'Tbilisi',
    'Тбилиси',
    'cabin',
    [
      'Schick die Kabine voraus und nimm die Treppe.',
      'Send the car ahead and take the stairs.',
      'Отправь кабину вперёд, а сам иди по лестнице.',
    ],
    () => import('./12-tbilisi/level').then((m) => m.level),
  ),
  E(
    13,
    '13-kyiv',
    'Kiew',
    'Kyiv',
    'Киев',
    'platform',
    [
      'Die Tafel lügt. Lies, was von Hand geschrieben ist.',
      'The board lies. Read what is written by hand.',
      'Табло лжёт. Читай то, что написано от руки.',
    ],
    () => import('./13-kyiv/level').then((m) => m.level),
  ),
  E(
    14,
    '14-odesa',
    'Odessa',
    'Odesa',
    'Одесса',
    'pair',
    ['Zwei Beamte, aber nur eine Meldung.', 'Two officers, but only one report.', 'Их двое, но доклад один.'],
    () => import('./14-odesa/level').then((m) => m.level),
  ),
  E(
    15,
    '15-tashkent',
    'Taschkent',
    'Tashkent',
    'Ташкент',
    'shutters',
    ['Merk dir, welches Gitter schon unten ist.', 'Remember which shutters are already down.', 'Запомни, какие решётки уже опущены.'],
    () => import('./15-tashkent/level').then((m) => m.level),
  ),
  E(
    16,
    '16-prague',
    'Prag',
    'Prague',
    'Прага',
    'tram',
    ['Geh, solange die Bahn zwischen euch ist.', 'Go while the tram is between you.', 'Иди, пока между вами трамвай.'],
    () => import('./16-prague/level').then((m) => m.level),
  ),
  E(
    17,
    '17-ordzhonikidze',
    'Ordschonikidse',
    'Ordzhonikidze',
    'Орджоникидзе',
    'waves',
    ['Wer funkt, wird gefunden.', 'Whoever transmits is found.', 'Кто в эфире, того найдут.'],
    () => import('./17-ordzhonikidze/level').then((m) => m.level),
  ),
  E(18, '18-grozny', 'Grosny', 'Grozny', 'Грозный', 'steam', ['Der Lärm gehört dir.', 'The noise is yours.', 'Шум на твоей стороне.'], () =>
    import('./18-grozny/level').then((m) => m.level),
  ),
];
export const isExtra = (n: number): boolean => n >= EXTRA_FIRST;
export const entry = (n: number): LevelEntry | undefined => (isExtra(n) ? EXTRA[n - EXTRA_FIRST] : LEVELS[n - 1]);
/** Anzeige der Nummer: 3 / 10 oder 02 / 05 */
export const numberOf = (n: number): string =>
  isExtra(n) ? `${String(n - EXTRA_FIRST + 1).padStart(2, '0')} / 08` : `${String(n).padStart(2, '0')} / 10`;
