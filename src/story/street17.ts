import type { Ask, Opt, Scene } from './ask';
import type { Line } from './lines';
import type { VoiceId } from '../gameplay/cast';

/**
 * Gespraeche seit 0.17: sechzig neue Einstiege, fuenfzig Nachfragen, zweiundvierzig Reaktionen. Jede Frage hat ihren eigenen Gegenstand;
 * `topic` verhindert, dass zweimal hintereinander ueber dasselbe geredet wird. Texte stehen als „russisch|deutsch|englisch“, fuer Prag
 * mit einer vierten, tschechischen Fassung. Antworten: „deutsch|englisch|russisch“.
 */
export const LINES17: Line[] = [];
const say = (id: string, voice: string, t: string): void => {
    const [ru, de, en, cs] = t.split('|');
    LINES17.push({ id, voice, ru, de, en, ...(cs ? { cs } : {}) });
  },
  opt = (t: string): Opt['t'] => {
    const [de, en, ru] = t.split('|');
    return { de, en, ru };
  },
  Q = (id: string, voice: VoiceId, topic: Topic, t: string, o: Opt[], x: Partial<Ask> = {}): Ask => {
    say(id, voice, t);
    return { id, voice, topic, o, ...x };
  },
  /** stimmige Antwort */ g = (t: string, s?: Opt['say'], then?: string, re?: string): Opt => ({
    t: opt(t),
    ...(s ? { say: s } : {}),
    ...(then ? { then } : {}),
    ...(re ? { re } : {}),
  }),
  /** auffaellig */ b = (t: string, x: Partial<Opt> = {}): Opt => ({ t: opt(t), tone: 'odd', ...x }),
  /** abweisend */ r = (t: string): Opt => ({ t: opt(t), tone: 'rude' });
export type Topic =
  | 'bus'
  | 'time'
  | 'shift'
  | 'work'
  | 'home'
  | 'face'
  | 'food'
  | 'power'
  | 'cold'
  | 'missing'
  | 'noise'
  | 'number'
  | 'papers'
  | 'train'
  | 'kin'
  | 'rumour'
  | 'poster'
  | 'door'
  | 'keys'
  | 'origin'
  | 'city'
  | 'run'
  | 'torch'
  | 'recall'
  | 'light';
const ran = (s: Scene): boolean => s.ran,
  torch = (s: Scene): boolean => s.torch,
  knows =
    (...k: string[]) =>
    (s: Scene): boolean =>
      k.some((q) => s.known.includes(q)),
  only =
    (n: number) =>
    (s: Scene): boolean =>
      s.city === n;
const N = { only: true } as const;

export const STREET17: readonly Ask[] = [
  // ------------------------------------------------------------------ Einstiege: Maenner auf der Strasse
  Q(
    'S17_01',
    'pendler',
    'run',
    'Почему вы так торопитесь?|Warum haben Sie es so eilig?|Why are you in such a hurry?|Kam tak spěcháte?',
    [
      g('Meine Frau wartet.|My wife is waiting.|Жена ждёт.', undefined, 'N17_01'),
      g('Mir ist kalt.|I am cold.|Холодно.', undefined, undefined, 'R17_03'),
      b('Ich? Ich stehe doch.|Me? I am standing still.|Я? Я же стою.', { deny: 'ran' }),
    ],
    { when: ran },
  ),
  Q(
    'S17_02',
    'pendler',
    'noise',
    'Вы тоже слышали этот крик?|Haben Sie diesen Schrei auch gehört?|Did you hear that scream too?|Slyšel jste taky ten výkřik?',
    [
      g('Das war eine Katze.|That was a cat.|Это кошка.', undefined, 'N17_02'),
      g('Ja. Vom Hof dort.|Yes. From that yard.|Да. Вон со двора.', undefined, 'N17_03'),
      b('Welcher Schrei? Ich habe nicht geschrien.|What scream? I did not scream.|Какой крик? Я не кричал.'),
    ],
  ),
  Q('S17_03', 'pendler', 'shift', 'Вы с завода?|Kommen Sie aus der Fabrik?|Are you from the plant?|Jdete z fabriky?', [
    g('Aus der Gießerei, ja.|From the foundry, yes.|Из литейного, да.', { job: 'shift' }, 'N17_04'),
    g('Nein, aus der Schule.|No, from the school.|Нет, из школы.', { job: 'school' }, 'N17_05'),
    r('Sehe ich so aus?|Do I look like it?|А что, похож?'),
  ]),
  Q(
    'S17_04',
    'pendler',
    'keys',
    'Вы ключи тут не находили? На красной ленте.|Haben Sie hier Schlüssel gefunden? An einem roten Band.|Have you found any keys here? On a red ribbon.|Nenašel jste tu klíče? Na červené stužce.',
    [
      g('Nein. Ich halte die Augen offen.|No. I will keep an eye out.|Нет. Буду смотреть.', undefined, undefined, 'R17_01'),
      g('Haben Sie im Schnee gesucht?|Have you looked in the snow?|А в снегу искали?', undefined, 'N17_06'),
      b('Die gehören mir.|They are mine.|Это мои.'),
    ],
  ),
  Q(
    'S17_05',
    'pendler',
    'power',
    'У вас в доме свет есть?|Haben Sie bei sich zu Hause Strom?|Is the power on at your place?|Máte doma proud?',
    [
      g('Im ganzen Haus nicht.|Not in the whole building.|Во всём доме нет.', undefined, 'N17_07'),
      g('Ja, bei uns schon.|Yes, ours is on.|Да, у нас есть.', undefined, undefined, 'R17_05'),
      b('Woher soll ich wissen, wo ich wohne?|How should I know where I live?|Откуда мне знать, где я живу?'),
    ],
  ),
  Q(
    'S17_06',
    'pendler',
    'number',
    'Это седьмой дом? Номера не видно.|Ist das Haus Nummer sieben? Man sieht die Zahl nicht.|Is this number seven? I cannot make out the sign.|Je tohle číslo sedm? Není to vidět.',
    [
      g('Das nächste, glaube ich.|The next one, I think.|Следующий, кажется.', undefined, 'N17_08'),
      g('Ich bin selbst nicht von hier.|I am not from here myself.|Я сам не здешний.', { home: 'guest' }),
      b('Hier gibt es keine Nummern.|There are no numbers here.|Здесь нет номеров.'),
    ],
  ),
  Q(
    'S17_07',
    'pendler',
    'food',
    'Не знаете, хлебный ещё открыт?|Wissen Sie, ob der Brotladen noch offen hat?|Do you know if the bakery is still open?|Nevíte, mají v pekárně ještě otevřeno?',
    [
      g('Seit acht zu.|Closed since eight.|С восьми закрыт.', undefined, 'N17_09'),
      g('Gegenüber brennt noch Licht.|There is still a light on across the road.|Напротив ещё свет горит.'),
      r('Kaufen Sie tagsüber ein.|Shop during the day.|Днём покупать надо.'),
    ],
  ),
  Q(
    'S17_08',
    'pendler',
    'train',
    'На вокзале поезда ходят?|Fahren am Bahnhof noch Züge?|Are trains still running at the station?|Jezdí ještě vlaky?',
    [
      g('Einer noch, nach Mitternacht.|One more, after midnight.|Ещё один, после полуночи.', undefined, 'N17_10'),
      g('Ich will selbst dorthin.|I am heading there myself.|Я сам туда.', { goal: 'station' }),
      b('Hier fährt nie etwas.|Nothing ever runs here.|Здесь никогда ничего не ходит.'),
    ],
  ),
  Q(
    'S17_09',
    'pendler',
    'rumour',
    'Говорят, милиция сегодня кого-то ищет. Не слыхали?|Man sagt, die Miliz sucht heute jemanden. Haben Sie etwas gehört?|They say the militia are after someone tonight. Heard anything?|Prý dnes někoho hledají. Neslyšel jste něco?',
    [
      g('Einen Betrunkenen, sagt man.|A drunk, they say.|Пьяного, говорят.', undefined, 'N17_11'),
      g('Nein. Ich war im Kino.|No. I was at the cinema.|Нет. Я в кино был.', undefined, 'N17_12'),
      b('Nicht mich.|Not me.|Не меня.'),
    ],
  ),
  Q(
    'S17_10',
    'pendler',
    'missing',
    'Вы Колю из второго подъезда не видели? Третий день нет.|Haben Sie Kolja aus dem zweiten Aufgang gesehen? Er ist seit drei Tagen weg.|Have you seen Kolya from the second entrance? He has been gone three days.',
    [
      g('War er allein?|Was he alone?|Он один был?', undefined, 'N17_13'),
      g('Ich kenne ihn leider nicht.|I am afraid I do not know him.|К сожалению, не знаком.'),
      b('Der kommt nicht wieder.|He is not coming back.|Он не вернётся.'),
    ],
  ),
  Q(
    'S17_11',
    'pendler',
    'torch',
    'Вы из электросетей? Фонарь у вас служебный.|Sind Sie vom Elektrizitätswerk? Das ist doch eine Dienstlampe.|Are you from the electric board? That is a service torch.',
    [
      g('Ja. Irgendwo ist eine Leitung unten.|Yes. A line is down somewhere.|Да. Где-то провод оборвало.', { job: 'office' }, 'N17_14'),
      g('Geliehen. Im Treppenhaus ist es dunkel.|Borrowed. The stairwell is dark.|Одолжил. В подъезде темно.'),
      b('Gefunden.|Found it.|Нашёл.'),
    ],
    { when: torch },
  ),
  Q(
    'S17_12',
    'pendler',
    'origin',
    'Вы откуда будете? Говор не наш.|Woher kommen Sie? Sie sprechen nicht wie wir.|Where are you from? You do not talk like us.|Odkud jste? Nemluvíte jako my.',
    [
      g('Aus dem Süden. Ich besuche jemanden.|From the south. I am visiting someone.|С юга. В гости.', { home: 'guest' }, 'N17_15'),
      g('Ich bin nur heiser.|I am just hoarse.|Просто охрип.', undefined, undefined, 'R17_07'),
      r('Und Sie?|And you?|А вы?'),
    ],
  ),
  Q(
    'S17_13',
    'pendler',
    'work',
    'Слушайте, у вас в цеху люди нужны?|Hören Sie, sucht man bei Ihnen im Werk Leute?|Listen, is your plant taking on people?',
    [
      g('Fragen Sie im Kaderbüro.|Ask at the personnel office.|Спросите в отделе кадров.', undefined, 'N17_16'),
      g('Ich arbeite an einer Schule.|I work at a school.|Я в школе работаю.', { job: 'school' }),
      r('Da will keiner hin.|Nobody wants to work there.|Туда никто не хочет.'),
    ],
  ),
  Q(
    'S17_14',
    'pendler',
    'light',
    'Там наверху кто-то фонарём мигает. Это вы?|Da oben blinkt jemand mit einer Lampe. Waren Sie das?|Someone is flashing a light up there. Was that you?',
    [
      g('Nein. Aber ich habe es auch gesehen.|No. But I saw it too.|Нет. Но я тоже видел.', undefined, 'N17_17'),
      g('Ein Wackelkontakt, denke ich.|A loose contact, I think.|Контакт отходит, наверное.'),
      b('Schauen Sie nicht hin.|Do not look.|Не смотрите туда.'),
    ],
    { when: (s) => s.late },
  ),
  // ------------------------------------------------------------------ Frauen auf der Strasse
  Q('S17_15', 'frau', 'kin', 'Кого вы ищете?|Wen suchen Sie?|Who are you looking for?|Koho hledáte?', [
    g('Meinen Bruder. Dritter Stock.|My brother. Third floor.|Брата. Третий этаж.', { person: 'brother' }, 'N17_18'),
    g('Niemanden. Ich gehe nur vorbei.|Nobody. I am just passing.|Никого. Просто иду.', { person: 'nobody' }),
    r('Wer sagt, dass ich suche?|Who says I am looking?|Кто сказал, что ищу?'),
  ]),
  Q('S17_16', 'frau', 'home', 'Вы здесь живёте?|Wohnen Sie hier?|Do you live here?|Vy tu bydlíte?', [
    g('Im dritten Stock.|On the third floor.|На третьем этаже.', { home: 'here' }, 'N17_19'),
    g('Ich besuche einen Freund.|I am visiting a friend.|Я к другу.', { reason: 'friend' }, 'N17_20'),
    g('Ich habe mich verlaufen.|I am lost.|Я заблудился.', { home: 'guest' }, 'N17_21'),
  ]),
  Q(
    'S17_17',
    'frau',
    'door',
    'Это вы дверь в подъезд открытой оставили?|Haben Sie die Haustür offen gelassen?|Did you leave the front door open?|To vy jste nechal otevřené dveře?',
    [
      g('Sie klemmt. Ich drücke sie zu.|It sticks. I will push it shut.|Её заело. Закрою.', undefined, undefined, 'R17_12'),
      g('Ein Mann im Mantel ging vor mir.|A man in a coat went in before me.|Передо мной мужчина в пальто вышел.', undefined, 'N17_22'),
      r('Dann machen Sie sie doch zu.|Then close it yourself.|Сами и закройте.'),
    ],
  ),
  Q(
    'S17_18',
    'frau',
    'cold',
    'Вы же синий весь. Давно на улице?|Sie sind ja ganz blau. Sind Sie schon lange draußen?|You are blue all over. Have you been out long?|Vždyť jste celý modrý. Jste venku dlouho?',
    [
      g('Seit der Spätschicht.|Since the late shift.|С вечерней смены.', { reason: 'shift' }, 'N17_23'),
      g('Eine halbe Stunde. Es geht schon.|Half an hour. I will manage.|Полчаса. Ничего.'),
      b('Ich spüre die Kälte nicht.|I do not feel the cold.|Я холода не чувствую.'),
    ],
  ),
  Q(
    'S17_19',
    'frau',
    'poster',
    'А плакат новый вы видели? Вчера другой висел.|Haben Sie das neue Plakat gesehen? Gestern hing da ein anderes.|Have you seen the new poster? There was a different one yesterday.|Viděl jste ten nový plakát? Včera tam visel jiný.',
    [
      g('Mir ist nichts aufgefallen.|I had not noticed.|Я не заметил.', undefined, 'N17_24'),
      g('Vielleicht für den Feiertag.|Perhaps for the holiday.|Наверное, к празднику.'),
      b('Das hätte niemand sehen sollen.|Nobody was meant to see that.|Этого никто не должен был видеть.'),
    ],
  ),
  Q(
    'S17_20',
    'frau',
    'missing',
    'Вы девочку в синем пальто не видели?|Haben Sie ein Mädchen im blauen Mantel gesehen?|Have you seen a girl in a blue coat?|Neviděl jste holčičku v modrém kabátku?',
    [
      g('Nein. Wie lange ist sie fort?|No. How long has she been gone?|Нет. Давно её нет?', undefined, 'N17_25'),
      g('Am Spielplatz waren Kinder.|There were children at the playground.|На площадке были дети.', undefined, undefined, 'R17_13'),
      b('Blau? Nein. Rot.|Blue? No. Red.|Синее? Нет. Красное.'),
    ],
  ),
  Q(
    'S17_21',
    'frau',
    'noise',
    'У нас наверху всю ночь кто-то ходит. А квартира пустая.|Über uns läuft die ganze Nacht jemand. Dabei steht die Wohnung leer.|Someone walks about upstairs all night. But the flat is empty.',
    [
      g('Vielleicht der Hausmeister.|Perhaps the janitor.|Может, дворник.', undefined, 'N17_26'),
      g('Haben Sie nachgesehen?|Have you checked?|Вы проверяли?', undefined, 'N17_27'),
      b('Leer ist sie nicht.|It is not empty.|Она не пустая.'),
    ],
  ),
  Q(
    'S17_22',
    'frau',
    'food',
    'Молока не достали? Говорят, привезли.|Haben Sie Milch bekommen? Es heißt, es gab eine Lieferung.|Did you get any milk? They say there was a delivery.',
    [
      g('Schon ausverkauft.|Already sold out.|Уже разобрали.', undefined, 'N17_28'),
      g('Ich trinke Tee.|I drink tea.|Я чай пью.'),
      r('Ich stehe nicht für Milch an.|I do not queue for milk.|Я за молоком не стою.'),
    ],
  ),
  Q('S17_23', 'frau', 'time', 'У вас который час?|Wie spät ist es bei Ihnen?|What time do you have?|Kolik máte hodin?', [
    g('Gleich Mitternacht.|Nearly midnight.|Почти полночь.', undefined, 'N17_29'),
    g('Meine Uhr geht nach.|My watch is slow.|Мои отстают.'),
    b('Dieselbe wie vorhin.|The same as before.|Столько же, сколько было.'),
  ]),
  Q(
    'S17_24',
    'frau',
    'papers',
    'Вы бумажку обронили. Это ваше?|Sie haben einen Zettel verloren. Ist das Ihrer?|You dropped a piece of paper. Is it yours?',
    [
      g('Nein. Werfen Sie ihn weg.|No. Throw it away.|Нет. Выбросьте.', undefined, undefined, 'R17_15'),
      g('Ja, mein Einkaufszettel. Danke.|Yes, my shopping list. Thank you.|Да, список покупок. Спасибо.', undefined, 'N17_30'),
      b('Was steht darauf?|What does it say?|Что там написано?'),
    ],
  ),
  Q(
    'S17_25',
    'frau',
    'kin',
    'Вы на моего сына похожи. Он в армии.|Sie sehen meinem Sohn ähnlich. Er ist beim Militär.|You look like my son. He is in the army.|Jste podobný mému synovi. Je na vojně.',
    [
      g('Schreibt er?|Does he write?|Пишет?', undefined, 'N17_31'),
      g('Er kommt bestimmt bald heim.|He will be home soon.|Скоро вернётся.', undefined, undefined, 'R17_16'),
      r('Ich bin nicht Ihr Sohn.|I am not your son.|Я вам не сын.'),
    ],
  ),
  Q(
    'S17_26',
    'frau',
    'run',
    'Молодой человек, вы от кого-то бежите?|Junger Mann, laufen Sie vor jemandem weg?|Young man, are you running from someone?',
    [
      g('Vor einem Hund.|From a dog.|От собаки.', undefined, 'N17_32'),
      g('Nein. Ich wollte mich aufwärmen.|No. I was warming up.|Нет. Греюсь.'),
      b('Haben Sie ihn gesehen?|Did you see him?|Вы его видели?'),
    ],
    { when: (s) => s.ran || s.chased },
  ),
  Q(
    'S17_27',
    'frau',
    'rumour',
    'Соседку вчера ночью увезли. В чёрной машине.|Gestern Nacht haben sie meine Nachbarin abgeholt. Mit einem schwarzen Auto.|Last night they took my neighbour away. In a black car.',
    [
      g('Was hat sie getan?|What did she do?|А что она сделала?', undefined, 'N17_33'),
      g('Das tut mir leid.|I am sorry.|Мне жаль.', undefined, undefined, 'R17_17'),
      b('Sagen Sie das nicht so laut.|Do not say that so loudly.|Не говорите так громко.'),
    ],
    { when: (s) => s.late },
  ),
  Q(
    'S17_28',
    'frau',
    'bus',
    'Вы тоже автобус ждёте?|Warten Sie auch auf den Bus?|Are you waiting for the bus too?|Taky čekáte na autobus?',
    [
      g('Ich gehe zu Fuß.|I am walking.|Я пешком.', undefined, 'N17_34'),
      g('Er müsste längst da sein.|It should have been here by now.|Давно должен быть.'),
      r('Sieht es so aus?|Does it look like it?|А похоже?'),
    ],
  ),
  // ------------------------------------------------------------------ Maenner, die mehr wissen wollen
  Q(
    'S17_29',
    'informant',
    'face',
    'Я вас раньше не видел. Новенький?|Sie habe ich hier noch nie gesehen. Neu?|I have not seen you here before. New?|Vás jsem tu ještě neviděl. Jste nový?',
    [
      g('Seit Oktober, im Wohnheim.|Since October, in the hostel.|С октября, в общежитии.', { home: 'dorm' }, 'N17_35'),
      g('Nur zu Besuch.|Just visiting.|В гостях.', { home: 'guest' }, 'N17_36'),
      r('Ich Sie auch nicht.|Nor I you.|И я вас.'),
    ],
  ),
  Q(
    'S17_30',
    'informant',
    'papers',
    'Документы с собой носите? Сейчас без них нельзя.|Haben Sie Ihre Papiere dabei? Ohne geht es derzeit nicht.|Do you carry your papers? You cannot do without these days.',
    [
      g('Immer. In der Innentasche.|Always. Inside pocket.|Всегда. Во внутреннем кармане.', undefined, 'N17_37'),
      g('Ich wohne ums Eck.|I live round the corner.|Я за углом живу.', { home: 'here' }),
      b('Welche Papiere?|What papers?|Какие документы?'),
    ],
    { paper: ['pass'] },
  ),
  Q(
    'S17_31',
    'informant',
    'door',
    'Вы сейчас из того подъезда вышли. К кому ходили?|Sie kamen eben aus dem Aufgang dort. Bei wem waren Sie?|You just came out of that entrance. Who were you seeing?',
    [
      g(
        'Bei einem Kollegen. Werkzeug geholt.|A colleague. Fetched some tools.|У коллеги. Инструмент забрал.',
        { person: 'colleague' },
        'N17_38',
      ),
      g('Ich habe mich nur aufgewärmt.|I was only warming up.|Просто грелся.'),
      b('Ich war in keinem Haus.|I was not in any building.|Я ни в каком доме не был.'),
    ],
    { when: (s) => s.visited },
  ),
  Q(
    'S17_32',
    'informant',
    'recall',
    'Мне сказали, вы тут живёте. В какой же квартире?|Man sagte mir, Sie wohnen hier. In welcher Wohnung denn?|I am told you live here. Which flat would that be?',
    [
      g('Achtzehn.|Eighteen.|Восемнадцать.', { home: 'here' }, 'N17_39'),
      g('Im Nachbarhaus, zwölf.|Next door, number twelve.|В соседнем, двенадцать.', { home: 'here' }),
      b('Wer sagt das?|Who says so?|Кто сказал?', { disown: 'home' }),
    ],
    { when: knows('home:here') },
  ),
  Q(
    'S17_33',
    'informant',
    'recall',
    'Вы к другу шли, да? И как его здоровье?|Sie wollten doch zu einem Freund. Wie geht es ihm?|You were on your way to a friend, yes? How is he?',
    [
      g('Er schläft schon.|He is asleep already.|Спит уже.', { reason: 'friend' }, 'N17_40'),
      g('Nicht zu Hause. Ich versuche es morgen.|Not in. I will try tomorrow.|Не застал. Завтра зайду.', { reason: 'friend' }),
      b('Welcher Freund?|What friend?|Какой друг?', { disown: 'reason' }),
    ],
    { when: knows('reason:friend', 'goal:friend') },
  ),
  Q(
    'S17_34',
    'informant',
    'poster',
    'Стены сегодня какие-то голые. Вам не кажется?|Die Wände sind heute so kahl. Finden Sie nicht?|The walls look rather bare tonight. Do you not think so?|Ty zdi jsou dnes nějaké holé. Nezdá se vám?',
    [
      g('Der Wind reißt alles ab.|The wind tears everything down.|Ветер всё срывает.', undefined, 'N17_41'),
      g('Ich schaue auf den Weg, nicht auf die Wände.|I watch my step, not the walls.|Я под ноги смотрю.'),
      b('Acht hängen noch.|Eight are still up.|Восемь ещё висят.'),
    ],
  ),
  Q(
    'S17_35',
    'informant',
    'noise',
    'Тут хлопнуло что-то. Петарда? Вы не видели, кто бросил?|Da hat es geknallt. Ein Feuerwerkskörper? Haben Sie gesehen, wer das war?|Something went bang. A firecracker? Did you see who threw it?',
    [
      g('Kinder. Sie sind in den Hof gerannt.|Children. They ran into the yard.|Дети. Во двор убежали.', undefined, 'N17_42'),
      g('Ich dachte, ein Auspuff.|I thought it was an exhaust.|Я думал, выхлоп.'),
      b('Es hat nicht geknallt.|There was no bang.|Ничего не хлопало.'),
    ],
    { when: (s) => s.banged },
  ),
  // ------------------------------------------------------------------ Frauen, die mehr wissen wollen
  Q(
    'S17_36',
    'informantin',
    'kin',
    'А ваш товарищ где? Вы же вдвоём были.|Wo ist denn Ihr Begleiter? Sie waren doch zu zweit.|Where is your companion? There were two of you.',
    [
      g('Er ist schon vorgegangen.|He went ahead.|Вперёд ушёл.', { person: 'friend' }, 'N17_43'),
      g('Wir haben uns nur gegrüßt.|We only said hello.|Просто поздоровались.'),
      b('Ich war allein. Die ganze Zeit.|I was alone. The whole time.|Я был один. Всё время.'),
    ],
    { when: (s) => s.misha },
  ),
  Q(
    'S17_37',
    'informantin',
    'keys',
    'Ой, а вы не из домоуправления? У нас замок сломан.|Ach, sind Sie nicht von der Hausverwaltung? Bei uns ist das Schloss kaputt.|Oh, are you not from the housing office? Our lock is broken.',
    [
      g('Doch. Welcher Aufgang?|I am. Which entrance?|Оттуда. Какой подъезд?', { job: 'office' }, 'N17_44'),
      g('Nein, leider.|No, sorry.|Нет, к сожалению.'),
      b('Ich habe nichts aufgebrochen.|I did not break anything open.|Я ничего не взламывал.'),
    ],
  ),
  Q(
    'S17_38',
    'informantin',
    'home',
    'Вы в каком доме живёте? Я всех соседей знаю.|In welchem Haus wohnen Sie? Ich kenne alle Nachbarn.|Which building do you live in? I know all the neighbours.|Ve kterém domě bydlíte? Znám tu všechny.',
    [
      g('Am anderen Ende der Stadt.|At the other end of town.|На другом конце города.', { home: 'far' }, 'N17_45'),
      g('Im Wohnheim, hinter dem Werk.|In the hostel, behind the plant.|В общежитии, за заводом.', { home: 'dorm' }),
      b('Dann wissen Sie es doch.|Then you already know.|Тогда вы и так знаете.'),
    ],
  ),
  Q(
    'S17_39',
    'informantin',
    'food',
    'Угощайтесь. Своё варенье. А семья у вас большая?|Greifen Sie zu. Selbst eingekocht. Haben Sie eine große Familie?|Help yourself. My own jam. Do you have a big family?',
    [
      g('Nur mein Bruder.|Only my brother.|Только брат.', { person: 'brother' }, 'N17_46'),
      g('Danke, das ist lieb.|Thank you, that is kind.|Спасибо, вы добры.', undefined, undefined, 'R17_20'),
      r('Ich esse nichts von Fremden.|I do not eat from strangers.|Я у чужих не беру.'),
    ],
  ),
  Q(
    'S17_40',
    'informantin',
    'recall',
    'Вы говорили, со смены идёте. А смена в одиннадцать кончается.|Sie sagten, Sie kommen von der Schicht. Die endet aber um elf.|You said you were coming off shift. But that ends at eleven.',
    [
      g('Überstunden. Die Presse stand still.|Overtime. The press broke down.|Сверхурочные. Пресс встал.', { reason: 'shift' }, 'N17_47'),
      g('Danach war ich noch in der Kantine.|I stopped at the canteen after.|Потом в столовой сидел.', { reason: 'shift' }),
      b('Das habe ich nie gesagt.|I never said that.|Я такого не говорил.', { disown: 'reason' }),
    ],
    { when: knows('reason:shift') },
  ),
  Q(
    'S17_41',
    'informantin',
    'torch',
    'Фонарик у вас яркий. Кому вы светили?|Ihre Lampe ist aber hell. Wem haben Sie geleuchtet?|Your torch is bright. Who were you shining it at?',
    [
      g('Einer Katze im Keller.|A cat in the cellar.|Кошке в подвале.', undefined, 'N17_48'),
      g('Nur auf die Stufen.|Just at the steps.|Только на ступеньки.'),
      b('Ich habe niemandem geleuchtet.|I shone it at no one.|Никому я не светил.', { deny: 'torch' }),
    ],
    { when: torch },
  ),
  Q(
    'S17_42',
    'informantin',
    'light',
    'Вон в том окне только что свет погас. Вы заметили?|In dem Fenster dort ging eben das Licht aus. Haben Sie es bemerkt?|The light in that window just went out. Did you notice?|V tom okně právě zhaslo. Všiml jste si?',
    [
      g('Man geht eben schlafen.|People go to bed.|Спать легли.', undefined, 'N17_49'),
      g('Welches meinen Sie?|Which one do you mean?|Какое именно?', undefined, 'N17_50'),
      b('Die beobachten uns.|They are watching us.|Они за нами следят.'),
    ],
  ),
  // ------------------------------------------------------------------ Eine Frage, die nur hierher gehoert
  Q(
    'C17_01',
    'pendler',
    'city',
    'Шахта гудела? Мне на третью смену.|Hat die Grube schon getutet? Ich muss zur dritten Schicht.|Has the pit siren gone? I am on the third shift.',
    [
      g('Vor zehn Minuten.|Ten minutes ago.|Минут десять назад.'),
      g('Noch nicht. Gehen Sie langsam.|Not yet. Take your time.|Ещё нет. Не спешите.'),
      b('Die Grube ist seit Jahren zu.|The pit closed years ago.|Шахта давно закрыта.'),
    ],
    { when: only(1) },
  ),
  Q(
    'C17_02',
    'frau',
    'city',
    'Шарф на нос натяните. Сегодня комбинат дымит.|Ziehen Sie den Schal über die Nase. Das Kombinat raucht heute.|Pull your scarf over your nose. The works are smoking tonight.',
    [
      g('Man schmeckt es schon.|You can already taste it.|Уже на языке чувствуется.'),
      g('Danke. Wird es schlimmer?|Thanks. Will it get worse?|Спасибо. Дальше хуже?'),
      r('Ich rieche nichts.|I smell nothing.|Ничего не чую.'),
    ],
    { when: only(2) },
  ),
  Q(
    'C17_03',
    'pendler',
    'city',
    'Вы с «Воровского»? Он же завтра уходит.|Sind Sie von der „Worowski“? Die läuft doch morgen aus.|Are you off the “Vorovsky”? She sails tomorrow.',
    [
      g('Nein. Ich arbeite im Depot.|No. I work at the depot.|Нет. Я в депо.', { job: 'depot' }),
      g('Ich bringe nur jemanden hin.|I am just seeing someone off.|Провожаю только.'),
      b('Das Schiff ist leer.|The ship is empty.|Судно пустое.'),
    ],
    { when: only(3) },
  ),
  Q(
    'C17_04',
    'frau',
    'city',
    'Мосты скоро разведут. Вам на ту сторону?|Gleich gehen die Brücken hoch. Müssen Sie hinüber?|They will raise the bridges soon. Do you need to get across?',
    [
      g('Im Winter bleiben sie doch unten.|They stay down in winter.|Зимой же не разводят.', undefined, undefined, 'R17_09'),
      g('Nein, ich wohne auf dieser Seite.|No, I live on this side.|Нет, я на этой живу.', { home: 'here' }),
      b('Auf die andere Seite will niemand.|No one wants to get across.|На ту сторону никто не хочет.'),
    ],
    { when: only(4) },
  ),
  Q(
    'C17_05',
    'pendler',
    'city',
    'Вы на кургане были? Ночью туда не пускают.|Waren Sie auf dem Hügel? Nachts darf da keiner hin.|Were you up on the hill? No one is allowed there at night.',
    [
      g('Nur bis zum Tor.|Only as far as the gate.|Только до ворот.'),
      g('Ich habe Blumen hingelegt.|I left some flowers.|Цветы положил.', undefined, undefined, 'R17_10'),
      b('Sie hat den Kopf gedreht.|She turned her head.|Она голову повернула.'),
    ],
    { when: only(5) },
  ),
  Q(
    'C17_06',
    'pendler',
    'city',
    'С Уралмаша? У нас там танцы сегодня были.|Vom Uralmasch? Heute war da doch Tanz.|From Uralmash? They had a dance on tonight.',
    [
      g('Ich tanze nicht.|I do not dance.|Я не танцую.'),
      g('Darum bin ich so spät dran.|That is why I am so late.|Потому и поздно.'),
      b('Dort tanzt niemand mehr.|No one dances there any more.|Там больше не танцуют.'),
    ],
    { when: only(6) },
  ),
  Q(
    'C17_07',
    'frau',
    'city',
    'По льду через Обь не ходите. Вчера один провалился.|Gehen Sie nicht übers Eis. Gestern ist einer im Ob eingebrochen.|Do not cross the ice. A man went through into the Ob yesterday.',
    [
      g('Ich nehme die Brücke.|I will take the bridge.|Я по мосту.'),
      g('Hat man ihn herausgeholt?|Did they get him out?|Его вытащили?', undefined, undefined, 'R17_18'),
      b('Er steht noch dort.|He is still standing there.|Он ещё там стоит.'),
    ],
    { when: only(7) },
  ),
  Q(
    'C17_08',
    'pendler',
    'city',
    'Вы по трассе приехали? Говорят, замело.|Sind Sie über die Trasse gekommen? Sie soll zugeweht sein.|Did you come by the highway? They say it is snowed under.',
    [
      g('Mit dem Schiff, im Oktober.|By ship, in October.|Пароходом, в октябре.'),
      g('Ich bin schon lange hier.|I have been here a long time.|Я здесь давно.', undefined, undefined, 'R17_08'),
      b('Über die Trasse geht man nicht zurück.|You do not go back by the highway.|По трассе назад не едут.'),
    ],
    { when: only(8) },
  ),
  Q(
    'C17_09',
    'pendler',
    'city',
    'Туман с залива. Корабля не видно, а гудит.|Nebel von der Bucht. Kein Schiff zu sehen, aber es tutet.|Fog off the bay. No ship in sight, yet it sounds its horn.',
    [
      g('Es liegt auf Reede.|It is lying in the roads.|На рейде стоит.'),
      g('Ich höre es auch.|I hear it too.|Я тоже слышу.', undefined, undefined, 'R17_04'),
      b('Es ruft jemanden.|It is calling someone.|Оно кого-то зовёт.'),
    ],
    { when: only(9) },
  ),
  Q(
    'C17_10',
    'frau',
    'city',
    'Метро ещё работает? Мне на «Сокол».|Fährt die Metro noch? Ich muss zur Station Sokol.|Is the metro still running? I need to get to Sokol.',
    [
      g('Bis eins. Sie schaffen es.|Until one. You will make it.|До часу. Успеете.', undefined, undefined, 'R17_14'),
      g('Ich nehme lieber die Straßenbahn.|I prefer the tram.|Я лучше на трамвае.', { reason: 'tram' }),
      b('Gehen Sie nicht hinunter.|Do not go down there.|Не спускайтесь туда.'),
    ],
    { when: only(10) },
  ),
  Q(
    'C17_11',
    'frau',
    'city',
    'Вы отдыхающий? Из какого санатория?|Sind Sie zur Kur? In welchem Sanatorium?|Are you here for a cure? Which sanatorium?',
    [
      g('Ich besuche nur einen Freund.|I am only visiting a friend.|Я к другу приехал.', { reason: 'friend' }),
      g('Im „Metallurg“. Ich kann nicht schlafen.|At the “Metallurg”. I cannot sleep.|В «Металлурге». Не спится.', { reason: 'air' }),
      b('In dem, das es nicht gibt.|The one that does not exist.|В том, которого нет.'),
    ],
    { when: only(11) },
  ),
  Q(
    'C17_12',
    'pendler',
    'city',
    'Дорогой, фуникулёр стоит. Пешком наверх пойдёшь?|Lieber Freund, die Seilbahn steht. Gehst du zu Fuß hinauf?|My friend, the cable car has stopped. Will you climb on foot?',
    [
      g('Nur ein Stück. Der Aussicht wegen.|Just a little way. For the view.|Немного. Ради вида.'),
      g('Nein, ich bleibe unten.|No, I am staying down here.|Нет, я внизу.', undefined, undefined, 'R17_06'),
      b('Oben wartet jemand.|Someone is waiting up there.|Наверху ждут.'),
    ],
    { when: only(12) },
  ),
  Q(
    'C17_13',
    'frau',
    'city',
    'Поезд на Львов с какой платформы?|Von welchem Gleis geht der Zug nach Lwow?|Which platform for the Lvov train?',
    [
      g('Von Gleis drei.|Platform three.|С третьей.', undefined, undefined, 'R17_14'),
      g('Fragen Sie an der Auskunft.|Ask at the information desk.|Спросите в справочной.'),
      b('Der fährt heute nicht ab.|It is not leaving tonight.|Он сегодня не уйдёт.'),
    ],
    { when: only(13) },
  ),
  Q(
    'C17_14',
    'frau',
    'city',
    'Вы мне скажете за рыбу? Привоз закрыт, а я слышу — торгуются.|Sagen Sie mir was zum Fisch? Der Priwos ist zu, und doch höre ich sie feilschen.|Will you tell me about the fish? The Privoz is shut, yet I hear them haggling.',
    [
      g('Das sind die Möwen.|Those are the gulls.|Это чайки.', undefined, undefined, 'R17_11'),
      g('Morgen früh um fünf wieder.|Five tomorrow morning.|Завтра в пять утра.'),
      b('Ich höre sie auch. Sie nennen Namen.|I hear them too. They are calling names.|И я слышу. Они имена называют.'),
    ],
    { when: only(14) },
  ),
  Q(
    'C17_15',
    'pendler',
    'city',
    'После землетрясения вы в каком доме жили?|In welchem Haus haben Sie nach dem Erdbeben gewohnt?|Which building were you in after the earthquake?',
    [
      g('Im Wohnheim, mit allen anderen.|In the hostel, with everyone else.|В общежитии, как все.', { home: 'dorm' }),
      g('Ich kam erst später her.|I only came later.|Я позже приехал.', undefined, undefined, 'R17_08'),
      b('In einem, das noch wackelt.|In one that is still shaking.|В том, что ещё качается.'),
    ],
    { when: only(15) },
  ),
  Q(
    'C17_16',
    'frau',
    'city',
    'Последний трамвай уже ушёл?|Ist die letzte Straßenbahn schon weg?|Has the last tram gone already?|Poslední tramvaj už jela?',
    [
      g('Eine kommt noch, vom Depot.|One more, from the depot.|Ещё одна, из депо.', undefined, undefined, 'R17_14'),
      g('Ich gehe über die Brücke.|I am walking over the bridge.|Я через мост пешком.'),
      b('Sie fährt ohne Fahrer.|It runs without a driver.|Он едет без водителя.'),
    ],
    { when: only(16) },
  ),
  Q(
    'C17_17',
    'pendler',
    'city',
    'Слышишь Терек? Ночью он громче говорит.|Hörst du den Terek? Nachts spricht er lauter.|Do you hear the Terek? At night it speaks louder.',
    [
      g('Was sagt er?|What does it say?|Что говорит?', undefined, undefined, 'R17_02'),
      g('Ich höre nur den Wind.|I only hear the wind.|Слышу только ветер.'),
      b('Er nennt die Namen der Bergsteiger.|It names the climbers.|Имена альпинистов называет.'),
    ],
    { when: only(17) },
  ),
  Q(
    'C17_18',
    'pendler',
    'city',
    'Факел сегодня выше обычного. Не к добру.|Die Fackel brennt heute höher als sonst. Das bedeutet nichts Gutes.|The flare is higher than usual tonight. That is no good sign.',
    [
      g('Vielleicht ein neuer Kessel.|Perhaps a new boiler.|Может, новый котёл.'),
      g('Haben Sie Schicht?|Are you on shift?|Вы на смене?', undefined, undefined, 'R17_09'),
      b('Da verbrennt etwas anderes.|Something else is burning there.|Там другое горит.'),
    ],
    { when: only(18) },
  ),
  // ------------------------------------------------------------------ Nachfragen
  Q(
    'N17_01',
    'pendler',
    'run',
    'А кольца нет.|Sie tragen aber keinen Ring.|But you wear no ring.|Ale prsten nemáte.',
    [
      g('Im Werk legt man ihn ab.|You take it off at the plant.|На заводе снимают.', { job: 'shift' }),
      g('Sie ist noch nicht meine Frau.|She is not my wife yet.|Она ещё не жена.'),
      b('Welcher Ring?|What ring?|Какое кольцо?'),
    ],
    N,
  ),
  Q(
    'N17_02',
    'pendler',
    'noise',
    'Кошка? У кошки слов не бывает.|Eine Katze? Katzen benutzen keine Wörter.|A cat? Cats do not use words.|Kočka? Kočky nemluví.',
    [
      g('Was hat es gerufen?|What did it say?|А что кричали?', undefined, undefined, 'R17_02'),
      g('Dann war es ein Betrunkener.|A drunk, then.|Значит, пьяный.'),
      b('Ich habe die Wörter verstanden.|I understood the words.|Я разобрал слова.'),
    ],
    N,
  ),
  Q(
    'N17_03',
    'pendler',
    'noise',
    'Пойдёте смотреть?|Gehen Sie nachsehen?|Will you go and look?|Půjdete se podívat?',
    [
      g('Nein. Und Sie besser auch nicht.|No. And you had better not.|Нет. И вы не ходите.'),
      g('Rufen Sie lieber jemanden.|Better call someone.|Лучше позовите кого-нибудь.'),
      b('Dort ist niemand mehr.|There is nobody left there.|Там уже никого.'),
    ],
    N,
  ),
  Q(
    'N17_04',
    'pendler',
    'shift',
    'И кто у вас мастер?|Und wer ist Ihr Meister?|And who is your foreman?|A kdo je váš mistr?',
    [
      g('Petrowitsch. Wer sonst.|Petrovich. Who else.|Петрович. Кто ж ещё.', { job: 'shift' }),
      g('Ich bin erst seit Montag da.|I only started on Monday.|Я с понедельника.', { job: 'shift' }),
      b('Das wechselt ständig.|It keeps changing.|Они всё время меняются.'),
    ],
    N,
  ),
  Q(
    'N17_05',
    'pendler',
    'work',
    'Ночью? В школе?|Nachts? In der Schule?|At night? At a school?|V noci? Ve škole?',
    [
      g('Ich heize dort.|I stoke the boiler.|Я там истопник.', { job: 'school' }),
      g('Die Wandzeitung musste fertig werden.|The wall newspaper had to be finished.|Стенгазету доделывали.', { job: 'school' }),
      b('Nachts ist es dort am schönsten.|It is nicest there at night.|Ночью там лучше всего.'),
    ],
    N,
  ),
  Q(
    'N17_06',
    'pendler',
    'keys',
    'Весь двор перерыл. Посветите мне?|Den ganzen Hof habe ich umgegraben. Leuchten Sie mir mal?|I have dug up the whole yard. Would you shine a light?|Celý dvůr jsem prohrabal. Posvítíte mi?',
    [
      g('Einen Moment. Nein, hier ist nichts.|One moment. No, nothing here.|Секунду. Нет, тут пусто.'),
      g('Meine Batterie ist fast leer.|My battery is almost flat.|Батарейка садится.'),
      r('Suchen Sie bei Tag.|Search by daylight.|Днём ищите.'),
    ],
    N,
  ),
  Q(
    'N17_07',
    'pendler',
    'power',
    'А в каком это доме? У нас только первый отключали.|In welchem Haus denn? Abgeschaltet wurde nur das erste.|Which building? They only cut off the first one.|A který dům to je? Vypínali jen první.',
    [
      g('Genau in dem.|That is the one.|Вот в первом.', { home: 'here' }),
      g('Drüben, beim Werk.|Over there, by the plant.|Там, у завода.', { home: 'far' }),
      b('Es wird überall dunkel.|It is getting dark everywhere.|Везде темнеет.'),
    ],
    N,
  ),
  Q(
    'N17_08',
    'pendler',
    'number',
    'Там только что был восьмой.|Da war eben noch Nummer acht.|That was number eight a moment ago.|Tam byla před chvílí osmička.',
    [
      g('Dann sind Sie zu weit gegangen.|Then you have gone too far.|Значит, прошли мимо.'),
      g('Die Schilder sind alt.|The signs are old.|Таблички старые.'),
      b('Sie tauschen nachts die Plätze.|They swap places at night.|Они ночью меняются.'),
    ],
    N,
  ),
  Q(
    'N17_09',
    'pendler',
    'food',
    'А сами что несёте?|Und was tragen Sie da?|And what are you carrying?|A co to nesete?',
    [
      g(
        'Das letzte Brot. Wollen Sie die Hälfte?|The last loaf. Want half?|Последний батон. Хотите половину?',
        undefined,
        undefined,
        'R17_11',
      ),
      g('Werkzeug.|Tools.|Инструмент.', { job: 'shift' }),
      b('Nichts, was Sie essen können.|Nothing you could eat.|То, что не едят.'),
    ],
    N,
  ),
  Q(
    'N17_10',
    'pendler',
    'train',
    'А вам куда ехать?|Und wohin fahren Sie?|And where are you going?|A kam jedete vy?',
    [
      g('Nirgendwohin. Ich hole jemanden ab.|Nowhere. I am meeting someone.|Никуда. Встречаю.'),
      g('Nach Hause, zwei Stationen.|Home, two stops.|Домой, две станции.', { goal: 'home' }),
      b('So weit es geht.|As far as it goes.|Как можно дальше.'),
    ],
    N,
  ),
  Q(
    'N17_11',
    'pendler',
    'rumour',
    'Ради пьяного облаву не делают.|Für einen Betrunkenen macht man keine Razzia.|They do not raid for a drunk.|Kvůli opilci razii nedělají.',
    [
      g('Da haben Sie recht.|You are right there.|Тоже верно.', undefined, undefined, 'R17_04'),
      g('Ich will es gar nicht wissen.|I would rather not know.|И знать не хочу.'),
      b('Vielleicht war er nicht nur betrunken.|Perhaps he was not just drunk.|Может, не только пьяный.'),
    ],
    N,
  ),
  Q(
    'N17_12',
    'pendler',
    'rumour',
    'В кино? И что давали?|Im Kino? Was lief denn?|The cinema? What was on?|V kině? A co dávali?',
    [
      g('Etwas mit dem Krieg. Ich bin eingeschlafen.|Something about the war. I fell asleep.|Про войну. Я уснул.'),
      g(
        'Eine Komödie. Der Saal war halb leer.|A comedy. The place was half empty.|Комедию. Зал полупустой.',
        undefined,
        undefined,
        'R17_03',
      ),
      b('Einen Film über mich.|A film about me.|Фильм про меня.'),
    ],
    N,
  ),
  Q(
    'N17_13',
    'pendler',
    'missing',
    'Один. Только плакат хотел посмотреть.|Allein. Er wollte sich nur das Plakat ansehen.|Alone. He only wanted to look at the poster.',
    [
      g('Ich sage Bescheid, wenn ich ihn sehe.|I will tell you if I see him.|Увижу — скажу.', undefined, undefined, 'R17_01'),
      g('Waren Sie bei der Miliz?|Have you been to the militia?|В милиции были?'),
      b('Dann suchen Sie nicht weiter.|Then stop looking.|Тогда не ищите.'),
    ],
    N,
  ),
  Q(
    'N17_14',
    'pendler',
    'power',
    'А наряд у вас есть?|Haben Sie einen Arbeitsauftrag dabei?|Do you have a work order?',
    [
      g('Im Wagen, um die Ecke.|In the van, round the corner.|В машине, за углом.', { job: 'office' }),
      g('Den bekomme ich erst morgen.|I only get it tomorrow.|Завтра выпишут.', { job: 'office' }),
      b('Dafür braucht es keinen.|No need for one.|Он тут не нужен.'),
    ],
    N,
  ),
  Q(
    'N17_15',
    'pendler',
    'origin',
    'С юга? И сюда, зимой?|Aus dem Süden? Und dann hierher, im Winter?|From the south? And you come here, in winter?|Z jihu? A sem, v zimě?',
    [
      g('Der Arbeit wegen.|For work.|По работе.'),
      g('Mein Bruder heiratet.|My brother is getting married.|Брат женится.', { person: 'brother' }, undefined, 'R17_06'),
      b('Hier fällt man weniger auf.|One stands out less here.|Здесь меньше заметно.'),
    ],
    N,
  ),
  Q(
    'N17_16',
    'pendler',
    'work',
    'А вы за меня словечко замолвите?|Legen Sie ein gutes Wort für mich ein?|Would you put in a word for me?',
    [
      g('Wie heißen Sie?|What is your name?|Как вас зовут?', undefined, undefined, 'R17_01'),
      g('Ich bin selbst neu.|I am new myself.|Я сам новенький.'),
      r('Ich kenne Sie nicht.|I do not know you.|Я вас не знаю.'),
    ],
    N,
  ),
  Q(
    'N17_17',
    'pendler',
    'light',
    'Три раза мигнуло. Как сигнал.|Dreimal hat es geblinkt. Wie ein Zeichen.|It flashed three times. Like a signal.',
    [
      g('Ein Kind mit einer Taschenlampe.|A child with a torch.|Ребёнок с фонариком.'),
      g('Merken Sie sich das Fenster lieber nicht.|Better not remember the window.|Лучше не запоминайте окно.'),
      b('Es waren vier.|It was four.|Четыре раза.'),
    ],
    N,
  ),
  Q(
    'N17_18',
    'frau',
    'kin',
    'На третьем? Там одни Ковалёвы.|Im dritten? Da wohnen nur Kowaljows.|The third? Only the Kovalyovs live there.|Ve třetím? Tam bydlí jen Novákovi.',
    [
      g('Genau. Er wohnt zur Untermiete.|Exactly. He is their lodger.|Вот у них и снимает.', { person: 'brother' }),
      g('Dann war es der vierte.|Then it was the fourth.|Значит, на четвёртом.'),
      b('Die sind nicht mehr da.|They are not there any more.|Их там больше нет.'),
    ],
    N,
  ),
  Q(
    'N17_19',
    'frau',
    'home',
    'А почему тогда в подъезд не заходите?|Und warum gehen Sie dann nicht hinein?|Then why do you not go in?|A proč tedy nejdete dovnitř?',
    [
      g('Ich rauche noch eine.|One more smoke first.|Покурю ещё.', { home: 'here' }),
      g('Meine Mutter schläft. Ich warte ein wenig.|My mother is asleep. I am waiting a while.|Мать спит. Подожду.', { home: 'here' }),
      b('Da drin ist jemand.|There is someone in there.|Там кто-то есть.'),
    ],
    N,
  ),
  Q(
    'N17_20',
    'frau',
    'kin',
    'Как зовут вашего друга?|Wie heißt Ihr Freund?|What is your friend called?|Jak se ten váš přítel jmenuje?',
    [
      g(
        'Mischa. Er wohnt noch nicht lange hier.|Misha. He has not lived here long.|Миша. Он тут недавно.',
        { person: 'friend' },
        undefined,
        'R17_12',
      ),
      g('Andrej. Zweiter Aufgang.|Andrei. Second entrance.|Андрей. Второй подъезд.', { person: 'friend' }),
      b('Das sage ich lieber nicht.|I would rather not say.|Лучше не скажу.'),
    ],
    N,
  ),
  Q(
    'N17_21',
    'frau',
    'number',
    'А куда вам надо?|Wohin müssen Sie denn?|Where do you need to go?|A kam potřebujete?',
    [
      g('Zum Bahnhof.|To the station.|На вокзал.', { goal: 'station' }, undefined, 'R17_14'),
      g('Zurück zum Wohnheim.|Back to the hostel.|Назад в общежитие.', { home: 'dorm' }),
      b('Weg von hier.|Away from here.|Подальше отсюда.'),
    ],
    N,
  ),
  Q(
    'N17_22',
    'frau',
    'door',
    'В пальто? А лицо вы видели?|Im Mantel? Haben Sie sein Gesicht gesehen?|In a coat? Did you see his face?|V kabátě? Viděl jste mu do tváře?',
    [
      g('Nein, er hatte es eilig.|No, he was in a hurry.|Нет, он спешил.'),
      g('Ein ganz gewöhnliches Gesicht.|A perfectly ordinary face.|Обычное лицо.', undefined, undefined, 'R17_19'),
      b('Er hatte keins.|He had none.|У него его не было.'),
    ],
    N,
  ),
  Q(
    'N17_23',
    'frau',
    'cold',
    'И никто вас не ждёт?|Und niemand wartet auf Sie?|And no one is waiting for you?|A nikdo na vás nečeká?',
    [
      g('Mein Bruder. Er macht sich Sorgen.|My brother. He worries.|Брат. Волнуется.', { person: 'brother' }),
      g('Nein. Aber der Ofen.|No. But the stove is.|Нет. Только печка.', undefined, undefined, 'R17_13'),
      b('Doch. Genau das ist das Problem.|Yes. That is the trouble.|Ждут. В том и беда.'),
    ],
    N,
  ),
  Q(
    'N17_24',
    'frau',
    'poster',
    'А на нём улица нарисована. Эта самая.|Darauf ist eine Straße gemalt. Diese hier.|It shows a street. This very one.|Je na něm ulice. Právě tahle.',
    [
      g('Ein Zufall.|A coincidence.|Совпадение.', undefined, undefined, 'R17_19'),
      g('Dann gehe ich lieber weiter.|Then I had better move on.|Тогда я лучше пойду.'),
      b('Bin ich auch darauf?|Am I on it too?|А я там есть?'),
    ],
    N,
  ),
  Q(
    'N17_25',
    'frau',
    'missing',
    'С обеда. Только во двор вышла.|Seit Mittag. Sie wollte nur in den Hof.|Since midday. She only went out to the yard.|Od oběda. Šla jen na dvůr.',
    [
      g('Ich frage die Leute, die ich treffe.|I will ask the people I meet.|Буду всех спрашивать.', undefined, undefined, 'R17_13'),
      g('Sehen Sie bei den Nachbarn nach.|Check with the neighbours.|Посмотрите у соседей.'),
      b('Gehen Sie nicht in den Hof.|Do not go into the yard.|Не ходите во двор.'),
    ],
    N,
  ),
  Q(
    'N17_26',
    'frau',
    'noise',
    'Дворник в октябре умер.|Der Hausmeister ist im Oktober gestorben.|The janitor died in October.',
    [
      g('Das wusste ich nicht.|I did not know that.|Я не знал.', undefined, undefined, 'R17_17'),
      g('Dann knackt das Haus vom Frost.|Then it is the frost cracking the house.|Значит, дом от мороза трещит.'),
      b('Vielleicht weiß er es nicht.|Maybe he does not know it.|Может, он не знает.'),
    ],
    N,
  ),
  Q(
    'N17_27',
    'frau',
    'noise',
    'Боюсь. Поднимитесь со мной?|Ich traue mich nicht. Kommen Sie mit hinauf?|I do not dare. Will you come up with me?',
    [
      g('Nicht heute. Schließen Sie ab.|Not tonight. Lock your door.|Не сегодня. Запритесь.'),
      g('Fragen Sie morgen die Hausverwaltung.|Ask the housing office tomorrow.|Завтра спросите домоуправление.'),
      b('Da oben darf man nicht klopfen.|You must not knock up there.|Туда нельзя стучать.'),
    ],
    N,
  ),
  Q(
    'N17_28',
    'frau',
    'food',
    'А вы, значит, в очереди стояли? Я вас там не видела.|Sie standen also an? Ich habe Sie dort nicht gesehen.|So you were in the queue? I did not see you there.',
    [
      g('Ganz hinten.|Right at the back.|В самом конце.'),
      g('Man hat es mir erzählt.|I was told.|Мне рассказали.', undefined, undefined, 'R17_15'),
      b('Ich Sie schon.|But I saw you.|А я вас видел.'),
    ],
    N,
  ),
  Q(
    'N17_29',
    'frau',
    'time',
    'Полночь? А радио уже два раза било.|Mitternacht? Das Radio hat schon zweimal geschlagen.|Midnight? The radio has struck twice already.|Půlnoc? Rádio už bilo dvakrát.',
    [
      g('Dann geht meine Uhr falsch.|Then my watch is wrong.|Значит, мои врут.', undefined, undefined, 'R17_12'),
      g('Das Radio geht vor.|The radio runs fast.|Радио спешит.'),
      b('Es schlägt, wann es will.|It strikes when it likes.|Оно бьёт, когда хочет.'),
    ],
    N,
  ),
  Q(
    'N17_30',
    'frau',
    'papers',
    'Список? Тут девять адресов.|Ein Einkaufszettel? Da stehen neun Adressen.|A shopping list? There are nine addresses on it.',
    [
      g('Dann ist es doch nicht meiner.|Then it is not mine after all.|Тогда не мой.', undefined, undefined, 'R17_15'),
      g('Ich bringe Briefe aus.|I deliver letters.|Письма разношу.'),
      b('Geben Sie her.|Give it here.|Дайте сюда.'),
    ],
    N,
  ),
  Q(
    'N17_31',
    'frau',
    'kin',
    'Писал. До октября.|Er hat geschrieben. Bis Oktober.|He did write. Until October.|Psal. Do října.',
    [
      g('Die Post ist langsam.|The post is slow.|Почта медленная.', undefined, undefined, 'R17_16'),
      g('Haben Sie in der Kaserne angerufen?|Have you rung the barracks?|В часть звонили?'),
      b('Im Oktober hörten viele auf.|Many stopped in October.|В октябре многие перестали.'),
    ],
    N,
  ),
  Q(
    'N17_32',
    'frau',
    'run',
    'Собак здесь с лета нет. Ни одной.|Hunde gibt es hier seit dem Sommer nicht mehr. Keinen einzigen.|There have been no dogs here since summer. Not one.',
    [
      g('Dann war es ein Fuchs.|Then it was a fox.|Значит, лиса.'),
      g('Es war dunkel.|It was dark.|Темно было.', undefined, undefined, 'R17_19'),
      b('Was lief dann hinter mir?|Then what was running after me?|А кто же за мной бежал?'),
    ],
    N,
  ),
  Q(
    'N17_33',
    'frau',
    'rumour',
    'Спросила, кто плакаты рисует.|Sie hat gefragt, wer die Plakate malt.|She asked who paints the posters.',
    [
      g('Dann frage ich lieber nicht.|Then I had better not ask.|Тогда я не спрошу.', undefined, undefined, 'R17_17'),
      g('Sie kommt sicher wieder.|She will surely come back.|Она вернётся.'),
      b('Und? Wer malt sie?|And? Who paints them?|И кто же?'),
    ],
    N,
  ),
  Q(
    'N17_34',
    'frau',
    'bus',
    'Пешком? Вам что, близко?|Zu Fuß? Haben Sie es nicht weit?|On foot? Is it not far?|Pěšky? Máte to blízko?',
    [
      g('Zehn Minuten.|Ten minutes.|Минут десять.', { home: 'here' }),
      g('Weit, aber ich gehe gern.|Far, but I like walking.|Далеко, но я люблю ходить.', { home: 'far' }, undefined, 'R17_20'),
      b('Ich weiß nicht, wie weit.|I do not know how far.|Не знаю, сколько.'),
    ],
    N,
  ),
  Q(
    'N17_35',
    'informant',
    'face',
    'В каком? Их тут два.|In welchem? Es gibt zwei.|Which one? There are two.|Ve které? Jsou tu dvě.',
    [
      g('In dem mit der kaputten Uhr.|The one with the broken clock.|Где часы сломаны.', { home: 'dorm' }),
      g('Im neuen, vierter Stock.|The new one, fourth floor.|В новом, четвёртый этаж.', { home: 'dorm' }),
      b('Ist das wichtig?|Does it matter?|Это важно?'),
    ],
    N,
  ),
  Q(
    'N17_36',
    'informant',
    'face',
    'И надолго к нам?|Und wie lange bleiben Sie?|And how long are you staying?|A jak dlouho se zdržíte?',
    [
      g('Bis Sonntag.|Until Sunday.|До воскресенья.', { home: 'guest' }, undefined, 'R17_04'),
      g('Bis die Arbeit getan ist.|Until the job is done.|Пока дела не закончу.'),
      b('Nur noch heute Nacht.|Only tonight.|Только эту ночь.'),
    ],
    N,
  ),
  Q(
    'N17_37',
    'informant',
    'papers',
    'Покажите. Просто любопытно.|Zeigen Sie mal. Reine Neugier.|Show me. Just curious.',
    [
      g('Der Miliz zeige ich sie gern.|I will gladly show the militia.|Милиции покажу.'),
      g('Mit kalten Händen? Ein andermal.|With cold hands? Another time.|Руки замёрзли. В другой раз.', undefined, undefined, 'R17_05'),
      b('Ich habe sie doch nicht dabei.|I do not have them after all.|Вообще-то они дома.'),
    ],
    { ...N, paper: ['pass', 'forged'] },
  ),
  Q(
    'N17_38',
    'informant',
    'work',
    'Инструмент? А где он?|Werkzeug? Wo ist es denn?|Tools? Where are they then?',
    [
      g('In der Tasche.|In the bag.|В сумке.', { person: 'colleague' }),
      g('Er hatte es selbst noch nicht.|He did not have them yet.|Он ещё не принёс.'),
      b('Welches Werkzeug?|What tools?|Какой инструмент?'),
    ],
    N,
  ),
  Q(
    'N17_39',
    'informant',
    'recall',
    'Восемнадцатая с лета опечатана.|Die Achtzehn ist seit dem Sommer versiegelt.|Number eighteen has been sealed since summer.',
    [
      g('Achtzehn a. Der Hinterhof.|Eighteen A. The back yard.|Восемнадцать «а». Со двора.', { home: 'here' }),
      g('Dann hat man sich verschrieben.|Then someone wrote it down wrong.|Значит, записали неверно.', undefined, undefined, 'R17_07'),
      b('Ich weiß. Ich war drin.|I know. I have been inside.|Знаю. Я там был.'),
    ],
    N,
  ),
  Q(
    'N17_40',
    'informant',
    'recall',
    'Спит? А вы от него идёте?|Er schläft? Und Sie kommen von dort?|Asleep? And you have come from there?',
    [
      g('Ich habe nur kurz geklopft.|I only knocked briefly.|Только постучал.', { reason: 'friend' }),
      g('Seine Frau hat es gesagt.|His wife said so.|Жена сказала.', { reason: 'friend' }, undefined, 'R17_05'),
      b('Ich habe ihm beim Schlafen zugesehen.|I watched him sleep.|Смотрел, как он спит.'),
    ],
    N,
  ),
  Q(
    'N17_41',
    'informant',
    'poster',
    'Ветер? А кнопки на месте.|Der Wind? Die Reißzwecken stecken aber noch.|The wind? But the tacks are still there.|Vítr? Ale připínáčky tam zůstaly.',
    [
      g('Schlechtes Papier.|Poor paper.|Бумага плохая.', undefined, undefined, 'R17_07'),
      g('Das muss der Hausmeister klären.|That is for the janitor.|Это к дворнику.'),
      b('Ich ziehe sie nie mit ab.|I never pull those out.|Их я не снимаю.'),
    ],
    N,
  ),
  Q(
    'N17_42',
    'informant',
    'noise',
    'Дети? В такой час?|Kinder? Um diese Zeit?|Children? At this hour?',
    [
      g('Halbstarke eben.|Teenagers, then.|Ну, подростки.'),
      g('Ich habe nur Schatten gesehen.|I only saw shadows.|Только тени видел.', undefined, undefined, 'R17_05'),
      b('Die schlafen nie.|They never sleep.|Они никогда не спят.'),
    ],
    N,
  ),
  Q(
    'N17_43',
    'informantin',
    'kin',
    'Вперёд? Куда же вы вдвоём собрались?|Vorgegangen? Wohin wollen Sie denn zu zweit?|Ahead? Where are the two of you off to?',
    [
      g('Zum Bahnhof.|To the station.|На вокзал.', { goal: 'station' }),
      g('Nach Hause. Er kocht Tee.|Home. He is making tea.|Домой. Он чай ставит.', { goal: 'home' }, undefined, 'R17_20'),
      b('Das darf ich nicht sagen.|I must not say.|Не могу сказать.'),
    ],
    N,
  ),
  Q(
    'N17_44',
    'informantin',
    'keys',
    'Второй. А почему ночью ходите?|Der zweite. Aber warum kommen Sie nachts?|The second. But why come at night?',
    [
      g('Der Frost wartet nicht bis morgen.|The frost will not wait.|Мороз ждать не будет.', { job: 'office' }),
      g('Ich notiere es nur.|I am only taking notes.|Я только записываю.', { job: 'office' }, undefined, 'R17_21'),
      b('Nachts sind alle zu Hause.|Everyone is home at night.|Ночью все дома.'),
    ],
    N,
  ),
  Q(
    'N17_45',
    'informantin',
    'home',
    'И что же вы тогда здесь делаете, так далеко?|Und was machen Sie dann hier, so weit weg?|Then what are you doing here, so far away?|A co tedy děláte tady, tak daleko?',
    [
      g('Die letzte Bahn war weg.|The last tram had gone.|Последний трамвай ушёл.', { reason: 'tram' }),
      g('Ich war in der Apotheke.|I was at the chemist.|В аптеку ходил.', { reason: 'chemist' }),
      b('Hier gibt es mehr Wände.|There are more walls here.|Здесь стен больше.'),
    ],
    N,
  ),
  Q(
    'N17_46',
    'informantin',
    'kin',
    'Брат? А работает он где?|Ein Bruder? Und wo arbeitet er?|A brother? And where does he work?',
    [
      g('Bei der Eisenbahn.|On the railway.|На железной дороге.', { person: 'brother' }),
      g('Er studiert noch.|He is still a student.|Учится ещё.', { person: 'brother' }, undefined, 'R17_21'),
      b('Das wüsste ich auch gern.|I would like to know that too.|Сам хотел бы знать.'),
    ],
    N,
  ),
  Q(
    'N17_47',
    'informantin',
    'recall',
    'Пресс? А муж мой там наладчик. Ничего не говорил.|Die Presse? Mein Mann ist dort Einrichter. Er hat nichts gesagt.|The press? My husband is a fitter there. He said nothing.',
    [
      g('Die kleine, in Halle zwei.|The small one, in hall two.|Малый, во втором цеху.', { job: 'shift' }),
      g('Dann kam er wohl zu spät.|Then he must have come in late.|Значит, он позже пришёл.', undefined, undefined, 'R17_22'),
      b('Ihr Mann war gar nicht dort.|Your husband was not there at all.|Вашего мужа там не было.'),
    ],
    N,
  ),
  Q(
    'N17_48',
    'informantin',
    'torch',
    'В нашем подвале? Он же заперт.|In unserem Keller? Der ist doch abgeschlossen.|In our cellar? But it is locked.',
    [
      g('Durch das Gitter.|Through the grating.|Через решётку.'),
      g('Im Nachbarhaus.|Next door.|В соседнем доме.', undefined, undefined, 'R17_21'),
      b('Jetzt nicht mehr.|Not any more.|Уже нет.'),
    ],
    N,
  ),
  Q(
    'N17_49',
    'informantin',
    'light',
    'Спать? Там никто не живёт.|Schlafen? Da wohnt niemand.|To bed? Nobody lives there.|Spát? Tam nikdo nebydlí.',
    [
      g('Dann war es ein Spiegel.|Then it was a reflection.|Значит, отражение.', undefined, undefined, 'R17_22'),
      g('Vielleicht Handwerker.|Workmen, perhaps.|Может, рабочие.'),
      b('Doch. Seit heute.|Someone does. Since today.|Живут. С сегодняшнего дня.'),
    ],
    N,
  ),
  Q(
    'N17_50',
    'informantin',
    'light',
    'Третье слева. Теперь и занавеска шевелится.|Das dritte von links. Jetzt bewegt sich auch der Vorhang.|Third from the left. Now the curtain is moving too.|Třetí zleva. Teď se hýbe i záclona.',
    [
      g('Zugluft.|A draught.|Сквозняк.'),
      g('Gehen wir lieber weiter.|We had better move on.|Пойдёмте лучше.', undefined, undefined, 'R17_22'),
      b('Winken Sie nicht.|Do not wave.|Не машите.'),
    ],
    N,
  ),
];

/**
 * Was jemand sagt, wenn das Gespraech zu Ende ist. Nach Ausgang geordnet; `re` einer Antwort geht vor. Keiner sagt in einer Nacht
 * zweimal denselben Satz, solange noch andere da sind.
 */
export const REACT17: Record<'good' | 'odd' | 'rude' | 'contradiction' | 'silent', { m: string[]; f: string[] }> = {
  good: { m: [], f: [] },
  odd: { m: [], f: [] },
  rude: { m: [], f: [] },
  contradiction: { m: [], f: [] },
  silent: { m: [], f: [] },
};
const R = (id: string, k: keyof typeof REACT17, sex: 'm' | 'f', t: string): void => {
  say(id, sex === 'm' ? 'pendler' : 'frau', t);
  REACT17[k][sex].push(id);
};
R('R17_01', 'good', 'm', 'Спасибо, добрый человек.|Danke, guter Mann.|Thank you, good man.|Děkuju, dobrý člověče.');
R('R17_02', 'good', 'm', 'Имя. Чьё-то имя.|Einen Namen. Irgendeinen Namen.|A name. Somebody’s name.|Jméno. Něčí jméno.');
R('R17_03', 'good', 'm', 'Ну, бывает.|Na ja, kommt vor.|Well, it happens.|No, stává se.');
R('R17_04', 'good', 'm', 'Вот и я так думаю.|Das denke ich auch.|That is what I think too.|To si taky myslím.');
R(
  'R17_05',
  'good',
  'm',
  'Ладно. Не буду задерживать.|Gut. Ich halte Sie nicht auf.|Fine. I will not keep you.|Dobře. Nebudu vás zdržovat.',
);
R('R17_06', 'good', 'm', 'Тогда удачи вам.|Dann viel Glück.|Good luck, then.|Tak hodně štěstí.');
R('R17_07', 'good', 'm', 'Ну да. Конечно.|Ja. Natürlich.|Yes. Of course.|No jistě.');
R('R17_08', 'good', 'm', 'Значит, свой.|Dann gehören Sie ja dazu.|One of us, then.');
R('R17_09', 'good', 'm', 'Да я пошутил.|Das war nur ein Scherz.|I was only joking.');
R('R17_10', 'good', 'm', 'Это правильно.|Das ist recht.|That is as it should be.');
R('R17_11', 'good', 'f', 'Ой, спасибо вам!|Oh, vielen Dank!|Oh, thank you!|Jé, děkuju vám!');
R('R17_12', 'good', 'f', 'А, ну тогда хорошо.|Ach so, dann ist es gut.|Ah, that is all right then.|Aha, tak to je dobře.');
R('R17_13', 'good', 'f', 'Храни вас бог.|Gott behüte Sie.|God keep you.|Pánbůh s vámi.');
R('R17_14', 'good', 'f', 'Тогда побегу!|Dann beeile ich mich!|I had better run!|Tak já poběžím!');
R('R17_15', 'good', 'f', 'Странно. Ну ладно.|Seltsam. Na gut.|Strange. Oh well.');
R('R17_16', 'good', 'f', 'Дай-то бог.|Gebe es Gott.|God willing.|Dej to pánbůh.');
R('R17_17', 'good', 'f', 'Тише. И вы тише.|Leise. Und Sie auch.|Hush. And you too.');
R('R17_18', 'good', 'f', 'Только шапку.|Nur die Mütze.|Only his hat.');
R('R17_19', 'good', 'f', 'Может быть. Может быть.|Mag sein. Mag sein.|Perhaps. Perhaps.|Možná. Možná.');
R('R17_20', 'good', 'f', 'Хороший вы человек.|Sie sind ein guter Mensch.|You are a good person.|Jste hodný člověk.');
R('R17_21', 'good', 'f', 'Вот оно что.|So ist das also.|So that is how it is.');
R('R17_22', 'good', 'f', 'Наверное, вы правы.|Wahrscheinlich haben Sie recht.|You are probably right.|Asi máte pravdu.');
R('R17_23', 'odd', 'm', 'Что-то вы странное говорите.|Sie reden seltsam.|You talk strangely.|Nějak divně mluvíte.');
R('R17_24', 'odd', 'm', 'Вам бы поспать.|Sie sollten schlafen.|You should get some sleep.|Měl byste se vyspat.');
R('R17_25', 'odd', 'm', 'Я этого не слышал.|Das habe ich nicht gehört.|I did not hear that.|Tohle jsem neslyšel.');
R('R17_26', 'odd', 'm', 'Ну-ну.|Soso.|Is that so.|No no.');
R(
  'R17_27',
  'odd',
  'f',
  'Господи. Что вы такое говорите?|Mein Gott. Was reden Sie da?|Good Lord. What are you saying?|Proboha. Co to říkáte?',
);
R('R17_28', 'odd', 'f', 'Вы меня пугаете.|Sie machen mir Angst.|You are frightening me.|Vy mě děsíte.');
R('R17_29', 'odd', 'f', 'Вам к врачу надо.|Sie gehören zum Arzt.|You need a doctor.');
R('R17_30', 'odd', 'f', 'Я лучше пойду.|Ich gehe lieber.|I had better go.|Já radši půjdu.');
R('R17_31', 'rude', 'm', 'Я же вежливо спросил.|Ich habe höflich gefragt.|I did ask politely.|Ptal jsem se slušně.');
R('R17_32', 'rude', 'm', 'Хам.|Flegel.|Lout.|Hulvát.');
R('R17_33', 'rude', 'm', 'Запомню я вас.|Sie merke ich mir.|I will remember you.');
R('R17_34', 'rude', 'f', 'Какой невоспитанный!|Wie ungezogen!|How rude!|To je nevychovanost!');
R('R17_35', 'rude', 'f', 'Мать вас не так учила.|So hat Ihre Mutter Sie nicht erzogen.|Your mother taught you better.');
R(
  'R17_36',
  'contradiction',
  'm',
  'Стойте. Вы только что другое говорили.|Halt. Eben haben Sie etwas anderes gesagt.|Wait. You said something else a moment ago.|Počkejte. Před chvílí jste říkal něco jiného.',
);
R('R17_37', 'contradiction', 'm', 'Врёте вы.|Sie lügen.|You are lying.|Lžete.');
R('R17_38', 'contradiction', 'f', 'А мне сказали по-другому.|Mir hat man es anders erzählt.|I was told otherwise.|Mně to říkali jinak.');
R('R17_39', 'contradiction', 'f', 'Неправда это.|Das ist nicht wahr.|That is not true.|To není pravda.');
R('R17_40', 'silent', 'm', 'Молчите? Ну молчите.|Sie schweigen? Dann schweigen Sie.|Nothing to say? Then say nothing.|Mlčíte? Tak mlčte.');
R('R17_41', 'silent', 'f', 'Глухой, что ли?|Sind Sie taub?|Are you deaf?|Copak jste hluchý?');
R('R17_42', 'silent', 'f', 'Я с вами разговариваю.|Ich rede mit Ihnen.|I am talking to you.|Mluvím s vámi.');
