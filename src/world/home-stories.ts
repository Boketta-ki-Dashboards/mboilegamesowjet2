import type { L10n } from '../levels/types';
import type { ItemId } from './kit-home';
import type { RoomKind } from './home-plans';

/** Zehn Wohnungstypen. Was eine Wohnung erzaehlt, steht in ihren Dingen; der Zettel darin ergaenzt es nur. */
export type HomeType =
  'babuschka' | 'worker' | 'militia' | 'informant' | 'empty' | 'rail' | 'collector' | 'musician' | 'functionary' | 'uncanny';
export const HOME_TYPES: readonly HomeType[] = [
  'babuschka',
  'worker',
  'militia',
  'informant',
  'empty',
  'rail',
  'collector',
  'musician',
  'functionary',
  'uncanny',
];
export interface Story {
  id: string;
  type: HomeType;
  /** Dinge mit Vorrang vor der ueblichen Einrichtung; on:x stellt x auf das letzte Moebel mit Platte */ items: Partial<
    Record<RoomKind, (ItemId | `on:${ItemId}` | 'hide' | 'chair:dining' | 'chair:desk' | 'chair:kTable')[]>
  >;
  without?: ItemId[];
  lit?: boolean;
  name: L10n;
  /** Fund: ein Zettel, Brief oder Heft */ note: L10n;
}
const T = (de: string, en: string, ru: string): L10n => ({ de, en, ru });
/** Reihenfolge der Wohnungen je Stadt: Haus, Geschoss, rechts vor links. Nie zweimal derselbe Typ in einem Haus. */
export const TYPES: Record<number, HomeType[]> = {
  1: ['babuschka', 'worker', 'militia', 'empty', 'rail', 'informant', 'collector', 'uncanny'],
  2: ['worker', 'informant', 'babuschka', 'functionary', 'musician', 'empty', 'militia', 'rail'],
  3: ['worker', 'babuschka', 'collector', 'empty'],
  4: ['musician', 'uncanny'],
  5: ['babuschka', 'functionary', 'collector', 'empty'],
  6: ['worker', 'militia', 'informant', 'babuschka'],
  7: ['collector', 'worker', 'musician', 'informant', 'rail', 'babuschka', 'empty', 'uncanny'],
  8: ['empty', 'worker', 'uncanny', 'babuschka'],
  9: ['rail', 'babuschka', 'militia', 'collector', 'worker', 'informant', 'musician', 'empty'],
  10: ['functionary', 'informant', 'musician', 'babuschka'],
  11: ['musician', 'babuschka', 'functionary', 'empty'],
  12: ['babuschka', 'collector', 'musician', 'worker', 'empty', 'uncanny', 'informant', 'rail'],
  13: ['rail', 'babuschka', 'militia', 'uncanny'],
  14: ['musician', 'informant', 'babuschka', 'rail'],
  15: ['babuschka', 'worker', 'rail', 'collector', 'militia', 'functionary', 'empty', 'musician'],
  16: ['musician', 'babuschka', 'informant', 'collector', 'worker', 'empty', 'functionary', 'rail'],
  17: ['worker', 'babuschka', 'rail', 'collector', 'militia', 'musician', 'empty', 'uncanny'],
  18: ['informant', 'babuschka', 'militia', 'collector', 'worker', 'rail', 'empty', 'functionary'],
  19: ['rail', 'babuschka', 'worker', 'musician', 'empty', 'collector', 'militia', 'uncanny'],
  20: ['collector', 'informant', 'babuschka', 'uncanny', 'functionary', 'musician', 'empty', 'militia'],
  21: ['empty', 'uncanny', 'rail', 'worker', 'musician', 'collector', 'babuschka', 'functionary'],
};
export const STORIES: readonly Story[] = [
  {
    id: 'two',
    type: 'babuschka',
    items: {
      living: ['dining', 'on:samovar', 'chair:dining', 'armchair', 'tapestry', 'portrait', 'clock', 'vitrine', 'rug', 'sofa'],
      bed: ['ironBed', 'hide', 'night'],
    },
    name: T('Gedeckt für zwei', 'Set for two', 'Накрыто на двоих'),
    note: T(
      '„Ich decke jeden Abend für dich. Die Suppe steht auf dem Herd. Deine Maria. – 14. 12. 1969“',
      '“I set the table for you every evening. The soup is on the stove. Your Maria. – 14 Dec 1969”',
      '«Каждый вечер накрываю и на тебя. Суп на плите. Твоя Мария. 14.12.1969»',
    ),
  },
  {
    id: 'grandson',
    type: 'babuschka',
    items: {
      living: ['armchair', 'tapestry', 'radiola', 'photos', 'plant', 'sofa', 'rug', 'sewing'],
      bed: ['ironBed', 'cot', 'hide', 'chest'],
      hall: ['coatRack', 'shoes', 'calendar', 'phone'],
    },
    name: T('Warten auf den Enkel', 'Waiting for the grandson', 'В ожидании внука'),
    note: T(
      '„Oma, sie sagen, ich muss noch ein Jahr bleiben. Heb mir den Bären auf. Dein Witja.“',
      '“Grandma, they say I have to stay another year. Keep the bear for me. Your Vitya.”',
      '«Бабушка, говорят, мне ещё год служить. Сбереги моего мишку. Твой Витя»',
    ),
  },
  {
    id: 'widow',
    type: 'babuschka',
    items: {
      living: ['armchair', 'portrait', 'tapestry', 'clock', 'coffee', 'on:letters', 'birdcage', 'wallUnit', 'rug'],
      bed: ['ironBed', 'hide', 'chest', 'vanity'],
    },
    name: T('Der leere Käfig', 'The empty cage', 'Пустая клетка'),
    note: T(
      '„Der Vogel hat drei Tage lang immer zur Tür gesungen. Heute war der Käfig offen, und niemand war hier.“',
      '“For three days the bird sang at the door. Today the cage was open, and nobody had been here.”',
      '«Три дня птица пела в сторону двери. Сегодня клетка открыта, а никого не было»',
    ),
  },
  {
    id: 'packing',
    type: 'worker',
    items: {
      bed: ['wardrobe', 'suitcase', 'bed', 'hide', 'clothes'],
      hall: ['coatRack', 'shoes', 'phone', 'umbrella'],
      store: ['toolbox', 'bicycle'],
    },
    name: T('Halb gepackt', 'Half packed', 'Наполовину собрано'),
    note: T(
      '„Nur das Nötigste. Der Zug geht um 5:40. Falls ich nicht am Gleis bin, steig ohne mich ein.“',
      '“Only what we need. The train leaves at 5:40. If I am not on the platform, get on without me.”',
      '«Только самое нужное. Поезд в 5:40. Если меня не будет на перроне — садись без меня»',
    ),
  },
  {
    id: 'night',
    type: 'worker',
    items: {
      kitchen: ['kTable', 'chair:kTable', 'kitchen', 'stove', 'fridge', 'sink', 'washer'],
      living: ['sofa', 'tv', 'clothes', 'cot', 'rug', 'photos'],
      hall: ['coatRack', 'shoes', 'toolbox', 'calendar'],
    },
    lit: true,
    name: T('Nachtschicht', 'Night shift', 'Ночная смена'),
    note: T(
      '„Bin auf Schicht bis sechs. Lass niemanden herein, auch nicht die in Uniform. Papa.“',
      '“On shift till six. Let nobody in, not even the ones in uniform. Dad.”',
      '«На смене до шести. Никого не пускай, даже в форме. Папа»',
    ),
  },
  {
    id: 'bench',
    type: 'worker',
    items: { living: ['desk', 'chair:desk', 'toolbox', 'bookcase', 'sofa', 'tv', 'globe', 'rug'], store: ['bicycle', 'ladder', 'toolbox'] },
    name: T('Der Bastler', 'The tinkerer', 'Рационализатор'),
    note: T(
      '„Kondensator lädt in drei Sekunden. Blendet, aber hält nur einmal. Nicht in der Werkstatt zeigen!“',
      '“Capacitor charges in three seconds. Blinds them, but only once. Don’t show it at the workshop!”',
      '«Конденсатор заряжается за три секунды. Слепит, но хватает на один раз. В цеху не показывать!»',
    ),
  },
  {
    id: 'radio',
    type: 'militia',
    items: {
      living: ['radioTable', 'chair:desk', 'uniform', 'sofa', 'tv', 'bookcase', 'photos', 'rug'],
      hall: ['coatRack', 'phone', 'shoes', 'mirror'],
    },
    name: T('Uniform am Haken', 'Uniform on the hook', 'Форма на крючке'),
    note: T(
      '„Streife tauscht um 2 Uhr. Wer im Treppenhaus wartet, bekommt ihn zuerst.“',
      '“Patrol changes at 2. Whoever waits in the stairwell gets him first.”',
      '«Смена в два ночи. Кто ждёт в подъезде, тому он и достанется»',
    ),
  },
  {
    id: 'board',
    type: 'militia',
    items: {
      living: ['pinboard', 'desk', 'chair:desk', 'uniform', 'armchair', 'fileCabinet', 'floorLamp', 'rug'],
      bed: ['ironBed', 'hide', 'night', 'suitcase'],
    },
    name: T('Dein Gesicht an der Wand', 'Your face on the wall', 'Твоё лицо на стене'),
    note: T(
      '„Er sammelt Plakate. Warum nur Plakate? Nicht festnehmen, bevor ich das weiß.“',
      '“He collects posters. Why only posters? No arrest until I know.”',
      '«Он собирает плакаты. Почему только плакаты? Не брать, пока не пойму»',
    ),
  },
  {
    id: 'window',
    type: 'informant',
    items: {
      living: ['camera', 'recorder', 'desk', 'on:typewriter', 'chair:desk', 'sofa', 'clock'],
      hall: ['coatRack', 'phone', 'umbrella', 'mirror'],
    },
    lit: false,
    name: T('Kamera am Fenster', 'Camera at the window', 'Камера у окна'),
    note: T(
      '„22:10 Mann mit Taschenlampe betritt den Hof. 22:14 bleibt vor dem Plakat stehen. 22:15 sieht nach oben.“',
      '“22:10 man with a torch enters the yard. 22:14 stops at the poster. 22:15 looks up.”',
      '«22:10 мужчина с фонарём вошёл во двор. 22:14 стоит у плаката. 22:15 смотрит вверх»',
    ),
  },
  {
    id: 'files',
    type: 'informant',
    items: {
      living: ['fileCabinet', 'desk', 'on:typewriter', 'chair:desk', 'bookcase', 'armchair', 'pinboard', 'floorLamp'],
      kitchen: ['kTable', 'recorder', 'kitchen', 'stove'],
    },
    name: T('Akten statt Bilder', 'Files instead of pictures', 'Папки вместо картин'),
    note: T(
      '„Bürgerin aus Nr. 5 grüßt nicht mehr. Bürger aus Nr. 7 hört nachts Musik. Bitte um neues Farbband.“',
      '“Citizen from no. 5 no longer greets me. Citizen from no. 7 plays music at night. Request new ribbon.”',
      '«Гражданка из 5-й не здоровается. Гражданин из 7-й ночью слушает музыку. Прошу новую ленту»',
    ),
  },
  {
    id: 'left',
    type: 'empty',
    items: { living: ['shrouded', 'debris', 'suitcase', 'portrait', 'plant'], bed: ['ironBed', 'hide', 'debris', 'wardrobe'] },
    lit: false,
    name: T('Unter Tüchern', 'Under dust sheets', 'Под простынями'),
    note: T(
      '„Wohnung versiegelt am 3. 11. Bewohner unbekannt verzogen. Möbel verbleiben. Geräusche nicht melden.“',
      '“Flat sealed on 3 Nov. Residents moved, address unknown. Furniture remains. Do not report noises.”',
      '«Квартира опечатана 3.11. Жильцы выбыли, адрес неизвестен. Мебель остаётся. О шумах не сообщать»',
    ),
  },
  {
    id: 'dark',
    type: 'empty',
    items: { living: ['tv', 'armchair', 'debris', 'bookcase', 'portrait'], bed: ['ironBed', 'hide', 'wardrobe', 'debris'] },
    lit: false,
    name: T('Der laufende Fernseher', 'The running television', 'Включённый телевизор'),
    note: T(
      '„Er schaltet sich nachts ein, obwohl der Strom abgestellt ist. Auf dem Bild sieht man diesen Sessel.“',
      '“It turns itself on at night although the power is off. The picture shows this armchair.”',
      '«Ночью включается сам, хотя свет отключён. На экране — это самое кресло»',
    ),
  },
  {
    id: 'candle',
    type: 'empty',
    items: { living: ['candles', 'shrouded', 'debris', 'hide'], bed: ['cradle', 'ironBed', 'debris', 'hide'], kid: ['cradle', 'debris'] },
    lit: false,
    name: T('Kerzen für jemanden', 'Candles for someone', 'Свечи для кого-то'),
    note: T(
      '„Wenn die Kerzen brennen, bleibt sie im anderen Zimmer. Heute sind nur noch neun da.“',
      '“While the candles burn, she stays in the other room. Today there are only nine left.”',
      '«Пока горят свечи, она остаётся в другой комнате. Сегодня их только девять»',
    ),
  },
  {
    id: 'model',
    type: 'rail',
    items: {
      living: ['trainSet', 'railGear', 'sofa', 'tv', 'clock', 'rug', 'photos'],
      store: ['toolbox', 'ladder'],
      hall: ['coatRack', 'shoes', 'calendar', 'phone'],
    },
    name: T('Die kleine Strecke', 'The little line', 'Маленькая дорога'),
    note: T(
      '„Gleis 3 gibt es nicht. Trotzdem steht jede Nacht um 3:07 ein Zug dort. Ich habe ihn abgefertigt.“',
      '“There is no platform 3. Still, every night at 3:07 a train stands there. I dispatched it.”',
      '«Третьего пути нет. И всё же каждую ночь в 3:07 там стоит поезд. Я его отправил»',
    ),
  },
  {
    id: 'timetable',
    type: 'rail',
    items: {
      living: ['railGear', 'desk', 'chair:desk', 'radiola', 'sofa', 'clock', 'bookcase', 'rug'],
      bed: ['ironBed', 'hide', 'suitcase', 'night'],
    },
    name: T('Immer abfahrbereit', 'Always ready to leave', 'Всегда готов к отъезду'),
    note: T(
      '„Koffer steht gepackt neben dem Bett, seit 1953. Man weiß nie, wann sie klopfen.“',
      '“The case has stood packed beside the bed since 1953. You never know when they will knock.”',
      '«Чемодан стоит у кровати с 1953-го. Никогда не знаешь, когда постучат»',
    ),
  },
  {
    id: 'glass',
    type: 'collector',
    items: {
      living: ['showcase', 'collection', 'vitrine', 'armchair', 'floorLamp', 'rug', 'bookcase'],
      study: ['desk', 'collection', 'chair:desk', 'globe', 'bookcase'],
    },
    name: T('Hinter Glas', 'Behind glass', 'Под стеклом'),
    note: T(
      '„Stück 212: Knopf eines Mantels, gefunden im Schnee, noch warm. Besitzer nicht ermittelt.“',
      '“Item 212: button from a coat, found in the snow, still warm. Owner not identified.”',
      '«Предмет 212: пуговица от пальто, найдена в снегу, ещё тёплая. Владелец не установлен»',
    ),
  },
  {
    id: 'chess',
    type: 'collector',
    items: {
      living: ['chess', 'bookcase', 'collection', 'globe', 'armchair', 'sofa', 'tapestry', 'rug'],
      hall: ['coatRack', 'umbrella', 'mirror', 'phone'],
    },
    name: T('Die offene Partie', 'The open game', 'Неоконченная партия'),
    note: T(
      '„Ich spiele Weiß. Jeden Morgen hat Schwarz gezogen. Er spielt gut.“',
      '“I play white. Every morning black has moved. He plays well.”',
      '«Я играю белыми. Каждое утро чёрные уже сходили. Играет он хорошо»',
    ),
  },
  {
    id: 'piano',
    type: 'musician',
    items: {
      living: ['piano', 'musicStand', 'armchair', 'floorLamp', 'rug', 'bookcase', 'photos', 'sofa'],
      study: ['desk', 'musicStand', 'bookcase'],
    },
    name: T('Das verstimmte Klavier', 'The piano out of tune', 'Расстроенное пианино'),
    note: T(
      '„Man hat mir das Konzert verboten. Seitdem spiele ich nachts nur noch die Pausen.“',
      '“They banned my concert. Since then I play only the rests, at night.”',
      '«Концерт запретили. С тех пор по ночам играю одни паузы»',
    ),
  },
  {
    id: 'bayan',
    type: 'musician',
    items: {
      living: ['bayan', 'radiola', 'sofa', 'musicStand', 'tapestry', 'rug', 'coffee', 'on:letters'],
      kitchen: ['kTable', 'chair:kTable', 'kitchen', 'stove', 'sink', 'stool'],
    },
    name: T('Das letzte Lied', 'The last song', 'Последняя песня'),
    note: T(
      '„Das Lied hat vier Strophen. Bei der vierten klopft es. Also höre ich nach der dritten auf.“',
      '“The song has four verses. At the fourth, someone knocks. So I stop after the third.”',
      '«В песне четыре куплета. На четвёртом стучат. Поэтому я останавливаюсь на третьем»',
    ),
  },
  {
    id: 'bust',
    type: 'functionary',
    items: {
      living: ['bust', 'wallUnit', 'sofa', 'armchair', 'tv', 'rug', 'floorLamp', 'vitrine'],
      study: ['desk', 'chair:desk', 'bookcase', 'bust', 'fileCabinet', 'globe'],
      bed: ['bed', 'hide', 'wardrobe', 'vanity'],
    },
    lit: true,
    name: T('Vorsitz', 'The chair', 'Председатель'),
    note: T(
      '„Die Operation heißt intern NEUN. Niemand im Komitee will sie genehmigt haben. Auch ich nicht.“',
      '“Internally the operation is called NINE. Nobody on the committee admits to approving it. Neither do I.”',
      '«Внутри операция называется ДЕВЯТЬ. Никто в комитете не признаётся, что утвердил её. Я тоже»',
    ),
  },
  {
    id: 'phone',
    type: 'functionary',
    items: {
      living: ['desk', 'chair:desk', 'bookcase', 'bust', 'recorder', 'sofa', 'clock', 'rug'],
      hall: ['phone', 'coatRack', 'mirror', 'umbrella'],
    },
    name: T('Der Mann am Telefon', 'The man on the phone', 'Человек у телефона'),
    note: T(
      '„Wenn es dreimal klingelt, nicht abheben. Beim letzten Mal war meine eigene Stimme dran.“',
      '“If it rings three times, do not pick up. Last time it was my own voice.”',
      '«Если звонит три раза — не брать. В прошлый раз там был мой собственный голос»',
    ),
  },
  {
    id: 'you',
    type: 'uncanny',
    items: {
      living: ['pinboard', 'armchair', 'photos', 'portrait', 'floorLamp', 'coffee', 'on:letters', 'rug', 'mirror'],
      bed: ['ironBed', 'hide', 'photos', 'clothes'],
      hall: ['mirror', 'coatRack', 'phone'],
    },
    lit: true,
    name: T('Fotos von dir', 'Photos of you', 'Твои фотографии'),
    note: T(
      '„Er war noch nie hier. Trotzdem weiß er, in welcher Schublade dieser Zettel liegt.“',
      '“He has never been here. Yet he knows which drawer this note is in.”',
      '«Он никогда здесь не был. И всё же знает, в каком ящике лежит эта записка»',
    ),
  },
  {
    id: 'room',
    type: 'uncanny',
    items: {
      living: ['rocker', 'dining', 'chair:dining', 'clock', 'portrait', 'tv', 'mirror'],
      bed: ['ironBed', 'cradle', 'hide', 'mirror'],
      kid: ['cradle', 'cot', 'hide'],
    },
    lit: false,
    name: T('Der Stuhl bewegt sich', 'The chair is moving', 'Кресло качается'),
    note: T(
      '„Ich habe alle Uhren angehalten. Der Stuhl schaukelt trotzdem jede Stunde neunmal.“',
      '“I stopped all the clocks. The chair still rocks nine times every hour.”',
      '«Я остановила все часы. А кресло всё равно качается девять раз каждый час»',
    ),
  },
];
