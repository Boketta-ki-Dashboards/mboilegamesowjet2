import { ITEM, type ItemId } from './story/items';
import type { SackEvent } from './gameplay/satchel';
import * as THREE from 'three';
import { AudioEngine } from './audio/audio';
import { AudioDirector } from './audio/director';
import { Input, type Device, type Nav, keyLabel } from './engine/input';
import type { Settings } from './engine/settings';
import { GameSession, type InputFrame, NO_INPUT } from './gameplay/session';
import { SaveStore, type Checkpoint } from './gameplay/save';
import { Bot } from './gameplay/bot';
import { SHOT, type RideKind } from './gameplay/film';
import { GEAR, geared, type GearId } from './gameplay/gear';
import type { AwardId } from './gameplay/awards';
import type { PaperId } from './story/ask';
import { beginProbe, type Probe, probeOpts, PROBES } from './gameplay/probe';
import { prizes } from './story/collection';
import { entry, isExtra, LEVELS, native } from './levels';
import { FINALE, SECRET } from './levels/order';
import { buildLevel, type BuiltLevel } from './levels/types';
import { SHOUT_CS } from './story/czech';
import { Arrival } from './ui/arrival';
import { atlas, AtlasPainter } from './ui/atlasmap';
import { lastView, lookAt } from './ui/atlas';
import { Homecoming } from './ui/homecoming';
import { FLIGHTS } from './gameplay/flights';
import { Assets, BASE } from './render/assets';
import { loadFonts } from './render/atlas';
import { GameView, INTRO_TIME } from './render/gameview';
import { Pipeline } from './render/pipeline';
import { Adapt, RASTER_STEPS, STEPS } from './render/adapt';
import { QUALITY, type Quality, type QualityName } from './render/quality';
import { lang, setLang, STR, t } from './i18n/strings';
import { Hud, paintMap } from './ui/hud';
import { LOOT, RIDDLES, type LootId } from './story/homes';
import { Screens } from './ui/screens';
import { h, moveFocus, set } from './ui/dom';

/** Zentrale Zustandsmaschine; genau ein Zustand, ein Renderloop. */
export type GameState =
  | 'BOOT'
  | 'MAIN_MENU'
  | 'LOADING'
  | 'INTRO'
  | 'ARRIVAL'
  | 'PLAYING'
  | 'PAUSED'
  | 'CAPTURE'
  | 'GAME_OVER'
  | 'OUTRO'
  | 'CHAPTER_COMPLETE'
  | 'CAMPAIGN_COMPLETE'
  | 'ERROR';
/** [Filmzeit, Klang, Lautstaerke, langer Clip] */
type Cue = [number, string, number, boolean?];
const DOORS: Cue[] = [
    [1.95, 'step_metal_1', 0.5],
    [2.3, 'step_metal_3', 0.45],
    [3.1, 'door_fold', 0.8],
  ],
  RIDE_CUES: Record<RideKind, Cue[]> = {
    bus: [...DOORS, [6.7, 'ride_bus', 0.9, true]],
    tram: [...DOORS, [6.6, 'ride_tram', 0.9, true]],
    train: [...DOORS, [6.7, 'ride_train', 0.9, true]],
    truck: [
      [1.9, 'crate', 0.4],
      [3.2, 'hook', 0.6],
      [6.6, 'ride_truck', 0.9, true],
    ],
    ferry: [
      [1.9, 'step_wood_1', 0.5],
      [2.3, 'step_wood_3', 0.45],
      [3.1, 'door_heavy', 0.5],
      [6.4, 'ride_ferry', 0.95, true],
    ],
    sled: [
      [1.9, 'step_wood_1', 0.45],
      [3.1, 'car_close', 0.7],
      [6.2, 'ride_sled', 0.95, true],
    ],
    car: [
      [1.9, 'coat_0', 0.4],
      [3.1, 'car_close', 0.8],
      [6.6, 'ride_car', 0.85, true],
    ],
  },
  /** Die Tuer am wartenden Fahrzeug, im Spiel aus der Ferne zu hoeren */
  HAIL: Record<RideKind, string[]> = {
    bus: ['brake_air', 'door_fold'],
    tram: ['brake_air', 'door_fold'],
    train: ['brake_air', 'train_door'],
    truck: ['hook'],
    ferry: ['door_heavy'],
    sled: ['car_open'],
    car: ['car_open'],
  };
/** Der Beamte kommt zu spaet: Schritte, Pfiff, Keuchen */
const LATE: Cue[] = [
  ...Array.from({ length: 7 }, (_, i): Cue => [6.95 + i * 0.29, 'step_enemy_snow_' + (i % 5), 0.16 + i * 0.035]),
  [7.3, 'whistle', 0.3],
  [9.1, 'mil_pant_1', 0.5],
];
type Page =
  | 'collection'
  | 'atlas'
  | 'menu'
  | 'new'
  | 'chapters'
  | 'settings'
  | 'controls'
  | 'archive'
  | 'credits'
  | 'listen'
  | 'gear'
  | 'extra'
  | 'pause';
const STEP = 1 / 60;
const MENU_CAM = { x: -30.5, y: 2.35, z: 40, lx: -33.5, ly: 5.4, lz: 58 };
/** localStorage kann fehlen oder gesperrt sein (privater Modus): dann Spielstand nur im Speicher. */
function usableStorage(): Storage | null {
  try {
    const st = window.localStorage;
    st.setItem('v76', '1');
    st.removeItem('v76');
    return st;
  } catch {
    return null;
  }
}
export class App {
  state: GameState = 'BOOT';
  readonly save: SaveStore;
  settings: Settings;
  readonly audio: AudioEngine;
  readonly input: Input;
  private r!: THREE.WebGLRenderer;
  private pipe!: Pipeline;
  private A = new Assets();
  private q!: Quality;
  private scr = new Screens(this);
  private stack: Page[] = [];
  private cur: HTMLElement | null = null;
  private modal: HTMLElement | null = null;
  session: GameSession | null = null;
  view: GameView | null = null;
  hud: Hud | null = null;
  private dir: AudioDirector | null = null;
  built: BuiltLevel | null = null;
  private menuView: GameView | null = null;
  private menuT = 0;
  private acc = 0;
  private last = 0;
  private introT = 0;
  level = 1;
  private raf = 0;
  private loadId = 0;
  private ft: number[] = [];
  private adapt = new Adapt();
  private still: HTMLElement;
  dev = false;
  private bot: Bot | null = null;
  private stepping = false;
  private tut = 0;
  private tutT = 0;
  frames = 0;
  errors: string[] = [];
  private gl: { calls: number; tris: number } = { calls: 0, tris: 0 };
  constructor(
    private canvas: HTMLCanvasElement,
    private ui: HTMLElement,
    readonly test: boolean,
  ) {
    this.save = new SaveStore(usableStorage());
    this.settings = this.save.data.settings;
    if (this.save.status === 'new') {
      const l = navigator.language.slice(0, 2);
      this.settings.lang = l === 'ru' ? 'ru' : l === 'en' ? 'en' : 'de';
    }
    setLang(this.settings.lang);
    this.audio = new AudioEngine(this.settings);
    this.input = new Input(canvas, this.settings);
    this.still = h('div', { class: 'still', style: `background-image:url(${BASE}ui/ch01.webp)` });
    ui.append(this.still);
    this.input.onNav = (n) => this.nav(n);
    this.input.onAction = (a) => {
      if (a === 'pause') {
        if (this.state === 'INTRO') this.introT = INTRO_TIME;
        else if (this.state === 'PLAYING') this.pause();
      } else if (this.state === 'PLAYING' && a === 'map') {
        const v = this.hud!.toggleMap();
        this.audio.play(v ? 'map_open' : 'map_close', { gain: 0.5, dry: true });
      } else if (this.state === 'PLAYING' && a === 'inventory') this.inventory();
    };
    this.input.onLock = (v) => {
      // Bei gesperrter Maus verschluckt der Browser das erste Esc und gibt nur die Maus frei. Im Vorspann heisst das: ueberspringen
      if (!v && this.state === 'INTRO' && this.input.device === 'kb') this.introT = INTRO_TIME;
      if (!v && this.state === 'PLAYING' && this.input.device === 'kb' && !this.test) this.pause();
    };
    this.input.onRoute = () => {
      if (this.hud && this.session?.mods.compass) this.hud.way = this.hud.way === 1 ? 0 : 1;
    };
    this.input.onFree = () => this.hud?.note(t('hint.freeMouse'), 14);
    this.input.onBlur = () => {
      if (this.state === 'PLAYING' && !this.test) this.pause();
    };
    this.input.onDevice = (d) => document.body.classList.toggle('tch', d === 'touch');
    // Zielerfassung und Ankunftsfahrt: Leertaste, Eingabe und E kuerzen ab
    addEventListener('keydown', (e) => {
      if (!this.arrival || e.repeat || !['Space', 'Enter', 'KeyE'].includes(e.code)) return;
      e.preventDefault();
      this.arrival.skip();
    });
    const wake = (): void => {
      void this.audio.unlock().then(() => {
        if (this.state === 'MAIN_MENU') this.menuMusic();
      });
    };
    for (const e of ['pointerdown', 'keydown', 'touchend'] as const) window.addEventListener(e, wake, { passive: true });
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' && this.settings.touch !== 'off') {
        this.input.device = 'touch';
        this.input.onDevice('touch');
      }
    });
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('error', (e) => this.errors.push(e.message));
    window.addEventListener('unhandledrejection', (e) => this.errors.push(String(e.reason)));
    ui.addEventListener('mouseover', (e) => {
      const b = (e.target as HTMLElement).closest?.('button');
      if (b && b !== document.activeElement && this.root()) set(this.root()!, b as HTMLElement);
    });
    ui.addEventListener(
      'click',
      (e) => {
        if (performance.now() >= this.guard) return;
        e.stopPropagation();
        e.preventDefault();
      },
      true,
    );
    ui.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest?.('button')) this.audio.play('ui_ok', { gain: 0.5, dry: true });
    });
    document.addEventListener('visibilitychange', () => this.audio.suspend(document.hidden));
  }
  private root(): HTMLElement | null {
    return this.modal ?? this.cur;
  }
  // ---------------------------------------------------------------- Start
  async boot(): Promise<void> {
    document.documentElement.classList.toggle('big', this.settings.bigText);
    document.documentElement.classList.toggle('calm', this.settings.reducedMotion);
    try {
      const g = this.canvas.getContext('webgl2', {
        antialias: false,
        alpha: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: this.test,
      });
      if (!g) throw new Error('webgl2');
      this.r = new THREE.WebGLRenderer({ canvas: this.canvas, context: g as unknown as WebGLRenderingContext, antialias: false });
    } catch {
      this.state = 'ERROR';
      this.swap(
        h(
          'div',
          { class: 'scr end' },
          h(
            'div',
            { class: 'c' },
            h('h2', { style: 'font-size:3rem' }, 'WebGL 2'),
            h('p', { class: 'txt', style: 'margin-top:1rem' }, t('err.webgl')),
          ),
        ),
      );
      return;
    }
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = THREE.PCFShadowMap;
    this.r.info.autoReset = false;
    this.r.toneMapping = THREE.NoToneMapping;
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      cancelAnimationFrame(this.raf);
      this.state = 'ERROR';
      this.input.unlock();
      this.audio.stopLoops();
      this.swap(
        h(
          'div',
          { class: 'scr end' },
          h(
            'div',
            { class: 'c' },
            h('p', { class: 'txt', style: 'margin-bottom:2rem' }, t('err.context')),
            h('button', { class: 'btn main', onclick: () => location.reload() }, t('ui.retry')),
          ),
        ),
      );
    });
    this.q = this.quality();
    this.pipe = new Pipeline(this.r, this.q);
    this.resize();
    await loadFonts();
    this.last = performance.now();
    this.loop(this.last);
    if (this.test) {
      this.toMenu();
      return;
    }
    await new Promise<void>((ok) => {
      let done = false;
      const f = (): void => {
        if (!done) {
          done = true;
          off();
          ok();
        }
      };
      const k = (): void => f();
      const off = (): void => {
        window.removeEventListener('keydown', k);
      };
      window.addEventListener('keydown', k);
      this.input.onNav = () => f();
      this.swap(this.scr.splash(f));
      setTimeout(f, 4200);
    });
    this.input.onNav = (n) => this.nav(n);
    this.toMenu();
  }
  private quality(): Quality {
    const s = this.settings.quality;
    let n: QualityName;
    if (s !== 'auto') n = s;
    else {
      const g = this.r.getContext(),
        e = g.getExtension('WEBGL_debug_renderer_info'),
        v = String(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)).toLowerCase(),
        touch = matchMedia('(pointer: coarse)').matches;
      n = /swiftshader|llvmpipe|software|basic render/.test(v)
        ? 'low'
        : touch
          ? 'low'
          : /apple m|apple gpu|rtx|radeon rx|radeon pro|geforce gtx 1[0-9]{3}/.test(v)
            ? 'high'
            : 'medium';
    }
    return QUALITY[n];
  }
  private resize(): void {
    if (!this.r) return;
    const w = innerWidth,
      hh = innerHeight,
      dpr = Math.min(devicePixelRatio || 1, this.q.name === 'ultra' ? 2 : 1.5),
      k = Math.min(dpr, 1.5) * this.q.scale * this.settings.scale,
      W = Math.max(160, Math.round(w * k)),
      H = Math.max(90, Math.round(hh * k));
    this.r.setPixelRatio(1);
    this.r.setSize(W, H, false);
    this.pipe.resize(W, H);
    this.view?.aspect(w, hh);
    this.menuView?.aspect(w, hh);
  }
  viewSettings(): {
    fov: number;
    headBob: number;
    shake: number;
    glitch: number;
    scare: number;
    grain: number;
    calm: boolean;
    charm: string;
    glove: string;
    vignette: boolean;
    bloom: boolean;
    retro: boolean;
    gamma: number;
  } {
    const s = this.settings;
    return {
      fov: s.fov,
      headBob: s.headBob * (s.calmCam ? 0.25 : 1),
      shake: s.shake * (s.calmCam ? 0.2 : 1),
      glitch: s.glitch * (s.calmFlash ? 0.4 : 1),
      calm: s.calmFlash,
      charm: this.save.data.collection.charm,
      glove: this.save.data.collection.glove,
      scare: s.softHorror ? Math.min(s.scare, 0.6) : s.scare,
      grain: s.grain ? s.grainAmt : 0,
      vignette: s.vignette,
      bloom: s.bloom,
      retro: s.retro,
      gamma: s.gamma,
    };
  }
  applySettings(k?: keyof Settings): void {
    this.audio.apply();
    document.documentElement.classList.toggle('big', this.settings.bigText);
    document.documentElement.classList.toggle('calm', this.settings.reducedMotion);
    if (this.view) this.view.set = this.viewSettings();
    if (this.menuView) this.menuView.set = this.viewSettings();
    if (k === undefined || k === 'scale' || k === 'quality') {
      if (k !== 'scale') {
        this.adapt.reset();
        this.pipe.scale = 1;
        const q = this.quality();
        if (q.name !== this.q.name) {
          this.q = q;
          this.pipe.dispose();
          this.pipe = new Pipeline(this.r, q);
          if (this.view || this.menuView) this.requality = true;
        }
      }
      this.resize();
    }
  }
  /** Nur im Testmodus: fester Startwert der Gegnerlogik (?test=1&seed=n). */
  private attempt = 0;
  private readonly seed = Number(new URLSearchParams(location.search).get('seed')) || null;
  /** Profilwechsel wirkt sofort auf Aufloesung/Post; Geometrie und Licht beim naechsten Laden. */
  requality = false;
  // ---------------------------------------------------------------- Bildschirme
  private swap(e: HTMLElement | null): void {
    this.cur?.remove();
    this.cur = e;
    if (e) {
      this.ui.append(e);
      const f = e.querySelector<HTMLElement>('.btn.main,.mi,.choice,.card,.tab.on');
      if (f) set(e, f);
      // Der Fokus auf dem Knopf unten soll die Akte nicht nach unten rollen
      e.querySelector('.slip')?.scrollTo(0, 0);
    }
  }
  show(p: Page, replace = false): void {
    if (!replace) this.stack.push(p);
    else if (this.stack.length) this.stack[this.stack.length - 1] = p;
    // Vollstaendige Tabelle: eine neue Seite ohne Eintrag faellt schon beim Uebersetzen auf
    const S = this.scr,
      page: Record<Page, () => HTMLElement> = {
        menu: () => S.menu(),
        new: () => S.newGame(),
        chapters: () => S.chapters(),
        atlas: () => S.atlas(),
        settings: () => S.settings(),
        controls: () => S.controls(),
        archive: () => S.archive(),
        credits: () => S.credits(),
        listen: () => S.listen(),
        gear: () => S.gear(),
        extra: () => S.extra(),
        collection: () => S.collection(),
        pause: () => S.pause(),
      };
    this.swap(page[p]());
  }
  back(): void {
    if (this.modal) {
      this.modal.remove();
      this.modal = null;
      return;
    }
    if (this.state === 'PAUSED' && this.stack.length <= 1) {
      this.resume();
      return;
    }
    if (this.stack.length > 1) {
      this.stack.pop();
      const p = this.stack.pop()!;
      this.audio.play('ui_back', { gain: 0.5, dry: true });
      this.show(p);
    }
  }
  confirm(msg: string, yes: () => void): void {
    const close = (): void => {
      this.modal?.remove();
      this.modal = null;
      const c = this.cur?.querySelector<HTMLElement>('.f');
      if (c && this.cur) set(this.cur, c);
    };
    this.modal = this.scr.confirm(
      msg,
      () => {
        close();
        yes();
      },
      close,
    );
    this.ui.append(this.modal);
    set(this.modal, this.modal.querySelector('button'));
  }
  toast(msg: string): void {
    const e = h('div', { class: 'cap on', style: 'pointer-events:none;background:rgba(5,6,8,.85);padding:.4rem 1rem' }, msg);
    this.ui.append(e);
    setTimeout(() => e.remove(), 2400);
  }
  private nav(n: Nav): void {
    const r = this.root();
    if (!r || performance.now() < this.guard) return;
    if (this.arrival) {
      if (n === 'ok') this.arrival.skip();
      else if (n === 'back' || n === 'pause') {
        // Abbrechen: Das noch laufende Laden gehoert dann niemandem mehr
        this.loadId++;
        this.toMenu();
      }
      return;
    }
    if (this.state === 'OUTRO' && (n === 'ok' || n === 'back' || n === 'pause')) {
      this.skipOutro();
      return;
    }
    if (n === 'ok') {
      const a = document.activeElement as HTMLElement | null;
      if (a && r.contains(a)) a.click();
      else moveFocus(r, 'down');
    } else if (n === 'back') {
      if (this.modal || this.state === 'PAUSED' || (this.state === 'MAIN_MENU' && this.stack.length > 1)) this.back();
    } else if (n === 'pause') {
      if (this.state === 'PAUSED') this.resume();
    } else if (moveFocus(r, n)) this.audio.play('ui_focus', { gain: 0.6, dry: true, limit: 2 });
  }
  fullscreen(): void {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => this.toast(t('menu.fullscreen') + ': –'));
  }
  private menuMusic(): void {
    if (this.audio.ctx) {
      this.audio.loop('mus_waltz', 0.5, 'music', 2);
      this.audio.loop('amb_snow', 0.5, 'ambient', 2);
    }
  }
  toMenu(): void {
    this.scene = null;
    this.guard = 0;
    this.endSession();
    this.state = 'MAIN_MENU';
    this.input.game = false;
    this.input.unlock();
    this.stack = [];
    this.show('menu');
    this.audio.stopLoops(['mus_waltz', 'amb_snow']);
    this.menuMusic();
    this.still.style.opacity = this.menuView ? '0' : '1';
    if (!this.test && !this.menuView && !this.settings.reducedMotion && this.q.name !== 'low') void this.menuScene();
  }
  /** Echter 3D-Hintergrund, nachgeladen hinter dem Standbild. Waermt zugleich Kapitel 1 vor. */
  private fwd = new THREE.Vector3();
  private menuSound(): void {
    const v = this.menuView!,
      c = v.tale?.beat.car,
      p = v.cam.position,
      f = this.fwd.set(0, 0, -1).applyQuaternion(v.cam.quaternion);
    this.audio.listener(p.x, p.y, p.z, f.x, f.y, f.z);
    if (c)
      this.audio.loop('loop_volga', c.active ? 0.5 : 0, 'ambient', 0.8, {
        x: c.x,
        y: 0.6,
        z: c.z,
        rate: 0.86 + c.v * 0.05,
        muffle: 0.1,
        ref: 8,
      });
  }
  private async menuScene(): Promise<void> {
    const id = ++this.loadId;
    try {
      const def = await LEVELS[0].load();
      const L = buildLevel(def),
        v = new GameView(L, this.q, this.A, this.pipe, this.r, this.viewSettings());
      await v.load();
      if (id !== this.loadId || this.state !== 'MAIN_MENU') {
        v.dispose();
        return;
      }
      v.aspect(innerWidth, innerHeight);
      this.menuView = v;
      this.still.style.opacity = '0';
      await v.loadTale();
    } catch (e) {
      console.warn('Menueszene', e);
    }
  }
  // ---------------------------------------------------------------- Kapitel
  play(n: number, checkpoint = false, film = false): void {
    if (!Number.isInteger(n) || !entry(n)) return;
    if (!this.dev && !this.save.open(n)) return;
    const go = (): void => {
      void this.start(n, checkpoint, null, film);
    };
    if (!this.save.data.warned && !this.test) {
      this.swap(
        this.scr.warn(() => {
          this.save.data.warned = true;
          this.save.write();
          go();
        }),
      );
      return;
    }
    go();
  }
  private async start(n: number, checkpoint: boolean, scene: Probe | null = null, film = false): Promise<void> {
    const id = ++this.loadId;
    // Nach der Landkarte bleibt der Zeiger frei, bis der Spieler die Ankunft bestaetigt
    if (!film) this.input.lock();
    this.endSession();
    this.state = 'LOADING';
    this.scene = scene;
    this.level = n;
    if (!scene) this.save.visited(n);
    this.attempt = 0;
    this.stack = [];
    this.menuView?.dispose();
    this.menuView = null;
    this.still.style.opacity = '0';
    // Filmischer Beginn nur nach dem Start von der Landkarte; Kapitelansicht, Zwischenstand und Testszene bleiben, wie sie waren
    const P = film && !checkpoint && (scene?.film || (!scene && this.settings.arrival)) ? await atlas() : null;
    if (id !== this.loadId) return;
    const from = lastView() ?? AtlasPainter.fit(innerWidth, innerHeight),
      quick = this.built?.def.num === n,
      A = P
        ? new Arrival(
            { stage: this.ui, view: this.canvas, sound: (k, g = 0.5) => this.audio.play(k, { gain: g, dry: true }) },
            P,
            n,
            from,
            { done: [...this.save.data.completed, ...this.save.data.extra.completed], secret: this.save.open(SECRET) },
            {
              still: this.settings.reducedMotion || this.settings.calmCam,
              quick: quick && !scene,
              device: this.input.device === 'pad' ? 'pad' : this.input.device === 'touch' ? 'touch' : 'key',
            },
          )
        : null,
      L = A ?? this.scr.loading(n);
    this.arrival = A;
    this.swap(L.el);
    this.audio.stopLoops();
    this.requality = false;
    try {
      this.A.reset();
      this.A.onProgress = (f) => L.set(0.1 + f * 0.75);
      await new Promise((r) => setTimeout(r, 30));
      const def = await entry(n)!.load();
      if (isExtra(n)) void this.audio.loadExtra();
      L.set(0.06, t('load.world'));
      await new Promise((r) => setTimeout(r, 20));
      if (!this.built || this.built.def.num !== n) this.built = buildLevel(def);
      A?.plans(this.built);
      await A?.calm();
      const v = new GameView(this.built, this.q, this.A, this.pipe, this.r, this.viewSettings());
      await Promise.all([v.load(), Promise.race([this.audio.unlock(), new Promise((r) => setTimeout(r, 2500))])]);
      if (id !== this.loadId) {
        v.dispose();
        return;
      }
      v.aspect(innerWidth, innerHeight);
      this.view = v;
      L.set(0.92);
      await new Promise((r) => setTimeout(r, 20));
      const cp = checkpoint ? this.save.book(n).checkpoint : null;
      this.newSession(cp && cp.level === n ? cp : null);
      if (!this.test) await v.warm(this.r);
      void this.audio
        .preload([
          def.env.ambience,
          'amb_indoor',
          'mus_tension',
          'mus_chase',
          // Vorspann gesprochen: nur die zehn Staedte mit Aufnahme. Omsk und Kasan zeigen bis zur Freigabe den Text
          ...(n <= 10 ? ['vo_intro' + String(n).padStart(2, '0')] : []),
        ])
        .then(() => this.audio.preload(['sir_far', 'siren_far', 'sir_near', 'siren_near', 'sir_pass']));
      if (id !== this.loadId) return;
      L.set(1);
      if (A) {
        // Ab hier laeuft nur die Kamera; die Sitzung beginnt erst mit der Bestaetigung
        this.state = 'ARRIVAL';
        this.audio.loop(def.env.ambience, 0.55, 'ambient', 2);
        A.ready();
      } else this.begin(!cp && !scene);
    } catch (e) {
      if (id !== this.loadId) return;
      console.error(e);
      this.endSession();
      this.state = 'ERROR';
      this.input.unlock();
      this.swap(
        this.scr.error(e instanceof Error ? e.message : String(e), () => {
          void this.start(n, checkpoint, scene);
        }),
      );
    }
  }
  /** Spieltest-Szene: eigener, getrennter Lauf ohne jeden Schreibzugriff auf den Spielstand. */
  private scene: Probe | null = null;
  probe(id: Probe['id']): void {
    const p = PROBES.find((q) => q.id === id);
    if (p) void this.start(p.level, false, p, p.film);
  }
  /** In diesem Lauf gefundene Sammlerstuecke */ private pieces: string[] = [];
  /** Anhaenger oder Handschuhe gewechselt: im laufenden Spiel sofort zu sehen */
  worn(): void {
    this.applySettings();
    this.view?.outfit();
  }
  /** Was heute Nacht gefragt wurde, fragt morgen nicht gleich der Erste wieder */
  private overheard(): void {
    if (!this.session || this.scene) return;
    this.save.data.talked = this.session.bureau.past.slice(-12);
    this.save.write();
  }
  private newSession(cp: Checkpoint | null): void {
    this.overheard();
    this.pieces = [];
    const P = this.scene,
      s = new GameSession(
        this.built!,
        P
          ? { difficulty: this.settings.difficulty, owned: [], ...probeOpts(P) }
          : {
              difficulty: this.settings.difficulty,
              // Ein geladener Stand behaelt seinen Startwert, ein neuer Versuch bekommt einen neuen
              seed: cp?.seed ?? (this.test ? (this.seed ?? this.built!.def.seed) + this.attempt : Date.now() & 0xffffff),
              collected: cp?.collected,
              owned: this.save.data.collection.own,
              talked: this.save.data.talked,
              batteries: cp?.batteries,
              energy: cp?.energy,
              misha: cp?.misha,
              more: cp?.more,
              fate: { off: this.settings.difficulty === 'easy' && !this.settings.mishaFate },
              avoid: this.save.data.ambush[this.level],
              tally: cp?.tally,
              // Vor dem Start gewaehlt; ein geladener Stand behaelt die Ausruestung seines Laufs
              gear: cp ? cp.gear : this.save.data.gear,
              spent: cp?.spent,
              mission: cp?.mission ?? null,
              state: cp?.state ?? null,
              papers: !cp && this.save.data.dossier.carry ? [this.save.data.dossier.carry] : undefined,
            },
      );
    if (cp) s.time = cp.time;
    if (P) beginProbe(P, s);
    this.session = s;
    this.view!.attach(s);
    this.hud = new Hud(s, this.built!, this.settings, this.input);
    this.dir = new AudioDirector(this.audio, s, this.built!);
    this.dir.cue = (c) => this.hud?.sound(c.key, c.dir);
    const b = s.bus,
      H = this.hud,
      d = this.built!.def;
    if (P) {
      H.el.append(h('div', { class: 'probe' }, t('probe.tag')));
      H.caption(P.todo[lang()], 9);
    }
    if (this.input.free) H.note(t('hint.freeMouse'), 14);
    this.tut = this.level === 1 && !cp ? 1 : 0;
    this.tutT = 0;
    b.on('hint', (e) => H.caption(e.key === 'friend.tip' ? d.night.tip[lang()] : t(e.key), e.dur ?? 3.5));
    b.on('inventory', (e) => this.inventory(e.swap));
    b.on('sack', (e) => this.sack(e));
    b.on('collect', (e) => {
      if (!this.scene) this.save.collect(e.id);
      this.input.rumble(0.25, 90);
      if (e.total === 1) setTimeout(() => this.session === s && H.caption(t('hint.stage1'), 4), 2200);
      if (e.total === 3) H.caption(t('hint.stage3'), 5);
      if (e.total === 6) H.caption(t('hint.stage6'), 5);
      if (!this.scene && this.settings.difficulty === 'easy' && (e.total === 3 || e.total === 6)) {
        const q = s.snapshot();
        if (q) {
          this.save.checkpoint({ level: this.level, ...q, time: s.time, difficulty: 'easy' });
          H.sound('hint.checkpoint');
        }
      }
    });
    b.on('goal', (e) => {
      const g = s.goal!;
      if (this.state !== 'INTRO') H.objective(g.unit[lang()] + ' ' + g.count.join('/'), g.task[lang()], 7);
      if (e.phase > 0) {
        this.input.rumble(0.25, 90);
        this.audio.play('stamp', { gain: 0.35, dry: true });
      }
      const q = this.scene || this.settings.difficulty !== 'easy' || e.phase === 0 || s.done ? null : s.snapshot();
      if (q) {
        this.save.checkpoint({ level: this.level, ...q, time: s.time, difficulty: 'easy' });
        H.sound('hint.checkpoint');
      }
    });
    b.on('hail', (e) => HAIL[e.kind].forEach((id, i) => setTimeout(() => this.audio.play(id, { at: e, ref: 5, gain: 0.8 }), i * 260)));
    b.on('exitUnlocked', () => {
      void this.audio.preload(['ride_' + s.film.kind]);
      H.objective(t(s.goal ? 'hint.extraExit' : 'hint.exit'), (s.goal?.exitLine ?? this.built!.def.exitText)[lang()], 7);
    });
    b.on('fx', ({ fx }) => {
      if (fx.type === 'voice') this.voice('vo_' + fx.id, fx.id);
    });
    b.on('capture', () => {
      this.state = 'CAPTURE';
      H.toggleMap(false);
      H.toggleInventory(false);
      H.el.classList.add('off');
      this.input.rumble(1, 700);
    });
    b.on('quote', (e) => H.quote(e.i));
    b.on('notice', (e) => {
      H.notice(e.key, e.dur);
      if (e.key === 'fate.warn') this.input.rumble(0.7, 300);
    });
    b.on('ghost', (e) => {
      if (e.e === 'hit') {
        // Die Taschen verschwinden; die Karte bleibt, denn der Fluchtweg soll sofort lesbar sein
        H.toggleInventory(false);
        this.input.rumble(1, 420);
      } else if (e.e === 'gone' && s.daze > 0 && !this.save.data.warnedGhost && !this.scene) {
        // Nur beim allerersten Mal: ein Satz, wie man ihr entkommt
        this.save.data.warnedGhost = true;
        this.save.write();
        setTimeout(() => this.session === s && H.caption(t('hint.ghost'), 5), 5200);
      }
    });
    b.on('say', (e) => {
      if (e.id !== 'static' && s.night.guise !== 'unknown')
        H.spoken('say.' + e.id, this.level === 16 ? SHOUT_CS[e.id] : STR[`say.${e.id}`][2]);
    });
    b.on('talk', (e) => H.talk(e.open, this.input.device));
    // Der Untertitel erscheint, wenn die Zeile wirklich beginnt, und bleibt, solange sie laeuft
    this.dir!.show = (e, dur) => {
      const p = s.player;
      if (this.state === 'OUTRO') this.scr.filmLine(this.cur, e.id, dur);
      else H.voice(e.id, Math.atan2(-(e.q.x - p.x), -(e.q.z - p.z)) - p.yaw, dur);
    };
    b.on('helped', (e) => {
      if (!this.scene) this.save.helped(this.level, s.light.energy, s.friend.save());
      H.caption(t('hint.helped', { n: e.gain }), 4);
      this.input.rumble(0.3, 120);
    });
    b.on('enemy', (e) => {
      if ((e.e === 'startle' || e.e === 'burst') && !this.scene) this.save.ambushed(this.level, s.ambushed);
      if (e.e === 'burst') this.input.rumble(0.9, 260);
    });
    b.on('vest', () => {
      H.caption(t('hint.vest'), 4);
      this.audio.play('grab', { gain: 0.9 });
      this.input.rumble(1, 320);
    });
    b.on('burst', (e) => {
      H.caption(t(e.hit ? 'hint.burstHit' : 'hint.burstMiss'), 2.2);
      this.input.rumble(1, e.hit ? 260 : 140);
    });
    b.on('topple', (e) => {
      if (e.e === 'land' && Math.hypot(e.x - s.player.x, e.z - s.player.z) < 12) this.input.rumble(0.9, 220);
    });
    b.on('home', (e) => {
      if (e.k === 'loot') {
        if (e.id === 'piece') {
          // Sofort gespeichert: Wer danach stirbt oder den Browser schliesst, behaelt es
          if (e.doc && !this.scene && this.save.piece(e.doc)) this.pieces.push(e.doc);
          H.trophy(e.doc!);
          this.audio.play('stamp', { gain: 0.5, dry: true });
          this.input.rumble(0.5, 220);
          return;
        }
        H.found(e.id as LootId, e.doc);
        this.input.rumble(LOOT[e.id as LootId].rarity === 'common' ? 0.2 : 0.5, 120);
        if (e.doc && !this.scene) this.save.filed(e.doc);
      } else if (e.k === 'empty') H.caption(t('find.empty'), 1.8);
      else if (e.k === 'locked') H.caption(t('find.locked'), 3);
      else if (e.k === 'shelf') H.caption(t('find.shelf'), 3.5);
      else if (e.k === 'riddle') H.caption(RIDDLES[this.level]?.clue[lang()] ?? '', 9);
      else if (e.k === 'wrong') H.caption(t('find.wrong'), 3);
      else if (e.k === 'phone') H.notice('find.phone', 4);
      else if (e.k === 'called') H.notice('find.called', 4);
      else if (e.k === 'lookout') H.notice('find.lookout', 3.5);
      else if (e.k === 'smash') {
        H.caption(t('find.smash'), 2.5);
        this.input.rumble(0.9, 260);
      } else if (e.k === 'gift') H.caption(t('find.tea'), 3);
    });
    b.on('witness', () => H.sound('hint.witness'));
    b.on('routes', () => {
      H.routes();
      H.caption(t('hint.routes'), 6);
    });
    b.on('rule', (e) => {
      if (e.k === 'tick') return H.tick(e.v);
      if (e.k === 'piece') {
        // Jemand ueberreicht es: gespeichert wie ein Fund
        if (!this.scene && this.save.piece(e.id)) this.pieces.push(e.id);
        H.trophy(e.id);
        this.audio.play('stamp', { gain: 0.5, dry: true });
        return;
      }
      // Der erklaerende Satz kommt genau dann, wenn man die Regel im Raum erlebt
      if (e.k === 'learn') H.caption(d.night.learn[lang()], 6.5);
      else if (e.k === 'plan') H.caption(t('hint.plan' + e.route), 6);
      else if (e.k === 'note') H.caption(e.text[lang()], e.dur);
      else if (e.k === 'paper') H.paper(e.id);
    });
    b.on('gameover', () => this.gameOver());
    b.on('complete', () => this.complete());
    b.on('stun', () => this.input.rumble(0.6, 160));
    b.on('state', (e) => {
      if (e.k === 'grab') this.input.rumble(0.9, 260);
      else if (e.k === 'tug') this.input.rumble(0.45, 60);
      else if (e.k === 'free') this.input.rumble(0.8, 200);
      else if (e.k === 'shove') this.input.rumble(0.5, 140);
      if (!this.scene && e.k === 'found' && e.id) this.save.found(e.id as PaperId);
      if (!this.scene && e.k === 'free' && this.save.award('entkommen', this.level)) this.early.push('entkommen');
      if (e.k === 'block' && this.settings.hints && !this.told) {
        this.told = true;
        H.caption(
          t('hint.block', {
            shove: keyLabel('shove', this.settings, this.input.device),
            interact: keyLabel('interact', this.settings, this.input.device),
          }),
          5,
        );
      }
      if (e.k === 'alibi') H.sound('hint.alibi');
      else if (e.k === 'paper') H.sound('hint.paper.' + e.id);
      else if (e.k === 'found') H.sound('hint.found.' + e.id);
    });
    b.on('enemy', (e) => {
      if (e.e === 'chase') {
        this.input.rumble(0.5, 220);
        // Beginnt eine Jagd, verschwinden die Taschen von selbst; die Karte bleibt, wo der Spieler sie haben will
        H.toggleInventory(false);
      }
    });
  }
  private voice(clip: string, id: string): void {
    const m = this.audio.voiceText(id);
    if (m && this.settings.subtitles) {
      const parts = t('vo.' + id).split(/(?<=[.?!])\s+/),
        per = m.dur / parts.length;
      parts.forEach((p, i) =>
        setTimeout(
          () => {
            if (this.state === 'PLAYING' || this.state === 'INTRO') this.hud?.caption(p, per + 0.4);
          },
          i * per * 1000 + 500,
        ),
      );
    }
    void clip;
  }
  /** Laufende Zielerfassung und Ankunftsfahrt */ private arrival: Arrival | null = null;
  private begin(first: boolean, arrived = false): void {
    this.swap(null);
    this.input.release();
    this.input.game = true;
    this.ui.prepend(this.hud!.el);
    this.acc = 0;
    this.last = performance.now();
    if (this.input.device !== 'touch') this.input.lock();
    const intro =
      first &&
      !arrived &&
      !this.settings.skipIntro &&
      !this.test &&
      !(this.save.book(this.level).stats[this.level]?.deaths || this.save.book(this.level).stats[this.level]?.runs);
    this.state = intro ? 'INTRO' : 'PLAYING';
    this.introT = 0;
    const d = this.built!.def;
    this.hud!.el.classList.toggle('off', intro);
    if (first && this.level > 10) {
      // Keine Roboterstimme: Der Vorspann der Zusatznaechte, von Omsk und Kasan ist nur zu lesen
      setTimeout(() => (this.state === 'PLAYING' || this.state === 'INTRO') && this.hud?.caption(d.intro[lang()], 6), 700);
      if (!isExtra(this.level) && !intro) this.hud!.objective(d.city[lang()], d.date, 4);
    } else if (first) {
      void this.audio.clip('vo_' + d.id.replace('l', 'intro'), { gain: 0.85, dry: true });
      this.voice('', d.id.replace('l', 'intro'));
      if (!intro) this.hud!.objective(d.city[lang()], d.date, 4);
    }
    if (intro) {
      const e = h(
        'div',
        { class: 'scr', style: 'pointer-events:none' },
        h(
          'div',
          { class: 'obj on', style: 'left:6.2vw;transform:none;text-align:left;top:auto;bottom:11vh' },
          h('b', { style: 'font-size:4rem' }, d.city[lang()]),
          h('span', {}, `${native(d)} · ${d.date}`),
        ),
        h(
          'div',
          { class: 'k', style: 'position:absolute;right:3vw;bottom:4vh' },
          `${this.settings.keys.pause === 'Escape' ? 'Esc' : ''} — ${t('ui.skip')}`,
        ),
      );
      this.swap(e);
    }
  }
  restart(): void {
    if (!this.built || !this.view) {
      this.play(this.level);
      return;
    }
    if (this.requality) {
      void this.start(this.level, false);
      return;
    }
    this.modal?.remove();
    this.modal = null;
    this.stack = [];
    this.closeSession();
    if (!this.scene) this.save.checkpoint(null, this.level);
    this.attempt++;
    this.newSession(null);
    this.begin(!this.scene);
    this.hud!.el.classList.remove('off');
    this.audio.suspend(false);
  }
  private closeSession(): void {
    this.leaveHome();
    this.dir?.dispose();
    this.dir = null;
    this.hud?.dispose();
    this.hud = null;
    this.session?.dispose();
    this.session = null;
    this.bot = null;
  }
  private endSession(): void {
    this.arrival?.dispose();
    this.arrival = null;
    this.closeSession();
    if (this.view) {
      const v = this.view;
      this.view = null;
      const keep = new Set<string>();
      v.dispose();
      this.A.release((k) => keep.has(k));
      this.r?.renderLists.dispose();
    }
    this.modal?.remove();
    this.modal = null;
  }
  pause(): void {
    if (this.state !== 'PLAYING') return;
    this.state = 'PAUSED';
    this.input.game = false;
    this.input.release();
    this.input.unlock();
    this.hud?.el.classList.add('off');
    this.audio.muffle(0.55);
    this.audio.stopLoops([this.built!.def.env.ambience], 0.3);
    this.stack = [];
    this.show('pause');
  }
  resume(): void {
    if (this.state !== 'PAUSED') return;
    if (this.requality) {
      this.toast(t('s.quality') + ': ' + t('ui.restart'));
    }
    this.stack = [];
    this.swap(null);
    this.hud?.el.classList.remove('off');
    this.state = 'PLAYING';
    this.input.release();
    this.input.game = true;
    this.input.lock();
    this.audio.muffle(0);
    this.last = performance.now();
    this.acc = 0;
  }
  private inventory(swap = -1): void {
    if (!this.hud) return;
    // Im Griff oder im Verhoer hat niemand eine Hand fuer die Tasche frei
    if (this.session!.bureau.pinned) return;
    const v = this.hud.toggleInventory(undefined, this.input.device, swap);
    this.audio.play(v ? 'bag_open' : 'bag_close', { gain: 0.6, dry: true });
  }
  /** Was die Tasche meldet: kurze Zeile, Klang und Handgefuehl */
  private sack(e: SackEvent): void {
    const H = this.hud!,
      A = this.audio,
      n = 'id' in e && e.id in ITEM ? ITEM[e.id as ItemId].name[lang()] : '';
    if (e.k === 'got') {
      H.caption(t('sack.got', { n: n + (e.n > 1 ? ' ×' + e.n : '') }), 2.6);
      A.play('item_pick', { gain: 0.55, dry: true });
    } else if (e.k === 'full') H.caption(t('sack.full', { n }), 3.2);
    else if (e.k === 'refuse') {
      H.refuse('sack.no.' + e.why);
      A.play('item_no', { gain: 0.4, dry: true });
    } else if (e.k === 'use') A.play('use_' + e.id, { gain: 0.75, dry: true, id: 'use' });
    else if (e.k === 'stop') H.caption(t('sack.stop'), 1.8);
    else if (e.k === 'done') {
      // Geworfenes und Hingestelltes meldet sich selbst
      if (e.id !== 'cracker' && e.id !== 'pradio') H.caption(ITEM[e.id].effect[lang()], 3);
      if (e.id === 'battery' || e.id === 'cell50') this.input.rumble(0.2, 90);
    } else if (e.k === 'drop') A.play('item_drop', { gain: 0.5, dry: true });
    else if (e.k === 'power') H.caption(t('sack.power'), 4);
  }
  private gameOver(): void {
    const s = this.session!;
    this.state = 'GAME_OVER';
    this.input.game = false;
    this.input.unlock();
    if (!this.scene) this.save.death(this.level, s.time);
    this.audio.stopLoops([], 0.6);
    const cp = this.scene ? null : this.save.book(this.level).checkpoint;
    this.swap(
      this.scr.over({
        level: this.level,
        posters: s.collected.size,
        time: s.time,
        kind: s.captureKind,
        goal: s.goal ? { unit: s.goal.unit, count: s.goal.count, note: s.goal.result() } : undefined,
        cp: !!cp && cp.level === this.level,
      }),
    );
  }
  /** Flucht geschafft: sofort speichern, dann das Schlussbild, dann der Fahrschein. Jeder Schritt genau einmal. */
  private complete(): void {
    if (this.state === 'OUTRO') return;
    const s = this.session!,
      d = this.built!.def,
      B = this.save.book(this.level),
      was = B.stats[this.level]?.best ?? 0,
      had = B.completed.includes(this.level),
      loud = geared(s.gear),
      was2 = B.stats[this.level]?.geared ?? 0,
      next = this.scene ? null : this.save.complete(this.level, s.time, s.gear),
      still = this.settings.calmCam || this.settings.reducedMotion,
      gifts = this.scene || had ? [] : prizes(this.level);
    this.result = {
      next,
      fresh: !had && !!next,
      newBest: !this.scene && (!(loud ? was2 : was) || s.time < (loud ? was2 : was)),
      item: this.scene || had ? null : (GEAR.find((g) => g.level === this.level)?.id ?? null),
      charm: gifts[0] ?? '',
      pieces: [...this.pieces, ...gifts.slice(1)],
      awards: this.scene ? [] : [...this.early, ...this.save.file(this.level, s.bureau.tally, s.bureau.susp.level)],
    };
    this.early = [];
    // Das erste Andenken haengt sofort an der Lampe
    if (this.result.charm && !this.save.data.collection.charm) this.save.wear('charm', this.result.charm);
    this.state = 'OUTRO';
    this.finishes++;
    if (this.settings.arrival)
      void atlas().then(
        (P) => {
          if (this.state === 'OUTRO') this.paper = P;
        },
        () => undefined,
      );
    this.outroT = 0;
    this.input.game = false;
    this.input.release();
    this.input.unlock();
    this.hud?.talk(null, this.input.device);
    this.hud?.toggleMap(false);
    this.hud?.toggleInventory(false);
    this.hud?.el.classList.add('off');
    this.audio.stopLoops([d.env.ambience], 1.6);
    this.cues = [...(RIDE_CUES[s.film.kind] ?? RIDE_CUES.bus), ...(s.late ? LATE : [])].sort((a, b) => a[0] - b[0]);
    this.swap(this.scr.outro({ level: this.level, outro: (this.session!.goal?.outro ?? d.outro)[lang()], still }, () => this.skipOutro()));
  }
  private result: {
    next: number | null;
    fresh: boolean;
    newBest: boolean;
    item: GearId | null;
    charm: string;
    pieces: string[];
    awards: AwardId[];
  } = {
    next: null,
    fresh: false,
    newBest: false,
    item: null,
    charm: '',
    pieces: [],
    awards: [],
  };
  /** Schon waehrend des Laufs verdient, auf dem Ergebnisschein noch zu zeigen */ private early: AwardId[] = [];
  /** Hinweis zum Beiseiteschieben: einmal je Sitzung */ private told = false;
  private outroT = 0;
  /** Klaenge der Abfahrt mit ihrer Filmzeit; jeder erklingt einmal */ private cues: Cue[] = [];
  /** Wie oft der Abschluss in diesem Lauf ausgeloest wurde (Pruefwert fuer Tests) */ private finishes = 0;
  /** Bestaetigungen aus der Flucht (E, A, Tippen) duerfen weder das Schlussbild noch den Fahrschein sofort ausloesen. */
  private guard = 0;
  private cue(c: Cue): void {
    const [, id, gain, clip] = c;
    if (clip) void this.audio.clip(id, { gain, bus: 'sfx', dry: true });
    else this.audio.play(id, { gain, dry: true });
  }
  /** Landkarte fuer die Heimkehr; geladen, waehrend die Abfahrt laeuft */ private paper: AtlasPainter | null = null;
  private home: Homecoming | null = null;
  private goHome(): void {
    if (this.home || !this.paper || !this.built) return;
    const d = this.save.data;
    this.home = new Homecoming(
      { stage: this.ui, view: this.canvas, sound: (k, g = 0.5) => this.audio.play(k, { gain: g, dry: true }) },
      this.paper,
      this.built,
      this.level,
      { done: [...d.completed, ...d.extra.completed], secret: this.save.open(SECRET) },
      this.settings.calmCam || this.settings.reducedMotion,
    );
    this.home.el.addEventListener('click', () => this.skipOutro());
  }
  private leaveHome(): void {
    this.home?.dispose();
    this.home = this.paper = null;
  }
  /** Vom Ergebnis zurueck auf die Landkarte, die Akte dieser Stadt aufgeschlagen */
  toMap(n: number): void {
    this.toMenu();
    lookAt(n);
    this.show('atlas');
  }
  private skipOutro(): void {
    if (this.state === 'OUTRO' && this.outroT > 0.7) this.showResult();
  }
  private showResult(): void {
    if (this.state !== 'OUTRO') return;
    // Die gestempelte Karte liegt hinter der Akte, auch wenn die Abfahrt uebersprungen wurde
    if (!this.home) this.goHome();
    this.home?.finish();
    const s = this.session!,
      d = this.built!.def,
      { next, newBest, item, charm, pieces, awards } = this.result,
      st = this.save.book(this.level).stats[this.level],
      kit = geared(s.gear);
    this.guard = performance.now() + 650;
    this.cues = [];
    this.audio.stopLoops([], 1.2);
    if (this.level === FINALE && !this.scene) {
      this.state = 'CAMPAIGN_COMPLETE';
      void this.audio.clip('vo_finale', { gain: 0.9 });
      this.audio.loop('mus_finale', 0.9, 'music', 1);
      this.swap(this.scr.finale(() => this.swap(this.scr.roll(() => this.toMenu()))));
      return;
    }
    this.state = 'CHAPTER_COMPLETE';
    setTimeout(() => this.state === 'CHAPTER_COMPLETE' && this.audio.play('stamp', { gain: 0.8, dry: true }), 420);
    this.swap(
      this.scr.slip({
        level: this.level,
        time: s.time,
        best: (kit ? st?.geared : st?.best) || s.time,
        gear: kit ? s.gear : null,
        item,
        runs: st?.runs ?? 1,
        badge: st?.badge ?? false,
        rule: d.night.rule,
        feat: s.tally.feat,
        misha: s.friend.dead ? 'dead' : !s.friend.absent ? 'with' : s.friend.following ? 'behind' : s.friend.order > 1 ? 'alone' : 'away',
        newBest,
        stuns: s.tally.stuns,
        escapes: s.tally.escapes,
        next,
        outro: d.outro[lang()],
        probe: !!this.scene,
        goal: s.goal ? { unit: s.goal.unit, count: s.goal.count, note: s.goal.result() } : undefined,
        charm,
        pieces,
        state: { ...s.bureau.tally },
        secrets: [s.homes.secretsFound, s.homes.secrets],
        items: s.tally.items,
        flats: [s.homes.combed, s.homes.list.length],
        fresh: this.result.fresh,
        over: !!this.home,
        errors: s.bureau.errors,
        awards,
      }),
    );
  }
  // ---------------------------------------------------------------- Schleife
  private loop = (now: number): void => {
    this.raf = requestAnimationFrame(this.loop);
    const lim = this.settings.fpsLimit;
    if (lim && now - this.last < 1000 / lim - 1.5) return;
    const raw = (now - this.last) / 1000;
    this.last = now;
    const dt = Math.min(0.1, Math.max(0, raw));
    if (this.stepping) return;
    try {
      this.frame(dt);
    } catch (e) {
      this.errors.push(String(e));
      console.error(e);
    }
    this.ft.push(raw);
    if (this.ft.length > 90) this.ft.shift();
    if (this.settings.fps && this.hud && this.frames % 20 === 0) {
      const a = [...this.ft].sort((x, y) => y - x),
        m = this.ft.reduce((x, y) => x + y, 0) / this.ft.length;
      this.hud.showFps(
        `${(1 / m).toFixed(0)} fps · 1% ${(1 / a[0]).toFixed(0)} · ${this.gl.calls} dc · ${(this.gl.tris / 1000).toFixed(0)}k · ${this.pipe.sh}p`,
      );
    } else if (!this.settings.fps && this.frames % 60 === 0) this.hud?.showFps('');
    this.auto(raw);
  };
  /** Anpassbare Aufloesung, siehe render/adapt.ts. Nur im laufenden Spiel; Menues und Ladebilder zaehlen nicht. */
  private auto(raw: number): void {
    if (this.test || this.state !== 'PLAYING') return;
    if (!this.settings.adaptive) {
      if (this.pipe.scale !== 1) {
        this.adapt.reset();
        this.pipe.scale = 1;
      }
      return;
    }
    this.adapt.use(this.settings.retro ? RASTER_STEPS : STEPS);
    if (this.adapt.add(raw)) this.pipe.scale = this.adapt.scale;
  }
  private frame(dt: number): void {
    this.frames++;
    const pad = this.input.poll(dt),
      s = this.session,
      v = this.view;
    this.r.info.reset();
    if (this.arrival) this.arrive(dt);
    else if (this.state === 'MAIN_MENU' && this.menuView && !this.root()?.classList.contains('atlas')) {
      // Unter der Landkarte ist die Szene nicht zu sehen und steht still
      this.menuT += dt;
      this.menuView.menu(dt, this.menuT, this.settings.reducedMotion, MENU_CAM, (id, gain, x, z, rate) =>
        this.audio.play(id, { gain: gain * 0.8, at: { x, y: 1.2, z }, ref: 9, rate, bus: 'ambient', limit: 2 }),
      );
      this.menuSound();
      this.menuView.render();
    } else if (s && v && this.state !== 'LOADING') {
      if (this.state === 'INTRO') {
        this.introT += dt;
        if (this.introT >= INTRO_TIME) {
          this.state = 'PLAYING';
          this.swap(null);
          this.hud!.el.classList.remove('off');
          const d = this.built!.def;
          const g = s.goal;
          this.hud!.objective(d.title[lang()], g ? g.task[lang()] : d.mechanicText[lang()], 6);
          this.input.release();
        }
      }
      if (this.state === 'PLAYING' || this.state === 'CAPTURE') {
        this.acc += dt;
        let first = true,
          n = 0;
        while (this.acc >= STEP && n < 8) {
          this.acc -= STEP;
          n++;
          this.tick(this.state === 'PLAYING' ? this.input.frame(pad, first) : NO_INPUT);
          first = false;
        }
        if (n === 8) this.acc = 0;
      }
      const paused = this.state === 'PAUSED';
      if (this.state === 'OUTRO' && this.home) {
        this.home.update(dt);
        if (this.home.done) this.showResult();
      } else if (this.state === 'OUTRO') {
        const D = SHOT.end;
        this.outroT += dt;
        while (this.cues.length && this.cues[0][0] <= this.outroT) this.cue(this.cues.shift()!);
        s.epilogue(dt, this.outroT);
        v.outro(dt, Math.min(D, this.outroT), s, this.settings.calmCam || this.settings.reducedMotion, !this.paper);
        this.cur?.classList.toggle('inside', this.outroT >= SHOT.inside && this.outroT < SHOT.out);
        this.cur?.classList.toggle('out', this.outroT >= SHOT.out);
        v.render();
        if (this.outroT >= D) {
          this.goHome();
          if (this.home) this.swap(this.home.el);
          else this.showResult();
        }
      } else if (this.session && this.state !== 'CHAPTER_COMPLETE' && this.state !== 'CAMPAIGN_COMPLETE') {
        if (!paused) {
          const draw = (): void =>
            v.update(dt, s, {
              map: this.hud?.mapOpen ?? false,
              intro: this.state === 'INTRO' ? Math.max(0.001, this.introT / INTRO_TIME) : 0,
              paused,
            });
          if (this.state === 'PLAYING') v.between(s, this.acc / STEP, this.input.pendingLook, draw);
          else draw();
        }
        if (!paused || this.frames % 6 === 0) v.render();
        this.hud?.update(paused ? 0 : dt, v.cam, this.input.device);
        this.dir?.update(dt, paused);
        if (this.tut && this.state === 'PLAYING') this.tutorial(dt);
      }
    }
    this.gl.calls = this.r.info.render.calls;
    this.gl.tris = this.r.info.render.triangles;
  }
  /** Zielerfassung, Fahrt und Uebergang. Solange sie laeuft, tickt die Sitzung nicht: keine Zeit, kein Verbrauch, keine Gegner. */
  private arrive(dt: number): void {
    const A = this.arrival!,
      s = this.session,
      v = this.view;
    A.update(dt);
    if (A.world && s && v) {
      // Steht das Bild (ruhige Kamera, schwaches Geraet), genuegt jedes dritte Zeichnen
      const still = A.still;
      if (!still || A.phase !== 'flight' || this.frames % 3 === 0) {
        v.arrive(dt, s, FLIGHTS[this.level], A.clock, A.mix, still);
        v.render();
      }
    }
    if (!A.done || !s || !v) return;
    this.arrival = null;
    v.landed();
    this.begin(!this.scene, true);
    A.dispose();
    const d = this.built!.def;
    if (d.card) this.hud!.card(d.card.over[lang()], d.card.big, d.card.rows);
    else this.hud!.title(d.title[lang()], `${d.city[lang()]} · ${d.date}`);
  }
  private tick(f: InputFrame): void {
    if (this.session) this.view?.snap(this.session);
    if (this.session) this.session.covered = !!this.hud?.mapOpen;
    this.session?.tick(STEP, this.bot && this.state === 'PLAYING' ? this.bot.step() : f);
  }
  /** Lernweg in Kapitel 1: umsehen, Licht, Karte. */
  private tutorial(dt: number): void {
    const s = this.session!,
      k = this.settings.keys,
      H = this.hud!,
      d: Device = this.input.device;
    this.tutT += dt;
    const L = (a: 'light' | 'map'): string =>
      d === 'pad' ? { light: 'X/□', map: 'View' }[a] : d === 'touch' ? '●' : k[a].replace('Key', '');
    if (this.tut === 1 && this.tutT > 13 && !s.light.on) {
      H.caption(`[${L('light')}] ${t('tut.light')}`, 5);
      this.tut = 2;
      this.tutT = 0;
    } else if (this.tut === 1 && s.light.on) {
      this.tut = 2;
      this.tutT = 0;
    } else if (this.tut === 2 && this.tutT > 4) {
      if (!H.mapOpen) H.caption(`[${L('map')}] ${t('tut.map')}`, 5);
      this.tut = 3;
      this.tutT = 0;
    } else if (this.tut === 3 && s.stage >= 3 && s.enemy.dangerous) {
      H.caption(`[${L('light')}] ${t('tut.stun')}`, 6);
      this.tut = 0;
    }
  }
  // ---------------------------------------------------------------- Testadapter (?test=1): steuert echte Aktionen, setzt nie Fortschritt
  readonly api = {
    state: () => ({
      state: this.state,
      level: this.level,
      collected: this.session ? [...this.session.collected] : [],
      active: this.session?.active ?? [],
      stage: this.session?.stage ?? 0,
      enemy: this.session?.enemy.state,
      dist: this.session ? this.session.enemy.dist(this.session.player) : 0,
      energy: this.session?.light.energy ?? 0,
      cooldown: this.session?.light.cooldown ?? 0,
      hidden: this.session?.hidden ?? -1,
      outro: this.outroT,
      talk: this.session?.talk ? { who: this.session.talk.who, line: this.session.talk.line, t: this.session.talk.t } : null,
      finishes: this.finishes,
      exit: this.session?.exitOpen ?? false,
      light: this.session?.light.on ?? false,
      map: this.hud?.mapOpen ? [...this.hud.shown] : null,
      time: this.session?.time ?? 0,
      x: this.session?.player.x,
      y: this.session?.player.y,
      z: this.session?.player.z,
      errors: this.errors,
      failed: this.A.failed,
      loops: this.audio.loopCount,
      gl: { ...this.gl },
      mem: { ...this.r.info.memory },
      frames: this.frames,
    }),
    play: (n: number) => {
      this.dev = true;
      this.play(n);
    },
    bot: (on: boolean, fight = true) => {
      if (on && this.session) {
        this.bot = this.bot?.s === this.session ? this.bot : new Bot(this.session);
        this.bot.fight = fight;
      } else this.bot = null;
    },
    /** n Simulationsschritte ohne Rendern, dann auf Wunsch ein echtes Bild. */
    step: (n: number, f: Partial<InputFrame> = {}, draw = true) => {
      const was = this.stepping;
      this.stepping = true;
      for (let i = 0; i < n && (this.state === 'PLAYING' || this.state === 'CAPTURE'); i++) {
        this.tick({ ...NO_INPUT, ...f, ...(i ? { interact: false, light: false, stun: false } : {}) });
      }
      if (draw && this.session && this.view) {
        for (let i = 0; i < 4; i++) this.view.update(0.05, this.session, { map: this.hud?.mapOpen ?? false, intro: 0, paused: false });
        this.r.info.reset();
        this.view.render();
        this.gl.calls = this.r.info.render.calls;
        this.gl.tris = this.r.info.render.triangles;
        this.hud?.update(0.05, this.view.cam, this.input.device);
      }
      this.stepping = was;
      return this.api.state();
    },
    /** Lageplan der laufenden Karte als Bild (tools/ui-pictures.mjs) */
    plan: (size: number) => paintMap(this.built!, size).toDataURL('image/webp', 0.72),
    /** Ankunftsfahrt zur Sekunde t zeichnen; mix fuehrt in die Augen des Spielers */
    flight: (t: number, mix = 0) => {
      if (!this.session || !this.view) return;
      for (let i = 4; i >= 0; i--) this.view.arrive(0.1, this.session, FLIGHTS[this.level], Math.max(0, t - i * 0.1), mix, false);
      this.view.render();
      return FLIGHTS[this.level].dur;
    },
    /** Heimkehr auf der Karte bis zur Sekunde t vorspulen (Bildproben) */
    homeward: async (t: number) => {
      this.paper ??= await atlas();
      this.goHome();
      if (!this.home) return;
      if (this.cur !== this.home.el) this.swap(this.home.el);
      for (let i = 0; i < t / 0.05; i++) this.home.update(0.05);
    },
    /** Menuegeschichte auf Sekunde t eines Durchlaufs stellen und zeichnen */
    menuAt: (t: number, seed = 0) => {
      const v = this.menuView,
        F = v?.tale;
      if (!v || !F) return null;
      F.seek(Math.max(0, t - 1.2), seed);
      for (let i = 0; i < 24; i++) v.menu(0.05, 0, false, MENU_CAM);
      v.render();
      return F.beat;
    },
    /** Schlussbild an die Stelle u (0..1) setzen und zeichnen. */
    outro: (u: number) => {
      if (this.state !== 'OUTRO' || !this.session || !this.view) return;
      const D = SHOT.end;
      this.outroT = u * D;
      // Vom Anfang her aufbauen: Federung, Tueren und Figuren haben dann ihren wirklichen Zustand
      for (let t = Math.max(0, u * D - 1.5); t < u * D; t += 0.05) this.session.epilogue(0.05, t);
      for (let i = 0; i < 6; i++) this.view.outro(0.05, u * D, this.session, false, !this.paper);
      this.view.render();
    },
    /** Aufbau einer Spieltest-Szene in der laufenden Sitzung (fuer Bildnachweise) */
    setup: (id: string) =>
      beginProbe(
        PROBES.find((q) => q.id === id)!,
        this.session!,
      ),
    probe: (id: string) => {
      this.dev = true;
      this.probe(id as Probe['id']);
    },
    freeze: (v: boolean) => {
      this.stepping = v;
    },
    app: this as App,
  };
}
