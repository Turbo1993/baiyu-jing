"""白玉京 · 归云。Generate a smooth, projected-UV head in Blender, then pack its
editable surface into the offline WebGL asset. Coordinates in the sculpture are
metres. The rig's local forward vector is -Z, +Y points towards the crown.
Run with Blender -b --factory-startup --python sculpture/swordsman.py
"""
import bpy
import base64
import math
import struct
from pathlib import Path

home = Path(__file__).resolve().parent
out = home.parent / "dist"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
# Landmarks in original albedo pixels. Half breadth, facial plane and rear
# profile in mm. The mandibular angle sits behind and above the chin.
profiles = [
 (231,  1,  -1,  -2),(253, 35,  42,  46),(277,49,64,68),
 (314, 63,  77,  83),(352, 71,  85,  96),(405,74,89.8,101),
 (468, 74, 94.8, 100),(512,73.3,98.3,98),(544,72.4,99.1,96),
 (568, 72.0, 94.8,92),(608,70.8,94,92),(651,67,92.7,82),
 (694, 63.2,93.6,67),(738,57.4,98.2,43),(769,53.8,95.2,14),
 (786, 50.7,93.0,-4),(809,43.4,91.9,-20),(833,34.1,93.6,-33.7),
 (854, 24.4,92.7,-45.3),(867,17.3,89.5,-57.1),(875,9.3,85.2,-68.3),
 (878, 3.2,82.3,-76),(879,.4,80,-79.5)
]
def interp(y,j):
    i=0
    while i<len(profiles)-2 and y>profiles[i+1][0]:
        i+=1
    a,b=profiles[i:i+2]
    p,q=profiles[max(i-1,0)],profiles[min(i+2,len(profiles)-1)]
    t=(y-a[0])/(b[0]-a[0])
    da=(b[j]-p[j])/(b[0]-p[0])*(b[0]-a[0])
    db=(q[j]-a[j])/(q[0]-a[0])*(b[0]-a[0])
    return (1-t)**2*((1+2*t)*a[j]+t*da)+t*t*((3-2*t)*b[j]+(t-1)*db)
def bump(x,y,sx,sy):
    return math.exp(-((x/sx)**2+(y/sy)**2))
def volumes(x,y):
    # K and philtrum columns, zygomatic arch, orbital pocket, brow ridge,
    # cornea, tear trough, septum, alar wings, Cupid's bow and lower lip.
    t=abs(x)
    return (
       3.7*bump(t-39,y-630,19,54)-1.35*bump(t-47,y-698,12,60)
       -6.7*bump(t-31,y-563,21,32)+3.1*bump(t-28,y-547+.47*t,21,18)
       +4.0*bump(t-32,y-567,12.6,16)-1.24*bump(t-24,y-592,12,11)
       +.95*bump(t-31,y-553+.07*t,14,4.6)
       +4.83*bump(t,y-600,11.2,68)+15.6*bump(t,y-657,9.8,55)
       +9.3*bump(t,y-683,10.2,22.4)+6.1*bump(t-10.2,y-689,4.4,16)
       -3.7*bump(t-7.8,y-702,3.4,6.9)+3.3*bump(t,y-700,4.5,14)+1.71*bump(t,y-727,12.4,23)
       -1.5*bump(t-14.5,y-688,2.8,15)
       +.94*bump(t-3.35,y-724,2,18)+3.53*bump(t-4.0,y-750,11,13)
       -1.81*bump(t,y-761,17.7,3.55)+3.68*bump(t,y-773,15.8,11)
       -1.66*bump(t-22,y-756,4.1,14)-1.78*bump(t,y-795,16.5,12)
    )
verts=[]; tris=[]; uvs=[]
rings=[231,240,253,269,289,311,337,355,379,395,413,436,459,483,505,
       517,526,535,541,547,551,555,560,566,572,578,582,586,591,597,
       607,621,636,650,661,669,676,682,688,694,698,702,706,710,715,
       723,732,740,744,748,753,757,761,765,769,773,778,782,789,797,
       805,814,826,838,849,857,865,870,875,878,879]
cols=96
for row,py in enumerate(rings):
    width,forward,rear=[interp(py,n) for n in [1,2,3]]
    for j in range(cols):
        # Give 3/4 of the angular budget to the face. Ease spacing again
        # near the central meridian so that the nose has a rounded profile.
        if j<=76:
            phi=(j-38)/38
            a=(phi-.053*math.sin(math.pi*phi*2))*math.pi*.5
        else:
            a=(.5+(j-76)/20)*math.pi
        x=width*math.sin(a)
        side=math.cos(a)
        mid=(forward-rear)/2
        r=(forward+rear)/2
        depth=mid+r*side
        if side>0:
            depth+=r*.50*(1-side)*side
            depth+=volumes(x,py)*min(1,side*2.4)
        # Keep the reverse side of the head a clean skin tone under the hair.
        # The bridge, lips and tear ducts are aligned in the front plate.
        # Fall back to uninterrupted temple/cheek colour behind the ear.
        t=abs(x)
        limit=47.3+6.2*(1-math.exp(-max(0,t-47.3)/15))
        spread=min(t,limit)
        # Narrow the pigment chart just before the mandibular angle so the
        # ambient shadow below the chin never cuts across the jaw in profile.
        under=max(0,min(1,(py-753)/112))
        spread*=1-.268*under*min(1,(t/width)**2*1.2)
        cx=516.7+3.4*bump(x,py-735,90,108)
        px=cx-math.copysign(2.718*spread,x)
        sy=py-under*(3+6*min(1,t/width))
        if side<.38:
            f=max(0.0,(side+.07)/.45)
            jaw=max(0,min(1,(py-750)/51))
            px=(516-math.copysign(117*(1-jaw)+width*1.41*jaw,x))*(1-f)+px*f
            sy=(655*(1-jaw)+min(sy,849)*jaw)*(1-f)+sy*f
        y=.018+(876-py)/2775
        verts.append((x*.001,depth*.001,y))
        uvs.append((px/1024,1-sy/1536))
        if row:
            a=(row-1)*cols+j; b=(row-1)*cols+(j+1)%cols
            tris.extend([(a,b,a+cols),(b,b+cols,a+cols)])
mesh=bpy.data.meshes.new('月华 · 面部拓扑')
mesh.from_pydata(verts,[],tris);mesh.update()
uv=mesh.uv_layers.new(name="Face")
for loop in mesh.loops:
    uv.data[loop.index].uv=uvs[loop.vertex_index]
for poly in mesh.polygons: poly.use_smooth=True
obj=bpy.data.objects.new('归云 · 头像',mesh)
bpy.context.collection.objects.link(obj)
bpy.context.view_layer.objects.active=obj
obj.select_set(True)
mat=bpy.data.materials.new("雪照 · 面容");mat.use_nodes=True
skin=mat.node_tree.nodes.get('Principled BSDF')
albedo=mat.node_tree.nodes.new('ShaderNodeTexImage')
albedo.image=bpy.data.images.load(str(out/'art'/'pearl-hero.jpg'))
albedo.image.pack()
mat.node_tree.links.new(albedo.outputs[0],skin.inputs['Base Color'])
skin.inputs["Roughness"].default_value=.59
mesh.materials.append(mat)
bpy.ops.wm.save_as_mainfile(filepath=str(home/"归云.blend"),compress=True)
# Indexed local surface only, 10 micrometre steps. Blender axis maps to Three.
packed=bytearray(struct.pack('<HH',len(verts),len(tris)))
for v,(u,w) in zip(mesh.vertices,uvs):
    x,y,z=v.co
    packed.extend(struct.pack('<hhhHH',round(x*100000),round(z*100000),-round(y*100000),round(65535*u),round(65535*w)))
for p in mesh.polygons:packed.extend(struct.pack('<HHH',*p.vertices))
code='/* 归云 · Generated from sculpture/swordsman.py */\nwindow.BaiyuVisage="'+base64.b64encode(packed).decode('ascii')+'";\n'
(out/'head-data.js').write_text(code,encoding='utf-8')
print('Sculpture',len(verts),'vertices,',len(tris),'faces,',len(packed),'bytes')
