"""Make a local, self-contained six-character Blender study from the real game.
Run after export-rig.cjs and bake.py, with the same temporary JSON.
Material nodes reproduce the fitted UV projections. Normals and contact
visibility stay editable. The animated solver itself lives in dist/*.js.
"""
import bpy
import base64
import json
import sys
from pathlib import Path
from mathutils import Vector, Quaternion
from math import pi
import numpy as np

home=Path(__file__).resolve().parent
dist=home.parent/'dist'
source=Path(sys.argv[sys.argv.index('--')+1])
sheet=json.loads(source.read_text(encoding='utf8'))
assert sheet['format']=='woven-2'
AO=json.loads((dist/'ambient-data.js').read_text(encoding='utf8').split('window.BaiyuAmbient=')[1].strip().rstrip(';'))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.name='月下瑶光 · 六人照影'
scene.unit_settings.system='METRIC'
scene.unit_settings.length_unit='METERS'
scene.render.engine='BLENDER_EEVEE'
scene.render.resolution_x=2880
scene.render.resolution_y=1100
scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new('月白')
scene.world.color=(.067,.104,.147)
images=[None]
for file in sheet['files'][1:]:
    img=bpy.data.images.load(str(dist/'art'/(file+'.jpg')))
    img.pack()
    images.append(img)
labels=['岩彩','雪照','侧影','交领锦','云鹤','五方仙灵','沧海钓叟','四方云锦']
library={}
def pigment(primary,secondary,mode):
    tag=(primary,secondary,mode)
    if tag in library:return library[tag]
    title=labels[primary]+(' · '+labels[secondary] if secondary else '')
    m=bpy.data.materials.new(title+' | '+mode)
    m.use_nodes=True
    nodes=m.node_tree.nodes
    connect=m.node_tree.links.new
    nodes.clear()
    def new(t,x,y,caption):
        n=nodes.new('ShaderNode'+t)
        n.location=(x,y);n.label=caption
        return n
    out=new('OutputMaterial',630,100,'玉京')
    shader=new('BsdfPrincipled',315,100,'真丝与玉')
    connect(shader.outputs[0],out.inputs[0])
    shader.inputs['Roughness'].default_value={'珠玉':.398,'发丝':.49,'容颜':.67}.get(mode,.63)
    shader.inputs['Metallic'].default_value=.21 if mode=='珠玉' else .021
    if mode=='衣袂':shader.inputs['Sheen Weight'].default_value=.12
    if mode=='轻纱':
        shader.inputs['Alpha'].default_value=.65
        m.surface_render_method='DITHERED'
    colors=new('VertexColor',-679,-253,'织染与投影权重')
    colors.layer_name='纱色'
    shadow=new('Attribute',-274,-209,'近距遮光')
    shadow.attribute_name='遮光'
    def texture(k,u,y):
        if not k:
            rgb=new('RGB',-680,y,'原色')
            rgb.outputs[0].default_value=(1,1,1,1)
            return rgb.outputs[0]
        coord=new('UVMap',-902,y,u);coord.uv_map=u
        tex=new('TexImage',-678,y,labels[k])
        tex.image=images[k];tex.extension='EXTEND'
        connect(coord.outputs[0],tex.inputs[0])
        return tex.outputs[0]
    def mix(t,a,b,f,x,y,label):
        n=new('MixRGB',x,y,label)
        n.blend_type=t
        if f is not None:connect(f,n.inputs[0])
        else:n.inputs[0].default_value=1
        connect(a,n.inputs[1]);connect(b,n.inputs[2])
        return n.outputs[0]
    base=colors.outputs[0]
    if primary or secondary:
        a=texture(primary,'正面',518)
        if secondary:
            b=texture(secondary,'侧面',148)
            a=mix('MIX',a,b,colors.outputs['Alpha'],-371,343,'投影融合')
        base=mix('MULTIPLY',a,base,None,-126,214,'衣色')
    lit=mix('MULTIPLY',base,shadow.outputs[0],None,89,117,'遮光与本色')
    connect(lit,shader.inputs['Base Color'])
    # Retain a soft fill on the unlit side, as in the in-game tissue shader.
    connect(lit,shader.inputs['Emission Color'])
    shader.inputs['Emission Strength'].default_value=.124
    library[tag]=m
    return m

def decode(x,kind='f',n=3):
    return np.frombuffer(base64.b64decode(x),dtype=kind).reshape(-1,n)
def read_ambient(i,key,n):
    group=key[:-1] if key.startswith(('face','coat')) else key
    if group not in AO:return np.ones(n,dtype='f')
    v=decode(AO[group],'B',4 if key!=group else 1).astype('f')/255.
    column=(0,1,2,4).index(i) if key!=group else 0
    assert len(v)==n,(key,n,len(v))
    w=.55 if key.startswith(('hero','face')) else .77
    return np.ascontiguousarray(1-w+w*v[:,column])

roots={}
counts=[0,0,0]
for actor in sheet['actors']:
    i=actor['id']
    group=bpy.data.collections.new('拾光 · '+actor['name'])
    scene.collection.children.link(group)
    root=bpy.data.objects.new(actor['name'],None)
    roots[i]=root
    root.empty_display_type='CIRCLE'
    root.empty_display_size=.24
    root.location.x=1.165*((1,0,5,3,4,2).index(i)-2.5)
    group.objects.link(root)
    for layer in actor['meshes']:
        key=layer['key']
        p=decode(layer['xyz'])
        cells=decode(layer['tri'],'I')
        shade=decode(layer['paint'],'f',8)
        kind=decode(layer['kind'],'B',2)
        tri=p[cells]
        valid=np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)>1.e-10
        cells=cells[valid]
        geo=bpy.data.meshes.new(layer['name'])
        geo.from_pydata(p.tolist(),[],cells.tolist(),shade_flat=False)
        geo.update()
        obj=bpy.data.objects.new(layer['name'],geo)
        obj.parent=root
        obj['游戏部件']=key
        group.objects.link(obj)
        indices=cells.ravel()
        for col,label in [(0,'正面'),(2,'侧面')]:
            u=geo.uv_layers.new(name=label)
            u.data.foreach_set('uv',np.ascontiguousarray(shade[indices,col:col+2]).ravel())
        colors=geo.color_attributes.new(name='纱色',type='FLOAT_COLOR',domain='POINT')
        colors.data.foreach_set('color',np.ascontiguousarray(shade[:,4:]).ravel())
        contact=geo.attributes.new('遮光','FLOAT','POINT')
        contact.data.foreach_set('value',read_ambient(i,key,len(p)))
        # Pick one projection pair per triangle, retaining smooth mix factors
        # at a seam and keeping exactly the same vertex indices as the game.
        tags=kind[:,0].astype(np.uint16)*16+kind[:,1]
        values=tags[cells]
        majority=np.where(values[:,1]==values[:,2],values[:,1],values[:,0])
        codes,slots=np.unique(majority,return_inverse=True)
        for code in codes:
            src,alt=divmod(int(code),16)
            mode='绢帛'
            if key in ('hero11','hero12'):mode='轻纱'
            elif key.startswith('face') or key=='hero0':mode='容颜'
            elif key in ('hero1','hero8','hero9','hero10'):mode='发丝'
            elif key.startswith('tool') or key=='hero2':mode='珠玉'
            elif src in (3,4,7) or alt in (3,4):mode='衣袂'
            geo.materials.append(pigment(src,alt,mode))
        geo.polygons.foreach_set('material_index',slots.astype('i').ravel())
        geo.update()
        counts[0]+=1;counts[1]+=len(p);counts[2]+=len(cells)
    print('Ready',actor['name'],flush=True)

lightgroup=bpy.data.collections.new('镜头与布光')
scene.collection.children.link(lightgroup)
def aim(obj,target):
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def lamp(name,position,energy,color,size):
    light=bpy.data.lights.new(name,'AREA');light.shape='DISK';light.energy=energy
    light.size=size;light.color=color
    o=bpy.data.objects.new(name,light);lightgroup.objects.link(o);o.location=position
    aim(o,(0,0,1))
lamp('檐前柔光',(-2,-4.9,4.86),511,(1,.869,.746),5.8)
lamp('水镜回光',(3.4,-3.5,2.8),307,(.69,.84,1),4.8)
lamp('月下轮廓',(1.5,1.9,4.92),752,(.55,.85,1),6.7)
def camera(name,focus,scale):
    lens=bpy.data.cameras.new(name)
    lens.type='ORTHO';lens.ortho_scale=scale;lens.clip_start=.02
    obj=bpy.data.objects.new(name,lens)
    lightgroup.objects.link(obj)
    obj.location=(focus[0],-6.2,focus[2]+.012)
    aim(obj,focus)
    return obj
scene.camera=camera('五城照影',(0,0,1.041),7.18)
for i in [5,3]:
    camera(roots[i].name+' · 近观',(roots[i].location.x,0,1.473),2.085)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            s=area.spaces.active
            s.region_3d.view_location=(0,0,1.04)
            s.region_3d.view_rotation=Quaternion((1,0,0),pi/2)
            s.region_3d.view_distance=5.89
            s.region_3d.view_perspective='ORTHO'
            s.overlay.show_overlays=False
            s.shading.type='MATERIAL'
            s.shading.studiolight_background_alpha=0
            s.shading.studiolight_intensity=.92
            s.shading.use_scene_lights=True
            s.shading.use_scene_world=True
scene['说明']='制作参照 · 游戏实际网格的静态编辑版。布料、眨眼、遮光混合和摆动在游戏内实时生效。'
note=bpy.data.texts.new('请先读我')
note.write('月下瑶光 · 人物工坊\n六套网格由游戏站姿导出，已按人物分集合。选中父级可整体移动。\n正面、侧面为投影坐标，纱色的透明度通道用于投影混合，遮光为近距可见性。\n网页直接使用 JS 动态姿态与材质。此文件供离线查看与二次雕刻，未绑定骨骼。\n')
bpy.context.view_layer.objects.active=roots[5]
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=str(home/'白玉京·人物.blend'),compress=True)
print('Saved meshes, vertices and nondegenerate faces',counts,'packed images',len(images)-1,'materials',len(library))
