import { placeTopples } from '../world/topple';
import { dress, type Dress } from '../world/kit-street';
import type { WorldBuilder, TerrainOpt } from '../world/builder';
import { WorldBuilder as WB } from '../world/builder';
import { NavGrid } from '../world/navgrid';
import { daily } from '../world/daily';
import { homes } from '../world/homes';
import { LOTS } from '../world/home-lots';
import { fuseBoxes } from '../world/fuses';
import { places, placeGround } from '../world/places';
import type { RGB } from '../world/materials';
import type { NightDef, Variant } from '../gameplay/night';
import type { Mission, MissionHost } from '../gameplay/mission';

export type Lang = 'de' | 'en' | 'ru';
export type L10n = Record<Lang, string>;
export type Weather = 'snow' | 'blizzard' | 'rain' | 'sleet' | 'mist' | 'clear' | 'flurry';
export interface EnvDef {
  fog: RGB;
  fogDensity: number;
  skyTop: RGB;
  skyLow: RGB;
  hemiSky: RGB;
  hemiGround: RGB;
  hemi: number;
  moon: RGB;
  moonInt: number;
  moonDir: [number, number, number];
  weather: Weather;
  precip: number;
  wind: [number, number];
  wet: number;
  snowCover: number;
  groundTex: string;
  roadTex: string;
  paveTex: string;
  pathTex: string;
  sat: number;
  tint: RGB;
  gain: number;
  ambience: string;
  amb2?: string;
  echo: number;
  /** Sichtweite fuer Spiellogik in Metern (auf allen Grafikprofilen gleich). */ vis: number;
}
/** Name der Hauptregel; Verhalten in gameplay/rules.ts */
export interface LevelDef {
  num: number;
  id: string;
  slug: string;
  city: L10n;
  title: L10n;
  date: string;
  /** Eigene Titelkarte beim Start statt Titel und Datum (Sonderakte 1986) */ card?: { over: L10n; big: string; rows: string[] };
  seed: number;
  env: EnvDef;
  terrain: TerrainOpt;
  mechanicText: L10n;
  intro: L10n;
  outro: L10n;
  exitText: L10n;
  /** Strassenmoebel und Spuren, automatisch neben die Wege gesetzt */ dress?: Dress;
  /** Dichte der Bewohner relativ zu Workuta (1) */ civil?: number;
  mods?: { sight?: number; hearing?: number; speed?: number };
  /** Hauptregel, Begegnungsvarianten, Fluchtwege und Mischa dieser Stadt */ night: NightDef;
  /** Zusatzkampagne: Aufgabe statt neun Plakaten */ mission?: (h: MissionHost, n: NightDef, v: Variant, seed: number) => Mission;
  build: (b: WorldBuilder) => void;
  /** Pruefstand ohne die Nebenorte aus world/places.ts */ bare?: boolean;
}
export interface BuiltLevel {
  def: LevelDef;
  b: WorldBuilder;
  nav: NavGrid;
  /** 1 = Netzknoten, der nur durch den gesperrten Ausgang erreichbar ist. */ sealed: Uint8Array;
}

/** Baut Welt, Kollision und Navigationsnetz. Laeuft identisch in Node-Tests und im Browser. */
export function buildLevel(def: LevelDef): BuiltLevel {
  const b = new WB(def.terrain, def.seed);
  b.lotCfg = LOTS[def.num] ?? [];
  def.build(b);
  if (!def.bare) placeGround(b, def.num);
  b.finish();
  if (def.dress) dress(b, def.seed, { snow: def.env.snowCover > 0.5, ...def.dress });
  // Neue Orte und Dinge zuletzt: alles Bisherige bleibt genau an seinem Platz
  const N = def.night;
  b.keep.push(
    [N.start.x, N.start.z, 3],
    [N.friend.x, N.friend.z, 3],
    [N.film.board[0], N.film.board[1], 9],
    ...N.routes.flatMap((q) => q.via.map(([x, z]): [number, number, number] => [x, z, 1.6])),
    ...(N.cuts ?? []).map((q): [number, number, number] => [q.x, q.z, 3]),
    ...N.variants.flatMap((v) => [...v.first, ...v.beat].map(([x, z]): [number, number, number] => [x, z, 1.4])),
    ...[...b.patrol, ...b.watch].map((q): [number, number, number] => [q.x, q.z, 1.4]),
  );
  daily(b, def.num, def.seed);
  homes(b, def.num, def.seed);
  if (!def.bare) {
    places(b, def.num, def.seed);
    fuseBoxes(b);
    placeTopples(b, def.num);
  }
  const g = b.col.ground(b.spawn.x, b.spawn.z, b.spawn.y + 0.6);
  b.spawn.y = g.y;
  b.exits = b.exit2 ? [b.exit, b.exit2] : [b.exit];
  for (const n of [...b.exits, ...b.patrol, ...b.watch, ...b.batteries]) {
    const q = b.col.ground(n.x, n.z, n.y + 0.7, 0.9);
    n.y = q.y;
  }
  const nav = new NavGrid(b.col, [b.spawn], undefined, undefined, b.gates);
  for (const v of b.vaults) nav.bridge(v.id, v.a, v.b);
  return { def, b, nav, sealed: behindExit(b, nav) };
}
/** Flutfuellung ab dem Start, ohne gesperrte Tueren zu durchqueren. */
function behindExit(b: WorldBuilder, N: NavGrid): Uint8Array {
  const lock = new Set(b.doors.filter((d) => d.locked === 'exit').map((d) => d.id)),
    sealed = new Uint8Array(N.size).fill(1),
    q = [N.nearest(b.spawn.x, b.spawn.y, b.spawn.z)];
  if (q[0] < 0) return sealed.fill(0);
  sealed[q[0]] = 0;
  for (let i = 0; i < q.length; i++)
    for (let k = 0; k < 8; k++) {
      const m = N.link[q[i] * 8 + k];
      if (m >= 0 && sealed[m] && !lock.has(N.door[m])) {
        sealed[m] = 0;
        q.push(m);
      }
    }
  return sealed;
}
/** Hilfen fuer Leveldateien: Knoten auf Gelaendehoehe. */
export const at = (b: WorldBuilder, x: number, z: number, y?: number): { x: number; y: number; z: number } => ({
  x,
  y: y ?? b.baseH(x, z),
  z,
});
