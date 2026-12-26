import type { Militia } from '../../enemies/militia';
import { smooth } from '../../engine/math';
import { L3, Mission, type Mark, type MissionHost, type Next, type Prompt } from '../../gameplay/mission';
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
/** Wie alt eine Funkmeldung hoechstens sein darf, damit sie noch etwas gilt */
const STALE = 12;
const SWING = 9;
/** So lange laesst der zweite Beamte einen in Ruhe, nachdem man dem ersten entkommen ist */
export const RELIEF = 15;
export class Odesa extends Mission {
  readonly want: { shape: Shape; no: string };
  /** Aufdruck der vier Kisten; genau eine traegt beide Zeichen */ readonly crates: { shape: Shape; no: string }[];
  readonly right: number;
  private seen = 0;
  private swing = -1;
  private to: 'left' | 'right' = 'left';
  private barriers: { gate: number; left: number; right: number };
  private wrong = 0;
  /** Letzte Funkmeldung: Ort zur Sendezeit; sie veraltet */ report: { x: number; y: number; z: number; t: number; by: Militia } | null =
    null;
  private due: { t: number; x: number; y: number; z: number; by: Militia } | null = null;
  private quietT = 0;
  private holder: Militia | null = null;
  private gateAt: { x: number; y: number; z: number } | null = null;
  constructor(m: MissionHost, n: NightDef, v: Variant, seed: number) {
    super(m, n, v, seed);
    const s = seed >>> 2,
      a = SHAPES[s % 4],
      b = SHAPES[(s + 1 + ((s >> 3) % 3)) % 4],
      N = ['14', '27', '41', '72'],
      x = N[(s >> 1) % 4],
      y = N[((s >> 1) + 1 + ((s >> 4) % 3)) % 4];
    this.want = { shape: a, no: x };
    this.right = (s >> 2) % 4;
    const rest = [
      { shape: a, no: y },
      { shape: b, no: x },
      { shape: b, no: y },
    ];
    this.crates = [0, 1, 2, 3].map((i) => (i === this.right ? this.want : rest.shift()!));
    const D = m.level.b.doors.filter((q) => q.locked === 'gate');
    this.barriers = { gate: D[0].id, left: D[1].id, right: D[2].id };
    for (let i = 0; i < 4; i++) {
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
        text: ['^' + this.crates[i].shape, this.crates[i].no],
      });
    }
    // Tafeln an den Hallen: eine zeigt die Form, die andere die Zahl
    for (const i of [0, 1]) {
      const d = this.dev('mark' + i);
      this.parts.push({
        id: 'plate' + i,
        kind: 'panel',
        x: d.x - Math.sin(d.yaw) * 0.02,
        y: d.y + 0.05,
        z: d.z - Math.cos(d.yaw) * 0.02,
        yaw: d.yaw,
        v: 0,
        on: true,
        w: 1.1,
        h: 1.05,
        text: ['ГРУЗ', i ? '#' + this.want.no : '^' + this.want.shape],
      });
    }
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
      w = this.phase < 3 ? 'gate' : this.to;
    if (this.swing >= 0) return door === B.gate || door === B[this.to];
    return door === B[w];
  }
  get unit() {
    return this.phase === 0
      ? L3('Frachtzeichen', 'Freight marks', 'Знаки')
      : this.phase === 1
        ? L3('Kiste', 'Crate', 'Ящик')
        : L3('Kran', 'Crane', 'Кран');
  }
  get count(): [number, number] {
    return this.phase === 0 ? [this.seen ? 1 : 0, 2] : [this.phase >= 4 ? 1 : 0, 1];
  }
  get stage(): number {
    return this.phase === 0 ? (this.seen ? 4 : this.m.time > 12 ? 1 : 0) : [0, 7, 8, 8, 9][this.phase];
  }
  get task() {
    if (this.phase === 0)
      return L3(
        'Lies die Frachtzeichen an Halle 3 und Halle 7.',
        'Read the freight marks at sheds 3 and 7.',
        'Прочти знаки на складах 3 и 7.',
      );
    if (this.phase === 1)
      return L3(
        'Eine Kiste am Kran trägt beide Zeichen. Markier sie.',
        'One crate at the crane bears both marks. Tag it.',
        'На одном ящике у крана оба знака. Пометь его.',
      );
    if (this.phase <= 3)
      return L3(
        'Zieh den Kranhebel: links oder rechts. Die Last versperrt dort den Weg.',
        'Pull the crane lever: left or right. The load will block that side.',
        'Потяни рычаг: влево или вправо. Груз перекроет ту сторону.',
      );
    return L3('Das Tor ist frei. Zum Boot am Kai!', 'The gate is clear. To the boat at the quay!', 'Ворота свободны. К катеру!');
  }
  get marks(): Mark[] {
    if (this.phase === 0) return [0, 1].filter((i) => !(this.seen & (1 << i))).map((i) => this.mark('mark' + i));
    if (this.phase === 1) return [0, 1, 2, 3].map((i) => this.mark('crate' + i));
    return this.phase === 2 ? [this.mark('left')] : [];
  }
  prompt(d: DeviceDef): Prompt | null {
    const n = d.name;
    if (n.startsWith('mark'))
      return this.phase === 0 && !(this.seen & (1 << Number(n.slice(-1))))
        ? { text: L3('Frachtzeichen lesen', 'Read the freight mark', 'Прочесть знак'), ok: true }
        : null;
    if (n.startsWith('crate')) {
      if (this.phase === 0)
        return { text: L3('Erst die Zeichen vergleichen', 'Compare the marks first', 'Сначала сверь знаки'), ok: false };
      return this.phase === 1 ? { text: L3('Diese Kiste markieren', 'Tag this crate', 'Пометить ящик'), ok: true } : null;
    }
    if (this.phase === 3) return { text: L3('Der Kran schwenkt', 'The crane is moving', 'Кран поворачивается'), ok: false };
    if (this.phase !== 2)
      return this.phase < 2
        ? { text: L3('Erst die richtige Kiste markieren', 'Tag the right crate first', 'Сначала пометь ящик'), ok: false }
        : null;
    return n === 'left'
      ? {
          text: L3('Last zum Wasser schwenken (Kaiweg zu)', 'Swing to the water (quay path blocked)', 'К воде (перекроет причал)'),
          ok: true,
        }
      : {
          text: L3('Last zur Halle schwenken (Hallengasse zu)', 'Swing to the shed (shed lane blocked)', 'К складу (перекроет проезд)'),
          ok: true,
        };
  }
  hold(d: DeviceDef): number {
    return d.name === 'left' || d.name === 'right' ? 0.8 : 0;
  }
  protected act(d: DeviceDef): boolean {
    const n = d.name,
      i = Number(n.slice(-1));
    if (n.startsWith('mark')) {
      this.seen |= 1 << i;
      this.cargo();
      if (this.seen === 3) this.go(1);
      return true;
    }
    if (n.startsWith('crate')) {
      this.sfx('stamp', d, 0.9);
      if (i === this.right) {
        this.part('crate' + i).tint = [0.62, 0.2, 0.12];
        this.go(2);
        return true;
      }
      this.wrong++;
      this.cool[d.id] = 10;
      this.sfx('crate', d, 0.9, 'crate');
      this.m.noise(d.x, d.y - 1, d.z, 15);
      this.tell(
        L3(
          'Nicht diese. Die Kiste kippt gegen die nächste, das hallt weit.',
          'Not this one. It tips against the next, and the sound carries.',
          'Не тот. Ящик ударил о соседний, и это далеко слышно.',
        ),
        5,
      );
      return true;
    }
    this.to = n as 'left' | 'right';
    this.part('L' + n).v = 1;
    this.sfx('lever', d, 1);
    this.swing = 0;
    this.m.noise(d.x, d.y - 1, d.z, 17);
    this.go(3);
    return true;
  }
  private cargo(quiet = false): void {
    const { shape, no } = this.want,
      P = {
        id: 'cargo',
        kind: 'cargo' as const,
        title: L3('Frachtzeichen', 'Freight marks', 'Грузовые знаки'),
        rows: [' СКЛАД 3', this.seen & 1 ? '^' + shape : '# ?', ' СКЛАД 7', this.seen & 2 ? '#' + no : '# ?'],
        note:
          this.seen === 3
            ? L3(
                'Gesucht ist die Kiste mit genau dieser Form und dieser Zahl.',
                'Find the crate with exactly this shape and this number.',
                'Нужен ящик именно с этим знаком и этим числом.',
              )
            : L3(
                'Das andere Zeichen steht an der zweiten Halle.',
                'The other mark is at the second shed.',
                'Второй знак на другом складе.',
              ),
      };
    if (quiet) this.papers.push(P);
    else this.paper(P);
  }
  // ------------------------------------------------ Zwei Beamte
  private other(E: Militia): Militia | null {
    return this.m.foes.find((q) => q !== E) ?? null;
  }
  update(dt: number): void {
    super.update(dt);
    const { player: p, foes, time } = this.m;
    if (time < 0.1 && this.phase < 3) this.place('gate');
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
          this.go(4);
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
    if (this.phase === 0) return id('mark' + (this.seen & 1 ? 1 : 0));
    if (this.phase === 1) return id('crate' + this.right);
    return this.phase === 2 ? id(this.m.seed % 2 ? 'left' : 'right') : null;
  }
  protected pack(): Record<string, number> {
    return { seen: this.seen, wrong: this.wrong, to: this.to === 'left' ? 0 : 1 };
  }
  protected unpack(v: Record<string, number>): void {
    this.seen = this.phase >= 1 ? 3 : (v.seen ?? 0) & 3;
    this.wrong = v.wrong ?? 0;
    this.to = v.to ? 'right' : 'left';
    if (this.seen) this.cargo(true);
    if (this.phase >= 2) this.part('crate' + this.right).tint = [0.62, 0.2, 0.12];
    if (this.phase === 3) this.phase = 4;
    this.place(this.phase >= 4 ? this.to : 'gate');
    if (this.phase >= 4) this.part('L' + this.to).v = 1;
  }
}
