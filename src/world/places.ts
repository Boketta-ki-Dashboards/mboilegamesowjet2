import type { Mat, RGB } from './materials';
import { Frame, type WorldBuilder } from './builder';
import { annex, yardWall, type WallGap } from './kit-annex';
import { DADO } from './kit-interior';
import { Fitting } from './homes';
import { item, type ItemId, type Look } from './kit-home';
import { MOTIFS, type MotifId } from './kit-life';
import { put } from './life';
import { rng } from '../engine/math';
import { SPOTS, type Spot } from './place-spots';

/**
 * Nebenorte 0.16: zwei je Stadt, jeder mit eigenem Zweck, zwei Tueren, einem Fenster zum Hinaussteigen, einem Versteck innen und
 * einem im Hof, Dingen zum Durchsuchen und zwei Hofmauern mit niedriger Stelle. Laeuft nach allem anderen, damit Tueren, Schraenke
 * und Dinge der bisherigen Karten ihre Nummern und Plaetze behalten.
 */
type Want = `h:${ItemId}` | `m:${MotifId}` | `c:${ItemId}`;
export interface Theme {
  /** Raumname auf Russisch */ name: string;
  /** Schild */ sign: string;
  /** Kartenname */ label?: string;
  mat: Mat;
  tint: RGB;
  roof?: 'gable';
  floor: 'concF' | 'woodF' | 'tile' | 'lino';
  dado: RGB;
  wall?: Mat;
  light: RGB;
  /** Einrichtung nach Wichtigkeit: h = Hausrat an die Wand, m = Motiv an die Wand, c = frei im Raum */ want: Want[];
  /** Was draussen neben der Tuer steht */ yard: MotifId[];
  note: string;
  fence: { mat: Mat; tint: RGB; h?: number };
  /** Was man sieht, wenn man hinsieht */ story: string;
}
const RED: RGB = [0.62, 0.5, 0.44],
  GREY: RGB = [0.6, 0.6, 0.58],
  WOOD: RGB = [0.44, 0.36, 0.28],
  SAND: RGB = [0.82, 0.74, 0.58],
  WARM: RGB = [1, 0.8, 0.52],
  COLD: RGB = [0.88, 0.95, 1];
export const THEMES = {
  trocken: {
    name: 'Сушилка горняков',
    sign: 'СУШИЛКА',
    mat: 'brickR',
    tint: RED,
    floor: 'concF',
    dado: DADO.green,
    light: WARM,
    want: ['h:coatRack', 'h:shoes', 'm:ausweisbrett', 'h:stove', 'h:clothes', 'm:werkbank', 'h:toolbox', 'h:stool', 'h:washline'],
    yard: ['kohlen', 'streuer', 'schlitten'],
    note: 'СМЕНА 3',
    fence: { mat: 'brickR', tint: RED },
    story: 'Sieben Paar Stiefel trocknen, am Ausweisbrett hängen acht Marken.',
  },
  kessel: {
    name: 'Котельная № 3',
    sign: 'КОТЕЛЬНАЯ',
    mat: 'brickR',
    tint: [0.5, 0.4, 0.36],
    floor: 'concF',
    dado: DADO.none,
    light: [1, 0.66, 0.34],
    want: ['m:manometer', 'm:kohlen', 'h:stove', 'h:toolbox', 'h:cot', 'm:werkbank', 'h:clock', 'h:sacks', 'm:sackkarre'],
    yard: ['kohlen', 'sackkarre', 'reifen'],
    note: 'ДАВЛЕНИЕ',
    fence: { mat: 'brickR', tint: [0.52, 0.42, 0.38] },
    story: 'Der Heizer schläft hier. Sein Bett ist gemacht, der Ofen seit Tagen kalt.',
  },
  waerme: {
    name: 'Пункт обогрева',
    sign: 'ОБОГРЕВ',
    mat: 'sheet',
    tint: [0.42, 0.5, 0.56],
    floor: 'lino',
    dado: DADO.blue,
    light: WARM,
    want: ['h:stove', 'h:samovar', 'm:bank', 'h:coatRack', 'h:radioTable', 'm:teetisch', 'h:chest', 'h:calendar', 'm:bank'],
    yard: ['schneezaun', 'streuer', 'fahrplan'],
    note: 'МИНУС 47',
    fence: { mat: 'concrete', tint: GREY },
    story: 'Wer hier wartet, bekommt Tee. Das Glas auf dem Tisch dampft, der Raum ist leer.',
  },
  proben: {
    name: 'Лаборатория проб',
    sign: 'ПРОБЫ РУДЫ',
    mat: 'brickW',
    tint: [0.74, 0.78, 0.78],
    floor: 'tile',
    dado: DADO.none,
    wall: 'tileW',
    light: COLD,
    want: ['h:desk', 'h:showcase', 'h:fileCabinet', 'm:isolatoren', 'h:deskLamp', 'h:sink', 'h:collection', 'm:packkisten'],
    yard: ['palette', 'trommel', 'sackkarre'],
    note: 'ПРОБА 119',
    fence: { mat: 'concrete', tint: GREY },
    story: 'Gesteinsproben mit Nummern. Die letzte ist kein Stein.',
  },
  netzhaus: {
    name: 'Сетевая мастерская',
    sign: 'СЕТИ',
    mat: 'woodG',
    tint: [0.52, 0.5, 0.46],
    roof: 'gable',
    floor: 'woodF',
    dado: DADO.blue,
    light: WARM,
    want: ['m:netze', 'm:tau', 'm:werkbank', 'h:chest', 'm:netze', 'h:stool', 'm:laterneholz', 'h:toolbox', 'h:radioTable'],
    yard: ['boot', 'tau', 'netze'],
    note: 'СЕЙНЕР 42',
    fence: { mat: 'woodG', tint: WOOD, h: 2 },
    story: 'Ein Netz ist frisch geflickt. In den Maschen hängt ein Kinderhandschuh.',
  },
  fisch: {
    name: 'Приём рыбы',
    sign: 'РЫБА · ПРИЁМ',
    mat: 'brickW',
    tint: [0.7, 0.78, 0.82],
    floor: 'tile',
    dado: DADO.none,
    wall: 'tileW',
    light: COLD,
    want: ['m:packkisten', 'h:fridge', 'h:sink', 'm:konserven', 'h:desk', 'm:sackkarre', 'm:kreidetafel', 'h:shoes'],
    yard: ['palette', 'eimer', 'packkisten'],
    note: 'ВЕС',
    fence: { mat: 'concrete', tint: GREY },
    story: 'Die Waagetafel führt ein Boot, das im März gesunken ist.',
  },
  buecher: {
    name: 'Букинист',
    sign: 'СТАРАЯ КНИГА',
    mat: 'plasterY',
    tint: [0.8, 0.72, 0.54],
    floor: 'woodF',
    dado: DADO.red,
    light: WARM,
    want: ['h:bookcase', 'h:bookcase', 'h:desk', 'h:globe', 'h:ladder', 'h:vitrine', 'c:coffee', 'm:zeitstapel', 'h:clock', 'h:portrait'],
    yard: ['zeitstapel', 'kreidetafel', 'rad'],
    note: 'КНИГИ',
    fence: { mat: 'brickR', tint: RED },
    story: 'Ein Buch liegt aufgeschlagen. Die Widmung ist an dich.',
  },
  klavier: {
    name: 'Настройщик роялей',
    sign: 'НАСТРОЙЩИК',
    mat: 'plasterY',
    tint: [0.72, 0.68, 0.56],
    floor: 'woodF',
    dado: DADO.ochre,
    light: WARM,
    want: ['h:piano', 'h:musicStand', 'h:bayan', 'h:desk', 'h:stool', 'h:toolbox', 'h:portrait', 'h:bookcase', 'h:clock'],
    yard: ['kreidetafel', 'fassregen', 'bank'],
    note: 'НОТА ЛЯ',
    fence: { mat: 'brickR', tint: RED },
    story: 'Das Klavier ist gestimmt. Eine Taste ist neu, sie gibt keinen Ton.',
  },
  tischler: {
    name: 'Столярная',
    sign: 'СТОЛЯР',
    mat: 'woodG',
    tint: [0.6, 0.52, 0.42],
    roof: 'gable',
    floor: 'woodF',
    dado: DADO.ochre,
    light: WARM,
    want: ['m:werkbank', 'm:holzstapel', 'h:toolbox', 'c:chair', 'm:leiter', 'h:chest', 'm:palette', 'h:stool', 'h:clock'],
    yard: ['holzstapel', 'palette', 'leiter'],
    note: 'ЗАКАЗ',
    fence: { mat: 'woodG', tint: WOOD, h: 2 },
    story: 'Auf der Werkbank liegt ein Rahmen, genau in der Größe eines Plakats.',
  },
  boote: {
    name: 'Лодочная станция',
    sign: 'ЛОДКИ',
    mat: 'woodG',
    tint: [0.4, 0.5, 0.52],
    roof: 'gable',
    floor: 'woodF',
    dado: DADO.blue,
    light: WARM,
    want: ['m:boot', 'm:tau', 'h:desk', 'm:strandkorb', 'h:chest', 'm:laterneholz', 'h:suitcase', 'm:kreidetafel'],
    yard: ['boot', 'bank', 'tau'],
    note: 'ВЕРНУТЬ ДО 20:00',
    fence: { mat: 'woodG', tint: WOOD, h: 2 },
    story: 'Alle Boote sind zurück. Im Ausleihbuch fehlt eine Unterschrift.',
  },
  werkzeug: {
    name: 'Инструментальная',
    sign: 'ИНСТРУМЕНТ',
    mat: 'brickR',
    tint: [0.54, 0.42, 0.36],
    floor: 'concF',
    dado: DADO.green,
    light: WARM,
    want: ['m:werkbank', 'h:toolbox', 'm:kontrolluhr', 'h:fileCabinet', 'm:trommel', 'h:desk', 'm:isolatoren', 'm:sackkarre'],
    yard: ['trommel', 'palette', 'kranhaken'],
    note: 'ВЫДАЧА',
    fence: { mat: 'concrete', tint: GREY },
    story: 'Auf jeder Leihmarke steht derselbe Name, in neun Handschriften.',
  },
  ecke: {
    name: 'Красный уголок',
    sign: 'КРАСНЫЙ УГОЛОК',
    mat: 'brickW',
    tint: [0.78, 0.72, 0.64],
    floor: 'lino',
    dado: DADO.red,
    light: WARM,
    want: ['h:bust', 'h:portrait', 'h:bookcase', 'h:tv', 'm:schach', 'h:pinboard', 'h:desk', 'h:plant', 'h:radiola'],
    yard: ['bank', 'fahrplan', 'blumen'],
    note: 'СОБРАНИЕ',
    fence: { mat: 'brickR', tint: RED },
    story: 'Die Stühle stehen im Kreis. Einer fehlt.',
  },
  uhren: {
    name: 'Ремонт часов',
    sign: 'ЧАСЫ',
    mat: 'plasterY',
    tint: [0.7, 0.76, 0.7],
    floor: 'lino',
    dado: DADO.green,
    light: WARM,
    want: ['h:clock', 'h:desk', 'h:vitrine', 'h:clock', 'h:deskLamp', 'h:dresser', 'h:clock', 'h:stool', 'h:calendar'],
    yard: ['kreidetafel', 'bank', 'korb'],
    note: 'ГОТОВО К 02:17',
    fence: { mat: 'concrete', tint: GREY },
    story: 'Alle Uhren gehen richtig, nur jede zu einer anderen Zeit.',
  },
  foto: {
    name: 'Фотолаборатория',
    sign: 'ФОТО',
    mat: 'brickW',
    tint: [0.66, 0.7, 0.74],
    floor: 'lino',
    dado: DADO.none,
    light: [1, 0.2, 0.12],
    want: ['h:camera', 'h:washline', 'h:sink', 'h:desk', 'h:fileCabinet', 'h:photos', 'h:pinboard', 'h:night'],
    yard: ['rad', 'korb', 'zeitstapel'],
    note: 'НЕ ВКЛЮЧАТЬ СВЕТ',
    fence: { mat: 'concrete', tint: GREY },
    story: 'An der Leine trocknen Bilder dieser Straße. Auf jedem stehst du.',
  },
  messtrupp: {
    name: 'Пост дозиметристов',
    sign: 'ДОЗПОСТ',
    mat: 'sheet',
    tint: [0.44, 0.5, 0.44],
    floor: 'lino',
    dado: DADO.green,
    light: COLD,
    want: ['h:desk', 'h:radioTable', 'h:fileCabinet', 'h:cot', 'm:sicherungskasten', 'h:chest', 'h:clock'],
    yard: ['trommel', 'packkisten', 'fassregen'],
    note: 'ЗАМЕРЫ',
    fence: { mat: 'concrete', tint: GREY },
    story: 'Die Messwerte sind bis zum Morgen eingetragen. Der letzte stammt von morgen.',
  },
  gartenhaus: {
    name: 'Дачный домик',
    sign: 'УЧАСТОК 9',
    mat: 'woodG',
    tint: [0.5, 0.48, 0.38],
    roof: 'gable',
    floor: 'woodF',
    dado: DADO.ochre,
    light: WARM,
    want: ['h:stove', 'h:cot', 'h:chest', 'h:dining', 'h:coatRack', 'h:sacks'],
    yard: ['holzstapel', 'korb', 'eimer'],
    note: 'УРОЖАЙ',
    fence: { mat: 'woodG', tint: WOOD, h: 2 },
    story: 'Neun Gläser Apfelkompott, beschriftet für den Winter 1986. Eines ist offen.',
  },
  walenki: {
    name: 'Пимокатная',
    sign: 'ВАЛЕНКИ',
    mat: 'woodG',
    tint: [0.46, 0.4, 0.34],
    roof: 'gable',
    floor: 'woodF',
    dado: DADO.ochre,
    light: WARM,
    want: ['h:stove', 'h:sacks', 'm:werkbank', 'h:chest', 'h:coatRack', 'h:desk', 'm:packkisten'],
    yard: ['holzstapel', 'schlitten', 'kohlen'],
    note: 'ЗАКАЗЫ',
    fence: { mat: 'woodG', tint: WOOD, h: 2 },
    story: 'Neun Paar Filzstiefel, alle dieselbe Größe. Sie ist deine.',
  },
  wetter: {
    name: 'Метеопост',
    sign: 'МЕТЕОПОСТ',
    mat: 'sheet',
    tint: [0.5, 0.56, 0.6],
    floor: 'lino',
    dado: DADO.blue,
    light: COLD,
    want: ['h:radioTable', 'h:desk', 'h:clock', 'h:fileCabinet', 'h:typewriter', 'm:sicherungskasten', 'h:cot'],
    yard: ['isolatoren', 'schneezaun', 'trommel'],
    note: 'СВОДКА',
    fence: { mat: 'concrete', tint: GREY },
    story: 'Die Windtabelle ist bis Ende Dezember ausgefüllt. Heute ist der achte.',
  },
  druckerei: {
    name: 'Типография',
    sign: 'ТИПОГРАФИЯ',
    mat: 'brickR',
    tint: [0.7, 0.54, 0.46],
    floor: 'woodF',
    dado: DADO.green,
    light: WARM,
    want: ['m:werkbank', 'h:typewriter', 'h:fileCabinet', 'h:desk', 'h:chest', 'm:packkisten', 'h:clock'],
    yard: ['palette', 'packkisten', 'korb'],
    note: 'ТИРАЖ 9',
    fence: { mat: 'brickR', tint: [0.66, 0.5, 0.44] },
    story: 'Im Setzkasten fehlt ein Buchstabe. Der erste deines Namens.',
  },
  teestube: {
    name: 'Чайхана',
    sign: 'ЧӘЙХАНӘ · ЧАЙНАЯ',
    mat: 'woodG',
    tint: [0.4, 0.56, 0.5],
    roof: 'gable',
    floor: 'woodF',
    dado: DADO.ochre,
    light: WARM,
    want: ['h:stove', 'h:dining', 'h:vitrine', 'h:desk', 'h:coatRack', 'h:chest', 'h:clock'],
    yard: ['bank', 'holzstapel', 'packkisten'],
    note: 'ЧЭЙ',
    fence: { mat: 'woodG', tint: WOOD, h: 2 },
    story: 'Der Samowar summt. Neun Gläser sind gespült, eines nicht.',
  },
  geologen: {
    name: 'База геологов',
    sign: 'ГЕОЛОГИ',
    mat: 'woodG',
    tint: [0.5, 0.46, 0.4],
    roof: 'gable',
    floor: 'woodF',
    dado: DADO.ochre,
    light: WARM,
    want: ['h:cot', 'h:stove', 'h:collection', 'h:chest', 'h:desk', 'h:sacks', 'h:coatRack', 'm:packkisten'],
    yard: ['holzstapel', 'schlitten', 'packkisten'],
    note: 'МАРШРУТ 7',
    fence: { mat: 'woodG', tint: WOOD, h: 2 },
    story: 'Vier Schlafsäcke, fünf Becher. Der fünfte ist noch warm.',
  },
  funk: {
    name: 'Радиопост',
    sign: 'СВЯЗЬ',
    mat: 'sheet',
    tint: [0.4, 0.46, 0.42],
    floor: 'lino',
    dado: DADO.green,
    light: COLD,
    want: ['h:radioTable', 'h:recorder', 'h:desk', 'm:sicherungskasten', 'h:typewriter', 'h:fileCabinet', 'h:cot', 'h:clock'],
    yard: ['trommel', 'isolatoren', 'schneezaun'],
    note: 'МОЛЧАНИЕ',
    fence: { mat: 'concrete', tint: GREY },
    story: 'Das Protokoll endet mitten im Wort. Das Tonband läuft noch.',
  },
  taucher: {
    name: 'Водолазная станция',
    sign: 'ВОДОЛАЗЫ',
    mat: 'brickW',
    tint: [0.6, 0.7, 0.74],
    floor: 'concF',
    dado: DADO.blue,
    light: COLD,
    want: ['h:uniform', 'm:tau', 'm:manometer', 'h:chest', 'm:werkbank', 'h:coatRack', 'h:shoes', 'm:fassregen'],
    yard: ['tau', 'kranhaken', 'eimer'],
    note: 'ГЛУБИНА 40',
    fence: { mat: 'stone', tint: [0.56, 0.52, 0.48] },
    story: 'Der Anzug hängt nass am Haken. Getaucht wurde zuletzt vor drei Jahren.',
  },
  tee: {
    name: 'Чайная',
    sign: 'ЧАЙ',
    mat: 'woodG',
    tint: [0.58, 0.44, 0.34],
    roof: 'gable',
    floor: 'woodF',
    dado: DADO.red,
    light: WARM,
    want: ['h:samovar', 'h:kitchen', 'm:teetisch', 'h:kTable', 'h:radiola', 'm:teetisch', 'h:jars', 'h:tapestry', 'h:plant'],
    yard: ['bank', 'kreidetafel', 'fassregen'],
    note: 'МЕНЮ',
    fence: { mat: 'stone', tint: [0.56, 0.52, 0.48] },
    story: 'Drei Gläser, drei Untertassen, ein Zettel: Komme gleich wieder. 1971.',
  },
  schuster: {
    name: 'Ремонт обуви',
    sign: 'РЕМОНТ ОБУВИ',
    mat: 'plasterY',
    tint: [0.84, 0.74, 0.54],
    floor: 'lino',
    dado: DADO.green,
    light: WARM,
    want: ['h:shoes', 'h:desk', 'h:shoes', 'h:sewing', 'h:dresser', 'h:toolbox', 'h:stool', 'h:calendar', 'h:coatRack'],
    yard: ['kreidetafel', 'bank', 'korb'],
    note: 'СРОЧНО',
    fence: { mat: 'brickR', tint: RED },
    story: 'Ein Paar steht abholbereit. Deine Größe, dein Absatz.',
  },
  requisite: {
    name: 'Реквизит',
    sign: 'РЕКВИЗИТ',
    mat: 'brickW',
    tint: [0.7, 0.68, 0.62],
    floor: 'woodF',
    dado: DADO.none,
    light: WARM,
    want: ['h:shrouded', 'h:uniform', 'h:mirror', 'h:wardrobe', 'h:bust', 'h:chest', 'h:shrouded', 'h:suitcase', 'h:birdcage'],
    yard: ['packkisten', 'leiter', 'palette'],
    note: 'СЦЕНА 9',
    fence: { mat: 'concrete', tint: GREY },
    story: 'Unter den Tüchern stehen Puppen. Eine davon trägt eine echte Uhr.',
  },
  verleih: {
    name: 'Прокат',
    sign: 'ПРОКАТ',
    mat: 'plasterY',
    tint: SAND,
    floor: 'woodF',
    dado: DADO.blue,
    light: WARM,
    want: ['m:strandkorb', 'm:rad', 'h:desk', 'm:strandkorb', 'h:bicycle', 'h:chest', 'h:umbrella', 'h:radioTable'],
    yard: ['strandkorb', 'rad', 'bank'],
    note: 'СЕЗОН ЗАКРЫТ',
    fence: { mat: 'stone', tint: SAND },
    story: 'Ein Liegestuhl ist aufgeklappt, Handtuch und Brille liegen bereit.',
  },
  kueche: {
    name: 'Кухня санатория',
    sign: 'КУХНЯ',
    mat: 'brickW',
    tint: [0.86, 0.84, 0.76],
    floor: 'tile',
    dado: DADO.none,
    wall: 'tileW',
    light: COLD,
    want: ['h:stove', 'h:kitchen', 'h:fridge', 'h:sink', 'h:kTable', 'h:jars', 'm:melonen', 'm:kreidetafel'],
    yard: ['melonen', 'eimer', 'palette'],
    note: 'ДИЕТА № 9',
    fence: { mat: 'stone', tint: SAND },
    story: 'Für Zimmer 40 ist gedeckt. Das Haus hat 39 Zimmer.',
  },
  brot: {
    name: 'Пекарня с тонэ',
    sign: 'ХЛЕБ · ТОНЭ',
    mat: 'brickR',
    tint: [0.72, 0.52, 0.4],
    floor: 'concF',
    dado: DADO.ochre,
    light: [1, 0.68, 0.36],
    want: ['h:stove', 'h:sacks', 'm:tonkruege', 'h:kTable', 'm:holzstapel', 'h:kitchen', 'h:sacks', 'm:kreidetafel'],
    yard: ['holzstapel', 'tonkruege', 'melonen'],
    note: 'ХЛЕБ ГОРЯЧИЙ',
    fence: { mat: 'stone', tint: SAND },
    story: 'Die Brote sind frisch. Der Bäcker ist seit dem Abend nicht gesehen worden.',
  },
  teppich: {
    name: 'Ковровая мастерская',
    sign: 'КОВРЫ',
    mat: 'stone',
    tint: [0.76, 0.66, 0.54],
    floor: 'woodF',
    dado: DADO.red,
    light: WARM,
    want: ['h:tapestry', 'm:teppichrolle', 'h:tapestry', 'h:sewing', 'm:teppichrolle', 'h:chest', 'h:tapestry', 'h:stool'],
    yard: ['teppichrolle', 'bank', 'tonkruege'],
    note: 'УЗОР',
    fence: { mat: 'stone', tint: SAND },
    story: 'In das Muster ist der Grundriss des Viertels geknüpft. Ein Faden ist rot.',
  },
  buffet: {
    name: 'Буфет для пассажиров',
    sign: 'БУФЕТ · ЇДАЛЬНЯ',
    label: 'БУФЕТ',
    mat: 'plasterY',
    tint: [0.84, 0.86, 0.72],
    floor: 'tile',
    dado: DADO.green,
    light: WARM,
    want: ['h:kitchen', 'h:samovar', 'm:teetisch', 'm:konserven', 'm:teetisch', 'h:fridge', 'h:clock', 'h:kTable', 'm:kreidetafel'],
    yard: ['kreidetafel', 'bank', 'korb'],
    note: 'МЕНЮ',
    fence: { mat: 'brickW', tint: [0.7, 0.68, 0.6] },
    story: 'Zwei Portionen stehen auf dem Tisch. Der Zug dazu fuhr gestern.',
  },
  bahnmeister: {
    name: 'Путевой мастер',
    sign: 'ПУТЕВОЙ МАСТЕР',
    label: 'МАСТЕР',
    mat: 'brickR',
    tint: RED,
    floor: 'concF',
    dado: DADO.ochre,
    light: WARM,
    want: ['h:railGear', 'm:gleisbock', 'h:desk', 'h:toolbox', 'h:stove', 'h:phone', 'h:cot', 'm:laterneholz'],
    yard: ['gleisbock', 'kohlen', 'laterneholz'],
    note: 'ЖУРНАЛ ПУТИ',
    fence: { mat: 'stone', tint: [0.62, 0.58, 0.5] },
    story: 'Im Streckenbuch ist für heute Nacht ein Zug eingetragen, der keine Nummer hat.',
  },
  wein: {
    name: 'Винный склад',
    sign: 'ВИНО',
    mat: 'stone',
    tint: [0.8, 0.7, 0.52],
    floor: 'concF',
    dado: DADO.none,
    light: WARM,
    want: ['m:weinfass', 'm:weinfass', 'h:kTable', 'h:jars', 'm:sackkarre', 'h:chest', 'h:stool', 'h:candles'],
    yard: ['weinfass', 'palette', 'flasche'],
    note: 'УРОЖАЙ 1944',
    fence: { mat: 'stone', tint: SAND },
    story: 'Hinter dem letzten Fass zieht es kalt. Die Wand dort ist jünger als das Haus.',
  },
  segel: {
    name: 'Парусная мастерская',
    sign: 'ПАРУСА',
    mat: 'brickW',
    tint: [0.76, 0.76, 0.72],
    roof: 'gable',
    floor: 'woodF',
    dado: DADO.blue,
    light: COLD,
    want: ['h:sewing', 'm:tau', 'h:shrouded', 'm:werkbank', 'h:chest', 'm:netze', 'm:leiter', 'h:toolbox'],
    yard: ['tau', 'boot', 'leiter'],
    note: 'ШТОРМ',
    fence: { mat: 'stone', tint: SAND },
    story: 'Ein schwarzes Segel ist halb genäht. Bestellt hat es niemand.',
  },
  toepfer: {
    name: 'Гончарная',
    sign: 'ГОНЧАР',
    mat: 'stone',
    tint: [0.8, 0.66, 0.48],
    floor: 'concF',
    dado: DADO.none,
    light: WARM,
    want: ['m:tonkruege', 'h:stove', 'm:tonkruege', 'm:werkbank', 'h:chest', 'h:stool', 'm:holzstapel', 'h:sacks'],
    yard: ['tonkruege', 'holzstapel', 'fassregen'],
    note: 'ОБЖИГ',
    fence: { mat: 'stone', tint: SAND },
    story: 'Im noch weichen Ton sind Fingerabdrücke. Einer ist viel zu lang.',
  },
  garkueche: {
    name: 'Ошхона',
    sign: 'ОШХОНА · ПЛОВ',
    mat: 'plasterY',
    tint: [0.84, 0.76, 0.56],
    floor: 'tile',
    dado: DADO.blue,
    light: WARM,
    want: ['h:stove', 'h:samovar', 'm:melonen', 'm:teetisch', 'h:kitchen', 'h:sacks', 'h:tapestry', 'h:kTable'],
    yard: ['melonen', 'bank', 'tonkruege'],
    note: 'ПЛОВ',
    fence: { mat: 'stone', tint: SAND },
    story: 'Der Kessel ist für hundert Gäste gefüllt. Gekommen ist niemand.',
  },
} as const satisfies Record<string, Theme>;
export type ThemeId = keyof typeof THEMES;
export interface Place {
  id: ThemeId;
  zone: number;
  x: number;
  z: number;
  /** Drehung und Masse; die Vorderseite zeigt nach +z des Rahmens */ yaw: number;
  y: number;
  w: number;
  d: number;
  /** Innenraum */ in: { x: number; y: number; z: number };
  vaults: number[];
  lockers: number[];
  doors: number[];
  searches: number[];
}
/** Der Boden wird vor dem Gelaende geebnet, gebaut wird am Ende. */
export function placeGround(b: WorldBuilder, city: number): void {
  for (const q of SPOTS[city] ?? []) b.flatten(b.frame(q.x, q.z, q.yaw), 0, 0, q.w + 2, q.d + 2);
}
export function places(b: WorldBuilder, city: number, seed: number): void {
  for (const [i, q] of (SPOTS[city] ?? []).entries()) build(b, q, seed + i * 97);
}
function build(b: WorldBuilder, q: Spot, seed: number): void {
  const T: Theme = THEMES[q.id],
    r = rng(seed ^ 0x16a5),
    was = [b.vaults.length, b.lockers.length, b.doors.length, b.searches.length],
    look: Look = {
      wood: [0.5, 0.36, 0.24],
      cloth: [0.42, 0.4, 0.34],
      accent: [0.5, 0.2, 0.16],
      paint: T.dado === DADO.none ? [0.7, 0.72, 0.68] : [T.dado[0], T.dado[1], T.dado[2]],
      worn: true,
      lit: true,
      k: r(),
    },
    M = 1.2;
  let inner: { x: number; y: number; z: number } = { x: q.x, y: 0, z: q.z };
  const H = annex(
    b,
    q.x,
    q.z,
    q.yaw,
    {
      w: q.w,
      d: q.d,
      h: T.roof ? 3.7 : 4,
      mat: T.mat,
      tint: T.tint,
      roof: T.roof,
      name: T.name,
      sign: T.sign,
      label: T.label,
      doors: [
        ['front', -M, 'wood'],
        ['back', M, 'steel'],
      ],
      window: q.right[0] > q.left[0] ? ['left', -q.d / 4] : ['right', -q.d / 4],
      floor: T.floor,
      dado: T.dado,
      wall: T.wall,
      light: T.light,
    },
    (f, y) => {
      const X = q.w / 2 - 0.3,
        Z = q.d / 2 - 0.3,
        g = f.sub(0, y, 0),
        slant = Math.abs(Math.sin(2 * f.yaw)) > 0.3,
        F = new Fitting(g, { x0: -X, x1: X, z0: -Z, z1: Z }, 'store', slant ? 0.68 : 0.54),
        side = q.right[0] > q.left[0] ? -1 : 1;
      inner = { x: f.x, y: f.y + y, z: f.z };
      F.open(-M, Z, 1.6);
      F.open(M, -Z, 1.6);
      F.open(side * X, -q.d / 4, 1.4, 2.4, 0.95);
      // Vor dem Fenster bleibt der Platz zum Hinaussteigen frei
      const wx = side * (X - 0.55);
      F.fronts.push({ x: wx, z: -q.d / 4 });
      // Erst das Versteck, dann das Besondere des Ortes
      const L = F.place({ w: 0.98, d: 0.68, h: 2.06 }, r, true);
      if (L) b.locker(L.f, 0, 0, 0.34, 0, T.wall === 'tileW' || T.mat === 'sheet' ? undefined : 'wardrobe');
      for (const w of T.want) {
        const id = w.slice(2);
        if (w[0] === 'm') {
          const m = MOTIFS[id as MotifId],
            [mw, md, mh] = m.size,
            p = F.place(
              {
                w: mw + 0.06,
                d: md + 0.04,
                h: m.at === 'wall' ? mh : Math.max(mh, 0.3),
                ...(m.at === 'wall' ? { hang: (m.y0 ?? 0) + mh / 2 } : {}),
              },
              r,
              false,
            );
          if (p) put(b, p.f, id as MotifId, 0, 0, m.at === 'wall' ? 0.02 : md / 2 + 0.02);
          continue;
        }
        const it = item(id as ItemId);
        let at: Frame | null = null;
        if (w[0] === 'c' || it.free) at = F.centre(it, r);
        if (!at && !it.flat) at = F.place(it, r, !!it.search)?.f ?? null;
        if (!at) continue;
        const e = it.hang !== undefined ? at.sub(0, it.hang, 0) : at,
          parts = it.make(b, e, r, look);
        if (it.hang === undefined && !it.flat) b.solid(at, 0, it.d / 2, it.w - 0.04, it.d - 0.02, 0, it.h, { see: it.h < 1.35 });
        if (it.search && parts)
          b.searches.push({
            id: b.searches.length,
            home: -1,
            kind: it.search[0],
            x: e.x,
            y: e.y,
            z: e.z,
            yaw: e.yaw,
            zone: b.zone,
            eye: it.search[1],
            front: it.d,
            parts,
          });
      }
    },
  );
  // Was der Ort nach draussen stellt: rechts neben der Tuer an die Wand, dahinter ein Schrank im Hof
  const f = H.f;
  let x = 0.3;
  for (const id of T.yard) {
    const m = MOTIFS[id];
    if (m.at === 'wall') continue;
    const [w, d] = m.size;
    if (x + w > q.w / 2 - 0.1) break;
    put(b, H.F, id, x + w / 2, 0, d / 2 + 0.12);
    x += w + 0.25;
  }
  b.locker(H.B, q.w / 2 - 0.52, 0, 0.42, 0);
  // Hofmauern; wo ein Weg kreuzt, bleibt eine Luecke
  const wall = (s: 1 | -1, [len, low]: [number, number]): void => {
    if (len < 1.2) return;
    const gaps: WallGap[] = low > 0 ? [{ at: low, w: 2.2, low: true }] : [];
    for (let t = Math.max(low, 0) + 3; t < len - 1.4; t += 0.5) {
      const px = f.px(s * (q.w / 2 + t), 0),
        pz = f.pz(s * (q.w / 2 + t), 0);
      if (b.paths.some((p) => p.pts.some((c, i) => i > 0 && near(px, pz, p.pts[i - 1], c) < p.w / 2))) {
        gaps.push({ at: Math.min(t, len - 3), w: 2.6 });
        break;
      }
    }
    // Lange Mauern bekommen immer einen offenen Durchlass am fernen Ende
    if (len > 9 && gaps.length < 2) gaps.push({ at: len - 3.4, w: 2.4 });
    yardWall(b, f, [s * (q.w / 2), 0], [s * (q.w / 2 + len), 0], gaps, { mat: T.fence.mat, tint: T.fence.tint, h: T.fence.h });
  };
  wall(-1, q.left);
  wall(1, q.right);
  const from = (n: number, k: number): number[] => Array.from({ length: k - was[n] }, (_, i) => was[n] + i);
  b.places.push({
    id: q.id,
    zone: H.zone,
    x: q.x,
    z: q.z,
    yaw: q.yaw,
    y: f.y,
    w: q.w,
    d: q.d,
    in: inner,
    vaults: from(0, b.vaults.length),
    lockers: from(1, b.lockers.length),
    doors: from(2, b.doors.length),
    searches: from(3, b.searches.length),
  });
}
const near = (px: number, pz: number, a: [number, number], b: [number, number]): number => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t);
};
