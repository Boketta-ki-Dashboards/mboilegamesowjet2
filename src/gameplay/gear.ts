import type { L10n } from '../levels/types';
import type { PaperId } from '../story/ask';

/**
 * Ausruestung: zehn dauerhafte Belohnungen, eine je Kapitel. Zwei Plaetze, keiner stapelt sich mit sich selbst; Prozente
 * beziehen sich immer auf den Grundwert. Gewaehlt wird vor dem Start, danach steht sie fuer diesen Lauf fest.
 */
export type GearId = 'lunge' | 'wander' | 'reserve' | 'sohlen' | 'lauf' | 'handschuhe' | 'atem' | 'huelle' | 'kompass' | 'weste';
/** body = Faehigkeit oder Schuhe, kit = Zubehoer */
export type Slot = 'body' | 'kit';
export interface Gear {
  id: GearId;
  /** Kapitel, dessen Erstabschluss es freischaltet */ level: number;
  slot: Slot;
  name: L10n;
  /** Der tatsaechliche Effekt */ effect: L10n;
}
const T = (de: string, en: string, ru: string): L10n => ({ de, en, ru });
export const GEAR: readonly Gear[] = [
  {
    id: 'lunge',
    level: 1,
    slot: 'body',
    name: T('Sportlerlunge', 'Athlete’s lungs', 'Лёгкие спортсмена'),
    effect: T('+10 % Ausdauer', '+10% stamina', '+10 % выносливости'),
  },
  {
    id: 'wander',
    level: 2,
    slot: 'body',
    name: T('Wanderschuhe', 'Hiking boots', 'Походные ботинки'),
    effect: T(
      '+12 % Gehtempo; Sprint und Schleichen gleich',
      '+12% walking speed; sprint and sneak unchanged',
      '+12 % к шагу; бег и присед без изменений',
    ),
  },
  {
    id: 'reserve',
    level: 3,
    slot: 'kit',
    name: T('Reservebatterie', 'Spare battery', 'Запасная батарейка'),
    effect: T('Eine Ersatzbatterie mehr zu Beginn', 'One more spare battery at the start', 'Ещё одна запасная батарейка в начале'),
  },
  {
    id: 'sohlen',
    level: 4,
    slot: 'body',
    name: T('Weiche Sohlen', 'Soft soles', 'Мягкие подошвы'),
    effect: T('−15 % Hörweite deiner Schritte', '−15% hearing range of your steps', '−15 % слышимости шагов'),
  },
  {
    id: 'lauf',
    level: 5,
    slot: 'body',
    name: T('Laufschuhe', 'Running shoes', 'Беговые кеды'),
    effect: T('+10 % Sprinttempo', '+10% sprint speed', '+10 % к скорости бега'),
  },
  {
    id: 'handschuhe',
    level: 6,
    slot: 'kit',
    name: T('Arbeitshandschuhe', 'Work gloves', 'Рабочие рукавицы'),
    effect: T(
      '−20 % Haltezeit und −20 % eigenes Bediengeräusch',
      '−20% hold time and −20% handling noise',
      '−20 % времени удержания и −20 % шума при работе',
    ),
  },
  {
    id: 'atem',
    level: 7,
    slot: 'body',
    name: T('Atemtechnik', 'Breathing technique', 'Техника дыхания'),
    effect: T('Erholung beginnt 0,4 s früher', 'Recovery starts 0.4 s earlier', 'Восстановление на 0,4 с раньше'),
  },
  {
    id: 'huelle',
    level: 19,
    slot: 'kit',
    name: T('Isolierhülle', 'Insulating sleeve', 'Утеплённый чехол'),
    effect: T('−10 % Lampenverbrauch', '−10% torch drain', '−10 % расхода фонаря'),
  },
  {
    id: 'kompass',
    level: 9,
    slot: 'kit',
    name: T('Kompass', 'Compass', 'Компас'),
    effect: T(
      'Ab 9/9 eine Richtungsmarke zum gewählten Fluchtweg',
      'From 9/9 a direction mark for the chosen route',
      'После 9/9 — стрелка к выбранному пути',
    ),
  },
  {
    id: 'weste',
    level: 10,
    slot: 'kit',
    name: T('Schutzweste', 'Padded vest', 'Защитный жилет'),
    effect: T(
      'Übersteht einen Griff, danach 3 s Abstand; nicht im Schrank',
      'Survives one grab, then 3 s of distance; not in a locker',
      'Выдержит один захват и даст 3 с; не в шкафу',
    ),
  },
];
/** Papiere: dritter Platz der Tasche. Freigeschaltet, sobald man eines in einer Stadt gefunden hat. */
export interface Paper {
  id: PaperId;
  name: L10n;
  effect: L10n;
}
export const PAPER_ITEMS: readonly Paper[] = [
  {
    id: 'pass',
    name: T('Betriebsausweis', 'Works pass', 'Заводской пропуск'),
    effect: T(
      'Zusätzliche Antwort auf Fragen nach der Arbeit; die Kontrolle ist eine Frage kürzer',
      'Extra answer to questions about work; the check is one question shorter',
      'Дополнительный ответ о работе; проверка короче на вопрос',
    ),
  },
  {
    id: 'ticket',
    name: T('Straßenbahnfahrkarte', 'Tram ticket', 'Трамвайный билет'),
    effect: T(
      'Zusätzliche Antwort auf Fragen nach dem Ziel',
      'Extra answer to questions about where you are going',
      'Дополнительный ответ на вопрос «куда?»',
    ),
  },
  {
    id: 'news',
    name: T('Gefaltete Zeitung', 'Folded newspaper', 'Свёрнутая газета'),
    effect: T(
      'Wo andere warten, unauffällig lesen: Der Verdacht sinkt schneller',
      'Read where others wait: suspicion drops faster',
      'Читать там, где ждут другие: подозрение падает быстрее',
    ),
  },
  {
    id: 'coat',
    name: T('Ersatzmantel', 'Spare coat', 'Запасное пальто'),
    effect: T('Verhindert einmal, dass dich jemand wiedererkennt', 'Prevents being recognised once', 'Один раз не дадут себя узнать'),
  },
  {
    id: 'letter',
    name: T('Empfehlungsschreiben', 'Letter of recommendation', 'Рекомендательное письмо'),
    effect: T('Beendet einmal eine Personenkontrolle', 'Ends one identity check', 'Один раз прекращает проверку'),
  },
];
export const isPaper = (v: unknown): v is PaperId => PAPER_ITEMS.some((q) => q.id === v);
export interface Loadout {
  body: GearId | null;
  kit: GearId | null;
}
export const NONE: Loadout = { body: null, kit: null };
const byId = new Map(GEAR.map((g) => [g.id, g]));
export const gear = (id: GearId): Gear => byId.get(id)!;
export const unlockedGear = (completed: readonly number[]): Gear[] => GEAR.filter((g) => completed.includes(g.level));
/** Nur freigeschaltete Dinge am richtigen Platz; alles andere bleibt leer. */
export function cleanLoadout(v: unknown, completed: readonly number[]): Loadout {
  const o = v && typeof v === 'object' ? (v as Record<string, unknown>) : {},
    at = (s: Slot): GearId | null => {
      const g = GEAR.find((q) => q.id === o[s]);
      return g && g.slot === s && completed.includes(g.level) ? g.id : null;
    };
  return { body: at('body'), kit: at('kit') };
}
export const geared = (l: Loadout | undefined): boolean => !!l && !!(l.body ?? l.kit);
/** Werte eines Laufs, aus den Grundwerten berechnet. */
export interface Mods {
  stamina: number;
  walk: number;
  sprint: number;
  steps: number;
  handling: number;
  hold: number;
  regen: number;
  drain: number;
  spare: boolean;
  compass: boolean;
  vest: boolean;
}
export const mods = (l: Loadout): Mods => ({
  stamina: l.body === 'lunge' ? 1.1 : 1,
  walk: l.body === 'wander' ? 1.12 : 1,
  sprint: l.body === 'lauf' ? 1.1 : 1,
  steps: l.body === 'sohlen' ? 0.85 : 1,
  handling: l.kit === 'handschuhe' ? 0.8 : 1,
  hold: l.kit === 'handschuhe' ? 0.8 : 1,
  regen: l.body === 'atem' ? 0.4 : 0,
  drain: l.kit === 'huelle' ? 0.9 : 1,
  spare: l.kit === 'reserve',
  compass: l.kit === 'kompass',
  vest: l.kit === 'weste',
});
