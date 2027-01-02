import { CAMPAIGN, ID, SECRET } from '../../src/levels/order';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LEVELS } from '../../src/levels';
import { posterId } from '../../src/gameplay/progress';
import { POSTERS } from '../../src/posters/registry';
import { contrast, groundOf, sloganInk } from '../../src/posters/art';
import { STR } from '../../src/i18n/strings';

describe('Inhalte', () => {
  it('108 Plakate (elf Kapitel und Magadans archivierte neun) mit eindeutiger ID, eindeutigem russischem Text und Eintraegen in drei Sprachen', () => {
    expect(POSTERS).toHaveLength(108);
    expect(new Set(POSTERS.map((p) => p.id)).size).toBe(108);
    for (const l of [...CAMPAIGN, SECRET, ID.magadan])
      for (let n = 1; n <= 9; n++) expect(POSTERS.some((p) => p.id === posterId(l, n))).toBe(true);
    for (const p of POSTERS) for (const v of Object.values(p.title)) expect(v.trim().length).toBeGreaterThan(1);
    expect(new Set(POSTERS.map((p) => p.title.ru)).size).toBe(108);
  });
  it('jede Losung hebt sich vom Grund ab', () => {
    for (const p of POSTERS) expect(contrast(sloganInk(p.spec), groundOf(p.spec)), p.id).toBeGreaterThan(3.9);
  });
  it('zehn Kapitel mit eigener Nummer, Stadt, Titel und Kapitelbild', async () => {
    expect(LEVELS).toHaveLength(10);
    const D = await Promise.all(LEVELS.map((l) => l.load()));
    expect(D.map((d) => d.num)).toEqual([1, 4, 2, 9, 5, 6, 3, 19, 7, 10]);
    expect(new Set(D.map((d) => d.city.ru)).size).toBe(10);
    expect(new Set(D.map((d) => d.night.rule)).size).toBe(10);
    for (const d of D) {
      expect(existsSync(`public/assets/ui/ch${String(d.num).padStart(2, '0')}.webp`)).toBe(true);
      for (const f of [d.city, d.title, d.intro, d.outro, d.exitText, d.mechanicText])
        for (const k of ['de', 'en', 'ru'] as const) expect(f[k].length).toBeGreaterThan(1);
    }
  });
  it('alle Oberflaechentexte liegen in DE, EN und RU vor', () => {
    for (const [k, v] of Object.entries(STR))
      for (const q of ['de', 'en', 'ru'] as const) expect(v[['de', 'en', 'ru'].indexOf(q)], `${k}.${q}`).toBeTruthy();
  });
  it('die CI fuehrt jede Browser-Testdatei aus', () => {
    const ci = readFileSync('.github/workflows/ci.yml', 'utf8'),
      run = [...ci.matchAll(/files: (.+)/g)].flatMap((m) => m[1].trim().split(' '));
    for (const f of readdirSync('tests/e2e').filter((q) => q.endsWith('.spec.ts'))) expect(run).toContain(f.replace('.spec.ts', ''));
  });
});
