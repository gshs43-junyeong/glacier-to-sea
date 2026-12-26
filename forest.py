"""6단계 숲길: 이끼 통나무, 속이 빈 쓰러진 나무, 그루터기, 드러난 뿌리, 바위, 천창 우물돌, 이정표, 잔가지, 버섯, 식물 자리. 수도교 돌은 gorge.py 의 부품을 blocks.py 가 놓는다.
결과는 Zone 의 R(실제 모델), I(식물 자리). 주의: layout 의 forest(길 점 목록)와 이름이 같으므로 이 모듈은 import forest as forest_ 로 부른다."""
import numpy as np,math,json
from scipy.spatial import cKDTree
from layout import *
from terrain import h,poly_sd,GORGE
from kit import *
from real import *
cv=lambda p,s=.3:np.array(curve(p,s))
hh=lambda x,y:h(np.atleast_1d(x),np.atleast_1d(y))
h1=lambda x,y:float(hh(x,y)[0])
FW=cv([q for q in forest if q[0]>=196],.2);WT=cKDTree(FW[:,:2]);AQ_=cv(aqueduct,.25);AT=cKDTree(AQ_[:,:2])
D_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(FW[:,:2],axis=0),axis=1))];along=lambda u:np.array([np.interp(u,D_,FW[:,k]) for k in range(3)])
HOL=np.array([(219,96.1),(226,90.4)])                     # 속이 빈 쓰러진 나무의 양 끝
_c=np.linalg.norm(FW[:,None,:2]-AQ_[None,::4,:2],axis=2);_i,_j=np.unravel_index(np.where((FW[:,0]>232)[:,None],_c,99).argmin(),_c.shape);LEAK=np.array([*FW[_i,:2],AQ_[_j*4,2]-.75])+[.9,0,0]     # 수도교가 새는 곳: 숲길을 넘는 자리
def noise2d(x,y,s,seed=0): x,y=np.atleast_1d(x),np.atleast_1d(y);return noise3(np.stack([x,y,np.full(len(x),seed*13.7)],1),s,2)
def wetf(p):
    """수도교에서 물이 새는 곳과 그 아래 물 고인 자리"""
    d=np.hypot(p[:,0]-LEAK[0],p[:,1]-LEAK[1]);w=np.clip(1.25-d/1.9,0,1);a=np.clip(1-np.abs(d-0)/1.3,0,1)*(p[:,2]>LEAK[2]-6);return np.clip(np.maximum(w,a*.8)+noise3(p,1.7)*.2*(w>.02),0,1)
# ---------- 나무 부품: 껍질 골이 있는 통, 부러진 끝
def trunk(p,r,seed,sides=26,ridge=.05,jag=.35,inner=None,hole=None,flare=0.):
    """p: 가운데 선, r: 반지름. inner: 속을 비울 때의 두께. hole(k,j): 떼어낼 면. 돌려주는 값 (V,F,N,UV m)"""
    p=np.asarray(p,float);n=len(p);r=np.broadcast_to(np.asarray(r,float),n).copy();t=np.gradient(p,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True);up=np.array([0,0,1.]) if abs(t[0,2])<.8 else np.array([1.,0,0]);A=np.cross(t,up);A/=np.linalg.norm(A,axis=1,keepdims=True);B=np.cross(A,t)
    l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];a=np.linspace(0,2*np.pi,sides+1);ca,sa=np.cos(a),np.sin(a);g=np.random.default_rng(seed);o=g.uniform(0,40,3)
    def ring(k,rr,am,ext):
        q=np.stack([ca*2.2+o[0],sa*2.2+o[1],np.full(sides+1,l[k]*.22+o[2])],1);w=np.stack([ca*7+o[1],sa*7+o[0],np.full(sides+1,l[k]*.30)],1);d=1+am*1.2*noise3(q,1.,2)+am*noise3(w,1.,2);v=p[k]+(A[k]*ca[:,None]+B[k]*sa[:,None])*(rr*d)[:,None];return v+t[k]*ext[:,None]
    def surf(rad,am,s):
        R=[]
        for k in range(n):
            e=np.zeros(sides+1)
            if jag and (k==0 or k==n-1): e=(np.abs(noise3(np.stack([ca*1.7+o[2],sa*1.7+o[0],np.full(sides+1,k*9.)],1),1.,2))*jag+np.abs(noise3(np.stack([ca*4+o[1],sa*4+o[0],np.full(sides+1,k*3.)],1),1.,1))*jag*.22)*(1 if k else -1);e[-1]=e[0]
            R.append(ring(k,rad[k]*(1+flare*math.exp(-l[k]/.5)*(1+.6*np.cos(a*5+o[0]))),am,e))
        return np.stack(R)
    G=surf(r,ridge,0);i,j=np.meshgrid(np.arange(n-1),np.arange(sides),indexing='ij');m=np.ones(i.shape,bool) if hole is None else ~hole(l[i],a[j]);w=sides+1
    q=lambda i,j,off:np.concatenate([np.stack([i*w+j,(i+1)*w+j+1,i*w+j+1],1),np.stack([i*w+j,(i+1)*w+j,(i+1)*w+j+1],1)])+off
    per=2*np.pi*r.max();rep=max(1.,per);UV=np.stack([np.repeat(l,w),np.tile(a/(2*np.pi)*rep,n)],1);V=[G.reshape(-1,3)];F=[q(i[m],j[m],0)];U=[UV]
    if inner is not None:
        I_=surf(np.maximum(r-inner,.05),ridge*1.6,1);V.append(I_.reshape(-1,3));U.append(UV*[1.6,1.6]);F.append(q(i[m],j[m],n*w)[:,::-1]);E=[]
        for k in(0,n-2):   # 끝 테두리: 바깥과 안을 잇는다
            for jj in range(sides):
                if m[k,jj]: kk=0 if k==0 else n-1;x=[kk*w+jj,kk*w+jj+1,kk*w+jj+1+n*w,kk*w+jj+n*w];E+=[[x[0],x[1],x[2]],[x[0],x[2],x[3]]] if k==0 else [[x[0],x[2],x[1]],[x[0],x[3],x[2]]]
        for k in range(n-1):   # 구멍 테두리
            for jj in range(sides):
                if not m[k,jj]: continue
                for dk,dj,u,v in((-1,0,(0,0),(0,1)),(1,0,(1,1),(1,0)),(0,-1,(1,0),(0,0)),(0,1,(0,1),(1,1))):
                    kk,j2=k+dk,(jj+dj)%sides
                    if 0<=kk<n-1 and not m[kk,j2]: x0=(k+u[0])*w+jj+u[1];x1=(k+v[0])*w+jj+v[1];E+=[[x0,x1,x1+n*w],[x0,x1+n*w,x0+n*w]]
        F.append(np.array(E))
        V,U,F=np.concatenate(V),np.concatenate(U),np.concatenate(F);N=np.concatenate([nrm(V,F[:len(F)])]);return V,F,N,U
    c=n*w
    for k,s in((0,-1),(n-1,1)):   # 부러진 끝: 안쪽이 패이고 결이 솟는다
        b=G[k]-p[k];b1=p[k]+b*.62-t[k]*s*(.10+.12*g.random(w))[:,None]*r[k]*2;b1[-1]=b1[0];ce=p[k]-t[k]*s*r[k]*.25;V+=[G[k],b1,ce[None]];u_=np.stack([l[k]+np.zeros(w),a/(2*np.pi)*rep],1);U+=[u_,u_+[.3,.0],u_[:1]+[.7,0]];jj=np.arange(sides);f=np.concatenate([np.stack([c+jj,c+jj+1,c+w+jj+1],1),np.stack([c+jj,c+w+jj+1,c+w+jj],1),np.stack([c+w+jj,c+w+jj+1,np.full(sides,c+2*w)],1)]);F.append(f if s>0 else f[:,::-1]);c+=2*w+1
    V,U,F=np.concatenate(V),np.concatenate(U),np.concatenate(F);return V,F,nrm(V,F),U
def catu(L):
    o=0;q=[[],[],[],[]]
    for v,f,n,u in L: q[0].append(v);q[1].append(f+o);q[2].append(n);q[3].append(u);o+=len(v)
    return [np.concatenate(x) for x in q]
def build(K,T):
    g=np.random.default_rng(31);T=np.array(T);TT=cKDTree(T)
    def put(mat,m,moss=0.,tint=None,uv=None):
        V,F,N=m[:3];w=wetf(V);t=noise3(V,3.1,2)*.18+.5 if tint is None else np.full(len(V),tint) if np.ndim(tint)==0 else tint;r=(mat,V,F,N,np.stack([w,np.clip(moss+.4*w+noise3(V,1.3)*.24,0,1),np.clip(t,0,1),m[3] if len(m)==4 and uv is None else np.ones(len(V))],1));K.R.append(r if uv is None else (*r,uv/32))
    free=lambda x,y,m:WT.query((x,y))[0]>m and AT.query((x,y))[0]>1.9 and math.dist((x,y),SKY)>4.7
    hollow=lambda x,y:(lambda s,d:-1.2<s<10.3 and abs(d)<2.2)(*((np.array([x,y])-HOL[0])@M_));t_=(HOL[1]-HOL[0]);t_=t_/np.linalg.norm(t_);M_=np.array([[t_[0],-t_[1]],[t_[1],t_[0]]]);SEAT=[]   # SEAT: 버섯과 고사리가 앉을 자리
    # ---------- 속이 빈 쓰러진 나무: 길이 그 안을 지난다
    a,b=HOL[0]-t_*.7,HOL[1]+t_*.9;k_=np.linspace(0,1,44);xy=a+(b-a)*k_[:,None];z0,z1=h1(*HOL[0]),h1(*HOL[1]);zz=z0+(z1-z0)*k_+.98;zz=np.maximum(zz,hh(xy[:,0],xy[:,1])+.80);L_=np.linalg.norm(b-a)
    def gap(l,an):   # 위쪽으로 벌어진 틈 둘
        u=(l-3.1)/1.5;v=(an-1.25)/.42;w=(l-6.9)/.9;x=(an-2.2)/.34;q=noise3(np.stack([l*1.7,an*3,l*0],-1).reshape(-1,3),1.,2).reshape(l.shape)*.35;return (u*u+v*v+q<1)|(w*w+x*x+q<1)
    m=trunk(np.stack([xy[:,0],xy[:,1],zz],1),np.linspace(1.82,1.68,44),5,54,.035,.42,inner=.23,hole=gap);put('wood',m,.42*np.clip(m[2][:,2],0,1)+.12*(m[2][:,2]>-.2),.46,m[3]);print('속 빈 나무',len(m[1]))
    for s_ in(1.2,4.8,8.0): SEAT.append((*(a+t_*s_),float(np.interp(s_/L_,k_,zz))+1.80,1.7))
    # ---------- 쓰러진 통나무
    LG=[];wd=[];ms=[]
    def line(x,y,an,l): return np.stack([x+np.cos(an)*np.linspace(-l/2,l/2,9),y+np.sin(an)*np.linspace(-l/2,l/2,9)],1)
    for _ in range(9000):
        u=g.uniform(4,D_[-1]-6);p=along(u);an=g.uniform(0,6.3);q=g.uniform(2.6,11);x,y=p[0]+q*np.cos(an),p[1]+q*np.sin(an);yaw=g.uniform(0,np.pi);l=g.uniform(3.2,10.5);r=g.uniform(.17,.52);S=line(x,y,yaw,l)
        if not 209<x<318 or WT.query(S)[0].min()<r+1.35 or TT.query(S)[0].min()<r+.55 or AT.query(S)[0].min()<r+1.5 or np.hypot(S[:,0]-SKY[0],S[:,1]-SKY[1]).min()<5.2 or any(hollow(*s) for s in S) or poly_sd(GORGE,S[:,0],S[:,1]).min()<2.5 or any(math.dist((x,y),c[:2])<9 for c in LG): continue
        z=hh(S[:,0],S[:,1]);f=np.polyfit(np.linspace(-1,1,9),z,1);res=z-np.polyval(f,np.linspace(-1,1,9))
        if abs(f[0])*2/l>.34 or np.abs(res).max()>.5: continue
        n=max(8,int(l/.32));k=np.linspace(-1,1,n);c=np.stack([x+np.cos(yaw)*k*l/2+.10*np.sin(k*3+u),y+np.sin(yaw)*k*l/2+.10*np.cos(k*2+u),np.polyval(f,k)+max(res.max(),0)*.6+r*g.uniform(.45,.8)],1);m=trunk(c,r*(1-.16*(k+1)/2),len(LG)+60,int(18+r*18),.05,.22+.3*r);wd.append(m);ms.append(.30+.42*np.clip(m[2][:,2],0,1));LG.append((x,y,r,l,yaw))
        for s in S[::1]: K.block(*s,r*.7)
        for s in np.linspace(-.8,.8,max(2,int(l/1.5))): e=np.array([np.interp(s,k,c[:,i]) for i in range(3)]);SEAT.append((*e[:2],e[2]+r*.93,r))
        for b_ in range(g.integers(1,5)):   # 남은 가지 밑동
            s=g.uniform(-.8,.9);e=np.array([np.interp(s,k,c[:,i]) for i in range(3)]);d=np.array([*(np.array([-np.sin(yaw),np.cos(yaw)])*g.choice([-1,1])),g.uniform(.1,1.1)]);d/=np.linalg.norm(d);q=np.linspace(0,1,5)[:,None]*g.uniform(.35,1.1);m=trunk(e+d*(r*.7+q),np.linspace(.055,.022,5)*g.uniform(.8,1.5),b_+len(LG)*9,8,.08,.05);wd.append(m);ms.append(np.full(len(m[0]),.2))
        if len(LG)>=15: break
    # 길 위로 비스듬히 걸린 나무: 그 밑을 지난다
    u=min((float(v) for v in np.linspace(np.interp(262,FW[:,0],D_),np.interp(304,FW[:,0],D_),120)),key=lambda v:abs(np.sort(TT.query(along(v)[:2],k=6)[0])-4.6).min()+.15*abs(along(v)[0]-276)/10+9*(AT.query(along(v)[:2])[0]<5));p=along(u);tq,ti=TT.query(p[:2],k=6);B_=T[ti[abs(tq-4.6).argmin()]];nn=p[:2]-B_;nn/=np.linalg.norm(nn);A_=p[:2]+nn*4.6;B_=B_-nn*1.1;fk=np.linalg.norm(p[:2]-A_)/np.linalg.norm(B_-A_);rise=(p[2]+3.15-h1(*A_)+.1)/fk;print('걸린 나무',p.round(1),'기울기',round(math.degrees(math.atan2(rise,np.linalg.norm(B_-A_)))));k=np.linspace(0,1,34);c=np.stack([A_[0]+(B_[0]-A_[0])*k-nn[1]*.22*np.sin(k*4.2),A_[1]+(B_[1]-A_[1])*k+nn[0]*.22*np.sin(k*4.2),h1(*A_)-.1+rise*k-.10*np.sin(k*np.pi)+.05*np.sin(k*9)],1);m=trunk(c,.42-.20*k,777,30,.085,.30,flare=.35);wd.append(m);ms.append(.28+.45*np.clip(m[2][:,2],0,1));clear=np.interp(fk,k,c[:,2])-p[2]-.38;print('걸린 나무 밑 높이',round(float(clear),2));K.block(*A_,.5);K.block(*(A_+(B_-A_)*.12),.45)
    for q,s in enumerate((.2,.33,.47,.6,.72,.85)):   # 부러진 가지
        e=np.array([np.interp(s,k,c[:,i]) for i in range(3)]);an=g.uniform(-.9,2.4)*(1 if q%2 else -1);d_=np.array([-nn[1]*math.cos(an),nn[0]*math.cos(an),math.sin(an)*.9+.15]);l=g.uniform(.35,1.5);m=trunk(e+d_*(.25+np.linspace(0,1,6)[:,None]*l)+np.stack([0*k[:6],0*k[:6],-.12*l*np.linspace(0,1,6)**2],1),np.linspace(.055,.014,6)*g.uniform(.8,1.3),790+q,8,.08,.06);wd.append(m);ms.append(np.full(len(m[0]),.25))
    for s in(.25,.45,.62,.8): e=[np.interp(s,k,c[:,i]) for i in range(3)];SEAT.append((e[0],e[1],e[2]+.33,.33))
    # ---------- 그루터기
    ST=[]
    for _ in range(4000):
        u=g.uniform(6,D_[-1]-10);p=along(u);an=g.uniform(0,6.3);q=g.uniform(2.6,8);x,y=p[0]+q*np.cos(an),p[1]+q*np.sin(an);r=g.uniform(.28,.72)
        if not 209<x<316 or not free(x,y,r*1.6+1.) or TT.query((x,y))[0]<r+1.1 or hollow(x,y) or any(math.dist((x,y),c[:2])<c[3]/2+1.2 for c in LG) or any(math.dist((x,y),s[:2])<14 for s in ST): continue
        H=g.uniform(.45,1.5);n=8;z=h1(x,y);k=np.linspace(0,1,n);m=trunk(np.stack([x+k*.06,y+k*.04,z-.25+(H+.25)*k],1),r*(1-.12*k),len(ST)+400,46,.05,.30+.3*r,flare=.55);wd.append(m);ms.append(.30+.25*np.clip(1-(m[0][:,2]-z)/.6,0,1)+.35*np.clip(m[2][:,2],0,1));K.block(x,y,r*1.1);ST.append((x,y,r));SEAT.append((x,y,z+H*.85,r))
        if len(ST)>=7: break
    # ---------- 드러난 뿌리: 길가 나무에서 길 쪽으로 뻗는다
    nr=0
    for i in np.argsort(WT.query(T)[0])[:80]:
        x,y=T[i];dw,j=WT.query((x,y))
        if dw>6.5 or not 208<x<322: continue
        to=math.atan2(FW[j,1]-y,FW[j,0]-x)
        for q in range(g.integers(3,6)):
            an=to+g.normal(0,.9);l=g.uniform(1.3,min(4.4,dw+1.6));n=int(l/.16)+3;r0=g.uniform(.045,.095);w=np.cumsum(g.normal(0,.13,n));cx=x+.2*np.cos(an)+np.cumsum(np.cos(an+w))*l/n;cy=y+.2*np.sin(an)+np.cumsum(np.sin(an+w))*l/n
            if hollow(cx[-1],cy[-1]) or AT.query((cx[-1],cy[-1]))[0]<1.6: continue
            s=np.linspace(0,1,n);r=r0*(1-.78*s);zg=hh(cx,cy);cz=zg+r*(.25+.35*np.sin(s*9+an*3)*np.clip(1-s,0,1))-.10*s**3;cz[0]+=.10;m=trunk(np.stack([cx,cy,cz],1),r,1000+nr,8,.07,0);wd.append(m);ms.append(.22+.18*np.clip(m[2][:,2],0,1)*(np.clip((WT.query(m[0][:,:2])[0]-.5)/.7,0,1)));nr+=1
    # ---------- 잔가지
    nt=0
    for _ in range(5200):
        p=FW[g.integers(len(FW))];q=abs(g.normal(0,4.2));an=g.uniform(0,6.3);x,y=p[0]+q*np.cos(an),p[1]+q*np.sin(an)
        if not 207<x<318 or math.dist((x,y),SKY)<4.4 or g.random()>.32+.5*(q<2.2): continue
        l=g.lognormal(-1.1,.55);l=min(l,1.5);yaw=g.uniform(0,6.3);n=5;s=np.linspace(-.5,.5,n);bend=g.normal(0,.12)*l;cx=x+np.cos(yaw)*s*l-np.sin(yaw)*bend*s*s*4;cy=y+np.sin(yaw)*s*l+np.cos(yaw)*bend*s*s*4;r=.004+.011*l*g.uniform(.6,1.4);m=trunk(np.stack([cx,cy,hh(cx,cy)+r*1.1+.012+.03*l*np.abs(s)],1),r*(1-.5*np.abs(s)),3000+nt%50,4,.0,0);wd.append(m);ms.append(np.full(len(m[0]),.02 if l<.6 else .16));nt+=1
        if nt>=1100: break
    m=catu(wd);put('wood',m,np.concatenate(ms),None,m[3]);print('통나무',len(LG),'그루터기',len(ST),'뿌리',nr,'잔가지',nt,'삼각형',len(m[1]))
    # ---------- 바위: 이끼를 두껍게 이고 땅에 반쯤 묻혀 있다. 길가에서는 무리를 짓는다
    BO=[];L=[]
    for _ in range(14000):
        u=g.uniform(0,D_[-1]-4);p=along(u);an=g.uniform(0,6.3);q=g.uniform(1.9,12);x,y=p[0]+q*np.cos(an),p[1]+q*np.sin(an);r=float(min(np.exp(g.normal(-.62,.55)),1.9))
        if BO and g.random()<.55: c=BO[g.integers(len(BO))];s=g.uniform(0,6.3);x,y=c[0]+(c[2]+r)*.92*np.cos(s),c[1]+(c[2]+r)*.92*np.sin(s)
        if not 206<x<321 or not free(x,y,r+.95) or TT.query((x,y))[0]<r*.8+.5 or hollow(x,y) or any(math.dist((x,y),c[:2])<(c[2]+r)*.72 for c in BO) or any(np.linalg.norm(line(*c[:2],c[4],c[3])-[x,y],axis=1).min()<c[2]+r*.8 for c in LG) or any(math.dist((x,y),s[:2])<s[2]+r for s in ST) or poly_sd(GORGE,np.array([x]),np.array([y]))[0]<1.5: continue
        BO.append((x,y,r));L.append(chunk((x,y,h1(x,y)+r*.10),r,7000+len(BO),3 if r>.5 else 2,.68,.06));K.block(x,y,r*.85)
        if len(BO)>=170: break
    m=cat(L);put('rock',m,.22+.55*np.clip(m[2][:,2],0,1));print('바위',len(BO),len(m[1]))
    L=[]
    for _ in range(5200):   # 잔돌
        p=FW[g.integers(len(FW))];b_=(p[0]+g.normal(0,2.3),p[1]+g.normal(0,2.3));r=min(.26,.035*np.exp(abs(g.normal(0,.8))))
        if not 206<b_[0]<322 or math.dist(b_,SKY)<4.4: continue
        L.append(chunk((*b_,h1(*b_)+r*.15),r,20000+len(L),1 if r<.16 else 2,.6,.03,6))
        if len(L)>=1250: break
    m=cat(L);put('gravel',m,.16);print('잔돌',len(L),len(m[1]))
    # ---------- 돌: 천창을 두른 우물돌. 한쪽이 무너져 저수조가 들여다보인다
    L=[];ga=math.atan2(66-SKY[1],254-SKY[0]);R0=3.42;zc=[h1(SKY[0]+R0*math.cos(q),SKY[1]+R0*math.sin(q)) for q in np.linspace(0,2*np.pi,73)];zg=lambda q:float(np.interp(q%(2*np.pi),np.linspace(0,2*np.pi,73),zc));off=lambda q:abs((q-ga+np.pi)%(2*np.pi)-np.pi);base=min(zc)-.5;top=float(np.median(zc))+.62
    nc=int((top-base)/.36)+1;hc=(top-base)/nc
    for c in range(nc):
        n=21;ph=g.uniform(0,1)*2*np.pi/n
        for k in range(n):
            q=ph+(k+.5)*2*np.pi/n;z=base+(c+.5)*hc;w=2*np.pi/n
            if z+hc/2<zg(q)-.35 or z-hc/2>zg(q)+.10 and off(q)<.62-.10*(nc-c)*.4+g.normal(0,.05): continue
            L.append(bbox((SKY[0]+R0*np.cos(q),SKY[1]+R0*np.sin(q),z),(.62,R0*w*1.03-.012,hc-.010),rot(q+g.normal(0,.008)),.035,.012,g))
    n=17
    for k in range(n):   # 갓돌
        q=(k+.5)*2*np.pi/n
        if off(q)<.70: continue
        L.append(bbox((SKY[0]+R0*np.cos(q),SKY[1]+R0*np.sin(q),top+.10+g.normal(0,.006)),(.84,R0*2*np.pi/n*1.04-.014,.21),rot(q),.045,.014,g))
    for k,(dx,dy,ry) in enumerate(((.95,.35,.3),(1.55,-.5,1.1),(1.25,1.1,2.2),(2.1,.55,.7))):   # 무너져 내린 돌
        o=np.array([math.cos(ga),math.sin(ga)]);pp=np.array(SKY)+o*(R0+dx)+np.array([-o[1],o[0]])*dy;L.append(bbox((*pp,h1(*pp)+.10),(.62,g.uniform(.6,.95),.34),rot(ry,g.normal(0,.22),g.normal(0,.25)),.05,.018,g));K.block(*pp,.42)
    for k in range(40): q=k*2*np.pi/40;K.block(SKY[0]+R0*np.cos(q),SKY[1]+R0*np.sin(q),.42)
    w_=cat(L);put('stone',w_,.20+.30*np.clip(w_[2][:,2],0,1)+.2*np.clip(1-(w_[0][:,2]-np.median(zc)+.2)/.7,0,1));print('우물돌',len(L),len(w_[1]))
    na,nz_=64,12;q_=np.linspace(0,2*np.pi,na+1);V=[]   # 우물돌 밑에서 저수조 굴뚝까지 이어지는 암벽
    for k in range(nz_+2):
        if k==0: r_=np.full(na+1,3.2);z=np.array([zg(v)+.06 for v in q_])
        else: f_=(k-1)/nz_;top_=np.array([zg(v)-.02 for v in q_]);z=top_+(27.9-top_)*f_;r_=np.minimum(2.93,2.26+(np.maximum(z-28.6,0))/1.8*.62)-.05*(k%4==0)
        P_=np.stack([SKY[0]+r_*np.cos(q_),SKY[1]+r_*np.sin(q_),z],1);P_[:,:2]-=((P_[:,:2]-SKY)/r_[:,None])*(np.abs(noise3(P_,.8,3))*.10*(k>0))[:,None];P_[-1]=P_[0];V.append(P_)
    V=np.concatenate(V);i,j=np.meshgrid(np.arange(nz_+1),np.arange(na),indexing='ij');i,j=i.ravel(),j.ravel();w=na+1;F=np.concatenate([np.stack([i*w+j,i*w+j+1,(i+1)*w+j+1],1),np.stack([i*w+j,(i+1)*w+j+1,(i+1)*w+j],1)]);c_=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);o_=V[F].mean(1)[:,:2]-SKY;F=F[:,::-1] if ((c_[:,:2]*o_).sum(1)).sum()>0 else F;put('rock',(V,F,nrm(V,F)),.30)
    # ---------- 이정표: 물길을 따라 세운 돌. 물결 표식의 수가 저수조에서 멀어질수록 줄어든다 (숨은 디테일)
    L=[];mk_=[]
    for u_,nm in((14,4),(58,3),(101,2),(135,1)):
        for du in np.arange(0,9,.5):
            p=along(u_+du);d=along(u_+du+.4)[:2]-along(u_+du-.4)[:2];d/=np.linalg.norm(d);side=np.array([-d[1],d[0]])*(1 if int(u_)%2 else -1);pp=p[:2]+side*1.75
            if TT.query(pp)[0]>1. and AT.query(pp)[0]>1.8 and math.dist(pp,SKY)>4.8 and not hollow(*pp) and all(math.dist(pp,c[:2])>c[2]+.45 for c in BO): break
        yaw=math.atan2(-side[1],-side[0]);R_=rot(yaw,g.normal(0,.05),g.normal(0,.07));z=h1(*pp);H=g.uniform(1.05,1.35);q=bbox((*pp,z+H/2-.35),(.30,.46,H+.5),R_,.06,.02,g);L.append(q);K.block(*pp,.35)
        for k in range(nm):
            for i in range(6): e=np.array([.152,(i-2.5)*.058,H/2+.02-k*.13]);mk_.append(bbox(np.array([*pp,z+H/2-.35])+R_@e,(.02,.064,.018),R_@rot(0,0,.55*(-1)**i),.004,.001,g))
    m=cat(L);put('stone',m,.18+.35*np.clip(m[2][:,2],0,1),.45);m=cat(mk_);put('stone',m,0,.02)
    # 디딤돌: 축축한 자리에 드문드문
    L=[];u=2.
    while u<118:
        p=along(u);dn=noise2d(np.array([u]),np.array([0.]),7,2)[0]
        if dn>.02 and not hollow(*p[:2]):
            d=along(u+.3)[:2]-along(u-.3)[:2];d/=np.linalg.norm(d);pp=p[:2]+np.array([-d[1],d[0]])*g.normal(0,.26);r=g.uniform(.25,.44);q=column(poly(g,r,g.integers(5,9)),-.12,.040,g,None,True,False,gap=0,bev=.05,joint=2,tilt=.04,rag=.3);L.append((q[0]+[*pp,h1(*pp)],*q[1:3]));u+=r*1.1
        u+=g.uniform(.35,.7)
    m=cat(L);put('stone',m,.16,.30);print('디딤돌',len(L))
    # ---------- 버섯: 통나무 옆에 붙은 것과 무리지어 돋은 것
    L=[];nb=0
    def cap(c,r,ht,R_,flat_=.45):
        n=8;a=np.linspace(0,2*np.pi,n,endpoint=False);pr=((.0,0),(.16,0),(.13,.62),(1.,.60),(.96,.74),(.62,.96),(.0,1.));V=np.concatenate([np.stack([np.cos(a)*r*x,np.sin(a)*r*x,np.full(n,ht*z)],1) for x,z in pr]);F=[]
        for k in range(len(pr)-1): i=np.arange(n);j=(i+1)%n;F+=[np.stack([k*n+i,k*n+j,(k+1)*n+j],1),np.stack([k*n+i,(k+1)*n+j,(k+1)*n+i],1)]
        F=np.concatenate(F);V=V@R_.T+c;return V,F,nrm(V,F)
    g.shuffle(SEAT)
    for x,y,z,r in SEAT[:46]:
        an=g.uniform(0,6.3)
        for k in range(g.integers(3,9)):
            q=.05+abs(g.normal(0,.10));a=g.uniform(0,6.3);s=g.uniform(.012,.034);L.append(cap((x+q*np.cos(a),y+q*np.sin(a),z-.03-q*q/max(r,.2)*.5),s,s*g.uniform(1.8,3.2),rot(a,g.normal(0,.2),g.normal(0,.2))));nb+=1
    for _ in range(700):
        p=FW[g.integers(len(FW))];q=g.uniform(1.0,4.5);a=g.uniform(0,6.3);x,y=p[0]+q*np.cos(a),p[1]+q*np.sin(a)
        if not 209<x<314 or WT.query((x,y))[0]<.95 or noise2d(x,y,3.,41)[0]<.35: continue
        for k in range(g.integers(2,7)): s=g.uniform(.014,.042);b_=(x+g.normal(0,.11),y+g.normal(0,.11));L.append(cap((*b_,h1(*b_)-.012),s,s*g.uniform(1.6,2.8),rot(0,g.normal(0,.2),g.normal(0,.2))));nb+=1
        if nb>620: break
    m=cat(L);K.R.append(('gravel',m[0],m[1],m[2],np.stack([np.zeros(len(m[0])),np.zeros(len(m[0])),np.full(len(m[0]),1.),np.ones(len(m[0]))],1)));print('버섯',nb,len(m[1]))
    # ---------- 식물 자리
    BT=cKDTree(np.array([b[:2] for b in BO]));BR=np.array([b[2] for b in BO])
    def seat(kind,x,y,z,s,nr=(0,0,1),yaw=None): K.I.append((kind,x,y,z,s,g.uniform(0,6.283) if yaw is None else yaw,*nr))
    N3=lambda x,y,k=.6:((h1(x-.3,y)-h1(x+.3,y))/.6*k,(h1(x,y-.3)-h1(x,y+.3))/.6*k,1)
    def ok(x,y,m):
        if not 205<x<321 or not 42<y<128 or WT.query((x,y))[0]<m or math.dist((x,y),SKY)<4.25 or poly_sd(GORGE,np.array([x]),np.array([y]))[0]<1.2: return False
        d,i=BT.query((x,y));return d>BR[i]*.9 and not (hollow(x,y) and abs(((np.array([x,y])-HOL[0])@M_)[1])<1.95)
    P=[];nf=nb=0
    for _ in range(40000):   # 고사리: 길가에서 허리까지 우거지고, 무리와 빈터가 섞인다
        p=FW[g.integers(len(FW))];q=1.0+abs(g.normal(0,5.6));a=g.uniform(0,6.3);x,y=p[0]+q*np.cos(a),p[1]+q*np.sin(a)
        if not ok(x,y,1.12) or AT.query((x,y))[0]<.9: continue
        dn=noise2d(x,y,4.2,7)[0]
        if g.random()>np.clip(.42+dn*.95,.03,1): continue
        far=WT.query((x,y))[0];big=dn>.1;kd='fern' if g.random()<(.86 if big else .5) else 'broad';s=(g.uniform(.75,1.45) if big else g.uniform(.45,.9)) if kd=='fern' else g.uniform(.7,1.4);sp=.52*s if kd=='fern' else .26
        if far<1.7: s*=.75
        if P and cKDTree(P).query((x,y))[0]<sp if len(P)<400 else TP.query((x,y))[0]<sp: continue
        P.append((x,y));nf+=kd=='fern';nb+=kd!='fern';len(P)%60==0 and globals().__setitem__('TP',cKDTree(P)) or (len(P)==400 and globals().__setitem__('TP',cKDTree(P)));seat(kd,x,y,h1(x,y)-.02,s,N3(x,y,.4))
        if len(P)>=2600: break
    for x,y,z,r in SEAT:   # 통나무와 바위 위에 뿌리내린 고사리
        if g.random()<.55: seat('fern',x+g.normal(0,.05),y+g.normal(0,.05),z-.04,g.uniform(.3,.7))
    for x,y,r in BO:
        if r>.55 and g.random()<.45: seat('fern',x+g.normal(0,r*.2),y+g.normal(0,r*.2),h1(x,y)+r*.55,g.uniform(.35,.75))
    ng=0
    for _ in range(60000):   # 풀: 빛이 드는 길가와 빈터
        p=FW[g.integers(len(FW))];q=.62+abs(g.normal(0,3.4));a=g.uniform(0,6.3);x,y=p[0]+q*np.cos(a),p[1]+q*np.sin(a)
        if not ok(x,y,.66): continue
        dn=noise2d(x,y,2.8,18)[0]-noise2d(x,y,4.2,7)[0]*.35;lit=np.clip((TT.query((x,y))[0]-1.6)/2.2,0,1)
        if g.random()>np.clip(.10+dn*.8+.35*lit,.02,1): continue
        kd='grass' if g.random()<.8 else 'tuft';seat(kd,x,y,h1(x,y)-.01,g.uniform(.55,1.25),N3(x,y));ng+=1
        if g.random()<.02: seat('flower',x+.12,y+.1,h1(x,y)-.02,g.uniform(.6,1.))
        if ng>=5200: break
    nv=0   # 덩굴: 수도교 물길 옆과 천창 가장자리에서 늘어진다
    for i in range(0,len(AQ_)-1,2):
        x,y,z=AQ_[i]
        if not 207<x<312 or noise2d(x,y,6.,33)[0]<-.15 or g.random()>.5: continue
        d=AQ_[i+1,:2]-AQ_[i,:2];d/=np.linalg.norm(d);sd=g.choice([-1,1]);n=np.array([-d[1],d[0]])*sd;seat('vine',x+n[0]*1.0,y+n[1]*1.0,z+.34,g.uniform(.7,1.3),(0,0,1),math.atan2(n[1],n[0]));nv+=1
    for k in range(26):
        q=g.uniform(0,6.283);seat('vine',SKY[0]+3.02*np.cos(q),SKY[1]+3.02*np.sin(q),zg(q)+(.35 if off(q)>.7 else .02),g.uniform(.7,1.25),(0,0,1),q+np.pi);nv+=1
    print('고사리',nf,'넓은잎',nb,'풀',ng,'덩굴',nv,'새는 곳',LEAK.round(1))
    K.info={**K.info,'leak':[round(float(v),2) for v in(LEAK[0],LEAK[2],-LEAK[1])]+[round(h1(*LEAK[:2]),2)]}
