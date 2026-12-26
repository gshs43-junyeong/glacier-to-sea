"""tunnel_geo.py 의 형상에 빛을 구워 site/tn_in.png(협곡 쪽 굴), site/tn_out.png(유적 쪽 돌문)로 묶는다. tunnel_bake.py [표본수] [in|out]
굴은 빛의 세기(irr)와 함께 어느 쪽에서 많이 오는지(col.xyz)를 담는다. 화면에서 잔 굴곡이 그 방향으로 음영을 얻는다."""
import bpy,sys,os,pickle,time,math,where,numpy as np
from mathutils import Vector
from scipy.spatial import cKDTree
from layout import *
import zpk
from tunnel_geo import HERE,at,fr,gate,P0,TO,LO,OUTP,S as SL_,ALC
from real import nrm
SPP=int(sys.argv[1]) if len(sys.argv)>1 else 24;WHO=sys.argv[2] if len(sys.argv)>2 else 'in,out';OUT=where.OUT;IM=2.5;D=pickle.load(open(HERE+'/tunnel.pkl','rb'))
def scene(zone,ex=3.0):
    bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.device='CPU';S.render.threads_mode='FIXED';S.render.threads=3;S.cycles.samples=SPP;S.cycles.max_bounces=8;S.cycles.diffuse_bounces=7;S.cycles.use_denoising=False;S.render.bake.target='VERTEX_COLORS';S.cycles.sample_clamp_indirect=6
    SN=np.array(SUN[zone],float);SN/=np.linalg.norm(SN);SC=np.array([4.0,2.55,1.35]) if zone=='ruins' else np.array([3.7,2.95,2.15])
    def skyc(d):
        ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));y=np.maximum(d[...,2],0);s=np.maximum(d@SN,0);low=1-ss(.12,.7,SN[2]);mx=lambda a,b,t:np.array(a)*(1-t)+np.array(b)*t;z=mx((.09,.25,.62),(.09,.21,.52),low);p=(s**1.6)[...,None];hz=mx((.55,.75,.98),0*p+mx((.62,.70,.86),(1.5,.86,.42),p),low);k=(1-np.exp(-y*3.2))[...,None];return hz*(1-k)+z*k+np.array((1,.66,.36))*((s**6*.28+s**48*.6)*(1-np.exp(-(d[...,2]+.12)*14)).clip(0))[...,None]
    w,h_=512,256;az=(np.arange(w)+.5)/w*2*np.pi;el=(np.arange(h_)+.5)/h_*np.pi-np.pi/2;E,Az=np.meshgrid(el,az,indexing='ij');d=np.stack([np.cos(E)*-np.cos(Az),np.cos(E)*-np.sin(Az),np.sin(E)],-1);c=np.where(d[...,2:]>-.02,skyc(d),np.array([.10,.10,.07]))
    im=bpy.data.images.new('sky',w,h_,float_buffer=True);im.pixels.foreach_set(np.concatenate([c,np.ones((h_,w,1))],-1).astype(np.float32).ravel());wd=bpy.data.worlds.new('w');S.world=wd;wd.use_nodes=True;nt=wd.node_tree;t=nt.nodes.new('ShaderNodeTexEnvironment');t.image=im;nt.links.new(t.outputs[0],nt.nodes['Background'].inputs[0])
    lt=bpy.data.lights.new('sun','SUN');lt.energy=float(np.pi);lt.color=SC;lt.angle=.01;so=bpy.data.objects.new('sun',lt);S.collection.objects.link(so);so.rotation_euler=Vector(SN).to_track_quat('Z','Y').to_euler();return S,so,nt.nodes['Background'].inputs[1]
def mk(n,V,F,alb,emit=None,N=None):
    m=bpy.data.meshes.new(n);m.vertices.add(len(V));m.vertices.foreach_set('co',np.asarray(V,np.float32).ravel());m.loops.add(F.size);m.loops.foreach_set('vertex_index',F.astype(np.int32).ravel());m.polygons.add(len(F));m.polygons.foreach_set('loop_start',np.arange(0,F.size,3,dtype=np.int32));m.update();m.polygons.foreach_set('use_smooth',np.ones(len(F),bool));o=bpy.data.objects.new(n,m);bpy.context.scene.collection.objects.link(o)
    a=bpy.data.materials.new(n);a.use_nodes=True;nt=a.node_tree;b=nt.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*alb,1);b.inputs['Roughness'].default_value=1;b.inputs['Specular IOR Level'].default_value=0;m.materials.append(a)
    if emit is not None: b.inputs['Emission Color'].default_value=(*[float(v)/max(emit) for v in emit],1);b.inputs['Emission Strength'].default_value=float(max(emit))
    if N is not None:
        m.attributes.new('nb','FLOAT_VECTOR','POINT');q=nt.nodes.new('ShaderNodeAttribute');q.attribute_name='nb';nt.links.new(q.outputs['Vector'],b.inputs['Normal']);setn(o,N)
    return o
def setn(o,N): o.data.attributes['nb'].data.foreach_set('vector',np.asarray(N,np.float32).ravel());o.data.update()
def bake(o,direct=True):
    m=o.data;'b' in m.color_attributes or m.color_attributes.new('b','FLOAT_COLOR','CORNER');m.color_attributes.active_color=m.color_attributes['b'];bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'} if direct else {'INDIRECT'});a=np.empty(len(m.loops)*4,np.float32);m.color_attributes['b'].data.foreach_get('color',a);a=a.reshape(-1,4)[:,:3];vi=np.empty(len(m.loops),np.int32);m.loops.foreach_get('vertex_index',vi);n=len(m.vertices);s=np.stack([np.bincount(vi,a[:,k],n) for k in range(3)],1);return s/np.maximum(np.bincount(vi,minlength=n),1)[:,None]
def smooth(V,N,a,r=.4,k=12):
    d,i=cKDTree(V).query(V,k=k);w=np.exp(-(d/r)**2*2)*np.clip((N[i]*N[:,None]).sum(-1),0,1)**6;return (a[i]*w[...,None]).sum(1)/np.maximum(w.sum(1),1e-6)[:,None]
def env(zone,sel):
    for n,_,V,F,N,C,U in pickle.load(open(next(p for p in(where.HERE+zone+'_ms.pkl',where.SRC+zone+'_ms.pkl') if os.path.exists(p)),'rb'))['ms']:
        if n in('pool','brook','fall','tide','lamp') or n.startswith('spring'): continue
        F=F[sel(V[F].mean(1))]
        if len(F): u,i=np.unique(F,return_inverse=True);mk('e_'+n,V[u],i.reshape(-1,3),{'stone':(.34,.31,.25),'ground':(.085,.095,.045)}.get(n,(.10,.10,.095)))
enc=lambda a:np.cbrt(np.clip(a/IM,0,1))
if 'in' in WHO:
    V,F,N,cav,uv,kind=D['inn'];S,so,bg=scene('gorge');t0=time.time();env('gorge',lambda c:(c[:,0]>150)&(np.hypot(c[:,0]-200,c[:,1]-72)<46)&~((gate(c)>.35)&(gate(c)<9)&(np.abs(fr(c)[1])<1.95)&(c[:,2]<fr(c)[2]+2.9)&(c[:,2]>20)));sV,sF=D['shell'];c=sV[sF].mean(1)
    # 저수조 쪽에서 드는 빛과 천장 틈으로 드는 하늘빛. 저수조는 자체 재질이 따로 있어 세기만 맞춘 빛판으로 놓는다
    y=lambda s:at(s)[0]
    e=y(SL_[-1]+1.4);n_=np.array([1,.45]);n_/=np.linalg.norm(n_);q=np.array([-n_[1],n_[0]]);P=np.array([[*(e[:2]+n_*1.6+q*a),18.3+b] for a,b in((-3.2,0),(3.2,0),(3.2,5),(-3.2,5))]);mk('hall',P,np.array([[0,1,2],[0,2,3]]),(0,0,0),(.20,.29,.28))
    p=np.array(D['info']['top']);z=y(ALC[0])[2]+6.05;P=p+np.array([[a,b,0] for a,b in((-1.6,-.9),(1.6,-.9),(1.6,.9),(-1.6,.9))]);P[:,2]=z;mk('crack',P,np.array([[0,1,2],[0,2,3]]),(0,0,0),(6.0,7.2,7.6))
    P=np.array([[200.95+.6*a,71.5+.8*a,26.3+b] for a,b in((-1.3,0),(1.3,0),(1.3,2.4),(-1.3,2.4))]);mk('gate',P,np.array([[0,1,2],[0,2,3]]),(0,0,0),(.72,.86,1.05))   # 돌문으로 드는 빛. 협곡 바닥은 그늘이라 그대로 구우면 두 걸음 만에 캄캄하다
    P=np.array([[x,y_,z_] for x in(203.6,241) for y_ in(55,74) for z_ in(15,31.5)],float);mk('hood',P,np.array([[4,6,7],[4,7,5],[0,4,5],[0,5,1],[2,3,7],[2,7,6],[0,2,6],[0,6,4],[1,5,7],[1,7,3]]),(.02,.02,.02))   # 산속: 하늘과 해를 막는다
    o=mk('tube',V,F,(.36,.35,.33),None,N);N=N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-6);N[np.linalg.norm(N,axis=1)<.5]=[0,0,1.];up=np.where(np.abs(N[:,2:])<.9,[[0,0,1.]],[[1.,0,0]]);t=np.cross(up,N);t/=np.linalg.norm(t,axis=1,keepdims=True);b=np.cross(N,t);B=[N]+[N*.62+(t*math.cos(a)+b*math.sin(a))*.785 for a in(math.pi/2,math.pi*7/6,math.pi*11/6)];E=[]
    for k in range(4): setn(o,B[k]);E.append(bake(o));print('굴',k,E[-1].mean(0).round(4),round(time.time()-t0),'초',flush=True)
    E=np.array(E);E[:, ~np.isfinite(E).all((0,2))]=0;lum=E@np.array([.3,.55,.15]);lum=np.stack([smooth(V,N,l[:,None])[:,0] for l in lum],1);E0=smooth(V,N,E[0])
    A=np.stack([np.concatenate([np.ones((len(V),1)),B[k]],1) for k in range(4)],1);X=np.linalg.solve(A+np.eye(4)*1e-6,lum[...,None])[...,0];Bd=X[:,1:]/np.maximum(lum[:,:1],1e-5);ln=np.linalg.norm(Bd,axis=1,keepdims=True);Bd*=np.minimum(1,1.4/np.maximum(ln,1e-6))
    B3=zpk.to3(Bd);col=np.concatenate([B3/3+.5,cav[:,None]],1);s_=fr(V)[0];ms=[]
    for k,(a,b) in enumerate(((-9,ALC[0]+4),(ALC[0]+4,99))): m=(s_[F].mean(1)>=a)&(s_[F].mean(1)<b);ms.append((f'in{k}','tn',zpk.mesh(V,F[m],N,uv=uv,col=col,lit=kind/8,irr=enc(E0))))
    for a in range(0,42,4): m=(s_>a)&(s_<a+4)&(kind<2);print('거리',a,'빛',E0[m].mean(0).round(4),'가장 어두운 1/10',np.percentile(E0[m]@[.3,.55,.15],10).round(4))
    print('꾸러미 KB',zpk.save(OUT+'tn_in.png',ms,None,D['info'])//1000)
if 'out' in WHO:
    S,so,bg=scene('ruins')
    def keep(c): d=c[:,:2]-P0[:2];s,l=d@TO,d@LO;return (c[:,0]>288)&(np.hypot(c[:,0]-301,c[:,1]-47)<40)&~((s>-6)&(s<.1)&(np.abs(l)<2.05)&(c[:,2]<P0[2]+3.3))
    env('ruins',keep);from build_ground import tube,EX;V,F=tube(EX,2.0,1.35,True,8,ring=36);c=V[F].mean(1);F=F[((c[:,:2]-P0[:2])@TO<-2.9)];mk('ex',V,F,(.2,.19,.17));t0=time.time();obs=[mk(n,*D[k][:2],a) for n,k,a in(('stone','out',(.34,.31,.25)),('rock','rock',(.10,.10,.095)))];ms=[]
    from real import noise3
    for o,k,mat in zip(obs,('out','rock'),('rstone','rrock')):
        V,F,N=D[k][:3];so.hide_render=True;bg.default_value=1;a=bake(o,True);so.hide_render=False;bg.default_value=0;b=bake(o,False);E=smooth(V,N,a+b,.3);d=V[:,:2]-P0[:2];s,l=d@TO,d@LO;n=noise3(V,1.1);wet=np.clip((16.75-V[:,2])/.5,0,1)*(l<-1.6)*np.clip(1.6-np.abs(l+3.0)/2.2,0,1)
        moss=np.clip(.06+.35*np.clip(n,0,1)+.35*np.clip((V[:,2]-20.8)/.6,0,1)*np.clip(N[:,2]+.4,0,1)+.4*np.clip((16.9-V[:,2])/.8,0,1)*(l<-1.6),0,.85)*np.where((s<-.5)&(np.abs(l)<2.2)&(V[:,2]<20.6),.15,1);tint=np.clip(.5+.28*noise3(np.c_[np.floor(V[:,:2]*1.7)/1.7,np.floor(V[:,2]*2.3)/2.3],.8),0,1);cv=np.clip(.55+E@[.3,.55,.15]*1.5,.5,1) if k=='rock' else np.ones(len(V))
        ms.append((k,mat,zpk.mesh(V,F,N,col=np.stack([wet,moss,tint,cv],1),uv=np.zeros((len(V),2)),irr=enc(E))));print(k,E.mean(0).round(3),round(time.time()-t0),'초',flush=True)
    ms.append(('back','tube',zpk.mesh(*D['back'][:3])))   # 굴과 같은 재질: 빛을 굽지 않는다
    print('꾸러미 KB',zpk.save(OUT+'tn_out.png',ms,None,dict(p0=P0.tolist(),to=TO.tolist(),**OUTP))//1000)
