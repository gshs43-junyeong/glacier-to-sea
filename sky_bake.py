"""구름 하늘 site/sky_c.webp 를 굽는다. 층적운 층을 3차원 잡음으로 만들고 시선마다 따라가며 덮임, 낮은 해(유적)와 높은 해(협곡) 빛, 하늘빛을 재어
회색 판 네 장을 세로로 쌓는다(읽기는 site/sea.js). 가로 = 방위(서쪽이 촘촘), 세로 = 고도(수평선이 촘촘). 쓰기: python sky_bake.py [축소배율] [미리보기.png]"""
import numpy as np,sys,os,math
from multiprocessing import Pool
from scipy.ndimage import map_coordinates,gaussian_filter
from scipy.spatial import cKDTree
from layout import SUN
DV=int(sys.argv[1]) if len(sys.argv)>1 else 1;W,HH=2048//DV,576//DV
KA,PV=.6,.6                       # site/sea.js 의 cldUV 와 같은 값
Z0,Z1=1.75,2.75;EXT=11.           # 구름층 높이(km), 짙기(1/km)
unit=lambda v:np.array(v,float)/np.linalg.norm(v)
SR,SG=unit(SUN['ruins']),unit(SUN['gorge']);n3=96
def vol(k0,k1,p,seed):
    f=np.fft.fftfreq(n3,1/n3);k=np.sqrt(f[:,None,None]**2+f[None,:,None]**2+f[None,None]**2);a=np.where((k>=k0)&(k<=k1),np.maximum(k,1e-6)**-p,0);r=np.fft.ifftn(np.fft.fftn(np.random.default_rng(seed).normal(size=(n3,)*3))*a).real;return (r/r.std()).astype('f4')
def bill(n,seed):                  # 뭉게뭉게: 점까지 거리로 만든 둥근 덩이
    p=np.random.default_rng(seed).uniform(0,n3,(n,3));i=np.stack(np.meshgrid(*[np.arange(n3)]*3,indexing='ij'),-1).reshape(-1,3);d,_=cKDTree(p,boxsize=n3).query(i);return (1-d/(n3/n**(1/3)*.95)).reshape((n3,)*3).astype('f4')
def flat(seed):
    n=512;f=np.fft.fftfreq(n,1/n);k=np.hypot(f[:,None],f[None]*1.7);a=np.where((k>=2)&(k<=60),np.maximum(k,1e-6)**-1.75,0);r=np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed).normal(size=(n,n)))*a).real;return (r/r.std()).astype('f4')
F1=vol(2,14,1.9,3);B1=bill(230,4)*.62+bill(1500,5)*.28+bill(6500,6)*.14;F2=flat(12)
smp=lambda V,P,s:map_coordinates(V,[P[...,0]*n3/s,P[...,1]*n3/s,P[...,2]*n3/s],order=1,mode='grid-wrap',prefilter=False)
sm=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def cover(x,y):
    """자리마다 구름이 낄 만한 정도. 해 둘레는 비우고 수평선 위 띠는 두텁게 한다"""
    r=np.hypot(x,y)+1e-6;e=np.degrees(np.arctan2(2.1,r));a=np.degrees(np.arctan2(-y,x))   # a: 서쪽에서 북으로
    c=.50*map_coordinates(F2,[x*512/64,y*512/64],order=1,mode='grid-wrap')-.25
    g=lambda a0,e0,wa,we:np.exp(-((a-a0)/wa)**2-((e-e0)/we)**2)
    c+=.42*np.exp(-((e-7.5)/4.5)**2)-.25*sm(26,60,e)
    c+=.78*g(-22,19,18,6)+.62*g(38,15,14,4.5)+.55*g(2,8.6,17,2.2)+.35*g(-52,30,16,8)+.4*g(75,24,22,7)
    c-=1.1*g(7.4,14.4,8,3.6)+.9*g(20.6,25.5,10,5.5)+.6*g(8,21,14,4)
    return c
def dens(P,c,lod):
    z=(P[...,2]-Z0)/(Z1-Z0);top=np.clip(.35+.5*c,.25,1.)          # 두터운 곳일수록 높이 솟는다
    prof=sm(0,.10,z)*np.clip(1-(z/top)**2.2,0,1)
    b=smp(B1,P*[1,1,1.35],3.4);f=smp(F1,P,7.3)
    d=c+.34*f+(b-.42)*1.35-.35-(1-prof)*1.25
    if lod: d=d+(smp(B1,P*[1,1,1.2]+1.7,.95)-.42)*.42*np.clip(1.2-np.abs(d),0,1)
    return np.clip(d*1.7,0,1)*sm(0,.05,z)
# 해까지의 두께를 성긴 칸에 미리 재어 둔다
GN,GZ,GX=.22,12,62.
def lightvol(sun):
    a=np.arange(-GX,GX+.01,GN);X,Y,Z=np.meshgrid(a,a,Z0+(np.arange(GZ)+.5)/GZ*(Z1-Z0),indexing='ij');P=np.stack([X,Y,Z],-1).astype('f4');t=np.zeros(X.shape,'f4');st=.16
    for k in range(13):
        s=st*1.17**k;L=st*(1.17**k-1)/.17+.12;Q=P+sun.astype('f4')*L;m=(Q[...,2]<Z1);q=Q[m];t[m]+=dens(q,cover(q[:,0],q[:,1]),False)*s
    return t
def rows(a):
    j0,j1,LV=a;v=(np.arange(j0,j1)+.5)/HH;e=np.radians(90*v**(1/PV));u=(np.arange(W)+.5)/W*2*np.pi-np.pi;az=u.copy()
    for _ in range(30): az-=(az+KA*np.sin(az)-u)/(1+KA*np.cos(az))
    E,A=np.meshgrid(e,az,indexing='ij');D=np.stack([np.cos(E)*np.cos(A),-np.cos(E)*np.sin(A),np.sin(E)],-1).reshape(-1,3);n=len(D);T=np.ones(n);O=np.zeros((n,3));rg=np.random.default_rng(j0)
    # 지구가 둥글어 멀리서는 층이 낮아진다: 고도각을 조금 올려 같은 효과를 낸다
    sz=np.sqrt(D[:,2]**2+.0006);t0=Z0/sz;t1=np.minimum(Z1/sz,t0+16);N=64;ds=(t1-t0)/N;jit=rg.uniform(size=n)
    for k in range(N):
        act=np.where(T>.01)[0]
        if not len(act): break
        t=t0[act]+(k+jit[act])*ds[act];P=np.stack([D[act,0]*t,D[act,1]*t,sz[act]*t],-1);c=cover(P[:,0],P[:,1]);ok=(c>-.75)&(t<58);act=act[ok];P=P[ok];c=c[ok];t=t[ok]
        d=dens(P,c,True);h_=d>.002;act=act[h_];P=P[h_];c=c[h_];d=d[h_]
        if not len(act): continue
        al=1-np.exp(-d*EXT*ds[act]);z=(P[:,2]-Z0)/(Z1-Z0);L=[]
        for S_,V in zip((LR,LG),LV):
            tau=map_coordinates(V,[(P[:,0]+GX)/GN,(P[:,1]+GX)/GN,z*GZ-.5],order=1,mode='nearest')*.8
            for q,w in((.05,.07),(.13,.10)): p=P+S_*q;tau=tau+dens(p,c,True)*w*sm(Z1,Z1-.1,p[:,2])
            tau*=EXT;L.append(.50*np.exp(-tau)+.32*np.exp(-.32*tau)+.18*np.exp(-.09*tau))
        am=.42+.58*z*np.exp(-d*.5);w=T[act]*al;O[act]+=w[:,None]*np.stack([L[0],L[1],am],-1);T[act]*=1-al
    a=1-T;return np.concatenate([a[:,None],O/np.maximum(a,1e-3)[:,None]],1).reshape(j1-j0,W,4)
LR=unit([SR[0],SR[1],math.hypot(SR[0],SR[1])*math.tan(math.radians(7.5))]);LG=SG      # 낮은 해는 조금 더 낮춰 밑면까지 물들인다
if __name__=="__main__":
    import time;t=time.time()
    with Pool(2) as p: LV=p.map(lightvol,[LR,LG]);print('빛 칸 %.0f초'%(time.time()-t),flush=True)
    with Pool(3) as p: R=np.concatenate(p.map(rows,[(j,min(j+16,HH),LV) for j in range(0,HH,16)],chunksize=1))
    print('시선 %.0f초'%(time.time()-t),flush=True)
    a=R[...,0];wr=lambda x,s:gaussian_filter(x,(s,s),mode=('nearest','wrap'))
    m=np.maximum(a,1e-3);s=7/DV;out=[wr(a,.55)]          # 빈 곳에는 둘레의 빛을 번지게 해 가장자리에 어두운 테가 안 생기게 한다
    for k in(1,2,3): f=wr(R[...,k]*m,.7)/wr(m,.7);q=np.clip(wr(m,s)*40-.06,0,1);b=wr(R[...,k]*m,s)/wr(m,s)*q+(1-q)*wr(R[...,k]*m,s*5)/wr(m,s*5);w=np.clip(a*6,0,1);out.append(f*w+b*(1-w))
    P=np.concatenate(out,0);from PIL import Image
    im=Image.fromarray((np.clip(P,0,1)*255+.5).astype('u1'));o=os.path.join(os.path.dirname(os.path.abspath(__file__)),'site/sky_c.webp')
    if DV==1: im.convert('RGB').save(o,quality=88,method=6);print(os.path.getsize(o)//1000,'KB')
    print('덮임',a.mean().round(3),'%.0f초'%(time.time()-t))
    if len(sys.argv)>2: im.save(sys.argv[2])
