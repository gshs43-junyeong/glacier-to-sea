"""5단계 얼음동굴과 온천 단구. 결과는 Zone 의 R(실제 모델), I(식물 자리), info(증기 자리 등).
얼음 면은 거리장(SDF)을 만들어 뽑는다: 굴 = 가운데 선을 따라가는 둥근 단면 + 물 떨어지는 구멍 + 해 드는 틈, 벽에는 녹아 파인 조개껍데기 무늬."""
import numpy as np,math,os,where
from scipy.spatial import cKDTree
from scipy.ndimage import map_coordinates,gaussian_filter,label
from skimage.measure import marching_cubes
from layout import *
import terrain as T
from terrain import h
from kit import *
from real import *
from icegeo import *;from icegeo import _sn,_p,_n
import icegeo as Q
hh=lambda x,y:h(np.atleast_1d(x),np.atleast_1d(y))
h1=lambda x,y:float(hh(x,y)[0])
cv=lambda p,s=.3:np.array(curve(p,s))
WAY=cv([q for q in main if q[0]<=116]);WT=cKDTree(WAY[:,:2]);RA=cv([q for q in river if q[0]<=124],.25);RA[:,2]=np.minimum.accumulate(RA[:,2]);RV=cKDTree(RA[:,:2]);RT_=np.gradient(RA[:,:2],axis=0);RT_/=np.linalg.norm(RT_,axis=1,keepdims=True);SL=np.abs(np.gradient(RA[:,2]))/.25
ZG=np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'glac.npy')) if os.path.exists('glac.npy') else None
zg0=lambda x,y:map_coordinates(ZG,[np.atleast_1d((np.asarray(x,float)-T.X0)/T.ST),np.atleast_1d((np.asarray(y,float)-T.Y0)/T.ST)],order=1,mode="nearest").reshape(np.shape(x))
def zg(x,y):
    """빙하 윗면. 북쪽 옆면은 땅속으로 내려앉는다"""
    x=np.asarray(x,float);y=np.asarray(y,float);w=y+1.3*np.sin(x*.55+.4)+.7*np.sin(x*1.7+1.1);return zg0(x,y)-12*ss(65.5,57.5,w)**1.4*ss(36,48,x)-6*ss(55,51,w)*ss(50,40,x)
def seg_d(P,L,r):
    """꺾은선 관까지의 거리"""
    d=np.full(len(P),99.)
    for a,b in zip(L[:-1],L[1:]): e=b-a;t=np.clip(((P-a)@e)/(e@e),0,1);d=np.minimum(d,np.linalg.norm(P-a-t[:,None]*e,axis=1)-(r if np.isscalar(r) else np.interp(a[2]+t*e[2],*r)))
    return d
smin=lambda a,b,k:(lambda q:np.minimum(a,b)-q*q*k*.25)(np.maximum(k-np.abs(a-b),0)/k)
def cave_d(P):
    """굴 안이 음수. 조개껍데기 무늬를 뺀 큰 모양"""
    d,i=CT.query(P[:,:2]);dz=P[:,2]-CC[i,2]+.35;e=((d/CA[i])**2.3+(np.maximum(dz,0)/(CH[i]+.35))**2.1)**(1/2.2);v=(e-1)*np.minimum(CA[i],CH[i])*.92;v=np.maximum(v,CC[i,2]-3.2-P[:,2])
    m=seg_d(P,MOULIN,((68,74,78,84,100),(2.0,1.35,1.05,1.25,1.7)));v=smin(v,m,1.6)
    b=BEAM[0]-_sn*2;q=P-b;t=q@_sn;o=q-t[:,None]*_sn;u=np.array([-_sn[1],_sn[0],0]);u/=np.linalg.norm(u);w=np.cross(_sn,u);a,c=o@u,o@w;s=np.hypot(a/1.55,c/.62);v=smin(v,np.maximum((s-1)*.62*np.minimum(1,.6+.4/np.maximum(s,.4)),-t),.7);return v
_g=np.random.default_rng(5)
def _pts(n,lo,hi): return _g.uniform(lo,hi,(n,3))
LO,HI=np.array([-11.,56.,64.]),np.array([63.,112.,92.])
_c1=_pts(int(np.prod((HI-LO)/[1.75,1.75,1.25])),LO,HI);_c2=_pts(int(np.prod((HI-LO)/[.74,.74,.56])),LO,HI);_K1,_K2=cKDTree(_c1*[1,1,1.35]),cKDTree(_c2*[1,1,1.3])
def scallop(P):
    """가운데가 둥글게 파이고 서로 만나는 곳이 날카롭게 선다"""
    W=P+np.stack([noise3(P+9,2.2,2),noise3(P+31,2.2,2),noise3(P+57,2.2,2)],1)*.22;a=_K1.query(W*[1,1,1.35],workers=-1)[0];b=_K2.query(W*[1,1,1.3],workers=-1)[0];amp=np.clip(.75+.55*noise3(P,5.,2),.25,1.35);return amp*(.62*(a/1.05-.72))+(.35+.4*amp)*.30*(b/.45-.75),np.clip(a/1.25,0,1)*.65+np.clip(b/.55,0,1)*.35
def glac_d(P):
    """빙하 몸통이 음수. 앞면은 갈라진 덩어리로 거칠다"""
    x,y,z=P.T;k=_Kb.query(P*[1,1,.62],workers=-1)[1];bl=_bh[k];xf=FX+1.5*noise3(np.stack([y,y*0,y*0],1),9.,2)+.5*noise3(np.stack([y,z,y*0+4],1),2.8,2);f=(x-xf-.55*bl)*.95+(z-68)*.23+.10*noise3(P,.8,3);t=z-zg(x,y)-.35*bl+.12*noise3(P,1.3,2);v=np.maximum(f,t)
    q=np.maximum(1.4-np.abs(f-t),0)/1.4;v=v+q*q*.35
    for cx,cy,an,l,w in CREV: a=(x-cx)*math.cos(an)+(y-cy)*math.sin(an);b=-(x-cx)*math.sin(an)+(y-cy)*math.cos(an);dp=np.clip((z-zg(cx,cy)+5.5)/5.5,0,1);v=np.maximum(v,-(np.maximum(np.abs(a+.5*noise3(np.stack([b,z,b*0+cx],1),3.,2))-w*dp,(np.abs(b)-l)*.5)))
    return v
_cb=_pts(int(np.prod((HI-LO)/[2.1,2.1,3.2])),LO,HI);_Kb=cKDTree(_cb*[1,1,.62]);_bh=_g.uniform(-1,1,len(_cb));CREV=[(54.3,62,.15,4.5,.34),(52,69,-.12,5,.30),(54.2,90,.1,5,.40),(51.5,96,-.1,4,.3),(49.3,84,.2,5,.26),(47.5,63,0,6,.36),(55.6,97.5,.3,3,.28),(55.4,57.5,-.3,3,.3)]
VX=.15
def ice_mesh():
    """굴과 빙하 앞면을 한 거리장에서 뽑는다 -> 정점, 삼각형, 바깥 정도, 파임"""
    lo=np.array([-10.5,57.,62.8]);n=np.ceil((np.array([61.5,107.5,90.5])-lo)/VX).astype(int);F=np.full(n,9.,np.float32);S=6;a=[lo[k]+np.arange(0,n[k]+S,S)*VX for k in range(3)];C=np.stack(np.meshgrid(*a,indexing='ij'),-1);sh=C.shape[:3];C=C.reshape(-1,3);cd=cave_d(C).reshape(sh);gd=np.where(C[:,0]>41,glac_d(C),-9).reshape(sh);v=np.maximum(gd,-cd)
    w=S*VX*1.75;blk=np.argwhere(np.abs(v)<w+.9);blk=blk[(blk<np.ceil(n/S)).all(1)];F[:]=np.where(map_coordinates(v,[(np.arange(n[0])/S)[:,None,None]*np.ones((1,1,1)),np.zeros((1,1,1)),np.zeros((1,1,1))],order=0)>0,9,9) if 0 else 9
    for i in range(0,n[0],S*8):
        s=slice(i,min(i+S*8,n[0]));g=np.meshgrid(np.arange(s.start,s.stop)/S,np.arange(n[1])/S,np.arange(n[2])/S,indexing='ij');F[s]=map_coordinates(v,g,order=1,mode='nearest')
    m=np.zeros(n,bool);o=np.arange(S)
    for d in np.array(np.meshgrid((-1,0),(-1,0),(-1,0))).T.reshape(-1,3):
        for b in blk+d:
            if (b>=0).all(): m[b[0]*S:b[0]*S+S,b[1]*S:b[1]*S+S,b[2]*S:b[2]*S+S]=True
    ix=np.argwhere(m);print('거리장 칸',len(ix),flush=True)
    for s in range(0,len(ix),600000):
        i=ix[s:s+600000];P=lo+i*VX;cd=cave_d(P);u=np.abs(cd)<1.6;cd[u]-=scallop(P[u])[0]*-1*ss(1.6,1.0,np.abs(cd[u]));gd=np.full(len(P),-9.);u=P[:,0]>41;gd[u]=glac_d(P[u]);F[tuple(i.T)]=np.maximum(gd,-cd)
    V,f,_,_=marching_cubes(F,0.);V=V*VX+lo;c=V[f].mean(1);fl=hh(c[:,0],c[:,1]);cv_=cave_d(c);keep=(c[:,2]>fl-.28)&~((c[:,0]<43.2)&(cv_>1.4))&(c[:,2]<90.2)&(c[:,1]>57.2)&(c[:,1]<107.2)&(c[:,2]>zg(c[:,0],c[:,1])-60);f=f[keep]
    e=np.concatenate([f[:,[0,1]],f[:,[1,2]]]);from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    _,lb=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(V),)*2),directed=False);ct=np.bincount(lb[f[:,0]]);f=f[ct[lb[f[:,0]]]>600];u,iv=np.unique(f,return_inverse=True);V=V[u];f=iv.reshape(-1,3)
    n=np.cross(V[f[:,1]]-V[f[:,0]],V[f[:,2]]-V[f[:,0]]);g=cave_d(V);g2=glac_d(V);i=np.random.default_rng(1).integers(len(f),size=4000);p=V[f[i]].mean(1);nn=n[i]/np.maximum(np.linalg.norm(n[i],axis=1,keepdims=True),1e-9);sg=np.mean(np.maximum(glac_d(p+nn*.3),-cave_d(p+nn*.3))-np.maximum(glac_d(p-nn*.3),-cave_d(p-nn*.3)));f=f if sg>0 else f[:,::-1]
    ext=ss(-.2,.9,g-np.where(V[:,0]>41,0,9)+.0)*ss(-3,-.6,g2);return V,f,ext,scallop(V)[1]
def simplify(V,F,ratio):
    """모양이 완만한 곳의 삼각형을 합친다"""
    import bpy;m=bpy.data.meshes.new('i');m.vertices.add(len(V));m.vertices.foreach_set('co',V.astype(np.float32).ravel());m.loops.add(F.size);m.loops.foreach_set('vertex_index',F.astype(np.int32).ravel());m.polygons.add(len(F));m.polygons.foreach_set('loop_start',np.arange(0,F.size,3,dtype=np.int32));m.update();o=bpy.data.objects.new('i',m);bpy.context.scene.collection.objects.link(o);d=o.modifiers.new('d','DECIMATE');d.ratio=ratio;d.use_collapse_triangulate=True
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();P=np.empty(len(e.vertices)*3,np.float32);e.vertices.foreach_get('co',P);t=np.empty(len(e.polygons)*3,np.int32);e.loops.foreach_get('vertex_index',t);bpy.data.objects.remove(o);return P.reshape(-1,3).astype(float),t.reshape(-1,3).astype(int)
def thick(V,N,step=.7):
    """얼음을 지나온 빛: 여러 방향으로 바깥까지 가며 지나는 얼음 길이를 재고, 색마다 다르게 줄인다"""
    k=np.unique(np.floor(V/.55).astype(int),axis=0,return_index=True)[1];P=V[k]+N[k]*-.12;n=48;i=np.arange(n)+.5;ph=i*np.pi*(1+5**.5);z=1-1.25*i/n;r=np.sqrt(1-z*z);D=np.stack([np.cos(ph)*r,np.sin(ph)*r,z],1);sg=np.array([.40,.112,.056]);E=np.zeros((len(P),3));sw=0
    for d in D:
        L=np.zeros(len(P));al=np.ones(len(P),bool);w=.55+.45*max(d[2],0)+1.6*max(d@_sn,0)**6;t=step*.5
        while t<34 and al.any():
            q=P[al]+d*t;out=(q[:,2]>zg(q[:,0],q[:,1]))|(q[:,0]>FX+.2-(q[:,2]-68)*.24);void=cave_d(q)<0;j=np.where(al)[0];L[j[~out&~void]]+=step;al[j[out]]=False;t+=step*(1 if t<8 else 1.6)
        L=np.where(al,60,L);gr=q0[2]>hh(P[:,0],P[:,1]) if 0 else 1;E+=w*np.exp(-sg*(L[:,None]+.8));sw+=w
    E/=sw;d,i=cKDTree(P).query(V,k=8,workers=-1);w=1/(d+.2)**2;return (E[i]*w[...,None]).sum(1)/w.sum(1)[:,None]
# ================= 온천 단구
def terr(g):
    """못마다 수면이 평평한 계단. 가중 보로노이 칸이 못 하나이고, 낮은 이웃과 만나는 곳에 테두리가 선다"""
    st=.125;x0,x1,y0,y1=66.,101.5,57.,95.;X=np.arange(x0,x1,st);Y=np.arange(y0,y1,st);A,B=np.meshgrid(X,Y,indexing='ij');sh=A.shape;a,b=A.ravel(),B.ravel();zb,u,d=slope_z(a,b)
    nz=lambda s,k,o=2:noise3(np.stack([a,b,np.full(len(a),k*7.3)],1),s,o)
    top=17.+2.2*nz(6.,1);sd=np.maximum(np.maximum(2.05+.30*nz(2.2,2)-u,u-top),np.maximum(68.6+1.*nz(4,3)-a,a-99.2-1.2*nz(4,4)))   # 남쪽 단구
    dr=RV.query(np.stack([a,b],1))[0];sn=np.maximum(np.maximum(1.95+.25*nz(2.2,5)+u,-u-6.2-nz(3,6)),np.maximum(np.maximum(76.5-a,a-97)+nz(3,7),3.6+.6*nz(2.5,8)-dr));S=np.minimum(np.maximum(sd,2.9+.5*nz(2.5,9)-dr),sn)   # 길 북쪽에도 몇 단
    s=2.35;P=np.array([(x+(j%2)*s*.5,y) for j,y in enumerate(np.arange(y0-3,y1+3,s*.98)) for x in np.arange(x0-3,x1+3,s)]);P=P+g.uniform(-.62,.62,P.shape);zc,uc,dc=slope_z(P[:,0],P[:,1]);ok=(np.abs(uc)>2.6);P=P[ok];zc=zc[ok];uc=uc[ok];lv=np.round((zc-.05*np.sign(uc))/.34)*.34;lv=lv+g.uniform(-.03,.03,len(lv))
    r=g.uniform(.86,1.2,len(P))*1.10**((lv-55)/.68*.5);wp=np.stack([a+.34*nz(2.0,11)+.10*nz(.55,12,1),b+.34*nz(2.0,13)+.10*nz(.55,14,1)],1);D,I=cKDTree(P).query(wp,k=9,workers=-1);c=D/r[I];o=np.argsort(c,1);D,I,c=[np.take_along_axis(q,o,1) for q in(D,I,c)];i0=I[:,0];L0=lv[i0]
    e=(c[:,1:]-c[:,:1])/(1/r[I[:,1:]]+1/r[i0][:,None])*1.05;Lj=lv[I[:,1:]];up=Lj>L0[:,None]+.02;rimh=.075+.035*nz(1.1,15,1)
    er=np.where(up,9,e).min(1);er=np.minimum(er,np.maximum(-S-.05,0)+.0);fl=.055*nz(.42,16,2)+.03*nz(.2,17,1);z=L0+np.where(er<9,rimh*(1-ss(.04,.24,er+fl*.4)),0);dep=.10+.46*ss(.25,1.25,np.minimum(er,e.min(1)));z=z-dep*ss(.12,.62,er)
    dl=np.maximum(Lj-L0[:,None],0);wd=.10+.20*dl;t=np.clip((e+fl[:,None])/wd,0,1);wall=np.where(up,L0[:,None]-dep[:,None]+(dl+rimh[:,None]+dep[:,None])*(1-t**1.5),-99).max(1);z=np.maximum(z,wall)
    hb=np.minimum(hh(a,b),zb+.05);ed=ss(-.02,.16,-S);z=np.where(S<0,z*ed+(hb-.10)*(1-ed),hb-.10-1.7*np.clip(S,0,1.5));z=gaussian_filter(z.reshape(sh),.6).ravel();wl=L0-.012;use=S<.6
    flow=np.clip(ss(.30,.02,er)*ss(-.25,.35,nz(1.0,18))+np.where(wall>L0-.2,ss(-.25,.35,nz(1.0,18)),0),0,1);return dict(st=st,A=A,B=B,z=z.reshape(sh),wl=wl.reshape(sh),own=i0.reshape(sh),S=S.reshape(sh),flow=flow.reshape(sh),er=er.reshape(sh),use=use.reshape(sh),dep=(wl-z).reshape(sh),P=P,lv=lv,u=u.reshape(sh))
_T=[None]
def terrace():
    if _T[0] is None: _T[0]=terr(np.random.default_rng(23))
    return _T[0]
def tsam(k,x,y,order=1,cval=0.): t=terrace();return map_coordinates(t[k].astype(float),[(np.atleast_1d(x)-t['A'][0,0])/t['st'],(np.atleast_1d(y)-t['B'][0,0])/t['st']],order=order,cval=cval,mode='constant')
def low(x,y):
    """단구 밑에 깔린 바닥은 낮춘다(bake.py)"""
    s=tsam('S',x,y,cval=5.);return 1.1*ss(.75,-.6,s)
def wetf(p):
    d,k=RV.query(p[:,:2]);n=noise3(p,1.8)*.25;w=np.clip(1.2-d/2.3,0,1)*np.clip(1.1-(p[:,2]-RA[k,2]+.05)/.5,0,1);w=np.maximum(w,ss(4.2,1.4,np.hypot(p[:,0]-21.6,p[:,1]-93)));w=np.maximum(w,.42*ss(60,52,p[:,0]));w=np.maximum(w,.55*ss(1.6,.1,tsam('S',p[:,0],p[:,1],cval=9.)));return np.clip(w+n*(w>.02),0,1)
def sheetfall(p0,dr,v0,drop,w0,w1,n,layer,seed,lift=0,M=7):
    q=np.random.default_rng(seed);tm=math.sqrt(2*drop/9.8);t_=np.r_[-.3,-.12,np.linspace(0,1,n)*tm];d=np.array(dr,float);d/=np.linalg.norm(d);sd=np.array([-d[1],d[0]]);V=[];U=[];N=[];C=[];off=q.normal(0,.03,(len(t_),M+1)).cumsum(0)*.25
    for i,tt in enumerate(t_):
        x=v0*tt if tt>0 else tt*1.2;z=-4.9*tt*tt if tt>0 else .015;w=w0+(w1-w0)*max(0,tt/tm)
        for j in range(M+1): e=j/M-.5;k=x+lift+(.25-e*e)*.5*(.3+max(0,tt/tm))*w1+off[i,j]*(tt>0);V.append([p0[0]+d[0]*k+sd[0]*e*w,p0[1]+d[1]*k+sd[1]*e*w,p0[2]+z]);U.append([j/M,max(tt+.4,0)/3]);N.append([d[0]*.9-sd[0]*e*.8,d[1]*.9-sd[1]*e*.8,.25]);C.append([layer/4,max(0,tt/tm),1,1])
    i=np.arange(len(t_)-1)[:,None]*(M+1)+np.arange(M);F=np.concatenate([np.stack([i,i+1,i+M+2],-1).reshape(-1,3),np.stack([i,i+M+2,i+M+1],-1).reshape(-1,3)]);N=np.array(N);return np.array(V),F,N/np.linalg.norm(N,axis=1,keepdims=True),np.array(C),np.array(U)
def build(K):
    g=np.random.default_rng(61);K.R=[];K.I=[];K.mask=walkmask
    def put(mat,m,moss=0.,tint=None,wet=None):
        V,F,N=m[:3];c=np.ones(len(V)) if len(m)<4 else m[3];w=wetf(V) if wet is None else np.full(len(V),wet);t=noise3(V,3.1,2)*.16+.5+(0 if tint is None else tint);K.R.append((mat,V,F,N,np.stack([w,np.clip(moss*ss(66,84,V[:,0])+noise3(V,1.4)*.2*(moss>0)*ss(66,84,V[:,0]),0,1),np.clip(t,0,1),c],1)))
    # ================= 얼음
    import hashlib;key=hashlib.md5(b''.join(open(f,'rb').read() for f in('icegeo.py','layout.py'))+open(__file__,'rb').read().split(b'# ================= '+'온천 단구'.encode())[0]).hexdigest()[:12];cf=where.tmp()+'ice_'+key+'.npz'
    if os.path.exists(cf): z=np.load(cf);V,F,ext,cup,N,E=[z[k] for k in('V','F','ext','cup','N','E')]
    else:
        V,F,ext,cup=ice_mesh();n0=len(F);m_=(V[:,0]>41)&(cave_d(V)>.9);fe=m_[F].all(1);p,q=F[fe],F[~fe];a_,b_=[(lambda u,i:(V[u],i.reshape(-1,3)))(*np.unique(t,return_inverse=True)) for t in(p,q)];a_=simplify(*a_,.36);b_=simplify(*b_,.66);V=np.concatenate([a_[0],b_[0]]);F=np.concatenate([a_[1],b_[1]+len(a_[0])]);k=cave_d(V);ext=ss(-.2,.9,k-np.where(V[:,0]>41,0,9))*ss(-3,-.6,glac_d(V));cup=scallop(V)[1];N=nrm(V,F);print('얼음 삼각형',n0,'->',len(F),flush=True);E=thick(V,N);np.savez(cf,V=V,F=F,ext=ext,cup=cup,N=N,E=E)
    K.R.append(('ice',V,F,N,np.concatenate([np.cbrt(np.clip(E,0,1)),cup[:,None]],1),np.stack([np.clip(ext,0,1),0*ext],1)));K.ext=ext
    print('얼음',len(F),'투과',E[ext<.2].mean(0).round(3),E.max(0).round(2))
    # 빙하 윗면: 굴 위를 덮는 성긴 지붕. 멀리서도 보인다
    st=1.;xs=np.arange(-14,47,st);ys=np.arange(50,113,st);A,B=np.meshgrid(xs,ys,indexing='ij');z=zg(A,B);o=np.stack([A,B,z],-1).reshape(-1,3);n1=len(ys);I,J=np.where(np.ones((len(xs)-1,n1-1),bool));c=np.array([xs[I]+.5,ys[J]+.5,zg(xs[I]+.5,ys[J]+.5)]).T;hl=(np.hypot(c[:,0]-23.5,c[:,1]-92)>1.9)&~((cave_d(c)<.4)&(c[:,0]>30))&(c[:,0]<45.6);I,J=I[hl],J[hl];v=lambda i,j:i*n1+j;Ft=np.concatenate([np.stack([v(I,J),v(I+1,J),v(I+1,J+1)],1),np.stack([v(I,J),v(I+1,J+1),v(I,J+1)],1)])
    K.R.append(('ice',o,Ft,nrm(o,Ft),np.concatenate([np.full((len(o),3),.5),np.full((len(o),1),.5)],1),np.stack([np.ones(len(o)),0*o[:,0]],1)))
    xs2=np.arange(-16,60.1,3.);ys2=np.arange(48,114.1,3.);A,B=np.meshgrid(xs2,ys2,indexing='ij');o=np.stack([A,B,zg(A,B)],-1).reshape(-1,3);n2=len(ys2);I,J=np.where(np.ones((len(xs2)-1,n2-1),bool));v=lambda i,j:i*n2+j;K.add((o,np.concatenate([np.stack([v(I,J),v(I+1,J),v(I+1,J+1)],1),np.stack([v(I,J),v(I+1,J+1),v(I,J+1)],1)])),(.72,.80,.86),far='only')
    fr=[(FX-.6,y,h1(FX+1,y)-1,(FX-1.8,y,float(zg(54.,y)))) for y in np.arange(57,103,2.)]
    for (x,y,z0,t),(x2,y2,z2,t2) in zip(fr[:-1],fr[1:]):
        if 70<y<80: z0=z2=max(z0,72.)
        K.add(flat(np.array([[x,y,z0],[x2,y2,z2],t2,t]),np.array([[0,1,2],[0,2,3]])),(.55,.70,.80),far='only')
    # 떨어져 나온 얼음 덩어리와 굴 안 얼음 조각
    L=[];X_=[]
    for k,(x,y,r) in enumerate([(60.2,65.8,1.25),(62.3,63.2,.8),(59.8,82.2,1.5),(62.1,84.2,.9),(61.0,87.4,1.7),(60.4,60.6,1.4),(63.9,81.0,.55),(59.6,93.2,1.5),(47.2,76.0,.55),(33.2,87.0,.6),(9.3,83.3,.7),(26.8,84.6,.5),(52.2,72.6,.6)]+[(60.5+g.uniform(0,4.5),g.uniform(58,96),g.uniform(.15,.42)) for _ in range(34)]+[(x,CC[CT.query([x,80])[1],1]+g.normal(0,2.6),g.uniform(.10,.28)) for x in g.uniform(2,56,26)]):
        if WT.query([x,y])[0]<r+1.15 or RV.query([x,y])[0]<r*.6+.5: continue
        L.append(chunk((x,y,h1(x,y)+r*.33),r,700+k,3 if r>.45 else 2,g.uniform(.6,.95),.06,9));X_.append(np.full(len(L[-1][0]),.10 if x<56 else .8));K.block(x,y,r*.85) if r>.4 else 0
    m=cat(L);e=np.exp(-np.array([.40,.112,.056])*1.6)*np.interp(m[0][:,0],[0,40,58,60],[.05,.16,.5,.6])[:,None];K.R.append(('ice',*m[:3],np.concatenate([np.cbrt(e),np.clip(.5+.5*noise3(m[0],.5,2),0,1)[:,None]],1),np.stack([np.concatenate(X_),0*m[0][:,0]],1)))
    # 고드름: 굴 어귀의 처마와 물구멍 둘레
    L=[];fc=V[F].mean(1);fn=N[F].mean(1);lip=np.where((fn[:,2]<-.55)&(((fc[:,0]>52)&(fc[:,2]>70.2))|(np.hypot(fc[:,0]-21.6,fc[:,1]-93)<4.2)&(fc[:,2]>74.2)|((fc[:,2]-CC[CT.query(fc[:,:2])[1],2]>4.3)&(g.random(len(fc))<.004))))[0];pk=[]
    for i in lip[g.permutation(len(lip))]:
        p=fc[i]
        if any(np.hypot(*(p-q)[:2])<.16 for q in pk[-240:]) : continue
        pk.append(p);l=g.uniform(.16,.55)*(1.7 if g.random()<.22 else 1);r=.022+l*.034;b=g.uniform(0,6);n=6;zz=np.array([.10,-.05,-.35*l,-.7*l,-l]);rr=np.array([1.9,1.25,.8,.45,.04])*r;a=b+np.arange(n)*2*np.pi/n;wv=g.normal(0,.012,(5,2)).cumsum(0);v=np.concatenate([np.stack([p[0]+wv[k,0]+rr[k]*np.cos(a),p[1]+wv[k,1]+rr[k]*np.sin(a),np.full(n,p[2]+zz[k])],1) for k in range(5)]);i_=np.arange(4)[:,None]*n+np.arange(n);j_=np.arange(4)[:,None]*n+(np.arange(n)+1)%n;f=np.concatenate([np.stack([i_,i_+n,j_+n],-1).reshape(-1,3),np.stack([i_,j_+n,j_],-1).reshape(-1,3)]);L.append((v,f,nrm(v,f)))
        if len(pk)>=330: break
    m=cat(L);d,i=cKDTree(V).query(m[0]);K.R.append(('ice',*m[:3],np.concatenate([np.cbrt(np.clip(E[i]*1.25+.01,0,1)),np.full((len(m[0]),1),.9)],1),np.stack([ext[i]*.25,0*d],1)));print('고드름',len(L))
    # ================= 갇힌 나무: 얼음 밖으로 나온 가지만 형상으로 만들고 얼음 속은 셰이더가 그린다 (좌표는 K.info)
    i=int(np.abs(_p[:,0]-32.6).argmin());o=_p[i];nn=-np.array([*_n[i],0]);tt=np.array([-nn[1],nn[0],0])*(1 if -nn[1]>0 else -1)
    def wall(s,z):
        r=np.arange(1.2,5,.02);q=o+tt*s+nn*r[:,None]+[0,0,z];return r[np.argmax(cave_d(q)-scallop(q)[0]*-1>0)]
    pt=lambda s,z,dep:o+tt*s+nn*(wall(s,z)+dep)+[0,0,z]
    A_,B_=pt(-2.3,.35,.62),pt(1.9,3.0,.78);M=A_+(B_-A_)*.45;M2=A_+(B_-A_)*.72;caps=[(A_,B_,.25,.17),(M,pt(.25,3.35,.45),.10,.05),(M2,pt(2.3,1.55,.40),.085,.04),(A_,pt(-2.9,.95,.35),.12,.05),(A_,pt(-1.7,-.1,.30),.11,.05)]
    K.info['trunk']=[[*[round(float(v),3) for v in(a[0],a[2],-a[1],r)],*[round(float(v),3) for v in(b[0],b[2],-b[1],q)]] for a,b,r,q in caps]
    from ruins import sweep
    e=pt(.25,3.35,.45);q0=M+(e-M)*.6;w0=pt(.42,3.4,-.42);br=[sweep([q0,e,(e+w0)/2+[0,0,.05],w0,w0-nn*.30+[.05,0,.16]],[.07,.055,.045,.03,.010],7,g,.25),sweep([(e+w0)/2+[0,0,.05],w0+tt*.22+[0,0,.06],w0+tt*.42-nn*.14+[0,0,.02]],[.028,.018,.006],6,g,.2)]
    for m in br: V_,F_,N_,U_=m;K.R.append(('wood',V_,F_,N_,np.tile([.55,0,.45,1.],(len(V_),1)),U_/32))
    # ================= 돌과 자갈
    L=[];n=0
    def bould(x,y,r,k=3,sink=.25,sq=.75):
        L.append(chunk((x,y,h1(x,y)+r*sq*(1-sink)*.62),r,int(g.integers(1e6)),k,sq,.05));K.block(x,y,r*.8) if r>.42 else 0
    for x,y,r in((58.8,69.0,.8),(61.6,68.4,.55),(62.8,75.4,.75),(63.6,72.9,.4),(57.2,81.8,.7),(9.5,92.5,.55),(17.5,90.6,.6),(25.7,95.6,.8),(27.6,92.4,.45),(18.6,95.5,.7),(35,91.8,.55),(48.6,85.2,.6),(42.6,88.9,.7),(6.4,99.2,.5),(-3,98.5,.6)): bould(x,y,r)
    for _ in range(2600):
        x=g.uniform(57.8,107);y=g.uniform(46,100);d=WT.query([x,y])[0];r=g.choice([.16,.26,.42,.7,1.15],p=[.40,.30,.17,.09,.04])*g.uniform(.8,1.25);rd=RV.query([x,y])[0]
        if d<1.15+r or terrace()['S'][int((np.clip(x,66,101)-66)/.125),int((np.clip(y,57,94.5)-57)/.125)]<.4+r and 66<x<101 and 57<y<94.5 or d>26 and r<.5: continue
        p=.55*(x<70)+.55*np.exp(-((rd-1.9)/.8)**2)+.10+.25*(d>9)
        if g.random()>p*(.75 if r<.5 else .5): continue
        if r>.42 and rd<r+.9: continue
        bould(x,y,r,3 if r>.6 else 2 if r>.22 else 1,.3);n+=1
        if n>640: break
    for k in range(3):   # 넘지 못하는 바깥 가장자리에 큰 바위
        pass
    from blocks import edge
    edge(K,[p for p in main if 74<=p[0]<=107],9.6,3.0,lambda x,y,i:bould(x,y,g.uniform(1.0,1.9),3) if tsam('S',x,y,cval=9.)[0]>1.5 else None,avoid=3.0)
    m=cat(L);put('rock',m,.16);print('바위',len(L),len(m[1]))
    L=[]
    for _ in range(9000):
        if g.random()<.62: k=g.integers(len(CC));q=CC[k,:2]+g.normal(0,1.9,2)
        else: k=g.integers(len(WAY));q=WAY[k,:2]+g.normal(0,1.8,2);
        x,y=q
        if not -6<x<76: continue
        d=WT.query(q)[0];rd=RV.query(q)[0]
        if x<58 and cave_d(np.array([[x,y,h1(x,y)+.4]]))[0]>-.35 or 66<x and tsam('S',x,y,cval=9.)[0]<.2: continue
        r=g.uniform(.035,.10)*(1.9 if g.random()<.12 else 1)
        if d<.8 and r>.06 or g.random()>.35+.65*(rd<2.3): continue
        L.append(chunk((x,y,h1(x,y)+r*.30),r,int(g.integers(1e6)),1,.62,.0,5))
        if len(L)>2600: break
    m=cat(L);put('gravel',m);print('자갈',len(L),len(m[1]))
    # ================= 지은 것: 어귀의 돌판길, 개울을 건너는 돌판, 눈금 기둥
    L=[];s=0;P=WAY[(WAY[:,0]>60.4)&(WAY[:,0]<73.6)];dd=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P[:,:2],axis=0),axis=1))];at=lambda u:np.array([np.interp(u,dd,P[:,k]) for k in range(3)]);RX=67.1;u=0
    while u<dd[-1]:
        e=g.uniform(.72,1.05);p=at(u+e/2);v=at(u+e)-at(u);yaw=math.atan2(v[1],v[0]);rd=RV.query(p[:2])[0]
        if rd>1.9:
            nm=np.array([-math.sin(yaw),math.cos(yaw)]);w=g.uniform(.55,.8);q=g.uniform(-.15,.15)
            for sd in(-1,1):
                if g.random()<.86: c=p[:2]+nm*(sd*w*.52+q);L.append(bbox((*c,h1(*c)+.035+g.uniform(-.02,.02)),(e-.05,w,.16),rot(yaw+g.normal(0,.05),g.normal(0,.02)-math.atan2(v[2],np.hypot(*v[:2])),g.normal(0,.02)),.045,.02,g))
        u+=e
    a,b=[P[np.argmin(np.where((P[:,0]<RX) if s else (P[:,0]>RX),np.abs(RV.query(P[:,:2])[0]-2.15),99))] for s in(1,0)];yaw=math.atan2(*(b-a)[:2][::-1]);pt=-math.atan2(b[2]-a[2],np.hypot(*(b-a)[:2]));l=np.linalg.norm(b-a);c=(a+b)/2;R_=rot(yaw,pt)
    for sd,w in((-.62,1.18),(.60,1.12)): L.append(bbox(c+R_@[g.normal(0,.05),sd,-.02],(l+.9+g.uniform(-.1,.2),w,.34),R_@rot(g.normal(0,.012)),.06,.02,g))
    for e in(a,b):
        for k in range(3): L.append(bbox((e[0],e[1],e[2]-.36-.36*k),(.85,2.5-.1*k,.36),rot(yaw+g.normal(0,.03)),.05,.02,g))
    t=(b-a)/l;K.slab([tuple(a-t*.7+[0,0,.15]),tuple(c+[0,0,.15]),tuple(b+t*.7+[0,0,.15])],1.05)
    def pillar(x,y,hh_,yaw,seed):
        """수위를 새긴 석주: 한 자(60 cm)마다 홈, 다섯 자마다 튀어나온 띠. 물자국이 홈을 여럿 덮고 있다"""
        q=np.random.default_rng(seed);z=h1(x,y);R0=rot(yaw,q.normal(0,.025),q.normal(0,.03));o=np.array([x,y,z]);L.append(bbox(o+[0,0,-.55],(1.5,1.5,1.7),R0,.05,.02,q));L.append(bbox(o+R0@[0,0,.42],(1.06,1.06,.28),R0,.04,.015,q));zz=.56;k=0
        while zz<hh_:
            w=.62-.045*zz/1.5;b5=k%5==4;L.append(bbox(o+R0@[0,0,zz+.13],(w,w,.262),R0,.02,.006,q));L.append(bbox(o+R0@[0,0,zz+.275],(w-.05 if not b5 else w+.10,)*2+(.035 if not b5 else .06,),R0,.008,.003,q));zz+=.30 if not b5 else .325;k+=1
            if zz+.3>hh_: L.append(bbox(o+R0@[.03,0,zz+.10],(w*.86,w*.9,.24),R0@rot(0,.10,.06),.05,.03,q))
        K.block(x,y,.95);K.add(prism((x,y,z+.3),.36,hh_-.2,4,yaw+.78,.28),(.60,.55,.46),far='only')
    pillar(63.0,78.6,4.6,.5,3) if 0 else pillar(64.6,75.3,4.4,.35,3);pillar(75.4,59.9,3.2,-.4,4) if RV.query([75.4,59.9])[0]>2 else None;pillar(102.6,63.4,3.0,.2,5)
    m=cat(L);put('stone',m,.10);print('돌',len(L),len(m[1]))
    # ================= 단구
    t=terrace();a,b=t['A'],t['B'];n1=a.shape[1];u=t['use'];I,J=np.where(u[:-1,:-1]&u[1:,:-1]&u[1:,1:]&u[:-1,1:]);v=lambda i,j:i*n1+j;z=t['z'];flip=np.abs(z[I,J]-z[I+1,J+1])>np.abs(z[I+1,J]-z[I,J+1]);A_,B_,C_,D_=v(I,J),v(I+1,J),v(I+1,J+1),v(I,J+1);F=np.where(flip[:,None],np.stack([A_,B_,D_],1),np.stack([A_,B_,C_],1));F2=np.where(flip[:,None],np.stack([B_,C_,D_],1),np.stack([A_,C_,D_],1));F=np.concatenate([F,F2])
    gx,gy=np.gradient(gaussian_filter(z,1.2),t['st']);sl=np.hypot(gx,gy);bu=.10*ss(.8,3.,sl)*ss(.0,.35,.5-np.abs(((z-t['wl'])%.6)-.3));V=np.stack([a-gx/np.maximum(sl,.1)*bu,b-gy/np.maximum(sl,.1)*bu,z],-1).reshape(-1,3);cavt=np.clip(.5+(z-gaussian_filter(z,5))*2.2,0,1)
    al=np.clip(.45*t['flow']+.35*noise3(V,2.6,2).reshape(a.shape)+.18+.25*np.clip(t['dep'],0,.3)/.3,0,1);K.R.append(('lime',V,F,nrm(V,F),np.stack([np.clip(np.where(t['dep']>.0,.85,t['flow']*.9),0,1).ravel(),al.ravel(),np.clip(.5+.22*noise3(V,4.5,3),0,1),cavt.ravel()],1)))
    s=2;Wz,O,Dp,S=[t[k][::s,::s] for k in('wl','own','dep','S')];aa,bb=a[::s,::s],b[::s,::s];n3=aa.shape[1];ok=S<-.17;q=lambda M:np.stack([M[:-1,:-1],M[1:,:-1],M[1:,1:],M[:-1,1:]],-1);same=(q(O)==q(O)[...,:1]).all(-1)&q(ok).all(-1)&(q(Dp).max(-1)>.015);I,J=np.where(same);w=lambda i,j:i*n3+j;Fw=np.concatenate([np.stack([w(I,J),w(I+1,J),w(I+1,J+1)],1),np.stack([w(I,J),w(I+1,J+1),w(I,J+1)],1)]);Vw=np.stack([aa,bb,Wz],-1).reshape(-1,3);K.R.append(('spring',Vw,Fw,np.tile([0,0,1.],(len(Vw),1)),np.stack([np.clip(Dp,0,1).ravel(),np.clip(.5+.5*noise3(Vw,3.,2),0,1),np.full(len(Vw),.5),np.full(len(Vw),.5)],1)))
    for k in np.unique(O[:-1,:-1][same]): c=t['P'][k];p_=0
    dp=np.argwhere((t['dep']>.10)&(t['S']<0))[::23]
    for i,j in dp: K.block(a[i,j],b[i,j],.02)
    q8=8;fa,fb,fz,fs=[M[::q8,::q8] for M in(a,b,np.maximum(z,t['wl']-.02),t['S'])];n8=fa.shape[1];Ia,Ja=np.where((fs[:-1,:-1]<.2)&(fs[1:,1:]<.2)&(fs[1:,:-1]<.2)&(fs[:-1,1:]<.2));vv=lambda i,j:i*n8+j;K.add((np.stack([fa,fb,fz+.12],-1).reshape(-1,3),np.concatenate([np.stack([vv(Ia,Ja),vv(Ia+1,Ja),vv(Ia+1,Ja+1)],1),np.stack([vv(Ia,Ja),vv(Ia+1,Ja+1),vv(Ia,Ja+1)],1)])),(.62,.62,.57),far='only')   # 멀리서 보이는 단구
    print('단구',len(F),'못 물',len(Fw),'못 수',len(np.unique(O[:-1,:-1][same])))
    # ================= 개울과 물구멍의 물줄기
    A,B=np.meshgrid(np.arange(-9,106.41,.4),np.arange(44,108,.4),indexing='ij');x,y=A.ravel(),B.ravel();d,k=RV.query(np.stack([x,y],1));z=RA[k,2]-.10;dep=z-hh(x,y);u=((d<2.6)&(dep>-.45)).reshape(A.shape);I,J=np.where(u[:-1,:-1]&u[1:,:-1]&u[1:,1:]&u[:-1,1:]);n1=A.shape[1];v=lambda i,j:i*n1+j;F=np.concatenate([np.stack([v(I,J),v(I+1,J),v(I+1,J+1)],1),np.stack([v(I,J),v(I+1,J+1),v(I,J+1)],1)]);fl=RT_[k]*np.clip(1-d/2.8,0,1)[:,None]*np.clip(.35+SL[k]*2.2,0,1)[:,None]
    fo=np.clip(SL[k]*1.9-.10,0,.6)+1.0*np.exp(-((x-21.6)**2+(y-93)**2)/1.0);K.R.append(('brook',np.stack([x,y,z],1),F,np.tile([0,0,1.],(len(x),1)),np.stack([np.clip(dep/2,0,1),np.clip(fo,0,1),fl[:,0]*.5+.5,fl[:,1]*.5+.5],1)))
    for k,(w0,w1,lf) in enumerate(((.95,1.35,0),(.62,.95,.10),(.30,.6,.20))): K.R.append(('fall',*sheetfall((22.5,93.35,81.5),(-.95,-.25),.42,13.4,w0,w1,18,k,40+k,lf)))
    # ================= 식물: 온천 둘레와 협곡으로 내려가는 길
    def seat(kind,x,y,z,s,nr=(0,0,1),yaw=None): K.I.append((kind,x,y,z,s,g.uniform(0,6.283) if yaw is None else yaw,*nr))
    n=0
    for _ in range(26000):
        x=g.uniform(68,107);y=g.uniform(46,96);d=WT.query([x,y])[0];rd=RV.query([x,y])[0]
        if d<1.0 or rd<1.5 or d>20: continue
        sd=float(tsam('S',x,y,cval=9.)[0]);warm=math.exp(-max(sd,0)/1.6)
        if sd<.25: continue
        p=.62*warm*ss(66,72,x)+.55*ss(86,102,x)*(.55+.8*float(noise3(np.array([[x,y,0.]]),4.,2)[0]))
        if g.random()>p*(1 if d<9 else .5): continue
        e=.5;nx,ny=h1(x-e,y)-h1(x+e,y),h1(x,y-e)-h1(x,y+e)
        if math.hypot(nx,ny)>.9: continue
        q=g.random();k='turf' if q<.44 else 'tuft' if q<.80 else 'grass' if q<.92 else 'fern' if warm>.4 or x>96 else 'flower' if q<.96 else 'turf';seat(k,x,y,h1(x,y)-.02,g.uniform(.55,1.05)*(.8 if k in('fern',) else 1),(nx,ny,1.));n+=1
        if n>2600: break
    print('식물',n)
    q=np.argwhere((t['dep']>.25)&(t['S']<-.5));q=q[g.permutation(len(q))[:46]];K.info['steam']=[[round(float(v),2) for v in(a[i,j],t['wl'][i,j],-b[i,j])] for i,j in q]
    K.info['beam']=[[round(float(v),3) for v in(p[0],p[2],-p[1])] for p in(BEAM0-_sn*.6,BEAM0+_sn*9.5)]
def walkmask(A,B,z):
    """걷는 격자에서 뺄 곳: 얼음벽, 개울, 못"""
    q=np.stack([A.ravel(),B.ravel()],1);rd=RV.query(q)[0].reshape(A.shape);ok=(rd>1.05)|(A>108);m=A<60;p=np.stack([A[m],B[m],z[m]+1.1],1);c=cave_d(p)<-.75;p[:,2]+=.75;c&=cave_d(p)<-.25;ok[m]&=c;S=tsam('S',A.ravel(),B.ravel(),cval=9.).reshape(A.shape);return ok&(S>-.12)
