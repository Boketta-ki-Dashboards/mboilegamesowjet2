import { czech, line } from '../story/lines';
import { TOPPLE } from '../world/topple';
import { REGION } from '../story/everyday';
import { priority, reach } from '../story/tone';
import { Desk } from './desk';
import type { GameSession, SessionEvents } from '../gameplay/session';
import { GameSession as GS } from '../gameplay/session';
import type { BuiltLevel } from '../levels/types';
import type { Surface } from '../world/collision';
import type { AudioEngine } from './audio';
import { clamp } from '../engine/math';
import type { HorrorEvent } from '../gameplay/horror';
import { SHOCK, type SpiritEvent } from '../gameplay/spirits';
import { Buran, type RuleEvent } from '../gameplay/rules';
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
/** Ferne Klaenge, die nur zu einer Stadt gehoeren: Strassenbahn und Glocken, der Terek, Fackel und Tiefpumpe */
export const LAND: Record<number, readonly string[]> = {
  16: ['tram_far', 'bells_old', 'tram_far'],
  17: ['river_far', 'river_far', 'rail_far', 'dog_1'],
  18: ['flare_far', 'pump_far', 'rail_far'],
  21: ['swing_0', 'sheet_flap_0', 'swing_1', 'far_clank_2', 'sheet_flap_1'],
};
/** Uebersetzt Simulationsereignisse in raeumlichen Klang. Entscheidet nichts ueber den Spielverlauf. */
export class AudioDirector {
  private heartT = 0;
  private maskT = 2;
  /** Sein Atem ist schon angezeigt, solange man in der Naehe bleibt */ private masked = false;
  private breathT = 0;
  private farT = 6;
  private hornT = 20;
  private lastStep = -1;
  private enemyBreath = 3;
  private whisperT = 40;
  cue: (c: Cue) => void = () => {};
  /** Untertitel zur Zeile, die jetzt beginnt; dur = Laenge der Aufnahme oder 0 */
  show: (e: SessionEvents['line'], dur: number) => void = () => {};
  private desk = new Desk(() => this.A.talkCut());
  private speaker: SessionEvents['line'] | null = null;
  private utter(e: SessionEvents['line']): void {
    // In Prag spricht man Tschechisch: Die russischen Aufnahmen bleiben stumm, nur Mischa hoert man
    const cz = !!czech(line(e.id), this.L.def.num),
      // Fuer Prag gibt es eigene Aufnahmen mit der Endung _CS, sobald sie freigegeben sind; die russische bleibt dort immer stumm
      clip = cz ? e.id + '_CS' : e.id,
      dur = this.A.lineDur(clip),
      far = reach(e.id);
    this.speaker = dur ? e : null;
    if (!cz || dur)
      this.A.speech(clip, {
        ...this.heard(e),
        bus: e.who === 'miliz' ? 'enemy' : 'voice',
        gain: { loud: 1.5, normal: 1.15, soft: 0.95 }[far],
        ref: { loud: 6, normal: 2.6, soft: 1.8 }[far],
        roll: far === 'loud' ? 1 : 1.3,
        echo: far === 'loud' ? 1.2 : 0.7,
      });
    this.show(e, dur);
  }
  /** Mund des Sprechers, Mauern und die Schranktuer dazwischen */
  private heard(e: SessionEvents['line']): { at: { x: number; y: number; z: number }; muffle: number } {
    const q = this.src(e.q.x, e.q.y + 1.5, e.q.z);
    return { at: q.at, muffle: Math.min(1, q.muffle + (this.s.hidden >= 0 ? 0.3 : 0)) };
  }
  private voices(dt: number): void {
    this.rustling(dt);
    this.desk.update(dt);
    const v = this.s.voiced,
      e = this.desk.now ? this.speaker : null;
    if (e) {
      const h = this.heard(e);
      this.A.talkAt(h.at, h.muffle);
      v.who = e.q;
    }
    v.k += ((e ? this.A.talkLevel() : 0) - v.k) * Math.min(1, dt * 22);
    if (!e && v.k < 0.02) v.who = null;
  }
  private rummage = 0;
  private slide = 0;
  /** Wuehlen, Funde, Schluessel, Telefon und die leisen Dinge, die in einer fremden Wohnung geschehen */
  private home(e: SessionEvents['home']): void {
    const A = this.A,
      q = { ...this.src(e.x, e.y, e.z), ref: 1.8, roll: 1.4 },
      v = A.s.scareVol * (A.s.softHorror ? 0.55 : 1),
      r = (n: number): number => Math.floor(Math.random() * n);
    if (e.k === 'start') {
      const S: Record<string, [string, number, number]> = {
        night: ['drawer_0', 0.7, 1.1],
        dresser: ['drawer_1', 0.8, 0.95],
        desk: ['drawer_0', 0.75, 1],
        kitchen: ['dishes_1', 0.6, 1],
        wardrobe: ['locker_creak', 0.6, 0.9],
        case: ['switch', 0.7, 0.8],
        medicine: ['curtain', 0.4, 1.5],
        tools: ['gear_1', 0.8, 0.8],
        pouch: ['bag_open', 0.8, 1],
        tin: ['gear_1', 0.6, 1.3],
        books: ['page_0', 0.7, 0.9],
        fridge: ['door_fold', 0.4, 1.2],
        coats: ['coat_1', 0.8, 1],
        bedbox: ['drape', 0.8, 0.8],
        secret: ['hinge', 0.45, 0.8],
        key: ['key_ring', 0.8, 1],
        shelf: ['crate', 0.6, 0.7],
        phone: ['phone_rip', 0.9, 1],
      };
      const [id, gain, rate] = S[e.id] ?? ['rustle_0', 0.6, 1];
      A.play(id, { ...q, gain, rate });
      this.rummage = 0.45;
      return;
    }
    if (e.k === 'stop') A.play('rustle_2', { ...q, gain: 0.3 });
    else if (e.k === 'empty') A.play('drape', { ...q, gain: 0.35, rate: 1.2 });
    else if (e.k === 'loot') {
      const S: Record<string, string> = {
        cell: 'item_pick',
        cell50: 'item_pick',
        spare: 'item_pick',
        food: 'paper_wrap',
        tonic: 'item_pick',
        protein: 'item_pick',
        cracker: 'paper_wrap',
        pradio: 'item_pick',
        felt: 'rustle_1',
        thermos: 'item_pick',
        fuse: 'coin',
        note: 'page_1',
        doc: 'folder',
        key: 'keys',
        forged: 'folder',
        calm: 'coin',
        radio: 'radio_tune',
        shoes: 'rustle_1',
        coat: 'coat_2',
        capacitor: 'fuse_in',
        vest: 'coat_0',
        plan: 'folder',
      };
      A.play(S[e.id] ?? 'ui_ok', { gain: 0.7, dry: true });
      if (e.id === 'doc' || ['shoes', 'coat', 'capacitor', 'vest', 'plan'].includes(e.id)) A.play('stage_0', { gain: 0.3, dry: true });
    } else if (e.k === 'locked') A.play('handle', { ...q, gain: 0.9 });
    else if (e.k === 'unlock') A.play('lock_turn', { ...q, gain: 0.9 });
    else if (e.k === 'shelf') A.play('door_heavy', { ...q, gain: 0.55, rate: 0.8 });
    else if (e.k === 'riddle') A.play('dial', { ...q, gain: 0.5 });
    else if (e.k === 'wrong') A.play('lever', { ...q, gain: 0.9, rate: 0.8 });
    else if (e.k === 'lift') A.play('receiver', { ...q, gain: 0.9, ref: 3 });
    else if (e.k === 'tick') A.play('dial', { ...q, gain: 0.9, ref: 3, rate: 0.95 + r(3) * 0.05 });
    else if (e.k === 'smash') A.play('phone_smash', { ...q, gain: 1.2, ref: 4 });
    else if (e.k === 'called') A.play('receiver', { ...q, gain: 0.8, ref: 3 });
    else if (e.k === 'spent') A.play(e.id === 'radio' ? 'radio_tune' : 'rustle_0', { gain: 0.5, dry: true });
    else if (e.k === 'scare') {
      const S: Record<string, [string, number, number]> = {
        tv: ['switch', 0.9, 0.8],
        slam: ['door_slam', 1.1, 1],
        rocker: ['mirror_creak', 0.6, 0.8],
        ring: ['phone', 0.9, 1],
        tap: ['water_fill', 0.7, 0.9],
        whisper: ['murmur', 0.7, 0.7],
        vanish: ['gh_gone', 0.3, 1.3],
        doorway: ['strain_1', 0.5, 0.6],
        photo: ['page_1', 0.6, 0.6],
        mirror: ['mirror_creak', 0.7, 0.6],
        sitting: ['strain_0', 0.5, 0.6],
        scratch: ['handle_slow', 0.8, 1.3],
        light: ['lamp_on', 0.9, 0.9],
      };
      const [id, gain, rate] = S[e.id] ?? ['strain_0', 0.5, 0.7];
      A.play(id, { ...q, gain: gain * v, rate, ref: 3, id: 'homescare' });
      if (e.id === 'tv') A.play('radio_hiss', { ...q, gain: 0.7 * v, ref: 3, id: 'tvhiss' });
      if (e.id === 'whisper') void A.clip(['wh_behind', 'wh_home', 'wh_see'][r(3)], { bus: 'sfx', at: q.at, gain: 0.55 * v, ref: 1.6 });
    }
  }
  /** Solange gesucht wird: Rascheln und Schieben im eigenen Takt */
  private rustling(dt: number): void {
    const J = this.s.homes.job,
      S = this.s.homes.scare;
    if (J && (this.rummage -= dt) <= 0) {
      this.rummage = 0.5 + Math.random() * 0.4;
      const at = J.kind === 'search' ? this.s.homes.front(this.s.homes.defs[J.id]) : this.L.b.doors[J.id];
      this.A.play(
        J.kind === 'unlock'
          ? 'key_ring'
          : J.kind === 'shelf'
            ? 'crate'
            : ['rummage', 'rustle_0', 'drawer_1', 'rustle_2'][Math.floor(Math.random() * 4)],
        {
          ...this.src(at.x, at.y, at.z),
          gain: J.kind === 'shelf' ? 0.35 : 0.5,
          rate: 0.85 + Math.random() * 0.35,
          ref: 1.6,
        },
      );
    }
    // Wiederkehrende Laute eines laufenden Schreckmoments
    if (S && (S.k === 'rocker' || S.k === 'scratch' || S.k === 'ring') && (this.slide -= dt) <= 0) {
      this.slide = S.k === 'rocker' ? 1.36 : S.k === 'ring' ? 3.1 : 0.5 + Math.random() * 0.8;
      if (S.t > 0.6)
        this.A.play(S.k === 'rocker' ? 'mirror_creak' : S.k === 'ring' ? 'phone' : 'locker_creak', {
          ...this.src(S.x, S.y, S.z),
          gain: S.k === 'ring' ? 0.8 : 0.4,
          rate: S.k === 'scratch' ? 1.7 : 0.85,
          ref: 2.6,
          id: 'homescare',
        });
    }
  }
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
      // Etwas laeuft im selben Takt mit: dicht hinter ihm oder aus dem Telefonhoerer
      const X = this.echo;
      if (X && s.time < X.until && s.time >= X.from)
        this.later.push({
          t: X.delay,
          f: () => {
            const at = X.at ?? { x: P.x + Math.sin(P.yaw) * 2.6, y: P.y, z: P.z + Math.cos(P.yaw) * 2.6 };
            A.play(p + r(n), {
              ...this.src(at.x, at.y + 0.2, at.z),
              gain: X.at ? 0.9 : 0.55,
              rate: X.at ? 1.15 : 0.8,
              muffle: X.at ? 0.45 : 0.2,
              ref: 2,
              id: 'echo',
              limit: 2,
            });
          },
        });
    });
    // Der Unbekannte in Prypjat atmet durch eine Maske; er ruft nicht, pfeift nicht und meldet nichts
    const masked = L.def.night.guise === 'unknown',
      puff = (): string => (masked ? 'mask_breath_' : 'breath_enemy_') + r(2);
    b.on('enemyStep', (e) => {
      const m = e.surface === 'metal',
        q = this.src(e.x, e.y + 0.1, e.z);
      A.play(m ? 'step_metal_' + r(6) : e.surface === 'snow' ? 'step_enemy_snow_' + r(5) : 'step_enemy_' + r(5), {
        ...q,
        bus: 'enemy',
        // In der Wut schlagen die Stiefel tiefer und haerter auf
        gain: E.rage > 0 ? 2.1 : e.run ? 1.5 : 1.05,
        rate: (E.rage > 0 ? 0.78 : 0.9) + Math.random() * 0.1,
        ref: e.run ? 3.4 : 2.6,
        roll: 1.15,
        id: 'estep',
        limit: 4,
      });
      // Koppelzeug und Mantel: daran erkennt man ihn, bevor man ihn sieht
      this.gait++;
      const near = E.dist(P);
      if (near < 24 && (e.run || this.gait % 3 === 0))
        A.play('gear_' + r(4), {
          ...q,
          bus: 'enemy',
          gain: e.run ? 0.5 : 0.3,
          rate: 0.9 + Math.random() * 0.2,
          ref: 2.2,
          id: 'gear',
          limit: 2,
        });
      if (near < 12 && this.gait % 2 === 0)
        A.play('coat_' + r(3), { ...q, bus: 'enemy', gain: e.run ? 0.55 : 0.3, ref: 1.6, roll: 1.6, id: 'coat', limit: 2 });
      if (e.run || E.dist(P) < 14) this.cue({ key: e.run ? 'cue.run' : 'cue.steps', dir: this.dir(e.x, e.z) });
    });
    b.on('collect', () => {
      A.play('paper_tear', { gain: 0.75 });
    });
    b.on('light', (e) => A.play(e.on ? 'lamp_on' : 'lamp_off', { gain: 0.6, echo: 0.2 }));
    b.on('lightDenied', (e) => A.play(e.why === 'cooldown' ? 'fuse' : 'lamp_off', { gain: e.why === 'low' ? 0.7 : 0.3 }));
    b.on('beam', (e) => {
      // Die Linse klickt ein, der Kolben singt; verliert der Strahl sein Ziel, faellt der Ton ab
      if (e.k === 'on') {
        A.play('lamp_on', { gain: 0.7, rate: 1.7 });
        A.play('fuse', { gain: 0.4, rate: 0.6, limit: 1, id: 'beam' });
      } else A.play('lamp_off', { gain: 0.45, rate: 0.8 });
    });
    b.on('stun', () => {
      A.play('stun', { gain: 0.95 });
      this.heartT = 0;
    });
    b.on('fate', (e) => {
      // Gedaempft und kurz: ein Aufprall, der Ruf reisst ab, dann wird es fuer einen Moment still
      const q = this.src(e.x, e.y + 0.6, e.z);
      A.play('fall_snow', { ...q, gain: 1.4, rate: 0.75, muffle: 0.6, ref: 5 });
      this.later.push({ t: 0.1, f: () => A.play('gh_thud', { ...q, gain: 0.8, rate: 0.6, ref: 5 }) });
      A.hush(0.1, 1.8, 2.4);
      this.cue({ key: 'cue.fate', dir: this.dir(e.x, e.z) });
    });
    b.on('burst', (e) => {
      const q = { ...this.src(e.x, e.y, e.z), ref: 4 };
      A.play('burst_door', { ...q, gain: 1.3 });
      A.play('shoulder', { gain: 0.9, dry: true });
      if (e.hit) A.play('look_close', { gain: 0.5 * A.s.scareVol * (A.s.softHorror ? 0.6 : 1), limit: 1, id: 'look' });
    });
    b.on('topple', (e) => {
      const q = { ...this.src(e.x, e.y, e.z), ref: 4.5 },
        T = TOPPLE[e.kind],
        dir = this.dir(e.x, e.z);
      if (e.e === 'go') {
        A.play('shoulder', { gain: 0.8, dry: true });
        A.play(T.surf === 'metal' ? 'hinge' : 'mirror_creak', { ...q, gain: 0.9, rate: 0.75 });
      } else if (e.e === 'land') {
        A.play(e.kind === 'bottles' ? 'top_glass' : e.kind === 'laundry' ? 'top_light' : T.surf === 'metal' ? 'top_metal' : 'top_wood', {
          ...q,
          gain: 1.35,
          ref: 7,
        });
        this.cue({ key: 'cue.topple', dir });
      } else if (e.e === 'heave') {
        A.play('strain_' + r(2), { ...q, bus: 'enemy', gain: 1.1 });
        this.cue({ key: 'cue.heave', dir });
        // Er arbeitet hoerbar: Tritte gegen Holz oder Scharren
        for (let t = 0.35; t < T.delay - 0.2; t += 0.74)
          this.later.push({
            t,
            f: () =>
              this.s.topples.work[e.id] > 0 &&
              A.play(T.how === 'smash' ? 'kick_wood' : 'scrape', { ...q, gain: 1, rate: 0.92 + r(4) * 0.05 }),
          });
      } else if (e.e === 'clear') A.play(T.how === 'smash' ? 'top_light' : 'crate', { ...q, gain: 1.1, rate: 0.85 });
    });
    b.on('vault', (e) => {
      const q = this.src(e.x, e.y, e.z),
        dir = this.dir(e.x, e.z),
        snow = L.b.surfaceAt(e.x, e.z) === 'snow';
      if (e.e === 'go') {
        // Hand auf Holz oder Stein, Stoff schleift, Atem
        A.play('rustle_1', { ...q, gain: e.fast ? 0.9 : 0.5 });
        A.play(e.fast ? 'shoulder' : 'coat_1', { ...q, gain: e.fast ? 1 : 0.45 });
        if (e.fast) A.play('breath_run_1', { gain: 0.5, dry: true });
      } else if (e.e === 'land') {
        A.play(snow ? 'fall_snow' : 'fall_stone', { gain: e.fast ? 1.15 : 0.22, rate: e.fast ? 1 : 1.25, dry: true });
        if (e.fast) this.cue({ key: 'cue.vaultFast' });
      } else if (e.e === 'jam') {
        A.play('hinge', { ...q, gain: 1.3, ref: 5 });
        A.play('crate', { ...q, gain: 1.1, ref: 6 });
        this.cue({ key: 'cue.vaultJam', dir });
      } else if (e.e === 'free') {
        A.play('hinge', { ...q, gain: 0.7, rate: 1.2, ref: 4 });
        if (Math.hypot(e.x - P.x, e.z - P.z) < 9) this.cue({ key: 'cue.vaultFree', dir });
      } else A.play('handle', { ...q, gain: 0.5 });
    });
    b.on('battery', () => A.play('battery', { gain: 0.6 }));
    b.on('sack', (e) => {
      if (!('x' in e)) return;
      const q = { at: { x: e.x, y: e.y + 0.1, z: e.z } },
        dir = this.dir(e.x, e.z);
      if (e.k === 'land') A.play('cracker_land', { ...q, gain: 0.6, ref: 2 });
      else if (e.k === 'bang') {
        A.play('cracker_bang', { ...q, gain: 1.9, ref: 9, roll: 0.8 });
        this.cue({ key: 'cue.bang', dir });
      } else if (e.k === 'radio') {
        A.play('pradio_on', { ...q, gain: 1.1, ref: 4, roll: 0.9, limit: 1, id: 'pradio' });
        this.cue({ key: 'cue.pradio', dir });
      } else if (e.k === 'radioOff') A.play('switch', { ...q, gain: 0.7 });
      else if (e.k === 'power') {
        A.play('fuse_in', { ...q, gain: 1, ref: 3 });
        this.cue({ key: 'cue.power', dir });
      }
    });
    b.on('home', (e) => this.home(e));
    b.on('life', (e) => this.life(e));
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
      const q = { ...this.src(e.x, e.y + 1.5, e.z), bus: 'enemy' as const },
        dir = this.dir(e.x, e.z),
        near = (): boolean => E.dist(P) < 26;
      if (e.e === 'alert') A.play('alert', { gain: 0.95 * A.s.scareVol, limit: 1 });
      else if (e.e === 'handle') {
        A.play('handle_slow', { ...q, gain: 1.4 });
        this.cue({ key: 'cue.handle', dir });
      } else if (e.e === 'quiet') {
        // Er steht vor dem Schrank: alles verstummt, bevor der Griff sich bewegt
        A.hush(0.03, 1.5, 0.8);
      } else if (e.e === 'rattle' || e.e === 'peek') {
        A.play('locker_creak', { ...q, gain: 1 });
        A.play(puff(), { ...q, gain: 1 });
        this.cue({ key: 'cue.rattle', dir });
      } else if (e.e === 'knife') {
        A.play('knife_draw', { ...q, gain: 1.2, ref: 5 });
        this.cue({ key: 'cue.knife', dir });
      } else if (e.e === 'vault') {
        A.play('coat_2', { ...q, gain: 1.3 });
        A.play('gear_1', { ...q, gain: 1.2 });
        if (near()) this.cue({ key: 'cue.vaultFoe', dir });
      } else if (e.e === 'landed') {
        A.play('step_enemy_2', { ...q, gain: 1.8, rate: 0.85, ref: 5 });
        A.play('gear_3', { ...q, gain: 1 });
      } else if (e.e === 'flinch') {
        // Stoff reisst hoch, ein gepresstes Schnaufen, und die Schritte gehen weiter
        A.play('coat_1', { ...q, gain: 1.6, ref: 4 });
        A.play('strain_1', { ...q, gain: 1.7, rate: 0.72, ref: 4 });
        this.pant = 2.2;
        this.cue({ key: 'cue.flinch', dir });
      } else if (e.e === 'winded') {
        this.pant = 4;
        this.cue({ key: 'cue.winded' });
      } else if (e.e === 'lost') this.cue({ key: 'cue.lost' });
      else if (e.e === 'giveup' || e.e === 'moveon') {
        // Zweimal kurz gedrueckt: Er meldet sich ab. Danach faellt die Musik hoerbar auf die Ruhe der Streife zurueck
        A.play('rad_static_' + r(4), { ...q, gain: 1, ref: 5 });
        this.later.push({ t: 0.5, f: () => A.play('rad_static_' + r(4), { ...q, gain: 0.7, rate: 1.1, ref: 5 }) });
        if (e.e === 'giveup') this.relief = 7;
        if (E.dist(P) < 45) this.cue({ key: e.e === 'giveup' ? 'cue.giveup' : 'cue.moveon', dir });
      } else if (e.e === 'told' && near() && E.lead !== 'sound') this.cue({ key: 'cue.told', dir });
      else if (e.e === 'listen' && near()) this.cue({ key: 'cue.listen', dir });
      else if (e.e === 'tell') {
        // Vorzeichen eines Hinterhalts: Atem oder Funkknacken, immer mit sichtbarem Hinweis
        const radio = this.tells++ % 3 === 2;
        A.play(radio ? 'rad_static_' + r(4) : puff(), {
          ...q,
          gain: radio ? 0.8 : 1.25,
          ref: 2.4,
          roll: 1.2,
          limit: 1,
          id: 'tell',
        });
        if (E.state === 'CLOSET') A.play('locker_creak', { ...q, gain: 0.55, rate: 1.25, ref: 2, limit: 1, id: 'telldoor' });
        this.cue({ key: E.state === 'CLOSET' ? 'cue.tremble' : radio ? 'cue.radio' : 'cue.breathing', dir });
      } else if (e.e === 'startle' || e.e === 'burst') {
        if (e.e === 'burst') A.play('locker_rip', { ...q, gain: 1.2 });
        A.play('look_close', { gain: 0.95 * A.s.scareVol * (A.s.softHorror ? 0.6 : 1), limit: 1, id: 'look' });
        this.shaken = Math.max(this.shaken, 2);
        this.cue({ key: e.e === 'burst' ? 'cue.burst' : 'cue.startle', dir });
      } else if (e.e === 'fell' || e.e === 'bump') {
        A.play(e.e === 'fell' ? 'body_fall' : 'shoulder', { ...q, gain: 1.3, ref: 4 });
        A.play('mil_pant_' + r(3), { ...q, gain: 1.3, rate: 0.9 });
        this.pant = 6;
        if (e.e === 'fell') this.cue({ key: 'cue.floored', dir });
      } else if (e.e === 'upright') {
        A.play('strain_1', { ...q, gain: 1, rate: 0.85, ref: 3 });
      } else if (e.e === 'reel') {
        A.play('mil_pant_' + r(3), { ...q, gain: 1.4 });
        this.pant = 9;
        this.cue({ key: 'cue.reel', dir });
      } else if (e.e === 'squint') {
        // Er reisst den Arm hoch: jetzt wirkt das Licht
        A.play('coat_0', { ...q, gain: 1.3, ref: 4 });
        A.play('strain_1', { ...q, gain: 1.1, rate: 0.85, ref: 4 });
      } else if (e.e === 'rage') {
        A.play('mil_pant_0', { ...q, gain: 1.9, rate: 0.82, ref: 5 });
        A.play('gear_2', { ...q, gain: 1.4 });
        this.pant = 5;
        this.cue({ key: 'cue.rage', dir });
      } else if (e.e === 'closeup') {
        // Unmittelbar vor der Tuer: Atem und Stoff, dann der Griff
        A.play(puff(), { ...q, gain: 1.5, ref: 1.6 });
        A.play('gear_0', { ...q, gain: 0.7 });
      } else if (e.e === 'climb' && near()) A.play('locker_open', { ...q, gain: 0.7 });
    });
    b.on('look', (e) => {
      const n = { first: 'look_first', turn: 'look_turn', close: 'look_close', again: 'look_again' }[e.kind],
        alt = e.kind === 'again' && Math.random() < 0.6 ? 'look_' + Math.floor(Math.random() * 3) : n;
      A.play(alt, { gain: (e.kind === 'close' ? 0.8 : 0.66) * e.k * A.s.scareVol, limit: 1, id: 'look' });
      if (e.kind !== 'again') A.hush(0.25, 0.5, 0.9);
    });
    b.on('say', (e) => {
      const q = this.src(e.x, e.y, e.z),
        v = Math.random() < 0.6 ? 0 : 1;
      // Sein Ruf geht vor: Was sonst gerade gesprochen wird, bricht ab
      if (e.mode === 'shout') this.desk.clear();
      if (masked)
        A.play(e.mode === 'shout' ? 'mask_breath_1' : 'rad_static_' + r(4), {
          ...q,
          bus: 'enemy',
          gain: 1.3,
          ref: 5,
          limit: 1,
          id: e.mode,
        });
      else if (L.def.num === 16)
        // Keine russischen Rufe in Prag: Trillerpfeife und rauschender Funk, der Wortlaut steht im Untertitel
        A.play(e.mode === 'shout' ? 'whistle' : 'rad_static_' + Math.floor(Math.random() * 4), {
          ...q,
          bus: 'enemy',
          gain: 1.1,
          ref: e.mode === 'shout' ? 8 : 4,
          limit: 1,
          id: e.mode,
        });
      else if (e.mode === 'shout') A.play(`say_${e.id}_${v}`, { ...q, bus: 'enemy', gain: 1.5, ref: 7, roll: 1, limit: 1, id: 'shout' });
      else
        A.play(e.id === 'static' ? 'rad_static_' + Math.floor(Math.random() * 4) : `rad_${e.id}_${v}`, {
          ...q,
          bus: 'enemy',
          gain: this.desk.now ? 0.6 : 1.15,
          ref: 4,
          roll: 1.2,
          limit: 1,
          id: 'radio',
        });
      if (e.id === 'static') this.cue({ key: 'cue.radio', dir: this.dir(e.x, e.z) });
    });
    // Menschen sprechen natuerlich und am eigenen Ort; nur Funk und Lautsprecher klingen blechern
    b.on('line', (e) =>
      this.desk.say({
        id: e.id,
        pri: priority(e.id, s.talk?.line === e.id),
        who: e.q,
        dur: A.lineDur(czech(line(e.id), L.def.num) ? e.id + '_CS' : e.id),
        begin: () => this.utter(e),
      }),
    );
    b.on('clash', (e) => {
      const q = this.src(e.x, e.y + 1, e.z),
        dir = this.dir(e.x, e.z),
        snow = L.b.surfaceAt(P.x, P.z) === 'snow' && P.zone === 0;
      if (e.e === 'wind') {
        A.play('swing_1', { ...q, gain: 1.1, ref: 3 });
        A.play('mantle_0', { ...q, gain: 1, ref: 3 });
        this.cue({ key: 'cue.trip', dir });
      } else if (e.e === 'counter') {
        A.play('shoulder', { gain: 0.9 });
        A.play('strain_' + r(3), { gain: 0.55, dry: true });
        A.play('mantle_' + r(3), { ...q, gain: 1.1, ref: 3 });
        this.later.push({ t: 0.5, f: () => A.play(snow ? 'fall_snow' : 'fall_stone', { ...q, gain: 1.1, ref: 4 }) });
      } else if (e.e === 'hit') {
        // Stolpern, Atem weg, Aufprall auf dem Boden, der hier wirklich liegt
        A.play('stumble', { gain: 0.9, dry: true });
        A.play('strain_1', { gain: 0.8, dry: true, rate: 1.15 });
        // Wer dabeisteht, zieht hoerbar die Luft ein
        if (s.civ.list.filter((c) => Math.hypot(c.x - P.x, c.z - P.z) < 18).length > 2) A.play('gasp', { ...q, gain: 0.8, ref: 5 });
        this.later.push({ t: 0.34, f: () => A.play(snow ? 'fall_snow' : 'fall_stone', { gain: 1.2, dry: true }) });
        this.later.push({ t: 0.95, f: () => A.play('get_up', { gain: 0.8, dry: true }) });
        this.shaken = Math.max(this.shaken, 3);
        this.cue({ key: 'cue.fell' });
      } else if (e.e === 'up') A.play('breath_run_' + r(3), { gain: 0.6, dry: true });
    });
    b.on('state', (e) => {
      const q = this.src(e.x, e.y + 1.2, e.z),
        dir = this.dir(e.x, e.z),
        stone = L.b.col.ground(e.x, e.z, e.y + 0.4).surface !== 'snow';
      switch (e.k) {
        case 'phone':
          A.play('receiver', { ...q, gain: 1, ref: 3 });
          this.later.push({ t: 0.55, f: () => A.play('dial', { ...q, gain: 1.1, ref: 3.4 }) });
          this.cue({ key: 'cue.dial', dir });
          break;
        case 'control':
          this.later.push({ t: 0.35, f: () => A.play('folder', { ...q, gain: 0.8, ref: 2 }) });
          break;
        case 'answer':
          // Er schreibt mit: Die Seite blaettert bei jeder Antwort, egal wie sie ausfiel
          if (s.bureau.control) this.later.push({ t: 0.5, f: () => A.play('page_' + r(2), { ...q, gain: 0.7, ref: 2 }) });
          break;
        case 'grab':
          A.play('grab', { gain: 0.8 });
          A.play('tug_0', { gain: 0.9 });
          A.play('strain_' + r(3), { gain: 0.6, dry: true });
          this.shaken = Math.max(this.shaken, 3.5);
          break;
        case 'tap':
          A.play('mantle_1', { ...q, gain: 1.1, ref: 2 });
          A.play('look_2', { gain: 0.35 * A.s.scareVol, limit: 1, id: 'look' });
          this.cue({ key: 'cue.tap', dir });
          break;
        case 'hail':
          // Kurzer Zuruf und Schritte aus der Richtung, aus der er kommt
          A.play('murmur', { ...q, gain: 0.7, ref: 4 });
          this.cue({ key: 'cue.hail', dir });
          break;
        case 'warned':
          A.play('rad_static_1', { ...q, gain: 1.1, ref: 5 });
          this.cue({ key: 'cue.warned', dir });
          break;
        case 'tug':
          A.play('tug_' + (e.n % 3), { gain: 0.75, rate: 0.92 + Math.random() * 0.18, limit: 3, id: 'tug' });
          if (e.n % 2 === 0) A.play('strain_' + r(3), { gain: 0.5, rate: 0.95 + Math.random() * 0.12, limit: 1, id: 'strain', dry: true });
          break;
        case 'free':
          A.play('break_free', { gain: 0.95 });
          this.later.push({
            t: 0.62,
            f: () => A.play(stone ? 'fall_stone' : 'fall_snow', { ...this.src(e.x, e.y + 0.2, e.z), gain: 1.3, ref: 4 }),
          });
          this.cue({ key: 'cue.fall', dir });
          break;
        case 'shove':
          A.play('tug_1', { gain: 0.7, rate: 0.85 });
          A.play('mantle_' + r(3), { ...q, gain: 0.8, ref: 2 });
          break;
        case 'paper':
          A.play(e.id === 'coat' ? 'mantle_1' : 'rustle_' + r(3), { gain: 0.6, dry: true });
          break;
        case 'found':
          A.play(e.id === 'coat' ? 'mantle_0' : 'rustle_' + r(3), { gain: 0.7 });
          break;
        default:
          break;
      }
    });
    b.on('watch', (e) => {
      const q = this.src(e.x, e.y, e.z),
        dir = this.dir(e.x, e.z);
      switch (e.id) {
        case 'curtain':
          A.play('drape', { ...q, muffle: Math.max(0.3, q.muffle), gain: 1.2, ref: 5 });
          break;
        case 'hush':
          // Gemurmel, bis der Spieler nahe ist; dann bricht es mitten im Satz ab
          this.talkAt = e.ref === 0 ? { x: e.x, y: e.y, z: e.z } : null;
          this.talkT = 0;
          break;
        case 'crack':
          A.play('hinge', { ...q, gain: 1.1, ref: 3 });
          this.later.push({ t: 2.7, f: () => A.play('door_close_' + r(3), { ...q, gain: 0.55, ref: 3 }) });
          this.cue({ key: 'cue.creak', dir });
          break;
        case 'ring':
          for (let i = 0; i < 4; i++)
            this.later.push({ t: i * 2.6, f: () => A.play('phone', { ...this.src(e.x, e.y, e.z), gain: 1.1, ref: 4, echo: 1.4 }) });
          this.cue({ key: 'cue.phone', dir });
          break;
        case 'radio':
          A.play((L.def.num === 16 ? 'rad_static_' : 'radio_far_') + r(2), { ...q, bus: 'enemy', gain: 1, ref: 4 });
          this.cue({ key: 'cue.radio', dir });
          break;
        case 'badge':
          A.play('mantle_2', { ...q, gain: 0.9, ref: 2 });
          this.later.push({ t: 0.9, f: () => A.play('page_0', { ...q, gain: 0.8, ref: 2 }) });
          break;
        case 'carSeen':
          A.play((L.def.num === 16 ? 'rad_static_' : 'radio_far_') + r(2), { ...q, bus: 'enemy', gain: 0.9, ref: 5 });
          this.cue({ key: 'cue.radio', dir });
          break;
        case 'carCall':
        case 'carWait':
        case 'carShadow':
          this.cue({ key: 'cue.engine', dir });
          break;
        default:
          break;
      }
    });
    b.on('helped', () => A.play('battery', { gain: 0.65 }));
    b.on('rule', (e) => this.rule(e));
    b.on('siren', (e) => {
      const far = { far: 26, near: 17, pass: 17, plant: 30, bell: 15, final: 22 }[e.kind];
      // Fern und nah gibt es je zwei Aufnahmen, damit sich keine Sirene einpraegt
      const old = (e.kind === 'far' || e.kind === 'near') && Math.random() < 0.5;
      void A.clip((old ? 'siren_' : 'sir_') + e.kind, {
        bus: 'sfx',
        at: { x: e.x0, y: 7, z: e.z0 },
        move: { via: { x: e.cx, z: e.cz }, to: { x: e.x1, z: e.z1 }, dur: e.dur, ear: { x: P.x, z: P.z } },
        gain: e.gain * (P.zone > 0 ? 0.75 : 1.15),
        ref: far,
        roll: 1.1,
        max: 200,
        muffle: P.zone > 0 ? 0.5 : e.kind === 'near' || e.kind === 'final' ? 0.08 : 0.2,
        echo: 1.4,
      });
      const key = {
        far: 'cue.siren',
        near: 'cue.sirenNear',
        pass: 'cue.sirenPass',
        plant: 'cue.plant',
        bell: 'cue.bell',
        final: 'cue.final',
      }[e.kind];
      this.cue({ key, dir: this.dir(e.x0, e.z0) });
    });
    b.on('ghost', (e) => {
      const at = { x: e.x, y: e.y + 1.9, z: e.z },
        v = A.s.scareVol * (A.s.softHorror ? 0.55 : 1);
      if (e.e === 'appear') A.play('gh_appear', { bus: 'enemy', at, gain: 0.8, ref: 6, roll: 1.1, limit: 1 });
      else if (e.e === 'notice') {
        // Am Bildrand: ein hoerbares Einatmen, die Stadt wird leiser
        A.hush(0.2, 0.9, 0.8);
        A.play('gh_inhale', { bus: 'enemy', gain: 0.95 * v, limit: 1, dry: true });
        this.cue({ key: 'cue.hush', dir: this.dir(e.x, e.z) });
      } else if (e.e === 'snap') A.hush(0, 0.7, 1.4);
      else if (e.e === 'rush') A.play('gh_rush', { bus: 'enemy', at, gain: 1.3 * v, ref: 7, limit: 1 });
      else if (e.e === 'hit') {
        // Gestaffelt statt nur lauter: trockener Nahimpuls (rund +2,5 dB gegenueber 0.13), raues Einatmen, dumpfer Nachhall.
        // Gesamtpegel und Limiter der Ausgabe bleiben unveraendert, uebersteuern kann dabei nichts
        A.play('gh_hit', { bus: 'enemy', gain: 1.46 * v, limit: 1, id: 'jumpscare', dry: true });
        // Jeder Angriff klingt anders; aus dem Schrank kommt er mit dem Blech
        if (s.ghost.place === 'closet') A.play('gh_closet', { bus: 'enemy', gain: 0.95 * v, limit: 1, dry: true });
        else A.play('gh_wail_' + Math.floor(Math.random() * 3), { bus: 'enemy', gain: 0.6 * v, limit: 1, dry: true });
        this.later.push({ t: 0.16, f: () => A.play('gh_inhale', { bus: 'enemy', gain: 1.15 * v, rate: 0.78, limit: 1, dry: true }) });
        this.later.push({ t: 0.5, f: () => A.play('gh_thud', { gain: 0.95 * v, rate: 0.7, limit: 1, echo: 1.2 }) });
        A.hush(0.04, SHOCK.view - 0.6, 1.2);
        this.dull = SHOCK.view;
        this.shaken = SHOCK.breath;
        this.heartT = 0.9;
        this.breathT = 1.3;
      } else if (e.e === 'escaped') {
        A.play('gh_gone', { bus: 'enemy', at, gain: 1, ref: 6, limit: 1 });
        A.hush(1, 0, 0.5);
      }
    });
    // Schreck beim Umdrehen: nah und trocken, danach sofort wieder die Stadt
    b.on('scare', (e) => {
      const v = A.s.scareVol * (A.s.softHorror ? 0.5 : 1),
        at = { x: e.x, y: e.y + 1.7, z: e.z };
      A.hush(0.12, 0.6, 0.9);
      if (e.k === 'dash') {
        A.play('gh_rush', { bus: 'enemy', at, gain: 1.15 * v, rate: 1.3, ref: 6, limit: 1 });
        A.play('scare_behind', { bus: 'enemy', at, gain: 0.6 * v, ref: 5, limit: 1 });
      } else if (e.k === 'crack') {
        A.play('locker_creak', { at, gain: 1.2, ref: 5 });
        A.play('gh_inhale', { bus: 'enemy', at, gain: 1.4 * v, ref: 5, limit: 1 });
      } else {
        A.play('gh_inhale', { bus: 'enemy', at, gain: 1.3 * v, rate: 1.25, ref: 2, limit: 1 });
        A.play('scare_behind', { bus: 'enemy', gain: 0.62 * v, limit: 1, dry: true });
      }
      this.shaken = Math.max(this.shaken, 1.6);
      this.heartT = Math.min(this.heartT, 0.5);
    });
    // Ein einzelner dumpfer Schlag unter dem Zitat
    b.on('quote', () => A.play('gh_thud', { gain: 0.9 * A.s.scareVol, limit: 1, dry: true }));
    b.on('horror', (e) => this.horror(e));
    b.on('spirit', (e) => this.spirit(e));
    b.on('blink', () => A.play('lamp_off', { gain: 0.25, rate: 0.5, dry: true, limit: 1 }));
    // Ein Bewohner ist im Haus verschwunden: man hoert nur noch die Tuer
    b.on('civLeft', (e) => {
      if (Math.hypot(e.x - P.x, e.z - P.z) < 34)
        A.play('door_close_' + Math.floor(Math.random() * 3), { ...this.src(e.x, e.y + 1, e.z), gain: 1, ref: 4, limit: 1, id: 'civdoor' });
    });
    b.on('capture', (e) => {
      A.stopLoops([], 0.08);
      A.hush(1, 0, 0.05);
      const g = 1.15 * A.s.scareVol * (A.s.softHorror ? 0.5 : 1);
      if (e.variant === 'locker') {
        A.play('locker_burst', { gain: 1 });
        A.play('locker_rip', { gain: 0.6 });
      }
      if (e.variant === 'behind') A.play('shoulder', { gain: 1, dry: true });
      A.play('grab', { gain: 1 });
      A.play(e.variant === 'behind' ? 'scare_behind' : e.variant === 'stairs' ? 'scare_stairs' : 'jumpscare', {
        gain: g,
        limit: 1,
        id: 'jumpscare',
        dry: true,
        bus: 'enemy',
      });
      A.muffle(0);
    });
    b.on('fx', ({ fx, x, y, z }) => {
      if (fx.type === 'sound') {
        const long = fx.id === 'gramophone' || fx.id.startsWith('wh_'),
          at = fx.where === 'none' ? undefined : { x, y, z };
        const o = { at, gain: (fx.gain ?? 1) * (fx.where === 'far' ? 2.4 : 1), ref: fx.where === 'far' ? 12 : 3, roll: 0.9 };
        if (long) void A.clip(fx.id, { ...o, bus: fx.id === 'gramophone' ? 'music' : 'sfx' });
        else A.play(fx.id, o);
        if (fx.id.startsWith('wh_')) this.cue({ key: 'cue.whisper', dir: this.dir(x, z) });
      } else if (fx.type === 'voice') void A.clip('vo_' + fx.id, { gain: 0.9 });
    });
  }
  /** Ort plus Verdeckung: hinter Mauern dumpf, zwischen Strasse und Gebaeude noch dumpfer. */
  private src(x: number, y: number, z: number): { at: { x: number; y: number; z: number }; muffle: number } {
    const P = this.s.player,
      c = this.L.b.col;
    let m = c.los(P.x, P.eye, P.z, x, y + 0.6, z) ? 0 : 0.4;
    if (m && P.zone > 0) m += 0.14;
    if (Math.abs(y - P.eye) > 3.2) m += 0.12;
    return { at: { x, y, z }, muffle: m };
  }
  private motor = '';
  /** Klaenge der Stadtregeln. Der Ort ist immer der wirkliche Ort des Geschehens. */
  private rule(e: RuleEvent): void {
    if (e.k === 'tick') {
      // Bei hoher Rate verschmelzen die Klicks zu einem Knattern
      this.A.play('geiger_' + (e.v > 0.6 ? 2 : e.v > 0.3 ? 1 : 0), {
        bus: 'sfx',
        gain: 0.32 + e.v * 0.3,
        dry: true,
        limit: 6,
        rate: 0.94 + Math.random() * 0.12,
      });
      return;
    }
    if (e.k === 'piece') return;
    const A = this.A;
    if (e.k === 'learn' || e.k === 'note') return;
    if (e.k === 'paper') {
      A.play('map_open', { gain: 0.5, dry: true });
      return;
    }
    if (e.k === 'act') {
      if (e.id) A.play(e.id, { ...this.src(e.x, e.y, e.z), gain: e.gain, ref: 5 });
      if (e.cue) this.cue({ key: 'cue.' + e.cue, dir: this.dir(e.x, e.z) });
      return;
    }
    const q = this.src(e.x, e.y, e.z),
      dir = this.dir(e.x, e.z);
    switch (e.k) {
      case 'use': {
        const k = this.L.b.devices[e.id].kind;
        if (k === 'valve') A.play('valve_turn', { ...q, gain: 0.9 });
        else if (k === 'bell') A.play('works_bell', { ...q, muffle: 0, gain: 1.2, ref: 9, echo: 1.4 });
        else if (k === 'clock') A.play('clock_punch', { ...q, gain: 1.1, ref: 5 });
        else if (k === 'phone') A.play('phone', { ...q, gain: 1.2, ref: 6 });
        else if (k === 'sheet') this.clank(e.x, e.y, e.z);
        else A.play('map_open', { gain: 0.5, dry: true });
        break;
      }
      case 'clank':
        this.clank(e.x, e.y, e.z);
        this.cue({ key: 'cue.clank', dir });
        break;
      case 'ring':
        for (let i = 0; i < 2; i++) this.later.push({ t: i * 2.6, f: () => A.play('phone', { ...q, gain: 1.3, ref: 7 }) });
        this.cue({ key: 'cue.phone', dir });
        break;
      case 'whistle':
        A.play('whistle', { ...q, gain: 0.9, ref: 9 });
        this.cue({ key: 'cue.whistle', dir });
        break;
      case 'steam':
        this.later.push({ t: 1.1, f: () => A.play('steam_burst', { ...q, gain: 1.5, ref: 5 }) });
        for (let i = 0; i < Math.floor(e.dur / 2.4) - 1; i++)
          this.later.push({
            t: 3 + i * 2.4,
            f: () => A.play('steam_jet_' + (i % 2), { ...q, bus: 'ambient', gain: 1.3, ref: 4, limit: 2, id: 'jet' }),
          });
        this.cue({ key: 'cue.steam', dir });
        break;
      case 'signal':
        A.play('relay', { at: { x: e.x, y: e.y, z: e.z }, gain: 1.2, ref: 16, echo: 1.2 });
        break;
      case 'horn':
        void A.clip('horn_ship', { bus: 'sfx', at: { x: e.x, y: e.y, z: e.z }, gain: 2.2, ref: 26, roll: 0.9, max: 220, echo: 1.6 });
        this.cue({ key: 'cue.horn', dir });
        break;
      case 'trail':
      case 'trailLost':
        this.cue({ key: e.k === 'trail' ? 'cue.trail' : 'cue.trailLost', dir });
        break;
      case 'believed':
      case 'doubted':
        this.cue({ key: 'cue.' + e.k, dir: this.dir(this.s.enemy.x, this.s.enemy.z) });
        break;
      case 'bus':
        // Motor beim Kommen und Anfahren, Tuer beim Schliessen
        if (e.v === 0) A.play('bus_door', { ...q, gain: 1, ref: 7 });
        else
          void A.clip('ride_bus', {
            bus: 'sfx',
            at: { x: e.v < 0 ? this.s.level.def.night.shuttle!.stop[0] - 8 : e.x + 10, y: 1, z: e.z },
            gain: 0.8,
            ref: 8,
            roll: 1,
            max: 90,
          });
        if (e.v < 0) this.cue({ key: 'cue.bus', dir });
        break;
      case 'weather':
        if (e.f === 'wind' || e.f === 'storm')
          for (let i = 0; i < (e.f === 'storm' ? 5 : 3); i++)
            this.later.push({
              t: i * 0.8 + Math.random() * 0.4,
              f: () => A.play('wire_whip_' + (i % 3), { ...q, muffle: 0, gain: e.f === 'storm' ? 1.5 : 1, ref: 14, limit: 3, id: 'wire' }),
            });
        if (e.f !== 'ease') this.cue({ key: 'cue.w_' + e.f, dir });
        break;
      case 'post':
        if (e.phase === 'call') {
          A.play('rad_static_' + Math.floor(Math.random() * 4), { bus: 'sfx', gain: 0.5, dry: true });
          this.cue({ key: 'cue.post' + e.n, dir });
        } else if (e.phase === 'move') {
          A.play('door_heavy', { ...q, gain: 0.9, ref: 12 });
          this.cue({ key: 'cue.postMove', dir });
        } else {
          A.play('whistle', { ...q, gain: 1.3, ref: 14 });
          this.cue({ key: 'cue.postReport', dir });
        }
        break;
      case 'shift':
        void A.clip('sir_plant', { bus: 'sfx', at: { x: e.x, y: e.y, z: e.z }, gain: 0.9, ref: 20, roll: 0.9, max: 200, echo: 1.2 });
        this.cue({ key: 'cue.shift', dir });
        break;
      case 'crowd':
        A.play('bus_door', { ...q, gain: 1.1, ref: 7 });
        this.cue({ key: 'cue.crowd', dir });
        break;
      case 'gustSign':
        for (let i = 0; i < 6; i++)
          this.later.push({
            t: i * 0.62 + Math.random() * 0.2,
            f: () => A.play('wire_whip_' + (i % 3), { ...q, muffle: 0, gain: 1.3, ref: 11, limit: 3, id: 'wire' }),
          });
        this.cue({ key: 'cue.wire', dir });
        break;
      case 'gust':
        A.play('gust_rush', { ...q, muffle: 0, bus: 'ambient', gain: 1.8, ref: 14 });
        A.play('lamp_die', { ...q, gain: 1.4, ref: 8 });
        this.cue({ key: 'cue.dark', dir });
        break;
      default:
        break;
    }
  }
  /** Schlag gegen ein Blech: hart, nah und mit langem Nachklang. */
  private clank(x: number, y: number, z: number): void {
    const q = this.src(x, y, z);
    this.A.play('step_metal_' + Math.floor(Math.random() * 6), { ...q, gain: 2.2, rate: 0.62, ref: 8, echo: 1.6 });
    this.A.play('far_clank_' + Math.floor(Math.random() * 4), { ...q, muffle: 0, gain: 1.7, rate: 1.1, ref: 12, echo: 1.6 });
  }
  /** Schritte der Menschen in der Naehe: je ein Klang je Bodenkontakt, nie im Stand. */
  private feet = new Map<number, number>();
  private pal = { x: 0, z: 0, w: 0, k: 0 };
  private tells = 0;
  private walkers(): void {
    const P = this.s.player,
      live = new Set<number>();
    for (const c of this.s.civ.list) {
      const d = Math.hypot(c.x - P.x, c.z - P.z);
      if (d > 20) continue;
      live.add(c.id);
      const L = (c.speed > 2.4 ? 1.25 : 0.6 + c.speed * 0.13) * c.size,
        k = Math.floor(c.walked / L - 0.5),
        was = this.feet.get(c.id);
      this.feet.set(c.id, k);
      if (was === undefined || k <= was || c.speed < 0.3) continue;
      const g = this.L.b.col.ground(c.x, c.z, c.y).surface,
        hard = c.role === 'agent' && g !== 'snow' && g !== 'gravel' && g !== 'metal',
        [p, n] = hard ? (['shoe_', 5] as const) : STEP[g];
      // Lange Maentel hoert man bei jedem dritten Schritt
      if (c.role === 'agent' && d < 11 && k % 3 === 0)
        this.A.play('mantle_' + (Math.abs(k) % 3), { ...this.src(c.x, c.y + 0.9, c.z), gain: 0.4, ref: 1.8, id: 'mantle', limit: 2 });
      this.A.play(p + (Math.abs(k) % n), {
        ...this.src(c.x, c.y + 0.1, c.z),
        gain: c.speed > 2.4 ? 0.9 : 0.4,
        rate: 0.92 + ((c.id * 7) % 5) * 0.03,
        ref: 2.2,
        id: 'civstep',
        limit: 5,
      });
      if (c.role === 'commuter' && !c.leaving) {
        if (c.speed > 2.4 && k % 3 === 0)
          this.A.play('breath_run_' + (Math.abs(k) % 3), {
            ...this.src(c.x, c.y + 1.6, c.z),
            gain: 0.8,
            ref: 2.6,
            id: 'civbreath',
            limit: 1,
          });
        if (c.speed > 2.4 && d < 17 && k % 4 === 0) this.cue({ key: 'cue.running', dir: this.dir(c.x, c.z) });
      }
    }
    // Mischas Schritte: leicht und leise, damit man ihn hinter sich hoert, ohne ihn mit der Miliz zu verwechseln
    const F = this.s.friend,
      m = Math.hypot(F.x - this.pal.x, F.z - this.pal.z);
    this.pal.x = F.x;
    this.pal.z = F.z;
    if (m < 1) this.pal.w += m;
    if (F.speed > 0.4 && F.dist(P) < 14 && Math.abs(F.y - P.y) < 4) {
      const k = Math.floor(this.pal.w / (F.speed > 2.8 ? 1.3 : 0.75));
      if (k !== this.pal.k) {
        const [p, n] = STEP[this.L.b.col.ground(F.x, F.z, F.y).surface];
        this.A.play(p + (k % n), {
          ...this.src(F.x, F.y + 0.1, F.z),
          gain: F.speed > 2.8 ? 0.38 : 0.24,
          rate: 1.12,
          ref: 1.8,
          id: 'palstep',
          limit: 2,
        });
      }
      this.pal.k = k;
    }
    for (const id of this.feet.keys()) if (!live.has(id)) this.feet.delete(id);
  }
  /** Ereignisse der Regie, soweit sie klingen. */
  private horror(e: HorrorEvent): void {
    const A = this.A,
      s = this.s,
      q = this.src(e.x, e.y, e.z),
      dir = this.dir(e.x, e.z),
      seq = (n: number, gap: number, f: (i: number) => void): void => {
        for (let i = 0; i < n; i++) this.later.push({ t: i * gap * (0.94 + Math.random() * 0.12), f: () => f(i) });
      };
    switch (e.id) {
      case 'lampPass':
        A.play('lamp_die', { ...q, gain: 1.5, ref: 5 });
        break;
      case 'windowOff':
      case 'windowOn':
        A.play('lamp_off', { ...q, gain: 0.7, ref: 6 });
        break;
      case 'swing':
        seq(5, 1.9, (i) => A.play('swing_' + (i % 3), { ...q, gain: 1 - i * 0.12, ref: 6 }));
        this.cue({ key: 'cue.swing', dir });
        break;
      case 'lockerCreak':
        A.play('locker_creak', { ...q, gain: 1.1, ref: 2.6 });
        this.cue({ key: 'cue.creak', dir });
        break;
      case 'stepsBehind':
        // Schritte, die genau dann aufhoeren, wenn man sich umdreht
        seq(6, 0.62, (i) => {
          const p = s.player,
            d = 6.2 - i * 0.55;
          A.play('step_enemy_snow_' + (i % 5), {
            at: { x: p.x + Math.sin(p.yaw) * d, y: p.y + 0.1, z: p.z + Math.cos(p.yaw) * d },
            gain: 0.7,
            ref: 3,
            id: 'false',
            limit: 3,
          });
        });
        this.cue({ key: 'cue.steps', dir: Math.PI });
        break;
      case 'stepsAbove':
        seq(7, 0.58, (i) =>
          A.play('step_enemy_' + (i % 5), {
            at: { x: e.x + i * 0.45, y: e.y, z: e.z },
            muffle: 0.6,
            gain: 1.6,
            ref: 3.4,
            id: 'above',
            limit: 3,
          }),
        );
        this.cue({ key: 'cue.above' });
        break;
      case 'phone':
        seq(4, 2.9, () => A.play('phone', { ...q, gain: 1.1, ref: 5 }));
        this.cue({ key: 'cue.phone', dir });
        break;
      case 'radio':
        A.play('radio_hiss', { ...q, gain: 1, ref: 3 });
        this.cue({ key: 'cue.radio', dir });
        break;
      case 'speaker':
        A.play('speaker', { ...q, gain: 1.2, ref: 14, echo: 1.6 });
        this.cue({ key: 'cue.speaker', dir });
        break;
      case 'car':
        A.play('car', { ...q, muffle: Math.max(q.muffle, 0.25), gain: 1.4, ref: 14 });
        this.cue({ key: 'cue.car', dir });
        break;
      case 'doorSlam':
        A.play('door_slam', { ...q, gain: 1.2, ref: 6 });
        this.cue({ key: 'cue.slam', dir });
        break;
      case 'whistle':
        A.play('whistle', { ...q, gain: 1.1, ref: 12 });
        this.cue({ key: 'cue.whistle', dir });
        break;
      case 'knock':
        A.play('knock', { ...q, gain: 0.9, ref: 3 });
        this.cue({ key: 'cue.knock', dir });
        break;
      // ---- Horrorereignisse aus dread.ts
      case 'crowdHush':
        A.hush(0.02, e.dur - 0.5, 1.6);
        this.cue({ key: 'cue.crowdHush' });
        break;
      case 'streetSilent':
        A.hush(0, e.dur, 2.2);
        this.later.push({ t: 2.2, f: () => A.play('heart', { gain: 0.5, dry: true }) });
        this.cue({ key: 'cue.silent' });
        break;
      case 'blockDark':
        seq(5, 0.16, (i) => A.play('lamp_off', { ...q, gain: 0.9 - i * 0.08, rate: 0.7 + i * 0.05, ref: 9 }));
        A.hush(0.3, 1.2, 1.4);
        this.cue({ key: 'cue.blockDark', dir });
        break;
      case 'oneLight':
        A.play('lamp_on', { ...q, gain: 0.7, rate: 0.7, ref: 8 });
        break;
      case 'curtainFace':
        A.play('mantle_2', { ...q, gain: 0.7, ref: 4 });
        A.play('look_1', { gain: 0.3 * A.s.scareVol, limit: 1, id: 'look' });
        break;
      case 'phoneSteps':
        // Es klingelt; hebt niemand ab, hoert man aus der Muschel die eigenen Schritte
        seq(2, 2.6, () => A.play('phone', { ...q, gain: 1.1, ref: 4 }));
        this.later.push({ t: 5.6, f: () => A.play('receiver', { ...q, gain: 1.1, ref: 3 }) });
        this.echo = { until: s.time + 13, delay: 0.5, at: { x: e.x, y: e.y, z: e.z }, from: s.time + 5.9 };
        this.cue({ key: 'cue.phone', dir });
        break;
      case 'echoStep':
        this.echo = { until: s.time + e.dur, delay: 0.31, at: null, from: s.time };
        this.cue({ key: 'cue.echo', dir: Math.PI });
        break;
      case 'queueGone':
      case 'platformFull':
        A.play('crowd_stop', { ...q, gain: 0.9, ref: 6, limit: 1 });
        break;
      case 'posterFace':
        A.play('rustle_1', { ...q, gain: 0.7, rate: 0.7, ref: 3 });
        break;
      case 'shadowWrong':
        A.play('mantle_1', { ...q, gain: 0.5, rate: 0.7, ref: 4 });
        break;
      case 'doubleMilitia':
        A.play('rad_static_2', { ...q, gain: 1, ref: 6 });
        A.play('look_0', { gain: 0.3 * A.s.scareVol, limit: 1, id: 'look' });
        break;
      case 'radioWhere':
        A.play('radio_hiss', { ...q, gain: 1.1, ref: 4 });
        this.cue({ key: 'cue.radio', dir });
        break;
      case 'nameCall':
        A.play('speaker', { ...q, gain: 0.8, ref: 14, echo: 1.6 });
        this.cue({ key: 'cue.speaker', dir });
        break;
      case 'lampsRun':
        seq(6, 0.55, (i) => A.play('lamp_die', { gain: 0.35 + i * 0.1, rate: 0.9 + i * 0.04, limit: 3, id: 'run' }));
        this.cue({ key: 'cue.lampsRun' });
        break;
      case 'doorOpens':
        A.play('hinge', { ...q, gain: 1.1, rate: 0.75, ref: 4 });
        this.cue({ key: 'cue.creak', dir });
        break;
      case 'printsLead':
        seq(9, 0.3, (i) =>
          A.play('step_snow_' + (i % 12), {
            at: { x: e.x + (s.player.x - e.x) * (i / 10), y: e.y, z: e.z + (s.player.z - e.z) * (i / 10) },
            gain: 0.75,
            ref: 3,
            id: 'false',
            limit: 3,
          }),
        );
        this.cue({ key: 'cue.steps', dir });
        break;
      case 'windowKnock':
        A.play('knock', { ...q, gain: 1, ref: 3 });
        this.cue({ key: 'cue.windowKnock', dir });
        break;
      case 'waltz':
        void A.clip('gramophone', { at: q.at, gain: 0.8, ref: 4, roll: 1.2, muffle: 0.65, bus: 'music' });
        this.cue({ key: 'cue.waltz', dir });
        break;
      case 'breathEar':
        A.play('gh_inhale', { ...q, gain: 0.8 * A.s.scareVol, rate: 0.85, ref: 1, limit: 1 });
        this.cue({ key: 'cue.breathing', dir });
        break;
      case 'ghostTram':
        void A.clip('ride_tram', {
          at: { x: e.x, y: 1, z: e.z },
          move: {
            via: { x: s.player.x + 9, z: s.player.z + 9 },
            to: { x: 2 * s.player.x - e.x, z: 2 * s.player.z - e.z },
            dur: e.dur,
            ear: { x: s.player.x, z: s.player.z },
          },
          gain: 0.8,
          ref: 9,
          muffle: 0.3,
        });
        this.cue({ key: 'cue.tram', dir });
        break;
      case 'snowStop':
        A.hush(0, e.dur, 1.2);
        break;
      case 'tickStop':
        seq(8, 1, (i) => A.play('clock_tick', { ...q, gain: 0.8, rate: i % 2 ? 0.94 : 1, ref: 2, id: 'tick', limit: 1 }));
        this.later.push({ t: 8.3, f: () => A.hush(0, 1.4, 1) });
        this.cue({ key: 'cue.tick', dir });
        break;
      case 'lampFigure':
        A.play('lampbuzz', { ...q, gain: 0.6, ref: 5, limit: 1 });
        A.play('look_2', { gain: 0.35 * A.s.scareVol, limit: 1, id: 'look' });
        break;
      case 'lockerBang':
        A.play('locker_burst', { ...q, gain: 0.7, rate: 0.85, ref: 3 });
        this.cue({ key: 'cue.lockerBang', dir });
        break;
      case 'shadowRun':
        seq(4, 0.28, (i) => A.play('step_snow_' + i * 2, { ...q, gain: 0.8, ref: 8, id: 'false', limit: 3 }));
        break;
      default:
        break;
    }
  }
  /** Arbeit, Fahrzeuge und Tiere der Alltagsszenen (gameplay/everyday.ts) */
  private life(e: SessionEvents['life']): void {
    const A = this.A,
      q = this.src(e.x, e.y, e.z),
      p = this.s.player,
      near = Math.hypot(e.x - p.x, e.z - p.z) < 26,
      dir = this.dir(e.x, e.z);
    if (e.k === 'sound') {
      const id = A.has(e.id) ? e.id : `${e.id}_${Math.floor(Math.random() * 2)}`,
        loud = /hammer|chop|beat|shovel|saw|bell/.test(e.id);
      A.play(id, { ...q, gain: loud ? 0.95 : 0.7, ref: loud ? 5 : 3, rate: 0.94 + Math.random() * 0.12, limit: 2, id: 'work' });
      return;
    }
    if (e.k === 'ride') {
      const R = this.s.everyday.ride?.q;
      if (e.v === 0) A.play(R?.kind === 'truck' ? 'brake_air' : 'bus_door', { ...q, gain: 1, ref: 7 });
      else {
        void A.clip('ride_' + (R?.kind ?? 'bus'), { bus: 'sfx', at: { x: e.x, y: 1, z: e.z }, gain: 0.75, ref: 9, roll: 1, max: 100 });
        if ((e.v ?? 0) < 0) this.cue({ key: R?.kind === 'tram' ? 'cue.tramReal' : R?.kind === 'truck' ? 'cue.truck' : 'cue.busReal', dir });
      }
      return;
    }
    const S = this.s.everyday.live.find((L) => L.q.id === e.id)?.q;
    if (S?.cast.some((c) => c.do.some((d) => d[0] === 'play')) && near)
      A.play('bayan_0', { ...q, gain: 0.8, ref: 5, limit: 1, id: 'bayan' });
  }
  private lifeT = 5;
  private lastLife = '';
  /**
   * Das Leben hinter den Tueren (0.16). Jeder Laut hat einen wirklichen Ort: eine bewohnte Wohnung, ein beleuchtetes Fenster, einen
   * Bahnsteig, eine Strasse. Leere Wohnungen bleiben still. Bei Gefahr schweigt das Haus.
   */
  private living(dt: number, inside: boolean, chase: boolean): void {
    this.lifeT -= dt;
    if (this.lifeT > 0) return;
    this.lifeT = 5 + Math.random() * 8;
    if (chase || this.s.ghosting || this.shaken > 0) return;
    const { A, s, L } = this,
      p = s.player,
      b = L.b,
      pick = <T>(Q: T[]): T | undefined => Q[Math.floor(Math.random() * Q.length)],
      play = (id: string, q: { x: number; y: number; z: number }, gain: number, muffle: number, ref: number, cue = ''): void => {
        if (id === this.lastLife) return;
        this.lastLife = id;
        A.play(id, { at: q, muffle, gain, ref, roll: 1.3, bus: 'ambient', limit: 2, id: 'life' });
        if (cue) this.cue({ key: cue, dir: this.dir(q.x, q.z) });
      };
    if (inside) {
      const here = s.homes.inside,
        // Hinter welcher Tuer wohnt wirklich jemand?
        T = s.homes.folk.filter(
          (q) => q.home !== here && Math.hypot(q.home.in.x - p.x, q.home.in.z - p.z) < 13 && Math.abs(q.home.y - p.y) < 4,
        ),
        t = pick(T);
      if (t && Math.random() < 0.7) {
        const id = pick(['talk_wall_0', 'talk_wall_1', 'tv_wall', 'dishes_0', 'dishes_1'])!,
          talk = id.startsWith('talk');
        play(
          id,
          { x: t.home.in.x, y: t.home.y + 1.2, z: t.home.in.z },
          talk ? 0.8 : 0.7,
          0.42,
          2.6,
          talk ? 'cue.behindDoor' : id === 'tv_wall' ? 'cue.tv' : 'cue.dishes',
        );
      } else if (Math.random() < 0.5) play('pipes', { x: p.x + 2.4, y: p.y + 1.6, z: p.z - 1.6 }, 0.55, 0.35, 2.4, 'cue.pipes');
      else
        for (let i = 0; i < 5; i++)
          this.later.push({
            t: i * 0.62,
            f: () =>
              A.play('step_enemy_' + (i % 5), {
                at: { x: p.x + 1 + i * 0.4, y: p.y + 3.1, z: p.z + 1 },
                muffle: 0.65,
                gain: 0.8,
                ref: 3,
                bus: 'ambient',
                id: 'above',
                limit: 2,
              }),
          });
      return;
    }
    const st = b.spots.filter((q) => q.kind === 'platform' && Math.hypot(q.x - p.x, q.z - p.z) < 46),
      a = pick(st);
    if (a && Math.random() < 0.7) {
      const id = pick(['announce_0', 'announce_1', 'suitcase', 'train_brake', 'train_door'])!,
        big = id.startsWith('announce') || id === 'train_brake';
      play(
        id,
        { x: a.x, y: a.y, z: a.z },
        big ? 1.1 : 0.8,
        0.1,
        big ? 9 : 4,
        id.startsWith('announce') ? 'cue.announce' : id === 'train_brake' ? 'cue.trainBrake' : id === 'suitcase' ? 'cue.suitcase' : '',
      );
      return;
    }
    // Beleuchtete Fenster in der Naehe: Fernseher, Geschirr, ein Streit
    const W = b.windows
        .map((w, k) => ({ w, k }))
        .filter(({ w, k }) => Math.abs(w.x - p.x) < 14 && Math.abs(w.z - p.z) < 14 && Math.abs(w.y - p.y) < 6 && s.windowOn(k)),
      w = W.length ? pick(W) : undefined;
    if (w && Math.random() < 0.55) {
      const id = pick(['tv_wall', 'talk_wall_1', 'dishes_0', 'talk_wall_0'])!;
      play(id, { x: w.w.x, y: w.w.y, z: w.w.z }, 0.6, 0.6, 3, id === 'tv_wall' ? 'cue.tv' : '');
      return;
    }
    // Was es nur in dieser Gegend gibt: Kohlenzug, Moewen, Grillen, Hafenketten
    const G = pick(REGION[L.def.num] ?? []);
    if (G && Math.random() < 0.6) {
      const g = Math.random() * 6.283;
      play(
        G[0],
        { x: p.x + Math.sin(g) * G[1], y: G[0].startsWith('gull') || G[0].startsWith('crow') ? 11 : 2.5, z: p.z + Math.cos(g) * G[1] },
        G[2] * 1.4,
        0.1,
        G[1] * 0.42,
        'cue.r.' + G[3],
      );
      return;
    }
    const an = Math.random() * 6.283,
      r = 34 + Math.random() * 20;
    if (Math.random() < 0.5) play('engine_far', { x: p.x + Math.sin(an) * r, y: 2, z: p.z + Math.cos(an) * r }, 1.3, 0.2, 14, 'cue.motor');
  }
  /** Schritte, die den eigenen nachlaufen: hinter dem Spieler oder aus einem Telefonhoerer */
  private echo: { until: number; from: number; delay: number; at: { x: number; y: number; z: number } | null } | null = null;
  private spirit(e: SpiritEvent): void {
    const A = this.A,
      s = this.s,
      q = this.src(e.x, e.y + (e.k === 'closet' ? 0 : 1.2), e.z),
      dir = this.dir(e.x, e.z),
      v = A.s.scareVol * (A.s.softHorror ? 0.55 : 1);
    if (e.k === 'pursuer') {
      if (e.e === 'step') {
        const snow = s.player.zone === 0 && this.L.b.surfaceAt(s.player.x, s.player.z) === 'snow';
        A.play((snow ? 'step_enemy_snow_' : 'step_enemy_') + Math.floor(Math.random() * 5), {
          ...q,
          bus: 'enemy',
          gain: 1,
          rate: 0.82,
          ref: 2.4,
          id: 'spirit',
          limit: 2,
        });
        this.cue({ key: 'cue.stepsNear', dir: Math.PI });
      } else if (e.e === 'ear') {
        A.hush(0.1, 0.8, 1);
        A.play('gh_inhale', { ...q, bus: 'enemy', gain: 1.1 * v, rate: 0.8, ref: 1, limit: 1 });
        this.shaken = Math.max(this.shaken, 2);
        this.cue({ key: 'cue.breathing', dir });
      }
      return;
    }
    if (e.k === 'closet') {
      if (e.e === 'omen') {
        // Leise genug, um es fuer Einbildung zu halten
        const k = Math.floor(Math.random() * 3);
        if (k === 0) A.play('locker_creak', { ...q, gain: 0.45, rate: 0.7, ref: 1.6 });
        else if (k === 1) A.play('scratch_' + Math.floor(Math.random() * 3), { ...q, gain: 0.75, ref: 1.4 });
        else A.play('whisp_' + Math.floor(Math.random() * 3), { ...q, bus: 'enemy', gain: 0.6, ref: 1.3, limit: 1 });
        if (k === 1) A.hush(0.35, 0.9, 1);
        this.cue({ key: k === 1 ? 'cue.scratch' : k === 0 ? 'cue.tremble' : 'cue.whisper', dir });
      } else if (e.e === 'open') {
        A.play('locker_open', { ...q, gain: 1, rate: 0.85, ref: 2 });
        A.hush(0, 1.2, 1.4);
      } else if (e.e === 'loom') A.play('gh_notice', { ...q, bus: 'enemy', gain: 0.9 * v, ref: 1.5, limit: 1 });
      return;
    }
    if (e.e === 'stop') {
      A.hush(0.15, 1.6, 1.4);
      A.play('gh_notice', { ...q, bus: 'enemy', gain: 0.55 * v, ref: 5, limit: 1 });
    } else if (e.e === 'show' && e.k === 'dweller') A.play('look_1', { gain: 0.35 * v, limit: 1, id: 'look' });
    else if (e.e === 'wave') A.play('look_0', { gain: 0.3 * v, limit: 1, id: 'look' });
    else if (e.e === 'gone' && e.k !== 'resident') A.play('gh_gone', { ...q, bus: 'enemy', gain: 0.35, ref: 5, limit: 1 });
  }
  private talkAt: { x: number; y: number; z: number } | null = null;
  private talkT = 0;
  /** Sekunden, in denen nach einem Schock alles wie durch Watte klingt */ private dull = 0;
  private carDoor = 0;
  /** Dienstwagen und Gemurmel: beide haben einen Ort und bewegen sich mit ihm. */
  private car(dt: number): void {
    const { A, s } = this,
      C = s.volga;
    if (C.active) {
      const p = C.pose(),
        y = this.L.b.baseH(p.x, p.z) + 0.7,
        q = this.src(p.x, y, p.z);
      A.loop('loop_volga', 0.85, 'sfx', 0.6, {
        x: p.x,
        y,
        z: p.z,
        rate: 0.96 + Math.min(1, p.v / 7) * 0.75,
        muffle: q.muffle * 0.8,
        ref: 4.5,
      });
      if (p.door > 0.05 && this.carDoor <= 0.05) A.play('car_open', { ...q, gain: 1.2, ref: 4 });
      if (p.door < 0.12 && this.carDoor >= 0.12) A.play('car_close', { ...q, gain: 1.4, ref: 5 });
      this.carDoor = p.door;
    } else {
      this.carDoor = 0;
      A.loop('loop_volga', 0, 'sfx', 0.8);
    }
    const T = this.talkAt;
    if (!T) return;
    this.talkT -= dt;
    const P = s.player,
      d = Math.hypot(T.x - P.x, T.z - P.z);
    if (d > 50) this.talkAt = null;
    else if (this.talkT <= 0 && d < 24 && d > 7.5) {
      this.talkT = 5.6;
      A.play('murmur', { ...this.src(T.x, T.y, T.z), bus: 'voice', gain: 0.9, ref: 3.2, roll: 1.3, limit: 1 });
      this.cue({ key: 'cue.murmur', dir: this.dir(T.x, T.z) });
    }
  }
  private later: { t: number; f: () => void }[] = [];
  private gait = 0;
  /** Sekunden nach dem Aufgeben, in denen die Musik zurueckgeht */ private relief = 0;
  private pant = 0;
  private shaken = 0;
  private steamT = 2;
  private lastState = '';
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
    this.voices(dt);
    if (s.state !== 'playing') return;
    const inside = p.zone > 0,
      hid = s.hidden >= 0,
      d = E.visible ? E.dist(p) : 99,
      chase = E.state === 'CHASE' || (E.state === 'LOCKER_INVESTIGATE' && E.dangerous);
    A.echo = inside ? 0.42 : this.echoBase;
    A.indoor(inside ? 1 : 0);
    for (const q of this.later) q.t -= dt;
    for (const q of this.later) if (q.t <= 0) q.f();
    this.later = this.later.filter((q) => q.t > 0);
    // Nach einem Schock klingt alles wie durch Watte und wird langsam wieder klar
    this.dull = Math.max(0, this.dull - dt);
    A.muffle(Math.max(hid ? 0.42 : 0, Math.min(0.55, this.dull * 0.3)));
    this.walkers();
    // Winde und Kran: ein laufender Motor, leiser mit der Entfernung und hinter Mauern
    const M = s.goal?.motor;
    if (M) {
      this.motor = M.id;
      const q = Math.hypot(M.x - p.x, M.y - p.eye, M.z - p.z);
      A.loop(M.id, clamp(1.1 - q / 60, 0.05, 0.8) * (p.zone ? 0.5 : 1), 'sfx', 0.5);
    } else if (this.motor) {
      A.loop(this.motor, 0, 'sfx', 0.6);
      this.motor = '';
    }
    this.car(dt);
    const storm = s.rule instanceof Buran ? s.rule.weather() : null,
      wind = (s.stage >= 6 ? 1.25 : 1) * (storm ? 0.55 + 0.5 * storm.w : 1);
    if (storm) A.loop('amb_blizz', (inside ? 0.3 : 1.15) * (0.12 + 0.88 * storm.w) * (hid ? 0.7 : 1));
    A.loop(e.ambience, (inside ? 0.28 : 0.85) * wind * (hid ? 0.7 : 1));
    if (e.amb2) A.loop(e.amb2, inside ? 0.15 : 0.45);
    A.loop('amb_indoor', inside ? 0.55 : 0);
    // Er sieht dich: volle Jagd. Verloren: nur noch ihr Nachhall. Er sucht: gespannte Ruhe. Aufgegeben: fuer einen Moment fast Stille
    const mood = E.visible ? E.mood : 'away',
      hunt = mood === 'lastKnown' ? 0.42 : 1;
    this.relief = Math.max(0, this.relief - dt);
    A.loop(
      'mus_tension',
      chase && hunt === 1
        ? 0.12
        : mood === 'search' || hunt < 1
          ? 0.34 + s.stage * 0.03
          : (0.16 + s.stage * 0.035) * (this.relief > 0 ? 0.25 : 1),
      'music',
      this.relief > 0 ? 1.2 : 2.5,
    );
    A.loop('mus_dread', !chase && s.stage >= 4 && d < 30 ? clamp(0.6 - d / 60, 0.1, 0.5) : 0, 'music', 1.6);
    A.loop('mus_chase', chase ? clamp(1.05 - d / 40, 0.5, 0.95) * hunt : 0, 'music', chase ? (hunt < 1 ? 0.9 : 0.25) : 1.4);
    this.shaken = Math.max(0, this.shaken - dt);
    if (s.threat > 0.34 || s.light.cooldown > 3 || this.shaken > 0 || s.stage >= 8) {
      this.heartT -= dt;
      if (this.heartT <= 0) {
        const k = Math.max(clamp(s.threat, 0, 1), this.shaken / 7);
        this.heartT = 1.05 - k * 0.55;
        A.play('heart', { gain: (s.threat > 0.34 || this.shaken > 0 ? 0.35 : 0.16) + k * 0.55, limit: 2, dry: true });
      }
    }
    // Der Unbekannte ist zu hoeren, ehe man ihn sieht
    if (this.L.def.night.guise === 'unknown' && E.visible && (this.maskT -= dt) < 0) {
      this.maskT = (chase ? 1.9 : 3.4) + Math.random() * 1.6;
      if (d < 20) {
        A.play('mask_breath_' + (chase ? 1 : Math.floor(Math.random() * 2)), {
          ...this.src(E.x, E.y + 1.6, E.z),
          bus: 'enemy',
          gain: 1.25,
          ref: 3.2,
          roll: 1.2,
          limit: 1,
          id: 'mask',
        });
        if (!chase && !s.canSee && !this.masked) this.cue({ key: 'cue.mask', dir: this.dir(E.x, E.z) });
        this.masked = !chase;
      } else this.masked = false;
    }
    this.breathT -= dt;
    if (this.breathT <= 0) {
      if (this.shaken > 0) {
        A.play('shaken_' + Math.floor(Math.random() * 2), { gain: 0.42, limit: 1, dry: true });
        this.breathT = 1.75;
      } else if (p.sprinting || p.stamina < 0.45) {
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
        const run = E.speed > 2.8 || this.pant > 0;
        this.enemyBreath = run ? 1.2 : 3.1;
        A.play(run ? 'mil_pant_' + Math.floor(Math.random() * 3) : 'breath_enemy_' + Math.floor(Math.random() * 2), {
          ...this.src(E.x, E.y + 1.6, E.z),
          bus: 'enemy',
          gain: run ? 1.25 : 1.1,
          ref: 1.8,
          roll: 1.7,
        });
      }
    }
    this.pant = Math.max(0, this.pant - dt);
    if (E.state !== this.lastState) {
      if (E.state === 'STUNNED') A.play('mil_stun', { ...this.src(E.x, E.y + 1.5, E.z), bus: 'enemy', gain: 1.4, ref: 3 });
      this.lastState = E.state;
    }
    // Undichte Fernwaermeleitungen zischen in der Naehe
    this.steamT -= dt;
    if (this.steamT <= 0) {
      this.steamT = 2.6;
      const v = this.L.b.spots.find((q) => q.kind === 'steam' && Math.hypot(q.x - p.x, q.z - p.z) < 14);
      if (v) A.play('steam', { ...this.src(v.x, v.y, v.z), bus: 'ambient', gain: 0.9, ref: 2.4, limit: 2 });
    }
    this.living(dt, inside, chase);
    this.farT -= dt;
    if (this.farT <= 0) {
      this.farT = 11 + Math.random() * 19;
      if (!chase) {
        const a = Math.random() * 6.28,
          own = LAND[this.L.def.num];
        // Was nur diese Stadt hat, kommt aus der Ferne und immer wieder
        if (own && Math.random() < 0.55)
          A.play(own[Math.floor(Math.random() * own.length)], {
            bus: 'ambient',
            at: { x: p.x + Math.sin(a) * 34, y: 5, z: p.z + Math.cos(a) * 34 },
            gain: inside ? 0.7 : 1.5,
            ref: 11,
            echo: 1,
            limit: 1,
          });
        else if (Math.random() < 0.16)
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
    if ((e.amb2 === 'amb_sea' || e.ambience === 'amb_sea') && this.L.def.night.rule !== 'horn') {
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
        void A.clip(w, { bus: 'enemy', at: { x: p.x + Math.sin(a) * 3, y: p.eye, z: p.z + Math.cos(a) * 3 }, gain: 0.7, ref: 1.5 });
      }
    }
    void GS;
  }
  dispose(): void {
    this.later = [];
    this.desk.clear();
    this.A.hush(1, 0, 0.1);
    this.A.indoor(0);
    this.A.stopLoops([], 0.4);
    this.A.muffle(0);
  }
}
