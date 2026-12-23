"""Schritt 3 (Blender headless): Skelett + Haut + Kleidung zusammensetzen, optional Vorschau rendern, GLB exportieren.
blender -b --python 03_assemble.py -- <workdir> <name> <out.glb> [preview.png]"""
import bpy, sys, numpy as np, math
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; W, name, out = a[:3]; prev = a[3] if len(a) > 3 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
z = np.load(f'{W}/{name}_dressed.npz', allow_pickle=True); bones = [str(b) for b in z['bones']]; H, T, par = z['H'], z['T'], z['parent']
HEAD = {'head', 'eye_l', 'eye_r', 'teeth_u', 'teeth_l', 'tongue', 'cap', 'capband', 'visor', 'cockade', 'hat'}
arm = bpy.data.armatures.new('rig'); rig = bpy.data.objects.new(name, arm); bpy.context.scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT'); eb = []
for i, b in enumerate(bones):
    e = arm.edit_bones.new(b); e.head = Vector(H[i]); t = Vector(T[i]); e.tail = t if (t - e.head).length > .005 else e.head + Vector((0, 0, .03)); eb.append(e)
for i, p in enumerate(par):
    if p >= 0: eb[i].parent = eb[p]
bpy.ops.object.mode_set(mode='OBJECT')
parts = {}
for k in z.files:
    if '|' in k: p, f = k.split('|'); parts.setdefault(p, {})[f] = z[k]
groups = {}
for p, d in parts.items(): groups.setdefault(('H_' if p in HEAD else 'B_') + str(d['mat']), []).append((p, d))
rough = dict(skin=.55, cloth=.95, leather=.35, metal=.35, eye=.08, teeth=.3)
for g, L in groups.items():
    off = 0; V = []; F = []; N = []; UV = []; C = []; WT = []; M = {}
    hasm = any('m_scream' in d for _, d in L)
    for p, d in L:
        n = len(d['v']); V.append(d['v']); F.append(d['t'] + off); N.append(d['n']); UV.append(d['uv']); C.append(d['c']); WT.append(d['w']); off += n
        if hasm:
            for m in ('m_scream', 'm_grin', 'm_blink'): M.setdefault(m, []).append(d[m] if m in d else np.zeros((n, 3)))
    V, F, N, UV, C, WT = map(np.concatenate, (V, F, N, UV, C, WT)); me = bpy.data.meshes.new(g); me.from_pydata(V.tolist(), [], F.tolist()); me.update()
    lv = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', lv)
    u = me.uv_layers.new(name='uv'); u.data.foreach_set('uv', UV[lv].astype(np.float32).reshape(-1))
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.concatenate([C, np.ones((len(C), 1))], 1).astype(np.float32).reshape(-1))
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.normals_split_custom_set_from_vertices(N.tolist())
    mn = g[2:]; m = bpy.data.materials.get(mn) or bpy.data.materials.new(mn); m.use_nodes = True; bs = m.node_tree.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = rough[mn]; bs.inputs['Metallic'].default_value = 1.0 if mn == 'metal' else 0
    if not any(x.type == 'VERTEX_COLOR' for x in m.node_tree.nodes):
        vc = m.node_tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
        if mn == 'skin' and prev:
            im = m.node_tree.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(f'{W}/{name}_skin.png'); m.node_tree.links.new(im.outputs[0], bs.inputs['Base Color'])
        elif prev: m.node_tree.links.new(vc.outputs[0], bs.inputs['Base Color'])
    me.materials.append(m); o = bpy.data.objects.new(g, me); bpy.context.scene.collection.objects.link(o); o.parent = rig
    for i, b in enumerate(bones):
        idx = np.nonzero(WT[:, i] > .004)[0]
        if len(idx):
            vg = o.vertex_groups.new(name=b)
            for k in idx: vg.add([int(k)], float(WT[k, i]), 'REPLACE')
    if hasm:
        o.shape_key_add(name='Basis')
        for mn2, dl in M.items(): sk = o.shape_key_add(name=mn2[2:]); sk.data.foreach_set('co', (V + np.concatenate(dl)).astype(np.float32).reshape(-1))
    md = o.modifiers.new('arm', 'ARMATURE'); md.object = rig
if prev:
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 24; s.cycles.use_denoising = False; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.35, .4, .5, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .6
    l = bpy.data.lights.new('k', 'AREA'); l.energy = 160; l.size = 1.5; lo = bpy.data.objects.new('k', l); lo.location = (1.6, -2.4, 2.8); s.collection.objects.link(lo); lo.rotation_euler = (Vector((0, 0, 1.2)) - lo.location).to_track_quat('-Z', 'Y').to_euler()
    top = max(H[:, 2]) + .25; cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); s.camera = co
    import os
    for tag, loc, tgt, lens in (('full', (1.5, -4.2, 1.3), (0, 0, .95), 50), ('back', (-1.8, 4.0, 1.4), (0, 0, .95), 50), ('face', (.32, -.95, top - .1), (0, 0, top - .14), 60), ('scream', (.12, -.8, top - .16), (0, 0, top - .14), 60)):
        if tag == 'scream':
            for o in s.objects:
                if o.type == 'MESH' and o.data.shape_keys: o.data.shape_keys.key_blocks['scream'].value = 1
        co.location = loc; co.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); cam.lens = lens; s.render.resolution_x = 340; s.render.resolution_y = 560; s.render.filepath = prev.replace('.png', f'_{tag}.png'); bpy.ops.render.render(write_still=True)
    for o in s.objects:
        if o.type == 'MESH' and o.data.shape_keys: o.data.shape_keys.key_blocks['scream'].value = 0
    for o in [co, lo]: bpy.data.objects.remove(o)
    m = bpy.data.materials['skin']; [m.node_tree.nodes.remove(x) for x in list(m.node_tree.nodes) if x.type == 'TEX_IMAGE']
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_skins=True, export_morph=True, export_morph_normal=False, export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='EXPORT', export_image_format='NONE')
print('GLB', out)
