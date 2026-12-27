import * as THREE from 'three';
import type { Rig } from '../animations/rig';
import type { Civilian } from '../gameplay/civilians';
import { clamp, lerp, smooth } from '../engine/math';
import type { Character } from './characters';
import { canvas } from './haunt';

/** Koerperhaltungen der Ueberwachung. Alle Bewohner koennen sie einnehmen; die Rolle ist daran nicht zu erkennen. */
type Side = [number, 'l' | 'r'];
const BOTH: Side[] = [
  [1, 'l'],
  [-1, 'r'],
];
/** Liefert true, wenn diese Haltung die gewoehnlichen Gesten ersetzt. */
export function statePose(r: Rig, c: Civilian, t: number, strain: number): boolean {
  const T = c.actT;
  switch (c.act) {
    case 'phone': {
      // Hoerer am Ohr, die freie Hand waehlt, danach haengt sie herab
      const k = smooth(0, 0.5, T),
        dial = T > 0.5 && T < 2.1 ? 1 : 0,
        w = Math.sin(T * 9) * 0.12 * dial;
      r.aim('upperarm_l', lerp(0.17, 0.42, k), lerp(-1, -0.38, k), lerp(0, 0.42, k));
      r.aim('lowerarm_l', lerp(0.04, -0.52, k), lerp(-1, 0.9, k), lerp(0.14, 0.14, k));
      r.aim('hand_l', -0.3, 0.85, 0.2);
      r.fingers('l', 1.2);
      r.aim('upperarm_r', -0.14, lerp(-1, -0.45, dial), lerp(0, 0.75, dial));
      r.aim('lowerarm_r', 0.04 + w, lerp(-0.98, 0.32 + w, dial), lerp(0.16, 0.95, dial));
      r.fingers('r', dial ? 0.7 : 0.35);
      r.rot('head', 0.12 + 0.1 * dial, c.head * 0.3, 0.16);
      r.rot('spine_01', 0.05, 0);
      return true;
    }
    case 'tell': {
      // Vorgebeugt, eine Hand halb vor dem Mund
      const k = smooth(0, 0.5, T);
      r.rot('spine_01', 0.16 * k, 0);
      r.rot('head', 0.05, 0.12 * Math.sin(t * 2.3), 0);
      r.aim('upperarm_r', -0.1, lerp(-1, -0.62, k), lerp(0, 0.6, k));
      r.aim('lowerarm_r', lerp(-0.04, 0.34, k), lerp(-1, 0.82, k), 0.42);
      r.fingers('r', 0.2);
      if (c.gesture === 'point') {
        const g = smooth(0.6, 1, T);
        r.aim('upperarm_l', 0.2, lerp(-1, -0.06, g), lerp(0, 0.95, g));
        r.aim('lowerarm_l', 0.1, lerp(-1, 0.02, g), 1);
        r.fingers('l', 0.4);
      }
      return true;
    }
    case 'block': {
      // Breitbeinig, eine Hand flach erhoben, die andere in der Tasche oder am Koffer
      const k = smooth(0, 0.35, T),
        up = 0.5 + 0.5 * Math.sin(t * 0.9 + c.id);
      r.aim('upperarm_l', 0.24, lerp(-1, -0.42, k), lerp(0, 0.72, k));
      r.aim('lowerarm_l', 0.02, lerp(-1, 0.55 + up * 0.12, k), 0.8);
      r.aim('hand_l', 0.02, 1, 0.12);
      r.fingers('l', 0.06, 0.6);
      r.aim('upperarm_r', -0.3, -0.96, 0.06);
      r.aim('lowerarm_r', 0.1, -0.95, 0.32);
      r.aim('thigh_l', 0.2, -1, 0.02);
      r.aim('thigh_r', -0.2, -1, 0.02);
      r.rot('head', -0.02, c.head * 0.5, 0);
      return true;
    }
    case 'stagger': {
      // Aus dem Gleichgewicht: Arme rudern, Oberkoerper kippt weg
      const k = Math.sin(clamp(T / 0.8, 0, 1) * Math.PI),
        w = Math.sin(T * 17);
      r.rot('spine_01', -0.18 * k, 0.2 * k, 0.32 * k);
      r.rot('head', 0.1 * k, -0.3 * k, -0.2 * k);
      for (const [s, e] of BOTH) {
        r.aim('upperarm_' + e, s * lerp(0.17, 0.95, k), lerp(-1, 0.05 + w * s * 0.3, k), 0.2);
        r.aim('lowerarm_' + e, s * lerp(0.04, 0.6, k), lerp(-1, 0.4, k), 0.45);
        r.fingers(e, 0.15, 0.7);
      }
      r.aim('thigh_l', 0.42 * k, -1, 0.3 * k);
      r.aim('thigh_r', -0.12, -1, -0.25 * k);
      return true;
    }
    case 'trip': {
      // Er holt aus: Gewicht auf ein Bein, das andere schwingt flach vor; die Arme halten das Gleichgewicht
      const k = smooth(0, 0.35, T),
        g = smooth(0.4, 0.75, T);
      r.rot('spine_01', -0.1 * k + 0.05 * g, 0.24 * k, 0.12 * k);
      r.rot('head', 0.16 * k, -0.18 * k, 0);
      r.aim('thigh_r', lerp(-0.1, 0.34, g), lerp(-1, -0.72, k), lerp(0, lerp(-0.35, 0.78, g), k));
      r.aim('calf_r', lerp(0, 0.3, g), lerp(-1, -0.6, k), lerp(0, lerp(-0.7, 0.75, g), k));
      r.aim('thigh_l', 0.16, -1, 0.12 * k);
      r.aim('calf_l', 0.02, -1, -0.22 * k);
      r.offset.y = -0.05 * k;
      for (const [s, e] of BOTH) {
        r.aim('upperarm_' + e, s * lerp(0.17, 0.7, k), lerp(-1, -0.35, k), lerp(0, s > 0 ? 0.55 : -0.2, k));
        r.aim('lowerarm_' + e, s * 0.2, lerp(-1, 0.25, k), 0.7);
        r.fingers(e, 0.5, 0.4);
      }
      return true;
    }
    case 'reach': {
      const k = smooth(0, 0.4, T);
      r.rot('spine_01', 0.18 * k, 0.12 * k);
      r.aim('upperarm_r', -0.12, lerp(-1, -0.05, k), lerp(0, 1, k));
      r.aim('lowerarm_r', 0.12, lerp(-1, 0.14, k), 1);
      r.aim('hand_r', 0.1, 0.1, 1);
      r.fingers('r', lerp(0.35, 0.2, k), 1);
      r.aim('upperarm_l', 0.26, lerp(-1, -0.4, k), lerp(0, 0.8, k));
      r.aim('lowerarm_l', -0.06, lerp(-1, 0.18, k), 1);
      r.fingers('l', 0.3, 0.8);
      return true;
    }
    case 'hold': {
      // Beide Faeuste im Mantel des Spielers; jeder Ruck geht durch die Arme in die Schultern
      const w = Math.sin(t * 11) * 0.02,
        a = strain;
      r.rot('spine_01', 0.14 - a * 0.2, Math.sin(t * 5.3) * 0.04 + a * 0.14, 0);
      r.rot('spine_03', 0.06, 0);
      r.rot('neck_01', -0.04, 0);
      r.rot('head', 0.06 - a * 0.12, a * 0.12, 0.05);
      for (const [s, e] of BOTH) {
        r.aim('upperarm_' + e, s * (0.34 + a * 0.12), -0.36 + w, 0.86);
        r.aim('lowerarm_' + e, -s * (0.3 - a * 0.1), 0.52 + w * s + a * 0.1, 0.8);
        r.aim('hand_' + e, -s * 0.35, 0.3, 0.9);
        r.fingers(e, 1.3, 0, 1);
      }
      return true;
    }
    case 'down': {
      const g = smooth(0.25, 0.75, T),
        b = Math.sin(t * 2.1) * 0.03 * g;
      r.rot('spine_01', lerp(-0.24, 0.1, g) + b, 0, 0.1 * (1 - g));
      r.rot('head', lerp(-0.1, 0.32, g) + b, 0.35 * g + Math.sin(t * 0.9) * 0.12 * g, 0);
      const w = Math.sin(T * 15) * (1 - g);
      for (const [s, e] of BOTH) {
        r.aim('upperarm_' + e, s * lerp(0.7, 0.82, g), lerp(0.2 + w * s * 0.3, -0.6, g), lerp(0.4, -0.05, g));
        r.aim('lowerarm_' + e, s * lerp(0.5, 0.45, g), lerp(0.4, -0.8, g), lerp(0.5, 0.25 + b, g));
        r.fingers(e, 0.3, 0.6);
      }
      // Ein Knie angezogen
      r.aim('thigh_l', 0.14, lerp(-1, -0.62, g), lerp(0.3, 0.75, g));
      r.aim('calf_l', 0.04, lerp(-1, -0.8, g), lerp(0, -0.55, g));
      r.aim('thigh_r', -0.16, -1, 0.08);
      return true;
    }
    case 'rise': {
      // Aufsetzen, auf ein Knie, aufrichten
      const u = clamp(T / 2.4, 0, 1),
        sit = Math.sin(clamp(u / 0.62, 0, 1) * Math.PI),
        kn = Math.sin(clamp((u - 0.25) / 0.75, 0, 1) * Math.PI);
      r.rot('spine_01', 0.42 * sit + 0.3 * kn, 0.14 * kn);
      r.rot('head', 0.2 * kn, 0, 0);
      r.aim('thigh_l', 0.12, lerp(-1, -0.15, kn), kn);
      r.aim('calf_l', 0.02, -1, -0.2 * kn);
      r.aim('thigh_r', -0.12, -1, 0.2 * kn);
      r.aim('calf_r', -0.02, lerp(-1, -0.25, kn), -0.95 * kn);
      r.aim('upperarm_l', 0.24, -0.8, 0.55 * kn);
      r.aim('lowerarm_l', 0, -0.9, 0.4 * kn);
      r.aim('upperarm_r', -0.4, -0.9, -0.2 * sit);
      r.offset.y = -0.36 * kn;
      return true;
    }
    case 'halt': {
      // Erhobene Hand: Bleiben Sie stehen
      const k = smooth(0.05, 0.4, T) * (1 - smooth(1.6, 2, T));
      r.aim('upperarm_r', -0.2, lerp(-1, -0.02, k), lerp(0, 0.8, k));
      r.aim('lowerarm_r', -0.02, lerp(-1, 0.85, k), 0.5);
      r.aim('hand_r', 0, 1, 0.05);
      r.fingers('r', 0.05, 0.4);
      return c.speed < 0.2;
    }
    case 'cry': {
      const k = smooth(0.05, 0.3, T) * (1 - smooth(4, 4.6, T)),
        w = Math.sin(t * 8) * 0.05;
      r.aim('upperarm_r', -0.1, lerp(-1, 0.05 + w, k), lerp(0, 1, k));
      r.aim('lowerarm_r', 0, lerp(-1, 0.04 + w, k), 1);
      r.aim('hand_r', 0, 0.02, 1);
      r.fingers('r', 0.35);
      // Zeigefinger gestreckt
      r.aim('index_01_r', 0, 0, 1);
      r.aim('upperarm_l', 0.3, lerp(-1, -0.4, k), lerp(0, 0.4, k));
      r.aim('lowerarm_l', -0.3, lerp(-1, 0.9, k), 0.3);
      r.rot('spine_01', 0.1 * k, 0.1 * k);
      r.rot('head', -0.12 * k, 0, 0);
      return true;
    }
    case 'radio': {
      const k = smooth(0, 0.4, T);
      r.aim('upperarm_r', -0.2, lerp(-1, -0.7, k), lerp(0, 0.5, k));
      r.aim('lowerarm_r', lerp(-0.04, 0.42, k), lerp(-1, 0.85, k), 0.36);
      r.fingers('r', 1.1);
      r.rot('head', 0.12, c.head * 0.5 - 0.1, 0.1);
      return true;
    }
    case 'nod': {
      r.rot('head', 0.08 + 0.2 * Math.sin(clamp(T / 0.7, 0, 1) * Math.PI), c.head * 0.5, 0);
      return true;
    }
    case 'emerge': {
      // Aus dem Wagen: gebueckt, dann aufgerichtet, die Hand noch an der Tuer
      const k = 1 - smooth(0.1, 1.2, T);
      r.rot('spine_01', 0.6 * k, 0);
      r.rot('head', 0.05 - 0.3 * k, 0, 0);
      r.aim('thigh_l', 0.12, lerp(-1, -0.4, k), 0.8 * k);
      r.aim('calf_l', 0, -1, -0.35 * k);
      r.aim('thigh_r', -0.12, lerp(-1, -0.5, k), 0.7 * k);
      r.aim('calf_r', 0, -1, -0.3 * k);
      r.aim('upperarm_l', lerp(0.2, 0.8, k), -0.6, 0.2);
      r.offset.y = -0.34 * k;
      return true;
    }
    case 'chatter': {
      // Zwei im Gespraech: einer redet mit den Haenden, der andere hoert zu, dann umgekehrt
      const me = Math.sin(t * 0.45 + c.id * 3.1) > 0 ? 1 : 0,
        w = Math.sin(t * 5.3 + c.id) * 0.18;
      r.rot('head', 0.05 + (me ? Math.sin(t * 4.1) * 0.05 : 0.04 * Math.max(0, Math.sin(t * 2.2))), 0, 0);
      r.aim('upperarm_r', -0.2, -1, 0.12 + me * 0.3);
      r.aim('lowerarm_r', 0.1 + w * me, lerp(-0.95, 0.12 + w, me), lerp(0.3, 0.9, me));
      r.fingers('r', 0.3);
      r.aim('upperarm_l', 0.14, -1, 0.05);
      r.aim('lowerarm_l', -0.3, -0.7, 0.55);
      return true;
    }
    case 'id': {
      // Greift in den Mantel und klappt einen Ausweis auf
      const a = smooth(0, 0.6, T) * (1 - smooth(0.9, 1.4, T)),
        k = smooth(0.9, 1.5, T);
      r.aim('upperarm_r', -0.2, lerp(-1, -0.3, k) + a * 0.2, lerp(0, 0.8, k) + a * 0.3);
      r.aim('lowerarm_r', 0.25 + a * 0.6, lerp(-1, 0.5, k) + a * 1.1, 0.7);
      r.aim('hand_r', 0.1, 0.8, 0.5);
      r.fingers('r', 0.7);
      return true;
    }
  }
  if (c.pose === 'read' && c.speed < 0.2 && c.act === 'none' && !c.gesture) {
    // Zeitung vor der Brust; ab und zu geht der Blick ueber den oberen Rand
    for (const [s, e] of BOTH) {
      r.aim('upperarm_' + e, s * 0.26, -0.62, 0.6);
      r.aim('lowerarm_' + e, -s * 0.02, 0.62, 0.8);
      r.aim('hand_' + e, -s * 0.2, 0.9, 0.3);
      r.fingers(e, 0.9);
    }
    const peek = c.glance > 0 || Math.abs(c.head) > 0.25;
    r.rot('head', peek ? -0.02 : 0.3, c.head * 0.55, 0);
    return true;
  }
  return false;
}
/** Neigung des ganzen Koerpers: faellt nach hinten, liegt, richtet sich auf. */
export function tilt(c: Civilian): { a: number; y: number } {
  if (c.act === 'down') {
    const g = smooth(0.2, 0.72, c.actT),
      b = Math.sin(clamp((c.actT - 0.72) / 0.3, 0, 1) * Math.PI) * 0.05;
    return { a: -(Math.PI / 2 - 0.06) * g * g + b, y: 0.13 * g };
  }
  if (c.act === 'rise') {
    const g = 1 - smooth(0, 0.62, c.actT / 2.4);
    return { a: -(Math.PI / 2 - 0.06) * g, y: 0.13 * g };
  }
  // Sitzflaeche auf 45 cm: das Becken sinkt, die Beine winkeln sich an (haunt.ts)
  if (c.pose === 'sit') return { a: 0, y: -0.45 * c.size };
  return { a: 0, y: 0 };
}

let paperTex: HTMLCanvasElement | null = null;
/** Zeitung, Ausweis, Telefonhoerer und Funkgeraet: ein Satz je Figur, sichtbar nur, wenn gebraucht. */
export class StateProps {
  readonly paper = new THREE.Group();
  readonly badge = new THREE.Group();
  readonly set = new THREE.Group();
  constructor(keep: (o: { dispose(): void }) => void) {
    const mesh = (g: THREE.BufferGeometry, m: THREE.Material): THREE.Mesh => {
      keep(g);
      keep(m);
      return new THREE.Mesh(g, m);
    };
    if (!paperTex) {
      const cv = (paperTex = canvas(256, 192)),
        g = cv.getContext('2d')!;
      g.fillStyle = '#b8b2a0';
      g.fillRect(0, 0, 256, 192);
      g.fillStyle = '#23211d';
      g.font = '700 26px serif';
      g.fillText('ВЕЧЕРНИЕ ИЗВЕСТИЯ', 6, 26, 244);
      for (let c = 0; c < 6; c++)
        for (let l = 0; l < 26; l++) g.fillRect(6 + c * 41.5 + (c > 2 ? 3 : 0), 38 + l * 5.8, 34 * (l % 7 === 6 ? 0.55 : 1), 2);
      g.fillStyle = '#6d695e';
      g.fillRect(48, 60, 74, 54);
    }
    const tx = new THREE.CanvasTexture(paperTex);
    tx.colorSpace = THREE.SRGBColorSpace;
    keep(tx);
    const pm = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.95, side: THREE.DoubleSide, color: 0x9a968a });
    for (const s of [-1, 1]) {
      const g = new THREE.PlaneGeometry(0.29, 0.4).translate(s * 0.145, 0, 0),
        uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < 4; i++) uv.setX(i, uv.getX(i) * 0.5 + (s > 0 ? 0.5 : 0));
      const o = mesh(g, pm);
      o.rotation.y = s * 0.34;
      this.paper.add(o);
    }
    this.paper.position.set(0, 1.24, 0.36);
    this.paper.rotation.x = -0.3;
    const red = new THREE.MeshStandardMaterial({ color: 0x6e1512, roughness: 0.6 }),
      pg = new THREE.MeshStandardMaterial({ color: 0xc8bf9f, roughness: 0.9 });
    const cover = mesh(new THREE.BoxGeometry(0.095, 0.135, 0.004), red),
      page = mesh(new THREE.BoxGeometry(0.086, 0.126, 0.002).translate(0, 0, 0.003), pg);
    this.badge.add(cover, page);
    const bk = new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.45 });
    this.set.add(
      mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.17, 8), bk),
      mesh(new THREE.SphereGeometry(0.03, 10, 7).scale(1, 0.62, 1).translate(0.012, 0.09, 0), bk),
      mesh(new THREE.SphereGeometry(0.03, 10, 7).scale(1, 0.62, 1).translate(0.012, -0.09, 0), bk),
    );
    this.hide();
  }
  hide(): void {
    this.paper.visible = this.badge.visible = this.set.visible = false;
  }
  update(r: Rig, c: Civilian, t: number): void {
    this.paper.visible = c.pose === 'read' && c.speed < 0.2 && c.act === 'none' && !c.gesture;
    if (this.paper.visible) this.paper.rotation.z = Math.sin(t * 0.7 + c.id) * 0.02;
    this.badge.visible = c.act === 'id' && c.actT > 0.9;
    if (this.badge.visible) {
      r.current('middle_01_r', this.badge.position);
      this.badge.position.y += 0.07;
      this.badge.position.z += 0.02;
    }
    const ph = c.act === 'phone' && c.actT > 0.3,
      ra = c.act === 'radio';
    this.set.visible = ph || ra;
    if (this.set.visible) {
      r.current(ph ? 'middle_01_l' : 'middle_01_r', this.set.position);
      this.set.rotation.set(ph ? 0.35 : 0.1, 0, ph ? 0.2 : -0.3);
    }
  }
}
/** Hut, Aktentasche und Mantelton des Ermittlers aus seiner Person ableiten. */
export function dressAgent(c: Character, id: number, prop: string): void {
  const hat = id % 3;
  c.root.traverse((o) => {
    if (/^H_hat\d$/.test(o.name)) o.visible = o.name === 'H_hat' + hat;
    if (o.name === 'P_case') o.visible = prop === 'case';
  });
  c.materials((m, k) => {
    if (k === 'cloth')
      m.color.setRGB(
        ...(
          [
            [1.5, 1.5, 1.6],
            [1.7, 1.55, 1.35],
            [1.25, 1.4, 1.75],
          ] as [number, number, number][]
        )[Math.floor(id / 3) % 3],
      );
    if (k === 'leather') m.color.setScalar(1.4);
  });
}
