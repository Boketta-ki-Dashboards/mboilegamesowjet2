/** Kurzfassung je Stadt fuer die Missionsakte (Datum, Titel, Lagebild), damit der Atlas keine Karte laden muss: npx tsx tools/brief.ts */
import { writeFileSync } from 'node:fs';
import { entry } from '../src/levels';

const out: Record<number, unknown> = {};
for (let n = 1; n <= 18; n++) {
  const d = await entry(n)!.load();
  out[n] = { date: d.date, title: d.title, text: d.intro };
}
writeFileSync('src/levels/brief.json', JSON.stringify(out, null, 1) + '\n');
