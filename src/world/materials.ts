import type { Surface } from './collision';
export type RGB = [number, number, number];
export type Pattern =
  | 'tapA'
  | 'tapB'
  | 'tapC'
  | 'tapD'
  | 'tapE'
  | 'tapF'
  | 'rugRed'
  | 'rugWine'
  | 'rugBlue'
  | 'rugGreen'
  | 'rugRun'
  | 'oil'
  | 'quilt'
  | 'lace'
  | 'parq'
  | 'check';
/** Reine Materialdaten (auch ohne WebGL nutzbar). `tex` = Dateistamm in public/assets/textures. */
export interface MatDef {
  tex?: string;
  tile: number;
  rough?: number;
  metal?: number;
  color?: RGB;
  snow?: number;
  kind?: 'std' | 'glow' | 'glassLit' | 'glassDark' | 'water' | 'glass' | 'far';
  nor?: number;
  /** Gezeichnetes Muster statt Fototextur, siehe render/patterns.ts */ pat?: Pattern;
  surf?: Surface;
}
const T = (tex: string, tile: number, o: Partial<MatDef> = {}): MatDef => ({ tex, tile, snow: 1, ...o });
const P = (pat: Pattern, tile: number, o: Partial<MatDef> = {}): MatDef => ({ pat, tile, snow: 0, rough: 0.95, ...o });
export const MATS = {
  tapA: P('tapA', 1.1),
  tapB: P('tapB', 1),
  tapC: P('tapC', 1.2),
  tapD: P('tapD', 0.9),
  tapE: P('tapE', 1.3),
  tapF: P('tapF', 1),
  rugRed: P('rugRed', 1, { surf: 'wood' }),
  rugWine: P('rugWine', 1, { surf: 'wood' }),
  rugBlue: P('rugBlue', 1, { surf: 'wood' }),
  rugGreen: P('rugGreen', 1, { surf: 'wood' }),
  rugRun: P('rugRun', 0.7, { surf: 'wood' }),
  oil: P('oil', 0.4, { rough: 0.5 }),
  quilt: P('quilt', 0.6),
  lace: P('lace', 0.45),
  parq: P('parq', 1.2, { rough: 0.55, surf: 'wood' }),
  check: P('check', 0.8, { rough: 0.5, surf: 'lino' }),
  plaster: T('worn_plaster_wall', 3.2),
  plaster2: T('plastered_wall_02', 3),
  plasterY: T('yellow_plaster_02', 3),
  plasterB: T('blue_plaster_weathered', 3),
  plasterG: T('grey_plaster_02', 3),
  concrete: T('concrete_wall_006', 3, { surf: 'concrete' }),
  rough: T('rough_concrete', 3, { surf: 'concrete' }),
  panel: T('grey_plaster_02', 3.6),
  brickW: T('white_bricks', 2.2),
  brickR: T('red_brick_03', 1.8),
  brick: T('brick_wall_001', 2.2),
  stone: T('large_sandstone_blocks', 3.2),
  granite: T('granite_tile', 2, { rough: 0.6, surf: 'stone' }),
  graniteW: T('granite_tile', 1.9, { rough: 0.55 }),
  marble: T('marble_01', 2.4, { rough: 0.5, surf: 'stone' }),
  roof: T('grey_roof_01', 3),
  corr: T('rusty_corrugated_iron', 2.4, { surf: 'metal' }),
  sheet: T('box_profile_metal_sheet', 2, { surf: 'metal' }),
  metal: T('metal_plate', 1.4, { rough: 0.7, surf: 'metal' }),
  rust: T('rusty_metal_02', 1.6, { surf: 'metal' }),
  mgreen: T('green_metal_rust', 1.5, { surf: 'metal' }),
  mpaint: T('rusty_painted_metal', 1.6, { surf: 'metal' }),
  wood: T('wood_peeling_paint_weathered', 1.6, { surf: 'wood' }),
  woodD: T('dark_wood', 1.4, { surf: 'wood' }),
  woodG: T('wood_planks_grey', 1.8, { surf: 'wood' }),
  pavers: T('concrete_pavers', 2.4, { surf: 'concrete' }),
  cobble: T('cobblestone_floor_04', 2.4, { surf: 'stone' }),
  asphalt: T('asphalt_02', 4, { surf: 'asphalt' }),
  snow: T('snow_02', 3, { snow: 0, surf: 'snow' }),
  wallP: T('painted_plaster_wall', 2.6),
  wallQ: T('peeling_painted_wall', 2.6),
  tileW: T('long_white_tiles', 1.6, { rough: 0.45 }),
  lino: T('old_linoleum_flooring_01', 2, { rough: 0.6, surf: 'lino' }),
  tile: T('floor_tiles_06', 1.6, { rough: 0.5, surf: 'stone' }),
  woodF: T('wood_floor_worn', 2.2, { surf: 'wood' }),
  concF: T('concrete_floor_worn_001', 3, { surf: 'concrete' }),
  terr: T('terrazzo_tiles', 1.8, { rough: 0.45, surf: 'stone' }),
  leather: T('fabric_leather_01', 0.8, { rough: 0.5 }),
  cloth: T('poly_wool_herringbone', 0.5),
  flat: { tile: 1, rough: 0.75, snow: 1 } as MatDef,
  enamel: { tile: 1, rough: 0.35, snow: 1 } as MatDef,
  gold: { tile: 1, rough: 0.35, metal: 0.9, snow: 0.4 } as MatDef,
  chrome: { tile: 1, rough: 0.3, metal: 0.9, snow: 0 } as MatDef,
  bronze: T('metal_plate', 1.4, { rough: 0.44, metal: 0.32, snow: 1 }),
  glow: { tile: 1, kind: 'glow' } as MatDef,
  winLit: { tile: 1, kind: 'glassLit' } as MatDef,
  winDark: { tile: 1, kind: 'glassDark' } as MatDef,
  glass: { tile: 1, kind: 'glass' } as MatDef,
  water: { tile: 6, kind: 'water' } as MatDef,
  /** Fernkulisse: Eckfarbe = Dunst, Licht, Waerme; siehe kit-far.ts */ far: { tile: 1, kind: 'far' } as MatDef,
} satisfies Record<string, MatDef>;
export type Mat = keyof typeof MATS;
export const def = (m: Mat): MatDef => MATS[m];
