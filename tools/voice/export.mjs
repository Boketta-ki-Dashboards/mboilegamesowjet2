// Sprachexport fuer ElevenLabs. Laeuft nur in einer geschuetzten Umgebung, nie im Browser.
//
//   node tools/voice/export.mjs                    Trockenlauf ueber alle neuen Zeilen: zeigt Zeichen und Stimmen, sendet nichts
//   node tools/voice/export.mjs --proben           Trockenlauf fuer die acht Hoerproben
//   node tools/voice/export.mjs --proben --proxy --pruefen   dazu Modell, Stimmen und Preis beim Dienst nachsehen (kostenlos)
//   node tools/voice/export.mjs --regie            zeigt zu jeder Zeile die Sprachregie
//   node tools/voice/export.mjs --paket ru17       Trockenlauf fuer ein noch nicht freigegebenes Paket: rest, ru17 oder cs17
//
//   node tools/voice/export.mjs --proben --proxy --send --max-chars 250     acht Hoerproben, feste Grenze 250 Zeichen
//   node tools/voice/export.mjs --alle --proxy --send --max-chars 4300      alles, was noch fehlt
//
// Gesendet wird nur mit --send, einer Auswahl (--proben, --only, --alle), einer Obergrenze --max-chars und einem Zugang:
// --proxy (Network Secret der Cloud-Umgebung) oder ELEVENLABS_API_KEY (geschuetztes Secret). Unmittelbar davor prueft das
// Programm Modell, Stimmen und Preis; schon ein Aufpreis bricht ab. Der Schluessel wird nie ausgegeben oder gespeichert.
// Jede bezahlte Aufnahme liegt sofort roh in .voice-cache/roh; was mit gleicher Pruefsumme vorliegt, wird nicht noch einmal bezahlt.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { api, ApiError, authMode, ensureProxy } from './api.mjs';
import { verify } from './casting.mjs';
import { check, objections, plan } from './plan.mjs';
import { decode, encode, hasFfmpeg, polish } from './sound.mjs';

/** Zeilen eines Zusatzpakets in derselben Form wie lines.json; Rollen ohne Stimme meldet der Trockenlauf */
function bundle(name) {
  const f = `tools/voice/pakete/${name}.json`;
  if (!/^[a-z0-9]+$/.test(name ?? '') || !existsSync(f)) {
    console.error(`Abbruch: Paket ${name} gibt es nicht. Erzeugen mit: npx tsx tools/voice/pakete.mts`);
    process.exit(1);
  }
  const P = JSON.parse(readFileSync(f, 'utf8')),
    B = JSON.parse(readFileSync('src/story/lines.json', 'utf8'));
  return { voices: { ...B.voices, ...P.voices }, lines: P.lines.filter((l) => !l.gleich) };
}
const args = process.argv.slice(2),
  has = (f) => args.includes(f),
  val = (f) => (has(f) ? args[args.indexOf(f) + 1] : undefined),
  read = (p) => JSON.parse(readFileSync(p, 'utf8')),
  stop = (m) => {
    console.error('Abbruch: ' + m);
    process.exit(1);
  },
  OUT = process.env.VOICE_OUT ?? 'public/assets/audio/voice',
  INDEX = process.env.VOICE_INDEX ?? 'public/assets/audio/voice.json',
  RAW = join(process.env.VOICE_CACHE ?? '.voice-cache', 'roh'),
  /** Zusatzpakete liegen getrennt, damit jedes eine eigene Freigabe braucht */
  paket = val('--paket'),
  M = paket ? bundle(paket) : read('src/story/lines.json'),
  V = read('tools/voice/voices.json'),
  G = read('tools/voice/regie.json'),
  have = existsSync(INDEX) ? read(INDEX) : { clips: {} },
  send = has('--send'),
  look = send || has('--pruefen');

if (paket) {
  G.ton = {};
  // Neue Rollen erben die Sprechweise ihrer russischen Entsprechung; der Ansager spricht ruhig und gleichmaessig
  for (const v of Object.keys(M.voices))
    G.einstellungen[v] ??= G.einstellungen[v.replace(/^cs_/, '')] ?? {
      stability: 0.72,
      similarity: 0.8,
      style: 0.08,
      boost: true,
      speed: 0.94,
    };
}
const { bad, ids } = check(M, G),
  only = val('--only')
    ?.split(',')
    .map((q) => q.trim())
    .filter(Boolean);
if (has('--only') && !only?.length) bad.push('--only braucht eine Liste von Kennungen');
if (paket && has('--proben')) bad.push('--proben gibt es nur fuer das Hauptmanifest');
for (const id of [...(only ?? []), ...(paket ? [] : G.proben)]) if (!ids.has(id)) bad.push(`${id} gibt es nicht`);
if ([has('--proben'), has('--only'), has('--alle')].filter(Boolean).length > 1)
  bad.push('Nur eines von --proben, --only und --alle angeben');
if (bad.length) stop('\n  ' + bad.join('\n  '));
if (look) {
  const a = authMode();
  if (a.error) stop(a.error);
  ensureProxy();
}

const all = plan(M, G, V, (id) => (existsSync(join(OUT, id + '.mp3')) ? have.clips[id]?.hash : undefined)),
  want = has('--proben') ? G.proben : only,
  todo = all.filter((p) => p.fresh && (!want || want.includes(p.l.id))),
  raw = (p) => join(RAW, `${p.l.id}-${p.h}.mp3`),
  pay = todo.filter((p) => !existsSync(raw(p))),
  chars = pay.reduce((a, p) => a + p.chars, 0),
  missing = [...new Set(todo.filter((p) => !p.id).map((p) => p.l.voice))];
console.log(`Zeilen im Manifest: ${all.length}, vorhanden und aktuell: ${all.filter((p) => !p.fresh).length}`);
console.log(`Neu zu erzeugen: ${todo.length} Zeilen, davon zu bezahlen: ${pay.length} mit ${chars} Zeichen, Modell ${V.model}`);
for (const p of todo) {
  const s = p.s;
  console.log(
    `  ${p.l.id.padEnd(11)} ${p.l.voice.padEnd(11)} ${(p.id || 'STIMME FEHLT').padEnd(20)} ${String(p.chars).padStart(3)} Z.  st ${s.stability} äh ${s.similarity_boost} stil ${s.style} tempo ${s.speed}  ${p.l.ru}`,
  );
}
if (missing.length) {
  console.log('Fuer den Versand fehlen in tools/voice/voices.json noch Stimmen-Kennungen:');
  for (const v of missing) console.log(`  ${v.padEnd(11)} ${M.voices[v].de}`);
}
if (has('--regie')) {
  for (const v of new Set(todo.map((p) => p.l.voice))) console.log(`\n${v}: ${G.rollen[v] ?? ''}`);
  for (const p of todo) if (G.zeilen[p.l.id]) console.log(`  ${p.l.id}: ${G.zeilen[p.l.id]}`);
}
try {
  let verified;
  if (look && !missing.length) {
    const roles = new Set(todo.map((p) => p.l.voice));
    verified = await verify(Object.fromEntries(Object.entries(V.voices).filter(([r]) => roles.has(r))), V.model);
    const cost = pay.reduce((a, p) => a + p.chars * (verified.voices[p.l.voice].rate ?? 1) * (verified.model.mult ?? 1), 0);
    console.log(
      `Beim Dienst geprueft: Modell ${verified.model.found && verified.model.ru ? 'verfuegbar, spricht Russisch' : 'NICHT GEEIGNET'}, Faktor ${verified.model.mult}`,
    );
    for (const [r, q] of Object.entries(verified.voices))
      console.log(
        `  ${r.padEnd(11)} ${q.problems.length ? 'PROBLEM: ' + q.problems.join(', ') : `verfuegbar (${q.where}), Faktor ${q.rate}, kein Aufpreis`}`,
      );
    console.log(`Voraussichtlicher Verbrauch: ${cost} Credits`);
  }
  const max = Number(val('--max-chars') ?? NaN),
    no = objections({ chars, max, probe: has('--proben'), scope: has('--proben') || !!only || has('--alle'), missing, verified });
  if (!send) {
    if (has('--proben') && chars > 250) console.log('Achtung: Die Hoerprobe liegt ueber der festen Grenze.');
    console.log('Trockenlauf: nichts gesendet.');
    process.exit(0);
  }
  if (no.length) stop(no.join('\n         '));
  if (!hasFfmpeg()) stop('ffmpeg fehlt. Ohne Nachbearbeitung wird nichts bezahlt.');
  mkdirSync(OUT, { recursive: true });
  mkdirSync(RAW, { recursive: true });
  let spent = 0,
    done = 0;
  for (const p of todo) {
    const r = raw(p);
    if (!existsSync(r)) {
      if (spent + p.chars > max) stop(`Obergrenze ${max} erreicht. Fertig sind ${done} Zeilen; derselbe Aufruf setzt fort.`);
      const q = await api(`/v1/text-to-speech/${encodeURIComponent(p.id)}?output_format=mp3_44100_128`, {
        method: 'POST',
        accept: 'audio/mpeg',
        // language_code kennt dieses Modell nicht; es erkennt Russisch am Text. Fester Startwert: gleiche Zeile, gleiche Aufnahme.
        body: { text: p.l.ru, model_id: V.model, voice_settings: p.s, seed: parseInt(p.h.slice(0, 7), 16) },
      });
      spent += p.chars;
      const b = Buffer.from(await q.arrayBuffer());
      writeFileSync(r + '.teil', b);
      renameSync(r + '.teil', r);
    }
    const s = polish(decode(r));
    if (s.error) {
      console.error(`  ✗ ${p.l.id}: ${s.error}. Rohdatei bleibt liegen: ${r}`);
      continue;
    }
    encode(s.y, join(OUT, p.l.id + '.mp3'));
    have.clips[p.l.id] = { hash: p.h, dur: Math.round(s.dur * 100) / 100, voice: p.l.voice };
    have.clips = Object.fromEntries(Object.entries(have.clips).sort(([a], [b]) => (a < b ? -1 : 1)));
    writeFileSync(INDEX + '.teil', JSON.stringify(have, null, 1) + '\n');
    renameSync(INDEX + '.teil', INDEX);
    done++;
    console.log(`  ✓ ${p.l.id} ${s.dur.toFixed(1)} s`);
  }
  console.log(`Fertig: ${done} Clips, ${spent} Zeichen gesendet. Jetzt "npm run assets:register" ausfuehren und jede Zeile anhoeren.`);
  if (done < todo.length) process.exit(1);
} catch (e) {
  const t =
    e instanceof ApiError
      ? {
          voice_not_found: 'Stimme erst aufnehmen: casting.mjs --proxy --hinzufuegen',
          quota_exceeded: 'Guthaben reicht nicht',
          missing_permissions: 'Dem Schluessel fehlt das Recht fuer Text to Speech',
        }[e.code]
      : '';
  stop(`${e.message}${t ? '. ' + t : ''}. Fertige Aufnahmen bleiben erhalten; derselbe Aufruf setzt fort.`);
}
