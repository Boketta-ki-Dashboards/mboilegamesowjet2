// Nachgebauter Sprachdienst fuer die Tests des Exporters: ersetzt fetch, es geht nichts ins Netz.
// STUB=JSON-Datei mit { surcharge?: Rolle, failAt?: n } ; Protokoll der Anfragen in STUB_LOG.
import { appendFileSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const cfg = JSON.parse(process.env.STUB ?? '{}'),
  C = JSON.parse(readFileSync('tools/voice/casting.json', 'utf8')).rollen,
  ok = (d) => new Response(JSON.stringify(d), { status: 200, headers: { 'content-type': 'application/json' } });
let paid = 0;
globalThis.fetch = async (url, o = {}) => {
  const u = new URL(url),
    key = Object.keys(o.headers ?? {}).some((k) => k.toLowerCase() === 'xi-api-key');
  appendFileSync(
    process.env.STUB_LOG,
    JSON.stringify({ m: o.method ?? 'GET', p: u.pathname, host: u.host, key, body: o.body ? JSON.parse(o.body) : null }) + '\n',
  );
  if (u.pathname === '/v2/voices') return ok({ voices: [], has_more: false });
  if (u.pathname === '/v1/models')
    return ok([
      { model_id: 'eleven_multilingual_v2', languages: [{ language_id: 'ru' }], model_rates: { character_cost_multiplier: cfg.mult ?? 1 } },
    ]);
  if (u.pathname === '/v1/shared-voices') {
    const [role, q] = Object.entries(C).find(([, r]) => r.wahl.name === u.searchParams.get('search'));
    return ok({
      voices: [
        {
          voice_id: q.wahl.id,
          name: q.wahl.name,
          language: 'ru',
          rate: cfg.surcharge === role ? 2 : 1,
          fiat_rate: null,
          verified_languages: [{ language: 'ru', model_id: 'eleven_multilingual_v2' }],
        },
      ],
      has_more: false,
    });
  }
  if (u.pathname.startsWith('/v1/text-to-speech/')) {
    if (++paid === cfg.failAt)
      return new Response(JSON.stringify({ detail: { status: 'quota_exceeded', message: 'GEHEIM' } }), { status: 401 });
    const b = execFileSync(
      'ffmpeg',
      ['-v', 'error', '-f', 'lavfi', '-i', 'sine=f=180:d=1.2', '-af', 'adelay=400,apad=pad_dur=0.6', '-f', 'mp3', '-'],
      { maxBuffer: 1e7 },
    );
    return new Response(b, { status: 200, headers: { 'content-type': 'audio/mpeg' } });
  }
  return new Response('{}', { status: 404 });
};
