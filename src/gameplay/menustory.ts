import { clamp, lerp, rng, smooth } from '../engine/math';
import { along, locate } from './film';
import type { Pt2 } from './night';

/**
 * Die kleine Geschichte hinter dem Hauptmenue (Auftrag 0.17, §16): Ein schwarzer Wolga biegt in die Strasse ein, zwei Maenner steigen
 * aus, das Treppenhauslicht wandert nach oben, in einer dunklen Wohnung geht das Licht an. Reine Zeitfunktion ohne Zustand, damit
 * jede Sekunde einzeln pruefbar ist. Ort ist Haus 12 in Workuta, Eingang 2, wie im ersten Kapitel gebaut.
 */
export const STAGE = {
  door: { x: -35.6, y: 0.12, z: 56.12 },
  stairX: -36,
  /** Fenster auf den Treppenabsaetzen, von unten nach oben */ stairs: [3.8, 6.5, 9.3, 12.1],
  /** Hier haelt der Wagen */ stop: { x: -40.6, z: 52.2 },
};
/** Wohnungen, in denen es dunkel ist; floor = Stockwerk ueber dem Erdgeschoss */
export const FLATS = [
  { x: -38.8, y: 10.7, floor: 3 },
  { x: -42, y: 10.7, floor: 3 },
  { x: -38.8, y: 13.5, floor: 4 },
  { x: -32.4, y: 7.9, floor: 2 },
  { x: -42, y: 7.9, floor: 2 },
] as const;
/** Fenster, die brennen und verloeschen koennen */
export const BURNING = [
  { x: -32.4, y: 10.7 },
  { x: -42, y: 5.1 },
  { x: -38.8, y: 5.1 },
] as const;
const IN: Pt2[] = [
    [-60, 33],
    [-57.5, 42],
    [-52.5, 49],
    [-46.5, 52],
    [STAGE.stop.x, STAGE.stop.z],
  ],
  OUT: Pt2[] = [
    [STAGE.stop.x, STAGE.stop.z],
    [-34, 51.6],
    [-20, 50.8],
    [-8, 52.4],
    [1, 53],
  ],
  LIN = locate(IN, 0, 0).length,
  LOUT = locate(OUT, 0, 0).length;
export const T = {
  drive: 7.2,
  stop: 15.8,
  out: 16.5,
  shut: 19.4,
  look: 20.4,
  walk: 22.6,
  open: 28.4,
  gone: 33,
  close: 33.8,
  stairs: 35.4,
  flat: 48.2,
  shade: 50.4,
  dark: 55.6,
  leave: 56.5,
};
export interface Tale {
  flat: number;
  /** Der Fahrer bleibt am Wagen */ stay: boolean;
  /** und faehrt nach einer Weile wieder weg */ leave: boolean;
  /** Jemand steht am Fenster und sieht hinunter */ watcher: boolean;
  phone: boolean;
  curtain: boolean;
  /** Ein Fenster erlischt, als die Maenner zur Tuer gehen */ blackout: boolean;
  /** Welches brennende Fenster am Ende dunkel wird */ last: number;
  len: number;
}
/** Erster Durchlauf genau wie beschrieben, danach jedes Mal ein wenig anders */
export function tale(seed: number): Tale {
  const r = rng(seed * 7919 + 5),
    first = seed === 0,
    stay = !first && r() < 0.42,
    leave = stay && r() < 0.6,
    flat = first ? 0 : Math.floor(r() * FLATS.length);
  return {
    flat,
    stay,
    leave,
    watcher: !first && r() < 0.45,
    phone: !first && r() < 0.4,
    curtain: first || r() < 0.6,
    blackout: !first && r() < 0.5,
    last: first ? 0 : Math.floor(r() * BURNING.length),
    len: leave ? 74 : 69,
  };
}
export interface Man {
  on: boolean;
  x: number;
  z: number;
  /** Drehung, 0 blickt nach +z */ a: number;
  v: number;
  phase: number;
  /** gebueckt beim Aussteigen */ bow: number;
  /** Kopf hebt sich */ up: number;
  /** Hand an Tuer oder Zigarette */ hand: number;
  smoke: boolean;
}
export interface Beat {
  car: { active: boolean; x: number; z: number; h: number; d: number; v: number; a: number; steer: number; doorR: number; doorL: number };
  driver: boolean;
  mate: boolean;
  men: [Man, Man];
  /** Haustuer 0..1 */ door: number;
  stairs: number[];
  /** Silhouette auf der Treppe: Absatz und Weg 0..1, -1 = niemand */ climb: [number, number];
  flat: number;
  /** Schatten hinter dem Vorhang, 0..1 quer durchs Fenster, -1 = keiner */ shade: number;
  curtain: number;
  watcher: number;
  /** Helligkeit der drei brennenden Fenster */ burning: number[];
  /** Uebergang zum naechsten Durchlauf */ fade: number;
  cam: { at: [number, number, number]; look: [number, number, number] };
}
/** Rampe 0..1 zwischen zwei Zeiten */
const ramp = (t: number, a: number, b: number): number => smooth(a, b, t);
const path = (P: Pt2[], t: number, t0: number, v: number): { x: number; z: number; a: number; v: number; d: number; end: boolean } => {
  const L = locate(P, 0, 0).length,
    T1 = L / v + 0.5,
    u = clamp(t - t0, 0, T1),
    // Anlaufen und Auslaufen in je einer halben Sekunde
    d = u < 0.5 ? v * u * u : u > T1 - 0.5 ? L - v * (T1 - u) ** 2 : v * (u - 0.25),
    w = along(P, d),
    go = t > t0 && u < T1;
  return {
    x: w.x,
    z: w.z,
    a: Math.atan2(Math.cos(w.h), -Math.sin(w.h)),
    v: go ? v * Math.min(1, u * 2, (T1 - u) * 2) : 0,
    d,
    end: u >= T1,
  };
};
const turn = (a: number, b: number, k: number): number => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
/** Beifahrer: auf der Hausseite heraus, dann unter das Vordach. Fahrer: um den Bug herum hinterher. */
const SEAT = { mate: { x: STAGE.stop.x + 0.04, z: STAGE.stop.z + 0.36 }, driver: { x: STAGE.stop.x + 0.04, z: STAGE.stop.z - 0.36 } },
  STAND = { mate: { x: STAGE.stop.x - 0.15, z: STAGE.stop.z + 1.5 }, driver: { x: STAGE.stop.x - 0.15, z: STAGE.stop.z - 1.5 } },
  WAY_M: Pt2[] = [
    [STAND.mate.x, STAND.mate.z],
    [-39, 54.2],
    [-37.5, 55.1],
    [-36.35, 55.3],
  ],
  WAY_D: Pt2[] = [
    [STAND.driver.x, STAND.driver.z],
    [-38.2, 50.7],
    [-36.7, 52.6],
    [-35.6, 54.5],
    [-35.55, 56],
    [-35.55, 58.2],
  ],
  INSIDE: Pt2[] = [
    [-36.35, 55.3],
    [-35.7, 55.7],
    [-35.55, 58.2],
  ];
const man = (): Man => ({ on: false, x: 0, z: 0, a: 0, v: 0, phase: 0, bow: 0, up: 0, hand: 0, smoke: false });
const KEY: [number, [number, number, number], [number, number, number]][] = [
  [0, [-30.4, 3.5, 34.5], [-39.5, 5.6, 57]],
  [9.5, [-30.6, 3.3, 35], [-39.8, 5, 57]],
  [17.5, [-31.6, 2.6, 39], [-37, 4, 57]],
  [34, [-32, 2.4, 40.2], [-36.4, 4.7, 57]],
  [47, [-32, 2.4, 40.2], [-36.6, 7.3, 57]],
  [58, [-31.6, 2.6, 39.2], [-36.8, 6.9, 57]],
];
function camera(t: number, len: number): Beat['cam'] {
  const K = [...KEY, [len, KEY[0][1], KEY[0][2]] as (typeof KEY)[number]];
  let i = 0;
  while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const u = smooth(K[i][0], K[i + 1][0], t),
    mix = (a: number[], b: number[]): [number, number, number] => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
  return { at: mix(K[i][1], K[i + 1][1]), look: mix(K[i][2], K[i + 1][2]) };
}
export function beat(S: Tale, t: number): Beat {
  // ------------------------------------------------ Wagen
  const V = LIN / (T.stop - T.drive - 1.6),
    u = clamp(t - T.drive, 0, T.stop - T.drive),
    brake = 3.2,
    b0 = T.stop - T.drive - brake,
    d = u < b0 ? V * u : V * b0 + V * (u - b0) - (V * (u - b0) ** 2) / (2 * brake),
    going = S.leave && t > T.leave,
    g = Math.max(0, t - T.leave),
    gd = Math.min(LOUT, g < 4 ? 0.8 * g * g : 12.8 + 6.4 * (g - 4)),
    P = going ? OUT : IN,
    at = going ? gd : Math.min(LIN, d),
    w = along(P, at),
    n = along(P, at + 2.4),
    v = going ? Math.min(6.4, 1.6 * g) : t < T.drive || t > T.stop ? 0 : u < b0 ? V : V * (1 - (u - b0) / brake),
    car: Beat['car'] = {
      active: t >= T.drive && !(going && gd >= LOUT),
      x: w.x,
      z: w.z,
      h: w.h,
      d: going ? LIN + gd : at,
      v,
      a: going && g < 4 ? 1.6 : u > b0 && t < T.stop ? -V / brake : 0,
      steer: clamp(Math.atan2(Math.sin(n.h - w.h), Math.cos(n.h - w.h)) * 1.2, -0.5, 0.5),
      doorR: ramp(t, T.out, T.out + 0.7) * (1 - ramp(t, T.shut, T.shut + 0.4)),
      doorL: 0,
    };
  // ------------------------------------------------ Fahrer und Beifahrer
  const M = man(),
    D = man(),
    step = (m: Man, a: { x: number; z: number }, b: { x: number; z: number }, k: number, face: number): void => {
      m.on = true;
      m.x = lerp(a.x, b.x, k);
      m.z = lerp(a.z, b.z, k);
      m.a = face;
      m.bow = 1 - ramp(k, 0.35, 1);
    };
  const mk = ramp(t, T.out + 0.5, T.out + 2);
  if (t > T.out + 0.5 && t < T.walk) {
    step(M, SEAT.mate, STAND.mate, mk, 0);
    // Tuer zu, dann kurz zum Haus hinauf
    M.hand = ramp(t, T.shut - 0.4, T.shut) * (1 - ramp(t, T.shut + 0.4, T.shut + 0.9));
    M.a = turn(0.35 * M.hand, 0.3, ramp(t, T.look - 0.4, T.look + 0.3));
    M.up = ramp(t, T.look, T.look + 0.6) * (1 - ramp(t, T.walk - 0.7, T.walk));
  } else if (t >= T.walk && t < T.open + 2.2) {
    const q = path(WAY_M, t, T.walk, 1.2);
    Object.assign(M, {
      on: true,
      x: q.x,
      z: q.z,
      a: q.end ? turn(q.a, 0.15, ramp(t, T.open - 1, T.open)) : turn(0.3, q.a, ramp(t, T.walk, T.walk + 0.5)),
      v: q.v,
    });
    M.phase = (q.d / 0.82) * Math.PI;
    M.hand = ramp(t, T.open - 0.5, T.open) * (1 - ramp(t, T.open + 1.4, T.open + 2.1));
  } else if (t >= T.open + 2.2 && t < T.gone) {
    const q = path(INSIDE, t, T.open + 2.2, 1.25);
    Object.assign(M, { on: !q.end, x: q.x, z: q.z, a: q.a, v: q.v, phase: (q.d / 0.82) * Math.PI });
  }
  const off = S.stay ? 1.3 : 0.5,
    t0 = T.out + off;
  let doorL = ramp(t, t0 - 0.1, t0 + 0.6) * (1 - ramp(t, T.shut + off, T.shut + off + 0.4));
  if (t > t0 + 0.4) {
    if (S.stay) {
      const back = T.leave - 3.4;
      if (!S.leave || t < back + 2.2) {
        const k = ramp(t, t0 + 0.4, t0 + 2) * (S.leave ? 1 - ramp(t, back + 0.5, back + 2) : 1);
        step(D, SEAT.driver, STAND.driver, k, Math.PI);
        // Lehnt am Wagen, raucht, sieht einmal nach oben
        D.a = turn(Math.PI, 2.2, ramp(t, 22, 24) * (S.leave ? 1 - ramp(t, back - 1, back) : 1));
        D.smoke = t > 24 && (!S.leave || t < back - 1);
        D.hand = D.smoke ? 0.5 + 0.5 * Math.sin(t * 0.55) ** 3 : 0;
        D.up = ramp(t, T.flat + 0.6, T.flat + 1.4) * (1 - ramp(t, T.flat + 3.4, T.flat + 4.4));
      }
      if (S.leave) doorL = Math.max(doorL, ramp(t, back - 0.2, back + 0.4) * (1 - ramp(t, back + 2.3, back + 2.7)));
    } else if (t < T.shut + off + 1) {
      step(D, SEAT.driver, STAND.driver, ramp(t, t0 + 0.4, t0 + 1.9), Math.PI);
      D.hand = ramp(t, T.shut + off - 0.4, T.shut + off) * (1 - ramp(t, T.shut + off + 0.4, T.shut + off + 0.9));
    } else {
      const q = path(WAY_D, t, T.shut + off + 1, 1.18);
      Object.assign(D, { on: !q.end, x: q.x, z: q.z, a: turn(Math.PI, q.a, ramp(t, T.shut + off + 1, T.shut + off + 1.5)), v: q.v });
      D.phase = (q.d / 0.82) * Math.PI;
    }
  }
  car.doorL = doorL;
  // ------------------------------------------------ Haus
  const F = FLATS[S.flat],
    gap = (T.flat - 2.4 - T.stairs) / F.floor,
    lit = (i: number): number => (i < F.floor && t > T.stairs + i * gap ? 1 : 0) * (t > T.leave + 2.5 + i * 0.9 ? 0 : 1);
  let climb: [number, number] = [-1, 0];
  for (let i = 0; i < F.floor; i++) {
    const q = t - (T.stairs + i * gap + 0.7);
    if (q > 0 && q < 1.9) climb = [i, q / 1.9];
  }
  const end = S.len - 1.1,
    blink = (x: number): number => (x < 0 ? 0 : x < 0.07 ? 1 : x < 0.16 ? 0.1 : 1);
  return {
    car,
    driver: t < t0 + 0.5 || (S.leave && t > T.leave - 1.6),
    mate: t < T.out + 0.55,
    men: [M, D],
    door: ramp(t, T.open, T.open + 0.9) * (1 - ramp(t, T.close, T.close + 0.8)),
    stairs: STAGE.stairs.map((_, i) => lit(i)),
    climb,
    flat: blink(t - T.flat) * (t > S.len - 4 ? 0 : 1),
    shade: t > T.shade && t < T.shade + 3.4 ? (t - T.shade) / 3.4 : -1,
    curtain: S.curtain ? ramp(t, T.shade + 2.6, T.shade + 3.8) : 0,
    watcher: S.watcher ? ramp(t, 17.5, 19) * (1 - ramp(t, T.look + 1.1, T.look + 1.6)) : 0,
    burning: BURNING.map((_, i) => ((i === S.last && t > T.dark) || (S.blackout && i === (S.last + 1) % 3 && t > 26.5) ? 0 : 1)),
    fade: Math.max(ramp(t, end, S.len - 0.1), 1 - ramp(t, 0, 1.3)),
    cam: camera(t, S.len),
  };
}
/** Geraeusche zum Ablauf: Kennung, Zeit, Lautstaerke, Ort */
export function cues(S: Tale): { at: number; id: string; gain: number; x: number; z: number; rate?: number }[] {
  const c = STAGE.stop,
    o = STAGE.door,
    off = S.stay ? 1.3 : 0.5,
    L = [
      { at: 1.2, id: 'gust_rush', gain: 0.25, x: -50, z: 50 },
      { at: 3.4, id: 'engine_far', gain: 0.5, x: -62, z: 30 },
      { at: T.out, id: 'car_open', gain: 0.6, ...c },
      { at: T.out + off, id: 'car_open', gain: 0.6, ...c, rate: 0.96 },
      { at: T.shut + 0.35, id: 'car_close', gain: 0.7, ...c },
      { at: T.shut + off + 0.35, id: 'car_close', gain: 0.7, ...c, rate: 1.04 },
      { at: T.open, id: 'door_open_1', gain: 0.55, ...o },
      { at: T.close + 0.7, id: 'door_heavy', gain: 0.5, ...o },
      { at: T.flat, id: 'switch', gain: 0.2, ...o },
    ];
  for (let i = 0; i < 12; i++)
    L.push({ at: T.walk + 0.4 + i * 0.62, id: 'step_enemy_snow_' + (i % 5), gain: 0.3, x: -38 + i * 0.2, z: 54 });
  for (let i = 0; i < FLATS[S.flat].floor; i++)
    L.push({ at: T.stairs + (i * (T.flat - 2.4 - T.stairs)) / FLATS[S.flat].floor, id: 'relay', gain: 0.22, ...o });
  // Schwere Schritte im Treppenhaus, Absatz fuer Absatz
  for (let i = 0; i < FLATS[S.flat].floor * 5; i++)
    L.push({
      at: T.stairs + 0.5 + i * ((T.flat - 3 - T.stairs) / (FLATS[S.flat].floor * 5)),
      id: 'stair_' + (i % 3),
      gain: 0.16,
      x: STAGE.stairX,
      z: o.z,
    });
  if (S.phone) for (let i = 0; i < 3; i++) L.push({ at: 41 + i * 2.6, id: 'phone', gain: 0.14, x: -42, z: 60 });
  if (S.leave) L.push({ at: T.leave - 1.1, id: 'car_close', gain: 0.7, ...c });
  return L.sort((a, b) => a.at - b.at);
}
