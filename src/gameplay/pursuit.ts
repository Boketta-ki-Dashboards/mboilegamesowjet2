import type { Difficulty } from './difficulty';

/** Verfolgung, Blendung und Kontrollen (0.16): alle Stellwerte an einer Stelle. */
export const BEAM = {
  /** So lange muss der Lichtkegel sein Gesicht treffen */ full: 1.1,
  /** Ab hier hebt er den Arm und wird langsamer */ react: 0.25,
  /** Tempo waehrend der Belichtung: am Anfang der Abwehr und kurz vor der Blendung */ slow: [0.66, 0.26] as [number, number],
  /** Geglueckte Blendung: der Schreck gibt dem Spieler diesen Anteil Ausdauer zurueck */ breath: {
    easy: 0.5,
    normal: 0.42,
    hard: 0.3,
  } as Record<Difficulty, number>,
  /** So lange bleibt der Strahl scharf gestellt, auch wenn man ihn kurz verliert */ window: 2.6,
  /** Verliert ihn der Kegel, geht die Belichtung in dieser Zeit wieder auf null zurueck */ fade: 0.7,
  /** Sperre nach einem abgebrochenen Versuch */ miss: 1.4,
};
export const RAGE = {
  /** Sekunden nach dem Ende einer vollen Blendung */ time: 2,
  /** Tempo in dieser Zeit; steht nie ueber der eigenen Obergrenze */ speed: 1.1,
  /** Obergrenze im Verhaeltnis zum Sprint des Spielers: er holt auf, ist aber nie schneller */ cap: 1,
};
/** Was sich mit der Schwierigkeit aendert: Erkundung bleibt zugaenglich, Albtraum laesst nicht locker */
export const PRESSURE: Record<
  Difficulty,
  {
    /** Tempo auf einer heissen Spur ohne Sichtkontakt, gemessen am Jagdtempo */ keen: number;
    /** So viele Sekunden nach dem letzten Blickkontakt rennt er noch jeder Spur nach */ trail: number;
    /** Dauer des Wutmodus */ rage: number;
    /** Faktor auf Kontrollen ohne Zeugen; bleibt in den Spannen von CLOSET */ closet: number;
  }
> = {
  easy: { keen: 0.7, trail: 3, rage: 1.2, closet: 1 },
  normal: { keen: 0.86, trail: 5.5, rage: RAGE.time, closet: 0.85 },
  hard: { keen: 0.94, trail: 8.5, rage: RAGE.time, closet: 1 },
};
/** Gewichte einer neuen Streife in Prozent */
export type Beat = 'mission' | 'shortcut' | 'building' | 'closet' | 'free';
export const BEATS: Record<Beat, number> = { mission: 35, shortcut: 20, building: 15, closet: 10, free: 20 };
/**
 * Verschiebt die Gewichte: Fortschritt und Verdacht ziehen ihn zu den Zielen, frische Hinweise in die Haeuser, und auf „Erkundung“
 * laesst er sich mehr treiben. Die Summe bleibt 100.
 */
export function beats(o: { stage: number; suspicion: number; indoors: boolean; d: Difficulty }): Record<Beat, number> {
  const w = { ...BEATS };
  w.mission += (o.stage - 4) * 1.5 + (o.suspicion - 2) * 2 + (o.d === 'hard' ? 6 : o.d === 'easy' ? -14 : 0);
  w.building += o.indoors ? 8 : 0;
  w.closet += o.d === 'hard' ? 4 : o.d === 'easy' ? -4 : 0;
  w.free = Math.max(6, 100 - w.mission - w.shortcut - w.building - w.closet);
  const sum = Object.values(w).reduce((a, q) => a + q, 0);
  for (const k of Object.keys(w) as Beat[]) w[k] = (w[k] / sum) * 100;
  return w;
}
/**
 * Kein Belagern (0.17): Ein Beamter darf ein Ziel bewachen, dort aber nicht wohnen. Wer nichts sieht und keinen frischen Hinweis hat,
 * geht weg, prueft einen anderen Zugang und kommt erst nach einer wechselnden Zeit wieder. Die Pause gilt fuer alle Beamten.
 */
export const CAMP = {
  /** Umkreis, der als „am Ziel“ zaehlt */ zone: 11,
  /** Sekunden im Umkreis, je Besuch neu ausgelost */ stay: [6, 12] as [number, number],
  /** So weit geht er danach weg */ away: [15, 30] as [number, number],
  /** So lange meidet er das Ziel; je Besuch neu ausgelost */ rest: {
    easy: [45, 75],
    normal: [30, 52],
    hard: [20, 36],
  } as Record<Difficulty, [number, number]>,
  /** Ein Hinweis, der juenger ist, rechtfertigt das Bleiben */ fresh: 7,
};
/**
 * Sichtverlust (0.17). Erst setzt er auf dem nach, was er weiss, dann sucht er die Umgebung ab, dann gibt er auf. Spannen in Sekunden;
 * mit dem Fortschritt der Nacht rueckt die Auslosung nach oben, verlaesst die Spanne aber nur im Finale.
 */
export const TRAIL: Record<
  Difficulty,
  {
    follow: [number, number];
    search: [number, number];
    /** So viele Sekunden koennen gehoerte Schritte das Nachsetzen hoechstens verlaengern */ ear: number;
  }
> = {
  easy: { follow: [2, 4], search: [5, 9], ear: 1 },
  normal: { follow: [4, 7], search: [7, 14], ear: 2.5 },
  hard: { follow: [5.5, 9], search: [11, 18], ear: 4 },
};
/** Im Finale sucht er laenger */
export const FINALE = 1.35;
/** Was er nur hoert, kennt er nur ungefaehr: Fehler in Metern je Meter Abstand, Zuschlag ohne freie Linie, Obergrenze, Dauer */
export const EAR = { per: 0.16, wall: 1.6, max: 5.5, hold: 2.4, clear: 4 };
/** Schneller Ueberstieg: so weit ist der Aufprall zu hoeren */
export const LANDING = 20;
/** Lage in einer Spanne: waechst mit der Stufe 0..9, der Rest ist Zufall */
export const drawn = (r: [number, number], stage: number, rnd: number): number =>
  r[0] + (r[1] - r[0]) * Math.min(1, (stage / 9) * 0.55 + rnd * 0.45);
export const CLOSET = {
  /** Streife kommt an einem Schrank vorbei: je Besuch, nie je Bild */ routine: [0.08, 0.12] as [number, number],
  /** Schritte in der Naehe oder verlorene Spur */ suspicious: [0.3, 0.45] as [number, number],
  /** Jemand hat den Einstieg gesehen und meldet ihn */ told: [0.75, 0.9] as [number, number],
  /** Selbst gesehen */ seen: 0.97,
  /** Umkreis, in dem ein Schrank zum Besuch zaehlt */ near: 4.5,
  /** ... und bei verlorener Spur */ around: 10,
  /** Derselbe Schrank wird so lange nicht noch einmal ausgelost */ again: 30,
  /** Deckt ihn ein Bewohner, bleibt dieser Anteil */ covered: 0.25,
  /** Ablauf in Sekunden: umsehen, stehen, greifen; danach hineinsehen und schliessen */ look: 1.15,
  still: 0.45,
  reach: 0.85,
  inside: 1.1,
};
/** Lage im Wertebereich nach Schwierigkeit: Erkundung unten, Albtraum oben */
export const within = (r: [number, number], d: Difficulty | 'easy' | 'normal' | 'hard'): number =>
  d === 'easy' ? r[0] : d === 'hard' ? r[1] : (r[0] + r[1]) / 2;
