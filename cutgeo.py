"""큰 방의 바위 껍질과 굴을 맞물리게 자른다: 안팎을 가르는 거리와, 그 거리가 0 인 곳을 따라 삼각형을 자르는 일. build_cistern.py 가 쓴다."""
import numpy as np,hashlib,os
def winding(T,P,ch=48):
    """닫힌 껍질 T(삼각형)가 점 P 를 감싼 정도. 안쪽이면 크기가 1 에 가깝다"""
    T=T.astype(np.float32);o=np.zeros(len(P))
    for i in range(0,len(P),ch):
        A=T[None]-P[i:i+ch,None,None].astype(np.float32);l=np.linalg.norm(A,axis=3);a,b,c=A[:,:,0],A[:,:,1],A[:,:,2]
        o[i:i+ch]=2*np.arctan2(np.einsum('ijk,ijk->ij',a,np.cross(b,c)),l.prod(2)+(a*b).sum(2)*l[:,:,2]+(b*c).sum(2)*l[:,:,0]+(a*c).sum(2)*l[:,:,1]).sum(1)/(4*np.pi)
    return o
def depth(T,near,P,tmp):
    """껍질 안쪽이 + 인 거리. near(P) 는 껍질까지의 거리. 셈이 길어 결과를 tmp 에 남겨 다시 쓴다"""
    f=tmp+'dep_'+hashlib.md5(np.round(P,3).tobytes()).hexdigest()[:10]+'.npy'
    if os.path.exists(f): return np.load(f)
    d=near(P)*np.where(np.abs(winding(T,P))>.5,1,-1);os.makedirs(tmp,exist_ok=True);np.save(f,d);return d
def clip(A,F,f):
    """정점마다의 값 f 가 0 보다 작은 쪽만 남긴다. A 는 정점의 모든 값(자리, 법선, uv)이고 자른 자리에서 함께 섞는다"""
    n=(f[F]<0).sum(1);G=[F[n==3]];new=[];b=len(A);E={}
    def cut(i,j):   # i 는 남는 쪽
        k=(i,j)
        if k not in E: t=f[i]/(f[i]-f[j]);E[k]=b+len(new);new.append(A[i]+(A[j]-A[i])*t)
        return E[k]
    o=[]
    for q in F[(n==1)|(n==2)]:
        s=f[q]<0;r=int(np.argmax(s)) if s.sum()==1 else int(np.argmin(s));a,p,c=(int(q[(r+k)%3]) for k in range(3))
        if s.sum()==1: o.append([a,cut(a,p),cut(a,c)])
        else: x,y=cut(p,a),cut(c,a);o+=[[x,p,c],[x,c,y]]
    return (np.vstack([A,np.array(new)]) if new else A),np.concatenate(G+([np.array(o)] if o else [])).astype(np.int64)
def polydist(Q,p):
    """점 p(n,2)에서 다각형 Q 까지의 거리. 안이 -"""
    a=Q[None];e=np.roll(Q,-1,0)[None]-a;w=p[:,None]-a;t=np.clip((w*e).sum(2)/np.maximum((e*e).sum(2),1e-12),0,1);d=np.sqrt((((w-e*t[...,None]))**2).sum(2)).min(1)
    y0,y1=a[...,1],a[...,1]+e[...,1];c=(y0<=p[:,None,1])!=(y1<=p[:,None,1]);x=a[...,0]+(p[:,None,1]-y0)/np.where(np.abs(e[...,1])<1e-12,1e-12,e[...,1])*e[...,0];ins=((x>p[:,None,0])&c).sum(1)%2==1;return np.where(ins,-d,d)
