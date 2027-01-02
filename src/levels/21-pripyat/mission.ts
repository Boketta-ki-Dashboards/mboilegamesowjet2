import { rng } from '../../engine/math';
import { Dose, type Spot } from '../../gameplay/dose';
import { L3, type Mark, type MissionHost, type Next, type Prompt } from '../../gameplay/mission';
import type { NightDef, Route, Variant } from '../../gameplay/night';
import type { RuleSign } from '../../gameplay/rules';
import { StationMission, type Slip, type Station } from '../../gameplay/stations';
import type { Civilian } from '../../gameplay/civilians';
import type { L10n } from '../types';
import type { DeviceDef } from '../../world/builder';

/** Belastete Stellen: fest, damit man sie lernen kann; der Startwert verschiebt sie nur um wenige Meter. */
export const SPOTS: readonly Spot[] = [
  /** Allee: dort stehen die Loeschzuege vom April */ { x: 0, z: 45, r: 17, p: 1 },
  /** unter dem Riesenrad */ { x: -25, z: -80, r: 13, p: 0.78 },
  /** Umspannwerk */ { x: 86, z: -15, r: 13, p: 0.9 },
  /** Moos hinter dem Kaufhaus */ { x: -66, z: 2, r: 10, p: 0.6 },
  /** Sandgrube am Stadion */ { x: 46, z: -74, r: 10, p: 0.56 },
  /** Hof der Werkstatt, Altmetall */ { x: 78, z: 66, r: 9, p: 0.5 },
  /** Buskolonne */ { x: -80, z: 92, r: 11, p: 0.66 },
  /** Gueterwagen am Bahnhof */ { x: 74, z: 98, r: 10, p: 0.7 },
];
const FREQ = ['7,2', '9,6', '12,4'] as const,
  FLATS = ['12', '23', '36'] as const;
export interface Setup {
  /** Richtige Wohnung, Ort der zweiten Nachricht, Frequenz und Herkunft des Signals */ flat: number;
  park: number;
  freq: number;
  source: number;
  flats: string[];
  freqs: string[];
  /** Wer in dieser Nacht noch hier ist */ folk: ('grandma' | 'tv' | 'window' | 'warner' | 'photo')[];
  /** Wirklich oder Erscheinung, in derselben Reihenfolge */ real: boolean[];
}
export function setup(seed: number): Setup {
  const r = rng((seed ^ 0x21a86) >>> 0),
    mix = <T>(v: readonly T[]): T[] => {
      const q = [...v];
      for (let i = q.length - 1; i > 0; i--) {
        const j = Math.min(i, Math.floor(r() * (i + 1)));
        [q[i], q[j]] = [q[j], q[i]];
      }
      return q;
    },
    n3 = (): number => Math.min(2, Math.floor(r() * 3)),
    flats = mix(FLATS),
    freqs = mix(FREQ),
    // Der Mann mit dem Foto ist immer da, dazu zwei weitere Begegnungen
    folk = ['photo', ...mix(['grandma', 'tv', 'window', 'warner'] as const).slice(0, 2)] as Setup['folk'];
  return {
    flats,
    freqs,
    flat: n3(),
    park: n3(),
    freq: n3(),
    source: n3(),
    folk,
    real: folk.map((k) => (k === 'photo' ? true : r() < 0.5)),
  };
}
const PLACES = [
  L3('Bahnwärterhaus am Bahnhof Janow', 'Trackman’s house at Yaniv station', 'Будка путейца на станции Янов'),
  L3('Hotel „Polissja“', 'Hotel “Polissya”', 'Гостиница «Полесье»'),
  L3('Schwimmhalle', 'Swimming pool', 'Бассейн'),
];
/**
 * 21 Prypjat, Herbst 1986: Die letzte Aufzeichnung. Ein unvollstaendiger Funkspruch aus der geraeumten Stadt. Elf Stationen, Schule
 * und Kulturpalast in beliebiger Reihenfolge, zwei Wege zum Strom, drei moegliche Herkunftsorte, zwei Fluchtwege.
 */
export class Pripyat extends StationMission {
  readonly cfg: Setup;
  readonly dose: Dose;
  protected readonly S: Station[];
  private wash = 0;
  private coughT = 0;
  private click = 0;
  private hum = 9;
  private foto = 0;
  private cape = 0;
  private dice = rng(1);
  constructor(m: MissionHost, n: NightDef, v: Variant, seed: number) {
    super(m, n, v, seed);
    const C = (this.cfg = setup(seed)),
      j = (this.dice = rng(seed ^ 0x6e1)),
      num = (k: string): number => Number(k.slice(-1)),
      slip = (de: string, en: string, ru: string, noise: number, sfx: string): Slip => ({ text: L3(de, en, ru), noise, sfx });
    this.dose = new Dose(SPOTS.map((q) => ({ ...q, x: q.x + (j() - 0.5) * 3, z: q.z + (j() - 0.5) * 3 })));
    for (let i = 0; i < 3; i++) {
      const d = this.dev('band' + i);
      this.parts.push({ id: 'set' + i, kind: 'set', x: d.x, y: d.y - 0.12, z: d.z, yaw: d.yaw, v: 0, on: i === C.flat });
      const f = this.dev('freq' + i);
      this.parts.push({
        id: 'skala' + i,
        kind: 'plate',
        x: f.x - Math.sin(f.yaw) * 0.05,
        y: f.y + 0.34,
        z: f.z - Math.cos(f.yaw) * 0.05,
        yaw: f.yaw,
        v: 0,
        on: true,
        w: 0.34,
        h: 0.28,
        text: ['МГц', C.freqs[i]],
      });
      const t = this.dev('tuer' + i);
      this.parts.push({
        id: 'nr' + i,
        kind: 'plate',
        x: t.x,
        y: t.y,
        z: t.z,
        yaw: t.yaw,
        v: 0,
        on: true,
        w: 0.24,
        h: 0.22,
        text: ['КВ', C.flats[i]],
      });
    }
    for (const k of ['trafo', 'diesel']) {
      const d = this.dev(k);
      this.parts.push({ id: k, kind: 'lever', x: d.x, y: d.y - 0.1, z: d.z, yaw: d.yaw, v: 0, on: true, h: 1.4 });
    }
    const g = this.dev('geiger');
    this.parts.push({ id: 'zaehler', kind: 'set', x: g.x, y: g.y - 0.1, z: g.z, yaw: g.yaw + 0.4, v: 0, on: true });
    const fo = this.dev('foto');
    this.parts.push({ id: 'foto', kind: 'sheet', x: fo.x, y: fo.y, z: fo.z, yaw: fo.yaw, v: 0, on: true });
    this.S = [
      {
        id: 'posten',
        stage: 0,
        task: () =>
          L3(
            'Verlassener Kontrollpunkt an der Einfahrt: Lies im Wachbuch, was die letzte Schicht gehört hat.',
            'Abandoned checkpoint at the entrance: read in the guard log what the last shift heard.',
            'Брошенный КПП на въезде: прочти в журнале, что слышала последняя смена.',
          ),
        use: () => ['wachbuch'],
        say: L3('Wachbuch lesen', 'Read the guard log', 'Прочесть журнал'),
        hold: 1.2,
        sfx: 'page_0',
      },
      {
        id: 'geiger',
        stage: 1,
        task: () =>
          L3(
            'Im Zelt neben dem Posten liegen Messgerät und Gebietskarte. Ohne sie weißt du nicht, wo du nicht stehen bleiben darfst.',
            'In the tent beside the post there are a counter and an area map. Without them you will not know where not to linger.',
            'В палатке у поста лежат прибор и карта района. Без них не узнать, где нельзя задерживаться.',
          ),
        use: () => ['geiger'],
        say: L3('Messgerät und Karte nehmen', 'Take the counter and the map', 'Взять прибор и карту'),
        hold: 1,
        sfx: 'relay',
      },
      {
        id: 'block',
        stage: 2,
        task: () =>
          L3(
            'Haus 13 westlich der Allee: Im Hausflur hängt die Mieterliste. Such den Namen aus dem Funkspruch (I).',
            'House 13 west of the avenue: the list of tenants hangs in the hallway. Look for the name from the message (I).',
            'Дом 13 к западу от проспекта: в подъезде висит список жильцов. Найди имя из радиограммы (I).',
          ),
        use: () => ['liste'],
        say: L3('Mieterliste lesen', 'Read the list of tenants', 'Прочесть список жильцов'),
        hold: 1.1,
        sfx: 'page_1',
      },
      {
        id: 'band',
        stage: 3,
        task: () =>
          L3(
            `Wohnung ${C.flats[C.flat]} in Haus 13: Dort steht noch ein Tonbandgerät. Hör dir das Band an.`,
            `Flat ${C.flats[C.flat]} in house 13: a tape recorder is still there. Listen to the tape.`,
            `Квартира ${C.flats[C.flat]} в доме 13: там остался магнитофон. Прослушай плёнку.`,
          ),
        use: () => ['band0', 'band1', 'band2'],
        say: L3('Band abspielen', 'Play the tape', 'Включить плёнку'),
        hold: 1.6,
        sfx: 'relay',
        wrong: (k) =>
          num(k) === C.flat
            ? null
            : slip(
                'Falsche Wohnung. Tanzmusik, viel zu laut.',
                'Wrong flat. Dance music, far too loud.',
                'Не та квартира. Танцевальная музыка, слишком громко.',
                16,
                'bayan_0',
              ),
        done: () => {
          const d = this.dev('band' + C.flat);
          this.m.say('PRI_01', 'civ', d);
          this.lure(d, 13);
        },
      },
      {
        id: 'spuren',
        stage: 4,
        all: true,
        task: () => {
          const a = this.seen.includes('tafel'),
            b = this.seen.includes('kabinett');
          return a
            ? L3(
                'Kulturpalast am Platz: Hinter der Bühne, im Zimmer des Technikers, liegt die Zugangskarte für den Funkraum.',
                'Palace of culture on the square: behind the stage, in the technician’s room, lies the access card for the radio room.',
                'Дворец культуры на площади: за сценой, в комнате техника, лежит пропуск в радиорубку.',
              )
            : b
              ? L3(
                  'Schule im Westen: Jemand hat an die Tafel der Klasse 9 geschrieben, wann gesendet wird.',
                  'School in the west: somebody has written the broadcast times on the blackboard of class 9.',
                  'Школа на западе: на доске 9-го класса кто-то написал, когда идёт передача.',
                )
              : L3(
                  'Zwei Spuren, Reihenfolge egal: die Tafel der Klasse 9 in der Schule (Westen) und die Zugangskarte des Technikers im Kulturpalast (Platz).',
                  'Two leads, in any order: the blackboard of class 9 in the school (west) and the technician’s access card in the palace of culture (square).',
                  'Две зацепки, в любом порядке: доска 9-го класса в школе (запад) и пропуск техника во Дворце культуры (площадь).',
                );
        },
        use: () => ['tafel', 'kabinett'],
        say: (k) =>
          k === 'tafel'
            ? L3('Tafel der Klasse 9 abschreiben', 'Copy the blackboard of class 9', 'Списать с доски 9-го класса')
            : L3('Zugangskarte nehmen', 'Take the access card', 'Взять пропуск'),
        hold: 1.2,
        sfx: (k) => (k === 'tafel' ? 'page_0' : 'keys'),
        done: (k) => this.find(k, false),
      },
      {
        id: 'strom',
        stage: 5,
        task: () =>
          L3(
            'Der Funkraum im Fernmeldeamt braucht Strom. Zwei Wege: der Trennschalter im Umspannwerk im Osten (stark belastet, kurz) oder der Dieselgenerator in der Werkstatt im Südosten (sauber, aber laut).',
            'The radio room in the telephone exchange needs power. Two ways: the isolator in the substation in the east (heavily contaminated, quick) or the diesel generator in the workshop in the south-east (clean, but loud).',
            'Радиорубке на узле связи нужен ток. Два пути: разъединитель на подстанции на востоке (фонит, но быстро) или дизель в мастерской на юго-востоке (чисто, но громко).',
          ),
        use: () => ['trafo', 'diesel'],
        say: (k) =>
          k === 'trafo'
            ? L3('Trennschalter einlegen', 'Close the isolator', 'Включить разъединитель')
            : L3('Diesel anwerfen', 'Start the diesel', 'Запустить дизель'),
        hold: (k) => (k === 'trafo' ? 1.2 : 2.2),
        sfx: (k) => (k === 'trafo' ? 'fuse' : 'car_start'),
        next: () => ({ device: this.dev(seed % 2 ? 'trafo' : 'diesel').id }),
        done: (k) => {
          this.part(k).v = 1;
          this.power = k === 'trafo' ? 1 : 2;
          const d = this.dev(k);
          this.lure(d, k === 'trafo' ? 14 : 30);
        },
      },
      {
        id: 'park',
        stage: 5,
        task: () =>
          L3(
            'Freizeitpark hinter dem Kulturpalast: Eine zweite Nachricht läuft dort in Schleife. Geh dem Rauschen nach: Kassenhäuschen, Autoscooter oder Riesenrad.',
            'Amusement park behind the palace of culture: a second message is looping there. Follow the static: ticket booth, bumper cars or Ferris wheel.',
            'Парк за Дворцом культуры: там по кругу идёт второе сообщение. Иди на шум: касса, автодром или колесо обозрения.',
          ),
        use: () => ['park0', 'park1', 'park2'],
        say: L3('Nach dem Empfänger suchen', 'Look for the receiver', 'Искать приёмник'),
        hold: 1.3,
        sfx: 'rad_static_1',
        wrong: (k) =>
          num(k) === C.park
            ? null
            : slip(
                'Hier ist nichts. Das Rauschen kommt von woanders.',
                'Nothing here. The static is coming from elsewhere.',
                'Здесь ничего. Шум идёт не отсюда.',
                9,
                'far_clank_0',
              ),
        done: () => this.m.say('PRI_02', 'civ', this.dev('park' + C.park)),
      },
      {
        id: 'peilung',
        stage: 6,
        task: () =>
          L3(
            'Fernmeldeamt südöstlich des Platzes: Stell am Empfänger die Frequenz von der Schultafel ein (I). Dann zeigt die Peilung, woher das Signal kommt.',
            'Telephone exchange south-east of the square: set the receiver to the frequency from the school blackboard (I). The bearing will show where the signal comes from.',
            'Узел связи к юго-востоку от площади: настрой приёмник на частоту со школьной доски (I). Пеленг покажет, откуда сигнал.',
          ),
        use: () => ['freq0', 'freq1', 'freq2'],
        say: (k) => L3(`Auf ${C.freqs[num(k)]} MHz stellen`, `Set to ${C.freqs[num(k)]} MHz`, `Настроить на ${C.freqs[num(k)]} МГц`),
        hold: 1.4,
        sfx: 'rad_static_0',
        wrong: (k) =>
          num(k) === C.freq
            ? null
            : slip(
                'Nur Atmen auf dieser Frequenz.',
                'Nothing but breathing on this frequency.',
                'На этой частоте только дыхание.',
                13,
                'mask_breath_0',
              ),
        done: () => this.m.say('PRI_03', 'civ', this.dev('freq' + C.freq)),
      },
      {
        id: 'quelle',
        stage: 7,
        task: () =>
          L3(
            `Das Signal kommt von hier: ${PLACES[C.source].de}. Sichere die letzte Aufzeichnung.`,
            `The signal comes from here: ${PLACES[C.source].en}. Secure the last recording.`,
            `Сигнал идёт отсюда: ${PLACES[C.source].ru}. Забери последнюю запись.`,
          ),
        use: () => ['quelle0', 'quelle1', 'quelle2'],
        marks: () => ['quelle' + C.source],
        say: L3('Aufzeichnung an dich nehmen', 'Take the recording', 'Забрать запись'),
        hold: 1.8,
        sfx: 'drawer_0',
        wrong: (k) =>
          num(k) === C.source
            ? null
            : slip('Ein leeres Tonband. Nicht hier.', 'An empty reel. Not here.', 'Пустая катушка. Не здесь.', 8, 'drawer_1'),
        done: () => this.m.say('PRI_04', 'civ', this.dev('quelle' + C.source)),
      },
      {
        id: 'weg',
        stage: 8,
        task: () =>
          L3(
            'Hinaus, zwei Wege: Ruf über das Funkgerät im Busdepot (Südwesten) den letzten Räumungsbus. Oder stell am Bahnhof Janow (Südosten) die Weiche für den Güterzug.',
            'Out, two ways: call the last evacuation bus on the radio at the bus depot (south-west). Or set the points for the goods train at Yaniv station (south-east).',
            'Наружу, два пути: вызови по рации в автоколонне (юго-запад) последний автобус. Или переведи стрелку для товарного на станции Янов (юго-восток).',
          ),
        use: () => ['ruf', 'weiche'],
        say: (k) =>
          k === 'ruf'
            ? L3('Räumungsbus rufen', 'Call the evacuation bus', 'Вызвать автобус')
            : L3('Weiche stellen', 'Set the points', 'Перевести стрелку'),
        hold: 1.6,
        sfx: (k) => (k === 'ruf' ? 'rad_static_2' : 'valve_turn'),
        next: () => ({ device: this.dev(seed % 3 ? 'ruf' : 'weiche').id }),
        done: (k) => {
          this.way = k === 'ruf' ? 0 : 1;
          this.lure(this.dev(k), 16);
        },
      },
    ];
    const q = C.flats[C.flat];
    this.notes = {
      posten: (z) =>
        this.note(
          {
            id: 'spruch',
            kind: 'note',
            title: L3('Wachbuch, letzte Seite', 'Guard log, last page', 'Журнал, последняя страница'),
            rows: ['11. X. 1986 · 23:12', '…здесь… МИХАИЛ…', '…ДОМ 13…', '…не один…'],
            note: L3(
              'Ein Funkspruch aus der geräumten Stadt. Der Name ist Michail. Haus 13.',
              'A radio message from the evacuated town. The name is Mikhail. House 13.',
              'Радиограмма из пустого города. Имя — Михаил. Дом 13.',
            ),
          },
          z,
        ),
      geiger: (z) => {
        this.dose.armed = true;
        this.part('zaehler').on = false;
        this.note(
          {
            id: 'karte',
            kind: 'plan',
            title: L3('Gebietskarte mit Messpunkten', 'Area map with readings', 'Карта района с замерами'),
            rows: ['I  II  III  IV', 'ПРОСПЕКТ — IV', 'КОЛЕСО — III', 'ПОДСТАНЦИЯ — IV'],
            note: L3(
              'Die belasteten Stellen stehen jetzt auf deiner Karte (M). Klickt das Gerät schneller, geh zurück, wo du herkamst.',
              'The contaminated spots are on your map now (M). If the counter clicks faster, go back the way you came.',
              'Опасные места теперь на карте (M). Если прибор щёлкает чаще — отойди назад.',
            ),
          },
          z,
        );
      },
      block: (z) =>
        this.note(
          {
            id: 'liste',
            kind: 'form',
            title: L3('Mieterliste Haus 13', 'Tenants, house 13', 'Жильцы дома 13'),
            rows: C.flats.map((k) => `кв. ${k}  ${k === q ? 'МИХАИЛ С.' : 'выбыли'}`),
          },
          z,
        ),
      band: (z) =>
        this.note(
          {
            id: 'band',
            kind: 'note',
            title: L3('Abschrift vom Band', 'Transcript of the tape', 'Запись с плёнки'),
            rows: ['ШКОЛА · 9 КЛАСС', 'ДК · ТЕХНИК'],
            note: L3(
              'Das ist Mischas Stimme. Zehn Jahre älter. „Wenn du das hörst: Die Tafel in der Neunten. Und die Karte des Technikers.“',
              'That is Misha’s voice. Ten years older. “If you hear this: the blackboard in class nine. And the technician’s card.”',
              'Это голос Миши. На десять лет старше. «Если слышишь: доска в девятом. И пропуск техника».',
            ),
          },
          z,
        ),
      park: (z) =>
        this.note(
          {
            id: 'zwei',
            kind: 'note',
            title: L3('Zweite Nachricht', 'Second message', 'Второе сообщение'),
            rows: ['УЗЕЛ СВЯЗИ', `${C.freqs[C.freq]} МГц`, '…он слушает…'],
            note: L3(
              '„Schalt nichts ein, was du nicht brauchst. Er geht allem nach, was Lärm macht.“',
              '“Turn nothing on that you do not need. He follows everything that makes a noise.”',
              '«Не включай лишнего. Он идёт на любой шум».',
            ),
          },
          z,
        ),
      peilung: (z) =>
        this.note(
          {
            id: 'peil',
            kind: 'line',
            title: L3('Peilung', 'Bearing', 'Пеленг'),
            rows: [C.freqs[C.freq] + ' МГц', ['ЯНОВ', 'ПОЛЕСЬЕ', 'БАССЕЙН'][C.source]],
            note: PLACES[C.source],
          },
          z,
        ),
      quelle: (z) =>
        this.note(
          {
            id: 'letzte',
            kind: 'note',
            title: L3('Die letzte Aufzeichnung', 'The last recording', 'Последняя запись'),
            rows: ['№ 9', '1976 — 1986'],
            note: L3(
              '„Ich habe neun Plakate gezählt, die es hier nie gab. Ich warte am Ausgang. Diesmal gehen wir zusammen.“',
              '“I counted nine posters that were never here. I will wait at the way out. This time we leave together.”',
              '«Я насчитал девять плакатов, которых здесь не было. Жду у выхода. На этот раз уйдём вместе».',
            ),
          },
          z,
        ),
    };
    this.sides = [
      {
        name: /^wasch\d$/,
        say: () =>
          this.wash > 0
            ? { text: L3('Der Schlauch gluckert leer.', 'The hose gurgles empty.', 'Шланг пуст.'), ok: false }
            : this.dose.v < 8
              ? null
              : { text: L3('Staub abwaschen', 'Wash off the dust', 'Смыть пыль'), ok: true },
        hold: 2.4,
        act: (d) => {
          this.wash = 45;
          this.dose.wash();
          this.sfx('tap_run', d, 0.9);
          this.m.noise(d.x, d.y - 1, d.z, 9);
          this.tell(L3('Der Zähler wird ruhiger.', 'The counter calms down.', 'Прибор затихает.'), 3.5);
          return true;
        },
      },
      {
        name: /^umhang$/,
        say: () =>
          this.cape ? null : { text: L3('Gummiumhang anlegen', 'Put on the rubber cape', 'Надеть прорезиненную накидку'), ok: true },
        hold: 1.1,
        act: (d) => {
          this.cape = 1;
          this.dose.cape = true;
          this.sfx('mantle_1', d, 0.8);
          this.tell(
            L3(
              'Hält den Staub ab. Gegen Strahlung hilft er nicht.',
              'It keeps the dust off. It does not stop radiation.',
              'Защищает от пыли. От излучения — нет.',
            ),
            5,
          );
          return true;
        },
      },
      {
        name: /^foto$/,
        say: () =>
          this.foto === 1 ? { text: L3('Gerahmtes Foto einstecken', 'Take the framed photo', 'Взять фото в рамке'), ok: true } : null,
        hold: 0.8,
        act: (d) => {
          this.foto = 2;
          this.part('foto').on = false;
          this.sfx('page_1', d, 0.7);
          return true;
        },
      },
      {
        name: /^alter$/,
        say: () =>
          !this.man || this.man.gone || this.foto === 3
            ? null
            : this.foto === 2
              ? { text: L3('Ihm das Foto geben', 'Give him the photo', 'Отдать ему фото'), ok: true }
              : this.foto === 0
                ? { text: L3('Den alten Mann ansprechen', 'Speak to the old man', 'Заговорить со стариком'), ok: true }
                : {
                    text: L3(
                      'Das Foto steht in der Schule, Klasse 9.',
                      'The photo is in the school, class 9.',
                      'Фото в школе, в 9-м классе.',
                    ),
                    ok: false,
                  },
        hold: 0.5,
        act: (d) => {
          if (this.foto === 0) {
            this.foto = 1;
            this.m.say('PRI_11', 'civ', d);
          } else {
            this.foto = 3;
            this.m.say('PRI_12', 'civ', d);
            // Er gibt etwas zurueck: den Anhaenger mit dem Riesenrad
            this.m.emit({ k: 'act', id: 'keys', x: d.x, y: d.y, z: d.z, gain: 0.6, cue: '' });
            this.m.emit({ k: 'piece', id: 'c-riesenrad' });
          }
          return true;
        },
      },
    ];
  }
  /** 0 = aus, 1 = Umspannwerk, 2 = Diesel */ power = 0;
  get unit(): L10n {
    return L3('Station', 'Stop', 'Этап');
  }
  /** Schule und Kulturpalast zaehlen einzeln: elf Stationen */
  get count(): [number, number] {
    const s = this.at('spuren');
    return [Math.min(11, this.phase + (this.phase > s ? 1 : this.phase === s ? this.seen.length : 0)), 11];
  }
  get task(): L10n {
    return (
      this.now?.task() ??
      (this.way
        ? L3(
            'Zum Bahnhof Janow! Der Güterzug fährt an.',
            'To Yaniv station! The goods train is moving off.',
            'На станцию Янов! Товарный трогается.',
          )
        : L3(
            'Zum Busdepot! Der letzte Bus wartet mit laufendem Motor.',
            'To the bus depot! The last bus is waiting with its engine running.',
            'В автоколонну! Последний автобус ждёт с работающим мотором.',
          ))
    );
  }
  get exitLine(): L10n | null {
    return this.task;
  }
  get routes(): [Route, Route] {
    const R = this.n.routes;
    return this.way ? [R[1], R[0]] : R;
  }
  private find(k: string, quiet: boolean): void {
    const C = this.cfg;
    if (k === 'tafel')
      this.note(
        {
          id: 'tafel',
          kind: 'note',
          title: L3('Tafel, Klasse 9', 'Blackboard, class 9', 'Доска, 9 класс'),
          rows: ['23:12', `${C.freqs[C.freq]} МГц`, '9 ≠ 8'],
          note: L3('Kinderschrift. Die Kreide ist frisch.', 'A child’s hand. The chalk is fresh.', 'Детский почерк. Мел свежий.'),
        },
        quiet,
      );
    else
      this.note(
        {
          id: 'pass',
          kind: 'ticket',
          title: L3('Zugangskarte Funkraum', 'Access card, radio room', 'Пропуск в радиорубку'),
          rows: ['УЗЕЛ СВЯЗИ', 'ТЕХНИК', '№ 09'],
        },
        quiet,
      );
  }
  /** Laerm oder Licht lockt den Unbekannten an: Er geht jedem eingeschalteten Geraet nach. */
  private lure(d: DeviceDef, r: number): void {
    this.m.noise(d.x, d.y - 1, d.z, r);
    const E = this.m.enemy;
    if (this.stage >= 3 && E.visible && E.dist(d) < 90) E.tell('sound', d.x, d.y - 1, d.z);
  }
  prompt(d: DeviceDef): Prompt | null {
    if (/^tuer\d$/.test(d.name)) return null;
    return super.prompt(d);
  }
  // ------------------------------------------------------------------------------------------------ Zone
  /** Dicke Mauern daempfen; im Keller und im Fernmeldeamt am meisten */
  private get shelter(): number {
    return this.m.player.zone > 0 ? 1 : 0;
  }
  update(dt: number): void {
    super.update(dt);
    const p = this.m.player,
      D = this.dose;
    D.update(dt, p.x, p.z, this.shelter);
    p.breath = D.breath;
    this.wash = Math.max(0, this.wash - dt);
    if (D.armed) {
      this.click += D.clicks * dt * (0.55 + this.dice() * 0.9);
      if (this.click > 1) {
        // Unregelmaessig wie ein wirkliches Zaehlrohr; bei hoher Rate buendelt ein Klang mehrere Klicks
        this.click = this.click > 3 ? 0 : this.click - 1;
        this.m.emit({ k: 'tick', v: D.here });
      }
    }
    if (D.v >= 82) {
      this.coughT -= dt;
      if (this.coughT <= 0) {
        this.coughT = 7 + this.dice() * 4;
        this.sfx('breath_run_1', p, 0.9, 'cough');
        this.m.noise(p.x, p.y, p.z, 11);
      }
    }
    if (D.zone > 1 && D.armed) this.learn();
    this.stranger(dt);
    this.radio(dt);
    this.souls(dt);
    this.omens(dt);
  }
  // ------------------------------------------------------------------------------------------------ Der Unbekannte
  private rush = 14;
  private air = 3;
  /** Ruhig, fast langsam, und dann fuer zwei Sekunden ploetzlich schnell. Atem und Funk verraten ihn, bevor man ihn sieht. */
  private stranger(dt: number): void {
    const E = this.m.enemy,
      p = this.m.player;
    if (!E.visible) return;
    this.rush -= dt;
    if (E.state === 'CHASE') {
      if (this.rush < -2.2) this.rush = 9 + this.dice() * 7;
      E.surge = this.rush < 0 ? 1.22 : 0.96;
    } else {
      E.surge = 0.9;
      this.rush = Math.max(this.rush, 2.5);
    }
    this.air -= dt;
    const d = E.dist(p);
    if (this.air > 0 || d > 26) return;
    // Unregelmaessig: mal kurz hintereinander, mal lange nichts
    this.air = this.dice() < 0.3 ? 1.1 : 2.6 + this.dice() * 3.4;
    const q = { x: E.x, y: E.y + 1.6, z: E.z };
    if (d > 12 && this.dice() < 0.4) this.sfx('rad_static_' + Math.floor(this.dice() * 4), q, 0.8, 'maskradio');
    else this.sfx('mask_breath_' + Math.floor(this.dice() * 2), q, 1.1, d < 18 ? 'mask' : '');
  }
  /** Die Nachricht im Park rauscht dort, wo der Empfaenger wirklich liegt */
  private radio(dt: number): void {
    if (this.now?.id !== 'park') return;
    this.hum -= dt;
    if (this.hum > 0) return;
    this.hum = 5.5 + this.dice() * 3;
    const d = this.dev('park' + this.cfg.park);
    if (Math.hypot(d.x - this.m.player.x, d.z - this.m.player.z) < 60)
      this.sfx('rad_static_' + Math.floor(this.dice() * 4), d, 1.1, 'parkradio');
  }
  // ------------------------------------------------------------------------------------------------ Seltsame Bewohner
  private men: { k: Setup['folk'][number]; real: boolean; c: Civilian | null; gone: boolean; near: boolean; said: boolean }[] | null = null;
  private get man(): { c: Civilian | null; gone: boolean } | undefined {
    return this.men?.find((q) => q.k === 'photo');
  }
  /** Wer noch hier ist, sitzt schon da, bevor man kommt. Geht man hinaus und kommt wieder, ist der Platz leer. */
  private souls(dt: number): void {
    void dt;
    const p = this.m.player,
      N = this.n.souls ?? {};
    if (this.m.quiet || this.stage < 2) return;
    this.men ??= this.cfg.folk.map((k, i) => ({ k, real: this.cfg.real[i], c: null, gone: false, near: false, said: false }));
    for (const q of this.men) {
      const at = N[q.k];
      if (q.gone || !at) continue;
      const y = at.y ?? this.m.level.b.col.ground(at.x, at.z, 1).y,
        d = Math.hypot(p.x - at.x, p.z - at.z) + Math.abs(p.y - y) * 3;
      if (!q.c) {
        if (d < 30 && d > 8) {
          q.c = this.m.civ.shade(at.kind, { x: at.x, y, z: at.z });
          q.c.yaw = at.yaw;
          q.c.pose = at.sit ? 'sit' : 'stand';
          if (q.real) q.c.tint = 0.5;
        }
        continue;
      }
      q.c.head = Math.max(-0.9, Math.min(0.9, angle(q.c.yaw, Math.atan2(p.x - q.c.x, p.z - q.c.z)))) * (d < 7 ? 1 : 0);
      if (d < 4.5 && !q.said && q.k !== 'photo') {
        q.said = true;
        this.m.say(SOUL[q.k], 'civ', q.c);
      }
      if (d < 7) q.near = true;
      // Nicht vor den Augen: erst wenn man fort war
      const keep = q.k === 'photo' && this.foto > 0 && this.foto < 3;
      if (!keep && ((q.near && d > 13) || d > 42)) {
        this.m.civ.remove(q.c);
        q.c = null;
        if (q.near) q.gone = true;
      }
    }
  }
  // ------------------------------------------------------------------------------------------------ Erscheinungen
  /** Hoechstens alle anderthalb Minuten, jede nur einmal je Nacht */
  private omenT = 70;
  private omened: string[] = [];
  private figure: { c: Civilian; t: number } | null = null;
  /** Klassenzimmer, in dem gerade Licht brennt (Lampengruppe), und wie lange noch */ private glow = 0;
  private omens(dt: number): void {
    const p = this.m.player;
    this.glow = Math.max(0, this.glow - dt);
    if (this.figure) {
      const f = this.figure,
        d = Math.hypot(p.x - f.c.x, p.z - f.c.z);
      f.t -= dt;
      if (f.t <= 0 || d < 11) {
        this.m.civ.remove(f.c);
        this.figure = null;
        if (d < 11) this.sfx('gh_gone', { x: p.x, y: p.y, z: p.z }, 0.4);
      }
      return;
    }
    if (this.m.quiet || this.stage < 2 || this.stage >= 9 || this.m.enemy.dangerous) return;
    this.omenT -= dt;
    if (this.omenT > 0) return;
    const O = this.n.omens ?? [],
      ok = O.filter((o) => {
        const d = Math.hypot(o.near[0] - p.x, o.near[1] - p.z);
        return !this.omened.includes(o.id) && d < o.near[2];
      });
    if (!ok.length) {
      this.omenT = 4;
      return;
    }
    const o = ok[Math.floor(this.dice() * ok.length)];
    this.omened.push(o.id);
    this.omenT = 80 + this.dice() * 60;
    if (o.figure) {
      const [x, z, yaw] = o.figure,
        y = o.y ?? this.m.level.b.col.ground(x, z, 1).y,
        c = this.m.civ.shade(o.kind ?? 'man', { x, y, z });
      c.x = x;
      c.y = y;
      c.z = z;
      c.yaw = yaw;
      this.figure = { c, t: 9 };
    }
    if (o.glow) this.glow = 7;
    if (o.sound) this.sfx(o.sound, { x: o.at[0], y: o.at[2], z: o.at[1] }, 1.2, o.cue ?? '');
  }
  lamp(k: number, group: string, v: number): number {
    if (group === 'klasse') return this.glow > 0 ? 1 : 0;
    if (group === 'strom') return this.power ? v : 0;
    return super.lamp(k, group, v);
  }
  sign(): RuleSign | null {
    const D = this.dose;
    if (!D.armed || D.zone === 1) return null;
    return { key: 'rule.zone' + D.zone, v: D.v / 100, good: false };
  }
  fact(name: string): boolean {
    return name === 'power' ? this.power > 0 : name === 'armed' ? this.dose.armed : false;
  }
  result(): L10n | null {
    const v = Math.round(this.dose.max);
    return L3(`Höchste Belastung: ${v} von 100`, `Peak exposure: ${v} of 100`, `Пик нагрузки: ${v} из 100`);
  }
  // ------------------------------------------------------------------------------------------------ Film und Zwischenstand
  private lastRadio = false;
  private film = 0;
  epilogue(t: number): void {
    this.film = t;
    if (!this.lastRadio && t > 8.6) {
      this.lastRadio = true;
      this.m.say('PRI_09', 'civ', this.m.player);
    }
  }
  /** Schlussbild: In einem dunklen Wohnblock geht genau ein Licht an. */
  window(k: number): boolean | null {
    const w = this.m.level.b.windows[k],
      q = this.n.lone?.[this.way === 1 ? 1 : 0];
    if (!this.film || !q) return null;
    return this.film > (this.way === 1 ? 15.2 : 11.2) && Math.hypot(w.x - q[0], w.z - q[1]) < 1.9 && Math.abs(w.y - q[2]) < 1.6;
  }
  protected own(): Record<string, number> {
    return { dose: this.dose.v, top: this.dose.max, power: this.power, foto: this.foto, cape: this.cape };
  }
  protected take(v: Record<string, number>): void {
    this.dose.v = Math.min(100, Math.max(0, v.dose ?? 0));
    this.dose.max = Math.min(100, Math.max(this.dose.v, v.top ?? 0));
    this.power = v.power === 1 ? 1 : v.power === 2 ? 2 : 0;
    this.foto = [0, 1, 2, 3].includes(v.foto) ? v.foto : 0;
    this.cape = v.cape ? 1 : 0;
    this.dose.cape = !!this.cape;
  }
  protected entered(): void {
    this.dose.armed = this.past('geiger');
    this.part('zaehler').on = !this.dose.armed;
    this.part('foto').on = this.foto < 2;
    if (this.past('strom') && !this.power) this.power = 2;
    for (const k of ['trafo', 'diesel']) this.part(k).v = this.power === (k === 'trafo' ? 1 : 2) ? 1 : 0;
    if (this.past('spuren')) for (const k of ['tafel', 'kabinett']) this.find(k, true);
    else if (this.now?.id === 'spuren') for (const k of this.seen) this.find(k, true);
  }
  next(): Next {
    return super.next();
  }
  get marks(): Mark[] {
    return super.marks;
  }
}
const SOUL: Record<'grandma' | 'tv' | 'window' | 'warner', string> = {
  grandma: 'PRI_05',
  tv: 'PRI_06',
  window: 'PRI_07',
  warner: 'PRI_08',
};
const angle = (a: number, b: number): number => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};
