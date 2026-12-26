// 협곡의 물: 폭포, 못과 개울, 물보라. 재질과 형상을 real.js 가 불러 쓴다.
// 무늬 그림은 받지 않고 여기서 한 번 만든다(512² 두 장). 난수는 씨앗이 있어 늘 같은 그림이 나온다.
import * as THREE from 'three';
const N=512,cl=v=>v<0?0:v>1?1:v;
const seed=s=>()=>{s=(s*16807)%2147483647;return s/2147483647};
// 이음매 없는 값 잡음: 가로 칸 a, 세로 칸 b
function noise(r,a,b,out,k=1){const g=Float32Array.from({length:a*b},r);for(let y=0;y<N;y++){const v=y/N*b,j=v|0,q=v-j,fy=q*q*(3-2*q),r0=j*a,r1=(j+1)%b*a;for(let x=0;x<N;x++){const u=x/N*a,i=u|0,p=u-i,fx=p*p*(3-2*p),i1=(i+1)%a,s=g[r0+i],t=g[r1+i];out[y*N+x]+=k*(s+(g[r0+i1]-s)*fx+(t+(g[r1+i1]-t)*fx-s-(g[r0+i1]-s)*fx)*fy)}}return out}
let FT=null,FO=null;
// 떨어지는 물의 무늬. 가로 = 폭(그림 한 장이 약 3 m), 세로 = 물이 턱을 떠난 시각(한 장이 약 2초). 작은 쪽이 먼저 떠난 물이라 덩이의 머리가 그쪽을 본다
//  r = 큰 덩이, g = 가는 결과 방울, b = 찢어지는 차례, a = 덩이 겉의 기울기(위와 왼쪽을 보는 데가 밝다)
export function fallMap(){if(FT)return FT;const r=seed(7),A=new Float32Array(N*N),B=new Float32Array(N*N),F=noise(r,150,26,noise(r,70,15,noise(r,30,9,new Float32Array(N*N),.35),.4),.35),T=noise(r,52,30,noise(r,24,13,noise(r,9,6,new Float32Array(N*N),.45),.33),.22);
 // 덩이 하나: 앞은 둥글고 뭉툭하며 올마다 조금씩 어긋난다. 뒤로는 좁아지며 술이 갈라져 끌린다
 const comet=(M,n,w0,w1,l0,l1,a0,a1,hd)=>{for(let k=0;k<n;k++){const cx=r()*N,cy=r()*N,q=r()**1.6,w=w0+(w1-w0)*q,L=l0+(l1-l0)*(q*.6+r()*.4),am=a0+(a1-a0)*r(),bend=(r()-.5)*w*1.6,wo=r()*6.3,h=hd*(.7+.6*q);
   for(let s=-h|0;s<L;s++){const t=Math.max(s,0)/L,ww=w*(1-.55*t),den=(1-t)*(1-t*.6),c=cx+bend*t*t+Math.sin(t*5+wo)*w*.2*t,y=((Math.round(cy+s)%N+N)%N)*N,er=Math.min(1,t*2.2+.10)*(1+t);
    for(let x=Math.ceil(c-ww);x<=c+ww;x++){const e=(x-c)/ww,i=y+((x%N)+N)%N,e2=e*e,f=F[i],hp=cl((s+h-h*1.7*e2-(f-.5)*h*2.2)/(h*.9)),p=1-e2;M[i]+=am*den*hp*p*(1-cl(er*(.70-f)*4.4))}}}};
 comet(A,74,13,31,26,74,.9,1.5,16);comet(A,330,5,13,16,56,.6,1.3,9);comet(B,1500,1.7,4.6,10,46,.5,1.3,5);
 // 덩이에서 떨어져 나온 방울: 점처럼 짧다
 comet(B,800,1.,2.2,3,9,.6,1.3,2.4);
 const D=new Uint8Array(N*N*4),H=new Float32Array(N*N);for(let i=0;i<N*N;i++){const a=1-Math.exp(-A[i]*1.05),b=1-Math.exp(-(B[i]*.85+A[i]*.12)*(.55+.9*F[i]));H[i]=a*.65+b*.35;D[i*4]=a*255;D[i*4+1]=b*255;D[i*4+2]=cl((T[i]-.5)*1.7+.5)*255}
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const o=y*N,g=(k,j=0)=>H[((y+j+N)%N)*N+((x+k)%N+N)%N];D[(o+x)*4+3]=cl(.5+(g(-3)+g(-1)-g(1)-g(3))*.20+(g(0,-5)+g(0,-2)-g(0,2)-g(0,5))*.26)*255}
 return FT=D}
// 거품과 안개의 무늬. r = 거품 그물의 차례(값이 고르게 퍼져 있어 '1-넓이'로 자르면 그 넓이만큼 덮인다), g = 잔거품의 밝기, b, a = 안개 결 두 가지
export function foamMap(){if(FO)return FO;const r=seed(29),E=new Float32Array(N*N),W1=noise(r,9,9,new Float32Array(N*N)),W2=noise(r,11,11,new Float32Array(N*N)),G=new Float32Array(N*N);
 // 보로노이: 가까운 두 점까지의 거리 차가 작은 곳이 거품 방울 사이의 벽이다
 const cells=(n,out,k,wp,first)=>{const X=Float32Array.from({length:n*n},r),Y=Float32Array.from({length:n*n},r),q=n/N;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,u=x*q+(W1[i]-.5)*wp,v=y*q+(W2[i]-.5)*wp,cx=Math.floor(u),cy=Math.floor(v);let a=9,b=9;
   for(let j=-1;j<2;j++)for(let l=-1;l<2;l++){const c=((cy+j)%n+n)%n*n+((cx+l)%n+n)%n,dx=cx+l+X[c]-u,dy=cy+j+Y[c]-v,d=dx*dx+dy*dy;if(d<a){b=a;a=d}else if(d<b)b=d}
   a=Math.sqrt(a);b=Math.sqrt(b);out[i]+=k*(first?1-a:Math.max(0,1-(b-a)*(1.9+W1[i]*2)))}};
 cells(13,E,.52,2.4);cells(34,E,.34,3.4);cells(70,G,1,2,true);
 const L=noise(r,5,5,new Float32Array(N*N),.5),C1=noise(r,62,62,noise(r,30,30,noise(r,15,15,noise(r,7,7,new Float32Array(N*N),.5),.27),.15),.08),C2=noise(r,44,44,noise(r,21,21,noise(r,10,10,noise(r,4,4,new Float32Array(N*N),.5),.27),.15),.08);
 const h=new Uint32Array(1024),D=new Uint8Array(N*N*4),S=i=>Math.min(1023,(E[i]*.8+L[i]*.55+G[i]*.10)*640|0);for(let i=0;i<N*N;i++)h[S(i)]++;let s=0;const R=new Uint8Array(1024);for(let i=0;i<1024;i++){s+=h[i];R[i]=s/(N*N)*255}
 for(let i=0;i<N*N;i++){D[i*4]=R[S(i)];D[i*4+1]=cl((G[i]-.25)*1.5)*255;D[i*4+2]=cl((C1[i]-.5)*1.7+.5)*255;D[i*4+3]=cl((C2[i]-.5)*1.7+.5)*255}return FO=D}
// 첫 화면을 받는 동안 미리 만들어 둔다. 걷다가 구역이 열릴 때 만들면 화면이 멈칫한다
if(typeof document!=='undefined')setTimeout(()=>{fallMap();setTimeout(foamMap,30)},60);
export function maps(){return[fallMap(),foamMap()].map((d,i)=>{const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=i?4:2;t.needsUpdate=true;return t})}

// ---------- 못의 흐름을 푼다. 물이 솟는 자리(폭포)와 빠지는 자리 사이에서 깊이를 고려한 퍼텐셜 흐름을 구하면 물이 돌을 돌아 갈라지고 좁은 데서 빨라진다
// 오래 걸리는 일이라 제너레이터로 두고, 부르는 쪽(zpk.js 의 slowly)이 yield 마다 화면을 쉬게 한다
// o = {x0,z0,s 격자, src:[x,z], out:(x,z)=>빠지는 칸, dry:(x,z)=>돌, q 물의 양}. 정점의 col 을 (깊이/2, 거품, 흐름 x, z) 로 다시 쓴다
export const VM=1.6;
export function* flow(geo,o){const p=geo.attributes.position.array,c0=geo.attributes.col.array,nv=p.length/3,I=v=>Math.round((p[v*3]-o.x0)/o.s),J=v=>Math.round((p[v*3+2]-o.z0)/o.s);let nx=0,nz=0;for(let v=0;v<nv;v++){nx=Math.max(nx,I(v));nz=Math.max(nz,J(v))}nx+=3;nz+=3;
 const n=nx*nz,h=new Float32Array(n),X=i=>o.x0+(i%nx-1)*o.s,Z=i=>o.z0+((i/nx|0)-1)*o.s,id=new Int32Array(nv);for(let v=0;v<nv;v++){const i=id[v]=(J(v)+1)*nx+I(v)+1,d=c0[v*4]/255*2;h[i]=d>.06&&!o.dry(X(i),Z(i))?d+.12:0}
 const f=new Float32Array(n),S=new Float32Array(n),O=new Uint8Array(n);let q=0;for(let i=0;i<n;i++)if(h[i]){const r=Math.hypot(X(i)-o.src[0],Z(i)-o.src[1]);if(r<1){S[i]=1;q++}O[i]=o.out(X(i),Z(i))?1:0}for(let i=0;i<n;i++)S[i]*=o.q/Math.max(q,1);
 const D=[1,-1,nx,-nx],H=(a,b)=>h[a]&&h[b]?2*h[a]*h[b]/(h[a]+h[b]):0;
 const W=D.map(d=>Float32Array.from(h,(v,i)=>v?H(i,i+d):0)),sw=Float32Array.from(h,(v,i)=>W[0][i]+W[1][i]+W[2][i]+W[3][i]);
 yield;for(let k=0;k<300;k++,k%12||(yield))for(let i=nx;i<n-nx;i++)if(sw[i]&&!O[i])f[i]+=1.88*((S[i]+W[0][i]*f[i+1]+W[1][i]*f[i-1]+W[2][i]*f[i+nx]+W[3][i]*f[i-nx])/sw[i]-f[i]);
 // 거품: 솟는 자리와 빠른 데서 생겨 흐름을 타고 가며 잦아든다. 얕은 가에는 얇게 모인다
 const C=new Float32Array(n),F=D.map((d,k)=>Float32Array.from(h,(v,i)=>W[k][i]*(f[i+d]-f[i])));yield;   // 이웃에서 들어오는 양(+)
 const ux=new Float32Array(n),uz=new Float32Array(n);for(let i=nx;i<n-nx;i++)if(h[i]){ux[i]=(F[1][i]-F[0][i])/(2*h[i]*o.s);uz[i]=(F[3][i]-F[2][i])/(2*h[i]*o.s);
  const x=X(i)-o.src[0],z=Z(i)-o.src[1],r=Math.hypot(x,z),j=o.jet*Math.exp(-r/2.6)*Math.min(1,r*1.4)/Math.max(r,.1),wl=(h[i+1]?1:0)+(h[i-1]?1:0)+(h[i+nx]?1:0)+(h[i-nx]?1:0)==4?1:.25;ux[i]+=x*j*wl;uz[i]+=z*j*wl;
  // 가장자리로 도는 느린 소용돌이
  const a=.16*wl*o.jet;ux[i]+=a*Math.cos(X(i)*.9+1)*Math.sin(Z(i)*1.15);uz[i]-=a*Math.sin(X(i)*1.05)*Math.cos(Z(i)*.95+.5)}
 yield;for(let k=0;k<90;k++,k%2||(yield))for(let y=1;y<nz-1;y++)for(let x_=1;x_<nx-1;x_++){const x=k&1?nx-1-x_:x_,i=y*nx+x;if(!h[i])continue;let a=0,b=o.decay*h[i]*o.s*o.s;for(let d=0;d<4;d++){const j=i+D[d];if(!h[j])continue;const v=(d<2?(d?1:-1)*(ux[i]+ux[j]):(d>2?1:-1)*(uz[i]+uz[j]))*.5*o.s*H(i,j),e=.05*o.s*H(i,j);a+=(Math.max(v,0)+e)*C[j];b+=Math.max(v,0)+e}
   const r=Math.hypot(X(i)-o.src[0],Z(i)-o.src[1]),sp=Math.hypot(ux[i],uz[i]);C[i]=Math.max(a/b,r<1.15?1:0,Math.min(1,Math.max(0,sp-o.riff)*.9))}
 yield;const g=new Float32Array(nv*4);for(let v=0;v<nv;v++){const i=id[v];let w=0,a=0,b=0,c=0;if(h[i]){a=ux[i];b=uz[i];c=C[i]}else for(const d of D)if(h[i+d]){w++;a+=ux[i+d]*.3;b+=uz[i+d]*.3;c+=C[i+d]}if(w){a/=w;b/=w;c/=w}const k=Math.min(1,VM/Math.max(Math.hypot(a,b),.01));g[v*4]=c0[v*4]/255;g[v*4+1]=cl(c);g[v*4+2]=.5+a*k/VM*.5;g[v*4+3]=.5+b*k/VM*.5}
 geo.setAttribute('col',new THREE.BufferAttribute(g,4));return{nx,nz,h,ux,uz,C}}
// ==== 셰이더
// 두 폭포. p = 턱 가운데, d = 떨어지는 쪽, v = 턱을 떠나는 빠르기, T = 떨어지는 시간. act/gorge.js 의 F 와 같은 값이다
const FALLS=[{p:[165.35,50.13,-66],d:[.821,-.571],v:1.35,H:14.5,w:[1.9,3.7]},{p:[172.35,35.6,-71.95],d:[.8,-.6],v:1.15,H:9.9,w:[2.3,4.1]}];
// 겹: 0 = 속살(넓고 부드러운 물의 몸), 1 = 앞에서 찢어지는 덩이와 술, 3 = 턱의 다른 자리에서 따로 떨어지는 가는 물줄기[가로 자리 m, 앞으로, 폭, 처음 빠르기, 길이 비율]
const STR=[[[-1.02,-.02,.30,.95,.97],[1.02,-.04,.26,1.,.98],[-.80,-.12,.20,.7,.55],[-.34,.05,.30,1.2,.9],[.20,.10,.40,1.3,.97]],[[-1.75,-.2,.42,.7,.93],[1.75,-.25,.36,.65,.95],[2.3,-.45,.20,.45,.6],[-2.35,-.4,.22,.4,.5],[-.48,.05,.38,1.05,.98],[-.05,.12,.55,1.15,.98],[.50,.0,.32,.95,.8]]];
export function* fallGeo(old){const P=[],Nn=[],A=[],B=[],I=[],X=[],r=seed(11),op=old.attributes.position.array,oi=old.attributes.irr.array,on=op.length/3,near=(x,y,z,o)=>{let a=1e9,b=0;for(let i=0;i<on;i++){const d=(op[i*3]-x)**2+(op[i*3+1]-y)**2+(op[i*3+2]-z)**2;if(d<a){a=d;b=i}}o.push(oi[b*4]/255,oi[b*4+1]/255,oi[b*4+2]/255)};
 const sheet=function*(F,n,L,w0,w1,lift,side,v0,H,M,R,sd){const Tm=Math.sqrt(2*H/9.8),D=F.d,S=[D[1],-D[0]],b0=P.length/3,ph=r()*9;
  for(let i=0;i<=R;i++){const q=i/R,g_=L>2?3:4,ta=i<g_?(L>2?[-.35,-.17,-.05]:[-.50,-.32,-.18,-.07])[i]:Tm*((i-g_)/(R-g_))**(L>2?.8:.95),z=Math.max(0,ta/Tm),wd=w0+(w1-w0)*z;
   for(let j=0;j<=M;j++){const u=j/M,e=u-.5,m=e*wd,lip=L>2?0:(.10*Math.sin(e*7+ph)+.06*Math.sin(e*17+ph*2))*Math.min(1,z*8),bul=(.25-e*e)*(L>2?.2:.62)*(.3+z),k=(ta>0?v0*ta:ta*2.2)+lift*Math.min(1,z*6+.15)+lip+bul,s=side+m,x=F.p[0]+D[0]*k+S[0]*s,y=F.p[1]+(ta>0?-4.9*ta*ta:.02)-(L>2?.03:0),zz=F.p[2]+D[1]*k+S[1]*s;
    if(j%6===0)yield;P.push(x,y,zz);const nx=D[0]*.95+S[0]*e*1.3,nz=D[1]*.95+S[1]*e*1.3,l=Math.hypot(nx,.22,nz);Nn.push(nx/l,.22/l,nz/l);A.push(u,ta,z,L);B.push(wd,L>2?side:(w0+w1)/2,sd,n);near(x,y,zz,I)}}
  for(let i=0;i<R;i++)for(let j=0;j<M;j++){const a=b0+i*(M+1)+j;X.push(a,a+1,a+M+2,a,a+M+2,a+M+1)}};
 for(const n of[0,1]){const F=FALLS[n];for(const[si,lf,w,v,h]of STR[n])yield* sheet(F,n,3,w*.55,w,lf,si,v,F.H*h,3,20,r()*7);
  yield* sheet(F,n,0,F.w[0],F.w[1],n?.24:.10,0,F.v,F.H,20,34,1.7+n);yield* sheet(F,n,1,F.w[0]*.92,F.w[1]*.94,n?.46:.34,0,F.v,F.H,20,34,5.3+n*2)}
 const g=new THREE.BufferGeometry(),f=(k,a,s)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,s));f('position',P,3);f('normal',Nn,3);f('fa',A,4);f('fb',B,4);f('irr',I,3);g.setIndex(X);g.computeBoundingSphere();return g}
// 바람을 맞은 폭포. fw[폭포x16 + 떨어진 시간]=(옆으로 휜 거리, 앞뒤, 벌어진 폭, 물의 양)  fC=(갈라진 자리 m: 위 폭포, 아래 폭포)
// 떠난 시각 e 가 같은 물은 한 덩이로 움직인다. 덩이마다 밀리는 정도가 달라 물이 천처럼 휘지 않고 뭉텅이로 갈라진다
// 갈라진 물. 왼쪽과 오른쪽이 밀리는 양과 때가 다르고(fL.w), 떠난 때마다 밀리는 정도가 달라 치마가 아니라 혀처럼 찢어진다. 안쪽 물은 바깥 물을 밀며 도톰하게 모인다
const SPLIT=`uniform vec4 fw[32],fv[32],fC,fL;
float split(vec4 w,vec4 v,float sg,float b,float e,float sd,bool up){float as=sg*(up?-fL.w:fL.w),g=max(w.z-max(v.z,0.)*(as<0.?.21:.02),0.)*(1.+as)*(1.+.30*sin(e*5.3+sg*2.+sd)+.20*sin(e*12.7+sd*3.-sg));return w.x+sg*(g-min(g*.45,b*.5));}
`;
const FALLV=SPLIT+`uniform sampler2D ft;attribute vec4 fa,fb;attribute vec3 irr;varying vec3 Am,Ls,Fw;varying vec4 K,Fg;varying vec3 Lk;flat varying vec2 Wd;
void main(){float u=fa.x,ta=fa.y,z=fa.z,L=fa.w,wd=fb.x,e=time-ta;bool up=fb.w<.5;vec3 D=up?vec3(.821,0.,-.571):vec3(.8,0.,-.6),S=vec3(D.z,0.,-D.x),n=normal;vec3 q=position;
 float a1=e*8.7+u*wd*2.3+fb.z,a2=e*15.3-u*wd*4.1+fb.z*2.;
 q+=n*(sin(a1)+.6*sin(a2))*.075*z*(L>2.5?.5:1.)+S*(sin(e*6.1+fb.z)*.6+sin(e*13.+u*5.))*.045*z;
 // 턱의 물마루: 위에서 떨어진 물이 밀려와 부풀었다 꺼지며 넘어간다. 봉우리는 물과 함께 나아가고, 옆 끝은 낮아 돌에 스민다. 윗변이 자로 그은 금이 되지 않는다
 if(L<2.5){float m=(u-.5)*wd,cr_=smoothstep(-.42,-.08,ta)*smoothstep(.55,.06,ta)*smoothstep(0.,.13,min(u,1.-u)),h_=1.5*textureLod(ft,vec2((m+fb.z)*.31+e*.15+.07*sin(e*1.1+fb.z),e*.60+fb.z),3.2).r+.22*sin(m*4.7-e*4.3+fb.z*2.)+.16*sin(m*8.3+e*7.9);
  q.y+=(up?.07:.36)*cr_*max(h_-.05,0.)*(1.+.35*L);q+=D*(up?.03:.13)*cr_*h_;q.y-=(up?.05:.16)*smoothstep(.16,0.,min(u,1.-u))*smoothstep(-.3,.0,ta)*smoothstep(.3,.05,ta);}
 q+=gust(q)*z*.35;
 if(!up&&L<2.5)q+=D*.42*smoothstep(.56,.72,z);   // 아래 바위에 부딪힌 물은 앞으로 밀려 나온다. 바위 모서리가 막을 뚫고 어른거리지 않게도 한다
 float k_=min(max(ta,0.)*8.3333,14.99),i_=floor(k_);int o_=up?0:16;vec4 w=mix(fw[o_+int(i_)],fw[o_+int(i_)+1],k_-i_),v_=mix(fv[o_+int(i_)],fv[o_+int(i_)+1],k_-i_);
 float cm=up?fC.x:fC.y,ci=clamp(floor((cm/fb.y+.5)*16.)+(L>.5?1.:0.),2.,13.),cu=(ci+.5)/16.,sg=u<cu?-1.:1.,b=abs(u-cu)*wd;if(L>2.5){sg=fb.y>cm?1.:-1.;b=abs(fb.y-cm)*.7;cu=9.;}
 // 바람이 닿기 전에 겉이 먼저 떤다. 떨림은 아래에서 위로 번진다
 float tr_=(up?fC.z:fC.w)*smoothstep(0.,.25,z);q+=n*tr_*(.075*sin(time*37.+ta*19.+u*3.)+.055*sin(time*23.-u*11.+ta*31.));
 // 물덩이는 저마다 옆으로 휘며 끝까지 떨어진다. 멀리 밀릴수록 성기게 찢기지만 굵은 덩이와 술은 남는다. 떨어져 나온 술은 BLOWV 가 잇는다
 float x_=split(w,v_,sg,b,e,fb.z*.7,up)*(.92+.10*min(L,2.)),mg=abs(x_)*.80+abs(w.y)*.30;
 q+=S*x_+D*(w.y/(1.+.35*abs(w.y))+(up?.42:.72)*abs(x_)/(1.+.25*abs(x_)));Fw=vec3(w.z,cu,w.w);float bn=min(.62*(1.-exp(-mg*.60))+tr_*.13,.9);
 // 갈라진 자리에 남아 그대로 떨어지는 가는 줄기 몇 가닥. 평소에는 그리지 않는다
 if(L>2.5&&abs(fb.y)<.62){float o_3=smoothstep(.12,.6,max(max(fw[o_+5].z,fw[o_+8].z),fw[o_+11].z));q=position+S*(cm*.9+(sin(e*4.1+fb.z)*.10+sin(e*9.7+fb.z*3.)*.05)*(.3+z))+n*.05*sin(e*13.)+D*(.50*smoothstep(0.,.25,z)+(up?0.:.42)*smoothstep(.50,.70,z));bn=mix(1.,.04+.24*max(sin(e*7.3+fb.z*5.),0.),o_3);Fw.z=1.75;if(o_3<.02)q=vec3(0.,-90.,0.);}
 // 턱에 솟은 돌(lip.js 의 KNOB)에서는 막이 갈라져 두세 갈래의 혀로 넘어간다
 if(L<2.5){float m=(u-.5)*wd,kn=up?max(smoothstep(.40,.20,abs(m+.36)),smoothstep(.32,.14,abs(m-.52))):max(smoothstep(.33,.14,abs(m+.62)),smoothstep(.40,.19,abs(m-.34)));bn=max(bn,kn*smoothstep(.20,.05,z));}
 vec3 V=normalize(cameraPosition-q);float vis=sunv(q+D*.35,n);Am=irr*irr*irr*IRM*.95+mix(vec3(.05,.07,.08),vec3(.19,.24,.275),smoothstep(.15,.8,z));Ls=scol*vec3(.90,1.,1.16)*vis;
 Lk=vec3(max(dot(n,sd),0.),pow(max(dot(-V,sd),0.),2.),dot(S,sd));vec3 f0=air(vec3(0.),q);Fg=vec4(f0,1.-(air(vec3(1.),q).g-f0.g));
 K=vec4(u,ta,z,L+.45*bn);Wd=vec2(L>2.5?.35:fb.y,fb.z);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`;
// ---------- 바람에 뜯겨 날리는 물. 판 하나가 물덩이 하나다. 저마다 떠난 때와 가벼움이 달라 따로 날아가고, 결은 늘 그 덩이가 나는 쪽으로 선다
// h=(가로 씨앗, 떠나는 때, 씨앗, 폭포 0 위 1 아래 + 2 안개)  fv = 물덩이의 옆, 앞뒤, 벌어지는 속도
const BLOWV=SPLIT+`attribute vec4 h;varying vec2 T;varying vec3 C;varying vec4 A,Fg;
void main(){T=position.xy;bool mist=h.w>1.5,up=mod(h.w,2.)<.5;float Tl=up?1.72:1.42,n=time/Tl+h.y,id=floor(n),ta=(n-id)*Tl,r1=fract(sin(mod(id,97.)*12.99+h.x*78.2)*43758.5),r2=fract(r1*57.3+h.z),r3=fract(r2*91.7+.31);
 float k_=min(ta*8.3333,14.99),i_=floor(k_);int o_=(up?0:16)+int(i_);vec4 w=mix(fw[o_],fw[o_+1],k_-i_),v=mix(fv[o_],fv[o_+1],k_-i_);
 vec3 D=up?vec3(.821,0.,-.571):vec3(.8,0.,-.6),S=vec3(D.z,0.,-D.x),c=up?vec3(165.35,50.13,-66.):vec3(172.35,35.6,-71.95);
 float z=ta/Tl,m=(r1-.5)*mix(up?1.9:2.3,up?3.:3.3,z)*.96,cm=up?fC.x:fC.y,b=m-cm,g=sign(b+1e-4),x0=split(w,v,g,abs(b),time-ta,(up?1.7:2.7)*.7,up),mg=abs(x0)*.95+abs(w.y)*.35;g*=exp(-abs(b)*.38);
 // 가벼운 덩이는 멀리, 천천히 떨어진다
 float lt=mist?.8+.5*r2:.78+.75*r2*r2*r2,bn=smoothstep(.15,.7,mg),dg=bn*(mist?.22:.20*r2);bool tuf=!mist&&r3>.62;
 c+=D*((up?1.35:1.15)*ta+w.y*lt+.25+.3*r3)+S*(m+x0*lt);c.y-=4.9*ta*ta*(1.-dg);
 float q_=time*(1.6+2.*r3)+h.z*40.;c+=vec3(sin(q_),.6*sin(q_*1.3+2.),cos(q_*.9))*(mist?.22:.14)*bn*lt;
 vec3 u=D*((up?1.35:1.15)+v.y*lt)+S*((v.x+g*v.z)*lt)-vec3(0.,9.8*ta*(1.-dg)+.4,0.);float sp=length(u);u/=sp;
 vec3 V=normalize(cameraPosition-c),X=cross(u,V);X/=max(length(X),.15);float al=bn*min(w.w,1.3)*smoothstep(1.2,3.5,distance(cameraPosition,c));vec3 P_;
 if(mist){float R=.34+.38*r3;P_=c+X*T.x*R*(1.+z)+u*T.y*R*(1.5+.16*sp);al*=.15*smoothstep(.12,.45,z);}   // 안개는 술 뒤에 끌리는 얇은 자락일 뿐이다
 else if(tuf){P_=c+X*T.x*(.12+.26*r1*r1)*(1.+.5*z)+u*T.y*(.30+.062*sp+.25*r1);al*=(.95-.35*r2)*smoothstep(0.,.08,z);}
 else{P_=c+X*T.x*max(.030+.05*r3*r3,distance(cameraPosition,c)*.0016)+u*T.y*(.14+.040*sp+.14*r1);al*=(.80-.35*r2)*smoothstep(0.,.06,z);}
 float gy=up?35.65:25.75;al*=smoothstep(gy-.1,gy+.25,c.y);float vis=sunv(P_+D*.3,vec3(0.));vec3 f0=air(vec3(0.),P_);Fg=vec4(f0,1.-(air(vec3(1.),P_).g-f0.g));
 C=mist?vec3(.40,.49,.57)+scol*vis*.17:vec3(.46,.56,.63)+scol*vis*(.20+.10*r3);A=vec4(al,r2*7.3+h.x*3.1,r3,mist?1.:tuf?.25:0.);gl_Position=projectionMatrix*viewMatrix*vec4(P_,1.);if(al<.03)gl_Position=vec4(2.,2.,2.,1.);}`;
const BLOWP=`precision highp float;uniform sampler2D fo,ft;varying vec2 T;varying vec3 C;varying vec4 A,Fg;
void main(){float a;if(A.w>.5){float r=dot(T,T);if(r>1.)discard;vec4 t=texture2D(fo,T*vec2(.17,.13)+A.y*vec2(1.7,2.9)),t2=texture2D(fo,T*vec2(.36,.22)+(t.ba-.5)*.25+A.y*vec2(3.1,1.3));float n=t.b*.4+t2.b*.3+t2.a*.3;a=smoothstep(1.,.0,sqrt(r)+(.5-n)*1.7)*min((1.-r)*2.,1.)*A.x;}
 else if(A.w>.1){ // 찢겨 나온 덩이. 폭포와 같은 물결무늬를 읽어 가장자리가 술로 풀린다
  float y=T.y*.5+.5;vec4 t=texture2D(ft,vec2(T.x*.085+A.y,-T.y*.17+A.y*2.7));float n=t.r*.55+t.g*.30+t.b*.35,k=(1.-T.x*T.x)*smoothstep(0.,.5,y)*smoothstep(1.,.7,y);a=smoothstep(.62,1.0,n*.8+k*.62)*A.x*(.55+.45*t.r);}
 else{ // 머리는 뭉툭하고 꼬리는 가는 술 몇 올. 올마다 군데군데 끊긴 빗줄기다
  float y=T.y*.5+.5,wd=mix(.45,1.,smoothstep(0.,.75,y))*smoothstep(1.02,.86,y),x=abs(T.x);vec4 t=texture2D(ft,vec2(T.x*.050+A.y,-T.y*.085+A.y*2.7));a=smoothstep(wd,wd*.35,x+(t.b-.5)*.5)*smoothstep(0.,.35,y)*smoothstep(.18,.62,t.g*.75+t.r*.45+y*.12)*A.x;}
 if(a<.01)discard;gl_FragColor=vec4(C*(1.-Fg.a)+Fg.rgb,min(a,.95));}`;
// 다른 구역의 작은 폭포(얼음동굴, 유적). 구운 형상을 그대로 쓰고 무늬만 같은 것을 입힌다. 짧은 폭포는 찢어질 틈이 없어 막으로 떨어진다
const FALLA=`attribute vec4 col;attribute vec3 irr;varying vec3 Am,Ls,Fw,Lk;varying vec4 K,Fg;flat varying vec2 Wd;
void main(){float L=floor(col.x*4.+.5),ta=uv.y*3.-.4,e=time-ta;vec3 q=position,n=normal;q+=n*(sin(e*8.7+uv.x*4.)+.6*sin(e*15.3-uv.x*7.+L))*.035*col.y+gust(q)*col.y*1.6;
 vec3 V=normalize(cameraPosition-q);float vis=sunv(q,normalize(n)*2.);Am=irr*irr*irr*IRM*.95+AMB;Ls=scol*vec3(.90,1.,1.16)*vis;Fw=vec3(0.,.5,1.7);
 Lk=vec3(max(dot(n,sd),0.),pow(max(dot(-V,sd),0.),2.),0.);vec3 f0=air(vec3(0.),q);Fg=vec4(f0,1.-(air(vec3(1.),q).g-f0.g));
 K=vec4(uv.x,ta,min(max(ta,0.)/1.5,1.),L);Wd=vec2(1.15,L*2.3+1.7);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`;
// amb = 둘레가 환한 정도(얼음동굴은 벽 전체가 푸르게 빛나 물도 밝다)
export function small({U,COM,IR,amb='vec3(.05,.07,.08)'}){const[ft,fo]=maps();U.rise??={value:1};U.ft={value:ft};U.fo={value:fo};return{own:[ft,fo],mat:new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:COM+FALLA.replace('IRM',IR).replace('AMB',amb),fragmentShader:FALLP})}}
// 무늬는 떠난 시각 e = 지금 - 떨어진 시간 에 붙어 있다. 그래서 물덩이가 중력대로 빨라지고 아래로 갈수록 길게 늘어난다
// 시험 사진(shot)은 다 넘어온 물을 바로 찍는다. &rise 를 붙이면 넘어오는 동안을 본다
const NOW=/[?&]shot/.test(location.search)&&!/[?&]rise/.test(location.search);
const FALLP=`precision highp float;uniform sampler2D ft,fo,wn;uniform float time,rise;varying vec3 Am,Ls,Fw,Lk;varying vec4 K,Fg;flat varying vec2 Wd;
void main(){float u=K.x,ta=K.y,z=K.z,L=floor(K.w+.01),br=max(K.w-L,0.)*2.2222,e=time-ta+.30*(1.-exp(-max(ta,0.)*2.2)),   // 턱을 막 넘은 물은 앞으로 나아가느라 아래로는 천천히 간다. 정면에서 눌려 자갈처럼 보이던 무늬를 그만큼 늘인다
  m=(u-.5)*Wd.x+Wd.y,op=L>2.5?0.:min(Fw.x*1.6,1.),am=Fw.z;bool body=L<.5;
 if(br>.97)discard;
 float dr=e*.15+.07*sin(e*1.1+Wd.y),y=4.9*ta*max(ta,0.),lo=smoothstep(.30,.95,z);   // 떠난 때마다 무늬를 옆으로 옮겨 같은 덩이가 위아래로 되풀이되지 않게 한다
 // cl_ = 공기에 붙잡혀 조금 늦게 내려오는 결(덩이의 모양을 떨어지는 동안 바꾼다), pf = 아래쪽에서 물이 풀어진 솜뭉치(8 m/s)
 float cl_=texture2D(fo,vec2(m*.23+Wd.y,ta*.55-time*.62)).b;
 float pf=texture2D(fo,body?vec2(m*.40+Wd.y*1.3,y*.15-time*1.15):vec2(m*.75+Wd.y*1.3,y*.30-time*2.3)).a;
 m+=(cl_-.5)*.30*z;
 // 덩이는 0.1~0.25초어치의 물이다. 아래로 갈수록 저절로 늘어나므로, 아래에서는 더 잘게 끊긴 b 의 몫을 키워 길이가 1~2 m 를 넘지 않게 한다
 vec4 a=texture2D(ft,vec2(m*.31+dr,e*.60+Wd.y)),b=texture2D(ft,vec2(m*.52+.4-dr*.7,e*1.31+.3));
 float big=mix(a.r*.94+b.r*.18,a.r*.72+b.r*.42,lo),fin=mix(a.g,b.g,.15+.6*lo),tr=a.b*.45+cl_*.55,cv=big*(L>2.5?.42:.74)+fin*(L>2.5?.62:.34)+(tr-.5)*(.55+.45*lo);
 // 가장자리는 선이 아니라 덩이의 테두리다. 끝으로 갈수록 굵은 덩이와 방울만 남는다
 float ew=L>2.5?.40:.10+.24*z,eu=min(u,1.-u)+(cl_-.5)*.16*z,eg=1.-smoothstep(0.,ew,eu),ed=smoothstep(eg*1.05-.16,eg*1.05+.10,mix(1.,cv+.10,smoothstep(.02,.22,z)))*smoothstep(0.,mix(.16,.03,smoothstep(0.,.12,z)),min(u,1.-u));   // 턱에서는 옆 끝이 얇아져 돌에 스민다
 float cu_=abs(u-Fw.y),cut=mix(1.,smoothstep(.0,.05,cu_-.036+(tr-.5)*.07)*step(.0325,cu_),op),rp=op*exp(-max(cu_-.05,0.)*11.);   // 갈라진 자리와 그 옆에 밀려 모인 물
 float lw=L<2.5?step(3.,Wd.x)*smoothstep(.42,.04,z):0.;   // 가운데 턱을 넘는 물은 이미 부서져 희다
 float k=smoothstep(.17,.64,lw*(.62+.6*(pf-.5))+z+(tr-.5)*.42+(big-.5)*.12+(1.-am)*.2+op*.25),den,al;   // 0 = 이어진 매끈한 막, 1 = 찢어진 덩이
 if(body){den=mix(.30+.26*tr+.22*big*fin,.24+1.0*big+.24*fin+(.55+.7*lo)*(tr-.5)+.9*lo*(pf-.45)+(am-1.)*.25-op*.16,k);al=1.-exp(-max(den,0.)*mix(1.5,2.5,k));den+=lw*(.30+.5*(fin-.35));}   // 부서진 물
 else{float t_=.20+.13*z;den=mix(.04+.40*big*fin+.42*smoothstep(.45,.95,fin*.8+tr*.3),smoothstep(t_,t_+.56+.30*lo*lo,cv+fin*tr*.10+lo*(pf-.5)*.8+(am-1.)*.25),k);al=(1.-exp(-den*mix(1.1,2.8,k)))*(1.-.28*lo);}
 // 바람을 맞은 데부터 들쭉날쭉 끊긴다. 덩이 사이가 먼저 비고 굵은 덩이가 마지막까지 버틴다
 if(br>.01){float tn=tr*.55+big*.30+fin*.30+(pf-.5)*.25;al*=smoothstep(br*1.05-.16,br*1.05+.06,tn+rp*.14);}
 // 물에 닿기 직전에는 튀어 오른 흰 물에 묻힌다. 면이 수면을 금 긋듯 자르지 않는다
 al*=ed*cut*(L<2.5?smoothstep(-.50,-.22,ta+(cv-.55)*.30):smoothstep(-.35,-.10,ta))*mix(1.,smoothstep(-.05,.45,(1.-z*z)*12.+(pf-.5)*.7+(cv-.5)*.4),.9);if(al<.012)discard;
 float th=clamp(den*(body?.66:.74)+big*.16+(tr-.5)*.2,0.,1.15),nx=((a.a-.5)*(1.-.45*lo)+(b.a-.5)*(.45+.35*lo))*1.9,rim=k*smoothstep(0.,.35,den)*smoothstep(.75,.35,den);
 // 두꺼운 데는 희고, 얇은 데와 안쪽은 푸르다. 해가 뒤에 있으면 얇은 데가 더 비친다
 vec3 tint=mix(vec3(.50,.73,.85),vec3(1.),smoothstep(.12,.72,th*(.45+.55*k)));
 vec3 c=Am*tint*max(.24+.86*th+nx*.62*k,.12)+Ls*(tint*(.03+.25*th*(.35+.65*th))*(.55+.60*Lk.x)*clamp(1.+nx*1.7*k,.25,1.8)+Lk.y*mix(vec3(.50,.62,.60),vec3(.24),min(th,1.))*(.6+.6*rim));
 if(body)c*=mix(1.,.74,k);
 // 턱의 유리 같은 막: 매끈한 겉에 하늘이 길게 비친다
 float gz=max(nx*.9+.12,0.);c+=(1.-k)*Am*gz*gz*2.2;
 al=min(al,1.);
 // 구역이 막 열렸을 때: 몸이 되는 막 하나를 원경의 물줄기(mats.js 의 fall)와 같은 무늬로 시작해 천천히 넘어온다. 앞의 술과 가는 줄기는 그동안 스며든다
 if(rise<1.){if(K.w<.6){float t_=max(K.y,0.),e_=time-K.y,z_=clamp(t_/1.5,0.,1.),x_=K.x*mix(.55,.95,z_)+(Wd.y>2.2?.37:0.),a_=texture2D(wn,vec2(x_*.8,e_*.31)).b,b_=texture2D(wn,vec2(x_*2.1+.4,e_*.83)).b,c_=a_*.62+b_*.50-.06,g_=min(K.x,1.-K.x);
   float l_=smoothstep(0.,.05+.30*z_,g_+(c_-.5)*.5*z_)*smoothstep(0.,.04,g_)*mix(.72,smoothstep(.20+.12*z_,.55,c_),smoothstep(.1,.6,z_))*smoothstep(-.3,-.05,K.y)*.94;c=mix(mix(vec3(.20,.28,.33),vec3(.78,.80,.80),smoothstep(.30,.72,c_)*(.55+.45*z_)),c,rise);al=mix(l_,al,rise);}else al*=rise;}
 gl_FragColor=vec4(max(c*(1.-Fg.a)+Fg.rgb,0.),al);}`;
// ---------- 못과 개울. 흐름(K.zw)을 따라 무늬를 밀되, 두 벌을 어긋난 때에 되돌려 섞어 끊기지 않게 한다
// 물속은 깊이만큼 빛을 먹어 얕은 데는 바닥이 비치고 깊은 데는 푸른 초록이 된다. 폭포 둘레는 잔공기 방울 때문에 뿌옇게 밝다
export const BOIL=`float boil(vec2 p,float t){vec2 e=p-(vec2(174.2,-73.4)+(fM.z>.01?fL.xy-vec2(174.2,-73.4):vec2(0.))*.8);float a_=dot(e,vec2(-.6,-.8)),b_=dot(e,vec2(.8,-.6));a_=max(abs(a_)-1.35,0.);float r=a_*a_+b_*b_;if(r>9.)return 0.;return exp(-r*.55)*(.10+.10*sin(e.x*4.1+t*5.3)*sin(e.y*3.7-t*6.1)+.07*sin(e.x*7.3-e.y*5.1+t*9.))*(1.+1.6*fM.w);}`;
export const waterP=(H,refl)=>`varying vec3 P;varying vec4 K;${refl?'varying vec4 Q;uniform sampler2D tDiffuse;':''}uniform sampler2D wn,fo;uniform vec4 gW;
void main(){vec2 f=(K.zw*2.-1.)*VMAX;bool low=P.y<30.;float d=K.x*2.,um=0.;vec2 ue=P.xz-vec2(168.05,-68.05);
 // 벼랑 가운데의 웅덩이: 위 폭포가 내리꽂혀 끓고, 물이 사방으로 밀려나 아래 턱으로 몰린다
 if(!low){float r=length(ue);um=exp(-r*r*.10);f+=ue/max(r,.15)*(1.25*exp(-r*.32)*min(r*1.1,1.))+vec2(.62,.42)*smoothstep(7.,1.5,r);}
 float sp=length(f);vec3 V=normalize(cameraPosition-P);float dist=distance(cameraPosition,P);
 float ph=time/1.25+.35*sin(P.x*.9+sin(P.z*1.3)*1.4),a=fract(ph),b=fract(ph+.5),w=abs(a*2.-1.);
 vec2 rp=ripple(P.xz),pr=P.xz-rp*.055,q0=pr-f*1.25*(a-.5),q1=pr-f*1.25*(b-.5)+vec2(.37,.71);   // 물결은 떠 있는 거품도 함께 흔든다
 vec3 A=mix(texture2D(wn,q0*.42).xyz,texture2D(wn,q1*.42).xyz,w),B=mix(texture2D(wn,q0*1.25+.3).xyz,texture2D(wn,q1*1.25+.3).xyz,w);
 vec4 F0=mix(texture2D(fo,q0*.46),texture2D(fo,q1*.46),w);
 // 거품이 덮는 넓이. 폭포가 바람에 밀려 갈라지면 물이 떨어지는 두 자리로 옮겨 간다
 float fm=K.y*K.y*.9+K.y*.12+smoothstep(.75,1.,K.y)*.12;fm*=mix(1.,.76,smoothstep(181.,184.,P.x));
 if(!low){float r=length(ue);float g_=atan(ue.y,ue.x);fm=max(fm,min(1.,1.05*exp(-r*r*.42)+(.60+.22*sin(g_*5.+r*.8+sin(g_*3.)*2.))*exp(-r*.36)*smoothstep(7.5,2.,r)));}
 // 물덩이가 못을 때릴 때마다 생긴 거품 무더기가 물길을 따라 나가는 턱까지 떠내려가며 성겨진다
 {vec2 d_=low?vec2(.953,-.304):vec2(.740,-.672),e_=P.xz-(low?vec2(174.2,-73.4):vec2(168.05,-68.05));float l_=dot(e_,d_),c_=dot(e_,vec2(-d_.y,d_.x)),v_=low?.80:1.05,L_=low?11.:6.;
  if(l_>0.&&l_<L_){float a_=texture2D(wn,vec2((l_-time*v_)*.115,c_*.16+.3)).b,b_=texture2D(wn,vec2((l_-time*v_*.9)*.31,c_*.42+.7)).b;fm+=smoothstep(.48,.80,a_*.62+b_*.44)*.54*smoothstep(.6,low?2.6:1.6,l_)*smoothstep(L_,L_*.55,l_)*exp(-c_*c_*(low?.075:.16));}}
 vec2 n=((A.xy-.5)*.55+(B.xy-.5)*.55)*(.07+.34*min(sp,1.2)+.35*fm);
 if(um>.01){float r=length(ue),j=(A.z-.5)*3.+(B.z-.5);n+=ue/max(r,.1)*(sin(r*5.6-time*7.+j)*.11+sin(r*10.3-time*10.+j*2.)*.08)*um;}
 if(low){{vec2 e=P.xz-vec2(174.25,-73.45),q_=vec2(dot(e,vec2(-.6,-.8)),dot(e,vec2(.8,-.6)));float s1=max(abs(q_.x+.2)-1.2,0.),rr=length(vec2(s1,q_.y*(q_.y>0.?.72:1.2))),g_=atan(q_.y,q_.x);
   fm=max(fm,min(1.0*exp(-rr*rr*2.2)+(.34+.24*sin(g_*7.+rr*1.3+sin(g_*3.+1.)*2.)+.20*sin(rr*3.4-time*3.1+(A.z-.5)*4.))*exp(-rr*.80)*smoothstep(4.5,1.2,rr),1.02));}
  vec2 s_=vec2(-.6,-.8)*fL.z,o_=vec2(.44,-.33)*fL.z,l1=P.xz-fL.xy-s_-o_,l2=P.xz-fL.xy+s_-o_,l3=P.xz-fL.xy;fm*=1.-.88*fM.z*smoothstep(5.,1.2,length(P.xz-vec2(174.2,-73.4)));fm+=fM.z*(.85*(exp(-dot(l1,l1)*.75)+exp(-dot(l2,l2)*.75))+.38*exp(-dot(l3,l3)*.13));
  float r3=length(l3),y_=r3-2.3*max(tF-fI.z,0.);fm+=fM.w*(1.1*exp(-r3*r3*.16)+.55*exp(-y_*y_*1.4)*exp(-r3*.12));
  // 떨어진 자리에서 바깥으로 번지는 물결. 고르지 않게 흐트러진다
  vec2 e=P.xz-vec2(174.2,-73.4);float r=length(e),j=(A.z-.5)*3.+(B.z-.5);n+=e/max(r,.1)*(sin(r*5.2-time*6.4+j)*exp(-r*.26)*.085+sin(r*9.7-time*9.+j*2.)*exp(-r*.5)*.09);
  vec2 g_;swell(P.xz,g_);vec3 w_=gust(P);float k_=min(length(w_.xz),1.4);n+=g_*.9+w_.xz*.03+k_*((B.xy-.5)*.55+(A.yx-.5)*.35);
   // 숨의 머리: 물낯이 눌려 패이고 그 뒤로 잔물결과 물보라 거품이 끌려 달려간다. fG=(숨을 뱉은 자리 x,z, 시각, 세기) fH=(방향, 폭포까지, 미치는 거리)
   float t_=tF-fG.z;if(fG.w>.01&&t_>0.&&t_<2.6){vec2 q_=P.xz-fG.xy;float x_=dot(q_,fH.xy),c_=dot(q_,vec2(-fH.y,fH.x)),h_=fH.z*t_/fH.w,w_2=.7+.13*max(x_,0.),b_=exp(-c_*c_/(w_2*w_2))*smoothstep(.4,2.,x_)*smoothstep(fH.z+3.,fH.z,x_)*fG.w,o_2=h_-x_+(A.z-.5)*1.1,k_2=smoothstep(-.25,.15,o_2)*exp(-max(o_2,0.)*.20)*exp(-t_*1.2);
    n+=fH.xy*b_*(1.5*(o_2-.45)*exp(-pow((o_2-.45)*1.5,2.))*exp(-t_*.7)+k_2*(.34*sin(o_2*7.5+c_*1.3+j)+.25*sin(o_2*15.-c_*3.)))+vec2(-fH.y,fH.x)*b_*k_2*.35*sin(c_*8.+o_2*3.+j);fm+=b_*(.75*exp(-pow((o_2-.1)*1.7,2.))*exp(-t_*.6)+.42*k_2)*(.35+1.3*B.z);}}
 // 물에 들어선 몸: 종아리 앞에 물이 부풀고, 뒤로 갈라진 물살과 잔거품이 끌린다. gW=(발 x, z, 물에 대한 속도)
 {vec2 r_=P.xz-gW.xy;float s_=min(length(gW.zw),.9),l_=length(r_);if(s_>.01&&l_<2.6){vec2 u_=normalize(gW.zw);float x_=-dot(r_,u_),y_=abs(dot(r_,vec2(-u_.y,u_.x))),j_=(A.z-.5)*.16+(B.z-.5)*.10,e_=y_-.13-max(x_,0.)*.42+j_,k_=smoothstep(2.4,.3,l_)*s_;
  fm+=min(k_*1.5,.8)*(.42*exp(-pow((l_-.26+j_*1.6)*10.,2.))*(.4+1.2*A.z)+.55*exp(-e_*e_*75.)*smoothstep(-.12,.10,x_)+.08*smoothstep(.02,-.10,e_)*smoothstep(-.05,.25,x_));
  n+=r_/max(l_,.08)*(sin(l_*17.-time*9.+j_*9.)*exp(-l_*1.5)*.22+.5*exp(-pow((l_-.26)*7.,2.)))*s_;}}
 n+=rp*.42;n*=1./(1.+dist*.03);
 vec3 N=normalize(vec3(n.x,1.,n.y));float F=.02+.98*pw5(max(1.-max(dot(N,V),0.),0.)),vis=sunv(P,vec3(0.,1.,0.));vec3 S=scol*vis,E=vec3(.30,.38,.45);
 ${refl?'vec3 rf=texture2D(tDiffuse,Q.xy/Q.w+n*vec2(.16,.28)).rgb;':'vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 rf=min(skyc(R)*.36,vec3(.85,.80,.74))*smoothstep(-.1,.5,R.y+.25);'}
 // 벼랑 쪽으로 가는 눈길에는 하늘이 비칠 데가 없다. 거울에서 바위 틈으로 새어 든 파란 하늘 줄을 바위 빛으로 덮는다
 {vec3 R0=reflect(-V,vec3(0.,1.,0.));float lk=smoothstep(.15,-.25,R0.x)*smoothstep(.72,.52,R0.y)*smoothstep(1.12,1.45,rf.b/max(rf.r,.01));rf=mix(rf,vec3(.045,.047,.048),lk);}
 float dl=d*(.6+.55/max(V.y,.30)),ca=pw4(max(0.,1.-abs(B.z-A.z)*3.)),air_=smoothstep(.12,.95,K.y)*(1.-.4*fM.z*step(P.y,30.))+min(fm,1.)*.25;
 vec3 tr=exp(-dl*(vec3(1.05,.36,.40)+air_*.9)),lit=E*.85+S*.34;
 vec3 deep=(mix(vec3(.020,.105,.105),vec3(.16,.33,.34),air_*(.62+.55*(F0.b-.35))))*lit*(.85+.30*A.z);
 vec3 c=deep*(1.-tr)+rf*F+S*tr*ca*.05;float al=1.-(1.-F)*dot(tr,vec3(.3,.5,.2));
 {float e_=-dot(rp,normalize(V.xz+1e-3))*(.35+.65*V.y);e_*=.45+1.1*A.z;c=max(c+E*(.30+.6*vis)*clamp(e_*1.05,-.12,.40),vec3(0.));}
 vec3 hv=normalize(V+sd);c+=S*pow(max(dot(N,hv),0.),420.)*4.;
 // 거품: 끓는 자리는 촘촘한 잔거품, 멀어질수록 구멍이 커지는 그물, 끝은 점점이 흩어진다. 굵기와 밝기는 자리마다 다르다
 fm=max(fm,smoothstep(.16,.02,d)*(.18+.22*min(sp*2.,1.)));if(fm>.01){float vr=texture2D(wn,q0*.085+.21).b*.6+A.z*.4;fm=clamp(fm+((F0.a-.5)*.5+(vr-.5)*.75)*smoothstep(0.,.15,fm)*(1.-min(fm,1.)*.45),0.,1.05);
 // 물이 내리꽂히는 데서는 흐름이 급히 벌어져 무늬가 털처럼 늘어난다. 그 자리의 잔거품은 조금만 흘려보내고 그 자리에서 바뀌게 한다
 float kf=mix(1.25,low?.30:.12,smoothstep(.35,.85,fm)*(low?1.:smoothstep(3.6,1.2,length(ue))));vec2 Q0=pr-f*kf*(a-.5),Q1=pr-f*kf*(b-.5)+vec2(.37,.71);vec4 F1=mix(texture2D(fo,Q0*1.35+.17),texture2D(fo,Q1*1.35+.17),w);float th_=smoothstep(.55,.12,fm),
 net=F0.r+(vr-.5)*.16-(1.-F1.g)*.42*th_,   // 옅은 데서는 그물 줄이 잔거품 무늬대로 끊겨 점이 된다
 fine=F1.r*.55+F1.g*.45+.12,rk_=mix(net,mix(max(net,fine),fine*1.15,smoothstep(.7,1.,fm)),smoothstep(.45,.85,fm));
 float sf2=mix(.10,.26,smoothstep(.2,.8,vr)),fr=smoothstep(1.02-fm,1.02-fm+sf2+.10*(1.-fm),rk_),fk=fr*mix(.30+.45*vr,.95,smoothstep(.2,.85,fm))*(.62+.38*F1.g);
 // 물속에 막 녹은 잔공기: 그물 구멍 안쪽도 뿌옇다
 fk=max(fk,smoothstep(.12,.6,fm)*(.10+.30*F1.b*F0.b*2.)*.55);
 vec3 fc=(S*(low?.27:.21)+E)*(.24+.34*mix(F0.g,F1.g,smoothstep(.5,.9,fm))+.30*F1.g+.46*smoothstep(.25,.85,F1.r*.75+vr*.25)+.34*smoothstep(1.-fm,1.6-fm,rk_)*(.6+.8*vr)+(A.z-.5)*.35);fc*=clamp(.86+2.2*dot(n,sd.xz)+(F0.b-.5)*(low?.8:1.5),.42,1.35);   // 끓는 자리는 판판한 흰 종이가 아니라 솟고 꺼지는 물이다
 c=mix(c,fc,fk);al=mix(al,1.,fk);d+=fk*.05;}if(lN>0)c+=life(P)*.10;c/=max(al,.04);
 al*=smoothstep(-.005,.05,d);gl_FragColor=vec4(max(air(c,P),0.),clamp(al,0.,1.));}`.replace(/VMAX/g,VM.toFixed(2));

// ---------- 물보라. 한 번에 그린다. k.x = 0 피어오르는 안개, 1 튀어 올랐다 떨어지는 물갈래, 2 수면에 깔려 흐르는 안개
// 빛과 공기는 꼭짓점에서 셈하고 픽셀에서는 무늬만 읽는다. 무지개는 안개가 짙은 데서만 보인다
const SPRAYV=`attribute vec4 q,k;varying vec2 T;varying vec3 P,C,Dv;varying vec4 A;varying vec4 Fg;varying float Vs;uniform vec4 fM,fL;const vec3 WD=vec3(.857,0.,-.515);
void main(){T=position.xy;float s=k.y,up=k.z,l,r,al,pf=up>.5?fM.y:fM.x;vec3 c=q.xyz,o=up>.5?vec3(168.4,35.8,-68.3):vec3(174.6,25.9,-73.7);vec2 sc=vec2(1.);vec3 ax=vec3(0.,1.,0.);
 vec2 mv=up>.5?vec2(0.):(fL.xy-vec2(174.2,-73.4))*min(fM.z*3.,1.);
 if(k.x<.5){// 떨어진 자리에서 피어 골짜기 바람(WD)에 끌려간다. 갈수록 오르기를 멈추고 옆으로 늘어나며 옅어진다
  l=fract(time*(.045+.055*s)+s*7.);float rs=l*(2.-l);c+=WD*(l*(1.2+3.4*s)-.5)*(up>.5?.7:1.)+vec3(.35*sin(time*.21+s*9.+l*3.),rs*(1.2+s*1.9),.35*sin(time*.17+s*20.+l*2.));c+=gust(c)*2.4;c.xz+=(q.xz-o.xz)*pf*.50;c.y+=pf*(.5+1.7*l);r=q.w*(.58+.72*l)*(1.+.42*pf);al=smoothstep(0.,.20,l)*pow(1.-l,1.2)*1.45*(q.w>3.4?.55:1.)*(1.+.45*pf);ax=normalize(WD+vec3(0.,.75-.85*l,0.));sc=vec2(1.42,.78);}
 else if(k.x<1.5){float Tl=.55+.55*s,n=time/Tl+s*13.;l=fract(n);float h1=fract(sin(floor(n)*12.99+s*78.2)*43758.5),h2=fract(h1*57.31+s),an=h1*6.2832,t=l*Tl,v0=4.9*Tl*(.80+.35*h2)*(1.+.35*pf);vec2 dr=vec2(cos(an),sin(an));
  float h3=fract(h2*91.7+.31);vec3 vv=vec3(dr.x*(.5+1.7*h2),v0,dr.y*(.5+1.7*h2));if(up>.5){vv=vv*vec3(.7,1.25,.7)+vec3(.8,0.,-.6)*(.4+3.2*h3);c.xz+=dr*(.2+.6*h1);}else{float w_=(h3-.5)*2.;vec2 S_=vec2(-.6,-.8);c.xz+=(S_*(w_*1.35-.25)+vec2(.8,-.6)*(h1-.4)*1.1)*(1.-.55*min(fM.z*3.,1.));vv.xz=vv.xz*.6+S_*w_*1.1+vec2(.8,-.6)*(.2+1.3*h2);vv.y*=1.1-.35*w_*w_;}c+=vv*t-vec3(0.,4.9*t*t,0.);c.xz+=mv;c+=gust(c)*1.2;r=q.w*(.30+1.0*l)*(1.+.3*pf);al=smoothstep(0.,.10,l)*(1.-l)*1.7*(.45+.55*h2);ax=normalize(vv-vec3(0.,9.8*t,0.)+vec3(0.,.4,0.)*sign(v0-9.8*t+1e-3));sc=vec2(.80,1.05);}
 // 3 = 떨어진 자리에서 끓어오르는 흰 물. 낮고 짙다
 else if(k.x>2.5){float Tl=.50+.45*s,n=time/Tl+s*17.;l=fract(n);float h1=fract(sin(floor(n)*12.99+s*78.2)*43758.5),h2=fract(h1*57.31+s),an=h1*6.2832,d=sqrt(h2),w_=(fract(h2*91.7+.31)-.5)*2.;if(up<.5){c.xz+=(vec2(-.6,-.8)*(w_*(1.3+.3*l)-.25)+vec2(.8,-.6)*((h2-.35)*.9+.75*l*h1))*(1.-.55*min(fM.z*3.,1.));d=abs(w_);}else c.xz+=vec2(cos(an),sin(an))*d*(.75+.55*l)+vec2(.8,-.6)*l*1.1;c.xz+=mv;c.y+=.05+(.95-.55*d)*sin(l*2.3)*(.5+.6*s)*(1.+.4*pf);c+=gust(c)*1.;r=q.w*(.55+.75*l)*(1.+.3*pf);al=smoothstep(0.,.18,l)*(1.-l)*2.;}
 else{l=fract(time*(.10+.05*s)+s*5.);vec2 e=normalize(q.xz-o.xz+1e-3),g=normalize(e+vec2(.55,-.10)*(.4+l));c.xz=o.xz+e*.8+g*(l*(4.2+2.2*s))*(1.+.25*pf)+vec2(sin(time*.5+s*30.),cos(time*.43+s*17.))*.25;c.y=o.y+.18+.30*l+.10*sin(time*.6+s*11.);c+=gust(c)*2.6;r=q.w*(.55+.75*l);al=sin(min(l*1.25,1.)*3.1416)*.95*(1.+.8*max(pf,0.));sc=vec2(1.35,.42);}
 vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
 if(k.x<.5){vec2 y2=vec2(dot(ax,X),dot(ax,Y));float y1=length(y2);y2=y1>.02?y2/y1:vec2(1.,0.);sc=mix(vec2(1.05),sc,smoothstep(.1,.8,y1));vec3 X_=X*y2.x+Y*y2.y;Y=Y*y2.x-X*y2.y;X=X_;}
 if(k.x>.5&&k.x<1.5){vec2 y2=vec2(dot(ax,X),dot(ax,Y));y2=y2/max(length(y2),.05)*max(length(y2),.35);Y=X*y2.x+Y*y2.y;X=normalize(cross(Y,normalize(cameraPosition-c)));}
 P=c+(X*position.x*sc.x+Y*position.y*sc.y)*r;float vis=sun1(P);vec3 D=normalize(P-cameraPosition);float fw=pow(max(dot(D,sd),0.),4.);
 C=(k.x>.5&&k.x<1.5||k.x>2.5?vec3(.42,.51,.59):vec3(.36,.45,.54))+scol*vis*(.13+.36*fw);Vs=vis;Dv=P-cameraPosition;vec3 f0=air(vec3(0.),P);Fg=vec4(f0,1.-(air(vec3(1.),P).g-f0.g));
 bool mist=k.x<.5||k.x>1.5&&k.x<2.5;A=vec4(al*(mist?smoothstep(2.2,7.,distance(cameraPosition,c)):smoothstep(1.2,4.,distance(cameraPosition,c))),s,l,k.x);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 // 거의 비치지 않는 판과 눈앞의 판은 접어서 칠하지 않는다
 if(A.x<(mist?.06:.02))gl_Position=vec4(2.,2.,2.,1.);}`;
const SPRAYP=`precision highp float;uniform sampler2D fo,ft,fr;uniform float time,rise;uniform vec3 sd,scol;uniform vec4 fM;varying vec2 T;varying vec3 P,C,Dv;varying vec4 A,Fg;varying float Vs;
void main(){float r=dot(T,T);if(r>(A.w<.5||A.w>1.5&&A.w<2.5?.76:1.))discard;float k=1.-r,a,n;k*=k;   // 안개는 테두리가 비어 있으니 무늬를 읽기 전에 버린다
 float wy=distance(P.xz,vec2(168.6,-69.2))<5.2&&P.y>35.?35.62:25.66;if(P.y<wy)discard;
 n=0.;if(A.w>.5&&A.w<1.5){vec4 t=texture2D(ft,vec2(T.x*(1.15-.35*T.y)*.13+A.y*7.3,-T.y*.055+A.y*3.1));n=t.r*.45+t.g*.55;vec4 g=texture2D(fo,T*.17+A.y*vec2(5.1,2.3));a=k*smoothstep(.30+.40*A.z,.95+.30*A.z,n*.8+g.b*.55+.30*k)*A.x*.62;}
 else if(A.w>2.5){vec4 t=texture2D(fo,T*.15+A.y*vec2(6.1,4.3)+A.z*vec2(0.,-.05));n=t.b*.55+t.a*.45;n+=(t.r-.5)*.16;a=k*smoothstep(.34+.30*A.z,.68+.25*A.z,n+.30*k)*A.x*.72;}
 else{ // 안개의 결은 판이 아니라 공기에 붙어 있다. 이웃한 판들이 한 무늬를 나눠 읽어 둥근 덩이로 보이지 않고, 한 장의 얇은 막이 바람에 끌려 풀어진다
  vec2 q=vec2(dot(P.xz,vec2(.86,.51))-time*.62,P.y*1.15-dot(P.xz,vec2(.10,-.17))-time*.24);vec4 t=texture2D(fo,q*vec2(.044,.105)+A.y*vec2(.05,.09)),t2=texture2D(fo,(q-vec2(time*.35,0.))*vec2(.095,.26)+(t.ba-.5)*.22+A.y*.11);
  n=t.b*.50+t2.b*.28+t2.a*.22;float ev=max(1.-sqrt(r)*1.066,0.);ev*=ev*(3.-2.*ev);a=ev*smoothstep(.27,.80,n+.16*ev-.04)*A.x*(A.w>1.5?.32:.46)*mix(1.,.42,smoothstep(.5,6.,P.y-wy));
  // 바위에 닿는 데서는 옅어져 잘린 금이 서지 않는다
  vec2 e=P.xz-vec2(172.35,-71.95);float wl=texture2D(fr,vec2(dot(e,vec2(-.6,-.8))/24.+.5,(P.y-25.)/25.)).r*16.-12.;a*=smoothstep(-.05,.85,dot(e,vec2(.8,-.6))-wl);}
 a*=smoothstep(.0,A.w>.5?.22:.9,P.y-wy);if(a<.003)discard;
 vec3 c=C;float ct=-dot(Dv,sd)*inversesqrt(dot(Dv,Dv));
 // 무지개: 해를 등지고 약 42도. 물방울이 고르지 않아 색이 서로 번지고 옅다
 if(A.w<.5&&ct>.57&&ct<.79){float th=degrees(acos(ct));vec3 e=(vec3(th)-vec3(42.3,41.4,40.4))/vec3(.95,.90,1.);vec3 bow=exp(-e*e)+.10*smoothstep(41.,34.,th)*smoothstep(30.,38.,th);e=(vec3(th)-vec3(50.3,51.6,53.))/1.4;bow+=.16*exp(-e*e);
  c+=scol*Vs*bow*(BOWK*smoothstep(.35,.85,n)*(1.+.5*clamp(max(fM.x,fM.y),0.,1.3)));}
 gl_FragColor=vec4(c*(1.-Fg.a)+Fg.rgb,min(a,.8)*rise);}`.replace('BOWK','.19');
// ---------- 물방울. 나는 쪽으로 늘어난 짧은 획이다. v.w>0 은 떨어진 자리에서 튀는 것, v.w<0 은 젖은 바위 턱에서 맺혔다 떨어지는 것(v.x = 떨어지는 높이)
const DROPV=`attribute vec4 o,v;varying vec2 T;varying vec3 C;varying float A;uniform float px;uniform vec4 fM,fL,fw[32];
void main(){T=position.xy;vec3 c=o.xyz,u;float w,t,a=1.;
 if(o.w>.5){ // 폭포 가장자리에서 떨어져 나온 물방울과 물 조각. v=(옆자리 m, 앞으로, 굵기, 때)
  bool up=o.w<1.5;float Tl=up?1.72:1.42,n=time/Tl+v.w,id=floor(n),h=fract(sin(mod(id,97.)*12.99+v.w*78.2)*43758.5);t=(n-id)*Tl;vec3 D=up?vec3(.821,0.,-.571):vec3(.8,0.,-.6),S=vec3(D.z,0.,-D.x);float k_=min(t*8.3333,14.99);vec4 fq=fw[(up?0:16)+int(k_)];
  c+=D*((up?1.35:1.15)*t+v.y*(.3+t)+fq.y)+S*(v.x*(.8+.5*t)+(h-.5)*.7*t+fq.x);c.y-=4.9*t*t;u=D*1.2+S*(h-.5)*.7-vec3(0.,9.8*t+.3,0.);a=smoothstep(.32,.85,t)*(.30+.45*h)*smoothstep(3.,7.,distance(cameraPosition,c));w=(.006+.015*v.z*v.z)*(.6+.8*h);}
 else if(v.w>0.){float Tl=v.y*.2039;t=fract(time/(Tl+.25)+v.w)*(Tl+.25);a=step(t,Tl)*(1.-t/Tl*.4)*(o.y<30.?1.-.5*fM.z:1.);if(o.y<30.)c.xz+=(fL.xy-vec2(174.2,-73.4))*min(fM.z*3.,1.);u=vec3(v.x,v.y-9.8*t,v.z);c+=v.xyz*t-vec3(0.,4.9*t*t,0.);w=(.0035+.0075*fract(v.w*17.))*(1.-o.w*1.7);}
 else{float s=-v.w,Tf=sqrt(v.x*.2041),Tl=Tf+.28+s*s*1.5,n=time/Tl+s*31.;t=fract(n)*Tl-(Tl-Tf);float h=fract(sin(floor(n)*7.13+s*91.)*4375.5);c.xz+=(vec2(h,fract(h*31.7))-.5)*.14;c+=gust(c)*.25*max(t,0.);
  if(t<0.){w=.010*smoothstep(-.35,0.,t);u=vec3(0.,-.5,0.);c.y-=w;}else{c.y-=4.9*t*t;u=vec3(0.,-9.8*t-.5,0.);w=.0042+.0026*h;}}
 float d=distance(cameraPosition,c),mn=.62*d/px*1.3;{float q=min(1.,w/mn*1.15);a*=q*sqrt(q);}w=max(w,mn);vec3 V=(cameraPosition-c)/d;a*=smoothstep(.6,2.6,d);float l=length(u),L=l*(o.w>.5?.017:.007)+w;u/=max(l,1e-3);vec3 X=cross(u,V);X/=max(length(X),.08);
 vec3 p=c+X*position.x*w+u*position.y*L;C=(vec3(.42,.52,.60)+scol*sun1(c)*(.20+.45*pow(max(dot(-V,sd),0.),3.)));A=a;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(a<.02)gl_Position=vec4(2.,2.,2.,1.);}`;
// 젖은 바위 턱 가운데 물이 맺혀 떨어질 만한 곳. 모형에서 골라 5 cm 단위로 적었다(x-163, 남-62, 높이-25, 떨어지는 높이)
const LEDGE='5m4r5t285x4y5l2o4269631r655i301e595e5j1v4b465b4x515u5g1v5q5d4n1m5i4b62205p5a5t164q655s276q5d221b3a993l387a5d1o117q4x22194a6951197a4x2z1a2y6l601e8i4x1o0y6h522w0u5i6l2916565t4t186l5e1l0u7h4y1p0w556i3l125i65350v4q35640t824x1h0r8y4x1i0w4l665d0q5y4x3l0l3l6e600n5a2r5g0u9a4h230s7x4a2v0s7m4l2u0p3i5j620l5h424s0p5p5i3o0o2t5m5y0o6y5d1a0j5i33560k5i9j260k694i3k0h5a752j0m854q220g725p0s0e3m6h5e0i4q753r0i496e4c0k5t72170i4e475r0g8u4h220j5h5y3l0g592u600k6q4l390f4a7x3l0h5m7h170h5p4e3z0e';
// oct = 둥근 안개는 팔각형으로 그려 빈 모서리를 칠하지 않는다(넓이 17% 줄어듦)
const quad=(a,n,oct)=>{const g=new THREE.InstancedBufferGeometry(),p=[],x=[];if(oct){for(let i=0;i<8;i++){const t=(i+.5)*Math.PI/4;p.push(Math.cos(t)*1.0824,Math.sin(t)*1.0824,0);if(i>1)x.push(0,i-1,i)}}else{p.push(-1,-1,0,1,-1,0,1,1,0,-1,1,0);x.push(0,1,2,0,2,3)}g.setIndex(x);g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));for(const k in a)g.setAttribute(k,new THREE.InstancedBufferAttribute(new Float32Array(a[k]),4));g.instanceCount=n;return g};
// ---------- 젖은 바위. 어둡고 진해지며, 가는 물길만 아래로 흐르며 반짝인다. real.js 의 solid 가 a(색), b(잔 법선), n, ww(젖은 정도)를 넘긴다
export const WET=`float n5=0.;{float dw=distance(P.xz,vec2(174.2,-73.4));n5=smoothstep(9.5,5.2,dw+(h3-.5)*3.)*smoothstep(35.,31.,P.y);n5=max(n5,smoothstep(6.,3.2,distance(P.xz,vec2(168.2,-68.4))+(h3-.5)*2.)*smoothstep(41.,38.,P.y)*step(34.,P.y));
#if KIND==1
 // 흙 비탈의 가파른 면: 흘러내린 물길 자국과 잔돌로 결을 세운다
 float sf_=smoothstep(.80,.45,n.y),nd_=smoothstep(22.,5.,dist)*sf_;if(nd_>.01){float c_=w.x>w.z?P.z:P.x,g1=tex1(wn,vec2(c_*.42,P.y*.045)).b,g2=tex1(sn,vec2(c_,P.y*.55)*1.35).z,g3=tex1(rn,vec2(c_,P.y)*2.6).z;a*=mix(1.,(.42+1.05*smoothstep(.30,.68,g1*.55+g3*.45))*(.60+.80*g2),nd_);vec3 t_=normalize(vec3(n.z,0.,-n.x)+1e-4);b=normalize(b+t_*(g1-.5)*1.3*nd_+vec3(0.,1.,0.)*(g2-.5)*.9*nd_);cav*=mix(1.,.55+.75*smoothstep(.28,.55,g2),nd_);}
#endif
 ww=max(ww,(1.-mm*.6)*n5);float l_=dot(a,vec3(.3333));{float q_=mix(1.,min(1.,.115/max(l_,.01)),smoothstep(.1,.6,ww));a*=q_;l_*=q_;}   // 물에 젖으면 희게 붙은 지의류가 묻힌다
 a=mix(a,max(mix(vec3(l_),a,1.55),0.)*vec3(.30,.315,.335),ww);}`;
export const WETSH=`vec3 bw=b;float rv=0.,st_=1.-smoothstep(.45,.90,n.y),flm=0.,thr=0.;if(ww>.02){
 // 물길: 가로로 좁고 세로로 긴 무늬가 벽을 타고 내려온다. 기울기는 가로로만 주어 반짝임이 세로로 선다
 float hc=w.x>w.z?P.z:P.x,md=tex1(wn,vec2(hc*.11,P.y*.05)).b-.5;vec3 r1=tex1(wn,vec2(hc*1.15+md*.35,P.y*.075+time*.062)).xyz;
 rv=smoothstep(.58,.82,r1.z+md*.5)*st_*smoothstep(18.,6.,dist)*smoothstep(.35,.9,ww);vec3 T_=normalize(vec3(n.z,0.,-n.x)+1e-4);
 // 물보라가 늘 닿는 데는 얇은 물막이 덮는다. 막의 두께가 물결지며 내려가고(1.4 m/s), 굵은 데는 희게 뜬 실가닥이 보인다
 float nf=n5*st_*(1.-mm*.8)*smoothstep(13.,3.5,dist);vec2 tx=vec2(0.);if(nf>.01){vec3 r2=tex1(wn,vec2(hc*.62+md*.5,P.y*.10+time*.14)).xyz,r3=tex1(wn,vec2(hc*2.7+md*.9,P.y*.085+time*.13)).xyz;
  flm=nf*smoothstep(.34,.60,r2.z*.6+r3.z*.4+md*.4);thr=nf*smoothstep(.56,.84,r3.z*.62+r2.z*.38+md*.35)*smoothstep(.75,.45,n.y);tx=vec2(r3.x-.5+(r2.x-.5)*.6,r3.y-.5+(r2.y-.5)*.8)*flm;}
 bw=normalize(mix(b,normalize(n+(b-n)*mix(.35,.12,flm)+T_*((r1.x-.5)*.55+tx.x*.55)+vec3(0.,1.,0.)*tx.y*.35),ww));}
 vec3 R=reflect(-V,bw);float fr=.03+.97*pw5(max(1.-max(dot(V,bw),0.),0.)),oc=clamp(dot(irr,vec3(.4))*1.5,0.,1.);vec3 sk=skyc(normalize(vec3(R.x,abs(R.y)*.9+.05,R.z)));sk=mix(irr*.30,sk,smoothstep(-.05,.45,R.y)*oc);
 col+=sk*min(fr+.035*flm,.45)*(.05+ww*(.24+.36*rv+.36*flm))*(1.-mm*.6);
 col=mix(col,(S*(.10+.16*nl)+irr*1.5)*vec3(.80,.93,1.),thr*.07);
 vec3 hv=normalize(V+sd);float hd=max(dot(bw,hv),0.),sf_=smoothstep(0.,.1,dot(n,sd));
 col+=S*sf_*(1.-mm*.7)*(pow(max(dot(b,hv),0.),14.)*.0132*(1.-ww*.5)+ww*(pow(hd,16.)*.014+pow(hd,60.)*(rv*.09+flm*.045)));
`;
const dropM=(U,COM,o,v)=>new THREE.Mesh(quad({o,v},o.length/4),new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:COM+DROPV,fragmentShader:`precision highp float;uniform float rise;varying vec2 T;varying vec3 C;varying float A;void main(){float d=dot(T,T);if(d>1.)discard;gl_FragColor=vec4(C,A*(1.-d*d)*.72*rise);}`}));
// 작은 폭포가 떨어진 자리에서 튀는 물방울. c = 자리(three 좌표), n = 수, k = 튀는 세기
export function splash({U,COM},c,n,k=1,w=.12){U.rise??={value:1};const r=seed(23),o=[],v=[],R=(a,b)=>a+(b-a)*r();for(let i=0;i<n;i++){const a=R(0,6.283),q=R(.15,1);o.push(c[0]+R(-w,w),c[1],c[2]+R(-w,w),0);v.push(Math.cos(a)*q*k,R(.7,2.6)*k,Math.sin(a)*q*k,r()*.98+.01)}const m=dropM(U,COM,o,v);m.geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(...c),1.2);m.renderOrder=4;m.layers.set(1);m.userData.mk='물방울';return m}
// 여울의 바위 뒤와 턱에서 가끔 튀는 물방울. J = [자리 셋, 물살 둘]. 물살을 따라 앞으로 튄다
export function spatter({U,COM},J){U.rise??={value:1};const r=seed(41),o=[],v=[],R=(a,b)=>a+(b-a)*r();for(const c of J)for(let i=0;i<11;i++){const a=R(0,6.283),q=R(.1,.55);o.push(c[0]+R(-.35,.35),c[1],c[2]+R(-.35,.35),.3);v.push(Math.cos(a)*q+c[3]*R(.2,.7),R(.7,1.9),Math.sin(a)*q+c[4]*R(.2,.7),r()*.98+.01)}const m=dropM(U,COM,o,v),b=new THREE.Box3().setFromPoints(J.map(c=>new THREE.Vector3(c[0],c[1],c[2])));m.geometry.boundingSphere=b.getBoundingSphere(new THREE.Sphere());m.geometry.boundingSphere.radius+=1;m.renderOrder=4;m.layers.set(1);m.userData.mk='물방울';return m}
// 폭포 쪽에서 본 바위 앞면의 자리. 가로 24 m, 높이 25~50 m 를 80칸씩 나눠 가장 앞에 나온 바위까지의 거리를 적는다(-12~4 m)
export function* wallMap(gs){const M=80,d=new Uint8Array(M*M),put=(x,y,z)=>{const e=x-172.35,f=z+71.95,k=.8*e-.6*f,i=(( -.6*e-.8*f)/24+.5)*M|0,j=(y-25)/25*M|0;if(i<0||j<0||i>=M||j>=M||k<-12||k>(y>35.7?-3.6:2.6))return;const v=(k+12)*15.94|0,q=j*M+i;if(v>d[q])d[q]=v};
 for(const g of gs){const p=g.attributes.position,I=g.index,n=I?I.count:p.count,X=[0,0,0],Y=[0,0,0],Z=[0,0,0];yield;for(let t=0;t<n;t+=3){if(t%6000===0)yield;let ok=0;for(let c=0;c<3;c++){const v=I?I.getX(t+c):t+c;X[c]=p.getX(v);Y[c]=p.getY(v);Z[c]=p.getZ(v);if(X[c]>158&&X[c]<186&&Z[c]<-56&&Z[c]>-90&&Y[c]>24&&Y[c]<51)ok=1}if(!ok)continue;
  const L=Math.max(Math.abs(X[0]-X[1])+Math.abs(Y[0]-Y[1])+Math.abs(Z[0]-Z[1]),Math.abs(X[0]-X[2])+Math.abs(Y[0]-Y[2])+Math.abs(Z[0]-Z[2])),m=Math.min(24,Math.ceil(L/.3));for(let a=0;a<=m;a++)for(let b=0;b<=m-a;b++){const u=a/m,v=b/m,w=1-u-v;put(X[0]*w+X[1]*u+X[2]*v,Y[0]*w+Y[1]*u+Y[2]*v,Z[0]*w+Z[1]*u+Z[2]*v)}}}
 const t=new THREE.DataTexture(d,M,M,THREE.RedFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return t}
export function* make({U,COM,IR,H,rocks=[]}){const[ft,fo]=maps(),fr=yield* wallMap(rocks);U.rise={value:NOW?1:0};let t0=-1;U.fr={value:fr};U.ft={value:ft};U.fo={value:fo};const FR='flat varying vec2 Wd;';
 const mat=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:COM+FALLV.replace('IRM',IR),fragmentShader:FALLP});
 const r=seed(17),R=(a,b)=>a+(b-a)*r(),q=[],k=[];
 // 피어오르는 안개는 전보다 수를 줄이고 넓은 것을 작게 했다. 겹쳐 칠하는 넓이가 비용이다
 for(let i=0;i<34;i++){const up=i>=22,c=up?[168.4,35.8,-68.3]:[174.6,25.9,-73.7],d=up?R(.1,2.4):R(.2,4.2),a=R(0,6.283);q.push(c[0]+d*Math.cos(a),c[1]+(up?R(0,2):R(0,3.2)*(1-d/6.5)),c[2]+d*Math.sin(a),up?R(1.1,2.2):R(1.4,3.));k.push(0,r(),up?1:0,0)}
 for(let i=0;i<5;i++){q.push(R(169,182),R(27.5,34),-R(69,79),R(3.5,5));k.push(0,r(),0,0)}
 for(let i=0;i<66;i++){const up=i>=40;q.push(up?168.05:174.25,up?35.62:25.68,up?-68.05:-73.45,R(.18,.42));k.push(1,r(),up?1:0,0)}
 for(let i=0;i<44;i++){const up=i>=30;q.push(up?168.05:174.25,up?35.62:25.68,up?-68.05:-73.45,R(.45,.85));k.push(3,r(),up?1:0,0)}
 for(let i=0;i<14;i++){const a=R(0,6.283);q.push(174.6+Math.cos(a),25.9,-73.7+Math.sin(a),R(1.,1.7));k.push(2,r(),0,0)}
 const spray=new THREE.Mesh(quad({q,k},q.length/4,1),new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:COM+SPRAYV,fragmentShader:SPRAYP}));spray.frustumCulled=false;spray.renderOrder=3;spray.layers.set(1);
 const o=[],v=[];for(let i=0;i<420;i++){const up=i>=270,c=up?[168.1,35.66,-68.1]:[174.3,25.72,-73.5],a=R(0,6.283),w=R(.5,2.8),b=up?0:R(-1.6,1.1),n=up?R(0,2.4):R(0,1.1);o.push(c[0]+(up?R(-.9,.9):R(-.5,.5)-.6*b),c[1],c[2]+(up?R(-.9,.9):R(-.5,.5)-.8*b),0);v.push(Math.cos(a)*w*.6+.8*n-.3*b,R(1.6,up?5.6:4.8),Math.sin(a)*w*.6-.6*n-.4*b,r()*.98+.01)}
 for(let i=0;i<LEDGE.length;i+=8){const n=j=>parseInt(LEDGE.substr(i+j,2),36)/20;for(let j=0;j<3;j++){o.push(163+n(0)+R(-.12,.12),25+n(4),-(62+n(2))+R(-.12,.12),0);v.push(n(6),0,0,-(r()*.98+.01))}}
 for(let i=0;i<300;i++){const up=i<120,F=FALLS[up?0:1],q=r()<.7?(r()<.5?-1:1)*(F.w[0]*.5+R(-.25,.35)):R(-1,1)*F.w[0]*.5;o.push(F.p[0],F.p[1],F.p[2],up?1:2);v.push(q,R(.1,.6),r(),r()*37)}
 const drops=dropM(U,COM,o,v);drops.frustumCulled=false;drops.renderOrder=4;drops.layers.set(1);spray.userData.mk='물보라';spray.userData.role='spray';drops.userData.mk='물방울';drops.userData.role='drops';
 // 바람에 날리는 물은 폭포가 밀렸을 때만 그린다
 const h=[];for(let i=0;i<760;i++)h.push(r(),r(),r(),i<200?0:1);for(let i=0;i<34;i++)h.push(r(),r(),r(),i<9?2:3);
 const blow=new THREE.Mesh(quad({h},h.length/4),new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:COM+BLOWV,fragmentShader:BLOWP}));blow.frustumCulled=false;blow.renderOrder=3;blow.layers.set(1);blow.visible=false;blow.userData.mk='날리는 물';blow.userData.role='blow';
 return{mat,spray,drops,blow,own:[ft,fo,fr],tick(){if(U.rise.value<1){const t=U.time.value;if(t0<0)for(let o=spray.parent;;o=o.parent){if(!o){return}if(!o.visible)return;if(o.isScene)break}if(t0<0)t0=t;const k=Math.min(1,Math.max(0,(t-t0)/2.2));U.rise.value=k*k*(3-2*k)}let k=0;for(const w of U.fw.value)k=Math.max(k,Math.abs(w.x),Math.abs(w.y)*.4,w.z*.35);blow.visible=k>.2}}}
