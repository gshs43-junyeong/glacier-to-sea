"""tunnel_geo.py 가 만든 협곡 쪽 굴(tunnel.pkl)의 정점에 빛을 셈해 site/tn_in.png 로 묶는다. Cycles 를 쓰지 않는다.
빛의 근거: 협곡 돌문, 물받이 위 천장 틈, 둘째 굽이의 좁은 틈, 저수조, 그리고 그 빛을 받은 물받이와 젖은 바닥의 되비침. 곧은 빛은 그늘까지 재고 두 번 되튄 빛을 모은다.
여기서 어둠에 익은 눈의 밝기까지 정해 담는다(꼭짓점 셰이더는 풀기만 한다). lit 의 앞 네 비트는 바위 덩이마다 다른 돌빛."""
import bpy,os,math,time,pickle,numpy as np
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
import zpk
from tunnel_geo import HERE,at,fr,ALC,ALC2,S as SL,yawat
t0=time.time();D=pickle.load(open(HERE+'/tunnel.pkl','rb'));V,F,N,cav,uv,kd=D['inn'];tone=np.where(kd<=0,-kd,0);kind=np.maximum(kd,0);kind=np.where(kd<0,0,kind);N=N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-6);n=len(V);LU=np.array([.3,.55,.15]);info=D['info'];g=np.random.default_rng(3)
bv=BVHTree.FromPolygons(V.tolist(),F.tolist());rc=bv.ray_cast
def quad(c,u,v,k): a=(np.arange(k)+.5)/k*2-1;A,B=np.meshgrid(a,a);return np.asarray(c)+A.reshape(-1,1)*np.asarray(u)+B.reshape(-1,1)*np.asarray(v)
SE=34.2;ey=at(SE)[0];T1=np.array(info['top']);T2=np.array(info['top2']);P0=np.array(info['pool']);w1=.62;yw=yawat(ALC[0])
# (표본 자리, 넓이, 보는 쪽, 색, 어디까지)
LT=[('문',quad([202.9,70.05,26.9],[.72,.96,0],[0,0,1.1],3),6.0,np.array([.8,-.6,0]),np.array([.72,.88,1.08])*2.6,18),
 ('물받이 틈',quad([P0[0],P0[1],T1[2]-.35],[1.0*math.cos(yw),1.0*math.sin(yw),0],[-.25*math.sin(yw),.25*math.cos(yw),0],3),1.1,np.array([0,0,-1.]),np.array([.78,1.0,1.06])*46,16),
 ('둘째 틈',quad([T2[0],T2[1],T2[2]-.1],[.55,0,0],[0,.18,0],3),.5,np.array([0,0,-1.]),np.array([.95,1.,.90])*30,16),
 ('저수조',quad([ey[0],ey[1],ey[2]+1.7],[-.45*2.2,2.2,0],[0,0,1.6],3),12.,np.array([-.91,-.41,0]),np.array([.34,.55,.53])*1.4,15)]
def direct(P,Nn):
    E=np.zeros((len(P),3));B=np.zeros((len(P),3))
    for nm,Q,A,m,c,far in LT:
        for q in Q:
            d=q-P;r2=(d**2).sum(1);r=np.sqrt(r2);d/=r[:,None];f=np.maximum(-(d@m),0);cn=(d*Nn).sum(1);f=np.where(m[2]<-.5,f**1.2,f)*A/len(Q)/(math.pi*np.maximum(r2,.35));w=np.where((r<far)&(cn>-.5),f,0)*np.clip((far-r)/3,0,1);ix=np.where(w*c.max()>2e-4)[0];O=(P+Nn*.03)[ix].tolist();Dd=d[ix].tolist();R=(r[ix]-.12).tolist()
            vis=np.fromiter((rc(o,e,x)[0] is None for o,e,x in zip(O,Dd,R)),float,len(ix));E[ix]+=(w[ix]*vis*np.maximum(cn[ix],0))[:,None]*c;B[ix]+=d[ix]*(w[ix]*vis*(c@LU))[:,None]
    return E,B
E0,B0=direct(V,N);print('곧은 빛',round(time.time()-t0),'초',E0.mean(0).round(4),flush=True)
N=np.where(np.linalg.norm(N,axis=1,keepdims=True)<.5,[0,0,1.],N)
alb=np.where((kind==0)[:,None],[.30,.30,.29],[.34,.33,.30]);fi=F;cur=E0.copy();K=22
up=np.where(np.abs(N[:,2:])<.9,[[0,0,1.]],[[1.,0,0]]);tx=np.cross(up,N);tx/=np.linalg.norm(tx,axis=1,keepdims=True);ty=np.cross(N,tx);HF=np.zeros((K,n),np.int32)-1;DR=np.zeros((K,n,3),np.float32)
sub=np.arange(n);O=(V+N*.03).tolist()
for k in range(K):
    ph=(k*.618034+g.random(n))*2*math.pi;u=(k+g.random(n))/K;r=np.sqrt(u);d=tx*(r*np.cos(ph))[:,None]+ty*(r*np.sin(ph))[:,None]+N*np.sqrt(1-u)[:,None];DR[k]=d;HF[k]=np.fromiter(((h if h is not None else -1) for h in(rc(o,e,14.)[2] for o,e in zip(O,d.tolist()))),np.int32,n)
print('되튐 광선',round(time.time()-t0),'초',flush=True)
fa=(alb[F].mean(1));Eb=np.zeros((n,3));Bb=np.zeros((n,3))
for it in range(4):
    tot=E0+Eb;fe=tot[F].mean(1)*fa;Eb=np.zeros((n,3));Bb=np.zeros((n,3))
    for k in range(K): m=HF[k]>=0;x=np.where(m[:,None],fe[HF[k]],0);Eb+=x/K;Bb+=DR[k]*(x@LU)[:,None]/K
# 물의 되비침: 물받이의 물과, 틈 밑의 젖은 바닥이 벽을 아래에서 비춘다
RF=[(P0+[0,0,.05],np.array([.64,.90,.86])*.50,2.6),(np.array([*at(ALC2,.9)[0][:2],at(ALC2)[0][2]+.05]),np.array([.70,.85,.66])*.30,2.2),(np.array([*at(SE-3.,-1.4)[0][:2],at(SE-3.)[0][2]+.05]),np.array([.32,.56,.53])*.28,2.6)]
for p,c,rg in RF:
    d=p-V;r=np.linalg.norm(d,axis=1);d/=np.maximum(r,.05)[:,None];w=np.exp(-(r/rg)**1.6)*np.clip((V[:,2]-p[2])*2.5+.2,0,1);cn=np.clip((d*N).sum(1)*.8+.3,0,1);Eb+=(w*cn)[:,None]*c*.5;Bb+=d*(w*(c@LU)*.4)[:,None]
def smooth(a,r=.35,k=10): d,i=KD;w=np.exp(-(d[:,:k]/r)**2*2)*np.clip((N[i[:,:k]]*N[:,None]).sum(-1),0,1)**4;return (a[i[:,:k]]*w[...,None]).sum(1)/np.maximum(w.sum(1),1e-6)[:,None]
KD=cKDTree(V).query(V,k=16);E=smooth(E0,.22)+smooth(Eb,.45,16);B=smooth(B0,.3)+smooth(Bb,.45,16);l=np.maximum(E@LU,1e-5);lim=2.2*np.median(l[KD[1]],1)+.004;k=np.minimum(1,lim/l);E*=k[:,None];B*=k[:,None];l*=k   # 모서리 한 점에 새어 든 빛을 누른다
# 어둠에 익은 눈: 차이를 누르되 밝은 자리와 어두운 자리의 리듬은 남긴다
def eye(x): return 1.32*(x/.10)**.60/(1+x*1.5)+.115
s_=fr(V)[0];h=E/l[:,None];sat=np.clip(l/.004,0,1)[:,None];h=np.array([.94,1.,1.05])*(1-sat)+h*sat
fl_=np.where(kind==1,1.,np.where((kind==2)|(kind==3),np.interp(s_,[20,28],[.7,.15]),0.));i=cKDTree(V[::7]).query(V,k=60)[1];lm=np.exp(np.log(l[::7]+1e-4)[i].mean(1))   # 둘레의 고른 밝기. 그보다 밝고 어두운 차이를 키워 굴곡을 드러낸다
GS=lambda s:np.interp(s,[3.4,6,9,13,17,22,26,30,34],[1.,.68,.47,.37,.40,.52,.36,.19,.12])                # 문에서 멀어질수록, 큰 방에 다가갈수록 낮아진다
con=np.clip((l+1e-4)/lm,.22,4)**(.42*np.clip((s_-4)/6,0,1)*(1-.6*fl_));v=eye(l)*GS(s_)*con*(1+.55*fl_)+.05*fl_*np.clip((s_-8)/6,0,1);out=h*v[:,None]
# 큰 방의 빛: 빛기둥이 물에 부딪혀 어귀 오른쪽 앞에서 비스듬히 스민다. 그쪽을 보는 모서리와 젖은 바닥에만 걸린다
q_=np.zeros(n);kd_=np.zeros((n,3));ix=np.where(s_>20)[0]
for p in quad([245.,53.,22.6],[.9,1.6,0],[0,0,1.5],3):
    d=p-V[ix];r=np.linalg.norm(d,axis=1);d/=r[:,None];cn=(d*N[ix]).sum(1);w=np.where(kind[ix]==1,np.clip(cn*1.3+.10,0,1),np.clip(cn,0,1)**1.3);O_=(V[ix]+N[ix]*.03).tolist();vis=np.fromiter((c>0 and rc(o,e,float(x)-.1)[0] is None for o,e,x,c in zip(O_,d.tolist(),r,w)),float,len(ix));q_[ix]+=w*vis/9;kd_[ix]+=d*(w*vis/9)[:,None]
q_=smooth(q_[:,None],.16)[:,0]*np.exp(-np.maximum(SE+1-s_,0)/4.5);ky=np.array([.22,.72,.63])*(np.where(kind==0,.34,np.where(kind==1,.24,.13))*q_)[:,None];wk=(ky@LU)/np.maximum(ky@LU+out@LU,1e-5);out=out+ky
Bd=B/l[:,None]*(1-wk)[:,None]+kd_/np.maximum(np.linalg.norm(kd_,axis=1,keepdims=True),1e-6)*wk[:,None];ln=np.linalg.norm(Bd,axis=1,keepdims=True);Bd*=np.minimum(1,1.35/np.maximum(ln,1e-6))
for a in range(2,34,2): m=(s_>a)&(s_<a+2)&(kind==0);m2=(s_>a)&(s_<a+2)&(kind==1);print(a,'벽',np.percentile(l[m],[10,50,90]).round(4),'보이는 밝기',np.percentile((out@LU)[m],[10,50,90]).round(2),'바닥',np.median((out@LU)[m2]).round(2))
ms=[];col=np.concatenate([zpk.to3(Bd)/3+.5,np.clip(cav,0,1)[:,None]],1);lit=np.where(kind==0,np.round(tone*15)/255,kind/8);sf=s_[F].mean(1)
for k,(a,b) in enumerate(((-9,ALC[0]+4),(ALC[0]+4,99))): m=(sf>=a)&(sf<b);ms.append((f'in{k}','tn',zpk.mesh(V,F[m],N,uv=uv,col=col,lit=lit,irr=np.cbrt(np.clip(out/2.5,0,1)))))
print('꾸러미 KB',zpk.save(os.environ.get('OUT',HERE+'/site/')+'tn_in.png',ms,None,info)//1000,round(time.time()-t0),'초')
