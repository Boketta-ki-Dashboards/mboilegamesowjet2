import type { Probe } from './probe';
import type { GameSession } from './session';
import { ITEM, type ItemId } from '../story/items';
import { findable } from '../story/collection';
import { away, L } from './probe-kit';
import { live, node, pick, place, type } from './probe-homes';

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
];
