import type { Probe } from './probe';
import type { GameSession } from './session';
import { ITEM, type ItemId } from '../story/items';
import { findable } from '../story/collection';
import { away, closetAt, L } from './probe-kit';
import { Buran, Closed, Works } from './rules';
import { STAGES } from './difficulty';
import { live, node, pick, place, type } from './probe-homes';
import type { LineTram } from './tramline';

/**
 * Die Testszenen aus Abschnitt 22 des Auftrags 0.17. Sie benutzen dieselben Systeme wie das Spiel; der Spielstand bleibt
 * unberuehrt (probe.ts, app.ts).
 */
const T = (no17: number, id: string, o: Omit<Probe, 'no17' | 'id' | 'at' | 'seed'> & { at?: Probe['at']; seed?: number }): Probe => {
  const n = String(no17).padStart(2, '0');
  return {
    at: { x: 0, z: 0, yaw: 0 },
    seed: 170 + no17,
    ...o,
    no17,
    id: 'n' + n + id,
    name: { de: `0.17 · ${n} ${o.name.de}`, en: `0.17 · ${n} ${o.name.en}`, ru: `0.17 · ${n} ${o.name.ru}` },
  };
};
/** Wohnung mit Telefon, in der heute jemand lebt */
const flat = (s: GameSession, kind: Parameters<typeof live>[2]): ReturnType<typeof live> => {
  const h = pick(s, (q) => q.lit && s.homes.calls.of(q) >= 0);
  s.homes.locked.delete(h.id);
  s.enemy.grace = 60;
  const T = live(s, h, kind),
    at = h.seats.find((q) => q.sit && q.room === 'living') ?? h.in;
  // In Sichtweite des Sessels, aber nicht auf dem Schoss
  const N = s.level.nav;
  let b = -1,
    bd = 9;
  for (let i = 0; i < N.size; i++) {
    const d = Math.hypot(N.x[i] - at.x, N.z[i] - at.z);
    if (N.zone[i] === h.zone && d > 1.9 && d < bd && s.level.b.col.los(N.x[i], h.y + 1.6, N.z[i], at.x, h.y + 1.25, at.z)) [b, bd] = [i, d];
  }
  place(s, b < 0 ? node(s, h, at.x, at.z, 2.2) : { x: N.x[b], y: N.y[b], z: N.z[b] }, at);
  return T;
};
export const PROBES17: Probe[] = [
  T(1, 'kran', {
    level: 14,
    posters: 0,
    at: { x: 2, z: -12, yaw: 0.4 },
    seed: 137,
    name: L('Odessa: Zielgebiet am Kran', 'Odesa: target area by the crane', 'Одесса: цель у крана'),
    todo: L(
      'Beide Streifen sind in der Nähe des Krans. Warte in Deckung: Keine bleibt länger als ein paar Sekunden stehen, dann ist der Weg frei.',
      'Both patrols are near the crane. Wait in cover: neither stays for more than a few seconds, then the way is clear.',
      'Оба патруля у крана. Жди в укрытии: никто не стоит дольше нескольких секунд, потом путь свободен.',
    ),
    opts: { mission: { step: 2, v: { seen: 3 } } },
    setup: (s) => {
      const t = s.rounds.targets()[0];
      s.clock.left = 0;
      s.foes.forEach((e, i) => {
        const N = s.level.nav,
          k = t ? N.nearest(t.x + (i ? 5 : -5), t.y, t.z + 4, 6) : -1;
        if (k >= 0) Object.assign(e, { x: N.x[k], y: N.y[k], z: N.z[k], state: 'PATROL', grace: 1, path: [], wait: 0 });
      });
    },
  }),
  T(2, 'wolga', {
    level: 10,
    posters: 4,
    at: { x: -20, z: -4, yaw: 1.4 },
    name: L('Moskau: Der Wolga sieht dich', 'Moscow: the Volga sees you', 'Москва: «Волга» тебя видит'),
    todo: L(
      'Der Wagen hält und beobachtet. Renne vor ihm: Zweimal Licht, dann weiß die Streife, wo du warst. Schräg hinter dem Wagen sieht dich niemand.',
      'The car stops and watches. Run in front of it: two flashes, and the patrol knows where you were. Behind the car nobody sees you.',
      'Машина стоит и наблюдает. Пробеги перед ней: две вспышки фар, и патруль знает, где ты был. Позади машины тебя не видно.',
    ),
    setup: (s) => {
      away(s, 8);
      s.bureau.susp.set(45);
      for (let i = 0; i < 20 && !s.surveil.bring('watch'); i++);
    },
  }),
  T(3, 'rentner', {
    level: 1,
    posters: 3,
    name: L('Der misstrauische Rentner', 'The suspicious pensioner', 'Подозрительный пенсионер'),
    todo: L(
      'Er fragt mehrmals nach. Deine Antworten entscheiden, ob er dich gehen lässt, beobachtet oder zum Telefon geht.',
      'He keeps asking. Your answers decide whether he lets you go, watches you or walks to the telephone.',
      'Он переспрашивает. От ответов зависит, отпустит он тебя, будет следить или пойдёт к телефону.',
    ),
    setup: (s) => void flat(s, 'pensioner'),
  }),
  T(4, 'anruf', {
    level: 1,
    posters: 4,
    seed: 2,
    name: L('Einen Anruf verhindern', 'Stop a telephone call', 'Сорвать звонок'),
    todo: L(
      'Gleich geht jemand zum Telefon. Sei schneller: E halten, bis es zerstört ist. Es ist laut.',
      'Someone is about to walk to the telephone. Be quicker: hold E until it is destroyed. It is loud.',
      'Сейчас кто-то пойдёт к телефону. Опереди его: держи E, пока не разобьёшь. Это громко.',
    ),
    setup: (s) => {
      const q = flat(s, 'nervous');
      if (!q) return;
      q.asked = true;
      q.trust = -5;
      const k = s.homes.calls.front(s.homes.calls.of(q.home), 1.3),
        at = s.homes.calls.phones[s.homes.calls.of(q.home)];
      place(s, node(s, q.home, k.x, k.z, 0), at);
      s.later(2.5, () => s.homes.alarm(q));
    },
  }),
  T(5, 'sammler', {
    level: 1,
    posters: 2,
    name: L('Ein seltenes Sammlerstück', 'A rare collectible', 'Редкая вещь'),
    todo: L(
      'In den Möbeln vor dir liegt ein seltenes Stück. Im echten Spiel landet es dauerhaft in der Sammlung, hier nur zum Ansehen.',
      'There is a rare piece in the furniture ahead. In the real game it stays in your collection, here it is only for show.',
      'В мебели перед тобой лежит редкая вещь. В настоящей игре она останется в коллекции, здесь только посмотреть.',
    ),
    setup: (s) => {
      const h = pick(s, type('babuschka'));
      live(s, h, null);
      s.homes.locked.delete(h.id);
      s.enemy.grace = 90;
      const i = h.searches.find((q) => s.homes.defs[q].kind !== 'secret') ?? h.searches[0],
        d = s.homes.defs[i],
        P = findable(1)[0];
      if (P) s.homes.loot[i] = [{ id: 'piece', doc: P.id }];
      place(s, node(s, h, d.x + Math.sin(d.yaw) * (d.front + 0.7), d.z + Math.cos(d.yaw) * (d.front + 0.7)), d);
    },
  }),
  T(6, 'tasche', {
    level: 1,
    posters: 3,
    at: { x: -30, z: 34, yaw: 0.4 },
    name: L('Die Umhängetasche', 'The satchel', 'Сумка'),
    todo: L(
      'Von allem etwas ist dabei. Öffne die Tasche mit I, lege Gegenstände auf 1 bis 3, benutze und wirf sie.',
      'You carry some of everything. Open the satchel with I, put items on 1 to 3, use and throw them.',
      'В сумке всего понемногу. Открой её клавишей I, разложи вещи на 1–3, используй и бросай.',
    ),
    setup: (s) => {
      away(s, 90);
      // Zwoelf Arten, acht Faecher: die auffaelligsten zuerst
      const K = Object.keys(ITEM) as ItemId[];
      for (const id of [...K].sort((a, b) => +(ITEM[b].rarity !== 'common') - +(ITEM[a].rarity !== 'common'))) s.sack.add(id, 1, true);
    },
  }),
  T(7, 'ausbruch', {
    level: 1,
    posters: 5,
    name: L('Aus dem Schrank stürmen', 'Burst out of the closet', 'Вырваться из шкафа'),
    todo: L(
      'Steig in den Schrank. Er kommt und bleibt davor stehen. Wenn der Hinweis rot wird: Umschalt + E. Zu früh hilft nicht und ist laut.',
      'Get into the closet. He comes and stops in front of it. When the hint turns red: Shift + E. Too early does not help and is loud.',
      'Залезай в шкаф. Он подойдёт и встанет перед дверцей. Когда подсказка станет красной: Shift + E. Раньше времени — только шум.',
    ),
    setup: (s) => {
      const b = s.level.b,
        l = b.lockers[0],
        q = closetAt(s, l.x, l.z, 9, 4);
      s.stage = 5;
      s.enemy.setStage(5, STAGES[5]);
      // Sobald die Tuer zu ist, weiss er, wo er suchen muss
      let t = 0;
      const wait = (): void => {
        if (s.lockerPhase === 'in') s.enemy.tip(q.id);
        else if (t++ < 60) s.later(0.5, wait);
      };
      s.later(1, wait);
    },
  }),
  T(8, 'hindernis', {
    level: 10,
    posters: 5,
    name: L('Ein Hindernis umwerfen', 'Knock over an obstacle', 'Опрокинуть преграду'),
    todo: L(
      'Er ist dicht hinter dir. Lauf zum Büfett an der Wand und wirf es mit E um. Er muss es wegwuchten oder außen herum.',
      'He is right behind you. Run to the sideboard by the wall and knock it over with E. He has to heave it away or go around.',
      'Он прямо за тобой. Беги к буфету у стены и опрокинь его клавишей E. Ему придётся убирать его или идти в обход.',
    ),
    setup: (s) => {
      const i = s.level.b.topples.findIndex((q) => q.kind === 'buffet'),
        q = s.level.b.topples[Math.max(0, i)],
        N = s.level.nav,
        at = (side: number): number =>
          N.nearest(q.x + Math.cos(q.yaw) * side + Math.sin(q.yaw) * 1.3, q.y, q.z - Math.sin(q.yaw) * side + Math.cos(q.yaw) * 1.3, 1.5),
        // Von der Seite her, auf der mehr Platz ist
        e = [-1, 1].find((k) => at(k * 9) >= 0 && at(k * 4.5) >= 0 && N.zone[at(k * 9)] === q.zone) ?? 1,
        p = at(e * 4.5),
        f = at(e * 9);
      s.clock.left = 0;
      if (p < 0 || f < 0) return;
      s.player.place(N.x[p], N.y[p], N.z[p], Math.atan2(-(q.x - N.x[p]), -(q.z - N.z[p])));
      s.player.zone = N.zone[p];
      s.stage = 6;
      s.enemy.setStage(6, STAGES[6]);
      Object.assign(s.enemy, {
        x: N.x[f],
        y: N.y[f],
        z: N.z[f],
        state: 'CHASE',
        sighted: true,
        grace: 1.5,
        lx: s.player.x,
        ly: s.player.y,
        lz: s.player.z,
        sinceSeen: 0,
        path: [],
      });
    },
  }),
  T(9, 'prag', {
    level: 16,
    posters: 0,
    at: { x: 4, z: 13.4, yaw: 0.2 },
    seed: 107,
    name: L('Prag: die Straßenbahn als Deckung', 'Prague: the tram as cover', 'Прага: трамвай как прикрытие'),
    todo: L(
      'Die Streife steht auf der anderen Straßenseite. Warte auf die Bahn, geh auf ihrer Rückseite mit und reich das Päckchen hinein, wenn sie hält.',
      'The patrol stands across the street. Wait for the tram, walk along on its far side and pass the parcel in when it stops.',
      'Патруль на другой стороне. Дождись трамвая, иди за ним и передай свёрток, когда он остановится.',
    ),
    opts: { mission: { step: 5, v: {} } },
    setup: (s) => {
      away(s, 9);
      const N = s.level.nav,
        k = N.nearest(0, 0.1, 3, 3);
      if (k >= 0) Object.assign(s.enemy, { x: N.x[k], y: N.y[k], z: N.z[k], state: 'PATROL', grace: 14, path: [], wait: 16 });
      // Der Wagen steht schon an der Haltestelle West und faehrt gleich los
      const g = s.goal as { tram?: LineTram } | null;
      if (g?.tram) Object.assign(g.tram, { state: 'stand', at: 0, dir: 1, x: g.tram.q.stops[0], t: g.tram.q.dwell - 3 });
    },
  }),
  T(10, 'funk', {
    level: 17,
    posters: 0,
    at: { x: 42.5, z: -19.6, yaw: 0 },
    seed: 108,
    name: L('Ordschonikidse: gepeilt werden', 'Ordzhonikidze: being located', 'Орджоникидзе: тебя пеленгуют'),
    todo: L(
      'Hör an den drei Empfängern mit. Ist der Balken rot und voll, geht der Ermittler voraus zu deinem nächsten Ziel. Warte oder nimm einen Umweg.',
      'Listen in on the three receivers. Once the bar is red and full the investigator goes ahead to your next stop. Wait or take a detour.',
      'Слушай на трёх приёмниках. Когда шкала красная и полная, следователь идёт к твоей следующей цели. Пережди или обойди.',
    ),
    opts: { mission: { step: 1, v: {} } },
    setup: (s) => away(s, 6),
  }),
  T(11, 'werk', {
    level: 18,
    posters: 0,
    at: { x: 12.8, z: -12, yaw: 1.57 },
    seed: 109,
    name: L('Grosny: Dampf umstellen', 'Grozny: switching the steam', 'Грозный: переключить пар'),
    todo: L(
      'Der Tunnel und die Zaunlücke zu Block drei: Einer der Wege steht unter Dampf. Stell am Ventilstand in der Halle um und geh, wenn der Kompressor dröhnt.',
      'The tunnel and the fence gap to unit three: one of the two is full of steam. Switch over at the valve stand in the hall and go while the compressor roars.',
      'Тоннель и пролом к третьему блоку: один из путей под паром. Переключи вентиль в цехе и иди, пока гудит компрессор.',
    ),
    opts: { mission: { step: 5, v: { st: 2 } } },
    setup: (s) => away(s, 8),
  }),
  T(12, 'ankunft', {
    level: 14,
    posters: 0,
    at: { x: -40, z: 38, yaw: -Math.PI / 2 },
    seed: 110,
    film: true,
    name: L('Odessa: Kartenzoom und Ankunft', 'Odesa: map zoom and arrival', 'Одесса: приближение карты и прибытие'),
    todo: L(
      'Lass die Zielerfassung laufen und sieh dir die Kamerafahrt an. Leertaste, Klick oder Tippen führt zum Startplatz. Jeder weitere Druck kürzt ab.',
      'Let the targeting run and watch the camera flight. Space, click or tap takes you to the start. Every further press cuts it short.',
      'Дай наведению отработать и посмотри пролёт камеры. Пробел, щелчок или касание ведут к месту старта. Каждое следующее нажатие ускоряет.',
    ),
    setup: (s) => away(s, 10),
  }),
  T(13, 'abfahrt', {
    level: 7,
    posters: 9,
    at: { x: 0, z: 0, yaw: 0 },
    seed: 111,
    name: L('Nowosibirsk: das ganze Missionsende', 'Novosibirsk: the whole mission ending', 'Новосибирск: весь финал задания'),
    todo: L(
      'Geh die letzten Schritte zum Ausgang. Der Bus macht auf, Mischa steigt mit ein, die Miliz kommt zu spät. Danach folgen Karte, Stempel und Akte.',
      'Walk the last steps to the exit. The bus opens up, Misha gets in with you, the militia arrives too late. Then come the map, the stamp and the file.',
      'Сделай последние шаги к выходу. Автобус откроет двери, Миша сядет с тобой, милиция опоздает. Потом карта, печать и дело.',
    ),
    setup: (s) => {
      const e = s.level.b.exit,
        N = s.level.nav,
        w = N.path(s.level.b.spawn.x, s.level.b.spawn.y, s.level.b.spawn.z, e.x, e.y, e.z, 200000) ?? [];
      // Zehn Meter vor dem Ausgang, den Blick dorthin; der Beamte ist ihm gerade noch auf den Fersen
      let d = 0,
        k = w.length - 1;
      while (k > 0 && d < 10) d += Math.hypot(w[k].x - w[k - 1].x, w[k].z - w[--k].z);
      const p = w[k] ?? s.level.b.spawn;
      place(s, p, e);
      s.friend.order = 1;
      Object.assign(s.friend, { x: p.x + 0.8, y: p.y, z: p.z, phase: 'follow' });
      for (const E of s.foes) {
        E.grace = 30;
        E.sinceSeen = 0;
      }
    },
  }),
  T(14, 'werkstore', {
    level: 6,
    posters: 3,
    at: { x: -18, z: 24, yaw: -2.6 },
    seed: 112,
    name: L('Jekaterinburg: Schichtwechsel', 'Yekaterinburg: shift change', 'Екатеринбург: пересменка'),
    todo: L(
      'Gleich ertönt die Werkssirene, und die Arbeiter kommen durch das Tor. Geh mit dem Strom hinein, lauf durch den Kabelgang und verlass das Werk an einer anderen Stelle als dort, wo die Miliz dich sucht.',
      'The works siren is about to sound and the workers come through the gate. Go in with the crowd, run through the cable tunnel and leave the works somewhere other than where the militia is looking.',
      'Сейчас загудит завод, и рабочие пойдут через ворота. Войди вместе с ними, пробеги кабельным ходом и выйди не там, где тебя ищет милиция.',
    ),
    setup: (s) => {
      if (s.rule instanceof Works) s.rule.soon(6);
      const E = s.enemy;
      Object.assign(E, { x: -46, z: 8 });
      E.grace = 8;
    },
  }),
  T(15, 'sturm', {
    level: 19,
    posters: 4,
    at: { x: -14, z: 12, yaw: 0 },
    seed: 113,
    name: L('Omsk: im Schneesturm verschwinden', 'Omsk: vanish in the blizzard', 'Омск: исчезнуть в буране'),
    todo: L(
      'Die Miliz kommt von hinten, der Sturm in wenigen Sekunden von vorn. Lauf quer über die offene Straße: Im Sturm verliert sie dich, und deine Spur verweht.',
      'The militia comes from behind, the storm from ahead within seconds. Run across the open street: in the storm they lose you and your tracks blow away.',
      'Милиция сзади, буран через несколько секунд спереди. Беги через открытую улицу: в буране тебя потеряют, а следы заметёт.',
    ),
    setup: (s) => {
      if (s.rule instanceof Buran) s.rule.force('storm', 7);
      const E = s.enemy,
        N = s.level.nav,
        k = N.nearest(-14, s.player.y, 34, 4);
      Object.assign(E, { x: N.x[k], y: N.y[k], z: N.z[k] });
      E.grace = 2;
    },
  }),
  T(16, 'posten', {
    level: 20,
    posters: 5,
    at: { x: 8, z: 4, yaw: 1.2 },
    seed: 114,
    name: L('Kasan: die Kontrollstelle zieht um', 'Kazan: the checkpoint moves', 'Казань: пост переезжает'),
    todo: L(
      'Öffne die Karte: zwei besetzte Stellen, eine angekündigte. Hör auf den Funk. Sobald die Schranke versetzt ist, ist der alte Weg frei und der neue zu.',
      'Open the map: two manned posts, one announced. Listen to the radio. Once the barrier has moved, the old way is open and the new one shut.',
      'Открой карту: два поста заняты, один объявлен. Слушай рацию. Когда шлагбаум переставят, старый путь свободен, а новый закрыт.',
    ),
    setup: (s) => {
      if (s.rule instanceof Closed) s.rule.soon(5);
      away(s, 10);
    },
  }),
  T(17, 'zone', {
    level: 21,
    posters: 0,
    at: { x: 24, z: 50, yaw: 1.5 },
    seed: 115,
    name: L('Prypjat: das Messgerät lesen', 'Pripyat: reading the counter', 'Припять: читать прибор'),
    todo: L(
      'Vor dir liegt ein Fleck der Stufe drei bis vier. Das Ticken wird dichter, der Zeiger steigt, das Bild wird körnig. Geh außen herum: Dort bleibt der Zeiger im hellen Feld.',
      'A patch of level three to four lies ahead. The ticking thickens, the needle climbs, the picture turns grainy. Go around it: there the needle stays in the pale field.',
      'Впереди пятно третьей–четвёртой ступени. Треск чаще, стрелка ползёт, картинка зернистая. Обойди: там стрелка останется в светлой части.',
    ),
    opts: { mission: { step: 2, v: {} } },
    setup: (s) => away(s, 25),
  }),
  T(18, 'aufzeichnung', {
    level: 21,
    posters: 0,
    at: { x: -4, z: 34, yaw: 0.2 },
    seed: 116,
    name: L('Prypjat: zwei Wege hinaus', 'Pripyat: two ways out', 'Припять: два пути наружу'),
    todo: L(
      'Alle Aufzeichnungen sind geborgen, Mischa steht an der Einfahrt. Ruf beim Dispatcher im Westen den letzten Bus oder stell am Bahnhof Janow im Osten die Weiche. Das Schlussbild gehört nur dieser Stadt.',
      'All recordings are recovered, Misha stands at the entrance. Call the last bus at the dispatcher in the west or set the points at Yanov station in the east. The closing shot belongs to this city alone.',
      'Все записи найдены, Миша ждёт у въезда. Вызови последний автобус у диспетчера на западе или переведи стрелку на станции Янов на востоке. Финальный кадр есть только в этом городе.',
    ),
    opts: { mission: { step: 9, v: { power: 1 } } },
    setup: (s) => away(s, 12),
  }),
];
