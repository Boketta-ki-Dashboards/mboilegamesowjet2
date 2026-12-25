import { describe, expect, it } from 'vitest';
import { cleanSettings, DEFAULT_KEYS, DEFAULTS, keyConflicts } from '../../src/engine/settings';
import { freshSave, parseSave, SAVE_KEY, SaveStore, SCHEMA, type StorageLike } from '../../src/gameplay/save';

class Mem implements StorageLike {
  m = new Map<string, string>();
  writes = 0;
  fail = false;
  getItem(k: string): string | null {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    if (this.fail) throw new Error('QuotaExceeded');
    this.writes++;
    this.m.set(k, v);
  }
  removeItem(k: string): void {
    this.m.delete(k);
  }
}

describe('Spielstand', () => {
  it('neu: nur Kapitel 1 offen', () => {
    const s = new SaveStore(new Mem());
    expect(s.status).toBe('new');
    expect(s.data.unlocked).toEqual([1]);
    expect(s.hasProgress).toBe(false);
  });
  it('28: Spielstand aus 0.9.0 bleibt vollstaendig nutzbar, neue Felder bekommen Standardwerte', () => {
    const m = new Mem();
    m.m.set(
      SAVE_KEY,
      JSON.stringify({
        schemaVersion: SCHEMA,
        unlocked: [1, 2, 3],
        completed: [1, 2],
        current: 3,
        warned: true,
        archive: ['l01-p01', 'l02-p09'],
        checkpoint: { level: 3, collected: ['l03-p01', 'l03-p02', 'l03-p03'], batteries: [0], time: 120, difficulty: 'easy' },
        stats: { 1: { best: 700, runs: 1, deaths: 2 } },
        settings: { lang: 'ru', quality: 'medium', grain: false, voice: 0.4, keys: { map: 'KeyK' } },
      }),
    );
    const s = new SaveStore(m);
    expect(s.status).toBe('ok');
    expect(s.data).toMatchObject({
      unlocked: [1, 2, 3],
      completed: [1, 2],
      current: 3,
      archive: ['l01-p01', 'l02-p09'],
      warnedGhost: false,
    });
    expect(s.data.checkpoint?.collected).toHaveLength(3);
    expect(s.data.settings).toMatchObject({
      lang: 'ru',
      voice: 0.4,
      grain: false,
      enemy: 1,
      grainAmt: 1,
      calmFlash: false,
      calmCam: false,
    });
    expect(s.data.settings.keys.map).toBe('KeyK');
  });
  it('Abschluss schaltet genau das naechste Kapitel frei, in einem Schreibvorgang', () => {
    const m = new Mem(),
      s = new SaveStore(m);
    expect(s.complete(1, 300)).toBe(2);
    expect(m.writes).toBe(1);
    expect(s.data.unlocked).toEqual([1, 2]);
    const r = new SaveStore(m);
    expect(r.status).toBe('ok');
    expect(r.data.completed).toEqual([1]);
    expect(r.data.current).toBe(2);
    expect(r.data.stats[1]).toEqual({ best: 300, geared: 0, badge: false, runs: 1, deaths: 0 });
  });
  it('Wiederholen verschlechtert Bestzeit und Freischaltung nicht', () => {
    const s = new SaveStore(new Mem());
    s.complete(1, 300);
    s.complete(2, 400);
    s.complete(1, 900);
    expect(s.data.stats[1].best).toBe(300);
    expect(s.data.unlocked).toEqual([1, 2, 3]);
  });
  it('Tod loescht keinen Kampagnenfortschritt', () => {
    const m = new Mem(),
      s = new SaveStore(m);
    s.complete(1, 300);
    s.death(2, 50);
    const r = new SaveStore(m).data;
    expect(r.unlocked).toEqual([1, 2]);
    expect(r.stats[2].deaths).toBe(1);
  });
  it('zehn Kapitel ergeben genau ein Kampagnenende', () => {
    const s = new SaveStore(new Mem());
    for (let n = 1; n <= 9; n++) expect(s.complete(n, 100)).toBe(n + 1);
    expect(s.data.finished).toBe(false);
    expect(s.complete(10, 100)).toBeNull();
    expect(s.data.finished).toBe(true);
    expect(s.data.completed).toHaveLength(10);
  });
  it('beschaedigte Daten: sauberer Start, Original wird gesichert', () => {
    for (const raw of ['{kaputt', '[]', '42', 'null', '"x"']) {
      const m = new Mem();
      m.m.set(SAVE_KEY, raw);
      const s = new SaveStore(m);
      expect(s.status).toBe('corrupt');
      expect(s.data.unlocked).toEqual([1]);
      expect(m.getItem(SAVE_KEY + '.broken')).toBe(raw);
    }
  });
  it('unsinnige Feldwerte werden verworfen, gueltige behalten', () => {
    const { data, status } = parseSave(
      JSON.stringify({
        schemaVersion: SCHEMA,
        unlocked: [1, 2, 99, -4, 'x', 2.5],
        completed: [1],
        current: 77,
        archive: ['l01-p01', 'l01-p01', 'l99-p01', 5],
        playTime: -9,
        finished: true,
        stats: { 1: { best: 'a', runs: 2, deaths: 1 }, 50: {} },
      }),
    );
    expect(status).toBe('ok');
    expect(data.unlocked).toEqual([1, 2]);
    expect(data.archive).toEqual(['l01-p01']);
    expect(data.playTime).toBe(0);
    expect(data.finished).toBe(false);
    expect(data.stats).toEqual({ 1: { best: 0, geared: 0, badge: false, runs: 2, deaths: 1 } });
    expect(data.unlocked).toContain(data.current);
  });
  it('migriert Schema 1 und lehnt neuere Schemata ab', () => {
    const a = parseSave(JSON.stringify({ schemaVersion: 1, unlockedLevelIds: ['l01', 'l02', 'l03'], completedLevelIds: ['l01', 'l02'] }));
    expect(a.status).toBe('migrated');
    expect(a.data.schemaVersion).toBe(SCHEMA);
    expect(a.data.unlocked).toEqual([1, 2, 3]);
    expect(parseSave(JSON.stringify({ schemaVersion: SCHEMA + 1 })).status).toBe('corrupt');
  });
  it('Kontrollpunkt nur mit mindestens einer vollen Dreiergruppe und offenem Kapitel', () => {
    const cp = (level: number, collected: string[]): unknown => ({
      ...freshSave(),
      checkpoint: { level, collected, batteries: [0, 'x'], time: 5 },
    });
    expect(parseSave(JSON.stringify(cp(1, ['l01-p01', 'l01-p02', 'l01-p03']))).data.checkpoint).toMatchObject({ level: 1, batteries: [0] });
    expect(parseSave(JSON.stringify(cp(1, ['l01-p01']))).data.checkpoint).toBeNull();
    expect(parseSave(JSON.stringify(cp(5, ['l05-p01', 'l05-p02', 'l05-p03']))).data.checkpoint).toBeNull();
  });
  it('ohne oder mit vollem Speicher bleibt das Spiel spielbar', () => {
    const a = new SaveStore(null);
    expect(a.persistent).toBe(false);
    expect(a.complete(1, 10)).toBe(2);
    const m = new Mem(),
      b = new SaveStore(m);
    m.fail = true;
    expect(b.complete(1, 10)).toBe(2);
    expect(b.persistent).toBe(false);
    m.fail = false;
    expect(b.write()).toBe(true);
    expect(b.persistent).toBe(true);
  });
  it('Neue Kampagne behaelt Einstellungen', () => {
    const s = new SaveStore(new Mem());
    s.data.settings.fov = 90;
    s.complete(1, 10);
    s.resetCampaign();
    expect(s.data.unlocked).toEqual([1]);
    expect(s.data.settings.fov).toBe(90);
  });
});

describe('Einstellungen', () => {
  it('begrenzt Zahlen, verwirft falsche Typen und Unbekanntes', () => {
    const s = cleanSettings({
      fov: 400,
      master: -3,
      lang: 'xx',
      quality: 'ultra',
      grain: 'ja',
      sens: NaN,
      boese: 1,
      keys: { map: 'Tab', jump: 'Space' },
    });
    expect(s.fov).toBe(95);
    expect(s.master).toBe(0);
    expect(s.lang).toBe(DEFAULTS.lang);
    expect(s.quality).toBe('ultra');
    expect(s.grain).toBe(true);
    expect(s.sens).toBe(1);
    expect(s).not.toHaveProperty('boese');
    expect(s.keys.map).toBe('Tab');
    expect(s.keys).not.toHaveProperty('jump');
  });
  it('Standardbelegung ist konfliktfrei, Konflikte werden erkannt', () => {
    expect(keyConflicts(DEFAULT_KEYS)).toEqual([]);
    expect(keyConflicts({ ...DEFAULT_KEYS, map: 'KeyF' }).sort()).toEqual(['light', 'map']);
  });
  it('veraendert die Standardwerte nie', () => {
    const a = cleanSettings(null);
    a.keys.map = 'KeyX';
    expect(DEFAULT_KEYS.map).toBe('KeyM');
    expect(cleanSettings(null).keys.map).toBe('KeyM');
  });
});
