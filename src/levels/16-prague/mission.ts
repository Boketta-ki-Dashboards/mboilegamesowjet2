import { rng } from '../../engine/math';
import { L3, type Mark, type MissionHost, type Next, type Prompt } from '../../gameplay/mission';
import type { NightDef, Variant } from '../../gameplay/night';
import type { RuleSign } from '../../gameplay/rules';
import { StationMission, type Station } from '../../gameplay/stations';
import { LineTram } from '../../gameplay/tramline';
import { SHAPES, type Shape } from '../../ui/shapes';
import type { DeviceDef } from '../../world/builder';

/** Gleise der Uferstrasse und die beiden Haltestellen: Wagenmitte beim Halt */
export const LINE = { z: [9.7, 6.5] as [number, number], x: [-76, 74] as [number, number], stops: [-20, 24], dwell: 15, away: 9, top: 7 };
export interface Setup {
  /** Hauszeichen des Briefkastens und des Schluesselverstecks */ box: Shape;
  key: Shape;
  boxes: Shape[];
  hides: Shape[];
  /** Linie und Abfahrt auf den beiden Aushaengen */ line: string;
  time: string;
  /** Gleis des letzten Wagens, 1 bis 3 */ track: 1 | 2 | 3;
}
export function setup(seed: number): Setup {
  const r = rng((seed ^ 0x16b0a7) >>> 0),
    mix = <T>(v: readonly T[]): T[] => {
      const q = [...v];
      for (let i = q.length - 1; i > 0; i--) {
        const j = Math.min(i, Math.floor(r() * (i + 1)));
        [q[i], q[j]] = [q[j], q[i]];
      }
      return q;
    },
    boxes = mix(SHAPES).slice(0, 3),
    hides = mix(SHAPES).slice(0, 3);
  return {
    boxes,
    hides,
    box: boxes[Math.floor(r() * 3)],
    key: hides[Math.floor(r() * 3)],
    line: mix(['9', '12', '22'])[0],
    time: mix(['0.37', '0.44', '0.52'])[0],
    track: (1 + Math.floor(r() * 3)) as 1 | 2 | 3,
  };
}
/**
 * 16 Prag: Die letzte Strassenbahn. Ein Bote traegt Nachrichten zwischen Leuten, die einander nie sehen. Die Bahn faehrt wirklich:
 * Wo sie ist, sieht niemand ueber die Strasse, und ihr Laerm verschluckt Schritte.
 */
export class Prague extends StationMission {
  readonly cfg: Setup;
  readonly tram: LineTram;
  private broke = false;
  private crossed = 0;
  private was = 0;
  private trafika = false;
  protected readonly S: Station[];
  constructor(m: MissionHost, n: NightDef, v: Variant, seed: number) {
    super(m, n, v, seed);
    const C = (this.cfg = setup(seed));
    this.tram = new LineTram(LINE, 3 + (seed % 7));
    this.parts.push({
      id: 'tram',
      kind: 'tram',
      x: this.tram.x,
      y: 0,
      z: this.tram.z,
      yaw: 0,
      v: 0,
      on: false,
      tint: [0.33, 0.045, 0.03],
      text: [C.line],
    });
    const sign = (id: string, dev: string, text: string[], up: number, w = 0.34, h = 0.4): void => {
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
    };
    C.boxes.forEach((q, i) => sign('haus' + i, 'schranka' + i, ['', '^' + q], 0.42));
    C.hides.forEach((q, i) => sign('versteck' + i, 'klic' + i, ['', '^' + q], 0.5, 0.42, 0.46));
    sign('rad0', 'rad0', ['LINKA', C.line], 0.1, 0.62, 0.8);
    sign('rad1', 'rad1', ['POSLEDNÍ VŮZ', C.time], 0.1, 0.62, 0.8);
    sign('tabule', 'tabule', ['POSLEDNÍ VŮZ · KOLEJ', String(C.track)], 0.15, 0.9, 0.8);
    for (let i = 0; i < 3; i++) {
      const d = this.dev('vyh' + i);
      this.parts.push({ id: 'vyh' + i, kind: 'lever', x: d.x, y: d.y - 0.1, z: d.z, yaw: d.yaw, v: 0, on: true, h: 1.6 });
    }
    const p = this.dev('balik');
    this.parts.push({ id: 'balik', kind: 'parcel', x: p.x, y: p.y - 0.05, z: p.z, yaw: 0.3, v: 0, on: true, w: 0.3, h: 0.16, d: 0.22 });
    this.S = [
      {
        id: 'kontakt',
        stage: 0,
        task: () =>
          L3(
            'Hof hinter dem Pfandhaus im Nordwesten: Klopf an die Kellertür. Jemand wartet, aber er wird sich nicht zeigen.',
            'Yard behind the pawnshop in the north-west: knock on the cellar door. Someone is waiting, but will not show himself.',
            'Двор за ломбардом на северо-западе: постучи в подвальную дверь. Там ждут, но не покажутся.',
          ),
        use: () => ['kontakt'],
        say: L3('Dreimal klopfen', 'Knock three times', 'Постучать три раза'),
        hold: 0.9,
        sfx: 'knock',
        done: () => this.m.say('PRA_01', 'civ', this.dev('kontakt')),
        beat: [
          [-30, 8],
          [-4, -6],
          [-34, -25],
          [-10, 42],
        ],
      },
      {
        id: 'dopis',
        stage: 1,
        task: () =>
          L3(
            'Concierge-Haus an der Uferstraße: Die Nachricht liegt im Briefkasten mit dem Hauszeichen aus deiner Tasche (I).',
            'Concierge lodge on the embankment street: the message is in the letterbox with the house sign in your pocket (I).',
            'Дом привратника на набережной улице: записка в ящике со знаком из твоего кармана (I).',
          ),
        use: () => ['schranka0', 'schranka1', 'schranka2'],
        say: L3('Briefkasten öffnen', 'Open the letterbox', 'Открыть почтовый ящик'),
        hold: 0.8,
        sfx: 'page_1',
        wrong: (k) =>
          C.boxes[Number(k.slice(-1))] === C.box
            ? null
            : {
                text: L3(
                  'Falsches Hauszeichen. Der Deckel fällt scheppernd zu, das hört das ganze Treppenhaus.',
                  'Wrong house sign. The lid clatters shut and the whole stairwell hears it.',
                  'Не тот знак. Крышка с грохотом захлопнулась, слышал весь подъезд.',
                ),
                noise: 13,
              },
        beat: [
          [-21, 12],
          [4, 8],
          [-21, 30],
          [-44, 4],
        ],
      },
      {
        id: 'plan',
        stage: 2,
        all: true,
        task: () =>
          L3(
            'Vergleiche beide Aushänge: Linie an der Haltestelle West, letzte Abfahrt an der Haltestelle Ost.',
            'Compare both notices: the line at the western stop, the last departure at the eastern stop.',
            'Сверь оба расписания: маршрут на западной остановке, последний рейс на восточной.',
          ),
        use: () => ['rad0', 'rad1'],
        say: L3('Aushang lesen', 'Read the notice', 'Прочесть расписание'),
        hold: 0.7,
        sfx: 'page_0',
        beat: [
          [-24, 4],
          [20, 12],
          [0, 8],
          [34, -4],
        ],
      },
      {
        id: 'klic',
        stage: 3,
        task: () =>
          L3(
            'Der Schlüssel zur Werkstatt liegt unter einem Hauszeichen versteckt. Drei Verstecke: Osthof, Uferhof, Oberstadt. Oder du steigst durch das Werkstattfenster.',
            'The workshop key is hidden beneath a house sign. Three hiding places: east yard, riverside yard, upper town. Or you climb through the workshop window.',
            'Ключ от мастерской спрятан под знаком. Три тайника: восточный двор, двор у реки, верхний город. Или лезь в окно мастерской.',
          ),
        use: () => ['klic0', 'klic1', 'klic2'],
        say: L3('Hinter den Stein greifen', 'Reach behind the stone', 'Пошарить за камнем'),
        hold: 1,
        sfx: 'keys',
        wrong: (k) =>
          C.hides[Number(k.slice(-1))] === C.key
            ? null
            : {
                text: L3(
                  'Nur Scherben. Sie klirren auf das Pflaster.',
                  'Only shards. They tinkle on the cobbles.',
                  'Одни осколки. Они звякнули о мостовую.',
                ),
                noise: 12,
                sfx: 'dishes_1',
              },
        beat: [
          [18, -14],
          [26, 30],
          [-18, -27],
          [0, 8],
        ],
      },
      {
        id: 'dilna',
        stage: 4,
        task: () =>
          L3(
            'Werkstatt im Mittelhof: Nimm das Päckchen von der Werkbank und das Stelleisen daneben.',
            'Workshop in the middle yard: take the parcel from the bench and the points iron next to it.',
            'Мастерская в среднем дворе: возьми свёрток с верстака и ломик для стрелки.',
          ),
        use: () => ['balik'],
        say: L3('Päckchen und Stelleisen nehmen', 'Take parcel and points iron', 'Взять свёрток и ломик'),
        sfx: 'paper_wrap',
        done: () => void (this.part('balik').on = false),
        beat: [
          [-10, -8],
          [0, 4],
          [14, -14],
          [-36, -14],
        ],
      },
      {
        id: 'predani',
        stage: 5,
        task: () =>
          L3(
            'Übergabe: Steht die Bahn an der Haltestelle, reich das Päckchen durch die vordere Tür. Die Trafik nimmt es auch, aber der Mann darin redet.',
            'Handover: when the tram stands at the stop, pass the parcel through the front door. The tobacconist takes it too, but he talks.',
            'Передача: когда трамвай стоит, подай свёрток в переднюю дверь. Возьмёт и табачник, но он болтлив.',
          ),
        use: () => ['dvere0', 'dvere1', 'trafika'],
        marks: () => ['dvere0', 'dvere1'],
        say: (k) =>
          k === 'trafika'
            ? L3('Dem Trafikanten geben (er redet)', 'Give it to the tobacconist (he talks)', 'Отдать табачнику (он болтлив)')
            : L3('Päckchen hineinreichen', 'Pass the parcel in', 'Передать свёрток'),
        hold: 0.6,
        sfx: 'paper_wrap',
        block: (k) => (k === 'trafika' || this.stands(k) ? null : L3('Auf die Bahn warten', 'Wait for the tram', 'Ждать трамвай')),
        done: (k) => {
          this.trafika = k === 'trafika';
          if (this.trafika) {
            const d = this.dev('trafika');
            this.m.say('PRA_04', 'civ', d);
            this.m.enemy.tell('witness', d.x, 0, d.z);
          } else this.m.say('PRA_02', 'civ', this.dev(k));
        },
        next: () => this.board(),
        beat: [
          [-20, 12],
          [22, 4],
          [0, -4],
          [6, 30],
        ],
      },
      {
        id: 'vozovna',
        stage: 6,
        task: () =>
          L3(
            'Remise im Westen: Am Dienstbrett steht, von welchem Gleis der letzte Wagen fährt. Hinein durch die Tore oder die Hoftür im Osten.',
            'Depot in the west: the duty board says which track the last car leaves from. In through the gates or the yard door on the east side.',
            'Депо на западе: на доске указано, с какого пути идёт последний вагон. Вход через ворота или со двора.',
          ),
        use: () => ['tabule'],
        say: L3('Dienstbrett lesen', 'Read the duty board', 'Прочесть доску'),
        hold: 0.7,
        sfx: 'page_0',
        beat: [
          [-46, -2],
          [-56, 6],
          [-47, -14],
          [-30, 8],
        ],
      },
      {
        id: 'vyhybka',
        stage: 7,
        task: () =>
          L3(
            `Vor der Remise: Stell die Weiche für Gleis ${C.track}. Ein falscher Kasten schlägt Funken.`,
            `In front of the depot: set the points for track ${C.track}. The wrong box throws sparks.`,
            `Перед депо: переведи стрелку на путь ${C.track}. Не тот ящик искрит.`,
          ),
        use: () => ['vyh0', 'vyh1', 'vyh2'],
        say: (k) =>
          L3(
            `Weiche ${Number(k.slice(-1)) + 1} stellen`,
            `Set points ${Number(k.slice(-1)) + 1}`,
            `Перевести стрелку ${Number(k.slice(-1)) + 1}`,
          ),
        hold: 1.3,
        sfx: 'lever',
        gain: 1.1,
        wrong: (k) =>
          Number(k.slice(-1)) + 1 === C.track
            ? null
            : {
                text: L3(
                  'Falsches Gleis. Es kracht und blitzt blau.',
                  'Wrong track. A crack and a blue flash.',
                  'Не тот путь. Треск и синяя вспышка.',
                ),
                noise: 18,
                sfx: 'fuse',
              },
        done: (k) => void (this.part(k).v = 1),
        beat: [
          [-54, 0],
          [-44, 8],
          [-60, 42],
          [-20, 8],
        ],
      },
      {
        id: 'cesta',
        stage: 8,
        task: () =>
          L3(
            'Entscheide dich: Fahrstrom für den letzten Wagen einschalten (Ostschleife) oder die Kette am Tor zur Fähre lösen (Ufer im Westen).',
            'Choose: switch on the power for the last tram (eastern loop) or undo the chain at the ferry gate (western bank).',
            'Выбирай: включить ток для последнего вагона (восточное кольцо) или снять цепь с ворот к парому (берег на западе).',
          ),
        use: () => ['proud', 'retez'],
        say: (k) =>
          k === 'proud'
            ? L3('Fahrstrom einschalten', 'Switch on the traction power', 'Включить ток')
            : L3('Kette lösen', 'Undo the chain', 'Снять цепь'),
        hold: (k) => (k === 'proud' ? 1.4 : 2.2),
        sfx: (k) => (k === 'proud' ? 'relay' : 'chain'),
        done: (k) => {
          this.way = k === 'retez' ? 1 : 0;
          const d = this.dev(k);
          this.m.noise(d.x, 0, d.z, k === 'proud' ? 15 : 9);
        },
        next: () => ({ device: this.dev((m.seed >> 1) % 2 ? 'proud' : 'retez').id }),
        beat: [
          [30, 8],
          [-44, 44],
          [6, 8],
          [-20, 30],
        ],
      },
    ];
    this.homeBeat = [
      [0, 8],
      [-16, 42],
      [30, 8],
      [10, -14],
    ];
    this.notes = {
      kontakt: (quiet) =>
        this.note(
          {
            id: 'znak',
            kind: 'note',
            title: L3('Zettel durch den Türspalt', 'Note through the crack', 'Записка из щели'),
            rows: [' DOPIS', '^' + C.box],
            note: L3(
              'Der Briefkasten mit diesem Hauszeichen, im Haus des Concierge. Die Stimme sagte: Traue niemandem, der nach der Zeit fragt.',
              'The letterbox with this house sign, in the concierge’s lodge. The voice said: trust no one who asks the time.',
              'Ящик с этим знаком в доме привратника. Голос сказал: не верь тому, кто спрашивает время.',
            ),
          },
          quiet,
        ),
      dopis: (quiet) =>
        this.note(
          {
            id: 'dopis',
            kind: 'note',
            title: L3('Nachricht', 'Message', 'Записка'),
            rows: [' LINKA ?', ' ODJEZD ?', ' KLÍČ', '^' + C.key],
            note: L3(
              'Linie und letzte Abfahrt prüfen. Der Schlüssel zur Werkstatt liegt unter diesem Zeichen.',
              'Check line and last departure. The workshop key lies beneath this sign.',
              'Проверить маршрут и последний рейс. Ключ от мастерской под этим знаком.',
            ),
          },
          quiet,
        ),
      plan: (quiet) =>
        this.note(
          {
            id: 'plan',
            kind: 'line',
            title: L3('Die letzte Bahn', 'The last tram', 'Последний трамвай'),
            rows: [' LINKA', '#' + C.line, ' ODJEZD', '#' + C.time],
            note: L3(
              'Danach fährt nichts mehr. Jedenfalls nichts auf dem Plan.',
              'Nothing runs after that. Nothing on the timetable, anyway.',
              'После неё ничего не ходит. По крайней мере, по расписанию.',
            ),
          },
          quiet,
        ),
      vozovna: (quiet) =>
        this.note(
          {
            id: 'kolej',
            kind: 'form',
            title: L3('Dienstbrett', 'Duty board', 'Доска дежурств'),
            rows: [' POSLEDNÍ VŮZ', '>KOLEJ ' + C.track],
            note: L3(
              `Der letzte Wagen fährt von Gleis ${C.track}.`,
              `The last car leaves from track ${C.track}.`,
              `Последний вагон идёт с пути ${C.track}.`,
            ),
          },
          quiet,
        ),
    };
    // Ablenkung: Fahrradklingel im Osthof, Lampe der Plakatsaeule
    this.sides = [
      {
        name: /^zvonek$/,
        say: (): Prompt =>
          this.uses[this.dev('zvonek').id] < 2
            ? { text: L3('Hausglocke läuten (lockt an)', 'Ring the house bell (draws them)', 'Позвонить в колокол (привлечёт)'), ok: true }
            : { text: L3('Der Glockenzug ist gerissen', 'The bell pull has snapped', 'Шнур оборван'), ok: false },
        hold: 0.5,
        act: (d: DeviceDef) => {
          this.sfx('bell_far', d, 1.3, 'cabinBell');
          this.m.enemy.tell('alarm', d.x, 0, d.z + 1);
          this.cool[d.id] = 20;
          return true;
        },
      },
    ];
  }
  /** Steht die Bahn so, dass die vordere Tuer bei diesem Bedienpunkt ist? */
  private stands(k: string): boolean {
    const T = this.tram;
    return T.state === 'stand' && T.door > 0.5 && (k === 'dvere0' ? T.at === 0 && T.dir > 0 : T.at === 1 && T.dir < 0);
  }
  /** Testspieler: an der Haltestelle warten, die als Naechstes bedient wird */
  private board(): Next {
    const T = this.tram,
      east = T.state === 'away' ? T.dir > 0 : T.dir > 0 ? T.x < LINE.stops[0] + 1 : T.x < LINE.stops[1] - 1,
      d = this.dev(east ? 'dvere0' : 'dvere1');
    return { device: d.id };
  }
  get marks(): Mark[] {
    return super.marks;
  }
  get exitLine() {
    return this.way
      ? L3(
          'Die Kette ist ab. Zur Fähre am Westufer!',
          'The chain is off. To the ferry on the western bank!',
          'Цепь снята. К парому на западном берегу!',
        )
      : L3(
          'Der letzte Wagen hat Strom. Zur Ostschleife!',
          'The last tram has power. To the eastern loop!',
          'Последний вагон под током. К восточному кольцу!',
        );
  }
  get outro() {
    return this.way
      ? L3(
          'Der Kahn zog ohne Licht unter den Brücken durch. Auf jeder stand jemand und zählte.',
          'The barge slid under the bridges without lights. On each one someone stood counting.',
          'Баржа шла под мостами без огней. На каждом кто-то стоял и считал.',
        )
      : L3(
          'Im Wagen brannte Licht, aber der Fahrerstand war leer. Die Bahn hielt an jeder Haltestelle.',
          'The lights were on, but the driver’s cab was empty. The tram stopped at every stop.',
          'В вагоне горел свет, но кабина была пуста. Трамвай останавливался на каждой остановке.',
        );
  }
  get plate(): string | null {
    return 'VOZOVNA';
  }
  update(dt: number): void {
    super.update(dt);
    const { player: p, foes, friend, civ, hidden } = this.m,
      T = this.tram,
      e = T.update(dt, [p, friend, ...foes.filter((f) => f.visible), ...civ.list]);
    if (e === 'bell' || e === 'go') this.sfx('tram_bell', { x: T.x, y: 1.5, z: T.z }, e === 'bell' ? 1 : 0.7, 'tramBell');
    if (e === 'stop') this.sfx('door_fold', { x: T.step.x, y: 1.2, z: T.step.z }, 1);
    Object.assign(this.part('tram'), { x: T.x, z: T.z, yaw: T.h, v: T.door, on: T.seen });
    if (T.seen) {
      if (hidden < 0) T.push(p);
      for (const f of foes) if (f.visible) T.push(f, 0.3);
      T.push(friend, 0.3);
      for (const c of civ.list) T.push(c, 0.3);
      const near = T.dist(p.x, p.z);
      if (near < 11) this.learn();
      // Ueber die Strasse, waehrend der Wagen zwischen ihm und einem Beamten steht
      const side = p.z > 8 ? 1 : -1;
      if (
        this.was &&
        side !== this.was &&
        p.zone === 0 &&
        Math.abs(p.x) < 70 &&
        foes.some((f) => f.visible && f.dist(p) < 34 && T.between(f.x, f.z, p.x, p.z))
      )
        this.crossed++;
      this.was = side;
    } else this.was = p.z > 8 ? 1 : -1;
    // Alternative ohne Schluessel: Wer durchs Fenster in die Werkstatt kommt, braucht keinen mehr
    if (this.now?.id === 'klic') {
      const w = this.dev('balik');
      if (p.zone === w.zone) {
        this.broke = true;
        this.tell(
          L3(
            'Du bist ohne Schlüssel drin. Das Glas hat man gehört.',
            'You are in without the key. The glass was heard.',
            'Ты внутри без ключа. Стекло слышали.',
          ),
          4,
        );
        this.m.noise(p.x, p.y, p.z, 14);
        this.advance();
      }
    }
  }
  /** Die Werkstatttuer bleibt zu, bis der Schluessel da ist */
  protected entered(): void {
    const d = this.m.level.b.doors.find((q) => q.locked === 'gate');
    if (d) this.m.gate(d.id, this.past('klic') && !this.broke);
  }
  shut(door: number): boolean {
    const d = this.m.level.b.doors[door];
    return d.locked === 'gate' && !(this.past('klic') && !this.broke);
  }
  noise(): number {
    const T = this.tram;
    return T.seen && T.v > 1 && T.dist(this.m.player.x, this.m.player.z) < 15 ? 0.3 : 1;
  }
  veil(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
    return Math.min(ay, by) < 3.1 && this.tram.between(ax, az, bx, bz);
  }
  sign(): RuleSign | null {
    const T = this.tram,
      p = this.m.player;
    if (!T.seen) return null;
    const d = T.dist(p.x, p.z);
    if (T.state === 'stand' && d < 20) return { key: 'rule.tramStand', v: 1 - T.t / LINE.dwell, good: true };
    return d < 15 && T.v > 1 ? { key: 'rule.tram', v: 1 - d / 15, good: true } : null;
  }
  fact(name: string): boolean {
    return name === 'tram' && this.tram.seen;
  }
  get motor() {
    const T = this.tram;
    return T.seen && T.v > 0.5 ? { id: 'ride_tram' as const, x: T.x, y: 1.4, z: T.z } : null;
  }
  result() {
    if (this.broke) return L3('Durchs Fenster statt mit Schlüssel', 'Through the window instead of the key', 'Через окно вместо ключа');
    if (this.trafika) return L3('Päckchen dem Trafikanten überlassen', 'Parcel left with the tobacconist', 'Свёрток оставлен табачнику');
    if (this.crossed)
      return L3(
        'Im Schatten der Bahn gekreuzt: ' + this.crossed,
        'Crossed behind the tram: ' + this.crossed,
        'Перешёл за трамваем: ' + this.crossed,
      );
    return this.way
      ? L3('Über den Fluss entkommen', 'Escaped across the river', 'Ушёл по реке')
      : L3('Mit dem letzten Wagen entkommen', 'Escaped on the last tram', 'Ушёл на последнем трамвае');
  }
  protected own(): Record<string, number> {
    return { broke: this.broke ? 1 : 0, crossed: this.crossed, trafika: this.trafika ? 1 : 0 };
  }
  protected take(v: Record<string, number>): void {
    this.broke = !!v.broke;
    this.crossed = v.crossed ?? 0;
    this.trafika = !!v.trafika;
    if (this.past('dilna')) this.part('balik').on = false;
    if (this.past('vyhybka')) this.part('vyh' + (this.cfg.track - 1)).v = 1;
  }
}
