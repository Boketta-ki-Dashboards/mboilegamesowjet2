// Was ist zu sprechen, womit, und was kostet es? Reine Rechnung ohne Netz; benutzt von export.mjs und den Tests.
import { createHash } from 'node:crypto';

/** Obergrenze der ersten Hoerproduktion. Fest verdrahtet: Auch ein groesseres --max-chars hebt sie nicht an. */
export const PROBE_MAX = 250;
const lim = (x, a, b) => Math.round(Math.max(a, Math.min(b, x)) * 100) / 100;
/** Sprechweise einer Zeile: Grundwert der Rolle plus Ton der Zeile */
export function settings(l, G) {
  const e = G.einstellungen[l.voice],
    t = Object.values(G.ton).find((q) => q.zeilen?.includes(l.id)) ?? {};
  return {
    stability: lim(e.stability + (t.stability ?? 0), 0.3, 0.9),
    similarity_boost: e.similarity,
    style: lim(e.style + (t.style ?? 0), 0, 0.55),
    use_speaker_boost: e.boost,
    speed: lim(e.speed + (t.speed ?? 0), 0.8, 1.15),
  };
}
/** Aendert sich Text, Stimme, Modell oder Sprechweise, entsteht eine neue Aufnahme; sonst nie */
export const hash = (l, id, model, s) =>
  createHash('sha256')
    .update(JSON.stringify([l.ru, id, model, s]))
    .digest('hex')
    .slice(0, 16);
export const count = (s) => [...s].length;

export function check(M, G) {
  const bad = [],
    ids = new Set();
  for (const l of M.lines) {
    if (ids.has(l.id)) bad.push(`${l.id} doppelt`);
    ids.add(l.id);
    if (!/^[A-Z]+\d*_\d{2}(_CS)?$/.test(l.id)) bad.push(`${l.id}: ungueltige Kennung`);
    if (!M.voices[l.voice]) bad.push(`${l.id}: unbekannte Rolle ${l.voice}`);
    else if (!G.einstellungen[l.voice]) bad.push(`${l.id}: Sprechweise fuer ${l.voice} fehlt in regie.json`);
    if (!l.ru || !l.de || !l.en) bad.push(`${l.id}: Text fehlt`);
  }
  const seen = new Set();
  for (const [name, t] of Object.entries(G.ton))
    for (const id of t.zeilen ?? []) {
      if (!ids.has(id)) bad.push(`regie.json, ${name}: ${id} gibt es nicht`);
      if (seen.has(id)) bad.push(`regie.json: ${id} hat zwei Toene`);
      seen.add(id);
    }
  return { bad, ids };
}
/** have(id): Pruefsumme der vorhandenen Aufnahme oder undefined */
export const plan = (M, G, V, have) =>
  M.lines.map((l) => {
    const id = V.voices[l.voice] ?? '',
      s = settings(l, G),
      h = hash(l, id, V.model, s);
    return { l, id, s, h, chars: count(l.ru), fresh: have(l.id) !== h };
  });
/** Alles, was gegen einen Versand spricht. Leer heisst: Es darf gesendet werden. */
export function objections({ chars, max, probe, scope, missing, verified }) {
  const w = [];
  if (!scope) w.push('Welche Zeilen? --proben, --only ... oder ausdruecklich --alle angeben.');
  if (!Number.isFinite(max)) w.push('--max-chars fehlt. Lege eine Obergrenze fest, bevor etwas Kostenpflichtiges gesendet wird.');
  else if (chars > max) w.push(`${chars} Zeichen liegen ueber der Grenze von ${max}.`);
  if (probe && chars > PROBE_MAX) w.push(`Hoerprobe: ${chars} Zeichen liegen ueber der festen Grenze von ${PROBE_MAX}.`);
  if (missing.length) w.push(`In tools/voice/voices.json fehlt die Stimmen-Kennung fuer: ${missing.join(', ')}`);
  if (verified) {
    const m = verified.model;
    if (!m.found) w.push(`Modell ${m.id} gibt es beim Dienst nicht mehr.`);
    else if (!m.ru) w.push(`Modell ${m.id} spricht kein Russisch.`);
    if (m.mult !== 1) w.push(`Modell ${m.id} rechnet mit Faktor ${m.mult ?? 'unbekannt'} statt 1.`);
    for (const [r, q] of Object.entries(verified.voices)) for (const p of q.problems) w.push(`Stimme ${r}: ${p}`);
  }
  return w;
}
