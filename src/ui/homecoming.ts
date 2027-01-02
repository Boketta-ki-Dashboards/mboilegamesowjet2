import { clamp, lerp, smooth } from '../engine/math';
import { lang, t } from '../i18n/strings';
import { entry, isExtra, native, yearOf } from '../levels';
import { ID, SECRET } from '../levels/order';
import type { BuiltLevel } from '../levels/types';
import { AtlasPainter, type Trail } from './atlasmap';
import { h } from './dom';
import { site } from './geo';
import { planSheet, regionSheet, regionView, sheet } from './sheets';

/**
 * Rueckkehr zur Karte (Auftrag 0.17, §17.3): Das letzte Bild der Abfahrt faellt in den Lageplan, der Plan ins Gebiet, das Gebiet in
 * die Uebersicht. Dort knallt ein roter Stempel auf die Stadt. Der Stand ist zu diesem Zeitpunkt laengst gespeichert.
 */
interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** Beginn jedes Abschnitts in Sekunden */
export const HOME = { plan: 0, region: 1.15, map: 2.1, stamp: 3.15, end: 5.2 };
const EASE = (u: number): number => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);
export class Homecoming {
  readonly el: HTMLElement;
  private c = document.createElement('canvas');
  private g: CanvasRenderingContext2D;
  private w = Math.max(1, innerWidth);
  private hh = Math.max(1, innerHeight);
  private s = Math.min(1.5, devicePixelRatio || 1);
  private sheets: { c: HTMLCanvasElement; at: { x: number; y: number } }[];
  private mark: HTMLElement;
  private t = 0;
  private hit = false;
  private gone = false;
  constructor(
    private H: { stage: HTMLElement; view: HTMLCanvasElement; sound(id: string, gain?: number): void },
    P: AtlasPainter,
    L: BuiltLevel,
    num: number,
    trail: Trail,
    /** Ohne Bewegung: nur Uebersicht und Stempel */ private still: boolean,
  ) {
    this.g = this.c.getContext('2d')!;
    this.c.width = Math.round(this.w * this.s);
    this.c.height = Math.round(this.hh * this.s);
    this.c.className = 'arrmap';
    document.body.append(this.c);
    const q = site(num),
      fit = AtlasPainter.fit(this.w, this.hh),
      // Ein wenig zur Stadt hin gerueckt
      over = AtlasPainter.clamp({ k: fit.k * 1.25, x: lerp(fit.x, q.x, 0.4), y: lerp(fit.y, q.y, 0.4) }, this.w, this.hh),
      at = (v: { x: number; y: number; k: number }): { x: number; y: number } => {
        const [x, y] = AtlasPainter.at(v, this.w, this.hh, q.x, q.y);
        return { x: clamp(x, 60, this.w - 60), y: clamp(y, 60, this.hh - 60) };
      },
      plan = planSheet(L, this.w, this.hh, this.s, L.b.exit);
    this.sheets = [
      { c: plan.c, at: plan.spot },
      { c: regionSheet(P, num, trail, this.w, this.hh, this.s), at: at(regionView(q, this.w, this.hh)) },
      {
        c: sheet(this.c.width, this.c.height, (g, w, k) => P.paint(g, w, k, { ...over, k: over.k * this.s }, trail)),
        at: at(over),
      },
    ];
    const end = this.sheets[2].at,
      E = entry(num)!,
      x = isExtra(num);
    this.mark = h(
      'div',
      { class: 'seal', style: `left:${clamp(end.x, 190, this.w - 190)}px;top:${clamp(end.y - 8, 120, this.hh - 110)}px` },
      h(
        'b',
        { lang: 'ru' },
        num === ID.pripyat ? 'АКТ ЗАКРЫТ' : num === SECRET ? 'АРХИВ ЗАКРЫТ' : x ? 'НОЧЬ ПЕРЕЖИТА' : 'ЗАДАНИЕ ВЫПОЛНЕНО',
      ),
      h(
        'span',
        {},
        `${native(E).toUpperCase()} · ${lang() === 'ru' ? yearOf(num) : t(num === ID.pripyat ? 'home.closed' : x ? 'home.night' : 'home.done')}`,
      ),
    );
    this.el = h('div', { class: 'scr homecoming' }, this.mark);
    H.view.style.zIndex = '2';
    H.stage.style.zIndex = '3';
    if (still) this.t = HOME.stamp - 0.4;
    this.paint();
  }
  get done(): boolean {
    return this.t >= HOME.end;
  }
  /** Gleich zum gestempelten Blatt: Hintergrund der Akte */
  finish(): void {
    this.t = Math.max(this.t, HOME.end);
    this.hit = true;
    this.mark.classList.add('on', 'now');
    this.paint();
  }
  update(raw: number): void {
    if (this.done) return;
    const was = this.t;
    this.t += Math.min(0.05, raw);
    for (const [a, id, g] of [
      [0.02, 'tgt_slide', 0.45],
      [HOME.region, 'page_1', 0.4],
      [HOME.map, 'page_0', 0.45],
    ] as const)
      if (was <= a && this.t > a && !this.still) this.H.sound(id, g);
    if (this.t >= HOME.stamp && !this.hit) {
      this.hit = true;
      this.mark.classList.add('on');
      this.H.sound('stamp', 0.9);
    }
    this.paint();
  }
  private rect(p: { x: number; y: number }, u: number): Rect {
    const w = clamp(this.w * 0.17, 130, 330),
      k = w * (this.hh / this.w);
    return { x: lerp(0, p.x - w / 2, u), y: lerp(0, p.y - k / 2, u), w: lerp(this.w, w, u), h: lerp(this.hh, k, u) };
  }
  private paint(): void {
    const g = this.g,
      s = this.s,
      W = this.c.width,
      K = this.c.height,
      V = this.H.view.style,
      n = this.t < HOME.region ? 0 : this.t < HOME.map ? 1 : 2,
      from = [HOME.plan, HOME.region, HOME.map][n],
      u = EASE(clamp((this.t - from) / 0.95, 0, 1)),
      S = this.sheets[n],
      z = lerp(3.6, 1, u),
      x = S.at.x * s,
      y = S.at.y * s;
    // Das aeussere Blatt faehrt zurueck, das innere Bild schrumpft auf seinen Ort
    g.fillStyle = '#0b0d0c';
    g.fillRect(0, 0, W, K);
    g.drawImage(S.c, x - x * z, y - y * z, W * z, K * z);
    const q = this.rect(S.at, u),
      a = 1 - smooth(0.72, 1, u);
    if (n === 0 && !this.still) {
      V.visibility = a > 0.01 ? 'visible' : 'hidden';
      V.transformOrigin = '0 0';
      V.transform = `translate(${q.x}px,${q.y}px) scale(${q.w / this.w},${q.h / this.hh})`;
      V.opacity = String(a);
    } else {
      V.visibility = 'hidden';
      if (n && a > 0.01) {
        g.globalAlpha = a;
        g.drawImage(this.sheets[n - 1].c, q.x * s, q.y * s, q.w * s, q.h * s);
        g.globalAlpha = 1;
      }
    }
    if (a > 0.01) {
      g.strokeStyle = `rgba(214,52,38,${a})`;
      g.lineWidth = 5 * s;
      g.strokeRect(q.x * s, q.y * s, q.w * s, q.h * s);
    }
  }
  dispose(): void {
    if (this.gone) return;
    this.gone = true;
    this.c.remove();
    this.el.remove();
    const V = this.H.view.style;
    V.zIndex = V.visibility = V.transform = V.opacity = V.transformOrigin = '';
    this.H.stage.style.zIndex = '';
  }
}
