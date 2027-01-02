import { clamp, lerp, smooth } from '../engine/math';
import { lang, t } from '../i18n/strings';
import { entry, native } from '../levels';
import type { BuiltLevel } from '../levels/types';
import { h } from './dom';
import { AtlasPainter, type Trail, type View } from './atlasmap';
import { site } from './geo';
import { paintMap } from './hud';
import { brief } from './atlas';

/**
 * Zielerfassung und Ankunft (Auftrag 0.17, §15). Drei Annaeherungen nach demselben Muster: zwei waagerechte, dann zwei senkrechte
 * Linien fahren aufs Ziel, im kleinen Rahmen erscheint blass das naechste Bild, der Rahmen reisst auf die ganze Flaeche auf.
 * Gebiet, Lageplan aus den echten Kartendaten, zuletzt das laufende Spielbild. Gewartet wird nur, wenn wirklich noch geladen wird.
 */
type Phase = 'lines' | 'peek' | 'rip' | 'flight' | 'into' | 'done';
const DUR = { lines: 0.86, peek: 0.46, rip: 0.44, into: 2.2 };
type G = CanvasRenderingContext2D;
interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface ArrivalHost {
  /** Oberflaeche mit Linien und Schrift */ stage: HTMLElement;
  /** Zeichenflaeche des Spiels */ view: HTMLCanvasElement;
  sound(id: string, gain?: number): void;
}
export class Arrival {
  readonly el: HTMLElement;
  /** Sekunden der Kamerafahrt */ clock = 0;
  /** 0 = Fahrt, 1 = Augen des Spielers */ mix = 0;
  phase: Phase = 'lines';
  /** 0 Gebiet, 1 Lageplan, 2 Spielbild */ step: 0 | 1 | 2 = 0;
  /** Standbild statt Fahrt: gewuenscht, ruhige Kamera oder Geraet zu langsam */
  get still(): boolean {
    return this.o.still;
  }
  private pace = 0.03;
  private t = 0;
  private T = 0;
  private map = document.createElement('canvas');
  private fx = document.createElement('canvas');
  private m: G;
  private f: G;
  private w = 1;
  private hh = 1;
  private s = 1;
  /** Aktuelles und naechstes Bild in voller Groesse */ private cur: HTMLCanvasElement | null = null;
  private next: HTMLCanvasElement | null = null;
  private target = { x: 0, y: 0 };
  private built: BuiltLevel | null = null;
  private live = false;
  private load = 0;
  private hurry = false;
  private foot: HTMLElement;
  private tag: HTMLElement;
  private at: HTMLElement;
  private asked = false;
  private closed = false;
  constructor(
    private H: ArrivalHost,
    private P: AtlasPainter,
    private num: number,
    from: View,
    private trail: Trail,
    private o: {
      /** Ohne Bewegung: Standbilder und Ueberblendungen */ still: boolean;
      /** Karte ist schon geladen: nur die letzte Annaeherung */ quick: boolean;
      device: 'key' | 'pad' | 'touch';
    },
  ) {
    this.m = this.map.getContext('2d')!;
    this.f = this.fx.getContext('2d')!;
    this.map.className = 'arrmap';
    // Ausserhalb der Oberflaeche: Das Spielbild muss zwischen Karte und Linien passen
    document.body.append(this.map);
    const L = entry(num)!,
      B = brief(num);
    this.tag = h('div', { class: 'tag' });
    this.at = h('div', { class: 'place' }, h('b', {}, native(L).toUpperCase()), h('span', {}, `${L.city[lang()]} · ${B.date}`));
    this.foot = h('button', { class: 'go' }, h('kbd', {}, t('ar.key.' + o.device)), t('ar.go'));
    this.el = h('div', { class: 'scr arrival', onclick: () => this.skip() }, this.fx, this.tag, this.at, this.foot);
    // Das Spielbild liegt waehrenddessen ueber der Karte und unter Linien und Schrift
    H.view.style.zIndex = '2';
    H.view.style.visibility = 'hidden';
    H.stage.style.zIndex = '3';
    this.size();
    this.cur = this.sheet((g, w, k) => P.paint(g, w, k, { ...from, k: from.k * this.s }, trail));
    this.here(from);
    if (o.quick) {
      this.step = 1;
      this.cur = this.region();
      this.target = { x: this.w / 2, y: this.hh / 2 };
    } else this.next = this.region();
    this.begin('lines');
  }
  private size(): void {
    this.w = Math.max(1, innerWidth);
    this.hh = Math.max(1, innerHeight);
    this.s = Math.min(1.5, devicePixelRatio || 1);
    for (const c of [this.map, this.fx]) {
      c.width = Math.round(this.w * this.s);
      c.height = Math.round(this.hh * this.s);
    }
  }
  private sheet(draw: (g: G, w: number, h: number) => void): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = this.map.width;
    c.height = this.map.height;
    draw(c.getContext('2d')!, c.width, c.height);
    return c;
  }
  private here(v: View): void {
    const q = site(this.num),
      [x, y] = AtlasPainter.at(v, this.w, this.hh, q.x, q.y);
    this.target = { x: clamp(x, 40, this.w - 40), y: clamp(y, 40, this.hh - 40) };
  }
  /** Das Gebiet um die Stadt: Fluesse, Bahn, Grenzen und Hoehenlinien treten hervor */
  private region(): HTMLCanvasElement {
    const q = site(this.num),
      v = { x: q.x + 0.09 * (this.w / 15), y: q.y - 0.07 * (this.hh / 15), k: 15 };
    return this.sheet((g, w, k) => {
      this.P.paint(g, w, k, { ...v, k: v.k * this.s }, this.trail);
      const [x, y] = AtlasPainter.at(v, this.w, this.hh, q.x, q.y),
        r = 9 * this.s;
      g.strokeStyle = '#e8dcb4';
      g.lineWidth = 2 * this.s;
      g.beginPath();
      g.arc(x * this.s, y * this.s, r, 0, 7);
      g.stroke();
      g.fillStyle = '#c8362a';
      g.beginPath();
      g.arc(x * this.s, y * this.s, r * 0.5, 0, 7);
      g.fill();
      g.font = `600 ${22 * this.s}px Oswald`;
      g.textAlign = 'left';
      g.fillStyle = '#efe4c0';
      g.shadowColor = '#10160f';
      g.shadowBlur = 6 * this.s;
      g.fillText(native(entry(this.num)!).toUpperCase(), (x + 18) * this.s, (y - 12) * this.s);
      g.shadowBlur = 0;
    });
  }
  /** Lageplan aus den Kartendaten der geladenen Stadt, umgefaerbt wie die Karte */
  private plan(L: BuiltLevel): HTMLCanvasElement {
    const src = paintMap(L, 1100),
      half = L.def.terrain.half,
      sp = L.b.spawn;
    return this.sheet((g, w, k) => {
      g.fillStyle = '#39442f';
      g.fillRect(0, 0, w, k);
      const d = Math.max(w * 1.06, k * 1.35),
        sc = d / src.width,
        top = Math.round(1100 * 0.085),
        px = (v: number): number => ((v / half + 1) / 2) * 1100,
        // Startgebiet etwas neben die Mitte, damit die Linien wieder wandern
        ox = clamp(w * 0.44 - px(sp.x) * sc, w - d, 0),
        oy = clamp(k * 0.56 - (top + px(sp.z)) * sc, k - src.height * sc, 0);
      g.drawImage(src, ox, oy, d, src.height * sc);
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = '#747f60';
      g.fillRect(0, 0, w, k);
      g.globalCompositeOperation = 'source-over';
      const s = g.createRadialGradient(w / 2, k / 2, k * 0.35, w / 2, k / 2, w * 0.66);
      s.addColorStop(0, 'rgba(0,0,0,0)');
      s.addColorStop(1, 'rgba(6,9,7,.86)');
      g.fillStyle = s;
      g.fillRect(0, 0, w, k);
      this.spot = { x: (ox + px(sp.x) * sc) / this.s, y: (oy + (top + px(sp.z)) * sc) / this.s };
    });
  }
  private spot = { x: 0, y: 0 };
  // ---------------------------------------------------------------- Ladefortschritt: gleiche Aufrufe wie beim Ladebild
  set = (f: number): void => {
    this.load = f;
  };
  /** Karte ist berechnet: Der Lageplan kann gezeichnet werden */
  plans(L: BuiltLevel): void {
    this.built = L;
    // Gleich zeichnen, solange die Karte noch ruht: spaeter faellt beides in die Bewegung
    this.chart = this.plan(L);
    this.hold = false;
  }
  private chart: HTMLCanvasElement | null = null;
  /** Die Linien warten, bis der Grundriss berechnet ist, hoechstens aber eine knappe Sekunde */ private hold = true;
  private quiet: (() => void) | null = null;
  /** Ruhiger Augenblick fuer schwere Arbeit: das stehende Zielfenster der ersten Annaeherung */
  calm(): Promise<void> {
    if (this.o.still || this.o.quick || this.hurry || this.phase !== 'lines' || this.step > 0) return Promise.resolve();
    return new Promise((ok) => (this.quiet = ok));
  }
  /** Spielwelt steht, ein Bild kann gezeichnet werden */
  ready(): void {
    this.live = true;
  }
  /** Zeigt das Spielbild gerade (im Fenster oder ganz)? */
  get world(): boolean {
    return (
      this.live &&
      (this.phase === 'flight' || this.phase === 'into' || this.phase === 'done' || (this.step === 2 && this.phase !== 'lines'))
    );
  }
  /** Leertaste, Klick, Tippen, A: erst die Zielerfassung abkuerzen, dann die Fahrt beenden, dann sofort spielen */
  skip(): void {
    if (this.phase === 'flight') this.begin('into');
    else if (this.phase === 'into') this.begin('done');
    else if (this.phase !== 'done') {
      this.hurry = true;
      this.quiet?.();
    }
  }
  get done(): boolean {
    return this.phase === 'done';
  }
  private begin(p: Phase): void {
    this.phase = p;
    this.t = 0;
    if (p === 'lines') this.H.sound('tgt_slide', 0.5);
    else if (p === 'peek') {
      // Nach dem naechsten Bild, damit das Fenster schon zu sehen ist
      if (this.quiet) setTimeout(this.quiet, 40);
      this.H.sound('tgt_lock', 0.6);
      this.H.sound(this.step === 2 ? 'rad_static_0' : 'page_0', this.step === 2 ? 0.35 : 0.4);
    } else if (p === 'rip') this.H.sound('tgt_rip', 0.6);
    else if (p === 'flight') {
      this.H.sound('tgt_ok', 0.4);
      this.cover(null);
      this.map.remove();
      this.f.clearRect(0, 0, this.fx.width, this.fx.height);
      this.tag.textContent = '';
      this.el.classList.add('fly');
    } else if (p === 'into') this.el.classList.add('into');
    else if (p === 'done') this.mix = 1;
  }
  /** Rahmen um das Ziel, im Seitenverhaeltnis des Bildschirms */
  private frame(): Rect {
    const w = clamp(this.w * 0.2, 170, 380),
      r = w * (this.hh / this.w);
    return { x: clamp(this.target.x - w / 2, 8, this.w - w - 8), y: clamp(this.target.y - r / 2, 8, this.hh - r - 8), w, h: r };
  }
  /** Spielbild in ein Rechteck schieben; null = wieder ganze Flaeche */
  private cover(r: Rect | null): void {
    const c = this.H.view.style;
    c.visibility = 'visible';
    c.transformOrigin = '0 0';
    c.transform = r ? `translate(${r.x}px,${r.y}px) scale(${r.w / this.w},${r.h / this.hh})` : '';
  }
  private have(): boolean {
    return this.step === 0 || (this.step === 1 ? !!this.built : this.live);
  }
  private after(): HTMLCanvasElement | null {
    if (this.step === 0) return (this.next ??= this.region());
    if (this.step === 1) return (this.next ??= this.chart ?? this.plan(this.built!));
    return null;
  }
  update(raw: number): void {
    const dt = Math.min(0.05, raw) * (this.hurry && this.phase !== 'flight' && this.phase !== 'into' ? 5 : 1);
    this.T += dt;
    if (this.world) this.clock += Math.min(0.05, raw);
    if (this.phase === 'done') return;
    if (this.phase === 'flight') {
      // Schafft das Geraet die Fahrt nicht fluessig, steht stattdessen das ruhige Schlussbild
      if (!this.o.still && this.clock > 0.4) {
        this.pace += (raw - this.pace) * 0.12;
        if (this.pace > 0.075) this.o.still = true;
      }
      if (!this.asked && this.clock > 1.2) {
        this.asked = true;
        this.el.classList.add('ask');
      }
      return;
    }
    if (this.hold && this.T < 0.9 && !this.o.still) this.t = -dt;
    this.t += dt;
    if (this.phase === 'into') {
      this.mix = clamp(this.t / (this.o.still ? 0.7 : DUR.into), 0, 1);
      if (this.mix >= 1) this.begin('done');
      return;
    }
    if (innerWidth !== this.w || innerHeight !== this.hh) {
      this.size();
      this.chart = this.built ? this.plan(this.built) : null;
      this.cur = this.step === 2 && this.chart ? this.chart : this.region();
      this.next = null;
    }
    if (this.o.still) this.plain();
    else this.hunt();
  }
  /** Weniger Bewegung: Karte mit Marke, dann weiche Ueberblendung ins Standbild der Stadt */
  private plain(): void {
    const g = this.m,
      f = this.f;
    this.step = 2;
    g.drawImage(this.cur!, 0, 0);
    f.clearRect(0, 0, this.fx.width, this.fx.height);
    this.outline(f, this.frame(), 1);
    this.label(!this.live);
    if (this.phase === 'lines' && this.live && (this.t > 0.7 || this.hurry)) this.begin('peek');
    if (this.phase !== 'lines') {
      const u = clamp(this.t / 0.5, 0, 1);
      this.cover(null);
      this.H.view.style.opacity = String(u);
      if (u >= 1) this.begin('flight');
    }
  }
  private hunt(): void {
    const g = this.m,
      f = this.f,
      W = this.map.width,
      H = this.map.height,
      s = this.s,
      R = this.frame(),
      have = this.have();
    f.clearRect(0, 0, W, H);
    if (this.phase === 'lines') {
      g.drawImage(this.cur!, 0, 0);
      const u = this.t / DUR.lines,
        a = smooth(0, 0.5, u),
        b = smooth(0.36, 1, u),
        y0 = lerp(-4, R.y, a),
        y1 = lerp(this.hh + 4, R.y + R.h, a),
        x0 = lerp(-4, R.x, b),
        x1 = lerp(this.w + 4, R.x + R.w, b);
      this.lines(f, y0, y1, x0, x1, 1, u > 0.3 ? 1 : 0);
      this.cross(f, smooth(0.55, 1, u));
      this.label(false);
      if (this.t >= DUR.lines) this.begin('peek');
      return;
    }
    if (this.phase === 'peek') {
      g.drawImage(this.cur!, 0, 0);
      const on = have && (this.t > 0.08 || this.hurry),
        nx = on ? this.after() : null;
      // Leises Atmen der Linien, solange wirklich noch geladen wird
      const j = on ? 0 : Math.sin(this.T * 9) * 2;
      this.lines(f, R.y - j, R.y + R.h + j, R.x - j, R.x + R.w + j, 1, 1);
      if (nx) {
        f.globalAlpha = 0.35 + 0.5 * smooth(0, 0.3, this.t) * (Math.sin(this.T * 60) > -0.5 ? 1 : 0.6);
        f.drawImage(nx, R.x * s, R.y * s, R.w * s, R.h * s);
        f.globalAlpha = 1;
      } else if (this.step === 2 && on) {
        this.cover(R);
        this.noise(f, R, 1 - smooth(0.1, 0.75, this.t));
      } else {
        f.fillStyle = 'rgba(8,11,9,.82)';
        f.fillRect(R.x * s, R.y * s, R.w * s, R.h * s);
        this.noise(f, R, 0.5);
      }
      this.outline(f, R, 1);
      this.label(!on);
      const hold = this.step === 2 ? 0.95 : DUR.peek;
      if (on && this.t > hold) this.begin('rip');
      // Die Haltezeit zaehlt erst, wenn das Bild da ist
      if (!have) this.t = 0;
      return;
    }
    // rip: Der Rahmen reisst auf, das alte Bild schiesst dabei am Betrachter vorbei
    const u = clamp(this.t / DUR.rip, 0, 1),
      e = u < 0.5 ? 8 * u ** 4 : 1 - (-2 * u + 2) ** 4 / 2,
      q: Rect = { x: lerp(R.x, 0, e), y: lerp(R.y, 0, e), w: lerp(R.w, this.w, e), h: lerp(R.h, this.hh, e) },
      z = 1 + e * 3.2,
      cx = this.target.x * s,
      cy = this.target.y * s;
    g.fillStyle = '#0b0d0c';
    g.fillRect(0, 0, W, H);
    g.globalAlpha = 1 - e * 0.75;
    g.drawImage(this.cur!, cx - cx * z, cy - cy * z, W * z, H * z);
    g.globalAlpha = 1;
    if (this.step === 2) this.cover(q);
    else f.drawImage(this.next!, q.x * s, q.y * s, q.w * s, q.h * s);
    this.outline(f, q, 1 - e * 0.7);
    this.lines(f, q.y, q.y + q.h, q.x, q.x + q.w, 1 - e, 1);
    this.label(false);
    if (u < 1) return;
    if (this.step === 2) {
      this.begin('flight');
      return;
    }
    this.cur = this.next;
    this.next = null;
    if (this.step === 0) {
      this.step = 1;
      const k = site(this.num),
        v = { x: k.x + 0.09 * (this.w / 15), y: k.y - 0.07 * (this.hh / 15), k: 15 };
      this.here(v);
    } else {
      this.step = 2;
      this.target = { ...this.spot };
    }
    this.begin('lines');
  }
  private lines(g: G, y0: number, y1: number, x0: number, x1: number, a: number, b: number): void {
    const s = this.s,
      W = this.fx.width,
      H = this.fx.height;
    g.save();
    g.strokeStyle = `rgba(214,52,38,${0.95 * a})`;
    g.lineWidth = 1.5 * s;
    g.shadowColor = 'rgba(255,70,40,.8)';
    g.shadowBlur = 7 * s;
    g.beginPath();
    for (const y of [y0, y1]) {
      g.moveTo(0, y * s);
      g.lineTo(W, y * s);
    }
    if (b)
      for (const x of [x0, x1]) {
        g.moveTo(x * s, 0);
        g.lineTo(x * s, H);
      }
    g.stroke();
    // Skalenstriche laufen mit
    g.shadowBlur = 0;
    g.lineWidth = s;
    g.strokeStyle = `rgba(232,220,180,${0.4 * a})`;
    g.beginPath();
    for (let x = ((this.T * 90) % 40) - 40; x < this.w; x += 40) {
      g.moveTo(x * s, (y0 - 5) * s);
      g.lineTo(x * s, y0 * s);
      g.moveTo((this.w - x) * s, (y1 + 5) * s);
      g.lineTo((this.w - x) * s, y1 * s);
    }
    g.stroke();
    g.restore();
  }
  /** Fadenkreuz genau auf dem Ziel, zieht sich zusammen */
  private cross(g: G, u: number): void {
    if (u <= 0) return;
    const s = this.s,
      r = lerp(34, 9, u) * s,
      x = this.target.x * s,
      y = this.target.y * s;
    g.save();
    g.strokeStyle = `rgba(240,90,70,${u})`;
    g.lineWidth = 1.5 * s;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      g.moveTo(x + a * r * 0.6, y + b * r * 0.6);
      g.lineTo(x + a * r * 1.7, y + b * r * 1.7);
    }
    g.stroke();
    g.restore();
  }
  private outline(g: G, r: Rect, a: number): void {
    const s = this.s;
    g.save();
    g.strokeStyle = `rgba(214,52,38,${a})`;
    g.lineWidth = 2.5 * s;
    g.strokeRect(r.x * s, r.y * s, r.w * s, r.h * s);
    g.restore();
  }
  private grain: HTMLCanvasElement | null = null;
  /** Bildrauschen ueber dem Fenster */
  private noise(g: G, r: Rect, a: number): void {
    if (a <= 0.01) return;
    if (!this.grain) {
      const c = (this.grain = document.createElement('canvas'));
      c.width = c.height = 128;
      const q = c.getContext('2d')!,
        d = q.createImageData(128, 128);
      for (let i = 0; i < d.data.length; i += 4) {
        d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 210;
        d.data[i + 3] = 255;
      }
      q.putImageData(d, 0, 0);
    }
    const s = this.s;
    g.save();
    g.beginPath();
    g.rect(r.x * s, r.y * s, r.w * s, r.h * s);
    g.clip();
    g.globalAlpha = a * 0.85;
    const ox = (Math.random() * 128) | 0,
      oy = (Math.random() * 128) | 0;
    g.translate(r.x * s - ox, r.y * s - oy);
    g.fillStyle = g.createPattern(this.grain, 'repeat')!;
    g.fillRect(0, 0, r.w * s + 128, r.h * s + 128);
    g.translate(0, ((this.T * 130) % r.h) * s);
    g.fillStyle = 'rgba(240,240,230,.35)';
    g.fillRect(0, 0, r.w * s + 128, 5 * s);
    g.restore();
  }
  private label(wait: boolean): void {
    const q = site(this.num),
      R = this.frame(),
      deg = (v: number, p: string, n: string): string => {
        const a = Math.abs(v);
        return `${Math.floor(a)}°${String(Math.floor((a % 1) * 60)).padStart(2, '0')}′ ${v < 0 ? n : p}`;
      },
      txt = wait
        ? `${t(this.step === 2 ? 'ar.link' : 'ar.plan')} · ${Math.round(this.load * 100)} %`
        : this.phase === 'lines'
          ? `${deg(q.lat, 'N', 'S')}  ${deg(q.lon, 'E', 'W')}`
          : `${t('ar.fix')} · ${native(entry(this.num)!).toUpperCase()}`;
    if (this.tag.textContent !== txt) this.tag.textContent = txt;
    const below = R.y + R.h + 46 < this.hh;
    this.tag.style.transform = `translate(${R.x}px,${below ? R.y + R.h + 12 : R.y - 34}px)`;
  }
  dispose(): void {
    if (this.closed) return;
    this.closed = true;
    this.map.remove();
    this.el.remove();
    const c = this.H.view.style;
    c.zIndex = c.visibility = c.transform = c.opacity = c.transformOrigin = '';
    this.H.stage.style.zIndex = '';
    this.cur = this.next = this.grain = this.chart = null;
    this.quiet?.();
  }
}
