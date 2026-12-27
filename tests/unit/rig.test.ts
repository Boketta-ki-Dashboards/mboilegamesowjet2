import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { contact, idle, legAt, LIMIT, locomotion, Rig } from '../../src/animations/rig';
import type { Civilian, CivAct } from '../../src/gameplay/civilians';
import { statePose } from '../../src/render/stateview';

/** Bewegungen (0.16): Gelenkgrenzen, keine Spruenge, Treppen, Atem. Am einfachen Knochengeruest, ohne Modell. */
const bones: [string, string | null, number, number, number][] = [
  ['pelvis', null, 0, 0.95, 0],
  ['spine_01', 'pelvis', 0, 1.05, 0],
  ['spine_02', 'spine_01', 0, 1.18, 0],
  ['spine_03', 'spine_02', 0, 1.32, 0],
  ['neck_01', 'spine_03', 0, 1.5, 0],
  ['head', 'neck_01', 0, 1.6, 0],
];
for (const [s, e] of [
  [1, 'l'],
  [-1, 'r'],
] as const)
  bones.push(
    ['upperarm_' + e, 'spine_03', s * 0.18, 1.45, 0],
    ['lowerarm_' + e, 'upperarm_' + e, s * 0.2, 1.17, 0],
    ['hand_' + e, 'lowerarm_' + e, s * 0.22, 0.92, 0],
    ['middle_01_' + e, 'hand_' + e, s * 0.22, 0.83, 0],
    ['thigh_' + e, 'pelvis', s * 0.09, 0.9, 0],
    ['calf_' + e, 'thigh_' + e, s * 0.1, 0.48, 0],
    ['foot_' + e, 'calf_' + e, s * 0.1, 0.08, 0],
    ['ball_' + e, 'foot_' + e, s * 0.1, 0.02, 0.13],
  );
const make = (): Rig => {
  const root = new THREE.Object3D(),
    B = new Map<string, THREE.Bone>(),
    P = new Map<string, THREE.Vector3>();
  for (const [n, p, x, y, z] of bones) {
    const b = new THREE.Bone();
    b.name = n;
    P.set(n, new THREE.Vector3(x, y, z));
    b.position.copy(P.get(n)!).sub(p ? P.get(p)! : new THREE.Vector3());
    (p ? B.get(p)! : root).add(b);
    B.set(n, b);
  }
  return new Rig(root);
};
const STILL: Partial<Civilian> = { id: 3, head: 0, speed: 0, pose: 'stand', act: 'none', actT: 0, glance: 0 };
const check = (r: Rig, what: string): void => {
  for (const e of ['l', 'r']) {
    expect(r.bend('lowerarm_' + e), what + ' Ellbogen').toBeLessThanOrEqual(LIMIT.elbow + 0.01);
    const k = r.bend('calf_' + e);
    expect(k, what + ' Knie').toBeGreaterThan(-0.02);
    expect(k, what + ' Knie').toBeLessThanOrEqual(LIMIT.knee + 0.01);
  }
};

describe('Gelenke', () => {
  it('Gehen, Laufen, Treppen und Hocken: Knie beugen nur nach hinten, kein Unterarm klappt durch', () => {
    const r = make();
    for (const v of [0.4, 1.2, 2.2, 3.4, 4.5])
      for (const climb of [-0.6, 0, 0.6])
        for (const crouch of [0, 0.9])
          for (let p = 0; p < 6.3; p += 0.4) {
            locomotion(r, p, v, { climb, crouch, lean: 0.1 });
            r.apply(1 / 60, 60);
            check(r, `v ${v} Steigung ${climb} Hocke ${crouch} Phase ${p.toFixed(1)}`);
          }
  });
  it('jede Handlung der Bewohner bleibt in den Grenzen, von Anfang bis Ende', () => {
    const acts: CivAct[] = [
      'phone',
      'tell',
      'block',
      'stagger',
      'reach',
      'hold',
      'down',
      'rise',
      'halt',
      'cry',
      'radio',
      'nod',
      'id',
      'emerge',
      'chatter',
      'trip',
    ];
    for (const act of acts) {
      const r = make();
      for (let t = 0; t < 5; t += 1 / 20) {
        locomotion(r, 0, 0);
        idle(r, t, 3, 1);
        expect(statePose(r, { ...STILL, act, actT: t } as Civilian, t, Math.sin(t * 9) > 0 ? 1 : 0), act).toBe(true);
        r.apply(1 / 20, 12);
        check(r, `${act} bei ${t.toFixed(2)}`);
      }
    }
  });
  it('keine Spruenge: Zwischen zwei Haltungen dreht kein Gelenk schneller als die Grenze', () => {
    const r = make(),
      N = ['upperarm_r', 'lowerarm_r', 'spine_01', 'thigh_l', 'calf_l', 'head'],
      dt = 1 / 60;
    locomotion(r, 0, 0);
    r.apply(dt, 16);
    let was = N.map((n) => r.bone(n).quaternion.clone()),
      most = 0;
    for (const act of ['trip', 'down', 'none', 'cry', 'stagger', 'hold', 'none'] as CivAct[])
      for (let t = 0; t < 0.8; t += dt) {
        locomotion(r, t * 6, act === 'none' ? 3.6 : 0);
        statePose(r, { ...STILL, act, actT: t } as Civilian, t, 0);
        r.apply(dt, 16);
        N.forEach((n, i) => (most = Math.max(most, r.bone(n).quaternion.angleTo(was[i]) / dt)));
        was = N.map((n) => r.bone(n).quaternion.clone());
      }
    expect(most).toBeLessThanOrEqual(LIMIT.speed + 0.2);
    expect(most).toBeGreaterThan(4);
  });
});

describe('Schritt und Stand', () => {
  it('Schrittfolge haengt am Weg: Der Standfuss bleibt liegen, im Gehen wie im Lauf', () => {
    for (const run of [0, 0.5, 1]) {
      const step = 0.82 + run * 0.6;
      let slip = 0;
      for (let u = 0.02; u < contact(run) - 0.02; u += 0.02) {
        const a = legAt(Math.PI / 2 + u * Math.PI, step, run),
          b = legAt(Math.PI / 2 + (u + 0.01) * Math.PI, step, run);
        expect(a.down && b.down).toBe(true);
        // Koerper legt je Zyklusanteil step * du zurueck, der Fuss wandert genau so weit nach hinten
        slip = Math.max(slip, Math.abs(a.x - b.x - step * 0.01));
      }
      expect(slip).toBeLessThan(1e-6);
    }
  });
  it('treppauf hebt das Bein hoeher und der Koerper legt sich hinein', () => {
    const knee = (climb: number): number => {
        const r = make();
        let m = 0;
        for (let p = 0; p < 6.3; p += 0.1) {
          locomotion(r, p, 1.2, { climb });
          r.apply(1 / 60, 60);
          m = Math.max(m, r.bend('calf_l'));
        }
        return m;
      },
      flat = knee(0);
    expect(knee(0.6)).toBeGreaterThan(flat + 0.3);
    expect(knee(-0.6)).toBeGreaterThan(flat - 0.2);
  });
  it('im Stand bewegt sich immer etwas, aber nur ein wenig', () => {
    const r = make(),
      y: number[] = [],
      x: number[] = [];
    for (let t = 0; t < 40; t += 0.1) {
      locomotion(r, 0, 0);
      idle(r, t, 4, 1);
      r.apply(0.1, 60);
      r.root.updateMatrixWorld(true);
      const h = new THREE.Vector3().setFromMatrixPosition(r.bone('head').matrixWorld);
      y.push(h.z);
      x.push(h.x);
    }
    const span = (a: number[]): number => Math.max(...a) - Math.min(...a);
    expect(span(y)).toBeGreaterThan(0.002);
    expect(span(x)).toBeGreaterThan(0.01);
    expect(span(x)).toBeLessThan(0.09);
  });
});
