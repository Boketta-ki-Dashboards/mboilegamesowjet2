import { SPEAKER } from '../story/supplement';
import { Counter } from './counter';
import { Homes } from '../gameplay/homes';
import { doc, LOOT, type LootId } from '../story/homes';
import type { Route } from '../gameplay/night';
import type { GameSession } from '../gameplay/session';
import type { BuiltLevel } from '../levels/types';
import { keyLabel, type Device, type Input } from '../engine/input';
import type { Settings } from '../engine/settings';
import { MapProjection, markers } from '../gameplay/mapmodel';
import { STUN_LOCK } from '../gameplay/flashlight';
import { posterById } from '../posters/registry';
import { drawPoster, starPath } from '../posters/art';
import { native, numberOf, yearOf } from '../levels';
import { paperCard } from './papers';
import { vnoise } from '../engine/math';
import { h, time } from './dom';
import { lang, t } from '../i18n/strings';
import { QuickBar, SatchelView } from './satchel';
import { trophy } from './collection';
import { piece } from '../story/collection';
import { QUOTES } from '../story/quotes';
import { answer, answerRu, czech, line, type Answer } from '../story/lines';
import { REPLY, type Reply } from '../story/chat';
import type { Talk } from '../gameplay/talk';
import { ruleGlyph } from './glyph';
import { gear } from '../gameplay/gear';
import * as THREE from 'three';

type G = CanvasRenderingContext2D;
interface Way {
  p: [x: number, z: number, y: number][];
  ride?: { i: number; sec: number };
}
/** Statische Kartenebene aus denselben Polygonen, die auch die 3D-Welt platzieren. */
export function paintMap(L: BuiltLevel, size: number): HTMLCanvasElement {
  const c = document.createElement('canvas'),
    top = Math.round(size * 0.085),
    bot = Math.round(size * 0.075);
  c.width = size;
  c.height = size + top + bot;
  const g = c.getContext('2d')!,
    P = new MapProjection(L.def.terrain.half, size),
    b = L.b,
    W = size,
    H = c.height;
  g.fillStyle = '#cdc3a3';
  g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 6)
    for (let x = 0; x < W; x += 6) {
      const n = vnoise(x * 0.012, y * 0.012) * 0.6 + vnoise(x * 0.07, y * 0.07) * 0.4;
      g.fillStyle = n > 0.5 ? `rgba(96,72,34,${(n - 0.5) * 0.22})` : `rgba(255,250,228,${(0.5 - n) * 0.2})`;
      g.fillRect(x, y, 6, 6);
    }
  g.save();
  g.translate(0, top);
  g.beginPath();
  g.rect(size * 0.03, size * 0.005, size * 0.94, size * 0.985);
  g.clip();
  g.strokeStyle = 'rgba(70,96,112,.26)';
  g.lineWidth = 1;
  const st = 20 * P.k;
  for (let x = (size / 2) % st; x < size; x += st) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, size);
    g.moveTo(0, x);
    g.lineTo(size, x);
    g.stroke();
  }
  const poly = (p: [number, number][]): void => {
    g.beginPath();
    p.forEach((q, i) => (i ? g.lineTo(P.x(q[0]), P.y(q[1])) : g.moveTo(P.x(q[0]), P.y(q[1]))));
  };
  const of = (k: string): typeof b.mapPolys => b.mapPolys.filter((q) => q.kind === k);
  g.lineJoin = g.lineCap = 'round';
  for (const q of of('water')) {
    poly(q.pts);
    g.closePath();
    g.fillStyle = 'rgba(88,122,136,.55)';
    g.fill();
    g.strokeStyle = 'rgba(40,70,84,.8)';
    g.lineWidth = size * 0.002;
    g.stroke();
  }
  for (const q of of('park')) {
    poly(q.pts);
    g.closePath();
    g.fillStyle = 'rgba(110,128,84,.32)';
    g.fill();
  }
  for (const [k, col, m] of [
    ['road', 'rgba(74,66,52,.75)', 1.12],
    ['road', '#e0d8bc', 0.94],
  ] as const)
    for (const q of of(k)) {
      poly(q.pts);
      g.strokeStyle = col;
      g.lineWidth = Math.max(2, (q.w ?? 5) * P.k * m);
      g.stroke();
    }
  for (const q of of('plaza')) {
    poly(q.pts);
    g.closePath();
    g.fillStyle = 'rgba(224,214,184,.85)';
    g.fill();
    g.strokeStyle = 'rgba(74,66,52,.55)';
    g.lineWidth = 1.5;
    g.stroke();
  }
  g.setLineDash([size * 0.011, size * 0.009]);
  for (const q of of('path')) {
    poly(q.pts);
    g.strokeStyle = 'rgba(92,78,54,.72)';
    g.lineWidth = Math.max(1.4, size * 0.0032);
    g.stroke();
  }
  g.setLineDash([]);
  for (const q of of('rail')) {
    poly(q.pts);
    g.strokeStyle = '#3c372d';
    g.lineWidth = size * 0.005;
    g.stroke();
    g.strokeStyle = '#cdc3a3';
    g.lineWidth = size * 0.0024;
    g.setLineDash([size * 0.009, size * 0.009]);
    g.stroke();
    g.setLineDash([]);
  }
  for (const q of of('building')) {
    poly(q.pts);
    g.closePath();
    g.fillStyle = '#8b8069';
    g.fill();
    g.strokeStyle = '#2c2820';
    g.lineWidth = size * 0.0028;
    g.stroke();
  }
  for (const q of of('culture')) {
    poly(q.pts);
    g.closePath();
    g.fillStyle = '#a2764a';
    g.fill();
    g.strokeStyle = '#2c2820';
    g.lineWidth = size * 0.004;
    g.stroke();
  }
  for (const q of of('room')) {
    poly(q.pts);
    g.closePath();
    g.fillStyle = '#ece4c8';
    g.fill();
    g.strokeStyle = '#2c2820';
    g.lineWidth = size * 0.0016;
    g.stroke();
  }
  for (const q of of('stairs')) {
    const [a, d, e, f] = q.pts;
    if (!f) continue;
    poly(q.pts);
    g.closePath();
    g.fillStyle = '#efe7cc';
    g.fill();
    g.strokeStyle = '#4c4433';
    g.lineWidth = 1;
    g.stroke();
    const l1 = Math.hypot(e[0] - d[0], e[1] - d[1]),
      n = Math.max(3, Math.round((l1 * P.k) / (size * 0.006)));
    for (let i = 1; i < n; i++) {
      const k = i / n;
      g.beginPath();
      g.moveTo(P.x(a[0] + (f[0] - a[0]) * k), P.y(a[1] + (f[1] - a[1]) * k));
      g.lineTo(P.x(d[0] + (e[0] - d[0]) * k), P.y(d[1] + (e[1] - d[1]) * k));
      g.stroke();
    }
  }
  for (const q of of('fence')) {
    poly(q.pts);
    g.strokeStyle = '#3a342a';
    g.lineWidth = size * 0.0032;
    g.stroke();
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const l of b.labels) {
    const s = (l.size * size) / 760;
    g.save();
    g.translate(P.x(l.x), P.y(l.z));
    let r = l.rot ?? 0;
    while (r > Math.PI / 2) r -= Math.PI;
    while (r < -Math.PI / 2) r += Math.PI;
    g.rotate(r);
    g.font = `600 ${s}px Oswald, sans-serif`;
    g.lineWidth = s * 0.26;
    g.strokeStyle = 'rgba(205,195,163,.88)';
    g.strokeText(l.text, 0, 0);
    g.fillStyle = '#2a251c';
    g.fillText(l.text, 0, 0);
    g.restore();
  }
  for (const l of b.landmarks) {
    starPath(g, P.x(l.x), P.y(l.z), size * 0.017, '#7a1a14');
    starPath(g, P.x(l.x), P.y(l.z), size * 0.012, '#b3241d');
  }
  g.restore();
  g.strokeStyle = '#2c2820';
  g.lineWidth = size * 0.004;
  g.strokeRect(size * 0.03, top + size * 0.005, size * 0.94, size * 0.985);
  g.fillStyle = '#26211a';
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  g.font = `700 ${size * 0.046}px Oswald`;
  g.fillText('КАРТА РАЙОНА', size * 0.032, top * 0.72);
  g.font = `400 ${size * 0.026}px "PT Serif"`;
  g.textAlign = 'right';
  g.fillText(`${native(L.def).toUpperCase()} · ${yearOf(L.def.num)} · ${L.def.num === 16 ? 'M' : 'М'} 1:2000`, size * 0.968, top * 0.7);
  g.textAlign = 'center';
  g.font = `700 ${size * 0.026}px Oswald`;
  const nx = size * 0.925,
    ny = top + size * 0.065;
  g.fillText('С', nx, ny - size * 0.026);
  g.beginPath();
  g.moveTo(nx, ny - size * 0.02);
  g.lineTo(nx + size * 0.011, ny + size * 0.022);
  g.lineTo(nx, ny + size * 0.012);
  g.lineTo(nx - size * 0.011, ny + size * 0.022);
  g.fill();
  g.strokeStyle = 'rgba(70,52,26,.30)';
  g.lineWidth = 2;
  for (const k of [1 / 3, 2 / 3]) {
    g.beginPath();
    g.moveTo(W * k, 0);
    g.lineTo(W * k + 2, H);
    g.moveTo(0, H * k);
    g.lineTo(W, H * k - 2);
    g.stroke();
  }
  g.strokeStyle = 'rgba(255,252,236,.32)';
  for (const k of [1 / 3, 2 / 3]) {
    g.beginPath();
    g.moveTo(W * k + 3, 0);
    g.lineTo(W * k + 4, H);
    g.moveTo(0, H * k + 3);
    g.lineTo(W, H * k + 2);
    g.stroke();
  }
  return c;
}
/** Finger festhalten. Bei sehr kurzem Tippen ist er schon wieder oben, dann lehnt der Browser das ab. */
const hold = (e: HTMLElement, id: number): void => {
  try {
    e.setPointerCapture(id);
  } catch {
    /* Finger schon abgehoben */
  }
};
export class Hud {
  readonly el: HTMLElement;
  private cnt: HTMLElement;
  private cntOf!: HTMLElement;
  private pips: HTMLElement[] = [];
  private cell: HTMLElement;
  private fill: HTMLElement;
  private pct: HTMLElement;
  private dot: HTMLElement;
  /** Belichtung beim Blenden */ private burn: HTMLElement;
  private stam: HTMLElement;
  private prm: HTMLElement;
  private prmK: HTMLElement;
  private prmT: HTMLElement;
  private cap: HTMLElement;
  private cue: HTMLElement;
  private obj: HTMLElement;
  private fps: HTMLElement;
  private slit: HTMLElement;
  private map: HTMLElement;
  private cv: HTMLCanvasElement;
  private base: HTMLCanvasElement;
  private P: MapProjection;
  mapOpen = false;
  /** Zuletzt gezeichnete Marker (IDs), fuer Tests der laufenden Aktualisierung. */ shown: string[] = [];
  inv: HTMLElement | null = null;
  /** Lebende Felder der offenen Taschen; alle lesen denselben Spielzustand wie HUD und Karte. */
  private iv: {
    lamp: HTMLElement;
    bat: HTMLElement;
    gear: HTMLElement;
    cnt: HTMLElement;
    pp: HTMLElement;
    none: HTMLElement;
    stat: HTMLElement;
    ids: string[];
  } | null = null;
  /** Stumme Anzeige der Stadtregel */ private signEl: HTMLElement;
  private signT: HTMLElement;
  private signB: HTMLElement;
  /** Ansprache mit zwei Antworten */ private talkEl: HTMLElement;
  private talkBar: HTMLElement | null = null;
  private voiceEl: HTMLElement;
  private gripEl: HTMLElement;
  private gripT = h('b');
  private gripNo = h('span');
  private gripFill = h('i');
  private gripBox = h('div', { class: 'force', role: 'progressbar' }, this.gripFill, h('span', {}));
  private gripV = 0;
  private gripBar = h('i');
  private gripN = 0;
  private pushBtn!: HTMLElement;
  private voiceT = 0;
  /** Fluchtwege: Punkte (x, z, Hoehe) am wirklichen Wegenetz; `ride` = Stueck, das man faehrt statt geht. */
  private ways: Way[] = [];
  private wayKey = '';
  private readonly quick: QuickBar;
  private quoteEl: HTMLElement;
  private quoteT = 0;
  private capT = 0;
  private cueT = 0;
  private objT = 0;
  private n = -1;
  private unit = '';
  private pulse = 0;
  private touch: HTMLElement;
  private route: [number, number][] | null = null;
  private routeT = 0;
  private v = new THREE.Vector3();
  private size: number;
  constructor(
    private s: GameSession,
    private L: BuiltLevel,
    private set: Settings,
    private input: Input,
  ) {
    const pip = (this.pipBox = h('div', { class: 'pips' + (s.goal ? ' goal' : '') }));
    // Zusatzkampagne: so viele Marken wie wirkliche Teilziele
    for (let i = 0; i < (s.goal ? s.goal.count[1] : 9); i++) {
      const e = h('i');
      this.pips.push(e);
      pip.append(e);
    }
    const svg =
      '<svg viewBox="0 0 26 38" aria-hidden="true"><path d="M2 2h22v34H2z" fill="#d8cfae"/><path d="M5 5h16v18H5z" fill="#b3241d"/><path d="M13 7.500l1.700 4.200 4.500.3-3.500 2.900 1.100 4.400-3.800-2.400-3.800 2.400 1.100-4.400-3.500-2.900 4.500-.3z" fill="#f0dfae"/><path d="M6 27h14v2H6zm2 4h10v1.500H8z" fill="#2a251c"/></svg>';
    const ic = h('span');
    ic.innerHTML = svg;
    this.cnt = h('b', {}, '0');
    this.fill = h('i');
    this.cell = h('div', { class: 'cell' }, this.fill);
    this.pct = h('span', {}, '100%');
    this.dot = h('div', { class: 'dot' });
    this.burn = h('div', { class: 'burn' });
    this.stam = h('div', { class: 'stam' }, h('i'));
    this.prmK = h('span', { class: 'key' });
    this.prmT = h('span');
    this.prm = h('div', { class: 'prm', style: 'opacity:0' }, this.prmK, this.prmT);
    this.cap = h('div', { class: 'cap', 'aria-live': 'polite' });
    this.cue = h('div', { class: 'cue' });
    this.obj = h('div', { class: 'obj' });
    this.fps = h('div', { class: 'fps' });
    this.quoteEl = h('div', { class: 'quote', 'aria-live': 'polite', lang: 'ru' });
    this.slit = h('div', { class: 'slit' });
    this.signT = h('span');
    this.signB = h('i');
    this.signEl = h('div', { class: 'sign', 'aria-live': 'polite' }, this.signT, h('div', {}, this.signB));
    this.talkEl = h('div', { class: 'talk' });
    this.voiceEl = h('div', { class: 'voice', 'aria-live': 'polite' });
    this.gripEl = h(
      'div',
      { class: 'grip', role: 'status' },
      h('header', {}, h('small', { lang: 'ru' }, 'ПРОТОКОЛ ЗАДЕРЖАНИЯ'), this.gripNo),
      this.gripT,
      this.gripBox,
      h('div', { class: 'bar' }, this.gripBar),
    );
    this.size = Math.min(
      1100,
      Math.max(620, Math.round(Math.min(innerHeight * 0.76, innerWidth * 0.47) * Math.min(2, devicePixelRatio || 1))),
    );
    this.base = paintMap(L, this.size);
    this.P = new MapProjection(L.def.terrain.half, this.size);
    this.cv = h('canvas', { width: this.base.width, height: this.base.height });
    this.map = h('div', { class: 'map', role: 'img', 'aria-label': t('map.title') }, this.cv);
    this.touch = this.buildTouch();
    this.quick = new QuickBar(s, input, set);
    this.el = h(
      'div',
      { class: 'hud' },
      this.quoteEl,
      this.slit,
      this.touch,
      this.map,
      this.signEl,
      this.gripEl,
      h(
        'div',
        { class: 'bl' },
        h(
          'div',
          { class: 'cnt' + (s.goal ? ' goal' : '') },
          s.goal ? null : ic,
          h('span', {}, this.cnt, (this.cntOf = h('small', {}, ' / 9'))),
        ),
        pip,
        h('div', { class: 'bat' }, this.cell, this.pct),
      ),
      this.dot,
      this.burn,
      this.stam,
      this.prm,
      this.obj,
      this.quick.el,
      h('div', { class: 'dlg' }, this.talkEl, this.voiceEl, this.cap, this.cue),
      this.fps,
    );
  }
  /** Oeffnet oder schliesst die Antwortfelder. Der Blick bleibt frei, nichts wird angehalten. */
  talk(T: Talk | null, dev: Device): void {
    this.talkEl.replaceChildren();
    this.talkEl.classList.toggle('on', !!T);
    this.input.talking = !!T;
    this.input.choices = T?.opts?.length ?? 2;
    this.talkBar = null;
    this.talkEl.classList.toggle('four', !!T?.opts);
    if (!T) return;
    const l = lang(),
      txt = (k: Talk['a'] | Talk['b']): [string, string] =>
        k === 'help'
          ? [t('talk.help', { n: T.gain }), '']
          : k === 'later'
            ? [t(T.a ? 'talk.later' : 'talk.ok'), '']
            : !k
              ? ['', '']
              : k in REPLY
                ? [REPLY[k as Reply][l], l === 'ru' ? '' : REPLY[k as Reply].ru]
                : [answer(k as Answer, l), l === 'ru' ? '' : answerRu(k as Answer)],
      key = (i: 1 | 2): string => (dev === 'pad' ? (i === 1 ? '✚←' : '✚→') : dev === 'touch' ? '●' : String(i)),
      opt = (i: 1 | 2, k: Talk['a'] | Talk['b']): HTMLElement | null => {
        if (!k) return null;
        const [a, b] = txt(k),
          e = h(
            'button',
            { type: 'button', tabIndex: -1 },
            h('span', { class: 'key' }, key(i)),
            h('span', {}, a, b ? h('small', { lang: 'ru' }, b) : null),
          );
        e.addEventListener('pointerdown', (q) => {
          q.preventDefault();
          q.stopPropagation();
          this.input.answer(i);
        });
        return e;
      };
    if (T.dur < 1e6) {
      this.talkBar = h('i');
      this.talkEl.append(h('div', { class: 'bar' }, this.talkBar));
    }
    if (T.opts) {
      // Links, oben, rechts, unten auf dem Steuerkreuz; sonst die Zahlentasten
      this.talkEl.append(
        h(
          'div',
          { class: 'opts' },
          ...T.opts.map((o, i) => {
            const e = h(
              'button',
              { type: 'button', tabIndex: -1, class: o.leave ? 'go' : o.show ? 'paper' : '' },
              h('span', { class: 'key' }, dev === 'pad' ? ['✚←', '✚↑', '✚→', '✚↓'][i] : dev === 'touch' ? '●' : String(i + 1)),
              h(
                'span',
                {},
                o.t[l],
                l === 'ru' || (this.L.def.num === 16 && T.who !== 'friend') ? null : h('small', { lang: 'ru' }, o.t.ru),
              ),
            );
            e.addEventListener('pointerdown', (q) => {
              q.preventDefault();
              q.stopPropagation();
              this.input.answer((i + 1) as 1 | 2 | 3 | 4);
            });
            return e;
          }),
        ),
      );
      return;
    }
    this.talkEl.append(h('div', { class: 'opts' }, opt(1, T.a), opt(2, T.b)));
  }
  /** Kante vor dem Spieler: leise, schnell oder gesperrt. Die Restzeit steht nur hier, nah am Ueberstieg. */
  private over(e: NonNullable<GameSession['edge']>, dev: Device): void {
    const k = dev === 'touch' ? t('vault.over') : dev === 'pad' ? keyLabel('shove', this.set, 'pad') : this.spaceKey,
      tx = e.wait > 0 ? t('vault.jam', { s: Math.ceil(e.wait) }) : e.blocked ? t('vault.busy') : t(e.fast ? 'vault.fast' : 'vault.quiet');
    this.prompt(k, tx, !e.blocked, 50, 64);
  }
  private get spaceKey(): string {
    const k = keyLabel('shove', this.set, 'kb');
    return k === '␣' ? t('key.space') : k;
  }
  /** Griff: ein Kraftbalken. Seine Breite ist der Simulationswert, nur die Bewegung wird kurz geglaettet. */
  private grip(dev: Device): void {
    const G = this.s.bureau.grab,
      on = !!G && G.held <= 0;
    this.input.gripped = !!G;
    this.gripEl.classList.toggle('on', on);
    this.pushBtn.classList.toggle(
      'on',
      dev === 'touch' &&
        (on ||
          this.s.folk.clash?.st === 'wind' ||
          this.s.bursts.chance !== null ||
          (!G && ((!!this.s.bureau.pushable && !this.s.bureau.shove) || (!!this.s.edge && !this.s.edge.blocked)))),
    );
    // Dieselbe Taste, das passende Wort: schieben oder hinueber
    const word =
      this.s.hidden >= 0
        ? t('a.burst')
        : t(this.s.folk.clash?.st === 'wind' ? 'a.counter' : !on && this.s.edge && !this.s.edge.blocked ? 'vault.over' : 'a.shove');
    if (this.pushBtn.textContent !== word) this.pushBtn.textContent = word;
    this.pushBtn.classList.toggle('big', on || this.s.folk.clash?.st === 'wind');
    if (!on || !G) {
      this.gripN = 0;
      this.gripV = 0;
      return;
    }
    if (this.gripN !== G.round) {
      this.gripN = G.round;
      this.gripV = G.g.fill;
      const k =
        dev === 'pad'
          ? 'A / ✕'
          : dev === 'touch'
            ? t('a.shove')
            : keyLabel('shove', this.set, 'kb') === '␣'
              ? t('key.space')
              : keyLabel('shove', this.set, 'kb');
      this.gripT.textContent = `[ ${t(this.set.mashHold ? 'grip.hold' : 'grip.press', { k })} ]`;
      this.gripNo.textContent = G.round === 1 ? '' : t('grip.last');
      this.gripBox.lastElementChild!.textContent = t('grip.first');
    }
    this.gripV += (G.g.fill - this.gripV) * 0.45;
    this.gripFill.style.width = `${Math.min(1, this.gripV) * 100}%`;
    this.gripBox.setAttribute('aria-valuenow', String(Math.round(G.g.fill * 100)));
    this.gripBar.style.width = `${Math.max(0, 1 - G.g.t / G.g.dur) * 100}%`;
    this.gripEl.classList.toggle('hit', this.s.time - G.last < 0.09);
  }
  /** Gesprochene Zeile: Sprecher, russischer Satz, Uebersetzung und Richtung. */
  voice(id: string, dir?: number, dur = 0): void {
    if (!this.set.subtitles) return;
    const L = line(id),
      who = SPEAKER[id] ?? (L.voice === 'mischa' ? 'friend' : L.voice),
      l = lang(),
      cz = czech(L, this.L.def.num),
      d = dir === undefined ? '' : ' · ' + t(this.where(dir));
    this.voiceEl.replaceChildren(
      h('b', {}, t('who.' + who) + d),
      h('span', { lang: cz ? 'cs' : 'ru' }, cz ? `„${cz}“` : `«${L.ru}»`),
      ...(l === 'ru' && !cz ? [] : [h('span', { class: 'tr' }, L[l])]),
    );
    this.voiceEl.classList.add('on');
    // Mit Aufnahme bis kurz nach dem letzten Wort, aber nie kuerzer, als man zum Lesen braucht
    this.voiceT = dur ? Math.max(1.6 + L.ru.length * 0.03, dur + 0.7) : 2.4 + L.ru.length * 0.045;
  }
  private where(dir: number): string {
    let a = dir % (Math.PI * 2);
    if (a > Math.PI) a -= Math.PI * 2;
    if (a < -Math.PI) a += Math.PI * 2;
    return Math.abs(a) < 0.8 ? 'dir.front' : Math.abs(a) > 2.35 ? 'dir.back' : a > 0 ? 'dir.left' : 'dir.right';
  }
  /** Ab 6/9: beide Fluchtwege aus der Stadtkonfiguration auf das wirkliche Wegenetz legen. */
  private plotWays(): void {
    const N = this.L.nav,
      b = this.L.b,
      last = this.L.def.night.from,
      q = last
        ? { x: last.x, y: (last.y ?? b.baseH(last.x, last.z)) + 1.7, z: last.z, nx: 0, nz: 0 }
        : (b.posters.find((p) => p.n === 9) ?? { ...b.spawn, y: b.spawn.y + 1.7, nx: 0, nz: 0 });
    this.ways = this.plans.map((r, way) => {
      // Zwei Ausgaenge: jeder Weg endet an seinem eigenen
      const e = b.exits[way] ?? b.exit;
      const out: [number, number, number][] = [];
      let ride: Way['ride'];
      let [x, y, z] = [q.x + q.nx, q.y - 1.5, q.z + q.nz];
      for (const [i, [vx, vz]] of [...r.via, [e.x, e.z] as [number, number]].entries()) {
        const g = b.baseH(vx, vz) + 0.2,
          k = N.nearest(vx, vx === e.x ? e.y : g, vz, 2.5),
          m = k >= 0 ? k : N.nearest(vx, g + 1, vz, 2.5);
        if (m < 0) continue;
        if (r.ride && i === r.ride.from + 1) {
          ride = { i: out.length - 1, sec: r.ride.sec };
          out.push([N.x[m], N.z[m], N.y[m]]);
        } else {
          const w = N.path(x, y, z, N.x[m], N.y[m], N.z[m], 200000);
          if (!w) continue;
          for (const n of w) out.push([n.x, n.z, n.y]);
        }
        [x, y, z] = [N.x[m], N.y[m], N.z[m]];
      }
      return { p: out, ride };
    });
  }
  /** Zusatznaechte leiten ihre Wege aus dem Verlauf ab (welche Kabine Strom hat, welches Tor offen ist). */
  private get plans(): Route[] {
    return this.s.goal?.routes ?? this.L.def.night.routes;
  }
  routes(): void {
    const k = JSON.stringify(this.plans.map((q) => q.via));
    if (this.ways.length && k === this.wayKey) return;
    this.wayKey = k;
    this.plotWays();
  }
  /** Fussweg ab Punkt k in Metern, Treppen mitgerechnet; die Fahrt zaehlt nicht. */
  private static span(w: Way, k = 0): number {
    let m = 0;
    for (let j = k + 1; j < w.p.length; j++)
      if (w.ride?.i !== j - 1) m += Math.hypot(w.p[j][0] - w.p[j - 1][0], w.p[j][1] - w.p[j - 1][1], w.p[j][2] - w.p[j - 1][2]);
    return m;
  }
  toggleMap(v = !this.mapOpen): boolean {
    this.mapOpen = v;
    this.map.classList.toggle('on', v);
    this.el.classList.toggle('mapon', v);
    if (v) {
      // Karte und Taschen teilen sich den Platz: es bleibt immer Sicht nach vorn
      this.toggleInventory(false);
      this.drawMap(0);
    }
    return v;
  }
  caption(txt: string, dur = 4): void {
    this.cap.textContent = txt;
    this.cap.classList.add('on');
    this.capT = dur;
  }
  private paperEl: HTMLElement | null = null;
  private paperT = 0;
  /** Ein Papier gross am Rand zeigen, waehrend man weitergehen kann. Danach liegt es in den Taschen. */
  paper(id: string, sec = 9): void {
    const p = this.s.goal?.papers.find((q) => q.id === id);
    this.paperEl?.remove();
    this.paperEl = null;
    if (!p) return;
    this.paperEl = h('div', { class: 'peek', 'aria-live': 'polite' }, paperCard(p));
    this.el.append(this.paperEl);
    this.paperT = sec;
  }
  /** Technischer Hinweis oben im Bild; wird von Durchsagen nicht ueberschrieben. */
  note(text: string, sec: number): void {
    const e = h('div', { class: 'note' }, text);
    this.el.append(e);
    setTimeout(() => e.remove(), sec * 1000);
  }
  private findEl: HTMLElement | null = null;
  private findT = 0;
  /** Fund in einer Wohnung: Name, Wirkung, Seltenheit. Ein Dokument liegt zusaetzlich lesbar am Rand. */
  private cup: { el: HTMLElement; draw: (t: number) => void; t: number } | null = null;
  /** Neues Sammlerstueck: dreht sich einige Sekunden im Bild */
  trophy(id: string): void {
    const p = piece(id);
    if (!p) return;
    this.cup?.el.remove();
    this.cup = { ...trophy(p), t: 0 };
    this.el.append(this.cup.el);
  }
  found(id: LootId, docId?: string): void {
    const L = LOOT[id],
      l = lang(),
      story = docId ? Homes.noteOf(docId) : undefined,
      D = docId ? doc(docId) : undefined;
    this.findEl?.remove();
    this.findEl = h(
      'div',
      { class: 'find ' + L.rarity, role: 'status' },
      h('small', {}, t('find.' + L.rarity)),
      h('b', {}, D ? D.title[l] : story ? story.name[l] : L.name[l]),
      h('span', {}, D || story ? t('find.archive') : L.effect[l]),
    );
    this.el.append(this.findEl);
    this.findT = 4.2;
    const text = D?.text ?? story?.note;
    if (!text) return;
    this.paperEl?.remove();
    this.paperEl = h(
      'div',
      { class: 'peek', 'aria-live': 'polite' },
      h('div', { class: 'sheet' + (D ? ' file' : '') }, h('b', {}, D ? D.title[l] : story!.name[l]), h('p', {}, text[l])),
    );
    this.el.append(this.paperEl);
    this.paperT = 5 + text[l].length * 0.055;
  }
  private trackEl: HTMLElement | null = null;
  /** Funkgeraet: Richtung und Entfernung des Beamten, solange es rauscht */
  private track(): void {
    const s = this.s,
      T = s.homes.radio;
    if (T <= 0 || s.state !== 'playing') {
      this.trackEl?.remove();
      this.trackEl = null;
      return;
    }
    if (!this.trackEl) {
      this.trackEl = h('div', { class: 'compass radio' }, h('i', {}, '▲'), h('span', {}));
      this.el.append(this.trackEl);
    }
    const p = s.player,
      E = s.enemy,
      a = Math.atan2(-(E.x - p.x), -(E.z - p.z)) - p.yaw;
    (this.trackEl.firstChild as HTMLElement).style.transform = `rotate(${-a}rad)`;
    const up = E.y - p.y > 1.8 ? ' ↑' : E.y - p.y < -1.8 ? ' ↓' : '';
    this.trackEl.lastChild!.textContent = `${t('find.radio')} · ${Math.round(E.dist(p))} m${up} · ${Math.ceil(T)} s`;
  }
  /** Kleiner Hinweis oben rechts; ein neuer ersetzt den alten, nie zwei zugleich. */
  private noticeEl: HTMLElement | null = null;
  private noticeT = 0;
  notice(key: string, sec: number): void {
    this.noticeEl ??= this.el.appendChild(h('div', { class: 'notice', role: 'status' }));
    this.noticeEl.textContent = t(key);
    this.noticeEl.classList.toggle('bad', key === 'fate.warn' || key === 'fate.dead');
    this.noticeEl.classList.add('on');
    this.noticeT = sec;
  }
  sound(key: string, dir?: number): void {
    if (!this.set.subtitles) return;
    const d = dir === undefined ? '' : ' · ' + t(this.where(dir));
    this.cue.textContent = `[${t(key)}${d}]`;
    this.cue.classList.add('on');
    this.cueT = 2.2;
  }
  /** Literaturzitat nach einem Geist: rund vier Sekunden im oberen Bilddrittel; Weg, Karte und Untertitel bleiben frei. */
  quote(i: number, dur = 3.2): void {
    const q = QUOTES[i];
    if (!q) return;
    this.quoteEl.replaceChildren(
      h(
        'div',
        {},
        h('p', { class: 'q', 'data-q': `«${q.ru}»` }, `«${q.ru}»`),
        lang() === 'ru' || !this.set.subtitles ? null : h('p', { class: 'tr', lang: lang() }, q[lang() as 'de' | 'en']),
        h('p', { class: 'by' }, `${q.author} · ${q.work}, ${q.year}`),
      ),
    );
    this.quoteEl.classList.add('on');
    this.quoteT = dur;
  }
  get quoting(): boolean {
    return this.quoteT > 0;
  }
  /** Ruf oder Funkspruch: russisch mit Uebersetzung. */
  spoken(key: string, said: string): void {
    if (!this.set.subtitles) return;
    this.cue.textContent = lang() === 'ru' && this.L.def.num !== 16 ? `«${said}»` : `«${said}» ${t(key)}`;
    this.cue.classList.add('on');
    this.cueT = 2.6;
  }
  /** Missionsname nach der Ankunft: links im Bild, ohne die erste Aufgabe zu verdecken */
  /** Titelkarte der Sonderakte: Zeitangabe, Ort, Republik und Jahr, mittig und langsam */
  card(over: string, big: string, rows: string[]): void {
    const e = h('div', { class: 'mcard' }, h('i', {}, over), h('b', { lang: 'ru' }, big), ...rows.map((r) => h('span', { lang: 'ru' }, r)));
    e.addEventListener('animationend', (v) => v.target === e && e.remove());
    this.el.append(e);
  }
  private meter: Counter | null = null;
  /** Klick des Zaehlers */
  tick(v: number): void {
    this.meter?.tick(v);
  }
  title(a: string, b: string): void {
    const e = h('div', { class: 'mname' }, h('b', {}, a), h('span', {}, b));
    e.addEventListener('animationend', () => e.remove());
    this.el.append(e);
  }
  objective(a: string, b: string, dur = 5): void {
    this.obj.replaceChildren(h('b', {}, a), h('span', {}, b));
    this.obj.classList.add('on');
    this.objT = dur;
  }
  showFps(v: string): void {
    this.fps.textContent = v;
  }
  update(dt: number, cam: THREE.PerspectiveCamera, dev: Device): void {
    const s = this.s,
      set = this.set,
      p = s.player;
    const [have, all] = s.goal ? s.goal.count : [s.collected.size, 9],
      unit = s.goal ? s.goal.unit[lang()] : '';
    if (this.n !== have || unit !== this.unit) {
      const was = unit === this.unit ? this.n : -1;
      this.n = have;
      this.unit = unit;
      if (s.goal) this.recount(all);
      this.cnt.textContent = s.goal ? `${unit} ${have}` : String(have);
      this.cntOf.textContent = ` / ${all}`;
      this.pips.forEach((e, i) => {
        e.classList.toggle('on', i < this.n);
        e.classList.toggle('new', was >= 0 && i === this.n - 1);
      });
    }
    // Messgeraet der Zone: erscheint, sobald man es wirklich an sich genommen hat
    const D = s.dose;
    if (D?.armed) {
      if (!this.meter) {
        this.meter = new Counter();
        this.el.append(this.meter.el);
      }
      this.meter.update(dt, D, this.set.calmFlash);
      this.meter.el.setAttribute('aria-label', `${t('hud.dose')} ${D.zone} / 4, ${Math.round(D.v)} %`);
    }
    const L = s.light,
      cd = L.cooldown > 0;
    this.cell.className = 'cell' + (cd ? ' cd' : L.energy < 20 ? ' low' : '');
    this.fill.style.width = `${cd ? (1 - L.cooldown / STUN_LOCK) * 100 : L.energy}%`;
    const tx = cd ? `${t('hud.cooldown')} ${L.cooldown.toFixed(1)} s` : `${Math.round(L.energy)}%`;
    if (this.pct.textContent !== tx) this.pct.textContent = tx;
    for (const [k, e] of [
      ['capT', this.cap],
      ['cueT', this.cue],
      ['objT', this.obj],
      ['voiceT', this.voiceEl],
    ] as const)
      if (this[k] > 0) {
        this[k] -= dt;
        if (this[k] <= 0) e.classList.remove('on');
      }
    const st = this.stam.firstElementChild as HTMLElement;
    this.stam.classList.toggle('on', p.stamina < 0.97 && s.hidden < 0);
    st.style.width = `${p.stamina * 100}%`;
    this.slit.classList.toggle('on', s.hidden >= 0 && s.lockerPhase === 'in');
    const f = s.focus,
      later = f || !set.hints ? null : s.section,
      stun = s.light.stunReady && s.foes.some((E) => E.dangerous) && s.stunTarget();
    this.dot.style.display = set.crosshair && s.hidden < 0 ? '' : 'none';
    this.dot.classList.toggle('hot', !!f);
    // Belichtung: der Ring schliesst sich, solange er im Kegel steht
    const B = s.beam,
      X = s.folk.clash?.st === 'wind' ? s.folk.clash : null,
      W = X || s.folk.fall ? null : s.bureau.inWay();
    this.burn.classList.toggle('on', !!B || !!X);
    this.burn.classList.toggle('alarm', !!X);
    if (X) this.burn.style.setProperty('--k', Math.max(0, 1 - X.t / X.win).toFixed(3));
    else if (B) this.burn.style.setProperty('--k', B.v.toFixed(3));
    this.prm.classList.remove('urgent');
    if (X || W) {
      // Konter: gilt vor allem anderen, was hier gerade moeglich waere
      this.prompt(dev === 'touch' ? '●' : keyLabel('interact', set, dev), t(X ? 'a.counter' : 'a.wayshove'), true, 50, 60);
      this.prm.classList.add('urgent');
    } else if (B) this.prompt('', t('prompt.beam'), true, 50, 58);
    else if (stun && s.refocus <= 0) this.prompt(keyLabel('light', set, dev), t('prompt.stun'), true, 50, 58);
    else if (s.hidden >= 0) {
      // Oben: Unten stehen Untertitel und Hinweise, oft gerade in diesem Augenblick
      const C = s.bursts.chance;
      if (C !== null) {
        // Jemand steht draussen. Hell wird der Hinweis erst, wenn die Tuer ihn wirklich traefe
        this.prompt(
          dev === 'kb'
            ? `${keyLabel('sprint', set, dev)} + ${keyLabel('interact', set, dev)}`
            : dev === 'pad'
              ? keyLabel('shove', set, dev)
              : '●',
          t('prompt.burst'),
          C,
          50,
          26,
        );
        if (C) this.prm.classList.add('urgent');
      } else if (s.lockerPhase === 'in') this.prompt(keyLabel('interact', set, dev), t('prompt.leave'), true, 50, 26);
      else this.prm.style.opacity = '0';
    } else if (f && set.hints) {
      this.v.set(f.x, f.y, f.z).project(cam);
      const x = Math.min(80, Math.max(20, (this.v.x * 0.5 + 0.5) * 100)),
        y = Math.min(80, Math.max(20, (-this.v.y * 0.5 + 0.5) * 100 + 9));
      this.prompt(
        f.ok ? keyLabel('interact', set, dev) : '–',
        (f.kind === 'item' ? `${t(f.key)}: ${f.text![lang()]}` : f.text ? f.text[lang()] : t(f.key)) +
          (f.kind === 'civ' && s.bureau.blocks(f.id) ? `  ·  ${keyLabel('shove', set, dev)} ${t('a.shove')}` : ''),
        f.ok,
        x,
        y,
      );
    } else if (later) {
      // Nur ein Hinweis, keine Fehlermeldung: roemische Ziffer wie auf dem Streifen
      this.v.set(later.x, later.y, later.z).project(cam);
      const x = Math.min(80, Math.max(20, (this.v.x * 0.5 + 0.5) * 100)),
        y = Math.min(80, Math.max(20, (-this.v.y * 0.5 + 0.5) * 100 + 9)),
        r = ['I', 'II', 'III'][later.n - 1];
      this.prompt(r, t('prompt.section', { n: r, k: later.need }), true, x, y);
      this.prm.classList.add('sec');
    } else this.prm.style.opacity = '0';
    if (!stun && s.edge) this.over(s.edge, dev);
    this.grip(dev);
    const sg = s.sign;
    this.signEl.classList.toggle('on', !!sg);
    if (sg) {
      const tx2 = t(sg.key);
      if (this.signT.textContent !== tx2) this.signT.textContent = tx2;
      this.signEl.classList.toggle('good', sg.good);
      this.signB.style.width = `${Math.max(0, Math.min(1, sg.v)) * 100}%`;
    }
    this.compass(dt, dev);
    this.track();
    if (this.findT > 0 && (this.findT -= dt) <= 0) {
      this.findEl?.remove();
      this.findEl = null;
    }
    if (this.talkBar && s.talk) this.talkBar.style.width = `${Math.max(0, 1 - s.talk.t / s.talk.dur) * 100}%`;
    if (this.mapOpen) this.drawMap(dt);
    if (this.cup) {
      this.cup.draw((this.cup.t += dt));
      if (this.cup.t > 5.5) {
        this.cup.el.remove();
        this.cup = null;
      }
    }
    if (this.inv) this.refreshInv();
    this.sack?.update(dt);
    this.quick.update();
    // Ein Griff, ein Verhoer oder ein Hieb: dafuer braucht er die Haende
    if (this.sack && (s.bureau.pinned || s.folk.clash || s.state !== 'playing')) this.onBag();
    if (this.paperT > 0) {
      this.paperT -= dt;
      if (this.paperT <= 0 || this.mapOpen || this.inv) {
        this.paperT = 0;
        this.paperEl?.remove();
        this.paperEl = null;
      }
    }
    if (this.noticeT > 0 && (this.noticeT -= dt) <= 0) this.noticeEl?.classList.remove('on');
    if (this.quoteT > 0) {
      this.quoteT -= dt;
      if (this.quoteT <= 0) this.quoteEl.classList.remove('on');
    }
    this.touch.classList.toggle('on', dev === 'touch' || set.touch === 'on');
  }
  private pipBox!: HTMLElement;
  /** Neue Phase, neue Einheit: die Marken folgen der wirklichen Zahl der Teilziele. */
  private recount(n: number): void {
    while (this.pips.length > n) this.pips.pop()!.remove();
    while (this.pips.length < n) {
      const e = h('i');
      this.pips.push(e);
      this.pipBox.append(e);
    }
  }
  private prompt(k: string, x: string, ok: boolean, px: number, py: number): void {
    const H = this.s.hold ?? this.s.homes.job;
    this.prm.style.setProperty('--hold', H ? `${Math.min(1, H.t / H.need) * 100}%` : '0%');
    this.prmK.textContent = k;
    this.prmT.textContent = x;
    this.prm.className = 'prm' + (ok ? '' : ' no');
    this.prm.style.left = px + '%';
    this.prm.style.top = py + '%';
    this.prm.style.opacity = '1';
  }
  private drawMap(dt: number): void {
    const g = this.cv.getContext('2d')!,
      S = this.size,
      s = this.s,
      top = Math.round(S * 0.085),
      k = this.set.bigText ? 1.45 : 1;
    this.pulse += dt;
    g.drawImage(this.base, 0, 0);
    g.save();
    g.translate(0, top);
    if (this.set.mapHelp || s.o.difficulty === 'easy') {
      this.routeT -= dt;
      if (this.routeT <= 0) {
        this.routeT = 1.5;
        this.route = this.findRoute();
      }
      if (this.route) {
        g.strokeStyle = 'rgba(179,36,29,.45)';
        g.lineWidth = S * 0.005;
        g.setLineDash([S * 0.012, S * 0.012]);
        g.beginPath();
        this.route.forEach((q, i) => (i ? g.lineTo(this.P.x(q[0]), this.P.y(q[1])) : g.moveTo(this.P.x(q[0]), this.P.y(q[1]))));
        g.stroke();
        g.setLineDash([]);
      }
    }
    // Zwei Fluchtwege, zum Vorbereiten ab dem sechsten Plakat (Zusatznaechte: ab der letzten Phase)
    const two = s.stage >= (s.goal ? 7 : 6);
    if (two) {
      this.routes();
      this.ways.forEach(({ p: w, ride }, i) => {
        if (w.length < 2) return;
        g.strokeStyle = i ? 'rgba(52,70,92,.62)' : 'rgba(150,84,26,.66)';
        g.lineWidth = S * 0.0052 * k;
        g.setLineDash(i ? [S * 0.004, S * 0.011] : [S * 0.016, S * 0.009]);
        g.lineCap = 'round';
        g.beginPath();
        w.forEach((q, j) => (j && ride?.i !== j - 1 ? g.lineTo(this.P.x(q[0]), this.P.y(q[1])) : g.moveTo(this.P.x(q[0]), this.P.y(q[1]))));
        g.stroke();
        g.setLineDash([]);
        if (ride && w[ride.i + 1]) {
          // Seilstrecke: duenne durchgezogene Linie mit Endpunkten
          g.lineWidth = S * 0.0026 * k;
          g.beginPath();
          for (const q of [w[ride.i], w[ride.i + 1]]) g.lineTo(this.P.x(q[0]), this.P.y(q[1]));
          g.stroke();
        }
        const m = w[Math.floor(w.length * (i ? 0.42 : 0.5))],
          x = this.P.x(m[0]),
          y = this.P.y(m[1]),
          r = S * 0.0165 * k;
        g.fillStyle = i ? '#34465c' : '#96541a';
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
        g.fillStyle = '#f6efd6';
        g.font = `600 ${r * 1.4}px Oswald, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(i ? 'Б' : 'А', x, y + r * 0.06);
      });
    }
    this.shown = [];
    ruleGlyph(g, this.L.def.night.rule, S * 0.5, -S * 0.043, S * 0.03);
    if (two) this.risks(g, S, k);
    for (const m of markers(s, this.P)) {
      if (m.kind !== 'friend') this.shown.push(m.id);
      if (m.kind === 'friend') {
        // Weinroter Schal als Zeichen: M im blauen Feld
        const r = S * 0.016 * k;
        if (m.to) {
          g.strokeStyle = '#2b3d63';
          g.lineWidth = S * 0.0034;
          g.setLineDash([S * 0.007, S * 0.008]);
          g.lineDashOffset = -this.pulse * S * 0.012;
          g.beginPath();
          g.moveTo(m.x, m.y);
          g.lineTo(m.to.x, m.to.y);
          g.stroke();
          g.setLineDash([]);
          g.beginPath();
          g.arc(m.to.x, m.to.y, r * 0.8, 0, 7);
          g.stroke();
        }
        g.fillStyle = '#2b3d63';
        g.strokeStyle = '#8a1d2c';
        g.lineWidth = r * 0.42;
        g.beginPath();
        g.arc(m.x, m.y, r, 0, 7);
        g.fill();
        g.stroke();
        g.fillStyle = '#f6efd6';
        g.font = `700 ${r * 1.35}px Oswald, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('М', m.x, m.y + r * 0.08);
        continue;
      }
      if (m.kind === 'poster' && m.floor !== undefined) {
        // Innenraum: Eingang und Geschoss
        if (m.door) {
          const r = S * 0.0085 * k;
          g.strokeStyle = 'rgba(179,36,29,.8)';
          g.lineWidth = S * 0.0026;
          g.setLineDash([S * 0.004, S * 0.004]);
          g.beginPath();
          g.moveTo(m.door.x, m.door.y);
          g.lineTo(m.x, m.y);
          g.stroke();
          g.setLineDash([]);
          g.fillStyle = '#f6efd6';
          g.strokeStyle = '#b3241d';
          g.lineWidth = S * 0.0034;
          g.fillRect(m.door.x - r, m.door.y - r, r * 2, r * 2);
          g.strokeRect(m.door.x - r, m.door.y - r, r * 2, r * 2);
        }
        if (m.floor !== 1) {
          // Schild unter dem Zeichen: Geschoss, gross genug fuer einen Blick im Laufen
          const f = S * 0.026 * k,
            tx = m.floor < 0 ? 'подвал' : `${m.floor} эт.`;
          g.font = `600 ${f}px Oswald, sans-serif`;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          const w = g.measureText(tx).width + f * 0.7,
            y = m.y + S * 0.037 * k;
          g.fillStyle = '#7c1a15';
          g.fillRect(m.x - w / 2, y - f * 0.66, w, f * 1.32);
          g.fillStyle = '#f6efd6';
          g.fillText(tx, m.x, y + f * 0.05);
        }
      }
      if (m.kind === 'poster') this.poster(g, m.x, m.y, S * 0.019 * k * (1 + 0.1 * Math.sin(this.pulse * 3.2)), m.level - s.player.y);
      else if (m.kind === 'exit') {
        const r = S * 0.026 * k * (1 + 0.12 * Math.sin(this.pulse * 4));
        g.strokeStyle = '#b3241d';
        g.lineWidth = S * 0.006;
        g.strokeRect(m.x - r, m.y - r, r * 2, r * 2);
        g.fillStyle = '#b3241d';
        g.beginPath();
        g.moveTo(m.x - r * 0.5, m.y - r * 0.55);
        g.lineTo(m.x + r * 0.6, m.y);
        g.lineTo(m.x - r * 0.5, m.y + r * 0.55);
        g.fill();
      } else if (m.kind === 'player') {
        const r = S * 0.021 * k;
        g.save();
        g.translate(m.x, m.y);
        g.rotate(this.P.heading(s.player.yaw));
        g.beginPath();
        g.moveTo(0, -r * 1.25);
        g.lineTo(r * 0.8, r * 0.85);
        g.lineTo(0, r * 0.4);
        g.lineTo(-r * 0.8, r * 0.85);
        g.closePath();
        g.fillStyle = '#f6efd6';
        g.strokeStyle = '#15120d';
        g.lineWidth = S * 0.0045;
        g.stroke();
        g.fill();
        g.restore();
      }
    }
    g.restore();
    const y = this.cv.height - S * 0.024,
      fz = S * 0.026 * (k > 1 ? 1.15 : 1);
    g.font = `400 ${fz}px "PT Serif", serif`;
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    let x = S * 0.034;
    const it = (d: (cx: number) => void, a: string): void => {
      d(x + fz * 0.5);
      g.fillStyle = '#26211a';
      g.font = `400 ${fz}px "PT Serif", serif`;
      g.fillText(a, x + fz * 1.25, y);
      x += fz * 1.9 + g.measureText(a).width;
    };
    it(
      (c) => {
        g.fillStyle = '#f6efd6';
        g.strokeStyle = '#15120d';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(c, y - fz * 0.55);
        g.lineTo(c + fz * 0.4, y + fz * 0.45);
        g.lineTo(c - fz * 0.4, y + fz * 0.45);
        g.closePath();
        g.fill();
        g.stroke();
      },
      `Вы · ${t('map.you')}`,
    );
    it((c) => this.poster(g, c, y, fz * 0.42, 0), s.goal ? `Цель · ${t('map.goal')}` : `Плакат · ${t('map.poster')}`);
    it((c) => starPath(g, c, y, fz * 0.5, '#b3241d'), `Ориентир · ${t('map.landmark')}`);
    if (s.done)
      it(
        (c) => {
          g.strokeStyle = '#b3241d';
          g.lineWidth = 3;
          g.strokeRect(c - fz * 0.4, y - fz * 0.4, fz * 0.8, fz * 0.8);
        },
        `Выход · ${t('map.exit')}`,
      );
    else if (s.stage >= 6 || !s.player.zone)
      it(
        (c) => {
          g.fillStyle = '#2b3d63';
          g.strokeStyle = '#8a1d2c';
          g.lineWidth = 3;
          g.beginPath();
          g.arc(c, y, fz * 0.38, 0, 7);
          g.fill();
          g.stroke();
        },
        `Миша · ${t(s.friend.dead ? 'map.friendDead' : s.friend.order > 1 ? 'map.friend' + s.friend.order : s.friend.phase === 'moving' ? 'map.friendMoving' : s.friend.following ? 'map.friendWith' : 'map.friend')}`,
      );
    else if (s.player.zone)
      it(
        (c) => {
          g.fillStyle = '#ece4c8';
          g.strokeStyle = '#2c2820';
          g.lineWidth = 2;
          g.fillRect(c - fz * 0.4, y - fz * 0.35, fz * 0.8, fz * 0.7);
          g.strokeRect(c - fz * 0.4, y - fz * 0.35, fz * 0.8, fz * 0.7);
        },
        this.L.b.zones[s.player.zone].name + ' · ' + this.floorLabel(),
      );
  }
  private floorLabel(): string {
    // Wohnungen zaehlen die Stockwerke ihres Treppenhauses
    const z = this.L.b.zones[this.L.b.house(this.s.player.zone)],
      f = Math.max(0, Math.round((this.s.player.y - z.y0 - 1.1) / 2.8));
    return `${f + 1}. эт.`;
  }
  /** Gewaehlter Fluchtweg des Kompasses: 0 = А, 1 = Б; Tasten 1 und 2 wechseln ab 9/9. */ way = 0;
  private compassEl: HTMLElement | null = null;
  /** Kompass: ab 9/9 eine kleine Marke in Richtung des naechsten Wegpunkts auf dem gewaehlten Weg. */
  private compass(dt: number, dev: Device): void {
    const s = this.s;
    if (!s.mods.compass || !s.done || s.state !== 'playing') return;
    void dt;
    this.routes();
    if (!this.compassEl) {
      this.compassEl = h('div', { class: 'compass' }, h('i', {}, '▲'), h('span', {}));
      this.el.append(this.compassEl);
    }
    const W = this.ways[this.way] ?? { p: [] },
      w = W.p,
      p = s.player;
    let k = 0,
      bd = 1e9;
    w.forEach((q, i) => {
      const d = Math.hypot(q[0] - p.x, q[1] - p.z);
      if (d < bd) {
        bd = d;
        k = i;
      }
    });
    const to = w[Math.min(w.length - 1, k + 2)];
    if (!to) return;
    const left = Math.hypot(to[0] - p.x, to[1] - p.z, to[2] - p.y) + Hud.span(W, Math.min(w.length - 1, k + 2));
    const a = Math.atan2(-(to[0] - p.x), -(to[1] - p.z)) - p.yaw;
    (this.compassEl.firstElementChild as HTMLElement).style.transform = `rotate(${-a}rad)`;
    const tx = `${this.way ? 'Б' : 'А'} · ${Math.round(left)} m${dev === 'kb' ? ' · ' + keyLabel('route', this.set, dev) : dev === 'pad' ? ' · R3' : ''}`,
      e = this.compassEl.lastElementChild as HTMLElement;
    if (e.textContent !== tx) e.textContent = tx;
  }
  /** Beide Fluchtwege mit ihrem Risiko und der Laenge ab dem letzten Fundort. */
  private risks(g: G, S: number, k: number): void {
    const f = S * 0.0235 * (k > 1 ? 1.2 : 1),
      R = this.plans,
      y0 = S * 0.03,
      l = lang();
    R.forEach((r, i) => {
      const w = this.ways[i] ?? { p: [] },
        m = Hud.span(w);
      const x = S * 0.05,
        y = y0 + i * f * 1.75 + f,
        tx = `${r.name[l]} · ${Math.round(m / 5) * 5} m${w.ride ? ` + ${w.ride.sec} s ${t('map.ride')}` : ''}`;
      g.font = `600 ${f}px Oswald, sans-serif`;
      g.textBaseline = 'middle';
      const q = g.measureText(tx).width;
      g.fillStyle = 'rgba(222,212,182,.94)';
      g.fillRect(x - f * 0.3, y - f * 0.8, q + f * 2.6, f * 1.6);
      g.fillStyle = i ? '#34465c' : '#96541a';
      g.fillRect(x - f * 0.3, y - f * 0.8, f * 1.5, f * 1.6);
      g.fillStyle = '#f6efd6';
      g.textAlign = 'center';
      g.fillText(i ? 'Б' : 'А', x + f * 0.45, y + f * 0.05);
      g.fillStyle = '#26211a';
      g.textAlign = 'left';
      g.fillText(tx, x + f * 1.65, y + f * 0.05);
    });
  }
  private poster(g: G, x: number, y: number, r: number, dh: number): void {
    // Geknickter roter Papierstreifen: dasselbe Zeichen haengt am wirklichen Plakat
    g.fillStyle = '#7c1a15';
    g.beginPath();
    g.moveTo(x + r * 0.35, y - r * 1.5);
    g.lineTo(x + r * 1.75, y - r * 0.55);
    g.lineTo(x + r * 1.35, y - r * 0.1);
    g.lineTo(x + r * 0.1, y - r * 1.02);
    g.fill();
    g.fillStyle = '#b3241d';
    g.strokeStyle = '#f6efd6';
    g.lineWidth = r * 0.3;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
    g.stroke();
    g.fillStyle = '#f6efd6';
    g.fillRect(x - r * 0.32, y - r * 0.5, r * 0.64, r);
    if (Math.abs(dh) > 2.2) {
      g.fillStyle = '#26211a';
      const s = dh > 0 ? -1 : 1;
      g.beginPath();
      g.moveTo(x + r * 1.5, y + s * r * 0.75);
      g.lineTo(x + r * 2.2, y - s * r * 0.45);
      g.lineTo(x + r * 0.8, y - s * r * 0.45);
      g.fill();
    }
  }
  private findRoute(): [number, number][] | null {
    const s = this.s,
      N = this.L.nav,
      p = s.player;
    let best: [number, number][] | null = null,
      bd = 1e9;
    const T = s.exitOpen
      ? [this.L.b.exit]
      : s.goal
        ? s.goal.marks.map((q) => ({ x: q.x, y: q.y - 1.2, z: q.z }))
        : s.active.map((i) => {
            const q = s.spot(i);
            return { x: q.x + q.nx * 0.9, y: q.y - 1.5, z: q.z + q.nz * 0.9 };
          });
    for (const q of T) {
      const r = N.path(p.x, p.y, p.z, q.x, q.y, q.z, 150000);
      if (!r) continue;
      let d = 0;
      for (let i = 1; i < r.length; i++) d += Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z);
      if (d < bd) {
        bd = d;
        best = r.map((n) => [n.x, n.z]);
      }
    }
    return best;
  }
  /** Offene Umhaengetasche */ private sack: SatchelView | null = null;
  /** Schliessen per Zeiger, Taste oder Knopf laeuft ueber die Anwendung (Klang) */ onBag: () => void = () => this.toggleInventory(false);
  /** Warum etwas nicht geht: in der offenen Tasche auf ihrem Zettel, sonst als Zeile */
  refuse(key: string): void {
    if (this.sack) this.sack.refuse(key);
    else this.caption(t(key), 2.4);
  }
  toggleInventory(v = !this.inv, dev: Device = 'kb', swap = -1): boolean {
    if (this.inv) {
      this.sack?.dispose();
      this.sack = this.inv = this.iv = null;
      this.input.closeBag();
    }
    if (!v) return false;
    if (this.mapOpen) this.toggleMap(false);
    const k = { light: keyLabel('light', this.set, dev), stun: keyLabel('stun', this.set, dev) },
      tl = h('div'),
      iv = {
        lamp: h('p'),
        bat: h('h4'),
        gear: h('h4'),
        cnt: h('h4'),
        pp: h('div', { class: 'pp' }),
        none: h('p', {}, t('inv.empty')),
        stat: h('p', { class: 'st' }),
        ids: [] as string[],
      };
    tl.innerHTML =
      '<svg viewBox="0 0 160 60" aria-hidden="true"><path d="M8 20h86l14-6h14l22-9v50l-22-9h-14l-14-6H8z" fill="#3a3f36"/><path d="M122 14l22-9v50l-22-9z" fill="#8d9296"/><path d="M146 6h6v48h-6z" fill="#e8d9a4"/><path d="M20 20v20M30 20v20M40 20v20M50 20v20M60 20v20" stroke="#1d201b" stroke-width="3"/><path d="M72 15h18v6H72z" fill="#b3241d"/></svg>';
    this.iv = iv;
    this.inv = h(
      'div',
      { class: 'inv' },
      h('h3', {}, t('bag.task')),
      h('div', { class: 'tl' }, tl, h('div', {}, h('b', {}, t('inv.torch')), iv.lamp)),
      h('p', { style: 'margin-top:.6rem' }, t('inv.torchD', k)),
      iv.bat,
      iv.gear,
      iv.cnt,
      iv.none,
      iv.pp,
      iv.stat,
    );
    this.refreshInv();
    this.sack = new SatchelView(this.s, this.input, this.set, this.inv, swap, () => this.onBag());
    this.el.append(this.sack.el);
    this.input.openBag((c) => this.sack?.cmd(c));
    return true;
  }
  /** Jedes Bild: schreibt nur, was sich geaendert hat. Neue Plakate erscheinen, waehrend die Taschen offen sind. */
  private gearText(): string {
    const s = this.s,
      l = lang(),
      P = [s.gear.body, s.gear.kit]
        .filter((q) => q !== null)
        .map((id) => {
          const g = gear(id),
            x = id === 'weste' && s.spent.vest ? ` (${t('gear.damaged')})` : '';
          return g.name[l] + x;
        });
    const B = [...s.homes.bag].filter(([, n]) => n > 0).map(([k, n]) => LOOT[k].name[l] + (n > 1 ? ` ×${n}` : '')),
      S = s.homes.secrets,
      own = B.length || S ? ` — ${t('bag.title')}: ${B.join(' · ') || '–'} · ${t('bag.secrets')} ${s.homes.secretsFound}/${S}` : '';
    return `${t('gear.title')}: ${P.join(' · ') || t('gear.none')}${own}`;
  }
  private refreshInv(): void {
    const v = this.iv,
      s = this.s;
    if (!v) return;
    const L = s.light,
      put = (e: HTMLElement, x: string): void => {
        if (e.textContent !== x) e.textContent = x;
      },
      state =
        s.lampOut > 0 ? t('inv.dead') : L.cooldown > 0 ? `${t('hud.cooldown')} ${L.cooldown.toFixed(1)} s` : t(L.on ? 'inv.on' : 'inv.off');
    put(v.lamp, `${Math.round(L.energy)} % · ${state}`);
    put(v.bat, `${t('inv.batteries')}: ${s.batteriesTaken.size} / ${this.L.b.batteries.length}`);
    put(v.gear, this.gearText());
    put(
      v.cnt,
      s.goal
        ? `${s.goal.unit[lang()]}: ${s.goal.count.join(' / ')} · ${s.goal.task[lang()]}`
        : `${t('inv.posters')}: ${s.collected.size} / 9`,
    );
    put(
      v.stat,
      `${t('inv.chapter')} ${numberOf(this.L.def.num).replace(/ \/ .*/, '')}: ${this.L.def.city[lang()]} · ${t('inv.time')} ${time(s.time)} · ${t('inv.next')}: ${s.exitOpen ? t('map.exit') : s.goal ? s.goal.marks.length : s.active.length}`,
    );
    if (s.goal) {
      // Papiere dieser Nacht statt der Plakate; sie bleiben bis zum Schluss lesbar
      const key = s.goal.papers.map((q) => q.id + q.rows.join()).join(';');
      v.none.style.display = s.goal.papers.length ? 'none' : '';
      put(v.none, t('inv.noPapers'));
      if (v.ids[0] !== key) {
        v.ids[0] = key;
        v.pp.replaceChildren(...s.goal.papers.map((q) => paperCard(q)));
        v.pp.classList.add('papers');
      }
      return;
    }
    v.none.style.display = s.collected.size ? 'none' : '';
    for (const id of s.collected) {
      if (v.ids.includes(id)) continue;
      const c = h('canvas', { width: 160, height: 240 }),
        e = posterById(id);
      if (e) {
        drawPoster(c.getContext('2d')!, 160, 240, e.spec, e.level * 10 + e.n);
        c.title = e.title.ru;
      }
      v.pp.append(c);
      v.ids.push(id);
    }
  }
  private buildTouch(): HTMLElement {
    const I = this.input,
      k = h('i'),
      joy = h('div', { class: 'joy' }, k),
      look = h('div', { class: 'look' });
    let jid = -1,
      lid = -1,
      lx = 0,
      ly = 0;
    const mv = (e: PointerEvent): void => {
      const r = joy.getBoundingClientRect(),
        R = r.width / 2;
      let x = (e.clientX - r.left - R) / R,
        y = (e.clientY - r.top - R) / R;
      const l = Math.hypot(x, y);
      if (l > 1) {
        x /= l;
        y /= l;
      }
      k.style.transform = `translate(${x * R * 0.9}px,${y * R * 0.9}px)`;
      const q = l < 0.16 ? 0 : 1;
      I.touch.mx = x * q;
      I.touch.mz = y * q;
    };
    const up = (): void => {
      jid = -1;
      I.touch.mx = I.touch.mz = 0;
      k.style.transform = '';
    };
    joy.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      jid = e.pointerId;
      hold(joy, e.pointerId);
      mv(e);
    });
    joy.addEventListener('pointermove', (e) => {
      if (e.pointerId === jid) mv(e);
    });
    joy.addEventListener('pointerup', up);
    joy.addEventListener('pointercancel', up);
    look.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      e.preventDefault();
      lid = e.pointerId;
      lx = e.clientX;
      ly = e.clientY;
      hold(look, e.pointerId);
    });
    look.addEventListener('pointermove', (e) => {
      if (e.pointerId !== lid) return;
      I.look((e.clientX - lx) * 0.0052 * this.set.sens, (e.clientY - ly) * 0.0044 * this.set.sens);
      lx = e.clientX;
      ly = e.clientY;
    });
    const le = (): void => {
      lid = -1;
    };
    look.addEventListener('pointerup', le);
    look.addEventListener('pointercancel', le);
    const btn = (txt: string, r: string, b: string, f: (e: HTMLElement) => void, u?: () => void): HTMLElement => {
      const e = h('button', { class: 'tb', style: `right:${r};bottom:${b}` }, txt);
      e.addEventListener('pointerdown', (q) => {
        q.preventDefault();
        q.stopPropagation();
        f(e);
      });
      if (u) {
        e.addEventListener('pointerup', u);
        e.addEventListener('pointercancel', u);
      }
      return e;
    };
    const el = h(
      'div',
      { class: 'touch' },
      look,
      joy,
      btn(t('a.interact').split(' ')[0], '4vw', '7vh', () => I.tap('interact')),
      btn(t('a.light').split(' ')[0], '4vw', '27vh', () => I.tap('light')),
      btn(t('a.map'), 'calc(4vw + 18vmin)', '16vh', () => I.tap('map')),
      btn(
        t('a.sprint'),
        'calc(4vw + 36vmin)',
        '7vh',
        () => {
          I.touch.sprint = true;
        },
        () => {
          I.touch.sprint = false;
        },
      ),
      btn('II', '4vw', '80vh', () => I.tap('pause')),
      (this.pushBtn = btn(
        t('a.shove'),
        'calc(4vw + 36vmin)',
        '37vh',
        () => {
          I.touch.shove = true;
          I.tap('shove');
        },
        () => {
          I.touch.shove = false;
        },
      )),
      btn('МИ', 'calc(4vw + 18vmin)', '55vh', () => I.tap('ally')),
      btn('▣', 'calc(4vw + 36vmin)', '66vh', () => I.tap('inventory')),
      btn(t('a.crouch'), 'calc(4vw + 18vmin)', '37vh', (e) => {
        I.touch.crouch = !I.touch.crouch;
        e.classList.toggle('on', I.touch.crouch);
      }),
    );
    this.pushBtn.classList.add('push');
    return el;
  }
  dispose(): void {
    this.input.talking = this.input.gripped = false;
    this.el.remove();
    this.route = null;
  }
}
