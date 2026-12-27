import type { MotifId } from '../src/world/kit-life';

/**
 * Szenen des Strassenlebens je Stadt: was zusammengehoert, steht zusammen. `near` = Ort (x, z) und Suchradius in Metern;
 * tools/life-place.ts sucht dort die passende Wand.
 */
export interface Scene {
  name: string;
  near: [number, number, number];
  ids: MotifId[];
}
export const SPEC: Record<number, Scene[]> = {
  11: [
    { name: 'Vor dem Pfoertnerhaus', near: [-44, 28, 8], ids: ['bank', 'korb', 'fahrplan', 'zeitung'] },
    { name: 'Strandkiosk', near: [-30, 39, 6], ids: ['strandkorb', 'kreidetafel', 'melonen', 'flasche', 'becher'] },
    { name: 'Umkleiden', near: [36, 40, 8], ids: ['strandkorb', 'eimer', 'korb', 'zigaretten'] },
    { name: 'Garten vor dem Kurfluegel', near: [-34, 1, 8], ids: ['bank', 'blumen', 'schach', 'zeitung'] },
    { name: 'Am Gartenhaus', near: [-40, 12, 7], ids: ['rad', 'blumen', 'fassregen', 'schacht'] },
    { name: 'Rueckseite Gartenhaus', near: [-44, 22, 7], ids: ['holzstapel', 'leiter', 'boot', 'netze'] },
    { name: 'Terrasse Haupthaus West', near: [-15, 1, 9], ids: ['bank', 'blumen', 'teetisch', 'hausnummer'] },
    { name: 'Terrasse Haupthaus Ost', near: [14, 1, 9], ids: ['bank', 'blumen', 'schach', 'korb'] },
    { name: 'Gartenmauer Westseite', near: [21, 20, 11], ids: ['blumen', 'bank', 'eimer', 'gully', 'handschuh'] },
    { name: 'Lieferhof', near: [23, 14, 8], ids: ['packkisten', 'sackkarre', 'palette', 'schacht'] },
    { name: 'Speisesaal Eingang', near: [36, 3, 8], ids: ['kreidetafel', 'rad', 'blumenbrett', 'zigaretten'] },
    { name: 'Kuechenhof', near: [34, -14, 9], ids: ['packkisten', 'fassregen', 'konserven', 'eimer', 'flasche'] },
    { name: 'Waeschehof', near: [-44, -14, 9], ids: ['bank', 'eimer', 'fassregen', 'manometer', 'gully'] },
    { name: 'Wohnhaus im Hof', near: [-38, -29, 9], ids: ['hausnummer', 'schlitten', 'rad', 'blumenbrett', 'teppichrolle'] },
    { name: 'Hinterhof Mitte', near: [0, -13, 11], ids: ['sicherungskasten', 'trommel', 'laterneholz', 'reifen'] },
    { name: 'Hinterhof West', near: [-18, -13, 8], ids: ['kohlen', 'leiter', 'palette', 'streu'] },
  ],
  12: [
    { name: 'Talstrasse: Bank vor dem Haus', near: [-38, 50, 8], ids: ['bank', 'korb', 'hausnummer', 'zigaretten', 'zeitung'] },
    { name: 'Weinhaus am Kai', near: [26, 50, 9], ids: ['weinfass', 'tonkruege', 'kreidetafel', 'flasche', 'korb'] },
    { name: 'Obst vor dem Eingang', near: [38, 50, 7], ids: ['melonen', 'konserven', 'packkisten', 'eimer'] },
    { name: 'Bootslager', near: [-48, 38, 7], ids: ['boot', 'netze', 'tau'] },
    { name: 'Unter der Mauer am Westaufgang', near: [-42, 19, 7], ids: ['streu', 'reifen', 'schacht', 'flasche'] },
    { name: 'Stellwerk', near: [22, 28, 8], ids: ['sicherungskasten', 'trommel', 'isolatoren', 'manometer', 'gully'] },
    { name: 'Talmauer Mitte', near: [-8, 19, 9], ids: ['bank', 'fahrplan', 'korb', 'zeitung', 'blumen'] },
    { name: 'Tor am Ausgang', near: [46, 34, 8], ids: ['bock', 'streu', 'poller', 'laterneholz'] },
    { name: 'Quergasse West: Holz und Regen', near: [-40, 8, 9], ids: ['holzstapel', 'fassregen', 'leiter', 'eimer'] },
    { name: 'Vor dem Waerterhaus', near: [-62, 16, 8], ids: ['kohlen', 'rad', 'schacht'] },
    { name: 'Westhof: Waschtag', near: [-35, -1, 7], ids: ['bank', 'blumenbrett', 'schlitten', 'fassregen', 'handschuh'] },
    { name: 'Unter dem Balkongang', near: [-4, -1, 8], ids: ['schach', 'rad', 'blumenbrett', 'hausnummer', 'flasche'] },
    { name: 'Hof hinter der Werkstatt', near: [24, -1, 8], ids: ['trommel', 'palette', 'gully', 'sackkarre'] },
    { name: 'Am Unterwerk', near: [44, 10, 8], ids: ['isolatoren', 'bock', 'sicherungskasten', 'gully'] },
    { name: 'Treppenfuss Ost', near: [26, -13, 9], ids: ['streu', 'bank', 'flasche', 'zigaretten'] },
    { name: 'Obere Station', near: [0, -31, 8], ids: ['bank', 'strassenschild', 'korb', 'zeitung', 'fahrplan'] },
    { name: 'Spannstation aussen', near: [-46, -29, 8], ids: ['trommel', 'reifen', 'palette', 'schacht'] },
    { name: 'Aussichtsgrat: Teeplatz', near: [-14, -68, 9], ids: ['samowar', 'bank', 'korb', 'zigaretten'] },
  ],
};
