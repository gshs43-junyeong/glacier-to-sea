"""영혼 나무 원본. 뿌리 하나하나가 줄기를 감고 올라가 가지로 이어지는 가닥들의 묶음이다. 가닥 사이의 골이 껍질 틈이 되고, 빛은 그 결을 따라 달린다.
python spirit_tree.py [clay]  ->  site/spirit.png(뷰어용), spirit_occ.npz(굽기용 가림막)
굽기: from spirit_tree import occluder; for name,V,F,kind in occluder(): 세계 좌표(z 위) 삼각형. kind 'wood' 는 막고 'leaf' 는 잎 뭉치 카드라 tleaf 재질(leaf_c.webp, UV 네 번째 값)로 비치게 한다.
정점 값: uv = (둘레 m/16+.5, 결 따라 잰 거리 (s+16)/48. 뿌리 쪽이 음수), col = 하늘이 트인 정도의 1차 구면함수, irr = (가닥 번호, 흔들림, 골의 깊이), lit = 갈라진 틈의 속"""
import numpy as np,math,os,sys,where
HERE=os.path.dirname(os.path.abspath(__file__))
B=(255.5,54.4)                                             # 줄기 가운데 (세계 x,y)
DROP=[(200,'hemlock',257.0,54.9),(141,'spruce',256.3,50.7),(156,'fir',252.3,50.4),(179,'maple',260.4,54.0),(78,'young',250.3,54.9),(133,'cedar',260.1,50.2)]   # 겹쳐서 빼야 하는 나무 (treesites.json 의 원래 번호, 종류, 세계 x,y)
def dropped(x,y): return any(math.hypot(x-a,y-b)<.3 for _,_,a,b in DROP)
def occluder():
    z=np.load(HERE+'/spirit_occ.npz');return [('영혼 나무',z['V'],z['F'],'wood'),('영혼 나무 잎',z['LV'],z['LF'],'leaf',z['LU'])]
nz=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9);Zu=np.array([0,0,1.])
def smooth(p,step,it=2):
    """꺾은선을 매끈하게 하고 고른 간격으로 다시 나눈다. 넷째 칸부터는 함께 섞는 값"""
    p=np.asarray(p,float)
    for _ in range(it): q=np.empty((2*len(p)-2,p.shape[1]));q[0::2]=p[:-1]*.75+p[1:]*.25;q[1::2]=p[:-1]*.25+p[1:]*.75;p=np.concatenate([p[:1],q[1:-1],p[-1:]])
    l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p[:,:3],axis=0),axis=1))];n=max(3,int(l[-1]/step)+1);s=np.linspace(0,l[-1],n);return np.stack([np.interp(s,l,p[:,k]) for k in range(p.shape[1])],1),s
def main(clay=False):
    import bpy,mathutils;from mathutils.bvhtree import BVHTree
    from scipy.spatial import cKDTree
    from scipy.ndimage import gaussian_filter,map_coordinates
    from skimage.measure import marching_cubes
    sys.path.insert(0,HERE)
    from terrain import h
    from layout import SKY,forest,curve
    from real import noise3
    import zpk
    g=np.random.default_rng(77);hh=lambda x,y:h(np.atleast_1d(x).astype(float),np.atleast_1d(y).astype(float));h1=lambda x,y:float(hh(x,y)[0]);R0=3.42
    zc=np.array([h1(SKY[0]+R0*math.cos(q),SKY[1]+R0*math.sin(q)) for q in np.linspace(0,2*np.pi,73)]);TOP=float(np.median(zc))+.62+.205   # 갓돌 윗면
    def gz(x,y):   # 뿌리가 얹히는 바닥: 우물 안쪽은 비어 있다
        r=math.hypot(x-SKY[0],y-SKY[1])
        if r<3.9: a=math.atan2(y-SKY[1],x-SKY[0])%(2*np.pi);return float(np.interp(a,np.linspace(0,2*np.pi,73),zc))
        return h1(x,y)
    Z0=h1(B[0]+.4,B[1]+.3);b0=np.array([*B,Z0]);print('밑동 높이 %.2f 갓돌 %.2f'%(Z0,TOP));ga=math.atan2(66-SKY[1],254-SKY[0])
    ST=[]   # 가닥: dict(p,r,s,ref,id)
    # ---------- 큰 가지의 가운데 선 (밑동 기준 x 서, y 남, z 위, 반지름)
    LM=[[(0,.2,4.6,.62),(-.45,1.3,6.9,.56),(-1.7,3.0,7.9,.47),(-2.7,5.3,8.1,.40),(-2.3,7.9,9.6,.29),(-3.2,10.0,10.9,.17),(-2.9,11.3,12.6,.09)],
        [(.3,-.1,4.8,.66),(1.5,-.5,7.0,.56),(3.2,-1.3,8.2,.46),(5.1,-1.0,8.6,.37),(6.5,.3,10.4,.26),(8.2,.6,11.6,.16),(8.7,1.6,13.4,.08)],
        [(-.3,0,4.6,.64),(-1.8,-.1,6.4,.55),(-3.4,.9,7.2,.46),(-5.0,.6,9.1,.35),(-6.3,-.8,9.8,.25),(-7.9,-.6,11.8,.15),(-8.4,-1.8,13.2,.08)],
        [(.1,-.3,5.2,.60),(.9,-1.7,7.8,.50),(.4,-3.3,9.9,.40),(1.3,-4.6,11.6,.29),(.7,-6.3,13.3,.18),(1.4,-7.2,15.4,.08)],
        [(0,0,5.0,.78),(-.4,.2,7.8,.66),(.45,.5,10.2,.54),(-.25,-.2,12.6,.42),(.7,-.5,14.8,.31),(.1,.3,17.0,.20),(.5,.1,19.0,.09)],
        [(.4,.3,5.0,.52),(1.6,1.0,7.6,.45),(3.6,1.5,8.9,.37),(5.0,3.2,10.0,.28),(6.9,3.9,11.9,.18),(7.4,5.3,13.6,.08)],
        [(-.4,-.3,5.4,.50),(-1.5,-1.6,8.0,.42),(-2.4,-3.2,10.6,.32),(-4.2,-4.0,12.0,.23),(-4.7,-5.4,14.0,.12)],
        [(-.7,.6,3.5,.36),(-1.55,1.35,4.15,.33),(-2.1,1.85,4.95,.27),(-2.2,2.0,5.5,.25)]]   # 마지막은 오래전에 부러진 가지
    LIMB=[]
    for k,q in enumerate(LM):
        q=np.array(q);p,s=smooth(np.c_[q[:,:3]+b0,q[:,3]],.13);t=s/s[-1]
        if k<7: w=np.stack([noise3(np.stack([s*.0+k*9+j*3.3,s,s*0+1.],1),1.15,2) for j in range(3)],1);p[:,:3]+=w*.20*np.clip(s/2.5-.3,0,1)[:,None]*np.clip(1.3-t,.25,1)[:,None];p[:,3]*=1+.10*noise3(np.stack([s,s*0+k*5.,s*0],1),.7,2)
        LIMB.append((p,s))
    # ---------- 줄기를 이루는 가닥 12 개: 뿌리 끝 -> 밑동 -> 줄기를 감고 -> 큰 가지
    aw=math.atan2(SKY[1]-B[1],SKY[0]-B[0]);RT=[]
    def arc(sg,a_end,rad=4.16):   # 우물돌 바깥을 감싸 도는 뿌리
        a0=math.atan2(B[1]-SKY[1],B[0]-SKY[0]);L=[]
        for t in np.linspace(.13,1,9): a=a0+sg*t*a_end;rr=rad+.18*math.sin(t*9+sg)+(.35 if t<.2 else 0);L.append((SKY[0]+rr*math.cos(a),SKY[1]+rr*math.sin(a)))
        return L
    spec=[]   # (방위, 종류)
    for k,(da,kind) in enumerate([(-.62,'E'),(-.20,'well'),(.20,'well2'),(.60,'W'),(1.12,''),(1.62,''),(2.15,''),(2.70,''),(-2.95,''),(-2.42,''),(-1.80,''),(-1.18,'')]): spec.append((aw+da,kind))
    TW=1.15
    def trunkring(z,k):   # 줄기에서 가닥 가운데가 놓이는 자리
        a=spec[k][0]+TW*(z-.4)/6.*(1 if z>.4 else .4)+.16*math.sin(z*1.3+k*2.1);r=np.interp(z,(0,.6,1.4,2.6,4.2,5.6),(1.20,1.07,.95,.86,.81,.83))*(1+.10*math.sin(k*2.6+z*.7));c=np.array([.10*math.sin(z*.8),.08*math.sin(z*.6+1)]);return np.array([math.cos(a)*r+c[0],math.sin(a)*r+c[1],z])
    grp=[0,5,5,1,1,3,3,6,6,2,2,0]
    for k,(a,kind) in enumerate(spec):
        ra=.41+.10*math.sin(k*3.7+.5);up=[(*(trunkring(z,k)+b0),ra*np.interp(z,(1.6,3,5),(1.02,.96,.88))) for z in np.arange(1.7,5.5,.5)]
        lp,ls=LIMB[grp[k]];j=np.searchsorted(lp[:,2]-Z0,6.0);tg=nz(np.gradient(lp[:,:3],axis=0));last=np.array(up[-1][:3]);off=last-lp[np.abs(lp[:,2]-last[2]).argmin(),:3]
        for m,i in enumerate(range(j,min(j+26,len(lp)),4)):   # 큰 가지에 스며들며 가늘어진다
            f=1-(m+1)/7.;o=off-tg[i]*(off@tg[i]);an=.5*m;o=o*math.cos(an)+np.cross(tg[i],o)*math.sin(an);o=nz(o)*lp[i,3]*(.72*f+.18);up.append((*(lp[i,:3]+o),ra*(.80*f+.12)))
        d=np.array([math.cos(a),math.sin(a)]);rr=[];ext=0
        if kind in('E','W'):
            sg=(1 if kind=='W' else -1);sg=-sg if ((SKY[0]+math.cos(math.atan2(B[1]-SKY[1],B[0]-SKY[0])+.3))-B[0])*d[0]<0 else sg
            a0=math.atan2(B[1]-SKY[1],B[0]-SKY[0]);sg=1 if ((np.array([math.cos(a0+.5),math.sin(a0+.5)])-np.array([math.cos(a0),math.sin(a0)]))@d)>0 else -1
            en=abs(((ga-a0)*sg)%(2*np.pi))-(1.42 if kind=='W' else 1.0);pts=arc(sg,en);n=len(pts)
            rr.append((*(B+d*1.35),gz(*(B+d*1.35))+1.02,.44));rr.append((*(B+d*1.95),gz(*(B+d*1.95))+.62,.40))
            for i,(x,y) in enumerate(pts): t=i/(n-1);R=.36*(1-t)+.13;rr.append((x,y,gz(x,y)+R*.55+.10+.10*math.sin(i*.9+k)*(1 if 0<i<n-1 else 0),R))
            if kind=='W':   # 끝이 갓돌을 넘어 우물 안으로 손을 뻗는다. 걷는 이가 가장 먼저 만나는 뿌리
                a=a0+sg*(en+.10)
                for r_,z,R in((4.02,TOP-.25,.15),(3.72,TOP+.10,.145),(3.35,TOP+.13,.13),(2.98,TOP+.04,.11),(2.84,TOP-.55,.09),(2.88,TOP-1.4,.07),(2.70,TOP-2.3,.05),(2.6,TOP-2.9,.03)): a+=.05*sg;rr.append((SKY[0]+r_*math.cos(a),SKY[1]+r_*math.sin(a),z,R))
            else:
                a=a0+sg*(en+.06);rr.append((SKY[0]+4.5*math.cos(a),SKY[1]+4.5*math.sin(a),gz(SKY[0]+4.5*math.cos(a),SKY[1]+4.5*math.sin(a))-.03,.10));a+=sg*.12;rr.append((SKY[0]+4.9*math.cos(a),SKY[1]+4.9*math.sin(a),gz(SKY[0]+4.9*math.cos(a),SKY[1]+4.9*math.sin(a))-.12,.05))
        elif kind in('well','well2'):
            w=kind=='well';c=np.array(SKY)-B;q=B+d*1.45;rr+=[(*(B+d*1.25),TOP+.75,.45),(*(B+d*1.62),TOP+.40,.40)];a=math.atan2(B[1]+d[1]*1.62-SKY[1],B[0]+d[0]*1.62-SKY[0]);dr=-1 if w else 1
            P=[(3.62,TOP+.27,.35),(3.25,TOP+.25,.32),(2.92,TOP+.10,.28),(2.72,TOP-.45,.25),(2.78,TOP-1.2,.22),(2.62,TOP-2.0,.20),(2.42,TOP-2.7,.17),(2.05,28.0,.15),(1.90,27.2,.13)]+([(1.72,25.8,.10),(1.80,24.2,.075),(1.55,22.4,.052),(1.62,20.4,.034),(1.5,18.3,.018)] if w else [(1.95,26.0,.09),(1.7,24.6,.055),(1.78,23.2,.025)])
            for i,(r_,z,R) in enumerate(P): a+=dr*(.05 if i<3 else .10);rr.append((SKY[0]+r_*math.cos(a),SKY[1]+r_*math.sin(a),z,R))
        else:
            L=g.uniform(4.2,7.6);an=a;x,y=B+d*1.1;n=int(L/.55);rb=.42*g.uniform(.85,1.15);wob=g.uniform(0,6.3)
            for i in range(n+1):
                t=i/n;q=1.1+L*t;hgt=1.25*math.exp(-(q-1.1)/.62)+rb*(.42-.75*t)+.10*math.sin(i*.8+wob)*(1-t)*(t>.15);R=rb*((1-t)**.85*.95+.09)
                rr.append((x,y,gz(x,y)+hgt-(.18*t*t),R));an+=g.normal(0,.20);x+=math.cos(an)*L/n;y+=math.sin(an)*L/n
        pts=rr[::-1]+up;p,s=smooth(pts,.11);i0=np.argmin(np.abs(s-np.linalg.norm(np.diff(smooth(rr[::-1],.05)[0][:,:3],axis=0),axis=1).sum()));s=s-s[i0];ws=np.clip(-s/1.2,0,1)
        w=np.stack([noise3(np.stack([s,s*0+k*11.+j*4,s*0],1),.55,2) for j in range(3)],1)*[1,1,.35];p[:,:3]+=w*(.07*ws*np.clip(p[:,3]/.2,.3,1.2))[:,None]
        ST.append(dict(p=p[:,:3],r=np.maximum(p[:,3],.016),s=s,mode='trunk',root=kind));RT.append((k,p,s))
    # 곁뿌리: 큰 뿌리에서 갈라진다
    for k,p,s in list(RT):
        kind=spec[k][1]
        g3=np.random.default_rng(31+k)
        for m in range(3 if kind=='' else 4 if kind in('E','W') else 11):
            if kind in('well','well2'):   # 우물 안에서 갈라져 늘어지는 잔뿌리. 길이와 벌어짐을 달리해 손가락처럼 보이지 않게 한다
                c=np.where((p[:,2]<TOP-.6)&(p[:,2]>25.2))[0];gg=g if m<3 else g3;i=c[int((m+.5)/3*len(c)) if m<3 else int(g3.uniform(.02,.95)*len(c))];x,y,z,R=p[i];L=gg.uniform(1.6,3.4);K_=(.050,.030,.075)[m] if m<3 else g3.uniform(.03,.15);L=((1.6,1.1,2.4) if kind=='well' else (1.4,4.6,2.5))[m]+.25*L if m<3 else g3.uniform(.8,4.6);R=R if m<3 else g3.uniform(.030,.062);q=[(x,y,z,R*.62)];a=math.atan2(y-SKY[1],x-SKY[0])+0.;r_=math.hypot(x-SKY[0],y-SKY[1]);sg=gg.choice([-1,1])
                for j in range(1,7): t=j/6;a+=sg*K_*(1-t*.6);zz=z-L*t;lim=2.80-.10*abs(math.sin(j)) if zz>28.8 else 2.15;r2=min(r_+.05*j,lim) if zz>27.6 else r_-.05*j;q.append((SKY[0]+r2*math.cos(a),SKY[1]+r2*math.sin(a),zz,R*.62*(1-t)+.012))
            else:
                c=np.where((s<-.9)&(s>s[0]*.80)&(p[:,2]<TOP+.0))[0]
                if len(c)<4: continue
                i=c[int(g.random()*len(c))];x,y,z,R=p[i];dd=nz(p[max(i-4,0),:2]-p[min(i+4,len(p)-1),:2]);sg=g.choice([-1,1]) if kind=='' else (1 if (np.array([-dd[1],dd[0]])@(p[i,:2]-np.array(SKY)))>0 else -1);an=math.atan2(dd[1],dd[0])+sg*g.uniform(.45,.95);L=g.uniform(1.1,2.9) if kind=='' else g.uniform(.7,1.3);n=6;q=[(x,y,z,R*.66)]
                for j in range(1,n+1): t=j/n;x+=math.cos(an)*L/n;y+=math.sin(an)*L/n;an+=g.normal(0,.22);RR=R*.66*(1-t)**.8+.022;q.append((x,y,gz(x,y)+RR*(.5-1.1*t)+.05*math.sin(j*2.)*(1-t),RR))
            q,sq=smooth(q[::-1],.10);sq=sq-sq[-1]+s[i];ST.append(dict(p=q[:,:3],r=q[:,3],s=sq,mode='root',root=kind,host=k))
    # 심재: 가닥 사이가 뚫리지 않게 속을 채운다
    z=np.arange(-.6,6.2,.25);ST.append(dict(p=np.stack([.10*np.sin(z*.8),.08*np.sin(z*.6+1),z],1)+b0,r=np.interp(z,(-.6,.8,2.5,5.5),(1.10,.92,.80,.74)),s=z,mode='core',root=''))
    for k,(p,s) in enumerate(LIMB):
        z=np.linalg.norm(np.diff(p[:,:3],axis=0),axis=1).sum();s=s+float(LM[k][0][2]);m=p[:,3]>.085;ST.append(dict(p=p[m,:3],r=p[m,3],s=s[m],mode='limb',root='',limb=k))
    for i,q in enumerate(ST): q['id']=i
    print('가닥',len(ST),'끝 거리 %.1f ~ %.1f'%(min(q['s'].min() for q in ST),max(q['s'].max() for q in ST)))
    # ---------- 거리장
    A=[];Bb=[];RA=[];RB=[];SA=[];SB=[];ID=[];RF=[]
    def refs(q):
        t=nz(np.gradient(q['p'],axis=0));n=len(t)
        if q['mode'] in('trunk','core'): o=q['p']-b0;o[:,2]=0;up=np.clip((q['p'][:,2]-Z0-.8)/1.0,0,1)*(np.hypot(o[:,0],o[:,1])<1.8);v=nz(nz(o)*up[:,None]+Zu*(1-up)[:,None]+1e-6)
        elif q['mode']=='root': v=np.tile(Zu,(n,1))
        else: v=np.tile(-Zu,(n,1))+nz(b0*[1,1,0]-q['p']*[1,1,0])*.02
        if q['root'] in('well','well2','W'):   # 우물 안에서는 가운데 쪽이 앞면
            c=np.array([*SKY,0])-q['p'];c[:,2]=0;f=np.clip((TOP-.1-q['p'][:,2])/.5,0,1)*(np.hypot(c[:,0],c[:,1])<3.1);v=nz(v*(1-f)[:,None]+nz(c)*f[:,None])
        return nz(v-t*(v*t).sum(1,keepdims=True)+1e-9)
    for q in ST:
        n=len(q['p']);v=refs(q);A.append(q['p'][:-1]);Bb.append(q['p'][1:]);RA.append(q['r'][:-1]);RB.append(q['r'][1:]);SA.append(q['s'][:-1]);SB.append(q['s'][1:]);ID.append(np.full(n-1,q['id']));RF.append(v[:-1])
    pl=[]   # 판뿌리: 뿌리 밑을 얇은 판으로 땅까지 채운다
    for q in ST[:12]:
        if q['root'] in('well','well2'): continue
        for i in range(0,len(q['p']),1):
            x,y,z=q['p'][i];gr=gz(x,y)
            if q['s'][i]<.35 and z-q['r'][i]*.4>gr-.05 and q['p'][i,2]<Z0+2.4: pl.append((q['p'][i],[x,y,gr-.25],q['r'][i]*.50,q['r'][i]*.62,q['s'][i],q['id']))
    npl=len(pl);A=np.concatenate(A+[np.array([p[0] for p in pl])]);Bb=np.concatenate(Bb+[np.array([p[1] for p in pl],float)]);RA=np.concatenate(RA+[np.array([p[2] for p in pl])]);RB=np.concatenate(RB+[np.array([p[3] for p in pl])]);SA=np.concatenate(SA+[np.array([p[4] for p in pl])]);SB=np.concatenate(SB+[np.array([p[4] for p in pl])]);ID=np.concatenate(ID+[np.array([p[5] for p in pl])]);RF=np.concatenate(RF+[np.zeros((npl,3))]);PL=np.r_[np.zeros(len(A)-npl,bool),np.ones(npl,bool)]
    core=[q['id'] for q in ST if q['mode']=='core'][0];print('조각',len(A),'판',npl)
    # 갈라진 틈: 우물과 길을 바라보는 남쪽, 결을 따라 비스듬히
    CZ=np.linspace(.55,4.15,30);cu=(CZ-CZ[0])/(CZ[-1]-CZ[0]);CA=aw-.08+TW*(CZ-.4)/6.+.10*np.sin(CZ*2.3);CW=.165*np.sin(np.pi*np.clip(cu,0,1)**.75)**.8+.004;CI=np.stack([np.cos(CA)*.25,np.sin(CA)*.25,CZ],1)+b0;CO=np.stack([np.cos(CA)*2.2,np.sin(CA)*2.2,CZ+.05],1)+b0
    BU=[]   # 옹이: 부푼 혹과 가운데 패인 자리
    for a,z,R,dp in((aw-.75,2.35,.40,.6),(aw+1.25,3.2,.34,.0),(aw+2.3,1.7,.46,.7),(aw-1.9,2.9,.42,.5),(aw-.25,4.35,.30,.8),(aw+.95,1.25,.30,.0),(aw-1.35,1.35,.34,.0),(aw+3.0,4.0,.36,.6)): BU.append((np.array([math.cos(a)*1.17,math.sin(a)*1.17,z])+b0,np.array([math.cos(a),math.sin(a),.12]),R,dp))
    _p=LIMB[7][0][:,:3];_i=int(len(_p)*.74);STUB=_p[_i];STX=nz(_p[_i+3]-_p[_i-3])
    LIMS=np.array([q['mode']=='limb' for q in ST]);TRK=np.array([q['mode']=='trunk' for q in ST]);S0=np.array([q['s'][0] for q in ST]);S1=np.array([q['s'][-1] for q in ST])   # 가지가 줄기 속에서 시작하는 자리는 줄기 가닥의 결을 쓴다
    seg=lambda P,a,b:np.clip(((P-a)*(b-a)).sum(-1)/np.maximum(((b-a)**2).sum(-1),1e-9),0,1)
    CELL=.7;mid=(A+Bb)/2;hl=np.linalg.norm(Bb-A,axis=1)/2;rm=np.maximum(RA,RB);sk=cKDTree(mid)
    def field(P,full=False):
        """부드럽게 합친 거리. full 이면 (거리, 가닥, 결 거리, 둘레, 골, 틈 속)"""
        P=np.asarray(P,float);n=len(P);D=np.full(n,9.);W_=np.zeros((n,4));O=np.zeros((n,5)) if full else None;c=np.floor(P/CELL).astype(int);u,inv=np.unique(c,axis=0,return_inverse=True);inv=inv.ravel();od=np.argsort(inv);sp=np.split(od,np.cumsum(np.bincount(inv))[:-1]);cc=(u+.5)*CELL
        for q,ctr in zip(sp,cc):
            i=np.array(sk.query_ball_point(ctr,CELL*.87+1.75));
            if not len(i): continue
            i=i[np.linalg.norm(mid[i]-ctr,axis=1)-hl[i]-rm[i]<CELL*.87+.40]
            if not len(i): continue
            X=P[q][:,None];a,b=A[i][None],Bb[i][None];t=seg(X,a,b);v=X-(a+(b-a)*t[...,None]);l=np.linalg.norm(v,axis=2);d=l-(RA[i]*(1-t)+RB[i]*t);ids=ID[i];U=np.unique(ids);M=np.full((len(q),len(U)),9.);J=np.zeros((len(q),len(U)),int)
            for j,w in enumerate(U): m=np.where(ids==w)[0];J[:,j]=m[d[:,m].argmin(1)];M[:,j]=d[np.arange(len(q)),J[:,j]]
            kk=.060;mn=M.min(1);D[q]=mn-kk*np.log(np.exp(-(M-mn[:,None])/kk).sum(1));f=np.arange(len(q));c1=M.argmin(1);jj=J[f,c1];ii=i[jj];tt=t[f,jj];vv=v[f,jj];ax_=nz(Bb[ii]-A[ii]);rf=np.where(PL[ii][:,None],[[1.,0,0]],RF[ii]);sd=np.cross(ax_,rf);rr=RA[ii]*(1-tt)+RB[ii]*tt;hd=nz(np.stack([(vv*rf).sum(1),(vv*sd).sum(1)],1));hd=np.where(PL[ii][:,None],np.stack([(P[q]@[.7,.7,0]),P[q][:,2]*1.5],1),hd*np.maximum(rr,.06)[:,None]);W_[q]=np.stack([hd[:,0],hd[:,1],SA[ii]*(1-tt)+SB[ii]*tt,U[c1]*3.71],1)
            if full:
                sN=SA[i][J]*(1-t[f[:,None],J])+SB[i][J]*t[f[:,None],J];M2=M+np.where(U==core,.30,0)[None]+np.where(LIMS[U],1.,0)[None]*np.clip(1-(sN-S0[U][None])/2.0,0,1)*.9+np.where(TRK[U],1.,0)[None]*np.clip(1-(S1[U][None]-sN)/.8,0,1)*.5;o=M2.argsort(1);f=np.arange(len(q));j1=o[:,0];jj=J[f,j1];ii=i[jj];tt=t[f,jj];s=SA[ii]*(1-tt)+SB[ii]*tt;vv=v[f,jj];e=nz(Bb[ii]-A[ii]);ref=RF[ii];sd=np.cross(e,ref);th=np.arctan2((vv*sd).sum(1),(vv*ref).sum(1));rr=RA[ii]*(1-tt)+RB[ii]*tt;uu=th*rr
                p_=PL[ii]
                if p_.any(): dr=A[ii][:,2]-P[q][:,2];w=nz(np.gradient(ST[0]['p'],axis=0))[0];sgn=np.zeros(len(q));k_=np.where(p_)[0]
                if p_.any():
                    for z in k_: st=ST[ids[jj[z]]];m=np.abs(st['p']-A[ii[z]]).sum(1).argmin();tg=st['p'][min(m+1,len(st['p'])-1)]-st['p'][max(m-1,0)];sgn[z]=np.sign(tg[0]*vv[z,1]-tg[1]*vv[z,0]);uu[z]=-sgn[z]*(1.57*RA[ii[z]]*2+dr[z])
                gap=(M2[f,o[:,1]]-M2[f,j1]) if len(U)>1 else np.full(len(q),1.);O[q]=np.stack([U[j1],s,uu,np.exp(-np.maximum(gap,0)/.055),np.zeros(len(q))],1)
        near=np.abs(D)<.5;X=P[near];d=D[near];hz=X[:,2]-Z0
        for c_,ax,R,dp in BU:
            v=X-c_;l=np.linalg.norm(v*[1,1,.85],axis=1)-R;kk=.10;d=-kk*np.log(np.exp(-d/kk)+np.exp(-l/kk))
            if dp: al=(v@ax);rd=np.linalg.norm(v-al[:,None]*ax,axis=1);dimp=np.sqrt(rd**2+((al-R*.95)*.8)**2)-R*.40;kk=.05;d=kk*np.log(np.exp(d/kk)+np.exp(-dimp*dp/kk*1.0))
        lo=noise3(X,1.1,2);d=d-.045*lo*np.clip(hz/1.5+1,.3,1);w_=W_[near];rid=noise3(np.stack([w_[:,0],w_[:,1]+w_[:,3],w_[:,2]*.15+w_[:,3]],1),.25,2);fine=noise3(X*[1,1,.45],.13,2);thk=np.clip(np.hypot(w_[:,0],w_[:,1]-0)/.22,.25,1);d=d+(.135*np.clip(.42-np.abs(rid),0,1)-.030)*thk+.008*fine
        q_=X-STUB;al=q_@STX;m=(np.linalg.norm(q_,axis=1)<1.2)
        if m.any(): sp_=noise3(np.stack([w_[m,0]*1.,w_[m,1]*1.,w_[m,3]],1),.085,2);cut=al[m]-.05-.22*np.abs(sp_)-.10*sp_;rd=np.linalg.norm(q_[m]-al[m][:,None]*STX,axis=1);hol=.15-rd-np.clip(-al[m]-.1,0,1)*.28;cut=np.maximum(cut,np.where(al[m]>-.5,hol,-9));d[m]=np.maximum(d[m],cut)
        # 틈과 그 속의 빈 자리
        cl=np.full(len(X),9.);m=(np.linalg.norm(X[:,:2]-B,axis=1)<2.6)&(hz>.2)&(hz<4.6)
        if m.any():
            Y=X[m][:,None];a,b=CI[None],CO[None];t=seg(Y,a,b);l=np.linalg.norm(Y-(a+(b-a)*t[...,None]),axis=2)-CW[None]*(1.25-.45*t);e=l.min(1)+noise3(X[m],.35,2)*.035;hv=np.linalg.norm((X[m]-(b0+[.05,.05,2.2]))/[.50,.50,1.55],axis=1)-1.;e=np.minimum(e,hv*.5+.02*noise3(X[m],.3,2));cl[m]=e
        kk=.035;d2=kk*np.log(np.exp(np.clip(d/kk,-60,60))+np.exp(np.clip(-cl/kk,-60,60)));D[near]=d2
        if full: O[near,4]=np.clip((.02-cl+ (d<-.03)*.04)/.06,0,1)*(cl<.05);return D,O
        return D
    # ---------- 표면 뽑기: 표면 가까운 칸만 계산한다
    VX=.05;BK=16;lo_=np.minimum(A,Bb).min(0)-.9;cells=set();cr=BK*VX
    for a,b,r in zip(A,Bb,rm):
        for t in np.linspace(0,1,max(2,int(np.linalg.norm(b-a)/.3)+1)): p=a+(b-a)*t;l0=np.floor((p-r-.22-lo_)/cr).astype(int);h0=np.floor((p+r+.22-lo_)/cr).astype(int);cells.update((i,j,k) for i in range(l0[0],h0[0]+1) for j in range(l0[1],h0[1]+1) for k in range(l0[2],h0[2]+1))
    ax=np.arange(BK+1)*VX;G=np.stack(np.meshgrid(ax,ax,ax,indexing='ij'),-1).reshape(-1,3);Vs=[];Fs=[];n=0;C=np.array(sorted(cells));print('칸',len(C))
    far=np.stack(np.meshgrid(*[np.linspace(0,cr,5)]*3,indexing='ij'),-1).reshape(-1,3);ko=[]
    for i in range(0,len(C),64): o=C[i:i+64]*cr+lo_;d=field((o[:,None]+far).reshape(-1,3)).reshape(len(o),-1);ko.append((d.min(1)<.26)&(d.max(1)>-.26))
    C=C[np.concatenate(ko)];print('표면 칸',len(C))
    for i in range(0,len(C),24):
        o=C[i:i+24]*cr+lo_;D=field((o[:,None]+G).reshape(-1,3)).reshape(len(o),BK+1,BK+1,BK+1)
        for c,d in zip(o,D):
            if d.min()>=0 or d.max()<=0: continue
            v,f,_,_=marching_cubes(d,0.,spacing=(VX,)*3);Vs.append(v+c);Fs.append(f+n);n+=len(v)
    V=np.concatenate(Vs);F=np.concatenate(Fs);k,ix,inv=np.unique(np.round(V/1e-4).astype(np.int64),axis=0,return_index=True,return_inverse=True);V=V[ix];F=inv.ravel()[F];F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])];print('원본 삼각형',len(F))
    gd=np.array(hh(V[:,0],V[:,1]));rw=np.hypot(V[:,0]-SKY[0],V[:,1]-SKY[1]);bur=(V[:,2]<gd-.14)&(rw>3.9);F=F[~bur[F].all(1)]
    cen=V[F].mean(1);inner=np.zeros(len(F),bool)
    def deci(V,F,n):
        u,inv=np.unique(F,return_inverse=True);me=bpy.data.meshes.new('m');me.from_pydata(V[u].tolist(),[],inv.reshape(-1,3).tolist());ob=bpy.data.objects.new('m',me);bpy.context.scene.collection.objects.link(ob);m=ob.modifiers.new('d','DECIMATE');m.ratio=min(1,n/len(F));dg=bpy.context.evaluated_depsgraph_get();e=ob.evaluated_get(dg).to_mesh();v=np.empty(len(e.vertices)*3);e.vertices.foreach_get('co',v);e.calc_loop_triangles();f=np.empty(len(e.loop_triangles)*3,np.int32);e.loop_triangles.foreach_get('vertices',f);bpy.data.objects.remove(ob);return v.reshape(-1,3),f.reshape(-1,3)
    well=(np.hypot(cen[:,0]-SKY[0],cen[:,1]-SKY[1])<3.05)&(cen[:,2]<TOP-.25)
    print('우물 속',well.sum());core_=(np.hypot(cen[:,0]-SKY[0],cen[:,1]-SKY[1])<3.05)&(cen[:,2]<TOP-.45);L=[deci(V,F[~core_],33000),deci(V,F[well],3600)]
    np.savez(where.tmp()+'sp_raw.npz',**{f'{a}{i}':x for i,q in enumerate(L) for a,x in zip('VF',q)})
    # ---------- 잔가지: 큰 가지에서 빛을 찾아 뻗는다
    colm=lambda X:np.hypot(X[:,0]-SKY[0]-.23*(X[:,2]-30),X[:,1]-SKY[1]+.20*(X[:,2]-30))   # 저수조 빛기둥이 지나는 길
    LB=[];
    for k,(p,s) in enumerate(LIMB[:7]):
        t=s/s[-1]
        for u,rad,up in((1.,1.9,.5),(.88,2.1,1.0),(.74,2.0,1.4),(.60,1.7,1.7),(.46,1.3,1.8)):
            q=p[np.abs(t-u).argmin(),:3]
            for j in range(2 if u>.6 else 1): a=g.uniform(0,6.28);o=np.array([math.cos(a),math.sin(a),0])*g.uniform(.5,1.9)*(1.2-.5*(u==1.));LB.append((*(q+o+[0,0,up*g.uniform(.4,1.1)]),rad*g.uniform(.72,1.12),g.uniform(.46,.66)))
    for _ in range(4000):   # 덩이 사이의 빈 곳을 메운다. 수관은 아래가 넓고 위가 둥글다
        a=g.uniform(0,6.28);z=g.uniform(8.5,19.);q=7.6*math.sqrt(max(0,1-((z-10.)/10.)**2) if z>10 else 1)*g.uniform(.25,1)**.5;c=b0+[q*math.cos(a)-.3,q*math.sin(a)-.4,z];r=g.uniform(1.5,2.2)
        if min(math.dist(c,l[:3])-.62*(l[3]+r) for l in LB)<0: continue
        LB.append((*c,r,g.uniform(.45,.62)))
        if len(LB)>78: break
    print('덩이',len(LB));LB=np.array(LB);w=LB[:,3]**2.3;w/=w.sum();AT=[]
    for l,k in zip(LB,(w*30000).astype(int)): q=nz(g.normal(size=(k,3)))*g.uniform(.3,1,(k,1))**.45*l[3];q[:,2]*=l[4];AT.append(q+l[:3])
    AT=np.concatenate(AT);AT=AT[(colm(AT)>2.5)&(AT[:,2]>Z0+6.2)];N=[];par=[];rad=[];ss=[]
    for k,(p,s) in enumerate(LIMB[:7]):
        ii=np.arange(int(1.9/.13),len(p),3);b=None
        for i in ii: N.append(p[i,:3]);par.append(-1 if b is None else b);rad.append(p[i,3]);ss.append(s[i]+LM[k][0][2]);b=len(N)-1
    nl=len(N);dirs=[nz(N[i]-N[par[i]]) if par[i]>=0 else Zu for i in range(nl)];SD=.40
    for it in range(75):
        t=cKDTree(np.array(N));d,i=t.query(AT);k=d>.52;AT,d,i=AT[k],d[k],i[k]
        if not len(AT): break
        o=np.argsort(i);u,st=np.unique(i[o],return_index=True);new=0
        for j,idx in zip(u,np.split(o,st[1:])):
            v=nz(nz(AT[idx]-N[j]).mean(0)+dirs[j]*.40+Zu*.05+g.normal(0,.26,3));q=N[j]+v*SD
            if t.query(q)[0]<SD*.5: continue
            par.append(j);N.append(q);dirs.append(v);ss.append(ss[j]+SD);rad.append(0);new+=1
        if not new: break
    N=np.array(N);n=len(N);ch=[[] for _ in range(n)]
    for k in range(nl,n): ch[par[k]].append(k)
    r=np.zeros(n);tip=np.zeros(n,int)
    for k in range(n-1,nl-1,-1): r[k]=sum(r[c]**2.2 for c in ch[k])**(1/2.2) if ch[k] else .011;tip[k]=1+max([tip[c] for c in ch[k]],default=-1)
    CH=[]
    for b in range(nl):
        st=[(k,b) for k in ch[b]]
        while st:
            k,f=st.pop();c=[f,k]
            while ch[k]: o=sorted(ch[k],key=lambda q:-r[q]);st+=[(q,k) for q in o[1:]];k=o[0];c.append(k)
            CH.append(c)
    TB=[[],[],[],[]];nv=0;nt=0
    for c in CH:
        c=np.array(c);rr=r[c].copy();rr[0]=min(rr[1]*1.5,rad[c[0]]*.8) if c[0]<nl else min(rr[1]*1.2,r[c[0]]);
        if c[0]<nl: rr=np.minimum(rr,rad[c[0]]*.75)
        if rr.max()<.0235: continue
        c=c[:max(2,int((rr>.0125).sum()))];rr=rr[:len(c)];P=N[c].copy();P[1:-1]=P[1:-1]*.6+(P[:-2]+P[2:])*.2;ix=np.unique(np.r_[0,1,np.arange(2,len(c),2),len(c)-1]);P=P[ix];rr=rr[ix];S_=np.array(ss)[c][ix];sd=6 if rr.max()>.075 else 4 if rr.max()>.038 else 3;d=nz(np.gradient(P,axis=0));a=nz(np.cross(d[0],Zu)+1e-6);T=np.linspace(0,2*np.pi,sd+1);m=len(P);VV=[];NN=[];UU=[]
        for i in range(m): a=nz(a-d[i]*(a@d[i]));b=np.cross(d[i],a);q=a*np.cos(T)[:,None]+b*np.sin(T)[:,None];VV.append(P[i]+q*rr[i]);NN.append(q);UU.append(np.stack([(T-np.pi)*max(rr.max(),.05),np.full(sd+1,S_[i])],1))
        i=np.arange(m-1)[:,None]*(sd+1)+np.arange(sd);f=np.concatenate([np.stack([i,i+1,i+sd+2],-1).reshape(-1,3),np.stack([i,i+sd+2,i+sd+1],-1).reshape(-1,3)]);TB[0].append(np.concatenate(VV));TB[1].append(f+nv);TB[2].append(np.concatenate(NN));TB[3].append(np.concatenate(UU));nv+=m*(sd+1)
    TB=[np.concatenate(q) for q in TB];print('마디',n,'잔가지 삼각형',len(TB[1]))
    # ---------- 잎 카드
    LC=[];C0=LB[:,:3].mean(0)-[0,0,2.]
    for k in range(nl,n):
        if tip[k]>3 or colm(N[k:k+1])[0]<2.4: continue
        for j in range(3 if tip[k]==0 else 2 if tip[k]<3 else 1):
            d=dirs[k];o=nz(N[k]-C0);sd=nz(np.cross(d,g.normal(size=3)));D_=nz(d*(1. if tip[k]==0 and j==0 else .4)+sd*(.25 if tip[k]==0 and j==0 else 1.)+Zu*.02+o*.25);up=nz(Zu*.9+o*.45+g.normal(0,.55,3));LC.append((N[k]-D_*.10,D_,up,g.uniform(.80,1.28),g.random(),min(1,.5+.12*(3-tip[k])),ss[k]))
    NC=9300;pk=g.permutation(len(LC))[:NC];print('잎 카드',len(LC),'->',len(pk));LC=[LC[i] for i in pk];LP=np.array([q[0] for q in LC]);LD=np.array([q[1] for q in LC]);LU=np.array([q[2] for q in LC]);LS=np.array([q[3] for q in LC])*min(1.5,math.sqrt(max(1,len(pk)/NC)));LR=np.array([q[4] for q in LC]);LFx=np.array([q[5] for q in LC]);LU=nz(LU-LD*(LU*LD).sum(1,keepdims=True));lc=LB[:,:3];li=(np.linalg.norm(LP[:,None]-lc[None],axis=2)/LB[:,3]).argmin(1);LN=nz(nz(LP-C0)*.45+nz(LP-lc[li]+[0,0,.5])*.55+Zu*.15)
    # ---------- 꾸러미로 묶기
    def shade_mesh(V,F,trim=True):
        D,O=field(V,True);e=.02;G_=np.stack([field(V+np.eye(3)[k]*e)-field(V-np.eye(3)[k]*e) for k in range(3)],1);Nn=nz(G_)
        # 삼각형마다 한 가닥의 좌표를 쓴다. 가닥이 바뀌는 자리와 뒤쪽 이음매에서는 정점을 나눈다
        fid=O[F,0];w=np.where(fid[:,1]==fid[:,2],fid[:,1],fid[:,0]);U=np.zeros((len(F),3,2));own=np.zeros((len(F),3));
        for a in range(3): U[:,a,0]=O[F[:,a],2];U[:,a,1]=O[F[:,a],1]
        bad=np.where((fid!=w[:,None]).any(1)|(np.ptp(U[:,:,0],axis=1)>.55)|(np.ptp(U[:,:,1],axis=1)>.6))[0]
        for f in bad:   # 이웃 가닥에 걸친 삼각형: 그 가닥 기준으로 다시 잰다
            q=ST[int(w[f])];X=V[F[f]];c=X.mean(0);i=int(np.linalg.norm(q['p']-c,axis=1).argmin());i=min(max(i,1),len(q['p'])-2);t=nz(q['p'][i+1]-q['p'][i-1]);v=X-q['p'][i];s=q['s'][i]+v@t;v=v-np.outer(v@t,t);mv=nz(v.mean(0));sd=np.cross(t,mv);ref=refs(dict(q,p=q['p'][i-1:i+2]))[1];th0=math.atan2(mv@np.cross(t,ref),mv@ref);U[f,:,0]=th0*q['r'][i]+v@sd;U[f,:,1]=s
        key=np.round(np.concatenate([F.reshape(-1,1),np.repeat(w,3)[:,None],U.reshape(-1,2)/.004],1)).astype(np.int64);k,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);vi=F.reshape(-1)[ix];return V[vi],inv.reshape(-1,3),Nn[vi],U.reshape(-1,2)[ix],np.repeat(w,3)[ix],O[vi,3],O[vi,4]
    M=[shade_mesh(*q) for q in L];nW=len(TB[0]);X=TB[0];M.append((X,TB[1],TB[2],TB[3],np.full(nW,63.),np.zeros(nW),np.zeros(nW)))
    print('정점',[len(m[0]) for m in M],'삼각형',[len(m[1]) for m in M])
    # ---------- 가림: 나무와 땅, 우물돌은 광선으로, 잎은 밀도로
    aV=[];aF=[];n=0
    for m in M: aV.append(m[0]);aF.append(m[1]+n);n+=len(m[0])
    gx,gy=np.meshgrid(np.linspace(B[0]-16,B[0]+16,97),np.linspace(B[1]-14,B[1]+18,97),indexing='ij');gh=hh(gx.ravel(),gy.ravel()).reshape(gx.shape);rr=np.hypot(gx-SKY[0],gy-SKY[1]);gh=np.where(rr<3.4,15.,gh);GV=np.stack([gx,gy,gh],-1).reshape(-1,3);i,j=np.meshgrid(np.arange(96),np.arange(96),indexing='ij');i=(i*97+j).ravel();aV.append(GV);aF.append(np.concatenate([np.stack([i,i+97,i+98],1),np.stack([i,i+98,i+1],1)])+n);n+=len(GV)
    q=np.linspace(0,2*np.pi,49);rg=[]
    for r_,z in((3.76,Z0-1.),(3.76,TOP-.02),(3.0,TOP-.02),(2.9,29.),(2.3,28.2),(2.3,27.4),(9.,27.3)): rg.append(np.stack([SKY[0]+r_*np.cos(q),SKY[1]+r_*np.sin(q),np.full(49,z)],1))
    i,j=np.meshgrid(np.arange(6),np.arange(48),indexing='ij');i=(i*49+j).ravel();aV.append(np.concatenate(rg));aF.append(np.concatenate([np.stack([i,i+1,i+50],1),np.stack([i,i+50,i+49],1)])+n)
    aV=np.concatenate(aV);aF=np.concatenate(aF);bvh=BVHTree.FromPolygons(aV.tolist(),aF.tolist());c=.45;lo=np.minimum(LP.min(0),aV[:len(M[0][0])].min(0))-2;sh=np.ceil((LP.max(0)+3-lo)/c).astype(int);DN=np.zeros(sh)
    np.add.at(DN,tuple(np.floor((LP+LD*LS[:,None]*.5-lo)/c).astype(int).T),LS**2*.42/c**3);DN=gaussian_filter(DN,.9)
    def sky(X,Nn,nd,wood):
        k=np.arange(nd)+.5;z=1-2*k/nd;a=k*2.39996;U=np.stack([np.sqrt(1-z*z)*np.cos(a),np.sqrt(1-z*z)*np.sin(a),z],1);T=np.ones((len(X),nd));V3=mathutils.Vector
        for j,u in enumerate(U):
            s=np.zeros(len(X))
            for t in np.arange(.3,9,.45): s+=map_coordinates(DN,((X+u*t-lo)/c).T,order=1,mode='constant')*.45
            T[:,j]=np.exp(-.20*s)
        if wood:
            Us=[V3(u) for u in U];O=X+Nn*.03
            for i in range(len(X)):
                o=V3(O[i]);nn=Nn[i]
                for j in range(nd):
                    if U[j]@nn<=0: T[i,j]*=.12;continue
                    if bvh.ray_cast(o,Us[j],7.)[0] is not None: T[i,j]*=.08 if U[j][2]>-.2 else .22
        else: pass
        T*=np.where(U[:,2]<0,.55,1.)
        c0=T.mean(1);c1=3*(T[:,:,None]*U[None]).mean(1);return np.concatenate([c0[:,None],np.clip(np.stack([c1[:,0],c1[:,2],-c1[:,1]],1),-1,1)*.5+.5],1)
    ms=[];nd=40;PK={}
    for nm,m in zip(('body','well','twig'),M):
        V,F,Nn,U,sid,crk,cav=m;co=sky(V,Nn,nd,True)
        fx=np.clip((U[:,1]-6)/12,0,1)*.5 if nm!='twig' else np.clip((U[:,1]-6)/14,0,1)*.4+.12;print(nm,'트임 %.2f'%co[:,0].mean(),'골 %.2f'%crk.mean())
        PK[nm]=(V,F,Nn,np.stack([U[:,0]/16+.5,(U[:,1]+16)/48],1),co,np.stack([sid/255,fx,crk],1),cav)
    def pack(nm,ks): n=np.cumsum([0]+[len(PK[k][0]) for k in ks]);c=lambda i:np.concatenate([PK[k][i] for k in ks]);ms.append((nm,'spirit',zpk.mesh(c(0),np.concatenate([PK[k][1]+o for k,o in zip(ks,n)]),c(2),uv=c(3),col=c(4),irr=c(5),lit=c(6))))
    pack('wood',('body','twig'));pack('well',('well',))
    co=sky(LP+LD*LS[:,None]*.5,LN,nd,False);
    m=(np.floor((LP-LP.min(0))/1.5).astype(int)*[1,40,1600]).sum(1);o=np.argsort(m);p=nz(LD);oc=p[:,[0,2,1]]*[1,1,-1];s=np.abs(oc).sum(1,keepdims=True);oc=oc/s;xy=np.where(oc[:,1:2]>=0,oc[:,[0,2]],(1-np.abs(oc[:,[2,0]]))*np.where(oc[:,[0,2]]>=0,1,-1))*.5+.5   # 팔면체로 접은 방향(three 좌표)
    n3=len(o)//3*3;o=o[:n3];ms.append(('leaf','leaf',zpk.mesh(LP[o],np.arange(n3),LN[o],uv=xy[o],col=co[o],irr=np.stack([(LS[o]-.5)/1.5,LFx[o],LR[o]],1),lit=((np.arctan2((np.cross(LD,LN)*LU).sum(1),(nz(LN-LD*(LN*LD).sum(1,keepdims=True))*LU).sum(1)))/(2*np.pi)+.5)[o],keep=True)))
    # 뼈대: 화면 쪽에서 손 닿은 자리와 넋의 길을 찾는 데 쓴다 [x,y,z(three), 결 거리, 가닥]
    BN=[]
    for q in ST:
        if q['mode']=='core': continue
        for i in range(0,len(q['p']),6): x,y,z=q['p'][i];BN+=[round(float(v),2) for v in(x,z,-y,q['s'][i])]+[q['id'],round(float(q['r'][i]),2)]
    info=dict(cla=round(aw-.08,4),base=[B[0],round(Z0,3),-B[1]],top=round(TOP,2),bones=BN,cleft=[[round(float(v),2) for v in(CO[i][0]*.42+CI[i][0]*.58,CO[i][2],-(CO[i][1]*.42+CI[i][1]*.58))] for i in(4,10,16,22,27)],lobes=[[round(float(v),1) for v in(l[0],l[2],-l[1],l[3])] for l in LB],height=round(float(LP[:,2].max()-Z0+1),1))
    n=zpk.save(HERE+'/site/spirit.png',ms,None,info);print('spirit.png KB',n//1000,'삼각형',sum(m[2]['ni']//3 for m in ms[:2]),'+ 잎',n3*2,'높이',info['height'])
    # 굽기용 가림막
    q=LD*LS[:,None];s=np.cross(LD,LU)*LS[:,None]*.5;LV=np.stack([LP-s,LP+s,LP+q+s,LP+q-s],1).reshape(-1,3);i=np.arange(len(LP))[:,None]*4;LF=np.concatenate([i+[0,1,2],i+[0,2,3]]);cx,cy,cw,chh=512,512,512,512;uv=np.array([[cx,cy+chh],[cx+cw,cy+chh],[cx+cw,cy],[cx,cy]])/[2048,1024];uv[:,1]=1-uv[:,1];n=0;aV=[];aF=[]
    for m in M: aV.append(m[0]);aF.append(m[1]+n);n+=len(m[0])
    np.savez_compressed(HERE+'/spirit_occ.npz',V=np.concatenate(aV).astype(np.float32),F=np.concatenate(aF).astype(np.int32),LV=LV.astype(np.float32),LF=LF.astype(np.int32),LU=np.tile(uv,(len(LP),1)).astype(np.float32))
if __name__=='__main__': main('clay' in sys.argv)
