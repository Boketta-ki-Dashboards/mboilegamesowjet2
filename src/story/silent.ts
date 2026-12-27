import type { Line } from './lines';
/**
 * Saetze aus 0.14 ohne Aufnahme: Sie erscheinen nur als Untertitel, dazu Atem, Schritte oder ein Funkklick. Text, Regie und
 * Zeichenzahl fuer eine spaetere Aufnahme stehen in tools/voice/reststimmen.json; ein Test haelt beide Listen gleich.
 */
export const SILENT: readonly Line[] = [
  { id: 'NEU_01', voice: 'frau', ru: 'Вы на смену или домой?', de: 'Zur Schicht oder nach Hause?', en: 'To your shift or home?' },
  {
    id: 'NEU_02',
    voice: 'kgb',
    ru: 'Вы же сказали, что идёте домой.',
    de: 'Sie sagten doch, Sie gehen nach Hause.',
    en: 'You said you were going home.',
  },
  {
    id: 'NEU_03',
    voice: 'zeuge',
    ru: 'Он там, в шкафу!',
    de: 'Er ist da drin, im Schrank!',
    en: 'He is in there, in the locker!',
  },
  { id: 'NEU_04', voice: 'miliz', ru: 'Здесь никого нет.', de: 'Hier ist niemand.', en: 'Nobody here.' },
  { id: 'NEU_05', voice: 'mischa', ru: 'Я за тобой.', de: 'Ich komme mit.', en: 'I am right behind you.' },
  { id: 'NEU_06', voice: 'mischa', ru: 'Подожду здесь.', de: 'Ich warte hier.', en: 'I will wait here.' },
  { id: 'NEU_07', voice: 'mischa', ru: 'Спрячусь во дворе.', de: 'Ich verstecke mich im Hof.', en: 'I will hide in the yard.' },
  { id: 'NEU_08', voice: 'mischa', ru: 'Я сам доберусь.', de: 'Ich schaffe es allein.', en: 'I will manage on my own.' },
  {
    id: 'NEU_09',
    voice: 'mischa',
    ru: 'Он меня видит! Помоги!',
    de: 'Er sieht mich! Hilf mir!',
    en: 'He sees me! Help me!',
  },
  {
    id: 'NEU_10',
    voice: 'frau',
    ru: 'Здесь человека убили. Вы что-нибудь видели?',
    de: 'Hier wurde jemand umgebracht. Haben Sie etwas gesehen?',
    en: 'Someone was killed here. Did you see anything?',
  },
];
