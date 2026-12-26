// Schritt 14c: Ermittler auf das vorhandene Skelett setzen, quantisieren und packen.
// node 16_agent_glb.mjs <man.glb> <agent.json> <agent.glb>
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, reorder, quantize, meshopt } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import * as THREE from 'three';
import fs from 'node:fs';
const [src, json, out] = process.argv.slice(2);
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }),
  doc = await io.read(src),
  root = doc.getRoot(),
  J = root.listSkins()[0].listJoints(),
  parts = JSON.parse(fs.readFileSync(json, 'utf8')),
  buf = root.listBuffers()[0];
// Alte Kleidung weg, Skelett bleibt
let parent = null;
for (const n of root.listNodes())
  if (n.getMesh()) {
    parent = n.getParentNode();
    n.dispose();
  }
for (const o of [...root.listMeshes(), ...root.listSkins(), ...root.listMaterials()]) o.dispose();
const scene = root.listScenes()[0],
  skin = doc.createSkin('rig'),
  inv = new Float32Array(J.length * 16);
J.forEach((n, i) => {
  skin.addJoint(n);
  new THREE.Matrix4()
    .fromArray(n.getWorldMatrix())
    .invert()
    .toArray(inv, i * 16);
});
skin.setInverseBindMatrices(doc.createAccessor().setType('MAT4').setArray(inv).setBuffer(buf));
const mats = {},
  mat = (k) => (mats[k] ??= doc.createMaterial(k)),
  groups = {
    B_cloth: ['coat', 'suit', 'shirt', 'tie', 'trousers'],
    B_leather: ['shoes', ...Object.keys(parts).filter((k) => k.startsWith('glove'))],
    H_skin: ['head'],
    H_eye: ['eyes'],
    H_hat0: ['hat0'],
    H_hat1: ['hat1'],
    H_hat2: ['hat2'],
    P_case: ['case'],
  };
for (const [name, L] of Object.entries(groups)) {
  const V = [],
    N = [],
    C = [],
    JJ = [],
    WW = [],
    I = [];
  for (const k of L) {
    const p = parts[k],
      o = V.length / 3;
    for (const [x, y, z] of p.v) V.push(x, z, -y);
    for (const [x, y, z] of p.n) N.push(x, z, -y);
    p.c.forEach((c) => C.push(...c, 1));
    p.j.forEach((q) => JJ.push(...q));
    p.w.forEach((q) => WW.push(...q));
    p.t.forEach((t) => I.push(t + o));
  }
  const acc = (t, a) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf),
    q = doc
      .createPrimitive()
      .setAttribute('POSITION', acc('VEC3', new Float32Array(V)))
      .setAttribute('NORMAL', acc('VEC3', new Float32Array(N)))
      .setAttribute('COLOR_0', acc('VEC4', new Float32Array(C)))
      .setIndices(acc('SCALAR', new Uint32Array(I)))
      .setMaterial(mat(parts[L[0]].mat)),
    n = doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(q));
  if (name !== 'P_case') {
    q.setAttribute('JOINTS_0', acc('VEC4', new Uint8Array(JJ))).setAttribute('WEIGHTS_0', acc('VEC4', new Float32Array(WW)));
    n.setSkin(skin);
  }
  if (parent && 'addChild' in parent) parent.addChild(n);
  else scene.addChild(n);
}
await doc.transform(
  dedup(),
  prune({ keepLeaves: true }),
  reorder({ encoder: MeshoptEncoder }),
  quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8, quantizeWeight: 8, quantizationVolume: 'mesh' }),
  meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
);
await io.write(out, doc);
console.log(
  out,
  (fs.statSync(out).size / 1024).toFixed(0),
  'kB',
  root
    .listNodes()
    .filter((n) => n.getMesh())
    .map((n) => n.getName())
    .join(' '),
  root.listNodes().length,
);
