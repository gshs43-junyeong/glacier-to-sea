"""분수실과 그 앞뒤 굴의 자리, 굴 단면, 걷는 격자. hall2.py(형상과 굽기)와 build_cistern.py(꾸러미)가 함께 쓴다.
각도는 분수실 가운데에서 잰 도(0=서쪽 바다, 90=남쪽). 물은 큰 방 18.00 -> 물길 17.95 -> 돌 물길 17.90 -> 건너는 도랑 17.56 -> 못 17.46 -> 나가는 물길 17.27 -> 유적 하천 16.4 로 늘 내려간다."""
import numpy as np,math
from scipy.spatial import cKDTree
from layout import *
CX,CY,Z0=HALL2;R=6.2;RO=6.75;POOL=2.6
D=math.radians;pol=lambda r,a,z=0.:(CX+r*math.cos(D(a)),CY+r*math.sin(D(a)),z)
AE,AW=135.,-12.26                    # 두 문의 방향
OFF=1.78                             # 굴에서 길 가운데와 물길 가운데 사이(북쪽)
AI=AE+math.degrees(OFF/6.45);AO=AW-math.degrees(OFF/6.45)   # 물이 드는 곳, 나가는 곳
AG=169.;AR=271.;AN=158.              # 물막이, 돌 물길의 끝, 늘 새는 턱
MARK=[183.5+13.4*k for k in range(7)]   # 물결 표식 일곱
W_IN,W_RACE,W_T2,W_POOL0,W_POOL1,W_OUT=17.95,17.90,17.56,17.32,17.46,17.27
PE=[(263,67.8,18.45),(265,67.6,18.45),(271.2,63.9,18.35),pol(6.72,AE,18.2)]
PW=[(290,50,17.8),(299,48,17.4),(303.5,46.8,17.2)]
XC0,XC1=266.4,295.6                  # 굴 속 물길이 시작하고 덮개돌 밑으로 사라지는 x
sm=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(v,float)-a)/(b-a),0,1))
def frame(p,step):
    c=np.array(curve(p,step));t=np.gradient(c[:,:2],axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True);s=np.r_[0,np.cumsum(np.hypot(*np.diff(c[:,:2],axis=0).T))];return c,t,np.stack([-t[:,1],t[:,0]],1),s
CE=frame(PE,.05);CW=frame(PW,.05)
def chan(which,n=0):
    """굴 속 물길의 가운데 선 (x,y), 왼쪽 법선, 바닥 높이"""
    c,t,nn,s=CE if which=='E' else CW;return c[:,:2]-nn*OFF,nn,c[:,2],s,t
def fbm(p,seed):
    g=np.random.default_rng(seed);o=0
    for f,a in((.9,.5),(1.9,.3),(3.9,.16),(7.3,.08)):
        for _ in range(3): k=g.normal(size=3);k/=np.linalg.norm(k);o=o+a*np.sin((p@k)*f*2.1+g.uniform(0,6.28)+1.3*np.sin((p[:,::-1]@k)*f*1.3+g.uniform(0,6.28)))/2.
    return o
SM=13.                              # 큰 방에서 들어오는 굴의 돌 테두리: 길을 따라 온 거리(m). 여기서부터 둘레가 모두 바위 속이다
MP=dict(v0=-.105,a=2.055,sp=1.20,b=1.75)   # 그 안쪽 모양: 가운데, 반폭, 홍예가 시작하는 높이, 홍예 높이
def mouth():
    """돌 테두리의 가운데(길 바닥), 왼쪽 법선, 분수실로 가는 방향, 굴 고리의 번호"""
    c,t,nn,s=frame(PE,.28);k=int(np.argmin(np.abs(s-SM)));return c[k],nn[k],t[k],k
def tube2(which,seed,step=.28,n=44):
    """바닥이 평평하고 북쪽 벽 밑에 물길이 파인 굴"""
    c,t,nn,s=frame(PE if which=='E' else PW,step);Rn=np.random.default_rng(seed);ph=Rn.uniform(0,6.3,12);V=[];L=[]
    end=1-sm(XC1-.2,XC1+.5,c[:,0]) if which=='W' else sm(XC0-1.2,XC0-.4,c[:,0])
    a=np.radians(np.linspace(-46,226,n))
    for k,q in enumerate(c):
        S=s[k];rr=2.0*(1+.10*np.sin(a*2+S*.5+ph[0])+.08*np.sin(a*3-S*.8+ph[1])+.05*np.sin(a*7+S*1.7+ph[2])+.04*np.sin(a*11-S*2.3+ph[3]))
        if which=='W': rr=np.where(q[0]>293,np.maximum(rr,1.93),rr)
        wide=end[k] if which=='W' else 1.
        # 북쪽(음수) 발치를 물길만큼 넓힌다
        lz=np.maximum(np.sin(a)*rr+1.35,0.);lx=np.cos(a)*rr*1.12;lx=np.where(lx<0,lx*(1+.36*wide*np.exp(-lz*.55)),lx)
        P=np.stack([q[0]+nn[k,0]*lx,q[1]+nn[k,1]*lx,q[2]+lz],1);f=fbm(P,seed+7);amp=.16*sm(.0,.5,lz)*(1. if which=='E' else 1-sm(292.5,294,q[0]))
        P[:,:2]-=nn[k]*(np.sign(lx)*np.minimum(np.abs(lx)*.6,1.))[:,None]*(f*amp)[:,None];P[:,2]-=np.clip(lz-1.2,0,1.6)*f*amp*.8
        R_=min(lx[-1],-2.12) if end[k]>.5 else lx[-1];P[-1,:2]=q[:2]+nn[k]*R_
        d=.95*end[k];fv=np.array([R_+.02,-2.10,-1.46,-1.42,-1.0,-.5,0,.5,1.,lx[0]-.12]);fz=np.array([0,-d,-d,0,0,0,0,0,0,0])+np.array([0,0,0,.0,.02,.0,.03,.0,.02,0])*np.sin(S*3+np.arange(10)*1.7)-.012
        if end[k]<=.5: fv[:4]=np.linspace(lx[-1]+.1,-1.42,4)
        V.append(np.concatenate([P,np.stack([q[0]+nn[k,0]*fv,q[1]+nn[k,1]*fv,q[2]+fz],1)]))
    V=np.concatenate(V);m=len(c);r=n+10;a_=np.arange(m-1)[:,None]*r+np.arange(r);b=np.arange(m-1)[:,None]*r+(np.arange(r)+1)%r
    f=np.concatenate([np.stack([a_,b,b+r],-1).reshape(-1,3),np.stack([a_,b+r,a_+r],-1).reshape(-1,3)])
    cen=(c+[0,0,1.2]).repeat(r,0);fn=np.cross(V[f[:,1]]-V[f[:,0]],V[f[:,2]]-V[f[:,0]]);inw=((cen[f[:,0]]-V[f[:,0]])*fn).sum(1);return V,(f if np.median(inw)>0 else f[:,::-1]),np.tile(np.arange(r)>=n-1,m)
def walk(st=.25):
    """분수실의 걷는 바닥: 못과 돌 물길 사이의 둥근 길, 문턱과 계단"""
    x0,y0=274.,42.;A,B=np.meshgrid(np.arange(x0,294,st),np.arange(y0,61,st),indexing='ij');X,Y=A-CX,B-CY;r=np.hypot(X,Y);a=np.degrees(np.arctan2(Y,X));z=np.full(A.shape,np.nan)
    da=lambda c:(a-c+180)%360-180;north=(da((AI+AR+4)/2)**2<((AR+4-AI+5)/2)**2)
    ring=(r>3.12)&(r<np.where(north,5.2,5.88));z[ring]=Z0
    z[ring&(np.abs(da(47))<13)&(r>5.0)]=np.nan          # 무너진 돌더미
    lat=r*np.sin(np.radians(da(AE)));e=(np.abs(lat)<.85)&(np.abs(da(AE))<40)&(r>5.0)&(r<7.2);z[e]=np.where(r[e]>5.95,18.2,np.where(r[e]>5.45,18.0,Z0))
    lat=r*np.sin(np.radians(da(AW)));w=(np.abs(lat)<.85)&(np.abs(da(AW))<40)&(r>5.0)&(r<7.2);z[w]=Z0
    return dict(x0=x0,y0=y0,st=st,z=z)

RACE=math.radians(AR-3-AG)*5.88        # 돌 물길의 길이(m)
def water():
    """물 띠. uv = (가로 0~1, 흐른 거리/32), col = (종류/8, 거칢, 못이 오를 때 따라 오르는 몫, 1). 종류 0 드는 물 1 늘 새는 물 2 돌 물길 3 물길 끝 4 나가는 물"""
    V=[];F=[];T=[];K=[]
    def strip(L,ty,na,s0=0.):   # L = [(가운데 x,y, 옆방향 x,y, 반폭, z, 거칢, 오름)]
        L=np.array(L,float);n=len(L);b=sum(len(v) for v in V);s=s0+np.r_[0,np.cumsum(np.linalg.norm(np.diff(L[:,[0,1,5]],axis=0),axis=1))];u=np.linspace(-1,1,na)
        P=np.stack([L[:,None,0]+L[:,None,2]*L[:,None,4]*u,L[:,None,1]+L[:,None,3]*L[:,None,4]*u,L[:,None,5]+0*u],-1).reshape(-1,3);V.append(P);T.append(np.stack([np.tile((u+1)/2,n),s.repeat(na)/32],1));K.append(np.stack([np.full(n*na,ty/8),L[:,6].repeat(na),L[:,7].repeat(na),np.ones(n*na)],1))
        i=(np.arange(n-1)[:,None]*na+np.arange(na-1)).ravel()+b;F.append(np.concatenate([np.stack([i,i+na,i+na+1],1),np.stack([i,i+na+1,i+1],1)]));return s[-1]
    c,nn,zf,s,t=chan('E');k0=np.searchsorted(c[:,0],269.6);ks=np.linspace(k0,len(c)-1,40).astype(int);e=s[ks[-1]]
    L=[(*c[k],*nn[k],.35,W_IN+.05*(1-i/39)*.6,0,0) for i,k in enumerate(ks)];q=pol(5.98,AI);L.append((q[0],q[1],*nn[-1],.35,W_IN,.1,0));strip(L,0,4)
    arc=lambda a0,a1,n,z0,z1,r=5.875,h=.33:[(*pol(r,a)[:2],math.cos(D(a)),math.sin(D(a)),h,z0+(z1-z0)*i/(n-1),0,0) for i,a in enumerate(np.linspace(a0,a1,n))]
    strip(arc(AI-6,AG-.6,10,W_IN,W_IN),0,4,20.)
    rad=lambda a,rs:[(*pol(r,a)[:2],-math.sin(D(a)),math.cos(D(a)),h,z,k,up) for r,z,h,k,up in rs]
    fall=lambda r,z0,z1,h,n=6:[(r-.20*(j/n)**.6-.02,z0+(z1-z0)*(j/n)**1.7,h*(1-.12*j/n),1.,0) for j in range(1,n+1)]
    strip(rad(AN,[(5.62,W_IN-.005,.13,.2,0),(5.44,W_IN-.03,.12,.6,0)]+fall(5.42,W_IN-.03,W_T2,.12)+[(5.0,W_T2,.27,.5,0),(4.6,W_T2-.005,.27,.2,0),(4.0,W_T2-.01,.27,.1,0),(3.4,W_T2-.02,.27,.1,0),(2.98,W_T2-.03,.25,.4,0),(2.62,W_T2-.045,.24,.8,0)]+fall(2.60,W_T2-.05,W_POOL0-.02,.22)),1,4)
    e=strip(arc(AG+.8,AR-3.2,110,W_RACE,W_RACE-.06),2,7)
    L=[(*pol(5.86,AR-2.9)[:2],math.cos(D(AR-3)),math.sin(D(AR-3)),.31,W_RACE-.065,.6,0),(*pol(5.80,AR-1.6)[:2],math.cos(D(AR+20)),math.sin(D(AR+20)),.31,W_RACE-.12,.9,0),(*pol(5.62,AR-.5)[:2],math.cos(D(AR+55)),math.sin(D(AR+55)),.29,W_T2+.05,1,0)]
    strip(L+rad(AR,[(5.35,W_T2+.01,.27,.9,0),(5.0,W_T2,.27,.6,0),(4.5,W_T2-.005,.27,.4,0),(4.0,W_T2-.01,.27,.3,0),(3.4,W_T2-.02,.27,.3,0),(2.98,W_T2-.03,.25,.5,0),(2.62,W_T2-.045,.24,.9,0)]+fall(2.60,W_T2-.05,W_POOL0-.02,.23)),3,5,e)
    e=strip(rad(AO,[(2.5,W_POOL0-.004,.26,.2,1.),(2.75,W_POOL0-.008,.26,.5,.9),(3.0,W_POOL0-.03,.27,.6,.5),(3.4,W_OUT+.012,.27,.4,.25),(4.0,W_OUT+.008,.27,.2,.2),(5.0,W_OUT+.004,.27,.1,.2),(6.0,W_OUT,.27,.1,.2),(6.75,W_OUT-.002,.30,.1,.2)]),4,4)
    c,nn,zf,s,t=chan('W');k1=np.searchsorted(c[:,0],XC1+.7);ks=np.linspace(0,k1,24).astype(int);strip([(*c[k],*nn[k],.35,W_OUT-.004-.030*s[k],.12,.2) for k in ks],4,4,e)
    return np.concatenate(V),np.concatenate(F),np.concatenate(T),np.concatenate(K)
