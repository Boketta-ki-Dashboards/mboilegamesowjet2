/**
 * Prueft die 45 Alltagsszenen aus story/everyday.ts: Steht jeder dort, wo er stehen soll, im Freien und mit Sicht auf die anderen?
 * Findet jedes Fahrzeug eine freie Spur? Aufruf: npx tsx tools/life-check.ts [stadt ...]
 */
import { entry } from '../src/levels';
import { buildLevel } from '../src/levels/types';
import { Frame } from '../src/world/builder';
import { EVERYDAY } from '../src/story/everyday';
import { GameSession } from '../src/gameplay/session';

let bad = 0;
const arg = process.argv.slice(2).map(Number);
for (let n = 1; n <= 18; n++) {
  if (arg.length && !arg.includes(n)) continue;
  const L = buildLevel(await entry(n)!.load()),
    { b, nav: N } = L,
    s = new GameSession(L, { seed: 1 });
  /** Wie viele Punkte einer Szene in diesem Rahmen frei liegen */
  const fit = (id: string, f: Frame): [number, number, string[]] => {
    const q = EVERYDAY.find((v) => v.id === id)!,
      P: [number, number][] = [
        ...q.cast.map((c) => c.p),
        ...q.cast.flatMap((c) => c.do.flatMap((d) => (d[0] === 'go' ? [[d[1], d[2]] as [number, number]] : []))),
        ...(q.things ?? []).filter((t) => t[2] > 2).map((t) => [t[1], t[2]] as [number, number]),
      ],
      miss: string[] = [];
    for (const [x, z] of P) {
      const px = f.px(x, z),
        pz = f.pz(x, z),
        k = N.nearest(px, f.y + 0.2, pz, 0.95),
        eye = f.y + 1.3;
      if (k < 0 || N.zone[k] || L.sealed[k] || !b.col.los(f.px(-1.2, 1.1), eye, f.pz(-1.2, 1.1), px, eye, pz)) miss.push(`${x}/${z}`);
    }
    return [P.length - miss.length, P.length, miss];
  };
  for (const q of EVERYDAY.filter((v) => v.city === n)) {
    if (q.at === 'road') {
      let ok = 0,
        all = 0;
      for (let i = 97; i < N.size && all < 60; i += Math.floor(N.size / 61)) {
        if (N.zone[i] || L.sealed[i]) continue;
        all++;
        s.player.place(N.x[i], N.y[i], N.z[i], 0);
        s.everyday.clear();
        if (s.everyday.begin(q) && (q.at !== 'road' || s.everyday.settle())) ok++;
      }
      console.log(`${n} ${q.id}: Fahrzeug kommt von ${ok} von ${all} Standorten aus`);
      if (ok < 3) bad++;
      continue;
    }
    const F: [string, Frame][] = [];
    if (typeof q.at !== 'string') F.push(['fest', new Frame(q.at[0], b.baseH(q.at[0], q.at[1]), q.at[1], q.at[2])]);
    else if (q.at === 'car')
      b.cars.forEach((c, i) =>
        [1, -1].forEach((e) =>
          F.push([
            `Wagen ${i}${e > 0 ? '+' : '-'}`,
            new Frame(
              c.x + Math.cos(c.yaw) * e * (c.L / 2 + 0.1),
              b.baseH(c.x, c.z),
              c.z - Math.sin(c.yaw) * e * (c.L / 2 + 0.1),
              c.yaw + (e * Math.PI) / 2,
            ),
          ]),
        ),
      );
    else if (q.at === 'phone')
      b.spots
        .filter((v) => v.kind === 'phone' && !v.zone)
        .forEach((v, i) =>
          [0, 1, 2, 3].forEach((k) => F.push([`Zelle ${i}/${k}`, new Frame(v.x, b.baseH(v.x, v.z), v.z, (k * Math.PI) / 2)])),
        );
    else
      for (const [i, P] of b.places.entries())
        for (const e of [1, -1]) {
          const yaw = P.yaw + (e > 0 ? 0 : Math.PI);
          F.push([(e > 0 ? 'front' : 'back') + i, new Frame(P.x + (Math.sin(yaw) * P.d) / 2, P.y, P.z + (Math.cos(yaw) * P.d) / 2, yaw)]);
        }
    const R = F.map(([k, f]) => [k, ...fit(q.id, f)] as const),
      mine = R.filter((r) => typeof q.at !== 'string' || q.at === 'car' || q.at === 'phone' || r[0] === q.at),
      best = mine.sort((a, c) => c[1] / c[2] - a[1] / a[2])[0],
      ok = best && best[1] === best[2];
    if (!ok) bad++;
    console.log(
      `${n} ${q.id}: ${ok ? 'passt' : 'PASST NICHT'} (${best?.[0]} ${best?.[1]}/${best?.[2]} ${best?.[3].join(' ')})${
        ok
          ? ''
          : ' | ' +
            R.map((r) => `${r[0]} ${r[1]}/${r[2]}`)
              .slice(0, 8)
              .join(', ')
      }`,
    );
  }
  s.dispose();
}
console.log(bad ? `${bad} offen` : 'alle Szenen haben Platz');
