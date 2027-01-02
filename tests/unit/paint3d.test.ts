import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { charmGeo } from '../../src/render/charmkit';
import { raster, solid } from '../../src/ui/paint3d';
import { PIECES } from '../../src/story/collection';

const W = 96,
  px = new Uint32Array(W * W),
  zb = new Float32Array(W * W),
  rgb = (x: number, y: number): [number, number, number, number] => {
    const c = px[Math.round(y) * W + Math.round(x)];
    return [c & 255, (c >> 8) & 255, (c >> 16) & 255, c >>> 24];
  };
describe('Kleine Modelle in Tasche und Sammlung', () => {
  it('eine aufgelegte Scheibe bleibt beim Drehen vorn, und von hinten sieht man sie nicht', () => {
    const disc = (r: number, z: number, c: number): THREE.Mesh => {
        const m = new THREE.Mesh(
          new THREE.CylinderGeometry(r, r, 0.1, 24).rotateX(Math.PI / 2),
          new THREE.MeshStandardMaterial({ color: c }),
        );
        m.position.z = z;
        return m;
      },
      g = new THREE.Group();
    // Erst das blaue Blatt, dann die groessere goldene Scheibe dahinter: Die Reihenfolge darf nichts bedeuten
    g.add(disc(0.8, 0.03, 0x0000ff), disc(1, 0, 0xffaa00));
    const s = solid(g);
    for (let a = -1.1; a <= 1.1; a += 0.1) {
      raster(s, a, 0.18, 1, true, W, W, px, zb);
      for (const [u, v] of [
        [0, 0],
        [0.4, 0],
        [-0.4, 0],
        [0, 0.3],
        [0, -0.3],
      ]) {
        const k = (W * 0.47) / s.r,
          q = new THREE.Vector3(u, v, 0.08).sub(s.mid).applyEuler(new THREE.Euler(0.18, a, 0)),
          c = rgb(W / 2 + q.x * k - 0.5, W / 2 - q.y * k - 0.5);
        expect(c[3], `${a.toFixed(1)}`).toBe(255);
        expect(c[2], `${a.toFixed(1)} ${u}/${v}`).toBeGreaterThan(c[0]);
      }
      raster(s, a + Math.PI, 0.18, 1, true, W, W, px, zb);
      expect(rgb(W / 2, W / 2)[0]).toBeGreaterThan(rgb(W / 2, W / 2)[2]);
    }
  });
  it('jeder Anhaenger ergibt in jeder Drehung ein Bild, das nicht ueber den Rand laeuft', () => {
    for (const p of PIECES.filter((q) => q.kind === 'charm')) {
      const s = solid(charmGeo(p.id)!);
      for (const a of [0, 0.8, 1.6, 2.4, 3.2]) {
        raster(s, a, 0.18, 1, true, W, W, px, zb);
        let n = 0,
          edge = 0;
        for (let i = 0; i < W * W; i++)
          if (px[i]) {
            n++;
            if (i % W === 0 || i % W === W - 1 || i < W || i >= W * (W - 1)) edge++;
          }
        expect(n, p.id).toBeGreaterThan(60);
        expect(edge, p.id).toBe(0);
      }
    }
  });
});
