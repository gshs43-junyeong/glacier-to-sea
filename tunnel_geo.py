"""굴 두 곳의 형상. 협곡 쪽 굴(주상절리 속을 사람이 넓힌 길)과 유적 쪽 돌문. 빛은 tunnel_bake.py 가 굽는다.
협곡 쪽: 기둥(보로노이 칸)마다 바닥 위로 남은 높이와 천장에 매달린 높이를 정하고, 이웃 칸과 높이가 다른 곳에만 면을 만든다."""
import bpy,json,os,numpy as np,math
from scipy.spatial import cKDTree
from layout import *
from real import *
from kit import rot
HERE=os.path.dirname(os.path.abspath(__file__))
IN=[(200,72,26.4)]+[p for p in main if 206<p[0]<235]+[(236.5,64,18.45)]
C=np.array(curve(IN,.05));C=C[np.r_[True,np.linalg.norm(np.diff(C[:,:2],axis=0),axis=1)>1e-6]]
S=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C[:,:2],axis=0),axis=1))];Tg=np.gradient(C[:,:2],axis=0);Tg/=np.linalg.norm(Tg,axis=1,keepdims=True);Nn=np.stack([-Tg[:,1],Tg[:,0]],1);KT=cKDTree(C[:,:2])
def fr(p):
    """세계 (x,y) -> 길을 따라 간 거리 s, 옆으로 벗어난 거리 l(+ 남), 바닥 높이"""
    p=np.atleast_2d(p)[:,:2];d,i=KT.query(p);l=((p-C[i,:2])*Nn[i]).sum(1);a=((p-C[i,:2])*Tg[i]).sum(1);return S[i]+a,l,C[i,2]
def at(s,l=0.,z=0.):
    s=np.atleast_1d(np.asarray(s,float));f=lambda k:np.interp(s,S,k);n=np.stack([f(Nn[:,0]),f(Nn[:,1])],1);return np.stack([f(C[:,0])+n[:,0]*l,f(C[:,1])+n[:,1]*l,f(C[:,2])+z],1)
yawat=lambda s:float(math.atan2(np.interp(s,S,Tg[:,1]),np.interp(s,S,Tg[:,0])))
gate=lambda p:(p[...,0]-200.75)*.8-(p[...,1]-71.65)*.6           # 협곡 돌문에서 안으로 들어간 깊이
ALC2=27.2;ALC=(15.4,1.75)                                                    # 물받이가 있는 옆 칸: 가운데 s, 반길이
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def width(s,l): w=1.72+.26*ss(3,8,s);return np.where((l<0),w+1.05*ss(ALC[1]+.35,ALC[1]-.35,np.abs(s-ALC[0])),w)
def shell():
    """저수조 바위 껍질까지의 거리(+ 안쪽)"""
    from mathutils.bvhtree import BVHTree
    import where;SL=where.SLICE+'site/';J=json.load(open(SL+'scene.json'))['rock'];B=open(SL+'scene.bin','rb').read();rd=lambda o,t,n:np.frombuffer(B,t,o[1],o[0]).reshape(-1,n);p=rd(J['pos'],'<f4',3).astype(float);n=rd(J['nor'],np.int8,4)[:,:3]/127;f=rd(J['idx'],'<u4',3).astype(int)
    P=np.stack([CIS[0]-p[:,2],CIS[1]-p[:,0],CIS[2]+p[:,1]],1);N=np.stack([-n[:,2],-n[:,0],n[:,1]],1);bv=BVHTree.FromPolygons(P.tolist(),f.tolist())
    def q(X):
        o=np.empty(len(X))
        for k,x in enumerate(X): a,_,i,d=bv.find_nearest(x.tolist());o[k]=np.dot(x-np.array(a),N[f[i]].mean(0))
        return o
    return q,(P,f)
class Mesh:
    """한 꾸러미에 담을 조각들. col=(-, -, -, 틈새 밝기) uv=(길 거리/64, 옆 거리/8+.5) kind: 0 바위 1 바닥 2 다듬은 돌 3 물 4 표식 돌"""
    def __init__(s): s.L=[]
    def add(s,V,F,N,cav,uv,kind): n=len(V);s.L.append((V,F,N,np.broadcast_to(np.asarray(cav,float),(n,)),np.broadcast_to(np.asarray(uv,float),(n,2)),np.full(n,kind)))
    def out(s):
        o=0;R=[[] for _ in range(6)]
        for q in s.L:
            for k,v in enumerate(q): R[k].append(v+o if k==1 else v)
            o+=len(q[0])
        return [np.concatenate(v) for v in R]
def inner():
    g=np.random.default_rng(41);M=Mesh();ins,SH=shell()
    # ---------- 기둥 자리
    # 크기의 위계: 두어 걸음짜리 큰 덩이(무리)를 먼저 놓고, 덩이 속은 굵은 기둥, 덩이가 만나는 솔기는 가는 기둥으로 채운다
    a=at(np.arange(-2,S[-1]+2,.5));x0,y0=a[:,:2].min(0)-6;x1,y1=a[:,:2].max(0)+6
    def darts(rad,cand,L=None):
        L=[] if L is None else L;G_={}
        for p in cand:
            q=rad(p);k=(int(p[0]//1.6),int(p[1]//1.6));ok_=True
            for u_ in range(-2,3):
                for v_ in range(-2,3):
                    for o,ro in G_.get((k[0]+u_,k[1]+v_),()):
                        if (o[0]-p[0])**2+(o[1]-p[1])**2<((q+ro)*.5)**2: ok_=False;break
                    if not ok_: break
                if not ok_: break
            if ok_: G_.setdefault(k,[]).append((p,q));L.append((p[0],p[1],q))
        return np.array(L)
    ca=np.random.default_rng(5).uniform([x0,y0],[x1,y1],(5000,2));ca=ca[KT.query(ca)[0]<5.2];CL=darts(lambda p:2.35,ca)[:,:2];CK=cKDTree(CL);gc=np.random.default_rng(77);nc=len(CL);cr=gc.random((nc,6))
    def rad(p):
        q=fr(p)
        if abs(q[0][0]-ALC[0])<2.5 and q[1][0]<-.7: return .50                      # 물받이와 표식 돌이 선 옆 칸은 고른 기둥
        d_,i_=CK.query(p,k=2);e=d_[1]-d_[0];fine=cr[i_[0],0]<.16;return .40 if fine else (.44 if e<.42 and (cr[i_[0],1]+cr[i_[1],1])%1<.62 else .74+.42*cr[i_[0],2])
    ca=np.random.default_rng(6).uniform([x0,y0],[x1,y1],(60000,2));ca=ca[KT.query(ca)[0]<4.9];Q_=darts(rad,ca);P=Q_[:,:2];sz=Q_[:,2];cid=CK.query(P)[1]
    s,l,z=fr(P);n=len(P);r1,r2,r3=g.random(n),g.random(n),g.random(n);al=np.abs(l);sc_=fr(CL)[0];W=width(s,l);dep=gate(P);cis=np.zeros(n,bool);far=s>S[-1]-9;cis[far]=ins(np.c_[P[far],z[far]+1.3])>.12
    small=sz<.5;big=(cr[cid,3]-.5)*2;nk=(np.abs(s-ALC[0])<2.5)&(l<-.7);wc=np.where(cr[cid,4]<.30,.42,np.where(cr[cid,4]<.62,.10,-.12))*ss(4,6,s)*(1-ss(S[-1]-11,S[-1]-9,s))*~nk;open_=(al<W+wc+(sz-.44)*.40+(r1-.5)*np.where(small,.24,.06))&(dep>2.75)&~cis;u=np.minimum(al/(W+np.maximum(wc,0)),1.15)
    H=2.94+.30*big*ss(4,6,s)+np.where(small,.34*r2-.05,.07*r2)-(.95+.5*cr[cid,5])*u**2.8;H=np.where(dep<6,np.minimum(H,2.98),H);H=np.maximum(H,1.45+.35*r2);tone=np.clip(.5+.30*(cr[cid,2]-.5)*2+.16*(r3-.5)*2,0,1)
    ac=(np.abs(s-ALC[0])<ALC[1])&(l<-.9);H=np.where(ac,np.maximum(H,2.25+.35*r2-.25*np.clip(-l-2,0,1)),H)
    q=at([ALC[0]-1.15,ALC[0]+1.25],-1.78)[:,:2];d=q[1]-q[0];ld=np.linalg.norm(d);d/=ld;e=P-q[0];t=np.clip(e@d,0,ld);fis=(np.linalg.norm(e-np.outer(t,d),axis=1)<.33+.05*r1)&open_;H=np.where(fis,6.3+.5*r1,H)   # 천장 틈
    q=at([ALC2-.8,ALC2+.75],1.15)[:,:2];d=q[1]-q[0];ld=np.linalg.norm(d);d/=ld;e=P-q[0];t=np.clip(e@d,0,ld);f2=(np.linalg.norm(e-np.outer(t,d),axis=1)<.24+.05*r1+.10*(sz>.6))&open_;H=np.where(f2,5.2+.5*r1,H);fis=fis|f2   # 둘째 틈: 두 굽이 사이에 좁게 떨어지는 하늘빛
    Cz=z+H;Fz=z-.7;stub=open_&(al-sz*.52>np.where(l<0,1.50,1.24))&(np.abs(s-ALC[0])>ALC[1]+.3)&(dep>4.2)&(s<S[-1]-3.5)&((cr[cid,1]<.62)|small&(r1<.5));Fz=np.where(stub,z+np.where(small,.08+.22*r2,np.where(cr[cid,3]<.5,.30,.52)+.05*r2),Fz)   # 벽 아래의 단: 덩이마다 높이가 같다
    Cz=np.where(cis,z+3.35,np.where(open_,Cz,-1e9));Fz=np.where(cis,z-.9,np.where(open_,Fz,1e9));use=open_|(cis&(al<3.1)&(far))
    tl=gc.normal(0,.075,(nc,2))[cid]+g.normal(0,.022,(n,2));js=[np.cumsum(np.random.default_rng(k).uniform(*((.35,1.0) if small[k] else (.9,2.3)),20))+Z0-3+np.random.default_rng(k+9).random() for k,Z0 in enumerate(z)]
    zl=np.round((fr(CL)[2]+.95+.5*cr[:,5])/.25)*.25;zl2=zl+.85+.4*cr[:,0];lw=.05+.13*cr[:,2]                                                        # 벽을 가로지르는 단: 덩이마다 한 높이
    cz=lambda k,p:Cz[k]+(p-P[k])@tl[k];fz=lambda k,p:Fz[k]+(p-P[k])@tl[k]*.6;cel=cells(P);uvw=lambda V:(lambda q:np.stack([q[0]/64,np.clip((V[:,2]-q[2])/8,0,1)],1))(fr(V));np_=0
    def panel(a,b,za,zb,own,nn):
        """a-b 위의 면. za, zb: 양 끝의 (아래, 위) 높이"""
        nonlocal np_
        L=np.linalg.norm(b-a);h=max(za[1]-za[0],zb[1]-zb[0])
        if h<.015 or L<.02: return
        t=(b-a)/L;e=min(.045,L*.3);m=max(1,round((L-2*e)/.21));U=np.r_[0,np.linspace(e,L-e,m+1),L]/L;zl_,zh=min(za[0],zb[0]),max(za[1],zb[1]);zl_ok=lambda q,a_,b_:a_+.15<q<b_-.15;k=max(1,round((zh-zl_)/.21));R=np.linspace(0,1,k+1)
        for j in js[own]:
            f=(j-zl_)/max(zh-zl_,1e-6)
            if .06<f<.94 and h>.4: R=np.r_[R[np.abs(R-f)*h>.05],f-.018/h,f,f+.018/h]
        zs=[] if small[own] or h<.9 else [q for q in(zl[cid[own]],zl2[cid[own]]) if zl_ok(q,zl_,zh)]
        for q in zs: f=(q-zl_)/(zh-zl_);R=np.r_[R[np.abs(R-f)*h>.05],f-.03/h,f+.03/h]
        R=np.sort(R);U=U.copy();R=R.copy();U[0]-=.012/L;U[-1]+=.012/L;R[0]-=.012/h;R[-1]+=.012/h;uu,rr=np.meshgrid(U,R,indexing='ij')   # 이웃한 면과 조금 겹쳐 실틈을 막는다
        lo=za[0]+(zb[0]-za[0])*uu;hi=za[1]+(zb[1]-za[1])*uu;Zz=lo+(hi-lo)*rr;V=np.stack([a[0]+(b-a)[0]*uu,a[1]+(b-a)[1]*uu,Zz],-1);ta=np.minimum(uu,1-uu)*L;ta=np.clip(ta/.06,0,1)*np.clip(np.minimum(rr,1-rr)*h/.05,0,1)
        jn=np.abs(Zz[...,None]-js[own]).min(-1);gr=np.clip(1-jn/.016,0,1) if h>.4 else 0*jn;off=(noise3(V.reshape(-1,3),.55,3).reshape(uu.shape)*.022+(noise3(V.reshape(-1,3),1.5,2).reshape(uu.shape)*.075 if L>.45 and h>.6 else 0)+sum(lw[cid[own]]*np.clip((q-Zz)/.06+.5,0,1) for q in zs)*np.clip(uu*L/.14,0,1)*np.clip((1-uu)*L/.14,0,1)-gr*.030)*ta;V[...,:2]+=nn*off[...,None]
        N=np.zeros(V.shape);N[...,:2]=nn;ed=np.where(uu<.5,-1,1)*np.clip(1-np.minimum(uu,1-uu)*L/max(e,.001),0,1);N[...,:2]+=t*(ed*.75)[...,None];N[...,2]+=np.clip(1-(1-rr)*h/.05,0,1)*.0-np.clip(1-rr*h/.05,0,1)*.0;N/=np.linalg.norm(N,axis=-1,keepdims=True)
        for q in zs: N[...,2]+=np.exp(-((Zz-q)/.05)**2)*.9
        N/=np.linalg.norm(N,axis=-1,keepdims=True);cv=(1-.55*np.abs(ed))*(1-.6*gr);i,j=np.meshgrid(np.arange(len(U)-1),np.arange(len(R)-1),indexing='ij');w=len(R);i=(i*w+j).ravel();F=np.concatenate([np.stack([i,i+w,i+w+1],1),np.stack([i,i+w+1,i+1],1)]);V=V.reshape(-1,3);N=N.reshape(-1,3)
        f0=np.cross(V[F[0,1]]-V[F[0,0]],V[F[0,2]]-V[F[0,0]]);F=F if f0[:2]@nn>0 else F[:,::-1];M.add(V,F,N,cv.ravel(),uvw(V),-tone[own]);np_+=1
    def cap(pl,k,zf,up):
        c=P[k];m=[]
        for a,b in zip(pl,np.roll(pl,-1,0)): r=max(1,round(np.linalg.norm(b-a)/.2));m+=[a+(b-a)*i/r for i in range(r)]
        o=np.array(m);nr=len(o);fk=(.5,) if small[k] else (.72,.42);R=[o,c+(o-c)*(1-.05/np.maximum(np.linalg.norm(o-c,axis=1),.06))[:,None],*[c+(o-c)*q for q in fk],c[None]];sg=1 if up else -1;V=np.concatenate([np.c_[r,zf(k,r)] for r in R]);dd=noise3(V,.4,3)*.022+(0 if small[k] else noise3(V,1.0,2)*.085);dd[:nr]=0;V[:,2]+=dd-sg*0;V[:nr,2]-=0
        out=(o-c)/np.maximum(np.linalg.norm(o-c,axis=1,keepdims=True),1e-6);N=np.zeros((len(V),3));N[:,2]=sg;N[:nr,:2]=out*.7;N[:,:2]-=sg*tl[k]*.8;N/=np.linalg.norm(N,axis=1,keepdims=True);cv=np.ones(len(V));cv[:nr]=.5
        i=np.arange(nr);j=(i+1)%nr;F=[];
        for r in range(len(fk)+1): F+=[np.stack([i+r*nr,j+r*nr,j+(r+1)*nr],1),np.stack([i+r*nr,j+(r+1)*nr,i+(r+1)*nr],1)]
        m_=len(fk)+1;F.append(np.stack([i+m_*nr,j+m_*nr,np.full(nr,(m_+1)*nr)],1));F=np.concatenate(F);f0=np.cross(V[F[0,1]]-V[F[0,0]],V[F[0,2]]-V[F[0,0]]);F=F if f0[2]*sg>0 else F[:,::-1];M.add(V,F,N,cv,uvw(V),-tone[k])
    for i in np.where(use)[0]:
        if i not in cel: continue
        pl,nb=cel[i]
        if open_[i]: cap(pl,i,cz,False);stub[i] and cap(pl,i,fz,True)
        for (a,b,j) in zip(pl,np.roll(pl,-1,0),nb):
            if dep[j]<2.75 and not cis[j]: continue
            t=b-a;nn=np.array([-t[1],t[0]]);nn/=max(np.linalg.norm(nn),1e-9);nn=nn if (P[i]-a)@nn>0 else -nn;ci=(cz(i,a),cz(i,b)) if not cis[i] else (Cz[i],)*2;fi=(fz(i,a),fz(i,b)) if not cis[i] else (Fz[i],)*2
            if cis[j]: continue                                     # 저수조 안쪽끼리, 굴에서 저수조로 트인 곳
            if not open_[j]: panel(a,b,(fi[0],ci[0]),(fi[1],ci[1]),j,nn);continue
            cj=(cz(j,a),cz(j,b));fj=(fz(j,a),fz(j,b))
            if cis[i]: panel(a,b,(cj[0],ci[0]),(cj[1],ci[1]),j,nn);continue
            if max(ci[0]-cj[0],ci[1]-cj[1])>0: panel(a,b,(cj[0],max(ci[0],cj[0])),(cj[1],max(ci[1],cj[1])),j,nn)
            if max(fj[0]-fi[0],fj[1]-fi[1])>0: panel(a,b,(fi[0],max(fi[0],fj[0])),(fi[1],max(fi[1],fj[1])),j,nn)
    print('기둥 칸',int(use.sum()),'면',np_)
    # ---------- 뒤막: 면 사이 실틈으로 하늘이 비치지 않게
    q=np.arange(1.2,S[-1]-2.6,.8);an=np.linspace(0,2*np.pi,14,endpoint=False);V=np.concatenate([at(np.full(14,s_),np.cos(an)*(4.3 if abs(s_-ALC[0])<3 else 2.9),1.4+np.sin(an)*2.6) for s_ in q]);i,j=np.meshgrid(np.arange(len(q)-1),np.arange(14),indexing='ij');a_=(i*14+j).ravel();b_=(i*14+(j+1)%14).ravel();F=np.concatenate([np.stack([a_,b_,b_+14],1),np.stack([a_,b_+14,a_+14],1)]);c_=V[F].mean(1);sc,lc,zc_=fr(c_);F=F[~((np.abs(sc-ALC[0])<2.2)&(c_[:,2]>zc_+3.2))&~((sc>S[-1]-9)&(ins(c_)>-.35))];M.add(V,np.concatenate([F,F[:,::-1]]),nrm(V,F),0,uvw(V),0)
    q=np.arange(6.2,S[-1]-7.,1.2);V=np.concatenate([at(np.full(14,s_),np.cos(an)*5.0,2.9+np.sin(an)*4.7) for s_ in q]);i,j=np.meshgrid(np.arange(len(q)-1),np.arange(14),indexing='ij');a_=(i*14+j).ravel();b_=(i*14+(j+1)%14).ravel();F=np.concatenate([np.stack([a_,b_,b_+14],1),np.stack([a_,b_+14,a_+14],1)]);M.add(V,np.concatenate([F,F[:,::-1]]),nrm(V,F),0,uvw(V),0)   # 천장 틈까지 감싸는 겉막
    # ---------- 바닥
    sg=np.arange(gate_s(.35),S[-1],.16);lg=np.linspace(-3.4,2.7,43);A,B=np.meshgrid(sg,lg,indexing='ij');V=at(A.ravel(),B.ravel());s_,l_=A.ravel(),B.ravel();n_=noise3(V*[1,1,0],.9,3);w_=width(s_,l_)
    V[:,2]+=-.030*np.exp(-(l_/.55)**2)+.018*n_+.10*np.clip(np.abs(l_)-1.55,0,1.2)-.085*np.exp(-((l_-rill(s_))/.13)**2)-.035*np.exp(-((l_-1.52+.1*np.sin(s_*.7))/.16)**2)+.10*np.exp(-((l_-rill(s_)-.30)/.10)**2)*0
    P3=V.copy();ok=(np.abs(l_)<w_+.72);t_=np.full(len(V),True);f_=s_>S[-1]-6;t_[f_]=(ins(P3[f_]+[0,0,1.2])<.35)|(np.abs(l_[f_])<1.15);ok&=t_;ok&=V[:,0]<234.2;V[:,2]-=.05*(V[:,0]>232.5);m=len(lg);i,j=np.meshgrid(np.arange(len(sg)-1),np.arange(m-1),indexing='ij');i=(i*m+j).ravel();F=np.concatenate([np.stack([i,i+m,i+m+1],1),np.stack([i,i+m+1,i+1],1)]);F=F[ok[F].all(1)];N=nrm(V,F);F=F if N[ok][:,2].mean()>0 else F[:,::-1];N=nrm(V,F);M.add(V,F,N,1,np.stack([s_/64,l_/8+.5],1),1)
    # ---------- 다듬은 돌: 문 안쪽의 홍예, 길을 가로지르는 디딤돌, 물받이, 저수조로 내려서는 문턱
    T=[];wi=1.44;s0=gate_s(1.02)
    for k in range(0):      # 문 안쪽 홍예는 gate_geo.py 의 안감이 대신한다
        s_=s0+k*.60;c=at(s_)[0];y=yawat(s_);nn=np.array([-math.sin(y),math.cos(y)]);zf=c[2];sp=1.12
        for sd in(-1,1):
            zz=zf-.45
            while zz<zf+sp-.02:
                q=min(g.uniform(.34,.52),zf+sp-zz);w=g.uniform(.40,.52)
                if not(k==3 and zz>zf+.55 and sd>0): T.append(bbox((*(c[:2]+nn*sd*(wi+w/2)),zz+q/2),(.59,w,q-.012),rot(y+g.normal(0,.012)),.035,.013,g))
                zz+=q
        for j in range(11):
            an=np.pi*(j+.5)/11
            if k==3 and j in(0,1,2,3,7) or k==2 and j==1: continue
            rr=wi+.22;T.append(bbox((*(c[:2]+nn*math.cos(an)*rr),zf+sp+math.sin(an)*rr),(.59,np.pi*(wi+.22)/11+.02,.44),rot(y+g.normal(0,.008))@rot(0,0,an-np.pi/2),.03,.011,g))
    for s_,l_,z_,q in((s0+2.55,1.42,.13,.4),(s0+3.05,1.55,.12,2.1)): T.append(bbox((*at(s_,l_)[0][:2],at(s_)[0][2]+z_),(.46,.58,.36),rot(q,.12,.2),.05,.02,g))   # 떨어진 홍예돌
    s_=s0+3.4;sm=S[-1]-10.6
    while s_<sm:
        y=yawat(s_);u=-1.12+g.uniform(-.1,.06)
        while u<1.05:
            w=g.uniform(.52,.95);w=min(w,1.22-u);p=at(s_,u+w/2)[0]
            if w>.3 and g.random()<.94: T.append(bbox((p[0],p[1],p[2]-.085+g.normal(0,.006)),(.26+g.uniform(-.03,.05),w-.02,.22),rot(y+g.normal(0,.03),.09,g.normal(0,.015)),.035,.010,g))
            u+=w
        s_+=g.uniform(.95,1.35)
    k=0;s_=S[-1]-10.2                                               # 저수조 물가로 나가는 넓은 판돌 둑길. 물 위로 솟아 승강장까지 이어진다
    while at(s_)[0][0]<234.0:
        cuts=np.r_[-1.36,np.sort(-1.36+2.72*(np.array([.34,.67])+g.normal(0,.05,2))),1.36] if k%2 else np.r_[-1.36,-1.36+2.72*(.5+g.normal(0,.06)),1.36]
        for u,v in zip(cuts[:-1],cuts[1:]):
            p=at(s_,(u+v)/2)[0];T.append(bbox((p[0],p[1],max(p[2],18.44)+(.012 if p[0]<233.2 else -.035)-.42+g.normal(0,.006)),(.62,v-u-.014,.84),rot(yawat(s_)+g.normal(0,.008),g.normal(0,.006)),.04,.012,g))
        s_+=.60;k+=1
    b0=at(ALC[0],-1.86)[0];y=yawat(ALC[0]);bz=b0[2]
    ax=np.array([math.cos(y),math.sin(y)]);nn=np.array([-math.sin(y),math.cos(y)])
    for u,v,a_,b_ in((-.46,0,.24,.86),(.46,0,.24,.86),(0,.35,.70,.20),(0,-.35,.70,.20)): T.append(bbox((*(b0[:2]+ax*u+nn*v),bz+.11),(a_,b_,.46),rot(y),.045,.010,g))
    T.append(bbox((*(b0[:2]),bz-.05),(.9,.7,.30),rot(y),.03,.01,g))
    m=cat(T);uv=uvw(m[0]);M.add(m[0],m[1],m[2],1,uv,2)
    w=np.array([[-.36,-.26],[.36,-.26],[.36,.26],[-.36,.26]]);V=np.c_[b0[:2]+w[:,:1]*ax+w[:,1:]*nn,np.full(4,bz+.275)];M.add(V,np.array([[0,1,2],[0,2,3]]),np.tile([0,0,1.],(4,1)),1,(w/[.72,.52]+.5),3)
    # 표식 돌: 앞면은 따로 곱게 나눠 uv 를 갖는다(가로 0~1 은 굴이 내려가는 쪽)
    c=at(ALC[0]+.05,-2.52)[0];sw,shh=1.30,1.72;ty=y+.0;R=rot(ty,0,.07);st_=bbox((c[0],c[1],bz+shh/2-.10),(sw,.30,shh),R,.05,.012,np.random.default_rng(7))
    def warp(V,k=0.):   # 위로 갈수록 좁아지고 한쪽 어깨가 닳은 선돌
        V=np.array(V,float);d=V-[c[0],c[1],bz-.10];q=d@R;h=np.clip(q[:,2]/shh,0,1);u=q[:,0]/sw+.5;q=q.copy();q[:,0]*=1-.17*h**1.6;q[:,0]+=.03*np.sin(h*4.1);q[:,2]-=h**2*(.20*np.clip(u,0,1)**2+.05*np.clip(.35-u,0,1));q[:,1]+=k*noise3(np.c_[q[:,0],q[:,2],0*h],.45,3);return q@R.T+[c[0],c[1],bz-.10]
    st_=(warp(st_[0]),st_[1],nrm(warp(st_[0]),st_[1]));M.add(st_[0],st_[1],st_[2],1,uvw(st_[0]),2)
    U,Vv=np.meshgrid(np.linspace(0,1,15),np.linspace(0,1,19),indexing='ij');loc=np.stack([(U-.5)*(sw-.12),np.full(U.shape,.153),(Vv-.5)*(shh-.12)],-1).reshape(-1,3);V=warp(loc@R.T+[c[0],c[1],bz+shh/2-.10],.016);e_=np.minimum(np.minimum(U,1-U)*(sw-.12),np.minimum(Vv,1-Vv)*(shh-.12)).ravel();V+=(R@[0,1,0])*(.060*np.clip(e_/.05,0,1)-.012)[:,None];i,j=np.meshgrid(np.arange(14),np.arange(18),indexing='ij');i=(i*19+j).ravel();F=np.concatenate([np.stack([i,i+19,i+20],1),np.stack([i,i+20,i+1],1)]);n0=R@[0,1,0];f0=np.cross(V[F[0,1]]-V[F[0,0]],V[F[0,2]]-V[F[0,0]]);F=F if f0@n0>0 else F[:,::-1];N=nrm(V,F);N=N if N[:].mean(0)@n0>0 else -N;M.add(V,F,N,1,np.stack([U.ravel(),Vv.ravel()],1),4)
    top=np.array([*(at(ALC[0]-.0,-1.80)[0][:2]),bz+6.2]);info=dict(pool=[*b0[:2].round(3).tolist(),round(float(bz)+.275,3)],drop=round(float(bz)+6.0,2),slab=[round(float(v),3) for v in V.mean(0)],alc=ALC[0],len=round(float(S[-1]),3),top=top.round(2).tolist(),mid=at(24,0)[0].round(2).tolist());info['top2']=[*at(ALC2,1.15)[0][:2].round(2).tolist(),round(float(at(ALC2)[0][2])+5.2,2)]
    return M.out(),info,SH
rill=lambda s:-1.40+.07*np.sin(np.asarray(s)*.9)+.05*np.sin(np.asarray(s)*2.1+1)-.0*s     # 물이 흐르는 홈의 옆 거리. site/tunnel.js 와 같은 식
def gate_s(d): q=at(np.arange(0,6,.02));return float(np.interp(d,gate(q),np.arange(0,6,.02)))
# ================= 유적 쪽 돌문
P0=np.array([301.2,47.48,17.32]);TO=np.array([.965,-.262]);TO/=np.linalg.norm(TO);LO=np.array([-TO[1],TO[0]]);YO=math.atan2(TO[1],TO[0])
OUTP=dict(w=1.50,sp=1.50,rise=1.05,back=-3.9)                         # 문 반너비, 홍예가 시작하는 높이, 홍예 높이, 안쪽 끝
def outer():
    from ruins import mason,ragged
    g=np.random.default_rng(97);L=[];R=[];W=lambda s,l,z:np.array([*(P0[:2]+TO*s+LO*l),z]);w,sp,ri=OUTP['w'],OUTP['sp'],OUTP['rise'];Ra=(w*w+ri*ri)/(2*ri);zc=P0[2]+sp+ri-Ra;half=math.asin(w/Ra);zf=P0[2]
    n=11
    def ring(s,th,dp,j0=.0,skip=(),rr=Ra,key=1.):
        for k in range(n):
            if k in skip: continue
            a=-half+2*half*(k+.5)/n;r=rr+dp/2;p=W(s+g.normal(0,.006),math.sin(a)*r,zc+math.cos(a)*r+(j0));L.append(bbox(p,(th,2*half*(rr+dp*.5)/n+.018,dp*(key if k==n//2 else 1)),rot(YO+g.normal(0,.006))@rot(0,0,-a),.03,.010,g))
    # 앞면: 벽 두께 .7. 사람의 길 옆에 물의 길(낮은 홍예)이 나란히 난다
    lat=(-5.4,4.4);a=W(-.36,lat[0],0);b=W(-.36,lat[1],0);ls=lat[1]-lat[0];q0=-lat[0]
    F=[]
    top=ragged([(0,20.6),(1.0,21.15),(3.2,21.3),(6.4,21.3),(8.2,21.2),(9.0,20.7),(9.8,20.2)],.05,3)
    mason(F,g,a,b,15.5,top,th=.66,course=.42,w=.84,ops=[(q0,2*w+.10,zf-.3,zf+sp-.48,True),(q0-3.05,1.24,15.0,16.25,True)],ring=.50,rag=.10)
    # mason 의 반원 홍예 대신 낮은 활꼴 홍예를 직접 놓는다: 문 둘레에 걸친 돌은 걸러 낸다
    cl=[]
    for m in F:
        c=m[0].mean(0);d=c[:2]-P0[:2];l=d@LO;zz=c[2]
        r=math.hypot(l,zz-zc);inside=(abs(l)<w+.36 and zz<zf+sp+.02) or (r<Ra+.60 and zz>zf+sp-.10 and abs(l)<w+.62)
        if not inside: cl.append(m)
    L+=cl
    u=-(w+.75)                                                      # 활꼴 홍예 위의 속채움. 아래쪽 계단은 홍예돌 뒤에 숨는다
    while u<w+.70:
        q=min(g.uniform(.42,.66),w+.75-u);l=u+q/2;m=min(abs(u),abs(u+q)) if u*(u+q)>0 else 0;lo=zc+math.sqrt((Ra+.40)**2-m*m) if m<Ra+.39 else zf+sp;lo=max(lo-.30,zf+sp-.1);z=lo;hi=20.98
        while z<hi-.05: h=min(g.uniform(.36,.5),hi-z);h=hi-z if hi-z-h<.18 else h;L.append(bbox(W(-.375+g.normal(0,.006),l,z+h/2),(.64,q-.014,h-.012),rot(YO+g.normal(0,.006)),.03,.010,g));z+=h
        u+=q
    L.append(bbox(W(-.46,-.2,21.05),(.50,7.6,.62),rot(YO),.02,.004,g))   # 처마돌 밑의 받침
    ring(-.33,.80,.52,key=1.22)
    for sd in(-1,1):                                                # 문설주: 길고 짧은 돌을 번갈아 물린다. 위에는 홍예를 받는 턱돌
        z=zf-.75 if sd>0 else 15.55;k=0
        while z<zf+sp-.22:
            q=min(g.uniform(.40,.56),zf+sp-.20-z);ww=.78 if k%2 else .50;L.append(bbox(W(-.33,sd*(w+ww/2),z+q/2),(.78,ww,q-.012),rot(YO+g.normal(0,.006)),.032,.011,g));z+=q;k+=1
        L.append(bbox(W(-.30,sd*(w+.24),zf+sp-.10),(.92,.74,.20),rot(YO),.03,.008,g))
    # 처마돌과 그 위 한 줄. 북쪽 끝은 무너졌다
    u=lat[0]+.9
    while u<lat[1]-.5: q=g.uniform(.7,1.15);L.append(bbox(W(-.28,u+q/2,21.42+g.normal(0,.008)),(.90,q-.014,.22),rot(YO+g.normal(0,.006),g.normal(0,.008)),.04,.012,g));u+=q
    u=-1.9
    while u<2.9:
        q=g.uniform(.6,.95)
        if g.random()<.80: L.append(bbox(W(-.40+g.normal(0,.015),u+q/2,21.72),(.62,q-.014,.38),rot(YO+g.normal(0,.015)),.05,.016,g))
        u+=q
    # 물결 표식: 이맛돌에 새긴 물결 셋. 바다 쪽으로 갈수록 획이 줄어든다
    kz=zc+Ra+.30
    for k,cn in enumerate((5,4,3)):
        for i in range(cn): L.append(bbox(W(.095,(i-(cn-1)/2)*.066,kz+.13-k*.115),(.022,.074,.020),rot(YO)@rot(0,0,.55*(-1)**i),.004,.001,g))
    # 안쪽 물림: 낮은 활꼴 궁륭 다섯 줄. 끝줄은 이가 빠져 바위로 이어진다
    wl=w+.10;rk=0
    for k in range(5):
        s=-1.02-.60*k
        ring(s,.59,.42,-.02,skip={3:(2,),4:(0,1,2,5,9)}.get(k,()),rr=Ra+.10)
        for sd in(-1,1):
            z=zf-.5
            while z<zf+sp-.06:
                q=min(g.uniform(.36,.54),zf+sp-.02-z);ww=g.uniform(.38,.50)
                if not(k==4 and z>zf+(.4 if sd<0 else .9)): L.append(bbox(W(s,sd*(wl+ww/2),z+q/2+.04*k),(.59,ww,q-.012),rot(YO+g.normal(0,.012)),.035,.013,g))
                z+=q
    V=[];q=np.linspace(-half*1.04,half*1.04,9);pr=[(-(wl+.42),zf-.3)]+[(math.sin(a)*(Ra+.46),zc+math.cos(a)*(Ra+.46)) for a in q]+[(wl+.42,zf-.3)]   # 돌 뒤의 막: 줄눈으로 하늘이 비치지 않게
    pr=np.array(pr);k=len(pr);V=np.concatenate([[W(s,l,z) for l,z in pr] for s in(-.55,-3.55)]);i=np.arange(k-1);F_=np.concatenate([np.stack([i,i+1,i+k+1],1),np.stack([i,i+k+1,i+k],1)]);N=nrm(V,F_);V2=np.concatenate([V,V]);L.append((V2,np.concatenate([F_,F_[:,::-1]+len(V)]),np.concatenate([N,-N])))
    # 궁륭 끝과 바위 사이를 막는 거친 암벽: 관의 벽이 여기에 박힌다
    q=np.linspace(-half,half,25);pr=np.array([(-w-.02,zf-.5),(-w-.02,zf+.3),(-w-.02,zf+.9)]+[(math.sin(a)*(Ra+.02),zc+math.cos(a)*(Ra+.02)) for a in q]+[(w+.02,zf+.9),(w+.02,zf+.3),(w+.02,zf-.5)]);cn=np.array([0,zf+1.1]);d_=pr-cn;d_/=np.linalg.norm(d_,axis=1,keepdims=True);rg=np.array([0,.12,.3,.55,.85,1.2,1.6,2.1]);V=np.concatenate([[W(-2.92,*(p+e*k)) for p,e in zip(pr,d_)] for k in rg]);V[:,:2]+=TO*(noise3(V,.7,4).clip(-1,1)*.22)[:,None];k=len(pr);i,j=np.meshgrid(np.arange(len(rg)-1),np.arange(k-1),indexing='ij');i=(i*k+j).ravel();F_=np.concatenate([np.stack([i,i+1,i+k+1],1),np.stack([i,i+k+1,i+k],1)]);N=nrm(V,F_);sg=N[:,:2].mean(0)@TO;F_=F_ if sg<0 else F_[:,::-1];BK=(V,F_,nrm(V,F_))
    # 문턱과 바닥 판돌
    for k,(s,dz) in enumerate(((.12,.0),(-.42,.0),(-1.0,.0),(-1.6,.0),(-2.2,.0),(-2.8,.0))):
        u=-w-.05
        while u<w-.05:
            q=min(g.uniform(.62,1.15),w+.08-u);z=np.interp(s,[-3,0,1],[zf+.10,zf+.0,zf-.03]);(q>.25) and L.append(bbox(W(s,u+q/2,z-.115+g.normal(0,.005)),(.56,q-.018,.26),rot(YO+g.normal(0,.012),g.normal(0,.008),g.normal(0,.008)),.045,.012,g));u+=q
    # 물의 길: 낮은 홍예 속의 어두운 굴
    for s in(-1.1,-1.7,-2.3):
        for k in range(7): an=np.pi*(k+.5)/7;L.append(bbox(W(s,-3.05+math.cos(an)*.80,16.25+math.sin(an)*.80),(.60,.36,.36),rot(YO)@rot(0,0,an-np.pi/2),.03,.01,g))
        for sd in(-1,1): L.append(bbox(W(s,-3.05+sd*.80,15.85),(.60,.36,.82),rot(YO),.03,.01,g))
    L.append(bbox(W(-2.75,-3.05,16.2),(.3,2.0,2.2),rot(YO),.01,0,g))
    # 날개벽: 남쪽 비탈을 받치며 계단처럼 낮아지고, 북쪽은 길과 물 사이를 받친다
    mason(L,g,W(.02,2.02,0),W(3.2,2.30,0),zf-.45,ragged([(0,zf+2.15),(.9,zf+1.75),(1.7,zf+1.0),(2.6,zf+.6),(3.2,zf+.25)],.10,5),th=.52,course=.40,w=.72,rag=.25)
    mason(L,g,W(.02,-1.92,0),W(2.9,-1.86,0),15.6,ragged([(0,zf+.62),(1.1,zf+.40),(2.0,zf+.10),(2.9,zf-.15)],.08,6),th=.50,course=.40,w=.72,rag=.2)
    # 지붕: 앞면과 비탈 사이를 덮은 넓적한 돌
    for i in range(6):
        for j in range(8):
            s=-1.05-.72*i;l=-3.7+j*1.02+(i%2)*.4;L.append(bbox(W(s,l,21.36+.05*i+g.normal(0,.03)),(.78,1.06,.22),rot(YO+g.normal(0,.03),g.normal(0,.02),g.normal(0,.02)),.06,.02,g))
    # 무너져 내린 돌과 비탈에서 구른 바위
    for s,l,z,sz,y in((1.5,-2.75,16.0,(.7,.46,.4),.5),(2.3,-3.5,15.85,(.62,.5,.36),1.3),(.85,-4.3,16.1,(.8,.5,.42),2.2),(3.6,2.75,17.72,(.66,.48,.40),.8)): L.append(bbox(W(s,l,z),sz,rot(y,.15,.2),.06,.02,g))
    for s,l,z,r in((.35,4.75,21.0,.85),(-.5,5.3,22.2,.9),(.5,-5.7,18.9,1.05),(-.6,-5.9,20.8,1.1),(1.2,3.6,18.75,.55),(1.35,-5.35,17.2,.75)): R.append(chunk(W(s,l,z),r,int(r*900+s*70+500),k=3,squash=.85))
    S_=cat(L);R_=cat(R);return S_,R_,BK
if __name__=='__main__':
    import pickle,sys
    o,i,sh=inner();print(i,'정점',len(o[0]),'삼각형',len(o[1]));a,b,c=outer();print('돌문',len(a[0]),len(a[1]),len(b[1]));pickle.dump(dict(inn=o,info=i,shell=sh,out=a,rock=b,back=c),open(HERE+'/tunnel.pkl','wb'))
