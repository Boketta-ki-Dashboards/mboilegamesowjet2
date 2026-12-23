import type { LevelDef, L10n } from './types';
export interface LevelEntry { num: number; id: string; slug: string; city: L10n; load: () => Promise<LevelDef> }
const E = (num: number, slug: string, de: string, en: string, ru: string, load: () => Promise<LevelDef>): LevelEntry => ({ num, id: `l${String(num).padStart(2, '0')}`, slug, city: { de, en, ru }, load });
/** Reihenfolge der Kampagne. Jede Stadt ist ein eigener, dynamisch geladener Chunk. */
export const LEVELS: LevelEntry[] = [
  E(1, '01-vorkuta', 'Workuta', 'Vorkuta', 'Воркута', () => import('./01-vorkuta/level').then((m) => m.level)),
];
export const LEVEL_COUNT = 10;
