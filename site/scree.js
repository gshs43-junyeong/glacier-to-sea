// 길가의 깎인 비탈을 진짜 형상으로 덮는다: 벼랑에서 이어지는 현무암 기둥이 비탈을 내려오며 낮아지고 기울다가 부러져, 큰 덩이와 잔 조각으로 흩어진다. 틈은 흙과 이끼 턱이 메운다.
// 구역이 풀린 직후에 한 번 만든다(숲, 유적). 땅의 삼각형에서 높이와 구운 하늘빛과 땅 색을 떠 쓰고 해 그림자 그림에도 찍는다. 바위는 한 덩어리(재질 rcol), 흙은 땅 재질 한 덩어리다.
// 기둥의 단면은 크기가 다른 원을 던져 놓고 이웃과 맞닿는 금에서 자른 다각형이라, 큰 기둥과 가는 기둥이 틈 없이 맞물린다.
import {rng} from './act/ruinsgeo.js';
const S=.2,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
// box: 격자 둘레. at(x,y): 그 자리에 기둥을 세우는가. fall(x,y): 0 멀쩡한 벽, 1 다 허물어진 곳. big: 떨어져 나온 큰 덩이(x, y, 눕는 방향, 길이, 반지름, 기운 정도, 토막 수). blk: 비워 둘 자리(돌문 따위)
const PLAN={
 forest:{box:[193,219,90,110],seed:41,mid:100,pm:[1.75,1.6],dim:.88,at:(x,y)=>y<100?x>201.8&&y>93.4&&(x>203.2||y>95.8):x>197.9&&y<106.5&&x<211,fall:(x,y)=>y<100?ss(203,212,x):ss(200,208,x)*.9,
  nose:{at:(x,y)=>x>199.9&&x<203.4&&y>95&&y<98.6,fall:(x,y)=>.30+.55*ss(96.4,98.2,y)},
  big:[[203.0,101.75,.22,1.75,.40,.10,3],[205.2,97.2,.35,1.7,.42,.16,3],[211.1,95.7,-.35,1.7,.46,.2,3],[208.6,101.7,2.8,1.3,.38,.10,2]],blk:()=>false},
 ruins:{box:[295,314,34,57],seed:7,mid:46,wet:16.7,pm:[1.6,1.6],dim:1,at:(x,y)=>y<46?x>300.2&&x<311&&y>37.2:x>298.6&&x<308&&y<53.6,fall:(x,y)=>y<46?ss(302,309,x):ss(300,307,x),
  big:[[308.3,40.7,.5,1.7,.46,.20,3],[306.4,50.3,2.95,1.45,.36,.05,2]],
  blk:(x,y,r)=>{const a=x-301.2,b=y-47.48,o=a*.965-b*.262,s=a*.262+b*.965;return o<2.1+r&&Math.abs(s)<5.5+r||Math.abs(s)<2.9+r&&o<5}}};
export function* scree(p,tour,stamp){const D=PLAN[p.info.zone];if(!D||!tour)return null;let t_=performance.now(),g;const late=()=>performance.now()-t_>1.5,rest=function*(){if(late()){yield;t_=performance.now()}};
 const[X0,X1,Y0,Y1]=D.box,NX=Math.round((X1-X0)/S),NY=Math.round((Y1-Y0)/S),N=NX*NY,F=v=>new Float32Array(N).fill(v),H=F(-99),RK=F(-99),E=new Float32Array(N*3),KC=new Float32Array(N*4);
 for(const m of p.meshes){const gr=m.mat==='rground',rk=(m.mat==='rrock'||m.mat==='rstone')&&!/_lod|gravel/.test(m.name);if(!gr&&!rk)continue;const s=m.geo.boundingSphere||(m.geo.computeBoundingSphere(),m.geo.boundingSphere);if(Math.hypot(Math.max(0,X0-s.center.x,s.center.x-X1),Math.max(0,Y0+s.center.z,-s.center.z-Y1))>s.radius)continue;
  const P=m.geo.attributes.position.array,I=m.geo.index.array,e=m.geo.attributes.irr.array,kc=m.geo.attributes.col.array,A_=gr?H:RK;yield* rest();
  for(let t=0;t<I.length;t+=3){if(t%192===189)yield* rest();const a=I[t],b=I[t+1],c=I[t+2],x0=(P[a*3]-X0)/S,x1=(P[b*3]-X0)/S,x2=(P[c*3]-X0)/S;if(Math.max(x0,x1,x2)<0||Math.min(x0,x1,x2)>NX)continue;const y0=(-P[a*3+2]-Y0)/S,y1=(-P[b*3+2]-Y0)/S,y2=(-P[c*3+2]-Y0)/S;if(Math.max(y0,y1,y2)<0||Math.min(y0,y1,y2)>NY)continue;const A=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(Math.abs(A)<1e-6)continue;
   for(let j=Math.max(0,Math.ceil(Math.min(y0,y1,y2)));j<=Math.min(NY-1,Math.max(y0,y1,y2));j++)for(let i=Math.max(0,Math.ceil(Math.min(x0,x1,x2)));i<=Math.min(NX-1,Math.max(x0,x1,x2));i++){const u=((i-x0)*(y2-y0)-(x2-x0)*(j-y0))/A,v=((x1-x0)*(j-y0)-(i-x0)*(y1-y0))/A;if(u<-.01||v<-.01||u+v>1.02)continue;const k=j*NX+i,w=1-u-v,z=P[a*3+1]*w+P[b*3+1]*u+P[c*3+1]*v;if(z>A_[k]){A_[k]=z;if(gr){for(let q=0;q<3;q++)E[k*3+q]=(e[a*4+q]*w+e[b*4+q]*u+e[c*4+q]*v)/255;for(let q=0;q<4;q++)KC[k*4+q]=kc[a*4+q]*w+kc[b*4+q]*u+kc[c*4+q]*v}}}}}
 const ci=x=>cl(Math.round((x-X0)/S),0,NX-1),cj=y=>cl(Math.round((y-Y0)/S),0,NY-1),at=(A,x,y)=>A[cj(y)*NX+ci(x)];
 const seg=[];for(let i=1;i<tour.length;i++){const a=tour[i-1],b=tour[i];if(a[0]>X0-4&&a[0]<X1+4&&-a[2]>Y0-4&&-a[2]<Y1+4)seg.push([a[0],-a[2],b[0]-a[0],-b[2]+a[2]])}
 const path=(x,y)=>{let m=9;for(const[a,b,u,v]of seg){const t=cl(((x-a)*u+(y-b)*v)/(u*u+v*v||1));m=Math.min(m,Math.hypot(x-a-u*t,y-b-v*t))}return m};
 const far=seg.filter((_,i)=>i%2===0),blind=(x,y,a,b)=>{for(const q of far)if((q[0]-x)*a+(q[1]-y)*b>-.8)return false;return true},hs=(x,y,k)=>{const s=Math.sin(Math.round(x*9)*12.99+Math.round(y*9)*78.23+k*37.7)*43758.5;return s-Math.floor(s)-.5},wav=(x,y,k)=>Math.sin(x*.83+k*2.1+Math.sin(y*.57+k))*.5+Math.sin(y*.91+k*1.3+Math.sin(x*.47-k))*.5,gm=rng(D.seed),ge=rng(D.seed+5),gn=()=>Math.sqrt(-2*Math.log(g()+1e-9))*Math.cos(6.28318*g());
 // 비탈의 아래쪽 방향과, 둘레 r m 안의 가장 높은 땅과 낮은 땅
 const down=(x,y,r=.7)=>{const a=at(H,x-r,y)-at(H,x+r,y),b=at(H,x,y-r)-at(H,x,y+r),l=Math.hypot(a,b)||1;return[a/l,b/l,l/(2*r)]},span=(x,y,r)=>{let u=-99,l=99;for(let a=0;a<10;a++){const h=at(H,x+Math.cos(a*.6283)*r,y+Math.sin(a*.6283)*r);if(h>-50){u=Math.max(u,h);l=Math.min(l,h)}}return[u,l]};
 // ---------- 기둥 자리: 큰 것부터 던져 놓는다
 g=gm;const C=[];for(const[r,n]of[[.62,300],[.46,1500],[.31,2400]])for(let q=0;q<n;q++){if(q%16===0)yield* rest();const x=X0+1+(X1-X0-2)*g(),y=Y0+1+(Y1-Y0-2)*g(),r_=r*(.88+.24*g());if(!D.at(x,y)||D.blk(x,y,r_)||path(x,y)<(y<D.mid?D.pm[0]:D.pm[1])+r_||D.big.some(b=>Math.hypot(b[0]-x,b[1]-y)<r_+b[3]*.42))continue;const h=at(H,x,y);if(h<-50||h<D.wet||at(RK,x,y)>h+.5)continue;
  const[up,lo]=span(x,y,1.25);if(up-h<.42||up-lo<1.25)continue;if(C.some(c=>Math.hypot(c.x-x,c.y-y)<(c.r+r_)*.76))continue;const f=D.fall(x,y);if(f>.55&&g()<(f-.55)*.8)continue;C.push({x,y,r:r_,h,up,f})}
 // 벽 끝에 흙이 매끈하게 드러난 코(nose): 나무 밑동처럼 보이므로 부러진 기둥을 더 세워 윤곽을 끊는다. 난수를 따로 써서 다른 기둥은 그대로 둔다
 if(D.nose){g=ge;for(const[r,n]of[[.50,300],[.36,500],[.25,700]])for(let q=0;q<n;q++){if(q%16===0)yield* rest();const x=199+5*g(),y=94.5+5*g(),r_=r*(.85+.3*g()),h=at(H,x,y);if(!D.nose.at(x,y)||path(x,y)<D.pm[0]-.15+r_||at(RK,x,y)>h+.5)continue;const[up,lo]=span(x,y,1.25);if(up-lo<1.1||C.some(c=>Math.hypot(c.x-x,c.y-y)<(c.r+r_)*.76))continue;C.push({x,y,r:r_,h,up,f:D.nose.fall(x,y),e:1})}}
 C.sort((a,b)=>path(a.x,a.y)-path(b.x,b.y));   // 길에서 가까운 것부터 그려, 뒤에 가린 기둥은 색을 셈하지 않게 한다
 for(const c of C){g=c.e?ge:gm;const d=down(c.x,c.y),w=wav(c.x*1.4,c.y*1.4,1),k=(.52+.48*g()+.12*w)*(1-c.f*(.35+.35*g()));c.zt=c.h+Math.min(c.up-c.h,3.2)*cl(k,.14,1.04)+.10;const t=(.02+.06*Math.max(0,w)+c.f*(.06+.24*g()*g()))*(1+.6*g());c.t=[d[0]*t+.035*gn()*(1+c.f)+.05*wav(c.x,c.y,4)*(1+c.f),d[1]*t+.035*gn()*(1+c.f)+.05*wav(c.x,c.y,7)*(1+c.f)];c.d=d;c.low=c.zt-at(H,c.x+d[0]*(c.r+.4),c.y+d[1]*(c.r+.4))<.75;c.moss=g()<.42+.3*c.f;}
 for(const c of C){if(c.low){c.Q=[];continue}
  // 단면: 여덟모에서 시작해 이웃과의 금마다 자른다
  let Q=Array.from({length:7},(_,i)=>{const a=(i+.35*hs(c.x,c.y,i))*.8976+c.x*7;return[c.x+Math.cos(a)*c.r*1.3,c.y+Math.sin(a)*c.r*1.3,-1]});for(let o=0;o<C.length;o++){const b=C[o],e=Math.hypot(b.x-c.x,b.y-c.y);if(b===c||b.low||b.e&&!c.e||e>(b.r+c.r)*1.3)continue;const nx=(b.x-c.x)/e,ny=(b.y-c.y)/e,m=(e*e+c.r*c.r-b.r*b.r)/(2*e),R=[];for(let i=0;i<Q.length;i++){const p=Q[i],q=Q[(i+1)%Q.length],dp=(p[0]-c.x)*nx+(p[1]-c.y)*ny-m,dq=(q[0]-c.x)*nx+(q[1]-c.y)*ny-m;if(dp<=0)R.push(p);if(dp<=0!==dq<=0){const t=dp/(dp-dq);R.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,dp<=0?o:p[2]])}}Q=R}
  // 아주 짧은 변은 합친다
  Q=Q.filter((q,i)=>{const n=Q[(i+1)%Q.length];return Math.hypot(n[0]-q[0],n[1]-q[1])>.10});c.Q=Q;yield* rest()}
 // ---------- 기둥이 덮은 자리(T: 윗면 높이)와 거기서 번진 흙
 const T=F(-99),MK=F(0);const paint=(poly,z,x,y)=>{let r=0;for(const q of poly)r=Math.max(r,Math.hypot(q[0]-x,q[1]-y));for(let j=cj(y-r);j<=cj(y+r);j++)for(let i=ci(x-r);i<=ci(x+r);i++){const u=X0+i*S,v=Y0+j*S;let ok=true;for(let k=0;k<poly.length&&ok;k++){const a=poly[k],b=poly[(k+1)%poly.length];if((b[0]-a[0])*(v-a[1])-(b[1]-a[1])*(u-a[0])<-.02)ok=false}if(ok)T[j*NX+i]=Math.max(T[j*NX+i],z(u,v))}};
 for(const c of C){if(c.low||c.e||c.Q.length<3)continue;paint(c.Q,()=>c.zt,c.x,c.y);yield* rest()}
 // 번지기: 둘레 .7 m 를 고르게 섞는다. z 가 참이면 빈 칸을 빼고 센다
 const blur=function*(A,z){const W=[];for(let k=-6;k<=6;k++)W.push(Math.exp(-k*k/11));const run=function*(A,dx){const B=new Float32Array(N);for(let j=0;j<NY;j++){yield* rest();for(let i=0;i<NX;i++){let v=0,s=0;for(let k=-6;k<=6;k++){const a=A[dx?j*NX+cl(i+k,0,NX-1):cl(j+k,0,NY-1)*NX+i];if(z&&a<-50)continue;v+=W[k+6]*a;s+=W[k+6]}B[j*NX+i]=s?v/s:-99}}return B};return yield* run(yield* run(A,1),0)};
 for(let i=0;i<N;i++)MK[i]=T[i]>-50?1:0;MK.set(yield* blur(MK));
 // 흙: 비탈 아래로 갈수록 두껍게 고였다가 얇아진다. 길에서 1.2 m 안에는 얹지 않는다
 const SO=F(-99),HB=yield* blur(H,1);for(let j=0;j<NY;j++){yield* rest();for(let i=0;i<NX;i++){const k=j*NX+i,x=X0+i*S,y=Y0+j*S;if(H[k]<-50||MK[k]<.02)continue;const w=.5+.5*wav(x*1.9,y*1.9,3),d=D.blk(x,y,-.1)?0:1;SO[k]=H[k]+(ss(.08,.55,MK[k])*(.22+.50*w+cl(HB[k]-H[k],0,1.1)*1.15)*ss(1.15,2.2,path(x,y))*d-.10)}}
 // 벽의 층이 비쳐 천막처럼 솟는 데를 둥글린다
 {const B=yield* blur(SO,1);for(let k=0;k<N;k++)if(SO[k]>-50){const w=ss(1.5,2.3,path(X0+(k%NX)*S,Y0+((k/NX)|0)*S))*.85;SO[k]=Math.max(H[k]-.10,SO[k]+(B[k]-SO[k])*w)}yield;t_=performance.now()}
 const base=(x,y)=>Math.max(at(H,x,y),at(SO,x,y));
 // ---------- 형상 쌓기
 const pos=[],nor=[],col=[],irr=[],idx=[];let own=.5,wet=0;
 const V=(x,y,z,a,b,c,k,tn,top)=>{const l=Math.hypot(a,b,c)||1,gd=base(x,y),q=cl(1-(z-gd)/1.5),ms=cl(Math.min(.62,Math.max(0,(c/l-.3)*.9))*(top?own*1.35+.15:.8)+q*.40+hs(x,y,z)*.22);pos.push(x,z,-y);nor.push(a/l*127,c/l*127,-b/l*127,0);col.push(wet*255,ms*255,cl(tn)*255,k*255);
  const o=(cj(y+b/l*.7)*NX+ci(x+a/l*.7))*3,f=(top?1.04:.74+.26*cl((z-gd)/1.6))*(k<.5?.86:1)*(y<D.mid&&!top?D.dim:1);for(let i=0;i<3;i++)irr.push(cl(Math.max(.22,E[o+i])*f)*255);irr.push(0);return pos.length/3-1};
 // 다각기둥 하나. poly 는 단면(시계 반대 방향), fr(s,t,l) 은 단면 좌표와 길이를 세계로, vn(a,b,c) 는 법선을 세계로 옮긴다. hide(변, 층 아래, 층 위) 가 참이면 그 옆면을 빼고 짓는다
 const parts=[],prism=(poly,L,fr,vn,tn,o)=>{parts.push(pos.length/3);const R=[],n=poly.length,E_=[];for(let k=0;k<n;k++){const a=poly[(k+n-1)%n],b=poly[k],c=poly[(k+1)%n],u=[b[0]-a[0],b[1]-a[1]],v=[c[0]-b[0],c[1]-b[1]],lu=Math.hypot(...u)||1,lv=Math.hypot(...v)||1,q=Math.min(o.bev,lu*.28,lv*.28);R.push([b[0]-u[0]/lu*q,b[1]-u[1]/lu*q,u[1]/lu,-u[0]/lu],[b[0]+v[0]/lv*q,b[1]+v[1]/lv*q,v[1]/lv,-v[0]/lv])}
  const M=R.length;let last=null;for(let d=0;d<L.length-1;d++){const z0=L[d],z1=L[d+1],h=z1-z0,b=Math.min(o.bev*(o.flat?.75:.45),h*.25),sc=o.flat?1:.975+.025*g(),a=o.flat?0:gn()*.018,ox=o.flat?0:gn()*.010,oy=o.flat?0:gn()*.010,ca=Math.cos(a),sa=Math.sin(a),chip=R.map(()=>g()<.10?(.03+.10*g())*o.r*1.8:0),tr=[gn()*.014,gn()*.014],end=d===L.length-2,rings=o.flat?[[z0+b,0,0,1,0],[z1-b,0,0,1,.4]]:end?[[z0-(d?.03:0),.016,-.6,.3,0],[z0+b,0,0,1,0],[z1-b*(1+1.5*g()),0,0,1,.35],[z1,.018,.8,.6,1]]:[[z0-(d?.03:0),.016,-.6,.3,0],[z0+b,0,0,1,0],[z1,0,0,.7,.7]];
   let prev=null;const hid=o.hide?R.map((_,i)=>i%2?o.hide((i-1)/2,z0,z1):false):null;if(hid)for(let i=0;i<M;i+=2)hid[i]=hid[(i+M-1)%M]&&hid[i+1];
   for(const[zz,ins,nz,kk,ck]of rings){const r=R.map((q,i)=>{const w=ins+Math.max(chip[i],chip[(i+M-1)%M]*.6)*ck,X=q[0]*sc,Y=q[1]*sc,s=X*ca-Y*sa+ox-q[2]*w,t=X*sa+Y*ca+oy-q[3]*w,z=zz+(d>0||zz>z0?s*tr[0]+t*tr[1]:0)+(end&&zz===rings[rings.length-1][0]?s*o.tl[0]+t*o.tl[1]:0),v=fr(s,t,z),m=vn(q[2],q[3],nz);return V(...v,...m,kk,tn,false)});
    if(prev)for(let i=0;i<M;i++){if(hid&&hid[i])continue;const j=(i+1)%M;idx.push(prev[i],prev[j],r[j],prev[i],r[j],r[i])}else if(d===0&&o.cap){const m=vn(0,0,-1),c=V(...fr(0,0,zz-.02),...m,.8,tn,true),B=R.map((q,i)=>V(pos[r[i]*3],-pos[r[i]*3+2],pos[r[i]*3+1],...m,.7,tn,true));for(let i=0;i<M;i++)idx.push(B[(i+1)%M],B[i],c)}prev=r}last=prev}
  const zt=L[L.length-1],tp=(k,f)=>last.map((v,i)=>{const q=R[i],x=pos[v*3],y=-pos[v*3+2],z=pos[v*3+1],c=o.c;return V(c[0]+(x-c[0])*k,c[1]+(y-c[1])*k,c[2]+(z-c[2])*k,...vn(-o.tl[0]+f*q[2],-o.tl[1]+f*q[3],1),f?.7:1,tn,true)});o.c=fr(0,0,zt-(o.flat?Math.min(o.bev*.75,(zt-L[L.length-2])*.25):0));
  const c=V(...fr(0,0,zt+.02),...vn(-o.tl[0],-o.tl[1],1),1,tn,true);if(o.flat){const A=tp(.90,.25);for(let i=0;i<M;i++){const j=(i+1)%M,u=last[i],w=last[j];idx.push(u,w,A[j],u,A[j],A[i],A[i],A[j],c)}}else{const A=tp(1,.7),B=tp(.93,0);for(let i=0;i<M;i++){const j=(i+1)%M;idx.push(A[i],A[j],B[j],A[i],B[j],B[i],B[i],B[j],c)}}};
 // 선 기둥: 뿌리에서 위로 갈수록 t 만큼 기운다
 for(const c of C){yield* rest();if(c.Q.length<3)continue;let zb=c.h;for(let e=0;e<c.Q.length;e++){const q=c.Q[e],w=c.Q[(e+1)%c.Q.length];for(const v of[0,.5])for(const m of[.7,1,1.25]){const h=at(H,c.x+(q[0]+(w[0]-q[0])*v-c.x)*m,c.y+(q[1]+(w[1]-q[1])*v-c.y)*m);if(h>-50)zb=Math.min(zb,h)}}zb-=.2;c.zb=zb}
 for(const c of C){yield* rest();if(c.low||c.Q.length<3||c.zt-c.zb<.45)continue;g=c.e?ge:gm;const zb=c.zb,L=[zb],m=(.75+1.1*c.r)*(.7+.7*g());for(let z=zb;z<c.zt-.35;){z+=m*(.45+1.3*g());L.push(Math.min(z,c.zt))}if(L.length===1)L.push(c.zt);else L[L.length-1]=c.zt;
  const poly=c.Q.map(q=>[(q[0]-c.x)*.985,(q[1]-c.y)*.985]),[tx,ty]=c.t,z0=c.h,tn=.45+.16*gn();own=c.moss?1:.25;
  prism(poly,L,(s,t,z)=>[c.x+s+tx*(z-z0),c.y+t+ty*(z-z0),z],(a,b,n)=>[a,b,n-a*tx-b*ty],tn,{bev:.05,r:c.r,tl:c.f>.25&&g()<.35?[gn()*.32-tx,gn()*.32-ty]:[gn()*(.06+.08*c.f)-tx,gn()*(.06+.08*c.f)-ty],hide:(e,a,b)=>{const q=c.Q[e],w=c.Q[(e+1)%c.Q.length],o=q[2]>=0?C[q[2]]:null;if(o&&o.zt>b+.05&&o.zb<a+.2)return true;const x=(q[0]+w[0])/2,y=(q[1]+w[1])/2,l=Math.hypot(x-c.x,y-c.y)||1;if(blind(x,y,(w[1]-q[1]),q[0]-w[0]))return true;return at(H,x+(x-c.x)/l*.22,y+(y-c.y)/l*.22)>b+.12}})}
 g=gm;
 // 누운 것: 양 끝이 닿는 땅에서 축을 잡아 뜨지 않게 하고, 굵기의 셋째쯤을 묻는다
 const lying=(x,y,yaw,len,r,pit,tn,simple,roll=g()*6.28)=>{const cx=Math.cos(yaw)*len*.5,cy=Math.sin(yaw)*len*.5,h0=base(x-cx,y-cy),h1=base(x+cx,y+cy),hm=Math.min(base(x,y),span(x,y,r*.7)[1]+r*.45);if(Math.min(h0,h1,hm)<-50||Math.min(path(x-cx,y-cy),path(x+cx,y+cy))<1.15+r*.7)return;let sl=(h1-h0)/len+pit;sl=cl(sl,-1.1,1.1);const c=Math.min(hm,(h0+h1)/2+.05)+r*(simple?.38:.50)+Math.abs(pit)*len*.22,l=Math.hypot(1,sl),ax=[Math.cos(yaw)/l,Math.sin(yaw)/l,sl/l],e1=[-Math.sin(yaw),Math.cos(yaw),0],e2=[ax[1]*e1[2]-ax[2]*e1[1],ax[2]*e1[0]-ax[0]*e1[2],ax[0]*e1[1]-ax[1]*e1[0]];
  return{c:[x,y,c],ax,e1,e2,len,r,tn,simple,roll}};
 const lay=o=>{const len=o.len,n=5+(g()<.6?1:0),P=Array.from({length:n},(_,i)=>{const a=o.roll+(i+(g()-.5)*.34)*6.2832/n,q=o.r*(.90+.2*g());return[Math.cos(a)*q,Math.sin(a)*q]}),{c,ax,e1,e2}=o,fr=(s,t,l)=>[0,1,2].map(i=>c[i]+e1[i]*s+e2[i]*t+ax[i]*l),vn=(a,b,n)=>[0,1,2].map(i=>e1[i]*a+e2[i]*b+ax[i]*n),L=[-len/2];if(!o.simple)for(let z=-len/2;z<len/2-.4;){z+=(.5+.9*g());if(z<len/2-.3)L.push(z)}L.push(len/2);prism(P,L,fr,vn,o.tn,{bev:o.simple?o.r*.22:.05,r:o.r,flat:o.simple,cap:true,tl:[gn()*(o.jag||.16),gn()*(o.jag||.16)]});
  // 덮은 자리를 적는다(걷기, 식물)
  for(let q=-1;q<=1;q+=.2)for(let w=-1;w<=1;w+=.25){const x=c[0]+ax[0]*q*len/2+e1[0]*w*o.r,y=c[1]+ax[1]*q*len/2+e1[1]*w*o.r,z=c[2]+ax[2]*q*len/2+e2[2]*o.r*.8*Math.sqrt(1-w*w*.8),k=cj(y)*NX+ci(x);T[k]=Math.max(T[k],z)}};
 // 잔 조각: 네 옆면과 윗면뿐인 모난 돌
 const shard=o=>{parts.push(pos.length/3);const{c,ax,e1,e2,len,r,tn}=o,P=[];for(const l of[-1,1])for(const[s,t]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const a=s*r*(.75+.5*g()),b=t*r*(.6+.4*g()),d=l*len*.5*(.75+.5*g());P.push([0,1,2].map(i=>c[i]+e1[i]*a+e2[i]*b+ax[i]*d))}for(const q of[[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[3,2,1,0],[4,5,6,7]]){const[a,b,d]=q.map(k=>P[k]),u=[0,1,2].map(i=>b[i]-a[i]),v=[0,1,2].map(i=>P[q[3]][i]-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];if(n[2]<-.5*Math.hypot(...n))continue;const i=q.map(k=>V(...P[k],...n,.85,tn,true));idx.push(i[0],i[1],i[2],i[0],i[2],i[3])}};
 // 큰 덩이: 기둥 몇 토막이 붙은 채로 떨어져 나온 것
 for(const[x,y,yaw,len,r,pit,n]of D.big){if(path(x,y)<1.2+r)continue;own=.9;for(let i=0;i<n;i++){yield* rest();const w=[0,1.75,.1][i]*r,o=lying(x-Math.sin(yaw)*w,y+Math.cos(yaw)*w,yaw+[0,-.22,.95][i],len*[1,.6,.62][i],r*[1,.86,.78][i],[pit,-pit,.16][i],.45+.12*gn(),false);if(!o)continue;if(i===2)o.c[2]+=r*1.08;o.jag=.20;lay(o)}}
 // 부러진 토막과 잔 조각: 기둥 발치에서 길 쪽으로 갈수록 드물고 작아진다
 const lie=[];for(const[n,r0,r1,l0,l1,gap]of[[20,.24,.36,.8,1.5,1.35],[34,.13,.22,.28,.62,1.15],[60,.05,.12,.10,.24,1.0]]){let k=0;for(let q=0;q<n*40&&k<n;q++){if(q%16===0)yield* rest();const x=X0+1+(X1-X0-2)*g(),y=Y0+1+(Y1-Y0-2)*g(),i=cj(y)*NX+ci(x),r=r0+(r1-r0)*g();if(MK[i]<.05||T[i]>-50||H[i]<-50||RK[i]>H[i]+.2||H[i]<D.wet||path(x,y)<gap+r+(r>.2?.45:0)||D.blk(x,y,r+.2)||g()>.35+.9*ss(.03,.30,MK[i]))continue;if(down(x,y)[2]>(r>.2?.9:1.1)||lie.some(l=>Math.hypot(l[0]-x,l[1]-y)<(l[2]+r)*(r>.2?2.2:1.25)))continue;
   const len=l0+(l1-l0)*g(),d=down(x,y),yaw=r>.2?Math.atan2(d[1],d[0])+(g()<.6?1.57+.5*gn():.5*gn()):g()*6.28,o=lying(x,y,yaw,len,r,r>.2?.22*gn():.35*gn(),.45+.16*gn(),r<.23);if(!o)continue;own=g()<.5?1:.4;r<.121?shard(o):lay(o);lie.push([x,y,r]);k++}}
 for(const c of C)if(c.e&&!c.low&&c.Q.length>2)paint(c.Q,()=>c.zt,c.x,c.y);   // 코의 기둥은 여기서야 적는다. 흙과 떨어진 돌은 전과 같은 자리에 있다
 if(!idx.length)return null;yield;t_=performance.now();
 // ---------- 흙과 이끼 턱: 땅 재질. 가장자리는 땅 밑으로 내려가 끝선이 보이지 않는다
 const sp=[],sn=[],sc=[],si=[],sx=[],id=new Int32Array(N).fill(-1),sz=(i,j)=>{i=cl(i,0,NX-1);j=cl(j,0,NY-1);const k=j*NX+i;return SO[k]>-50?SO[k]:H[k]-.12};
 for(let j=2;j<NY-2;j+=2){yield* rest();for(let i=2;i<NX-2;i+=2){const k=j*NX+i;if(H[k]<-50)continue;const a=sz(i-2,j)-sz(i+2,j),b=sz(i,j-2)-sz(i,j+2),l=Math.hypot(a,b,S*4);id[k]=sp.length/3;sp.push(X0+i*S,sz(i,j),-Y0-j*S);sn.push(a/l*127,S*4/l*127,-b/l*127,0);sc.push(KC[k*4],Math.min(255,KC[k*4+1]+110*ss(.1,.4,MK[k])),KC[k*4+2]*.4,KC[k*4+3]);for(let q=0;q<3;q++)si.push(E[k*3+q]*255*(1-.14*ss(.2,.6,MK[k])));si.push(0)}}
 for(let j=2;j<NY-4;j+=2)for(let i=(yield* rest(),2);i<NX-4;i+=2){const k=j*NX+i,K=[k,k+2,k+2*NX+2,k+2*NX],q=K.map(v=>id[v]);if(q.some(v=>v<0)||K.every(v=>SO[v]<H[v]))continue;let hid=true;for(let b=0;b<=2&&hid;b++)for(let a=0;a<=2;a++)if(T[k+b*NX+a]<SO[k+b*NX+a]+.05){hid=false;break}if(hid)continue;const m=K.map(v=>sz(v%NX,(v/NX)|0));if(Math.abs(m[0]-m[2])<Math.abs(m[1]-m[3]))sx.push(q[0],q[1],q[2],q[0],q[2],q[3]);else sx.push(q[0],q[1],q[3],q[1],q[2],q[3])}
 yield;t_=performance.now();
 const mk=(a,b,c,d,e)=>({pos:new Float32Array(a),nor:new Int8Array(b),col:new Uint8Array(c),irr:new Uint8Array(d),idx:a.length/3>65535?new Uint32Array(e):new Uint16Array(e)}),rock=mk(pos,nor,col,irr,idx),soil=sx.length?mk(sp,sn,sc,si,sx):null;yield;
 const h=p.info.shadow;if(h?.data){const A=new Uint16Array(h.data.buffer,h.data.byteOffset,h.w*h.h);for(const G of[rock,soil])if(G)yield* stamp({attributes:{position:{array:G.pos}},index:{array:G.idx}},h,A,p.info.sundir)}
 // 막힌 칸: 바위가 .28 m 넘게 솟은 자리에서 .3 m 안
 t_=performance.now();const BL=new Uint8Array(N);for(let j=0;j<NY;j++){yield* rest();for(let i=0;i<NX;i++){const k=j*NX+i;if(T[k]<Math.max(H[k],SO[k])+.28)continue;for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++)if(a*a+b*b<6&&i+a>=0&&j+b>=0&&i+a<NX&&j+b<NY)BL[(j+b)*NX+i+a]=1}}
 const inn=(x,y)=>x>X0&&x<X1&&y>Y0&&y<Y1;
 // base, parts 는 뜬 조각이 없는지 재는 데만 쓴다
 return{rock,soil,base,parts,n:C.filter(c=>!c.low).length,tris:[idx.length/3,sx.length/3],hit:(x,y)=>inn(x,y)&&BL[cj(y)*NX+ci(x)]===1,rise:(x,y)=>{if(!inn(x,y))return 0;const k=cj(y)*NX+ci(x);return Math.max(0,SO[k]-H[k])},path,
  // 식물: 흙에 묻히면 올려 놓고, 바위에 묻히면 이끼 낀 윗면으로 옮기거나 지운다. 묶음의 경계구를 정하는 끝자리 포기는 옮기지 않는다(경계구가 달라지면 가려짐 표의 이름표가 어긋난다)
  * plants(L){let up=0,off=0;for(const v of L){const k=v.name.replace(/\d+$/,''),P=v.P,l=[1e9,1e9,1e9],h=[-1e9,-1e9,-1e9];for(let i=0;i<P.length;i++){const a=i%3;if(P[i]<l[a])l[a]=P[i];if(P[i]>h[a])h[a]=P[i]}yield* rest();
    const cen=l.map((v,a)=>(v+h[a])/2);let r2=0;for(let i=0;i<P.length;i+=3)r2=Math.max(r2,Math.hypot(P[i]-cen[0],P[i+1]-cen[1],P[i+2]-cen[2]));
    const move=(i,q)=>{const o=[P[i],P[i+1],P[i+2]];if(o.every((c,a)=>c>l[a]&&c<h[a])&&q.every((c,a)=>c>l[a]&&c<h[a])&&[o,q].every(p=>Math.hypot(p[0]-cen[0],p[1]-cen[1],p[2]-cen[2])<r2)){P[i]=q[0];P[i+1]=q[1];P[i+2]=q[2];up++;return true}v.C[i/3*4+1]=0;off++;return false};
    for(let i=0;i<P.length/3;i++){if(i%64===0)yield* rest();const x=P[i*3],y=-P[i*3+2],z=P[i*3+1];if(!inn(x,y))continue;const q=cj(y)*NX+ci(x),r=T[q],s=SO[q];
    if(r>z-.05&&r-Math.max(H[q],s)>.03&&(k!=='vine'||r>z+.1)){let c=null;if(k==='fern'||k==='broad')for(const o of C)if(o.moss&&!o.low&&!o.used&&o.r>.36&&o.zt-z<2.2&&Math.hypot(o.x-x,o.y-y)<1){c=o;break}if(c){if(move(i*3,[c.x+c.t[0]*(c.zt-c.h),c.zt,-c.y-c.t[1]*(c.zt-c.h)])){c.used=1;v.C[i*4+1]*=.72}}else{v.C[i*4+1]=0;off++}}
    else if(s>z+.01&&k!=='vine'){if(s-z<.9)move(i*3,[x,s-.01,-y]);else{v.C[i*4+1]=0;off++}}}}return[up,off]}}}
