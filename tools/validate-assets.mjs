// Prueft alle ausgelieferten Dateien: Herkunft, Verweise aus dem Code, Groessen, Modelle. Aufruf: npm run validate:assets
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { getBounds } from '@gltf-transform/functions';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import { manifest, register } from './asset-register.mjs';

const R = 'public/assets',
  errors = [],
  E = (m) => errors.push(m),
  MB = 1048576;
const list = manifest();
// 1. Jede Datei hat Herkunft und Lizenz; Register und Manifest sind aktuell
for (const a of list) if (!a.license) E(`ohne Lizenzeintrag: ${a.file}`);
if (!existsSync(`${R}/manifest.json`) || readFileSync(`${R}/manifest.json`, 'utf8') !== JSON.stringify(list, null, 1) + '\n')
  E('manifest.json veraltet (npm run assets:register)');
if (readFileSync('docs/ASSET_LICENSES.md', 'utf8') !== register()) E('docs/ASSET_LICENSES.md veraltet (npm run assets:register)');
if (new Set(list.map((a) => a.id)).size !== list.length) E('doppelte Asset-IDs');
for (const a of list) if (a.type === 'unbekannt') E(`unbekannter Dateityp: ${a.file}`);
const twins = Map.groupBy(list, (a) => a.sha256);
for (const g of twins.values()) if (g.length > 1) E(`doppelter Inhalt: ${g.map((a) => a.file).join(', ')}`);
// 2. Groessenbudgets
const total = list.reduce((s, a) => s + a.bytes, 0);
// 42 MB seit dem Nachtrag 0.17: 21 gebaute Karten mit eigenen Bildern und Plaenen statt 18
if (total > 42 * MB) E(`Gesamtgroesse ${(total / MB).toFixed(1)} MB > 42 MB`);
for (const a of list) if (a.bytes > 5 * MB) E(`${a.file}: ${(a.bytes / MB).toFixed(1)} MB > 5 MB`);
// 3. Verweise aus dem Quelltext
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const src = walk('src')
  .filter((f) => f.endsWith('.ts'))
  .map((f) => readFileSync(f, 'utf8'))
  .join('\n');
for (const m of src.matchAll(/\bprop\(\s*'([A-Za-z0-9_]+)'/g))
  if (!existsSync(`${R}/models/props/${m[1]}.glb`)) E(`Requisit fehlt: ${m[1]}`);
for (const m of src.matchAll(/\b(?:groundTex|roadTex|paveTex|pathTex|tex):\s*'([a-z0-9_]+)'/g))
  if (!existsSync(`${R}/textures/${m[1]}_diff.webp`)) E(`Textur fehlt: ${m[1]}`);
for (const m of src.matchAll(/https?:\/\/[^\s'"`)]+/g))
  if (!/w3\.org|github\.com|polyhaven\.com|opengameart\.org|makehumancommunity\.org/.test(m[0])) E(`fremde Adresse im Quelltext: ${m[0]}`);
const audio = JSON.parse(readFileSync(`${R}/audio/audio.json`, 'utf8'));
for (const k of Object.keys(audio.loops)) if (!existsSync(`${R}/audio/${k}.mp3`)) E(`Schleife fehlt: ${k}`);
// 4. Bilder und Modelle sind lesbar und im Rahmen
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
await Promise.all(
  list.map(async ({ file }) => {
    try {
      if (file.endsWith('.webp')) {
        const m = await sharp(join(R, file)).metadata();
        if (file.startsWith('textures/') && ((m.width & (m.width - 1)) !== 0 || m.width > 2048))
          E(`${file}: ${m.width}x${m.height} ist keine Zweierpotenz bis 2048`);
      } else if (file.endsWith('.glb')) {
        const d = await io.read(join(R, file)),
          n = d
            .getRoot()
            .listMeshes()
            .flatMap((m) => m.listPrimitives())
            .reduce((s, p) => s + (p.getIndices()?.getCount() ?? 0) / 3, 0),
          // Das Lenin-Denkmal steht am Hauptplatz und wird aus der Naehe gesehen
          max = file.startsWith('characters/')
            ? 70000
            : file.endsWith('statues/lenin.glb')
              ? 26000
              : file.startsWith('models/statues/')
                ? 16000
                : 10000;
        if (n === 0 || n > max) E(`${file}: ${n} Dreiecke (erlaubt 1 bis ${max})`);
        // Massstab: ein Regal von 21 m Hoehe steckte bis 0.9.1 unbemerkt in acht Staedten
        if (file.startsWith('models/props/')) {
          const b = getBounds(d.getRoot().listScenes()[0]),
            z = b.max.map((v, i) => v - b.min[i]);
          if (z[1] > 4 || Math.max(...z) > 6.5) E(`${file}: ${z.map((v) => v.toFixed(2)).join(' x ')} m ist kein glaubhafter Massstab`);
        }
        const J = new Set(
          d
            .getRoot()
            .listSkins()
            .map((k) => k.listJoints().length),
        );
        if (file.startsWith('characters/') && J.size !== 1) E(`${file}: Skelette fehlen oder sind uneinheitlich`);
      }
    } catch (e) {
      E(`${file}: nicht lesbar (${e.message})`);
    }
  }),
);
if (errors.length) {
  console.error(errors.map((e) => '✗ ' + e).join('\n'));
  process.exit(1);
}
console.log(`✓ ${list.length} Dateien, ${(total / MB).toFixed(1)} MB, alle mit Lizenz, lesbar und im Budget`);
