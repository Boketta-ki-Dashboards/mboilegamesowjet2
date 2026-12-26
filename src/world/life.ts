import type { Frame, WorldBuilder } from './builder';
import { MOTIFS, type MotifId } from './kit-life';

/** Gesetztes Alltagsmotiv: Grundlage der Zaehlung je Stadt (docs/messungen) und der Pruefung auf freie Wege. */
export interface Set0 {
  id: string;
  x: number;
  y: number;
  z: number;
  zone: number;
}
/**
 * Stellt ein Motiv in einen Rahmen. Freistehendes bekommt eine Kollision in seiner wirklichen Groesse; Flaches und Haengendes
 * laesst den Weg frei. `y` ist die Bodenhoehe im Rahmen.
 */
export function put(b: WorldBuilder, f: Frame, id: MotifId, x = 0, y = 0, z = 0, ry = 0): void {
  const m = MOTIFS[id],
    g = f.sub(x, y + (m.at === 'wall' ? (m.y0 ?? 0) : 0), z, ry),
    [w, d, h] = m.size;
  m.make(b, g, b.r);
  if (m.at === 'ground' && h > 0.24) b.solid(g, 0, 0, w, d, 0, h, { see: m.see ?? h < 1.3 });
  b.life.push({ id, x: g.x, y: g.y, z: g.z, zone: b.zone });
}
/** Ein vorhandenes Bauteil mitzaehlen, das nicht aus dem Motivkatalog stammt (Kiosk, Bank, Automat). */
export function mark(b: WorldBuilder, id: string, x: number, z: number): void {
  b.life.push({ id, x, y: b.baseH(x, z), z, zone: b.zone });
}
/** Liste im Freien: [Motiv, x, z, Drehung in Grad]; 0 = Vorderseite nach Sueden, 90 = nach Osten. */
export function street(b: WorldBuilder, list: readonly (readonly [MotifId, number, number, number?])[]): void {
  for (const [id, x, z, a = 0] of list) put(b, b.frame(x, z, (a * Math.PI) / 180), id);
}
