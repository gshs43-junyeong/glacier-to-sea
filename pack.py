"""구운 결과를 꾸러미 z_구역.png 로 묶는다."""
import bpy,sys,pickle,os,numpy as np,zpk,where
from scipy.spatial import cKDTree
Z=sys.argv[1];OUT=where.OUT;IM=2.5;M=pickle.load(open(f'{Z}_ms.pkl','rb'));I_=np.load(f'{Z}_irr.npz');S=np.load(f'{Z}_shadow.npz');GAIN=np.array([2.45,2.2,1.55]) if Z=='forest' else 1.;enc=lambda a:np.cbrt(np.clip(np.maximum(a*GAIN,FLOOR)/IM,0,1));FLOOR=np.array([.055,.056,.044]) if Z=='forest' else 0.;WF=np.array([.068,.075,.072]) if Z=='forest' else 0.;o=[]   # 숲 그늘은 눈이 어둠에 익은 만큼 밝힌다
def lod(V,F,N,C,I,ratio=.22,U=None):
    """멀리서와 물 반사에 쓰는 가벼운 형상. 색과 빛은 가장 가까운 원래 정점(면 방향이 비슷한 것)에서 가져온다"""
    u,f=np.unique(F.ravel(),return_inverse=True);v=V[u];m=bpy.data.meshes.new('l');w,iv=np.unique(np.round(v*2000).astype(np.int64),axis=0,return_inverse=True);iv=iv.ravel();f=iv[f].reshape(-1,3);f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])];m.from_pydata((w/2000).tolist(),[],f.tolist());ob=bpy.data.objects.new('l',m);bpy.context.scene.collection.objects.link(ob);d=ob.modifiers.new('d','DECIMATE');d.ratio=ratio;d.use_collapse_triangulate=True
    e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();P=np.empty(len(e.vertices)*3,np.float32);e.vertices.foreach_get('co',P);P=P.reshape(-1,3).astype(float);T=np.empty(len(e.polygons)*3,np.int32);e.loops.foreach_get('vertex_index',T);T=T.reshape(-1,3);bpy.data.objects.remove(ob)
    fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);fn/=np.maximum(np.linalg.norm(fn,axis=1,keepdims=True),1e-9);p=P[T].reshape(-1,3);n=fn.repeat(3,0);ds,i=cKDTree(v).query(p,k=8);s=ds*3-(N[u][i]*n[:,None]).sum(-1);i=i[np.arange(len(p)),s.argmin(1)]   # 면마다 정점을 나눠 모서리를 또렷하게 둔다
    q,k=np.unique(np.concatenate([np.round(p*512),np.round(n*6)],1).astype(np.int64),axis=0,return_index=True)[0:2];key={tuple(a):j for j,a in enumerate(q)};r=np.array([key[tuple(a)] for a in np.concatenate([np.round(p*512),np.round(n*6)],1).astype(np.int64)]).reshape(-1,3)
    return zpk.mesh(p[k],r,n[k]*.8+N[u][i[k]]*.2,col=C[u][i[k]],irr=enc(I[u][i[k]]),uv=None if U is None else U[u][i[k]])
for n,mat,V,F,N,C,U in M['ms']:   # 큰 메시는 16 m 칸으로 나눠 화면 밖 칸을 그리지 않게 한다
    c=np.floor(V[F].mean(1)[:,:2]/({'gravel':44,'ground':34}.get(n,24) if Z in('ruins','forest') else {'gravel':22,'ground':24}.get(n,16))).astype(int) if len(F)>5e4 or n=='gravel' else np.zeros((len(F),2),int);u,iv=np.unique(c,axis=0,return_inverse=True);iv=iv.ravel()
    for k in range(len(u)):
        o.append((n,mat,zpk.mesh(V,F[iv==k],N,uv=U,col=C,irr=enc(np.maximum(I_[n],WF) if n.startswith('wood') else I_[n]) if n in I_ else None)))
        if n in('rock','stone','ice','wood') and (iv==k).sum()>1500: o.append((n+'_lod',mat,lod(V,F[iv==k],N,C,I_[n],.30 if n=='ice' else .22,U if n in('ice','wood') else None)))
IA,IK,IV,IN=M['I'];cell=30. if Z in('ruins','ice','forest') else 20.
for k,L in M['BASE'].items():
    for v,(V,F,N,U) in enumerate(L):
        m=(IK==k)&(IV==v)
        if not m.any(): continue
        o.append((f'{k}{v}','base',zpk.mesh(V,F,N,uv=U)))
        if k=='fern': r=(np.arange(len(V)//21)[:,None]*21+[0,9]).ravel();o.append((f'{k}{v}_lod','base',zpk.mesh(V,np.concatenate([np.stack([r,r+2,r+11],1),np.stack([r,r+11,r+9],1)]),N,uv=U)))   # 먼 칸에서 쓰는 가벼운 잎
        if k in('grass','turf','tuft'): r=np.arange(len(V)//5)*5;o.append((f'{k}{v}_lod','base',zpk.mesh(V,np.stack([r,r+1,r+4],1),N,uv=U)))
        a=IA[m];ci=np.floor(a[:,:2]/cell).astype(int);sc=a[:,3]/2.
        for c in np.unique(ci,axis=0): q=np.where((ci==c).all(1))[0];np.random.default_rng(len(q)).shuffle(q);b=a[q];h=np.random.default_rng(1).random(len(b));o.append((f'{k}{v}','inst',zpk.mesh(b[:,:3],np.zeros((0,3),int),IN[m][q],col=np.stack([b[:,4]/6.2832,sc[q],h,h*0],1),irr=enc(I_['probe'][m][q]),keep=True)))
Q=S['Q']
if Z=='forest':   # 빛줄기 자리: 볕이 든 조각 가운데 둘레가 그늘인 곳
    from layout import curve,forest as FP_;from terrain import h as H_;g=np.random.default_rng(3);sn=M['SN'];wy=np.array(curve([q for q in FP_ if q[0]>=196],.3));wt=cKDTree(wy[:,:2]);c=wy[g.integers(len(wy),size=9000),:2]+g.normal(0,6.5,(9000,2));d=wt.query(c)[0];c=c[(d>.6)&(d<15)&(c[:,0]>204)&(c[:,0]<318)]
    def lit(x,y): p=np.stack([x,y,H_(x,y)+.35],1);r=p-S['ce'];i=((r@S['u'])/S['sz']+.5)*Q.shape[1];j=((r@S['v'])/S['sz'])*Q.shape[1]+Q.shape[0]/2;i,j=np.clip(i.astype(int),0,Q.shape[1]-1),np.clip(j.astype(int),0,Q.shape[0]-1);return (p@sn-S['d0'])/S['ds']*65535>Q[j,i].astype(float)-60
    a=np.arange(12)*np.pi/6;rg=lambda r:np.mean([lit(c[:,0]+r*np.cos(q),c[:,1]+r*np.sin(q)) for q in a],0);r0=rg(.18);r1=rg(.5);r2=rg(2.4);sc=r0*1.2+r1-r2*1.1;o_=np.argsort(-sc);P_=[]
    for i in o_:
        if sc[i]<1.05 or len(P_)>=44: break
        if all(np.hypot(*(c[i]-q[:2]))>4.2 for q in P_): P_.append((*c[i],.35+.55*r1[i]))
    M['info']['shafts']=[round(float(v),2) for x,y,w in P_ for v in(x,float(H_(np.array([x]),np.array([y]))[0]),-y,w)];print('빛줄기',len(P_),'볕 드는 비율',round(float(r0.mean()),2))
n=zpk.save(OUT+f'z_{Z}.png',o,M['walk'],{**M.get('info',{}),'zone':Z,'irmax':IM,'sundir':zpk.to3(M['SN'][None])[0].round(5).tolist(),'suncol':M['SC'].tolist()},shadow=dict(q=Q,u=zpk.to3(S['u'][None])[0].tolist(),v=zpk.to3(S['v'][None])[0].tolist(),c=zpk.to3(S['ce'][None])[0].tolist(),sz=float(S['sz']),d0=float(S['d0']),ds=float(S['ds'])))
print(Z,'꾸러미 MB',round(n/1e6,2),'삼각형 만',round(sum(q[2]['ni'] for q in o)/3e4,1),'묶음',len(o))
