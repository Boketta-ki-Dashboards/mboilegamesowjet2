import type { GameSession } from '../gameplay/session';
import { GameSession as GS } from '../gameplay/session';
import type { BuiltLevel } from '../levels/types';
import type { Surface } from '../world/collision';
import type { AudioEngine } from './audio';
import { clamp } from '../engine/math';
const STEP: Record<Surface, [string, number]> = {
  snow: ['step_snow_', 12],
  concrete: ['step_stone_', 6],
  stone: ['step_stone_', 6],
  asphalt: ['step_stone_', 6],
  wet: ['step_wet_', 6],
  wood: ['step_wood_', 5],
  metal: ['step_metal_', 6],
  lino: ['step_wood_', 5],
  gravel: ['step_snow_', 12],
};
export interface Cue {
  key: string;
  dir?: number;
}
/** Uebersetzt Simulationsereignisse in raeumlichen Klang. Entscheidet nichts ueber den Spielverlauf. */
export class AudioDirector {
  private heartT = 0;
  private breathT = 0;
  private farT = 6;
  private hornT = 20;
  private lastStep = -1;
  private warnFlag = false;
  private gustFlag = false;
  private enemyBreath = 3;
  private whisperT = 40;
  cue: (c: Cue) => void = () => {};
  private echoBase: number;
  constructor(
    private A: AudioEngine,
    private s: GameSession,
    private L: BuiltLevel,
  ) {
    this.echoBase = L.def.env.echo;
    A.echo = this.echoBase;
    const b = s.bus,
      r = (n: number): number => {
        let k = Math.floor(Math.random() * n);
        if (k === this.lastStep) k = (k + 1) % n;
        this.lastStep = k;
        return k;
      };
    const E = s.enemy,
      P = s.player;
    b.on('step', (e) => {
      const [p, n] = STEP[e.surface];
      A.play(p + r(n), {
        gain: (e.crouch ? 0.16 : e.sprint ? 0.55 : 0.36) * (e.surface === 'lino' ? 0.6 : 1),
        rate: 0.93 + Math.random() * 0.14,
        id: 'pstep',
        limit: 3,
        echo: 0.8,
      });
    });
    b.on('enemyStep', (e) => {
      const los = L.b.col.los(P.x, P.eye, P.z, e.x, e.y + 1.2, e.z),
        m = e.surface === 'metal';
      A.play(m ? 'step_metal_' + r(6) : e.surface === 'snow' ? 'step_enemy_snow_' + r(5) : 'step_enemy_' + r(5), {
        at: { x: e.x, y: e.y + 0.1, z: e.z },
        gain: e.run ? 1.5 : 1.05,
        rate: 0.9 + Math.random() * 0.1,
        ref: e.run ? 3.4 : 2.6,
        roll: 1.15,
        muffle: los ? 0 : 0.42,
        id: 'estep',
        limit: 4,
      });
      if (e.run || E.dist(P) < 14) this.cue({ key: e.run ? 'cue.run' : 'cue.steps', dir: this.dir(e.x, e.z) });
    });
    b.on('collect', () => {
      A.play('paper_tear', { gain: 0.75 });
    });
    b.on('light', (e) => A.play(e.on ? 'lamp_on' : 'lamp_off', { gain: 0.6, echo: 0.2 }));
    b.on('lightDenied', (e) => A.play(e.why === 'cooldown' ? 'fuse' : 'lamp_off', { gain: 0.3 }));
    b.on('stun', () => {
      A.play('stun', { gain: 0.95 });
      this.heartT = 0;
    });
    b.on('battery', () => A.play('battery', { gain: 0.6 }));
    b.on('doorLocked', () => A.play('handle', { gain: 0.7 }));
    b.on('door', (e) => {
      const d = L.b.doors[e.id];
      A.play((e.open ? 'door_open_' : 'door_close_') + (e.id % 3), { at: { x: d.x, y: d.y + 1, z: d.z }, gain: 0.95, ref: 2.6 });
      if (e.by === 'enemy') this.cue({ key: 'cue.door', dir: this.dir(d.x, d.z) });
    });
    b.on('locker', (e) => {
      if (e.phase === 'enter') A.play('locker_open', { gain: 0.6 });
      else if (e.phase === 'in') A.play('locker_close', { gain: 0.65 });
      else A.play('locker_open', { gain: 0.6, rate: 1.06 });
    });
    b.on('enemy', (e) => {
      const at = { x: e.x, y: e.y + 1.5, z: e.z };
      if (e.e === 'alert') A.play('alert', { gain: 0.95 * A.s.scareVol, limit: 1 });
      else if (e.e === 'handle') {
        A.play('handle', { at, gain: 1.3 });
        this.cue({ key: 'cue.handle', dir: this.dir(e.x, e.z) });
      } else if (e.e === 'rattle') {
        A.play('handle', { at, gain: 1.2, rate: 0.85 });
        A.play('breath_enemy_0', { at, gain: 1 });
        this.cue({ key: 'cue.rattle', dir: this.dir(e.x, e.z) });
      } else if (e.e === 'lost') this.cue({ key: 'cue.lost' });
    });
    b.on('look', (e) => A.play('look_' + Math.floor(Math.random() * 3), { gain: 0.62 * e.k * A.s.scareVol, limit: 1 }));
    b.on('capture', (e) => {
      A.stopLoops([], 0.08);
      if (e.kind === 'locker') A.play('locker_rip', { gain: 1 });
      A.play('grab', { gain: 1 });
      A.play('jumpscare', { gain: 1.15 * A.s.scareVol * (A.s.softHorror ? 0.5 : 1), limit: 1, id: 'jumpscare', dry: true });
      A.muffle(0);
    });
    b.on('fx', ({ fx, x, y, z }) => {
      if (fx.type === 'sound') {
        const long = ['siren_far', 'siren_near', 'gramophone'].includes(fx.id) || fx.id.startsWith('wh_'),
          at = fx.where === 'none' ? undefined : { x, y, z };
        const o = { at, gain: (fx.gain ?? 1) * (fx.where === 'far' ? 2.4 : 1), ref: fx.where === 'far' ? 12 : 3, roll: 0.9 };
        if (long) void A.clip(fx.id, { ...o, bus: fx.id === 'gramophone' ? 'music' : 'sfx' });
        else A.play(fx.id, o);
        if (fx.id.startsWith('siren')) this.cue({ key: 'cue.siren', dir: this.dir(x, z) });
        if (fx.id.startsWith('wh_')) this.cue({ key: 'cue.whisper', dir: this.dir(x, z) });
      } else if (fx.type === 'voice') void A.clip('vo_' + fx.id, { gain: 0.9 });
    });
  }
  private dir(x: number, z: number): number {
    const p = this.s.player;
    return Math.atan2(-(x - p.x), -(z - p.z)) - p.yaw;
  }
  update(dt: number, paused: boolean): void {
    const { A, s } = this,
      p = s.player,
      E = s.enemy,
      e = this.L.def.env;
    if (paused || !A.ctx) return;
    const f = p.forward();
    A.listener(p.x, p.eye, p.z, f[0], f[1], f[2]);
    if (s.state !== 'playing') return;
    const inside = p.zone > 0,
      hid = s.hidden >= 0,
      d = E.visible ? E.dist(p) : 99,
      chase = E.state === 'CHASE' || E.state === 'LOCKER_INVESTIGATE';
    A.echo = inside ? 0.42 : this.echoBase;
    A.muffle(hid ? 0.42 : 0);
    const wind = s.stage >= 6 ? 1.25 : 1;
    A.loop(e.ambience, (inside ? 0.28 : 0.85) * wind * (hid ? 0.7 : 1));
    if (e.amb2) A.loop(e.amb2, inside ? 0.15 : 0.45);
    A.loop('amb_indoor', inside ? 0.55 : 0);
    A.loop('mus_tension', chase ? 0.12 : 0.16 + s.stage * 0.035, 'music', 2.5);
    A.loop('mus_dread', !chase && s.stage >= 4 && d < 30 ? clamp(0.6 - d / 60, 0.1, 0.5) : 0, 'music', 1.6);
    A.loop('mus_chase', chase ? clamp(1.05 - d / 40, 0.5, 0.95) : 0, 'music', chase ? 0.25 : 1.4);
    if (s.threat > 0.34 || s.light.cooldown > 3) {
      this.heartT -= dt;
      if (this.heartT <= 0) {
        this.heartT = 1.05 - clamp(s.threat, 0, 1) * 0.55;
        A.play('heart', { gain: 0.35 + s.threat * 0.55, limit: 2, dry: true });
      }
    }
    this.breathT -= dt;
    if (this.breathT <= 0) {
      if (p.sprinting || p.stamina < 0.45) {
        A.play('breath_run_' + Math.floor(Math.random() * 3), { gain: 0.2 + (1 - p.stamina) * 0.35, limit: 1, dry: true });
        this.breathT = 1.15;
      } else if (hid) {
        A.play('breath_' + Math.floor(Math.random() * 3), { gain: 0.26 + s.threat * 0.2, limit: 1, dry: true });
        this.breathT = 2.9;
      } else this.breathT = 0.4;
    }
    if (E.visible && d < 11 && E.state !== 'STUNNED') {
      this.enemyBreath -= dt;
      if (this.enemyBreath <= 0) {
        this.enemyBreath = 3.1;
        A.play('breath_enemy_' + Math.floor(Math.random() * 2), { at: { x: E.x, y: E.y + 1.6, z: E.z }, gain: 1.1, ref: 1.6, roll: 1.8 });
      }
    }
    this.farT -= dt;
    if (this.farT <= 0) {
      this.farT = 11 + Math.random() * 19;
      if (!chase) {
        const a = Math.random() * 6.28;
        if (Math.random() < 0.16)
          void A.clip('train', { bus: 'ambient', at: { x: p.x + Math.sin(a) * 40, y: 5, z: p.z + Math.cos(a) * 40 }, gain: 2.2, ref: 14 });
        else
          A.play('far_clank_' + Math.floor(Math.random() * 4), {
            bus: 'ambient',
            at: { x: p.x + Math.sin(a) * 30, y: 4, z: p.z + Math.cos(a) * 30 },
            gain: 1.6,
            ref: 9,
            echo: 2,
          });
      }
    }
    if (e.amb2 === 'amb_sea' || e.ambience === 'amb_sea') {
      this.hornT -= dt;
      if (this.hornT <= 0) {
        this.hornT = 44 + Math.random() * 30;
        void A.clip('foghorn', { bus: 'ambient', at: { x: p.x, y: 4, z: p.z - 60 }, gain: 2.5, ref: 22 });
      }
    }
    if (s.stage >= 5 && !chase) {
      this.whisperT -= dt;
      if (this.whisperT <= 0) {
        this.whisperT = 50 + Math.random() * 45;
        const w = ['wh_nine', 'wh_behind', 'wh_home', 'wh_docs', 'wh_stop'][Math.floor(Math.random() * 5)],
          a = p.yaw + (Math.random() - 0.5);
        void A.clip(w, { bus: 'sfx', at: { x: p.x + Math.sin(a) * 3, y: p.eye, z: p.z + Math.cos(a) * 3 }, gain: 0.7, ref: 1.5 });
      }
    }
    if (this.L.def.mechanic === 'lightcycle') {
      const w = s.cycleWarning();
      if (w && !this.warnFlag) {
        void A.clip('foghorn', { bus: 'sfx', gain: 0.4, rate: 1.7 });
        this.cue({ key: 'cue.cycle' });
      }
      this.warnFlag = w;
    }
    if (this.L.def.mechanic === 'lanterns') {
      const u = s.time % 37,
        g = u > 31;
      if (g && !this.gustFlag) this.cue({ key: 'cue.gust' });
      this.gustFlag = g;
      A.loop('amb_blizz', g ? 1.2 : 0.35, 'ambient', 0.8);
    }
    void GS;
  }
  dispose(): void {
    this.A.stopLoops([], 0.4);
    this.A.muffle(0);
  }
}
