/** Szenen zu 0.14 fuer tools/evidence-100.mjs. Vergleichsbilder entstehen mit GAME_URL auf dem alten Build aus derselben Kamera. */
export const SCENES = {
  'raum-werkstatt': {
    level: 12,
    fresh: true,
    run: `put(23.2, 1.0, Math.PI + 0.5, -0.14, 6); draw(16); return [P.x, P.y, P.z, P.zone];`,
  },
  'raum-ostseite': { level: 12, run: `put(24.6, 0.6, Math.PI - 0.7, -0.2, 6); draw(16);` },
};
