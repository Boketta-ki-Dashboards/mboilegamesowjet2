import { BASE } from '../render/assets';
import type { Settings } from '../engine/settings';
type Bus = 'sfx' | 'music' | 'ambient' | 'voice' | 'enemy';
interface LoopH {
  g: GainNode;
  src: AudioBufferSourceNode;
  pan?: PannerNode;
  target: number;
  /** Nur bei Quellen mit Ort */ at?: { p: PannerNode; f: BiquadFilterNode };
}
export interface PlayOpt {
  bus?: Bus;
  gain?: number;
  rate?: number;
  at?: { x: number; y: number; z: number };
  ref?: number;
  max?: number;
  roll?: number;
  muffle?: number;
  echo?: number;
  id?: string;
  limit?: number;
  dry?: boolean;
  /** Bewegte Quelle: quadratischer Bogen von `at` ueber `via` nach `to` in `dur` Sekunden, mit Dopplereffekt. */
  move?: { via: P2; to: P2; dur: number; ear: P2 };
}
/** Verdeckung 0 bis 1: Mauern nehmen erst die Hoehen, dann die Lautstaerke */
const veil = (m: number): number => 18000 * Math.pow(0.0275, Math.min(1, m)),
  wall = (m: number): number => 1 - 0.45 * Math.min(1, m);
interface P2 {
  x: number;
  z: number;
}
/** WebAudio-Mixer. Der Kontext startet erst nach einer Nutzergeste; jede Stimme wird nach Ende freigegeben. */
export class AudioEngine {
  ctx: AudioContext | null = null;
  private bus!: Record<Bus, GainNode>;
  private master!: GainNode;
  private comp!: DynamicsCompressorNode;
  private tone!: BiquadFilterNode;
  private rev!: ConvolverNode;
  private revG!: GainNode;
  private sprites: AudioBuffer[] = [];
  private index: Record<string, [number, number, number]> = {};
  /** Umgebung und Musik; `hush` senkt beide fuer kurze Stille ab. */ private bed!: GainNode;
  private duck!: GainNode;
  private room!: ConvolverNode;
  private roomG!: GainNode;
  private meta: { loops: Record<string, { loop: [number, number] }>; voice: Record<string, { text: string; dur: number }> } = {
    loops: {},
    voice: {},
  };
  private buf = new Map<string, Promise<AudioBuffer | null>>();
  private loops = new Map<string, LoopH>();
  private voices = new Map<string, number>();
  active = 0;
  echo = 0.2;
  private muted = false;
  ready = false;
  private loading: Promise<void> | null = null;
  constructor(public s: Settings) {}
  /** Nach Klick/Taste/Pad aufrufen. */
  async unlock(): Promise<void> {
    if (!this.ctx) {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return;
      this.ctx = new C({ latencyHint: 'interactive' });
      this.graph();
    }
    if (this.ctx.state === 'suspended' && !this.muted)
      try {
        await this.ctx.resume();
      } catch {
        /* erneut bei naechster Geste */
      }
    if (!this.loading) this.loading = this.load();
    return this.loading;
  }
  private graph(): void {
    const c = this.ctx!;
    this.comp = c.createDynamicsCompressor();
    this.comp.attack.value = 0.002;
    this.comp.release.value = 0.18;
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -3;
    lim.ratio.value = 20;
    lim.attack.value = 0.001;
    lim.release.value = 0.06;
    this.master = c.createGain();
    this.tone = c.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.frequency.value = 20000;
    this.master.connect(this.tone);
    this.tone.connect(this.comp);
    this.comp.connect(lim);
    lim.connect(c.destination);
    const mk = (): GainNode => {
      const g = c.createGain();
      g.connect(this.master);
      return g;
    };
    this.bus = { sfx: mk(), music: mk(), ambient: mk(), voice: mk(), enemy: mk() };
    this.bed = mk();
    // Wind und Musik treten einen Schritt zurueck, solange jemand spricht
    this.duck = c.createGain();
    this.bed.disconnect();
    this.bed.connect(this.duck);
    this.duck.connect(this.master);
    for (const b of ['music', 'ambient'] as const) {
      this.bus[b].disconnect();
      this.bus[b].connect(this.bed);
    }
    const n = Math.floor(c.sampleRate * 2.2),
      ir = c.createBuffer(2, n, c.sampleRate);
    for (let k = 0; k < 2; k++) {
      const d = ir.getChannelData(k);
      let lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / c.sampleRate,
          e = Math.exp(-t * 3.1);
        lp += ((Math.random() * 2 - 1) * e - lp) * (0.42 - 0.3 * Math.min(1, t));
        d[i] = lp * (i < 400 ? i / 400 : 1);
      }
      for (const [q, a] of [
        [0.071, 0.5],
        [0.113, 0.36],
        [0.187, 0.24],
      ])
        d[Math.floor((q + k * 0.007) * c.sampleRate)] += a;
    }
    this.rev = c.createConvolver();
    this.rev.buffer = ir;
    this.revG = c.createGain();
    this.revG.gain.value = 0.9;
    this.rev.connect(this.revG);
    this.revG.connect(this.bus.sfx);
    // Treppenhaus und Flur: kurzer, heller Hall statt der weiten Strasse
    const m = Math.floor(c.sampleRate * 0.7),
      rm = c.createBuffer(2, m, c.sampleRate);
    for (let k = 0; k < 2; k++) {
      const d = rm.getChannelData(k);
      let lp = 0;
      for (let i = 0; i < m; i++) {
        const t = i / c.sampleRate;
        lp += ((Math.random() * 2 - 1) * Math.exp(-t * 9) - lp) * 0.62;
        d[i] = lp * 1.5 * (i < 120 ? i / 120 : 1);
      }
      for (const [q, a] of [
        [0.013, 0.6],
        [0.023, 0.5],
        [0.041, 0.36],
      ])
        d[Math.floor((q + k * 0.003) * c.sampleRate)] += a;
    }
    this.room = c.createConvolver();
    this.room.buffer = rm;
    this.roomG = c.createGain();
    this.roomG.gain.value = 0;
    this.room.connect(this.roomG);
    this.roomG.connect(this.bus.sfx);
    this.apply();
  }
  private async load(): Promise<void> {
    const j = async <T>(u: string): Promise<T> => (await fetch(BASE + 'audio/' + u)).json() as Promise<T>;
    try {
      const dec = async (u: string): Promise<AudioBuffer> =>
          this.ctx!.decodeAudioData(await (await fetch(BASE + 'audio/' + u)).arrayBuffer()),
        [a, b, d, d4, vo, m, s0, s1, s2, s3] = await Promise.all([
          j<Record<string, [number, number]>>('sfx.json'),
          j<Record<string, [number, number]>>('sfx2.json'),
          j<Record<string, [number, number]>>('sfx3.json'),
          j<Record<string, [number, number]>>('sfx4.json'),
          j<{ clips: Record<string, { dur: number }> }>('voice.json').catch(() => ({ clips: {} })),
          j<typeof this.meta>('audio.json'),
          dec('sfx.flac'),
          dec('sfx2.flac'),
          dec('sfx3.flac'),
          dec('sfx4.flac'),
        ]);
      this.meta = m;
      this.sprites = [s0, s1, s2, s3];
      this.lines = vo.clips;
      [a, b, d, d4].forEach((q, i) => {
        for (const [k, v] of Object.entries(q)) this.index[k] = [v[0], v[1], i];
      });
      this.ready = true;
      // Schluessel, Schloesser und Schubladen gibt es seit 0.16 in jeder Stadt
      this.extra ??= this.pack(4, 'sfx5');
      void Promise.all([this.pack(7, 'sfx8'), this.pack(8, 'sfx9'), this.pack(5, 'sfx6'), this.pack(6, 'sfx7'), this.extra]).then(() =>
        this.prefetch(Object.keys(this.lines).map((l) => 'voice/' + l)),
      );
      if (this.wantExtra) void this.loadExtra();
    } catch (e) {
      console.warn('Audio nicht verfuegbar', e);
    }
  }
  private wantExtra = false;
  private extra: Promise<void> | null = null;
  /** Klaenge der Zusatzkampagne; die zehn Kapitel laden sie nie. */
  loadExtra(): Promise<void> {
    this.wantExtra = true;
    if (!this.ctx || !this.ready) return Promise.resolve();
    return (this.extra ??= this.pack(4, 'sfx5'));
  }
  /** Ein Klangpaket nachladen; fehlt es, bleibt das Spiel sonst unveraendert hoerbar. */
  private async pack(i: number, name: string): Promise<void> {
    try {
      const [q, s] = await Promise.all([
        fetch(`${BASE}audio/${name}.json`).then((r) => r.json() as Promise<Record<string, [number, number]>>),
        fetch(`${BASE}audio/${name}.flac`)
          .then((r) => r.arrayBuffer())
          .then((r) => this.ctx!.decodeAudioData(r)),
      ]);
      this.sprites[i] = s;
      for (const [k, v] of Object.entries(q)) this.index[k] = [v[0], v[1], i];
    } catch (e) {
      console.warn(`Klangpaket ${name} nicht verfuegbar`, e);
    }
  }
  apply(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime,
      s = this.s,
      h = s.softHorror ? 0.7 : 1;
    this.master.gain.setTargetAtTime(s.master, t, 0.05);
    this.bus.sfx.gain.setTargetAtTime(s.sfx, t, 0.05);
    this.bus.music.gain.setTargetAtTime(s.music * 0.7 * h, t, 0.05);
    this.bus.ambient.gain.setTargetAtTime(s.ambient * 0.6, t, 0.05);
    this.bus.voice.gain.setTargetAtTime(s.voice * 0.85, t, 0.05);
    this.bus.enemy.gain.setTargetAtTime(s.enemy * s.sfx * (s.softHorror ? 0.8 : 1), t, 0.05);
    this.comp.threshold.value = s.dynamic ? -14 : -34;
    this.comp.ratio.value = s.dynamic ? 3 : 9;
  }
  /** Vorhandene Sprachaufnahmen laut voice.json; fehlt eine, bleibt es beim Untertitel. */
  private lines: Record<string, { dur: number }> = {};
  hasLine(id: string): boolean {
    return id in this.lines;
  }
  /** Laenge der Aufnahme; 0, wenn es keine gibt oder gerade kein Ton laeuft */
  lineDur(id: string): number {
    return this.ctx?.state === 'running' ? (this.lines[id]?.dur ?? 0) : 0;
  }
  private talker: {
    id: string;
    src: AudioBufferSourceNode;
    g: GainNode;
    p: PannerNode | null;
    f: BiquadFilterNode | null;
    a: AnalyserNode;
    gain: number;
  } | null = null;
  private talkN = 0;
  private wave = new Float32Array(1024);
  /** Gesprochene Zeile am Ort der Person. Liefert false, wenn keine Aufnahme vorliegt. */
  speech(id: string, o: PlayOpt): boolean {
    if (!this.hasLine(id)) return false;
    this.talkCut();
    const n = ++this.talkN;
    void this.file('voice/' + id).then((b) => {
      const c = this.ctx;
      // Waehrend des Ladens hat schon jemand anderes angefangen
      if (!b || !c || c.state !== 'running' || n !== this.talkN) return;
      const src = c.createBufferSource(),
        a = c.createAnalyser(),
        gain = o.gain ?? 1;
      src.buffer = b;
      a.fftSize = 1024;
      src.connect(a);
      const q = this.out(
        src,
        { bus: 'voice', ...o, gain: gain * wall(o.muffle ?? 0), muffle: Math.max(0.001, o.muffle ?? 0) },
        b.duration,
        'voice/' + id,
      );
      q.f?.frequency.setValueAtTime(veil(o.muffle ?? 0), c.currentTime);
      const T = (this.talker = { id, src, ...q, a, gain }),
        end = src.onended;
      src.onended = (e) => {
        end?.call(src, e);
        a.disconnect();
        if (this.talker === T) this.talker = null;
        if (this.talkN === n) this.duckTo(1);
      };
      src.start();
      if (o.at) this.duckTo(0.72);
    });
    return true;
  }
  private duckTo(v: number): void {
    if (this.ctx) this.duck.gain.setTargetAtTime(v, this.ctx.currentTime, v < 1 ? 0.12 : 0.6);
  }
  /** Der Sprecher bewegt sich, eine Wand schiebt sich dazwischen: Die Stimme folgt. */
  talkAt(at: { x: number; y: number; z: number }, muffle: number): void {
    const T = this.talker,
      t = this.ctx?.currentTime ?? 0;
    if (!T?.p?.positionX) return;
    T.p.positionX.setTargetAtTime(at.x, t, 0.05);
    T.p.positionY.setTargetAtTime(at.y, t, 0.05);
    T.p.positionZ.setTargetAtTime(at.z, t, 0.05);
    T.f?.frequency.setTargetAtTime(veil(muffle), t, 0.12);
    T.g.gain.setTargetAtTime(T.gain * wall(muffle), t, 0.12);
  }
  /** Laufende Zeile in einer Zehntelsekunde ausblenden */
  talkCut(): void {
    const T = this.talker;
    this.talker = null;
    this.talkN++;
    this.duckTo(1);
    if (!T || !this.ctx) return;
    const t = this.ctx.currentTime;
    T.g.gain.cancelScheduledValues(t);
    T.g.gain.setTargetAtTime(0, t, 0.025);
    T.src.stop(t + 0.12);
  }
  /** Augenblickliche Lautstaerke der sprechenden Person, 0 bis 1: treibt die Mundbewegung */
  talkLevel(): number {
    const T = this.talker;
    if (!T) return 0;
    T.a.getFloatTimeDomainData(this.wave);
    let s = 0;
    for (const v of this.wave) s += v * v;
    return Math.min(1, Math.sqrt(s / this.wave.length) * 6);
  }
  /** Zeilen im Hintergrund holen, damit Stimme und Untertitel zusammen beginnen; entpackt wird erst bei Bedarf. */
  private raw = new Map<string, Promise<ArrayBuffer>>();
  private async prefetch(ids: string[]): Promise<void> {
    const L = ids.filter((i) => !this.raw.has(i) && !this.buf.has(i));
    await Promise.all(
      [0, 1, 2].map(async () => {
        for (let i = L.shift(); i; i = L.shift()) {
          const p = this.get(i);
          this.raw.set(i, p);
          await p.catch(() => this.raw.delete(i!));
        }
      }),
    );
  }
  private get(id: string): Promise<ArrayBuffer> {
    return fetch(`${BASE}audio/${id}.mp3`).then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.arrayBuffer();
    });
  }
  has(id: string): boolean {
    return id in this.index;
  }
  voiceText(id: string): { text: string; dur: number } | undefined {
    return this.meta.voice[id];
  }
  private pan(o: PlayOpt): PannerNode {
    const c = this.ctx!,
      p = c.createPanner(),
      a = o.at!;
    p.panningModel = 'HRTF';
    p.distanceModel = 'inverse';
    p.refDistance = o.ref ?? 2.2;
    p.maxDistance = o.max ?? 80;
    p.rolloffFactor = o.roll ?? 1.25;
    p.positionX.value = a.x;
    p.positionY.value = a.y;
    p.positionZ.value = a.z;
    return p;
  }
  private out(
    src: AudioBufferSourceNode,
    o: PlayOpt,
    dur: number,
    key: string,
  ): { g: GainNode; p: PannerNode | null; f: BiquadFilterNode | null } {
    const c = this.ctx!,
      g = c.createGain(),
      nodes: AudioNode[] = [src, g];
    g.gain.value = o.gain ?? 1;
    let n: AudioNode = src,
      lp: BiquadFilterNode | null = null,
      pn: PannerNode | null = null;
    if (o.muffle && o.muffle > 0) {
      const f = (lp = c.createBiquadFilter());
      f.type = 'lowpass';
      f.frequency.value = 9000 * Math.pow(0.055, Math.min(1, o.muffle));
      n.connect(f);
      n = f;
      nodes.push(f);
    }
    n.connect(g);
    let e: AudioNode = g;
    if (o.at) {
      const p = (pn = this.pan(o));
      g.connect(p);
      e = p;
      nodes.push(p);
      if (o.move) this.drive(src, p, o, dur);
    }
    e.connect(this.bus[o.bus ?? 'sfx']);
    // Der Hall laeuft ueber den Effektkanal; der Regler fuer Sprache oder Gegner gilt auch fuer ihn
    const w = (o.echo ?? 1) * this.echo * (o.bus === 'voice' ? this.s.voice : o.bus === 'enemy' ? this.s.enemy : 1);
    if (!o.dry && w > 0.01) {
      const q = c.createGain();
      q.gain.value = w;
      e.connect(q);
      q.connect(this.rev);
      q.connect(this.room);
      nodes.push(q);
    }
    this.active++;
    this.voices.set(key, (this.voices.get(key) ?? 0) + 1);
    src.onended = () => {
      nodes.forEach((x) => x.disconnect());
      this.active--;
      this.voices.set(key, Math.max(0, (this.voices.get(key) ?? 1) - 1));
    };
    return { g, p: pn, f: lp };
  }
  private drive(src: AudioBufferSourceNode, p: PannerNode, o: PlayOpt, dur: number): void {
    const m = o.move!,
      a = o.at!,
      n = 40,
      T = Math.min(m.dur, dur),
      X = new Float32Array(n),
      Z = new Float32Array(n),
      V = new Float32Array(n),
      t0 = this.ctx!.currentTime + 0.01;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1),
        w = 1 - u;
      X[i] = w * w * a.x + 2 * w * u * m.via.x + u * u * m.to.x;
      Z[i] = w * w * a.z + 2 * w * u * m.via.z + u * u * m.to.z;
    }
    const D = (i: number): number => Math.hypot(X[i] - m.ear.x, Z[i] - m.ear.z);
    for (let i = 0; i < n; i++) {
      const v = ((D(Math.min(n - 1, i + 1)) - D(Math.max(0, i - 1))) / (T / (n - 1))) * 0.5;
      V[i] = (o.rate ?? 1) * Math.min(1.12, Math.max(0.89, 343 / (343 + v * 1.6)));
    }
    try {
      p.positionX.setValueCurveAtTime(X, t0, T);
      p.positionZ.setValueCurveAtTime(Z, t0, T);
      src.playbackRate.setValueCurveAtTime(V, t0, T);
    } catch {
      /* aelterer Browser: die Quelle bleibt stehen */
    }
  }
  play(id: string, o: PlayOpt = {}): void {
    const c = this.ctx,
      q = this.index[id];
    if (!c || !q || c.state !== 'running') return;
    const key = o.id ?? id;
    if ((this.voices.get(key) ?? 0) >= (o.limit ?? 4) || this.active > 48) return;
    const s = c.createBufferSource();
    s.buffer = this.sprites[q[2]];
    s.playbackRate.value = o.rate ?? 1;
    this.out(s, o, q[1], key);
    s.start(0, q[0], q[1]);
  }
  private file(id: string): Promise<AudioBuffer | null> {
    let p = this.buf.get(id);
    if (!p) {
      const raw = this.raw.get(id) ?? this.get(id);
      this.raw.delete(id);
      p = raw.then((b) => this.ctx!.decodeAudioData(b)).catch(() => null);
      this.buf.set(id, p);
    }
    return p;
  }
  preload(ids: string[]): Promise<unknown> {
    return this.ctx ? Promise.all(ids.map((i) => this.file(i))) : Promise.resolve();
  }
  /** Laengere Einzelclips (Stimmen, Sirenen, Grammofon). */
  async clip(id: string, o: PlayOpt = {}): Promise<number> {
    if (!this.ctx) return 0;
    const b = await this.file(id);
    const c = this.ctx;
    if (!b || c.state !== 'running' || (this.voices.get(id) ?? 0) >= (o.limit ?? 1)) return 0;
    const s = c.createBufferSource();
    s.buffer = b;
    s.playbackRate.value = o.rate ?? 1;
    this.out(s, { bus: 'voice', ...o }, b.duration, id);
    s.start();
    return b.duration;
  }
  /** Endlosschleife anfordern; target 0 blendet aus und gibt die Quelle frei. */
  loop(
    id: string,
    target: number,
    bus: Bus = 'ambient',
    tc = 1.2,
    o?: { x: number; y: number; z: number; rate: number; muffle: number; ref?: number },
  ): void {
    if (!this.ctx) return;
    const h = this.loops.get(id);
    if (h) {
      if (h.at && o) {
        // Bewegte Quelle: Ort, Tonhoehe und Verdeckung laufen mit
        const t = this.ctx.currentTime,
          p = h.at.p;
        if (p.positionX) {
          p.positionX.setTargetAtTime(o.x, t, 0.05);
          p.positionY.setTargetAtTime(o.y, t, 0.05);
          p.positionZ.setTargetAtTime(o.z, t, 0.05);
        }
        h.at.f.frequency.setTargetAtTime(9000 * Math.pow(0.055, Math.min(1, o.muffle)), t, 0.2);
        h.src.playbackRate.setTargetAtTime(o.rate, t, 0.25);
      }
      if (Math.abs(h.target - target) < 0.004) return;
      h.target = target;
      h.g.gain.setTargetAtTime(target, this.ctx.currentTime, tc);
      return;
    }
    if (target <= 0.001) return;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    const ph: LoopH = { g, src: this.ctx.createBufferSource(), target };
    if (o) {
      const p = this.pan({ at: o, ref: o.ref ?? 5, roll: 1.1, max: 90 }),
        f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 9000 * Math.pow(0.055, Math.min(1, o.muffle));
      g.connect(f);
      f.connect(p);
      p.connect(this.bus[bus]);
      ph.src.playbackRate.value = o.rate;
      ph.at = { p, f };
    } else g.connect(this.bus[bus]);
    this.loops.set(id, ph);
    void this.file(id).then((b) => {
      if (!b || this.loops.get(id) !== ph) return;
      const m = this.meta.loops[id]?.loop ?? [0, b.duration];
      ph.src.buffer = b;
      ph.src.loop = true;
      ph.src.loopStart = m[0];
      ph.src.loopEnd = m[1];
      ph.src.connect(g);
      ph.src.start(0, m[0]);
      g.gain.setTargetAtTime(ph.target, this.ctx!.currentTime, tc);
    });
  }
  stopLoops(except: string[] = [], tc = 0.5): void {
    if (!this.ctx) return;
    for (const [id, h] of this.loops)
      if (!except.includes(id)) {
        h.g.gain.setTargetAtTime(0, this.ctx.currentTime, tc);
        this.loops.delete(id);
        setTimeout(() => {
          try {
            h.src.stop();
          } catch {
            /* nie gestartet */
          }
          h.src.disconnect();
          h.g.disconnect();
          h.at?.f.disconnect();
          h.at?.p.disconnect();
        }, tc * 5000);
      }
  }
  get loopCount(): number {
    return this.loops.size;
  }
  listener(x: number, y: number, z: number, fx: number, fy: number, fz: number): void {
    if (!this.ctx) return;
    const l = this.ctx.listener,
      t = this.ctx.currentTime;
    if (l.positionX) {
      l.positionX.setTargetAtTime(x, t, 0.015);
      l.positionY.setTargetAtTime(y, t, 0.015);
      l.positionZ.setTargetAtTime(z, t, 0.015);
      l.forwardX.setTargetAtTime(fx, t, 0.015);
      l.forwardY.setTargetAtTime(fy, t, 0.015);
      l.forwardZ.setTargetAtTime(fz, t, 0.015);
      l.upY.value = 1;
      l.upX.value = 0;
      l.upZ.value = 0;
    } else {
      l.setPosition(x, y, z);
      l.setOrientation(fx, fy, fz, 0, 1, 0);
    }
  }
  /** 0 = offen, 1 = dumpf (Schrank/Capture). */
  muffle(k: number): void {
    if (this.ctx) this.tone.frequency.setTargetAtTime(20000 * Math.pow(0.035, k), this.ctx.currentTime, 0.12);
  }
  /** Kurze Stille: Wind und Musik treten zurueck, damit der naechste Laut allein steht. */
  hush(depth: number, hold: number, back = 1.6): void {
    if (!this.ctx) return;
    const g = this.bed.gain,
      t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(depth, t, 0.12);
    g.setTargetAtTime(1, t + hold, back);
  }
  /** 0 = Strasse, 1 = Treppenhaus. */
  indoor(k: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.revG.gain.setTargetAtTime(0.9 * (1 - k * 0.8), t, 0.2);
    this.roomG.gain.setTargetAtTime(k, t, 0.2);
  }
  /** Pause/Fokusverlust: Kontext anhalten, nichts stapelt sich. */
  suspend(v: boolean): void {
    this.muted = v;
    if (!this.ctx) return;
    if (v) void this.ctx.suspend();
    else void this.ctx.resume();
  }
  drop(ids: string[]): void {
    for (const i of ids) this.buf.delete(i);
  }
}
