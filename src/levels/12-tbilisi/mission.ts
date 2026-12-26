import { clamp, smooth } from '../../engine/math';
import type { InputFrame } from '../../gameplay/session';
import { L3, Mission, type Mark, type MissionHost, type Next, type Part, type Prompt } from '../../gameplay/mission';
import type { NightDef, Variant } from '../../gameplay/night';
import type { RuleSign } from '../../gameplay/rules';
import type { DeviceDef } from '../../world/builder';

/** Zwei Strecken: Haltepunkte der Kabinenmitte unten und oben. Die Tuer zeigt immer nach Osten auf den Bahnsteig. */
export interface Line {
  low: [number, number, number];
  up: [number, number, number];
}
export const LINES: Line[] = [
  { low: [-21, 0, 28], up: [-26, 10.5, -26] },
  { low: [5, 0, 28], up: [22, 10.5, -26] },
];
/** Fahrzeit in Sekunden: bergauf mit Hilfsantrieb, nach dem Loesen der Bremse talwaerts schneller. */
export const TRIP = { up: 24, down: 15 };
const DOOR = 1.1;
export type Side = 'low' | 'up';
interface Cabin {
  /** 0 = Talstation, 1 = Bergstation */ u: number;
  dir: -1 | 0 | 1;
  /** Zeit seit dem Umlegen des Hebels; erst schliessen die Tueren */ t: number;
  open: number;
}
export class Tbilisi extends Mission {
  /** gewaehlte Strecke 0 oder 1; -1 = noch kein Strom */ line = -1;
  readonly cabins: Cabin[] = [
    { u: 0, dir: 0, t: 0, open: 1 },
    { u: 0, dir: 0, t: 0, open: 1 },
  ];
  /** Spieler in der fahrenden Kabine: Ort relativ zur Kabinenmitte */ private ride: { x: number; z: number } | null = null;
  private pal: { x: number; z: number; t: number; fx: number; fy: number; fz: number } | null = null;
  private rang = -99;
  private bait: { t: number; x: number; y: number; z: number } | null = null;
  /** Wie oft er vergeblich zur Station gelaufen ist */ fooled = 0;
  constructor(m: MissionHost, n: NightDef, v: Variant, seed: number) {
    super(m, n, v, seed);
    LINES.forEach((L, i) => {
      const [x, y, z] = L.low;
      this.parts.push(
        { id: 'cabin' + i, kind: i ? 'weight' : 'cabin', x, y, z, yaw: Math.PI / 2, v: 1, on: true },
        { id: 'lever' + i, kind: 'lever', x, y, z, yaw: Math.PI / 2, v: 0, on: true, h: 0.8 },
      );
      for (const s of ['low', 'up'] as Side[]) {
        const q = L[s];
        this.parts.push({
          id: `bar${i}${s}`,
          kind: 'bar',
          x: q[0] + 1.22,
          y: q[1] + 0.95,
          z: q[2] + 1.15,
          yaw: Math.PI / 2,
          v: s === 'low' ? 1 : 0,
          on: true,
          w: 2.3,
        });
        const d = this.dev(`call${i}${s}`);
        this.parts.push({
          id: `lamp${i}${s}`,
          kind: 'lampG',
          x: d.x,
          y: d.y + 0.17,
          z: d.z,
          yaw: d.yaw,
          v: 0,
          on: true,
          w: 0.07,
          tint: [0.35, 1, 0.45],
        });
      }
      const k = this.dev('line' + i);
      this.parts.push({ id: 'switch' + i, kind: 'lever', x: k.x, y: k.y, z: k.z, yaw: k.yaw, v: 0, on: true, h: 0.7 });
    });
    const f = this.dev('drawer'),
      p = this.dev('panel'),
      b = this.dev('brake');
    this.parts.push(
      { id: 'fuse', kind: 'fuse', x: f.x, y: f.y - 0.08, z: f.z, yaw: f.yaw, v: 0, on: true },
      {
        id: 'socket',
        kind: 'fuse',
        x: p.x + Math.sin(p.yaw) * 0.03,
        y: p.y - 0.05,
        z: p.z + Math.cos(p.yaw) * 0.03,
        yaw: p.yaw,
        v: 0,
        on: false,
      },
      { id: 'brake', kind: 'lever', x: b.x, y: b.y - 0.1, z: b.z, yaw: b.yaw, v: 0, on: true, h: 1.5 },
    );
    this.gates();
  }
  // ------------------------------------------------ Anzeige
  get unit() {
    return this.phase === 0
      ? L3('Strom', 'Power', 'Ток')
      : this.phase <= 2
        ? L3('Sicherung', 'Fuse', 'Предохранитель')
        : L3('Notbremse', 'Emergency brake', 'Тормоз');
  }
  get count(): [number, number] {
    return this.phase === 0 ? [0, 1] : this.phase <= 2 ? [this.phase - 1, 2] : [this.phase >= 5 ? 1 : 0, 1];
  }
  get stage(): number {
    return this.phase === 0 ? (this.m.time > 14 ? 1 : 0) : [0, 3, 5, 7, 8, 9][this.phase];
  }
  get task() {
    if (this.phase === 0)
      return L3(
        'Leg am Schaltkasten Strom auf eine der beiden Strecken.',
        'Switch power to one of the two lines at the box.',
        'Подай ток на одну из двух линий.',
      );
    if (this.phase === 1)
      return L3(
        'Hol die Ersatzsicherung aus dem Wärterhaus im mittleren Hof.',
        'Fetch the spare fuse from the hut in the middle yard.',
        'Возьми предохранитель в сторожке среднего двора.',
      );
    if (this.phase === 2)
      return L3('Setz die Sicherung im Werkraum ein.', 'Insert the fuse in the workshop.', 'Вставь предохранитель в мастерской.');
    if (this.phase <= 4)
      return L3(
        'Lös oben die Notbremse. Kabine oder Treppe: du entscheidest.',
        'Release the emergency brake at the top. Cabin or stairs: your choice.',
        'Сними тормоз наверху. Кабина или лестница — решай сам.',
      );
    return L3(
      'Talwärts zum Nachtwagen, mit der Kabine oder über die Treppe.',
      'Down to the night car, by cabin or by the stairs.',
      'Вниз к ночной машине: кабиной или по лестнице.',
    );
  }
  get marks(): Mark[] {
    if (this.phase === 0) return [this.mark('line0')];
    if (this.phase === 1) return [this.mark('drawer')];
    if (this.phase === 2) return [this.mark('panel')];
    return this.phase <= 4 ? [this.mark('brake')] : [];
  }
  // ------------------------------------------------ Kabine
  /** Mitte der Kabine zur Stelle u; die Seile haengen in einem flachen Bogen ueber den Hoefen. */
  at(i: number, u = this.cabins[i].u): { x: number; y: number; z: number } {
    const { low: a, up: c } = LINES[i],
      w = smooth(0, 1, u) * 0.35 + u * 0.65;
    return { x: a[0] + (c[0] - a[0]) * w, y: a[1] + (c[1] - a[1]) * w + Math.sin(Math.PI * w) * 5.4, z: a[2] + (c[2] - a[2]) * w };
  }
  get live(): boolean {
    return this.phase >= 3 && this.line >= 0;
  }
  /** Steht die Kabine an dieser Station? */
  docked(i: number, s: Side): boolean {
    const c = this.cabins[i];
    return !c.dir && (s === 'low' ? c.u <= 0 : c.u >= 1);
  }
  get aboard(): boolean {
    return !!this.ride;
  }
  private inside(i: number, p: { x: number; y: number; z: number }): boolean {
    const q = this.at(i);
    return Math.abs(p.x - q.x) < 1.0 && Math.abs(p.z - q.z) < 1.4 && Math.abs(p.y - q.y) < 0.6;
  }
  private gates(): void {
    for (let i = 0; i < 2; i++)
      for (const s of ['low', 'up'] as Side[]) {
        const free = this.docked(i, s);
        this.part(`bar${i}${s}`).v = free ? 1 : 0;
        const q = this.m.level.b.col.boxes.find((k) => k.tag === `dock${i}${s}`)!;
        q.on = !free;
      }
  }
  private start(i: number, by: 'lever' | 'post', d: DeviceDef): void {
    const c = this.cabins[i],
      p = this.m.player,
      F = this.m.friend;
    c.dir = c.u < 0.5 ? 1 : -1;
    c.t = 0;
    this.sfx('lever', d, 0.7);
    this.sfx('door_fold', this.at(i), 0.8);
    // Relais und Motor sind weit zu hoeren
    this.m.noise(d.x, d.y - 1, d.z, 12);
    if (by === 'lever' && this.inside(i, p)) {
      const q = this.at(i);
      this.ride = { x: clamp(p.x - q.x, -0.62, 0.62), z: clamp(p.z - q.z, -1.05, 1.05) };
      if (F.following && F.dist(p) < 5.5)
        this.pal = { x: this.ride.x > 0 ? -0.55 : 0.5, z: this.ride.z > 0 ? -0.75 : 0.75, t: 0, fx: F.x, fy: F.y, fz: F.z };
    }
    this.gates();
    this.learn();
  }
  private arrive(i: number): void {
    const c = this.cabins[i],
      s: Side = c.dir > 0 ? 'up' : 'low',
      q = this.at(i, c.dir > 0 ? 1 : 0),
      { enemy: E, player: p } = this.m,
      out = { x: q.x + 2.4, y: q.y, z: q.z };
    c.dir = 0;
    c.u = s === 'up' ? 1 : 0;
    this.ride = null;
    if (this.pal) {
      this.pal = null;
      this.m.friend.ride = null;
    }
    this.gates();
    this.sfx('door_fold', q, 0.8);
    this.sfx('cabin_bell', { x: q.x, y: q.y + 3, z: q.z }, 1.3, 'cabinBell');
    this.rang = this.m.time;
    // Er laeuft dorthin, wo die Kabine wirklich angekommen ist. Einmal getaeuscht, sieht er zuerst an der Treppe nach
    const via = this.fooled ? this.stairs(s) : null;
    if (E.tell('alarm', out.x, out.y, out.z, via)) {
      this.m.emit({ k: this.fooled ? 'doubted' : 'believed', x: E.x, y: E.y, z: E.z });
      this.bait = { t: this.m.time, ...out };
    }
    void p;
  }
  private stairs(s: Side): { x: number; y: number; z: number } {
    const S = this.n.cuts!,
      E = this.m.enemy;
    const L = s === 'up' ? S.slice(0, 2) : S.slice(2);
    return this.node([...L].sort((a, b) => Math.hypot(a.x - E.x, a.z - E.z) - Math.hypot(b.x - E.x, b.z - E.z))[0]);
  }
  carry(dt: number, i: InputFrame): boolean {
    const R = this.ride;
    if (!R || this.line < 0) return false;
    const p = this.m.player,
      q = this.at(this.line),
      s = Math.sin(p.yaw),
      c = Math.cos(p.yaw),
      v = 1.3 * dt;
    // Zwei Schritte Platz: man kann sich umdrehen und ans Fenster treten, aber nicht hinaus
    R.x = clamp(R.x + (c * i.mx + s * i.mz) * v, -0.66, 0.66);
    R.z = clamp(R.z + (-s * i.mx + c * i.mz) * v, -1.08, 1.08);
    p.x = q.x + R.x;
    p.z = q.z + R.z;
    p.y = p.vy = q.y + 0.02;
    p.vx = p.vz = 0;
    p.speed = Math.hypot(i.mx, i.mz) > 0.1 ? 0.6 : 0;
    p.sprinting = false;
    p.crouch = 0;
    return true;
  }
  update(dt: number): void {
    super.update(dt);
    const { player: p, enemy: E, friend: F, time } = this.m;
    this.cabins.forEach((c, i) => {
      if (c.dir) {
        c.t += dt;
        c.open = Math.max(0, c.open - dt / DOOR);
        if (c.t > DOOR) {
          const T = c.dir > 0 || this.phase < 5 ? TRIP.up : TRIP.down;
          // Weich anfahren und abbremsen
          const e = Math.min(1, (c.t - DOOR) / 2.2, (c.dir > 0 ? 1 - c.u : c.u) * 9 + 0.14);
          c.u = clamp(c.u + (c.dir * dt * e) / (T - 2.4), 0, 1);
          if (c.u <= 0 || c.u >= 1) this.arrive(i);
        }
      } else c.open = Math.min(1, c.open + dt / DOOR);
      const q = this.at(i),
        k = this.part('cabin' + i),
        l = this.part('lever' + i);
      Object.assign(k, q, { v: c.open });
      Object.assign(l, { x: q.x - 0.98, y: q.y + 1.2, z: q.z, v: c.dir ? 1 : 0 });
    });
    for (let i = 0; i < 2; i++)
      for (const s of ['low', 'up'] as Side[])
        this.part(`lamp${i}${s}`).v = this.live && this.line === i ? (this.cabins[i].dir ? (time % 0.6 < 0.3 ? 1 : 0.1) : 1) : 0;
    if (this.ride) E.grace = Math.max(E.grace, 0.25);
    if (this.pal && this.line >= 0) {
      const q = this.at(this.line),
        P = this.pal;
      P.t += dt;
      const k = smooth(0, 0.95, P.t);
      F.ride = {
        x: P.fx + (q.x + P.x - P.fx) * k,
        y: P.fy + (q.y + 0.02 - P.fy) * k,
        z: P.fz + (q.z + P.z - P.fz) * k,
        yaw: k < 1 ? Math.atan2(q.x + P.x - P.fx, q.z + P.z - P.fz) : Math.atan2(p.x - q.x - P.x, p.z - q.z - P.z),
        speed: k < 1 ? 1.6 : 0,
      };
    }
    // Hat er an der Station niemanden gefunden, faellt er kein zweites Mal so leicht darauf herein
    if (this.bait) {
      const B = this.bait;
      if (E.state === 'CHASE' || E.state === 'ALERT') this.bait = null;
      else if (Math.hypot(E.x - B.x, E.z - B.z) < 5 && Math.abs(E.y - B.y) < 2) {
        if (Math.hypot(p.x - E.x, p.z - E.z) > 9 || Math.abs(p.y - E.y) > 3) this.fooled++;
        this.bait = null;
      } else if (time - B.t > 70) this.bait = null;
    }
    if (this.phase === 3 && !this.ride && p.y > 9.2) this.go(4);
  }
  // ------------------------------------------------ Bedienung
  prompt(d: DeviceDef): Prompt | null {
    const n = d.name;
    if (n.startsWith('line')) {
      if (this.phase !== 0) return null;
      return n === 'line0'
        ? { text: L3('Strom auf Strecke 1 (Westhang)', 'Power line 1 (west slope)', 'Ток на линию 1 (запад)'), ok: true }
        : { text: L3('Strom auf Strecke 2 (Osthang)', 'Power line 2 (east slope)', 'Ток на линию 2 (восток)'), ok: true };
    }
    if (n === 'drawer')
      return this.phase === 1 ? { text: L3('Sicherung nehmen', 'Take the fuse', 'Взять предохранитель'), ok: true } : null;
    if (n === 'panel') {
      if (this.phase === 1)
        return { text: L3('Hier fehlt eine Sicherung', 'A fuse is missing here', 'Здесь нет предохранителя'), ok: false };
      return this.phase === 2 ? { text: L3('Sicherung einsetzen', 'Insert the fuse', 'Вставить предохранитель'), ok: true } : null;
    }
    if (n === 'brake')
      return this.phase === 3 || this.phase === 4 ? { text: L3('Notbremse lösen', 'Release the brake', 'Снять тормоз'), ok: true } : null;
    const m = /^(call|go)(\d)(low|up)$/.exec(n);
    if (!m) return null;
    const i = Number(m[2]),
      s = m[3] as Side,
      c = this.cabins[i];
    if (this.line !== i || !this.live) return m[1] === 'call' ? { text: L3('Kein Strom', 'No power', 'Нет тока'), ok: false } : null;
    if (m[1] === 'go') {
      if (!this.docked(i, s) || !this.inside(i, this.m.player)) return null;
      return {
        text: s === 'low' ? L3('Hinauffahren', 'Ride up', 'Ехать наверх') : L3('Hinunterfahren', 'Ride down', 'Ехать вниз'),
        ok: true,
      };
    }
    if (c.dir) return { text: L3('Kabine ist unterwegs', 'Car is on its way', 'Кабина в пути'), ok: false };
    return this.docked(i, s)
      ? { text: L3('Leere Kabine losschicken', 'Send the empty car', 'Отправить пустую кабину'), ok: !this.inside(i, this.m.player) }
      : { text: L3('Kabine rufen', 'Call the car', 'Вызвать кабину'), ok: true };
  }
  hold(d: DeviceDef): number {
    return d.name === 'brake' ? 1.1 : 0;
  }
  protected act(d: DeviceDef): boolean {
    const n = d.name;
    if (n.startsWith('line')) {
      this.line = Number(n.slice(-1));
      this.part('switch' + this.line).v = 1;
      this.sfx('lever', d, 0.9);
      this.diagram();
      this.go(1);
      return true;
    }
    if (n === 'drawer') {
      this.part('fuse').on = false;
      this.sfx('map_open', d, 0.7);
      this.go(2);
      return true;
    }
    if (n === 'panel') {
      this.part('socket').on = true;
      this.sfx('fuse_in', d, 1);
      this.go(3);
      return true;
    }
    if (n === 'brake') {
      this.part('brake').v = 1;
      this.sfx('lever', d, 1.2, 'brake');
      this.m.noise(d.x, d.y - 1, d.z, 16);
      this.go(5);
      return true;
    }
    this.start(Number(n.slice(-4).match(/\d/)![0]), n.startsWith('go') ? 'lever' : 'post', d);
    return true;
  }
  private diagram(quiet = false): void {
    const P = {
      id: 'line',
      kind: 'line' as const,
      title: L3('Seilbahn', 'Cable car', 'Канатная дорога'),
      rows: ['|1|' + (this.line === 0 ? '!ТОК' : '—'), '|2|' + (this.line === 1 ? '!ТОК' : '—'), '>▲ 24 с   ▼ 15 с'],
      note: L3(
        'Oben und unten läutet eine Glocke, sobald die Kabine ankommt. Du kannst sie auch leer schicken.',
        'A bell rings when the car arrives at the top or bottom. You can send it empty, too.',
        'Наверху и внизу звонит колокол, когда приходит кабина. Её можно отправить пустой.',
      ),
    };
    if (quiet) this.papers.push(P);
    else this.paper(P);
  }
  fact(name: string): boolean {
    if (name === 'cabinDown') return this.live && !this.docked(this.line, 'up');
    return name === 'bell' && this.m.time - this.rang < 45;
  }
  get motor() {
    return this.line >= 0 && this.cabins[this.line].dir && this.cabins[this.line].t > DOOR
      ? { id: 'loop_winch' as const, ...this.at(this.line) }
      : null;
  }
  sign(): RuleSign | null {
    const c = this.line >= 0 ? this.cabins[this.line] : null;
    if (c?.dir && c.t > DOOR) return { key: this.ride ? 'rule.riding' : 'rule.cabin', v: c.dir > 0 ? 1 - c.u : c.u, good: true };
    const a = this.m.time - this.rang;
    return a < 5 ? { key: 'rule.bell', v: 1 - a / 5, good: false } : null;
  }
  next(): Next {
    const id = (n: string): Next => ({ device: this.dev(n).id });
    if (this.phase === 0) return id('line' + (this.m.seed % 2));
    if (this.phase === 1) return id('drawer');
    if (this.phase === 2) return id('panel');
    if (this.phase <= 4) {
      // Der Testspieler faehrt bei geradem Startwert, sonst nimmt er die Treppe
      if (this.phase === 3 && this.m.seed % 3 === 0) {
        if (this.ride) return null;
        const q = this.at(this.line, 0);
        return this.docked(this.line, 'low')
          ? { device: this.dev(`go${this.line}low`).id, step: { x: q.x + 0.35, y: q.y, z: q.z } }
          : id('brake');
      }
      return id('brake');
    }
    return null;
  }
  protected pack(): Record<string, number> {
    return { line: this.line, top: this.line >= 0 && this.cabins[this.line].u > 0.5 ? 1 : 0, fooled: this.fooled };
  }
  protected unpack(v: Record<string, number>): void {
    if (this.phase === 0) return;
    this.line = v.line === 1 ? 1 : 0;
    this.fooled = v.fooled ?? 0;
    // Eine Kabine, die gerade fuhr, steht nach dem Laden an ihrer naeheren Station
    this.cabins[this.line].u = v.top ? 1 : 0;
    if (this.phase === 4) this.phase = 3;
    this.part('switch' + this.line).v = 1;
    this.part('fuse').on = this.phase < 2;
    this.part('socket').on = this.phase >= 3;
    this.part('brake').v = this.phase >= 5 ? 1 : 0;
    this.diagram(true);
    this.gates();
  }
}
export type { Part };
