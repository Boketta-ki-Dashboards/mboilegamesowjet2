/** Szenen zu 0.14 fuer tools/evidence-100.mjs. Vergleichsbilder entstehen mit GAME_URL auf dem alten Build aus derselben Kamera. */
export const SCENES = {
  'raum-werkstatt': {
    level: 12,
    fresh: true,
    run: `put(23.2, 1.0, Math.PI + 0.5, -0.14, 6); draw(16); return [P.x, P.y, P.z, P.zone];`,
  },
  // Tbilissi: [Standort, Blick] in Weltkoordinaten
  ...Object.fromEntries(
    Object.entries({
      'tb-start': [-42, 46, 18, 40, -128],
      'tb-tafel': [-11, 45.4, -13, 1.6, 41.9],
      'tb-statue-tal': [44, 45, 18, 50, -128],
      'tb-statue-gasse': [-17, 13, 18, 50, -128],
      'tb-statue-hof': [-10, -20, 18, 50, -128],
      'tb-kai': [-4, 46, -2, 2, 90],
      'tb-westgasse': [-30, 13, -60, 6.5, 12],
      'tb-gang': [-24, -1, 8, 8.6, -1.1],
      'tb-gang-unten': [18, 8, -10, 8.5, -1],
      'tb-lager': [-60.6, 11.4, -66, 6.4, 9.7],
      'tb-unterwerk': [44.6, 2.4, 50.4, 6.2, 5.2],
      'tb-unterwerk-aussen': [34, 10, 45, 7, 3],
      'tb-oberhof': [-30, -20, -48, 13, -34],
      'tb-spannstation': [-47.5, -31.6, -51, 12.9, -38],
      'tb-grat': [30, -56, 47, 18, -61],
      'tb-ausblick': [40, -48.5, 6, 2, 60],
      'tb-statue-grat': [-10, -55, 18, 52, -128],
      'tb-leben-wein': [26, 45, 26, 1, 50.4],
      'tb-leben-stellwerk': [21, 24, 22, 1, 30],
      'tb-leben-gang': [-4, 4, -4, 6, -2],
      'tb-leben-hof': [-35, 4, -35, 8.6, -2.4],
      'tb-leben-boot': [-43, 38, -49, 0.6, 38],
      'tb-leben-unterwerk': [40, 12, 44, 6, 8],
      'tb-hoerer': [47, -53, 47, 17.4, -60],
      'tb-tor': [40, 9, 40, 6.4, 17],
    }).map(([k, [x, z, tx, ty, tz]], i) => [
      k,
      {
        level: 12,
        fresh: !i,
        run: `s.goal.parts; put(${x}, ${z}); look(${tx}, ${ty}, ${tz}); draw(14); return [P.x, +P.y.toFixed(1), P.z, P.zone];`,
      },
    ]),
  ),
  'tb-mauer': { level: 12, run: `put(29.2, -51.4, Math.PI / 2, -0.35, 16.5); s.edge = null; draw(14); return !!s.edge;` },
  'tb-mauer-steigen': {
    level: 12,
    run: `put(28.9, -51.4, Math.PI / 2, -0.3, 16.5); for (let i = 0; i < 30; i++) s.tick(1 / 60, Object.assign({ mx: 0, mz: 0, lookX: 0, lookY: 0, sprint: false, crouch: false, interact: false, light: false, stun: false }, { mash: i === 0 })); draw(4); return s.leap && s.leap.t;`,
  },
  'tb-mauer-klemmt': {
    level: 12,
    run: `put(29.2, -51.4, Math.PI / 2, -0.35, 16.5); const id = b.vaults.findIndex((v) => v.x === 28); s.vaults.st[id].lock = 23; draw(60); return id;`,
  },
  'tb-fenster': { level: 12, run: `put(20.2, 2.6, Math.PI / 2, -0.12, 6); draw(14);` },
  'tb-fenster-aussen': { level: 12, run: `put(16.4, 2.6, -Math.PI / 2, -0.1, 6); draw(14);` },
  // Sotschi
  ...Object.fromEntries(
    Object.entries({
      'so-start': [-38, 36.4, 0, 3, -6],
      'so-zettel': [-41.6, 30.4, -43.2, 1.3, 30.2],
      'so-kur': [-34, 14, -39, 3, 0],
      'so-gang-unten': [-27, 6, -27, 3, -10],
      'so-gang': [-21, -6, -40, 4.6, -6, 3.2],
      'so-waesche': [-27.5, -14, -40, 1, -24],
      'so-wagen': [-33, -23.4, -33, 0.7, -26.4],
      'so-archiv': [-41.2, 15.6, -45, 1, 15.6],
      'so-garten': [6, 14, 22, 1.4, 8],
      'so-meer': [0, 34, 40, 0, 120],
      'so-berge': [-10, 30, 10, 14, -120],
      'so-kur-zimmer': [-38.4, -4, -36.5, 3.8, 0, 3.2],
      'so-pforte-ost': [34, 20, 22, 1.4, 12],
    }).map(([k, [x, z, tx, ty, tz, y]], i) => [
      k,
      {
        level: 11,
        fresh: !i,
        run: `put(${x}, ${z}, 0, 0${y ? ', ' + y : ''}); look(${tx}, ${ty}, ${tz}); draw(14); return [P.x, +P.y.toFixed(1), P.z, P.zone];`,
      },
    ]),
  ),
  // Kiew
  ...Object.fromEntries(
    Object.entries({
      'ki-start': [-42, 38, 0, 5, 16],
      'ki-keller-aussen': [30, 38, 38, -0.4, 28],
      'ki-keller': [38, 25.6, 36, -0.6, 17, -1.5],
      'ki-gang': [-14, 9.6, -19, 1.5, 15.6],
      'ki-bruecke': [30, 8, 18, 4, -8],
      'ki-bruecke-oben': [18, 4, 17, 5.4, -40, 4.9],
      'ki-insel': [-8, -14, 40, 1.4, -12],
      'ki-hang': [6, -14, -8, 7, -60],
      'ki-hangweg': [-34, -45, -4, 4.4, -46, 3.3],
      'ki-stellwerk': [-12, -47.6, -12, 4.7, -53, 3.4],
      'ki-uebergang': [30, 5, 30, 1, -30],
      'ki-halle': [6, 20, -8, 3, 12],
    }).map(([k, [x, z, tx, ty, tz, y]], i) => [
      k,
      {
        level: 13,
        fresh: !i,
        run: `put(${x}, ${z}, 0, 0${y ? ', ' + y : ''}); look(${tx}, ${ty}, ${tz}); draw(14); return [P.x, +P.y.toFixed(1), P.z, P.zone];`,
      },
    ]),
  ),
  // Odessa
  ...Object.fromEntries(
    Object.entries({
      'od-start': [-40, 38, 20, 10, 30],
      'od-pfoertner': [33, 28.4, 30, 10.4, 26.6, 9.2],
      'od-blick': [-14, 24, 10, 4, -40],
      'od-artel': [-56, 6, -62, 6, -4],
      'od-artel-innen': [-60.6, -2, -65, 5.4, -4.4, 4.7],
      'od-halle3': [-46, -20, -60, 2, -30],
      'od-schuppen': [-31, -29, -34, 1.2, -36, 0.2],
      'od-kai': [-16, -42, 14, 6, -34],
      'od-hof': [0.6, -34.6, 10, 2.4, -29.6],
      'od-stand': [13, -28.2, 13.4, 5.4, -40, 4.6],
      'od-steg': [13, -10.6, 13, 5, -30],
      'od-plomben': [-4, -5, -4.4, 6.2, -9, 4.7],
    }).map(([k, [x, z, tx, ty, tz, y]], i) => [
      k,
      {
        level: 14,
        fresh: !i,
        run: `put(${x}, ${z}, 0, 0${y ? ', ' + y : ''}); look(${tx}, ${ty}, ${tz}); draw(14); return [P.x, +P.y.toFixed(1), P.z, P.zone];`,
      },
    ]),
  ),
  // Taschkent
  ...Object.fromEntries(
    Object.entries({
      'ta-start': [-42, 39.4, 0, 3, 24],
      'ta-kontor': [40, 34.6, 42.4, 1.4, 30, 0.2],
      'ta-basar': [6, 13, 0, 1.4, -12],
      'ta-rinne': [-26, -27, 10, 1, -40],
      'ta-faerber': [-32, -42, -39, 1.4, -61],
      'ta-borte': [-36, -57.6, -37.6, 1.3, -62],
      'ta-teehof': [-6, -42, -10, 1.8, -56],
      'ta-teestube': [-8, -53.2, -11, 1.5, -60, 0.2],
      'ta-brot': [21.4, -42.6, 30, 1.4, -56],
      'ta-rad': [44.6, -49, 50, 1.2, -50.6],
      'ta-osttor': [40, -31, 45, 1.6, -23],
      'ta-stoff': [29.2, -27, 29.2, 1.6, 4],
    }).map(([k, [x, z, tx, ty, tz, y]], i) => [
      k,
      {
        level: 15,
        fresh: !i,
        run: `put(${x}, ${z}, 0, 0${y ? ', ' + y : ''}); look(${tx}, ${ty}, ${tz}); draw(14); return [P.x, +P.y.toFixed(1), P.z, P.zone];`,
      },
    ]),
  ),
  'raum-ostseite': { level: 12, run: `put(24.6, 0.6, Math.PI - 0.7, -0.2, 6); draw(16);` },
};
