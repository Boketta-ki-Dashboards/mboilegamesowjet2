import type { Militia } from '../../enemies/militia';
import { rng, smooth } from '../../engine/math';
import { L3, Mission, type Mark, type MissionHost, type MissionSave, type Next, type Paper, type Prompt } from '../../gameplay/mission';
import type { NightDef, Variant } from '../../gameplay/night';
import type { RuleSign } from '../../gameplay/rules';
import { SHAPES, type Shape } from '../../ui/shapes';
import type { DeviceDef } from '../../world/builder';

/** Kran: Mast, Hoehe des Hakens in Ruhe und beim Fahren, Ort der Kiste vor dem Tor und die beiden Ablagen. */
export const CRANE = {
  x: 14,
  z: -34,
  top: 15,
  gate: [30, -30] as [number, number],
  left: [22, -40.4] as [number, number],
  right: [22.6, -20.4] as [number, number],
};
/** Zwei Ladeflaechen mit je drei Kisten: x, z, Drehung. 0 bis 2 am Wasser (А), 3 bis 5 an der Strasse (Б) */
export const CRATES: [number, number, number][] = [
  [1.4, -40.8, 0.06],
  [5.6, -41.2, -0.05],
  [9.6, -40.6, 0.1],
  [-1.6, -18.6, 0.08],
  [2.6, -18.2, -0.06],
  [6.8, -18.8, 0.05],
];
/** Wie alt eine Funkmeldung hoechstens sein darf, damit sie noch etwas gilt */
const STALE = 12;
const SWING = 9;
/** So lange laesst der zweite Beamte einen in Ruhe, nachdem man dem ersten entkommen ist */
export const RELIEF = 15;
export const enum P {
  Card,
  Marks,
  Seal,
  Crate,
  Stand,
  Swing,
  Home,
}
const STAGE = [0, 1, 4, 6, 7, 8, 9];
export interface Setup {
  /** Ladeflaeche 0 = А, 1 = Б */ lot: 0 | 1;
  /** Kerben der gueltigen Plombe, 1 bis 4, und die Reihenfolge am Brett */ notch: number;
  seals: number[];
  want: { shape: Shape; no: string };
  crates: { shape: Shape; no: string }[];
  right: number;
}
export function setup(seed: number): Setup {
  const r = rng((seed ^ 0x140d5a) >>> 0),
    pick = (n: number): number => Math.min(n - 1, Math.floor(r() * n)),
    mix = <T>(v: readonly T[]): T[] => {
      const q = [...v];
      for (let i = q.length - 1; i > 0; i--) {
        const j = pick(i + 1);
        [q[i], q[j]] = [q[j], q[i]];
      }
      return q;
    },
    lot = (seed % 2) as 0 | 1,
    [a, b] = mix(SHAPES),
    [x, y] = mix(['14', '27', '41', '72']),
    // Beide Flaechen fuehren eine Kiste mit beiden Zeichen; nur die der Schicht zaehlt
    trio = (): { shape: Shape; no: string }[] =>
      mix([
        { shape: a, no: x },
        { shape: a, no: y },
        { shape: b, no: x },
      ]),
    crates = [...trio(), ...trio()];
  return {
    lot,
    notch: 1 + pick(4),
    seals: mix([1, 2, 3, 4]),
    want: { shape: a, no: x },
    crates,
    right: crates.findIndex((q, i) => i >= lot * 3 && i < lot * 3 + 3 && q.shape === a && q.no === x),
  };
}
const LOT = ['А', 'Б'];
const notches = (n: number): string => '| '.repeat(n).trim();
export class Odesa extends Mission {
  readonly cfg: Setup;
  private seen = 0;
  /** Welche Halle er zuerst gelesen hat: danach richtet sich die Runde */ private first = 0;
  private swing = -1;
  private to: 'left' | 'right' = 'left';
  private barriers: { gate: number; left: number; right: number };
  private wrong = 0;
  /** Handsirene: laeuft an, wenn man schon weg ist */ private hornT = -1;
  private horns = 0;
  /** Unterbrochene Meldungen */ private cut = 0;
  private lured = 0;
  /** Letzte Funkmeldung: Ort zur Sendezeit; sie veraltet */ report: { x: number; y: number; z: number; t: number; by: Militia } | null =
    null;
  private due: { t: number; x: number; y: number; z: number; by: Militia } | null = null;
  private quietT = 0;
  private holder: Militia | null = null;
  private gateAt: { x: number; y: number; z: number } | null = null;
  constructor(m: MissionHost, n: NightDef, v: Variant, seed: number) {
    super(m, n, v, seed);
    const C = (this.cfg = setup(seed)),
      D = m.level.b.doors.filter((q) => q.locked === 'gate');
    this.barriers = { gate: D[0].id, left: D[1].id, right: D[2].id };
    for (let i = 0; i < 6; i++) {
      const d = this.dev('crate' + i);
      this.parts.push({
        id: 'crate' + i,
        kind: 'crate',
        x: d.x - Math.sin(d.yaw) * 0.86,
        y: d.y - 1.3,
        z: d.z - Math.cos(d.yaw) * 0.86,
        yaw: d.yaw,
        v: 0,
        on: true,
        w: 2.2,
        h: 1.9,
        d: 1.6,
        tint: [0.34, 0.26, 0.17],
        text: ['^' + C.crates[i].shape, C.crates[i].no],
      });
    }
    // Tafeln an den Hallen: eine zeigt die Form, die andere die Zahl; dazu Schichtkarte und Plomben
    const panel = (id: string, dev: string, w: number, h: number, text: string[], up = 0.05): void => {
      const d = this.dev(dev);
      this.parts.push({
        id,
        kind: 'panel',
        x: d.x - Math.sin(d.yaw) * 0.02,
        y: d.y + up,
        z: d.z - Math.cos(d.yaw) * 0.02,
        yaw: d.yaw,
        v: 0,
        on: true,
        w,
        h,
        text,
      });
    };
    panel('plate0', 'mark0', 1.1, 1.05, ['ГРУЗ', '^' + C.want.shape]);
    panel('plate1', 'mark1', 1.1, 1.05, ['ГРУЗ', '#' + C.want.no]);
    panel('karte', 'schicht', 0.8, 0.9, ['СМЕНА', '>ПЛОЩАДКА ' + LOT[C.lot], '#' + notches(C.notch)]);
    for (let i = 0; i < 4; i++) panel('plombe' + i, 'plombe' + i, 0.6, 0.62, ['ПЛОМБА', '#' + notches(C.seals[i])], 0.12);
    const [gx, gz] = CRANE.gate;
    this.parts.push(
      {
        id: 'load',
        kind: 'crate',
        x: gx,
        y: 0,
        z: gz,
        yaw: 0.02,
        v: 0,
        on: true,
        w: 3.4,
        h: 2.7,
        d: 3.2,
        tint: [0.28, 0.21, 0.14],
        text: ['ОДЕСА', 'ПОРТ'],
      },
      { id: 'hook', kind: 'hook', x: gx, y: 3.1, z: gz, yaw: 0, v: 0, on: true, h: CRANE.top - 3.1 },
      {
        id: 'boom',
        kind: 'boom',
        x: CRANE.x,
        y: CRANE.top + 0.6,
        z: CRANE.z,
        yaw: 0,
        v: 0,
        on: true,
        w: Math.hypot(gx - CRANE.x, gz - CRANE.z) + 1.5,
      },
    );
    for (const s2 of ['left', 'right'] as const) {
      const d = this.dev(s2);
      this.parts.push({ id: 'L' + s2, kind: 'lever', x: d.x, y: d.y, z: d.z, yaw: d.yaw, v: 0, on: true, h: 0.8 });
    }
    this.aim(gx, gz);
  }
  /** Tore und Ablagen im Wegenetz; wird beim Start und nach jeder Kranfahrt gesetzt. */
  private place(where: 'gate' | 'left' | 'right' | null): void {
    for (const k of ['gate', 'left', 'right'] as const) this.m.gate(this.barriers[k], k !== where);
    if (!where) return;
    const [x, z] = CRANE[where];
    Object.assign(this.part('load'), { x, y: 0, z });
    this.aim(x, z);
  }
  private aim(x: number, z: number, lift = 0): void {
    const L = this.part('load'),
      h = this.part('hook'),
      b = this.part('boom');
    Object.assign(L, { x, y: lift, z });
    Object.assign(h, { x, y: lift + 3.1, z, h: CRANE.top - lift - 3.1 });
    b.yaw = Math.atan2(-(z - CRANE.z), x - CRANE.x);
    b.w = Math.hypot(x - CRANE.x, z - CRANE.z) + 1.5;
  }
  shut(door: number): boolean {
    const B = this.barriers,
      w = this.phase < P.Swing ? 'gate' : this.to;
    if (this.swing >= 0) return door === B.gate || door === B[this.to];
    return door === B[w];
  }
  get unit() {
    return this.phase <= P.Seal
      ? L3('Frachtpapiere', 'Freight papers', 'Документы')
      : this.phase === P.Crate
        ? L3('Kiste', 'Crate', 'Ящик')
        : L3('Kran', 'Crane', 'Кран');
  }
  get count(): [number, number] {
    const n = (this.seen & 1) + (this.seen >> 1);
    if (this.phase <= P.Seal) return [(this.phase >= P.Marks ? 1 : 0) + n, 4];
    return [this.phase === P.Home ? 1 : 0, 1];
  }
  get stage(): number {
    return this.phase === P.Marks && this.seen ? 3 : STAGE[this.phase];
  }
  get task() {
    const L = LOT[this.cfg.lot],
      n = this.cfg.notch;
    switch (this.phase) {
      case P.Card:
        return L3(
          'Oberstadt, Pförtnerhaus im Osten: Die Schichtkarte nennt Ladefläche und Plombe.',
          'Upper town, gatehouse in the east: the shift card names the loading area and the seal.',
          'Верхний город, проходная на востоке: в карте смены площадка и пломба.',
        );
      case P.Marks:
        return L3(
          'Lies die Frachtzeichen an Halle 3 (Westen) und Halle 7 (Kaiseite). Die Reihenfolge ist deine Sache.',
          'Read the freight marks at shed 3 (west) and shed 7 (quayside). The order is up to you.',
          'Прочти знаки на складе 3 (запад) и складе 7 (со стороны причала). Порядок любой.',
        );
      case P.Seal:
        return L3(
          `Zollhalle: Nimm die Plombe mit ${n} ${n === 1 ? 'Kerbe' : 'Kerben'}, wie auf der Schichtkarte.`,
          `Customs hall: take the seal with ${n} ${n === 1 ? 'notch' : 'notches'}, as on the shift card.`,
          `Таможня: возьми пломбу с зарубками (${n}), как в карте смены.`,
        );
      case P.Crate:
        return L3(
          `Ladefläche ${L} am Kran: Eine Kiste trägt beide Zeichen. Häng die Plombe daran.`,
          `Loading area ${L} by the crane: one crate bears both marks. Attach the seal.`,
          `Площадка ${L} у крана: на одном ящике оба знака. Повесь пломбу.`,
        );
      case P.Stand:
        return L3(
          'Hinauf zum Kranstand: über den offenen Steg vom Zollhof oder die Eisentreppe im Werkstatthof. Links oder rechts absetzen.',
          'Up to the crane stand: by the open gangway from the customs yard or the iron stairs in the workshop yard. Set the load down left or right.',
          'Наверх к пульту: по мосткам от таможни или по лестнице из мастерских. Поставь груз влево или вправо.',
        );
      case P.Swing:
        return L3('Die Last schwenkt. Bleib in Deckung.', 'The load is swinging. Stay in cover.', 'Груз поворачивается. Укройся.');
    }
    return L3('Das Tor ist frei. Zum Boot am Kai!', 'The gate is clear. To the boat at the quay!', 'Ворота свободны. К катеру!');
  }
  get marks(): Mark[] {
    switch (this.phase) {
      case P.Card:
        return [this.mark('schicht')];
      case P.Marks:
        return [0, 1].filter((i) => !(this.seen & (1 << i))).map((i) => this.mark('mark' + i));
      case P.Seal:
        return [this.mark('plombe1')];
      case P.Crate:
        return [0, 1, 2].map((i) => this.mark('crate' + (i + this.cfg.lot * 3)));
      case P.Stand:
        return [this.mark('left')];
    }
    return [];
  }
  /** Die Reihenfolge der Hallen entscheidet, wo die Streife danach geht. */
  beat(): [number, number][] | null {
    if (this.phase === P.Marks && this.seen)
      return this.first === 0
        ? [
            [-20, -42],
            [4, -22],
            [-31, -22],
            [10, -38],
          ]
        : [
            [-56, -22],
            [-40, -42],
            [-8, -8],
            [-56, 4],
          ];
    if (this.phase === P.Stand || this.phase === P.Swing)
      return [
        [4, -34],
        [12, -10],
        [27, -8],
        [-8, -22],
      ];
    if (this.phase === P.Home)
      return [
        [24, -42],
        [24, -21],
        [27, -8],
        [0, -22],
      ];
    return null;
  }
  prompt(d: DeviceDef): Prompt | null {
    const n = d.name,
      p = this.phase;
    if (n === 'schicht')
      return p === P.Card ? { text: L3('Schichtkarte lesen', 'Read the shift card', 'Прочесть карту смены'), ok: true } : null;
    if (n.startsWith('mark')) {
      if (p === P.Card)
        return {
          text: L3(
            'Zeichen allein nützen nichts. Erst die Schichtkarte',
            'Marks alone are no use. Shift card first',
            'Сначала карта смены',
          ),
          ok: false,
        };
      return p === P.Marks && !(this.seen & (1 << Number(n.slice(-1))))
        ? { text: L3('Frachtzeichen lesen', 'Read the freight mark', 'Прочесть знак'), ok: true }
        : null;
    }
    if (n.startsWith('plombe'))
      return p === P.Seal
        ? { text: L3('Diese Plombe nehmen', 'Take this seal', 'Взять эту пломбу'), ok: true }
        : p < P.Seal
          ? {
              text: L3(
                'Plomben nach Schicht. Welche gilt heute?',
                'Seals by shift. Which one is valid tonight?',
                'Пломбы по сменам. Какая сегодня?',
              ),
              ok: false,
            }
          : null;
    if (n.startsWith('crate')) {
      if (p < P.Crate) return { text: L3('Erst Papiere und Plombe', 'Papers and seal first', 'Сначала документы и пломба'), ok: false };
      return p === P.Crate
        ? { text: L3('Plombe an diese Kiste hängen', 'Attach the seal to this crate', 'Повесить пломбу'), ok: true }
        : null;
    }
    if (n === 'horn')
      return this.hornT >= 0
        ? { text: L3('Die Sirene läuft an', 'The siren is winding up', 'Сирена раскручивается'), ok: false }
        : this.horns < 2
          ? {
              text: L3('Handsirene aufziehen (heult nach 6 s)', 'Wind the hand siren (wails after 6 s)', 'Завести сирену (через 6 с)'),
              ok: true,
            }
          : { text: L3('Die Kurbel ist überdreht', 'The crank is overwound', 'Ручка сорвана'), ok: false };
    if (p === P.Swing) return { text: L3('Der Kran schwenkt', 'The crane is moving', 'Кран поворачивается'), ok: false };
    if (p !== P.Stand)
      return p < P.Stand
        ? { text: L3('Erst die richtige Kiste plombieren', 'Seal the right crate first', 'Сначала опломбируй ящик'), ok: false }
        : null;
    return n === 'left'
      ? {
          text: L3('Last ans Wasser: sperrt die Kaikante', 'Load to the water: blocks the quayside', 'К воде: перекроет причал'),
          ok: true,
        }
      : {
          text: L3('Last an die Straße: sperrt die Osttreppe', 'Load to the road: blocks the east stairs', 'К дороге: перекроет лестницу'),
          ok: true,
        };
  }
  hold(d: DeviceDef): number {
    return d.name === 'left' || d.name === 'right' ? 0.8 : d.name === 'horn' ? 1.2 : 0;
  }
  protected act(d: DeviceDef): boolean {
    const n = d.name,
      i = Number(n.slice(-1));
    if (n === 'schicht') {
      this.sfx('page_0', d, 0.9);
      this.go(P.Marks);
      this.card();
      return true;
    }
    if (n.startsWith('mark')) {
      if (!this.seen) this.first = i;
      this.seen |= 1 << i;
      this.cargo();
      if (this.seen === 3) this.go(P.Seal);
      return true;
    }
    if (n === 'horn') {
      this.horns++;
      this.hornT = 6;
      this.sfx('gear_1', d, 0.9);
      return true;
    }
    if (n.startsWith('plombe')) {
      this.sfx('keys', d, 0.7);
      if (this.cfg.seals[i] !== this.cfg.notch) {
        this.slip(
          d,
          13,
          L3(
            'Falsche Kerben. Die Plombe fällt klirrend zurück ins Blech.',
            'Wrong notches. The seal clatters back into the tin.',
            'Не те зарубки. Пломба со звоном падает в жестянку.',
          ),
        );
        this.sfx('bin_lid', d, 0.8);
        return true;
      }
      this.part('plombe' + i).on = false;
      this.go(P.Crate);
      return true;
    }
    if (n.startsWith('crate')) {
      this.sfx('stamp', d, 0.9);
      if (i === this.cfg.right) {
        this.part('crate' + i).tint = [0.62, 0.2, 0.12];
        this.go(P.Stand);
        return true;
      }
      this.sfx('crate', d, 0.9, 'crate');
      this.slip(
        d,
        15,
        L3(
          'Nicht diese. Die Kiste kippt gegen die nächste, das hallt weit. Fläche und Zeichen stehen in den Taschen (I).',
          'Not this one. It tips against the next, and the sound carries. Area and marks are in your pockets (I).',
          'Не тот. Ящик ударил о соседний, это далеко слышно. Площадка и знаки в карманах (I).',
        ),
      );
      this.cool[d.id] = 10;
      return true;
    }
    this.to = n as 'left' | 'right';
    this.part('L' + n).v = 1;
    this.sfx('lever', d, 1);
    this.swing = 0;
    this.m.noise(d.x, 0, d.z, 17);
    this.go(P.Swing);
    return true;
  }
  private slip(d: DeviceDef, r: number, text: ReturnType<typeof L3>): void {
    this.wrong++;
    this.cool[d.id] = 3;
    this.m.noise(d.x, d.y - 1, d.z, r);
    this.tell(text, 5);
  }
  private show(q: Paper, quiet: boolean): void {
    if (quiet) this.papers.push(q);
    else this.paper(q);
  }
  private card(quiet = false): void {
    const { lot, notch } = this.cfg;
    this.show(
      {
        id: 'card',
        kind: 'note',
        title: L3('Schichtkarte', 'Shift card', 'Карта смены'),
        rows: ['>ПЛОЩАДКА ' + LOT[lot], '#' + notches(notch)],
        note: L3(
          `Heute gilt Ladefläche ${LOT[lot]} und die Plombe mit ${notch} ${notch === 1 ? 'Kerbe' : 'Kerben'}.`,
          `Tonight: loading area ${LOT[lot]} and the seal with ${notch} ${notch === 1 ? 'notch' : 'notches'}.`,
          `Сегодня площадка ${LOT[lot]} и пломба с зарубками: ${notch}.`,
        ),
      },
      quiet,
    );
  }
  private cargo(quiet = false): void {
    const { shape, no } = this.cfg.want;
    this.show(
      {
        id: 'cargo',
        kind: 'cargo',
        title: L3('Frachtzeichen', 'Freight marks', 'Грузовые знаки'),
        rows: [' СКЛАД 3', this.seen & 1 ? '^' + shape : '# ?', ' СКЛАД 7', this.seen & 2 ? '#' + no : '# ?'],
        note:
          this.seen === 3
            ? L3(
                'Gesucht ist die Kiste mit genau dieser Form und dieser Zahl, auf der Ladefläche der Schichtkarte.',
                'Find the crate with exactly this shape and number, in the loading area on the shift card.',
                'Нужен ящик именно с этим знаком и числом, на площадке из карты смены.',
              )
            : L3(
                'Das andere Zeichen steht an der zweiten Halle.',
                'The other mark is at the second shed.',
                'Второй знак на другом складе.',
              ),
      },
      quiet,
    );
  }
  // ------------------------------------------------ Zwei Beamte
  private other(E: Militia): Militia | null {
    return this.m.foes.find((q) => q !== E) ?? null;
  }
  update(dt: number): void {
    super.update(dt);
    const { player: p, foes, time } = this.m;
    if (time < 0.1 && this.phase < P.Swing) this.place('gate');
    if (this.hornT >= 0) {
      this.hornT -= dt;
      if (this.hornT < 0) this.wail();
    }
    if (this.swing >= 0) {
      this.swing += dt;
      const u = Math.min(1, this.swing / SWING),
        [ax, az] = CRANE.gate,
        [bx, bz] = CRANE[this.to],
        lift = smooth(0, 0.22, u) * 3.4 - smooth(0.78, 1, u) * 3.4,
        // Bogen um den Mast statt gerader Strecke
        a0 = Math.atan2(az - CRANE.z, ax - CRANE.x),
        a1 = Math.atan2(bz - CRANE.z, bx - CRANE.x),
        r0 = Math.hypot(ax - CRANE.x, az - CRANE.z),
        r1 = Math.hypot(bx - CRANE.x, bz - CRANE.z),
        k = smooth(0.2, 0.8, u),
        a = a0 + (a1 - a0) * k,
        r = r0 + (r1 - r0) * k;
      this.aim(CRANE.x + Math.cos(a) * r, CRANE.z + Math.sin(a) * r, lift);
      if (u > 0.25 && this.swing - dt <= SWING * 0.25) this.m.gate(this.barriers.gate, true);
      if (u >= 1) {
        // Steht jemand unter der Last? Dann wartet sie, bis der Platz frei ist
        const under = [p, ...foes.filter((e) => e.visible), this.m.friend].some((q) => Math.hypot(q.x - bx, q.z - bz) < 2.8 && q.y < 2);
        if (under) {
          this.swing = SWING * 0.79;
          this.aim(bx, bz, 3);
        } else {
          this.swing = -1;
          this.place(this.to);
          this.sfx('crate', { x: bx, y: 1, z: bz }, 1.2, 'crate');
          this.go(P.Home);
        }
      }
    }
    if (foes.length < 2 || this.stage < 1) return;
    // --- Meldung: wer ihn wirklich sieht, gibt den Ort durch. Sie kommt erst nach zwei Sekunden an und veraltet
    const A = foes.find((e) => e.state === 'CHASE' && e.sinceSeen < 0.4);
    this.quietT -= dt;
    if (A && !this.due && this.quietT <= 0) {
      this.due = { t: time + 2, x: p.x, y: p.y, z: p.z, by: A };
      this.quietT = 8;
    }
    // Wer den Meldenden rechtzeitig blendet, kappt die Leitung
    if (this.due && this.due.by.state === 'STUNNED') {
      this.due = null;
      this.cut++;
      this.tell(
        L3(
          'Der Funkspruch bricht ab. Der andere weiß von nichts.',
          'The call breaks off. The other one knows nothing.',
          'Доклад оборвался. Второй ничего не знает.',
        ),
        4,
      );
    }
    if (this.due && time >= this.due.t) {
      const d = this.due,
        B = this.other(d.by)!;
      this.due = null;
      this.report = { ...d, t: time };
      this.m.emit({ k: 'act', id: 'rad_static_1', x: d.by.x, y: d.by.y + 1.4, z: d.by.z, gain: 0.8, cue: 'report' });
      this.m.say('JAG_01', 'miliz', d.by);
      this.learn();
      // Der zweite sichert das Tor, auf das der Gemeldete zulief: aus Ort und Richtung im Moment der Meldung
      const T = (this.n.cuts ?? []).map((q) => this.node(q)),
        gx = d.x + p.vx * 4,
        gz = d.z + p.vz * 4,
        q = T.sort((a, b) => Math.hypot(a.x - gx, a.z - gz) - Math.hypot(b.x - gx, b.z - gz)).find(
          (c) => Math.hypot(c.x - d.x, c.z - d.z) > 9,
        );
      if (q && B.hold(q, d)) {
        this.holder = B;
        this.gateAt = q;
      }
    }
    if (this.report && time - this.report.t > STALE) this.report = null;
    if (this.holder && this.holder.state !== 'AMBUSH') this.holder = null;
    // --- Wer den einen gerade geblendet oder abgeschuettelt hat, bekommt eine Atempause vor dem anderen
    foes.forEach((E, i) => {
      const hot = E.dangerous && E.state !== 'STUNNED';
      if (this.hot[i] && !hot) {
        const B = this.other(E)!;
        if (!B.dangerous) B.grace = Math.max(B.grace, RELIEF);
        this.quietT = Math.max(this.quietT, RELIEF);
      }
      this.hot[i] = hot;
    });
    // --- Nie zwei Zugriffe zugleich: jagt der eine aus der Naehe, haelt sich der andere heraus und macht Platz
    for (const E of foes) {
      const B = this.other(E)!;
      if (!E.dangerous || E.dist(p) > 15 || (B.dangerous && B.dist(p) < E.dist(p))) continue;
      B.grace = Math.max(B.grace, 0.4);
      if (B.dist(p) < 6 && B.visible && B.state !== 'STUNNED') {
        // Fluchtkorridor: der Sichernde weicht zu einem Posten aus, der vom Spieler wegfuehrt
        const away = [...this.m.level.b.watch]
          .filter((q) => Math.hypot(q.x - p.x, q.z - p.z) > 14)
          .sort((a, b) => Math.hypot(a.x - B.x, a.z - B.z) - Math.hypot(b.x - B.x, b.z - B.z))[0];
        if (away && time - this.yieldT > 3) {
          this.yieldT = time;
          B.pardon(5);
          B.hold(away, p);
        }
      }
    }
  }
  /** Die Sirene zieht genau einen an: den naeheren, der gerade niemanden jagt. */
  private wail(): void {
    const d = this.dev('horn'),
      E = [...this.m.foes].filter((e) => !e.dangerous && !e.closed).sort((a, b) => a.dist(d) - b.dist(d))[0];
    this.m.emit({ k: 'horn', x: d.x, y: 2, z: d.z, dur: 4 });
    if (E && this.horns < 3) {
      E.tell('alarm', d.x + 1.2, 0.2, d.z + 1);
      this.lured++;
    }
  }
  /** Zeile fuer die Ergebnisakte */
  result() {
    if (this.cut)
      return L3(
        'Meldung zwischen den Beamten verhindert: ' + this.cut,
        'Calls between the officers cut: ' + this.cut,
        'Сорвано докладов: ' + this.cut,
      );
    if (this.lured)
      return L3('Mit der Sirene weggelockt: ' + this.lured, 'Lured away with the siren: ' + this.lured, 'Отвлечено сиреной: ' + this.lured);
    return this.to === 'left'
      ? L3('Last ans Wasser gesetzt', 'Load set down by the water', 'Груз поставлен к воде')
      : L3('Last an die Straße gesetzt', 'Load set down by the road', 'Груз поставлен к дороге');
  }
  get motor() {
    return this.swing >= 0 ? { id: 'loop_crane' as const, x: CRANE.x, y: 8, z: CRANE.z } : null;
  }
  private yieldT = -9;
  private hot = [false, false];
  sign(): RuleSign | null {
    const t = this.report ? this.m.time - this.report.t : 99;
    return t < 6 ? { key: 'rule.report', v: 1 - t / 6, good: false } : null;
  }
  fact(name: string): boolean {
    const H = this.holder,
      q = this.gateAt;
    return name === 'atGate' && !!H && !!q && Math.hypot(H.x - q.x, H.z - q.z) < 7;
  }
  next(): Next {
    const id = (n: string): Next => ({ device: this.dev(n).id });
    switch (this.phase) {
      case P.Card:
        return id('schicht');
      case P.Marks:
        return id('mark' + (this.seen & 1 ? 1 : this.seen & 2 ? 0 : this.m.seed % 3 ? 0 : 1));
      case P.Seal:
        return id('plombe' + this.cfg.seals.indexOf(this.cfg.notch));
      case P.Crate:
        return id('crate' + this.cfg.right);
      case P.Stand:
        return id((this.m.seed >> 1) % 2 ? 'left' : 'right');
    }
    return null;
  }
  protected pack(): Record<string, number> {
    return {
      ver: 2,
      seen: this.seen,
      first: this.first,
      wrong: this.wrong,
      to: this.to === 'left' ? 0 : 1,
      horns: this.horns,
      cut: this.cut,
      lured: this.lured,
    };
  }
  /** 0.13: Zeichen, Kiste, Hebel, Schwenk, Heimweg. Schichtkarte und Plombe gab es noch nicht. */
  protected upgrade(s: MissionSave): MissionSave {
    if (s.v.ver === 2) return s;
    const seen = (s.v.seen ?? 0) & 3,
      step = s.step === 0 ? (seen ? P.Marks : P.Card) : ([P.Seal, P.Stand, P.Swing, P.Home][s.step - 1] ?? P.Home);
    return { step, v: { ver: 2, seen, wrong: s.v.wrong ?? 0, to: s.v.to ?? 0 } };
  }
  protected unpack(v: Record<string, number>): void {
    this.seen = this.phase >= P.Seal ? 3 : (v.seen ?? 0) & 3;
    this.first = v.first ? 1 : 0;
    this.wrong = v.wrong ?? 0;
    this.horns = v.horns ?? 0;
    this.cut = v.cut ?? 0;
    this.lured = v.lured ?? 0;
    this.to = v.to ? 'right' : 'left';
    if (this.phase >= P.Marks) this.card(true);
    if (this.seen) this.cargo(true);
    if (this.phase >= P.Crate) this.part('plombe' + this.cfg.seals.indexOf(this.cfg.notch)).on = false;
    if (this.phase >= P.Stand) this.part('crate' + this.cfg.right).tint = [0.62, 0.2, 0.12];
    if (this.phase === P.Swing) this.phase = P.Home;
    this.place(this.phase >= P.Home ? this.to : 'gate');
    if (this.phase >= P.Home) this.part('L' + this.to).v = 1;
  }
}
