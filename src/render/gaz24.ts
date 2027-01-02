import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CAR, type Volga } from '../gameplay/volga';
import { canvas } from './haunt';
import { patch, type Shared } from './material';
import { radial } from './atlas';

/**
 * Schwarzer Dienstwagen nach dem Erscheinungsbild der GAZ-24: lange Haube, Chromgrill mit senkrechten Staeben, runde Scheinwerfer,
 * hohe Schlussleuchten, begehbar gedachter Innenraum mit zwei Baenken, Armaturen, Fahrer und Beifahrer. Eigenes Modell.
 * Laengsachse +x, rechts +z, Masse in Metern.
 */
type Mat = 'paint' | 'chrome' | 'dark' | 'cloth' | 'skin' | 'seat' | 'tyre' | 'amber';
const strip = (g: THREE.BufferGeometry): THREE.BufferGeometry => {
  const q = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') q.deleteAttribute(k);
  if (!q.getAttribute('normal')) q.computeVertexNormals();
  if (!q.getAttribute('uv'))
    q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(q.getAttribute('position').count * 2), 2));
  return q;
};
const box = (x: number, y: number, z: number, w: number, h: number, d: number, rz = 0): THREE.BufferGeometry => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rz) g.rotateZ(rz);
  return g.translate(x, y, z);
};
const rod = (a: THREE.Vector3Tuple, b: THREE.Vector3Tuple, r: number, flat = 1): THREE.BufferGeometry => {
  const A = new THREE.Vector3(...a),
    B = new THREE.Vector3(...b),
    g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8).scale(1, 1, flat);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  return g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
};
type P2 = [number, number];
/** Seitenprofil mit Radausschnitt, ueber die Breite gezogen; Kanten stark gerundet wie gepresstes Blech. */
function hull(top: P2[], y0: number, x0: number, x1: number, arch: number | null, w: number, bevel: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(x0, y0);
  if (arch !== null) {
    s.lineTo(arch - 0.39, y0);
    s.absarc(arch, CAR.r, 0.39, Math.PI - 0.12, 0.12, true);
  }
  s.lineTo(x1, y0);
  for (const q of top) s.lineTo(...q);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth: w - bevel * 2,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelThickness: bevel,
    bevelSegments: 4,
    curveSegments: 14,
  }).translate(0, 0, -w / 2 + bevel);
}
const tile = (P: THREE.Vector3Tuple[], flip = false): THREE.BufferGeometry => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex(flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  return g;
};
export class Gaz24 {
  readonly root = new THREE.Group();
  private body = new THREE.Group();
  private res: { dispose(): void }[] = [];
  private wheels: { spin: THREE.Object3D; steer: THREE.Object3D; front: boolean }[] = [];
  private doorR = new THREE.Group();
  private doorL = new THREE.Group();
  private mate = new THREE.Group();
  private driver = new THREE.Group();
  private mats = {} as Record<Mat, THREE.MeshStandardMaterial>;
  private bag: Partial<Record<Mat, THREE.BufferGeometry[]>> = {};
  private head: THREE.MeshBasicMaterial;
  private tail: THREE.MeshBasicMaterial;
  private dome: THREE.MeshBasicMaterial;
  private glow: THREE.MeshBasicMaterial;
  private pools: { m: THREE.MeshBasicMaterial; k: number }[] = [];
  private beam: THREE.ShaderMaterial;
  private pitch = 0;
  private roll = 0;
  /** Zweite bewegliche Tuer links und ein Fahrer, der aussteigen kann (Menueszene) */
  constructor(S: Shared, twin = false) {
    const own = <T extends { dispose(): void }>(o: T): T => {
        this.res.push(o);
        return o;
      },
      mat = (k: Mat, c: number, r: number, m: number, snow = 0): void => {
        const q = own(new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }));
        patch(q, S, { snow });
        this.mats[k] = q;
      };
    this.root.add(this.body);
    mat('paint', 0x0a0b0e, 0.24, 0.35, 0.22);
    // Ohne Spiegelbild der Umgebung waere reines Metall nachts schwarz
    mat('chrome', 0xc4c8ca, 0.28, 0.5);
    mat('dark', 0x101113, 0.8, 0.05);
    mat('tyre', 0x0d0d0e, 0.95, 0);
    mat('cloth', 0x15171c, 0.95, 0);
    mat('skin', 0x8d7768, 0.7, 0);
    mat('seat', 0x4a3526, 0.8, 0);
    mat('amber', 0x8a4a12, 0.4, 0);
    {
      // Schwarzer Lack zeigt nachts vor allem den Himmel: schmaler heller Rand an allen streifend gesehenen Flaechen
      const m = this.mats.paint,
        f = m.onBeforeCompile,
        key = m.customProgramCacheKey();
      m.onBeforeCompile = (sh, r) => {
        f.call(m, sh, r);
        sh.fragmentShader = sh.fragmentShader.replace(
          '#include <opaque_fragment>',
          '{ vec3 vn1 = normalize(vNormal), vd = normalize(vViewPosition); float fr = pow(clamp(1.0 - abs(dot(vn1, vd)), 0.0, 1.0), 3.0); vec3 up = inverseTransformDirection(reflect(-vd, vn1), viewMatrix); outgoingLight += uFogC * (0.25 + 1.5 * fr) * smoothstep(-0.1, 0.9, up.y); }\n#include <opaque_fragment>',
        );
      };
      m.customProgramCacheKey = () => key + 'lack';
    }
    this.head = own(new THREE.MeshBasicMaterial({ color: 0xffe9c0, toneMapped: false }));
    this.tail = own(new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false }));
    this.dome = own(new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false }));
    this.glow = own(new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false }));
    const glass = own(
      new THREE.MeshStandardMaterial({
        color: 0x1b2126,
        roughness: 0.08,
        metalness: 0.5,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    patch(glass, S, { snow: 0 });
    const put = (k: Mat, ...g: THREE.BufferGeometry[]): void => void (this.bag[k] ??= []).push(...g),
      W = 1.78,
      gl: THREE.BufferGeometry[] = [],
      hd: THREE.BufferGeometry[] = [],
      tl: THREE.BufferGeometry[] = [];
    // Vorderwagen und Heck, dazwischen offene Kabine
    put(
      'paint',
      hull(
        [
          [2.22, 0.36],
          [2.3, 0.46],
          [2.33, 0.62],
          [2.31, 0.82],
          [2.2, 0.895],
          [1.5, 0.945],
          [0.74, 0.975],
        ],
        0.3,
        0.74,
        2.12,
        1.4,
        W,
        0.075,
      ),
      hull(
        [
          [-0.98, 0.955],
          [-1.5, 0.95],
          [-2.2, 0.91],
          [-2.36, 0.86],
          [-2.4, 0.6],
          [-2.36, 0.4],
          [-2.26, 0.34],
        ],
        0.3,
        -2.18,
        -0.98,
        -1.4,
        W,
        0.07,
      ),
    );
    // Haubenwoelbung mit Mittelrippe, Kofferdeckel
    put(
      'paint',
      new THREE.SphereGeometry(1, 20, 10, 0, 6.2832, 0, Math.PI / 2).scale(0.8, 0.05, 0.58).translate(1.45, 0.925, 0).rotateZ(-0.02),
      rod([0.86, 0.985, 0], [2.2, 0.945, 0], 0.017),
    );
    put('paint', new THREE.SphereGeometry(1, 20, 10, 0, 6.2832, 0, Math.PI / 2).scale(0.55, 0.035, 0.62).translate(-1.82, 0.915, 0));
    put('dark', box(-0.1, 0.3, 0, 4.1, 0.1, 1.42), box(-0.12, 0.36, 0, 1.75, 0.04, 1.6));
    // Fahrzeugflanken der Kabine: links fest, rechts vorn eine bewegliche Tuer
    const flank = (x0: number, x1: number, s: number): THREE.BufferGeometry[] => [
      hull(
        [
          [x1, 0.97],
          [x0, 0.965],
        ],
        0.34,
        x0,
        x1,
        null,
        0.075,
        0.028,
      ).translate(0, 0, s * (W / 2 - 0.032)),
    ];
    put(
      'paint',
      ...(twin ? [] : flank(-0.2, 0.72, -1)),
      ...flank(-1.0, -0.24, -1),
      ...flank(-1.0, -0.24, 1),
      box(-0.12, 0.33, -W / 2 + 0.05, 1.76, 0.07, 0.09),
      box(-0.12, 0.33, W / 2 - 0.05, 1.76, 0.07, 0.09),
    );
    // Dach und Saeulen
    put(
      'paint',
      new THREE.ExtrudeGeometry(
        new THREE.Shape(
          (
            [
              [-1.12, 1.4],
              [0.22, 1.415],
              [0.1, 1.465],
              [-0.4, 1.487],
              [-0.95, 1.465],
            ] as P2[]
          ).map((q) => new THREE.Vector2(...q)),
        ),
        { depth: 1.2, bevelEnabled: true, bevelSize: 0.028, bevelThickness: 0.09, bevelSegments: 4 },
      ).translate(0, 0, -0.6),
    );
    for (const s of [-1, 1]) {
      put(
        'paint',
        rod([0.8, 0.965, s * 0.8], [0.22, 1.42, s * 0.665], 0.026),
        rod([-0.22, 0.96, s * 0.835], [-0.22, 1.42, s * 0.69], 0.024),
        rod([-1.0, 0.96, s * 0.835], [-0.93, 1.42, s * 0.69], 0.024),
        rod([0.2, 1.42, s * 0.685], [-1.0, 1.42, s * 0.685], 0.024),
        // Breite hintere Saeule
        tile(
          [
            [-1.62, 0.95, s * 0.8],
            [-1.02, 0.96, s * 0.838],
            [-0.95, 1.43, s * 0.69],
            [-1.14, 1.43, s * 0.665],
          ],
          s < 0,
        ),
      );
      gl.push(
        tile(
          [
            [-0.99, 0.965, s * 0.835],
            [-0.25, 0.965, s * 0.835],
            [-0.24, 1.41, s * 0.69],
            [-0.93, 1.41, s * 0.69],
          ],
          s < 0,
        ),
      );
      if (s < 0 && !twin)
        gl.push(
          tile(
            [
              [-0.2, 0.965, s * 0.835],
              [0.76, 0.965, s * 0.82],
              [0.24, 1.41, s * 0.685],
              [-0.2, 1.41, s * 0.69],
            ],
            true,
          ),
        );
      // Zierleisten, Griffe, Aussenspiegel, Radlaufkanten
      put(
        'chrome',
        box(1.32, 0.735, s * (W / 2 + 0.004), 1.3, 0.022, 0.014),
        box(-1.62, 0.735, s * (W / 2 + 0.002), 1.38, 0.022, 0.014),
        box(-0.62, 0.735, s * (W / 2 + 0.01), 0.74, 0.022, 0.014),
        rod([0.78, 0.98, s * 0.815], [0.22, 1.432, s * 0.678], 0.009),
        rod([0.72, 0.972, s * 0.862], [-1.55, 0.965, s * 0.86], 0.008),
        box(-0.92, 0.845, s * (W / 2 + 0.022), 0.13, 0.024, 0.026),
      );
      for (const x of [CAR.axle, -CAR.axle])
        put('chrome', new THREE.TorusGeometry(0.395, 0.011, 6, 26, Math.PI - 0.24).rotateZ(0.12).translate(x, CAR.r, s * (W / 2 - 0.002)));
      // Scheinwerfer in Chromringen, Blinker darunter
      hd.push(
        new THREE.SphereGeometry(0.1, 18, 10, 0, 6.2832, 0, 1.1)
          .rotateZ(-Math.PI / 2)
          .scale(0.55, 1, 1)
          .translate(2.33, 0.655, s * 0.66),
      );
      put(
        'chrome',
        new THREE.TorusGeometry(0.117, 0.018, 8, 26).rotateY(Math.PI / 2).translate(2.352, 0.655, s * 0.66),
        new THREE.CylinderGeometry(0.122, 0.13, 0.05, 24).rotateZ(Math.PI / 2).translate(2.33, 0.655, s * 0.66),
      );
      put('amber', box(2.345, 0.49, s * 0.66, 0.03, 0.055, 0.17));
      // Schlussleuchten: hohe schmale Einheiten
      tl.push(box(-2.425, 0.71, s * 0.77, 0.03, 0.15, 0.12));
      put('amber', box(-2.422, 0.845, s * 0.77, 0.03, 0.07, 0.12));
      put('chrome', box(-2.415, 0.76, s * 0.77, 0.025, 0.27, 0.15), box(-2.426, 0.6, s * 0.77, 0.025, 0.05, 0.12));
    }
    // Kuehlergrill: Rahmen mit senkrechten Staeben, im Dunkeln das wichtigste Erkennungszeichen
    put('dark', box(2.33, 0.655, 0, 0.03, 0.25, 1.06));
    put('chrome', box(2.35, 0.785, 0, 0.035, 0.026, 1.56), box(2.35, 0.525, 0, 0.035, 0.026, 1.56));
    for (let i = 0; i < 33; i++) put('chrome', box(2.352, 0.655, -0.512 + i * 0.032, 0.026, 0.236, 0.0105));
    // Stossstangen mit Hoernern
    for (const [x, s] of [
      [2.45, 1],
      [-2.5, -1],
    ] as const) {
      put('chrome', box(x, 0.43, 0, 0.055, 0.115, 1.68), box(x - s * 0.005, 0.485, 0, 0.075, 0.018, 1.7));
      for (const z of [-1, 1])
        put(
          'chrome',
          rod([x, 0.43, z * 0.83], [x - s * 0.34, 0.45, z * 0.905], 0.052, 0.5),
          box(x + s * 0.035, 0.45, z * 0.44, 0.045, 0.19, 0.075),
        );
      put(
        'dark',
        rod([x - s * 0.02, 0.42, 0.6], [x - s * 0.3, 0.42, 0.6], 0.03),
        rod([x - s * 0.02, 0.42, -0.6], [x - s * 0.3, 0.42, -0.6], 0.03),
      );
    }
    put(
      'chrome',
      box(-2.42, 0.9, 0, 0.03, 0.03, 1.3),
      rod([1.0, 0.975, -0.74], [1.02, 1.72, -0.76], 0.0045),
      box(2.3, 0.91, 0, 0.1, 0.024, 0.05),
    );
    put('dark', rod([-2.3, 0.27, 0.5], [-2.52, 0.26, 0.5], 0.026));
    // Scheiben vorn und hinten
    gl.push(
      tile([
        [0.82, 0.97, -0.77],
        [0.82, 0.97, 0.77],
        [0.24, 1.42, 0.645],
        [0.24, 1.42, -0.645],
      ]),
      tile(
        [
          [-1.64, 0.95, -0.76],
          [-1.64, 0.95, 0.76],
          [-1.13, 1.42, 0.64],
          [-1.13, 1.42, -0.64],
        ],
        true,
      ),
    );
    put('chrome', rod([0.835, 0.975, -0.78], [0.835, 0.975, 0.78], 0.01), rod([-1.655, 0.953, -0.77], [-1.655, 0.953, 0.77], 0.01));
    put('dark', rod([0.84, 0.99, -0.55], [0.6, 1.16, -0.1], 0.006), rod([0.84, 0.99, 0.15], [0.6, 1.16, 0.6], 0.006));
    // Innenraum
    put(
      'seat',
      box(0.12, 0.62, 0, 0.55, 0.2, 1.38),
      box(-0.18, 0.92, 0, 0.13, 0.52, 1.38, 0.18),
      box(-0.82, 0.6, 0, 0.5, 0.2, 1.4),
      box(-1.08, 0.9, 0, 0.13, 0.5, 1.4, 0.2),
    );
    put('dark', box(0.72, 0.88, 0, 0.22, 0.17, 1.52), box(0.62, 0.55, 0, 0.1, 0.5, 1.5));
    put(
      'chrome',
      box(0.605, 0.905, -0.36, 0.012, 0.055, 0.36),
      new THREE.TorusGeometry(0.185, 0.009, 6, 24)
        .rotateY(Math.PI / 2)
        .rotateZ(-0.55)
        .translate(0.43, 0.93, -0.36),
    );
    put(
      'dark',
      new THREE.TorusGeometry(0.185, 0.012, 6, 24)
        .rotateY(Math.PI / 2)
        .rotateZ(-0.55)
        .translate(0.433, 0.93, -0.36),
      rod([0.43, 0.93, -0.36], [0.66, 0.8, -0.36], 0.018),
    );
    // Zwei Maenner in Huten
    const man = (z: number, wheel: boolean): Partial<Record<Mat, THREE.BufferGeometry[]>> => {
      const x = 0.04,
        y = 0.7;
      return {
        cloth: [
          new THREE.CapsuleGeometry(0.165, 0.3, 5, 12)
            .scale(0.85, 1, 1.32)
            .rotateZ(0.12)
            .translate(x - 0.02, y + 0.26, z),
          ...[-1, 1].map((s) =>
            wheel
              ? rod([x, y + 0.42, z + s * 0.2], [x + 0.35, y + 0.27, z + s * 0.13], 0.048)
              : rod([x, y + 0.42, z + s * 0.2], [x + 0.2, y + 0.06, z + s * 0.12], 0.05),
          ),
          ...[-1, 1].map((s) => rod([x + 0.02, y + 0.02, z + s * 0.09], [x + 0.46, y - 0.02, z + s * 0.11], 0.075)),
          new THREE.CylinderGeometry(0.098, 0.108, 0.1, 18).translate(x, y + 0.745, z),
          new THREE.CylinderGeometry(0.172, 0.172, 0.012, 22).scale(1.08, 1, 1).translate(x, y + 0.7, z),
          new THREE.TorusGeometry(0.082, 0.036, 6, 14).rotateX(Math.PI / 2).translate(x, y + 0.51, z),
        ],
        skin: [
          new THREE.SphereGeometry(0.098, 16, 12).scale(1, 1.2, 0.88).translate(x + 0.012, y + 0.63, z),
          new THREE.ConeGeometry(0.018, 0.045, 5).rotateZ(-1.2).translate(x + 0.115, y + 0.625, z),
        ],
      };
    };
    if (!twin) for (const [k, g] of Object.entries(man(-0.36, true)) as [Mat, THREE.BufferGeometry[]][]) put(k, ...g);
    const add = (to: THREE.Object3D, B: Partial<Record<Mat, THREE.BufferGeometry[]>>): void => {
      for (const [k, l] of Object.entries(B) as [Mat, THREE.BufferGeometry[]][]) {
        const o = new THREE.Mesh(own(mergeGeometries(l.map(strip))), this.mats[k]);
        o.castShadow = k === 'paint';
        o.receiveShadow = true;
        to.add(o);
        l.forEach((q) => q.dispose());
      }
    };
    add(this.body, this.bag);
    add(this.mate, man(0.36, false));
    this.body.add(this.mate);
    if (twin) add(this.driver, man(-0.36, true));
    this.body.add(this.driver);
    // Glut einer Zigarette am Beifahrerfenster
    const em = new THREE.Mesh(own(new THREE.SphereGeometry(0.011, 6, 5)), this.glow);
    em.position.set(0.19, 1.29, 0.4);
    this.mate.add(em);
    // Vordertuer mit Scheibe, angeschlagen an der A-Saeule; rechts immer beweglich, links nur beim doppelten Modell
    for (const [door, q] of [[this.doorR, 1] as const, ...(twin ? [[this.doorL, -1] as const] : [])]) {
      const Z = q * (W / 2 - 0.03),
        shift = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.translate(-0.72, 0, -Z);
      door.position.set(0.72, 0, Z);
      add(door, {
        paint: [
          ...flank(-0.2, 0.72, q).map(shift),
          shift(rod([0.76, 0.965, q * 0.82], [0.24, 1.41, q * 0.685], 0.016)),
          shift(rod([0.24, 1.41, q * 0.685], [-0.2, 1.41, q * 0.69], 0.016)),
          shift(rod([-0.2, 0.96, q * 0.835], [-0.2, 1.41, q * 0.69], 0.016)),
        ],
        chrome: [
          shift(box(0.26, 0.735, q * (W / 2 + 0.01), 0.88, 0.022, 0.014)),
          shift(box(-0.1, 0.845, q * (W / 2 + 0.022), 0.13, 0.024, 0.026)),
          shift(box(0.5, 1.03, q * (W / 2 + 0.06), 0.03, 0.08, 0.13)),
        ],
        seat: [shift(box(0.26, 0.66, q * (W / 2 - 0.085), 0.8, 0.44, 0.02))],
      });
      const dg = new THREE.Mesh(
        own(
          shift(
            tile(
              [
                [-0.2, 0.965, q * 0.835],
                [0.76, 0.965, q * 0.82],
                [0.24, 1.41, q * 0.685],
                [-0.2, 1.41, q * 0.69],
              ],
              q < 0,
            ),
          ),
        ),
        glass,
      );
      dg.renderOrder = 4;
      door.add(dg);
      this.body.add(door);
    }
    for (const [l, m, o] of [
      [gl, glass, 4],
      [hd, this.head, 0],
      [tl, this.tail, 0],
      [[box(-0.3, 1.405, 0, 0.12, 0.02, 0.08)], this.dome, 0],
    ] as const) {
      const q = new THREE.Mesh(own(mergeGeometries([...l].map(strip))), m);
      q.renderOrder = o;
      this.body.add(q);
    }
    // Kennzeichen: helle Zeichen auf schwarzem Blech
    const pc = canvas(256, 56),
      g = pc.getContext('2d')!;
    g.fillStyle = '#0b0b0c';
    g.fillRect(0, 0, 256, 56);
    g.strokeStyle = '#c9c4b2';
    g.lineWidth = 3;
    g.strokeRect(3, 3, 250, 50);
    g.fillStyle = '#d8d3c0';
    g.font = '600 40px Oswald, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('00–13 МКК', 128, 30, 226);
    const pt = own(new THREE.CanvasTexture(pc));
    pt.colorSpace = THREE.SRGBColorSpace;
    const pm = own(new THREE.MeshStandardMaterial({ map: pt, roughness: 0.6 })),
      pg = own(new THREE.PlaneGeometry(0.52, 0.112));
    patch(pm, S, { snow: 0 });
    for (const [x, y, s] of [
      [2.49, 0.415, 1],
      [-2.445, 0.72, -1],
    ] as const) {
      const o = new THREE.Mesh(pg, pm);
      o.position.set(x, y, 0);
      o.rotation.y = (s * Math.PI) / 2;
      this.body.add(o);
    }
    // Raeder mit Radkappen
    const ty = own(new THREE.CylinderGeometry(CAR.r, CAR.r, 0.18, 26).rotateX(Math.PI / 2)),
      capG = own(
        mergeGeometries(
          [
            new THREE.CylinderGeometry(0.2, 0.225, 0.19, 24).rotateX(Math.PI / 2),
            new THREE.SphereGeometry(0.13, 18, 8, 0, 6.2832, 0, 1.2)
              .rotateX(Math.PI / 2)
              .scale(1, 1, 0.42)
              .translate(0, 0, 0.082),
            ...[0, 1, 2, 3, 4, 5].map((i) =>
              new THREE.BoxGeometry(0.035, 0.012, 0.008).translate(0.17, 0, 0.099).rotateZ((i * Math.PI) / 3),
            ),
          ].map(strip),
        ),
      );
    for (const x of [CAR.axle, -CAR.axle])
      for (const s of [-1, 1]) {
        const spin = new THREE.Group(),
          steer = new THREE.Group(),
          a = new THREE.Mesh(ty, this.mats.tyre),
          b = new THREE.Mesh(capG, this.mats.chrome);
        if (s < 0) b.rotation.y = Math.PI;
        a.castShadow = true;
        spin.add(a, b);
        steer.position.set(x, CAR.r, s * (W / 2 - 0.12));
        steer.add(spin);
        this.root.add(steer);
        this.wheels.push({ spin, steer, front: x > 0 });
      }
    // Lichtflecken und Scheinwerferkegel
    const tx = own(
        radial(64, [
          [0, 'rgba(255,255,255,1)'],
          [0.4, 'rgba(255,255,255,.4)'],
          [1, 'rgba(255,255,255,0)'],
        ]),
      ),
      geo = own(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
    for (const [x, z, sx, sz, c, k] of [
      [-3.1, 0, 2.4, 2.6, 0xff2010, 0.09],
      [6.4, 0.2, 9.5, 4.6, 0xffe2b0, 0.4],
      [0, 0, 5.6, 2.7, 0x000000, 0],
    ] as const) {
      if (!k) continue;
      const m = own(
          new THREE.MeshBasicMaterial({
            map: tx,
            color: c,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            opacity: k,
            polygonOffset: true,
            polygonOffsetFactor: -3,
            polygonOffsetUnits: -3,
          }),
        ),
        o = new THREE.Mesh(geo, m);
      o.position.set(x, 0.035, z);
      o.scale.set(sx, 1, sz);
      o.renderOrder = 3;
      this.root.add(o);
      this.pools.push({ m, k });
    }
    // Weicher Schatten unter dem Wagen: haelt ihn sichtbar auf der Strasse
    const sm = own(
        new THREE.MeshBasicMaterial({
          map: tx,
          color: 0x000000,
          transparent: true,
          depthWrite: false,
          opacity: 0.85,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }),
      ),
      so = new THREE.Mesh(geo, sm);
    so.position.set(-0.05, 0.03, 0);
    so.scale.set(6.2, 1, 3);
    so.renderOrder = 2;
    this.root.add(so);
    const cone = own(new THREE.CylinderGeometry(0.1, 1.5, 9, 20, 1, true).translate(0, -4.5, 0).rotateZ(Math.PI / 2 - 0.05));
    this.beam = own(
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { k: { value: 0 }, uFogD: S.uFogD },
        vertexShader:
          'varying float h; varying vec3 n; varying vec3 v; varying float a; uniform float uFogD; void main(){ h = clamp(position.x / 9.0, 0.0, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); n = mat3(modelMatrix) * vec3(0.0, position.y, position.z); v = cameraPosition - w.xyz; float d = length(v); a = exp(-d * uFogD * 0.6) * smoothstep(0.8, 3.5, d); gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader:
          'varying float h; varying vec3 n; varying vec3 v; varying float a; uniform float k; void main(){ vec3 p = n / max(length(n), 1e-4), q = v / max(length(v), 1e-4); float e = pow(clamp(abs(dot(p, q)), 0.0, 1.0), 2.0), r = 1.0 - h; gl_FragColor = vec4(min(vec3(1.0, 0.9, 0.7) * e * a * k * r * r, vec3(4.0)), 1.0); }',
      }),
    );
    for (const s of [-1, 1]) {
      const o = new THREE.Mesh(cone, this.beam);
      o.position.set(2.36, 0.655, s * 0.66);
      o.renderOrder = 7;
      this.root.add(o);
    }
    this.root.visible = false;
  }
  /** Auspuff und Fahrlage; `puff` stoesst Dampf an der angegebenen Stelle aus. */
  update(
    dt: number,
    t: number,
    car: Pick<Volga, 'active'> & { pose(): ReturnType<Volga['pose']> & { doorL?: number; driver?: boolean } },
    ground: (x: number, z: number) => number,
    puff: (x: number, y: number, z: number, vx: number, vz: number) => void,
  ): void {
    this.root.visible = car.active;
    if (!car.active) return;
    const p: ReturnType<Volga['pose']> & { doorL?: number; driver?: boolean } = car.pose(),
      c = Math.cos(p.h),
      s = Math.sin(p.h),
      yf = ground(p.x + c * CAR.axle, p.z - s * CAR.axle),
      yr = ground(p.x - c * CAR.axle, p.z + s * CAR.axle);
    this.root.position.set(p.x, (yf + yr) / 2, p.z);
    this.root.rotation.set(0, p.h, Math.atan2(yf - yr, CAR.axle * 2), 'YZX');
    // Leerlauf: der ganze Aufbau zittert kaum sichtbar
    const idle = Math.sin(t * 61) * 0.0009;
    this.pitch = damp1(this.pitch, p.a * 0.014 + Math.sin(p.d * 2.1) * 0.003 * Math.min(1, p.v / 3), 5, dt);
    this.roll = damp1(this.roll, -p.steer * p.v * 0.014, 5, dt);
    this.body.rotation.set(this.roll, 0, this.pitch + idle);
    this.body.position.y = idle * 2 + Math.sin(p.d * 3.1) * 0.006 * Math.min(1, p.v / 3) + (p.mate ? 0 : 0.008);
    for (const w of this.wheels) {
      w.spin.rotation.z = -p.d / CAR.r;
      w.steer.rotation.y = w.front ? p.steer : 0;
    }
    this.doorR.rotation.y = -p.door * 1.12;
    this.mate.visible = p.mate;
    this.doorL.rotation.y = (p.doorL ?? 0) * 1.12;
    this.driver.visible = p.driver ?? true;
    const lamp = Math.max(p.door, p.doorL ?? 0);
    this.dome.color.setRGB(2.4 * lamp, 1.9 * lamp, 1.2 * lamp);
    this.glow.color.setRGB(4 * p.ember, 0.9 * p.ember, 0.15 * p.ember);
    this.head.color.setRGB(3.7, 3.2, 2.4);
    const brake = p.a < -0.35 || p.v < 0.05 ? 3 : 1.3;
    this.tail.color.setRGB(brake, brake * 0.09, brake * 0.05);
    this.pools[0].m.opacity = this.pools[0].k * (brake / 3);
    this.beam.uniforms.k.value = 0.1;
    // In der Kaelte steht der Auspuff als weisse Fahne hinter dem Wagen
    this.smoke -= dt;
    if (this.smoke <= 0) {
      this.smoke = p.v > 1 ? 0.16 : 0.2;
      const f = -2.56,
        l = 0.5;
      puff(
        p.x + f * c + l * s,
        (yf + yr) / 2 + 0.26,
        p.z - f * s + l * c,
        -c * 0.5 + Math.sin(t * 3) * 0.12,
        s * 0.5 + Math.cos(t * 2.3) * 0.12,
      );
    }
  }
  private smoke = 0;
  dispose(): void {
    this.root.removeFromParent();
    this.res.forEach((r) => r.dispose());
  }
}
const damp1 = (a: number, b: number, k: number, dt: number): number => a + (b - a) * (1 - Math.exp(-k * dt));
