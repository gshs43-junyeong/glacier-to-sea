"""구역 꾸러미: 형상을 양자화·차분해 PNG 한 장에 담는다. 뷰어는 PNG 바이트를 직접 풀어 읽으므로 색 관리의 영향을 받지 않는다.
공개 링크에서도 열리도록 .bin 대신 .png 를 쓴다. 좌표는 three.js 기준 (x, z, -y)."""
import numpy as np,json,struct,zlib
def png(data,path,w=6144):
    row=w; h=-(-len(data)//row); a=np.frombuffer(data+b'\0'*(h*row-len(data)),np.uint8).reshape(h,row)
    raw=np.concatenate([np.zeros((h,1),np.uint8),a],1).tobytes(); c=lambda t,d:struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d))
    open(path,'wb').write(b'\x89PNG\r\n\x1a\n'+c(b'IHDR',struct.pack('>IIBBBBB',w//3,h,8,2,0,0,0))+c(b'IDAT',zlib.compress(raw,9))+c(b'IEND',b''))
def planes(a):  # (n,k) 부호 없는 정수 -> 바이트 면
    a=np.ascontiguousarray(a); b=a.view(np.uint8).reshape(a.shape[0],a.shape[1],a.itemsize); return b.transpose(1,2,0).tobytes()
def delta(a,t): d=np.diff(a.astype(np.int64),axis=0,prepend=0); z=(d<<1)^(d>>63); return z  # 지그재그
def to3(p): return np.stack([p[:,0],p[:,2],-p[:,1]],1)
def mesh(pos,idx,nor=None,uv=None,col=None,lit=None,y_up=False,irr=None,keep=False):
    """세계 좌표 메시 -> 꾸러미 조각. 정점은 처음 쓰인 순서로 다시 놓는다."""
    P=pos if y_up else to3(pos); idx=np.asarray(idx).reshape(-1,3).astype(np.int64)
    if nor is None:
        n=np.cross(P[idx[:,1]]-P[idx[:,0]],P[idx[:,2]]-P[idx[:,0]]); N=np.zeros_like(P,dtype=float)
        for k in range(3): np.add.at(N,idx[:,k],n)
        nor=N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
    elif not y_up: nor=to3(nor)
    f=idx.ravel()
    if keep: o=np.arange(len(P))
    else: u,first=np.unique(f,return_index=True); o=u[np.argsort(first)]; rm=np.empty(len(P),np.int64); rm[o]=np.arange(len(o)); f=rm[f]
    P=P[o];nor=nor[o]; lo,hi=P.min(0),P.max(0); s=np.maximum(hi-lo,1e-6)/65535
    if 2<(hi-lo).max()<126: lo=np.floor(lo*512)/512;s=np.full(3,1/512)
    q=np.round((P-lo)/s).astype(np.int64)
    parts=[('pos',planes(delta(q,0).astype('<u4'))),('nor',planes(np.clip(np.round(nor*127),-127,127).astype(np.int8).view(np.uint8))),('idx',planes(delta(f[:,None],0).astype('<u4')))]
    if uv is not None: parts.append(('uv',planes(delta(np.clip(np.round(uv[o]*65535),0,65535).astype(np.int64),0).astype('<u4'))))
    if col is not None: parts.append(('col',planes(np.clip(np.round(col[o]*255),0,255).astype(np.uint8))))
    if lit is not None: parts.append(('lit',planes(np.clip(np.round(lit[o].reshape(-1,1)*255),0,255).astype(np.uint8))))
    if irr is not None: parts.append(('irr',planes(np.clip(np.round(irr[o]*255),0,255).astype(np.uint8))))
    return dict(nv=len(o),ni=len(f),lo=[round(float(v),9) for v in lo],s=[float(v) for v in s],parts=parts)
def save(path,meshes,walk=None,extra=None,shadow=None):
    """meshes: [(이름, 재질, mesh())]. walk: dict(x0,y0,st,z=(nx,ny) 높이, 막힌 곳 nan)"""
    H={'meshes':[],**(extra or {})};B=[];off=0
    def put(b):
        nonlocal off
        B.append(b);o=off;off+=len(b);return [o,len(b)]
    for n,mat,m in meshes: H['meshes'].append({'name':n,'mat':mat,**{k:m[k] for k in('nv','ni','lo','s')},'parts':{k:put(b) for k,b in m['parts']}})
    if walk:
        z=walk['z'];ok=np.isfinite(z);z0=float(np.nanmin(z));q=np.where(ok,np.round((np.nan_to_num(z)-z0)*100)+1,0).astype('<u2')
        H['walk']={'x0':walk['x0'],'y0':walk['y0'],'st':walk['st'],'nx':z.shape[0],'ny':z.shape[1],'z0':round(z0,3),'at':put(planes(q.reshape(-1,1)))}
    if shadow: q=shadow.pop('q');H['shadow']={**shadow,'w':q.shape[1],'h':q.shape[0],'at':put(planes(delta(q.astype(np.int64).T,0).T.reshape(-1,1).astype('<u4'))[:q.size*3])}
    j=json.dumps(H,separators=(',',':')).encode();png(struct.pack('<I',len(j))+j+b''.join(B),path);import os;return os.path.getsize(path)
