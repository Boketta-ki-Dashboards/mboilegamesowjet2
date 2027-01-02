/**
 * Wie eine Zeile gesprochen wird. Dieselben Listen stehen in tools/voice/regie.json fuer die Aufnahme; ein Test haelt beide gleich.
 * Im Spiel bestimmen sie, wie weit man eine Zeile hoert.
 */
const LOUD = new Set(
    'MISCHA_03 BEG_07 ZEUGE_01 ZEUGE_02 MILIZ_01 INW_23 KGB_42 KGB_50 KGB_51 KGB_52 KGB_53 JAG_03 JAG_02 KGB_40 BUE_09 FRA_09 INF_25 INW_25'.split(
      ' ',
    ),
  ),
  SOFT = new Set('MISCHA_02 BEG_06 KMI_01 KMI_02 KMI_04 KMI_07 KGB_41 KGB_60 INF_22 INW_22 FRA_01'.split(' ')),
  /** An Dritte oder ins Funkgeraet: Der Spieler hoert nur mit */
  ASIDE = new Set('INF_22 INF_24 INW_22 INW_24 MILIZ_02 JAG_01 JAG_04 JAG_05 JAG_06 JAG_07 KGB_61 KGB_62'.split(' ')),
  /** Warnungen, die nicht warten duerfen */
  WARN = new Set('WARNUNG_01 WARNUNG_02 MISCHA_02 MISCHA_03 BEG_06 BEG_07 KMI_01 KMI_02 KMI_03 KMI_04 KMI_05 KMI_06 KMI_07'.split(' ')),
  /** Unmittelbare Gefahr */
  ALARM = new Set(
    'MILIZ_01 MILIZ_03 JAG_03 ZEUGE_01 ZEUGE_02 KGB_01 KGB_40 KGB_41 KGB_42 KGB_50 KGB_51 KGB_52 KGB_53 INF_23 INW_23'.split(' '),
  );

export type Reach = 'loud' | 'normal' | 'soft';
export const reach = (id: string): Reach => (LOUD.has(id) ? 'loud' : SOFT.has(id) ? 'soft' : 'normal');
/** 4 Gefahr, 3 Warnung oder Frage an den Spieler, 2 sonst an den Spieler, 1 mitgehoert */
export const priority = (id: string, question = false): number =>
  ALARM.has(id) ? 4 : question || WARN.has(id) ? 3 : ASIDE.has(id) ? 1 : 2;
