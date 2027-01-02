import { describe, expect, it } from 'vitest';
import {
  BACKUP_KEY,
  earnedBy,
  freshSave,
  owns,
  parseSave,
  SAVE_KEY,
  SaveStore,
  SCHEMA,
  secretOpen,
  type StorageLike,
} from '../../src/gameplay/save';
import { unlockedGear } from '../../src/gameplay/gear';
import { CAMPAIGN, ID, NIGHTS, nextOf, numberOf, PLAYABLE, placeOf, SECRET } from '../../src/levels/order';

/** Spielstaende von vor dem Nachtrag 0.17 (§12): nichts geht verloren, jede Stadt behaelt ihren Abschluss, Omsk beginnt leer */
const store = (raw?: string): StorageLike & { m: Map<string, string> } => {
    const m = new Map<string, string>(raw ? [[SAVE_KEY, raw]] : []);
    return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
  },
  st = (best: number): object => ({ best, geared: 0, badge: false, runs: 2, deaths: 1 }),
  /** So sah der Stand nach 0.16 aus: alle zehn Kapitel geschafft */
  FULL = {
    schemaVersion: 3,
    unlocked: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    completed: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    current: 10,
    finished: true,
    playTime: 54321,
    warned: true,
    stats: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, st(300 + i * 10)])),
    archive: ['l01-p01', 'l06-p04', 'l08-p02', 'l08-p09', 'l10-p09'],
    ambush: { 8: 'room3', 2: 'locker4' },
    gear: { body: '', kit: '' },
    dossier: { awards: {}, tough: 7, papers: [], carry: null },
    extra: { completed: [11, 12, 13], stats: { 11: st(200), 12: st(210), 13: st(220) }, checkpoint: null, charm: 12 },
    secrets: [],
    settings: { lang: 'de', quality: 'high', retro: true, sens: 1.4 },
  };
describe('Reihenfolge', () => {
  it('zehn Kapitel, Kasan als Elftes, acht Zusatznaechte; Workuta zuerst, Moskau zuletzt', () => {
    expect(CAMPAIGN).toEqual([1, 4, 2, 9, 5, 6, 3, 19, 7, 10]);
    expect(CAMPAIGN.map(placeOf)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(placeOf(SECRET)).toBe(11);
    expect(NIGHTS).toEqual([11, 12, 13, 14, 15, 16, 21, 18]);
    expect(PLAYABLE).toHaveLength(19);
    expect(new Set(PLAYABLE).size).toBe(19);
    expect(PLAYABLE).not.toContain(ID.magadan);
    expect(PLAYABLE).not.toContain(ID.ordzhonikidze);
    expect([nextOf(1), nextOf(3), nextOf(19), nextOf(10), nextOf(20), nextOf(16), nextOf(21), nextOf(18)]).toEqual([
      4,
      19,
      7,
      null,
      null,
      21,
      18,
      null,
    ]);
    expect([numberOf(4), numberOf(21), numberOf(20)]).toEqual(['02 / 10', '07 / 08', '11']);
  });
});
describe('Migration', () => {
  it('vollstaendiger Stand: alles nach Stadt zugeordnet, Kasan frei, Omsk neu und ohne Bestzeit', () => {
    const S = store(JSON.stringify(FULL)),
      s = new SaveStore(S),
      d = s.data;
    expect(s.status).toBe('migrated');
    expect(d.schemaVersion).toBe(SCHEMA);
    expect(d.completed).toEqual([1, 2, 3, 4, 5, 6, 7, 9, 10]);
    for (const n of d.completed) expect(d.stats[n].best, String(n)).toBe(300 + (n - 1) * 10);
    // Magadan liegt im Archiv, mit seiner Zeit
    expect(d.retired.completed).toEqual([ID.magadan]);
    expect(d.retired.stats[ID.magadan].best).toBe(370);
    expect(d.stats[ID.magadan]).toBeUndefined();
    // Omsk: offen, neu, nichts behauptet
    expect(s.open(ID.omsk)).toBe(true);
    expect(d.completed).not.toContain(ID.omsk);
    expect(d.stats[ID.omsk]).toBeUndefined();
    expect(d.news).toEqual([ID.omsk, SECRET]);
    // Kasan: sofort offen, die Freischaltung ist noch zu sehen
    expect(s.open(SECRET)).toBe(true);
    expect(d.kazan).toBe(false);
    expect(d.finished).toBe(true);
    // Nichts verloren
    expect(d.archive).toEqual(FULL.archive);
    expect(unlockedGear(earnedBy(d)).length).toBe(10);
    expect(d.extra.completed).toEqual([11, 12, 13]);
    expect(d.extra.stats[12].best).toBe(210);
    expect(d.collection.charm).toBe('c12');
    expect(owns(d, 'c11')).toBe(true);
    expect([d.settings.quality, d.settings.retro, d.settings.sens]).toEqual(['high', true, 1.4]);
    expect([d.playTime, d.dossier.tough, d.warned]).toEqual([54321, 7, true]);
    expect(d.ambush).toEqual(FULL.ambush);
  });
  it('die Sicherung ist der alte Stand, Zeichen fuer Zeichen, wird nie ueberschrieben und laesst sich zurueckholen', () => {
    const raw = JSON.stringify(FULL),
      S = store(raw),
      s = new SaveStore(S);
    expect(S.m.get(BACKUP_KEY)).toBe(raw);
    expect(JSON.parse(S.m.get(SAVE_KEY)!)).toMatchObject({ schemaVersion: SCHEMA });
    // Weitergespielt, neu geladen: Die Sicherung bleibt die erste
    s.complete(ID.omsk, 444);
    const t = new SaveStore(S);
    expect(t.status).toBe('ok');
    expect(S.m.get(BACKUP_KEY)).toBe(raw);
    expect(t.data.stats[ID.omsk].best).toBe(444);
    // Ein Unfall: Kampagne zurueckgesetzt, Sammlerstueck inzwischen gefunden
    t.piece('c-lampe');
    t.resetCampaign();
    expect(t.data.completed).toEqual([]);
    expect(t.backup).toBe(true);
    expect(t.restore()).toBe(true);
    expect(t.data.completed).toEqual([1, 2, 3, 4, 5, 6, 7, 9, 10]);
    expect(t.data.collection.own).toContain('c-lampe');
    expect(S.m.get(BACKUP_KEY)).toBe(raw);
  });
  it('halb fertiger Stand: Gespieltes bleibt, die naechste Stadt ist offen, Kasan bleibt zu, der Zwischenstand gilt weiter', () => {
    const half = {
        ...FULL,
        unlocked: [1, 2, 3, 4, 5],
        completed: [1, 2, 3, 4],
        current: 5,
        finished: false,
        stats: { 1: st(1), 2: st(2), 3: st(3), 4: st(4) },
        checkpoint: {
          level: 5,
          collected: ['l05-p01', 'l05-p02', 'l05-p03'],
          batteries: [1],
          time: 88,
          difficulty: 'normal',
          seed: 5,
          energy: 60,
        },
      },
      s = new SaveStore(store(JSON.stringify(half))),
      d = s.data;
    expect(d.completed).toEqual([1, 2, 3, 4]);
    // Norilsk geschafft oeffnet Wladiwostok, Murmansk geschafft oeffnet Omsk, Wolgograd war schon offen
    expect(CAMPAIGN.filter((n) => s.open(n))).toEqual([1, 4, 2, 9, 5, 3, 19]);
    expect(d.current).toBe(9);
    expect(secretOpen(d)).toBe(false);
    expect(s.open(SECRET)).toBe(false);
    expect(d.retired.completed).toEqual([]);
    expect(d.checkpoint).toMatchObject({ level: 5, time: 88, collected: ['l05-p01', 'l05-p02', 'l05-p03'] });
    expect(unlockedGear(earnedBy(d)).length).toBe(4);
  });
  it('neues Profil: nur Workuta offen, keine Sicherung, Kasan nach genau zehn Kapiteln', () => {
    const S = store(),
      s = new SaveStore(S);
    expect(s.status).toBe('new');
    expect(S.m.has(BACKUP_KEY)).toBe(false);
    expect(s.data.unlocked).toEqual([1]);
    CAMPAIGN.forEach((n, i) => {
      expect(s.open(n), String(n)).toBe(true);
      expect(s.open(SECRET)).toBe(false);
      expect(s.complete(n, 100)).toBe(CAMPAIGN[i + 1] ?? null);
    });
    expect(s.data.finished).toBe(true);
    expect(s.open(SECRET)).toBe(true);
    expect(s.data.news).toEqual([SECRET]);
    expect(s.data.kazan).toBe(false);
    s.unsealed();
    s.visited(SECRET);
    const t = new SaveStore(S);
    expect([t.status, t.data.kazan, t.data.news.length, t.open(SECRET)]).toEqual(['ok', true, 0, true]);
    // Neue Kampagne nimmt Kasan nicht wieder weg
    t.resetCampaign();
    expect([t.open(SECRET), t.data.completed.length]).toEqual([true, 0]);
  });
  it('Zwischenstand in Magadan: wird nicht zu einem in Omsk; eine Zusatznacht folgt der neuen Reihe', () => {
    const s = new SaveStore(
      store(
        JSON.stringify({
          ...FULL,
          completed: [1, 2, 3, 4, 5, 6, 7],
          unlocked: [1, 2, 3, 4, 5, 6, 7, 8],
          current: 8,
          checkpoint: { level: 8, collected: ['l08-p01', 'l08-p02', 'l08-p03'], time: 50 },
          extra: { completed: [11, 12, 13, 14, 15, 16], stats: {}, checkpoint: null },
        }),
      ),
    );
    expect(s.data.checkpoint).toBeNull();
    expect(s.open(ID.omsk)).toBe(true);
    expect(s.data.news).toEqual([ID.omsk]);
    expect(s.open(SECRET)).toBe(false);
    expect(s.open(ID.pripyat)).toBe(true);
    expect(s.open(ID.grozny)).toBe(false);
    expect(s.complete(ID.pripyat, 900)).toBe(ID.grozny);
    expect(s.open(ID.grozny)).toBe(true);
  });
  it('unsinnige und fremde Werte bleiben draussen', () => {
    const d = parseSave(
      JSON.stringify({
        ...freshSave(),
        completed: [1, 8, 17, 99, 11, 'x'],
        unlocked: [7, 20],
        news: [5, 400],
        retired: { completed: [1, 8], stats: { 1: st(1) } },
      }),
    ).data;
    expect(d.completed).toEqual([1]);
    expect(d.unlocked).toEqual([1, 4, 7]);
    expect(d.retired.completed).toEqual([8]);
    expect(d.retired.stats).toEqual({});
    expect(d.news).toEqual([5]);
  });
});
