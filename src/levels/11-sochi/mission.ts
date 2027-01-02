import { clamp, rng } from '../../engine/math';
import { SHOT } from '../../gameplay/film';
import { SHAPES, type Shape } from '../../ui/shapes';
import type { Militia } from '../../enemies/militia';
import { L3, Mission, type Mark, type MissionHost, type MissionSave, type Next, type Paper, type Prompt } from '../../gameplay/mission';
import type { NightDef, Variant } from '../../gameplay/night';
import type { RuleSign } from '../../gameplay/rules';
import type { DeviceDef } from '../../world/builder';

/** Fest montierter Spiegel: Mitte, Blickrichtung (Normale) und halbe Breite. */
export interface Mirror {
  x: number;
  y: number;
  z: number;
  nx: number;
  nz: number;
  w: number;
  h: number;
}
/**
 * Spiegelt den Spieler an der Flaeche und prueft beide Teilstrecken. Liefert den Punkt auf dem Glas, an dem der Portier ihn
 * sieht, sonst null. Rein geometrisch: dieselbe Rechnung wie beim Bild, auf jeder Grafikstufe gleich.
 */
export function glimpse(
  M: Mirror,
  e: { x: number; y: number; z: number },
  p: { x: number; y: number; z: number },
  clear: (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => boolean,
): { x: number; y: number; z: number } | null {
  const de = (e.x - M.x) * M.nx + (e.z - M.z) * M.nz,
    dp = (p.x - M.x) * M.nx + (p.z - M.z) * M.nz;
  if (de < 0.15 || dp < 0.15) return null;
  const k = de / (de + dp),
    // Spiegelbild des Spielers hinter dem Glas
    ix = p.x - 2 * dp * M.nx,
    iz = p.z - 2 * dp * M.nz,
    x = e.x + (ix - e.x) * k,
    y = e.y + (p.y - e.y) * k,
    z = e.z + (iz - e.z) * k,
    side = (x - M.x) * -M.nz + (z - M.z) * M.nx;
  if (Math.abs(side) > M.w || Math.abs(y - M.y) > M.h) return null;
  const q = { x: x + M.nx * 0.04, y, z: z + M.nz * 0.04 };
  return clear(e.x, e.y, e.z, q.x, q.y, q.z) && clear(q.x, q.y, q.z, p.x, p.y, p.z) ? q : null;
}
const REACH = 21;
/** Schritte der Nacht. Die Stufe folgt nur aus ihnen. */
export const enum P {
  Slip,
  Board,
  Cure,
  Cart,
  Form,
  Seek,
  Book,
  Home,
}
const STAGE = [0, 1, 2, 4, 6, 7, 8, 9];
/** Nummern der vier Gaestebuecher auf dem Pult, von links */
export const BOOKS = [207, 217, 270, 271];
/** Zimmer der zweiten Bogenhaelfte: unten links, unten rechts oder oben */
export const ROOMS = [103, 106, 202, 207];
export interface Setup {
  /** Behandlungszimmer der ersten Haelfte */ cure: number;
  /** Zeichen der vier Waeschewagen und der richtige */ marks: Shape[];
  cart: number;
  room: number;
  book: number;
}
export function setup(seed: number): Setup {
  const r = rng((seed ^ 0x50c411) >>> 0),
    pick = (n: number): number => Math.min(n - 1, Math.floor(r() * n)),
    marks = [...SHAPES];
  for (let i = 3; i > 0; i--) {
    const j = pick(i + 1);
    [marks[i], marks[j]] = [marks[j], marks[i]];
  }
  return { cure: seed % 2, marks, cart: pick(4), room: ROOMS[(seed >>> 1) % ROOMS.length], book: pick(4) };
}
export class Sochi extends Mission {
  readonly cfg: Setup;
  /** Zugezogene Vorhaenge, Bit je Vorhang */ private drawn = [false, false, false, false];
  private seenT = 0;
  private lastSeen = -99;
  private scan = 0;
  private call = 40;
  private tidy = 0;
  private wrong = 0;
  private slips = 0;
  /** Waeschewagen: 0 im Hof, 1 im Durchgang */ private roll = 0;
  private gate = false;
  private curtains = 0;
  constructor(m: MissionHost, n: NightDef, v: Variant, seed: number) {
    super(m, n, v, seed);
    const C = (this.cfg = setup(seed)),
      b = m.level.b,
      D = (q: string): DeviceDef => this.dev(q),
      board = D('board'),
      slip = D('schicht');
    // Schichtzettel am Pfoertnerhaus: welches Behandlungszimmer heute Nacht noch benutzt wurde
    this.parts.push({
      id: 'schicht',
      kind: 'panel',
      x: slip.x,
      y: slip.y,
      z: slip.z,
      yaw: slip.yaw,
      v: 0,
      on: true,
      w: 0.62,
      h: 0.78,
      text: ['СМЕНА', ...this.slipRows()],
    });
    // Schluesselbrett: 2 x 8 Haken; einer ist leer, dort fehlt der Schluessel des Zimmers
    for (let f = 1; f <= 2; f++)
      for (let i = 1; i <= 8; i++) {
        const no = f * 100 + i,
          x = (i - 4.5) * 0.15,
          s = Math.sin(board.yaw),
          c = Math.cos(board.yaw);
        this.parts.push({
          id: 'tag' + no,
          kind: 'tag',
          x: board.x + c * x - s * 0.032,
          y: board.y + 0.36 - (f - 1) * 0.36,
          z: board.z - s * x - c * 0.032,
          yaw: board.yaw,
          v: 0,
          on: no !== C.room && no !== 208,
          text: [String(no)],
        });
      }
    const h0 = D('kur' + C.cure),
      h1 = D('desk' + C.room);
    for (const [i, d] of [h0, h1].entries())
      this.parts.push({ id: 'half' + i, kind: 'sheet', x: d.x, y: d.y - 0.05, z: d.z, yaw: d.yaw + 0.3, v: 0, on: true, w: 0.2, d: 0.28 });
    BOOKS.forEach((_, i) => {
      const d = D('buch' + i);
      this.parts.push({ id: 'buch' + i, kind: 'book', x: d.x, y: d.y - 0.18, z: d.z, yaw: d.yaw + (i - 1.5) * 0.1, v: 0, on: true });
    });
    for (let i = 0; i < 4; i++) {
      const d = D('wagen' + i),
        a = Math.sin(d.yaw) * 0.46,
        c = Math.cos(d.yaw) * 0.46;
      this.parts.push({
        id: 'wagen' + i,
        kind: 'cart',
        x: d.x - a,
        y: d.y - 0.95,
        z: d.z - c,
        yaw: d.yaw,
        v: 0,
        on: true,
        text: [C.marks[i]],
      });
    }
    this.goalBox.on = false;
    for (let i = 0; i < 4; i++) {
      const q = b.col.boxes[this.cloth(i)];
      q.on = false;
      this.parts.push({
        id: 'curtain' + i,
        kind: 'curtain',
        x: q.x,
        y: q.y1,
        z: q.z,
        yaw: Math.PI / 2,
        v: 0,
        on: true,
        w: 2.1,
        h: q.y1 - q.y0 - 0.04,
      });
    }
    this.leaf = b.doors.find((q) => q.locked === 'gate')!.id;
    const G = b.doors[this.leaf];
    this.parts.push({ id: 'pforte', kind: 'gate', x: G.x, y: G.y, z: G.z, yaw: G.yaw, v: 0, on: true, w: G.w, h: 2.3 });
    this.unlatch(false);
  }
  private leaf = -1;
  private get goalBox() {
    return this.m.level.b.col.boxes.find((q) => q.tag === 'wagenziel')!;
  }
  private slipRows(): string[] {
    const n = this.cfg.cure + 1;
    return [`|КАБ. ${n}|!22:40`, `|КАБ. ${3 - n}|—`, '|КЛЮЧ|?'];
  }
  private unlatch(open: boolean): void {
    this.gate = open;
    this.m.gate(this.leaf, open);
    this.part('pforte').v = open ? 1 : 0;
  }
  shut(door: number): boolean {
    return door === this.leaf && !this.gate;
  }
  /** Das Licht im Spiegelgang geht erst mit dem Griff nach dem Gaestebuch an. */
  lamp(k: number, group: string, v: number): number {
    if (group === 'gang') return this.phase >= P.Home ? v : 0;
    return super.lamp(k, group, v);
  }
  private cloth(i: number): number {
    return this.m.level.b.col.boxes.findIndex((q) => q.tag === 'curtain' + i);
  }
  get unit() {
    return this.phase <= P.Board
      ? L3('Schlüssel', 'Keys', 'Ключи')
      : this.phase <= P.Form
        ? L3('Bogen', 'Form', 'Лист')
        : L3('Gästebuch', 'Guest book', 'Книга');
  }
  get count(): [number, number] {
    const p = this.phase;
    if (p <= P.Board) return [p, 2];
    if (p <= P.Form) return [p === P.Cure ? 0 : 1, 2];
    return [p >= P.Home ? 1 : 0, 1];
  }
  get stage(): number {
    return STAGE[this.phase];
  }
  get task() {
    const C = this.cfg;
    switch (this.phase) {
      case P.Slip:
        return L3(
          'Lies den Schichtzettel am Pförtnerhaus, gleich am Westende der Promenade.',
          'Read the shift slip at the porter’s lodge, right at the west end of the promenade.',
          'Прочти листок смены у проходной в западном конце набережной.',
        );
      case P.Board:
        return L3(
          'Vergleich den Zettel mit dem Schlüsselbrett in der Halle: Welcher Haken ist leer?',
          'Compare the slip with the key board in the hall: which hook is empty?',
          'Сверь листок со щитом в холле: какой крючок пуст?',
        );
      case P.Cure:
        return L3(
          `Kurflügel, Behandlungszimmer ${C.cure + 1}. Über den Spiegelgang oder die Außentreppe.`,
          `Cure wing, treatment room ${C.cure + 1}. By the mirror passage or the outside stairs.`,
          `Куркорпус, кабинет ${C.cure + 1}. Через зеркальный переход или наружную лестницу.`,
        );
      case P.Cart:
        return L3(
          'Auf dem Bogen klebt ein Wäschezeichen. Such im Wäschehof den Wagen mit demselben Zeichen.',
          'A laundry mark sticks to the form. Find the cart with the same mark in the laundry yard.',
          'На листе бельевая метка. Найди во дворе прачечной тележку с той же меткой.',
        );
      case P.Form:
        return L3(
          `Der Schlüssel aus dem Wagen: Zimmer ${C.room}. Dort liegt die zweite Hälfte.`,
          `The key from the cart: room ${C.room}. The second half is there.`,
          `Ключ из тележки: номер ${C.room}. Там вторая половина.`,
        );
      case P.Seek:
      case P.Book:
        return L3(
          `Zusammen ergeben die Hälften ${BOOKS[C.book]}. Hol dieses Gästebuch aus dem Archiv im Garten.`,
          `Together the halves make ${BOOKS[C.book]}. Take that guest book from the archive in the garden.`,
          `Вместе половины дают ${BOOKS[C.book]}. Возьми эту книгу гостей в архиве в саду.`,
        );
    }
    return L3(
      'Zum Kleinbus am Osttor: durch den Salon oder die Lieferpforte in der Gartenmauer entriegeln.',
      'To the minibus at the east gate: through the salon, or unlatch the delivery gate in the garden wall.',
      'К автобусу у восточных ворот: через салон или открой хозяйственную калитку в садовой стене.',
    );
  }
  get marks(): Mark[] {
    const C = this.cfg;
    switch (this.phase) {
      case P.Slip:
        return [this.mark('schicht')];
      case P.Board:
        return [this.mark('board')];
      case P.Cure:
        return [this.mark('kur' + C.cure)];
      case P.Cart:
        return [this.mark('wagen1')];
      case P.Form:
        return [this.mark('desk' + C.room)];
      case P.Seek:
      case P.Book:
        return [this.mark('buch1')];
    }
    return this.gate ? [] : [this.mark('riegel')];
  }
  /** Runde des Portiers: er folgt dem Betrieb des Hauses, nicht dem Spieler. */
  beat(): [number, number][] | null {
    if (this.phase >= P.Home)
      return [
        [0, 4],
        [-14, -6],
        [14, -6],
        [30, -4],
      ];
    if (this.phase >= P.Seek)
      return [
        [-27, 9],
        [-12, 9],
        [0, 12],
        [-30, 26],
      ];
    if (this.phase >= P.Cart)
      return [
        [-28, -20],
        [-14, -6],
        [0, 4],
        [10, -16],
      ];
    return null;
  }
  prompt(d: DeviceDef): Prompt | null {
    const C = this.cfg,
      n = d.name;
    if (n === 'schicht')
      return this.phase <= P.Cure && !this.slips
        ? { text: L3('Schichtzettel lesen', 'Read the shift slip', 'Прочитать листок смены'), ok: true }
        : null;
    if (n === 'board')
      return this.phase <= P.Board
        ? { text: L3('Schlüsselbrett vergleichen', 'Compare the key board', 'Сверить щит с ключами'), ok: true }
        : null;
    if (n.startsWith('curtain')) {
      const shut = this.drawn[Number(n.slice(-1))];
      return {
        text: shut
          ? L3('Vorhang öffnen', 'Open the curtain', 'Отдёрнуть штору')
          : L3('Vorhang zuziehen (klirrt)', 'Draw the curtain (it clatters)', 'Задёрнуть штору (зазвенит)'),
        ok: true,
      };
    }
    if (n.startsWith('kur')) {
      if (this.phase !== P.Cure) return null;
      return Number(n[3]) === C.cure
        ? { text: L3('Halben Bogen nehmen', 'Take the half form', 'Взять половину листа'), ok: true }
        : { text: L3('Leere Mappe', 'Empty folder', 'Пустая папка'), ok: false };
    }
    if (n.startsWith('wagen'))
      return this.phase === P.Cart
        ? { text: L3('Diesen Wäschewagen nehmen', 'Take this laundry cart', 'Взять эту тележку'), ok: true }
        : this.phase === P.Cure
          ? {
              text: L3(
                'Vier Wagen, vier Zeichen. Welcher gehört dem Gast?',
                'Four carts, four marks. Which one is the guest’s?',
                'Четыре тележки, четыре метки. Чья?',
              ),
              ok: false,
            }
          : null;
    if (n.startsWith('desk')) {
      if (Number(n.slice(4)) !== C.room) return null;
      return this.phase === P.Form
        ? { text: L3('Zweite Hälfte nehmen', 'Take the second half', 'Взять вторую половину'), ok: true }
        : this.phase < P.Form
          ? { text: L3('Schublade verschlossen', 'The drawer is locked', 'Ящик заперт'), ok: false }
          : null;
    }
    if (n.startsWith('buch')) {
      const no = BOOKS[Number(n[4])];
      if (this.phase === P.Seek || this.phase === P.Book)
        return { text: L3(`Gästebuch ${no} nehmen`, `Take guest book ${no}`, `Взять книгу ${no}`), ok: true };
      return this.phase < P.Seek
        ? {
            text: L3(
              'Vier Gästebücher. Welche Nummer fehlt?',
              'Four guest books. Which number is missing?',
              'Четыре книги. Какого номера не хватает?',
            ),
            ok: false,
          }
        : null;
    }
    if (n === 'riegel') {
      if (this.gate) return null;
      return this.phase >= P.Home
        ? { text: L3('Lieferpforte entriegeln', 'Unlatch the delivery gate', 'Открыть калитку'), ok: true }
        : {
            text: L3(
              'Verriegelt. Der Pförtner sähe es sofort',
              'Latched. The porter would notice at once',
              'Заперто. Портье сразу заметит',
            ),
            ok: false,
          };
    }
    return null;
  }
  hold(d: DeviceDef): number {
    return d.name === 'riegel' ? 1.5 : 0;
  }
  protected act(d: DeviceDef): boolean {
    const n = d.name,
      p = this.m.player,
      C = this.cfg;
    if (n === 'schicht') {
      this.slips = 1;
      this.sfx('page_0', d, 0.9);
      this.slipPaper();
      if (this.phase === P.Slip) this.go(P.Board);
      return true;
    }
    if (n === 'board') {
      this.sfx('keys', d, 0.9);
      this.boardPaper();
      this.go(P.Cure);
      return true;
    }
    if (n.startsWith('curtain')) {
      const i = Number(n.slice(-1));
      this.pull(i, !this.drawn[i]);
      if (this.drawn[i]) this.curtains++;
      this.cool[d.id] = 0.9;
      // Die Ringe klirren: nah genug hoert er es
      this.m.noise(d.x, d.y - 1, d.z, 8.5);
      this.learn();
      return true;
    }
    if (n.startsWith('kur')) {
      this.part('half0').on = false;
      this.go(P.Cart);
      this.forms();
      return true;
    }
    if (n.startsWith('wagen')) {
      const i = Number(n[5]);
      if (i !== C.cart) {
        this.wrong++;
        this.sfx('crate', d, 0.9, 'cart');
        this.m.noise(d.x, d.y - 1, d.z, 14);
        this.tell(
          L3(
            'Fremde Wäsche. Auf dem Bogen klebt ein anderes Zeichen.',
            'Someone else’s laundry. The form shows another mark.',
            'Чужое бельё. На листе другая метка.',
          ),
          3.5,
        );
        return true;
      }
      this.sfx('keys', d, 0.9);
      this.roll = 0.001;
      this.m.level.b.col.boxes.find((q) => q.tag === 'wagen' + i)!.on = false;
      this.m.noise(d.x, d.y - 1, d.z, 9);
      this.go(P.Form);
      this.roomPaper();
      return true;
    }
    if (n.startsWith('desk')) {
      this.part('half1').on = false;
      this.go(P.Seek);
      this.forms();
      return true;
    }
    if (n.startsWith('buch')) {
      const i = Number(n[4]);
      if (i !== C.book) {
        this.wrong++;
        this.sfx('fall_stone', d, 0.8, 'book');
        this.m.noise(d.x, d.y - 1, d.z, 13);
        this.tell(
          L3(
            'Falsche Nummer. Leg die Hälften in den Taschen (I) noch einmal zusammen.',
            'Wrong number. Put the halves in your pockets (I) together again.',
            'Не тот номер. Сложи половины в карманах (I) ещё раз.',
          ),
          4,
        );
        return true;
      }
      this.part('buch' + i).on = false;
      this.sfx('map_open', p, 0.8);
      this.go(P.Home);
      // Im Spiegelgang geht das Licht an, das Telefon ruft den Portier an die Aufnahme zurueck
      this.sfx('switch', { x: -27, y: 5, z: -6 }, 1.2, 'gang');
      const E = this.m.enemy;
      E.tell('radio', -1.5, 0.3, -2.2);
      return true;
    }
    if (n === 'riegel') {
      this.sfx('hinge', d, 1.2, 'gate');
      this.m.noise(d.x, d.y - 1, d.z, 13);
      this.unlatch(true);
      return true;
    }
    return false;
  }
  private put(P0: Paper, quiet: boolean): void {
    if (quiet) this.papers.push(P0);
    else this.paper(P0);
  }
  private slipPaper(quiet = false): void {
    this.put(
      {
        id: 'schicht',
        kind: 'note',
        title: L3('Schichtzettel', 'Shift slip', 'Листок смены'),
        rows: this.slipRows(),
        note: L3(
          `Um 22:40 war noch ein Gast in Behandlungszimmer ${this.cfg.cure + 1}. Sein Schlüssel kam nie zurück.`,
          `At 22:40 a guest was still in treatment room ${this.cfg.cure + 1}. The key never came back.`,
          `В 22:40 в кабинете ${this.cfg.cure + 1} ещё был гость. Ключ так и не вернули.`,
        ),
      },
      quiet,
    );
  }
  private boardPaper(quiet = false): void {
    const row = (f: number): string =>
      Array.from({ length: 8 }, (_, i) => f * 100 + i + 1)
        .map((q) => (q === 208 ? '      ' : q === this.cfg.room ? '  –  ' : String(q)))
        .join(' ');
    this.put(
      {
        id: 'board',
        kind: 'note',
        title: L3('Schlüsselbrett', 'Key board', 'Щит с ключами'),
        rows: [' ' + row(1), ' ' + row(2), '!' + this.cfg.room + ' · —'],
        note: L3(
          `Der Schlüssel zu ${this.cfg.room} fehlt. Der Haken für 208 trägt nicht einmal ein Schild.`,
          `The key to ${this.cfg.room} is missing. The hook for 208 does not even have a label.`,
          `Нет ключа от ${this.cfg.room}. А на крючке 208 нет даже таблички.`,
        ),
      },
      quiet,
    );
  }
  private roomPaper(quiet = false): void {
    this.put(
      {
        id: 'key',
        kind: 'ticket',
        title: L3('Schlüsselanhänger', 'Key tag', 'Бирка'),
        rows: ['#' + this.cfg.room, ' САНАТОРИЙ «ВОЛНА»'],
        note: L3(
          'Lag unter den Laken im Wäschewagen.',
          'It lay beneath the sheets in the laundry cart.',
          'Лежал под простынями в тележке.',
        ),
      },
      quiet,
    );
  }
  private forms(quiet = false): void {
    const c = String(BOOKS[this.cfg.book]),
      T = L3('Aufnahmebogen', 'Admission form', 'Лист гостя');
    if (this.phase >= P.Seek) {
      this.papers = this.papers.filter((q) => !q.id.startsWith('form'));
      this.put(
        {
          id: 'form',
          kind: 'form',
          title: T,
          rows: [' ГОСТЬ: ————', '#' + c, ' САНАТОРИЙ «ВОЛНА»'],
          note: L3(`Zusammengelegt: Gästebuch ${c}.`, `Put together: guest book ${c}.`, `Вместе: книга ${c}.`),
        },
        quiet,
      );
      return;
    }
    this.put(
      {
        id: 'form-a',
        kind: 'form',
        title: T,
        rows: ['^' + this.cfg.marks[this.cfg.cart], '#' + c.slice(0, 2) + ' _', ' САНАТОРИЙ'],
        note: L3(
          'Eine Hälfte mit Wäschezeichen. Die letzte Ziffer steht auf dem anderen Stück.',
          'One half with a laundry mark. The last digit is on the other piece.',
          'Половина с бельевой меткой. Последняя цифра на другой части.',
        ),
      },
      quiet,
    );
  }
  private pull(i: number, shut: boolean): void {
    this.drawn[i] = shut;
    this.part('curtain' + i).v = shut ? 1 : 0;
    const q = this.m.level.b.col.boxes[this.cloth(i)];
    q.on = shut;
    this.sfx('curtain', { x: q.x, y: q.y0 + 1.5, z: q.z }, 0.8, 'curtain');
  }
  private from: [number, number] | null = null;
  private along(W: [number, number][]): void {
    const q = this.part('wagen' + this.cfg.cart);
    this.from ??= [W[0][0], W[0][1]];
    const L = [this.from, ...W.slice(1)],
      D0 = L.slice(1).map((a, i) => Math.hypot(a[0] - L[i][0], a[1] - L[i][1]));
    let d = this.roll * D0.reduce((a, c) => a + c, 0);
    for (let i = 0; i < D0.length; i++) {
      if (d <= D0[i] || i === D0.length - 1) {
        const k = Math.min(1, d / D0[i]);
        q.x = L[i][0] + (L[i + 1][0] - L[i][0]) * k;
        q.z = L[i][1] + (L[i + 1][1] - L[i][1]) * k;
        q.yaw = Math.atan2(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]) + Math.PI / 2;
        return;
      }
      d -= D0[i];
    }
  }
  /** Zeile fuer die Ergebnisakte */
  result() {
    return this.mirrored > 1e3 || this.lastSeen < 0
      ? L3('In keinem Spiegel gesehen worden', 'Never seen in a mirror', 'Ни разу не замечен в зеркале')
      : this.curtains
        ? L3('Vorhänge zugezogen: ' + this.curtains, 'Curtains drawn: ' + this.curtains, 'Штор задёрнуто: ' + this.curtains)
        : L3('Falsche Griffe: ' + this.wrong, 'Wrong picks: ' + this.wrong, 'Ошибок: ' + this.wrong);
  }
  /** Seit wann der Portier ihn zuletzt im Glas gesehen hat. */
  get mirrored(): number {
    return this.m.time - this.lastSeen;
  }
  private look(E: Militia): { x: number; y: number; z: number } | null {
    if (!E.visible || E.closed || E.grace > 0 || this.m.hidden >= 0 || ['CHASE', 'STUNNED', 'CAPTURE', 'ALERT'].includes(E.state))
      return null;
    const p = this.m.player,
      c = this.m.level.b.col;
    for (const M of this.n.mirrors ?? []) {
      const dx = M.x - E.x,
        dz = M.z - E.z,
        d = Math.hypot(dx, dz);
      if (d > 11 || Math.abs(M.y - 1.6 - E.y) > 1.2 || Math.abs(M.y - 1.6 - p.y) > 1.2 || d + Math.hypot(M.x - p.x, M.z - p.z) > REACH)
        continue;
      // Er muss in Richtung des Glases schauen
      const w = E.yaw + E.headYaw;
      if ((dx * Math.sin(w) + dz * Math.cos(w)) / Math.max(d, 0.01) < 0.25) continue;
      const q = glimpse(M, { x: E.x, y: E.y + 1.66, z: E.z }, { x: p.x, y: p.y + p.height * 0.8, z: p.z }, (...a) => c.los(...a));
      if (q) return q;
    }
    return null;
  }
  update(dt: number): void {
    super.update(dt);
    const { time, enemy: E, player: p } = this.m;
    // Archiv betreten: die letzte Handlung steht unmittelbar bevor
    if (this.phase === P.Seek && p.zone === this.dev('buch1').zone) this.go(P.Book);
    // Der Waeschewagen rollt aus dem Hof in den Durchgang und nimmt dort die Sicht
    if (this.roll > 0 && this.roll < 1) {
      const q = this.part('wagen' + this.cfg.cart),
        W: [number, number][] = [
          [q.x, q.z],
          [-28.4, -22],
          [-26, -14],
          [-25.3, 2.6],
        ];
      this.roll = Math.min(1, this.roll + dt / 9);
      this.along(W);
      if (Math.floor(this.roll * 9) !== Math.floor((this.roll - dt / 9) * 9)) this.sfx('gear_1', q, 0.8);
      if (this.roll >= 1) this.goalBox.on = true;
    }
    this.scan -= dt;
    if (this.scan <= 0) {
      this.scan = 0.12;
      const q = this.stage >= 1 ? this.look(E) : null;
      this.seenT = clamp(this.seenT + (q ? 0.12 : -0.2), 0, 1.2);
      if (q && this.seenT > 0.45) {
        if (time - this.lastSeen > 3) this.m.emit({ k: 'act', id: '', x: q.x, y: q.y, z: q.z, gain: 0, cue: 'mirror' });
        this.lastSeen = time;
        this.learn();
        // Er weiss jetzt, wo man in diesem Moment wirklich war, nicht mehr
        E.tell('light', p.x, p.y, p.z);
      }
    }
    // Zugezogene Vorhaenge zieht er im Vorbeigehen wieder auf
    this.tidy -= dt;
    if (this.tidy <= 0 && E.visible)
      for (let i = 0; i < 4; i++) {
        const q = this.part('curtain' + i);
        if (this.drawn[i] && Math.hypot(q.x - E.x, q.z - E.z) < 1.5 && Math.abs(q.y - 2.6 - E.y) < 1.4) {
          this.tidy = 2;
          this.pull(i, false);
        }
      }
    // Durchsage: eine Nummer, die es im Haus nicht gibt
    this.call -= dt;
    if (this.call <= 0 && this.phase < P.Home) {
      this.call = 75 + this.r() * 40;
      const s = this.m.level.b.spots.find((q) => q.kind === 'speaker') ?? p;
      this.sfx('gong', { x: s.x, y: (s as { y: number }).y, z: s.z }, 0.7);
      this.tell(
        L3(
          '[Lautsprecher] «Zimmer dreihundertneun, bitte zur Aufnahme.»',
          '[Loudspeaker] “Room three hundred and nine, reception please.”',
          '[Громкоговоритель] «Комната триста девять, подойдите к регистратуре».',
        ),
        6,
      );
    }
  }
  /** Im Dunkel draussen hilft das Meer: Brandung deckt leise Schritte auf der Promenade. */
  noise(): number {
    return this.m.player.zone === 0 && this.m.player.z > 30 ? 0.75 : 1;
  }
  sign(): RuleSign | null {
    if (this.mirrored < 2.4) return { key: 'rule.mirror', v: 1 - this.mirrored / 2.4, good: false };
    return null;
  }
  private film = -1;
  epilogue(t: number): void {
    this.film = t;
  }
  /** Schlussbild: das Haus ist dunkel, dann geht in genau einem Zimmer das Licht an. */
  window(k: number): boolean | null {
    const w = this.m.level.b.windows[k];
    if (this.film < SHOT.rise || Math.abs(w.x) > 26 || w.z < -14 || w.z > 3) return null;
    return this.film > SHOT.rise + 3.6 && k === this.last;
  }
  private get last(): number {
    if (this.lastK < 0) {
      const d = this.dev('desk207'),
        W = this.m.level.b.windows;
      this.lastK =
        W.map((w, k) => ({ k, d: Math.hypot(w.x - d.x, (w.y - d.y) * 2, w.z - 0) + (Math.abs(w.x) > 26 ? 99 : 0) })).sort(
          (a, b) => a.d - b.d,
        )[0]?.k ?? -2;
    }
    return this.lastK;
  }
  private lastK = -1;
  fact(name: string): boolean {
    return name === 'mirror' && this.mirrored < 60;
  }
  next(): Next {
    const id = (n: string): Next => ({ device: this.dev(n).id }),
      C = this.cfg;
    switch (this.phase) {
      case P.Slip:
        return id('schicht');
      case P.Board:
        return id('board');
      case P.Cure:
        return id('kur' + C.cure);
      case P.Cart:
        return id('wagen' + C.cart);
      case P.Form:
        return id('desk' + C.room);
      case P.Seek:
      case P.Book:
        return id('buch' + C.book);
    }
    // Der Testspieler entriegelt die Pforte in jedem zweiten Lauf
    return !this.gate && this.m.seed % 2 ? id('riegel') : null;
  }
  protected pack(): Record<string, number> {
    return {
      ver: 2,
      slips: this.slips,
      wrong: this.wrong,
      gate: this.gate ? 1 : 0,
      drapes: this.drawn.reduce((a, q, i) => a + (q ? 1 << i : 0), 0),
      curtains: this.curtains,
    };
  }
  /** 0.13: Brett, zwei Haelften, Zimmer, Buch. Der alte Stand landet auf dem entsprechenden neuen Schritt. */
  protected upgrade(s: MissionSave): MissionSave {
    if (s.v.ver === 2) return s;
    const step = s.step === 0 ? P.Slip : s.step === 1 ? (s.v.half ? P.Cart : P.Cure) : s.step <= 3 ? P.Seek : P.Home;
    return { step, v: { ver: 2, slips: s.step ? 1 : 0 } };
  }
  protected unpack(v: Record<string, number>): void {
    // Wer im Archiv gespeichert hat, steht nach dem Laden wieder davor
    if (this.phase === P.Book) this.phase = P.Seek;
    this.slips = v.slips ? 1 : 0;
    this.wrong = v.wrong ?? 0;
    this.curtains = v.curtains ?? 0;
    for (let i = 0; i < 4; i++) if ((v.drapes ?? 0) & (1 << i)) this.pull(i, true);
    if (this.slips) this.slipPaper(true);
    if (this.phase >= P.Cure) this.boardPaper(true);
    if (this.phase >= P.Cart) this.forms(true);
    if (this.phase >= P.Form) {
      this.roomPaper(true);
      this.m.level.b.col.boxes.find((q) => q.tag === 'wagen' + this.cfg.cart)!.on = false;
      Object.assign(this.part('wagen' + this.cfg.cart), { x: -25.3, z: 2.6, yaw: Math.PI / 2 });
      this.roll = 1;
      this.goalBox.on = true;
    }
    this.part('half0').on = this.phase < P.Cart;
    this.part('half1').on = this.phase < P.Seek;
    this.part('buch' + this.cfg.book).on = this.phase < P.Home;
    if (v.gate) this.unlatch(true);
  }
}
