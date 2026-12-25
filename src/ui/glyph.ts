import type { RuleId } from '../gameplay/night';

type G = CanvasRenderingContext2D;
/** Kleine Zeichnung der Stadtregel fuer Karte und Kapitelblatt: Tusche auf Papier, r = halbe Breite. */
export function ruleGlyph(g: G, id: RuleId, x: number, y: number, r: number, ink = '#26211a', red = '#a3271d'): void {
  g.save();
  g.translate(x, y);
  g.scale(r / 24, r / 24);
  g.lineWidth = 2.6;
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = ink;
  g.fillStyle = ink;
  const line = (...p: number[]): void => {
      g.beginPath();
      for (let i = 0; i < p.length; i += 2)
        if (i) g.lineTo(p[i], p[i + 1]);
        else g.moveTo(p[i], p[i + 1]);
      g.stroke();
    },
    dot = (a: number, b: number, q: number): void => {
      g.beginPath();
      g.arc(a, b, q, 0, 7);
      g.fill();
    },
    foot = (a: number, b: number, w: number): void => {
      g.save();
      g.translate(a, b);
      g.rotate(w);
      g.beginPath();
      g.ellipse(0, -2, 2.6, 4.6, 0, 0, 7);
      g.fill();
      g.beginPath();
      g.ellipse(0, 5, 2, 2.4, 0, 0, 7);
      g.fill();
      g.restore();
    };
  switch (id) {
    case 'prints':
      foot(-19, 12, 0.7);
      foot(-10, 14, 0.7);
      foot(-9, 1, 0.7);
      foot(0, 3, 0.7);
      g.strokeStyle = red;
      line(6, -20, 6, 20);
      line(20, -20, 20, 20);
      g.setLineDash([5, 5]);
      line(13, -20, 13, 20);
      g.setLineDash([]);
      break;
    case 'valve':
      g.strokeStyle = red;
      g.beginPath();
      g.arc(-6, 4, 11, 0, 7);
      g.stroke();
      for (let i = 0; i < 4; i++) line(-6, 4, -6 + Math.cos(i * 1.571 + 0.4) * 11, 4 + Math.sin(i * 1.571 + 0.4) * 11);
      g.strokeStyle = ink;
      for (const k of [0, 8, 16]) {
        g.beginPath();
        g.moveTo(8 + k * 0.7, 6 - k * 0.4);
        g.bezierCurveTo(2 + k, -4, 16 + k * 0.4, -8, 9 + k * 0.7, -20);
        g.stroke();
      }
      break;
    case 'horn':
      line(-20, -5, -8, -5, 6, -14, 6, 14, -8, 5, -20, 5, -20, -5);
      g.strokeStyle = red;
      for (const q of [8, 14, 20]) {
        g.beginPath();
        g.arc(4, 0, q, -0.7, 0.7);
        g.stroke();
      }
      break;
    case 'bridges':
      line(-22, 8, 22, 8);
      g.beginPath();
      g.arc(-10, 8, 8, Math.PI, 0);
      g.stroke();
      g.beginPath();
      g.arc(12, 8, 8, Math.PI, 0);
      g.stroke();
      g.strokeStyle = red;
      line(-18, -12, -2, -12, -8, -17);
      line(-2, -12, -8, -7);
      line(8, -16, 16, -8);
      line(16, -16, 8, -8);
      break;
    case 'sweep':
      line(-18, 20, -18, -14);
      dot(-18, -16, 4);
      g.strokeStyle = red;
      line(-16, -14, 6, 16, 22, 12, -16, -16);
      g.beginPath();
      g.ellipse(14, 14, 8, 3.4, -0.2, 0, 7);
      g.stroke();
      break;
    case 'alarm':
      line(-20, -14, -4, -14, -4, 12, -20, 12, -20, -14);
      g.strokeStyle = red;
      line(0, -10, 8, -16);
      line(1, -1, 11, -1);
      line(0, 8, 8, 14);
      g.strokeStyle = ink;
      line(22, 18, 22, 4, 16, 9);
      line(22, 4, 28, 9);
      break;
    case 'crowd':
      for (const [a, c] of [
        [-16, 0],
        [-6, 1],
        [4, 0],
        [14, 1],
      ]) {
        g.fillStyle = a === -6 ? red : ink;
        g.strokeStyle = g.fillStyle;
        dot(a, -9 + c, 4);
        line(a, -4 + c, a, 8 + c, a - 4, 17);
        line(a, 8 + c, a + 4, 17);
      }
      break;
    case 'gusts':
      line(-22, -14, 22, -18);
      g.strokeStyle = red;
      for (const q of [-2, 7, 16]) {
        g.beginPath();
        g.moveTo(-22, q);
        g.bezierCurveTo(-8, q - 7, 4, q + 7, 20, q - 2);
        g.stroke();
      }
      break;
    case 'heights':
      line(-22, -8, 22, -8);
      line(-22, 16, 22, 16);
      dot(-10, -15, 3.6);
      g.fillStyle = red;
      dot(-10, 9, 3.6);
      g.strokeStyle = red;
      line(10, -2, 10, 11, 5, 6);
      line(10, 11, 15, 6);
      break;
    case 'archive':
      line(-16, -20, 16, -20, 16, 20, -16, 20, -16, -20);
      line(-10, -11, 10, -11);
      line(-10, 0, 10, 0);
      line(-10, 11, 10, 11);
      g.strokeStyle = red;
      line(-12, 4, 12, -4);
      break;
  }
  g.restore();
}
