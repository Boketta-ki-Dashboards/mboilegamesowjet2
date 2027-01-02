import { DOCS } from '../story/homes';
import { STORIES } from '../world/home-stories';
import { PROBES } from '../gameplay/probe';
import { ruleGlyph } from './glyph';
import { listenRoom } from './listen';
import { GEAR, gear as gearOf, PAPER_ITEMS, type GearId, type Loadout, type Slot } from '../gameplay/gear';
import { AWARDS, TOUGH, type AwardId } from '../gameplay/awards';
import type { StateTally } from '../gameplay/bureau';
import type { PaperId } from '../story/ask';
import type { RuleId } from '../gameplay/night';
import type { App } from '../app';
import { ALL_MAPS, entry, EXTRA, isExtra, LEVELS, native, numberOf, yearOf } from '../levels';
import { ripe, sealedCard, unseal } from './sealed';
import { ARCHIVED, CAMPAIGN, ID, placeOf, SECRET } from '../levels/order';
import { piece, PIECES } from '../story/collection';
import { owns } from '../gameplay/save';
import { collectionView, drawPiece } from './collection';
import type { L10n } from '../levels/types';
import { czech, line } from '../story/lines';
import { cleanSettings, DEFAULTS, GROUPS, keyConflicts, RANGE, type Action, type GroupName, type Settings } from '../engine/settings';
import { keyLabel } from '../engine/input';
import { POSTERS, posterById } from '../posters/registry';
import { drawPoster } from '../posters/art';
import type { Difficulty } from '../gameplay/difficulty';
import type { Lang } from '../levels/types';
import { h, set, time } from './dom';
import { AtlasScreen } from './atlas';
import { lang, setLang, t } from '../i18n/strings';
import { ASSET_CREDITS, LIB_CREDITS } from './credits';
import { BASE } from '../render/assets';

export const VERSION = __APP_VERSION__;
export const EDITION = { de: 'DIE LETZTE CHANCE', en: 'THE LAST CHANCE', ru: 'ПОСЛЕДНИЙ ШАНС' };
type Btn = HTMLButtonElement;
const btn = (txt: string, f: () => void, cls = 'btn'): Btn => h('button', { class: cls, onclick: f }, txt);
const glyph = (id: RuleId): HTMLElement => {
  const c = document.createElement('canvas');
  c.width = c.height = 144;
  ruleGlyph(c.getContext('2d')!, id, 72, 72, 62, '#e8dfc6', '#d0402f');
  return c;
};
const pic = (n: number): string => `background-image:url(${BASE}ui/ch${String(n).padStart(2, '0')}.webp)`;
/** Gefundene Plakate der heutigen Kampagne samt Kapitel 11; Magadans Blaetter zaehlen nicht mehr mit, bleiben aber im Archiv */
const sheets = (got: readonly string[]): string => {
  const on = POSTERS.filter((q) => placeOf(q.level) > 0 && !isExtra(q.level));
  return `${on.filter((q) => got.includes(q.id)).length}/${on.length}`;
};
/** Alle Menueseiten. Jede liefert ein Element; die Navigation (zurueck, Fokus) steuert die App zentral. */
export class Screens {
  constructor(private a: App) {}
  private file(title: string, body: Node, ...foot: Node[]): HTMLElement {
    return h(
      'div',
      { class: 'scr file' },
      h(
        'div',
        { class: 'in' },
        h(
          'header',
          {},
          h('h2', {}, title),
          h(
            'div',
            { class: 'row' },
            ...foot,
            btn(t('ui.back'), () => this.a.back()),
          ),
        ),
        h('div', { class: 'body' }, body),
      ),
    );
  }
  splash(done: () => void): HTMLElement {
    const e = h(
      'div',
      { class: 'scr splash', onclick: done },
      h(
        'div',
        {},
        h('b', {}, 'BOKETTA'),
        h('b', { style: 'font-size:1.5rem;letter-spacing:.42em;margin-right:-.42em' }, 'INTERNATIONAL'),
        h('i'),
        h('div', { class: 'press' }, t('menu.press')),
      ),
    );
    return e;
  }
  menu(): HTMLElement {
    const a = this.a,
      d = a.save.data,
      cp = d.checkpoint,
      n = cp?.level ?? d.current,
      L = entry(n),
      mi = (x: string, f: () => void, em?: string): Btn => {
        const b = h('button', { class: 'mi', onclick: f }, x);
        if (em) b.append(h('em', {}, em));
        return b;
      };
    const l = h('div', { class: 'list' });
    if (a.save.hasProgress && L)
      l.append(mi(t('menu.continue'), () => a.play(n, !!cp), `${L.city[lang()]}${cp ? ` · ${cp.collected.length}/9` : ''}`));
    l.append(
      mi(t('menu.new'), () => a.show('new')),
      mi(t('menu.chapters'), () => a.show('chapters'), ripe(a) ? t('kz.menu') : ''),
      mi(t('menu.extra'), () => a.show('extra'), `${String(d.extra.completed.length).padStart(2, '0')}/08`),
      mi(
        t('menu.collection'),
        () => a.show('collection'),
        `${PIECES.filter((p) => owns(d, p.id)).length}/${PIECES.length}${d.collection.fresh.length ? ' · ' + t('col.new') : ''}`,
      ),
      mi(t('menu.archive'), () => a.show('archive'), sheets(d.archive)),
      mi(t('menu.settings'), () => a.show('settings')),
      mi(t('menu.controls'), () => a.show('controls')),
      mi(t('menu.credits'), () => a.show('credits')),
    );
    if (document.fullscreenEnabled) l.append(mi(t('menu.fullscreen'), () => a.fullscreen()));
    const lg = h(
      'div',
      { class: 'row', style: 'gap:.3rem' },
      ...(['de', 'en', 'ru'] as Lang[]).map((x) => {
        const b = h(
          'button',
          {
            class: 'tab' + (x === lang() ? ' on' : ''),
            style: 'margin-right:.7rem',
            onclick: () => {
              a.settings.lang = x;
              setLang(x);
              a.save.write();
              a.show('menu', true);
            },
          },
          x.toUpperCase(),
        );
        b.setAttribute('aria-label', { de: 'Deutsch', en: 'English', ru: 'Русский' }[x]);
        return b;
      }),
    );
    return h(
      'div',
      { class: 'scr menu' },
      h(
        'div',
        { class: 'col' },
        h('h1', { class: 'brand' }, 'Vorkuta', h('small', {}, '1976')),
        h('p', { class: 'sub' }, 'THE NINE POSTERS'),
        h('p', { class: 'ru' }, 'ВОРКУТА 1976 — ДЕВЯТЬ ПЛАКАТОВ'),
        d.completed.includes(SECRET)
          ? h('p', { class: 'elfmark', title: t('kz.mark') }, h('i', { lang: 'ru' }, 'XI'), h('span', {}, t('kz.stamp')))
          : '',
        l,
      ),
      h(
        'div',
        { class: 'foot' },
        lg,
        h(
          'div',
          { class: 'r' },
          a.save.persistent ? '' : h('div', { class: 'warn' }, t('s.noStore')),
          a.save.status === 'corrupt' ? h('div', { class: 'warn' }, t('s.corrupt')) : '',
          'BOKETTA INTERNATIONAL',
          h('br'),
          h('span', { class: 'ver' }, `V${VERSION} — ${EDITION[lang()]}`),
        ),
      ),
    );
  }
  warn(next: () => void): HTMLElement {
    return h(
      'div',
      { class: 'scr file' },
      h(
        'div',
        { class: 'in', style: 'justify-content:center' },
        h(
          'div',
          { class: 'narrow' },
          h('h2', { style: 'margin-bottom:1.2rem' }, t('warn.title')),
          h('p', { class: 'txt', style: 'margin-bottom:2rem' }, t('warn.text')),
          h(
            'div',
            { class: 'row' },
            btn(t('warn.ok'), next, 'btn main'),
            btn(t('set.access'), () => {
              this.tab = 'access';
              this.a.show('settings');
            }),
          ),
        ),
      ),
    );
  }
  newGame(): HTMLElement {
    const a = this.a;
    let sel: Difficulty = a.settings.difficulty;
    const box = h('div', { class: 'narrow' });
    const draw = (): void => {
      box.replaceChildren(
        h('p', { class: 'txt', style: 'margin-bottom:.8rem' }, t('new.diff')),
        ...(['easy', 'normal', 'hard'] as Difficulty[]).map((d) =>
          h(
            'button',
            {
              class: 'choice' + (d === sel ? ' sel' : ''),
              onclick: () => {
                sel = d;
                go();
              },
            },
            h('b', {}, t('diff.' + d)),
            h('span', {}, t(`diff.${d}.d`)),
          ),
        ),
        a.save.hasProgress ? h('p', { class: 'txt warn', style: 'margin-top:1rem' }, t('new.warnReset')) : '',
      );
    };
    const start = (): void => {
      a.settings.difficulty = sel;
      a.save.resetCampaign();
      a.save.data.settings = a.settings;
      a.save.write();
      a.play(1);
    };
    const go = (): void => {
      if (a.save.hasProgress) {
        box.replaceChildren(
          h('p', { class: 'txt', style: 'margin-bottom:1.6rem' }, t('new.warnReset')),
          h(
            'div',
            { class: 'row' },
            btn(
              t('ui.cancel'),
              () => {
                draw();
                set(box, box.querySelector('button'));
              },
              'btn main',
            ),
            btn(t('new.confirm'), start),
          ),
        );
        set(box, box.querySelector('button'));
      } else start();
    };
    draw();
    return this.file(t('new.title'), box);
  }
  /** Umschalter ueber der Missionsauswahl; die Wahl bleibt gespeichert */
  private views(now: 'chapters' | 'map'): HTMLElement {
    const a = this.a,
      e = h('div', { class: 'seg views' });
    for (const k of ['chapters', 'map'] as const)
      e.append(
        h(
          'button',
          {
            class: now === k ? 'on' : '',
            onclick: () => {
              if (now === k) return;
              a.settings.missions = k;
              a.save.write();
              a.audio.play('page_0', { gain: 0.5, dry: true });
              a.show('chapters', true);
            },
          },
          t('at.' + k),
        ),
      );
    return e;
  }
  atlas(): HTMLElement {
    return this.released(new AtlasScreen(this.a, this.views('map')).el);
  }
  chapters(): HTMLElement {
    if (this.a.settings.missions === 'map') return this.atlas();
    const a = this.a,
      d = a.save.data,
      g = h('div', { class: 'cards' });
    for (const n of [...CAMPAIGN, SECRET]) {
      const L = entry(n);
      if (!L) continue;
      const open = d.unlocked.includes(n) || a.dev;
      if (n === SECRET && !open) {
        g.append(sealedCard(a));
        continue;
      }
      const done = d.completed.includes(n),
        st = d.stats[n],
        c = d.archive.filter((i) => i.startsWith(L.id)).length;
      const e = h(
        'button',
        {
          class: 'card' + (open ? '' : ' lock') + (n === SECRET ? ' elf' : ''),
          onclick: () => {
            if (open) a.play(n);
            else {
              a.audio.play('ui_err', { dry: true });
              a.toast(t('ch.unlockHint'));
            }
          },
        },
        h('div', { class: 'pic', style: pic(n) }),
        h('b', {}, `${placeOf(n)}. ${L.city[lang()]}`),
        h('i', {}, lang() === 'ru' && n !== ID.sverdlovsk ? L.city.en : `${native(L)}${n === ID.sverdlovsk ? ` · ${yearOf(n)}` : ''}`),
        h('em', {}, L.motto[lang()]),
        h(
          'div',
          { class: 'st' },
          h('span', {}, `${c}/9`),
          h(
            'span',
            { title: st?.badge ? t('done.badge') : undefined },
            open ? (st?.best ? time(st.best) : st?.geared ? `${time(st.geared)} *` : t('ch.open')) : t('ch.locked'),
            st?.badge ? ' ★' : '',
          ),
        ),
        done ? h('div', { class: 'stamp' }, t('ch.done')) : d.news.includes(n) ? h('div', { class: 'stamp neu' }, t('ch.new')) : '',
      );
      g.append(e);
    }
    return this.released(
      this.file(
        t('ch.title'),
        h(
          'div',
          {},
          this.pouch(),
          g,
          h(
            'div',
            { class: 'probes' },
            h('h3', {}, t('probe.title')),
            h('p', {}, t('probe.note')),
            h(
              'div',
              { class: 'listenrow' },
              btn(t('listen.open'), () => a.show('listen')),
              h('span', {}, t('listen.about')),
            ),
            // Zuerst die dreissig Abnahmeszenen der neuen Fassung, darunter die aelteren
            ...([0, 1, 2] as const).flatMap((age) => [
              h('h4', {}, age === 1 ? 'V0.16' : t(age ? 'probe.old' : 'probe.new')),
              h(
                'div',
                { class: 'list' },
                ...PROBES.filter((p) => (p.no17 ? 0 : p.no ? 1 : 2) === age && p.level !== ID.ordzhonikidze).map((p) =>
                  h(
                    'div',
                    {},
                    btn(p.name[lang()], () => a.probe(p.id)),
                    h('span', {}, p.todo[lang()]),
                  ),
                ),
              ),
            ]),
          ),
        ),
        this.views('chapters'),
      ),
    );
  }
  /** Einmalige Freischaltung des geheimen Kapitels ueber der Auswahl */
  private released(e: HTMLElement): HTMLElement {
    if (!ripe(this.a)) return e;
    const u = unseal(this.a, () => set(e, e.querySelector<HTMLElement>('.card.elf, .pin.elf')));
    e.append(u);
    return e;
  }
  /** Zusatzkampagne: fuenf Naechte mit eigenem Fortschritt, Zwischenstand und Andenken. */
  extra(): HTMLElement {
    const a = this.a,
      X = a.save.data.extra,
      l = lang(),
      g = h('div', { class: 'cards five' });
    for (const L of EXTRA) {
      const n = L.num,
        open = a.save.open(n) || a.dev,
        st = X.stats[n],
        cp = X.checkpoint?.level === n;
      g.append(
        h(
          'div',
          { class: 'xcard' },
          h(
            'button',
            {
              class: 'card' + (open ? '' : ' lock') + (n === ID.pripyat ? ' zone' : ''),
              onclick: () => {
                if (open) a.play(n);
                else {
                  a.audio.play('ui_err', { dry: true });
                  a.toast(t('x.locked'));
                }
              },
            },
            h('div', { class: 'pic', style: pic(n) }),
            n === ID.pripyat
              ? h('div', { class: 'sonder', title: t('zn.mark') }, h('span', { lang: 'ru' }, 'СПЕЦДЕЛО'), h('span', {}, '1986'))
              : '',
            h('b', {}, `${numberOf(n).replace(' / ', '/')} ${L.city[l]}`),
            h('i', {}, l === 'ru' ? L.city.en : `${native(L)}${yearOf(n) === 1976 ? '' : ` · ${yearOf(n)}`}`),
            h('em', {}, L.motto[l]),
            h(
              'div',
              { class: 'st' },
              h('span', {}, open ? (st?.best || st?.geared ? time(st.best || st.geared) : t('x.open')) : t('ch.locked')),
            ),
            X.completed.includes(n) ? h('div', { class: 'stamp' }, t('ch.done')) : '',
          ),
          cp ? btn(t('x.resume'), () => a.play(n, true)) : null,
        ),
      );
    }
    const box = h(
      'div',
      { class: 'charms' },
      btn(t('menu.collection'), () => a.show('collection')),
    );
    return this.file(t('x.title'), h('div', {}, h('p', { class: 'txt', style: 'margin-bottom:1rem' }, t('x.about')), g, box));
  }
  private tab: GroupName | 'lang' = 'gameplay';
  settings(): HTMLElement {
    const a = this.a,
      S = a.settings,
      body = h('div'),
      tabs = h('div', { class: 'tabs' }),
      names = [...(Object.keys(GROUPS) as GroupName[]), 'lang'] as (GroupName | 'lang')[];
    const save = (k?: keyof Settings): void => {
      a.applySettings(k);
      a.save.write();
    };
    const seg = (opts: [string, string][], get: () => string, put: (v: string) => void): HTMLElement => {
      const e = h('div', { class: 'seg' });
      const dr = (): void => e.childNodes.forEach((c, i) => (c as HTMLElement).classList.toggle('on', opts[i][0] === get()));
      for (const [v, l] of opts)
        e.append(
          h(
            'button',
            {
              onclick: () => {
                put(v);
                dr();
              },
            },
            l,
          ),
        );
      dr();
      return e;
    };
    const row = (l: string, c: Node, warn = false): HTMLElement =>
      h('div', { class: 'opt' }, h('span', { class: warn ? 'warn' : '' }, l), c);
    const ctl = (k: keyof Settings): HTMLElement => {
      const v = S[k],
        R = RANGE[k];
      const U = S as unknown as Record<string, unknown>;
      if (R) {
        const f = (x: number): string =>
            k === 'fov' ? `${x}°` : k === 'fpsLimit' ? (x ? String(x) : '–') : k === 'deadzone' ? x.toFixed(2) : `${Math.round(x * 100)}%`,
          out = h('output', {}, f(v as number)),
          i = h('input', {
            type: 'range',
            min: String(R[0]),
            max: String(R[1]),
            step: String(R[2]),
            value: String(v),
            'aria-label': t('s.' + k),
            oninput: () => {
              U[k] = Number(i.value);
              out.textContent = f(Number(i.value));
              save(k);
            },
          });
        i.value = String(v);
        return row(t('s.' + k), h('div', { class: 'rng' }, i, out));
      }
      if (typeof v === 'boolean')
        return row(
          t('s.' + k),
          seg(
            [
              ['1', t('ui.on')],
              ['0', t('ui.off')],
            ],
            () => (S[k] ? '1' : '0'),
            (x) => {
              U[k] = x === '1';
              save(k);
            },
          ),
        );
      const E: Partial<Record<keyof Settings, [string, string][]>> = {
        difficulty: [
          ['easy', t('diff.easy')],
          ['normal', t('diff.normal')],
          ['hard', t('diff.hard')],
        ],
        quality: [
          ['auto', 'Auto'],
          ['low', 'Low'],
          ['medium', 'Medium'],
          ['high', 'High'],
          ['ultra', 'Ultra'],
        ],
        missions: [
          ['chapters', t('at.chapters')],
          ['map', t('at.map')],
        ],
        touch: [
          ['auto', 'Auto'],
          ['on', t('ui.on')],
          ['off', t('ui.off')],
        ],
      };
      return row(
        t('s.' + k),
        seg(
          E[k] ?? [],
          () => String(S[k]),
          (x) => {
            U[k] = x;
            save(k);
          },
        ),
      );
    };
    const draw = (): void => {
      tabs.replaceChildren(
        ...names.map((n) =>
          h(
            'button',
            {
              class: 'tab' + (n === this.tab ? ' on' : ''),
              onclick: () => {
                this.tab = n;
                draw();
              },
            },
            t('set.' + n),
          ),
        ),
      );
      body.replaceChildren();
      if (this.tab === 'lang') {
        body.append(
          row(
            t('s.language'),
            seg(
              [
                ['de', 'Deutsch'],
                ['en', 'English'],
                ['ru', 'Русский'],
              ],
              () => S.lang,
              (x) => {
                S.lang = x as Lang;
                setLang(S.lang);
                save('lang');
                a.show('settings', true);
              },
            ),
          ),
          row(
            t('s.data'),
            h(
              'div',
              {},
              btn(t('s.wipe'), () =>
                a.confirm(t('s.wipeAsk'), () => {
                  a.save.resetCampaign();
                  a.save.data.settings = S;
                  a.save.write();
                  a.show('settings', true);
                }),
              ),
            ),
          ),
          // Stand von vor den festen Kennungen, unveraendert aufgehoben
          a.save.backup
            ? row(
                t('s.backup'),
                h(
                  'div',
                  {},
                  btn(t('s.restore'), () =>
                    a.confirm(t('s.restoreAsk'), () => {
                      a.toast(t(a.save.restore() ? 's.restored' : 's.restoreNo'));
                      a.show('settings', true);
                    }),
                  ),
                ),
              )
            : '',
          h('p', { class: 'txt', style: 'margin-top:1.2rem' }, a.save.persistent ? t('s.saved') : t('s.noStore')),
        );
        return;
      }
      const grp = this.tab;
      for (const k of GROUPS[grp]) if (k !== 'keys') body.append(ctl(k));
      if (grp === 'graphics') {
        const gx = (c: string): string =>
          `background-image:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='-100 -110 200 220'><path fill='${c}' d='M-58 100 L-50 -14 Q-40 -44 -14 -48 L-17 -70 Q-34 -96 0 -98 Q34 -96 17 -70 L14 -48 Q40 -44 50 -14 L58 100Z'/></svg>`)}")`;
        const T = h(
          'div',
          { class: 'gammaT' },
          h('div', { style: gx('#0b0b0c') }),
          h('div', { style: gx('#26272a') }),
          h('div', { style: gx('#6a6c70') }),
        );
        const upd = (): void => {
          T.style.filter = `brightness(${Math.pow(S.gamma, 1.8)})`;
        };
        upd();
        body.addEventListener('input', upd);
        body.append(row(t('s.gammaHint'), T));
      }
      if (grp === 'controls') {
        body.append(row(t('s.pad'), h('span', { class: 'k' }, a.input.padName ?? t('s.noPad'))));
        const conf = keyConflicts(S.keys);
        body.append(h('h3', { style: 'margin:1rem .6rem .3rem;font-size:1.3rem' }, t('s.keys')));
        for (const k of Object.keys(S.keys) as Action[]) {
          const b = h(
            'button',
            {
              onclick: () => {
                b.textContent = t('s.pressKey');
                a.input.capture = (c) => {
                  if (c !== 'Escape' || k === 'pause') S.keys[k] = c;
                  save('keys');
                  draw();
                  const q = body.querySelector<HTMLElement>(`[data-k="${k}"]`);
                  if (q) set(body, q);
                };
              },
            },
            keyLabel(k, S, 'kb'),
          );
          b.dataset.k = k;
          body.append(
            row(t('a.' + k) + (conf.includes(k) ? ` — ${t('s.conflict')}` : ''), h('div', { class: 'seg' }, b), conf.includes(k)),
          );
        }
      }
      body.append(
        h(
          'div',
          { class: 'row', style: 'margin:1.4rem .6rem' },
          btn(t('ui.reset'), () => {
            const D = cleanSettings(DEFAULTS) as unknown as Record<string, unknown>,
              U = S as unknown as Record<string, unknown>;
            for (const k of GROUPS[grp]) U[k] = D[k];
            save();
            draw();
          }),
        ),
      );
    };
    draw();
    return this.file(t('menu.settings'), h('div', {}, tabs, body));
  }
  controls(): HTMLElement {
    const a = this.a,
      S = a.settings,
      dv = a.input.device,
      v = Object.fromEntries((Object.keys(S.keys) as Action[]).map((k) => [k, keyLabel(k, S, dv === 'touch' ? 'kb' : dv)])),
      p = (k: string): Node[] => [h('h3', {}, t(`help.${k}.h`)), h('p', { class: 'txt' }, t('help.' + k, v))];
    const ks = h('div', { class: 'keys' });
    for (const k of Object.keys(S.keys) as Action[])
      ks.append(
        h(
          'span',
          {},
          h('span', { class: 'key' }, keyLabel(k, S, 'kb')),
          ' ',
          h('span', { class: 'key', style: 'background:#3a372f;color:#e4dbc2' }, keyLabel(k, S, 'pad')),
        ),
        h('span', {}, t('a.' + k)),
      );
    return this.file(
      t('menu.controls'),
      h(
        'div',
        { class: 'two' },
        h('div', {}, ...p('goal'), ...p('him'), ...p('ghost'), ...p('city'), ...p('state'), ...p('light'), ...p('locker'), ...p('map')),
        h('div', {}, ks, h('p', { class: 'txt', style: 'margin-top:1.6rem;color:var(--dim)' }, t('help.fiction'))),
      ),
    );
  }
  collection(): HTMLElement {
    return this.file(t('menu.collection'), collectionView(this.a));
  }
  archive(): HTMLElement {
    const a = this.a,
      got = new Set(a.save.data.archive),
      det = h('div', { class: 'd' }),
      G = h('div', { class: 'g' });
    const show = (id: string): void => {
      const e = posterById(id)!,
        ok = got.has(id);
      det.replaceChildren();
      if (!ok) {
        det.append(h('b', {}, t('arc.hidden')), h('p', { class: 'k' }, `№ ${id.toUpperCase()}`));
        return;
      }
      const c = h('canvas', { width: 480, height: 720 });
      drawPoster(c.getContext('2d')!, 480, 720, e.spec, e.level * 10 + e.n);
      det.append(
        c,
        h('b', {}, e.title[lang()]),
        h('p', { class: 'k' }, `№ ${id.toUpperCase()} · «Заря» · ${e.spec.year}`),
        h('p', { class: 'txt', style: 'margin:.7rem 0' }, e.note[lang()]),
        h('p', { class: 'k' }, t('arc.origin')),
      );
    };
    // Auch die Plakate archivierter Karten bleiben, was sie sind: gefunden
    ALL_MAPS.filter((L) => placeOf(L.num) || POSTERS.some((q) => q.level === L.num && got.has(q.id))).forEach((L) => {
      if (!POSTERS.some((q) => q.level === L.num)) return;
      const pp = h('div', { class: 'pp' });
      for (const e of POSTERS.filter((q) => q.level === L.num)) {
        const ok = got.has(e.id),
          b = h('button', { class: 'p' + (ok ? '' : ' no'), onclick: () => show(e.id), onfocus: () => show(e.id) });
        b.setAttribute('aria-label', ok ? e.title[lang()] : t('arc.hidden'));
        if (ok) {
          const c = document.createElement('canvas');
          c.width = 128;
          c.height = 192;
          drawPoster(c.getContext('2d')!, 128, 192, e.spec, e.level * 10 + e.n);
          c.style.cssText = 'width:100%;height:100%;display:block';
          b.append(c);
        }
        pp.append(b);
      }
      G.append(h('h3', {}, `${placeOf(L.num) || '–'}. ${L.city[lang()]}`), pp);
    });
    // Auszeichnungen der Ueberwachungsakte stehen vor den Plakaten
    const D = a.save.data.dossier,
      l = lang();
    G.prepend(
      h('h3', {}, `${t('aw.title')} · ${Object.keys(D.awards).length}/${AWARDS.length}`),
      h(
        'div',
        { class: 'awards' },
        ...AWARDS.map((q) => {
          const n = D.awards[q.id],
            city = n ? entry(n)?.city[l] : null;
          return h(
            'div',
            { class: 'award' + (n ? '' : ' no'), 'data-a': q.id },
            h('i', { lang: 'ru' }, n ? q.stamp : '·  ·  ·'),
            h('b', {}, q.name[l]),
            h('span', {}, q.how[l]),
            h('small', {}, city ?? (q.id === 'luegner' ? `${Math.min(TOUGH, D.tough)}/${TOUGH}` : t('aw.open'))),
          );
        }),
      ),
    );
    // Geheimnisse aus den Wohnungen: Akte NEUN, lose Blaetter, Zettel
    const own = new Set(a.save.data.secrets),
      read = (title: string, text: string | null): void => {
        det.replaceChildren(
          h('div', { class: 'sheet file' }, h('b', {}, text ? title : t('archive.open')), h('p', {}, text ?? t('archive.none'))),
        );
      },
      shelf = (key: string, L: { id: string; name: string; text: string; tag: string }[]): Node[] => [
        h('h3', {}, `${t(key)} · ${L.filter((q) => own.has(q.id)).length}/${L.length}`),
        h(
          'div',
          { class: 'docs' },
          ...L.map((q) => {
            const ok = own.has(q.id),
              open = (): void => read(q.name, ok ? q.text : null);
            return h(
              'button',
              { class: 'doc' + (ok ? '' : ' no'), 'data-d': q.id, onclick: open, onfocus: open },
              h('small', {}, q.tag),
              h('span', {}, ok ? q.name : '· · ·'),
            );
          }),
        ),
      ];
    G.append(
      ...shelf(
        'archive.file',
        // Blaetter archivierter Staedte zeigt die Akte nur, wenn man sie schon hatte
        DOCS.filter((d) => d.city && (own.has(d.id) || !ARCHIVED.includes(d.city))).map((d) => ({
          id: d.id,
          name: d.title[l],
          text: d.text[l],
          tag: entry(d.city)!.city[l],
        })),
      ),
      ...shelf(
        'archive.small',
        DOCS.filter((d) => !d.city).map((d) => ({ id: d.id, name: d.title[l], text: d.text[l], tag: '№ ' + d.id.slice(1) })),
      ),
      ...shelf(
        'archive.notes',
        STORIES.map((s, i) => ({ id: 'Z' + s.id, name: s.name[l], text: s.note[l], tag: '№ ' + String(i + 1).padStart(2, '0') })),
      ),
    );
    show(a.save.data.archive[a.save.data.archive.length - 1] ?? 'l01-p01');
    return this.file(`${t('arc.title')} · ${sheets([...got])}`, h('div', { class: 'arc' }, G, det));
  }
  private creditBody(): Node[] {
    return [
      h('h2', {}, 'VORKUTA 1976'),
      h('p', {}, 'THE NINE POSTERS'),
      h('h3', {}, 'BOKETTA INTERNATIONAL'),
      h('p', {}, t('cr.concept')),
      h('p', {}, t('cr.waltz')),
      h('p', { style: 'max-width:44rem;margin:1.6rem auto' }, t('cr.fiction')),
      h('h3', {}, t('cr.assets')),
      ...ASSET_CREDITS.map((c) => h('p', {}, c)),
      h('h3', {}, 'Software'),
      ...LIB_CREDITS.map((c) => h('p', {}, c)),
    ];
  }
  credits(): HTMLElement {
    return this.file(
      t('menu.credits'),
      h(
        'div',
        { class: 'txt', style: 'max-width:60rem;line-height:1.65' },
        ...this.creditBody().map((n) => {
          (n as HTMLElement).style.textAlign = 'left';
          if ((n as HTMLElement).tagName === 'H3')
            (n as HTMLElement).style.cssText = 'font:600 1.35rem var(--f);margin:1.4rem 0 .3rem;color:#e8dcb8';
          return n;
        }),
      ),
    );
  }
  roll(done: () => void): HTMLElement {
    const T = h('div', { class: 't' }, ...this.creditBody(), h('h2', { style: 'margin-top:12rem' }, 'Спасибо.'));
    T.addEventListener('animationend', done);
    return h(
      'div',
      { class: 'scr end', style: 'display:block' },
      h('div', { class: 'roll' }, T),
      h('div', { style: 'position:absolute;right:3vw;bottom:3vh' }, btn(t('ui.skip'), done)),
    );
  }
  /** Aufklappbare Ausruestungstasche: zwei Plaetze, darunter die gestempelten Karten. */
  private pouch(open = false): HTMLElement {
    const a = this.a,
      d = a.save.data,
      l = lang(),
      box = h('details', { class: 'pouch' });
    if (open) box.setAttribute('open', '');
    const draw = (focus?: string): void => {
      const L = d.gear,
        put = (g: { id: GearId; slot: Slot }): void => {
          const n: Loadout = { ...L, [g.slot]: L[g.slot] === g.id ? null : g.id };
          a.save.equip(n);
          a.audio.play('paper_tear', { gain: 0.25, dry: true });
          draw(g.id);
        };
      box.replaceChildren(
        h(
          'summary',
          {},
          h('b', {}, t('gear.open')),
          h(
            'span',
            {},
            [
              L.body ? gearOf(L.body).name[l] : null,
              L.kit ? gearOf(L.kit).name[l] : null,
              d.dossier.carry ? PAPER_ITEMS.find((q) => q.id === d.dossier.carry)!.name[l] : null,
            ]
              .filter(Boolean)
              .join(' · ') || t('gear.none'),
          ),
        ),
        h('p', {}, t('gear.note')),
        ...(['body', 'kit'] as const).map((s) =>
          h(
            'div',
            { class: 'slot' },
            h('h3', {}, t('gear.' + s)),
            h(
              'div',
              { class: 'items' },
              ...GEAR.filter((g) => g.slot === s).map((g) => {
                const own = d.completed.includes(g.level);
                return h(
                  'button',
                  {
                    class: 'item' + (own ? '' : ' lock') + (L[s] === g.id ? ' on' : ''),
                    type: 'button',
                    'data-k': g.id,
                    'aria-pressed': String(L[s] === g.id),
                    onclick: () => {
                      if (own) put(g);
                      else a.toast(t('gear.locked', { n: g.level }));
                    },
                  },
                  h('small', {}, `№ ${String(g.level).padStart(2, '0')}`),
                  h('b', {}, own ? g.name[l] : '— — —'),
                  h('span', {}, own ? g.effect[l] : t('gear.locked', { n: g.level })),
                );
              }),
            ),
          ),
        ),
        h(
          'div',
          { class: 'slot' },
          h('h3', {}, t('gear.papers')),
          h(
            'div',
            { class: 'items' },
            ...PAPER_ITEMS.map((g, i) => {
              const own = d.dossier.papers.includes(g.id),
                on = d.dossier.carry === g.id;
              return h(
                'button',
                {
                  class: 'item paper' + (own ? '' : ' lock') + (on ? ' on' : ''),
                  type: 'button',
                  'data-k': 'p-' + g.id,
                  'aria-pressed': String(on),
                  onclick: () => {
                    if (!own) {
                      a.toast(t('gear.unfound'));
                      return;
                    }
                    a.save.carry(on ? null : (g.id as PaperId));
                    a.audio.play('rustle_' + (i % 3), { gain: 0.5, dry: true });
                    draw('p-' + g.id);
                  },
                },
                h('small', {}, `Д–${i + 1}`),
                h('b', {}, own ? g.name[l] : '— — —'),
                h('span', {}, own ? g.effect[l] : t('gear.unfound')),
              );
            }),
          ),
        ),
      );
      if (focus) box.querySelector<HTMLElement>(`[data-k="${focus}"]`)?.focus();
    };
    draw();
    return box;
  }
  gear(): HTMLElement {
    return this.file(t('gear.open'), this.pouch(true));
  }
  listen(): HTMLElement {
    void this.a.audio.unlock();
    return this.file(t('listen.title'), listenRoom(this.a.audio));
  }
  /** Kapitelblatt: Stadt, der eine Satz und die kleine Zeichnung dazu. */
  loading(n: number): { el: HTMLElement; set: (f: number, s?: string) => void } {
    const L = entry(n)!,
      i = h('i'),
      s = h('span', { class: 'k' }, t('load.world'));
    const el = h(
      'div',
      { class: 'scr load' },
      h('div', { class: 'still', style: pic(n) + ';opacity:.24;z-index:0' }),
      h(
        'div',
        { class: 'c' },
        h('h3', {}, native(L)),
        h('h2', {}, L.city[lang()]),
        h('div', { class: 'motto' }, glyph(L.rule), h('p', {}, L.motto[lang()])),
        h('div', { class: 'bar' }, i),
        s,
        h('p', { class: 'txt', style: 'margin-top:1.4rem' }, t('tip.' + ((n + Math.floor(Math.random() * 5)) % 5))),
      ),
    );
    return {
      el,
      set: (f, x) => {
        i.style.width = `${Math.round(f * 100)}%`;
        if (x) s.textContent = x;
      },
    };
  }
  error(msg: string, retry: () => void): HTMLElement {
    return h(
      'div',
      { class: 'scr end' },
      h(
        'div',
        { class: 'c' },
        h('h2', { style: 'font-size:3rem' }, t('load.error')),
        h('p', { class: 'k', style: 'margin:1.4rem 0 2rem;user-select:text' }, msg),
        h(
          'div',
          { class: 'row' },
          btn(t('ui.retry'), retry, 'btn main'),
          btn(t('ui.menu'), () => this.a.toMenu()),
        ),
      ),
    );
  }
  pause(): HTMLElement {
    const a = this.a,
      mi = (x: string, f: () => void): Btn => h('button', { class: 'mi', onclick: f }, x);
    return h(
      'div',
      { class: 'scr pause' },
      h(
        'div',
        { class: 'col', style: 'position:absolute;left:6.2vw;top:50%;transform:translateY(-50%)' },
        h('h2', { style: 'font-size:4.2rem;font-weight:700' }, t('pause.title')),
        h('p', { class: 'txt' }, t('pause.note')),
        h(
          'div',
          { class: 'list' },
          mi(t('ui.resume'), () => a.resume()),
          mi(t('menu.settings'), () => a.show('settings')),
          mi(t('menu.controls'), () => a.show('controls')),
          mi(t('ui.restart'), () => a.confirm(t('ui.restart') + '?', () => a.restart())),
          mi(t('ui.menu'), () => a.confirm(t('ui.menu') + '?', () => a.toMenu())),
        ),
      ),
    );
  }
  over(o: {
    level: number;
    posters: number;
    time: number;
    kind: 'touch' | 'locker';
    cp: boolean;
    goal?: { unit: L10n; count: [number, number]; note?: L10n | null };
  }): HTMLElement {
    const a = this.a,
      L = entry(o.level)!;
    return h(
      'div',
      { class: 'scr end red' },
      h(
        'div',
        { class: 'c' },
        h('h2', {}, t('over.title')),
        h('p', { class: 'txt', style: 'margin-top:1rem' }, t('over.' + o.kind)),
        h(
          'div',
          { class: 'dl' },
          h('span', {}, t('ch.title')),
          h('b', {}, `${numberOf(o.level).replace(/ \/ .*/, '')}. ${L.city[lang()]}`),
          h('span', {}, o.goal ? o.goal.unit[lang()] : t('hud.posters')),
          h('b', {}, o.goal ? o.goal.count.join('/') : `${o.posters}/9`),
          h('span', {}, t('over.time')),
          h('b', {}, time(o.time)),
        ),
        h(
          'div',
          { class: 'row' },
          o.cp ? btn(t('over.retryCp'), () => a.play(o.level, true), 'btn main') : '',
          btn(t('over.retry'), () => a.restart(), o.cp ? 'btn' : 'btn main'),
          btn(t('ui.menu'), () => a.toMenu()),
        ),
      ),
    );
  }
  /** Schlussbild der Flucht: nur ein Ueberspringen-Knopf und zwei Zeilen Text ueber der laufenden Spielwelt. */
  outro(o: { level: number; outro: string; still: boolean }, skip: () => void): HTMLElement {
    const L = entry(o.level)!;
    return h(
      'div',
      { class: 'scr outro' },
      h('div', { class: 'pane fog' + (o.still ? ' still' : '') }),
      h('div', { class: 'filmline', 'aria-live': 'polite' }),
      h('div', { class: 'name' }, h('b', {}, L.city[lang()]), h('p', {}, o.outro)),
      h('div', { class: 'skip' }, btn(t('ui.skip'), skip)),
    );
  }
  /** Untertitel im Film: Mischas letzter Satz. */
  filmLine(cur: HTMLElement | null, id: string, dur = 0): void {
    const e = cur?.querySelector('.filmline');
    if (!e || !this.a.settings.subtitles) return;
    const L = line(id),
      l = lang(),
      cz = czech(L, this.a.level);
    e.replaceChildren(
      h('span', { lang: cz ? 'cs' : 'ru' }, cz ? `„${cz}“` : `«${L.ru}»`),
      ...(l === 'ru' && !cz ? [] : [h('small', {}, L[l])]),
    );
    e.classList.add('on');
    setTimeout(() => e.classList.remove('on'), Math.max(2600, dur * 1000 + 700));
  }
  /** Gestempelter Fahrschein. Zeigt nur Werte, die in diesem Versuch gemessen wurden. */
  slip(o: {
    level: number;
    time: number;
    best: number;
    newBest: boolean;
    stuns: number;
    escapes: number;
    next: number | null;
    outro: string;
    probe: boolean;
    gear: Loadout | null;
    item: GearId | null;
    runs: number;
    badge: boolean;
    rule: RuleId;
    feat: number;
    misha: 'with' | 'behind' | 'away' | 'alone' | 'dead';
    /** Zusatznacht: letzte Aufgabe mit ihrer Einheit */ goal?: { unit: L10n; count: [number, number]; note?: L10n | null };
    charm?: string;
    /** Neue Sammlerstuecke dieses Laufs */ pieces?: string[];
    /** Geheimnisse aus Wohnungen: gefunden und vorhanden */ secrets?: [number, number];
    /** Ueberwachungsakte dieses Laufs */ state: StateTally;
    awards: AwardId[];
    /** Fehlerstufe des Laufs */ errors?: number;
    /** Gefundene Gegenstaende und durchsuchte Wohnungen von allen */ items: number;
    flats: [number, number];
    /** Naechste Mission ist in diesem Lauf frei geworden */ fresh: boolean;
    /** Die gestempelte Landkarte liegt dahinter */ over: boolean;
  }): HTMLElement {
    const a = this.a,
      L = entry(o.level)!,
      N = o.next ? (entry(o.next) ?? null) : null,
      l = lang(),
      item = o.item ? gearOf(o.item) : null,
      timed = ['horn', 'crowd', 'gusts'].includes(o.rule),
      row = (k: string, v: string, em = ''): Node[] => {
        const d = `--i:${line++}`;
        return [h('dt', { style: d }, k), h('dd', { style: d }, v, em ? h('em', {}, em) : null)];
      };
    let line = 0;
    return h(
      'div',
      { class: 'scr slipbg' + (o.over ? ' over' : '') },
      h(
        'div',
        { class: 'slip' + (o.level === SECRET ? ' elf' : '') },
        h('header', {}, h('span', { lang: 'ru' }, 'МАРШРУТНЫЙ ЛИСТ'), h('span', {}, `№ ${numberOf(o.level)}`)),
        h('h2', {}, h('span', { lang: L.num === 16 ? 'cs' : 'ru' }, native(L)), lang() === 'ru' ? null : h('small', {}, L.city[lang()])),
        h(
          'div',
          { class: 'stamp' },
          h(
            'span',
            { lang: 'ru' },
            o.level === ID.pripyat
              ? 'Акт закрыт'
              : o.level === SECRET
                ? 'Последняя ночь пережита'
                : isExtra(o.level)
                  ? 'Ночь позади'
                  : 'Квартал пройден',
          ),
          h(
            'small',
            {},
            o.level === ID.pripyat
              ? lang() === 'ru'
                ? '1986'
                : t('home.closed')
              : o.level === SECRET
                ? t('kz.stamp')
                : lang() === 'ru'
                  ? isExtra(o.level)
                    ? '1976'
                    : '1976–1977'
                  : t(isExtra(o.level) ? 'x.stamp' : 'done.stamp'),
          ),
        ),
        h('p', { class: 'o' }, o.probe ? t('done.probe') : o.outro),
        h(
          'div',
          { class: 'sheets' },
          h(
            'dl',
            {},
            ...row(t('done.alive'), t('done.alive.yes')),
            ...row(t('over.time'), time(o.time)),
            ...(o.probe
              ? []
              : row(t('done.best') + (o.gear ? ` (${t('gear.with')})` : ''), time(o.best), o.newBest ? t('done.newBest') : '')),
            ...(o.goal ? row(o.goal.unit[l], o.goal.count.join('/')) : row(t('hud.posters'), '9/9')),
            ...(o.goal?.note ? row(t('x.result'), o.goal.note[l]) : []),
            ...row(t('done.items'), String(o.items)),
            ...row(t('done.pieces'), String(o.pieces?.length ?? 0), o.pieces?.length ? '★' : ''),
            ...row(t('done.escapes'), String(o.escapes)),
            ...row(t('done.stuns'), String(o.stuns)),
            ...(o.flats[1] ? row(t('done.flats'), `${o.flats[0]} / ${o.flats[1]}`) : []),
            ...(o.secrets && o.secrets[1]
              ? row(t('done.secrets'), `${o.secrets[0]} / ${o.secrets[1]}`, o.secrets[0] === o.secrets[1] ? '★' : '')
              : []),
            ...(o.rule === 'sweep' || isExtra(o.level)
              ? []
              : row(t('feat.' + o.rule), timed ? `${Math.round(o.feat)} s` : `${Math.round(o.feat)}×`)),
            ...row(t('done.misha'), t('done.misha.' + o.misha)),
            ...(o.gear
              ? row(
                  t('gear.title'),
                  [o.gear.body, o.gear.kit]
                    .map((q) => (q ? gearOf(q).name[l] : ''))
                    .filter(Boolean)
                    .join(', '),
                )
              : []),
            ...(N && o.fresh && !o.probe ? row(t('done.unlock'), N.city[l], '★') : []),
            ...(o.probe ? [] : row(t('done.runs'), `${o.runs}×`, o.badge ? '★' : '')),
          ),
          // Zweites Blatt: was der Staat in dieser Nacht notiert hat
          h(
            'section',
            { class: 'file2' },
            h('h3', {}, h('span', { lang: 'ru' }, 'НАРУЖНОЕ НАБЛЮДЕНИЕ'), lang() === 'ru' ? null : h('small', {}, t('st.title'))),
            h(
              'dl',
              {},
              ...row(t('st.talks'), String(o.state.talks)),
              ...row(t('st.passed'), String(o.state.passed)),
              ...row(t('st.failed'), String(o.state.failed)),
              ...(o.errors === undefined ? [] : row(t('st.errors'), `${o.errors} / 5`)),
              ...row(t('st.freed'), String(o.state.freed)),
              ...row(t('st.reports'), String(o.state.reports)),
              ...row(t('st.exposed'), String(o.state.exposed)),
              ...row(t('st.blocks'), String(o.state.blocks)),
              ...row(t('st.peak'), `${['I', 'II', 'III', 'IV', 'V'][o.state.peak - 1]} / V`),
            ),
            o.awards.length
              ? h(
                  'div',
                  { class: 'aw' },
                  ...o.awards.map((id) => {
                    const q = AWARDS.find((k) => k.id === id)!;
                    return h('div', {}, h('i', { lang: 'ru' }, q.stamp), h('b', {}, q.name[l]), h('span', {}, q.how[l]));
                  }),
                )
              : null,
          ),
        ),
        item
          ? h(
              'div',
              { class: 'gift' },
              h('small', {}, t('gear.new')),
              h('b', {}, item.name[l]),
              h('span', {}, item.effect[l]),
              h('i', { lang: 'ru' }, 'ВЫДАНО'),
            )
          : o.charm
            ? h(
                'div',
                { class: 'gift' },
                h('small', {}, t('x.gift')),
                h('b', {}, piece(o.charm)!.name[l]),
                h('span', {}, piece(o.charm)!.text[l]),
                h('i', { lang: 'ru' }, 'НА ПАМЯТЬ'),
              )
            : null,
        ...(o.pieces ?? []).map((id) => {
          const p = piece(id)!,
            c = h('canvas', { width: 96, height: 96 });
          drawPiece(c, p);
          return h(
            'div',
            { class: 'gift piecegift' },
            c,
            h('small', {}, t('col.found')),
            h('b', {}, p.name[l]),
            h('span', {}, p.text[l]),
            h('i', { lang: 'ru' }, 'НАЙДЕНО'),
          );
        }),
        h(
          'div',
          { class: 'row' },
          N && !o.probe
            ? btn(`${t('done.next')}: ${N.city[lang()]}`, () => a.play(o.next!, false, a.settings.missions === 'map'), 'btn main')
            : '',
          o.probe ? '' : btn(t('done.again'), () => a.restart(), N ? 'btn' : 'btn main'),
          o.probe ? '' : btn(t('done.map'), () => a.toMap(o.level)),
          btn(t('ui.menu'), () => a.toMenu(), o.probe ? 'btn main' : 'btn'),
        ),
        o.probe
          ? null
          : h(
              'div',
              { class: 'more' },
              isExtra(o.level)
                ? h('button', { class: 'lnk', onclick: () => a.show('extra') }, t('menu.extra'))
                : h('button', { class: 'lnk', onclick: () => a.show('gear') }, t('gear.title')),
            ),
      ),
      this.finds([...(o.pieces ?? []), ...(o.charm ? [o.charm] : [])]),
    );
  }
  /** Neue Sammlerstuecke: kurze eigene Einblendung vor der Akte, eines nach dem anderen, jederzeit wegzudruecken */
  private finds(ids: string[]): HTMLElement | null {
    if (!ids.length) return null;
    const l = lang(),
      a = this.a,
      box = h('button', { class: 'fund', 'aria-live': 'polite' });
    let n = -1,
      wait = 0;
    const next = (): void => {
      clearTimeout(wait);
      n++;
      if (n >= ids.length) {
        box.classList.add('bye');
        setTimeout(() => box.remove(), 350);
        return;
      }
      const p = piece(ids[n])!,
        c = h('canvas', { width: 420, height: 420 });
      drawPiece(c, p);
      box.replaceChildren(
        h('div', { class: 'glow' }),
        h('div', { class: 'thing' }, c),
        h('small', {}, `${t('col.found')}${ids.length > 1 ? ` · ${n + 1}/${ids.length}` : ''}`),
        h('b', {}, p.name[l]),
        h('span', {}, p.text[l]),
        h('i', { lang: 'ru' }, 'НАЙДЕНО'),
      );
      a.audio.play('item_pick', { gain: 0.5, dry: true });
      wait = window.setTimeout(next, 3400);
    };
    box.addEventListener('click', (e) => {
      e.stopPropagation();
      next();
    });
    setTimeout(next, 250);
    return box;
  }
  /** Kapiteluebersicht des Epilogs: persoenliche Bestzeiten und ihre Summe. */
  private summary(): HTMLElement {
    const st = this.a.save.data.stats,
      T = LEVELS.map((L) => ({ L, b: st[L.num]?.best || st[L.num]?.geared || 0 })),
      sum = T.reduce((q, r) => q + r.b, 0);
    return h(
      'div',
      {},
      h('p', { class: 'txt', style: 'margin-bottom:.5rem' }, `${t('fin.time')}: ${time(sum)}`),
      h(
        'div',
        { class: 'chaps' },
        ...T.map(({ L, b }, i) => h('span', {}, `${String(i + 1).padStart(2, '0')}  ${L.city[lang()]}  ${b ? time(b) : '–'}`)),
      ),
    );
  }
  finale(done: () => void): HTMLElement {
    return h(
      'div',
      { class: 'scr end', onclick: () => {} },
      h(
        'div',
        { class: 'c', style: 'max-width:88vw' },
        h('h2', { style: 'font-size:min(6rem,16vh)' }, t('fin.title')),
        h(
          'div',
          { class: 'fin2' },
          h('p', { class: 'txt', style: 'white-space:pre-line;margin:1rem 0 1.6rem;font-size:1.25rem;max-width:36rem' }, t('fin.text')),
          this.summary(),
        ),
        h('p', { class: 'k', style: 'margin-bottom:1.2rem' }, t('fin.total')),
        btn(t('menu.credits'), done, 'btn main'),
      ),
    );
  }
  confirm(msg: string, yes: () => void, no: () => void): HTMLElement {
    return h(
      'div',
      { class: 'scr file', style: 'background:rgba(4,5,7,.93)' },
      h(
        'div',
        { class: 'in', style: 'justify-content:center' },
        h(
          'div',
          { class: 'narrow' },
          h('p', { class: 'txt', style: 'font-size:1.5rem;margin-bottom:1.8rem' }, msg),
          h('div', { class: 'row' }, btn(t('ui.no'), no, 'btn main'), btn(t('ui.yes'), yes)),
        ),
      ),
    );
  }
}
