import type { L10n } from '../levels/types';
import { closets, rooms, type Plan } from '../enemies/plan';
import { levelIds } from './progress';
import type { GameSession, SessionOpts } from './session';
import { Crowd } from './rules';
import type { Agent, AgentState } from './bureau';
import type { Duty } from './cast';
import type { Civilian } from './civilians';
import { HOME_PROBES } from './probe-homes';

/**
 * Spieltest-Szenen: ein Knopf, ein reproduzierbarer Einstieg. Sie benutzen dieselben Systeme wie die Kampagne und lesen oder
 * schreiben den Spielstand nie. Aufruf im Spiel unter „Kapitel auswählen“ oder ueber die Adresse mit #spieltest.
 */
export interface Probe {
  id: string;
  level: number;
  /** Funde zu Beginn; in den Zusatznaechten 0, dort gilt opts.mission */ posters: number;
  /** Bestimmte Funde statt der ersten n */ have?: number[];
  at: { x: number; z: number; yaw: number; y?: number };
  seed: number;
  name: L10n;
  /** Was man hier tun soll, ein Satz */ todo: L10n;
  opts?: Partial<SessionOpts>;
  setup?: (s: GameSession) => void;
}
const L = (de: string, en: string, ru: string): L10n => ({ de, en, ru }),
  // Der Beamte beginnt weit weg und bekommt erst spaeter einen Hinweis
  away = (s: GameSession, sec: number): void => {
    s.enemy.grace = sec;
  },
  /** Geist `d` Meter voraus, um `a` Bogenmass neben der Blickrichtung. */
  stand = (s: GameSession, d: number, a: number): void => {
    const p = s.player,
      w = p.yaw + a,
      G = s.ghost,
      x = p.x - Math.sin(w) * d,
      z = p.z - Math.cos(w) * d;
    s.clock.left = 0;
    away(s, 60);
    Object.assign(G, {
      x,
      z,
      y: s.level.b.col.ground(x, z, p.y + 0.8).y,
      yaw: Math.atan2(p.x - x, p.z - z),
      t: -1.2,
      state: 'STAND',
      gaze: 0,
    });
  },
  /** Spieler vor den Eingang des Verstecks, mit Blick hinein. */
  lurk = (s: GameSession, P: Plan | undefined, back: number): void => {
    if (!P) return;
    s.clock.left = 0;
    s.enemy.force(P);
    const N = s.level.nav,
      w = N.path(P.door.x, P.door.y, P.door.z, s.level.b.spawn.x, s.level.b.spawn.y, s.level.b.spawn.z, 200000) ?? [];
    let left = back,
      q = w[0],
      at = w[0];
    for (let i = 1; i < w.length && left > 0; i++) {
      const l = Math.hypot(w[i].x - w[i - 1].x, w[i].z - w[i - 1].z),
        u = Math.min(1, left / (l || 1));
      q = { ...w[i], x: w[i - 1].x + (w[i].x - w[i - 1].x) * u, z: w[i - 1].z + (w[i].z - w[i - 1].z) * u };
      // Blick in Laufrichtung: zum letzten Wegpunkt vor diesem
      at = w[i - 1];
      left -= l;
    }
    if (q) s.player.place(q.x, q.y, q.z, Math.atan2(-(at.x - q.x), -(at.z - q.z)));
  };
/** Bewohner mit bestimmter Rolle, `d` Meter voraus und `side` Meter nach rechts, dem Spieler zugewandt */
const folk = (s: GameSession, duty: Duty, d: number, side = 0, ok: (kind: string) => boolean = () => true): Civilian => {
    const p = s.player,
      q = s.bureau.cast.take((k) => k.duty === duty && ok(k.kind)) ?? s.bureau.cast.take((k) => k.duty === duty)!,
      x = p.x - Math.sin(p.yaw) * d + Math.cos(p.yaw) * side,
      z = p.z - Math.cos(p.yaw) * d - Math.sin(p.yaw) * side,
      c = s.civ.agent(q, { x, y: p.y, z });
    q.curious = false;
    return Object.assign(c, {
      role: 'resident' as const,
      ctl: false,
      yaw: Math.atan2(p.x - c.x, p.z - c.z),
      t: 60,
      pose: 'stand' as const,
      trait: 'quiet' as const,
    });
  },
  man = (s: GameSession, st: AgentState, d: number, side = 0): Agent => {
    const p = s.player,
      a = s.bureau.recruit(
        { x: p.x - Math.sin(p.yaw) * d + Math.cos(p.yaw) * side, y: p.y, z: p.z - Math.cos(p.yaw) * d - Math.sin(p.yaw) * side },
        st,
        null,
      );
    a.c.yaw = Math.atan2(p.x - a.c.x, p.z - a.c.z);
    return a;
  },
  told = (s: GameSession, slot: 'reason' | 'home' | 'job', value: string): void => {
    s.bureau.claims.list.push({ slot, value, t: 0, ears: [1], file: true });
  };
/** Vor den Schrank nahe (x, z) stellen, Gesicht zur Tuer; der Beamte kommt nach `sec` Sekunden aus `far` Metern. */
const closetAt = (
  s: GameSession,
  x: number,
  z: number,
  far: number,
  sec: number,
): { id: number; at: (d: number, side?: number) => { x: number; y: number; z: number } } => {
  const N = s.level.nav,
    l = [...s.level.b.lockers].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0],
    at = (d: number, side = 0): { x: number; y: number; z: number } => {
      const px = l.x + Math.sin(l.yaw) * d + Math.cos(l.yaw) * side,
        pz = l.z + Math.cos(l.yaw) * d - Math.sin(l.yaw) * side,
        k = N.nearest(px, l.y + 0.1, pz, 4);
      return k < 0 ? { x: px, y: l.y, z: pz } : { x: N.x[k], y: N.y[k], z: N.z[k] };
    },
    p = at(2.4),
    e = at(far, 2);
  s.clock.left = 0;
  s.player.place(p.x, p.y, p.z, l.yaw);
  Object.assign(s.enemy, { ...e, yaw: l.yaw + Math.PI, state: 'PATROL', wait: sec, sighted: true, grace: sec });
  s.enemy.tell('sound', p.x, p.y, p.z);
  return { id: l.id, at };
};
export const PROBES: Probe[] = [
  {
    id: 'geist',
    level: 1,
    posters: 4,
    at: { x: -30, z: 34, yaw: 0.4 },
    seed: 9,
    name: L('Workuta: der direkte Blick', 'Vorkuta: the direct look', 'Воркута: прямой взгляд'),
    todo: L('Sieh die Gestalt vor dir an.', 'Look at the figure ahead.', 'Посмотри на фигуру впереди.'),
    setup: (s) => stand(s, 9, 0),
  },
  {
    id: 'geistrand',
    level: 1,
    posters: 4,
    at: { x: -30, z: 34, yaw: 0.4 },
    seed: 9,
    name: L('Workuta: aus dem Augenwinkel', 'Vorkuta: from the corner of your eye', 'Воркута: краем глаза'),
    todo: L(
      'Rechts am Bildrand steht jemand. Dreh dich weg, bevor er kommt.',
      'Someone stands at the right edge. Turn away before he comes.',
      'Справа с краю кто-то стоит. Отвернись, пока он не пришёл.',
    ),
    setup: (s) => stand(s, 9, -0.58),
  },
  {
    id: 'spuren',
    level: 1,
    posters: 3,
    at: { x: -44, z: -6, yaw: 0.3 },
    seed: 3,
    name: L('Workuta: deine Spur', 'Vorkuta: your tracks', 'Воркута: твой след'),
    todo: L(
      'Lauf durch den Neuschnee und lass die Spur auf der Straße enden. Er folgt ihr.',
      'Run through the fresh snow and end your trail on the road. He follows it.',
      'Пробеги по свежему снегу и оборви след на дороге. Он пойдёт по нему.',
    ),
    setup: (s) => away(s, 6),
  },
  {
    id: 'tor4',
    level: 2,
    posters: 8,
    at: { x: 58, z: -34, yaw: -0.8 },
    seed: 5,
    name: L('Norilsk: Tor 4 und das Ventil', 'Norilsk: gate 4 and the valve', 'Норильск: ворота 4 и вентиль'),
    todo: L(
      'Letztes Plakat, dann mit dem Dampf zum Tor.',
      'Last poster, then to the gate under cover of steam.',
      'Последний плакат, затем к воротам под паром.',
    ),
    setup: (s) => away(s, 20),
  },
  {
    id: 'licht',
    level: 5,
    posters: 8,
    at: { x: -16, z: -34, yaw: -0.15 },
    seed: 3,
    name: L('Wolgograd: das wandernde Licht', 'Volgograd: the moving light', 'Волгоград: движущийся луч'),
    todo: L(
      'Warte, bis der Lichtkreis vorbei ist, und lauf dahinter.',
      'Wait for the light to pass and run behind it.',
      'Дождись, пока луч пройдёт, и беги за ним.',
    ),
    setup: (s) => away(s, 12),
  },
  {
    id: 'passant',
    level: 6,
    posters: 2,
    at: { x: 54, z: 29, yaw: 1.2 },
    seed: 6,
    name: L('Swerdlowsk: Ansprache an der Tram', 'Sverdlovsk: stopped by the tram', 'Свердловск: разговор у трамвая'),
    todo: L(
      'Jemand läuft auf dich zu und fragt. Danach hat der Beamte etwas gehört.',
      'Someone runs up and asks you something. Then the officer has heard it.',
      'К тебе подбегут с вопросом. А потом что-то услышит милиционер.',
    ),
    setup: (s) => {
      away(s, 9);
      s.clock.soon(2.5);
    },
  },
  {
    id: 'ablenkung',
    level: 6,
    posters: 4,
    at: { x: 62, z: -16, yaw: -0.9 },
    seed: 2,
    name: L('Swerdlowsk: der falsche Alarm', 'Sverdlovsk: the false alarm', 'Свердловск: ложная тревога'),
    todo: L(
      'Schlag die Stempeluhr und beobachte, wohin er geht. Beim zweiten Mal prüft er die Abzweigung.',
      'Punch the time clock and watch where he goes. The second time he checks the junction.',
      'Пробей табель и смотри, куда он пойдёт. Во второй раз он проверит развилку.',
    ),
    setup: (s) => {
      const E = s.enemy,
        k = s.level.nav.nearest(84, 0.1, 4, 4);
      if (k >= 0) Object.assign(E, { x: s.level.nav.x[k], y: s.level.nav.y[k], z: s.level.nav.z[k], state: 'PATROL', t: 0 });
    },
  },
  {
    id: 'zimmer',
    level: 6,
    posters: 5,
    have: [1, 2, 3, 4, 6],
    at: { x: 40, z: 60, yaw: 1.2 },
    seed: 4,
    name: L('Swerdlowsk: Hinterhalt im Werk', 'Sverdlovsk: ambush in the works', 'Свердловск: засада в цеху'),
    todo: L(
      'Achte auf Atem und Schatten im Eingang. Blende ihn mit F, dann muss er hinaus.',
      'Mind the breathing and the shadow at the entrance. Flash him with F and he has to leave.',
      'Следи за дыханием и тенью у входа. Ослепи его клавишей F — и он уйдёт.',
    ),
    opts: { plan: null },
    setup: (s) =>
      lurk(
        s,
        rooms(s.level).find((q) => q.ref === 5),
        5,
      ),
  },
  {
    id: 'spind',
    level: 6,
    posters: 4,
    at: { x: 20, z: 66, yaw: 1.2 },
    seed: 4,
    name: L('Swerdlowsk: besetzter und freier Spind', 'Sverdlovsk: taken and free locker', 'Свердловск: занятый и свободный шкаф'),
    todo: L(
      'Eine Tür bebt und lässt Licht durch: Dort ist jemand. Der andere Spind ist sicher.',
      'One door trembles and leaks light: someone is in there. The other locker is safe.',
      'Одна дверца дрожит, из щели свет: там кто-то есть. Другой шкаф безопасен.',
    ),
    opts: { plan: null },
    setup: (s) => {
      const C = closets(s.level).find((q) => q.ref === 5);
      if (!C) return;
      s.enemy.force(C);
      const l = s.level.b.lockers[5],
        x = C.x + Math.sin(l.yaw) * 5,
        z = C.z + Math.cos(l.yaw) * 5,
        k = s.level.nav.nearest(x, C.y, z, 4);
      if (k >= 0) s.player.place(s.level.nav.x[k], s.level.nav.y[k], s.level.nav.z[k], l.yaw);
    },
  },
  {
    id: 'mischa',
    level: 7,
    posters: 6,
    at: { x: 36, z: 42, yaw: 3.0 },
    seed: 8,
    name: L('Nowosibirsk: Mischa ab 7/9', 'Novosibirsk: Misha from 7/9', 'Новосибирск: Миша после 7/9'),
    todo: L(
      'Nimm das Plakat vor dir und öffne die Karte: Mischa läuft zum Treffpunkt. Nach dem achten kommt er zu dir.',
      'Take the poster ahead and open the map: Misha heads for the meeting point. After the eighth he comes to you.',
      'Сними плакат впереди и открой карту: Миша идёт к месту встречи. После восьмого он придёт к тебе.',
    ),
    setup: (s) => away(s, 45),
  },
  {
    id: 'pendler',
    level: 7,
    posters: 2,
    at: { x: 27, z: 19, yaw: -0.5 },
    seed: 4,
    name: L('Nowosibirsk: im Takt der Schicht', 'Novosibirsk: with the shift', 'Новосибирск: в толпе'),
    todo: L(
      'Warte, bis der Bus hält. Dann Lampe aus, gehen, nah an der Gruppe bleiben.',
      'Wait until the bus stops. Then torch off, walk, stay close to the group.',
      'Дождись автобуса. Потом фонарь выключи, иди шагом, держись группы.',
    ),
    setup: (s) => {
      away(s, 25);
      if (s.rule instanceof Crowd) s.rule.arrive();
      s.clock.soon(20);
    },
  },
  {
    id: 'bus',
    level: 7,
    posters: 9,
    at: { x: 58, z: 46, yaw: 2.5 },
    seed: 8,
    name: L('Nowosibirsk: gemeinsam zur Linie 8', 'Novosibirsk: together to line 8', 'Новосибирск: вместе на восьмой'),
    todo: L(
      'Alle neun gefunden. Lauf mit Mischa zum Bus.',
      'All nine found. Run to the bus with Misha.',
      'Все девять найдены. Беги с Мишей к автобусу.',
    ),
    setup: (s) => {
      away(s, 14);
      const N = s.level.nav,
        k = N.nearest(s.player.x - 3, s.player.y, s.player.z - 3, 3);
      if (k >= 0) Object.assign(s.friend, { x: N.x[k], y: N.y[k], z: N.z[k] });
    },
  },
  // ------------------------------------------------ Zusatznaechte
  {
    id: 'wasser',
    level: 5,
    posters: 3,
    at: { x: 23, z: 48.2, yaw: -2.88 },
    seed: 5,
    name: L('Wolgograd: eine Kopeke', 'Volgograd: one kopeck', 'Волгоград: одна копейка'),
    todo: L(
      'Im Automaten liegt noch eine Münze. Wirf sie ein und geh weg: Das Glas klirrt, und nicht nur du hörst es.',
      'There is still a coin in the machine. Insert it and walk away: the glass clinks, and you are not the only one to hear it.',
      'В автомате осталась монета. Брось её и уходи: стакан звякнет, и услышишь это не ты один.',
    ),
    setup: (s) => {
      away(s, 45);
      // Erst das klirrende Glas macht ihn aufmerksam, egal wie lange man bis dahin braucht
      s.bus.on('rule', (e) => {
        if (e.k === 'act' && e.id === 'water_fill') s.enemy.grace = 2.6;
      });
      // Jemand wartet in der Naehe des Automaten
      const D = s.level.b.devices.find((q) => q.kind === 'water');
      if (D) s.civ.haunts = [{ x: D.x + 5.5, z: D.z + 5, yaw: -2.3, pose: 'wait' }, ...s.civ.haunts];
      // Er steht seitlich vom Automaten und sieht in die andere Richtung
      const ex = (D?.x ?? 27) + 9.6,
        ez = (D?.z ?? 61) - 1.2;
      Object.assign(s.enemy, { x: ex, y: s.level.b.baseH(ex, ez), z: ez, yaw: Math.PI / 2, state: 'WATCH', t: -30, sighted: true });
    },
  },
  {
    id: 'spiegel',
    level: 11,
    posters: 0,
    at: { x: -6.7, y: 0.4, z: -6, yaw: Math.PI / 2 },
    seed: 100,
    name: L('Sotschi: Spiegel und Vorhang', 'Sochi: mirror and curtain', 'Сочи: зеркало и штора'),
    todo: L(
      'Der Portier in der Halle sieht dich im Winkelspiegel. Lauf nach Westen und zieh hinter dir den Vorhang zu.',
      'The porter in the lobby sees you in the corner mirror. Go west and draw the curtain behind you.',
      'Портье в холле видит тебя в угловом зеркале. Иди на запад и задёрни за собой штору.',
    ),
    opts: { mission: { step: 1, v: { half: 0 } } },
    setup: (s) => {
      s.clock.left = 0;
      Object.assign(s.enemy, { x: -0.7, y: 0.12, z: -1.8, yaw: Math.PI, state: 'PATROL', wait: 7, sighted: true, grace: 1.5 });
    },
  },
  {
    id: 'hangwest',
    level: 12,
    posters: 0,
    at: { x: -34, z: 29, yaw: 0 },
    seed: 102,
    name: L('Tbilissi West: enge Höfe', 'Tbilisi west: narrow yards', 'Тбилиси, запад: тесные дворы'),
    todo: L(
      'Der Westhang hat Strom, sein Tor steht offen. Such im Lager die Sicherung mit dem Zeichen von der Tafel (Taschen: I).',
      'The west slope has power, its gate is open. Find the fuse with the mark from the board (bag: I).',
      'Западный склон под током, ворота открыты. Найди предохранитель со знаком с доски (сумка: I).',
    ),
    opts: { mission: { step: 2, v: { ver: 2, line: 0, read: 1 } } },
    setup: (s) => away(s, 14),
  },
  {
    id: 'hangost',
    level: 12,
    posters: 0,
    at: { x: 39, z: 11, yaw: -1.2 },
    seed: 104,
    name: L('Tbilissi Ost: Unterwerk', 'Tbilisi east: substation', 'Тбилиси, восток: подстанция'),
    todo: L(
      'Setz die Sicherung ein und trenn den Abgang mit der roten Lampe. Das Knacken weckt den Sucher. Im Raum ist ein offenes Fenster.',
      'Insert the fuse and disconnect the feeder with the red lamp. The crack wakes a searcher. The room has an open window.',
      'Вставь предохранитель и отключи линию с красной лампой. Щелчок разбудит преследователя. В комнате открыто окно.',
    ),
    opts: { mission: { step: 3, v: { ver: 2, line: 1, read: 1 } } },
    setup: (s) => away(s, 10),
  },
  {
    id: 'kabine',
    level: 12,
    posters: 0,
    at: { x: -18, z: 32, yaw: 0.6 },
    seed: 100,
    name: L('Tbilissi: die leere Kabine', 'Tbilisi: the empty car', 'Тбилиси: пустая кабина'),
    todo: L(
      'Schick die Kabine am Pult leer hinauf. Oben läutet es, und er läuft dorthin. Nimm derweil die Treppe.',
      'Send the car up empty from the post. The bell rings at the top and he runs there. Take the stairs meanwhile.',
      'Отправь кабину пустой с пульта. Наверху зазвонит, и он побежит туда. А ты иди по лестнице.',
    ),
    opts: { mission: { step: 5, v: { ver: 2, line: 0, read: 1 } } },
    setup: (s) => away(s, 26),
  },
  {
    id: 'tafel',
    level: 13,
    posters: 0,
    at: { x: 38, y: -1.5, z: 19.4, yaw: 0 },
    seed: 100,
    name: L('Kiew: Koffer, Zug und Dienstplan', 'Kyiv: suitcase, train and duty sheet', 'Киев: чемодан, поезд и график'),
    todo: L(
      'Dreh den Anhänger mit dem Zeichen deiner Fahrkarte um (Taschen: I). Danach lügt die Tafel, und ein Zug versperrt die Sicht.',
      'Turn over the tag bearing your ticket’s mark (pockets: I). Then the board lies and a train blocks the view.',
      'Переверни бирку со знаком твоего билета (карманы: I). Потом табло солжёт, а поезд закроет обзор.',
    ),
    opts: { mission: { step: 2, v: { ver: 2 } } },
    setup: (s) => away(s, 25),
  },
  {
    id: 'doppel',
    level: 14,
    posters: 0,
    at: { x: -2, z: -23.4, yaw: -1.5 },
    seed: 100,
    name: L('Odessa: Doppelstreife', 'Odesa: double patrol', 'Одесса: двойной патруль'),
    todo: L(
      'Zwei Beamte. Der erste meldet dich per Funk, der zweite sichert ein Tor. Blende den ersten und nimm einen anderen Weg.',
      'Two officers. The first reports you by radio, the second secures a gate. Blind the first and take another way.',
      'Двое. Первый докладывает по рации, второй занимает ворота. Ослепи первого и уходи другим путём.',
    ),
    opts: { mission: { step: 1, v: { seen: 3 } } },
    setup: (s) => {
      s.clock.left = 0;
      const [A, B] = s.foes;
      Object.assign(A, { x: 13, y: 0, z: -23, yaw: -Math.PI / 2, state: 'PATROL', sighted: true, grace: 2.5 });
      Object.assign(B, { x: -38, y: 0, z: -23, yaw: Math.PI / 2, state: 'PATROL', sighted: true, grace: 2.5 });
      // Der erste hat einen Schritt gehoert und geht darauf zu
      A.tell('sound', -2, 0, -23);
    },
  },
  {
    id: 'kran',
    level: 14,
    posters: 0,
    at: { x: 13.4, y: 4.6, z: -28.8, yaw: 0 },
    seed: 137,
    name: L('Odessa: die Last am Kran', 'Odesa: the crane load', 'Одесса: груз на кране'),
    todo: L(
      'Zieh einen der beiden Hebel. Die Kiste gibt das Tor frei und versperrt dafür eine Seite.',
      'Pull one of the two levers. The crate clears the gate and blocks one side instead.',
      'Потяни один из рычагов. Ящик освободит ворота, но перекроет одну сторону.',
    ),
    opts: { mission: { step: 2, v: { seen: 3 } } },
    setup: (s) => s.foes.forEach((e) => (e.grace = 14)),
  },
  {
    id: 'gitter',
    level: 15,
    posters: 0,
    at: { x: 6, z: 6, yaw: 0 },
    seed: 100,
    name: L('Taschkent: das Gitter fällt', 'Tashkent: the shutter falls', 'Ташкент: падает решётка'),
    todo: L(
      'Nimm das Paket in der markierten Zeile (Karte: M). Zwei Stockschläge, dann fällt das Gitter, das am Modell markiert war.',
      'Take the parcel in the marked aisle (map: M). Two raps, then the shutter marked on the model falls.',
      'Возьми свёрток в отмеченном ряду (карта: M). Два удара, и падает решётка, отмеченная на макете.',
    ),
    opts: { mission: { step: 3, v: { ver: 2 } } },
    setup: (s) => {
      away(s, 10);
      s.time = 28;
      Object.assign(s.enemy, { x: 12, y: 0, z: 20, yaw: Math.PI, state: 'PATROL', sighted: true });
    },
  },
  // ------------------------------------------------ 0.13: die Augen des Staates
  {
    id: 'kontrolle',
    level: 4,
    posters: 3,
    at: { x: -6, z: 46, yaw: 0.2 },
    seed: 21,
    name: L('Leningrad: Ihre Papiere, bitte', 'Leningrad: your papers, please', 'Ленинград: ваши документы'),
    todo: L(
      'Ein Mann im Mantel kommt auf dich zu. Bleib stehen und antworte mit 1 bis 4. Merk dir, was du sagst.',
      'A man in an overcoat walks towards you. Stand still and answer with 1 to 4. Remember what you say.',
      'К тебе идёт человек в пальто. Стой и отвечай клавишами 1–4. Запоминай, что говоришь.',
    ),
    setup: (s) => {
      away(s, 90);
      s.bureau.susp.set(45);
      man(s, 'approach', 9);
    },
  },
  {
    id: 'widerspruch',
    level: 6,
    posters: 4,
    at: { x: -30, z: 22, yaw: -0.8 },
    seed: 22,
    name: L('Swerdlowsk: die zweite Aussage', 'Sverdlovsk: the second statement', 'Свердловск: вторые показания'),
    todo: L(
      'Einem Passanten hast du erzählt: Meine Schicht ist gerade zu Ende. Er hat es weitergesagt. Bleib bei deiner Geschichte.',
      'You told a passer-by: my shift has just ended. He passed it on. Stick to your story.',
      'Прохожему ты сказал: смена только что кончилась. Он передал дальше. Держись своей истории.',
    ),
    setup: (s) => {
      away(s, 90);
      s.bureau.susp.set(62);
      told(s, 'reason', 'shift');
      man(s, 'approach', 7);
    },
  },
  {
    id: 'griff',
    level: 8,
    posters: 5,
    at: { x: -30, z: 40, yaw: 0.6 },
    seed: 23,
    name: L('Magadan: im Griff', 'Magadan: held', 'Магадан: в захвате'),
    todo: L(
      'Er greift zu. Der Balken zeigt eure Kräfte: Leertaste im Takt drücken, bis er voll ist. Dann lauf.',
      'He grabs you. The bar shows your strength against his: press space in rhythm until it is full. Then run.',
      'Он хватает тебя. Полоса показывает, кто сильнее: жми пробел в такт, пока она не заполнится. Потом беги.',
    ),
    setup: (s) => {
      away(s, 90);
      s.bureau.susp.set(60);
      const a = man(s, 'reach', 1.8);
      a.t = -1.6;
      a.c.act = 'reach';
      a.c.actT = -1.2;
    },
  },
  {
    id: 'informant',
    level: 1,
    posters: 3,
    at: { x: -27, z: 15, yaw: -1 },
    seed: 24,
    name: L('Workuta: der Anruf', 'Vorkuta: the phone call', 'Воркута: звонок'),
    todo: L(
      'Der Mann vor dir hat gesehen, wie du ein Plakat genommen hast. Sieh, wohin er geht.',
      'The man ahead saw you take a poster. See where he goes.',
      'Человек впереди видел, как ты снял плакат. Смотри, куда он пойдёт.',
    ),
    setup: (s) => {
      away(s, 60);
      const c = folk(s, 'informant', 5, 0, (k) => k !== 'woman' && k !== 'clerk'),
        p = s.player;
      s.bureau.susp.set(42);
      c.persona!.saw.push({ deed: 'poster', at: { x: p.x, y: p.y, z: p.z, dx: 0, dz: 0, t: 0 } });
      s.bureau.hurry({ job: true });
    },
  },
  {
    id: 'sperre',
    level: 1,
    posters: 5,
    at: { x: -30, z: 47, yaw: 0 },
    seed: 25,
    name: L('Workuta: jemand steht in der Tür', 'Vorkuta: someone in the doorway', 'Воркута: кто-то в дверях'),
    todo: L(
      'Die Miliz ist hinter dir, der Eingang ist verstellt. Leertaste: beiseiteschieben. Oder lauf außen herum.',
      'The militia is behind you and the entrance is blocked. Space: push aside. Or run around.',
      'Милиция сзади, вход загорожен. Пробел — оттолкнуть. Или беги в обход.',
    ),
    setup: (s) => {
      const B = s.bureau,
        col = s.level.b.col,
        // Eine Haustuer mit freiem Vorplatz, von aussen
        w = B.passages.find(
          (q) =>
            s.level.b.doors.some((d) => Math.hypot(d.x - q.x, d.z - q.z) < 0.5) &&
            [1.5, 4, 7, 10, 14, 18].every((k) => {
              const g = col.clear(q.x + q.nx * k, q.z + q.nz * k, 0.3, q.y, 1.6);
              return g.ok && col.ground(q.x + q.nx * k, q.z + q.nz * k, q.y + 0.5).zone === 0;
            }),
        );
      if (!w) return;
      s.player.place(w.x + w.nx * 7, w.y, w.z + w.nz * 7, Math.atan2(w.nx, w.nz));
      s.player.y = col.ground(s.player.x, s.player.z, w.y + 0.5).y;
      const c = folk(s, 'citizen', 5.4);
      B.blockWay(c, w);
      const E = s.enemy,
        x = w.x + w.nx * 20,
        z = w.z + w.nz * 20;
      Object.assign(E, { x, z, y: s.level.b.baseH(x, z), yaw: Math.atan2(-w.nx, -w.nz), state: 'ALERT', t: 0, sighted: true, grace: 0 });
    },
  },
  {
    id: 'erkannt',
    level: 10,
    posters: 5,
    at: { x: -6, z: 14, yaw: 0 },
    seed: 26,
    name: L('Moskau: Da ist er!', 'Moscow: there he is!', 'Москва: вот он!'),
    todo: L(
      'Aus dem Griff dieses Mannes hast du dich vorhin befreit. Er bleibt, wo er ist, aber er ruft. Geh außen herum.',
      'You broke free from this man earlier. He stays where he is, but he shouts. Go around.',
      'От этого человека ты уже вырвался. Он стоит на месте, но кричит. Обойди стороной.',
    ),
    setup: (s) => {
      const a = man(s, 'stand', 13.5);
      a.p.knows = true;
      a.home = { x: a.c.x, y: a.c.y, z: a.c.z };
      a.shout = 4;
      s.bureau.susp.set(72);
      away(s, 5);
    },
  },
  {
    id: 'wolga',
    level: 10,
    posters: 4,
    at: { x: -20, z: -4, yaw: 1.4 },
    seed: 27,
    name: L('Moskau: der schwarze Wolga', 'Moscow: the black Volga', 'Москва: чёрная «Волга»'),
    todo: L(
      'Warte am Straßenrand. Ein Wagen hält, jemand steigt aus.',
      'Wait at the roadside. A car stops, someone gets out.',
      'Подожди у дороги. Остановится машина, кто-то выйдет.',
    ),
    setup: (s) => {
      away(s, 90);
      s.bureau.susp.set(64);
      s.surveil.bring('drop');
    },
  },
  {
    id: 'alibi',
    level: 3,
    posters: 8,
    at: { x: -8, z: 40, yaw: 0.2 },
    seed: 28,
    name: L('Murmansk: Er gehört zu mir', 'Murmansk: he is with me', 'Мурманск: он со мной'),
    todo: L(
      'Mischa steht neben dir. Verstrick dich zweimal in Widersprüche: Einmal je Kapitel hilft er dir heraus.',
      'Misha is right beside you. Contradict yourself twice: once per chapter he talks you out of it.',
      'Миша рядом. Запутайся дважды: раз за главу он тебя выручит.',
    ),
    opts: { misha: { phase: 'follow', first: true, second: true, met: true } },
    setup: (s) => {
      const p = s.player,
        F = s.friend;
      away(s, 120);
      Object.assign(F, { x: p.x + 1.4, z: p.z + 0.5, y: p.y });
      s.bureau.susp.set(66);
      told(s, 'reason', 'shift');
      told(s, 'home', 'here');
      man(s, 'approach', 6);
    },
  },
  {
    id: 'zeitung',
    level: 1,
    posters: 4,
    at: { x: 17.4, z: -3.8, yaw: 2.9 },
    seed: 29,
    name: L('Workuta: hinter der Zeitung', 'Vorkuta: behind the newspaper', 'Воркута: за газетой'),
    todo: L(
      'Zwei Leute sehen zu dir herüber. Bleib stehen und schlag mit E die Zeitung auf, bis sie das Interesse verlieren.',
      'Two people are looking at you. Stand still and open the newspaper with E until they lose interest.',
      'На тебя смотрят двое. Стой и разверни газету клавишей E, пока им не станет скучно.',
    ),
    opts: { papers: ['news'] },
    setup: (s) => {
      away(s, 60);
      s.bureau.susp.set(55);
      folk(s, 'informant', 8, -2);
      folk(s, 'citizen', 9, 2.5);
    },
  },
  {
    id: 'haendler',
    level: 15,
    posters: 0,
    at: { x: 0, z: 26, yaw: 0 },
    seed: 30,
    name: L('Taschkent: ein freundlicher Händler', 'Tashkent: a friendly trader', 'Ташкент: приветливый торговец'),
    todo: L(
      'Der Mann zwischen den Ständen fragt dich etwas. Überleg dir die Antwort gut.',
      'The man between the stalls asks you something. Think before you answer.',
      'Человек между прилавками о чём-то спросит. Подумай, прежде чем ответить.',
    ),
    opts: { mission: { step: 0, v: {} } },
    setup: (s) => {
      away(s, 60);
      const q = s.bureau.prof.posts[0],
        a = s.bureau.recruit({ x: q.x, y: s.level.b.baseH(q.x, q.z), z: q.z }, 'post', { ...q, check: 6, strict: true });
      a.c.yaw = 0;
      s.time = 24;
    },
  },
  {
    id: 'dreier',
    level: 14,
    posters: 0,
    at: { x: 14, z: 24, yaw: 0 },
    seed: 31,
    name: L('Odessa: sie sprechen miteinander', 'Odesa: they talk to each other', 'Одесса: они переговариваются'),
    todo: L(
      'Der Ermittler vor dir meldet dich beiden Beamten per Funk. Verschwinde, bevor sie da sind.',
      'The investigator ahead reports you to both officers by radio. Get away before they arrive.',
      'Следователь впереди передаёт о тебе обоим милиционерам. Уходи, пока они не пришли.',
    ),
    opts: { mission: { step: 1, v: { seen: 3 } } },
    setup: (s) => {
      s.bureau.susp.set(64);
      const a = man(s, 'stand', 15);
      a.home = { x: a.c.x, y: a.c.y, z: a.c.z };
      s.foes.forEach((e) => (e.grace = 3));
    },
  },
  // ------------------------------------------------ 0.14: die Stadt sieht dich
  {
    id: 'ansprache',
    level: 1,
    posters: 0,
    at: { x: -20, z: 8, yaw: -1.4 },
    seed: 41,
    name: L('Workuta: jemand spricht dich an', 'Vorkuta: someone speaks to you', 'Воркута: с тобой заговорили'),
    todo: L(
      'Gleich kommt jemand auf dich zu. Antworte mit 1 bis 4, bevor die Zeit abläuft, und widersprich dir nicht.',
      'Someone will walk up to you shortly. Answer with 1 to 4 before time runs out, and do not contradict yourself.',
      'Сейчас к тебе подойдут. Ответь клавишами 1–4, пока есть время, и не противоречь себе.',
    ),
    setup: (s) => {
      away(s, 90);
      folk(s, 'informant', 13, 1.5);
      s.bureau.hurry({ talk: true });
    },
  },
  {
    id: 'schrank',
    level: 1,
    posters: 5,
    at: { x: 54, z: 38, yaw: 0 },
    seed: 42,
    name: L('Workuta: Schrank, niemand sieht zu', 'Vorkuta: locker, nobody watching', 'Воркута: шкаф, никто не видит'),
    todo: L(
      'Der Beamte hat dich gehört. Geh mit E in den Schrank, bevor er um die Ecke kommt: Er sucht und zieht weiter.',
      'The officer heard you. Get into the locker with E before he comes around the corner: he searches and moves on.',
      'Милиционер услышал тебя. Спрячься в шкаф клавишей E, пока он не вышел из-за угла: он поищет и уйдёт.',
    ),
    setup: (s) => {
      s.civ.list = [];
      closetAt(s, 53, 42, 24, 5);
    },
  },
  {
    id: 'zeuge',
    level: 1,
    posters: 5,
    at: { x: 54, z: 38, yaw: 0 },
    seed: 43,
    name: L('Workuta: Schrank mit Zeuge', 'Vorkuta: locker with a witness', 'Воркута: шкаф и свидетель'),
    todo: L(
      'Jemand sieht, wo du dich versteckst. Kommt der Beamte in Rufweite, zeigt er auf deine Tür. Steig rechtzeitig wieder aus.',
      'Someone sees where you hide. Once the officer is within earshot, he points at your door. Get out in time.',
      'Кто-то видит, где ты прячешься. Когда подойдёт милиционер, он укажет на твою дверь. Вылезай вовремя.',
    ),
    setup: (s) => {
      s.civ.list = [];
      const q = closetAt(s, 53, 42, 24, 7),
        c = folk(s, 'informant', 0),
        l = s.level.b.lockers[q.id];
      Object.assign(c, { ...q.at(5, 1.5), yaw: l.yaw + Math.PI, head: 0, role: 'walker' });
    },
  },
  {
    id: 'fenster',
    level: 1,
    posters: 5,
    at: { x: 61.4, y: 0.4, z: 27.6, yaw: 0 },
    seed: 44,
    name: L('Workuta: das dritte Fenster', 'Vorkuta: the third window', 'Воркута: окно в третий раз'),
    todo: L(
      'Leertaste: durchs Fenster hinaus. Zweimal war es schon offen, nach diesem dritten Mal klemmt es 30 Sekunden.',
      'Space: climb out of the window. It has been used twice; after this third time it jams for 30 seconds.',
      'Пробел: вылезай в окно. Дважды оно уже выручало, после третьего раза его заклинит на 30 секунд.',
    ),
    setup: (s) => {
      const p = s.player,
        V = [...s.level.b.vaults]
          .filter((q) => q.kind === 'window')
          .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
      if (!V) return;
      s.vaults.st[V.id].ages = [6, 3];
      const zone = (q: { x: number; y: number; z: number }): number => s.level.b.col.ground(q.x, q.z, q.y + 0.3).zone,
        I = zone(V.a) ? V.a : V.b,
        O = I === V.a ? V.b : V.a,
        // Einen Schritt weiter im Raum, Blick zum Fenster
        dx = I.x - O.x,
        dz = I.z - O.z,
        l = Math.hypot(dx, dz) || 1;
      p.place(I.x + (dx / l) * 0.1, I.y, I.z + (dz / l) * 0.1, Math.atan2(dx, dz));
      s.clock.left = 0;
      const D = s.level.b.doors.filter((d) => Math.hypot(d.x - p.x, d.z - p.z) < 9)[0],
        k = D ? s.level.nav.nearest(D.x + (D.x - p.x) * 1.6, D.y, D.z + (D.z - p.z) * 1.6, 4) : -1;
      if (k < 0) return;
      const N = s.level.nav;
      Object.assign(s.enemy, { x: N.x[k], y: N.y[k], z: N.z[k], state: 'PATROL', sighted: true, grace: 3 });
      s.enemy.tell('sound', p.x, p.y, p.z);
    },
  },
  {
    id: 'zweitreffer',
    level: 5,
    posters: 9,
    at: { x: 14, z: -68, yaw: Math.PI / 2 },
    seed: 45,
    name: L('Wolgograd: zwei Treffer im Finale', 'Volgograd: two flashes in the finale', 'Волгоград: две вспышки в финале'),
    todo: L(
      'Alle neun hast du. Der erste Blitz (F) bremst ihn nur kurz. Lauf, und blende nach 7,5 Sekunden noch einmal.',
      'You have all nine. The first flash (F) only slows him briefly. Run, and flash again after 7.5 seconds.',
      'Все девять у тебя. Первая вспышка (F) лишь ненадолго замедлит его. Беги и ослепи ещё раз через 7,5 секунды.',
    ),
    setup: (s) => {
      const p = s.player,
        x = p.x - Math.sin(p.yaw) * 14,
        z = p.z - Math.cos(p.yaw) * 14;
      s.clock.left = 0;
      Object.assign(s.enemy, { x, z, y: s.level.b.baseH(x, z), yaw: p.yaw + Math.PI, state: 'ALERT', t: 0, sighted: true, grace: 1.2 });
      // Er hat ihn eben gesehen und laeuft genau dorthin
      Object.assign(s.enemy, { lx: p.x, ly: p.y, lz: p.z, sinceSeen: 0 });
    },
  },
  {
    id: 'umdrehen',
    level: 4,
    posters: 3,
    at: { x: -12, z: -24, yaw: 0 },
    seed: 46,
    name: L('Leningrad: dreh dich um', 'Leningrad: turn around', 'Ленинград: обернись'),
    todo: L(
      'Nimm das Plakat vor dir mit E. Dann dreh dich um. Nicht jedes Mal steht dort etwas, aber hier schon.',
      'Take the poster ahead with E. Then turn around. There is not always something there, but here there is.',
      'Сними плакат перед собой клавишей E. Потом обернись. Не каждый раз там кто-то есть, но здесь есть.',
    ),
    opts: { turns: 'all' },
    setup: (s) => {
      away(s, 90);
      const q = s.spot(s.active[0]),
        k = s.level.nav.nearest(q.x + q.nx * 1.6, q.y - 1.5, q.z + q.nz * 1.6, 1.6),
        N = s.level.nav;
      if (k >= 0) s.player.place(N.x[k], N.y[k], N.z[k], Math.atan2(N.x[k] - q.x, N.z[k] - q.z));
    },
  },
  {
    id: 'mischatod',
    level: 7,
    posters: 8,
    at: { x: -44, z: 28, yaw: Math.PI },
    seed: 47,
    name: L('Nowosibirsk: Mischa in Gefahr', 'Novosibirsk: Misha in danger', 'Новосибирск: Миша в опасности'),
    todo: L(
      'Der Beamte geht auf Mischa los. Blende ihn, mach Lärm oder ruf Mischa mit Q in Deckung. Tust du nichts, verlierst du ihn für dieses Kapitel.',
      'The officer goes for Misha. Flash him, make noise or call Misha into cover with Q. If you do nothing, you lose him for this chapter.',
      'Милиционер идёт на Мишу. Ослепи его, шуми или позови Мишу в укрытие клавишей Q. Не поможешь — потеряешь его до конца главы.',
    ),
    opts: { fate: { force: true }, misha: { phase: 'follow', first: true, second: true, met: true } },
    setup: (s) => {
      const p = s.player,
        N = s.level.nav,
        at = (d: number): { x: number; y: number; z: number } => {
          const k = N.nearest(p.x - Math.sin(p.yaw) * d, p.y, p.z - Math.cos(p.yaw) * d, 3);
          return { x: N.x[k], y: N.y[k], z: N.z[k] };
        };
      s.clock.left = 0;
      Object.assign(s.friend, at(6));
      s.friend.command(2);
      s.friend.doing = 'there';
      Object.assign(s.enemy, {
        ...at(16),
        yaw: p.yaw + Math.PI,
        state: 'PATROL',
        wait: 5,
        sinceSeen: 9,
        aware: 0,
        grace: 2.5,
        sighted: true,
      });
    },
  },
  ...HOME_PROBES,
];
export const probeOpts = (p: Probe): SessionOpts => ({
  seed: p.seed,
  plan: null,
  collected:
    p.level > 10
      ? []
      : p.have
        ? levelIds(p.level).filter((q) => p.have!.includes(Number(q.slice(-2))))
        : levelIds(p.level).slice(0, p.posters),
  ...p.opts,
});
export function beginProbe(p: Probe, s: GameSession): void {
  const c = s.level.b.col,
    y = c.ground(p.at.x, p.at.z, p.at.y ?? s.level.b.baseH(p.at.x, p.at.z) + 0.8, 0.9).y,
    q = c.resolve(p.at.x, p.at.z, 0.35, y);
  s.player.place(q.x, y, q.z, p.at.yaw);
  p.setup?.(s);
}
