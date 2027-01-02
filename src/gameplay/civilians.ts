import { angDiff, clamp, damp, rng, type Rng } from '../engine/math';
import type { BuiltLevel } from '../levels/types';
import type { Militia } from '../enemies/militia';
import type { Haunt, Pt2, Trait } from './night';
import type { DemoAct } from './demo';
import { isState, type Cast, type Persona } from './cast';
import type { Tool, Work } from '../story/everyday';

/**
 * Zivile Bewohner. Keine Gegner und nie ein Hindernis: sie weichen aus, blockieren keine Tueren und verschwinden nur ungesehen.
 * Eigener Zufallsgenerator, damit sie den Ablauf der Miliz nicht veraendern.
 */
/** 'misha' gibt es nur als Doppelgaenger (spirits.ts), nie als Bewohner */
export type CivKind = 'miner' | 'man' | 'woman' | 'worker' | 'janitor' | 'clerk' | 'misha';
export type CivPose = 'walk' | 'stand' | 'smoke' | 'watch' | 'wait' | 'read' | 'sit';
/** resident: lebt hier · crowd: Pendler beim Buswechsel · commuter: laeuft auf den Spieler zu und fragt etwas */
/** agent: Ermittler, gefuehrt von bureau.ts */
/** tenant: zu Hause in seiner Wohnung, gefuehrt von homes.ts; shade: Erscheinung, kein Mensch */
export type CivRole = 'resident' | 'crowd' | 'commuter' | 'actor' | 'agent' | 'tenant' | 'shade';
/** Laufende Handlung mit Anfang und Ende: hinsehen, zeigen, abwenden, warnen, fragen. */
export type CivAct =
  | 'none'
  | 'notice'
  | 'point'
  | 'away'
  | 'warn'
  | 'ask'
  | 'bye'
  | 'chat'
  // Ueberwachung: telefonieren, jemandem etwas sagen, im Weg stehen, taumeln, fallen, aufstehen, zugreifen, festhalten …
  | 'phone'
  | 'tell'
  | 'block'
  | 'stagger'
  | 'down'
  | 'rise'
  | 'reach'
  | 'hold'
  | 'halt'
  | 'cry'
  | 'radio'
  | 'nod'
  | 'id'
  | 'emerge'
  // Verfolgung: stellt ein Bein, breitet die Arme aus, geht zu Boden
  | 'trip'
  | 'chatter';
export interface Civilian {
  id: number;
  kind: CivKind;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  walked: number;
  pose: CivPose;
  /** Kopfdrehung, z. B. kurzer Blick zum Spieler */ head: number;
  /** Koerpergroesse relativ */ size: number;
  tint: number;
  pace: number;
  flee: boolean;
  leaving: boolean;
  t: number;
  path: { x: number; y: number; z: number }[];
  i: number;
  freeze: number;
  glance: number;
  role: CivRole;
  /** Steht fest, bevor man ihm begegnet. */ trait: Trait;
  act: CivAct;
  actT: number;
  /** Traegt eine Einkaufstasche. */ bag: boolean;
  /** Koerperneigung in Kurven, folgt der Drehung verzoegert */ lean: number;
  delay: number;
  haunt?: Haunt | null;
  /** Handlung einer Vorfuehrung oder Geste im Gespraech */ gesture?: DemoAct | 'nod' | 'shrug' | 'shake';
  /** Schon gesagte Zeilen */ said?: string[];
  /** Worauf er beim Sprechen zeigt */ at?: { x: number; z: number } | null;
  /** Person der Nacht mit Rolle und Gedaechtnis (cast.ts) */ persona?: Persona;
  /** Redet trotz einer laufenden Verfolgung weiter */ brave?: boolean;
  /** Wird gerade von der Ueberwachung gefuehrt; das gewoehnliche Verhalten ruht */ ctl?: boolean;
  /** Taetigkeit und Werkzeug einer Alltagsszene (everyday.ts) */ work?: Work | null;
  tool?: Tool | null;
}
export interface Sighting {
  x: number;
  y: number;
  z: number;
  /** Laufrichtung im Moment der Beobachtung */ dx: number;
  dz: number;
}
/** Passanten je Plakatstufe fuer Workuta; andere Staedte skalieren ueber `density`. */
export const DENSITY = [8, 8, 8, 7, 7, 7, 6, 6, 5, 3];
const KINDS: CivKind[] = ['miner', 'man', 'woman', 'worker', 'janitor', 'clerk'];
interface P3 {
  x: number;
  y: number;
  z: number;
}
export class Civilians {
  list: Civilian[] = [];
  /** Was tut er, wenn in seiner Naehe gejagt wird? Ohne Angabe laeuft er weg. */ stance:
    ((c: Civilian) => 'afraid' | 'watch' | 'busy') | null = null;
  private r: Rng;
  private next = 0;
  private spawnT = 0;
  private started = false;
  onLeave: (c: Civilian) => void = () => {};
  /** Zeuge ruft (Meldung an den Beamten), warnt oder spricht: Kennung der Sprachzeile. */
  onSay: (c: Civilian, line: string, seen?: Sighting) => void = () => {};
  /** Verdeckte Mitarbeiter in der Pendlergruppe */ mole = false;
  /** Besetzung der Nacht; ohne sie sind alle namenlos (Tests) */ cast: Cast | null = null;
  /** Umgebung der noch haengenden Plakate (setzt die Sitzung). */ places: P3[] = [];
  /** So viele moegliche Zeugen stehen in dieser Nacht noch in Sichtweite eines Plakats. */ onlookers = 0;
  /** Orte, an denen jemand wartet, sobald man kommt (Wasserautomat); je Nacht einmal */ spots: P3[] = [];
  private lookT = 5;
  /**
   * Jemand steht rauchend oder wartend dort, wo man ein Plakat sehen kann. Er ist schon da, bevor der Spieler ankommt,
   * und von dort zu erkennen: man kann warten, einen anderen Moment waehlen oder es darauf ankommen lassen.
   */
  private onlooker(p: P3, E: Militia, seen: (x: number, y: number, z: number) => boolean, L = this.places, min = 7, max = 14): boolean {
    const N = this.L.nav,
      col = this.L.b.col,
      q = L.find((k) => Math.hypot(k.x - p.x, k.z - p.z) < 34 && Math.hypot(k.x - p.x, k.z - p.z) > 11 && Math.abs(k.y - p.y) < 6);
    if (!q || (E.visible && E.dist(q) < 18)) return false;
    if (this.list.some((c) => c.role === 'resident' && Math.hypot(c.x - q.x, c.z - q.z) < 17)) return false;
    const k = this.node(
      q,
      min,
      max,
      (n) =>
        !seen(N.x[n], N.y[n], N.z[n]) &&
        Math.hypot(N.x[n] - p.x, N.z[n] - p.z) > 10 &&
        col.los(N.x[n], N.y[n] + 1.55, N.z[n], q.x, q.y + 1.4, q.z),
    );
    if (k < 0) return false;
    const c = this.spawn(k);
    c.yaw = Math.atan2(q.x - c.x, q.z - c.z) + (this.r() - 0.5) * 0.9;
    c.pose = this.r() < 0.5 ? 'smoke' : 'watch';
    c.t = 45 + this.r() * 20;
    if (L === this.spots) this.spots = L.filter((o) => o !== q);
    return true;
  }
  private seen = new Map<number, Sighting>();
  private folk = 0;
  constructor(
    private L: BuiltLevel,
    seed: number,
    private density = 1,
    private traits: Trait[] = ['quiet'],
    public haunts: Haunt[] = [],
  ) {
    this.r = rng(seed ^ 0x2c17);
    this.folk = Math.floor(this.r() * traits.length);
  }
  target(stage: number): number {
    return Math.round(DENSITY[clamp(stage, 0, 9)] * this.density);
  }
  /** Freier Punkt draussen: nicht vor Tueren, Plakaten, Schraenken, Ausgang oder am Start. */
  private free(k: number): boolean {
    const { b, nav: N, sealed } = this.L,
      x = N.x[k],
      z = N.z[k];
    if (N.zone[k] !== 0 || N.door[k] >= 0 || N.tight[k] > 1.05 || sealed[k]) return false;
    const far = (q: { x: number; z: number }, d: number): boolean => Math.hypot(q.x - x, q.z - z) > d;
    return (
      b.doors.every((q) => far(q, 2.6)) &&
      b.posters.every((q) => far(q, 2.8)) &&
      b.lockers.every((q) => far(q, 2)) &&
      b.batteries.every((q) => far(q, 1.6)) &&
      far(b.exit, 9) &&
      far(b.spawn, 5)
    );
  }
  private node(p: P3, min: number, max: number, ok: (k: number) => boolean = () => true): number {
    const N = this.L.nav;
    for (let i = 0; i < 60; i++) {
      const k = Math.floor(this.r() * N.size),
        d = Math.hypot(N.x[k] - p.x, N.z[k] - p.z);
      if (d >= min && d <= max && this.free(k) && ok(k)) return k;
    }
    return -1;
  }
  /** Tueren, durch die er in Begegnungen gehen darf, und wie er sie oeffnet (setzt die Sitzung) */ gate: {
    ok(id: number): boolean;
    open(id: number): void;
  } | null = null;
  private route(c: Civilian, k: number, limit = 9000, doors = false): boolean {
    const N = this.L.nav,
      q = N.path(c.x, c.y, c.z, N.x[k], N.y[k], N.z[k], limit);
    if (!q || q.length < 2 || q.some((n) => n.door >= 0 && !(doors && this.gate?.ok(n.door)))) return false;
    c.path = q;
    c.i = 1;
    c.pose = 'walk';
    return true;
  }
  private spawn(k: number, prefer?: (p: Persona) => boolean): Civilian {
    const N = this.L.nav,
      r = this.r,
      kind = KINDS[Math.floor(r() * KINDS.length)],
      c: Civilian = {
        id: this.next++,
        kind,
        x: N.x[k],
        y: N.y[k],
        z: N.z[k],
        yaw: r() * 6.28,
        speed: 0,
        walked: r() * 3,
        pose: 'stand',
        head: 0,
        size: (kind === 'woman' ? 0.92 : 0.97) + r() * 0.07,
        tint: r(),
        pace: kind === 'woman' ? 0.75 + r() * 0.2 : 0.95 + r() * 0.35,
        flee: false,
        leaving: false,
        t: 1 + r() * 5,
        path: [],
        i: 0,
        freeze: 0,
        glance: 4 + r() * 9,
        role: 'resident',
        trait: this.traits[this.folk++ % this.traits.length],
        act: 'none',
        actT: 0,
        bag: r() < 0.34,
        lean: 0,
        delay: 0,
      };
    const p = this.cast?.take(prefer);
    if (p) {
      // Dieselbe Person sieht immer gleich aus: So laesst sie sich wiedererkennen
      Object.assign(c, { persona: p, kind: p.kind, tint: p.tint, size: p.size, pace: p.pace, bag: p.prop === 'bag' });
      if (isState(p.duty)) c.trait = 'report';
      if (p.prop === 'paper') c.pose = 'read';
    }
    this.list.push(c);
    return c;
  }
  /** Ermittler auf die Strasse stellen; gefuehrt wird er von bureau.ts. */
  agent(p: Persona, at: P3): Civilian {
    const k = this.L.nav.nearest(at.x, at.y + 0.2, at.z, 2),
      N = this.L.nav,
      keep = this.cast;
    this.cast = null;
    const c = this.spawn(Math.max(0, k));
    this.cast = keep;
    const q = k >= 0 ? { x: N.x[k], y: N.y[k], z: N.z[k] } : at;
    return Object.assign(c, {
      ...q,
      persona: p,
      kind: p.kind,
      tint: p.tint,
      size: p.size,
      pace: p.pace,
      role: 'agent' as const,
      ctl: true,
      bag: false,
      act: 'none' as const,
      pose: 'stand' as const,
      walked: 0,
      trait: 'quiet' as const,
    });
  }
  /** Macht einem wartenden Fahrzeug Platz: quer zur Fahrtrichtung, auf die naehere Seite. */
  aside(c: Civilian, v: { x: number; z: number; h: number }): void {
    if (c.path.length > c.i) return;
    const s = Math.sin(v.h),
      k = Math.cos(v.h),
      side = (c.x - v.x) * s + (c.z - v.z) * k >= 0 ? 1 : -1,
      N = this.L.nav;
    for (const d of [3.4, -3.4, 4.6, -4.6]) {
      const n = N.nearest(c.x + s * side * d, c.y, c.z + k * side * d, 1.2);
      if (n >= 0 && this.route(c, n, 3000)) return;
    }
  }
  /** Jemand in seiner Wohnung. */
  tenant(kind: CivKind, at: P3, key: number): Civilian {
    const c = this.stranger(kind, at);
    // Dieselbe Person sieht bei jedem Besuch gleich aus
    return Object.assign(c, { role: 'tenant' as const, ctl: true, tint: ((key * 37) % 97) / 97, size: kind === 'woman' ? 0.93 : 0.99 });
  }
  /** Eine Gestalt, die verschwindet, sobald man sie nicht mehr ansieht. */
  shade(kind: CivKind, at: P3): Civilian {
    return Object.assign(this.stranger(kind, at), { role: 'shade' as const, ctl: true, tint: 0.02 });
  }
  /** Jemand, der nicht zur Besetzung der Nacht gehoert */
  private stranger(kind: CivKind, at: P3): Civilian {
    const keep = this.cast;
    this.cast = null;
    const c = this.actor(kind, at);
    this.cast = keep;
    return c;
  }
  remove(c: Civilian): void {
    this.list = this.list.filter((q) => q !== c);
  }
  /** Weg zu einem Punkt, ohne geschlossene Tueren; false, wenn es keinen gibt. */
  send(c: Civilian, to: P3, doors = false): boolean {
    const N = this.L.nav,
      k = N.nearest(to.x, to.y, to.z, 2.2);
    return k >= 0 && this.route(c, k, 30000, doors);
  }
  /** Einen Schritt auf dem gesetzten Weg gehen; true = angekommen. */
  lead(c: Civilian, dt: number, pace: number): boolean {
    const w = c.path[c.i];
    if (!w) {
      c.speed = damp(c.speed, 0, 7, dt);
      return true;
    }
    const d = (w as { door?: number }).door ?? -1;
    if (d >= 0) this.gate?.open(d);
    this.walk(c, w, pace, dt);
    return c.i >= c.path.length;
  }
  /** Naechster Schritt zum Wegpunkt `w`: drehen, beschleunigen, an Waenden entlang. */
  walk(c: Civilian, w: P3, pace: number, dt: number): void {
    const col = this.L.b.col,
      dx = w.x - c.x,
      dz = w.z - c.z,
      d = Math.hypot(dx, dz);
    if (d < 0.35) {
      c.i++;
      return;
    }
    const a = Math.atan2(dx, dz),
      turn = angDiff(c.yaw, a);
    c.yaw += turn * (1 - Math.exp(-4 * dt));
    c.lean = damp(c.lean, clamp(turn, -0.9, 0.9), 3, dt);
    c.speed = damp(c.speed, pace * (Math.abs(turn) > 1 ? 0.3 : 1), 4, dt);
    const s = Math.min(c.speed * dt, d),
      q = col.resolve(c.x + (dx / d) * s, c.z + (dz / d) * s, 0.26, c.y),
      g = col.ground(q.x, q.z, c.y);
    if (Math.abs(g.y - c.y) < 0.55) {
      c.walked += Math.hypot(q.x - c.x, q.z - c.z);
      c.x = q.x;
      c.z = q.z;
      c.y = g.y;
    } else c.i = c.path.length;
  }
  /**
   * Buswechsel: mehrere Pendler steigen aus und gehen quer ueber den Platz, jeder mit eigenem Tempo und Versatz.
   * Liefert false, wenn der Weg gerade nicht passt.
   */
  shift(from: Pt2, to: Pt2, n: number): boolean {
    const N = this.L.nav,
      b = this.L.b;
    let ok = 0;
    for (let i = 0; i < n; i++) {
      const off = (q: Pt2, k: number): number =>
          N.nearest(q[0] + (this.r() - 0.5) * k, b.baseH(q[0], q[1]) + 0.2, q[1] + (this.r() - 0.5) * k, 3),
        a = off(from, 3.4),
        z = off(to, 3);
      if (a < 0 || z < 0) continue;
      // In Nowosibirsk geht manchmal einer mit, der nicht zur Schicht gehoert
      const c = this.spawn(a, this.mole && i === 2 ? (p) => p.duty === 'covert' : undefined);
      c.role = 'crowd';
      c.pace = 1.25 + this.r() * 0.35;
      c.delay = i * 0.55 + this.r() * 0.5;
      if (!this.route(c, z)) {
        this.list.pop();
        continue;
      }
      ok++;
    }
    return ok >= 3;
  }
  /** Der Bus ist da: wer in der Naehe gewartet hat, steigt ein und ist fort. Die Haltestelle bleibt leer zurueck. */
  board(x: number, z: number, max: number): number {
    const N = this.L.nav,
      k = N.nearest(x, this.L.b.baseH(x, z) + 0.2, z, 3);
    let n = 0;
    if (k < 0) return 0;
    for (const c of this.list) {
      if (c.role !== 'resident' || c.act !== 'none' || c.flee || c.leaving || Math.hypot(c.x - x, c.z - z) > max) continue;
      if (!this.route(c, k)) continue;
      c.role = 'crowd';
      c.haunt = undefined;
      c.delay = 0.6 + n * 0.8;
      n++;
    }
    return n;
  }
  /** Jemand fuer eine Vorfuehrung; bewegt wird er von demo.ts. */
  actor(kind: CivKind, at: P3): Civilian {
    const k = this.L.nav.nearest(at.x, at.y, at.z, 2),
      c = this.spawn(k);
    Object.assign(c, { kind, role: 'actor', trait: 'quiet', walked: 0, bag: false, x: at.x, y: at.y, z: at.z });
    return c;
  }
  /** Die Vorfuehrung ist zu Ende: er geht seiner Wege. */
  dismiss(c: Civilian, p: P3): void {
    Object.assign(c, { role: 'resident', gesture: undefined, path: [], i: 0, pose: 'stand', t: 2 });
    if (this.list.includes(c)) this.goHome(c, p);
  }
  /**
   * Jemand kommt des Weges: ausser Sicht, mit einem wirklichen Fussweg von hoechstens `max` Metern bis zum Spieler. Er gehoert zur
   * Besetzung der Nacht und bleibt danach als Bewohner auf der Strasse.
   */
  visitor(p: P3 & { eye: number }, E: Militia, seen: (x: number, y: number, z: number) => boolean, max = 44, tries = 1): Civilian | null {
    const N = this.L.nav;
    for (let i = 0; i < tries; i++) {
      const k = this.node(
        p,
        12,
        30,
        (n) => !seen(N.x[n], N.y[n] + 1.2, N.z[n]) && Math.abs(N.y[n] - p.y) < 8 && (!E.visible || E.dist({ x: N.x[n], z: N.z[n] }) > 14),
      );
      if (k < 0) return null;
      const w = N.path(N.x[k], N.y[k], N.z[k], p.x, p.y, p.z, 16000);
      if (!w || w.some((q) => q.door >= 0 && !this.gate?.ok(q.door))) continue;
      let l = 0;
      for (let j = 1; j < w.length; j++) l += Math.hypot(w[j].x - w[j - 1].x, w[j].z - w[j - 1].z);
      if (l > max) continue;
      return this.spawn(k, (q) => q.asked.length < 2);
    }
    return null;
  }
  /** Jemand fuer eine Alltagsszene: gehoert zur Besetzung der Nacht und bleibt danach auf der Strasse. */
  hire(kind: CivKind, at: P3): Civilian | null {
    const N = this.L.nav,
      k = N.nearest(at.x, at.y + 0.2, at.z, 1.6);
    if (k < 0) return null;
    // Ein Teil der Besetzung bleibt frei fuer die, die den Spieler ansprechen; der Rest der Szene sind Namenlose
    const keep = this.cast,
      few = !!keep && keep.spare < 7;
    if (few) this.cast = null;
    const c = this.spawn(k, (p) => p.kind === kind);
    this.cast = keep;
    return Object.assign(c, { kind, ctl: true, pose: 'stand' as const, act: 'none' as const, bag: false, walked: 0 });
  }
  /** Jemand steht schon da, wenn der Spieler um die Ecke kommt (folk.ts prueft Sicht und Abstand). */
  bystander(k: number): Civilian {
    return this.spawn(k);
  }
  /** Ein eiliger Passant taucht ausser Sicht auf und laeuft auf den Spieler zu. */
  hurry(p: P3 & { yaw: number; eye: number }, E: Militia): Civilian | null {
    const N = this.L.nav,
      col = this.L.b.col,
      k = this.node(
        p,
        17,
        30,
        (n) =>
          !col.los(p.x, p.eye, p.z, N.x[n], N.y[n] + 1.5, N.z[n]) &&
          Math.abs(N.y[n] - p.y) < 3 &&
          (!E.visible || E.dist({ x: N.x[n], z: N.z[n] }) > 22),
      );
    if (k < 0) return null;
    const way = N.path(N.x[k], N.y[k], N.z[k], p.x, p.y, p.z, 9000);
    if (!way || way.length < 2 || way.some((q) => q.door >= 0)) return null;
    let l = 0;
    for (let i = 1; i < way.length; i++) l += Math.hypot(way[i].x - way[i - 1].x, way[i].z - way[i - 1].z);
    if (l > 46) return null;
    const c = this.spawn(k);
    c.kind = this.r() < 0.5 ? 'man' : 'miner';
    c.role = 'commuter';
    c.trait = 'quiet';
    c.bag = this.r() < 0.4;
    c.path = way;
    c.i = 1;
    c.pose = 'walk';
    c.yaw = Math.atan2(way[1].x - c.x, way[1].z - c.z);
    return c;
  }
  /** Wer steht nah genug, um von sich aus etwas zu fragen? */
  nearby(p: P3, max: number): Civilian | null {
    return (
      this.list.find(
        (c) =>
          c.role === 'resident' && c.act === 'none' && !c.flee && !c.leaving && c.speed < 0.4 && Math.hypot(c.x - p.x, c.z - p.z) < max,
      ) ?? null
    );
  }
  start(c: Civilian, a: CivAct): void {
    c.act = a;
    c.actT = 0;
  }
  /**
   * Hat jemand das Abreissen wirklich gesehen? Freie Sichtlinie, zugewandt und nah genug. Nur eine Person reagiert,
   * und zwar so, wie es fuer sie schon vorher feststand.
   */
  witness(p: P3 & { eye: number; vx: number; vz: number }, blind: (c: Civilian) => boolean = () => false): Civilian | null {
    const col = this.L.b.col,
      W = this.list
        .filter((c) => !c.flee && !c.leaving && c.act === 'none' && c.role !== 'commuter' && c.role !== 'actor')
        .map((c) => ({ c, d: Math.hypot(c.x - p.x, c.z - p.z) }))
        .filter(
          ({ c, d }) =>
            d < 22 &&
            Math.abs(c.y - p.y) < 5 &&
            Math.cos(angDiff(c.yaw + c.head, Math.atan2(p.x - c.x, p.z - c.z))) > -0.1 &&
            !blind(c) &&
            col.los(c.x, c.y + 1.55, c.z, p.x, p.eye - 0.3, p.z),
        )
        .sort((a, b) => a.d - b.d);
    if (!W.length) return null;
    const c = W[0].c;
    this.seen.set(c.id, { x: p.x, y: p.y, z: p.z, dx: p.vx, dz: p.vz });
    this.start(c, 'notice');
    return c;
  }
  /** Sirene: wer sie hoert, bleibt stehen und dreht den Kopf. */
  siren(x: number, z: number): void {
    for (const c of this.list)
      if (!c.flee && this.r() < 0.8) {
        c.freeze = 2.5 + this.r() * 3;
        c.head = clamp(angDiff(c.yaw, Math.atan2(x - c.x, z - c.z)), -1.1, 1.1);
      }
  }
  /** Eine entfernte Person bleibt mitten in der Bewegung stehen und sieht den Spieler an. */
  stare(p: P3): Civilian | null {
    const c = this.list.find((q) => !q.flee && Math.hypot(q.x - p.x, q.z - p.z) > 8 && Math.hypot(q.x - p.x, q.z - p.z) < 26);
    if (!c) return null;
    c.freeze = 5;
    c.yaw = Math.atan2(p.x - c.x, p.z - c.z);
    c.head = 0;
    return c;
  }
  update(dt: number, stage: number, p: { x: number; y: number; z: number; eye: number; yaw: number }, E: Militia): void {
    const col = this.L.b.col,
      N = this.L.nav,
      seen = (x: number, y: number, z: number): boolean => {
        const d = Math.hypot(x - p.x, z - p.z),
          f = (-(x - p.x) * Math.sin(p.yaw) - (z - p.z) * Math.cos(p.yaw)) / Math.max(d, 0.01);
        return d < 70 && f > 0.25 && col.los(p.x, p.eye, p.z, x, y + 1.5, z);
      };
    const want = this.target(stage),
      stay = this.list.filter((c) => !c.leaving && !c.ctl && c.role === 'resident');
    if (!this.started) {
      this.started = true;
      const H = this.haunts.filter((h) => Math.hypot(h.x - p.x, h.z - p.z) < 60);
      for (let i = 0; i < want; i++) {
        // Zwei stehen von Anfang an dort, wo sie etwas zu tun haben
        const h = i < 2 ? H[i] : undefined,
          g = h ? N.nearest(h.x, h.y ?? this.L.b.baseH(h.x, h.z) + 0.2, h.z, 2) : -1,
          k = g >= 0 ? g : this.node(p, 9, 34);
        if (k < 0) continue;
        const c = this.spawn(k);
        if (h && g >= 0) Object.assign(c, { haunt: h, yaw: h.yaw, pose: h.pose, t: 25 + this.r() * 20 });
      }
    }
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = 2.5;
      if (stay.length > want) {
        const c = stay.sort((a, b) => Math.hypot(b.x - p.x, b.z - p.z) - Math.hypot(a.x - p.x, a.z - p.z))[0];
        this.goHome(c, p);
      } else if (this.list.filter((c) => c.role === 'resident').length < want) {
        // Oft lebt jemand dort, wo noch ein Plakat haengt: so gibt es manchmal wirklich einen Zeugen
        const near = this.places.length && this.r() < 0.6 ? this.places[Math.floor(this.r() * this.places.length)] : null,
          ok = (n: number): boolean =>
            !seen(N.x[n], N.y[n], N.z[n]) &&
            Math.hypot(N.x[n] - p.x, N.z[n] - p.z) > 14 &&
            (!E.visible || E.dist({ x: N.x[n], z: N.z[n] }) > 12);
        let k = near ? this.node(near, 5, 15, ok) : -1;
        if (k < 0) k = this.node(p, 20, 46, ok);
        if (k >= 0) this.spawn(k);
      }
      // Weit zurueckgelassene Bewohner ruecken unbemerkt nach
      for (const c of this.list)
        if (c.role === 'resident' && !c.ctl && Math.hypot(c.x - p.x, c.z - p.z) > 62 && !seen(c.x, c.y, c.z)) c.t = -999;
      this.list = this.list.filter((c) => c.t !== -999);
    }
    this.lookT -= dt;
    if (this.lookT <= 0) {
      this.lookT = 1.2;
      if (this.onlookers > 0 && stage < 8 && this.onlooker(p, E, seen)) this.onlookers--;
      else if (this.spots.length && stage < 8) this.onlooker(p, E, seen, this.spots, 4.5, 11);
    }
    const hunt = E.visible && (E.state === 'CHASE' || E.state === 'ALERT');
    for (const c of this.list) {
      if (c.role === 'actor' || c.ctl) continue;
      if (c.act === 'chat' && !c.flee && !(hunt && E.dist(c) < 20 && !c.brave)) {
        this.perform(c, dt, p);
        continue;
      }
      if (c.act === 'chat') Object.assign(c, { act: 'none', gesture: undefined, at: null });
      const dp = Math.hypot(c.x - p.x, c.z - p.z),
        de = E.visible ? E.dist(c) : 99;
      const st = hunt && !c.flee && (de < 20 || (dp < 18 && this.stance)) ? (this.stance?.(c) ?? 'afraid') : null;
      if (st && st !== 'afraid') {
        // Die meisten laufen nicht weg: Sie bleiben stehen, drehen sich um und sehen zu
        c.speed = damp(c.speed, 0, 7, dt);
        c.path = [];
        c.i = 0;
        c.act = c.act === 'point' ? 'point' : 'none';
        c.pose = 'watch';
        const a = angDiff(c.yaw, Math.atan2(p.x - c.x, p.z - c.z));
        c.yaw += a * (1 - Math.exp(-3.5 * dt));
        c.head = damp(c.head, clamp(a, -1.1, 1.1), 7, dt);
        c.t = 2;
        if (de < 1.1) {
          // Dem Beamten im Lauf macht er mit einem Schritt Platz
          const q = col.resolve(
            c.x + ((c.x - E.x) / Math.max(de, 0.1)) * 2.2 * dt,
            c.z + ((c.z - E.z) / Math.max(de, 0.1)) * 2.2 * dt,
            0.24,
            c.y,
          );
          c.x = q.x;
          c.z = q.z;
        }
        if (c.act === 'point') c.actT += dt;
        if (c.act === 'point' && c.actT > 2.4) c.act = 'none';
        continue;
      }
      if (st && de < 20) {
        c.flee = c.leaving = true;
        c.freeze = 0.25 + this.r() * 0.4;
        c.path = [];
      } else if (E.visible && de < 6 && !c.flee && c.pose !== 'walk') {
        // Der Miliz weicht man aus
        const k = this.node(c, 6, 14, (n) => E.dist({ x: N.x[n], z: N.z[n] }) > de + 4);
        if (k >= 0) this.route(c, k);
      }
      if (c.delay > 0) {
        c.delay -= dt;
        continue;
      }
      if (c.freeze > 0) {
        c.freeze -= dt;
        c.speed = damp(c.speed, 0, 9, dt);
        continue;
      }
      if (c.act !== 'none' && !c.flee && this.perform(c, dt, p)) continue;
      if (c.act !== 'none' && c.flee) c.act = 'none';
      if (c.flee && c.i >= c.path.length) {
        const k = this.node(c, 14, 34, (n) => Math.hypot(N.x[n] - E.x, N.z[n] - E.z) > de + 6);
        if (k < 0 || !this.route(c, k)) c.t = 0;
      }
      const w = c.path[c.i];
      if (w) {
        this.walk(c, w, c.flee ? 3.5 : c.role === 'commuter' && !c.leaving ? 3.25 : c.pace, dt);
        if (c.i >= c.path.length && Math.hypot(w.x - c.x, w.z - c.z) < 0.35) {
          c.t = 6 + this.r() * 16;
          c.pose =
            c.persona?.prop === 'paper' && this.r() < 0.6
              ? 'read'
              : (['stand', 'smoke', 'watch', 'wait'] as const)[Math.floor(this.r() * 4)];
          // Eingestiegen: am Bus endet der Weg
          if (c.role === 'crowd') c.t = -999;
          else if (c.haunt) {
            c.yaw = c.haunt.yaw;
            c.pose = c.haunt.pose;
            c.t = 18 + this.r() * 22;
          }
        }
      } else {
        c.speed = damp(c.speed, 0, 7, dt);
        c.t -= dt;
        if (c.t <= 0 && !c.leaving) {
          // Manche haben ein Ziel: Haltestelle, Hauseingang, Werkstor
          const H = this.haunts.filter((h) => !this.list.some((q) => q !== c && q.haunt === h) && Math.hypot(h.x - c.x, h.z - c.z) < 60),
            h = H.length && this.r() < 0.55 ? H[Math.floor(this.r() * H.length)] : null,
            g = h ? N.nearest(h.x, h.y ?? this.L.b.baseH(h.x, h.z) + 0.2, h.z, 2) : -1;
          c.haunt = g >= 0 ? h : null;
          const k = g >= 0 ? g : this.node(c, 7, 24);
          if (k < 0 || !this.route(c, k)) c.t = 3;
        }
      }
      // Kurzer Blick zum Spieler, dann wieder weg
      c.glance -= dt;
      const look = angDiff(c.yaw, Math.atan2(p.x - c.x, p.z - c.z));
      c.head = damp(c.head, !c.flee && dp < 13 && c.glance < 2.2 && Math.abs(look) < 1.6 ? clamp(look, -1.1, 1.1) : 0, 4, dt);
      if (c.glance <= 0) c.glance = 7 + this.r() * 12;
      // Platz machen: der Bewohner tritt zur Seite, nie der Spieler
      if (dp < 0.62 && Math.abs(c.y - p.y) < 1.2) {
        const q = col.resolve(p.x + ((c.x - p.x) / Math.max(dp, 0.01)) * 0.64, p.z + ((c.z - p.z) / Math.max(dp, 0.01)) * 0.64, 0.24, c.y);
        c.x = q.x;
        c.z = q.z;
      }
    }
    this.apart(dt, E);
    this.list = this.list.filter((c) => c.t !== -999 || c.role !== 'crowd');
    // Verabschiedete verschwinden erst ausser Sicht
    const gone = this.list.filter(
      (c) => c.leaving && !c.ctl && (c.i >= c.path.length || c.flee) && !seen(c.x, c.y, c.z) && Math.hypot(c.x - p.x, c.z - p.z) > 9,
    );
    if (gone.length) {
      gone.forEach((c) => this.onLeave(c));
      this.list = this.list.filter((c) => !gone.includes(c));
    }
    this.cast?.sync(this.list);
  }
  /** Niemand steht in einem anderen: Wer sich zu nahe kommt, rueckt sichtbar zur Seite, mit Kollision und in Schrittgeschwindigkeit. */
  private apart(dt: number, E: Militia): void {
    const L = this.list,
      col = this.L.b.col,
      shift = (c: Civilian, nx: number, nz: number, k: number): void => {
        if (c.pose === 'sit' || c.act === 'hold' || c.act === 'down' || c.act === 'rise' || c.role === 'actor') return;
        const q = col.resolve(c.x + nx * k, c.z + nz * k, 0.24, c.y);
        c.x = q.x;
        c.z = q.z;
      };
    for (let i = 0; i < L.length; i++) {
      const a = L[i];
      if (E.visible && !E.closed && a.role !== 'shade') {
        const dx = a.x - E.x,
          dz = a.z - E.z,
          d = Math.hypot(dx, dz);
        if (d < 0.6 && Math.abs(a.y - E.y) < 1.2) shift(a, dx / Math.max(d, 0.05), dz / Math.max(d, 0.05), Math.min(0.6 - d, 2.2 * dt));
      }
      for (let j = i + 1; j < L.length; j++) {
        const b = L[j],
          dx = a.x - b.x,
          dz = a.z - b.z;
        if (Math.abs(dx) > 0.56 || Math.abs(dz) > 0.56 || Math.abs(a.y - b.y) > 1.2) continue;
        const d = Math.hypot(dx, dz);
        if (d >= 0.56) continue;
        // Genau aufeinander: eine feste, je Paar andere Richtung
        const nx = d > 0.03 ? dx / d : Math.sin(a.id * 2.4),
          nz = d > 0.03 ? dz / d : Math.cos(a.id * 2.4),
          k = Math.min((0.56 - d) / 2, 1.1 * dt);
        shift(a, nx, nz, k);
        shift(b, -nx, -nz, k);
      }
    }
  }
  /** Handlungen mit Ablauf. Liefert true, solange die Person dafuer stehen bleibt. */
  private perform(c: Civilian, dt: number, p: { x: number; y: number; z: number }): boolean {
    c.actT += dt;
    const S = this.seen.get(c.id),
      at = c.act === 'notice' || c.act === 'point' ? (S ?? p) : p,
      to = Math.atan2(at.x - c.x, at.z - c.z),
      stop = (): void => {
        c.speed = damp(c.speed, 0, 8, dt);
        c.lean = damp(c.lean, 0, 4, dt);
      },
      // Erst der Kopf, dann der Koerper
      face = (k: number): void => {
        const a = angDiff(c.yaw, to);
        c.head = damp(c.head, clamp(a, -1.1, 1.1), 9, dt);
        c.yaw += a * (1 - Math.exp(-k * dt));
      };
    if (c.act === 'notice') {
      stop();
      face(c.actT < 0.45 ? 0.6 : 5);
      if (c.actT > 0.95) {
        if (c.trait === 'report') {
          this.start(c, 'point');
          this.onSay(c, this.r() < 0.5 ? 'ZEUGE_01' : 'ZEUGE_02', S);
        } else if (c.trait === 'warn') {
          this.start(c, 'warn');
          this.onSay(c, c.kind === 'woman' || c.kind === 'clerk' ? 'WARNUNG_01' : 'WARNUNG_02');
        } else this.start(c, 'away');
      }
      return true;
    }
    if (c.act === 'chat') {
      stop();
      // Beim Zeigen wendet er sich der Sache zu, der Kopf bleibt beim Spieler
      if (c.at && c.gesture === 'point') {
        c.yaw += angDiff(c.yaw, Math.atan2(c.at.x - c.x, c.at.z - c.z)) * (1 - Math.exp(-5 * dt));
        c.head = damp(c.head, clamp(angDiff(c.yaw, to), -1.1, 1.1), 6, dt);
      } else face(5);
      return true;
    }
    if (c.act === 'point' || c.act === 'warn' || c.act === 'ask') {
      stop();
      face(4);
      if ((c.act === 'point' && c.actT > 3.4) || (c.act === 'warn' && c.actT > 2.6)) {
        c.act = 'none';
        c.t = 0.6;
        this.seen.delete(c.id);
      }
      return true;
    }
    if (c.act === 'away') {
      // Er hat es gesehen und will es nicht gesehen haben
      if (c.actT < dt * 1.5) {
        const k = this.node(
          c,
          9,
          26,
          (n) => Math.hypot(this.L.nav.x[n] - p.x, this.L.nav.z[n] - p.z) > Math.hypot(c.x - p.x, c.z - p.z) + 4,
        );
        if (k >= 0) this.route(c, k);
        this.seen.delete(c.id);
      }
      if (c.actT > 5 || c.i >= c.path.length) c.act = 'none';
      return false;
    }
    if (c.act === 'bye') {
      if (c.actT < dt * 1.5) this.goHome(c, { ...p });
      if (c.actT > 1) c.act = 'none';
      return false;
    }
    return false;
  }
  goHome(c: Civilian, p: P3): void {
    c.leaving = true;
    const N = this.L.nav,
      col = this.L.b.col,
      k = this.node(c, 6, 26, (n) => !col.los(p.x, p.y + 1.6, p.z, N.x[n], N.y[n] + 1.4, N.z[n]));
    if (k >= 0) this.route(c, k);
  }
}
