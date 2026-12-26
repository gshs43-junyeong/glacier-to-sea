"""실사 단계의 부품. 모두 (정점, 삼각형, 법선) 을 돌려준다. 다른 구역에서도 쓴다."""
import numpy as np
from kit import rot,ICO
from scipy.ndimage import map_coordinates
def cat(L):
    o=0;V=[];F=[];N=[];C=[]
    for q in L:
        V.append(q[0]);F.append(q[1]+o);N.append(q[2]);o+=len(q[0])
        if len(q)>3: C.append(q[3])
    return (np.concatenate(V),np.concatenate(F),np.concatenate(N))+((np.concatenate(C),) if C else ())
_rg=np.random.default_rng(77);_T=_rg.normal(size=(64,64,64))
def noise3(p,s,o=3):
    """이어지는 3차원 잡음. s: 무늬 크기(m)"""
    p=np.asarray(p,float)/s;r=np.zeros(len(p));a=1.
    for _ in range(o): r+=a*map_coordinates(_T,(p%64).T,order=1,mode='grid-wrap');p=p*2.03+7.1;a*=.5
    return r*1.35
def nrm(V,F):
    n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N=np.zeros_like(V)
    for q in range(3): np.add.at(N,F[:,q],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
# 모서리를 깎은 상자의 틀: 꼭짓점마다 세 면의 점
def _bb():
    S=np.array([[x,y,z] for x in(-1,1) for y in(-1,1) for z in(-1,1)]);ax=np.repeat(np.arange(3)[None],8,0).ravel();vid=lambda c,a:c*3+a;F=[]
    out=lambda q,d:q if np.dot(np.cross(P[q[1]]-P[q[0]],P[q[2]]-P[q[0]]),d)>0 else q[::-1];P=np.array([[S[c][k]*(1 if k==a else .8) for k in range(3)] for c in range(8) for a in range(3)])
    ix=lambda s:int((s[0]>0)*4+(s[1]>0)*2+(s[2]>0))
    for a in range(3):
        b,c=(a+1)%3,(a+2)%3
        for s in(-1,1):
            q=[]
            for u,v in((-1,-1),(1,-1),(1,1),(-1,1)): t=[0,0,0];t[a]=s;t[b]=u;t[c]=v;q.append(vid(ix(t),a))
            d=np.zeros(3);d[a]=s;F+=[out(q[:3],d),out([q[0],q[2],q[3]],d)]
        for u in(-1,1):
            for v in(-1,1):   # a 방향 모서리
                t0=[0,0,0];t0[a]=-1;t0[b]=u;t0[c]=v;t1=list(t0);t1[a]=1;q=[vid(ix(t0),b),vid(ix(t1),b),vid(ix(t1),c),vid(ix(t0),c)];d=np.zeros(3);d[b]=u;d[c]=v;F+=[out(q[:3],d),out([q[0],q[2],q[3]],d)]
    for c in range(8): F.append(out([vid(c,0),vid(c,1),vid(c,2)],S[c]))
    N=np.array([[S[c][a] if k==a else 0 for k in range(3)] for c in range(8) for a in range(3)],float);return np.repeat(S,3,0).astype(float),N,np.array(F)
BS,BN,BF=_bb()
def bbox(c,size,R=None,bev=.03,jit=.012,g=None,drop=()):
    """모서리가 닳은 돌 하나"""
    g=g or np.random.default_rng(int(abs(c[0]*917+c[1]*331+c[2]*77))%(1<<31));h=np.asarray(size,float)/2;b=np.minimum(bev*g.uniform(.6,1.9),h*.45);J=np.repeat(g.normal(0,jit,(8,3)),3,0);V=BS*h-BS*b*(np.abs(BN)<.5)+J;R=np.eye(3) if R is None else R;return V@R.T+c,BF,BN@R.T
def chunk(c,r,seed,k=3,squash=.75,rough=.05,cuts=12):
    """깎인 바위: 평면으로 자르고 잔 요철을 준다. 모서리는 부드럽게 닳는다"""
    g=np.random.default_rng(seed);V,F=ICO[k];V=V*[1,g.uniform(.62,1),squash]
    for _ in range(cuts): n=g.normal(size=3);n/=np.linalg.norm(n);d=g.uniform(.42,.8);e=np.maximum(V@n-d,0);V=V-np.outer(e*(.93),n)
    V=V+nrm(V,F)*(noise3(V+seed*3.7,.45,3)*rough)[:,None];V=V@rot(g.uniform(0,6.3),g.uniform(-.35,.35),g.uniform(-.35,.35)).T*r;return V+c,F,nrm(V,F)
def column(P,zb,zt,g,low=None,top=True,bottom=False,gap=.018,bev=.055,joint=.85,tilt=.10,rag=.09):
    """주상절리 기둥 하나. P: 단면(반시계), low: 변마다 드러나기 시작하는 높이(이웃 기둥 뒤에 숨은 면은 만들지 않는다)"""
    n=len(P);cen=P.mean(0);e=np.roll(P,-1,0)-P;l=np.maximum(np.linalg.norm(e,axis=1),1e-6);t=e/l[:,None];sn=np.stack([t[:,1],-t[:,0]],1);low=np.full(n,zb) if low is None else np.maximum(low,zb)
    if low.min()>=zt-.03: low=np.full(n,zt-.12)
    P=P-(P-cen)*(gap/np.maximum(np.linalg.norm(P-cen,axis=1),.1))[:,None];q=np.minimum(bev,l*.28);A=P-np.roll(t,1,0)*np.roll(q,1)[:,None];B=P+t*q[:,None];ring=np.stack([A,B],1).reshape(-1,2);rn=np.stack([np.roll(sn,1,0),sn],1).reshape(-1,2)
    z=low.min();Z=[z]
    m=joint*g.uniform(.7,1.4)
    while z<zt-.35: z+=m*g.uniform(.35,1.7);Z.append(min(z,zt))
    if len(Z)==1: Z.append(zt)
    elif Z[-1]<zt: Z[-1]=zt
    V=[];N=[];C=[];D=len(Z)-1;G=.018
    for d in range(D):
        z0,z1=Z[d],Z[d+1];s=g.uniform(.975,1.0);a=g.normal(0,.018);R=np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]]);r=((ring-cen)@R.T)*s+cen+g.normal(0,.009,2);h=z1-z0;b=min(.035,h*.25);chip=(g.random(2*n)<rag)*g.uniform(.03,.13,2*n);chip=np.maximum(chip,np.roll(chip,1)*.6);tl=g.normal(0,.03,2)
        for zz,ins,nz,c,k in((z0,.022,-.8,.35,0),(z0+b,0,0,1,0),(z1-b*(1+g.uniform(0,1.5)),0,0,1,.35),(z1,.022,.8,.35,1)):
            i=ins+chip*k;v=r-rn*i[:,None];dz=(v-cen)@tl*(1 if 0<d or zz>z0+.01 else 0)*(1 if d<D-1 or zz<z1-.001 else 0);V.append(np.concatenate([v,(zz+dz)[:,None] if np.ndim(dz) else np.full((2*n,1),zz)],1));f=1/np.hypot(1,nz);N.append(np.concatenate([rn*f,np.full((2*n,1),nz*f)],1));C.append(np.full(2*n,c))
    m2=2*n;K=len(V);V=np.concatenate(V);N=np.concatenate(N);C=np.concatenate(C);i=np.arange(m2);j=(i+1)%m2;lv=np.where(i%2==1,low[i//2],np.minimum(low[i//2],low[(i//2-1)%n]))   # 홀수: 면, 짝수: 모서리
    F=[]
    for k in range(K-1):
        zz=V[(k+1)*m2:(k+2)*m2,2].max();u=zz>lv
        if u.any(): a,b=k*m2+i[u],k*m2+j[u];F+=[np.stack([a,b,b+m2],1),np.stack([a,b+m2,a+m2],1)]
    P2=[(V,np.concatenate(F) if F else np.zeros((0,3),int),N,C)]
    if top:
        r=V[-m2:].copy();tl=g.normal(0,tilt,2);r2=r.copy();r2[:,:2]=cen+(r[:,:2]-cen)*.93;r2[:,2]+=.012+(r2[:,:2]-cen)@tl*.0;c=np.array([[*cen,r[:,2].mean()+.03]]);W=np.concatenate([r,r2,c]);W[:,2]+=(W[:,:2]-cen)@tl;V[-m2:,2]+=(V[-m2:,:2]-cen)@tl;P2[0]=(V,)+P2[0][1:];up=np.array([-tl[0],-tl[1],1.]);up/=np.linalg.norm(up);NN=np.tile(up,(len(W),1));NN[:m2]=NN[:m2]+np.concatenate([rn,np.zeros((m2,1))],1)*.7;NN/=np.linalg.norm(NN,axis=1,keepdims=True)
        P2.append((W,np.concatenate([np.stack([i,j,j+m2],1),np.stack([i,j+m2,i+m2],1),np.stack([i+m2,j+m2,np.full(m2,2*m2)],1)]),NN,np.r_[np.full(m2,.7),np.ones(m2+1)]))
    if bottom:
        r=V[:m2].copy();W=np.concatenate([r,[[*cen,r[:,2].mean()+.05]]]);P2.append((W,np.stack([j,i,np.full(m2,m2)],1),np.tile([0,0,-1.],(m2+1,1)),np.full(m2+1,.6)))
    return cat(P2)
def poly(g,r,n=None):
    n=n or g.integers(5,8);a=np.sort((np.arange(n)+g.uniform(-.28,.28,n))*2*np.pi/n)+g.uniform(0,6);return np.stack([np.cos(a),np.sin(a)],1)*r*g.uniform(.86,1.12,(n,1))
def cells(pts):
    """보로노이 칸: 점마다 (단면 반시계, 변마다 이웃 번호)"""
    from scipy.spatial import Voronoi
    v=Voronoi(pts);nb={}
    for (a,b),rv in zip(v.ridge_points,v.ridge_vertices):
        if -1 in rv: continue
        nb.setdefault(a,[]).append((rv[0],rv[1],b));nb.setdefault(b,[]).append((rv[0],rv[1],a))
    out={}
    for i,E in nb.items():
        reg=v.regions[v.point_region[i]]
        if -1 in reg or len(reg)<3: continue
        c=pts[i];E=[(p,q,j) if (lambda a,b:a[0]*b[1]-a[1]*b[0])(v.vertices[p]-c,v.vertices[q]-c)>0 else (q,p,j) for p,q,j in E];E.sort(key=lambda e:np.arctan2(*(v.vertices[e[0]]-c)[::-1]))
        out[i]=(np.array([v.vertices[e[0]] for e in E]),[e[2] for e in E])
    return out
def ashlar(a,b,z0,z1,th,g,course=.48,w=.85,out=None,bev=.03,jit=.012,skip=lambda x,y,z:False):
    """a-b 를 잇는 벽면에 돌을 층마다 어긋나게 쌓는다. out: 바깥쪽 단위 벡터"""
    a,b=np.array(a,float),np.array(b,float);l=np.linalg.norm(b-a);t=(b-a)/l;o=np.array([t[1],-t[0]]) if out is None else np.array(out);yaw=np.arctan2(t[1],t[0]);n=max(1,round((z1-z0)/course));L=[];hh=(z1-z0)/n
    for k in range(n):
        x=0;first=True
        while x<l-.02:
            q=w*g.uniform(.65,1.35)*(.5 if first and k%2 else 1);first=False
            if l-x-q<w*.35: q=l-x
            c=a+t*(x+q/2)-o*(th/2-g.uniform(-.018,.022));z=z0+hh*(k+.5)
            if not skip(c[0],c[1],z): L.append(bbox((c[0],c[1],z),(q-.012,th,hh-.012),rot(yaw+g.normal(0,.006)),bev,jit,g))
            x+=q
    return L
