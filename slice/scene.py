"""저수조 시범 장면: 형상 생성 -> 확산광 굽기 -> GLB. 좌표는 Blender z-up, 수면 z=0."""
import bpy,bmesh,math,os,random,sys,time
import numpy as np
from mathutils import Vector,noise,Matrix
Q=int(sys.argv[1]) if len(sys.argv)>1 else 512; SPP=int(sys.argv[2]) if len(sys.argv)>2 else 32
random.seed(11); D=os.path.dirname(os.path.abspath(__file__))+'/'; os.makedirs(D+'site',exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=S.collection
def fb(p,o=5,f=1): return noise.fractal(Vector(p)*f,1.0,2.0,o)
def mesh(n,v,f):
    m=bpy.data.meshes.new(n); m.from_pydata(v,[],f); m.update(); o=bpy.data.objects.new(n,m); C.objects.link(o); return o
HX,HY,HR=.95,4.3,2.9   # 천창
# --- 동굴 껍질
NU,NV=300,240; V=[];F=[];UVS=[]
for i in range(NU+1):
    y=-21+42*i/NU; e=max(0,1-(abs(y)/21)**6)**.5
    for j in range(NV+1):
        a=2*math.pi*(j%NV)/NV-math.pi/2; c,s=math.cos(a),math.sin(a); UVS.append((.004+.992*i/NU,.004+.70*j/NV))
        x=10.5*e*math.copysign(abs(c)**.8,c); z=(8.6 if s>0 else 3.2)*e*math.copysign(abs(s)**(.85 if s>0 else .5),s)
        n=Vector((c,0,s)); d=fb((x*.16,y*.16,z*.16),6)*1.7+fb((x,y,z),5,.5)*.55+abs(fb((x+9,y,z),5,.28))*.9
        d+=.16*math.sin(z*3.1+fb((x,y,z),3,.3)*4)*(1 if s>-.1 else 0)
        V.append((x-n.x*d,y,z-n.z*d*.9))
    
for i in range(NU):
    for j in range(NV):
        a,b=i*(NV+1)+j,i*(NV+1)+j+1; q=(a,a+NV+1,b+NV+1,b)
        cx=sum(V[k][0] for k in q)/4;cy=sum(V[k][1] for k in q)/4;cz=sum(V[k][2] for k in q)/4
        if cz>3 and math.hypot(cx-HX,cy-HY)<HR+.35*fb((cx,cy,0),3,.8): continue
        F.append(q)
shell=mesh('shell',V,F)
# 천창 굴뚝: 천장 높이에 맞춰 시작한다
top=np.array([p for p in V if p[2]>3]); v=[];f=[];N=120;K=30;UVC=[]
for k in range(K+1):
    for j in range(N+1):
        a=2*math.pi*(j%N)/N; ca,sa=math.cos(a),math.sin(a); bx,by=HX+(HR+.7)*ca,HY+(HR+.7)*sa
        d=np.hypot(top[:,0]-bx,top[:,1]-by); z0=float(top[np.argsort(d)[:6],2].mean())-.12
        r=HR+.75-.75*min(1,k/4)**.6+.55*fb((ca*2,sa*2,k*.17),5)*min(1,k/5)+.12*math.sin(k*1.3+2*fb((ca,sa,k*.2),3))
        v.append((HX+r*ca,HY+r*sa,z0+(10.8-z0)*(k/K)**1.15)); UVC.append((.43+.565*j/N,.745+.25*k/K))
for k in range(K):
    for j in range(N): a=k*(N+1)+j; f.append((a,a+1,a+N+2,a+N+1))
chim=mesh('chim',v,f)
# 빛 아래 이끼 섬
v=[];f=[];M=130;UVI=[];IX,IY=-.4,3.4
def isl(x,y):
    r=math.hypot((x-IX)/2.9,(y-IY)/3.5); return 1.15*max(-2.6,1-r**2.0)*(1 if r<1 else 1.5)+.95*fb((x,y,3),7,.6)*max(.25,1.35-r)+.12*abs(fb((x,y,7),5,2.2))-.12
for i in range(M+1):
    for j in range(M+1):
        x=IX-4.3+8.6*i/M;y=IY-5+10*j/M; v.append((x,y,isl(x,y))); UVI.append((.004+.415*i/M,.745+.25*j/M))
for i in range(M):
    for j in range(M): a=i*(M+1)+j; f.append((a,a+M+1,a+M+2,a+1))
isle=mesh('isle',v,f)
# --- 석재
bm=bmesh.new()
def block(sx,sy,sz,mat,bev=.03,jit=.012,seg=2):
    t=bmesh.new(); bmesh.ops.create_cube(t,size=1)
    for w in t.verts: w.co=Vector((w.co.x*sx+random.uniform(-jit,jit),w.co.y*sy+random.uniform(-jit,jit),w.co.z*sz+random.uniform(-jit,jit)))
    b=bev*random.uniform(.6,1.9); bmesh.ops.bevel(t,geom=t.edges[:],offset=b,segments=seg,affect='EDGES',profile=.6)
    t.transform(mat); me=bpy.data.meshes.new('t'); t.to_mesh(me); bm.from_mesh(me); bpy.data.meshes.remove(me); t.free()
def T(x,y,z,rx=0,ry=0,rz=0): return Matrix.Translation((x,y,z))@Matrix.Rotation(rz,4,'Z')@Matrix.Rotation(ry,4,'Y')@Matrix.Rotation(rx,4,'X')
CX=(-3.6,3.6); CY=[-12,-6,0,6,12]
def drum(x,y,z,r,h):
    t=bmesh.new(); bmesh.ops.create_cone(t,cap_ends=True,segments=16,radius1=r,radius2=r*.992,depth=h-.012)
    bmesh.ops.bevel(t,geom=[e for e in t.edges if abs(e.verts[0].co.z-e.verts[1].co.z)<1e-4],offset=.022*random.uniform(.7,1.8),segments=2,affect='EDGES')
    for w in t.verts:
        d=fb((w.co.x+x,w.co.y+y,w.co.z+z),4,1.7); w.co.x*=1+.03*d; w.co.y*=1+.03*d
    t.transform(T(x+random.uniform(-.012,.012),y+random.uniform(-.012,.012),z+h/2,rz=random.uniform(0,6)))
    me=bpy.data.meshes.new('t'); t.to_mesh(me); bm.from_mesh(me); bpy.data.meshes.remove(me); t.free()
for x in CX:
    for y in CY:
        block(1.5,1.5,.6,T(x,y,-2.2)); block(1.35,1.35,2.0,T(x,y,-.95)); block(1.2,1.2,.3,T(x,y,.2),.05)
        z=.35
        while z<3.4: h=random.choice([.5,.6,.6,.7]); drum(x,y,z,.43,h); z+=h
        TOP=4.15
        drum(x,y,z,.45,TOP-.75-z if TOP-.75-z>.1 else .15); block(1.0,1.0,.28,T(x,y,TOP-.6),.06); block(1.22,1.22,.42,T(x,y,TOP-.22),.05)
R=2.38
def arch(cx,cy,ax):
    n=13
    for k in range(n):
        a=math.pi*(k+.5)/n; r=R+.3
        if ax=='y': block(1.0,math.pi*R/n+.09,.6,T(cx,cy+math.cos(a)*r,4.15+math.sin(a)*r*.82,rx=a-math.pi/2),.025)
        else: block(math.pi*(3.0+.3)/n+.05,1.0,.6,T(cx+math.cos(a)*3.0,cy,4.15+math.sin(a)*2.0,ry=-(a-math.pi/2)),.025)
for x in CX:
    for a,b in zip(CY,CY[1:]): arch(x,(a+b)/2,'y')
for y in (-12,-6,12): arch(0,y,'x')
# 가장자리 통로와 물속으로 내려가는 계단
def pave(x0,x1,y0,y1,z):
    y=y0
    while y<y1-.05:
        x=x0+random.choice([0,-.3]); d=.6
        while x<x1-.05:
            w=random.choice([.6,.9,1.2]); w=min(w,x1-x)
            if w>.2 and random.random()>.012: block(w-.015,d-.015,.5,T(x+w/2,y+d/2,z-.25+random.uniform(-.018,.018),rx=random.uniform(-.008,.008),ry=random.uniform(-.008,.008)),.025)
            x+=w
        y+=d
pave(-9.0,-5.4,-16.2,16.2,.45); pave(-5.4,7.8,-16.8,-14.4,.45)
for k in range(9): 
    for m in range(3): block(1.18,.36,.6,T(-1.2+m*1.2,-14.2+k*.34,.45-.3-.24*(k+1)),.03)
# 무너진 돌
for k in range(95):
    a=random.uniform(0,6.3);r=random.uniform(1.4,3.6);x=IX+r*math.cos(a);y=IY+r*1.15*math.sin(a);s=random.uniform(.25,.75) if k<20 else random.uniform(.06,.22)
    block(s*1.3,s,s*.8,T(x,y,max(isl(x,y),-.5)+s*.18,random.uniform(-.6,.6),random.uniform(-.6,.6),random.uniform(0,6)),.05,.05)
me=bpy.data.meshes.new('stone'); bm.to_mesh(me); bm.free(); stone=bpy.data.objects.new('stone',me); C.objects.link(stone)
# --- 고사리
v=[];f=[]
def frond(p,az,L,lean):
    n=22; prev=None
    dx,dy=math.cos(az),math.sin(az)
    for k in range(n):
        t=k/(n-1); r=L*t*math.sin(lean*(1-.0*t)); h=L*(t*math.cos(lean)*1.25-.95*t*t*.9)
        c=Vector((p[0]+dx*r,p[1]+dy*r,p[2]+h)); w=.24*L*math.sin(math.pi*min(1,t*.9+.12))**.8+.004
        for s in(-1,1):
            a=c; tip=c+Vector((-dy*s*w+dx*w*.35,dx*s*w+dy*w*.35,-w*.28)); q=.026*L*1.4
            b=len(v); v.extend([tuple(a-Vector((dx,dy,0))*q),tuple((a+tip)/2+Vector((-dx*q,-dy*q,.01))),tuple(tip),tuple((a+tip)/2+Vector((dx*q,dy*q,.01))),tuple(a+Vector((dx,dy,0))*q)]); f.append((b,b+1,b+2,b+3,b+4))
nf=0
while nf<62:
    x=random.gauss(IX,1.5);y=random.gauss(IY,1.8);z=isl(x,y)
    if z<.18: continue
    nf+=1; L=random.uniform(.45,1.15)
    for k in range(random.randint(9,14)): frond((x,y,z-.03),random.uniform(0,6.3),L*random.uniform(.75,1.1),random.uniform(.45,1.0))
fern=mesh('fern',v,f)
# --- 합치기와 매끈한 음영
def sel(o):
    bpy.ops.object.select_all(action='DESELECT')
    for q in (o if isinstance(o,list) else [o]): q.select_set(True)
    bpy.context.view_layer.objects.active=o[0] if isinstance(o,list) else o
for o in (shell,chim,isle): sel(o); bpy.ops.object.shade_smooth()
for o in(shell,chim):
    bpy.ops.object.select_all(action='DESELECT'); sel(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=True); bpy.ops.object.mode_set(mode='OBJECT')
for o,u in((shell,UVS),(chim,UVC),(isle,UVI)):
    L=o.data.uv_layers.new(name='lm')
    for lp in o.data.loops: L.data[lp.index].uv=u[lp.vertex_index]
sel([shell,chim,isle]); bpy.ops.object.join(); rock=shell; rock.name='rock'
sel(stone); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
# --- 재질 (굽기용 평균 반사율)
def mat(n,c):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes.get('Principled BSDF'); b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=.9; b.inputs['Specular IOR Level'].default_value=.2; return m
rock.data.materials.append(mat('rock',(.17,.17,.16))); stone.data.materials.append(mat('stone',(.42,.39,.33))); fern.data.materials.append(mat('fern',(.12,.24,.05)))
for o in(stone,):
    o.data.uv_layers.new(name='lm'); sel(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.0015 if o is stone else .003,scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
# --- 빛
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.5,.68,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=13
SUN=Vector((.23,.20,1)).normalized()
l=bpy.data.lights.new('sun','SUN'); l.energy=95; l.angle=.012; l.color=(1,.86,.66); so=bpy.data.objects.new('sun',l); C.objects.link(so); so.rotation_euler=SUN.to_track_quat('Z','Y').to_euler()
for x,y,z in((-5,-11,6),(5,-9,5.5),(4,-15,5),(-6,13,5),(5,14,5)):
    p=bpy.data.lights.new('g','POINT'); p.energy=60; p.color=(.25,.85,1); p.shadow_soft_size=1.2; po=bpy.data.objects.new('g',p); C.objects.link(po); po.location=(x,y,z)
p=bpy.data.lights.new('b','AREA'); p.energy=170; p.size=3; p.color=(1,.9,.72); po=bpy.data.objects.new('b',p); C.objects.link(po); po.location=(IX,IY,.9); po.rotation_euler=(math.pi,0,0) # 물과 이끼에서 되튄 빛
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=SPP; S.cycles.max_bounces=8; S.cycles.diffuse_bounces=6; S.cycles.use_denoising=True; S.cycles.sample_clamp_indirect=3
S.render.bake.margin=0; S.render.bake.use_clear=False
print('TRI',{o.name:sum(len(p.vertices)-2 for p in o.data.polygons) for o in(rock,stone,fern)},flush=True)
for o,k in((rock,2),(stone,1)):
    q=Q//k; S.cycles.samples=SPP*(1 if k==2 else 1)
    im=bpy.data.images.new(o.name+'_lm',q,q,float_buffer=True); nt=o.data.materials[0].node_tree; im.pixels.foreach_set(np.full(q*q*4,-1,np.float32)); n=nt.nodes.new('ShaderNodeTexImage'); n.image=im; nt.nodes.active=n
    sel(o); t=time.time(); bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'}); a=np.empty(q*q*4,np.float32); im.pixels.foreach_get(a); np.save(D+o.name+'.npy',a.reshape(q,q,4)[:,:,:3]); print('BAKE',o.name,round(time.time()-t,1),'s max',a.max(),'mean',a.mean(),flush=True)
fern.data.color_attributes.new('Col','FLOAT_COLOR','POINT'); sel(fern); t=time.time(); S.render.bake.target='VERTEX_COLORS'; bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'}); print('BAKE fern',round(time.time()-t,1),flush=True)
# --- 웹용 이진 파일 (glTF y-up 으로 변환)
import json
def dump(o,uv):
    m=o.data; m.calc_loop_triangles(); L=len(m.loops); tri=np.empty(len(m.loop_triangles)*3,np.int32); m.loop_triangles.foreach_get('loops',tri)
    vi=np.empty(L,np.int32); m.loops.foreach_get('vertex_index',vi); co=np.empty(len(m.vertices)*3,np.float32); m.vertices.foreach_get('co',co); co=co.reshape(-1,3)[vi]
    no=np.empty(L*3,np.float32); m.corner_normals.foreach_get('vector',no); no=no.reshape(-1,3)
    ex=np.empty(L*2,np.float32); 
    if uv: m.uv_layers['lm'].data.foreach_get('uv',ex); ex=ex.reshape(-1,2)
    else: c=np.empty(len(m.vertices)*4,np.float32); m.color_attributes['Col'].data.foreach_get('color',c); ex=c.reshape(-1,4)[vi,:3]
    z=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1)
    A=np.concatenate([np.round(z(co),4),np.round(z(no),3),np.round(ex,5)],1).astype(np.float32); U,inv=np.unique(A,axis=0,return_inverse=True); inv=inv.ravel()
    return U,inv[tri].astype(np.uint32)
H={};buf=b''
for o,u in((rock,1),(stone,1),(fern,0)):
    U,I=dump(o,u); e={'n':len(U),'i':len(I),'ex':2 if u else 3}
    for k,a in(('pos',U[:,:3].astype('<f4')),('nor',np.pad((U[:,3:6]*127).round().astype(np.int8),((0,0),(0,1)))),('ext',(U[:,6:]*65535).clip(0,65535).round().astype('<u2') if u else np.clip(U[:,6:],0,None).astype('<f4')),('idx',I.astype('<u4'))):
        b=a.tobytes(); b+=b'\0'*(-len(b)%4); e[k]=[len(buf),a.size]; buf+=b
    H[o.name]=e
gw=[v.co for v in rock.data.vertices if v.co.z>4.3 and math.hypot(v.co.x-HX,v.co.y-HY)>6 and v.co.z<9]
random.shuffle(gw); H['worms']=[[round(p.x,2),round(p.z-.06,2),round(-p.y,2)] for p in gw[:1500]]
H['sun']=[SUN.x,SUN.z,-SUN.y]; H['hole']=[HX,HY,HR]
open(D+'site/scene.bin','wb').write(buf); json.dump(H,open(D+'site/scene.json','w')); print('BIN MB',len(buf)/1e6)
bpy.ops.wm.save_as_mainfile(filepath=D+'cistern.blend')
