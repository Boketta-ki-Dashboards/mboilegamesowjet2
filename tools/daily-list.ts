/** Alltagsgegenstaende: prueft, ob alle 50 im Spiel stehen, und schreibt docs/ALLTAG.md. npx tsx tools/daily-list.ts [--write] */
import { writeFileSync } from 'node:fs';
import { LEVELS } from '../src/levels';
import { buildLevel } from '../src/levels/types';
import { DAILY, SCENES, type Placed } from '../src/world/daily';
const all: { city: string; num: number; p: Placed; zone: string }[] = [],
  miss: string[] = [];
for (const e of LEVELS) {
  const L = buildLevel(await e.load());
  for (const p of L.b.daily) all.push({ city: e.city.de, num: e.num, p, zone: p.zone ? (L.b.zones[p.zone]?.name ?? '') : '' });
  for (const s of SCENES[e.num])
    for (const id of s.ids) if (!L.b.daily.some((q) => q.id === id)) miss.push(`${e.city.de}: ${id} ${DAILY[id - 1].name} (${s.kind})`);
}
const none = DAILY.filter((d) => !all.some((q) => q.p.id === d.id));
console.log(`${all.length} Gegenstaende gesetzt, ${50 - none.length} von 50 verschiedenen; nicht untergebracht: ${miss.length}`);
miss.forEach((m) => console.log('  ' + m));
if (process.argv.includes('--write')) {
  const K = { hof: 'Hof', eingang: 'Eingang', betrieb: 'Betrieb', innen: 'Innenraum' },
    n = (v: number): string => v.toFixed(1).replace('.', ','),
    A = { water: 'Kopeke einwerfen, einmal je Lauf', arrow: 'Pfeil umstellen', radio: 'einschalten, einmal je Lauf' };
  let t = `# Fünfzig Alltagsgegenstände\n\nErzeugt mit \`npx tsx tools/daily-list.ts --write\`. Alle Modelle sind Eigenbau im Code (\`src/world/kit-daily.ts\`), ohne fremde Vorlagen und ohne zusätzliche Lizenz. Die Oberflächen nutzen die vorhandenen CC0-Texturen aus [ASSET_LICENSES.md](ASSET_LICENSES.md).\n\nMaße in Metern (Breite × Tiefe × Höhe). Ort: Kartenkoordinaten, Osten positiv, Norden negativ.\n\n**Bestand:** Bei neun Einträgen gab es vorher schon etwas derselben Art. Dort ist das Modell eine zusätzliche, neu gebaute Ausführung.\n\n| Nr. | Gegenstand | Maße | Kollision | Interaktion | Wo zu sehen |\n| --- | --- | --- | --- | --- | --- |\n`;
  for (const d of DAILY) {
    const W = all
      .filter((q) => q.p.id === d.id)
      .map((q) => `${q.city}, ${K[q.p.scene]}${q.zone ? ` „${q.zone}“` : ''} (${n(q.p.x)} / ${n(q.p.z)})`);
    t += `| ${String(d.id).padStart(2, '0')} | ${d.name}${d.extra ? ` – ${d.extra}` : ''} | ${d.size.map(n).join(' × ')} | ${d.solid ? 'fest' : 'keine, hängt oder ist schmal'} | ${d.act ? A[d.act] : '–'} | ${W.join('; ') || 'fehlt'} |\n`;
  }
  t += `\n## Drei neue Orte je Stadt\n\n| Stadt | Hof | Eingang | Betrieb | Innen |\n| --- | --- | --- | --- | --- |\n`;
  for (const e of LEVELS) {
    const c = (k: string): string =>
      all
        .filter((q) => q.num === e.num && q.p.scene === k)
        .map((q) => DAILY[q.p.id - 1].name.replace(/ (mit|aus|auf|unter|zum|zur) .*/, ''))
        .join(', ') || '–';
    t += `| ${e.city.de} | ${c('hof')} | ${c('eingang')} | ${c('betrieb')} | ${c('innen')} |\n`;
  }
  writeFileSync('docs/ALLTAG.md', t);
}
process.exit(none.length ? 1 : 0);
