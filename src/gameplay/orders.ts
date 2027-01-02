import type { Opt } from '../story/ask';

/** Vier Auftraege an Mischa. Reihenfolge = Zahlentasten bzw. Steuerkreuz; Bedeutung in friend.ts. */
export const ORDERS: Opt[] = [
  { t: { de: 'Komm mit.', en: 'Come with me.', ru: 'Пойдём со мной.' } },
  { t: { de: 'Bleib hier.', en: 'Stay here.', ru: 'Жди здесь.' } },
  { t: { de: 'Versteck dich.', en: 'Hide.', ru: 'Спрячься.' } },
  { t: { de: 'Pass auf dich auf.', en: 'Look after yourself.', ru: 'Береги себя.' } },
];
/** Seine Antwort; ohne Aufnahme erscheint sie als Untertitel */
export const ORDER_LINE = ['NEU_05', 'NEU_06', 'NEU_07', 'NEU_08'];
