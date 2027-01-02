/**
 * Reihenfolge der Missionen, getrennt von ihren Kennungen (Nachtrag 0.17, §11 und §12).
 *
 * Die Nummer einer Karte ist ihre feste Kennung: Sie steht im Spielstand, in Plakatnamen und Sammlerstuecken und aendert sich nie.
 * Wo eine Stadt in der Kampagne steht, sagt allein diese Datei. Hier haengt nichts anderes daran, darum darf sie jeder einbinden.
 */
export const ID = {
  vorkuta: 1,
  norilsk: 2,
  murmansk: 3,
  leningrad: 4,
  volgograd: 5,
  sverdlovsk: 6,
  novosibirsk: 7,
  magadan: 8,
  vladivostok: 9,
  moscow: 10,
  sochi: 11,
  tbilisi: 12,
  kyiv: 13,
  odesa: 14,
  tashkent: 15,
  prague: 16,
  ordzhonikidze: 17,
  grozny: 18,
  omsk: 19,
  kazan: 20,
  pripyat: 21,
} as const;
/** Die zehn Kapitel in Spielreihenfolge; Workuta eroeffnet, Moskau schliesst ab */
export const CAMPAIGN: readonly number[] = [
  ID.vorkuta,
  ID.leningrad,
  ID.norilsk,
  ID.vladivostok,
  ID.volgograd,
  ID.sverdlovsk,
  ID.murmansk,
  ID.omsk,
  ID.novosibirsk,
  ID.moscow,
];
/** Geheimes elftes Kapitel */
export const SECRET: number = ID.kazan;
/** Acht Zusatznaechte */
export const NIGHTS: readonly number[] = [ID.sochi, ID.tbilisi, ID.kyiv, ID.odesa, ID.tashkent, ID.prague, ID.pripyat, ID.grozny];
/** Fertige Karten, die nicht mehr zur Auswahl stehen. Sie bleiben gebaut, geprueft und fuer spaeter verwendbar. */
export const ARCHIVED: readonly number[] = [ID.magadan, ID.ordzhonikidze];
export const FINALE: number = ID.moscow;
/** Alle spielbaren Missionen */
export const PLAYABLE: readonly number[] = [...CAMPAIGN, SECRET, ...NIGHTS];
/** Alle gebauten Karten nach Kennung */
export const MAP_IDS: readonly number[] = [...PLAYABLE, ...ARCHIVED].sort((a, b) => a - b);
/** Nacht mit eigener Aufgabe statt neun Plakaten */
export const isExtra = (n: number): boolean => NIGHTS.includes(n) || n === ID.ordzhonikidze;
/** Platz in der eigenen Reihe, ab 1; Kasan ist Kapitel 11, Archiviertes hat keinen */
export const placeOf = (n: number): number => (n === SECRET ? CAMPAIGN.length + 1 : Math.max(CAMPAIGN.indexOf(n), NIGHTS.indexOf(n)) + 1);
/** Naechste Mission derselben Reihe. Nach Moskau und nach Kasan kommt keine. */
export const nextOf = (n: number): number | null => {
  const L = isExtra(n) ? NIGHTS : CAMPAIGN,
    i = L.indexOf(n);
  return i < 0 ? null : (L[i + 1] ?? null);
};
/** Mission davor; null = die erste ihrer Reihe */
export const beforeOf = (n: number): number | null => {
  const L = isExtra(n) ? NIGHTS : CAMPAIGN,
    i = L.indexOf(n);
  return i < 1 ? null : L[i - 1];
};
/** Anzeige der Nummer: 03 / 10 oder 02 / 08; Kasan traegt die Elf ohne Gesamtzahl */
export const numberOf = (n: number): string => {
  if (n === SECRET) return '11';
  const two = (k: number): string => String(k).padStart(2, '0');
  return placeOf(n) ? `${two(placeOf(n))} / ${two((isExtra(n) ? NIGHTS : CAMPAIGN).length)}` : '–';
};
/**
 * Steigung der Kampagne: Blick und Gehoer der Miliz nach dem Kapitelplatz, nicht nach der Stadt. Was eine Stadt ausmacht
 * (`mods` im Level), bleibt davon unberuehrt und kommt obendrauf. Zusatznaechte haben ihre eigene Haerte.
 */
const CLIMB = [0.9, 0.92, 0.95, 0.97, 1, 1.02, 1.04, 1.06, 1.08, 1.1, 1.12];
export const climbOf = (n: number): number => (isExtra(n) || !placeOf(n) ? 1 : CLIMB[placeOf(n) - 1]);
/** Gefahrenpunkte in der Missionsakte, 1 bis 5 */
export const riskOf = (n: number): number =>
  isExtra(n)
    ? ({ 11: 2, 12: 3, 13: 3, 14: 4, 15: 3, 16: 3, 17: 4, 18: 5, 21: 5 }[n] ?? 3)
    : n === SECRET
      ? 5
      : Math.min(5, 1 + Math.floor((placeOf(n) * 4.4) / CAMPAIGN.length));
