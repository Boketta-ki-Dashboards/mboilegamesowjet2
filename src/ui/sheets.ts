import { clamp } from '../engine/math';
import { entry, native } from '../levels';
import type { BuiltLevel } from '../levels/types';
import { AtlasPainter, type Trail, type View } from './atlasmap';
import { site, type Site } from './geo';
import { paintMap } from './hud';

/** Kartenblaetter fuer Ankunft und Heimkehr: Gebiet um die Stadt und Lageplan aus den echten Kartendaten */
type G = CanvasRenderingContext2D;
export function sheet(w: number, h: number, draw: (g: G, w: number, h: number) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!, c.width, c.height);
  return c;
}
/** Ausschnitt des Gebiets: 15 Punkte je 10 km, die Stadt leicht neben der Mitte */
export const regionView = (q: Site, w: number, h: number): View => ({ x: q.x + 0.09 * (w / 15), y: q.y - 0.07 * (h / 15), k: 15 });
/** Das Gebiet um die Stadt: Fluesse, Bahn, Grenzen und Hoehenlinien treten hervor. w, h in Bildpunkten der Seite, s = Dichte */
export function regionSheet(P: AtlasPainter, num: number, trail: Trail, W: number, H: number, s: number): HTMLCanvasElement {
  const q = site(num),
    v = regionView(q, W, H);
  return sheet(Math.round(W * s), Math.round(H * s), (g, w, k) => {
    P.paint(g, w, k, { ...v, k: v.k * s }, trail);
    const [x, y] = AtlasPainter.at(v, W, H, q.x, q.y),
      r = 9 * s;
    g.strokeStyle = '#e8dcb4';
    g.lineWidth = 2 * s;
    g.beginPath();
    g.arc(x * s, y * s, r, 0, 7);
    g.stroke();
    g.fillStyle = '#c8362a';
    g.beginPath();
    g.arc(x * s, y * s, r * 0.5, 0, 7);
    g.fill();
    g.font = `600 ${22 * s}px Oswald`;
    g.textAlign = 'left';
    g.fillStyle = '#efe4c0';
    g.shadowColor = '#10160f';
    g.shadowBlur = 6 * s;
    g.fillText(native(entry(num)!).toUpperCase(), (x + 18) * s, (y - 12) * s);
    g.shadowBlur = 0;
  });
}
/** Lageplan aus den Kartendaten der geladenen Stadt, umgefaerbt wie die Karte; spot = Startplatz im Bild */
export function planSheet(
  L: BuiltLevel,
  W: number,
  H: number,
  s: number,
  at = L.b.spawn as { x: number; z: number },
): { c: HTMLCanvasElement; spot: { x: number; y: number } } {
  const src = paintMap(L, 1100),
    half = L.def.terrain.half,
    spot = { x: 0, y: 0 };
  const c = sheet(Math.round(W * s), Math.round(H * s), (g, w, k) => {
    g.fillStyle = '#39442f';
    g.fillRect(0, 0, w, k);
    const d = Math.max(w * 1.06, k * 1.35),
      sc = d / src.width,
      top = Math.round(1100 * 0.085),
      px = (v: number): number => ((v / half + 1) / 2) * 1100,
      // Ziel etwas neben die Mitte, damit die Linien wieder wandern
      ox = clamp(w * 0.44 - px(at.x) * sc, w - d, 0),
      oy = clamp(k * 0.56 - (top + px(at.z)) * sc, k - src.height * sc, 0);
    g.drawImage(src, ox, oy, d, src.height * sc);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = '#747f60';
    g.fillRect(0, 0, w, k);
    g.globalCompositeOperation = 'source-over';
    const v = g.createRadialGradient(w / 2, k / 2, k * 0.35, w / 2, k / 2, w * 0.66);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(6,9,7,.86)');
    g.fillStyle = v;
    g.fillRect(0, 0, w, k);
    spot.x = (ox + px(at.x) * sc) / s;
    spot.y = (oy + (top + px(at.z)) * sc) / s;
  });
  return { c, spot };
}
