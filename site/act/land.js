// 길 밖의 땅과 물 높이. 걷는 격자는 길 둘레뿐이라, 구역을 읽을 때 형상의 삼각형을 25 cm 칸에 찍어 둔다(형상 배열은 GPU 에 올린 뒤 버려지므로 그 전에). 낙엽과 먼지가 내려앉을 자리를 찾는 데 쓴다
// 땅, 돌, 물을 따로 담는다. 아무것도 없는 칸은 빈 채로 두므로 우물 구멍과 벼랑 너머는 빈 곳으로 나온다
const NO=-32768,U_=.005;
export async function lowMap(meshes,rush=()=>true){const kind=m=>m.name.endsWith('_lod')?/^r(stone|rock|wood)$/.test(m.mat)?1:-1:/^(rground|rlime)$/.test(m.mat)?0:/^(brook|spring|pool|tide)$/.test(m.mat)?2:/^r(stone|rock|wood)$/.test(m.mat)?1:-1;
 const M=[];meshes.forEach((m,i)=>{const k=kind(m);if(k<0||k===1&&!m.name.endsWith('_lod')&&meshes[i+1]?.name===m.name+'_lod')return;M.push([k,m.geo])});if(!M.some(m=>!m[0]))return null;   // 돌은 성긴 형상이 있으면 그것으로 찍는다
 let x0=1/0,z0=1/0,x1=-1/0,z1=-1/0;for(const[k,g]of M)if(!k){const s=g.boundingSphere,r=s.radius;x0=Math.min(x0,s.center.x-r);x1=Math.max(x1,s.center.x+r);z0=Math.min(z0,s.center.z-r);z1=Math.max(z1,s.center.z+r)}
 const st=Math.max(.25,(x1-x0)/1000,(z1-z0)/1000),nx=Math.ceil((x1-x0)/st)+1,nz=Math.ceil((z1-z0)/st)+1,L=[0,1,2].map(()=>new Int16Array(nx*nz).fill(NO));let t0=performance.now();
 for(const[k,g]of M){const p=g.attributes.position.array,ix=g.index.array,h=L[k];
  for(let i=0;i<ix.length;i+=3){if(!(i%6000)&&performance.now()-t0>4&&!rush()){await new Promise(r=>setTimeout(r,0));t0=performance.now()}
   const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3,ax=(p[a]-x0)/st,az=(p[a+2]-z0)/st,bx=(p[b]-x0)/st,bz=(p[b+2]-z0)/st,cx=(p[c]-x0)/st,cz=(p[c+2]-z0)/st;
   const i0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.001)),i1=Math.min(nx-1,Math.floor(Math.max(ax,bx,cx)+.001));if(i0>i1)continue;const j0=Math.max(0,Math.ceil(Math.min(az,bz,cz)-.001)),j1=Math.min(nz-1,Math.floor(Math.max(az,bz,cz)+.001));if(j0>j1)continue;
   const D=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(D>-1e-7)continue;   // 위를 보는 면만
   for(let u=i0;u<=i1;u++)for(let v=j0;v<=j1;v++){const e=((bz-cz)*(u-cx)+(cx-bx)*(v-cz))/D,f=((cz-az)*(u-cx)+(ax-cx)*(v-cz))/D;if(e<-.02||f<-.02||e+f>1.02)continue;const y=Math.round((e*p[a+1]+f*p[b+1]+(1-e-f)*p[c+1])/U_),q=u*nz+v;if(y>h[q])h[q]=y}}}
 // 네 칸 사이를 잇는다. 가장 가까운 칸이 비었거나 높이가 크게 다르면 잇지 않는다
 const get=(h,x,z)=>{const a=(x-x0)/st,b=(z-z0)/st,i=Math.floor(a),j=Math.floor(b);if(i<0||j<0||i>=nx-1||j>=nz-1)return NO;const k=i*nz+j,u=a-i,v=b-j,n=h[k+(u>.5?nz:0)+(v>.5?1:0)];if(n===NO)return NO;const f=y=>y===NO||y-n>120||n-y>120?n:y;
  return(f(h[k])*(1-u)+f(h[k+nz])*u)*(1-v)+(f(h[k+1])*(1-u)+f(h[k+nz+1])*u)*v};
 const low=(x,z)=>{const y=get(L[0],x,z);return y===NO?null:y*U_};
 low.in=(x,z)=>x>x0+1&&z>z0+1&&x<x1-1&&z<z1-1;
 low.solid=(x,z)=>{const y=get(L[1],x,z);return y===NO?null:y*U_};
 low.water=(x,z)=>{const y=get(L[2],x,z);return y===NO?-99:y*U_};
 return low}
