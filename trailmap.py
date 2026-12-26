"""샛길 둘레의 걷기 격자를 그림으로 본다"""
import pickle,where,numpy as np
from layout import *
from PIL import Image
D=pickle.load(open('gorge.pkl','rb'));w=D['walk'];z=w['z'];a,b,c,d=156,204,58,100;I=lambda x,y:(int((x-w['x0'])/w['st']),int((y-w['y0'])/w['st']))
i0,j0=I(a,c);i1,j1=I(b,d);s=z[i0:i1,j0:j1].T;im=np.zeros(s.shape+(3,),np.uint8);ok=np.isfinite(s);im[ok]=np.stack([np.clip((s[ok]-25)*15,40,230)]*3,-1).astype(np.uint8)
for n,p in((0,curve(trail,.2)),(1,curve(main,.2)),(2,curve(forest,.2))):
    for q in np.array(p):
        i,j=I(q[0],q[1])
        if i0<=i<i1 and j0<=j<j1: im[j-j0,i-i0]=[(255,60,60),(60,255,60),(60,160,255)][n]
P=np.array(curve(trail,.2));bad=[(round(q[0],1),round(q[1],1)) for q in P if not np.isfinite(z[I(q[0],q[1])])];print('막힌 샛길 점',len(bad),bad[::3])
Image.fromarray(im).resize((im.shape[1]*6,im.shape[0]*6),0).save(where.tmp()+'pp.png')
