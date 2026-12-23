import { clamp } from '../engine/math';
export const STUN_COST = 10;
export const STUN_LOCK = 5;
export const STUN_RANGE = 6.5;
export const STUN_ANGLE = 0.27;
/** Energie in Prozentpunkten. Normale Entladung und Stun-Kosten sind strikt getrennt. */
export class Flashlight {
  energy = 100;
  on = false;
  cooldown = 0;
  constructor(public drain = 0.17) {}
  get locked(): boolean {
    return this.cooldown > 0;
  }
  get stunReady(): boolean {
    return this.energy >= STUN_COST && this.cooldown <= 0;
  }
  update(dt: number): void {
    if (this.cooldown > 0) {
      this.cooldown -= dt;
      if (this.cooldown < 1e-6) this.cooldown = 0;
    }
    if (this.on) {
      this.energy = clamp(this.energy - this.drain * dt, 0, 100);
      if (this.energy <= 0) this.on = false;
    }
  }
  toggle(): boolean {
    if (this.locked) return false;
    if (!this.on && this.energy <= 0) return false;
    this.on = !this.on;
    return true;
  }
  /** Genau -10 Prozentpunkte, Lampe aus, 5 s gesperrt. */
  stun(): boolean {
    if (!this.stunReady) return false;
    this.energy = clamp(this.energy - STUN_COST, 0, 100);
    this.on = false;
    this.cooldown = STUN_LOCK;
    return true;
  }
  recharge(v: number): void {
    this.energy = clamp(this.energy + v, 0, 100);
  }
}
