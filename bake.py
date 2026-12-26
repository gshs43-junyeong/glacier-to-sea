"""구역의 빛을 굽고 꾸러미로 묶는다. bake.py 구역 [표본수] [--fast]
하늘빛과 튕긴 빛은 정점마다(irr), 해는 깊이 그림 한 장(그림자)으로 저장한다."""
import bpy,sys,pickle,time,math,json,os,where,numpy as np
from mathutils import Vector
from layout import *
import zpk,plants
from real import noise3
from scipy.spatial import cKDTree
Z=sys.argv[1];SPP=int(sys.argv[2]) if len(sys.argv)>2 else 96;D=pickle.load(open(f'{Z}.pkl','rb'));OUT=where.OUT;IM=2.5
SN=np.array(SUN[Z],float);SN/=np.linalg.norm(SN);SC=np.array([4.0,2.55,1.35]) if Z=='ruins' else np.array([3.7,2.95,2.15])
BB={'gorge':(120,208,46,110),'ruins':(296,470,-6,112),'forest':(196,328,44,126),'ice':(0,112,40,122)}[Z];BZ={'gorge':(23,56),'ruins':(-1,46),'forest':(14,48),'ice':(48,100)}[Z]   # 그림자를 찍는 범위
rng=np.random.default_rng(8)
# ---------- 바닥: 길과 물 가까이는 잘게 나누고 요철을 준다
P,f,A=D['P'].copy(),D['f'],D['A'].copy();ways=np.concatenate([np.array(curve(p,.5)) for p in(main,forest,trail)])[:,:2];wt=cKDTree(ways);own=D['own'];ICEZ=Z=='ice';from scipy.ndimage import distance_transform_edt
ed_=distance_transform_edt(np.pad(own,1))[1:-1,1:-1]*.5;ins=lambda p:ed_[np.clip(((p[:,0]+40)/.5).astype(int),0,own.shape[0]-1),np.clip(((p[:,1]+10)/.5).astype(int),0,own.shape[1]-1)]
HANG=[]
def refine(P,f,A,sel):
    a=sel(P)[f].all(1);t=f[a];e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);e.sort(1);u,iv=np.unique(e,axis=0,return_inverse=True);iv=iv.ravel();M=(P[u[:,0]]+P[u[:,1]])/2;Am=(A[u[:,0]]+A[u[:,1]])/2;n=len(t);m0,m1,m2=[iv[i*n:(i+1)*n]+len(P) for i in range(3)]
    ue,ct=np.unique(np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1),axis=0,return_counts=True);key=lambda e:e[:,0].astype(np.int64)*(1<<32)+e[:,1];tot=ct[np.searchsorted(key(ue),key(u))];mine=np.bincount(iv,minlength=len(u));HANG.append((np.where(mine<tot)[0]+len(P),u[mine<tot]));return np.concatenate([P,M]),np.concatenate([f[~a],np.stack([t[:,0],m0,m2],1),np.stack([m0,t[:,1],m1],1),np.stack([m2,m1,t[:,2]],1),np.stack([m0,m1,m2],1)]),np.concatenate([A,Am])
near=lambda r:(lambda p:(np.minimum(wt.query(p[:,:2])[0],np.maximum(np.hypot(p[:,0]-178,p[:,1]-76)-5,0) if Z=='gorge' else 99)<r)&(ins(p)>1.2))
P,f,A=refine(P,f,A,near(6.5));P,f,A=refine(P,f,A,near(2.0));dw=wt.query(P[:,:2])[0];fade=np.clip((ins(P)-1.2)/1.5,0,1)
P[:,2]+=fade*(noise3(P*[1,1,0],1.1,3)*.065*np.clip(.25+dw/2.2,0,1)+noise3(P*[1,1,0],.34,2)*.018)
for m,e in HANG: P[m]=(P[e[:,0]]+P[e[:,1]])/2   # 성긴 칸과 만나는 변의 중간점은 직선 위에 둔다
for m,e in HANG:   # 중간점이 놓인 변을 가진 성긴 삼각형을 둘로 나눠 실틈을 없앤다
    ky=lambda a,b:np.minimum(a,b).astype(np.int64)*(1<<32)+np.maximum(a,b);k0=ky(e[:,0],e[:,1]);o_=np.argsort(k0);k0,m0=k0[o_],m[o_]
    for _ in range(3):
        for c in range(3):
            a_,b_,c_=f[:,c],f[:,(c+1)%3],f[:,(c+2)%3];k=ky(a_,b_);j=np.clip(np.searchsorted(k0,k),0,max(len(k0)-1,0));hit=(k0[j]==k) if len(k0) else np.zeros(len(f),bool);t=m0[j[hit]] if hit.any() else np.zeros(0,int)
            if hit.any(): f=np.concatenate([f[~hit],np.stack([a_[hit],t,c_[hit]],1),np.stack([t,b_[hit],c_[hit]],1)])
stair=np.zeros(len(P))
if Z=='gorge':   # 계단 밑의 흙은 디딤돌 위로 올라오지 않게 낮춘다
    q=np.array([p for p in curve(main,.25) if 141<p[0]<176]);stair=np.clip(1.35-cKDTree(q[:,:2]).query(P[:,:2])[0],0,.5)*2;P[:,2]-=stair*.11*fade
if ICEZ:   # 단구 밑에 깔리는 바닥은 낮추고, 굴 벽 뒤에 숨은 바닥은 버린다
    import ice as ice_;P[:,2]=np.where(P[:,0]<3,np.minimum(P[:,2],70.35+np.maximum(P[:,0]+2,0)),P[:,2]);P[:,2]-=ice_.low(P[:,0],P[:,1])*fade;c=P[f].mean(1);d_=np.where(c[:,0]<56,ice_.cave_d(c+[0,0,.5]),-1);S_=ice_.tsam('S',c[:,0],c[:,1],cval=9.);f=f[((d_<1.9)|(c[:,0]>52)|(ice_.zg(c[:,0],c[:,1])-c[:,2]<1.2)|(c[:,1]<58.5)|(c[:,1]>106))&(S_>-.75)];u,i_=np.unique(f,return_inverse=True);P,A,f,dw,fade,stair=P[u],A[u],i_.reshape(-1,3),dw[u],fade[u],stair[u]
def nor(P,f):
    n=np.cross(P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]]);N=np.zeros_like(P)
    for k in range(3): np.add.at(N,f[:,k],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
wetf=getattr(__import__(Z),'wetf')   # 구역 모듈이 젖은 정도를 정한다
path=(1 if Z!='ruins' else 1-.85*np.clip((P[:,0]-396)/8,0,1)*np.clip((432-P[:,0])/6,0,1))*np.clip(1-(dw-.45-noise3(P*[1,1,0],1.5)*.3)/.8,0,1);wet=np.maximum(wetf(P),0);soil=np.clip(noise3(P*[1,1,0],2.4,3)*.5+.5,0,1)
veg=A[:,1]
if Z=='gorge':
    q=np.array([p for p in curve(main,.25) if 139<p[0]<177]);sd_=np.clip(1.5-cKDTree(q[:,:2]).query(P[:,:2])[0]/3,0,1);path=path*(1-.92*np.clip(sd_*1.5,0,1));up_=np.clip((150-P[:,0])/12,0,1);veg=np.clip(np.maximum(veg,(.62+.30*noise3(P*[1,1,0],5.5,3))*np.maximum(np.maximum(up_,sd_),.62)),0,1)   # 계단 옆 자갈을 없애고 상류 언덕을 풀밭으로
if ICEZ:
    e_=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));w_=np.exp(-np.maximum(ice_.tsam('S',P[:,0],P[:,1],cval=9.),0)/2.2);veg=np.clip((.62+.30*noise3(P*[1,1,0],5.5,3))*np.maximum(e_(80,101,P[:,0]),1.15*w_*e_(64,72,P[:,0])),0,1);path=np.maximum(path,.55*e_(72,62,P[:,0])*np.clip(.6+noise3(P*[1,1,0],2.6,3),0,1))
GC=np.stack([wet,veg*(1-path*.9),path,soil],1);ms=[('ground','rground',P,f,nor(P,f),GC,None)]
G={}
for r in D['R']: G.setdefault(r[0],[]).append(r[1:])
for m,L in G.items():
    o=0;q=[[] for _ in L[0]]
    for t in L:
        for k,v in enumerate(t): q[k].append(v+o if k==1 else v)
        o+=len(t[0])
    q=[np.concatenate(v) for v in q];ms.append((m,{'rock':'rrock','gravel':'rrock','stone':'rstone','pool':'pool','brook':'brook','fall':'rfall','wood':'rwood','wheel':'rwheel','lamp':'rlamp','tide':'tide','ice':'rice','lime':'rlime','spring':'spring'}[m],q[0],q[1],q[2],q[3],q[4] if len(q)>4 else None))
print({m[0]:len(m[3]) for m in ms},flush=True)
# ---------- 식물 원본과 자리
KIND={'fern':(plants.fern,4),'broad':(plants.broad,2),'vine':(plants.vine,2),'grass':(plants.grass,4),'turf':(lambda s:plants.grass(s+40,18),3),'tuft':(lambda s:plants.grass(s+70,15,1.35),4),'flower':(plants.flower,1)};BASE={k:[fn(s+1) for s in range(n)] for k,(fn,n) in KIND.items()}
I=[(k,)+tuple(r) for k,*r in D['I']];IA=np.array([r[1:] for r in I],float);IK=np.array([r[0] for r in I]);IV=np.array([rng.integers(len(BASE[k])) for k in IK]);
cc=np.floor(IA[:,:2]/(30 if Z in('ruins','forest') else 20)).astype(int)
for k,nk in(('grass',1),('fern',2),('turf',1),('tuft',1),('broad',1),('vine',1)):   # 20 m 칸마다 원본 가짓수를 줄여 그리기 호출을 아낀다
    m=IK==k;h=(cc[m]*[7,13]).sum(1);IV[m]=(h+IV[m]%nk)%len(BASE[k])
IN=IA[:,5:8]/np.linalg.norm(IA[:,5:8],axis=1,keepdims=True)
def place(k,v):
    """원본을 자리마다 놓은 메시 (굽기와 그림자용)"""
    m=(IK==k)&(IV==v);V,F,N,U=BASE[k][v];a=IA[m];c,s=np.cos(a[:,4]),np.sin(a[:,4]);n=IN[m];t=np.cross(np.array([0,1.,0]),n);t/=np.linalg.norm(t,axis=1,keepdims=True);b=np.cross(n,t);VX,VY,VZ=V[None,:,0],V[None,:,1],V[None,:,2]
    if k in('fern','broad'): px_,pz_=a[:,:1],-a[:,1:2];r1=px_*7.3+pz_*3.1;r2=px_*2.9-pz_*8.3;a0=np.arctan2(-VY,VX);l0=np.hypot(VX,VY);a1=.30*np.sin(2*a0+r1)+.20*np.sin(3*a0+r2);l1=1+.26*np.sin(a0+r2)+.14*np.sin(2*a0-r1);VX=np.cos(a0+a1)*l0*l1;VZ=VZ*(1+.16*np.sin(a0+r1));VY=-np.sin(a0+a1)*l0*l1   # site/real.js 의 FE 와 같은 식
    X=VX*c[:,None]-VY*s[:,None];Y=VX*s[:,None]+VY*c[:,None]
    W=(t[:,None]*X[...,None]+b[:,None]*Y[...,None]+n[:,None]*VZ[...,None])*a[:,3][:,None,None]+a[:,None,:3];return W.reshape(-1,3),(F[None]+np.arange(m.sum())[:,None,None]*len(V)).reshape(-1,3),np.tile(U,(m.sum(),1))
# ---------- Blender 장면
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;Co=S.collection
def mk(n,V,F,mat=None,uv=None):
    m=bpy.data.meshes.new(n);m.vertices.add(len(V));m.vertices.foreach_set('co',np.asarray(V,np.float32).ravel());m.loops.add(F.size);m.loops.foreach_set('vertex_index',F.astype(np.int32).ravel());m.polygons.add(len(F));m.polygons.foreach_set('loop_start',np.arange(0,F.size,3,dtype=np.int32));m.update();m.polygons.foreach_set('use_smooth',np.ones(len(F),bool))
    if uv is not None: m.uv_layers.new(name='uv').data.foreach_set('uv',np.asarray(uv,np.float32)[F.ravel()].ravel())
    o=bpy.data.objects.new(n,m);Co.objects.link(o)
    if mat: m.materials.append(mat)
    return o
ICE_E=lambda C,U:C[:,:3]**3*np.array([2.6,2.75,2.9])*(1-U[:,:1])   # site/real.js 의 rice 와 같은 식
def mat(n,c,img=None):
    m=bpy.data.materials.new(n);m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=1;b.inputs['Specular IOR Level'].default_value=0
    if img: t=nt.nodes.new('ShaderNodeTexImage');t.image=img;nt.links.new(t.outputs['Alpha'],b.inputs['Alpha'])
    return m
img=bpy.data.images.load(where.asset('plants.webp',OUT));MT={'ground':mat('g',(.085,.095,.045)),'rock':mat('r',(.095,.10,.095)),'gravel':mat('rg',(.10,.10,.09)),'stone':mat('s',(.34,.31,.25)),'leaf':mat('l',(.06,.12,.025),img),'grass':mat('gr',(.09,.14,.03)),'oth':mat('o',(.12,.14,.07)),'fall':mat('f',(.7,.75,.78)),'wood':mat('w',(.17,.14,.11)),'wheel':mat('wh',(.10,.08,.06)),'lamp':mat('lm',(.8,.7,.5)),'lime':mat('lime',(.66,.60,.50))}
def icemat():
    m=mat('ice',(.42,.60,.68));nt=m.node_tree;b=nt.nodes['Principled BSDF'];a=nt.nodes.new('ShaderNodeVertexColor');a.layer_name='E';c=nt.nodes.new('ShaderNodeVertexColor');c.layer_name='A';nt.links.new(c.outputs['Color'],b.inputs['Base Color']);nt.links.new(a.outputs['Color'],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=1;m.cycles.emission_sampling='NONE';return m
if ICEZ: MT['ice']=icemat()
ob={};
for n,_,V,F,N,C,U in ms:
    if n in('pool','brook','tide','spring'): continue
    ob[n]=mk(n,V,F,MT[n])
    if n=='ice':   # 얼음을 지나온 빛은 스스로 내는 빛으로 넣어 서로 비추게 한다
        x_=U[:,:1];Em=ICE_E(C,U);Al=np.array([.42,.60,.68])*(1-x_)+np.array([.74,.79,.84])*x_
        for k_,q_ in(('E',Em),('A',Al)): ob[n].data.color_attributes.new(k_,'FLOAT_COLOR','POINT').data.foreach_set('color',np.concatenate([q_,np.ones((len(q_),1))],1).astype(np.float32).ravel())
for k in KIND:
    for v in range(len(BASE[k])): W,F,U=place(k,v);len(F) and ob.__setitem__(f'{k}{v}',mk(f'{k}{v}',W,F,MT['grass'] if k in('grass','turf','tuft') else MT['leaf'],U))
H,X,Y=D['H'],D['X'],D['Y'];o2=D['own'][::2,::2];i,j=np.where((~o2)&((X[:-1,:-1]>225) if Z=='ruins' else (X[:-1,:-1]<(170 if ICEZ else 350 if Z=='forest' else 290)))[:o2.shape[0],:o2.shape[1]]);n1=H.shape[1];v=lambda a,b:a*n1+b;F=np.concatenate([np.stack([v(i,j),v(i+1,j),v(i+1,j+1)],1),np.stack([v(i,j),v(i+1,j+1),v(i,j+1)],1)]);ob['far']=mk('far',np.stack([X,Y,H],-1).reshape(-1,3),F,MT['oth'])
for k,(m,V,F) in enumerate(D['oth']):
    if V[:,0].max()>225 if Z=='ruins' else V[:,0].min()<(150 if ICEZ else 345 if Z=='forest' else 300) and V[:,0].max()>60: ob[f'o{k}']=mk(f'o{k}',V,F,MT['oth'])
# 숲 나무: 가벼운 단계를 자리마다 놓는다(잎은 알파로 오린다). 구역에서 40 m 넘게 떨어진 나무는 뺀다
limg=bpy.data.images.load(where.asset('leaf_c.webp',OUT));MT['tleaf']=mat('tl',(.06,.11,.03),limg);nt=MT['tleaf'].node_tree;bs=nt.nodes['Principled BSDF'];tb=nt.nodes.new('ShaderNodeBsdfTranslucent');tb.inputs[0].default_value=(.075,.12,.025,1);tp=nt.nodes.new('ShaderNodeBsdfTransparent');m1=nt.nodes.new('ShaderNodeMixShader');m1.inputs[0].default_value=.42;m2=nt.nodes.new('ShaderNodeMixShader');nt.links.new(bs.inputs['Alpha'].links[0].from_socket,(op:=nt.nodes.new('ShaderNodeMath')).inputs[0]);op.operation='MULTIPLY';op.inputs[1].default_value=.42 if Z=='forest' else .75;nt.links.new(op.outputs[0],m2.inputs[0]);[nt.links.remove(l) for l in list(bs.inputs['Alpha'].links)];bs.inputs['Alpha'].default_value=1;nt.links.new(bs.outputs[0],m1.inputs[1]);nt.links.new(tb.outputs[0],m1.inputs[2]);nt.links.new(tp.outputs[0],m2.inputs[1]);nt.links.new(m1.outputs[0],m2.inputs[2]);nt.links.new(m2.outputs[0],[n_ for n_ in nt.nodes if n_.type=='OUTPUT_MATERIAL'][0].inputs[0]);TK=pickle.load(open('trees.pkl' if os.path.exists('trees.pkl') else where.tmp()+'tree/trees.pkl','rb'));tm={};nt_=0
for k,x,y,z,s_,r_,*_ in json.load(open(where.asset('treesites.json',OUT))):
    if not(BB[0]-40<x<BB[1]+40 and BB[2]-40<-z<BB[3]+40): continue
    # 형태 번호(돌림에 더한 바퀴 수): 좌우 뒤집기와 비틀림. site/tree.js 의 VS 와 같은 식
    qf=int(r_//(2*math.pi));tw=round((qf//2-2)*.065*s_,2);key=(k,qf&1,tw)
    if key not in tm:
        V,F,N,U,A_=TK[k][1];lf=np.round(A_[F[:,0],0]*255)==0;tm[key]=[];c_,s__=np.cos(tw*V[:,2]),np.sin(tw*V[:,2]);X_=-V[:,0] if qf&1 else V[:,0];V=np.stack([c_*X_-s__*V[:,1],s__*X_+c_*V[:,1],V[:,2]],1)
        for w_,mt_ in((lf,'tleaf'),(~lf,'oth')):
            if w_.any(): o=mk(f't_{len(tm)}'+mt_,V,F[w_],MT[mt_],U*[1,-1]+[0,1]);tm[key].append((mt_,o.data));bpy.data.objects.remove(o)
    for mt_,me in tm[key]: o=bpy.data.objects.new('tr',me);Co.objects.link(o);o.location=(x,-z,y);o.rotation_euler=(0,0,r_);o.scale=(s_,)*3
    nt_+=1
if Z=='forest':   # 영혼 나무: 세계 좌표 그대로 놓는다. 줄기는 막고 잎 카드는 비친다
    from spirit_tree import occluder
    tm['spirit']=[]
    for n_,V,F,k_,*u_ in occluder():
        mt_='tleaf' if k_=='leaf' else 'oth';o=mk('spirit_'+k_,V,F,MT[mt_],u_[0] if u_ else None);tm['spirit'].append((mt_,o.data));nt_+=1
print('굽는 나무',nt_,flush=True)
# 식물 자리의 빛을 재는 작은 삼각형: 다른 물체에는 보이지 않는다
e=.02;pv=IA[:,:3]+IN*np.where(np.isin(IK,('grass','turf','tuft')),.16,.28)[:,None]*IA[:,3:4];W=np.stack([pv+[e,0,0],pv+[-e,e,0],pv+[-e,-e,0]],1).reshape(-1,3);pr=mk('probe',W,np.arange(len(W)).reshape(-1,3),MT['oth']);
for a in('visible_diffuse','visible_shadow','visible_glossy','visible_transmission'): setattr(pr,a,False)
S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=SPP;S.cycles.max_bounces=5;S.cycles.diffuse_bounces=4;S.cycles.transparent_max_bounces=16 if Z=='forest' else 8;S.cycles.use_denoising=False;S.render.bake.target='VERTEX_COLORS';S.cycles.sample_clamp_indirect=4
# 하늘: 뷰어의 skyc 와 같은 식
def skyc(d):
    ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));y=np.maximum(d[...,2],0);s=np.maximum(d@SN,0);low=1-ss(.12,.7,SN[2]);mx=lambda a,b,t:np.array(a)*(1-t)+np.array(b)*t;z=mx((.09,.25,.62),(.09,.21,.52),low);p=(s**1.6)[...,None];hz=mx((.55,.75,.98),0*p+mx((.62,.70,.86),(1.5,.86,.42),p),low);k=(1-np.exp(-y*3.2))[...,None];return hz*(1-k)+z*k+np.array((1,.66,.36))*((s**6*.28+s**48*.6)*(1-np.exp(-(d[...,2]+.12)*14)).clip(0))[...,None]
w,h_=512,256;az=(np.arange(w)+.5)/w*2*np.pi;el=(np.arange(h_)+.5)/h_*np.pi-np.pi/2;E,Az=np.meshgrid(el,az,indexing='ij');d=np.stack([np.cos(E)*-np.cos(Az),np.cos(E)*-np.sin(Az),np.sin(E)],-1);d=np.stack([d[...,0],d[...,1],d[...,2]],-1);c=np.where(d[...,2:]>-.02,skyc(d),np.array([.10,.10,.07]))
im=bpy.data.images.new('sky',w,h_,float_buffer=True);im.pixels.foreach_set(np.concatenate([c,np.ones((h_,w,1))],-1).astype(np.float32).ravel());wd=bpy.data.worlds.new('w');S.world=wd;wd.use_nodes=True;nt=wd.node_tree;t=nt.nodes.new('ShaderNodeTexEnvironment');t.image=im;t.interpolation='Linear';nt.links.new(t.outputs[0],nt.nodes['Background'].inputs[0])
lt=bpy.data.lights.new('sun','SUN');lt.energy=float(np.pi);lt.color=SC;lt.angle=.01;so=bpy.data.objects.new('sun',lt);Co.objects.link(so);so.rotation_euler=Vector(SN).to_track_quat('Z','Y').to_euler()
bg=nt.nodes['Background'].inputs[1]
def bake(o,direct):
    m=o.data;m.color_attributes.new('b','FLOAT_COLOR','CORNER') if 'b' not in m.color_attributes else 0;m.color_attributes.active_color=m.color_attributes['b'];bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'} if direct else {'INDIRECT'});a=np.empty(len(m.loops)*4,np.float32);m.color_attributes['b'].data.foreach_get('color',a);a=a.reshape(-1,4)[:,:3];vi=np.empty(len(m.loops),np.int32);m.loops.foreach_get('vertex_index',vi);n=len(m.vertices);s=np.stack([np.bincount(vi,a[:,k],n) for k in range(3)],1);return s/np.maximum(np.bincount(vi,minlength=n),1)[:,None]
glow=lambda v:MT['ice'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].__setattr__('default_value',v) if ICEZ else None
IR={}
for n in('ground','rock','gravel','stone','fall','wood','wheel','ice','lime','probe'):
    if n!='probe' and n not in ob: continue
    o=pr if n=='probe' else ob[n];t0=time.time();so.hide_render=True;bg.default_value=1;a=bake(o,True);so.hide_render=False;bg.default_value=0;glow(0);b=bake(o,False);glow(1);IR[n]=a+b;print('굽기',n,len(a),round(time.time()-t0),'초 하늘',a.mean(0).round(2),'튕긴 해',b.mean(0).round(3),flush=True)
np.savez(f'{Z}_irr.npz',**IR)
if ICEZ:   # 굴 안에서 본 둘레 그림: 얼음과 물에 비치는 모습으로 쓴다
    from PIL import Image;so.hide_render=False;bg.default_value=1;pr.hide_render=True;cm=bpy.data.cameras.new('p');cm.type='PANO';cm.panorama_type='EQUIRECTANGULAR';cm.clip_start=.05;pc=bpy.data.objects.new('p',cm);Co.objects.link(pc);S.camera=pc;PR=[];sheets_=[];S.cycles.samples=max(48,SPP);S.render.resolution_x=256;S.render.resolution_y=128;S.view_settings.view_transform='Raw';S.render.image_settings.file_format='OPEN_EXR';S.render.image_settings.color_depth='32';S.render.image_settings.color_mode='RGBA';S.render.filepath=os.path.abspath('pano.exr')
    for x_ in(1,10,20.5,31,41,50,57.5):
        i=int(np.abs(ice_.CC[:,0]-x_).argmin());c_=ice_.CC[i]+[0,0,2.3];pc.location=c_;pc.rotation_euler=(math.pi/2,0,0);bpy.ops.render.render(write_still=True);r=bpy.data.images.load(S.render.filepath,check_existing=False);q=np.empty(256*128*4,np.float32);r.pixels.foreach_get(q);bpy.data.images.remove(r);sheets_.append(q.reshape(128,256,4)[::-1,:,:3]);PR.append([round(float(v),3) for v in(c_[0],c_[2],-c_[1])])
    os.remove('pano.exr');Image.fromarray(np.round(np.cbrt(np.clip(np.concatenate(sheets_)/4,0,1))*255).astype(np.uint8)).save(OUT+'ice_env.webp',quality=92,method=6);D['info']['probes']=PR;pr.hide_render=False;S.cycles.samples=SPP;print('둘레 그림',len(PR),flush=True)
# ---------- 정점 빛의 잡음을 줄인다: 가까운 정점 중 법선이 비슷한 것끼리 평균
def smooth(V,N,a,r=.45,k=10):
    d,i=cKDTree(V).query(V,k=k,workers=-1);w=np.exp(-(d/r)**2*2)*np.clip((N[i]*N[:,None]).sum(-1),0,1)**6;return (a[i]*w[...,None]).sum(1)/np.maximum(w.sum(1),1e-6)[:,None]
for n,_,V,F,N,C,U in ms:
    if n in IR and n!='fall': IR[n]=smooth(V,N,IR[n],.6 if n=='ground' else .4)
IR['probe']=IR['probe'].reshape(-1,3,3).mean(1);IR['probe']=np.maximum(IR['probe'],.7*np.median(IR['probe'][cKDTree(IA[:,:3]).query(IA[:,:3],k=10)[1]],1))   # 바위에 묻혀 검게 나온 자리는 이웃 값으로
np.savez(f'{Z}_irr.npz',**IR)
# ---------- 해 그림자: 해 쪽에서 본 깊이
u=np.cross([0,0,1.],SN);u/=np.linalg.norm(u);vv=np.cross(SN,u);cr=np.array([(x,y,z) for x in BB[:2] for y in BB[2:] for z in BZ]);a,b=cr@u,cr@vv;W_=3072;sz=a.max()-a.min();Hh=int(np.ceil((b.max()-b.min())/sz*W_/16)*16);ce=u*(a.max()+a.min())/2+vv*(b.max()+b.min())/2;far_=(cr@SN).max()+70;cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=sz;cam.clip_end=600;cam.clip_start=.1;co=bpy.data.objects.new('c',cam);Co.objects.link(co);from mathutils import Matrix
co.matrix_world=Matrix([[u[0],vv[0],SN[0],0],[u[1],vv[1],SN[1],0],[u[2],vv[2],SN[2],0],[0,0,0,1]]);co.location=Vector(ce+SN*far_);S.camera=co
def dm(img):
    m=bpy.data.materials.new('d');m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();o=nt.nodes.new('ShaderNodeOutputMaterial');e=nt.nodes.new('ShaderNodeEmission');g=nt.nodes.new('ShaderNodeNewGeometry');v=nt.nodes.new('ShaderNodeVectorMath');v.operation='DOT_PRODUCT';v.inputs[1].default_value=SN;nt.links.new(g.outputs['Position'],v.inputs[0]);nt.links.new(v.outputs['Value'],e.inputs['Color']);s=e
    if img: t=nt.nodes.new('ShaderNodeTexImage');t.image=img;t.interpolation='Closest';r=nt.nodes.new('ShaderNodeMath');r.operation='GREATER_THAN';r.inputs[1].default_value=.5;x=nt.nodes.new('ShaderNodeMixShader');tr=nt.nodes.new('ShaderNodeBsdfTransparent');nt.links.new(t.outputs['Alpha'],r.inputs[0]);nt.links.new(r.outputs[0],x.inputs[0]);nt.links.new(tr.outputs[0],x.inputs[1]);nt.links.new(e.outputs[0],x.inputs[2]);s=x
    nt.links.new(s.outputs[0],o.inputs['Surface']);return m
d0,d1=dm(None),dm(img)
dl=dm(limg)
for L_ in tm.values():
    for mt_,me in L_: me.materials[0]=dl if mt_=='tleaf' else d0
for n,o in ob.items(): o.data.materials[0]=d1 if n[:-1] in('fern','broad','vine','flower') else d0
pr.hide_render=True
if 'fall' in ob: ob['fall'].hide_render=True
so.hide_render=True;bg.default_value=0;S.cycles.samples=1;S.cycles.use_adaptive_sampling=False;S.cycles.pixel_filter_type='BOX';S.cycles.filter_width=.01;S.render.resolution_x=W_;S.render.resolution_y=Hh;S.view_settings.view_transform='Raw';S.render.image_settings.file_format='OPEN_EXR';S.render.image_settings.color_depth='32';S.render.image_settings.color_mode='RGBA';S.render.film_transparent=True;S.render.filepath=os.path.abspath('shadow.exr');t0=time.time();bpy.ops.render.render(write_still=True);r=bpy.data.images.load(os.path.abspath('shadow.exr'));q=np.empty(W_*Hh*4,np.float32);r.pixels.foreach_get(q);q=q.reshape(Hh,W_,4);dep=np.where(q[...,3]>.5,q[...,0],-1e3);os.remove('shadow.exr')
d0_=float((cr@SN).min()-6);ds=float((cr@SN).max()+45-d0_);Q=np.clip(np.round((dep-d0_)/ds*65535),0,65535).astype(np.int64);print('그림자',W_,Hh,'칸',round(sz/W_*100,1),'cm',round(time.time()-t0),'초',flush=True)
np.savez_compressed(f'{Z}_shadow.npz',Q=Q.astype(np.uint16),u=u,v=vv,ce=ce,sz=sz,d0=d0_,ds=ds)
pickle.dump(dict(ms=ms,I=(IA,IK,IV,IN),BASE=BASE,walk=D['walk'],SN=SN,SC=SC,info=D.get('info',{})),open(f'{Z}_ms.pkl','wb'))
