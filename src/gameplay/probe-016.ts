import type { Civilian } from './civilians';
import type { Probe } from './probe';
import type { GameSession } from './session';
import type { SpiritKind } from './spirits';
import type { Role, Scene16 } from '../story/everyday';
import { closetAt, folk, L, man, away } from './probe-kit';

/**
 * Die dreissig Abnahmeszenen aus Abschnitt 22 des Auftrags 0.16. Jede stellt genau eine Mechanik in wenigen Sekunden her, mit
 * festem Startwert und denselben Systemen wie im Spiel. Der Spielstand bleibt unberuehrt (probe.ts, app.ts).
 */
interface Pt {
  x: number;
  y: number;
  z: number;
}
/** Wegenetzpunkt in Rahmenkoordinaten des Spielers: d voraus, side nach rechts */
const near = (s: GameSession, d: number, side = 0, r = 3): Pt => {
    const p = s.player,
      N = s.level.nav,
      k = N.nearest(p.x - Math.sin(p.yaw) * d + Math.cos(p.yaw) * side, p.y, p.z - Math.cos(p.yaw) * d - Math.sin(p.yaw) * side, r);
    return k < 0 ? { x: p.x, y: p.y, z: p.z } : { x: N.x[k], y: N.y[k], z: N.z[k] };
  },
  /** Irgendein Ort in `lo` bis `hi` Metern, von dem aus der Fussweg nach q hoechstens `max` Meter misst; am liebsten Richtung (dx, dz) */
  around = (s: GameSession, q: Pt, lo: number, hi: number, max: number, dx = 0, dz = 0): Pt | null => {
    const N = s.level.nav,
      C: [number, number][] = [];
    for (let i = 0; i < N.size; i++) {
      const d = Math.hypot(N.x[i] - q.x, N.z[i] - q.z);
      if (d >= lo && d <= hi && !N.zone[i] && N.tight[i] < 1.05 && Math.abs(N.y[i] - q.y) < 3)
        C.push([i, ((N.x[i] - q.x) * dx + (N.z[i] - q.z) * dz) / d]);
    }
    C.sort((a, b) => b[1] - a[1]);
    for (let n = 0; n < C.length; n += Math.max(1, Math.floor(C.length / 60))) {
      const i = C[n][0],
        w = N.path(N.x[i], N.y[i], N.z[i], q.x, q.y, q.z, 30000);
      let l = 0;
      for (let k = 1; w && k < w.length; k++) l += Math.hypot(w[k].x - w[k - 1].x, w[k].z - w[k - 1].z);
      if (w && l < max) return { x: N.x[i], y: N.y[i], z: N.z[i] };
    }
    return null;
  },
  /** Der Beamte steht `d` Meter voraus (negativ: hinter dem Spieler) und jagt ihn */
  hunt = (s: GameSession, d: number, side = 0, grace = 0.6): void => {
    const p = s.player,
      k = Math.abs(d),
      g = near(s, d, side),
      N = s.level.nav,
      w = N.path(g.x, g.y, g.z, p.x, p.y, p.z, 30000) ?? [];
    let l = 0;
    for (let i = 1; i < w.length; i++) l += Math.hypot(w[i].x - w[i - 1].x, w[i].z - w[i - 1].z);
    // Steht dort eine Wand oder fuehrt von dort kein Weg her, beginnt er so nah wie moeglich in derselben Richtung
    const ok = Math.abs(Math.hypot(g.x - p.x, g.z - p.z) - k) < 3 && l > 1 && l < k * 1.8 + 4,
      q = ok ? g : (around(s, p, k - 1, k + 3, k * 1.8 + 4, -Math.sin(p.yaw) * Math.sign(d), -Math.cos(p.yaw) * Math.sign(d)) ?? g);
    s.clock.left = 0;
    Object.assign(s.enemy, {
      ...q,
      yaw: Math.atan2(p.x - q.x, p.z - q.z),
      state: 'CHASE',
      t: 0,
      sighted: true,
      grace,
      sinceSeen: 0,
      lx: p.x,
      ly: p.y,
      lz: p.z,
      path: [],
      wait: 0,
    });
  },
  /** Freie gerade Strecke suchen und den Spieler an ihren Anfang stellen: `ahead` Meter voraus, `back` Meter dahinter */
  straight = (s: GameSession, ahead: number, back: number, seed = 0): boolean => {
    const N = s.level.nav,
      p = s.player,
      c = s.level.b.col;
    for (let n = 0; n < 4000; n++) {
      const i = (n * 7919 + seed * 131 + 17) % N.size;
      if (N.zone[i] || s.level.sealed[i] || N.tight[i] > 1.05) continue;
      for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        const fx = -Math.sin(yaw),
          fz = -Math.cos(yaw);
        let ok = true;
        for (let k = -back; k <= ahead && ok; k += 2) {
          const j = N.nearest(N.x[i] + fx * k, N.y[i], N.z[i] + fz * k, 1);
          if (j < 0 || N.zone[j] || s.level.sealed[j] || Math.abs(N.y[j] - N.y[i]) > 0.5 || N.tight[j] > 1.05) ok = false;
        }
        if (!ok || !c.los(N.x[i], N.y[i] + 1.2, N.z[i], N.x[i] + fx * ahead, N.y[i] + 1.2, N.z[i] + fz * ahead)) continue;
        p.place(N.x[i], N.y[i], N.z[i], yaw);
        p.zone = 0;
        s.clock.left = 0;
        return true;
      }
    }
    return false;
  },
  /** Ein Nebenort von innen: Spieler nahe der Hintertuer, Blick zur Vordertuer */
  inside = (s: GameSession, i: number): { front: Pt; back: Pt } => {
    const P = s.level.b.places[i],
      f = (x: number, z: number): Pt => ({
        x: P.x + x * Math.cos(P.yaw) + z * Math.sin(P.yaw),
        y: P.in.y,
        z: P.z - x * Math.sin(P.yaw) + z * Math.cos(P.yaw),
      });
    return { front: f(-1.2, P.d / 2 - 0.9), back: f(1.2, -P.d / 2 + 0.9) };
  },
  eye = (s: GameSession): never => {
    const p = s.player;
    return { x: p.x, y: p.y, z: p.z, ey: p.eye, yaw: p.yaw, pitch: p.pitch, vx: 0, vz: 0, blind: false } as never;
  },
  /** Erscheinung an Ort und Stelle beginnen lassen; wo sie keinen Platz hat, der Reihe nach die anderen */
  spirit = (s: GameSession, ...K: SpiritKind[]): void => {
    away(s, 90);
    s.dir.open();
    s.later(0.6, () => {
      for (const k of K) if (s.spirits.begin(k, eye(s))) return;
    });
  },
  /** Jemand aus der Besetzung, der etwas fragen will */
  asker = (s: GameSession, d: number, side = 0, line?: string): Civilian => {
    const c = folk(s, 'citizen', d, side);
    if (line) s.later(0.8, () => s.bureau.converse(c, null, line));
    return c;
  },
  drag = (s: GameSession, k: 'trip' | 'grab', d = 9): void => {
    s.civ.list = [];
    straight(s, 26, 24, k === 'trip' ? 3 : 5);
    const c = folk(s, 'citizen', d, 0.4);
    c.persona!.type = 'soldier';
    hunt(s, -20);
    s.later(0.4, () => s.folk.force(c, k));
  };
const T = (no: number, o: Omit<Probe, 'no' | 'id' | 'at' | 'seed'> & { at?: Probe['at']; seed?: number }): Probe => {
  const n = String(no).padStart(2, '0');
  return {
    at: { x: 0, z: 0, yaw: 0 },
    seed: 160 + no,
    ...o,
    no,
    id: 'a' + n,
    name: { de: `${n} ${o.name.de}`, en: `${n} ${o.name.en}`, ru: `${n} ${o.name.ru}` },
  };
};
const FREE: Probe['at'] = { x: -30, z: 34, yaw: 0.4 };
export const PROBES16: Probe[] = [
  T(1, {
    level: 1,
    posters: 5,
    at: FREE,
    name: L('Blendung und weiter', 'Flashed and still coming', 'Ослеплён и бежит дальше'),
    todo: L(
      'Blende ihn mit F und halt den Strahl auf sein Gesicht. Er taumelt kurz und jagt sofort weiter.',
      'Flash him with F and keep the beam on his face. He staggers briefly and hunts on at once.',
      'Ослепи его клавишей F и держи луч на лице. Он пошатнётся и сразу продолжит погоню.',
    ),
    setup: (s) => {
      s.civ.list = [];
      straight(s, 24, 14);
      hunt(s, 8);
      s.light.on = true;
    },
  }),
  T(2, {
    level: 1,
    posters: 6,
    at: FREE,
    name: L(
      'Wut: zwei Sekunden, zehn Prozent schneller',
      'Rage: two seconds, ten per cent faster',
      'Ярость: две секунды, на десять процентов быстрее',
    ),
    todo: L(
      'Er erwacht gerade aus der Blendung, vier Meter vor dir. Dreh um und lauf: Zwei Sekunden lang holt er auf.',
      'He is just recovering from the flash, four metres ahead. Turn and run: for two seconds he gains on you.',
      'Он приходит в себя в четырёх метрах от тебя. Развернись и беги: две секунды он будет догонять.',
    ),
    setup: (s) => {
      s.civ.list = [];
      straight(s, 12, 34);
      hunt(s, 4.6, 0, 0);
      s.later(0.1, () => {
        // Der letzte halbe Augenblick der Blendung
        s.enemy.stun(s.view());
        s.enemy.t = s.enemy.stunTime - 1;
      });
    },
  }),
  T(3, {
    level: 4,
    posters: 5,
    name: L('Geblendet im Gebäude', 'Flashed indoors', 'Ослеплён в здании'),
    todo: L(
      'Er steht in der Tür. Blende ihn und flieh durch die Hintertür oder das Fenster. Drinnen ist er eine Sekunde länger blind.',
      'He is in the doorway. Flash him and leave by the back door or window. Indoors he stays blind a second longer.',
      'Он в дверях. Ослепи его и уходи через заднюю дверь или окно. В доме он слеп на секунду дольше.',
    ),
    setup: (s) => {
      s.civ.list = [];
      const q = inside(s, 0),
        p = s.player;
      p.place(q.back.x, q.back.y, q.back.z, Math.atan2(-(q.front.x - q.back.x), -(q.front.z - q.back.z)));
      p.zone = s.level.b.places[0].zone;
      s.light.on = true;
      hunt(s, Math.hypot(q.front.x - q.back.x, q.front.z - q.back.z), 0, 1.2);
    },
  }),
  T(4, {
    level: 1,
    posters: 5,
    name: L('Die Spur verlieren', 'Losing the trail', 'Сбить со следа'),
    todo: L(
      'Er ist achtzehn Meter hinter dir. Lauf durchs Haus, hinten hinaus und um die Ecke: Dann sucht er, statt dich zu kennen.',
      'He is eighteen metres behind. Run through the house, out the back and round the corner: then he searches instead of knowing.',
      'Он в восемнадцати метрах позади. Пробеги через дом, выйди сзади и сверни за угол: он начнёт искать.',
    ),
    setup: (s) => {
      s.civ.list = [];
      const P = s.level.b.places[0],
        n = [Math.sin(P.yaw), Math.cos(P.yaw)],
        x = P.x + n[0] * (P.d / 2 + 3) - Math.cos(P.yaw) * 1.2,
        z = P.z + n[1] * (P.d / 2 + 3) + Math.sin(P.yaw) * 1.2;
      s.player.place(x, s.level.b.baseH(x, z), z, Math.atan2(n[0], n[1]));
      hunt(s, -17);
    },
  }),
  T(5, {
    level: 6,
    posters: 4,
    name: L('Streife am Ziel', 'A patrol at the target', 'Патруль у цели'),
    todo: L(
      'Vor dir hängt das nächste Plakat. Warte im Schatten: Er kommt auf seiner Runde vorbei, sieht sich um und geht weiter.',
      'The next poster hangs ahead. Wait in the shadow: his round brings him past, he looks around and moves on.',
      'Впереди следующий плакат. Подожди в тени: он пройдёт мимо, осмотрится и уйдёт.',
    ),
    setup: (s) => {
      const N = s.level.nav,
        // Ein haengendes Plakat, zu dem ein kurzer Weg ueber die Strasse fuehrt
        pick = s.active
          .map((i) => s.spot(i))
          .map((q) => {
            const at = (d: number, w: number): Pt | null => {
              const k = N.nearest(q.x + q.nx * d - q.nz * w, q.y - 1.4, q.z + q.nz * d + q.nx * w, 2.5);
              return k < 0 || N.zone[k] ? null : { x: N.x[k], y: N.y[k], z: N.z[k] };
            };
            return { q, me: at(9, 5) ?? at(9, -5), to: at(1.8, 0), at };
          })
          .filter((o) => o.me && o.to)
          .map((o) => ({ ...o, he: around(s, o.to!, 13, 22, 27, -(o.me!.x - o.q.x), -(o.me!.z - o.q.z)) }))
          .find((o) => o.he);
      if (!pick) return;
      const { q, he } = pick,
        me = pick.me!,
        to = pick.to!;
      s.clock.left = 0;
      s.player.place(me.x, me.y, me.z, Math.atan2(-(q.x - me.x), -(q.z - me.z)));
      s.light.on = false;
      Object.assign(s.enemy, { ...he, state: 'PATROL', sighted: true, grace: 9, path: [], wait: 0 });
      s.enemy.go(to.x, to.y, to.z);
    },
  }),
  T(6, {
    level: 1,
    posters: 5,
    name: L('Er kontrolliert einen leeren Schrank', 'He checks an empty closet', 'Он проверяет пустой шкаф'),
    todo: L(
      'Bleib stehen und sieh zu: umsehen, stehen bleiben, greifen, öffnen, zuschlagen, weitergehen.',
      'Stay and watch: he looks round, stops, reaches, opens, slams it shut and moves on.',
      'Стой и смотри: осмотрится, замрёт, возьмётся за ручку, откроет, захлопнет и пойдёт дальше.',
    ),
    setup: (s) => {
      s.civ.list = [];
      const q = closetAt(s, 53, 42, 7, 0),
        me = q.at(8.5, -5);
      s.player.place(me.x, me.y, me.z, 0);
      const l = s.level.b.lockers[q.id];
      s.player.yaw = Math.atan2(-(l.x - me.x), -(l.z - me.z));
      s.enemy.toLocker(q.id);
      s.enemy.grace = 40;
    },
  }),
  T(7, {
    level: 1,
    posters: 5,
    name: L('Er kontrolliert deinen Schrank', 'He checks your closet', 'Он проверяет твой шкаф'),
    todo: L(
      'Du steckst im Schrank. Halt still. Flieh mit E, bevor seine Hand am Griff ist, oder bleib und hoffe.',
      'You are inside. Keep still. Leave with E before his hand is on the handle, or stay and hope.',
      'Ты в шкафу. Замри. Выскочи клавишей E, пока он не взялся за ручку, или оставайся и надейся.',
    ),
    setup: (s) => {
      s.civ.list = [];
      const q = closetAt(s, 53, 42, 13, 0);
      s.enterLocker(s.level.b.lockers[q.id]);
      s.enemy.grace = 0;
      s.later(1.2, () => s.enemy.toLocker(q.id));
    },
  }),
  T(8, {
    level: 1,
    posters: 5,
    name: L('Jemand verrät dein Versteck', 'Someone gives you away', 'Тебя выдают'),
    todo: L(
      'Eine Frau sieht dich vor dem Schrank. Steig ein und horch: Sie sagt es ihm. Oder such dir ein anderes Versteck.',
      'A woman sees you at the closet. Get in and listen: she tells him. Or find another place.',
      'Женщина видит тебя у шкафа. Залезь и слушай: она скажет ему. Или найди другое укрытие.',
    ),
    setup: (s) => {
      s.civ.list = [];
      const q = closetAt(s, 53, 42, 22, 4),
        c = folk(s, 'informant', 0),
        l = s.level.b.lockers[q.id];
      Object.assign(c, { ...q.at(5, 1.5), yaw: l.yaw + Math.PI, head: 0 });
    },
  }),
  T(9, {
    level: 1,
    posters: 6,
    name: L('Im Schrank entdeckt', 'Found in the closet', 'Найден в шкафу'),
    todo: L(
      'Er hat gesehen, wie du eingestiegen bist. Die ganze Entdeckung läuft ab, dann beginnt der Versuch neu.',
      'He saw you get in. The whole discovery plays out, then the attempt restarts.',
      'Он видел, как ты залез. Сцена обнаружения пройдёт целиком, затем попытка начнётся заново.',
    ),
    setup: (s) => {
      s.civ.list = [];
      const q = closetAt(s, 53, 42, 7, 0);
      s.enterLocker(s.level.b.lockers[q.id]);
      s.enemy.grace = 0;
      s.later(0.9, () => s.enemy.toLocker(q.id, true));
    },
  }),
  T(10, {
    level: 12,
    posters: 0,
    at: { x: -34, z: 44, yaw: -0.6 },
    name: L('Tbilissi: jemand kommt auf dich zu', 'Tbilisi: someone comes up to you', 'Тбилиси: к тебе подходят'),
    todo: L(
      'Geh einfach los. In wenigen Sekunden kommt jemand aus der Umgebung auf dich zu und spricht dich an.',
      'Just start walking. Within seconds someone nearby comes over and speaks to you.',
      'Просто иди. Через несколько секунд кто-то подойдёт и заговорит с тобой.',
    ),
    setup: (s) => {
      away(s, 90);
      s.clock.left = 0;
      s.bureau.hurry({ talk: true });
    },
  }),
  T(11, {
    level: 10,
    posters: 3,
    at: { x: -40, z: 40, yaw: 0.8 },
    name: L('Ein Gespräch mit Nachfragen', 'A conversation with follow-ups', 'Разговор с уточнениями'),
    todo: L(
      'Beantworte die Frage. Je nach Antwort folgt eine zweite, manchmal eine dritte. Widersprich dir nicht.',
      'Answer the question. Depending on the answer a second follows, sometimes a third. Do not contradict yourself.',
      'Ответь на вопрос. Затем будет второй, иногда третий. Не противоречь себе.',
    ),
    setup: (s) => {
      away(s, 90);
      s.clock.left = 0;
      s.civ.list = [];
      asker(s, 1.7, 0, 'LEB_01');
    },
  }),
  T(12, {
    level: 10,
    posters: 5,
    at: { x: -40, z: 40, yaw: 0.8 },
    name: L('Falsche Antwort: Er hält dich fest', 'Wrong answer: he holds on to you', 'Неверный ответ: он тебя держит'),
    todo: L(
      'Er glaubt dir kein Wort und greift zu. Drück die Leertaste im Takt, bis du frei bist.',
      'He does not believe a word and grabs you. Press space in rhythm until you are free.',
      'Он не верит ни слову и хватает тебя. Жми пробел в такт, пока не вырвешься.',
    ),
    setup: (s) => {
      away(s, 90);
      s.clock.left = 0;
      s.civ.list = [];
      const c = folk(s, 'informant', 1.5);
      s.bureau.susp.set(66);
      s.later(0.7, () => s.bureau.hold(c));
    },
  }),
  T(13, {
    level: 7,
    posters: 5,
    name: L('Angesprochen mitten in der Verfolgung', 'Spoken to in mid-chase', 'Окликнули во время погони'),
    todo: L(
      'Er ist hinter dir, und jemand ruft dir eine Frage zu. Antworte im Laufen oder renn einfach weiter.',
      'He is behind you and someone calls out a question. Answer on the run or just keep going.',
      'Он позади, а кто-то задаёт вопрос. Ответь на бегу или просто беги.',
    ),
    setup: (s) => {
      s.civ.list = [];
      straight(s, 24, 24, 9);
      const c = folk(s, 'citizen', 7, 0.8);
      hunt(s, -19);
      s.later(0.9, () => s.folk.askHaste(c));
    },
  }),
  T(14, {
    level: 1,
    posters: 5,
    name: L('Einer versperrt die Tür', 'One blocks the door', 'Один загородил дверь'),
    todo: L(
      'Lauf zur Haustür. Dort stellt sich jemand hinein. Schubs ihn mit der Leertaste weg oder nimm einen anderen Weg.',
      'Run for the front door. Someone steps into it. Shove him with space or take another way.',
      'Беги к подъезду. Кто-то встанет в дверях. Оттолкни его пробелом или найди другой путь.',
    ),
    setup: (s) => blocked(s, 1),
  }),
  T(15, {
    level: 1,
    posters: 7,
    name: L('Zwei versperren den Eingang', 'Two block the entrance', 'Двое загородили вход'),
    todo: L(
      'Diesmal sind es zwei. Einer lässt sich wegschubsen, beide zugleich kosten Zeit. Der Beamte kommt von hinten.',
      'This time there are two. One can be shoved aside, both at once cost time. The officer comes from behind.',
      'На этот раз их двое. Одного можно оттолкнуть, двое отнимут время. Милиционер сзади.',
    ),
    setup: (s) => blocked(s, 2),
  }),
  T(16, {
    level: 1,
    posters: 6,
    name: L('Beinstellen: kontern', 'Tripped: counter it', 'Подножка: увернись'),
    todo: L(
      'Renn geradeaus. Wenn er das Bein stellt, drück die Leertaste oder E, solange die Anzeige leuchtet.',
      'Run straight on. When he sticks out his leg, press space or E while the prompt is lit.',
      'Беги прямо. Когда он подставит ногу, нажми пробел или E, пока горит подсказка.',
    ),
    setup: (s) => drag(s, 'trip'),
  }),
  T(17, {
    level: 1,
    posters: 6,
    name: L('Beinstellen: Sturz und Aufstehen', 'Tripped: fall and get up', 'Подножка: падение и подъём'),
    todo: L(
      'Renn geradeaus und drück nichts. Du fällst, siehst den Schnee und kommst wieder hoch, bevor er da ist.',
      'Run straight on and press nothing. You fall, see the snow and get up before he reaches you.',
      'Беги прямо и ничего не нажимай. Ты упадёшь и встанешь прежде, чем он добежит.',
    ),
    setup: (s) => drag(s, 'trip', 8),
  }),
  T(18, {
    level: 3,
    posters: 5,
    at: { x: -8, z: 40, yaw: 0.2 },
    name: L('Losreißen', 'Breaking free', 'Вырваться'),
    todo: L(
      'Er hat dich am Ärmel. Drück die Leertaste zügig im Takt, bis der Balken voll ist, dann lauf.',
      'He has you by the sleeve. Press space in a brisk rhythm until the bar is full, then run.',
      'Он держит тебя за рукав. Жми пробел в быстром ритме, пока полоса не заполнится, и беги.',
    ),
    setup: (s) => {
      away(s, 90);
      s.clock.left = 0;
      s.bureau.susp.set(60);
      const a = man(s, 'reach', 1.5);
      a.t = -1.2;
      a.c.act = 'reach';
      a.c.actT = -0.9;
    },
  }),
  T(19, {
    level: 1,
    posters: 4,
    at: FREE,
    name: L('Geisterangriff mit Folgen', 'A ghost attack with consequences', 'Нападение призрака с последствиями'),
    todo: L(
      'Er kommt gleich. Danach: zwei Sekunden kein Licht, zwei Sekunden kein Sprint, verschwommene Sicht, schwerer Atem.',
      'It comes at once. Then: two seconds without light, two without sprinting, blurred sight, heavy breath.',
      'Он сейчас нападёт. Затем: две секунды без света, две без бега, мутный взгляд, тяжёлое дыхание.',
    ),
    setup: (s) => haunted(s, 1.2),
  }),
  T(20, {
    level: 1,
    posters: 4,
    at: FREE,
    name: L('Lampe nach dem Angriff gesperrt', 'Torch locked after the attack', 'Фонарь не работает после нападения'),
    todo: L(
      'Drück nach dem Schlag sofort F. Zwei Sekunden lang klickt der Schalter nur.',
      'Press F right after the blow. For two seconds the switch only clicks.',
      'Сразу после удара нажми F. Две секунды выключатель только щёлкает.',
    ),
    setup: (s) => {
      s.light.on = true;
      haunted(s, 0.8);
    },
  }),
  T(21, {
    level: 1,
    posters: 4,
    at: FREE,
    name: L('Kein Sprint nach dem Angriff', 'No sprint after the attack', 'После нападения нельзя бежать'),
    todo: L(
      'Halt nach dem Schlag Umschalt und W. Zwei Sekunden lang tragen dich die Beine nur im Gehen.',
      'Hold shift and W after the blow. For two seconds your legs only carry you at a walk.',
      'После удара держи Shift и W. Две секунды ноги несут только шагом.',
    ),
    setup: (s) => {
      straight(s, 22, 6, 2);
      haunted(s, 0.8);
    },
  }),
  T(22, {
    level: 1,
    posters: 5,
    name: L('Im Schrank ist schon jemand', 'Someone is already in the closet', 'В шкафу уже кто-то есть'),
    todo: L(
      'Öffne den Schrank vor dir mit E. Horch vorher: Manchmal kratzt es darin.',
      'Open the closet ahead with E. Listen first: sometimes there is a scratching.',
      'Открой шкаф перед собой клавишей E. Сначала послушай: иногда внутри скребётся.',
    ),
    setup: (s) => {
      s.civ.list = [];
      const q = closetAt(s, 53, 42, 30, 60);
      away(s, 90);
      s.enemy.standDown();
      s.spirits.haunted.clear();
      s.spirits.haunted.set(q.id, true);
      s.dir.open();
      const me = q.at(1.7);
      s.player.place(me.x, me.y, me.z, s.level.b.lockers[q.id].yaw);
    },
  }),
  T(23, {
    level: 4,
    posters: 3,
    at: { x: -12, z: -24, yaw: 0 },
    seed: 46,
    name: L('Nach dem Plakat', 'After the poster', 'После плаката'),
    todo: L(
      'Nimm das Plakat mit E und dreh dich um. Diesmal steht dort jemand.',
      'Take the poster with E and turn round. This time someone is there.',
      'Сними плакат клавишей E и обернись. На этот раз там кто-то стоит.',
    ),
    opts: { turns: 'all' },
    setup: (s) => {
      away(s, 90);
      const q = s.spot(s.active[0]),
        N = s.level.nav,
        k = N.nearest(q.x + q.nx * 1.6, q.y - 1.5, q.z + q.nz * 1.6, 1.6);
      if (k >= 0) s.player.place(N.x[k], N.y[k], N.z[k], Math.atan2(N.x[k] - q.x, N.z[k] - q.z));
    },
  }),
  T(24, {
    level: 14,
    posters: 0,
    at: { x: -34, z: 35, yaw: -1.2 },
    name: L('Odessa: Erscheinung ohne Plakate', 'Odesa: an apparition without posters', 'Одесса: призрак без плакатов'),
    todo: L(
      'Hier gibt es keine Plakate, und trotzdem kommt jemand. Geh los und sieh dich um.',
      'There are no posters here, and yet someone comes. Walk on and look around.',
      'Здесь нет плакатов, но кто-то всё равно приходит. Иди и оглядывайся.',
    ),
    setup: (s) => {
      s.clock.left = 0;
      spirit(s, 'passer', 'pursuer', 'observer', 'double');
    },
  }),
  T(25, {
    level: 7,
    posters: 5,
    name: L('Alle sehen zu', 'Everyone is watching', 'Все смотрят'),
    todo: L(
      'Der Beamte jagt dich, und die Leute bleiben stehen, drehen sich um und sehen zu. Manche zeigen auf dich.',
      'The officer hunts you and people stop, turn and watch. Some point at you.',
      'Милиционер гонится, а люди останавливаются, оборачиваются и смотрят. Кто-то показывает на тебя.',
    ),
    setup: (s) => {
      s.civ.list = [];
      straight(s, 26, 24, 4);
      const K = ['citizen', 'citizen', 'afraid', 'informant', 'helpful', 'citizen'] as const;
      K.forEach((d, i) => folk(s, d, 6 + i * 3.2, i % 2 ? 3 : -3));
      hunt(s, -21);
    },
  }),
  T(26, {
    level: 1,
    posters: 3,
    at: FREE,
    name: L('Hand und Taschenlampe', 'Hand and torch', 'Рука и фонарь'),
    todo: L(
      'Schalte die Lampe ein und aus, blende mit F, lauf, duck dich mit C, nimm etwas mit E und sieh auf deine Hände.',
      'Switch the torch on and off, flash with F, run, crouch with C, pick something up with E and watch your hands.',
      'Включи и выключи фонарь, вспышка F, беги, пригнись C, возьми что-нибудь E и смотри на руки.',
    ),
    setup: (s) => {
      away(s, 120);
      s.clock.left = 0;
      s.light.on = true;
      s.light.energy = 100;
    },
  }),
  T(27, {
    level: 1,
    posters: 3,
    at: FREE,
    name: L('Bewegungen nebeneinander', 'Movements side by side', 'Движения рядом'),
    todo: L(
      'Sechs Leute gehen, tragen, schaufeln, frieren, streiten und winken. Umrunde sie und achte auf die Übergänge.',
      'Six people walk, carry, shovel, shiver, argue and wave. Circle them and watch the transitions.',
      'Шестеро ходят, носят, копают, мёрзнут, спорят и машут. Обойди их и следи за переходами.',
    ),
    setup: (s) => {
      away(s, 180);
      s.civ.list = [];
      straight(s, 18, 4, 1);
      const p = s.player,
        w = (d: number, q: number): [number, number] => [
          p.x - Math.sin(p.yaw) * d + Math.cos(p.yaw) * q,
          p.z - Math.cos(p.yaw) * d - Math.sin(p.yaw) * q,
        ],
        at = p.yaw,
        cast: Role[] = [
          {
            k: 'man',
            p: w(5, -3),
            do: [
              ['go', ...w(12, -3)],
              ['wait', 1.5],
              ['go', ...w(5, -3)],
              ['look', 2],
            ],
          },
          {
            k: 'worker',
            p: w(6, -1.6),
            do: [
              ['lift', 2],
              ['go', ...w(12, -1.6), 'crate'],
              ['lift', 2],
              ['go', ...w(6, -1.6)],
            ],
          },
          {
            k: 'miner',
            p: w(7, 0),
            do: [
              ['shovel', 6, { tool: 'shovel' }],
              ['smoke', 4],
              ['chop', 5, { tool: 'axe' }],
            ],
          },
          {
            k: 'woman',
            p: w(6, 1.6),
            do: [
              ['warm', 5],
              ['drink', 6, { tool: 'cup' }],
              ['wave', 3],
            ],
          },
          {
            k: 'clerk',
            p: w(8, 3),
            do: [
              ['argue', 6, { f: w(8, 4.2) }],
              ['listen', 4, { f: w(8, 4.2) }],
            ],
          },
          {
            k: 'man',
            p: w(8, 4.2),
            do: [
              ['listen', 6, { f: w(8, 3) }],
              ['argue', 4, { f: w(8, 3) }],
            ],
          },
        ],
        q: Scene16 = { id: 'parade', city: 1, at: [0, 0, 0], name: L('Parade', 'Parade', 'Парад'), cast };
      s.everyday.place(q, [], true);
      p.yaw = at;
    },
  }),
  T(28, {
    level: 12,
    posters: 0,
    name: L('Verfolgung über Treppe, Fenster und Mauer', 'A chase over stairs, window and wall', 'Погоня через лестницу, окно и стену'),
    todo: L(
      'Er ist neun Meter hinter dir. Spring mit der Leertaste über die Mauer vor dir, lauf durchs Haus und die Treppe hinauf: Er folgt überall.',
      'He is nine metres behind. Vault the wall ahead with space, run through the house and up the stairs: he follows everywhere.',
      'Он в девяти метрах. Перепрыгни стену пробелом, беги через дом и вверх по лестнице: он везде последует.',
    ),
    opts: { mission: { step: 5, v: { ver: 2, line: 0, read: 1 } } },
    setup: (s) => {
      s.civ.list = [];
      const v = s.level.b.vaults[s.level.b.places[0].vaults.find((i) => s.level.b.vaults[i].kind === 'wall')!],
        dx = v.b.x - v.a.x,
        dz = v.b.z - v.a.z,
        l = Math.hypot(dx, dz),
        k = s.level.nav.nearest(v.a.x - (dx / l) * 2.2, v.a.y, v.a.z - (dz / l) * 2.2, 2),
        N = s.level.nav;
      if (k >= 0) s.player.place(N.x[k], N.y[k], N.z[k], Math.atan2(-dx, -dz));
      hunt(s, -9, 0, 1.4);
    },
  }),
  T(29, {
    level: 10,
    posters: 7,
    at: { x: -40, z: 40, yaw: 0.8 },
    name: L('Alles auf einmal, aber der Reihe nach', 'Everything at once, but in turn', 'Всё сразу, но по очереди'),
    todo: L(
      'Miliz, Informant, Ermittler und Geist sind in der Nähe. Achte darauf: Nie greifen zwei zugleich nach dir.',
      'Militia, informant, investigator and ghost are all near. Notice: no two ever reach for you at the same time.',
      'Милиция, информатор, следователь и призрак рядом. Заметь: двое никогда не нападают одновременно.',
    ),
    setup: (s) => {
      s.clock.left = 0;
      s.bureau.susp.set(62);
      folk(s, 'informant', 8, -3);
      man(s, 'stand', 12, 4);
      const q = near(s, -24, 6, 6);
      Object.assign(s.enemy, { ...q, state: 'PATROL', sighted: true, grace: 5, path: [], wait: 0 });
      s.enemy.tell('sound', s.player.x, s.player.y, s.player.z);
      s.dir.open();
      s.dir.arm(9);
    },
  }),
  T(30, {
    level: 1,
    posters: 6,
    at: FREE,
    name: L('Laden und neu beginnen', 'Load and start over', 'Загрузить и начать заново'),
    todo: L(
      'Sechs Plakate, halbe Batterie, eine durchsuchte Wohnung. Öffne mit Esc das Menü und beginne neu: Alles kehrt genau hierher zurück.',
      'Six posters, half a battery, one flat searched. Open the menu with Esc and restart: everything returns exactly to this point.',
      'Шесть плакатов, половина батареи, обысканная квартира. Открой меню Esc и начни заново: всё вернётся именно сюда.',
    ),
    setup: (s) => {
      away(s, 30);
      s.clock.left = 0;
      s.light.energy = 50;
      const h = s.homes.list[0];
      if (h?.searches.length) s.homes.done.add(h.searches[0]);
    },
  }),
];
/** Haustuer mit freiem Vorplatz; n Bewohner stellen sich hinein, der Beamte kommt von hinten */
function blocked(s: GameSession, n: number): void {
  const B = s.bureau,
    col = s.level.b.col;
  s.civ.list = [];
  const w = B.passages.find(
    (q) =>
      s.level.b.doors.some((d) => Math.hypot(d.x - q.x, d.z - q.z) < 0.5) &&
      [1.5, 4, 7, 10, 14, 18, 22].every((k) => {
        const g = col.clear(q.x + q.nx * k, q.z + q.nz * k, 0.3, q.y, 1.6);
        return g.ok && col.ground(q.x + q.nx * k, q.z + q.nz * k, q.y + 0.5).zone === 0;
      }),
  );
  if (!w) return;
  const y = col.ground(w.x + w.nx * 8, w.z + w.nz * 8, w.y + 0.5).y;
  s.player.place(w.x + w.nx * 8, y, w.z + w.nz * 8, Math.atan2(w.nx, w.nz));
  B.blockWay(folk(s, 'citizen', 6), w);
  if (n > 1) {
    const c = folk(s, 'citizen', 6.4, 0.9);
    Object.assign(c, {
      x: w.x + w.nx * 1.1 - w.nz * 0.75,
      z: w.z + w.nz * 1.1 + w.nx * 0.75,
      yaw: Math.atan2(w.nx, w.nz),
      ctl: true,
      act: 'block',
      actT: 0,
    });
  }
  hunt(s, -14, 0, 0.8);
}
/** Der Geist steht gleich vor einem und greift an */
function haunted(s: GameSession, sec: number): void {
  away(s, 60);
  s.clock.left = 0;
  s.later(sec, () => s.ghost.strike(eye(s), 3.4));
}
