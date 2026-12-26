import { describe, expect, it } from 'vitest';
import { Flashlight, STUN_LOCK } from '../../src/gameplay/flashlight';

describe('Taschenlampe', () => {
  it('Stun kostet genau 10 Prozentpunkte: 100 -> 90', () => {
    const l = new Flashlight();
    expect(l.stun()).toBe(true);
    expect(l.energy).toBe(90);
    expect(l.on).toBe(false);
  });
  it('10 % reichen genau einmal: 10 -> 0', () => {
    const l = new Flashlight();
    l.energy = 10;
    expect(l.stun()).toBe(true);
    expect(l.energy).toBe(0);
  });
  it('9 % reichen nicht und bleiben unveraendert', () => {
    const l = new Flashlight();
    l.energy = 9;
    expect(l.stun()).toBe(false);
    expect(l.energy).toBe(9);
    expect(l.cooldown).toBe(0);
  });
  it('zehn Stuns leeren die volle Batterie, der elfte scheitert', () => {
    const l = new Flashlight();
    for (let i = 0; i < 10; i++) {
      expect(l.stun()).toBe(true);
      l.cooldown = 0;
    }
    expect(l.energy).toBe(0);
    expect(l.stun()).toBe(false);
  });
  for (const hz of [30, 60, 120])
    it(`Sperre dauert exakt 5 s bei ${hz} Hz`, () => {
      const l = new Flashlight();
      l.stun();
      for (let i = 0; i < STUN_LOCK * hz - 1; i++) {
        l.update(1 / hz);
        expect(l.toggle()).toBe(false);
        expect(l.stun()).toBe(false);
      }
      l.update(1 / hz);
      expect(l.locked).toBe(false);
      expect(l.toggle()).toBe(true);
      expect(l.on).toBe(true);
    });
  it('waehrend der Sperre wird keine Energie verbraucht', () => {
    const l = new Flashlight(0.17);
    l.stun();
    for (let i = 0; i < 300; i++) l.update(1 / 60);
    expect(l.energy).toBe(90);
  });
  it('normale Entladung ist bildratenunabhaengig und schaltet bei 0 ab', () => {
    const run = (hz: number): number => {
      const l = new Flashlight(0.17);
      l.toggle();
      for (let i = 0; i < 60 * hz; i++) l.update(1 / hz);
      return l.energy;
    };
    expect(run(30)).toBeCloseTo(run(120), 6);
    const l = new Flashlight(50);
    l.toggle();
    for (let i = 0; i < 180; i++) l.update(1 / 60);
    expect(l.energy).toBe(0);
    expect(l.on).toBe(false);
    expect(l.toggle()).toBe(false);
  });
  it('Batterien laden nie ueber 100', () => {
    const l = new Flashlight();
    l.energy = 80;
    l.recharge(35);
    expect(l.energy).toBe(100);
  });
});
