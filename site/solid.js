// 걷는 바닥 손질: 담·기둥·바위에 몸이 걸리는 칸을 지우고(solid_t.js 의 표, WRITE=1 node wallcheck.js 가 적는다), 유적 안마당 끝의 무너진 담에 바다로 내려서는 틈을 낸다.
// 구역 꾸러미를 푼 직후에 tunnel.js 의 before 가 부른다
import{T}from'./solid_t.js';
let skip=false;export const off=v=>{skip=v};   // wallcheck.js 가 표를 새로 적을 때 이미 지운 칸도 다시 보려고 끈다
export function solid(k,p){const w=p.walk;if(!w)return;
 if(k==='ruins'){const z=w.z;w.z=(x,y)=>{const a=z(x,y);return a!=null||!(x>356.2&&x<359.6&&y>63.2&&y<66)?a:x<357.3?13.98:x<358.4?13.92-(x-357.3)*.12:13.79-(x-358.4)*.75}}   // 틈의 디딤 높이. 안마당 13.9 에서 밖의 풀밭 13.3 까지
 const h=p.info?.walk,t=T[k];if(skip||!h||!t)return;const B=new Uint8Array(h.nx*h.ny);let n=0;for(const e of t.split(' ')){const[a,b]=e.split('.');n+=parseInt(a,36);const l=b?parseInt(b,36):1;B.fill(1,n,n+l);n+=l}
 const z=w.z;w.z=(x,y)=>{const i=Math.round((x-h.x0)/h.st),j=Math.round((y-h.y0)/h.st);return i>=0&&j>=0&&i<h.nx&&j<h.ny&&B[i*h.ny+j]?null:z(x,y)}}
// 담 끝(y 63~66.1)의 돌과 그 앞을 막던 부러진 기둥 밑동을 덩이째 빼고 밑돌만 남긴다. 드러난 면은 구운 빛이 까맣게 되어 있어, 뺀 돌의 같은 쪽 면이 받던 빛을 옮겨 적는다
export function carve(k,p){if(k!=='ruins')return;for(const m of p.meshes){const g=m.geo,s=g.boundingSphere;
  if(m.mat==='inst'){if(/^vine/.test(m.name)){const a=g.attributes.position.array,c=g.attributes.col.array;for(let i=0;i<a.length/3;i++)if(Math.abs(a[i*3]-358)<.6&&Math.abs(a[i*3+2]+66.12)<.05)c[i*4+1]=0}continue}   // 뺀 돌에 걸려 있던 덩굴 두 줄기
 if(m.mat!=='rstone'||!g.index||s&&Math.hypot(s.center.x-358,s.center.y-15,s.center.z+65)>s.radius+3)continue;
  const a=g.attributes.position.array,N=g.attributes.normal,I=g.index.array,R=g.attributes.irr,id=new Map(),up=[],B=[],L=[],fd=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},key=j=>Math.round(a[j]*500)+','+Math.round(a[j+1]*500)+','+Math.round(a[j+2]*500);
  for(let i=0;i<I.length;i+=3){const v=[I[i]*3,I[i+1]*3,I[i+2]*3];if(v.every(j=>Math.abs(a[j]-358)<.275)&&v.some(j=>a[j+1]>14.1&&a[j+2]>-66.4&&a[j+2]<-63)){I[i+1]=I[i+2]=I[i];continue}   // 담 속을 채운 심
   if(v.some(j=>a[j]<356.2||a[j]>359.1||a[j+1]<13||a[j+1]>17||a[j+2]>-62.9||a[j+2]<-68))continue;const q=v.map(j=>{const c=key(j);if(!id.has(c)){id.set(c,up.length);up.push(up.length);B.push([a[j],a[j+1],a[j+2],a[j],a[j+1],a[j+2]])}return id.get(c)});
   for(const w of[q[1],q[2]]){const A=fd(q[0]),C=fd(w);if(A!==C){up[C]=A;for(let c=0;c<3;c++){B[A][c]=Math.min(B[A][c],B[C][c]);B[A][c+3]=Math.max(B[A][c+3],B[C][c+3])}}}L.push(i,q[0])}
  const n=R?.itemSize,face=j=>{const x=N.getX(j),y=N.getY(j),z=N.getZ(j);return y>.8?0:z>.8?1:-1},sum=[[0,0,0,0],[0,0,0,0],[0,0,0,0]],gone=new Set();
  for(let i=0;i<L.length;i+=2){const b=B[fd(L[i+1])],y=-(b[2]+b[5])/2,x=(b[0]+b[3])/2,t=L[i];if(!(y>63.4&&y<66.05&&b[1]>13.7&&x>357.8&&x<358.2||x>356.7&&x<357.1&&y>63.8&&y<64.2&&b[1]>13.9||y>64.3&&y<64.6&&b[1]>13.5&&b[1]<13.65&&x>358.2&&x<358.4))continue;for(let c=0;c<3;c++)gone.add(I[t+c]);I[t+1]=I[t+2]=I[t]}
  if(!R||!gone.size)continue;for(const j of gone){const f=face(j);if(f<0)continue;const c=[0,1,2].map(q=>R.array[j*n+q]);if(c[0]+c[1]+c[2]<(R.array instanceof Uint8Array?30:R.array instanceof Uint16Array?7700:.12))continue;for(let q=0;q<3;q++)sum[f][q]+=c[q];sum[f][3]++}
  const pave=j=>a[j*3]<357.76&&a[j*3+1]>13.98&&a[j*3+1]<14.08&&face(j)===0;for(let j=0;j<a.length/3;j++)if(!gone.has(j)&&pave(j)&&a[j*3]>355&&a[j*3+2]<-64.95&&a[j*3+2]>-67.2){for(let q=0;q<3;q++)sum[2][q]+=R.array[j*n+q];sum[2][3]++}
  for(let j=0;j<a.length/3;j++){if(gone.has(j)||a[j*3]<356.2||a[j*3]>358.6||a[j*3+2]>-62.9||a[j*3+2]<-66.5||a[j*3+1]<13.6||a[j*3+1]>16.2)continue;const f=pave(j)?2:a[j*3]>357.4?face(j):-1;if(f<0||!sum[f][3]||f===2&&a[j*3+2]<-65)continue;for(let q=0;q<3;q++)R.array[j*n+q]=Math.max(R.array[j*n+q],sum[f][q]/sum[f][3])}R.needsUpdate=true}}
// 빙하 바깥면의 정점마다 땅에서 얼마나 가까운지를 uv 의 빈 자리에 적는다(1 땅속, 0 땅 위 1.6 m). ice.js 가 밑동을 자갈빛으로 물들인다
export function foot(k,p){if(k!=='ice')return;const C=.5,X=44,Z=-112,W=140,D=140,H=new Float32Array(W*D).fill(-1e9),at=(x,z)=>{const i=(x-X)/C|0,j=(z-Z)/C|0;return i<0||j<0||i>=W||j>=D?-1:i*D+j};
 for(const m of p.meshes)if(m.mat==='rground'&&!/_lod/.test(m.name)){const a=m.geo.attributes.position.array;for(let i=0;i<a.length;i+=3){const n=at(a[i],a[i+2]);if(n>=0&&a[i+1]>H[n])H[n]=a[i+1]}}
 for(let r=0;r<4;r++){const q=H.slice();for(let i=1;i<W-1;i++)for(let j=1;j<D-1;j++){const n=i*D+j;if(q[n]<-1e8)H[n]=Math.max(q[n-1],q[n+1],q[n-D],q[n+D])}}
 for(const m of p.meshes)if(m.mat==='rice'){const a=m.geo.attributes.position.array,u=m.geo.attributes.uv?.array;if(!u)continue;const M=u instanceof Uint16Array?65535:1;for(let i=0,j=1;i<a.length;i+=3,j+=2){if(a[i]<46)continue;const n=at(a[i],a[i+2]);if(n<0||H[n]<-1e8||H[n]>71)continue;u[j]=Math.max(0,Math.min(1,1-(a[i+1]-H[n])/1.6))*M}}}
// 유적 쪽 돌문: 아치돌과 문설주의 앞면이 담돌보다 몇 cm 만 튀어나와, 깎인 모서리가 담돌에 묻히고 가운데만 얇은 파편처럼 비쳤다. 앞면만 더 내밀어 모서리까지 드러낸다
export function proud(M,p0,to){for(const m of M){if(m.mat!=='rstone'||m.geo.userData.pr)continue;m.geo.userData.pr=1;const a=m.geo.attributes.position.array,I=m.geo.index.array,n=a.length/3,id=new Map(),up=[],B=[],q=new Int32Array(n),fd=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},sl=j=>{const x=a[j*3]-p0[0],z=a[j*3+2]-p0[2];return[x*to[0]+z*to[1],z*to[0]-x*to[1],a[j*3+1]-p0[1]]};
  for(let j=0;j<n;j++){const k=Math.round(a[j*3]*500)+','+Math.round(a[j*3+1]*500)+','+Math.round(a[j*3+2]*500);if(!id.has(k)){id.set(k,up.length);up.push(up.length);const s=sl(j);B.push([...s,...s])}q[j]=id.get(k)}
  for(let t=0;t<I.length;t+=3)for(const e of[1,2]){const A=fd(q[I[t]]),C=fd(q[I[t+e]]);if(A!==C){up[C]=A;for(let c=0;c<3;c++){B[A][c]=Math.min(B[A][c],B[C][c]);B[A][c+3]=Math.max(B[A][c+3],B[C][c+3])}}}
  for(let j=0;j<n;j++){const b=B[fd(q[j])],l=Math.abs(b[1]+b[4])/2;if(!(b[0]<-.7&&b[3]>.052&&b[3]<.18&&l<2.2&&b[5]<3.2||b[0]>.06&&b[3]<.13&&l<.3)||sl(j)[0]<-.25)continue;a[j*3]+=to[0]*.07;a[j*3+2]+=to[1]*.07}}}
