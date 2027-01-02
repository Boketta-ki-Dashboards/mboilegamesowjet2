import { Closed } from './rules';
import { angDiff, clamp } from '../engine/math';
import type { NavPoint } from '../world/navgrid';
import { standNode } from '../levels/validate';
import type { BuiltLevel } from '../levels/types';
import { type GameSession, type InputFrame, NO_INPUT } from './session';
import { clash, type Slot } from '../story/ask';

/** Netzknoten, von dem aus sich ein Bedienpunkt mit freier Sicht benutzen laesst. */
export function reachDevice(L: BuiltLevel, d: { x: number; y: number; z: number; yaw: number }): number {
  const N = L.nav,
    s = Math.sin(d.yaw),
    c = Math.cos(d.yaw),
    ax = d.x + s * 0.12,
    az = d.z + c * 0.12;
  let best = -1,
    bs = 1e9;
  for (let i = 0; i < N.size; i++) {
    const dx = N.x[i] - d.x,
      dz = N.z[i] - d.z,
      h = Math.hypot(dx, dz);
    if (h > 2.1 || h < 0.4 || N.door[i] >= 0 || dx * s + dz * c < 0.2) continue;
    const e = N.y[i] + 1.64;
    if (Math.abs(d.y - e) > 1.6 || Math.hypot(h, d.y - e) > 2.35) continue;
    const q = Math.abs(h - 1.05) + N.tight[i] * 0.15 - (dx * s + dz * c) / h;
    if (q < bs && L.b.col.los(N.x[i], e, N.z[i], ax, d.y, az, '', false)) {
      bs = q;
      best = i;
    }
  }
  return best;
}
/** Automatischer Testspieler. Nutzt nur InputFrames, also denselben Weg wie Tastatur/Gamepad. */
export class Bot {
  private path: NavPoint[] = [];
  private i = 0;
  private target = '';
  private stand = -1;
  private re = 0;
  private press = 0;
  log: string[] = [];
  /** Wie oft er bei seiner eigenen Geschichte bleibt (0 bis 1) */ wit = 0.85;
  /** Tastendruecke je Sekunde beim Losreissen */ hands = 5;
  private duel: unknown = null;
  private ready = 9;
  private thinking = 0;
  private around = 0;
  private side = -1;
  private was: [number, number] = [0, 0];
  private trod: [number, number] = [0, 0];
  fight = true;
  sprint = false;
  constructor(readonly s: GameSession) {}
  private route(x: number, y: number, z: number): void {
    const p = this.s.player,
      N = this.s.level.nav,
      q = this.foe,
      // Wie ein Mensch: wo er den Beamten gerade gesehen hat, geht er nicht entlang, wenn es einen anderen Weg gibt
      last = this.s.exitOpen,
      wary = this.fight && q && this.s.time - q.t < (last ? 16 : 9),
      // Im Finale zaehlt der Umweg weniger als die Begegnung: er nimmt den anderen der beiden Wege
      cost = (d: number): number => (last ? (d < 9 ? 14 : d < 20 ? 6 : 1) : d < 10 ? 7 : 1);
    this.path =
      N.path(
        p.x,
        p.y,
        p.z,
        x,
        y,
        z,
        400000,
        wary || this.s.goal || this.s.night.posts
          ? (n) => (N.door[n] >= 0 && this.shut(N.door[n]) ? 900 : wary ? cost(Math.hypot(N.x[n] - q.x, N.z[n] - q.z)) : 1)
          : undefined,
      ) ?? [];
    this.i = 1;
  }
  /** Gitter einer Aufgabe oder gesperrte Kontrollstelle */
  private shut(d: number): boolean {
    const s = this.s;
    return s.goal?.shut(d) || (!!s.night.posts && s.level.b.doors[d].locked === 'gate' && !s.doorOn[d]);
  }
  /** Stand der Schranken, mit dem der Weg geplant wurde */ private bars = '';
  /** Zuletzt gesehener Ort des Beamten, nur aus eigener Anschauung. */
  private foe: { x: number; z: number; t: number } | null = null;
  private wary = 0;
  private turn(f: InputFrame, x: number, y: number, z: number, k = 0.3): number {
    const p = this.s.player,
      yaw = Math.atan2(-(x - p.x), -(z - p.z)),
      pit = Math.atan2(y - p.eye, Math.hypot(x - p.x, z - p.z)),
      dy = angDiff(p.yaw, yaw);
    f.lookX = clamp(-dy * k, -0.2, 0.2);
    f.lookY = clamp(-(pit - p.pitch) * k, -0.2, 0.2);
    return Math.abs(dy) + Math.abs(pit - p.pitch);
  }
  /** Ansprachen, Kontrollen, Griffe und Leute, die im Weg stehen. */
  private social(f: InputFrame): boolean {
    const s = this.s,
      B = s.bureau,
      T = s.talk;
    // Jemand holt aus: Ein guter Spieler reagiert meistens rechtzeitig
    const X = s.folk.clash;
    if (X?.st === 'wind') {
      if (this.duel !== X) {
        this.duel = X;
        this.ready = s.rng() < this.wit ? 0.25 + s.rng() * 0.45 : 9;
      }
      if (X.t > this.ready) f.interact = true;
    }
    if (B.grab) {
      if (this.press === 0) {
        f.mash = true;
        this.press = Math.round(60 / this.hands);
      }
      return true;
    }
    if (T?.opts) {
      // Eine Weile lesen, dann antworten
      if (++this.thinking > 95) {
        this.thinking = 0;
        const fair = T.opts.flatMap((o, i) => {
          const L = Object.entries(o.say ?? {}) as [Slot, string][],
            lie = B.claims.list.some((c) => L.some(([k, v]) => clash(k, v, c.slot, c.value)) || o.disown === c.slot);
          return o.leave || o.tone || lie ? [] : [i];
        });
        const free = T.opts.length - 1,
          pick = s.rng() < this.wit && fair.length ? fair[Math.floor(s.rng() * fair.length)] : Math.floor(s.rng() * free);
        f.answer = (pick + 1) as 1 | 2 | 3 | 4;
      }
      return B.pinned;
    }
    this.thinking = 0;
    if (B.control) return true;
    const A = B.agents.find((a) => a.called);
    if (A && !s.danger && s.hidden < 0) {
      this.turn(f, A.c.x, A.c.y + 1.5, A.c.z, 0.3);
      return true;
    }
    const p = s.player,
      w = p.forward(),
      c = s.civ.list.find(
        (k) =>
          (k.act === 'block' || k.role === 'agent') &&
          Math.hypot(k.x - p.x, k.z - p.z) < 1.15 &&
          (k.x - p.x) * w[0] + (k.z - p.z) * w[2] > 0.5,
      );
    if (B.inWay() && this.press === 0) {
      f.interact = true;
      this.press = 26;
    } else if (c && c.act === 'block' && this.press === 0) {
      f.mash = true;
      this.press = 40;
    }
    return false;
  }
  step(): InputFrame {
    if (this.s.rule instanceof Closed) {
      // Zieht eine Kontrollstelle um, plant er neu
      const k = this.s.rule.on.join();
      if (k !== this.bars) this.path = [];
      this.bars = k;
    }
    const s = this.s,
      p = s.player,
      f: InputFrame = { ...NO_INPUT },
      N = s.level.nav,
      b = s.level.b;
    if (this.press > 0) this.press--;
    if (s.canSee) this.foe = { x: s.enemy.x, z: s.enemy.z, t: s.time };
    if (this.social(f)) return f;
    this.pocket(f);
    const word = f.answer,
      shove = f.mash,
      g = this.walkOn(f, p, N, b);
    // Steht der Wagen, der Bus oder die Bahn im Weg, geht er seitlich daran vorbei
    const ride = s.everyday.ride,
      q = ride?.active ? ride.pose() : null,
      bus = !!q && Math.hypot(q.x - p.x, q.z - p.z) < 10;
    if ((bus || s.volga.near(p.x, p.z, 3.1)) && Math.hypot(p.x - this.was[0], p.z - this.was[1]) < 0.012 && g.mz < 0 && this.around <= 0) {
      this.around = bus ? 110 : 60;
      this.side = -this.side;
    }
    this.was = [p.x, p.z];
    if (this.around > 0) {
      this.around--;
      g.mx = this.side;
    }
    return { ...g, answer: word, mash: shove, item: f.item };
  }
  /** Aus der Tasche: Batterie, wenn die Lampe kaum noch fuer einen Blitz reicht; Essen und Trinken, wenn er fliehen muss */
  private pocket(f: InputFrame): void {
    const s = this.s,
      S = s.sack;
    if (!this.fight || S.act || !S.free) return;
    const e = s.light.energy,
      near = s.enemy.visible && s.enemy.state === 'CHASE',
      d = s.enemy.dist(s.player);
    if (e < 42 && (!near || d > 9)) f.item = S.count('battery') ? 'battery' : S.count('cell50') && e < 38 ? 'cell50' : undefined;
    if (f.item || !near) return;
    if (s.player.stamina < 0.3 && d > 7) f.item = (['ration', 'thermos'] as const).find((k) => S.count(k));
    else if (d > 5 && d < 14 && !S.fx.size) f.item = (['tonic', 'protein'] as const).find((k) => S.count(k));
  }
  private walkOn(f: InputFrame, p: GameSession['player'], N: BuiltLevel['nav'], b: BuiltLevel['b']): InputFrame {
    const s = this.s;
    if (
      this.fight &&
      s.enemy.visible &&
      (s.enemy.state === 'CHASE' || s.enemy.state === 'ALERT' || this.startled) &&
      s.light.stunReady &&
      s.enemy.dist(p) < 6 &&
      // Im Finale schuetzt er beim ersten Treffer nur die Augen: zu nah lohnt der Halt nicht mehr
      (!s.exitOpen || s.enemy.blind || s.enemy.dist(p) > 3.6) &&
      s.hidden < 0
    ) {
      const e = this.turn(f, s.enemy.x, s.enemy.y + 1.45, s.enemy.z, 0.5);
      if (e < 0.15 && this.press === 0 && s.stunTarget()) {
        f.light = true;
        this.press = 20;
      }
      return f;
    }
    this.dash = this.fight && this.clearRun();
    if (this.fight && !this.dash && this.survive(f)) return f;
    f.sprint = this.sprint || this.dash;
    if (s.goal && !s.exitOpen) return this.errand(f);
    const act = s.active,
      key = s.exitOpen ? 'exit' : act.join();
    if (key !== this.target) {
      this.target = key;
      this.stand = -1;
      if (s.exitOpen) this.route(b.exit.x, b.exit.y, b.exit.z);
      else {
        let bd = 1e9;
        for (const id of act) {
          const q = s.spot(id),
            k = standNode(s.level, q.x, q.y, q.z, q.nx, q.nz);
          if (k < 0) continue;
          const d = N.distance(p.x, p.y, p.z, N.x[k], N.y[k], N.z[k]);
          if (d < bd) {
            bd = d;
            this.stand = k;
            this.goal = id;
          }
        }
        if (this.stand >= 0) this.route(N.x[this.stand], N.y[this.stand], N.z[this.stand]);
      }
      this.re = 0;
    }
    this.re++;
    // Steht er sichtbar auf dem geplanten Weg, wird neu geplant
    this.wary--;
    if (this.fight && s.canSee && this.wary <= 0 && this.i < this.path.length) {
      const near = this.path.slice(this.i, this.i + 12).some((q) => Math.hypot(q.x - s.enemy.x, q.z - s.enemy.z) < 7);
      if (near) {
        const e = this.path[this.path.length - 1];
        this.wary = 100;
        this.route(e.x, e.y, e.z);
      }
    }
    if (this.re > 900) {
      this.re = 0;
      if (this.i < this.path.length) {
        const e = this.path[this.path.length - 1];
        this.route(e.x, e.y, e.z);
      }
    }
    if (this.i >= this.path.length) {
      if (s.exitOpen) {
        this.turn(f, b.exit.x, p.eye, b.exit.z);
        f.mz = -1;
        return f;
      }
      const q = s.spot(this.goal);
      const e = this.turn(f, q.x, q.y, q.z);
      if (e < 0.05 && this.press === 0) {
        if (s.focus?.kind === 'poster' && s.focus.id === q.n) {
          f.interact = true;
          this.press = 15;
        } else if (this.stand >= 0 && Math.hypot(N.x[this.stand] - p.x, N.z[this.stand] - p.z) > 0.3)
          this.route(N.x[this.stand], N.y[this.stand], N.z[this.stand]);
      }
      return f;
    }
    return this.walk(f);
  }
  /** Ein Stueck auf dem geplanten Weg: Tueren oeffnen, Ecken ausweichen. */
  private walk(f: InputFrame): InputFrame {
    const s = this.s,
      p = s.player,
      b = s.level.b;
    const w = this.path[this.i],
      d = Math.hypot(w.x - p.x, w.z - p.z);
    if (d < 0.3) {
      this.i++;
      return f;
    }
    for (let k = this.i; k < Math.min(this.path.length, this.i + 3); k++) {
      const q = this.path[k];
      if (q.door >= 0 && !s.doorOn[q.door]) {
        const D = b.doors[q.door];
        if (Math.hypot(D.x - p.x, D.z - p.z) < 1.7) {
          const e = this.turn(f, D.x, D.y + 1.1, D.z);
          if (e < 0.12 && this.press === 0 && s.focus?.kind === 'door' && !s.homes.job) {
            f.interact = true;
            this.press = 20;
          }
          if (s.focus?.kind !== 'door' && e < 0.12) f.mz = -0.4;
          return f;
        }
      }
    }
    const e = this.turn(f, w.x, p.eye, w.z, 0.35);
    f.mz = e < 0.9 ? -1 : 0;
    // An einer Ecke haengen geblieben: kurz seitlich ausweichen und neu planen, wie ein Mensch es taete
    // Gemessen wird, was er wirklich vorankommt: ein stehender Bus schiebt ihn zurueck, waehrend die Beine laufen
    const way = Math.hypot(p.x - this.trod[0], p.z - this.trod[1]);
    this.trod = [p.x, p.z];
    this.stuck = f.mz && (p.speed < 0.25 || way < 0.004) ? this.stuck + 1 : Math.max(0, this.stuck - 2);
    if (this.stuck > 60) {
      f.mz = 0.5;
      f.mx = this.stuck % 120 < 60 ? 1 : -1;
      if (++this.stuck > 105) {
        const q = this.path[this.path.length - 1];
        this.stuck = 0;
        this.route(q.x, q.y, q.z);
      }
    }
    return f;
  }
  /** Zusatzkampagne: zum naechsten Bedienpunkt gehen und ihn benutzen; dieselben Eingaben wie ein Mensch. */
  private errand(f: InputFrame): InputFrame {
    const s = this.s,
      p = s.player,
      N = s.level.nav,
      G = s.goal!,
      n = G.next();
    if (!n) return f;
    const D = 'device' in n ? s.level.b.devices[n.device] : null,
      key = D ? 'd' + D.id : 'at' + (n as { x: number }).x + (n as { z: number }).z;
    if (key !== this.target || (this.i >= this.path.length && this.stand < 0)) {
      this.target = key;
      const st = 'step' in n ? n.step : undefined;
      this.stand = st
        ? N.nearest(st.x, st.y, st.z, 4)
        : D
          ? reachDevice(s.level, D)
          : N.nearest((n as { x: number }).x, (n as { y: number }).y, (n as { z: number }).z, 2);
      if (this.stand >= 0) this.route(N.x[this.stand], N.y[this.stand], N.z[this.stand]);
      this.re = 0;
    }
    if (++this.re > 900) {
      this.re = 0;
      this.target = '';
    }
    if (this.i < this.path.length) return this.walk(f);
    if (!D || this.stand < 0) return f;
    const In = 'step' in n ? n.step : undefined;
    if (In && Math.hypot(In.x - p.x, In.z - p.z) > 0.3) {
      f.mz = this.turn(f, In.x, p.eye, In.z, 0.4) < 0.5 ? -1 : 0;
      return f;
    }
    const e = this.turn(f, D.x + Math.sin(D.yaw) * 0.12, D.y, D.z + Math.cos(D.yaw) * 0.12);
    f.holding = true;
    if (e < 0.05 && this.press === 0 && !s.hold) {
      if (s.focus?.kind === 'device' && s.focus.id === D.id && s.focus.ok) {
        f.interact = true;
        this.press = 25;
      } else if (!In && Math.hypot(N.x[this.stand] - p.x, N.z[this.stand] - p.z) > 0.3)
        this.route(N.x[this.stand], N.y[this.stand], N.z[this.stand]);
    }
    return f;
  }
  private stuck = 0;
  private dash = false;
  private balk = 0;
  private look = 0;
  /**
   * Finale: Ist der Weg zum Ausgang frei, rennt er durch, statt sich im Kreis jagen zu lassen. Frei heisst, er ist an jedem
   * Punkt der naechsten Strecke vor dem Verfolger.
   */
  private clearRun(): boolean {
    const s = this.s,
      p = s.player,
      e = s.level.b.exit;
    if (!s.exitOpen || s.hidden >= 0 || (this.balk -= 1 / 60) > 0) return false;
    const hot = s.foes.filter((E) => E.visible && (E.state === 'CHASE' || E.state === 'ALERT' || E.state === 'SEARCH') && E.dist(p) < 34);
    if (!hot.length) return false;
    if (this.target !== 'exit' || this.i >= this.path.length) {
      this.target = 'exit';
      this.stand = -1;
      this.route(e.x, e.y, e.z);
    }
    // Wer rennt, entscheidet nicht sechzigmal je Sekunde neu
    if (this.dash && this.look-- > 0) return this.path.length > this.i;
    this.look = 15;
    const N = s.level.nav;
    let d = 0,
      [x, z] = [p.x, p.z];
    for (const q of this.path.slice(this.i)) {
      d += Math.hypot(q.x - x, q.z - z);
      [x, z] = [q.x, q.z];
      if (d > 30) break;
      const t = (d / 4.5 + 0.3) * 4.4;
      // Luftlinie zuerst; erst wenn die knapp ist, zaehlt sein wirklicher Weg um Mauern und Zaeune herum
      if (hot.some((E) => Math.abs(E.y - q.y) < 3 && Math.hypot(E.x - x, E.z - z) < t && N.distance(E.x, E.y, E.z, x, q.y, z) < t)) {
        // Er steht im Weg: diesen Plan vergessen und erst einmal fort von ihm
        this.balk = 2.4;
        this.target = '';
        this.path = [];
        this.i = 0;
        this.fleeT = 0;
        return false;
      }
    }
    return this.path.length > this.i;
  }
  /** Er ist gerade aus seinem Versteck hochgefahren: ein Mensch blendet oder laeuft jetzt. */
  private get startled(): boolean {
    const E = this.s.enemy;
    return (E.state === 'LURK' || E.state === 'CLOSET') && E.lurk === 'turn';
  }
  private goal = '';
  private fleeT = 0;
  private dazed = false;
  private rethink = 0;
  private hideT = 0;
  private locker = -1;
  /** Flucht: Sichtlinie brechen oder rechtzeitig in einen Schrank; liefert true, solange geflohen wird. */
  private survive(f: InputFrame): boolean {
    const s = this.s,
      E = s.enemy,
      p = s.player,
      N = s.level.nav,
      b = s.level.b;
    if (s.hidden >= 0) {
      this.hideT += 1 / 60;
      if (s.lockerPhase === 'in' && this.hideT > 9 && (E.dist(p) > 11 || this.hideT > 45) && this.press === 0) {
        f.interact = true;
        this.press = 60;
        this.target = '';
        this.fleeT = 0;
      }
      return true;
    }
    this.hideT = 0;
    // Die Betaeubung ist zum Weglaufen da: wer daneben stehen bleibt, wird danach sofort weiter gejagt
    const dazed = E.visible && E.state === 'STUNNED' && E.dist(p) < 16;
    if (dazed && !this.dazed) this.fleeT = 0;
    this.dazed = dazed;
    const hot = E.visible && (E.state === 'CHASE' || E.state === 'ALERT' || this.startled || dazed);
    if (hot) {
      // Fuehrt der Fluchtweg geradewegs auf ihn zu, waehlt er einen anderen
      const w = this.path[Math.min(this.i + 1, this.path.length - 1)],
        ex = E.x - p.x,
        ez = E.z - p.z,
        l = Math.hypot(ex, ez);
      this.rethink = Math.max(0, this.rethink - 1 / 60);
      const into =
        !!w &&
        this.rethink <= 0 &&
        l < 13 &&
        (s.canSee || this.dazed) &&
        ((w.x - p.x) * ex + (w.z - p.z) * ez) / (l * (Math.hypot(w.x - p.x, w.z - p.z) || 1)) > 0.55;
      if (this.fleeT <= 0 || into) {
        this.pickFlee();
        this.rethink = 0.7;
      }
      this.fleeT = 2.5;
    } else if (this.fleeT > 0) {
      this.fleeT -= 1 / 60;
      if (this.fleeT <= 0) {
        this.target = '';
        this.locker = -1;
        return false;
      }
    } else return false;
    f.sprint = true;
    if (this.i >= this.path.length) {
      if (this.locker >= 0) {
        const l = b.lockers[this.locker],
          e = this.turn(f, l.x + Math.sin(l.yaw) * 0.33, l.y + 1.2, l.z + Math.cos(l.yaw) * 0.33, 0.5);
        // In einen Schrank steigt nur, wer nicht gerade noch gesehen wurde: Sonst weiss der Beamte, wo er suchen muss
        if (E.dist(p) > 7 && !E.sees(s.view()) && (E.sinceSeen > 1.2 || !hot)) {
          if (e < 0.15 && s.focus?.kind === 'locker' && this.press === 0) {
            f.interact = true;
            this.press = 30;
          }
          if (e < 0.2 && !s.focus) f.mz = -0.4;
          return true;
        }
      }
      this.pickFlee();
      return true;
    }
    const w = this.path[this.i],
      d = Math.hypot(w.x - p.x, w.z - p.z);
    if (d < 0.35) {
      this.i++;
      return true;
    }
    for (let k = this.i; k < Math.min(this.path.length, this.i + 2); k++) {
      const q = this.path[k];
      if (q.door >= 0 && !s.doorOn[q.door]) {
        const D = b.doors[q.door];
        if (D.locked && !s.exitOpen) {
          this.pickFlee();
          return true;
        }
        if (Math.hypot(D.x - p.x, D.z - p.z) < 1.8) {
          const e = this.turn(f, D.x, D.y + 1.1, D.z, 0.6);
          if (e < 0.15 && this.press === 0 && s.focus?.kind === 'door' && !s.homes.job) {
            f.interact = true;
            this.press = 12;
          }
          if (!s.focus && e < 0.15) f.mz = -0.4;
          return true;
        }
      }
    }
    const e = this.turn(f, w.x, p.eye, w.z, 0.5);
    f.mz = e < 1 ? -1 : 0;
    void N;
    return true;
  }
  private pickFlee(): void {
    const s = this.s,
      E = s.enemy,
      p = s.player,
      N = s.level.nav,
      b = s.level.b,
      ax = p.x - E.x,
      az = p.z - E.z,
      al = Math.hypot(ax, az) || 1;
    let bs = -1e9,
      best = -1;
    this.locker = -1;
    for (const l of b.lockers) {
      const x = l.x + Math.sin(l.yaw) * 0.95,
        z = l.z + Math.cos(l.yaw) * 0.95,
        d = Math.hypot(x - p.x, z - p.z);
      if (d > 38 || d < 4) continue;
      const dot = ((x - p.x) * ax + (z - p.z) * az) / (d * al);
      if (dot < -0.1) continue;
      const sc = 22 - d * 0.5 + dot * 10;
      if (sc > bs) {
        bs = sc;
        best = N.nearest(x, l.y, z);
        this.locker = l.id;
      }
    }
    for (let i = 0; i < 60; i++) {
      const k = Math.floor(s.rng() * N.size),
        d = Math.hypot(N.x[k] - p.x, N.z[k] - p.z);
      if (d < 14 || d > 40) continue;
      const dot = ((N.x[k] - p.x) * ax + (N.z[k] - p.z) * az) / (d * al),
        sc = dot * 16 + (b.col.los(E.x, E.y + 1.7, E.z, N.x[k], N.y[k] + 1.4, N.z[k]) ? 0 : 8);
      if (sc > bs) {
        bs = sc;
        best = k;
        this.locker = -1;
      }
    }
    if (best >= 0) this.route(N.x[best], N.y[best], N.z[best]);
  }
}
