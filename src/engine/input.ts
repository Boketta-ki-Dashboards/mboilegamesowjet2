import type { InputFrame } from '../gameplay/session';
import type { BagCmd } from '../ui/satchel';
import type { Action, Settings } from './settings';
export type Device = 'kb' | 'pad' | 'touch';
export type Nav = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'pause';
const PAD: Partial<Record<Action, number[]>> = {
  interact: [0],
  light: [2],
  inventory: [3],
  map: [8, 12],
  pause: [9],
  sprint: [10, 5],
  crouch: [1],
  stun: [7],
  quick1: [14],
  quick2: [15],
  quick3: [13],
  route: [11],
  shove: [4],
  ally: [6],
};
export function deadzone(x: number, y: number, dz: number): [number, number] {
  const l = Math.hypot(x, y);
  if (l <= dz) return [0, 0];
  const k = Math.min(1, (l - dz) / (1 - dz)) / l;
  return [x * k, y * k];
}
/** Vier Antworten auf dem Steuerkreuz: links, oben, rechts, unten */
const PAD_CHOICE = [14, 12, 15, 13];
/** Aktionen statt Tasten: Tastatur, Maus, Gamepad und Touch muenden in dieselbe InputFrame-Struktur. */
export class Input {
  device: Device = 'kb';
  padName: string | null = null;
  onNav: (n: Nav) => void = () => {};
  onAction: (a: Action) => void = () => {};
  onDevice: (d: Device) => void = () => {};
  onLock: (v: boolean) => void = () => {};
  onBlur: () => void = () => {};
  capture: ((code: string) => void) | null = null;
  /** Offene Umhaengetasche: nimmt Zeiger, Pfeile und Steuerkreuz; Laufen bleibt moeglich, die Kamera ruht */ bag:
    ((c: BagCmd) => void) | null = null;
  game = false;
  /** Blickbewegung, die noch kein Simulationsschritt verarbeitet hat. */
  get pendingLook(): readonly [number, number] {
    return [this.lx, this.ly];
  }
  private down = new Set<string>();
  private edge = new Set<Action>();
  private lx = 0;
  private ly = 0;
  private padPrev: boolean[] = [];
  private navT = 0;
  private navDir = '';
  private el: HTMLElement;
  /** Laeuft gerade eine Ansprache? Dann gelten die Zahlentasten bzw. das Steuerkreuz als Antworten. */ talking = false;
  /** Zahl der offenen Antworten: zwei liegen links und rechts, vier auf allen Richtungen des Steuerkreuzes */ choices = 2;
  /** Festgehalten: Die Bestaetigungstaste des Controllers zaehlt dann ebenfalls */ gripped = false;
  private ans: 0 | 1 | 2 | 3 | 4 = 0;
  /** Antwort ueber die Schaltflaechen (Touch oder freier Mauszeiger). */
  answer(i: 1 | 2 | 3 | 4): void {
    this.ans = i;
  }
  readonly touch = { mx: 0, mz: 0, sprint: false, crouch: false, use: false, shove: false };
  private off: (() => void)[] = [];
  constructor(
    el: HTMLElement,
    public s: Settings,
  ) {
    this.el = el;
    const on = <K extends keyof WindowEventMap>(k: K, f: (e: WindowEventMap[K]) => void, o?: AddEventListenerOptions): void => {
      window.addEventListener(k, f, o);
      this.off.push(() => window.removeEventListener(k, f, o));
    };
    on('keydown', (e) => {
      if (this.capture) {
        e.preventDefault();
        const c = this.capture;
        this.capture = null;
        c(e.code);
        return;
      }
      if (!this.game) {
        const n = ({ ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Escape: 'back' } as Record<string, Nav>)[
          e.code
        ];
        if (n && !(e.target instanceof HTMLInputElement && e.target.type === 'range' && (n === 'left' || n === 'right'))) {
          e.preventDefault();
          this.onNav(n);
        }
        this.dev('kb');
        return;
      }
      if (e.ctrlKey && e.code !== 'ControlLeft') return;
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) || e.code === this.s.keys.map)
        e.preventDefault();
      this.dev('kb');
      if (this.bag && this.bagKey(e)) return;
      if (e.repeat || this.down.has(e.code)) return;
      this.down.add(e.code);
      this.press(e.code);
    });
    on('keyup', (e) => this.down.delete(e.code));
    on('mousedown', (e) => {
      if (this.capture) {
        e.preventDefault();
        const c = this.capture;
        this.capture = null;
        c('Mouse' + e.button);
        return;
      }
      if (!this.game || this.bag) return;
      if (!this.locked && e.target === this.el) this.lock();
      const c = 'Mouse' + e.button;
      if (this.down.has(c)) return;
      this.down.add(c);
      this.press(c);
    });
    on('mouseup', (e) => this.down.delete('Mouse' + e.button));
    on('mousemove', (e) => {
      if (!this.game || this.bag || !(this.locked || this.free)) return;
      if (this.free) this.mx = e.clientX / Math.max(1, innerWidth);
      const m = 220;
      const dx = Math.max(-m, Math.min(m, e.movementX || 0)),
        dy = Math.max(-m, Math.min(m, e.movementY || 0));
      this.lx += dx * 0.0021 * this.s.sens;
      this.ly += dy * 0.0021 * this.s.sens * (this.s.invertY ? -1 : 1);
      if (dx || dy) this.dev('kb');
    });
    on('contextmenu', (e) => {
      if (this.game) e.preventDefault();
    });
    on('blur', () => {
      this.release();
      this.onBlur();
    });
    const vis = (): void => {
      if (document.hidden) {
        this.release();
        this.onBlur();
      }
    };
    document.addEventListener('visibilitychange', vis);
    this.off.push(() => document.removeEventListener('visibilitychange', vis));
    const pl = (): void => {
      if (this.locked) this.free = false;
      else this.unlockedAt = performance.now();
      // Vom Spiel selbst freigegeben: Die Meldung kommt verspaetet und darf ein schon fortgesetztes Spiel nicht wieder anhalten
      const own = this.freeing;
      this.freeing = false;
      if (this.locked || !own) this.onLock(this.locked);
      if (!this.locked) this.release();
    };
    document.addEventListener('pointerlockchange', pl);
    const err = (): void => this.noLock();
    document.addEventListener('pointerlockerror', err);
    this.off.push(() => document.removeEventListener('pointerlockerror', err));
    this.off.push(() => document.removeEventListener('pointerlockchange', pl));
    on('gamepadconnected', (e) => {
      this.padName = e.gamepad.id;
      this.onDevice(this.device);
    });
    on('gamepaddisconnected', () => {
      this.padName = null;
      this.padPrev = [];
      if (this.device === 'pad') this.dev('kb');
      this.onDevice(this.device);
      this.onBlur();
    });
  }
  private dev(d: Device): void {
    if (this.device !== d) {
      this.device = d;
      this.onDevice(d);
    }
  }
  private press(code: string): void {
    if (this.talking && /^(Digit|Numpad)[1-4]$/.test(code)) {
      const k = Number(code.slice(-1));
      if (k <= this.choices) this.ans = k as 1 | 2 | 3 | 4;
      return;
    }
    for (const a of Object.keys(this.s.keys) as Action[]) if (this.s.keys[a] === code) this.fire(a);
    if (code === 'ControlLeft' && this.s.keys.crouch !== code) this.edge.add('crouch');
  }
  fire(a: Action): void {
    if (a === 'route') this.onRoute();
    else if (a === 'map' || a === 'inventory' || a === 'pause') this.onAction(a);
    else if (this.talking && a.startsWith('quick')) return;
    else this.edge.add(a);
  }
  /** Tasten bei offener Tasche; true = verbraucht */
  private bagKey(e: KeyboardEvent): boolean {
    const K = this.s.keys,
      c = e.code,
      say = (q: BagCmd): true => {
        e.preventDefault();
        if (!e.repeat || q === 'left' || q === 'right') this.bag?.(q);
        return true;
      };
    // Ein Gespraech hat Vorrang auf den Zahlentasten
    if (this.talking && /^(Digit|Numpad)[1-4]$/.test(c)) return false;
    if (c === 'Escape' || c === 'Tab' || c === K.inventory || c === K.interact) return say('close');
    if (c === 'ArrowLeft') return say('left');
    if (c === 'ArrowRight') return say('right');
    if (c === 'ArrowUp') return say('up');
    if (c === 'ArrowDown') return say('down');
    if (c === 'Enter' || c === 'NumpadEnter') return say('use');
    if (c === 'Backspace' || c === 'Delete') return say('drop');
    if (c === 'Space') return say('move');
    for (const i of [1, 2, 3] as const) if (c === K[`quick${i}`]) return say(`q${i}`);
    return false;
  }
  /** Tasche auf: Zeiger frei, Kamera still, nichts bleibt haengen */
  openBag(f: (c: BagCmd) => void): void {
    this.bag = f;
    this.unlock();
    this.release();
  }
  /** Tasche zu: Zeiger wieder sperren. Was zum Schliessen gedrueckt wurde, loest im Spiel nichts aus. */
  closeBag(): void {
    if (!this.bag) return;
    this.bag = null;
    this.release();
    this.padPrev = this.padPrev.map(() => true);
    if (!this.game || this.device !== 'kb') return;
    // Lehnt der Browser ab (Esc zaehlt nicht als Geste), wird gleich noch einmal gefragt, statt in den freien Zeiger zu fallen
    this.unlockedAt = performance.now();
    this.lock();
  }
  private held(a: Action): boolean {
    return this.down.has(this.s.keys[a]);
  }
  get locked(): boolean {
    return document.pointerLockElement === this.el;
  }
  lock(): void {
    if (this.device === 'touch' || !this.el.requestPointerLock) return;
    try {
      const p = this.el.requestPointerLock() as unknown as Promise<void> | undefined;
      p?.catch?.(() => this.noLock());
    } catch {
      this.noLock();
    }
  }
  /** Der Browser verweigert die Maussperre (eingebettete Seite, Richtlinie): dann lenkt der freie Zeiger den Blick. */
  free = false;
  onFree: () => void = () => {};
  /** Kompass: den anderen Fluchtweg anzeigen */ onRoute: () => void = () => {};
  private mx = 0.5;
  private unlockedAt = -1e9;
  private freeing = false;
  private noLock(): void {
    if (this.locked || this.free) return;
    // Direkt nach Esc lehnt Chrome jede neue Sperre gut eine Sekunde lang ab. Das ist kein Verbot: spaeter noch einmal fragen
    if (performance.now() - this.unlockedAt < 2000) {
      this.unlockedAt = -1e9;
      setTimeout(() => {
        if (this.game && !this.locked && !document.hidden) this.lock();
      }, 1500);
      return;
    }
    this.free = true;
    this.onFree();
  }
  unlock(): void {
    if (!document.pointerLockElement) return;
    this.freeing = true;
    document.exitPointerLock();
  }
  release(): void {
    this.down.clear();
    this.edge.clear();
    this.ans = 0;
    this.lx = this.ly = 0;
    this.touch.mx = this.touch.mz = 0;
    this.touch.sprint = this.touch.use = this.touch.shove = false;
  }
  look(dx: number, dy: number): void {
    this.lx += dx;
    this.ly += dy * (this.s.invertY ? -1 : 1);
    this.dev('touch');
  }
  tap(a: Action): void {
    this.dev('touch');
    this.fire(a);
  }
  private pad(): Gamepad | null {
    const l = navigator.getGamepads?.() ?? [];
    for (const g of l) if (g && g.connected && g.mapping === 'standard') return g;
    for (const g of l) if (g && g.connected) return g;
    return null;
  }
  /** Einmal pro Bild. Liefert Pad-Achsen und erzeugt Tastenflanken bzw. Menuenavigation. */
  poll(dt: number): { mx: number; mz: number; sprint: boolean; crouch: boolean; use: boolean; shove?: boolean } {
    const g = this.pad(),
      o = { mx: 0, mz: 0, sprint: false, crouch: false, use: false, shove: false };
    if (!g) {
      if (this.padPrev.length) this.padPrev = [];
      return o;
    }
    if (!this.padName) this.padName = g.id;
    const b = g.buttons.map((q) => q.pressed || q.value > 0.55),
      [mx, mz] = deadzone(g.axes[0] ?? 0, g.axes[1] ?? 0, this.s.deadzone),
      [rx, ry] = deadzone(g.axes[2] ?? 0, g.axes[3] ?? 0, this.s.deadzone);
    if (b.some(Boolean) || mx || mz || rx || ry) this.dev('pad');
    const hit = (i: number): boolean => !!b[i] && !this.padPrev[i];
    if (this.game && this.bag) {
      o.mx = mx;
      o.mz = mz;
      const B: [number, BagCmd][] = [
        [0, 'use'],
        [1, 'close'],
        [3, 'close'],
        [2, 'drop'],
        [4, 'move'],
        [5, 'bind'],
        [12, 'up'],
        [13, 'down'],
        [14, 'left'],
        [15, 'right'],
      ];
      if (this.talking) {
        const k = PAD_CHOICE.findIndex(hit);
        if (k >= 0 && k < this.choices) this.ans = (k + 1) as 1 | 2 | 3 | 4;
      } else for (const [i, q] of B) if (hit(i)) this.bag?.(q);
    } else if (this.game) {
      o.mx = mx;
      o.mz = mz;
      const c = (v: number): number => v * Math.abs(v) * 0.55 + v * 0.45;
      this.lx += c(rx) * 2.9 * dt * this.s.padSens;
      this.ly += c(ry) * 2.2 * dt * this.s.padSens * (this.s.invertY ? -1 : 1);
      o.sprint = !!(b[10] || b[5]);
      o.crouch = !!b[1];
      o.use = !!b[0];
      const four = this.talking && this.choices > 2;
      if (four) {
        const k = PAD_CHOICE.findIndex(hit);
        if (k >= 0 && k < this.choices) this.ans = (k + 1) as 1 | 2 | 3 | 4;
      } else if (hit(14) || hit(15)) {
        if (this.talking) this.ans = hit(14) ? 1 : 2;
      }
      // Bei vier Antworten gehoert das ganze Steuerkreuz dem Gespraech
      for (const [a, l] of Object.entries(PAD) as [Action, number[]][])
        if (l.some((i) => hit(i) && !(this.talking && (four ? i >= 12 : i >= 14)))) this.fire(a);
      if (this.gripped && hit(0)) this.edge.add('shove');
      o.shove = !!(b[4] || (this.gripped && b[0]));
    } else {
      if (hit(0)) this.onNav('ok');
      if (hit(1)) this.onNav('back');
      if (hit(9)) this.onNav('pause');
      const d = b[12] || mz < -0.6 ? 'up' : b[13] || mz > 0.6 ? 'down' : b[14] || mx < -0.6 ? 'left' : b[15] || mx > 0.6 ? 'right' : '';
      if (d !== this.navDir) {
        this.navDir = d;
        this.navT = 0.42;
        if (d) this.onNav(d);
      } else if (d) {
        this.navT -= dt;
        if (this.navT <= 0) {
          this.navT = 0.12;
          this.onNav(d);
        }
      }
    }
    this.padPrev = b;
    return o;
  }
  /** Eingaben fuer die Simulation. `first`: Flanken/Blick nur im ersten Teilschritt eines Bildes. */
  frame(pad: { mx: number; mz: number; sprint: boolean; crouch: boolean; use?: boolean; shove?: boolean }, first: boolean): InputFrame {
    const T = this.touch,
      f: InputFrame = {
        mx:
          pad.mx +
          T.mx +
          (this.held('right') || this.down.has('ArrowRight') ? 1 : 0) -
          (this.held('left') || this.down.has('ArrowLeft') ? 1 : 0),
        mz:
          pad.mz +
          T.mz +
          (this.held('back') || this.down.has('ArrowDown') ? 1 : 0) -
          (this.held('forward') || this.down.has('ArrowUp') ? 1 : 0),
        sprint: pad.sprint || T.sprint || this.held('sprint') || this.down.has('ShiftRight'),
        crouch: pad.crouch || T.crouch || this.held('crouch') || this.down.has('ControlLeft'),
        lookX: 0,
        lookY: 0,
        interact: false,
        light: false,
        stun: false,
        holding: !!pad.use || T.use || this.held('interact'),
        mashing: !!pad.shove || T.shove || this.held('shove'),
        assist: this.s.mashHold,
      };
    // Freier Zeiger am Bildrand: weiterdrehen, sonst endete jede Drehung an der Fensterkante
    if (this.free && !this.locked && !this.bag && this.device === 'kb') {
      const e = this.mx < 0.06 ? -(0.06 - this.mx) / 0.06 : this.mx > 0.94 ? (this.mx - 0.94) / 0.06 : 0;
      this.lx += e * 0.036 * this.s.sens;
    }
    if (first) {
      f.lookX = this.lx;
      f.lookY = this.ly;
      this.lx = this.ly = 0;
      f.interact = this.edge.has('interact');
      f.light = this.edge.has('light');
      f.stun = this.edge.has('stun');
      f.spare = this.edge.has('spare');
      f.quick = this.edge.has('quick1') ? 1 : this.edge.has('quick2') ? 2 : this.edge.has('quick3') ? 3 : 0;
      f.mash = this.edge.has('shove');
      f.ally = this.edge.has('ally');
      if (this.ans) f.answer = this.ans;
      this.ans = 0;
      this.edge.clear();
    }
    return f;
  }
  rumble(strong: number, ms: number): void {
    if (!this.s.vibration || this.device !== 'pad') return;
    const a = (this.pad() as unknown as { vibrationActuator?: { playEffect?: (t: string, o: object) => Promise<unknown> } } | null)
      ?.vibrationActuator;
    try {
      void a?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong * 0.6 })?.catch?.(() => {});
    } catch {
      /* nicht unterstuetzt */
    }
  }
  dispose(): void {
    this.off.forEach((f) => f());
    this.off = [];
  }
}
const NAMES: Record<string, string> = {
  ShiftLeft: '⇧',
  ShiftRight: '⇧',
  ControlLeft: 'Ctrl',
  Escape: 'Esc',
  Space: '␣',
  Mouse0: 'LMB',
  Mouse1: 'MMB',
  Mouse2: 'RMB',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
};
const PADN: Record<Action, string> = {
  forward: 'L',
  back: 'L',
  left: 'L',
  right: 'L',
  sprint: 'L3 / RB',
  crouch: 'B / ○',
  interact: 'A / ✕',
  light: 'X / □',
  stun: 'RT / R2',
  spare: '–',
  quick1: '✚←',
  quick2: '✚→',
  quick3: '✚↓',
  route: 'R3',
  shove: 'LB / L1',
  ally: 'LT / L2',
  map: 'View / ✚↑',
  inventory: 'Y / △',
  pause: 'Menu',
};
/** Beschriftung der tatsaechlich gebundenen Taste je Eingabegeraet. */
export function keyLabel(a: Action, s: Settings, d: Device): string {
  if (d === 'pad') return PADN[a];
  if (d === 'touch') return '●';
  const c = s.keys[a];
  return NAMES[c] ?? c.replace(/^Key|^Digit/, '');
}
