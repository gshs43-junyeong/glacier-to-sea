// 유적에 새로 세운 물길과 물문의 형상. 구운 구역에 뒤늦게 들어가므로 여기서 해 그림자도 그림자 그림에 찍고, 걸리는 풀과 걷는 바닥도 손본다.
// 좌표는 세계 좌표(x=서, y=남, z=위)로 짜고 마지막에 three 좌표로 바꾼다. real.js 가 구역을 열 때 prep() 을 부른다.
const V=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// 모서리가 닳은 상자(real.py 의 bbox 와 같은 모양): 꼭짓점마다 세 면의 점
const S=[],BF=[];for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1])S.push([x,y,z]);
{const P=[];for(let c=0;c<8;c++)for(let a=0;a<3;a++)P.push(S[c].map((v,k)=>v*(k===a?1:.8)));const ix=s=>(s[0]>0)*4+(s[1]>0)*2+(s[2]>0),id=(s,a)=>ix(s)*3+a;
 const out=(q,d)=>{const[a,b,c]=q.map(i=>P[i]),u=V(b,a,-1),v=V(c,a,-1),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];BF.push(...(n[0]*d[0]+n[1]*d[1]+n[2]*d[2]>0?q:[q[0],q[2],q[1]]))};
 for(let a=0;a<3;a++){const b=(a+1)%3,c=(a+2)%3;for(const s of[-1,1]){const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{const t=[0,0,0];t[a]=s;t[b]=u;t[c]=v;return id(t,a)}),d=[0,0,0];d[a]=s;out([q[0],q[1],q[2]],d);out([q[0],q[2],q[3]],d)}
  for(const u of[-1,1])for(const v of[-1,1]){const t0=[0,0,0];t0[a]=-1;t0[b]=u;t0[c]=v;const t1=[...t0];t1[a]=1;const q=[id(t0,b),id(t1,b),id(t1,c),id(t0,c)],d=[0,0,0];d[b]=u;d[c]=v;out([q[0],q[1],q[2]],d);out([q[0],q[2],q[3]],d)}}
 for(let c=0;c<8;c++)out([c*3,c*3+1,c*3+2],S[c])}
export const rot=(y=0,p=0,r=0)=>{const c=Math.cos,s=Math.sin,cy=c(y),sy=s(y),cp=c(p),sp=s(p),cr=c(r),sr=s(r);return[[cy*cp,cy*sp*sr-sy*cr,cy*sp*cr+sy*sr],[sy*cp,sy*sp*sr+cy*cr,sy*sp*cr-cy*sr],[-sp,cp*sr,cp*cr]]};
const mul=(M,v)=>[M[0][0]*v[0]+M[0][1]*v[1]+M[0][2]*v[2],M[1][0]*v[0]+M[1][1]*v[1]+M[1][2]*v[2],M[2][0]*v[0]+M[2][1]*v[1]+M[2][2]*v[2]];
// ---------- 자리
export const GATE=[345.1,56.35],BOX=[345.1,57.6],LIP=[365.45,53.3],PLATE=[350,69.2];
const wz=14.50;                                       // 나눔통의 물 높이
export const UP=[[332.3,46.9,14.66],[334.6,48.3,14.64],[338.5,50.7,14.61],[342.3,53.0,14.57],[344.5,54.35,14.55],[345.1,55.2,14.54],[345.1,56.35,14.52],[345.1,57.6,wz]];
export const WEST=[[345.1,57.6,wz],[346.2,57.45,14.49],[352,56.08,14.36],[358,54.72,14.22],[364.3,53.42,14.07],[LIP[0],LIP[1],14.05]];
export const SOUTH=[[345.1,57.6,wz],[345.1,59,14.44],[345.1,62.6,14.24],[345.1,64.9,14.17],[345.1,65.05,14.092],[345.1,66.5,14.09],[345.5,67.7,14.088],[346.5,68.65,14.084],[347.75,69.05,14.08]];
const GR=[[331,14.5],[334,14.1],[338,13.62],[342,14.05],[344,14.05],[345.1,13.8],[347,13.35],[349,12.85],[351,12.35],[353,11.7],[355,10.8],[357,10.25],[359,9.95],[361,9.55],[363,9.0]],gz=x=>{for(let i=1;i<GR.length;i++)if(x<=GR[i][0]){const a=GR[i-1],b=GR[i],t=Math.max(0,(x-a[0])/(b[0]-a[0]));return a[1]+(b[1]-a[1])*t}return GR.at(-1)[1]};
// 꺾은선을 부드럽게 이어 길이로 다시 나눈다. {p, d(누적 길이)}
export function line(P,step){const q=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(i-1,0)],b=P[i],c=P[i+1],d=P[Math.min(i+2,P.length-1)],l=Math.hypot(c[0]-b[0],c[1]-b[1]),n=Math.max(2,Math.ceil(l/.1)),la=Math.max(Math.hypot(b[0]-a[0],b[1]-a[1]),.01),ld=Math.max(Math.hypot(d[0]-c[0],d[1]-c[1]),.01);
  for(let k=0;k<n;k++){const t=k/n,o=[];for(let j=0;j<3;j++){const m0=j===2?c[2]-b[2]:l*((i?((b[j]-a[j])/la+(c[j]-b[j])/l)/2:(c[j]-b[j])/l)),m1=j===2?c[2]-b[2]:l*((i<P.length-2?((d[j]-c[j])/ld+(c[j]-b[j])/l)/2:(c[j]-b[j])/l)),t2=t*t,t3=t2*t;o.push((2*t3-3*t2+1)*b[j]+(t3-2*t2+t)*m0+(3*t2-2*t3)*c[j]+(t3-t2)*m1)}q.push(o)}}q.push(P.at(-1));
 const d=[0];for(let i=1;i<q.length;i++)d.push(d[i-1]+Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]));const L=d.at(-1),n=Math.max(2,Math.round(L/step)),o=[];let j=0;for(let i=0;i<=n;i++){const s=L*i/n;while(j<d.length-2&&d[j+1]<s)j++;const t=(s-d[j])/Math.max(d[j+1]-d[j],1e-6);o.push([...V(q[j],V(q[j+1],q[j],-1),t),s])}return o}
export const LAMPS=[[357.9,65.895,14.615],[347.02,74.62,14.65],[348,81.70,15.02]];   // 안마당 출구 옆 담턱, 수조 귀, 남쪽 벽의 창턱
let made=null;
// 돌 전체. flag 1 = 움직이는 문짝, 2 = 문짝의 물결 새김. 20 ms 쯤 걸려 hew 로 나눠 만들 수 있게 했다(prep)
export function stones(){if(!made)for(const _ of hew());return made}
function* hew(){const pos=[],nor=[],col=[],irr=[],uv=[],idx=[],g=rng(4417),gn=()=>(g()+g()+g()-1.5)*.8,cast=[];
 const box=(c,z,M=rot(),o={})=>{const{bev=.021,jit=.014,wet=0,moss=.14,tint=-.07+gn()*.24,flag=0,cav=1,shade=1,nocast=0}=o,h=z.map(v=>v/2),b=h.map(v=>Math.min(bev*(.6+1.3*g()),v*.45)),i0=pos.length/3;
  for(let k=0;k<8;k++){const J=[gn()*jit,gn()*jit,gn()*jit];for(let a=0;a<3;a++){const v=S[k].map((s,j)=>s*h[j]-s*b[j]*(j===a?0:1)+J[j]),n=[0,0,0];n[a]=S[k][a];const p=V(mul(M,v),c),m=mul(M,n);pos.push(p[0],p[2],-p[1]);nor.push(m[0],m[2],-m[1]);
   // 구운 하늘빛 대신 쓰는 값: 둘레 돌에서 잰 방향별 평균. 땅에 가까우면 어두워진다
   const up=m[2],e=up>0?.40+.07*up:.40+.15*up,gd=Math.min(1,.72+.28*Math.max(0,(p[2]-gz(p[0]))/1.2)),q=e*gd*shade;irr.push(q*(1.03-.02*up),q*(.98+.05*up),q*(.95+.24*Math.max(up,0)));
   col.push(Math.min(1,wet),Math.min(1,Math.max(0,moss+.10*gn()+.20*Math.max(0,1-(p[2]-gz(p[0]))/1.4))),Math.min(1,Math.max(0,.5+tint)),cav);uv.push(flag,0)}}
  for(const f of BF)idx.push(i0+f);if(!nocast)cast.push([c,z,M])};
 const Z=[0,0,0];
 // 통수로: 바닥돌과 옆돌
 const flume=(P,o={})=>{const L=line(P,.1),D=L.at(-1)[3],at=s=>{s=Math.min(D,Math.max(0,s));const i=Math.min(L.length-2,Math.floor(s/D*(L.length-1))),t=s/D*(L.length-1)-i;return V(L[i],V(L[i+1],L[i],-1),t)};let u=o.from||0;const end=o.to??D;
  while(u<end-.12){let e=1.05+.35*g();if(end-u-e<.45)e=end-u;const p=at(u),q=at(u+e),c=V(p,V(q,p,-1),.5),d=V(q,p,-1),l=Math.hypot(...d),M=rot(Math.atan2(d[1],d[0]),-Math.atan2(d[2],Math.hypot(d[0],d[1]))),f=v=>V(c,mul(M,v));
   if(!o.low)box(f([0,0,-.37]),[l-.012,.94,.20],M,{moss:.14});
   for(const s of[-1,1]){const w=o.low?.17:.21;box(f([0,s*((o.w??.52)/2+w/2),o.low?-.005:-.09]),[l-.014,w,o.low?.21:.42],V?M:M,{moss:o.low?.05:.16,wet:.10,bev:o.low?.022:.03})}u+=e}return{at,D}};
yield;const w=flume(WEST,{from:.62});yield;const s1=flume(SOUTH,{from:.62,to:7.35}),n1=flume(UP);yield;flume(SOUTH,{from:7.45,low:1,w:.40,to:99});
 box([345.1,64.86,13.93],[1.02,.34,.24],rot(.01),{moss:.1});
 yield;// 나눔통: 네 귀와 막힌 동쪽 벽, 바닥
 {const[x,y]=BOX;box([x,y,wz-.42],[1.5,1.5,.26],rot(.01),{moss:.2});for(const a of[-1,1])for(const b of[-1,1])box([x+a*.52,y+b*.52,wz+.02],[.46,.46,.66],rot(gn()*.03),{moss:.12,bev:.045});box([x-.55,y,wz+.0],[.34,.60,.58],rot(gn()*.02),{moss:.2});
  for(let z=gz(x)-.4;z<wz-.6;z+=.42)box([x,y,z+.2],[1.34,1.34,.41],rot(gn()*.02),{moss:.2});}
 yield;// 문틀: 홈이 난 두 기둥과 인방
 {const[x,y]=GATE,b=13.35;for(const a of[-1,1]){let z=b;for(const h of[.72,.84,.78,.70]){box([x+a*.66,y+gn()*.006,z+h/2],[.40+gn()*.02,.52+gn()*.02,h-.012],rot(gn()*.012),{moss:z<14.4?.22:.06,bev:.04});z+=h}
   for(const c of[-1,1])box([x+a*.475,y+c*.17,15.1],[.05,.10,1.9],rot(),{bev:.012,jit:.004,nocast:1})}   // 문짝이 타는 홈의 턱
  box([x,y,16.60],[2.02,.60,.40],rot(.006,0,.004),{bev:.05,moss:.02});box([x+.02,y,16.90],[1.36,.50,.20],rot(-.01),{bev:.045,moss:.05});
  // 문짝(닫힌 자리). 아래는 물때로 젖었다
  box([x,y,14.88],[.90,.155,1.30],rot(),{flag:1,bev:.03,jit:.005,tint:-.10,wet:.25,moss:.05});box([x,y,15.60],[1.0,.21,.17],rot(),{flag:1,bev:.03,jit:.004,tint:-.02,moss:0});
  yield;for(const f of[-1,1])for(let r=0;r<3;r++)for(let k=0;k<13;k++){const u=(k-6)*.052,ph=k*1.05;box([x+u,y+f*.080,15.22-r*.105+.022*Math.sin(ph)],[.058,.022,.024],rot(0,-.42*Math.cos(ph)),{flag:2,bev:.004,jit:.0008,tint:-.3,moss:0,nocast:1})}}
 yield;// 다리: 기둥 다섯과 마지막 문형 받침
 {const at=w.at,pier=(p,z0,z1,yaw,a=.80,b=1.0)=>{let z=z0,n=0;while(z<z1-.05){let h=.27+.17*g();if(z1-z-h<.16)h=z1-z;const k=z<z0+.9?1.14:1;const A=a*k+gn()*.04,B=b*k+gn()*.05,al=(n&1)&&a<b?0:1,sp=.36+.28*g(),L=al?A:B,o={moss:.13+.18*Math.max(0,1-(z-z0)/1.6),wet:z<9.95&&p[0]>356?.7:0,tint:-.10+gn()*.26};for(const e of[0,1]){const w=L*(e?1-sp:sp),c=(e?1:-1)*(L-w)/2,M=rot(yaw+gn()*.015),m=mul(M,al?[c,0,0]:[0,c,0]);box([p[0]+m[0],p[1]+m[1],z+h/2],al?[w-.011,B+gn()*.02,h-.010]:[A+gn()*.02,w-.011,h-.010],M,{...o,tint:-.10+gn()*.26})}z+=h;n++}};
  for(const x of[348.1,351.2,354.4,357.6,360.9]){yield;let s=0;while(at(s)[0]<x)s+=.05;const p=at(s),q=at(s+.2),yaw=Math.atan2(q[1]-p[1],q[0]-p[0]);pier(p,gz(x)-.55,p[2]-.64,yaw);box([p[0],p[1],p[2]-.555],[1.0,1.16,.17],rot(yaw),{bev:.03})}
  const q=at(19.4);for(const y of[51.72,54.88])pier([364.3,y],10.0,q[2]-.88,0,.62,.62);box([364.3,53.3,q[2]-.68],[.56,4.1,.42],rot(0,0,.004),{bev:.05,moss:.1});
  for(const y of[52.86,53.86])box([364.3,y-.01,q[2]-.41],[.5,.16,.14],rot(),{bev:.02,nocast:1});
  yield;// 상류 둑돌: 물길이 땅에 앉은 자리
  for(let s=1.2;s<n1.D-3;s+=.95){const p=n1.at(s),b=gz(p[0])-.25,q=n1.at(s+.2);if(p[2]-.47-b>.1)box([p[0],p[1],(b+p[2]-.46)/2],[.93,.86,p[2]-.46-b],rot(Math.atan2(q[1]-p[1],q[0]-p[0])+gn()*.02),{moss:.26})}
  for(let s=1.1;s<4.9;s+=.95){const p=s1.at(s);box([p[0],p[1],(13.5+p[2]-.46)/2],[.86,.93,p[2]-.46-13.5],rot(gn()*.02),{moss:.24})}}
 yield;// 돌등잔: 굽이 달린 낮은 그릇. 한쪽에 심지를 걸치는 부리가 있다
 for(const[x,y,z]of LAMPS){const pr=[[.085,0],[.092,.016],[.060,.034],[.066,.050],[.128,.078],[.156,.104],[.158,.120],[.142,.122],[.120,.104],[.06,.090],[.0,.086]],n=22;for(let k=0;k<pr.length-1;k++){const i0=pos.length/3,a=pr[k],b=pr[k+1],nr=b[1]-a[1],nz=a[0]-b[0],l=Math.hypot(nr,nz);
   for(const q of[a,b])for(let i=0;i<=n;i++){const t=i/n*6.28318,sp=1+.34*Math.exp(-((Math.atan2(Math.sin(t+1.57),Math.cos(t+1.57))/.26)**2))*Math.max(0,(q[1]-.05)/.07),c=Math.cos(t),s=Math.sin(t),r=q[0]*sp;pos.push(x+c*r,z+q[1],-(y+s*r));nor.push(c*nr/l,nz/l,-s*nr/l);col.push(0,k>6?0:.05,k>6?.02:.62,k>6?.45:1);const u=k>6?.24:.40+.05*nz/l;irr.push(u,u*.98,u*.96);uv.push(0,0)}
   for(let i=0;i<n;i++){const p=i0+i,q=p+n+1;idx.push(p,p+1,q+1,p,q+1,q)}}}
 // 강가 받이돌: 물을 끌어들이는 날개
 {const p=UP[0];box([p[0]-.35,p[1]-.95,14.42],[1.5,.5,1.0],rot(.5),{wet:.6,moss:.2,bev:.07});box([p[0]-1.0,p[1]+.30,14.45],[1.3,.45,.9],rot(.28),{wet:.6,moss:.2,bev:.07})}
 yield;return made={pos:new Float32Array(pos),nor:new Float32Array(nor),col:new Float32Array(col),irr:new Float32Array(irr),uv:new Float32Array(uv),idx:new Uint32Array(idx),cast,tris:idx.length/3}}
// ---------- 구역이 풀린 직후: 해 그림자를 찍고, 물길 자리의 풀을 거두고, 걷는 바닥을 막는다
const WS=line(WEST,.25),US=line(UP,.25),SS=line(SOUTH,.25);const near=(L,x,y)=>{let m=1e9,z=0;for(const p of L){const d=Math.hypot(p[0]-x,p[1]-y);if(d<m){m=d;z=p[2]}}return[m,z]};
// 오래 걸리는 일(약 180 ms)이라 제너레이터로 두고 yield 마다 화면을 쉬게 한다
export function* prep(p){yield;if(!made)yield* hew();const G=stones(),h=p.info.shadow;yield;
 if(h?.data){const D=new Uint16Array(h.data.buffer,h.data.byteOffset,h.w*h.h),su=h.u,sv=h.v,sd=p.info.sundir,ra=h.h/h.w,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],q=new Float32Array(G.pos.length);
  for(let i=0;i<q.length;i+=3){const P=[G.pos[i],G.pos[i+1],G.pos[i+2]],r=V(P,h.c,-1);q[i]=(dot(r,su)/h.sz+.5)*h.w-.5;q[i+1]=(dot(r,sv)/ra/h.sz+.5)*h.h-.5;q[i+2]=(dot(P,sd)-h.d0)/h.ds*65535}
  yield;for(let t=0;t<G.idx.length;t+=3){if(t%600===0)yield;const a=G.idx[t]*3,b=G.idx[t+1]*3,c=G.idx[t+2]*3,x0=q[a],y0=q[a+1],x1=q[b]-x0,y1=q[b+1]-y0,x2=q[c]-x0,y2=q[c+1]-y0,A=x1*y2-x2*y1;if(Math.abs(A)<1e-6)continue;
   for(let y=Math.max(0,Math.ceil(y0+Math.min(0,y1,y2)));y<=Math.min(h.h-1,y0+Math.max(0,y1,y2));y++)for(let x=Math.max(0,Math.ceil(x0+Math.min(0,x1,x2)));x<=Math.min(h.w-1,x0+Math.max(0,x1,x2));x++){const X=x-x0,Y=y-y0,u=(X*y2-x2*Y)/A,v=(x1*Y-X*y1)/A;if(u<-.001||v<-.001||u+v>1.001)continue;const z=q[a+2]+u*(q[b+2]-q[a+2])+v*(q[c+2]-q[a+2]),k=y*h.w+x;if(z>D[k])D[k]=z}}}
 for(const m of p.meshes){if(m.mat!=='inst')continue;const a=m.geo.attributes.position.array,c=m.geo.attributes.col.array;yield;for(let i=0;i<a.length/3;i++){if(i%200===199)yield;const x=a[i*3],y=-a[i*3+2],z=a[i*3+1];if(Math.hypot(x-347.6,y-73.7)<1.5&&!/^turf/.test(m.name)){c[i*4+1]=0;continue}   // 수조 돌바닥에 묻힌 넓은잎
  if(x<331||x>366||y<46||y>69)continue;const w=/^(broad|fern)/.test(m.name)?.85:.6;let[d,t]=near(US,x,y);if(d<w){c[i*4+1]=0;continue}[d,t]=near(SS,x,y);if(d<(y>65?.4:w)){c[i*4+1]=0;continue}[d,t]=near(WS,x,y);if(d<w&&z>t-1.5||Math.hypot(x-BOX[0],y-BOX[1])<1.1)c[i*4+1]=0}}
 // 걷는 바닥을 물을 때마다 불린다(한 장에 여러 번). 가장 가까운 점을 배열과 제곱 거리로만 찾는다
 const fl=L=>Float64Array.from(L.flatMap(p=>[p[0],p[1],p[2]])),fU=fl(US),fS=fl(SS),fW=fl(WS),nz={t:0},nr2=(A,x,y)=>{let m=1e9,k=0;for(let i=0;i<A.length;i+=3){const a=A[i]-x,b=A[i+1]-y,d=a*a+b*b;if(d<m){m=d;k=i}}nz.t=A[k+2];return m},post=[348.1,351.2,354.4,357.6,360.9].map(q=>WS.reduce((a,b)=>Math.abs(b[0]-q)<Math.abs(a[0]-q)?b:a));
 const f0=p.walk?.z,sh=f0&&(yield* shore(p,f0)),f=f0&&((x,y)=>{const z=f0(x,y);return z===null&&sh?sh(x,y):z});
 if(f)p.walk.z=(x,y)=>{const z=f(x,y);if(z===null||x<330||x>366||y<45||y>66)return z;if(y<63.2&&(nr2(fU,x,y)<.5184||nr2(fS,x,y)<.4624)||(x-BOX[0])**2+(y-BOX[1])**2<1.1025)return null;if(nr2(fW,x,y)<.5184&&nz.t-.55-z<1.8)return null;for(let i=0;i<5;i++){const w=post[i],a=x-w[0],b=y-w[1];if(a*a+b*b<.5184)return null}return z}}
// 걷는 격자는 파도가 닿기 한 뼘 앞에서 끝난다. 젖은 모래까지 발이 닿도록 바닥 삼각형에서 높이를 떠 이어 붙인다
export const TIDE={y:-9};
function* shore(p,f){const X0=409,Y0=84,S=.25,NX=104,NY=100,g=new Float32Array(NX*NY).fill(-9),k=new Float32Array(NX*NY).fill(-9),ok=new Uint8Array(NX*NY);
 for(const m of p.meshes){if(m.mat==='tide'||m.name==='tide'){TIDE.y=m.geo.attributes.position.getY(0);continue}const gr=m.mat==='rground',rk=/^r(rock|stone|wood)$/.test(m.mat)&&!/_lod|gravel/.test(m.name);if(!gr&&!rk)continue;
  const a=m.geo.attributes.position,ix=m.geo.index,D=gr?g:k,n=ix?ix.count:a.count,q=(t,c)=>{const v=ix?ix.getX(t):t;return c===0?(a.getX(v)-X0)/S:c===1?(-a.getZ(v)-Y0)/S:a.getY(v)};
  yield;for(let t=0;t<n;t+=3){if(t%6000===5997)yield;const x0=q(t,0),x1=q(t+1,0),x2=q(t+2,0);if(Math.max(x0,x1,x2)<0||Math.min(x0,x1,x2)>NX)continue;const y0=q(t,1),y1=q(t+1,1),y2=q(t+2,1);if(Math.max(y0,y1,y2)<0||Math.min(y0,y1,y2)>NY)continue;const z0=q(t,2),z1=q(t+1,2),z2=q(t+2,2),A=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);
   if(rk){for(const[x,y,z]of[[x0,y0,z0],[x1,y1,z1],[x2,y2,z2]]){const i=Math.round(x),j=Math.round(y);if(i>=0&&j>=0&&i<NX&&j<NY)D[j*NX+i]=Math.max(D[j*NX+i],z)}}if(Math.abs(A)<1e-6)continue;
   for(let j=Math.max(0,Math.ceil(Math.min(y0,y1,y2)));j<=Math.min(NY-1,Math.max(y0,y1,y2));j++)for(let i=Math.max(0,Math.ceil(Math.min(x0,x1,x2)));i<=Math.min(NX-1,Math.max(x0,x1,x2));i++){const u=((i-x0)*(y2-y0)-(x2-x0)*(j-y0))/A,v=((x1-x0)*(j-y0)-(i-x0)*(y1-y0))/A;if(u<-.01||v<-.01||u+v>1.02)continue;const z=z0+u*(z1-z0)+v*(z2-z0);if(z>D[j*NX+i])D[j*NX+i]=z}}}
 // 설 수 있는 칸: 물 깊이는 발목까지, 가파르지 않고, 바위에서 떨어진 곳. 원래 길과 이어진 칸만 연다
 const st=[],can=(i,j)=>{if(i<2||j<2||i>NX-3||j>NY-3)return 0;const z=g[j*NX+i];if(z<.10||z>1.3)return 0;for(const[a,b]of[[2,0],[-2,0],[0,2],[0,-2]])if(Math.abs(g[(j+b)*NX+i+a]-z)>.30)return 0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if(k[(j+b)*NX+i+a]>z+.16)return 0;return 1};
 yield;for(let j=0;j<NY;j++,yield)for(let i=0;i<NX;i++){const z=f(X0+i*S,Y0+j*S);if(z!==null&&Math.abs(z-g[j*NX+i])<.35)st.push(i,j)}
 yield;let nq=0;while(st.length){if(++nq%500===0)yield;const j=st.pop(),i=st.pop();for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=i+a,y=j+b,c=y*NX+x;if(x<0||y<0||x>=NX||y>=NY||ok[c]||!can(x,y)||f(X0+x*S,Y0+y*S)!==null)continue;ok[c]=1;st.push(x,y)}}
 return(x,y)=>{const a=(x-X0)/S,b=(y-Y0)/S,i=Math.floor(a),j=Math.floor(b);if(i<0||j<0||i>=NX-1||j>=NY-1||!ok[Math.round(b)*NX+Math.round(a)])return null;const u=a-i,v=b-j,q=(i,j)=>{const z=g[j*NX+i];return z>-5?z:g[Math.round(b)*NX+Math.round(a)]};return(q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v}}
