import type { Paper } from '../gameplay/mission';
import { lang } from '../i18n/strings';
import { h } from './dom';
import { SHAPE_COLOR, type Shape } from './shapes';

/**
 * Papiere der Zusatzkampagne. Alles, was man zum Loesen braucht, steht als Ziffer, Pfeil oder Form darauf und wird gross
 * gezeichnet. Eine Zeile beginnt mit einem Zeichen: `#` grosse Zahl, `~` verwischt, `>` Pfeil, `^` Muster, `!` rot, `|` Tabelle.
 */
type G = CanvasRenderingContext2D;
export function shape(g: G, s: Shape, x: number, y: number, r: number, c = SHAPE_COLOR[s]): void {
  g.save();
  g.translate(x, y);
  g.fillStyle = c;
  g.strokeStyle = c;
  g.lineWidth = r * 0.3;
  g.lineJoin = 'miter';
  g.beginPath();
  if (s === 'raute') {
    g.moveTo(0, -r);
    g.lineTo(r * 0.72, 0);
    g.lineTo(0, r);
    g.lineTo(-r * 0.72, 0);
    g.closePath();
    g.fill();
  } else if (s === 'zacke') {
    for (let i = 0; i <= 4; i++) g.lineTo(-r + (i * r) / 2, i % 2 ? -r * 0.7 : r * 0.6);
    g.stroke();
  } else if (s === 'kreis') {
    g.arc(0, 0, r * 0.72, 0, 7);
    g.stroke();
    g.beginPath();
    g.arc(0, 0, r * 0.24, 0, 7);
    g.fill();
  } else {
    g.arc(0, 0, r * 0.85, 0.5, 5.2);
    g.arc(r * 0.42, -r * 0.12, r * 0.62, 4.6, 1.1, true);
    g.closePath();
    g.fill();
  }
  g.restore();
}
export function drawPaper(p: Paper, w = 300): HTMLCanvasElement {
  const lines = p.rows.map((q) => ({ k: '#~>^!|'.includes(q[0]) ? q[0] : ' ', s: '#~>^!|'.includes(q[0]) ? q.slice(1) : q })),
    H = { '#': 62, '~': 58, '>': 54, '^': 76, '!': 34, '|': 32, ' ': 28 } as Record<string, number>,
    ht = 62 + lines.reduce((a, q) => a + H[q.k], 0) + 18,
    c = h('canvas', { width: w * 2, height: ht * 2, class: 'pap' }),
    g = c.getContext('2d')!;
  c.setAttribute('role', 'img');
  c.setAttribute('aria-label', `${p.title[lang()]}: ${p.rows.join('; ')}`);
  g.scale(2, 2);
  const cloth = p.kind === 'cloth';
  g.fillStyle = cloth ? '#d9ccaa' : p.kind === 'ticket' ? '#d8c79a' : '#e6dcbf';
  g.fillRect(0, 0, w, ht);
  g.strokeStyle = 'rgba(60,46,28,.5)';
  g.lineWidth = 1.5;
  g.strokeRect(6, 6, w - 12, ht - 12);
  if (p.kind === 'ticket')
    for (let i = 0; i < 14; i++) {
      g.fillStyle = 'rgba(20,16,10,.85)';
      g.beginPath();
      g.arc((i + 0.5) * (w / 14), 0, 4, 0, 7);
      g.fill();
    }
  if (p.kind === 'form') {
    // Gerissene Kante: links oder rechts, je nach Haelfte
    g.fillStyle = '#1a1712';
    const right = p.id.endsWith('a');
    g.beginPath();
    g.moveTo(right ? w : 0, 0);
    for (let y = 0; y <= ht; y += 9) g.lineTo(right ? w - 5 - ((y * 7) % 11) : 5 + ((y * 5) % 11), y);
    g.lineTo(right ? w : 0, ht);
    g.fill();
  }
  g.fillStyle = '#7c1a15';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '600 17px Oswald, sans-serif';
  g.fillText(p.title[lang()].toUpperCase(), w / 2, 28, w - 30);
  g.fillRect(18, 44, w - 36, 1.5);
  let y = 56;
  for (const q of lines) {
    const m = y + H[q.k] / 2;
    g.fillStyle = '#26211a';
    g.textAlign = 'center';
    if (q.k === '#') {
      g.font = '700 46px Oswald, sans-serif';
      g.fillText(q.s, w / 2, m, w - 40);
    } else if (q.k === '~') {
      g.font = '700 44px Oswald, sans-serif';
      g.fillText(q.s, w / 2, m, w - 40);
      const s = g.createLinearGradient(w * 0.2, 0, w * 0.86, 0);
      s.addColorStop(0, 'rgba(90,72,46,0)');
      s.addColorStop(0.35, 'rgba(90,72,46,.42)');
      s.addColorStop(1, 'rgba(90,72,46,0)');
      g.fillStyle = s;
      g.fillRect(w * 0.2, m - 20, w * 0.66, 38);
    } else if (q.k === '>') {
      g.font = '600 26px Oswald, sans-serif';
      g.fillText(q.s, w / 2, m, w - 40);
    } else if (q.k === '^') {
      const S = q.s.split(',') as Shape[],
        n = S.length,
        d = Math.min(62, (w - 40) / n);
      S.forEach((v, i) => shape(g, v, w / 2 + (i - (n - 1) / 2) * d, m, Math.min(24, d * 0.38)));
    } else if (q.k === '|') {
      const C = q.s.split('|');
      g.font = '500 17px "PT Mono", monospace';
      C.forEach((v, i) => {
        g.textAlign = i ? 'right' : 'left';
        const red = v.startsWith('!');
        g.fillStyle = red ? '#a3271d' : '#26211a';
        g.fillText(red ? v.slice(1) : v, i ? 24 + ((w - 48) * i) / (C.length - 1) : 24, m);
      });
      g.fillStyle = 'rgba(60,46,28,.3)';
      g.fillRect(20, y + H['|'] - 1, w - 40, 1);
    } else {
      g.fillStyle = q.k === '!' ? '#a3271d' : '#26211a';
      g.font = `${q.k === '!' ? 600 : 400} ${q.k === '!' ? 20 : 16}px "PT Serif", serif`;
      g.fillText(q.s, w / 2, m, w - 34);
    }
    y += H[q.k];
  }
  return c;
}
/** Papier mit Titel und Erklaerung in der eingestellten Sprache. */
export const paperCard = (p: Paper, w = 300): HTMLElement =>
  h('figure', { class: 'paper' }, drawPaper(p, w), p.note ? h('figcaption', {}, p.note[lang()]) : null);
