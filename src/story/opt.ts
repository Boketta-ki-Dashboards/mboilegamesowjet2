import type { L10n } from '../levels/types';
import type { Opt } from './ask';

/** Bausteine fuer Antworten; gemeinsam fuer ask.ts und street.ts */
export const T = (de: string, en: string, ru: string): L10n => ({ de, en, ru });
export const ok = (de: string, en: string, ru: string, say?: Opt['say'], then?: string): Opt => ({
    t: T(de, en, ru),
    say,
    ...(then ? { then } : {}),
  }),
  odd = (de: string, en: string, ru: string, x: Partial<Opt> = {}): Opt => ({ t: T(de, en, ru), tone: 'odd', ...x }),
  rude = (de: string, en: string, ru: string): Opt => ({ t: T(de, en, ru), tone: 'rude' });
export const MIND = rude('Das geht Sie nichts an.', "That's none of your business.", 'Это вас не касается.');
