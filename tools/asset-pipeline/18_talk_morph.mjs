// Schritt 16: Mundbewegung. Uebertraegt das Oeffnen des Mundes vom vollstaendigen Kopf (citizen.glb, Form "scream") auf die
// vereinfachten Koepfe der uebrigen Figuren, ohne Augen und Brauen. Alle Koepfe stammen aus demselben Grundmodell.
// node tools/asset-pipeline/18_talk_morph.mjs [public/assets/characters]
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import * as THREE from 'three';
import { statSync } from 'node:fs';

const D = process.argv[2] ?? 'public/assets/characters';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
/** Kopfhaut samt Umrechnung aus dem gepackten Raum in Meter (Ruhehaltung) */
function face(doc) {
  const R = doc.getRoot(),
    n =
      R.listNodes().find((q) => q.getMesh() && q.getName().startsWith('H_skin')) ??
      R.listNodes().find((q) => q.getMesh()?.getName().startsWith('H_skin')),
    s = n.getSkin(),
    J = s.listJoints(),
    k = J.findIndex((j) => j.getName() === 'head'),
    M = new THREE.Matrix4()
      .fromArray(J[k].getWorldMatrix())
      .multiply(new THREE.Matrix4().fromArray(s.getInverseBindMatrices().getElement(k, [])));
  const p = n.getMesh().listPrimitives()[0],
    a = p.getAttribute('POSITION'),
    V = Array.from({ length: a.getCount() }, (_, i) => new THREE.Vector3().fromArray(a.getElement(i, [])).applyMatrix4(M));
  const nA = p.getAttribute('NORMAL'),
    nM = new THREE.Matrix3().getNormalMatrix(M),
    Nn = V.map((_, i) => new THREE.Vector3().fromArray(nA.getElement(i, [])).applyMatrix3(nM).normalize());
  return { p, a, M, V, Nn, box: new THREE.Box3().setFromPoints(V) };
}
const src = face(await io.read(`${D}/citizen.glb`)),
  T = src.p.listTargets().find((t) => t.getName() === 'scream') ?? src.p.listTargets()[0],
  dA = T.getAttribute('POSITION'),
  lin = new THREE.Matrix3().setFromMatrix4(src.M),
  dV = src.V.map((_, i) => new THREE.Vector3().fromArray(dA.getElement(i, [])).applyMatrix3(lin)),
  size = src.box.getSize(new THREE.Vector3());
// Nur Unterkiefer und Lippen: unterhalb der Nase voll, an den Augen nichts
const h = (v) => (v.y - src.box.min.y) / size.y,
  down = dV.reduce((m, d, i) => (d.y < m.d ? { d: d.y, i } : m), { d: 0, i: 0 });
console.log('groesste Bewegung', (down.d * 1000).toFixed(1), 'mm auf Hoehe', h(src.V[down.i]).toFixed(2), 'des Kopfes');
for (const n of ['man', 'woman', 'worker', 'miner_npc', 'misha', 'agent']) {
  const file = `${D}/${n}.glb`,
    was = statSync(file).size,
    doc = await io.read(file),
    q = face(doc),
    s = q.box.getSize(new THREE.Vector3()),
    inv = new THREE.Matrix3().setFromMatrix4(q.M).invert(),
    out = new Int16Array(q.V.length * 3),
    // Je Achse Massstab und Verschiebung; Start: gleiche Huelle, dann am Gesicht nachgefuehrt (Nase, Lippen, Kinn)
    sc = size.clone().divide(s),
    of = src.box.min.clone().sub(q.box.min.clone().multiply(sc)),
    fit = (v) => v.clone().multiply(sc).add(of),
    // nur bei der Frau: Ober- und Unterlippe liegen dicht beieinander, die Flaechenrichtung hilft beim Trennen
    turn = n === 'woman' ? 0.0045 ** 2 : 0,
    near = (w, nn, k, lim) => {
      const N = [];
      src.V.forEach((u, i) => {
        if (nn.dot(src.Nn[i]) < lim) return;
        const d = u.distanceToSquared(w) + (1 - nn.dot(src.Nn[i])) * turn;
        if (N.length < k || d < N[N.length - 1][0]) {
          N.push([d, i]);
          N.sort((a, b) => a[0] - b[0]);
          N.length = Math.min(k, N.length);
        }
      });
      return N;
    };
  const front = q.V.map((v, i) => [v, q.Nn[i]]).filter(([v, m]) => m.z > 0.2 && h(fit(v)) > 0.15 && h(fit(v)) < 0.75);
  for (let it = 0; it < 25 && n === 'woman'; it++) {
    const P = front.map(([v, m]) => [v, src.V[near(fit(v), m, 1, 0.5)[0]?.[1] ?? 0]]);
    for (const x of ['x', 'y', 'z']) {
      const A = P.reduce((a, [v]) => a + v[x], 0) / P.length,
        B = P.reduce((a, [, u]) => a + u[x], 0) / P.length,
        k = P.reduce((a, [v, u]) => a + (v[x] - A) * (u[x] - B), 0) / P.reduce((a, [v]) => a + (v[x] - A) ** 2, 0);
      sc[x] = k;
      of[x] = B - k * A;
    }
  }
  for (const t of q.p.listTargets())
    if (t.getName() === 'talk') {
      t.getAttribute('POSITION').dispose();
      t.dispose();
    }
  let far = 0,
    top = 0;
  const move = q.V.map(() => new THREE.Vector3());
  q.V.forEach((v, i) => {
    // Frau: Die eine Lippenhaelfte trennt sich sauber, die andere folgt ihr spiegelbildlich
    const w = fit(v),
      nn = q.Nn[i].clone(),
      flip = n === 'woman' && w.x > 0;
    if (flip) {
      w.x *= -1;
      nn.x *= -1;
    }
    const N = near(w, nn, 3, -2);
    if (!N.length) return;
    far = Math.max(far, Math.sqrt(N[0][0]));
    const o = new THREE.Vector3();
    let g = 0;
    for (const [d, k] of N) {
      const c = 1 / (d + 1e-9),
        y = h(src.V[k]);
      o.addScaledVector(dV[k], c * (1 - THREE.MathUtils.smoothstep(y, 0.42, 0.52)));
      g += c;
    }
    o.divideScalar(g).divide(sc);
    if (flip) o.x *= -1;
    // Ihr Mundinneres ist hautfarben: kleiner oeffnen
    if (n === 'woman') o.multiplyScalar(0.65);
    move[i].copy(o);
  });
  // Einzelne Lippenpunkte, die gegen alle Nachbarn laufen, folgen deren Mehrheit
  const I = q.p.getIndices().getArray(),
    nb = q.V.map(() => new Set());
  for (let k = 0; k < I.length; k += 3)
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [2, 0],
    ]) {
      nb[I[k + a]].add(I[k + b]);
      nb[I[k + b]].add(I[k + a]);
    }
  const mid = (L) => L.sort((a, b) => a - b)[L.length >> 1] ?? 0;
  if (n === 'woman')
    for (let it = 0; it < 2; it++) {
      const was = move.map((v) => v.clone());
      move.forEach((v, i) => {
        const L = [i, ...nb[i]];
        for (const x of ['x', 'y', 'z']) v[x] = mid(L.map((k) => was[k][x]));
      });
    }
  move.forEach((o, i) => {
    top = Math.max(top, o.length());
    o.applyMatrix3(inv);
    out.set(
      [o.x, o.y, o.z].map((x) => Math.max(-32767, Math.min(32767, Math.round(x * 32767)))),
      i * 3,
    );
  });
  const buf = doc.getRoot().listBuffers()[0],
    m = doc
      .getRoot()
      .listMeshes()
      .find((x) => x.listPrimitives().includes(q.p));
  q.p.addTarget(
    doc
      .createPrimitiveTarget('talk')
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(out).setNormalized(true).setBuffer(buf)),
  );
  m.setExtras({ ...m.getExtras(), targetNames: ['talk'] }).setWeights([0]);
  await io.write(file, doc);
  console.log(
    n.padEnd(10),
    q.V.length,
    'Punkte, Abstand hoechstens',
    (far * 1000).toFixed(1),
    'mm, Bewegung',
    (top * 1000).toFixed(1),
    'mm,',
    was,
    '->',
    statSync(file).size,
    'Byte',
  );
}
