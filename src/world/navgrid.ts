import { CollisionWorld, MAX_DROP, STEP_UP } from './collision';

export interface NavPoint {
  x: number;
  y: number;
  z: number;
  door: number;
  /** Dieser Punkt wird ueber einen Ueberstieg erreicht (Nummer aus WorldBuilder.vaults) */ vault?: number;
}
const DX = [1, 0, -1, 0, 1, -1, -1, 1],
  DZ = [0, 1, 0, -1, 1, 1, -1, -1];
const K = (ix: number, iz: number): number => (ix + 4096) * 8192 + (iz + 4096);

/**
 * Begehbares Netz, per Flutfuellung ab dem Startpunkt erzeugt. Mehrere Etagen je Zelle moeglich.
 * Was hier nicht enthalten ist, ist zu Fuss nicht erreichbar -> Grundlage des LevelValidators.
 */
/** So zielstrebig suchen Figuren (gemessen ueber je 120 Wege in sechs Staedten: +1 % Weg, halb so viele Knoten). */
const GREED = 1.15;
/** Arbeitsspeicher einer laufenden Suche. */
class Work {
  g: Float32Array;
  f: Float32Array;
  from: Int32Array;
  mark: Int32Array;
  done: Int32Array;
  run = 0;
  it = 0;
  t = 0;
  greed = 1;
  limit = 0;
  jitter?: (n: number) => number;
  hop?: (id: number) => number;
  /** Halde aus Knoten und ihrem Wert beim Einlegen: der Wert eines Knotens darf sich danach aendern */
  heap: number[] = [];
  keys: number[] = [];
  constructor(n: number) {
    this.g = new Float32Array(n);
    this.f = new Float32Array(n);
    this.from = new Int32Array(n);
    this.mark = new Int32Array(n);
    this.done = new Int32Array(n);
  }
  push(n: number): void {
    const h = this.heap,
      q = this.keys,
      v = this.f[n];
    let i = h.length;
    h.push(n);
    q.push(v);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (q[p] <= v) break;
      h[i] = h[p];
      q[i] = q[p];
      i = p;
    }
    h[i] = n;
    q[i] = v;
  }
  pop(): number {
    const h = this.heap,
      q = this.keys,
      top = h[0],
      last = h.pop()!,
      v = q.pop()!,
      l = h.length;
    if (!l) return top;
    let i = 0;
    for (;;) {
      let c = i * 2 + 1;
      if (c >= l) break;
      if (c + 1 < l && q[c + 1] < q[c]) c++;
      if (q[c] >= v) break;
      h[i] = h[c];
      q[i] = q[c];
      i = c;
    }
    h[i] = last;
    q[i] = v;
    return top;
  }
}
export class NavGrid {
  readonly x: number[] = [];
  readonly y: number[] = [];
  readonly z: number[] = [];
  readonly door: number[] = [];
  readonly zone: number[] = [];
  readonly link: number[] = [];
  readonly tight: number[] = [];
  private cells = new Map<number, number[]>();
  /** Zusammenhaengende Bereiche samt Ueberstiegen: dazwischen gibt es keinen Weg, also auch keine Suche */
  private isle: Int32Array | null = null;
  /** Ueberstiege: je Knoten hoechstens eine Kante [Zielknoten, Nummer, Laenge] */
  private hops = new Map<number, [number, number, number]>();
  /** Zwei Knoten beiderseits einer Kante verbinden. Nur wer beim Suchen eigene Kosten dafuer nennt, benutzt sie. */
  bridge(id: number, a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): boolean {
    const m = this.nearest(a.x, a.y, a.z, 0.8),
      n = this.nearest(b.x, b.y, b.z, 0.8);
    if (m < 0 || n < 0 || m === n || this.hops.has(m) || this.hops.has(n)) return false;
    const l = Math.hypot(this.x[m] - this.x[n], this.z[m] - this.z[n]);
    this.hops.set(m, [n, id, l]);
    this.hops.set(n, [m, id, l]);
    this.isle = null;
    return true;
  }
  /**
   * Knoten in einem gedrehten Rechteck verteuern (gefallenes Hindernis) oder wieder freigeben (k = 1). Wege fuehren dann lieber
   * aussen herum, bleiben aber moeglich. Liefert die Zahl der betroffenen Knoten.
   */
  weigh(x: number, y: number, z: number, hx: number, hz: number, yaw: number, k: number): number {
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      R = Math.ceil(Math.hypot(hx, hz) / this.cell) + 1,
      ix = Math.round(x / this.cell),
      iz = Math.round(z / this.cell);
    let n = 0;
    for (let a = -R; a <= R; a++)
      for (let b = -R; b <= R; b++)
        for (const m of this.cells.get(K(ix + a, iz + b)) ?? []) {
          const dx = this.x[m] - x,
            dz = this.z[m] - z;
          if (Math.abs(this.y[m] - y) > 0.8 || Math.abs(dx * c - dz * s) > hx || Math.abs(dx * s + dz * c) > hz) continue;
          const was = this.base.get(m) ?? this.T[m];
          if (k === 1) this.base.delete(m);
          else this.base.set(m, was);
          this.T[m] = this.tight[m] = was * k;
          n++;
        }
    return n;
  }
  private base = new Map<number, number>();
  private work!: Work;
  // Kompakte Kopien fuer die Suche; die offenen Listen bleiben die Quelle
  private L!: Int32Array;
  private T!: Float32Array;
  private D!: Int32Array;
  private X!: Float32Array;
  private Y!: Float32Array;
  private Z!: Float32Array;
  constructor(
    private w: CollisionWorld,
    seeds: { x: number; y: number; z: number }[],
    readonly cell = 0.5,
    readonly radius = 0.3,
    gates: readonly { x: number; y: number; z: number; yaw: number; door: number }[] = [],
  ) {
    for (const s of seeds) this.seed(s.x, s.y, s.z);
    this.grow();
    // Ein Durchgang kann ein Zimmer erst erschliessen, wenn das Netz seine Schwelle erreicht hat: wiederholen, bis nichts mehr folgt
    const left = [...gates];
    for (let more = true; more;) {
      more = false;
      for (let i = left.length - 1; i >= 0; i--)
        if (this.gate(left[i])) {
          left.splice(i, 1);
          this.grow();
          more = true;
        }
    }
    // Eine Schwelle kann in einem Fach stehen, das expand() danach gebraucht hat: dann in ein freies ausweichen
    for (const [n, f, id] of this.back)
      if (this.link[n * 8 + f] !== id) {
        const q = [7, 6, 5, 4, 3, 2, 1, 0].find((k) => this.link[n * 8 + k] < 0);
        if (q !== undefined) this.link[n * 8 + q] = id;
      }
    const n = this.x.length;
    this.work = new Work(n);
    // Wandnaehe leicht verteuern, damit Wege mittig verlaufen
    for (let i = 0; i < n; i++) {
      let c = 0;
      for (let k = 0; k < 8; k++) if (this.link[i * 8 + k] < 0) c++;
      this.tight.push(c ? 1.55 : 1);
    }
    this.L = Int32Array.from(this.link);
    this.T = Float32Array.from(this.tight);
    this.D = Int32Array.from(this.door);
    this.X = Float32Array.from(this.x);
    this.Y = Float32Array.from(this.y);
    this.Z = Float32Array.from(this.z);
  }
  get size(): number {
    return this.x.length;
  }
  /** Nachbarknoten von k. */
  each(k: number, fn: (n: number) => void): void {
    for (let i = 0; i < 8; i++) if (this.link[k * 8 + i] >= 0) fn(this.link[k * 8 + i]);
  }
  /** Zahl der Knoten im Umkreis r auf derselben Hoehe. */
  around(x: number, y: number, z: number, r: number): number {
    let n = 0;
    for (let i = 0; i < this.x.length; i++) if (Math.abs(this.y[i] - y) < 0.8 && Math.hypot(this.x[i] - x, this.z[i] - z) < r) n++;
    return n;
  }
  private seed(x: number, y: number, z: number): void {
    const ix = Math.round(x / this.cell),
      iz = Math.round(z / this.cell);
    for (let r = 0; r < 5; r++)
      for (let a = -r; a <= r; a++)
        for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r && this.node(ix + a, iz + b, y, true) >= 0) return;
  }
  private node(ix: number, iz: number, y: number, up = false): number {
    const a = this.cells.get(K(ix, iz));
    if (a) for (const n of a) if (Math.abs(this.y[n] - y) < 0.62) return n;
    const x = ix * this.cell,
      z = iz * this.cell,
      g = this.w.ground(x, z, y, up ? 1 : undefined);
    if (g.y > y + (up ? 1 : 0.47) || g.y < y - MAX_DROP * 0.72) return -1;
    if (a) for (const n of a) if (Math.abs(this.y[n] - g.y) < 0.3) return n;
    const c = this.w.clear(x, z, this.radius, g.y);
    if (!c.ok) return -1;
    const id = this.x.length;
    this.x.push(x);
    this.y.push(g.y);
    this.z.push(z);
    this.door.push(c.door);
    this.zone.push(g.zone);
    for (let k = 0; k < 8; k++) this.link.push(-1);
    if (a) a.push(id);
    else this.cells.set(K(ix, iz), [id]);
    return id;
  }
  /**
   * Begehbare Stufe: hinab und sanft hinauf ohne weitere Pruefung. Steilere Verbindungen werden in kleinen Schritten so
   * abgegangen, wie ein Koerper es taete: Treppen und Haenge gelingen, eine Podestkante aus tiefem Schnee nicht.
   */
  private step(i: number, n: number): boolean {
    const d = this.y[n] - this.y[i];
    if (d <= -0.5 || d >= 0.5) return false;
    if (d < STEP_UP * 0.6) return true;
    let y = this.y[i];
    for (let k = 1; k <= 10; k++) {
      const x = this.x[i] + ((this.x[n] - this.x[i]) * k) / 10,
        z = this.z[i] + ((this.z[n] - this.z[i]) * k) / 10;
      y = this.w.ground(x, z, y).y;
      if (!this.w.clear(x, z, this.radius, y).ok) return false;
    }
    return Math.abs(y - this.y[n]) < 0.12;
  }
  /** Durchgaenge: Knoten ausserhalb des Rasters, mitten in der Oeffnung */ private readonly odd = new Set<number>();
  private grown = 0;
  private grow(): void {
    for (; this.grown < this.x.length; this.grown++) if (!this.odd.has(this.grown)) this.expand(this.grown);
  }
  /**
   * Schwelle: Steht ein Haus schraeg zum Raster, trifft oft kein Rasterpunkt genau in die Tuer. Dann verbindet ein eigener Knoten in
   * der Oeffnung beide Seiten. Liefert false, solange keine Seite erreicht ist.
   */
  private gate(g: { x: number; y: number; z: number; yaw: number; door: number }): boolean {
    const s = Math.sin(g.yaw),
      c = Math.cos(g.yaw),
      side = (k: number): number[] => {
        const L: [number, number][] = [],
          ix = Math.round((g.x + s * k * 0.7) / this.cell),
          iz = Math.round((g.z + c * k * 0.7) / this.cell);
        for (let a = -2; a <= 2; a++)
          for (let b = -2; b <= 2; b++) {
            const x = (ix + a) * this.cell,
              z = (iz + b) * this.cell,
              q = ((x - g.x) * s + (z - g.z) * c) * k,
              d = Math.hypot(x - g.x, z - g.z);
            if (q < 0.25 || d > 1.35) continue;
            let ok = true;
            for (let t = 0; t <= 1 && ok; t += 0.125) ok = this.w.clear(g.x + (x - g.x) * t, g.z + (z - g.z) * t, 0.26, g.y).ok;
            if (!ok) continue;
            const n = this.node(ix + a, iz + b, g.y + 0.05);
            if (n >= 0 && !this.odd.has(n)) L.push([n, d]);
          }
        return L.sort((p, q) => p[1] - q[1])
          .slice(0, 4)
          .map((q) => q[0]);
      },
      had = this.x.length,
      A = side(1),
      B = side(-1);
    if (![...A, ...B].some((n) => n < had)) {
      // Noch von keiner Seite erreicht: Probeknoten wieder entfernen
      for (let n = this.x.length - 1; n >= had; n--) this.drop(n);
      return false;
    }
    if (!A.length || !B.length) return true;
    const id = this.x.length;
    this.x.push(g.x);
    this.y.push(g.y);
    this.z.push(g.z);
    this.door.push(g.door);
    this.zone.push(this.w.ground(g.x, g.z, g.y + 0.05).zone);
    for (let k = 0; k < 8; k++) this.link.push(-1);
    this.odd.add(id);
    [...A, ...B].forEach((n, k) => {
      const f = [7, 6, 5, 4, 3, 2, 1, 0].find((q) => this.link[n * 8 + q] < 0);
      if (f === undefined) return;
      this.link[id * 8 + k] = n;
      this.link[n * 8 + f] = id;
      this.back.push([n, f, id]);
    });
    return true;
  }
  /** Rueckwege zu Schwellenknoten; expand() darf sie nicht ueberschreiben */ private back: [number, number, number][] = [];
  private drop(n: number): void {
    const k = K(Math.round(this.x[n] / this.cell), Math.round(this.z[n] / this.cell)),
      a = this.cells.get(k);
    if (a) {
      const i = a.indexOf(n);
      if (i >= 0) a.splice(i, 1);
      if (!a.length) this.cells.delete(k);
    }
    this.x.pop();
    this.y.pop();
    this.z.pop();
    this.door.pop();
    this.zone.pop();
    this.link.length -= 8;
  }
  private expand(i: number): void {
    const ix = Math.round(this.x[i] / this.cell),
      iz = Math.round(this.z[i] / this.cell),
      y = this.y[i],
      o = i * 8;
    for (let k = 0; k < 4; k++) {
      const n = this.node(ix + DX[k], iz + DZ[k], y);
      if (n >= 0 && this.step(i, n)) this.link[o + k] = n;
    }
    for (let k = 4; k < 8; k++) {
      const a = k - 4,
        b = (k - 3) % 4;
      if (this.link[o + a] < 0 || this.link[o + b] < 0) continue;
      const n = this.node(ix + DX[k], iz + DZ[k], y);
      if (n >= 0 && this.step(i, n)) this.link[o + k] = n;
    }
  }
  nearest(x: number, y: number, z: number, max = 3): number {
    const ix = Math.round(x / this.cell),
      iz = Math.round(z / this.cell),
      R = Math.ceil(max / this.cell);
    let best = -1,
      bd = Infinity;
    for (let r = 0; r <= R; r++) {
      if (best >= 0 && (r - 1) * this.cell > Math.sqrt(bd)) break;
      for (let a = -r; a <= r; a++)
        for (let b = -r; b <= r; b++) {
          if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
          const c = this.cells.get(K(ix + a, iz + b));
          if (!c) continue;
          for (const n of c) {
            const dy = Math.abs(this.y[n] - y);
            if (dy > 1.3) continue;
            const d = (this.x[n] - x) ** 2 + (this.z[n] - z) ** 2 + dy * dy * 4;
            if (d < bd) {
              bd = d;
              best = n;
            }
          }
        }
    }
    return best;
  }
  /** A*; liefert geglaettete Wegpunkte inkl. Ziel oder null. */
  path(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    limit = 60000,
    jitter?: (n: number) => number,
    /** Zusatzkosten eines Ueberstiegs in Metern; Infinity = heute nicht */ hop?: (id: number) => number,
  ): NavPoint[] | null {
    const s = this.nearest(ax, ay, az),
      t = this.nearest(bx, by, bz);
    if (s < 0 || t < 0 || this.apart(s, t)) return null;
    this.start(this.work, s, t, GREED, limit, jitter, hop);
    const raw = this.advance(this.work, Infinity);
    return raw ? this.pull(raw) : null;
  }
  /**
   * Dieselbe Suche in Haeppchen: Ein Weg quer ueber die Karte kostet sonst mehrere Millisekunden in einem einzigen Bild.
   * next(n) untersucht hoechstens n Knoten und liefert undefined, solange noch nichts feststeht.
   */
  slow(
    a: { x: number; y: number; z: number },
    b: { x: number; y: number; z: number },
    limit: number,
    jitter?: (n: number) => number,
    hop?: (id: number) => number,
  ): (n: number) => NavPoint[] | null | undefined {
    const s = this.nearest(a.x, a.y, a.z),
      t = this.nearest(b.x, b.y, b.z);
    if (s < 0 || t < 0 || this.apart(s, t)) return () => null;
    const W = (this.spare ??= new Work(this.size));
    this.start(W, s, t, GREED, limit, jitter, hop);
    const run = W.run;
    return (n) => {
      // Inzwischen hat jemand eine neuere Suche begonnen
      if (W.run !== run) return null;
      const r = this.advance(W, n);
      return r ? this.pull(r) : r;
    };
  }
  private spare: Work | null = null;
  private apart(s: number, t: number): boolean {
    const I = (this.isle ??= this.isles());
    return I[s] !== I[t];
  }
  private isles(): Int32Array {
    const n = this.size,
      I = new Int32Array(n),
      // Kanten gelten hier in beide Richtungen: lieber einmal zu viel suchen als einen Weg uebersehen
      up = new Int32Array(n),
      root = (k: number): number => {
        while (up[k] !== k) k = up[k] = up[up[k]];
        return k;
      };
    for (let i = 0; i < n; i++) up[i] = i;
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 8; k++) {
        const m = this.L[i * 8 + k];
        if (m >= 0) up[root(m)] = root(i);
      }
    for (const [m, [k]] of this.hops) up[root(k)] = root(m);
    for (let i = 0; i < n; i++) I[i] = root(i);
    return I;
  }
  distance(ax: number, ay: number, az: number, bx: number, by: number, bz: number): number {
    const s = this.nearest(ax, ay, az),
      t = this.nearest(bx, by, bz);
    if (s < 0 || t < 0) return Infinity;
    this.start(this.work, s, t, 1, 200000);
    const r = this.advance(this.work, Infinity);
    if (!r) return Infinity;
    let d = 0;
    for (let i = 1; i < r.length; i++) d += Math.hypot(this.x[r[i]] - this.x[r[i - 1]], this.z[r[i]] - this.z[r[i - 1]]);
    return d;
  }
  /** greed 1 findet den kuerzesten Weg; etwas darueber halbiert die Arbeit, die Wege werden im Mittel ein Prozent laenger. */
  private start(
    W: Work,
    s: number,
    t: number,
    greed: number,
    limit: number,
    jitter?: (n: number) => number,
    hop?: (id: number) => number,
  ): void {
    W.run++;
    W.heap.length = W.keys.length = W.it = 0;
    W.t = t;
    W.greed = greed;
    W.limit = limit;
    W.jitter = jitter;
    W.hop = hop;
    W.g[s] = W.f[s] = 0;
    W.from[s] = -1;
    W.mark[s] = W.run;
    W.push(s);
  }
  /** Weiterrechnen: Knotenliste, null (kein Weg) oder undefined (Haeppchen aufgebraucht). */
  private advance(W: Work, budget: number): number[] | null | undefined {
    const { L, T, D, X, Y, Z } = this,
      { g, f, from, mark, heap, done, run, t, jitter, hop, greed, limit } = W,
      c = this.cell,
      hx = X[t],
      hz = Z[t],
      hy = Y[t],
      h = (n: number): number => {
        const a = Math.abs(X[n] - hx),
          b = Math.abs(Z[n] - hz);
        return ((a > b ? a + 0.414 * b : b + 0.414 * a) + Math.abs(Y[n] - hy) * 0.5) * greed;
      },
      end = W.it + budget;
    while (heap.length) {
      if (W.it >= end) return undefined;
      const n = W.pop();
      // Schon mit einem besseren Wert abgearbeitet
      if (done[n] === run) continue;
      done[n] = run;
      if (n === t) {
        const r: number[] = [];
        for (let k = t; k >= 0; k = from[k]) r.push(k);
        return r.reverse();
      }
      if (++W.it > limit) return null;
      const H = hop && this.hops.get(n);
      if (H && done[H[0]] !== run) {
        const m = H[0],
          q = g[n] + H[2] + hop(H[1]);
        if (q < 1e6 && (mark[m] !== run || q < g[m] - 1e-4)) {
          mark[m] = run;
          g[m] = q;
          from[m] = n;
          f[m] = q + h(m);
          W.push(m);
        }
      }
      for (let k = 0; k < 8; k++) {
        const m = L[n * 8 + k];
        if (m < 0 || done[m] === run) continue;
        let w = (k < 4 ? c : c * 1.414) * T[m];
        if (D[m] >= 0) w += 0.6;
        // Schon ohne Zuschlag kein Gewinn: den teuren Zuschlag gar nicht erst ausrechnen
        if (mark[m] === run && g[n] + w >= g[m] - 1e-4) continue;
        if (jitter) w *= jitter(m);
        const q = g[n] + w;
        if (mark[m] !== run || q < g[m] - 1e-4) {
          mark[m] = run;
          g[m] = q;
          from[m] = n;
          f[m] = q + h(m);
          W.push(m);
        }
      }
    }
    return null;
  }
  /** Gerade Begehbarkeit entlang des Netzes (kein Schneiden von Ecken oder Stufenkanten). */
  walkable(a: number, b: number): boolean {
    const dx = this.x[b] - this.x[a],
      dz = this.z[b] - this.z[a],
      l = Math.hypot(dx, dz),
      n = Math.ceil(l / (this.cell * 0.5));
    let y = this.y[a];
    for (let i = 1; i <= n; i++) {
      const c = this.cells.get(K(Math.round((this.x[a] + (dx * i) / n) / this.cell), Math.round((this.z[a] + (dz * i) / n) / this.cell)));
      if (!c) return false;
      let ok = false;
      for (const m of c)
        if (Math.abs(this.y[m] - y) < 0.4) {
          y = this.y[m];
          ok = this.door[m] < 0 && this.tight[m] < 1.2;
          break;
        }
      if (!ok) return false;
    }
    return Math.abs(y - this.y[b]) < 0.4;
  }
  private pull(r: number[]): NavPoint[] {
    const out: NavPoint[] = [],
      P = (n: number): NavPoint => ({ x: this.x[n], y: this.y[n], z: this.z[n], door: this.door[n] });
    let i = 0;
    out.push(P(r[0]));
    while (i < r.length - 1) {
      let j = i + 1;
      for (let k = Math.min(r.length - 1, i + 60); k > i + 1; k -= Math.max(1, (k - i) >> 3))
        if (this.walkable(r[i], r[k])) {
          j = k;
          break;
        }
      const o = P(r[j]),
        H = j === i + 1 ? this.hops.get(r[i]) : undefined;
      // Nachbarn auf dem Gitter liegen dichter beieinander als die beiden Seiten einer Mauer
      if (H && H[0] === r[j] && H[2] > this.cell * 1.5) o.vault = H[1];
      out.push(o);
      i = j;
    }
    return out;
  }
}
