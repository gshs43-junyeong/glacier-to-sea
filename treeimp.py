"""그림판 자료(treeshot.js bake 가 만든 imp.bin)를 site/tree_a.webp(색 제곱근+알파 2048x1536), tree_b.webp(법선 xy, 가림, 깊이 1024x768)로 묶는다"""
import os,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from treetex import OUT,TMP
W,H=128,256;a=np.fromfile(TMP+'imp.bin',np.uint8).reshape(-1,8,H,W,8).astype(float)/255;n=len(a);A=np.zeros((H*6,W*16,4));B=np.zeros((H*3,W*8,4))
def bleed(c,al):
    o=np.where(al>.02,c,0);k=(al>.02).astype(float)
    for s in(1,3,9,30,90): g=np.stack([gaussian_filter(c[...,i]*al[...,0],s) for i in range(c.shape[2])],-1);w=gaussian_filter(al[...,0],s)[...,None];m=(k<.5)&(w>1e-3);o=np.where(m,g/np.maximum(w,1e-5),o);k=np.where(m,1,k)
    return np.where(k>.5,o,.5)
for t in range(n):
    for v in range(8):
        q=a[t,v];al=q[...,7:];c=bleed(q[...,:7],al);x,y=(t%2*8+v)*W,t//2*H;A[y:y+H,x:x+W]=np.concatenate([c[...,:3],al],-1);w=al.reshape(H//2,2,W//2,2,1)+.02;B[y//2:y//2+H//2,x//2:x//2+W//2]=(c[...,3:].reshape(H//2,2,W//2,2,4)*w).sum((1,3))/w.sum((1,3))
u=lambda z:(z*255).clip(0,255).round().astype('u1');Image.fromarray(u(A),'RGBA').save(OUT+'tree_a.webp',quality=82,alpha_quality=80,exact=True,method=6);Image.fromarray(u(B),'RGBA').save(OUT+'tree_b.webp',quality=80,alpha_quality=60,exact=True,method=6)
Image.fromarray(u(A[...,:3]*A[...,3:]+.75*(1-A[...,3:]))).save(TMP+'imp.png');print([(f,os.path.getsize(OUT+f)//1000) for f in('tree_a.webp','tree_b.webp')])
