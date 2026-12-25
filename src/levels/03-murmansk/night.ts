import type { NightDef } from '../../gameplay/night';

/** Murmansk: Auf das Horn warten. Waehrend des Signals hoert er schlecht, sieht aber weiter gut. */
export const night: NightDef = {
  rule: 'horn',
  learn: {
    de: 'Solange das Horn tönt, hört er deine Schritte kaum. Das Hafenlicht blinkt kurz vorher.',
    en: 'While the horn sounds he can barely hear your steps. The harbour light flashes just before.',
    ru: 'Пока гудит гудок, твоих шагов почти не слышно. Перед ним мигает портовый огонь.',
  },
  start: { x: -4.5, z: 35, yaw: -0.74 },
  friend: { x: 66.6, z: -45.6, yaw: 0.3 },
  tip: {
    de: 'Warte auf das Licht, dann lauf beim Horn über die Kaikante. Hinter den Schuppen bleibst du gedeckt.',
    en: 'Wait for the light, then run along the quay during the horn. Behind the sheds you stay covered.',
    ru: 'Дождись огня и беги по причалу под гудок. За складами ты скрыт.',
  },
  motto: {
    de: 'Lauf, wenn das Horn ertönt.',
    en: 'Run when the horn sounds.',
    ru: 'Беги, когда гудит гудок.',
  },
  demo: {
    // Ein Matrose laeuft mit dem Horn den Aufgang hinauf und bleibt stehen, sobald es verstummt; der Beamte unten horcht dann
    at: [-7, 26],
    wait: 'horn',
    beats: [
      {
        t: 0,
        who: 0,
        kind: 'worker',
        path: [
          [-6.5, 5.5],
          [-6.6, 7],
        ],
        speed: 1,
      },
      {
        t: 0.2,
        who: 'foe',
        speed: 1.5,
        path: [
          [9, 0],
          [-1, 1.5],
        ],
        act: 'look',
        hold: 6,
      },
      { t: 3.3, who: 0, speed: 3.7, path: [[-6.4, 27.5]], act: 'stop', hold: 5 },
      {
        t: 12.5,
        who: 0,
        speed: 1.8,
        path: [
          [-6, 40],
          [6, 42.6],
        ],
      },
    ],
    away: [-34, 0],
  },
  routes: [
    {
      name: { de: 'Kaikante: offen', en: 'Quay edge: open', ru: 'Кромка причала: открыто' },
      via: [
        [40, -50],
        [56, -46],
        [72, -46],
      ],
    },
    {
      name: { de: 'Hinter den Schuppen: gedeckt', en: 'Behind the sheds: covered', ru: 'За складами: скрытно' },
      via: [
        [34, -38],
        [44, -24],
        [56, -30],
        [78, -44],
      ],
    },
  ],
  variants: [
    {
      id: 'a',
      first: [
        [-30, 41],
        [-20, 40],
      ],
      beat: [
        [-40, 44],
        [30, 44],
        [-30, 2],
        [20, 4],
        [8, -30],
        [40, -46],
      ],
      folk: ['quiet', 'report', 'warn'],
      phase: 19,
    },
    {
      id: 'b',
      first: [
        [14, 41],
        [26, 44],
      ],
      beat: [
        [70, 46],
        [-71, 30],
        [-6, 20],
        [69, 0],
        [-30, -46],
        [-60, -46],
      ],
      folk: ['report', 'warn', 'quiet'],
      phase: 15,
    },
  ],
  moments: ['bell', 'sirenPass', 'steps', 'windows', 'clank', 'drone', 'radio', 'curfew'],
  horn: [40, -54],
  haunts: [
    { x: 21.6, z: 39.4, yaw: 0.2, pose: 'watch' },
    { x: 26, z: -21.8, yaw: 0, pose: 'smoke' },
    { x: -22, z: 55.6, yaw: 3, pose: 'stand' },
  ],
  ending: {
    cam: [
      [67.4, 3.1, -67.6],
      [66.2, 3.7, -69.4],
    ],
    look: [
      [71.4, 1.5, -58.5],
      [74, 2.2, -59],
    ],
    dur: 6.4,
    friend: 'wave',
    at: { x: 70.2, z: -59.6, yaw: -2.7 },
    glass: 'fog',
  },
};
