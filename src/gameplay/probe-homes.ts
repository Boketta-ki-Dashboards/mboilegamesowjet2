import type { L10n } from '../levels/types';
import type { Home } from '../world/homes';
import type { HomeType } from '../world/home-stories';
import type { Probe } from './probe';
import type { GameSession } from './session';
import type { Tenant } from './homes';
import type { LootId, TenantKind } from '../story/homes';

const L = (de: string, en: string, ru: string): L10n => ({ de, en, ru }),
  AT = { x: 0, z: 0, yaw: 0 };
export const pick = (s: GameSession, ok: (h: Home) => boolean): Home => s.homes.list.find(ok) ?? s.homes.list[0],
  type = (t: HomeType) => (h: Home) => h.type === t;
/** Knoten in der Wohnung, der einem Punkt am naechsten liegt */
export function node(s: GameSession, h: Home, x: number, z: number, min = 0): { x: number; y: number; z: number } {
  const N = s.level.nav;
  let b = -1,
    bd = 1e9;
  for (let i = 0; i < N.size; i++) {
    if (N.zone[i] !== h.zone) continue;
    const d = Math.hypot(N.x[i] - x, N.z[i] - z);
    if (d >= min && d < bd) {
      bd = d;
      b = i;
    }
  }
  return b < 0 ? h.in : { x: N.x[b], y: N.y[b], z: N.z[b] };
}
export const place = (s: GameSession, p: { x: number; y: number; z: number }, to: { x: number; z: number }): void => {
  s.player.place(p.x, p.y, p.z, Math.atan2(-(to.x - p.x), -(to.z - p.z)));
  s.player.zone = s.level.b.col.ground(p.x, p.z, p.y + 0.1).zone;
  s.clock.left = 0;
};
/** Auf dem Podest vor der Wohnungstuer, mit Blick darauf */
export function landing(s: GameSession, h: Home, back = 1.3): { x: number; y: number; z: number } {
  const d = s.level.b.doors[h.door],
    k = h.side === 'r' ? -1 : 1,
    q = s.level.b.col.resolve(d.x + Math.sin(d.yaw) * back * k, d.z + Math.cos(d.yaw) * back * k, 0.3, h.y);
  return { x: q.x, y: h.y, z: q.z };
}
export function live(s: GameSession, h: Home, kind: TenantKind | null): Tenant | null {
  const F = s.homes.folk,
    i = F.findIndex((T) => T.home === h);
  if (i >= 0) F.splice(i, 1);
  if (!kind) return null;
  const T: Tenant = {
    home: h,
    kind,
    mood: 0,
    asked: false,
    aware: 0,
    t: 0,
    thefts: 0,
    trust: 0,
    steps: 0,
    want: null,
    fate: '',
    calling: null,
    cried: 0,
    away: false,
    warned: false,
    next: null,
    said: [],
    quizzed: 0,
    c: null,
  };
  F.push(T);
  return T;
}
const inside = (s: GameSession, h: Home, id: LootId, ...kinds: string[]): void => {
  const i = h.searches.find((q) => kinds.includes(s.homes.defs[q].kind)) ?? h.searches[0];
  s.homes.loot[i] = [{ id }];
};
const free = (s: GameSession, h: Home): void => {
  s.homes.locked.delete(h.id);
};
/** Der Beamte steht auf dem Podest und hat ihn eben hineinlaufen sehen */
function chased(s: GameSession, h: Home, sec: number): void {
  const p = s.player;
  Object.assign(s.enemy, {
    ...landing(s, h, 2.4),
    state: 'CHASE',
    sighted: true,
    grace: sec,
    lx: p.x,
    ly: p.y,
    lz: p.z,
    sinceSeen: 0,
    path: [],
    wait: 0,
  });
}
const calm = (s: GameSession): void => {
  s.enemy.grace = 90;
};

/** Sieben Szenen zu den Wohnungen (0.16); Nummern wie im Auftrag. */
export const HOME_PROBES: readonly Probe[] = [
  {
    id: 'babuschka',
    level: 1,
    posters: 2,
    at: AT,
    seed: 61,
    name: L('Wohnung 1: die Babuschka', 'Flat 1: the babushka', 'Квартира 1: бабушка'),
    todo: L(
      'Öffne die Wohnungstür. Drinnen sitzt jemand im Sessel. Antworte mit 1 bis 4 und überlege, ob du trotzdem in die Schubladen siehst.',
      'Open the flat door. Someone is sitting in the armchair. Answer with 1 to 4, then decide whether to look in the drawers anyway.',
      'Открой дверь квартиры. В кресле кто-то сидит. Ответь клавишами 1–4 и решай, полезешь ли всё-таки в ящики.',
    ),
    setup: (s) => {
      const h = pick(s, type('babuschka'));
      free(s, h);
      live(s, h, 'babuschka');
      inside(s, h, 'food', 'dresser', 'kitchen');
      place(s, landing(s, h), s.level.b.doors[h.door]);
      calm(s);
    },
  },
  {
    id: 'verlassen',
    level: 8,
    posters: 4,
    at: AT,
    seed: 62,
    name: L('Wohnung 2: niemand zu Hause', 'Flat 2: nobody home', 'Квартира 2: никого дома'),
    todo: L(
      'Die Wohnung ist versiegelt gewesen. Geh hinein. Du bist nicht allein, und die Taschenlampe hilft dir nicht.',
      'This flat was sealed. Go in. You are not alone, and the torch will not help you.',
      'Квартира была опечатана. Войди. Ты не один, и фонарь тебе не поможет.',
    ),
    setup: (s) => {
      const h = pick(s, type('empty')),
        R = h.rooms.find((q) => q.k === 'living')!,
        g = node(s, h, R.x, R.z);
      free(s, h);
      s.setDoor(h.door, true, 'player');
      place(s, landing(s, h), s.level.b.doors[h.door]);
      calm(s);
      const p = s.player;
      Object.assign(s.ghost, { ...g, yaw: Math.atan2(p.x - g.x, p.z - g.z), t: -6, state: 'STAND', gaze: 0 });
    },
  },
  {
    id: 'milizwohnung',
    level: 6,
    posters: 3,
    at: AT,
    seed: 63,
    name: L('Wohnung 3: beim Milizionär', 'Flat 3: the militiaman’s', 'Квартира 3: у милиционера'),
    todo: L(
      'Der Bewohner hat Dienst, seine Weste nicht. Sie liegt im Schrank. Lies auch, was an der Wand hängt.',
      'The tenant is on duty, his vest is not. It is in the wardrobe. Read what is pinned to the wall as well.',
      'Хозяин на службе, а жилет — нет. Он в шкафу. Посмотри и на то, что висит на стене.',
    ),
    setup: (s) => {
      const h = pick(s, type('militia'));
      free(s, h);
      live(s, h, null);
      inside(s, h, 'vest', 'wardrobe', 'dresser');
      place(s, landing(s, h), s.level.b.doors[h.door]);
      calm(s);
    },
  },
  {
    id: 'kgbwohnung',
    level: 10,
    posters: 3,
    at: AT,
    seed: 64,
    name: L('Wohnung 4: der Informant', 'Flat 4: the informant', 'Квартира 4: осведомитель'),
    todo: L(
      'Hinter einem Bild ist ein Fach mit einer Akte. Der Bewohner bleibt höflich. Sobald du ihn nicht mehr siehst, telefoniert er.',
      'Behind a picture there is a compartment with a file. The tenant stays polite. As soon as you cannot see him, he makes a call.',
      'За картиной — тайник с папкой. Хозяин вежлив. Как только ты потеряешь его из виду, он позвонит.',
    ),
    setup: (s) => {
      const h = pick(s, type('informant')),
        m = pick(s, (q) => !!q.cache?.main),
        c = h.cache && h.cache.search >= 0 ? h.cache.search : h.searches[0];
      free(s, h);
      live(s, h, 'informant');
      s.homes.loot[c] = m.cache ? [...s.homes.loot[m.cache.search]] : [{ id: 'plan' }];
      if (m.cache && m !== h) s.homes.loot[m.cache.search] = [];
      s.homes.told2.add(c);
      place(s, landing(s, h), s.level.b.doors[h.door]);
      calm(s);
    },
  },
  {
    id: 'wohnjagd',
    level: 9,
    posters: 5,
    at: AT,
    seed: 65,
    name: L('Wohnung 5: er ist im Flur', 'Flat 5: he is in the hallway', 'Квартира 5: он в коридоре'),
    todo: L(
      'Er kommt durch die Wohnungstür. Schließ eine Zimmertür, versteck dich im Kleiderschrank, oder blende ihn und lauf an ihm vorbei.',
      'He is coming through the flat door. Shut a room door, hide in the wardrobe, or flash him and run past.',
      'Он входит в квартиру. Закрой дверь комнаты, спрячься в шкаф или ослепи его и проскочи мимо.',
    ),
    setup: (s) => {
      const h = pick(s, (q) => q.lockers.length > 1 && q.storey === 0),
        l = s.level.b.lockers[h.lockers[0]],
        p = node(s, h, l.x + Math.sin(l.yaw) * 2, l.z + Math.cos(l.yaw) * 2);
      free(s, h);
      live(s, h, null);
      place(s, p, l);
      chased(s, h, 3.2);
    },
  },
  {
    id: 'laubengang',
    level: 2,
    posters: 5,
    at: AT,
    seed: 66,
    name: L('Wohnung 6: über den Laubengang', 'Flat 6: along the gallery', 'Квартира 6: по галерее'),
    todo: L(
      'Der Rückweg ist versperrt. Durch die Balkontür kommst du in die Nachbarwohnung oder über die Stahltreppe in den Hof. Er kennt den Weg auch.',
      'The way back is blocked. The balcony door leads to the neighbouring flat or down the steel stairs into the yard. He knows the way too.',
      'Путь назад закрыт. Через балконную дверь — к соседям или по железной лестнице во двор. Он эту дорогу тоже знает.',
    ),
    setup: (s) => {
      const h = pick(s, (q) => q.outs.some((o) => o.kind === 'balcony')),
        o = h.outs.find((q) => q.kind === 'balcony')!,
        d = s.level.b.doors[o.id];
      free(s, h);
      for (const q of s.homes.list) if (q.lot === h.lot) free(s, q);
      live(s, h, null);
      place(s, node(s, h, d.x, d.z, 2.4), d);
      chased(s, h, 3);
    },
  },
  {
    id: 'geheimfach',
    level: 5,
    posters: 2,
    at: AT,
    seed: 67,
    name: L('Wohnung 7: Schatulle und Regal', 'Flat 7: casket and bookcase', 'Квартира 7: шкатулка и шкаф'),
    todo: L(
      'Die Schatulle will vier Ziffern; der Kalender hilft. Und eines der Bücherregale im Haus ist keines.',
      'The casket wants four digits; the calendar helps. And one of the bookcases in this house is not a bookcase.',
      'Шкатулка просит четыре цифры; поможет календарь. А один из книжных шкафов в доме — вовсе не шкаф.',
    ),
    setup: (s) => {
      const h = pick(s, (q) => !!q.cache?.main),
        q = s.homes.defs[h.cache!.search],
        p = node(s, h, q.x + Math.sin(q.yaw) * 1.6, q.z + Math.cos(q.yaw) * 1.6);
      for (const k of s.homes.list) free(s, k);
      live(s, h, null);
      place(s, p, q);
      calm(s);
    },
  },
];
