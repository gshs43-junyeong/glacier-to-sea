"""분수실: 형상 -> 가려진 면 빼기 -> 라이트맵 굽기 -> hall2_ms.npz 와 hall2_lm.npy (hall2_pack.py 가 webp 로 만든다).   python hall2.py 라이트맵크기 표본수   (표본 0 이면 형상만)
좌표는 세계(x 서, y 남, z 위). 자리와 높이는 hallgeo.py."""
import bpy,bmesh,sys,os,time,random
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from hallgeo import *
HERE=os.path.dirname(os.path.abspath(__file__))+'/';OUT=os.environ.get('OUT',HERE+'site/')
Q=int(sys.argv[1]) if len(sys.argv)>1 else 1024;SPP=int(sys.argv[2]) if len(sys.argv)>2 else 0
random.seed(23);U=random.uniform;T0=time.time()
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;C=S.collection
BV=[];BF=[];BT=[];nb=0;KD=[];kind=0   # 정점, 면, 돌마다 다른 색조, 종류(1 = 물막이)
def add(sx,sy,sz,f,bev=.022,jit=.010,seg=1,tone=None):
    """모서리를 깎은 돌 하나를 f(지역 좌표)로 놓는다"""
    global nb
    t=bmesh.new();bmesh.ops.create_cube(t,size=1);j=min(jit,.12*min(sx,sy,sz))
    for w in t.verts: w.co=Vector((w.co.x*sx+U(-j,j),w.co.y*sy+U(-j,j),w.co.z*sz+U(-j,j)))
    if max(sx,sy)>.55 and bev>.01: bmesh.ops.subdivide_edges(t,edges=[e for e in t.edges if e.calc_length()>.6],cuts=1,use_grid_fill=True)
    bmesh.ops.bevel(t,geom=[e for e in t.edges if len(e.link_faces)==2 and e.calc_face_angle(0)>.5],segments=2 if bev>=.03 else seg,offset=min(bev*U(.6,1.8),.2*min(sx,sy,sz)),affect='EDGES',profile=.6)
    for w in t.verts: w.co=Vector(f(w.co.x,w.co.y,w.co.z))
    c=sum((w.co for w in t.verts),Vector())/len(t.verts)
    if sum((q.verts[0].co-c).dot((q.verts[1].co-c).cross(q.verts[2].co-c)) for q in t.faces)<0: bmesh.ops.reverse_faces(t,faces=t.faces[:])   # 옮기는 식이 좌우를 뒤집었으면 면을 되돌린다
    t.verts.index_update();b=len(BV);BV.extend([tuple(w.co) for w in t.verts])
    k=U(0,1) if tone is None else tone
    for q in t.faces: BF.append([b+w.index for w in q.verts]);BT.append(k);KD.append(kind)
    t.free();nb+=1
# 원통 좌표: x=바깥쪽, y=둘레(기준 반지름에서의 길이), z=위
def cyl(r,a,z,tilt=0.):
    def f(x,y,w): R_=r+x;q=D(a)+y/r;return (CX+R_*math.cos(q),CY+R_*math.sin(q),z+w+tilt*x)
    return f
def arcfill(r,a0,a1,z,h,dep,wmin,wmax,bev=.022,off=0.,skip=(),tone=None):
    """반지름 r 의 띠를 a0~a1 도까지 돌로 채운다. skip = [(각도, 반폭(m))] 은 비운다"""
    seg=[(a0,a1)]
    for c,w in skip:
        w=math.degrees(w/r);o=[]
        for a,b in seg:
            for k in(-360,0,360):
                if a<c+k+w and b>c+k-w:
                    if c+k-w-a>.4:o.append((a,c+k-w))
                    if b-c-k-w>.4:o.append((c+k+w,b))
                    break
            else:o.append((a,b))
        seg=o
    for a,b in seg:
        L=D(b-a)*r;x=0.;W=[]
        while x<L-1e-4:
            w=U(wmin,wmax)
            if L-x-w<wmin*.6: w=L-x if L-x<wmax*1.25 else (L-x)/2
            W.append(w);x+=w
        x=0.
        for w in W: add(dep,w-.012,h-.012,cyl(r+off+U(-.008,.008),a+math.degrees((x+w/2)/r),z+h/2),bev,tone=tone);x+=w
# ---------- 벽: 다섯 단. 문과 물길을 비우고, 북쪽 둘째 단에는 물결 표식을 새긴 돌을 끼운다
JB,RISE,HW,VT=1.32,.92,1.08,.36           # 문설주 높이, 홍예 높이, 반폭, 홍예돌 두께
def doorw(z0,z1):
    ext=lambda z:HW+VT if z<JB else (HW+VT)*max(0,1-((z-JB)/(RISE+VT))**2)**.5
    inn=lambda z:HW if z<JB else HW*max(0,1-((z-JB)/RISE)**2)**.5
    return max(ext(z1)-.03,inn(z0)+.05 if z0<JB+RISE else 0)
CH=.54
for i in range(5):
    z=i*CH;sk=[]
    for a,dz in((AE,.4),(AW,0.)):
        w=doorw(max(z-dz,0),z+CH-dz)
        if w>.1 and z-dz<JB+RISE+VT-.05: sk.append((a,w))
    if i==0: sk.append((AI,.40))
    if i==1: sk+=[(m,.53) for m in MARK]
    arcfill(R+.26,-180+17*i,180+17*i,Z0+z,CH,.52,.62,1.18,skip=sk)
MK=[]
for m in MARK: add(.56,1.05,CH-.012,cyl(R+.255,m,Z0+1.5*CH),.030,.004,tone=.93)
for a,z in((AE,18.2),(AW,Z0)):               # 문: 설주와 홍예돌
    for s in(-1,1):
        y=0.
        for h in(.50,.40,.42): add(.86,VT,h-.010,cyl(R+.30,a+s*math.degrees((HW+VT/2)/R),z+y+h/2),.03);y+=h
    n=11
    for k in range(n):
        q=math.pi*(k+.5)/n;c,s=math.cos(q),math.sin(q)
        def f(x,y,w,c=c,s=s,a=a,z=z,q=q):   # y: 둘레 방향, w: 두께 방향
            t=(HW*c+(w+VT/2)*c-y*s);v=JB+RISE*s+(w+VT/2)*s+y*c*(RISE+.2)/(HW+.2);g=cyl(R+.30,a,z);return g(x,t*R/(R+.3)+0.,v)
        add(.86,math.pi*(HW+RISE)/2/n*1.20,VT,f,.024,.006)
    add(1.02,2*HW+.5,.40,cyl(R+.28,a,z-.205),.02)   # 문턱
# 물이 드는 구멍과 나가는 구멍의 이맛돌
add(.7,1.0,.30,cyl(R+.26,AI,18.34+.05),.03)
arcfill(R+.26,-180,180,Z0-.55,.54,.52,.7,1.2,skip=[(AO,.36)])
# 허리돌림
arcfill(R+.12,-176,184,Z0+5*CH,.15,.62,.8,1.3,.03)
# ---------- 천장: 가운데 돌기둥을 두른 고리 모양 볼트. 단마다 돌이 어긋난다
VR,VA,VB,VZ=3.575,2.625,1.85,Z0+5*CH+.13
def vlt(ph,a,rib=0.):
    def f(x,y,w):   # x: 볼트 결을 따라, y: 둘레, w: 두께(바깥)
        q=ph+x/2.27;c,s=math.cos(q),math.sin(q);n=math.hypot(c*VB,s*VA);r=VR+VA*c+(w-rib)*c*VB/n;return (CX+r*math.cos(D(a)+y/max(VR+VA*math.cos(ph),.9)),CY+r*math.sin(D(a)+y/max(VR+VA*math.cos(ph),.9)),VZ+VB*s+(w-rib)*s*VA/n)
    return f
NC=15;arc=[0]
for k in range(400): q=math.pi*k/400;arc.append(arc[-1]+math.pi/400*math.hypot(VA*math.sin(q),VB*math.cos(q)))
phs=np.interp(np.linspace(0,arc[-1],NC+1),arc,np.linspace(0,math.pi,401))
def hole_(a,r): d=(a-52+180)%360-180;return math.hypot(d/21,(r-4.75)/1.05)+.16*math.sin(a*.7+r*5)
RIB=[22.5+45*k for k in range(8)]
for i in range(NC):
    ph=(phs[i]+phs[i+1])/2;r=VR+VA*math.cos(ph);n=max(6,int(round(2*math.pi*r/(.92 if r>2 else .7))));o=U(0,360)
    h=(phs[i+1]-phs[i])*2.27
    for k in range(n):
        a=o+360*k/n;
        if hole_(a,r)<1: continue
        add(h*1.005-.012,2*math.pi*r/n-.012,.34,vlt(ph,a+U(-.3,.3),-.17+U(-.012,.012)),.020)
for a in RIB:                               # 갈비
    n=15
    for k in range(n):
        ph=math.pi*(k+.5)/n;r=VR+VA*math.cos(ph)
        if r<1.25: continue
        if abs((a-52+180)%360-180)<18 and False: continue
        add(math.pi/n*2.27*math.hypot(math.sin(ph)*VA/2.27,math.cos(ph)*VB/2.27)*1.02-.008,.40 if r>1.9 else .30,.34,vlt(ph,a,.02),.028)
    add(.34,.46,.26,cyl(R-.10,a,VZ-.15,.0),.05);add(.22,.38,.24,cyl(R-.05,a,VZ-.38,.0),.05)   # 갈비 받침
# ---------- 가운데 재는 기둥
def drum(r0,r1,z,h,n=20,tone=None,bev=.018):
    global nb
    t=bmesh.new();bmesh.ops.create_cone(t,cap_ends=True,segments=n,radius1=r0,radius2=r1,depth=h-.010);bmesh.ops.bevel(t,geom=[e for e in t.edges if abs(e.verts[0].co.z-e.verts[1].co.z)<1e-4],offset=bev,segments=2,affect='EDGES')
    ro=U(0,6);dx,dy=U(-.006,.006),U(-.006,.006);t.verts.index_update();b=len(BV)
    for w in t.verts: c,s=math.cos(ro),math.sin(ro);BV.append((CX+dx+w.co.x*c-w.co.y*s,CY+dy+w.co.x*s+w.co.y*c,z+h/2+w.co.z))
    k=U(0,1) if tone is None else tone
    for q in t.faces: BF.append([b+w.index for w in q.verts]);BT.append(k);KD.append(kind)
    t.free();nb+=1
PR=.50
add(1.5,1.5,.5,lambda x,y,w:(CX+x,CY+y,16.55+w),.05);drum(.66,.60,16.8,.28,24)
z=17.08
for h in(.62,.60,.64,.60): drum(PR,PR,z,h,28,tone=.8);z+=h
CAP=[(.50,.54,.16),(.56,.66,.20),(.68,.84,.22),(.86,1.02,.26),(1.00,1.03,.30)]
z=19.54
for a,b,h in CAP: drum(a,b,z,h,28,bev=.03);z+=h
# ---------- 바닥: 고리 넷. 물길 자리는 비운다
TR=[(AN,3.0,5.6),(AR,3.0,5.9),(AO,3.0,6.3)]   # (각도, 안쪽, 바깥쪽) 바닥을 가로지르는 물길
GW=.27
for i,(a,b) in enumerate(((3.02,3.78),(3.78,4.58),(4.58,5.40),(5.40,6.22))):
    r=(a+b)/2;arcfill(r,-180+31*i,180+31*i,Z0-.30,.30,b-a-.012,.62,1.15,.02,skip=[(t,GW+.13) for t,p,q in TR if p-.1<r<q+.2])
def rad(a,r,v,z):   # 물길 좌표: x 바깥쪽, y 옆, z 위
    c,s=math.cos(D(a)),math.sin(D(a));return lambda x,y,w:(CX+(r+x)*c-(v+y)*s,CY+(r+x)*s+(v+y)*c,z+w)
for t,p,q in TR:
    r=p-.42
    while r<q-.02:
        w=min(U(.7,1.05),q-r)
        for s in(-1,1): add(w-.01,.16,.86,rad(t,r+w/2,s*(GW+.08),Z0-.43+U(-.006,.006)),.022)
        add(w-.01,2*GW,.2,rad(t,r+w/2,0,(17.10 if t!=AO else 16.9)-.1),.01);r+=w
for t,rs in((AN,(3.5,4.12,4.74)),(AR,(3.42,4.04,4.66,5.2)),(AO,(3.55,4.2,4.86,5.5))):   # 건너는 돌판. 사이로 물이 보인다
    for r in rs: add(.44,.98+U(-.05,.05),.13,rad(t,r,U(-.03,.03),Z0+.012+U(-.004,.006)),.030)
# ---------- 못: 둥근 벽 세 단과 테두리
for i in range(3): arcfill(POOL+.2,-180+23*i,180+23*i,16.35+i*.46,.46,.40,.6,1.0,skip=[(t,GW+.06) for t,_,_ in TR] if i==2 else ())
arcfill(POOL+.20,-170,190,Z0-.12,.26,.50,.75,1.2,.04,skip=[(t,GW+.02) for t,_,_ in TR])
for i,(a,b) in enumerate(((.75,1.4),(1.4,2.05),(2.05,2.7))): arcfill((a+b)/2,0+40*i,360+40*i,16.25,.12,b-a-.012,.5,.9,.015)
# ---------- 북쪽 벽을 따라가는 돌 물길: 앞턱, 바닥, 끝막이
RF,RB=5.42,5.56
arcfill(RF+.13,AI-6.2,AR-3.4,Z0,.44,.27,.7,1.15,.032,skip=[(AN,.17)])
arcfill(RF+.13,AR+3.4,AR+6,Z0,.44,.27,.3,1.15,.032)
add(.27,.36,.16,cyl(RF+.13,AN,Z0+.0),.02)                    # 새는 턱
arcfill(RB+.33,AI-6.2,AG-1.,17.42,.10,.66,.6,1.0,.01);arcfill(RB+.33,AG-1,AR-3.2,17.52,.10,.66,.6,1.0,.01)
for a in(AI-6.4,AR+5.6): add(.74,.28,.47,cyl(RB+.28,a,Z0+.215),.03)
# 물막이: 낮은 앞기둥과 벽에 붙은 높은 기둥 사이에 돌판이 선다. 돌판에 얹힌 넓은 손잡이 돌이 앞기둥 위에 앉아 있다가 함께 들린다
add(.24,.30,.74,cyl(RF+.10,AG,Z0+.37),.035);add(.22,.32,1.34,cyl(R-.02,AG,Z0+.67),.035)
kind=1;add(.52,.085,.74,cyl((RF+R)/2+.04,AG,17.60+.37),.022,.004,tone=.95)   # 물막이 돌판
add(.70,.50,.17,cyl(5.74,AG,18.35+.085),.035,.004,tone=.95);kind=0
# ---------- 계단과 굴 속 물길의 갓돌, 덮개돌
for r,z in((5.70,18.0),): add(.52,1.02,.20,cyl(r,AE-4.7,z-.1),.03);add(.52,1.06,.20,cyl(r,AE+4.9,z-.1),.03)
def along(which,s0,s1,v,wd,h,zt,lmin,lmax,bev=.026,fl=True):
    c,nn,zf,s,t=chan(which);x=s0
    while x<s1-.05:
        w=min(U(lmin,lmax),s1-x);w=s1-x if s1-x-w<.25 else w;k=min(np.searchsorted(s,x+w/2),len(s)-1);p=c[k]+nn[k]*v;tx=t[k];n_=nn[k];zz=(zf[k] if fl else 0)+zt+U(-.008,.008)
        dz=(zf[min(k+4,len(s)-1)]-zf[max(k-4,0)])/max(s[min(k+4,len(s)-1)]-s[max(k-4,0)],1e-6) if fl else 0
        add(w-.012,wd,h,lambda X,Y,Z_:(p[0]+tx[0]*X+n_[0]*Y,p[1]+tx[1]*X+n_[1]*Y,zz-h/2+Z_+dz*X),bev);x+=w
sx=lambda which,x:float(np.interp(x,chan(which)[0][:,0],chan(which)[3]))
e0,e1=sx('E',XC0+.45),chan('E')[3][-1];w0,w1=0.,sx('W',XC1)
along('E',e0,e1,.47,.32,.80,.045,.7,1.15);along('E',e0+.8,e1,-.44,.20,.72,.03,.7,1.2);along('E',e0+.4,e1,0,.66,.10,17.46,.8,1.2,.01,False)
along('W',w0,w1,.47,.32,.92,.035,.7,1.15);along('W',w0,w1,-.44,.20,.92,.02,.7,1.2);along('W',w0,w1,0,.66,.10,16.72,.8,1.2,.01,False)
along('W',w1-.9,w1+1.7,.04,1.10,.15,.055,.55,.8,.035)       # 물이 덮개돌 밑으로 사라진다
along('W',2.4,2.95,.04,1.06,.14,.05,.5,.6,.035);along('E',e1-4.6,e1-4.0,.02,1.04,.14,.055,.5,.6,.035)
# ---------- 무너진 돌
for k in range(34):
    a=52+random.gauss(0,8.5);r=min(U(5.0,6.15),6.1);s=U(.26,.52) if k<11 else U(.05,.17);ax,ay,az=U(-.7,.7),U(-.7,.7),U(0,6.3);from mathutils import Euler;M=Euler((ax,ay,az)).to_matrix();x,y,_=pol(r,a);h=.30*max(0,1-abs(a-52)/15)*sm(4.9,6.1,r) if k<30 else 0
    add(s*1.35,s,s*.62,lambda X,Y,Z_:tuple(Vector((x,y,Z0+s*.24+h))+M@Vector((X,Y,Z_))),.03 if s>.2 else .012,.04)
# ---------- 큰 방에서 굴로 드는 돌 테두리: 여기까지는 큰 방의 바위, 여기부터는 굴의 바위
mc,mn,mt_,_=mouth();v0,a_,sp_,b_=(MP[k] for k in('v0','a','sp','b'))
def mpt(v,u,x): return (mc[0]+mn[0]*v+mt_[0]*x,mc[1]+mn[1]*v+mt_[1]*x,mc[2]+u)
for s_,u0,H_ in((1,-.12,(.46,.42,.44)),(-1,-.62,(.62,.40,.40,.40))):
    u=u0
    for h in H_: dv,dx=U(-.02,.03),U(-.03,.03);add(.56+U(-.03,.05),.40,h-.010,lambda x,y,w:mpt(v0+s_*(a_+.20)+dv+y,u+h/2+w,x+dx),.035,.012);u+=h
n=13
for k in range(n):
    q=math.pi*(k+.5)/n;L_=math.hypot(a_*math.sin(q),b_*math.cos(q))*math.pi/n;dx=U(-.03,.03);r_=U(-.02,.02);nx,ny=math.cos(q)/a_,math.sin(q)/b_;l_=math.hypot(nx,ny);nx/=l_;ny/=l_
    add(.56+U(-.03,.05),L_*1.10,.42,lambda x,y,w:mpt(v0+a_*math.cos(q)+nx*(.21+r_+w)-ny*y*(1+w*.45),sp_+b_*math.sin(q)+ny*(.21+r_+w)+nx*y*(1+w*.45),x+dx),.032,.012)
print('돌',nb,'면',len(BF),round(time.time()-T0,1),'초',flush=True)
def mesh(n,v,f): m=bpy.data.meshes.new(n);m.from_pydata([tuple(map(float,q)) for q in v],[],[tuple(map(int,q)) for q in f]);m.update();o=bpy.data.objects.new(n,m);C.objects.link(o);return o
# ---------- 바위: 돌 뒤의 거친 굴. 무너진 자리와 틈으로만 보인다
rv=[];rf=[];NA,NP=120,44
for i in range(NP+1):
    for j in range(NA):
        a=360*j/NA;u=i/NP
        if u<.36: r=R+.62;z=Z0-1.2+(4.05+.0)*(u/.36)
        else: q=(u-.36)/.64*math.pi*.92;r=VR+(VA+.62)*math.cos(q);z=VZ+(VB+.55)*math.sin(q)
        g=1-min(1.,max(0.,hole_(a,r)-.6)/.9) if u>.36 else 0.;p=np.array(pol(r,a,z));d=.10*float(fbm(p[None],3)[0]);k=d+(.42+.25*float(fbm(p[None]*1.7,4)[0]))*max(g,0);c,s=(math.cos((u-.36)/.64*math.pi*.92),math.sin((u-.36)/.64*math.pi*.92)) if u>=.36 else (1,0)
        rv.append((p[0]+c*k*math.cos(D(a)),p[1]+c*k*math.sin(D(a)),p[2]+s*k))
da=lambda a,c:abs((a-c+180)%360-180)
for i in range(NP):
    for j in range(NA):
        b=[i*NA+j,i*NA+(j+1)%NA,(i+1)*NA+(j+1)%NA,(i+1)*NA+j];a=360*(j+.5)/NA;z=np.mean([rv[k][2] for k in b])
        if i<NP*.36 and(da(a,AE)<17 and 17.93<z<20.7 or da(a,AW)<17 and 17.55<z<20.3 or da(a,AI)<5 and 17.<z<18.5 or da(a,AO)<5 and 16.5<z<18.1): continue
        rf.append(b[::-1])
# 바닥 밑도 바위로 막는다. 돌 틈으로 바깥이 비치지 않는다
nr=len(rv)
for r,z in((R+.62,15.95),(10.5,16.05),(3.,15.90),(.02,15.90)):
    for j in range(NA): rv.append(pol(r,360*j/NA,z))
for i in range(4):
    if i==1: continue
    p0=0 if i==0 else nr+(i-1)*NA;p1=nr+i*NA
    for j in range(NA): rf.append([p0+j,p0+(j+1)%NA,p1+(j+1)%NA,p1+j])
rock=mesh('rock',rv,rf)
stone=mesh('stone',BV,BF);m=stone.data;at=m.attributes.new('tone','FLOAT','FACE');at.data.foreach_set('value',np.array(BT,np.float32));at=m.attributes.new('kd','INT','FACE');at.data.foreach_set('value',np.array(KD,np.int32))
bpy.context.view_layer.objects.active=stone;stone.select_set(True);md=stone.modifiers.new('t','TRIANGULATE');bpy.ops.object.modifier_apply(modifier='t')
tb=[]
for w,s in(('E',5),('W',8)): V,F,_=tube2(w,s);tb.append(mesh('tube'+w,V,F))
# ---------- 걷는 이에게 보이지 않는 면을 뺀다
def bvh(o): return BVHTree.FromPolygons([v.co[:] for v in o.data.vertices],[p.vertices[:] for p in o.data.polygons])
nv=len(BV);nf=len(m.polygons);co=np.empty(len(m.vertices)*3);m.vertices.foreach_get('co',co);co=co.reshape(-1,3);tri=np.empty(nf*3,int);m.polygons.foreach_get('vertices',tri);tri=tri.reshape(-1,3);tone=np.empty(nf,np.float32);m.attributes['tone'].data.foreach_get('value',tone);kd=np.empty(nf,np.int32);m.attributes['kd'].data.foreach_get('value',kd)
fn=np.cross(co[tri[:,1]]-co[tri[:,0]],co[tri[:,2]]-co[tri[:,0]]);fn/=np.maximum(np.linalg.norm(fn,axis=1,keepdims=True),1e-12);B=bvh(stone);eye=[pol(r,a,Z0+h) for r,h,n in((3.3,1.65,9),(4.6,1.2,14),(5.1,2.6,9),(4.0,.35,9),(5.75,1.6,7),(3.2,2.9,5)) for a in np.arange(n)*360/n+n]
for w in'EW': c,_,z,_,_=chan(w);c0=(CE if w=='E' else CW)[0];eye+=[(*c0[int(k)][:2],c0[int(k)][2]+h) for k in np.linspace(0,len(c0)*(.98 if w=='E' else .6),7) for h in(.4,1.7)]
eye=np.array(eye);see=np.zeros(nf,bool);P=[co[tri].mean(1)]+[co[tri]@np.array(w) if 0 else (co[tri]*np.array(w)[None,:,None]).sum(1) for w in((.8,.1,.1),(.1,.8,.1),(.1,.1,.8))]
import hashlib;hk=HERE+'out/see_'+hashlib.md5(np.round(co,3).tobytes()).hexdigest()[:10]+'.npy';old=np.load(hk) if os.path.exists(hk) else None
for i in range(nf if old is None else 0):
    if kd[i]: see[i]=True;continue
    d=eye-P[0][i];l=np.linalg.norm(d,axis=1);f=(d@fn[i])/l;o=np.argsort(l)
    for k in o:
        if f[k]<.03: continue
        for q in P:
            a=q[i]+fn[i]*.003;e=eye[k]-a;L_=np.linalg.norm(e);h=B.ray_cast(a.tolist(),(e/L_).tolist(),L_)
            if h[0] is None: see[i]=True;break
        if see[i]: break
see=see if old is None else old;np.save(hk,see);vs=np.zeros(len(co),bool);vs[tri[see].ravel()]=True;keep=see|vs[tri].any(1)&(np.linalg.norm(np.cross(co[tri[:,1]]-co[tri[:,0]],co[tri[:,2]]-co[tri[:,0]]),axis=1)<.012)
_c=co[tri[see]].mean(1);_r=np.hypot(_c[:,0]-CX,_c[:,1]-CY);_a=np.degrees(np.arctan2(_c[:,1]-CY,_c[:,0]-CX))%360;print('벽 고리마다',np.histogram(_a[(_r>5.9)&(_r<6.3)&(_c[:,2]>18.4)],12,(0,360))[0]);print('보이는 삼각형',keep.sum(),'/',nf,round(time.time()-T0,1),'초',flush=True)
full=mesh('full',co,tri[~keep]);stone.select_set(False)      # 뺀 면은 굽는 동안 빛만 가린다
bm=bmesh.new();bm.from_mesh(m);bm.faces.ensure_lookup_table();bmesh.ops.delete(bm,geom=[bm.faces[i] for i in np.where(~keep)[0]],context='FACES');bm.to_mesh(m);bm.free()
def sel(o): bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
sel(rock);bpy.ops.object.shade_smooth();sel(stone);bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
# ---------- 라이트맵 자리. 돌은 왼쪽 0~.86, 바위는 오른쪽 띠
stone.data.uv_layers.new(name='lm');sel(stone);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.0012,scale_to_bounds=False);bpy.ops.object.mode_set(mode='OBJECT')
n=len(stone.data.loops);uv=np.empty(n*2,np.float32);stone.data.uv_layers['lm'].data.foreach_get('uv',uv);uv=uv.reshape(-1,2);print('uv',uv.min(0),uv.max(0));uv/=uv.max();uv=uv*.996+.002
uv[:,0]*=.90;stone.data.uv_layers['lm'].data.foreach_set('uv',uv.ravel())
L=rock.data.uv_layers.new(name='lm')
for p in rock.data.polygons:
    js=[v%NA for v in p.vertices];w=max(js)-min(js)>NA/2
    for l in p.loop_indices: v=rock.data.loops[l].vertex_index;i,j=divmod(v,NA);i=0 if i>NP else i;j=j+NA if w and j<NA/2 else j;L.data[l].uv=(.905+.092*i/NP,.004+.992*j/NA)
def mat(n,c):
    t=bpy.data.materials.new(n);t.use_nodes=True;b=t.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=.95;b.inputs['Specular IOR Level'].default_value=.1;return t
ms=mat('stone',(.44,.40,.33));mr=mat('rock',(.17,.165,.15))
for o in(stone,full): o.data.materials.append(ms)
for o in(rock,*tb): o.data.materials.append(mr)
print('TRI',{o.name:sum(len(p.vertices)-2 for p in o.data.polygons) for o in(stone,rock,*tb)},'uv 채움',flush=True)
def dump(o):
    m=o.data;m.calc_loop_triangles();L=len(m.loops);t=np.empty(len(m.loop_triangles)*3,np.int32);m.loop_triangles.foreach_get('loops',t);vi=np.empty(L,np.int32);m.loops.foreach_get('vertex_index',vi);co=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',co);no=np.empty(L*3,np.float32);m.corner_normals.foreach_get('vector',no);ex=np.empty(L*2,np.float32);m.uv_layers['lm'].data.foreach_get('uv',ex)
    tn=np.zeros(L,np.float32);kk=np.zeros(L,np.float32)
    if 'tone' in m.attributes:
        a=np.empty(len(m.polygons),np.float32);m.attributes['tone'].data.foreach_get('value',a);ls=np.empty(len(m.polygons),np.int32);m.polygons.foreach_get('loop_total',ls);tn=a.repeat(ls);b=np.empty(len(m.polygons),np.int32);m.attributes['kd'].data.foreach_get('value',b);kk=b.repeat(ls)
    A=np.concatenate([np.round(co.reshape(-1,3)[vi],4),np.round(no.reshape(-1,3),2),np.round(ex.reshape(-1,2),5),tn[:,None],kk[:,None]],1).astype(np.float32);u,inv=np.unique(A,axis=0,return_inverse=True);return u,inv.ravel()[t].reshape(-1,3)
su,si=dump(stone);ru,ri=dump(rock);np.savez_compressed(HERE+'hall2_ms.npz',su=su,si=si,ru=ru,ri=ri);print('정점',len(su),'삼각형',len(si),len(ri),round(time.time()-T0,1),'초',flush=True)
# ---------- 빛: 서쪽 굴로 드는 저녁 해와 노을, 동쪽 굴로 드는 큰 방의 청록 빛
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[1].default_value=0
# 돌 테두리 뒤를 막는 판: 굴 바깥으로 지는 해가 테두리 돌을 뒤에서 비추지 않게 한다. 굽는 동안만 있다
_V=tube2('E',5)[0][(mouth()[3]+1)*54:][:54];_o=_V.mean(0);_k=np.arange(54);_j=(_k+1)%54;mesh('shade',np.r_[_V,_o+(_V-_o)*4],np.r_[np.c_[_k,_j,_j+54],np.c_[_k,_j+54,_k+54]]).data.materials.append(mr)
def lamp(k,e,c,p,to=None,**a):
    l=bpy.data.lights.new(k,k);l.energy=e;l.color=c
    for x,y in a.items(): setattr(l,x,y)
    o=bpy.data.objects.new(k,l);C.objects.link(o);o.location=p
    if to is not None: o.rotation_euler=(Vector(p)-Vector(to)).to_track_quat('Z','Y').to_euler()
    return o
sd=Vector((.93,-.12,.155)).normalized();s=lamp('SUN',26,(1,.60,.27),(0,0,0),angle=.03);s.rotation_euler=sd.to_track_quat('Z','Y').to_euler()
lamp('AREA',520,(1,.66,.38),(303.2,46.9,18.9),(290,50,18.6),shape='DISK',size=3.2)
lamp('AREA',95,(.30,.86,1.),(269.6,65.2,20.0),(278.5,56.4,18.7),shape='DISK',size=2.4)
lamp('POINT',16,(.30,.86,1.),(277.4,57.6,20.6),shadow_soft_size=.5);lamp('POINT',60,(.30,.86,1.),(262.5,63.5,20.6),shadow_soft_size=1.)   # 큰 방에서 되비친 빛
lamp('POINT',5,(.45,.85,.95),pol(3.6,215,Z0+3.2),shadow_soft_size=1.2);lamp('POINT',6,(.8,.85,.8),pol(3.8,80,Z0+3.3),shadow_soft_size=1.2)
S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=SPP;S.cycles.max_bounces=9;S.cycles.diffuse_bounces=8;S.cycles.use_denoising=False;S.cycles.sample_clamp_indirect=4;S.render.bake.margin=0;S.render.bake.use_clear=False;S.render.threads_mode='FIXED';S.render.threads=int(os.environ.get('TH','4'))
if SPP==0:   # 형상과 빛을 눈으로 본다
    bpy.ops.wm.save_as_mainfile(filepath=HERE+'out/hall2.blend');S.cycles.samples=20;S.cycles.use_denoising=True;S.render.resolution_x=560;S.render.resolution_y=315;S.view_settings.view_transform='Standard';S.view_settings.exposure=float(os.environ.get('EXPO','1.6'));cd=bpy.data.cameras.new('c');cd.angle=math.radians(88);cam=bpy.data.objects.new('c',cd);C.objects.link(cam);S.camera=cam
    for i,(p,t) in enumerate(((pol(7.4,AE,18.2+1.65),pol(1,AW,18.6)),(pol(4.4,AE-20,Z0+1.65),pol(5,250,18.6)),(pol(4.3,100,Z0+1.65),pol(5,215,18.3)),(pol(4.6,AW+8,Z0+1.65),pol(2.5,170,18.7)),(pol(4.2,200,Z0+1.65),pol(6,60,19.6)),((272.5,62.6,18.3+1.65),pol(6.7,AE,19)))):
        if str(i) not in os.environ.get('CAMS','012345'): continue
        cam.location=p;cam.rotation_euler=(Vector(p)-Vector(t)).to_track_quat('Z','Y').to_euler();S.render.filepath=HERE+f'out/cy{i}.png';bpy.ops.render.render(write_still=True)
    sys.exit()
im=bpy.data.images.new('lm',Q,Q,float_buffer=True);im.pixels.foreach_set(np.full(Q*Q*4,-1,np.float32))
for t in(ms,mr): n=t.node_tree.nodes.new('ShaderNodeTexImage');n.image=im;t.node_tree.nodes.active=n
for o in(stone,rock): sel(o);t=time.time();bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'});print('굽기',o.name,round(time.time()-t,1),'초',flush=True)
a=np.empty(Q*Q*4,np.float32);im.pixels.foreach_get(a);np.save(HERE+'hall2_lm.npy',a.reshape(Q,Q,4)[:,:,:3]);print('최대',a.max(),flush=True)
