import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Adapt, RASTER_STEPS, STEPS } from '../../src/render/adapt';
import { Sight } from '../../src/render/visibility';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';

const cam = (x: number, y: number, z: number, yaw: number): THREE.PerspectiveCamera => {
  const c = new THREE.PerspectiveCamera(75, 16 / 9, 0.05, 300);
  c.rotation.order = 'YXZ';
  c.position.set(x, y, z);
  c.rotation.y = yaw;
  c.updateMatrixWorld(true);
  return c;
};
const built = new Map<number, BuiltLevel>();
const level = async (n: number): Promise<BuiltLevel> => {
  if (!built.has(n)) built.set(n, buildLevel(await entry(n)!.load()));
  return built.get(n)!;
};

describe('Was hinter Waenden liegt, wird nicht gezeichnet', () => {
  it('im Zimmer mit geschlossener Tuer entfaellt die Stadt; offen oder dicht davor ist sie wieder da', async () => {
    const L = await level(1),
      p = L.b.portals.find(
        (q) => q.door >= 0 && L.nav.nearest(q.x - Math.sin(q.yaw) * 4.5, q.y - 1, q.z - Math.cos(q.yaw) * 4.5, 1.5) >= 0,
      )!,
      n = [Math.sin(p.yaw), Math.cos(p.yaw)];
    let shut = true;
    const S = new Sight(L.b, () => shut),
      // 4,5 m im Raum, Blick zur Tuer
      c = cam(p.x - n[0] * 4.5, p.y, p.z - n[1] * 4.5, Math.atan2(-n[0], -n[1]));
    const own = L.b.portals.filter((q) => q.zone === p.zone);
    S.update(c, p.zone);
    expect(S.outside).toBe(own.some((q) => q.door < 0) ? S.outside : false);
    shut = false;
    S.update(c, p.zone);
    expect(S.outside).toBe(true);
    // Direkt vor der geschlossenen Tuer bleibt der Spalt am Sturz sichtbar
    shut = true;
    S.update(cam(p.x - n[0] * 1.2, p.y, p.z - n[1] * 1.2, Math.atan2(-n[0], -n[1])), p.zone);
    expect(S.outside).toBe(true);
  });
  it('durch eine Tueroeffnung zaehlt nur, was im Ausschnitt liegt', async () => {
    const L = await level(1),
      p = L.b.portals.find((q) => L.b.portals.filter((o) => o.zone === q.zone).length === 1)!,
      n = [Math.sin(p.yaw), Math.cos(p.yaw)],
      S = new Sight(L.b, () => false);
    S.update(cam(p.x - n[0] * 5, p.y, p.z - n[1] * 5, Math.atan2(-n[0], -n[1])), p.zone);
    const at = (d: number, side: number): THREE.Sphere =>
      new THREE.Sphere(new THREE.Vector3(p.x + n[0] * d + n[1] * side, p.y, p.z + n[1] * d - n[0] * side), 0.5);
    expect(S.frustum.intersectsSphere(at(12, 0))).toBe(true);
    expect(S.frustum.intersectsSphere(at(12, 14))).toBe(false);
  });
  it('von draussen: Raeume ohne eingetragene Oeffnung gelten immer als einsehbar', async () => {
    for (const n of [1, 10, 13]) {
      const L = await level(n),
        S = new Sight(L.b, () => true);
      const open = L.b.zones.filter((z) => z.id && !L.b.portals.some((p) => p.zone === z.id));
      for (const z of open) {
        S.update(cam(z.x + 8, z.y0 + 2, z.z, 0), 0);
        expect(S.zones.has(z.id), `${n}: ${z.name}`).toBe(true);
      }
      S.update(cam(L.b.spawn.x, L.b.spawn.y + 1.6, L.b.spawn.z, 0), 0);
      expect(S.outside).toBe(true);
    }
  });
});

describe('Anpassbare Aufloesung', () => {
  const run = (A: Adapt, fps: number, sec: number): number => {
    let n = 0;
    for (let t = 0; t < sec; t += 1 / fps) if (A.add(1 / fps)) n++;
    return n;
  };
  it('bleibt bei fluessigem Bild unveraendert und hat eine feste Untergrenze', () => {
    const A = new Adapt();
    expect(run(A, 60, 60)).toBe(0);
    expect(A.scale).toBe(1);
    run(A, 25, 60);
    expect(A.scale).toBe(STEPS[STEPS.length - 1]);
    expect(A.scale).toBeGreaterThanOrEqual(0.6);
  });
  it('ein einzelner Aussetzer oder ein kurzes langsames Fenster aendert nichts', () => {
    const A = new Adapt();
    A.add(0.4);
    run(A, 50, 1.6);
    run(A, 60, 5);
    expect(A.scale).toBe(1);
  });
  it('geht nur auf Probe wieder hoch und pendelt nicht: gescheiterte Proben werden seltener', () => {
    const A = new Adapt();
    let n = 0;
    // Ein Geraet, das nur in der kleineren Stufe 60 Bilder schafft
    for (let t = 0; t < 600;) {
      const f = A.scale === 1 ? 45 : 60;
      if (A.add(1 / f)) n++;
      t += 1 / f;
    }
    expect(n).toBeLessThan(12);
  });
  it('im Raster gibt es nur zwei Stufen', () => {
    const A = new Adapt(RASTER_STEPS);
    run(A, 20, 40);
    expect(A.scale).toBe(0.6);
    A.use(STEPS);
    expect(A.scale).toBe(1);
  });
});
