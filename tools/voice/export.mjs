// Sprachexport fuer ElevenLabs. Laeuft nur in einer geschuetzten Umgebung, nie im Browser.
//
//   node tools/voice/export.mjs                 Trockenlauf: zeigt neue Zeilen und Zeichen, sendet nichts
//   node tools/voice/export.mjs --sample        Trockenlauf fuer eine kurze Hoerprobe (eine Zeile je Stimme)
//   node tools/voice/export.mjs --send --max-chars 400 [--sample]
//
// Gesendet wird nur, wenn alle drei Bedingungen erfuellt sind: --send, eine Obergrenze --max-chars, die nicht ueberschritten
// wird, und ELEVENLABS_API_KEY als geschuetztes Secret. Der Schluessel wird nie ausgegeben oder gespeichert.
// Die Stimmen-Kennungen stehen in tools/voice/voices.json (keine Geheimnisse). Vorhandene Clips mit gleicher Pruefsumme aus
// Text, Stimme, Modell und Einstellungen werden nicht erneut erzeugt.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2),
  has = (f) => args.includes(f),
  val = (f) => (args.includes(f) ? args[args.indexOf(f) + 1] : undefined),
  OUT = process.env.VOICE_OUT ?? 'public/assets/audio/voice',
  INDEX = process.env.VOICE_INDEX ?? 'public/assets/audio/voice.json',
  M = JSON.parse(readFileSync('src/story/lines.json', 'utf8')),
  V = JSON.parse(readFileSync('tools/voice/voices.json', 'utf8')),
  have = existsSync(INDEX) ? JSON.parse(readFileSync(INDEX, 'utf8')) : { clips: {} };

export const settings = (v) => ({ stability: v.stability, similarity_boost: 0.8, style: v.style, use_speaker_boost: true, speed: v.speed });
export const hash = (l, v, id, model) =>
  createHash('sha256')
    .update(JSON.stringify([l.ru, id, model, settings(v)]))
    .digest('hex')
    .slice(0, 16);

const plan = M.lines.map((l) => {
  const v = M.voices[l.voice],
    id = V.voices[l.voice] ?? '',
    h = hash(l, v, id, V.model);
  return { l, v, id, h, fresh: have.clips[l.id]?.hash !== h || !existsSync(join(OUT, l.id + '.mp3')) };
});
let todo = plan.filter((p) => p.fresh);
if (has('--sample')) todo = [...new Map(todo.map((p) => [p.l.voice, p])).values()];
const only = val('--only')?.split(',');
if (only) todo = todo.filter((p) => only.includes(p.l.id));
const chars = todo.reduce((a, p) => a + [...p.l.ru].length, 0);
console.log(`Zeilen im Manifest: ${plan.length}, vorhanden und aktuell: ${plan.length - plan.filter((p) => p.fresh).length}`);
console.log(`Neu zu erzeugen: ${todo.length} Zeilen, ${chars} Zeichen, Modell ${V.model}`);
for (const p of todo)
  console.log(
    `  ${p.l.id.padEnd(12)} ${p.l.voice.padEnd(8)} ${p.id ? 'Stimme gesetzt' : 'STIMME FEHLT '}  ${[...p.l.ru].length} Z.  ${p.l.ru}`,
  );
if (!has('--send')) {
  console.log('Trockenlauf: nichts gesendet.');
  process.exit(0);
}
const max = Number(val('--max-chars')),
  key = process.env.ELEVENLABS_API_KEY;
const stop = (m) => {
  console.error('Abbruch: ' + m);
  process.exit(1);
};
if (!Number.isFinite(max)) stop('--max-chars fehlt. Lege eine Obergrenze fest, bevor etwas Kostenpflichtiges gesendet wird.');
if (chars > max) stop(`${chars} Zeichen liegen ueber der Grenze von ${max}.`);
if (!key) stop('ELEVENLABS_API_KEY ist nicht gesetzt.');
const noVoice = [...new Set(todo.filter((p) => !p.id).map((p) => p.l.voice))];
if (noVoice.length) stop(`In tools/voice/voices.json fehlt die Stimmen-Kennung fuer: ${noVoice.join(', ')}`);
mkdirSync(OUT, { recursive: true });
for (const p of todo) {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(p.id)}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: 'audio/mpeg' },
    body: JSON.stringify({ text: p.l.ru, model_id: V.model, language_code: 'ru', voice_settings: settings(p.v) }),
  });
  // Antworttexte des Dienstes koennen Kontodaten enthalten: nur den Status nennen
  if (!r.ok) stop(`${p.l.id}: Dienst antwortet mit Status ${r.status}`);
  const raw = join(tmpdir(), `v-${p.l.id}.mp3`),
    file = join(OUT, p.l.id + '.mp3');
  writeFileSync(raw, Buffer.from(await r.arrayBuffer()));
  // Stille kuerzen, einheitliche Lautheit, mono, kleine Datei
  execFileSync('ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    '-i',
    raw,
    '-af',
    'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.12,areverse,loudnorm=I=-18:TP=-1.5:LRA=9',
    '-ac',
    '1',
    '-ar',
    '44100',
    '-b:a',
    '64k',
    file,
  ]);
  rmSync(raw, { force: true });
  const dur = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString());
  have.clips[p.l.id] = { hash: p.h, dur: Math.round(dur * 100) / 100, voice: p.l.voice };
  writeFileSync(INDEX, JSON.stringify(have, null, 1) + '\n');
  console.log(`  ✓ ${p.l.id} ${dur.toFixed(1)} s`);
}
console.log(`Fertig: ${todo.length} Clips. Jetzt "npm run assets:register" ausfuehren und jede Zeile anhoeren.`);
