import { DOCS } from './homes';
import { STORIES } from '../world/home-stories';

/** Alles, was sich in Wohnungen finden laesst und im Archiv bleibt: Akte NEUN, lose Blaetter und die Zettel der Bewohner. */
const IDS = new Set([...DOCS.map((d) => d.id), ...STORIES.map((s) => 'Z' + s.id)]);
export const isSecret = (v: unknown): v is string => typeof v === 'string' && IDS.has(v);
export const SECRET_COUNT = IDS.size;
