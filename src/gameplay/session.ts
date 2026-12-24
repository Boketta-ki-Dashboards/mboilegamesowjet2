import { Bus } from '../engine/events';
import { angDiff, clamp, damp, rng, type Rng } from '../engine/math';
import type { BuiltLevel } from '../levels/types';
import type { LockerDef, PosterSpot } from '../world/builder';
import type { Surface } from '../world/collision';
import { BODY, Militia, type PlayerView } from '../enemies/militia';
import { Player, stepNoise } from '../player/player';
import { DIFF, STAGES, type Difficulty } from './difficulty';
import { Flashlight, STUN_ANGLE, STUN_RANGE } from './flashlight';
import { activeMarkers, canCollect, collect, exitUnlocked, posterId, sanitize } from './progress';
import { SCRIPT, SIRENS, type Fx, type SirenKind } from './stages';
import { Civilians } from './civilians';
import { HorrorDirector, type HorrorEvent } from './horror';
import { Phantom } from '../enemies/phantom';
import { QuoteDeck } from '../story/quotes';

export interface InputFrame {
  mx: number;
  mz: number;
  lookX: number;
  lookY: number;
  sprint: boolean;
  crouch: boolean;
  interact: boolean;
  light: boolean;
  stun: boolean;
}
export const NO_INPUT: InputFrame = {
  mx: 0,
  mz: 0,
  lookX: 0,
  lookY: 0,
  sprint: false,
  crouch: false,
  interact: false,
  light: false,
  stun: false,
};
/** Inszenierung des toedlichen Zugriffs. Genau eine je Tod. */
export type CaptureVariant = 'front' | 'behind' | 'stairs' | 'locker';
export type SessionState = 'playing' | 'capture' | 'gameover' | 'complete';
export interface Focus {
  kind: 'poster' | 'locker' | 'door' | 'battery';
  id: number;
  key: string;
  ok: boolean;
  x: number;
  y: number;
  z: number;
}
export interface SessionEvents {
  collect: { id: string; n: number; total: number };
  stage: { n: number };
  mapUpdated: { active: string[] };
  exitUnlocked: object;
  hint: { key: string; dur?: number };
  inventory: object;
  light: { on: boolean };
  lightDenied: { why: 'cooldown' | 'empty' };
  stun: { energy: number };
  step: { surface: Surface; sprint: boolean; crouch: boolean };
  enemyStep: { x: number; y: number; z: number; surface: Surface; run: boolean };
  enemy: { e: string; x: number; y: number; z: number };
  /** Neuer Sichtkontakt mit der Miliz: first = zum ersten Mal, turn = beim Umdrehen, close = sehr nah, again = wieder entdeckt. */
  look: { k: number; kind: 'first' | 'turn' | 'close' | 'again' };
  locker: { id: number; phase: 'enter' | 'in' | 'exit' };
  door: { id: number; open: boolean; by: 'player' | 'enemy' };
  doorLocked: object;
  battery: { id: number };
  fx: { fx: Fx; x: number; y: number; z: number };
  /** Ereignis der Regie (Kategorien A bis C) */ horror: HorrorEvent;
  ghost: { e: 'appear' | 'notice' | 'rush' | 'hit' | 'escaped' | 'missed' | 'gone'; x: number; y: number; z: number };
  /** Nach einem Geist: Nummer in QUOTES */ quote: { i: number };
  siren: { kind: SirenKind; x0: number; z0: number; x1: number; z1: number; cx: number; cz: number; dur: number; gain: number };
  /** Funk, Rufe und Rauschen der Miliz */ say: { id: SayId; mode: 'shout' | 'radio'; x: number; y: number; z: number };
  civLeft: { x: number; y: number; z: number };
  capture: { kind: 'touch' | 'locker'; variant: CaptureVariant };
  gameover: object;
  complete: object;
}
export type SayId = 'stoyat' | 'stoy' | 'on_zdes' | 'podezd' | 'vizhu' | 'ne_upusti' | 'dvor' | 'static';
export interface SessionOpts {
  difficulty?: Difficulty;
  seed?: number;
  collected?: Iterable<string>;
  batteries?: Iterable<number>;
  /** Nur fuer Tests: Regie, Geist oder Bewohner abschalten */ quiet?: boolean;
}
interface LampFx {
  t0: number;
  t1: number;
  kind: 'flicker' | 'out';
  set: Set<number>;
}
export const CAPTURE_TIME = 2.1;

/** Vollstaendige Spielsimulation eines Kapitels, ohne Rendering/DOM. Fester Zeitschritt durch den Aufrufer. */
export class GameSession {
  readonly bus = new Bus<SessionEvents>();
  readonly player: Player;
  readonly light: Flashlight;
  readonly enemy: Militia;
  readonly rng: Rng;
  state: SessionState = 'playing';
  time = 0;
  collected: Set<string>;
  stage: number;
  focus: Focus | null = null;
  hidden = -1;
  lockerT = 0;
  lockerPhase: 'none' | 'enter' | 'in' | 'exit' = 'none';
  lockerOpen: number[];
  lockerFrom = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  doorA: number[];
  doorOn: boolean[];
  batteriesTaken = new Set<number>();
  threat = 0;
  canSee = false;
  captureT = 0;
  captureKind: 'touch' | 'locker' = 'touch';
  captureVariant: CaptureVariant = 'front';
  stuns = 0;
  lampOut = 0;
  exitOpen = false;
  readonly civ: Civilians;
  readonly dir: HorrorDirector;
  readonly ghost: Phantom;
  private readonly deck: QuoteDeck;
  /** Sekunden Benommenheit nach einem Geist; die ersten drei bremsen den Spieler. */ daze = 0;
  /** Erloschene Fenster: Nummer -> Zeitpunkt, an dem wieder Licht brennt. */ private winOff = new Map<number, number>();
  private sayT = 6;
  /** Schrank, den die Miliz gerade durchsucht (leer). */ peek = { id: -1, t: 0 };
  private queue: { t: number; fx: Fx }[] = [];
  private fired = new Set<number>();
  private lampFx: LampFx[] = [];
  private dimmed = new Set<number>();
  private lookCd = 0;
  /** Sekunden ohne bzw. mit ununterbrochenem Sichtkontakt zur Miliz (Hysterese). */ private lookOff = 99;
  private lookOn = 0;
  private looks = 0;
  private lookNear = false;
  private turnRate = 0;
  private litCache = 1;
  private litT = 0;
  constructor(
    readonly level: BuiltLevel,
    readonly o: SessionOpts = {},
  ) {
    const { b, def } = level,
      d = DIFF[o.difficulty ?? 'normal'];
    this.rng = rng((o.seed ?? def.seed) ^ 0x51f15e);
    this.player = new Player(d.stamina);
    this.light = new Flashlight(0.17 * d.drain);
    this.collected = sanitize(def.num, o.collected ?? []);
    this.stage = this.collected.size;
    for (const i of o.batteries ?? []) this.batteriesTaken.add(i);
    this.lockerOpen = b.lockers.map(() => 0);
    this.doorA = b.doors.map(() => 0);
    this.doorOn = b.doors.map(() => false);
    for (const q of b.doors) b.col.boxes[q.box].on = true;
    this.enemy = new Militia(
      {
        col: b.col,
        nav: level.nav,
        rng: this.rng,
        lockers: b.lockers,
        watch: b.watch,
        patrol: b.patrol,
        exit: b.exit,
        lamps: b.lamps.filter((l) => l.kind === 'street'),
        doors: b.doors.filter((q) => q.locked !== 'exit'),
        mods: { sight: def.mods?.sight ?? 1, hearing: def.mods?.hearing ?? 1, speed: def.mods?.speed ?? 1 },
        doorOpen: (i) => this.doorOn[i],
        doorLocked: (i) => b.doors[i].locked === 'exit' && !this.exitOpen,
        closed: (n) => !this.exitOpen && level.sealed[n] === 1,
        openDoor: (i) => this.setDoor(i, true, 'enemy'),
        emit: (e, q) => this.enemyEvent(e, q),
      },
      STAGES[this.stage],
      d,
    );
    const seed = o.seed ?? def.seed;
    this.civ = new Civilians(level, seed, o.quiet ? 0 : (def.civil ?? 0.8));
    this.civ.onLeave = (c) => this.bus.emit('civLeft', { x: c.x, y: c.y, z: c.z });
    this.dir = new HorrorDirector(level, seed);
    this.deck = new QuoteDeck(rng(seed ^ 0x3b9));
    const street = b.lamps.map((l) => (l.kind === 'street' && l.group === '' ? l : { x: 1e9, z: 1e9 }));
    this.ghost = new Phantom({
      col: b.col,
      nav: level.nav,
      rng: rng(seed ^ 0x91d5),
      vis: def.env.vis,
      lamps: street,
      keep: [
        ...b.posters.map((q) => ({ x: q.x, z: q.z, r: 2.6 })),
        ...b.lockers.map((q) => ({ x: q.x, z: q.z, r: 1.6 })),
        { x: b.exit.x, z: b.exit.z, r: 8 },
      ],
      closed: (n) => !this.exitOpen && level.sealed[n] === 1,
      militia: () => (this.enemy.visible ? this.enemy : null),
      emit: (e) => this.ghostEvent(e),
    });
    this.player.place(b.spawn.x, b.spawn.y, b.spawn.z, b.spawn.yaw ?? 0);
    if (exitUnlocked(def.num, this.collected)) {
      this.exitOpen = true;
      b.doors.forEach((q) => {
        if (q.locked === 'exit') this.setDoor(q.id, true, 'enemy');
      });
    }
    if (this.stage > 0) this.enemy.setStage(this.stage, STAGES[this.stage]);
    if (this.stage >= 3) this.dir.arm(12);
  }
  get num(): number {
    return this.level.def.num;
  }
  get active(): string[] {
    return activeMarkers(this.num, this.collected);
  }
  spot(id: string): PosterSpot {
    return this.level.b.posters.find((p) => posterId(this.num, p.n) === id)!;
  }
  view(): PlayerView {
    const p = this.player;
    return {
      x: p.x,
      y: p.y,
      z: p.z,
      yaw: p.yaw,
      height: p.height,
      crouch: p.crouch,
      sprinting: p.sprinting,
      lightOn: this.light.on,
      hidden: this.hidden >= 0 && this.lockerPhase !== 'exit',
      lit: this.litCache,
      speed: p.speed,
      vx: p.vx,
      vz: p.vz,
      zone: p.zone,
    };
  }

  tick(dt: number, i: InputFrame): void {
    if (this.state === 'gameover' || this.state === 'complete') return;
    this.time += dt;
    this.doorAnim(dt);
    if (this.state === 'capture') {
      this.captureT += dt;
      this.enemy.t += dt;
      if (this.captureT >= CAPTURE_TIME) {
        this.state = 'gameover';
        this.bus.emit('gameover', {});
      }
      return;
    }
    const p = this.player,
      b = this.level.b;
    i = this.seize(dt, i);
    this.light.update(dt);
    if (this.lampOut > 0) this.lampOut -= dt;
    this.lookCd = Math.max(0, this.lookCd - dt);
    this.turnRate = damp(this.turnRate, Math.abs(i.lookX) / dt, 7, dt);
    if (this.peek.t > 0) this.peek.t -= dt;
    // --- Spielerzustand: frei ODER im Schrank, nie beides
    if (this.hidden >= 0) this.lockerTick(dt, i);
    else {
      p.look(i.lookX, i.lookY);
      if (p.update(dt, i, b.col)) {
        const r = stepNoise(p.surface, p.sprinting, p.crouch);
        this.bus.emit('step', { surface: p.surface, sprint: p.sprinting, crouch: p.crouch > 0.4 });
        this.enemy.hear(p.x, p.y, p.z, r, this.view());
      }
    }
    if (this.state !== 'playing') return;
    this.focus = this.hidden >= 0 ? null : this.findFocus();
    if (i.interact) this.interact();
    if (i.light || i.stun) this.lamp(i.stun && !i.light);
    this.litT -= dt;
    if (this.litT <= 0) {
      this.litT = 0.25;
      this.litCache = this.exposure();
    }
    // --- Gegner
    this.canSee = this.enemyVisible();
    if (this.daze > 0 || this.ghost.state === 'NOTICE' || this.ghost.state === 'RUSH' || this.ghost.state === 'HIT')
      this.enemy.grace = Math.max(this.enemy.grace, 1);
    this.enemy.update(dt, this.view(), this.canSee);
    if (this.state !== 'playing') return;
    this.separate();
    this.look(dt);
    if (!this.o.quiet) this.haunt(dt);
    this.chatter(dt);
    this.runFx();
    const E = this.enemy,
      d = E.dist(p),
      T =
        E.state === 'CHASE' || E.state === 'LOCKER_INVESTIGATE'
          ? clamp(1.15 - d / 30, 0.45, 1)
          : E.state === 'ALERT'
            ? 0.7
            : E.state === 'SEARCH'
              ? clamp(0.55 - d / 60, 0.1, 0.5)
              : E.visible
                ? clamp(0.3 - d / 90, 0, 0.3)
                : 0;
    this.threat = damp(this.threat, T, T > this.threat ? 3 : 0.5, dt);
    if (this.exitOpen && this.hidden < 0 && Math.hypot(p.x - b.exit.x, p.z - b.exit.z) < b.exit.r && Math.abs(p.y - b.exit.y) < 1.6) {
      this.state = 'complete';
      this.bus.emit('complete', {});
    }
  }
  // ---------------------------------------------------------------- Interaktion
  private aim(x: number, y: number, z: number, max: number, lateral: number, ignore = ''): number {
    const p = this.player,
      dx = x - p.x,
      dy = y - p.eye,
      dz = z - p.z,
      d = Math.hypot(dx, dy, dz);
    if (d > max) return -1;
    const f = p.forward(),
      t = dx * f[0] + dy * f[1] + dz * f[2];
    if (t <= 0) return -1;
    const off = Math.sqrt(Math.max(0, d * d - t * t));
    if (off > lateral) return -1;
    if (!this.level.b.col.los(p.x, p.eye, p.z, x, y, z, ignore, false)) return -1;
    return off + d * 0.12;
  }
  private findFocus(): Focus | null {
    const p = this.player,
      b = this.level.b;
    let best: Focus | null = null,
      bs = 1e9;
    const put = (s: number, f: Focus): void => {
      if (s >= 0 && s < bs) {
        bs = s;
        best = f;
      }
    };
    for (const q of b.posters) {
      const id = posterId(this.num, q.n);
      if (this.collected.has(id)) continue;
      if ((p.x - q.x) * q.nx + (p.z - q.z) * q.nz < 0.1) continue;
      const ok = canCollect(this.num, this.collected, id);
      put(this.aim(q.x + q.nx * 0.06, q.y, q.z + q.nz * 0.06, 2.7, 0.62), {
        kind: 'poster',
        id: q.n,
        key: ok ? 'prompt.poster' : 'prompt.posterLocked',
        ok,
        x: q.x,
        y: q.y,
        z: q.z,
      });
    }
    for (const l of b.lockers) {
      const s = Math.sin(l.yaw),
        c = Math.cos(l.yaw);
      if ((p.x - l.x) * s + (p.z - l.z) * c < 0.25 || Math.abs(p.y - l.y) > 1) continue;
      put(this.aim(l.x + s * 0.33, l.y + 1.2, l.z + c * 0.33, 2.2, 0.75, 'locker' + l.id), {
        kind: 'locker',
        id: l.id,
        key: 'prompt.locker',
        ok: true,
        x: l.x + s * 0.33,
        y: l.y + 1.25,
        z: l.z + c * 0.33,
      });
    }
    for (const q of b.doors) {
      if (Math.abs(p.y - q.y) > 1.2) continue;
      const s = this.aim(q.x, q.y + 1.1, q.z, 2.3, 0.85, 'door' + q.id);
      const locked = q.locked === 'exit' && !this.exitOpen;
      put(s < 0 ? s : s + 0.15, {
        kind: 'door',
        id: q.id,
        key: locked ? 'prompt.doorLocked' : this.doorOn[q.id] ? 'prompt.doorClose' : 'prompt.doorOpen',
        ok: !locked,
        x: q.x,
        y: q.y + 1.1,
        z: q.z,
      });
    }
    b.batteries.forEach((q, k) => {
      if (!this.batteriesTaken.has(k))
        put(this.aim(q.x, q.y + 0.12, q.z, 2.4, 0.6), {
          kind: 'battery',
          id: k,
          key: 'prompt.battery',
          ok: true,
          x: q.x,
          y: q.y + 0.2,
          z: q.z,
        });
    });
    return best;
  }
  private interact(): void {
    if (this.hidden >= 0) {
      if (this.lockerPhase === 'in') {
        this.lockerPhase = 'exit';
        this.lockerT = 0;
        this.bus.emit('locker', { id: this.hidden, phase: 'exit' });
      }
      return;
    }
    const f = this.focus;
    if (!f) {
      this.bus.emit('inventory', {});
      return;
    }
    if (f.kind === 'poster') {
      const id = posterId(this.num, f.id),
        n = collect(this.num, this.collected, id);
      if (!n) {
        this.bus.emit('hint', { key: 'hint.notActive' });
        return;
      }
      this.collected = n;
      this.onCollected(id);
    } else if (f.kind === 'locker') this.enterLocker(this.level.b.lockers[f.id]);
    else if (f.kind === 'door') {
      if (!f.ok) {
        this.bus.emit('doorLocked', {});
        this.bus.emit('hint', { key: 'hint.exitLocked' });
      } else this.setDoor(f.id, !this.doorOn[f.id], 'player');
    } else {
      this.batteriesTaken.add(f.id);
      this.light.recharge(35);
      this.bus.emit('battery', { id: f.id });
    }
  }
  private onCollected(id: string): void {
    this.stage = this.collected.size;
    this.bus.emit('collect', { id, n: Number(id.slice(-2)), total: this.stage });
    this.enemy.setStage(this.stage, STAGES[this.stage]);
    if (!this.fired.has(this.stage)) {
      this.fired.add(this.stage);
      for (const fx of SCRIPT[this.stage - 1].fx) this.queue.push({ t: this.time + fx.at, fx });
    }
    this.bus.emit('stage', { n: this.stage });
    this.bus.emit('mapUpdated', { active: this.active });
  }
  setDoor(id: number, open: boolean, by: 'player' | 'enemy'): void {
    const q = this.level.b.doors[id];
    if (this.doorOn[id] === open || (q.locked === 'exit' && !this.exitOpen)) return;
    if (!open) {
      const near = (o: { x: number; y: number; z: number }): boolean =>
        Math.hypot(o.x - q.x, o.z - q.z) < 0.65 && Math.abs(o.y - q.y) < 1.5;
      if (near(this.player) || (this.enemy.visible && near(this.enemy))) return;
    }
    this.doorOn[id] = open;
    this.level.b.col.boxes[q.box].on = !open;
    this.bus.emit('door', { id, open, by });
    if (by === 'player') this.enemy.hear(q.x, q.y, q.z, 7, this.view());
  }
  private doorAnim(dt: number): void {
    for (let i = 0; i < this.doorA.length; i++) this.doorA[i] = damp(this.doorA[i], this.doorOn[i] ? 1 : 0, 6, dt);
    for (let i = 0; i < this.lockerOpen.length; i++) {
      const t =
        (this.hidden === i &&
          ((this.lockerPhase === 'enter' && this.lockerT < 0.42) || (this.lockerPhase === 'exit' && this.lockerT > 0.0))) ||
        (this.peek.id === i && this.peek.t > 0) ||
        (this.state === 'capture' && this.captureKind === 'locker' && this.enemy.lockerId === i)
          ? 1
          : 0;
      this.lockerOpen[i] = damp(this.lockerOpen[i], t, 11, dt);
    }
  }
  // ---------------------------------------------------------------- Schrank
  private enterLocker(l: LockerDef): void {
    const p = this.player,
      inSight = this.enemy.visible && this.enemy.sees(this.view());
    this.lockerFrom = { x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch };
    this.hidden = l.id;
    this.lockerPhase = 'enter';
    this.lockerT = 0;
    this.light.on = false;
    p.vx = p.vz = p.speed = 0;
    p.crouch = 0;
    this.focus = null;
    this.bus.emit('locker', { id: l.id, phase: 'enter' });
    const r = this.enemy.onLocker(l.id, this.view(), inSight);
    if (r === 'caught') this.bus.emit('hint', { key: 'hint.lockerSeen' });
  }
  private lockerTick(dt: number, i: InputFrame): void {
    const l = this.level.b.lockers[this.hidden],
      p = this.player;
    this.lockerT += dt;
    const face = l.yaw + Math.PI;
    if (this.lockerPhase === 'enter' && this.lockerT >= 0.8) {
      this.lockerPhase = 'in';
      this.bus.emit('locker', { id: l.id, phase: 'in' });
    }
    if (this.lockerPhase === 'in') {
      p.look(i.lookX * 0.6, i.lookY * 0.6);
      let q = (p.yaw - face) % (Math.PI * 2);
      if (q > Math.PI) q -= Math.PI * 2;
      if (q < -Math.PI) q += Math.PI * 2;
      p.yaw = face + clamp(q, -0.6, 0.6);
      p.pitch = clamp(p.pitch, -0.3, 0.3);
    }
    if (this.lockerPhase !== 'exit') {
      p.x = l.x;
      p.y = p.vy = l.y;
      p.z = l.z;
      if (this.lockerPhase === 'enter') {
        p.yaw = face;
        p.pitch = 0;
      }
    } else {
      const ex = l.x + Math.sin(l.yaw) * 0.82,
        ez = l.z + Math.cos(l.yaw) * 0.82;
      if (this.lockerT >= 0.45) {
        const r = this.level.b.col.resolve(ex, ez, 0.3, l.y),
          g = this.level.b.col.ground(r.x, r.z, l.y);
        p.x = r.x;
        p.z = r.z;
        p.y = p.vy = g.y;
        this.hidden = -1;
        this.lockerPhase = 'none';
      }
    }
  }
  // ---------------------------------------------------------------- Licht
  stunTarget(): boolean {
    const E = this.enemy;
    if (!E.stunnable || this.hidden >= 0) return false;
    const p = this.player,
      tx = E.x,
      ty = E.y + 1.45,
      tz = E.z,
      dx = tx - p.x,
      dy = ty - p.eye,
      dz = tz - p.z,
      d = Math.hypot(dx, dy, dz);
    if (d > STUN_RANGE) return false;
    const f = p.forward();
    if (Math.acos(clamp((dx * f[0] + dy * f[1] + dz * f[2]) / Math.max(d, 0.01), -1, 1)) > STUN_ANGLE + (d < 2 ? 0.3 : 0)) return false;
    return this.level.b.col.los(p.x, p.eye, p.z, tx, ty, tz);
  }
  /** Vorrang: gueltiges Ziel + bereit -> Stun. Sonst schaltet F die Lampe normal; die reine Stun-Taste tut dann nichts. */
  private lamp(stunOnly: boolean): void {
    if (this.hidden >= 0) return;
    if (this.lampOut > 0) {
      this.bus.emit('lightDenied', { why: 'empty' });
      return;
    }
    if (this.light.stunReady && this.stunTarget()) {
      this.light.stun();
      this.stuns++;
      this.enemy.stun();
      this.bus.emit('stun', { energy: this.light.energy });
      return;
    }
    if (stunOnly) {
      this.bus.emit('lightDenied', { why: this.light.locked ? 'cooldown' : 'empty' });
      return;
    }
    if (this.light.toggle()) this.bus.emit('light', { on: this.light.on });
    else this.bus.emit('lightDenied', { why: this.light.locked ? 'cooldown' : 'empty' });
  }
  private exposure(): number {
    const p = this.player;
    let s = 0;
    this.level.b.lamps.forEach((l, k) => {
      if (l.int <= 0) return;
      const d = Math.hypot(l.x - p.x, l.z - p.z);
      if (d < l.range && Math.abs(l.y - p.y) < 8) s += this.lampLevel(k) * (1 - d / l.range);
    });
    return clamp(0.84 + s * 0.3, 0.84, 1.18);
  }
  /** Helligkeit einer Leuchte 0..1 zur Spielzeit; Quelle fuer Bild UND Wahrnehmung. */
  lampLevel(k: number): number {
    if (this.dimmed.has(k) || (this.ghost.active && this.ghost.lamp === k)) return 0;
    const l = this.level.b.lamps[k],
      t = this.time;
    let v = 1;
    for (const f of this.lampFx)
      if (t >= f.t0 && t < f.t1 && f.set.has(k))
        v = f.kind === 'out' ? 0 : Math.sin(t * 31 + l.phase * 7) + Math.sin(t * 17.3 + l.phase * 3) > -0.4 ? 1 : 0.12;
    if (l.group === 'cycA' || l.group === 'cycB') v *= this.cycle(l.group === 'cycA');
    if (l.group === 'flick') {
      // Alte Leuchte: meist ruhig, dann ein paar Sekunden Zucken
      if (Math.sin(t * 0.83 + l.phase) + Math.sin(t * 0.37 + 2) > 1.05) v *= Math.sin(t * 41) + Math.sin(t * 23) > -0.2 ? 1 : 0.18;
    }
    if (l.group === 'gust') {
      const g = this.gust();
      if (g > 0) v *= Math.sin(t * 13 + l.phase * 9) > -0.2 ? 1 : 0.25;
    }
    return v;
  }
  /** Norilsk: deterministischer Lichtwechsel, 22 s je Phase, 3 s vorher akustisch angekuendigt. */
  static readonly CYCLE = 22;
  cycle(a: boolean): number {
    const P = GameSession.CYCLE,
      u = this.time % (2 * P),
      on = u < P === a,
      e = u % P;
    return on ? clamp(e / 0.8, 0.08, 1) : clamp(1 - e / 0.8, 0.08, 1);
  }
  cycleWarning(): boolean {
    return this.time % GameSession.CYCLE > GameSession.CYCLE - 3;
  }
  /** Magadan: Boeen alle 37 s, 4 s lang; 2 s vorher hoerbar. */
  gust(): number {
    const u = this.time % 37;
    return u > 33 ? 1 : 0;
  }
  // ---------------------------------------------------------------- Wahrnehmung des Spielers
  private enemyVisible(): boolean {
    const E = this.enemy,
      p = this.player;
    if (!E.visible) return false;
    const dx = E.x - p.x,
      dz = E.z - p.z,
      d = Math.hypot(dx, dz);
    if (d > this.level.def.env.vis * 1.25) return false;
    const f = p.forward(),
      k = (dx * f[0] + dz * f[2]) / (Math.max(d, 0.01) * Math.hypot(f[0], f[2]));
    if (k < 0.64) return false;
    const c = this.level.b.col;
    return c.los(p.x, p.eye, p.z, E.x, E.y + 1.7, E.z) || c.los(p.x, p.eye, p.z, E.x, E.y + 1.1, E.z);
  }
  /**
   * Erkennt echte neue Sichtkontakte. Bis 0.9.0 war der Schreckton an 9 s ohne Sicht gebunden und blieb deshalb meist aus.
   * Jetzt genuegen 1,1 s ohne Sicht; 0,07 s Bestaetigung und eine Sperre von 2,2 s verhindern Flattern an Kanten.
   */
  private look(dt: number): void {
    if (!this.canSee) {
      this.lookOn = 0;
      this.lookOff += dt;
      if (this.lookOff > 1.1) this.lookNear = false;
      return;
    }
    this.lookOn += dt;
    const d = this.enemy.dist(this.player),
      fresh = this.lookOff > 1.1,
      near = d < 7 && !this.lookNear;
    if (this.lookOn < 0.07 || (!fresh && !near)) return;
    const turn = this.turnRate > 1.6;
    this.lookOff = 0;
    if (near) this.lookNear = true;
    if (this.lookCd > (near ? 1.2 : 0)) return;
    this.lookCd = 2.2;
    const kind = this.looks++ === 0 ? 'first' : near ? 'close' : turn ? 'turn' : 'again';
    this.bus.emit('look', { k: clamp(1.25 - d / 38 + (near ? 0.2 : 0), 0.35, 1.2), kind });
  }
  /** Zwei Koerper koennen nicht am selben Ort sein: der Spieler wird um die Figur herumgeschoben, nie hindurchgelassen. */
  private separate(): void {
    const E = this.enemy,
      p = this.player;
    if (!E.visible || this.hidden >= 0 || Math.abs(E.y - p.y) > 1.3) return;
    const R = E.state === 'STUNNED' ? 0.5 : BODY + 0.3,
      dx = p.x - E.x,
      dz = p.z - E.z,
      d = Math.hypot(dx, dz);
    if (d >= R) return;
    const nx = d > 1e-3 ? dx / d : Math.sin(E.yaw),
      nz = d > 1e-3 ? dz / d : Math.cos(E.yaw),
      c = this.level.b.col,
      q = c.resolve(E.x + nx * R, E.z + nz * R, 0.3, p.y, p.height),
      g = c.ground(q.x, q.z, p.y);
    if (Math.abs(g.y - p.y) > 0.5 || Math.hypot(q.x - p.x, q.z - p.z) > R + 0.1) return;
    p.x = q.x;
    p.z = q.z;
    p.y = g.y;
  }
  // ---------------------------------------------------------------- Ereignisse
  private enemyEvent(e: string, q?: { kind?: 'touch' | 'locker'; id?: number }): void {
    const E = this.enemy;
    if (e === 'step') {
      this.bus.emit('enemyStep', { x: E.x, y: E.y, z: E.z, surface: this.level.b.col.ground(E.x, E.z, E.y).surface, run: E.speed > 2.8 });
      return;
    }
    if (e === 'capture') {
      if (this.state !== 'playing') return;
      this.state = 'capture';
      this.captureT = 0;
      this.captureKind = q?.kind ?? 'touch';
      this.captureVariant = this.variant();
      this.queue.length = 0;
      this.light.on = false;
      this.focus = null;
      this.bus.emit('capture', { kind: this.captureKind, variant: this.captureVariant });
      return;
    }
    if (e === 'peek' && q?.id !== undefined) {
      // Sitzt der Spieler unentdeckt darin, ruettelt er nur am Griff und geht weiter
      if (q.id === this.hidden) e = 'rattle';
      else this.peek = { id: q.id, t: 1.5 };
    }
    if (e === 'chase' && this.sayT < 8) {
      this.say(this.rng() < 0.5 ? 'stoyat' : 'stoy', 'shout');
      this.sayT = 9 + this.rng() * 4;
    } else if (e === 'search') {
      this.say(this.player.zone > 0 ? 'podezd' : this.rng() < 0.5 ? 'dvor' : 'ne_upusti', 'radio');
      this.sayT = 12;
    }
    this.bus.emit('enemy', { e, x: E.x, y: E.y, z: E.z });
  }
  private variant(): CaptureVariant {
    if (this.captureKind === 'locker') return 'locker';
    const E = this.enemy,
      p = this.player,
      f = p.forward(),
      k = ((E.x - p.x) * f[0] + (E.z - p.z) * f[2]) / (Math.max(0.01, E.dist(p)) * Math.max(0.01, Math.hypot(f[0], f[2])));
    if (k < 0.1) return 'behind';
    return p.zone > 0 && /подъезд/i.test(this.level.b.zones[p.zone].name) ? 'stairs' : 'front';
  }
  private runFx(): void {
    if (!this.queue.length) return;
    const due = this.queue.filter((q) => q.t <= this.time);
    if (!due.length) return;
    this.queue = this.queue.filter((q) => q.t > this.time);
    const p = this.player,
      L = this.level.b.lamps;
    for (const { fx } of due) {
      let x = p.x,
        y = p.y + 1.4,
        z = p.z;
      if (fx.type === 'sound' && fx.where && fx.where !== 'none') {
        const a = p.yaw + (fx.where === 'behind' ? 0 : fx.where === 'far' ? Math.PI * (0.5 + this.rng()) : this.rng() * 6.28),
          r = fx.where === 'behind' ? 7 : fx.where === 'far' ? 34 : 8;
        x += Math.sin(a) * r;
        z += Math.cos(a) * r;
        y += fx.where === 'far' ? 6 : 0;
      }
      if (fx.type === 'flicker' || fx.type === 'blackout') {
        const set = new Set<number>();
        L.forEach((l, k) => {
          if (l.group !== 'exit' && this.rng() < fx.frac && Math.hypot(l.x - p.x, l.z - p.z) < 60) set.add(k);
        });
        this.lampFx.push({ t0: this.time, t1: this.time + fx.dur, kind: fx.type === 'blackout' ? 'out' : 'flicker', set });
      } else if (fx.type === 'sector') {
        // Stromausfall in einer Himmelsrichtung: ein ganzer Teil des Viertels wird dunkel, der Rest bleibt hell
        const a = this.rng() * 6.283,
          set = new Set<number>();
        L.forEach((l, k) => {
          if (l.group !== 'exit' && !l.group.startsWith('beacon') && (l.x - p.x) * Math.sin(a) + (l.z - p.z) * Math.cos(a) > -4) set.add(k);
        });
        this.lampFx.push({ t0: this.time, t1: this.time + fx.dur, kind: 'out', set });
        this.level.b.windows.forEach((w, k) => {
          if ((w.x - p.x) * Math.sin(a) + (w.z - p.z) * Math.cos(a) > 6 && !this.winOff.has(k)) this.winOff.set(k, this.time + fx.dur);
        });
      } else if (fx.type === 'windows')
        this.level.b.windows.forEach((_, k) => {
          if (this.rng() < fx.frac) this.winOff.set(k, 1e9);
        });
      else if (fx.type === 'phantom') this.dir.arm();
      else if (fx.type === 'siren') this.siren(fx.kind, fx.gain ?? 1);
      else if (fx.type === 'radio') this.say('static', 'radio');
      else if (fx.type === 'dim')
        L.forEach((l, k) => {
          if (l.kind === 'street' && l.group === '' && this.rng() < fx.frac) this.dimmed.add(k);
        });
      else if (fx.type === 'lamp') this.lampOut = fx.dur;
      else if (fx.type === 'approach') this.enemy.relocateNear(this.view(), fx.min, fx.max);
      else if (fx.type === 'exit') {
        this.exitOpen = true;
        this.level.b.doors.forEach((q) => {
          if (q.locked === 'exit') this.setDoor(q.id, true, 'enemy');
        });
        this.bus.emit('exitUnlocked', {});
      }
      this.bus.emit('fx', { fx, x, y, z });
    }
    this.lampFx = this.lampFx.filter((f) => f.t1 > this.time);
  }
  // ---------------------------------------------------------------- Regie, Geist, Bewohner
  private haunt(dt: number): void {
    const p = this.player,
      E = this.enemy,
      b = this.level.b,
      G = this.ghost,
      hunted = E.state === 'CHASE' || E.state === 'ALERT' || E.state === 'LOCKER_INVESTIGATE';
    this.civ.update(dt, this.stage, { x: p.x, y: p.y, z: p.z, eye: p.eye, yaw: p.yaw }, E);
    const eye = { x: p.x, y: p.y, z: p.z, ey: p.eye, yaw: p.yaw, pitch: p.pitch, zone: p.zone, vx: p.vx, vz: p.vz };
    // Miliz geht vor: solange sie jagt oder der Spieler im Schrank sitzt, zieht sich der wartende Geist zurueck
    if (G.state === 'STAND' && (hunted || this.hidden >= 0)) {
      G.clear();
      this.dir.ghostDone('missed', this.stage);
    }
    G.update(dt, eye);
    if (this.daze > 0) this.daze = Math.max(0, this.daze - dt);
    for (const [k, t] of this.winOff) if (t <= this.time) this.winOff.delete(k);
    for (const q of this.winBack) if (q.t <= this.time) this.winOff.set(q.k, 1e9);
    this.winBack = this.winBack.filter((q) => q.t > this.time);
    this.dir.update(dt, {
      stage: this.stage,
      time: this.time,
      p: { x: p.x, y: p.y, z: p.z, eye: p.eye, yaw: p.yaw, zone: p.zone, speed: p.speed },
      hidden: this.hidden >= 0,
      hunted,
      searching: E.state === 'SEARCH' || (E.visible && E.dist(p) < 14),
      threat: this.threat,
      ghost: G.active,
      dazed: this.daze > 0,
      lampLevel: (k) => this.lampLevel(k),
      windowOn: (k) => this.windowOn(k),
      sees: (x, y, z) => b.col.los(p.x, p.eye, p.z, x, y, z),
      stare: () => this.civ.stare(p),
      summon: () => G.appear(eye),
      emit: (e) => this.horror(e),
    });
  }
  private winBack: { k: number; t: number }[] = [];
  windowOn(k: number): boolean {
    return !this.winOff.has(k);
  }
  private horror(e: HorrorEvent): void {
    if (e.id === 'lampPass') this.lampFx.push({ t0: this.time, t1: this.time + e.dur, kind: 'out', set: new Set([e.ref]) });
    else if (e.id === 'windowOff') this.winOff.set(e.ref, this.time + e.dur);
    else if (e.id === 'windowOn') {
      // Kurz Licht in einer Wohnung, die laengst dunkel war
      this.winOff.delete(e.ref);
      this.winBack.push({ k: e.ref, t: this.time + e.dur });
    } else if (e.id === 'lockerCreak' && e.ref !== this.hidden) this.peek = { id: e.ref, t: 1.1 };
    this.bus.emit('horror', e);
  }
  private ghostEvent(e: SessionEvents['ghost']['e']): void {
    const G = this.ghost;
    this.bus.emit('ghost', { e, x: G.x, y: G.y, z: G.z });
    if (e === 'notice') this.enemy.grace = Math.max(this.enemy.grace, 4);
    else if (e === 'hit') {
      // Nicht toedlich: Lampe faellt aus, kurze Benommenheit, danach hat der Spieler Schonzeit vor der Miliz
      this.daze = 6.5;
      this.lampOut = Math.max(this.lampOut, 5.5);
      this.enemy.grace = Math.max(this.enemy.grace, 8.5);
      this.queueQuote = this.time + 0.95;
      this.dir.ghostDone('hit', this.stage);
    } else if (e === 'escaped') this.dir.ghostDone('escaped', this.stage);
    else if (e === 'missed') this.dir.ghostDone('missed', this.stage);
  }
  private queueQuote = Infinity;
  /** Waehrend des Geisterschrecks wird der Blick herumgerissen; danach laeuft es sich drei Sekunden schwer. */
  private seize(dt: number, i: InputFrame): InputFrame {
    if (this.time >= this.queueQuote) {
      this.queueQuote = Infinity;
      this.bus.emit('quote', { i: this.deck.next() });
    }
    const G = this.ghost,
      p = this.player;
    if (G.state === 'HIT') {
      const a = Math.atan2(-(G.x - p.x), -(G.z - p.z)),
        k = 1 - Math.exp(-13 * dt);
      p.yaw += angDiff(p.yaw, a) * k;
      p.pitch += (Math.atan2(G.face - p.eye, Math.max(0.6, G.dist(p))) * 0.8 - p.pitch) * k;
      return NO_INPUT;
    }
    if (this.daze > 3) return { ...i, mx: i.mx * 0.55, mz: i.mz * 0.55, sprint: false, light: false, stun: false };
    return i;
  }
  /** Sirene mit Weg: Bogen um den Spieler, weit ausserhalb der Sichtweite. */
  private siren(kind: SirenKind, gain: number): void {
    const S = SIRENS[kind],
      p = this.player,
      plant = this.level.b.spots.find((q) => q.kind === 'plant'),
      a = kind === 'plant' && plant ? Math.atan2(plant.x - p.x, plant.z - p.z) : this.rng() * 6.283,
      c = a + S.arc * (this.rng() < 0.5 ? -1 : 1),
      at = (w: number, d: number): [number, number] => [p.x + Math.sin(w) * d, p.z + Math.cos(w) * d],
      [x0, z0] = at(a, S.from),
      [x1, z1] = at(c, S.to),
      [cx, cz] = at((a + c) / 2, kind === 'pass' ? 24 : (S.from + S.to) / 2);
    this.bus.emit('siren', { kind, x0, z0, x1, z1, cx, cz, dur: S.dur, gain });
    this.civ.siren(x0, z0);
  }
  private say(id: SayId, mode: 'shout' | 'radio'): void {
    const E = this.enemy;
    this.bus.emit('say', { id, mode, x: E.x, y: E.y + 1.5, z: E.z });
  }
  /** Funkverkehr auf Streife; Rufe kommen ueber enemyEvent. */
  private chatter(dt: number): void {
    const E = this.enemy;
    this.sayT -= dt;
    if (this.sayT > 0 || !E.visible || this.stage < 2 || E.grace > 0) return;
    const d = E.dist(this.player);
    if (E.state === 'CHASE') {
      if (E.sinceSeen < 0.5) this.say('vizhu', 'radio');
      this.sayT = 10 + this.rng() * 6;
    } else if (d < 34 && (E.state === 'PATROL' || E.state === 'WATCH' || E.state === 'FOLLOW')) {
      this.say(this.stage >= 3 && this.rng() < 0.35 ? 'on_zdes' : 'static', 'radio');
      this.sayT = 20 + this.rng() * 18;
    } else this.sayT = 3;
  }
  /** Fuer Kontrollpunkte (leichter Modus). Nie waehrend einer Capture-Sequenz aufrufen. */
  snapshot(): { collected: string[]; batteries: number[] } | null {
    return this.state === 'playing' ? { collected: [...this.collected], batteries: [...this.batteriesTaken] } : null;
  }
  dispose(): void {
    this.bus.clear();
    this.queue.length = 0;
    this.lampFx.length = 0;
  }
}
