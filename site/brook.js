// 여울과 개울: 물길의 흐름을 불러올 때 한 번 풀어 정점에 적고, 무늬는 그 흐름의 좌표(물이 지나온 시간, 물살의 옆자리)에 붙여 흘린다.
// 물살은 돌을 돌아 갈라지고, 거품은 가파른 데와 돌 뒤에서 생겨 물살을 타고 끌리다 잦아든다. 가파른 구간은 소와 여울목이 번갈아 드는 물 계단으로 만든다.
// 새로 받는 자료는 없다. 받는 형상(구운 땅, 돌, 물)만 읽는다
import * as THREE from 'three';
export const BV=3.2;   // 정점에 적는 물살의 가장 큰 빠르기(m/s)
const cl=v=>v<0?0:v>1?1:v,ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)},seed=s=>()=>{s=(s*16807)%2147483647;return s/2147483647};
const h2=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)},vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);return(h2(i,j)*(1-u)+h2(i+1,j)*u)*(1-v)+(h2(i,j+1)*(1-u)+h2(i+1,j+1)*u)*v};
// 물길의 가운데 선(layout.py 의 river). 돌의 수, 나이, 피할 자리
const LINE={ice:[[-7,105],[4,98.6],[14,89.8],[22,93],[30,95.2],[38,91],[45.5,85.2],[53,80.7],[60,76.4],[67,67.2],[76,58],[92,58],[106,46],[124,46]],gorge:[[92,58],[106,46],[124,46],[146,52],[163,64],[168,68]],ruins:[[284,51],[302,44],[328,46],[356,54],[376,54],[385.5,58],[391,61.5],[398,67],[410,78],[430,104]]};
const JOB={ice:{step:.4,x1:1e9,seed:5},gorge:{step:.5,x1:165.9,seed:9},ruins:{step:.42,x1:1e9,seed:21}};
// 굽은 선(Catmull-Rom)을 .25 m 마다 끊는다
function curve(P){const L=[];let s=0;for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)],n=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/.25);for(let k=0;k<n;k++){const t=k/n,f=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t),x=f(0),y=f(1),q=L.at(-1);if(q)s+=Math.hypot(x-q[0],y-q[1]);L.push([x,y,s])}}return L}
// 물에 박힌 돌 하나: 둥글게 닳은 덩이를 몇 면으로 깎고 잔굴곡을 준다
function pebble(r,q){const g=new THREE.IcosahedronGeometry(1,q),p=g.attributes.position.array,K=new Map(),V=[],I=[];for(let i=0;i<p.length;i+=3){const k=[p[i],p[i+1],p[i+2]].map(v=>Math.round(v*1e3)).join();if(!K.has(k)){K.set(k,V.length);V.push([p[i],p[i+1],p[i+2]])}I.push(K.get(k))}
 const cut=Array.from({length:11},()=>{const a=r()*6.283,z=r()*1.7-.7,c=Math.sqrt(Math.max(0,1-z*z));return[Math.cos(a)*c,z,Math.sin(a)*c,.56+r()*.30]}),o=r()*50;
 for(const v of V){const l=1+.13*(vn(v[0]*1.7+o,v[2]*1.7+v[1]*2.1)-.5)*2+.05*(vn(v[0]*5+o,v[2]*5-v[1]*4)-.5)*2;for(let k=0;k<3;k++)v[k]*=l;for(const c of cut){const d=v[0]*c[0]+v[1]*c[1]+v[2]*c[2]-c[3];if(d>0)for(let k=0;k<3;k++)v[k]-=c[k]*d*.93}}
 return[V,I]}
// 분배탑에서 마당 수조로 내려오는 돌 물길의 물 띠. 좁고 가팔라 물이 줄곧 빠르다. 모서리에 스치는 물만 희게 인다
const DUCT=[[323.3,66.6],[330.6,71.6],[338,75.6],[346.6,77]];
function strip(P,I,pos,col,st,idx){const N=new Map();for(const v of I){if(!N.has(v)){const x=P[v*3],y=-P[v*3+2];let m=1e9,S=0,L=0,a=0,b=0,s=0;for(let k=0;k<3;k++){const p=DUCT[k],q=DUCT[k+1],l=Math.hypot(q[0]-p[0],q[1]-p[1]),ex=(q[0]-p[0])/l,ey=(q[1]-p[1])/l,t=Math.max(k?0:-2,Math.min(k<2?l:l+2,(x-p[0])*ex+(y-p[1])*ey)),d=(p[0]+ex*t-x)**2+(p[1]+ey*t-y)**2;if(d<m){m=d;S=s+t;L=ex*(y-p[1])-ey*(x-p[0]);a=ex;b=ey}s+=l}
  const e=ss(.12,.27,Math.abs(L)),f=.16+.34*e+.30*Math.max(0,vn(S*1.1,3)-.45)+.5*ss(1.2,0,S);N.set(v,pos.length/3);pos.push(x,P[v*3+1],-y);col.push(.09,cl(f),.5+a*1.9/BV*.5,.5-b*1.9/BV*.5);st.push(40+S/1.9,L*2.2,0,0)}idx.push(N.get(v))}}
// 되풀이가 많은 셈은 보통 함수로 둔다(제너레이터 안의 반복문은 빨라지지 않는다)
function side(C,x,y,i,S,L){let c;let m=1e9,b=0;for(let k=0;k<C.length;k+=4){const d=(C[k][0]-x)**2+(C[k][1]-y)**2;if(d<m){m=d;b=k}}m=1e9;c=b;for(let k=Math.max(0,b-4);k<Math.min(C.length-1,b+5);k++){const p=C[k],q=C[k+1],ex=q[0]-p[0],ey=q[1]-p[1],l=ex*ex+ey*ey,t=cl(((x-p[0])*ex+(y-p[1])*ey)/l),d=(p[0]+ex*t-x)**2+(p[1]+ey*t-y)**2;if(d<m){m=d;S[i]=p[2]+(q[2]-p[2])*t;L[i]=(ex*(y-p[1])-ey*(x-p[0]))/Math.sqrt(l)}}}
function nearest(P,x,z){let a=1e9,b=-1;for(let i=0;i<P.length;i+=5){const u=P[i]-x,v=P[i+1]-z,d=u*u+v*v;if(d<a){a=d;b=i}}return b<0?[.4,.4,.4]:[P[b+2],P[b+3],P[b+4]]}
function sweepF(Wt,rev,O,sw,a,b,c,d,f,nx){const m=Wt.length;for(let q=0;q<m;q++){const i=Wt[rev?m-1-q:q];if(O[i]||!sw[i])continue;f[i]+=1.86*((a[i]*f[i+1]+b[i]*f[i-1]+c[i]*f[i+nx]+d[i]*f[i-nx])/sw[i]-f[i])}}
function sweepG(Wt,rev,wet,ux,uz,g,nx,w){const m=Wt.length;for(let q=0;q<m;q++){const i=Wt[rev?m-1-q:q];let a=0,c=0;if(wet[i+1]){a+=g[i+1]+(uz[i]+uz[i+1])*.5*w;c++}if(wet[i-1]){a+=g[i-1]-(uz[i]+uz[i-1])*.5*w;c++}if(wet[i+nx]){a+=g[i+nx]-(ux[i]+ux[i+nx])*.5*w;c++}if(wet[i-nx]){a+=g[i-nx]+(ux[i]+ux[i-nx])*.5*w;c++}if(c)g[i]+=1.6*(a/c-g[i])}}
function sweepA(Wt,rev,wet,ux,uz,src,F,nx,s){const m=Wt.length;for(let q=0;q<m;q++){const i=Wt[rev?m-1-q:q],v=Math.hypot(ux[i],uz[i]);if(v<.03){F[i]=src[i];continue}const u=i%nx-ux[i]/v,t=(i/nx|0)-uz[i]/v,i_=Math.floor(u),j_=Math.floor(t),e=u-i_,o=t-j_;let c=0,W_=0;const j=j_*nx+i_;for(let k=0;k<4;k++){const p=j+(k&1)+(k>>1)*nx,wq=(k&1?e:1-e)*(k>>1?o:1-o);if(wet[p]){c+=F[p]*wq;W_+=wq}}c=W_>.05?c/W_:0;F[i]=Math.max(src[i],c*Math.exp(-s/v/.74))}}
/* 물길 하나를 푼다. geo = 받은 물 형상, land = 땅 형상들, rock = 돌 형상들, walk(x,y) = 걷는 바닥(거기에는 돌을 놓지 않는다), stamp = 새 돌을 그림자 그림에 찍는 함수
   돌려주는 것 {water, rest, rocks}: rest 는 격자가 아닌 물(돌 물길의 띠, 폭포 사이의 웅덩이) */
export function* brooks(zone,geo,land,rock,walk){const J=JOB[zone],s=J.step/2,C=curve(LINE[zone]),P=geo.attributes.position.array,IX=geo.index.array,rnd=seed(J.seed);let t_=performance.now();const late=()=>performance.now()-t_>1.5;   // 되풀이가 긴 데서는 횟수가 아니라 시간을 보고 쉰다
 // ---- 격자를 되찾는다
 const cnt=new Map();for(let v=0;v<P.length/3;v++){if(v%500===499&&late()){yield;t_=performance.now()}const k=Math.round(((P[v*3]/J.step)%1+1)%1*50)+','+Math.round(((-P[v*3+2]/J.step)%1+1)%1*50);cnt.set(k,(cnt.get(k)||0)+1)}
 const[gx,gy]=[...cnt].sort((a,b)=>b[1]-a[1])[0][0].split(',').map(v=>v/50),on=(v,o)=>{const e=((v/J.step-o)%1+1)%1;return e<.03||e>.97},use=new Uint8Array(P.length/3),rest=[];yield;
 for(let t=0;t<IX.length;t+=3){if(t%3000===2997&&late()){yield;t_=performance.now()}let ok=1;for(let c=0;c<3;c++){const v=IX[t+c];if(P[v*3]>J.x1||!on(P[v*3],gx)||!on(-P[v*3+2],gy))ok=0}if(ok)for(let c=0;c<3;c++)use[IX[t+c]]=1;else rest.push(IX[t],IX[t+1],IX[t+2])}
 yield;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let v=0;v<use.length;v++)if(use[v]){const x=P[v*3],y=-P[v*3+2];x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
 const nx=Math.round((x1-x0)/s)+3,ny=Math.round((y1-y0)/s)+3,n=nx*ny,X=i=>x0+(i%nx-1)*s,Y=i=>y0+((i/nx|0)-1)*s;yield;
 const w=new Float32Array(n).fill(-99);for(let v=0;v<use.length;v++)if(use[v])w[(Math.round((-P[v*3+2]-y0)/s)+1)*nx+Math.round((P[v*3]-x0)/s)+1]=P[v*3+1];
 for(let j=1;j<ny-1;j++){if(j%4===0&&late()){yield;t_=performance.now()}for(let i=1;i<nx-1;i++){const a=(i-1)&1,b=(j-1)&1,q=j*nx+i;if(!a&&!b)continue;let h=0,m=0;for(const e of a?[-1,1]:[0])for(const f of b?[-1,1]:[0]){const v=w[q+f*nx+e];if(v>-90){h+=v;m++}}if(m===(a?2:1)*(b?2:1))w[q]=h/m}}
 const A=[];for(let i=0;i<n;i++)if(w[i]>-90)A.push(i);const D=[1,-1,nx,-nx];yield;
 {const t=new Float32Array(n);for(let k=0;k<8;k++){yield;for(const i of A){let h=0,m=0;for(const d of D)if(w[i+d]>-90){h+=w[i+d];m++}t[i]=m?(w[i]+h/m)*.5:w[i]}for(const i of A)w[i]=t[i]}}
 // ---- 물길에서의 자리: 흘러온 거리 S 와 옆으로 벗어난 거리 L
 const S=new Float32Array(n),L=new Float32Array(n);{let c=0,c0=0;for(const i of A){if(++c0%100===0&&late()){yield;t_=performance.now()}side(C,X(i),Y(i),i,S,L)}}
 // ---- 땅과 돌의 높이를 격자에 찍는다. 돌은 위를 보는 면의 높이와, 물 위에서 아래를 보는 면(다리 밑)의 높이를 함께 본다
 const G=new Float32Array(n).fill(-99),R=new Float32Array(n).fill(-99),U=new Float32Array(n).fill(99);let ops=0;
 const put=function*(p,ix,k){for(let t=0;t<ix.length;t+=3){if(++ops%200===0&&late()){yield;t_=performance.now()}const a=ix[t]*3,b=ix[t+1]*3,c=ix[t+2]*3,ax=(p[a]-x0)/s+1,ay=(-p[a+2]-y0)/s+1,bx=(p[b]-x0)/s+1,by=(-p[b+2]-y0)/s+1,cx=(p[c]-x0)/s+1,cy=(-p[c+2]-y0)/s+1,i0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),i1=Math.min(nx-1,Math.floor(Math.max(ax,bx,cx)));if(i0>i1)continue;const j0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),j1=Math.min(ny-1,Math.floor(Math.max(ay,by,cy)));if(j0>j1)continue;
   const d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(d)<1e-9)continue;for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const q=j*nx+i;if(w[q]<-90)continue;const e=((by-cy)*(i-cx)+(cx-bx)*(j-cy))/d,f=((cy-ay)*(i-cx)+(ax-cx)*(j-cy))/d;if(e<-1e-5||f<-1e-5||e+f>1.00001)continue;const h=e*p[a+1]+f*p[b+1]+(1-e-f)*p[c+1];if(k===0){if(h>G[q])G[q]=h}else if(d>0){if(h>R[q])R[q]=h}else if(h>w[q]+.12&&h<U[q])U[q]=h}}};
 const near=g=>{const b=g.boundingSphere||(g.computeBoundingSphere(),g.boundingSphere);return b.center.x+b.radius>x0&&b.center.x-b.radius<x1&&-b.center.z+b.radius>y0&&-b.center.z-b.radius<y1};
 for(const g of land)if(near(g))yield* put(g.attributes.position.array,g.index.array,0);for(const g of rock)if(near(g))yield* put(g.attributes.position.array,g.index.array,1);
 const no=new Uint8Array(n);for(const i of A)if(G[i]<-90){G[i]=w[i]-.4;no[i]=1}   // no = 밑에 받은 땅이 없는 칸
 // ---- 구간마다의 기울기와 빠르기
 yield;const Smax=C.at(-1)[2],nb=Math.ceil(Smax/.5)+2,hb=new Float32Array(nb),mb=new Float32Array(nb);for(const i of A)if(w[i]>G[i]&&Math.abs(L[i])<1.2){const b=S[i]*2|0;hb[b]+=w[i];mb[b]++}for(let b=0;b<nb;b++)hb[b]=mb[b]?hb[b]/mb[b]:NaN;
 const sl=new Float32Array(nb);for(let b=0;b<nb;b++){let a=0,c=0;for(let k=-4;k<4;k++){const u=hb[b+k],v=hb[b+k+1];if(u===u&&v===v&&u!=null&&v!=null){a+=(u-v)*2;c++}}sl[b]=c?Math.max(0,a/c):0}
 const at=(T,s_)=>{const f=Math.max(0,Math.min(nb-1.001,s_*2-.5)),k=f|0;return T[k]*(1-f+k)+T[k+1]*(f-k)};
 // ---- 물 계단: 완만한 소와 짧은 여울목. 턱은 물길을 비스듬히, 고르지 않게 가로지른다
 const ph=new Float32Array(nb);for(let b=1;b<nb;b++)ph[b]=ph[b-1]+.5/(4.6-2.3*ss(.06,.28,sl[b]));
 yield;t_=performance.now();const w0=Float32Array.from(w),crest=[];for(const i of A){const g_=at(sl,S[i]),Ls=4.6-2.3*ss(.06,.28,g_),x=X(i),y=Y(i),q=at(ph,S[i])+(vn(x*.62,y*.62)-.5)*1.15+(vn(x*1.7+9,y*1.7)-.5)*.42+L[i]*.05*Math.sin(S[i]*.37),k=Math.floor(q),f=q-k,saw=f<.66?-1+2*ss(-.25,.66,f)*.98:1-2*ss(.66,1,f),a=.30+.70*h2(k,J.seed),b=1.25*ss(.12,.75,vn(x*.75+31,y*.75+k*3.1));
  if(++ops%150===0&&late()){yield;t_=performance.now()}w[i]+=(Math.min(.15,g_*Ls*.36)*saw+Math.min(.10,g_*Ls*.26)*(Math.exp(-(((f-.17)/.085)**2))+.5*Math.exp(-(((f-.42)/.08)**2))-.35*Math.exp(-(((f-.03)/.06)**2))))*a*b*ss(-.02,.24,w0[i]-G[i]);if(f>.56&&f<.74)crest.push(i)}yield;
 // ---- 턱과 물길에 돌을 놓는다. 걷는 자리와 있던 돌 둘레는 피한다
 const RK=[],rp=[],rn=[],rc=[],ri=[],rx=[],q_=[];{let k=0;for(let t=0;t<5200;t++){if(t%32===31&&late()){yield;t_=performance.now()}const i=t%5<3&&crest.length?crest[rnd()*crest.length|0]:A[rnd()*A.length|0],d=w0[i]-G[i],g_=at(sl,S[i]);if(d<.06||S[i]>Smax-(zone==='ruins'?30:3)||rnd()>.30+2.4*g_)continue;const r=Math.min(.82,(.13+.62*rnd()**2.3)*(.8+1.1*Math.min(1,g_*4)*rnd())),x=X(i)+(rnd()-.5)*s,y=Y(i)+(rnd()-.5)*s;
   if(RK.some(q=>Math.hypot(q[0]-x,q[1]-y)<(q[3]+r)*(rnd()<.25?.9:1.7))||R[i]>w[i]-.15)continue;let bad=no[i]||d>1.35*r+.25?1:0;for(const e of D){const j=i+e*Math.max(1,Math.round(r/s));if(w0[j]>-90&&(no[j]||w0[j]-G[j]>1.35*r+.45))bad=1}   // 바닥에 닿지 못할 돌(폭포 턱 너머, 깊은 소)은 놓지 않는다
   for(let a=0;a<8;a++){const u=x+Math.cos(a*.785)*(r+.55),v=y+Math.sin(a*.785)*(r+.55);if(walk(u,v)!=null)bad=1}if(bad)continue;RK.push([x,y,w[i],r,G[i]]);if(RK.length>=(zone==='ice'?170:130))break}yield;
  for(const[x,y,z,r,g_]of RK){if(late()){yield;t_=performance.now()}const [V,I]=pebble(rnd,r>.26?3:2),b=rp.length/3;if(late()){yield;t_=performance.now()}q_.push(V.length);const a=rnd()*6.283,ca=Math.cos(a),sa=Math.sin(a),fx=.92+rnd()*.32,fy=.68+rnd()*.34,tl=(rnd()-.5)*.2,top=z+r*(-.15+.75*rnd()),cy=Math.min(top-r*fy*.9,Math.max(g_+r*fy*.55,top-r*fy*.9)),tn=.10+rnd()*.42;
   for(const v of V){const px=v[0]*fx,py=v[1]*fy+v[0]*tl*.5,pz=v[2];rp.push(x+(px*ca+pz*sa)*r,cy+py*r,-y+(pz*ca-px*sa)*r);rn.push(0,0,0)}
   for(let t=0;t<I.length;t+=3){if(t%192===189&&late()){yield;t_=performance.now()}const A_=b+I[t],B_=b+I[t+1],C_=b+I[t+2];rx.push(A_,B_,C_);const P_=j=>[rp[j*3],rp[j*3+1],rp[j*3+2]],p=P_(A_),q=P_(B_),o=P_(C_),u=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],v=[o[0]-p[0],o[1]-p[1],o[2]-p[2]],m=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const j of[A_,B_,C_])for(let c=0;c<3;c++)rn[j*3+c]+=m[c]}
   for(let j=b;j<rp.length/3;j++){if(j%64===0&&late()){yield;t_=performance.now()}const l=Math.hypot(rn[j*3],rn[j*3+1],rn[j*3+2])||1;for(let c=0;c<3;c++)rn[j*3+c]/=l;const up=rp[j*3+1]-z;const wt=1-ss(.02,.17,up+(vn(rp[j*3]*6,rp[j*3+2]*6)-.5)*.12);rc.push(.22*wt,ss(.12,.3,up)*ss(.3,.9,rn[j*3+1])*.45,tn*(1-.75*wt),(.55+.45*ss(-.3,.6,rn[j*3+1]))*(1-.40*wt));ri.push(up)}}
  yield* put(rp,rx,1)}
 // ---- 물이 있는 칸과 깊이
 yield;t_=performance.now();const h=new Float32Array(n);for(const i of A){const d=w[i]-Math.max(G[i],R[i]>w[i]-.03&&U[i]>R[i]?R[i]:-99);h[i]=d>.015?Math.min(d,1.5)+.05:0}
 // 처음과 끝이 이어진 큰 물길만 남긴다. 떨어진 조각은 흐르지 않는 물로 둔다
 const id=new Int32Array(n),comp=[];for(const i of A)if(h[i]&&!id[i]){const q=[i],k=comp.length+1;id[i]=k;let a=1e9,b=-1e9,m=0;while(q.length){const c=q.pop();m++;a=Math.min(a,S[c]);b=Math.max(b,S[c]);for(const d of D)if(h[c+d]&&!id[c+d]){id[c+d]=k;q.push(c+d)}}comp.push([a,b,m])}yield;
 yield;const O=new Uint8Array(n),Wt=A.filter(i=>h[i]&&comp[id[i]-1][2]>60&&comp[id[i]-1][1]-comp[id[i]-1][0]>4),wet=new Uint8Array(n);for(const i of Wt){wet[i]=1;const[a,b]=comp[id[i]-1];if(S[i]<a+.7||S[i]>b-.7)O[i]=1}
 yield;const hm=(a,b)=>wet[a]&&wet[b]?2*h[a]*h[b]/(h[a]+h[b]):0,WD=D.map(d=>{const t=new Float32Array(n);for(const i of Wt)t[i]=hm(i,i+d);return t});yield;const sw=new Float32Array(n);for(const i of Wt)sw[i]=WD[0][i]+WD[1][i]+WD[2][i]+WD[3][i];
 // 처음 값은 단면마다의 너비와 깊이로 셈한 흐름이다. 그 다음 돌을 돌아가는 모양을 푼다
 yield;const kb=new Float32Array(nb),f1=new Float32Array(nb);for(const i of Wt)kb[S[i]*2|0]+=h[i]*s*s/.5;for(let b=1;b<nb;b++)f1[b]=f1[b-1]+.5/Math.max(kb[b],.12);
 const f=new Float32Array(n);for(const i of Wt)f[i]=-at(f1,S[i]);for(let k=0;k<210;k++){if(late()){yield;t_=performance.now()}sweepF(Wt,k&1,O,sw,WD[0],WD[1],WD[2],WD[3],f,nx)}
 // 옆자리 좌표: 물살 한 가닥을 따라 값이 같다. 돌을 만나면 가닥이 휘어 돌아간다
 const g=new Float32Array(n),ux=new Float32Array(n),uz=new Float32Array(n);for(const i of Wt)g[i]=L[i];
 yield;for(const i of Wt){ux[i]=-(f[i+1]*(wet[i+1])+f[i]*(1-wet[i+1])-f[i-1]*wet[i-1]-f[i]*(1-wet[i-1]))/(2*s)*h[i];uz[i]=-(f[i+nx]*wet[i+nx]+f[i]*(1-wet[i+nx])-f[i-nx]*wet[i-nx]-f[i]*(1-wet[i-nx]))/(2*s)*h[i]}
 // f 는 흐르는 양이 1 이 되게 셈했다. 옆자리 좌표의 너비를 4 m 로 맞춘다
 const QW=4;for(let k=0;k<140;k++){if(late()){yield;t_=performance.now()}sweepG(Wt,k&1,wet,ux,uz,g,nx,s*QW)}
 // ---- 빠르기: 구간의 기울기가 정하는 빠르기에, 이 자리의 물살이 구간 평균보다 센 정도를 곱한다
 yield;const vb=new Float32Array(nb),vm=new Float32Array(nb),vl=new Float32Array(nb);for(const i of Wt){const b=S[i]*2|0;vb[b]+=Math.hypot(ux[i],uz[i])/h[i];vm[b]++}for(let b=0;b<nb;b++){vb[b]=vm[b]?vb[b]/vm[b]:1;vl[b]=.42+2.5*Math.sqrt(Math.max(0,sl[b]))}
 const vv=(t=>{for(let b=0;b<nb;b++){let a=0,c=0;for(let k=-3;k<4;k++)if(vm[b+k]){a+=vb[b+k];c++}t[b]=c?a/c:1}return t})(new Float32Array(nb)),ds=new Float32Array(n),dv=new Float32Array(n).fill(1);
 yield;t_=performance.now();for(const i of Wt){const lc=Math.sin(S[i]*.33+2)*.7+Math.sin(S[i]*.83)*.35,q_=zone==='gorge'?1:1-ss(.05,.16,at(sl,S[i])),th=Math.exp(-(((L[i]-lc)/.75)**2)),k=at(vl,S[i])/Math.max(at(vv,S[i]),.02)/h[i]*(1+q_*(1.05*th-.55));dv[i]=1+q_*(.75*th-.70+(vn(X(i)*.8+3,Y(i)*.8)-.5)*.5);let a=ux[i]*k,b=uz[i]*k;const l=Math.hypot(a,b),m=Math.min(1,BV/Math.max(l,.01));ux[i]=a*m;uz[i]=b*m;const o=l>.05?1/l:0;
  ds[i]=-((w[i+1]>-90?w[i+1]:w[i])-(w[i-1]>-90?w[i-1]:w[i]))/(2*s)*a*o-((w[i+nx]>-90?w[i+nx]:w[i])-(w[i-nx]>-90?w[i-nx]:w[i]))/(2*s)*b*o}
 // 무늬를 미는 물살: 한 칸 옆과 크게 다르면 무늬가 털처럼 늘어나므로 반 m 남짓으로 고르게 편다
 yield;const sx=Float32Array.from(ux),sz=Float32Array.from(uz);{const a_=new Float32Array(n),b_=new Float32Array(n);for(let k=0;k<14;k++){yield;for(const i of Wt){let a=sx[i],b=sz[i],c=1;for(const d of D)if(wet[i+d]){a+=sx[i+d];b+=sz[i+d];c++}a_[i]=a/c;b_[i]=b/c}for(const i of Wt){sx[i]=a_[i];sz[i]=b_[i]}}}
 // 돌 앞(fr_)과 뒤(bk_)
 yield;t_=performance.now();const fr_=new Float32Array(n),bk_=new Float32Array(n);{let c=0;for(const i of Wt){if(++c%200===0&&late()){yield;t_=performance.now()}const v=Math.hypot(sx[i],sz[i]);if(v<.15)continue;const a=sx[i]/v,b=sz[i]/v;for(let r=1;r<6;r++){const j=i+Math.round(a*r)+Math.round(b*r)*nx,q=i-Math.round(a*r)-Math.round(b*r)*nx;if(!fr_[i]&&w[j]>-90&&!wet[j]&&G[j]<w[j])fr_[i]=1-(r-1)/5;if(!bk_[i]&&w[q]>-90&&!wet[q]&&G[q]<w[q])bk_[i]=1-(r-1)/5}}}
 // 흘러온 시간: 같은 때에 떠난 물이 있는 줄. 물살과 늘 직각이라 무늬가 비틀리지 않는다
 yield;const fb=new Float32Array(nb).fill(NaN),fc=new Float32Array(nb);for(const i of Wt){const b=S[i]*2|0;fb[b]=(fb[b]||0)+f[i];fc[b]++}const PH=[],TM=[];{let t=0,last=1e9;for(let b=0;b<nb;b++){t+=.5/vl[b];if(!fc[b])continue;const v=fb[b]/fc[b];if(v<last-1e-4){PH.push(v);TM.push(t);last=v}}}
 const Tm=v=>{let a=0,b=PH.length-1;if(b<1)return 0;if(v>=PH[0])return TM[0]+(PH[0]-v)*(TM[1]-TM[0])/Math.max(PH[0]-PH[1],1e-4);if(v<=PH[b])return TM[b]+Math.min(4,(PH[b]-v)*(TM[b]-TM[b-1])/Math.max(PH[b-1]-PH[b],1e-4));while(b-a>1){const m=a+b>>1;if(PH[m]>v)a=m;else b=m}return TM[a]+(TM[b]-TM[a])*(PH[a]-v)/(PH[a]-PH[b])};
 const tm=new Float32Array(n);for(const i of Wt)tm[i]=Tm(f[i]);yield;
 // ---- 거품: 물이 내리꽂히는 데와 빠른 물이 돌에 부딪힌 뒤에서 생겨, 물살을 타고 끌리며 잦아든다
 const src=new Float32Array(n),F=new Float32Array(n);let c2=0;for(const i of Wt){if(++c2%250===0&&late()){yield;t_=performance.now()}const v=Math.hypot(ux[i],uz[i]);let dU=0;const V_=Math.hypot(sx[i],sz[i])||1,a=sx[i]/V_,b=sz[i]/V_;for(const r of[1.5,2.5,3.5,4.5]){const j=i-Math.round(a*r)-Math.round(b*r)*nx;if(wet[j])dU=Math.max(dU,ds[j])}const U_=at(vl,S[i]);let k=ss(.24,.60,dU)*ss(.5,1.3,v)*(1-.75*ss(-.05,.25,ds[i]-dU*.8));k=Math.max(k,bk_[i]>.15?ss(.30,1.3,U_)*(.45+.55*bk_[i])*.95:0,.42*ss(.7,1.5,U_)*ss(.2,.5,fr_[i])*ss(1.02,1.35,v/V_));
  src[i]=k*(.55+.75*vn(X(i)*1.9+5,Y(i)*1.9))}
 for(let k=0;k<16;k++){yield;sweepA(Wt,k&1,wet,ux,uz,src,F,nx,s)}
 {const t=new Float32Array(n);for(let k=0;k<3;k++){yield;for(const i of Wt){let a=F[i]*2,c=2;for(const d of D)if(wet[i+d]){a+=F[i+d];c++}t[i]=a/c}for(const i of Wt)F[i]=t[i]}for(const i of Wt)F[i]*=1-.9*ss(.1,.7,fr_[i])*(1-bk_[i])}   // 거품이 시작되는 금이 칼로 자른 듯 서지 않게 한다
 // ---- 물겉의 높낮이: 돌 앞에서는 물이 불룩하게 밀려 오르고, 빠른 옆구리에서는 꺼진다
 const lift=new Float32Array(n);for(const i of Wt){const U_=at(vl,S[i]),v=Math.hypot(ux[i],uz[i]);lift[i]=(Math.max(-.07,Math.min(.07,(U_*U_-v*v)/19.6*.5))+Math.min(.17,U_*U_*.062)*(ss(0,.9,fr_[i])-.75*bk_[i]))*ss(.04,.2,h[i])}{const t=new Float32Array(n);for(let k=0;k<3;k++){yield;for(const i of Wt){let a=lift[i],c=1;for(const d of D)if(wet[i+d]){a+=lift[i+d];c++}t[i]=a/c}for(const i of Wt)lift[i]=t[i]}}yield;t_=performance.now();let c1=0;for(const i of Wt){if(++c1%250===0&&late()){yield;t_=performance.now()}const v=at(vl,S[i]),k=Math.min(1,Math.max(0,v-.55)*1.1)*ss(.08,.3,h[i])*(zone==='gorge'?.35+1.5*ss(.6,1.7,Math.hypot(sx[i],sz[i])):1);w[i]+=lift[i]+k*((vn(X(i)*2.6+70,Y(i)*2.6)-.5)*.075+(vn(X(i)*1.2,Y(i)*1.2+40)-.5)*.07)}
 const jet=[];{const c_=[];for(const i of Wt){const v=Math.hypot(sx[i],sz[i]);if(src[i]>.55&&v>1.15&&h[i]>.08)c_.push([src[i]*v,i])}yield;c_.sort((a,b)=>b[0]-a[0]);for(const[,i]of c_){if(jet.length>=18)break;const x=X(i),z=-Y(i);if(jet.every(q=>Math.hypot(q[0]-x,q[2]-z)>2.2))jet.push([x,w[i]+.02,z,sx[i],sz[i]])}}yield;t_=performance.now();
 // ---- 마른 칸(땅 밑, 돌 속)으로 값을 이어 편다. 물가의 삼각형이 두 쪽에 걸쳐 있다
 const got=Uint8Array.from(wet);for(let k=0;k<4;k++){yield;const add=[];for(const i of A)if(!got[i]){let c=0,a=0,b=0,d=0,e=0,o=0;for(const q of D)if(got[i+q]){c++;a+=sx[i+q];b+=sz[i+q];d+=F[i+q];e+=tm[i+q];o+=g[i+q]}if(c)add.push([i,a/c*.6,b/c*.6,d/c*.8,e/c,o/c])}for(const[i,a,b,d,e,o]of add){got[i]=1;sx[i]=a;sz[i]=b;F[i]=d;tm[i]=e;g[i]=o}}yield;
 for(const i of A)if(!got[i]){tm[i]=S[i];g[i]=L[i]}
 // ---- 형상. rim = 물 판의 옆 끝에서 한두 칸. 끝이 톱니로 보이지 않게 얕은 물로 풀어 준다
 const rim=new Uint8Array(n);for(const i of A)if(Math.abs(L[i])>1.2)for(const d of[1,-1,nx,-nx,nx+1,nx-1,1-nx,-1-nx])if(w[i+d]<-90)rim[i]=1;yield;for(let q=1;q<4;q++){for(const i of A)if(!rim[i]&&Math.abs(L[i])>1.2)for(const d of D)if(rim[i+d]===q)rim[i]=q+1;yield}const rm=new Float32Array(n).fill(9);{for(const i of A)if(rim[i])rm[i]=rim[i]-1;const t=new Float32Array(n);for(let k=0;k<2;k++){for(const i of A)if(rim[i]>1){let a=rm[i],c=1;for(const d of[...D,nx+1,nx-1,1-nx,-1-nx])if(w[i+d]>-90){a+=Math.min(rm[i+d],4);c++}t[i]=a/c}for(const i of A)if(rim[i]>1)rm[i]=t[i];yield}}t_=performance.now();
 const num=new Int32Array(n).fill(-1),pos=[],col=[],st=[],idx=[],vi=i=>{if(num[i]<0){num[i]=pos.length/3;pos.push(X(i),w[i],-Y(i));const d=Math.min(w[i]-Math.max(G[i],-99),!rim[i]?9:zone==='gorge'?rm[i]*.016+(rim[i]>1?(vn(X(i)*3,Y(i)*3)-.5)*.016:0):[9,0,.035,9,9][rim[i]]);col.push(cl(d>.05?Math.max(.05,d*dv[i])/2:d/2),cl(F[i]),cl(.5+sx[i]/BV*.5),cl(.5-sz[i]/BV*.5));const u=(a,b)=>((w[i+a]>-90?w[i+a]:w[i])-(w[i+b]>-90?w[i+b]:w[i]))/(2*s);st.push(tm[i],g[i],-u(1,-1),u(nx,-nx))}return num[i]};
 for(let j=1;j<ny-2;j++){if(j%2===0&&late()){yield;t_=performance.now()}for(let i=1;i<nx-2;i++){const q=j*nx+i,a=q+1,b=q+nx,c=b+1;if(w[q]<-90||w[a]<-90||w[b]<-90||w[c]<-90)continue;if(Math.max(w[q]-G[q],w[a]-G[a],w[b]-G[b],w[c]-G[c])<-.02)continue;const A_=vi(q),B_=vi(a),C_=vi(b),D_=vi(c);if(Math.abs(w[q]-w[c])<Math.abs(w[a]-w[b]))idx.push(A_,B_,D_,A_,D_,C_);else idx.push(A_,B_,C_,B_,D_,C_)}}yield;
 if(zone==='ruins'&&rest.length){strip(P,rest,pos,col,st,idx);rest.length=0}
 yield;const wg=new THREE.BufferGeometry(),at_=(o,k,a,m)=>o.setAttribute(k,new THREE.Float32BufferAttribute(a,m));at_(wg,'position',pos,3);at_(wg,'col',col,4);at_(wg,'st',st,4);wg.setIndex(idx);wg.computeBoundingSphere();
 let rg=null;if(rest.length){rg=new THREE.BufferGeometry();for(const k in geo.attributes)rg.setAttribute(k,geo.attributes[k]);rg.setIndex(rest);rg.computeBoundingSphere()}
 // 돌의 하늘빛은 가까운 땅에 구운 값을 쓴다
 let sg=null;if(rp.length){sg=new THREE.BufferGeometry();const ir=[],Lp=[];for(const g_ of land){if(!near(g_)||!g_.attributes.irr)continue;const p=g_.attributes.position.array,e=g_.attributes.irr.array,k_=e instanceof Float32Array?1:e instanceof Uint16Array?1/65535:1/255;for(let i=0;i<p.length;i+=3){if(i%6000===0&&late()){yield;t_=performance.now()}const a=Math.round((p[i]-x0)/s)+1,b=Math.round((-p[i+2]-y0)/s)+1;if(a>0&&b>0&&a<nx&&b<ny&&w[b*nx+a]>-90){const m=e.length/p.length*3,j=i/3*m;Lp.push(p[i],p[i+2],e[j]*k_,e[j+1]*k_,e[j+2]*k_)}}}
  let v0=0,ki=0;for(const r of RK){yield;const b=nearest(Lp,r[0],-r[1]);const N_=q_[ki++];for(let j=v0;j<v0+N_;j++){const k=(.80+.22*rn[j*3+1])*(ri[j]<.05?.86:1);ir.push(b[0]*k,b[1]*k,b[2]*k)}v0+=N_}
  yield;at_(sg,'position',rp,3);at_(sg,'normal',rn,3);at_(sg,'col',rc,4);at_(sg,'irr',ir,3);at_(sg,'uv',new Array(rp.length/3*2).fill(0),2);sg.setIndex(rx);sg.computeBoundingSphere()}
 return{water:wg,rest:rg,rocks:sg,jet,debug:{no,nx,ny,s,x0,y0,w,G,R,h,wet,ux,uz,F,tm,g,f,ds,sl,vl,RK}}}
// 새 돌의 해 그림자를 구운 깊이 그림에 찍는다(그림을 올리기 전에 부른다)
export function* stamp(g,h,D,sd){let t_=performance.now();const late=()=>performance.now()-t_>1.5;const P=g.attributes.position.array,I=g.index.array,q=new Float32Array(P.length),ra=h.h/h.w,dt=(a,b,i)=>a[i]*b[0]+a[i+1]*b[1]+a[i+2]*b[2],c=h.c;
 for(let i=0;i<P.length;i+=3){if(i%1500===0&&late()){yield;t_=performance.now()}const r=[P[i]-c[0],P[i+1]-c[1],P[i+2]-c[2]];q[i]=(dt(r,h.u,0)/h.sz+.5)*h.w-.5;q[i+1]=(dt(r,h.v,0)/ra/h.sz+.5)*h.h-.5;q[i+2]=(dt(P,sd,i)-h.d0)/h.ds*65535}
 for(let t=0;t<I.length;t+=3){if(t%96===0&&late()){yield;t_=performance.now()}const a=I[t]*3,b=I[t+1]*3,d=I[t+2]*3,x0=q[a],y0=q[a+1],x1=q[b]-x0,y1=q[b+1]-y0,x2=q[d]-x0,y2=q[d+1]-y0,A=x1*y2-x2*y1;if(Math.abs(A)<1e-6)continue;
  for(let y=Math.max(0,Math.ceil(y0+Math.min(0,y1,y2)));y<=Math.min(h.h-1,y0+Math.max(0,y1,y2));y++)for(let x=Math.max(0,Math.ceil(x0+Math.min(0,x1,x2)));x<=Math.min(h.w-1,x0+Math.max(0,x1,x2));x++){const X=x-x0,Y=y-y0,u=(X*y2-x2*Y)/A,v=(x1*Y-X*y1)/A;if(u<-.001||v<-.001||u+v>1.001)continue;const z=q[a+2]+u*(q[b+2]-q[a+2])+v*(q[d+2]-q[a+2]),k=y*h.w+x;if(z>D[k])D[k]=z}}}

// ==== 셰이더. q = (물살을 따라 흘러온 시간 - 지금, 옆자리). 무늬가 물과 함께 가므로 빠른 데서 저절로 길게 늘어나고, 돌 앞에서 갈라진다
export const brookV=`attribute vec4 col;attribute vec4 st;varying vec3 P;varying vec4 K,J;void main(){P=position;K=col;J=st;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
// deep = 깊은 데의 물빛, hill = 낮은 눈길에 비치는 둘레 비탈의 빛, mud = 빛을 먹는 정도, end = 물길이 끝나는 데서 옅어지는 식
export const brookF=({deep,hill,mud='1.',end='',bed='',cave=0,E='vec3(.30,.38,.45)'})=>`varying vec3 P;varying vec4 K,J;uniform sampler2D wn,fo;
void main(){vec2 f=(K.zw*2.-1.)*${BV.toFixed(2)};float sp=length(f),d=K.x*2.,dist=distance(cameraPosition,P);vec2 Tn=f/max(sp,.03),Bn=vec2(-Tn.y,Tn.x);vec3 V=(cameraPosition-P)/dist;
 vec2 dx=dFdx(P.xz),dy=dFdy(P.xz);float fp=sqrt(max(dot(dx,dx),dot(dy,dy)));   // 한 화소가 덮는 길이(m)
 vec2 q=vec2(J.x-time,J.y);
 // 땅에 붙은 큰 얼룩: 물길마다 매끈한 데와 거친 데를 가른다. 흐르는 무늬가 되풀이되는 것도 이것이 가린다
 vec4 M=texture2D(wn,P.xz*.083);float m1=M.b*.6+M.x*.4;
 // 물결 세 겹: 물살을 따라 길게 누운 너울, 잔물결, 제자리에 서 있는 물결
 vec3 A=texture2D(wn,q*vec2(.21,.47)+m1*.35).xyz,B=texture2D(wn,q*vec2(.74,1.22)+A.xy*.12,.8).xyz,C=texture2D(wn,P.xz*.62+vec2(sin(time*.9+J.y*2.),cos(time*.7+J.x))*.018+A.xy*.06,1.).xyz;
 float tb=clamp(.17+.42*sp*mix(.55,1.35,m1)+.55*K.y,0.,1.45);
 float cm_=mix(.40,1.,smoothstep(.35,1.3,sp+K.y*1.5));   // 고요한 데는 잔물결을 죽여 넓게 일렁이는 거울이 된다
 vec2 g=((A.xy-.5)*vec2(1.5,2.2)+(B.xy-.5)*vec2(1.5,1.7)*smoothstep(.10,.02,fp)*cm_)*tb,n=Tn*g.x+Bn*g.y+(C.xy-.5)*1.15*tb*cm_*smoothstep(.12,.03,fp);
 n+=ripple(P.xz)*.42+riffle(P);n/=1.+dist*.022;
 vec3 N=normalize(vec3(n.x,1.,n.y));N=normalize(N+vec3(J.z,0.,J.w)*.9);
 float F=.02+.98*pw5(max(1.-max(dot(N,V),0.),0.)),vis=sunv(P,vec3(0.,1.,0.));vec3 S=scol*vis,E=${E},R=reflect(-V,N);
 // 비탈에 둘러싸인 물이라 낮은 눈길에는 하늘이 아니라 둘레의 땅이 비친다. 물결이 기운 데서만 하늘이 조각조각 반짝인다
 float up_=smoothstep(mix(-.02,.03,cm_),mix(.20,.42,cm_),R.y+(C.z-.5)*.10*cm_);vec3 rf=mix(${hill},min(skyc(vec3(R.x,abs(R.y)+.02,R.z))*.55,vec3(1.)),up_);
 ${cave?`float ek=smoothstep(62.,57.,P.x);vec3 ev=vec3(0.);if(ek>0.){ev=envI(P,vec3(0.,1.,0.));rf=mix(rf,envI(P,vec3(R.x,abs(R.y),R.z)),ek);E=mix(E,ev*.62,ek);}`:''}
 // 거품. fm = 이 자리를 덮는 넓이. 물살의 결을 따라 줄이 서고, 끝은 끊어져 점점이 풀린다
 float c0=K.y,fm=clamp(c0*(.42+.95*m1)+.20*smoothstep(.16,.02,d)*smoothstep(.2,1.2,sp)*m1+.05*smoothstep(1.,2.,sp),0.,1.);
 // 거품은 땅에서 물살대로 밀어 보낸다. 두 벌을 어긋난 때에 되돌려 섞고, 되돌릴 때마다 무늬의 자리를 바꿔 되풀이되지 않는다
 float p_=time/.72+.35*sin(P.x*.5+sin(P.z*.6)),pa=fract(p_),pb=fract(p_+.5),pw=abs(pa*2.-1.),wn_=1./sqrt(pw*pw+(1.-pw)*(1.-pw)),lf=max(log2(fp*512.),0.);
 vec2 Q0=P.xz-f*.72*(pa-.5)+floor(p_)*vec2(.373,.617),Q1=P.xz-f*.72*(pb-.5)+floor(p_+.5)*vec2(.373,.617)+vec2(.37,.71),jt=(C.xy-.5)*.10;
 vec4 F0=mix(textureLod(fo,(Q0+jt)*.36,max(lf-1.5,0.)),textureLod(fo,(Q1+jt)*.36,max(lf-1.5,0.)),pw),F1=mix(textureLod(fo,(Q0+jt)*.97,lf),textureLod(fo,(Q1+jt)*.97,lf),pw);
 float fine=smoothstep(.055,.012,fp),rk=clamp(.5+((F0.r-.5)*.62+(F1.r-.5)*.50)*wn_*1.22,0.,1.),lo_=1.-fm*1.02,sf=mix(.05,.20,smoothstep(.3,.95,fm))+fp*1.6,fr=smoothstep(lo_-sf,lo_+sf,rk)*smoothstep(.03,.12,fm)*(.80+.20*F1.g);
 fr=mix(fr,fm*fm*.75,smoothstep(.10,.32,fp)*.85);
 // 물속: 얕은 데는 바닥이 비치고 깊은 데는 제 빛을 띤다. 잔공기가 섞인 데는 뿌옇게 밝다
 float ar=clamp(c0*.9+fr*.25,0.,1.),dl=d*(.6+.55/max(V.y,.28));vec3 lit=E*.85+S*.36,tr=exp(-dl*(vec3(1.35,.62,.66)*${mud}+ar*2.2)),dp=mix(${deep},vec3(.17,.30,.30),ar*.55)*lit*(.62+.70*A.z)*clamp(1.+1.3*dot(n,sd.xz)+.5*dot(n,V.xz),.45,1.7);
 ${cave?'dp=mix(dp,ev*vec3(.10,.30,.36),ek);':''}// 바닥: 받은 땅은 이끼와 풀이라 그대로 비치면 잠긴 잔디밭이 된다. 늘 물에 쓸리는 데는 자갈이 깔리고, 물결에 굴절되어 일렁인다
 vec4 bp=texture2D(fo,P.xz*.19+n*min(d,.5)*.22,.8);float bk=.84*smoothstep(.05,.34,d+(bp.b-.5)*.16);${bed}vec3 bd=mix(vec3(.052,.055,.048),vec3(.21,.195,.165),bp.g*.65+bp.b*.45)*(.66+.42*smoothstep(.0,.6,bp.g))*lit*1.45;${cave?'bd=mix(bd,ev*vec3(.16,.22,.25)*(.35+.9*bp.g),ek);':''}
 vec3 c=dp*(1.-tr)+rf*F+bd*tr*(1.-F)*bk;float al=1.-(1.-F)*dot(tr,vec3(.3,.45,.25))*(1.-bk);
 {float cs=pw4(max(0.,1.-abs(B.z-C.z)*3.2));c+=S*.055*tr*cs*smoothstep(.0,.12,d)*fine;
  float qk=(1.-smoothstep(.02,.25,fm))*mix(.05,1.3,smoothstep(.55,1.7,sp)),gw_=0.;${cave?'qk=max(qk,ek*(1.-smoothstep(.02,.25,fm))*smoothstep(.08,.7,sp)*1.3);':''}if(qk>.01){gw_=smoothstep(-.12,.62,dot(Tn*(A.x-.5)*1.6+Bn*(A.y-.5)*2.2,normalize(V.xz+1e-4)))*smoothstep(.05,.012,fp)*.6;float le=max(log2(fp*400.),0.)+.7;gw_+=smoothstep(.46,.78,mix(textureLod(fo,Q0*.62,le).b,textureLod(fo,Q1*.62,le).b,pw)*.7+A.z*.3)*.34;}c+=(E*.30+S*.03)*qk*gw_*smoothstep(.02,.15,d);al=max(al,qk*gw_*.30);}
 vec3 hv=normalize(V+sd);float nh=max(dot(N,hv),0.);c+=S*(pow(nh,340.)*3.*smoothstep(.06,.01,fp)+pow(nh,60.)*.14)*(1.-fr*.85);
 if(fr>.004){float ld=max(log2(fp*540.),0.)+1.,hp=0.;if(ld<4.5){vec2 o_=sd.xz*.016,q0=(Q0+jt)*.62,q1=(Q1+jt)*.62;vec4 a_=mix(textureLod(fo,q0+o_,ld)-textureLod(fo,q0-o_,ld),textureLod(fo,q1+o_,ld)-textureLod(fo,q1-o_,ld),pw);hp=-(a_.b*.9+a_.r*.22+a_.g*.12)*wn_;}   // hp = 해를 보는 비탈(+)과 등진 비탈(-). 거품 덩이가 볼록해 보인다
  vec3 fc=(S*(.20+.16*clamp(dot(normalize(vec3(n.x*2.2,1.,n.y*2.2)),sd)*1.6,0.,1.5))+E*.95)*max(.33+.20*F1.g*fine+.46*smoothstep(lo_,lo_+.75,rk)+(F0.b-.5)*.75+(A.z-.5)*.35+hp*2.6,.13)*mix(vec3(.80,.97,1.),vec3(1.),smoothstep(lo_,lo_+.45,rk));float k=fr*(.58+.38*smoothstep(lo_,lo_+.4,rk));c=mix(c,fc*1.12,k);al=mix(al,1.,k);}
 if(lN>0)c+=life(P)*.10;c/=max(al,.05);al*=smoothstep(-.005,.045,d+fr*.02);${end}gl_FragColor=vec4(max(air(c,P),0.),clamp(al,0.,1.));}`;
