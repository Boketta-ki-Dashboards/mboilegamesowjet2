// Automatisches Casting ueber die offizielle ElevenLabs-API. Kostet nichts: Es liest Listen und oeffentliche Hoerbeispiele.
//
//   node tools/voice/casting.mjs --proxy --suchen       Bibliothek und Voice Library durchsuchen, Hoerbeispiele laden
//   python3 tools/voice/analyse.py                      Hoerbeispiele messen (Stimmlage, Tempo, Tonqualitaet, Verstaendlichkeit)
//   node tools/voice/casting.mjs --rang --schreiben     Rangliste je Rolle berechnen, voices.json und casting.json schreiben
//   node tools/voice/casting.mjs --proxy --pruefen      gewaehlte Stimmen und Modell noch einmal beim Dienst pruefen
//   node tools/voice/casting.mjs --proxy --hinzufuegen  gewaehlte Stimmen in die eigene Bibliothek aufnehmen, wenn sie dort fehlen
//
// Das Programm loescht, ersetzt und kauft nichts. Zwischenergebnisse liegen in .voice-cache (nicht im Repository).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ApiError, authMode, ensureProxy, json, preview, speaksRu, surcharge } from './api.mjs';
import { ROLES, alike, cast, rank, usable } from './roles.mjs';

const CACHE = process.env.VOICE_CACHE ?? '.voice-cache',
  F = (n) => join(CACHE, n),
  read = (p) => JSON.parse(readFileSync(p, 'utf8')),
  save = (p, d) => writeFileSync(p, JSON.stringify(d, null, 1) + '\n'),
  VOICES = 'tools/voice/voices.json',
  SHORT = 'tools/voice/shortlist.json',
  RESULT = 'tools/voice/casting.json';

/** Hoerbeispiel, das genau mit unserem Modell auf Russisch entstanden ist; sonst das allgemeine */
export const sampleOf = (v, model) => {
  const q = (v.verified_languages ?? []).find((x) => x.language === 'ru' && x.model_id === model && x.preview_url);
  return { url: q?.preview_url ?? v.preview_url, exact: !!q };
};
async function library() {
  const out = [];
  let next = '';
  do {
    const d = await json('/v2/voices?' + new URLSearchParams({ page_size: '100', ...(next && { next_page_token: next }) }));
    out.push(...d.voices);
    next = d.has_more ? d.next_page_token : '';
  } while (next);
  return out;
}
/** Muttersprachler stehen vorn: Nach zwei Seiten ohne einen einzigen ist Schluss */
async function shared(gender) {
  const V = [];
  let total = 0;
  for (let page = 0, dry = 0; page < 40 && dry < 2; page++) {
    const d = await json(
      '/v1/shared-voices?' +
        new URLSearchParams({
          language: 'ru',
          locale: 'ru-RU',
          gender,
          page_size: '100',
          page: String(page),
          include_custom_rates: 'false',
        }),
    );
    total = d.total_count ?? total;
    const N = d.voices.filter((v) => v.language === 'ru');
    V.push(...N);
    dry = N.length ? 0 : dry + 1;
    if (!d.has_more) break;
  }
  return { V, total };
}
async function search() {
  mkdirSync(F('previews'), { recursive: true });
  const model = read(VOICES).model,
    own = await library(),
    [m, f] = [await shared('male'), await shared('female')],
    mine = own.filter((v) => speaksRu(v, model) && (v.labels?.language === 'ru' || v.sharing?.labels?.language === 'ru')),
    all = [...new Map([...m.V, ...f.V].map((v) => [v.voice_id, v])).values()],
    ok = all.filter((v) => usable(v, model));
  console.log(`Eigene Bibliothek: ${own.length} Stimmen, davon russische Muttersprachler: ${mine.length}`);
  console.log(
    `Voice Library: ${m.total + f.total} Treffer fuer Russisch, ${all.length} Muttersprachler, ${ok.length} nach Pruefung geeignet`,
  );
  // Vorauswahl: zusaetzlich das allgemeine Hoerbeispiel, denn manche russischen sind nur zwei Sekunden lang
  const pre = existsSync(SHORT) ? read(SHORT) : {},
    want = new Set(Object.values(pre).flatMap((q) => (typeof q === 'object' ? Object.keys(q) : []))),
    jobs = ok.flatMap((v) => {
      const s = sampleOf(v, model);
      v.exact = s.exact;
      return [[v.voice_id, s.url], ...(want.has(v.voice_id) && v.preview_url !== s.url ? [[v.voice_id + '-2', v.preview_url]] : [])];
    });
  save(F('liste.json'), [...want]);
  let bad = 0;
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      for (let q = jobs.shift(); q; q = jobs.shift()) {
        const to = F(join('previews', q[0] + '.mp3'));
        if (existsSync(to) || !q[1]) continue;
        try {
          writeFileSync(to, await preview(q[1]));
        } catch {
          bad++;
        }
      }
    }),
  );
  save(F('kandidaten.json'), { model, own: own.length, ownRu: mine.length, total: m.total + f.total, native: all.length, voices: ok });
  console.log(`Hoerbeispiele geladen, nicht erreichbar: ${bad}. Weiter mit: python3 tools/voice/analyse.py`);
}
const brief = (q) => ({
  id: q.id,
  name: q.name,
  owner: q.owner,
  note: Math.round(q.score * 10) / 10,
  profil: q.note,
  profilnote: q.grade,
  hertz: q.m.f0,
  umfang: q.m.live,
  silben: q.syl,
  tonqualitaet: q.m.mos,
  verstaendlich: q.t?.sure ?? null,
  beispiel: q.m.dur,
  kuendigung: q.v.notice_period ?? null,
});
function rate() {
  const C = read(F('kandidaten.json')),
    R = rank(C.voices, read(F('messung.json')), existsSync(F('text.json')) ? read(F('text.json')) : {}, read(SHORT)),
    W = cast(R),
    V = read(VOICES),
    out = {
      _: 'Ergebnis von casting.mjs --rang. Gelesen und gemessen, nicht angehoert. Erklaerung: docs/VOICE_CASTING.md',
      modell: C.model,
      stand: new Date().toISOString().slice(0, 10),
      suche: { eigeneBibliothek: C.own, davonRussisch: C.ownRu, treffer: C.total, muttersprachler: C.native, geeignet: C.voices.length },
      rollen: {},
      aehnlichkeit: {},
    };
  for (const r of Object.keys(ROLES)) {
    out.rollen[r] = {
      kandidaten: R[r].length,
      wahl: brief(W[r]),
      ersatz: R[r]
        .filter((q) => q.id !== W[r].id)
        .slice(0, 5)
        .map(brief),
    };
    V.voices[r] = W[r].id;
    console.log(`\n${r}: ${R[r].length} Kandidaten`);
    for (const q of R[r].slice(0, 9)) {
      const p = q.parts;
      console.log(
        `${q.id === W[r].id ? ' *' : '  '} ${q.score.toFixed(1).padStart(5)}  ${q.id}  ${q.name.slice(0, 34).padEnd(34)} ${String(q.m.f0).padStart(3)} Hz  P${p.profil.toFixed(0)} K${p.klang.toFixed(0)} T${p.ton.toFixed(0)} V${p.klar.toFixed(0)} ${p.abzug || ''}  ${q.note}`,
      );
    }
  }
  const K = Object.keys(ROLES);
  K.forEach((a, i) =>
    K.slice(i + 1).forEach((b) => {
      if (ROLES[a].sex === ROLES[b].sex) out.aehnlichkeit[`${a}/${b}`] = Math.round(alike(W[a].m, W[b].m) * 100) / 100;
    }),
  );
  console.log('\nAehnlichkeit der Stimmabdruecke (1 = dieselbe Person):', out.aehnlichkeit);
  if (process.argv.includes('--schreiben')) {
    save(RESULT, out);
    save(VOICES, V);
    console.log('casting.json und voices.json geschrieben');
  }
}
/** Gewaehlte Stimmen noch einmal frisch beim Dienst nachsehen; Rueckgabe: je Rolle, was dagegen spricht */
export async function verify(voices, model) {
  const out = {},
    own = new Map((await library()).map((v) => [v.voice_id, v])),
    M = (await json('/v1/models')).find((m) => m.model_id === model),
    ru = !!M?.languages.some((l) => l.language_id === 'ru'),
    mult = M?.model_rates?.character_cost_multiplier ?? null,
    cast = existsSync(RESULT) ? read(RESULT).rollen : {};
  for (const [role, id] of Object.entries(voices)) {
    const w = [];
    let rate = null,
      where = '';
    const o = own.get(id);
    if (o) {
      where = 'Bibliothek';
      rate = o.sharing?.rate ?? 1;
      if (surcharge(o.sharing)) w.push('Aufpreis');
    } else {
      const c = cast[role]?.wahl;
      // Oeffentliche Stimmen findet die Suche nur ueber Namen und Merkmale: gleiche Kennung verlangen
      const d =
          c?.id === id
            ? await json('/v1/shared-voices?' + new URLSearchParams({ page_size: '100', language: 'ru', search: c.name }))
            : { voices: [] },
        v = d.voices.find((q) => q.voice_id === id);
      if (!v) w.push('nicht gefunden');
      else {
        where = 'Voice Library';
        rate = v.rate ?? 1;
        if (surcharge(v)) w.push('Aufpreis');
        if (!speaksRu(v, model)) w.push('nicht fuer Russisch verifiziert');
        if (v.add_blocked_reason) w.push(v.add_blocked_reason);
      }
    }
    out[role] = { id, where, rate, owner: cast[role]?.wahl?.id === id ? cast[role].wahl.owner : undefined, problems: w };
  }
  return { model: { id: model, found: !!M, ru, mult }, voices: out };
}
async function add() {
  const V = read(VOICES),
    R = await verify(V.voices, V.model),
    C = read(RESULT).rollen;
  for (const [role, q] of Object.entries(R.voices)) {
    if (q.problems.length) console.log(`${role.padEnd(12)} uebersprungen: ${q.problems.join(', ')}`);
    else if (q.where === 'Bibliothek') console.log(`${role.padEnd(12)} liegt schon in der Bibliothek`);
    else {
      const r = await json(`/v1/voices/add/${encodeURIComponent(q.owner)}/${encodeURIComponent(q.id)}`, {
        method: 'POST',
        body: { new_name: C[role].wahl.name.slice(0, 90) },
      });
      console.log(`${role.padEnd(12)} aufgenommen${r.voice_id === q.id ? '' : ' (neue Kennung ' + r.voice_id + ')'}`);
      if (r.voice_id && r.voice_id !== q.id) V.voices[role] = r.voice_id;
      save(VOICES, V);
    }
  }
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const has = (f) => process.argv.includes(f),
    net = has('--suchen') || has('--pruefen') || has('--hinzufuegen');
  if (net) {
    const a = authMode();
    if (a.error) {
      console.error('Abbruch: ' + a.error);
      process.exit(1);
    }
    ensureProxy();
  }
  try {
    if (has('--suchen')) await search();
    else if (has('--rang')) rate();
    else if (has('--hinzufuegen')) await add();
    else if (has('--pruefen')) {
      const V = read(VOICES);
      console.log(JSON.stringify(await verify(V.voices, V.model), null, 1));
    } else console.log('Siehe Kopf der Datei: --suchen, --rang, --pruefen, --hinzufuegen');
  } catch (e) {
    console.error('Abbruch: ' + (e instanceof ApiError || e instanceof Error ? e.message : 'unbekannter Fehler'));
    process.exit(1);
  }
}
