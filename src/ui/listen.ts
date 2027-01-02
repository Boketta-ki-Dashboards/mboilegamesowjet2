import { LINES, line, type Line } from '../story/lines';
import type { AudioEngine } from '../audio/audio';
import { lang, t } from '../i18n/strings';
import { h } from './dom';

/**
 * Hoerraum im Spieltest-Bereich: jede Aufnahme einzeln, trocken oder so, wie sie im Spiel klingt. Fehlt eine Aufnahme,
 * steht dort „nur Untertitel“; nichts wird ersetzt oder vorgetaeuscht.
 */
type Kind =
  | 'proben'
  | 'mischa'
  | 'pendler'
  | 'frau'
  | 'zeuge'
  | 'miliz'
  | 'kgb'
  | 'informant'
  | 'informantin'
  | 'funk'
  | 'ruf'
  | 'lautsprecher'
  | 'fluestern';
interface Item {
  id: string;
  ru: string;
  tr: string;
  /** Rolle, nur bei gesprochenen Zeilen */ who?: string;
  /** Aufnahme vorhanden */ has: boolean;
  play(o: Mix): void;
}
interface Mix {
  dry: boolean;
  dist: number;
  wall: boolean;
  locker: boolean;
  side: number;
}
/** Je Rolle eine Zeile, dieselben acht wie in tools/voice/regie.json */
export const SAMPLES = ['MISCHA_01', 'PENDLER_01', 'FRAU_01', 'ZEUGE_01', 'MILIZ_01', 'KGB_02', 'INF_01', 'INW_01'];
const ROLES: Kind[] = [
    'proben',
    'mischa',
    'pendler',
    'frau',
    'zeuge',
    'miliz',
    'kgb',
    'informant',
    'informantin',
    'funk',
    'ruf',
    'lautsprecher',
    'fluestern',
  ],
  RADIO = ['on_zdes', 'podezd', 'vizhu', 'ne_upusti', 'dvor'],
  SHOUT = ['stoyat', 'stoy'],
  SPEAKER = [...Array.from({ length: 10 }, (_, i) => `intro${String(i + 1).padStart(2, '0')}`), 'mid6', 'exit', 'finale'],
  WHISPER = ['behind', 'docs', 'home', 'nine', 'see', 'stop'];

export function listenRoom(A: AudioEngine): HTMLElement {
  let role: Kind = 'proben',
    i = 0;
  const mix: Mix = { dry: false, dist: 4, wall: false, locker: false, side: 0.5 },
    // Der Hoerer sitzt im Ursprung und blickt nach -z; `side` legt die Quelle nach rechts, vorn oder hinten
    at = (m: Mix): { x: number; y: number; z: number } => ({
      x: Math.sin(m.side * Math.PI) * m.dist,
      y: 0,
      z: -Math.cos(m.side * Math.PI) * m.dist,
    }),
    muffle = (m: Mix): number => Math.min(1, (m.wall ? 0.55 : 0) + (m.locker ? 0.35 : 0)),
    speech = (l: Line): Item => ({
      id: l.id,
      ru: l.ru,
      tr: lang() === 'ru' ? '' : l[lang() as 'de' | 'en'],
      who: t('listen.' + l.voice),
      has: A.hasLine(l.id),
      play: (m) =>
        void A.speech(
          l.id,
          m.dry
            ? { dry: true, gain: 1 }
            : { at: at(m), muffle: muffle(m), bus: l.voice === 'miliz' ? 'enemy' : 'voice', gain: 1.15, ref: 2.6, roll: 1.3, echo: 0.7 },
        ),
    }),
    sprite = (id: string, text: string, radio: boolean): Item => ({
      id,
      ru: text,
      tr: '',
      has: A.has(id),
      play: (m) =>
        A.play(
          id,
          m.dry ? { dry: true } : { at: at(m), muffle: muffle(m), bus: 'enemy', gain: radio ? 1.15 : 1.5, ref: radio ? 4 : 7, roll: 1.1 },
        ),
    }),
    file = (id: string): Item => ({
      id,
      ru: A.voiceText(id)?.text ?? id,
      tr: '',
      has: !!A.voiceText(id),
      play: (m) => void A.clip(id, m.dry ? { dry: true } : { at: at(m), muffle: muffle(m), gain: 0.9, ref: 5, echo: 1.2 }),
    }),
    items = (): Item[] =>
      role === 'funk'
        ? RADIO.map((q) => sprite(`rad_${q}_0`, t('say.' + q), true))
        : role === 'ruf'
          ? SHOUT.map((q) => sprite(`say_${q}_0`, t('say.' + q), false))
          : role === 'lautsprecher'
            ? SPEAKER.map((q) => file('vo_' + q))
            : role === 'fluestern'
              ? WHISPER.map((q) => file('wh_' + q))
              : role === 'proben'
                ? SAMPLES.map((q) => speech(line(q)))
                : LINES.filter((l) => l.voice === role).map(speech),
    body = h('div', { class: 'listen' });
  const draw = (focus = ''): void => {
    const L = items();
    i = (i + L.length) % L.length;
    const q = L[i],
      b = (id: string, label: string, fn: () => void, cls = 'btn', on?: boolean): HTMLElement =>
        h(
          'button',
          {
            class: cls + (on ? ' on' : ''),
            type: 'button',
            'data-k': id,
            'aria-pressed': on === undefined ? undefined : String(on),
            onclick: fn,
          },
          label,
        ),
      again = (k: string): void => draw(k);
    body.replaceChildren(
      h(
        'div',
        { class: 'tabs' },
        ...ROLES.map((r) =>
          b(
            r,
            `${t('listen.' + r)}`,
            () => {
              role = r;
              i = 0;
              again(r);
            },
            'tab',
            r === role,
          ),
        ),
      ),
      h(
        'div',
        { class: 'card2' + (q.has ? '' : ' none') },
        h('small', {}, `${i + 1} / ${L.length} · ${q.id}${q.who ? ' · ' + q.who : ''}`),
        h('p', { class: 'q', lang: 'ru' }, `«${q.ru}»`),
        q.tr ? h('p', { class: 'tr' }, q.tr) : null,
        h('p', { class: 'state' }, q.has ? t('listen.has') : t('listen.none')),
      ),
      h(
        'div',
        { class: 'row' },
        b('prev', '◀ ' + t('listen.prev'), () => {
          i--;
          again('prev');
        }),
        b(
          'play',
          '▶ ' + t('listen.play'),
          () => {
            A.listener(0, 0, 0, 0, 0, -1);
            if (q.has) q.play(mix);
          },
          'btn main',
        ),
        b('next', t('listen.next') + ' ▶', () => {
          i++;
          again('next');
        }),
      ),
      h(
        'div',
        { class: 'row' },
        b(
          'dry',
          t('listen.dry'),
          () => {
            mix.dry = true;
            again('dry');
          },
          'btn',
          mix.dry,
        ),
        b(
          'mix',
          t('listen.mix'),
          () => {
            mix.dry = false;
            again('mix');
          },
          'btn',
          !mix.dry,
        ),
      ),
      h(
        'div',
        { class: 'row mix' + (mix.dry ? ' off' : '') },
        ...[2, 8, 20].map((d) =>
          b(
            'd' + d,
            `${d} m`,
            () => {
              mix.dist = d;
              again('d' + d);
            },
            'btn',
            mix.dist === d,
          ),
        ),
        ...(
          [
            [0, 'listen.front'],
            [0.5, 'listen.right'],
            [1, 'listen.behind'],
          ] as const
        ).map(([v, k]) =>
          b(
            k,
            t(k),
            () => {
              mix.side = v;
              again(k);
            },
            'btn',
            mix.side === v,
          ),
        ),
        b(
          'wall',
          t('listen.wall'),
          () => {
            mix.wall = !mix.wall;
            again('wall');
          },
          'btn',
          mix.wall,
        ),
        b(
          'locker',
          t('listen.locker'),
          () => {
            mix.locker = !mix.locker;
            again('locker');
          },
          'btn',
          mix.locker,
        ),
      ),
      h('p', { class: 'dim' }, t('listen.note', { n: LINES.filter((l) => A.hasLine(l.id)).length, m: LINES.length })),
    );
    if (focus) body.querySelector<HTMLElement>(`[data-k="${focus}"]`)?.focus();
  };
  draw();
  return body;
}
