import type { Difficulty } from '../gameplay/difficulty';
import type { Lang } from '../levels/types';
import type { QualityName } from '../render/quality';
export type Action =
  | 'forward'
  | 'back'
  | 'left'
  | 'right'
  | 'sprint'
  | 'crouch'
  | 'interact'
  | 'light'
  | 'stun'
  | 'map'
  | 'inventory'
  | 'pause'
  | 'spare'
  | 'shove'
  | 'ally'
  | 'quick1'
  | 'quick2'
  | 'quick3'
  | 'route';
export interface Settings {
  v: number;
  lang: Lang;
  difficulty: Difficulty;
  skipIntro: boolean;
  /** Missionsauswahl: Karteikarten oder Landkarte */ missions: 'chapters' | 'map';
  /** Filmischer Missionsbeginn nach der Landkarte */ arrival: boolean;
  hints: boolean;
  crosshair: boolean;
  mapHelp: boolean;
  quality: 'auto' | QualityName;
  scale: number;
  /** Aufloesung sinkt von selbst, wenn das Geraet 60 Bilder nicht haelt */ adaptive: boolean;
  grain: boolean;
  /** Staerke des Filmkorns */ grainAmt: number;
  vignette: boolean;
  bloom: boolean;
  retro: boolean;
  gamma: number;
  fps: boolean;
  fpsLimit: number;
  master: number;
  sfx: number;
  music: number;
  ambient: number;
  voice: number;
  /** Alles, was von Miliz und Geist kommt */ enemy: number;
  scareVol: number;
  dynamic: boolean;
  subtitles: boolean;
  softHorror: boolean;
  sens: number;
  padSens: number;
  deadzone: number;
  invertY: boolean;
  vibration: boolean;
  touch: 'auto' | 'on' | 'off';
  keys: Record<Action, string>;
  headBob: number;
  shake: number;
  fov: number;
  glitch: number;
  scare: number;
  bigText: boolean;
  reducedMotion: boolean;
  /** Weniger Lichtblitze */ calmFlash: boolean;
  /** Weniger Kamerabewegung */ calmCam: boolean;
  /** Losreissen durch Halten statt durch wiederholtes Druecken */ mashHold: boolean;
  /** Mischa kann in sehr langen Laeufen sterben; laesst sich auf Erkundung abschalten */ mishaFate: boolean;
}
export const DEFAULT_KEYS: Record<Action, string> = {
  forward: 'KeyW',
  back: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  sprint: 'ShiftLeft',
  crouch: 'KeyC',
  interact: 'KeyE',
  light: 'KeyF',
  stun: 'Mouse2',
  map: 'KeyM',
  inventory: 'KeyI',
  pause: 'Escape',
  spare: 'KeyB',
  shove: 'Space',
  ally: 'KeyQ',
  quick1: 'Digit1',
  quick2: 'Digit2',
  quick3: 'Digit3',
  route: 'KeyR',
};
export const DEFAULTS: Settings = {
  v: 1,
  lang: 'de',
  difficulty: 'normal',
  skipIntro: false,
  missions: 'chapters',
  arrival: true,
  hints: true,
  crosshair: true,
  mapHelp: false,
  quality: 'auto',
  scale: 1,
  adaptive: true,
  grain: true,
  grainAmt: 1,
  vignette: true,
  bloom: true,
  retro: false,
  gamma: 1,
  fps: false,
  fpsLimit: 0,
  master: 0.85,
  sfx: 1,
  music: 0.8,
  ambient: 0.9,
  voice: 1,
  enemy: 1,
  scareVol: 1,
  dynamic: true,
  subtitles: true,
  softHorror: false,
  sens: 1,
  padSens: 1,
  deadzone: 0.16,
  invertY: false,
  vibration: true,
  touch: 'auto',
  keys: { ...DEFAULT_KEYS },
  headBob: 1,
  shake: 1,
  fov: 72,
  glitch: 1,
  scare: 1,
  bigText: false,
  reducedMotion: false,
  calmFlash: false,
  calmCam: false,
  mashHold: false,
  mishaFate: true,
};
export const GROUPS = {
  gameplay: ['difficulty', 'missions', 'arrival', 'skipIntro', 'hints', 'crosshair', 'mapHelp', 'mishaFate'],
  graphics: ['quality', 'scale', 'adaptive', 'grain', 'grainAmt', 'vignette', 'bloom', 'retro', 'gamma', 'fps', 'fpsLimit'],
  audio: ['master', 'sfx', 'music', 'ambient', 'voice', 'enemy', 'scareVol', 'dynamic', 'softHorror'],
  controls: ['sens', 'padSens', 'deadzone', 'invertY', 'vibration', 'touch', 'keys'],
  access: ['mashHold', 'calmFlash', 'calmCam', 'headBob', 'shake', 'fov', 'glitch', 'scare', 'subtitles', 'bigText', 'reducedMotion'],
} as const satisfies Record<string, readonly (keyof Settings)[]>;
export type GroupName = keyof typeof GROUPS;
export const RANGE: Partial<Record<keyof Settings, [number, number, number]>> = {
  scale: [0.6, 1.5, 0.05],
  gamma: [0.7, 1.5, 0.05],
  fpsLimit: [0, 120, 30],
  master: [0, 1, 0.05],
  sfx: [0, 1, 0.05],
  music: [0, 1, 0.05],
  ambient: [0, 1, 0.05],
  voice: [0, 1, 0.05],
  enemy: [0.2, 1, 0.05],
  grainAmt: [0.2, 1.6, 0.1],
  scareVol: [0.2, 1, 0.1],
  sens: [0.2, 3, 0.1],
  padSens: [0.2, 3, 0.1],
  deadzone: [0.05, 0.4, 0.01],
  headBob: [0, 1, 0.1],
  shake: [0, 1, 0.1],
  fov: [60, 95, 1],
  glitch: [0, 1, 0.1],
  scare: [0.2, 1, 0.1],
};
const ENUM: Partial<Record<keyof Settings, readonly string[]>> = {
  lang: ['de', 'en', 'ru'],
  difficulty: ['easy', 'normal', 'hard'],
  quality: ['auto', 'low', 'medium', 'high', 'ultra'],
  touch: ['auto', 'on', 'off'],
  missions: ['chapters', 'map'],
};
/** Unbekannte/ungueltige Werte fallen auf den Standard zurueck; Zahlen werden begrenzt. */
export function cleanSettings(raw: unknown): Settings {
  const o: Settings = { ...DEFAULTS, keys: { ...DEFAULT_KEYS } };
  if (!raw || typeof raw !== 'object') return o;
  const r = raw as Record<string, unknown>;
  for (const k of Object.keys(DEFAULTS) as (keyof Settings)[]) {
    const v = r[k],
      d = DEFAULTS[k];
    if (k === 'keys') {
      if (v && typeof v === 'object')
        for (const a of Object.keys(DEFAULT_KEYS) as Action[]) {
          const q = (v as Record<string, unknown>)[a];
          if (typeof q === 'string' && q.length < 24) o.keys[a] = q;
        }
      continue;
    }
    if (typeof v !== typeof d) continue;
    if (typeof v === 'number') {
      if (!isFinite(v)) continue;
      const g = RANGE[k];
      (o as unknown as Record<string, unknown>)[k] = g ? Math.min(g[1], Math.max(g[0], v)) : v;
    } else if (typeof v === 'string') {
      if (ENUM[k]?.includes(v)) (o as unknown as Record<string, unknown>)[k] = v;
    } else (o as unknown as Record<string, unknown>)[k] = v;
  }
  return o;
}
/** Aktionen, die dieselbe Taste teilen. */
export function keyConflicts(keys: Record<Action, string>): Action[] {
  const m = new Map<string, Action[]>();
  for (const a of Object.keys(keys) as Action[]) {
    const l = m.get(keys[a]) ?? [];
    l.push(a);
    m.set(keys[a], l);
  }
  return [...m.values()].filter((l) => l.length > 1).flat();
}
