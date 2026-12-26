"""이어 붙는 암석 질감 2종. RG=노멀, B=높이 / 색상"""
import os,numpy as np
from PIL import Image
os.chdir(os.path.dirname(os.path.abspath(__file__)));os.makedirs('site',exist_ok=True);N=1024;rg=np.random.default_rng(3)
fx=np.fft.fftfreq(N)*N;K=np.hypot(*np.meshgrid(fx,fx));K[0,0]=1
def fbm(b,lo=1): 
    a=np.fft.ifft2(np.fft.fft2(rg.normal(size=(N,N)))*np.where(K<lo,0,K**-b)).real; return (a-a.mean())/a.std()
def nrm(h,k): 
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k;l=np.sqrt(dx*dx+dy*dy+1);return -dx/l,-dy/l
def save(n,h,k,c):
    a,b=nrm(h,k);h=np.clip(h*.18+.5,0,1);Image.fromarray((np.stack([a*.5+.5,b*.5+.5,h],2)*255).astype('u1')).save(f'site/{n}_n.webp',quality=90)
    Image.fromarray((np.clip(c,0,1)*255).astype('u1')).save(f'site/{n}_c.webp',quality=86)
r1,r2,r3=fbm(1.95,2),fbm(1.55,5),fbm(1.8,2)
cr=np.exp(-(fbm(1.6,3)/.045)**2)  # 갈라진 금
h=-np.abs(r1)*1.1+.55*r2-.9*cr
base=np.array([.40,.40,.39]);t=(h-h.mean())/h.std()
c=base*(1+.17*t[...,None])*(1+.12*r3[...,None]*np.array([1,.55,.1]));save('rock',h,3.2,c)
p=fbm(1.25,14);pit=np.clip(p-1.35,0,None)
h=.6*fbm(1.75,4)-1.2*pit+.07*fbm(1.0,60);t=(h-h.mean())/h.std();m=fbm(1.6,2)
c=np.array([.70,.655,.565])*(1+.075*t[...,None])*(1+.085*m[...,None]*np.array([.6,1,1.7]))-.16*pit[...,None];save('stone',h,2.0,c)
w=fbm(1.35,3);w=w+.5*fbm(1.2,8);a,b=nrm(w,4.5);Image.fromarray((np.stack([a*.5+.5,b*.5+.5,np.clip(w*.18+.5,0,1)],2)*255).astype('u1')).save('site/water_n.webp',quality=90)
