import type { Dose } from '../gameplay/dose';

/**
 * Messgeraet der Sonderakte Prypjat (Nachtrag 0.17, §7.3): ein Zeigerinstrument nach Art alter Feldgeraete, gezeichnet, nicht
 * fotografiert. Der Zeiger folgt dem Messwert traege und zittert mit jedem Klick; der schmale Balken rechts ist die Belastung.
 */
const W = 208,
  H = 132;
export class Counter {
  readonly el = document.createElement('canvas');
  private face: HTMLCanvasElement;
  private needle = 0;
  private kick = 0;
  private lamp = 0;
  private drawn = '';
  constructor() {
    this.el.width = W * 2;
    this.el.height = H * 2;
    this.el.className = 'geiger';
    this.el.setAttribute('role', 'img');
    this.face = this.plate();
  }
  tick(v: number): void {
    this.kick = Math.min(1, this.kick + 0.25 + v * 0.3);
    this.lamp = 1;
  }
  private plate(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = W * 2;
    c.height = H * 2;
    const g = c.getContext('2d')!;
    g.scale(2, 2);
    // Gehaeuse: Hammerschlaglack mit Kratzern
    const bd = g.createLinearGradient(0, 0, 0, H);
    bd.addColorStop(0, '#4b5346');
    bd.addColorStop(1, '#31372f');
    g.fillStyle = bd;
    g.beginPath();
    g.roundRect(1, 1, W - 2, H - 2, 9);
    g.fill();
    for (let i = 0; i < 900; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,255,240,.035)' : 'rgba(0,0,0,.06)';
      g.beginPath();
      g.arc((i * 73.13) % W, (i * 41.77) % H, 1.1, 0, 7);
      g.fill();
    }
    g.strokeStyle = 'rgba(220,225,200,.16)';
    g.lineWidth = 0.7;
    for (const [x, y, a, b] of [
      [14, 118, 44, 112],
      [180, 12, 196, 30],
      [90, 124, 128, 127],
    ]) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(a, b);
      g.stroke();
    }
    for (const [x, y] of [
      [9, 9],
      [W - 9, 9],
      [9, H - 9],
      [W - 9, H - 9],
    ]) {
      g.fillStyle = '#8d9188';
      g.beginPath();
      g.arc(x, y, 3.2, 0, 7);
      g.fill();
      g.strokeStyle = '#22261f';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x - 2.2, y - 1);
      g.lineTo(x + 2.2, y + 1);
      g.stroke();
    }
    // Zifferblatt
    g.fillStyle = '#14160f';
    g.beginPath();
    g.roundRect(14, 14, 150, 86, 7);
    g.fill();
    g.fillStyle = '#d9d2b4';
    g.beginPath();
    g.roundRect(18, 18, 142, 78, 5);
    g.fill();
    const cx = 89,
      cy = 104,
      at = (v: number): number => -Math.PI / 2 + (v - 0.5) * 1.72;
    for (const [a, b, col] of [
      [0.16, 0.42, '#b99a3a'],
      [0.42, 0.78, '#b0632a'],
      [0.78, 1, '#9c2a1c'],
    ] as const) {
      g.strokeStyle = col;
      g.lineWidth = 5;
      g.beginPath();
      g.arc(cx, cy, 64, at(a), at(b));
      g.stroke();
    }
    g.strokeStyle = g.fillStyle = '#26241b';
    g.lineWidth = 1;
    g.textAlign = 'center';
    g.font = '600 9px Oswald, sans-serif';
    for (let i = 0; i <= 20; i++) {
      const a = at(i / 20),
        r = i % 5 ? 70 : 74;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 66.5, cy + Math.sin(a) * 66.5);
      g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      g.stroke();
      if (i % 5 === 0) g.fillText(String(i / 5), cx + Math.cos(a) * 81, cy + Math.sin(a) * 81 + 3);
    }
    g.font = '600 10px Oswald, sans-serif';
    g.fillText('ИЗМЕРИТЕЛЬ', cx, 66);
    g.font = '500 7px Oswald, sans-serif';
    g.fillText('СТУПЕНЬ I — IV', cx, 76);
    // Rechts: Belastung, unten Klinkenbuchse und Typenschild
    g.fillStyle = '#14160f';
    g.beginPath();
    g.roundRect(174, 18, 20, 82, 4);
    g.fill();
    g.fillStyle = '#b9b59c';
    g.font = '500 6.6px Oswald, sans-serif';
    g.fillText('ЛИЧН.', 184, 110);
    g.fillStyle = '#1b1e18';
    g.fillRect(18, 106, 66, 14);
    g.fillStyle = '#c9c4a4';
    g.fillText('№ 09 · 1984', 51, 116);
    return c;
  }
  /** `calm`: weniger Zittern fuer empfindliche Spieler */
  update(dt: number, d: Dose, calm: boolean): void {
    this.kick = Math.max(0, this.kick - dt * 4.5);
    this.lamp = Math.max(0, this.lamp - dt * 9);
    const want = Math.min(1.02, d.here + this.kick * 0.035 * (calm ? 0.3 : 1));
    this.needle += (want - this.needle) * (1 - Math.exp(-5.5 * dt));
    const key = `${this.needle.toFixed(3)}|${Math.round(d.v)}|${this.lamp > 0.4 ? 1 : 0}`;
    if (key === this.drawn) return;
    this.drawn = key;
    const g = this.el.getContext('2d')!,
      cx = 89,
      cy = 104,
      a = -Math.PI / 2 + (this.needle - 0.5) * 1.72;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W * 2, H * 2);
    g.drawImage(this.face, 0, 0);
    g.scale(2, 2);
    g.save();
    g.beginPath();
    g.rect(18, 18, 142, 78);
    g.clip();
    g.strokeStyle = 'rgba(0,0,0,.28)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(cx + 2, cy + 2);
    g.lineTo(cx + 2 + Math.cos(a) * 68, cy + 2 + Math.sin(a) * 68);
    g.stroke();
    g.strokeStyle = '#8a1f14';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70);
    g.stroke();
    const gl = g.createLinearGradient(18, 18, 100, 96);
    gl.addColorStop(0, 'rgba(255,255,255,.2)');
    gl.addColorStop(0.4, 'rgba(255,255,255,0)');
    g.fillStyle = gl;
    g.fillRect(18, 18, 142, 78);
    g.restore();
    const k = d.v / 100;
    g.fillStyle = k > 0.8 ? '#c23a22' : k > 0.5 ? '#c77b2c' : '#a8a84c';
    g.fillRect(177, 97 - 76 * k, 14, 76 * k);
    g.strokeStyle = 'rgba(230,226,200,.4)';
    g.lineWidth = 0.7;
    for (let i = 1; i < 4; i++) {
      g.beginPath();
      g.moveTo(177, 97 - i * 19);
      g.lineTo(183, 97 - i * 19);
      g.stroke();
    }
    g.fillStyle = this.lamp > 0.4 ? '#ffb04a' : '#4a2f14';
    g.beginPath();
    g.arc(150, 113, 4, 0, 7);
    g.fill();
  }
}
