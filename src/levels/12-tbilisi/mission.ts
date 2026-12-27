import { clamp, rng, smooth } from '../../engine/math';
import type { InputFrame } from '../../gameplay/session';
import { L3, Mission, type Mark, type MissionHost, type MissionSave, type Next, type Part, type Prompt } from '../../gameplay/mission';
import type { NightDef, Variant } from '../../gameplay/night';
import type { RuleSign } from '../../gameplay/rules';
import type { DeviceDef } from '../../world/builder';
import { SHAPES, type Shape } from '../../ui/shapes';
import type { Route } from '../../gameplay/night';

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
/** Schritte der Nacht. Die Stufe folgt nur aus ihnen, nie aus der Uhr. */
export const enum P {
  Board,
  Power,
  Fuse,
  Insert,
  Fault,
  Climb,
  Wheels,
  Brake,
  Home,
}
const STAGE = [0, 1, 2, 4, 5, 6, 7, 8, 9];
/** Fundorte der Sicherung, Namen wie auf der Tafel und an den Haeusern */
export const DEPOTS = [
  { mark: 'А', name: L3('Wärterhaus', 'Watchman’s hut', 'Сторожка'), at: [-60, 13] },
  { mark: 'Б', name: L3('Kammer im Westhof', 'Store in the west yard', 'Каптёрка'), at: [-63, -3] },
  { mark: 'В', name: L3('Bootshaus am Tor', 'Boathouse by the gate', 'Лодочная'), at: [-41, 33] },
] as const;
/** Zustand der Anlage dieser Nacht; alles aus demselben Startwert, damit Tafel, Karte und Loesung immer zusammenpassen. */
export interface Setup {
  depot: number;
  /** Zeichen der drei Sicherungen von links nach rechts */ marks: Shape[];
  right: number;
  /** Abgang mit dem Kurzschluss */ fault: number;
  /** Stellung der beiden Raeder in Vierteldrehungen, 0 = Marke oben */ wheels: [number, number];
}
export function setup(seed: number): Setup {
  const r = rng((seed ^ 0x7b1151) >>> 0),
    pick = (n: number): number => Math.min(n - 1, Math.floor(r() * n)),
    // Der Fundort wechselt mit jedem Versuch der Reihe nach, damit Wiederholungen spuerbar anders laufen
    depot = seed % 3,
    S = [...SHAPES];
  S.splice(pick(4), 1);
  for (let i = 2; i > 0; i--) {
    const j = pick(i + 1);
    [S[i], S[j]] = [S[j], S[i]];
  }
  return { depot, marks: S, right: pick(3), fault: pick(3), wheels: [1 + pick(3), 1 + pick(3)] };
}
export class Tbilisi extends Mission {
  readonly cfg: Setup;
  private wheels: [number, number];
  private wrong = 0;
  /** Trennschalter, die gerade offen stehen */ private tripped = -1;
  private tripT = 0;
  /** Wie oft die leere Kabine ihn wirklich weggelockt hat */ decoys = 0;
  private relief = 0;
  /** gewaehlte Strecke 0 oder 1; -1 = noch kein Strom */ line = -1;
  readonly cabins: Cabin[] = [
    { u: 0, dir: 0, t: 0, open: 1 },
    { u: 0, dir: 0, t: 0, open: 1 },
  ];
  /** Spieler in der fahrenden Kabine: Ort relativ zur Kabinenmitte */ private ride: { i: number; x: number; z: number } | null = null;
  private pal: { x: number; z: number; t: number; fx: number; fy: number; fz: number } | null = null;
  private rang = -99;
  private bait: { t: number; x: number; y: number; z: number } | null = null;
  /** Wie oft er vergeblich zur Station gelaufen ist */ fooled = 0;
  constructor(m: MissionHost, n: NightDef, v: Variant, seed: number) {
    super(m, n, v, seed);
    this.cfg = setup(seed);
    this.wheels = [...this.cfg.wheels];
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
    const C = this.cfg,
      T = this.dev('tafel');
    // Tafel: drei Lager mit Kennbuchstaben, daneben gruen = Ersatzteile, rot = hier sitzt heute der Posten
    this.parts.push({
      id: 'tafel',
      kind: 'board',
      x: T.x,
      y: T.y + 0.05,
      z: T.z - 0.05,
      yaw: T.yaw,
      v: 0,
      on: true,
      w: 2.3,
      h: 1.3,
      text: [DEPOTS[0].name.ru, DEPOTS[1].name.ru, DEPOTS[2].name.ru, String(C.depot), String(this.guard), C.marks[C.right]],
    });
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 3; i++) {
        const d = this.dev(`f${k}${i}`);
        this.parts.push({
          id: `f${k}${i}`,
          kind: 'fuse',
          x: d.x,
          y: d.y - 0.05,
          z: d.z,
          yaw: d.yaw,
          v: 0,
          on: k === C.depot,
          text: [C.marks[i]],
        });
      }
    const p = this.dev('panel'),
      b = this.dev('brake'),
      K = this.dev('kupplung');
    this.parts.push(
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
      { id: 'kupplung', kind: 'lever', x: K.x, y: K.y - 0.05, z: K.z, yaw: K.yaw, v: 0, on: true, h: 1 },
    );
    for (let i = 0; i < 3; i++) {
      const d = this.dev('trenn' + i);
      this.parts.push(
        { id: 'trenn' + i, kind: 'lever', x: d.x, y: d.y - 0.04, z: d.z, yaw: d.yaw, v: 0, on: true, h: 0.7 },
        { id: 'zeiger' + i, kind: 'hand', x: d.x, y: d.y + 0.58, z: d.z, yaw: d.yaw, v: -0.9, on: true, w: 0.02, h: 0.15 },
        {
          id: 'warn' + i,
          kind: 'lampG',
          x: d.x + Math.cos(d.yaw) * 0.32,
          y: d.y + 0.58,
          z: d.z - Math.sin(d.yaw) * 0.32,
          yaw: d.yaw,
          v: 0,
          on: true,
          w: 0.09,
          tint: [1, 0.24, 0.12],
        },
      );
    }
    for (const i of [0, 1]) {
      const d = this.dev('rad' + i);
      this.parts.push(
        { id: 'rad' + i, kind: 'wheel', x: d.x, y: d.y + 0.76, z: d.z - 1.2, yaw: 0, v: this.wheels[i], on: true, w: 2.3 },
        { id: 'griff' + i, kind: 'lever', x: d.x, y: d.y - 0.04, z: d.z, yaw: d.yaw, v: 0, on: true, h: 0.6 },
      );
    }
    // Rotes Licht auf dem Bremsmast: von beiden Treppen aus zu sehen
    this.parts.push({
      id: 'mast',
      kind: 'lampG',
      x: b.x,
      y: b.y + 5.7,
      z: b.z - 1.0,
      yaw: 0,
      v: 1,
      on: true,
      w: 0.34,
      tint: [1, 0.2, 0.1],
    });
    this.leaf = m.level.b.doors.filter((q) => q.locked === 'gate').map((q) => q.id);
    this.leaf.forEach((id, i) => {
      const q = m.level.b.doors[id];
      this.parts.push({ id: 'tor' + i, kind: 'gate', x: q.x, y: q.y, z: q.z, yaw: q.yaw, v: 0, on: true, w: q.w, h: 2.1 });
    });
    this.power();
    this.gates();
  }
  /** Die beiden Tore an den Hangtreppen: 0 = West, 1 = Ost */ private leaf: number[] = [];
  /** Lager, vor dem in dieser Nacht der Posten sitzt; nie das mit der Sicherung */
  private get guard(): number {
    return (this.cfg.depot + 1 + (this.m.seed % 2)) % 3;
  }
  /** Tore und Licht folgen dem Strom. Nach dem Loesen der Bremse laufen beide Haenge, damit jeder Heimweg offen ist. */
  private power(): void {
    this.leaf.forEach((id, i) => {
      const open = this.line === i || this.phase >= P.Home;
      this.m.gate(id, open);
      this.part('tor' + i).v = open ? 1 : 0;
    });
  }
  shut(door: number): boolean {
    const i = this.leaf.indexOf(door);
    return i >= 0 && this.line !== i && this.phase < P.Home;
  }
  lamp(k: number, group: string, v: number): number {
    if (group !== 'hw' && group !== 'he') return super.lamp(k, group, v);
    const on = this.phase >= P.Home || this.line === (group === 'hw' ? 0 : 1);
    return on ? v : 0.06;
  }
  // ------------------------------------------------ Anzeige
  get unit() {
    return this.phase <= P.Power
      ? L3('Strom', 'Power', 'Ток')
      : this.phase <= P.Insert
        ? L3('Sicherung', 'Fuse', 'Предохранитель')
        : this.phase === P.Fault
          ? L3('Kurzschluss', 'Short circuit', 'Замыкание')
          : this.phase <= P.Wheels
            ? L3('Seilräder', 'Rope wheels', 'Шкивы')
            : L3('Notbremse', 'Emergency brake', 'Тормоз');
  }
  get count(): [number, number] {
    const p = this.phase;
    if (p <= P.Power) return [p, 2];
    if (p <= P.Insert) return [p - P.Fuse, 2];
    if (p === P.Fault) return [0, 1];
    if (p <= P.Wheels) return [(this.wheels[0] ? 0 : 1) + (this.wheels[1] ? 0 : 1), 2];
    return [p >= P.Home ? 1 : 0, 1];
  }
  get stage(): number {
    return STAGE[this.phase];
  }
  get task() {
    switch (this.phase) {
      case P.Board:
        return L3(
          'Lies die Schichttafel am Talplatz oder leg gleich Strom auf einen Hang.',
          'Read the shift board on the square, or power a slope right away.',
          'Прочти доску на площади или сразу подай ток на склон.',
        );
      case P.Power:
        return L3(
          'Leg am Schaltkasten Strom auf einen Hang. Er öffnet das Tor und macht Licht, auch für den Wärter.',
          'Power one slope at the box. It opens the gate and lights the way, for the lineman too.',
          'Подай ток на один склон: откроются ворота, но станет светло и для смотрителя.',
        );
      case P.Fuse: {
        const D = DEPOTS[this.cfg.depot].name;
        return this.read
          ? L3(
              `Hol die Sicherung mit dem Zeichen von der Tafel: ${D.de}.`,
              `Fetch the fuse with the mark from the board: ${D.en}.`,
              `Возьми предохранитель со знаком с доски: ${D.ru}.`,
            )
          : L3(
              'Such die Ersatzsicherung in einem der drei Lager im Westen. Die Tafel am Talplatz verrät, wo.',
              'Find the spare fuse in one of the three stores in the west. The board on the square tells you where.',
              'Найди предохранитель в одном из трёх складов на западе. Доска на площади подскажет, где.',
            );
      }
      case P.Insert:
        return L3(
          'Zum Unterwerk am Ostende der Quergasse. Setz die Sicherung ein.',
          'To the substation at the east end of the cross lane. Insert the fuse.',
          'К подстанции в восточном конце переулка. Вставь предохранитель.',
        );
      case P.Fault:
        return L3(
          'Ein Abgang hat Kurzschluss: rote Lampe, Zeiger am Anschlag. Trenn nur diesen.',
          'One feeder is shorted: red lamp, needle at the stop. Disconnect only that one.',
          'Одна линия замкнута: красная лампа, стрелка на упоре. Отключи только её.',
        );
      case P.Climb:
        return L3(
          'Hinauf zur Spannstation im Oberhof, mit der Kabine oder über die Treppen.',
          'Up to the tension station in the upper yard, by cabin or by the stairs.',
          'Наверх к натяжной станции: кабиной или по лестницам.',
        );
      case P.Wheels:
        return L3(
          'Dreh beide Seilräder, bis die Marken oben stehen. Dann den Hebel ПУСК.',
          'Turn both wheels until the marks are at the top. Then the lever ПУСК.',
          'Поверни оба шкива метками вверх, затем рычаг ПУСК.',
        );
      case P.Brake:
        return L3(
          'Lös die Notbremse am Mast auf dem Aussichtsgrat.',
          'Release the emergency brake at the mast on the ridge.',
          'Сними тормоз у мачты на гребне.',
        );
    }
    return L3(
      'Talwärts zum Nachtwagen, mit der Kabine oder über die Treppen.',
      'Down to the night car, by cabin or by the stairs.',
      'Вниз к ночной машине: кабиной или по лестницам.',
    );
  }
  private read = false;
  get marks(): Mark[] {
    const F = `f${this.cfg.depot}1`;
    switch (this.phase) {
      case P.Board:
        return [this.mark('tafel'), this.mark('line0')];
      case P.Power:
        return [this.mark('line0')];
      case P.Fuse:
        // Ohne die Tafel sind nur die drei Lager bekannt
        return this.read ? [this.mark(F)] : [0, 1, 2].map((k) => this.mark(`f${k}1`));
      case P.Insert:
        return [this.mark('panel')];
      case P.Fault:
        return [this.mark('trenn1')];
      case P.Climb:
      case P.Wheels:
        return [this.mark('kupplung')];
      case P.Brake:
        return [this.mark('brake')];
    }
    return [];
  }
  /** Auf der Flucht laufen beide Kabinen; die oestliche liegt naeher. Die Laenge misst die Karte am wirklichen Weg. */
  get routes(): [Route, Route] {
    const [a, b] = this.n.routes,
      { low, up } = LINES[1];
    return [{ ...a, via: [...a.via, [up[0] + 2.2, up[2]], [low[0] + 2.2, low[2]]], ride: { from: a.via.length, sec: TRIP.down } }, b];
  }
  // ------------------------------------------------ Kabine
  /** Mitte der Kabine zur Stelle u; die Seile haengen in einem flachen Bogen ueber den Hoefen. */
  at(i: number, u = this.cabins[i].u): { x: number; y: number; z: number } {
    const { low: a, up: c } = LINES[i],
      w = smooth(0, 1, u) * 0.35 + u * 0.65;
    return { x: a[0] + (c[0] - a[0]) * w, y: a[1] + (c[1] - a[1]) * w + Math.sin(Math.PI * w) * 5.4, z: a[2] + (c[2] - a[2]) * w };
  }
  get live(): boolean {
    return this.phase >= P.Climb && this.line >= 0;
  }
  /** Nach dem Loesen der Bremse laufen beide Strecken. */
  private runs(i: number): boolean {
    return this.live && (this.line === i || this.phase >= P.Home);
  }
  /** Steht die Kabine an dieser Station? */
  docked(i: number, s: Side): boolean {
    const c = this.cabins[i];
    return !c.dir && (s === 'low' ? c.u <= 0 : c.u >= 1);
  }
  get riding(): boolean {
    return this.aboard;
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
      this.ride = { i, x: clamp(p.x - q.x, -0.62, 0.62), z: clamp(p.z - q.z, -1.05, 1.05) };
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
    const L = s === 'up' ? S.slice(0, 3) : S.slice(3);
    return this.node([...L].sort((a, b) => Math.hypot(a.x - E.x, a.z - E.z) - Math.hypot(b.x - E.x, b.z - E.z))[0]);
  }
  carry(dt: number, i: InputFrame): boolean {
    const R = this.ride;
    if (!R) return false;
    const p = this.m.player,
      q = this.at(R.i),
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
          const T = c.dir > 0 || this.phase < P.Home ? TRIP.up : TRIP.down;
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
        this.part(`lamp${i}${s}`).v = this.runs(i) ? (this.cabins[i].dir ? (time % 0.6 < 0.3 ? 1 : 0.1) : 1) : 0;
    if (this.ride) E.grace = Math.max(E.grace, 0.25);
    if (this.pal && this.ride) {
      const q = this.at(this.ride.i),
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
        if (Math.hypot(p.x - E.x, p.z - E.z) > 9 || Math.abs(p.y - E.y) > 3) {
          this.fooled++;
          this.decoys++;
        }
        this.bait = null;
      } else if (time - B.t > 70) this.bait = null;
    }
    if (this.phase === P.Climb && !this.ride && p.y > 9.2) this.go(P.Wheels);
    this.meters(dt);
    if (this.relief > 0 && (this.relief -= dt) <= 0) this.part('kupplung').v = 0;
    // Bremslicht: ruhig, solange sie haelt, blinkend auf der Flucht
    this.part('mast').v = this.phase >= P.Home ? (time % 0.9 < 0.45 ? 1 : 0.05) : this.phase >= P.Wheels ? 1 : 0.5;
  }
  /** Anzeigen im Unterwerk: der kurzgeschlossene Abgang schlaegt aus und flackert, die anderen stehen ruhig. */
  private meters(dt: number): void {
    const t = this.m.time,
      on = this.phase >= P.Fault;
    if (this.tripT > 0 && (this.tripT -= dt) <= 0) {
      // Falscher Abgang: der Schalter faellt von selbst zurueck, es kann neu gewaehlt werden
      this.part('trenn' + this.tripped).v = 0;
      this.tripped = -1;
    }
    for (let i = 0; i < 3; i++) {
      const bad = i === this.cfg.fault && this.phase === P.Fault,
        off = (this.phase > P.Fault && i === this.cfg.fault) || (this.tripped === i && this.tripT > 0);
      this.part('zeiger' + i).v = !on || off ? -0.95 : bad ? 0.95 + Math.sin(t * 37) * 0.06 : -0.12 + Math.sin(t * 1.3 + i) * 0.05;
      this.part('warn' + i).v = bad ? (Math.sin(t * 23) + Math.sin(t * 9.7) > -0.5 ? 1 : 0.2) : 0;
    }
  }
  /** Runde des Waerters: der beleuchtete Hang zieht ihn an, spaeter die Orte, an denen gearbeitet wird. */
  beat(): [number, number][] | null {
    if (this.phase >= P.Home)
      return [
        [34, -8],
        [12, 11],
        [-16, 8],
        [20, 45],
      ];
    if (this.phase >= P.Wheels)
      return [
        [-30, -20],
        [4, -26],
        [34, -52],
        [-10, -56],
      ];
    if (this.phase < P.Fuse) return null;
    return this.line === 0
      ? [
          [-40, 14],
          [-40, 1],
          [-56, 13],
          [-16, 8],
        ]
      : [
          [38, 11],
          [12, 11],
          [30, -6],
          [20, 45],
        ];
  }
  // ------------------------------------------------ Bedienung
  prompt(d: DeviceDef): Prompt | null {
    const q = this.ask(d);
    return q;
  }
  private ask(d: DeviceDef): Prompt | null {
    const n = d.name;
    if (n.startsWith('line')) {
      if (this.phase > P.Power) return null;
      return n === 'line0'
        ? {
            text: L3('Westhang: Tor zu den Lagern auf', 'West slope: opens the gate to the stores', 'Западный склон: ворота к складам'),
            ok: true,
          }
        : {
            text: L3(
              'Osthang: Tor zum Unterwerk und Ausgang auf',
              'East slope: opens the gate to substation and exit',
              'Восточный склон: ворота к подстанции и выходу',
            ),
            ok: true,
          };
    }
    if (n === 'tafel')
      return this.phase < P.Insert && !this.read
        ? { text: L3('Schichttafel lesen', 'Read the shift board', 'Прочитать доску'), ok: true }
        : null;
    if (/^f\d\d$/.test(n)) {
      if (this.phase !== P.Fuse && this.phase !== P.Power && this.phase !== P.Board) return null;
      if (Number(n[1]) !== this.cfg.depot)
        return { text: L3('Leer. Hier liegt nichts mehr', 'Empty. Nothing left here', 'Пусто'), ok: false };
      if (this.phase !== P.Fuse)
        return { text: L3('Erst Strom auf einen Hang legen', 'Power a slope first', 'Сначала подай ток'), ok: false };
      return this.part(n).on ? { text: L3('Diese Sicherung nehmen', 'Take this fuse', 'Взять этот предохранитель'), ok: true } : null;
    }
    if (n === 'panel') {
      if (this.phase < P.Insert)
        return { text: L3('Hier fehlt eine Sicherung', 'A fuse is missing here', 'Здесь нет предохранителя'), ok: false };
      return this.phase === P.Insert ? { text: L3('Sicherung einsetzen', 'Insert the fuse', 'Вставить предохранитель'), ok: true } : null;
    }
    if (n.startsWith('trenn'))
      return this.phase === P.Fault && this.tripT <= 0
        ? {
            text: L3(`Abgang ${Number(n[5]) + 1} trennen`, `Disconnect feeder ${Number(n[5]) + 1}`, `Отключить линию ${Number(n[5]) + 1}`),
            ok: true,
          }
        : null;
    if (n === 'rad0' || n === 'rad1')
      return this.phase === P.Wheels || this.phase === P.Climb
        ? n === 'rad0'
          ? { text: L3('Linkes Rad drehen', 'Turn the left wheel', 'Повернуть левый шкив'), ok: true }
          : {
              text: L3(
                'Rechtes Rad drehen, das linke läuft mit',
                'Turn the right wheel, the left one follows',
                'Повернуть правый: левый идёт следом',
              ),
              ok: true,
            }
        : null;
    if (n === 'kupplung')
      return this.phase === P.Wheels ? { text: L3('Räder einkuppeln', 'Engage the wheels', 'Включить сцепление'), ok: true } : null;
    if (n === 'brake')
      return this.phase === P.Brake
        ? { text: L3('Notbremse lösen', 'Release the brake', 'Снять тормоз'), ok: true }
        : this.phase === P.Wheels
          ? {
              text: L3('Sitzt fest: erst die Seilräder ausrichten', 'Stuck: align the wheels first', 'Заклинило: сначала выровняй шкивы'),
              ok: false,
            }
          : null;
    const m = /^(call|go)(\d)(low|up)$/.exec(n);
    if (!m) return null;
    const i = Number(m[2]),
      s = m[3] as Side,
      c = this.cabins[i];
    if (!this.runs(i)) return m[1] === 'call' ? { text: L3('Kein Strom', 'No power', 'Нет тока'), ok: false } : null;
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
    if (n === 'tafel') {
      this.read = true;
      this.sfx('map_open', d, 0.7);
      this.shift();
      if (this.phase === P.Board) this.go(P.Power);
      return true;
    }
    if (n.startsWith('line')) {
      this.line = Number(n.slice(-1));
      this.part('switch' + this.line).v = 1;
      this.sfx('lever', d, 0.9);
      const q = this.m.level.b.doors[this.leaf[this.line]];
      this.sfx('hinge', { x: q.x, y: q.y + 1, z: q.z }, 1, 'gate');
      this.diagram();
      this.go(P.Fuse);
      this.power();
      return true;
    }
    if (/^f\d\d$/.test(n)) {
      const i = Number(n[2]);
      if (i !== this.cfg.right) {
        // Falscher Griff: der Kasten kippt, das hoert man. Die Sicherung faellt zurueck, nichts ist verloren
        this.wrong++;
        this.sfx('bin_lid', d, 1, 'tin');
        this.m.noise(d.x, d.y - 1, d.z, 15);
        this.tell(
          this.read
            ? L3(
                'Falsches Zeichen. Auf der Tafel stand ein anderes.',
                'Wrong mark. The board showed another one.',
                'Не тот знак. На доске был другой.',
              )
            : L3(
                'Passt nicht. Das richtige Zeichen steht auf der Tafel am Talplatz.',
                'Does not fit. The right mark is on the board at the square.',
                'Не подходит. Нужный знак — на доске на площади.',
              ),
        );
        return true;
      }
      this.part(n).on = false;
      this.sfx('map_open', d, 0.7);
      this.go(P.Insert);
      return true;
    }
    if (n === 'panel') {
      this.part('socket').on = true;
      this.sfx('fuse_in', d, 1);
      this.go(P.Fault);
      return true;
    }
    if (n.startsWith('trenn')) {
      const i = Number(n[5]);
      this.part(n).v = 1;
      this.sfx('lever', d, 1.1, 'relay');
      if (i !== this.cfg.fault) {
        this.wrong++;
        this.tripped = i;
        this.tripT = 2.4;
        this.m.noise(d.x, d.y - 1, d.z, 18);
        this.tell(
          L3(
            'Der war in Ordnung. Der Schalter fällt zurück.',
            'That one was fine. The switch falls back.',
            'Эта была исправна. Рубильник отпал.',
          ),
          3.5,
        );
        return true;
      }
      // Das Knacken der Schuetze weckt einen Sucher; er geht dem Geraeusch nach, nicht dem Spieler
      const E = this.m.enemy;
      E.tell('alarm', d.at.x, d.at.y, d.at.z);
      this.m.emit({ k: 'believed', x: E.x, y: E.y, z: E.z });
      this.go(P.Climb);
      return true;
    }
    if (n === 'rad0' || n === 'rad1') {
      if (n === 'rad1') this.wheels[1] = (this.wheels[1] + 3) % 4;
      this.wheels[0] = (this.wheels[0] + 3) % 4;
      const g = this.part('griff' + n[3]);
      g.v = g.v ? 0 : 1;
      this.spin();
      this.sfx('valve_turn', d, 0.8);
      if (this.phase === P.Climb) this.go(P.Wheels);
      return true;
    }
    if (n === 'kupplung') {
      const K = this.part('kupplung');
      K.v = 1;
      if (this.wheels[0] || this.wheels[1]) {
        this.wrong++;
        this.relief = 1.4;
        this.sfx('crate', d, 1, 'slip');
        this.m.noise(d.x, d.y - 1, d.z, 17);
        this.wheels = [...this.cfg.wheels];
        this.spin();
        this.tell(
          L3(
            'Rutscht durch. Die Räder laufen in die Ausgangsstellung.',
            'It slips. The wheels run back to the start position.',
            'Проскальзывает. Шкивы вернулись в исходное.',
          ),
          4,
        );
        return true;
      }
      this.sfx('lever', d, 1.1, 'relay');
      this.go(P.Brake);
      return true;
    }
    if (n === 'brake') {
      this.part('brake').v = 1;
      // Die zweite Kabine haengt jetzt frei: ihr Gegengewicht hat sie zur Bergstation gezogen, sie wartet dort auf den Heimweg
      this.cabins[1 - this.line].u = 1;
      this.sfx('lever', d, 1.2, 'brake');
      this.m.noise(d.x, d.y - 1, d.z, 16);
      this.go(P.Home);
      this.power();
      this.gates();
      return true;
    }
    this.start(Number(n.slice(-4).match(/\d/)![0]), n.startsWith('go') ? 'lever' : 'post', d);
    return true;
  }
  /** Anzeige der Raeder nachfuehren; die Darstellung dreht weich dorthin. */
  private spin(): void {
    for (const i of [0, 1]) {
      const p = this.part('rad' + i),
        k = this.wheels[i];
      // Immer in dieselbe Richtung weiterdrehen
      let v = p.v;
      while (((Math.round(v) % 4) + 4) % 4 !== k) v--;
      p.v = v;
    }
  }
  private shift(quiet = false): void {
    const C = this.cfg,
      Q = {
        id: 'schicht',
        kind: 'plan' as const,
        title: L3('Schichttafel', 'Shift board', 'Доска смены'),
        rows: [...DEPOTS.map((q, i) => `|${q.mark}|${i === C.depot ? '!● ' + q.name.ru : q.name.ru}`), '^' + C.marks[C.right]],
        note: L3(
          `Ersatzteile: ${DEPOTS[C.depot].mark}, ${DEPOTS[C.depot].name.de}. Nur die Sicherung mit diesem Zeichen passt. Heute sitzt ein Posten bei ${DEPOTS[this.guard].mark}.`,
          `Spare parts: ${DEPOTS[C.depot].mark}, ${DEPOTS[C.depot].name.en}. Only the fuse with this mark fits. Tonight a guard sits at ${DEPOTS[this.guard].mark}.`,
          `Запчасти: ${DEPOTS[C.depot].mark}, ${DEPOTS[C.depot].name.ru}. Подходит только предохранитель с этим знаком. Сегодня пост у ${DEPOTS[this.guard].mark}.`,
        ),
      };
    if (quiet) this.papers.push(Q);
    else this.paper(Q);
  }
  private diagram(quiet = false): void {
    const D = {
      id: 'line',
      kind: 'line' as const,
      title: L3('Seilbahn', 'Cable car', 'Канатная дорога'),
      rows: [
        '|1 ЗАПАД|' + (this.line === 0 ? '!ТОК' : '—'),
        '|2 ВОСТОК|' + (this.line === 1 ? '!ТОК' : '—'),
        `>▲ ${TRIP.up} с   ▼ ${TRIP.down} с`,
      ],
      note: L3(
        'Oben und unten läutet eine Glocke, sobald die Kabine ankommt. Du kannst sie auch leer schicken.',
        'A bell rings when the car arrives at the top or bottom. You can send it empty, too.',
        'Наверху и внизу звонит колокол, когда приходит кабина. Её можно отправить пустой.',
      ),
    };
    if (quiet) this.papers.push(D);
    else this.paper(D);
  }
  fact(name: string): boolean {
    if (name === 'cabinDown') return [0, 1].some((i) => this.runs(i) && !this.docked(i, 'up'));
    return name === 'bell' && this.m.time - this.rang < 45;
  }
  get motor() {
    const i = this.moving;
    return i >= 0 ? { id: 'loop_winch' as const, ...this.at(i) } : null;
  }
  /** Kabine in Bewegung; die mit dem Spieler geht vor. */
  private get moving(): number {
    return this.ride ? this.ride.i : this.cabins.findIndex((c) => c.dir && c.t > DOOR);
  }
  sign(): RuleSign | null {
    const c = this.moving >= 0 ? this.cabins[this.moving] : null;
    if (c?.dir && c.t > DOOR) return { key: this.ride ? 'rule.riding' : 'rule.cabin', v: c.dir > 0 ? 1 - c.u : c.u, good: true };
    const a = this.m.time - this.rang;
    return a < 5 ? { key: 'rule.bell', v: 1 - a / 5, good: false } : null;
  }
  /** Zeile fuer die Ergebnisakte: nur, was wirklich geschah. */
  result() {
    return this.decoys
      ? L3('Leere Kabine als Köder: ' + this.decoys, 'Empty cabin as bait: ' + this.decoys, 'Пустая кабина как приманка: ' + this.decoys)
      : this.wrong
        ? L3(
            'Falsche Griffe an der Anlage: ' + this.wrong,
            'Wrong moves at the machinery: ' + this.wrong,
            'Ошибок на установке: ' + this.wrong,
          )
        : L3('Anlage ohne falschen Griff in Gang gesetzt', 'Machinery started without a wrong move', 'Установка запущена без ошибок');
  }
  next(): Next {
    const id = (n: string): Next => ({ device: this.dev(n).id }),
      odd = this.m.seed % 2;
    switch (this.phase) {
      case P.Board:
        return id('tafel');
      case P.Power:
        return id('line' + odd);
      case P.Fuse:
        return id(`f${this.cfg.depot}${this.cfg.right}`);
      case P.Insert:
        return id('panel');
      case P.Fault:
        return id('trenn' + this.cfg.fault);
      case P.Climb: {
        // Der Testspieler faehrt in jedem dritten Lauf, sonst nimmt er die Treppe
        if (this.ride) return null;
        const q = this.at(this.line, 0);
        if (this.m.seed % 3 === 0 && this.docked(this.line, 'low'))
          return { device: this.dev(`go${this.line}low`).id, step: { x: q.x + 0.35, y: q.y, z: q.z } };
        return id('rad0');
      }
      case P.Wheels:
        // Zuerst das rechte Rad (das linke laeuft mit), dann das linke
        return id(this.wheels[1] ? 'rad1' : this.wheels[0] ? 'rad0' : 'kupplung');
      case P.Brake:
        return id('brake');
    }
    return null;
  }
  protected pack(): Record<string, number> {
    return {
      ver: 2,
      line: this.line,
      top: this.line >= 0 && this.cabins[this.line].u > 0.5 ? 1 : 0,
      other: this.line >= 0 && this.cabins[1 - this.line].u > 0.5 ? 1 : 0,
      fooled: this.fooled,
      decoys: this.decoys,
      wrong: this.wrong,
      read: this.read ? 1 : 0,
      w0: this.wheels[0],
      w1: this.wheels[1],
    };
  }
  /** 0.13 kannte fuenf Schritte: Strom, Sicherung, Einsetzen, Hinauf, Oben, Flucht. */
  protected upgrade(s: MissionSave): MissionSave {
    if (s.v.ver === 2) return s;
    const step = [P.Board, P.Fuse, P.Insert, P.Climb, P.Climb, P.Home][s.step] ?? P.Board;
    return { step, v: { ...s.v, ver: 2, read: 1, w0: this.cfg.wheels[0], w1: this.cfg.wheels[1] } };
  }
  protected unpack(v: Record<string, number>): void {
    this.read = v.read === 1;
    this.fooled = v.fooled ?? 0;
    this.decoys = v.decoys ?? 0;
    this.wrong = v.wrong ?? 0;
    if (this.read) this.shift(true);
    if (this.phase < P.Fuse) return;
    this.line = v.line === 1 ? 1 : 0;
    // Eine Kabine, die gerade fuhr, steht nach dem Laden an ihrer naeheren Station
    this.cabins[this.line].u = v.top ? 1 : 0;
    this.cabins[1 - this.line].u = v.other ? 1 : 0;
    const q = (n: number | undefined, d: number): number => (n === undefined ? d : ((Math.round(n) % 4) + 4) % 4);
    this.wheels = [q(v.w0, this.cfg.wheels[0]), q(v.w1, this.cfg.wheels[1])];
    this.spin();
    this.part('switch' + this.line).v = 1;
    if (this.phase >= P.Insert) this.part(`f${this.cfg.depot}${this.cfg.right}`).on = false;
    this.part('socket').on = this.phase >= P.Fault;
    if (this.phase >= P.Climb) this.part('trenn' + this.cfg.fault).v = 1;
    if (this.phase >= P.Brake) this.part('kupplung').v = 1;
    this.part('brake').v = this.phase >= P.Home ? 1 : 0;
    this.diagram(true);
    this.power();
    this.gates();
  }
}
export type { Part };
