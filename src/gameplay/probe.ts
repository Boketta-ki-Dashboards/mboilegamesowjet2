import type { L10n } from '../levels/types';
import { closets, rooms, type Plan } from '../enemies/plan';
import { levelIds } from './progress';
import type { GameSession, SessionOpts } from './session';
import { Crowd } from './rules';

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
      Object.assign(s.enemy, { x: 37, y: s.level.b.baseH(37, 60), z: 60, yaw: Math.PI / 2, state: 'WATCH', t: -30, sighted: true });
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
    opts: { mission: { step: 3, v: { line: 0, top: 0, fooled: 0 } } },
    setup: (s) => away(s, 6),
  },
  {
    id: 'tafel',
    level: 13,
    posters: 0,
    at: { x: -6, y: 0.4, z: 13.4, yaw: Math.PI / 2 },
    seed: 100,
    name: L('Kiew: Tafel gegen Dienstplan', 'Kyiv: board versus duty sheet', 'Киев: табло против графика'),
    todo: L(
      'Vergleich die Tafel vor dir. Danach lügen Tafel und Durchsage: Lies den Dienstplan links im Schalterraum.',
      'Compare the board in front of you. Then board and speaker lie: read the duty sheet in the ticket office on the left.',
      'Сверь табло перед собой. Потом табло и диктор солгут: прочти график в кассе слева.',
    ),
    opts: { mission: { step: 1, v: {} } },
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
    at: { x: 11.6, z: -25.4, yaw: 0 },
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
      'Hör auf zwei Stockschläge. Dann schließt ein Gitter. Such dein Muster über der richtigen Zeile.',
      'Listen for two raps of the stick. Then a shutter closes. Look for your pattern above the right aisle.',
      'Слушай два удара палкой. Потом опустится решётка. Найди свой узор над нужным рядом.',
    ),
    opts: { mission: { step: 1, v: {} } },
    setup: (s) => {
      away(s, 10);
      s.time = 28;
      Object.assign(s.enemy, { x: 12, y: 0, z: 20, yaw: Math.PI, state: 'PATROL', sighted: true });
    },
  },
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
