// Nachbearbeitung einer Aufnahme: Stille kuerzen, einheitliche Lautstaerke, mono, kleine Datei.
// Einfache Pegelrechnung statt ffmpeg-loudnorm: Der braucht mindestens drei Sekunden, unsere Saetze dauern oft nur eine.
import { execFileSync } from 'node:child_process';

const SR = 44100,
  db = (x) => 20 * Math.log10(Math.max(x, 1e-9));
export function hasFfmpeg() {
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}
export const decode = (file) => {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
};
/** Rueckgabe: bearbeitete Abtastwerte und Messwerte. Sprachpegel -20 dB, Spitze hoechstens -1,5 dB. */
export function polish(x) {
  const n = 441,
    F = [];
  for (let i = 0; i + n <= x.length; i += n) {
    let s = 0;
    for (let k = 0; k < n; k++) s += x[i + k] ** 2;
    F.push(db(Math.sqrt(s / n)));
  }
  const top = Math.max(-90, ...F),
    on = F.map((v) => v > Math.max(top - 38, -60)),
    a = on.indexOf(true),
    b = on.lastIndexOf(true);
  if (a < 0 || top < -50) return { error: 'nur Stille' };
  const from = Math.max(0, a * n - 0.04 * SR),
    to = Math.min(x.length, (b + 1) * n + 0.14 * SR),
    y = x.slice(from, to),
    speech = F.filter((v) => v > top - 20),
    rms = db(Math.sqrt(speech.reduce((s, v) => s + 10 ** (v / 10), 0) / speech.length)),
    gain = 10 ** (Math.max(-24, Math.min(24, -20 - rms)) / 20),
    lim = 10 ** (-1.5 / 20),
    knee = lim * 0.7;
  let peak = 0;
  for (let i = 0; i < y.length; i++) {
    let v = y[i] * gain;
    // Weiche Begrenzung nur fuer einzelne Spitzen
    const q = Math.abs(v);
    if (q > knee) v = Math.sign(v) * (knee + (lim - knee) * Math.tanh((q - knee) / (lim - knee)));
    const f = Math.min(1, i / (0.008 * SR), (y.length - 1 - i) / (0.06 * SR));
    y[i] = v * Math.max(0, f);
    peak = Math.max(peak, Math.abs(y[i]));
  }
  return { y, dur: y.length / SR, peak: db(peak), rms };
}
export function encode(y, file) {
  execFileSync(
    'ffmpeg',
    ['-y', '-v', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', file],
    {
      input: Buffer.from(y.buffer, y.byteOffset, y.byteLength),
    },
  );
}
