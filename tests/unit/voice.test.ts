import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
// @ts-expect-error Werkzeuge ohne Typen
import * as P from '../../tools/voice/plan.mjs';
// @ts-expect-error Werkzeuge ohne Typen
import * as A from '../../tools/voice/api.mjs';
// @ts-expect-error Werkzeuge ohne Typen
import * as R from '../../tools/voice/roles.mjs';
// @ts-expect-error Werkzeuge ohne Typen
import { hasFfmpeg, polish } from '../../tools/voice/sound.mjs';
import M from '../../src/story/lines.json';
import G from '../../tools/voice/regie.json';
import V from '../../tools/voice/voices.json';
import C from '../../tools/voice/casting.json';
import I from '../../public/assets/audio/voice.json';

type Pick = { id: string; name: string; note: number };
const roles = Object.keys(M.voices) as (keyof typeof V.voices)[];

describe('Casting', () => {
  it('acht verschiedene Stimmen, je Rolle mindestens zehn Kandidaten und drei Ersatzstimmen', () => {
    expect(new Set(roles.map((r) => V.voices[r])).size).toBe(8);
    for (const r of roles) {
      const q = C.rollen[r];
      expect(q.kandidaten).toBeGreaterThanOrEqual(10);
      expect(q.ersatz.length).toBeGreaterThanOrEqual(3);
      expect(q.wahl.id).toBe(V.voices[r]);
      expect((q.ersatz as Pick[]).map((e) => e.id)).not.toContain(q.wahl.id);
    }
    // Keine zwei Rollen klingen wie dieselbe Person
    for (const s of Object.values(C.aehnlichkeit)) expect(s).toBeLessThan(0.45);
  });
  it('Aufpreis, fremde Muttersprache, beruehmte Namen und gesperrte Stimmen fallen heraus', () => {
    const v = {
      language: 'ru',
      category: 'professional',
      rate: 1,
      fiat_rate: null,
      live_moderation_enabled: false,
      verified_languages: [{ language: 'ru', model_id: V.model }],
    };
    expect(R.usable(v, V.model)).toBe(true);
    for (const d of [
      { rate: 2 },
      { fiat_rate: 0.25 },
      { language: 'en' },
      { category: 'famous' },
      { live_moderation_enabled: true },
      { add_blocked_reason: 'x' },
      { verified_languages: [{ language: 'ru', model_id: 'eleven_flash_v2_5' }] },
    ])
      expect(R.usable({ ...v, ...d }, V.model)).toBe(false);
  });
});
describe('Sprachplan', () => {
  it('Bestand unveraendert: 176 Zeilen, 4.277 Zeichen, acht Rollen; Regie und Toene passen dazu', () => {
    expect(M.lines.length).toBe(176);
    expect(M.lines.reduce((a, l) => a + P.count(l.ru), 0)).toBe(4277);
    expect(roles.length).toBe(8);
    expect(P.check(M, G).bad).toEqual([]);
  });
  it('jede Zeile hat eine Aufnahme, die zu Text, Stimme und Sprechweise passt', () => {
    const clips = I.clips as Record<string, { hash: string; dur: number; voice: string }>,
      L = P.plan(M, G, V, (id: string) => clips[id]?.hash) as { l: { id: string; ru: string }; fresh: boolean }[];
    // Schlaegt an, sobald ein Text geaendert, aber nicht neu gesprochen wurde
    expect(L.filter((p) => p.fresh).map((p) => p.l.id)).toEqual([]);
    expect(Object.keys(clips).length).toBe(M.lines.length);
    for (const { l } of L) {
      expect(statSync(`public/assets/audio/voice/${l.id}.mp3`).size).toBeGreaterThan(4000);
      expect(clips[l.id].dur).toBeGreaterThan(0.5);
      expect(clips[l.id].dur).toBeLessThan(6);
    }
  });
  it('Sprechweise bleibt im erlaubten Bereich und natuerlich schnell; nirgends pauschal 1,2', () => {
    for (const l of M.lines) {
      const s = P.settings(l, G);
      expect(s.speed).toBeGreaterThanOrEqual(0.8);
      expect(s.speed).toBeLessThanOrEqual(1.15);
      expect(s.stability).toBeGreaterThanOrEqual(0.3);
      expect(s.style).toBeLessThanOrEqual(0.55);
    }
    const S = (id: string): { speed: number; stability: number } =>
      P.settings(
        M.lines.find((l) => l.id === id)!,
        G,
      );
    expect(S('KGB_02').speed).toBeLessThan(S('MILIZ_01').speed);
    expect(S('KGB_02').stability).toBeGreaterThan(S('MILIZ_01').stability);
  });
  it('die acht Proben: eine je Rolle, 220 Zeichen, unter der festen Grenze', () => {
    const L = G.proben.map((id) => M.lines.find((l) => l.id === id)!);
    expect(new Set(L.map((l) => l.voice)).size).toBe(8);
    expect(L.reduce((a, l) => a + P.count(l.ru), 0)).toBe(220);
    expect(P.PROBE_MAX).toBe(250);
  });
  it('was gegen einen Versand spricht', () => {
    const verified = (o = {}, m = {}): object => ({
      model: { id: 'm', found: true, ru: true, mult: 1, ...m },
      voices: { kgb: { problems: [], rate: 1, ...o } },
    });
    const f = (o: object): number =>
      P.objections({ chars: 220, max: 250, probe: true, scope: true, missing: [], verified: verified(), ...o }).length;
    expect(f({})).toBe(0);
    expect(f({ scope: false })).toBe(1);
    expect(f({ max: NaN })).toBe(1);
    expect(f({ chars: 251, max: 9999 })).toBe(1);
    expect(f({ chars: 251, max: 9999, probe: false })).toBe(0);
    expect(f({ missing: ['kgb'] })).toBe(1);
    expect(f({ verified: verified({ problems: ['Aufpreis'] }) })).toBe(1);
    expect(f({ verified: verified({}, { mult: 2 }) })).toBe(1);
    expect(f({ verified: verified({}, { found: false, mult: null }) })).toBe(2);
  });
  it('genau ein Zugang: Proxy oder Schluessel, nie beides, nie keiner', () => {
    expect(A.authMode(['--proxy'], { HTTPS_PROXY: 'x' }).mode).toBe('proxy');
    expect(A.authMode([], { ELEVENLABS_API_KEY: 'x' }).mode).toBe('key');
    expect(A.authMode([], {}).error).toBeTruthy();
    expect(A.authMode(['--proxy'], {}).error).toBeTruthy();
    expect(A.authMode(['--proxy'], { HTTPS_PROXY: 'x', ELEVENLABS_API_KEY: 'x' }).error).toBeTruthy();
  });
  it('Nachbearbeitung: Stille weg, einheitlicher Pegel, keine Uebersteuerung', () => {
    for (const a of [0.02, 0.2, 0.95]) {
      const x = new Float32Array(44100 * 3);
      for (let i = 44100; i < 88200; i++) x[i] = a * Math.sin(i * 0.03);
      const q = polish(x);
      expect(q.dur).toBeGreaterThan(1);
      expect(q.dur).toBeLessThan(1.25);
      expect(q.peak).toBeLessThanOrEqual(-1.4);
      const m = q.y.slice(12000, 30000) as Float32Array,
        rms = 10 * Math.log10(m.reduce((s, v) => s + v * v, 0) / m.length);
      expect(Math.abs(rms + 20)).toBeLessThan(1);
    }
    expect(polish(new Float32Array(44100)).error).toBeTruthy();
  });
});

describe('Exporter gegen einen nachgebauten Dienst', () => {
  let D = '';
  beforeEach(() => {
    D = mkdtempSync(join(tmpdir(), 'stimme-'));
  });
  afterEach(() => rmSync(D, { recursive: true, force: true }));
  const run = (
    args: string[],
    stub: object = {},
  ): { code: number | null; out: string; log: { m: string; p: string; host: string; key: boolean; body: { text: string } }[] } => {
    const env: NodeJS.ProcessEnv = {
      PATH: process.env.PATH,
      HTTPS_PROXY: 'http://127.0.0.1:9',
      NODE_USE_ENV_PROXY: '1',
      NODE_OPTIONS: '--no-warnings --import ' + resolve('tests/helpers/voice-stub.mjs'),
      STUB: JSON.stringify(stub),
      STUB_LOG: join(D, 'log'),
      VOICE_OUT: join(D, 'voice'),
      VOICE_INDEX: join(D, 'voice.json'),
      VOICE_CACHE: join(D, 'cache'),
    };
    rmSync(join(D, 'log'), { force: true });
    const r = spawnSync(process.execPath, ['tools/voice/export.mjs', ...args], { env, encoding: 'utf8' });
    return {
      code: r.status,
      out: r.stdout + r.stderr,
      log: existsSync(join(D, 'log'))
        ? readFileSync(join(D, 'log'), 'utf8')
            .trim()
            .split('\n')
            .map((l) => JSON.parse(l))
        : [],
    };
  };
  const posts = (r: ReturnType<typeof run>): number => r.log.filter((q) => q.m === 'POST').length;
  it('Trockenlauf fragt niemanden; mit --pruefen wird nur gelesen', () => {
    const a = run(['--proben']);
    expect([a.code, a.log.length]).toEqual([0, 0]);
    expect(a.out).toContain('220 Zeichen');
    const b = run(['--proben', '--proxy', '--pruefen']);
    expect([b.code, posts(b)]).toEqual([0, 0]);
    expect(b.out).toContain('220 Credits');
  });
  it('ohne Auswahl, ohne Grenze, ueber der Grenze oder mit Aufpreis wird nichts gesendet', () => {
    for (const [args, stub] of [
      [['--proxy', '--send', '--max-chars', '9999'], {}],
      [['--proben', '--proxy', '--send'], {}],
      [['--proben', '--proxy', '--send', '--max-chars', '219'], {}],
      [['--proben', '--send', '--max-chars', '250'], {}],
      [['--proben', '--proxy', '--send', '--max-chars', '250'], { surcharge: 'kgb' }],
      [['--proben', '--proxy', '--send', '--max-chars', '250'], { mult: 2 }],
    ] as [string[], object][]) {
      const r = run(args, stub);
      expect([args.join(' '), r.code, posts(r)]).toEqual([args.join(' '), 1, 0]);
    }
  });
  it.skipIf(!hasFfmpeg())('Unterbrechung: Fertiges bleibt, der zweite Lauf bezahlt nur den Rest, der dritte nichts', () => {
    const go = ['--proben', '--proxy', '--send', '--max-chars', '250'],
      a = run(go, { failAt: 4 });
    expect([a.code, posts(a)]).toEqual([1, 4]);
    expect(a.out).toContain('Guthaben reicht nicht');
    // Antworttexte des Dienstes erscheinen nie im Protokoll, und dieses Programm sendet im Proxy-Modus keinen Schluessel
    expect(a.out).not.toContain('GEHEIM');
    expect(a.log.every((q) => !q.key && q.host === 'api.elevenlabs.io')).toBe(true);
    // Clip geloescht, Rohaufnahme da: wird neu bearbeitet, nicht neu bezahlt
    rmSync(join(D, 'voice', 'MISCHA_01.mp3'));
    const b = run(go);
    expect([b.code, posts(b)]).toEqual([0, 5]);
    const I = JSON.parse(readFileSync(join(D, 'voice.json'), 'utf8')).clips as Record<string, { dur: number }>;
    expect(Object.keys(I).sort()).toEqual([...G.proben].sort());
    for (const id of G.proben) {
      expect(statSync(join(D, 'voice', id + '.mp3')).size).toBeGreaterThan(5000);
      expect(I[id].dur).toBeGreaterThan(1.1);
      expect(I[id].dur).toBeLessThan(1.6);
    }
    const c = run(go);
    expect([c.code, c.log.filter((q) => q.m === 'POST').length]).toEqual([0, 0]);
    // Der Text geht unveraendert hinaus
    expect(b.log.filter((q) => q.body).every((q) => M.lines.some((l) => l.ru === q.body.text))).toBe(true);
  });
});
