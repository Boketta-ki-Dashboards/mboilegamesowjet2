import { ITEM } from './items';
import type { L10n } from '../levels/types';
import type { HomeType } from '../world/home-stories';
import type { Opt } from './ask';

const T = (de: string, en: string, ru: string): L10n => ({ de, en, ru });
/** Wer in einer Wohnung lebt. Bestimmt Aussehen, Stimme und vor allem, was auf eine Antwort folgt. */
export type TenantKind = 'babuschka' | 'worker' | 'pensioner' | 'janitor' | 'offduty' | 'informant' | 'nervous' | 'helper';
export const TENANTS: Record<HomeType, TenantKind[]> = {
  babuschka: ['babuschka', 'babuschka', 'pensioner'],
  worker: ['worker', 'nervous', 'helper'],
  militia: ['offduty'],
  informant: ['informant'],
  empty: [],
  rail: ['worker', 'janitor', 'helper'],
  collector: ['pensioner', 'nervous', 'helper'],
  musician: ['helper', 'nervous', 'pensioner'],
  functionary: ['informant', 'pensioner'],
  uncanny: [],
};
export const FEMALE: Record<TenantKind, boolean> = {
  babuschka: true,
  worker: false,
  pensioner: false,
  janitor: false,
  offduty: false,
  informant: false,
  nervous: true,
  helper: false,
};
/** Womit er den Fremden anspricht */
export const ASKS: Record<TenantKind, string[]> = {
  babuschka: ['HEIM_01', 'HEIM_06'],
  worker: ['HEIM_02', 'HEIM_03'],
  pensioner: ['HEIM_03'],
  janitor: ['HEIM_03', 'HEIM_02'],
  offduty: ['HEIM_05'],
  informant: ['HEIM_04'],
  nervous: ['HEIM_01'],
  helper: ['HEIM_02'],
};
export type Plea = 'wrong' | 'friend' | 'hide';
export const PLEAS: Record<Plea, L10n[]> = {
  wrong: [
    T('Entschuldigung, ich bin im falschen Stockwerk.', "Sorry, I'm on the wrong floor.", 'Простите, я ошибся этажом.'),
    T('Verzeihung. Die Tür war offen.', 'Forgive me. The door was open.', 'Извините. Дверь была открыта.'),
  ],
  friend: [
    T('Ich suche einen Freund.', "I'm looking for a friend.", 'Я ищу друга.'),
    T('Wohnt hier nicht Mischa?', "Doesn't Misha live here?", 'Разве здесь не Миша живёт?'),
  ],
  hide: [
    T('Ich muss mich kurz verstecken.', 'I need to hide for a moment.', 'Мне нужно ненадолго спрятаться.'),
    T('Bitte. Nur eine Minute.', 'Please. Just one minute.', 'Прошу вас. Одну минуту.'),
  ],
};
export const SILENTLY: Opt = { t: T('Wortlos gehen', 'Leave without a word', 'Молча уйти'), leave: true };
export type Fate7 = 'let' | 'hide' | 'gift' | 'tea' | 'leave' | 'call' | 'open' | 'hint';
/**
 * Was auf eine Antwort folgt: [bei geringem Verdacht, bei hohem]. Mehrere Moeglichkeiten werden je Nacht ausgelost, damit
 * derselbe Bewohner nicht jedes Mal gleich reagiert, aber zu seinem Wesen passt.
 */
export const REACT: Record<TenantKind, Record<Plea, [Fate7[], Fate7[]]>> = {
  babuschka: {
    wrong: [['let', 'tea'], ['let']],
    friend: [
      ['tea', 'hint', 'gift'],
      ['let', 'leave'],
    ],
    hide: [
      ['hide', 'gift'],
      ['hide', 'leave'],
    ],
  },
  worker: { wrong: [['let'], ['leave']], friend: [['gift', 'let'], ['leave']], hide: [['hide', 'open'], ['leave']] },
  pensioner: { wrong: [['let', 'tea'], ['leave']], friend: [['leave'], ['call']], hide: [['hide', 'leave'], ['call']] },
  janitor: { wrong: [['leave'], ['call']], friend: [['open'], ['leave']], hide: [['open', 'hide'], ['leave']] },
  offduty: { wrong: [['leave'], ['call']], friend: [['call'], ['call']], hide: [['call'], ['call']] },
  // Bleibt hoeflich. Telefoniert wird trotzdem, sobald der Fremde aus dem Zimmer ist
  informant: { wrong: [['let'], ['let']], friend: [['hint'], ['let']], hide: [['hide'], ['hide']] },
  nervous: { wrong: [['let'], ['leave']], friend: [['leave'], ['call']], hide: [['hide', 'call'], ['call']] },
  helper: { wrong: [['gift', 'let'], ['let']], friend: [['open', 'hint'], ['hint']], hide: [['hide'], ['hide']] },
};
/** Satz zur Folge: [Frau, Mann] */
export const SAYS: Record<Fate7 | 'steal' | 'cover' | 'betray', [string, string]> = {
  let: ['HEIM_10', 'HEIM_11'],
  hide: ['HEIM_12', 'HEIM_13'],
  gift: ['HEIM_14', 'HEIM_15'],
  tea: ['HEIM_16', 'HEIM_17'],
  leave: ['HEIM_18', 'HEIM_19'],
  call: ['HEIM_20', 'HEIM_21'],
  open: ['HEIM_31', 'HEIM_22'],
  hint: ['HEIM_23', 'HEIM_32'],
  steal: ['HEIM_24', 'HEIM_25'],
  cover: ['HEIM_27', 'HEIM_28'],
  betray: ['HEIM_30', 'HEIM_29'],
};

// ------------------------------------------------------------------ Funde
export type LootId =
  | 'cell'
  | 'food'
  | 'note'
  | 'cell50'
  | 'spare'
  | 'key'
  | 'forged'
  | 'calm'
  | 'radio'
  | 'shoes'
  | 'coat'
  | 'capacitor'
  | 'vest'
  | 'plan'
  | 'tonic'
  | 'protein'
  | 'cracker'
  | 'pradio'
  | 'felt'
  | 'thermos'
  | 'fuse'
  /** Sammlerstueck: Kennung in collection.ts */
  | 'piece'
  /** Dokument: Nummer in DOCS */
  | 'doc';
export type Rarity = 'common' | 'rare' | 'epic';
export interface LootDef {
  rarity: Rarity;
  /** Gewicht innerhalb der Stufe */ w: number;
  name: L10n;
  effect: L10n;
  /** Wo es haeufiger liegt */ likes?: HomeType[];
}
export const LOOT: Record<LootId, LootDef> = {
  cell: { rarity: ITEM.battery.rarity, w: 4, name: ITEM.battery.name, effect: ITEM.battery.effect },
  food: { rarity: ITEM.ration.rarity, w: 3, name: ITEM.ration.name, effect: ITEM.ration.effect },
  note: {
    rarity: 'common',
    w: 2,
    name: T('Zettel', 'Note', 'Записка'),
    effect: T('Etwas über die Bewohner', 'Something about who lived here', 'Кое-что о жильцах'),
  },
  cell50: { rarity: ITEM.cell50.rarity, w: 3, name: ITEM.cell50.name, effect: ITEM.cell50.effect, likes: ['militia', 'collector', 'rail'] },
  spare: { rarity: ITEM.battery.rarity, w: 3, name: ITEM.battery.name, effect: ITEM.battery.effect, likes: ['worker', 'rail'] },
  key: {
    rarity: 'rare',
    w: 2,
    name: T('Hausschlüssel', 'House key', 'Ключ от подъезда'),
    effect: T('Öffnet eine verschlossene Wohnung', 'Opens one locked flat', 'Открывает одну запертую квартиру'),
    likes: ['rail', 'babuschka', 'functionary'],
  },
  forged: {
    rarity: 'rare',
    w: 2,
    name: T('Gefälschter Ausweis', 'Forged papers', 'Поддельный паспорт'),
    effect: T('Beendet zwei Personenkontrollen', 'Ends two identity checks', 'Прекращает две проверки'),
    likes: ['informant', 'musician', 'collector'],
  },
  calm: {
    rarity: 'rare',
    w: 2,
    name: T('Beruhigungsmittel', 'Sedative', 'Успокоительное'),
    effect: T(
      'Der nächste Geisterschock lässt dich klar',
      'The next ghost shock leaves you clear-headed',
      'Следующий призрачный шок не собьёт тебя',
    ),
    likes: ['babuschka', 'uncanny', 'empty', 'musician'],
  },
  radio: {
    rarity: 'rare',
    w: 2,
    name: T('Polizeifunkgerät', 'Police radio', 'Милицейская рация'),
    effect: T(
      'Sucht er dich, verrät es 20 s lang seinen Standort',
      'When he hunts for you, it gives away his position for 20 s',
      'Когда он ищет тебя, 20 с выдаёт, где он',
    ),
    likes: ['militia', 'informant'],
  },
  shoes: {
    rarity: 'epic',
    w: 2,
    name: T('Sportschuhe', 'Running shoes', 'Кеды'),
    effect: T('+10 % Sprinttempo für diese Nacht', '+10% sprint speed for this night', '+10 % к бегу на эту ночь'),
    likes: ['worker', 'musician', 'uncanny'],
  },
  coat: {
    rarity: 'epic',
    w: 2,
    name: T('Dienstmantel', 'Official’s coat', 'Служебное пальто'),
    effect: T('Verdacht steigt 40 % langsamer', 'Suspicion rises 40% slower', 'Подозрение растёт на 40 % медленнее'),
    likes: ['militia', 'functionary', 'informant'],
  },
  capacitor: {
    rarity: 'epic',
    w: 2,
    name: T('Spezialkondensator', 'Special capacitor', 'Особый конденсатор'),
    effect: T('Eine Blendung ohne Verbrauch', 'One flash at no cost', 'Одна вспышка без расхода'),
    likes: ['worker', 'rail', 'collector'],
  },
  vest: {
    rarity: 'epic',
    w: 1,
    name: T('Schutzweste', 'Padded vest', 'Защитный жилет'),
    effect: T('Übersteht einen tödlichen Griff', 'Survives one lethal grab', 'Выдержит один смертельный захват'),
    likes: ['militia'],
  },
  plan: {
    rarity: 'epic',
    w: 2,
    name: T('Einsatzakte der Miliz', 'Militia operation file', 'Папка об операции'),
    effect: T('Seine Streife steht 60 s lang auf der Karte', 'His patrol shows on the map for 60 s', 'Его маршрут 60 с виден на карте'),
    likes: ['functionary', 'militia', 'informant'],
  },
  tonic: { rarity: ITEM.tonic.rarity, w: 3, name: ITEM.tonic.name, effect: ITEM.tonic.effect },
  protein: { rarity: ITEM.protein.rarity, w: 1, name: ITEM.protein.name, effect: ITEM.protein.effect },
  cracker: { rarity: ITEM.cracker.rarity, w: 3, name: ITEM.cracker.name, effect: ITEM.cracker.effect },
  pradio: { rarity: ITEM.pradio.rarity, w: 2, name: ITEM.pradio.name, effect: ITEM.pradio.effect },
  felt: { rarity: ITEM.felt.rarity, w: 2, name: ITEM.felt.name, effect: ITEM.felt.effect },
  thermos: { rarity: ITEM.thermos.rarity, w: 2, name: ITEM.thermos.name, effect: ITEM.thermos.effect },
  fuse: { rarity: ITEM.fuse.rarity, w: 2, name: ITEM.fuse.name, effect: ITEM.fuse.effect },
  piece: {
    rarity: 'epic',
    w: 0,
    name: T('Sammlerstück', 'Collectible', 'Находка'),
    effect: T('Bleibt für immer in der Sammlung', 'Stays in your collection for good', 'Навсегда в коллекции'),
  },
  doc: {
    rarity: 'rare',
    w: 0,
    name: T('Geheimnis', 'Secret', 'Тайна'),
    effect: T('Im Archiv abgelegt', 'Added to the archive', 'Добавлено в архив'),
  },
};

// ------------------------------------------------------------------ Geheimnisse
export interface Doc {
  id: string;
  /** Stadt oder 0 = kann ueberall liegen */ city: number;
  title: L10n;
  text: L10n;
}
/**
 * Die Akte NEUN: fuenfzehn Teile, je Stadt einer, dazu kleine Funde. Zusammen erzaehlen sie, warum jemand neun Plakate je Stadt
 * haengen liess und wer die Gestalten sind. Wer nur eine Stadt spielt, bekommt trotzdem ein geschlossenes Stueck.
 */
export const DOCS: readonly Doc[] = [
  {
    id: 'N01',
    city: 1,
    title: T('Akte NEUN, Blatt 1: Der Auftrag', 'File NINE, sheet 1: The order', 'Дело ДЕВЯТЬ, лист 1: Задание'),
    text: T(
      '„Neun Plakate je Stadt. Wer sie abnimmt, hat sie gesehen. Wer sie gesehen hat, wird beobachtet. Zweck wird nicht mitgeteilt.“',
      '“Nine posters per city. Whoever takes them down has seen them. Whoever has seen them will be watched. Purpose not disclosed.”',
      '«По девять плакатов на город. Кто снимает — тот видел. Кто видел — под наблюдением. Цель не сообщается»',
    ),
  },
  {
    id: 'N02',
    city: 2,
    title: T('Blatt 2: Der erste Versuch', 'Sheet 2: The first trial', 'Лист 2: Первая проба'),
    text: T(
      '„In Norilsk hängte man die Bögen im Winter 1957 zum ersten Mal auf. Nach dem neunten fehlte ein Mann in der Schicht. Niemand erinnerte sich an ihn.“',
      '“In Norilsk the sheets were first put up in the winter of 1957. After the ninth, a man was missing from the shift. Nobody remembered him.”',
      '«В Норильске листы впервые вывесили зимой 1957-го. После девятого в смене не хватало человека. Никто его не помнил»',
    ),
  },
  {
    id: 'N03',
    city: 3,
    title: T('Blatt 3: Funkspruch eines Schiffes', 'Sheet 3: A ship’s signal', 'Лист 3: Радиограмма с судна'),
    text: T(
      '„Neun Männer an Bord gezählt, acht in der Liste. Der neunte steht am Bug und sieht zum Hafen. Bitten um Anweisung.“',
      '“Counted nine men aboard, eight on the list. The ninth stands at the bow, looking at the port. Request instructions.”',
      '«На борту девять человек, в списке восемь. Девятый стоит на носу и смотрит на порт. Ждём указаний»',
    ),
  },
  {
    id: 'N04',
    city: 4,
    title: T('Blatt 4: Der Zeichner', 'Sheet 4: The draughtsman', 'Лист 4: Художник'),
    text: T(
      '„Die Vorlagen stammen von einem einzigen Zeichner. Er starb 1942 in dieser Wohnung. Die Entwürfe sind von 1956.“',
      '“All the originals come from one draughtsman. He died in this flat in 1942. The drafts are from 1956.”',
      '«Все эскизы сделал один художник. Он умер в этой квартире в 1942-м. Эскизы датированы 1956-м»',
    ),
  },
  {
    id: 'N05',
    city: 5,
    title: T('Blatt 5: Die Stufen', 'Sheet 5: The steps', 'Лист 5: Ступени'),
    text: T(
      '„Zählen Sie nachts die Stufen zum Hügel. Kommen Sie auf neun mehr als am Tag, kehren Sie um.“',
      '“Count the steps to the hill at night. If there are nine more than by day, turn back.”',
      '«Ночью считайте ступени на курган. Если их на девять больше, чем днём, — возвращайтесь»',
    ),
  },
  {
    id: 'N06',
    city: 6,
    title: T('Blatt 6: Der Beamte', 'Sheet 6: The officer', 'Лист 6: Сотрудник'),
    text: T(
      '„Der eingesetzte Milizionär wurde 1961 als vermisst gemeldet. Seither tritt er in jeder Stadt pünktlich seinen Dienst an.“',
      '“The officer assigned was reported missing in 1961. Since then he has reported for duty on time in every city.”',
      '«Назначенный сотрудник пропал без вести в 1961-м. С тех пор в каждом городе он вовремя заступает на службу»',
    ),
  },
  {
    id: 'N07',
    city: 7,
    title: T('Blatt 7: Messprotokoll', 'Sheet 7: Measurement log', 'Лист 7: Протокол измерений'),
    text: T(
      '„Vor jeder Erscheinung sinkt die Netzspannung um genau neun Volt. Danach fehlen auf allen Uhren neun Sekunden.“',
      '“Before each apparition the mains voltage drops by exactly nine volts. Afterwards every clock is nine seconds short.”',
      '«Перед каждым явлением напряжение падает ровно на девять вольт. После него все часы отстают на девять секунд»',
    ),
  },
  {
    id: 'N08',
    city: 8,
    title: T('Blatt 8: Eine Liste ohne Namen', 'Sheet 8: A list without names', 'Лист 8: Список без имён'),
    text: T(
      '„Wir schreiben Nummern, weil die Namen über Nacht aus dem Papier verschwinden. Nummer 9 steht jeden Morgen wieder da.“',
      '“We write numbers, because overnight the names vanish from the paper. Every morning number 9 is back.”',
      '«Пишем номера: имена за ночь исчезают с бумаги. Номер 9 каждое утро снова на месте»',
    ),
  },
  {
    id: 'N09',
    city: 9,
    title: T('Blatt 9: Zugbegleiter', 'Sheet 9: The conductor', 'Лист 9: Проводник'),
    text: T(
      '„Auf der langen Strecke steigt in jeder Stadt derselbe Mann mit Schiebermütze ein. Er zahlt nie. Er fragt nur, ob du schon weiter bist.“',
      '“On the long line the same man in a flat cap boards in every city. He never pays. He only asks whether you have moved on yet.”',
      '«На дальнем поезде в каждом городе садится один и тот же человек в кепке. Не платит. Только спрашивает, проехал ли ты дальше»',
    ),
  },
  {
    id: 'N10',
    city: 10,
    title: T('Blatt 10: Beschluss', 'Sheet 10: Resolution', 'Лист 10: Постановление'),
    text: T(
      '„Die Operation wird 1976 abgeschlossen. Der letzte Sammler nimmt alle neunzig ab. Danach braucht es ihn nicht mehr. Unterschrift: unleserlich.“',
      '“The operation will be concluded in 1976. The last collector takes down all ninety. After that he is no longer needed. Signature: illegible.”',
      '«Операция завершается в 1976-м. Последний собиратель снимет все девяносто. После этого он больше не нужен. Подпись неразборчива»',
    ),
  },
  {
    id: 'N11',
    city: 11,
    title: T('Anlage A: Kurbericht', 'Annex A: Sanatorium report', 'Приложение А: Курортная карта'),
    text: T(
      '„Der Patient malt jeden Tag dasselbe Zimmer. Es ist das Zimmer nebenan. Dort wohnt seit dem Frühjahr niemand.“',
      '“The patient paints the same room every day. It is the room next door. Nobody has lived there since spring.”',
      '«Пациент каждый день рисует одну и ту же комнату. Это соседняя. Там с весны никто не живёт»',
    ),
  },
  {
    id: 'N12',
    city: 12,
    title: T('Anlage B: Trinkspruch', 'Annex B: A toast', 'Приложение Б: Тост'),
    text: T(
      '„Auf den, der fehlt. Wir decken für ihn mit. Heute hat er sein Glas geleert.“',
      '“To the one who is missing. We always set his place. Today he emptied his glass.”',
      '«За того, кого нет. Мы всегда ставим ему бокал. Сегодня он его выпил»',
    ),
  },
  {
    id: 'N13',
    city: 13,
    title: T('Anlage C: Gleis 9', 'Annex C: Platform 9', 'Приложение В: Девятый путь'),
    text: T(
      '„Der Zug auf Gleis 9 hat keinen Fahrplan. Alle Reisenden darin tragen dein Gesicht, nur unterschiedlich alt.“',
      '“The train on platform 9 has no timetable. Every passenger in it has your face, only at different ages.”',
      '«У поезда на девятом пути нет расписания. У всех пассажиров твоё лицо, только разного возраста»',
    ),
  },
  {
    id: 'N14',
    city: 14,
    title: T('Anlage D: Zoll', 'Annex D: Customs', 'Приложение Г: Таможня'),
    text: T(
      '„Kiste ohne Absender. Inhalt laut Papier: neun Plakate. Inhalt bei Öffnung: neun leere Rahmen und eine warme Schiebermütze.“',
      '“Crate without sender. Contents as declared: nine posters. Contents when opened: nine empty frames and a warm flat cap.”',
      '«Ящик без отправителя. По бумагам: девять плакатов. При вскрытии: девять пустых рамок и тёплая кепка»',
    ),
  },
  {
    id: 'N15',
    city: 15,
    title: T('Anlage E: Der Heimweg', 'Annex E: The way home', 'Приложение Д: Дорога домой'),
    text: T(
      '„Wenn du das liest, bist du weiter gekommen als ich. Dreh dich beim neunten nicht um. M.“',
      '“If you are reading this, you got further than I did. Do not turn round at the ninth. M.”',
      '«Если ты это читаешь, ты прошёл дальше меня. На девятом не оборачивайся. М.»',
    ),
  },
  {
    id: 'K01',
    city: 0,
    title: T('Foto von Mischa', 'Photo of Misha', 'Фотография Миши'),
    text: T(
      'Mischa, jünger, vor diesem Haus. Auf der Rückseite: „Er kennt mich nicht mehr. Umso besser.“',
      'Misha, younger, in front of this house. On the back: “He no longer knows me. So much the better.”',
      'Миша, моложе, перед этим домом. На обороте: «Он меня больше не помнит. Тем лучше»',
    ),
  },
  {
    id: 'K02',
    city: 0,
    title: T('Schwarze Liste', 'Blacklist', 'Чёрный список'),
    text: T(
      'Dreißig Namen aus diesem Hof, achtundzwanzig durchgestrichen. Der vorletzte wohnt nebenan. Der letzte ist deiner.',
      'Thirty names from this yard, twenty-eight crossed out. The last but one lives next door. The last is yours.',
      'Тридцать фамилий из этого двора, двадцать восемь зачёркнуты. Предпоследняя — сосед. Последняя — твоя',
    ),
  },
  {
    id: 'K03',
    city: 0,
    title: T('Akte über dich', 'A file on you', 'Папка на тебя'),
    text: T(
      '„Bewegt sich nachts. Bleibt vor Bildern stehen. Spricht mit jemandem, den unsere Leute nicht sehen.“',
      '“Moves at night. Stops in front of pictures. Talks to someone our people cannot see.”',
      '«Ходит по ночам. Останавливается у картин. Говорит с кем-то, кого наши люди не видят»',
    ),
  },
  {
    id: 'K04',
    city: 0,
    title: T('KGB-Bericht über die Erscheinungen', 'KGB report on the apparitions', 'Отчёт КГБ о явлениях'),
    text: T(
      '„Sie greifen nicht an, wenn man wegsieht. Sie greifen an, wenn man hinsieht. Unsere Leute sollen wegsehen.“',
      '“They do not attack when you look away. They attack when you look. Our people are to look away.”',
      '«Не нападают, если отвернуться. Нападают, если смотреть. Нашим людям — отворачиваться»',
    ),
  },
  {
    id: 'K05',
    city: 0,
    title: T('Warnung eines Vormieters', 'A former tenant’s warning', 'Предупреждение прежнего жильца'),
    text: T(
      'Mit Bleistift hinter der Tapete: „Nicht der Schrank im Schlafzimmer. Da wohnt schon jemand.“',
      'In pencil behind the wallpaper: “Not the wardrobe in the bedroom. Someone already lives there.”',
      'Карандашом под обоями: «Только не шкаф в спальне. Там уже живут»',
    ),
  },
  {
    id: 'K06',
    city: 0,
    title: T('Tonband, Abschrift', 'Tape, transcript', 'Плёнка, расшифровка'),
    text: T(
      '„— Wie viele Schritte hören Sie? — Zwei. — Und wie viele Leute sind in Ihrem Flur? — …“ Hier endet das Band.',
      '“— How many footsteps do you hear? — Two. — And how many people are in your hallway? — …” The tape ends here.',
      '«— Сколько шагов вы слышите? — Двоих. — А сколько человек в вашем коридоре? — …» Плёнка обрывается',
    ),
  },
  {
    id: 'K07',
    city: 0,
    title: T('Kinderzeichnung', 'Child’s drawing', 'Детский рисунок'),
    text: T(
      'Ein Haus, eine Familie, ein sehr großer Mann im Fenster. Darunter: „Onkel passt auf.“',
      'A house, a family, a very tall man in the window. Underneath: “Uncle is watching over us.”',
      'Дом, семья, в окне очень высокий человек. Подпись: «Дядя следит»',
    ),
  },
  {
    id: 'K08',
    city: 0,
    title: T('Dienstanweisung', 'Standing order', 'Служебная инструкция'),
    text: T(
      '„Wer die Leiche eines Mannes mit Schiebermütze findet, meldet nichts. Am nächsten Abend ist er wieder im Dienst.“',
      '“Anyone who finds the body of a man in a flat cap reports nothing. By the next evening he is on duty again.”',
      '«Кто найдёт тело мужчины в кепке — не сообщать. К следующему вечеру он снова на посту»',
    ),
  },
  {
    id: 'K09',
    city: 0,
    title: T('Telefonrechnung', 'Telephone bill', 'Телефонный счёт'),
    text: T(
      'Neun Gespräche in einer Nacht, alle an die eigene Nummer. Dauer jeweils neun Sekunden.',
      'Nine calls in one night, all to its own number. Nine seconds each.',
      'Девять звонков за ночь, все на свой же номер. По девять секунд каждый',
    ),
  },
  {
    id: 'K10',
    city: 0,
    title: T('Brief an den Finder', 'Letter to the finder', 'Письмо тому, кто найдёт'),
    text: T(
      '„Ich habe acht abgenommen und bin gegangen. Seitdem hängt das neunte jede Nacht in meinem Flur.“',
      '“I took down eight and left. Ever since, the ninth hangs in my hallway every night.”',
      '«Я снял восемь и ушёл. С тех пор девятый каждую ночь висит у меня в коридоре»',
    ),
  },
];
export const doc = (id: string): Doc | undefined => DOCS.find((d) => d.id === id);
/** Grosses Geheimnis der Stadt */
export const cityDoc = (n: number): Doc => DOCS.find((d) => d.city === n)!;
/** Ort des grossen Geheimnisses je Stadt */
export type Cache = 'looseBoard' | 'wallSafe' | 'hollowRadio' | 'casket';
export const CACHE: Record<number, Cache> = {
  1: 'looseBoard',
  2: 'wallSafe',
  3: 'hollowRadio',
  4: 'wallSafe',
  5: 'casket',
  6: 'looseBoard',
  7: 'hollowRadio',
  8: 'looseBoard',
  9: 'casket',
  10: 'wallSafe',
  11: 'casket',
  12: 'looseBoard',
  13: 'wallSafe',
  14: 'casket',
  15: 'hollowRadio',
};
/** Zahlenraetsel der Schatullen: Der Hinweis steht im Deckel, die Loesung liegt in der Wohnung und in der Zahl der Nacht */
export const RIDDLES: Record<number, { clue: L10n; code: string; wrong: string[] }> = {
  5: {
    clue: T(
      'Im Deckel eingeritzt: „Tag und Monat auf dem Kalender, heute.“',
      'Scratched into the lid: “Day and month on the calendar, today.”',
      'Нацарапано на крышке: «Число и месяц на календаре, сегодня»',
    ),
    code: '1412',
    wrong: ['1976', '0109', '2512'],
  },
  9: {
    clue: T(
      'Im Deckel eingeritzt: „Plakate je Stadt, Städte, Plakate zusammen.“',
      'Scratched into the lid: “Posters per city, cities, posters in all.”',
      'Нацарапано: «Плакатов на город, городов, плакатов всего»',
    ),
    code: '91090',
    wrong: ['91019', '10990', '90910'],
  },
  11: {
    clue: T(
      'Im Deckel eingeritzt: „Dreimal die Uhr, die hier stehen blieb: neun.“',
      'Scratched into the lid: “Three times the hour at which the clock stopped here: nine.”',
      'Нацарапано: «Трижды тот час, на котором встали часы: девять»',
    ),
    code: '999',
    wrong: ['333', '369', '963'],
  },
  14: {
    clue: T(
      'Im Deckel eingeritzt: „Drei, dann das Doppelte, dann das Dreifache.“',
      'Scratched into the lid: “Three, then twice that, then three times.”',
      'Нацарапано: «Три, потом вдвое, потом втрое»',
    ),
    code: '369',
    wrong: ['396', '333', '936'],
  },
};
