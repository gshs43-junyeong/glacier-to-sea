"""구역마다 Blender 파일을 만든다. node blend_dump.mjs 폴더 가 먼저다.  python make_blend.py 폴더 구역 결과.blend
담는 것: 화면에 쓰는 땅, 바위, 돌, 나무 기둥, 얼음, 물의 형상(이름 그대로), 재질 가림(가림), 미리 구운 빛(구운 빛), 해, 풀과 고사리가 서는 자리(점), 걷는 길을 따라 선 카메라.
담지 않는 것: 나무, 풀, 물결, 원경처럼 브라우저가 그때그때 만드는 것. 축은 Blender 기준 (x 서쪽, y 남쪽, z 위), 1 = 1 m."""
import bpy,json,sys,os,numpy as np
D,Z,OUT=sys.argv[1:4];HERE=os.path.dirname(os.path.abspath(__file__));J=json.load(open(f'{D}/{Z}.json'));B=open(f'{D}/{Z}.bin','rb').read()
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.unit_settings.system='METRIC'
F=lambda e,t,k:np.frombuffer(B,t,e[1],e[0]).reshape(-1,k);yz=lambda p:np.stack([p[:,0],-p[:,2],p[:,1]],1)
IMG={}
def img(n):
    if n not in IMG:
        p=f'{HERE}/site/{n}.webp';IMG[n]=bpy.data.images.load(p) if os.path.exists(p) else None
        if IMG[n]: IMG[n].pack()
    return IMG[n]
# 재질: 밑색(그림을 세 방향에서 붙임), 이끼 가림(col 의 둘째 값), 구운 빛은 스스로 내는 빛으로 더한다. 해는 따로 비춘다
K={'rground':('rock_c',(.30,.24,.17),(.16,.24,.06),1),'ground':(None,(.24,.24,.12),None,0),'rrock':('rock_c',(.34,.33,.31),(.13,.20,.05),1),'rstone':('stone_c',(.62,.55,.43),(.15,.21,.07),1),'rwood':('bark',(.36,.25,.16),None,0),'rwheel':('bark',(.20,.14,.10),None,0),
 'rice':(None,(.32,.68,.86),None,0),'rlime':('stone_c',(.92,.84,.70),None,0),'rock_lm':('rock_c',(.34,.31,.27),None,0),'stone_lm':('stone_c',(.60,.52,.40),None,0),'hall_lm':('stone_c',(.60,.52,.40),None,0),'fern':(None,(.16,.36,.08),None,0)}
WATER={'pool','brook','spring','tide','rfall','fall','water','hallwater'};MAT={}
LM={'rock_lm':'cistern_rock_lm','stone_lm':'cistern_stone_lm','hall_lm':'cistern_hall_lm','hallrock_lm':'cistern_hall_lm','hallgate_lm':'cistern_hall_lm'}
def mat(k,irr):
    if (k,irr) in MAT: return MAT[k,irr]
    m=bpy.data.materials.new(k);m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;p=N.get('Principled BSDF') or N.new('ShaderNodeBsdfPrincipled');p.inputs['Roughness'].default_value=.85;MAT[k,irr]=m
    def mix(t,a,b,f=1.):
        n=N.new('ShaderNodeMix');n.data_type='RGBA';n.blend_type=t;n.inputs[0].default_value=f
        for s,v in((n.inputs[6],a),(n.inputs[7],b)):
            if hasattr(v,'links') or hasattr(v,'is_linked'): L.new(v,s)
            else: s.default_value=(*v,1)
        return n
    if k in WATER:
        p.inputs['Base Color'].default_value=(.05,.30,.34,1);p.inputs['Roughness'].default_value=.08;p.inputs['Alpha'].default_value=.55;return m
    t,c,mo,g=K.get(k,('stone_c' if 'hall' in k else None,(.45,.42,.37),None,0));out=None
    if t and img(t):
        co=N.new('ShaderNodeNewGeometry');mp=N.new('ShaderNodeVectorMath');mp.operation='SCALE';mp.inputs[3].default_value=.35;L.new(co.outputs['Position'],mp.inputs[0]);i=N.new('ShaderNodeTexImage');i.image=img(t);i.projection='BOX';i.projection_blend=.25;L.new(mp.outputs[0],i.inputs[0]);out=mix('OVERLAY',c,i.outputs[0],.8).outputs[2]
    else:
        r=N.new('ShaderNodeRGB');r.outputs[0].default_value=(*c,1);out=r.outputs[0]
    if mo and g:
        a=N.new('ShaderNodeAttribute');a.attribute_name='가림';s=N.new('ShaderNodeSeparateColor');L.new(a.outputs['Color'],s.inputs[0]);q=mix('MIX',out,mo);L.new(s.outputs[1],q.inputs[0]);out=q.outputs[2]
    L.new(out,p.inputs['Base Color'])
    if irr:
        if irr=='lm':
            u=N.new('ShaderNodeTexImage');u.image=img(LM[k]);src=u.outputs[0]
        else: a=N.new('ShaderNodeAttribute');a.attribute_name='구운 빛';src=a.outputs['Color']
        L.new(mix('MULTIPLY',out,src).outputs[2],p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=1.
    return m
C={}
def coll(n):
    if n not in C: C[n]=bpy.data.collections.new(n);S.collection.children.link(C[n])
    return C[n]
G={'rground':'땅','ground':'땅','rrock':'바위','rock_lm':'바위','hallrock_lm':'바위','rice':'얼음','rlime':'온천 턱','rwood':'나무 기둥','inst':'풀이 서는 자리'};tri=0;lo=[];hi=[]
for e in J['meshes']:
    P=yz(F(e['pos'],'f4',3));k=e['mat'];me=bpy.data.meshes.new(e['name'])
    if 'idx' in e:
        I=F(e['idx'],'u4',3);n=len(I);tri+=n;me.vertices.add(len(P));me.vertices.foreach_set('co',P.ravel());me.loops.add(n*3);me.loops.foreach_set('vertex_index',I.ravel().astype('i4'));me.polygons.add(n);me.polygons.foreach_set('loop_start',np.arange(n,dtype='i4')*3)
        me.update(calc_edges=True);me.validate(clean_customdata=False);me.shade_smooth() if k in('rground','ground','rice','fern') or k in WATER else None;irr=None
        if len(me.loops)==n*3 and len(me.vertices)==len(P):
            if 'uv' in e:
                q=e['uv'];U=F(q,q[2],q[3]).astype('f4')/({'u2':65535,'u1':255}.get(q[2],1));V=np.stack([U[:,0],U[:,1]],1)[I.ravel()];me.uv_layers.new(name='uv').data.foreach_set('uv',V.ravel())
            if 'col' in e:
                q=e['col'];c=F(q,q[2],4).astype('f4')/(255 if q[2]=='u1' else 1);me.color_attributes.new('가림','FLOAT_COLOR','POINT').data.foreach_set('color',c.astype('f4').ravel())
            if 'irr' in e:
                q=e['irr'];c=F(q,q[2],4).astype('f4')/(255 if q[2]=='u1' else 1);c=c**3*(J.get('irmax') or 1);c[:,3]=1;me.color_attributes.new('구운 빛','FLOAT_COLOR','POINT').data.foreach_set('color',c.astype('f4').ravel());irr='v'
        if k in LM and 'uv' in e: irr='lm'
        me.materials.append(mat(k,irr));lo.append(P.min(0));hi.append(P.max(0))
    else: me.vertices.add(len(P));me.vertices.foreach_set('co',P.ravel());me.update()
    coll('물' if k in WATER else G.get(k,'돌')).objects.link(bpy.data.objects.new(e['name'],me))
from mathutils import Vector
sd=J.get('sundir')
if sd:
    l=bpy.data.lights.new('해','SUN');l.energy=3.2;l.angle=.009;c=np.array(J.get('suncol') or [1,.95,.8]);l.color=(c/c.max()).tolist();o=bpy.data.objects.new('해',l);o.rotation_euler=Vector((sd[0],-sd[2],sd[1])).to_track_quat('Z','Y').to_euler();S.collection.objects.link(o)
w=bpy.data.worlds.new('하늘');S.world=w;w.use_nodes=True;b=w.node_tree.nodes.get('Background')
if b: b.inputs[0].default_value=(.35,.50,.72,1) if Z!='z_cistern' else (0,0,0,1);b.inputs[1].default_value=.25
VIEW={'z_ice':(20.4,87.2,70.7,-.30,.0),'z_gorge':(191,77,26.6,2.36,.12),'z_cistern':(240,70,27,-1.57,0),'z_forest':(300,60,20,-1.57,0),'z_ruins':(436,71,8.9,1.9,0)}.get(Z)
if VIEW:
    import math
    x,y,z,yaw,pit=VIEW;c=bpy.data.cameras.new('걷는 이의 눈');c.lens=24;c.clip_end=2000;o=bpy.data.objects.new('걷는 이의 눈',c);o.location=(x,y,z+1.65);d=Vector((-math.sin(yaw)*math.cos(pit),math.cos(yaw)*math.cos(pit),math.sin(pit)));o.rotation_euler=d.to_track_quat('-Z','Y').to_euler();S.collection.objects.link(o);S.camera=o
for r in('BLENDER_EEVEE_NEXT','BLENDER_EEVEE','CYCLES'):
    try: S.render.engine=r;break
    except TypeError: pass
S.render.resolution_x,S.render.resolution_y=1920,1080
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(OUT),compress=True)
print(Z,'물체',len(bpy.data.objects),'삼각형',tri,'크기',round(os.path.getsize(OUT)/1e6,1),'MB')
if len(sys.argv)>4:
    S.render.engine='CYCLES';S.cycles.samples=12;S.cycles.use_denoising=True;S.cycles.max_bounces=2;S.render.resolution_x,S.render.resolution_y=640,360;S.render.filepath=os.path.abspath(sys.argv[4]);bpy.ops.render.render(write_still=True)
