import * as THREE from 'three';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';

/**
 * Vereinfachte Fassungen fuer die Ferne: dieselben Eckpunkte (samt Gelenkgewichten, Farben und Texturlage), nur weniger
 * Dreiecke. Wird beim Laden einmal je Modell berechnet und mit ihm im Speicher gehalten.
 */
export const lodReady = (): Promise<void> => MeshoptSimplifier.ready;
export function thin(g: THREE.BufferGeometry, ratio: number, error: number): THREE.BufferGeometry {
  const key = 'lod' + ratio,
    had = g.userData[key] as THREE.BufferGeometry | undefined;
  if (had) return had;
  const P = g.getAttribute('position'),
    I = g.index;
  if (!I || I.count < 900 || !MeshoptSimplifier.supported) return (g.userData[key] = g);
  const pos = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    pos[i * 3] = P.getX(i);
    pos[i * 3 + 1] = P.getY(i);
    pos[i * 3 + 2] = P.getZ(i);
  }
  const [idx] = MeshoptSimplifier.simplify(Uint32Array.from(I.array), pos, 3, Math.floor((I.count * ratio) / 3) * 3, error);
  const o = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) o.setAttribute(k, a);
  o.setIndex(P.count > 65535 ? new THREE.BufferAttribute(idx, 1) : new THREE.BufferAttribute(Uint16Array.from(idx), 1));
  o.morphAttributes = g.morphAttributes;
  o.morphTargetsRelative = g.morphTargetsRelative;
  o.boundingSphere = g.boundingSphere;
  o.boundingBox = g.boundingBox;
  o.userData.cached = true;
  return (g.userData[key] = o);
}
