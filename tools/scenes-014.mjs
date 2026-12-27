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
  'raum-ostseite': { level: 12, run: `put(24.6, 0.6, Math.PI - 0.7, -0.2, 6); draw(16);` },
};
