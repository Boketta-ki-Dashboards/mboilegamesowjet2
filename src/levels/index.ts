import type { LevelDef, L10n } from './types';
export interface LevelEntry {
  num: number;
  id: string;
  slug: string;
  city: L10n;
  load: () => Promise<LevelDef>;
}
const E = (num: number, slug: string, de: string, en: string, ru: string, load: () => Promise<LevelDef>): LevelEntry => ({
  num,
  id: `l${String(num).padStart(2, '0')}`,
  slug,
  city: { de, en, ru },
  load,
});
/** Reihenfolge der Kampagne. Jede Stadt ist ein eigener, dynamisch geladener Chunk. */
export const LEVELS: LevelEntry[] = [
  E(1, '01-vorkuta', 'Workuta', 'Vorkuta', 'Воркута', () => import('./01-vorkuta/level').then((m) => m.level)),
  E(2, '02-norilsk', 'Norilsk', 'Norilsk', 'Норильск', () => import('./02-norilsk/level').then((m) => m.level)),
  E(3, '03-murmansk', 'Murmansk', 'Murmansk', 'Мурманск', () => import('./03-murmansk/level').then((m) => m.level)),
  E(4, '04-leningrad', 'Leningrad', 'Leningrad', 'Ленинград', () => import('./04-leningrad/level').then((m) => m.level)),
  E(5, '05-volgograd', 'Wolgograd', 'Volgograd', 'Волгоград', () => import('./05-volgograd/level').then((m) => m.level)),
  E(6, '06-sverdlovsk', 'Swerdlowsk', 'Sverdlovsk', 'Свердловск', () => import('./06-sverdlovsk/level').then((m) => m.level)),
  E(7, '07-novosibirsk', 'Nowosibirsk', 'Novosibirsk', 'Новосибирск', () => import('./07-novosibirsk/level').then((m) => m.level)),
  E(8, '08-magadan', 'Magadan', 'Magadan', 'Магадан', () => import('./08-magadan/level').then((m) => m.level)),
  E(9, '09-vladivostok', 'Wladiwostok', 'Vladivostok', 'Владивосток', () => import('./09-vladivostok/level').then((m) => m.level)),
  E(10, '10-moscow', 'Moskau', 'Moscow', 'Москва', () => import('./10-moscow/level').then((m) => m.level)),
];
export const LEVEL_COUNT = 10;
