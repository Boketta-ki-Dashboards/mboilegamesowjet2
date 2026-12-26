/**
 * Zustaende, die mit 0.14 dazugekommen sind und einen Zwischenstand ueberleben. Fehlt etwas oder ist es beschaedigt, gilt der
 * getestete Standardwert; der Rest des Spielstands bleibt davon unberuehrt.
 */
export interface MoreSave {
  /** Zweierfolge im Finale: je Verfolger, ob der erste Treffer schon sitzt */ blind: number[];
  /** Fehlerstufe des Hauptverfolgers, 0 bis 5 */ errors: number;
  /** Ueberstiege: [Nummer, Nutzungen in Folge, Sekunden seit der letzten, Restsperre] */ vaults: [number, number, number, number][];
  /** Umdrehplan: wie viele Plakate in dieser Nacht schon abgerissen wurden */ taken: number;
  /** Mischa: Auftrag und letzter Treffpunkt */ order: number;
  spot: [number, number, number] | null;
  /** 0 = nichts geschehen, 1 = einmal gerettet, 2 = tot */ fate: number;
  /** aktive Spielzeit in Sekunden (ohne Stillstand und Menues) */ active: number;
}
export const freshMore = (): MoreSave => ({ blind: [], errors: 0, vaults: [], taken: 0, order: 0, spot: null, fate: 0, active: 0 });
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
  r.taken = Math.round(num(o.taken, 0, 9));
  r.order = Math.round(num(o.order, 0, 4));
  if (Array.isArray(o.spot) && o.spot.length === 3 && o.spot.every((q) => typeof q === 'number' && isFinite(q) && Math.abs(q) < 400))
    r.spot = [o.spot[0], o.spot[1], o.spot[2]] as [number, number, number];
  r.fate = Math.round(num(o.fate, 0, 2));
  r.active = num(o.active, 0, 1e5);
  return r;
}
