// 석회 단구의 물막이를 못마다 한 높이로 맞춘다. 꾸러미의 테두리는 높이가 잡음을 따라 오르내려, 고인 물의 둑이 물결처럼 보였다.
// 못의 물 정점(spring)에서 물 높이를 읽고, 물가에서 한 뼘 남짓까지를 그 못의 둑마루로 고른다. 삼각형은 늘지 않는다. 구역이 풀린 직후 한 번 부른다(real.js).
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)},C=.5,R=1.15,LIP=.050;
export function* rims(p){let t_=performance.now();const rest=function*(){if(performance.now()-t_>1.5){yield;t_=performance.now()}};
 const G=new Map(),key=(i,j)=>i*8192+j,sp=p.meshes.filter(m=>m.mat==='spring'),lm=p.meshes.filter(m=>m.mat==='rlime');if(!sp.length)return;
 for(const m of sp){const P=m.geo.attributes.position.array,used=new Uint8Array(P.length/3);for(const i of m.geo.index.array)used[i]=1;yield* rest();for(let i=0;i<used.length;i++)if(used[i]){if(i%2048===0)yield* rest();const k=key(Math.floor(P[i*3]/C),Math.floor(-P[i*3+2]/C));let a=G.get(k);if(!a)G.set(k,a=[]);a.push(P[i*3],-P[i*3+2],P[i*3+1])}}
 const S=[];let mv=0;
 for(const m of lm){const P=m.geo.attributes.position.array,n=P.length/3;for(let v=0;v<n;v++){if(v%64===0)yield* rest();const x=P[v*3],y=-P[v*3+2],z=P[v*3+1],i=Math.floor(x/C),j=Math.floor(y/C),L=[],D=[];
   for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){const c=G.get(key(i+a,j+b));if(c)for(let q=0;q<c.length;q+=3){const d=(c[q]-x)**2+(c[q+1]-y)**2;if(d>R*R)continue;let k=0;while(k<L.length&&Math.abs(L[k]-c[q+2])>.012)k++;if(k===L.length){L.push(c[q+2]);D.push(d)}else if(d<D[k])D[k]=d}}
   if(!L.length)continue;let top=-99,cr=-99,dc=9,d0=9;for(let k=0;k<L.length;k++){const d=Math.sqrt(D[k]);if(d<d0)d0=d;if(L[k]>top)top=L[k];if(d<.40&&L[k]>cr){cr=L[k];dc=d}}
   // 물 정점은 .25 m 마다 있으므로 .185 m 안은 물속이다. 둑마루에서 한참 낮은 정점은 벽이니 끌어올리지 않는다
   let h=z;if(cr>-99&&dc>.185)h=z>cr-.13?cr+LIP-.03*((dc-.24)/.16)**2:z;else if(d0>.185)h=Math.min(z,top+LIP);else if(cr>-99)h=Math.min(z,cr+LIP*.4);
   if(Math.abs(h-z)>.002){P[v*3+1]=h;mv++}}}
 // 뾰족한 것 깎기: 이웃 가운데 둘째로 높은 것보다 솟은 정점을 그 높이로 내린다. 둑마루는 양옆이 같은 높이라 그대로 남는다. 조각 가장자리(부채가 닫히지 않은 정점)는 틈이 생기므로 둔다
 for(const m of lm){const P=m.geo.attributes.position.array,I=m.geo.index.array,n=P.length/3;for(let r=0;r<3;r++){const f=new Float64Array(n),A=new Int32Array(n).fill(-1),B=new Int32Array(n).fill(-1);yield* rest();
   for(let t=0;t<I.length;t+=3){if(t%1536===0)yield* rest();for(let k=0;k<3;k++){const v=I[t+k],b=I[t+(k+1)%3],c=I[t+(k+2)%3];f[v]+=b-c;for(const w of[b,c]){if(w===A[v]||w===B[v])continue;const z=P[w*3+1];if(A[v]<0||z>P[A[v]*3+1]){B[v]=A[v];A[v]=w}else if(B[v]<0||z>P[B[v]*3+1])B[v]=w}}}
   let c=0;for(let v=0;v<n;v++)if(f[v]===0&&B[v]>=0){const z=P[B[v]*3+1]+.012;if(P[v*3+1]>z){P[v*3+1]=z;c++}}if(!c)break}}
 // 법선: 조각의 가장자리 정점은 이웃 조각의 것과 합쳐 이음선이 보이지 않게 한다
 const E=new Map();for(const m of lm){const P=m.geo.attributes.position.array,I=m.geo.index.array,F=new Float32Array(P.length),ed=new Map();for(let t=0;t<I.length;t+=3){if(t%768===0)yield* rest();const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,u=P[b]-P[a],v=P[b+1]-P[a+1],w=P[b+2]-P[a+2],q=P[c]-P[a],r=P[c+1]-P[a+1],s=P[c+2]-P[a+2],X=v*s-w*r,Y=w*q-u*s,Z=u*r-v*q;for(const k of[a,b,c]){F[k]+=X;F[k+1]+=Y;F[k+2]+=Z}for(const[i,j]of[[I[t],I[t+1]],[I[t+1],I[t+2]],[I[t+2],I[t]]]){const k=i<j?i*65536+j:j*65536+i;ed.has(k)?ed.delete(k):ed.set(k,[i,j])}}
  const B=new Set();for(const e of ed.values()){B.add(e[0]);B.add(e[1])}S.push({m,P,F,B});for(const i of B){const k=Math.round(P[i*3]*50)*65536+Math.round(-P[i*3+2]*50);let a=E.get(k);if(!a)E.set(k,a=[]);a.push(P,F,i)}yield* rest()}
 for(const{m,P,F,B}of S){const N=m.geo.attributes.normal,o=N.array,st=N.itemSize,q=o instanceof Int8Array?127:o instanceof Int16Array?32767:1;for(let i=0;i<P.length/3;i++){if(i%1024===0)yield* rest();let x=F[i*3],y=F[i*3+1],z=F[i*3+2];if(B.has(i)){const u=Math.round(P[i*3]*50),v=Math.round(-P[i*3+2]*50);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const l=E.get((u+a)*65536+v+b);if(l)for(let k=0;k<l.length;k+=3){const A=l[k],j=l[k+2];if((A!==P||j!==i)&&Math.abs(A[j*3]-P[i*3])+Math.abs(A[j*3+1]-P[i*3+1])+Math.abs(A[j*3+2]-P[i*3+2])<.03){x+=l[k+1][j*3];y+=l[k+1][j*3+1];z+=l[k+1][j*3+2]}}}}
   const l=Math.hypot(x,y,z)*(y<0?-1:1);if(l){o[i*st]=x/l*q;o[i*st+1]=y/l*q;o[i*st+2]=z/l*q}}}
 return mv}
