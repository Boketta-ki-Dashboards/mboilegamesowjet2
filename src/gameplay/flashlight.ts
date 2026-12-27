import { clamp } from '../engine/math';
/** Verbindliche Werte seit 0.14. Alle Anzeigen und Texte lesen sie von hier. */
export const STUN_COST = 15;
export const STUN_LOCK = 7.5;
export const STUN_RANGE = 6.5;
export const STUN_ANGLE = 0.27;
/** Energie in Prozentpunkten. Normale Entladung und Stun-Kosten sind strikt getrennt. */
export class Flashlight {
  energy = 100;
  on = false;
  cooldown = 0;
  /** Spezialkondensator: so viele Blendungen kosten keine Energie */ free = 0;
  constructor(public drain = 0.17) {}
  get locked(): boolean {
    return this.cooldown > 0;
  }
  get stunReady(): boolean {
    return (this.free > 0 || this.energy >= STUN_COST - 1e-6) && this.cooldown <= 0;
  }
  /** `held`: waehrend der Belichtung gilt nur ihr eigener Preis, damit es genau STUN_COST bleiben */
  update(dt: number, held = false): void {
    if (this.cooldown > 0) {
      this.cooldown -= dt;
      if (this.cooldown < 1e-6) this.cooldown = 0;
    }
    if (this.on && !held) {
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
  /** Genau -STUN_COST Prozentpunkte, Lampe aus, STUN_LOCK Sekunden gesperrt. */
  stun(): boolean {
    if (!this.stunReady) return false;
    if (this.free > 0) this.free--;
    else this.energy = clamp(this.energy - STUN_COST, 0, 100);
    this.on = false;
    this.cooldown = STUN_LOCK;
    return true;
  }
  recharge(v: number): void {
    this.energy = clamp(this.energy + v, 0, 100);
  }
}
