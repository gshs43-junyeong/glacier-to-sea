"""나무 텍스처: 잎 뭉치 그림(형상을 세워 Cycles 로 찍음)과 줄기 껍질. 외부 그림을 쓰지 않는다.
python treetex.py leaf|bark|heart    결과: site/leaf_c.webp(색의 제곱근+알파) leaf_n.webp(법선 xy, 가림) bark.webp(세 겹: 법선 xy, 높이)
칸: 0,1 전나무 2 가문비(늘어짐) 3,7 솔송 4 삼나무 5 이끼수염 6 마른 가지 (256x512) / 8 단풍 9 달걀꼴 잎 10 전나무 큰 가지 11 솔송 큰 가지 (512x512)"""
import bpy,sys,os,where,numpy as np
from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'site/');TMP=os.path.join(os.environ.get('TREETMP') or where.tmp()+'tree','');os.makedirs(TMP,exist_ok=True);W,H=2560,1280
CELL=[(i*W//8,0,W//8,H//2) for i in range(8)]+[(i*W//4,H//2,W//4,H//2) for i in range(4)]   # x,y(위에서),w,h
nz=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
class Soup:   # 삼각형 모음: 꼭짓점과 색
    def __init__(s): s.P=[];s.C=[]
    def tri(s,p,c): s.P.append(np.asarray(p,float).reshape(-1,3,3));s.C.append(np.broadcast_to(np.asarray(c,float),s.P[-1].shape).copy() if np.ndim(c)<3 else np.asarray(c,float))
    def quad(s,a,b,c,d,ca,cb=None):   # (n,3) 네 점. ca: 뿌리 쪽 색, cb: 끝 색
        cb=ca if cb is None else cb;n=len(a);ca=np.broadcast_to(ca,(n,3));cb=np.broadcast_to(cb,(n,3));s.P.append(np.stack([a,b,c,a,c,d],1).reshape(-1,3,3));s.C.append(np.stack([ca,ca,cb,ca,cb,cb],1).reshape(-1,3,3))
    def get(s): return np.concatenate(s.P),np.concatenate(s.C)
def strips(S,A,B,w0,w1,ca,cb,g,flat=.0):
    """가는 띠 여러 개(바늘잎, 잔가지). flat 이 1이면 보는 쪽을 향해 눕는다"""
    d=nz(B-A);r=g.normal(size=A.shape);r[:,2]*=(1-flat);r=nz(r);s=np.cross(d,[0,0,1.]);s=nz(s+r*(1-flat)*.8);s=nz(s-d*(s*d).sum(-1,keepdims=True));S.quad(A-s*w0/2,A+s*w0/2,B+s*w1/2,B-s*w1/2,ca,cb)
def stem(S,p,r0,r1,col):
    p=np.asarray(p);n=len(p)-1;r=np.linspace(r0,r1,n+1);d=nz(np.gradient(p,axis=0));s=nz(np.cross(d,[0,0,1.]));u=np.cross(s,d);u*=np.sign(u[:,2:]+1e-9);a=p-s*r[:,None];b=p+u*r[:,None]*.9;c=p+s*r[:,None]
    S.quad(a[:-1],b[:-1],b[1:],a[1:],col);S.quad(b[:-1],c[:-1],c[1:],b[1:],col)
def walk(p,d,L,g,n=7,bend=0.,sag=0.,wob=.08):
    q=[np.array(p,float)];d=np.array(d,float)
    for k in range(n): d=nz(d+g.normal(0,wob,3)*[1,1,.6]+[bend,0,0]+np.array([0,0,-sag]));q.append(q[-1]+d*L/n)
    return np.array(q)
def along(p,s):
    l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];t=np.atleast_1d(s)*l[-1];return np.stack([np.interp(t,l,p[:,k]) for k in range(3)],-1),nz(np.stack([np.interp(t,l,np.gradient(p[:,k])) for k in range(3)],-1)),l[-1]
FIR=dict(ang=(58,38),wid=.245,step=.060,nl=.037,nw=.0046,ns=.0092,sub=.36,na=52,round=.55,c0=(.018,.034,.015),c1=(.052,.080,.030),cn=(.095,.128,.050))
SPR=dict(ang=(42,26),wid=.235,step=.056,nl=.030,nw=.0044,ns=.0078,sub=.42,na=45,round=.9,c0=(.017,.034,.021),c1=(.045,.074,.040),cn=(.080,.115,.058))
HEM=dict(ang=(62,46),wid=.245,step=.046,nl=.022,nw=.0046,ns=.0084,sub=.46,na=66,round=.30,c0=(.020,.038,.014),c1=(.058,.090,.030),cn=(.108,.145,.050))
def spray(S,g,K,L=1.,sparse=0.,x0=0.):
    """바늘잎 가지: 가운데 줄기, 어긋난 곁가지, 그 곁가지, 바늘잎"""
    tw=[];m=walk([x0,.004,0],[g.normal(0,.06),1,0],.955*L,g,9,g.normal(0,.012),.012,.03);tw.append((m,.0062,.0016));y=.05;s=1
    while y<.96:
        q,d,l=along(m,y);w=K['wid']*L*min(1,.42+y*2.3)*(1-y)**.62*g.uniform(.72,1.12);y+=K['step']*g.uniform(.6,1.35)*(1-.45*y);s=-s
        if g.random()<sparse*1.4 or w<.02: continue
        a=np.radians(K['ang'][0]+(K['ang'][1]-K['ang'][0])*y+g.normal(0,7))*s;dd=np.array([d[0,0]*np.cos(a)+d[0,1]*np.sin(a),-d[0,0]*np.sin(a)+d[0,1]*np.cos(a),g.normal(0,.14)]);t=walk(q[0],dd,w/max(abs(np.sin(a)),.55)*.9,g,6,-s*.035,.05,.07);tw.append((t,.0034,.0011))
        if w>.05:
            u=.16;e=1
            while u<.93:
                q2,d2,l2=along(t,u);w2=l2*K['sub']*(1-u)**.7*g.uniform(.6,1.2);u+=.030/l2*g.uniform(.7,1.4);e=-e
                if w2<.014: continue
                a=np.radians(g.uniform(38,58))*e;tw.append((walk(q2[0],[d2[0,0]*np.cos(a)+d2[0,1]*np.sin(a),-d2[0,0]*np.sin(a)+d2[0,1]*np.cos(a),g.normal(-.05,.22)],w2,g,4,-e*.03,.05,.09),.0019,.0008))
    for t,r0,r1 in tw:
        l=np.linalg.norm(np.diff(t,axis=0),axis=1).sum();stem(S,t,r0,r1,np.array([.075,.058,.036])*g.uniform(.7,1.2));n=max(3,int(l/K['ns']))
        for rowk in(-1,0,1):
            if g.random()<sparse*.6: continue
            u=(np.arange(n)+g.random(n)*.9)/n;q,d,_=along(t,u.clip(0,1));a=np.radians(K['na']*(1-.55*u**3)+g.normal(0,9,n))*(rowk if rowk else 1)*(1 if rowk else 0);sd=np.stack([d[:,1],-d[:,0],d[:,2]*0],1);D=d*np.cos(a)[:,None]+sd*np.sin(a)[:,None]
            D[:,2]+=(g.uniform(.35,1.,n) if rowk==0 else g.normal(.06,.30,n))*K['round']*1.5;D=nz(D);ln=K['nl']*g.uniform(.65,1.15,n)*(1-.35*u**4);ti=np.clip((u-.55)/.45,0,1)**1.5*(.35+.65*(r0<.004));br=g.uniform(.62,1.35,n)[:,None]
            c=(np.array(K['c0'])*(1-ti[:,None])+np.array(K['c1'])*ti[:,None])*br;e=(np.array(K['c1'])*(1-ti[:,None])+np.array(K['cn'])*ti[:,None])*br;strips(S,q,q+D*ln[:,None],K['nw'],K['nw']*.35,c,e,g,.55)
def cedar(S,g):
    m=walk([0,.004,0],[g.normal(0,.05),1,0],.95,g,9,0,.01,.03);stem(S,m,.006,.002,(.085,.062,.035));c0,c1=np.array([.036,.060,.018]),np.array([.090,.125,.034])
    def frond(t,w,k):
        q,d,l=along(t,np.linspace(0,1,max(3,int(l_(t)/.011))));f=g.uniform(.8,1.2);n=len(q)-1;b=(c0+(c1-c0)*np.linspace(.1,1,n)[:,None])*g.uniform(.82,1.18,(n,1))*f;strips(S,q[:-1],q[1:]+(q[1:]-q[:-1])*.25,w,w*.72,b*.8,b,g,.85)
        if k==0: return
        u=.10;e=1
        while u<.96:
            q,d,l=along(t,u);w2=l*.44*(1-u)**.75*g.uniform(.7,1.15);u+=.0165/l*g.uniform(.8,1.3);e=-e
            if w2<.010: continue
            a=np.radians(g.uniform(34,50))*e;frond(walk(q[0],[d[0,0]*np.cos(a)+d[0,1]*np.sin(a),-d[0,0]*np.sin(a)+d[0,1]*np.cos(a),g.normal(0,.12)],w2,g,4,-e*.03,.03,.05),w*.86,k-1)
    l_=lambda t:np.linalg.norm(np.diff(t,axis=0),axis=1).sum();y=.05;s=1
    while y<.98:
        q,d,l=along(m,y);w=.25*min(1,.45+y*2)*(1-y)**.6*g.uniform(.7,1.12);y+=.040*g.uniform(.7,1.3)*(1-.4*y);s=-s
        if w<.015: continue
        a=np.radians(g.uniform(42,58)-14*y)*s;frond(walk(q[0],[d[0,0]*np.cos(a)+d[0,1]*np.sin(a),-d[0,0]*np.sin(a)+d[0,1]*np.cos(a),g.normal(0,.10)],w*1.2,g,7,-s*.05,.07,.04),.0105,2 if w>.08 else 1)
def lichen(S,g):
    for i in range(85):
        L=g.uniform(.25,.93)*g.uniform(.7,1);x=g.normal(0,.055);p=walk([x,.01+g.uniform(0,.06),g.normal(0,.03)],[g.normal(0,.07)-x*.3,1,0],L,g,14,-x*.03,0,.10);p[:,0]=p[:,0].clip(-.235,.235);n=len(p)-1;c=np.array([.17,.19,.105])*g.uniform(.6,1.25);strips(S,p[:-1],p[1:],.0042,.0036,c*.8,c,g,.6)
        for j in range(26): q,d,_=along(p,g.uniform(.1,1));strips(S,q,q+nz(d+g.normal(0,.7,(1,3)))*g.uniform(.02,.06),.0030,.0014,c*.85,c*1.1,g,.6)
def dead(S,g):
    m=walk([0,.004,0],[0,1,0],.95,g,9,0,0,.09);stem(S,m,.0085,.002,(.105,.090,.070));y=.08;s=1
    while y<.97:
        q,d,l=along(m,y);y+=g.uniform(.03,.075);s=-s;w=.27*(1-y*.75)*g.uniform(.4,1.1);a=np.radians(g.uniform(35,72))*s;t=walk(q[0],[np.sin(a),np.cos(a),g.normal(0,.2)],w,g,6,-s*.03,0,.16);t[:,0]=t[:,0].clip(-.24,.24);c=np.array([.11,.095,.075])*g.uniform(.7,1.3);stem(S,t,.0042,.0012,c)
        for j in range(int(w*42)):
            q2,d2,_=along(t,g.uniform(.15,1));k=walk(q2[0],d2[0]+g.normal(0,.75,3),g.uniform(.02,.085),g,3,0,0,.15);stem(S,k,.0019,.0008,c)
            if g.random()<.42:
                for z in range(6): strips(S,k[-1:],k[-1:]+g.normal(0,.017,(1,3))-[0,.008,0],.0042,.0026,np.array([.17,.19,.10])*g.uniform(.6,1.1),np.array([.20,.225,.125]),g,.5)
def leafmesh(S,b,d,n,L,kind,c,g):
    """잎 한 장. b 뿌리, d 뻗는 쪽, n 앞면"""
    d=nz(d);n=nz(n-d*(n@d));s=np.cross(d,n);c=np.array(c)
    gs=lambda q:np.exp(-q*q)
    def put(P,C,nr,na):   # (nr,na) 그물을 삼각형으로
        q=lambda A:np.concatenate([np.stack([A[:-1,:-1],A[1:,:-1],A[1:,1:]],2).reshape(-1,3,3),np.stack([A[:-1,:-1],A[1:,1:],A[:-1,1:]],2).reshape(-1,3,3)]);S.P.append(q(P));S.C.append(q(C))
    vc=c*1.25+np.array([.030,.034,.014]);ph=g.uniform(0,6.28,4)
    if kind=='maple':
        T=[];R=[]
        for a,r in((-142,.40),(-118,.62),(-100,.40),(-82,.52),(-66,.92),(-55,.68),(-42,.80),(-26,.52),(-15,.80),(0,1.),(15,.80),(26,.52),(42,.80),(55,.68),(66,.92),(82,.52),(100,.40),(118,.62),(142,.40)): T.append(np.radians(a+g.normal(0,2)));R.append(r*g.uniform(.92,1.08))
        T,R=np.array(T),np.array(R)*1.035;na=151;a=np.interp(np.linspace(0,18,na),np.arange(19),T);e=np.interp(a,T,R);fr=np.interp(a,T,np.arange(19))%1;e=e*(1-.10*np.sin(np.pi*fr)*(1-.6*np.abs(np.sin(np.pi*2*fr))))*L*.80   # 결각 사이는 오목하고 잔톱니가 있다
        rs=np.array([0,.10,.20,.32,.45,.58,.70,.81,.90,.96,1.])[:,None];r_=rs*e;x,y=np.sin(a)*r_,np.cos(a)*r_;tip=T[[1,4,9,14,17]];d1=np.min([np.abs(np.sin(a-q))*r_+(np.cos(a-q)<0)*9*L for q in tip],0)/L;V1=gs(d1/(.026*(1.12-rs*.8)));zz=r_/L*6.5-d1*8;tz=np.abs(zz-np.floor(zz)-.5)*2;V2=gs((1-tz)/.17)*np.clip(d1/.03,0,1)*(1-rs**6)
        curl=g.uniform(.08,.42);z=-curl*r_**2/L-g.uniform(.15,.40)*L*gs(d1/.05)*.10*(r_/L)+.10*np.abs(x)*.5-g.uniform(0,.10)*np.abs(np.sin(a*2.6))*r_+.018*L*np.sin(a*5+ph[0])*(r_/L)*2-.006*L*V2;O=b+d*L*.14;P=O+y[...,None]*d+x[...,None]*s+z[...,None]*n;u_=r_/L
    else:
        u=np.linspace(0,1,27)[:,None];w0=np.interp(u,[0,.10,.26,.45,.64,.80,.92,1.],[.0,.17,.29,.32,.27,.18,.085,0])*L*g.uniform(.9,1.15);v=np.linspace(-1,1,31)[None];na=31;t0=(u*15)%1;w0=w0*(1+.05*(t0-.5));dr=g.uniform(.05,.35);f=g.uniform(.05,.34);x=v*w0;d1=np.abs(x)/L;V1=gs(d1/(.022*(1.1-.8*u)));zz=(u-d1*.75)*9;tz=np.abs(zz-np.floor(zz)-.5)*2;V2=gs((1-tz)/.18)*np.clip(d1/.02,0,1)
        P=b+(u*L)[...,None]*d+x[...,None]*s+(-dr*u*u*L+np.abs(x)*f+.012*L*np.sqrt(np.clip(1-tz,0,1))+.014*L*np.sin(u*9+v*2+ph[0])*np.abs(v))[...,None]*n;a=v+0*u;rs=np.abs(v)+0*u;u_=u+0*v
    bl=np.sin(a*3.1+ph[1]+u_*5)*np.sin(u_*7+ph[2]+a*1.7);k=(1+.13*bl+.10*(rs-.5)-.26*np.clip(rs-.86,0,1)/.14)*(1-.10*gs((1-tz)/.45)*(1-V2));mix=np.clip(V1*.85+V2*.42,0,1)[...,None];put(P,(c*k[...,None])*(1-mix)+vc*mix,0,na)
def broad(S,g,kind):
    """잎가지 하나. 잔가지 사이에 하늘이 비치게 성기게 달고, 가지마다 높이를 달리해 겹친 잎에 그늘이 지게 한다. 단풍은 잎이 마주나고 끝에 하나, 달걀꼴은 어긋난다"""
    mp=kind=='maple';n,L0=(9,.160) if mp else (11,.112);b0=np.array([0.,.004,0.])
    for i in range(n):
        a=np.radians(np.linspace(-74,74,n)[i]+g.normal(0,6));R=min((.93-.20*abs(a))*g.uniform(.74,1.0),.42/max(abs(np.sin(a)),.05))*(g.uniform(.50,.72) if i%3==1 else 1);z=g.normal(0,.20);t=walk(b0+[0,g.uniform(0,.12),0],[np.sin(a),np.cos(a),z],R*.88,g,7,-np.sign(a)*.02,.02,.08);stem(S,t,.0060,.0018,(.085,.066,.042));tb=g.uniform(.80,1.22)
        if mp: us=[(u,q) for u in np.linspace(.36,.86,3 if R>.6 else 2) for q in(-1,1)]+[(1.,0)]
        else: us=[(u,1 if j%2 else -1) for j,u in enumerate(np.linspace(.20,.95,9 if R>.6 else 6))]+[(1.,0)]
        for u,sg in us:
            if g.random()<.08: continue   # 떨어져 나간 잎
            q,d,_=along(t,u);d=d[0];q=q[0];a2=np.radians(g.uniform(42,80))*sg;D=np.array([d[0]*np.cos(a2)+d[1]*np.sin(a2),-d[0]*np.sin(a2)+d[1]*np.cos(a2),g.normal(-.05,.34)]);nn=nz(np.array([g.normal(0,.46),g.normal(.12,.46),1.]));L=L0*g.uniform(.66,1.18)*(1.06 if sg==0 else 1)
            pt=q+nz(D)*(L*g.uniform(.34,.60) if mp else L*.14)+[0,0,g.uniform(0,.09)];strips(S,q[None],pt[None],.0036,.0026,(.15,.085,.045) if mp else (.12,.12,.05),(.14,.12,.05),g,.8);h=g.random();c=np.array([.070,.112,.026]) if mp else np.array([.060,.100,.028]);c=c*tb*g.uniform(.66,1.32)*(np.array([1.32,1.10,.80]) if h<.18 else np.array([.86,.97,1.10]) if h>.75 else 1)
            if h>.98: c=np.array([.17,.135,.035])
            lim=pt+nz(D)*L;D[0]-=np.sign(lim[0])*max(0,abs(lim[0])-.485)*6;D[1]-=max(0,lim[1]-.985)*6;leafmesh(S,pt,D,nn,L,kind,c,g)
def bough(S,g,K,hang):
    """중간 단계용 큰 가지: 잔가지를 줄여 여러 번 붙인다"""
    m=walk([0,.004,0],[0,1,0],.80,g,9,0,0,.035);stem(S,m,.011,.002,(.07,.055,.036));src=[]
    for q in range(4): T=Soup();spray(T,np.random.default_rng(900+q),K);src.append(T.get())
    y=.10;s=1
    while y<1.0:
        q,d,l=along(m,min(y,.985));w=.42*min(1,.45+1.5*y)*(1-y)**.55*g.uniform(.72,1.05)+.13;y+=.062*g.uniform(.7,1.25)*(1-.35*y);s=-s;a=np.radians(56-30*y+g.normal(0,7))*s*(0 if y>=1 else 1);r=g.normal(0,.5);P,C=src[g.integers(4)]
        x=P[...,0]*w*1.15;yy=P[...,1]*w*1.12;z=P[...,2]*w;x,z=x*np.cos(r)-z*np.sin(r),x*np.sin(r)+z*np.cos(r);z=z-hang*yy*yy/w*.8+g.normal(0,.02);X=x*np.cos(a)+yy*np.sin(a);Y=-x*np.sin(a)+yy*np.cos(a);S.P.append(np.stack([X+q[0,0],Y+q[0,1],z+q[0,2]],-1));S.C.append(C*g.uniform(.78,1.2))
def leaf(only=()):
    """only: 다시 그릴 칸(8 9 만 된다). 나머지는 TMP 의 atlas.npz 에서 가져온다"""
    P=[];C=[];mk=[(0,lambda S,g:spray(S,g,FIR)),(1,lambda S,g:spray(S,g,FIR,1.,.22)),(2,lambda S,g:spray(S,g,SPR)),(3,lambda S,g:spray(S,g,HEM)),(4,cedar),(5,lichen),(6,dead),(7,lambda S,g:spray(S,g,HEM,1.,.18)),(8,lambda S,g:broad(S,g,'maple')),(9,lambda S,g:broad(S,g,'ovate')),(10,lambda S,g:bough(S,g,FIR,.35)),(11,lambda S,g:bough(S,g,HEM,.5))]
    for k,f in mk:
        if only and k not in only: continue
        S=Soup();f(S,np.random.default_rng(50+k));p,c=S.get();x,y,w,h=CELL[k];hw=w/(W/2)-.012;q=p.copy();q[...,0]=np.clip(q[...,0],-hw,hw);q[...,1]=np.clip(q[...,1],0,.988);q+=[(x+w/2)/(W/4),2-(y+h)/(H/2),0];P.append(q);C.append(c);print('칸',k,len(p))
    P=np.concatenate(P);C=np.concatenate(C);bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;n=len(P);m=bpy.data.meshes.new('a');m.vertices.add(n*3);m.vertices.foreach_set('co',P.astype('f').ravel());m.loops.add(n*3);m.loops.foreach_set('vertex_index',np.arange(n*3));m.polygons.add(n);m.polygons.foreach_set('loop_start',np.arange(n)*3);m.update();at=m.color_attributes.new('c','FLOAT_COLOR','CORNER');at.data.foreach_set('color',np.concatenate([C.reshape(-1,3),np.ones((n*3,1))],1).astype('f').ravel());o=bpy.data.objects.new('a',m);S.collection.objects.link(o)
    cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=4;co=bpy.data.objects.new('c',cam);co.location=(2,1,5);S.collection.objects.link(co);S.camera=co;S.render.engine='CYCLES';S.cycles.device='CPU';S.render.film_transparent=True;S.render.resolution_x,S.render.resolution_y=W,H;Q=(H//2,0,H,W//2) if only else (0,0,H,W)
    if only: cam.ortho_scale=2;co.location=(1,.5,5);S.render.resolution_x,S.render.resolution_y=W//2,H//2
    S.view_settings.view_transform='Raw';S.render.image_settings.file_format='OPEN_EXR';S.cycles.use_denoising=False;S.cycles.max_bounces=2;S.cycles.use_adaptive_sampling=False;S.cycles.filter_width=1.2
    wd=bpy.data.worlds.new('w');S.world=wd;wd.use_nodes=True;wd.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1);R={}
    for k,spp in(('c',48),('n',32),('ao',48),('t',24)):
        M=bpy.data.materials.new(k);M.use_nodes=True;nt=M.node_tree;nt.nodes.clear();u=nt.nodes.new('ShaderNodeOutputMaterial')
        S.render.film_transparent=k!='t';S.cycles.transparent_max_bounces=24
        if k=='t':   # 잎이 겹친 만큼 빛이 줄어든다. 잔가지(붉은 쪽이 큰 색)는 거의 막는다
            a=nt.nodes.new('ShaderNodeAttribute');a.attribute_name='c';p=nt.nodes.new('ShaderNodeSeparateColor');nt.links.new(a.outputs['Color'],p.inputs[0]);q=nt.nodes.new('ShaderNodeMath');q.operation='MULTIPLY_ADD';q.inputs[1].default_value=-1.;nt.links.new(p.outputs[0],q.inputs[0]);nt.links.new(p.outputs[1],q.inputs[2]);v=nt.nodes.new('ShaderNodeMath');v.operation='GREATER_THAN';v.inputs[1].default_value=0.;nt.links.new(q.outputs[0],v.inputs[0]);z=nt.nodes.new('ShaderNodeMath');z.operation='MULTIPLY_ADD';z.inputs[1].default_value=.50;z.inputs[2].default_value=.08;nt.links.new(v.outputs[0],z.inputs[0]);b=nt.nodes.new('ShaderNodeBsdfTransparent');nt.links.new(z.outputs[0],b.inputs[0]);nt.links.new(b.outputs[0],u.inputs[0])
        elif k=='ao': b=nt.nodes.new('ShaderNodeBsdfDiffuse');b.inputs[0].default_value=(.35,.35,.35,1);nt.links.new(b.outputs[0],u.inputs[0])
        else:
            e=nt.nodes.new('ShaderNodeEmission');nt.links.new(e.outputs[0],u.inputs[0])
            if k=='c': a=nt.nodes.new('ShaderNodeAttribute');a.attribute_name='c';nt.links.new(a.outputs['Color'],e.inputs[0])
            else:
                a=nt.nodes.new('ShaderNodeNewGeometry');v=nt.nodes.new('ShaderNodeVectorMath');v.operation='MULTIPLY_ADD';v.inputs[1].default_value=(.5,.5,.5);v.inputs[2].default_value=(.5,.5,.5);nt.links.new(a.outputs['Normal'],v.inputs[0]);nt.links.new(v.outputs[0],e.inputs[0])
        m.materials.clear();m.materials.append(M);S.cycles.samples=spp;S.render.filepath=TMP+f'at_{k}.exr';bpy.ops.render.render(write_still=True);im=bpy.data.images.load(TMP+f'at_{k}.exr');h_,w_=Q[2]-Q[0],Q[3]-Q[1];a=np.empty(w_*h_*4,np.float32);im.pixels.foreach_get(a);R[k]=a.reshape(h_,w_,4)[::-1]
    if only:
        o=dict(np.load(TMP+'atlas.npz'))
        for k in R: o[k]=o[k].copy();o[k][Q[0]:Q[2],Q[1]:Q[3]]=R[k]
        R=o
    np.savez(TMP+'atlas.npz',**R);save()
def bleed(c,al,cell=None):   # 투명한 곳에도 잎 색을 번지게 한다. c 는 알파가 곱해진 값
    from scipy.ndimage import gaussian_filter
    o=np.where(al>.02,c/np.maximum(al,.02),0);k=(al>.02).astype(float)
    for s in(1.5,5,16,50): gc=np.stack([gaussian_filter(c[...,i],s) for i in range(c.shape[2])],-1);ga=gaussian_filter(al[...,0],s)[...,None];m=(k<.5)&(ga>2e-3);o=np.where(m,gc/np.maximum(ga,1e-4),o);k=np.where(m,1,k)
    return np.where(k>.5,o,np.array([.05]*c.shape[2]))
def save():
    R=np.load(TMP+'atlas.npz');c,n,ao=R['c'].astype(float),R['n'].astype(float),R['ao'].astype(float);al=c[...,3:].clip(0,1);oc=np.zeros_like(c);on=np.zeros((H,W,4));tt=((R['t'][...,:1].astype(float)-(1-al))/np.maximum(al,.05)).clip(0,1)/.58
    for x,y,w,h in CELL:
        s=np.s_[y:y+h,x:x+w];a=al[s];oc[s][...,:3]=np.sqrt(bleed(c[s][...,:3],a).clip(0,1));oc[s][...,3:]=a;q=np.concatenate([n[s][...,:2],ao[s][...,:1]/.35,tt[s]*a],-1);on[s]=bleed(q,a)
    Image.fromarray((oc*255).clip(0,255).round().astype('u1'),'RGBA').save(OUT+'leaf_c.webp',quality=82,alpha_quality=80,exact=True,method=6)
    a=al;on=on*a+on*(1-a);q=on.reshape(H//2,2,W//2,2,4)*(a.reshape(H//2,2,W//2,2,1)+.02);q=q.sum((1,3))/(a.reshape(H//2,2,W//2,2,1)+.02).sum((1,3));Image.fromarray((q*255).clip(0,255).round().astype('u1'),'RGBA').resize((1024,512),Image.BOX).save(OUT+'leaf_n.webp',quality=74,alpha_quality=50,exact=True,method=6)
    v=oc[...,:3]*al+.75*(1-al);Image.fromarray((v*255).clip(0,255).astype('u1')).save(TMP+'at.png');Image.fromarray(np.concatenate([on[...,:3],np.repeat(on[...,3:],3,-1)],0).__mul__(255).clip(0,255).astype('u1')).save(TMP+'atn.png');print([(f,os.path.getsize(OUT+f)//1000) for f in('leaf_c.webp','leaf_n.webp')])
def bark(N=1024):
    """껍질 세 겹(한 변 .9 m): 법선 xy, 높이, 색의 얼룩(4번째). 0 활엽수의 깊은 세로 골  1 침엽수의 갈라진 비늘  2 매끈한 껍질과 가로 눈, 벗겨진 자리"""
    from scipy.spatial import cKDTree
    from scipy.ndimage import gaussian_filter
    yy,xx=np.mgrid[0:N,0:N]/N;sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));G=lambda a,s:gaussian_filter(a,s,mode='wrap')
    def ns(fx,fy,o=4,seed=0):   # 이어 붙는 잡음(주파수 고리)
        r=np.random.default_rng(seed);f=np.fft.fftfreq(N)*N;FX,FY=np.meshgrid(f,f);k=np.hypot(FX/fx,FY/fy);A=np.where(k>0,np.exp(-(np.log2(np.maximum(k,1e-3))).clip(-9,9)**2/(o/2.)),0);a=np.fft.ifft2(A*np.exp(1j*r.uniform(0,6.28,(N,N)))).real;return a/a.std()
    def at(a,u,v):   # 이어 붙는 그림에서 읽기
        from scipy.ndimage import map_coordinates
        return map_coordinates(a,[(v%1)*N,(u%1)*N],order=1,mode='grid-wrap')
    def vor(n,ax,wx,wy,seed):   # 늘어난 보로노이: 경계까지 거리(m 아님, 가로 눈금), 칸 번호, 칸 가운데에서 잰 자리
        r=np.random.default_rng(seed);p=r.random((n,2));q=np.concatenate([p+[i,j] for i in(-1,0,1) for j in(-1,0,1)]);u=(xx+wx).ravel();v=(yy+wy).ravel();t=cKDTree(q*[1,ax]);d,i=t.query(np.stack([u,v*ax],1),k=2);a,b=q[i[:,0]]*[1,ax],q[i[:,1]]*[1,ax];e=np.abs(((np.stack([u,v*ax],1)-(a+b)/2)*(b-a)).sum(1))/np.maximum(np.linalg.norm(b-a,axis=1),1e-9);o=np.stack([u,v],1)-q[i[:,0]];return e.reshape(N,N),(i[:,0]%n).reshape(N,N),o[:,0].reshape(N,N),o[:,1].reshape(N,N)
    g=np.random.default_rng(8);R=g.random((4,4000));L=[]
    # 0: 서로 엮이는 세로 등과 깊은 골. 등은 가로로 끊기고 위에는 얇은 결이 층진다
    wx=ns(3,2.2,2,1)*.013+ns(9,4,2,2)*.0042+ns(36,16,2,9)*.0012;wy=ns(5,2,2,3)*.03;e,i,ox,oy=vor(95,.115,wx,wy,3);gy,gx=(np.roll(e,-2,k)-np.roll(e,2,k) for k in(0,1));e=G(e/np.clip(np.hypot(gx,gy)*N/4,.13,1.),.8);w=.0100+.0055*R[0][i];ed=e/w;   # 늘인 거리를 실제 거리로 되돌려 가로 골이 번지지 않게
    ridge=sm(0,1.,ed)**.8
    c1,i1,_,_=vor(330,.55,wx*1.3+ns(20,20,3,4)*.004,wy*.6,14);crack=np.exp(-(c1/.0028)**2)*sm(.35,1.,ed);step_=(R[1][i1]-.5)*.17   # 등을 가르는 가로 금과 떨어져 나간 조각
    fib=ns(95,8,3,5);fib2=ns(200,20,2,6);lay=np.abs(((ridge*2.6+fib*.10+R[2][i]*3)%1)-.5)*2
    A=ridge*(.70+.16*R[0][i]+step_+.10*np.sqrt(np.clip(ed/3,0,1)))-crack*.20+fib*.040*(.35+ridge)+fib2*.018+(lay-.5)*.07*ridge+ns(18,5,3,7)*.045*ridge+.10*(1-ridge)*sm(-.4,1.2,ns(60,22,3,51));ta=.5+.17*ns(5,4,3,31)+.20*(R[3][i1]-.5)+.10*fib;L.append((A,ta,.024))
    # 1: 비늘. 조각마다 기울고 가장자리가 들려 겹친다
    wx=ns(6,6,3,11)*.011+ns(24,24,3,17)*.0030;wy=ns(6,6,3,12)*.013+ns(26,20,3,18)*.003;e,i,ox,oy=vor(190,.46,wx,wy,13);ed=e/.0070;pl=sm(0,1.,ed)**.6;tilt=(ox*(R[1][i]-.5)*16+oy*(R[2][i]-.35)*7)
    e2,i2,ox2,oy2=vor(620,.62,wx*1.6+ns(50,50,3,19)*.0016,wy*1.5,23);fl=(R[3][i2]-.5)*.20+(ox2*(R[1][i2]-.5)*13+oy2*5.);thin=np.exp(-(e2/.0021)**2)
    B=pl*(.50+.36*R[0][i]+np.clip(tilt,-.22,.26)+np.clip(fl,-.18,.18))-thin*.09*pl+ns(60,40,3,14)*.030+ns(14,7,3,15)*.045+ns(170,120,2,16)*.014+.10*np.exp(-((ed-1.1)/.35)**2);tb=.5+.26*(R[2][i]-.5)+.26*(R[3][i2]-.5)+.13*ns(5,5,3,32);L.append((B,tb,.017))
    # 2: 매끈하고 얇은 껍질. 짧고 어두운 가로 눈, 말려 벗겨진 가장자리, 검은 흉터
    C=.62+ns(4,5,3,21)*.030+ns(30,90,3,22)*.012+ns(12,120,2,27)*.012;tc=.62+.10*ns(4,6,3,33)+.05*ns(10,90,3,34);r=np.random.default_rng(77)
    for k in range(430):
        x0,y0=r.random(2);l=.006+.030*r.random()**3;h=.0011+.0016*r.random()+l*.035;dx=(xx-x0+.5)%1-.5;dy=(yy-y0+.5+dx*r.normal(0,.03))%1-.5;m=(np.abs(dx)<l*1.6)&(np.abs(dy)<h*6)
        if not m.any(): continue
        q=(dx[m]/l)**2+(dy[m]/h)**2;C[m]+=.16*np.exp(-((np.sqrt(q)-1.15)/.40)**2)-.26*np.exp(-q*1.7);tc[m]-=.50*np.exp(-q*1.2)
    for k in range(26):   # 벗겨진 가로 띠: 한쪽 가장자리가 들리고 안쪽 속껍질이 드러난다
        x0,y0=r.random(2);l=r.uniform(.05,.17);h=r.uniform(.006,.022);dx=(xx-x0+.5)%1-.5;dy=(yy-y0+.5+.004*np.sin(dx*60+k))%1-.5;in_=sm(1,.93,np.abs(dx)/l)*sm(0,.0012,dy+h*np.sqrt(np.clip(1-(dx/l)**2,0,1)))*sm(.0012,0,dy-h*.2);C-=.10*in_;C+=.17*np.exp(-((dy-h*.2-.0016)/.0016)**2)*sm(1,.85,np.abs(dx)/l);tc-=.20*in_
    for k in range(4):
        x0,y0=r.random(2);dx=(xx-x0+.5)%1-.5;dy=(yy-y0+.5)%1-.5;q=(dx/.045)**2+((dy+.35*np.abs(dx))/.020)**2+.25*ns(20,20,3,40+k);s=np.exp(-np.clip(q,0,30)**1.5);C-=s*(.22+.12*ns(60,60,3,50));tc-=.55*s
    L.append((C,tc,.009));o=[]
    for h,t,z in L:   # z: 골의 깊이(m). 한 칸은 .9/N m
        lo,hi=np.percentile(h,[.3,99.8]);h=((h-lo)/(hi-lo)).clip(0,1);k=G(h,.8);s=z/(.9/N)/2;gx=(np.roll(k,-1,1)-np.roll(k,1,1))*s;gy=(np.roll(k,-1,0)-np.roll(k,1,0))*s;l=np.sqrt(1+gx*gx+gy*gy);cav=np.clip(.5+(h-G(h,9))*1.1,0,1);o.append(np.stack([-gx/l*.5+.5,gy/l*.5+.5,h,t.clip(.02,1)*.8+.2*cav],-1));print('평균 높이',h.mean().round(3),'기울기',np.abs(gx).mean().round(3))
    a=(np.concatenate(o,0)*255).clip(0,255).round().astype('u1');Image.fromarray(a,'RGBA').save(OUT+'bark.webp',quality=60,alpha_quality=50,exact=True,method=6);b=np.concatenate(np.split(a,3),1);Image.fromarray(np.concatenate([b[...,:3],np.repeat(b[...,2:3],3,-1),np.repeat(b[...,3:],3,-1)],0)).resize((1536,1536)).save(TMP+'bark.png');print('bark',os.path.getsize(OUT+'bark.webp')//1000)
def single(N=512,SS=2):
    """가까운 잎 한 장(site/sprig.js): 왼쪽 단풍, 오른쪽 달걀꼴. leaf1.webp 색의 제곱근 + 알파(가장자리까지의 거리, 한 점이 1/16), leaf1_n.webp 법선 xy, 빛이 새는 정도, 높이.
    잎 한 장이 한 변 1인 칸에 선다. 잎자루가 붙는 자리는 단풍 (.5,.22), 달걀꼴 (.5,.03)"""
    from scipy.ndimage import gaussian_filter,distance_transform_edt
    from scipy.spatial import cKDTree
    M=N*SS;yy,xx=np.mgrid[0:M,0:M];X=(xx+.5)/M-.5;Y=1-(yy+.5)/M;sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));gs=lambda q:np.exp(-q*q);O=[]
    def ns(f,seed):
        r=np.random.default_rng(seed);return gaussian_filter(r.normal(size=(M,M)),M/f/2.5,mode='wrap')
    def cells(n,seed):   # 그물맥: 이웃한 두 점까지 거리의 차
        r=np.random.default_rng(seed);d,_=cKDTree(r.random((n,2))).query(np.stack([xx.ravel()/M,yy.ravel()/M],1),k=2);return ((d[:,1]-d[:,0])*np.sqrt(n)).reshape(M,M)
    for kind in('maple','ovate'):
        g=np.random.default_rng(5);wob=ns(5,3);wob=wob/wob.std()*.006;wob2=ns(9,4);wob2=wob2/wob2.std()*.004;x0,y0=X+wob,Y-(.22 if kind=='maple' else .03)+wob2
        lobes=[(0,.755,.150,7),(-47,.640,.125,6),(49,.625,.125,6),(-96,.490,.100,5),(94,.505,.100,5),(-139,.255,.075,3),(141,.262,.075,3)] if kind=='maple' else [(0,.94,.315,11)]
        best=np.full((M,M),1e9);mid=np.zeros((M,M));sec=np.zeros((M,M));ins=np.zeros((M,M),bool);puff=np.zeros((M,M));uu=np.zeros((M,M))
        for a,L,w,nv in lobes:
            a=np.radians(a);u=(x0*np.sin(a)+y0*np.cos(a))/L;v=(x0*np.cos(a)-y0*np.sin(a));v=v-.035*L*np.sin(u*2.6)*np.sign(a if a else 1)*(kind=='maple');s_=np.where(v<0,.37,0.);av=np.abs(v);uc=u.clip(0,1)
            if kind=='maple': pr=np.interp(uc,[0,.18,.38,.55,.68,.80,.90,1.],[.62,.74,.86,1.,.80,.50,.24,.0])*w
            else: pr=np.interp(uc,[0,.05,.15,.30,.45,.60,.75,.88,.96,1.],[.0,.30,.70,.97,1.,.90,.66,.34,.12,.0])*w
            z=(uc-av/L*(.62 if kind=='maple' else .55)-.35*(av/L)**2)*nv+s_;fz=z-np.floor(z);z3=z*3;f3=z3-np.floor(z3)   # 톱니는 곁맥 끝에 서고 끝 쪽으로 기운다
            pr=pr*(1+(.30 if kind=='maple' else .055)*(fz**1.6-.35)*sm(.16,.42,uc)+(.045 if kind=='maple' else .022)*(f3**1.4-.4))
            i_=(u>-.02)&(u<1)&(av<pr);ins|=i_;q=av/np.maximum(pr,1e-4)+(u<0)*9+(u>1)*9+np.clip(-u,0,1)*9;ang=np.arccos(np.clip((x0*np.sin(a)+y0*np.cos(a))/np.maximum(np.hypot(x0,y0),1e-6),-1,1));k=ang<best;best=np.where(k,ang,best)
            m_=gs(av/(.0105*(1.12-uc)*(1 if kind=='maple' else 1.1)))*(u>0)*(u<1);tz=np.minimum(fz,1-fz)/nv*L;s2=gs(tz/(.0050*(1.15-.6*np.clip(av/np.maximum(pr,1e-4),0,1))))*sm(.0,.02,av)*(u>.04);mid=np.maximum(mid,m_);sec=np.where(k,s2,sec);puff=np.where(k,np.sqrt(np.clip(np.minimum(fz,1-fz)*2,0,1)),puff);uu=np.where(k,uc,uu)
        c1=cells(1500,7);c2=cells(9000,8);t1=gs(c1/.16);t2=gs(c2/.22);sd=(distance_transform_edt(ins)-distance_transform_edt(~ins))/SS   # 점 단위 거리
        e=sm(0,9,sd);bl=ns(4,9);bl/=bl.std();b2=ns(26,10);b2/=b2.std();vein=np.clip(mid+.62*sec*(1-mid)+.22*t1+.10*t2,0,1)
        c0=np.array([.066,.110,.026]) if kind=='maple' else np.array([.058,.100,.028]);k=(1+.12*bl+.07*b2+.10*(puff-.5))*(1-.16*t1*(1-mid))*(1-.10*t2);C=c0*k[...,None];C=C*(1-.20*sec*(1-mid))[...,None];pale=np.clip(mid*.95+sec*.50,0,1)[...,None];C=C*(1-pale)+(c0*1.35+[.050,.044,.020])*pale
        dry=np.clip(1-sd/7,0,1)*sm(.2,1.4,b2+.5*bl);sp=sm(2.35,2.75,ns(40,12)/ns(40,12).std())*(1-mid);C=C*(1-.55*dry)[...,None]+np.array([.115,.070,.030])*(.55*dry)[...,None];C=C*(1-.75*sp)[...,None]+np.array([.060,.038,.018])*(.75*sp)[...,None]
        T=(1-.52*mid)*(1-.34*sec)*(1-.17*t1)*(1-.10*t2)*(1+.07*bl)*(1-.4*dry)*(1-.6*sp)*(.86+.14*e)
        h=puff*.0105*(1-mid)*e-.0085*mid-.0040*sec-.0016*t1-.0007*t2+.0012*b2+.010*np.sqrt(np.clip(sd/60,0,1));h=gaussian_filter(h,SS*.7);gy,gx=np.gradient(h*M);l=np.sqrt(1+gx*gx+gy*gy);n=np.stack([-gx/l,gy/l],-1)
        f=lambda q:q.reshape(N,SS,N,SS,-1).mean((1,3));al=np.clip(.5+f(sd[...,None])/16,0,1);w=(ins*1.)[...,None];cc=np.concatenate([np.sqrt(C.clip(0,1)),n*.5+.5,T[...,None].clip(0,1.15)/1.15,(h[...,None]/.03+.5).clip(0,1)],-1)
        o=f(cc*w)/np.maximum(f(w),1e-3);cov=f(w)[...,0];o=np.where(cov[...,None]>.3,o,0);kk=(cov>.3)*1.
        for r in(2,6,20,60):
            ga=gaussian_filter(kk,r);gg=np.stack([gaussian_filter(o[...,i]*kk,r) for i in range(o.shape[2])],-1)/np.maximum(ga,1e-5)[...,None];m=(kk<.5)&(ga>1e-3);o[m]=gg[m];kk[m]=1
        O.append(np.concatenate([o[...,:3],al,o[...,3:]],-1));print(kind,'덮음',ins.mean().round(3))
    o=np.concatenate(O,1);im=lambda a:(a*255).clip(0,255).round().astype('u1');Image.fromarray(im(o[...,:4]),'RGBA').save(OUT+'leaf1.webp',quality=84,alpha_quality=90,exact=True,method=6);Image.fromarray(im(o[...,4:]),'RGBA').save(OUT+'leaf1_n.webp',quality=80,alpha_quality=40,exact=True,method=6)
    a=(o[...,3:4]>.5);Image.fromarray(np.concatenate([im(o[...,:3]*a+.75*(1-a)),im(o[...,4:7]),im(np.repeat(o[...,6:7],3,-1)*a)],0)).save(TMP+'leaf1.png');print([(f,os.path.getsize(OUT+f)//1000) for f in('leaf1.webp','leaf1_n.webp')])
def heart(N=1024,LX=1.,LY=1.6):
    """속 빈 통나무 안벽의 심재 한 겹(둘레 1 m x 길이 1.6 m, 결은 세로): 법선 xy, 높이, 빛깔(0 갈색 부후 ~ 1 성한 나무). site/heart.webp, 껍질 배열(bk)의 3번 겹이 된다"""
    from scipy.ndimage import gaussian_filter,map_coordinates
    yy,xx=np.mgrid[0:N,0:N]/N;sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));G=lambda a,s:gaussian_filter(a,s,mode='wrap');f=np.fft.fftfreq(N)*N;FX,FY=np.meshgrid(f,f);r=np.random.default_rng(41)
    def ns(fx,fy,o=2,seed=0):
        q=np.random.default_rng(seed+900);k=np.hypot(FX/fx,FY/fy);A=np.where(k>0,np.exp(-np.log2(np.maximum(k,1e-3)).clip(-9,9)**2/(o/2.)),0)/np.sqrt(np.maximum(k,1e-3));a=np.fft.ifft2(A*np.exp(1j*q.uniform(0,6.28,(N,N)))).real;return a/a.std()
    X,Y=xx*1000*LX,yy*1000*LY;dr=5.*ns(2,1.6,2,1)+1.4*ns(7,3,2,2);U=X+dr;at=lambda a:map_coordinates(a,[yy*N,(U/(1000*LX)%1)*N],order=1,mode='grid-wrap')   # mm. 섬유는 40 cm 에 몇 mm 만 흐른다
    fb=at(ns(55,1.6,2,3));f1=at(ns(150,3.,2,4));f2=at(ns(330,9,2,5));fl=np.roll(ns(24,1.2,2,6),7,1)
    H=.62+.050*fb+.040*f1+.022*f2+.050*fl;tone=.72+.09*fl+.08*fb+.05*f1
    wr=lambda a,p:(a+p/2)%p-p/2
    for k in range(95):   # 길이로 벌어진 금: 가운데가 넓고 양 끝이 바늘처럼 닫힌다
        x0,y0=r.random()*1000*LX,r.random()*1000*LY;L=r.uniform(50,330)*(1+(k<14));w=r.uniform(.8,2.)*(1+1.3*(k<14));dy=wr(Y-y0,1000*LY)/L;dx=wr(U-x0+1.2*f1*.4+dy*r.normal(0,5),1000*LX);m=np.abs(dy)<1;ww=w*np.sqrt(np.clip(1-dy**2,0,1))+.05;c=np.exp(-(dx/ww)**2)*m*np.clip((1-np.abs(dy))*5,0,1);H-=.42*c*(1 if k<40 else .6);H+=.05*np.exp(-((np.abs(dx)-ww*2.2)/(ww*1.2+.6))**2)*m*(1-np.abs(dy));tone-=.30*c
    jit=1.1*ns(60,60,2,7)+1.6*ns(16,16,2,8)
    for k in range(70):   # 가로로 끊긴 금
        x0,y0=r.random()*1000*LX,r.random()*1000*LY;L=r.uniform(9,38);dx=wr(U-x0,1000*LX)/L;dy=wr(Y-y0+jit*1.4+dx*r.normal(0,4),1000*LY);c=np.exp(-(dy/1.5)**2)*sm(1,.8,np.abs(dx));H-=.30*c;H+=.10*sm(1,.85,np.abs(dx))*np.exp(-np.clip(dy,0,None)/9)*(dy>0)*(1-c);tone-=.2*c
    # 갈색 부후: 네모난 덩이로 쪼개져 꺼졌다. 세로 줄마다 가로 금의 자리가 다르다
    nc=31;ed=np.cumsum(np.exp(r.normal(0,.50,nc)));ed=ed/ed[-1]*1000*LX-1e-6;UU=(U+jit*1.1)%(1000*LX);j=np.searchsorted(ed,UU.ravel()).reshape(N,N)%nc;lo=ed[(j-1)%nc];hi=ed[j];dl=(UU-lo)%(1000*LX);dh=(hi-UU)%(1000*LX);e=np.minimum(dl,dh);cu=(dl/np.maximum(dl+dh,1e-6))-.5
    bh=np.zeros((N,N));tx=np.zeros((N,N));ey=np.full((N,N),99.);VV=(Y+jit*1.2)%(1000*LY)
    for c in range(nc):
        n=int(r.integers(24,52));q=np.cumsum(np.exp(r.normal(0,.50,n)));q=q/q[-1]*1000*LY-1e-6;q=(q+r.uniform(0,1000*LY))%(1000*LY);q.sort();m=j==c;v=(VV[m]+cu[m]*r.normal(0,9))%(1000*LY);i=np.searchsorted(q,v)%n;a=(v-q[(i-1)%n])%(1000*LY);b=(q[i]-v)%(1000*LY);ey[m]=np.minimum(a,b);R=r.random((3,n));bh[m]=R[0][i]*.30+(R[0][i]<.22)*-.16+(R[1][i]-.5)*.16*(a/np.maximum(a+b,1e-6)-.5)*2+(R[2][i]-.5)*.14*cu[m]*2;tx[m]=R[2][i]
    d=np.minimum(e,ey*1.05);gw=np.clip(1.5+.9*ns(11,8,2,12),.45,4.);gr=np.exp(-(d/gw)**2)*np.clip(.45+.3*gw,0,1);rd=sm(0,5.+2*gw,d);BK=.20+bh+.10*rd+.018*f1+.014*f2+.02*ns(90,70,2,9)-.34*gr;bt=.16+.20*tx+.05*fb-.12*gr
    k=ns(2.4,1.5,2,10)+.35*ns(9,5,2,11);M=sm(.42,.62,k+.10*(tx-.5)*4+.05*f1);lip=np.exp(-((k-.40)/.05)**2);H=H*(1-M)+BK*M-.10*lip;tone=tone*(1-M)+bt*M
    lo,hi=np.percentile(H,[.4,99.7]);h=((H-lo)/(hi-lo)).clip(0,1);h=G(h,.55);z=.020;gx=(np.roll(h,-1,1)-np.roll(h,1,1))*z/(LX/N)/2;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*z/(LY/N)/2;l=np.sqrt(1+gx*gx+gy*gy);a=np.stack([-gx/l*.5+.5,gy/l*.5+.5,h,tone.clip(.02,1)],-1)
    a=(a*255).clip(0,255).round().astype('u1');Image.fromarray(a,'RGBA').save(OUT+'heart.webp',quality=62,alpha_quality=50,exact=True,method=6);Image.fromarray(np.concatenate([np.repeat(a[...,2:3],3,-1),a[...,:3],np.repeat(a[...,3:],3,-1)],1)).resize((1800,960)).save(TMP+'heart.png');print('heart KB',os.path.getsize(OUT+'heart.webp')//1000,'부후',M.mean().round(2),'높이',h.mean().round(2))
if __name__=='__main__': {'heart':heart,'leaf':leaf,'bark':bark,'save':save,'single':single}[sys.argv[1]](*([[int(q) for q in sys.argv[2:]]] if sys.argv[2:] else []))
