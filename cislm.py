"""큰 방의 구운 빛 다듬기. 굽기의 점 잡음이 예전에는 어두운 점으로 남아(밝은 점만 지웠다) 표범 무늬가 되었다.
다시 굽지 않고, 굽기의 원본(slice/rock.npy, stone.npy)을 같은 조각 안에서만 넓게 고른다. 햇빛의 가장자리는 먼저 고른 그림을 길잡이로 삼아 지킨다.
python cislm.py  ->  site/cistern_rock_lm.webp, site/cistern_stone_lm.webp, site/cistern_hall_lm.webp(원본은 hall2.py 가 남긴 hall2_lm.npy. hall2_pack.py 를 대신한다)"""
import numpy as np,os,sys,where
from PIL import Image
from scipy.ndimage import label
MAX=10.;SRC=where.SLICE;OUT=where.OUT
def run(n,r1,s1,r2,s2,tol,q,src=None,lift=0.):
    a=np.load(src or SRC+n+'.npy').astype(np.float32);m=a.min(2)>=0;a=np.maximum(a,0);L=label(m)[0].astype(np.int32);H=len(a)
    def conv(src,rad,sg,guide=None):
        num=np.zeros_like(src);den=np.zeros((H,H),np.float32)
        for y in range(-rad,rad+1):
            for x in range(-rad,rad+1):
                if x*x+y*y>rad*rad+1: continue
                A=(slice(max(0,y),H+min(0,y)),slice(max(0,x),H+min(0,x)));B=(slice(max(0,-y),H+min(0,-y)),slice(max(0,-x),H+min(0,-x)))
                w=(L[A]==L[B])*m[A]*np.float32(np.exp(-(x*x+y*y)/(2*sg*sg)))
                if guide is not None: w=w*np.exp(-((guide[A]-guide[B])/tol)**2)
                num[A]+=src[B]*w[...,None];den[A]+=w
        return np.where(den[...,None]>1e-6,num/np.maximum(den,1e-6)[...,None],src)
    # 아주 튀는 점만 누른다(둘레 평균의 여섯 배)
    p=conv(a,r1,s1);l=a.mean(2);pl=p.mean(2);k=np.minimum(1,(pl*6+.02)/np.maximum(l,1e-6));a=a*k[...,None]
    g=np.log(conv(a,r1,s1).mean(2)+.012);o=conv(a,r2,s2,g);o=conv(o,max(2,r2//3),s2/3,np.log(o.mean(2)+.012))
    o=o*(1+lift/(1+o.mean(2,keepdims=True)*14))   # 분수실만: 어두운 곳을 들어 올린다
    for _ in range(8):   # 빈 곳을 이웃 색으로 채운다
        num=np.zeros_like(o);den=np.zeros((H,H,1),np.float32)
        for y in(-1,0,1):
            for x in(-1,0,1): mm=np.roll(m,(y,x),(0,1))[...,None];num+=np.where(mm,np.roll(o,(y,x),(0,1)),0);den+=mm
        f=~m&(den[...,0]>0);o[f]=num[f]/den[f];m=m|f
    v=np.cbrt(np.clip(o/MAX,0,1))*255+np.random.default_rng(1).random(o.shape)-.5;im=Image.fromarray(np.clip(v[::-1],0,255).round().astype('u1'));f=OUT+f'cistern_{n}_lm.webp';im.save(f,quality=q,method=5);print(n,os.path.getsize(f)/1e6,'MB',flush=True)
if __name__=='__main__':
    W=sys.argv[1:] or ['rock','stone','hall']
    if 'rock' in W: run('rock',4,2.,9,4.,.55,95)
    if 'stone' in W: run('stone',4,2.2,8,4.,.75,95)
    if 'hall' in W: run('hall',4,2.,7,3.2,.6,93,os.path.dirname(os.path.abspath(__file__))+'/hall2_lm.npy',2.)
