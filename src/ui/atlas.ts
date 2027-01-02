import { sealedFile } from './sealed';
import { h, set, time } from './dom';
import { atlas, AtlasPainter, pick, type View } from './atlasmap';
import { SITES, site } from './geo';
import { lang, t } from '../i18n/strings';
import { entry, EXTRA, isExtra, LEVELS, native, numberOf, headline } from '../levels';
import { ID, placeOf, riskOf, SECRET } from '../levels/order';
import { PIECES } from '../story/collection';
import { owns } from '../gameplay/save';
import { BASE } from '../render/assets';
import BRIEF from '../levels/brief.json';
import type { App } from '../app';
import type { L10n } from '../levels/types';

interface Brief {
  date: string;
  title: L10n;
  text: L10n;
}
export const brief = (n: number): Brief => (BRIEF as unknown as Record<string, Brief>)[String(n)];
/** Zuletzt gewaehlter Ort und Ausschnitt: Nach einer Mission liegt die Karte noch so da, wie man sie verlassen hat. */
const last: { num: number; view: View | null } = { num: 0, view: null };
export const lastView = (): View | null => last.view;
/** Beim naechsten Oeffnen liegt diese Akte oben */
export const lookAt = (n: number): void => void (last.num = n);
/**
 * Missionsauswahl als Kartentisch. Die Staedte sind echte Schaltflaechen ueber der gezeichneten Karte; so gehen Maus, Finger,
 * Tastatur und Controller denselben Weg, und ein Vorleseprogramm kennt sie auch.
 */
export class AtlasScreen {
  readonly el: HTMLElement;
  private cv = document.createElement('canvas');
  private g: CanvasRenderingContext2D;
  private v: View = { x: 0, y: 0, k: 1 };
  private to: View = { x: 0, y: 0, k: 1 };
  private sel = 0;
  /** Kapitel 11 ist freigegeben */ private secret = false;
  private pins = new Map<number, HTMLButtonElement>();
  private panel = h('aside', { class: 'akte' });
  private P: AtlasPainter | null = null;
  private w = 0;
  private hh = 0;
  private dirty = 2;
  private last = 0;
  private drag: Map<number, { x: number; y: number }> = new Map();
  private moved = 0;
  private gap = 0;
  /** Breite, die rechts die Akte verdeckt; auf schmalen Schirmen liegt sie unten */ private right = 0;
  constructor(
    private a: App,
    tabs: HTMLElement,
  ) {
    this.g = this.cv.getContext('2d')!;
    const S = a.save.data,
      open = (n: number): boolean => a.dev || a.save.open(n),
      done = (n: number): boolean => (isExtra(n) ? S.extra.completed : S.completed).includes(n),
      all = PIECES.filter((q) => q.rarity !== 'free').map((q) => q.id),
      own = all.filter((id) => owns(S, id)).length,
      layer = h('div', { class: 'pins' });
    this.secret = open(SECRET);
    for (const q of SITES) {
      // Kapitel 11 steht erst auf der Karte, wenn seine Akte offen ist
      if (q.num === SECRET && !this.secret) continue;
      const L = entry(q.num)!,
        b = h(
          'button',
          {
            class:
              'pin' +
              (isExtra(q.num) ? ' extra' : '') +
              (q.num === SECRET ? ' elf' : q.num === ID.pripyat ? ' zone' : '') +
              (open(q.num) ? '' : ' lock') +
              (done(q.num) ? ' done' : ''),
            title: L.city[lang()],
            onfocus: () => this.select(q.num),
            onclick: () => this.tap(q.num),
          },
          h('i', {}, done(q.num) ? '✓' : open(q.num) ? String(placeOf(q.num)) : '×'),
          h('span', { class: q.side[0] < 0 ? 'l' : '' }, h('b', {}, headline(L)), lang() === 'ru' ? null : h('small', {}, L.city[lang()])),
        );
      b.dataset.n = String(q.num);
      this.pins.set(q.num, b);
      layer.append(b);
    }
    const zoom = (f: number): void => this.zoom(f, this.w / 2 - this.right / 2, this.hh / 2);
    this.el = h(
      'div',
      { class: 'scr atlas' },
      this.cv,
      layer,
      h(
        'header',
        {},
        h('h2', {}, t('ch.title')),
        tabs,
        h(
          'div',
          { class: 'sum' },
          h('span', {}, `${t('at.main')} ${S.completed.length}/${LEVELS.length}`),
          h('span', {}, `${t('at.extra')} ${S.extra.completed.length}/${EXTRA.length}`),
          h('span', {}, `${t('menu.collection')} ${own}/${all.length}`),
        ),
        this.secret
          ? null
          : h(
              'button',
              { class: 'btn akte11b', onclick: () => this.select(SECRET) },
              `${t('at.case')} 11 · `,
              h('span', { class: 'zensur' }),
            ),
        h('button', { class: 'btn', onclick: () => a.back() }, t('ui.back')),
      ),
      h(
        'div',
        { class: 'zoom' },
        h('button', { 'aria-label': t('at.in'), onclick: () => zoom(1.5) }, '+'),
        h('button', { 'aria-label': t('at.out'), onclick: () => zoom(1 / 1.5) }, '−'),
        h('button', { 'aria-label': t('at.all'), onclick: () => this.overview() }, '⌂'),
      ),
      this.panel,
      h('p', { class: 'help' }, t('at.help')),
    );
    this.events();
    const next = (n: number): boolean => open(n) && !done(n),
      first =
        (last.num === SECRET && !this.secret ? 0 : last.num) ||
        (S.checkpoint?.level ?? 0) ||
        LEVELS.map((q) => q.num).find(next) ||
        EXTRA.map((q) => q.num).find(next) ||
        LEVELS[0].num;
    void atlas().then((P) => {
      this.P = P;
      this.size();
      this.v = last.view ?? AtlasPainter.fit(this.w, this.hh, this.right);
      this.to = { ...this.v };
      this.dirty = 2;
      set(this.el, this.pins.get(first)!);
      // Beim ersten Mal bleibt die ganze Karte im Bild, danach fliegt sie zum gewaehlten Ort
      this.select(first, false);
      requestAnimationFrame(this.loop);
    });
  }
  /** Ausschnitt fuer die Ankunftsszene */
  get view(): View {
    return { ...this.v };
  }
  private size(): void {
    // Im Hochformat endet die Karte ueber der Akte
    const r = this.cv.getBoundingClientRect();
    this.w = Math.max(1, r.width || innerWidth);
    this.hh = Math.max(1, r.height || innerHeight);
    const p = this.panel.getBoundingClientRect();
    this.right = p.width && p.width < this.w * 0.7 ? p.width + 24 : 0;
    this.dirty = 2;
  }
  private overview(): void {
    this.to = AtlasPainter.fit(this.w, this.hh, this.right);
  }
  private zoom(f: number, x: number, y: number): void {
    const v = this.to,
      k = v.k * f,
      q = AtlasPainter.clamp({ k, x: v.x, y: v.y }, this.w, this.hh, this.right).k,
      dx = (x - this.w / 2) * (1 / v.k - 1 / q),
      dy = (y - this.hh / 2) * (1 / v.k - 1 / q);
    this.to = AtlasPainter.clamp({ k: q, x: v.x + dx, y: v.y + dy }, this.w, this.hh, this.right);
  }
  private tap(n: number): void {
    if (this.sel === n) {
      const b = this.panel.querySelector<HTMLButtonElement>('.go');
      if (b) set(this.el, b);
    } else this.select(n);
  }
  select(n: number, fly = true): void {
    if (!n || n === this.sel) return;
    this.sel = n;
    last.num = n;
    this.pins.forEach((b, k) => b.classList.toggle('sel', k === n));
    this.file(n);
    if (fly && this.P && this.pins.has(n)) {
      const q = site(n),
        k = Math.max(this.to.k, AtlasPainter.fit(this.w, this.hh, this.right).k * 1.7);
      this.to = AtlasPainter.clamp({ k, x: q.x + this.right / 2 / k, y: q.y }, this.w, this.hh, this.right);
      this.a.audio.play('page_1', { gain: 0.25, dry: true, limit: 1, id: 'atlas' });
    }
  }
  /** Missionsakte mit allem, was vor dem Start zaehlt */
  private file(n: number): void {
    this.panel.classList.toggle('zone', n === ID.pripyat);
    this.panel.classList.toggle('elf', n === SECRET);
    if (n === SECRET && !this.secret) return void this.panel.replaceChildren(...sealedFile(this.a));
    const a = this.a,
      l = lang(),
      L = entry(n)!,
      B = brief(n),
      ok = a.dev || a.save.open(n),
      bk = a.save.book(n),
      st = bk.stats[n],
      cp = bk.checkpoint?.level === n,
      P = PIECES.filter((q) => q.city === n && q.rarity !== 'free'),
      got = P.filter((q) => owns(a.save.data, q.id)).length,
      row = (k: string, v: string | Node, cls = ''): HTMLElement => h('div', { class: 'r ' + cls }, h('dt', {}, t(k)), h('dd', {}, v)),
      risk = riskOf(n);
    this.panel.replaceChildren(
      h('div', { class: 'tab' }, `${t(isExtra(n) ? 'at.caseX' : 'at.case')} ${numberOf(n).replace(' / ', '/')}`),
      h(
        'div',
        { class: 'pic' + (ok ? '' : ' lock'), style: `background-image:url(${BASE}ui/ch${String(n).padStart(2, '0')}.webp)` },
        h('em', {}, headline(L)),
      ),
      n === ID.pripyat
        ? h('div', { class: 'sonder', title: t('zn.mark') }, h('span', { lang: 'ru' }, 'СПЕЦДЕЛО'), h('span', {}, '1986'))
        : '',
      // Lageplan der echten Karte, angeheftet
      ok ? h('div', { class: 'plan', style: `background-image:url(${BASE}ui/plan${String(n).padStart(2, '0')}.webp)` }) : '',
      h('h3', {}, L.city[l], n === ID.sverdlovsk ? h('small', {}, ` ${native(L)} · 1976`) : ''),
      h('h4', {}, B.title[l]),
      h('p', {}, ok ? B.text[l].split('\n').slice(0, 2).join(' ') : t(isExtra(n) ? 'x.locked' : 'ch.unlockHint')),
      h(
        'dl',
        {},
        row('at.date', B.date),
        row('at.diff', `${t('diff.' + a.settings.difficulty)} · ${'●'.repeat(risk)}${'○'.repeat(5 - risk)}`),
        row('ch.best', st?.best ? time(st.best) : st?.geared ? `${time(st.geared)} *` : '–'),
        row('at.pieces', P.length ? `${got}/${P.length}` : '–'),
        row(
          'at.state',
          t((isExtra(n) ? a.save.data.extra.completed : a.save.data.completed).includes(n) ? 'ch.done' : ok ? 'ch.open' : 'ch.locked'),
        ),
      ),
      h(
        'div',
        { class: 'act' },
        ok
          ? h('button', { class: 'btn go', onclick: () => this.go(n, false) }, t(st?.runs || st?.deaths ? 'at.again' : 'at.go'))
          : h(
              'button',
              {
                class: 'btn go shut',
                onclick: () => (a.audio.play('ui_err', { dry: true }), a.toast(t(isExtra(n) ? 'x.locked' : 'ch.unlockHint'))),
              },
              t('ch.locked'),
            ),
        cp ? h('button', { class: 'btn', onclick: () => this.go(n, true) }, t('x.resume')) : null,
      ),
    );
  }
  private go(n: number, cp: boolean): void {
    last.view = this.view;
    this.a.play(n, cp, !cp);
  }
  private events(): void {
    const c = this.cv,
      at = (e: PointerEvent | WheelEvent): [number, number] => {
        const r = c.getBoundingClientRect();
        return [e.clientX - r.left, e.clientY - r.top];
      };
    c.addEventListener('pointerdown', (e) => {
      const [x, y] = at(e);
      this.drag.set(e.pointerId, { x, y });
      if (this.drag.size === 1) this.moved = 0;
      try {
        c.setPointerCapture(e.pointerId);
      } catch {
        // kuenstliche Zeiger in Tests
      }
    });
    c.addEventListener('pointermove', (e) => {
      const q = this.drag.get(e.pointerId);
      if (!q) return;
      const [x, y] = at(e);
      if (this.drag.size === 1) {
        this.moved += Math.hypot(x - q.x, y - q.y);
        const v = this.to;
        this.to = AtlasPainter.clamp({ k: v.k, x: v.x - (x - q.x) / v.k, y: v.y - (y - q.y) / v.k }, this.w, this.hh, this.right);
        this.v = { ...this.to };
        this.dirty = 2;
      }
      q.x = x;
      q.y = y;
      if (this.drag.size === 2) {
        const [a, b] = [...this.drag.values()],
          d = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.gap) this.zoom(d / this.gap, (a.x + b.x) / 2, (a.y + b.y) / 2);
        this.gap = d;
        this.moved = 99;
      }
    });
    const up = (e: PointerEvent): void => {
      const q = this.drag.get(e.pointerId);
      this.drag.delete(e.pointerId);
      this.gap = 0;
      if (q && this.moved < 6 && e.type === 'pointerup') {
        const n = pick(this.v, this.w, this.hh, q.x, q.y, 26, this.secret ? 0 : SECRET);
        if (n) set(this.el, this.pins.get(n)!);
      }
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    this.el.addEventListener(
      'wheel',
      (e) => {
        if (this.panel.contains(e.target as Node)) return;
        e.preventDefault();
        this.zoom(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * (e.ctrlKey ? 0.012 : 0.0032)), ...at(e));
      },
      { passive: false },
    );
    this.el.addEventListener('keydown', (e) => {
      if (e.key === '+' || e.key === '=') this.zoom(1.4, this.w / 2 - this.right / 2, this.hh / 2);
      else if (e.key === '-') this.zoom(1 / 1.4, this.w / 2 - this.right / 2, this.hh / 2);
    });
  }
  private loop = (now: number): void => {
    if (!this.el.isConnected || !this.P) return;
    requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    const r = this.el.getBoundingClientRect();
    if (Math.abs(r.width - this.w) > 1 || Math.abs(r.height - this.hh) > 1) {
      this.size();
      this.to = AtlasPainter.clamp(this.to, this.w, this.hh, this.right);
    }
    const v = this.v,
      q = this.to,
      f = this.a.settings.reducedMotion ? 1 : 1 - Math.exp(-7 * dt),
      far = Math.abs(q.x - v.x) * v.k + Math.abs(q.y - v.y) * v.k + Math.abs(Math.log(q.k / v.k)) * 400;
    if (far > 0.3) {
      v.k *= Math.exp(Math.log(q.k / v.k) * f);
      v.x += (q.x - v.x) * f;
      v.y += (q.y - v.y) * f;
      this.dirty = 2;
    }
    if (this.dirty) {
      // In Bewegung genuegt die einfache Aufloesung, im Stand wird einmal scharf gezeichnet
      const moving = far > 0.3 || this.drag.size > 0;
      if (!moving) this.dirty = 0;
      this.draw(moving ? 1 : Math.min(2, devicePixelRatio || 1));
    }
  };
  private draw(s: number): void {
    const W = Math.round(this.w * s),
      H = Math.round(this.hh * s);
    if (this.cv.width !== W || this.cv.height !== H) {
      this.cv.width = W;
      this.cv.height = H;
    }
    const D = this.a.save.data;
    this.P!.paint(this.g, W, H, { ...this.v, k: this.v.k * s }, { done: [...D.completed, ...D.extra.completed], secret: this.secret });
    const wide = this.v.k > AtlasPainter.fit(this.w, this.hh, this.right).k * 1.35;
    this.el.classList.toggle('near', wide);
    for (const q of SITES) {
      const b = this.pins.get(q.num);
      if (!b) continue;
      const [x, y] = AtlasPainter.at(this.v, this.w, this.hh, q.x, q.y);
      b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      b.style.setProperty('--dx', q.side[0] + 'px');
      b.style.setProperty('--dy', q.side[1] + 'px');
    }
  }
}
