// Schritt 7: Modelle fuer die Laufzeit optimieren (Vereinfachung, 512er WebP, Meshopt).
// node 07_models.mjs <ph/mod-ordner> <workdir> <public/assets> [figuren]   (figuren: nur Charaktere und Statue Lenin)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, textureCompress, reorder, quantize, join, flatten } from '@gltf-transform/functions';
import { EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
const [src, work, out, only] = process.argv.slice(2);
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const PROPS = {
  Barrel_01: 700,
  GreenChair_01: 1600,
  Shelf_01: 200,
  Television_01: 1200,
  WoodenTable_01: 900,
  bench_vice_01: 1200,
  covered_car: 3500,
  old_drill_press: 3000,
  hand_truck: 1800,
  hanging_industrial_lamp: 1200,
  lifebuoy: 1000,
  marble_bust_01: 3500,
  metal_jug: 900,
  metal_office_desk: 1600,
  metal_trash_can: 1600,
  ocean_buoy: 2500,
  old_bed_frame: 3000,
  old_military_crate: 1600,
  old_tyre: 900,
  painted_wooden_bench: 600,
  painted_wooden_cabinet: 1500,
  painted_wooden_chair_01: 700,
  power_box_01: 1500,
  russian_food_cans_01: 1200,
  sofa_02: 2200,
  steel_frame_shelves_01: 1400,
  utility_box_01: 1200,
  wall_clock: 900,
  wooden_bookshelf_worn: 1800,
  wooden_crate_01: 1400,
  wooden_ladder: 1500,
  vintage_radio_transceiver: 4000,
  CashRegister_01: 2200,
  rusted_spade_01: 900,
};
// Manche Quellen sind in Zentimetern oder Dezimetern angelegt. Das Stahlregal war dadurch 21 m statt 2,1 m hoch.
const SCALE = { steel_frame_shelves_01: 0.1 };
function rescale(doc, k) {
  for (const n of doc
    .getRoot()
    .listScenes()
    .flatMap((s) => s.listChildren())) {
    n.setTranslation(n.getTranslation().map((v) => v * k));
    n.setScale(n.getScale().map((v) => v * k));
  }
}
const tris = (d) =>
  d
    .getRoot()
    .listMeshes()
    .flatMap((m) => m.listPrimitives())
    .reduce((a, p) => a + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0);
async function finish(doc, file, tex) {
  if (tex) await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [tex, tex], quality: 76 }));
  await doc.transform(
    dedup(),
    prune(),
    reorder({ encoder: MeshoptEncoder }),
    quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 }),
  );
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  await io.write(file, doc);
  return fs.statSync(file).size;
}
fs.mkdirSync(`${out}/models/props`, { recursive: true });
fs.mkdirSync(`${out}/models/statues`, { recursive: true });
fs.mkdirSync(`${out}/characters`, { recursive: true });
let total = 0;
for (const [m, target] of only ? [] : Object.entries(PROPS)) {
  const doc = await io.read(path.join(src, m, `${m}.gltf`));
  const before = tris(doc);
  await doc.transform(flatten(), join(), weld());
  const ratio = Math.min(1, target / before);
  if (ratio < 0.98) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.02 }));
  if (SCALE[m]) rescale(doc, SCALE[m]);
  const s = await finish(doc, `${out}/models/props/${m}.glb`, 512);
  total += s;
  console.log(m, before | 0, '->', tris(doc) | 0, (s / 1024) | 0, 'KB');
}
for (const f of only ? ['lenin.glb'] : fs.readdirSync(`${work}/statues`)) {
  const doc = await io.read(`${work}/statues/${f}`);
  const s = await finish(doc, `${out}/models/statues/${f}`);
  total += s;
  console.log(f, tris(doc) | 0, (s / 1024) | 0, 'KB');
}
// Bewohner stehen meist weit weg: Gesichter und Handschuhe werden stark vereinfacht
const CHARS = { militia: 0, citizen: 0, ghost: 0, man: 11500, woman: 11500, worker: 10500, miner_npc: 11000, misha: 17000 };
for (const [n, target] of Object.entries(CHARS)) {
  const doc = await io.read(`${work}/${n}.glb`);
  if (target) await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: target / tris(doc), error: 0.004 }));
  const s = await finish(doc, `${out}/characters/${n}.glb`);
  total += s;
  console.log(
    n,
    tris(doc) | 0,
    (s / 1024) | 0,
    'KB',
    doc
      .getRoot()
      .listMeshes()
      .map((x) => x.getName())
      .join(','),
  );
}
console.log('TOTAL', (total / 1024) | 0, 'KB');
