"""저수조의 물길 지도: 돌대 앞에 선 사람의 눈에서 한 줄기로 읽히도록, 보는 방향(방위, 고도)으로 그린 물길을 천장과 홍예의 바위에 쏘아 붙인 점들.
결과(글자)를 site/act/cistern.js 의 MAP 과 SILK 에 넣는다. 저수조 형상을 바꾸면 다시 돌린다: 파이썬(bpy) starmap.py [site 폴더] [미리보기.png]"""
import bpy,sys,math,json,struct,zlib,base64,numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector
SITE=sys.argv[1] if len(sys.argv)>1 else 'site'
def load(path):
    b=open(path,'rb').read();i=8;d=b''
    while i<len(b):
        n=struct.unpack('>I',b[i:i+4])[0];t=b[i+4:i+8]
        if t==b'IHDR': w,h=struct.unpack('>II',b[i+8:i+16])
        if t==b'IDAT': d+=b[i+8:i+8+n]
        i+=12+n
    r=zlib.decompress(d);s=w*3;D=b''.join(r[y*(s+1)+1:(y+1)*(s+1)] for y in range(h))
    L=struct.unpack('<I',D[:4])[0];return json.loads(D[4:4+L]),np.frombuffer(D[4+L:],np.uint8)
H,B=load(SITE+'/z_cistern.png')
def und(at,n,k):
    o=at[0];a=B[o:o+n*k*4].reshape(k,4,n).astype(np.uint32);z=a[:,0]|a[:,1]<<8|a[:,2]<<16|a[:,3]<<24;z=z.astype(np.int64)
    return np.cumsum((z>>1)^-(z&1),axis=1).T
M={}
for m in H['meshes']:
    p=und(m['parts']['pos'],m['nv'],3)*np.array(m['s'])+np.array(m['lo']);f=und(m['parts']['idx'],m['ni'],1).reshape(-1,3);M[m['name']]=(p,f)
T=[BVHTree.FromPolygons(M[k][0].tolist(),M[k][1].tolist()) for k in('rock','stone','fern')]
def cast(o,d,m=60):
    b=(None,None,1e9,-1)
    for i,t in enumerate(T):
        h=t.ray_cast(Vector(o),Vector(d).normalized(),m)
        if h[0] is not None and h[3]<b[2]: b=(h[0],h[1],h[3],i)
    return b
_b=[(x,y,z) for x in(253.47,254.73) for y in(16,19.02) for z in(-66.36,-65.70)];PLB=BVHTree.FromPolygons(_b,[(0,1,3,2),(4,5,7,6),(0,1,5,4),(2,3,7,6),(0,2,6,4),(1,3,7,5)])   # 돌대(미리보기용)
EYE=(253.9,20.05,-67.7)   # 돌대 앞에 선 눈. 북쪽(+z)을 본다. 방위는 왼쪽(바다)이 +, 도
dirv=lambda a,e:(math.sin(math.radians(a))*math.cos(math.radians(e)),math.sin(math.radians(e)),math.cos(math.radians(a))*math.cos(math.radians(e)))
def curve(P,st=.1):   # Catmull-Rom 을 고른 간격으로
    P=np.array(P,float);o=[]
    for i in range(len(P)-1):
        a,b,c,d=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)]
        for t in np.linspace(0,1,40,endpoint=False): o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    o=np.array(o+[P[-1]]);d=np.r_[0,np.cumsum(np.hypot(*np.diff(o[:,:2],axis=0).T))];u=np.arange(0,d[-1],st);return np.stack([np.interp(u,d,o[:,k]) for k in range(o.shape[1])]+[u],1)
# 물길: 오른쪽 위의 빙하에서 왼쪽 아래의 바다까지 내려간다. (방위, 고도)
RIV=[(-31,30.6),(-27.6,29.4),(-25,31),(-22,30.2),(-19.4,31.2),(-17.4,30.4),(-17.0,27.8),(-16.6,25.2),(-13.6,24.3),(-10.2,26.2),(-6.6,27.0),(-2.4,25.9),(2.2,25.6),(5.8,26.8),(9.3,26.6),(13,24.4),(16,22.2),(19.5,22.4),(22.5,20.2),(23.6,17),(25.2,14.2),(27.6,12.5),(30.5,11.2)]
r=curve(RIV);RL=r[-1,2];at=lambda a,e:r[np.argmin(np.hypot(r[:,0]-a,r[:,1]-e)),2]
g_=np.random.default_rng(11);O=[];LN=[]   # O: x,y,z, 흐름 자리 s, 켜지는 차례 d, 종류, 크기.   LN: 실의 꺾은선
def put(a,e,s,d,kind,sz):
    h=cast(EYE,dirv(a,e))
    if h[0] is None or h[3]==2 or h[2]<3: return
    n=np.array(h[1]);v=np.array(dirv(a,e));n=n if n@v<0 else -n;p=np.array(h[0])+n*.05-v*.06
    O.append((*p,s,d,kind,sz,a,e))
def silk(P,s0,d0,w,ds=1.):   # 실: 붙은 자리마다 조금씩 처진다
    c=curve(P,.45);q=[];
    for a,e,u in c:
        h=cast(EYE,dirv(a,e))
        if h[0] is None or h[3]==2 or h[2]<3: q=q and LN.append(q) or [];continue
        v=np.array(dirv(a,e));p=np.array(h[0])-v*.10
        if q and abs(h[2]-q[-1][5])>1.1: LN.append(q);q=[]
        q.append((*p,s0+u*ds,d0+u*ds,h[2],w))
    if len(q)>1: LN.append(q)
# 돌대에서 온 빛이 오르는 길: 북쪽 줄 기둥의 물가에서 기둥머리를 지나 빙하 자리까지. 차례 d 는 음수
CL=[(-17.2,-5.5),(-17.25,2),(-17.2,9),(-17.3,16),(-18.4,20.4),(-22.2,22.6),(-27,24.6),(-30.6,27.4),(-31.2,31)];cl_=curve(CL)[-1,2];silk(CL,0,-cl_,2.6)
silk(RIV,0,0,1.);u=0.
while u<RL:   # 강: 큰 점이 드문드문, 그 사이에 잔점. 바다로 갈수록 넓다
    i=min(int(u/.1),len(r)-1);f=u/RL;w=.16+.40*f*f;t=r[min(i+2,len(r)-1),:2]-r[max(i-2,0),:2];t=t/np.hypot(*t);x=g_.normal(0,w);put(r[i,0]-t[1]*x,r[i,1]+t[0]*x,u,u,0,g_.choice([.22,.40,.75,1.35],p=[.46,.30,.16,.08]));u+=g_.uniform(.10,.42)
sg=lambda a,b,n:[(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t) for t in np.linspace(0,1,n)]
def shape(P,n,s,k,sz,w=.8,dv=.25,nd=()):   # 표식 하나: 실로 이은 선과 그 위의 점
    P=[tuple(p) for p in P];silk(P,s,s,w,dv);c=curve(P,.05)
    for j in range(n): q=c[int(j/(max(n-1,1))*(len(c)-1))];put(q[0],q[1],s+q[2]*dv,s+q[2]*dv,k,sz*g_.uniform(.8,1.2))
# 빙하: 솟은 얼음 봉우리
s=at(-31,30.6);X,Y=-31,30.9
shape([(X-3.2,Y-.8),(X-2.1,Y+1.5),(X-1.4,Y+.2)],6,s,2,.8);shape([(X-1.4,Y+.2),(X-.2,Y+3.3),(X+1.0,Y+.3)],9,s,2,.9);shape([(X+1.0,Y+.3),(X+2.1,Y+2.0),(X+3.2,Y-.5)],7,s,2,.8);put(X-.2,Y+3.35,s,s,2,2.1)
# 협곡: 폭포와 못
s=at(-17,27.8)
for x in(-.55,.5,1.0): shape(sg((-17.1+x,30.0-abs(x)),(-16.7+x*1.2,25.8),6),7,s-2,3,.55,.55,.9)
put(-16.6,25.1,s+3,s+3,3,2.0)
# 저수조: 둥근 천장과 물, 그 가운데 지금 선 자리
s=at(-1.2,25.7);X,Y=-1.2,27.7
ring=[(X+2.5*math.cos(t),Y+1.9*math.sin(t)) for t in np.linspace(0,6.2832,19)];shape(ring,20,s,4,.85,1.,.22);put(X,Y-1.95,s,s,4,2.4)
# 숲: 큰 나무
s=at(9.3,26.6);X,Y=9.3,26.6
shape([(X,Y),(X+.15,Y+1.3),(X,Y+2.4)],5,s,5,.8)
for q,l in((-62,2.3),(-28,2.6),(4,2.7),(34,2.5),(64,2.2)): a=math.radians(q);shape([(X,Y+2.2),(X+l*.55*math.sin(a),Y+2.2+l*.5*math.cos(a)),(X+l*math.sin(a),Y+2.2+l*.92*math.cos(a))],5,s+.6,5,.75,.7,.35)
put(X,Y+2.4,s+.6,s+.6,5,2.2)
# 유적: 물레방아와 홍예
s=at(19.5,22.4);X,Y=20.2,25.0
shape([(X+1.7*math.cos(t),Y+1.7*math.sin(t)) for t in np.linspace(-1.57,4.71,15)],14,s,6,.8,.9,.25)
for q in range(3): a=q*math.pi/3+.3;shape(sg((X-1.6*math.cos(a),Y-1.6*math.sin(a)),(X+1.6*math.cos(a),Y+1.6*math.sin(a)),4),4,s+.8,6,.45,.4,.2)
put(X,Y,s+.8,s+.8,6,2.)
# 바다: 물결 셋과 등대
s=RL
for k in range(3): shape([(29.6-k*.5+x,9.9-k*1.9+.50*math.sin(x*2.1)) for x in np.linspace(-4.4,4.4,22)],12,s+.5+k*.9,7,.55,.95,.22)
shape(sg((32.0,11.8),(32.0,14.9),4),5,s+.5,7,.7,.8,.5);put(32.0,15.6,s+2.2,s+2.2,8,2.83)
o=np.array(O);print('오르는 길',round(cl_,1),'점',len(o),'실',len(LN),sum(map(len,LN)),'강',RL,'마디',[round(at(*p),1) for p in((-31,30.6),(-17,27.8),(-2.4,25.9),(9.3,26.6),(19.5,22.4),(30.5,11.2))])
enc=lambda q:base64.b64encode((np.stack(q,1).round().astype(np.int64)%65536).astype('<u2').T.tobytes()).decode()
Mq=enc([(o[:,0]-230)*1000,(o[:,1]-15)*1000,(o[:,2]+75)*1000,o[:,3]*100+500,o[:,4]*100+500,o[:,5]*256+np.clip(o[:,6]*90,0,255)])
L=np.array([(*p[:5],p[6]*100+(1000 if i==len(q)-1 else 0)) for q in LN for i,p in enumerate(q)])
Sq=enc([(L[:,0]-230)*1000,(L[:,1]-15)*1000,(L[:,2]+75)*1000,L[:,3]*100+500,L[:,4]*100+500,L[:,5]])
if '-w' in sys.argv:
    import re;f='site/act/cistern.js';t=open(f).read();t=re.sub(r"const MAP='[^']*'",lambda m:"const MAP='"+Mq+"'",t);t=re.sub(r"SILK='[^']*'",lambda m:"SILK='"+Sq+"'",t);open(f,'w').write(t)
print('글자',len(Mq),len(Sq))
if len(sys.argv)>2 and sys.argv[2].endswith('.png'):
    T.append(PLB)   # 미리보기: 같은 점을 다른 눈자리와 물에 비친 자리에서 본다
    from PIL import Image,ImageDraw
    def view(E,pit,ref=0,W=640,Hh=360):
        im=np.zeros((Hh//4,W//4,3),np.uint8);F=Hh/2/math.tan(math.radians(30));cp,sp=math.cos(pit),math.sin(pit)
        for j in range(Hh//4):
            for i in range(W//4):
                X=-(i*4+2-W/2)/F;Y=-(j*4+2-Hh/2)/F;d=np.array([X,Y*cp+sp,cp-Y*sp]);h=cast(E,d)
                if h[1] is not None: k=.35+.65*abs(np.array(h[1])@(d/np.linalg.norm(d)));c=np.array([(38,44,48),(74,66,52),(30,60,20),(90,92,96)][h[3]])*k;im[j,i]=c*(.45 if h[0][1]<18 else 1)
        im=Image.fromarray(im).resize((W,Hh));D=ImageDraw.Draw(im)
        def pj(p,rf):
            q=np.array(p[:3],float);
            if rf: q[1]=36-q[1]
            v=q-np.array(E);l=np.linalg.norm(v);h=cast(E if not rf else (E[0],36-E[1],E[2]),(v if not rf else v*[1,-1,1]))
            if rf:   # 물에 비친 점: 물면까지와 물면부터가 모두 트여야 보인다
                t=(18-E[1])/v[1];w=np.array(E)+v*t;a=cast(E,v);b=cast((w[0],18.02,w[2]),np.array(p[:3])-w)
                if (a[2]<l*t-.05) or b[2]<l*(1-t)-.5: return
            elif h[2]<l-.35: return
            z=v[2]*cp+v[1]*sp
            if z<.1: return
            return W/2-v[0]/z*F,Hh/2-(v[1]*cp-v[2]*sp)/z*F
        for rf in(0,1):
            for q in LN:
                g=[pj(p,rf) for p in q]
                for a,b in zip(g,g[1:]):
                    if a and b: D.line([a,b],fill=(30,120,112) if not rf else (24,80,76))
            for p in O:
                a=pj(p,rf)
                if a: k=.6+p[6]*1.1;c=(255,170,80) if p[5]==8 else (120,255,240);D.ellipse([a[0]-k,a[1]-k,a[0]+k,a[1]+k],fill=c if not rf else tuple(int(v*.6) for v in c))
        return im
    V=[((253.9,20.05,-67.7),0),((253.9,20.05,-67.7),.4),((253.9,20.05,-68),-.3),((252.9,20.05,-68.),-.3),((255.4,20.05,-67.4),.2),((247,20.05,-68.),.2)]
    S=Image.new('RGB',(1280,360*3))
    for i,(E,pt) in enumerate(V): S.paste(view(E,pt),(i%2*640,i//2*360))
    S.save(sys.argv[2])
