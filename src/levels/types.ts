import type { WorldBuilder, TerrainOpt } from '../world/builder';
import { WorldBuilder as WB } from '../world/builder';
import { NavGrid } from '../world/navgrid';
import type { RGB } from '../world/materials';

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
export type Mechanic =
  'none' | 'lightcycle' | 'heights' | 'echo' | 'exposure' | 'surfaces' | 'magistrale' | 'lanterns' | 'vertical' | 'finale';
export interface LevelDef {
  num: number;
  id: string;
  slug: string;
  city: L10n;
  title: L10n;
  date: string;
  seed: number;
  env: EnvDef;
  terrain: TerrainOpt;
  mechanic: Mechanic;
  mechanicText: L10n;
  intro: L10n;
  outro: L10n;
  exitText: L10n;
  mods?: { sight?: number; hearing?: number; speed?: number };
  build: (b: WorldBuilder) => void;
}
export interface BuiltLevel {
  def: LevelDef;
  b: WorldBuilder;
  nav: NavGrid;
}

/** Baut Welt, Kollision und Navigationsnetz. Laeuft identisch in Node-Tests und im Browser. */
export function buildLevel(def: LevelDef): BuiltLevel {
  const b = new WB(def.terrain, def.seed);
  def.build(b);
  b.finish();
  const g = b.col.ground(b.spawn.x, b.spawn.z, b.spawn.y + 0.6);
  b.spawn.y = g.y;
  for (const n of [b.exit, ...b.patrol, ...b.watch, ...b.batteries]) {
    const q = b.col.ground(n.x, n.z, n.y + 0.7, 0.9);
    n.y = q.y;
  }
  return { def, b, nav: new NavGrid(b.col, [b.spawn]) };
}
/** Hilfen fuer Leveldateien: Knoten auf Gelaendehoehe. */
export const at = (b: WorldBuilder, x: number, z: number, y?: number): { x: number; y: number; z: number } => ({
  x,
  y: y ?? b.baseH(x, z),
  z,
});
