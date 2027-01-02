import type { Rig } from '../animations/rig';
import type { Civilian } from '../gameplay/civilians';
import { lerp, smooth } from '../engine/math';

/** Haltungen der Alltagsarbeit (0.16). x = seitlich (links positiv), y = hoch, z = nach vorn. */
type Side = [1 | -1, 'l' | 'r'];
const BOTH: Side[] = [
  [1, 'l'],
  [-1, 'r'],
];
type V = [number, number, number];
const arm = (r: Rig, e: 'l' | 'r', u: V, l: V, curl = 0.9): void => {
    r.aim('upperarm_' + e, ...u);
    r.aim('lowerarm_' + e, ...l);
    r.fingers(e, curl);
  },
  mix = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)],
  /** Schwung: langsam ausholen, schnell zuschlagen; 1 = ganz oben */
  swing = (t: number, f: number): number => {
    const u = (((t * f) % 1) + 1) % 1;
    return u < 0.62 ? smooth(0, 0.62, u) : 1 - smooth(0.62, 0.78, u);
  };
/** Was man traegt, waehrend man geht */
export function carryPose(r: Rig, c: Civilian): boolean {
  switch (c.tool) {
    case 'crate':
    case 'basket':
    case 'tray':
    case 'pot':
      for (const [s, e] of BOTH) arm(r, e, [s * 0.16, -0.86, 0.36], [s * 0.02, -0.06, 1], 1);
      r.rot('spine_01', -0.05, 0);
      return true;
    case 'sack':
      // Ueber der rechten Schulter
      arm(r, 'r', [-0.3, -0.1, 0.55], [0.1, 0.96, -0.24], 1.2);
      r.rot('spine_01', 0.2, 0, 0.09);
      return true;
    case 'barrow':
      for (const [s, e] of BOTH) arm(r, e, [s * 0.22, -0.94, 0.22], [s * 0.04, -0.72, 0.66], 1.3);
      r.rot('spine_01', 0.18, 0);
      return true;
    case 'case':
    case 'bucket':
    case 'lantern':
      arm(r, 'r', [-0.14, -1, 0.02], [-0.02, -1, 0.05], 1.3);
      r.rot('spine_01', 0, 0, -0.05);
      return true;
    default:
      return false;
  }
}
/** Arbeit am Platz; true = die Haltung ersetzt die gewoehnlichen Gesten. */
export function workPose(r: Rig, c: Civilian, time: number): boolean {
  const t = time + c.id * 1.7,
    w = Math.sin(t * 2);
  switch (c.work) {
    case 'sweep': {
      const q = Math.sin(t * 2.4);
      arm(r, 'r', [-0.12, -0.75, 0.5], [0.35 + q * 0.14, -0.35, 0.85]);
      arm(r, 'l', [0.12, -0.55, 0.62], [-0.5 + q * 0.14, 0.05, 0.85]);
      r.rot('spine_01', 0.18, q * 0.2);
      return true;
    }
    case 'shovel': {
      // Einstechen, heben, zur Seite werfen
      const u = (t * 0.55) % 1,
        dig = smooth(0, 0.28, u) * (1 - smooth(0.4, 0.6, u)),
        toss = smooth(0.52, 0.72, u) * (1 - smooth(0.84, 1, u));
      r.rot('spine_01', 0.22 + dig * 0.34 - toss * 0.1, lerp(0.1, -0.55, toss));
      arm(r, 'r', [-0.16, -0.8, 0.42 + dig * 0.3], [0.2, -0.5 + toss * 0.5, 0.85]);
      arm(r, 'l', [0.2, -0.7 + toss * 0.3, 0.6], [-0.3, -0.7 + toss * 0.8, 0.66]);
      for (const [s, e] of BOTH) r.aim('thigh_' + e, s * 0.1, -1, s > 0 ? 0.18 + dig * 0.2 : -0.06);
      return true;
    }
    case 'hammer':
    case 'tap': {
      const k = swing(t, c.work === 'tap' ? 0.55 : 1.15);
      arm(r, 'r', mix([-0.16, -0.62, 0.62], [-0.34, 0.05, 0.5], k), mix([0.06, -0.3, 0.95], [0.1, 0.94, 0.1], k), 1.3);
      arm(r, 'l', [0.16, -0.72, 0.52], [-0.24, -0.34, 0.86], 0.8);
      r.rot('spine_01', c.work === 'tap' ? 0.42 - k * 0.1 : 0.3 - k * 0.08, 0.08);
      r.rot('head', 0.2, 0);
      return true;
    }
    case 'saw': {
      const q = Math.sin(t * 6);
      arm(r, 'r', [-0.14, -0.72 - q * 0.08, 0.36 + q * 0.4], [0.04, -0.42, 0.9], 1.3);
      arm(r, 'l', [0.14, -0.8, 0.5], [-0.16, -0.62, 0.76], 0.8);
      r.rot('spine_01', 0.42 + q * 0.04, -0.12);
      r.rot('head', 0.16, 0);
      return true;
    }
    case 'chop': {
      const k = swing(t, 0.5);
      for (const [s, e] of BOTH)
        arm(r, e, mix([s * 0.1, -0.5, 0.75], [s * 0.2, 0.7, 0.5], k), mix([-s * 0.16, -0.5, 0.86], [-s * 0.2, 0.86, -0.3], k), 1.3);
      r.rot('spine_01', lerp(0.55, -0.12, k), 0);
      r.rot('spine_03', lerp(0.2, -0.1, k), 0);
      return true;
    }
    case 'mend':
      // Sitzend auf der Ferse, beide Haende dicht vor der Brust
      kneel(r);
      arm(r, 'r', [-0.18, -0.74, 0.5], [0.42, 0.06 + Math.sin(t * 5) * 0.16, 0.86], 1);
      arm(r, 'l', [0.18, -0.74, 0.5], [-0.34, -0.02, 0.9], 1);
      r.rot('spine_01', 0.24, 0);
      r.rot('head', 0.34, c.head * 0.3);
      return true;
    case 'repair': {
      // Tief ueber den Motor gebeugt
      const q = Math.sin(t * 3.4);
      r.rot('spine_01', 0.62, 0);
      r.rot('spine_02', 0.3, 0);
      r.rot('head', -0.1, c.head * 0.4);
      arm(r, 'r', [-0.2, -0.86, 0.4], [0.24 + q * 0.14, -0.5, 0.78], 1.3);
      arm(r, 'l', [0.24, -0.86, 0.34], [-0.1, -0.7, 0.6], 0.7);
      for (const [s, e] of BOTH) r.aim('thigh_' + e, s * 0.12, -1, s * 0.05 - 0.04);
      return true;
    }
    case 'hang': {
      // Buecken, greifen, hoch an die Leine
      const u = (t * 0.32) % 1,
        up = smooth(0.12, 0.38, u) * (1 - smooth(0.82, 1, u));
      for (const [s, e] of BOTH)
        arm(r, e, mix([s * 0.14, -0.9, 0.36], [s * 0.2, 0.62, 0.6], up), mix([-s * 0.04, -0.8, 0.6], [s * 0.02, 0.9, 0.34], up), 0.8);
      r.rot('spine_01', lerp(0.5, -0.08, up), 0);
      r.rot('head', lerp(0.2, -0.3, up), 0);
      return true;
    }
    case 'lift': {
      const u = Math.min(1, (t * 0.6) % 1.2),
        k = Math.sin(Math.min(1, u) * Math.PI);
      r.rot('spine_01', 0.3 + k * 0.45, 0);
      for (const [s, e] of BOTH) {
        arm(r, e, [s * 0.16, -0.92, 0.36], [s * 0.02, -0.6 - k * 0.2, 0.7], 1);
        r.aim('thigh_' + e, s * 0.14, -1, 0.12 + k * 0.3);
        r.aim('calf_' + e, s * 0.06, -1, -0.12 - k * 0.22);
      }
      return true;
    }
    case 'drink': {
      const u = (t * 0.16) % 1,
        up = smooth(0.1, 0.2, u) * (1 - smooth(0.36, 0.48, u));
      arm(r, 'r', mix([-0.16, -0.9, 0.36], [-0.26, -0.52, 0.66], up), mix([0.16, 0.12, 0.96], [0.4, 0.88, 0.2], up), 1.1);
      arm(r, 'l', [0.2, -1, 0.04], [0.02, -0.96, 0.24], 0.7);
      r.rot('head', -0.12 * up, c.head * 0.6);
      return true;
    }
    case 'warm': {
      const q = Math.sin(t * 7) * smooth(0.55, 0.62, (t * 0.12) % 1);
      for (const [s, e] of BOTH) {
        arm(r, e, [s * 0.16, -0.7, 0.55 + s * q * 0.06], [-s * 0.14, 0.02, 0.96], 0.12);
        r.aim('hand_' + e, -s * 0.2, 0.06, 1);
      }
      r.rot('spine_01', 0.12, 0, w * 0.03);
      r.rot('head', 0.14, c.head * 0.5);
      return true;
    }
    case 'play': {
      // Balg auf und zu, dazu wiegt sich der ganze Oberkoerper
      const q = Math.sin(t * 1.7);
      arm(r, 'r', [-0.3, -0.84, 0.36], [0.12, -0.06, 0.86], 0.6 + Math.sin(t * 9) * 0.2);
      arm(r, 'l', [0.36 + q * 0.18, -0.8, 0.3], [-0.1 + q * 0.2, 0.02, 0.86], 0.9);
      r.rot('spine_01', -0.04, q * 0.1, q * 0.05);
      r.rot('head', 0.06, q * 0.2, q * 0.08);
      return true;
    }
    case 'dance': {
      const q = Math.sin(t * 1.4) * 0.08;
      arm(r, 'l', [0.62, -0.2, 0.4], [0.3, 0.42, 0.8], 0.6);
      arm(r, 'r', [-0.26, -0.5, 0.7], [0.5, 0.02, 0.76], 0.5);
      r.rot('spine_01', 0, q, q * 0.6);
      r.rot('head', 0.16, 0.2);
      return true;
    }
    case 'argue': {
      const a = Math.sin(t * 2.7),
        b = Math.sin(t * 2.1 + 1.4);
      arm(r, 'r', [-0.26, -0.62 + a * 0.18, 0.6], [0.02 - a * 0.3, 0.3 + a * 0.4, 0.86], 0.25);
      arm(r, 'l', [0.26, -0.78 + b * 0.16, 0.42], [0.1 + b * 0.3, 0.02 + b * 0.3, 0.92], 0.25);
      r.rot('spine_01', 0.08 + a * 0.04, b * 0.12);
      r.rot('head', a * 0.1, c.head * 0.5, b * 0.06);
      return true;
    }
    case 'knock': {
      const u = (t * 0.34) % 1,
        k = u < 0.32 ? Math.abs(Math.sin((u / 0.32) * Math.PI * 3)) : 0;
      arm(r, 'r', [-0.16, -0.12, 0.92], [0.06, 0.72 - k * 0.24, 0.4 + k * 0.5], 1.5);
      arm(r, 'l', [0.18, -1, 0], [0.04, -0.98, 0.16], 0.5);
      r.rot('head', 0.04, u > 0.5 ? 0.5 : 0);
      return true;
    }
    case 'beat': {
      const k = swing(t, 0.84);
      arm(r, 'r', mix([-0.1, -0.3, 0.86], [-0.7, 0.3, -0.1], k), mix([0.3, -0.04, 0.94], [-0.3, 0.9, -0.2], k), 1.3);
      arm(r, 'l', [0.24, -0.9, 0.2], [-0.2, -0.4, 0.8], 0.6);
      r.rot('spine_01', 0.06, lerp(0.34, -0.4, k));
      return true;
    }
    case 'stir': {
      const a = t * 1.5,
        x = Math.cos(a) * 0.16,
        z = Math.sin(a) * 0.12;
      arm(r, 'r', [-0.16 + x, -0.66, 0.6 + z], [0.24 + x, -0.42, 0.84], 1.3);
      arm(r, 'l', [0.16 + x, -0.44, 0.7 + z], [-0.3 + x, -0.1, 0.88], 1.3);
      r.rot('spine_01', 0.26 + z * 0.4, x * 0.8);
      r.rot('head', 0.2, 0);
      return true;
    }
    case 'pull': {
      const u = Math.sin(t * 2.2);
      arm(r, 'r', [-0.12, -0.4, 0.72 + u * 0.3], [0.08, -0.1 - u * 0.2, 0.96], 1.4);
      arm(r, 'l', [0.12, -0.4, 0.72 - u * 0.3], [-0.08, -0.1 + u * 0.2, 0.96], 1.4);
      r.rot('spine_01', -0.2 + u * 0.05, u * 0.14);
      r.aim('thigh_l', 0.12, -1, 0.42);
      r.aim('calf_l', 0.04, -1, -0.08);
      r.aim('thigh_r', -0.12, -1, -0.12);
      return true;
    }
    case 'push':
      for (const [s, e] of BOTH) arm(r, e, [s * 0.18, -0.3, 0.92], [-s * 0.02, -0.06, 1], 0.4);
      r.rot('spine_01', 0.42, 0);
      return true;
    case 'wave': {
      const q = Math.sin(t * 7) * 0.4;
      arm(r, 'r', [-0.5, 0.42, 0.34], [-0.1 + q, 0.96, 0.16], 0.08);
      arm(r, 'l', [0.17, -1, 0], [0.04, -1, 0.14], 0.4);
      return true;
    }
    case 'photo':
      for (const [s, e] of BOTH) arm(r, e, [s * 0.4, -0.36, 0.72], [-s * 0.5, 0.72, 0.34], 1);
      r.rot('head', 0.05, 0);
      r.rot('spine_01', 0.08, 0);
      return true;
    case 'look':
      arm(r, 'r', [-0.5, 0.2, 0.6], [0.62, 0.62, 0.1], 0.1);
      arm(r, 'l', [0.17, -1, 0.02], [0.04, -1, 0.14], 0.4);
      r.rot('head', -0.24, Math.sin(t * 0.6) * 0.4);
      return true;
    case 'write': {
      const q = Math.sin(t * 8) * (Math.sin(t * 0.7) > -0.3 ? 0.05 : 0);
      arm(r, 'l', [0.14, -0.86, 0.36], [-0.3, 0.16, 0.92], 0.8);
      arm(r, 'r', [-0.16, -0.8, 0.46], [0.42 + q, 0.12 + q, 0.86], 1);
      r.rot('head', 0.3, c.head * 0.3);
      return true;
    }
    case 'deal': {
      const k = swing(t, 0.42);
      arm(r, 'r', mix([-0.14, -0.66, 0.62], [-0.2, -0.9, 0.2], k), mix([0.02, -0.16, 0.98], [0.2, 0, 0.9], k), 0.6);
      arm(r, 'l', [0.16, -0.86, 0.38], [-0.06, -0.06, 0.98], 0.9);
      r.rot('spine_01', lerp(0.2, 0.04, k), 0);
      r.rot('head', 0.14, c.head * 0.5);
      return true;
    }
    case 'wipe': {
      const a = t * 3;
      arm(r, 'r', [-0.14, -0.62, 0.62], [0.24 + Math.cos(a) * 0.2, -0.02 + Math.sin(a) * 0.14, 0.92], 0.5);
      arm(r, 'l', [0.16, -0.76, 0.5], [-0.3, 0, 0.92], 0.8);
      r.rot('head', 0.2, c.head * 0.3);
      return true;
    }
    case 'paste': {
      const q = Math.sin(t * 2.6);
      arm(r, 'r', [-0.2, 0.02 + q * 0.34, 0.86], [0.04, 0.3 + q * 0.4, 0.9], 1);
      arm(r, 'l', [0.24, 0.1, 0.84], [-0.02, 0.44, 0.84], 0.2);
      return true;
    }
    case 'hold':
      if (c.tool === 'lantern') {
        arm(r, 'r', [-0.24, -0.1, 0.9], [0.02, 0.5, 0.82], 1.3);
        arm(r, 'l', [0.17, -1, 0.02], [0.04, -1, 0.14], 0.4);
      } else for (const [s, e] of BOTH) arm(r, e, [s * 0.16, -0.92, 0.28], [-s * 0.42, -0.34, 0.82], 0.7);
      return true;
    case 'listen':
      arm(r, 'l', [0.24, -0.92, 0.3], [-0.72, 0.02, 0.6], 0.8);
      arm(r, 'r', [-0.24, -0.92, 0.26], [0.72, 0.1, 0.56], 0.8);
      r.rot('head', 0.05 + Math.max(0, Math.sin(t * 1.3)) * 0.1, c.head * 0.5, 0.05);
      return true;
  }
  return false;
}
function kneel(r: Rig): void {
  r.offset.y -= 0.4;
  r.aim('thigh_l', 0.16, -0.18, 1);
  r.aim('calf_l', 0.02, -1, -0.1);
  r.aim('thigh_r', -0.12, -0.92, 0.2);
  r.aim('calf_r', -0.04, -0.24, -1);
}
