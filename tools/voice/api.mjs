// Zugang zu ElevenLabs fuer Casting und Export. Laeuft nur in einer geschuetzten Umgebung, nie im Browser.
//
// Zwei Wege, sich auszuweisen, immer genau einer:
//   Schluessel-Modus  ELEVENLABS_API_KEY liegt als geschuetztes Secret in der Umgebung (GitHub, Umgebung "stimmen").
//   Proxy-Modus       --proxy oder ELEVENLABS_AUTH=proxy. Der Schluessel liegt als Network Secret der Cloud-Umgebung ausserhalb;
//                     deren Netz-Proxy setzt den Kopf xi-api-key ein. Dieses Programm kennt und sendet ihn nie.
import { spawnSync } from 'node:child_process';

export const HOST = 'https://api.elevenlabs.io';
/** Hoerbeispiele liegen bei fremden Speicherdiensten: nur diese, nur lesend, nie mit Anmeldung */
const PREVIEW = new Set([
  'storage.googleapis.com',
  'api.elevenlabs.io',
  'api.us.elevenlabs.io',
  'eleven-public-prod.elevenlabs.io',
  'eleven-public-cdn.elevenlabs.io',
]);

export function authMode(args = process.argv, env = process.env) {
  const proxy = args.includes('--proxy') || env.ELEVENLABS_AUTH === 'proxy',
    key = !!env.ELEVENLABS_API_KEY;
  if (proxy && key) return { mode: '', error: 'Proxy-Modus und ELEVENLABS_API_KEY zugleich: Bitte nur einen Weg waehlen.' };
  if (proxy) {
    if (!(env.HTTPS_PROXY ?? env.https_proxy))
      return { mode: '', error: 'Proxy-Modus ohne HTTPS_PROXY: Hier setzt niemand den Schluessel ein.' };
    return { mode: 'proxy' };
  }
  return key
    ? { mode: 'key' }
    : { mode: '', error: 'ELEVENLABS_API_KEY ist nicht gesetzt (oder --proxy fuer das Network Secret der Cloud-Umgebung).' };
}
/** Node beachtet HTTPS_PROXY nur, wenn es beim Start verlangt wird: einmal neu starten. */
export function ensureProxy() {
  if (process.env.NODE_USE_ENV_PROXY === '1' || !(process.env.HTTPS_PROXY ?? process.env.https_proxy)) return;
  const r = spawnSync(process.execPath, process.argv.slice(1), { stdio: 'inherit', env: { ...process.env, NODE_USE_ENV_PROXY: '1' } });
  process.exit(r.status ?? 1);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Fehler ohne Antworttext: Der kann Kontodaten enthalten. Nur Status und die feste Kennung des Dienstes. */
export class ApiError extends Error {
  constructor(status, code, path) {
    super(`Dienst antwortet mit Status ${status}${code ? ` (${code})` : ''} auf ${path}`);
    this.status = status;
    this.code = code;
  }
}
/**
 * Eine Anfrage. Gelesen wird bei Ueberlast mit wachsender Pause erneut; geschrieben (und damit bezahlt) wird hoechstens einmal,
 * ausser der Dienst lehnt mit 429 ab, bevor er etwas erzeugt.
 */
export async function api(path, { method = 'GET', body, accept = 'application/json', tries = 5, pause = 2500 } = {}) {
  const url = new URL(path, HOST);
  if (url.origin !== HOST) throw new Error('Fremde Adresse abgelehnt');
  const headers = { accept };
  if (body) headers['content-type'] = 'application/json';
  if (process.env.ELEVENLABS_API_KEY) headers['xi-api-key'] = process.env.ELEVENLABS_API_KEY;
  for (let k = 0; ; k++) {
    let r;
    try {
      r = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined, redirect: 'error' });
    } catch (e) {
      if (method !== 'GET' || k + 1 >= tries) throw new Error(`Keine Verbindung (${url.pathname})`, { cause: e });
      await wait(pause * 2 ** k);
      continue;
    }
    if (r.ok) return r;
    let code = '';
    try {
      const d = (await r.json()).detail;
      code = /^[a-z_]{3,40}$/.test(d?.status ?? '') ? d.status : '';
    } catch {
      // Antwort ohne JSON: der Status genuegt
    }
    if (k + 1 < tries && (r.status === 429 || (method === 'GET' && r.status >= 500))) {
      await wait(pause * 2 ** k);
      continue;
    }
    throw new ApiError(r.status, code, url.pathname);
  }
}
export const json = async (path, o) => (await api(path, o)).json();
/** Oeffentliches Hoerbeispiel laden, ohne jede Anmeldung */
export async function preview(url) {
  const u = new URL(url);
  if (u.protocol !== 'https:' || !PREVIEW.has(u.hostname)) throw new Error('Unbekannter Speicherort: ' + u.hostname);
  const r = await fetch(u, { redirect: 'error' });
  if (!r.ok) throw new Error('Hoerbeispiel: Status ' + r.status);
  const b = Buffer.from(await r.arrayBuffer());
  if (b.length > 8e6) throw new Error('Hoerbeispiel zu gross');
  return b;
}
/** Zusatzkosten einer Stimme: alles ausser dem Faktor 1 ohne eigenen Betrag gilt als Aufpreis */
export const surcharge = (v) => (v?.rate != null && v.rate !== 1) || (v?.fiat_rate != null && v.fiat_rate !== 0);
export const speaksRu = (v, model) => (v?.verified_languages ?? []).some((q) => q.language === 'ru' && q.model_id === model);
