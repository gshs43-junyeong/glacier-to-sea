"""바깥 지형. 윗면과 협곡 바닥면을 따로 보간하고 벼랑으로 잇는다. h(x,y)는 본편 메시와 검사에 함께 쓴다."""
import numpy as np,os,where
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import map_coordinates,gaussian_filter
from layout import *
X0,X1,Y0,Y1=-40,480,-10,170; ST=.5
gx=np.arange(X0,X1+ST,ST);gy=np.arange(Y0,Y1+ST,ST);GX,GY=np.meshgrid(gx,gy,indexing='ij')
def poly_sd(P,x,y):
    """다각형까지 거리, 안쪽이 음수"""
    P=np.array(P,float);d=np.full(x.shape,1e9);ins=np.zeros(x.shape,bool)
    for a,b in zip(P,np.roll(P,-1,0)):
        e=b-a;wx,wy=x-a[0],y-a[1];t=np.clip((wx*e[0]+wy*e[1])/(e@e),0,1);d=np.minimum(d,np.hypot(wx-e[0]*t,wy-e[1]*t))
        c=((a[1]>y)!=(b[1]>y))&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1]+1e-12)+a[0]);ins^=c
    return np.where(ins,-d,d)
def noise2(seed,scale):
    r=np.random.default_rng(seed);n=(int((X1-X0)/scale)+4,int((Y1-Y0)/scale)+4);return map_coordinates(r.normal(size=n),[(GX-X0)/scale+1,(GY-Y0)/scale+1],order=3)
GORGE=[(166,60),(172,55),(184,54),(198,60),(204,68),(206,78),(203,92),(195,104),(182,108),(168,106),(153,101),(146,94),(147,84),(152,77),(158,72),(163,66)]
def path_d(p,step=.5):
    c=np.array(curve(p,step));from scipy.spatial import cKDTree
    d,i=cKDTree(c[:,:2]).query(np.stack([GX.ravel(),GY.ravel()],1),distance_upper_bound=14);i=np.minimum(i,len(c)-1);return d.reshape(GX.shape),c[i,2].reshape(GX.shape)
def build():
    UP=[p for p in main if p[0]<=140 and p[0]>=60]+[p for p in forest if p[0]>=228]+[p for p in main if p[0]>=312]
    UP+=[(x,y,z) for x,y,z in [(-30,90,104),(0,92,96),(20,86,92),(40,84,86),(54,78,78),(0,20,92),(0,150,100),(40,150,92),(40,20,84),(80,120,76),(80,20,72),(110,110,66),(120,20,64),(140,100,60),(150,130,58),(150,30,58),
      (163,64,51.4),(150,54,52.2),(172,48,52),(190,46,46),(206,56,39),(215,72,35),(213,86,33),(206,104,33.5),(190,116,40),(170,116,50),(155,108,56),(148,96,56),(150,84,54),
      (230,60,34),(230,40,36),(255,60,29.6),(255,48,33),(270,56,31.5),(290,50,29),(296,48,28),(303,47,17.6),(305,36,19),(296,38,30),(300,60,26),(260,110,38),(230,120,42),(300,120,34),(330,110,24),(330,30,18),(300,10,34),(240,10,42),
      (360,95,13),(360,40,11),(385,40,8),(385,100,6),(400,110,2),(400,50,4),(412,60,1.2),(424,64,3),(432,54,8),(446,58,10),(446,72,9),(434,84,5),(456,64,-3),(440,96,-2),(425,112,-2),(415,45,-1),(440,40,-4),(470,65,-9),(470,120,-9),(470,10,-9),(430,140,-6),(400,150,2),(360,150,12),(410,10,-3),(370,10,8),(200,160,52),(100,160,72)]]
    LO=[(186,88,27.4),(196,76,26.4),(178,76,24.6),(184,78,25.2),(190,84,25.6),(174,98,31),(184,100,28.6),(198,90,27.6),(200,68,25.8),(190,62,27),(168,68,35.6),(174,66,33),(160,96,36),(165,88,33),(172,86,28.5),(180,60,28)]
    f=lambda C,s:RBFInterpolator(np.array(C)[:,:2],np.array(C)[:,2],kernel='linear',smoothing=s)(np.stack([GX[::4,::4].ravel(),GY[::4,::4].ravel()],1)).reshape(GX[::4,::4].shape)
    up4=lambda a:gaussian_filter(map_coordinates(a,[np.clip((GX-X0)/ST/4,0,a.shape[0]-1),np.clip((GY-Y0)/ST/4,0,a.shape[1]-1)],order=1),6)
    U=up4(f(UP,0));Lo=up4(f(LO,0))
    U+=noise2(1,16)*.9+noise2(2,6)*.28
    Lo+=noise2(4,7)*.22
    sd=poly_sd(GORGE,GX,GY)+noise2(3,5)*.7
    t=np.clip(sd/2.2+.5,0,1);t=t*t*(3-2*t); H=np.where(sd<6,Lo+(np.maximum(U,Lo)-Lo)*t,U)
    H=H-1.6*np.exp(-((GX-97)**2+(GY-70)**2)/45)-.8*np.exp(-((GX-90)**2+(GY-65)**2)/30)
    # 바닷가: 갯벌을 완만하게 고른다
    be=2.3-(GX-392)*.055+.12*noise2(9,5);w=np.clip((GX-390)/9,0,1)*np.clip((432-GX)/6,0,1)*np.clip((GY-66)/8,0,1)*np.clip((np.hypot(GX-LIGHT[0],GY-LIGHT[1])-13)/7,0,1)*np.clip((H+1.5)/2,0,1);H=H+(be-H)*w
    # 건물 자리: 안마당, 분배탑, 등대
    for sd,z,b in((np.maximum(np.maximum(YARD[0]-GX,GX-YARD[1]),np.maximum(YARD[2]-GY,GY-YARD[3])),YARD[4],3.),(np.hypot(GX-TOWER[0],GY-TOWER[1])-4.5,16.4,3.),(np.hypot(GX-LIGHT[0],GY-LIGHT[1])-6,LIGHT[2],4.)):
        w=np.clip(1-sd/b,0,1);w=w*w*(3-2*w);H=H+(z-H)*w
    d,z=path_d(trail);w=np.clip((2.4-d)/1.7,0,1);w=w*w*(3-2*w);H=H+(z-H)*w
    import icegeo;H,Zg=icegeo.shape(H,GX,GY,noise2);np.save(os.path.join(os.path.dirname(os.path.abspath(__file__)),'glac.npy'),Zg.astype(np.float32));PRE=H   # 얼음 구역
    # 길: 주 동선과 숲길 둘레를 길 높이에 맞춘다 (동굴 속 구간은 뺀다)
    seg=[[p for p in main if 60<=p[0]<=196],[p for p in main if p[0]>=299],forest]
    for p in seg:
        d,z=path_d(p);w=np.clip((4.2-d)/2.7,0,1);w=w*w*(3-2*w);H=H+(z-H)*w
    # 벼랑 모퉁이: 길 안쪽 흙벽을 낮춰 폭포와 협곡이 열려 보이게 한다
    d,z=path_d(seg[0]);w=np.clip((9.5-np.hypot(GX-151,GY-76))/3,0,1);w=w*w*(3-2*w);H=H+(np.minimum(H,z+.15)-H)*w
    # 하천: 하늘이 보이는 구간은 바닥을 판다
    for a,b in((60,163),(302,500)):
        p=[q for q in river if a<=q[0]<=b];d,z=path_d(p);z=np.minimum(z,z);dm=np.minimum(*[path_d(s)[0] for s in seg[:2]]);w=np.clip((3.6-d)/2.6,0,1);w=w*w*(3-2*w)*np.clip((dm-1.2)/1.2,0,1);H=np.where(w>0,H+(np.minimum(H,z-.55)-H)*w,H)
    # 협곡 바닥의 개울: 못에서 다리 밑을 지나 벼랑 밑으로 스며든다
    d,z=path_d([q for q in river if 178<=q[0]<=207]);w=np.clip((3.0-d)/1.7,0,1)*np.clip((204.2-GX)/1.2,0,1)*np.clip((GX-180)/2,0,1);w=w*w*(3-2*w);H=H+(np.minimum(H,z-.62)-H)*w
    # 징검돌: 이곳만 길이 둑이 되지 않게 물길을 그대로 판다
    d,z=path_d([q for q in river if q[0]>=302]);w=np.clip((3.4-d)/1.6,0,1)*np.clip((8-np.hypot(GX-419.2,GY-89.5))/3,0,1);w=w*w*(3-2*w);H=H+(np.minimum(H,z-.6)-H)*w
    # 하구: 낮은 오른쪽 둑을 수면 위로 살짝 올려 물이 허공에 뜨지 않게 한다
    d,z=path_d([q for q in river if q[0]>=302]);w=np.clip((5.6-d)/1.8,0,1)*np.clip((d-2.3)/.9,0,1)*np.clip((GX-388)/3,0,1)*np.clip((411-GX)/3,0,1);H=H+(np.maximum(H,z+.13+.05*noise2(7,1.7))-H)*w
    # 폭포 못과 중턱 못
    for x,y,r,z in((178,76,5.2,24.4),(169,69,2.6,34.9)):
        dd=np.hypot(GX-x,GY-y);dm=path_d(seg[0])[0];w=np.clip((r+1.5-dd)/2.5,0,1)*np.clip((dm-1.3)/1.2,0,1);w=w*w*(3-2*w);H=H+(z-H)*w
    yd=(GX>YARD[0]+.3)&(GX<YARD[1]-.3)&(GY>YARD[2]+.3)&(GY<YARD[3]-.3);H=np.where(yd,np.minimum(H,YARD[4]-.02),H)
    # 갯벌: 물웅덩이가 남도록 1 m 높이로 고르고 잔물결 같은 골을 준다 (수면 1.02 m 는 ruins.py)
    dm=path_d(seg[1])[0];dr=path_d([q for q in river if q[0]>=302])[0];rr=np.hypot((GX-405)/1.25,GY-97);w=np.clip((15-rr)/3.5,0,1)*np.clip((dm-.8)/2.9,0,1)*np.clip((dr-3.2)/1.5,0,1);w=w*w*(3-2*w);H=H+(.93+.15*noise2(9,3.6)+.05*noise2(8,1.3)+.42*np.clip((rr-8.5)/4,0,1)+.3*np.clip((6.2-dr)/2.4,0,1)-H)*w
    # 천창
    dd=np.hypot(GX-SKY[0],GY-SKY[1]);H=np.where(dd<2.9,28.6,H)
    return H
import os
_f=os.path.join(os.path.dirname(os.path.abspath(__file__)),'terrain.npy')
def load(re=False):
    if re or not os.path.exists(_f): np.save(_f,build().astype(np.float32))
    return np.load(_f)
G=None
def h(x,y):
    global G
    if G is None: G=load()
    return map_coordinates(G,[(np.atleast_1d(x)-X0)/ST,(np.atleast_1d(y)-Y0)/ST],order=1,mode='nearest')
if __name__=="__main__":
    from PIL import Image,ImageDraw
    H=load(True);gX,gY=np.gradient(H,ST);n=1/np.sqrt(1+gX**2+gY**2);sh=np.clip((.55*gX*-1+.3*gY+.75)*n,0,1)
    c=np.stack([sh*200+30]*3,2);sea=H<0;c[sea]=c[sea]*[.3,.55,.7];hi=H>68;c[hi]=c[hi]*[.9,1,1.08]
    k=(np.floor(H/5)!=np.floor(np.roll(H,1,0)/5))|(np.floor(H/5)!=np.floor(np.roll(H,1,1)/5));c[k]*=.8
    im=Image.fromarray(np.clip(c,0,255).astype('u1').transpose(1,0,2)[::-1]);d=ImageDraw.Draw(im);P=lambda p:[((q[0]-X0)/ST,(Y1-q[1])/ST) for q in curve(p)]
    for p,k in((river,(60,150,230)),(aqueduct,(255,255,255)),(forest,(40,140,40)),(main,(230,70,20))): d.line(P(p),fill=k,width=3)
    d.ellipse([(249-X0)*2,(Y1-66)*2,(261-X0)*2,(Y1-54)*2],outline=(255,220,0),width=2)
    im.save(where.tmp()+'map.png');print(H.min(),H.max(),im.size)
