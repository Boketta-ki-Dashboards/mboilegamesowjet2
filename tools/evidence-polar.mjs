/** Bilder zu 0.9.1: jede Szene laeuft im echten Spiel, gestellt werden nur Ort, Blick und Zustand der Figuren. */
export const POLAR = {
  '01-workuta-nacht': `put(-52, -1); look(-20, P.y + 2.4, 1); draw(14);`,
  '02-laterne-nah': `const l = b.lamps.filter((q) => q.cone).sort((a, c) => Math.hypot(a.x + 28, a.z - 44) - Math.hypot(c.x + 28, c.z - 44))[0]; put(l.x + 3.6, l.z + 3.2); look(l.x, l.y - 1.2, l.z); draw(14);`,
  '03-laternen-fern': `put(-7, 3.6); look(-70, P.y + 2.2, -1.5); draw(14);`,
  '04-lenin': `const m = b.props.find((q) => q.name === 'statue:lenin').m; put(m[12] - 1.7, m[14] + 6.4); look(m[12], m[13] + 1.7, m[14]); s.light.on = true; draw(14);`,
  '05-flagge': `const m = b.animated.filter((q) => q.kind === 'flag').sort((a, c) => a.m[12] - c.m[12])[0].m; put(m[12] + 1.1, m[14] + 5.4); look(m[12] + 1.1, m[13], m[14]); draw(14);`,
  '06-buerger': `put(-32, 30); const K = ['miner', 'man', 'woman', 'janitor', 'worker'], W = [[-3.4, -7.5, 'smoke'], [-1.6, -5.2, 'watch'], [0.5, -4.4, 'wait'], [2.4, -7.2, 'stand'], [4.2, -9.4, 'stand']]; s.civ.list = K.map((k, i) => ({ id: 900 + i, kind: k, x: P.x + W[i][0], y: 0, z: P.z + W[i][1], yaw: 0.35 * Math.sin(i * 2), speed: 0, walked: 0, pose: W[i][2], head: 0, size: 1, tint: i / 5, pace: 1, flee: false, leaving: false, t: 99, path: [], i: 0, freeze: 0, glance: 9 })); s.civ.list.forEach((q) => (q.y = c.height(q.x, q.z))); P.yaw = 0; P.pitch = -0.05; draw(26);`,
  '07-miliz-beobachtet': `s.civ.list = []; put(-12, 44); foe(-10.4, 24.4, 'WATCH', { stage: 2 }); look(E.x, E.y + 1.3, E.z); draw(16);`,
  '08-miliz-verfolgt': `s.civ.list = []; put(-32, 30); foe(-32.7, 25.6, 'CHASE', { stage: 6, knife: true }); s.light.on = true; P.pitch = -0.04; P.yaw = 0.08; draw(9);`,
  '09-miliz-geblendet': `put(-32, 30); foe(-32.5, 26.3, 'STUNNED', { stage: 6, t: 0.35 }); s.light.on = true; P.yaw = 0.1; draw(6, 0.02); v.flashV = 0.75; draw(1, 0.01);`,
  '10-geist-erste-erscheinung': `s.civ.list = []; E.state = 'DORMANT'; s.light.on = false; put(-32, 30); const G = s.ghost; Object.assign(G, { state: 'STAND', t: 6, lift: 0, x: -39.5, z: 20.5 }); G.y = c.height(G.x, G.z); G.yaw = Math.atan2(P.x - G.x, P.z - G.z); look(G.x + 0.8, G.y + 1.3, G.z); draw(16);`,
  '11-geist-hebt-den-kopf': `const G = s.ghost; Object.assign(G, { state: 'NOTICE', t: 1.4, lift: 1, x: P.x - Math.sin(P.yaw) * 2.6, z: P.z - Math.cos(P.yaw) * 2.6 }); G.y = c.height(G.x, G.z); G.yaw = Math.atan2(P.x - G.x, P.z - G.z); s.light.on = true; P.pitch = 0.12; draw(16);`,
  '12-geist-schreck': `const G = s.ghost; Object.assign(G, { state: 'HIT', t: 0.35, lift: 1 }); P.pitch = 0.1; v.hitV = 0.6; draw(7, 0.02);`,
  '13-zitat': `s.ghost.state = 'NONE'; s.daze = 4.2; s.lampOut = 3; document.querySelector('.quote').style.cssText = ''; A.hud.quote(8, 99); draw(4); document.querySelectorAll('.quote, .quote p').forEach((q) => { q.style.transition = q.style.animation = 'none'; q.style.opacity = 1; });`,
  '14-milchladen-aussen': `const a = F0(-2.2, 8.2), t = F0(-0.1, 0); put(a[0], a[1]); look(t[0], P.y + 1.7, t[1]); s.light.on = false; draw(14);`,
  '15-milchladen-innen': `s.civ.list = []; const a = F0(-2.45, 1.75), t = F0(0.5, -1.3); put(a[0], a[1], 0, 0, b.baseH(48, 30) + 0.5); look(t[0], P.y + 1.25, t[1]); s.light.on = true; draw(20);`,
  '16-treppenhaus': `const z = b.zones.findIndex((q) => /подъезд 2/.test(q.name)), N = A.built.nav, k = Array.from({ length: N.size }, (_, i) => i).filter((i) => N.zone[i] === z && N.tight[i] < 1.05); let best = null, bd = 0; for (let i = 0; i < k.length; i += 5) for (let j = 0; j < k.length; j += 5) { const a = k[i], e = k[j], d = Math.hypot(N.x[a] - N.x[e], N.z[a] - N.z[e]); if (d > bd && N.y[e] > N.y[a] + 0.3 && c.los(N.x[a], N.y[a] + 1.6, N.z[a], N.x[e], N.y[e] + 1.9, N.z[e]) && c.los(N.x[a], N.y[a] + 1.6, N.z[a], N.x[e], N.y[e] + 1.0, N.z[e])) { bd = d; best = [a, e]; } } const [lo, hi] = best; P.place(N.x[lo], N.y[lo], N.z[lo], 0); P.zone = z; look(N.x[hi], N.y[hi] + 1.3, N.z[hi]); const G = s.ghost; Object.assign(G, { state: 'STAND', t: 6, lift: 0.2, x: N.x[hi], y: N.y[hi], z: N.z[hi] }); G.yaw = Math.atan2(P.x - G.x, P.z - G.z); s.light.on = true; draw(16); return [b.zones[z].name, G.dist(P)];`,
  '17-inventar': `s.ghost.state = 'NONE'; put(-32, 30, 0.6); ['l01-p01', 'l01-p02', 'l01-p03', 'l01-p04'].forEach((q) => s.collected.add(q)); s.stage = 4; A.hud.toggleInventory(true); draw(10);`,
  '18-schrank-schreck': `A.hud.toggleInventory(false); const l = b.lockers[0]; Object.assign(s, { hidden: l.id, lockerPhase: 'in' }); Object.assign(P, { x: l.x, y: l.y, vy: l.y, z: l.z, yaw: l.yaw + Math.PI, pitch: 0 }); foe(l.x + Math.sin(l.yaw) * 1.1, l.z + Math.cos(l.yaw) * 1.1, 'LOCKER_INVESTIGATE', { knife: true }); E.lockerId = l.id; s.light.on = false; draw(6); Object.assign(s, { state: 'capture', captureKind: 'locker', captureVariant: 'locker' }); s.lockerOpen[l.id] = 1; for (let i = 0; i < 14; i++) { s.captureT = 0.05 + i * 0.045; sim(0.045); } draw(1, 0.001);`,
  '19-zugriff-von-hinten': `v.capStarted = false; Object.assign(s, { state: 'playing', hidden: -1, lockerPhase: 'none' }); put(-32, 30, 0.4); draw(6); foe(P.x + Math.sin(P.yaw) * 0.9, P.z + Math.cos(P.yaw) * 0.9, 'CHASE', { knife: true }); Object.assign(s, { state: 'capture', captureKind: 'touch', captureVariant: 'behind' }); for (let i = 0; i < 8; i++) { s.captureT = 0.02 + i * 0.045; sim(0.045); } draw(1, 0.001);`,
  '20-zugriff-treppenhaus': `v.capStarted = false; Object.assign(s, { state: 'playing' }); draw(4); foe(P.x - Math.sin(P.yaw) * 0.9, P.z - Math.cos(P.yaw) * 0.9, 'CHASE', { knife: false }); Object.assign(s, { state: 'capture', captureKind: 'touch', captureVariant: 'stairs' }); for (let i = 0; i < 16; i++) { s.captureT = 0.02 + i * 0.045; sim(0.045); } draw(1, 0.001);`,
};
/** Stellt eine Szene auf der Seite `p` und zeichnet sie mit dem Spiel selbst. */
export const polar = (p, name) =>
  p.evaluate((src) => {
    const A = window.__game.app,
      s = A.session,
      v = A.view,
      b = A.built.b,
      c = b.col,
      P = s.player,
      E = s.enemy;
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
    const foe = (x, z, state, o = {}) => {
      Object.assign(E, { x, z, y: c.ground(x, z, P.y + 0.6).y, state, stage: o.stage ?? 5, t: o.t ?? 0.5 });
      E.yaw = Math.atan2(P.x - x, P.z - z);
      E.speed = state === 'CHASE' ? 4.2 : 0;
      E.walked = 0.6;
      E.p = { ...E.p, knife: !!o.knife };
    };
    // Rueckstaende der vorigen Szene entfernen
    Object.assign(s, { daze: 0, lampOut: 0 });
    A.hud.quoteT = 0;
    window.document
      .querySelectorAll('.quote, .quote p')
      .forEach((q) => (q.style.cssText = q.className === 'quote on' ? 'display:none' : ''));
    // Zeichnet nicht, damit sich in der Softwaregrafik keine Bilder stauen
    const sim = (dt) => v.update(dt, s, { map: false, intro: 0, paused: false });
    const draw = (n = 8, dt = 0.05) => {
      for (let i = 0; i < n; i++) {
        E.walked += E.speed * dt;
        v.update(dt, s, { map: false, intro: 0, paused: false });
      }
      v.render();
      A.hud.update(0.05, v.cam, 'kb');
      window.document.querySelectorAll('.obj, .cap').forEach((q) => (q.style.display = 'none'));
      A.hud.el.classList.toggle('off', s.state === 'capture');
    };
    // Lokales Koordinatensystem des Milchladens
    const F0 = (x, z) => [48 + x * Math.cos(-2) + z * Math.sin(-2), 30 - x * Math.sin(-2) + z * Math.cos(-2)];
    const f = new Function('A', 's', 'v', 'b', 'c', 'P', 'E', 'put', 'look', 'foe', 'draw', 'F0', 'document', 'sim', src);
    return f(A, s, v, b, c, P, E, put, look, foe, draw, F0, window.document, sim);
  }, POLAR[name]);
