"""凌云桥 · 如意穿花。Run with Blender in background mode, from the project root."""
import bpy
import base64
import json
import math
import struct
from pathlib import Path
from math import cos, sin, pi

ROOT = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
palette = []
for name, rgba in [('羊脂白玉', (.82,.91,.82,1)), ('青玉', (.16,.46,.45,1)), ('错金', (.95,.65,.26,1))]:
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = rgba
    mat.roughness = .28
    mat.metallic = .63 if len(palette) == 2 else .02
    palette.append(mat)


def strand(name, pts, r, slot=0, loop=False, detail=1, spline='BEZIER'):
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions = '3D'
    curve.resolution_u = 4
    curve.twist_mode = 'MINIMUM'
    curve.bevel_depth = r
    curve.bevel_resolution = detail
    curve.use_fill_caps = not loop
    sp = curve.splines.new(spline)
    line = sp.bezier_points if spline == 'BEZIER' else sp.points
    line.add(len(pts)-1)
    for p, (x, z, y, scale) in zip(line, pts):
        if spline == 'BEZIER':
            p.co = (x,y,z)
            p.handle_left_type = p.handle_right_type = 'AUTO'
        else:
            p.co = (x,y,z,1.)
        p.radius = scale
    sp.use_cyclic_u = loop
    obj = bpy.data.objects.new(name, curve)
    scene.collection.objects.link(obj)
    curve.materials.append(palette[slot])


# Nested curls in two depths. Radii taper into the leaf terminals.
for s in [-1, 1]:
    def curl(name, rows, width, slot=0):
        strand(name, [(s*x, z, y, k) for x,z,y,k in rows], width, slot)
    curl('卷云 · 主茎', [
        (.816,.005,0,1.18),(.711,-.058,-.007,1.02),(.589,-.159,-.015,.89),
        (.462,-.18,0,1.03),(.344,-.09,.008,1.07),(.38,.013,0,.86),
        (.465,.009,-.01,.74),(.466,-.05,-.017,.57),(.432,-.047,-.014,.19)
    ],.036)
    curl('卷云 · 如意头', [
        (.199,-.146,0,1.1),(.305,-.177,-.008,.91),(.361,-.138,-.011,.9),
        (.505,.106,.01,1.03),(.618,.157,.009,1.04),(.684,.076,.006,.82),
        (.627,.01,.005,.78),(.579,.049,0,.64),(.619,.078,-.003,.22)
    ],.032)
    curl('如意 · 回首', [
        (.219,.058,.01,1.1),(.273,.15,0,.96),(.34,.179,-.011,1.08),
        (.402,.151,-.016,.94),(.38,.099,-.012,.7),(.341,.112,0,.32)
    ],.029)
    curl('叶 · 上', [
        (.795,.19,.002,1.05),(.706,.197,.006,.96),(.607,.157,.009,.71),
        (.482,.178,.01,.95),(.403,.23,0,.22)
    ],.027)
    curl('叶 · 下', [
        (.806,-.19,.004,1.12),(.699,-.186,.015,.81),(.586,-.135,.02,1.15),
        (.518,-.086,.016,.23)
    ],.025,1)
    curl('回环 · 玉扣', [(.766,-.233,0,1),(.705,-.122,-.014,.88),
        (.748,.047,-.009,1.08),(.712,.199,.004,.87),(.682,.24,0,.7)],.026)
    for k in [-1,1]:
        curl('金丝 · 叶脉', [
            (.781,-.016,k*.035,.15),(.64,-.115,k*.032,.96),
            (.518,-.176,k*.032,.93),(.401,-.15,k*.033,.65),(.345,-.09,k*.032,.11)
        ],.006,2)


def disc(r, depth, width, slot, count):
    strand('月轮', [(r*cos(a*2*pi/count),r*sin(a*2*pi/count),depth,1)
        for a in range(count)],width,slot,True,1,'POLY')


disc(.216,0,.036,0,40)
disc(.167,0,.014,1,36)
for k in [-1,1]:
    disc(.21,k*.035,.0075,2,40)
    disc(.058,k*.035,.011,2,24)
for i in range(8):
    a = i*pi/4
    def petal(x,z,y,k):
        return (x*cos(a)-z*sin(a),x*sin(a)+z*cos(a),y,k)
    # Paired semicircular ridges share a pointed outer tip.
    strand('宝相花', [petal(.037,0,0,.9),petal(.103,.033,-.006,1.02),
        petal(.17,0,0,.59),petal(.103,-.033,.006,1.02)],.016,0,True)
bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=.061)
gem = bpy.context.object
gem.name = '青玉蕊'
gem.data.materials.append(palette[1])
bpy.ops.object.shade_smooth()
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
payload = []
for slot, mat in enumerate(palette):
    pos, idx = bytearray(), bytearray()
    for ob in scene.objects:
        if ob.active_material != mat:
            continue
        current = ob.evaluated_get(dg)
        mesh = current.to_mesh()
        mesh.calc_loop_triangles()
        first = len(pos)//9
        for vertex in mesh.vertices:
            x,y,z = vertex.co
            i,j,k = vertex.normal
            pos.extend(struct.pack('<hhhbbb',round(x*24000),round(z*24000),round(-y*24000),
                                   round(i*127),round(k*127),round(-j*127)))
        for tri in mesh.loop_triangles:
            idx.extend(struct.pack('<3H',*(first+i for i in tri.vertices)))
        current.to_mesh_clear()
    print(mat.name, len(pos)//9, 'vertices,', len(idx)//6, 'triangles')
    payload.append([len(pos)//9,base64.b64encode(pos+idx).decode('ascii')])
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'sculpture/yubi.blend'),compress=True)
runtime = (ROOT/'sculpture/openwork.js').read_text(encoding='utf-8')
(ROOT/'dist/yubi.js').write_text(runtime.replace('/*MODEL*/[]',json.dumps(payload,separators=(',',':'))),encoding='utf-8')

