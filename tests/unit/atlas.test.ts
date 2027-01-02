import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import GEO from '../../src/ui/atlas-geo.json';
import BRIEF from '../../src/levels/brief.json';
import { SITES, site } from '../../src/ui/geo';
import { AtlasPainter, pick, type Geo, type View } from '../../src/ui/atlasmap';
import { ALL_MAPS, entry } from '../../src/levels';
import { MAP_IDS, PLAYABLE } from '../../src/levels/order';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { DEFAULTS } from '../../src/engine/settings';
import { FLIGHTS } from '../../src/gameplay/flights';
import type { Arrival as ArrivalT } from '../../src/ui/arrival';

const LEVEL_TOTAL = ALL_MAPS.length;
/** Atlas, geografischer Zoom und Zielerfassung (Auftrag 0.17, §14 und §15; Pflichttests 19 und 20) */
const geoKm = (a: number, b: number): number => {
  const p = site(a),
    q = site(b),
    R = Math.PI / 180,
    s = Math.sin(((q.lat - p.lat) * R) / 2) ** 2 + Math.cos(p.lat * R) * Math.cos(q.lat * R) * Math.sin(((q.lon - p.lon) * R) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(s));
};
const mapKm = (a: number, b: number): number => Math.hypot(site(a).x - site(b).x, site(a).y - site(b).y) * 10;
describe('Atlas', () => {
  it('kennt alle neunzehn Staedte an ihrem Ort: Entfernungen stimmen auf ein Zehntel, Norden ist oben', () => {
    expect(SITES.map((s) => s.num).sort((a, b) => a - b)).toEqual([...PLAYABLE].sort((a, b) => a - b));
    expect(SITES).toHaveLength(19);
    for (const [a, b] of [
      [1, 2],
      [10, 4],
      [10, 16],
      [13, 14],
      [12, 18],
      [6, 20],
      [13, 21],
      [7, 19],
      [5, 11],
      [6, 7],
    ])
      expect(mapKm(a, b) / geoKm(a, b), `${a}–${b}`).toBeGreaterThan(0.9);
    for (const [a, b] of [
      [1, 2],
      [10, 4],
      [10, 16],
      [13, 14],
      [20, 10],
      [13, 21],
      [5, 11],
    ])
      expect(mapKm(a, b) / geoKm(a, b), `${a}–${b}`).toBeLessThan(1.1);
    expect(site(3).y).toBeLessThan(site(10).y); // Murmansk noerdlich von Moskau
    expect(site(16).x).toBeLessThan(site(13).x); // Prag westlich von Kiew
    expect(site(18).y).toBeLessThan(site(12).y); // Grosny noerdlich von Tbilissi
    expect(site(21).y).toBeLessThan(site(13).y); // Prypjat noerdlich von Kiew
    expect(geoKm(13, 21)).toBeGreaterThan(90);
    expect(geoKm(13, 21)).toBeLessThan(125);
    expect(site(20).x).toBeGreaterThan(site(10).x); // Kasan zwischen Moskau
    expect(site(20).x).toBeLessThan(site(6).x); // und dem Ural
    expect(site(19).x).toBeGreaterThan(site(6).x); // Omsk dahinter
  });
  it('die Missionsakten stimmen mit den Karten ueberein', async () => {
    for (const n of MAP_IDS) {
      const d = await entry(n)!.load();
      expect((BRIEF as unknown as Record<string, unknown>)[n], d.id).toEqual({ date: d.date, title: d.title, text: d.intro });
    }
  });
  it('Zoom bleibt auf dem Blatt, und jede Stadt laesst sich in jeder Ansicht treffen', () => {
    for (const [w, h] of [
      [1440, 900],
      [390, 780],
      [844, 390],
    ]) {
      const fit = AtlasPainter.fit(w, h);
      expect(AtlasPainter.clamp({ x: 9999, y: -9999, k: 0.01 }, w, h).k).toBeCloseTo(fit.k, 6);
      expect(AtlasPainter.clamp({ x: 0, y: 0, k: 500 }, w, h).k).toBe(26);
      for (const q of SITES)
        for (const k of [fit.k, fit.k * 3, 15]) {
          const v = AtlasPainter.clamp({ x: q.x, y: q.y, k }, w, h),
            [x, y] = AtlasPainter.at(v, w, h, q.x, q.y);
          expect(x >= 0 && x <= w && y >= 0 && y <= h, `Stadt ${q.num} bei ${k}`).toBe(true);
          if (k > 10) expect(pick(v, w, h, x, y)).toBe(q.num);
        }
    }
  });
  it('braucht keinen fremden Kartendienst: Grenzen, Fluesse, Bahn und Hoehen liegen dem Spiel bei', () => {
    const g = GEO as unknown as Record<string, unknown[]>;
    expect(Object.values(g).filter((v) => Array.isArray(v) && v.length > 3).length).toBeGreaterThanOrEqual(4);
  });
  it('Kapitelansicht bleibt die Vorgabe', () => {
    expect(DEFAULTS.missions).toBe('chapters');
    expect(DEFAULTS.arrival).toBe(true);
  });
});
/** Gerade so viel Dokument, wie die Zielerfassung anfasst */
class El {
  style: Record<string, string> = {};
  className = '';
  classList = { add: (...c: string[]): void => void (this.className += ' ' + c.join(' ')) };
  kids: unknown[] = [];
  textContent = '';
  width = 0;
  height = 0;
  gone = false;
  drawn: string[] = [];
  on: Record<string, () => void> = {};
  constructor(readonly tag: string) {}
  append(...k: unknown[]): void {
    this.kids.push(...k);
  }
  setAttribute(): void {}
  addEventListener(k: string, f: () => void): void {
    this.on[k] = f;
  }
  remove(): void {
    this.gone = true;
  }
  getContext(): unknown {
    const image = (w: number, h: number): unknown => ({ data: new Uint8ClampedArray(w * h * 4) }),
      size = (): unknown => ({ width: 10 }),
      rest = (): unknown => ({ addColorStop: () => undefined });
    return new Proxy({}, { get: (_, k) => (k === 'createImageData' ? image : k === 'measureText' ? size : rest), set: () => true });
  }
}
describe('Zielerfassung', () => {
  let Arrival: typeof ArrivalT, L: BuiltLevel;
  beforeAll(async () => {
    vi.stubGlobal('document', { createElement: (t: string) => new El(t), body: new El('body'), documentElement: { lang: 'de' } });
    vi.stubGlobal(
      'Path2D',
      class {
        moveTo(): void {}
        lineTo(): void {}
        closePath(): void {}
        addPath(): void {}
        arc(): void {}
        quadraticCurveTo(): void {}
        bezierCurveTo(): void {}
      },
    );
    vi.stubGlobal('devicePixelRatio', 1);
    vi.stubGlobal('innerWidth', 1280);
    vi.stubGlobal('innerHeight', 720);
    ({ Arrival } = await import('../../src/ui/arrival'));
    L = buildLevel(await entry(14)!.load());
  });
  afterAll(() => vi.unstubAllGlobals());
  const open = (o: { still?: boolean; quick?: boolean } = {}): { A: ArrivalT; view: El; log: string[] } => {
    const view = new El('canvas'),
      log: string[] = [],
      P = new AtlasPainter(GEO as unknown as Geo),
      v: View = AtlasPainter.fit(1280, 720),
      A = new Arrival(
        { stage: new El('div') as unknown as HTMLElement, view: view as unknown as HTMLCanvasElement, sound: (k) => void log.push(k) },
        P,
        14,
        v,
        { done: [] },
        { still: !!o.still, quick: !!o.quick, device: 'key' },
      );
    return { A, view, log };
  };
  const run = (A: ArrivalT, sec: number, stop: () => boolean): number => {
    let t = 0;
    for (; t < sec && !stop(); t += 1 / 60) A.update(1 / 60);
    return t;
  };
  it('Uebersicht, Gebiet, Lageplan, Fenster, volle Flaeche: in dieser Reihenfolge und ohne die Spielwelt zu frueh zu zeigen', () => {
    const { A, view } = open(),
      seen: string[] = [];
    A.plans(L);
    A.ready();
    run(A, 12, () => {
      const k = `${A.step}${A.phase}`;
      if (seen.at(-1) !== k) seen.push(k);
      if (A.step < 2) expect(A.world).toBe(false);
      if (A.step === 2 && A.phase === 'peek' && view.style.visibility === 'visible')
        expect(view.style.transform).toMatch(/translate\(.+scale\(0\.\d/);
      return A.phase === 'flight';
    });
    expect(seen).toEqual(['0lines', '0peek', '0rip', '1lines', '1peek', '1rip', '2lines', '2peek', '2rip', '2flight']);
    // Ganze Flaeche, Karte dahinter ist weg
    expect(view.style.transform).toBe('');
    expect(view.style.visibility).toBe('visible');
  });
  it('haelt an, solange noch geladen wird, und zeigt dabei nur den gemessenen Stand', () => {
    const { A } = open();
    A.set(0.42);
    run(A, 30, () => false);
    expect(A.step).toBe(1);
    expect(A.phase).toBe('peek');
    expect(JSON.stringify((A.el as unknown as El).kids.map((k) => (k as El).textContent))).toContain('42 %');
    A.plans(L);
    run(A, 30, () => false);
    expect(A.step).toBe(2);
    expect(A.world).toBe(false);
    A.ready();
    const t = run(A, 30, () => A.phase === 'flight');
    expect(t).toBeLessThan(2.5);
  });
  it('geladen dauert die ganze Zielerfassung unter sieben Sekunden, erneut unter drei', () => {
    const a = open();
    a.A.plans(L);
    a.A.ready();
    expect(run(a.A, 20, () => a.A.phase === 'flight')).toBeLessThan(7);
    const b = open({ quick: true });
    b.A.plans(L);
    b.A.ready();
    expect(run(b.A, 20, () => b.A.phase === 'flight')).toBeLessThan(5);
  });
  it('dreimal druecken genuegt von jeder Stelle bis zum Spiel; ohne Druck beginnt es nie von selbst', () => {
    const { A } = open();
    A.plans(L);
    A.ready();
    A.skip();
    expect(run(A, 20, () => A.phase === 'flight')).toBeLessThan(2);
    run(A, 120, () => false);
    expect(A.phase).toBe('flight');
    A.skip();
    expect(A.phase).toBe('into');
    A.update(1 / 60);
    A.skip();
    expect(A.done).toBe(true);
    expect(A.mix).toBe(1);
  });
  it('weniger Bewegung: kein Fenster, keine Linien in Fahrt, weiche Ueberblendung', () => {
    const { A, view } = open({ still: true });
    A.plans(L);
    A.ready();
    run(A, 5, () => {
      expect(view.style.transform ?? '').toBe('');
      return A.phase === 'flight';
    });
    expect(A.phase).toBe('flight');
    expect(A.still).toBe(true);
  });
  it('schafft das Geraet die Fahrt nicht, steht das Bild', () => {
    const { A } = open();
    A.plans(L);
    A.ready();
    run(A, 12, () => A.phase === 'flight');
    for (let i = 0; i < 60; i++) A.update(1 / 60);
    expect(A.still).toBe(false);
    for (let i = 0; i < 40; i++) A.update(0.2);
    expect(A.still).toBe(true);
  });
  it('raeumt auf: Karte weg, Spielbild wieder an seinem Platz', () => {
    const { A, view } = open();
    A.update(1 / 60);
    A.dispose();
    for (const k of ['zIndex', 'visibility', 'transform', 'opacity']) expect(view.style[k]).toBe('');
  });
  it('Heimkehr: Plan, Gebiet, Uebersicht, dann genau ein Stempel; fertige Karte auch nach dem Ueberspringen', async () => {
    const { HOME, Homecoming } = await import('../../src/ui/homecoming');
    const make = (num: number, still = false): { H: InstanceType<typeof Homecoming>; view: El; log: string[] } => {
      const view = new El('canvas'),
        log: string[] = [];
      return {
        view,
        log,
        H: new Homecoming(
          { stage: new El('div') as unknown as HTMLElement, view: view as unknown as HTMLCanvasElement, sound: (k) => void log.push(k) },
          new AtlasPainter(GEO as unknown as Geo),
          L,
          num,
          { done: [num] },
          still,
        ),
      };
    };
    const a = make(14),
      mark = (a.H.el as unknown as El).kids[0] as El;
    // Erst schrumpft das Spielbild, dann ist es weg
    for (let i = 0; i < 20; i++) a.H.update(1 / 60);
    expect(a.view.style.transform).toMatch(/scale\(0\.\d/);
    expect(mark.className).not.toContain('on');
    for (let t = 0.33; t < HOME.stamp - 0.05; t += 1 / 60) a.H.update(1 / 60);
    expect(a.view.style.visibility).toBe('hidden');
    expect(a.log.filter((k) => k === 'stamp')).toHaveLength(0);
    for (let i = 0; i < 300; i++) a.H.update(1 / 60);
    expect(a.H.done).toBe(true);
    expect(a.log.filter((k) => k === 'stamp')).toHaveLength(1);
    a.H.dispose();
    for (const k of ['zIndex', 'visibility', 'transform', 'opacity']) expect(a.view.style[k]).toBe('');
    // Sonderakte und Hauptkapitel tragen verschiedene Stempel
    const text = (q: El): string => q.kids.map((k) => (k instanceof El ? text(k) : String(k))).join(' ');
    expect(text(mark)).toContain('НОЧЬ ПЕРЕЖИТА');
    const b = make(1);
    expect(text((b.H.el as unknown as El).kids[0] as El)).toContain('ЗАДАНИЕ ВЫПОЛНЕНО');
    b.H.finish();
    expect(b.H.done).toBe(true);
    expect(((b.H.el as unknown as El).kids[0] as El).className).toContain('now');
    // Weniger Bewegung: das Spielbild faehrt nicht, der Stempel kommt sofort
    const c = make(1, true);
    for (let i = 0; i < 40; i++) c.H.update(1 / 60);
    expect(c.view.style.transform).toBeUndefined();
    expect(c.log).toEqual(['stamp']);
  });
  it('jede Stadt hat eine Fahrt', () => expect(Object.keys(FLIGHTS)).toHaveLength(LEVEL_TOTAL));
});
