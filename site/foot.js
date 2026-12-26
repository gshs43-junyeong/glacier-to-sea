// 얼음 쪽 눈금 기둥의 받침: 비탈 아래로 드러난 받침돌을 흙 둔덕과 괴어 놓은 돌로 받친다.
// 흙은 이미 있는 땅의 정점을 들어 올려 만들므로 삼각형이 늘지 않는다. 돌은 한 덩어리이고 재질은 둘레의 바위(rrock)와 같다.
// 구역이 풀린 직후, 해 그림자 그림을 올리기 전에 한 번 부른다(real.js).
import {rng} from './act/ruinsgeo.js';
const PIL=[[64.6,75.3,21],[102.6,63.4,8]],R=3.1,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v;   // 기둥 자리(ice.py 의 pillar)와 난수
// 정이십면체를 n 번 나눈 공
const ball=n=>{const t=1.618034,V=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]];let F=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];for(;n--;){const M=new Map(),m=(a,b)=>{const k=a<b?a*4096+b:b*4096+a;if(!M.has(k)){M.set(k,V.length);V.push(V[a].map((v,i)=>v+V[b][i]))}return M.get(k)};F=F.flatMap(([a,b,c])=>{const d=m(a,b),e=m(b,c),f=m(c,a);return[[a,d,f],[b,e,d],[c,f,e],[d,e,f]]});for(const v of V){const l=Math.hypot(...v);for(let i=0;i<3;i++)v[i]/=l}}return{V,F}};
export function* foot(p,tour,stamp){let t_=performance.now();const rest=function*(){if(performance.now()-t_>1.5){yield;t_=performance.now()}};
 const B=[ball(1),ball(2)],pos=[],nor=[],col=[],irr=[],idx=[],BL=[];
 for(const[cx,cy,seed]of PIL){const g=rng(seed),near=[];
  // 둘레의 땅 정점을 모은다
  for(const m of p.meshes){if(m.mat!=='rground')continue;const a=m.geo.attributes,P=a.position.array,L=[];for(let i=0;i<P.length;i+=3){if(i%3072===0)yield* rest();if(Math.hypot(P[i]-cx,-P[i+2]-cy)<R+.6)L.push(i)}if(L.length)near.push({m,P,a,L})}
  if(!near.length)continue;const at=(x,y)=>{let s=0,w=0;for(const{P,L}of near)for(const i of L){const d=(P[i]-x)**2+(P[i+2]+y)**2;if(d<.5){const q=1/(d+.004);s+=q*P[i+1];w+=q}}return w?s/w:null};
  const z0=at(cx,cy);if(z0==null)continue;let dx=0,dy=0;for(let k=0;k<16;k++){const a=k*.3927,h=at(cx+Math.cos(a)*1.4,cy+Math.sin(a)*1.4);if(h!=null){dx-=Math.cos(a)*(h-z0);dy-=Math.sin(a)*(h-z0)}}const down=Math.atan2(dy,dx);yield* rest();
  // 둔덕: 받침 윗면 바로 아래에서 시작해 비탈보다 가파르게 내려가 땅에 묻힌다
  const wav=a=>Math.sin(a*3+seed)*.5+Math.sin(a*5-seed*2)*.35,mound=(x,y)=>{const d=Math.hypot(x-cx,y-cy),a=Math.atan2(y-cy,x-cx);return d>R?-99:z0+.17-Math.max(0,d-.86)*(1.08+.16*wav(a))-Math.max(0,d-2.3)*1.2+.05*Math.sin(x*5.1)*Math.sin(y*4.3)},old=[];
  for(const n of near){n.old=n.L.map(i=>n.P[i+1]);n.L.forEach((i,k)=>{const h=mound(n.P[i],-n.P[i+2]),z=n.old[k],u=cl((h-z)/.24+.5);n.P[i+1]=Math.max(z,z+(h-z)*u+.12*u*(1-u))})}yield* rest();
  // 옮긴 정점의 법선을 다시 구한다
  for(const{m,P,a,L}of near){const N=a.normal,o=N.array,st=N.itemSize??4,I=m.geo.index.array,S=new Map(L.map(i=>[i/3,[0,0,0]]));for(let t=0;t<I.length;t+=3){if(t%1536===0)yield* rest();const q=[I[t],I[t+1],I[t+2]];if(!S.has(q[0])&&!S.has(q[1])&&!S.has(q[2]))continue;const[A,B_,C]=q.map(i=>i*3),u=[0,1,2].map(k=>P[B_+k]-P[A+k]),v=[0,1,2].map(k=>P[C+k]-P[A+k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const i of q){const s=S.get(i);if(s)for(let k=0;k<3;k++)s[k]+=n[k]}}
   L.forEach((i,k)=>{if(P[i+1]-near.find(n=>n.P===P).old[k]<.004)return;const s=S.get(i/3),l=Math.hypot(...s)*(s[1]<0?-1:1);if(l)for(let c=0;c<3;c++)o[i/3*st+c]=Math.round(s[c]/l*(o instanceof Int16Array?32767:127))})}
  // 돌: 아래쪽 반원에 큰 것부터 괸다. 셋째쯤 땅에 묻힌다
  const E=(x,y)=>{let w=1e-3;const v=[.09,.09,.09];for(const{P,a,L}of near)for(const i of L){const d=(P[i]-x)**2+(P[i+2]+y)**2;if(d<1.6){const s=a.irr.itemSize??4;w++;for(let k=0;k<3;k++)v[k]+=a.irr.array[i/3*s+k]}}return v.map(q=>Math.max(58,q/w))},put=[];
  for(const[n,r0,r1,d0,d1]of[[4,.38,.52,1.2,1.6],[6,.22,.34,1.05,1.9],[10,.09,.17,1.0,2.3]])for(let k=0,q=0;k<n&&q<90;q++){const a=down+(g()+g()-1)*1.75,d=d0+(d1-d0)*g(),r=r0+(r1-r0)*g(),x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d;if(put.some(o=>Math.hypot(o[0]-x,o[1]-y)<(o[2]+r)*.80))continue;let h=at(x,y);if(h==null||h<z0-1.25)continue;for(let k=0;k<6;k++){const q=at(x+Math.cos(k*1.047)*r*.75,y+Math.sin(k*1.047)*r*.75);if(q!=null)h=Math.min(h,q+r*.12)}yield* rest();put.push([x,y,r]);k++;if(r>.2)BL.push([x,y,r+.25]);
   // 깨진 면 아홉으로 깎은 덩이. 모서리는 닳았다
   const{V,F}=B[r>.3?1:0],pl=Array.from({length:10},(_,i)=>{const z=1-(i+.5)/5,b=i*2.39996+g()*.9,s=Math.sqrt(1-z*z);return[Math.cos(b)*s,Math.sin(b)*s,z,.66+.30*g()]}),yaw=g()*6.28,sx=1.05+.3*g(),sz=.66+.22*g(),c=Math.cos(yaw),s=Math.sin(yaw),e=E(x,y),tn=cl(.42+.2*(g()-.5)),o=pos.length/3;
   for(const v of V){let q=0,n=[0,0,0];for(const w of pl){const f=(v[0]*w[0]+v[1]*w[1]+v[2]*w[2])/w[3];if(f>0){const u=Math.pow(f,14);q+=u;for(let k=0;k<3;k++)n[k]+=w[k]*u}}const l=1/Math.pow(q,1/14)*r,X=v[0]*l*sx,Y=v[1]*l,Z=v[2]*l*sz,nx=n[0]/sx,ny=n[1],nz=n[2]/sz,nl=Math.hypot(nx,ny,nz),up=nz/nl,zz=h+r*sz*.42+Z,bu=cl((zz-h)/(r*.7));
     pos.push(x+X*c-Y*s,zz,-(y+X*s+Y*c));nor.push((nx*c-ny*s)/nl*127,up*127,-(nx*s+ny*c)/nl*127,0);col.push(0,cl((up-.45)*.8)*110,tn*255,(.55+.45*bu)*255);for(let k=0;k<3;k++)irr.push(Math.min(255,e[k]*(.62+.38*bu)*(up<0?.7:1)));irr.push(0)}
   for(const f of F)idx.push(o+f[0],o+f[1],o+f[2])}}
 if(!idx.length)return null;yield;t_=performance.now();
 // 정이십면체의 감는 방향을 바깥으로 맞춘다
 {const q=i=>[0,1,2].map(k=>pos[idx[i]*3+k]),[a,b,c]=[q(0),q(1),q(2)],u=b.map((v,k)=>v-a[k]),v=c.map((w,k)=>w-a[k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],m=idx[0]*4;if(n[0]*nor[m]+n[1]*nor[m+1]+n[2]*nor[m+2]<0)for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]]}
 const G={pos:new Float32Array(pos),nor:new Int8Array(nor),col:new Uint8Array(col),irr:new Uint8Array(irr),idx:new Uint16Array(idx)},h=p.info.shadow;yield;
 if(h?.data)yield* stamp({attributes:{position:{array:G.pos}},index:{array:G.idx}},h,new Uint16Array(h.data.buffer,h.data.byteOffset,h.w*h.h),p.info.sundir);
 G.hit=(x,y)=>BL.some(b=>(x-b[0])**2+(y-b[1])**2<b[2]**2);return G}
