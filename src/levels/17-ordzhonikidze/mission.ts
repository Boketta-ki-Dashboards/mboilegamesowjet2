import { rng } from '../../engine/math';
import { L3, type Mark, type MissionHost, type Next, type Prompt } from '../../gameplay/mission';
import type { NightDef, Variant } from '../../gameplay/night';
import type { RuleSign } from '../../gameplay/rules';
import { StationMission, type Slip, type Station } from '../../gameplay/stations';
import type { L10n } from '../types';
import type { DeviceDef } from '../../world/builder';

/** Peilung: ab `hot` weiss er, wo als Naechstes gesendet wird; `cool` je Sekunde vergeht sie */
export const TRACE = { hot: 60, cool: 1.15, radio: 46, listen: 30, lag: 6 };
const WAVES = ['49', '71', '96'] as const,
  TUBES = ['ГУ-50', 'ГК-71', '6П3С'] as const,
  /** Moegliche Stoersender: Hof am Museum, Gueterhof, Boulevardkiosk */ SPOT: L10n[] = [
    L3('im Hof unter den Minaretten', 'in the yard beneath the minarets', 'во дворе под минаретами'),
    L3('am Güterhof vor dem Bahnhof', 'at the goods yard by the station', 'на грузовом дворе у вокзала'),
    L3('am Umspannkasten auf dem Boulevard im Süden', 'at the transformer box on the southern boulevard', 'у щитка на бульваре на юге'),
  ];
/** Was er an einem Ort heisst: fuer den abgehoerten Funk und die Ausschau von oben */
const AREA: [number, number, number, L10n][] = [
  [0, 10, 15, L3('an der Eisenbrücke', 'at the iron bridge', 'у Чугунного моста')],
  [0, -42, 13, L3('am Steg', 'at the footbridge', 'у мостков')],
  [-32, 32, 22, L3('beim Museum mit den Minaretten', 'by the museum with the minarets', 'у музея с минаретами')],
  [-38, -6, 18, L3('bei der Werkstatt am linken Ufer', 'by the workshop on the left bank', 'у мастерской на левом берегу')],
  [-44, -42, 20, L3('auf der unteren Anhöhe', 'on the lower rise', 'на нижней горке')],
  [-44, -64, 22, L3('beim Sendehaus', 'by the transmitter house', 'у радиоцентра')],
  [42, -44, 18, L3('am Bahnhof', 'at the station', 'у вокзала')],
  [42, -12, 20, L3('auf dem nördlichen Prospekt', 'on the northern avenue', 'на севере проспекта')],
  [42, 34, 26, L3('auf dem südlichen Prospekt', 'on the southern avenue', 'на юге проспекта')],
  [16, -20, 16, L3('am Ufer hinter dem Radioklub', 'on the bank behind the radio club', 'на берегу за радиоклубом')],
];
export interface Setup {
  waves: string[];
  wave: string;
  tubes: string[];
  tube: string;
  /** Tote Sicherung */ dead: 0 | 1 | 2;
  /** Richtiger Stoersender */ jam: 0 | 1 | 2;
  /** Wo er die letzte Uebertragung erwartet: 0 = Sendehaus, 1 = Pavillon */ guess: 0 | 1;
}
export function setup(seed: number): Setup {
  const r = rng((seed ^ 0x17c4d1) >>> 0),
    mix = <T>(v: readonly T[]): T[] => {
      const q = [...v];
      for (let i = q.length - 1; i > 0; i--) {
        const j = Math.min(i, Math.floor(r() * (i + 1)));
        [q[i], q[j]] = [q[j], q[i]];
      }
      return q;
    },
    n3 = (): 0 | 1 | 2 => Math.min(2, Math.floor(r() * 3)) as 0 | 1 | 2;
  return {
    waves: mix(WAVES),
    wave: WAVES[n3()],
    tubes: mix(TUBES),
    tube: TUBES[n3()],
    dead: n3(),
    jam: n3(),
    guess: r() < 0.5 ? 0 : 1,
  };
}
const MHZ = (w: string): string => `${w[0]},${w[1]} МГц`;
/**
 * 17 Ordschonikidse: Die Stimme der Berge. Ein unterbrochenes Funksignal geht ueber Radioklub, Umspannkasten, Steg und Kabel
 * bis zum Sender auf der Anhoehe. Wer funkt, wird gepeilt: Der Ermittler geht nicht dorthin, wo man war, sondern voraus.
 */
export class Ordzhonikidze extends StationMission {
  readonly cfg: Setup;
  /** 0 bis 100 */ trace = 0;
  private due = -1;
  private heard = 0;
  private bearings = 0;
  private caught = 0;
  private from: 0 | 1 = 0;
  protected readonly S: Station[];
  private readonly leaf: number;
  constructor(m: MissionHost, n: NightDef, v: Variant, seed: number) {
    super(m, n, v, seed);
    const C = (this.cfg = setup(seed));
    this.leaf = m.level.b.doors.find((q) => q.locked === 'gate')!.id;
    const plate = (id: string, dev: string, text: string[], up: number, w: number, h: number, back = 0.06): void => {
      const d = this.dev(dev);
      this.parts.push({
        id,
        kind: 'plate',
        x: d.x - Math.sin(d.yaw) * back,
        y: d.y + up,
        z: d.z - Math.cos(d.yaw) * back,
        yaw: d.yaw,
        v: 0,
        on: true,
        w,
        h,
        text,
      });
    };
    const needle = (id: string, dev: string, up: number, w: number, val: number): void => {
      const d = this.dev(dev);
      this.parts.push({
        id,
        kind: 'needle',
        x: d.x - Math.sin(d.yaw) * 0.05,
        y: d.y + up,
        z: d.z - Math.cos(d.yaw) * 0.05,
        yaw: d.yaw,
        v: val,
        on: true,
        w,
      });
    };
    for (let i = 0; i < 3; i++) {
      plate('welle' + i, 'welle' + i, ['МГц', `${C.waves[i][0]},${C.waves[i][1]}`], 0.33, 0.34, 0.3);
      plate('roehre' + i, 'roehre' + i, ['ЛАМПА', C.tubes[i]], 0.1, 0.4, 0.26);
      needle('sich' + i, 'sich' + i, 0.36, 0.3, i === C.dead ? 0.04 : 0.7);
      needle('stoer' + i, 'stoer' + i, 0.34, 0.26, 0.5);
    }
    needle('sender', 'sender', 0.42, 0.34, 0.03);
    const g = this.dev('geraet');
    this.parts.push({ id: 'geraet', kind: 'set', x: g.x, y: g.y - 0.02, z: g.z, yaw: g.yaw + 0.2, v: 0, on: true });
    const num = (k: string): number => Number(k.slice(-1)),
      slip = (de: string, en: string, ru: string, noise: number, sfx: string): Slip => ({ text: L3(de, en, ru), noise, sfx });
    this.S = [
      {
        id: 'funk',
        stage: 0,
        task: () =>
          L3(
            'Radioklub am Prospekt (Westseite, Mitte): Hol das tragbare Funkgerät vom Werktisch. Der Hofeingang liegt zum Fluss.',
            'Radio club on the avenue (west side, middle): take the portable set from the bench. The yard door faces the river.',
            'Радиоклуб на проспекте (западная сторона): возьми переносную рацию со стола. Вход со двора — от реки.',
          ),
        use: () => ['geraet'],
        say: L3('Funkgerät nehmen', 'Take the radio set', 'Взять рацию'),
        hold: 1,
        sfx: 'radio_tune',
        done: () => {
          this.part('geraet').on = false;
          this.m.say('ORD_01', 'civ', this.dev('geraet'));
        },
        beat: [
          [42, -30],
          [36, -2],
          [42, 20],
          [20, 10],
        ],
      },
      {
        id: 'welle',
        stage: 1,
        task: () =>
          L3(
            'Musikpavillon auf dem Boulevard: Stell die Welle ein, die hinten auf dem Gerät steht (I). Fremde Wellen verraten etwas, aber sie verraten auch dich.',
            'Bandstand on the boulevard: tune to the frequency written on the back of the set (I). Other frequencies give things away, including you.',
            'Павильон на бульваре: настрой волну, что на обороте рации (I). Чужие волны многое скажут, но выдадут и тебя.',
          ),
        use: () => ['welle0', 'welle1', 'welle2'],
        say: (k) => {
          const w = C.waves[num(k)];
          return L3(`Welle ${w[0]},${w[1]} hören`, `Listen on ${w[0]}.${w[1]}`, `Слушать ${w[0]},${w[1]}`);
        },
        hold: 1.2,
        sfx: 'radio_tune',
        wrong: (k) => (C.waves[num(k)] === C.wave ? null : this.stray(C.waves[num(k)])),
        done: () => this.radio(TRACE.radio * 0.7),
        beat: [
          [42, -24],
          [36, 4],
          [48, 24],
          [42, -46],
        ],
      },
      {
        id: 'strom',
        stage: 2,
        task: () =>
          L3(
            'Umspannkasten im Hof zwischen Fluss und Haus 8: Ein Zeiger steht auf null. Ersetz die Sicherung darunter, dann hat das linke Ufer Strom.',
            'Transformer cabinet in the yard between the river and house 8: one needle reads zero. Replace the fuse beneath it and the left bank has power.',
            'Щиток во дворе между рекой и домом 8: одна стрелка на нуле. Замени под ней предохранитель — левый берег получит ток.',
          ),
        use: () => ['sich0', 'sich1', 'sich2'],
        say: (k) => L3(`Sicherung ${num(k) + 1} wechseln`, `Replace fuse ${num(k) + 1}`, `Заменить предохранитель ${num(k) + 1}`),
        hold: 1.3,
        sfx: 'relay',
        gain: 1.1,
        wrong: (k) =>
          num(k) === C.dead
            ? null
            : slip(
                'Die war ganz. Ein Lichtbogen knallt durch den Hof.',
                'That one was sound. An arc cracks across the yard.',
                'Этот был цел. Дуга щёлкнула на весь двор.',
                18,
                'fuse',
              ),
        done: () => {
          this.part('sich' + C.dead).v = 0.7;
          const d = this.dev('sich0');
          this.m.noise(d.x, 0, d.z, 10);
        },
        beat: [
          [18, -14],
          [18, -44],
          [36, -18],
          [14, 4],
        ],
      },
      {
        id: 'roehre',
        stage: 3,
        task: () =>
          L3(
            'Rundfunkwerkstatt am linken Ufer, über die Eisenbrücke: Hol die Röhre, deren Typ hinten auf dem Gerät steht (I). Tür oder Seitenfenster.',
            'Radio repair shop on the left bank, across the iron bridge: take the valve whose type is on the back of the set (I). Door or side window.',
            'Мастерская на левом берегу, через Чугунный мост: возьми лампу того типа, что на обороте рации (I). Дверь или боковое окно.',
          ),
        use: () => ['roehre0', 'roehre1', 'roehre2'],
        say: (k) => L3(`Röhre ${C.tubes[num(k)]} nehmen`, `Take valve ${C.tubes[num(k)]}`, `Взять лампу ${C.tubes[num(k)]}`),
        hold: 0.8,
        sfx: 'rustle_0',
        wrong: (k) =>
          C.tubes[num(k)] === C.tube
            ? null
            : slip(
                'Falscher Sockel. Die Röhre rutscht dir aus der Hand und platzt.',
                'Wrong base. The valve slips from your hand and bursts.',
                'Не тот цоколь. Лампа выскользнула и лопнула.',
                14,
                'dishes_1',
              ),
        beat: [
          [-10, 10],
          [-34, 6],
          [-17, -14],
          [-46, 4],
        ],
      },
      {
        id: 'steg',
        stage: 4,
        task: () =>
          L3(
            'Der Steg im Norden ist mit einer Kette gesperrt. Lös sie vom linken Ufer aus: Das Kabel hängt daran, und der Weg über den Fluss wird kürzer.',
            'The footbridge in the north is chained shut. Undo it from the left bank: the cable hangs on it, and the way across gets shorter.',
            'Мостки на севере закрыты цепью. Сними её с левого берега: на них висит кабель, да и путь через реку станет короче.',
          ),
        use: () => ['kette'],
        say: L3('Kette lösen', 'Undo the chain', 'Снять цепь'),
        hold: 1.8,
        sfx: 'chain',
        done: () => {
          const d = this.dev('kette');
          this.m.noise(d.x, d.y - 1, d.z, 8);
        },
        beat: [
          [-17, -24],
          [-12, 2],
          [-22, -36],
          [14, -40],
        ],
      },
      {
        id: 'kabel',
        stage: 4,
        all: true,
        task: () =>
          L3(
            'Flick das Antennenkabel an zwei Stellen: mitten auf dem Steg und unten am Kai am rechten Ufer. Die Reihenfolge ist egal.',
            'Patch the aerial cable in two places: halfway across the footbridge and down on the quay of the right bank. Any order.',
            'Срасти антенный кабель в двух местах: посреди мостков и внизу на причале правого берега. Порядок любой.',
          ),
        use: () => ['kabel0', 'kabel1'],
        say: L3('Kabel verbinden', 'Splice the cable', 'Срастить кабель'),
        hold: (k) => (k === 'kabel0' ? 2.2 : 1.6),
        sfx: 'relay',
        beat: [
          [14, -42],
          [13, -18],
          [-12, -38],
          [18, 6],
        ],
      },
      {
        id: 'peil',
        stage: 5,
        task: () =>
          L3(
            'Jemand stört das Signal. Geh auf die Anhöhe am linken Ufer und peil ihn von einem der beiden Ausgucke an. Oben siehst du auch, wo die Streife ist.',
            'Someone is jamming the signal. Climb the rise on the left bank and take a bearing from either lookout. From up there you also see where the patrol is.',
            'Кто-то глушит сигнал. Поднимись на горку на левом берегу и возьми пеленг с любой площадки. Сверху видно и патруль.',
          ),
        use: () => ['hoch0', 'hoch1'],
        say: L3('Peilung nehmen', 'Take a bearing', 'Взять пеленг'),
        hold: 1.6,
        sfx: 'radio_tune',
        done: (k) => {
          this.bear(num(k));
          this.radio(TRACE.radio * 0.6);
        },
        beat: [
          [-20, -40],
          [-46, -34],
          [-30, -58],
          [-17, -10],
        ],
      },
      {
        id: 'stoer',
        stage: 6,
        task: () => {
          const O = this.open();
          return O.length > 1
            ? L3(
                `Der Störsender steht ${SPOT[O[0]].de} oder ${SPOT[O[1]].de}. Eine zweite Peilung vom anderen Ausguck macht es eindeutig. Oder du probierst es.`,
                `The jammer is ${SPOT[O[0]].en} or ${SPOT[O[1]].en}. A second bearing from the other lookout settles it. Or you take a chance.`,
                `Глушилка стоит ${SPOT[O[0]].ru} или ${SPOT[O[1]].ru}. Второй пеленг с другой площадки даст ответ. Или рискни.`,
              )
            : L3(
                `Der Störsender steht ${SPOT[O[0]].de}. Schalt ihn ab.`,
                `The jammer is ${SPOT[O[0]].en}. Switch it off.`,
                `Глушилка стоит ${SPOT[O[0]].ru}. Выключи её.`,
              );
        },
        use: () => ['stoer0', 'stoer1', 'stoer2'],
        marks: () => this.open().map((i) => 'stoer' + i),
        say: L3('Gehäuse öffnen und abschalten', 'Open the case and switch off', 'Вскрыть кожух и выключить'),
        hold: 1.4,
        sfx: 'lever',
        wrong: (k) =>
          num(k) === C.jam
            ? null
            : slip(
                'Nur ein Verteiler. Der Deckel schlägt Alarm.',
                'Only a junction box. The lid trips an alarm.',
                'Просто щиток. Крышка подняла тревогу.',
                20,
                'works_bell',
              ),
        done: () => void (this.part('stoer' + C.jam).v = 0.03),
        next: () => ({ device: this.dev('stoer' + C.jam).id }),
        beat: [
          [-34, 20],
          [42, 40],
          [44, -46],
          [0, 10],
        ],
      },
      {
        id: 'sender',
        stage: 7,
        task: () =>
          L3(
            'Sendehaus ganz oben am linken Ufer: Setz die Röhre ein und fahr den Sender hoch. Das Licht am Mast sieht die ganze Stadt.',
            'Transmitter house at the very top of the left bank: fit the valve and run up the transmitter. The whole town will see the light on the mast.',
            'Радиоцентр на самом верху левого берега: вставь лампу и запусти передатчик. Огни на мачте увидит весь город.',
          ),
        use: () => ['sender'],
        say: L3('Röhre einsetzen, Sender hochfahren', 'Fit the valve, run up the transmitter', 'Вставить лампу, запустить передатчик'),
        hold: 2.2,
        sfx: 'relay',
        gain: 1.2,
        done: () => {
          this.part('sender').v = 0.8;
          this.radio(TRACE.radio);
        },
        beat: [
          [-34, -58],
          [-22, -36],
          [-50, -58],
          [-46, -20],
        ],
      },
      {
        id: 'rede',
        stage: 7,
        task: () =>
          C.guess
            ? L3(
                'Gib die Meldung durch: am Mikrofon im Sendehaus oder am Gerät im Musikpavillon. Der Ermittler rechnet mit dem Pavillon.',
                'Send the message: at the microphone in the transmitter house or from the bandstand. The investigator expects the bandstand.',
                'Передай сообщение: у микрофона в радиоцентре или из павильона на бульваре. Следователь ждёт тебя в павильоне.',
              )
            : L3(
                'Gib die Meldung durch: am Mikrofon im Sendehaus oder am Gerät im Musikpavillon. Der Ermittler rechnet mit dem Sendehaus.',
                'Send the message: at the microphone in the transmitter house or from the bandstand. The investigator expects the transmitter house.',
                'Передай сообщение: у микрофона в радиоцентре или из павильона на бульваре. Следователь ждёт тебя в радиоцентре.',
              ),
        use: () => ['mikro0', 'mikro1'],
        say: L3('Übertragen', 'Transmit', 'Передать'),
        hold: 3.2,
        sfx: 'radio_tune',
        gain: 1.2,
        done: (k) => {
          this.from = num(k) as 0 | 1;
          this.m.say('ORD_02', 'civ', this.dev(k));
          this.radio(TRACE.radio * 1.4);
        },
        next: () => ({ device: this.dev('mikro' + (1 - C.guess)).id }),
        beat: C.guess
          ? [
              [42, -18],
              [36, -28],
              [48, -14],
              [42, -2],
            ]
          : [
              [-34, -58],
              [-24, -60],
              [-44, -58],
              [-32, -50],
            ],
      },
      {
        id: 'weg',
        stage: 8,
        task: () =>
          L3(
            'Entscheide dich: Schlagbaum an der Südbrücke öffnen (Auto) oder am Bahnhof das Signal auf Fahrt stellen (Güterzug).',
            'Choose: raise the barrier at the southern bridge (car) or set the signal at the station to clear (goods train).',
            'Выбирай: поднять шлагбаум у южного моста (машина) или открыть сигнал у вокзала (товарный).',
          ),
        use: () => ['baum', 'signal'],
        say: (k) =>
          k === 'baum'
            ? L3('Schlagbaum öffnen', 'Raise the barrier', 'Поднять шлагбаум')
            : L3('Signal auf Fahrt stellen', 'Set the signal to clear', 'Открыть сигнал'),
        hold: (k) => (k === 'baum' ? 1.8 : 1.4),
        sfx: (k) => (k === 'baum' ? 'chain' : 'lever'),
        done: (k) => {
          this.way = k === 'signal' ? 1 : 0;
          const d = this.dev(k);
          this.m.noise(d.x, 0, d.z, 11);
        },
        next: () => ({ device: this.dev((m.seed >> 1) % 2 ? 'baum' : 'signal').id }),
        beat: [
          [36, 40],
          [42, -40],
          [20, 50],
          [42, 8],
        ],
      },
    ];
    this.homeBeat = [
      [42, 8],
      [0, 10],
      [42, -40],
      [22, 54],
    ];
    this.notes = {
      funk: (quiet) =>
        this.note(
          {
            id: 'rueck',
            kind: 'form',
            title: L3('Rückseite des Funkgeräts', 'Back of the radio set', 'Оборот рации'),
            rows: [' ВОЛНА', '#' + `${C.wave[0]},${C.wave[1]}`, ' ЛАМПА', '#' + C.tube],
            note: L3(
              'Mit Bleistift darunter: „Sie zählt bis neun. Dann fängt sie von vorn an.“',
              'In pencil below: “She counts to nine. Then she starts again.”',
              'Карандашом ниже: «Считает до девяти. Потом начинает снова».',
            ),
          },
          quiet,
        ),
      peil: (quiet) => this.chart(quiet),
      rede: (quiet) =>
        this.note(
          {
            id: 'meldung',
            kind: 'note',
            title: L3('Die Meldung', 'The message', 'Сообщение'),
            rows: [' СВЯЗКА', '#9', '>' + MHZ(C.wave)],
            note: L3(
              'Jemand hat geantwortet. Er kannte deinen Namen, noch bevor du ihn gesagt hast.',
              'Someone answered. He knew your name before you had said it.',
              'Кто-то ответил. Он знал твоё имя раньше, чем ты его назвал.',
            ),
          },
          quiet,
        ),
    };
    this.sides = [
      {
        // Zweite Peilung, danach Ausschau: von oben sieht man die Streife, ohne zu funken
        name: /^hoch[01]$/,
        say: (k): Prompt =>
          this.now?.id === 'stoer' && !(this.bearings & (1 << num(k)))
            ? { text: L3('Zweite Peilung nehmen', 'Take the second bearing', 'Взять второй пеленг'), ok: true }
            : { text: L3('Ausschau halten', 'Keep a lookout', 'Осмотреться'), ok: true },
        hold: 1.1,
        act: (d: DeviceDef) => {
          const i = num(d.name);
          if (this.now?.id === 'stoer' && !(this.bearings & (1 << i))) {
            this.bear(i);
            this.chart(false);
            this.radio(TRACE.radio * 0.6);
            return true;
          }
          this.report(L3('Von hier oben siehst du ihn: ', 'From up here you can see him: ', 'Отсюда его видно: '));
          this.cool[d.id] = 9;
          return true;
        },
      },
      {
        // Fremde Wellen: Die Streife verraet, wo sie steht, und peilt zugleich
        name: /^(welle\d|horch\d)$/,
        say: (k): Prompt | null =>
          !this.past('funk') || (k.startsWith('welle') && C.waves[num(k)] === C.wave)
            ? null
            : {
                text: L3('Behördenfunk abhören (verrät dich)', 'Listen to the patrol (gives you away)', 'Слушать патруль (выдаст тебя)'),
                ok: true,
              },
        hold: 1,
        act: (d: DeviceDef) => {
          this.sfx('radio_tune', d, 1);
          this.report(L3('Im Funk: Er steht ', 'On the radio: he is ', 'В эфире: он '));
          this.radio(TRACE.listen);
          this.heard++;
          this.cool[d.id] = 14;
          return true;
        },
      },
    ];
  }
  /** Noch moegliche Stoersender nach den bisherigen Peilungen */
  private open(): number[] {
    const others = [0, 1, 2].filter((i) => i !== this.cfg.jam),
      n = (this.bearings & 1) + (this.bearings >> 1);
    return [0, 1, 2].filter((i) => i === this.cfg.jam || !others.slice(0, n).includes(i));
  }
  private bear(i: number): void {
    this.bearings |= 1 << i;
    const O = this.open();
    this.tell(
      O.length > 1
        ? L3(
            'Das Rauschen kommt aus zwei Richtungen. Auf der Karte sind beide.',
            'The static comes from two directions. Both are on the map.',
            'Шум идёт с двух сторон. Обе отмечены на карте.',
          )
        : L3('Die Linien kreuzen sich. Jetzt ist er eindeutig.', 'The lines cross. Now it is certain.', 'Линии сошлись. Теперь ясно.'),
      5,
    );
  }
  private chart(quiet: boolean): void {
    const O = this.open(),
      N = ['МУЗЕЙ', 'ВОКЗАЛ', 'БУЛЬВАР'];
    this.note(
      {
        id: 'peilung',
        kind: 'plan',
        title: L3('Peilung', 'Bearings', 'Пеленг'),
        rows: N.map((v, i) => (O.includes(i) ? '>' + v + ' ?' : ' ' + v + ' ———')),
        note: L3('Je mehr Linien, desto weniger Orte.', 'The more lines, the fewer places.', 'Чем больше линий, тем меньше мест.'),
      },
      quiet,
    );
  }
  /** Falsche Welle: verraet etwas Wahres, kostet aber Deckung */
  private stray(w: string): Slip {
    this.radio(TRACE.listen);
    this.heard++;
    const patrol = w === WAVES[(WAVES.indexOf(this.cfg.wave as '49') + 1) % 3];
    if (patrol) this.report(L3('Behördenfunk. Er steht ', 'The patrol’s channel. He is ', 'Милицейская волна. Он '));
    return {
      text: patrol
        ? this.whereis(L3('Behördenfunk. Er steht ', 'The patrol’s channel. He is ', 'Милицейская волна. Он '))
        : L3(
            'Atmen. Dann eine Stimme: „Dreh dich nicht um. Er wartet am nächsten Gerät.“',
            'Breathing. Then a voice: “Do not turn round. He is waiting at the next set.”',
            'Дыхание. Потом голос: «Не оборачивайся. Он ждёт у следующего прибора».',
          ),
      noise: 7,
      sfx: patrol ? 'rad_static_1' : 'whisp_0',
      cool: 2.5,
    };
  }
  private whereis(lead: L10n): L10n {
    const E = this.m.foes.find((q) => q.visible) ?? this.m.enemy,
      A = AREA.map((q) => ({ q, d: Math.hypot(q[0] - E.x, q[1] - E.z) - q[2] })).sort((a, b) => a.d - b.d)[0].q[3];
    return { de: lead.de + A.de + '.', en: lead.en + A.en + '.', ru: lead.ru + A.ru + '.' };
  }
  private report(lead: L10n): void {
    this.tell(this.whereis(lead), 5.5);
  }
  /** Gesendet oder abgehoert: Die Peilung steigt. Ist sie heiss, rechnet er sich die naechste Sendestelle aus. */
  private radio(v: number): void {
    this.trace = Math.min(100, this.trace + v);
    this.learn();
    if (this.trace >= TRACE.hot && this.due < 0) this.due = TRACE.lag;
  }
  update(dt: number): void {
    super.update(dt);
    this.trace = Math.max(0, this.trace - TRACE.cool * dt);
    if (this.due > 0) {
      this.due -= dt;
      if (this.due <= 0) {
        this.due = -1;
        const q = this.ahead();
        if (q) {
          this.caught++;
          const E = this.m.enemy;
          E.tell('radio', q.x, q.y - 1.5, q.z);
          this.sfx('rad_static_2', E.visible ? { x: E.x, y: E.y + 1.5, z: E.z } : q, 0.9, 'radio');
          this.tell(
            L3(
              'Er hat dich gepeilt. Er geht dorthin, wo du als Nächstes hinmusst.',
              'He has a fix on you. He is going where you have to go next.',
              'Он тебя запеленговал. Он идёт туда, куда тебе идти дальше.',
            ),
            5,
          );
        }
      }
    }
    // Am Ausschlag der Zeiger sieht man das Signal
    const t = this.m.time,
      jam = !this.past('stoer');
    for (let i = 0; i < 3; i++)
      if (i === this.cfg.jam && jam) this.part('stoer' + i).v = 0.62 + Math.sin(t * 7) * 0.22 + Math.sin(t * 2.3) * 0.12;
      else if (i !== this.cfg.jam) this.part('stoer' + i).v = 0.18 + Math.sin(t * 0.9 + i) * 0.03;
  }
  /** Vorhersage: der naechste Bedienpunkt der Aufgabe */
  private ahead(): { x: number; y: number; z: number } | null {
    const q = this.now;
    if (!q) return null;
    if (q.id === 'rede') return this.dev('mikro' + this.cfg.guess);
    const L = q.marks?.() ?? q.use().filter((k) => !this.seen.includes(k));
    return L.length ? this.dev(L[L.length > 1 ? this.m.seed % L.length : 0]) : null;
  }
  get marks(): Mark[] {
    return super.marks;
  }
  next(): Next {
    return super.next();
  }
  /** Die Kette am Steg */
  protected entered(): void {
    this.m.gate(this.leaf, this.past('steg'));
  }
  shut(door: number): boolean {
    return door === this.leaf && !this.past('steg');
  }
  /** Das linke Ufer bleibt dunkel, bis die Sicherung sitzt; die Mastlichter kommen mit dem Sender */
  lamp(_k: number, group: string, v: number): number {
    if (group === 'west') return this.past('strom') ? v : 0;
    if (group === 'mast') return this.past('sender') ? v : 0;
    return v;
  }
  sign(): RuleSign | null {
    if (this.trace < 12) return null;
    return { key: this.trace >= TRACE.hot ? 'rule.waveHot' : 'rule.waves', v: this.trace / 100, good: false };
  }
  get exitLine() {
    return this.way
      ? L3(
          'Das Signal steht auf Fahrt. Zum Bahnhof im Nordosten!',
          'The signal is clear. To the station in the north-east!',
          'Сигнал открыт. К вокзалу на северо-восток!',
        )
      : L3('Der Schlagbaum ist oben. Zur Südbrücke!', 'The barrier is up. To the southern bridge!', 'Шлагбаум поднят. К южному мосту!');
  }
  get outro() {
    return this.way
      ? L3(
          'Der Zug zog in die Ebene. Im Führerstand lief ein Radio. Jemand zählte bis neun.',
          'The train drew out onto the plain. A radio played in the cab. Someone was counting to nine.',
          'Поезд уходил на равнину. В кабине играло радио. Кто-то считал до девяти.',
        )
      : L3(
          'Hinter der Brücke begann der Fels. Das Autoradio war aus. Die Stimme sprach trotzdem weiter.',
          'Beyond the bridge the rock began. The car radio was off. The voice went on speaking.',
          'За мостом начались скалы. Радио в машине молчало. Голос всё равно говорил.',
        );
  }
  result() {
    if (!this.caught) return L3('Nie angepeilt worden', 'Never located', 'Ни разу не запеленгован');
    return L3(
      `Angepeilt: ${this.caught}, abgehört: ${this.heard}, Meldung ${this.from ? 'aus dem Pavillon' : 'aus dem Sendehaus'}`,
      `Located: ${this.caught}, listened in: ${this.heard}, message ${this.from ? 'from the bandstand' : 'from the transmitter house'}`,
      `Пеленгов: ${this.caught}, прослушано: ${this.heard}, передача ${this.from ? 'из павильона' : 'из радиоцентра'}`,
    );
  }
  protected own(): Record<string, number> {
    return { trace: Math.round(this.trace), heard: this.heard, bear: this.bearings, caught: this.caught, src: this.from };
  }
  protected take(v: Record<string, number>): void {
    this.trace = Math.min(55, v.trace ?? 0);
    this.heard = v.heard ?? 0;
    this.bearings = (v.bear ?? 0) & 3;
    if (this.past('peil') && !this.bearings) this.bearings = 1;
    this.caught = v.caught ?? 0;
    this.from = v.src ? 1 : 0;
    if (this.past('funk')) this.part('geraet').on = false;
    if (this.past('strom')) this.part('sich' + this.cfg.dead).v = 0.7;
    if (this.past('stoer')) this.part('stoer' + this.cfg.jam).v = 0.03;
    if (this.past('sender')) this.part('sender').v = 0.8;
  }
}
