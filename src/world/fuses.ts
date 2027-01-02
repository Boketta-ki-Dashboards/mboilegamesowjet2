import type { WorldBuilder } from './builder';
import type { RGB } from './materials';

/** Graue Blechkaesten neben Hauseingaengen, in denen eine Sicherung fehlt (0.17). Hoechstens drei je Stadt, weit voneinander. */
export const FUSE_LIGHT: RGB = [1, 0.83, 0.55];
const GREY: RGB = [0.46, 0.5, 0.49],
  DARK: RGB = [0.16, 0.18, 0.18];
export function fuseBoxes(b: WorldBuilder, max = 3): number[] {
  const C = b.col,
    out: number[] = [],
    free = (x: number, z: number, r: number): boolean =>
      ![...b.posters, ...b.devices].some((q) => Math.hypot(q.x - x, q.z - z) < r) &&
      !b.lockers.some((q) => Math.hypot(q.x - x, q.z - z) < 0.9),
    at: { x: number; z: number }[] = [];
  // Reihenfolge aus der Lage, nicht aus dem Zufall: dieselbe Stadt hat immer dieselben Kaesten
  const P = b.portals
    .filter((p) => p.door >= 0 && p.to === 0 && !b.doors[p.door].locked)
    .sort((p, q) => Math.hypot(q.x - b.spawn.x, q.z - b.spawn.z) - Math.hypot(p.x - b.spawn.x, p.z - b.spawn.z));
  for (const p of P) {
    if (out.length >= max) break;
    if (at.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 26)) continue;
    const s = Math.sin(p.yaw),
      c = Math.cos(p.yaw),
      // Boden vor der Tuer: p.y ist die Mitte der Oeffnung
      fl = C.ground(p.x + s * 0.9, p.z + c * 0.9, p.y, 1.6).y,
      on = (u: number, w: number): [number, number] => [p.x + c * u + s * w, p.z - s * u + c * w];
    search: for (const e of [0.75, 1.0, 1.3, 1.6])
      for (const k of [1, -1]) {
        const u = k * (p.w / 2 + e),
          [fx, fz] = on(u, 0.75);
        if (!C.clear(fx, fz, 0.3, fl + 0.1, 1.7).ok || Math.abs(C.ground(fx, fz, fl + 0.3, 0.6).y - fl) > 0.3) continue;
        // Wand suchen: in zwei Zentimetern Schritten, oben, mitte und unten gleich weit weg
        const hit = (du: number, h: number): number => {
            const [ax, az] = on(u + du, 0.75);
            for (let w = 0.7; w > -0.6; w -= 0.02) {
              const [bx, bz] = on(u + du, w);
              if (!C.los(ax, fl + h, az, bx, fl + h, bz, '', false)) return w + 0.02;
            }
            return NaN;
          },
          H = [hit(0, 1.45), hit(-0.18, 1.2), hit(0.18, 1.7)];
        if (H.some((h) => isNaN(h)) || Math.max(...H) - Math.min(...H) > 0.05) continue;
        const w = Math.max(...H),
          [x, z] = on(u, w);
        if (!free(x, z, 1.1)) continue;
        const f = b.frame(x, z, p.yaw, fl);
        b.box(f, 'sheet', 0, 1.45, 0.07, 0.4, 0.54, 0.14, { tint: GREY });
        b.box(f, 'sheet', 0, 1.45, 0.145, 0.34, 0.48, 0.012, { tint: [0.52, 0.56, 0.55] });
        b.box(f, 'metal', 0.13, 1.45, 0.16, 0.022, 0.07, 0.02, { tint: DARK });
        b.sign(f, 'ЭЛЕКТРОЩИТ', 'plate', 0, 1.59, 0.153, 0.27, 0.09);
        // Kabel zur Leuchte darueber
        b.box(f, 'metal', -0.1, 2.25, 0.03, 0.025, 1.06, 0.03, { tint: DARK });
        b.box(f, 'enamel', 0, 2.86, 0.16, 0.34, 0.1, 0.32, { tint: [0.2, 0.24, 0.22] });
        b.lamp(f, 0, 2.72, 0.24, FUSE_LIGHT, 15, 13, { kind: 'accent', group: 'fuse' + b.devices.length });
        out.push(b.device('fusebox', f, 0, 1.45, 0.15, 0));
        at.push({ x, z });
        break search;
      }
  }
  return out;
}
