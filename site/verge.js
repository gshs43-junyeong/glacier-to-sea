// 길섶에 더 심은 식물(verge_data.js, 만드는 스크립트는 ../make_verge.js)을 구역 꾸러미의 식물 묶음에 끼워 넣는다. 새 묶음을 만들지 않으므로 그리기 호출은 늘지 않는다.
// real.js 와 ../pvs.mjs 가 함께 쓴다(보이는 것 표의 이름이 식물 수와 경계구로 정해지므로 두 쪽이 똑같이 심어야 한다). three 를 들여오지 않는다.
import D from './verge_data.js';
import C from './cliff_data.js';   // 깎인 비탈에 매달린 것(../make_cliff.js)
import X from './edge_data.js';   // 띠의 들쭉날쭉한 끝과 비탈의 양치류(../make_edge.js)
const KD=[['fern'],['broad'],['tuft','turf','grass'],['vine']],CELL={gorge:20},un=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<a.length;i++)a[i]=b.charCodeAt(i);return a};
const ball=P=>{const l=[1/0,1/0,1/0],g=[-1/0,-1/0,-1/0];for(let i=0;i<P.length;i++){l[i%3]=Math.min(l[i%3],P[i]);g[i%3]=Math.max(g[i%3],P[i])}const c=l.map((x,i)=>(x+g[i])/2);let r=0;for(let i=0;i<P.length;i+=3)r=Math.max(r,Math.hypot(c[0]-P[i],c[1]-P[i+1],c[2]-P[i+2]));return[...c,r]};
// M: [{name, P 자리 Float32 x3, N 법선 Int8 x4, C 돌림·크기·마름·이삭 Uint8 x4, E 하늘빛 Uint8 x4}]. 늘어난 것은 새 배열로 바꿔 넣고 n(늘어난 수)을 적는다
export function plant(zone,M,sand){const g=planting(zone,M,sand);for(;;){const r=g.next();if(r.done)return r.value}}
// 같은 일을 나눠서 한다(yield 마다 쉴 수 있다). 브라우저가 구역을 열 때 쓴다
export function* planting(zone,M,sand=true){let n=0;for(const d of[D[zone],C[zone]])if(d)n+=yield* sow(d,zone,M);if(X.cut[zone])n+=yield* trim(X.cut[zone],M);if(X.add[zone])n+=yield* sow(X.add[zone],zone,M);if(sand&&X.cut[zone])n+=yield* beach(X.cut[zone],M);return n}
// 길 양옆의 풀이 고른 띠가 되지 않게, 자리마다 정한 끝(왼쪽, 오른쪽) 밖의 풀을 뺀다. 끝 가까이는 성기게 남긴다
function* trim(L,M){let all=0;const lo=[1/0,1/0],hi=[-1/0,-1/0];for(const q of L)for(let k=0;k<2;k++){lo[k]=Math.min(lo[k],q[k]-7);hi[k]=Math.max(hi[k],q[k]+7)}
 for(const m of M){if(!/^(grass|turf|tuft|flower)\d*$/.test(m.name))continue;yield;const n=m.P.length/3,ok=[];for(let i=0;i<n;i++){if(i%256===255)yield;const x=m.P[i*3],z=m.P[i*3+2];if(x>lo[0]&&x<hi[0]&&z>lo[1]&&z<hi[1]){let d=49,k=0;for(let j=0;j<L.length;j++){const e=(L[j][0]-x)**2+(L[j][1]-z)**2;if(e<d){d=e;k=j}}
    if(d<49){const a=L[Math.max(0,k-1)],b=L[Math.min(L.length-1,k+1)],s=(b[0]-a[0])*(z-L[k][1])-(b[1]-a[1])*(x-L[k][0]),e=L[k][s<0?2:3],r=(Math.imul(i+7,2654435761)>>>0)/4294967296;d=Math.sqrt(d);if(d<4.6&&d>e*(.72+.5*r)&&r*7%1>.06)continue}}ok.push(i)}
  if(ok.length===n)continue;all+=n-ok.length;m.n=(m.n||0)+1;const cut=(A,s)=>{const B=new A.constructor(ok.length*s);ok.forEach((i,j)=>{for(let k=0;k<s;k++)B[j*s+k]=A[i*s+k]});return B};m.P=cut(m.P,3);m.N=cut(m.N,4);m.C=cut(m.C,4);m.E=cut(m.E,4);delete m.bs}
 return all}
// 해변 모랫길: 길가의 풀이 두 줄 울타리로 바다까지 이어지지 않게 한다. 높이 5.5 m 아래에서 얼룩지며 옅어지고, 3.5 m 아래 젖은 모래에는 4.6 m 칸마다 많아야 한 무더기만 남는다. 넓은 잎과 고사리는 3.5 m 아래에서 없앤다
// 남길 것은 자리만 보고 정한다(포기 번호를 쓰지 않는다). 그래서 앞에서 무엇을 더 심거나 빼도 같은 무더기가 남는다
function* beach(L,M){let all=0;const h=(a,b,k)=>{const s=Math.sin(a*127.1+b*311.7+k*74.7)*43758.5453;return s-Math.floor(s)},nz=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return(h(i,j,0)*(1-a)+h(i+1,j,0)*a)*(1-b)+(h(i,j+1,0)*(1-a)+h(i+1,j+1,0)*a)*b},C=4.6;
 // 무더기: 칸마다 하나, 다섯에 하나는 비운다
 const heap=(x,z)=>{const i=Math.floor(x/C),j=Math.floor(z/C);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const p=i+a,q=j+b;if(h(p,q,1)<.22)continue;const r=.55+.55*h(p,q,2),d=Math.hypot(x-(p+.1+.8*h(p,q,3))*C,z-(q+.1+.8*h(p,q,4))*C)/r;if(d<1&&h(x*7.3,z*9.1,5)>d*d*.6)return true}return false};
 for(const m of M){const k=/^(grass|turf|tuft|flower|fern|broad)\d*$/.exec(m.name);if(!k)continue;yield;const big=/fern|broad/.test(k[1]),n=m.P.length/3,ok=[];for(let i=0;i<n;i++){if(i%512===511)yield;const x=m.P[i*3],y=m.P[i*3+1],z=m.P[i*3+2];if(y<4.4&&x>383&&x<437&&z<-58&&z>-103&&L.some(q=>(q[0]-x)**2+(q[1]-z)**2<81)){const t=Math.min(1,Math.max(0,(y-2.3)/1.9)),p=t*t*(3-2*t);if(!(p>0&&nz(x*.55,z*.55)*.75+h(x*3.7,z*5.9,6)*.25<p*1.05)&&(big||!heap(x,z)))continue}ok.push(i)}
  if(ok.length===n)continue;all+=n-ok.length;m.n=(m.n||0)+1;const e=!ok.length;if(e)ok.push(0);const cut=(A,s)=>{const B=new A.constructor(ok.length*s);ok.forEach((i,j)=>{for(let c=0;c<s;c++)B[j*s+c]=A[i*s+c]});return B};m.P=cut(m.P,3);m.N=cut(m.N,4);m.C=cut(m.C,4);m.E=cut(m.E,4);if(e)m.C[1]=0;delete m.bs}
 return all}
function* sow(d,zone,M){const lo=d[0],b=un(d[1]),e=un(d[2]),v=new DataView(b.buffer),n=b.length/16,c=CELL[zone]||30,ck=(x,z)=>Math.floor(x/c)+','+Math.floor(-z/c),by=new Map(),fam=new Map();
 for(const m of M){if(!m.P.length)continue;const k=m.name.replace(/\d+$/,'');m.add=[];const q=k+ck(m.P[0],m.P[2]);by.has(q)?by.get(q).push(m):by.set(q,[m]);fam.has(k)?fam.get(k).push(m):fam.set(k,[m])}
 if(zone==='gorge')for(const m of M)if(m.add){m.bs??=ball(m.P);yield}
 for(let i=0;i<n;i++){if(i%64===0)yield;const o=i*16,x=lo[0]+v.getUint16(o,true)/400,y=lo[1]+v.getUint16(o+2,true)/400,z=lo[2]+v.getUint16(o+4,true)/400,r=b[o+7],K=KD[b[o+6]],at=ck(x,z);let L=null;for(let j=0;j<K.length&&!L;j++)L=by.get(K[(j+(r%5<3?0:r%5-2))%K.length]+at);
  if(!L){let m=1e9;for(const k of K)for(const g of fam.get(k)||[]){const t=Math.hypot(g.P[0]-x,g.P[2]-z);if(t<m){m=t;L=[g]}}if(m>34)continue}// 협곡은 그리기 호출이 빠듯하다. 묶음의 경계구를 키우는 포기는 심지 않아, 화면 밖 묶음이 따라 그려지지 않게 한다
  let q=L[(r>>3)%L.length];if(zone==='gorge'){const f=g=>{const b=g.bs??=ball(g.P);return Math.hypot(b[0]-x,b[1]-y,b[2]-z)<b[3]+.02};if(!f(q))q=K.flatMap(k=>fam.get(k)||[]).filter(f).sort((a,b)=>a.bs[3]-b.bs[3])[0];if(!q)continue}
  else if(d===C[zone]){let m=.6;q=null;for(const g of K.flatMap(k=>fam.get(k)||[])){const b=g.bs??=ball(g.P),t=Math.hypot(b[0]-x,b[1]-y,b[2]-z)-b[3],s=t>0?t:b[3]-1e3;if(s<m){m=s;q=g}}if(!q)continue}   // 비탈에 매달린 것은 이미 그 자리를 품은 가장 작은 묶음에(없으면 .6 m 안쪽으로만 키운다)
  q.add.push(i,x,y,z)}
 let all=0;for(const m of M){if(!m.add?.length)continue;yield;const a=m.add.length/4,n0=m.P.length/3,t=n0+a,P=new Float32Array(t*3),N=new Int8Array(t*4),C=new Uint8Array(t*4),E=new Uint8Array(t*4);P.set(m.P);N.set(m.N);C.set(m.C);E.set(m.E);
  for(let j=0;j<a;j++){const[i,x,y,z]=m.add.slice(j*4,j*4+4),o=i*16,q=n0+j;let r=(Math.imul(i+1,2654435761)>>>0)%(q+1);   // 먼 칸은 뒤쪽부터 덜 그리므로 고르게 섞어 넣는다
   for(let k=0;k<3;k++)P[q*3+k]=P[r*3+k];for(let k=0;k<4;k++){N[q*4+k]=N[r*4+k];C[q*4+k]=C[r*4+k];E[q*4+k]=E[r*4+k]}
   P[r*3]=x;P[r*3+1]=y;P[r*3+2]=z;for(let k=0;k<3;k++){N[r*4+k]=v.getInt8(o+8+k);E[r*4+k]=e[i*3+k]}for(let k=0;k<4;k++)C[r*4+k]=b[o+11+k];if(b[o+6]===2)C[r*4+3]=Math.max(C[r*4+3],Math.min(255,Math.max(0,(b[o+12]/127.5-.8)*400)))}
  m.P=P;m.N=N;m.C=C;m.E=E;m.n=(m.n||0)+a;delete m.bs;all+=a;delete m.add}
 return all}
// 이삭: 풀잎(정점 5개, 먼 칸은 3개)마다 대는 가늘고 끝 가까이가 통통한 모양으로 옮기는 양. 포기의 이삭 값(iC.w)만큼 섞는다. 잎 셋 가운데 하나쯤만 이삭이 되고, 나머지는 폭을 줄인다: 크게 키운 풀이 넓은 띠로 보이지 않게 한다
export function ears(p,uv,k){const a=p.array,s=k*3,O=new Float32Array(a.length);for(let i=0;i<p.count;i+=k){const v=j=>[a[(i+j)*3],a[(i+j)*3+1],a[(i+j)*3+2]],A=v(0),B=v(1),T=v(k-1),r=[0,1,2].map(c=>(A[c]+B[c])/2),h=[0,1,2].map(c=>(B[c]-A[c])/2),S=(j,q)=>{for(let c=0;c<3;c++)O[(i+j)*3+c]=q[c]-a[(i+j)*3+c]},u=1.30;if(uv.getX(i)<.70){for(let j=0;j<k;j++)S(j,[0,1,2].map(c=>{const o=j<2?r[c]:j===k-1?T[c]:(a[(i+2)*3+c]+a[(i+3)*3+c])/2;return o+(a[(i+j)*3+c]-o)*.40}));continue}const tip=[0,1,2].map(c=>r[c]+(T[c]-r[c])*(c===1?u:.62));
  S(0,r.map((x,c)=>x-h[c]*.45));S(1,r.map((x,c)=>x+h[c]*.45));S(k-1,tip);if(k===5){const m=[0,1,2].map(c=>r[c]+(tip[c]-r[c])*(c===1?.80:.62)),g=Math.sign([0,1,2].reduce((q,c)=>q+(a[(i+3)*3+c]-a[(i+2)*3+c])*h[c],0))||1;S(2,m.map((x,c)=>x-g*h[c]*.78));S(3,m.map((x,c)=>x+g*h[c]*.78))}}return O}
