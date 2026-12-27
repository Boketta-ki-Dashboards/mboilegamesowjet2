import * as THREE from 'three';
import type { Rig } from '../animations/rig';
import type { Tool } from '../story/everyday';
import { Parts, partsMaterial } from './parts';

/**
 * Werkzeug und Traglasten der Alltagsszenen. Jedes Stueck haengt an den wirklichen Haenden der Figur: Lage und Richtung folgen
 * nach jedem Bild den Handknochen, nicht einer eigenen Animation.
 */
const WOOD = 0x6a4c2c,
  DARK = 0x3a2b1c,
  IRON = 0x4a4d50,
  SHEET = 0x8d9294,
  JUTE = 0x8a7450,
  RED = 0x6e2018,
  GEO: Record<Tool, (p: Parts) => Parts> = {
    // Stiele laufen entlang +y, der Griff sitzt im Ursprung
    broom: (p) => p.rod(WOOD, 0, -0.1, 0, 0.014, 0.016, 1.3).rod(DARK, 0, -0.88, 0, 0.04, 0.15, 0.42, 0, 0, 0, 9),
    shovel: (p) => p.rod(WOOD, 0, -0.1, 0, 0.016, 0.017, 1.1).box(IRON, 0, -0.78, 0.02, 0.24, 0.3, 0.02, 0.14),
    hammer: (p) => p.rod(WOOD, 0, 0.1, 0, 0.014, 0.017, 0.34).box(IRON, 0, 0.27, 0.01, 0.045, 0.05, 0.15),
    wrench: (p) => p.box(SHEET, 0, 0.09, 0, 0.02, 0.24, 0.035).box(SHEET, 0, 0.22, 0, 0.022, 0.05, 0.07),
    beater: (p) => p.rod(WOOD, 0, 0.16, 0, 0.011, 0.014, 0.5).box(0x9a7a48, 0, 0.52, 0, 0.02, 0.26, 0.2),
    axe: (p) => p.rod(WOOD, 0, 0.14, 0, 0.016, 0.02, 0.66).box(IRON, 0, 0.42, 0.06, 0.03, 0.1, 0.2),
    saw: (p) => p.box(SHEET, 0, -0.02, 0.34, 0.006, 0.12, 0.56).box(WOOD, 0, 0, 0.02, 0.03, 0.13, 0.1),
    paddle: (p) => p.rod(WOOD, 0, -0.35, 0, 0.018, 0.018, 1.0).box(WOOD, 0, -0.92, 0, 0.16, 0.26, 0.03),
    crate: (p) => {
      for (const y of [-0.12, 0, 0.12])
        for (const s of [-1, 1]) p.box(WOOD, 0, y, s * 0.17, 0.5, 0.09, 0.02).box(WOOD, s * 0.25, y, 0, 0.02, 0.09, 0.34);
      return p.box(DARK, 0, -0.17, 0, 0.48, 0.02, 0.32).box(DARK, 0, 0.06, 0, 0.44, 0.02, 0.28);
    },
    basket: (p) => p.rod(0x7a5c34, 0, -0.02, 0, 0.25, 0.19, 0.24, 0, 0, 0, 10).ball(0xb8b2a4, 0, 0.09, 0, 0.21, 0.42),
    tray: (p) =>
      p.box(WOOD, 0, 0, 0.04, 0.5, 0.025, 0.34).ball(0xa87438, -0.12, 0.05, 0.04, 0.1, 0.55).ball(0xa87438, 0.12, 0.05, 0.02, 0.1, 0.55),
    pot: (p) => p.ball(0x9a5c38, 0, -0.02, 0.02, 0.17, 1.1).rod(0x9a5c38, 0, 0.19, 0.02, 0.09, 0.07, 0.1, 0, 0, 0, 10),
    sack: (p) =>
      p.ball(JUTE, 0, 0, 0, 0.23, 0.72).box(JUTE, 0, 0.02, -0.2, 0.3, 0.22, 0.24, 0.3).rod(DARK, 0, 0.02, 0.24, 0.05, 0.03, 0.08, 1.4),
    cup: (p) => p.rod(0xd6cfbf, 0, 0.03, 0.02, 0.036, 0.03, 0.08, 0, 0, 0, 9).box(0x9aa0a2, 0, 0.02, 0.06, 0.01, 0.05, 0.02),
    bayan: (p) =>
      p
        .box(RED, -0.16, 0, 0.05, 0.13, 0.34, 0.2)
        .box(0x17130f, 0, 0, 0.05, 0.2, 0.31, 0.17)
        .box(RED, 0.16, 0, 0.05, 0.12, 0.34, 0.2)
        .box(0xd8d2c0, -0.235, 0, 0.09, 0.02, 0.28, 0.07),
    camera: (p) =>
      p
        .box(0x15151a, 0, 0.02, 0.05, 0.15, 0.09, 0.05)
        .rod(0x15151a, 0, 0.01, 0.1, 0.034, 0.034, 0.06, Math.PI / 2)
        .box(SHEET, 0, 0.1, 0.05, 0.05, 0.08, 0.05),
    board: (p) => p.box(WOOD, 0, 0.1, 0.02, 0.22, 0.3, 0.012).box(0xc9c2ac, 0, 0.09, 0.03, 0.19, 0.25, 0.004),
    bucket: (p) => p.rod(SHEET, 0, -0.3, 0, 0.14, 0.1, 0.26, 0, 0, 0, 10).rod(IRON, 0, -0.08, 0, 0.004, 0.004, 0.2),
    case: (p) =>
      p
        .box(0x4a2d1a, 0, -0.24, 0, 0.16, 0.34, 0.52)
        .box(DARK, 0, -0.05, 0, 0.03, 0.03, 0.16)
        .box(0x9a8a5a, 0.082, -0.18, 0.14, 0.01, 0.05, 0.05),
    lantern: (p) =>
      p
        .rod(IRON, 0, -0.04, 0, 0.004, 0.004, 0.12)
        .rod(IRON, 0, -0.11, 0, 0.03, 0.06, 0.04, 0, 0, 0, 8)
        .rod(0xffd890, 0, -0.19, 0, 0.045, 0.045, 0.12, 0, 0, 0, 8)
        .rod(IRON, 0, -0.27, 0, 0.06, 0.06, 0.03, 0, 0, 0, 8),
    barrow: (p) => {
      for (const s of [-1, 1]) p.box(WOOD, s * 0.24, -0.02, 0.6, 0.04, 0.05, 1.5, 0.12).box(IRON, s * 0.2, -0.32, 0.4, 0.03, 0.42, 0.03);
      return p
        .box(IRON, 0, 0.06, 0.86, 0.56, 0.26, 0.7, 0.1)
        .ball(0x14130f, 0, 0.2, 0.86, 0.26, 0.45)
        .rod(DARK, 0, -0.4, 1.36, 0.17, 0.17, 0.06, 0, 0, Math.PI / 2, 12);
    },
    rope: (p) => p.rod(JUTE, 0, -0.42, 1.3, 0.014, 0.014, 2.8, Math.PI / 2 + 0.32),
    net: (p) => {
      for (let i = 0; i < 7; i++) p.rod(0x3d5a4a, -0.3 + i * 0.1, -0.16, 0.1, 0.005, 0.005, 0.62, 0.7, 0, Math.sin(i * 2) * 0.1, 4);
      for (let i = 0; i < 6; i++) p.rod(0x3d5a4a, 0, 0.02 - i * 0.075, 0.27 - i * 0.075, 0.005, 0.005, 0.62, 0, 0, Math.PI / 2, 4);
      return p.ball(0xb0703a, -0.24, -0.38, -0.06, 0.04).ball(0xb0703a, 0.2, -0.36, -0.05, 0.04);
    },
  };
const A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  C = new THREE.Vector3(),
  D = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0),
  X = new THREE.Vector3(1, 0, 0);
const HEFT: ReadonlySet<Tool> = new Set(['hammer', 'wrench', 'beater', 'axe']),
  FRONT: ReadonlySet<Tool> = new Set(['crate', 'basket', 'tray', 'pot', 'bayan', 'camera', 'net', 'barrow', 'rope']),
  HANG: ReadonlySet<Tool> = new Set(['bucket', 'case', 'lantern']);
export class ToolBox {
  private pool = new Map<Tool, THREE.Mesh[]>();
  private geo = new Map<Tool, THREE.BufferGeometry>();
  private mat = partsMaterial(THREE.DoubleSide);
  /** Nimmt ein Stueck aus dem Kasten; gebaut wird es erst, wenn es zum ersten Mal gebraucht wird. */
  take(k: Tool): THREE.Mesh {
    const free = this.pool.get(k)?.pop();
    if (free) return free;
    let g = this.geo.get(k);
    if (!g) this.geo.set(k, (g = GEO[k](new Parts()).done()));
    const m = new THREE.Mesh(g, this.mat);
    m.name = 'tool:' + k;
    return m;
  }
  give(k: Tool, m: THREE.Mesh): void {
    m.removeFromParent();
    const L = this.pool.get(k);
    if (L) L.push(m);
    else this.pool.set(k, [m]);
  }
  /** Legt das Stueck in die Haende; `r` liefert die Handknochen im Raum der Figur. */
  place(k: Tool, m: THREE.Mesh, r: Rig): void {
    r.current('middle_01_r', A);
    r.current('middle_01_l', B);
    if (HEFT.has(k) || k === 'saw' || k === 'cup') {
      m.position.copy(A);
      if (k === 'cup') {
        m.quaternion.identity();
        return;
      }
      r.current('lowerarm_r', C);
      D.copy(A).sub(C).normalize();
      if (k === 'saw') {
        m.quaternion.setFromUnitVectors(C.set(0, 0, 1), D.setX(0).normalize());
        return;
      }
      // Der Stiel steht quer zum Unterarm: beim Ausholen zeigt der Kopf nach hinten, beim Schlag nach vorn
      m.quaternion.setFromUnitVectors(UP, C.crossVectors(D, X).addScaledVector(D, 0.55).normalize());
      return;
    }
    if (k === 'broom' || k === 'shovel') {
      // Stiel durch beide Haende, das Blatt jenseits der unteren
      m.position.lerpVectors(A, B, 0.5);
      D.copy(A).sub(B);
      if (D.lengthSq() < 1e-4) D.copy(UP);
      if (k === 'broom') D.set(D.x * 0.5, 0.94, -0.3);
      m.quaternion.setFromUnitVectors(UP, D.normalize());
      return;
    }
    if (k === 'paddle') {
      m.position.lerpVectors(A, B, 0.5);
      m.quaternion.setFromUnitVectors(UP, D.set((B.x + A.x) * 0.4, 0.94, -0.34).normalize());
      return;
    }
    if (k === 'sack') {
      r.current('upperarm_r', C);
      m.position.set(C.x * 0.9, C.y + 0.18, C.z - 0.06);
      m.quaternion.identity();
      return;
    }
    if (HANG.has(k)) {
      m.position.copy(A);
      m.quaternion.identity();
      return;
    }
    if (k === 'board') {
      m.position.copy(B);
      m.rotation.set(-0.75, 0, 0);
      return;
    }
    if (FRONT.has(k)) {
      m.position.lerpVectors(A, B, 0.5);
      if (k === 'crate' || k === 'basket' || k === 'pot') m.position.y += 0.1;
      if (k === 'barrow') m.position.y += 0;
      m.quaternion.identity();
      if (k === 'bayan') m.scale.x = 0.8 + Math.abs(A.x - B.x) * 0.9;
    }
  }
  dispose(): void {
    this.geo.forEach((g) => g.dispose());
    this.mat.dispose();
  }
}
