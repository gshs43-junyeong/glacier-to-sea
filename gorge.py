"""3단계 협곡 폭포: 주상절리, 폭포, 못, 계단, 다리, 굴 입구, 수도교 일부, 식물. 결과는 Zone 의 R(실제 모델), I(식물 자리)에 담는다."""
import numpy as np,math
from scipy.spatial import cKDTree
from scipy.ndimage import map_coordinates
from layout import *
import terrain as T
from terrain import h,poly_sd,GORGE
from kit import *
from real import *
gp=[q for q in main if 107<=q[0]<=200]+[(202,71,25.9)]
cv=lambda p,s=.3:np.array(curve(p,s))
MAIN,FOR,TR,RV=cv([q for q in main if q[0]<205]),cv([q for q in forest if q[0]<215]),cv(trail),cv([q for q in river if 180<=q[0]<=207.5]);UPR=cv([q for q in river if 100<q[0]<=163.2]);UPR[:,2]=np.minimum.accumulate(UPR[:,2]);RV[:,2]=np.minimum.accumulate(RV[:,2])
WAYS=np.concatenate([MAIN,FOR,TR]);WT=cKDTree(WAYS[:,:2]);RT=cKDTree(np.concatenate([UPR,RV])[:,:2]);RA=np.concatenate([UPR,RV])
hh=lambda x,y:h(np.atleast_1d(x),np.atleast_1d(y))
sdg=poly_sd(GORGE,T.GX,T.GY)+T.noise2(3,5)*.7;SDX,SDY=np.gradient(sdg,T.ST)
sam=lambda G,x,y,o=1:map_coordinates(G,[(np.atleast_1d(x)-T.X0)/T.ST,(np.atleast_1d(y)-T.Y0)/T.ST],order=o,mode='nearest')
POOL=(178,76,25.7);MID=(168.6,69.2,35.62);F1=(168.,68.);F2=(174.2,73.4);MOUTH_=(202.6,70.6);SINK=(204.5,77.9)
CAVE=cv([(199.4,72.4,26.4)]+[q for q in main if 206<q[0]<222],.3)
def wsurf(x,y):
    """물 높이. 물이 없는 곳은 -99"""
    x=np.atleast_1d(x);y=np.atleast_1d(y);z=np.full(len(x),-99.);d,k=RT.query(np.stack([x,y],1));m=(d<3.1)&((x<164)|(x>179.5));z[m]=RA[k[m],2]-.10
    q=np.hypot(x-178,y-76)<6.9;w=np.clip((x-180.5)/4,0,1);z=np.where(q&(x<184.5),POOL[2]-w*.15,z);m2=(np.hypot(x-MID[0],y-MID[1])<3.6)|(((x-MID[0])*.8+(y-MID[1])*.6>2.5)&((x-MID[0])*.8+(y-MID[1])*.6<4.6)&(np.abs((y-MID[1])*.8-(x-MID[0])*.6)<1.3));z[m2]=MID[2];return z
def noise2d(x,y,s,seed=0): return noise3(np.stack([x,y,np.full(len(x),seed*13.7)],1),s,2)
def wetf(p):
    """폭포 물보라와 개울에 젖는 정도"""
    d1=np.hypot(p[:,0]-F1[0],p[:,1]-F1[1]);d2_=np.hypot(p[:,0]-F2[0],p[:,1]-F2[1]);d=RT.query(p[:,:2])[0];n=noise3(p,2.2)*.25
    w=np.maximum(np.clip(1.25-d1/6.5,0,1),np.clip(1.2-d2_/7.,0,1));w=np.maximum(w,np.clip(1.2-d/2.4,0,1)*(np.abs(p[:,2]-RA[RT.query(p[:,:2])[1],2])<2.0));return np.clip(w+n*(w>.02),0,1)
def build(K):
    g=np.random.default_rng(12);K.R=[];K.I=[]
    def put(mat,m,moss=0.,tint=None,wet=None):
        V,F,N=m[:3];c=m[3] if len(m)>3 else np.ones(len(V));w=wetf(V) if wet is None else np.full(len(V),wet);t=(noise3(V,3.1,2)*.18+.5 if tint is None else np.full(len(V),tint) if np.ndim(tint)==0 else tint)
        ms=np.clip(moss+.45*w+noise3(V,1.6)*.22,0,1);K.R.append((mat,V,F,N,np.stack([w,ms,np.clip(t,0,1),c],1)))
    # ---------- 주상절리: 벼랑 띠와 폭포 둔덕을 한 보로노이로 나눈다
    s=.90;xs=np.arange(143,210,s);ys=np.arange(50,112,s*.866);P=np.array([(x+(j%2)*s/2,y) for j,y in enumerate(ys) for x in xs]);P=P+g.normal(0,.115,P.shape);sd=sam(sdg,P[:,0],P[:,1]);dm=np.hypot(P[:,0]-171.4,P[:,1]-70.4);dp=np.hypot(P[:,0]-178,P[:,1]-76)
    P=P[(np.abs(sd)<4.2)|(dm<11)|(dp<9.5)|((P[:,0]<166)&(sd<1))];C=cells(P);n=len(P);x,y=P.T;sd=sam(sdg,x,y);gx,gy=sam(SDX,x,y),sam(SDY,x,y);gl=np.maximum(np.hypot(gx,gy),.2);gx/=gl;gy/=gl
    top=hh(x+gx*np.clip(2.8-sd,0,6),y+gy*np.clip(2.8-sd,0,6));bot=hh(x-gx*np.clip(2.6+sd,0,6),y-gy*np.clip(2.6+sd,0,6));here=hh(x,y);dw,kw=WT.query(P);zw=WAYS[kw,2];dr=RT.query(P)[0];ws=wsurf(x,y)
    big=noise2d(x,y,6.5,3);cl=noise2d(x,y,2.1,5);u=np.clip((-sd-.35-big*.35)/1.75,0,1.4);fr=1-.62*u**1.25*(1+.55*cl)-.03;zt=bot+(top-bot)*np.clip(fr,.02,1.0)+g.normal(0,.16,n)+.25*(cl>.5);cliff=(top-bot>3.2)&(sd>-2.5-.4*big)&(sd<1.35);zt=np.where(sd>.55,np.minimum(zt,top+.12),zt)
    zb=np.minimum(bot,here)-.5;kind=np.where(cliff,1,0)
    dm=np.hypot(x-171.4,y-70.4);dp=np.hypot(x-178,y-76);sl_=np.hypot(hh(x+.6,y)-hh(x-.6,y),hh(x,y+.6)-hh(x,y-.6))/1.2;steep=(sl_>.62)&(sd<-1.0)&(dw>1.5);rim=(~cliff)&(((sd<-1.6)&(((dm<8.4)&(here>26.6))|((dp>4.9)&(dp<7.4))))|steep)&(np.hypot(x-168.6,y-69.2)>2.4)&(dw>1.25)&(dr>1.3)
    st=np.round((here+.10+.34*np.abs(cl)+.28*np.abs(g.normal(size=n)))/.17)*.17;st=np.where((dp<7.4)&(here<27),np.maximum(25.86,here+.05)+g.uniform(0,.34,n)+.25*np.clip(cl,0,1),st);kind=np.where(rim&((noise2d(x,y,3.4,9)>-.75)|steep),2,kind);zt=np.where(kind==2,st,zt);zb=np.where(kind==2,here-.9,zb)
    # 물이 떨어지는 턱: 폭포 윗단은 물 높이보다 낮게, 그 앞은 비운다
    lip=(np.hypot(x-164.3,y-65.2)<2.3)|((dr<1.5)&(x>158)&(x<165.5));zt=np.where((kind==1)&lip,np.minimum(zt,50.02-np.clip(x-164.2,0,3)*1.1),zt);kind=np.where((kind==1)&(np.hypot(x-F1[0],y-F1[1])<2.5),0,kind)
    # 길 옆: 길 위로 솟지 않게 한다. 굴 입구와 물 빠지는 틈은 밑을 비운다
    near=(kind==1)&(dw<1.55);zt=np.where(near&(zt>zw-.1)&(zt<zw+9),zw-.14,zt);kind=np.where((kind==1)&(dw<1.0)&(zt>zw-.4)&(zt<zw+12),0,kind);kind=np.where((kind==1)&(dw<1.0)&(zt>zw+.2),0,kind)
    cor=((np.hypot(x-148,y-81)<6.5)&(sd<.2)|(np.hypot(x-151,y-76)<8.5))&(kind==1);zt=np.where(cor,np.minimum(zt,zw+.5),zt)   # 벼랑 모퉁이: 협곡이 열려 보이게 낮춘다
    dc,kc=cKDTree(CAVE[:,:2]).query(P);cz=CAVE[kc,2];hang=(x>200.8)&(dc<1.75);kind=np.where((x>199)&(x<=200.8)&(dc<2.4),0,kind);kind=np.where((x>200.8)&(dc<2.3)&(zt<cz+4),0,kind);zb=np.where(hang&(kind==1),cz+3.05+g.uniform(-.05,.25,n),zb)
    ds=np.abs((y-77.9)-(x-204.5)*.3);sk=(x>201.9)&(ds<1.45);zb=np.where(sk&(kind==1),26.35+g.uniform(0,.35,n)+ds*.1,zb);kind=np.where((x>199.8)&(x<=201.9)&(ds<1.6),0,kind);hang=hang|sk
    # 중턱 못의 턱: 수면 바로 위까지 오는 낮은 기둥을 두르고, 물이 넘는 쪽만 수면 밑으로 낮춘다
    mr=np.hypot(x-MID[0],y-MID[1]);al=(x-MID[0])*.8+(y-MID[1])*.6;la=np.abs((y-MID[1])*.8-(x-MID[0])*.6);out=(al>2.2)&(la<1.25)&(mr<4.9);rg=((mr>2.95)&(mr<4.35)|out)&(dw>1.0)&(here<MID[2]+.25)
    kind=np.where(rg,2,kind);zt=np.where(rg,np.where(out,MID[2]-.13-g.uniform(0,.05,n),MID[2]+.05+g.uniform(0,.34,n)+.12*np.clip(cl,0,1)),zt);zb=np.where(rg,np.minimum(here,MID[2])-1.2,zb);print('못 턱',int(rg.sum()),int((rg&out).sum()))
    # 낮춘 벼랑 모퉁이의 드러난 흙벽: 계단처럼 물러나는 기둥으로 덮는다
    ux,uy=hh(x+.7,y)-hh(x-.7,y),hh(x,y+.7)-hh(x,y-.7);ul=np.maximum(np.hypot(ux,uy),1e-3);hup=hh(x+ux/ul*1.35,y+uy/ul*1.35)
    fill=(np.hypot(x-151,y-76)<14)&(dw>1.5)&(hup-here>.75)&((kind==0)|(zt<here+(hup-here)*.6));kind=np.where(fill,2,kind);zt=np.where(fill,here+(hup-here)*g.uniform(.72,1.08,n)+.2*cl,zt);zb=np.where(fill,here-1.2,zb);print('모퉁이 채움',int(fill.sum()))
    kind=np.where((kind>0)&(zt<zb+.35),0,kind);kind=np.where((kind==1)&(zt<here-.5),0,kind)
    bad=np.array([i not in C or np.abs(C[i][0]-P[i]).max()>1.25 for i in range(n)]);print('가장자리 큰 칸',int((bad&(kind>0)).sum()));kind=np.where(bad,0,kind)
    hid=g.random(n);cnt=0;L=[];tint=[]
    for i in range(n):
        if not kind[i] or i not in C: continue
        pts,nb=C[i];mid=(pts+np.roll(pts,-1,0))/2;lo=hh(mid[:,0],mid[:,1])-.35
        for k,j in enumerate(nb):
            if kind[j] and not(hang[j] and not hang[i]): lo[k]=max(lo[k],zt[j]-.25)
            if hang[i]: lo[k]=zb[i] if not kind[j] or zb[j]>zb[i]+.05 or 1 else lo[k]
        if hang[i]: lo=np.array([max(zb[i],zt[j]-.25) if kind[j] and zb[j]<=zb[i]+.4 else zb[i] for j in nb])
        q=column(pts,min(zb[i],lo.min()) if not hang[i] else zb[i],zt[i],g,lo,True,bool(hang[i]),joint=(.95 if dw[i]<8 else 1.9) if kind[i]==1 else .5,tilt=.09 if kind[i]==1 else .05,rag=.10 if kind[i]==1 else .16);L.append(q);tint.append(np.full(len(q[0]),np.clip(.5+.16*g.normal()+.10*cl[i],0,1)));cnt+=1
        if kind[i]==1:
            if not hang[i]: K.block(x[i],y[i],.42)
            if sd[i]>-1.3 and zt[i]-here[i]>-1 and not hang[i]: K.add(prism((x[i],y[i],max(zb[i],bot[i]-.5)),.56,zt[i]-max(zb[i],bot[i]-.5),6,g.uniform(0,1),None,g.normal(0,.08,2)),np.array((.20,.205,.205))*g.uniform(.8,1.2),far='only')
        elif zt[i]>here[i]+.34 or dp[i]<7.4: K.block(x[i],y[i],.30)
    m=cat(L);tint=np.concatenate(tint);V=m[0]
    # 기둥 무리가 함께 휘고 기운다
    r=np.clip((V[:,2]-30)/12,0,1.4)**2;lean=np.stack([noise2d(V[:,0],V[:,1],11,1),noise2d(V[:,0],V[:,1],11,2)],1)*.34;w2=np.clip((WT.query(V[:,:2])[0]-1.2)/2.5,0,1);V[:,:2]+=lean*(r*w2)[:,None]
    ledge=np.clip((m[2][:,2]-.3)*.9,0,.6);low=np.clip(1-(V[:,2]-hh(V[:,0],V[:,1]))/2.2,0,1)*.32;put('rock',m,ledge+low+.12*np.clip(noise3(V,5.),0,1),tint)
    print('기둥',cnt,'삼각형',len(m[1]))
    # ---------- 부서진 기둥 토막과 바위
    L=[];tn=[];k=0;T_=[]
    for _ in range(9000):
        a=g.uniform(150,205),g.uniform(56,107);q=-sam(sdg,*a)[0]
        if not(1.9<q<6.5) or g.random()>np.exp(-(q-1.9)/1.5) or WT.query(a)[0]<1.75 or RT.query(a)[0]<1.0 and a[0]>184 or np.hypot(a[0]-178,a[1]-76)<5.2 or np.hypot(a[0]-168.6,a[1]-69.2)<3.8 or np.hypot(a[0]-202.6,a[1]-70.6)<3.4 or np.hypot(a[0]-204,a[1]-77.8)<2.2 or noise2d(np.array([a[0]]),np.array([a[1]]),7,4)[0]<-.35: continue
        r=g.choice([.16,.24,.34,.46],p=[.34,.30,.24,.12])*g.uniform(.85,1.2)
        if any(math.hypot(a[0]-b[0],a[1]-b[1])<(r+b[2])*.92 for b in T_): continue
        l=r*g.uniform(1.0,3.1);q=column(poly(g,r),-l/2,l/2,g,None,True,True,gap=0,bev=min(.05,r*.2),joint=1.2,rag=.22);R_=rot(g.uniform(0,6.3),g.choice([g.normal(0,.25),np.pi/2+g.normal(0,.22)],p=[.35,.65]),g.normal(0,.22));V=q[0]@R_.T;z=hh(*a)[0];V=V+[a[0],a[1],z-V[:,2].min()-r*g.uniform(.12,.35)];L.append((V,q[1],q[2]@R_.T,q[3]));tn.append(np.full(len(V),g.uniform(.3,.7)));T_.append((*a,r+l*.2));k+=1
        if r>.2: K.block(*a,r*.9)
        if k>=330: break
    m=cat(L);put('rock',m,np.clip(m[2][:,2],0,1)*.35,np.concatenate(tn));print('토막',k,len(m[1]))
    BO=[(182.5,70.6,1.35),(186.6,71.6,.95),(172.6,81.8,1.5),(178.8,84.0,.95),(170.0,79.0,1.15),(185.2,80.0,.75),(190.0,70.6,1.05),(180.6,68.2,1.6),(173.6,78.4,.8),(183.8,82.4,.55),(188.3,79.0,.8),(192.6,71.9,.6),(171.6,75.6,.9),(176.0,69.6,1.1),(163.0,81.6,1.1),(158.2,84.5,.9),(179.6,92.6,.9),(190.8,99.2,1.2),(196.6,95.4,.7),(199.2,84.8,1.0),(195.2,84.5,.6),(169.3,73.0,.7)]
    for _ in range(5000):   # 협곡 윗길 가장자리: 길 양쪽을 바위 무리로 막는다
        i=g.integers(len(MAIN));p=MAIN[i]
        if not 107<p[0]<152: continue
        a=g.uniform(0,6.3);q=g.uniform(5.2,10.5);b=(p[0]+q*np.cos(a),p[1]+q*np.sin(a));r=float(np.exp(g.normal(-.25,.5)));r=min(r,2.0)
        if WT.query(b)[0]<4.4+r*.6 or RT.query(b)[0]<1.2+r or sam(sdg,*b)[0]<2.2 or any(math.hypot(b[0]-c[0],b[1]-c[1])<(r+c[2])*(.8 if g.random()<.6 else 1.6) for c in BO): continue
        BO.append((*b,r))
        if len(BO)>120: break
    L=[]
    for i,(bx,by,r) in enumerate(BO): L.append(chunk((bx,by,hh(bx,by)[0]+r*.18),r,300+i,3 if r>.75 else 2,rough=.075));K.block(bx,by,r*.86);(r>.9 and K.add(rock((bx,by,hh(bx,by)[0]+r*.18),r,300+i),(.22,.225,.225),far='only'))
    m=cat(L);put('rock',m,np.clip(m[2][:,2]-.2,0,1)*.5+.05);print('바위',len(BO),len(m[1]))
    L=[]   # 물가 자갈
    for _ in range(1350):
        if g.random()<.45: a=g.uniform(0,6.3);q=g.normal(5.6,.8);b=(178+q*np.cos(a),76+q*np.sin(a))
        else: p=RA[g.integers(len(RA))];b=(p[0]+g.normal(0,1.5),p[1]+g.normal(0,1.5))
        if not 108<b[0]<203 or WT.query(b)[0]<.7: continue
        r=min(.34,.05*np.exp(abs(g.normal(0,.75))));L.append(chunk((*b,hh(*b)[0]+r*.2),r,5000+len(L),1 if r<.19 else 2,.62,.03,6))
    m=cat(L);put('gravel',m,.12,None);print('자갈',len(L),len(m[1]))
    # ---------- 돌: 계단
    L=[];s_=cv([p for p in main if 114<=p[0]<=187],.05);d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(s_[:,:2],axis=0),axis=1))];at=lambda u:np.array([np.interp(u,d,s_[:,k]) for k in range(3)]);u=0;side=0
    while u<d[-1]-.4:
        p,q=at(u),at(u+.38);sl=abs(q[2]-p[2])/.38;c=(p+q)/2;t=q[:2]-p[:2];yaw=math.atan2(t[1],t[0]);nn=np.array([-math.sin(yaw),math.cos(yaw)])
        if sl>.17 and c[0]>138:
            W_=2.15+.25*noise2d(np.array([u]),np.array([0.]),2,1)[0];cut=sorted(g.uniform(-.55,.55,g.integers(1,3)));e=[-W_/2]+cut+[W_/2];z=hh(c[0],c[1])[0]
            for a_,b_ in zip(e,e[1:]):
                if b_-a_<.22: continue
                o=nn*(a_+b_)/2;L.append(bbox((c[0]+o[0],c[1]+o[1],max(p[2],q[2])-.02-.17+g.normal(0,.008)),(.47,b_-a_-.014,.36),rot(yaw+g.normal(0,.012),g.normal(0,.010),g.normal(0,.010)),.035,.012,g))
        elif sl<=.17 and g.random()<.62 and 116<c[0]<186: # 평지에는 드문드문 디딤돌
            o=nn*g.normal(0,.35);r=g.uniform(.26,.46);q_=column(poly(g,r,g.integers(5,8)),-.10,.045,g,None,True,False,gap=0,bev=.05,joint=2,tilt=.03,rag=.3);z=hh(c[0]+o[0],c[1]+o[1])[0];L.append((q_[0]+[c[0]+o[0],c[1]+o[1],z],*q_[1:3]));u+=.22
        u+=.38
    n0=len(L);s_=cv(trail,.05);d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(s_[:,:2],axis=0),axis=1))];u=0   # 샛길의 가파른 곳: 거칠게 놓은 좁은 디딤돌
    while u<d[-1]-.5:
        st=g.uniform(.34,.44);p,q=at(u),at(u+st);sl=(q[2]-p[2])/st;c=(p+q)/2;t=q[:2]-p[:2];yaw=math.atan2(t[1],t[0]);nn=np.array([-math.sin(yaw),math.cos(yaw)])
        if abs(sl)>.20 and c[0]<185 and np.hypot(c[0]-MID[0],c[1]-MID[1])>3.2:
            cut=[0] if g.random()<.45 else [0,1];W_=g.uniform(1.25,1.6)
            for k in cut:
                w=W_ if len(cut)==1 else W_*(.42 if k else .56);o=nn*(g.normal(0,.05) if len(cut)==1 else (.30 if k else -.24)*W_);L.append(bbox((c[0]+o[0],c[1]+o[1],max(p[2],q[2])-.20+g.normal(0,.012)),(st+.13,w-.02,.42),rot(yaw+g.normal(0,.05),g.normal(0,.02),g.normal(0,.02)),.05,.026,g))
        u+=st
    print('샛길 디딤돌',len(L)-n0);st_=cat(L);put('stone',st_,np.clip(noise3(st_[0],.9),0,1)*.35+.05);print('계단',len(L),len(st_[1]))
    # ---------- 단칸 아치 다리
    L=[];a,b=np.array([193.9,78.5]),np.array([201.3,70.7]);l=np.linalg.norm(b-a);t=(b-a)/l;nn=np.array([-t[1],t[0]]);yaw=math.atan2(t[1],t[0]);deck=lambda q:26.20+.98*np.sin(np.pi*np.clip(q,0,1))**1.0;hw=1.12;R=None
    S0,S1=.20,.80;half=(S1-S0)*l/2;rise=1.12;zs=25.18;rad=(half**2+rise**2)/(2*rise);zc=zs+rise-rad;th=math.asin(half/rad);m_=17;mc=(a+b)/2
    for k in range(m_):   # 홍예돌
        an=-th+2*th*(k+.5)/m_;wd=2*th*(rad+.21)/m_
        cut=[-hw,-hw+.5+g.uniform(-.06,.06),g.uniform(-.2,.2),hw-.5+g.uniform(-.06,.06),hw]
        for e0,e1 in zip(cut,cut[1:]):
            c=mc+t*math.sin(an)*(rad+.21)+nn*(e0+e1)/2;L.append(bbox((c[0],c[1],zc+math.cos(an)*(rad+.21)),(wd+.004,e1-e0-.01,.42*(1.12 if k==m_//2 else 1)),rot(yaw)@rot(0,an),.022,.007,g))
    ext=lambda q:zc+math.sqrt(max((rad+.42)**2-((q-.5)*l)**2,0)) if abs((q-.5)*l)<half+.2 else 24.4
    for sd_ in(-1,1):     # 옆벽: 홍예 위를 채운다
        for lay in range(7):
            z0=24.55+lay*.36;q=0
            while q<1:
                w=g.uniform(.4,.8)/l;c=q+w/2
                if z0+.36>ext(c)-.03 and z0<deck(c)-.12: top_=min(z0+.36,deck(c)-.10);bo_=max(z0,ext(c)-.10);(top_-bo_>.07) and L.append(bbox((*(a+t*l*c+nn*sd_*(hw-.2)),(top_+bo_)/2),(w*l-.01,.42,top_-bo_-.008),rot(yaw),.025,.009,g))
                q+=w
    q=-.10
    while q<1.10:         # 바닥돌과 난간
        w=g.uniform(.42,.62)/l;z0,z1=deck(q),deck(q+w);pt=-math.atan2(z1-z0,w*l);cut=[-hw+.25,g.uniform(-.35,-.05),g.uniform(.1,.45),hw-.25]
        for e0,e1 in zip(cut,cut[1:]): c=a+t*l*(q+w/2)+nn*(e0+e1)/2;L.append(bbox((*c,(z0+z1)/2-.09+g.normal(0,.006)),(w*l+.02,e1-e0-.012,.2),rot(yaw,pt),.022,.008,g))
        q+=w
    for sd_ in(-1,1):
        q=-.06
        while q<1.06:
            w=g.uniform(.55,.9)/l;z0,z1=deck(q),deck(q+w);pt=-math.atan2(z1-z0,w*l);c=a+t*l*(q+w/2)+nn*sd_*(hw-.02)
            if sd_<0 and .71<q+w/2<.93: q+=w;continue   # 샛길로 내려서는 자리
            if not(sd_>0 and .60<q<.68): L.append(bbox((*c,(z0+z1)/2+.17),(w*l-.012,.30,.56),rot(yaw,pt),.04,.014,g));L.append(bbox((*c,(z0+z1)/2+.50),(w*l-.012,.40,.13),rot(yaw,pt),.03,.01,g))
            else: L.append(bbox((c[0]+nn[0]*.9,c[1]+nn[1]*.9,25.3),(w*l,.4,.3),rot(yaw+.5,.3,.2),.05,.02,g))   # 떨어져 나간 난간돌
            q+=w
    br=cat(L);put('stone',br,np.clip(noise3(br[0],.8),0,1)*.45+.12);print('다리',len(L),len(br[1]))
    K.slab([(*(a+t*l*u),deck(u)+.02) for u in np.linspace(-.12,1.10,16)],.80)
    for sd_ in(-1,1):
        for u in np.linspace(.02,.98,26): (sd_<0 and .69<u<.95) or K.block(*(a+t*l*u+nn*sd_*(hw-.02)),-.10)
    for q0 in np.linspace(-.02,1.02,9)[:-1]:   # 속채움: 돌 틈으로 뒤가 비치지 않게 한다
        q1=q0+.13;c=(q0+q1)/2;zb_=max(24.5,ext(c)-.12);L.append(bbox((*(a+t*l*c),(zb_+deck(c)-.16)/2),(l*.135,1.9,max(.05,deck(c)-.16-zb_)),rot(yaw),.001,0,g))
    br=cat(L);K.R[-1]=(K.R[-1][0],*br[:3],np.stack([wetf(br[0]),np.clip(noise3(br[0],.8)*.45+.12+.45*wetf(br[0]),0,1),np.full(len(br[0]),.5),np.ones(len(br[0]))],1))
    # 석공 표식: 다리 밑면 가운데 홍예돌에 새긴 물결 셋 (숨은 디테일)
    c=mc;zz=zc+rad-.012;L=[]
    for k in range(3):
        for i in range(8):
            q=(i-3.5)*.075;p=c+t*(k-1)*.11+nn*q;L.append(bbox((*p,zz+.004),(.026,.085,.02),rot(yaw+.55*(-1)**i),.004,.001,g))
    put('stone',cat(L),0,.02)
    # ---------- 굴 입구: 돌 홍예문
    c0=np.array([200.75,71.65]);t=np.array([.80,-.60]);nn=np.array([-t[1],t[0]]);yaw=math.atan2(t[1],t[0]);zf=26.25;L=[];wi=1.35;sp=1.25
    for dep in(0,.62):
        c=c0+t*dep
        for sd_ in(-1,1):
            z=zf-.5
            while z<zf+sp-.02: q=min(g.uniform(.34,.52),zf+sp-z);w=g.uniform(.62,.82);p=c+nn*sd_*(wi+w/2-.05);L.append(bbox((*p,z+q/2),(.60,w,q-.012),rot(yaw+g.normal(0,.01)),.035,.014,g));K.block(*p,.12);z+=q
        for k in range(11): an=np.pi*(k+.5)/11;r=wi+.29;p=c+nn*math.cos(an)*r;L.append(bbox((*p,zf+sp+math.sin(an)*r),(.60,np.pi*(wi+.3)/11+.03,.60*(1.15 if k==5 else 1)),rot(yaw)@rot(0,0,an-np.pi/2),.03,.01,g))
    for sd_ in(-1,1):     # 문 옆과 위: 벼랑에 물려 쌓은 벽
        for lay in range(9):
            z=zf-.4+lay*.42;q=wi+.60
            while q<2.75:
                w=g.uniform(.4,.75);r=math.hypot(q+w/2,max(0,z+.2-zf-sp))
                if r>wi+.85: p=c0+t*.42+nn*sd_*(q+w/2);L.append(bbox((*p,z+.21),(.62,w-.012,.41),rot(yaw+g.normal(0,.012)),.04,.018,g));K.block(*p,.2)
                q+=w
    for lay in range(2):
        q=-2.5
        while q<2.5:
            w=g.uniform(.5,.85);z=zf+sp+wi+.62+lay*.40;p=c0+t*.42+nn*(q+w/2);(g.random()<.93-lay*.35) and L.append(bbox((*p,z+.2),(.66,w-.012,.39),rot(yaw+g.normal(0,.014)),.04,.018,g));q+=w
    for k in range(18):    # 홍예 위 속채움
        q=(k+.5)/18*3.9-1.95;lo_=sp+math.sqrt(max(0,(wi+.22)**2-q*q)) if abs(q)<wi+.22 else 0;hi_=sp+wi+1.15;L.append(bbox((*(c0+t*.50+nn*q),zf+(lo_+hi_)/2),(.42,.235,hi_-lo_),rot(yaw),.001,0,g))
    for sd_ in(-1,1): L.append(bbox((*(c0+t*.52+nn*sd_*2.35),zf+1.6),(.36,1.1,4.2),rot(yaw),.001,0,g))
    L.append(bbox((*(c0+t*.52),zf+sp+wi+.95),(.36,5.2,.62),rot(yaw),.001,0,g))
    m=cat(L);put('stone',m,np.clip(noise3(m[0],1.1),0,1)*.5+.10);print('굴 입구',len(L),len(m[1]))
    L=[]
    for sd_ in(-1,1):     # 돌문 양옆에 선 기둥 무리: 문 뒤의 굴 벽을 가린다
        for k in range(9):
            q=2.95+.62*(k%3)+g.normal(0,.05);s_=.75+.60*(k//3);p=c0+t*s_+nn*sd_*q;L.append((lambda m_:(m_[0]+[*p,0],m_[1],m_[2]))(column(poly(g,.40,6),25.6,zf+g.uniform(2.2,3.1)+.75*(k//3)-.35*(k%3),g)));K.block(*p,.25)
    put('rock',cat(L),.12)
    # ---------- 못과 개울 물, 폭포
    def sheet(x0,x1,y0,y1,step,name,sel):
        gx_=np.arange(x0,x1+step/2,step);gy_=np.arange(y0,y1+step/2,step);A,B=np.meshgrid(gx_,gy_,indexing='ij');a,b=A.ravel(),B.ravel();z=wsurf(a,b);ok=(z>-50)&sel(a,b);gd=hh(a,b);dep=z-gd;use=ok&(dep>-.22);n1=len(gy_);I,J=np.where((use.reshape(A.shape)[:-1,:-1]&use.reshape(A.shape)[1:,:-1]&use.reshape(A.shape)[1:,1:]&use.reshape(A.shape)[:-1,1:]));v=lambda i,j:i*n1+j;F=np.concatenate([np.stack([v(I,J),v(I+1,J),v(I+1,J+1)],1),np.stack([v(I,J),v(I+1,J+1),v(I,J+1)],1)])
        d,k=RT.query(np.stack([a,b],1));tn=np.gradient(RA[:,:2],axis=0);tn/=np.maximum(np.linalg.norm(tn,axis=1,keepdims=True),1e-6);fl=tn[k]*np.clip(1-d/3,0,1)[:,None];sl=np.abs(np.gradient(RA[:,2]))/.3
        f1=np.hypot(a-F1[0],b-F1[1]);f2=np.hypot(a-F2[0],b-F2[1]);im=np.where(b>-1,np.where(np.abs(z-MID[2])<1,np.clip(1.15-f1/1.15,0,1),np.clip(1.35-f2/2.0,0,1)),0);foam=np.clip(np.where((np.hypot(a-178,b-76)<6.9)|(np.hypot(a-MID[0],b-MID[1])<4.6),0,sl[k]*2.2)+im,0,1);z=np.where(z>-50,z,0)
        q=np.hypot(a-178,b-76)<6.9;fl=np.where(q[:,None],np.stack([a-F2[0],b-F2[1]],1)/np.maximum(f2,1)[:,None]*np.clip(1-f2/9,0,1)[:,None]*.6,fl);C_=np.stack([np.clip(dep/2,0,1),foam,fl[:,0]*.5+.5,fl[:,1]*.5+.5],1);K.R.append((name,np.stack([a,b,z],1),F,np.tile([0,0,1.],(len(a),1)),C_))
    sheet(170,206.5,68,84.5,.33,'pool',lambda a,b:(a>171.5)&(np.hypot(a-MID[0],b-MID[1])>4.6)&~((a<174.2)&(b<72)));sheet(164.8,172.8,65,73,.2,'brook',lambda a,b:(np.hypot(a-MID[0],b-MID[1])<3.45)|(((a-MID[0])*.8+(b-MID[1])*.6>2.5)&((a-MID[0])*.8+(b-MID[1])*.6<4.55)&(np.abs((b-MID[1])*.8-(a-MID[0])*.6)<1.2)));sheet(106,164.6,42,68,.5,'brook',lambda a,b:a<164.4)
    g0=9.8
    def fall(p0,dr,v0,drop,w0,w1,n,layer,seed,lift=0):
        """던져진 물의 포물선. uv.y 는 떨어진 시간(초)이라 아래로 갈수록 빨라 보인다"""
        q=np.random.default_rng(seed);tm=math.sqrt(2*drop/g0);t_=np.r_[-.35,-.16,np.linspace(0,1,n)*tm];d=np.array(dr,float);d/=np.linalg.norm(d);sd=np.array([-d[1],d[0]]);M=9;V=[];U=[];N=[];C_=[];off=q.normal(0,.05,(len(t_),M+1)).cumsum(0)*.25
        for i,tt in enumerate(t_):
            x=v0*tt if tt>0 else tt*2.2;z=-.5*g0*tt*tt if tt>0 else .02;wd=w0+(w1-w0)*max(0,tt/tm)
            for j in range(M+1):
                e=j/M-.5;bul=(.25-e*e)*.55*(.3+max(0,tt/tm));k=x+lift+bul+off[i,j]*(tt>0);V.append([p0[0]+d[0]*k+sd[0]*e*wd,p0[1]+d[1]*k+sd[1]*e*wd,p0[2]+z]);U.append([j/M,max(tt+.4,0)/3]);N.append([d[0]*.9-sd[0]*e*.8,d[1]*.9-sd[1]*e*.8,.25]);C_.append([layer/4,max(0,tt/tm),1,1])
        i=np.arange(len(t_)-1)[:,None]*(M+1)+np.arange(M);F=np.concatenate([np.stack([i,i+1,i+M+2],-1).reshape(-1,3),np.stack([i,i+M+2,i+M+1],-1).reshape(-1,3)]);N=np.array(N);return np.array(V),F,N/np.linalg.norm(N,axis=1,keepdims=True),np.array(C_),np.array(U)
    for k,(w0,w1,lf) in enumerate(((1.9,3.0,0),(1.5,2.3,.22),(1.0,1.7,.42))): K.R.append(('fall',*fall((165.35,66.0,50.13),(.82,.57),1.35,14.5,w0,w1,20,k,k,lf)))
    for k,(w0,w1,lf) in enumerate(((2.3,3.3,0),(1.8,2.6,.18),(1.1,1.8,.34))): K.R.append(('fall',*fall((172.35,71.95,35.60),(.80,.60),1.15,9.9,w0,w1,16,k,10+k,lf)))
    K.R.append(('fall',*fall((165.5,64.3,49.9),(.9,.35),.8,14.0,.30,.55,16,3,31)));K.R.append(('fall',*fall((173.4,69.9,34.9),(.9,.3),.7,9.0,.35,.6,14,3,32)))
    # ---------- 식물 자리: (종류, x,y,z, 크기, 돌림, 기울기 법선)
    def seat(kind,x,y,z,s,nr=(0,0,1),yaw=None): K.I.append((kind,x,y,z,s,g.uniform(0,6.283) if yaw is None else yaw,*nr))
    c1=np.concatenate([MAIN[(MAIN[:,0]>107)],FOR,TR]);T_=[]
    clear=lambda x,y,m:WT.query((x,y))[0]>m and (RT.query((x,y))[0]>1.1 or x<164 and RT.query((x,y))[0]>1.5) and wsurf(x,y)[0]-hh(x,y)[0]<.0
    sl=lambda x,y:math.hypot(float(hh(x+.4,y)[0]-hh(x-.4,y)[0]),float(hh(x,y+.4)[0]-hh(x,y-.4)[0]))/.8
    nf=0
    for _ in range(60000):   # 고사리와 넓은 잎: 그늘, 물가, 벼랑 밑
        p=c1[g.integers(len(c1))] if g.random()<.6 else np.array([g.uniform(150,206),g.uniform(56,107),0]);a=g.uniform(0,6.3);q=abs(g.normal(0,6));x_,y_=p[0]+q*np.cos(a),p[1]+q*np.sin(a);s0=sam(sdg,x_,y_)[0]
        if s0>-1.7 or not clear(x_,y_,1.15) or np.hypot(x_-168.6,y_-69.2)<3.4 or np.hypot(x_-178,y_-76)<5.4: continue
        wt=max(np.exp(-(-s0-1.7)/1.6),np.exp(-RT.query((x_,y_))[0]/2.2),np.exp(-abs(np.hypot(x_-178,y_-76)-6.6)/1.3),.10)
        if g.random()>wt or noise2d(np.array([x_]),np.array([y_]),3.2,7)[0]<-.25 or sl(x_,y_)>1.3 or any((x_-b[0])**2+(y_-b[1])**2<(.55 if g.random()<.5 else 1.1)**2 for b in T_): continue
        z=hh(x_,y_)[0];kd='fern' if g.random()<.74 else 'broad';sc=g.uniform(.6,1.25) if kd=='fern' else g.uniform(.8,1.5);seat(kd,x_,y_,z-.02,sc,(g.normal(0,.12),g.normal(0,.12),1));T_.append((x_,y_));nf+=1
        if nf>=900: break
    # 기둥 턱에 붙은 고사리와 늘어진 덩굴
    idx=np.where((kind==1)&(~hang))[0];g.shuffle(idx);nv=0;nl=0
    for i in idx:
        if i not in C or dw[i]<1.6: continue
        pts,nb=C[i];lo=[zt[j] if kind[j] else hh(*P[j])[0] for j in nb];dp_=zt[i]-min(lo);wt=wetf(np.array([[x[i],y[i],zt[i]]]))[0]
        if dp_<1.2: continue
        k=int(np.argmin(lo));o=(P[nb[k]]-P[i]);o/=np.linalg.norm(o);e=P[i]+o*.36
        lx,ly=lean[0]*0;r_=np.clip((zt[i]-30)/12,0,1.4)**2*np.clip((dw[i]-1.2)/2.5,0,1);e=e+np.array([noise2d(e[:1],e[1:],11,1)[0],noise2d(e[:1],e[1:],11,2)[0]])*.34*r_
        if np.hypot(e[0]-F1[0],e[1]-F1[1])<2.4: continue
        if nl<150 and g.random()<.16+.6*wt: seat('fern',*e,zt[i],g.uniform(.45,.85),(o[0]*.55,o[1]*.55,1));nl+=1
        elif nv<130 and dp_>1.8 and noise2d(e[:1],e[1:],5,6)[0]>-.1 and g.random()<.42: seat('vine',*e,zt[i]+.05,min(1.35,dp_/1.6)*g.uniform(.7,1.05),(0,0,1),math.atan2(o[1],o[0]));nv+=1
    for i in np.where((kind==1)&(~hang)&(sd>.1)&(sd<1.3))[0]:   # 벼랑 윗단에 늘어진 풀
        if dw[i]>1.7 and np.hypot(x[i]-164.5,y[i]-65.3)>2.6 and g.random()<.62: seat('turf',x[i]-gx[i]*.25,y[i]-gy[i]*.25,zt[i]-.03,g.uniform(1.1,2.0),(-gx[i]*.5,-gy[i]*.5,1))
    ng=0;nw=0
    for _ in range(130000):   # 풀: 길가와 빛 드는 바닥, 벼랑 윗단
        if g.random()<.2: a=g.uniform(150,207),g.uniform(52,108);ok=.2<sam(sdg,*a)[0]<3.4
        else: p=c1[g.integers(len(c1))];q=.75+abs(g.normal(0,3.8));b=g.uniform(0,6.3);a=(p[0]+q*np.cos(b),p[1]+q*np.sin(b));ok=abs(sam(sdg,*a)[0])>1.6
        if not ok or not clear(*a,.72) or sl(*a)>1.1 or np.hypot(a[0]-178,a[1]-76)<5.6 or np.hypot(a[0]-168.6,a[1]-69.2)<3.2: continue
        dn=noise2d(np.array([a[0]]),np.array([a[1]]),2.6,8)[0];lim=np.clip((a[0]-104)/30,.45,1)
        if g.random()>np.clip(.62+dn*.7,.06,1)*lim: continue
        z=hh(*a)[0];nx_,ny_=(float(hh(a[0]-.3,a[1])[0]-hh(a[0]+.3,a[1])[0])/.6,float(hh(a[0],a[1]-.3)[0]-hh(a[0],a[1]+.3)[0])/.6)
        seat('grass',*a,z,g.uniform(.65,1.35)*(.7+.3*lim),(nx_*.6,ny_*.6,1));ng+=1
        if g.random()<.016 and a[0]>150: seat('flower',a[0]+.1,a[1]+.1,z-.02,g.uniform(.7,1.1));nw+=1
        if ng>=14000: break
    nt=0
    for _ in range(110000):   # 멀리서도 보이는 억센 풀 포기: 비탈을 덮고 길가와 물가에서는 물러난다
        a=(g.uniform(108,200),g.uniform(44,108))
        if sam(sdg,*a)[0]>-1.3 or not clear(*a,1.0) or sl(*a)>1.0 or np.hypot(a[0]-178,a[1]-76)<6 or np.hypot(a[0]-168.6,a[1]-69.2)<4.2: continue
        dn=noise2d(np.array([a[0]]),np.array([a[1]]),4.2,18)[0]*.6+noise2d(np.array([a[0]]),np.array([a[1]]),1.3,19)[0]*.4
        if g.random()>np.clip(.60+dn*1.1,.04,1): continue
        z=hh(*a)[0];seat('tuft',*a,z-.03,g.uniform(.6,1.25),((float(hh(a[0]-.3,a[1])[0]-hh(a[0]+.3,a[1])[0])/.6)*.6,(float(hh(a[0],a[1]-.3)[0]-hh(a[0],a[1]+.3)[0])/.6)*.6,1));nt+=1
        if nt>=8000: break
    print('풀 포기',nt);print('고사리·넓은잎',nf,'턱 고사리',nl,'덩굴',nv,'풀',ng,'꽃',nw)
# ---------- 수도교: 돌을 쌓은 교각, 홍예, 물길 (6단계 숲길에서도 쓴다)
def stone(K,L,seed,moss=.10):
    m=cat(L);V=m[0];K.R.append(('stone',V,m[1],m[2],np.stack([wetf(V),np.clip(noise3(V+seed,1.3)*.5+moss+.35*np.clip(1-(V[:,2]-hh(V[:,0],V[:,1]))/2.5,0,1),0,1),np.clip(.5+noise3(V,3.)*.2,0,1),np.ones(len(V))],1)))
def pier(K,x,y,b,top,w,d,yaw):
    """아래로 갈수록 두꺼운 교각. 세 단이고 단마다 갓돌을 두른다"""
    g=np.random.default_rng(int(x*31+y*17));L=[];Q=rot(yaw)[:2,:2];H=top-b
    for k,(s0,s1,e) in enumerate(((0,.42,.34),(.42,.76,.17),(.76,1,0))):
        a,c=w/2+e,d/2+e;z0,z1=b+H*s0,b+H*s1-(.26 if k<2 else .30);C=[Q@np.array(q)+[x,y] for q in((-a,-c),(a,-c),(a,c),(-a,c))]
        for p,q in zip(C,C[1:]+C[:1]): L+=ashlar(p,q,z0,z1,.42,g,.46,.80,bev=.032,jit=.013)
        L.append(bbox((x,y,(z0+z1)/2),(a*2-.5,c*2-.5,z1-z0+.2),rot(yaw),.001,0,g))
        L+=[bbox((*(Q@np.array([ox,oy])+[x,y]),z1+.13),(a*2+.20 if oy else .5,.5 if oy else c*2+.2,.25),rot(yaw),.04,.01,g) for ox,oy in((0,c-.12),(0,-c+.12),(a-.12,0),(-a+.12,0))]
    stone(K,L,x)
def arch(K,p,q,ztop,zs,w):
    g=np.random.default_rng(int(p[0]*13+p[1]*7));p,q=np.array(p,float),np.array(q,float);l=np.linalg.norm(q-p);t=(q-p)/l;nn=np.array([-t[1],t[0]]);yaw=math.atan2(t[1],t[0]);r=l/2;ry=min(ztop-zs-.62,r);mc=(p+q)/2;L=[];n=max(9,int(np.pi*r/.46)|1)
    for k in range(n):
        an=np.pi*(k+.5)/n;c=mc+t*math.cos(an)*(r+.24);z=zs+math.sin(an)*(ry+.24);tn=math.atan2(math.cos(an)*(ry+.24),-math.sin(an)*(r+.24));wd=np.pi*math.sqrt(((r*math.sin(an))**2+(ry*math.cos(an))**2))/n+.05;cut=[-w/2,-w/6+g.uniform(-.08,.08),w/6+g.uniform(-.08,.08),w/2]
        for a,b in zip(cut,cut[1:]): cc=c+nn*(a+b)/2;L.append(bbox((*cc,z),(wd,b-a-.012,.50*(1.14 if k==n//2 else 1)),rot(yaw)@rot(0,-tn),.026,.009,g))
    for sd in(-1,1):
        o=nn*sd;L+=ashlar(p+o*w/2,q+o*w/2,zs+.1,ztop,.36,g,.44,.72,out=o,bev=.028,skip=lambda x,y,z:((np.dot(np.array([x,y])-mc,t))/(r+.42))**2+((z+.12-zs)/(ry+.42))**2<1)
    for k in range(16):
        x0,x1=(k/16-.5)*2*(r+.05),((k+1)/16-.5)*2*(r+.05);xm=min(abs(x0),abs(x1));zz=zs+(ry+.30)*math.sqrt(max(0,1-(xm/(r+.30))**2));L.append(bbox((*(mc+t*(x0+x1)/2),(zz+ztop)/2),(x1-x0+.01,w-.5,max(.05,ztop-zz)),rot(yaw),.001,0,g))
    stone(K,L,p[0]+3)
def channel(K,a,b):
    a,b=np.array(a,float),np.array(b,float);l=np.linalg.norm((b-a)[:2]);yaw=math.atan2(*(b-a)[:2][::-1]);nn=np.array([-math.sin(yaw),math.cos(yaw)]);g=np.random.default_rng(int(a[0]*41+a[1]*5));L=[];c=(a+b)/2;R_=rot(yaw)
    L.append(bbox(c-[0,0,.42],(l+.02,1.7,.16),R_,.001,0,g));[L.append(bbox(c+[*(nn*sd*.72),.02],(l+.02,.2,.7),R_,.001,0,g)) for sd in(-1,1)]
    for k in range(2):
        o=(b-a)*((k+.5)/2-.5);L.append(bbox(c+o-[0,0,.42],(l/2-.012,1.98,.24),R_,.03,.01,g))
        for sd in(-1,1): L.append(bbox(c+o+[*(nn*sd*.72),.0],(l/2-.012,.32,.66),R_,.03,.01,g));L.append(bbox(c+o+[*(nn*sd*.74),.40],(l/2-.012,.44,.14),R_,.03,.01,g))
    stone(K,L,a[0]+9,.25)
