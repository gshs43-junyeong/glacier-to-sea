"""길에서 10~150 m 떨어진 곳을 채우는 식생의 자리를 정해 site/fill_data.js 로 적는다. node fill_map.mjs 폴더 가 먼저다.  python make_fill.py 폴더 [미리보기.png]
큰 것(나무, 있는 tree.js 의 종류를 줄여 쓴다), 중간 것(덤불, 히스), 작은 것(풀 무더기), 떠밀려 온 나무. 골과 바람막이에는 빽빽하게, 등성이와 가파른 데는 성기게.
길에서 한 번도 보이지 않는 자리에는 심지 않고, 볼거리(등대, 폭포, 유적, 빙하 어귀)로 가는 눈길과 길 둘레는 비워 둔다."""
import numpy as np,json,sys,base64
from scipy.ndimage import gaussian_filter,distance_transform_edt,map_coordinates,zoom,minimum_filter
D_=sys.argv[1].rstrip('/')+'/';NY,NX,X0,Y0,ST=360,1040,-40.,-10.,.5;Z,P,R,So,Wa,I,V,_=np.fromfile(D_+'fm.bin','f4').reshape(8,NY,NX);rg=np.random.default_rng(24)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
B=np.where(P>-900,P,R);H=np.where(Z>-900,Z,B);lowH=np.where(Z>-900,np.where(B>-900,np.minimum(Z,np.maximum(B,Z-.4)),Z),B);ok=H>-900;H0=np.where(ok,H,-12.)
yy,xx=np.mgrid[0:NY,0:NX];X=X0+xx*ST;Y=Y0+yy*ST
Hs=gaussian_filter(H0,3);gy,gx=np.gradient(Hs,ST);sl=np.hypot(gx,gy);hol=np.clip((gaussian_filter(H0,22)-gaussian_filter(H0,5))/1.4,-1,1)   # 골 +, 등성이 -
def ns(m,s,o=2):   # 크기 m(미터)의 잡음, 0~1 로 고르게
    a=0
    for k in range(o): a=a+gaussian_filter(np.random.default_rng(s+k).normal(size=(NY,NX)),m/ST/2.2/2**k,mode='wrap')*(m/2**k)*.6**k
    r=np.argsort(np.argsort(a.ravel()));return(r/r.size).reshape(NY,NX)
T=json.load(open('site/world.json'))['tour'];t=np.array([(p[0],-p[2],p[1]) for p in T]);cave=(t[:,0]>205)&(t[:,0]<300)&(t[:,1]<70)&(t[:,2]<26);t0=t[(~cave)&(t[:,0]>50)]
pth=np.ones((NY,NX),bool);
for a,b in zip(t[:-1],t[1:]):
    for u in np.linspace(0,1,8): q=a+(b-a)*u;pth[int(round((q[1]-Y0)/ST)),int(round((q[0]-X0)/ST))]=False
dp=distance_transform_edt(pth)*ST;solid=(So>H+.15)&ok;ds=distance_transform_edt(~solid)*ST;dw=distance_transform_edt(~((Wa>H-.25)&(Wa>-900)))*ST
tr=json.load(open('site/treesites.json'));fm=np.ones((NY,NX),bool)
for q in tr: fm[int((-q[3]-Y0)/ST),int((q[1]-X0)/ST)]=False
df=distance_transform_edt(fm)*ST
# 길의 눈에서 보이는가(2 m 칸). hi: 심을 것의 키
Hc=np.maximum(H0,np.where(So>-900,So,-99))[::4,::4];cx,cy=X[::4,::4],Y[::4,::4];E=t0[np.r_[0,np.cumsum(np.linalg.norm(np.diff(t0[:,:2],axis=0),axis=1))//7][:-1]!=np.cumsum(np.linalg.norm(np.diff(t0[:,:2],axis=0),axis=1))//7] if 0 else t0[::4]
vis={h:np.zeros(cx.shape,int) for h in(.8,6.)};near=np.full(cx.shape,999.)
for e in E:
    d=np.hypot(cx-e[0],cy-e[1]);m=(d<230);yy2,xx2=np.nonzero(m);dd=d[m];mx=np.full(len(dd),-9.);ez=e[2]+1.65
    for s in np.linspace(.04,.97,46):
        px=(e[0]+(cx[m]-e[0])*s-X0)/2;py=(e[1]+(cy[m]-e[1])*s-Y0)/2;h=map_coordinates(Hc,[py,px],order=1,mode='nearest');mx=np.maximum(mx,(h-ez)/np.maximum(dd*s,.5))
    for hh in vis: v=((H0[::4,::4][m]+hh-ez)/np.maximum(dd,.5))>mx;vis[hh][yy2,xx2]+=v;
    near[m]=np.where(v,np.minimum(near[m],dd),near[m])
up=lambda a:np.kron(a,np.ones((4,4)))[:NY,:NX];Vl,Vh,Nr=up(vis[.8]),up(vis[6.]),up(near)
veg=np.where(Z>-900,sm(.10,.45,V),.9);sand=sm(5.6,4.4,H0)*sm(374,382,X);scr=((X>193)&(X<219)&(Y>90)&(Y<110)|(X>295)&(X<314)&(Y>34)&(Y<57))&(dp<11);land=ok&(H0>1.1)&~scr   # scr: scree.js 가 기둥 무더기와 흙 턱을 세우는 비탈;LX,LY=441.,62.
seaL=sm(383,372,X)   # 바닷바람이 센 데
# 등대로 가는 눈길: 길의 x>300 에서 등대까지의 부채꼴에는 나무를 세우지 않는다
fan=(X>334)&(Y>22+.0*X)&(Y<88)|(X>384)&(Y<112)|(X>395)
gorge=(X>140)&(X<212)&(Y>44)&(Y<114);court=(X>336)&(X<364)&(Y>58)&(Y<90)
n1,n2,n3,n4=ns(34,1),ns(13,5),ns(5,9,1),ns(60,13)
class Near:   # 심은 것끼리의 간격
    def __init__(s,c): s.c=c;s.g={}
    def ok(s,x,y,r):
        k=int(r/s.c)+1;i,j=int(x//s.c),int(y//s.c)
        for a in range(i-k,i+k+1):
            for b in range(j-k,j+k+1):
                for q in s.g.get((a,b),()):
                    if (q[0]-x)**2+(q[1]-y)**2<max(r,q[2])**2: return False
        return True
    def add(s,x,y,r): s.g.setdefault((int(x//s.c),int(y//s.c)),[]).append((x,y,r))
def draw(p,n):   # 밀도 p 에서 n 자리
    c=np.cumsum(p.ravel());k=np.searchsorted(c,rg.random(n)*c[-1]);j,i=np.unravel_index(k,p.shape);return X0+(i+rg.random(n)-.5)*ST,Y0+(j+rg.random(n)-.5)*ST,j,i
hAt=lambda x,y,r=.5:min(float(map_coordinates(lowH,[[(y+b-Y0)/ST],[(x+a-X0)/ST]],order=1,mode='nearest')[0]) for a,b in((0,0),(r,0),(-r,0),(0,r),(0,-r)))
def sunny(x,y,z):   # 해가 드는 정도: 땅과 돌 위를 해 쪽으로 걸어 본다
    a,b,c=(np.array(v)/np.linalg.norm(v) for v in((.78,.58,.34),(.80,.40,.30),(.93,.24,.12)));s=a+(b-a)*sm(95,125,x);s=s+(c-s)*sm(290,330,x);s/=np.linalg.norm(s);k=np.arange(1.5,110,1.2);h=map_coordinates(np.maximum(H0,np.where(So>-900,So,-99)),[(y-s[2]*k-Y0)/ST,(x+s[0]*k-X0)/ST],order=1,mode='constant',cval=-99);return float(sm(-.8,.8,(z+s[1]*k-h).min()))
# ---------- 나무
TR=[];G=Near(6.);HT=dict(fir=24.5,fir2=19.5,hemlock=21.5,cedar=22.5,spruce=27.5,maple=16,alder=15,oak=13.4,young=6.8,young2=9.9,vine=5.9,snag=12.5)
for q in tr: G.add(q[1],-q[3],2.6)
base=(ok&(H0>4.5)&(ds>1.6)&(dw>1.5)&(dp>27)&(Vh>0)&(sl<.95)&~gorge&~court&~fan)*1.
def trees(p,n,mx,kinds,size,gap,sky=1.):
    x,y,j,i=draw(p*base,n);c=0
    for a,b,jj,ii in zip(x,y,j,i):
        if c>=mx: break
        k=kinds[int(rg.integers(len(kinds)))];s=size(a,b,jj,ii)*np.exp(rg.normal(0,.30+.16*sm(322,345,a))).clip(.42,1.9);r=gap*(.35+.65*min(1,s*HT[k]/14))*rg.uniform(.75,1.4)
        if not G.ok(a,b,r): continue
        G.add(a,b,r);s=s*(1. if HT[k]<11 else 8.5/HT[k]*1.35);z=hAt(a,b,.6)-.10-.12*sl[jj,ii]
        w=.72+.28*sunny(a,b,z+3);TR.append([k,round(float(a),2),round(float(z),2),round(float(-b),2),round(float(s),3),round(float(rg.uniform(.01,6.27)+2*np.pi*(rg.integers(10)+10*(rg.random()<sm(338,362,a)))),3),*[round(v*sky*w*1.12,3) for v in(.46,.57,.80)]]);c+=1
    return c
con=['fir2','spruce','young2','young2','young2','fir2'];bro=['maple','alder','vine','vine','alder']
# 숲 가장자리: 큰 나무에서 작은 나무로 풀린다. 있는 숲에서 멀수록 작고 성기다
out=(df>4)&(df<46)&(X>196)&(X<352);e=np.exp(-df/17.)*(.25+1.3*sm(.35,.75,n2*.6+hol*.35+n1*.3))
a1=trees(out*e*(X<334),9000,150,con+bro+['vine'],lambda a,b,j,i:float(np.clip(1.25-df[j,i]/42.,.35,1.15)),5.6)
# 협곡 위와 온천 아래: 골마다 작은 무리
c=sm(.52,.82,n1*.50+.34*hol+.42*n2);moor=(X>92)&(X<215)*(df>20)
a2=0
for part,cap in((Y>75,64),(Y<=75,96)): a2+=trees(part*moor*(c**1.4)*sm(82,112,X)*sm(80,68,H0)*sm(.85,.45,sl)*sm(1,14,n4*20),9000,cap,['spruce','young2','oak','spruce','young2','alder','alder','oak'],lambda a,b,j,i:float((.42+.45*c[j,i])*(.6+.4*sm(95,150,a))),4.6)
# 유적의 북쪽과 남쪽 언덕: 바람맞은 활엽수와 어린나무
c2=sm(.56,.84,n1*.60+.38*hol+.28*n2);hill=(X>322)&(X<392)&(df>12)
a3=trees(hill*(c2**1.3)*sm(394,372,X),9000,90,['oak','alder','alder','maple','young2','oak','maple'],lambda a,b,j,i:float((.30+.72*c2[j,i]**1.5)*(1.-.60*sm(340,390,a))),4.4)
for q in TR:   # 유적 남쪽 어귀는 그리기 호출이 몰리는 곳이라 종류를 셋으로 묶는다
    k=dict(vine='alder',maple='oak',spruce='young2',fir2='young2').get(q[0])
    if k and 285<q[1]<350 and -q[3]<48: q[4]=round(min(q[4]*HT[q[0]]/HT[k],1.3),3);q[0]=k
# ---------- 덤불 0, 히스 1, 풀 무더기 2
IN=[];Gb=Near(2.)
for q in TR: Gb.add(q[1],-q[3],.5)
def low(kind,p,n,mx,size,gap):
    x,y,j,i=draw(p*(land&(ds>.35)&(dw>.5)&(Vl>0)&(Nr<175)),n);c=0;tint=ns(9,31+kind)
    for a,b,jj,ii in zip(x,y,j,i):
        if c>=mx: break
        s=size(jj,ii)*np.exp(rg.normal(0,.27)).clip(.5,1.3 if kind==2 else 1.45);r=gap*s*rg.uniform(.7,1.25)
        if not Gb.ok(a,b,r): continue
        Gb.add(a,b,r);z=hAt(a,b,.3)-.05*s-.10*min(1.,sl[jj,ii])*s;L=sunny(a,b,z+.8*s)
        IN.append((a,z,-b,kind,s,rg.random(),np.clip(tint[jj,ii]*.75+.25*rg.random(),0,1),L,np.clip(.62+.38*sm(-1,.3,-hol[jj,ii]),0,1),veg[jj,ii]));c+=1
    return c
fo=sm(3.,7.,df);farp=sm(5.5,11.,dp);b_=ns(20,41)
pb=farp*(.12+fo)*veg*sm(.95,.5,sl)*(1-sand)*sm(88,112,X)*sm(.55-.09*sm(215,195,X),.80-.10*sm(215,195,X),b_*.50+n3*.22+.42*hol+.25*np.exp(-df/12.))*~court*sm(400,386,X)*(~gorge|(H0>50))*(1-.7*sm(.0,30.,(X-300))*fan)
k0=0
for part,cap in((X<215,900),(X>=215,900)): k0+=low(0,pb*part,30000,cap,lambda j,i:1.33*(.62+.6*sm(-.3,.8,hol[j,i]))*(1-.35*sm(330,390,X[j,i])),1.12)
ph=farp*fo*sm(1.05,.55,sl)*(1-sand)*sm(60,84,X)*(.25+.75*veg)*sm(.56,.72,n4*.35+n2*.50+n3*.18+.10*hol)*sm(-.75,-.25,hol)*~court*(~gorge|(H0>50))*sm(436,428,X)
k1=0
for part,cap in((X<215,1450),(X>=215,1500)): k1+=low(1,ph*part,60000,cap,lambda j,i:1.15*(.70+.6*n2[j,i])*(1-.2*sm(350,400,X[j,i])),.95)
dune=sm(383,391,X)*sm(1.7,2.5,H0)*sm(8.,5.5,H0)*sm(.42,.66,n2*.40+n3*.34+.22)*(1+1.6*np.exp(-dp/25.))*1.6
pt=sm(3.4,6.5,dp)*fo*sm(1.15,.6,sl)*((1-sand)*(.3+.7*veg)*sm(56,72,X)*sm(.36,.70,n2*.40+n3*.38+.20*hol+.05)*sm(-.6,-.1,hol)+dune)*~court*(~gorge|(H0>50))
k2=0
for part,cap in((X<380,1950),(X>=380,1750)): k2+=low(2,pt*part,60000,cap,lambda j,i:.72*(1-.10*sm(215,190,X[j,i]))*(.75+.6*n3[j,i])*(1+.25*sm(383,391,X[j,i])),.95)
# 온천에서 협곡까지의 성긴 풀밭: 바위 밑과 움푹한 데에 풀을 모은다
win=sm(84,96,X)*sm(200,186,X)*sm(3.2,4.6,dp)*sm(34,20,dp)*sm(1.15,.7,sl)*(~gorge|(H0>50))
kf=low(2,win*(np.exp(-np.maximum(ds-.35,0)/.55)*sm(.25,.55,n3)*1.5+.9*sm(.60,.86,n3*.62+n2*.2+.35*np.clip(hol,-.4,1))),40000,1500,lambda j,i:.62*(.7+.55*n3[j,i]),.62)
# ---------- 떠밀려 온 나무: 물가 위 모래에 눕는다
WD=[];p=(ok&(X>384)&(H0>1.35)&(H0<2.7)&(ds>1.2)&(dw>2.5)&(dp>4.5)&(dp<60)&(sl<.4)&(Vl>0))*(.12+np.exp(-dp/14.));x,y,j,i=draw(p,900);Gw=Near(5.)
for a,b,jj,ii in zip(x,y,j,i):
    if len(WD)>=26: break
    if not Gw.ok(a,b,7. if len(WD)%3 else 2.6): continue
    Gw.add(a,b,2.4);g=np.arctan2(gy[jj,ii],gx[jj,ii])+np.pi/2+rg.normal(0,.35);WD.append([round(float(v),2) for v in(a,hAt(a,b,.2),-b,g,rg.uniform(1.6,5.2)*(1 if rg.random()<.75 else 1.35),rg.uniform(.09,.23),rg.integers(1,9999))])
# 나무 그늘: 해 쪽으로 난 반직선이 나무갓(세로로 선 타원체)을 얼마나 지나는가. 잎 사이로 드는 빛이 있어 .40 까지만 어두워진다
AL=[(q[1],q[2],q[3],HT[q[0]]*q[4]) for q in tr+TR];t_=np.array(AL);q=np.array(IN);sh=np.ones(len(q));sx=np.array([.80,.40,.30]);sx/=np.linalg.norm(sx);sc=np.array([.93,.24,.12]);sc/=np.linalg.norm(sc)
for i in range(len(q)):
    w=sm(290,330,q[i,0]);d=sx+(sc-sx)*w;d/=np.linalg.norm(d);c=np.stack([t_[:,0],t_[:,1]+t_[:,3]*.60,t_[:,2]],1)-(q[i,:3]+[0,.4*q[i,4],0]);e=1/np.stack([t_[:,3]*.17,t_[:,3]*.40,t_[:,3]*.17],1);C=c*e;d2=d*e;u=(C*d2).sum(1)/(d2**2).sum(1);m=np.sqrt(((C-d2*u[:,None])**2).sum(1));m[(u<0)]=9
    sh[i]=np.prod(1-.45*sm(1.15,.55,m[m<1.15])) if (m<1.15).any() else 1
q[:,7]*=np.maximum(sh,.40);IN=q.tolist()
A=np.zeros(len(IN),dtype=[('p','<u2',3),('b','u1',6)]);q=np.array(IN);A['p']=np.stack([(q[:,0]+40)*100,(q[:,1]+20)*500,(q[:,2]+170)*100],1).clip(0,65535).round();A['b']=np.stack([q[:,3]+4*(q[:,9]*15).round(),(q[:,4]/3*255).clip(1,255),q[:,5]*255,q[:,6]*255,q[:,7]*255,q[:,8]*255],1).round();A=A[rg.permutation(len(A))]
open('site/fill_data.js','w').write('// make_fill.py 가 적은 자료. 손으로 고치지 않는다\nexport const TREES='+json.dumps(TR,separators=(',',':'))+';\nexport const WOOD='+json.dumps(WD,separators=(',',':'))+";\nexport const LOW='"+base64.b64encode(A.tobytes()).decode()+"';\n")
import os;print('나무',a1,a2,a3,'덤불',k0,'히스',k1,'풀',k2,'바위 밑 풀',kf,'떠밀려 온 나무',len(WD),'KB',os.path.getsize('site/fill_data.js')//1000)
if len(sys.argv)>2:
    from PIL import Image,ImageDraw
    o=np.zeros((NY,NX,3));sh=np.clip(.6+(gx*-.5+gy*-.4),0,1.1);o[ok]=(np.array([.45,.52,.36])*sh[...,None])[ok];o[H0<.6]=[.2,.3,.5];o[solid]=[.7,.66,.62];o[Vl==0]*=.55
    im=Image.fromarray((o*255).clip(0,255).astype('u1')[::-1]).resize((NX*2,NY*2));d=ImageDraw.Draw(im);f=lambda x,y:((x-X0)*4,NY*2-(y-Y0)*4);C=[(20,120,30),(170,90,120),(230,215,110)]
    for q in IN: x,y=f(q[0],-q[2]);d.point([x,y,x+1,y,x,y+1,x+1,y+1],fill=C[int(q[3])])
    for q in tr: x,y=f(q[1],-q[3]);d.ellipse([x-2,y-2,x+2,y+2],fill=(0,50,0))
    for q in TR: x,y=f(q[1],-q[3]);r=1+HT[q[0]]*q[4]*.4;d.ellipse([x-r,y-r,x+r,y+r],outline=(255,255,255),fill=(0,90,60))
    for q in WD: x,y=f(q[0],-q[2]);d.ellipse([x-4,y-4,x+4,y+4],fill=(255,120,0))
    d.line([f(p[0],p[1]) for p in t],fill=(255,60,60),width=2);im.save(sys.argv[2])
