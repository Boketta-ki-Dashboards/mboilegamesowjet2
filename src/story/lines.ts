import data from './lines.json';
import type { Lang } from '../levels/types';
import { SILENT } from './silent';
import { SILENT16 } from './silent16';
import { LINES17 } from './street17';
import { CITIES17 } from './cities17';
import { LINES_N } from './supplement';
import { HOME17 } from './tenants17';
import { CZECH } from './czech';

/**
 * Sprachmanifest: einzige Quelle fuer Untertitel, Klangdateien und den Export (tools/voice/export.mjs).
 * Ob ein Satz wirklich als Aufnahme vorliegt, steht in public/assets/audio/voice.json; ohne Aufnahme bleibt er Untertitel.
 */
export interface Line {
  id: string;
  voice: string;
  ru: string;
  de: string;
  en: string;
  /** Tschechische Fassung fuer Prag */ cs?: string;
}
export const LINES: readonly Line[] = data.lines;
const byId = new Map(
  [...LINES, ...SILENT, ...SILENT16, ...LINES17, ...HOME17, ...CITIES17, ...LINES_N].map((l) => [
    l.id,
    CZECH[l.id] ? { ...l, cs: CZECH[l.id] } : l,
  ]),
);
/** In Prag spricht man Tschechisch; nur Mischa bleibt beim Russischen. */
export const czech = (l: Line, city: number): string | undefined => (city === 16 && l.voice !== 'mischa' ? l.cs : undefined);
export const line = (id: string): Line => {
  const l = byId.get(id);
  if (!l) throw new Error('Unbekannte Sprachzeile ' + id);
  return l;
};
export type Answer = keyof typeof data.answers;
export const answer = (a: Answer, l: Lang): string => data.answers[a][l];
export const answerRu = (a: Answer): string => data.answers[a].ru;
