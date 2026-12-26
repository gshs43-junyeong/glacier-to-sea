"""부품: 상자, 기둥, 바위, 아치, 나무, 물 띠. 모두 세계 좌표의 (정점, 삼각형)을 돌려준다."""
import numpy as np
R=np.random.default_rng(5)
def rot(yaw=0,pitch=0,roll=0):
    c,s=np.cos,np.sin;Z=np.array([[c(yaw),-s(yaw),0],[s(yaw),c(yaw),0],[0,0,1]]);Y=np.array([[c(pitch),0,s(pitch)],[0,1,0],[-s(pitch),0,c(pitch)]]);X=np.array([[1,0,0],[0,c(roll),-s(roll)],[0,s(roll),c(roll)]]);return Z@Y@X
_B=np.array([[x,y,z] for x in(-.5,.5) for y in(-.5,.5) for z in(-.5,.5)],float);_BF=np.array([[0,1,3],[0,3,2],[4,6,7],[4,7,5],[0,4,5],[0,5,1],[2,3,7],[2,7,6],[0,2,6],[0,6,4],[1,5,7],[1,7,3]])
def flat(V,F): return V[F].reshape(-1,3),np.arange(F.size).reshape(-1,3)   # 면마다 정점을 나눠 각진 음영
def box(c,size,yaw=0,pitch=0,roll=0): return flat((_B*size)@rot(yaw,pitch,roll).T+c,_BF)
def hexa(b,t):  # 아래 4점, 위 4점(반시계)
    V=np.concatenate([b,t]).astype(float);F=np.array([[0,2,1],[0,3,2],[4,5,6],[4,6,7]]+[q for i in range(4) for q in([i,(i+1)%4,4+(i+1)%4],[i,4+(i+1)%4,4+i])]);n=np.cross(V[F[2,1]]-V[F[2,0]],V[F[2,2]]-V[F[2,0]])[2];return flat(V,F if n>0 else F[:,::-1])
def prism(c,r,h,n=6,yaw=0,r2=None,tilt=(0,0),smooth=False):
    a=yaw+np.arange(n)*2*np.pi/n;r2=r if r2 is None else r2;b=np.stack([c[0]+r*np.cos(a),c[1]+r*np.sin(a),np.full(n,c[2])],1);t=np.stack([c[0]+r2*np.cos(a),c[1]+r2*np.sin(a),c[2]+h+tilt[0]*np.cos(a)*r2+tilt[1]*np.sin(a)*r2],1);V=np.concatenate([b,t]);i=np.arange(n);j=(i+1)%n
    side=np.concatenate([np.stack([i,j,j+n],1),np.stack([i,j+n,i+n],1)]);cap=np.stack([np.full(n-2,n),n+1+np.arange(n-2),n+2+np.arange(n-2)],1);V2,F2=flat(V,cap)
    return join([(V,side) if smooth else flat(V,side),(V2,F2)])
def join(L):
    o=0;V=[];F=[]
    for v,f in L: V.append(v);F.append(f+o);o+=len(v)
    return np.concatenate(V),np.concatenate(F)
def _ico(k):
    t=(1+5**.5)/2;V=np.array([[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]],float);F=np.array([[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]])
    for _ in range(k):
        P=V[F];m=np.stack([P[:,0]+P[:,1],P[:,1]+P[:,2],P[:,2]+P[:,0]],1)/2;T=np.concatenate([np.stack(q,1) for q in((P[:,0],m[:,0],m[:,2]),(P[:,1],m[:,1],m[:,0]),(P[:,2],m[:,2],m[:,1]),(m[:,0],m[:,1],m[:,2]))]).reshape(-1,3);T/=np.linalg.norm(T,axis=1,keepdims=True);V,i=np.unique(T.round(6),axis=0,return_inverse=True);F=i.reshape(-1,3)
    return V/np.linalg.norm(V,axis=1,keepdims=True),F
ICO={k:_ico(k) for k in(1,2,3,4)}
def rock(c,r,seed,squash=.75,k=2):
    """무작위 평면으로 깎은 바위. 씨앗마다 모양이 다르다"""
    g=np.random.default_rng(seed);V,F=ICO[k];V=V*[1,g.uniform(.65,1),squash]
    for _ in range(11): n=g.normal(size=3);n/=np.linalg.norm(n);d=g.uniform(.45,.8);e=np.maximum(V@n-d,0);V=V-np.outer(e,n)
    V=V@rot(g.uniform(0,6.3),g.uniform(-.3,.3),g.uniform(-.3,.3)).T;return flat(V*r+c,F) if k<3 else (V*r+c,F)
def archspan(a,b,ztop,zs,w,rise=None,n=10,thick=.5):
    """a,b: 양 끝 (x,y). 아래가 아치로 파인 벽"""
    a,b=np.array(a,float),np.array(b,float);l=np.linalg.norm(b-a);t=(b-a)/l;s=np.array([-t[1],t[0]])*w/2;rise=min(l/2,ztop-zs-thick) if rise is None else rise;L=[]
    q=.5-.5*np.cos(np.linspace(0,np.pi,n+1));z=zs+rise*np.sqrt(np.maximum(1-(2*q-1)**2,0))
    for k in range(n):
        p0,p1=a+(b-a)*q[k],a+(b-a)*q[k+1];z0,z1=z[k],z[k+1];B=[(*(p0-s),z0),(*(p1-s),z1),(*(p1+s),z1),(*(p0+s),z0)];T=[(x,y,ztop) for x,y,_ in B];L.append(hexa(np.array(B),np.array(T)))
    return join(L)
def ribbon(p,w,step=1.,sub=4,lift=0):
    """물 띠. 정점, 삼각형, uv(가로 0~1, 세로 거리/200)"""
    p=np.array(p,float);t=np.gradient(p[:,:2],axis=0);t/=np.maximum(np.linalg.norm(t,axis=1,keepdims=True),1e-6);n=np.stack([-t[:,1],t[:,0]],1);d=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]);w=np.broadcast_to(w,len(p));u=np.linspace(0,1,sub+1)
    V=np.concatenate([np.stack([p[:,0]+n[:,0]*(q-.5)*w,p[:,1]+n[:,1]*(q-.5)*w,p[:,2]+lift],1)[:,None] for q in u],1).reshape(-1,3);UV=np.stack([np.tile(u,len(p)),np.repeat(d/200,sub+1)],1);i=np.arange(len(p)-1)[:,None]*(sub+1)+np.arange(sub);F=np.concatenate([np.stack([i,i+1,i+sub+2],-1).reshape(-1,3),np.stack([i,i+sub+2,i+sub+1],-1).reshape(-1,3)])
    m=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);return V,(F if m[:,2].sum()>=0 else F[:,::-1]),UV
def disc(c,r,n=36,seed=0):
    g=np.random.default_rng(seed);a=np.arange(n)*2*np.pi/n;ph=g.uniform(0,6.3,3);rr=r*(1+.07*np.sin(2*a+ph[0])+.05*np.sin(3*a+ph[1])+.03*np.sin(5*a+ph[2]));V=np.concatenate([[c],np.stack([c[0]+rr*np.cos(a),c[1]+rr*np.sin(a),np.full(n,c[2])],1)]);i=np.arange(n);F=np.stack([np.zeros(n,int),1+i,1+(i+1)%n],1);return V,F,np.stack([(V[:,0]-c[0])/r*.5+.5,(V[:,1]-c[1])/r*.5+.5],1)*.9+.05
def tree(c,h,seed):
    """회색 단계의 나무: 줄기 하나와 잎 덩어리"""
    g=np.random.default_rng(seed);lean=g.normal(0,.05,2)*h;tr=prism(c-np.array([0,0,.3]),.035*h,h*.72,7,g.uniform(0,6),.014*h,smooth=True);tr[0][:,:2]+=lean*((tr[0][:,2:]-c[2])/h).clip(0,1);L=[]
    for k in range(g.integers(5,8)):
        a=g.uniform(0,6.3);q=g.uniform(.45,.95);r=h*g.uniform(.13,.21)*(1.25-q*.45);v,f=ICO[1];v=v*(1+.16*g.normal(size=(len(v),1)))*[r,r,r*.62];L.append((v+[c[0]+lean[0]*q+np.cos(a)*h*.17*(1.1-q),c[1]+lean[1]*q+np.sin(a)*h*.17*(1.1-q),c[2]+h*q],f))
    return tr,join(L)
