import { cleanSettings, DEFAULTS, type Settings } from '../engine/settings';
import { levelIds, sanitize } from './progress';
import type { Difficulty } from './difficulty';
import type { FriendSave, Phase } from './friend';
import { cleanLoadout, geared, NONE, type Loadout } from './gear';
import { cleanMission, type MissionSave } from './mission';
export const SCHEMA = 3;
export const SAVE_KEY = 'vorkuta1976.save';
export const LEVELS_TOTAL = 10;
/** Zusatzkampagne: Kapitel 11 bis 15 mit eigenem Fortschritt */
export const EXTRA_FIRST = 11,
  EXTRA_LAST = 15;
const extra = (n: number): boolean => n >= EXTRA_FIRST && n <= EXTRA_LAST;
export interface LevelStat {
  /** Bestzeit ohne Ausruestung (bis 0.10.0: die einzige) */ best: number;
  /** Bestzeit mit Ausruestung, getrennt gefuehrt; 0 = keine */ geared: number;
  /** Abzeichen fuer eine verbesserte Bestzeit in einer Wiederholung (rein kosmetisch) */ badge: boolean;
  runs: number;
  deaths: number;
}
export interface Checkpoint {
  level: number;
  collected: string[];
  batteries: number[];
  time: number;
  difficulty: Difficulty;
  /** Seit 0.10.0; aeltere Kontrollpunkte erhalten sichere Standardwerte */
  seed: number | null;
  energy: number;
  /** Mischa: Phase und beide Vorraete (seit 0.11). Aeltere Staende mit helped=true gelten als vollstaendig verbraucht */ misha: FriendSave;
  tally: { stuns: number; escapes: number; talks: number; feat: number };
  /** Ausruestung dieses Laufs und was davon schon verbraucht ist (seit 0.11) */ gear: Loadout;
  spent: { spare: boolean; vest: boolean };
  /** Stand der Aufgabe in der Zusatzkampagne (seit 0.12) */ mission?: MissionSave;
}
/** Eigener Fortschritt der fuenf Zusatznaechte; der Stand der zehn Kapitel bleibt davon unberuehrt. */
export interface ExtraSave {
  completed: number[];
  stats: Record<number, LevelStat>;
  checkpoint: Checkpoint | null;
  /** Angehaengtes Andenken: Kapitelnummer oder 0 */ charm: number;
}
export interface SaveData {
  schemaVersion: number;
  unlocked: number[];
  completed: number[];
  current: number;
  archive: string[];
  stats: Record<number, LevelStat>;
  playTime: number;
  checkpoint: Checkpoint | null;
  finished: boolean;
  warned: boolean;
  /** Hinweis zum Geist schon gezeigt (seit 0.9.1) */ warnedGhost: boolean;
  /** Stelle des letzten Hinterhalts je Stadt (seit 0.11) */ ambush: Record<number, string>;
  /** Gewaehlte Ausruestung fuer den naechsten Start (seit 0.11) */ gear: Loadout;
  /** Zusatzkampagne (seit 0.12) */ extra: ExtraSave;
  settings: Settings;
}
export interface StorageLike {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}
export const freshSave = (settings: Settings = cleanSettings(DEFAULTS)): SaveData => ({
  schemaVersion: SCHEMA,
  unlocked: [1],
  completed: [],
  current: 1,
  archive: [],
  stats: {},
  playTime: 0,
  checkpoint: null,
  finished: false,
  warned: false,
  warnedGhost: false,
  ambush: {},
  gear: { ...NONE },
  extra: { completed: [], stats: {}, checkpoint: null, charm: 0 },
  settings,
});
const num = (v: unknown, a: number, b: number, d: number): number =>
  typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
const lvls = (v: unknown): number[] =>
  Array.isArray(v)
    ? [...new Set(v.filter((q): q is number => Number.isInteger(q) && q >= 1 && q <= LEVELS_TOTAL))].sort((a, b) => a - b)
    : [];
const tally = (v: unknown): Checkpoint['tally'] => {
  const o = v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
  return {
    stuns: num(o.stuns, 0, 1e4, 0),
    escapes: num(o.escapes, 0, 1e4, 0),
    talks: num(o.talks, 0, 1e4, 0),
    feat: num(o.feat, 0, 1e5, 0),
  };
};
const misha = (c: Record<string, unknown>): FriendSave => {
  const o = c.misha && typeof c.misha === 'object' ? (c.misha as Record<string, unknown>) : null,
    old = c.helped === true,
    ph = o?.phase as Phase;
  return {
    phase: ['start', 'moving', 'meet', 'join', 'follow'].includes(ph) ? ph : 'start',
    first: o ? o.first === true : old,
    second: o ? o.second === true : old,
    met: o ? o.met === true : old,
  };
};
const stats = (v: unknown, a: number, b: number): Record<number, LevelStat> => {
  const r: Record<number, LevelStat> = {};
  if (v && typeof v === 'object')
    for (const [k, q] of Object.entries(v as Record<string, unknown>)) {
      const n = Number(k);
      if (Number.isInteger(n) && n >= a && n <= b && q && typeof q === 'object') {
        const s = q as Record<string, unknown>;
        r[n] = {
          best: num(s.best, 0, 1e6, 0),
          geared: num(s.geared, 0, 1e6, 0),
          badge: s.badge === true,
          runs: num(s.runs, 0, 1e6, 0),
          deaths: num(s.deaths, 0, 1e6, 0),
        };
      }
    }
  return r;
};
/** Felder eines Kontrollpunkts, die beide Kampagnen teilen. */
const common = (c: Record<string, unknown>, completed: number[]): Omit<Checkpoint, 'level' | 'collected'> => ({
  batteries: Array.isArray(c.batteries) ? c.batteries.filter((q): q is number => Number.isInteger(q)) : [],
  time: num(c.time, 0, 1e6, 0),
  difficulty: c.difficulty === 'easy' ? 'easy' : 'normal',
  seed: typeof c.seed === 'number' && isFinite(c.seed) ? Math.floor(c.seed) : null,
  energy: num(c.energy, 0, 100, 100),
  misha: misha(c),
  tally: tally(c.tally),
  gear: cleanLoadout(c.gear, completed),
  spent: {
    spare: (c.spent as Record<string, unknown> | undefined)?.spare === true,
    vest: (c.spent as Record<string, unknown> | undefined)?.vest === true,
  },
});
/** Validiert und migriert beliebige gespeicherte Daten (v1: unlockedLevelIds "l01".., v2: ohne checkpoint). */
export function parseSave(raw: string | null): { data: SaveData; status: 'ok' | 'new' | 'corrupt' | 'migrated' } {
  if (!raw) return { data: freshSave(), status: 'new' };
  let o: Record<string, unknown>;
  try {
    const p: unknown = JSON.parse(raw);
    if (!p || typeof p !== 'object' || Array.isArray(p)) throw new Error('shape');
    o = p as Record<string, unknown>;
  } catch {
    return { data: freshSave(), status: 'corrupt' };
  }
  const ver = num(o.schemaVersion, 0, 99, 0);
  if (ver > SCHEMA) return { data: { ...freshSave(cleanSettings(o.settings)) }, status: 'corrupt' };
  if (ver <= 1) {
    const c = (v: unknown): number[] => (Array.isArray(v) ? v.map((q) => Number(String(q).replace(/^l/, ''))) : []);
    o.unlocked = c(o.unlockedLevelIds);
    o.completed = c(o.completedLevelIds);
  }
  const d = freshSave(cleanSettings(o.settings));
  d.completed = lvls(o.completed);
  d.unlocked = [...new Set([1, ...lvls(o.unlocked), ...d.completed, ...d.completed.map((q) => Math.min(LEVELS_TOTAL, q + 1))])].sort(
    (a, b) => a - b,
  );
  d.current = d.unlocked.includes(num(o.current, 1, LEVELS_TOTAL, 1))
    ? num(o.current, 1, LEVELS_TOTAL, 1)
    : d.unlocked[d.unlocked.length - 1];
  const all = new Set(Array.from({ length: LEVELS_TOTAL }, (_, i) => levelIds(i + 1)).flat());
  d.archive = Array.isArray(o.archive) ? [...new Set(o.archive.filter((q): q is string => typeof q === 'string' && all.has(q)))] : [];
  d.playTime = num(o.playTime, 0, 1e8, 0);
  d.finished = o.finished === true && d.completed.includes(LEVELS_TOTAL);
  d.warned = o.warned === true;
  d.warnedGhost = o.warnedGhost === true;
  // Freischaltungen folgen allein aus den abgeschlossenen Kapiteln: Aeltere Spielstaende erhalten sie rueckwirkend
  d.gear = cleanLoadout(o.gear, d.completed);
  if (o.ambush && typeof o.ambush === 'object')
    for (const [k, v] of Object.entries(o.ambush as Record<string, unknown>))
      if (/^\d+$/.test(k) && typeof v === 'string' && /^(room|locker)\d{1,2}$/.test(v)) d.ambush[Number(k)] = v;
  d.stats = stats(o.stats, 1, LEVELS_TOTAL);
  const c = o.checkpoint as Record<string, unknown> | null | undefined;
  if (c && typeof c === 'object') {
    const l = num(c.level, 0, LEVELS_TOTAL, 0);
    if (d.unlocked.includes(l) && Array.isArray(c.collected)) {
      const ids = [
        ...sanitize(
          l,
          c.collected.filter((q): q is string => typeof q === 'string'),
        ),
      ];
      if (ids.length >= 3) d.checkpoint = { ...common(c, d.completed), level: l, collected: ids };
    }
  }
  const x = o.extra && typeof o.extra === 'object' ? (o.extra as Record<string, unknown>) : null;
  if (x) {
    const done = Array.isArray(x.completed) ? x.completed.filter((q): q is number => Number.isInteger(q) && extra(q as number)) : [];
    d.extra.completed = [...new Set(done)].sort((p, q) => p - q);
    d.extra.stats = stats(x.stats, EXTRA_FIRST, EXTRA_LAST);
    d.extra.charm = d.extra.completed.includes(x.charm as number) ? (x.charm as number) : 0;
    const k = x.checkpoint as Record<string, unknown> | null | undefined,
      m = k && typeof k === 'object' ? cleanMission(k.mission) : null,
      l = num(k?.level, 0, EXTRA_LAST, 0);
    if (k && m && extra(l) && (l === EXTRA_FIRST || d.extra.completed.includes(l - 1) || d.extra.completed.includes(l)))
      d.extra.checkpoint = { ...common(k, d.completed), level: l, collected: [], mission: m };
  }
  return { data: d, status: ver === SCHEMA ? 'ok' : 'migrated' };
}
/** Speicher mit In-Memory-Rueckfall, wenn localStorage blockiert oder voll ist. */
export class SaveStore {
  data: SaveData;
  status: 'ok' | 'new' | 'corrupt' | 'migrated';
  persistent = true;
  constructor(private st: StorageLike | null) {
    let raw: string | null = null;
    try {
      raw = st ? st.getItem(SAVE_KEY) : null;
    } catch {
      this.persistent = false;
    }
    if (!st) this.persistent = false;
    const r = parseSave(raw);
    this.data = r.data;
    this.status = r.status;
    if (r.status === 'corrupt' && raw && st)
      try {
        st.setItem(SAVE_KEY + '.broken', raw);
      } catch {
        this.persistent = false;
      }
  }
  write(): boolean {
    if (!this.st) return false;
    try {
      this.st.setItem(SAVE_KEY, JSON.stringify(this.data));
      this.persistent = true;
      return true;
    } catch {
      this.persistent = false;
      return false;
    }
  }
  collect(id: string): void {
    if (!this.data.archive.includes(id)) {
      this.data.archive.push(id);
      this.write();
    }
  }
  /** Kapitelabschluss: atomar in einem Schreibvorgang. Wiederholungen verschlechtern nichts. */
  complete(n: number, time: number, load: Loadout = NONE): number | null {
    const d = this.data,
      B = this.book(n),
      s = B.stats[n] ?? { best: 0, geared: 0, badge: false, runs: 0, deaths: 0 },
      k = geared(load) ? 'geared' : 'best';
    if (s.runs > 0 && s[k] && time < s[k]) s.badge = true;
    s[k] = s[k] ? Math.min(s[k], time) : time;
    s.runs++;
    B.stats[n] = s;
    if (!B.completed.includes(n)) B.completed.push(n);
    B.completed.sort((a, b) => a - b);
    if (extra(n)) {
      B.checkpoint = null;
      d.playTime += time;
      this.write();
      return n < EXTRA_LAST ? n + 1 : null;
    }
    const next = n < LEVELS_TOTAL ? n + 1 : null;
    if (next && !d.unlocked.includes(next)) d.unlocked.push(next);
    d.unlocked.sort((a, b) => a - b);
    d.current = next ?? n;
    if (!next) d.finished = true;
    d.checkpoint = null;
    d.playTime += time;
    this.write();
    return next;
  }
  /** Fortschritt, zu dem ein Kapitel gehoert: Hauptkampagne oder Zusatznaechte. */
  book(n: number): Pick<ExtraSave, 'completed' | 'stats' | 'checkpoint'> {
    return extra(n) ? this.data.extra : this.data;
  }
  open(n: number): boolean {
    if (!extra(n)) return this.data.unlocked.includes(n);
    const c = this.data.extra.completed;
    return n === EXTRA_FIRST || c.includes(n) || c.includes(n - 1);
  }
  charm(n: number): void {
    this.data.extra.charm = n === 0 || this.data.extra.completed.includes(n) ? n : 0;
    this.write();
  }
  death(n: number, time: number): void {
    const B = this.book(n),
      s = B.stats[n] ?? { best: 0, geared: 0, badge: false, runs: 0, deaths: 0 };
    s.deaths++;
    B.stats[n] = s;
    this.data.playTime += time;
    this.write();
  }
  /** Mischas Hilfe sofort festhalten: auch wer danach neu laedt, bekommt denselben Vorrat in diesem Versuch nicht zweimal. */
  helped(level: number, energy: number, m: FriendSave): void {
    const c = this.book(level).checkpoint;
    if (!c || c.level !== level) return;
    c.misha = { ...c.misha, first: m.first, second: m.second, met: true };
    c.energy = Math.max(c.energy, energy);
    this.write();
  }
  ambushed(level: number, key: string): void {
    if (!key || this.data.ambush[level] === key) return;
    this.data.ambush[level] = key;
    this.write();
  }
  equip(l: Loadout): void {
    this.data.gear = cleanLoadout(l, this.data.completed);
    this.write();
  }
  checkpoint(c: Checkpoint | null, level = c?.level ?? 1): void {
    this.book(level).checkpoint = c;
    this.write();
  }
  resetCampaign(): void {
    const s = this.data.settings,
      w = this.data.warned,
      x = this.data.extra;
    this.data = freshSave(s);
    // Die Zusatznaechte sind ein eigenes Buch und bleiben bestehen
    this.data.extra = x;
    this.data.warned = w;
    this.write();
  }
  get hasProgress(): boolean {
    return this.data.completed.length > 0 || this.data.checkpoint !== null || this.data.archive.length > 0;
  }
}
