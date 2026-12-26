"""2단계 회색 덩어리: 구역마다 건축과 큰 자연물을 단순한 모양으로 놓는다. 3~6단계에서 구역별로 실제 모델로 바꾼다."""
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import binary_erosion,binary_dilation,label
from layout import *
from terrain import h,poly_sd,GORGE,ST,X0,Y0
from kit import *
import zpk
g1=lambda x,y:float(h(x,y)[0])
STONE,BASALT,DARK,WOOD,LEAF,ICEC,LIME=(.40,.365,.30),(.27,.28,.29),(.20,.21,.22),(.23,.16,.10),(.17,.26,.09),(.55,.75,.84),(.80,.78,.70)
WAY=cKDTree(np.concatenate([np.array(curve(p,.4)) for p in([q for q in main if q[0]<201],[q for q in main if q[0]>=299],forest,trail)])[:,:2]);RIV=cKDTree(np.array(curve(river,.4))[:,:2])
way=lambda x,y:WAY.query([x,y])[0];riv=lambda x,y:RIV.query([x,y])[0]
class Zone:
    def __init__(s,n): s.n=n;s.L=[];s.solid=[];s.floor=[];s.info={}
    def add(s,m,col=STONE,mat='grey',far=False,name='b'):
        V,F=m[:2];s.L.append((name,mat,V,F,m[2] if len(m)>2 else np.tile([*col],(len(V),1)),far))
    def block(s,x,y,r): s.solid.append((x,y,r))
    def slab(s,p,w): s.floor.append((np.array(p,float),w))   # 걷는 바닥: 꺾은선과 너비
    def walk(s,wk,path,cap):
        z=wk['z'];st=wk['st'];X=wk['x0']+np.arange(z.shape[0])*st;Y=wk['y0']+np.arange(z.shape[1])*st;A,B=np.meshgrid(X,Y,indexing='ij')
        if hasattr(s,'mask'): z[~s.mask(A,B,z)]=np.nan
        for x,y,r in s.solid:
            i0,i1=np.searchsorted(X,[x-r-.35,x+r+.35]);j0,j1=np.searchsorted(Y,[y-r-.35,y+r+.35]);q=z[i0:i1,j0:j1];q[np.hypot(A[i0:i1,j0:j1]-x,B[i0:i1,j0:j1]-y)<r+.3]=np.nan
        for p,w in s.floor:
            c=np.array(curve([tuple(q) for q in p],.15));d,k=cKDTree(c[:,:2]).query(np.stack([A.ravel(),B.ravel()],1),distance_upper_bound=w);m=(d<w).reshape(A.shape);z[m]=c[np.minimum(k,len(c)-1),2].reshape(A.shape)[m]
        L,_=label(np.isfinite(z));c=np.array(curve(path,.5));i=np.round((c[:,0]-wk['x0'])/st).astype(int);j=np.round((c[:,1]-wk['y0'])/st).astype(int);ok=(i>=0)&(j>=0)&(i<z.shape[0])&(j<z.shape[1]);v=L[i[ok],j[ok]];keep=np.unique(v[v>0]);z[~np.isin(L,keep)]=np.nan;return wk
    def meshes(s,SH,far=False):
        G={}
        for n,mat,V,F,c,fr in s.L:
            if far and not fr: continue
            if not far and fr=='only': continue
            G.setdefault(mat,[]).append((V,F,c))
        o=[]
        for mat,L in G.items():
            k=0;V=[];F=[];C=[]
            for v,f,c in L: V.append(v);F.append(f+k);C.append(c);k+=len(v)
            V,F,C=map(np.concatenate,(V,F,C))
            if C.shape[1]==2: o.append((mat,mat,zpk.mesh(V,F,uv=C)));continue
            n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N=np.zeros_like(V)
            for q in range(3): np.add.at(N,F[:,q],n)
            N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9);o.append((mat,mat,zpk.mesh(V,F,col=np.concatenate([C,SH.ao(V,F,N,True)[:,None]],1),lit=SH.sun(V,N,True))))
        return o
def edge(K,path,cap,every,make,avoid=2.5,seed=1):
    """걷는 영역의 바깥 테두리에 물체를 둔다. 벼랑처럼 이미 막힌 곳은 뺀다"""
    c=np.array(curve(path,1.));g=np.random.default_rng(seed);P=[]
    for i in range(0,len(c)-1):
        t=c[i+1,:2]-c[i,:2];t/=max(np.linalg.norm(t),1e-6)
        for sd in(-1,1):
            q=c[i,:2]+np.array([-t[1],t[0]])*sd*(cap+g.uniform(-.8,1.2))
            if way(*q)<cap-1.4 or riv(*q)<avoid or any(math.dist(q,p)<every for p in P): continue
            a=[g1(q[0]+dx,q[1]+dy) for dx,dy in((-1.5,0),(1.5,0),(0,-1.5),(0,1.5))]
            if max(abs(a[0]-a[1]),abs(a[2]-a[3]))/3>.95: continue
            P.append(tuple(q));make(q[0],q[1],len(P))
def tree_free(x,y): return way(x,y)>2.3 and math.dist((x,y),SKY)>5.2 and not(217<x<228 and abs((x-222.5)*.631+(y-93.25)*.776)<3.2) and AQ.query([x,y])[0]>2.6
AQ=cKDTree(np.array(curve(aqueduct,.5))[:,:2])
def build(Z):
    D={n:Zone(n) for n in Z};ice,go,fo,ru=D['ice'],D['gorge'],D['forest'],D['ruins'];zof=lambda x:go if x<207 else fo if x<312 else ru
    # ---- 하천과 못 (바깥에 드러난 구간)
    r=np.array(curve(river,1.));r[:,2]=np.minimum.accumulate(r[:,2])
    for K,a,b,w in((ice,57,107,1.9),(ru,301,345,2.4),(ru,344,414,3.0)):
        p=r[(r[:,0]>=a)&(r[:,0]<=b)];K.add(ribbon(p,w,lift=-.12),mat='water',far='only' if K is ice else True)
    f1=[(165.4,66.0,50.1),(166.3,66.7,48.2),(167.2,67.3,43.5),(167.7,67.7,39.5),(168.2,68.1,35.6)];f2=[(172.4,72.0,35.5),(173.2,72.6,33.4),(173.8,73.1,30),(174.3,73.5,25.7)]
    for f in(f1,f2): go.add(ribbon(f,[2.0,2.4,2.7,2.9,3.0][:len(f)],sub=6),mat='fall',far='only')
    import ice as ice_;ice_.build(ice)
    import gorge,ruins;gorge.build(go);ru.R=[];ru.I=[];fo.R=[];fo.I=[];RE=(go,ru,fo)
    # ---- 수도교
    A=np.array(curve(aqueduct,.5));d=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(A[:,:2],axis=0),axis=1))]);at=lambda u:np.array([np.interp(u,d,A[:,k]) for k in range(3)]);u=8.5;piers=[1.5]
    while u<d[-1]-3:
        o=next((e for e in(0,.8,-.8,1.6,-1.6,2.4,-2.4,3.2,-3.2,4,-4) if way(*at(u+e)[:2])>2.6 and riv(*at(u+e)[:2])>1.9 and math.dist(at(u+e)[:2],SKY)>4),None)
        if o is None: print('교각 자리 없음',at(u).round(1));o=0
        piers.append(u+o);u+=8.0
    piers.append(d[-1]-2.6)
    for i,u in enumerate(piers):
        x,y,z=at(u);v=at(u+.5)-at(u-.5);yaw=math.atan2(v[1],v[0]);b=g1(x,y)-.8;K=zof(x);H_=z-1.0-b;K in RE and gorge.pier(K,x,y,b,z-.55,1.35,1.75,yaw)
        for s0,s1,w in((0,.5,1.9),(.5,1,1.55)):
            K.add(box((x,y,b+H_*(s0+s1)/2),(w*.85,w*1.25,H_*(s1-s0)+.02),yaw),far='only' if K in RE else True)
        K.block(x,y,1.15)
        if i+1<len(piers):
            p,q=at(u+.6),at(piers[i+1]-.6);zt=min(p[2],q[2])-.35;K=zof((p[0]+q[0])/2);K in RE and gorge.arch(K,at(u+.62)[:2],at(piers[i+1]-.62)[:2],zt-.2,zt-4.1,1.7);K.add(archspan(p[:2],q[:2],zt,zt-3.9,1.55),far='only' if K in RE else True)
            if zt-3.9-max(g1(*p[:2]),g1(*q[:2]))>7: zz=zt-8.2;K.add(archspan(p[:2],q[:2],zz+.2,zz-3.3,1.3),far='only' if K in RE else True)
    for k in range(int(d[-1]/2)):
        p,q=at(k*2),at(min(k*2+2,d[-1]));m=(p+q)/2;yaw=math.atan2(*(q-p)[:2][::-1]);K=zof(m[0]);K in RE and gorge.channel(K,p,q);o=np.array([-math.sin(yaw),math.cos(yaw),0]);K.add(box(m-[0,0,.42],(2.06,1.75,.24),yaw),far='only' if K in RE else True)
        for sd in(-1,1): K.add(box(m+o*sd*.72+[0,0,.02],(2.06,.3,.72),yaw),far='only' if K in RE else True)
    for K,a_,b_ in((go,0,207),(fo,207,312),(ru,312,330)):
        p=A[(A[:,0]>=a_)&(A[:,0]<b_+.6)]
        if len(p)>2:K.add(ribbon(p,1.1,lift=.02,sub=1),mat='water')
    # ---- 숲
    g=np.random.default_rng(21);T=[]
    def plant(x,y,hh,far):
        T.append((x,y));k,l=tree(np.array([x,y,g1(x,y)]),hh,len(T)*7+1);K=fo;c=np.array(LEAF)*g.uniform(.75,1.25)*[g.uniform(.85,1.2),1,g.uniform(.8,1.1)];K.block(x,y,.035*hh)   # 모양은 site/tree.js 가 그린다(자리는 treesites.py)
    c=np.array(curve(forest,.5))
    for _ in range(9000):
        p=c[g.integers(len(c))];a=g.uniform(0,6.3);q=g.uniform(2.4,24);x,y=p[0]+math.cos(a)*q,p[1]+math.sin(a)*q
        if not(207<x<330) or not tree_free(x,y) or riv(x,y)<2.5 and x>300 or T and min(math.dist((x,y),t) for t in T)<(3.2 if way(x,y)>7 else 4.4): continue
        if abs(g1(x+1,y)-g1(x-1,y))>2.2 or x>322 and y<62 or math.dist((x,y),TOWER)<8 or poly_sd(GORGE,np.array([x]),np.array([y]))[0]<2.5: continue
        if glade_h(x,y)<5.5: continue
        plant(x,y,g.uniform(8,14.5)*(1 if x<300 else .7),len(T)%2==0)
        if len(T)>=330: break
    print('나무',len(T))
    p=np.array([(219,96.1),(226,90.4)]);yaw=math.atan2(*(p[1]-p[0])[::-1])  # 속이 빈 쓰러진 나무의 옆면은 막는다
    for u in np.linspace(0,1,14):
        for sd in(-1,1): q=p[0]+(p[1]-p[0])*u+np.array([-math.sin(yaw),math.cos(yaw)])*1.65*sd;fo.block(*q,.1)
    import forest as forest_;forest_.build(fo,T)
    # ---- 유적과 바다
    ruins.build(ru)
    return D
_C=np.concatenate([np.array(curve(p,.4)) for p in([q for q in main if q[0]<201],[q for q in main if q[0]>=299],forest,trail)])
def WAYZ(x,y): return float(_C[WAY.query([x,y])[1],2])
