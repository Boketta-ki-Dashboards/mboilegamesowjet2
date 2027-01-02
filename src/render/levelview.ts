import { FALL, TOPPLE, type Piece } from '../world/topple';
import { Rest } from './rest';
import { VAULT } from '../gameplay/vault';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Assets } from './assets';
import type { BuiltLevel } from '../levels/types';
import type { GameSession } from '../gameplay/session';
import type { DoorDef, LampDef, LockerDef, PortalDef, SearchPart, SignDef } from '../world/builder';
import type { Quality } from './quality';
import { MATS, type Mat } from '../world/materials';
import { bannerTexture, buildSigns, georgian, flagTexture, maskTexture, photoTexture, radial, windowAtlas } from './atlas';
import { SAFE } from './glsl';
import { makeShared, Materials, patch, type Shared } from './material';
import { LIVE } from './characters';
import { makeSky } from './sky';
import { Precipitation, roofMask } from './weather';
import { drawPoster } from '../posters/art';
import { POSTERS } from '../posters/registry';
import { posterId } from '../gameplay/progress';
import { clamp, damp } from '../engine/math';
import { thin } from './lod';
import { Sight } from './visibility';

/**
 * Ebenen: 0 zeichnet das Hauptbild, 1 der Mondschatten, 2 der Schatten der Taschenlampe. Fuer die Schatten gibt es eigene, je
 * Viertel zusammengefasste Koerper ohne Farben. Das sind eine Handvoll Zeichenaufrufe statt mehrerer Hundert.
 */
export const LAYER = { moon: 1, lamp: 2 } as const;
const WARDROBE = [
  [0.62, 0.42, 0.28],
  [0.5, 0.33, 0.22],
  [0.72, 0.52, 0.34],
];
const MOON = 1 << LAYER.moon,
  LAMP = 1 << LAYER.lamp;
/** Meldet Schattenwerfer, die nicht in den Sammelkoerpern stecken, bei den Schattenkameras an. `moon`: trifft ihn Mondlicht? */
export function castLayers(root: THREE.Object3D, moon: (o: THREE.Mesh) => boolean): void {
  root.traverse((o) => {
    if (o.castShadow && !(o as THREE.Light).isLight && o.layers.mask === 1) o.layers.mask = 1 | LAMP | (moon(o as THREE.Mesh) ? MOON : 0);
  });
}
interface PoolLight {
  l: THREE.PointLight;
  k: number;
  v: number;
}
/** Besteht das Netz nur aus kleinen Teilen? Gemessen an der mittleren Flaeche seiner Dreiecke */
function small(P: number[], I: number[]): boolean {
  let a = 0;
  for (let i = 0; i < I.length; i += 3) {
    const [p, q, r] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3],
      [ux, uy, uz] = [P[q] - P[p], P[q + 1] - P[p + 1], P[q + 2] - P[p + 2]],
      [vx, vy, vz] = [P[r] - P[p], P[r + 1] - P[p + 1], P[r + 2] - P[p + 2]];
    a += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
  }
  return a / (I.length / 3) < 0.012;
}
const BALL = new THREE.Sphere(),
  COL = new THREE.Color();
const M4 = new THREE.Matrix4(),
  V = new THREE.Vector3(),
  Q = new THREE.Quaternion(),
  S1 = new THREE.Vector3(1, 1, 1);

/** Sichtbare Umsetzung eines gebauten Levels. Haelt keine Spiellogik, liest nur die Session. */
const PV = new THREE.Vector3(),
  QA = new THREE.Quaternion(),
  QB = new THREE.Quaternion(),
  EU = new THREE.Euler();
/**
 * Lage eines Hindernisstuecks. `T`: Sekunden seit dem Umstossen, `gone` 0..1: geraeumt, `j`: Beben.
 * Starre Koerper drehen sich um ihre Vorderkante, lose fliegen in einem Bogen; beide federn einmal nach.
 */
function settle(h: THREE.Object3D, p: Piece, T: number, gone: number, j: number): void {
  const t = Math.max(0, T - (p.at ?? 0)),
    u = Math.min(1, t / FALL),
    // Beschleunigt wie im freien Fall, mit einem kleinen Nachfedern
    a = u * u * (1 - Math.max(0, Math.sin(Math.min(1, Math.max(0, t - FALL) / 0.26) * Math.PI)) * 0.045);
  if (p.tip !== undefined && gone <= 0) {
    const w = a * (Math.PI / 2);
    // Drehpunkt (0, 0, tip)
    h.position.set(0, Math.sin(w) * p.tip, p.tip - Math.cos(w) * p.tip);
    h.rotation.set(w + j, 0, j * 0.4);
    return;
  }
  const [r0, e0] = p.rest,
    [r1, e1] = p.fall;
  h.position.set(r0[0] + (r1[0] - r0[0]) * u, r0[1] + (r1[1] - r0[1]) * a + Math.sin(u * Math.PI) * 0.06, r0[2] + (r1[2] - r0[2]) * u);
  QA.setFromEuler(EU.set(e0[0], e0[1], e0[2]));
  QB.setFromEuler(EU.set(e1[0], e1[1], e1[2]));
  h.quaternion.copy(QA.slerp(QB, a));
  if (p.tip !== undefined) {
    h.position.set(0, p.tip, p.tip);
    h.rotation.set(Math.PI / 2, 0, 0);
  }
  if (j) h.rotation.z += j;
  if (gone > 0) {
    // Zerschlagen: an den Rand verstreut. Gewuchtet: schief zurueck an die Wand
    const [g, e] = p.gone ?? [
        [r0[0] + 0.02, r0[1], r0[2] + 0.015],
        [e0[0] + 0.015, e0[1] + 0.05, e0[2] - 0.025],
      ],
      k = gone * gone * (3 - 2 * gone);
    h.position.lerp(PV.set(g[0], g[1], g[2]), k);
    h.quaternion.slerp(QB.setFromEuler(EU.set(e[0], e[1], e[2])), k);
  }
}
export class LevelView {
  readonly root = new THREE.Group();
  readonly shared: Shared = makeShared();
  mats!: Materials;
  private zones = new Map<number, THREE.Group>();
  /** Unbewegliches der Aussenwelt samt Huellkugel: wird gegen den wirklich sichtbaren Ausschnitt geprueft */ private still: {
    o: THREE.Object3D;
    s: THREE.Sphere;
  }[] = [];
  /** Tuerblaetter gehoeren zu beiden Seiten der Wand */ private leaves = new THREE.Group();
  /** Geschlossene Tueren, Schraenke, Schubladen: gemeinsame Netze */ private readonly rest = new Rest((o) => this.own(o));
  /** Haustueren in Ruhe: nur zu sehen, solange man hinaussieht */ private readonly fronts = new THREE.Group();
  private readonly cell = (x: number, z: number): string => Math.floor(x / 48) + '/' + Math.floor(z / 48);
  sight!: Sight;
  private sky!: THREE.Mesh;
  private rain!: Precipitation;
  private pool: PoolLight[] = [];
  private halo!: THREE.InstancedMesh;
  private cones!: THREE.InstancedMesh;
  private coneDefs: LampDef[] = [];
  private streak: THREE.InstancedMesh | null = null;
  private doors: { d: DoorDef; leaves: THREE.Object3D[]; root: THREE.Object3D | null; a: number; zones: number[]; rest: number }[] = [];
  private topples: { i: number; rest: number; way: number; g: THREE.Group; P: { g: THREE.Group; p: Piece }[] }[] = [];
  private lockers: { d: LockerDef; door: THREE.Object3D[]; g: THREE.Group; a: number; rest: number }[] = [];
  private posters = new Map<string, THREE.Mesh>();
  private batteries: THREE.Object3D[] = [];
  private waves: THREE.IUniform[] = [];
  private swings: THREE.Object3D[] = [];
  private geos = new Map<string, THREE.BufferGeometry>();
  private winV: Float32Array = new Float32Array(0);
  private winC: Float32Array[] = [];
  private hemi!: THREE.HemisphereLight;
  moon!: THREE.DirectionalLight;
  private prints!: THREE.InstancedMesh;
  private printN = 0;
  private disposables: { dispose(): void }[] = [];
  private lampV: number[] = [];
  private lampZone = -1;
  private beacon: boolean[] = [];
  private coneI: number[] = [];
  private coneIn = false;
  private pickT = 0;
  private pickZ = -1;
  private want: number[] = [];
  private used = new Set<number>();
  private moonAt = new THREE.Vector3(1e9, 0, 0);
  stats = { tris: 0, batches: 0 };
  readonly lightInfo: { x: number; y: number; z: number; v: number; c: THREE.Color }[] = [];
  constructor(
    readonly L: BuiltLevel,
    readonly q: Quality,
    private A: Assets,
    private renderer: THREE.WebGLRenderer,
  ) {}
  private own<T extends { dispose(): void }>(o: T): T {
    this.disposables.push(o);
    return o;
  }
  private zone(z: number): THREE.Group {
    let g = this.zones.get(z);
    if (!g) {
      g = new THREE.Group();
      this.zones.set(z, g);
      this.root.add(g);
    }
    return g;
  }

  async build(): Promise<void> {
    const { b, def } = this.L,
      e = def.env,
      S = this.shared;
    S.uSnow.value = e.snowCover;
    S.uWet.value = e.wet;
    S.uFogC.value.setRGB(...e.fog);
    S.uFogD.value = e.fogDensity;
    S.uHide.value = 0;
    this.mats = new Materials(S, this.A, e, this.q.detail);
    this.mats.atlas = { lit: windowAtlas(true, this.q.tex < 0.7 ? 512 : 1024), dark: windowAtlas(false, 512) };
    const need = new Set<string>([
      'mgreen',
      'mgreen@',
      'mpaint',
      'mpaint@',
      'wood',
      'wood@',
      'flat',
      'flat@',
      'enamel',
      'enamel@',
      'glass@',
      'metal',
      'metal@',
      'rust',
      'rust@',
      'woodG',
      'woodG@',
      'bronze',
      'chrome@',
      'gold@',
      'glow@',
      ...(b.homes.length ? ['woodD@', 'cloth@', 'leather@', 'winDark@', 'tileW@'] : []),
    ]);
    b.batches.forEach((q) => need.add(q.mat + (q.zone ? '@' : '')));
    b.topples.forEach((q) => TOPPLE[q.kind].pieces.forEach((p) => p.parts.forEach(([m]) => need.add(m + (q.zone ? '@' : '')))));
    const props = new Map<string, typeof b.props>();
    for (const p of b.props) {
      const k = p.name + '|' + p.zone + '|' + (p.tint?.join() ?? '');
      const a = props.get(k);
      if (a) a.push(p);
      else props.set(k, [p]);
    }
    const names = new Set(b.props.map((p) => p.name));
    const models = new Map<string, THREE.Group>();
    const g = this.ground();
    await Promise.all([
      this.mats.load(need),
      g,
      ...[...names].map(async (n) => {
        models.set(n, await this.A.model(n.startsWith('statue:') ? 'models/statues/' + n.slice(7) : 'models/props/' + n));
      }),
    ]);
    this.root.add(await g);
    for (const q of b.batches.values()) {
      const geo = this.own(new THREE.BufferGeometry());
      this.geos.set(q.key, geo);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(q.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(q.nor, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(q.uv, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(q.col, 3));
      geo.setIndex(q.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(q.idx, 1) : new THREE.Uint16BufferAttribute(q.idx, 1));
      const m = new THREE.Mesh(geo, this.mats.get(q.mat, q.zone > 0)),
        glow = MATS[q.mat] as { kind?: string };
      // Schatten werfen die Sammelkoerper aus buildCasters()
      m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      if (glow.kind === 'glass') m.renderOrder = 3;
      if (glow.kind === 'far') m.receiveShadow = false;
      this.zone(q.zone).add(m);
      if (!q.zone) this.keep(m);
      else if (small(q.pos, q.idx)) this.fine(q.zone, m);
      this.stats.tris += q.idx.length / 3;
      this.stats.batches++;
    }
    this.buildCasters();
    // Ausgangsfarben der beleuchteten Fenster merken
    this.winV = new Float32Array(b.windows.length).fill(1);
    this.winC = b.windows.map(
      (w) => new Float32Array((this.geos.get(w.k)!.getAttribute('color') as THREE.BufferAttribute).array.slice(w.v * 3, w.v * 3 + 12)),
    );
    for (const list of props.values()) this.instances(models.get(list[0].name)!, list);
    await georgian(b.signs.map((q) => q.text));
    this.signs(b.signs);
    this.buildDoors();
    this.buildLockers();
    this.buildTopples();
    this.buildVaults();
    this.buildVeils();
    this.buildSearches();
    this.root.add(this.fronts);
    for (const m of this.rest.seal()) {
      if (m.castShadow) continue;
      if (m.parent === this.fronts || m.parent === this.zone(0)) this.keep(m);
      else {
        const g = m.geometry,
          z = [...this.zones].find(([, o]) => o === m.parent)?.[0];
        if (z && small(g.attributes.position.array as unknown as number[], g.index!.array as unknown as number[])) this.fine(z, m);
      }
    }
    this.buildPosters();
    this.buildBatteries();
    this.buildAnimated();
    this.buildLamps();
    this.buildPrints();
    this.sky = makeSky(e);
    this.own(this.sky.geometry);
    this.own(this.sky.material as THREE.Material);
    this.root.add(this.sky);
    const rm = roofMask(b);
    this.own(rm.tex);
    if (e.snowCover > 0) {
      const dry = roofMask(b, 512, 4.2);
      this.own(dry.tex);
      this.shared.tDry.value = dry.tex;
      this.shared.uDryK.value = 1 / (2 * dry.half);
    }
    this.rain = new Precipitation(e, this.q.particles, rm);
    this.root.add(this.rain.obj);
    this.hemi = new THREE.HemisphereLight(new THREE.Color(...e.hemiSky), new THREE.Color(...e.hemiGround), e.hemi);
    this.root.add(this.hemi);
    this.moon = new THREE.DirectionalLight(new THREE.Color(...e.moon), e.moonInt);
    this.root.add(this.moon, this.moon.target);
    if (this.q.moonShadow) {
      this.moon.castShadow = true;
      const s = this.moon.shadow;
      s.mapSize.setScalar(this.q.moonShadow);
      s.camera.left = s.camera.bottom = -34;
      s.camera.right = s.camera.top = 34;
      s.camera.near = 1;
      s.camera.far = 160;
      s.bias = -0.0006;
      s.normalBias = 0.05;
      s.autoUpdate = false;
    }
    const pm = new THREE.PMREMGenerator(this.renderer),
      sc = new THREE.Scene(),
      sk = makeSky(e);
    sc.add(sk);
    this.env = this.own(pm.fromScene(sc, 0.03)).texture;
    pm.dispose();
    sk.geometry.dispose();
    (sk.material as THREE.Material).dispose();
    this.root.add(this.leaves);
    this.root.updateMatrixWorld(true);
    castLayers(this.root, (o) => this.moonlit(o));
    this.moon.shadow.camera.layers.set(LAYER.moon);
    this.sight = new Sight(b, (i) => this.shut(i));
    this.root.updateMatrixWorld(true);
  }
  /** Faellt Mondlicht darauf? Nicht in Innenraeumen, und handgrosse Dinge sind feiner als die Schattenkarte. */
  moonlit(o: THREE.Mesh): boolean {
    const I = o as unknown as THREE.InstancedMesh;
    // Gruppen tragen die Angabe manchmal mit, werfen aber selbst nichts
    if (!o.isMesh || (o as unknown as THREE.SkinnedMesh).isSkinnedMesh) return true;
    if (I.isInstancedMesh) I.computeBoundingSphere();
    else if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    BALL.copy((I.isInstancedMesh ? I.boundingSphere : o.geometry.boundingSphere)!).applyMatrix4(o.matrixWorld);
    if (BALL.radius < 0.3) return false;
    const { x, y, z } = BALL.center;
    // Haustueren liegen auf der Grenze: zu ihnen gehoert auch die Seite davor
    for (const r of [0, 0.7])
      for (let a = 0; a < (r ? 4 : 1); a++)
        if (!this.L.b.col.ground(x + Math.sin(a * 1.571) * r, z + Math.cos(a * 1.571) * r, y).zone) return true;
    return false;
  }
  /** Huellkugel merken und die Pruefung selbst uebernehmen. */
  /** Kleinkram je Raum: Griffe, Geschirr, Leisten. In einem fremden Raum erst aus der Naehe zu erkennen */ private readonly tiny = new Map<
    number,
    THREE.Object3D[]
  >();
  private fine(zone: number, o: THREE.Object3D): void {
    const l = this.tiny.get(zone);
    if (l) l.push(o);
    else this.tiny.set(zone, [o]);
  }
  /** Dunkle Scheiben vor offenen Fenstern, solange man weit weg ist */ private readonly veils = new Map<PortalDef, THREE.Mesh>();
  private buildVeils(): void {
    const mat = this.own(new THREE.MeshStandardMaterial({ color: 0x0d0a09, roughness: 1 }));
    patch(mat, this.shared, { snow: 0 });
    for (const p of this.L.b.portals) {
      if (!Sight.pane(p)) continue;
      const m = new THREE.Mesh(this.own(new THREE.PlaneGeometry(p.w + 0.1, p.h + 0.1)), mat);
      m.position.set(p.x - Math.sin(p.yaw) * 0.12, p.y, p.z - Math.cos(p.yaw) * 0.12);
      m.rotation.y = p.yaw;
      m.visible = false;
      this.root.add(m);
      this.veils.set(p, m);
    }
  }
  private keep(m: THREE.Mesh): void {
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    m.frustumCulled = false;
    this.still.push({ o: m, s: m.geometry.boundingSphere! });
  }
  /**
   * Schattenkoerper: alle undurchsichtigen Flaechen einer Gegend in einem Netz aus Punkten und Dreiecken. Nur in den Ebenen der
   * Schattenkameras, im Hauptbild unsichtbar. Dreiecke unter vier Zentimetern sind feiner als ein Bildpunkt der Schattenkarte.
   */
  private buildCasters(): void {
    const S = 20,
      cells = new Map<string, { pos: number[]; idx: number[]; zone: number; id: number }>(),
      mat = this.own(new THREE.MeshBasicMaterial());
    for (const q of this.L.b.batches.values()) {
      if ((MATS[q.mat] as { kind?: string }).kind) continue;
      const P = q.pos,
        n = P.length / 3,
        at = new Int32Array(n).fill(-1),
        to = new Int32Array(n);
      for (let i = 0; i < q.idx.length; i += 3) {
        const [a, b, c] = [q.idx[i] * 3, q.idx[i + 1] * 3, q.idx[i + 2] * 3],
          e = Math.max(
            Math.abs(P[a] - P[b]) + Math.abs(P[a + 1] - P[b + 1]) + Math.abs(P[a + 2] - P[b + 2]),
            Math.abs(P[a] - P[c]) + Math.abs(P[a + 1] - P[c + 1]) + Math.abs(P[a + 2] - P[c + 2]),
          );
        if (e < 0.04) continue;
        const k = q.zone
          ? 'i' + q.zone
          : Math.floor((P[a] + P[b] + P[c]) / 3 / S) + '|' + Math.floor((P[a + 2] + P[b + 2] + P[c + 2]) / 3 / S);
        let cell = cells.get(k);
        if (!cell) cells.set(k, (cell = { pos: [], idx: [], zone: q.zone, id: cells.size }));
        for (const v of [q.idx[i], q.idx[i + 1], q.idx[i + 2]]) {
          if (at[v] !== cell.id) {
            at[v] = cell.id;
            to[v] = cell.pos.length / 3;
            cell.pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]);
          }
          cell.idx.push(to[v]);
        }
      }
    }
    for (const c of cells.values()) {
      const g = this.own(new THREE.BufferGeometry());
      g.setAttribute('position', new THREE.Float32BufferAttribute(c.pos, 3));
      g.setIndex(c.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(c.idx, 1) : new THREE.Uint16BufferAttribute(c.idx, 1));
      const m = new THREE.Mesh(g, mat);
      m.name = 'schatten';
      m.castShadow = true;
      m.matrixAutoUpdate = false;
      m.layers.mask = c.zone ? LAMP : LAMP | MOON;
      this.zone(c.zone).add(m);
    }
  }
  /** Tuer ganz zu und blickdicht? */
  private shut(i: number): boolean {
    const d = this.doors[i];
    return !!d?.d && d.d.style !== 'glass' && d.d.style !== 'grate' && d.a < 0.015;
  }
  env!: THREE.Texture;
  // ---------------------------------------------------------------- Boden
  private async ground(): Promise<THREE.Object3D> {
    const { b, def } = this.L,
      e = def.env,
      H = b.hgrid,
      n = H.n,
      pos = new Float32Array(n * n * 3),
      uv = new Float32Array(n * n * 2),
      C = 32,
      tiles = new Map<number, number[]>(),
      idx: number[] = [];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const o = j * n + i;
        pos[o * 3] = H.x0 + i * H.cell;
        pos[o * 3 + 1] = H.data[o];
        pos[o * 3 + 2] = H.x0 + j * H.cell;
        uv[o * 2] = pos[o * 3] / 3.4;
        uv[o * 2 + 1] = pos[o * 3 + 2] / 3.4;
        if (i < n - 1 && j < n - 1) {
          const k = Math.floor(j / C) * 64 + Math.floor(i / C),
            q = [o, o + n, o + n + 1, o, o + n + 1, o + 1];
          idx.push(...q);
          const t = tiles.get(k);
          if (t) t.push(...q);
          else tiles.set(k, q);
        }
      }
    const g = this.own(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mk = b.mask,
      mt = this.own(new THREE.DataTexture(mk.data, mk.n, mk.n, THREE.RGBAFormat));
    mt.magFilter = mt.minFilter = THREE.LinearFilter;
    mt.needsUpdate = true;
    const T = (t: string): Promise<THREE.Texture> => this.A.texture(t + '_diff', true);
    const [gd, gn, rd, pd, td] = await Promise.all([
      T(e.groundTex),
      this.A.texture(e.groundTex + '_nor', false),
      T(e.roadTex),
      T(e.paveTex),
      T(e.pathTex),
    ]);
    const m = this.own(new THREE.MeshStandardMaterial({ map: gd, normalMap: this.q.detail ? gn : null, roughness: 0.95 }));
    m.normalScale.setScalar(1.1);
    patch(m, this.shared, { snow: 0 });
    const base = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      base.call(m, sh, r);
      Object.assign(sh.uniforms, {
        tMask: { value: mt },
        tRoad: { value: rd },
        tPave: { value: pd },
        tPath: { value: td },
        uM: { value: new THREE.Vector2(mk.x0, 1 / (mk.n * mk.cell)) },
        ...(b.holes.length ? { uHole: { value: b.holes.map((q) => new THREE.Vector4(q.x0, q.x1, q.z0, q.z1)) } } : {}),
        uGT: { value: new THREE.Color(...((e.snowCover > 0.5 ? [0.9, 0.94, 1] : [0.62, 0.62, 0.6]) as [number, number, number])) },
      });
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform sampler2D tMask, tRoad, tPave, tPath; uniform vec2 uM; uniform vec3 uGT; vec3 gMask; float gPud;' +
            // Verworfene Bildpunkte bremsen die ganze Flaeche; ohne Unterfuehrung wird nichts ausgestanzt
            (b.holes.length ? ` uniform vec4 uHole[${b.holes.length}];` : ''),
        )
        .replace(
          '#include <map_fragment>',
          `${b.holes.length ? `for (int hi = 0; hi < ${b.holes.length}; hi++) { vec4 q = uHole[hi]; if (vWp.x > q.x && vWp.x < q.y && vWp.z > q.z && vWp.z < q.w) discard; }` : ''} gMask = texture2D(tMask, (vWp.xz - uM.x) * uM.y).rgb; vec3 g0 = texture2D(map, vMapUv).rgb * mix(0.86, 1.06, vn(vWp.xz * 0.13)); vec3 g1 = texture2D(map, vMapUv * 0.31).rgb; vec3 gc = mix(g0, g1, 0.35) * uGT; float nz = vn(vWp.xz * 1.7) * 0.6 + vn(vWp.xz * 5.1) * 0.4; vec3 c1 = texture2D(tPath, vWp.xz / 3.1).rgb; float w1 = smoothstep(0.25, 0.75, gMask.g + (nz - 0.5) * 0.5); gc = mix(gc, c1 * ${e.snowCover > 0.5 ? 'vec3(0.62, 0.66, 0.72)' : 'vec3(0.85)'}, w1); float w2 = smoothstep(0.3, 0.7, gMask.b + (nz - 0.5) * 0.25); vec3 c2 = texture2D(tPave, vWp.xz / 2.6).rgb * 0.82; float sn = uSnow * smoothstep(0.42, 0.72, nz + 0.12); gc = mix(gc, mix(c2, gc * 0.96, sn * 0.82), w2); float w3 = smoothstep(0.25, 0.75, gMask.r + (nz - 0.5) * 0.45); vec3 c3 = texture2D(tRoad, vWp.xz / 4.6).rgb * ${e.snowCover > 0.5 ? '0.86' : '0.9'}; gc = mix(gc, c3, w3); float hard = max(w2, w3); gPud = uWet * hard * smoothstep(0.52, 0.72, vn(vWp.xz * 0.55 + 3.7) * 0.75 + nz * 0.25); gc *= 1.0 - uWet * (0.34 * hard + 0.18) - gPud * 0.28; diffuseColor.rgb = gc;`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          'float roughnessFactor = roughness; roughnessFactor = mix(roughnessFactor, 0.42, uWet * max(gMask.r, gMask.b)); roughnessFactor = mix(roughnessFactor, 0.07, gPud);',
        )
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\n normal = normalize(mix(normal, nonPerturbedNormal, clamp(max(gMask.r, gMask.b) * 0.55 + gPud, 0.0, 1.0)));',
        );
    };
    m.customProgramCacheKey = () => 'terrain' + e.snowCover + this.q.detail + 'h' + b.holes.length;
    if (!this.q.detail) {
      const f = m.onBeforeCompile;
      m.onBeforeCompile = (sh, r) => {
        f.call(m, sh, r);
        sh.fragmentShader = sh.fragmentShader.replace(
          'normal = normalize(mix(normal, nonPerturbedNormal, clamp(max(gMask.r, gMask.b) * 0.55 + gPud, 0.0, 1.0)));',
          '',
        );
      };
    }
    // Kacheln von 30 Metern: gleiche Eckpunkte, eigene Dreiecksliste. Sonst wuerde immer das ganze Gelaende gezeichnet.
    const all = new THREE.Group();
    for (const t of tiles.values()) {
      const q = this.own(new THREE.BufferGeometry()),
        box = new THREE.Box3();
      for (const k of ['position', 'normal', 'uv']) q.setAttribute(k, g.getAttribute(k));
      q.setIndex(new THREE.Uint32BufferAttribute(t, 1));
      for (const v of t) box.expandByPoint(V.set(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]));
      q.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      const o = new THREE.Mesh(q, m);
      o.receiveShadow = true;
      o.matrixAutoUpdate = false;
      all.add(o);
      this.keep(o);
    }
    this.land = all;
    return all;
  }
  private land!: THREE.Object3D;
  // ---------------------------------------------------------------- Objekte
  private instances(src: THREE.Group, all: { m: number[]; zone: number; tint?: [number, number, number]; bronze?: boolean }[]): void {
    // Nach Gegend getrennt, sonst reicht die Huelle ueber die ganze Karte, und alle Exemplare werden immer gezeichnet
    const cells = new Map<string, typeof all>();
    for (const p of all) {
      const k = Math.floor(p.m[12] / (p.zone ? 9 : 45)) + '|' + Math.floor(p.m[14] / (p.zone ? 9 : 45)),
        c = cells.get(k);
      if (c) c.push(p);
      else cells.set(k, [p]);
    }
    const mats = new Map<THREE.Material, THREE.Material>();
    for (const c of cells.values()) this.instanced(src, c, mats);
  }
  private instanced(
    src: THREE.Group,
    list: { m: number[]; zone: number; tint?: [number, number, number]; bronze?: boolean }[],
    mats: Map<THREE.Material, THREE.Material>,
  ): void {
    const z = list[0].zone;
    src.updateMatrixWorld(true);
    src.traverse((o) => {
      const s = o as THREE.Mesh;
      if (!s.isMesh) return;
      let mat: THREE.Material;
      if (list[0].bronze) mat = this.mats.get('bronze', false);
      else if (mats.has(s.material as THREE.Material)) mat = mats.get(s.material as THREE.Material)!;
      else {
        const sm = (s.material as THREE.MeshStandardMaterial).clone();
        this.own(sm);
        if (list[0].tint) sm.color.setRGB(...list[0].tint);
        sm.vertexColors = false;
        const ph = sm as unknown as THREE.MeshPhysicalMaterial;
        if (ph.transmission > 0) {
          // Lichtbrechendes Glas wuerde die gesamte Szene ein zweites Mal zeichnen lassen; schlichtes Glas reicht hier
          ph.transmission = 0;
          ph.transparent = true;
          ph.opacity = 0.25;
          ph.depthWrite = false;
        }
        if (this.q.detail < 1) sm.normalMap = null;
        if (this.q.detail < 2) {
          sm.roughnessMap = null;
          sm.metalnessMap = null;
          sm.aoMap = null;
          sm.metalness = Math.min(sm.metalness, 0.4);
        }
        patch(sm, this.shared, { snow: 0.9, indoor: z > 0 });
        mats.set(s.material as THREE.Material, sm);
        mat = sm;
      }
      let geo = s.geometry;
      if (list[0].bronze) {
        geo = thin(geo, 0.5, 0.0012).clone();
        this.own(geo);
        const c = geo.getAttribute('color');
        const a = new Float32Array(geo.getAttribute('position').count * 3);
        for (let i = 0; i < a.length / 3; i++) {
          const v = c ? c.getX(i) : 1;
          // Blankes Braun auf den Hoehen, Gruenspan in den Falten und Laufspuren unter den Kanten
          const y = geo.getAttribute('position').getY(i),
            x = geo.getAttribute('position').getX(i),
            run = 0.5 + 0.5 * Math.sin(x * 46 + Math.sin(y * 9) * 1.7),
            k = clamp((v - 0.5) * 2.1 - run * 0.22, 0, 1),
            // Die Metalltextur ist dunkel; der Faktor hebt die Bronze auf ein nachts lesbares Mass
            e = (0.3 + 0.7 * v) * 2.3;
          a[i * 3] = (0.2 + 0.52 * k) * e;
          a[i * 3 + 1] = (0.33 + 0.21 * k) * e;
          a[i * 3 + 2] = (0.27 + 0.06 * k) * e;
        }
        geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
      }
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((p, i) => {
        M4.fromArray(p.m).multiply(s.matrixWorld);
        im.setMatrixAt(i, M4);
      });
      im.castShadow = im.receiveShadow = true;
      im.computeBoundingSphere();
      this.zone(z).add(im);
      if (z) {
        if (!geo.boundingSphere) geo.computeBoundingSphere();
        if (geo.boundingSphere!.radius * im.matrixWorld.getMaxScaleOnAxis() * M4.getMaxScaleOnAxis() < 0.45) this.fine(z, im);
      }
      this.stats.tris += ((geo.index?.count ?? 0) / 3) * list.length;
      this.disposables.push({ dispose: () => im.dispose() });
    });
  }
  private signs(list: SignDef[]): void {
    for (const p of buildSigns(list, this.renderer.capabilities.maxTextureSize, this.q.tex)) {
      this.own(p.tex);
      const byZone = new Map<number, typeof p.items>();
      for (const i of p.items) {
        const a = byZone.get(i.d.zone);
        if (a) a.push(i);
        else byZone.set(i.d.zone, [i]);
      }
      for (const [z, items] of byZone) {
        const pos: number[] = [],
          nor: number[] = [],
          uv: number[] = [],
          idx: number[] = [];
        for (const { d, uv: u } of items) {
          const n = pos.length / 3;
          M4.fromArray(d.m);
          for (const [a, c, s, t] of [
            [-1, -1, u[0], u[1]],
            [1, -1, u[2], u[1]],
            [1, 1, u[2], u[3]],
            [-1, 1, u[0], u[3]],
          ]) {
            V.set((a * d.w) / 2, (c * d.h) / 2, 0.006).applyMatrix4(M4);
            pos.push(V.x, V.y, V.z);
            uv.push(s, t);
            nor.push(d.m[8], 0, d.m[10]);
          }
          idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
        }
        const g = this.own(new THREE.BufferGeometry());
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.setIndex(idx);
        const m = p.emissive
          ? new THREE.MeshBasicMaterial({ map: p.tex, alphaTest: 0.35 })
          : new THREE.MeshStandardMaterial({
              map: p.tex,
              roughness: 0.85,
              alphaTest: p.opaque || p.soft ? 0 : 0.4,
              transparent: p.soft,
              depthWrite: !p.soft,
            });
        if (p.emissive) (m as THREE.MeshBasicMaterial).color.setScalar(1.5);
        else {
          const sm = m as THREE.MeshStandardMaterial;
          sm.emissiveMap = p.tex;
          sm.emissive.setScalar(p.soft ? 0 : z > 0 ? 0.055 : 0.02);
        }
        this.own(m);
        patch(m, this.shared, { snow: 0, indoor: z > 0, fogK: p.emissive ? 0.5 : 1 });
        const o = new THREE.Mesh(g, m);
        o.receiveShadow = !p.emissive;
        o.matrixAutoUpdate = false;
        this.zone(z).add(o);
      }
    }
  }
  /** Fasst die festen Teile einer Gruppe je Material zu einem Netz zusammen; bewegliche Untergruppen bleiben. */
  private fuse(g: THREE.Object3D): void {
    const by = new Map<THREE.Material, THREE.Mesh[]>();
    for (const o of g.children as THREE.Mesh[]) {
      if (!o.isMesh || o.children.length) continue;
      const l = by.get(o.material as THREE.Material);
      if (l) l.push(o);
      else by.set(o.material as THREE.Material, [o]);
    }
    for (const [mat, l] of by) {
      if (l.length < 2) continue;
      const parts = l.map((o) => {
          o.updateMatrix();
          return o.geometry.clone().applyMatrix4(o.matrix);
        }),
        m = new THREE.Mesh(this.own(mergeGeometries(parts)), mat);
      parts.forEach((q) => q.dispose());
      m.castShadow = m.receiveShadow = true;
      g.remove(...l);
      g.add(m);
    }
  }
  private bx(
    w: number,
    h: number,
    d: number,
    m: THREE.Material,
    c: [number, number, number],
    x: number,
    y: number,
    z: number,
    uv = 1.4,
  ): THREE.Mesh {
    const g = this.own(new THREE.BoxGeometry(w, h, d)),
      n = g.attributes.position.count,
      a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set(c, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    const u = g.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) * Math.max(w, d)) / uv, (u.getY(i) * h) / uv);
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    return o;
  }
  private buildDoors(): void {
    for (const d of this.L.b.doors) {
      const leaves: THREE.Object3D[] = [];
      if (d.locked === 'gate') {
        // Sichtbar macht sie die Aufgabe selbst (missionview.ts)
        this.doors.push({ d: null as unknown as DoorDef, leaves: [], root: null, a: 0, zones: [], rest: -1 });
        continue;
      }
      const n = d.double ? 2 : 1,
        w = d.w / n,
        G = (k: Mat): THREE.Material => this.mats.get(k, true);
      const root = new THREE.Group();
      root.position.set(d.x, d.y, d.z);
      root.rotation.y = d.yaw;
      for (let i = 0; i < n; i++) {
        const hinge = new THREE.Group(),
          s = i === 0 ? 1 : -1;
        hinge.position.set(-s * (d.w / 2), 0, 0);
        const cx = (s * w) / 2;
        if (d.style === 'grate') {
          for (const y of [0.06, d.h * 0.5, d.h - 0.05]) hinge.add(this.bx(w - 0.02, 0.07, 0.05, G('mpaint'), [0.3, 0.32, 0.34], cx, y, 0));
          for (let k = 0; k <= Math.round(w / 0.16); k++)
            hinge.add(
              this.bx(
                0.028,
                d.h - 0.05,
                0.028,
                G('flat'),
                [0.1, 0.1, 0.11],
                s * (0.02 + (k * (w - 0.04)) / Math.round(w / 0.16)),
                d.h / 2,
                0,
              ),
            );
        } else if (d.style === 'glass') {
          for (const [bw, bh, x, y] of [
            [w, 0.14, cx, 0.07],
            [w, 0.1, cx, d.h - 0.05],
            [0.09, d.h, s * 0.045, d.h / 2],
            [0.09, d.h, s * (w - 0.045), d.h / 2],
            [w, 0.07, cx, 0.95],
          ])
            hinge.add(this.bx(bw, bh, 0.05, G('wood'), [0.55, 0.4, 0.28], x, y, 0));
          hinge.add(this.bx(w - 0.18, d.h - 0.24, 0.012, G('glass'), [0.7, 0.8, 0.85], cx, d.h / 2, 0));
          hinge.add(this.bx(0.03, 0.42, 0.06, G('chrome'), [0.6, 0.6, 0.55], s * (w - 0.14), 1.1, 0.05));
        } else if (d.style === 'flat') {
          // Wohnungstuer: Kunstleder, Ziernaegel, Spion, zwei Schloesser; innen gestrichenes Holz
          const T: [number, number, number] = (
            [
              [0.32, 0.17, 0.1],
              [0.14, 0.18, 0.14],
              [0.2, 0.2, 0.22],
              [0.3, 0.1, 0.09],
            ] as [number, number, number][]
          )[d.id % 4];
          hinge.add(this.bx(w - 0.015, d.h - 0.01, 0.045, G('woodD'), [0.5, 0.42, 0.34], cx, d.h / 2, 0));
          for (const z of [-1, 1]) {
            hinge.add(this.bx(w - 0.1, d.h - 0.12, 0.03, G('leather'), T, cx, d.h / 2, z * 0.034));
            for (let i = 0; i < 3; i++)
              for (let k = 0; k < 6; k++)
                hinge.add(this.bx(0.02, 0.02, 0.01, G('gold'), [0.6, 0.5, 0.3], cx + (i - 1) * 0.3, 0.26 + k * 0.32, z * 0.052));
            hinge.add(
              this.bx(0.05, 0.19, 0.014, G('chrome'), [0.5, 0.48, 0.42], s * (w - 0.09), 1.02, z * 0.054),
              this.bx(0.12, 0.024, 0.024, G('chrome'), [0.6, 0.58, 0.5], s * (w - 0.13), 1.06, z * 0.085),
              this.bx(0.055, 0.055, 0.02, G('chrome'), [0.55, 0.5, 0.36], s * (w - 0.09), 1.3, z * 0.054),
              this.bx(0.03, 0.03, 0.012, G('chrome'), [0.1, 0.1, 0.1], cx, 1.52, z * 0.054),
            );
          }
        } else if (d.style === 'home') {
          // Zimmertuer: weiss gestrichen, oben Riffelglas
          const C: [number, number, number] = [0.72, 0.71, 0.66];
          for (const [bw, bh, x, y] of [
            [w - 0.015, 0.82, cx, 0.41],
            [w - 0.015, 0.14, cx, d.h - 0.07],
            [0.13, d.h - 0.02, s * 0.065, d.h / 2],
            [0.13, d.h - 0.02, s * (w - 0.075), d.h / 2],
            [w - 0.2, 0.05, cx, 1.4],
          ])
            hinge.add(this.bx(bw, bh, 0.04, G('woodG'), C, x, y, 0));
          hinge.add(this.bx(w - 0.24, d.h - 0.94, 0.012, G('tileW'), [0.52, 0.56, 0.54], cx, 0.82 + (d.h - 0.94) / 2, 0));
          for (const z of [-1, 1])
            hinge.add(
              this.bx(w * 0.6, 0.5, 0.016, G('woodG'), [0.62, 0.61, 0.56], cx, 0.42, z * 0.022),
              this.bx(0.1, 0.022, 0.022, G('chrome'), [0.55, 0.55, 0.5], s * (w - 0.12), 1.02, z * 0.05),
            );
        } else if (d.style === 'shelf') {
          // Buecherregal auf Rollen: von vorn Buecher, von hinten rohe Bretter
          const W: [number, number, number] = [0.5, 0.34, 0.22];
          hinge.add(this.bx(w - 0.02, d.h, 0.03, G('woodD'), [0.36, 0.26, 0.18], cx, d.h / 2, 0));
          for (const z of [-1, 1]) {
            for (const x of [0.02, w - 0.03]) hinge.add(this.bx(0.03, d.h, 0.12, G('woodD'), W, s * x, d.h / 2, z * 0.07));
            for (let k = 0; k <= 6; k++)
              hinge.add(this.bx(w - 0.05, 0.025, 0.12, G('woodD'), W, cx, 0.02 + k * ((d.h - 0.04) / 6), z * 0.07));
            for (let k = 0; k < 6; k++)
              for (let i = 0; i < 6; i++) {
                const q = (i * 7 + k * 5 + d.id * 3) % 11,
                  h = 0.2 + (q % 4) * 0.022;
                if (q === 10) continue;
                hinge.add(
                  this.bx(
                    0.13 + (q % 3) * 0.012,
                    h,
                    0.08,
                    G('cloth'),
                    (
                      [
                        [0.7, 0.16, 0.12],
                        [0.24, 0.44, 0.3],
                        [0.22, 0.28, 0.48],
                        [0.5, 0.36, 0.2],
                      ] as [number, number, number][]
                    )[q % 4],
                    s * (0.13 + i * ((w - 0.22) / 5.6)),
                    0.035 + k * ((d.h - 0.04) / 6) + h / 2,
                    z * 0.07,
                    0.5,
                  ),
                );
              }
          }
        } else {
          const m = d.style === 'steel' ? 'mgreen' : 'wood',
            c: [number, number, number] = d.style === 'steel' ? [0.7, 0.75, 0.72] : [0.62, 0.5, 0.4];
          hinge.add(this.bx(w - 0.015, d.h, 0.05, G(m), c, cx, d.h / 2, 0));
          for (const [y, h] of d.style === 'steel'
            ? [[d.h / 2, d.h * 0.86]]
            : [
                [d.h * 0.24, d.h * 0.34],
                [d.h * 0.7, d.h * 0.44],
              ])
            for (const z of [-1, 1]) hinge.add(this.bx(w * 0.7, h, 0.02, G(m), [c[0] * 0.78, c[1] * 0.78, c[2] * 0.78], cx, y, z * 0.03));
          for (const z of [-1, 1]) {
            hinge.add(this.bx(0.03, 0.16, 0.012, G('chrome'), [0.4, 0.4, 0.36], s * (w - 0.09), 1.02, z * 0.032));
            hinge.add(this.bx(0.1, 0.022, 0.022, G('chrome'), [0.55, 0.55, 0.5], s * (w - 0.12), 1.06, z * 0.06));
          }
        }
        this.fuse(hinge);
        root.add(hinge);
        leaves.push(hinge);
      }
      this.leaves.add(root);
      // Raeume, von denen aus man das Blatt sehen kann; 0 = draussen. Zimmertueren gehoeren nur zu ihrem Raum
      const Z = this.L.b.portals.filter((p) => p.door === d.id).flatMap((p) => [p.zone, p.to]);
      // Innentuer ohne eigene Oeffnung im Raumplan: Sie gehoert zu den Raeumen, die wirklich auf beiden Seiten liegen
      const sides = [-1, 1].map(
          (q) => this.L.b.col.ground(d.x + Math.sin(d.yaw) * 0.7 * q, d.z + Math.cos(d.yaw) * 0.7 * q, d.y + 0.4).zone,
        ),
        zones = Z.length ? Z : [...new Set([d.zone, ...sides])],
        // Haustueren haengen im gemeinsamen Netz ihrer Gegend, solange sie zu sind
        rest = zones.includes(0) ? this.rest.add(root, this.fronts, 'tuer' + this.cell(d.x, d.z), 1 | LAMP | MOON) : -1;
      this.doors.push({ d, leaves, root, a: 0, zones, rest });
    }
  }
  /** Bewegliche Teile durchsuchbarer Moebel: Schubladen, Schranktueren, Deckel. Bleiben offen, wie man sie laesst. */
  private pulls: {
    g: THREE.Group;
    parts: { o: THREE.Object3D; p: SearchPart; x: number; y: number; z: number }[];
    a: number;
    rest: number;
  }[] = [];
  private buildSearches(): void {
    for (const q of this.L.b.searches) {
      const g = new THREE.Group();
      g.position.set(q.x, q.y, q.z);
      g.rotation.y = q.yaw;
      const parts = q.parts.map((p) => {
        const o = new THREE.Group(),
          m = this.mats.get(p.mat, true),
          side = p.side ?? 1,
          // Drehpunkt: Angel an der Seite, Deckel an der Hinterkante, sonst die Mitte
          hx = p.how === 'door' ? (side * p.w) / 2 : 0,
          hz = p.how === 'lid' ? -p.d / 2 : 0;
        o.position.set(p.x + hx, p.y, p.z + hz);
        if (p.how === 'drawer') {
          // Front und offener Kasten dahinter
          const dk: [number, number, number] = [p.tint[0] * 0.5, p.tint[1] * 0.5, p.tint[2] * 0.5],
            w = p.w - 0.04,
            h = p.h - 0.05;
          o.add(this.bx(p.w, p.h, 0.022, m, p.tint, 0, 0, 0));
          if (p.mat !== 'cloth')
            o.add(
              this.bx(w, 0.012, p.d, m, dk, 0, -h / 2, -p.d / 2),
              this.bx(0.014, h, p.d, m, dk, -w / 2, 0, -p.d / 2),
              this.bx(0.014, h, p.d, m, dk, w / 2, 0, -p.d / 2),
              this.bx(w * 0.5, 0.03, p.d * 0.5, this.mats.get('cloth', true), [0.9, 0.86, 0.76], -w * 0.12, -h / 2 + 0.025, -p.d / 2),
              this.bx(p.w > 0.5 ? 0.12 : 0.07, 0.018, 0.022, this.mats.get('chrome', true), [0.6, 0.52, 0.34], 0, 0.01, 0.022),
            );
        } else {
          o.add(this.bx(p.w, p.h, p.d, m, p.tint, -hx, 0, -hz));
          if (p.how === 'door' && p.mat !== 'cloth')
            o.add(
              this.bx(
                0.022,
                0.1,
                0.03,
                this.mats.get('chrome', true),
                [0.6, 0.52, 0.34],
                -hx - side * (p.w / 2 - 0.05),
                0,
                p.d / 2 + 0.014,
              ),
            );
        }
        this.fuse(o);
        g.add(o);
        return { o, p, x: o.position.x, y: o.position.y, z: o.position.z };
      });
      this.zone(q.zone).add(g);
      this.pulls.push({ g, parts, a: 0, rest: this.rest.add(g, this.zone(q.zone), 'z' + q.zone, 1 | LAMP) });
    }
    for (const h of this.L.b.homes)
      for (const t of h.things) {
        if (t.k !== 'rocker' && t.k !== 'cradle') continue;
        const g = new THREE.Group(),
          W = this.mats.get('woodD', true),
          c: [number, number, number] = [0.42, 0.28, 0.18],
          run = (x: number, l: number): void => {
            // Kufen aus kurzen Stuecken
            for (let i = -3; i <= 3; i++) {
              const b = this.bx(0.035, 0.03, l / 6, W, c, x, 0.02 + i * i * 0.011, (i * l) / 7);
              b.rotation.x = -i * 0.1;
              g.add(b);
            }
          };
        g.position.set(t.x, h.y, t.z);
        g.rotation.y = t.yaw;
        g.rotation.order = 'YXZ';
        if (t.k === 'rocker') {
          for (const x of [-0.24, 0.24]) {
            run(x, 0.95);
            for (const z of [-0.2, 0.2]) g.add(this.bx(0.035, 0.42, 0.035, W, c, x, 0.24, z));
            g.add(this.bx(0.04, 0.03, 0.5, W, c, x, 0.66, 0.02), this.bx(0.035, 0.24, 0.035, W, c, x, 0.55, 0.2));
          }
          g.add(this.bx(0.5, 0.03, 0.46, W, c, 0, 0.44, 0));
          for (let i = 0; i < 5; i++) g.add(this.bx(0.03, 0.62, 0.02, W, c, -0.2 + i * 0.1, 0.76, -0.24));
          g.add(
            this.bx(0.52, 0.08, 0.03, W, c, 0, 1.06, -0.25),
            this.bx(0.42, 0.05, 0.36, this.mats.get('cloth', true), [0.7, 0.3, 0.26], 0, 0.48, 0.02),
          );
        } else {
          for (const z of [-0.36, 0.36]) {
            run(0, 0.01);
            for (let i = -3; i <= 3; i++) {
              const b = this.bx(0.1, 0.03, 0.035, W, c, i * 0.095, 0.02 + i * i * 0.011, z);
              b.rotation.z = i * 0.1;
              g.add(b);
            }
            g.add(this.bx(0.5, 0.42, 0.03, W, c, 0, 0.42, z));
          }
          for (const x of [-0.25, 0.25]) g.add(this.bx(0.025, 0.28, 0.72, W, c, x, 0.36, 0));
          g.add(this.bx(0.46, 0.05, 0.7, this.mats.get('cloth', true), [1.2, 1.14, 1], 0, 0.32, 0));
        }
        this.fuse(g);
        this.zone(h.zone).add(g);
        this.rockers.push({ g, home: h.id, side: t.k === 'cradle', v: 0 });
      }
  }
  /** Bilder, die ein Schreckmoment ueber Bildschirm, Spiegel oder Familienfoto legt */ private omen: Partial<
    Record<'tv' | 'mirror' | 'photo', THREE.Mesh>
  > = {};
  private omens(t: number, s: GameSession | null): void {
    const S = s?.homes.scare,
      show = (
        k: 'tv' | 'mirror' | 'photo',
        at: { x: number; y: number; z: number; yaw: number } | undefined,
        w: number,
        h: number,
        out: number,
        side = 0,
        up = 0,
      ): void => {
        let m = this.omen[k];
        if (!at) {
          if (m) m.visible = false;
          return;
        }
        if (!m) {
          const mt = this.own(
            new THREE.MeshBasicMaterial({
              map: k === 'tv' ? null : this.own(photoTexture(k === 'mirror' ? 'shade' : 's0')),
              transparent: k !== 'photo',
              color: k === 'photo' ? 0x6a6458 : 0xffffff,
              depthWrite: false,
              polygonOffset: true,
              polygonOffsetFactor: -2,
            }),
          );
          m = this.omen[k] = new THREE.Mesh(this.own(new THREE.PlaneGeometry(w, h)), mt);
          this.root.add(m);
        }
        const sn = Math.sin(at.yaw),
          c = Math.cos(at.yaw);
        m.visible = true;
        m.position.set(at.x + sn * out + c * side, at.y + up, at.z + c * out - sn * side);
        m.rotation.y = at.yaw;
      },
      find = (k: string, h: number): { x: number; y: number; z: number; yaw: number } | undefined =>
        this.L.b.homes[h]?.things.find((q) => q.k === k),
      on = s ? [...s.homes.tv].find((h) => this.sight.zones.has(this.L.b.homes[h].zone)) : undefined;
    show('tv', on === undefined ? undefined : find('tv', on), 0.44, 0.34, 0.195, -0.09, -0.01);
    if (on !== undefined && this.omen.tv) {
      // Rauschen: unruhiges, kaltes Licht
      const v = 0.55 + 0.25 * Math.sin(t * 37) * Math.sin(t * 23.7) + 0.12 * Math.sin(t * 91);
      (this.omen.tv.material as THREE.MeshBasicMaterial).color.setRGB(v * 0.8, v * 0.95, v * 1.1);
    }
    const u = S ? Math.min(1, S.t / 0.4) * Math.min(1, Math.max(0, S.dur - S.t) / 0.5) : 0;
    show('mirror', S?.k === 'mirror' ? find('mirror', S.home) : undefined, 0.4, 0.86, 0.03, 0.03, -0.1);
    if (this.omen.mirror) (this.omen.mirror.material as THREE.MeshBasicMaterial).opacity = 0.9 * u;
    show('photo', S?.k === 'photo' ? find('photo', S.home) : undefined, 0.34, 0.44, 0.03, -0.42, 0.08);
  }
  private rockers: { g: THREE.Group; home: number; side: boolean; v: number }[] = [];
  private moveHomes(dt: number, t: number, s: GameSession | null): void {
    for (let i = 0; i < this.pulls.length; i++) {
      const q = this.pulls[i],
        a = s ? s.homes.open[i] : 0;
      if (q.a === a) continue;
      q.a = a;
      this.rest.wake(q.rest, a > 0);
      q.parts.forEach((k, n) => {
        // Mehrere Schubladen: die unteren stehen weniger weit offen
        const u = Math.min(1, Math.max(0, a * (1 + 0.35 * (q.parts.length - 1)) - n * 0.35)) * (1 - n * 0.18),
          p = k.p;
        if (p.how === 'drawer') k.o.position.z = k.z + p.to * u;
        else if (p.how === 'slide') k.o.position.x = k.x + p.to * u;
        else if (p.how === 'lid') k.o.rotation.x = -p.to * u;
        else k.o.rotation.y = (p.side ?? 1) * p.to * u;
      });
    }
    for (const r of this.rockers) {
      r.v = damp(r.v, s?.homes.rocking === r.home ? 1 : 0, s?.homes.rocking === r.home ? 2 : 0.35, dt);
      const a = Math.sin(t * 2.3) * 0.15 * r.v;
      if (r.side) r.g.rotation.z = a;
      else r.g.rotation.x = a;
    }
  }
  /** Je Ueberstieg ein abgewetztes Brett auf der Kante und ein Blech, das nach dem dritten Mal quer darueberrutscht. */
  private jams: THREE.Group[] = [];
  private buildVaults(): void {
    for (const v of this.L.b.vaults) {
      const g = new THREE.Group(),
        inn = v.zone > 0,
        w = v.w,
        wood = this.mats.get('woodG', inn),
        tin = this.mats.get('rust', inn);
      g.position.set(v.x, v.y, v.z);
      g.rotation.y = v.yaw;
      if (v.kind === 'wall') {
        // Holzbrett, in der Mitte hell gerieben; zwei verbogene Blechlaschen halten es
        g.add(
          this.bx(w, 0.05, 0.56, wood, [0.7, 0.58, 0.42], 0, v.h + 0.035, 0),
          this.bx(w * 0.42, 0.012, 0.5, wood, [1.25, 1.08, 0.82], 0, v.h + 0.064, 0),
        );
        for (const s of [-1, 1]) g.add(this.bx(0.08, 0.16, 0.6, tin, [0.7, 0.6, 0.5], (s * w) / 2.3, v.h - 0.02, 0));
      } else g.add(this.bx(w * 0.5, 0.012, 0.3, wood, [1.25, 1.08, 0.82], 0, v.h + 0.052, 0));
      const jam = new THREE.Group(),
        h = v.kind === 'wall' ? 0.75 : 1.1;
      jam.add(
        this.bx(w * 0.98, h, 0.035, tin, [0.85, 0.7, 0.56], 0, h / 2, 0),
        this.bx(w * 0.98, 0.07, 0.06, wood, [0.8, 0.66, 0.48], 0, h * 0.8, 0.02),
      );
      jam.position.set(0, v.h, 0.06);
      this.fuse(jam);
      this.fuse(g);
      g.add(jam);
      this.jams.push(jam);
      const Z = this.zone(v.zone);
      Z.add(g);
      g.traverse((o) => (o.castShadow = true));
      this.rest.add(g, Z, v.zone ? 'z' + v.zone : 'aus' + this.cell(v.x, v.z), 1 | LAMP | (v.zone ? 0 : MOON), jam, true);
    }
  }
  /** Umwerfbare Hindernisse: ruhend Teil der Sammelnetze, geweckt erst beim Kippen */
  private buildTopples(): void {
    for (const q of this.L.b.topples) {
      const T = TOPPLE[q.kind],
        g = new THREE.Group(),
        P: { g: THREE.Group; p: Piece }[] = [];
      g.position.set(q.x, q.y, q.z);
      g.rotation.y = q.yaw;
      for (const p of T.pieces) {
        const h = new THREE.Group();
        for (const [mat, c, w, hh, d, x, y, z, rx, ry, rz] of p.parts) {
          const m = this.bx(w, hh, d, this.mats.get(mat, q.zone > 0), c, x, y, z);
          if (rx || ry || rz) m.rotation.set(rx ?? 0, ry ?? 0, rz ?? 0);
          h.add(m);
        }
        this.fuse(h);
        settle(h, p, 0, 0, 0);
        g.add(h);
        P.push({ g: h, p });
      }
      const Z = this.zone(q.zone);
      Z.add(g);
      this.topples.push({
        i: q.id,
        g,
        P,
        way: -1,
        rest: this.rest.add(g, Z, q.zone ? 'z' + q.zone : 'aus' + this.cell(q.x, q.z), 1 | LAMP | (q.zone ? 0 : MOON)),
      });
    }
  }
  /** Kippen, liegen, beben beim Raeumen, zerschlagen oder zurueckgewuchtet */
  private moveTopples(dt: number, t: number, s: GameSession): void {
    const X = s.topples;
    for (const o of this.topples) {
      const st = X.st[o.i],
        T = X.t[o.i],
        up = T < 0 && st === 0;
      if (up && o.way <= 0) {
        o.way = 0;
        continue;
      }
      // way: 0 steht, 1 liegt, 2 geraeumt; Zwischenwerte laufen weich nach
      const was = o.way,
        want = up ? 0 : st === 2 ? 2 : T >= 0 && T < FALL + 0.5 ? 0.999 : 1,
        work = X.work[o.i];
      this.rest.wake(o.rest, true);
      if (was < 0) o.way = want;
      else if (st === 2) o.way = Math.min(2, Math.max(1, was) + dt * (TOPPLE[this.L.b.topples[o.i].kind].how === 'smash' ? 4.5 : 2.2));
      else if (T >= 0) o.way = Math.min(0.999, T / (FALL + 0.5));
      else o.way = want;
      if (was === o.way && work === 0) continue;
      const j = work > 0 && work < 1 ? Math.sin(t * 31) * 0.02 * (0.4 + Math.abs(Math.sin(t * 8.5))) : 0;
      for (const q of o.P) settle(q.g, q.p, Math.min(1, o.way) * (FALL + 0.5), Math.max(0, o.way - 1), j);
      if (o.way === 0) this.rest.wake(o.rest, false);
    }
  }
  private buildLockers(): void {
    // offener Kasten: Rueckwand, Seiten, Lamellentuer (von innen echte Schlitze)
    for (const d of this.L.b.lockers) {
      const g = new THREE.Group();
      g.position.set(d.x, d.y, d.z);
      g.rotation.y = d.yaw;
      const inn = d.zone > 0,
        ward = d.look === 'wardrobe',
        m = this.mats.get(ward ? 'woodD' : 'mgreen', inn),
        c: [number, number, number] = (
          ward
            ? WARDROBE
            : [
                [0.6, 0.72, 0.68],
                [0.52, 0.62, 0.74],
                [0.7, 0.66, 0.56],
              ]
        )[d.id % 3] as [number, number, number],
        dk: [number, number, number] = [c[0] * 0.5, c[1] * 0.5, c[2] * 0.5];
      g.add(
        this.bx(0.94, 2.0, 0.03, m, dk, 0, 1.0, -0.3),
        this.bx(0.03, 2.0, 0.62, m, c, -0.455, 1.0, 0),
        this.bx(0.03, 2.0, 0.62, m, c, 0.455, 1.0, 0),
        this.bx(0.94, 0.03, 0.62, m, c, 0, 2.0, 0),
        this.bx(0.94, 0.06, 0.62, m, dk, 0, 0.03, 0),
        this.bx(1.0, 0.05, 0.68, m, c, 0, 2.04, 0),
      );
      const door: THREE.Object3D[] = [];
      for (const s of [-1, 1]) {
        const h = new THREE.Group();
        h.position.set(s * 0.455, 0, 0.3);
        const w = 0.45,
          x = (-s * w) / 2;
        h.add(
          this.bx(w, 1.36, 0.022, m, c, x, 0.72, 0),
          this.bx(w, 0.14, 0.022, m, c, x, 1.92, 0),
          this.bx(0.07, 0.48, 0.022, m, c, -s * 0.035, 1.62, 0),
          this.bx(0.07, 0.48, 0.022, m, c, -s * (w - 0.035), 1.62, 0),
        );
        for (let k = 0; k < 7; k++) {
          const l = this.bx(w - 0.12, 0.034, 0.012, m, dk, x, 1.44 + k * 0.066, 0);
          l.rotation.x = 0.55;
          h.add(l);
        }
        for (let k = 0; k < 4; k++)
          h.add(this.bx(w * 0.6, 0.016, 0.004, this.mats.get('flat', inn), [0.02, 0.02, 0.02], x, 0.3 + k * 0.05, 0.013));
        if (s > 0) h.add(this.bx(0.03, 0.2, 0.035, this.mats.get('chrome', true), [0.5, 0.5, 0.46], -s * (w - 0.05), 1.02, 0.03));
        this.fuse(h);
        g.add(h);
        door.push(h);
      }
      this.fuse(g);
      this.zone(d.zone).add(g);
      if (!this.slit.parent) {
        this.slit.visible = false;
        this.root.add(this.slit);
      }
      const Z = this.zone(d.zone);
      this.lockers.push({
        d,
        door,
        g,
        a: 0,
        rest: this.rest.add(g, Z, d.zone ? 'z' + d.zone : 'aus' + this.cell(d.x, d.z), 1 | LAMP | (d.zone ? 0 : MOON)),
      });
    }
  }
  /** Schnee und Regen bleiben fuer einige Sekunden in der Luft stehen. */
  freezeSnow(sec: number): void {
    this.rain.hold = sec;
  }
  /** Fuer Sekunden sieht einen vom Plakat ein Gesicht an; das Motiv darunter bleibt unveraendert. */
  private mask!: THREE.Mesh;
  private maskT = 0;
  maskPoster(n: number, sec: number): void {
    const p = this.L.b.posters.find((q) => q.n === n);
    if (!p) return;
    this.mask.position.set(p.x + p.nx * 0.03, p.y, p.z + p.nz * 0.03);
    this.mask.rotation.y = Math.atan2(p.nx, p.nz);
    this.mask.scale.set(p.w * 0.98, p.h * 0.98, 1);
    this.mask.visible = true;
    this.maskT = sec;
  }
  private buildMask(): void {
    this.mask = new THREE.Mesh(
      this.own(new THREE.PlaneGeometry(1, 1)),
      this.own(
        new THREE.MeshStandardMaterial({
          map: this.own(maskTexture()),
          roughness: 0.95,
          polygonOffset: true,
          polygonOffsetFactor: -3,
          polygonOffsetUnits: -3,
        }),
      ),
    );
    this.mask.visible = false;
    this.root.add(this.mask);
  }
  private buildPosters(): void {
    this.buildMask();
    const n = this.L.def.num,
      W = this.q.tex < 0.7 ? 340 : 512;
    for (const p of this.L.b.posters) {
      const id = posterId(n, p.n),
        e = POSTERS.find((q) => q.id === id)!,
        c = document.createElement('canvas');
      c.width = W;
      c.height = Math.round(W * 1.5);
      drawPoster(c.getContext('2d')!, c.width, c.height, e.spec, n * 10 + p.n);
      const t = this.own(new THREE.CanvasTexture(c));
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = this.q.aniso;
      const g = this.own(new THREE.PlaneGeometry(p.w, p.h, 6, 9)),
        a = g.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i) / p.w,
          y = a.getY(i) / p.h;
        a.setZ(
          i,
          0.004 + 0.012 * Math.max(0, Math.abs(x) * 2 - 0.75) * Math.max(0, Math.abs(y) * 2 - 0.6) * 9 * (0.4 + ((p.n * 7 + i) % 5) * 0.2),
        );
      }
      g.computeVertexNormals();
      const m = this.own(
        new THREE.MeshStandardMaterial({
          map: t,
          roughness: 0.88,
          alphaTest: 0.5,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
          emissive: 0xffffff,
          emissiveMap: t,
          emissiveIntensity: 0.05,
        }),
      );
      patch(m, this.shared, { snow: 0, indoor: p.zone > 0 });
      const o = new THREE.Mesh(g, m);
      o.position.set(p.x, p.y, p.z);
      o.rotation.y = p.yaw;
      o.receiveShadow = true;
      this.zone(p.zone).add(o);
      this.posters.set(id, o);
      // Roter Streifen, einmal geknickt, ueber der oberen rechten Ecke: nur an den Plakaten, die jetzt zaehlen
      const st = new THREE.Mesh(this.stripG, this.stripM);
      st.position.set(p.w / 2 - 0.045, p.h / 2 - 0.055, 0.012);
      st.rotation.z = -0.72 + ((p.n * 37) % 7) * 0.03;
      st.castShadow = false;
      st.visible = false;
      o.add(st);
      this.strips.set(id, st);
    }
  }
  private strips = new Map<string, THREE.Mesh>();
  private stripM = new THREE.MeshStandardMaterial({
    color: 0xb3241d,
    roughness: 0.8,
    side: THREE.DoubleSide,
    emissive: 0x5a0f0a,
    emissiveIntensity: 0.55,
  });
  private stripG = ((): THREE.BufferGeometry => {
    // Zwei Papierflaechen mit einem Knick dazwischen; das untere Ende steht vom Plakat ab
    const g = new THREE.BufferGeometry(),
      w = 0.026;
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [-0.12, w, 0, -0.12, -w, 0, 0.02, w, 0.012, 0.02, -w, 0.012, 0.15, w * 1.25, 0.052, 0.14, -w * 1.1, 0.06],
        3,
      ),
    );
    g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5]);
    g.computeVertexNormals();
    return g;
  })();
  private buildBatteries(): void {
    for (const p of this.L.b.batteries) {
      const g = new THREE.Group(),
        z = this.L.b.col.ground(p.x, p.z, p.y).zone,
        m = this.mats.get('enamel', true);
      for (const k of [0, 1]) {
        const y = 0.035 + k * 0.002;
        g.add(this.bx(0.05, 0.05, 0.13, m, [0.5, 0.08, 0.05], k * 0.065 - 0.03, y, 0));
        g.add(this.bx(0.046, 0.046, 0.016, this.mats.get('gold' as Mat, true) ?? m, [0.7, 0.55, 0.2], k * 0.065 - 0.03, y, 0.072));
      }
      g.add(this.bx(0.2, 0.006, 0.2, m, [0.62, 0.55, 0.42], 0, 0.004, 0));
      this.fuse(g);
      g.position.set(p.x, p.y, p.z);
      g.rotation.y = p.x;
      this.zone(z).add(g);
      this.batteries.push(g);
    }
  }
  private buildAnimated(): void {
    const flag = this.own(flagTexture());
    for (const a of this.L.b.animated) {
      M4.fromArray(a.m);
      if (a.kind === 'swing') {
        const g = new THREE.Group();
        for (const s of [-1, 1])
          g.add(this.bx(0.014, a.h, 0.014, this.mats.get('flat', false), [0.2, 0.2, 0.2], (s * a.w) / 2, -a.h / 2, 0));
        g.add(this.bx(a.w + 0.06, 0.035, 0.24, this.mats.get('wood', false), [0.5, 0.35, 0.25], 0, -a.h, 0));
        g.applyMatrix4(M4);
        g.userData.ph = a.m[12];
        this.zone(0).add(g);
        this.swings.push(g);
        continue;
      }
      const t = { value: 0 },
        map = a.kind === 'flag' ? flag : this.own(bannerTexture(a.text ?? '', a.w, a.h)),
        g = this.own(new THREE.PlaneGeometry(a.w, a.h, 14, 5));
      if (a.kind === 'flag') g.translate(a.w / 2, 0, 0);
      const m = this.own(
        new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.9, alphaTest: a.kind === 'flag' ? 0.5 : 0 }),
      );
      patch(m, this.shared, { snow: 0 });
      const base = m.onBeforeCompile,
        amp = a.kind === 'flag' ? 0.16 : 0.07;
      m.onBeforeCompile = (sh, r) => {
        base.call(m, sh, r);
        sh.uniforms.uW = t;
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float uW;')
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>\n float wk = ${a.kind === 'flag' ? 'uv.x' : 'sin(uv.x * 3.1416)'}; transformed.z += sin(uv.x * 7.0 - uW * 4.2 + position.y) * ${amp} * wk; transformed.y -= uv.x * ${a.kind === 'flag' ? '0.12' : '0.0'} + ${a.kind === 'banner' ? '0.16 * sin(uv.x * 3.1416)' : '0.0'};`,
          );
      };
      m.customProgramCacheKey = () => 'wave' + a.kind;
      const o = new THREE.Mesh(g, m);
      o.applyMatrix4(M4);
      o.castShadow = true;
      this.zone(0).add(o);
      this.waves.push(t);
    }
  }
  private buildLamps(): void {
    const L = this.L.b.lamps;
    this.lampV = L.map(() => 1);
    this.beacon = L.map((l) => l.group.startsWith('beacon'));
    const tex = this.own(
      radial(128, [
        [0, 'rgba(255,255,255,1)'],
        [0.12, 'rgba(255,255,255,.5)'],
        [0.35, 'rgba(255,255,255,.13)'],
        [1, 'rgba(255,255,255,0)'],
      ]),
    );
    const mat = this.own(
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { map: { value: tex }, uFogD: this.shared.uFogD },
        vertexShader:
          'varying vec2 u; varying vec3 c; varying float a; uniform float uFogD; void main(){ u = uv; c = instanceColor; vec4 p = instanceMatrix * vec4(0.0,0.0,0.0,1.0); float s = length(instanceMatrix[0].xyz); vec4 mv = viewMatrix * p; float d = -mv.z; a = exp(-d * uFogD * 0.75) * smoothstep(0.4, 2.0, d); mv.xy += position.xy * s * (1.0 + d * uFogD * 0.8); mv.z += 0.35; gl_Position = projectionMatrix * mv; }',
        fragmentShader:
          'uniform sampler2D map; varying vec2 u; varying vec3 c; varying float a; void main(){ gl_FragColor = vec4(c * texture2D(map, u).a * a, 1.0); }',
      }),
    );
    const g = this.own(new THREE.PlaneGeometry(1, 1));
    this.halo = new THREE.InstancedMesh(g, mat, Math.max(1, L.length));
    const C = new THREE.Color();
    this.halo.setColorAt(0, C.setRGB(0, 0, 0));
    L.forEach((l, i) => {
      const s = l.kind === 'street' ? 3.4 : l.group.startsWith('beacon') || l.group === 'star' ? 9 : l.kind === 'accent' ? 1.2 : 1.1;
      M4.compose(V.set(l.x, l.y, l.z), Q.identity(), S1.setScalar(s));
      this.halo.setMatrixAt(i, M4);
      this.halo.setColorAt(i, C.setRGB(0, 0, 0));
    });
    S1.setScalar(1);
    this.halo.frustumCulled = false;
    this.halo.renderOrder = 6;
    this.root.add(this.halo);
    this.coneDefs = L.filter((l) => l.cone);
    this.coneI = this.coneDefs.map((l) => L.indexOf(l));
    this.coneIn = this.coneDefs.some((l) => l.zone > 0);
    const cg = this.own(new THREE.CylinderGeometry(0.12, 1, 1, 20, 1, true));
    cg.translate(0, -0.5, 0);
    const cm = this.own(
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uFogD: this.shared.uFogD },
        vertexShader:
          'varying float h; varying vec3 c; varying vec3 n; varying vec3 v; varying float a; uniform float uFogD; void main(){ h = -position.y; c = instanceColor; vec4 w = instanceMatrix * vec4(position, 1.0); n = normalize(vec3(position.x, 0.0, position.z)); v = normalize(cameraPosition - w.xyz); float d = distance(cameraPosition, w.xyz); a = exp(-d * uFogD * 1.1) * smoothstep(1.0, 4.0, d); gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader:
          SAFE +
          'varying float h; varying vec3 c; varying vec3 n; varying vec3 v; varying float a; void main(){ float k = clamp(1.0 - h, 0.0, 1.0), e = pow(clamp(abs(dot(dir(n), dir(vec3(v.x, 0.0, v.z)))), 0.0, 1.0), 1.6); gl_FragColor = vec4(fin(c * e * pow(k, 1.7) * a * 0.15), 1.0); }',
      }),
    );
    this.cones = new THREE.InstancedMesh(cg, cm, Math.max(1, this.coneDefs.length));
    // Die Farbe je Leuchte muss es auch ohne Lichtkegel geben, sonst uebersetzt der Shader nicht (Sotschi)
    this.cones.setColorAt(0, C.setRGB(0, 0, 0));
    this.coneDefs.forEach((l, i) => {
      M4.compose(V.set(l.x, l.y + 0.1, l.z), Q.identity(), S1.set(3.4, 6.2, 3.4));
      this.cones.setMatrixAt(i, M4);
      this.cones.setColorAt(i, C.setRGB(0, 0, 0));
    });
    S1.setScalar(1);
    this.cones.count = this.coneDefs.length;
    this.cones.frustumCulled = false;
    this.cones.renderOrder = 6;
    this.root.add(this.cones);
    this.disposables.push({
      dispose: () => {
        this.halo.dispose();
        this.cones.dispose();
      },
    });
    if (this.shared.uWet.value > 0.3) {
      // Lichtspiegelungen auf nassem Boden
      const sm = this.own(
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: { map: { value: tex }, uFogD: this.shared.uFogD, uH: this.shared.uFogH },
          vertexShader:
            'varying vec2 u; varying vec3 c; varying float a; varying vec3 w; uniform float uFogD, uH; void main(){ u = uv; c = instanceColor; vec3 l = (instanceMatrix * vec4(0.0,0.0,0.0,1.0)).xyz; float ch = max(cameraPosition.y - uH, 0.3), lh = max(l.y - uH, 0.3); vec2 dv = l.xz - cameraPosition.xz; float D = length(dv); vec2 f = dv / max(D, 0.01), r = vec2(-f.y, f.x); float m = D * ch / (ch + lh); vec2 p = cameraPosition.xz + f * (m + position.y * min(m * 0.95, 7.0)) + r * position.x * (0.55 + m * 0.03); w = vec3(p.x, uH + 0.05, p.y); a = exp(-D * uFogD * 0.8) * smoothstep(1.5, 5.0, D) * step(uH - 0.2, l.y) * step(abs(l.y - uH), 12.0); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }',
          fragmentShader:
            'uniform sampler2D map; varying vec2 u; varying vec3 c; varying float a; varying vec3 w; float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); } void main(){ vec2 q = vec2(u.x + (n(w.xz * 3.0) - 0.5) * 0.22, u.y); float t = texture2D(map, q).a; float k = 0.35 + 0.65 * n(w.xz * 1.3 + 9.0); gl_FragColor = vec4(c * t * a * k * 0.55, 1.0); }',
        }),
      );
      const st = L.filter((l) => l.kind === 'street' || l.kind === 'accent');
      this.streakDefs = st.map((l) => L.indexOf(l));
      this.streak = new THREE.InstancedMesh(g, sm, Math.max(1, st.length));
      this.streak.setColorAt(0, C.setRGB(0, 0, 0));
      st.forEach((l, i) => {
        M4.makeTranslation(l.x, l.y, l.z);
        this.streak!.setMatrixAt(i, M4);
        this.streak!.setColorAt(i, C.setRGB(0, 0, 0));
      });
      this.streak.frustumCulled = false;
      this.streak.renderOrder = 4;
      this.root.add(this.streak);
    }
    for (let i = 0; i < this.q.lights; i++) {
      const l = new THREE.PointLight(0xffffff, 0, 16, 1.7);
      l.position.set(0, -500, 0);
      this.root.add(l);
      this.pool.push({ l, k: -1, v: 0 });
    }
  }
  private streakDefs: number[] = [];
  private buildPrints(): void {
    const t = this.own(
        radial(64, [
          [0, 'rgba(0,0,0,.85)'],
          [0.6, 'rgba(0,0,0,.6)'],
          [1, 'rgba(0,0,0,0)'],
        ]),
      ),
      g = this.own(new THREE.PlaneGeometry(0.13, 0.31));
    g.rotateX(-Math.PI / 2);
    const m = this.own(
      new THREE.MeshBasicMaterial({
        map: t,
        color: 0x0c1420,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      }),
    );
    this.prints = new THREE.InstancedMesh(g, m, this.q.footprints);
    this.prints.count = 0;
    this.prints.frustumCulled = false;
    this.prints.renderOrder = 2;
    this.root.add(this.prints);
    this.disposables.push({ dispose: () => this.prints.dispose() });
  }
  swell(x: number, z: number): void {
    for (const g of this.swings) if (Math.hypot(g.position.x - x, g.position.z - z) < 2.6) g.userData.sw = g === this.swings[0] ? 1 : 0.85;
  }
  /** Regie ohne laufende Sitzung (Menueszene): Lampen, Fenster und Haustueren nach Drehbuch */
  stage: { lampLevel(i: number): number; windowOn(i: number): boolean; door(i: number): number } | null = null;
  /** Einzelne Fenster an- und ausschalten: aendert nur vier Eckpunktfarben im Stapel. */
  private dimWindows(dt: number, s: Pick<GameSession, 'windowOn'>): void {
    const W = this.L.b.windows;
    for (let i = 0; i < W.length; i++) {
      const to = s.windowOn(i) ? 1 : 0.025;
      if (Math.abs(this.winV[i] - to) < 0.004) continue;
      this.winV[i] = damp(this.winV[i], to, 16, dt);
      if (Math.abs(this.winV[i] - to) < 0.01) this.winV[i] = to;
      const a = this.geos.get(W[i].k)!.getAttribute('color') as THREE.BufferAttribute,
        c = this.winC[i],
        o = W[i].v * 3;
      for (let k = 0; k < 12; k++) (a.array as Float32Array)[o + k] = c[k] * this.winV[i];
      a.addUpdateRange(o, 12);
      a.needsUpdate = true;
    }
  }
  /** Fussabdruck im Schnee; Ringpuffer fester Groesse. */
  footprint(x: number, y: number, z: number, yaw: number, left: boolean, life = this.printLife): void {
    const i = this.printN % this.q.footprints;
    this.printN++;
    Q.setFromAxisAngle(V.set(0, 1, 0), yaw);
    M4.compose(V.set(x + Math.cos(yaw) * (left ? -0.1 : 0.1), y + 0.018, z - Math.sin(yaw) * (left ? -0.1 : 0.1)), Q, S1.set(1, 1, 1));
    this.prints.setMatrixAt(i, M4);
    this.prints.instanceMatrix.needsUpdate = true;
    this.prints.count = Math.min(this.printN, this.q.footprints);
    this.born[i] = life > 0 ? this.shared.uTime.value + this.worn + life - this.printLife : 1e9;
  }
  /** Verwehte Abdruecke verschwinden; dieselbe Zeit, nach der auch der Beamte sie nicht mehr lesen kann. */
  printLife = 48;
  private born: number[] = [];
  private worn = 0;
  /** Wetterphase (Omsk): Schneedichte, Tempo und wie viel schneller Spuren verwehen; derselbe Wert wie in der Regel */
  gale(dt: number, dens: number, rate: number, wear: number): void {
    this.rain.gale(dens, rate);
    this.worn += wear * dt;
  }
  private sweepI = 0;
  private fadePrints(t: number): void {
    const n = this.prints.count;
    for (let k = 0; k < Math.min(6, n); k++) {
      const i = this.sweepI++ % n;
      if (t + this.worn - (this.born[i] ?? 1e9) < this.printLife) continue;
      this.prints.setMatrixAt(i, M4.makeScale(0, 0, 0));
      this.prints.instanceMatrix.needsUpdate = true;
      this.born[i] = 1e9;
    }
  }
  clearPrints(): void {
    this.printN = this.prints.count = 0;
    this.born.length = 0;
  }
  update(
    dt: number,
    t: number,
    s: GameSession | null,
    cam: THREE.PerspectiveCamera,
    h: number,
    flash: { p: THREE.Vector3; d: THREE.Vector3; i: number },
  ): void {
    const b = this.L.b,
      S = this.shared,
      cp = cam.position;
    S.uTime.value = t;
    const gy = b.col.height(cp.x, cp.z);
    S.uFogH.value = Math.min(gy, cp.y - 0.3);
    this.sky.position.copy(cp);
    (this.sky.material as THREE.ShaderMaterial).uniforms.t.value = t;
    const zone = s ? s.player.zone : 0;
    // Massgeblich ist, wo die Kamera steht, nicht die Figur (Spind, Griff, Ueberstieg)
    this.cull(cam, s ? b.col.ground(cp.x, cp.z, cp.y - 0.45).zone : 0);
    this.moveHomes(dt, t, s);
    this.omens(t, s);
    this.lightFigures(dt);
    // Klemmbleche: rutschen quer ueber die Kante und nach Ablauf wieder zur Seite
    this.jams.forEach((g, i) => {
      const on = !!s && s.vaults.st[i].lock > 0,
        k = (g.userData.k = damp((g.userData.k as number | undefined) ?? 0, on ? 1 : 0, on ? 9 : 4, dt)),
        v = b.vaults[i];
      g.visible = k > 0.02;
      g.position.x = (1 - k) * v.w * 0.8;
      g.rotation.z = (1 - k) * -0.9 + (on ? Math.sin(t * 40) * 0.012 * Math.max(0, 1 - (VAULT.lock - s.vaults.st[i].lock) * 1.6) : 0);
    });
    // Leuchten: Helligkeit aus der Simulation. Zur Grafikkarte geht nur, was sich geaendert hat.
    const C = COL,
      L = b.lamps;
    let lit = zone !== this.lampZone;
    this.lampZone = zone;
    for (let i = 0; i < L.length; i++) {
      const l = L[i],
        v = this.beacon[i] ? (Math.sin(t * 2.1 + l.phase) > 0 ? 1 : 0.15) : ((s ?? this.stage)?.lampLevel(i) ?? 1),
        was = this.lampV[i];
      if (was === v) continue;
      const now = damp(was, v, v > was ? 22 : 34, dt);
      this.lampV[i] = Math.abs(now - v) < 0.003 ? v : now;
      lit = true;
    }
    if (lit) {
      for (let i = 0; i < L.length; i++) {
        const l = L[i],
          k = this.lampV[i] * (l.kind === 'street' ? 0.62 : l.zone ? (l.zone === zone ? 0.34 : 0.1) : 0.5);
        this.halo.setColorAt(i, C.setRGB(l.color[0] * k, l.color[1] * k, l.color[2] * k));
      }
      if (this.halo.instanceColor) this.halo.instanceColor.needsUpdate = true;
      for (let i = 0; i < this.coneDefs.length; i++) {
        const l = this.coneDefs[i],
          v = this.lampV[this.coneI[i]];
        this.cones.setColorAt(i, C.setRGB(l.color[0] * v, l.color[1] * v, l.color[2] * v));
      }
      if (this.cones.instanceColor) this.cones.instanceColor.needsUpdate = true;
      if (this.streak) {
        for (let i = 0; i < this.streakDefs.length; i++) {
          const l = L[this.streakDefs[i]],
            v = this.lampV[this.streakDefs[i]];
          this.streak.setColorAt(i, C.setRGB(l.color[0] * v, l.color[1] * v, l.color[2] * v));
        }
        if (this.streak.instanceColor) this.streak.instanceColor.needsUpdate = true;
      }
    }
    // Welche Leuchten den Lichtpool belegen, aendert sich langsam: zehnmal je Sekunde neu ordnen reicht, bei jeder Bildrate
    this.pickT -= dt;
    if (this.pickT <= 0 || zone !== this.pickZ) {
      this.pickT = 0.1;
      this.pickZ = zone;
      const fx = V.set(0, 0, -1).applyQuaternion(cam.quaternion),
        sc: { k: number; s: number }[] = [];
      for (let k = 0; k < L.length; k++) {
        const l = L[k];
        // Lampen hinter geschlossenen Tueren belegen keinen Platz im Lichtpool
        if (l.int <= 0 || (l.zone && l.zone !== zone && !this.sight.zones.has(l.zone))) continue;
        const dx = l.x - cp.x,
          dz = l.z - cp.z,
          d = Math.hypot(dx, dz, (l.y - cp.y) * 0.6);
        if (d > l.range + 42) continue;
        const f = (dx * fx.x + dz * fx.z) / (d + 0.1);
        let w = d - l.range * 0.55 - f * Math.min(d, 12) * 0.5;
        if (l.zone) w += l.zone === zone ? -14 : d < 14 ? 2 : 24;
        else if (zone) w += 9;
        sc.push({ k, s: w });
      }
      sc.sort((a, c) => a.s - c.s);
      this.want = sc.slice(0, this.pool.length).map((q) => q.k);
    }
    const want = this.want,
      used = this.used;
    used.clear();
    for (const p of this.pool) if (p.k >= 0 && want.includes(p.k)) used.add(p.k);
    this.lightInfo.length = 0;
    this.pool.forEach((p, i) => {
      if (p.k >= 0 && !want.includes(p.k)) {
        p.v = damp(p.v, 0, 14, dt);
        if (p.v < 0.03) p.k = -1;
      }
      if (p.k < 0) {
        const n = want.find((k) => !used.has(k));
        if (n !== undefined) {
          used.add(n);
          p.k = n;
          p.v = 0;
          const l = b.lamps[n];
          p.l.position.set(l.x, l.y - 0.05, l.z);
          p.l.color.setRGB(...l.color);
          p.l.distance = l.range;
        }
      } else if (want.includes(p.k)) p.v = damp(p.v, 1, 7, dt);
      const on = p.k >= 0,
        l = on ? b.lamps[p.k] : null;
      p.l.intensity = l ? l.int * p.v * this.lampV[p.k] : 0;
      S.uLZ.value[i] = l && l.zone ? 1 : 0;
      if (l && !l.zone) this.lightInfo.push({ x: l.x, y: l.y, z: l.z, v: p.l.intensity, c: p.l.color });
    });
    this.rain.update(t, h, flash, this.lightInfo);
    if (this.mask.visible && (this.maskT -= dt) <= 0) this.mask.visible = false;
    this.waves.forEach((w) => (w.value = t));
    // Eine angestossene Schaukel schwingt ohne Wind weiter aus
    this.swings.forEach((g) => {
      const u = g.userData as { ph: number; sw?: number };
      u.sw = damp(u.sw ?? 0, 0, 0.16, dt);
      g.rotation.x = Math.sin(t * (1.35 + u.sw * 0.6) + u.ph) * (0.07 + u.sw * 0.42);
    });
    const play = s ?? this.stage;
    if (play) this.dimWindows(dt, play);
    this.fadePrints(t);
    const e = this.L.def.env;
    this.hemi.intensity = e.hemi;
    // Der Mondschatten folgt in Schritten; sieht man gerade nicht hinaus, wartet er
    if ((this.moving || V.copy(cp).distanceToSquared(this.moonAt) > 16) && this.sight.outside) {
      this.moonAt.copy(cp);
      V.set(...e.moonDir)
        .normalize()
        .multiplyScalar(70);
      this.moon.position.copy(cp).add(V);
      this.moon.target.position.copy(cp);
      this.moon.target.updateMatrixWorld();
      this.moon.shadow.needsUpdate = true;
    }
    const A = s ? (i: number): number => s.doorA[i] : this.stage ? (i: number): number => this.stage!.door(i) : null;
    if (A)
      for (let i = 0; i < this.doors.length; i++) {
        const d = this.doors[i],
          a = A(i) < 0.003 ? 0 : A(i) * 1.75;
        if (d.a === a) continue;
        d.a = a;
        if (d.rest >= 0) this.rest.wake(d.rest, a !== 0);
        if (d.leaves[0]) d.leaves[0].rotation.y = a;
        if (d.leaves[1]) d.leaves[1].rotation.y = -a;
      }
    if (s) {
      for (let i = 0; i < this.lockers.length; i++) {
        const l = this.lockers[i],
          E = s.enemy,
          inside = E.closed && E.lockerId === i;
        let a = s.lockerOpen[i] < 0.003 ? 0 : clamp(s.lockerOpen[i], 0, 1.12) * 1.7;
        const worn = s.bursts.used.has(i);
        // Besetzt: die Tuer bebt in kurzen Stoessen, dazwischen bleibt ein schmaler Spalt mit Licht offen
        if (inside) a = 0.055 + (Math.sin(t * 1.9 + i) > 0.35 ? Math.abs(Math.sin(t * 43)) * 0.035 : 0);
        if (l.a === a && !worn) continue;
        l.a = a;
        this.rest.wake(l.rest, a !== 0 || worn);
        l.door[0].rotation.y = -a;
        l.door[1].rotation.y = a;
        if (worn) {
          // Aus dem oberen Scharnier gerissen: haengt schief und pendelt noch ein wenig
          l.door[1].rotation.set(0.05, Math.max(a, 1.15 + Math.sin(t * 1.3 + i) * 0.02), -0.13);
          l.door[1].position.set(0.455, -0.035, 0.33);
        }
      }
      const E = s.enemy;
      this.slit.visible = E.closed;
      if (E.closed) {
        const l = s.level.b.lockers[E.lockerId];
        this.slit.position.set(l.x + Math.sin(l.yaw) * 0.2, l.y + 1.02, l.z + Math.cos(l.yaw) * 0.2);
        this.slit.rotation.y = l.yaw;
        this.slitM.color.setRGB(1.25, 0.86, 0.42).multiplyScalar(0.8 + Math.sin(t * 2.3) * 0.12);
      }
      this.moveTopples(dt, t, s);
      for (const [id, m] of this.posters) m.visible = !s.collected.has(id);
      const act = s.active;
      for (const [id, m] of this.strips) m.visible = act.includes(id);
      this.batteries.forEach((m, i) => (m.visible = !s.batteriesTaken.has(i)));
    }
  }
  /** Nur zeichnen, was hinter Tueren, Fenstern und im Bild wirklich zu sehen sein kann. */
  private cull(cam: THREE.PerspectiveCamera, zone: number): void {
    const S = this.sight;
    S.update(cam, this.whole ? 0 : zone);
    this.view.setFromProjectionMatrix(M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    if (this.everything) {
      S.outside = true;
      for (const d of this.L.b.zones) if (d.id && Math.hypot(d.x - cam.position.x, d.z - cam.position.z) < d.r + 26) S.zones.add(d.id);
    }
    const out = S.outside;
    this.zones.forEach((g, z) => (g.visible = z ? S.zones.has(z) : out));
    this.land.visible = this.fronts.visible = out;
    for (const [p, m] of this.veils) m.visible = out && S.veiled.has(p) && !this.everything;
    for (const [z, l] of this.tiny) {
      if (!S.zones.has(z)) continue;
      const d = this.L.b.zones[z],
        near = z === zone || this.everything || Math.hypot(d.x - cam.position.x, d.z - cam.position.z) < d.r + 3;
      for (const o of l) o.visible = near;
    }
    this.show(out);
    if (out) for (const q of this.still) q.o.visible = (this.everything ? this.view : S.frustum).intersectsSphere(q.s);
    for (const d of this.doors) {
      if (!d.root) continue;
      let inner = false,
        street = false;
      for (const q of d.zones)
        if (!q) street = true;
        else if (S.zones.has(q)) inner = true;
      // Von der Strasse aus steht die geschlossene Haustuer schon im gemeinsamen Netz. Drinnen zeichnet sie sich selbst: Das Netz wird
      // dort nur gegen den Ausschnitt der Fenster geprueft, die Tuer daneben laege ausserhalb.
      if (inner && !street && !this.everything && d.d && !d.zones.includes(zone)) {
        // Zimmertuer in einem fremden Raum: nur, wenn sie im Ausschnitt von Tuer oder Fenster liegt
        const cut = S.cutout(d.zones.find((q) => S.zones.has(q))!);
        if (cut) inner = cut.intersectsSphere(BALL.set(V.set(d.d.x, d.d.y + d.d.h / 2, d.d.z), d.d.w + 0.6));
      }
      d.root.visible = (inner || (street && out)) && (d.rest < 0 || !out || (zone > 0 && inner) || this.rest.awake(d.rest));
    }
  }
  /** Filmkamera: ohne Raumbezug, die ganze Stadt */ whole = false;
  /** Nur fuer tools/cull-check.mjs: nichts ausblenden */ everything = false;
  private show(v: boolean): void {
    this.sky.visible = this.prints.visible = this.rain.obj.visible = v;
    // Auch Hallenlampen haben Lichtkegel
    this.cones.visible = v || this.coneIn;
    if (this.streak) this.streak.visible = v && this.lampZone === 0;
  }
  /** Liegt die Stelle in einem Bereich, den man gerade sehen kann (offene Tueren, gleicher Raum, draussen)? */
  shows(x: number, y: number, z: number): boolean {
    const k = this.L.b.col.ground(x, z, y + 0.3).zone;
    return k ? this.sight.zones.has(k) : this.sight.outside;
  }
  /** Figuren bekommen das Licht des Raums, in dem sie stehen: Zimmerlampen drinnen, Mond und Strassenlaternen draussen. */
  lightFigures(dt: number): void {
    for (const c of LIVE) {
      if (!c.root.visible || !c.root.parent) continue;
      const q = c.root.position,
        to = this.L.b.col.ground(q.x, q.z, q.y + 0.6, 0.9).zone > 0 ? 1 : 0;
      c.room.value = damp(c.room.value, to, 6, dt);
    }
  }
  /** Entfernung einer Figur zur Kamera oder -1, wenn sie nicht im Bild sein kann. */
  reachOf(cam: THREE.Camera, x: number, y: number, z: number, r = 1.7): number {
    const d = Math.hypot(x - cam.position.x, z - cam.position.z);
    if (d < 2.5) return d;
    BALL.center.set(x, y + 0.95, z);
    BALL.radius = r;
    return (this.view.intersectsSphere(BALL) || (this.mirrored && d < 16)) && this.shows(x, y, z) ? d : -1;
  }
  /** Vor einem Spiegel sieht man auch, wer hinter einem steht. */ mirrored = false;
  private view = new THREE.Frustum();
  /** Aussenwelt fuer einen Spiegel im Innenraum ausblenden; danach gilt wieder, was die Hauptkamera sieht. */
  outside(v: boolean): void {
    const g = this.zones.get(0),
      o = v && this.sight.outside;
    if (g) g.visible = o;
    this.land.visible = o;
    this.halo.visible = v;
    this.show(o);
  }
  /** Fahrendes Fahrzeug im Bild: der Mondschatten folgt jedem Bild. */ moving = false;
  /** Lichtspalt im besetzten Spind: Vorzeichen auch ohne Ton. */
  private slitM = new THREE.MeshBasicMaterial({ color: 0xffc070 });
  private slit = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 1.7), this.slitM);
  dispose(): void {
    this.stripG.dispose();
    this.stripM.dispose();
    this.slit.geometry.dispose();
    this.slitM.dispose();
    this.root.removeFromParent();
    this.disposables.forEach((d) => d.dispose());
    this.disposables.length = 0;
    this.moon.shadow.map?.dispose();
    this.mats.dispose();
    this.zones.clear();
    this.root.clear();
  }
}
