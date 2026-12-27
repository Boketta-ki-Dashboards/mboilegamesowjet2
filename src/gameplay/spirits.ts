import { angDiff, clamp, damp, rng, type Rng } from '../engine/math';
import type { Eye } from '../enemies/phantom';
import type { Civilian, CivKind } from './civilians';
import type { GameSession } from './session';

/** Geister 3.0 (0.16): Haeufigkeit, Varianten und Folgen an einer Stelle. */
export const GHOST = {
  /** Erste leise Erscheinung nach so vielen Sekunden */ first: [25, 48] as [number, number],
  /** Mindestens so lange Ruhe nach einer Begegnung */ breath: 13,
  /** Von Beginn zu Beginn der wahrnehmbaren Begegnungen: frueh, spaet, Zusatznacht */ gap: {
    early: [28, 48] as [number, number],
    late: [24, 41] as [number, number],
    extra: [15, 29] as [number, number],
  },
  /** Anteil der Pause auf der Flucht */ finale: 0.6,
  /** Ab diesem Fortschritt darf er wirklich zugreifen */ serious: 2,
  /** ... und spaetestens nach so vielen Sekunden muss es eine ernste gegeben haben, sobald er darf */ insist: 60,
  /** Abstand zwischen zwei vollen Angriffen */ full: 45,
  /** Nach einer ungesehenen Erscheinung sofort weiter suchen */ retry: [2, 5] as [number, number],
};
/** Schockzustand nach einem vollen Angriff, in Sekunden */
export const SHOCK = {
  /** Lampe: genau so lange tot */ torch: 2,
  /** Kein Sprint; Gehen bleibt moeglich */ sprint: 2,
  /** Eingeschraenkte Sicht, laesst danach schrittweise nach */ view: 2.8,
  /** Atem und Herzschlag */ breath: 5,
  /** So lange greift die Miliz nach dem Schreck nicht zu: der Schock selbst und ein Atemzug */ grace: 3.4,
};
export const CLOSET_GHOST = {
  /** Anteil besetzter Schraenke je Durchlauf */ share: [0.08, 0.12] as [number, number],
  /** Hoechstens so viele Begegnungen je Durchlauf */ most: 2,
  /** Abstand zwischen zweien */ apart: 120,
  /** Anteil, der sich vorher verraet */ omen: 0.6,
  /** Ist die Miliz naeher als so viele Sekunden, bleibt er still: kein Tod ohne Wahl */ eta: 4.5,
  /** Ablauf: Tuer auf, Dunkel, Gestalt, Ansturm */ open: 0.4,
  loom: 0.75,
  hit: 0.95,
  /** So weit weicht der Spieler zurueck */ back: 0.9,
};
/**
 * A Beobachter, B Bewohner am Fenster, C Schrankgeist, D Verfolger, E Passant, F Treppengeist, G Plakatgeist, H Doppelgaenger,
 * I Zugfahrgast, J Hausbewohner. G liegt in turnplan.ts und meldet sich hier nur an.
 */
export const KINDS = ['observer', 'resident', 'closet', 'pursuer', 'passer', 'stairs', 'poster', 'double', 'rider', 'dweller'] as const;
export type SpiritKind = (typeof KINDS)[number];
export interface SpiritEvent {
  k: SpiritKind;
  e: 'show' | 'step' | 'ear' | 'stop' | 'gone' | 'omen' | 'open' | 'loom' | 'wave';
  x: number;
  y: number;
  z: number;
  ref: number;
}
interface P3 {
  x: number;
  y: number;
  z: number;
}
interface Act {
  k: Exclude<SpiritKind, 'observer' | 'closet' | 'poster' | 'stairs'>;
  t: number;
  /** Sekunden im Bild oder zu hoeren */ seen: number;
  /** Sekunden seit dem letzten Blick */ away: number;
  c: Civilian | null;
  at: P3;
  ref: number;
  st: number;
  n: number;
  /** Greift er am Ende wirklich an? Steht vorher fest */ bite: boolean;
}
export interface SpiritLog {
  t: number;
  k: SpiritKind;
  /** wirklich zu sehen oder zu hoeren gewesen */ seen: boolean;
  /** voller Angriff */ hit: boolean;
}

export class Spirits {
  /** Nur wahrgenommene Erscheinungen zaehlen als Begegnung */ readonly log: SpiritLog[] = [];
  act: Act | null = null;
  /** Besetzte Schraenke: Nummer -> verraet sich vorher */ readonly haunted = new Map<number, boolean>();
  /** Laufender Schrankschreck */ closet: { id: number; t: number; loomed: boolean } | null = null;
  readonly closets: { id: number; t: number }[] = [];
  private r: Rng;
  private last: SpiritKind[] = [];
  private lastClosed = -1e9;
  private omenT = 4;
  private readonly known = new Set<number>();
  private home = 0;
  /** So viele Erscheinungen blieben zuletzt ungesehen */ private blank = 0;
  /** Sekunden, seit denen eine ernste Begegnung erlaubt, aber noch keine da war */ private owed = 0;
  constructor(
    private s: GameSession,
    seed: number,
  ) {
    this.r = rng(seed ^ 0x3d97);
    if (s.o.quiet) return;
    // Welche Schraenke in dieser Nacht besetzt sind, steht vor dem ersten Schritt fest
    const b = s.level.b,
      L = b.lockers.filter((l) => Math.hypot(l.x - b.spawn.x, l.z - b.spawn.z) > 14 && s.enemy.plan?.ref !== l.id),
      [lo, hi] = CLOSET_GHOST.share,
      n = clamp(Math.round(L.length * (lo + this.r() * (hi - lo))), L.length > 5 ? 1 : 0, 4);
    for (let i = 0; i < n * 8 && this.haunted.size < n; i++) {
      const l = L[Math.floor(this.r() * L.length)];
      if ([...this.haunted.keys()].some((k) => Math.hypot(b.lockers[k].x - l.x, b.lockers[k].z - l.z) < 12)) continue;
      this.haunted.set(l.id, this.r() < CLOSET_GHOST.omen);
    }
  }
  private emit(k: SpiritKind, e: SpiritEvent['e'], q: P3, ref = -1): void {
    this.s.bus.emit('spirit', { k, e, x: q.x, y: q.y, z: q.z, ref });
  }
  get serious(): boolean {
    return this.s.stage >= GHOST.serious;
  }
  get active(): boolean {
    return !!this.act || !!this.closet;
  }
  /** Eine Begegnung ist vorueber. */
  done(k: SpiritKind, seen: boolean, hit = false): void {
    this.log.push({ t: this.s.time, k, seen, hit });
    if (seen) this.last = [k, ...this.last].slice(0, 3);
    this.blank = seen ? 0 : this.blank + 1;
    if (hit) this.owed = 0;
  }
  /** Die Regie will jetzt eine Erscheinung. Findet die erste Wahl keinen Platz, kommt die naechste an die Reihe. */
  summon(eye: Eye): boolean {
    const s = this.s,
      inside = eye.zone > 0,
      late = s.exitOpen,
      hunted = s.foes.some((E) => E.dangerous),
      W: [SpiritKind, number][] = inside
        ? [
            ['stairs', 3.4],
            ['pursuer', 2],
            ['observer', this.serious ? 1.6 : 0],
          ]
        : [
            ['observer', this.serious ? (this.owed > GHOST.insist ? 9 : 3.2) : 0],
            ['resident', late ? 1 : 2.4],
            ['pursuer', 2.4],
            ['passer', late ? 0.6 : 2.6],
            ['double', late ? 0 : 1.5],
            ['rider', s.level.b.riders.length ? 3 : 0],
          ],
      L = W.filter(([, w]) => w > 0).map(([k, w]) => ({ k, w: w * (this.last[0] === k ? 0.12 : this.last.includes(k) ? 0.5 : 1) }));
    if (hunted) return false;
    // Zweimal vergeblich: jetzt eine, die man auf jeden Fall bemerkt
    if (this.blank >= 2 && this.begin('pursuer', eye)) return true;
    while (L.length) {
      let u = this.r() * L.reduce((a, q) => a + q.w, 0),
        i = L.findIndex((q) => (u -= q.w) <= 0);
      if (i < 0) i = L.length - 1;
      const { k } = L.splice(i, 1)[0];
      if (this.begin(k, eye)) return true;
    }
    return false;
  }
  /** Beginnt genau diese Erscheinung; false, wenn hier kein Platz fuer sie ist. */
  begin(k: SpiritKind, eye: Eye): boolean {
    const s = this.s;
    if (this.act) return false;
    if (k === 'observer') return s.ghost.appear(eye);
    if (k === 'stairs') return this.landing(eye);
    const start = (at: P3, c: Civilian | null = null, ref = -1, bite = false): boolean => {
      this.act = { k: k as Act['k'], t: 0, seen: 0, away: 0, c, at, ref, st: 0, n: 0, bite };
      this.emit(k, 'show', at, ref);
      return true;
    };
    if (k === 'pursuer') {
      const at = this.behind(eye, 6);
      return !!at && start(at, null, -1, this.serious && this.r() < 0.4);
    }
    if (k === 'resident') {
      const w = s.dir.window(s.hauntHost, this.r() < 0.7, 7, 26);
      return !!w && start({ x: w.x!, y: w.y!, z: w.z! }, null, w.ref!);
    }
    if (k === 'passer' || k === 'double') {
      const at = this.place(eye, k === 'passer' ? 11 : 13, k === 'passer' ? 22 : 26);
      if (at < 0) return false;
      const N = s.level.nav,
        P = { x: N.x[at], y: N.y[at], z: N.z[at] },
        met = [...s.civ.list].filter((c) => c.persona && c.persona.met > 0 && Math.hypot(c.x - eye.x, c.z - eye.z) > 24).at(-1),
        kind: CivKind =
          k === 'passer'
            ? (['man', 'worker', 'woman', 'miner'] as const)[Math.floor(this.r() * 4)]
            : met && this.r() < 0.45
              ? met.kind
              : 'misha';
      // Mischa darf nicht zugleich hier stehen
      if (kind === 'misha' && !s.friend.dead && s.friend.dist(s.player) < 26) return false;
      const c = s.civ.shade(kind, P);
      if (k === 'double') {
        c.yaw = Math.atan2(eye.x - P.x, eye.z - P.z) + (this.r() < 0.5 ? 0 : Math.PI);
        if (met && kind !== 'misha') Object.assign(c, { tint: met.tint, size: met.size });
        else c.tint = 0.5;
        return start(P, c);
      }
      c.tint = this.r();
      // Er geht wie jeder andere seines Weges, schraeg am Spieler vorbei
      const to = this.place(eye, 6, 16, false);
      if (to >= 0) s.civ.send(c, { x: N.x[to], y: N.y[to], z: N.z[to] });
      return start(P, c, -1, this.serious && this.r() < 0.5);
    }
    if (k === 'rider') {
      const q = s.level.b.riders.find((v) => {
        const d = Math.hypot(v.x - eye.x, v.z - eye.z);
        return d > 5 && d < 30 && Math.abs(v.y - eye.y) < 4 && !s.inView(v.x, v.y + 0.9, v.z);
      });
      if (!q) return false;
      const c = s.civ.shade('man', q);
      Object.assign(c, { x: q.x, y: q.y, z: q.z, yaw: q.yaw, pose: 'sit' });
      return start(q, c);
    }
    if (k === 'dweller') {
      const h = s.homes.inside,
        N = s.level.nav;
      if (!h) return false;
      for (let i = 0; i < 80; i++) {
        const n = Math.floor(this.r() * N.size),
          d = Math.hypot(N.x[n] - eye.x, N.z[n] - eye.z);
        if (N.zone[n] !== h.zone || N.door[n] >= 0 || d < 3 || d > 9 || s.inView(N.x[n], N.y[n] + 1.3, N.z[n])) continue;
        const P = { x: N.x[n], y: N.y[n], z: N.z[n] },
          c = s.civ.shade(this.r() < 0.5 ? 'woman' : 'man', P);
        c.yaw = Math.atan2(eye.x - P.x, eye.z - P.z);
        return start(P, c, h.zone, this.serious && this.r() < 0.35);
      }
    }
    return false;
  }
  /** Netzknoten, der noch nicht im Bild ist, aber bald zu sehen sein wird */
  private place(eye: Eye, min: number, max: number, hidden = true): number {
    const s = this.s,
      N = s.level.nav,
      col = s.level.b.col,
      v = Math.hypot(eye.vx, eye.vz),
      hx = v > 0.6 ? eye.vx / v : -Math.sin(eye.yaw),
      hz = v > 0.6 ? eye.vz / v : -Math.cos(eye.yaw);
    let best = -1,
      bs = -1e9;
    for (let i = 0; i < 160; i++) {
      const k = Math.floor(this.r() * N.size),
        dx = N.x[k] - eye.x,
        dz = N.z[k] - eye.z,
        d = Math.hypot(dx, dz);
      if (d < min || d > max || N.zone[k] || N.door[k] >= 0 || s.level.sealed[k] || N.tight[k] > 1.05 || Math.abs(N.y[k] - eye.y) > 4)
        continue;
      const see = s.inView(N.x[k], N.y[k] + 1.3, N.z[k]);
      // Niemand entsteht vor den Augen des Spielers, auch nicht in der Ferne
      if (hidden && see) continue;
      if (s.foes.some((E) => E.visible && E.dist({ x: N.x[k], z: N.z[k] }) < 12)) continue;
      // Von ein paar Schritten weiter vorn aus frei zu sehen
      const ax = eye.x + hx * 5,
        az = eye.z + hz * 5;
      if (!col.los(ax, eye.ey, az, N.x[k], N.y[k] + 1.5, N.z[k]) && !col.los(eye.x, eye.ey, eye.z, N.x[k], N.y[k] + 1.5, N.z[k])) continue;
      const w = (dx * hx + dz * hz) / d + this.r() * 0.7;
      if (w > bs) {
        bs = w;
        best = k;
      }
    }
    return best;
  }
  private behind(eye: Eye, d: number): P3 | null {
    const s = this.s,
      col = s.level.b.col,
      sx = Math.sin(eye.yaw),
      sz = Math.cos(eye.yaw);
    for (let q = d; q >= 2; q -= 0.8)
      if (col.los(eye.x, eye.y + 1, eye.z, eye.x + sx * q, eye.y + 1, eye.z + sz * q, '', false))
        return { x: eye.x + sx * q, y: eye.y, z: eye.z + sz * q };
    return null;
  }
  /** F: Er steht auf dem Absatz darueber oder darunter. */
  private landing(eye: Eye): boolean {
    const s = this.s,
      N = s.level.nav,
      b = s.level.b,
      h = b.house(eye.zone);
    if (!h) return false;
    let best = -1,
      bs = -1e9;
    for (let i = 0; i < 400; i++) {
      const k = Math.floor(this.r() * N.size);
      if (N.zone[k] <= 0 || b.house(N.zone[k]) !== h || N.door[k] >= 0) continue;
      const d = Math.hypot(N.x[k] - eye.x, N.z[k] - eye.z),
        dy = N.y[k] - eye.y;
      if (d > 9 || Math.abs(dy) < 0.9 || Math.abs(dy) > 3.6 || !b.col.clear(N.x[k], N.z[k], 0.3, N.y[k], 2.2).ok) continue;
      if (s.inView(N.x[k], N.y[k] + 1.4, N.z[k])) continue;
      const w = (b.col.los(eye.x, eye.ey, eye.z, N.x[k], N.y[k] + 1.6, N.z[k]) ? 2 : 0) - d * 0.12 + this.r();
      if (w > bs) {
        bs = w;
        best = k;
      }
    }
    return best >= 0 && s.ghost.stand(eye, { x: N.x[best], y: N.y[best], z: N.z[best] }, this.serious);
  }
  /** Alles raeumen: Zugriff, Fahrt, Neustart */
  clear(): void {
    if (this.act?.c) this.s.civ.remove(this.act.c);
    if (this.act) this.emit(this.act.k, 'gone', this.act.at, this.act.ref);
    this.act = null;
    this.closet = null;
  }
  private finish(seen: boolean, hit = false): void {
    const A = this.act!;
    if (A.c) this.s.civ.remove(A.c);
    this.act = null;
    this.emit(A.k, 'gone', A.at, A.ref);
    this.done(A.k, seen, hit);
    if (!hit) this.s.dir.ghostDone(seen ? 'escaped' : 'missed', this.s.stage);
  }
  update(dt: number, eye: Eye): void {
    const s = this.s;
    if (this.serious && !s.danger) this.owed += dt;
    this.closing(dt);
    if (!s.o.quiet) {
      this.omens(dt);
      this.visiting(eye);
    }
    const A = this.act;
    if (!A) return;
    A.t += dt;
    if (s.foes.some((E) => E.dangerous) || s.hidden >= 0 || s.state !== 'playing' || s.ghosting) {
      this.finish(A.seen > 0.4);
      return;
    }
    if (A.k === 'pursuer') this.pursue(A, dt, eye);
    else if (A.k === 'resident') this.stare(A, dt, eye);
    else this.figure(A, dt, eye);
  }
  /** Blickt der Spieler darauf? */
  private looks(eye: Eye, q: P3, h: number, w = 0.3): boolean {
    if (eye.blind) return false;
    const a = Math.abs(angDiff(eye.yaw, Math.atan2(-(q.x - eye.x), -(q.z - eye.z))));
    return a < w && this.s.level.b.col.los(eye.x, eye.ey, eye.z, q.x, q.y + h, q.z);
  }
  /** D: Schritte im Ruecken. Wer sich schnell umdreht, sieht, wem sie gehoeren. */
  private pursue(A: Act, dt: number, eye: Eye): void {
    const s = this.s,
      p = s.player,
      d = Math.max(2.1, 6 - A.t * 0.75);
    if (A.st === 0) A.ref = eye.yaw;
    A.st += dt;
    if (A.st > (d < 3.4 ? 0.42 : 0.56)) {
      A.st = 0.0001;
      const q = this.behind({ ...eye, yaw: A.ref }, d);
      if (q) A.at = q;
      A.n++;
      A.seen += 0.4;
      this.emit('pursuer', 'step', A.at);
    }
    // Die Schritte folgen dem Weg, nicht dem Kopf: langsames Drehen nimmt sie mit
    const turned = Math.abs(angDiff(A.ref, eye.yaw));
    if (turned < 1) A.ref += angDiff(A.ref, eye.yaw) * (1 - Math.exp(-0.9 * dt));
    else if (A.n > 1) {
      const f = this.behind({ ...eye, yaw: eye.yaw + Math.PI }, 5),
        room = f ? Math.hypot(f.x - eye.x, f.z - eye.z) : 0;
      this.act = null;
      if (A.bite && room > 2.3 && s.fullAllowed && s.ghost.strike(eye, clamp(room, 2.4, 4.6))) {
        this.pending = 'pursuer';
        return;
      }
      if (room > 1.6) {
        const k = Math.min(room - 0.4, 3.4),
          q = { x: eye.x - Math.sin(eye.yaw) * k, z: eye.z - Math.cos(eye.yaw) * k };
        s.ghost.glimpse(eye, q, q, p.y, 0.42);
        s.bus.emit('scare', { k: 'ear', x: q.x, y: p.y, z: q.z });
      }
      this.emit('pursuer', 'gone', A.at);
      this.done('pursuer', true);
      s.dir.ghostDone('escaped', s.stage);
      return;
    }
    if (A.t > 7.5) {
      // Niemand dreht sich um: Zum Schluss ist es dicht am Ohr
      this.emit('pursuer', 'ear', { x: p.x + Math.sin(eye.yaw + 0.5) * 0.5, y: p.eye, z: p.z + Math.cos(eye.yaw + 0.5) * 0.5 });
      this.finish(true);
    }
  }
  /** B: Jemand hinter dem Fenster. Beim zweiten Hinsehen ist es leer und dunkel. */
  private stare(A: Act, dt: number, eye: Eye): void {
    const see = this.looks(eye, { ...A.at, y: A.at.y }, 0, 0.42);
    if (see) {
      if (A.seen > 0.5 && A.away > 0.5) {
        this.s.winOff.set(A.ref, this.s.time + 30);
        this.finish(true);
        return;
      }
      A.seen += dt;
      A.away = 0;
    } else A.away += dt;
    if (A.t > 22 || (A.seen > 4.5 && see)) this.finish(A.seen > 0.4);
  }
  /** E, H, I, J: Gestalten, die wie Menschen aussehen, bis sie es nicht mehr tun */
  private figure(A: Act, dt: number, eye: Eye): void {
    const s = this.s,
      c = A.c!,
      d = Math.hypot(c.x - eye.x, c.z - eye.z),
      seat = A.k === 'rider',
      see = d < 40 && s.inView(c.x, c.y + (seat ? 0.8 : 1.4), c.z),
      to = Math.atan2(eye.x - c.x, eye.z - c.z);
    if (A.seen < 0.1 && !see && !seat && A.k !== 'dweller' && A.away > 2.2 && A.t < 12) {
      // Der Spieler ist anders abgebogen: Er steht dann eben dort, wo er jetzt hinlaeuft, und immer noch ausser Sicht
      A.away = 0;
      const k = this.place(eye, 9, 20),
        N = s.level.nav;
      if (k >= 0) {
        Object.assign(c, { x: N.x[k], y: N.y[k], z: N.z[k], path: [], i: 0, yaw: Math.atan2(eye.x - N.x[k], eye.z - N.z[k]) });
        if (A.k === 'passer') s.civ.send(c, { x: eye.x + eye.vx * 2, y: eye.y, z: eye.z + eye.vz * 2 });
      }
    }
    A.at = { x: c.x, y: c.y, z: c.z };
    if (see) {
      A.seen += dt;
      A.away = 0;
    } else A.away += dt;
    if (A.k === 'passer' && A.st === 0) {
      // Zuerst ist er nur ein Passant
      const over = s.civ.lead(c, dt, 1.15);
      if ((see && (d < 9.5 || A.seen > 3.2)) || (over && A.t > 2 && A.seen > 0.3) || A.t > 14) {
        A.st = 1;
        A.n = 0;
        this.emit('passer', 'stop', A.at);
      }
      return;
    }
    c.speed = damp(c.speed, 0, 14, dt);
    if (A.k === 'passer' || A.k === 'dweller') {
      // Der Koerper bleibt, der Kopf dreht sich weiter, als er duerfte
      A.n += dt;
      const a = angDiff(c.yaw, to);
      c.head = damp(c.head, clamp(a, -2.7, 2.7), 1.3, dt);
      if (A.bite && see && A.n > 1.7 && d < 11 && s.fullAllowed && s.ghost.burst(eye, A.at)) {
        this.pending = A.k;
        s.civ.remove(c);
        this.act = null;
        return;
      }
    } else if (A.k === 'double') {
      c.head = damp(c.head, clamp(angDiff(c.yaw, to), -1.2, 1.2), 2, dt);
      if (see && A.seen > 1.4 && A.n === 0) {
        A.n = 1;
        c.gesture = 'nod';
        this.emit('double', 'wave', A.at);
      }
      if (d < 8) A.away += dt * 0.6;
    } else c.head = damp(c.head, see && A.seen > 1.5 ? clamp(angDiff(c.yaw, to), -1.4, 1.4) : 0, 1.1, dt);
    // Verschwunden ist er erst, wenn man wegsieht oder zu nahe kommt und blinzelt
    if (A.seen > 0.4 && A.away > 0.35) this.finish(true);
    else if (A.seen > 9 || (seat ? d < 2.4 : d < 2.6)) {
      s.blink();
      this.finish(true);
    } else if (A.t > (A.seen > 0.1 ? 24 : 13)) this.finish(A.seen > 0.4);
  }
  /** Welche Variante hat gerade den vollen Angriff ausgeloest? */ pending: SpiritKind | null = null;
  /** Der Geist hat getroffen, ist entkommen oder blieb ungesehen (session.ts) */
  phantom(e: 'hit' | 'escaped' | 'missed'): void {
    const k = this.pending ?? (this.s.ghost.place === 'stairs' ? 'stairs' : 'observer');
    this.pending = null;
    this.done(k, e !== 'missed', e === 'hit');
  }
  /** J: Zweiter Besuch in einer Wohnung, die vorhin leer war */
  private visiting(eye: Eye): void {
    const s = this.s,
      h = s.homes.inside?.zone ?? 0;
    if (h === this.home) return;
    this.home = h;
    if (!h) return;
    const again = this.known.has(h);
    this.known.add(h);
    if (again && !s.danger && !this.act && !s.homes.tenant(h) && s.arbiter.can('ghost') && this.r() < 0.55) this.begin('dweller', eye);
  }
  // ------------------------------------------------ C: der Schrankgeist
  /** Der Spieler will hinein. Liefert true, wenn schon jemand darin ist. */
  occupied(id: number): boolean {
    const s = this.s;
    if (!this.haunted.has(id) || this.closet) return false;
    if (s.foes.some((E) => E.lockerId === id) || s.time - this.lastClosed < CLOSET_GHOST.apart) return false;
    // Kommt die Miliz gleich um die Ecke, bleibt er still und der Schrank ein Versteck
    if (s.folk.eta() < CLOSET_GHOST.eta || !s.fullAllowed) return false;
    this.haunted.delete(id);
    this.lastClosed = s.time;
    this.closets.push({ id, t: s.time });
    if (this.closets.length >= CLOSET_GHOST.most) this.haunted.clear();
    this.closet = { id, t: 0, loomed: false };
    const l = s.level.b.lockers[id];
    this.emit('closet', 'open', l, id);
    return true;
  }
  private closing(dt: number): void {
    const C = this.closet,
      s = this.s;
    if (!C) return;
    const l = s.level.b.lockers[C.id],
      p = s.player;
    C.t += dt;
    p.yaw += angDiff(p.yaw, l.yaw) * (1 - Math.exp(-8 * dt));
    p.pitch = damp(p.pitch, 0.02, 6, dt);
    s.peek = { id: C.id, t: Math.max(s.peek.t, 0.3) };
    if (!C.loomed && C.t > CLOSET_GHOST.open) {
      C.loomed = true;
      this.emit('closet', 'loom', l, C.id);
      s.ghost.wait({ x: l.x - Math.sin(l.yaw) * 0.05, y: l.y, z: l.z - Math.cos(l.yaw) * 0.05, yaw: l.yaw });
    }
    if (C.t < CLOSET_GHOST.hit) return;
    this.closet = null;
    this.pending = 'closet';
    // Er weicht zurueck, soweit dort Platz ist
    const q = s.level.b.col.resolve(p.x + Math.sin(l.yaw) * CLOSET_GHOST.back, p.z + Math.cos(l.yaw) * CLOSET_GHOST.back, 0.3, p.y);
    this.recoil = { x: q.x - p.x, z: q.z - p.z, t: 0 };
    s.ghost.slam();
  }
  /** Zurueckweichen in einer Viertelsekunde */ recoil: { x: number; z: number; t: number } | null = null;
  /** Leise Vorzeichen: Fluestern, Kratzen, ein Zittern der Tuer. Nicht jeder besetzte Schrank verraet sich. */
  private omens(dt: number): void {
    this.omenT -= dt;
    if (this.omenT > 0 || !this.haunted.size) return;
    this.omenT = 1;
    const p = this.s.player;
    if (this.s.hidden >= 0 || this.s.danger) return;
    for (const [id, tells] of this.haunted) {
      const l = this.s.level.b.lockers[id],
        d = Math.hypot(l.x - p.x, l.z - p.z);
      if (!tells || d > 7 || Math.abs(l.y - p.y) > 1.6) continue;
      this.emit('closet', 'omen', { x: l.x, y: l.y + 1.2, z: l.z }, id);
      this.omenT = 5 + this.r() * 5;
      return;
    }
  }
}
