import type { L10n } from '../levels/types';
import type { VoiceId } from '../gameplay/cast';
import type { Rng } from '../engine/math';
import { MIND, odd, ok, rude, T } from './opt';
import { HASTE, STREET16, type FolkType } from './street';
import { STREET17, type Topic } from './street17';
export { MIND };

/**
 * Fragen und Antworten. Der Spieler erfindet seine Geschichte selbst; geprueft wird nur, ob sie zu dem passt, was sein
 * Gegenueber schon gehoert oder gesehen hat. Keine Frage setzt Wissen ueber die Zeit voraus.
 */
export type Slot = 'job' | 'home' | 'reason' | 'goal' | 'person';
export type Fact = 'torch' | 'ran' | 'poster';
export type PaperId = 'pass' | 'ticket' | 'letter' | 'news' | 'coat' | 'forged';
export interface Opt {
  t: L10n;
  say?: Partial<Record<Slot, string>>;
  /** odd = auffaellig, rude = abweisend */ tone?: 'odd' | 'rude';
  /** Bestreitet etwas, das der andere gesehen haben kann */ deny?: Fact;
  /** Streitet eine frueher gemachte Aussage ab */ disown?: Slot;
  /** Legt etwas vor */ show?: PaperId;
  leave?: true;
  /** Diese Antwort zieht genau diese Nachfrage nach sich */ then?: string;
  /** Passende Reaktion, falls das Gespraech damit endet */ re?: string;
}
export interface Claim {
  slot: Slot;
  value: string;
  t: number;
  /** Wer es gehoert hat */ ears: number[];
  /** In der Akte: gemeldet oder gegenueber einem Ermittler ausgesagt */ file: boolean;
}
/** Antwortvorrat je Thema. Die Schluessel stehen im Gedaechtnis, nie der Wortlaut. */
export const POOL: Record<Slot, Record<string, L10n>> = {
  job: {
    shift: T('In der Nachtschicht, im Werk.', 'On the night shift, at the plant.', 'В ночную, на заводе.'),
    depot: T('Im Depot.', 'At the depot.', 'В депо.'),
    school: T('An der Schule.', 'At the school.', 'В школе.'),
    office: T('In der Hausverwaltung.', 'At the housing office.', 'В домоуправлении.'),
    none: T('Zurzeit nirgends.', 'Nowhere at the moment.', 'Пока нигде.'),
  },
  home: {
    here: T('Gleich hier, im Nachbarhaus.', 'Right here, next door.', 'Тут рядом, в соседнем доме.'),
    far: T('Am anderen Ende der Stadt.', 'At the other end of town.', 'На другом конце города.'),
    dorm: T('Im Wohnheim.', 'In the hostel.', 'В общежитии.'),
    guest: T('Ich bin hier nur zu Besuch.', "I'm only visiting.", 'Я здесь в гостях.'),
  },
  reason: {
    shift: T('Meine Schicht ist gerade zu Ende.', 'My shift has just ended.', 'Смена только что кончилась.'),
    friend: T('Ich besuche einen Freund.', "I'm visiting a friend.", 'Иду к другу.'),
    air: T('Ich konnte nicht schlafen.', "I couldn't sleep.", 'Не спится.'),
    tram: T('Die letzte Bahn war schon weg.', 'The last tram had gone.', 'Последний трамвай ушёл.'),
    // Vertraegt sich mit jeder anderen Aussage: So bleibt immer ein Ausweg
    chemist: T('Ich war in der Apotheke.', "I was at the chemist's.", 'Ходил в аптеку.'),
  },
  goal: {
    home: T('Nach Hause.', 'Home.', 'Домой.'),
    friend: T('Zu einem Freund.', 'To a friend.', 'К другу.'),
    station: T('Zum Bahnhof.', 'To the station.', 'На вокзал.'),
    work: T('Zur Arbeit.', 'To work.', 'На работу.'),
    walk: T('Nur ein Stück an die Luft.', 'Just out for some air.', 'Просто подышать.'),
  },
  person: {
    brother: T('Meinen Bruder.', 'My brother.', 'К брату.'),
    friend: T('Einen Freund.', 'A friend.', 'К другу.'),
    colleague: T('Einen Kollegen.', 'A colleague.', 'К коллеге.'),
    nobody: T('Niemanden.', 'Nobody.', 'Ни к кому.'),
  },
};
/** Aussagen, die sich ueber Themen hinweg ausschliessen. */
const CLASH: [Slot, string, Slot, string][] = [
  ['job', 'none', 'reason', 'shift'],
  ['job', 'none', 'goal', 'work'],
  ['job', 'none', 'person', 'colleague'],
  ['job', 'school', 'reason', 'shift'],
  ['reason', 'friend', 'person', 'nobody'],
  ['goal', 'friend', 'person', 'nobody'],
  ['reason', 'friend', 'goal', 'work'],
  ['reason', 'shift', 'goal', 'work'],
  ['reason', 'air', 'goal', 'work'],
  ['reason', 'air', 'goal', 'station'],
  ['home', 'here', 'reason', 'tram'],
  ['home', 'here', 'goal', 'station'],
  ['home', 'guest', 'goal', 'home'],
];
export function clash(a: Slot, av: string, b: Slot, bv: string): boolean {
  if (a === b) return av !== bv;
  return CLASH.some(([p, x, q, y]) => (p === a && x === av && q === b && y === bv) || (p === b && x === bv && q === a && y === av));
}
/** Alles, was der Spieler in dieser Nacht ueber sich behauptet hat, und wer es weiss. */
export class Claims {
  constructor(readonly list: Claim[] = []) {}
  /** Die Aussagen, die dieser Mensch kennt; ein Ermittler kennt zusaetzlich die Akte. */
  known(ear: number, official: boolean): Claim[] {
    return this.list.filter((c) => c.ears.includes(ear) || (official && c.file));
  }
  conflict(o: Opt, ear: number, official: boolean): Claim | null {
    const K = this.known(ear, official);
    if (o.disown) {
      const c = K.find((q) => q.slot === o.disown);
      if (c) return c;
    }
    for (const [slot, value] of Object.entries(o.say ?? {}) as [Slot, string][])
      for (const c of K) if (clash(slot, value, c.slot, c.value)) return c;
    return null;
  }
  say(o: Opt, ear: number, official: boolean, t: number): void {
    for (const [slot, value] of Object.entries(o.say ?? {}) as [Slot, string][]) {
      const c = this.list.find((q) => q.slot === slot && q.value === value);
      if (c) {
        if (!c.ears.includes(ear)) c.ears.push(ear);
        c.file ||= official;
        c.t = t;
      } else this.list.push({ slot, value, t, ears: [ear], file: official });
    }
  }
  /** Ein Informant hat gemeldet: Was er weiss, steht jetzt in der Akte. */
  hand(ear: number): void {
    for (const c of this.list) if (c.ears.includes(ear)) c.file = true;
  }
  /** Letzte eigene Aussage zu einem Thema */
  own(slot: Slot): string | null {
    return this.list.filter((c) => c.slot === slot).sort((a, b) => b.t - a.t)[0]?.value ?? null;
  }
}
/** Was der Fragende von selbst weiss. */
export interface Scene {
  torch: boolean;
  ran: boolean;
  poster: boolean;
  /** Was in der Akte steht: Themen („home“) und Aussagen („home:here“) */ file: string[];
  papers: PaperId[];
  city: number;
  /** Was dieser Mensch vom Spieler schon gehoert hat, selbst oder im Vorbeigehen */ known: string[];
  /** In den letzten anderthalb Minuten gejagt worden */ chased: boolean;
  /** War in einer Wohnung und ist es erst seit Kurzem nicht mehr */ visited: boolean;
  /** Mischa geht mit */ misha: boolean;
  /** In der Naehe hat es eben geknallt */ banged: boolean;
  /** Die Nacht ist weit fortgeschritten */ late: boolean;
}
export interface Ask {
  id: string;
  voice: VoiceId;
  /** Gegenstand des Gespraechs; zweimal hintereinander dasselbe Thema gibt es nicht */ topic?: Topic;
  /** Offene Frage zu einem Thema: Antworten kommen aus POOL */ slot?: Slot;
  /** Feste Antworten; die Reihenfolge wird bei jeder Begegnung gemischt */ o?: Opt[];
  when?: (s: Scene) => boolean;
  /** Bevorzugt in diesen Staedten */ city?: number[];
  /** Papiere, die hier eine zusaetzliche Antwort geben */ paper?: PaperId[];
  /** Stellt sich in den Weg */ block?: true;
  /** Passt zu diesen Menschen (street.ts); ohne Angabe fragt es jeder mit dieser Stimme */ type?: FolkType[];
  /** Nur als Nachfrage */ only?: true;
  /** Wer so fragt, meint es gut und hilft danach wirklich */ help?: true;
}
export const LEAVE: Opt = { t: T('Weitergehen.', 'Walk on.', 'Уйти.'), leave: true };
export const RUN: Opt = { t: T('Weglaufen!', 'Run!', 'Бежать!'), leave: true };
export const PAPERS: Record<PaperId, Opt> = {
  pass: { t: T('Betriebsausweis zeigen.', 'Show works pass.', 'Показать пропуск.'), say: { job: 'shift' }, show: 'pass' },
  ticket: { t: T('Fahrkarte zeigen.', 'Show tram ticket.', 'Показать билет.'), say: { goal: 'home' }, show: 'ticket' },
  letter: { t: T('Empfehlungsschreiben vorlegen.', 'Hand over the letter.', 'Предъявить письмо.'), show: 'letter' },
  news: { t: T('Zeitung aufschlagen.', 'Open the newspaper.', 'Развернуть газету.'), show: 'news' },
  coat: { t: T('Mantel wechseln.', 'Change coats.', 'Сменить пальто.'), show: 'coat' },
  forged: { t: T('Den falschen Ausweis zeigen.', 'Show the forged papers.', 'Показать поддельный паспорт.'), show: 'forged' },
};
/** Gespraeche auf der Strasse. Dieselben Fragen stellen gewoehnliche Leute und Informanten. */
export const STREET: readonly Ask[] = [
  { id: 'INF_01', voice: 'informant', slot: 'goal', paper: ['ticket'] },
  { id: 'INF_02', voice: 'informant', slot: 'reason' },
  { id: 'INF_03', voice: 'informant', slot: 'job', paper: ['pass'] },
  { id: 'INF_04', voice: 'informant', slot: 'home' },
  { id: 'INF_05', voice: 'informant', slot: 'person' },
  {
    id: 'INF_06',
    voice: 'informant',
    o: [
      ok('Leider nein.', 'Sorry, no.', 'К сожалению, нет.'),
      ok('Ich rauche nicht.', "I don't smoke.", 'Я не курю.'),
      rude('Lassen Sie mich in Ruhe.', 'Leave me alone.', 'Оставьте меня в покое.'),
    ],
  },
  {
    id: 'INF_07',
    voice: 'informant',
    when: (s) => s.torch,
    o: [
      ok('Aus dem Werk.', 'From the plant.', 'С завода.', { job: 'shift' }),
      ok('Ein Geschenk.', 'It was a present.', 'Подарили.'),
      odd('Welche Lampe?', 'What torch?', 'Какой фонарь?', { deny: 'torch' }),
    ],
  },
  {
    id: 'INF_08',
    voice: 'informant',
    o: [
      ok('Nein, nichts gehört.', "No, haven't heard a thing.", 'Нет, ничего не слышно.'),
      odd('Vielleicht sind sie heruntergefallen.', 'Maybe they fell down.', 'Может, сами упали.'),
      odd('Ich war den ganzen Abend zu Hause.', 'I was at home all evening.', 'Я весь вечер был дома.', { deny: 'poster' }),
    ],
  },
  {
    id: 'INF_09',
    voice: 'informant',
    o: [
      ok('Nein, ich bin gleich da.', "No, I'm nearly there.", 'Нет, уже пришёл.', { home: 'here' }),
      ok('Noch durch die halbe Stadt.', 'Halfway across town.', 'Ещё полгорода.', { home: 'far' }),
      rude('Warum fragen Sie?', 'Why do you ask?', 'А вам зачем?'),
    ],
  },
  {
    id: 'INF_10',
    voice: 'informant',
    o: [
      ok('Danke, ich bin gleich da.', "Thanks, I'm nearly there.", 'Спасибо, мне близко.'),
      ok('Ein anderes Mal.', 'Another time.', 'В другой раз.'),
      rude('Ich gehe lieber allein.', "I'd rather walk alone.", 'Я лучше сам.'),
    ],
  },
  { id: 'INW_01', voice: 'informantin', slot: 'reason' },
  { id: 'INW_02', voice: 'informantin', slot: 'person' },
  {
    id: 'INW_03',
    voice: 'informantin',
    o: [
      ok('Gern, einen Moment.', 'Of course, one moment.', 'Конечно, давайте.'),
      ok('Entschuldigung, ich muss weiter.', 'Sorry, I have to go on.', 'Извините, спешу.'),
      rude('Nein.', 'No.', 'Нет.'),
    ],
  },
  { id: 'INW_04', voice: 'informantin', slot: 'home' },
  { id: 'INW_05', voice: 'informantin', slot: 'home' },
  {
    id: 'INW_06',
    voice: 'informantin',
    o: [
      ok('Nur meinen Schal.', 'Just my scarf.', 'Просто шарф.'),
      ok('Brot fürs Frühstück.', 'Bread for breakfast.', 'Хлеб на завтрак.'),
      odd('Nichts. Gar nichts.', 'Nothing. Nothing at all.', 'Ничего. Совсем ничего.'),
    ],
  },
  {
    id: 'INW_07',
    voice: 'informantin',
    o: [
      ok('Leider nicht.', "I'm afraid not.", 'К сожалению, нет.'),
      ok('Ich halte die Augen offen.', "I'll keep an eye out.", 'Если увижу — скажу.'),
      odd('Ich habe niemanden gesehen. Überhaupt niemanden.', "I haven't seen anyone. Anyone at all.", 'Я никого не видел. Совсем никого.'),
    ],
  },
  {
    id: 'INW_08',
    voice: 'informantin',
    o: [
      ok('Nein, danke.', 'No, thank you.', 'Нет, спасибо.'),
      ok('Grüßen Sie meinen Bruder.', 'Say hello to my brother.', 'Передайте привет брату.', { person: 'brother' }),
      odd('Sagen Sie niemandem, dass ich hier war.', "Don't tell anyone I was here.", 'Никому не говорите, что я тут был.'),
    ],
  },
  { id: 'BUE_01', voice: 'pendler', slot: 'job', paper: ['pass'] },
  {
    id: 'BUE_02',
    voice: 'pendler',
    o: [
      ok('Kurz vor Mitternacht.', 'Just before midnight.', 'Скоро полночь.'),
      ok('Meine Uhr steht.', 'My watch has stopped.', 'Мои часы стоят.'),
      odd('Zu spät für Fragen.', 'Too late for questions.', 'Поздно для вопросов.'),
    ],
  },
  {
    id: 'BUE_03',
    voice: 'pendler',
    paper: ['ticket'],
    o: [
      ok('Einer kommt wohl noch.', "There's probably one more.", 'Один, кажется, ещё будет.'),
      ok('Ich gehe selbst zu Fuß.', "I'm walking myself.", 'Я сам пешком.'),
      rude('Woher soll ich das wissen?', 'How should I know?', 'Откуда мне знать?'),
    ],
  },
  {
    id: 'BUE_04',
    voice: 'pendler',
    when: (s) => s.torch,
    o: [
      ok('Im Hof ist es dunkel.', "It's dark in the yard.", 'Во дворе темно.'),
      ok('Ich suche meine Schlüssel.', "I'm looking for my keys.", 'Ключи ищу.'),
      odd('Welche Taschenlampe?', 'What torch?', 'Какой фонарь?', { deny: 'torch' }),
    ],
  },
  {
    id: 'BUE_05',
    voice: 'pendler',
    when: (s) => s.ran,
    o: [
      ok('Ich wollte die Bahn noch kriegen.', 'I was trying to catch the tram.', 'На трамвай спешил.', { reason: 'tram' }),
      ok('Mir war nur kalt.', 'I was just cold.', 'Просто замёрз.'),
      odd('Ich bin nicht gerannt.', "I wasn't running.", 'Я не бежал.', { deny: 'ran' }),
    ],
  },
  { id: 'BUE_06', voice: 'pendler', slot: 'home' },
  {
    id: 'BUE_07',
    voice: 'pendler',
    o: [
      ok('Ein anderes Mal gern.', 'Another time, gladly.', 'В другой раз.'),
      ok('Ich rauche nicht, danke.', "I don't smoke, thanks.", 'Не курю, спасибо.'),
      rude('Ich rede nicht mit Fremden.', "I don't talk to strangers.", 'Я с чужими не говорю.'),
    ],
  },
  { id: 'BUE_08', voice: 'pendler', slot: 'reason' },
  { id: 'FRA_01', voice: 'frau', slot: 'person' },
  {
    // Nur ueber converse() gestellt, wenn sie von Mischas Tod wirklich weiss
    id: 'NEU_10',
    voice: 'frau',
    when: () => false,
    o: [
      ok('Ich habe nur Schritte gehört.', 'I only heard footsteps.', 'Я слышал только шаги.'),
      ok('Nein. Gehen Sie lieber ins Haus.', 'No. You had better go inside.', 'Нет. Идите лучше в дом.'),
      rude('Lassen Sie mich.', 'Leave me be.', 'Оставьте меня.'),
    ],
  },
  {
    // Nachbarin: beide Antworten sind moeglich. Sie merkt sich die Aussage; weitergeben kann sie nur, wer sie kennt
    id: 'NEU_01',
    voice: 'frau',
    o: [
      ok('Zur Schicht.', 'To my shift.', 'На смену.', { goal: 'work' }),
      ok('Nach Hause.', 'Home.', 'Домой.', { goal: 'home' }),
      rude('Das geht Sie nichts an.', "That's none of your business.", 'Это не ваше дело.'),
    ],
  },
  {
    id: 'FRA_02',
    voice: 'frau',
    o: [
      ok('Nur müde, danke.', 'Just tired, thank you.', 'Устал просто, спасибо.'),
      ok('Das ist die Kälte.', "It's the cold.", 'Это от холода.'),
      odd('Sehen Sie mich nicht so an.', "Don't look at me like that.", 'Не смотрите на меня так.'),
    ],
  },
  { id: 'FRA_03', voice: 'frau', slot: 'home' },
  { id: 'FRA_04', voice: 'frau', slot: 'goal', paper: ['ticket'] },
  {
    id: 'FRA_05',
    voice: 'frau',
    o: [
      ok('Nein, sie stand schon offen.', 'No, it was already open.', 'Нет, она уже была открыта.'),
      ok('Entschuldigung, ich mache sie zu.', "Sorry, I'll close it.", 'Извините, закрою.'),
      rude('Und wenn?', 'What if I did?', 'А если и я?'),
    ],
  },
  {
    id: 'FRA_06',
    voice: 'frau',
    o: [
      ok('Nein, ich arbeite woanders.', 'No, I work elsewhere.', 'Нет, я в другом месте.'),
      ok('Ja, ich sehe nach den Lampen.', "Yes, I'm checking the lights.", 'Да, лампы проверяю.', { job: 'office' }),
      odd('Wer hat Ihnen das gesagt?', 'Who told you that?', 'Кто вам это сказал?'),
    ],
  },
  // Wegversperrungen: dieselben Stimmen, andere Lage
  { id: 'INF_26', voice: 'informant', slot: 'goal', paper: ['ticket'], block: true },
  { id: 'INW_26', voice: 'informantin', slot: 'person', block: true },
  { id: 'BUE_11', voice: 'pendler', slot: 'home', paper: ['pass'], block: true },
  { id: 'FRA_11', voice: 'frau', slot: 'home', block: true },
];
/** Fragen der Ermittler. */
export const CHECK: readonly Ask[] = [
  { id: 'KGB_10', voice: 'kgb', slot: 'home' },
  { id: 'KGB_11', voice: 'kgb', slot: 'job', paper: ['pass'], city: [2, 6] },
  { id: 'KGB_12', voice: 'kgb', slot: 'reason' },
  { id: 'KGB_13', voice: 'kgb', slot: 'person' },
  { id: 'KGB_18', voice: 'kgb', slot: 'goal', paper: ['ticket'], city: [3, 9, 13] },
  {
    id: 'KGB_14',
    voice: 'kgb',
    o: [
      ok('Eine Taschenlampe und einen Schal.', 'A torch and a scarf.', 'Фонарь и шарф.'),
      ok('Mein Abendbrot.', 'My supper.', 'Мой ужин.'),
      odd('Papier. Nur altes Papier.', 'Paper. Just old paper.', 'Бумага. Просто старая бумага.', { deny: 'poster' }),
    ],
  },
  {
    id: 'KGB_15',
    voice: 'kgb',
    when: (s) => s.torch,
    o: [
      ok('Die Treppen sind unbeleuchtet.', "The stairwells aren't lit.", 'В подъездах темно.'),
      ok('Die braucht man im Werk.', 'You need one at the plant.', 'На заводе без него нельзя.', { job: 'shift' }),
      odd('Ich habe keine.', "I haven't got one.", 'У меня нет фонаря.', { deny: 'torch' }),
    ],
  },
  {
    id: 'KGB_16',
    voice: 'kgb',
    o: [
      ok('Nein. Nie gesehen.', 'No. Never seen him.', 'Нет. Никогда не видел.'),
      ok('Vom Sehen, vielleicht.', 'By sight, perhaps.', 'Может, в лицо.'),
      odd('Lassen Sie ihn aus dem Spiel.', 'Leave him out of this.', 'Его не трогайте.'),
    ],
  },
  {
    id: 'KGB_17',
    voice: 'kgb',
    when: (s) => s.ran,
    o: [
      ok('Ich dachte, Sie meinen jemand anderen.', 'I thought you meant someone else.', 'Думал, вы не мне.'),
      ok('Ich habe mich erschrocken.', 'You startled me.', 'Испугался.'),
      odd('Ich bin nicht weggelaufen.', "I didn't run.", 'Я не убегал.', { deny: 'ran' }),
    ],
  },
  {
    id: 'KGB_19',
    voice: 'kgb',
    when: (s) => s.file.includes('reason:shift'),
    paper: ['pass'],
    o: [
      ok('Von der dritten, aus dem Werk.', 'The third shift, from the plant.', 'С третьей, заводской.', { reason: 'shift' }),
      odd('Ich habe nie von einer Schicht gesprochen.', 'I never mentioned a shift.', 'Я про смену не говорил.', { disown: 'reason' }),
      ok(
        'Das muss ein Missverständnis sein. Ich war bei einem Freund.',
        'There must be some mistake. I was with a friend.',
        'Это ошибка. Я был у друга.',
        {
          reason: 'friend',
        },
      ),
    ],
  },
  {
    id: 'KGB_20',
    voice: 'kgb',
    when: (s) =>
      s.file.includes('person:friend') ||
      (!s.file.includes('person') && (s.file.includes('reason:friend') || s.file.includes('goal:friend'))),
    o: [
      ok('Sergej. Wir kennen uns aus der Schule.', 'Sergei. We know each other from school.', 'Сергей. Со школы дружим.', {
        person: 'friend',
      }),
      odd('Welchen Freund?', 'What friend?', 'Какого друга?', { disown: 'person' }),
      ok('Er heißt Andrej und wohnt am Bahnhof.', "His name's Andrei. He lives by the station.", 'Андрей. Живёт у вокзала.', {
        person: 'friend',
      }),
    ],
  },
  { id: 'KGB_21', voice: 'kgb', slot: 'home', when: (s) => s.file.includes('home') },
  {
    id: 'KGB_22',
    voice: 'kgb',
    when: (s) => s.poster,
    o: [
      ok('Ich habe mich nur untergestellt.', 'I was just sheltering.', 'Просто от ветра прятался.'),
      ok('Da war die Wand schon leer.', 'The wall was already bare.', 'Стена уже была пустая.'),
      odd('Ich war an keiner Wand.', "I wasn't near any wall.", 'Я ни у какой стены не был.', { deny: 'poster' }),
    ],
  },
  { id: 'KGB_23', voice: 'kgb', slot: 'job', paper: ['pass'], city: [2, 6, 1], when: (s) => [1, 2, 6].includes(s.city) },
  {
    id: 'KGB_24',
    voice: 'kgb',
    slot: 'goal',
    paper: ['ticket'],
    city: [3, 9, 12, 13, 14],
    when: (s) => [3, 9, 12, 13, 14].includes(s.city),
  },
];
/** Alle Fragen der Strasse, alte und neue */
export const STREETS: readonly Ask[] = [...STREET, ...STREET16, ...STREET17];
/** Themen der aelteren Fragen; „bus“ kommt je Nacht hoechstens einmal vor */
const OLD: Record<string, Topic> = {
  BUE_03: 'bus',
  BUE_02: 'time',
  BUE_04: 'torch',
  BUE_05: 'run',
  BUE_06: 'home',
  BUE_01: 'work',
  INF_03: 'work',
  INF_04: 'home',
  INF_07: 'torch',
  INF_08: 'poster',
  INW_04: 'home',
  INW_05: 'home',
  INW_07: 'missing',
  FRA_01: 'kin',
  FRA_03: 'home',
  FRA_05: 'door',
  INF_05: 'kin',
  INW_02: 'kin',
};
export const topicOf = (id: string): Topic | undefined => OLD[id] ?? ask(id)?.topic;
/** Gespraechsverlauf einer Nacht (0.17): die letzten zwoelf Einstiege kommen nicht wieder, der Bus hoechstens einmal. */
export const TALKS = { last: 12, topics: 3, once: ['bus'] as readonly Topic[] };
const byId = new Map([...STREETS, ...HASTE, ...CHECK].map((a) => [a.id, a]));
export const ask = (id: string): Ask => byId.get(id)!;

function shuffle<A>(L: A[], r: Rng): A[] {
  for (let i = L.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [L[i], L[j]] = [L[j], L[i]];
  }
  return L;
}
/**
 * Antworten zu einer Frage: drei Moeglichkeiten in zufaelliger Reihenfolge, davor hoechstens ein Papier, am Ende das Weggehen.
 * Bei offenen Fragen ist immer eine glaubwuerdige dabei. Hat der Spieler schon etwas behauptet, steht auch eine da, die dem
 * widerspricht. `tough`: nur eine der drei ist stimmig, sofern der Vorrat das hergibt.
 */
export function options(a: Ask, C: Claims, ear: number, official: boolean, papers: readonly PaperId[], r: Rng, tough = false): Opt[] {
  let L: Opt[];
  if (a.slot) {
    const slot = a.slot,
      all = Object.entries(POOL[slot]).map(([value, t]): Opt => ({
        t,
        say: { [slot]: value },
        tone: slot === 'job' && value === 'none' ? 'odd' : undefined,
      })),
      // Geprueft wird gegen alles, was der Spieler behauptet hat, nicht nur gegen das, was der andere weiss
      mine = (o: Opt): boolean =>
        C.list.some((c) => (Object.entries(o.say!) as [Slot, string][]).some(([s, v]) => clash(s, v, c.slot, c.value))),
      good = shuffle(
        all.filter((o) => !o.tone && !mine(o)),
        r,
      ),
      bad = shuffle(
        all.filter((o) => o.tone || mine(o)),
        r,
      );
    // Hat er zu allen Moeglichkeiten schon Widersprueche erzaehlt, bleibt die zuletzt genannte Aussage stimmig
    if (!good.length) {
      const own = C.own(slot),
        i = bad.findIndex((o) => o.say![slot] === own);
      good.push(...bad.splice(Math.max(0, i), 1));
    }
    L = [good[0], ...bad.slice(0, tough ? 2 : 1), ...good.slice(1), ...bad.slice(1)].slice(0, 3);
  } else L = [...a.o!];
  shuffle(L, r);
  const p =
    (a.paper ?? []).find((q) => papers.includes(q)) ?? (official ? (['letter', 'forged'] as const).find((q) => papers.includes(q)) : null);
  // Vier Plaetze: Ein Papier ersetzt die letzte der drei Antworten, wenn diese nicht die einzige gute ist
  if (p) {
    const spare = L.findIndex((o) => (o.tone ?? '') !== '' || !!o.deny || C.conflict(o, ear, official) !== null);
    L.splice(spare >= 0 ? spare : L.length - 1, 1, PAPERS[p]);
  }
  return [...L, official ? RUN : LEAVE];
}
export type Verdict = 'good' | 'odd' | 'contradiction' | 'leave';
/** Wie wirkt eine Antwort auf diesen Menschen? */
export function judge(o: Opt, C: Claims, ear: number, official: boolean, s: Scene): Verdict {
  if (o.leave) return 'leave';
  if (o.show) return 'good';
  if (o.deny && s[o.deny]) return 'contradiction';
  if (C.conflict(o, ear, official)) return 'contradiction';
  return o.tone ? 'odd' : 'good';
}
/** Laesst diese Frage nach allem, was der Spieler schon behauptet hat, noch eine stimmige Antwort zu? */
export const fair = (a: Ask, C: Claims, s: Scene): boolean =>
  !!a.slot ||
  a.o!.some(
    (o) =>
      !o.tone &&
      !(o.deny && s[o.deny]) &&
      !C.list.some(
        (c) => c.slot === o.disown || (Object.entries(o.say ?? {}) as [Slot, string][]).some(([k, v]) => clash(k, v, c.slot, c.value)),
      ),
  );
/** Erste Frage: eine, die dieser Mensch noch nicht gestellt hat und die zur Lage passt. */
export function pick(
  L: readonly Ask[],
  voice: VoiceId,
  s: Scene,
  asked: readonly string[],
  r: Rng,
  block = false,
  C?: Claims,
  type?: FolkType,
  /** Bisherige Einstiege, aeltester zuerst */ past: readonly string[] = [],
  /** So viele davon stammen aus der vorigen Nacht */ old = 0,
): Ask | null {
  const recent = past.slice(-TALKS.last),
    themes = past.slice(-TALKS.topics).map(topicOf),
    once = past
      .slice(old)
      .map(topicOf)
      .filter((q) => q && TALKS.once.includes(q));
  const F = L.filter(
    (a) =>
      a.voice === voice &&
      !a.only &&
      (!a.type || (!!type && a.type.includes(type))) &&
      !!a.block === block &&
      !asked.includes(a.id) &&
      !recent.includes(a.id) &&
      !(topicOf(a.id) && (themes.includes(topicOf(a.id)) || once.includes(topicOf(a.id)))) &&
      (!a.when || a.when(s)) &&
      (!C || fair(a, C, s)),
  );
  if (!F.length) return null;
  // Was zur Stadt, zur Akte oder zur Beobachtung passt, kommt zuerst
  const w = F.map((a) => (a.city?.includes(s.city) ? 3 : 1) + (a.when && !a.city ? 2.5 : 0) + (a.type ? 2 : 0)),
    sum = w.reduce((p, q) => p + q, 0);
  let u = r() * sum;
  for (let i = 0; i < F.length; i++) if ((u -= w[i]) <= 0) return F[i];
  return F[F.length - 1];
}
