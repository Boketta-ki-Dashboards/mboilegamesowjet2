import * as THREE from 'three';
import type { PortalDef, WorldBuilder } from '../world/builder';

/**
 * Was kann die Kamera hinter Waenden ueberhaupt sehen? Innenraeume haengen nur ueber Oeffnungen mit der Aussenwelt zusammen.
 * Sind alle Oeffnungen eines Raums zu oder ausserhalb des Bildes, wird draussen gar nichts gezeichnet, und umgekehrt.
 * Raeume ohne eingetragene Oeffnung (der Bus rundum aus Glas) gelten immer als offen.
 */
const P = new THREE.Vector4(),
  M = new THREE.Matrix4(),
  C = new THREE.Matrix4();
/** So nah an der Schwelle steht die Kamera schon halb in der Oeffnung */ const NEAR = 1.5;

export class Sight {
  private by = new Map<number, PortalDef[]>();
  /** Aussenwelt im Bild? */ outside = true;
  /** Sichtbare Raeume */ readonly zones = new Set<number>();
  /** Bildausschnitt, durch den man die Aussenwelt sieht; aus einem Raum heraus nur die Tueroeffnung */ readonly frustum =
    new THREE.Frustum();
  /** Ausschnitt in Bildkoordinaten -1..1 */ private box = [-1, -1, 1, 1];
  constructor(
    private b: WorldBuilder,
    /** Tuer ganz geschlossen und undurchsichtig? */ private shut: (door: number) => boolean,
  ) {
    for (const p of b.portals) {
      const l = this.by.get(p.zone);
      if (l) l.push(p);
      else this.by.set(p.zone, [p]);
    }
  }
  /** Rechteck der Oeffnung im Bild oder null, wenn sie nicht zu sehen ist. */
  private rect(p: PortalDef, eye: THREE.Vector3, within: readonly number[]): [number, number, number, number] | null {
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw);
    if (Math.hypot(eye.x - p.x, eye.z - p.z) < NEAR + p.w / 2 && Math.abs(eye.y - p.y) < p.h / 2 + 1.2) return [-1, -1, 1, 1];
    let x0 = 9,
      y0 = 9,
      x1 = -9,
      y1 = -9,
      behind = 0;
    for (let i = 0; i < 4; i++) {
      const a = (i & 1 ? 0.5 : -0.5) * p.w + (i & 1 ? 0.25 : -0.25),
        h = (i & 2 ? 0.5 : -0.5) * p.h + (i & 2 ? 0.25 : -0.25);
      P.set(p.x + c * a, p.y + h, p.z - s * a, 1).applyMatrix4(M);
      if (P.w < 0.05) {
        behind++;
        continue;
      }
      x0 = Math.min(x0, P.x / P.w);
      x1 = Math.max(x1, P.x / P.w);
      y0 = Math.min(y0, P.y / P.w);
      y1 = Math.max(y1, P.y / P.w);
    }
    if (behind === 4) return null;
    // Teilweise hinter der Kamera: Ausdehnung im Bild unbekannt, also vorsichtshalber alles
    if (behind) return [within[0], within[1], within[2], within[3]];
    if (x1 < within[0] || x0 > within[2] || y1 < within[1] || y0 > within[3]) return null;
    return [Math.max(x0, within[0]), Math.max(y0, within[1]), Math.min(x1, within[2]), Math.min(y1, within[3])];
  }
  /** `zone` ist der Raum, in dem die Kamera steht (0 = draussen). */
  update(cam: THREE.PerspectiveCamera, zone: number): void {
    const eye = cam.position,
      Z = this.zones,
      B = this.box;
    M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    Z.clear();
    B[0] = B[1] = -1;
    B[2] = B[3] = 1;
    this.outside = true;
    const own = zone ? this.by.get(zone) : undefined;
    if (zone) Z.add(zone);
    if (own) {
      let [x0, y0, x1, y1] = [9, 9, -9, -9];
      for (const p of own) {
        // Dicht vor einer geschlossenen Tuer sieht man durch den Spalt am Sturz
        if (p.door >= 0 && this.shut(p.door) && Math.hypot(eye.x - p.x, eye.z - p.z) > 3) continue;
        const r = this.rect(p, eye, [-1, -1, 1, 1]);
        if (!r) continue;
        x0 = Math.min(x0, r[0]);
        y0 = Math.min(y0, r[1]);
        x1 = Math.max(x1, r[2]);
        y1 = Math.max(y1, r[3]);
      }
      this.outside = x1 > x0;
      if (!this.outside) return;
      [B[0], B[1], B[2], B[3]] = [x0, y0, x1, y1];
    }
    // Bildausschnitt auf die Oeffnung verengen: dieselbe Kamera, nur mit kleinerem Fenster
    const sx = 2 / (B[2] - B[0]),
      sy = 2 / (B[3] - B[1]);
    C.set(sx, 0, 0, (-(B[2] + B[0]) * sx) / 2, 0, sy, 0, (-(B[3] + B[1]) * sy) / 2, 0, 0, 1, 0, 0, 0, 0, 1);
    this.frustum.setFromProjectionMatrix(C.multiply(M));
    for (const d of this.b.zones) {
      if (!d.id || d.id === zone) continue;
      const l = this.by.get(d.id),
        dist = Math.hypot(d.x - eye.x, d.z - eye.z);
      if (!l) {
        if (dist < d.r + 26) Z.add(d.id);
        continue;
      }
      if (dist > d.r + 26) continue;
      for (const p of l) {
        if (p.door >= 0 && this.shut(p.door)) continue;
        // Von hinten sieht man nur die Hauswand
        if ((eye.x - p.x) * Math.sin(p.yaw) + (eye.z - p.z) * Math.cos(p.yaw) < -0.6) continue;
        if (this.rect(p, eye, B)) {
          Z.add(d.id);
          break;
        }
      }
    }
  }
}
