// 바다의 기둥 무리(ruins.py 의 ST)를 속이 찬 바위로 만든다. 꾸러미의 기둥은 드러난 옆면만 있어, 틈으로 보면 뒤쪽이 통째로 비어 노을이 샜다.
// 속심: 높이마다 무리의 단면을 재어 그 안쪽에 어두운 통을 겹겹이 쌓는다. 겉줄: 무리 둘레에 키가 다른 낮은 기둥을 한두 줄 더 세워 앞뒤가 겹쳐 보이게 한다.
// 구역이 풀린 직후, 해 그림자 그림을 올리기 전에 한 번 부른다(real.js).
import {rng} from './act/ruinsgeo.js';
export const ST=[[452,86,2.9,7.2],[456.4,91.4,2.0,4.6],[447,96.5,1.8,3.4],[463,80,3.6,10.5],[431,104.5,2.2,3.9],[404,50,2.6,4.6],[410,45,3.2,6.4],[452,40,3.4,8.5],[458,46,2.0,4.2],[470,70,2.6,6.0],[436,32,2.4,5.0],[418,36,1.5,2.6],[426,108,1.3,2.0]];
const M=16,DZ=.55,Z0=-.7;
export function* stack(p,tour,stamp){let t_=performance.now();const rest=function*(){if(performance.now()-t_>1.5){yield;t_=performance.now()}};
 const pos=[],nor=[],col=[],irr=[],idx=[],BL=[],T=ST.map(()=>[]);
 // 무리마다 제 삼각형을 모은다
 for(const m of p.meshes){if(m.mat!=='rrock')continue;const P=m.geo.attributes.position.array,I=m.geo.index.array,E=m.geo.attributes.irr;for(let i=0;i<I.length;i+=3){if(i%1536===0)yield* rest();const a=I[i]*3,x=P[a],y=-P[a+2];if(x<400)continue;for(let k=0;k<ST.length;k++){const s=ST[k];if(Math.abs(x-s[0])<s[2]+1.7&&Math.abs(y-s[1])<s[2]+1.7){T[k].push(P,I[i],I[i+1],I[i+2],E.array,E.itemSize);break}}}}
 const V=(x,y,z,a,b,c,tn,cv,e)=>{pos.push(x,z,-y);nor.push(a*127,c*127,-b*127,0);col.push(z<.5?200:0,20,tn*255,cv*255);irr.push(e[0],e[1],e[2],0);return pos.length/3-1};
 for(let k=0;k<ST.length;k++){const[sx,sy,r,hc]=ST[k],L=T[k];if(!L.length)continue;const g=rng(300+k),lev=[];let c=[sx,sy];
  // 높이마다: 무리의 가운데에서 열여섯 쪽으로 가장 가까운 겉면까지의 거리
  for(let z=Z0;z<hc*1.3;z+=DZ){const R=new Float32Array(M).fill(99);yield* rest();
   for(let i=0;i<L.length;i+=6){if(i%3072===0)yield* rest();const P=L[i],q=[];for(let j=0;j<3;j++){const a=L[i+1+j]*3,b=L[i+1+(j+1)%3]*3,u=P[a+1]-z,v=P[b+1]-z;if(u<0===v<0)continue;const t=u/(u-v);q.push([P[a]+(P[b]-P[a])*t-c[0],-(P[a+2]+(P[b+2]-P[a+2])*t)-c[1]])}if(q.length<2)continue;
    const[[ax,ay],[bx,by]]=q,ex=bx-ax,ey=by-ay;for(let m=0;m<M;m++){const w=m*6.28319/M,dx=Math.cos(w),dy=Math.sin(w),D=dx*ey-dy*ex;if(Math.abs(D)<1e-6)continue;const s=(ax*ey-ay*ex)/D,u=(ax*dy-ay*dx)/D;if(s>.12&&u>=-.02&&u<=1.02&&s<R[m])R[m]=s}}
   let n=0,mx=0,my=0;for(let m=0;m<M;m++)if(R[m]<r+2){n++;mx+=Math.cos(m*6.28319/M)*R[m];my+=Math.sin(m*6.28319/M)*R[m]}
   if(n<M*.45){if(lev.length>2)break;lev.push(null);continue}
   for(let m=0;m<M;m++)if(R[m]>r+2){let a=1;while(R[(m+a)%M]>r+2)a++;R[m]=R[(m+a)%M]}lev.push({z,c,R});c=[c[0]+mx/n*.7,c[1]+my/n*.7]}
  const K=lev.filter(Boolean);if(K.length<2)continue;const A=K[0],Z=K[K.length-1],lx=(Z.c[0]-A.c[0])/(Z.z-A.z),ly=(Z.c[1]-A.c[1])/(Z.z-A.z),dark=[7,8,9];let prev=null;
  for(let i=0;i<K.length-1;i++){const a=K[i],b=K[i+1],ring=[[],[]];for(let m=0;m<M;m++){const w=m*6.28319/M,dx=Math.cos(w),dy=Math.sin(w),q=[a.R[m],b.R[m],(a.R[(m+M-1)%M]+a.R[(m+1)%M])*.56,(b.R[(m+M-1)%M]+b.R[(m+1)%M])*.56],s=Math.max(.05,Math.min(...q)-.07);for(const[j,u]of[[0,a],[1,b]])ring[j].push(V(a.c[0]+dx*s,a.c[1]+dy*s,j?b.z:a.z,dx,dy,0,.3,.12,dark))}
   for(let m=0;m<M;m++){const n=(m+1)%M;idx.push(ring[0][m],ring[0][n],ring[1][n],ring[0][m],ring[1][n],ring[1][m]);if(prev)idx.push(prev[m],prev[n],ring[0][n],prev[m],ring[0][n],ring[0][m])}prev=ring[1]}
  {const t=V(Z.c[0],Z.c[1],K[K.length-1].z,0,0,1,.3,.12,dark);for(let m=0;m<M;m++)idx.push(prev[m],prev[(m+1)%M],t)}
  // 겉줄. 빛은 무리의 겉면에서 같은 쪽을 보는 자리의 것을 얻어 쓴다
  const EB=Array.from({length:8},()=>[0,0,0,1e-3]);for(let i=0;i<L.length;i+=6){const P=L[i],a=L[i+1],x=P[a*3]-sx,y=-P[a*3+2]-sy,z=P[a*3+1];if(z<.8||Math.hypot(x,y)<r*.7)continue;const e=EB[Math.floor((Math.atan2(y,x)/6.28319+1)*8)%8];for(let j=0;j<3;j++)e[j]+=L[i+4][a*L[i+5]+j];e[3]++}yield* rest();
  const near=(x,y)=>tour.some(q=>Math.hypot(q[0]-x,-q[2]-y)<2.6),put=[],n=Math.round(4+r*8);
  for(let q=0;q<n*6&&put.length<n;q++){const w=g()*6.28319,m=Math.floor(w/6.28319*M)%M,R=A.R[m],d=R+(.02+1.0*g()*g()+(g()<.22?.6:0)),x=A.c[0]+Math.cos(w)*d,y=A.c[1]+Math.sin(w)*d,s=.30+.22*g()*(1.4-put.length/n);if(near(x,y)||put.some(o=>Math.hypot(o[0]-x,o[1]-y)<(o[2]+s)*.92))continue;put.push([x,y,s]);BL.push([x,y,s+.22]);yield* rest();
   let zt=.35+hc*(.14+.46*g()+.22*(1-put.length/n))*Math.max(.16,1-Math.max(0,d-R-.1)*2.1),tn=Math.max(.05,Math.min(.95,.5+.32*(g()+g()-1))),e0=EB[Math.floor(w/6.28319*8)%8],e=[0,1,2].map(j=>Math.min(255,e0[j]/e0[3]||40)),N=6,ph=g()*6.28,tx=(g()-.5)*.24,ty=(g()-.5)*.24,Q=Array.from({length:N},(_,i)=>{const a=ph+(i+(g()-.5)*.4)*6.28319/N,l=s*(.92+.16*g());return[Math.cos(a)*l,Math.sin(a)*l]}),bx=lx+(g()-.5)*.05,by=ly+(g()-.5)*.05,at=(u,v,z)=>[x+u+bx*(z-Z0),y+v+by*(z-Z0),z],B=.045,top=[];
   for(const u of K){if(u.z<.3)continue;if(u.z>zt)break;const X=x+bx*(u.z-Z0)-u.c[0],Y=y+by*(u.z-Z0)-u.c[1];if(Math.hypot(X,Y)-s-u.R[Math.round((Math.atan2(Y,X)/6.28319+1)*M)%M]>.04){zt=Math.max(.35,u.z-.2+.3*g());break}}   // 무리의 벽에서 떨어져 나온 높이부터는 세우지 않는다(외딴 말뚝이 된다)
   for(let i=0;i<N;i++){const a=Q[i],b=Q[(i+1)%N],l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/l,ny=-(b[0]-a[0])/l,z=(o,h)=>h+o[0]*tx+o[1]*ty,o=[V(...at(...a,Z0-.3),nx,ny,0,tn,.5,e),V(...at(...b,Z0-.3),nx,ny,0,tn,.5,e),V(...at(...b,z(b,zt-B)),nx,ny,0,tn,.9,e),V(...at(...a,z(a,zt-B)),nx,ny,0,tn,.9,e)];idx.push(o[0],o[1],o[2],o[0],o[2],o[3]);
    const k_=1-B/s,u=V(...at(a[0]*k_,a[1]*k_,z(a,zt)),nx*.5,ny*.5,.7,tn,1,e),v=V(...at(b[0]*k_,b[1]*k_,z(b,zt)),nx*.5,ny*.5,.7,tn,1,e);idx.push(o[3],o[2],v,o[3],v,u);top.push(V(...at(a[0]*k_,a[1]*k_,z(a,zt)),-tx*.9,-ty*.9,.97,tn,1,e.map(q=>Math.min(255,q*1.08))))}
   for(let i=1;i<N-1;i++)idx.push(top[0],top[i],top[i+1])}}
 if(!idx.length)return null;yield;const G={pos:new Float32Array(pos),nor:new Int8Array(nor),col:new Uint8Array(col),irr:new Uint8Array(irr),idx:new Uint16Array(idx)},h=p.info.shadow;yield;
 if(h?.data)yield* stamp({attributes:{position:{array:G.pos}},index:{array:G.idx}},h,new Uint16Array(h.data.buffer,h.data.byteOffset,h.w*h.h),p.info.sundir);
 G.hit=(x,y)=>x>400&&BL.some(b=>(x-b[0])**2+(y-b[1])**2<b[2]**2);G.n=[idx.length/3,pos.length/3];return G}
