import type { L10n } from '../levels/types';
import type { StateTally } from './bureau';
import type { Level } from './suspicion';

/** Auszeichnungen der Ueberwachungsakte. Sie bleiben auch nach einer neuen Kampagne erhalten. */
export type AwardId = 'unsichtbar' | 'luegner' | 'staatsfeind' | 'entkommen' | 'niemand';
export interface Award {
  id: AwardId;
  /** Aufschrift des Stempels */ stamp: string;
  name: L10n;
  how: L10n;
}
const T = (de: string, en: string, ru: string): L10n => ({ de, en, ru });
export const AWARDS: readonly Award[] = [
  {
    id: 'unsichtbar',
    stamp: 'НЕ ЗАМЕЧЕН',
    name: T('Unsichtbar', 'Invisible', 'Невидимка'),
    how: T(
      'Kapitel ohne gemeldeten Vorfall abgeschlossen',
      'Finish a chapter without a single report',
      'Глава пройдена без единого донесения',
    ),
  },
  {
    id: 'luegner',
    stamp: 'ПРОВЕРЕН',
    name: T('Guter Lügner', 'Good liar', 'Хороший лжец'),
    how: T('Drei anspruchsvolle Kontrollen bestanden', 'Pass three demanding checks', 'Пройдены три сложные проверки'),
  },
  {
    id: 'staatsfeind',
    stamp: 'РОЗЫСК',
    name: T('Staatsfeind', 'Enemy of the state', 'Враг государства'),
    how: T('Kapitel bei höchstem Fahndungsdruck beendet', 'Finish a chapter at the highest alert', 'Глава окончена при полном розыске'),
  },
  {
    id: 'entkommen',
    stamp: 'СБЕЖАЛ',
    name: T('Entkommen', 'Got away', 'Вырвался'),
    how: T('Aus dem Griff eines Ermittlers befreit', "Break free from an investigator's grip", 'Вырваться из рук следователя'),
  },
  {
    id: 'niemand',
    stamp: 'МОЛЧАЛ',
    name: T('Niemandem vertrauen', 'Trust no one', 'Никому не верь'),
    how: T(
      'Kapitel ohne freiwilliges Bürgergespräch geschafft',
      'Finish a chapter without talking to anyone by choice',
      'Глава пройдена без единого разговора по своей воле',
    ),
  },
];
export const TOUGH = 3;
/** Was ein abgeschlossenes Kapitel einbringt. `tough` zaehlt anspruchsvolle Kontrollen ueber alle Kapitel. */
export function earned(t: StateTally, now: Level, tough: number): AwardId[] {
  const r: AwardId[] = [];
  if (t.reports === 0) r.push('unsichtbar');
  if (tough >= TOUGH) r.push('luegner');
  if (now === 5) r.push('staatsfeind');
  if (t.freed > 0) r.push('entkommen');
  if (t.free === 0) r.push('niemand');
  return r;
}
