"""저수조 전용 질감 2종: 깨진 바위(cis_r)와 다듬은 돌(cis_s). RG = 노멀, B = 높이(큰 얼룩을 뺀 것이라 멀리서 표범 무늬가 되지 않는다). 이어 붙는다.
python cistex.py [미리보기 폴더]"""
import numpy as np,os,sys
from scipy.spatial import cKDTree
from PIL import Image
N=1024;rg=np.random.default_rng(7);OUT=os.path.dirname(os.path.abspath(__file__))+'/site/'
fx=np.fft.fftfreq(N)*N;KX,KY=np.meshgrid(fx,fx);K=np.hypot(KX,KY);K[0,0]=1
def nz(a): return (a-a.mean())/a.std()
def fbm(b,lo=1,hi=1e9,ax=1.): k=np.hypot(KX*ax,KY);k[0,0]=1;return nz(np.fft.ifft2(np.fft.fft2(rg.normal(size=(N,N)))*np.where((k<lo)|(k>hi),0,k**-b)).real)
def low(a,c): return np.fft.ifft2(np.fft.fft2(a)*np.exp(-(K/c)**2)).real
yy,xx=(np.mgrid[0:N,0:N]+.5)/N
def chips(n,warp,tilt,sx=1.,k=5):
    """칸마다 기울기가 다른 면들의 윗면: 깨진 돌의 모서리와 면. 돌려주는 값 = 높이, 칸 사이 거리"""
    m=max(1,int(round(n*sx)));gx,gy=np.meshgrid(np.arange(n),np.arange(m));P=np.c_[(gx.ravel()+rg.random(n*m))/n,(gy.ravel()+rg.random(n*m))/m];c=len(P);G=rg.normal(size=(c,2))*tilt;H=rg.random(c)*.5
    Q=np.concatenate([P+[i,j] for i in(-1,0,1) for j in(-1,0,1)]);S=np.array([n,m]);X=np.c_[(xx+warp[0]).ravel(),(yy+warp[1]).ravel()];d,i=cKDTree(Q*S).query(X*S,k=k,workers=4);j=i%c
    v=H[j]+(G[j]*((X[:,None]-Q[i])*S)).sum(2)-d*.55;v.sort(1);return v[:,-1].reshape(N,N),(d[:,1]-d[:,0]).reshape(N,N)
def save(n,h,k,B,q):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k;l=np.sqrt(dx*dx+dy*dy+1);im=np.stack([-dx/l*.5+.5,-dy/l*.5+.5,np.clip(B,0,1)],2);im=Image.fromarray((im*255).round().astype('u1'));im.save(OUT+n+'.webp',quality=q,method=6);print(n,os.path.getsize(OUT+n+'.webp')/1e6,'MB  B',B.mean().round(3),B.std().round(3));return im
w=lambda a,b=1.7,lo=2:(fbm(b,lo)*a,fbm(b,lo)*a)
# ---------- 바위
a,ea=chips(5,w(.016),.50,1.7);b,eb=chips(14,w(.008),.52,1.6);c,ec=chips(44,w(.0030,1.6,6),.42,1.4)
bed=np.sin((yy*9+.55*fbm(2.0,1,40,.35))*2*np.pi);bed=np.tanh(bed*2.2)*(.5+.5*np.tanh(fbm(1.8,1,30)))   # 얇은 층의 턱
_,e1=chips(4,w(.045,1.6),0,1.3);_,e2=chips(11,w(.018,1.5),0,1.2);g1=np.clip(.6+.7*fbm(1.7,2,40),0,1);g2=np.clip(.5*fbm(1.5,3,60)-.1,0,1)
cr=np.exp(-(e1/.030)**2)*g1+.6*np.exp(-(e2/.045)**2)*g2;gr=fbm(1.15,30)
h=1.05*a+.46*b+.075*c+.045*bed+.0045*gr+.012*fbm(1.5,12)-.20*np.clip(cr,0,1)
B=.5+(h-low(h,3.2))*.72;B-=.10*np.clip(cr,0,1);R=save('cis_r',h,17.,B,88)
# ---------- 다듬은 돌: 고운 알갱이, 패인 구멍, 정 자국, 얇게 떨어져 나간 자리
p=fbm(1.0,26,260);pit=np.clip(p-1.75,0,None)**.8;p2=fbm(1.2,9,90);pit2=np.clip(p2-2.05,0,None)**.7;fl=fbm(1.75,3,220);flake=1/(1+np.exp(-(fl-.75)/.05))   # 떨어진 자리의 턱
t=np.zeros((N,N))
for k in range(2600):   # 정 자국: 자리마다 비슷한 쪽으로 난 짧은 홈
    cx,cy=rg.random(2);an=.55+.5*np.sin(cx*6.283+1)*np.cos(cy*6.283)+rg.normal()*.10;L=rg.uniform(10,26);W=rg.uniform(1.0,1.9);q=int(L+5);X=(np.arange(-q,q+1)+int(cx*N))%N;Y=(np.arange(-q,q+1)+int(cy*N))%N;u,v=np.meshgrid(np.arange(-q,q+1),np.arange(-q,q+1));s=u*np.cos(an)+v*np.sin(an);r=-u*np.sin(an)+v*np.cos(an)
    t[np.ix_(Y,X)]=np.maximum(t[np.ix_(Y,X)],np.exp(-(r/W)**2-(s/L)**4)*rg.uniform(.3,1))
_,e3=chips(3,w(.05,1.6),0);cr=np.exp(-(e3/.012)**2)*np.clip(fbm(1.7,2,40)-.35,0,1)
h=.017*fbm(1.05,40,300)+.030*fbm(1.5,10,60)-.20*pit-.26*pit2-.095*t*(1-flake)*np.clip(.65+.5*fbm(1.7,2,20),0,1)-.13*flake-.25*np.clip(cr,0,1)
B=.62+(h-low(h,7))*1.25;s=save('cis_s',h,8.,B,86)
if len(sys.argv)>1:
    m=Image.new('RGB',(2048,1024))
    for k,im in enumerate((R,s)):
        a=np.asarray(im,float)/255*2-1;z=np.sqrt(np.clip(1-a[...,0]**2-a[...,1]**2,0,1));l=np.clip(a[...,0]*-.5+a[...,1]*.5+z*.6,0,1)*(.35+.65*(a[...,2]*.5+.5));m.paste(Image.fromarray((np.clip(l,0,1)**.6*255).astype('u1')).convert('RGB'),(k*1024,0))
    m.save(sys.argv[1]+'/cistex.png')
