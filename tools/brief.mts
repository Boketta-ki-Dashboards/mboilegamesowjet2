/** Kurzfassung je Stadt fuer die Missionsakte (Datum, Titel, Lagebild), damit der Atlas keine Karte laden muss: npx tsx tools/brief.ts */
import { writeFileSync } from 'node:fs';
import { entry } from '../src/levels';
import { MAP_IDS } from '../src/levels/order';

const out: Record<number, unknown> = {};
for (const n of MAP_IDS) {
  const d = await entry(n)!.load();
  out[n] = { date: d.date, title: d.title, text: d.intro };
}
writeFileSync('src/levels/brief.json', JSON.stringify(out, null, 1) + '\n');
