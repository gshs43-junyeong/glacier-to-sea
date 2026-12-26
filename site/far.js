// 80 m 너머의 배경: 지도 밖으로 이어지는 산줄기와 골, 바다로 뻗은 곶, 섬과 바위 기둥, 먼 물가의 흰 물결, 언덕의 바위 띠, 버려진 밭의 돌담, 끊긴 수로와 무너진 망루.
// 한 번 만들어 모든 구역이 함께 쓴다. 땅은 원경 땅 재질(ground), 바위와 돌은 원경 돌 재질(grey)을 그대로 써서 지도 끝에서 이음매가 없고 새 그림도 없다.
// 자리를 바꿀 때는 아래 표(CAPE, ISLE, STACK, BAND, WALL, RUIN)만 고친다. build 는 화면 없이 노드에서도 돈다.
import {HX,HY,HN,HM,HS,HA,HD} from './far_data.js';
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t;
const X0=HX,X1=HX+(HN-1)*HS,Y0=HY,Y1=HY+(HM-1)*HS,AX=[50,390],YC=80;
// ---------- 난수와 물결
const h2=(x,y)=>{let n=Math.imul(x+7919,1597334677)^Math.imul(y+104729,3812015801);n=Math.imul(n^n>>>15,2246822519);return((n^n>>>13)>>>0)/4294967296};
const N=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return mix(mix(h2(i,j),h2(i+1,j),a),mix(h2(i,j+1),h2(i+1,j+1),a),b)};
const fb=(x,y,o)=>{let s=0,a=.5,t=0;for(let k=0;k<o;k++){s+=a*N(x,y);t+=a;a*=.5;const q=x*1.62-y*1.17+3.1;y=x*1.17+y*1.62-7.7;x=q}return s/t};
// 등성이가 날카롭고 골이 넓은 산: 앞 옥타브가 낮은 데서는 잔 굴곡도 약하다
const ridge=(x,y)=>{let s=0,a=.62,w=1;for(let k=0;k<5;k++){const c=N(x,y)*2-1;let v=1.06-Math.sqrt(c*c+.012);v*=v*w;s+=v*a;w=cl(v*1.5);a*=k?.45:.36;const q=x*1.63-y*1.13+5.3;y=x*1.13+y*1.63-2.9;x=q}return s};
// ---------- 땅 높이. 지도 안은 구운 원경 그대로, 밖은 가장자리에서 이어서 산과 곶이 된다
const G=new Float32Array(HN*HM);for(let i=0;i<G.length;i++)G[i]=(HA.indexOf(HD[i*2])*HA.length+HA.indexOf(HD[i*2+1]))*.02-20;
export const inner=(x,y)=>{const u=cl((x-HX)/HS,0,HN-1.001),v=cl((y-HY)/HS,0,HM-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*HN+i;return mix(mix(G[k],G[k+1],a),mix(G[k+HN],G[k+HN+1],a),b)};
// 곶: 뿌리(x,y)에서 끝(x,y)으로, 뿌리와 끝의 너비, 등마루 높이
const CAPE=[[380,262,560,318,74,24,40],[395,-112,540,-168,60,20,36],[400,430,690,520,110,40,62],[400,-290,640,-400,90,34,58]];
const coast=(x,y)=>{   // 바다 쪽이 음수인 거리
 const w=(N(x*.021+9,y*.021)-.5)*34+(N(x*.07,y*.07+4)-.5)*11;let d=(y>YC?424-Math.max(0,y-170)*.02:418)-x+w;
 for(const[a,b,c,e,r0,r1]of CAPE){const u=c-a,v=e-b,t=cl(((x-a)*u+(y-b)*v)/(u*u+v*v)),q=Math.hypot(x-a-u*t,y-b-v*t);d=Math.max(d,mix(r0,r1,Math.pow(t,.8))-q+w*.75)}return d};
const wild=(x,y)=>{const t=coast(x,y);if(t<-26)return-14;
 const ay=Math.max(0,Math.abs(y-YC)-90),ax=Math.max(0,-40-x),d=Math.hypot(ay,ax),wx=x+(N(x*.011,y*.011)-.5)*70,wy=y+(N(x*.011+40,y*.011)-.5)*70;
 const r=ridge(wx*.0050+11.3,wy*.0050+3.7),big=mix(1.46,.72,ss(60,400,x));
 let m=(26+26*big)*(.55+.45*fb(x*.009+20,y*.009,3))+(10+.27*Math.min(d,340))*big*r*1.25+(fb(x*.035,y*.035,3)-.5)*15;
 // 단이 진 비탈: 굳은 용암층이 벼랑 띠로 남았다
 const st=17,q=(m+6*N(x*.013,y*.013))/st,f=q-Math.floor(q),k=.62*ss(.42,.62,N(x*.0095+3,y*.0095+8));m=mix(m,m-f*st+st*ss(.05,.30,f)*.62+st*.38*f,k);
 let cap=1e3;for(const[a,b,c,e,r0,r1,h]of CAPE){const u=c-a,v=e-b,p=((x-a)*u+(y-b)*v)/(u*u+v*v);if(p>-.1)cap=Math.min(cap,mix(1e3,h*(1.05-.45*cl(p))*(.8+.45*N(x*.03,y*.03)),ss(.0,.12,p)*(Math.hypot(x-a-u*cl(p),y-b-v*cl(p))<mix(r0,r1,cl(p))+40?1:0)))}
 // 물가: 곶 끝은 벼랑, 만의 안쪽은 비스듬히 물에 든다
 const cf=ss(.36,.60,N(x*.012+70,y*.012)),sh=t<0?-14*ss(0,-24,t):mix(t*.30+t*t*.0045,13*ss(0,7,t)+t*.34+t*t*.0045,cf);m=Math.min(m,cap);
 return t<0?sh:m-Math.log(1+Math.exp((m-sh)/3.5))*3.5};
export const height=(x,y)=>{const ex=x<X0?X0-x:x>X1?x-X1:0,ey=y<Y0?Y0-y:y>Y1?y-Y1:0;if(!ex&&!ey)return inner(x,y);const e=Math.hypot(ex,ey),w=ss(0,85,e),b=inner(x,y);return w>=1?wild(x,y):b+(wild(x,y)-b)*w};
const SUN=x=>{const n=v=>{const l=Math.hypot(...v);return v.map(c=>c/l)},a=n([.78,.58,.34]),b=n([.80,.40,.30]),c=n([.93,.24,.12]),u=ss(95,125,x),v=ss(290,330,x);return n(a.map((q,i)=>mix(mix(q,b[i],u),c[i],v)))};   // mats.js 의 sunAt 과 같다
// ---------- 자리표
// 섬 [x, y, 긴 반지름, 짧은 반지름, 돌림, 높이]
const ISLE=[[610,205,34,15,.5,15],[668,232,15,9,-.3,9],[770,-60,70,26,1.35,24],[815,30,22,12,1.1,10],[600,-265,26,13,.9,13]];
// 바위 기둥 무리 [x, y, 반지름, 높이]
const STACK=[[566,300,7,19],[583,311,5,12],[574,322,3.4,7],[552,-150,6.5,17],[566,-163,4.6,11],[561,-176,3,6],[531,214,5,10],[540,221,3,5],[640,190,4,9],[506,-78,4.6,9],[513,-86,2.8,5],[740,-104,6,15]];
// 바위 띠 [x, y, 길이, 높이, 줄 수]: 그 자리의 등고선을 따라 양쪽으로 자란다
const BAND=[[262,-7,74,1.2,3],[330,-26,66,1,3],[150,-34,52,1.1,2],[300,160,70,1.2,3],[236,156,60,1.1,3],[172,146,60,1.2,3],[96,158,52,1.2,3],[398,204,60,1.2,3],[190,196,70,1.3,3]];
// 표석 무리 [x, y, 퍼진 반지름, 개수, 가장 큰 반지름]: 빙하가 놓고 간 둥근 바위
const BOUL=[[132,17,22,18,1.2],[174,15,17,11,1.1],[120,123,18,14,1.3],[158,128,16,9,1.5],[88,4,15,8,1.6],[78,140,18,10,1.8],[214,142,18,9,1.4],[258,2,18,9,1.3],[322,8,16,8,1.2],[344,136,18,10,1.4],[300,146,18,9,1.4],[384,140,14,7,1.2],[370,-62,12,9,2.1],[337,-74,14,10,2.4],[303,-47,15,8,2.0],[385,-27,9,6,1.3]];
// 돌담 [높이, 자리들]: 밭을 나누던 담. 성한 데와 무너진 데가 섞인다
const WALL=[[1.5,[[318,134],[330,146],[338,162],[340,184],[330,206]]],[1.5,[[338,162],[362,160],[386,156],[402,150]]],[1.4,[[340,184],[368,186],[392,178]]],[1.5,[[362,160],[366,174],[368,186]]],[1.5,[[392,178],[400,164],[402,150]]],
 [1.5,[[288,2],[306,-8],[318,-26],[322,-48]]],[1.5,[[306,-8],[332,-14],[358,-10],[378,-2]]],[1.4,[[322,-48],[348,-46],[372,-36],[378,-2]]],[1.4,[[332,-14],[338,-30],[348,-46]]],
 [1.5,[[92,-2],[116,-6],[138,0],[162,6],[186,-4]]],[1.5,[[116,-6],[112,-34],[124,-52]]],[1.5,[[138,0],[146,-38],[124,-52]]],[1.5,[[90,134],[112,131],[134,136],[156,133],[178,140]]],[1.5,[[134,136],[140,152],[146,160]]],[1.4,[[112,131],[118,170],[132,186],[152,184],[146,160]]],
 [1.5,[[348,-46],[354,-60],[367,-76]]],[1.5,[[322,-48],[317,-62],[326,-78],[344,-84],[367,-76]]]];
// 옛 터: 끊긴 수로 토막 하나 [자리, 돌림, 홍예가 앉는 높이], 망루 [자리, 높이]
const RUIN={arch:[[338,214,.52,4.6]],tower:[[528,307,11],[516,-158,9],[150,232,12]]};
// ---------- 셈
export function* build(){
 let t0=performance.now();const late=()=>performance.now()-t0>1.6;
 // 넓은 높이판(8 m 칸): 산그늘과 움푹한 데의 어둠을 여기서 읽는다
 const S=8,RX=-520,RY=-420,RN=170,RM=130,R=new Float32Array(RN*RM);for(let j=0;j<RM;j++)for(let i=0;i<RN;i++){if(!(i&15)&&late()){yield;t0=performance.now()}R[j*RN+i]=height(RX+i*S,RY+j*S)}
 const rh=(x,y)=>{const u=cl((x-RX)/S,0,RN-1.001),v=cl((y-RY)/S,0,RM-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*RN+i;return mix(mix(R[k],R[k+1],a),mix(R[k+RN],R[k+RN+1],a),b)};
 const shade=(x,y,z)=>{const s=SUN(x),l=Math.hypot(s[0],s[2]),dx=s[0]/l,dy=-s[2]/l,m=s[1]/l;let v=1;for(let d=12;d<420;d*=1.32)v=Math.min(v,cl((z+2+d*m-rh(x+dx*d,y+dy*d))/(1.5+d*.035)+.5));return v};
 const open=(x,y,z)=>{let s=0;for(const r of[22,60])for(let a=0;a<6;a++){const q=a*1.0472+r;s+=cl((rh(x+Math.cos(q)*r,y+Math.sin(q)*r)-z)/r,-.2,1.1)}return cl(1-s/12*1.15,.3,1)};
 const SEC=[];for(let i=0;i<9;i++)SEC.push({g:{p:[],n:[],c:[],l:[],i:[]},s:{p:[],n:[],c:[],l:[],i:[]}});
 // 구역 나눔: 화면 밖은 통째로 빠지게 방향으로 나눈다
 const sec=(x,y)=>x>505?8:y<YC?(x<10?0:x<150?1:x<285?2:3):(x<10?7:x<150?6:x<285?5:4);
 const vert=(B,x,y,z,n,c,l)=>{B.p.push(x,z,-y);B.n.push(n[0]*127,n[2]*127,-n[1]*127,0);B.c.push(...c);B.l.push(l,0,0,0);return B.p.length/3-1};
 const nrm=(x,y,e)=>{const a=height(x-e,y)-height(x+e,y),b=height(x,y-e)-height(x,y+e),l=Math.hypot(a,b,2*e);return[a/l,b/l,2*e/l]};
 const land=(B,x,y,z,n)=>{const s=SUN(x),nl=Math.max(0,n[0]*s[0]-n[1]*s[2]+n[2]*s[1]),v=nl>0?shade(x,y,z):0,q=N(x*.05,y*.05),snow=ss(92,128,z+q*26)*ss(150,10,x),wet=ss(2.2,.4,z)*.8,veg=ss(112,70,z+q*24)*ss(20,130,x+q*40)*ss(1.5,5,z+q*2)*(.62+.38*ss(.35,.6,N(x*.017,y*.017+30)));return vert(B,x,y,z,n,[wet*255,veg*255*(1-snow),snow*255,open(x,y,z)*255],nl*v*255)};
 // ---------- 땅: 지도 둘레에서 바깥으로 퍼지는 그물
 const C=[];const LX=(X1-AX[1]),edge=(x,y)=>{const ax=cl(x,AX[0],AX[1]);const u=x-ax,v=y-YC,l=Math.hypot(u,v);C.push([x,y,u/l,v/l])};
 for(let x=X0;x<X1;x+=HS)edge(x,Y0);for(let y=Y0;y<Y1;y+=HS)edge(X1,y);for(let x=X1;x>X0;x-=HS)edge(x,Y1);for(let y=Y1;y>Y0;y-=HS)edge(X0,y);
 // 모서리에서 벌어지는 틈은 사이 줄을 넣어 메운다
 const K=[];for(let i=0;i<C.length;i++){const a=C[i],b=C[(i+1)%C.length],w=Math.abs(Math.atan2(a[2]*b[3]-a[3]*b[2],a[2]*b[2]+a[3]*b[3])),n=Math.max(1,Math.ceil(w/.021));for(let k=0;k<n;k++){const t=k/n,u=mix(a[2],b[2],t),v=mix(a[3],b[3],t),l=Math.hypot(u,v);K.push([mix(a[0],b[0],t),mix(a[1],b[1],t),u/l,v/l])}}
 const D=[0];for(let d=5;;){const q=D[D.length-1]+d;if(q>470)break;D.push(q);d=Math.min(13,d*1.12)}
 // 지도 끝에서는 구운 땅과 같은 4 m 로 맞물리고, J0 고리(24 m) 밖은 한 줄 걸러 엮는다
 if(K.length&1){const[a,b]=K;K.splice(1,0,a.map((v,k)=>(v+b[k])/2))}const J0=4;
 const tie=q=>{if(q.every(p=>p[2]<-2.5))return;let cx=0,cy=0;for(const p of q){cx+=p[0]/q.length;cy+=p[1]/q.length}
   const k=sec(cx,cy),B=SEC[k].g,id=q.map(p=>{p[3]??={};return p[3][k]??=land(B,p[0],p[1],p[2],nrm(p[0],p[1],3))});
   const f=(a,b,c)=>{const[p,q_,r]=[q[a],q[b],q[c]],w=(q_[0]-p[0])*(r[1]-p[1])-(q_[1]-p[1])*(r[0]-p[0]);if(Math.abs(w)<.01)return;if(w>0)B.i.push(id[a],id[b],id[c]);else B.i.push(id[a],id[c],id[b])};
   // 사각형은 더 고른 대각선으로 나눈다
   if(q.length<4)f(0,1,2);else if(Math.abs(q[0][2]-q[2][2])<Math.abs(q[1][2]-q[3][2])){f(0,1,2);f(0,2,3)}else{f(0,1,3);f(1,2,3)}};
 let prev=null,far=null,first=null;for(let i=0;i<=K.length;i++){let col;if(i===K.length)col=first;else{const[x,y,u,v]=K[i];col=[];for(let j=0;j<(i&1?J0+1:D.length);j++){if(late()){yield;t0=performance.now()}const jx=j>1?(h2(i,j)-.5)*3:0,px=x+u*(D[j]+jx),py=y+v*(D[j]+jx),z=height(px,py);col.push([px,py,z,null])}first??=col}
  if(prev)for(let j=0;j<J0;j++){if(late()){yield;t0=performance.now()}tie([prev[j],col[j],col[j+1],prev[j+1]])}
  if(far&&!(i&1)){tie([far[J0],prev[J0],far[J0+1]]);tie([prev[J0],col[J0],col[J0+1]]);tie([prev[J0],col[J0+1],far[J0+1]]);for(let j=J0+1;j<D.length-1;j++){if(late()){yield;t0=performance.now()}tie([far[j],col[j],col[j+1],far[j+1]])}}
  prev=col;if(!(i&1))far=col}
 // ---------- 섬
 const foam=[];for(const[cx,cy,a,b,yaw,h]of ISLE){const k=sec(cx,cy),B=SEC[k].g,ca=Math.cos(yaw),sa=Math.sin(yaw),NA=40,NR=[0,.2,.4,.58,.72,.82,.90,.955,1,1.12],hi=(x,y,q)=>q>=1?mix(0,-6,ss(1,1.12,q)):h*ss(1.02,.84,q)*(.16+.26*N(x*.13,y*.13)+.70*Math.pow(cl(.5+.5*((x-cx)*Math.cos(yaw+.5)+(y-cy)*Math.sin(yaw+.5))/a),1.6)*(.45+.9*N(x*.06,y*.06)));
  const rim=[],id=[];for(let j=0;j<NR.length;j++)for(let i=0;i<NA;i++){const t=i/NA*6.28319,w=.74+.52*N(Math.cos(t)*1.9+cx,Math.sin(t)*1.9+cy)+.12*(h2(i,cx|0)-.5),q=NR[j],P=(q,t)=>{const u=Math.cos(t)*a*w*q,v=Math.sin(t)*b*w*q;return[cx+u*ca-v*sa,cy+u*sa+v*ca]},[x,y]=P(q,t),z=hi(x,y,q);if(q===1)rim.push([x,y]);
    const p1=P(Math.max(.02,q-.05),t),p2=P(q+.05,t),z1=hi(...p1,Math.max(.02,q-.05)),z2=hi(...p2,q+.05),dx=p2[0]-p1[0],dy=p2[1]-p1[1],l=Math.hypot(dx,dy)||1,g=(z1-z2)/l,m=Math.hypot(1,g),n=[dx/l*g/m,dy/l*g/m,1/m],s=SUN(x),nl=Math.max(0,n[0]*s[0]-n[1]*s[2]+n[2]*s[1]);id.push(vert(B,x,y,z,n,[ss(2.5,.4,z)*255,ss(2.5,6,z)*230,0,235],nl*255))}
  for(let j=0;j<NR.length-1;j++)for(let i=0;i<NA;i++){const o=j*NA+i,p=j*NA+(i+1)%NA;B.i.push(id[o],id[o+NA],id[p+NA],id[o],id[p+NA],id[p])}foam.push([rim,1]);yield;t0=performance.now()}
 // ---------- 돌: 여섯모 기둥과 네모 돌
 const COL=(x,y,k=1)=>{const v=(.84+.34*h2(x*7|0,y*7|0))*k;return[31*v,31*v,30*v]},WC=(x,y)=>{const v=.84+.32*h2(x*9|0,y*9|0);return[60*v,53*v,43*v]};
 const LE=[0,0];   // 기둥 윗면이 옆으로 밀린 거리(m): 무리째 기운다
 const prism=(B,x,y,r,z0,z1,tx,ty,col,sun,ao0,n=6,rot=0,sq=1,back=null)=>{const L=[];for(let i=0;i<n;i++){const a=rot+(i+.3*(h2(x*13+i|0,y*13|0)-.5))/n*6.28319;L.push([Math.cos(a)*r,Math.sin(a)*r*sq])}
  const ca=[...col,255*ao0],cb=[...col,250],hz=(u,v)=>z1+(u*tx+v*ty);for(let i=0;i<n;i++){const p=L[i],q=L[(i+1)%n],e=[q[1]-p[1],p[0]-q[0]],l=Math.hypot(...e)||1,m=[e[0]/l,e[1]/l,0];if(back&&m[0]*back[0]+m[1]*back[1]<-.15)continue;const o=vert(B,x+p[0],y+p[1],z0,m,ca,sun);vert(B,x+q[0],y+q[1],z0,m,ca,sun);vert(B,x+q[0]*.95+LE[0],y+q[1]*.95+LE[1],hz(...q),m,cb,sun);vert(B,x+p[0]*.95+LE[0],y+p[1]*.95+LE[1],hz(...p),m,cb,sun);B.i.push(o,o+1,o+2,o,o+2,o+3)}
  const l=Math.hypot(tx,ty,1),m=[-tx/l,-ty/l,1/l],o=L.map(p=>vert(B,x+p[0]*.95+LE[0],y+p[1]*.95+LE[1],hz(...p),m,(h2(x*3|0,y*3|0)<.72&&n>4&&col[0]<50?[40,50,24,255]:[col[0]*1.12,col[1]*1.14,col[2]*1.06,255]),sun))[0];for(let i=1;i<n-1;i++)B.i.push(o,o+i,o+i+1)};
 // 둥근 바위: 네 고리를 찌그러뜨린다
 const stone=(B,x,y,r)=>{const g=height(x,y),n=r>.9?8:6,J=r>.9?4:3,k=.55+.4*h2(x*7|0,y*3|0),a0=h2(x*3|0,y*7|0)*6.28,co=COL(x,y,1.05),sun=shade(x,y,g+r)>.4?255:0,ids=[];for(let j=0;j<J;j++){const e=[-.5,.15,.75,1.25][j]+(j>1&&J<4?.3:0),q=[.92,1.04,.74,.28][j]-(j>1&&J<4?.24:0);for(let i=0;i<n;i++){const a=a0+i/n*6.28319,w=q*(.80+.42*h2(i+(x*5|0),j+(y*9|0))),c=Math.cos(a),s_=Math.sin(a),u=c*w*r,v=s_*w*r*(.68+.3*k),z=g+r*k*(e+.16*(h2(i,j+(x|0))-.5)),up=[-.05,.32,.95,1.6][j],l=Math.hypot(c,s_,up);ids.push(vert(B,x+u*Math.cos(a0)-v*Math.sin(a0),y+u*Math.sin(a0)+v*Math.cos(a0),z,[(c*Math.cos(a0)-s_*Math.sin(a0))/l,(c*Math.sin(a0)+s_*Math.cos(a0))/l,up/l],[...(j>2&&k>.75?[40,50,24]:co),[90,190,255,255][j]],sun))}}for(let j=0;j<J-1;j++)for(let i=0;i<n;i++){const o=j*n+i,p=j*n+(i+1)%n;B.i.push(ids[o],ids[p],ids[p+n],ids[o],ids[p+n],ids[o+n])}for(let i=1;i<n-1;i++)B.i.push(ids[J*n-n],ids[J*n-n+i],ids[J*n-n+i+1])};
 for(const[cx,cy,R_,n,m]of BOUL)for(let i=0;i<n;i++){const a=i*2.39996+cx,q=R_*Math.pow((i+.4)/n,.8)*(.7+.6*h2(i,cx)),x=cx+Math.cos(a)*q*1.4,y=cy+Math.sin(a)*q*.8;if(height(x,y)>1.5)stone(SEC[sec(x,y)].s,x,y,m*(i<2?1-.2*i:.22+.5*h2(i,cy)**2))}yield;t0=performance.now();
 // 바위 띠: 비탈에 묻힌 용암층의 앞면이 서너 무리로 끊겨 드러난다. 무리마다 높이, 기둥 굵기, 기운 쪽, 놓인 줄이 다르고, 한 무리는 무너져 비탈로 흘러내렸다
 for(const[bx,by,len,h,rows]of BAND){const L0=height(bx,by),ng=3+(h2(bx,by)<.35?1:0),fell=h2(by,bx)*ng|0,GR=[];
  for(let k=0;k<ng;k++){const e=h2(bx+k,by*3),f=h2(by+k*7,bx);GR.push({c:len*((k+.5+(e-.5)*.75)/ng-.5),w:len/ng*(.16+.30*f*f),h:h*[1.35,.30,.8,.45][(k+(bx&3))%4]*(.8+.4*e),r:[.95,.5,.7,1.15][(k+(by&3))%4],lean:[(f-.5)*.34,(e-.5)*.34],fell:k===fell,crag:k!==fell&&(k+(bx&1))%2===0})}
  for(const dir of[-1,1]){let x=bx,y=by;for(let s=0;s<len*.62;){if(late()){yield;t0=performance.now()}const n=nrm(x,y,4),l=Math.hypot(n[0],n[1])||1,dx=n[0]/l,dy=n[1]/l,at=dir*s;let G_=null,env=0;for(const q of GR){const u=(at-q.c)/q.w,e=1-u*u*(.7+.6*h2(at|0,bx));if(e>env){env=e;G_=q}}
   let st=1.4;if(G_){const r=G_.r*(.72+.62*h2(x*5|0,y*5|0));st=r*1.62;const gone=G_.fell?ss(-.35,.25,(at-G_.c)/G_.w):0;
    // 둥근 무리: 비탈에 박힌 바위가 겹쳐 등을 드러낸다
    if(G_.crag){const o=(h2(x*7|0,y*3|0)-.5)*5,u=x+dx*o,v=y+dy*o;if(height(u,v)>1)stone(SEC[sec(u,v)].s,u,v,(.55+1.5*h2(x*3|0,y*9|0)**1.6)*Math.sqrt(env)*(.7+G_.h*.5));st=1.1+1.3*h2(y*3|0,x|0)}
    else for(let q=0;q<rows;q++){const o=q*r*1.5-1.2+(G_.c&3),j=(h2(x*11|0,q)-.5)*.9,u=x+dx*(o+j)-dy*(q&1?r*.8:0),v=y+dy*(o+j)+dx*(q&1?r*.8:0),g=height(u,v),bk=height(x-dx*3.4,y-dy*3.4),t=(Math.min(bk-g,2.2)*.62+G_.h*(.35+.9*N(u*.22,v*.22)))*Math.pow(env,.7)*(1-q*(.16+.42*h2(u*7|0,v*5|0)))*(.72+.4*h2(u*13|0,v*3|0))*(1-gone*(.55+.45*h2(u*3|0,v*9|0)));if(t<.45||g<1)continue;
     const f=h2(v*3|0,u*3|0),k=sec(u,v);LE[0]=G_.lean[0]*t;LE[1]=G_.lean[1]*t;prism(SEC[k].s,u,v,r*(.92+.26*f),g-1.2,g+t,(f-.5)*.7+dx*.12,(h2(u|0,v|0)-.5)*.7+dy*.12,COL(u,v),255*(shade(u,v,g+t)>.4?1:0),.32,f>.4?6:5,f*6,1,[dx,dy]);LE[0]=LE[1]=0}
    // 무너진 무리는 부채꼴로 흘러내리고, 성한 무리의 발치에는 몇 덩이만 구른다
    for(let e=0;e<(gone>.2?3:1);e++){const w=h2(x*23|0,(y*3|0)+e*5);if(gone<=.2&&w>.3)continue;const d=2.5+(gone>.2?21*Math.pow(w,1.25):26*w),a=(h2(y*7|0,(x*5|0)+e)-.5)*(1.5+d*.55),u=x+dx*d-dy*a,v=y+dy*d+dx*a,g=height(u,v),z=(.38+1.15*h2(u*31|0,v*3|0)**2)*(1.2-d*.018);if(g>1)stone(SEC[sec(u,v)].s,u,v,z)}}
   x+=-dy*st*dir;y+=dx*st*dir;s+=st;const z=height(x,y),m=nrm(x,y,4),gr=(m[0]**2+m[1]**2)/(m[2]**2)||1e-6,o=cl((z-L0)/Math.max(gr,.02),-3,3);x+=m[0]/m[2]*o;y+=m[1]/m[2]*o}}}
 // 돌담: 2.1 m 토막마다 높이가 다르고, 무너진 데는 낮은 돌무더기만 남는다
 for(const[h,L]of WALL)for(let i=1;i<L.length;i++){const[a,b]=[L[i-1],L[i]],len=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/len,v=(b[1]-a[1])/len,n=Math.round(len/2.1);let P=null;for(let q=0;q<=n;q++){if(late()){yield;t0=performance.now()}const t=q/n*len,w=(N(q*.15+i*9,a[0]*.1)-.5)*2.2*Math.sin(q/n*3.1416),x=a[0]+u*t-v*w,y=a[1]+v*t+u*w,g=height(x,y),br=ss(.30,.46,N(x*.12+5,y*.12)),z=g+h*(.16+.84*br)*(.80+.30*h2(q,i*31)),c=[x,y,g,z,br];
   if(P&&g>1.5){const B=SEC[sec(x,y)].s,co=WC(x,y),sun=255*(shade(x,y,z)>.4?1:0),e=[.95,.36],pt=(p,s,k)=>[p[0]-v*s*e[k],p[1]+u*s*e[k],k?p[3]:p[2]-.9];for(const s of[-1,1]){const m=[-v*s*.72,u*s*.72,.69],A=[pt(P,s,0),pt(c,s,0),pt(c,s,1),pt(P,s,1)].map((p,k)=>vert(B,...p,m,[...co,k<2?205:255],sun));s<0?B.i.push(A[0],A[1],A[2],A[0],A[2],A[3]):B.i.push(A[0],A[2],A[1],A[0],A[3],A[2])}
    const A=[pt(P,-1,1),pt(c,-1,1),pt(c,1,1),pt(P,1,1)].map(p=>vert(B,...p,[0,0,1],[...co,255],sun));B.i.push(A[0],A[1],A[2],A[0],A[2],A[3])}P=c}}
 // 바위 기둥 무리: 가운데가 높고 가로 갈수록 낮은 기둥 다발
 for(const[cx,cy,r,h]of STACK){if(late()){yield;t0=performance.now()}const B=SEC[sec(cx,cy)].s,n=Math.round(r*r*.85),e=.55+.35*h2(cx|0,3);for(let i=0;i<n;i++){const a=i*2.39996+cx,q=Math.sqrt((i+.5)/n),x=cx+Math.cos(a)*q*r,y=cy+Math.sin(a)*q*r*e,t=h*(1-.72*q**1.7)*(.72+.42*h2(i,cx|0));prism(B,x,y,.95+.35*h2(i,cy|0),-3,Math.max(.8,t),(h2(i,5)-.5)*.5,(h2(i,6)-.5)*.5,COL(x,y,t<2?.6:1),255,.62,6,i,1,q>.5?[Math.cos(a),Math.sin(a)]:null)}foam.push([Array.from({length:18},(_,i)=>{const a=i/18*6.28319;return[cx+Math.cos(a)*(r+1.2),cy+Math.sin(a)*(r*e+1.2)]}),.8])}
 // 네모 돌덩이(다듬은 돌)
 const box=(B,c,u,hx,hy,z0,z1,dz=0)=>{const v=[-u[1],u[0]],p=(a,b,z)=>[c[0]+u[0]*a*hx+v[0]*b*hy,c[1]+u[1]*a*hx+v[1]*b*hy,z+(z>z0?dz*a:0)],co=WC(...c),F=(q,m,ao)=>{const A=q.map((s,k)=>vert(B,...s,m,[...co,ao&&k<2?150:255],255));B.i.push(A[0],A[1],A[2],A[0],A[2],A[3])};for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const m=[u[0]*a+v[0]*b,u[1]*a+v[1]*b,0],s=a?[[a,-a],[a,a]]:[[b,b],[-b,b]];F([p(...s[0],z0),p(...s[1],z0),p(...s[1],z1),p(...s[0],z1)],m,1)}F([p(-1,-1,z1),p(1,-1,z1),p(1,1,z1),p(-1,1,z1)],[0,0,1],0);F([p(-1,1,z0),p(1,1,z0),p(1,-1,z0),p(-1,-1,z0)],[0,0,-1],0)};
 // 수로: 굵은 다리 위에 반원 홍예 둘이 성하고, 양 끝은 홍예가 부러져 층층이 허물어졌다
 for(const[ax,ay,yaw,h]of RUIN.arch){const u=[Math.cos(yaw),Math.sin(yaw)],v=[-u[1],u[0]],W=9.4,PW=1.55,R_=W/2-PW,TH=1.35,B=SEC[sec(ax,ay)].s,P=(o,d,z)=>[ax+u[0]*o+v[0]*d,ay+u[1]*o+v[1]*d,z],G=o=>height(ax+u[0]*o,ay+u[1]*o);let top=-99;for(const i of[-1,0,1])top=Math.max(top,G(i*W));const sp=top+h,tp=sp+R_+1.7;
  const F=(q,m,k=1,ao=255)=>{const c=WC(q[0][0]*1.3,q[0][1]+q[0][2]).map(w=>w*k),A=q.map(s=>vert(B,...s,m,[...c,ao],255));B.i.push(A[0],A[1],A[2],A[0],A[2],A[3])};
  // 한 켜: 아래 금(a0,a1)과 위 금(b0,b1) 사이를 채우고, 드러난 끝을 막는다
  const seg=(o0,o1,a0,a1,b0,b1,e0,e1,k=1,t=TH)=>{F([P(o0,-t,a0),P(o1,-t,a1),P(o1,-t,b1),P(o0,-t,b0)],[-v[0],-v[1],0],k);F([P(o1,t,a1),P(o0,t,a0),P(o0,t,b0),P(o1,t,b1)],[v[0],v[1],0],k);F([P(o0,-t,b0),P(o1,-t,b1),P(o1,t,b1),P(o0,t,b0)],[0,0,1],k);const s=(a1-a0)/(o1-o0),l=Math.hypot(s,1);F([P(o1,-t,a1),P(o0,-t,a0),P(o0,t,a0),P(o1,t,a1)],[u[0]*s/l,u[1]*s/l,-1/l],k*.62,190);if(e0)F([P(o0,t,a0),P(o0,-t,a0),P(o0,-t,b0),P(o0,t,b0)],[-u[0],-u[1],0],k);if(e1)F([P(o1,-t,a1),P(o1,t,a1),P(o1,t,b1),P(o1,-t,b1)],[u[0],u[1],0],k)};
  const n=12;for(let i=-2;i<=2;i++){const c=i*W,g=G(c),end=Math.abs(i)===2,z=end?g+(sp-g)*(i<0?.62:.30):sp;   // 다리: 밑동이 넓고 홍예 자리에 턱이 나온다
   for(let k=0;k<4;k++){const a=c-PW+k*PW/2,b=a+PW/2,j=end?1.6*h2(k,i+9):0;seg(a,b,g-2,g-2,z-j,z-j,1,1)}seg(c-PW-.45,c+PW+.45,g-2.5,g-2.5,g+1.5,g+1.5,1,1,.95,TH+.4);if(!end)seg(c-PW-.28,c+PW+.28,sp-.55,sp-.55,sp,sp,1,1,1.12,TH+.22)
   if(!end)for(let k=0;k<4;k++){const a=c-PW+k*PW/2,b=a+PW/2,o=i?(i<0?3-k:k):0,j=i&&o>1?.5+1.1*(o-1)*h2(k,i+4):0;seg(a,b,sp,sp,tp-j,tp-j,i<0&&k===0,i>0&&k===3)}}
  for(let i=-2;i<2;i++){const c=(i+.5)*W,z=x=>sp+Math.sqrt(Math.max(0,R_*R_-x*x)),brk=i===-2?1:i===1?-1:0;for(let k=0;k<n;k++){const a0=Math.PI*(1-k/n),a1=Math.PI*(1-(k+1)/n),x0=Math.cos(a0)*R_,x1=Math.cos(a1)*R_,m=brk>0?n-1-k:k;   // m: 성한 다리에서 떨어진 켜 수
    if(brk&&m>(brk>0?4:3))continue;const j=brk?.35+m*m*.13+1.3*h2(k,i+7):0,b=Math.max(tp-j,Math.max(z(x0),z(x1))+.35);
    const v0=z(x0)+.62,v1=z(x1)+.62;seg(c+x0,c+x1,z(x0),z(x1),v0,v1,brk>0,brk<0,k&1?1.22:1.05,TH+.12);if(b>Math.max(v0,v1)+.05)seg(c+x0,c+x1,v0,v1,b,b,brk>0,brk<0)}}
  // 물길 난간: 성한 두 칸 위에만 남아 있고 한쪽이 이가 빠졌다
  for(let k=0;k<11;k++){const a=-W+k*W*2/11;for(const d of[-1,1])if(h2(k,d+5)>.24){const t=.55+.4*h2(k,d+8),q=[ax+u[0]*(a+W/11)+v[0]*d*1.12,ay+u[1]*(a+W/11)+v[1]*d*1.12];box(B,q,u,W/11,.26,tp-.1,tp+t)}}
  // 떨어진 돌: 부러진 끝 아래에 쌓였다
  for(let k=0;k<26;k++){const e=k&1?1:-1,o=e*W*(1.25+.65*h2(k,3)),d=(h2(k,4)-.5)*9,q=[ax+u[0]*o+v[0]*d,ay+u[1]*o+v[1]*d],g=height(...q),z=.45+.75*h2(k,6)**2;box(B,q,[Math.cos(k*1.7),Math.sin(k*1.7)],z,z*.7,g-.5,g+z*.8,.35*(h2(k,8)-.5))}yield;t0=performance.now()}
 for(const[x,y,h]of RUIN.tower){const g=height(x,y),B=SEC[sec(x,y)].s;for(let i=0;i<14;i++){const a=i/14*6.28319,u=[-Math.sin(a),Math.cos(a)],t=h*(.45+.62*ss(-.9,.8,Math.sin(a+x))+.12*h2(i,x|0));box(B,[x+Math.cos(a)*3.1,y+Math.sin(a)*3.1],u,.74,.55,g-1.5,g+t,(h2(i,9)-.5)*.7)}for(let i=0;i<9;i++){const a=i*2.4,d=4.6+3*h2(i,y|0),q=[x+Math.cos(a)*d,y+Math.sin(a)*d];box(B,q,[Math.cos(i),Math.sin(i)],.35+.4*h2(i,1),.4,height(...q)-.4,height(...q)+.3+.5*h2(i,2),.2)}}
 yield;t0=performance.now();
 // ---------- 흰 물결: 곶의 물가를 따라 5 m 칸으로 금을 긋고 바다 쪽으로 띠를 편다
 const fp=[],fi=[],strip=(a,b,na,nb,k,s)=>{const o=fp.length/5;for(const[p,m,u]of[[a,na,0],[b,nb,1]])for(const w of[-1.5,7*k])fp.push(p[0]+m[0]*w,.55,-(p[1]+m[1]*w),s+u,w<0?0:1);fi.push(o,o+2,o+3,o,o+3,o+1)};
 for(const[L,k]of foam){const c=L.reduce((s,p)=>[s[0]+p[0]/L.length,s[1]+p[1]/L.length],[0,0]),nn=L.map(p=>{const l=Math.hypot(p[0]-c[0],p[1]-c[1]);return[(p[0]-c[0])/l,(p[1]-c[1])/l]});L.forEach((p,i)=>{const j=(i+1)%L.length;strip(p,L[j],nn[i],nn[j],k,i)})}
 {const s=5,gr=(p)=>{const a=coast(p[0]-4,p[1])-coast(p[0]+4,p[1]),b=coast(p[0],p[1]-4)-coast(p[0],p[1]+4),l=Math.hypot(a,b)||1;return[a/l,b/l]};for(const[ya,yb]of[[-430,-16],[176,560]]){let up=null;for(let y=ya;y<=yb;y+=s){const row=[];for(let x=396;x<=720;x+=s){if(late()){yield;t0=performance.now()}row.push(coast(x,y))}if(up)for(let i=0;i<row.length-1;i++){const v=[up[i],up[i+1],row[i+1],row[i]],P=[[0,-1],[1,-1],[1,0],[0,0]].map(([a,b])=>[396+(i+a)*s,y+b*s]),E=[];for(let k=0;k<4;k++){const m=(k+1)%4;if(v[k]>0!==v[m]>0){const t=v[k]/(v[k]-v[m]);E.push([mix(P[k][0],P[m][0],t),mix(P[k][1],P[m][1],t)])}}for(let k=0;k+1<E.length;k+=2){const na=gr(E[k]),nb=gr(E[k+1]);strip(E[k],E[k+1],na,nb,1,(E[k][0]+E[k][1])*.2)}}up=row}}}
 const out=[];for(let k=0;k<9;k++)for(const m of['g','s']){const B=SEC[k][m];if(!B.i.length)continue;if(late()){yield;t0=performance.now()}const n=B.p.length/3,o={mat:m==='g'?'ground':'grey',k},u8=a=>new Uint8Array(new Uint8ClampedArray(a).buffer);o.pos=new Float32Array(B.p);yield;o.nor=new Int8Array(B.n);yield;o.col=u8(B.c);yield;o.lit=u8(B.l);yield;o.idx=n>65535?new Uint32Array(B.i):new Uint16Array(B.i);out.push(o);SEC[k][m]=null;yield;t0=performance.now()}
 return{out,foam:{pos:new Float32Array(fp),idx:fp.length/5>65535?new Uint32Array(fi):new Uint16Array(fi)}}}

// ---------- 화면에 붙이기. rest(원경 묶음)의 아래에 두므로 원경이 숨을 때 함께 숨는다
import * as THREE from 'three';
import {AIR} from './mats.js';
// pack(묶음) 은 bundle.js: 같은 재질을 한 번에 그려 호출을 셋(땅, 돌, 물결)으로 줄인다
export async function makeFar({U,rest,mats,shot,pack,cam}){
 const go=async it=>{for(;;){const r=it.next();if(r.done)return r.value;if(!shot)await new Promise(f=>{const t=setTimeout(f,150);requestAnimationFrame(()=>{clearTimeout(t);f()})})}},v=await go(build());
 const g=new THREE.Group(),free=function(){this.array=null},A=(a,n,k)=>{const b=new THREE.BufferAttribute(a,n,k);b.onUpload(free);return b};
 for(const m of v.out){const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(m.pos,3));q.setAttribute('normal',A(m.nor,4,true));q.setAttribute('col',A(m.col,4,true));q.setAttribute('lit',A(m.lit,4,true));q.setIndex(A(m.idx,1));q.computeBoundingSphere();q.attributes.position.onUpload(free);const o=new THREE.Mesh(q,mats[m.mat]);o.layers.set(1);o.renderOrder=.5;o.matrixAutoUpdate=false;g.add(o)}if(pack)await go(pack(g));
 // 물가의 흰 물결: 물결마다 밀려와 바위에 닿으며 넓어지고 잦아든다
 const f=v.foam,q=new THREE.BufferGeometry(),I=new THREE.InterleavedBuffer(f.pos,5);q.setAttribute('position',new THREE.InterleavedBufferAttribute(I,3,0));q.setAttribute('uv',new THREE.InterleavedBufferAttribute(I,2,3));q.setIndex(new THREE.BufferAttribute(f.idx,1));
 const o=new THREE.Mesh(q,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:`varying vec3 P;varying vec2 T;void main(){P=position;T=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:AIR+`varying vec3 P;varying vec2 T;uniform sampler2D wn;uniform float time;void main(){float D=distance(P,cameraPosition),a=texture2D(wn,P.xz*.021+time*vec2(.004,-.003)).b,b=texture2D(wn,P.xz*.075-time*vec2(.006,.002)).b,f=fract(time*.11+a*1.3+P.z*.006),w=mix(.25,1.,sin(f*3.1416)),k=smoothstep(w,w-.55,T.y+(b-.5)*.5)*smoothstep(-.02,.10,T.y)+smoothstep(.10,.0,abs(T.y-1.+f*.75))*.55*a;
  float low=1.-smoothstep(.12,.7,sun.y);vec3 c=skyc(vec3(0.,1.,0.))*.9+vec3(1.,.72,.46)*mix(.55,.40,low);gl_FragColor=vec4(air(c*.62,P),clamp(k*(.35+.8*b),0.,.85)*exp(-D*.0016));}`}));q.computeBoundingSphere();o.layers.set(1);o.renderOrder=.6;o.matrixAutoUpdate=false;g.add(o);
 // 얼음 쪽에서만 보이는 먼 섬 둘: 하늘빛에 거의 묻힌 윤곽 한 장. 유적 쪽(x>200)에서는 그리지 않는다
 if(cam){const p=[],ix=[];for(const[a0,a1,d,h,k]of[[-1.72,-1.475,775,104,3.1],[-.94,-.78,800,90,8.4]]){const n=46,o=p.length/4;for(let i=0;i<=n;i++){const t=i/n,a=a0+(a1-a0)*t,e=Math.sin(Math.PI*Math.pow(t,k>5?1.5:.72)),z=52+(h-52)*Math.pow(Math.max(0,e),.55)*cl(-.18+1.75*fb(t*4.6+k,k,4),.12,1);for(const w of[0,1])p.push(70-Math.sin(a)*d,w?z:44,-(64+Math.cos(a)*d),w?1:0);if(i)ix.push(o+i*2-2,o+i*2,o+i*2+1,o+i*2-2,o+i*2+1,o+i*2-1)}}
  const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Float32Array(p),4),3,0));e.setAttribute('uv',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Float32Array(p.flatMap((v,i)=>i%4===3?[v,0]:[])),2),2,0));e.setIndex(ix);e.computeBoundingSphere();
  const m=new THREE.Mesh(e,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:`varying vec3 P;varying float T;void main(){P=position;T=uv.x;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,fragmentShader:AIR+`varying vec3 P;varying float T;void main(){vec3 r=normalize(P-cameraPosition);r.y=max(r.y,.03);gl_FragColor=vec4(skyc(normalize(r))*vec3(.60,.68,.78),.50*smoothstep(0.,.62,T)*smoothstep(200.,150.,cameraPosition.x));}`}));
  m.layers.set(1);m.renderOrder=.55;m.matrixAutoUpdate=false;Object.defineProperty(m,'visible',{configurable:true,set(){},get:()=>cam.position.x<200});g.add(m)}
 // 폭포가 있는 협곡 바닥에서는 벽에 가려 한 점도 안 보이므로 그리지 않는다. 물가(x>190)에서는 남쪽 어귀 틈으로 먼 봉우리가 보여 그쪽을 볼 때만 그린다
 if(cam){const c=cam.position;Object.defineProperty(g,'visible',{configurable:true,set(){},get:()=>!(c.x>167&&c.x<212&&c.z<-62&&c.z>-104&&c.y<34.5&&(c.x<189||cam.matrixWorld.elements[10]<.2))})}
 rest.add(g);return g}
