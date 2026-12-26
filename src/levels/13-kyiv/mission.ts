import { L3, Mission, type Mark, type MissionHost, type Next, type Prompt } from '../../gameplay/mission';
import type { NightDef, Variant } from '../../gameplay/night';
import type { RuleSign } from '../../gameplay/rules';
import type { DeviceDef } from '../../world/builder';

/** Sperren: Durchgang als Strecke quer zum Weg. Wer dieselbe zweimal passiert, faellt auf. */
export const GATES: { id: string; ax: number; az: number; bx: number; bz: number; side: 'x' | 'z' }[] = [
  { id: 'Halle', ax: -2.4, az: 8.2, bx: 2.4, bz: 8.2, side: 'z' },
  { id: 'Rampe', ax: 26, az: 3.4, bx: 34, bz: 3.4, side: 'z' },
  { id: 'Tunnel', ax: -39.4, az: 7, bx: -32.6, bz: 7, side: 'z' },
];
/** Fahrplanfaelle: Zugnummer (mittlere Ziffer verwischt), wahres Gleis, falsche Tafel, falsche Durchsage. */
const CASES: { no: string; real: 2 | 3; board: number; voice: number }[] = [
  { no: '137', real: 3, board: 1, voice: 2 },
  { no: '167', real: 2, board: 4, voice: 3 },
  { no: '187', real: 3, board: 2, voice: 1 },
  { no: '127', real: 2, board: 3, voice: 4 },
];
export class Kyiv extends Mission {
  readonly c: (typeof CASES)[number];
  readonly passes = [0, 0, 0];
  private side = [0, 0, 0];
  private marked = -1;
  private markT = -99;
  /** gueltiger Stempel: einmal darf man legal an ihm vorbei */ pass = false;
  private clip = 5;
  private wrong = 0;
  private surge = -1;
  private call = 0;
  private rosterRead = false;
  constructor(m: MissionHost, n: NightDef, v: Variant, seed: number) {
    super(m, n, v, seed);
    this.c = CASES[(seed >>> 3) % CASES.length];
    const b = this.dev('flap'),
      t = this.dev('ticket'),
      k = this.dev('clock');
    this.parts.push(
      {
        id: 'flap',
        kind: 'flap',
        x: b.x + Math.sin(b.yaw) * 0.1,
        y: b.y + 1.55,
        z: b.z + Math.cos(b.yaw) * 0.1,
        yaw: b.yaw,
        v: 0,
        on: true,
        w: 5.2,
        h: 1.9,
        text: this.rows(false),
      },
      { id: 'ticket', kind: 'sheet', x: t.x, y: t.y - 0.05, z: t.z, yaw: t.yaw + 0.4, v: 0, on: true, w: 0.17, d: 0.09 },
      { id: 'dial', kind: 'dial', x: k.x, y: k.y, z: k.z + 0.01, yaw: k.yaw, v: 0, on: true, w: 1.7 },
      { id: 'min', kind: 'hand', x: k.x, y: k.y, z: k.z + 0.02, yaw: k.yaw, v: 0, on: true, w: 0.05, h: 0.62 },
      { id: 'hour', kind: 'hand', x: k.x, y: k.y, z: k.z + 0.015, yaw: k.yaw, v: 0, on: true, w: 0.07, h: 0.4 },
    );
    const ro = this.dev('roster');
    this.parts.push({
      id: 'sheet',
      kind: 'panel',
      x: ro.x + Math.sin(ro.yaw) * -0.01,
      y: ro.y + 0.05,
      z: ro.z,
      yaw: ro.yaw,
      v: 0,
      on: true,
      w: 1.2,
      h: 1.1,
      text: ['ГРАФИК', '|№|ПУТЬ', '|107|1', `|${this.c.no}|!${this.c.real}`, '|117|4', '|197|2'],
    });
    for (let i = 1; i <= 4; i++) {
      const d = this.dev('stamp' + i);
      this.parts.push({
        id: 'ready' + i,
        kind: 'lampG',
        x: d.x,
        y: d.y + 0.28,
        z: d.z,
        yaw: d.yaw,
        v: 1,
        on: true,
        w: 0.09,
        tint: [1, 0.72, 0.3],
      });
    }
  }
  /** Zeilen der Tafel; nach dem Stromstoss stimmt das Gleis nicht mehr. */
  private rows(bad: boolean): string[] {
    const { no, real, board } = this.c,
      R: [string, string, string, number][] = [
        ['107', 'ХАРКІВ', '01:10', 1],
        [no, 'ОДЕСА', '01:40', bad ? board : real],
        ['117', 'ЛЬВІВ', '01:55', 4],
        ['197', 'ОДЕСА', '05:20', bad ? real : 2],
      ];
    return ['№   КУДИ   ЧАС  К', ...R.map(([a, c, t, g]) => `${a} ${c.padEnd(6)} ${t}  ${g}`)];
  }
  get unit() {
    return this.phase === 0
      ? L3('Fahrkarte', 'Ticket', 'Билет')
      : this.phase === 1
        ? L3('Zugnummer', 'Train number', 'Поезд')
        : L3('Stempel', 'Stamp', 'Штамп');
  }
  get count(): [number, number] {
    return [this.phase >= 4 ? 1 : 0, 1];
  }
  get stage(): number {
    return this.phase === 0 ? (this.m.time > 14 ? 1 : 0) : [0, 3, 7, 8, 9][this.phase];
  }
  get task() {
    if (this.phase === 0)
      return L3(
        'Such im Gepäckraum rechts der Halle nach einer vergessenen Fahrkarte.',
        'Look for a forgotten ticket in the luggage room, right of the hall.',
        'Поищи забытый билет в багажной, справа от зала.',
      );
    if (this.phase === 1)
      return L3(
        'Vergleich Nummer und Zeit mit der Abfahrtstafel.',
        'Compare number and time with the departure board.',
        'Сверь номер и время с табло.',
      );
    if (this.phase === 2)
      return L3(
        'Tafel und Durchsage widersprechen sich. Der Dienstplan im Schalterraum kennt das Gleis.',
        'Board and announcement disagree. The duty sheet in the ticket office knows the track.',
        'Табло и диктор противоречат друг другу. Путь указан в графике в кассе.',
      );
    if (this.phase === 3)
      return L3(
        `Zug ${this.c.no}: am richtigen Gleis stempeln.`,
        `Train ${this.c.no}: stamp it at the right track.`,
        `Поезд ${this.c.no}: поставь штамп на нужном пути.`,
      );
    return L3('Zum letzten Zug am Ostende.', 'To the last train at the east end.', 'К последнему поезду на восточном конце.');
  }
  get marks(): Mark[] {
    if (this.phase === 0) return [this.mark('ticket')];
    if (this.phase === 1) return [this.mark('flap')];
    if (this.phase === 2) return [this.mark('roster')];
    // Der Dienstplan nennt das Gleis; die Karte zeigt alle vier Stempel, ausgesucht wird selbst
    return this.phase === 3 ? [1, 2, 3, 4].map((i) => this.mark('stamp' + i)) : [];
  }
  prompt(d: DeviceDef): Prompt | null {
    const n = d.name;
    if (n === 'ticket') return this.phase === 0 ? { text: L3('Fahrkarte nehmen', 'Take the ticket', 'Взять билет'), ok: true } : null;
    if (n === 'flap')
      return this.phase === 1 ? { text: L3('Mit der Tafel abgleichen', 'Compare with the board', 'Сверить с табло'), ok: true } : null;
    if (n === 'roster')
      return this.phase >= 1 && this.phase <= 3 && !this.rosterRead
        ? this.phase === 1
          ? {
              text: L3(
                'Dienstplan: erst die Zugnummer klären',
                'Duty sheet: find the train number first',
                'График: сначала узнай номер поезда',
              ),
              ok: false,
            }
          : { text: L3('Dienstplan lesen', 'Read the duty sheet', 'Прочитать график'), ok: true }
        : null;
    if (n.startsWith('stamp')) {
      const g = n.slice(-1);
      if (this.phase < 1) return null;
      if (this.phase === 1) return { text: L3('Erst den Zug finden', 'Find the train first', 'Сначала найди поезд'), ok: false };
      return this.phase <= 3 ? { text: L3(`Am Gleis ${g} stempeln`, `Stamp at track ${g}`, `Штамп на пути ${g}`), ok: true } : null;
    }
    return null;
  }
  protected act(d: DeviceDef): boolean {
    const n = d.name;
    if (n === 'ticket') {
      this.part('ticket').on = false;
      this.ticket();
      this.go(1);
      return true;
    }
    if (n === 'flap') {
      this.plan();
      this.go(2);
      this.surge = this.m.time + 1.6;
      return true;
    }
    if (n === 'roster') {
      this.rosterRead = true;
      this.roster();
      this.go(3);
      return true;
    }
    const g = Number(n.slice(-1));
    this.sfx('punch', d, 1.1);
    if (g === this.c.real) {
      this.pass = true;
      this.part('ready' + g).tint = [0.3, 1, 0.4];
      this.stamped();
      this.go(4);
      return true;
    }
    // Falsches Gleis: ein Umweg und mehr Aufmerksamkeit, aber kein Ende
    this.wrong++;
    this.cool[d.id] = 12;
    this.part('ready' + g).v = 0;
    this.m.enemy.tell('alarm', d.x, d.y - 1, d.z);
    this.m.noise(d.x, d.y - 1, d.z, 14);
    this.tell(
      L3(
        'Falsches Gleis. Die Lampe erlischt, und jemand hat es gehört.',
        'Wrong track. The lamp goes out, and someone heard it.',
        'Не тот путь. Лампа гаснет, и кто-то это услышал.',
      ),
      5,
    );
    return true;
  }
  private show(p: Parameters<Kyiv['paper']>[0], quiet: boolean): void {
    if (quiet) this.papers.push(p);
    else this.paper(p);
  }
  private ticket(quiet = false): void {
    const { no } = this.c;
    this.show(
      {
        id: 'ticket',
        kind: 'ticket',
        title: L3('Fahrkarte', 'Ticket', 'Билет'),
        rows: [' КИЇВ → ОДЕСА', `~${no[0]} ▒ ${no[2]}`, '>01:40'],
        note: L3(
          'Die mittlere Ziffer ist verwischt. Zeit und Ziel sind lesbar.',
          'The middle digit is smudged. Time and destination are readable.',
          'Средняя цифра размыта. Время и место читаются.',
        ),
      },
      quiet,
    );
  }
  private plan(quiet = false): void {
    const { no, real } = this.c;
    this.show(
      {
        id: 'plan',
        kind: 'plan',
        title: L3('Abfahrtstafel', 'Departure board', 'Табло'),
        rows: ['|№|ЧАС', '|107|01:10', `|!${no}|!01:40`, '|117|01:55', '|197|05:20'],
        note: L3(
          `Zeit 01:40, also Zug ${no}. Das Gleis steht nicht mehr fest.`,
          `Time 01:40, so it is train ${no}. The track is no longer certain.`,
          `Время 01:40, значит поезд ${no}. Путь теперь неясен.`,
        ),
      },
      quiet,
    );
    void real;
  }
  private roster(quiet = false): void {
    const { no, real } = this.c;
    this.show(
      {
        id: 'roster',
        kind: 'plan',
        title: L3('Dienstplan', 'Duty sheet', 'График'),
        rows: ['|№|ПУТЬ', '|107|1', `|!${no}|!${real}`, '|117|4', '|197|2'],
        note: L3(
          'Von Hand geschrieben. Links der Zug, rechts das Gleis.',
          'Written by hand. Train on the left, track on the right.',
          'Написано от руки. Слева поезд, справа путь.',
        ),
      },
      quiet,
    );
  }
  private stamped(quiet = false): void {
    const { no, real } = this.c;
    this.show(
      {
        id: 'ticket',
        kind: 'ticket',
        title: L3('Fahrkarte', 'Ticket', 'Билет'),
        rows: [' КИЇВ → ОДЕСА', '#' + no, `!ШТАМП · ${real}`],
        note: L3(
          'Gültig gestempelt. Einmal lässt der Kontrolleur dich damit vorbei.',
          'Validly stamped. The inspector will let you pass once.',
          'Штамп действителен. Контролёр пропустит тебя один раз.',
        ),
      },
      quiet,
    );
  }
  update(dt: number): void {
    super.update(dt);
    const { player: p, enemy: E, time } = this.m;
    // Uhr: laeuft, springt nach dem Stromstoss einmal um elf Minuten zurueck
    const min = 88 + time / 60 - (this.surge < 0 && this.phase >= 2 ? 11 : 0);
    this.part('min').v = ((min % 60) / 60) * 6.2832;
    this.part('hour').v = ((min % 720) / 720) * 6.2832;
    if (this.surge > 0 && time > this.surge) {
      this.surge = -1;
      const f = this.part('flap');
      f.text = this.rows(true);
      this.sfx('fuse', f, 1);
      this.sfx('flap_board', f, 1.2, 'flap');
      this.call = time + 5;
      this.learn();
    }
    if (this.call && time > this.call && this.phase <= 3) {
      this.call = time + 55;
      const s = this.m.level.b.spots.find((q) => q.kind === 'speaker') ?? p;
      this.sfx('gong', { x: s.x, y: (s as { y: number }).y, z: s.z }, 0.8);
      const { no, voice } = this.c;
      this.tell(
        L3(
          `[Durchsage] «Zug ${no} fährt ab von Gleis ${voice}.»`,
          `[Announcement] “Train ${no} departs from track ${voice}.”`,
          `[Объявление] «Поезд ${no} отправляется с пути ${voice}».`,
        ),
        6,
      );
    }
    // Zange: kuendigt ihn an, bevor man ihn sieht
    this.clip -= dt * (E.speed > 0.2 ? 1 : 0.4);
    if (this.clip <= 0 && E.visible) {
      this.clip = 4.2 + this.r() * 2.4;
      const d = E.dist(p);
      if (d < 30) this.m.emit({ k: 'act', id: 'punch', x: E.x, y: E.y + 1, z: E.z, gain: 0.9, cue: d < 20 ? 'pliers' : '' });
    }
    // Sperren zaehlen: jeder Seitenwechsel in der Oeffnung ist ein Durchgang
    GATES.forEach((g, i) => {
      const v = p.z - g.az,
        near = p.x > g.ax - 0.3 && p.x < g.bx + 0.3 && Math.abs(v) < 2.5;
      if (!near) {
        this.side[i] = 0;
        return;
      }
      const s = v > 0.35 ? 1 : v < -0.35 ? -1 : 0;
      if (s && this.side[i] && s !== this.side[i]) {
        this.passes[i]++;
        if (this.passes[i] >= 2 && this.stage >= 1) {
          // Er merkt sich die Sperre und stellt sich dorthin, wo man wieder herauskommen muesste
          this.marked = i;
          this.markT = time;
          this.learn();
          E.tell('radio', (g.ax + g.bx) / 2, this.m.level.b.baseH((g.ax + g.bx) / 2, g.az) + 0.2, g.az - s * 1.5);
        }
      }
      if (s) this.side[i] = s;
    });
    // Gueltiger Stempel: einmal legal vorbei
    if (this.pass && E.visible && E.state !== 'STUNNED' && E.dist(p) < 6.5 && Math.abs(E.y - p.y) < 1.4 && E.sees(this.m.view())) {
      this.pass = false;
      E.pardon(9);
      this.sfx('punch', { x: E.x, y: E.y + 1.2, z: E.z }, 1.2);
      this.tell(
        L3(
          'Er knipst deine Karte und nickt. Ein zweites Mal gilt sie nicht.',
          'He clips your ticket and nods. It won’t work a second time.',
          'Он пробивает билет и кивает. Во второй раз не сработает.',
        ),
        5,
      );
    }
  }
  sign(): RuleSign | null {
    const a = this.m.time - this.markT;
    if (a < 6 && this.marked >= 0) return { key: 'rule.gate', v: 1 - a / 6, good: false };
    return this.pass ? { key: 'rule.pass', v: 1, good: true } : null;
  }
  fact(name: string): boolean {
    return name === 'mixup' && this.phase >= 2 && this.surge < 0;
  }
  next(): Next {
    const id = (n: string): Next => ({ device: this.dev(n).id });
    return this.phase === 0
      ? id('ticket')
      : this.phase === 1
        ? id('flap')
        : this.phase === 2
          ? id('roster')
          : this.phase === 3
            ? id('stamp' + this.c.real)
            : null;
  }
  protected pack(): Record<string, number> {
    return { wrong: this.wrong, pass: this.pass ? 1 : 0, a: this.passes[0], b: this.passes[1], c: this.passes[2] };
  }
  protected unpack(v: Record<string, number>): void {
    this.wrong = v.wrong ?? 0;
    this.pass = v.pass === 1 && this.phase >= 4;
    ['a', 'b', 'c'].forEach((k, i) => (this.passes[i] = v[k] ?? 0));
    this.part('ticket').on = this.phase < 1;
    if (this.phase >= 2) {
      this.plan(true);
      this.part('flap').text = this.rows(true);
      this.call = this.m.time + 12;
    }
    if (this.phase >= 3) {
      this.rosterRead = true;
      this.roster(true);
    }
    if (this.phase >= 4) this.stamped(true);
    else if (this.phase >= 1) this.ticket(true);
  }
}
