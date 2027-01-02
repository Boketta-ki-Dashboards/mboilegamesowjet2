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
type Rect = [number, number, number, number];
/** So nah an der Schwelle steht die Kamera schon halb in der Oeffnung */ const NEAR = 1.5;
/** Offene Fenster von draussen: ab hier haengt eine dunkle Scheibe davor, erst naeher wird das Zimmer dahinter gezeichnet */
const VEIL: [number, number] = [12.4, 13.4];

export class Sight {
  private by = new Map<number, PortalDef[]>();
  /** Aussenwelt im Bild? */ outside = true;
  /** Sichtbare Raeume */ readonly zones = new Set<number>();
  /** Offene Fenster, die gerade nur als dunkle Scheibe zu sehen sind */ readonly veiled = new Set<PortalDef>();
  /** Bildausschnitt, durch den man die Aussenwelt sieht; aus einem Raum heraus nur die Tueroeffnung */ readonly frustum =
    new THREE.Frustum();
  /** Ausschnitt in Bildkoordinaten -1..1 */ private box = [-1, -1, 1, 1];
  constructor(
    private b: WorldBuilder,
    /** Tuer ganz geschlossen und undurchsichtig? */ private shut: (door: number) => boolean,
  ) {
    for (const p of b.portals)
      for (const z of p.to ? [p.zone, p.to] : [p.zone]) {
        const l = this.by.get(z);
        if (l) l.push(p);
        else this.by.set(z, [p]);
      }
  }
  /** Offenes Fenster nach draussen, keine Tuer */
  static pane(p: PortalDef): boolean {
    return p.door < 0 && !p.to && p.h < 1.7 && p.w < 1.7;
  }
  private readonly cone = new THREE.Frustum();
  /** Ausschnitt, durch den man den Raum z sieht, oder null, wenn er ganz oder gar nicht zu sehen ist. */
  cutout(z: number): THREE.Frustum | null {
    const r = this.seen.get(z);
    if (!r || (r[0] <= -0.99 && r[1] <= -0.99 && r[2] >= 0.99 && r[3] >= 0.99)) return null;
    return Sight.narrow(this.cone, r);
  }
  /** Dieselbe Kamera, nur mit kleinerem Fenster */
  private static narrow(out: THREE.Frustum, r: Rect | number[]): THREE.Frustum {
    const sx = 2 / Math.max(0.001, r[2] - r[0]),
      sy = 2 / Math.max(0.001, r[3] - r[1]);
    C.set(sx, 0, 0, (-(r[2] + r[0]) * sx) / 2, 0, sy, 0, (-(r[3] + r[1]) * sy) / 2, 0, 0, 1, 0, 0, 0, 0, 1);
    return out.setFromProjectionMatrix(C.multiply(M));
  }
  /** Rechteck der Oeffnung im Bild oder null, wenn sie nicht zu sehen ist. */
  private rect(p: PortalDef, eye: THREE.Vector3, within: Rect): Rect | null {
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw);
    if (Math.hypot(eye.x - p.x, eye.z - p.z) < NEAR + p.w / 2 && Math.abs(eye.y - p.y) < p.h / 2 + 1.2) return within;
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
  /** Ausschnitt je Raum, durch den man ihn sieht; [2] < [0] = nicht zu sehen */ private seen = new Map<number, Rect>();
  private queue: number[] = [];
  /** Merkt, dass man den Raum z durch den Ausschnitt r sieht. */
  private reach(z: number, r: Rect): void {
    const h = this.seen.get(z);
    if (!h) this.seen.set(z, [r[0], r[1], r[2], r[3]]);
    else {
      if (r[0] >= h[0] - 0.01 && r[1] >= h[1] - 0.01 && r[2] <= h[2] + 0.01 && r[3] <= h[3] + 0.01) return;
      h[0] = Math.min(h[0], r[0]);
      h[1] = Math.min(h[1], r[1]);
      h[2] = Math.max(h[2], r[2]);
      h[3] = Math.max(h[3], r[3]);
    }
    this.queue.push(z);
  }
  /** `zone` ist der Raum, in dem die Kamera steht (0 = draussen). */
  update(cam: THREE.PerspectiveCamera, zone: number): void {
    const eye = cam.position,
      Z = this.zones,
      B = this.box,
      Q = this.queue;
    M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    Z.clear();
    this.seen.clear();
    Q.length = 0;
    // Raeume ohne eingetragene Oeffnung (der Bus aus Glas) gelten in beide Richtungen als offen
    this.reach(zone && !this.by.has(zone) ? 0 : zone, FULL);
    if (zone) Z.add(zone);
    // Von Oeffnung zu Oeffnung: Treppenhaus, Wohnung, Balkon, Hof. Jeder Schritt verengt den Ausschnitt
    for (let h = 0; h < Q.length && h < 60; h++) {
      const z = Q[h],
        r = this.seen.get(z)!;
      if (z) Z.add(z);
      if (z === 0) {
        for (const d of this.b.zones) {
          if (!d.id || d.id === zone) continue;
          const l = this.by.get(d.id),
            dist = Math.hypot(d.x - eye.x, d.z - eye.z);
          if (!l) {
            if (dist < d.r + 26) Z.add(d.id);
            continue;
          }
          if (dist > d.r + 26) continue;
          for (const p of l) if (!p.to) this.through(p, d.id, 1, eye, r);
        }
        continue;
      }
      for (const p of this.by.get(z) ?? []) this.through(p, p.zone === z ? p.to : p.zone, p.zone === z ? -1 : 1, eye, r);
    }
    const o = this.seen.get(0);
    this.outside = !!o;
    if (!o) return;
    [B[0], B[1], B[2], B[3]] = o;
    Sight.narrow(this.frustum, B);
  }
  /** Blick durch die Oeffnung p in den Raum `to`. side 1 = von der Seite, auf die yaw zeigt; -1 = aus dem Raum heraus. */
  private through(p: PortalDef, to: number, side: 1 | -1, eye: THREE.Vector3, r: Rect): void {
    const dx = eye.x - p.x,
      dz = eye.z - p.z;
    // Dicht vor einer geschlossenen Tuer sieht man durch den Spalt am Sturz; zwischen zwei Raeumen gibt es ihn nicht
    if (p.door >= 0 && this.shut(p.door) && (side > 0 || p.to > 0 || Math.hypot(dx, dz) > 3)) return;
    // Von der falschen Seite sieht man nur die Wand
    if ((dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) * side < -0.6) return;
    if (side > 0 && Sight.pane(p)) {
      const far = Math.hypot(dx, dz) > VEIL[this.veiled.has(p) ? 0 : 1];
      if (far) this.veiled.add(p);
      else this.veiled.delete(p);
      if (far) return;
    }
    const q = this.rect(p, eye, r);
    if (q) this.reach(to, q);
  }
}
const FULL: Rect = [-1, -1, 1, 1];
