"""얼음동굴과 온천 단구의 바탕 모양: 굴의 가운데 선과 너비, 바닥 높이, 빙하 윗면, 단구 비탈. terrain.py 와 ice.py 가 함께 쓴다."""
import numpy as np,math
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter,gaussian_filter1d
from layout import *
ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(v,float)-a)/(b-a),0,1))
ga=lambda x,c,s:np.exp(-((x-c)/s)**2)
_p=np.array(curve([(-6,101.4,70.3)]+[q for q in main if q[0]<=74],.25));_r=np.array(curve([q for q in river if q[0]<=76],.2));_r[:,2]=np.minimum.accumulate(_r[:,2])
_t=np.gradient(_p[:,:2],axis=0);_t=np.stack([gaussian_filter1d(_t[:,k],8,mode='nearest') for k in(0,1)],1);_t/=np.linalg.norm(_t,axis=1,keepdims=True);_n=np.stack([-_t[:,1],_t[:,0]],1)   # _n: 남쪽(개울 쪽)
_off=cKDTree(_r[:,:2]).query(_p[:,:2])[0];_off=gaussian_filter1d(_off,14,mode='nearest')
_l=2.5+.9*ga(_p[:,0],4,6)+.7*ga(_p[:,0],21,6);_s=1.75+.8*ga(_p[:,0],21.5,5)
CC=np.concatenate([_p[:,:2]+_n*((_off+_s-_l)/2)[:,None],_p[:,2:]],1)          # 굴 가운데 선 (x,y,길 높이)
CA=(_off+_s+_l)/2                                                              # 반너비
CH=5.3+2.6*ga(_p[:,0],21.5,6)+1.1*ga(_p[:,0],3,5)-1.0*ga(_p[:,0],31,4)+.5*ga(_p[:,0],41,4)+.5*ga(_p[:,0],58,5)   # 천장 높이
k_=(_p[:,0]<66);CC,CA,CH=CC[k_],CA[k_],CH[k_];CT=cKDTree(CC[:,:2]);PT=cKDTree(_p[:,:2]);RT=cKDTree(_r[:,:2])
MOULIN=np.array([(21.6,93.0,68.0),(21.6,93.1,74.0),(21.9,93.0,78.5),(22.7,92.4,83.0),(23.4,92.0,87.0),(23.6,92.0,100.)])   # 물이 떨어지는 수직 구멍
_sn=np.array(SUN['ice'],float);_sn/=np.linalg.norm(_sn);BEAM0=np.array([38.6,85.4,67.7]);BEAM=BEAM0+_sn*np.array([6.5,12.,24.])[:,None]   # 해가 들어오는 비스듬한 틈
FX=57.2                                                                        # 빙하 앞면
def floor_z(x,y):
    """굴 바닥: 길은 평평하고 개울 쪽으로 낮아진다"""
    q=np.stack([np.ravel(x),np.ravel(y)],1);d,i=PT.query(q);dr,j=RT.query(q);z=_p[i,2]+.10*np.clip(d-1.6,0,3)*(1-ss(1.5,3,dr)*0);w=1-ss(.75,2.5,dr);bed=_r[j,2]-.46+.22*np.clip(dr,0,1)**2;return (z*(1-w)+np.minimum(z,bed)*w).reshape(np.shape(x))
def slope_z(x,y):
    """바깥 비탈: 길 남쪽은 온천 언덕, 북쪽은 개울로 내려갔다가 건너편 기슭으로 오른다"""
    p=np.array(curve([q for q in main if 44<=q[0]<=114],.4));r=np.array(curve([q for q in river if 44<=q[0]<=124],.4));t=np.gradient(p[:,:2],axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True)
    q=np.stack([np.ravel(x),np.ravel(y)],1);T=cKDTree(p[:,:2]);d,i=T.query(q,k=24);w=1/(d+.6)**2;w/=w.sum(1,keepdims=True);zp=(p[i,2]*w).sum(1);u=(((q[:,None]-p[i,:2])*np.stack([-t[i,1],t[i,0]],-1)).sum(-1)*w).sum(1);d=d[:,0]
    dr,j=cKDTree(r[:,:2]).query(q);S=zp+.17*np.clip(u-1.5,0,12)+.34*np.clip(u-13.5,0,30);Nn=np.minimum(zp,r[j,2]+.35+.33*np.clip(dr-1.6,0,30));cross=ss(1.4,3.2,d);Nn=np.where(q[:,0]<66,np.minimum(zp+.1*d,r[j,2]+.2+.4*np.clip(dr-1.4,0,30)),Nn)
    beyond=(r[j,2]+.3+.36*np.clip(dr-1.5,0,40));far_=ss(0,3,d-dr);Nn=Nn*(1-far_)+beyond*far_;z=np.where(u>0,S,zp*(1-cross)+Nn*cross);return z.reshape(np.shape(x)),u.reshape(np.shape(x)),d.reshape(np.shape(x))
def shape(H,GX,GY,noise2):
    """terrain.build 가 부른다. 바깥 비탈을 고르고 굴 자리를 판다. 빙하 윗면(파기 전 높이)도 돌려준다"""
    Hold=gaussian_filter(H,5);z,u,d=slope_z(GX,GY);z=gaussian_filter(z,2.4)+noise2(31,5.5)*.22*ss(1.5,5,d)+noise2(32,2.1)*.10*ss(1.2,3,d)
    w=ss(51,57,GX)*ss(106,98,GX)*ss(41,49,GY)*ss(108,98,GY);H=H*(1-w)+z*w
    pl=75.6+.32*np.clip(56-GX,-3,14)+noise2(33,7)*.55+noise2(34,3)*.2-.55*np.clip(np.abs(GY-79)-19,0,40);Zg=np.maximum(Hold+.9,np.where(GX>36,pl,-99));Zg=gaussian_filter(np.where(GX>60,np.minimum(Zg,H-1),Zg),1.6)
    dc,i=CT.query(np.stack([GX.ravel(),GY.ravel()],1));dc=dc.reshape(GX.shape);A=CA[i].reshape(GX.shape);m=(GX<62)&(GX>-16);f=np.zeros_like(H);f[m]=floor_z(GX[m],GY[m]);w=ss(2.6,1.2,dc-A)*ss(61,57.5,GX)*m;H=H*(1-w)+(f+noise2(35,1.6)*.06*ss(.8,2,np.where(m,PT.query(np.stack([GX.ravel(),GY.ravel()],1))[0].reshape(GX.shape),0)))*w
    return H,Zg
