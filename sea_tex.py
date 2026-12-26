"""이어 붙는 무늬 그림 site/sea_t.webp (512² 회색 판 세 장을 세로로): 거품 그물, 뭉게 잡음(구름 가장자리·물결 세기), 새털구름 결. 모두 고르게 펴서 문턱값이 곧 넓이가 된다."""
import numpy as np,os
from scipy.ndimage import map_coordinates,gaussian_filter
from scipy.spatial import cKDTree
from PIL import Image
N=512;g=np.random.default_rng(8);yy,xx=np.meshgrid(np.arange(N),np.arange(N),indexing='ij')
eq=lambda a:(np.argsort(np.argsort(a.ravel(),kind='stable'),kind='stable').reshape(a.shape)+.5)/a.size
def fbm(k0,k1,p,seed):   # 주기 잡음: 진폭 k^-p
    f=np.fft.fftfreq(N,1/N);k=np.hypot(f[:,None],f[None]);a=np.where((k>=k0)&(k<=k1),np.maximum(k,1e-6)**-p,0);w=np.random.default_rng(seed).normal(size=(N,N));r=np.fft.ifft2(np.fft.fft2(w)*a).real;return r/r.std()
S=lambda a,dy,dx:map_coordinates(a,[yy+dy,xx+dx],order=1,mode='grid-wrap')
def cells(n,seed):       # 거품 방 가장자리: 둘째로 가까운 점과의 거리 차
    p=np.random.default_rng(seed).uniform(0,N,(n,2));T=cKDTree(p,boxsize=N);w=9*N/512
    q=np.stack([(yy+fbm(2,20,1.6,seed+1)*w)%N,(xx+fbm(2,20,1.6,seed+2)*w)%N],-1).reshape(-1,2);d,_=T.query(q,k=2);s=N/np.sqrt(n);return ((d[:,1]-d[:,0])/s).reshape(N,N)
a=np.exp(-cells(70,1)*5.5);b=np.exp(-cells(420,2)*4.5);c=np.exp(-cells(2600,3)*3.5);m=fbm(1,9,1.4,4)
foam=eq(a*.9+b*(.62+.25*np.tanh(m))+c*.36+fbm(2,60,1.1,5)*.10+m*.12)
bill=1-np.abs(fbm(3,90,1.35,7))/2.2;g_=eq(fbm(2,200,1.45,6)*.55+bill*.9)
# 새털구름: 흩어진 씨를 휘어진 바람결을 따라 한쪽으로 길게 끈다
src=np.maximum(fbm(6,150,.55,11)+fbm(2,8,1.2,12)*.9-.7,0);an=.30*fbm(1,3,1.6,13)+.12*fbm(3,9,1.5,14);dy,dx=np.sin(an),np.cos(an);py=np.zeros((N,N));px=np.zeros((N,N));o=np.zeros((N,N));W=0
for k in range(150):
    w=np.exp(-k/48.);o+=w*map_coordinates(src,[yy+py,xx+px],order=1,mode='grid-wrap');W+=w;uy=S(dy,py,px);ux=S(dx,py,px);py+=uy;px+=ux
ci=eq(gaussian_filter(o/W,.6,mode='wrap')+.02*fbm(8,200,.6,15))
P=[foam,g_,ci];out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'site/sea_t.webp');Image.fromarray((np.concatenate(P,0)*255).astype('u1')).convert('RGB').save(out,quality=88,method=6);print(os.path.getsize(out)//1000,'KB')
