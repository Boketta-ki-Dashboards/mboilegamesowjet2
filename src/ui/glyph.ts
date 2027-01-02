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
    case 'mirrors':
      g.strokeRect(-19, -18, 15, 34);
      line(-15, -8, -9, -14);
      line(-15, 0, -7, -8);
      g.strokeStyle = red;
      line(4, -20, 22, -20);
      for (const x of [6, 12, 18]) {
        g.beginPath();
        g.moveTo(x, -20);
        g.bezierCurveTo(x + 4, -8, x - 4, 6, x, 18);
        g.stroke();
      }
      break;
    case 'cabin':
      line(-22, 2, 22, -18);
      line(0, -8, 0, 0);
      g.strokeStyle = red;
      g.strokeRect(-10, 0, 20, 17);
      line(-10, 8, 10, 8);
      break;
    case 'platform':
      g.strokeRect(-20, -18, 40, 15);
      line(0, -18, 0, -3);
      g.strokeStyle = red;
      line(-20, 9, 12, 9);
      line(5, 2, 13, 9, 5, 16);
      break;
    case 'pair':
      for (const [x, c] of [
        [-11, ink],
        [11, red],
      ] as const) {
        g.strokeStyle = g.fillStyle = c;
        dot(x, -12, 5);
        line(x - 8, 16, x - 8, 0, x + 8, 0, x + 8, 16);
      }
      g.strokeStyle = ink;
      g.setLineDash([3, 5]);
      line(-5, -18, 5, -18);
      g.setLineDash([]);
      break;
    case 'tram':
      g.strokeRect(-19, -12, 38, 22);
      for (const x of [-13, -3, 7]) g.strokeRect(x, -7, 7, 8);
      dot(-10, 13, 3);
      dot(10, 13, 3);
      line(-4, -12, 4, -20);
      g.strokeStyle = red;
      line(-22, 18, 22, 18);
      break;
    case 'waves':
      line(0, 18, 0, -6);
      dot(0, -8, 3);
      g.strokeStyle = red;
      for (const q of [8, 14, 20])
        for (const s of [0, Math.PI]) {
          g.beginPath();
          g.arc(0, -8, q, s - 0.6, s + 0.6);
          g.stroke();
        }
      break;
    case 'steam':
      line(-22, 12, 22, 12);
      line(-22, 19, 22, 19);
      g.strokeStyle = red;
      for (const x of [-12, 0, 12]) {
        g.beginPath();
        g.moveTo(x, 8);
        g.bezierCurveTo(x - 7, 0, x + 7, -8, x, -18);
        g.stroke();
      }
      break;
    case 'shutters':
      line(-18, -18, -18, 18);
      line(18, -18, 18, 18);
      for (const y of [-18, -12, -6, 0]) line(-18, y, 18, y);
      g.strokeStyle = red;
      line(0, 4, 0, 16);
      line(-6, 10, 0, 17, 6, 10);
      break;
    // Prypjat: Zaehlrohr mit Zeiger, darunter die Stufen
    case 'zone':
      g.beginPath();
      g.arc(0, 8, 19, Math.PI * 1.08, Math.PI * 1.92);
      g.stroke();
      for (let i = 0; i < 5; i++) {
        const a = Math.PI * (1.12 + i * 0.19);
        line(Math.cos(a) * 15, 8 + Math.sin(a) * 15, Math.cos(a) * 19, 8 + Math.sin(a) * 19);
      }
      line(-20, 17, 20, 17);
      g.strokeStyle = g.fillStyle = red;
      line(0, 10, 12, -6);
      dot(0, 10, 3);
      break;
    // Omsk: Sturmboe ueber einer Fussspur
    case 'buran':
      for (const [y, a] of [
        [-16, 14],
        [-8, 20],
        [0, 16],
      ]) {
        g.beginPath();
        g.moveTo(-21, y);
        g.bezierCurveTo(-6, y - 5, 4, y + 5, a, y);
        g.stroke();
      }
      g.fillStyle = red;
      for (const [x, y] of [
        [-13, 11],
        [-4, 17],
        [6, 10],
        [15, 16],
      ])
        dot(x, y, 2.6);
      break;
    // Kasan: Schranke mit Gegengewicht, die versetzt wird
    case 'closed':
      line(-14, 18, -14, -6);
      g.strokeRect(-20, 2, 11, 9);
      for (let i = 0; i < 4; i++) line(-8 + i * 7.5, -5 - i * 2.6, -3 + i * 7.5, -7 - i * 2.6);
      g.strokeStyle = red;
      line(-4, 14, 14, 14);
      line(8, 8, 15, 14, 8, 20);
      break;
  }
  g.restore();
}
