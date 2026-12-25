# 白玉京 · 一莲照月
# Blender 5.2, run with --background --factory-startup -P lotus.py
# Only the original of each radially repeated carving is packed for the web.
import bpy, math, struct, base64, os, json
from pathlib import Path
from math import sin,cos,pi,sqrt
from mathutils import Vector
ROOT=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.name='一莲照月'
scene.unit_settings.system='METRIC'
bpy.context.preferences.filepaths.save_version=0
TAU=2*pi
chunks=[]
def material(name,rgb,metal=0,rough=.25,emit=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    m.diffuse_color=(*rgb,1)
    b=m.node_tree.nodes.get('Principled BSDF')
    for k,v in [('Base Color',(*rgb,1)),('Metallic',metal),('Roughness',rough),('Emission Color',(*rgb,1)),('Emission Strength',emit)]:
        b.inputs[k].default_value=v
    if not metal and not emit:b.inputs['Subsurface Weight'].default_value=.08
    return m
mats=[material('羊脂玉',(.76,.95,.93)),material('碧璧',(.08,.35,.42)),material('缃金',(.96,.66,.30),.76,.21),material('灵珠',(.69,.94,1),emit=2.1)]
def add(name,verts,faces,mat=0,copies=1,offset=0,tone=None):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces);mesh.update()
    mesh.materials.append(mats[mat])
    mesh.polygons.foreach_set("use_smooth",[True]*len(mesh.polygons))
    for k in range(copies):
        obj=bpy.data.objects.new(name,mesh);scene.collection.objects.link(obj)
        obj.rotation_euler.z=offset+k*TAU/copies
    # The web version retains normals from the full-resolution Blender carving
    # while skipping intermediate support loops in small mouldings.
    m=faces[0][-1]
    n=len(verts)//m
    xs=list(range(m));ys=list(range(n))
    capped=len(faces)>m*(n-1)
    if name in ('舒莲','映月','含露'):
        xs=[0,1,3,6,7,8,10,13];ys=[0,2,4,5,6,8,9,11,12]
    elif not capped:
        xs=[0,1,3] if m==4 else [0,2,4]
        ys=sorted(set(list(range(0,n,2))+[n-1]+([11] if name=='瓣缘描金' else [])))
    elif name=='明月珠':
        xs=list(range(0,m,2));ys=sorted(set(list(range(0,n,2))+[n-1]))
    else:
        xs=list(range(0,m,2))
        if n==9 and m==40:ys=[0,2,4,6,8]
    src=[m*j+i for j in ys for i in xs]
    webfaces=strip(len(xs),len(ys))
    if capped:
        webfaces.extend([tuple(range(len(xs)))[::-1],tuple(range(len(src)-len(xs),len(src)))])
    compact=bpy.data.meshes.new('Web')
    compact.from_pydata([verts[i] for i in src],[],webfaces)
    compact.calc_loop_triangles()
    buf=bytearray()
    for idx in src:
        p=mesh.vertices[idx]
        P=p.co;N=p.normal
        buf+=struct.pack('<3h3bB',*[round(v*12000) for v in (P.x,P.z,-P.y)],*[round(v*127) for v in (N.x,N.z,-N.y)],max(0,min(255,round(255*tone[idx]))) if tone else 255)
    for f in compact.loop_triangles:buf+=struct.pack('<3H',*f.vertices)
    chunks.append([name,mat,copies,round(offset,8),len(src),base64.b64encode(buf).decode('ascii')])
    bpy.data.meshes.remove(compact)
def strip(n,rows,flip=False):
    a=[]
    for j in range(rows-1):
        for i in range(n):
            p=j*n+i;q=j*n+(i+1)%n
            f=(p,q,q+n,p+n);a.append(f[::-1] if flip else f)
    return a
def lathe(name,profile,mat=0,n=36,flutes=0,amp=0):
    vs=[];tone=[]
    for j,(r,z) in enumerate(profile):
        for i in range(n):
            a=i*TAU/n
            w=(1+cos(flutes*a))/2 if flutes else 0
            rr=r*(1+amp*w*sin(j*pi/(len(profile)-1)))
            vs.append((rr*cos(a),rr*sin(a),z))
            tone.append(.86+.14*w if flutes else 1)
    f=strip(n,len(profile))+[tuple(range(n))[::-1],tuple(range(len(vs)-n,len(vs)))]
    add(name,vs,f,mat,tone=tone)
def mould(name,r,z,b=.008,mat=2,n=40):
    lathe(name,[(r+b*cos(pi*i/6),z+b*sin(pi*i/6)) for i in range(-4,5)],mat,n)
def wire(name,points,r,copies,offset=0,sides=5,mat=2):
    pts=[Vector(p) for p in points];vs=[]
    guide=Vector((0,0,1))
    for i,p in enumerate(pts):
        t=(pts[min(len(pts)-1,i+1)]-pts[max(0,i-1)]).normalized()
        if abs(guide.dot(t))>.98:guide=Vector((0,1,0))
        u=t.cross(guide).normalized();v=t.cross(u).normalized();guide=v
        for j in range(sides):
            a=TAU*j/sides
            vs.append(tuple(p+r*(u*cos(a)+v*sin(a))))
    add(name,vs,strip(sides,len(pts)),mat,copies,offset)
# A weighty pale disc, a concave turquoise belt and a fluted double-gourd stem.
lathe('玉璧足',[(.396,0),(.424,.012),(.43,.035),(.427,.061),(.403,.077),(.374,.082),(.366,.106),(.345,.115)])
lathe('碧绦',[(.355,.095),(.342,.13),(.323,.143),(.323,.183),(.355,.207)],1)
mould('足金线',.358,.105)
mould('金线上缘',.342,.198)
lathe('仰莲',[(.332,.19),(.362,.21),(.36,.229),(.305,.245),(.287,.29),(.244,.346),(.185,.37),(.159,.408),(.16,.448)],0,72,12,.106)
neck=[(.164,.432),(.19,.462),(.171,.506),(.141,.594),(.119,.71),(.124,.825),(.146,.957),(.184,1.006),(.213,1.018)]
lathe('花颈',neck,0,64,8,.117)
mould('下箍',.193,.48,.012)
mould('上箍',.181,.99,.01)
lathe('宝盏',[(.188,1),(.209,1.024),(.208,1.064),(.173,1.08),(.167,1.119),(.265,1.2),(.343,1.227),(.348,1.256),(.301,1.285),(.101,1.317)],1,48)
mould('盏丝',.214,1.043,.008)
mould('承露边',.347,1.242,.01)
for s in [-1,1]:
    pts=[]
    for i in range(19):
        t=i/18;a=s*.24*sin(t*pi)**1.12
        h=.478+.515*t
        for j,((r,z),(r1,z1)) in enumerate(zip(neck,neck[1:])):
            if z<=h<=z1:
                ratio=(h-z)/(z1-z)
                def wave(r,k):
                    return r*(1+.117*(1+cos(8*a))/2*sin(k*pi/8))
                rr=(1-ratio)*wave(r,j)+ratio*wave(r1,j+1)+.002
                pts.append((rr*cos(a),rr*sin(a),h))
                break
    wire('蕉叶金缕',pts,.0056,8,sides=4)
# Closed, tapered petals. The cross section is a curved oval with a tiny rolled rim.
for row,(n,offset,r0,r1,z0,z1,width,lift) in enumerate([
        (9,0,.119,.731,1.174,1.468,.198,.091),
    (9,pi/9,.077,.57,1.214,1.596,.172,.145),
    (7,.044,.068,.363,1.231,1.734,.134,.10)
]):
    def petal(t,a):
        # The point bends back slightly. The sides rise like the edges of a spoon.
        ph=pi*t
        k=max(.001,sin(ph))**.68
        reach=t+.039*sin(ph*2)
        r=r0+(r1-r0)*reach
        y=width*k*(1.18-.42*t)*cos(a)
        z=z0+(z1-z0)*(t-.15*sin(ph)) + .067*sin(2*ph)*(.94-row*.22)
        z+=lift*k*cos(a)**2-.034*t**6
        bend=.33+row*.32+.47*t
        dz=.043*k*sin(a)
        r-=dz*sin(bend)+row*.018*k*cos(a)**2
        z+=dz*cos(bend)
        return (r,y,z)
    rings=[.004,.055,.132,.227,.341,.47,.59,.71,.8,.883,.947,.986,.9998]
    m=14;vs=[];tone=[]
    for t in rings:
        for j in range(m):
            a=TAU*j/m
            vs.append(petal(t,a))
            tone.append(min(1,.17+.64*t+.20*cos(a)**2+.24*max(0,sin(a))))
    faces=strip(m,len(rings))+[tuple(range(m))[::-1],tuple(range(len(vs)-m,len(vs)))]
    add(['舒莲','映月','含露'][row],vs,faces,0,n,offset,tone)
    if row<2:
        wire('瓣缘描金',[petal(t,-.19) for t in rings[1:]]+[petal(t,pi+.19) for t in rings[-2:0:-1]],.0059,n,offset,5)
    wire('叶脉',[petal(t,pi*1.5) for t in rings[1:-2]],.005,n,offset,4,1)
lathe('莲心',[(.015,1.25),(.14,1.31),(.146,1.344),(.123,1.385),(.091,1.392),(.045,1.396)],2,24)
lathe('明月珠',[(.154*cos(phi),1.845+.154*sin(phi)) for phi in [pi*(i/18-.5)*.999 for i in range(19)]],3,32)
# Studio camera and lighting for inspection, never included in the web data.
def aim(o,target):
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,pos,power,size,c):
    l=bpy.data.lights.new(name,'AREA');l.energy=power;l.shape='DISK';l.size=size;l.color=c
    o=bpy.data.objects.new(name,l);scene.collection.objects.link(o);o.location=pos;aim(o,(0,0,1))
area('云开',(-2,-1,4),248,3.4,(1,.94,.81))
area('月光',(2,2,3),254,2.2,(.63,.89,1))
area('天青',(2,-2,1.1),55,1.7,(.61,.89,1))
cam=bpy.data.objects.new('观灯',bpy.data.cameras.new('观灯'))
scene.collection.objects.link(cam);scene.camera=cam;cam.location=(2,-4,2.74);aim(cam,(0,0,1.046))
cam.data.type='ORTHO';cam.data.ortho_scale=2.36
scene.world=bpy.data.worlds.new('暮霭');scene.world.color=(.013,.045,.086)
scene.render.engine='CYCLES';scene.cycles.samples=10;scene.cycles.use_denoising=True
scene.render.resolution_x=600;scene.render.resolution_y=700;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.filepath='//lotus-preview.png'
scene.view_settings.view_transform='AgX'
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'lotus.blend'),compress=True)
template=ROOT/'runtime.js'
if template.exists():
    data=json.dumps(chunks,ensure_ascii=False,separators=(',',':'))
    (ROOT/'lotus.js').write_text(template.read_text(encoding='utf8').replace('/*MODEL*/[]',data),encoding='utf8')
print('Batches',len(chunks),flush=True)
if '--preview' in __import__('sys').argv:bpy.ops.render.render(write_still=True)

