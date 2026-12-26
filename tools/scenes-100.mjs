/** Szenen fuer tools/evidence-100.mjs. `run` laeuft im Spiel; gestellt werden nur Ort, Blick, Spielzeit und Figurenzustand. */
export const SCENES = {
  'a-regal-workuta': { level: 1, run: `posters(2); put(-8, -14); look(-27, P.y + 6, -27); draw(14);` },
  'a-regal-norilsk': { level: 2, run: `posters(2); put(-52, 34); look(-73, P.y + 6, 60); draw(14);` },
  'b-treppe-hoch': { level: 1, run: `posters(6); stairs(0.9, 1.25, 0.0); draw(16);` },
  'b-treppe-podest': { level: 1, run: `posters(6); stairs(0.55, 5.6, 1.2, 0.35, 0.1, 3.7); draw(16);` },
  'b-treppe-kasten': { level: 1, run: `posters(6); stairs(1.1, 5.4, 1.2, -1.7, 5.1, 2.4); draw(16);` },
  // Lichtkegel am rechten Platzrand: dieselbe Lichtphase wie im Vorher-Bild, das noch keinen Kegel kannte
  'c-wolgograd': {
    level: 5,
    run: `posters(6); if (s.rule) s.time = 52 - (s.rule.v?.phase ?? 0); put(-9, -58); look(-26, P.y + 5.2, -110); draw(16);`,
  },
  'h-lenin-nah': { level: 1, run: `posters(3); lenin(9, 0.35, 5); draw(16);` },
  'h-lenin-fern': { level: 1, run: `posters(3); lenin(24, -0.5, 5); draw(16);` },
  'h-lenin-profil': { level: 1, run: `posters(3); lenin(11, 1.45, 5.4); draw(16);` },
  'c-wolgograd-rand': { level: 5, run: `posters(6); put(-19.6, -81.2); look(-21.4, P.y + 0.6, -86); draw(16);` },
  'i-tor4': { level: 2, run: `posters(8); put(66, -70); look(68, P.y + 3.6, -84); draw(16);` },
  'i-werkbanner': {
    level: 6,
    run: `posters(3); const q = b.signs.find((o) => o.style === 'banner'); put(q.m[12] + q.m[8] * 11, q.m[14] + q.m[10] * 11); look(q.m[12], q.m[13] - 1.5, q.m[14]); draw(16);`,
  },
  'k-geist-bemerkt': {
    level: 1,
    run: `posters(4); put(-30, 34, 0.4); ghost(8.5, -0.3, 'NOTICE', 0.9); draw(16); return s.ghost.state;`,
  },
  'k-geist-ansturm': { level: 1, run: `ghost(2.6, 0, 'RUSH', 0.5); draw(5); return s.ghost.state;` },
  'k-geist-danach': {
    level: 1,
    run: `ghost(1.6, 0, 'RUSH', 0.6); sim(100); A.hud.toggleMap(true); show(1); return [s.daze, s.ghost.state];`,
  },
  'l-schein': {
    level: 2,
    run: `ending(0.99); A.outroT = 99; await new Promise((r) => setTimeout(r, 60)); A.showResult(); return A.state;`,
  },
  'l-epilog': { level: 10, run: `ending(0.99); A.showResult(); return A.state;` },
  'm-regal-innen': {
    level: 2,
    fresh: true,
    run: `posters(2); const q = b.props.find((o) => o.name === 'steel_frame_shelves_01'); put(q.m[12] + q.m[8] * 2.6, q.m[14] + q.m[10] * 2.6, 0, 0, q.m[13] + 0.6); look(q.m[12], q.m[13] + 1, q.m[14]); draw(16); return [q.m[12], q.m[13], q.m[14], P.zone];`,
  },
  // Neue Mechaniken, ueber die wirkliche Simulation ausgeloest
  'd-mischa-angebot': {
    level: 1,
    run: `posters(6); s.exitOpen = false; meet(2.1); s.light.energy = 34; sim(30); use(); sim(200); show();`,
  },
  'd-mischa-danke': { level: 1, run: `sim(1, { answer: 1 }); sim(50); show();` },
  'd-pendler': {
    level: 7,
    run: `posters(3); put(30, 16); P.yaw = -0.5; s.clock.soon(0); for (let i = 0; i < 1500 && !s.talk; i++) sim(1); const m = s.civ.list.find((q) => q.role === 'commuter'); if (m) look(m.x, P.y + 1.45, m.z); sim(50); show(); return { talk: s.talk && s.talk.line, d: m && Math.hypot(m.x - P.x, m.z - P.z) };`,
  },
  'e-menge': {
    level: 7,
    fresh: true,
    run: `posters(3); s.rule.soon(0.1); for (let i = 0; i < 900; i++) sim(1); const l = s.civ.list.filter((c) => c.role === 'crowd'); const m = l.reduce((q, c) => [q[0] + c.x / l.length, q[1] + c.z / l.length], [0, 0]); put(m[0] - 5.5, m[1] + 4.5); look(m[0], P.y + 1.3, m[1]); sim(20); show(); return { n: l.length, m, sign: s.sign };`,
  },
  'e-dampf': {
    level: 2,
    run: `posters(8); const d = b.devices[0]; put(d.at.x + 9, d.at.z + 5, 0, 0, d.at.y + 0.6); look(d.at.x, d.at.y + 1.6, d.at.z); s.rule.use(d); sim(150); show(); return d;`,
  },
  'e-dampf-innen': {
    level: 2,
    run: `s.time += 4; const d = b.devices[0]; put(d.at.x + 2.4, d.at.z + 1, 0, 0, d.at.y + 0.6); look(d.x, d.at.y + 1.4, d.z); sim(10); show();`,
  },
  'e-lichtkegel': {
    level: 5,
    run: `posters(6); const q = s.rule.beam(0); put(q.x + 12, q.z + 5); look(q.x, P.y + 2.4, q.z); sim(4); show(); return q;`,
  },
  'e-lichtkegel-drin': { level: 5, run: `const q = s.rule.beam(0); put(q.x, q.z); P.pitch = 0; sim(20); show(); return s.sign;` },
  'e-boe': {
    level: 8,
    run: `posters(3); for (let i = 0; i < 4000 && s.rule.phase().f !== 'sign'; i++) sim(1); const q = s.rule.phase(), l = b.lamps.filter((o) => o.group === 'gust' + q.g)[0]; put(l.x + 8, l.z + 6); look(l.x, P.y + 2.6, l.z); sim(100); show(); return { q, sign: s.sign };`,
  },
  'e-spur': {
    level: 1,
    run: `posters(3); put(24, -12, 2.4); sim(150, { mz: 1, run: true }); P.yaw += Math.PI; P.pitch = -0.32; sim(2); show(); return [P.x, P.z];`,
  },
  'f-karte-wege': { level: 2, run: `posters(6); sim(3); A.hud.toggleMap(true); show(1); return A.hud.shown;` },
  'f-karte-innen': { level: 1, fresh: true, run: `posters(3); sim(3); A.hud.toggleMap(true); show(1); return A.hud.shown;` },
  'g-zeuge': {
    level: 1,
    folk: true,
    run: `A.hud.toggleMap(false); for (let i = 0; i < 900 && !s.civ.list.some((c) => c.role === 'resident'); i++) sim(4); const w = s.civ.list.find((c) => c.trait === 'report') ?? s.civ.list[0]; if (!w) return 'niemand'; w.pause = 99; w.speed = 0; put(w.x + 3.4, w.z + 2.6); look(w.x, P.y + 1.4, w.z); s.civ.start(w, 'point'); w.yaw = Math.atan2(P.x - w.x, P.z - w.z); sim(70); look(w.x, P.y + 1.4, w.z); show(); return w.act;`,
  },
  ...Object.fromEntries(
    Array.from({ length: 10 }, (_, i) => i + 1).flatMap((n) =>
      [0.3, 0.72].map((u, k) => [`z-schluss-${String(n).padStart(2, '0')}-${k}`, { level: n, run: `ending(${u});` }]),
    ),
  ),
};
export const stage = (p, sc) =>
  p.evaluate(
    ([src, folk]) => {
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
      if (!folk) s.civ.list = [];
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
        E.gait = 0.3;
        E.p = { ...E.p, knife: !!o.knife };
      };
      const draw = (n = 8, dt = 0.05) => {
        for (let i = 0; i < n; i++) v.update(dt, s, { map: false, intro: 0, paused: false });
        v.render();
        A.hud.update(0.05, v.cam, 'kb');
        window.document.querySelectorAll('.obj, .cap, .cue').forEach((q) => (q.style.display = 'none'));
      };
      const sim = (n, f = {}) => window.__game.step(n, f, false);
      // Ein Bild mit vollstaendiger Oberflaeche
      const show = (map = 0) => {
        for (let i = 0; i < 24; i++) {
          v.update(0.05, s, { map: !!map, intro: 0, paused: false });
          A.hud.update(0.05, v.cam, 'kb');
        }
        v.render();
        window.document.querySelectorAll('.obj, .cap').forEach((q) => (q.style.display = 'none'));
      };
      // Lenin-Denkmal: Abstand, Winkel zur Vorderseite, Blickhoehe
      const lenin = (d, a, h) => {
        const q = { x: 15, z: -33 },
          w = a;
        put(q.x + Math.sin(w) * d, q.z + Math.cos(w) * d);
        look(q.x, P.y + h, q.z);
      };
      const ghost = (d, a, state, t) => {
        const w = P.yaw + a,
          G = s.ghost;
        Object.assign(G, { x: P.x - Math.sin(w) * d, z: P.z - Math.cos(w) * d, state, t, lift: 1 });
        G.y = c.ground(G.x, G.z, P.y + 0.8).y;
        G.yaw = Math.atan2(P.x - G.x, P.z - G.z);
      };
      const meet = (d) => {
        const F = s.friend;
        put(F.x + Math.sin(F.yaw) * d, F.z + Math.cos(F.yaw) * d, 0, 0, F.y + 0.4);
        look(F.x, F.y + 1.45, F.z);
      };
      const use = () => sim(1, { interact: true });
      // Schlussbild ueber den wirklichen Abschluss: alle neun, Ausgang offen, Ziel ausgeloest
      const ending = (u) => {
        if (A.state !== 'OUTRO') {
          posters(9);
          s.finish();
        }
        window.__game.outro(u);
      };
      const H = {
        ghost,
        lenin,
        ending,
        sim,
        show,
        meet,
        use,
        A,
        s,
        v,
        b,
        c,
        P,
        E,
        put,
        look,
        foe,
        draw,
        posters,
        stairs,
        document: window.document,
      };
      return new (Object.getPrototypeOf(async function () {}).constructor)(...Object.keys(H), src)(...Object.values(H));
    },
    [sc.run, !!sc.folk],
  );
