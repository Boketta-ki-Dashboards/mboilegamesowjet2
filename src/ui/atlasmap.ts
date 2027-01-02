import { rng } from '../engine/math';
import { lang } from '../i18n/strings';
import { beforeOf, CAMPAIGN, FINALE, nextOf, NIGHTS, SECRET } from '../levels/order';
import { MARKS, NOTE, project, SHEET, site, SITES } from './geo';

/** Inhalt von atlas-geo.json, erzeugt von tools/atlas-geo.py; Linien als Zehntelschritte */
export interface Geo {
  land: [number, number[]][];
  coast: number[][];
  state: number[][];
  rep: number[][];
  rivers: [string, number, number[]][];
  rail: number[][];
  iso: [number, number[]][];
}
/** Ausschnitt: Mitte in Karteneinheiten (10 km) und Bildpunkte je Einheit */
export interface View {
  x: number;
  y: number;
  k: number;
}
export interface Trail {
  /** Abgeschlossene Staedte; die Verbindung dorthin ist ausgezogen */ done: readonly number[];
  /** Die Akte von Kapitel 11 ist offen */ secret?: boolean;
}
type G = CanvasRenderingContext2D;
const INK = { cream: '#d9cfa9', dim: 'rgba(217,207,169,.55)', red: '#c8362a', blue: '#8fb0b4' },
  SU = '#4d5840',
  OUT = '#3b4435',
  SEA = '#1f2c28';
const add = (P: Path2D, v: number[], close = false): void => {
  let x = 0,
    y = 0;
  for (let i = 0; i < v.length; i += 2) {
    x += v[i];
    y += v[i + 1];
    if (i) P.lineTo(x / 10, y / 10);
    else P.moveTo(x / 10, y / 10);
  }
  if (close) P.closePath();
};
/**
 * Zeichnet das Kartenblatt in jedem Ausschnitt neu, statt ein grosses Bild zu skalieren: Linien und Schrift bleiben in jeder
 * Vergroesserung scharf. Alle Formen liegen als fertige Pfade bereit, ein Bild kostet wenige Zeichenbefehle.
 */
export class AtlasPainter {
  private land = [new Path2D(), new Path2D()];
  private coast = new Path2D();
  private state = new Path2D();
  private rep = new Path2D();
  private rail = new Path2D();
  private river = [new Path2D(), new Path2D(), new Path2D()];
  private iso = [new Path2D(), new Path2D()];
  private grid = new Path2D();
  private names: { n: string; x: number; y: number; r: number }[] = [];
  private paper: HTMLCanvasElement;
  constructor(geo: Geo) {
    for (const [s, v] of geo.land) add(this.land[s], v, true);
    for (const v of geo.coast) add(this.coast, v);
    for (const v of geo.state) add(this.state, v);
    for (const v of geo.rep) add(this.rep, v);
    for (const v of geo.rail) add(this.rail, v);
    for (const [n, w, v] of geo.rivers) {
      add(this.river[w - 1], v);
      // Flussname auf halber Laenge, in Fliessrichtung gedreht
      const P: [number, number][] = [];
      let x = 0,
        y = 0;
      for (let i = 0; i < v.length; i += 2) P.push([(x += v[i]) / 10, (y += v[i + 1]) / 10]);
      const m = P.length >> 1,
        a = P[Math.max(0, m - 2)],
        b = P[Math.min(P.length - 1, m + 2)];
      let r = Math.atan2(b[1] - a[1], b[0] - a[0]);
      if (r > Math.PI / 2) r -= Math.PI;
      if (r < -Math.PI / 2) r += Math.PI;
      this.names.push({ n, x: P[m][0], y: P[m][1], r });
    }
    for (const [l, v] of geo.iso) add(this.iso[l % 2], v);
    for (let lon = 0; lon <= 180; lon += 10)
      for (let lat = 32, f = true; lat <= 82; lat += 2, f = false) {
        const [x, y] = project(lon, lat);
        if (f) this.grid.moveTo(x, y);
        else this.grid.lineTo(x, y);
      }
    for (let lat = 40; lat <= 80; lat += 10)
      for (let lon = -6, f = true; lon <= 180; lon += 3, f = false) {
        const [x, y] = project(lon, lat);
        if (f) this.grid.moveTo(x, y);
        else this.grid.lineTo(x, y);
      }
    this.paper = this.grainy();
  }
  /** Papierkorn als Kachel */
  private grainy(): HTMLCanvasElement {
    const c = document.createElement('canvas'),
      r = rng(1976);
    c.width = c.height = 256;
    const g = c.getContext('2d')!,
      d = g.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = r();
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 0.5 ? 255 : 0;
      d.data[i + 3] = Math.abs(v - 0.5) * 26;
    }
    g.putImageData(d, 0, 0);
    g.globalAlpha = 0.05;
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = i % 2 ? '#fff' : '#000';
      g.beginPath();
      const x = r() * 256,
        y = r() * 256,
        a = r() * 6.3;
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * 30, y + Math.sin(a) * 30);
      g.stroke();
    }
    return c;
  }
  /** Ausschnitt, der das ganze Blatt zeigt; `right` haelt rechts Platz fuer die Akte frei */
  static fit(w: number, h: number, right = 0): View {
    const W = SHEET.x1 - SHEET.x0,
      H = SHEET.y1 - SHEET.y0,
      k = Math.min((w - right) / W, h / H) * 0.98;
    return AtlasPainter.clamp({ x: (SHEET.x0 + SHEET.x1) / 2 + right / 2 / k, y: (SHEET.y0 + SHEET.y1) / 2, k }, w, h, right);
  }
  /** Das Blatt darf den Bildrand nicht verlassen */
  static clamp(v: View, w: number, h: number, right = 0): View {
    const k0 = Math.min((w - right) / (SHEET.x1 - SHEET.x0), h / (SHEET.y1 - SHEET.y0)) * 0.98,
      k = Math.min(26, Math.max(k0, v.k)),
      hx = w / 2 / k,
      hy = h / 2 / k,
      m = 14 / k,
      mid = (lo: number, hi: number, q: number): number => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, q)));
    return { k, x: mid(SHEET.x0 + hx - m, SHEET.x1 - hx + m + right / k, v.x), y: mid(SHEET.y0 + hy - m, SHEET.y1 - hy + m, v.y) };
  }
  static at(v: View, w: number, h: number, x: number, y: number): [number, number] {
    return [(x - v.x) * v.k + w / 2, (y - v.y) * v.k + h / 2];
  }
  paint(g: G, w: number, h: number, v: View, T: Trail = { done: [] }): void {
    const k = v.k,
      px = (n: number): number => n / k,
      l = lang();
    g.save();
    g.fillStyle = '#0b0d0c';
    g.fillRect(0, 0, w, h);
    g.translate(w / 2, h / 2);
    g.scale(k, k);
    g.translate(-v.x, -v.y);
    // Blatt mit abgenutztem Rand
    g.save();
    this.edge(g);
    g.shadowColor = 'rgba(0,0,0,.8)';
    g.shadowBlur = 24;
    g.fillStyle = '#8f8460';
    g.fill();
    g.shadowBlur = 0;
    g.clip();
    const m = 9,
      bx = SHEET.x0 + m,
      by = SHEET.y0 + m,
      bw = SHEET.x1 - SHEET.x0 - m * 2,
      bh = SHEET.y1 - SHEET.y0 - m * 2;
    g.save();
    g.beginPath();
    g.rect(bx, by, bw, bh);
    g.clip();
    g.fillStyle = SEA;
    g.fillRect(bx, by, bw, bh);
    g.lineJoin = g.lineCap = 'round';
    // Flachwasser
    g.strokeStyle = 'rgba(140,170,165,.10)';
    for (const q of [13, 7]) {
      g.lineWidth = Math.min(q, px(q * 6));
      g.stroke(this.coast);
    }
    g.fillStyle = OUT;
    g.fill(this.land[0]);
    g.fillStyle = SU;
    g.fill(this.land[1]);
    // Hoehenlinien
    g.strokeStyle = 'rgba(196,164,98,.30)';
    g.lineWidth = px(0.8);
    g.stroke(this.iso[0]);
    g.strokeStyle = 'rgba(196,164,98,.5)';
    g.lineWidth = px(1);
    g.stroke(this.iso[1]);
    g.strokeStyle = 'rgba(217,207,169,.12)';
    g.lineWidth = px(1);
    g.stroke(this.grid);
    // Fluesse
    g.strokeStyle = INK.blue;
    this.river.forEach((q, i) => {
      g.globalAlpha = 0.45 + i * 0.12;
      g.lineWidth = px(0.8 + i * 0.7 + Math.min(2.4, k * 0.22));
      g.stroke(q);
    });
    g.globalAlpha = 1;
    // Bahn: Strich mit Schwellen, ab mittlerem Massstab
    g.strokeStyle = 'rgba(16,18,14,.75)';
    g.lineWidth = px(1.6);
    g.stroke(this.rail);
    if (k > 1.5) {
      g.setLineDash([px(1.5), px(7)]);
      g.lineWidth = px(5);
      g.stroke(this.rail);
      g.setLineDash([]);
    }
    g.strokeStyle = 'rgba(20,24,20,.9)';
    g.lineWidth = px(1.1);
    g.stroke(this.coast);
    g.strokeStyle = 'rgba(217,207,169,.42)';
    g.setLineDash([px(5), px(3), px(1), px(3)]);
    g.lineWidth = px(1);
    g.stroke(this.rep);
    g.setLineDash([]);
    g.strokeStyle = 'rgba(168,44,34,.28)';
    g.lineWidth = Math.min(3.2, px(7));
    g.stroke(this.state);
    g.strokeStyle = 'rgba(217,207,169,.8)';
    g.setLineDash([px(8), px(4)]);
    g.lineWidth = px(1.2);
    g.stroke(this.state);
    g.setLineDash([]);
    this.threads(g, px, T);
    this.text(g, k, l);
    g.restore();
    // Rahmen mit Gradzahlen
    g.strokeStyle = '#2b2618';
    g.lineWidth = px(1.6);
    g.strokeRect(bx, by, bw, bh);
    g.lineWidth = px(0.8);
    g.strokeRect(bx - 1.6, by - 1.6, bw + 3.2, bh + 3.2);
    this.margin(g, by, bh);
    this.stamps(g);
    // Falze und Flecken
    for (const q of [1, 2, 3]) {
      const x = SHEET.x0 + ((SHEET.x1 - SHEET.x0) * q) / 4,
        s = g.createLinearGradient(x - 3, 0, x + 3, 0);
      s.addColorStop(0, 'rgba(0,0,0,0)');
      s.addColorStop(0.48, 'rgba(0,0,0,.22)');
      s.addColorStop(0.52, 'rgba(255,245,210,.13)');
      s.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = s;
      g.fillRect(x - 3, SHEET.y0, 6, SHEET.y1 - SHEET.y0);
    }
    {
      const y = (SHEET.y0 + SHEET.y1) / 2,
        s = g.createLinearGradient(0, y - 3, 0, y + 3);
      s.addColorStop(0, 'rgba(0,0,0,0)');
      s.addColorStop(0.48, 'rgba(0,0,0,.22)');
      s.addColorStop(0.52, 'rgba(255,245,210,.13)');
      s.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = s;
      g.fillRect(SHEET.x0, y - 3, SHEET.x1 - SHEET.x0, 6);
    }
    for (const [x, y, r] of [
      [300, 150, 46],
      [-330, -230, 60],
      [90, -280, 38],
    ]) {
      const s = g.createRadialGradient(x, y, r * 0.55, x, y, r);
      s.addColorStop(0, 'rgba(120,80,30,.05)');
      s.addColorStop(0.85, 'rgba(120,80,30,.14)');
      s.addColorStop(1, 'rgba(120,80,30,0)');
      g.fillStyle = s;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.restore();
    g.restore();
    // Korn und dunkle Raender liegen auf dem Bild, nicht auf der Karte
    g.save();
    g.fillStyle = g.createPattern(this.paper, 'repeat')!;
    g.fillRect(0, 0, w, h);
    const s = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.hypot(w, h) * 0.58);
    s.addColorStop(0, 'rgba(0,0,0,0)');
    s.addColorStop(1, 'rgba(0,0,0,.62)');
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    g.restore();
  }
  private edge(g: G): void {
    const r = rng(77),
      P: [number, number][] = [],
      run = (x0: number, y0: number, x1: number, y1: number): void => {
        const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 7),
          nx = (y1 - y0) / Math.hypot(x1 - x0, y1 - y0),
          ny = -(x1 - x0) / Math.hypot(x1 - x0, y1 - y0);
        for (let i = 0; i < n; i++) {
          const t = i / n,
            q = -(r() * 1.1 + (r() > 0.93 ? 3.2 * r() : 0));
          P.push([x0 + (x1 - x0) * t + nx * q, y0 + (y1 - y0) * t + ny * q]);
        }
      };
    run(SHEET.x0, SHEET.y0, SHEET.x1, SHEET.y0);
    run(SHEET.x1, SHEET.y0, SHEET.x1, SHEET.y1);
    run(SHEET.x1, SHEET.y1, SHEET.x0, SHEET.y1);
    run(SHEET.x0, SHEET.y1, SHEET.x0, SHEET.y0);
    g.beginPath();
    P.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
    g.closePath();
  }
  /** Rote Faeden: die Reihenfolge der zehn Kapitel, dazu die Sonderakten von Moskau aus */
  private threads(g: G, px: (n: number) => number, T: Trail): void {
    const line = (a: number, b: number, dash: number[], c: string, w: number): void => {
      const p = site(a),
        q = site(b),
        mx = (p.x + q.x) / 2,
        my = (p.y + q.y) / 2 + Math.hypot(q.x - p.x, q.y - p.y) * 0.07;
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.quadraticCurveTo(mx, my, q.x, q.y);
      g.setLineDash(dash.map(px));
      g.strokeStyle = c;
      g.lineWidth = px(w);
      g.stroke();
      g.setLineDash([]);
    };
    for (const n of CAMPAIGN) {
      const ok = T.done.includes(n),
        to = nextOf(n);
      if (to === null) continue;
      line(n, to, ok ? [] : [6, 6], ok ? 'rgba(200,54,42,.85)' : 'rgba(200,54,42,.42)', ok ? 1.8 : 1.2);
    }
    for (const n of NIGHTS)
      line(beforeOf(n) ?? FINALE, n, [2, 5], T.done.includes(n) ? 'rgba(217,207,169,.7)' : 'rgba(217,207,169,.32)', 1.3);
    // Kapitel 11: goldener Faden, erst sichtbar, wenn die Akte offen ist
    if (T.secret) line(FINALE, SECRET, [1.5, 4], T.done.includes(SECRET) ? 'rgba(226,184,84,.95)' : 'rgba(226,184,84,.6)', 1.6);
  }
  private text(g: G, k: number, l: 'de' | 'en' | 'ru'): void {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const m of MARKS) {
      const fade =
        Math.min(1, Math.max(0, (k / (m.from ?? 0.01) - 1) * 4)) *
        (m.kind === 'land' || m.kind === 'sea' ? Math.min(1, Math.max(0.25, 1.5 - k / 11)) : 1);
      if (fade <= 0.02) continue;
      const [x, y] = project(m.lon, m.lat);
      g.save();
      g.translate(x, y);
      if (m.rot) g.rotate(m.rot);
      g.globalAlpha = fade;
      if (m.kind === 'town') {
        const s = Math.min(1.5, 11 / k);
        g.beginPath();
        g.arc(0, 0, s * 0.2, 0, 7);
        g.fillStyle = INK.cream;
        g.fill();
        g.font = `400 ${s}px "PT Serif"`;
        g.textAlign = 'left';
        g.fillStyle = INK.dim;
        g.fillText(m.text, s * 0.45, s * 0.06);
        g.textAlign = 'center';
      } else if (m.kind === 'note') {
        g.font = `600 ${m.size}px Caveat, cursive`;
        g.fillStyle = 'rgba(214,92,76,.92)';
        g.fillText(NOTE[m.text]?.[l] ?? m.text, 0, 0);
      } else {
        g.font =
          m.kind === 'sea'
            ? `italic 400 ${m.size}px "PT Serif"`
            : m.kind === 'range'
              ? `italic 400 ${m.size}px "PT Serif"`
              : `500 ${m.size}px Oswald`;
        g.fillStyle = m.kind === 'sea' ? 'rgba(150,178,174,.5)' : m.kind === 'range' ? 'rgba(206,172,106,.6)' : 'rgba(217,207,169,.3)';
        if ('letterSpacing' in g)
          (g as unknown as { letterSpacing: string }).letterSpacing = `${m.size * (m.kind === 'range' ? 0.1 : 0.22)}px`;
        g.fillText(m.text, 0, 0);
        if ('letterSpacing' in g) (g as unknown as { letterSpacing: string }).letterSpacing = '0px';
      }
      g.restore();
    }
    if (k > 2.6) {
      g.fillStyle = 'rgba(160,190,190,.75)';
      g.globalAlpha = Math.min(1, (k - 2.6) * 1.2);
      for (const q of this.names) {
        g.save();
        g.translate(q.x, q.y);
        g.rotate(q.r);
        g.font = `italic 400 ${Math.min(2.2, 12 / k)}px "PT Serif"`;
        g.fillText(q.n, 0, -1.3);
        g.restore();
      }
      g.globalAlpha = 1;
    }
  }
  private margin(g: G, by: number, bh: number): void {
    g.fillStyle = '#2b2618';
    g.font = '500 4.4px Oswald';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let lon = 10; lon <= 170; lon += 10) {
      // Schnitt des Laengenkreises mit dem unteren Rand
      let a = 20,
        b = 82;
      for (let i = 0; i < 24; i++) {
        const c = (a + b) / 2;
        if (project(lon, c)[1] > by + bh) a = c;
        else b = c;
      }
      const x = project(lon, a)[0];
      if (x > SHEET.x0 + 14 && x < SHEET.x1 - 14 && a > 20.1) g.fillText(lon + '°', x, SHEET.y1 - 4.6);
    }
    g.textAlign = 'left';
    g.font = '600 5px Oswald';
    g.fillText('ГЕНЕРАЛЬНЫЙ ШТАБ · СЛУЖЕБНАЯ КАРТА · ИЗДАНИЕ 1976', SHEET.x0 + 12, SHEET.y0 + 4.9);
    g.textAlign = 'right';
    g.fillText('М 1:10 000 000 · ЭКЗ. № 9', SHEET.x1 - 12, SHEET.y0 + 4.9);
  }
  private stamps(g: G): void {
    const box = (x: number, y: number, r: number, T: string[], c: string, s: number): void => {
      g.save();
      g.translate(x, y);
      g.rotate(r);
      g.strokeStyle = g.fillStyle = c;
      g.lineWidth = s * 0.12;
      g.font = `700 ${s}px Oswald`;
      const w = Math.max(...T.map((q) => g.measureText(q).width)) + s * 1.2,
        h = T.length * s * 1.2 + s * 0.6;
      g.strokeRect(-w / 2, -h / 2, w, h);
      g.strokeRect(-w / 2 + s * 0.22, -h / 2 + s * 0.22, w - s * 0.44, h - s * 0.44);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      T.forEach((q, i) => g.fillText(q, 0, -h / 2 + s * 0.94 + i * s * 1.2));
      g.restore();
    };
    box(-322, -290, -0.09, ['СЕКРЕТНО'], 'rgba(178,44,32,.62)', 15);
    box(452, 226, 0.06, ['АРХИВ', '1976 · ДЕЛО 9'], 'rgba(178,44,32,.5)', 11);
    g.save();
    g.translate(-352, 226);
    g.rotate(-0.2);
    g.strokeStyle = g.fillStyle = 'rgba(70,96,128,.6)';
    g.lineWidth = 1.2;
    for (const r of [22, 14]) {
      g.beginPath();
      g.arc(0, 0, r, 0, 7);
      g.stroke();
    }
    g.font = '600 5px Oswald';
    g.textAlign = 'center';
    g.fillText('14 ДЕК 1976', 0, 1.6);
    const t = 'ПРОВЕРЕНО · ОТДЕЛ КАРТОГРАФИИ · ';
    [...t].forEach((c, i) => {
      g.save();
      g.rotate((i / t.length) * 6.2832);
      g.fillText(c, 0, -16.4);
      g.restore();
    });
    g.restore();
  }
}
let painter: Promise<AtlasPainter> | null = null;
/** Karte und Schrift einmal laden; danach liegt beides bereit */
export const atlas = (): Promise<AtlasPainter> =>
  (painter ??= Promise.all([
    import('./atlas-geo.json'),
    document.fonts?.load?.('600 20px Caveat', 'а').catch(() => null),
    document.fonts?.load?.('600 20px Caveat', 'a').catch(() => null),
  ]).then(([m]) => new AtlasPainter((m.default ?? m) as unknown as Geo)));
/** Welche Stadt liegt unter einem Bildpunkt? */
export function pick(v: View, w: number, h: number, x: number, y: number, reach = 26, skip = 0): number {
  let b = 0,
    bd = reach;
  for (const q of SITES) {
    if (q.num === skip) continue;
    const [a, c] = AtlasPainter.at(v, w, h, q.x, q.y),
      d = Math.hypot(a - x, c - y);
    if (d < bd) [b, bd] = [q.num, d];
  }
  return b;
}
