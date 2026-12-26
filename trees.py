"""나무 원본. 침엽수는 줄기와 돌려난 가지, 활엽수는 빛을 찾아 뻗는 방식(공간 점유)으로 가지를 키운다. 잎은 leaf_c.webp 의 뭉치 카드.
python trees.py  ->  site/trees.png(가까운 것 _0, 중간 _1, 종류 정보 포함), 중간 자료 폴더의 trees.pkl(세계 좌표 z 위, 그림자 굽기용)
정점 값: col = 하늘이 트인 정도의 1차 구면함수(평균, x,y,z), irr = (재질 0 잎 1~3 껍질, 흔들림, 무작위)"""
import bpy,sys,json,pickle,numpy as np,zpk
from scipy.spatial import cKDTree
from scipy.ndimage import map_coordinates,gaussian_filter
from treetex import CELL,W,H as TH,OUT,TMP
nz=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9);Zu=np.array([0,0,1.]);TILE=.9
MR,ML,MW=.45,1.03,.76   # 중간 단계 카드: 기울기, 길이, 너비
class Mesh:
    def __init__(s): s.V=[];s.N=[];s.U=[];s.F=[];s.A=[];s.n=0;s.nc=0
    def add(s,V,N,U,F,mat,flex,rnd):
        n=len(V);s.V.append(V);s.N.append(N);s.U.append(U);s.F.append(np.asarray(F)+s.n);s.A.append(np.stack([np.full(n,mat/255.),np.broadcast_to(flex,n),np.broadcast_to(rnd,n)],1));s.n+=n
    def tube(s,p,r,sides,mat,flex=(0,0),disp=None,cap=False,rnd=.5):
        """가지 하나. 이음매 정점을 겹쳐 껍질 무늬를 잇는다"""
        p=np.asarray(p,float);r=np.asarray(r,float);n=len(p);d=nz(np.gradient(p,axis=0));a=nz(np.cross(d[0],[.31,.95,.02] if abs(d[0,2])>.8 else Zu));A=[]
        for k in range(n): a=nz(a-d[k]*(a@d[k]));A.append(a)
        A=np.array(A);B=np.cross(d,A);t=np.linspace(0,2*np.pi,sides+1);l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];rr=np.repeat(r[:,None],sides+1,1)
        if disp is not None: rr=rr*disp(t,l)
        nn=A[:,None]*np.cos(t)[None,:,None]+B[:,None]*np.sin(t)[None,:,None];V=p[:,None]+nn*rr[...,None];rep=max(1,round(2*np.pi*r.max()/TILE*(1 if r.max()>.12 else 1.6)));U=np.stack([np.broadcast_to(t/(2*np.pi)*rep/16,rr.shape),np.broadcast_to((l/TILE/16)[:,None],rr.shape)],-1)
        if disp is not None:   # 뿌리 부푼 곳의 법선
            gu=np.gradient(V,axis=1);gu[:,0]=gu[:,-1]=(V[:,1]-V[:,-2])/2;nn=nz(np.cross(gu,np.gradient(V,axis=0)))
        i=np.arange(n-1)[:,None]*(sides+1)+np.arange(sides);F=np.concatenate([np.stack([i,i+1,i+sides+2],-1).reshape(-1,3),np.stack([i,i+sides+2,i+sides+1],-1).reshape(-1,3)]);s.add(V.reshape(-1,3),nn.reshape(-1,3),U.reshape(-1,2),F,mat,np.repeat(np.linspace(*flex,n),sides+1),rnd)
    def cards(s,P,D,Up,L,Wd,cell,nor,flex,rnd,droop=0.,seg=2,fold=0.):
        """잎 카드 여러 장. P 뿌리, D 뻗는 쪽, Up 앞면, nor(점)->부푼 법선. seg 2: 길이로 휨, fold: 가운데를 접음"""
        n=len(P);D=nz(D);Up=nz(Up-D*(Up*D).sum(-1,keepdims=True));S=np.cross(D,Up);L,Wd,droop=(np.broadcast_to(np.asarray(q,float),n)[:,None] for q in(L,Wd,droop));cell=np.broadcast_to(cell,n);C=np.array(CELL)[cell];ts=np.linspace(0,1,seg+1);es=(-1,0,1) if fold else (-1,1);V=[];U=[];K=[]
        for t in ts:
            for e in es:
                q=P+D*L*t*(1-.10*t*droop)+S*Wd*e/2-Zu*droop*L*t*t*.5-(Up*Wd*fold*abs(e)*.5 if fold else 0);V.append(q);u=C[:,0]+C[:,2]*(.5+e*.5*.985);v=C[:,1]+C[:,3]*(1-t*.985-.004);U.append(np.stack([u/W,v/TH],1));K.append(t)
        m=len(es);k=len(V);V=np.stack(V,1);U=np.stack(U,1);F=[]
        for a in range(seg):
            for b in range(m-1): i=a*m+b;F+=[[i,i+1,i+m+1],[i,i+m+1,i+m]]
        F=(np.arange(n)[:,None,None]*k+np.array(F)[None]).reshape(-1,3);X=V.reshape(-1,3);up=np.repeat(Up,k,0);cen=np.repeat(P+D*L*.5,k,0);N=nz(nor(X,up)+(X-cen)*.35/np.repeat(L,k,0));fl=np.repeat(np.broadcast_to(flex,n),k)*(.45+.55*np.tile(np.repeat(ts,m),n));s.add(X,N,U.reshape(-1,2),F,0,fl,np.repeat(np.broadcast_to(rnd,n),k));s.nc+=n
    def get(s): return tuple(np.concatenate(q) for q in(s.V,s.F,s.N,s.U,s.A))
def flare(g,amt,h,k,sub=1.2):
    """뿌리 쪽이 갈래로 부푼다. sub: 비탈에서 뜨지 않게 땅 밑으로 묻은 길이"""
    ph=g.uniform(0,6.28,3);m=g.integers(4,7)
    return lambda t,l:1+np.exp(-(l[:,None]-sub).clip(0)/h)*amt*(.55+.45*np.cos(t[None]*m+ph[0])+.25*np.cos(t[None]*3+ph[1]))+k*(np.cos(t[None]*2+ph[2]+l[:,None]*.35)*.6+np.cos(t[None]*5+l[:,None]*.9)*.4)
# ------------------------------------------------ 침엽수
def conifer(seed,H,R,cb,Lm,nb,prof,pit,droop,tip,cells,boughs,sl,hang,flat,mat,gap=.12,lob=.25,fl=(.9,.5),dead=8,lich=.10,top=1.,step=.125,lean=.012):
    g=np.random.default_rng(seed);z=np.r_[-1.2,0,.25,.6,1.1,1.8,np.linspace(2.8,H,13)] if H>8 else np.r_[-1.2,0,.2,np.linspace(.6,H,9)];w=np.cumsum(g.normal(0,lean,(len(z),2)),0)*z.clip(0)[:,None]**.5;T=np.concatenate([w,z[:,None]],1);rt=R*np.maximum(1-np.maximum(z,0)/H,0)**1.12+.012
    at=lambda q:np.stack([np.interp(q,z,T[:,k]) for k in range(3)],-1);a0=g.uniform(0,6.28);BR=[];az=0;zs=cb*H+(H*.988-cb*H)*np.sort(g.random(nb))**.80
    for i,h in enumerate(zs):
        t=(h-cb*H)/(H-cb*H);az+=2.39996+g.normal(0,.35)
        if g.random()<gap*(1-t): continue
        L=Lm*np.interp(t,*prof)*g.uniform(.62,1.16)*(1+lob*np.cos(az-a0)*(1-t));p0=at(h);pi=np.interp(t,(0,.6,1),pit)+g.normal(0,.10);n=5 if L>1.1 else 3;p=[p0];d=np.array([np.cos(az),np.sin(az)]);bend=g.normal(0,.10)
        for k in range(1,n+1): u=k/n;a=pi-droop*u*(1.2-.2*L/Lm)+tip*max(0,u-.55)*2.;d=nz(d+np.array([-d[1],d[0]])*bend/n);p.append(p[-1]+np.r_[d*np.cos(a),np.sin(a)]*L/n)
        BR.append(dict(p=np.array(p),L=L,t=t,r=.008+.0125*L))
    SP=[];BO=[]
    for b in BR:
        p,L=b['p'],b['L'];l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];f=lambda s:np.array([np.interp(s*l[-1],l,p[:,k]) for k in range(3)]);dr=lambda s:nz(f(min(1,s+.08))-f(max(0,s-.08)));s0=min(.30,.35/L) if b['t']>.25 else .22;n=max(2,int((1-s0)*L/step));sg=1;b['br']=g.random()
        for k in range(n):
            s=s0+(1-s0)*(k+g.uniform(.1,.9))/n;sg=-sg;d=dr(s);q=f(s);side=nz(np.cross(d,Zu))*sg;ln=sl*g.uniform(.74,1.18)*(1-.36*s)*min(1,.45+L*.35)*min(1,.6+s*1.6)
            if g.random()<hang: D=nz(-Zu*g.uniform(.7,1.)+side*g.uniform(.1,.6)+d*g.uniform(.1,.5));u=nz(side*sg*g.uniform(-1,1)+d*g.normal(0,1)+g.normal(0,.3,3));ln*=1.05
            else: a=np.radians(64-26*s+g.normal(0,8));D=nz(d*np.cos(a)+side*np.sin(a)-Zu*g.uniform(.10,.75)*(1.1-flat*.5));u=Zu+side*g.normal(0,.55)+d*g.normal(0,.5)
            SP.append((q,D,u,ln,cells[g.integers(len(cells))],b['t'],b['br'],s,g.uniform(.72,.98)))
        SP.append((f(.90),dr(.97),Zu+g.normal(0,.3,3),sl*.72*min(1,.5+L*.4),cells[0],b['t'],b['br'],1.,.85));a=g.uniform(.7,1.3)*sg;SP.append((f(.80),dr(.97)-Zu*.12,Zu*np.cos(a)+nz(np.cross(dr(.9),Zu))*np.sin(a),sl*.80*min(1,.5+L*.4),cells[-1],b['t'],b['br'],1.,.80))
        BO.append((f(.06 if L<1 else .12),nz(f(1.)-f(.10)),L,b['t'],b['br'],p))
    for k in range(9 if top else 0): a=k*2.4;q=at(H*(1-.004*k)-.10*k);SP.append((q,nz(np.array([np.cos(a)*.55,np.sin(a)*.55,1.1-.06*k])),np.array([np.cos(a),np.sin(a),0]),sl*(.50+.03*k),cells[0],1.,.5,1.,.62))
    DE=[]
    for k in range(dead):   # 수관 아래 마른 가지
        h=g.uniform(min(1.8,H*.10),H*(cb+.12));a=g.uniform(0,6.28);L=g.uniform(.5,1.9)*Lm/3.4;d=np.array([np.cos(a),np.sin(a),g.uniform(-.35,.2)]);DE.append((at(h),nz(d),L))
    axis=lambda X:at(np.maximum(X[:,2]-.9,0));nor=lambda X,up:nz((X-axis(X))*[1,1,0])*.62+Zu*.42+up*np.sign(up[:,2:]+1e-6)*.30
    def dress(lod):
        M=Mesh();fd=flare(g:=np.random.default_rng(seed+5),fl[0],fl[1],.035)
        if lod==0:
            M.tube(T,rt,16 if R>.25 else 9,mat,(0,.0),fd)
            for b in BR:
                ix=[0,1,2,3,4,5] if len(b['p'])>5 and b['L']>2. else [0,1,3,5] if len(b['p'])>5 else [0,1,2,3];q=b['p'][ix].copy();q[-1]=q[-2]+(q[-1]-q[-2])*.45;M.tube(q,b['r']*np.linspace(1.15,.22,len(ix)),4 if b['r']>.040 else 3,mat,(0,.35))
            A=[np.array([s[k] for s in SP]) for k in range(9)];big=A[3]>.62*sl
            for m,sg in((big,2),(~big,1)): M.cards(A[0][m],A[1][m],A[2][m],A[3][m],A[3][m]*A[8][m],A[4][m].astype(int),nor,.4+.5*A[7][m],(A[6][m]*.6+g.random(m.sum())*.4),.30-.12*flat,sg)
            for q,d,L in DE: M.tube(np.array([q,q+d*L*.5-Zu*.05*L,q+d*L*.95-Zu*.22*L]),[.026*L**.5,.017,.005],4,mat,(0,.2));D=q+d*L*np.array([[.24],[.50],[.74]])-Zu*L*np.array([[.024],[.05],[.14]]);M.cards(D,d-Zu*.12+g.normal(0,.28,(3,3)),g.normal(size=(3,3)),L*.75,L*.38,6,nor,.4,g.random(3),.1,1)
            k=g.random(len(BR))<lich
            for b,o in zip(BR,k):
                if not o or b['L']<1.2: continue
                q=b['p'][[1,2,3]]+g.normal(0,.05,(3,3));M.cards(q,np.array([[0,0,-1.]]*3)+g.normal(0,.12,(3,3)),g.normal(size=(3,3))*[1,1,.1],g.uniform(.35,.8,3),g.uniform(.2,.34,3),5,nor,1.,g.random(3),0,1)
        else:
            k=np.r_[0,1,2 if len(z)<14 else 3,np.arange(5,len(z),2)] if len(z)>=14 else np.r_[0,1,np.arange(2,len(z),2)];k=np.unique(np.r_[k,len(z)-1]);M.tube(T[k],rt[k],8 if R>.25 else 5,mat,(0,0),lambda t,l:np.repeat(1+np.exp(-(l[:,None]-1.2).clip(0)/fl[1])*fl[0]*.55,len(t),1))
            for b in BR:
                if b['L']>1.9: M.tube(b['p'][[0,2,-1]] if len(b['p'])>4 else b['p'][[0,-1]],[b['r']*1.1,b['r']*.7,.005] if len(b['p'])>4 else [b['r'],.005],3,mat,(0,.3))
            for r0,cl in((MR,0),(-MR,1),(1.45,0)):
                P=np.array([b[0] for b in BO]);D=np.array([b[1] for b in BO]);L=np.array([b[2] for b in BO])*ML+.12;t=np.array([b[3] for b in BO]);m=np.ones(len(P),bool) if abs(r0)<1 else (L>1.4);side=nz(np.cross(D,Zu));a=r0*(1+g.normal(0,.25,len(P)))*(1-flat*.35 if abs(r0)<1 else 1);u=Zu*np.cos(a)[:,None]+side*np.sin(a)[:,None];wd=np.clip(L*.90*MW,.55,2.3*sl*MW) if abs(r0)<1 else np.clip(L*.70*MW,.45,1.9*sl*MW);D2=D-Zu*(.10 if abs(r0)<1 else .34)
                M.cards(P[m],D2[m],u[m],L[m],wd[m],boughs[cl%len(boughs)],nor,.6,np.array([b[4] for b in BO])[m],.22,2)
            if top: a=np.arange(3)*2.1;M.cards(np.repeat(at(H*.955)[None],3,0),np.stack([np.cos(a)*.15,np.sin(a)*.15,a*0+1],1),np.stack([-np.sin(a),np.cos(a),a*0],1),H*.06+.2,.5*sl,cells[0],nor,.6,.5,0,1)
        return M
    return dress
# ------------------------------------------------ 활엽수
def broadleaf(seed,H,R,stems,lobes,cell,cs,mat,D=.42,dk=.85,fl=(.9,.45),spread=.6,thin=.017,natt=1100,per=1.0,tint=1.,trop=.10,tidy=.60):
    """stems: 줄기 꺾은선 목록, lobes: 수관 덩이 (x,y,z,반지름,납작함)"""
    g=np.random.default_rng(seed);w=np.array([l[3]**2.2 for l in lobes]);w/=w.sum();A=[]
    for l,k in zip(lobes,(w*natt).astype(int)): q=nz(g.normal(size=(k,3)))*g.uniform(.25,1,(k,1))**.42*l[3];q[:,2]*=l[4];A.append(q+l[:3])
    cc=np.array(lobes);i,j=g.integers(len(lobes),size=(2,int(natt*.30)));u=g.random(len(i))[:,None];A.append(cc[i,:3]*u+cc[j,:3]*(1-u)+g.normal(0,.55,(len(i),3))*cc[:,3].mean());A=np.concatenate(A);A=A[A[:,2]>cc[:,2].min()-1.2];N=[];par=[];kind=[]
    for p in stems:
        p=np.asarray(p,float);l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];m=max(2,int(l[-1]/D));s=np.linspace(0,l[-1],m+1);s=np.unique(np.r_[0,1.2,1.35,1.6,s[s>1.75]]) if p[0,2]<-.5 else s;m=len(s)-1;q=np.stack([np.interp(s,l,p[:,k]) for k in range(3)],1)
        st=int(np.linalg.norm(np.array(N)-q[0],axis=1).argmin()) if q[0][2]>.5 else -1
        for k in range(1 if st>=0 else 0,m+1): par.append(len(N)-1 if k>(1 if st>=0 else 0) else st);N.append(q[k]+g.normal(0,.025,3)*(k>0));kind.append(1)
    dirs=[np.array([0,0,1.])]*len(N);
    for it in range(130):
        t=cKDTree(np.array(N));d,i=t.query(A);k=d>dk;A,d,i=A[k],d[k],i[k]
        if not len(A): break
        o=np.argsort(i);u,st=np.unique(i[o],return_index=True);new=0
        for j,idx in zip(u,np.split(o,st[1:])):
            v=nz(nz(A[idx]-N[j]).mean(0)+dirs[j]*.35+Zu*trop+g.normal(0,.16,3));q=N[j]+v*D
            if t.query(q)[0]<D*.45: continue
            par.append(j);N.append(q);dirs.append(v);kind.append(0);new+=1
        if not new: break
    N=np.array(N);par=np.array(par);n=len(N);ch=[[] for _ in range(n)]
    for k in range(n):
        if par[k]>=0: ch[par[k]].append(k)
    r=np.zeros(n)
    for k in range(n-1,-1,-1): r[k]=sum(r[c]**2.25 for c in ch[k])**(1/2.25) if ch[k] else .0085
    r0=r[0];r=.0085*(r/.0085)**(np.log(R/.0085)/np.log(r0/.0085));tip=np.zeros(n,int)
    for k in range(n-1,-1,-1): tip[k]=1+max([tip[c] for c in ch[k]],default=-1)   # 끝까지의 마디 수
    CH=[]
    def chain(k,first):
        st=[(k,first)]
        while st:
            k,f=st.pop();c=[f,k] if f is not None else [k]
            while ch[k]: o=sorted(ch[k],key=lambda q:-r[q]);st+=[(q,k) for q in o[1:]];k=o[0];c.append(k)
            CH.append(c)
    for k in range(n):
        if par[k]<0: chain(k,None)
    cen=np.array(lobes)[:,:3];cr=np.array(lobes)[:,3];C0=(cen*(cr**2)[:,None]).sum(0)/(cr**2).sum()
    def nor(X,up):   # 수관 전체와 가까운 덩이에서 함께 부풀린다
        i=(np.linalg.norm(X[:,None]-cen[None],axis=-1)/cr).argmin(1);return nz(X-C0+[0,0,1.2])*.45+nz(X-cen[i]+[0,0,.5])*.55+up*np.sign((up*nz(X-C0)).sum(-1,keepdims=True)+1e-6)*.28+Zu*.12
    LF=[];g2=np.random.default_rng(seed+3)
    for k in range(n):
        if kind[k] or tip[k]>3 or N[k][2]<.8: continue
        for j in range(1+(g2.random()<(per-1 if tip[k]==0 else per-1.35)) if per>1 else int(g2.random()<per)):
            d=dirs[k];o=nz(N[k]-C0);sd=nz(np.cross(d,g2.normal(size=3)));D_=nz(d*(1. if tip[k]==0 and j==0 else .45)+sd*(.25 if tip[k]==0 and j==0 else .95)+Zu*.10+o*.2);up=nz(Zu*.75+o*.55+g2.normal(0,tidy,3));LF.append((N[k]-D_*cs*.10,D_,up,cs*g2.uniform(.72,1.15),g2.random(),tip[k]))
    print('   마디',n,'카드',len(LF),'남은 점',len(A))
    def dress(lod):
        M=Mesh();h=np.random.default_rng(seed+9);fd=flare(h,fl[0],fl[1],.05)
        for c in CH:
            q=np.array(c);rr=r[q].copy()
            if len(q)>1 and par[q[0]]>=0 or rr[0]>rr[1]*1.6: rr[0]=min(rr[0],rr[1]*1.35)
            m=rr.max();lim=thin if lod==0 else .021
            if m<lim: continue
            keep=np.r_[True,rr[1:]>=lim*.55] if lod==0 else np.r_[True,rr[1:]>=.015]
            if keep.sum()<2: continue
            q=q[:np.argmin(keep)] if not keep.all() else q;rr=rr[:len(q)]
            if len(q)<2: continue
            trunk=kind[c[min(2,len(c)-1)]]==1 and m>.05;st=(1 if trunk else 2 if len(q)>3 else 1) if lod==0 else (3 if len(q)>5 else 2);ix=np.unique(np.r_[np.arange(0,len(q),st),len(q)-1]);P=N[q].copy()
            for _ in range(3 if trunk else 1): P[1:-1]=P[1:-1]*.5+(P[:-2]+P[2:])*.25
            for _ in range(4 if trunk else 0): rr[1:-1]=rr[1:-1]*.5+(rr[:-2]+rr[2:])*.25
            P=P[ix];rr=rr[ix]
            if trunk and lod==0: P=np.concatenate([P[:1],P[:1]*.6+P[1:2]*.4,P[1:]]);rr=np.r_[rr[0],rr[0]*.6+rr[1]*.4,rr[1:]]
            sd=(14 if m>.18 else 10 if m>.09 else 6 if m>.04 else 4 if m>.024 else 3) if lod==0 else (7 if m>.15 else 4 if m>.06 else 3);M.tube(P,rr,sd,mat,(0,.0 if trunk else .3),fd if trunk and lod==0 and P[0][2]<.5 else (lambda t,l:np.repeat(1+np.exp(-(l[:,None]-1.2).clip(0)/fl[1])*fl[0]*.55,len(t),1)) if trunk and P[0][2]<.5 else None)
        A=[np.array([s[k] for s in LF]) for k in range(6)]
        if lod==0: M.cards(A[0],A[1],A[2],A[3],A[3],cell,nor,.55,A[4],.22,1,.34)
        else: k=np.argsort(h.random(len(LF)))[:int(len(LF)*.38)];k=k[cKDTree(A[0][k]).query(A[0][k],k=3)[0][:,2]<cs*1.25];M.cards(A[0][k]-A[1][k]*cs*.22,A[1][k],A[2][k],A[3][k]*1.62,A[3][k]*1.62,cell,nor,.55,A[4][k],.25,1)
        return M
    return dress
def snag(seed,H,R,mat):
    """꼭대기가 부러진 고사목. 이끼와 마른 가지"""
    g=np.random.default_rng(seed);z=np.r_[-1.2,0,.3,.8,1.6,np.linspace(2.6,H,9)];w=np.cumsum(g.normal(0,.022,(len(z),2)),0)*z.clip(0)[:,None]**.5;T=np.concatenate([w,z[:,None]],1);rt=R*(1-z.clip(0)/H*.55);at=lambda q:np.array([np.interp(q,z,T[:,k]) for k in range(3)]);B=[]
    for k in range(17):
        h=H*g.uniform(.30,.97);a=k*2.4+g.normal(0,.5);L=g.uniform(.4,2.6)*(1.15-h/H*.5);d=np.array([np.cos(a),np.sin(a),g.uniform(-.25,.45)]);p=[at(h)]
        for j in range(4): d=nz(d+g.normal(0,.22,3)-Zu*.05);p.append(p[-1]+d*L/4)
        B.append((np.array(p),L))
    nor=lambda X,up:nz((X-[0,0,0])*[1,1,0])*.6+Zu*.5+up*.2
    def dress(lod):
        M=Mesh();h=np.random.default_rng(seed+1);ph=h.uniform(0,6.28,3);f=flare(h,.95,.5,.05);n=14 if lod==0 else 8
        def disp(t,l): o=f(t,l);return np.where((l>l[-1]*.93)[:,None],o*(.72+.28*np.cos(t[None]*3+ph[0])),o)
        k=np.arange(len(z)) if lod==0 else np.r_[0,1,3,5,8,10,12,13];M.tube(T[k],rt[k],n,mat,(0,0),disp)
        top=T[-1];a=np.linspace(0,2*np.pi,n,endpoint=False)
        for j in range(n if lod==0 else 4):   # 부러진 자리의 가시
            q=a[j]+h.uniform(-.2,.2);c=np.array([np.cos(q),np.sin(q),0])*rt[-1]*h.uniform(.35,.85);M.tube(np.array([top+c-Zu*.5,top+c+Zu*.05,top+c*.9+Zu*h.uniform(.15,1.25)]),[.10,.075,.006],4,mat)
        for p,L in B:
            if lod==0 or L>1: M.tube(p if lod==0 else p[[0,2,4]],np.linspace(.055,.010,5 if lod==0 else 3)*(.6+.35*L),6 if lod==0 else 3,mat,(0,.2))
            m=int(3+L*3) if lod==0 else 2;s=h.uniform(.35,1,m);q=np.stack([np.interp(s*4,np.arange(5),p[:,k]) for k in range(3)],1);M.cards(q,nz(p[-1]-p[1])+h.normal(0,.55,(m,3)),h.normal(size=(m,3)),h.uniform(.5,1.1,m)*(1 if lod==0 else 1.5),h.uniform(.28,.5,m)*(1 if lod==0 else 1.5),6,nor,.4,h.random(m),.1,1)
            if L>1. and h.random()<.7: m=4 if lod==0 else 1;s=h.uniform(.3,.95,m);q=np.stack([np.interp(s*4,np.arange(5),p[:,k]) for k in range(3)],1);M.cards(q,np.tile([[0,0,-1.]],(m,1))+h.normal(0,.1,(m,3)),h.normal(size=(m,3))*[1,1,.1],h.uniform(.4,1.,m),h.uniform(.25,.4,m)*(1 if lod==0 else 1.8),5,nor,.9,h.random(m),0,1)
        return M
    return dress
def leaning(g,H,cb,lean):
    k=5;t=np.linspace(0,1,k);a=g.uniform(0,6.28);w=np.cumsum(g.normal(0,.10,(k,2)),0);return np.concatenate([[[0,0,-1.2]],np.stack([np.cos(a)*lean*t**1.5+w[:,0]*t,np.sin(a)*lean*t**1.5+w[:,1]*t,t*cb],1)])
def crown(g,top,n,H,rad,cb,r0,sq=.72,peak=1.):
    """수관 덩이를 고르지 않게 놓는다"""
    L=[];a=g.uniform(0,6.28)
    for k in range(n): t=(k+.5)/n;a+=2.4+g.normal(0,.35);z=cb+(H-cb)*(.10+.80*t);q=rad*np.sin(np.pi*min(1,(.28+.72*t)*peak))**.8*g.uniform(.55,1.05);r=r0*g.uniform(.72,1.22)*(1-.25*t);L.append((top[0]+np.cos(a)*q,top[1]+np.sin(a)*q,min(z,H-r*sq),r,sq))
    return L
P_=lambda *a:(tuple(np.linspace(0,1,len(a))),a)
def species():
    S={};g=np.random.default_rng(3)
    S['fir']=(conifer(11,24,.46,.26,3.6,185,P_(.62,.92,1.,.88,.70,.48,.24,.06),(-.12,.10,.75),.42,.45,(0,0,1),(10,),1.22,.10,.5,1,dead=12),dict(leaf=(.84,.88,.90),tl=.35,bark=((.040,.030,.022),(.150,.120,.092)),moss=.75))
    S['fir2']=(conifer(12,19,.31,.12,2.8,165,P_(.88,1.,.92,.80,.62,.42,.22,.06),(-.05,.18,.85),.36,.62,(0,1),(10,),1.32,.06,.6,1,gap=.20,lob=.42,dead=5),dict(leaf=(.92,.90,.82),tl=.35,bark=((.050,.038,.028),(.165,.135,.105)),moss=.55))
    S['hemlock']=(conifer(13,21,.36,.15,3.3,175,P_(.80,1.,.96,.80,.60,.40,.20,.05),(-.10,.05,.60),.70,.0,(3,7),(11,),1.24,.26,.7,2,dead=8,lich=.2),dict(leaf=(.84,.87,.84),tl=.45,bark=((.045,.034,.026),(.140,.108,.082)),moss=.85))
    S['cedar']=(conifer(14,22,.62,.10,3.2,175,P_(.95,1.,.90,.76,.58,.40,.22,.07),(-.28,-.05,.60),.62,.62,(4,),(11,),1.24,.55,.3,1,gap=.10,lob=.18,fl=(1.35,.9),dead=5,lich=.05),dict(leaf=(.68,.74,.70),tl=.45,bark=((.060,.038,.026),(.200,.140,.100)),moss=.6))
    S['spruce']=(conifer(15,27,.52,.20,3.4,190,P_(.75,1.,.95,.80,.62,.42,.22,.05),(-.18,.02,.65),.50,.52,(2,2,0),(10,),1.20,.42,.2,2,gap=.14,lob=.3,dead=14,lich=.28),dict(leaf=(.84,.94,1.05),tl=.3,bark=((.050,.042,.036),(.170,.150,.130)),moss=.7))
    t=leaning(g,16,4.6,.7);t2=np.array([t[-2],t[-2]*.4+t[-1]*.6+[.7,.2,.3],t[-1]+[1.7,.5,1.7]]);S['maple']=(broadleaf(21,15.5,.43,[t,t2],crown(g,t[-1],19,15.5,4.3,4.2,1.55),8,1.25,1,natt=5200,per=1.75,fl=(1.0,.6),dk=.60,D=.34),dict(leaf=(.82,.88,.80),tl=1.,bark=((.040,.036,.030),(.135,.122,.100)),moss=1.15))
    t=leaning(g,15,6.5,1.);S['alder']=(broadleaf(22,15,.23,[t],crown(g,t[-1],14,15.,2.1,5.0,1.10,.95),9,1.02,3,natt=3300,per=1.8,trop=.28,dk=.50,D=.30,fl=(.55,.35)),dict(leaf=(.88,.92,.80),tl=1.,bark=((.120,.115,.105),(.330,.325,.300)),moss=.55))
    t=leaning(g,13,3.0,.4);t2=np.array([t[-2],t[-1]+[-.9,.7,.4],t[-1]+[-2.3,1.5,1.9]]);S['oak']=(broadleaf(23,12.5,.48,[t,t2],crown(g,t[-1],20,12.5,4.9,3.0,1.45,.68),9,1.15,1,natt=5600,per=1.75,fl=(1.1,.6),dk=.60,D=.34,trop=.02),dict(leaf=(.74,.80,.78),tl=1.,bark=((.042,.038,.034),(.150,.138,.120)),moss=1.05))
    S['young']=(conifer(16,6.4,.065,.04,1.55,74,P_(.85,1.,.95,.82,.64,.44,.24,.08),(-.05,.10,.65),.62,.10,(3,7),(11,),.92,.12,.8,2,gap=.08,fl=(.4,.15),dead=0,lich=0,step=.10,lean=.02),dict(leaf=(.95,.96,.84),tl=.55,bark=((.045,.036,.028),(.130,.105,.080)),moss=.6))
    S['young2']=(conifer(17,9.5,.12,.06,1.9,98,P_(.90,1.,.92,.80,.62,.42,.22,.07),(.0,.20,.85),.34,.55,(0,1),(10,),1.02,.05,.7,2,gap=.14,fl=(.5,.2),dead=3,lich=0,step=.115,lean=.018),dict(leaf=(.90,.93,.88),tl=.4,bark=((.048,.040,.034),(.140,.118,.096)),moss=.55))
    # 어린 단풍: 줄기 다섯이 휘어 나가고, 잎은 층층이 납작하게 놓인다. 층 사이로 하늘과 속가지가 보인다
    st=[];lo=[]
    for k in range(5):
        a=k*1.257+g.uniform(-.35,.35);r=g.uniform(1.0,1.8);h=[4.35,2.5,3.7,2.9,4.0][k]+g.uniform(-.15,.15);d=np.array([np.cos(a),np.sin(a)]);n=np.array([-d[1],d[0]])*g.uniform(-.5,.5);st.append([[d[0]*.10,d[1]*.10,-1.2],[*(d*.22),h*.40],[*(d*r*.60+n*.3),h*.80],[*(d*r+n*.6),h]])
        lo+=[(*(d*r*1.10+n),h+.12,.92,.34),(*(d*r*1.80+n*1.6),h*.84,.74,.34),(*(d*r*.72-n),h*.68,.52,.36)]
    S['vine']=(broadleaf(24,5,.060,st,lo,8,.64,3,D=.20,dk=.30,natt=2700,per=1.12,thin=.0115,fl=(.3,.12),tidy=.42),dict(leaf=(.98,1.0,.78),tl=1.,bark=((.060,.056,.040),(.180,.170,.120)),moss=1.1))
    S['snag']=(snag(31,11.5,.40,1),dict(leaf=(1,1,1),tl=.5,bark=((.060,.055,.050),(.240,.225,.200)),moss=1.05));return S
def light(M0,Ms):
    """잎과 가지가 가리는 정도를 칸마다 쌓고, 정점에서 사방으로 재어 1차 구면함수로 남긴다"""
    V,F,_,_,A=M0;c=.30;lo=V.min(0)-1;sh=np.ceil((V.max(0)+1-lo)/c).astype(int)+1;D=np.zeros(sh);p=V[F];ar=np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1)/2;leaf=A[F[:,0],0]<.001;g=np.random.default_rng(1)
    for _ in range(12): b=g.dirichlet((1,1,1),len(F));q=np.floor(((p*b[...,None]).sum(1)-lo)/c).astype(int);np.add.at(D,tuple(q.T),ar*np.where(leaf,.42,.5)/12/c**3)
    D=gaussian_filter(D,.7);n=26;k=np.arange(n)+.5;z=1-2*k/n;a=k*2.39996;U=np.stack([np.sqrt(1-z*z)*np.cos(a),np.sqrt(1-z*z)*np.sin(a),z],1);R=[]
    for X in Ms:
        T=np.zeros((len(X),n))
        for j,u in enumerate(U):
            s=np.zeros(len(X))
            for t in np.arange(.22,7,.30): s+=map_coordinates(D,((X+u*t-lo)/c).T,order=1,mode='constant')*.30
            T[:,j]=np.exp(-.48*s)
        c0=T.mean(1);c1=3*(T[:,:,None]*U[None]).mean(1);R.append(np.concatenate([c0[:,None],np.clip(np.stack([c1[:,0],c1[:,2],-c1[:,1]],1),-1,1)*.5+.5],1))
    return R
if __name__=="__main__":
    only=sys.argv[1:];S=species();o=[];J=[];K={}
    for k,(f,m) in S.items():
        if only and k not in only: continue
        L=[f(0),f(1)];G=[q.get() for q in L];C=light(G[0],[q[0] for q in G]);X=G[0][0];hw=float(np.percentile(np.hypot(X[:,0],X[:,1]),99.8)+.12);z1=float(X[:,2].max()+.05);J.append(dict(name=k,h=round(z1,2),hw=round(max(hw,G[1][0][:,2].max()*.05),3),tri=[len(q[1]) for q in G],**m))
        for j,(V,F,N,U,A) in enumerate(G): o.append((f'{k}_{j}','tree',zpk.mesh(V,F,nz(N),uv=U,col=C[j],irr=A)))
        K[k]=G;print(k,'높이 %.1f 반지름 %.1f'%(z1,hw),'삼각형',[len(q[1]) for q in G],'카드',[q.nc for q in L],'트임 %.2f'%C[0][G[0][4][:,0]<.001,0].mean())
    n=zpk.save(OUT+'trees.png',o,None,{'trees':J});pickle.dump(K,open(TMP+'trees.pkl','wb'));print('trees.png KB',n//1000)
