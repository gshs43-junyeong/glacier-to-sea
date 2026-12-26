"""식물 원본의 잎 카드(고사리, 덩굴, 넓은 잎, 풀, 풀꽃). 그림은 planttex.py 가 만든다: python planttex.py"""
import numpy as np
def strip(L,w,lean,bend,u0,u1,v0,v1,az,n=6,cup=.0,droop=0.):
    """휘어진 잎 카드. 뿌리는 원점"""
    t=np.linspace(0,1,n+1);a=lean+bend*t;dr=np.cumsum(np.sin(a))*L/n;dz=np.cumsum(np.cos(a))*L/n;dr=np.r_[0,dr[:-1]];dz=np.r_[0,dz[:-1]];V=[];UV=[];N=[];d=np.array([np.cos(az),np.sin(az)]);s=np.array([-d[1],d[0]])
    for k in range(n+1):
        for e in(-1,0,1): V.append([*(d*dr[k]+s*e*w/2),dz[k]+abs(e)*cup*w]);UV.append([u0+(u1-u0)*(e+1)/2,v0+(v1-v0)*t[k]]);N.append([*(-d*np.cos(a[k])+s*e*.5),np.sin(a[k])+.35])
    F=[];
    for k in range(n):
        for e in(0,1): i=k*3+e;F+=[[i,i+1,i+4],[i,i+4,i+3]]
    N=np.array(N);return np.array(V),np.array(F),N/np.linalg.norm(N,axis=1,keepdims=True),np.array(UV)
def fern(seed):
    g=np.random.default_rng(seed);L=[];m=g.integers(10,16)
    for k in range(m): c=g.integers(2);l=g.uniform(.65,1.1);L.append(strip(l,l*.36,g.uniform(.15,.6),g.uniform(.9,1.6),.25*c+.003,.25*c+.247,.01,.99,k*2.4+g.uniform(-.4,.4),6,.10))
    return mer(L)
def vine(seed):
    g=np.random.default_rng(seed);L=[]
    for k in range(3): V,F,N,UV=strip(g.uniform(1.,1.7),.62,np.pi*.93,.12,.503,.747,.99,.02,g.uniform(-.5,.5),5);V=V+[0.02+.05*k,g.uniform(-.35,.35),0];L.append((V,F,N,UV))
    return mer(L)
def broad(seed):
    g=np.random.default_rng(seed);L=[]
    for k in range(g.integers(5,9)):
        l=g.uniform(.18,.45);az=k*2.4+g.uniform(-.3,.3);h=g.uniform(.10,.38);V,F,N,UV=strip(l,l*1.05,1.15,.5,.755,.995,.505+.0,.995,az,3,.10);d=np.array([np.cos(az),np.sin(az)]);V=V+[*(d*h*.5),h];L.append((V,F,N,UV));S0=np.array([[*(d*.0),0],[*(d*h*.5),h],[*(d*h*.5+[.012,.012]),h],[.012,.012,0]]);L.append((S0,np.array([[0,1,2],[0,2,3]]),np.tile([0,0,1.],(4,1)),np.tile([.875,.70],(4,1))))
    return mer(L)
def flower(seed):
    g=np.random.default_rng(seed);return mer([strip(.42*g.uniform(.8,1.2),.30,g.uniform(.0,.25),.2,.755,.995,.01,.49,az,2) for az in(.2,1.8,3.9)])
def grass(seed,n=15,wide=1.):
    """풀 한 포기: 잎을 형상으로 만든다"""
    g=np.random.default_rng(seed);V=[];F=[];N=[];U=[]
    for k in range(n):
        a=g.uniform(0,6.3);r=.11*np.sqrt(g.random());h=g.uniform(.14,.46);b=g.uniform(.15,1.05)*h;w=g.uniform(.006,.011)*wide;c,s=np.cos(a),np.sin(a);p=np.array([r*np.cos(k),r*np.sin(k),-.02]);i=len(V);t=g.random()
        for q,ww in((0,1),(.55,.8),(1,0)):
            x=p+[c*b*q*q,s*b*q*q,h*(q-.12*q*q)]
            for e in((-1,1) if ww else (0,)): V.append(x+np.array([-s,c,0])*w*ww*e);N.append([-c*.6*(1-q),-s*.6*(1-q),1]);U.append([t,q])
        F+=[[i,i+1,i+3],[i,i+3,i+2],[i+2,i+3,i+4]]
    N=np.array(N);return np.array(V),np.array(F),N/np.linalg.norm(N,axis=1,keepdims=True),np.array(U)
def mer(L):
    o=0;R=[[],[],[],[]]
    for v,f,n,u in L: R[0].append(v);R[1].append(f+o);R[2].append(n);R[3].append(u);o+=len(v)
    return tuple(np.concatenate(r) for r in R)
if __name__=="__main__": print({f.__name__:len(f(1)[1]) for f in(fern,vine,broad,flower,grass)})
