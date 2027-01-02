// Schritt 14a: Skelett, Kopf und Haende aus dem fertigen Buerger lesen (Ruhehaltung, Blender-Achsen: z oben, Blick nach -y).
// node 14_agent_extract.mjs <man.glb> <out.json>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';
import fs from 'node:fs';
const [src, out] = process.argv.slice(2);
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }),
  doc = await io.read(src),
  J = doc.getRoot().listSkins()[0].listJoints(),
  world = J.map((n) => new THREE.Matrix4().fromArray(n.getWorldMatrix())),
  // Jedes Teil ist einzeln quantisiert und hat deshalb eigene Bindematrizen
  bind = (n) =>
    world[0]
      .clone()
      .multiply(new THREE.Matrix4().fromArray(n.getSkin().getInverseBindMatrices().getElement(n.getSkin().listJoints().indexOf(J[0]), [])));
const parts = [];
for (const n of doc.getRoot().listNodes()) {
  const m = n.getMesh();
  if (!m) continue;
  const D = bind(n),
    map = n
      .getSkin()
      .listJoints()
      .map((j) => J.indexOf(j));
  for (const p of m.listPrimitives()) {
    const A = (k) => p.getAttribute(k),
      P = A('POSITION'),
      N = A('NORMAL'),
      C = A('COLOR_0'),
      JJ = A('JOINTS_0'),
      WW = A('WEIGHTS_0'),
      U = A('TEXCOORD_0'),
      o = {
        node: n.getName(),
        mat: p.getMaterial()?.getName(),
        uv: U ? [] : null,
        v: [],
        n: [],
        c: [],
        j: [],
        w: [],
        t: Array.from(p.getIndices().getArray()),
      };
    for (let i = 0; i < P.getCount(); i++) {
      const v = new THREE.Vector3(...P.getElement(i, [])).applyMatrix4(D),
        q = new THREE.Vector3(...N.getElement(i, [])).transformDirection(D);
      o.v.push([v.x, -v.z, v.y]);
      o.n.push([q.x, -q.z, q.y]);
      o.c.push(C ? C.getElement(i, []).slice(0, 3) : [1, 1, 1]);
      if (U) o.uv.push(U.getElement(i, []));
      o.j.push(JJ.getElement(i, []).map((k) => map[k]));
      o.w.push(WW.getElement(i, []));
    }
    parts.push(o);
  }
}
const bones = J.map((n, i) => {
  const v = new THREE.Vector3().setFromMatrixPosition(world[i]);
  return { name: n.getName(), h: [v.x, -v.z, v.y], parent: J.indexOf(n.getParentNode()) };
});
fs.writeFileSync(out, JSON.stringify({ bones, parts }));
for (const p of parts)
  console.log(
    p.node,
    p.mat,
    p.v.length,
    p.t.length / 3,
    'z',
    Math.min(...p.v.map((v) => v[2])).toFixed(2),
    Math.max(...p.v.map((v) => v[2])).toFixed(2),
  );
console.log(bones.map((b) => `${b.name}:${b.h.map((v) => v.toFixed(2))}`).join(' '));
