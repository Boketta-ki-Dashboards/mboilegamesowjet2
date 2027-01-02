import { isSecret } from '../story/archive';
import { piece, type PieceKind } from '../story/collection';
import { cleanMore, type MoreSave } from './more';
import { cleanSettings, DEFAULTS, type Settings } from '../engine/settings';
import { levelIds, sanitize } from './progress';
import type { Difficulty } from './difficulty';
import type { FriendSave, Phase } from './friend';
import { cleanLoadout, geared, isPaper, NONE, type Loadout } from './gear';
import { AWARDS, earned, type AwardId } from './awards';
import { cleanBureau, type BureauSave, type StateTally } from './bureau';
import type { Level } from './suspicion';
import type { PaperId } from '../story/ask';
import { cleanMission, type MissionSave } from './mission';
import { beforeOf, CAMPAIGN, FINALE, ID, MAP_IDS, NIGHTS, nextOf, SECRET } from '../levels/order';
/** 4 (0.17): Fortschritt haengt an festen Kennungen, die Reihenfolge steht in levels/order.ts */
export const SCHEMA = 4;
export const SAVE_KEY = 'vorkuta1976.save';
/** Sicherung des Standes, wie er vor der Umstellung war; wird nur einmal angelegt */
export const BACKUP_KEY = SAVE_KEY + '.v3';
/** Bis Schema 3 zaehlte die Hauptkampagne 1 bis 10 in dieser Reihenfolge; Platz 8 war Magadan */
const OLD_TOTAL = 10;
const extra = (n: number): boolean => NIGHTS.includes(n),
  chapter = (n: number): boolean => CAMPAIGN.includes(n) || n === SECRET;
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
  tally: { stuns: number; escapes: number; talks: number; feat: number; items: number };
  /** Ausruestung dieses Laufs und was davon schon verbraucht ist (seit 0.11) */ gear: Loadout;
  spent: { spare: boolean; vest: boolean };
  /** Stand der Aufgabe in der Zusatzkampagne (seit 0.12) */ mission?: MissionSave;
  /** Verdacht, Aussagen, Gedaechtnis und Papiere (seit 0.13); fehlt bei aelteren Staenden */ state?: BureauSave;
  /** Lampenfolge, Fehlerstufe, Ueberstiege, Umdrehplan, Mischas Auftrag (seit 0.14) */ more?: MoreSave;
}
/** Eigener Fortschritt der fuenf Zusatznaechte; der Stand der zehn Kapitel bleibt davon unberuehrt. */
export interface ExtraSave {
  completed: number[];
  stats: Record<number, LevelStat>;
  checkpoint: Checkpoint | null;
}
/** Fortschritt auf Karten, die nicht mehr zur Auswahl stehen (Magadan seit 0.17). Er zaehlt weiter fuer alles, was er freigeschaltet hat. */
export interface RetiredSave {
  completed: number[];
  stats: Record<number, LevelStat>;
}
/** Sammlung (seit 0.17): dauerhaft, rein kosmetisch. */
export interface CollectionSave {
  /** Gefundene Stuecke; freie und verdiente ergeben sich von selbst */ own: string[];
  /** Noch nicht angesehen */ fresh: string[];
  /** Angehaengt bzw. angezogen; leer = nichts */ charm: string;
  glove: string;
}
/** Akte der Ueberwachung ueber alle Kapitel hinweg (seit 0.13). */
export interface Dossier {
  /** Auszeichnung -> Kapitel, in dem sie zuerst verdient wurde */ awards: Partial<Record<AwardId, number>>;
  /** Bestandene anspruchsvolle Kontrollen insgesamt */ tough: number;
  /** Jemals gefundene Papiere */ papers: PaperId[];
  /** Eines davon steckt beim naechsten Start in der Tasche */ carry: PaperId | null;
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
  /** Archivierte Karten (seit 0.17) */ retired: RetiredSave;
  /** Alle zehn Kapitel der alten Reihenfolge waren geschafft: Kasan steht offen, auch wenn Omsk noch fehlt */ veteran: boolean;
  /** Freischaltung von Kasan schon gesehen */ kazan: boolean;
  /** Karten, die als neu gekennzeichnet sind, bis man sie betritt */ news: number[];
  /** Ueberwachungsakte (seit 0.13) */ dossier: Dossier;
  /** Anhaenger und Handschuhe (seit 0.17) */ collection: CollectionSave;
  /** Gefundene Dokumente und Zettel aus Wohnungen (seit 0.16) */ secrets: string[];
  /** Zuletzt gehoerte Gespraechseinstiege (seit 0.17) */ talked: string[];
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
  extra: { completed: [], stats: {}, checkpoint: null },
  retired: { completed: [], stats: {} },
  veteran: false,
  kazan: false,
  news: [],
  collection: { own: [], fresh: [], charm: '', glove: '' },
  dossier: { awards: {}, tough: 0, papers: [], carry: null },
  secrets: [],
  talked: [],
  settings,
});
/** Gehoert dieses Stueck dem Spieler? Freie immer, verdiente nach ihrer Nacht, alle anderen nach dem Fund. */
export const owns = (d: SaveData, id: string): boolean => {
  const p = piece(id);
  return !!p && (p.rarity === 'free' || (p.rarity === 'mission' ? beaten(d, p.city) : d.collection.own.includes(id)));
};
/** Jemals abgeschlossen, auch auf einer inzwischen archivierten Karte */
export const beaten = (d: SaveData, n: number): boolean =>
  d.completed.includes(n) || d.extra.completed.includes(n) || d.retired.completed.includes(n);
/** Abschluesse, die Ausruestung freischalten. Magadans Preis gehoert jetzt zu Omsk; wer ihn hatte, behaelt ihn. */
export const earnedBy = (d: Pick<SaveData, 'completed' | 'retired'>): number[] => [
  ...d.completed,
  ...(d.retired.completed.includes(ID.magadan) ? [ID.omsk] : []),
];
/** Kasan: nach allen zehn Kapiteln, oder fuer alle, die die alte Kampagne ganz geschafft hatten */
export const secretOpen = (d: Pick<SaveData, 'completed' | 'veteran'>): boolean =>
  d.veteran || CAMPAIGN.every((n) => d.completed.includes(n));
const num = (v: unknown, a: number, b: number, d: number): number =>
  typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
const lvls = (v: unknown, ok: (n: number) => boolean = chapter): number[] =>
  Array.isArray(v) ? [...new Set(v.filter((q): q is number => Number.isInteger(q) && ok(q as number)))].sort((a, b) => a - b) : [];
const tally = (v: unknown): Checkpoint['tally'] => {
  const o = v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
  return {
    stuns: num(o.stuns, 0, 1e4, 0),
    escapes: num(o.escapes, 0, 1e4, 0),
    talks: num(o.talks, 0, 1e4, 0),
    feat: num(o.feat, 0, 1e5, 0),
    items: num(o.items, 0, 1e4, 0),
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
const stats = (v: unknown, ok: (n: number) => boolean): Record<number, LevelStat> => {
  const r: Record<number, LevelStat> = {};
  if (v && typeof v === 'object')
    for (const [k, q] of Object.entries(v as Record<string, unknown>)) {
      const n = Number(k);
      if (Number.isInteger(n) && ok(n) && q && typeof q === 'object') {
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
  ...(cleanBureau(c.state) ? { state: cleanBureau(c.state)! } : {}),
  ...(c.more ? { more: cleanMore(c.more) } : {}),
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
  const d = freshSave(cleanSettings(o.settings)),
    // Bis Schema 3 waren die Nummern 1 bis 10 zugleich Reihenfolge; jede gehoerte schon damals fest zu ihrer Stadt
    old = ver < 4,
    was = old ? lvls(o.completed, (n) => n >= 1 && n <= OLD_TOTAL) : [],
    away = (n: number): boolean => n === ID.magadan || n === ID.ordzhonikidze,
    R = o.retired && typeof o.retired === 'object' ? (o.retired as Record<string, unknown>) : null;
  d.completed = lvls(o.completed);
  d.retired.completed = old ? was.filter(away) : lvls(R?.completed, away);
  d.retired.stats = stats(old ? o.stats : R?.stats, away);
  d.veteran = old ? was.length === OLD_TOTAL : o.veteran === true;
  d.kazan = !old && o.kazan === true;
  d.unlocked = [...new Set([CAMPAIGN[0], ...lvls(o.unlocked), ...d.completed, ...d.completed.map(nextOf)])].filter(
    (n): n is number => n !== null && n !== SECRET,
  );
  // Wer Magadan spielen durfte, darf Omsk spielen: gleicher Platz in der Kampagne, aber eine neue Karte ohne Bestzeit
  if (old && lvls(o.unlocked, away).includes(ID.magadan)) d.unlocked.push(ID.omsk);
  d.unlocked = CAMPAIGN.filter((n) => d.unlocked.includes(n));
  if (secretOpen(d)) d.unlocked.push(SECRET);
  d.news = old
    ? [...(d.unlocked.includes(ID.omsk) ? [ID.omsk] : []), ...(d.veteran ? [SECRET] : [])]
    : lvls(o.news, (n) => MAP_IDS.includes(n)).filter((n) => !d.completed.includes(n));
  const cur = num(o.current, 1, 99, 1),
    todo = CAMPAIGN.find((n) => d.unlocked.includes(n) && !d.completed.includes(n));
  d.current = !old && d.unlocked.includes(cur) ? cur : (todo ?? FINALE);
  const all = new Set(MAP_IDS.flatMap((n) => levelIds(n)));
  d.archive = Array.isArray(o.archive) ? [...new Set(o.archive.filter((q): q is string => typeof q === 'string' && all.has(q)))] : [];
  d.playTime = num(o.playTime, 0, 1e8, 0);
  d.finished = o.finished === true && d.completed.includes(FINALE);
  d.warned = o.warned === true;
  d.warnedGhost = o.warnedGhost === true;
  // Freischaltungen folgen allein aus den abgeschlossenen Kapiteln: Aeltere Spielstaende erhalten sie rueckwirkend
  d.gear = cleanLoadout(o.gear, earnedBy(d));
  if (o.ambush && typeof o.ambush === 'object')
    for (const [k, v] of Object.entries(o.ambush as Record<string, unknown>))
      if (/^\d+$/.test(k) && typeof v === 'string' && /^(room|locker)\d{1,2}$/.test(v)) d.ambush[Number(k)] = v;
  d.stats = stats(o.stats, chapter);
  const c = o.checkpoint as Record<string, unknown> | null | undefined;
  if (c && typeof c === 'object') {
    const l = num(c.level, 0, 99, 0);
    if (d.unlocked.includes(l) && Array.isArray(c.collected)) {
      const ids = [
        ...sanitize(
          l,
          c.collected.filter((q): q is string => typeof q === 'string'),
        ),
      ];
      if (ids.length >= 3) d.checkpoint = { ...common(c, earnedBy(d)), level: l, collected: ids };
    }
  }
  const q = o.dossier && typeof o.dossier === 'object' ? (o.dossier as Record<string, unknown>) : null;
  if (q) {
    const A = q.awards && typeof q.awards === 'object' ? (q.awards as Record<string, unknown>) : {};
    for (const a of AWARDS) {
      const n = Math.floor(num(A[a.id], 0, 99, 0));
      if (MAP_IDS.includes(n)) d.dossier.awards[a.id] = n;
    }
    d.dossier.tough = Math.floor(num(q.tough, 0, 1e4, 0));
    d.dossier.papers = Array.isArray(q.papers) ? [...new Set(q.papers.filter(isPaper))] : [];
    d.dossier.carry = isPaper(q.carry) && d.dossier.papers.includes(q.carry) ? q.carry : null;
  }
  if (Array.isArray(o.secrets)) d.secrets = [...new Set(o.secrets.filter(isSecret))];
  if (Array.isArray(o.talked)) d.talked = o.talked.filter((q): q is string => typeof q === 'string' && q.length < 12).slice(-12);
  const x = o.extra && typeof o.extra === 'object' ? (o.extra as Record<string, unknown>) : null;
  if (x) {
    d.extra.completed = lvls(x.completed, extra);
    for (const n of lvls(x.completed, away)) if (!d.retired.completed.includes(n)) d.retired.completed.push(n);
    d.extra.stats = stats(x.stats, extra);
    const k = x.checkpoint as Record<string, unknown> | null | undefined,
      m = k && typeof k === 'object' ? cleanMission(k.mission) : null,
      l = num(k?.level, 0, 99, 0);
    if (k && m && extra(l) && nightOpen(d, l)) d.extra.checkpoint = { ...common(k, earnedBy(d)), level: l, collected: [], mission: m };
  }
  const g = o.collection && typeof o.collection === 'object' ? (o.collection as Record<string, unknown>) : null,
    found = (v: unknown): string[] =>
      Array.isArray(v)
        ? [...new Set(v.filter((q): q is string => typeof q === 'string' && ['rare', 'epic'].includes(piece(q)?.rarity ?? '')))]
        : [],
    worn = (v: unknown, kind: PieceKind): string => (typeof v === 'string' && piece(v)?.kind === kind && owns(d, v) ? v : '');
  d.collection.own = found(g?.own);
  d.collection.fresh = found(g?.fresh).filter((q) => d.collection.own.includes(q));
  d.collection.glove = worn(g?.glove, 'glove');
  // Bis 0.16 stand das Andenken als Kapitelnummer bei den Zusatznaechten
  d.collection.charm = worn(g ? g.charm : typeof x?.charm === 'number' ? 'c' + x.charm : '', 'charm');
  return { data: d, status: ver === SCHEMA ? 'ok' : 'migrated' };
}
/** Die erste Zusatznacht steht immer offen, jede weitere nach ihrer Vorgaengerin */
export const nightOpen = (d: Pick<SaveData, 'extra'>, n: number): boolean => {
  const c = d.extra.completed,
    b = beforeOf(n);
  return b === null || c.includes(n) || c.includes(b);
};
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
    // Vor der Umstellung auf feste Kennungen: den alten Stand unveraendert beiseitelegen, dann erst den neuen schreiben
    if (r.status === 'migrated' && raw && st)
      try {
        if (!st.getItem(BACKUP_KEY)) st.setItem(BACKUP_KEY, raw);
        st.setItem(SAVE_KEY, JSON.stringify(this.data));
      } catch {
        this.persistent = false;
      }
    if (r.status === 'corrupt' && raw && st)
      try {
        st.setItem(SAVE_KEY + '.broken', raw);
      } catch {
        this.persistent = false;
      }
  }
  /** Liegt eine Sicherung von vor 0.17 bereit? */
  get backup(): boolean {
    try {
      return !!this.st?.getItem(BACKUP_KEY);
    } catch {
      return false;
    }
  }
  /** Den gesicherten Stand noch einmal uebernehmen. Die Sicherung selbst bleibt liegen; heutige Einstellungen bleiben ebenfalls. */
  restore(): boolean {
    let raw: string | null;
    try {
      raw = this.st?.getItem(BACKUP_KEY) ?? null;
    } catch {
      return false;
    }
    const r = parseSave(raw);
    if (!raw || r.status === 'corrupt' || r.status === 'new') return false;
    const now = this.data;
    this.data = r.data;
    this.data.settings = now.settings;
    // Sammlerstuecke gibt es nur einmal im Leben: Was seitdem dazukam, geht nicht verloren
    this.data.collection = now.collection;
    return this.write();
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
    this.data.news = this.data.news.filter((q) => q !== n);
    const next = nextOf(n);
    if (extra(n)) {
      B.checkpoint = null;
      d.playTime += time;
      this.write();
      return next;
    }
    if (next && !d.unlocked.includes(next)) d.unlocked.push(next);
    if (secretOpen(d) && !d.unlocked.includes(SECRET)) {
      d.unlocked.push(SECRET);
      d.news.push(SECRET);
    }
    d.current = next ?? n;
    if (n === FINALE) d.finished = true;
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
    return extra(n) ? nightOpen(this.data, n) : this.data.unlocked.includes(n);
  }
  /** Karte zum ersten Mal betreten: Die Kennzeichnung „neu“ verschwindet */
  visited(n: number): void {
    if (!this.data.news.includes(n)) return;
    this.data.news = this.data.news.filter((q) => q !== n);
    this.write();
  }
  /** Freischaltung von Kasan gesehen */
  unsealed(): void {
    this.data.kazan = true;
    this.write();
  }
  /** Sammlerstueck gefunden: sofort gespeichert. false, wenn es schon da war; doppelt gibt es nichts. */
  piece(id: string): boolean {
    const C = this.data.collection,
      p = piece(id);
    if (!p || p.rarity === 'free' || p.rarity === 'mission' || C.own.includes(id)) return false;
    C.own.push(id);
    C.fresh.push(id);
    this.write();
    return true;
  }
  /** Anhaengen oder anziehen; leer = ablegen. Nur was einem gehoert. */
  wear(kind: PieceKind, id: string): boolean {
    if (id && (piece(id)?.kind !== kind || !owns(this.data, id))) return false;
    this.data.collection[kind] = id;
    this.write();
    return true;
  }
  /** Angesehen: kein „neu“ mehr */
  seen(id: string): void {
    const C = this.data.collection,
      i = C.fresh.indexOf(id);
    if (i < 0) return;
    C.fresh.splice(i, 1);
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
  /** Zettel oder Geheimnis aus einer Wohnung: bleibt dauerhaft im Archiv. */
  filed(id: string): void {
    if (this.data.secrets.includes(id)) return;
    this.data.secrets.push(id);
    this.write();
  }
  /** Papier zum ersten Mal gefunden: Es laesst sich kuenftig vor dem Start einstecken. */
  found(p: PaperId): void {
    if (this.data.dossier.papers.includes(p)) return;
    this.data.dossier.papers.push(p);
    this.write();
  }
  carry(p: PaperId | null): void {
    this.data.dossier.carry = p && this.data.dossier.papers.includes(p) ? p : null;
    this.write();
  }
  award(id: AwardId, level: number): boolean {
    if (this.data.dossier.awards[id]) return false;
    this.data.dossier.awards[id] = level;
    this.write();
    return true;
  }
  /** Kapitelabschluss: liefert die neu verdienten Auszeichnungen. */
  file(level: number, t: StateTally, now: Level): AwardId[] {
    this.data.dossier.tough += t.tough;
    const fresh = earned(t, now, this.data.dossier.tough).filter((a) => !this.data.dossier.awards[a]);
    for (const a of fresh) this.data.dossier.awards[a] = level;
    this.write();
    return fresh;
  }
  equip(l: Loadout): void {
    this.data.gear = cleanLoadout(l, earnedBy(this.data));
    this.write();
  }
  checkpoint(c: Checkpoint | null, level = c?.level ?? 1): void {
    this.book(level).checkpoint = c;
    this.write();
  }
  resetCampaign(): void {
    const old = this.data,
      s = this.data.settings,
      w = this.data.warned,
      x = this.data.extra,
      q = this.data.dossier,
      c = this.data.collection;
    this.data = freshSave(s);
    this.data.collection = c;
    // Kasan bleibt, wer es einmal aufgeschlagen hat, behaelt es; Archiviertes zaehlt weiter
    this.data.retired = old.retired;
    this.data.veteran = secretOpen(old);
    this.data.kazan = old.kazan;
    if (this.data.veteran) this.data.unlocked.push(SECRET);
    // Auszeichnungen und gefundene Papiere sind dauerhaft
    this.data.dossier = q;
    // Die Zusatznaechte sind ein eigenes Buch und bleiben bestehen
    this.data.extra = x;
    this.data.warned = w;
    this.write();
  }
  get hasProgress(): boolean {
    return this.data.completed.length > 0 || this.data.checkpoint !== null || this.data.archive.length > 0;
  }
}
