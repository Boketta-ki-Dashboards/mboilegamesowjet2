import type { BuiltLevel } from '../levels/types';
import type { DeviceDef } from '../world/builder';
import type { Part } from './mission';

/** Kleine Handgriffe des Alltags: freiwillig, ohne Aufgabe, aber hoerbar. */
export const DAILY_ACT: ReadonlySet<string> = new Set(['water', 'arrow', 'radio', 'hatch', 'push']);
export interface ThingHost {
  readonly time: number;
  noise(x: number, y: number, z: number, r: number): void;
  /** Kollision eines Koerpers schalten */ box(id: number, on: boolean): void;
  sfx(id: string, q: { x: number; y: number; z: number }, gain: number, cue?: string): void;
  /** Wer in der Naehe steht, wendet sich dem Geraeusch zu */ turn(x: number, z: number, r: number): void;
}
/** Ablauf am Wasserautomaten in Sekunden: Muenze faellt, Wasser laeuft, Glas klirrt. */
export const WATER = { coin: 0, pour: 0.7, clink: 3.9, heard: 15 };
/** So weit rutscht die Kiste. */
export const PUSH = 0.75;
export class Things {
  readonly parts: Part[] = [];
  private used = new Set<number>();
  private run: { d: DeviceDef; t0: number; step: number } | null = null;
  constructor(
    L: BuiltLevel,
    private h: ThingHost,
  ) {
    for (const d of L.b.devices) {
      if (d.box) {
        if (d.box[0] >= 0) h.box(d.box[0], true);
        if (d.box[1] >= 0) h.box(d.box[1], false);
      }
      const s = Math.sin(d.yaw),
        c = Math.cos(d.yaw),
        at = (id: string, kind: Part['kind'], x: number, y: number, z: number, v = 0): void =>
          void this.parts.push({
            id: id + d.id,
            kind,
            x: d.x + c * x + s * z,
            y: d.y + y,
            z: d.z - s * x + c * z,
            yaw: d.yaw,
            v,
            on: true,
          });
      if (d.kind === 'water') {
        at('glass', 'glass', -0.12, -0.235, -0.05);
        at('coin', 'coin', 0.36, -0.13, -0.02);
      } else if (d.kind === 'hatch') at('hatch', 'hatch', 0.22, -0.095, -0.23);
      else if (d.kind === 'push') {
        at('push', 'crate', 0, -0.26, -0.18);
        Object.assign(this.parts[this.parts.length - 1], { w: 0.5, h: 0.42, text: ['МОЛОКО'] });
      } else if (d.kind === 'arrow') at('arrow', 'pointer', 0, 0, -0.02);
      else if (d.kind === 'radio') at('radio', 'scale', 0.16, 0.08, -0.043);
    }
  }
  /** Beschriftung; null = schon benutzt */
  prompt(d: DeviceDef): string | null {
    return this.used.has(d.id) ? null : 'prompt.' + d.kind;
  }
  use(d: DeviceDef): boolean {
    if (this.used.has(d.id)) return false;
    if (d.kind === 'arrow') {
      const p = this.parts.find((q) => q.id === 'arrow' + d.id)!;
      p.v = p.v ? 0 : 1;
      this.h.sfx('switch', d, 0.9);
      return true;
    }
    this.used.add(d.id);
    if (d.kind === 'hatch' || d.kind === 'push') {
      const p = this.parts.find((q) => q.id === d.kind + d.id)!;
      p.v = 1;
      if (d.kind === 'push') this.shove = { p, x: p.x, z: p.z, u: 0, d };
      else if (d.box) this.swap(d.box);
      this.h.sfx(d.kind === 'push' ? 'crate' : 'bin_lid', d, d.kind === 'push' ? 0.7 : 0.45, d.kind);
      this.h.noise(d.x, d.y, d.z, d.kind === 'push' ? 13 : 6);
      return true;
    }
    if (d.kind === 'radio') {
      this.parts.find((q) => q.id === 'radio' + d.id)!.v = 1;
      this.h.sfx('radio_tune', d, 0.8, 'tune');
      this.h.noise(d.x, d.y, d.z, 12);
      return true;
    }
    this.parts.find((q) => q.id === 'coin' + d.id)!.on = false;
    this.h.sfx('coin', d, 0.9);
    this.run = { d, t0: this.h.time, step: 0 };
    return true;
  }
  private shove: { p: Part; x: number; z: number; u: number; d: DeviceDef } | null = null;
  private swap(b: [number, number]): void {
    if (b[0] >= 0) this.h.box(b[0], false);
    if (b[1] >= 0) this.h.box(b[1], true);
  }
  update(dt: number): void {
    const K = this.shove;
    if (K) {
      // Kiste rutscht in einer guten halben Sekunde nach vorn (Richtung des Bedienpunkts)
      K.u = Math.min(1, K.u + dt / 0.6);
      const e = K.u * K.u * (3 - 2 * K.u) * PUSH;
      K.p.x = K.x + Math.sin(K.d.yaw) * e;
      K.p.z = K.z + Math.cos(K.d.yaw) * e;
      if (K.u === 1) {
        if (K.d.box) this.swap(K.d.box);
        this.shove = null;
      }
    }
    const R = this.run;
    if (!R) return;
    const t = this.h.time - R.t0,
      { d } = R,
      g = this.parts.find((q) => q.id === 'glass' + d.id)!;
    g.v = Math.max(0, Math.min(1, (t - WATER.pour) / (WATER.clink - WATER.pour)));
    if (R.step === 0 && t >= WATER.pour) {
      R.step = 1;
      this.h.sfx('water_fill', d, 0.9, 'water');
    } else if (R.step === 1 && t >= WATER.clink) {
      // Das Glas klirrt: jemand sieht her, und wer Dienst hat, hoert es auch
      this.run = null;
      this.h.sfx('coin', d, 0.5, 'clink');
      this.h.turn(d.x, d.z, 16);
      // Vor dem Automaten, sonst verdeckt ihn sein eigenes Gehaeuse
      this.h.noise(d.x + Math.sin(d.yaw) * 0.6, d.y - 0.4, d.z + Math.cos(d.yaw) * 0.6, WATER.heard);
    }
  }
}
