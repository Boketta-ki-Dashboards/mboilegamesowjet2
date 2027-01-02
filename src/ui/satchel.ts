import type { Input } from '../engine/input';
import type { Settings } from '../engine/settings';
import { keyLabel } from '../engine/input';
import { lang, t } from '../i18n/strings';
import type { GameSession } from '../gameplay/session';
import { FX, ITEM, type FxId, type ItemId, QUICK, SLOTS } from '../story/items';
import { itemGeo } from '../render/itemkit';
import { h } from './dom';
import { paint, solid, type Solid } from './paint3d';

const shapes = new Map<ItemId, Solid>();
const shape = (id: ItemId): Solid => {
  let s = shapes.get(id);
  if (!s) shapes.set(id, (s = solid(itemGeo(id))));
  return s;
};
/** Gezeichnetes Bild eines Gegenstands, einmal je Groesse gemalt */
const shots = new Map<string, HTMLCanvasElement>();
export function itemIcon(id: ItemId, px = 72): HTMLCanvasElement {
  const key = id + px;
  let c = shots.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = px;
    paint(c, shape(id), id === 'battery' || id === 'cell50' || id === 'pradio' ? 0.5 : 0.65, 0.42);
    shots.set(key, c);
  }
  const o = document.createElement('canvas');
  o.width = o.height = px;
  o.getContext('2d')!.drawImage(c, 0, 0);
  return o;
}
export type BagCmd = 'up' | 'down' | 'left' | 'right' | 'use' | 'drop' | 'move' | 'bind' | 'close' | 'q1' | 'q2' | 'q3';
/** Name und Restzeit laufender Wirkungen */
export const fxName = (k: FxId): string => ITEM[k].name[lang()];

/**
 * Die geoeffnete Umhaengetasche: acht Faecher, drei Schlaufen fuer den Schnellgriff, rechts der Zettel zum gewaehlten Gegenstand und
 * darunter das Aufgabenfach. Die Welt laeuft weiter; nur die Kamera ruht.
 */
export class SatchelView {
  readonly el: HTMLElement;
  private sel = 0;
  /** Aufgenommener Stapel (Tastatur, Controller oder Ziehen) */ private held = -1;
  private cur: HTMLElement;
  private ghost: HTMLElement;
  private cells: HTMLElement[] = [];
  private loops: HTMLElement[] = [];
  private keys: string[] = [];
  private card: HTMLElement;
  private big: HTMLCanvasElement;
  private cardKey = '';
  private fx: HTMLElement;
  private drag: { from: number; x: number; y: number; on: boolean } | null = null;
  private note: HTMLElement;
  private noteT = 0;
  private turn = 0;
  constructor(
    private s: GameSession,
    private input: Input,
    private set: Settings,
    /** Aufgabenfach: Plakate, Papiere, Lampe, Ausruestung */ task: HTMLElement,
    /** Gegenstand am Boden, fuer den Platz gebraucht wird; -1 = keiner */ private swap: number,
    private close: () => void,
  ) {
    const dev = input.device;
    this.big = h('canvas', { width: 150, height: 150 });
    this.card = h('div', { class: 'card' });
    this.fx = h('div', { class: 'run' });
    this.note = h('p', { class: 'say', 'aria-live': 'polite' });
    this.cur = h('div', { class: 'cur' });
    this.cur.innerHTML =
      '<svg viewBox="0 0 26 34" aria-hidden="true"><path d="M3 2l17 17-8 .7 4.600 9.300-4.400 2.200-4.500-9.400L3 27z" fill="#efe4c4" stroke="#1c1813" stroke-width="1.600" stroke-linejoin="round"/><path d="M5.200 7.500v14" stroke="#b3241d" stroke-width="2.200"/></svg>';
    this.ghost = h('div', { class: 'ghost' });
    const grid = h('div', { class: 'grid', role: 'listbox', 'aria-label': t('inv.title') });
    for (let i = 0; i < SLOTS; i++) {
      const c = h('button', { class: 'slot', type: 'button', tabIndex: -1, 'data-i': i });
      this.cells.push(c);
      grid.append(c);
    }
    const loops = h('div', { class: 'loops' }, h('small', {}, t('bag.quick')));
    for (let i = 0; i < QUICK; i++) {
      const c = h('button', { class: 'loop', type: 'button', tabIndex: -1, 'data-q': i });
      this.loops.push(c);
      loops.append(c);
    }
    this.el = h(
      'div',
      { class: 'sack' + (dev === 'touch' ? ' tch' : '') },
      h(
        'div',
        { class: 'sackin' },
        h(
          'div',
          { class: 'pouch' },
          h('div', { class: 'flap' }, h('i'), h('b', {}, t('inv.title')), h('small', { lang: 'ru' }, 'СУМКА · 1976'), h('i')),
          grid,
          loops,
          h('p', { class: 'hint' }, this.help()),
          this.note,
        ),
        h('div', { class: 'papers2' }, this.card, this.fx, task),
      ),
      this.ghost,
      this.cur,
    );
    this.wire();
    if (swap >= 0) this.tell(t('bag.swap', { n: this.ground ? ITEM[this.ground.id].name[lang()] : '' }), 30);
    const f = s.sack.slots.findIndex((q) => q);
    this.sel = Math.max(0, f);
    this.update(0, true);
  }
  private get ground(): { id: ItemId } | undefined {
    return this.swap >= 0 ? this.s.sack.ground[this.swap] : undefined;
  }
  private help(): string {
    const d = this.input.device,
      c = keyLabel('inventory', this.set, d);
    return d === 'pad' ? t('bag.helpPad') : d === 'touch' ? t('bag.helpTouch') : t('bag.help', { c });
  }
  private tell(x: string, sec = 2.6): void {
    this.note.textContent = x;
    this.noteT = sec;
  }
  private at(e: PointerEvent): { slot: number; loop: number; out: boolean } {
    const q = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null,
      c = q?.closest<HTMLElement>('.slot,.loop');
    return { slot: Number(c?.dataset.i ?? -1), loop: Number(c?.dataset.q ?? -1), out: !q?.closest('.sackin') };
  }
  private wire(): void {
    const E = this.el;
    E.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'touch') {
        this.cur.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
        this.cur.classList.add('on');
      }
      const D = this.drag;
      if (!D) return;
      if (!D.on && Math.hypot(e.clientX - D.x, e.clientY - D.y) > 9) {
        D.on = true;
        const q = this.s.sack.slots[D.from];
        if (q) this.ghost.replaceChildren(itemIcon(q.id, 72));
        this.ghost.classList.add('on');
        this.cells[D.from].classList.add('gone');
      }
      if (D.on) this.ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
    });
    E.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const q = this.at(e);
      if (q.slot >= 0) {
        if (this.held >= 0) {
          this.lay(q.slot);
          return;
        }
        this.pick(q.slot);
        if (this.s.sack.slots[q.slot] && e.button === 0) this.drag = { from: q.slot, x: e.clientX, y: e.clientY, on: false };
        if (e.button === 2) this.cmd('use');
        return;
      }
      if (q.loop >= 0) {
        const id = this.s.sack.quick[q.loop];
        if (e.button === 2) this.s.sack.bind(q.loop, null);
        else if (this.s.sack.slots[this.sel] && (!id || !this.s.sack.count(id))) this.cmd(('q' + (q.loop + 1)) as BagCmd);
        else if (id)
          this.pick(
            Math.max(
              0,
              this.s.sack.slots.findIndex((k) => k?.id === id),
            ),
          );
        return;
      }
      if (q.out) this.close();
    });
    const end = (e: PointerEvent): void => {
      const D = this.drag;
      this.drag = null;
      this.ghost.classList.remove('on');
      if (!D) return;
      this.cells[D.from].classList.remove('gone');
      if (!D.on) return;
      const q = this.at(e),
        I = this.s.sack.slots[D.from];
      if (q.slot >= 0) {
        this.s.sack.move(D.from, q.slot);
        this.pick(q.slot);
      } else if (q.loop >= 0 && I) this.s.sack.bind(q.loop, I.id);
      else if (q.out) this.drop(D.from);
    };
    E.addEventListener('pointerup', end);
    E.addEventListener('pointercancel', () => {
      this.drag = null;
      this.ghost.classList.remove('on');
    });
    E.addEventListener('dblclick', (e) => {
      if ((e.target as HTMLElement).closest('.slot')) this.cmd('use');
    });
    E.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  private pick(i: number): void {
    this.sel = i;
    this.cardKey = '';
  }
  private lay(i: number): void {
    this.s.sack.move(this.held, i);
    this.held = -1;
    this.pick(i);
  }
  private drop(i: number): void {
    const S = this.s.sack;
    if (this.swap >= 0 && this.ground && S.slots[i]) {
      // Tausch: dieser Platz wird frei, das Ding vom Boden kommt hinein
      const g = S.ground[this.swap];
      S.drop(i);
      S.lift(S.ground.indexOf(g));
      this.swap = -1;
      this.tell('', 0);
    } else S.drop(i);
    this.cardKey = '';
  }
  cmd(c: BagCmd): void {
    const S = this.s.sack,
      q = S.slots[this.sel];
    if (c === 'close') this.close();
    else if (c === 'left' || c === 'right') this.pick((this.sel + (c === 'left' ? SLOTS - 1 : 1)) % SLOTS);
    else if (c === 'up' || c === 'down') this.pick((this.sel + SLOTS / 2) % SLOTS);
    else if (c === 'move') {
      if (this.held >= 0) this.lay(this.sel);
      else if (q) this.held = this.sel;
    } else if (!q) return;
    else if (c === 'use') {
      if (this.swap >= 0) this.drop(this.sel);
      else if (S.use(q.id)) this.cardKey = '';
    } else if (c === 'drop') this.drop(this.sel);
    else if (c === 'bind') {
      const k = S.quick.indexOf(q.id);
      S.bind((k + 1) % QUICK, q.id);
    } else S.bind(Number(c[1]) - 1, q.id);
    this.update(0, true);
  }
  /** Rueckmeldung, warum etwas gerade nicht geht */
  refuse(key: string): void {
    this.tell(t(key));
  }
  update(dt: number, force = false): void {
    const S = this.s.sack,
      l = lang();
    if (this.noteT > 0 && (this.noteT -= dt) <= 0) this.note.textContent = '';
    for (let i = 0; i < SLOTS; i++) {
      const q = S.slots[i],
        c = this.cells[i],
        k = q ? q.id + q.n : '';
      if (this.keys[i] !== k) {
        this.keys[i] = k;
        c.replaceChildren(
          ...(q
            ? [itemIcon(q.id, 72), h('span', { class: 'tagx', lang: 'ru' }, ITEM[q.id].label), q.n > 1 ? h('b', {}, '×' + q.n) : ''].filter(
                (o) => o,
              )
            : []),
        );
        c.setAttribute('aria-label', q ? `${ITEM[q.id].name[l]} ${q.n}` : t('bag.free'));
      }
      c.classList.toggle('sel', i === this.sel);
      c.classList.toggle('held', i === this.held);
      c.classList.toggle('busy', !!S.act && q?.id === S.act.id);
    }
    for (let i = 0; i < QUICK; i++) {
      const id = S.quick[i],
        n = id ? S.count(id) : 0,
        k = id ? id + n : '';
      if (this.keys[20 + i] !== k) {
        this.keys[20 + i] = k;
        this.loops[i].replaceChildren(
          h(
            'span',
            { class: 'key' },
            this.input.device === 'pad' ? ['✚←', '✚→', '✚↓'][i] : keyLabel(('quick' + (i + 1)) as 'quick1', this.set, this.input.device),
          ),
          ...(id ? [itemIcon(id, 72), h('b', {}, String(n))] : []),
        );
        this.loops[i].classList.toggle('none', !n);
      }
    }
    const q = S.slots[this.sel],
      key = q ? q.id + q.n + S.quick.join() + (this.swap >= 0) : '-';
    if (force || key !== this.cardKey) {
      if (key !== this.cardKey) this.paper(q?.id ?? null, q?.n ?? 0);
      this.cardKey = key;
    }
    if (q) {
      this.turn += dt;
      paint(this.big, shape(q.id), 0.6 + Math.sin(this.turn * 0.7) * 0.55, 0.38);
    }
    const R = [...S.fx].map(([k, v]) => `${k}:${Math.ceil(v)}`).join();
    if (this.keys[40] !== R) {
      this.keys[40] = R;
      this.fx.replaceChildren(
        ...[...S.fx].map(([k, v]) =>
          h(
            'div',
            { class: 'fxl' },
            h('span', {}, fxName(k)),
            h('i', { style: `width:${Math.round((v / FX[k].t) * 100)}%` }),
            h('small', {}, Math.ceil(v) + ' s'),
          ),
        ),
      );
    }
  }
  private paper(id: ItemId | null, n: number): void {
    const l = lang(),
      go = (c: BagCmd) => (e: Event) => {
        e.preventDefault();
        e.stopPropagation();
        this.cmd(c);
      },
      b = (x: string, c: BagCmd, cls = ''): HTMLElement => {
        const q = h('button', { type: 'button', tabIndex: -1, class: cls }, x);
        q.addEventListener('pointerdown', go(c));
        return q;
      };
    if (!id) {
      this.card.replaceChildren(h('p', { class: 'nix' }, t('bag.empty')));
      return;
    }
    const D = ITEM[id],
      S = this.s.sack;
    this.card.replaceChildren(
      h(
        'div',
        { class: 'top' },
        this.big,
        h(
          'div',
          {},
          h('h3', {}, D.name[l]),
          h('small', { lang: 'ru' }, D.label),
          h('em', {}, `${t('bag.have')} ${n} / ${D.max}`),
          h('strong', {}, D.effect[l]),
        ),
      ),
      h('p', {}, D.text[l]),
      h(
        'div',
        { class: 'act' },
        this.swap >= 0 ? b(t('bag.swapHere'), 'use', 'go') : id === 'fuse' ? null : b(t('bag.use'), 'use', 'go'),
        b(t('bag.drop'), 'drop'),
        h('span', {}, t('bag.quick')),
        ...[1, 2, 3].map((i) => b(String(i), ('q' + i) as BagCmd, 'q' + (S.quick[i - 1] === id ? ' on' : ''))),
      ),
    );
  }
  dispose(): void {
    this.el.remove();
  }
}
/** Drei Schnellgriffe und laufende Wirkungen im Bild */
export class QuickBar {
  readonly el: HTMLElement;
  private box: HTMLElement[] = [];
  private fx: HTMLElement;
  private key = '';
  private fk = '';
  constructor(
    private s: GameSession,
    private input: Input,
    private set: Settings,
  ) {
    const q = h('div', { class: 'qk' });
    for (let i = 0; i < QUICK; i++) {
      const b = h('button', { type: 'button', tabIndex: -1 });
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        input.tap(('quick' + (i + 1)) as 'quick1');
      });
      this.box.push(b);
      q.append(b);
    }
    this.fx = h('div', { class: 'qfx' });
    this.el = h('div', { class: 'quick' }, this.fx, q);
  }
  update(): void {
    const S = this.s.sack,
      d = this.input.device,
      k =
        d +
        S.quick.map((id) => (id ? id + S.count(id) : '-')).join() +
        (S.act?.id ?? '') +
        [1, 2, 3].map((i) => this.set.keys[('quick' + i) as 'quick1']).join();
    if (k !== this.key) {
      this.key = k;
      this.box.forEach((b, i) => {
        const id = S.quick[i],
          n = id ? S.count(id) : 0;
        b.replaceChildren(
          h(
            'span',
            { class: 'key' },
            d === 'pad' ? ['✚←', '✚→', '✚↓'][i] : d === 'touch' ? String(i + 1) : keyLabel(('quick' + (i + 1)) as 'quick1', this.set, d),
          ),
          ...(id ? [itemIcon(id, 48), h('b', {}, String(n))] : []),
        );
        b.className = (n ? '' : 'none') + (S.act && S.act.id === id ? ' busy' : '');
        b.setAttribute('aria-label', id ? ITEM[id].name[lang()] : '');
      });
    }
    const A = S.act,
      f = (A ? 'a' + Math.round((A.t / A.dur) * 20) : '') + [...S.fx].map(([q, v]) => q + Math.ceil(v)).join();
    if (f === this.fk) return;
    this.fk = f;
    this.fx.replaceChildren(
      ...(A
        ? [h('div', { class: 'now' }, h('span', {}, ITEM[A.id].name[lang()]), h('i', { style: `width:${(A.t / A.dur) * 100}%` }))]
        : []),
      ...[...S.fx].map(([q, v]) =>
        h('div', {}, h('span', {}, fxName(q)), h('i', { style: `width:${(v / FX[q].t) * 100}%` }), h('small', {}, String(Math.ceil(v)))),
      ),
    );
  }
}
