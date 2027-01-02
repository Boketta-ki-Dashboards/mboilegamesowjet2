import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LAND } from '../../src/audio/director';
import { cues, tale } from '../../src/gameplay/menustory';
import { ITEMS } from '../../src/story/items';

/** Klaenge (Auftrag 0.17, §18): Alles, was das Spiel beim Namen nennt, liegt auch in einem Klangpaket */
const DIR = 'public/assets/audio',
  have = new Set<string>();
for (const f of readdirSync(DIR)) {
  if (/^sfx\d?\.json$/.test(f)) Object.keys(JSON.parse(readFileSync(join(DIR, f), 'utf8')) as object).forEach((k) => have.add(k));
  else if (f.endsWith('.mp3')) have.add(f.slice(0, -4));
}
const walk = (d: string): string[] =>
  readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.ts') ? [join(d, e.name)] : [],
  );
describe('Klaenge', () => {
  it('jeder feste Name hinter play, clip und loop ist vorhanden; jeder zusammengesetzte hat mindestens einen Treffer', () => {
    const lost: string[] = [];
    for (const f of walk('src')) {
      const s = readFileSync(f, 'utf8');
      for (const m of s.matchAll(/(?:audio|\bA)\.(?:play|clip|loop)\(\s*'([a-z0-9_]+)'(\s*\+)?/g)) {
        const ok = m[2] ? [...have].some((k) => k.startsWith(m[1])) : have.has(m[1]);
        if (!ok && !existsSync(join(DIR, 'voice', m[1] + '.mp3'))) lost.push(`${f}: ${m[1]}`);
      }
    }
    expect(lost).toEqual([]);
  });
  it('jeder Gegenstand der Tasche klingt beim Gebrauch nach sich selbst', () => {
    // Die Sicherung wird in den Kasten gesetzt, nicht aus der Hand verbraucht
    for (const id of ITEMS) expect(have.has(id === 'fuse' ? 'fuse_in' : 'use_' + id), id).toBe(true);
  });
  it('Menuegeschichte, Zielerfassung, Hindernisse und neue Staedte sind vertont', () => {
    for (let n = 0; n < 40; n++) for (const c of cues(tale(n))) expect(have.has(c.id), c.id).toBe(true);
    for (const id of ['tgt_slide', 'tgt_lock', 'tgt_rip', 'tgt_ok', 'stamp', 'page_0', 'page_1']) expect(have.has(id), id).toBe(true);
    for (const id of [
      'top_wood',
      'top_metal',
      'top_glass',
      'top_light',
      'kick_wood',
      'scrape',
      'burst_door',
      'body_fall',
      'phone_rip',
      'phone_smash',
    ])
      expect(have.has(id), id).toBe(true);
    for (const l of Object.values(LAND)) for (const id of l) expect(have.has(id), id).toBe(true);
  });
  it('die Zeitmarken liegen in ihrem Paket und ueberschneiden sich nicht', () => {
    for (const f of readdirSync(DIR).filter((q) => /^sfx\d?\.json$/.test(q))) {
      const J = Object.values(JSON.parse(readFileSync(join(DIR, f), 'utf8')) as Record<string, [number, number]>).sort(
        (a, b) => a[0] - b[0],
      );
      for (let i = 1; i < J.length; i++) expect(J[i][0], `${f} ${i}`).toBeGreaterThanOrEqual(J[i - 1][0] + J[i - 1][1] - 0.002);
    }
  });
});
