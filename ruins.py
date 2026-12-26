"""4단계 유적과 바다: 분배탑, 안마당과 수조, 물레방아, 무너진 집, 갯벌, 난파선, 등대, 바다 기둥, 식물. 결과는 Zone 의 R(실제 모델), I(식물 자리)."""
import numpy as np,math
from scipy.spatial import cKDTree
from scipy.ndimage import label,map_coordinates
from layout import *
from terrain import h
from kit import *
from kit import _B,_BF
from real import *
cv=lambda p,s=.3:np.array(curve(p,s))
hh=lambda x,y:h(np.atleast_1d(x),np.atleast_1d(y))
h1=lambda x,y:float(hh(x,y)[0])
MAIN=cv([q for q in main if q[0]>=299]);FOR=cv([q for q in forest if q[0]>=300]);WAYS=np.concatenate([MAIN,FOR]);WT=cKDTree(WAYS[:,:2])
RA=cv([q for q in river if q[0]>=284]);RA[:,2]=np.minimum.accumulate(RA[:,2]);RT=cKDTree(RA[:,:2]);RT_=np.gradient(RA[:,:2],axis=0);RT_/=np.maximum(np.linalg.norm(RT_,axis=1,keepdims=True),1e-6)
FLAT=1.02;YZ=YARD[4]                                  # 갯벌 물높이, 안마당 바닥
WHEEL=np.array([368.,53.3,11.25]);WR=2.45
def noise2d(x,y,s,seed=0): x,y=np.atleast_1d(x),np.atleast_1d(y);return noise3(np.stack([x,y,np.full(len(x),seed*13.7)],1),s,2)
def wetf(p):
    """물가와 갯벌에서 젖는 정도"""
    d,k=RT.query(p[:,:2]);n=noise3(p,2.2)*.22;w=np.clip(1.15-d/2.6,0,1)*np.clip(1.1-(p[:,2]-RA[k,2]-.05)/.55,0,1)
    w=np.maximum(w,np.clip((1.62-p[:,2])/.62,0,1)*(p[:,0]>384));q=np.maximum(np.abs(p[:,0]-350.5)-3.6,np.abs(p[:,1]-77)-2.5);w=np.maximum(w,np.clip(.75-np.maximum(q,0)/.9,0,1)*np.clip((p[:,2]-YZ+.4)/.3,0,1)*np.clip((YZ+1-p[:,2])/.3,0,1));return np.clip(w+n*(w>.02),0,1)
def coreb(c,size,yaw): V,F=flat(_B*size@rot(yaw).T+c,_BF);n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9);return V,F,np.repeat(n,3,0)
def mason(L,g,a,b,z0,prof,th=.6,course=.42,w=.8,ops=(),bev=.03,jit=.012,ring=.36,rag=.3):
    """a-b 를 잇는 돌벽. prof(s): 그 자리의 꼭대기 높이(무너진 윤곽). ops: 뚫린 곳 (가운데 s, 너비, 아래 z, 홍예가 시작하는 z, 홍예인가)"""
    a,b=np.array(a,float)[:2],np.array(b,float)[:2];l=np.linalg.norm(b-a);t=(b-a)/l;nn=np.array([-t[1],t[0]]);yaw=math.atan2(t[1],t[0]);P=prof if callable(prof) else (lambda s:prof);zm=max(P(s) for s in np.linspace(0,l,40));z=z0;k=0;below=[(-9,l+9)]
    held=lambda u,v,z:sum(max(0,min(v,q)-max(u,p)) for p,q in below+[(c-ww/2-ring,c+ww/2+ring) for c,ww,zb,zs,ar in ops if zs-.1<z<zs+(ww/2+ring if ar else .3)+course*1.2])>.5*(v-u)
    while z<zm-.05:
        q=course*g.uniform(.86,1.16);q=min(q,zm-z+.02) if zm-z<course*1.3 else q;bl=[]
        for c,ww,zb,zs,ar in ops:
            top=zs+(ww/2+ring*.72 if ar else .30);zc=z+q/2
            if zc<zb or zc>top: continue
            r=ww/2 if zc<zs else math.sqrt(max(0,(ww/2+ring*.72)**2-(zc-zs)**2)) if ar else ww/2+.24;bl.append((c-r,c+r))
        bl.sort();fr=[];s=0
        for u,v in bl:
            if u>s: fr.append((s,u))
            s=max(s,v)
        if s<l: fr.append((s,l))
        got_all=[]
        for u,v in fr:
            s=u;first=True;got=[]
            while s<v-.03:
                e=w*g.uniform(.62,1.38)*(.55 if first and k%2 else 1);first=False
                if v-s-e<w*.32: e=v-s
                m=s+e/2;tp=P(m)
                if z+q*.55<tp and held(s,s+e,z) and not(z+q*1.7>tp and g.random()<rag and tp<zm+9 and callable(prof)):
                    c=a+t*m+nn*g.normal(0,.010);loose=z+q*1.6>tp and callable(prof);L.append(bbox((c[0],c[1],z+q/2),(e-.013,th+g.uniform(-.03,.045),q-.012),rot(yaw+g.normal(0,.02 if loose else .005),0,g.normal(0,.012) if loose else 0),bev,jit,g));got.append((s,s+e))
                s+=e
            got_all+=got;i=0
            while i<len(got):   # 돌 틈으로 뒤가 비치지 않게 속을 채운다
                j=i
                while j+1<len(got) and abs(got[j+1][0]-got[j][1])<.02: j+=1
                u0,v0=got[i][0]+.05,got[j][1]-.05
                if v0-u0>.12: L.append(coreb((*(a+t*(u0+v0)/2),z+q/2-.02),(v0-u0,th*.55,q+.0),yaw))
                i=j+1
        below=got_all;z+=q;k+=1
    for c,ww,zb,zs,ar in ops:
        m=a+t*c
        if ar:
            r=ww/2;n=max(7,int(np.pi*(r+ring/2)/.40)|1)
            for k in range(n):
                an=np.pi*(k+.5)/n;s=c+math.cos(an)*(r+ring/2);zz=zs+math.sin(an)*(r+ring/2)
                if zz>P(min(max(s,0),l))+.1 or not -.1<s<l+.1: continue
                p=a+t*s;L.append(bbox((p[0],p[1],zz),(np.pi*(r+ring/2)/n+.035,th+.07,ring*(1.16 if k==n//2 else 1)),rot(yaw)@rot(0,-math.atan2(math.cos(an),-math.sin(an))),.026,.009,g))
        elif zs<P(c): L.append(bbox((m[0],m[1],zs+.15),(ww+.56,th+.06,.31),rot(yaw,0,g.normal(0,.01)),.03,.012,g))
        if zb>z0+.3 and zb<P(c): L.append(bbox((m[0],m[1],zb-.06),(ww+.3,th+.16,.15),rot(yaw),.03,.01,g))
def ragged(pts,amp=.28,seed=0,sc=1.3):
    """무너진 벽 윤곽: (s, z) 꺾은선에 잔 요철을 더한다"""
    p=np.array(pts,float);q=np.random.default_rng(seed).uniform(0,50);return lambda s:float(np.interp(s,p[:,0],p[:,1])+amp*noise3(np.array([[s,q,0.]]),sc,2)[0])
def lathe(c,prof,n=18,g=None,chip=0.,R=None,cap=True,seed=0,hard=.5):
    """회전체. prof: (반지름, 높이) 아래에서 위로. 꺾임이 큰 곳은 정점을 나눠 모서리를 살린다"""
    p=np.array(prof,float);a=np.arange(n)*2*np.pi/n+(g.uniform(0,6) if g else 0);V=[];N=[];F=[];o=0;cs=np.stack([np.cos(a),np.sin(a)],1)
    for k in range(len(p)-1):
        d=p[k+1]-p[k];m=np.array([d[1],-d[0]]);m/=max(np.linalg.norm(m),1e-9)
        for r,z in(p[k],p[k+1]): V.append(np.concatenate([cs*r,np.full((n,1),z)],1));N.append(np.concatenate([cs*m[0],np.full((n,1),m[1])],1))
        i=np.arange(n);j=(i+1)%n;F+=[np.stack([o+i,o+j,o+j+n],1),np.stack([o+i,o+j+n,o+i+n],1)];o+=2*n
    if cap:
        for q,s in((p[-1],1),(p[0],-1)): V.append(np.concatenate([np.concatenate([cs*q[0],np.full((n,1),q[1])],1),[[0,0,q[1]]]]));N.append(np.tile([0,0,float(s)],(n+1,1)));i=np.arange(n);j=(i+1)%n;F.append(np.stack([o+i,o+j,np.full(n,o+n)],1)[:,::s]);o+=n+1
    V=np.concatenate(V);N=np.concatenate(N)
    if chip: u=noise3(V*[1,1,1.]+seed*3.1+np.array(c)*.7,.35,3);V=V-N*(np.maximum(u-.25,0)*chip)[:,None]*[1,1,.3]
    if R is not None: V=V@R.T;N=N@R.T
    return V+c,np.concatenate(F),N
# ---------- 나무: uv = (결 방향 길이, 둘레 방향)
def plank(c,size,R=None,g=None,bev=.012,jit=.005):
    V,F,N=bbox((0,0,0),size,None,bev,jit,g);k=int(np.argmax(size));o=[i for i in range(3) if i!=k];uv=np.stack([V[:,k]+g.uniform(0,9),V[:,o[0]]+V[:,o[1]]*1.7+g.uniform(0,9)],1);R=np.eye(3) if R is None else R;return V@R.T+c,F,N@R.T,uv
def sweep(P,r,m=7,g=None,rough=0.,flat_=1.):
    P=np.array(P,float);r=np.broadcast_to(r,len(P)).astype(float);T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);u=np.cross(T,[0,0,1.]);u[np.linalg.norm(u,axis=1)<.05]=[1,0,0];u/=np.linalg.norm(u,axis=1,keepdims=True);v=np.cross(u,T);a=np.arange(m+1)*2*np.pi/m;l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]
    nr=np.cos(a)[None,:,None]*u[:,None]+np.sin(a)[None,:,None]*v[:,None]*flat_;V=P[:,None]+nr*r[:,None,None]
    if rough: V=V+nr*(noise3((V*[1,1,1]).reshape(-1,3),.4,2).reshape(V.shape[:2])*rough)[...,None]*r[:,None,None]
    q=g.uniform(0,9);uv=np.stack([np.repeat(l,m+1)+q,np.tile(a,len(P))*np.repeat(r,m+1)+q],1);i=np.arange(len(P)-1)[:,None]*(m+1)+np.arange(m);F=np.concatenate([np.stack([i,i+m+1,i+m+2],-1).reshape(-1,3),np.stack([i,i+m+2,i+1],-1).reshape(-1,3)]);V=V.reshape(-1,3);N=nr.reshape(-1,3);N/=np.linalg.norm(N,axis=1,keepdims=True)
    f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);F=F if (f*N[F[:,0]]).sum()>0 else F[:,::-1];return V,F,N,uv
def catuv(L):
    o=0;V=[];F=[];N=[];U=[]
    for v,f,n,u in L: V.append(v);F.append(f+o);N.append(n);U.append(u);o+=len(v)
    return tuple(np.concatenate(q) for q in(V,F,N,U))
_cat=cat;TV=[None]
def cat(L):
    """돌마다 색을 조금씩 다르게 둔다"""
    g=np.random.default_rng(len(L));TV[0]=np.concatenate([np.full(len(q[0]),np.clip(g.normal(0,.11),-.22,.26)) for q in L]);return _cat(L)
def build(K):
    g=np.random.default_rng(44)
    def put(mat,m,moss=0.,tint=None,wet=None):
        if mat in('wood','wheel'): m=(*m[:3],m[3]/32)   # 꾸러미는 0~1만 담으므로 셰이더에서 32배로 되돌린다
        V,F,N=m[:3];c=np.ones(len(V)) if len(m)<4 or m[3].ndim>1 else m[3];w=wetf(V) if wet is None else np.full(len(V),wet);t=noise3(V,3.1,2)*.14+.5+(0 if tint is None else tint);t=t+TV[0] if mat=='stone' and TV[0] is not None and len(TV[0])==len(V) else t;lo=np.clip(1-(V[:,2]-hh(V[:,0],V[:,1]))/1.5,0,1)
        ms=np.clip(moss+.30*lo+.35*w*(V[:,0]<390)+noise3(V,1.4)*.24,0,1)*np.where(V[:,0]>385,.55,1);K.R.append((mat,V,F,N,np.stack([w,ms,np.clip(t,0,1),c],1))+((m[3],) if len(m)>3 and m[3].ndim>1 else ()))
    def seat(kind,x,y,z,s,nr=(0,0,1),yaw=None): K.I.append((kind,x,y,z,s,g.uniform(0,6.283) if yaw is None else yaw,*nr))
    def wallblock(a,b,r,skip=()):
        a,b=np.array(a,float),np.array(b,float);l=np.linalg.norm(b-a);n=int(l/.3)+2
        for u in np.linspace(0,l,n):
            if not any(abs(u-c)<w/2+r*.3 for c,w in skip): K.block(*(a+(b-a)*u/l),r)
    rubble=[]                                         # 벽 밑에 흩어질 돌: (x,y,퍼짐,개수)
    # ================= 분배탑
    tx,ty=TOWER;L=[];lv=[14.6,21.6,28.4,35.0,41.0]
    for k in range(4):
        z0,z1=lv[k],lv[k+1];r=3.35-.13*k;th=1.05-.12*k;c=[(-r,-r),(r,-r),(r,r),(-r,r)]
        for s in range(4):
            a,b=np.array(c[s])+[tx,ty],np.array(c[(s+1)%4])+[tx,ty];t=(b-a)/np.linalg.norm(b-a);inn=np.array([-t[1],t[0]]);a2=a+inn*th/2+t*(th if s%2 else 0);b2=b+inn*th/2-t*(th if s%2 else 0);l=np.linalg.norm(b2-a2)
            ops=[(l/2,2.3-.1*k,z0+(1.75 if k==0 else .75),z0+3.9,True)] if not(k==3 and s==3) else [];pr=z1
            if k==3: pr=ragged({0:[(0,41.2),(l*.4,40.6),(l*.62,38.6),(l,37.0)],1:[(0,36.6),(l*.3,36.2),(l*.7,38.2),(l,40.2)],2:[(0,40.4),(l,41.2)],3:[(0,41.2),(l,41.2)]}[s],.35,k*9+s)
            mason(L,g,a2,b2,z0,pr,th,.52,1.0,ops,.04,.016,.42,.18)
        if k<3:                                       # 층마다 두른 갓돌과 바닥
            for s in range(4):
                a,b=np.array(c[s])+[tx,ty],np.array(c[(s+1)%4])+[tx,ty];t=(b-a)/np.linalg.norm(b-a);l=np.linalg.norm(b-a);u=-.16
                while u<l+.1: e=min(g.uniform(.7,1.15),l+.16-u);p=a+t*(u+e/2)-np.array([-t[1],t[0]])*.02;L.append(bbox((*p,z1-.13),(e-.014,.44,.28),rot(math.atan2(t[1],t[0])),.045,.012,g));u+=e
            for i in range(4): L.append(bbox((tx-r+th+(i+.5)*(2*r-2*th)/4,ty,z1-.22),((2*r-2*th)/4-.02,2*r-2*th+.3,.26),None,.02,.01,g)) if not(k==1 and i==2) else None
    for i,(x,y) in enumerate(((-2.7,-2.7),(-2.7,2.7),(-2.7,0),(0,2.75))): L.append(bbox((tx+x,ty+y,41.62+.2*(i%2)),(.95,.95,1.0+.4*(i%2)),rot(g.normal(0,.03)),.05,.02,g))   # 남은 난간
    m=cat(L);put('stone',m,.10+.10*np.clip((26-m[0][:,2])/8,0,1));print('분배탑 돌',len(L),'삼각형',len(m[1]))
    for a in np.linspace(-3.4,3.4,7):
        for b in np.linspace(-3.4,3.4,7): K.block(tx+a,ty+b,.5)
    for k in range(4): z0,z1=lv[k],lv[k+1];[K.add(box((tx+x*(2.72-.13*k),ty+y*(2.72-.13*k),(z0+z1)/2),(1.35,1.35,z1-z0)),(.60,.55,.46),far='only') for x in(-1,1) for y in(-1,1)];K.add(box((tx,ty,z1-1.1),(6.6-.26*k,6.6-.26*k,2.2 if k<3 else 1.4)),(.60,.55,.46),far='only')
    rubble+=[(tx+4.6,ty+1.5,1.8,34),(tx+3,ty-5,1.6,16),(tx-1,ty+5,1.5,10)]
    # 탑에서 마당 수조로 내려오는 물길
    ch=np.array([(323.3,66.6,22.9),(330.6,71.6,19.4),(338,75.6,17.0),(346.6,77.0,15.75)]);L=[];d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(ch[:,:2],axis=0),axis=1))];at=lambda u:np.array([np.interp(u,d,ch[:,k]) for k in range(3)]);u=0;W=[]
    while u<d[-1]-.1:
        e=min(1.25,d[-1]-u);p,q=at(u),at(u+e);c=(p+q)/2;v=q-p;yaw=math.atan2(v[1],v[0]);pt=-math.atan2(v[2],np.hypot(v[0],v[1]));Q=rot(yaw,pt);l=np.linalg.norm(v)
        L.append(bbox(c-Q@[0,0,.24],(l-.012,.86,.20),Q,.03,.01,g))
        for s in(-1,1): L.append(bbox(c+Q@[0,s*.36,-.02],(l-.012,.20,.42),Q,.03,.012,g))
        u+=e
    for u in np.arange(3.4,d[-1]-1.5,3.35):
        p=at(u);b=h1(p[0],p[1])-.5;v=at(u+.2)-at(u-.2);yaw=math.atan2(v[1],v[0]);z=b
        if WT.query(p[:2])[0]<1.9: continue
        while z<p[2]-.36: q=min(g.uniform(.36,.52),p[2]-.34-z);L.append(bbox((p[0],p[1],z+q/2),(.78+g.uniform(-.03,.03),.98+g.uniform(-.03,.03),q-.012),rot(yaw+g.normal(0,.02)),.035,.012,g));z+=q
        L.append(bbox((p[0],p[1],p[2]-.42),(.98,1.12,.18),rot(yaw,pt),.03,.01,g));K.block(p[0],p[1],.62);K.add(box((p[0],p[1],(b+p[2])/2),(.8,1,p[2]-b),yaw),(.60,.55,.46),far='only')
    m=cat(L);put('stone',m,.16);print('물길',len(L),len(m[1]));s_=[];[s_.append(at(u)) for u in np.arange(0,d[-1]+.01,.4)]
    def stream(P,w,lift,foam):
        P=np.array(P,float);t=np.gradient(P[:,:2],axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True);nn=np.stack([-t[:,1],t[:,0]],1);V=np.concatenate([np.concatenate([P[:,:2]+nn*q*w/2,P[:,2:]+lift],1)[:,None] for q in(-1,0,1)],1).reshape(-1,3);i=np.arange(len(P)-1)[:,None]*3+np.arange(2);F=np.concatenate([np.stack([i,i+3,i+4],-1).reshape(-1,3),np.stack([i,i+4,i+1],-1).reshape(-1,3)]);f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);F=F if f[:,2].sum()>0 else F[:,::-1];T=np.repeat(t,3,0);K.R.append(('brook',V,F,np.tile([0,0,1.],(len(V),1)),np.stack([np.full(len(V),.14),np.full(len(V),foam),T[:,0]*.5+.5,T[:,1]*.5+.5],1)))
    stream(s_,.54,-.02,.35)
    def fall(p0,dr,v0,drop,w0,w1,n,layer,seed,lift=0):
        """던져진 물의 포물선 (협곡 폭포와 같은 방식)"""
        q=np.random.default_rng(seed);tm=math.sqrt(2*drop/9.8);t_=np.r_[-.12,np.linspace(0,1,n)*tm];d=np.array(dr,float);d/=np.linalg.norm(d);sd=np.array([-d[1],d[0]]);M=5;V=[];U=[];N=[];C=[]
        for i,tt in enumerate(t_):
            x=v0*tt;z=-4.9*tt*tt if tt>0 else .02;wd=w0+(w1-w0)*max(0,tt/tm)
            for j in range(M+1): e=j/M-.5;k=x+lift+(.25-e*e)*.12;V.append([p0[0]+d[0]*k+sd[0]*e*wd,p0[1]+d[1]*k+sd[1]*e*wd,p0[2]+z]);U.append([j/M,max(tt+.4,0)/3]);N.append([d[0]*.9-sd[0]*e*.8,d[1]*.9-sd[1]*e*.8,.25]);C.append([layer/4,max(0,tt/tm),1,1])
        i=np.arange(len(t_)-1)[:,None]*(M+1)+np.arange(M);F=np.concatenate([np.stack([i,i+1,i+M+2],-1).reshape(-1,3),np.stack([i,i+M+2,i+M+1],-1).reshape(-1,3)]);N=np.array(N);K.R.append(('fall',np.array(V),F,N/np.linalg.norm(N,axis=1,keepdims=True),np.array(C),np.array(U)))
    for k in(0,1): fall((346.7,77.0,15.74),(1,.02),1.2,1.27,.46,.56,8,k,60+k,.05*k)
    fall((323.0,66.4,28.6),(.83,.55),.5,5.6,.35,.6,12,1,70);
    # ================= 안마당
    x0,x1,y0,y1,z=YARD;L=[];y=y0+.3;row=0
    while y<y1-.25:                                   # 바닥돌: 줄마다 너비가 다르고 군데군데 가라앉거나 빠졌다
        wy=g.uniform(.62,.95);wy=min(wy,y1-.2-y);x=x0+.3
        while x<x1-.3:
            e=min(g.uniform(.6,1.5),x1-.25-x);cx,cy=x+e/2,y+wy/2;x+=e;s=noise2d(cx,cy,2.6,3)[0]
            if abs(cx-350.5)<3.45 and abs(cy-77)<2.35 or math.hypot(cx-350,cy-69.2)<2.45 or e<.12: continue
            if s>.62 or g.random()<.035: g.random()<.8 and seat('turf',cx+g.normal(0,.15),cy+g.normal(0,.12),z-.04,g.uniform(.5,1.0));continue
            L.append(bbox((cx,cy,z-.09+g.normal(0,.009)-.035*max(0,s)),(e-.02,wy-.02,.2),rot(g.normal(0,.006),g.normal(0,.010),g.normal(0,.010)),.03,.012,g))
        y+=wy;row+=1
    for r0,r1,n in((.0,.42,1),(.45,1.02,12),(1.05,1.72,20),(1.75,2.35,28)):   # 물길을 새긴 둥근 판
        if n==1: L.append(lathe((350,69.2,z-.16),[(.42,0),(.42,.17),(.39,.20)],24,g));continue
        for k in range(n):
            a=(k+.5)*2*np.pi/n+r0;r=(r0+r1)/2;L.append(bbox((350+r*np.cos(a),69.2+r*np.sin(a),z-.07+g.normal(0,.004)),(r1-r0-.018,2*np.pi*r/n-.02,.2),rot(a),.02,.006,g))
    m=cat(L);put('stone',m,.02);print('마당 바닥',len(L),len(m[1]))
    L=[]
    for r in(1.38,2.05):                              # 판에 새긴 물결 표식 (석공 표식과 같은 모양)
        for k in range(int(2*np.pi*r/.115)): a=k*.115/r;L.append(bbox((350+(r+.045*np.sin(k*1.05))*np.cos(a),69.2+(r+.045*np.sin(k*1.05))*np.sin(a),z+.034),(.022,.10,.012),rot(a+.42*np.cos(k*1.05)),.003,.001,g))
    put('stone',cat(L),0,-.45)
    L=[];G1=(72.,3.3);G2=(70.7,3.4)                   # 문 두 곳
    walls=[((x0,y0),(x0,y1),[(0,18.3),(3,18.4),(5.2,19.2),(12.4,19.2),(13.5,17.6),(16,16.9),(19,17.4)],[(G1[0]-y0,G1[1],z-.5,z+1.9,True),(15.6,1.0,z+1.1,z+2.0,True)],.95),
           ((x1,y0),(x1,y1),[(0,14.7),(2.4,15.6),(4.2,18.6),(11.4,19.0),(12.2,16.4),(13.1,14.7),(16.5,14.35),(18,14.6),(19,15.6)],[(G2[0]-y0,G2[1],z-.5,z+1.9,True)],.95),
           ((x0+.3,y1),(x1-.3,y1),[(0,17.6),(3,18.8),(7,19.4),(8.6,18.2),(9.2,15.4),(11,15.0),(12.5,16.6),(15.4,16.8)],[(2.8,1.1,z+1.0,z+2.2,True),(5.7,1.1,z+1.0,z+2.2,True)],.8)]
    for i,(a,b,pr,ops,th) in enumerate(walls): mason(L,g,a,b,z-1.1,ragged(pr,.32,20+i),th,.45,.86,ops,.035,.015,.40)
    wallblock((x0,y0),(x0,y1),.45,[(G1[0]-y0,G1[1])]);wallblock((x1,y0+2),(x1,y1),.45,[(G2[0]-y0-2,G2[1])]);wallblock((x0,y1),(x1,y1),.45)
    for a,b,h_ in(((x0,y0),(x0,70.3),4.4),((x0,73.7),(x0,y1),3.2),((x0,y1),(351,y1),5),((353,y1),(x1,y1),2.6),((x1,68.9),(x1,y0+3.5),4),((x1,72.5),(x1,75),4.4),((x1,75),(x1,y1),1.8)): a,b=np.array(a),np.array(b);c=(a+b)/2;K.add(box((*c,z+h_/2-.6),(np.linalg.norm(b-a),.8,h_+1.2),math.atan2(*(b-a)[::-1])),(.60,.55,.46),far='only')
    rubble+=[(x1+1.8,79,1.5,22),(x1-1.6,77.5,.9,8),(353,y1+1.6,1.4,16),(x1+1.5,65,1.3,14),(x0-1.6,79,1.3,12),(353.5,y1-1.4,.8,7)]
    # 북쪽 열주
    P0=[(xx,y0+1.0) for xx in np.arange(x0+1.8,x1-.6,2.62)];hs=[3.6,3.6,3.6,2.3,3.6,1.0]
    for k,((xx,yy),hc) in enumerate(zip(P0,hs)):
        L.append(bbox((xx,yy,z+.12),(1.02,1.02,.30),rot(g.normal(0,.02)),.04,.012,g));zz=z+.27;L.append(lathe((xx,yy,zz),[(.46,0),(.47,.07),(.40,.13)],22,None));zz+=.13;u=0
        while u<hc-.05:
            e=min(g.uniform(.62,.86),hc-u);r0,r1=.39-.055*(u/3.6)**1.6,.39-.055*((u+e)/3.6)**1.6;L.append(lathe((xx+g.normal(0,.006),yy+g.normal(0,.006),zz),[(r0-.022,0),(r0,.022),((r0+r1)/2,e/2),(r1,e-.026),(r1-.022,e-.004)],22,None,.085,seed=k+u));zz+=e;u+=e
        if hc>3: L.append(lathe((xx,yy,zz),[(.335,0),(.37,.05),(.36,.10),(.47,.26),(.50,.30)],22,None,.10,seed=k));L.append(bbox((xx,yy,zz+.40),(1.10,1.10,.20),rot(g.normal(0,.015)),.035,.014,g))
        K.block(xx,yy,.5);K.add(prism((xx,yy,z),.38,hc,8,smooth=True),(.55,.50,.42),far='only')
    zc=z+.27+.13+3.6+.5;b=[]
    for k in(0,1):                                    # 남은 홍예 두 칸
        a,c=P0[k],P0[k+1];pr=ragged([(0,zc+2.2),(1.3,zc+2.15),(2.7,zc+(2.2 if k==0 else 1.0))],.18,40+k);mason(L,g,(a[0]-(.42 if k==0 else 0),a[1]),(c[0]+(.42 if k else 0),c[1]),zc,pr,.78,.36,.62,[(1.31+(.42 if k==0 else 0),1.72,zc-.1,zc+.02,True)],.03,.012,.33);K.add(archspan(a,c,zc+2.1,zc,.75,1.0),(.60,.55,.46),far='only')
    x_=351.6                                           # 쓰러진 기둥: 토막이 나란히 누웠다
    for k in range(5): e=g.uniform(.62,.85);r=.38-.012*k;Q=rot(.35+g.normal(0,.05))@rot(0,np.pi/2);c=np.array([x_+.35*0,66.6,z+r+.02]);L.append(lathe(c,[(r-.02,0),(r,.022),(r,e-.022),(r-.02,e)],22,None,.11,Q,seed=50+k));[K.block(x_+q*np.cos(.35),66.6+q*np.sin(.35),.35) for q in(0,.4)];x_+=(e+g.uniform(.05,.3));L[-1]=(L[-1][0]+[0,(x_-351.6)*.34,0],*L[-1][1:])
    # 수조: 닳은 테두리와 단
    bx,by=350.5,77.0
    for (ax,ay),(cx,cy) in(((-3.5,-2.4),(3.5,-2.4)),((3.5,2.4),(-3.5,2.4)),((-3.5,1.95),(-3.5,-1.95)),((3.5,-1.95),(3.5,1.95))):
        a,c=np.array([bx+ax,by+ay]),np.array([bx+cx,by+cy]);mason(L,g,a,c,z-.35,z+.48,.44,.40,.95,(),.03,.01);l=np.linalg.norm(c-a);t=(c-a)/l;u=-.12 if abs(ay)==2.4 else 0
        while u<l+.05: e=min(g.uniform(.8,1.35),l+(.12 if abs(ay)==2.4 else 0)-u);p=a+t*(u+e/2);(e>.1) and L.append(bbox((*p,z+.56),(e-.014,.60,.17),rot(math.atan2(t[1],t[0]),0,g.normal(0,.008)),.045,.012,g));u+=max(e,.1)
    L.append(bbox((bx,by,z-.12),(6.7,4.6,.1),None,.01,0,g))
    for a in np.arange(-3.6,3.7,.45):
        for b in np.arange(-2.6,2.7,.45): K.block(bx+a,by+b,.25)
    m=cat(L);put('stone',m,.10);print('마당 벽·기둥·수조',len(L),len(m[1]))
    def patch(name,x0,x1,y0,y1,step,zf,sel,foam=lambda a,b:0*a,flow=lambda a,b:np.zeros((len(a),2)),dm=2.):
        A,B=np.meshgrid(np.arange(x0,x1+step/2,step),np.arange(y0,y1+step/2,step),indexing='ij');a,b=A.ravel(),B.ravel();zz=zf(a,b);dep=zz-hh(a,b);u=sel(a,b,dep).reshape(A.shape);n1=A.shape[1];I,J=np.where(u[:-1,:-1]&u[1:,:-1]&u[1:,1:]&u[:-1,1:]);v=lambda i,j:i*n1+j;F=np.concatenate([np.stack([v(I,J),v(I+1,J),v(I+1,J+1)],1),np.stack([v(I,J),v(I+1,J+1),v(I,J+1)],1)]);f=flow(a,b);K.R.append((name,np.stack([a,b,zz],1),F,np.tile([0,0,1.],(len(a),1)),np.stack([np.clip(dep/dm,0,1),np.clip(foam(a,b)*np.ones(len(a)),0,1),f[:,0]*.5+.5,f[:,1]*.5+.5],1)));print(name,len(F))
    patch('pool',bx-3.3,bx+3.3,by-2.2,by+2.2,.3,lambda a,b:np.full(len(a),z+.40),lambda a,b,d:np.ones(len(a),bool),lambda a,b:np.clip(1.1-np.hypot(a-347.4,b-77)/.6,0,1),lambda a,b:np.stack([np.clip(1-np.hypot(a-347.4,b-77)/3,0,1)*.4,0*a],1),1.2)
    # ================= 개울
    zr=lambda a,b:np.maximum(RA[RT.query(np.stack([a,b],1))[1],2]-.12,.03);sl=np.abs(np.gradient(RA[:,2]))/.3
    patch('brook',300.5,428,40,104,.42,zr,lambda a,b,d:(d>-1.1)&(RT.query(np.stack([a,b],1))[0]<3.4)&(a<426),lambda a,b:np.clip(sl[RT.query(np.stack([a,b],1))[1]]*1.7-.12,0,.62)+.8*np.exp(-((a-369.6)**2+(b-53.3)**2)/2.2),lambda a,b:RT_[RT.query(np.stack([a,b],1))[1]]*np.clip(1-RT.query(np.stack([a,b],1))[0]/3.2,0,1)[:,None])
    # ================= 물레방아: 방앗간 터와 물길 벽
    L=[];WL=[];wx,wy,wz=WHEEL;gz=h1(368,54.9)
    for yy,s in((51.75,1),(54.85,-1)): mason(L,g,(363.6,yy),(372.6,yy),7.4,ragged([(0,9.9 if s>0 else 10.2),(3,10.3),(6,10.2),(9,8.9)],.12,60+s),.62,.40,.8,(),.03,.015)
    for yy in(51.85,54.75): mason(L,g,(wx-.62,yy),(wx+.62,yy),9.8,wz-.18,.8,.38,.62,(),.03,.012)
    mx0,mx1,my0,my1=363.6,371.8,45.6,51.4;zb=8.0
    mason(L,g,(mx0,my1),(mx1,my1),zb,ragged([(0,12.6),(2,13.6),(5,14.0),(8.2,13.0)],.2,63),.62,.36,.62,[(2.0,.8,10.8,11.6,True),(6.4,.8,10.8,11.6,True)],.03,.018)
    mason(L,g,(mx0,my0),(mx1,my0),zb,ragged([(0,12.8),(3,11.0),(6,10.2),(8.2,12.4)],.3,64),.62,.36,.62,(),.03,.018)
    mason(L,g,(mx0,my0),(mx0,my1),zb,ragged([(0,12.8),(2.9,15.6),(5.8,12.6)],.15,65),.62,.36,.62,[(2.9,1.1,8.9,10.9,True)],.03,.018)
    mason(L,g,(mx1,my0),(mx1,my1),zb-.6,ragged([(0,12.2),(2.0,13.4),(3.2,11.2),(5.8,12.8)],.3,66),.62,.36,.62,[(3.9,1.0,9.6,10.5,True)],.03,.018)
    for x in np.arange(363,373,.6): [K.block(x,q,.4) for q in np.arange(45.5,55.3,.6)]
    K.add(box((367.7,48.5,10.6),(8.2,5.8,5.2)),(.58,.53,.44),far='only');rubble+=[(366.5,44.2,1.3,14),(373.2,49.5,1.2,14),(373.4,56.4,1.0,8)]
    m=cat(L);put('stone',m,.16,-.10);print('방앗간',len(L),len(m[1]))
    ax=sweep([(wx,wy-1.75,wz),(wx,wy,wz),(wx,wy+1.70,wz),(wx,wy+1.71,wz)],[.15,.15,.15,.004],10,g);WL.append(ax);N_=16
    for k in range(N_):
        a=2*np.pi*k/N_;rm=WR-.28;ca,sa=math.cos(a),math.sin(a);Q=rot(0,-a);c=np.array([wx+ca*(WR-.05),wy,wz+sa*(WR-.05)]);WL.append(plank(c,(.52,1.06,.045),Q@rot(0,.18),g))
        am=a+np.pi/N_;chd=2*rm*math.sin(np.pi/N_)+.03
        for s in(-1,1):
            WL.append(plank((wx+math.cos(am)*rm,wy+s*.50,wz+math.sin(am)*rm),(.24,.075,chd),rot(0,-am),g));WL.append(plank((wx+math.cos(am)*(rm-.02),wy+s*.575,wz+math.sin(am)*(rm-.02)),(.20,.045,chd*.62),rot(0,-am+np.pi/N_*.2),g))
            if k%2==0: WL.append(plank((wx+ca*rm/2,wy+s*.44,wz+sa*rm/2),(rm-.05,.085,.13),Q,g))
        WL.append(plank((wx+math.cos(am)*(rm-.13),wy,wz+math.sin(am)*(rm-.13)),(.035,.98,chd),rot(0,-am),g))
    m=catuv(WL);put('wheel',m,.12,0,.75);print('물레',len(m[1]));K.add(prism((wx,wy,wz),.5,.5,8),(.2,.15,.1),far='only')
    for k in range(12): a=k*np.pi/6;K.add(box((wx+2.2*math.cos(a),wy,wz+2.2*math.sin(a)),(1.2,1.0,.2),0,-a+math.pi/2),(.23,.16,.10),far='only')
    # ================= 무너진 집: 막돌벽, 문과 창, 남은 들보
    L=[];WD=[]
    H_=[((372.6,72.4),6.2,4.8,.3,[2.7,3.6,4.6,2.2],3),((384.4,79.6),5.2,5.0,-.2,[2.4,1.1,3.2,2.6],0),((331.2,81.2),6.4,5.2,.4,[2.2,3.9,3.2,1.2],0),((381.6,51.0),4.6,4.2,.15,[2.6,1.3,1.8,3.0],1),((397.6,58.2),4.2,4.0,.5,[1.0,.7,1.9,1.5],1)]
    for i,((hx,hy),sx,sy,yw,hs,ds) in enumerate(H_):
        Q=rot(yw)[:2,:2];C=[np.array([hx,hy])+Q@np.array(q) for q in((-sx/2,-sy/2),(sx/2,-sy/2),(sx/2,sy/2),(-sx/2,sy/2))];gzz=min(h1(*c) for c in C)-.5;zf=h1(hx,hy)
        for s in range(4):
            a,b=C[s],C[(s+1)%4];t=(b-a)/np.linalg.norm(b-a);a2=a+t*(.29 if s%2 else -.29);b2=b-t*(.29 if s%2 else -.29);l=np.linalg.norm(b2-a2);h0,h1_=hs[s],hs[(s+1)%4];mid=max(h0,h1_)+(1.5 if s==ds and i<3 else g.uniform(-.9,.1));pr=ragged([(0,zf+h0),(l*.28,zf+h0*.9),(l*.5,zf+mid),(l*.72,zf+h1_*.9),(l,zf+h1_)],.30,100+i*5+s,1.0);ops=[(l*.5,1.0,gzz,zf+1.55,s%2==0)] if s==(ds+1)%4 else [(l*.32,.62,zf+1.15,zf+1.75,False),(l*.70,.62,zf+1.15,zf+1.75,False)] if min(h0,h1_)>1.9 else []
            mason(L,g,a2,b2,gzz,pr,.58,.29,.50,ops,.035,.022,.30,.35);wallblock(a,b,.32);K.add(box((*((a+b)/2),zf+(h0+h1_)/4-.3),(l,.55,(h0+h1_)/2+.8),math.atan2(t[1],t[0])),(.56,.51,.42),far='only')
        rubble+=[(*(C[(int(np.argmin(hs)))]+Q@[0,0]),1.5,20),(hx,hy,1.3,12)]
        for _ in range(3 if i<3 else 1):              # 내려앉은 들보
            a=np.array([hx,hy])+Q@g.uniform([-sx*.35,-sy*.3],[sx*.35,sy*.3]);e=g.uniform(2.2,sx*.8);R_=rot(g.uniform(0,6.3),g.uniform(-.45,-.15));WD.append(plank((*a,h1(*a)+e*.16),(e,.17,.19),R_,g,.02,.012))
        for _ in range(9): a=np.array([hx,hy])+Q@g.uniform([-sx*.4,-sy*.36],[sx*.4,sy*.36]);seat('turf' if g.random()<.7 else 'broad',*a,h1(*a)-.03,g.uniform(.7,1.4))
    m=cat(L);put('stone',m,.14,-.13);print('집',len(L),len(m[1]))
    # ================= 돌무더기
    L=[]
    for x,y,s,n in rubble:
        for _ in range(n):
            a=(x+g.normal(0,s),y+g.normal(0,s))
            if WT.query(a)[0]<1.35 or RT.query(a)[0]<1.5: continue
            q=g.uniform(.22,.62);sz=(q*g.uniform(1,1.7),q*g.uniform(.7,1.1),q*g.uniform(.55,.9));L.append(bbox((*a,h1(*a)+sz[2]*g.uniform(.02,.42)),sz,rot(g.uniform(0,6.3),g.normal(0,.3),g.normal(0,.3)),.05,.03,g));q>.42 and K.block(*a,q*.55)
    m=cat(L);put('stone',m,.14);print('돌무더기',len(L),len(m[1]))
    # ================= 길: 디딤돌과 등대 언덕 계단
    L=[]
    for S_,x_lo,x_hi in((MAIN,300,437),(FOR,300,333)):
        s_=S_[(S_[:,0]>=x_lo)&(S_[:,0]<=x_hi)];d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(s_[:,:2],axis=0),axis=1))];at2=lambda u:np.array([np.interp(u,d,s_[:,k]) for k in range(3)]);u=0
        while u<d[-1]-.4:
            p,q=at2(u),at2(u+.38);sl_=abs(q[2]-p[2])/.38;c=(p+q)/2;t=q[:2]-p[:2];yaw=math.atan2(t[1],t[0]);nn=np.array([-math.sin(yaw),math.cos(yaw)])
            if x0-.4<c[0]<x1+.4 and y0<c[1]<y1 or 413.2<c[0]<424: u+=.38;continue
            if sl_>.17:
                W_=1.95+.2*noise2d(u,0,2,1)[0];cut=sorted(g.uniform(-.5,.5,g.integers(1,3)));e=[-W_/2]+cut+[W_/2]
                for a_,b_ in zip(e,e[1:]):
                    if b_-a_<.22: continue
                    o=nn*(a_+b_)/2;L.append(bbox((c[0]+o[0],c[1]+o[1],max(p[2],q[2])-.19+g.normal(0,.008)),(.47,b_-a_-.014,.36),rot(yaw+g.normal(0,.012),g.normal(0,.01),g.normal(0,.01)),.035,.012,g))
            elif g.random()<(.75 if abs(c[0]-350)<18 else .42 if c[0]<395 else .12):
                o=nn*g.normal(0,.38);r=g.uniform(.27,.48);q_=column(poly(g,r,g.integers(5,8)),-.10,.045,g,None,True,False,gap=0,bev=.05,joint=2,tilt=.03,rag=.3);L.append((q_[0]+[c[0]+o[0],c[1]+o[1],h1(c[0]+o[0],c[1]+o[1])],*q_[1:3]));u+=.18
            u+=.38
    m=cat(L);put('stone',m,.02);print('길돌',len(L),len(m[1]))
    # ================= 징검돌과 바다의 기둥, 물가 바위
    L=[];tn=[]
    for k,(x,y) in enumerate(((415.2,91.6),(416.7,90.9),(418.1,90.1),(419.6,89.3),(421.0,88.4),(422.4,87.5))):
        q=column(poly(g,.76,6),-.9,1.78+g.normal(0,.02),g,None,True,False,tilt=.02,rag=.12);L.append((q[0]+[x,y,0],*q[1:]));tn.append(np.full(len(q[0]),g.normal(0,.1)))
        for _ in range(3): a=g.uniform(0,6.3);v=column(poly(g,g.uniform(.3,.5)),-.8,g.uniform(.1,.9),g,None,True,False);L.append((v[0]+[x+1.15*np.cos(a),y+1.15*np.sin(a),0],*v[1:]));tn.append(np.zeros(len(v[0])))
    zz=[h1(413.4,92.2),1.8,1.8,1.8,h1(424.2,86.2)];K.slab([(413.6,92.2,zz[0]),(415.2,91.6,1.8),(419.6,89.3,1.8),(422.4,87.5,1.8),(424.0,86.4,zz[4])],.62)
    ST=((452,86,2.9,7.2),(456.4,91.4,2.0,4.6),(447,96.5,1.8,3.4),(463,80,3.6,10.5),(431,104.5,2.2,3.9),(404,50,2.6,4.6),(410,45,3.2,6.4),(452,40,3.4,8.5),(458,46,2.0,4.2),(470,70,2.6,6.0),(436,32,2.4,5.0),(418,36,1.5,2.6),(426,108,1.3,2.0))
    for i,(sx,sy,r,hc) in enumerate(ST):
        s=.70;e=r+1.6;P=np.array([(sx+a+(j%2)*s/2,sy+b) for j,b in enumerate(np.arange(-e,e,s*.866)) for a in np.arange(-e,e,s)]);P+=g.normal(0,.13,P.shape);C=cells(P);d=np.hypot(P[:,0]-sx,P[:,1]-sy)/r*(1+.22*noise2d(P[:,0],P[:,1],2.2,i));top=np.where(d<1.12,hc*np.clip(1.0-.80*d**2.3+.20*noise2d(P[:,0],P[:,1],1.7,i+40),.07,1.05)+g.normal(0,.13,len(P)),-9);bed=np.minimum(hh(P[:,0],P[:,1]),0)-.6;lean=g.normal(0,.05,2)
        for j,(pts,nb) in C.items():
            if top[j]<bed[j]+.4 or np.abs(pts-P[j]).max()>1.1: continue
            lo=np.array([max(bed[j],top[k]-.25) for k in nb]);q=column(pts,bed[j],top[j],g,lo,True,False,gap=.004,joint=2.3,tilt=.10,rag=.10);V=q[0].copy();V[:,:2]+=lean*np.maximum(V[:,2:],0)**1.25;L.append((V,*q[1:]));tn.append(np.full(len(V),g.normal(0,.13)))
        K.add(prism((sx,sy,-2),r*.95,2+hc*.72,7,i,r*.6),(.2,.205,.21),far='only')
    m=cat(L);put('rock',m,.02,np.concatenate(tn));print('바다 기둥',len(L),len(m[1]))
    BO=[(404.2,103.6,.9),(396.5,96.4,1.1),(394.8,99.2,.6),(420.4,96.6,.5),(410.6,105.6,.7),(399.8,88.2,.55),(361.6,57.4,.6),(376.4,56.2,.7),(379.0,57.0,.45),(389.2,62.2,.8),(394,66.3,.6),(428.2,90.2,.8),(429.6,87.6,.5),(425.6,82.0,.6),(431.0,85.4,.45),(438.0,80.8,.9),(441.2,73.0,.7),(434.0,66.0,.6),(437.2,57.8,1.0),(449.4,58,1.1),(448.0,68.6,.8)]
    for _ in range(26000):
        if g.random()<.55: i=g.integers(len(MAIN));p=MAIN[i];a=g.uniform(0,6.3);q=g.uniform(5.5,15);b=(p[0]+q*np.cos(a),p[1]+q*np.sin(a))
        else: b=(g.uniform(392,458),g.uniform(38,108))
        r=min(float(np.exp(g.normal(-.35,.55))),2.1);zq=h1(*b)
        if not 300<b[0]<460 or zq<-1.2 or WT.query(b)[0]<4.0+r*.7 or RT.query(b)[0]<1.5+r or abs(b[0]-350)<10.5 and abs(b[1]-72)<12 or math.dist(b,TOWER[:2])<7+r or math.dist(b,LIGHT[:2])<6.5+r or any(math.dist(b,c)<4.6+r for c in [q[0] for q in H_]) or 362<b[0]<374 and 43<b[1]<56 or 394<b[0]<420 and 85<b[1]<106 and g.random()<.93 or noise2d(*b,9,31)[0]<.12 or any(math.dist(b,c[:2])<(r+c[2])*(.82 if g.random()<.5 else 1.5) for c in BO): continue
        BO.append((*b,r))
        if len(BO)>190: break
    L=[]
    for i,(bx_,by_,r) in enumerate(BO): L.append(chunk((bx_,by_,h1(bx_,by_)+r*.15),r,800+i,3 if r>.8 else 2,rough=.07));K.block(bx_,by_,r*.86);r>1.1 and K.add(rock((bx_,by_,h1(bx_,by_)+r*.15),r,800+i),(.22,.225,.225),far='only')
    m=cat(L);put('rock',m,np.clip(m[2][:,2]-.2,0,1)*.42);print('바위',len(BO),len(m[1]))
    L=[]
    for _ in range(1500):                             # 물가와 갯벌의 자갈
        if g.random()<.45: p=RA[g.integers(len(RA))];b=(p[0]+g.normal(0,1.5),p[1]+g.normal(0,1.5))
        else: b=(g.uniform(393,430),g.uniform(78,108))
        zq=h1(*b)
        if WT.query(b)[0]<.65 or not -.3<zq or b[0]<302: continue
        r=min(.30,.045*np.exp(abs(g.normal(0,.75))));L.append(chunk((*b,zq+r*.2),r,9000+len(L),1 if r<.17 else 2,.62,.03,6))
    m=cat(L);put('gravel',m,0,None);print('자갈',len(L),len(m[1]))
    # ================= 갯벌: 물웅덩이, 난파선, 말뚝, 떠밀려 온 나무
    A,B=np.meshgrid(np.arange(388,424.1,.3),np.arange(82,112.1,.3),indexing='ij');Z=hh(A.ravel(),B.ravel()).reshape(A.shape);wl=Z<FLAT;lb,_=label(wl);bad=np.unique(np.concatenate([lb[(Z<FLAT-.55)&wl],lb[0],lb[-1],lb[:,0],lb[:,-1]]));ok=wl&~np.isin(lb,bad[bad>0]);from scipy.ndimage import binary_dilation;ok=binary_dilation(ok,iterations=2)&(Z<FLAT+.16);sel=lambda a,b,d:ok[np.clip(np.round((a-388)/.3).astype(int),0,ok.shape[0]-1),np.clip(np.round((b-82)/.3).astype(int),0,ok.shape[1]-1)]
    patch('tide',388,424,82,112,.3,lambda a,b:np.full(len(a),FLAT),sel,dm=.6)
    WB=np.array([404.5,101.0]);yw=.62;Q=rot(yw,.045,.20);bz=h1(*WB)-.42;bl,bw,bh=8.6,2.9,1.75     # 뼈대만 남은 배
    hull=lambda u,v:np.array([(u-.5)*bl,(bw/2)*np.sin(np.pi*np.clip(u*.94+.03,0,1))**.62*np.sin(v)*(1 if abs(v)<=np.pi/2 else 1),bh*(1-np.cos(v))*(.86+.5*(2*u-1)**2)+.28*(2*u-1)**4*bh])
    WD.append(sweep([Q@hull(u,0)+[*WB,bz-.06] for u in np.linspace(.0,1,15)],.11,6,g))
    for s in(-1,1): e=1. if s>0 else 0.;WD.append(sweep([Q@(hull(e,0)+[s*.35*q**1.4,0,q*(2.35 if s>0 else 1.5)])+[*WB,bz-.05] for q in np.linspace(0,1,7)],np.linspace(.12,.08,7),6,g))
    for k in range(17):
        u=.05+.9*k/16
        for s in(-1,1):
            e=np.clip(g.normal(.86 if s<0 else .60,.20),.25,1.05)*1.42
            if g.random()<.10: continue
            WD.append(sweep([Q@hull(u,s*v)+[*WB,bz] for v in np.linspace(.02,e,8)],np.linspace(.075,.05,8),5,g,.15))
    for s in(-1,1):
        for v in np.arange(.22,1.35 if s<0 else .8,.17):
            u0,u1=sorted(np.clip([g.uniform(.03,.35),g.uniform(.55,.97)],0,1))
            if g.random()<.22: u0,u1=u0+.2,u1-.1
            n=int((u1-u0)*18)+3;P=np.array([hull(u,s*v)*[1,1.035,1]+[0,0,-.02] for u in np.linspace(u0,u1,n)]);T=np.gradient(P,axis=0);w_=np.array([hull(u,s*(v+.07))-hull(u,s*(v-.07)) for u in np.linspace(u0,u1,n)]);w_/=np.linalg.norm(w_,axis=1,keepdims=True);nm=np.cross(T,w_);nm/=np.linalg.norm(nm,axis=1,keepdims=True);nm*=np.sign((nm*(P-[0,0,1.2])).sum(1))[:,None]
            V=[];N=[];UV=[];F=[];l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];q0=g.uniform(0,9)
            for si,(du,dn) in enumerate(((-.105,0),(.105,0),(.105,.035),(-.105,.035),(-.105,0))): V.append(P+w_*du+nm*dn);N.append(nm*(1 if si in(2,3) else -1)*.9+w_*(np.sign(du))*.35);UV.append(np.stack([l+q0,np.full(n,q0+si*.11)],1))
            V=np.concatenate(V);N=np.concatenate(N);N/=np.linalg.norm(N,axis=1,keepdims=True)
            for si in range(4): i=np.arange(n-1)+si*n;F+=[np.stack([i,i+1,i+n+1],1),np.stack([i,i+n+1,i+n],1)]
            F=np.concatenate(F);f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);sg=(f*N[F].mean(1)).sum(1)<0;F[sg]=F[sg][:,::-1];WD.append((V@Q.T+[*WB,bz],F,N@Q.T,np.concatenate(UV)))
    for u in np.linspace(-3.6,3.6,13):
        for v in(-.9,0,.9): p=rot(yw)[:2,:2]@[u,v]+WB;K.block(*p,.45)
    for k in range(15):                               # 바다로 이어지는 낡은 말뚝
        t=k/14;p=np.array([398.6,106.6])*(1-t)+np.array([429.5,111.0])*t+g.normal(0,.12,2);b=min(h1(*p),FLAT)-.5;e=g.uniform(.7,2.0)*(1.15-.4*t);a=g.normal(0,.07,2);WD.append(sweep([(p[0],p[1],b),(p[0]+a[0]*.5,p[1]+a[1]*.5,b+.5+e*.5),(p[0]+a[0],p[1]+a[1],b+.5+e),(p[0]+a[0],p[1]+a[1],b+.52+e)],[.13,.125,.11,.02],8,g,.10));K.block(*p,.12)
    for x,y,e,a in((397.2,92.6,3.4,.7),(409.4,96.2,2.2,2.4),(395.2,85.2,2.8,1.9),(424.8,92.6,2.4,.4),(401.2,107.6,3.6,-.3)):   # 떠밀려 온 통나무
        t=np.linspace(-.5,.5,9);P=np.stack([x+np.cos(a)*t*e+.10*np.sin(t*5+x),y+np.sin(a)*t*e+.10*np.cos(t*6+x),0*t],1);P[:,2]=hh(P[:,0],P[:,1])+.10;WD.append(sweep(P,np.array([.03,.13,.15,.16,.155,.15,.13,.11,.03])*(e/3)**.5,8,g,.22));[K.block(x+np.cos(a)*q*e,y+np.sin(a)*q*e,.1) for q in(-.4,-.2,0,.2,.4)]
    m=catuv(WD);put('wood',m,-.05);print('나무',len(WD),len(m[1]))
    # ================= 등대
    lx,ly,lz=LIGHT;L=[];z=lz-.7;k=0;top=lz+17.6;rad=lambda zz:2.72-.98*np.clip((zz-lz)/17.6,0,1)**.86;da=math.atan2(69-ly,436-lx)    # 문은 길 쪽
    while z<top-.05:
        q=min(.52*g.uniform(.92,1.1),top-z);r=rad(z+q/2);n=int(round(2*np.pi*r/.80));o=(k%2)*.5+g.uniform(-.08,.08)
        for i in range(n):
            a=(i+o)*2*np.pi/n;dd=abs((a-da+np.pi)%(2*np.pi)-np.pi)*r;zc=z+q/2-lz
            if dd<.62 and zc<2.15 or any(abs((a-da-w_+np.pi)%(2*np.pi)-np.pi)*r<.36 and abs(zc-zw)<.5 for w_,zw in((.0,6.2),(2.2,9.0),(-2.0,12.0),(.3,14.6))): continue
            L.append(bbox((lx+(r-.24)*np.cos(a),ly+(r-.24)*np.sin(a),z+q/2),(.48+g.uniform(-.01,.012),2*np.pi*r/n-.010,q-.010),rot(a),.028,.007,g))
        z+=q;k+=1
    m=cat(L);put('stone',m,-.02,.42+.22*np.clip(noise3(m[0],1.7,3),-1,1)-.28*np.clip((lz+1.4-m[0][:,2])/1.4,0,1));print('등대 몸통',len(L),len(m[1]))
    L=[];zs=np.linspace(lz-.7,top,14);c=lathe((lx,ly,0),[(rad(q)-.40,q) for q in zs],28,None);L.append(c)
    ddir=np.array([math.cos(da),math.sin(da)]);tt=np.array([-ddir[1],ddir[0]]);pd=np.array([lx,ly])+ddir*(rad(lz+1)-.1)
    for s in(-1,1):
        zz=lz-.2
        while zz<lz+1.45: q=min(g.uniform(.34,.5),lz+1.47-zz);L.append(bbox((*(pd+tt*s*.70),zz+q/2),(.62,.30,q-.012),rot(da),.03,.01,g));zz+=q
    for i in range(7): an=np.pi*(i+.5)/7;p=pd+tt*math.cos(an)*.70;L.append(bbox((*p,lz+1.45+math.sin(an)*.70),(.62,.33,.30),rot(da)@rot(0,0,an-np.pi/2),.025,.008,g))
    for i in range(3): L.append(bbox((*(pd+ddir*(.55+.36*(2-i))),lz-.12+.16*i-.09),(.40+.36*0,1.7,.36),rot(da+g.normal(0,.01)),.04,.01,g))
    for i in range(20): a=i*np.pi/10;L.append(bbox((lx+(rad(top)+.18)*np.cos(a),ly+(rad(top)+.18)*np.sin(a),top-.22),(.52,.22,.42),rot(a),.05,.01,g))
    for i in range(24): a=i*np.pi/12;L.append(bbox((lx+(rad(top)+.02)*np.cos(a),ly+(rad(top)+.02)*np.sin(a),top+.09),(1.14,.62,.20),rot(a),.03,.008,g))
    for i in range(16):
        a=(i+.5)*np.pi/8;r=rad(top)+.47
        if i in(3,4): continue
        L.append(bbox((lx+r*np.cos(a),ly+r*np.sin(a),top+.55),(.18,.2,.74),rot(a),.03,.01,g));a+=np.pi/16;L.append(bbox((lx+r*np.cos(a-.0),ly+r*np.sin(a-.0),top+.98),(.26,.92,.14),rot(a),.03,.01,g))
    for i in range(8): a=(i+.5)*np.pi/4;L.append(bbox((lx+1.18*np.cos(a),ly+1.18*np.sin(a),top+1.35),(.24,.20,2.35),rot(a),.03,.006,g))
    L.append(lathe((lx,ly,top+.19),[(1.42,0),(1.42,.42),(1.30,.48)],24,None));L.append(lathe((lx,ly,top+2.48),[(1.38,0),(1.52,.10),(1.50,.22),(1.30,.52),(.86,.92),(.34,1.16),(.16,1.24),(.16,1.42),(.24,1.52),(.17,1.68),(.02,1.76)],24,None))
    for x,y,zz,sz,yy in((432.8,67.6,None,(1.9,.5,.14),1.2),): p=h1(x,y);L.append(bbox((x,y,p+.44),sz,rot(yy),.04,.012,g));[L.append(bbox((x+np.cos(yy)*q,y+np.sin(yy)*q,p+.18),(.26,.44,.42),rot(yy),.03,.01,g)) for q in(-.65,.65)];K.block(x,y,.6)
    m=cat(L);put('stone',m,.0,.18);print('등대 윗부분',len(L),len(m[1]))
    V,F,N=lathe((lx,ly,top+.62),[(.62,0),(.74,.35),(.78,.80),(.74,1.25),(.62,1.6)],20,None);K.R.append(('lamp',V,F,N,np.ones((len(V),4))));K.block(lx,ly,3.0)
    K.add(prism((lx,ly,lz-.7),2.75,18.3,14,0,1.75,smooth=True),(.80,.78,.70),far='only');K.add(prism((lx,ly,top),2.4,.5,14),(.7,.67,.6),far='only');K.add(prism((lx,ly,top+.5),1.3,2.0,10,smooth=True),(1.6,1.25,.7),far='only');K.add(prism((lx,ly,top+2.5),1.5,1.4,10,0,.15),(.25,.25,.25),far='only')
    # ================= 식물
    sl=lambda x,y:math.hypot(h1(x+.4,y)-h1(x-.4,y),h1(x,y+.4)-h1(x,y-.4))/.8
    inside=lambda x,y:x0-.8<x<x1+.8 and y0-1<y<y1+.8
    solid=cKDTree(np.array([(a,b) for a,b,r in K.solid]));SR=np.array([r for *_,r in K.solid])
    def free(x,y,m):
        d,i=solid.query((x,y));return d>SR[i]+.05 and WT.query((x,y))[0]>m and RT.query((x,y))[0]>1.35
    nrm_=lambda x,y,k=.6:(-(h1(x+.3,y)-h1(x-.3,y))/.6*k,-(h1(x,y+.3)-h1(x,y-.3))/.6*k,1)
    nt=0
    for _ in range(140000):                           # 바닷바람에 누운 억센 풀: 언덕을 덮고 갯벌에서 드물어진다
        a=(g.uniform(300,452),g.uniform(30,108));zq=h1(*a)
        if zq<1.9 or inside(*a) or sl(*a)>1.15 or not free(*a,1.0): continue
        dn=noise2d(*a,5.2,18)[0]*.6+noise2d(*a,1.4,19)[0]*.4;far_=WT.query(a)[0]
        if g.random()>np.clip(.56+.5*(a[0]>424)+dn*1.2,.03,1)*np.clip((zq-1.8)/1.4,.1,1)*np.clip(1.5-far_/22,.12,1): continue
        seat('tuft',*a,zq-.03,g.uniform(.65,1.45),nrm_(*a));nt+=1
        if nt>=11500: break
    ng=0;c1=np.concatenate([MAIN,FOR])
    for _ in range(120000):
        p=c1[g.integers(len(c1))];q=.8+abs(g.normal(0,3.4));b=g.uniform(0,6.3);a=(p[0]+q*np.cos(b),p[1]+q*np.sin(b));zq=h1(*a)
        if zq<2.0 or inside(*a) or sl(*a)>1.1 or not free(*a,.74) or g.random()>np.clip(.6+noise2d(*a,2.6,8)[0]*.8,.05,1): continue
        seat('grass',*a,zq,g.uniform(.6,1.25),nrm_(*a));ng+=1;g.random()<.022 and seat('flower',a[0]+.1,a[1]+.1,zq-.02,g.uniform(.7,1.2))
        if ng>=11000: break
    nf=0
    for _ in range(40000):                            # 고사리와 넓은 잎: 벽 그늘과 물가
        if g.random()<.5: p=RA[g.integers(len(RA))];a=(p[0]+g.normal(0,2.6),p[1]+g.normal(0,2.6))
        else: i=g.integers(len(K.solid));a=(K.solid[i][0]+g.normal(0,1.1),K.solid[i][1]+g.normal(0,1.1))
        zq=h1(*a)
        if a[0]>392 or a[0]<301 or zq<3 or sl(*a)>1.2 or not free(*a,1.2) or inside(*a) and g.random()<.93: continue
        seat('fern' if g.random()<.5 else 'broad',*a,(YZ if inside(*a) else zq)-.02,g.uniform(.5,1.05),(g.normal(0,.12),g.normal(0,.12),1));nf+=1
        if nf>=620: break
    nv=0
    for (a,b,pr,_,th),sd in zip(walls,(1,-1,1)):      # 벽에 늘어진 덩굴
        a,b=np.array(a,float),np.array(b,float);l=np.linalg.norm(b-a);t=(b-a)/l;nn=np.array([-t[1],t[0]]);P=np.array(pr)
        for u in np.arange(.6,l-.5,.42):
            zt=np.interp(u,P[:,0],P[:,1])
            if zt<16.4 or noise2d(u*1.3,a[0]+a[1],2.2,5)[0]<.05: continue
            for s in(-1,1):
                if g.random()<.55: p=a+t*u+nn*s*(th/2+.03);seat('vine',*p,zt-.12,min(1.3,(zt-14)/2.2)*g.uniform(.6,1),(0,0,1),math.atan2(*(nn*s)[::-1]));nv+=1
    print('풀 포기',nt,'풀',ng,'고사리',nf,'덩굴',nv)
