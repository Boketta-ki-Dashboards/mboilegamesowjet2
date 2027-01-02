import { cleanSack, type SackSave } from './satchel';
/**
 * Zustaende, die mit 0.14 dazugekommen sind und einen Zwischenstand ueberleben. Fehlt etwas oder ist es beschaedigt, gilt der
 * getestete Standardwert; der Rest des Spielstands bleibt davon unberuehrt.
 */
export interface MoreSave {
  /** Zweierfolge im Finale: je Verfolger, ob der erste Treffer schon sitzt */ blind: number[];
  /** Fehlerstufe des Hauptverfolgers, 0 bis 5 */ errors: number;
  /** Ueberstiege: [Nummer, Nutzungen in Folge, Sekunden seit der letzten, Restsperre] */ vaults: [number, number, number, number][];
  /** Mischa: Auftrag und letzter Treffpunkt */ order: number;
  spot: [number, number, number] | null;
  /** 0 = nichts geschehen, 1 = einmal gerettet, 2 = tot */ fate: number;
  /** aktive Spielzeit in Sekunden (ohne Stillstand und Menues) */ active: number;
  /** Umhaengetasche (0.17); null = Stand aus einer aelteren Fassung */ sack: SackSave | null;
  /** Umwerfbare Hindernisse (0.17): 0 steht, 1 liegt, 2 geraeumt */ topple: number[];
  /** Schraenke mit ausgehaengter Tuer (0.17) */ burst: number[];
  /** Wohnungen (0.16): durchsuchte Moebel, Taschen, Funde, Haltung der Bewohner */ homes: HomesSave;
}
export interface HomesSave {
  done: number[];
  /** Geheimnisse und Zettel dieses Laufs */ docs: string[];
  /** Gegenstaende mit Anzahl */ bag: [string, number][];
  /** Bewohner: [Wohnung, Stimmung] */ folk: [number, number][];
  /** aufgeschlossene Wohnungstueren (Nummer der Wohnung) */ keys: number[];
  /** zerstoerte Telefone (0.17) */ phones: number[];
  /** Vertrauen der Bewohner, um zehn verschoben: [Wohnung, 0 bis 20] */ trust: [number, number][];
}
export const freshHomes = (): HomesSave => ({ done: [], docs: [], bag: [], folk: [], keys: [], phones: [], trust: [] });
export const freshMore = (): MoreSave => ({
  blind: [],
  errors: 0,
  vaults: [],
  order: 0,
  spot: null,
  fate: 0,
  active: 0,
  sack: null,
  topple: [],
  burst: [],
  homes: freshHomes(),
});
const num = (v: unknown, lo: number, hi: number, d = 0): number =>
  typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
export function cleanMore(v: unknown): MoreSave {
  const r = freshMore();
  if (!v || typeof v !== 'object') return r;
  const o = v as Record<string, unknown>;
  if (Array.isArray(o.blind)) r.blind = o.blind.slice(0, 4).map((q) => Math.round(num(q, 0, 1)));
  r.errors = Math.round(num(o.errors, 0, 5));
  if (Array.isArray(o.vaults))
    r.vaults = o.vaults
      .filter((q): q is unknown[] => Array.isArray(q) && q.length === 4)
      .slice(0, 24)
      .map((q) => [Math.round(num(q[0], 0, 99)), Math.round(num(q[1], 0, 3)), num(q[2], 0, 999), num(q[3], 0, 30)]);
  r.order = Math.round(num(o.order, 0, 4));
  if (Array.isArray(o.spot) && o.spot.length === 3 && o.spot.every((q) => typeof q === 'number' && isFinite(q) && Math.abs(q) < 400))
    r.spot = [o.spot[0], o.spot[1], o.spot[2]] as [number, number, number];
  r.fate = Math.round(num(o.fate, 0, 2));
  r.active = num(o.active, 0, 1e5);
  if (Array.isArray(o.topple)) r.topple = o.topple.slice(0, 24).map((q) => Math.round(num(q, 0, 2)));
  if (Array.isArray(o.burst)) r.burst = [...new Set(o.burst.filter((q): q is number => Number.isInteger(q) && q >= 0 && q < 200))];
  r.sack = o.sack && typeof o.sack === 'object' ? cleanSack(o.sack) : null;
  const H = o.homes && typeof o.homes === 'object' ? (o.homes as Record<string, unknown>) : {},
    ints = (q: unknown, hi: number): number[] =>
      Array.isArray(q) ? [...new Set(q.filter((k): k is number => Number.isInteger(k) && k >= 0 && k <= hi))].slice(0, 400) : [],
    pairs = (q: unknown): [unknown, number][] =>
      Array.isArray(q)
        ? q.filter((k): k is [unknown, number] => Array.isArray(k) && k.length === 2 && Number.isInteger(k[1])).slice(0, 40)
        : [];
  r.homes = {
    done: ints(H.done, 999),
    docs: Array.isArray(H.docs)
      ? H.docs.filter((k): k is string => typeof k === 'string' && /^[NKZ][\w-]{1,12}$/.test(k)).slice(0, 60)
      : [],
    bag: pairs(H.bag)
      .filter((k): k is [string, number] => typeof k[0] === 'string' && /^[a-z0-9]{2,12}$/.test(k[0]))
      .map(([k, n]) => [k, Math.min(9, Math.max(0, n))]),
    folk: pairs(H.folk)
      .filter((k): k is [number, number] => Number.isInteger(k[0]))
      .map(([k, n]) => [k, Math.min(9, Math.max(0, n))]),
    keys: ints(H.keys, 99),
    phones: ints(H.phones, 99),
    trust: pairs(H.trust)
      .filter((k): k is [number, number] => Number.isInteger(k[0]))
      .map(([k, n]) => [k, Math.min(20, Math.max(0, n))]),
  };
  return r;
}
