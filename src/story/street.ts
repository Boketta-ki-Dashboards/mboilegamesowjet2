import type { Ask } from './ask';
import { MIND, odd, ok, rude } from './opt';

/**
 * Fuenfzehn Arten von Menschen (0.16). Sie bestimmen Stimme, Fragen und Temperament; ob jemand meldet, steht getrennt davon in
 * `duty` und ist nicht zu sehen.
 */
export type FolkType =
  | 'suspicious'
  | 'babushka'
  | 'janitor'
  | 'conductor'
  | 'drunk'
  | 'official'
  | 'student'
  | 'factory'
  | 'shopgirl'
  | 'informer'
  | 'nervous'
  | 'pensioner'
  | 'railman'
  | 'soldier'
  | 'kind';
/** Verhalten, wenn der Spieler gejagt wird */
export type Stance = 'watch' | 'help' | 'block' | 'fight' | 'afraid' | 'ally';
export interface Temper {
  /** Gewichte: zusehen, der Miliz helfen, Weg versperren, handgreiflich werden, weglaufen, heimlich helfen */ chase: Record<
    Stance,
    number
  >;
  /** Fragt gern nach (0..1) */ probe: number;
  /** Packt zu, wenn eine Antwort nicht stimmt (0..1) */ grab: number;
}
const C = (watch: number, help: number, block: number, fight: number, afraid: number, ally: number): Temper['chase'] => ({
  watch,
  help,
  block,
  fight,
  afraid,
  ally,
});
export const TEMPER: Record<FolkType, Temper> = {
  suspicious: { chase: C(10, 25, 30, 35, 0, 0), probe: 0.75, grab: 0.55 },
  babushka: { chase: C(45, 25, 8, 0, 10, 12), probe: 0.6, grab: 0 },
  janitor: { chase: C(5, 25, 50, 20, 0, 0), probe: 0.7, grab: 0.45 },
  conductor: { chase: C(10, 25, 35, 30, 0, 0), probe: 0.7, grab: 0.5 },
  drunk: { chase: C(35, 5, 25, 30, 0, 5), probe: 0.5, grab: 0.2 },
  official: { chase: C(20, 50, 25, 5, 0, 0), probe: 0.8, grab: 0.15 },
  student: { chase: C(40, 10, 5, 10, 15, 20), probe: 0.3, grab: 0 },
  factory: { chase: C(30, 15, 20, 25, 5, 5), probe: 0.35, grab: 0.25 },
  shopgirl: { chase: C(25, 45, 15, 0, 15, 0), probe: 0.7, grab: 0 },
  informer: { chase: C(5, 45, 25, 25, 0, 0), probe: 0.8, grab: 0.35 },
  nervous: { chase: C(30, 10, 0, 0, 55, 5), probe: 0.6, grab: 0 },
  pensioner: { chase: C(50, 30, 12, 3, 0, 5), probe: 0.55, grab: 0.05 },
  railman: { chase: C(20, 25, 35, 15, 0, 5), probe: 0.6, grab: 0.2 },
  soldier: { chase: C(5, 15, 25, 55, 0, 0), probe: 0.65, grab: 0.7 },
  kind: { chase: C(45, 0, 0, 0, 15, 40), probe: 0.2, grab: 0 },
};
/** Neue Situationen; `only` steht nur als Nachfrage, nie am Anfang. */
export const STREET16: readonly Ask[] = [
  {
    id: 'LEB_01',
    voice: 'informant',
    type: ['suspicious', 'soldier', 'informer'],
    o: [
      ok('Ich komme von der Nachtschicht.', "I'm coming off the night shift.", 'Иду с ночной смены.', { reason: 'shift' }, 'LEB_02'),
      ok('Ich suche den Bahnhof.', "I'm looking for the station.", 'Ищу вокзал.', { goal: 'station' }, 'LEB_03'),
      MIND,
    ],
  },
  {
    id: 'LEB_02',
    voice: 'informant',
    only: true,
    o: [
      ok('Im mechanischen Werk, dritte Brigade.', 'At the engineering works, third brigade.', 'На механическом, третья бригада.', {
        job: 'shift',
      }),
      odd('Das weiß ich gerade nicht.', "I can't recall right now.", 'Сейчас не помню.'),
      odd('An der Schule.', 'At the school.', 'В школе.', { say: { job: 'school' } }),
    ],
  },
  {
    id: 'LEB_03',
    voice: 'informant',
    only: true,
    o: [
      ok('Nein, ich bin nur zu Besuch.', "No, I'm just visiting.", 'Нет, я в гостях.', { home: 'guest' }),
      ok('Dann habe ich mich verlaufen. Danke.', "Then I've lost my way. Thank you.", 'Значит, заблудился. Спасибо.'),
      odd('Doch, ich wohne gleich hier.', 'I am. I live right here.', 'Здешний, тут живу.', { say: { home: 'here' } }),
    ],
  },
  {
    id: 'LEB_04',
    voice: 'informant',
    type: ['suspicious', 'soldier'],
    o: [
      ok('Ich trage Handschuhe. Es ist kalt.', "I'm wearing gloves. It's cold.", 'В перчатках я. Холодно.'),
      ok('Ich sitze im Büro, nicht an der Maschine.', 'I work at a desk, not a machine.', 'Я в конторе, не у станка.', { job: 'office' }),
      rude('Fassen Sie mich nicht an.', "Don't touch me.", 'Не трогайте меня.'),
    ],
  },
  {
    id: 'LEB_05',
    voice: 'frau',
    type: ['babushka', 'kind'],
    o: [
      ok('Vergessen. Danke, Mütterchen.', 'Forgot it. Thank you, grandmother.', 'Забыл. Спасибо, бабушка.', undefined, 'LEB_06'),
      ok('Ich habe es nicht weit.', "I haven't far to go.", 'Мне недалеко.'),
      rude('Kümmern Sie sich um sich selbst.', 'Mind yourself.', 'За собой смотрите.'),
    ],
  },
  {
    id: 'LEB_06',
    voice: 'frau',
    only: true,
    o: [
      ok('Ich besuche meinen Bruder.', "I'm visiting my brother.", 'Я к брату приехал.', { person: 'brother' }),
      ok('Ich bin nur zu Gast.', "I'm just a guest here.", 'Я тут в гостях.', { home: 'guest' }),
      odd('Mich kennen Sie nicht.', "You don't know me.", 'Меня вы не знаете.'),
    ],
  },
  {
    id: 'LEB_07',
    voice: 'frau',
    type: ['babushka'],
    o: [
      ok('Gern, geben Sie her.', 'Of course, let me.', 'Конечно, давайте.'),
      ok('Mein Rücken, leider.', "I can't, my back.", 'Спина, к сожалению.'),
      rude('Keine Zeit.', 'No time.', 'Некогда.'),
    ],
  },
  {
    id: 'LEB_08',
    voice: 'informant',
    type: ['janitor'],
    o: [
      ok('Entschuldigung, ich gehe außen herum.', "Sorry, I'll go round.", 'Извините, обойду.'),
      ok('Ich dachte, das ist der Weg.', 'I thought this was the path.', 'Думал, тут дорожка.'),
      rude('Dann fegen Sie eben noch mal.', 'Then sweep it again.', 'Ну подметёте ещё раз.'),
    ],
  },
  {
    id: 'LEB_09',
    voice: 'informant',
    type: ['janitor', 'suspicious'],
    o: [
      ok('Ich bin zu Besuch, zweiter Stock.', "I'm visiting, second floor.", 'Я в гости, второй этаж.', { home: 'guest' }, 'LEB_10'),
      ok('Gar keiner. Ich gehe nur durch den Hof.', "None. I'm only crossing the yard.", 'Ни из какой. Я двором иду.'),
      odd('Aus der dreihundertsten.', 'Number three hundred.', 'Из трёхсотой.'),
    ],
  },
  {
    id: 'LEB_10',
    voice: 'informant',
    only: true,
    o: [
      ok('Zu einem Kollegen.', 'A colleague.', 'К коллеге.', { person: 'colleague' }),
      ok('Zu meinem Bruder.', 'My brother.', 'К брату.', { person: 'brother' }),
      odd('Das habe ich vergessen.', "I've forgotten.", 'Забыл.'),
    ],
  },
  {
    id: 'LEB_11',
    voice: 'informant',
    type: ['janitor'],
    when: (s) => s.torch,
    o: [
      ok('Meine eigene, aus dem Werk.', 'My own, from the plant.', 'Мой, с завода.', { job: 'shift' }),
      ok('Die hat mir mein Bruder geliehen.', 'My brother lent it to me.', 'Брат одолжил.', { person: 'brother' }),
      odd('Welche Lampe?', 'What lamp?', 'Какой фонарь?', { deny: 'torch' }),
    ],
  },
  {
    id: 'LEB_12',
    voice: 'informant',
    type: ['conductor'],
    paper: ['ticket'],
    o: [
      ok('Ich fahre nicht, ich gehe zu Fuß.', "I'm not riding, I'm walking.", 'Я не еду, я пешком.'),
      ok('Den habe ich schon abgegeben.', "I've already handed it in.", 'Я уже сдал.', undefined, 'LEB_13'),
      odd('Welchen Fahrschein?', 'What ticket?', 'Какой билет?'),
    ],
  },
  {
    id: 'LEB_13',
    voice: 'informant',
    only: true,
    o: [
      ok('Dem Schaffner, am Depot.', 'To the conductor, at the depot.', 'Кондуктору, у депо.'),
      odd('Das weiß ich nicht mehr.', "I don't remember.", 'Уже не помню.'),
      rude('Ist das so wichtig?', 'Is it that important?', 'Это так важно?'),
    ],
  },
  {
    id: 'LEB_14',
    voice: 'informant',
    type: ['conductor', 'informer'],
    o: [
      ok('Dann gehe ich eben zu Fuß.', "Then I'll walk.", 'Тогда пешком пойду.'),
      ok('Auf einen Freund.', 'For a friend.', 'Друга.', { person: 'friend' }),
      odd('Auf niemanden. Auf gar nichts.', 'Nobody. Nothing at all.', 'Никого. Ничего.'),
    ],
  },
  {
    id: 'LEB_15',
    voice: 'pendler',
    type: ['drunk'],
    o: [
      ok('Sie verwechseln mich.', "You've got the wrong man.", 'Вы обознались.'),
      ok('Lange her. Geh nach Hause.', 'Long time. Go home.', 'Давно. Иди домой.', undefined, 'LEB_16'),
      rude('Verschwinde.', 'Get lost.', 'Отвали.'),
    ],
  },
  {
    id: 'LEB_16',
    voice: 'pendler',
    only: true,
    o: [
      ok('Das ist zu lange her.', "That's too long ago.", 'Это давно было.'),
      ok('Erzähl es mir morgen.', 'Tell me tomorrow.', 'Завтра расскажешь.'),
      odd('Leise! Nicht so laut!', 'Quiet! Not so loud!', 'Тише! Не ори!'),
    ],
  },
  {
    id: 'LEB_17',
    voice: 'pendler',
    type: ['drunk', 'nervous'],
    o: [
      ok('Ganz allein.', 'Quite alone.', 'Совсем один.'),
      ok('Geh lieber schlafen.', 'Better get some sleep.', 'Иди лучше спать.'),
      odd('Wer hört zu? Wo?', 'Who is listening? Where?', 'Кто слушает? Где?'),
    ],
  },
  {
    id: 'LEB_18',
    voice: 'informant',
    type: ['official', 'informer'],
    o: [
      ok('Ich hatte Schicht.', 'I was on shift.', 'Я на смене был.', { reason: 'shift' }, 'LEB_19'),
      ok('Ich bin nicht von hier.', "I'm not from here.", 'Я не местный.', { home: 'guest' }),
      odd('Auf welcher Versammlung?', 'What meeting?', 'На каком собрании?'),
    ],
  },
  {
    id: 'LEB_19',
    voice: 'informant',
    only: true,
    o: [
      ok('Petrow. Dritte Brigade.', 'Petrov. Third brigade.', 'Петров. Третья бригада.'),
      odd('Den kenne ich gar nicht.', "I don't know him at all.", 'Я его не знаю.'),
      rude('Fragen Sie ihn doch selbst.', 'Ask him yourself.', 'Сами его спросите.'),
    ],
  },
  {
    id: 'LEB_20',
    voice: 'informant',
    type: ['official', 'suspicious', 'informer'],
    o: [
      ok('Das gehört sich nicht.', "It isn't right.", 'Нехорошо это.'),
      ok('Davon habe ich nichts gehört.', "I haven't heard about it.", 'Я об этом не слышал.'),
      odd('Die hingen sowieso schief.', 'They hung crooked anyway.', 'Они и так криво висели.', { deny: 'poster' }),
    ],
  },
  {
    id: 'LEB_21',
    voice: 'pendler',
    type: ['student'],
    o: [
      ok('Um diese Zeit nicht mehr.', 'Not at this hour.', 'В такое время уже нет.'),
      ok('Tut mir leid, keine Ahnung.', 'Sorry, no idea.', 'Извините, не знаю.'),
      odd('Ja, da komme ich gerade her.', "Yes, I've just come from there.", 'Да, я как раз оттуда.', { then: 'LEB_22' }),
    ],
  },
  {
    id: 'LEB_22',
    voice: 'pendler',
    only: true,
    o: [
      ok('Ich meinte heute Nachmittag.', 'I meant this afternoon.', 'Я про сегодняшний день.'),
      odd('Durchs Fenster.', 'Through the window.', 'Через окно.'),
      rude('Vergessen Sie es.', 'Forget it.', 'Забудьте.'),
    ],
  },
  {
    id: 'LEB_23',
    voice: 'pendler',
    type: ['student', 'pensioner'],
    paper: ['news'],
    o: [
      ok('Die Norm ist übererfüllt.', 'The quota has been exceeded.', 'План перевыполнен.'),
      ok('Bin noch nicht dazu gekommen.', "Haven't got round to it.", 'Ещё не успел.'),
      odd('Lauter Unsinn.', 'Nothing but nonsense.', 'Чепуху пишут.'),
    ],
  },
  {
    id: 'LEB_24',
    voice: 'pendler',
    type: ['factory', 'railman'],
    o: [
      ok('Vor einer Viertelstunde.', 'A quarter of an hour ago.', 'Минут пятнадцать как.'),
      ok('Ich komme gerade von der anderen.', "I've just come off the other one.", 'Я как раз с другой.', { reason: 'shift' }),
      odd('Welche Schicht?', 'What shift?', 'Какая смена?'),
    ],
  },
  {
    id: 'LEB_25',
    voice: 'pendler',
    type: ['factory', 'pensioner'],
    o: [
      ok('Leider nein, Kamerad.', 'Afraid not, comrade.', 'Нет, товарищ.'),
      ok('Frag im Heizkeller nach.', 'Try the boiler room.', 'Спроси в котельной.'),
      rude('Sehe ich so aus?', 'Do I look like it?', 'Я похож на угольщика?'),
    ],
  },
  {
    id: 'LEB_26',
    voice: 'informantin',
    type: ['shopgirl', 'informer'],
    o: [
      ok('Ja, das Brot war gut.', 'Yes, the bread was good.', 'Да, хороший хлеб.', undefined, 'LEB_27'),
      ok('Nein, Sie verwechseln mich.', 'No, you must mean someone else.', 'Нет, вы меня с кем-то путаете.'),
      odd('Ich war nie in einem Laden.', "I've never been in a shop.", 'Я в магазины не хожу.'),
    ],
  },
  {
    id: 'LEB_27',
    voice: 'informantin',
    only: true,
    o: [
      ok('Dann war es vorgestern.', 'Then it was the day before.', 'Значит, позавчера.'),
      odd('Doch, Sie standen am Tresen.', 'No, you were at the counter.', 'Нет, вы стояли за прилавком.'),
      odd('Warum fragen Sie dann?', 'Then why do you ask?', 'Зачем тогда спрашиваете?'),
    ],
  },
  {
    id: 'LEB_28',
    voice: 'informantin',
    type: ['shopgirl'],
    o: [
      ok('Dreiundvierzig.', 'Forty-three.', 'Сорок третий.'),
      ok('Danke, meine halten noch.', 'Thanks, mine will do.', 'Спасибо, мои ещё целы.'),
      odd('Woher wissen Sie, dass ich Schuhe brauche?', 'How do you know I need shoes?', 'Откуда вы знаете, что мне нужны сапоги?'),
    ],
  },
  {
    id: 'LEB_29',
    voice: 'pendler',
    type: ['nervous'],
    o: [
      ok('Nein. Gehen Sie lieber ins Haus.', 'No. Better go inside.', 'Нет. Идите лучше в дом.', undefined, 'LEB_30'),
      ok('Das war der Wind.', 'It was the wind.', 'Это ветер.'),
      odd('Ich war es nicht.', "It wasn't me.", 'Это не я.'),
    ],
  },
  {
    id: 'LEB_30',
    voice: 'pendler',
    only: true,
    o: [
      ok('Da ist niemand.', "There's no one there.", 'Там никого.'),
      ok('Gehen Sie langsam weiter.', 'Just keep walking, slowly.', 'Идите медленно дальше.'),
      odd('Ich sehe ihn.', 'I can see him.', 'Я его вижу.'),
    ],
  },
  {
    id: 'LEB_31',
    voice: 'frau',
    type: ['nervous'],
    o: [
      ok('Dort steht niemand.', "There's nobody there.", 'Там никого нет.'),
      ok('Gehen Sie nach Hause.', 'Go home.', 'Идите домой.'),
      odd('Seit wann steht er dort?', 'How long has he been there?', 'Давно он там стоит?'),
    ],
  },
  {
    id: 'LEB_32',
    voice: 'pendler',
    type: ['pensioner'],
    o: [
      ok('Sie haben recht, Großvater.', "You're right, grandfather.", 'Вы правы, отец.'),
      ok('Ich bin auf dem Heimweg.', "I'm on my way home.", 'Я домой иду.', { goal: 'home' }),
      rude('Das ist lange her.', "That's long ago.", 'Когда это было.'),
    ],
  },
  {
    id: 'LEB_33',
    voice: 'pendler',
    type: ['pensioner', 'railman', 'informer'],
    o: [
      ok('Zum zweiten. Ich habe etwas vergessen.', 'The second. I forgot something.', 'Второй. Забыл кое-что.'),
      ok('Ich vertrete mir die Beine.', "I'm stretching my legs.", 'Ноги разминаю.', { goal: 'walk' }),
      odd('Ich war noch nie hier.', "I've never been here.", 'Я тут впервые.'),
    ],
  },
  {
    id: 'LEB_34',
    voice: 'pendler',
    type: ['railman'],
    o: [
      ok('Ich hole jemanden ab.', "I'm meeting someone.", 'Встречаю человека.', { person: 'friend' }, 'LEB_35'),
      ok('Den ersten, der fährt.', 'The first one that leaves.', 'Первый, какой пойдёт.', { goal: 'station' }),
      odd('Die Nummer sage ich nicht.', "I'm not telling you.", 'Номер не скажу.'),
    ],
  },
  {
    id: 'LEB_35',
    voice: 'pendler',
    only: true,
    o: [
      ok('Mit dem aus Moskau.', 'The one from Moscow.', 'Московским.'),
      ok('Das hat er nicht geschrieben.', "He didn't say.", 'Он не написал.'),
      odd('Er kommt gar nicht mit dem Zug.', "He isn't coming by train.", 'Он не поездом приедет.'),
    ],
  },
  {
    id: 'LEB_36',
    voice: 'informant',
    type: ['soldier'],
    o: [
      ok('Bei den Pionieren.', 'With the engineers.', 'В сапёрах.'),
      ok('Ausgemustert. Die Lunge.', 'Unfit. My lungs.', 'Комиссован. Лёгкие.'),
      odd('Das ist geheim.', "That's classified.", 'Это секрет.'),
    ],
  },
  {
    id: 'LEB_37',
    voice: 'informant',
    type: ['soldier', 'suspicious'],
    o: [
      ok('Sie haben mich erschreckt.', 'You startled me.', 'Вы меня напугали.'),
      ok('Mir ist nur kalt.', "I'm just cold.", 'Просто холодно.'),
      rude('Nimm die Hand weg.', 'Take your hand off me.', 'Убери руку.'),
    ],
  },
  {
    id: 'LEB_38',
    voice: 'pendler',
    type: ['kind', 'factory'],
    help: true,
    o: [
      ok('Danke, es geht schon.', "Thanks, I'm all right.", 'Спасибо, ничего.'),
      ok('Wo ist es hier sicher?', 'Where is it safe here?', 'Где тут спокойно?', undefined),
      rude('Lassen Sie mich.', 'Leave me be.', 'Оставьте меня.'),
    ],
  },
  {
    id: 'LEB_39',
    voice: 'frau',
    type: ['kind', 'babushka'],
    help: true,
    o: [
      ok('Welche Tür steht denn offen?', 'Which door is open?', 'А какая открыта?'),
      ok('Ich finde es schon, danke.', "I'll find it, thanks.", 'Найду, спасибо.'),
      odd('Woher wissen Sie, was ich suche?', "How do you know what I'm after?", 'Откуда вы знаете, что я ищу?'),
    ],
  },
];
/** Kurze Fragen, waehrend die Miliz naeher kommt: vier Sekunden, keine Sperre. */
export const HASTE: readonly Ask[] = [
  {
    id: 'JGD_14',
    voice: 'pendler',
    only: true,
    o: [
      ok('Da hinten brennt es!', "There's a fire back there!", 'Там пожар!'),
      ok('Mein Kind ist krank!', 'My child is ill!', 'Ребёнок болен!'),
      rude('Weg da!', 'Out of my way!', 'С дороги!'),
    ],
  },
  {
    id: 'JGD_15',
    voice: 'frau',
    only: true,
    o: [
      ok('Nein, ich will die Bahn noch kriegen!', "No, I'm catching the tram!", 'Нет, на трамвай спешу!', { reason: 'tram' }),
      ok('Da ist ein Betrunkener!', "There's a drunk man!", 'Там пьяный!'),
      odd('Ja!', 'Yes!', 'Да!'),
    ],
  },
];
