import * as THREE from 'three';
import type { BuiltLevel } from '../levels/types';
import type { GameSession } from '../gameplay/session';
import { Buran, Closed, STEAM, Archive, Crowd, Gusts, Sweep, Valve } from '../gameplay/rules';
import { Vehicle } from './vehicle';
import { damp, rng, smooth } from '../engine/math';
import type { Quality } from './quality';
import type { LevelView } from './levelview';
import { SAFE } from './glsl';
import { radial } from './atlas';

const STEAM_C = new THREE.Color(0.17, 0.155, 0.14);
const V = new THREE.Vector3(),
  W = new THREE.Vector3();

const SAMPLES = [
  [0, 0],
  [0.6, 0],
  [-0.6, 0],
  [0, 0.6],
  [0, -0.6],
];
/** Eine Dampfwolke: viele weiche Scheiben um einen Punkt. Undurchsichtig genug, dass das Bild haelt, was die Regel sagt. */
class Cloud {
  readonly m: THREE.Mesh;
  private g: THREE.InstancedBufferGeometry;
  private s: THREE.ShaderMaterial;
  constructor(lv: LevelView, n: number, seed: number) {
    const p = new THREE.PlaneGeometry(1, 1),
      r = rng(seed),
      a = new Float32Array(n * 4),
      b = new Float32Array(n * 2);
    this.g = new THREE.InstancedBufferGeometry();
    this.g.index = p.index;
    this.g.setAttribute('position', p.attributes.position);
    this.g.setAttribute('uv', p.attributes.uv);
    for (let i = 0; i < n; i++) {
      const w = r() * 6.283,
        d = Math.sqrt(r()) * 0.92;
      a.set([Math.cos(w) * d, r() ** 1.4 * 0.72, Math.sin(w) * d, 0.42 + r() * 0.34], i * 4);
      b.set([r() * 6.283, 0.5 + r()], i * 2);
    }
    this.g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4));
    this.g.setAttribute('b', new THREE.InstancedBufferAttribute(b, 2));
    this.g.instanceCount = n;
    const S = lv.shared;
    this.s = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: S.uTime,
        uFogC: S.uFogC,
        k: { value: 0 },
        R: { value: STEAM.r },
        col: { value: new THREE.Color(0.3, 0.28, 0.26) },
      },
      vertexShader:
        'attribute vec4 a; attribute vec2 b; varying vec2 u; varying float al; varying float hh; uniform float uTime, k, R; void main(){ float t = uTime * 0.22 * b.y + b.x; vec3 c = vec3(a.x + sin(t) * 0.09, a.y + sin(t * 1.7) * 0.05, a.z + cos(t * 1.3) * 0.09) * R * (0.45 + 0.55 * k); float s = a.w * R * (0.7 + 0.3 * k); c.y = max(c.y, s * 0.24); vec4 w = modelMatrix * vec4(c, 1.0); vec4 mv = viewMatrix * w; float cs = cos(b.x + uTime * 0.05), sn = sin(b.x + uTime * 0.05); u = uv; mv.xy += mat2(cs, -sn, sn, cs) * position.xy * s; al = k * smoothstep(0.25, 1.3, -mv.z); hh = a.y; gl_Position = projectionMatrix * mv; }',
      fragmentShader:
        SAFE +
        'varying vec2 u; varying float al; varying float hh; uniform vec3 uFogC, col; float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); } void main(){ float d = length(u - 0.5) * 2.0; float a = smoothstep(1.0, 0.25, d + (n(u * 5.0) - 0.5) * 0.45) * al * 0.5; if (a < 0.004) discard; gl_FragColor = vec4(fin(mix(uFogC, col, 0.75) * (0.8 + 0.35 * hh)), a); }',
    });
    this.m = new THREE.Mesh(this.g, this.s);
    this.m.frustumCulled = false;
    this.m.renderOrder = 7;
    this.m.visible = false;
  }
  set(x: number, y: number, z: number, k: number): void {
    this.m.visible = k > 0.01;
    this.m.position.set(x, y, z);
    this.s.uniforms.k.value = k;
  }
  dispose(): void {
    this.g.dispose();
    this.s.dispose();
  }
}

/** Alles, was eine Stadtregel sichtbar macht. Liest nur den Zustand der Regel, entscheidet nichts. */
export class RuleView {
  readonly root = new THREE.Group();
  private clouds: Cloud[] = [];
  private beams: { cone: THREE.Mesh; disc: THREE.Mesh; mat: THREE.ShaderMaterial; dm: THREE.MeshBasicMaterial; k: number; open: number }[] =
    [];
  private spot: THREE.SpotLight | null = null;
  private res: { dispose(): void }[] = [];
  private flag: THREE.InstancedMesh | null = null;
  private flagM: THREE.ShaderMaterial | null = null;
  private flagK = 0;
  private flagAt: { x: number; y: number; z: number }[] = [];
  private fogD: number;
  private fogC: THREE.Color;
  private shared: LevelView['shared'];
  private shadeT = 0;
  private lv: LevelView;
  private cell = '';
  constructor(
    private L: BuiltLevel,
    lv: LevelView,
    q: Quality,
  ) {
    this.shared = lv.shared;
    this.lv = lv;
    this.fogD = L.def.env.fogDensity;
    this.fogC = new THREE.Color().setRGB(...L.def.env.fog);
    const n = L.def.night,
      own = <T extends { dispose(): void }>(o: T): T => {
        this.res.push(o);
        return o;
      };
    if (n.rule === 'valve') for (let i = 0; i < 2; i++) this.clouds.push(own(new Cloud(lv, q.particles > 5000 ? 84 : 48, 11 + i)));
    this.clouds.forEach((c) => this.root.add(c.m));
    const B = n.shuttle;
    if (B) {
      this.bus = new Vehicle('bus', B.tint, B.plate, B.side, this.shared);
      this.bus.root.visible = false;
      this.root.add(this.bus.root);
    }
    if (n.rule === 'archive') this.buildRoster(own);
    if (n.posts) this.buildBooms(own);
    if (n.beams?.length) {
      const tx = own(
          radial(128, [
            [0, 'rgba(255,255,255,.95)'],
            [0.6, 'rgba(255,255,255,.75)'],
            [0.86, 'rgba(255,255,255,.28)'],
            [1, 'rgba(255,255,255,0)'],
          ]),
        ),
        cg = own(new THREE.CylinderGeometry(0.035, 1, 1, 28, 1, true)),
        dg = own(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2));
      cg.translate(0, -0.5, 0);
      for (let i = 0; i < n.beams.length; i++) {
        const mat = own(
            new THREE.ShaderMaterial({
              transparent: true,
              depthWrite: false,
              side: THREE.DoubleSide,
              blending: THREE.AdditiveBlending,
              uniforms: { k: { value: 0 }, uFogD: lv.shared.uFogD },
              vertexShader:
                'varying float h; varying vec3 n; varying vec3 v; varying float a; uniform float uFogD; void main(){ h = -position.y; vec4 w = modelMatrix * vec4(position, 1.0); n = mat3(modelMatrix) * vec3(position.x, 0.0, position.z); v = cameraPosition - w.xyz; float d = length(v); a = exp(-d * uFogD * 0.55) * smoothstep(1.0, 5.0, d); gl_Position = projectionMatrix * viewMatrix * w; }',
              fragmentShader:
                SAFE +
                'varying float h; varying vec3 n; varying vec3 v; varying float a; uniform float k; void main(){ float e = pow(clamp(abs(dot(dir(n), dir(v))), 0.0, 1.0), 1.8), r = clamp(1.0 - h, 0.0, 1.0); gl_FragColor = vec4(fin(vec3(1.0, 0.94, 0.78) * e * a * k * (0.16 + 0.5 * r * r)), 1.0); }',
            }),
          ),
          dm = own(
            new THREE.MeshBasicMaterial({
              map: tx,
              transparent: true,
              depthWrite: false,
              blending: THREE.AdditiveBlending,
              color: 0xfff0cc,
              opacity: 0.2,
              polygonOffset: true,
              polygonOffsetFactor: -4,
              polygonOffsetUnits: -4,
            }),
          ),
          cone = new THREE.Mesh(cg, mat),
          disc = new THREE.Mesh(dg, dm);
        cone.frustumCulled = disc.frustumCulled = false;
        cone.renderOrder = 7;
        disc.renderOrder = 3;
        this.root.add(cone, disc);
        this.beams.push({ cone, disc, mat, dm, k: 0, open: 1 });
      }
      // Ein einziges echtes Licht fuer den naechsten Kegel; die Zahl der Lichter bleibt im ganzen Kapitel gleich
      this.spot = new THREE.SpotLight(0xfff0d0, 0, 90, 0.12, 0.55, 0.9);
      this.root.add(this.spot, this.spot.target);
    }
    if (n.rule === 'gusts' || n.rule === 'buran') {
      // Schneefahnen: Streifen, die an den Laternen der angekuendigten Gruppe vorbeijagen
      const N = q.particles > 5000 ? 260 : 130,
        g = own(new THREE.PlaneGeometry(1, 1)),
        r = rng(5),
        a = new Float32Array(N * 4);
      for (let i = 0; i < N; i++) a.set([r(), r(), r(), 0.6 + r() * 0.8], i * 4);
      g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4));
      this.flagM = own(
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          uniforms: {
            uTime: lv.shared.uTime,
            uFogC: lv.shared.uFogC,
            k: { value: 0 },
            wd: { value: new THREE.Vector2(...L.def.env.wind).normalize() },
          },
          vertexShader:
            'attribute vec4 a; varying vec2 u; varying float al; uniform float uTime, k; uniform vec2 wd; void main(){ u = uv; float t = fract(uTime * 0.55 * a.w + a.x), s = (t - 0.5) * 15.0; vec3 o = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vec2 pd = vec2(-wd.y, wd.x); vec3 c = o + vec3(wd.x * s + pd.x * (a.y - 0.5) * 9.0, a.z * a.z * 5.0 + 0.1 + sin(t * 9.0 + a.x * 20.0) * 0.35, wd.y * s + pd.y * (a.y - 0.5) * 9.0); vec4 w = vec4(c, 1.0); vec4 mv = viewMatrix * w; vec3 dv = mat3(viewMatrix) * vec3(wd.x, 0.05, wd.y); vec2 ax = normalize(dv.xy + vec2(1e-4)); mv.xy += ax * position.x * (1.6 + a.w) + vec2(-ax.y, ax.x) * position.y * (0.16 + a.y * 0.2); al = k * sin(t * 3.1416) * smoothstep(0.6, 2.5, -mv.z) * exp(mv.z * 0.02); gl_Position = projectionMatrix * mv; }',
          fragmentShader:
            SAFE +
            'varying vec2 u; varying float al; uniform vec3 uFogC; void main(){ vec2 q = abs(u - 0.5) * 2.0; float e = (1.0 - q.x) * (1.0 - q.y * q.y); gl_FragColor = vec4(fin(uFogC * 1.6 + vec3(0.2, 0.21, 0.24)), clamp(e * al * 0.55, 0.0, 1.0)); }',
        }),
      );
      this.flag = new THREE.InstancedMesh(g, this.flagM, N);
      this.flag.frustumCulled = false;
      this.flag.renderOrder = 6;
      this.flag.visible = false;
      this.root.add(this.flag);
      this.res.push({ dispose: () => this.flag!.dispose() });
    }
  }
  /** Kasan: Schranken der Kontrollstellen. Ein Arm je Seite, rot-weiss, mit Blinklicht; offen stehen sie senkrecht */
  private booms: { arms: THREE.Object3D[]; lamp: THREE.MeshBasicMaterial; a: number }[] = [];
  private buildBooms(own: <T extends { dispose(): void }>(o: T) => T): void {
    const white = own(new THREE.MeshStandardMaterial({ color: 0xd8d6cc, roughness: 0.6 })),
      red = own(new THREE.MeshStandardMaterial({ color: 0xa3201a, roughness: 0.6 })),
      dark = own(new THREE.MeshStandardMaterial({ color: 0x23272a, roughness: 0.7 })),
      bar = own(new THREE.BoxGeometry(1, 0.11, 0.06)),
      post = own(new THREE.BoxGeometry(0.24, 1.25, 0.24)),
      weight = own(new THREE.BoxGeometry(0.5, 0.34, 0.26)),
      bulb = own(new THREE.SphereGeometry(0.085, 10, 8)),
      rail = own(new THREE.BoxGeometry(0.035, 0.62, 0.02));
    for (const p of this.L.def.night.posts!) {
      const root = new THREE.Group(),
        lamp = own(new THREE.MeshBasicMaterial({ color: 0x401008, toneMapped: false })),
        arms: THREE.Object3D[] = [],
        half = p.w / 2;
      root.position.set(p.x, this.L.b.baseH(p.x, p.z), p.z);
      root.rotation.y = p.yaw;
      for (const s of [-1, 1]) {
        const o = new THREE.Mesh(post, dark),
          arm = new THREE.Group(),
          n2 = Math.max(3, Math.round(half / 0.5));
        o.position.set(s * (half + 0.35), 0.62, 0);
        arm.position.set(s * (half + 0.35), 1.12, 0);
        for (let i = 0; i < n2; i++) {
          const m = new THREE.Mesh(bar, i % 2 ? red : white);
          m.scale.x = (half + 0.3) / n2;
          m.position.x = (-s * ((i + 0.5) * (half + 0.3))) / n2;
          m.castShadow = true;
          arm.add(m);
          // Haengende Staebe: niemand kriecht darunter durch
          const r = new THREE.Mesh(rail, white);
          r.position.set(m.position.x, -0.36, 0);
          arm.add(r);
        }
        const w = new THREE.Mesh(weight, dark),
          q = new THREE.Mesh(bulb, lamp);
        w.position.x = s * 0.42;
        q.position.set(-s * half * 0.9, 0.13, 0);
        arm.add(w, q);
        arm.userData.s = s;
        root.add(o, arm);
        arms.push(arm);
      }
      root.updateMatrixWorld();
      this.root.add(root);
      this.booms.push({ arms, lamp, a: 0 });
    }
  }
  private roster: { tex: THREE.CanvasTexture; cv: HTMLCanvasElement; panes: THREE.MeshBasicMaterial[]; drawn: number } | null = null;
  /** Moskau: Dienstplan mit zwei Schichten und Milchglas ueber beiden Ausgaengen. */
  private buildRoster(own: <T extends { dispose(): void }>(o: T) => T): void {
    const d = this.L.b.devices.find((q) => q.kind === 'plan');
    if (!d) return;
    const cv = document.createElement('canvas');
    cv.width = 768;
    cv.height = 592;
    const tex = own(new THREE.CanvasTexture(cv));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const m = new THREE.Mesh(
      own(new THREE.PlaneGeometry(0.98, 0.755)),
      own(
        new THREE.MeshStandardMaterial({
          map: tex,
          color: 0x6e6a60,
          roughness: 1,
          emissive: 0xffffff,
          emissiveMap: tex,
          emissiveIntensity: 0.05,
        }),
      ),
    );
    m.position.set(d.x + Math.sin(d.yaw) * 0.012, d.y, d.z + Math.cos(d.yaw) * 0.012);
    m.rotation.y = d.yaw;
    this.root.add(m);
    // Milchglas ueber den Tueren zum Hof und zur Registratur: hinter der besetzten Seite brennt Licht
    const g = own(new THREE.PlaneGeometry(1.5, 0.62)),
      panes = this.L.b.doors
        .filter((q) => q.locked === 'exit')
        .sort((a, b) => a.z - b.z)
        .map((q) => {
          const mat = own(new THREE.MeshBasicMaterial({ color: 0x101418 })),
            o = new THREE.Mesh(g, mat);
          o.position.set(q.x + 0.62, q.y + 2.56, q.z);
          o.rotation.y = Math.PI / 2;
          this.root.add(o);
          return mat;
        });
    this.roster = { tex, cv, panes, drawn: -1 };
  }
  private drawRoster(quiet: number): void {
    const R = this.roster!,
      g = R.cv.getContext('2d')!,
      W = R.cv.width,
      H = R.cv.height;
    R.drawn = quiet;
    g.fillStyle = '#d8d0b8';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#26211a';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '600 46px Oswald, sans-serif';
    g.fillText('ГРАФИК ДЕЖУРСТВ · ДЕКАБРЬ', W / 2, 44);
    g.strokeStyle = '#4a4436';
    g.lineWidth = 2.5;
    const X = [26, 150, 446, 742],
      row = 74;
    g.font = '500 32px "PT Serif", serif';
    ['Число', 'Двор', 'Регистратура'].forEach((t, i) => g.fillText(t, (X[i] + X[i + 1]) / 2, 104));
    // Zwei Schichten: heute (rot umrandet) ist die eine Seite gestrichen und handschriftlich umbesetzt
    ['11', '12', '13', '14', '15'].forEach((day, i) => {
      const y = 134 + i * row;
      g.strokeStyle = '#4a4436';
      for (let c = 0; c < 3; c++) g.strokeRect(X[c], y, X[c + 1] - X[c], row);
      g.fillStyle = '#26211a';
      g.font = '600 38px Oswald, sans-serif';
      g.fillText(day, (X[0] + X[1]) / 2, y + row / 2);
      g.font = '400 34px "PT Mono", monospace';
      g.fillText(i % 2 ? 'II · 23–07' : 'I · 15–23', (X[1] + X[2]) / 2, y + row / 2);
      g.fillText(i % 2 ? 'I · 15–23' : 'II · 23–07', (X[2] + X[3]) / 2, y + row / 2);
    });
    const y = 134 + 3 * row,
      c = quiet === 0 ? 1 : 2;
    g.strokeStyle = '#a3271d';
    g.lineWidth = 7;
    g.strokeRect(X[0] - 4, y - 2, X[3] - X[0] + 8, row + 4);
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(X[c] + 18, y + row - 16);
    g.lineTo(X[c + 1] - 18, y + 16);
    g.stroke();
    g.fillStyle = '#a3271d';
    g.font = 'italic 700 34px "PT Serif", serif';
    g.save();
    g.translate((X[c] + X[c + 1]) / 2, y + row + 30);
    g.rotate(-0.05);
    g.fillText('поста нет!', 0, 0);
    g.restore();
    g.font = 'italic 700 30px "PT Serif", serif';
    g.fillText('сегодня →', X[0] + 62, y - 16);
    R.tex.needsUpdate = true;
    R.panes.forEach((m, i) => {
      if (i === quiet) m.color.setRGB(0.05, 0.065, 0.08);
      else m.color.setRGB(1.5, 1.12, 0.66);
    });
  }
  update(dt: number, s: GameSession, cam: THREE.Camera): void {
    const R = s.rule,
      p = cam.position;
    this.drive(dt, s);
    if (this.roster && R instanceof Archive && this.roster.drawn !== R.quiet) this.drawRoster(R.quiet);
    if (R instanceof Valve) {
      let inside = 0;
      this.clouds.forEach((c, i) => {
        const q = R.clouds[i];
        c.set(q?.x ?? 0, q ? this.L.b.col.height(q.x, q.z) : 0, q?.z ?? 0, q ? R.dens(q) : 0);
        if (q) inside = Math.max(inside, R.dens(q) * (1 - smooth(STEAM.r * 0.62, STEAM.r * 1.05, Math.hypot(q.x - p.x, q.z - p.z))));
      });
      // Mitten im Dampf reicht der Blick nur noch wenige Schritte, genau wie der des Beamten
      this.shared.uFogD.value = this.fogD + inside * 0.34;
      this.shared.uFogC.value.copy(this.fogC).lerp(STEAM_C, inside * 0.8);
    }
    const B = R instanceof Sweep ? R : R instanceof Archive ? R.beamRule : null;
    if (B && this.spot) {
      let near = 0,
        nd = 1e9;
      // Eine Mauer im Weg haelt das Licht auf: Was hell ist, ist auch wirklich einsehbar
      if ((this.shadeT -= dt) <= 0) {
        this.shadeT = 0.15;
        const col = this.L.b.col;
        this.beams.forEach((v, i) => {
          const q = B.beam(i);
          let n = 0;
          for (const [a, b] of SAMPLES) {
            const x = q.x + a * q.r,
              z = q.z + b * q.r;
            if (col.los(q.src[0], q.src[1], q.src[2], x, col.ground(x, z, 12, 0).y + 1.3, z)) n++;
          }
          v.open = n / SAMPLES.length;
        });
      }
      this.beams.forEach((v, i) => {
        const q = B.beam(i),
          y = this.L.b.col.ground(q.x, q.z, 12, 0).y,
          d = Math.hypot(q.x - p.x, q.z - p.z);
        if (d < nd) {
          nd = d;
          near = i;
        }
        V.set(q.src[0], q.src[1], q.src[2]);
        W.set(q.x, y, q.z).sub(V);
        const len = W.length();
        v.cone.position.copy(V);
        v.cone.scale.set(q.r, len, q.r);
        v.cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), W.normalize());
        v.k = damp(v.k, v.open, 5, dt);
        // Steht man im Kegel, waere jede Flaeche darin ein Schleier vor den Augen: dann traegt nur der Boden das Licht
        const axis = Math.hypot(q.x - p.x, q.z - p.z);
        v.mat.uniforms.k.value = (0.35 + 0.65 * v.k) * 0.19 * (0.12 + 0.88 * smooth(q.r * 0.7, q.r * 1.9, axis));
        v.dm.opacity = v.k * 0.26;
        v.disc.position.set(q.x, y + 0.05, q.z);
        v.disc.scale.setScalar(q.r * 1.12);
      });
      const q = B.beam(near),
        y = this.L.b.col.ground(q.x, q.z, 12, 0).y,
        len = Math.hypot(q.x - q.src[0], y - q.src[1], q.z - q.src[2]);
      this.spot.position.set(...q.src);
      this.spot.target.position.set(q.x, y, q.z);
      this.spot.target.updateMatrixWorld();
      this.spot.angle = Math.atan2(q.r * 1.05, len);
      this.spot.distance = len * 1.6;
      this.spot.intensity = 150 * this.beams[near].k;
    }
    if (R instanceof Buran && this.flag && this.flagM) {
      const q = R.weather(),
        out = s.player.zone === 0;
      // Dieselben Werte, mit denen der Beamte sieht: Was der Sturm ihm nimmt, nimmt er auch dem Spieler
      this.shared.uFogD.value = this.fogD * (1 + (out ? 0.55 * Math.max(0, q.w - 0.16) + 4 * q.s : 0.3 * q.s));
      this.shared.uHide.value = Math.min(1, 0.55 * Math.max(0, q.w - 0.16) + 1.1 * q.s);
      this.lv.gale(dt, 0.26 + 0.4 * q.w + 0.34 * q.s, 1 + 1.1 * q.w + 1.5 * q.s, q.w < 0.2 ? 0 : 1.1 * q.w + 5.5 * q.s);
      this.flagK = damp(this.flagK, out ? smooth(0.3, 1, q.w) * (0.55 + 0.45 * q.s) : 0, 1.6, dt);
      this.flagM.uniforms.k.value = this.flagK;
      this.flag.visible = this.flagK > 0.02;
      const cx = Math.round(p.x / 7),
        cz = Math.round(p.z / 7),
        key = cx + ',' + cz;
      if (this.flag.visible && key !== this.cell) {
        // Streifen stehen fest in der Welt, sonst wanderten sie mit dem Blick
        this.cell = key;
        const M = new THREE.Matrix4();
        for (let i = 0; i < this.flag.count; i++) {
          const x = (cx + (i % 3) - 1) * 7,
            z = (cz + (Math.floor(i / 3) % 3) - 1) * 7;
          this.flag.setMatrixAt(i, M.makeTranslation(x, this.L.b.col.height(x, z), z));
        }
        this.flag.instanceMatrix.needsUpdate = true;
      }
    }
    if (R instanceof Closed && this.booms.length)
      this.booms.forEach((q, i) => {
        const down = R.on.includes(i),
          soon = R.due === i;
        q.a = damp(q.a, down ? 0 : 1, 2.6, dt);
        for (const m of q.arms) m.rotation.z = -m.userData.s * q.a * 1.42;
        // Angekuendigt blinkt die Stelle, besetzt leuchtet sie ruhig
        const on = down ? 1 : soon ? (Math.sin(s.time * 7) > 0 ? 1 : 0.08) : 0.05;
        q.lamp.color.setRGB(3.4 * on + 0.1, 0.42 * on + 0.03, 0.2 * on + 0.02);
      });
    if (R instanceof Gusts && this.flag && this.flagM) {
      const q = R.phase(),
        on = q.f === 'sign' || (q.f === 'dark' && q.u < 7);
      this.flagK = damp(this.flagK, on ? 1 : 0, on ? 2.4 : 1.2, dt);
      this.flagM.uniforms.k.value = this.flagK;
      this.flag.visible = this.flagK > 0.02;
      if (on) {
        const L = this.L.b.lamps
          .filter((l) => l.group === 'gust' + q.g)
          .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
        if (L[0] && this.flagAt[0] !== L[0]) {
          this.flagAt = L.slice(0, 4);
          const M = new THREE.Matrix4();
          for (let i = 0; i < this.flag.count; i++) {
            const l = this.flagAt[i % this.flagAt.length];
            this.flag.setMatrixAt(i, M.makeTranslation(l.x, this.L.b.baseH(l.x, l.z), l.z));
          }
          this.flag.instanceMatrix.needsUpdate = true;
        }
      } else if (this.flagK < 0.03) this.flagAt = [];
    }
  }
  /** Linienbus der Schicht */
  private bus: Vehicle | null = null;
  private busT = 0;
  private drive(dt: number, s: GameSession): void {
    const B = s.rule instanceof Crowd ? s.rule.bus : null;
    if (!B) return;
    if (!this.bus) return;
    this.bus.root.visible = B.active;
    if (!B.active) return;
    this.busT += dt;
    this.bus.update(dt, this.busT, B.pose(), (x, z) => this.L.b.baseH(x, z));
  }
  dispose(): void {
    this.bus?.dispose();
    this.res.forEach((r) => r.dispose());
    this.root.clear();
  }
}
