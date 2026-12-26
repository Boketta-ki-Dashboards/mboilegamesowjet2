import { smooth } from '../../engine/math';
import { L3, Mission, type Mark, type MissionHost, type Next, type Prompt } from '../../gameplay/mission';
import type { Civilian } from '../../gameplay/civilians';
import type { NightDef, Variant } from '../../gameplay/night';
import type { RuleSign } from '../../gameplay/rules';
import { SHAPES, type Shape } from '../../ui/shapes';
import type { DeviceDef } from '../../world/builder';

/** Warnzeit zwischen den Stockschlaegen und dem geschlossenen Gitter */
export const WARN = 4.6;
/** Ruhe zwischen zwei Gittern */
const PAUSE = 26;
type Gate = { id: number; x: number; z: number; v: number; shut: boolean };
export class Tashkent extends Mission {
  readonly want: Shape;
  /** Muster ueber den vier Marktzeilen, Reihenfolge je Startwert */ readonly rows: Shape[];
  readonly row: number;
  readonly grids: Gate[];
  private next_ = 34;
  private falling: { g: Gate; t: number } | null = null;
  /** Gitter, das er als Naechstes herunterziehen will */ private aimed = -1;
  private wrong = 0;
  private closed = 0;
  /** Wie oft ein Gitter wegen einer Person oder fehlendem Weg offen blieb (Pruefwert) */ spared = 0;
  constructor(m: MissionHost, n: NightDef, v: Variant, seed: number) {
    super(m, n, v, seed);
    const s = seed >>> 3,
      R = [...SHAPES];
    for (let i = 3; i > 0; i--) {
      const j = (s >> i) % (i + 1);
      [R[i], R[j]] = [R[j], R[i]];
    }
    this.rows = R;
    this.row = s % 4;
    this.want = R[this.row];
    this.grids = m.level.b.doors.filter((q) => q.locked === 'gate').map((q) => ({ id: q.id, x: q.x, z: q.z, v: 0, shut: false }));
    this.grids.forEach((g, i) => {
      const d = m.level.b.doors[g.id];
      this.parts.push({
        id: 'grid' + i,
        kind: 'shutter',
        x: d.x,
        y: d.y,
        z: d.z,
        yaw: d.yaw,
        v: 0,
        on: true,
        w: d.w,
        h: 2.9,
        tint: [0.42, 0.44, 0.44],
      });
    });
    for (let i = 0; i < 4; i++) {
      const d = this.dev('row' + i);
      this.parts.push(
        { id: 'flag' + i, kind: 'cloth', x: d.x, y: d.y + 2.05, z: d.z + 0.1, yaw: 0, v: 0, on: true, w: 2.6, h: 0.9, text: [R[i]] },
        { id: 'pack' + i, kind: 'parcel', x: d.x, y: d.y - 0.26, z: d.z - 0.32, yaw: 0.1 * i, v: 0, on: true, text: [R[i]] },
      );
    }
    const h = this.dev('trader');
    this.parts.push({
      id: 'strip',
      kind: 'cloth',
      x: h.x - 0.5,
      y: h.y + 0.1,
      z: h.z - 0.42,
      yaw: 0,
      v: 0,
      on: true,
      w: 0.9,
      h: 0.5,
      text: [this.want],
    });
    for (const g of this.grids) m.gate(g.id, true);
  }
  get unit() {
    return this.phase === 0
      ? L3('Stoffstreifen', 'Cloth strip', 'Лоскут')
      : this.phase === 1
        ? L3('Paket', 'Parcel', 'Свёрток')
        : L3('Fahrschein', 'Ticket', 'Билет');
  }
  get count(): [number, number] {
    return [this.phase >= 4 ? 1 : 0, 1];
  }
  get stage(): number {
    return this.phase === 0 ? (this.m.time > 14 ? 1 : 0) : [0, 4, 7, 8, 9][this.phase];
  }
  get task() {
    if (this.phase === 0)
      return L3(
        'Frag die Händlerin am Brunnen nach dem Paket.',
        'Ask the trader by the fountain about the parcel.',
        'Спроси торговку у фонтана о свёртке.',
      );
    if (this.phase === 1)
      return L3(
        'Dasselbe Muster hängt über einer Marktzeile. Hol dort das Paket.',
        'The same pattern hangs over one market aisle. Get the parcel there.',
        'Такой же узор висит над одним рядом. Возьми там свёрток.',
      );
    if (this.phase <= 3)
      return L3(
        'Tausch das Paket am Ostausgang gegen den Fahrschein.',
        'Trade the parcel for a ticket at the east exit.',
        'Обменяй свёрток на билет у восточного выхода.',
      );
    return L3('Zum letzten Trolleybus!', 'To the last trolleybus!', 'К последнему троллейбусу!');
  }
  get marks(): Mark[] {
    if (this.phase === 0) return [this.mark('trader')];
    if (this.phase === 1) return [0, 1, 2, 3].map((i) => this.mark('row' + i));
    return this.phase <= 3 ? [this.mark('booth')] : [];
  }
  prompt(d: DeviceDef): Prompt | null {
    const n = d.name;
    if (n === 'trader')
      return this.phase === 0 ? { text: L3('Stoffstreifen nehmen', 'Take the cloth strip', 'Взять лоскут'), ok: true } : null;
    if (n.startsWith('row')) {
      if (this.phase === 0) return { text: L3('Erst das Muster kennen', 'Learn the pattern first', 'Сначала узнай узор'), ok: false };
      return this.phase === 1 ? { text: L3('Paket nehmen', 'Take the parcel', 'Взять свёрток'), ok: true } : null;
    }
    if (n === 'booth')
      return this.phase >= 1 && this.phase <= 3
        ? this.phase === 1
          ? { text: L3('Erst das Paket holen', 'Fetch the parcel first', 'Сначала принеси свёрток'), ok: false }
          : { text: L3('Paket gegen Fahrschein tauschen', 'Trade the parcel for a ticket', 'Обменять на билет'), ok: true }
        : null;
    return null;
  }
  protected act(d: DeviceDef): boolean {
    const n = d.name,
      i = Number(n.slice(-1));
    if (n === 'trader') {
      this.part('strip').on = false;
      this.sfx('paper_wrap', d, 0.6);
      this.strip();
      this.go(1);
      return true;
    }
    if (n === 'booth') {
      this.sfx('punch', d, 1);
      this.pass();
      this.go(4);
      return true;
    }
    if (i === this.row) {
      this.part('pack' + i).on = false;
      this.sfx('paper_wrap', d, 1);
      this.go(2);
      return true;
    }
    // Falsche Zeile: das Paket gehoert jemandem, Blechdosen fallen
    this.wrong++;
    this.cool[d.id] = 12;
    this.sfx('bin_lid', d, 1.1, 'clank');
    this.m.noise(d.x, d.y - 1, d.z, 15);
    this.tell(
      L3(
        'Falsches Muster. Blechdosen scheppern über den Boden.',
        'Wrong pattern. Tins clatter across the floor.',
        'Не тот узор. По полу гремят банки.',
      ),
      5,
    );
    return true;
  }
  private strip(quiet = false): void {
    const P = {
      id: 'strip',
      kind: 'cloth' as const,
      title: L3('Stoffstreifen', 'Cloth strip', 'Лоскут'),
      rows: ['^' + [this.want, this.want, this.want].join(), '^' + [this.want, this.want, this.want].join()],
      note: L3(
        'Achte auf die Form. Dieselbe hängt über der richtigen Zeile.',
        'Look at the shape. The same one hangs over the right aisle.',
        'Смотри на форму. Такая же висит над нужным рядом.',
      ),
    };
    if (quiet) this.papers.push(P);
    else this.paper(P);
  }
  private pass(quiet = false): void {
    const P = {
      id: 'pass',
      kind: 'ticket' as const,
      title: L3('Fahrschein', 'Ticket', 'Билет'),
      rows: [' ТОШКЕНТ', '#4', '!ПОСЛЕДНИЙ РЕЙС'],
      note: L3('Trolleybus 4, letzte Fahrt.', 'Trolleybus 4, last run.', 'Троллейбус 4, последний рейс.'),
    };
    if (quiet) this.papers.push(P);
    else this.paper(P);
  }
  // ------------------------------------------------ Rollgitter
  shut(door: number): boolean {
    const g = this.grids.find((q) => q.id === door);
    return !!g && (g.shut || this.falling?.g === g);
  }
  /**
   * Bleibt alles erreichbar, wenn dieses Gitter zugeht? Flutfuellung ab dem Spieler ueber das wirkliche Wegenetz: Mischa,
   * Paket, Tauschstelle, Aufseher und Ausgang muessen darin liegen. Personen unter dem Gitter verbieten es sofort.
   */
  safe(g: Gate): boolean {
    const L = this.m.level,
      N = L.nav,
      p = this.m.player,
      all = [p, this.m.friend, ...this.m.foes.filter((e) => e.visible), ...this.m.civ.list],
      d = L.b.doors[g.id];
    if (all.some((q) => Math.abs(q.y - d.y) < 2 && Math.hypot(q.x - g.x, q.z - g.z) < d.w / 2 + 0.9)) return false;
    const shut = (n: number): boolean => N.door[n] >= 0 && (N.door[n] === g.id || this.shut(N.door[n])),
      s = N.nearest(p.x, p.y, p.z, 2.5);
    if (s < 0) return false;
    const seen = new Uint8Array(N.size),
      q = [s];
    seen[s] = 1;
    for (let i = 0; i < q.length; i++)
      for (let k = 0; k < 8; k++) {
        const m = N.link[q[i] * 8 + k];
        if (m >= 0 && !seen[m] && !shut(m)) {
          seen[m] = 1;
          q.push(m);
        }
      }
    const need: { x: number; y: number; z: number }[] = [
      this.m.friend,
      ...this.m.foes.filter((e) => e.visible),
      ...(this.phase <= 1 ? [0, 1, 2, 3].map((i) => this.stand('row' + i)) : []),
      ...(this.phase === 0 ? [this.stand('trader')] : []),
      this.stand('booth'),
      L.b.exit,
    ];
    return need.every((t) => {
      const n = N.nearest(t.x, t.y, t.z, 3);
      return n < 0 || seen[n] === 1;
    });
  }
  private stand(name: string): { x: number; y: number; z: number } {
    const d = this.dev(name);
    return {
      x: d.x + Math.sin(d.yaw) * 1.1,
      y: this.m.level.b.col.ground(d.x + Math.sin(d.yaw) * 1.1, d.z + Math.cos(d.yaw) * 1.1, d.y).y,
      z: d.z + Math.cos(d.yaw) * 1.1,
    };
  }
  update(dt: number): void {
    super.update(dt);
    const { enemy: E, time, player: p } = this.m;
    if (!this.host && time > 0.05) {
      // Die Haendlerin steht hinter ihrem Tisch; nach dem Gespraech bleibt sie bei ihren Stoffen
      const d = this.dev('trader'),
        y = this.m.level.b.baseH(d.x, d.z);
      this.host = this.m.civ.actor('woman', { x: d.x - 0.5, y, z: d.z - 1.35 });
      Object.assign(this.host, { yaw: 0, t: 1e6 });
    }
    if (this.phase === 2) {
      const d = this.dev('booth');
      if (Math.hypot(p.x - d.x, p.z - d.z) < 14 || (this.m.friend.following && Math.hypot(p.x - d.x, p.z - d.z) < 26)) this.go(3);
    }
    for (const [i, g] of this.grids.entries()) this.part('grid' + i).v = g.v;
    if (this.falling) {
      const F = this.falling;
      F.t += dt;
      // Zwei Schlaege mit dem Stock, dann laeuft das Gitter herunter
      F.g.v = smooth(1.5, WARN, F.t) * 0.96;
      if (F.t < WARN) return;
      if (!this.safe(F.g)) {
        // Jemand steht darunter oder der Weg waere zu: es faehrt wieder hoch und bleibt offen
        this.spared++;
        F.g.v = 0;
        this.falling = null;
        this.next_ = time + 9;
        this.sfx('shutter', { x: F.g.x, y: 2, z: F.g.z }, 0.7);
        return;
      }
      F.g.v = 1;
      F.g.shut = true;
      this.m.gate(F.g.id, false);
      this.closed++;
      this.falling = null;
      this.next_ = time + PAUSE - this.closed * 2;
      this.aimed = -1;
      return;
    }
    if (this.stage < 1 || time < this.next_ || this.phase >= 4 || !E.visible) return;
    if (this.aimed < 0) {
      // Naechstes offenes Gitter in seiner Naehe, das niemanden einsperrt
      const L = this.grids.map((g, i) => ({ g, i })).filter((q) => !q.g.shut && this.safe(q.g));
      if (!L.length) {
        this.next_ = time + 12;
        return;
      }
      L.sort((a, b) => Math.hypot(a.g.x - E.x, a.g.z - E.z) - Math.hypot(b.g.x - E.x, b.g.z - E.z));
      this.aimed = L[0].i;
      return;
    }
    const g = this.grids[this.aimed];
    if (E.state === 'PATROL' || E.state === 'WATCH' || E.state === 'FOLLOW') {
      if (Math.hypot(E.x - g.x, E.z - g.z) > 4.2) {
        if (E.state !== 'FOLLOW' || E.lead === 'radio') {
          if (time > this.walkT) {
            this.walkT = time + 5;
            E.tell('radio', g.x, this.m.level.b.baseH(g.x, g.z) + 0.2, g.z);
          }
        }
        // Kommt er nicht hin, versucht er es spaeter an einem anderen Gitter
        if (time > this.next_ + 30) {
          this.aimed = -1;
          this.next_ = time + 6;
        }
        return;
      }
      if (!this.safe(g)) {
        this.spared++;
        this.aimed = -1;
        this.next_ = time + 7;
        return;
      }
      this.falling = { g, t: 0 };
      E.point(g.x, g.z, 2.4);
      this.sfx('knock', { x: E.x, y: E.y + 1, z: E.z }, 1.5, 'stick');
      this.sfx('shutter', { x: g.x, y: 2.4, z: g.z }, 1.2);
      this.learn();
    }
  }
  private host: Civilian | null = null;
  private walkT = 0;
  sign(): RuleSign | null {
    return this.falling ? { key: 'rule.shutter', v: 1 - this.falling.t / WARN, good: false } : null;
  }
  /** Schlussbild: alle Gitter unten, dann hebt sich im geschlossenen Markt ein einziges. */
  epilogue(t: number): void {
    this.grids.forEach((_, i) => (this.part('grid' + i).v = i === 3 && t > 8 ? 1 - smooth(8, 10.6, t) * 0.8 : 1));
  }
  fact(name: string): boolean {
    if (name === 'closing') return !!this.falling || (this.aimed >= 0 && this.closed < this.grids.length);
    return name === 'awning';
  }
  next(): Next {
    const id = (n: string): Next => ({ device: this.dev(n).id });
    return this.phase === 0 ? id('trader') : this.phase === 1 ? id('row' + this.row) : this.phase <= 3 ? id('booth') : null;
  }
  protected pack(): Record<string, number> {
    return { wrong: this.wrong, shut: this.grids.reduce((a, g, i) => a | (g.shut ? 1 << i : 0), 0) };
  }
  protected unpack(v: Record<string, number>): void {
    this.wrong = v.wrong ?? 0;
    this.grids.forEach((g, i) => {
      g.shut = !!((v.shut ?? 0) & (1 << i));
      g.v = g.shut ? 1 : 0;
      this.m.gate(g.id, !g.shut);
      if (g.shut) this.closed++;
    });
    if (this.phase === 3) this.phase = 2;
    this.part('strip').on = this.phase < 1;
    if (this.phase >= 1) this.strip(true);
    if (this.phase >= 2) this.part('pack' + this.row).on = false;
    if (this.phase >= 4) this.pass(true);
  }
}
