"""협곡 돌문의 안감: 바깥 홍예 속에서 시작해 굴의 기둥까지 빈틈없이 잇는 홍예 여섯 틀과 그 뒤를 받치는 돌벽 -> site/tn_gate.png
빛은 굽지 않고 문을 빛판으로 보고 셈해 정점에 담는다. 틀의 치수(G0, DG, lc, zc, 홍예돌 11, 켜 .43)는 site/tunnel.js 의 문 재질(kind 5, 6)과 같아야 한다. bpy 가 있는 파이썬으로 돌린다."""
import math,os,numpy as np,bpy
import zpk,tunnel_geo as TG
from real import bbox,cat,nrm
from kit import rot
HERE=os.path.dirname(os.path.abspath(__file__));O=np.array([200.75,71.65]);T=np.array([.8,-.6]);L_=np.array([.6,.8]);YW=math.atan2(-.6,.8);g=np.random.default_rng(23)
G0,DG,NR,CH=-.27,.60,6,.43;lc=lambda i:-.075*max(i-1,0);zc=lambda i:27.5-.12*max(i-1,0);wi=lambda i:1.22+.035*i
w=lambda a,l,z:np.array([*(O+T*a+L_*l),z])
R=[];K=[]
def add(m,k): R.append(m);K.append(np.full(len(m[0]),k))
for i in range(NR):
    a=G0+DG*(i+.5);th=.46 if i else .18
    for sd in(-1,1):
        for j in range(5): add(bbox(w(a+g.normal(0,.004),lc(i)+sd*(wi(i)+th/2),zc(i)-CH*(j+.5)),(DG+.02,th,CH-.008),rot(YW+g.normal(0,.006)),.024,.007,g),5)
    for j in range(11): an=np.pi*(j+.5)/11;r=wi(i)+th/2;add(bbox(w(a+g.normal(0,.004),lc(i)+math.cos(an)*r,zc(i)+math.sin(an)*r),(DG+.02,np.pi*(wi(i)+.03)/11+.022,th),rot(YW)@rot(0,0,an-np.pi/2+g.normal(0,.006)),.022,.006,g),5)
    # 돌 틈 뒤가 비치지 않게 하는 속판
    t=np.linspace(0,np.pi,23);q=np.r_[[[1,-2.2]],np.c_[np.cos(t),np.sin(t)],[[-1,-2.2]]];rr=wi(i)+(.16 if i else .10);V=np.array([w(a+e*(DG/2+.03),lc(i)+x*rr,zc(i)+(y*rr if y>-2 else y)) for e in(-1 if i else -.85,1) for x,y in q]);n=len(q);k=np.arange(n-1);F=np.r_[np.c_[k,k+n,k+n+1],np.c_[k,k+n+1,k+1]];N=nrm(V,F);c=np.array([w(a,lc(i),zc(i))]);F=F if ((c-V)*N).sum(1).mean()>0 else F[:,::-1];add((V,F,nrm(V,F)),6)
def wall(a,d,cx,cz,rin,half,z0,z1):
    """홍예 둘레를 막는 벽. a 앞면과 뒷면의 가운데 깊이, d 두께"""
    z=z0
    while z<z1:
        h=min(g.uniform(.36,.46),z1-z+.05);u0=math.sqrt(max(0,rin**2-max(0,z-cz)**2)) if z>cz else rin
        for sd in(-1,1):
            u=u0
            while u<half: s=min(g.uniform(.42,.78),half-u+.1);add(bbox(w(a+g.normal(0,.012),cx+sd*(u+s/2),z+h/2),(d,s-.008,h-.008),rot(YW+g.normal(0,.012)),.026,.010,g),6);u+=s
        z+=h
wall(.29,.22,0,27.5,1.62,2.35,26.9,29.6)                                      # 바깥 홍예와 옆 기둥 사이에 비던 자리
wall(3.07,.52,lc(5),zc(5),wi(5)+.24,2.9,25.1,29.3)                              # 굴 쪽 끝
def slab(a,l,la,ll,top): add(bbox(w(a,l,top-.25),(la,ll,.5),rot(YW+g.normal(0,.01)),.03,.01,g),6)
slab(-.02,1.02,.56,.62,26.38);slab(.61,1.02,.68,.62,26.30)      # 다리 난간 끝과 문설주 사이로 물이 내려다보이던 틈
for k,(a,h) in enumerate(((1.17,26.27),(1.65,26.23),(2.12,26.21))):      # 통로 바닥돌: 협곡 걷는 바닥의 높이
    x=-1.30
    while x<1.25: q=min(g.uniform(.46,.78),1.32-x);q=1.32-x if 1.32-x-q<.3 else q;slab(a,x+q/2,.47,q-.008,h+g.normal(0,.004));x+=q
for k,(l,q) in enumerate(((-.98,.72),(-.27,.68),(.42,.68),(1.06,.58))): slab(2.50,l,.44,q,26.05)      # 굴 바닥으로 내려서는 디딤돌
V=np.concatenate([m[0] for m in R]);N=np.concatenate([m[2] for m in R]);kd=np.concatenate(K);o=np.cumsum([0]+[len(m[0]) for m in R]);F=np.concatenate([m[1]+k for m,k in zip(R,o)])
# 빛: 문 밖의 하늘빛 판과 굴 속으로 되튄 빛
pl=np.array([w(-1.5,x,z) for x in np.linspace(-1.7,1.7,9) for z in np.linspace(26.5,29.6,8)]);dA=3.4*3.1/len(pl);d=pl[None]-V[:,None];D2=(d**2).sum(-1);d/=np.sqrt(D2)[...,None];f=np.maximum(d@np.array([-T[0],-T[1],0.])*-1*-1,0)/(math.pi*np.maximum(D2,.25))*dA
dep=(V[:,:2]-O)@T;shade=np.where((V[:,2]>27)&(dep<.45)&(np.hypot((V[:,:2]-O)@L_,V[:,2]-27.5)>1.62),.35,1.)   # 앞벽은 옆 기둥과 처마돌 그늘 속
vec=(d*f[...,None]).sum(1);e=(np.maximum((d*N[:,None]).sum(-1),0)*f).sum(1);amb=.16*np.exp(-np.maximum(dep,0)*.30)*(.75+.25*N[:,2])
E=(e+amb)*shade;E3=E[:,None]*np.array([.72,.86,1.05])*.9;D=vec/np.maximum(E,1e-4)[:,None]*.8;D*=np.minimum(1,1.2/np.maximum(np.linalg.norm(D,axis=1,keepdims=True),1e-6))
s,l,_=TG.fr(V);m=zpk.mesh(V,F,N,uv=np.stack([np.clip(s,0,60)/64,l/8+.5],1),col=np.c_[zpk.to3(D)/3+.5,np.ones(len(V))],lit=kd/8,irr=np.cbrt(np.clip(E3/2.5,0,1)))
P=os.environ.get('OUT',HERE+'/site/')+'tn_gate.png';zpk.save(P,[('gate','tn',m)]);print('돌',len(R),'삼각형',len(F),'KB',os.path.getsize(P)//1000,'빛',E3.mean(0).round(3),[E[(dep>a)&(dep<a+.6)].mean().round(3) for a in np.arange(-.3,3.2,.6)])
