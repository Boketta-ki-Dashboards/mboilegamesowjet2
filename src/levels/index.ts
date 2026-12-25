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
