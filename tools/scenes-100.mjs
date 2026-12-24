/** Szenen fuer tools/evidence-100.mjs. `run` laeuft im Spiel; gestellt werden nur Ort, Blick, Spielzeit und Figurenzustand. */
export const SCENES = {
  'a-regal-workuta': { level: 1, run: `posters(2); put(-8, -14); look(-27, P.y + 6, -27); draw(14);` },
  'a-regal-norilsk': { level: 2, run: `posters(2); put(-52, 34); look(-73, P.y + 6, 60); draw(14);` },
  'b-treppe-hoch': { level: 1, run: `posters(6); stairs(0.9, 1.25, 0.0); draw(16);` },
  'b-treppe-podest': { level: 1, run: `posters(6); stairs(0.55, 5.6, 1.2, 0.35, 0.1, 3.7); draw(16);` },
  'b-treppe-kasten': { level: 1, run: `posters(6); stairs(1.1, 5.4, 1.2, -1.7, 5.1, 2.4); draw(16);` },
  'c-wolgograd': { level: 5, run: `posters(6); put(-9, -58); look(-26, P.y + 5.2, -110); draw(16);` },
};
export const stage = (p, sc) =>
  p.evaluate((src) => {
    const A = window.__game.app,
      s = A.session,
      v = A.view,
      b = A.built.b,
      c = b.col,
      P = s.player,
      E = s.enemy,
      num = String(s.level.def.num).padStart(2, '0');
    s.time = 40;
    Object.assign(s, { daze: 0, lampOut: 0, hidden: -1, lockerPhase: 'none' });
    s.civ.list = [];
    E.state = 'DORMANT';
    s.ghost.state = 'NONE';
    s.light.on = true;
    v.t = 20;
    const put = (x, z, yaw = 0, pitch = 0, y = b.baseH(x, z) + 0.8) => {
      const g = c.ground(x, z, y, 0.9);
      P.place(x, g.y, z, yaw);
      P.zone = g.zone;
      P.pitch = pitch;
    };
    const look = (x, y, z) => {
      P.yaw = Math.atan2(-(x - P.x), -(z - P.z));
      P.pitch = Math.atan2(y - P.eye, Math.hypot(x - P.x, z - P.z));
    };
    const posters = (n) => {
      s.collected.clear();
      for (let i = 1; i <= n; i++) s.collected.add(`l${num}-p0${i}`);
      s.stage = n;
    };
    // Treppenhaus Haus 14: lokale Koordinaten x (quer), s (Tiefe ab Tuer), Fusshoehe; Blick auf x, s, Hoehe
    const stairs = (x, d, y, tx = -0.6, td = 6.4, ty = 2.6) => {
      const D = b.doors.find((q) => q.style === 'wood' && /подъезд/i.test(b.zones[q.zone]?.name ?? '')),
        sn = Math.sin(D.yaw),
        cs = Math.cos(D.yaw),
        w = (lx, ld) => [D.x + lx * cs - (ld + 0.2) * sn, D.z - lx * sn - (ld + 0.2) * cs],
        [ax, az] = w(x, d),
        [bx, bz] = w(tx, td),
        y0 = D.y - 0.12;
      const g = c.ground(ax, az, y0 + y + 0.3, 0.6);
      P.place(ax, g.y, az, 0);
      P.zone = g.zone;
      look(bx, y0 + ty, bz);
    };
    const foe = (x, z, state, o = {}) => {
      Object.assign(E, { x, z, y: c.ground(x, z, P.y + 0.6).y, state, stage: o.stage ?? 5, t: o.t ?? 0.5 });
      E.yaw = Math.atan2(P.x - x, P.z - z);
      E.speed = state === 'CHASE' ? 4.2 : 0;
      E.walked = 0.6;
      E.p = { ...E.p, knife: !!o.knife };
    };
    const draw = (n = 8, dt = 0.05) => {
      for (let i = 0; i < n; i++) v.update(dt, s, { map: false, intro: 0, paused: false });
      v.render();
      A.hud.update(0.05, v.cam, 'kb');
      window.document.querySelectorAll('.obj, .cap, .cue').forEach((q) => (q.style.display = 'none'));
    };
    const f = new Function('A', 's', 'v', 'b', 'c', 'P', 'E', 'put', 'look', 'foe', 'draw', 'posters', 'stairs', 'document', src);
    return f(A, s, v, b, c, P, E, put, look, foe, draw, posters, stairs, window.document);
  }, sc.run);
