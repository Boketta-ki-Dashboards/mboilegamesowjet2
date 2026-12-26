// Reststimmen: Trockenlauf ohne jede Verbindung. Zeigt Zeilen, Rollen, Zeichen und Dopplungen mit dem Bestand.
//   node tools/voice/rest.mjs
import { readFileSync } from 'node:fs';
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
