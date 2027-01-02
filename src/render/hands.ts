import { dress, GLOVES } from './gloves';
import { partsMaterial } from './parts';
import { itemGeo } from './itemkit';
import type { ItemId } from '../story/items';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, damp, lerp, smooth } from '../engine/math';
import { makeCharm, makeTorch } from './characters';
import { patch, type Shared } from './material';

/**
 * Haende der Ich-Perspektive (0.16). Die rechte ist um den Lampenkoerper herum modelliert: Handballen an der Seite, vier Finger
 * unten herum, der Daumen oben am Schalter. Die linke hat bewegliche Glieder und kommt nur ins Bild, wenn sie etwas tut.
 * Alle Masse in Metern; die Lampe zeigt nach -z, der Schalter nach +y.
 */
const W1 = new THREE.Vector3(),
  W2 = new THREE.Vector3(),
  Q1 = new THREE.Quaternion();
const V3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z),
  SKIN = new THREE.Color(0xb08873),
  RED = new THREE.Color(0xa85f4e),
  DARK = new THREE.Color(0x7a5445),
  NAIL = new THREE.Color(0xd0a896);
interface Ring {
  c: THREE.Vector3;
  /** Halbachsen des Querschnitts */ u: THREE.Vector3;
  v: THREE.Vector3;
  col?: THREE.Color;
}
/** Haut ueber eine Folge von Querschnitten; `bump` hebt einzelne Stellen an (Sehnen, Knoechel). Enden sind geschlossen. */
function loft(
  R: Ring[],
  seg: number,
  bump?: (ring: number, a: number) => number,
  shade?: (ring: number, a: number, c: THREE.Color) => void,
): THREE.BufferGeometry {
  // Laufen die Ringe gegen den Umlaufsinn der Querschnitte, werden die Flaechen gewendet: Aussen bleibt immer aussen
  const m0 = R[R.length >> 1],
    m1 = R[(R.length >> 1) - 1],
    turn = m0.u.clone().cross(m0.v).dot(m0.c.clone().sub(m1.c)) < 0,
    tri = (a: number, b: number, d: number): void => void (turn ? idx.push(a, b, d) : idx.push(a, d, b)),
    pos: number[] = [],
    col: number[] = [],
    idx: number[] = [],
    p = new THREE.Vector3(),
    c = new THREE.Color();
  R.forEach((r, i) => {
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * Math.PI * 2,
        q = 1 + (bump?.(i, a) ?? 0);
      p.copy(r.c)
        .addScaledVector(r.u, Math.cos(a) * q)
        .addScaledVector(r.v, Math.sin(a) * q);
      pos.push(p.x, p.y, p.z);
      c.copy(r.col ?? SKIN);
      shade?.(i, a, c);
      col.push(c.r, c.g, c.b);
    }
  });
  for (let i = 0; i < R.length - 1; i++)
    for (let k = 0; k < seg; k++) {
      const a = i * seg + k,
        b = i * seg + ((k + 1) % seg);
      tri(a, a + seg, b);
      tri(b, a + seg, b + seg);
    }
  for (const [i, f] of [
    [0, 1],
    [R.length - 1, 0],
  ]) {
    const m = pos.length / 3,
      r = R[i];
    pos.push(r.c.x, r.c.y, r.c.z);
    c.copy(r.col ?? SKIN);
    col.push(c.r, c.g, c.b);
    for (let k = 0; k < seg; k++) {
      const a = i * seg + k,
        b = i * seg + ((k + 1) % seg);
      if (f) tri(m, a, b);
      else tri(m, b, a);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** Glied entlang einer Kurve: runde Kuppe, leicht dickere Gelenke, geroetete Spitze. `up` haelt den Querschnitt aufrecht. */
function digit(path: THREE.Vector3[], rad: number[], up: THREE.Vector3, flat = 0.92, seg = 9): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(path, false, 'centripetal'),
    n = path.length * 4,
    R: Ring[] = [],
    t = new THREE.Vector3(),
    x = new THREE.Vector3(),
    y = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const s = i / n,
      f = s * (path.length - 1),
      j = Math.min(path.length - 2, Math.floor(f)),
      // Zwischen den Gelenken etwas schmaler
      mid = 1 - 0.09 * Math.sin((f - j) * Math.PI),
      // Kuppe
      cap =
        s > 0.86
          ? Math.sqrt(Math.max(0.02, 1 - ((s - 0.86) / 0.14) ** 2))
          : s < 0.1
            ? Math.sqrt(Math.max(0.05, 1 - ((0.1 - s) / 0.1) ** 2))
            : 1,
      r = lerp(rad[j], rad[j + 1], f - j) * mid * cap;
    curve.getPoint(s, t);
    curve.getTangent(s, x);
    y.copy(up).addScaledVector(x, -up.dot(x)).normalize();
    x.cross(y).normalize();
    const joint = Math.abs(f - Math.round(f)),
      c = SKIN.clone()
        .lerp(RED, 0.55 * smooth(0.7, 1, s) + (s < 0.8 ? 0.28 * (1 - Math.min(1, joint * 5)) : 0))
        // Falten an den Gelenken
        .lerp(DARK, s > 0.12 && s < 0.88 ? 0.4 * Math.max(0, 1 - joint * 9) : 0);
    R.push({ c: t.clone(), u: x.clone().multiplyScalar(r), v: y.clone().multiplyScalar(r * flat), col: c });
  }
  return loft(R, seg);
}
interface Kit {
  skin: THREE.MeshStandardMaterial;
  coat: THREE.MeshStandardMaterial;
  cuff: THREE.MeshStandardMaterial;
  own: (o: { dispose(): void }) => void;
}
const mesh = (K: Kit, g: THREE.BufferGeometry, m: THREE.Material): THREE.Mesh => {
  K.own(g);
  const o = new THREE.Mesh(g, m);
  o.frustumCulled = false;
  return o;
};
/**
 * Zusammenfassen nach dem Modellieren: Alles, was sich gemeinsam bewegt, wird je Stoff ein einziges Netz. `joints` sind die beweglichen
 * Glieder unter `root`; sie wirken wie Knochen, jeder Punkt haengt fest an genau einem. Vorher war jedes Fingerglied ein eigener Aufruf.
 */
function weld(root: THREE.Object3D, joints: THREE.Object3D[], own: Kit['own']): void {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(),
    bones = [root, ...joints],
    by = new Map<THREE.Material, { m: THREE.Mesh; bone: number }[]>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    let q: THREE.Object3D = m;
    while (!bones.includes(q)) q = q.parent!;
    const l = by.get(m.material as THREE.Material),
      e = { m, bone: bones.indexOf(q) };
    if (l) l.push(e);
    else by.set(m.material as THREE.Material, [e]);
  });
  const rest = bones.map((q) => q.matrixWorld.clone().invert());
  for (const [mat, L] of by) {
    const parts = L.map(({ m, bone }) => {
        const g = m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)),
          n = g.attributes.position.count,
          at = new Uint16Array(n * 4),
          w = new Float32Array(n * 4);
        for (let i = 0; i < n; i++) {
          at[i * 4] = bone;
          w[i * 4] = 1;
        }
        if (joints.length) {
          g.setAttribute('skinIndex', new THREE.BufferAttribute(at, 4));
          g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4));
        }
        return g;
      }),
      g = mergeGeometries(parts);
    parts.forEach((q) => q.dispose());
    own(g);
    const o = joints.length ? new THREE.SkinnedMesh(g, mat) : new THREE.Mesh(g, mat);
    L.forEach(({ m }) => m.removeFromParent());
    root.add(o);
    o.frustumCulled = false;
    if (o instanceof THREE.SkinnedMesh) {
      o.updateMatrixWorld(true);
      const sk = new THREE.Skeleton(bones as THREE.Bone[], rest);
      o.bind(sk, o.matrixWorld.clone());
      own(sk);
    }
  }
}
/** Nagel: flache Schale auf der Kuppe */
function nail(K: Kit, at: THREE.Vector3, out: THREE.Vector3, along: THREE.Vector3, w: number): THREE.Mesh {
  const x = along.clone().cross(out).normalize(),
    z = along.clone().normalize(),
    R: Ring[] = [0, 0.35, 0.75, 1].map((s, i) => ({
      c: at.clone().addScaledVector(z, (s - 0.5) * w * 2.1),
      u: x.clone().multiplyScalar(w * [0.72, 0.92, 0.95, 0.6][i]),
      v: out.clone().multiplyScalar(w * 0.16),
      col: NAIL,
    }));
  return mesh(K, loft(R, 7), K.skin);
}
/** Aermel: gestrickter Bund, dann der schwere Stoff mit zwei Falten */
function sleeve(K: Kit, from: THREE.Vector3, dir: THREE.Vector3, side: THREE.Vector3): THREE.Group {
  const g = new THREE.Group(),
    d = dir.clone().normalize(),
    a = side.clone().addScaledVector(d, -side.dot(d)).normalize(),
    b = d.clone().cross(a).normalize(),
    ring = (s: number, r: number, k = 0.9): Ring => ({
      c: from.clone().addScaledVector(d, s),
      u: a.clone().multiplyScalar(r),
      v: b.clone().multiplyScalar(r * k),
    }),
    white = new THREE.Color(1, 1, 1),
    rib = (r: number, w: number, c: THREE.Color): void => {
      c.copy(white).multiplyScalar(0.8 + 0.2 * Math.cos(w * 22) - (r === 0 ? 0.25 : 0));
    },
    cloth = (r: number, w: number, c: THREE.Color): void => {
      c.copy(white).multiplyScalar(0.86 + 0.14 * Math.sin(w * 3 + r * 1.7) - (r < 1 ? 0.3 : 0));
    };
  g.add(
    mesh(
      K,
      loft([ring(-0.004, 0.0335), ring(0.004, 0.0365), ring(0.03, 0.037), ring(0.046, 0.034)], 16, (_, w) => 0.018 * Math.cos(w * 22), rib),
      K.cuff,
    ),
  );
  g.add(
    mesh(
      K,
      loft(
        [
          ring(0.03, 0.043),
          ring(0.034, 0.048),
          ring(0.075, 0.0495),
          ring(0.12, 0.054),
          ring(0.16, 0.0555),
          ring(0.24, 0.063),
          ring(0.4, 0.072),
        ],
        14,
        (r, w) => 0.035 * Math.sin(w * 2 + r * 2.1) * (r > 1 && r < 6 ? 1 : 0),
        cloth,
      ),
      K.coat,
    ),
  );
  return g;
}
/** Rechte Hand am Lampengriff. Winkel um die Lampenachse: 0 = rechts, 90 = oben. */
function gripHand(K: Kit): { g: THREE.Group; thumb: THREE.Group } {
  const g = new THREE.Group(),
    thumb = new THREE.Group(),
    at = (deg: number, r: number, z: number): THREE.Vector3 =>
      V3(Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r, z);
  // Zeigefinger bis kleiner Finger: Knoechel rechts, unten herum, Kuppen links oben am Rohr
  const F: [number, number, number, number][] = [
    // z am Knoechel, z an der Kuppe, Dicke, Winkel der Kuppe
    [-0.022, -0.03, 0.0091, 156],
    [0.001, -0.007, 0.0096, 150],
    [0.0235, 0.0165, 0.0091, 154],
    [0.0435, 0.0385, 0.0079, 164],
  ];
  const knuckles: THREE.Vector3[] = [];
  F.forEach(([z0, z1, r, tip], i) => {
    const R = 0.0192 + r * 0.9,
      kn = at(12 - i * 3, 0.0405 - i * 0.0008, z0);
    knuckles.push(kn);
    const path = [
      kn,
      at(-38, R + 0.0085, lerp(z0, z1, 0.3)),
      at(-88, R + 0.0022, lerp(z0, z1, 0.55)),
      at(-140, R + 0.0012, lerp(z0, z1, 0.75)),
      at(-172, R + 0.0006, lerp(z0, z1, 0.9)),
      at(tip - 360, R, z1),
    ];
    g.add(mesh(K, digit(path, [r * 1.16, r * 1.08, r * 1.06, r, r * 0.95, r * 0.84], V3(0, 0, 1), 1), K.skin));
    const e = at(tip - 360, R, z1),
      b = at(-172, R, lerp(z0, z1, 0.9)),
      out = V3(e.x, e.y, 0).normalize();
    g.add(
      nail(
        K,
        e
          .clone()
          .lerp(b, 0.32)
          .addScaledVector(out, r * 0.78),
        out,
        e.clone().sub(b),
        r * 0.56,
      ),
    );
  });
  // Handruecken: vom Handgelenk faechern sich die Mittelhandknochen zu den Knoecheln auf
  const W = V3(0.052, -0.013, 0.106),
    dir = V3(0.24, -0.42, 0.87).normalize(),
    K1 = knuckles[0],
    K4 = knuckles[3],
    mid = K1.clone().add(K4).multiplyScalar(0.5),
    rings: Ring[] = [];
  for (let i = 0; i <= 8; i++) {
    const s = i / 8,
      e = smooth(0, 1, s),
      c = W.clone().lerp(mid, s),
      // Woelbung nach aussen, damit der Handruecken nicht flach liegt
      bow = Math.sin(s * Math.PI) * 0.007;
    c.x += bow - 0.006 * e;
    const wide = V3(0.004, 0.026, 0.006).lerp(K1.clone().sub(K4).multiplyScalar(0.62), e),
      thick = V3(0.0185, 0.004, 0.004).lerp(V3(0.0125, -0.002, 0.001), e);
    rings.push({ c, u: wide, v: thick, col: SKIN.clone().lerp(RED, 0.12 + 0.3 * smooth(0.8, 1, s)) });
  }
  g.add(
    mesh(
      K,
      loft(
        rings,
        18,
        // Vier Sehnen auf der Aussenseite, eine Ader quer
        (i, a) => {
          const out = Math.max(0, Math.sin(a));
          return (
            out *
            (0.12 * Math.max(0, Math.cos(Math.cos(a) * 11.5)) * smooth(1, 5, i) +
              0.05 * Math.exp(-(((Math.cos(a) - 0.25 + i * 0.06) / 0.09) ** 2)))
          );
        },
        (i, a, c) => {
          const groove = Math.max(0, Math.sin(a)) * Math.max(0, -Math.cos(Math.cos(a) * 11.5));
          c.lerp(DARK, 0.55 * groove * smooth(2, 7, i) + (Math.sin(a) < -0.2 ? 0.3 : 0));
        },
      ),
      K.skin,
    ),
  );
  // Knoechel und Daumenballen
  knuckles.forEach((k, i) => {
    const s = mesh(K, blob(0.0104 - i * 0.0006, SKIN.clone().lerp(RED, 0.42)), K.skin);
    s.position.copy(k).add(V3(0.0012, 0.001, 0.002));
    g.add(s);
  });
  const ball = mesh(K, blob(0.0175, SKIN.clone().lerp(RED, 0.1)), K.skin);
  ball.scale.set(0.82, 0.9, 1.75);
  ball.position.set(0.031, 0.012, 0.066);
  ball.rotation.set(0.2, 0.32, 0);
  g.add(ball);
  // Daumen: liegt oben auf und fuehrt zum roten Schalter; er dreht sich um sein Grundgelenk
  const base = V3(0.03, 0.021, 0.047),
    path = [V3(0.013, -0.009, 0.026), V3(0, 0, 0), V3(-0.0115, 0.0085, -0.02), V3(-0.0205, 0.0108, -0.038), V3(-0.0275, 0.0088, -0.0555)];
  thumb.position.copy(base);
  thumb.add(mesh(K, digit(path, [0.0142, 0.0132, 0.0112, 0.0106, 0.0088], V3(0.35, 1, 0), 0.88), K.skin));
  thumb.add(nail(K, V3(-0.0262, 0.0168, -0.0505), V3(0.06, 1, -0.16).normalize(), V3(-0.3, -0.12, -1), 0.0066));
  g.add(thumb);
  g.add(sleeve(K, W.clone().addScaledVector(dir, 0.004), dir, V3(0, 1, 0)));
  // Handgelenk
  g.add(
    mesh(
      K,
      loft(
        [
          { c: W.clone().addScaledVector(dir, 0.05), u: V3(0.002, 0.0245, 0.011), v: V3(0.0195, 0, -0.004) },
          { c: W.clone().addScaledVector(dir, 0.012), u: V3(0.003, 0.0255, 0.009), v: V3(0.019, 0.002, 0) },
          { c: W.clone().addScaledVector(dir, -0.012), u: V3(0.004, 0.0262, 0.006), v: V3(0.0186, 0.004, 0.003) },
        ],
        14,
      ),
      K.skin,
    ),
  );
  return { g, thumb };
}
function blob(r: number, c: THREE.Color): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(r, 9, 7),
    n = g.attributes.position.count,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
}
interface Finger {
  j: THREE.Group[];
  spread: number;
}
/** Linke Hand: Handgelenk im Ursprung, Finger nach +y, Handflaeche nach -z, Daumen nach +x. */
function openHand(K: Kit): { g: THREE.Group; fingers: Finger[]; thumb: THREE.Group[] } {
  const g = new THREE.Group(),
    fingers: Finger[] = [],
    B: [number, number, number, number[], number][] = [
      [0.0265, 0.087, 0.0094, [0.043, 0.026, 0.021], -0.09],
      [0.0085, 0.0925, 0.0098, [0.047, 0.0295, 0.022], -0.02],
      [-0.0105, 0.088, 0.0093, [0.043, 0.028, 0.0215], 0.05],
      [-0.028, 0.0775, 0.008, [0.034, 0.021, 0.0185], 0.13],
    ];
  for (const [x, y, r, L, spread] of B) {
    const j: THREE.Group[] = [];
    let p: THREE.Object3D = g;
    L.forEach((l, i) => {
      const q = new THREE.Group();
      if (i) q.position.y = L[i - 1];
      else q.position.set(x, y, 0);
      const r0 = r * [1.12, 1, 0.94][i],
        r1 = r * [1, 0.94, 0.8][i],
        last = i === 2;
      q.add(
        mesh(
          K,
          loft(
            (last ? [-0.12, 0, 0.3, 0.6, 0.82, 0.95, 1.02] : [-0.14, 0, 0.3, 0.7, 1, 1.12]).map((s) => {
              const cap = last && s > 0.6 ? Math.sqrt(Math.max(0.05, 1 - ((s - 0.6) / 0.44) ** 2)) : s < 0 ? 0.8 : s > 1 ? 0.82 : 1,
                w = lerp(r0, r1, clamp(s, 0, 1)) * (1 - 0.07 * Math.sin(clamp(s, 0, 1) * Math.PI)) * cap;
              return {
                c: V3(0, s * l, 0),
                u: V3(w, 0, 0),
                v: V3(0, 0, -w * 0.94),
                col: SKIN.clone()
                  .lerp(RED, last ? 0.2 + 0.4 * clamp(s, 0, 1) : s < 0.15 || s > 0.9 ? 0.4 : 0.08)
                  .lerp(DARK, !last && (s < 0.02 || s > 0.98) ? 0.4 : 0),
              };
            }),
            9,
          ),
          K.skin,
        ),
      );
      if (last) q.add(nail(K, V3(0, l * 0.66, r1 * 0.86), V3(0, 0.1, 1).normalize(), V3(0, 1, 0), r * 0.6));
      p.add(q);
      p = q;
      j.push(q);
    });
    fingers.push({ j, spread });
  }
  // Knoechel ueber den Grundgelenken, dazwischen Mulden
  B.forEach(([x, y, r], i) => {
    const k = mesh(K, blob(r * 1.12, SKIN.clone().lerp(RED, 0.34)), K.skin);
    k.scale.set(1.05, 1.5, 0.72);
    k.position.set(x, y - 0.005, 0.0032 - i * 0.0003);
    g.add(k);
  });
  // Daumenballen
  const pad = mesh(K, blob(0.0165, SKIN.clone().lerp(RED, 0.15)), K.skin);
  pad.scale.set(1, 1.7, 0.85);
  pad.position.set(0.0165, 0.036, -0.004);
  pad.rotation.z = -0.5;
  g.add(pad);
  const rings: Ring[] = [];
  for (let i = 0; i <= 8; i++) {
    const s = i / 8;
    rings.push({
      c: V3(lerp(0.001, -0.0005, s), s * 0.09, 0.001 * Math.sin(s * Math.PI)),
      u: V3(lerp(0.0255, 0.0395, smooth(0, 0.75, s)) * (s > 0.92 ? 0.97 : 1), lerp(0, 0.0045, s), 0),
      v: V3(0, 0, -lerp(0.0185, 0.0118, smooth(0, 1, s))),
      col: SKIN.clone().lerp(RED, 0.1 + 0.3 * smooth(0.8, 1, s)),
    });
  }
  g.add(
    mesh(
      K,
      loft(
        rings,
        18,
        (i, a) => Math.max(0, -Math.sin(a)) * 0.13 * Math.max(0, Math.cos(Math.cos(a) * 11.5)) * smooth(1, 5, i),
        (i, a, c) =>
          c.lerp(
            DARK,
            0.3 * Math.max(0, -Math.sin(a)) * Math.max(0, -Math.cos(Math.cos(a) * 11.5)) * smooth(2, 7, i) + (Math.sin(a) > 0.2 ? 0.12 : 0),
          ),
      ),
      K.skin,
    ),
  );
  const thumb: THREE.Group[] = [];
  let p: THREE.Object3D = g;
  (
    [
      [0.021, 0.02, -0.006, 0.043, 0.0135, 0.0115],
      [0, 0.043, 0, 0.03, 0.0113, 0.0103],
      [0, 0.03, 0, 0.026, 0.0103, 0.0085],
    ] as const
  ).forEach(([x, y, z, l, r0, r1], i) => {
    const q = new THREE.Group();
    q.position.set(x, y, z);
    q.add(
      mesh(
        K,
        loft(
          (i === 2 ? [-0.15, 0, 0.35, 0.65, 0.85, 0.96, 1.03] : [-0.2, 0, 0.35, 0.7, 1, 1.1]).map((s) => {
            const cap = i === 2 && s > 0.6 ? Math.sqrt(Math.max(0.05, 1 - ((s - 0.6) / 0.45) ** 2)) : s < 0 || s > 1 ? 0.8 : 1,
              w = lerp(r0, r1, clamp(s, 0, 1)) * cap;
            return {
              c: V3(0, s * l, 0),
              u: V3(w, 0, 0),
              v: V3(0, 0, -w * 0.86),
              col: SKIN.clone().lerp(RED, i === 2 ? 0.2 + 0.3 * clamp(s, 0, 1) : 0.12),
            };
          }),
          9,
        ),
        K.skin,
      ),
    );
    if (i === 2) q.add(nail(K, V3(0, l * 0.62, r1 * 0.8), V3(0, 0.1, 1).normalize(), V3(0, 1, 0), 0.0066));
    p.add(q);
    p = q;
    thumb.push(q);
  });
  g.add(sleeve(K, V3(0, -0.006, 0), V3(0, -1, 0.06), V3(1, 0, 0)));
  g.add(
    mesh(
      K,
      loft(
        [
          { c: V3(0, -0.05, 0.003), u: V3(0.026, 0, 0), v: V3(0, 0, -0.019) },
          { c: V3(0, 0.004, 0), u: V3(0.0262, 0, 0), v: V3(0, 0, -0.0185) },
        ],
        14,
      ),
      K.skin,
    ),
  );
  return { g, fingers, thumb };
}
let model: { skin: THREE.BufferGeometry; cuff: THREE.BufferGeometry; coat: THREE.BufferGeometry } | null = null;
/** Linke Hand in leichter Ruhe mit einem bestimmten Handschuh, ohne Gelenke: fuer die Ansicht in der Sammlung */
export function handShape(glove: string): THREE.Group {
  if (!model) {
    const K: Kit = {
        skin: new THREE.MeshStandardMaterial({ vertexColors: true }),
        coat: new THREE.MeshStandardMaterial({ vertexColors: true }),
        cuff: new THREE.MeshStandardMaterial({ vertexColors: true }),
        own: () => {},
      },
      H = openHand(K);
    H.fingers.forEach((f, i) => {
      const u = 0.24 + i * 0.03;
      f.j[0].rotation.set(-u * 0.8, 0, f.spread * 0.7);
      f.j[1].rotation.x = -u;
      f.j[2].rotation.x = -u * 0.7;
    });
    H.thumb[0].rotation.set(-0.3, 0.2, -0.62);
    H.g.updateMatrixWorld(true);
    const inv = H.g.matrixWorld.clone().invert(),
      by = (m: THREE.Material): THREE.BufferGeometry => {
        const L: THREE.BufferGeometry[] = [];
        H.g.traverse((o) => {
          const q = o as THREE.Mesh;
          if (q.isMesh && q.material === m) L.push(q.geometry.clone().applyMatrix4(inv.clone().multiply(q.matrixWorld)));
        });
        return mergeGeometries(L)!;
      };
    model = { skin: by(K.skin), cuff: by(K.cuff), coat: by(K.coat) };
    // Vom Aermel nur der Ansatz: es geht um den Handschuh
    const P = model.coat.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < P.count; i++) P.setY(i, Math.max(P.getY(i), -0.07));
  }
  const g = new THREE.Group(),
    skin = model.skin.clone(),
    add = (q: THREE.BufferGeometry, c: number): void =>
      void g.add(new THREE.Mesh(q, new THREE.MeshStandardMaterial({ vertexColors: true, color: c })));
  dress(skin, glove, V3(0, 1, 0), V3(0, 0, 1));
  add(skin, 0xffffff);
  add(model.cuff, GLOVES[glove]?.cuff ?? 0x5a4a38);
  add(model.coat, 0x3b3f35);
  return g;
}
/** Haltung einer Hand im Kameraraum: Ort in Metern, Drehung in Bogenmass */
type Pose = [number, number, number, number, number, number];
const add = (a: Pose, b: Pose, k: number): Pose => a.map((v, i) => v + (b[i] - v) * k) as Pose;
/** Rechte Hand mit Lampe */
export const RIGHT: Record<'rest' | 'run' | 'aim' | 'low' | 'fall' | 'guard' | 'push', Pose> = {
  rest: [0.205, -0.205, -0.4, 0.09, 0.16, -0.06],
  run: [0.215, -0.23, -0.37, 0.2, 0.22, -0.1],
  aim: [0.125, -0.155, -0.43, 0.035, 0.09, -0.03],
  low: [0.27, -0.42, -0.34, -0.5, 0.3, -0.2],
  fall: [0.2, -0.24, -0.42, -0.42, -0.3, -0.85],
  guard: [0.19, -0.17, -0.36, 0.55, 0.62, 0.2],
  push: [0.2, -0.17, -0.5, 0.25, 0.42, 0.1],
};
/** Linke Hand; ausserhalb des Bildes ist ihre Ruhe */
export const LEFT: Record<
  'off' | 'run' | 'push' | 'guard' | 'fall' | 'plant' | 'handle' | 'take' | 'map' | 'item' | 'mouth' | 'cell' | 'wind' | 'toss' | 'feet',
  Pose
> = {
  off: [-0.3, -0.62, -0.28, -0.6, 0.2, 0.2],
  run: [-0.23, -0.37, -0.36, -0.75, 0.35, -0.35],
  push: [-0.1, -0.225, -0.48, -0.12, -0.1, 0.06],
  guard: [-0.105, -0.2, -0.36, -0.3, -0.35, -0.3],
  fall: [-0.17, -0.25, -0.4, -1.15, 0.1, 0.15],
  plant: [-0.17, -0.34, -0.42, -1.3, 0.2, 0.25],
  handle: [-0.05, -0.235, -0.48, -0.35, -0.25, -0.75],
  take: [-0.04, -0.23, -0.5, -0.25, -0.2, -0.15],
  map: [-0.24, -0.3, -0.38, -0.5, 0.35, -0.2],
  item: [-0.13, -0.17, -0.4, 0.15, -0.55, 1.35],
  mouth: [-0.075, -0.13, -0.27, 0.35, -0.85, 1.5],
  cell: [-0.02, -0.17, -0.37, 0.1, -0.85, 1.2],
  wind: [-0.2, -0.05, -0.33, 0.85, -0.35, 1.0],
  toss: [-0.07, -0.13, -0.6, -0.6, -0.3, 0.7],
  feet: [-0.1, -0.44, -0.36, -1.1, 0.1, 0.1],
};
export interface HandState {
  bob: number;
  speed: number;
  sprint: boolean;
  /** 0..1 */ aim: number;
  low: number;
  fall: number;
  grip: number;
  tug: number;
  thrust: number;
  take: number;
  handle: number;
  map: number;
  shock: number;
  /** Gegenstand aus der Tasche, 0..1 durch die Handlung */ use: { id: ItemId; k: number } | null;
  /** Abstand zur Wand vor der Kamera */ near: number;
  lit: boolean;
  calm: boolean;
}
export class FpHands {
  readonly root = new THREE.Group();
  readonly torch = makeTorch();
  private readonly right = new THREE.Group();
  private readonly left = new THREE.Group();
  private readonly thumb: THREE.Group;
  private readonly fingers: Finger[];
  private readonly lthumb: THREE.Group[];
  private readonly res: { dispose(): void }[] = [];
  private charmO: THREE.Group | null = null;
  private readonly charmM = partsMaterial();
  private readonly kit: Kit;
  private readonly bare: { g: THREE.BufferGeometry; along: THREE.Vector3; back: THREE.Vector3; off: number }[] = [];
  /** Pendel: Ausschlag und Tempo um zwei Achsen, letzter Aufhaengepunkt in der Welt */
  private readonly pend = { on: false, a: [0, 0], w: [0, 0], at: new THREE.Vector3(), v: new THREE.Vector3() };
  private press = 0;
  private empty = 0;
  private curl = 0.3;
  private k: Record<string, number> = {};
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler(0, 0, 0, 'YXZ');
  constructor(S: Shared, room: { value: number }, coat = 0x3b3f35) {
    const own = (o: { dispose(): void }): void => void this.res.push(o),
      K: Kit = {
        skin: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }),
        coat: new THREE.MeshStandardMaterial({ vertexColors: true, color: coat, roughness: 0.97 }),
        cuff: new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x5a4a38, roughness: 1 }),
        own,
      };
    for (const m of [K.skin, K.coat, K.cuff]) {
      patch(m, S, { snow: 0, room });
      own(m);
    }
    const R = gripHand(K),
      L = openHand(K);
    this.thumb = R.thumb;
    this.fingers = L.fingers;
    this.lthumb = L.thumb;
    this.right.add(this.torch.g, R.g);
    this.left.add(L.g);
    weld(this.torch.g, [], own);
    weld(R.g, [R.thumb], own);
    weld(L.g, [...L.fingers.flatMap((q) => q.j), ...L.thumb], own);
    this.torch.g.traverse((o) => (o.frustumCulled = false));
    this.kit = K;
    for (const [g, along, back, off] of [
      [L.g, V3(0, 1, 0), V3(0, 0, 1), 0],
      [R.g, V3(0, 0, -1), V3(1, 0, 0), 0.087],
    ] as const)
      g.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh && m.material === K.skin) this.bare.push({ g: m.geometry, along, back, off });
      });
    patch(this.charmM, S, { snow: 0, room });
    own(this.charmM);
    this.root.add(this.right, this.left);
  }
  /** Anhaenger am Lampenring; leer = keiner */
  charm(id: string): void {
    this.charmO?.removeFromParent();
    this.charmO = id ? makeCharm(id, this.charmM) : null;
    this.pend.on = false;
    if (!this.charmO) return;
    // Am Hals der Lampe, links unter dem Kopf: dort sieht man ihn, und die Finger sind weit genug weg
    this.charmO.position.set(-0.012, -0.015, -0.074);
    this.charmO.traverse((o) => (o.frustumCulled = false));
    this.torch.g.add(this.charmO);
  }
  private worn = '';
  /** Handschuhe anziehen; leer = blosse Haende. Nur bei einem Wechsel wird umgefaerbt. */
  glove(id: string): void {
    if (id === this.worn) return;
    this.worn = id;
    for (const q of this.bare) dress(q.g, id, q.along, q.back, q.off);
    const G = GLOVES[id];
    this.kit.skin.roughness = G?.rough ?? 0.62;
    this.kit.cuff.color.set(G?.cuff ?? 0x5a4a38);
  }
  /** Der Daumen drueckt den Schalter. */
  click(): void {
    this.press = 1;
  }
  /** Leere Batterie: Er schuettelt die Lampe zweimal. */
  rattle(): void {
    this.empty = 1;
  }
  private ease(n: string, v: number, up: number, dt: number, down = up): number {
    const was = this.k[n] ?? 0;
    return (this.k[n] = damp(was, v, v > was ? up : down, dt));
  }
  update(dt: number, t: number, cam: THREE.Camera, h: HandState): void {
    this.root.position.copy(cam.position);
    this.root.quaternion.copy(cam.quaternion);
    this.press = Math.max(0, this.press - dt * 5);
    this.empty = Math.max(0, this.empty - dt * 1.4);
    const E = (n: string, v: number, up = 11, down = 8): number => this.ease(n, v, up, dt, down),
      calm = h.calm ? 0.35 : 1,
      run = E('run', h.sprint ? 1 : 0, 7),
      aim = E('aim', h.aim, 13),
      low = E('low', h.low, 13),
      fall = E('fall', h.fall, 20, 9),
      grip = E('grip', h.grip, 14),
      thrust = E('thrust', h.thrust, 34, 9),
      take = E('take', h.take, 14),
      handle = E('handle', h.handle, 14),
      map = E('map', h.map, 9),
      shock = E('shock', h.shock, 20, 2.2),
      wall = E('wall', 1 - smooth(0.42, 0.85, h.near), 10),
      m = Math.min(1, h.speed / 2.8),
      // Atmen im Stand, Pendeln im Gehen, Pumpen im Lauf
      breath = Math.sin(t * 1.55) * 0.0032 * (1 - m * 0.7) * calm,
      s = Math.sin(h.bob),
      c = Math.abs(Math.cos(h.bob)),
      shake = (Math.sin(t * 47) + Math.sin(t * 31.3)) * 0.0038 * shock * calm;
    let R = add(RIGHT.rest, RIGHT.run, run);
    R = add(R, RIGHT.aim, aim);
    R = add(R, RIGHT.low, Math.max(low, wall * 0.35, handle * 0.35));
    R = add(R, RIGHT.guard, grip);
    R = add(R, RIGHT.push, thrust);
    R = add(R, RIGHT.fall, fall);
    const A = calm * (1 - 0.7 * aim),
      tap = this.empty > 0 ? Math.sin(this.empty * Math.PI * 4) * 0.022 * Math.min(1, this.empty * 4) : 0;
    this.right.position.set(
      R[0] + s * (0.0075 * m + 0.03 * run) * A + shake + Math.sin(t * 9.7) * 0.012 * grip,
      R[1] + (c - 0.6) * (0.0085 * m + 0.03 * run) * A + breath + tap + h.tug * 0.03 * grip,
      R[2] + wall * 0.09 + s * 0.045 * run * A - h.tug * 0.03 * grip,
    );
    this.e.set(
      R[3] + c * (0.012 * m + 0.1 * run) * A - breath * 3 + shake * 5 + tap * 6,
      R[4] - s * (0.012 * m + 0.1 * run) * A + shake * 4,
      R[5] - s * (0.02 * m + 0.09 * run) * A + h.tug * 0.18 * grip,
    );
    this.right.quaternion.setFromEuler(this.e);
    // Daumen auf dem Schalter: ein kurzer, sichtbarer Druck
    const p = Math.sin(this.press * Math.PI);
    this.thumb.rotation.set(-0.1 * p, 0, 0.05 * p);
    this.thumb.position.y = 0.021 - 0.0022 * p;
    // Linke Hand
    let L = add(LEFT.off, LEFT.run, run * 0.9);
    L = add(L, LEFT.map, map);
    L = add(L, LEFT.take, take);
    L = this.using(L, R, h, dt, t);
    L = add(L, LEFT.handle, handle);
    L = add(L, LEFT.plant, low);
    L = add(L, LEFT.guard, grip);
    L = add(L, LEFT.push, thrust);
    L = add(L, LEFT.fall, fall);
    this.left.position.set(
      L[0] - s * 0.03 * run * A - shake + Math.sin(t * 8.3 + 1) * 0.014 * grip + Math.sin(t * 7) * 0.012 * take,
      L[1] + (0.6 - c) * 0.035 * run * A + h.tug * 0.035 * grip,
      L[2] - s * 0.05 * run * A - 0.05 * thrust + wall * 0.06 - h.tug * 0.05 * grip,
    );
    this.e.set(L[3] - s * 0.16 * run * A, L[4], L[5] + h.tug * 0.2 * grip + Math.sin(t * 5.3) * 0.05 * grip);
    this.left.quaternion.setFromEuler(this.e);
    const hidden = Math.max(run, map, take, handle, low, grip, thrust, fall, this.useK) < 0.03;
    this.left.visible = !hidden;
    const w = Math.max(run * 1.15, handle * 1.25, grip * 1.05, take * 0.55, map * 0.5, this.useK * 0.9);
    this.curl = damp(this.curl, thrust > 0.2 || fall > 0.2 || low > 0.3 ? 0.12 : w || 0.4, 16, dt);
    const open = Math.max(thrust, fall, low * 0.7);
    this.fingers.forEach((f, i) => {
      const u = this.curl * (1 + (i - 1.5) * 0.06) + Math.sin(t * 3 + i) * 0.02;
      f.j[0].rotation.set(-u * 0.95 + open * 0.14, 0, f.spread * (0.45 + open * 1.3));
      f.j[1].rotation.x = -u * 1.25;
      f.j[2].rotation.x = -u * 0.8;
    });
    this.lthumb[0].rotation.set(-0.35 - this.curl * 0.35, 0.3, -0.82 + this.curl * 0.3);
    this.lthumb[1].rotation.set(-this.curl * 0.35, 0, 0.18 + this.curl * 0.35);
    this.lthumb[2].rotation.set(-this.curl * 0.4, 0, 0.1 + this.curl * 0.4);
    this.torch.lens.color.set(h.lit ? 0xfff0cc : 0x1c1a14).multiplyScalar(h.lit ? 3 : 1);
    this.root.updateMatrixWorld(true);
    if (this.charmO) this.dangle(dt, cam, this.charmO, h.calm);
  }
  /**
   * Gedaempftes Pendel. Angetrieben wird es nur von der wirklichen Bewegung des Lampenrings: Gehen, Rennen, Drehen, Uebersteigen. Im
   * Stand kommt es in gut einer Sekunde zur Ruhe. Der Ausschlag ist begrenzt, damit nichts durch die Hand schlaegt.
   */
  private dangle(dt: number, cam: THREE.Camera, o: THREE.Group, calm: boolean): void {
    const P = this.pend;
    o.getWorldPosition(W1);
    if (!P.on || dt <= 0 || W1.distanceTo(P.at) > 1.2) {
      P.on = true;
      P.a = [0, 0];
      P.w = [0, 0];
      P.v.set(0, 0, 0);
    } else {
      W2.copy(W1).sub(P.at).divideScalar(dt);
      const ax = clamp((W2.x - P.v.x) / dt, -14, 14),
        az = clamp((W2.z - P.v.z) / dt, -14, 14),
        k = Math.min(1, dt * 9);
      P.v.lerp(W2, k);
      // Kleine Schritte, damit es auch bei wenigen Bildern je Sekunde ruhig bleibt
      for (let t = dt; t > 1e-5; t -= 1 / 120) {
        const s = Math.min(t, 1 / 120);
        [ax, az].forEach((f, i) => {
          P.w[i] += (-88 * P.a[i] - 4.6 * P.w[i] - f * 5.2 * k) * s;
          P.a[i] = clamp(P.a[i] + P.w[i] * s, -0.55, 0.55);
        });
      }
    }
    P.at.copy(W1);
    // Haengt nach unten, egal wie die Lampe liegt; die Schauseite folgt dem Blick
    this.torch.g.getWorldQuaternion(this.q).invert();
    cam.getWorldDirection(W2);
    const q = calm ? 0.4 : 1;
    this.e.set(P.a[1] * q, Math.atan2(-W2.x, -W2.z) + 0.35, -P.a[0] * q, 'XZY');
    o.quaternion.copy(this.q).multiply(Q1.setFromEuler(this.e));
    this.e.order = 'YXZ';
  }
  /** Gegenstand in der linken Hand; liegt zwischen Daumen und Fingern */ private readonly thing = new THREE.Mesh();
  private useK = 0;
  private lastUse: { id: ItemId; k: number } | null = null;
  setThing(m: THREE.Material): void {
    this.thing.material = m;
    this.thing.frustumCulled = false;
    this.thing.visible = false;
    this.left.add(this.thing);
  }
  /** Hervorholen, benutzen, wegstecken. Jede Art hat ihren eigenen Weg; bricht die Handlung ab, sinkt die Hand einfach. */
  private using(L: Pose, R: Pose, h: HandState, dt: number, t: number): Pose {
    if (h.use) this.lastUse = { ...h.use };
    this.useK = damp(this.useK, h.use ? 1 : 0, h.use ? 15 : 9, dt);
    const U = this.lastUse;
    this.thing.visible = this.useK > 0.05 && !!U;
    if (!U || this.useK < 0.01) return L;
    const k = U.k,
      up = smooth(0, 0.24, k),
      id = U.id;
    let P = add(LEFT.off, LEFT.item, up);
    if (id === 'battery' || id === 'cell50') {
      // Der Zapfen der Lampe geht auf, die Batterie hinein, ein Dreh
      const a = smooth(0.24, 0.55, k) * (1 - smooth(0.88, 1, k));
      P = add(P, LEFT.cell, a);
      P[5] += Math.sin(Math.max(0, k - 0.6) * 22) * 0.35 * a;
      R[0] -= 0.05 * a;
      R[2] += 0.05 * a;
      R[3] += 0.4 * a;
      R[4] += 0.35 * a;
      if (k > 0.62) this.thing.visible = false;
    } else if (id === 'cracker') P = add(add(P, LEFT.wind, smooth(0.1, 0.55, k)), LEFT.toss, smooth(0.6, 0.95, k));
    else if (id === 'pradio' || id === 'felt') P = add(P, LEFT.feet, smooth(0.3, 0.6, k) * (1 - smooth(0.9, 1, k) * 0.3));
    else {
      const a = smooth(0.26, 0.42, k) * (1 - smooth(0.86, 1, k)),
        eat = id === 'ration';
      P = add(P, LEFT.mouth, a);
      P[1] += eat ? Math.sin(t * 15) * 0.006 * a : 0;
      // Zum Trinken kippt die Flasche, je leerer, desto mehr
      P[3] += eat ? Math.sin(t * 15) * 0.05 * a : a * smooth(0.4, 0.8, k) * 0.45;
    }
    const g = itemGeo(id);
    if (this.thing.geometry !== g) this.thing.geometry = g;
    // Er liegt quer in der Handflaeche: die Laengsachse folgt dem Daumen, Kuppen und Daumen schliessen sich darum
    const flat = id === 'battery' || id === 'cell50' || id === 'ration' || id === 'pradio' || id === 'felt';
    this.thing.position.set(
      flat ? 0.008 : 0.016,
      { battery: 0.018, cell50: 0.01, cracker: 0.025, fuse: 0.022, thermos: 0 }[id as string] ?? 0.006,
      flat ? -0.083 : -0.072,
    );
    this.thing.rotation.set(0, flat ? Math.PI / 2 : 0, -Math.PI / 2, 'ZYX');
    return add(L, P, this.useK);
  }
  lens(out: THREE.Vector3): THREE.Vector3 {
    return out.set(0, 0, -0.13).applyMatrix4(this.torch.g.matrixWorld);
  }
  set visible(v: boolean) {
    this.root.visible = v;
  }
  dispose(): void {
    this.thing.removeFromParent();
    this.charm('');
    this.res.forEach((q) => q.dispose());
    this.torch.g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
    });
    this.root.removeFromParent();
  }
}
