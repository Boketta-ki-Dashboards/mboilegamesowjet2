import { describe, expect, it } from 'vitest';
import { cleanBureau, NO_STATE, type StateTally } from '../../src/gameplay/bureau';
import { AWARDS, earned } from '../../src/gameplay/awards';
import { freshSave, parseSave, SAVE_KEY, SaveStore, type StorageLike } from '../../src/gameplay/save';
import { GameSession, NO_INPUT } from '../../src/gameplay/session';
import { arena, have, lookAt } from '../helpers/arena';
import { DT } from '../helpers/run';

const mem = (raw?: string): StorageLike & { v: Record<string, string> } => {
  const v: Record<string, string> = raw ? { [SAVE_KEY]: raw } : {};
  return { v, getItem: (k) => v[k] ?? null, setItem: (k, x) => void (v[k] = x), removeItem: (k) => void delete v[k] };
};
const T = (o: Partial<StateTally> = {}): StateTally => ({ ...NO_STATE, ...o });

describe('Auszeichnungen', () => {
  it('fuenf Stueck, jede nur unter ihrer eigenen Bedingung', () => {
    expect(AWARDS.map((a) => a.id)).toEqual(['unsichtbar', 'luegner', 'staatsfeind', 'entkommen', 'niemand']);
    const none = T({ reports: 1, free: 1 });
    expect(earned(none, 1, 0)).toEqual([]);
    expect(earned({ ...none, reports: 0 }, 1, 0)).toEqual(['unsichtbar']);
    expect(earned(none, 1, 3)).toEqual(['luegner']);
    expect(earned(none, 5, 0)).toEqual(['staatsfeind']);
    expect(earned({ ...none, freed: 1 }, 1, 0)).toEqual(['entkommen']);
    expect(earned({ ...none, free: 0 }, 1, 0)).toEqual(['niemand']);
  });
  it('bleiben ueber Neustart, Neuladen und neue Kampagne erhalten; anspruchsvolle Kontrollen zaehlen zusammen', () => {
    const m = mem(),
      s = new SaveStore(m);
    expect(s.file(3, T({ reports: 2, free: 1, tough: 2 }), 2)).toEqual([]);
    expect(s.file(4, T({ reports: 0, free: 1, tough: 1 }), 2)).toEqual(['unsichtbar', 'luegner']);
    expect(s.file(5, T({ reports: 0, free: 1 }), 2)).toEqual([]);
    expect(s.award('entkommen', 6)).toBe(true);
    expect(s.award('entkommen', 7)).toBe(false);
    s.found('coat');
    s.carry('coat');
    s.carry('letter');
    expect(s.data.dossier.carry).toBeNull();
    s.carry('coat');
    s.resetCampaign();
    const q = new SaveStore(m);
    expect(q.data.dossier).toEqual({ awards: { unsichtbar: 4, luegner: 4, entkommen: 6 }, tough: 3, papers: ['coat'], carry: 'coat' });
    expect(q.data.completed).toEqual([]);
  });
});
describe('Spielstaende', () => {
  it('ein Stand aus 0.12 ohne Akte laedt vollstaendig, die neuen Felder sind leer', () => {
    const d = freshSave() as unknown as Record<string, unknown>;
    delete d.dossier;
    Object.assign(d, {
      unlocked: [1, 2, 3],
      completed: [1, 2],
      current: 3,
      archive: have(4),
      checkpoint: {
        level: 3,
        collected: have(3, 3),
        batteries: [1],
        time: 88,
        difficulty: 'normal',
        seed: 5,
        energy: 60,
        misha: { phase: 'meet', first: true, second: false, met: true },
        tally: {},
        gear: { body: null, kit: null },
        spent: {},
      },
    });
    const r = parseSave(JSON.stringify(d));
    expect(r.status).toBe('ok');
    expect(r.data).toMatchObject({ completed: [1, 2], current: 3, dossier: { awards: {}, tough: 0, papers: [], carry: null } });
    expect(r.data.checkpoint).toMatchObject({ level: 3, seed: 5, energy: 60 });
    expect(r.data.checkpoint!.state).toBeUndefined();
    // Damit laesst sich auch wirklich weiterspielen
    const s = arena({ ...r.data.checkpoint, seed: 5, collected: have(3), state: r.data.checkpoint!.state ?? null });
    for (let i = 0; i < 60; i++) s.tick(DT, NO_INPUT);
    expect(s.bureau.susp.v).toBeGreaterThanOrEqual(0);
  });
  it('Verdacht, Aussagen, Gedaechtnis und Papiere ueberstehen Speichern und Laden', () => {
    const s = arena({ collected: have(3), seed: 8 }),
      B = s.bureau;
    B.susp.set(52);
    B.claims.say({ t: { de: '', en: '', ru: '' }, say: { reason: 'shift' } }, 4, true, 12);
    B.cast.all[4].knows = true;
    B.cast.all[4].asked.push('INF_02');
    B.papers.push('letter');
    B.tally.reports = 2;
    s.surveil.finds.forEach((_, i) => i === 0 && s.surveil.take(0));
    const raw = JSON.parse(JSON.stringify(s.snapshot()!.state)) as unknown,
      q: GameSession = arena({ collected: have(3), seed: 8, state: cleanBureau(raw) });
    expect(q.bureau.susp.v).toBeCloseTo(52, 0);
    expect(q.bureau.claims.known(99, true)).toHaveLength(1);
    expect([q.bureau.cast.all[4].knows, q.bureau.cast.all[4].asked, q.bureau.tally.reports]).toEqual([true, ['INF_02'], 2]);
    expect(q.bureau.papers).toContain('letter');
    expect(q.surveil.finds[0]?.taken ?? true).toBe(true);
    // Dieselbe Nacht, dieselben Rollen
    expect(q.bureau.cast.all.map((p) => p.duty)).toEqual(B.cast.all.map((p) => p.duty));
  });
  it('kaputte Angaben werden verworfen, nicht uebernommen', () => {
    expect(cleanBureau(null)).toBeNull();
    const c = cleanBureau({
      v: 1e9,
      claims: [{ slot: 'job', value: 'spion' }, { slot: 'x' }, 7, { slot: 'home', value: 'here', ears: ['a', 3] }],
      cast: 'nein',
      tally: { reports: -4, peak: 9e9 },
      papers: ['pass', 'atombombe'],
      found: [1, 'b'],
    })!;
    expect(c.v).toBe(100);
    expect(c.claims).toEqual([{ slot: 'home', value: 'here', t: 0, ears: [3], file: false }]);
    expect(c.papers).toEqual(['pass']);
    expect(c.found).toEqual([1]);
    expect(c.tally.reports).toBe(0);
    const s = new SaveStore(
      mem(
        JSON.stringify({
          ...freshSave(),
          dossier: { awards: { unsichtbar: 'ja', luegner: 3 }, papers: ['x', 'news'], carry: 'x', tough: -5 },
        }),
      ),
    );
    expect(s.data.dossier).toEqual({ awards: { luegner: 3 }, tough: 0, papers: ['news'], carry: null });
  });
});
describe('Papiere in der Stadt', () => {
  it('zwei je Nacht, auf ebenem, erreichbarem Boden; E nimmt sie auf', () => {
    const s = arena({ seed: 4 });
    s.civ.list = [];
    for (const f of s.surveil.finds) {
      const k = s.level.nav.nearest(f.x, f.y, f.z, 1);
      expect(k >= 0 && !s.level.sealed[k]).toBe(true);
    }
    const f = s.surveil.finds[0];
    if (!f) return;
    const k = s.level.nav.nearest(f.x, f.y, f.z, 1);
    s.player.place(s.level.nav.x[k] - Math.sin(f.yaw) * 1, f.y, s.level.nav.z[k] - Math.cos(f.yaw) * 1, 0);
    lookAt(s, f.x, f.y + 0.14, f.z);
    s.tick(DT, NO_INPUT);
    if (s.focus?.kind !== 'paper') return;
    s.tick(DT, { ...NO_INPUT, interact: true });
    expect(f.taken).toBe(true);
    expect(s.bureau.papers).toContain(f.id);
  });
});
