"""구운 빛 정리(시범 장면 pack.py 와 같은 방식): 튀는 점 -> 섬 안에서 고르기 -> 빈 곳 채우기 -> 세제곱근 8비트"""
import numpy as np,os
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__))+'/';OUT=os.environ.get('OUT',H+'site/');MAX=10.;GAIN=float(os.environ.get('GAIN','1'));LIFT=float(os.environ.get('LIFT','2.0'))
sh=lambda a,y,x:np.roll(np.roll(a,y,0),x,1);N8=[(y,x) for y in(-1,0,1) for x in(-1,0,1)]
a=np.load(H+'hall2_lm.npy');m=a.min(2)>=0;a=np.maximum(a,0)*GAIN;print('채움',round(m.mean(),2),'밝기 분위',np.percentile(a[m].mean(1),[5,25,50,75,95,99.5]).round(3))
st=np.stack([np.where(sh(m,*o)[...,None],sh(a,*o),a) for o in N8]);med=np.median(st,0);bad=a.mean(2)>med.mean(2)*1.8+.02;a[bad]=med[bad];del st
for rad in(3,3,2):
    L=np.cbrt(a);num=np.zeros_like(a);den=np.zeros(a.shape[:2]+(1,),np.float32)
    for y in range(-rad,rad+1):
        for x in range(-rad,rad+1): b=sh(a,y,x);w=np.exp(-((np.cbrt(b)-L)**2).sum(2)/(2*(.045+.10*np.exp(-L.mean(2)*9))**2)-(x*x+y*y)/(2*rad))*sh(m,y,x);num+=b*w[...,None];den+=w[...,None]
    a=np.where(den>1e-4,num/np.maximum(den,1e-4),a).astype(np.float32)
l=a.mean(2,keepdims=True);a=a*(1+LIFT/(1+l*14))   # 어두운 곳만 들어 올린다. 문 앞의 해 자리는 그대로다
for _ in range(6):
    e=~m
    if not e.any(): break
    num=sum(np.where(sh(m,*o)[...,None],sh(a,*o),0) for o in N8);den=sum(sh(m,*o).astype(np.float32) for o in N8);f=e&(den>0);a[f]=num[f]/den[f][:,None];m=m|f
a[~m]=a[m].mean(0);v=np.cbrt(np.clip(a/MAX,0,1))*255+np.random.default_rng(1).random(a.shape)-.5
Image.fromarray(np.clip(v[::-1],0,255).round().astype('u1')).save(OUT+'cistern_hall_lm.webp',quality=92,method=5);print('라이트맵 KB',os.path.getsize(OUT+'cistern_hall_lm.webp')//1000)
