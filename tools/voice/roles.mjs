// Was jede Rolle braucht, und wie eine Stimme dafuer bewertet wird. Grundlage sind das veroeffentlichte Profil (gelesen) und das
// oeffentliche Hoerbeispiel (gemessen). Angehoert ist damit nichts: Ob eine Stimme gefaellt, entscheidet am Ende ein Mensch.
import { speaksRu, surcharge } from './api.mjs';

/** Grundbedingungen: Muttersprache, fuer unser Modell verifiziert, kein Aufpreis, keine beruehmte Person, nicht gesperrt */
export const usable = (v, model) =>
  v.language === 'ru' &&
  speaksRu(v, model) &&
  !surcharge(v) &&
  v.category !== 'famous' &&
  !v.live_moderation_enabled &&
  !v.add_blocked_reason;

/**
 * Zielbereiche: f0 mittlere Tonhoehe in Hertz, live Umfang der Sprachmelodie in Halbtoenen, syl Silben je Sekunde,
 * hnr Klarheit in Dezibel (niedrig = rau). Ausserhalb faellt die Note ueber die Breite des Randes auf null.
 */
export const ROLES = {
  mischa: { sex: 'male', f0: [92, 126, 25], live: [6, 11, 5], syl: [4, 5.7, 1.2], hnr: [8, 13, 4] },
  pendler: { sex: 'male', f0: [115, 175, 25], live: [7, 15, 5], syl: [4.8, 6.6, 1.2], hnr: [7, 13, 5] },
  frau: { sex: 'female', f0: [165, 218, 30], live: [8, 19, 5], syl: [3.6, 4.9, 1], hnr: [10, 17, 5] },
  zeuge: { sex: 'male', f0: [120, 175, 25], live: [7, 14, 4], syl: [4.7, 6.2, 1.2], hnr: [6, 12, 5] },
  miliz: { sex: 'male', f0: [80, 122, 25], live: [4, 11, 5], syl: [3.8, 5.6, 1.2], hnr: [7, 12, 5] },
  kgb: { sex: 'male', f0: [76, 112, 25], live: [3, 9, 5], syl: [3.4, 5.2, 1.2], hnr: [8, 15, 5] },
  informant: { sex: 'male', f0: [100, 145, 25], live: [5, 12, 5], syl: [4.4, 5.9, 1.2], hnr: [9, 14, 5] },
  informantin: { sex: 'female', f0: [175, 226, 30], live: [6.5, 12, 5], syl: [4.5, 5.8, 1.2], hnr: [11, 18, 5] },
};
/** Rollen, die sich besonders deutlich unterscheiden muessen */
export const APART = [
  ['miliz', 'kgb', 2],
  ['mischa', 'kgb', 1.5],
  ['mischa', 'informant', 1.3],
  ['frau', 'informantin', 1.5],
];
export const band = (x, [a, b, w]) => (x < a ? Math.max(0, 1 - (a - x) / w) : x > b ? Math.max(0, 1 - (x - b) / w) : 1);
const clamp = (x) => Math.max(0, Math.min(1, x));

/** Note 0 bis 100: Profil 40, Messwerte 35, Tonqualitaet 15, Verstaendlichkeit 10; Abzug fuer sehr kurze Hoerbeispiele */
export function judge(role, grade, m, t) {
  const R = ROLES[role],
    syl = t?.syl ?? m.syl,
    parts = {
      profil: ((grade - 1) / 4) * 40,
      klang: band(m.f0, R.f0) * 14 + band(m.live, R.live) * 8 + band(syl, R.syl) * 8 + band(m.hnr, R.hnr) * 5,
      ton: clamp((m.mos - 2.6) / 0.85) * 11 + clamp((m.bak - 3.4) / 0.7) * 3 + (m.clip > 20 ? 0 : 1),
      klar: t ? (t.lang === 'ru' ? clamp((t.sure - 0.55) / 0.35) * 10 : -20) : 5,
      abzug: m.dur < 2.2 ? -10 : m.dur < 3.2 ? -4 : 0,
    };
  return { parts, score: Object.values(parts).reduce((a, b) => a + b, 0), syl };
}
export const alike = (a, b) => a.emb.reduce((s, x, i) => s + x * b.emb[i], 0);

export function rank(voices, M, T, short) {
  const V = new Map(voices.map((v) => [v.voice_id, v])),
    out = {};
  for (const role of Object.keys(ROLES))
    out[role] = Object.entries(short[role] ?? {})
      .filter(([id]) => V.has(id) && M[id] && !M[id].error)
      .map(([id, [grade, note]]) => {
        const v = V.get(id),
          m = M[id],
          t = T[id],
          j = judge(role, grade, m, t);
        return { id, name: v.name.trim(), owner: v.public_owner_id, note, grade, score: j.score, parts: j.parts, syl: j.syl, m, t, v };
      })
      .sort((a, b) => b.score - a.score);
  return out;
}
/** Besetzung: verschiedene Stimmen, hohe Summe, wenig Aehnlichkeit untereinander (Stimmabdruck und Tonhoehe) */
export function cast(R, depth = 7) {
  let all = [];
  for (const sex of ['male', 'female']) {
    const roles = Object.keys(ROLES).filter((r) => ROLES[r].sex === sex);
    let best = null;
    const go = (k, pick, sum) => {
      if (k === roles.length) {
        if (!best || sum > best.sum) best = { pick: [...pick], sum };
        return;
      }
      for (const c of R[roles[k]].slice(0, depth)) {
        if (pick.some((p) => p.id === c.id)) continue;
        let s = c.score;
        pick.forEach((p, i) => {
          const w = APART.find(([a, b]) => (a === roles[i] && b === roles[k]) || (b === roles[i] && a === roles[k]))?.[2] ?? 1,
            near = 1 - Math.min(1, Math.abs(12 * Math.log2(p.m.f0 / c.m.f0)) / 4);
          // Beliebige Maennerpaare der Liste liegen im Mittel bei 0,24, fuenf von hundert ueber 0,43
          s -= w * (Math.max(0, alike(p.m, c.m) - 0.34) * 70 + near * 2.5);
        });
        go(k + 1, [...pick, c], sum + s);
      }
    };
    go(0, [], 0);
    all = [...all, ...roles.map((r, i) => [r, best.pick[i]])];
  }
  return Object.fromEntries(Object.keys(ROLES).map((r) => [r, all.find(([q]) => q === r)[1]]));
}
