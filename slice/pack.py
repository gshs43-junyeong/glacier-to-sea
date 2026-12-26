"""굽은 빛: 튀는 점 제거 -> 섬 안에서만 부드럽게 -> 세제곱근 8비트로 저장"""
import numpy as np,json,os,sys
from PIL import Image
os.chdir(os.path.dirname(os.path.abspath(__file__)));MAX=10.
def sh(a,y,x): return np.roll(np.roll(a,y,0),x,1)
N8=[(y,x) for y in(-1,0,1) for x in(-1,0,1)]
for n in('rock','stone'):
    a=np.load(n+'.npy'); m=a.min(2)>=0; a=np.maximum(a,0); print(n,'채움',round(m.mean(),2))
    st=np.stack([np.where(sh(m,*o)[...,None],sh(a,*o),a) for o in N8]); med=np.median(st,0); lum=a.mean(2); ml=med.mean(2)
    bad=lum>ml*1.9+.02; a[bad]=med[bad]; print(n,'튀는 점',f'{bad.mean():.3%}'); del st
    for it,rad in enumerate((3,3,2) if n=='rock' else (3,2,2)):
        L=np.cbrt(a); num=np.zeros_like(a);den=np.zeros(a.shape[:2]+(1,),np.float32)
        for y in range(-rad,rad+1):
            for x in range(-rad,rad+1):
                b=sh(a,y,x);w=np.exp(-((np.cbrt(b)-L)**2).sum(2)/(2*(.045+.10*np.exp(-L.mean(2)*9))**2)-(x*x+y*y)/(2*rad))*sh(m,y,x);num+=b*w[...,None];den+=w[...,None]
        a=np.where(den>1e-4,num/np.maximum(den,1e-4),a).astype(np.float32)
    # 빈 곳을 이웃 색으로 채움
    for _ in range(8):
        e=~m
        if not e.any(): break
        num=sum(np.where(sh(m,*o)[...,None],sh(a,*o),0) for o in N8);den=sum(sh(m,*o).astype(np.float32) for o in N8);f=e&(den>0);a[f]=num[f]/den[f][:,None];m=m|f
    v=np.cbrt(np.clip(a/MAX,0,1))*255+np.random.default_rng(1).random(a.shape)-.5
    Image.fromarray(np.clip(v[::-1]*1.0,0,255).round().astype('u1')).save(f'site/{n}_lm.webp',quality=96,method=5)
h=json.load(open('site/scene.json'));h['lmax']=MAX;h['bytes']=os.path.getsize('site/scene.bin');json.dump(h,open('site/scene.json','w'))
print({f:round(os.path.getsize('site/'+f)/1e6,2) for f in os.listdir('site')})
