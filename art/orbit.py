"""Render the 3D study companion turntable with Blender 4.3, using Cycles on CPU.
From project root: blender -b -t 6 -P art/orbit.py -- 0 36
"""
import bpy as b, math as m, sys, os
from mathutils import Vector
from math import radians as rad
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=38
scene.cycles.use_denoising=False
scene.cycles.max_bounces=4
scene.cycles.use_adaptive_sampling=True
scene.render.resolution_x=scene.render.resolution_y=480
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.quality=93
scene.render.image_settings.color_mode='RGBA'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
world=b.data.worlds.new('Periwinkle')
scene.world=world
world.color=(.38,.39,.66)
def material(c,r=.34,metal=0,glow=0):
    ma=b.data.materials.new(c)
    ma.use_nodes=True
    pr=ma.node_tree.nodes['Principled BSDF']
    col=[(int(c[i:i+2],16)/255.)**2.2 for i in (0,2,4)]+[1.]
    pr.inputs['Base Color'].default_value=col
    pr.inputs['Roughness'].default_value=r
    pr.inputs['Metallic'].default_value=metal
    if glow:
        pr.inputs['Emission Color'].default_value=col
        pr.inputs['Emission Strength'].default_value=glow
    return ma
snow=material('FCF9FF',.24)
blue=material('6641FA',.27)
lilac=material('957AFB')
ink=material('161339',.26,.27)
visor=material('0B1026',.2,.19)
aqua=material('39FFFF',.23,0,3)
gold=material('FF9703',.26,.25)
peach=material('FF4710')
rose=material('FF588D',.35,0,.7)
paper=material('FFF2DF')
chrome=material('99B9FF',.3,.49)
green=material('07CEAA',.32)
def finish(o,ma,rot):
    o.rotation_euler=[rad(i) for i in rot]
    o.data.materials.append(ma)
    for p in o.data.polygons:p.use_smooth=True
    return o
def orb(pos,size,ma,rot=(0,0,0)):
    b.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,location=pos)
    o=b.context.object
    o.scale=size if type(size)==tuple else [size]*3
    return finish(o,ma,rot)
def box(pos,size,bevel,ma,rot=(0,0,0)):
    b.ops.mesh.primitive_cube_add(size=1,location=pos)
    o=b.context.object
    o.scale=size
    b.ops.object.transform_apply(location=False,rotation=False,scale=True)
    be=o.modifiers.new('Soft','BEVEL');be.width=bevel;be.segments=8;be.harden_normals=True
    o.modifiers.new('Normals','WEIGHTED_NORMAL')
    return finish(o,ma,rot)
def path(pts,thick,ma):
    cv=b.data.curves.new('arc','CURVE');cv.dimensions='3D';cv.bevel_depth=thick;cv.bevel_resolution=6;cv.resolution_u=12
    sp=cv.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
    for p,xyz in zip(sp.bezier_points,pts):
        p.co=xyz;p.handle_left_type=p.handle_right_type='AUTO'
    o=b.data.objects.new('arc',cv);b.context.collection.objects.link(o);cv.materials.append(ma)
def star(pos,size,rot):
    verts=[]
    for z in (-.18,.18):
        for i in range(10):
            a=i*m.pi/5;r=(1 if i%2==0 else .53)
            verts.append((size*r*m.sin(a),size*z,size*r*m.cos(a)))
    faces=[tuple(range(9,-1,-1)),tuple(range(10,20))]+[(i,(i+1)%10,(i+1)%10+10,i+10) for i in range(10)]
    mesh=b.data.meshes.new('star');mesh.from_pydata(verts,[],faces);mesh.update()
    o=b.data.objects.new('star',mesh);b.context.collection.objects.link(o);o.location=pos
    be=o.modifiers.new('Soft','BEVEL');be.width=.14*size;be.segments=5
    o.modifiers.new('Normals','WEIGHTED_NORMAL')
    finish(o,gold,rot)
# Stack
for z,angle,c,w in [(0.0,-9,blue,3.2),(.38,7,peach,3.03)]:
    for h in [-.152,.152]:box((0,0,z+h),(w,2.35,.088),.042,c,(0,0,angle))
    box((0,0,z),(w-.1,2.22,.28),.06,paper,(0,0,angle))
    box((-.5*(w-.18)*m.cos(rad(angle)),-.5*(w-.18)*m.sin(rad(angle)),z),(.24,2.34,.38),.105,c,(0,0,angle))
box((.65,-1.18,.42),(.3,.5,.03),.012,green,(0,0,7))
box((.7,-1.412,.285),(.3,.03,.28),.012,green,(0,0,7))
# Head, headphones, status LEDs
orb((0,.37,1.15),(.76,.57,.81),snow)
box((0,.25,2.31),(2.40,1.76,1.86),.80,snow)
box((0,-.365,2.30),(2.08,.81,1.39),.40,visor)
path([(1.23*m.cos(i*m.pi/12),.33,2.35+1.12*m.sin(i*m.pi/12)) for i in range(13)],.107,blue)
for side in (-1,1):
    orb((side*1.145,.20,2.29),(.235,.501,.558),ink)
    orb((side*1.308,.2,2.29),(.213,.45,.49),blue)
    orb((side*1.469,.2,2.29),(.079,.31,.33),lilac)
    orb((side*1.535,.2,2.29),(.031,.104,.11),snow)
    box((side*.415,-.777,2.34),(.158,.15,.377),.074,aqua)
    orb((side*.65,-.747,2.103),(.14,.036,.062),rose)
    orb((side*.66,-.19,1.13),(.243,.475,.26),snow,(21,0,-8*side))
    orb((side*.46,-.55,.964),(.195,.21,.17),blue)
path([(-.15,-.78,2.18),(0,-.795,2.093),(.15,-.78,2.18)],.033,aqua)
# Laptop
box((0,-.60,.669),(1.85,1.02,.115),.052,chrome)
box((0,-.64,.73),(1.58,.77,.03),.014,ink)
box((0,-1.205,1.145),(1.91,.107,1.13),.052,blue,(15,0,0))
box((0,-1.26,1.156),(1.90,.085,1.10),.04,lilac,(15,0,0))
for side in (-1,1):
    path([(side*.116,-1.356,1.30),(side*.237,-1.318,1.18),(side*.116,-1.282,1.06)],.032,snow)
path([(.051,-1.356,1.345),(-.051,-1.275,1.015)],.026,snow)
star((-1.92,-.195,2.74),.451,(-14,13,12))
star((1.85,0,1.47),.311,(-19,-16,20))
orb((1.64,.19,3.18),.147,green)
orb((-1.96,-.24,1.26),.115,peach)
def point(o,pos):o.rotation_euler=(Vector(pos)-o.location).to_track_quat('-Z','Y').to_euler()
for xyz,pow,size,rgb in [((-4,-4,6.8),690,4.5,(1,.845,.761)),((4,-2,3),340,4,(.63,.7,1)),((1.5,4,5.5),960,3,(.93,.91,1))]:
    b.ops.object.light_add(type='AREA',location=xyz)
    L=b.context.object;L.data.energy=pow;L.data.shape='DISK';L.data.size=size;L.data.color=rgb;point(L,(0,0,1.4))
b.ops.object.camera_add()
cam=b.context.object;scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=4.81
for i in range(*map(int,sys.argv[sys.argv.index('--')+1:])):
    a=rad(24+i*10)
    cam.location=(9*m.sin(a),-9*m.cos(a),4.69);point(cam,(0,0,1.524))
    scene.render.filepath=os.path.abspath("app/src/main/assets/otto%d.webp"%i)
    b.ops.render.render(write_still=True)
