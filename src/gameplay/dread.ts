import { angDiff, clamp } from '../engine/math';
import type { Civilian, CivKind } from './civilians';
import type { HorrorDirector, HorrorEvent, HorrorHost } from './horror';
import type { GameSession } from './session';

/**
 * Dreissig dynamische Horrorereignisse (0.16) ueber die Geister hinaus. Kleine kommen in ruhigen Phasen, grosse selten. Keines
 * veraendert Wege, Aufgaben oder Funde: Tueren gehen hoechstens auf, Lichter kommen wieder, Gestalten sind nie im Weg.
 */
export const DREAD = {
  /** Pause zwischen zwei Ereignissen in Sekunden geeigneter Spielzeit */ gap: [24, 48] as [number, number],
  /** Mindestabstand zweier grosser */ big: 150,
};
export const DREADS = [
  'crowdHush',
  'blockDark',
  'oneLight',
  'curtainFace',
  'phoneSteps',
  'queueGone',
  'posterFace',
  'moved',
  'friendCall',
  'shadowWrong',
  'doubleMilitia',
  'streetSilent',
  'radioWhere',
  'platformFull',
  'manGone',
  'lampsRun',
  'doorOpens',
  'printsLead',
  'windowKnock',
  'waltz',
  'breathEar',
  'wallMan',
  'ghostTram',
  'snowStop',
  'tickStop',
  'nameCall',
  'lampFigure',
  'echoStep',
  'lockerBang',
  'countdown',
] as const;
export type DreadId = (typeof DREADS)[number];
type At = Partial<HorrorEvent> | null;
export interface DreadRule {
  id: DreadId;
  cat: 'A' | 'B' | 'C';
  min: number;
  max: number;
  w: number;
  cd: number;
  where: 'in' | 'out' | 'any';
  dur: number;
  big?: true;
  pick: (h: HorrorHost, d: HorrorDirector) => At;
}
const back = (h: HorrorHost, r: number, off = 0): At => ({
    x: h.p.x + Math.sin(h.p.yaw + off) * r,
    y: h.p.y,
    z: h.p.z + Math.cos(h.p.yaw + off) * r,
  }),
  near =
    (kind: string, max: number, min = 0) =>
    (h: HorrorHost, d: HorrorDirector): At => {
      const l = d.L.b.spots
        .map((s, i) => ({ s, i, d: Math.hypot(s.x - h.p.x, s.z - h.p.z) }))
        .filter((q) => q.s.kind === kind && q.d <= max && q.d >= min);
      if (!l.length) return null;
      const q = l[Math.floor(d.r() * l.length)];
      return { x: q.s.x, y: q.s.y, z: q.s.z, ref: q.i };
    },
  /** Freier Standplatz auf der Strasse, der gerade nicht im Bild ist oder weit genug weg liegt */
  node = (h: HorrorHost, d: HorrorDirector, min: number, max: number, ahead: number, wall = false, seen: boolean | null = false): At => {
    const N = d.L.nav;
    for (let i = 0; i < 120; i++) {
      const k = Math.floor(d.r() * N.size),
        dx = N.x[k] - h.p.x,
        dz = N.z[k] - h.p.z,
        q = Math.hypot(dx, dz);
      if (q < min || q > max || N.zone[k] || N.door[k] >= 0 || d.L.sealed[k] || Math.abs(N.y[k] - h.p.y) > 3) continue;
      if (wall ? N.tight[k] < 1.2 : N.tight[k] > 1.05) continue;
      if ((-dx * Math.sin(h.p.yaw) - dz * Math.cos(h.p.yaw)) / q < ahead) continue;
      if (seen !== null && h.view(N.x[k], N.y[k] + 1.3, N.z[k]) !== seen) continue;
      return { x: N.x[k], y: N.y[k], z: N.z[k], ref: k };
    }
    return null;
  };
export const DREAD_RULES: DreadRule[] = [
  { id: 'crowdHush', cat: 'A', min: 1, max: 9, w: 3, cd: 90, where: 'out', dur: 4.5, pick: (h) => (h.people(24) >= 3 ? back(h, 0) : null) },
  { id: 'blockDark', cat: 'A', min: 2, max: 9, w: 3, cd: 200, where: 'out', dur: 40, big: true, pick: (h, d) => d.window(h, true, 10, 40) },
  { id: 'oneLight', cat: 'A', min: 1, max: 9, w: 2.4, cd: 80, where: 'out', dur: 11, pick: (h, d) => d.window(h, false, 9, 40) },
  { id: 'curtainFace', cat: 'C', min: 2, max: 9, w: 3, cd: 70, where: 'out', dur: 5, pick: (h, d) => d.window(h, true, 4, 13) },
  { id: 'phoneSteps', cat: 'B', min: 1, max: 9, w: 3, cd: 120, where: 'any', dur: 12, pick: near('phone', 20, 2) },
  {
    id: 'queueGone',
    cat: 'C',
    min: 2,
    max: 8,
    w: 2.4,
    cd: 260,
    where: 'out',
    dur: 26,
    big: true,
    pick: (h, d) => node(h, d, 13, 26, 0.1),
  },
  {
    id: 'posterFace',
    cat: 'C',
    min: 0,
    max: 8,
    w: 2.6,
    cd: 90,
    where: 'any',
    dur: 6,
    pick: (h, d) => {
      const q = d.L.b.posters.find((o) => {
        const l = Math.hypot(o.x - h.p.x, o.z - h.p.z);
        return l > 2 && l < 15 && h.hangs(o.n) && h.view(o.x + o.nx * 0.1, o.y, o.z + o.nz * 0.1);
      });
      return q ? { x: q.x, y: q.y, z: q.z, ref: q.n } : null;
    },
  },
  { id: 'moved', cat: 'C', min: 1, max: 8, w: 2.4, cd: 110, where: 'out', dur: 16, pick: (h) => (h.people(26) >= 1 ? back(h, 0) : null) },
  {
    id: 'friendCall',
    cat: 'B',
    min: 2,
    max: 9,
    w: 2,
    cd: 180,
    where: 'any',
    dur: 3,
    pick: (h, d) => (h.friendFar ? back(h, 13, d.r() - 0.5) : null),
  },
  {
    id: 'shadowWrong',
    cat: 'C',
    min: 1,
    max: 9,
    w: 2.4,
    cd: 85,
    where: 'out',
    dur: 2.8,
    pick: (h, d) => node(h, d, 5, 11, 0.5, false, true),
  },
  {
    id: 'doubleMilitia',
    cat: 'C',
    min: 3,
    max: 8,
    w: 3,
    cd: 240,
    where: 'out',
    dur: 1.4,
    big: true,
    pick: (h) => (h.foe && h.view(h.foe.x, h.foe.y + 1.4, h.foe.z) ? h.foe : null),
  },
  { id: 'streetSilent', cat: 'A', min: 1, max: 9, w: 2.2, cd: 130, where: 'out', dur: 5, pick: (h) => back(h, 0) },
  {
    id: 'radioWhere',
    cat: 'B',
    min: 1,
    max: 9,
    w: 3,
    cd: 110,
    where: 'any',
    dur: 6,
    pick: (h, d) => near('radio', 30)(h, d) ?? near('speaker', 60)(h, d) ?? back(h, 9, 1.2),
  },
  {
    id: 'platformFull',
    cat: 'C',
    min: 2,
    max: 8,
    w: 2.6,
    cd: 280,
    where: 'out',
    dur: 22,
    big: true,
    pick: (h, d) => {
      const H = (d.L.def.night.haunts ?? []).find((q) => {
        const l = Math.hypot(q.x - h.p.x, q.z - h.p.z);
        return l > 13 && l < 34 && !h.view(q.x, h.p.y + 1.4, q.z);
      });
      return H ? { x: H.x, y: H.y ?? d.L.b.baseH(H.x, H.z), z: H.z } : null;
    },
  },
  { id: 'manGone', cat: 'C', min: 0, max: 9, w: 3.2, cd: 75, where: 'out', dur: 20, pick: (h, d) => node(h, d, 10, 20, 0.2) },
  {
    id: 'lampsRun',
    cat: 'A',
    min: 2,
    max: 9,
    w: 2.6,
    cd: 240,
    where: 'out',
    dur: 7,
    big: true,
    pick: (h) => (h.lampsNear(34) >= 3 ? back(h, 0) : null),
  },
  {
    id: 'doorOpens',
    cat: 'A',
    min: 1,
    max: 9,
    w: 2.4,
    cd: 95,
    where: 'any',
    dur: 4,
    pick: (h, d) => {
      const q = d.L.b.doors.find((o) => {
        const l = Math.hypot(o.x - h.p.x, o.z - h.p.z);
        return l > 4 && l < 15 && !o.locked && h.shut(o.id) && Math.abs(o.y - h.p.y) < 2 && h.view(o.x, o.y + 1.3, o.z);
      });
      return q ? { x: q.x, y: q.y + 1.2, z: q.z, ref: q.id } : null;
    },
  },
  { id: 'printsLead', cat: 'C', min: 1, max: 9, w: 2.2, cd: 140, where: 'out', dur: 3, pick: (h) => (h.p.speed < 0.4 ? back(h, 9) : null) },
  { id: 'windowKnock', cat: 'B', min: 1, max: 9, w: 2.4, cd: 70, where: 'out', dur: 2, pick: (h, d) => d.window(h, false, 2, 9) },
  { id: 'waltz', cat: 'B', min: 2, max: 8, w: 1.4, cd: 400, where: 'out', dur: 16, pick: (h, d) => d.window(h, false, 8, 30) },
  {
    id: 'breathEar',
    cat: 'B',
    min: 1,
    max: 9,
    w: 2.4,
    cd: 90,
    where: 'any',
    dur: 1.6,
    pick: (h) => (h.p.speed < 1 ? back(h, 0.45, 0.6) : null),
  },
  { id: 'wallMan', cat: 'C', min: 1, max: 9, w: 2.4, cd: 160, where: 'out', dur: 30, pick: (h, d) => node(h, d, 11, 24, 0.1, true) },
  { id: 'ghostTram', cat: 'B', min: 1, max: 9, w: 1.8, cd: 200, where: 'out', dur: 8, pick: (h, d) => back(h, 26, (d.r() - 0.5) * 3) },
  { id: 'snowStop', cat: 'A', min: 2, max: 9, w: 2.4, cd: 260, where: 'out', dur: 4, big: true, pick: (h) => back(h, 0) },
  { id: 'tickStop', cat: 'B', min: 1, max: 9, w: 2, cd: 120, where: 'in', dur: 9, pick: (h, d) => back(h, 4, d.r() * 6.28) },
  { id: 'nameCall', cat: 'B', min: 1, max: 9, w: 2.2, cd: 220, where: 'out', dur: 4, pick: near('speaker', 70) },
  {
    id: 'lampFigure',
    cat: 'C',
    min: 1,
    max: 9,
    w: 2.6,
    cd: 95,
    where: 'out',
    dur: 0.9,
    pick: (h, d) => {
      const k = d.L.b.lamps.findIndex((l, i) => {
        const q = Math.hypot(l.x - h.p.x, l.z - h.p.z);
        return l.kind === 'street' && q > 9 && q < 24 && h.lampLevel(i) > 0.7 && h.view(l.x, h.p.y + 1.4, l.z);
      });
      return k < 0 ? null : { x: d.L.b.lamps[k].x, y: d.L.b.baseH(d.L.b.lamps[k].x, d.L.b.lamps[k].z), z: d.L.b.lamps[k].z, ref: k };
    },
  },
  { id: 'echoStep', cat: 'B', min: 1, max: 9, w: 2.4, cd: 110, where: 'any', dur: 10, pick: (h) => (h.p.speed > 1.2 ? back(h, 2) : null) },
  {
    id: 'lockerBang',
    cat: 'B',
    min: 1,
    max: 9,
    w: 2.2,
    cd: 90,
    where: 'any',
    dur: 1,
    pick: (h, d) => {
      const l = d.L.b.lockers.find((q) => {
        const e = Math.hypot(q.x - h.p.x, q.z - h.p.z);
        return e > 1.8 && e < 9 && Math.abs(q.y - h.p.y) < 1.6;
      });
      return l ? { x: l.x, y: l.y + 1.1, z: l.z, ref: l.id } : null;
    },
  },
  { id: 'countdown', cat: 'B', min: 2, max: 9, w: 1.6, cd: 240, where: 'any', dur: 4, pick: (h) => (h.p.speed < 1.5 ? back(h, 3) : null) },
];
interface Crowd {
  id: DreadId;
  L: Civilian[];
  t: number;
  dur: number;
  seen: number;
  away: number;
  near: number;
}
/** Ablauf der Ereignisse, die laenger dauern als ein Augenblick */
export class Dread {
  private crowd: Crowd | null = null;
  private move: { c: Civilian; t: number } | null = null;
  /** Nur fuer Auswertung und Tests */ readonly count = new Map<string, number>();
  constructor(private s: GameSession) {}
  get busy(): boolean {
    return !!this.crowd;
  }
  /** Liefert true, wenn das Ereignis hier behandelt wurde. */
  begin(e: HorrorEvent): void {
    const s = this.s,
      b = s.level.b,
      p = s.player;
    this.count.set(e.id, (this.count.get(e.id) ?? 0) + 1);
    switch (e.id as DreadId) {
      case 'crowdHush':
        for (const c of s.civ.list)
          if (!c.ctl && Math.hypot(c.x - p.x, c.z - p.z) < 26) {
            c.freeze = e.dur;
            c.head = 0;
          }
        break;
      case 'blockDark': {
        const w = b.windows[e.ref];
        b.windows.forEach((q, k) => {
          if (Math.hypot(q.x - w.x, q.z - w.z) < 15 && q.nx * w.nx + q.nz * w.nz > 0.9 && s.windowOn(k)) s.winOff.set(k, s.time + e.dur);
        });
        break;
      }
      case 'oneLight':
        s.lightUp(e.ref, e.dur);
        break;
      case 'queueGone':
      case 'platformFull': {
        const n = e.id === 'queueGone' ? 5 : 6,
          a = s.rng() * 6.283,
          L: Civilian[] = [],
          K: CivKind[] = ['man', 'woman', 'worker', 'woman', 'miner', 'man'];
        for (let i = 0; i < n; i++) {
          const q =
              e.id === 'queueGone'
                ? [Math.sin(a) * i * 0.85, Math.cos(a) * i * 0.85]
                : [Math.sin(i * 2.4) * (0.8 + i * 0.5), Math.cos(i * 2.4) * (0.8 + i * 0.5)],
            c = this.figure(K[i % 6], e.x + q[0], e.y, e.z + q[1], e.id === 'queueGone' ? a : a + (i % 2) * 0.4);
          if (c) L.push(c);
        }
        if (L.length > 2) this.crowd = { id: e.id as DreadId, L, t: 0, dur: e.dur, seen: 0, away: 0, near: 7 };
        else L.forEach((c) => s.civ.remove(c));
        break;
      }
      case 'manGone':
      case 'wallMan': {
        const N = s.level.nav,
          c = this.figure('man', e.x, e.y, e.z, Math.atan2(p.x - e.x, p.z - e.z));
        if (!c) break;
        if (e.id === 'wallMan') {
          // Mit dem Gesicht zur naechsten Wand
          let best = 0,
            bd = 9;
          for (let i = 0; i < 8; i++)
            for (let d = 0.4; d < bd; d += 0.2)
              if (!b.col.clear(c.x + Math.sin(i * 0.785) * d, c.z + Math.cos(i * 0.785) * d, 0.2, c.y, 1.6).ok) {
                bd = d;
                best = i * 0.785;
              }
          c.yaw = best;
          c.head = 0;
        }
        void N;
        this.crowd = { id: e.id as DreadId, L: [c], t: 0, dur: e.dur, seen: 0, away: 0, near: e.id === 'wallMan' ? 3.6 : 5 };
        break;
      }
      case 'moved': {
        const c = s.civ.list.find((q) => q.persona && !q.ctl && q.act === 'none' && q.role === 'resident' && s.inView(q.x, q.y + 1.4, q.z));
        if (c) this.move = { c, t: 0 };
        break;
      }
      case 'friendCall':
        s.speak('HOR_09', 'friend', { x: e.x, y: e.y, z: e.z });
        break;
      case 'radioWhere': {
        const v = Math.hypot(p.vx, p.vz),
          id =
            p.zone > 0
              ? 'HOR_06'
              : v < 0.6
                ? 'HOR_01'
                : Math.abs(p.vz) > Math.abs(p.vx)
                  ? p.vz < 0
                    ? 'HOR_02'
                    : 'HOR_03'
                  : p.vx < 0
                    ? 'HOR_04'
                    : 'HOR_05';
        s.speak(id, 'miliz', { x: e.x, y: e.y - 1.2, z: e.z });
        break;
      }
      case 'nameCall':
        s.speak('HOR_07', 'civ', { x: e.x, y: e.y - 1.2, z: e.z });
        break;
      case 'countdown':
        s.speak('HOR_08', 'civ', { x: e.x, y: e.y, z: e.z });
        break;
      case 'lampsRun':
        s.lampsRun(e.dur);
        break;
      case 'doorOpens':
        s.setDoor(e.ref, true, 'friend');
        break;
      case 'windowKnock':
        s.winOff.set(e.ref, s.time + 20);
        break;
      case 'lockerBang':
        if (e.ref !== s.hidden) s.peek = { id: e.ref, t: 0.22 };
        break;
      case 'lampFigure':
        s.flickerLamp(e.ref, e.dur);
        break;
      default:
        break;
    }
  }
  private figure(kind: CivKind, x: number, y: number, z: number, yaw: number): Civilian | null {
    const s = this.s,
      b = s.level.b;
    if (!b.col.clear(x, z, 0.26, y, 1.7).ok || s.inView(x, y + 1.3, z)) return null;
    const c = s.civ.shade(kind, { x, y, z });
    // Sie sehen aus wie gewoehnliche Leute; nur bewegen sie sich nicht
    Object.assign(c, { x, z, y: b.col.ground(x, z, y + 0.4).y, yaw, tint: s.rng(), pose: 'stand', head: 0 });
    return c;
  }
  clear(): void {
    this.crowd?.L.forEach((c) => this.s.civ.remove(c));
    this.crowd = null;
    this.move = null;
  }
  update(dt: number): void {
    const s = this.s,
      p = s.player,
      Q = this.crowd,
      M = this.move;
    if (M) {
      const c = M.c;
      M.t += dt;
      if (!s.civ.list.includes(c) || c.ctl || c.flee || M.t > 14) this.move = null;
      else if (M.t > 1 && !s.inView(c.x, c.y + 1.4, c.z)) {
        // Beim Wegsehen ist er woanders: vor dem Spieler, aber noch nicht im Bild
        const N = s.level.nav;
        for (let i = 0; i < 60; i++) {
          const k = Math.floor(s.rng() * N.size),
            d = Math.hypot(N.x[k] - p.x, N.z[k] - p.z);
          if (
            N.zone[k] ||
            N.door[k] >= 0 ||
            d < 7 ||
            d > 17 ||
            N.tight[k] > 1.05 ||
            s.level.sealed[k] ||
            s.inView(N.x[k], N.y[k] + 1.3, N.z[k])
          )
            continue;
          if (!s.level.b.col.los(p.x, p.eye, p.z, N.x[k], N.y[k] + 1.4, N.z[k])) continue;
          Object.assign(c, {
            x: N.x[k],
            y: N.y[k],
            z: N.z[k],
            path: [],
            i: 0,
            freeze: 5,
            head: 0,
            yaw: Math.atan2(p.x - N.x[k], p.z - N.z[k]),
          });
          break;
        }
        this.move = null;
      }
    }
    if (!Q) return;
    Q.t += dt;
    const see = Q.L.some((c) => s.inView(c.x, c.y + 1.4, c.z)),
      d = Math.min(...Q.L.map((c) => Math.hypot(c.x - p.x, c.z - p.z)));
    if (see) {
      Q.seen += dt;
      Q.away = 0;
    } else Q.away += dt;
    // In der vollen Haltestelle drehen sich nach einer Weile alle Koepfe
    if (Q.id === 'platformFull' && Q.seen > 1.6)
      for (const c of Q.L)
        c.head += angDiff(c.head, clamp(angDiff(c.yaw, Math.atan2(p.x - c.x, p.z - c.z)), -1.4, 1.4)) * (1 - Math.exp(-2 * dt));
    const close = d < Q.near;
    if (close && see) s.blink();
    if ((Q.seen > 0.4 && Q.away > 0.25) || close || Q.t > Q.dur || s.foes.some((E) => E.dangerous)) {
      // Endet die Zeit im Bild, geschieht es in einem Lidschlag
      if (see && !close) s.blink();
      this.clear();
    }
  }
}
