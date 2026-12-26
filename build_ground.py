"""1단계: 지형, 동굴 통로, 시범 저수조를 구역 꾸러미로 만든다. 2단계부터 구역별 스크립트가 이 위에 물체를 더한다."""
import numpy as np,json,os,sys,where
from terrain import *
import zpk
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt,gaussian_filter
OUT=where.OUT;os.makedirs(OUT,exist_ok=True)
G=load();CELL=8  # 4 m 원경 칸
nx,ny=(G.shape[0]-1)//CELL,(G.shape[1]-1)//CELL;H=G[:nx*CELL+1,:ny*CELL+1].astype(float)
# 구역 배정: 칸마다 가장 가까운 바깥 길의 구역
Z={'ice':[p for p in main if p[0]<=107],'gorge':[p for p in main if 107<=p[0]<=200],'forest':[p for p in forest if p[0]>=196],'ruins':[p for p in main if p[0]>=299]}
cx=X0+(np.arange(nx)+.5)*CELL*ST;cy=Y0+(np.arange(ny)+.5)*CELL*ST;CC=np.stack(np.meshgrid(cx,cy,indexing='ij'),-1)
D=np.stack([cKDTree(np.concatenate([np.array(curve(p))]+([np.array(curve(trail))] if k_=='gorge' else []))[:,:2]).query(CC.reshape(-1,2))[0].reshape(nx,ny) for k_,p in Z.items()]);own=D.argmin(0);near=D.min(0)<np.where(CC[...,0]<50,12,np.where(CC[...,0]<58,22,30))
own=np.where(near,own,-1)
# 원경 격자와 만나는 테두리에서 상세 높이를 4 m 직선 보간으로 맞춘다
fx,fy=np.arange(H.shape[0]),np.arange(H.shape[1]);co=H[::CELL,::CELL];i=np.minimum(fx//CELL,nx-1);j=np.minimum(fy//CELL,ny-1);tx=((fx-i*CELL)/CELL)[:,None];ty=((fy-j*CELL)/CELL)[None]
BL=(co[i][:,j]*(1-tx)*(1-ty)+co[i+1][:,j]*tx*(1-ty)+co[i][:,j+1]*(1-tx)*ty+co[i+1][:,j+1]*tx*ty)
def upc(m): return np.kron(m,np.ones((CELL,CELL),bool))
# 굴 입구: 관 안에 들어간 지형 칸을 뺀다
def tube_d(p,x,y,z,up):
    c=np.array(curve(p,.4));d,k=cKDTree(c+[0,0,up]).query(np.stack([x.ravel(),y.ravel(),z.ravel()],1));return d.reshape(x.shape)
ICE=[p for p in main if p[0]<=60];IN=[(200,72,26.4)]+[p for p in main if 206<p[0]<235]+[(236.5,64,18.45)];EX=[(263,67.8,18.45)]+[p for p in main if 264<p[0]<300]+[(303.5,46.8,17.2)]
xs=(X0+(fx[:-1]+.5)*ST)[:,None]+np.zeros((1,len(fy)-1));ys=(Y0+(fy[:-1]+.5)*ST)[None]+np.zeros((len(fx)-1,1));mid=(H[1:,1:]+H[:-1,:-1])/2
hole=np.zeros(mid.shape,bool);lo_=np.minimum.reduce([H[1:,1:],H[:-1,:-1],H[1:,:-1],H[:-1,1:]]);hi_=np.maximum.reduce([H[1:,1:],H[:-1,:-1],H[1:,:-1],H[:-1,1:]])
MOUTH=[(IN,(198,214,56,80),1.95,1.45),(EX,(292,305,40,56),1.95,1.45)]
for p,(a,b,c,d),r,up in MOUTH:
    m=(xs>a)&(xs<b)&(ys>c)&(ys<d)
    for t in np.linspace(0,1,9): q=np.zeros_like(hole);q[m]=tube_d(p,xs[m],ys[m],(lo_+(hi_-lo_)*t)[m],up)<r;hole|=q
hole&=(hi_-lo_)>.5
hole|=np.hypot(xs-SKY[0],ys-SKY[1])<2.7
print('구멍 칸',hole.sum())
cut=hole&(np.hypot(xs-SKY[0],ys-SKY[1])>4)  # 굴 입구: 잘게 나눠 관 모양대로 도려낸다
ao=np.clip(1-(gaussian_filter(H,6)-H)/5,.35,1)
RD=np.array(curve(river));wetd=cKDTree(RD[:,:2]).query(np.stack([(X0+fx[:,None]*ST+0*fy).ravel(),(Y0+0*fx[:,None]+fy*ST).ravel()],1))[0].reshape(H.shape)
gX,gY=np.gradient(H,ST);ny_=1/np.sqrt(1+gX**2+gY**2);X=X0+fx[:,None]*ST+0.*fy;Y=Y0+0.*fx[:,None]+fy*ST
sm=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
wet=np.clip(1-wetd/6,0,1)+(1-sm(6,16,np.hypot(X-172,Y-72)))*.8+(1-sm(.6,2.2,H));snow=sm(66,60,X)*0+sm(66,76,H)*sm(120,70,X)*sm(.55,.8,ny_);veg=sm(140,190,X)*sm(425,385,X)*sm(3,7,H)*sm(.45,.75,ny_)
def sunlit():
    # 해 방향은 서쪽으로 갈수록 낮아진다. 지형이 가리는지 정점마다 따라가 본다
    a,b,c=[np.array(SUN[k])/np.linalg.norm(SUN[k]) for k in('ice','gorge','ruins')];t1=sm(95,125,X)[...,None];t2=sm(290,330,X)[...,None];s=(a*(1-t1)+b*t1)*(1-t2)+c*t2;m=np.full(H.shape,9.)
    for t in np.concatenate([np.arange(.8,12,.7),np.arange(12,130,2.5)]):
        z=map_coordinates(H,[fx[:,None]+s[...,0]*t/ST,fy[None]+s[...,1]*t/ST],order=1,mode='nearest');m=np.minimum(m,(H+.15+s[...,2]*t-z)/(t*.035+.12))
    n=np.stack([-gX,-gY,np.ones_like(gX)],-1)*ny_[...,None];return np.clip(m*.5+.5,0,1)*np.clip((n*s).sum(-1),0,1)
LIT=sunlit()
PD=np.minimum.reduce([path_d(q)[0] for q in([p for p in main if p[0]<=201],[p for p in main if p[0]>=299],forest)])[:H.shape[0],:H.shape[1]];veg=veg*sm(.5,1.7,PD+noise2(12,1.5)[:H.shape[0],:H.shape[1]]*.25)
COL=np.clip(np.stack([wet,veg,snow,ao],-1),0,1)
def grid(mask,step,Hh):
    """mask: 칸(step 단위) 사용 여부 -> 정점, 삼각형"""
    I,J=np.where(mask);n1=(H.shape[1]-1)//step+1;v=lambda a,b:a*n1+b
    f=np.concatenate([np.stack([v(I,J),v(I+1,J),v(I+1,J+1)],1),np.stack([v(I,J),v(I+1,J+1),v(I,J+1)],1)])
    P=np.stack([X[::step,::step],Y[::step,::step],Hh[::step,::step]],-1).reshape(-1,3);return P,f
def mouthcells(sel,Hd,attr):
    P,f=grid(cut&sel,1,Hd);V=np.concatenate([P,attr],1);T=V[f]
    for _ in range(7):  # 가장 긴 변을 반으로 나누기를 되풀이한다
        e=np.linalg.norm(T[:,[1,2,0],:3]-T[:,:,:3],axis=2);k=e.argmax(1);big=e.max(1)>.3
        if not big.any(): break
        B=T[big];kb=k[big];r=np.arange(len(B));a,b,c=B[r,kb],B[r,(kb+1)%3],B[r,(kb+2)%3];m=(a+b)/2;T=np.concatenate([T[~big],np.stack([a,m,c],1),np.stack([m,b,c],1)])
    c=T[:,:,:3].mean(1);ins=np.zeros(len(T),bool)
    for p,_,r,up in MOUTH: ins|=tube_d(p,c[:,0],c[:,1],c[:,2],up)<r
    T=T[~ins].reshape(-1,V.shape[1]);return T,np.arange(len(T)).reshape(-1,3)
def walkgrid(p,sel,cap,st=.25,pad=30):
    """길에서 cap m 안쪽이고 경사가 완만하며 물이 깊지 않은 곳"""
    c=np.array(curve(p));x0,x1=np.floor(c[:,0].min()-pad),np.ceil(c[:,0].max()+pad);y0,y1=np.floor(c[:,1].min()-pad),np.ceil(c[:,1].max()+pad);x=np.arange(x0,x1,st);y=np.arange(y0,y1,st);A,B=np.meshgrid(x,y,indexing='ij')
    z=h(A.ravel(),B.ravel()).reshape(A.shape).astype(float);a,b=np.gradient(z,st);s=np.hypot(a,b);d=cKDTree(c[:,:2]).query(np.stack([A.ravel(),B.ravel()],1))[0].reshape(A.shape)
    ok=((s<.75)|(d<1.0))&(d<cap)&sel(A,B,z);
    from scipy.ndimage import label,binary_opening
    ok=binary_opening(ok,iterations=2)|(ok&(d<1.0));L,_=label(ok);k=int(np.bincount(L[(d<.6)&ok]).argmax());return dict(x0=float(x0),y0=float(y0),st=st,z=np.where(L==k,z,np.nan))
def tube(p,r,up,flat,seed,ring=40,step=.45,close0=False):
    """바닥이 평평한 관. 길 높이가 바닥이다."""
    c=np.array(curve(p,step));t=np.gradient(c[:,:2],axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True);n=np.stack([-t[:,1],t[:,0]],1);R=np.random.default_rng(seed);ph=R.uniform(0,6.3,12);V=[]
    for k,q in enumerate(c):
        a=np.linspace(0,2*np.pi,ring,endpoint=False);s=k*step;rr=r*(1+.10*np.sin(a*2+s*.5+ph[0])+.08*np.sin(a*3-s*.8+ph[1])+.05*np.sin(a*7+s*1.7+ph[2])+.04*np.sin(a*11-s*2.3+ph[3]))
        if close0 and k<8: rr=rr*(.04+.96*np.sqrt(k/8))
        lx=np.cos(a)*rr*1.12;lz=np.sin(a)*rr+up;lz=np.maximum(lz,-.02+.03*np.sin(lx*5+s*3)) if flat else lz;V.append(np.stack([q[0]+n[k,0]*lx,q[1]+n[k,1]*lx,q[2]+lz],1))
    V=np.concatenate(V);m=len(c);a=np.arange(m-1)[:,None]*ring+np.arange(ring);b=np.arange(m-1)[:,None]*ring+(np.arange(ring)+1)%ring
    f=np.concatenate([np.stack([a,b,b+ring],-1).reshape(-1,3),np.stack([a,b+ring,a+ring],-1).reshape(-1,3)]);
    cen=V.reshape(m,ring,3).mean(1).repeat(ring,0);fn=np.cross(V[f[:,1]]-V[f[:,0]],V[f[:,2]]-V[f[:,0]]);inw=((cen[f[:,0]]-V[f[:,0]])*fn).sum(1);f=f if np.median(inw)>0 else f[:,::-1];return V,f
def tubewalk(p,w,st=.25):
    c=np.array(curve(p,.2));x0,y0=np.floor(c[:,:2].min(0)-3);x1,y1=np.ceil(c[:,:2].max(0)+3);A,B=np.meshgrid(np.arange(x0,x1,st),np.arange(y0,y1,st),indexing='ij');d,k=cKDTree(c[:,:2]).query(np.stack([A.ravel(),B.ravel()],1));z=np.where(d<w,c[k,2],np.nan).reshape(A.shape);return dict(x0=float(x0),y0=float(y0),st=st,z=z)
def merge(ws,st=.25):
    x0=min(w['x0'] for w in ws);y0=min(w['y0'] for w in ws);x1=max(w['x0']+w['z'].shape[0]*st for w in ws);y1=max(w['y0']+w['z'].shape[1]*st for w in ws);z=np.full((int(round((x1-x0)/st)),int(round((y1-y0)/st))),np.nan)
    for w in ws:
        i,j=int(round((w['x0']-x0)/st)),int(round((w['y0']-y0)/st));s=z[i:i+w['z'].shape[0],j:j+w['z'].shape[1]];s[:]=np.where(np.isfinite(s),s,w['z'])
    return dict(x0=x0,y0=y0,st=st,z=z)
import blocks,shade
stat={}
if __name__=="__main__":
    names=list(Z)
    caps={'ice':8,'gorge':9,'forest':8,'ruins':14}
    ALL=blocks.build(Z);SH=shade.Shade(ALL,H,X,Y)
    for k,n in enumerate(names):
        m=own==k;b=distance_transform_edt(np.pad(upc(m),1))[1:-1,1:-1]
        # 다른 구역의 상세 지형과 맞닿은 곳은 섞지 않는다. 원경과 맞닿은 곳만 직선으로 맞춘다
        far=distance_transform_edt(np.pad(upc(own>=0),1))[1:-1,1:-1];w=np.zeros(H.shape);e=np.minimum.reduce([np.pad(far,((a,1-a),(c,1-c)),mode='edge') for a in(0,1) for c in(0,1)]);inner=np.ones(H.shape,bool);u=np.pad(upc(own>=0),1)
        inner=u[1:,1:]&u[:-1,:-1]&u[1:,:-1]&u[:-1,1:];w=np.where(inner,np.clip(e/8,0,1),0);Hd=BL+(H-BL)*w
        P,f=grid(upc(m)&~hole,1,Hd);P2,f2=grid(m,CELL,H)
        AT=np.concatenate([COL.reshape(-1,4),LIT.reshape(-1,1)],1);T2,f3=mouthcells(upc(m),Hd,AT);f=np.concatenate([f,f3+len(P)]);A2=np.concatenate([AT,T2[:,3:]]);P=np.concatenate([P,T2[:,:3]])
        ms=[('ground','ground',zpk.mesh(P,f,col=A2[:,:4],lit=A2[:,4]))]
        wk=walkgrid(Z[n],(lambda A,B,z:(z>.5)|(A<0)) if n=='ruins' else (lambda A,B,z:z>-9),caps[n])
        if n=='gorge': wk=merge([wk,walkgrid(trail,lambda A,B,z:np.hypot(A-168.6,B-69.2)>3.7,2.3)])   # 폭포 뒤 샛길
        K=ALL[n];wk=K.walk(wk,Z[n],caps[n]);ms+=K.meshes(SH);far_=[('far','ground',zpk.mesh(P2,f2,col=COL[::CELL,::CELL].reshape(-1,4),lit=LIT[::CELL,::CELL].ravel()))]+K.meshes(SH,far=True)
        uq,iv=np.unique(f,return_inverse=True);P,A2,f=P[uq],A2[uq],iv.reshape(-1,3)
        ms[0]=('ground','ground',zpk.mesh(P,f,col=np.concatenate([A2[:,:3],A2[:,3:4]*SH.ao(P,f)[:,None]],1),lit=A2[:,4]*SH.sun(P)))
        if hasattr(K,'R'):   # 실사 단계: 바닥과 걷는 격자를 넘기고 굽기는 bake.py 가 한다
            import pickle;oth=[('leaf' if m=='grey' and c.shape[1]==3 and c[0,1]>c[0,0]*1.2 else m,v,q) for k2,Z2 in ALL.items() if k2!=n for _,m,v,q,c,fr in Z2.L if fr!='only' and m not in('water','fall')];pickle.dump(dict(info=K.info,P=P,f=f,A=A2,walk=wk,R=K.R,I=K.I,oth=oth,H=H[::2,::2],X=X[::2,::2],Y=Y[::2,::2],own=upc(m)),open(f'{n}.pkl','wb'));zpk.save(OUT+f'p_{n}.png',far_);print(n,'pkl',len(K.R));continue
        s=zpk.save(OUT+f'z_{n}.png',ms,wk,K.info);s2=zpk.save(OUT+f'p_{n}.png',far_);stat[n]=(sum(q[2]['ni'] for q in ms)//3,s,s2,int(np.isfinite(wk['z']).sum()/16));print(n,'삼각형',stat[n][0],'꾸러미 MB',round(s/1e6,2),'원경 KB',round(s2/1e3),'걷는 면적',stat[n][3],'m²',flush=True)
    P2,f2=grid(own<0,CELL,H);print('바깥 원경',len(f2),zpk.save(OUT+'p_rest.png',[('far','ground',zpk.mesh(P2,f2,col=COL[::CELL,::CELL].reshape(-1,4),lit=LIT[::CELL,::CELL].ravel()))])//1000,'KB')
