import { rng } from '../../engine/math';
import { L3, type Mark, type MissionHost, type Next, type Prompt } from '../../gameplay/mission';
import type { NightDef, Variant } from '../../gameplay/night';
import type { RuleSign } from '../../gameplay/rules';
import { StationMission, type Slip, type Station } from '../../gameplay/stations';
import type { Militia } from '../../enemies/militia';
import { SHAPES, type Shape } from '../../ui/shapes';
import type { DeviceDef } from '../../world/builder';

/** Takt des Kompressors: laut, leise; Dauer des Einsatzes der zweiten Streife */
export const WORKS = { period: 44, loud: 19, call: 85, lag: 7, apart: 13 };
/** Dampfstellen: Ort, Blasrichtung, Laenge, Leitung (1 = Kreis I, 2 = Kreis II). Die Sperren baut level.ts in derselben Reihenfolge. */
export const JETS = [
  /** Zaunluecke zu Block 3 */ { x: 27, z: -29.7, yaw: 0, L: 3.5, on: 1 },
  /** Gasse zwischen Kompressorhalle und Nordmauer */ { x: -2, z: -25.5, yaw: 0, L: 3.4, on: 1 },
  /** Rohrtunnel */ { x: 40.5, z: -7, yaw: Math.PI / 2, L: 3, on: 2 },
  /** Gasse zwischen Archiv und Werksmauer */ { x: -23.9, z: 30, yaw: Math.PI / 2, L: 3.8, on: 2 },
] as const;
const SIZES = ['24', '32', '41'] as const;
export interface Setup {
  /** Marke am Spind und auf dem Zettel des Arbeiters */ badge: Shape;
  badges: Shape[];
  /** Schluesselweite fuer die Wartungsluke und Reihenfolge am Werkzeugbrett */ size: string;
  sizes: string[];
  /** Reihenfolge der Aktenschraenke */ files: string[];
  /** Betriebszustand zu Beginn: 1 oder 2 */ state: 1 | 2;
}
export function setup(seed: number): Setup {
  const r = rng((seed ^ 0x18e3b5) >>> 0),
    mix = <T>(v: readonly T[]): T[] => {
      const q = [...v];
      for (let i = q.length - 1; i > 0; i--) {
        const j = Math.min(i, Math.floor(r() * (i + 1)));
        [q[i], q[j]] = [q[j], q[i]];
      }
      return q;
    },
    n3 = (): number => Math.min(2, Math.floor(r() * 3)),
    badges = mix(SHAPES).slice(0, 3),
    sizes = mix(SIZES);
  return { badges, badge: badges[n3()], sizes, size: sizes[n3()], files: mix(['19', '20', '21']), state: r() < 0.5 ? 1 : 2 };
}
/**
 * 18 Grosny: Das schwarze Feuer. Ein vertuschter Unfall in Block drei. Die Anlage selbst ist die Mechanik: Der Kompressor
 * uebertoent Schritte, Dampf sperrt Wege und Blicke, und an zwei Ventilstaenden laesst sich umschalten, welcher Weg frei ist.
 */
export class Grozny extends StationMission {
  readonly cfg: Setup;
  /** 1 = Dampf auf Kreis I, 2 = auf Kreis II, 0 = Stillstand */ state: 0 | 1 | 2;
  private loud = false;
  private called = 0;
  private wait = -1;
  private site = { x: 0, z: 0 };
  private calls = 0;
  private flips = 0;
  private gap = false;
  private climbed = false;
  private over = false;
  private both = 0;
  /** Sperren: Drehkreuz, vier Dampfstellen, Schutt */ private readonly G: number[];
  protected readonly S: Station[];
  constructor(m: MissionHost, n: NightDef, v: Variant, seed: number) {
    super(m, n, v, seed);
    const C = (this.cfg = setup(seed));
    this.state = C.state;
    this.G = m.level.b.doors.filter((q) => q.locked === 'gate').map((q) => q.id);
    const num = (k: string): number => Number(k.slice(-1)),
      plate = (id: string, dev: string, text: string[], up: number, w: number, h: number): void => {
        const d = this.dev(dev);
        this.parts.push({
          id,
          kind: 'plate',
          x: d.x - Math.sin(d.yaw) * 0.06,
          y: d.y + up,
          z: d.z - Math.cos(d.yaw) * 0.06,
          yaw: d.yaw,
          v: 0,
          on: true,
          w,
          h,
          text,
        });
      },
      slip = (de: string, en: string, ru: string, noise: number, sfx: string): Slip => {
        return { text: L3(de, en, ru), noise, sfx };
      };
    JETS.forEach((q, i) =>
      this.parts.push({ id: 'jet' + i, kind: 'jet', x: q.x, y: (i === 2 ? -3.5 : 0) + 1.1, z: q.z, yaw: q.yaw, v: 0, on: true, w: q.L }),
    );
    for (let i = 0; i < 3; i++) {
      plate('spind' + i, 'spind' + i, ['', '^' + C.badges[i]], 0.42, 0.3, 0.34);
      plate('werk' + i, 'werk' + i, ['КЛЮЧ', C.sizes[i]], 0.4, 0.36, 0.34);
      plate('akte' + i, 'akte' + i, ['АВГУСТ', C.files[i]], 0.44, 0.42, 0.42);
    }
    for (let i = 0; i < 2; i++) {
      const d = this.dev('ventil' + i);
      this.parts.push({ id: 'vent' + i, kind: 'wheel', x: d.x, y: d.y, z: d.z, yaw: d.yaw, v: 0, on: true, w: 0.5 });
      plate('stand' + i, 'ventil' + i, ['ПАР', 'I'], 0.62, 0.4, 0.42);
    }
    const su = this.dev('schutt');
    for (const [i, x, y, z, r, w, h, d] of [
      [0, -0.5, 0, -0.7, 0.2, 1, 0.9, 0.7],
      [1, 0.45, 0, -0.75, -0.3, 0.9, 1.1, 0.7],
      [2, -0.2, 0.95, -0.75, 0.6, 0.8, 0.7, 0.6],
      [3, 0.1, 0, -0.2, 1.1, 0.7, 0.5, 0.5],
    ])
      this.parts.push({
        id: 'schutt' + i,
        kind: 'crate',
        x: su.x + Math.cos(su.yaw) * x + Math.sin(su.yaw) * z,
        y: su.y - 1 + y,
        z: su.z - Math.sin(su.yaw) * x + Math.cos(su.yaw) * z,
        yaw: su.yaw + r,
        v: 0,
        on: true,
        w,
        h,
        d,
        tint: [0.34, 0.27, 0.19],
      });
    const sch = this.dev('schalter');
    this.parts.push({ id: 'schalter', kind: 'lever', x: sch.x, y: sch.y - 0.1, z: sch.z, yaw: sch.yaw, v: 0, on: true, h: 1.5 });
    this.S = [
      {
        id: 'kontakt',
        stage: 0,
        task: () =>
          L3(
            'Ausgabefenster der Teestube an der Straße: Der Mann dort war in der Nacht des Unfalls im Werk. Klopf ans Fenster.',
            'Serving hatch of the tea room on the street: the man there was in the works on the night of the accident. Knock on the hatch.',
            'Окно чайной на улице: тот человек был на заводе в ночь аварии. Постучи в окно.',
          ),
        use: () => ['kontakt'],
        say: L3('Ans Fenster klopfen', 'Knock on the hatch', 'Постучать в окно'),
        hold: 0.9,
        sfx: 'knock',
        done: () => this.m.say('GRO_01', 'civ', this.dev('kontakt')),
        beat: [
          [18, 9],
          [4, 9],
          [18, -20],
          [44, 9],
        ],
      },
      {
        id: 'spind',
        stage: 1,
        task: () =>
          L3(
            'Umkleide neben dem Werkstor: Im Spind mit der Marke vom Zettel (I) hängen Kittel und Werksausweis. Damit öffnet sich das Drehkreuz. Oder du steigst nördlich der Teestube über die Mauer.',
            'Changing room by the works gate: overalls and pass hang in the locker with the tag from the note (I). They open the turnstile. Or you climb the wall north of the tea room.',
            'Раздевалка у проходной: в шкафчике со знаком из записки (I) висят роба и пропуск. С ними откроется турникет. Или лезь через стену к северу от чайной.',
          ),
        use: () => ['spind0', 'spind1', 'spind2'],
        say: L3('Spind öffnen', 'Open the locker', 'Открыть шкафчик'),
        hold: 0.9,
        sfx: 'locker_open',
        wrong: (k) =>
          C.badges[num(k)] === C.badge
            ? null
            : slip(
                'Fremder Spind. Blechgeschirr fällt dir entgegen.',
                'Someone else’s locker. Tin dishes come tumbling out.',
                'Чужой шкафчик. Посыпалась посуда.',
                14,
                'dishes_1',
              ),
        done: () => this.sfx('mantle_1', this.dev('spind1'), 0.8),
        beat: [
          [18, 9],
          [18, 30],
          [18, -20],
          [44, 10],
        ],
      },
      {
        id: 'buch',
        stage: 2,
        task: () =>
          L3(
            'Schlosserei im Südosten des Werks: Lies im Schichtbuch, was am 21. August geschah und welcher Schlüssel zur Wartungsluke passt.',
            'Fitters’ shop in the south-east of the works: read in the shift log what happened on 21 August and which spanner fits the maintenance hatch.',
            'Слесарный цех на юго-востоке завода: прочти в сменном журнале, что было 21 августа и какой ключ подходит к люку.',
          ),
        use: () => ['buch'],
        say: L3('Schichtbuch lesen', 'Read the shift log', 'Прочесть журнал'),
        hold: 1.3,
        sfx: 'page_0',
        beat: [
          [-6, 9],
          [18, -6],
          [36, 12],
          [-26, -6],
        ],
      },
      {
        id: 'werkzeug',
        stage: 3,
        task: () =>
          L3(
            'Kompressorhalle: Nimm den Schlüssel in der Weite aus dem Schichtbuch (I) vom Werkzeugbrett.',
            'Compressor hall: take the spanner in the size from the shift log (I) off the tool board.',
            'Компрессорная: возьми с щита ключ того размера, что в журнале (I).',
          ),
        use: () => ['werk0', 'werk1', 'werk2'],
        say: (k) => L3(`Schlüssel ${C.sizes[num(k)]} nehmen`, `Take spanner ${C.sizes[num(k)]}`, `Взять ключ на ${C.sizes[num(k)]}`),
        hold: 0.6,
        sfx: 'keys',
        wrong: (k) =>
          C.sizes[num(k)] === C.size
            ? null
            : slip(
                'Falsche Weite. Beim Zurückhängen fällt er auf den Stahlboden.',
                'Wrong size. It drops on the steel floor as you hang it back.',
                'Не тот размер. Вешая обратно, ты уронил его на железный пол.',
                17,
                'far_clank_0',
              ),
        beat: [
          [-4, -2],
          [14, -14],
          [-22, -12],
          [18, 9],
        ],
      },
      {
        id: 'luke',
        stage: 4,
        task: () =>
          L3(
            'Öffne den Wartungstunnel unter der Rohrbrücke. Dampf darin? Stell am Ventilstand in der Kompressorhalle um. Bei Kreis II steht dafür die Zaunlücke im Westen von Block drei offen.',
            'Open the maintenance tunnel beneath the pipe rack. Steam inside? Switch over at the valve stand in the compressor hall. On circuit II the fence gap west of unit three is clear instead.',
            'Открой тоннель под эстакадой. Там пар? Переключи вентиль в компрессорной. Когда пар в контуре II, свободен пролом в ограде к западу от третьего блока.',
          ),
        use: () => ['luke'],
        say: L3('Riegel mit dem Schlüssel lösen', 'Undo the bolts with the spanner', 'Отвернуть болты ключом'),
        hold: 1.6,
        sfx: 'valve_turn',
        next: () => this.inward(),
        beat: [
          [42, 12],
          [24, -4],
          [30, 10],
          [18, -20],
        ],
      },
      {
        id: 'strom',
        stage: 5,
        task: () =>
          L3(
            'Block drei: Leg im ausgebrannten Schaltraum den Hebel um, dann hat das Archiv wieder Strom. Das meldet jemand.',
            'Unit three: throw the lever in the burnt-out switch room and the archive has power again. Someone will report it.',
            'Третий блок: поверни рубильник в сгоревшей щитовой — в архиве будет свет. Кто-нибудь об этом доложит.',
          ),
        use: () => ['schalter'],
        say: L3('Hebel umlegen', 'Throw the lever', 'Повернуть рубильник'),
        hold: 1.5,
        sfx: 'relay',
        gain: 1.2,
        next: () => (this.inside(this.m.player.x, this.m.player.z) ? { device: this.dev('schalter').id } : this.inward()),
        done: () => {
          this.part('schalter').v = 1;
          const d = this.dev('schalter');
          this.m.noise(d.x, 0, d.z, 20);
          this.summon(d.x, d.z);
        },
        beat: [
          [34, -20],
          [44, -18],
          [22, -28],
          [36, 10],
        ],
      },
      {
        id: 'akte',
        stage: 6,
        task: () =>
          L3(
            'Archiv im Südwesten: Jetzt brennt Licht. Nimm die Akte der Unfallnacht aus dem richtigen Schrank (Datum im Schichtbuch, I).',
            'Archive in the south-west: the light is on now. Take the file for the night of the accident from the right cabinet (date in the shift log, I).',
            'Архив на юго-западе: свет есть. Возьми дело той ночи из нужного шкафа (дата в журнале, I).',
          ),
        use: () => ['akte0', 'akte1', 'akte2'],
        say: (k) => L3(`Schrank „August ${C.files[num(k)]}“`, `Cabinet “August ${C.files[num(k)]}”`, `Шкаф «${C.files[num(k)]} августа»`),
        hold: 1.2,
        sfx: 'drawer_1',
        wrong: (k) =>
          C.files[num(k)] === '21'
            ? null
            : slip(
                'Falscher Tag. Der Schrank kippt gegen die Wand.',
                'Wrong day. The cabinet tips against the wall.',
                'Не тот день. Шкаф ударился о стену.',
                15,
                'drawer_0',
              ),
        done: () => this.summon(this.dev('akte1').x, this.dev('akte1').z),
        next: () => this.reach('akte' + C.files.indexOf('21')),
        beat: [
          [-10, 18],
          [-22, 14],
          [4, 20],
          [18, 30],
        ],
      },
      {
        id: 'schutt',
        stage: 7,
        task: () =>
          L3(
            'Die Hintertür des Archivs ist verrammelt. Räum den Schutt weg: Dahinter liegt der Südhof, und von dort geht es hinaus.',
            'The back door of the archive is barricaded. Clear the rubble: the south yard lies behind it, and from there the way out.',
            'Задняя дверь архива завалена. Разбери завал: за ней южный двор, а оттуда — выход.',
          ),
        use: () => ['schutt'],
        say: L3('Schutt wegräumen', 'Clear the rubble', 'Разобрать завал'),
        hold: 2.6,
        sfx: 'scrape',
        gain: 1,
        done: () => {
          const d = this.dev('schutt');
          this.m.noise(d.x, 0, d.z, 13);
        },
        beat: [
          [-10, 20],
          [14, 30],
          [18, 42],
          [-28, 20],
        ],
      },
      {
        id: 'abgabe',
        stage: 7,
        task: () =>
          L3(
            'Wäscherei im Südhof: Schieb die Akte durch die Klappe. Die Frau dahinter bringt sie aus der Stadt.',
            'Laundry in the south yard: push the file through the hatch. The woman behind it will get it out of town.',
            'Прачечная в южном дворе: просунь дело в окошко. Женщина вывезет его из города.',
          ),
        use: () => ['abgabe'],
        say: L3('Akte durchschieben', 'Push the file through', 'Просунуть дело'),
        hold: 1,
        sfx: 'paper_wrap',
        done: () => this.m.say('GRO_02', 'civ', this.dev('abgabe')),
        beat: [
          [10, 42],
          [-20, 42],
          [18, 20],
          [-6, 9],
        ],
      },
      {
        id: 'weg',
        stage: 8,
        task: () =>
          L3(
            'Entscheide dich: Fahrkarte für den Arbeiterbus stempeln (Tor im Südwesten) oder die Handbremse am Güterzug lösen (Tor im Norden).',
            'Choose: stamp a ticket for the workers’ bus (gate in the south-west) or release the handbrake on the goods train (gate in the north).',
            'Выбирай: пробить билет на вахтовый автобус (ворота на юго-западе) или снять ручной тормоз товарного (ворота на севере).',
          ),
        use: () => ['stempel', 'bremse'],
        say: (k) =>
          k === 'stempel'
            ? L3('Fahrkarte stempeln', 'Stamp the ticket', 'Пробить билет')
            : L3('Handbremse lösen', 'Release the handbrake', 'Снять ручной тормоз'),
        hold: (k) => (k === 'stempel' ? 1 : 2),
        sfx: (k) => (k === 'stempel' ? 'clock_punch' : 'valve_turn'),
        done: (k) => {
          this.way = k === 'stempel' ? 1 : 0;
          const d = this.dev(k);
          this.m.noise(d.x, 0, d.z, k === 'stempel' ? 9 : 12);
          this.summon(d.x, d.z);
        },
        next: () => this.reach((m.seed >> 1) % 2 ? 'stempel' : 'bremse'),
        beat: [
          [6, -40],
          [-24, 42],
          [18, 4],
          [-6, 9],
        ],
      },
    ];
    this.homeBeat = [
      [18, 9],
      [6, -40],
      [-20, 42],
      [-22, 9],
    ];
    this.notes = {
      kontakt: (quiet) =>
        this.note(
          {
            id: 'zettel',
            kind: 'note',
            title: L3('Zettel aus der Teestube', 'Note from the tea room', 'Записка из чайной'),
            rows: [' БЛОК 3', '>21 АВГУСТА', ' ШКАФЧИК', '^' + C.badge],
            note: L3(
              'In der Umkleide hängt alles, was du brauchst. Sein Name steht noch am Spind, er selbst nirgends mehr.',
              'Everything you need hangs in the changing room. His name is still on the locker, and nowhere else.',
              'В раздевалке висит всё, что нужно. Его имя осталось на шкафчике. Больше нигде.',
            ),
          },
          quiet,
        ),
      buch: (quiet) =>
        this.note(
          {
            id: 'buch',
            kind: 'form',
            title: L3('Schichtbuch, Block drei', 'Shift log, unit three', 'Сменный журнал, блок три'),
            rows: [' 21 АВГУСТА · НОЧЬ', ' ПОСТРАДАВШИХ НЕТ', ' ЛЮК: КЛЮЧ НА', '#' + C.size],
            note: L3(
              'Die Seite vom 21. ist herausgerissen. Auf der nächsten hat sich die Schrift durchgedrückt: neun Namen.',
              'The page for the 21st is torn out. The writing has pressed through to the next one: nine names.',
              'Лист за 21-е вырван. На следующем остались вмятины букв: девять фамилий.',
            ),
          },
          quiet,
        ),
      akte: (quiet) =>
        this.note(
          {
            id: 'akte',
            kind: 'cargo',
            title: L3('Akte 21/VIII', 'File 21/VIII', 'Дело 21/VIII'),
            rows: [' БЛОК 3', '#9', ' СПИСАНО'],
            note: L3(
              'Neun Arbeiter, „abgeschrieben“ wie Material. Unter der Liste steht mit Bleistift ein zehnter Name. Deiner.',
              'Nine workers “written off” like stock. Below the list, in pencil, a tenth name. Yours.',
              'Девять рабочих «списаны», как материал. Под списком карандашом — десятое имя. Твоё.',
            ),
          },
          quiet,
        ),
    };
    this.sides = [
      {
        name: /^ventil[01]$/,
        say: (): Prompt => ({
          text:
            this.state === 1
              ? L3('Dampf auf Kreis II umstellen', 'Switch steam to circuit II', 'Перевести пар на контур II')
              : this.state === 2
                ? L3(
                    'Not-Aus: Dampf und Kompressor abstellen',
                    'Emergency stop: shut off steam and compressor',
                    'Аварийный стоп: пар и компрессор',
                  )
                : L3('Anlage wieder anfahren (Kreis I)', 'Restart the plant (circuit I)', 'Запустить установку (контур I)'),
          ok: true,
        }),
        hold: 1.2,
        act: (d: DeviceDef) => {
          this.state = ((this.state + 1) % 3) as 0 | 1 | 2;
          this.flips++;
          this.sfx('valve_turn', d, 1, 'steamTurn');
          this.sfx('steam_burst', d, 0.7);
          this.cool[d.id] = 3;
          for (const i of [0, 1]) this.cool[this.dev('ventil' + i).id] = 3;
          this.sync();
          this.learn();
          this.tell(
            this.state === 1
              ? L3(
                  'Kreis I: Der Tunnel ist frei, an der Zaunlücke bläst Dampf.',
                  'Circuit I: the tunnel is clear, steam blows at the fence gap.',
                  'Контур I: тоннель свободен, у пролома бьёт пар.',
                )
              : this.state === 2
                ? L3(
                    'Kreis II: Die Zaunlücke ist frei, im Tunnel steht Dampf.',
                    'Circuit II: the fence gap is clear, the tunnel is full of steam.',
                    'Контур II: пролом свободен, в тоннеле пар.',
                  )
                : L3(
                    'Stillstand. Alle Wege frei, aber jetzt hört man dich.',
                    'Shutdown. Every way is clear, but now you can be heard.',
                    'Остановка. Все пути свободны, но теперь тебя слышно.',
                  ),
            5,
          );
          return true;
        },
      },
    ];
    this.sync();
  }
  /** Zaehlt als Block drei: hinter dem Zaun */
  private inside(x: number, z: number): boolean {
    return x > 28 && z < -13.6;
  }
  private blows(i: number): boolean {
    return JETS[i].on === this.state;
  }
  /** Sperren und Strahlen auf den Betriebszustand bringen */
  private sync(): void {
    for (let i = 0; i < JETS.length; i++) {
      this.part('jet' + i).v = this.blows(i) ? 1 : 0;
      this.m.gate(this.G[1 + i], !this.blows(i));
    }
    for (const i of [0, 1]) {
      this.part('vent' + i).v = this.state / 2;
      this.part('stand' + i).text = ['ПАР', this.state === 1 ? 'I' : this.state === 2 ? 'II' : '0'];
    }
  }
  /** Testspieler: erst den Weg freischalten, dann gehen */
  private inward(): Next {
    const p = this.m.player;
    if (this.inside(p.x, p.z)) return { device: this.dev('schalter').id };
    if (this.now?.id === 'strom' && this.state === 2 && !this.gap) return { device: this.dev('ventil0').id };
    return { device: this.dev(this.now?.id === 'luke' ? 'luke' : 'schalter').id };
  }
  /** Testspieler: aus Block drei heraus geht es nur, wo gerade kein Dampf steht */
  private reach(k: string): Next {
    const p = this.m.player;
    if (this.inside(p.x, p.z) && this.state === 2 && !this.past('luke')) return { device: this.dev('ventil1').id };
    return { device: this.dev(k).id };
  }
  /** Jemand ruft an: Nach kurzer Zeit kommt eine Milizstreife dazu, sucht dort und geht wieder */
  private summon(x: number, z: number): void {
    this.site = { x, z };
    if (this.called <= 0 && this.wait < 0) this.wait = WORKS.lag;
    else this.called = Math.max(this.called, WORKS.call * 0.6);
  }
  private patrol(dt: number): void {
    const E = this.m.foes[1] as Militia | undefined,
      p = this.m.player;
    if (!E) return;
    if (this.wait > 0) {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.wait = -1;
        const Q = this.m.level.b.patrol
          .filter((q) => Math.hypot(q.x - p.x, q.z - p.z) > 30)
          .sort((a, b) => Math.hypot(a.x - this.site.x, a.z - this.site.z) - Math.hypot(b.x - this.site.x, b.z - this.site.z));
        if (Q.length) {
          this.called = WORKS.call;
          this.calls++;
          E.grace = 0;
          E.duty(Q[0]);
          E.tell('radio', this.site.x, 0, this.site.z);
          this.sfx('brake_air', { x: -40, y: 1, z: 8 }, 1.3, 'radio');
          this.tell(
            L3(
              'Der Werkschutz hat telefoniert. Eine Milizstreife kommt dazu.',
              'The works guard has telephoned. A militia patrol is coming too.',
              'Охрана позвонила. Сюда идёт ещё и милиция.',
            ),
            4.5,
          );
        }
      }
    }
    if (this.called > 0) this.called -= dt;
    else if (E.state !== 'DORMANT' && !E.dangerous && !(E.visible && E.dist(p) < 24)) E.standDown();
    // Nie beide zugleich auf den Fersen: Der hintere bricht ab und stellt sich an einen Engpass
    const A = this.m.foes[0];
    if (A.dangerous && E.dangerous && A.dist(p) < WORKS.apart && E.dist(p) < WORKS.apart) this.both += dt;
    else this.both = Math.max(0, this.both - dt * 2);
    if (this.both > 2.5) {
      this.both = 0;
      const far = A.dist(p) > E.dist(p) ? A : E,
        C = (this.n.cuts ?? []).filter((q) => Math.hypot(q.x - p.x, q.z - p.z) > 16),
        q = C.length ? C[Math.floor(this.r() * C.length)] : null;
      if (q) far.detour({ x: q.x, y: q.y ?? 0, z: q.z }, p);
    }
  }
  update(dt: number): void {
    super.update(dt);
    const p = this.m.player,
      u = (this.t + 12) % WORKS.period,
      loud = this.state !== 0 && u < WORKS.loud;
    if (loud && !this.loud) this.sfx('works_bell', { x: -4, y: 3, z: -14 }, 0.5, 'compressor');
    this.loud = loud;
    for (let i = 0; i < JETS.length; i++) {
      const q = JETS[i];
      if (this.blows(i) && Math.hypot(q.x - p.x, q.z - p.z) < 9) this.learn();
    }
    for (const i of [0, 1]) this.part('vent' + i).v += (this.state / 2 - this.part('vent' + i).v) * Math.min(1, dt * 3);
    this.patrol(dt);
    // Umwege, die zaehlen: Mauer im Sueden, Zaunluecke statt Tunnel
    const inWorks = p.x > -32 && p.z > -46 && p.z < 33 && p.x < 64;
    if (this.now?.id === 'spind' && inWorks && p.zone === 0) {
      this.climbed = true;
      this.tell(
        L3(
          'Du bist über die Mauer. Das Drehkreuz kann warten.',
          'You are over the wall. The turnstile can wait.',
          'Ты перелез через стену. Турникет подождёт.',
        ),
        4,
      );
      this.advance();
    }
    if (this.now?.id === 'schutt' && p.z > 36.8 && p.x > -32 && p.x < 19 && p.z < 46) {
      this.over = true;
      this.tell(
        L3(
          'Über die Mauer in den Südhof. Der Schutt bleibt liegen.',
          'Over the wall into the south yard. The rubble stays put.',
          'Через стену в южный двор. Завал пусть лежит.',
        ),
        4,
      );
      this.advance();
    }
    if ((this.now?.id === 'luke' || this.now?.id === 'werkzeug') && this.inside(p.x, p.z) && p.y > -1) {
      this.gap = true;
      this.tell(
        L3(
          'Durch die Zaunlücke. Den Tunnel brauchst du nicht mehr.',
          'Through the fence gap. You no longer need the tunnel.',
          'Через пролом. Тоннель уже не нужен.',
        ),
        4,
      );
      for (let n = this.at('strom') - this.phase; n > 0; n--) this.advance();
    }
  }
  protected entered(): void {
    this.m.gate(this.G[0], this.past('spind') && !this.climbed);
    this.m.gate(this.G[5], this.past('schutt') && !this.over);
    for (let i = 0; i < 4; i++) this.part('schutt' + i).on = !this.past('schutt') || this.over;
    this.m.gate(this.G[6], this.past('luke') && !this.gap);
  }
  shut(door: number): boolean {
    const i = this.G.indexOf(door);
    if (i < 0) return false;
    if (i === 0) return !this.past('spind') || this.climbed;
    if (i === 5) return !this.past('schutt') || this.over;
    if (i === 6) return !this.past('luke') || this.gap;
    return this.blows(i - 1);
  }
  noise(): number {
    return this.state === 0 ? 1.25 : this.loud ? 0.35 : 1;
  }
  veil(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
    if (Math.min(ay, by) > 3) return false;
    const dx = bx - ax,
      dz = bz - az,
      L = dx * dx + dz * dz || 1;
    for (let i = 0; i < JETS.length; i++) {
      if (!this.blows(i)) continue;
      const q = JETS[i],
        // Mitte der Wolke
        cx = q.x + (Math.sin(q.yaw) * q.L) / 2,
        cz = q.z + (Math.cos(q.yaw) * q.L) / 2,
        u = Math.max(0, Math.min(1, ((cx - ax) * dx + (cz - az) * dz) / L));
      if (u > 0.02 && u < 0.98 && Math.hypot(ax + dx * u - cx, az + dz * u - cz) < 1.7) return true;
    }
    return false;
  }
  lamp(_k: number, group: string, v: number): number {
    if (group === 'arch') return this.past('strom') ? v : 0;
    if (group === 'werk') return this.state === 0 ? 0 : v;
    if (group === 'flare')
      return v * (0.84 + Math.sin(this.m.time * 9.1) * 0.07 + Math.sin(this.m.time * 23.7) * 0.06 + Math.sin(this.m.time * 2.3) * 0.05);
    return v;
  }
  get marks(): Mark[] {
    return super.marks;
  }
  sign(): RuleSign | null {
    const p = this.m.player,
      u = (this.t + 12) % WORKS.period;
    if (this.state === 0) return { key: 'rule.still', v: 1, good: false };
    for (let i = 0; i < JETS.length; i++)
      if (this.blows(i) && Math.hypot(JETS[i].x - p.x, JETS[i].z - p.z) < 7) return { key: 'rule.steamWall', v: 1, good: true };
    return this.loud ? { key: 'rule.loud', v: 1 - u / WORKS.loud, good: true } : null;
  }
  fact(name: string): boolean {
    return name === 'loud' ? this.loud : name === 'steam' && this.state !== 0;
  }
  get motor() {
    return this.loud ? { id: 'loop_crane' as const, x: -4, y: 2, z: -14 } : null;
  }
  get exitLine() {
    return this.way
      ? L3(
          'Die Karte ist gestempelt. Zum Bus im Südwesten!',
          'The ticket is stamped. To the bus in the south-west!',
          'Билет пробит. К автобусу на юго-запад!',
        )
      : L3(
          'Die Bremse ist los. Zum Güterzug im Norden!',
          'The brake is off. To the goods train in the north!',
          'Тормоз снят. К товарному на севере!',
        );
  }
  get outro() {
    return this.way
      ? L3(
          'Im Bus schliefen alle. Ihre Gesichter waren schwarz vom Ruß, und keiner von ihnen atmete.',
          'Everyone on the bus was asleep. Their faces were black with soot, and not one of them was breathing.',
          'В автобусе все спали. Лица чёрные от сажи, и ни один не дышал.',
        )
      : L3(
          'Hinter dem Zug blieb die Fackel lange zu sehen. Davor standen neun Schatten. Dann zehn.',
          'The flare stayed in sight behind the train for a long time. Nine shadows stood before it. Then ten.',
          'Факел ещё долго был виден за поездом. Перед ним стояли девять теней. Потом десять.',
        );
  }
  result() {
    if (!this.calls) return L3('Keine zweite Streife gerufen', 'No second patrol called', 'Второй патруль не вызван');
    return L3(
      `Streifen gerufen: ${this.calls}, umgestellt: ${this.flips}${this.gap ? ', durch die Zaunlücke' : ''}${this.climbed ? ', über die Mauer' : ''}`,
      `Patrols called: ${this.calls}, switched: ${this.flips}${this.gap ? ', through the fence gap' : ''}${this.climbed ? ', over the wall' : ''}`,
      `Вызовов: ${this.calls}, переключений: ${this.flips}${this.gap ? ', через пролом' : ''}${this.climbed ? ', через стену' : ''}`,
    );
  }
  protected own(): Record<string, number> {
    return {
      over: this.over ? 1 : 0,
      st: this.state,
      calls: this.calls,
      flips: this.flips,
      gap: this.gap ? 1 : 0,
      climb: this.climbed ? 1 : 0,
    };
  }
  protected take(v: Record<string, number>): void {
    if (v.st === 0 || v.st === 1 || v.st === 2) this.state = v.st;
    this.calls = v.calls ?? 0;
    this.flips = v.flips ?? 0;
    this.gap = !!v.gap;
    this.climbed = !!v.climb;
    this.over = !!v.over;
    if (this.past('strom')) this.part('schalter').v = 1;
    this.sync();
  }
}
