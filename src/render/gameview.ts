import * as THREE from 'three';
import type { BuiltLevel } from '../levels/types';
import { CAPTURE_TIME, type GameSession } from '../gameplay/session';
import { angDiff, clamp, damp, lerp, smooth } from '../engine/math';
import type { Assets } from './assets';
import type { Quality } from './quality';
import { Character, MilitiaView, PlayerBody } from './characters';
import { LevelView } from './levelview';
import type { Pipeline } from './pipeline';
import { radial } from './atlas';
import { SAFE } from './glsl';

export interface ViewSettings {
  fov: number;
  headBob: number;
  shake: number;
  glitch: number;
  scare: number;
  /** 0 = aus */ grain: number;
  /** Weniger Lichtblitze */ calm: boolean;
  vignette: boolean;
  bloom: boolean;
  retro: boolean;
  gamma: number;
}
const F = new THREE.Vector3(),
  V = new THREE.Vector3(),
  W = new THREE.Vector3(),
  E = new THREE.Euler(0, 0, 0, 'YXZ');
export const INTRO_TIME = 7.4;
/** Kamera, Figuren, Taschenlampe und Inszenierungen (Intro, Schrank, Capture). */
export class GameView {
  readonly scene = new THREE.Scene();
  readonly cam = new THREE.PerspectiveCamera(75, 16 / 9, 0.055, 260);
  readonly level: LevelView;
  body!: PlayerBody;
  enemy!: MilitiaView;
  readonly spot = new THREE.SpotLight(0xffe9c4, 0, 34, 0.54, 0.7, 1.0);
  private fill = new THREE.PointLight(0xffe2b8, 0, 3.4, 1.6);
  private scareL = new THREE.SpotLight(0xdfe8ff, 0, 4, 0.46, 0.9, 1.2);
  private beam: THREE.Mesh;
  private beamM: THREE.ShaderMaterial;
  private lampI = 0;
  private flashV = 0;
  private capYaw = 0;
  private capPitch = 0;
  private capFrom = new THREE.Vector3();
  private capStarted = false;
  private reach = 0;
  private kick = 0;
  glitch = 0;
  private roll = 0;
  private flash = { p: new THREE.Vector3(), d: new THREE.Vector3(0, 0, -1), i: 0 };
  private left = false;
  private chars: Character[] = [];
  private cookie: THREE.Texture;
  t = 0;
  constructor(
    readonly L: BuiltLevel,
    q: Quality,
    private A: Assets,
    private pipe: Pipeline,
    renderer: THREE.WebGLRenderer,
    public set: ViewSettings,
  ) {
    this.level = new LevelView(L, q, A, renderer);
    this.scene.add(this.level.root, this.spot, this.spot.target, this.fill, this.scareL, this.scareL.target);
    const e = L.def.env;
    this.scene.background = new THREE.Color(...e.fog);
    this.cookie = radial(256, [
      [0, '#e8e2d4'],
      [0.2, '#e4ddcf'],
      [0.36, '#c9c2b5'],
      [0.44, '#b9b2a6'],
      [0.5, '#a49d91'],
      [0.78, '#6e685f'],
      [0.93, '#2c2a26'],
      [1, '#000'],
    ]);
    if (q.shadow > 512 || q.detail > 0) this.spot.map = this.cookie;
    this.spot.castShadow = true;
    this.spot.shadow.mapSize.setScalar(q.shadow);
    this.spot.shadow.camera.near = 0.35;
    this.spot.shadow.camera.far = 30;
    this.spot.shadow.bias = -0.0008;
    this.spot.shadow.normalBias = 0.025;
    this.spot.shadow.radius = 2.4;
    this.beamM = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { k: { value: 0 }, fd: this.level.shared.uFogD },
      vertexShader:
        'varying float h; varying vec3 n; varying vec3 v; void main(){ h = -position.y; vec4 w = modelMatrix * vec4(position, 1.0); n = normalize(mat3(modelMatrix) * vec3(position.x, 0.0, position.z)); v = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader:
        SAFE +
        'varying float h; varying vec3 n; varying vec3 v; uniform float k, fd; void main(){ float r = clamp(1.0 - h, 0.0, 1.0), e = pow(clamp(abs(dot(dir(n), dir(v))), 0.0, 1.0), 2.2); gl_FragColor = vec4(fin(vec3(1.0, 0.9, 0.7) * e * k * pow(r, 1.6) * smoothstep(0.02, 0.10, h)), 1.0); }',
    });
    const g = new THREE.CylinderGeometry(0.02, 1, 1, 24, 1, true);
    g.translate(0, -0.5, 0);
    this.beam = new THREE.Mesh(g, this.beamM);
    this.beam.scale.set(3.1, 7.5, 3.1);
    this.beam.frustumCulled = false;
    this.beam.renderOrder = 7;
    this.scene.add(this.beam);
  }
  async load(): Promise<void> {
    const q = this.level.q,
      [, c, m] = await Promise.all([
        this.level.build(),
        Character.load(this.A, 'citizen', this.level.shared, q),
        Character.load(this.A, 'militia', this.level.shared, q),
      ]);
    this.chars = [c, m];
    this.scene.environment = this.level.env;
    this.scene.environmentIntensity = 0.35;
    this.body = new PlayerBody(c);
    this.enemy = new MilitiaView(m);
    this.scene.add(c.root, m.root);
  }
  private prev = { x: 0, y: 0, z: 0, bob: 0, ex: 0, ey: 0, ez: 0, eyaw: 0 };
  /** Vor jedem Simulationsschritt aufrufen: merkt den Stand fuer die Zwischenbildberechnung. */
  snap(s: GameSession): void {
    const p = s.player,
      e = s.enemy;
    Object.assign(this.prev, { x: p.x, y: p.vy, z: p.z, bob: p.bob, ex: e.x, ey: e.y, ez: e.z, eyaw: e.yaw });
  }
  /**
   * Zeichnet zwischen zwei Simulationsschritten (60 Hz) weich, auch auf 120-Hz-Anzeigen. Der noch nicht verarbeitete
   * Mausblick wird sofort gezeigt. Setzt die Werte nur fuer die Dauer von `draw`; die Simulation bleibt unberuehrt.
   */
  between(s: GameSession, a: number, look: readonly [number, number], draw: () => void): void {
    const p = s.player,
      e = s.enemy,
      q = this.prev,
      P = { x: p.x, vy: p.vy, z: p.z, bob: p.bob, yaw: p.yaw, pitch: p.pitch },
      Q = { x: e.x, y: e.y, z: e.z, yaw: e.yaw };
    if (Math.hypot(p.x - q.x, p.z - q.z) < 0.6 && Math.abs(p.vy - q.y) < 0.6) {
      p.x = lerp(q.x, p.x, a);
      p.vy = lerp(q.y, p.vy, a);
      p.z = lerp(q.z, p.z, a);
      p.bob = lerp(q.bob, p.bob, a);
    }
    if (Math.hypot(e.x - q.ex, e.z - q.ez) < 0.6) {
      e.x = lerp(q.ex, e.x, a);
      e.y = lerp(q.ey, e.y, a);
      e.z = lerp(q.ez, e.z, a);
      e.yaw = q.eyaw + angDiff(q.eyaw, e.yaw) * a;
    }
    if (s.hidden < 0) p.look(look[0], look[1]);
    try {
      draw();
    } finally {
      Object.assign(p, P);
      Object.assign(e, Q);
    }
  }
  attach(s: GameSession): void {
    this.snap(s);
    s.bus.on('stun', () => {
      this.flashV = 1;
      this.kick = 0.5;
    });
    s.bus.on('collect', () => {
      this.reach = 1;
    });
    s.bus.on('look', (e) => {
      this.glitch = Math.max(this.glitch, 0.75 * e.k);
    });
    s.bus.on('step', (e) => {
      this.left = !this.left;
      if (e.surface === 'snow') this.level.footprint(s.player.x, s.player.y, s.player.z, s.player.yaw, this.left);
    });
    s.bus.on('enemyStep', (e) => {
      this.left = !this.left;
      if (e.surface === 'snow') this.level.footprint(e.x, e.y, e.z, s.enemy.yaw, this.left);
    });
    s.bus.on('fx', ({ fx }) => {
      if (fx.type === 'glitch') this.glitch = Math.max(this.glitch, fx.amt);
    });
    this.capStarted = false;
    this.body.setFirstPerson(true);
  }
  aspect(w: number, h: number): void {
    this.cam.aspect = w / Math.max(1, h);
  }
  /** Ein Bild; Zwischenstaende liefert between(). */
  update(dt: number, s: GameSession, o: { map: boolean; intro: number; paused: boolean }): void {
    this.t += dt;
    const p = s.player,
      cam = this.cam,
      st = this.set,
      T = this.pipe.p;
    this.reach = damp(this.reach, 0, 3.2, dt);
    this.kick = damp(this.kick, 0, 7, dt);
    this.glitch = damp(this.glitch, 0, 1.5, dt);
    let fov = st.fov;
    if (s.state === 'capture' || s.state === 'gameover') this.capture(dt, s);
    else if (o.intro > 0 && o.intro < 1) {
      this.intro(o.intro, s);
      fov = lerp(48, st.fov, smooth(0.62, 1, o.intro));
    } else {
      this.body.setFirstPerson(true);
      const bob = st.headBob * Math.min(1, p.speed / 2.6),
        run = p.sprinting ? 1.7 : 1,
        by = -Math.abs(Math.sin(p.bob)) * 0.034 * bob * run,
        bx = Math.sin(p.bob) * 0.014 * bob * run;
      let x = p.x + Math.cos(p.yaw) * bx,
        y = p.vy + p.eyeH + by,
        z = p.z - Math.sin(p.yaw) * bx,
        yaw = p.yaw,
        pitch = p.pitch;
      const roll = Math.sin(p.bob) * 0.0035 * bob * run;
      if (s.hidden >= 0) {
        const l = this.L.b.lockers[s.hidden],
          sx = Math.sin(l.yaw),
          cz = Math.cos(l.yaw),
          ix = l.x - sx * 0.02,
          iz = l.z - cz * 0.02,
          iy = l.y + 1.6;
        if (s.lockerPhase === 'enter') {
          const k = smooth(0, 0.55, s.lockerT),
            f = s.lockerFrom,
            a = Math.sin(k * Math.PI) * 0.35;
          x = lerp(f.x, ix, k) + sx * a;
          z = lerp(f.z, iz, k) + cz * a;
          y = lerp(f.y + 1.64, iy, k);
          yaw = f.yaw + angDiff(f.yaw, l.yaw + Math.PI) * smooth(0.1, 0.75, s.lockerT);
          pitch = f.pitch * (1 - k);
        } else if (s.lockerPhase === 'exit') {
          const k = smooth(0, 0.45, s.lockerT);
          x = ix + sx * 0.82 * k;
          z = iz + cz * 0.82 * k;
          y = iy;
        } else {
          x = ix;
          y = iy + Math.sin(this.t * 1.5) * 0.004;
          z = iz;
        }
      }
      const sh = st.shake * s.threat * (s.enemy.state === 'CHASE' ? 0.0035 : 0.001) + this.kick * 0.02 * st.shake;
      cam.position.set(x, y, z);
      E.set(pitch + Math.sin(this.t * 31) * sh, yaw + Math.sin(this.t * 27.3) * sh, roll + this.roll);
      cam.quaternion.setFromEuler(E);
      fov += (p.sprinting ? 4 : 0) * st.headBob;
      this.body.update(dt, p, cam, {
        map: o.map,
        lightOn: s.light.on && s.lampOut <= 0,
        hidden: s.hidden >= 0,
        t: this.t,
        reach: this.reach,
      });
      this.enemy.update(dt, s.enemy, this.t);
    }
    cam.fov = damp(cam.fov, fov, 8, dt);
    cam.near = s.hidden >= 0 ? 0.03 : 0.055;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    this.torch(dt, s, o.intro > 0 && o.intro < 1);
    const e = this.L.def.env;
    T.t = this.t;
    T.sat = e.sat;
    T.gain = e.gain;
    T.tint.setRGB(...e.tint);
    T.grain = st.grain;
    T.vignette = st.vignette ? 1 : 0.25;
    T.bloom = st.bloom ? 1 : 0;
    T.chroma = 0.5;
    T.retro = st.retro ? 1 : 0;
    T.gamma = st.gamma;
    T.glitch = this.glitch * st.glitch + (s.canSee && s.enemy.dist(p) < 9 && s.stage >= 2 ? 0.16 * st.glitch : 0);
    T.danger = s.threat > 0.4 ? smooth(0.4, 1, s.threat) * 0.9 : 0;
    T.fade = 0;
    if (s.state === 'capture') {
      // Umgebung versinkt, nur das Gesicht bleibt im Licht von unten
      T.gain *= lerp(1, 0.5, smooth(0.02, 0.16, s.captureT / CAPTURE_TIME));
      T.danger = 0.75;
    }
    if (s.state === 'capture') T.fade = smooth(CAPTURE_TIME * 0.6, CAPTURE_TIME * 0.94, s.captureT);
    if (s.state === 'gameover') T.fade = 1;
    this.level.update(dt, this.t, s, cam, this.pipe.h, this.flash);
  }
  private torch(dt: number, s: GameSession, intro: boolean): void {
    const on = s.light.on && s.lampOut <= 0 && s.state === 'playing',
      cam = this.cam,
      low = s.light.energy < 12 && on ? (Math.sin(this.t * 23) + Math.sin(this.t * 7.1) > -0.9 ? 0.75 : 0.25) : 1;
    this.lampI = damp(this.lampI, on ? low : 0, on ? 26 : 34, dt);
    this.flashV = damp(this.flashV, 0, 6.5, dt);
    const L = this.body.lens(V);
    if (intro) {
      this.lampI = 1;
      W.set(-Math.sin(s.player.yaw), -0.16, -Math.cos(s.player.yaw)).normalize();
    } else W.set(0, 0, -1).applyQuaternion(cam.quaternion);
    this.spot.position.copy(L);
    const c = intro ? F.copy(L).addScaledVector(W, 8) : F.copy(cam.position).addScaledVector(W, 9);
    this.spot.target.position.copy(c);
    this.spot.target.updateMatrixWorld();
    let near = this.focusDist(cam.position, W);
    // Die Figur steht nicht in der Kollisionswelt: im Lichtkegel zaehlt ihr eigener Abstand
    if (s.enemy.visible && !intro) {
      const ex = s.enemy.x - cam.position.x,
        ez = s.enemy.z - cam.position.z,
        ed = Math.hypot(ex, ez);
      if (ed < near && (ex * W.x + ez * W.z) / Math.max(ed, 0.01) > 0.9) near = ed;
    }
    this.adapt = damp(this.adapt, clamp((near / 6.5) ** 1.6, 0.06, 1), 9, dt);
    const I = this.lampI + this.flashV * 1.9;
    this.spot.intensity = I * 62 * this.adapt;
    this.spot.visible = I > 0.002;
    this.fill.position.copy(L).addScaledVector(W, 0.25);
    this.fill.intensity = I * 0.22;
    W.copy(c).sub(L).normalize();
    this.beam.position.copy(L);
    this.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), W);
    this.beamM.uniforms.k.value = (this.lampI + this.flashV * 0.8) * 0.035 * (0.6 + this.L.def.env.fogDensity * 20);
    this.beam.visible = I > 0.01;
    this.flash.p.copy(L);
    this.flash.d.copy(W);
    this.flash.i = I * 2.4;
    if (s.state !== 'capture') this.scareL.intensity = 0;
  }
  private adapt = 1;
  /** Entfernung zur angeleuchteten Flaeche (grob): verhindert Ueberstrahlen naher Waende und Plakate. */
  private focusDist(p: THREE.Vector3, d: THREE.Vector3): number {
    const c = this.L.b.col;
    let a = 0,
      b = 9;
    for (let i = 0; i < 6; i++) {
      const m = (a + b) / 2,
        x = p.x + d.x * m,
        y = p.y + d.y * m,
        z = p.z + d.z * m;
      if (c.los(p.x, p.y, p.z, x, y, z, '', false) && !(y < c.height(x, z) && p.y > c.height(p.x, p.z))) a = m;
      else b = m;
    }
    return a;
  }
  /** 7,4 s: Orbit um die Figur, Blick ueber Hof und Fassade, dann Fahrt in die Augen. */
  private intro(u: number, s: GameSession): void {
    const p = s.player,
      b = this.body,
      cam = this.cam;
    b.setFirstPerson(false);
    b.c.showHead(u < 0.93);
    b.update(1 / 60, p, null, { map: false, lightOn: true, hidden: false, t: this.t, reach: 0 });
    const eye = V.set(p.x, p.vy + p.eyeH, p.z),
      k = smooth(0, 0.7, u),
      a = p.yaw + Math.PI + 0.75 - k * 3.25,
      r = lerp(2.5, 1.75, smooth(0, 0.45, u));
    const px = p.x + Math.sin(a) * r,
      pz = p.z + Math.cos(a) * r,
      py = p.vy + lerp(1.05, 1.95, smooth(0.05, 0.65, u));
    const c = this.L.b.col,
      hit = c.resolve(px, pz, 0.25, p.vy + 0.6, 1.4);
    const m = smooth(0.66, 0.985, u);
    cam.position.set(lerp(hit.x, eye.x, m), lerp(py, eye.y, m), lerp(hit.z, eye.z, m));
    const look = W.set(p.x, p.vy + lerp(1.15, 1.5, k), p.z),
      fw = F.set(p.x - Math.sin(p.yaw) * 6, eye.y + Math.sin(p.pitch) * 6, p.z - Math.cos(p.yaw) * 6);
    look.lerp(fw, smooth(0.5, 0.86, u));
    const mm = new THREE.Matrix4().lookAt(cam.position, look, cam.up);
    cam.quaternion.setFromRotationMatrix(mm);
    if (u > 0.93) {
      E.set(p.pitch, p.yaw, 0);
      cam.quaternion.slerp(new THREE.Quaternion().setFromEuler(E), smooth(0.93, 1, u));
    }
    this.enemy.update(1 / 60, s.enemy, this.t);
  }
  /** Fataler Schreckmoment: herumgerissen, Gesicht im Licht, ~2 s bis zur Dunkelheit. */
  private capture(dt: number, s: GameSession): void {
    const p = s.player,
      E2 = s.enemy,
      cam = this.cam,
      u = s.captureT / CAPTURE_TIME;
    if (!this.capStarted) {
      this.capStarted = true;
      this.capFrom.copy(cam.position);
      E.setFromQuaternion(cam.quaternion, 'YXZ');
      this.capYaw = E.y;
      this.capPitch = E.x;
    }
    const hid = s.captureKind === 'locker',
      to = hid ? this.L.b.lockers[E2.lockerId >= 0 ? E2.lockerId : 0].yaw + Math.PI : Math.atan2(-(E2.x - p.x), -(E2.z - p.z)),
      k = smooth(0, hid ? 0.05 : 0.16, u),
      sc = this.set.scare,
      sh = this.set.shake * sc;
    const yaw = this.capYaw + angDiff(this.capYaw, to) * k,
      pitch = lerp(this.capPitch, 0.02, k);
    const j = (Math.sin(this.t * 71) + Math.sin(this.t * 53.7)) * 0.008 * sh * (1 - smooth(0.4, 0.8, u));
    cam.position.copy(this.capFrom);
    cam.position.y -= smooth(0.45, 1, u) * 0.35;
    E.set(pitch + j, yaw + j * 0.8, Math.sin(this.t * 41) * 0.03 * sh + smooth(0.4, 1, u) * 0.35);
    cam.quaternion.setFromEuler(E);
    this.body.c.root.visible = false;
    F.set(0, 0, -1).applyQuaternion(cam.quaternion);
    if (u < 0.05 && !hid) this.enemy.update(dt, E2, this.t);
    else this.enemy.capture(dt, clamp((u - 0.04) / 0.9, 0, 1) * (0.55 + 0.45 * sc), cam.position, F, j * 40, E2.p.knife);
    cam.updateMatrixWorld();
    V.set(0.07, -0.34, 0.05).applyQuaternion(cam.quaternion).add(cam.position);
    this.scareL.position.copy(V);
    this.scareL.target.position.copy(cam.position).addScaledVector(F, 0.5);
    this.scareL.target.updateMatrixWorld();
    this.scareL.intensity = 5.5 * smooth(0.05, 0.12, u) * (0.75 + 0.25 * Math.sin(this.t * 47)) * (0.5 + 0.5 * sc);
    this.glitch = Math.max(this.glitch, 0.55 * this.set.glitch * (1 - u));
  }
  /** Menuekamera: ruhige Fahrt vor echter Levelkulisse. */
  menu(dt: number, t: number, still: boolean, at: { x: number; y: number; z: number; lx: number; ly: number; lz: number }): void {
    this.t += dt;
    const a = still ? 0 : t * 0.045,
      cam = this.cam;
    cam.position.set(at.x + Math.sin(a) * 1.6, at.y + Math.sin(a * 1.7) * 0.18, at.z + Math.cos(a * 0.8) * 0.9);
    cam.lookAt(at.lx + Math.sin(a * 0.7) * 1.4, at.ly, at.lz);
    cam.fov = 52;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    this.spot.visible = this.beam.visible = false;
    this.flash.i = 0;
    if (this.body) this.body.c.root.visible = false;
    const T = this.pipe.p,
      e = this.L.def.env;
    T.t = this.t;
    T.sat = e.sat;
    T.gain = e.gain * 1.05;
    T.tint.setRGB(...e.tint);
    T.grain = this.set.grain;
    T.vignette = 1;
    T.bloom = this.set.bloom ? 1.1 : 0;
    T.chroma = 0.6;
    T.glitch = 0;
    T.danger = 0;
    T.retro = 0;
    T.gamma = this.set.gamma;
    T.fade = 0;
    this.level.update(dt, this.t, null, cam, this.pipe.h, this.flash);
  }
  render(): void {
    this.pipe.render(this.scene, this.cam);
  }
  dispose(): void {
    // Alles, was nicht aus dem Modellspeicher stammt, gehoert dieser Szene (Skelette, Niederschlag, Handrequisiten).
    this.scene.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (m.skeleton) m.skeleton.dispose();
      if (m.geometry && !m.geometry.userData.cached) m.geometry.dispose();
      if (m.material) for (const q of [m.material].flat()) if (!q.userData.cached) q.dispose();
      const l = o as THREE.SpotLight;
      if (l.isLight && l.castShadow) l.shadow.dispose();
    });
    this.chars.forEach((c) => c.dispose());
    this.level.dispose();
    this.cookie.dispose();
    this.beamM.dispose();
    this.beam.geometry.dispose();
    this.scene.clear();
  }
}
