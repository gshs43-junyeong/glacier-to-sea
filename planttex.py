"""땅 식물 그림: 고사리 두 장, 늘어진 덩굴, 넓은 잎 두 장, 풀꽃. 잎 한 장씩 잎맥과 두께를 계산해 겹쳐 그린다. 외부 그림을 쓰지 않는다.
python planttex.py [칸 이름 ...]    결과: site/plants.webp (색 제곱근 + 알파 2048²), site/plants_n.webp (법선 xy, 빛이 새는 정도 1024²)
칸(텍스처 좌표, 아래가 뿌리): 고사리 u 0~.25, .25~.5 / 덩굴 .5~.75 (위에서 늘어짐) / 넓은 잎 .75~1 v .75~1 과 .5~.75 / 풀꽃 v 0~.5
그림의 한 점이 실제로 몇 mm 인지(칸마다 가로세로가 다르다)를 따져 그리므로 카드에 붙었을 때 잎이 찌그러지지 않는다."""
import sys,os,where,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'site/');TMP=where.tmp()+'bk/';os.makedirs(TMP,exist_ok=True)
N=2048;SS=2;rot=lambda d:np.array([-d[1],d[0]])
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
unit=lambda v:np.asarray(v,float)/max(np.hypot(*v),1e-9)
class Canvas:
    """실제 크기 wm x hm(m)를 w x h 점에 담는다. 가운데 아래가 원점, y 는 위로"""
    def __init__(s,w,h,wm,hm):
        s.w,s.h=w*SS,h*SS;s.sx,s.sy=wm/s.w,hm/s.h;s.wm,s.hm=wm,hm;s.C=np.zeros((s.h,s.w,3),np.float32);s.A=np.zeros((s.h,s.w),np.float32);s.N=np.zeros((s.h,s.w,2),np.float32);s.T=np.ones((s.h,s.w),np.float32)
    def box(s,lo,hi):
        i0,i1=int(np.floor((lo[0]+s.wm/2)/s.sx)),int(np.ceil((hi[0]+s.wm/2)/s.sx));j0,j1=int(np.floor(lo[1]/s.sy)),int(np.ceil(hi[1]/s.sy));i0,i1=max(i0,0),min(i1,s.w);j0,j1=max(j0,0),min(j1,s.h)
        if i1-i0<2 or j1-j0<2: return None
        x=(np.arange(i0,i1)+.5)*s.sx-s.wm/2;y=(np.arange(j0,j1)+.5)*s.sy;return np.s_[j0:j1,i0:i1],np.broadcast_to(x[None,:],(j1-j0,i1-i0)),np.broadcast_to(y[:,None],(j1-j0,i1-i0))
    def paint(s,sl,m,col,h=None,tilt=(0,0),t=.8,relief=1.):
        """m 덮는 곳, col 색(선형), h 높이(m), t 빛이 새는 정도"""
        if not m.any(): return
        n=np.zeros(m.shape+(2,),np.float32)
        if h is not None: gy,gx=np.gradient(h);n[...,0]=-gx/s.sx*relief;n[...,1]=-gy/s.sy*relief
        n+=np.asarray(tilt,np.float32);s.C[sl][m]=np.broadcast_to(col,m.shape+(3,))[m];s.N[sl][m]=n[m];o=s.A[sl][m];tt=np.broadcast_to(t,m.shape)[m];s.T[sl][m]=tt*np.where(o>.5,.42+.58*0,1.)*np.where(o>.5,s.T[sl][m]*.6+.4,1.);s.A[sl][m]=1
    def shade(s,sl,m,r,k,off=(0,0)):
        """위에 놓일 것의 그늘을 미리 아래에 드리운다"""
        g=gaussian_filter(m.astype(np.float32),(r/s.sy,r/s.sx));g=np.roll(g,(int(off[1]/s.sy),int(off[0]/s.sx)),(0,1));s.C[sl]*=(1-k*g)[...,None]
    def out(s):
        """줄이면서 알파로 고르게 섞고, 투명한 곳에 둘레 색을 번지게 한다"""
        f=lambda a:a.reshape(s.h//SS,SS,s.w//SS,SS,-1).mean((1,3));A=f(s.A[...,None]);w=np.maximum(A,1e-4);q=np.concatenate([f(s.C*s.A[...,None])/w,f(s.N*s.A[...,None])/w,f((s.T*s.A)[...,None])/w],-1);al=A[...,0];k=(al>.02).astype(np.float32);o=np.where(al[...,None]>.02,q,0)
        for r in(2,6,20,70):
            ga=gaussian_filter(al,r);g=np.stack([gaussian_filter(q[...,i]*al,r) for i in range(6)],-1)/np.maximum(ga,1e-5)[...,None];m=(k<.5)&(ga>1e-3);o[m]=g[m];k[m]=1
        o[k<.5]=[.05,.08,.025,0,0,.6];return np.concatenate([o,A],-1)[::-1]   # 위 행부터
def stroke(c,p,r0,r1,col,t=.12,round_=1.):
    """줄기. p 점들, 반지름 r0 -> r1"""
    p=np.asarray(p,float);n=len(p)-1;R=max(r0,r1);b=c.box(p.min(0)-R*1.5,p.max(0)+R*1.5)
    if b is None: return
    sl,x,y=b;D=np.full(x.shape,9.);S_=np.zeros(x.shape);r_=np.full(x.shape,R);l=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]
    for k in range(n):
        a,e=p[k],p[k+1]-p[k];L=max(e@e,1e-12);u=np.clip(((x-a[0])*e[0]+(y-a[1])*e[1])/L,0,1);dx,dy=x-a[0]-u*e[0],y-a[1]-u*e[1];d=np.hypot(dx,dy);m=d<D;D[m]=d[m];q=(l[k]+u*np.sqrt(L))/l[-1];r_[m]=(r0+(r1-r0)*q)[m];S_[m]=q[m]
    m=D<r_;e=np.clip(D/r_,0,1);h=np.sqrt(1-e*e*.96)*r_*round_;c.paint(sl,m,np.asarray(col)*(1.15-.55*e**3)[...,None],h,t=t,relief=.8)
def noise(x,y,f,seed):   # 부드러운 잡음 -1~1
    r=np.random.default_rng(seed);o=0
    for k in range(5): a=r.uniform(0,6.28);w=f*r.uniform(.6,1.6);o=o+np.sin(x*np.cos(a)*w+y*np.sin(a)*w+r.uniform(0,6.28)+1.7*np.sin(x*np.sin(a)*w*.6-y*np.cos(a)*w*.7+k))
    return o/3.2
def pinnule(c,b,d,L,W,col,g,lob=4,t=.85,tilt=(0,0),bend=0.,brown=0.):
    """고사리의 작은 잎조각: 톱니 가장자리, 가운데 맥, 곁맥"""
    d=unit(d);n=rot(d);q=c.box(np.minimum(b,b+d*L)-W*1.3,np.maximum(b,b+d*L)+W*1.3)
    if q is None: return
    sl,x,y=q;X,Y=x-b[0],y-b[1];u=(X*d[0]+Y*d[1])/L;v=(X*n[0]+Y*n[1])/W-bend*u*u;av=np.abs(v);uc=np.clip(u,0,1)
    pr=np.sin(np.pi*np.clip(uc*.72+.28,0,1))**.62*(1-.22*uc);z=(uc-.32*av)*lob;tz=np.abs(z-np.floor(z)-.5)*2;pr=pr*(1-.30*tz**2.5*sm(.05,.2,uc));m=(u>-.10)&(u<1)&(av<pr)
    mid=np.exp(-(av/.085)**2)*(1-.6*uc);sv=np.exp(-((1-tz)/.20)**2)*sm(.95,.3,av)*(1-.3*uc);h=(np.sqrt(np.clip(1-(av/1.15)**2,0,1))*.34-.13*mid+.07*(1-sv)-.05*np.exp(-((pr-av)/.12)**2))*W
    cc=np.asarray(col)*(.90+.22*uc)[...,None]*(1+.10*(1-tz)-.18*sm(.25,.0,uc))[...,None];cc=cc+np.array([.030,.036,.012])*(mid*.7+sv*.18)[...,None]
    if brown>0: e=sm(1-brown,1-brown+.25,uc+.2*av);cc=cc*(1-e)[...,None]+np.array([.115,.078,.036])*(.7+.6*tz)[...,None]*e[...,None]
    c.paint(sl,m,cc,h,tilt,t*(1-.45*mid-.22*sv)*(1-.12*(1-uc)))
def fern(kind,seed):
    c=Canvas(512,2048,.36*512/506,1.*2048/2007);g=np.random.default_rng(seed);y0=.0075;sway=g.uniform(-.012,.012)
    px=lambda t:sway*np.sin(t*3.1)+.0*t;R=lambda t:np.array([px(t),y0+t*.985])
    n=25 if kind==0 else 29;T=.105+.875*(np.linspace(0,1,n)**.93);order=np.argsort(-np.abs(T-.5)*0+g.random(n)*0+np.arange(n)*-1)   # 끝쪽을 먼저, 뿌리 쪽을 나중에(위에 얹힌다)
    miss=set(map(tuple,np.stack([g.integers(3,n,3),g.integers(0,2,3)],1)))
    for i in order:
        t=T[i];wd=.172*np.clip(np.sin(np.pi*np.clip(.16+.84*t,0,1))**(.80 if kind==0 else .62),0,1)*(1-.30*(1-t)**4)*(.40+.60*sm(1.03,.72,t));wd=max(wd,.006)
        for s in(-1,1):
            a=R(t+(.011 if s>0 else 0)*(1-t));L=wd*g.uniform(.90,1.04)*(g.uniform(.45,.7) if (i,(s+1)//2) in miss else 1);rise=.30+.55*t**2+g.normal(0,.05);d=unit([s,rise]);cur=(.10+g.normal(0,.05))*s;age=g.uniform(.80,1.16);pit=(1/n)*(.80 if kind==0 else .90)
            y=lambda q:a+d*L*q+rot(d)*cur*L*q*q
            hue=np.array([.050,.088,.024])*age*np.array([1+g.normal(.0,.09),1,1+g.normal(0,.10)]);hue=hue*(1-.0*t)+np.array([.022,.028,.002])*sm(.62,1.,t);lit=(g.normal(0,.10),g.normal(.0,.08))
            m=max(3,int(L/(.0092 if kind==0 else .0070)));tipb=g.random()<.045
            box=c.box(np.minimum(a,y(1))-pit*.9,np.maximum(a,y(1))+pit*.9)
            if box is not None and L>.03:   # 겹친 잎조각 밑의 그늘
                sl,x,yy=box;u=((x-a[0])*d[0]+(yy-a[1])*d[1])/L;v=np.abs((x-a[0])*-d[1]+(yy-a[1])*d[0]-cur*L*u*u);c.shade(sl,(u>0)&(u<1.02)&(v<pit*.46*(1-u*.75)),.0035,.66,(0,-.003))
            for k in range(m-1,-1,-1):
                q=(k+.45)/m;b=y(q);dl=unit(d*L+rot(d)*2*cur*L*q);pl=pit*.60*(1-q)**.50*(1-.10*np.exp(-q*12))*g.uniform(.90,1.08)+.0011
                for e in(-1,1):
                    if g.random()<.012: continue
                    an=np.radians((64 if kind==0 else 70)-20*q+g.normal(0,4))*e;dd=np.array([dl[0]*np.cos(an)-dl[1]*np.sin(an),dl[0]*np.sin(an)+dl[1]*np.cos(an)])
                    col=hue*g.uniform(.84,1.18)*(1+.14*e*s)*(.72+.28*sm(0,.22,q));br=0
                    if tipb and q>.62: br=.85
                    elif g.random()<.035: br=g.uniform(.2,.7)
                    pinnule(c,b,dd,pl,L/m*(.60 if kind==0 else .70),col,g,5 if kind==0 else 3,.90,(lit[0]+dd[0]*.10+g.normal(0,.05),lit[1]+dd[1]*.10+g.normal(0,.05)),-.10*e,br)
            stroke(c,[y(q) for q in np.linspace(0,.97,9)],.0013*(1-t*.6),.0004,(.085,.095,.034),.30)
    stroke(c,[R(t) for t in np.linspace(-.005,.985,50)],.0033,.0006,(.095,.080,.036),.10)
    for k in range(60):   # 잎자루의 갈색 비늘
        t=g.random()**2*.16;a=R(t);s=g.choice([-1,1]);stroke(c,[a,a+np.array([s*g.uniform(.003,.008),g.uniform(.001,.006)])],.0007,.0002,(.10,.055,.026),.2)
    return c.out()
def cells(x,y,n,seed,ax=1.):
    """그물맥: 이웃한 칸의 경계까지 거리와 칸 번호"""
    r=np.random.default_rng(seed);p=r.random((n,2))*[x.max()-x.min(),y.max()-y.min()]+[x.min(),y.min()];d,i=cKDTree(p).query(np.stack([x.ravel(),y.ravel()],1),k=2);return (d[:,1]-d[:,0]).reshape(x.shape),i[:,0].reshape(x.shape),p
def broad(kind,seed):
    """넓은 잎 한 장. 0: 심장꼴 손바닥맥  1: 달걀꼴 깃맥에 톱니"""
    c=Canvas(512,512,1.05*512/491,1.*512/502);sl,x,y=c.box((-1,-1),(2,2));x=x+0.;y=y-.012;g=np.random.default_rng(seed)
    wx,wy=x+noise(x,y,9,seed)*.012,y+noise(x,y,9,seed+1)*.012;e1,i1,_=cells(wx,wy,1500,seed);e2,i2,_=cells(wx*1.,wy,170,seed+5);rr=g.random(4000)
    if kind==0:
        o=np.array([0,.27]);X,Y=x-o[0],y-o[1];r=np.hypot(X,Y);a=np.arctan2(X,Y);aa=np.abs(a)   # 잎자루가 붙는 곳에서 손바닥처럼 갈라진다
        edge=np.interp(np.degrees(aa),[0,14,30,60,90,115,140,158,170,180],[.70,.665,.615,.535,.465,.415,.335,.255,.13,.05]);edge=edge*(1+.022*np.sin(a*13)+.016*np.abs(np.sin(a*31+.6)));sd=edge-r
        A0=np.radians([0,31,62,96,134]);dv=np.full(x.shape,9.);d2=dv.copy()
        for q in A0:
            b=aa-q*(1-.10*r/.6);d=np.abs(np.sin(b))*r+np.where(np.cos(b)<0,9,0);m=d<dv;d2=np.where(m,dv,np.minimum(d2,d));dv=np.where(m,d,dv)
        V1=np.exp(-(dv/(.0075*np.clip(1.15-r/.72,.1,1)))**2);z=(r*8.2-dv*8.5-dv*dv*16.+np.sin(a*3)*.25);tz=np.abs(z-np.floor(z)-.5)*2;V2=np.exp(-((1-tz)/.10)**2)*sm(.0,.03,dv)*sm(.0,.06,sd)*sm(.02,.12,r)*sm(.0,.40,(d2-dv)/np.maximum(d2,1e-3));side=X
    else:
        o=np.array([0,.0]);X,Y=x-.02*np.sin(y*3.),y;u=np.clip(Y,0,1);W=.395*np.sin(np.pi*np.clip(u/.985,0,1)**.74)**.95*(1.06-.18*u);z0=(Y-np.abs(X)*.62)*24;W=W*(1+.050*(np.abs(z0-np.floor(z0)-.5)*2-.5)*sm(.02,.2,u));sd=np.where((Y>0)&(Y<.985),W-np.abs(X),-1);dv=np.abs(X)
        V1=np.exp(-(dv/(.0085*np.clip(1.12-u,.12,1)))**2);z=(Y-np.abs(X)*(.72-.25*np.abs(X)/.4)-.25*X*X)*10.5+.12*np.sign(X);tz=np.abs(z-np.floor(z)-.5)*2;V2=np.exp(-((1-tz)/.085)**2)*sm(.0,.03,sd+.012)*sm(0,.02,dv);r=u;a=X;side=X
    m=sd>0;V3=np.exp(-(e2/.010)**2)*.8;V4=np.exp(-(e1/.0045)**2);bul=np.clip(1-(1-np.clip(1-(1-tz),0,1))**2,0,1)   # 맥 사이가 부풀어 오른다
    h=(-.0080*V1-.0036*V2-.0011*V3-.0005*V4+.0085*np.sqrt(np.clip(1-tz,0,1)+.02)*0+.0125*np.sqrt(np.clip(tz*0+(1-np.exp(-((1-tz)/.38)**2)),0,1))*sm(0,.05,dv)+.010*noise(x,y,14,seed+9)+.006*noise(x,y,33,seed+3))*sm(-.005,.06,sd)
    bl=noise(x,y,11,seed+2)*.5+noise(x,y,27,seed+4)*.35;base=np.array([.043,.080,.021]) if kind==0 else np.array([.052,.092,.021]);col=base*(1+.20*bl+.16*(rr[i2]-.5)+.13*(rr[i1+1000]-.5))[...,None]
    col=col*(1-.16*np.exp(-(tz-1)**2/.10)*(1-V2))[...,None];col=col+np.array([.052,.058,.022])*(V1*.95+V2*.52+V3*.13+V4*.06)[...,None];yl=sm(.55,1.1,bl+.35*(1-sm(0,.09,sd)))[...,None];col=col*(1-yl*.55)+np.array([.110,.112,.028])*yl*.55
    ed=np.exp(-(sd/.010)**2);col=col*(1-.42*ed)[...,None]+np.array([.075,.050,.022])*(.42*ed)[...,None]   # 가장자리가 얇게 마른다
    fx=noise(x,y,46,seed+8);sp=sm(1.12,1.24,fx+.25*bl);col=col*(1-sp*.8)[...,None]+np.array([.085,.060,.030])*(sp*.8)[...,None]
    t=np.clip(.95-.62*V1-.42*V2-.18*V3-.10*V4+.10*bl,0.05,1)*(1-.35*sp);S=c;S.paint(sl,m,col,h,(0,0),t,1.25)
    p=[(0,-.02),(0,.10),(0,o[1])] if kind==0 else [(0,-.02),(0,.03)];stroke(c,p,.0095,.0070,(.10,.115,.050),.25);return c.out()
def ivy(c,b,d,L,col,g,tilt):
    """담쟁이 잎: 세 갈래에서 다섯 갈래, 옅은 잎맥"""
    d=unit(d);n=rot(d);q=c.box(b-L*1.1,b+L*1.1)
    if q is None: return
    sl,x,y=q;X=((x-b[0])*n[0]+(y-b[1])*n[1])/L;Y=((x-b[0])*d[0]+(y-b[1])*d[1])/L-.22;r=np.hypot(X,Y);a=np.arctan2(X,Y);aa=np.abs(a);lb=np.zeros(x.shape);dv=np.full(x.shape,9.)
    for q_,w,R in((0,.86,.80),(1.02,.80,.62),(1.98,.86,.47)):
        lb=np.maximum(lb,R*np.exp(-((aa-q_)/w)**2*1.5));dv=np.minimum(dv,np.abs(np.sin(aa-q_))*r+np.where(np.cos(aa-q_)<0,9,0))
    lb=np.maximum(lb,.40*(1-.80*np.exp(-((np.pi-aa)/.35)**2)));m=r<lb
    c.shade(sl,m,.004,.62,(0,-.005));V=np.exp(-(dv/.026)**2)*(1-r*.7);z=r*7-dv*8;tz=np.abs(z-np.floor(z)-.5)*2;V2=np.exp(-((1-tz)/.2)**2)*.35*sm(0,.05,dv);h=(-.05*V-.02*V2+.10*np.sqrt(np.clip(1-(r/.85)**2,0,1))+.02*noise(X,Y,6,int(g.integers(99))))*L
    cc=np.asarray(col)*(1+.22*noise(X,Y,5,int(g.integers(99)))-.10*tz*0)[...,None]+np.array([.050,.060,.028])*(V*.8+V2*.55)[...,None];cc=cc*(1-.30*np.exp(-((lb-r)/.05)**2))[...,None];c.paint(sl,m,cc,h,tilt,.80*(1-.5*V-.25*V2))
def vine(seed):
    c=Canvas(512,2048,.62*512/500,1.35*2048/1987);g=np.random.default_rng(seed);H=c.hm*.992
    for back in(1,0):   # 뒤 가닥을 먼저 어둡게, 앞 가닥을 위에
        for st in range(3 if back else 5):
            x0=((st-1)*.19 if back else (st-2)*.112)+g.normal(0,.020)+(.05 if back else 0);L=H*(.30+.67*g.random()**.8)*(.75 if back else 1);ph=g.uniform(0,6);P=[(np.clip(x0+np.sin(t*6+ph)*.022+np.sin(t*15+ph*2)*.007,-.27,.27),H-L*t) for t in np.linspace(0,1,60)];stroke(c,P,.0030,.0011,np.array([.060,.045,.026])*(.6 if back else 1),.05);l=0
            n=int(L/.021);dk=.62 if back else 1.
            for i in range(n-1,-1,-1):
                t=i/n;p=np.array([np.interp(t*59,np.arange(60),[q[k] for q in P]) for k in(0,1)]);s=1 if i%2 else -1
                if i and g.random()<.20: continue
                q=.046*g.uniform(.62,1.22)*(1-.55*t**1.6);an=g.uniform(.25,1.25);d=np.array([s*np.sin(an),-np.cos(an)]);yg=sm(.72,1.,t);col=np.array([.046,.088,.027])*g.uniform(.66,1.40);col=col*(1-yg)+np.array([.085,.130,.034])*yg*g.uniform(.8,1.15)
                if g.random()<.035: col=np.array([.13,.085,.030])*g.uniform(.6,1.1)
                e=p+d*q*.42;stroke(c,[p,(p+e)/2+[0,.002],e],.0009,.0007,(.075,.070,.035),.2);ivy(c,e-d*q*.1,d+np.array([0,-.35]),q,col*dk,g,(g.normal(0,.22)+s*.10,g.normal(-.05,.20)))
    return c.out()
def flower(seed):
    c=Canvas(512,1024,.30*512/491,.42*1024/983);g=np.random.default_rng(seed)
    for k in range(16):   # 밑동의 가는 잎
        a=g.uniform(-.55,.55);L=g.uniform(.10,.21);b=np.array([g.normal(0,.012),.002]);p=[b+np.array([np.sin(a)*L*t+np.sign(a)*.05*t*t,L*t*(1-.25*t)]) for t in np.linspace(0,1,9)];stroke(c,p,.0036,.0004,np.array([.055,.092,.026])*g.uniform(.7,1.3),.7,.5)
    for k in range(9):
        X=(k-4)*.029;Y=.42*g.uniform(.54,.90);P=[np.array([(k-4)*.004+X*t**1.4,Y*t]) for t in np.linspace(0,1,12)];stroke(c,P,.0013,.0008,(.065,.095,.032),.4)
        for q in range(4): t=g.uniform(.15,.75);b=P[int(t*11)];s=g.choice([-1,1]);d=np.array([s,.7]);pinnule(c,b,d,g.uniform(.022,.040),.0055,np.array([.058,.096,.026])*g.uniform(.8,1.2),g,2,.85)
        top=P[-1]
        for q in range(7):   # 우산처럼 퍼진 작은 꽃
            a=(q-3)*.34+g.normal(0,.08);e=top+np.array([np.sin(a)*.020,np.cos(a)*.017])*g.uniform(.8,1.1);stroke(c,[top,e],.0006,.0005,(.075,.105,.040),.4);r=g.uniform(.0050,.0066);o=g.uniform(0,6);wh=np.array([.62,.63,.56])*g.uniform(.86,1.05)
            for w in range(5): f=o+w*1.2566;pinnule(c,e,(np.cos(f),np.sin(f)*.8),r,r*.42,wh*g.uniform(.88,1.05),g,1,.9,(np.cos(f)*.2,np.sin(f)*.2))
            stroke(c,[e-[.0004,0],e+[.0004,0]],.0013,.0013,(.42,.30,.05),.4)
    return c.out()
CELL={'fern0':(lambda:fern(0,3),0,0),'fern1':(lambda:fern(1,8),512,0),'vine':(lambda:vine(5),1024,0),'broad0':(lambda:broad(0,2),1536,0),'broad1':(lambda:broad(1,6),1536,512),'flower':(lambda:flower(4),1536,1024)}
def save(names):
    f=TMP+'plants.npy';A=np.load(f) if os.path.exists(f) else np.zeros((N,N,7),np.float32)
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(2) as ex:
        for k,q in zip(names,ex.map(run,names)): x,y=CELL[k][1:];A[y:y+q.shape[0],x:x+q.shape[1]]=q;print(k,'덮는 비율',round(float((q[...,6]>.42).mean()),3),'평균 색',np.round((q[...,:3]*q[...,6:]).sum((0,1))/q[...,6].sum(),4),flush=True)
    np.save(f,A);u=lambda v:(v*255).clip(0,255).round().astype('u1');Image.fromarray(np.concatenate([u(np.sqrt(A[...,:3].clip(0,1))),u(A[...,6:])],-1),'RGBA').save(OUT+'plants.webp',quality=88,alpha_quality=88,exact=True,method=6)
    w=A[...,6:]+.02;f=lambda a:a.reshape(N//2,2,N//2,2,-1).sum((1,3));q=f(A[...,3:6]*w)/f(w);l=np.sqrt(1+(q[...,:2]**2).sum(-1,keepdims=True));Image.fromarray(np.concatenate([u(q[...,:2]/l*.5+.5),u(q[...,2:])],-1),'RGB').save(OUT+'plants_n.webp',quality=88,method=6)
    v=np.sqrt(A[...,:3].clip(0,1))*A[...,6:]+.75*(1-A[...,6:]);Image.fromarray(u(v**.9)).save(TMP+'pl.png');print([(k,os.path.getsize(OUT+k)//1000) for k in('plants.webp','plants_n.webp')])
def run(k): return CELL[k][0]()
if __name__=='__main__': save(sys.argv[1:] or list(CELL))
