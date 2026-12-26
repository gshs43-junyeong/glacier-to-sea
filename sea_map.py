"""바닷가 그림 site/sea_map.png: 땅 높이, 파도가 닿는 시각, 파도 세기, 바위까지 거리. 16비트 네 겹을 줄마다 차분해 담는다(읽기는 site/sea.js).
지형(terrain.npy)이나 바다 기둥(ruins.py 의 ST)이 바뀌면 go.sh 뒤에 다시 돌린다. 약 15초.
바위와 나무의 물가 선은 ruins.pkl(build_ground.py 가 낸다)의 형상을 수면 높이에서 잘라 얻는다. 파일이 없으면 기둥 자리만 쓴다."""
import numpy as np,heapq,math,sys,os,re,ast,pickle
from scipy.ndimage import binary_opening,gaussian_filter,distance_transform_edt,map_coordinates
from terrain import h
from layout import LIGHT
import zpk
X0,Y0,ST,NX,NY=384.,-10.,.4,241,451      # x = X0+i*ST, y = Y0+j*ST
C0,DCAP=7.67,6.                          # 먼바다 파도 속력(m/s), 속력을 재는 가장 깊은 물
DIR=(math.cos(math.radians(172)),math.sin(math.radians(172)))  # 파도가 나아가는 방향(서->동, 조금 남으로)
HERE=os.path.dirname(os.path.abspath(__file__))
# 바다 기둥 무리 (x, y, 반지름, 높이): ruins.py 에 적힌 것을 읽는다
ROCK=ast.literal_eval(re.search(r"\bST=(\(\(.*?\)\))",open(HERE+'/ruins.py').read()).group(1))
x=X0+np.arange(NX)*ST;y=Y0+np.arange(NY)*ST;X,Y=np.meshgrid(x,y,indexing='ij')
H=h(X.ravel(),Y.ravel()).reshape(X.shape).astype(float)
Hs=gaussian_filter(H,2.5);c=np.sqrt(9.8*np.clip(-Hs,.3,DCAP));wet=(H<-.03)
# 도착 시각: 서쪽 끝에서 평면파로 출발해 얕을수록 느려지는 물결의 앞머리(빠른 행진법)
P=np.full(X.shape,1e9);done=np.zeros(X.shape,bool);q=[]
for j in range(NY):
    P[-1,j]=((X[-1,j]-480)*DIR[0]+(Y[-1,j]-60)*DIR[1])/C0;heapq.heappush(q,(P[-1,j],NX-1,j))
while q:
    p,i,j=heapq.heappop(q)
    if done[i,j]: continue
    done[i,j]=True
    for a,b in((i+1,j),(i-1,j),(i,j+1),(i,j-1)):
        if not(0<=a<NX and 0<=b<NY) or done[a,b] or not wet[a,b]: continue
        u=min(P[a-1,b] if a else 1e9,P[a+1,b] if a<NX-1 else 1e9);v=min(P[a,b-1] if b else 1e9,P[a,b+1] if b<NY-1 else 1e9);f=ST/c[a,b]
        t=(u+v+math.sqrt(2*f*f-(u-v)**2))/2 if abs(u-v)<f else min(u,v)+f
        if t<P[a,b]: P[a,b]=t;heapq.heappush(q,(t,a,b))
print('닿은 칸',done.sum(),'가장 늦은 시각',P[done].max())
# 가려짐: 서쪽 여러 방향에서 땅에 막히지 않은 비율
S=np.zeros(X.shape);W=0
for d in np.radians(np.arange(-66,67,6)):
    w=math.cos(d)**2;o=np.ones(X.shape,bool);dx,dy=math.cos(d),math.sin(d)
    for t in np.arange(1,120,1.2): o&=map_coordinates(H,[(X+dx*t-X0)/ST,(Y+dy*t-Y0)/ST],order=1,mode='nearest',prefilter=False)<.1
    S+=w*o;W+=w
A=.27*np.sqrt(gaussian_filter(S/W,3))*np.sqrt(C0/c)
A*=np.clip((Y-Y0-2)/16,0,1)*np.clip((170-3-Y)/16,0,1)    # 남북 끝에서는 없앤다(그림 밖과 이어지게)
# 좁은 물길(하천 어귀 안쪽)에는 파도가 들지 않는다: 너비 8 m 가 안 되는 물은 뺀다
yy,xx=np.mgrid[-10:11,-10:11];done&=binary_opening(done|(X>470),xx**2+yy**2<=101)
# 땅 위에는 가장 가까운 물가의 값을 편다
d,(ii,jj)=distance_transform_edt(~done,return_indices=True);d*=ST
P=P[ii,jj];A=A[ii,jj]*np.exp(-np.maximum(d-7,0)/3);P=gaussian_filter(P,2.);A=gaussian_filter(A,2.)
R=np.full(X.shape,20.);C=[]
if os.path.exists(HERE+'/ruins.pkl'):
    for r in pickle.load(open(HERE+'/ruins.pkl','rb'))['R']:
        if r[0] not in('rock','wood','stone'): continue
        T=np.asarray(r[1])[np.asarray(r[2])];T=T[(T[:,:,2].min(1)<.05)&(T[:,:,2].max(1)>.05)]-[0,0,.05]
        for i in range(3):     # 삼각형 변이 수면을 지나는 점들
            p,q=T[:,i],T[:,(i+1)%3];k=p[:,2]*q[:,2]<0;p,q=p[k],q[k];C.append((p+(q-p)*(p[:,2]/(p[:,2]-q[:,2]))[:,None])[:,:2])
    C=np.concatenate(C)
if len(C):
    from scipy.spatial import cKDTree
    R=cKDTree(C).query(np.stack([X.ravel(),Y.ravel()],1),distance_upper_bound=19)[0].reshape(X.shape);print('수면과 만나는 점',len(C))
else:
    for cx,cy,rr,_ in ROCK: R=np.minimum(R,np.hypot(X-cx,Y-cy)-rr)
R=np.clip(R,-.5,8)
L=[(H,-14.,.0008),(P,float(P.min()),.0006),(A,0.,.00002),(R,-.5,.0005)];Q=[np.clip(np.round((a-o)/s),0,65535).astype(np.int64) for a,o,s in L]
import json,struct
B=b''.join(zpk.planes(zpk.delta(q,0).T.reshape(-1,1).astype('<u4'))[:q.size*3] for q in Q)
J=json.dumps(dict(x0=X0,y0=Y0,st=ST,nx=NX,ny=NY,c0=C0,dir=DIR,ob=[(LIGHT[0]-1,LIGHT[1],13,LIGHT[2]-1),(*LIGHT[:2],2.2,LIGHT[2]+20)]+[(a,b,r*.92,h_*.86) for a,b,r,h_ in ROCK],q=[(o,s) for _,o,s in L])).encode()
out=HERE+'/site/sea_map.png';zpk.png(struct.pack('<I',len(J))+J+B,out,w=1536);print(os.path.getsize(out)//1000,'KB, 높이',H.min().round(1),H.max().round(1),'시각',P.min().round(1),P.max().round(1),'세기',A.max().round(2))
if len(sys.argv)>1:
    from PIL import Image
    im=np.stack([np.clip(-H/8,0,1),(P/6.5)%1*(H<.3),A/.6],-1);Image.fromarray((im*255).clip(0,255).astype('u1')[::-1]).resize((NY*2,NX*2)).save(sys.argv[1])
