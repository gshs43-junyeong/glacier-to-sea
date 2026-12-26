"""회색 단계의 빛: 정점마다 해 그림자와 주변 가림을 광선으로 잰다. 물체를 만든 뒤 구운 빛으로 바꾼다."""
import numpy as np
import bpy
from mathutils.bvhtree import BVHTree
from layout import *
def ss(a,b,v): t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
def sundir(x):
    a,b,c=[np.array(SUN[k])/np.linalg.norm(SUN[k]) for k in('ice','gorge','ruins')];p=ss(95,125,x)[:,None];q=ss(290,330,x)[:,None];s=(a*(1-p)+b*p)*(1-q)+c*q;return s/np.linalg.norm(s,axis=1,keepdims=True)
class Shade:
    def __init__(s,ALL,H,X,Y):
        V=[];F=[];o=0
        for K in ALL.values():
            for n,mat,v,f,c,far in K.L:
                if not far: V.append(v);F.append(f+o);o+=len(v)
        s.v=np.concatenate(V);s.f=np.concatenate(F);s.b=BVHTree.FromPolygons(s.v.tolist(),s.f.tolist());g=4;h=H[::g,::g];n=h.shape[1];i=(np.arange(h.shape[0]-1)[:,None]*n+np.arange(n-1)).ravel()
        s.g=BVHTree.FromPolygons(np.stack([X[::g,::g],Y[::g,::g],h-.12],-1).reshape(-1,3).tolist(),np.concatenate([np.stack([i,i+n,i+n+1],1),np.stack([i,i+n+1,i+1],1)]).tolist())
        r=np.random.default_rng(3);d=r.normal(size=(14,3));s.d=d/np.linalg.norm(d,axis=1,keepdims=True)
    def sun(s,P,N=None,ground=False):
        D=sundir(P[:,0]);O=P+D*.05+(N*.06 if N is not None else [0,0,.08]);o=np.ones(len(P));rc=s.b.ray_cast;rg=s.g.ray_cast
        for i,(a,d) in enumerate(zip(O.tolist(),D.tolist())):
            if rc(a,d,140)[0] is not None or ground and rg(a,d,200)[0] is not None:o[i]=0
        return o
    def ao(s,P,F,N=None,ground=False,rad=5.):
        if N is None:
            n=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);N=np.zeros_like(P)
            for k in range(3): np.add.at(N,F[:,k],n)
            N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
        o=np.zeros(len(P));rc=s.b.ray_cast;rg=s.g.ray_cast;near=np.array([True]*len(P))
        if not ground:  # 지형: 물체에서 먼 정점은 건너뛴다
            from scipy.spatial import cKDTree
            near=cKDTree(s.v).query(P,distance_upper_bound=rad)[0]<rad
        for i in np.where(near)[0]:
            a=(P[i]+N[i]*.05).tolist();c=0.
            for d in s.d:
                q=d+N[i]*1.02;q=q/np.linalg.norm(q);q=q.tolist();h=rc(a,q,rad)
                if h[0] is None and ground:h=rg(a,q,rad)
                if h[0] is not None:c+=1-h[3]/rad*.7
            o[i]=c/len(s.d)
        return np.clip(1-o*1.05,.08,1)
