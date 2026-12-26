import { clamp } from '../../engine/math';
import type { Militia } from '../../enemies/militia';
import { L3, Mission, type Mark, type MissionHost, type Next, type Paper, type Prompt } from '../../gameplay/mission';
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
/** Zimmer: A unten, B oben, C das gesuchte. Welche es sind, bestimmt der Startwert. */
const SETS: [number, number, number][] = [
  [103, 202, 207],
  [106, 205, 208],
  [103, 205, 208],
  [106, 202, 207],
];
export const ROOMS = [103, 106, 202, 205, 207, 208];
export class Sochi extends Mission {
  readonly rooms: [number, number, number];
  /** Zugezogene Vorhaenge, Bit je Vorhang */ private drawn = [false, false, false, false];
  private half = 0;
  private seenT = 0;
  private lastSeen = -99;
  private scan = 0;
  private call = 40;
  private tidy = 0;
  constructor(m: MissionHost, n: NightDef, v: Variant, seed: number) {
    super(m, n, v, seed);
    const [A, B, C] = (this.rooms = SETS[(seed >>> 3) % SETS.length]),
      b = m.level.b,
      D = (q: string): DeviceDef => this.dev(q),
      board = D('board');
    // Schluesselbrett: 2 x 8 Haken; die belegten sind leer, der dritte hat nicht einmal ein Schild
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
          on: no !== A && no !== B && no !== C,
          text: [String(no)],
        });
      }
    for (const [i, no] of [A, B].entries()) {
      const d = D('desk' + no);
      this.parts.push({ id: 'half' + i, kind: 'sheet', x: d.x, y: d.y - 0.05, z: d.z, yaw: d.yaw + 0.3, v: 0, on: true, w: 0.2, d: 0.28 });
    }
    const k = D('desk' + C);
    this.parts.push({ id: 'book', kind: 'book', x: k.x, y: k.y - 0.06, z: k.z, yaw: k.yaw + 0.2, v: 0, on: true });
    for (let i = 0; i < 4; i++) {
      const d = D('curtain' + i),
        q = b.col.boxes[this.cloth(i)];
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
      void d;
    }
  }
  private cloth(i: number): number {
    return this.m.level.b.col.boxes.findIndex((q) => q.tag === 'curtain' + i);
  }
  get unit() {
    return this.phase === 0
      ? L3('Schlüsselbrett', 'Key board', 'Щит')
      : this.phase === 1
        ? L3('Bogen', 'Form', 'Лист')
        : L3('Gästebuch', 'Guest book', 'Книга');
  }
  get count(): [number, number] {
    return this.phase === 0 ? [0, 1] : this.phase === 1 ? [this.half ? 1 : 0, 2] : [this.phase >= 4 ? 1 : 0, 1];
  }
  get stage(): number {
    if (this.phase === 0) return this.m.time > 14 ? 1 : 0;
    return this.phase === 1 ? (this.half ? 5 : 3) : [7, 8, 9][this.phase - 2];
  }
  get task() {
    const [A, B, C] = this.rooms;
    if (this.phase === 0)
      return L3(
        'Sieh am Schlüsselbrett nach, welche Zimmer belegt sind.',
        'Check the key board to see which rooms are taken.',
        'Посмотри на щите, какие номера заняты.',
      );
    if (this.phase === 1) {
      const r = [this.half & 1 ? 0 : A, this.half & 2 ? 0 : B].filter(Boolean).join(' + ');
      return L3(
        `Finde die Hälften des Aufnahmebogens: ${r}.`,
        `Find the halves of the admission form: ${r}.`,
        `Найди половины листа: ${r}.`,
      );
    }
    if (this.phase <= 3)
      return L3(
        `Die Hälften ergeben ${C}. Hol dort das Gästebuch.`,
        `The halves make ${C}. Take the guest book there.`,
        `Вместе выходит ${C}. Возьми там книгу гостей.`,
      );
    return L3('Lauf zum Kleinbus am Osttor.', 'Run to the minibus at the east gate.', 'Беги к автобусу у восточных ворот.');
  }
  get marks(): Mark[] {
    const [A, B, C] = this.rooms;
    if (this.phase === 0) return [this.mark('board')];
    if (this.phase === 1) return [...(this.half & 1 ? [] : [this.mark('desk' + A)]), ...(this.half & 2 ? [] : [this.mark('desk' + B)])];
    return this.phase <= 3 ? [this.mark('desk' + C)] : [];
  }
  prompt(d: DeviceDef): Prompt | null {
    const [A, B, C] = this.rooms,
      n = d.name;
    if (n === 'board')
      return this.phase === 0 ? { text: L3('Schlüsselbrett ansehen', 'Look at the key board', 'Посмотреть на щит'), ok: true } : null;
    if (n.startsWith('curtain')) {
      const shut = this.drawn[Number(n.slice(-1))];
      return {
        text: shut
          ? L3('Vorhang öffnen', 'Open the curtain', 'Отдёрнуть штору')
          : L3('Vorhang zuziehen', 'Draw the curtain', 'Задёрнуть штору'),
        ok: true,
      };
    }
    if (!n.startsWith('desk')) return null;
    const no = Number(n.slice(4));
    if (no === C) {
      if (this.phase === 2 || this.phase === 3)
        return { text: L3('Gästebuch nehmen', 'Take the guest book', 'Взять книгу гостей'), ok: true };
      return this.phase === 1
        ? { text: L3('Abgeschlossen. Wessen Zimmer ist das?', 'Locked. Whose room is this?', 'Заперто. Чей это номер?'), ok: false }
        : null;
    }
    const i = no === A ? 1 : no === B ? 2 : 0;
    if (!i || this.phase !== 1 || this.half & i) return null;
    return { text: L3('Papier nehmen', 'Take the paper', 'Взять бумагу'), ok: true };
  }
  protected act(d: DeviceDef): boolean {
    const n = d.name,
      p = this.m.player;
    if (n === 'board') {
      this.sfx('keys', d, 0.9);
      this.boardPaper();
      this.go(1);
      return true;
    }
    if (n.startsWith('curtain')) {
      const i = Number(n.slice(-1));
      this.pull(i, !this.drawn[i]);
      this.cool[d.id] = 0.9;
      // Die Ringe klirren: nah genug hoert er es
      this.m.noise(d.x, d.y - 1, d.z, 8.5);
      this.learn();
      return true;
    }
    const no = Number(n.slice(4));
    if (no === this.rooms[2]) {
      this.part('book').on = false;
      this.sfx('map_open', p, 0.8);
      this.go(4);
      return true;
    }
    const k = no === this.rooms[0] ? 0 : 1;
    this.half |= k + 1;
    this.part('half' + k).on = false;
    this.forms();
    if (this.half === 3) this.go(2);
    else this.since = this.m.time;
    return true;
  }
  private boardPaper(quiet = false): void {
    const [A, B] = this.rooms,
      row = (f: number): string =>
        Array.from({ length: 8 }, (_, i) => f * 100 + i + 1)
          .map((q) => (this.rooms.includes(q) ? '  –  ' : String(q)))
          .join(' '),
      P: Paper = {
        id: 'board',
        kind: 'note',
        title: L3('Schlüsselbrett', 'Key board', 'Щит с ключами'),
        rows: [' ' + row(1), ' ' + row(2), '!' + `${A} · ${B} · ?`],
        note: L3(
          'Drei Haken sind leer. Am dritten fehlt auch das Schild. Die Aufnahmebögen verraten die Nummer.',
          'Three hooks are empty. The third has no label either. The admission forms will tell.',
          'Три крючка пусты. На третьем нет и таблички. Номер есть в листах гостей.',
        ),
      };
    if (quiet) this.papers.push(P);
    else this.paper(P);
  }
  private forms(quiet = false): void {
    const c = String(this.rooms[2]),
      T = L3('Aufnahmebogen', 'Admission form', 'Лист гостя'),
      put = (P: Paper): void => {
        if (quiet) this.papers.push(P);
        else this.paper(P);
      };
    if (this.half === 3) {
      this.papers = this.papers.filter((q) => !q.id.startsWith('form'));
      put({
        id: 'form',
        kind: 'form',
        title: T,
        rows: [' ГОСТЬ: ————', '#' + c, ' САНАТОРИЙ «ВОЛНА»'],
        note: L3(`Zusammengelegt: Zimmer ${c}.`, `Put together: room ${c}.`, `Вместе: номер ${c}.`),
      });
      return;
    }
    const left = this.half === 1;
    put({
      id: left ? 'form-a' : 'form-b',
      kind: 'form',
      title: T,
      rows: [' ГОСТЬ: ————', '#' + (left ? c[0] + '_ _' : '_ ' + c.slice(1)), ' САНАТОРИЙ'],
      note: L3(
        'Eine Hälfte. Die andere Ziffer steht auf dem zweiten Stück.',
        'One half. The rest is on the second piece.',
        'Половина. Остальное на второй части.',
      ),
    });
  }
  private pull(i: number, shut: boolean): void {
    this.drawn[i] = shut;
    this.part('curtain' + i).v = shut ? 1 : 0;
    const q = this.m.level.b.col.boxes[this.cloth(i)];
    q.on = shut;
    this.sfx('curtain', { x: q.x, y: q.y0 + 1.5, z: q.z }, 0.8, 'curtain');
  }
  /** Seit wann der Portier ihn zuletzt im Glas gesehen hat. */
  get mirrored(): number {
    return this.m.time - this.lastSeen;
  }
  private look(E: Militia): { x: number; y: number; z: number } | null {
    if (
      !E.visible ||
      E.closed ||
      E.grace > 0 ||
      this.m.hidden >= 0 ||
      ['CHASE', 'STUNNED', 'WITHDRAW', 'CAPTURE', 'ALERT'].includes(E.state)
    )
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
    // Zimmer betreten: die letzte Handlung steht unmittelbar bevor
    if (this.phase === 2) {
      const d = this.dev('desk' + this.rooms[2]);
      if (
        p.zone === d.zone &&
        Math.abs(p.y + 0.6 - d.y) < 1.4 &&
        Math.hypot(p.x - d.x, p.z - d.z) < 4.2 &&
        this.m.level.b.col.los(p.x, p.eye, p.z, d.x, d.y + 0.4, d.z, '', false)
      )
        this.go(3);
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
    if (this.call <= 0 && this.phase < 4) {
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
    if (this.film < 5 || Math.abs(w.x) > 26 || w.z < -14 || w.z > 3) return null;
    return this.film > 8.6 && k === this.last;
  }
  private get last(): number {
    if (this.lastK < 0) {
      const d = this.dev('desk' + this.rooms[2]),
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
    const [A, B, C] = this.rooms;
    if (this.phase === 0) return { device: this.dev('board').id };
    if (this.phase === 1) return { device: this.dev('desk' + (this.half & 1 ? B : A)).id };
    return this.phase <= 3 ? { device: this.dev('desk' + C).id } : null;
  }
  protected pack(): Record<string, number> {
    return { half: this.half };
  }
  protected unpack(v: Record<string, number>): void {
    this.half = this.phase >= 2 ? 3 : (v.half ?? 0) & 3;
    // Wer im Zimmer gespeichert hat, steht nach dem Laden wieder davor
    if (this.phase === 3) this.phase = 2;
    if (this.phase >= 1) this.boardPaper(true);
    if (this.half) this.forms(true);
    this.part('half0').on = !(this.half & 1);
    this.part('half1').on = !(this.half & 2);
    this.part('book').on = this.phase < 4;
  }
}
