// Erzeugt docs/ASSET_LICENSES.md und public/assets/manifest.json aus tools/asset-sources.json.
// Aufruf: node tools/asset-register.mjs [--check]   (--check: nur vergleichen, nichts schreiben)
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = 'public/assets';
const S = JSON.parse(readFileSync('tools/asset-sources.json', 'utf8'));
const walk = (d) =>
  readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(d, e.name)) : [relative(ROOT, join(d, e.name)).replaceAll('\\', '/')],
  );

const CLIPS = JSON.parse(readFileSync(join(ROOT, 'audio/voice.json'), 'utf8')).clips,
  CAST = JSON.parse(readFileSync('tools/voice/casting.json', 'utf8')).rollen;
const voice = (id) => {
  const c = CLIPS[id];
  return c
    ? { source: S.voices.url, author: `ElevenLabs, Stimme „${CAST[c.voice].wahl.name}“`, license: S.voices.license, note: S.voices.note }
    : null;
};

/** Ordnet einer Datei Herkunft, Urheber und Lizenz zu; null = nicht registriert. */
export function lookup(f) {
  const mh = S.makehuman.files[f];
  if (mh) return { source: S.makehuman.url, author: S.makehuman.author, license: S.makehuman.license };
  const t = /^textures\/(.+)_(diff|nor|arm)\.webp$/.exec(f),
    p = /^models\/props\/(.+)\.glb$/.exec(f),
    q = t ? S.polyhaven.textures[t[1]] : p ? S.polyhaven.props[p[1]] : null;
  if (q) return { source: q.url, author: q.authors.join(', '), license: S.polyhaven.license };
  // Sprachaufnahmen sind weder eigene Arbeit noch frei: eigener Eintrag mit Stimme und Bedingungen
  if (f.startsWith('audio/voice/')) return voice(f.slice(12, -4));
  const o = S.own.items.find(([k]) => f.startsWith(k));
  return o ? { source: 'eigene Arbeit', author: 'Projekt VORKUTA 1976', license: S.own.license, note: o[1] } : null;
}
const TYPE = { webp: 'image/webp', glb: 'model/gltf-binary', mp3: 'audio/mpeg', flac: 'audio/flac', json: 'application/json' };
/** boot: Menue und erster Klick; level: beim Laden eines Kapitels; demand: erst bei Bedarf. */
const priority = (f) =>
  /^audio\/(sfx|audio|mus_waltz|amb_snow)|^ui\/ch01/.test(f) ? 'boot' : /^audio\/(vo_|wh_|mus_finale)|^ui\//.test(f) ? 'demand' : 'level';
export function manifest() {
  return walk(ROOT)
    .filter((f) => f !== 'manifest.json')
    .sort()
    .map((f) => {
      const b = readFileSync(join(ROOT, f));
      return {
        id: f
          .replace(/\.json$/, '.meta')
          .replace(/\.(webp|glb|mp3|flac)$/, '')
          .replaceAll('/', '.'),
        file: f,
        type: TYPE[f.split('.').pop()] ?? 'unbekannt',
        priority: priority(f),
        bytes: statSync(join(ROOT, f)).size,
        sha256: createHash('sha256').update(b).digest('hex').slice(0, 16),
        ...lookup(f),
      };
    });
}
export function register() {
  const L = [],
    row = (...c) => L.push(`| ${c.join(' | ')} |`),
    P = S.polyhaven;
  L.push(
    '# Asset-Register',
    '',
    '> Automatisch erzeugt aus `tools/asset-sources.json` mit `npm run assets:register`. Nicht von Hand ändern.',
    '',
  );
  L.push(
    'Alle fremden Inhalte im Spiel stehen unter CC0, MIT oder OFL, ausgenommen die Sprachaufnahmen: Für sie gelten die Bedingungen von ElevenLabs. Es wurden keine Inhalte ohne klare Lizenz verwendet.',
    '',
  );
  L.push('## Sprachaufnahmen (ElevenLabs)', '', S.voices.text, '');
  row('Datei', 'Rolle', 'Stimme');
  row('---', '---', '---');
  for (const [id, c] of Object.entries(CLIPS)) row(`\`audio/voice/${id}.mp3\``, c.voice, CAST[c.voice].wahl.name);
  L.push('');
  L.push(
    '## Plakate',
    '',
    'Alle 90 Plakate und die Mosaike sind **eigene, für dieses Projekt gezeichnete Entwürfe** (`src/posters/art.ts`, `src/posters/registry.ts`). Es sind keine historischen Originale und keine Reproduktionen. Der Verlagsname «Заря», die Jahreszahlen und die Archivtexte sind erfunden.',
    '',
  );
  L.push('## Texturen (Poly Haven)', '', `Lizenz: [CC0 1.0](${P.licenseUrl}). Änderungen: ${P.changes}.`, '');
  row('ID', 'Name', 'Urheber', 'Quelle');
  row('---', '---', '---', '---');
  for (const [k, v] of Object.entries(P.textures)) row(`\`${k}\``, v.name, v.authors.join(', '), v.url);
  L.push('', '## Requisiten (Poly Haven)', '', 'Gleiche Lizenz und Bearbeitung wie oben.', '');
  row('ID', 'Name', 'Urheber', 'Quelle');
  row('---', '---', '---', '---');
  for (const [k, v] of Object.entries(P.props)) row(`\`${k}\``, v.name, v.authors.join(', '), v.url);
  L.push(
    '',
    '## Figuren (MakeHuman)',
    '',
    `Urheber: ${S.makehuman.author}. Lizenz: CC0 1.0. Quelle: ${S.makehuman.url}. Werkzeug: ${S.makehuman.tool}.`,
    '',
  );
  row('Datei', 'Bearbeitung');
  row('---', '---');
  for (const [k, v] of Object.entries(S.makehuman.files)) row(`\`${k}\``, v);
  L.push(
    '',
    '## Geräusche (OpenGameArt)',
    '',
    'Alle Sammlungen stehen unter CC0 1.0. Geschnitten, gefiltert, normalisiert und in `audio/sfx.flac` zusammengefasst.',
    '',
  );
  row('Sammlung', 'Urheber', 'Verwendung');
  row('---', '---', '---');
  for (const o of S.opengameart) row(`[${o.id}](${o.url})`, o.author, o.use);
  L.push('', '## Eigene Inhalte', '');
  row('Datei oder Präfix', 'Beschreibung');
  row('---', '---');
  for (const [k, v] of S.own.items) row(`\`${k}\``, v);
  L.push(
    '',
    'Statuen, Gebäude, Straßen, Schilder, Banner, Schneefall und alle übrigen Bauteile entstehen zur Laufzeit aus eigenem Code (`src/world`, `src/levels`).',
    '',
  );
  L.push('## Software im ausgelieferten Spiel', '');
  row('Paket', 'Lizenz', 'Quelle');
  row('---', '---', '---');
  for (const r of S.software) row(...r);
  return L.join('\n') + '\n';
}
if (process.argv[1]?.endsWith('asset-register.mjs')) {
  const out = [
    ['docs/ASSET_LICENSES.md', register()],
    [`${ROOT}/manifest.json`, JSON.stringify(manifest(), null, 1) + '\n'],
  ];
  if (process.argv.includes('--check')) {
    const old = out.filter(([f, t]) => !existsSync(f) || readFileSync(f, 'utf8') !== t).map(([f]) => f);
    if (old.length) {
      console.error('Veraltet, bitte `npm run assets:register` ausfuehren: ' + old.join(', '));
      process.exit(1);
    }
  } else for (const [f, t] of out) writeFileSync(f, t);
  console.log(`Register: ${out[1][1].split('"file"').length - 1} Dateien`);
}
