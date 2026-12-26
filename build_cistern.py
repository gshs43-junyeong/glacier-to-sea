"""시범 저수조를 세계 좌표로 옮기고 양쪽 통로, 분수실(hall2.py 가 만든 hall2_ms.npz)과 뚫어 잇는다."""
import bpy,json,shutil,where,numpy as np
from mathutils.bvhtree import BVHTree
from build_ground import *
import hallgeo as HG,os
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
OUT=os.environ.get('OUT',os.path.dirname(os.path.abspath(__file__))+'/site/')
SL=where.SLICE+'site/';J=json.load(open(SL+'scene.json'));B=open(SL+'scene.bin','rb').read()
rd=lambda o,t,n:np.frombuffer(B,t,o[1],o[0]).reshape(-1,n)
def mv(p,d=False): q=np.stack([-p[:,2],p[:,1],p[:,0]],1).astype(float);return q if d else q+[CIS[0],CIS[2],-CIS[1]]
def get(k): e=J[k];return mv(rd(e['pos'],'<f4',3)),mv(rd(e['nor'],np.int8,4)[:,:3]/127,True),(rd(e['ext'],'<u2',2)/65535 if e['ex']==2 else rd(e['ext'],'<f4',3)),rd(e['idx'],'<u4',3).astype(np.int64)
rp,rn,ru,ri=get('rock');ri_=ri;sp,sn,su,si=get('stone');fp,fn,fc,fi=get('fern')
W=lambda p:np.stack([p[:,0],-p[:,2],p[:,1]],1) # three -> 세계
bvh=BVHTree.FromPolygons(rp.tolist(),ri.tolist())
def inside(p):  # 껍질 안쪽 깊이(+)
    o=np.empty(len(p))
    for k,q in enumerate(p): a,n,i,d=bvh.find_nearest(q.tolist());N=rn[ri[i]].mean(0);o[k]=np.dot(q-np.array(a),N)
    return o
print('법선 방향 확인(중앙은 +)',inside(np.array([[CIS[0]+10,21,-CIS[1]]])))
def axis_d(p,w,up): c=np.array(curve(p,.3))+[0,0,up];return cKDTree(c).query(w)[0]
tubes=[]
rc=W(rp[ri].mean(1));keep=np.ones(len(ri),bool)
for p,seed,edge,a in((IN,5,lambda x:x<234.4,.5),):
    V,F=tube(p,2.0,1.35,True,seed,ring=36);c=V[F].mean(1);d=inside(np.stack([c[:,0],c[:,2],-c[:,1]],1));k=np.array(curve(p,.3));fl=c[:,2]-k[cKDTree(k[:,:2]).query(c[:,:2])[1],2]<.12
    # 협곡 쪽 돌문 가까이서는 굴 벽을 문 안쪽 폭으로 오므려 밖으로 나오지 않게 한다
    if abs(V[:,0]-200.75).min()<3:
        s_=(V[:,0]-200.75)*.8-(V[:,1]-71.65)*.6;l_=(V[:,0]-200.75)*.6+(V[:,1]-71.65)*.8;k=np.clip((5.5-s_)/2.5,0,1)*(s_>-3)*(np.abs(l_)<6);n_=np.clip(l_,-1.62,1.62);V=V.copy();V[:,0]+=.6*(n_-l_)*k;V[:,1]+=.8*(n_-l_)*k;V[:,2]=np.where(k>0,V[:,2]+(np.minimum(V[:,2],26.25+2.75)-V[:,2])*k,V[:,2])
    F=F[((d<.25)|(fl&edge(c[:,0])))&(((c[:,0]-200.75)*.8-(c[:,1]-71.65)*.6>.45)|(c[:,0]>230))];tubes.append((V,F));dd=axis_d(p,rc,1.35);
# 유적 쪽: 큰 방 -> 분수실 -> 유적. 물길이 함께 간다(hallgeo.tube2)
import cutgeo as CG;TMP=where.tmp()
def cap(V,F,ring,c,n_,ax,top=0.):   # 굴이 방의 벽에 닿는 끝: 굴 벽과 문 사이의 틈을 바위로 막는다. 물길 자리는 비운다
    P=V[ring:ring+44];v=(P[:,:2]-c[:2])@n_;u=P[:,2]-c[2];t=np.arctan2((u-1.32)/1.04,v/1.18);iv=np.where(u>1.32,1.18*np.cos(t),np.sign(v)*1.18);iu=np.where(u>1.32,1.32+1.04*np.sin(t),u)
    # 홍예 위에서는 막는 바위를 굴 쪽으로 조금 내밀어, 바위 속에 묻혀 검게 구워진 뒷돌을 덮는다
    I=np.column_stack([c[:2]+iv[:,None]*n_,c[2]+iu])+np.c_[ax[None]*(.07-top*np.clip((iu-1.7)/.4,0,1))[:,None],np.zeros(44)];O=P-np.r_[ax*.01,0];b=len(V);M=5;k=np.arange(43);f=[]
    for m in range(M): a_=b+m*44+k;f+=[np.c_[a_,a_+1,a_+45],np.c_[a_,a_+45,a_+44]]
    f=np.concatenate(f);A=np.r_[V]+0;A=np.concatenate([A]+[O+(I-O)*m/M for m in range(M+1)])
    m=A[f].mean(1);v=(m[:,:2]-c[:2])@n_;u=m[:,2]-c[2];f=f[~((v<-1.30)&(u<np.where(v>-2.10,.32,.02)))];w=np.cross(A[f[:,1]]-A[f[:,0]],A[f[:,2]]-A[f[:,0]])[:,:2]@ax;f[w>0]=f[w>0][:,::-1];F=np.r_[F,f]
    # 문을 두른 돌의 뒤: 문설주와 홍예돌 사이의 실틈으로 바깥이 비치지 않게 한 겹 두른다
    q=np.radians(np.linspace(0,180,13));o=np.r_[[[1.47,-.42]],np.c_[1.47*np.cos(q),1.32+1.32*np.sin(q)],[[-1.47,.34]]];w=lambda v,u,d:np.r_[c[:2]+v*n_+ax*d,c[2]+u]
    for L in(o,np.array([[-1.36,-.42],[1.95,-.42]])):
        b=len(A);A=np.r_[A,[w(v,u,d) for v,u in L for d in(.02,.50 if len(L)>2 else 1.0)]];k=b+2*np.arange(len(L)-1);F=np.r_[F,np.c_[k,k+1,k+3],np.c_[k,k+3,k+2]]
    return A,F
NR=54;NW=44;V,F,_=HG.tube2('E',5);mc,mn,mt,K0=HG.mouth();c_,_,n2_,s2_=HG.frame(HG.PE,.28);c=V[F].mean(1);ring=F.min(1)//NR;wall=(F%NR<NW).all(1)
def near(P): return np.array([bvh.find_nearest((q[0],q[2],-q[1]))[3] for q in P.tolist()])
# 큰 방의 벽을 스치기만 하는 처음 몇 걸음은 굴 벽을 안으로 오므려, 벽을 파고드는 자리가 한쪽부터 서서히 시작되게 한다
i_=np.arange(len(V));j_=i_//NR;m_=(i_%NR<NW);o_=c_[j_]+[0,0,1.35];r_=V-o_;l_=np.linalg.norm(r_,axis=1);V=V-r_/l_[:,None]*(np.clip((7.2-s2_[j_])/2.6,0,1)*1.05*m_*np.clip((V[:,2]-c_[j_,2]-.12)/.5,0,1))[:,None]
h=CG.depth(W(rp)[ri],near,V,TMP)                        # 큰 방의 빈 곳 안으로 들어간 거리
tubes.append(cap(V,F[ring>=0],len(V)-NR,c_[-1],n2_[-1],HG.CE[1][-1]))   # 굴 전체. 아래에서 앞쪽을 다시 자른다
# 굴 벽: 큰 방 바위와 만나는 금에서 자른다. 돌 테두리(K0) 앞은 큰 방의 바위 재질로 그린다
VA,Fw=CG.clip(V,F[wall&(ring<K0)&(s2_[ring]>4.5)],h-.03)
v_=((c[:,:2]-HG.CE[0][(kk:=cKDTree(HG.CE[0][:,:2]).query(c[:,:2])[1]),:2])*HG.CE[2][kk]).sum(1);fl=~wall&(c[:,2]-HG.CE[0][kk,2]<.10)&(v_>-1.40)
fl_a=~wall&((h[F].max(1)<.05)|(fl&(c[:,0]>266.3))|(c[:,0]>272.2))
def ringcap(k,x,flip):   # 돌 테두리와 굴 벽 사이를 막는 한 겹
    P=V[k*NR:k*NR+NW];o=mc;v=(P[:,:2]-o[:2])@mn;u=P[:,2]-o[2];m=HG.MP;t=np.arctan2((u-m['sp'])/m['b'],(v-m['v0'])/m['a']);up=u>m['sp'];iv=np.where(up,m['v0']+(m['a']+.2)*np.cos(t),m['v0']+np.sign(v)*(m['a']+.2));iu=np.where(up,m['sp']+(m['b']+.2)*np.sin(t),u)
    I=np.column_stack([o[:2]+iv[:,None]*mn+mt*x,o[2]+iu]);k=np.arange(NW-1);f=np.r_[np.c_[k,k+1,NW+1+k],np.c_[k,NW+1+k,NW+k]];return np.r_[P,I],f[:,::-1] if flip else f
def join(L): b=0;A=[];B=[];[(A.append(v),B.append(f+sum(len(a) for a in A[:-1]))) for v,f in L];return np.concatenate(A),np.concatenate(B)
CV,CF=tubes[1];rest=CF[(CF>=len(V)).any(1)]              # 분수실 쪽 마개
A_,B_=ringcap(K0,.02,False);k_=[int(np.argmin(np.abs(HG.CE[3]-s))) for s in(12.35,13.4)]   # 물길 바깥 벽이 껍질과 스치는 자리의 뒤를 한 겹 막는다
P_=np.array([np.r_[HG.CE[0][k,:2]+HG.CE[2][k]*v,HG.CE[0][k,2]+u] for k in k_ for v,u in((-2.52,-.15),(-2.52,-1.2),(-1.9,-1.2))]);print('뒤판의 깊이(모두 - 라야 바위 속)',CG.depth(W(rp)[ri],near,P_,TMP).round(2));tubes[1]=join([(CV,np.r_[F[wall&(ring>=K0)],F[fl_a],rest]),(A_,B_),(P_,np.array([[0,1,4],[0,4,3],[1,2,5],[1,5,4]]))]);mouthV,mouthF=join([(VA,Fw),ringcap(K0,-.02,True)])
V,F,_=HG.tube2('W',8);tubes.append(cap(V,F,0,HG.CW[0][0],HG.CW[2][0],-HG.CW[1][0],.25))
# 껍질: 굴 단면 안에 든 바위를 같은 금에서 자른다.
V=tubes[1][0];w_=W(rp);cn=np.where((w_[:,0]>264)&(cKDTree(c_[:,:2]).query(w_[:,:2])[0]<4.2))[0];q=w_[cn];kk=cKDTree(HG.CE[0][:,:2]).query(q[:,:2])[1];sq=HG.CE[3][kk]+((q[:,:2]-HG.CE[0][kk,:2])*HG.CE[1][kk]).sum(1);k0=np.clip(np.searchsorted(s2_,sq)-1,0,len(s2_)-2);tt=np.clip((sq-s2_[k0])/(s2_[k0+1]-s2_[k0]),0,1)
f_=np.full(len(w_),9.);O_=np.r_[np.arange(NW),np.arange(NW,NR)]
def sec(k,p): Q=V[k*NR:(k+1)*NR];return CG.polydist(np.c_[(Q[:,:2]-c_[k,:2])@n2_[k],Q[:,2]-c_[k,2]],p)
for k in np.unique(k0):
    m=k0==k;r=q[m];o=c_[k]+(c_[k+1]-c_[k])*tt[m][:,None];nn=n2_[k]+(n2_[k+1]-n2_[k])*tt[m][:,None];p=np.c_[((r[:,:2]-o[:,:2])*nn).sum(1),r[:,2]-o[:,2]];f_[cn[m]]=sec(k,p)*(1-tt[m])+sec(k+1,p)*tt[m]-.07*((np.abs(p[:,0])<1.35)&(np.abs(p[:,1])<.3)&(r[:,0]>266.6))   # 길바닥 위로 실금처럼 남지 않게 조금 더 자른다
f_[cn]+=np.clip((5.2-sq)/.8,0,1)*2   # 굴 벽이 아직 큰 방 안에 있는 첫 다섯 걸음은 바위를 그대로 둔다
# 협곡 쪽: 굴(tunnel_geo)이 큰 방의 벽을 거의 곧게 뚫는 자리에 돌 테두리를 세운다. 껍질은 테두리 돌의 속에서 자르고, 굴의 기둥은 뷰어(tunnel.js)가 같은 자리에서 끊는다
import tunnel_geo as TG
PS,PW,PH,PB,PT_=33.62,1.60,1.28,1.24,.56    # 테두리의 가운데 s, 안쪽 반너비, 홍예가 시작되는 높이, 홍예 높이, 돌 두께
def prof(a,z0=-1.6): t=np.linspace(0,np.pi,25);return np.r_[np.c_[(PW+a)*np.cos(t),PH+(PB+a)*np.sin(t)],[[-(PW+a),z0],[PW+a,z0]]]
s_,l_p,z_p=TG.fr(w_[:,:2]);m=(s_>31.4)&(s_<35.2)&(np.abs(l_p)<5);f2_=np.full(len(w_),9.);f2_[m]=CG.polydist(prof(.24),np.c_[l_p,w_[:,2]-z_p][m]);f_=np.minimum(f_,f2_)
# 테두리 돌: 문설주 네 켜와 홍예돌 열셋. 켜마다 두께와 깊이를 조금씩 달리한다
g_=np.random.default_rng(12);RG=[];py=TG.yawat(PS);pc=TG.at(PS)[0];pt_=np.array([math.cos(py),math.sin(py)]);pn=np.array([-math.sin(py),math.cos(py)])
for sd in(-1,1):
    z_=-1.15;k=0
    while z_<PH-.02:
        q=min([.52,.60,.46,.56,.50][k%5],PH-z_);q=q if PH-z_-q>.2 else PH-z_;w=PT_+(.13 if (k+(sd>0))%2 else 0);d=.98+(.10 if k%2 else 0);RG.append(TG.bbox((*(pc[:2]+pn*sd*(PW+w/2)),pc[2]+z_+q/2),(d,w,q-.012),TG.rot(py+g_.normal(0,.008)),.035,.010,g_));z_+=q;k+=1
    RG.append(TG.bbox((*(pc[:2]+pn*sd*(PW+.27)),pc[2]+PH+.03),(1.16,.70,.17),TG.rot(py),.03,.008,g_))   # 홍예를 받는 턱돌
NV_=13
for k in range(NV_):
    an=np.pi*(k+.5)/NV_;key=k==NV_//2;th=PT_+(.10 if key else .0);a_,b_=PW+th/2-(.05 if key else 0),PB+th/2-(.05 if key else 0);tg=math.atan2(b_*math.cos(an),-a_*math.sin(an));L_=np.pi*math.hypot(a_*math.sin(an),b_*math.cos(an))/NV_
    RG.append(TG.bbox((*(pc[:2]+pn*math.cos(an)*a_),pc[2]+PH+.10+math.sin(an)*b_),(1.10 if key else .98+.05*(k%2),L_+.05,th),TG.rot(py+g_.normal(0,.006))@TG.rot(0,0,tg-np.pi),.028,.009,g_))
# 테두리 뒤, 굴의 기둥이 끊긴 자리를 메우는 막돌쌓기. 큰 방 벽보다 안쪽(s 가 작은 쪽)에만 둔다
for sd in(-1,1):
    z_=-1.0;k=0
    while z_<3.1:
        q=g_.uniform(.32,.50);h_=max(0,z_-PH-.10)/(PB+.16);u=(PW+.16)*math.sqrt(max(0,1-h_*h_));k+=1
        while u<3.3:
            w=g_.uniform(.40,.85);s1=(32.72 if sd<0 else 33.0)+g_.uniform(-.07,.05);c=TG.at(s1,sd*(u+w/2),z_+q/2)[0]
            RG.append(TG.bbox((c[0],c[1],pc[2]+z_+q/2),(.50,w-.02,q-.02),TG.rot(TG.yawat(s1)+g_.normal(0,.03),g_.normal(0,.02)),.05,.022,g_))
            u+=w
        z_+=q
gv,gf,gn=TG.cat(RG)[:3];gb=np.concatenate([np.full(len(q[0]),i) for i,q in enumerate(RG)])
# 껍질과 굴 벽 뒤를 두르는 바위 한 겹: 테두리 돌 속에서 시작해 큰 방의 벽 바로 뒤를 따라 밖으로 번진다
t_=np.linspace(-.35,np.pi+.35,40);sh=[]
for a in(.18,.45,.8,1.2,1.7):
    q=np.c_[(PW+a)*np.cos(t_),PH+(PB+a)*np.sin(t_)*(1+0*a)];lo=np.full(len(q),31.2);hi=np.full(len(q),35.);
    for _ in range(9):
        m_=(lo+hi)/2;X=np.array([TG.at(s1,l1,z1)[0] for s1,(l1,z1) in zip(m_,q)]);d=np.array([(lambda a_,n_,i_,d_:np.dot(np.array((x[0],x[2],-x[1]))-np.array(a_),rn[ri_[i_]].mean(0)))(*bvh.find_nearest((x[0],x[2],-x[1]))) for x in X]);o=d>-.10-.12*(a>.2);hi=np.where(o,m_,hi);lo=np.where(o,lo,m_)
    sh.append(np.array([TG.at(s1,l1,z1)[0] for s1,(l1,z1) in zip(np.minimum(lo,PS-(.40 if a<.3 else .54)),q)]))
bV=np.concatenate(sh);n_=len(t_);k=np.arange(n_-1);bF=np.concatenate([np.r_[np.c_[j*n_+k,j*n_+k+1,(j+1)*n_+k+1],np.c_[j*n_+k,(j+1)*n_+k+1,(j+1)*n_+k]] for j in range(4)])
A_,ri=CG.clip(np.c_[rp,rn,ru],ri[keep],-(f_+.02));keep=np.ones(1,bool);rp,rn,ru=A_[:,:3],A_[:,3:6],A_[:,6:8]
from PIL import Image
def skin(P):   # 가까운 껍질의 구운 빛(세제곱근)을 정점마다 옮기고 고르게 편다
    J_=get('rock');T_=np.asarray(Image.open(os.path.dirname(os.path.abspath(__file__))+'/site/cistern_rock_lm.webp').convert('RGB'),float)/255;H_=T_.shape[0];o=[]
    for x in P.tolist():
        a,n,i,d=bvh.find_nearest((x[0],x[2],-x[1]));t=J_[0][J_[3][i]];e=np.linalg.lstsq(np.c_[t[1]-t[0],t[2]-t[0]],np.array(a)-t[0],rcond=None)[0];g=J_[2][J_[3][i]];u=g[0]+(g[1]-g[0])*e[0]+(g[2]-g[0])*e[1];o.append(T_[min(int((1-u[1])*H_),H_-1),min(int(u[0]*T_.shape[1]),T_.shape[1]-1)])
    return np.array(o)
E_=skin(mouthV);t_=cKDTree(mouthV);nb_=t_.query(mouthV,k=24)[1]
for _ in range(3): E_=E_[nb_].mean(1)
bE=skin(bV)
bE=np.maximum(bE,.165*np.array([.92,1.,1.02]))   # 굴 쪽에서 보이는 뒤판이 새까맣지 않게
for _ in range(2): bE=bE[cKDTree(bV).query(bV,k=9)[1]].mean(1)
# 테두리의 빛: 큰 방 쪽은 둘레 바위의 빛, 굴 쪽은 그보다 어둡고 식은 빛. 세제곱근으로 담는다
hq=cKDTree(bV).query(gv,k=12)[1];hs=(gv[:,:2]-pc[:2])@pt_;e_=(bE[hq].mean(1)**3*10).mean(0)*2.6;L0=np.array([SKY[0],SKY[1],CIS[2]+3.])-gv;L0/=np.linalg.norm(L0,axis=1,keepdims=True);q_=gn[:,:2]@pt_
f=.30+.95*np.clip((gn*L0).sum(1),0,1)+.25*np.clip(gn[:,2],0,1);f*=np.clip(.68+.45*(hs/.5),.42,1.1);low_=np.clip((gv[:,2]-pc[2]+.6)/1.4,.45,1);gE=np.cbrt(np.clip(e_[None]*(f*low_)[:,None]+[.0012,.0020,.0022],0,None)/10);print('테두리 빛',e_.round(4),'돌',len(RG),'삼각형',len(gf))
print('껍질',len(ri),'굴 어귀',len(mouthF))
MAX=10.
def blocks(p,f,lab=None):   # 돌 하나하나: 제 틀에서의 자리(-1~1, 모서리까지의 거리를 셰이더가 셈한다)와 돌마다의 번호
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    u,v=np.unique(np.round(p,3),axis=0,return_inverse=True);v=v.ravel();t=v[f];n,l=connected_components(coo_matrix((np.ones(2*len(t)),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),(len(u),len(u))),directed=False)
    if lab is not None: n=lab.max()+1;l=np.zeros(len(u),int);l[v]=lab
    o=np.zeros((len(u),4));cr=np.cross(u[t[:,1]]-u[t[:,0]],u[t[:,2]]-u[t[:,0]]);A=np.linalg.norm(cr,axis=1);lt=l[t[:,0]];rnd=np.random.default_rng(5).random(n);oi=np.argsort(l,kind='stable');oe=np.split(oi,np.cumsum(np.bincount(l))[:-1]);ot=np.split(np.argsort(lt,kind='stable'),np.cumsum(np.bincount(lt,minlength=n))[:-1])
    for k in range(n):
        q=u[oe[k]];a=A[ot[k]];N_=cr[ot[k]]/np.maximum(a,1e-12)[:,None]
        if len(q)>60 and lab is None: x=np.array([[1,0,0],[0,1,0],[0,0,1.]])   # 기둥의 둥근 토막: 위아래만 모서리로 본다
        else:
            i=int(a.argmax());e0=N_[i];m=np.abs(N_@e0)<.2;j=np.where(m)[0][a[m].argmax()];e1=N_[j]-e0*(N_[j]@e0);e1/=np.linalg.norm(e1);x=np.stack([e0,e1,np.cross(e0,e1)])
        c=q@x.T;lo,hi=c.min(0),c.max(0);c=(c-(lo+hi)/2)/np.maximum((hi-lo)/2,1e-6)
        if len(q)>60 and lab is None: c[:,[0,2]]=0
        o[oe[k],:3]=c*.5+.5;o[oe[k],3]=rnd[k]
    print('돌',n);return o[v]
# 고사리의 잔잎마다 가운뎃줄에서 떨어진 정도(0 줄, 1 가장자리)를 색의 넷째 칸에 담는다
def rib():
    k=np.round(fp*1e4).astype(np.int64);u,v=np.unique(k,axis=0,return_inverse=True);v=v.ravel();a=v[fi[:,0]];l=connected_components(coo_matrix((np.ones(len(fi)*2),(np.r_[a,a],np.r_[v[fi[:,1]],v[fi[:,2]]])),shape=(len(u),)*2),directed=False)[1][v];n=l.max()+1;c=np.bincount(l,minlength=n);m=np.stack([np.bincount(l,fp[:,q],n)/c for q in range(3)],1)
    d=fp-m[l];r=(d**2).sum(1);o=np.lexsort((-r,l));e1=o[np.unique(l[o],return_index=True)[1]];r=((fp-fp[e1][l])**2).sum(1);o=np.lexsort((-r,l));e2=o[np.unique(l[o],return_index=True)[1]];x=fp[e2]-fp[e1];x/=np.maximum(np.linalg.norm(x,axis=1,keepdims=True),1e-9);d=fp-fp[e1][l];s=np.linalg.norm(d-(d*x[l]).sum(1,keepdims=True)*x[l],axis=1);w=np.zeros(n);np.maximum.at(w,l,s);return s/np.maximum(w[l],1e-6)
ms=[('rock','rock_lm',zpk.mesh(rp,ri,rn,uv=ru,y_up=True)),('stone','stone_lm',zpk.mesh(sp,si,sn,uv=su,col=blocks(sp,si),y_up=True)),('fern','fern',zpk.mesh(fp,fi,fn,col=np.pad(np.cbrt(np.clip(fc/MAX,0,1)),((0,0),(0,1)),constant_values=1)*np.c_[np.ones((len(fp),3)),rib()],y_up=True))]
q=np.load(os.path.dirname(os.path.abspath(__file__))+'/hall2_ms.npz')
def lvl(P):   # 가장 가까운 물의 높이: 젖은 띠와 물속 깊이
    V,F,_,K=HG.water();d,i=cKDTree(V[:,:2]).query(P[:,:2]);w=np.where(d<.62,V[i,2],-99.);w=np.where(np.hypot(P[:,0]-HG.CX,P[:,1]-HG.CY)<HG.POOL+.35,HG.W_POOL0,w);r=np.hypot(P[:,0]-HG.CX,P[:,1]-HG.CY);return np.where((r>4.9)&(P[:,2]>18.3),-99,w)
for n_,mt,u,i in(('hall','hall_lm',q['su'],q['si']),('hallrock','hallrock_lm',q['ru'],q['ri'])):
    P=u[:,:3].astype(float);w=P[:,2]-lvl(P);wet=np.where(w<50,np.clip(1-w/.30,0,1),0);dep=np.clip(-w,0,1)*(w<50);kd=u[:,9]>.5
    if n_=='hallrock':   # 문 앞 굴 속으로 나온 바위를 벽 두께 안으로 물린다
        for c0,n0,ax in((c_[-1],n2_[-1],HG.CE[1][-1]),(HG.CW[0][0],HG.CW[2][0],-HG.CW[1][0])): v=(P[:,:2]-c0[:2])@n0;a=(P[:,:2]-c0[:2])@ax;m=(np.abs(v)<3.4)&(a<.12)&(a>-1.5)&(P[:,2]>c0[2]-1.2);P[m,:2]+=ax*(.12-a[m])[:,None]
    r=np.hypot(P[:,0]-HG.CX,P[:,1]-HG.CY);pier=(r<1.1)&(P[:,2]>17)
    col=np.stack([wet,dep,u[:,8],np.where(kd,.5,np.where(pier,1.,0.))],1);f=i.reshape(-1,3);g=(kd[f[:,0]]) if n_=='hall' else np.zeros(len(f),bool)
    # 큰 조각은 나눠 화면 밖을 그리지 않게 한다: 방, 동쪽 굴, 서쪽 굴, 물막이
    x=P[f].mean(1);rr=np.hypot(x[:,0]-HG.CX,x[:,1]-HG.CY);part=np.where(g,3,np.where((rr>7.2)&(x[:,0]<284),1,np.where(rr>7.2,2,0)))
    for k_ in np.unique(part): ms.append((n_+['','E','W','gate'][k_],'hallgate_lm' if k_==3 else mt,zpk.mesh(P,f[part==k_],u[:,3:6].astype(float),uv=u[:,6:8].astype(float),col=col)))
ms.append(('mouth','mouth_rk',zpk.mesh(mouthV,mouthF,col=np.c_[E_,np.ones(len(E_))])))
to3_=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1)
ms.append(('ringrock','mouth_rk',zpk.mesh(bV,bF,col=np.c_[bE,np.ones(len(bE))])));ms.append(('ringstone','ring_st',zpk.mesh(gv,gf,gn,col=blocks(gv,gf,gb),irr=np.c_[gE,np.ones(len(gE))])))
V,F,T,K=HG.water();ms.append(('hallwater','hallwater',zpk.mesh(V,F,uv=T,col=K)))
ms+=[(f'tube{i}','tube',zpk.mesh(V,F)) for i,(V,F) in enumerate(tubes)]
# 걷는 바닥: 시범 뷰어의 규칙을 격자로 옮긴다
st=.25;x0,y0=228.,48.;A,Bb=np.meshgrid(np.arange(x0,275,st),np.arange(y0,74,st),indexing='ij');lx,ly=CIS[1]-Bb,A-CIS[0];z=np.full(A.shape,np.nan)
z[(lx>-8.3)&(lx<-5.7)&(ly>-16)&(ly<16.4)]=.45;z[(lx>-8.3)&(lx<7)&(ly>-16.4)&(ly<-14.6)]=.45;m=(lx>-1.6)&(lx<1.6)&(ly>-14.6)&(ly<-12.35);z[m]=.45-np.clip((ly[m]+14.4)*.7,0,1.45)
wk=merge([dict(x0=x0,y0=y0,st=st,z=z+CIS[2]),tubewalk(IN,1.15),tubewalk(HG.PE,1.12),tubewalk(HG.PW,1.12),HG.walk()])
w=np.array(J['worms'],float);w=mv(w).round(2).tolist();# 큰 방에서 굴로 몇 마리가 따라 나왔다. 멀어질수록 드물다
g_=np.random.default_rng(4);V=tubes[1][0];T_=[p for p in V if p[2]>20.6 and 267.5<p[0]<277.6 and g_.random()<.115*np.exp(-(p[0]-268)*.24)];w+=[[round(float(p[0]),2),round(float(p[2])-.05,2),round(float(-p[1]),2)] for p in T_];print('굴의 유충',len(T_))
s=mv(np.array([J['sun']]),True)[0].tolist()
n=zpk.save(OUT+'z_cistern.png',ms,wk,{'worms':w,'lmax':MAX,'sun':s,'hole':[SKY[0],CIS[2]+9.4,-SKY[1]],'wl':CIS[2],'water':[CIS[0],-CIS[1],44,24],'hall2':{'c':[HG.CX,HG.Z0,-HG.CY],'R':HG.R,'pool':HG.POOL,'w':[HG.W_IN,HG.W_RACE,HG.W_T2,HG.W_POOL0,HG.W_POOL1,HG.W_OUT],'gate':HG.AG,'end':HG.AR,'race':round(HG.RACE,3),'mark':HG.MARK,'door':[HG.AE,HG.AW],'in':HG.AI,'out':HG.AO,'mouth':[round(float(v),2) for v in(lambda c,n,t,k:(c[0],c[2],-c[1],t[0],-t[1]))(*HG.mouth())]}})
hx,hy=CIS[0]+J['hole'][1],CIS[1]-J['hole'][0];print('천창 위치',hx,hy,'꾸러미 MB',n/1e6,'삼각형',sum(m[2]['ni'] for m in ms)//3)
# 구운 빛 그림은 cislm.py, 질감 두 장은 cistex.py 가 만든다
