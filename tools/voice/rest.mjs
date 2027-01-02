// Reststimmen: Trockenlauf ohne jede Verbindung. Zeigt Zeilen, Rollen, Zeichen und Dopplungen mit dem Bestand.
//   node tools/voice/rest.mjs              Liste auf dem Bildschirm
//   node tools/voice/rest.mjs --tabelle    schreibt docs/RESTSTIMMEN.md
import { readFileSync, writeFileSync } from 'node:fs';
const read = (p) => JSON.parse(readFileSync(p, 'utf8')),
  R = read('tools/voice/reststimmen.json').zeilen,
  V = read('tools/voice/voices.json').voices,
  have = new Map(read('src/story/lines.json').lines.map((l) => [l.ru.toLowerCase().replace(/[^а-яё]/g, ''), l.id])),
  sum = {};
for (const r of R) {
  const n = [...r.ru].length,
    same = have.get(r.ru.toLowerCase().replace(/[^а-яё]/g, ''));
  (sum[r.prio] ??= [0, 0])[0]++;
  sum[r.prio][1] += n;
  console.log(
    `${r.id}  P${r.prio}  ${r.rolle.padEnd(8)} ${V[r.rolle] ? 'Stimme vorhanden' : 'Stimme offen    '} ${String(n).padStart(3)} Z.  ${r.ru}${same ? `   (gleich wie ${same})` : ''}`,
  );
}
for (const [p, [n, c]] of Object.entries(sum)) console.log(`Vorrang ${p}: ${n} Zeilen, ${c} Zeichen`);
console.log(`Zusammen ${R.length} Zeilen, ${R.reduce((a, r) => a + [...r.ru].length, 0)} Zeichen. Nichts gesendet.`);
if (process.argv.includes('--tabelle')) {
  const all = R.reduce((a, r) => a + [...r.ru].length, 0),
    esc = (t) => String(t ?? '').replace(/\|/g, '/'),
    T = [
      '# Noch fehlende russische Aufnahmen',
      '',
      'Erzeugt mit `node tools/voice/rest.mjs --tabelle` aus `tools/voice/reststimmen.json`. **Nichts davon ist gesendet, nichts davon hat etwas gekostet.** Erst nach einer eigenen Freigabe wird erzeugt.',
      '',
      `**${R.length} Zeilen, ${all.toLocaleString('de-DE')} Zeichen.** Mit dem eingestellten Modell \`eleven_multilingual_v2\` rechnet ElevenLabs einen Credit je Zeichen, also voraussichtlich **${all.toLocaleString('de-DE')} Credits**. Aufschläge einzelner Stimmen prüft der Exporter vor dem Versand.`,
      '',
      '| Vorrang | Bedeutung | Zeilen | Zeichen |',
      '| --- | --- | --- | --- |',
      ...Object.entries(sum).map(
        ([p, [n, c]]) =>
          `| ${p} | ${{ 1: 'im Spiel ständig zu hören', 2: 'regelmäßig', 3: 'selten' }[p] ?? ''} | ${n} | ${c.toLocaleString('de-DE')} |`,
      ),
      '',
      'Bis dahin läuft jede dieser Zeilen als Untertitel, teils mit einem Geräusch oder einer computererzeugten Stimme aus 0.9.',
      '',
      '| ID | Russisch | Deutsch | Rolle | Stimmung | Situation | Zeichen | Jetzt im Spiel | Vorrang |',
      '| --- | --- | --- | --- | --- | --- | --- | --- | --- |',
      ...R.map(
        (r) =>
          `| ${r.id} | ${esc(r.ru)} | ${esc(r.de)} | ${r.rolle}${V[r.rolle] ? '' : ' (Stimme noch offen)'} | ${esc(r.regie)} | ${esc(r.wann)} | ${[...r.ru].length} | ${esc(r.ersetzt)} | ${r.prio} |`,
      ),
      '',
    ];
  writeFileSync('docs/RESTSTIMMEN.md', T.join('\n'));
  console.log('docs/RESTSTIMMEN.md geschrieben');
}
