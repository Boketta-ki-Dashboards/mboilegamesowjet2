/**
 * Sprachpakete, die auf eine eigene Freigabe warten. Rechnet nur, sendet nichts:
 *   npx tsx tools/voice/pakete.mts
 * schreibt tools/voice/pakete/{rest,ru17,karten17,cs17}.json und docs/SPRACHPAKETE.md.
 *   rest  noch fehlende Zeilen bis 0.16 (tools/voice/reststimmen.json)
 *   ru17  neue russische Zeilen seit 0.17
 *   karten17  Jekaterinburg, Omsk, Kasan und Prypjat (Nachtrag 0.17)
 * Zeilen archivierter Staedte (Magadan, Ordschonikidse) bleiben im Spiel, werden aber nicht mehr zur Aufnahme vorgeschlagen.
 *   cs17  tschechische Fassungen fuer Prag
 * Probe mit dem echten Exporter, weiterhin ohne Versand: node tools/voice/export.mjs --paket ru17
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { CITIES17 } from '../../src/story/cities17';
import { CZECH, SHOUT_CS } from '../../src/story/czech';
import { line, LINES, type Line } from '../../src/story/lines';
import { LINES17 } from '../../src/story/street17';
import { LINES_N } from '../../src/story/supplement';
import { HOME17 } from '../../src/story/tenants17';

interface Out {
  id: string;
  voice: string;
  /** Gesprochener Text; im tschechischen Paket die tschechische Fassung */ ru: string;
  de: string;
  en: string;
  /** Dieselben Worte liegen in derselben Rolle schon als Aufnahme vor */ gleich?: string;
}
const read = <T,>(p: string): T => JSON.parse(readFileSync(p, 'utf8')) as T,
  R = read<{ zeilen: { id: string; rolle: string; ru: string; de: string; en: string }[] }>('tools/voice/reststimmen.json').zeilen,
  V = read<{ voices: Record<string, string> }>('tools/voice/voices.json').voices,
  bare = (t: string): string => t.toLowerCase().replace(/[^\p{L}]/gu, ''),
  known = new Map(LINES.map((l) => [l.voice + bare(l.ru), l.id])),
  twin = (l: Out): Out => {
    const q = known.get(l.voice + bare(l.ru));
    return q ? { ...l, gleich: q } : l;
  },
  russian = (l: Line): Out => twin({ id: l.id, voice: l.voice, ru: l.ru, de: l.de, en: l.en }),
  /** Nur auf Karten zu hoeren, die nicht mehr gespielt werden */
  shelved = (id: string): boolean => id.startsWith('ORD_') || id === 'DUR_08',
  fresh = [...LINES17, ...HOME17, ...CITIES17].filter((l) => !shelved(l.id)),
  /** Rollen mit tschechischer Muttersprache: eigenes Casting, darum eigene Namen */
  cs = (v: string): string => 'cs_' + v,
  prague: Out[] = [
    ...[...Object.keys(CZECH).map(line), ...fresh.filter((l) => l.cs && !CZECH[l.id])]
      .filter((l) => l.voice !== 'mischa')
      .map((l) => ({ id: l.id + '_CS', voice: cs(l.voice), ru: l.cs!, de: l.de, en: l.en })),
    ...Object.entries(SHOUT_CS).map(([, t], i) => ({
      id: `RUF_0${i + 1}_CS`,
      voice: cs('miliz'),
      ru: t,
      de: 'Ruf oder Funk der Streife',
      en: 'Patrol shout or radio',
    })),
  ],
  PACK: Record<string, { name: string; lines: Out[] }> = {
    rest: {
      name: 'Reststimmen bis 0.16',
      lines: R.filter((l) => !shelved(l.id)).map((l) => twin({ id: l.id, voice: l.rolle, ru: l.ru, de: l.de, en: l.en })),
    },
    ru17: { name: 'Neue russische Zeilen seit 0.17', lines: fresh.map(russian) },
    karten17: { name: 'Jekaterinburg, Omsk, Kasan und Prypjat', lines: LINES_N.map(russian) },
    cs17: { name: 'Tschechische Zeilen fuer Prag', lines: prague },
  },
  len = (t: string): number => [...t].length,
  n = (x: number): string => x.toLocaleString('de-DE');
mkdirSync('tools/voice/pakete', { recursive: true });
const T = [
  '# Sprachpakete vor der Freigabe',
  '',
  'Erzeugt mit `npx tsx tools/voice/pakete.mts`. **Nichts davon ist gesendet, nichts davon hat etwas gekostet.** Jedes Paket braucht eine eigene Freigabe.',
  '',
  'Das eingestellte Modell `eleven_multilingual_v2` rechnet einen Credit je Zeichen. Aufschläge einzelner Stimmen prüft der Exporter unmittelbar vor dem Versand und bricht dann ab.',
  '',
  '| Paket | Inhalt | Zeilen | schon vorhanden | zu sprechen | Zeichen = geschätzte Credits |',
  '| --- | --- | --- | --- | --- | --- |',
];
let all = 0,
  allN = 0;
for (const [id, p] of Object.entries(PACK)) {
  const todo = p.lines.filter((l) => !l.gleich),
    c = todo.reduce((a, l) => a + len(l.ru), 0);
  all += c;
  allN += todo.length;
  writeFileSync(
    `tools/voice/pakete/${id}.json`,
    JSON.stringify(
      {
        name: p.name,
        voices: Object.fromEntries(
          [...new Set(p.lines.map((l) => l.voice))].filter((v) => !V[v]).map((v) => [v, { de: v + ': noch ohne Stimme' }]),
        ),
        lines: p.lines,
      },
      null,
      1,
    ) + '\n',
  );
  T.push(`| \`${id}\` | ${p.name} | ${p.lines.length} | ${p.lines.length - todo.length} | ${todo.length} | ${n(c)} |`);
  console.log(`${id}: ${todo.length} Zeilen, ${c} Zeichen, ${p.lines.length - todo.length} schon als Aufnahme vorhanden`);
}
T.push(`| **zusammen** | | | | **${allN}** | **${n(all)}** |`, '');
for (const [id, p] of Object.entries(PACK)) {
  const by = new Map<string, Out[]>();
  for (const l of p.lines) by.set(l.voice, [...(by.get(l.voice) ?? []), l]);
  T.push(`## \`${id}\`: ${p.name}`, '', '| Rolle | Stimme | Zeilen | Zeichen |', '| --- | --- | --- | --- |');
  for (const [v, L] of [...by].sort((a, b) => b[1].length - a[1].length)) {
    const q = L.filter((l) => !l.gleich);
    T.push(
      `| ${v} | ${V[v] ? 'vorhanden' : 'offen, braucht erst ein Casting'} | ${q.length} | ${n(q.reduce((a, l) => a + len(l.ru), 0))} |`,
    );
  }
  T.push('', `Trockenlauf: \`node tools/voice/export.mjs --paket ${id}\``, '');
  const same = p.lines.filter((l) => l.gleich);
  if (same.length)
    T.push('Gleicher Text in gleicher Rolle liegt schon vor: ' + same.map((l) => `${l.id} = ${l.gleich}`).join(', ') + '.', '');
}
T.push(
  '## So geht es nach einer Freigabe weiter',
  '',
  '1. Paket nennen, zum Beispiel „ru17 freigeben“, mit Obergrenze in Zeichen.',
  '2. Der Exporter prüft Modell, Stimmen und Preis und sendet nur dieses Paket.',
  '3. Die Dateien landen neben den 176 vorhandenen Aufnahmen. Keine davon wird überschrieben.',
  '4. Das Spiel benutzt jede Aufnahme von selbst, sobald sie in `voice.json` steht. Bis dahin laufen die Untertitel allein.',
  '',
  'Für `cs17` fehlen noch Stimmen: Die acht ausgewählten sprechen Russisch als Muttersprache. Ein tschechisches Casting kostet keine Credits, solange nur die Hörbeispiele des Dienstes angehört werden.',
  '',
);
writeFileSync('docs/SPRACHPAKETE.md', T.join('\n'));
console.log(`Zusammen ${allN} Zeilen, ${all} Zeichen. Nichts gesendet. docs/SPRACHPAKETE.md geschrieben`);
