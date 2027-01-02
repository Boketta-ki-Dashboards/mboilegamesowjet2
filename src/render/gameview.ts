import { FilmView } from './film';
import { pose, type Flight } from '../gameplay/flights';
import { Vehicle } from './vehicle';
import { MissionView } from './missionview';
import { MenuFilm } from './menufilm';
import { DAILY_ACT } from '../gameplay/things';
import { Mirrors } from './mirror';
import { along, locate, RIDE, SHOT } from '../gameplay/film';
import { HIT_TIME } from '../enemies/phantom';
import * as THREE from 'three';
import type { BuiltLevel } from '../levels/types';
import { CLASH } from '../gameplay/folk';
import { CLOSET_GHOST, SHOCK } from '../gameplay/spirits';
import { FpHands } from './hands';
import { CAPTURE_TIME, type GameSession } from '../gameplay/session';
import { angDiff, clamp, damp, lerp, smooth } from '../engine/math';
import type { Assets } from './assets';
import type { Quality } from './quality';
import { Character, MilitiaView, PlayerBody } from './characters';
import { castLayers, LAYER, LevelView } from './levelview';
import { HauntView } from './haunt';
import { RuleView } from './effects';
import { SackView } from './sackview';
import { trackLife } from '../gameplay/rules';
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
  /** Anhaenger an der Lampe und Handschuhe; leer = nichts */ charm: string;
  glove: string;
  /** Weniger Lichtblitze */ calm: boolean;
  vignette: boolean;
  bloom: boolean;
  retro: boolean;
  gamma: number;
}
/** Welche Figur den Gegner spielt; die Kleidung stellt MilitiaView ein. */
const GUISE = {
  militia: 'militia',
  porter: 'man',
  lineman: 'worker',
  inspector: 'man',
  overseer: 'worker',
  police: 'militia',
  tracker: 'man',
  guard: 'worker',
  unknown: 'worker',
} as const;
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
  /** Je Gegner eine Figur; `enemy` ist die des gerade wichtigsten */ private views: MilitiaView[] = [];
  private get enemy(): MilitiaView {
    return this.views[Math.max(0, this.of ? this.of.foes.indexOf(this.of.enemy) : 0)] ?? this.views[0];
  }
  private of: GameSession | null = null;
  private mission: MissionView | null = null;
  private mirrors: Mirrors | null = null;
  readonly haunt: HauntView;
  readonly rules: RuleView;
  private hitV = 0;
  private hitT = 99;
  private sharp = 0;
  /** Nachwirkung eines Geisterschocks 0..1 */ private shock = 0;
  private lid = 0;
  private lidT = 0.16;
  private aimless = 0;
  readonly spot = new THREE.SpotLight(0xffe9c4, 0, 34, 0.54, 0.7, 1.0);
  private fill = new THREE.PointLight(0xffe2b8, 0, 3.4, 1.6);
  private scareL = new THREE.SpotLight(0xdfe8ff, 0, 4, 0.46, 0.9, 1.2);
  private beam: THREE.Mesh;
  private beamM: THREE.ShaderMaterial;
  private lampI = 0;
  private edge = 0;
  private flashV = 0;
  private capYaw = 0;
  private capPitch = 0;
  private capFrom = new THREE.Vector3();
  private capStarted = false;
  private reach = 0;
  private gripK = 0;
  private shoveK = 0;
  /** Haende und Lampe der Ich-Sicht */ hands!: FpHands;
  /** Abgelegtes, Geworfenes, Knall */ private sack!: SackView;
  private handsWere = false;
  /** Griff an Tuer oder Schrank, klingt ab */ private handle = 0;
  /** Freier Raum vor der Kamera */ private nearD = 9;
  /** Stoss mit beiden Armen beim Kontern, faellt schnell ab */ private thrust = 0;
  private leapK = 0;
  private tug = 0;
  /** Seite des letzten Rucks */ private tugS = 1;
  private kick = 0;
  glitch = 0;
  private roll = 0;
  private flash = { p: new THREE.Vector3(), d: new THREE.Vector3(0, 0, -1), i: 0 };
  private left = false;
  private chars: Character[] = [];
  private cookie: THREE.Texture;
  /** Fahrzeuge der Abfahrt: eines je Ausgang */ private readonly films: FilmView[];
  get film(): FilmView {
    return this.films[this.of?.way ?? 0] ?? this.films[0];
  }
  t = 0;
  constructor(
    readonly L: BuiltLevel,
    private quality: Quality,
    private A: Assets,
    private pipe: Pipeline,
    renderer: THREE.WebGLRenderer,
    public set: ViewSettings,
  ) {
    const q = quality;
    this.level = new LevelView(L, q, A, renderer);
    this.scene.add(this.level.root, this.spot, this.spot.target, this.fill, this.scareL, this.scareL.target);
    this.haunt = new HauntView(L, this.level, q);
    this.rules = new RuleView(L, this.level, q);
    this.films = [L.def.night.film, ...(L.def.night.film2 ? [L.def.night.film2] : [])].map((f) => new FilmView(L, this.level, f));
    this.scene.add(this.haunt.root, this.rules.root, ...this.films.map((f) => f.root));
    if (L.def.mission || L.b.devices.some((d) => DAILY_ACT.has(d.kind))) {
      this.mission = new MissionView(this.level);
      this.scene.add(this.mission.root);
    }
    const M = L.def.night.mirrors;
    if (M) {
      this.mirrors = new Mirrors(M, this.level.shared, q, {
        before: () => {
          this.level.outside(false);
          this.body.c.showHead(true);
          this.body.arms(true);
          this.handsWere = this.hands.root.visible;
          this.hands.visible = false;
        },
        after: () => {
          this.level.outside(true);
          this.body.c.showHead(false);
          this.body.arms(false);
          this.hands.visible = this.handsWere;
        },
      });
      this.scene.add(this.mirrors.root);
    }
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
      n = this.L.def.night,
      look = GUISE[n.guise ?? 'militia'],
      [, c, m, m2] = await Promise.all([
        this.level.build(),
        Character.load(this.A, 'citizen', this.level.shared, q),
        Character.load(this.A, look, this.level.shared, q),
        n.pair ? Character.load(this.A, n.guise2 ? GUISE[n.guise2] : look, this.level.shared, q) : null,
        this.haunt.load(this.A),
      ]);
    this.chars = m2 ? [c, m, m2] : [c, m];
    this.scene.environment = this.level.env;
    this.scene.environmentIntensity = 0.35;
    this.body = new PlayerBody(c);
    // Der eigene Mantel hat fast 40.000 Dreiecke, immer im Bild; die feine Fassung weicht unter drei Millimeter ab
    c.setForm(1);
    this.hands = new FpHands(this.level.shared, c.room);
    this.hands.visible = false;
    this.scene.add(this.hands.root);
    this.sack = new SackView(this.level.shared, c.room);
    this.hands.setThing(this.sack.mat);
    this.scene.add(this.sack.root);
    this.views = this.chars.slice(1).map((k, i) => new MilitiaView(k, (i ? n.guise2 : undefined) ?? n.guise ?? 'militia'));
    this.scene.add(...this.chars.map((k) => k.root));
    // Bewegte Figuren gehoeren nur in den Lampenschatten: Der Mondschatten wird selten erneuert, dort blieben sie stehen
    this.spot.shadow.camera.layers.set(LAYER.lamp);
    for (const k of [...this.chars, ...this.haunt.actors]) castLayers(k.root, () => false);
    castLayers(this.scene, (o) => this.level.moonlit(o));
  }
  private prevG: [number, number, number] = [0, 0, 0];
  private prevC = new Map<number, [number, number, number]>();
  private prev = { x: 0, y: 0, z: 0, bob: 0 };
  private prevE: [number, number, number, number][] = [];
  /** Vor jedem Simulationsschritt aufrufen: merkt den Stand fuer die Zwischenbildberechnung. */
  snap(s: GameSession): void {
    const p = s.player;
    this.prevE = s.foes.map((e) => [e.x, e.y, e.z, e.yaw]);
    this.prevG = [s.ghost.x, s.ghost.y, s.ghost.z];
    this.prevC.clear();
    for (const c of s.civ.list) this.prevC.set(c.id, [c.x, c.y, c.z]);
    Object.assign(this.prev, { x: p.x, y: p.vy, z: p.z, bob: p.bob });
  }
  /**
   * Zeichnet zwischen zwei Simulationsschritten (60 Hz) weich, auch auf 120-Hz-Anzeigen. Der noch nicht verarbeitete
   * Mausblick wird sofort gezeigt. Setzt die Werte nur fuer die Dauer von `draw`; die Simulation bleibt unberuehrt.
   */
  between(s: GameSession, a: number, look: readonly [number, number], draw: () => void): void {
    const p = s.player,
      q = this.prev,
      P = { x: p.x, vy: p.vy, z: p.z, bob: p.bob, yaw: p.yaw, pitch: p.pitch },
      Q = s.foes.map((e) => ({ x: e.x, y: e.y, z: e.z, yaw: e.yaw }));
    if (Math.hypot(p.x - q.x, p.z - q.z) < 0.6 && Math.abs(p.vy - q.y) < 0.6) {
      p.x = lerp(q.x, p.x, a);
      p.vy = lerp(q.y, p.vy, a);
      p.z = lerp(q.z, p.z, a);
      p.bob = lerp(q.bob, p.bob, a);
    }
    s.foes.forEach((e, i) => {
      const w = this.prevE[i];
      if (!w || Math.hypot(e.x - w[0], e.z - w[2]) >= 0.6) return;
      e.x = lerp(w[0], e.x, a);
      e.y = lerp(w[1], e.y, a);
      e.z = lerp(w[2], e.z, a);
      e.yaw = w[3] + angDiff(w[3], e.yaw) * a;
    });
    // Geist und Bewohner ebenso; Werte werden danach wiederhergestellt
    const M: [{ x: number; y: number; z: number }, [number, number, number]][] = [];
    for (const [o, w] of [[s.ghost, this.prevG] as const, ...s.civ.list.map((c) => [c, this.prevC.get(c.id)] as const)]) {
      if (!w || Math.hypot(o.x - w[0], o.z - w[2]) > 0.6) continue;
      M.push([o, [o.x, o.y, o.z]]);
      o.x = lerp(w[0], o.x, a);
      o.y = lerp(w[1], o.y, a);
      o.z = lerp(w[2], o.z, a);
    }
    if (s.hidden < 0) p.look(look[0], look[1]);
    try {
      draw();
    } finally {
      Object.assign(p, P);
      s.foes.forEach((e, i) => Object.assign(e, Q[i]));
      for (const [o, w] of M) [o.x, o.y, o.z] = w;
    }
  }
  /** Anhaenger und Handschuhe nach den Einstellungen; auch mitten im Spiel */
  outfit(): void {
    this.body.charm(this.set.charm);
    this.hands.charm(this.set.charm);
    this.hands.glove(this.set.glove);
  }
  attach(s: GameSession): void {
    this.of = s;
    this.level.whole = false;
    this.outfit();
    this.mission?.attach(s);
    const to = s.goal?.plate;
    if (to) this.film.attach(to);
    this.snap(s);
    this.haunt.attach(s);
    castLayers(this.scene, (o) => this.level.moonlit(o));
    this.level.clearPrints();
    // Workuta: eine fremde Spur fuehrt ins Licht und hoert dort auf
    const F = this.L.def.night.foreign;
    if (F && s.stage === 0)
      for (let i = 0, k = 0; i < F.length - 1; i++) {
        const [a, b] = [F[i], F[i + 1]],
          d = Math.hypot(b[0] - a[0], b[1] - a[1]),
          yaw = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]));
        for (let u = 0; u < d; u += 0.72, k++) {
          const x = a[0] + ((b[0] - a[0]) * u) / d,
            z = a[1] + ((b[1] - a[1]) * u) / d;
          this.level.footprint(x, this.L.b.col.height(x, z), z, yaw, k % 2 === 0, 420);
        }
      }
    s.bus.on('track', (e) => this.level.footprint(e.x, e.y, e.z, e.yaw, e.left, 90));
    s.bus.on('scare', () => {
      this.kick = Math.max(this.kick, 0.55);
      this.glitch = Math.max(this.glitch, 0.35);
    });
    s.bus.on('ghost', (e) => {
      if (e.e === 'snap') this.glitch = Math.max(this.glitch, 0.5);
      else if (e.e === 'hit') {
        this.hitV = 1;
        this.hitT = 0;
        this.kick = 1;
      }
    });
    s.bus.on('stun', () => {
      this.flashV = this.set.calm ? 0.45 : 1;
      this.kick = 0.5;
    });
    s.bus.on('collect', () => {
      this.reach = 1;
    });
    this.sack.attach(s);
    s.bus.on('light', () => this.hands.click());
    s.bus.on('beam', (e) => e.k === 'on' && this.hands.click());
    s.bus.on('lightDenied', (e) => (e.why === 'empty' || e.why === 'low') && this.hands.rattle());
    s.bus.on('door', (e) => {
      if (e.by === 'player') this.handle = 1;
    });
    s.bus.on('blink', (e) => {
      this.lid = this.lidT = Math.max(0.12, e.dur);
    });
    s.bus.on('burst', (e) => {
      this.kick = e.hit ? 1 : 0.6;
      this.thrust = 1;
    });
    s.bus.on('topple', (e) => {
      if (e.e !== 'land') return;
      const d = Math.hypot(e.x - s.player.x, e.z - s.player.z);
      this.kick = Math.max(this.kick, 0.9 * Math.max(0, 1 - d / 12));
    });
    s.bus.on('clash', (e) => {
      if (e.e === 'counter') {
        this.thrust = 1;
        this.kick = Math.max(this.kick, 0.35);
      } else if (e.e === 'hit') this.kick = 1;
    });
    s.bus.on('state', (e) => {
      if (e.k === 'tap') {
        this.kick = Math.max(this.kick, 0.4);
        this.tug = Math.max(this.tug, 0.5);
      }
      if (e.k === 'tug' || e.k === 'grab' || e.k === 'free') {
        this.tug = 1;
        this.tugS = -this.tugS;
      }
    });
    s.bus.on('look', (e) => {
      this.glitch = Math.max(this.glitch, 0.75 * e.k);
    });
    s.bus.on('step', (e) => {
      this.left = !this.left;
      if (e.surface === 'snow') this.level.footprint(s.player.x, s.player.y, s.player.z, s.player.yaw, this.left, trackLife(s.player));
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
    // Das wartende Fahrzeug steht hinter dem Ausgang: weiter weg verdeckt es der Nebel, dann wird es nicht gezeichnet
    for (const f of this.films) f.near(p.x, p.z, this.L.def.env.vis);
    this.film.hail(dt, this.t, s.hailed);
    if (o.intro > 0 && o.intro < 1) this.body.dangle(this.t, p.speed);
    this.mission?.update(dt, this.t);
    this.mirrors?.update(cam.position, (x, y, z) => this.level.shows(x, y, z));
    this.level.mirrored = this.mirrors?.any ?? false;
    this.hitV = damp(this.hitV, 0, 2.4, dt);
    this.hitT += dt;
    const G = s.ghost,
      stare = G.state === 'NOTICE' ? smooth(0.1, 1, G.gaze) * 0.8 : G.state === 'SNAP' || G.state === 'RUSH' || G.state === 'HIT' ? 1 : 0;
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
      let roll = Math.sin(p.bob) * 0.0035 * bob * run;
      // Im Griff: Er zieht einen zu sich, jeder Ruck reisst den Kopf zurueck. Beim Schieben geht die Schulter vor
      const B = s.bureau,
        gr = B.grab;
      this.gripK = damp(this.gripK, gr ? 1 : 0, gr ? 14 : 7, dt);
      this.shoveK = damp(this.shoveK, B.shove ? 1 : 0, 12, dt);
      if (this.gripK > 0.01) {
        const calm = st.calm || st.shake < 0.05 ? 0.3 : st.shake,
          pull = gr && gr.held <= 0 ? 0.05 + 0.02 * Math.sin(this.t * 5.1) : 0.02,
          tug = this.tug,
          k = this.gripK * calm;
        x -= Math.sin(yaw) * (pull - tug * 0.085) * k;
        z -= Math.cos(yaw) * (pull - tug * 0.085) * k;
        y -= (0.035 + 0.02 * tug) * this.gripK;
        yaw += (Math.sin(this.t * 3.7) * 0.016 + tug * this.tugS * 0.07) * k;
        pitch += (0.07 * tug + Math.sin(this.t * 4.9) * 0.012) * k;
        roll += (this.tugS * tug * 0.06 + Math.sin(this.t * 2.9) * 0.014) * k;
      }
      this.tug = damp(this.tug, 0, 9, dt);
      this.thrust = damp(this.thrust, 0, 4.5, dt);
      if (this.shoveK > 0.01) {
        roll -= 0.035 * this.shoveK * st.shake;
        pitch -= 0.03 * this.shoveK * st.shake;
      }
      if (this.shock > 0.02) {
        const k = this.shock * (st.calm || st.shake < 0.05 ? 0.25 : st.shake);
        roll += Math.sin(this.t * 1.9) * 0.05 * k;
        yaw += Math.sin(this.t * 1.3 + 1) * 0.03 * k;
        pitch += Math.sin(this.t * 2.3) * 0.02 * k;
      }
      // Sturz: nach vorn kippen, aufschlagen, einen Augenblick am Boden, dann aufstehen
      const fl = s.folk.fall;
      if (fl) {
        const u = fl.t / CLASH.fall,
          low = smooth(0.08, 0.26, u) * (1 - smooth(0.52, 1, u)),
          hit = Math.exp(-(((u - 0.27) / 0.05) ** 2)),
          up = Math.sin(clamp((u - 0.52) / 0.48, 0, 1) * Math.PI),
          calm = st.calm || st.shake < 0.05 ? 0.35 : 0.5 + 0.5 * st.shake;
        y -= low * (p.eyeH - 0.34) - hit * 0.03;
        x -= Math.sin(yaw) * low * 0.42;
        z -= Math.cos(yaw) * low * 0.42;
        pitch += (-0.62 * smooth(0, 0.2, u) * (1 - smooth(0.24, 0.42, u)) + 0.22 * low * smooth(0.3, 0.5, u)) * calm;
        roll += fl.side * (0.42 * low + 0.05 * hit - 0.07 * up) * calm;
      }
      // Ueberstieg: abstuetzen, Kopf nach vorn neigen, leicht zur Seite kippen; bei ruhiger Kamera nur die Hoehe
      this.leapK = damp(this.leapK, s.leap ? Math.sin(Math.PI * clamp(s.leap.t / s.leap.dur, 0, 1)) : 0, 16, dt);
      if (this.leapK > 0.01) {
        const calm = st.calm || st.shake < 0.05 ? 0 : st.shake;
        roll += 0.075 * this.leapK * calm;
        pitch -= 0.1 * this.leapK * calm;
        y -= 0.03 * this.leapK * calm;
      }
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
      // Nach dem vollen Treffer zwei abklingende Schwankungen; die Mitte des Bildes und die Steuerung bleiben klar
      if (this.hitT > HIT_TIME && this.hitT < 3.6 && !st.calm) {
        const u = this.hitT - HIT_TIME,
          w = Math.exp(-u / 0.95) * Math.min(1, st.shake + 0.2);
        roll += Math.sin((u * Math.PI * 2) / 1.5) * 0.1 * w;
        yaw += Math.sin((u * Math.PI * 2) / 1.9 + 0.6) * 0.045 * w;
        y -= Math.abs(Math.sin((u * Math.PI) / 1.5)) * 0.05 * w;
      }
      const sh = st.shake * s.threat * (s.enemy.state === 'CHASE' ? 0.0035 : 0.001) + (this.kick * 0.02 + this.hitV * 0.012) * st.shake;
      cam.position.set(x, y, z);
      E.set(pitch + Math.sin(this.t * 31) * sh, yaw + Math.sin(this.t * 27.3) * sh, roll + this.roll);
      cam.quaternion.setFromEuler(E);
      fov += (p.sprinting ? 4 : 0) * st.headBob - stare * 7 * st.shake;
      const lit = s.light.on && s.lampOut <= 0,
        // Beim Einsteigen greift die Hand noch an den Griff, dann schliesst sich die Tuer
        inside = s.hidden >= 0 && !(s.lockerPhase === 'enter' && s.lockerT < 0.34);
      this.body.update(dt, p, { lightOn: lit, hidden: s.hidden >= 0, t: this.t });
      this.handle = damp(this.handle, 0, 4.5, dt);
      this.greet = Math.min(1, damp(this.greet, 1.02, 3.4, dt));
      this.hands.visible = !inside;
      cam.updateMatrixWorld();
      if (!inside)
        this.hands.update(dt, this.t, cam, {
          bob: p.bob,
          speed: p.speed,
          sprint: p.sprinting,
          aim: s.beam ? 1 : 0,
          low: Math.max(this.leapK, s.hidden >= 0 ? 0.3 : 0, 1 - this.greet),
          fall: fl ? smooth(0, 0.16, fl.t / CLASH.fall) * (1 - smooth(0.62, 0.95, fl.t / CLASH.fall)) : 0,
          grip: this.gripK,
          tug: this.tug * this.tugS,
          thrust: Math.max(this.thrust, this.shoveK, s.topples.pushing > 0 ? Math.sin(Math.min(1, s.topples.pushing * 1.15) * Math.PI) : 0),
          take: Math.max(this.reach, s.homes.job || s.hold ? 0.9 : 0),
          handle: Math.max(this.handle, s.spirits.closet && s.spirits.closet.t < CLOSET_GHOST.open + 0.15 ? 1 : 0, s.hidden >= 0 ? 1 : 0),
          map: o.map ? 1 : 0,
          use: s.sack.act ? { id: s.sack.act.id, k: s.sack.act.t / s.sack.act.dur } : null,
          shock: this.shock,
          near: this.nearD,
          lit,
          calm: st.calm || st.shake < 0.05,
        });
      this.views.forEach((v, i) => {
        const e = s.foes[i];
        v.mouth = s.voiced.who === e ? s.voiced.k : 0;
        v.update(dt, e, this.t, this.level.reachOf(cam, e.x, e.y, e.z));
      });
    }
    this.sack.update(dt, this.t, s, cam.position);
    cam.fov = damp(cam.fov, fov, 8, dt);
    cam.near = s.hidden >= 0 ? 0.03 : 0.055;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    this.haunt.update(dt, this.t, s, cam, st.scare);
    this.rules.update(dt, s, cam);
    // Was als sichtbar gilt, richtet sich nach dem wirklichen Bildausschnitt
    s.fov.h = (cam.fov * Math.PI) / 360;
    s.fov.w = Math.atan(Math.tan(s.fov.h) * cam.aspect);
    if (G.state === 'HIT' && s.state === 'playing') this.faceLight(cam, 3.4 * st.scare * (st.calm ? 0.6 : 1), 0xb9ccd6, true);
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
    const haze = s.dose?.haze ?? 0;
    T.glitch =
      this.glitch * st.glitch +
      haze * 0.42 * st.glitch * (st.calm ? 0.35 : 1) * (0.7 + 0.3 * Math.sin(s.time * 2.3)) +
      (s.canSee && s.enemy.dist(p) < 9 && s.stage >= 2 ? 0.16 * st.glitch : 0);
    T.danger = s.threat > 0.4 ? smooth(0.4, 1, s.threat) * 0.9 : 0;
    T.fade = 0;
    // Geist: die Stadt entfaerbt sich. Nach dem Schreck bleibt die Bildmitte klar, nur die Raender verschwimmen kurz
    T.sat *= 1 - 0.7 * stare;
    T.danger = Math.max(T.danger, stare * 0.45);
    // Bemerkt er den Blick, reisst das Bild leicht an der Seite, auf der er steht
    const ed = G.state === 'NOTICE' ? stare * st.glitch * (st.calm ? 0.4 : 1) : 0;
    this.edge = damp(this.edge, ed, 5, dt);
    T.edge = this.edge * (angDiff(p.yaw, Math.atan2(-(G.x - p.x), -(G.z - p.z))) > 0 ? -1 : 1);
    // Schock: Raender sehr dunkel und unscharf, Farben fast fort. Die Mitte bleibt frei, damit man noch laufen kann
    const dz = s.daze > 0 && s.state === 'playing' ? smooth(0, SHOCK.view * 0.75, s.daze) : 0;
    this.shock = damp(this.shock, dz, dz > this.shock ? 20 : 3, dt);
    T.blur = 0.95 * this.shock;
    T.vignette += (st.calm ? 1.1 : 1.7) * this.shock;
    T.sat *= (1 - 0.55 * this.shock) * (1 - 0.3 * haze);
    T.grain += haze * 1.5 * (st.grain > 0 ? 1 : 0.4);
    T.vignette = Math.max(T.vignette, haze);
    T.danger = Math.max(T.danger, 0.8 * this.shock);
    T.gain *= 1 - 0.14 * this.shock;
    // Lidschlag
    this.lid = Math.max(0, this.lid - dt);
    T.fade = Math.max(T.fade, this.lid > 0 ? (st.calm ? 0.7 : 0.96) * Math.sin(Math.min(1, this.lid / this.lidT) * Math.PI) : 0);
    // Vor dem besetzten Schrank ist es dunkler, als es sein duerfte
    if (s.spirits.closet) T.gain *= 1 - 0.45 * smooth(0.1, 0.5, s.spirits.closet.t);
    // Aufprall: erst das Gesicht mit versetzten Bildspuren, dann reisst der Film und gibt den Weg von den Raendern her frei
    const ht = this.hitT;
    T.trace = ht < 1.2 ? (st.calm ? 0.35 : 1) * (ht < HIT_TIME ? 1 : 1 - smooth(HIT_TIME, 1.1, ht)) : 0;
    // 1,02 deckt rund vier Fuenftel; danach zieht sich der Riss zur Mitte zusammen und verschwindet dort
    T.rip =
      ht < HIT_TIME - 0.02
        ? G.state === 'HIT'
          ? -0.27 * smooth(0, 0.06, ht)
          : 0
        : ht < 1
          ? 1.02 * (1 - smooth(HIT_TIME, 0.98, ht) ** 1.3)
          : 0;
    if (s.state === 'capture') {
      // Umgebung versinkt, nur das Gesicht bleibt im Licht von unten
      T.gain *= lerp(1, 0.5, smooth(0.02, 0.16, s.captureT / CAPTURE_TIME));
      T.danger = 0.75;
    }
    if (s.state === 'capture')
      T.fade = smooth(
        CAPTURE_TIME * (s.captureVariant === 'stairs' ? 0.52 : 0.6),
        CAPTURE_TIME * (s.captureVariant === 'stairs' ? 0.7 : 0.94),
        s.captureT,
      );
    if (s.state === 'gameover') T.fade = 1;
    this.level.update(dt, this.t, s, cam, this.pipe.sh || this.pipe.h, this.flash);
  }
  private torch(dt: number, s: GameSession, intro: boolean): void {
    // Beim Griff von vorn und im Treppenhaus verliert die Lampe ihr Ziel, bevor sie ausgeht
    const lost =
      s.state === 'capture' && (s.captureVariant === 'front' || s.captureVariant === 'stairs') && s.captureT < 0.75 && this.lampWas;
    if (s.state === 'playing') this.lampWas = s.light.on && s.lampOut <= 0;
    this.aimless = lost ? this.aimless + dt : 0;
    const on = (s.light.on && s.lampOut <= 0 && s.state === 'playing') || (lost && Math.sin(this.t * 61) > -0.5),
      cam = this.cam,
      low = s.light.energy < 12 && on ? (Math.sin(this.t * 23) + Math.sin(this.t * 7.1) > -0.9 ? 0.75 : 0.25) : 1;
    this.lampI = damp(this.lampI, on ? low : 0, on ? 26 : 34, dt);
    this.flashV = damp(this.flashV, 0, 6.5, dt);
    const L = intro ? this.body.lens(V) : this.hands.lens(V);
    if (intro) {
      this.lampI = 1;
      W.set(-Math.sin(s.player.yaw), -0.16, -Math.cos(s.player.yaw)).normalize();
    } else W.set(0, 0, -1).applyQuaternion(cam.quaternion);
    if (this.gripK > 0.02) {
      W.x += (Math.sin(this.t * 9.7) * 0.16 + this.tug * this.tugS * 0.3) * this.gripK;
      W.y += (Math.sin(this.t * 7.3) * 0.12 - 0.18 + this.tug * 0.25) * this.gripK;
      W.normalize();
    }
    if (this.aimless > 0) {
      const k = Math.min(1, this.aimless * 3.2);
      W.x += Math.sin(this.t * 13) * 0.7 * k;
      W.y += 0.75 * k;
      W.normalize();
    }
    this.spot.position.copy(L);
    const c = intro ? F.copy(L).addScaledVector(W, 8) : F.copy(this.aimless > 0 ? L : cam.position).addScaledVector(W, 9);
    this.spot.target.position.copy(c);
    this.spot.target.updateMatrixWorld();
    let near = this.focusDist(cam.position, W);
    this.nearD = near;
    // Die Figur steht nicht in der Kollisionswelt: im Lichtkegel zaehlt ihr eigener Abstand
    if (!intro)
      for (const o of [...s.foes.filter((e) => e.visible), s.ghost.active ? s.ghost : null, s.friend, ...s.civ.list]) {
        if (!o) continue;
        const ex = o.x - cam.position.x,
          ez = o.z - cam.position.z,
          // Helle Haut braucht weniger Licht als eine Wand im selben Abstand
          ed = Math.hypot(ex, ez) * 0.68;
        if (ed < near && (ex * W.x + ez * W.z) / Math.max(ed / 0.68, 0.01) > 0.9) near = ed;
      }
    this.adapt = damp(this.adapt, clamp((near / 6.5) ** 1.6, 0.06, 1), 9, dt);
    // Scharf gestellt: der Kegel wird enger und heller, je laenger er ihn trifft
    const B = s.beam;
    this.sharp = damp(this.sharp, B ? 0.55 + B.v * 0.45 : 0, B ? 14 : 8, dt);
    this.spot.angle = 0.54 - 0.2 * this.sharp;
    const I = this.lampI * (1 + (this.set.calm ? 0.35 : 0.8) * this.sharp) + this.flashV * 1.9;
    this.spot.intensity = I * 62 * this.adapt;
    // Immer Teil der Szene: Ein- und Ausschalten wuerde sonst alle Materialien fuer eine andere Lichterzahl neu uebersetzen
    this.spot.visible = true;
    this.spot.shadow.autoUpdate = I > 0.002;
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
    if (s.state !== 'capture' && s.ghost.state !== 'HIT') this.scareL.intensity = 0;
    // Streulicht der verrissenen Lampe auf seinem Gesicht
    if (this.gripK > 0.05 && s.state === 'playing') this.faceLight(cam, 1.5 * this.gripK, 0xffdcae);
  }
  private adapt = 1;
  private lampWas = false;
  /** Schwaches Licht von unten auf ein Gesicht dicht vor der Kamera. */
  private faceLight(cam: THREE.Camera, i: number, c: number, near = false): void {
    // Der Geist kommt so nah, dass nur ein Licht knapp hinter der Kamera das ganze Gesicht erreicht
    V.set(near ? 0.05 : 0.07, near ? -0.14 : -0.34, near ? 0.16 : 0.05)
      .applyQuaternion(cam.quaternion)
      .add(cam.position);
    F.set(0, 0, -1).applyQuaternion(cam.quaternion);
    this.scareL.color.set(c);
    this.scareL.position.copy(V);
    this.scareL.angle = near ? 0.95 : 0.46;
    this.scareL.target.position.copy(cam.position).addScaledVector(F, 0.5);
    this.scareL.target.updateMatrixWorld();
    this.scareL.intensity = i * (0.8 + 0.2 * Math.sin(this.t * 43));
  }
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
    b.update(1 / 60, p, { lightOn: true, hidden: false, t: this.t });
    this.hands.visible = false;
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
    const how = s.captureVariant,
      hid = how === 'locker',
      back = how === 'behind',
      stairs = how === 'stairs',
      sc = this.set.scare,
      sh = this.set.shake * sc,
      // Von hinten: erst die Hand auf der Schulter, dann herumgerissen
      t0 = back ? 0.2 : 0,
      to = hid ? this.L.b.lockers[E2.lockerId >= 0 ? E2.lockerId : 0].yaw + Math.PI : Math.atan2(-(E2.x - p.x), -(E2.z - p.z)),
      k = smooth(t0, t0 + (hid ? 0.05 : back ? 0.13 : 0.16), u),
      jerk = stairs ? Math.sin(Math.min(1, u * 5) * Math.PI) : back ? Math.sin(clamp((u - t0) / 0.2, 0, 1) * Math.PI) : 0;
    const yaw = this.capYaw + angDiff(this.capYaw, to) * k + (stairs ? 0.42 * jerk * sh : 0),
      pitch = lerp(this.capPitch, 0.02, k) - (back ? 0.16 * smooth(0, 0.08, u) * (1 - k) : 0) - jerk * 0.12 * sh;
    const j = (Math.sin(this.t * 71) + Math.sin(this.t * 53.7)) * 0.008 * sh * (1 - smooth(0.4, 0.8, u));
    cam.position.copy(this.capFrom);
    cam.position.y -= smooth(0.45, 1, u) * 0.35 + (back ? 0.05 * smooth(0, 0.08, u) * (1 - k) : 0);
    E.set(
      pitch + j,
      yaw + j * 0.8,
      Math.sin(this.t * 41) * 0.03 * sh +
        smooth(0.4, 1, u) * 0.35 +
        (stairs ? 0.42 : 0.3) * jerk * sh +
        (how === 'front' ? 0.1 * smooth(0.02, 0.16, u) * sh : 0),
    );
    cam.quaternion.setFromEuler(E);
    this.body.c.root.visible = false;
    this.hands.visible = false;
    F.set(0, 0, -1).applyQuaternion(cam.quaternion);
    if (back && k < 0.35) this.enemy.grab(dt, smooth(0, 0.09, u), cam);
    else if (u < 0.05 && !hid && !back) this.enemy.update(dt, E2, this.t);
    else this.enemy.capture(dt, clamp((u - t0 - 0.04) / (0.9 - t0), 0, 1) * (0.55 + 0.45 * sc), cam.position, F, j * 40, E2.p.knife, how);
    cam.updateMatrixWorld();
    // Im Treppenhaus streift das Licht nur Teile des Gesichts
    const sweep = stairs ? 0.35 + 0.65 * Math.max(0, Math.sin(this.t * 9)) : 1;
    this.faceLight(
      cam,
      5.5 *
        (back && k < 0.35 ? 0.4 * smooth(0, 0.05, u) : smooth(t0 + 0.04, t0 + 0.12, u)) *
        sweep *
        (0.5 + 0.5 * sc) *
        (this.set.calm ? 0.7 : 1),
      0xdfe8ff,
    );
    this.glitch = Math.max(this.glitch, 0.55 * this.set.glitch * (1 - u));
  }
  /**
   * Schlussbild: ein ruhiger letzter Blick zurueck in die Stadt. Mischa handelt, das Tor faellt zu, ein Licht bleibt im Nebel.
   * u = 0..1; `still` haelt die Kamera fest (weniger Kamerabewegung).
   */
  /** Abfahrtsfilm zur Zeit `t` in Sekunden, siehe gameplay/film.ts. */
  /** `dark`: am Ende abblenden; sonst uebernimmt die Landkarte das letzte Bild */
  outro(dt: number, t: number, s: GameSession, still: boolean, dark = true): void {
    this.t += dt;
    const F2 = this.film,
      cam = this.cam,
      f = F2.f,
      inside = t >= SHOT.inside && t < SHOT.out;
    F2.pose(dt, this.t, t);
    F2.shoot(cam, t, this.t, s, still);
    this.mission?.update(dt, this.t);
    this.mirrors?.update(cam.position, (x, y, z) => this.level.shows(x, y, z));
    this.level.mirrored = this.mirrors?.any ?? false;
    this.body.c.root.visible = false;
    this.hands.visible = false;
    // Eine Gestalt tritt aus dem Licht des Ausgangs; nur in der Einstellung von der Rueckbank
    const seen = inside || t >= SHOT.out;
    this.views.forEach((v, i) => {
      v.c.root.visible = seen && s.foes[i].visible;
      if (v.c.root.visible) v.update(dt, s.foes[i], this.t);
    });
    this.spot.intensity = this.scareL.intensity = 0;
    this.spot.visible = true;
    // Die Punktleuchte der Taschenlampe wird zur Innenleuchte, der Strahler zum Scheinwerfer
    const R = RIDE[f.kind];
    F2.inside(0, R.step + 1.85, 0, V);
    this.fill.position.copy(V);
    this.fill.color.set(0xffc890);
    this.fill.distance = 7.5;
    this.fill.intensity = 5.5 * F2.light;
    if (f.kind !== 'ferry') {
      F2.inside(R.L / 2 + 0.3, 1.0, 0, V);
      F2.inside(R.L / 2 + 14, -0.4, 0, W);
      this.spot.position.copy(V);
      this.spot.target.position.copy(W);
      this.spot.target.updateMatrixWorld();
      this.spot.color.set(0xffe6bc);
      this.spot.intensity = t > SHOT.pan ? 34 : 0;
    }
    this.beam.visible = false;
    this.flash.i = 0;
    this.haunt.act = null;
    this.haunt.update(dt, this.t, s, cam, 0);
    if (t >= SHOT.rise) this.haunt.friend.c.root.visible = false;
    this.rules.update(dt, s, cam);
    const T = this.pipe.p,
      e = this.L.def.env;
    // Fernsicht: duennerer, eigener Nebel, damit die Daecher und der Fluchtweg lesbar werden
    this.level.moving = t >= SHOT.pan;
    this.level.whole = true;
    this.level.shared.uFogD.value = e.fogDensity * lerp(1, f.fog ?? 0.4, t < SHOT.rise ? 0 : smooth(SHOT.rise, SHOT.rise + 2.5, t));
    Object.assign(T, {
      t: this.t,
      sat: e.sat * 0.94,
      gain: e.gain,
      glitch: 0,
      danger: 0,
      blur: 0,
      rip: 0,
      trace: 0,
      edge: 0,
      chroma: 0.4,
      vignette: 1,
    });
    T.tint.setRGB(...e.tint);
    T.grain = this.set.grain;
    T.bloom = this.set.bloom ? 1 : 0;
    T.retro = this.set.retro ? 1 : 0;
    T.gamma = this.set.gamma;
    // Kurze Schwarzblenden zwischen den Einstellungen, am Ende bleibt es dunkel
    const cut = (c: number): number => 1 - smooth(0, 0.14, Math.abs(t - c));
    T.fade = Math.max(
      1 - smooth(0, 0.25, t),
      cut(SHOT.inside),
      cut(SHOT.out),
      cut(SHOT.rise),
      dark ? smooth(SHOT.dark + 0.6, SHOT.end - 0.1, t) : 0,
    );
    this.level.update(dt, this.t, s, cam, this.pipe.sh || this.pipe.h, this.flash);
  }
  private guest: Vehicle | null = null;
  /** Hand mit Lampe kommt nach der Ankunft von unten ins Bild, 0..1 */ private greet = 1;
  /**
   * Ankunftsfahrt (gameplay/flights.ts): dieselbe Szene, in der gleich gespielt wird. Die Sitzung steht dabei still; `mix` fuehrt
   * von der Fahrt in die Augen des Spielers.
   */
  arrive(dt: number, s: GameSession, f: Flight, t: number, mix: number, still: boolean): void {
    this.t += dt;
    const q = pose(f, t, still),
      p = s.player,
      cam = this.cam,
      k = smooth(0, 1, mix),
      e = this.L.def.env;
    cam.position.set(...q.at);
    cam.lookAt(V.set(...q.look));
    if (k > 0) {
      const from = new THREE.Quaternion().copy(cam.quaternion);
      E.set(p.pitch, p.yaw, 0);
      cam.position.lerp(V.set(p.x, p.vy + p.eyeH, p.z), k);
      cam.quaternion.setFromEuler(E);
      cam.quaternion.slerpQuaternions(from, cam.quaternion.clone(), smooth(0.05, 0.95, mix));
    }
    cam.fov = lerp(q.fov, this.set.fov, k);
    cam.near = 0.1;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const R = f.ride;
    if (R && !still) {
      if (!this.guest) {
        this.guest = new Vehicle(R.kind, R.tint, R.plate, 1, this.level.shared);
        this.scene.add(this.guest.root);
      }
      const d = Math.max(0, t - R.from) * R.speed,
        { length } = locate(R.path, 0, 0),
        w = along(R.path, Math.min(length, d));
      this.guest.root.visible = d < length && mix < 0.6;
      this.guest.update(
        dt,
        this.t,
        { x: w.x, z: w.z, h: w.h, d, v: R.speed, a: 0, steer: 0, door: 0, light: 1, gate: 0 },
        (x, z) => this.L.b.baseH(x, z),
        R.y,
      );
    }
    this.mission?.update(dt, this.t);
    this.body.c.root.visible = this.hands.visible = false;
    this.views.forEach((v) => (v.c.root.visible = false));
    this.spot.intensity = this.scareL.intensity = this.fill.intensity = 0;
    this.spot.visible = true;
    this.beam.visible = false;
    this.flash.i = 0;
    this.haunt.act = null;
    this.haunt.update(dt, this.t, s, cam, 0);
    this.rules.update(dt, s, cam);
    const T = this.pipe.p;
    // Weitsicht in der Hoehe, am Boden der Nebel des Spiels
    this.level.moving = this.level.whole = k < 0.75;
    this.level.shared.uFogD.value = e.fogDensity * lerp(lerp(f.fog ?? 0.42, 0.8, smooth(0.3, 1, t / f.dur)), 1, k);
    Object.assign(T, {
      t: this.t,
      sat: e.sat,
      gain: e.gain,
      glitch: 0,
      danger: 0,
      blur: 0,
      rip: 0,
      trace: 0,
      edge: 0,
      chroma: 0.4,
      vignette: 1,
      fade: 0,
    });
    T.tint.setRGB(...e.tint);
    T.grain = this.set.grain;
    T.bloom = this.set.bloom ? 1 : 0;
    T.retro = this.set.retro ? 1 : 0;
    T.gamma = this.set.gamma;
    this.level.update(dt, this.t, s, cam, this.pipe.sh || this.pipe.h, this.flash);
    if (mix >= 1) this.landed();
  }
  /** Ankunft beendet: normale Sichtpruefung, Gastfahrzeug weg, die Hand hebt die Lampe */
  landed(): void {
    this.level.moving = this.level.whole = false;
    this.cam.near = 0.055;
    this.guest?.dispose();
    this.guest?.root.removeFromParent();
    this.guest = null;
    this.greet = 0;
  }
  /** Geschichte hinter dem Hauptmenue (menufilm.ts) */ tale: MenuFilm | null = null;
  async loadTale(): Promise<void> {
    const f = new MenuFilm(this.L, this.level, this.A, this.quality);
    await f.load();
    this.tale = f;
  }
  /** Menuekamera: ruhige Fahrt vor echter Levelkulisse. */
  menu(
    dt: number,
    t: number,
    still: boolean,
    at: { x: number; y: number; z: number; lx: number; ly: number; lz: number },
    play: (id: string, gain: number, x: number, z: number, rate?: number) => void = () => undefined,
  ): void {
    this.t += dt;
    const a = still ? 0 : t * 0.045,
      cam = this.cam;
    cam.position.set(at.x + Math.sin(a) * 1.6, at.y + Math.sin(a * 1.7) * 0.18, at.z + Math.cos(a * 0.8) * 0.9);
    cam.lookAt(at.lx + Math.sin(a * 0.7) * 1.4, at.ly, at.lz);
    const F = this.tale;
    if (F) {
      F.update(dt, this.t, play);
      const c = F.beat.cam,
        sway = still ? 0 : 1;
      cam.position.set(c.at[0] + Math.sin(a) * 0.35 * sway, c.at[1] + Math.sin(a * 1.7) * 0.08 * sway, c.at[2]);
      cam.lookAt(c.look[0] + Math.sin(a * 0.7) * 0.5 * sway, c.look[1], c.look[2]);
    }
    cam.fov = 52;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    this.spot.visible = true;
    this.beam.visible = false;
    // Scheinwerfer des Wagens: dieselbe Lichtquelle, die sonst die Taschenlampe ist
    const lamp = F ? F.lights(this.flash.p, this.flash.d) : 0;
    this.flash.i = lamp * 0.7;
    this.spot.intensity = lamp * 46;
    this.spot.shadow.autoUpdate = lamp > 0;
    if (lamp) {
      this.spot.angle = 0.5;
      this.spot.distance = 42;
      this.spot.color.set(0xffe6bc);
      this.spot.position.copy(this.flash.p);
      this.spot.target.position.copy(this.flash.p).addScaledVector(this.flash.d, 6);
      this.spot.target.updateMatrixWorld();
    }
    if (this.body) this.body.c.root.visible = false;
    if (this.hands) this.hands.visible = false;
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
    T.fade = F ? F.beat.fade : 0;
    T.blur = 0;
    this.haunt.root.visible = this.rules.root.visible = false;
    this.level.update(dt, this.t, null, cam, this.pipe.sh || this.pipe.h, this.flash);
  }
  render(): void {
    this.pipe.render(this.scene, this.cam);
  }
  /**
   * Hinter dem Ladebildschirm einmal alles zeichnen, auch was spaeter erst im Schreckmoment erscheint. Danach sind alle
   * Shader, Texturen und Schattenvarianten bereit, und kein Auftritt ruckelt.
   */
  async warm(r: THREE.WebGLRenderer): Promise<void> {
    const hid: THREE.Object3D[] = [],
      cull: THREE.Object3D[] = [],
      count: THREE.InstancedMesh[] = [];
    this.scene.traverse((o) => {
      if (!o.visible) {
        o.visible = true;
        hid.push(o);
      }
      if (o.frustumCulled) {
        o.frustumCulled = false;
        cull.push(o);
      }
      const m = o as THREE.InstancedMesh;
      if (m.isInstancedMesh && m.count === 0) {
        m.count = 1;
        count.push(m);
      }
    });
    this.spot.shadow.autoUpdate = true;
    this.level.moon.shadow.needsUpdate = true;
    try {
      if (r.compileAsync) await Promise.race([r.compileAsync(this.scene, this.cam), new Promise((ok) => setTimeout(ok, 6000))]);
      this.pipe.render(this.scene, this.cam);
      // Auch die Detailstufen der Figuren: jede hat eigene Puffer und eine eigene Mimiktextur
      const all = [...this.chars, ...this.haunt.actors];
      this.level.root.visible = false;
      this.spot.shadow.autoUpdate = false;
      for (const n of [1, 2]) {
        all.forEach((c) => c.setForm(n));
        this.pipe.render(this.scene, this.cam);
      }
      all.forEach((c) => c.setForm(0));
    } finally {
      this.level.root.visible = this.spot.shadow.autoUpdate = true;
      hid.forEach((o) => (o.visible = false));
      cull.forEach((o) => (o.frustumCulled = true));
      count.forEach((m) => (m.count = 0));
    }
    // Und einmal wie im Spiel: der Schattendurchgang waehlt seine Shader nach der Reihenfolge der Koerper
    this.level.moon.shadow.needsUpdate = true;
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
    this.haunt.dispose();
    this.films.forEach((f) => f.dispose());
    this.guest?.dispose();
    this.tale?.dispose();
    this.mission?.dispose();
    this.mirrors?.dispose();
    this.hands?.dispose();
    this.sack?.dispose();
    this.rules.dispose();
    this.level.dispose();
    this.cookie.dispose();
    this.beamM.dispose();
    this.beam.geometry.dispose();
    this.scene.clear();
  }
}
