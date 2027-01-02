import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { CITIES17 } from '../../src/story/cities17';
import { CZECH, SHOUT_CS } from '../../src/story/czech';
import { line, LINES } from '../../src/story/lines';
import { SILENT } from '../../src/story/silent';
import { SILENT16 } from '../../src/story/silent16';
import { LINES17 } from '../../src/story/street17';
import { HOME17 } from '../../src/story/tenants17';
import { LINES_N } from '../../src/story/supplement';
import I from '../../public/assets/audio/voice.json';

/** Sprachpakete vor der Freigabe (Auftrag 0.17, §18): vollstaendig, eindeutig, getrennt, und der Trockenlauf sendet nichts */
type L = { id: string; voice: string; ru: string; de: string; en: string; gleich?: string };
const pack = (n: string): { lines: L[]; voices: Record<string, unknown> } =>
    JSON.parse(readFileSync(`tools/voice/pakete/${n}.json`, 'utf8')) as { lines: L[]; voices: Record<string, unknown> },
  clips = I.clips as Record<string, unknown>;
describe('Sprachpakete', () => {
  it('jede Zeile im Spiel ist aufgenommen oder steht in genau einem Paket; Text und Rolle stimmen', () => {
    const P = [...pack('rest').lines, ...pack('ru17').lines, ...pack('karten17').lines],
      by = new Map(P.map((l) => [l.id, l]));
    expect(by.size).toBe(P.length);
    for (const l of [...LINES, ...SILENT, ...SILENT16, ...LINES17, ...HOME17, ...CITIES17, ...LINES_N]) {
      // Nur auf archivierten Karten zu hoeren: wird nicht mehr zur Aufnahme vorgeschlagen
      if (l.id.startsWith('ORD_') || l.id === 'DUR_08') {
        expect(by.has(l.id), l.id).toBe(false);
        continue;
      }
      if (clips[l.id]) {
        expect(by.has(l.id), l.id).toBe(false);
        continue;
      }
      const q = by.get(l.id)!;
      expect(q, l.id).toBeTruthy();
      expect([q.ru, q.voice], l.id).toEqual([l.ru, l.voice]);
      expect(q.de && q.en, l.id).toBeTruthy();
    }
  });
  it('Prag: jede tschechische Fassung hat ihre eigene Kennung, Mischa bleibt beim Russischen', () => {
    const P = pack('cs17'),
      want = [...Object.keys(CZECH).map(line), ...[...LINES17, ...HOME17, ...CITIES17].filter((l) => l.cs && !CZECH[l.id])].filter(
        (l) => l.voice !== 'mischa',
      );
    expect(new Set(P.lines.map((l) => l.id)).size).toBe(P.lines.length);
    expect(P.lines.length).toBe(want.length + Object.keys(SHOUT_CS).length);
    for (const l of want) expect(P.lines.find((q) => q.id === l.id + '_CS')?.ru, l.id).toBe(l.cs);
    // Kein kyrillisches Zeichen, keine russische Stimme
    expect(P.lines.filter((l) => /[\u0400-\u04ff]/.test(l.ru) || !l.voice.startsWith('cs_'))).toEqual([]);
  });
  it.each(['rest', 'ru17', 'karten17', 'cs17'])('Trockenlauf %s: zaehlt, sendet nichts, auch nicht versehentlich', (n) => {
    const P = pack(n),
      todo = P.lines.filter((l) => !l.gleich),
      chars = todo.reduce((a, l) => a + [...l.ru].length, 0),
      run = (...a: string[]): { status: number | null; out: string } => {
        const r = spawnSync('node', ['tools/voice/export.mjs', '--paket', n, ...a], { encoding: 'utf8', env: { PATH: process.env.PATH } });
        return { status: r.status, out: r.stdout + r.stderr };
      },
      dry = run();
    expect(dry.status).toBe(0);
    expect(dry.out).toContain(`davon zu bezahlen: ${todo.length} mit ${chars} Zeichen`);
    expect(dry.out).toContain('Trockenlauf: nichts gesendet.');
    // Ohne Zugang, Auswahl und Obergrenze kommt kein Versand zustande
    expect(run('--send').status).not.toBe(0);
  });
});
