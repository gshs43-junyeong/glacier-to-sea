// 저수조 둑길에서 분수실 문턱까지의 길. 받은 꾸러미에서는 포장돌이 x 266.9 에서 끊기고, 그 뒤로는 굴의 흙바닥이 물 위에 뜬 얇은 판으로 이어졌다.
// 둑길과 같은 두께의 돌을 굽은 길을 따라 줄지어 깔아 바위벽 속까지 밀어 넣고, 물길의 턱돌을 둑길 모서리에서부터 새로 놓는다. 홍예의 두 발에는 받침돌을, 물길 어귀에는 돌기둥과 바닥돌을 둔다.
// 자리는 (s, v, 높이)로 적는다: s = 길을 따라 온 거리(m), v = 길 가운데에서 왼쪽(바위벽 쪽)이 +. 걷는 격자(walk)의 높이 = 길 가운데의 높이이고 돌 윗면은 그보다 0~2 cm 낮다
import * as THREE from 'three';
import {rng} from './act/ruinsgeo.js';
// 길 가운데 선(hallgeo.py 의 CE), 0.5 m 마다 x-260000, 남-50000, 위-18000 (mm)
const CE=[3000,17800,450,3485,17909,455,3982,17929,457,4469,17816,455,4933,17631,451,5385,17418,445,5836,17203,439,6286,16984,432,6733,16761,425,7177,16531,419,7618,16294,412,8054,16050,404,8486,15798,397,8913,15538,390,9335,15269,383,9750,14991,376,10159,14704,369,10561,14406,361,10956,14099,354,11341,13781,347,11718,13453,340,12088,13116,334,12453,12774,327,12813,12427,320,13170,12077,313,13524,11724,306,13876,11369,299,14225,11011,292,14573,10652,285,14919,10291,278,15264,9929,271,15608,9566,264,15950,9202,258,16292,8837,251,16634,8472,244,16974,8106,237,17315,7739,230,17655,7373,223,17996,7008,216,18338,6643,209,18683,6281,202],ST=.5,NC=CE.length/3,END=20.18,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v;
const C=(i,q)=>CE[cl(i,0,NC-1)*3+q]/1e3+[260,50,18][q],nx=(i,q)=>C(cl(i,1,NC-2)+1,q)-C(cl(i,1,NC-2)-1,q);
// (s, v) -> 문서 좌표 [x, y, 길 높이, 나아가는 쪽 x, y]
export const at=(s,v)=>{const f=cl(s/ST,0,NC-1),i=Math.min(NC-2,f|0),u=f-i,o=s-f*ST,m=q=>C(i,q)+(C(i+1,q)-C(i,q))*u;let a=nx(i,0)*(1-u)+nx(i+1,0)*u,b=nx(i,1)*(1-u)+nx(i+1,1)*u;const l=Math.hypot(a,b);a/=l;b/=l;return[m(0)+a*o-b*v,m(1)+b*o+a*v,m(2),a,b]};
// 문서 좌표 -> [s, v, 길 높이]
const P=Array.from({length:NC},(_,i)=>[C(i,0),C(i,1)]);
export const sv=(x,y)=>{let d=1e9,k=0;for(let i=0;i<NC;i++){const e=(P[i][0]-x)**2+(P[i][1]-y)**2;if(e<d){d=e;k=i}}let s=k*ST;for(let n=0;n<3;n++){const p=at(s,0);s=cl(s+(x-p[0])*p[3]+(y-p[1])*p[4],0,END)}const p=at(s,0);return[s,(y-p[1])*p[3]-(x-p[0])*p[4],p[2]]};
const tab=(T,s)=>{const n=T.length;if(s<=T[0][0])return T[0].slice(1);for(let i=1;i<n;i++)if(s<T[i][0]){const u=(s-T[i-1][0])/(T[i][0]-T[i-1][0]);return T[i].slice(1).map((b,k)=>T[i-1][k+1]+(b-T[i-1][k+1])*u)}return T[n-1].slice(1)};
// 구운 빛(세제곱근). 이웃한 둑길, 옛 턱돌, 문턱의 빛그림에서 잰 값을 이었다
const LT=[[3,.134,.166,.175],[5.5,.150,.187,.197],[8,.165,.214,.224],[12,.166,.226,.234],[16,.158,.214,.219],[20.2,.163,.206,.208]],
 LK=[[2,.148,.181,.191],[4.6,.152,.194,.202],[6.2,.186,.258,.266],[7.6,.246,.352,.364],[9,.262,.372,.388],[10.5,.226,.322,.334],[12.5,.180,.259,.264],[14,.160,.226,.234],[16,.153,.214,.220],[20.2,.166,.229,.235]],
 LA=[[12.6,.190,.258,.272],[13.7,.160,.220,.230]];
// 왼쪽 바위벽 속까지 들어간 돌 끝
const VL=[[2,3.1],[4.5,3.05],[5.4,2.9],[6.1,2.55],[6.9,2.2],[7.5,2.3],[8.1,2.55],[9.3,2.55],[10,2.4],[11,2.25],[11.7,2.35],[13.1,2.35],[13.6,1.85],[14.1,1.65],[14.8,1.7],[15.3,1.9],[15.9,2.2],[16.5,2.4],[17.7,2.35],[18.9,2.65],[19.6,2.7],[20.5,2.5]];
const KI=-1.145,KO=-1.48,CX=266.9,CY=66.36;   // 턱돌의 길 쪽과 물 쪽, 둑길 포장이 끝나는 두 금
const cut=(Q,a,b,c)=>{const o=[];for(let i=0;i<Q.length;i++){const p=Q[i],q=Q[(i+1)%Q.length],d=a*p[0]+b*p[1]-c,e=a*q[0]+b*q[1]-c;if(d<=0)o.push(p);if(d<0&&e>0||d>0&&e<0){const t=d/(d-e);o.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}return o};
const area=Q=>{let a=0;for(let i=0;i<Q.length;i++){const p=Q[i],q=Q[(i+1)%Q.length];a+=p[0]*q[1]-q[0]*p[1]}return a/2};
export function causeway(p){const g=rng(77),R=(a,b)=>a+(b-a)*g(),pos=[],nor=[],col=[],irr=[],idx=[];
 // 돌 하나. Q = 위에서 본 볼록한 둘레(문서 좌표), z0~z1 = 높이, L = 빛 표, o = {gap 이음매 반폭, bev 모서리, tilt 기울기, rag 둘레의 들쭉날쭉}
 const stone=(Q,z0,z1,L,o={})=>{if(area(Q)<0)Q=Q.slice().reverse();const gp=o.gap??.011,bv=o.bev??.022,tl=o.tilt??.006,id=g();
  {const S=[];for(let i=0;i<Q.length;i++){const a=Q[(i+Q.length-1)%Q.length],b=Q[i];if(Math.hypot(a[0]-b[0],a[1]-b[1])>.02)S.push(b)}Q=S}if(Q.length<3||area(Q)<.012)return;
  {let q=Q;const W=Q.map((a,i)=>{const b=Q[(i+1)%Q.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[1]-a[1])/l,w=-(b[0]-a[0])/l,k=gp*R(.6,1.5);return[u,w,u*a[0]+w*a[1]-k]});for(const w of W)q=cut(q,...w);Q=q.filter((b,i)=>{const a=q[(i+q.length-1)%q.length];return Math.hypot(a[0]-b[0],a[1]-b[1])>.012})}if(Q.length<3||area(Q)<.009)return;
  let cx=0,cy=0;for(const q of Q){cx+=q[0]/Q.length;cy+=q[1]/Q.length}
  // 긴 변은 나눠 조금씩 이지러뜨린다
  const E=[];for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/.42)),u=[(b[1]-a[1])/l,-(b[0]-a[0])/l];for(let k=0;k<n;k++){const t=(k+(k?R(-.2,.2):0))/n,d=-(k?R(0,o.rag??.012):R(0,.010));E.push([a[0]+(b[0]-a[0])*t+u[0]*d,a[1]+(b[1]-a[1])*t+u[1]*d])}}
  const n=E.length,tx=R(-tl,tl),ty=R(-tl,tl),tz=(x,y)=>z1+(x-cx)*tx*2+(y-cy)*ty*2,in_=E.map(q=>{const l=Math.hypot(q[0]-cx,q[1]-cy),k=Math.max(.6,1-bv*R(.8,1.7)/l);return[cx+(q[0]-cx)*k,cy+(q[1]-cy)*k]}),bz=bv*R(.7,1.1);
  const V=(x,y,z,a,b,c,B)=>{const l=Math.hypot(a,b,c)||1;a/=l;b/=l;c/=l;pos.push(x,z,-y);nor.push(Math.round(a*127),Math.round(c*127),Math.round(-b*127),0);col.push((B[0]+1)*127.5,(B[1]+1)*127.5,(B[2]+1)*127.5,id*255);
   const w=sv(x,y),e=tab(L,w[0]),f=at(w[0],0),lake=-(a*f[3]+b*f[4]),side=a*-f[4]+b*f[3];let k=c>.5?1:.60+.24*Math.max(0,lake)-.10*Math.max(0,-lake)+.10*Math.max(0,-side);if(L===LT)k*=1-.20*cl((w[1]-(tab(VL,w[0])[0]-1.0))/.8);if(o.k)k*=o.k;irr.push(cl(e[0]*k)*255,cl(e[1]*k)*255,cl(e[2]*k)*255,255);return pos.length/3-1};
  const c0=V(cx,cy,tz(cx,cy)+.002,-tx*2,-ty*2,1,[0,0,1]),T=in_.map(q=>V(q[0],q[1],tz(q[0],q[1]),-tx*2,-ty*2,1,[.97,0,1]));
  for(let i=0;i<n;i++){const j=(i+1)%n,a=E[i],b=E[j],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,u=(b[1]-a[1])/l,w=-(b[0]-a[0])/l;idx.push(c0,T[i],T[j]);
   const A=V(in_[i][0],in_[i][1],tz(...in_[i]),u*.6,w*.6,1,[1,0,1]),B=V(in_[j][0],in_[j][1],tz(...in_[j]),u*.6,w*.6,1,[1,0,1]),D=V(a[0],a[1],tz(...a)-bz,u,w,.25,[1,-1,1]),F=V(b[0],b[1],tz(...b)-bz,u,w,.25,[1,1,1]),G=V(a[0],a[1],z0,u,w,0,[1,-1,-1]),H=V(b[0],b[1],z0,u,w,0,[1,1,-1]);idx.push(A,D,F,A,F,B,D,G,H,D,H,F)}};
 const box=(s0,s1,v0,v1)=>[at(s0,v0),at(s1,v0),at(s1,v1),at(s0,v1)].map(q=>[q[0],q[1]]);
 // 둑길 포장이 끝나는 금 밖으로만 놓는다. 둑길의 모퉁이에 걸친 돌은 둘로 나뉜다
 const lay=(Q,z0,z1,L,o)=>{if(!Q.some(q=>q[0]<CX&&q[1]>CY))return stone(Q,z0,z1,L,o);const a=cut(Q,-1,0,-CX),b=cut(cut(Q,1,0,CX),0,1,CY);if(a.length>2)stone(a,z0,z1,L,o);if(b.length>2)stone(b,z0,z1,L,o)};
 // ---- 포장돌: 길을 가로지르는 줄마다 이음매를 엇갈린다. 끝줄은 문턱의 둥근 금을 따른다
 const last=v=>END-(Math.sqrt(6.74*6.74-v*v)-6.72);let S=1.7,old=[];const J=[S];while(S<19.2){S+=R(.50,.74);J.push(S)}J.push(END);if(J[J.length-1]-J[J.length-2]<.45)J.splice(J.length-2,1);
 for(let r=0;r<J.length-1;r++){const s0=J[r],s1=J[r+1],sm=(s0+s1)/2,e=r===J.length-2,vm=tab(VL,sm)[0],B=[KI];let v=KI;while(v<vm-.02){let w=R(.52,1.22);if(vm-v-w<.42)w=vm-v;if(w>1.45)w/=2;let q=v+w;if(e)q=v<1?1.47:vm;else for(let t=0;t<4&&old.some(x=>Math.abs(x-q)<.13);t++)q+=.15;if(q>vm-.25)q=vm;v=q;B.push(v)}old=B;
  const wob=B.map(()=>[R(-.018,.018),R(-.018,.018)]);
  for(let i=0;i<B.length-1;i++){const a=B[i]+(i?wob[i][0]:0),b=B[i+1]+wob[i+1][0],c=e?v=>last(v):()=>s1,Q=[at(s0,a),at(c(a),a),at(c(b),b),at(s0,b)].map(q=>[q[0],q[1]]),z=at(sm,0)[2]-(e?.024:R(.002,.018)-.022*cl((5-sm)/1.2));lay(Q,z-R(.36,.46),z,LT)}}
 // 이음매 밑의 젖은 흙: 줄눈으로 굴의 밝은 바닥이 비치지 않게 어두운 한 겹을 깐다
 {const D=[];for(let s=3.4;s<=20.41;s+=.5)D.push(s);let b=0;for(let i=0;i<D.length;i++){const m=tab(VL,D[i])[0];for(const v of[KI-.08,m-.05]){const q=at(D[i],v);pos.push(q[0],q[2]-.13,-q[1]);nor.push(0,127,0,0);col.push(127,127,127,90);irr.push(20,25,26,255);const k=pos.length/3-1;if(!i&&v<0)b=k}if(i){const k=b+i*2;idx.push(k-2,k,k+1,k-2,k+1,k-1)}}}
 // ---- 턱돌: 둑길 모서리에서 문까지 한 줄로 잇는다. 덮개돌(s 15.6~16.2)은 그 위에 얹힌다
 const K=[];{let s=2.0;while(s<20.05){let e=s+R(.78,1.22);if(e>19.6)e=20.26;K.push([s,e]);s=e}}
 for(const[a,b]of K){const m=(a+b)/2,z=at(m,0)[2],low=b<6.0;lay(box(a,b,KO,KI),low?18.02:17.30,z+R(.040,.058),LK,{rag:.008,bev:.026,tilt:.003})}
 // 물에 선 턱돌 밑의 받침벽: 켜마다 이음매를 엇갈린다
 for(const[z0,z1,d]of[[17.42,18.01,.03],[16.75,17.41,.06],[15.8,16.74,.10]])for(let s=2.0;s<5.6;){const e=s+R(.7,1.15);lay(box(s,Math.min(e,5.65),KO-d,KI+.05),z0,z1,LK,{k:.92,tilt:0});s=e}
 for(let s=5.55;s<12.7;){const e=s+R(1.,1.5);stone(box(s,Math.min(e,12.75),-2.44,-2.10),15.8,17.70,LK,{k:.72,tilt:0});s=e}   // 물길 바깥 벽의 밑동
 // 물길 바깥 벽: 빛그림이 새까맣게 구워지고 물가에 흰 실금이 비치던 옛 벽을 조금 더 큰 돌로 감싼다
 for(let s=5.84;s<12.7;){let e=s+R(.95,1.35);if(e>12.2)e=12.78;const z=at((s+e)/2,0)[2];stone(box(s,e,-2.36,-2.075),17.62,z+R(.022,.036),LK,{k:.90,rag:.007,bev:.026,tilt:.002,gap:.007});s=e}
 // ---- 벽 밑에 떨어진 돌: 바위벽의 밑동이 포장돌과 만나는 모난 자리를 덮는다. 걷는 폭(v < 1.7) 밖에만 둔다
 for(const[s,v,w,l,h]of[[6.45,2.28,.40,.52,.30],[6.88,2.02,.34,.40,.20],[7.18,2.20,.46,.36,.34],[7.62,2.24,.26,.30,.13],[10.9,2.12,.36,.44,.22],[11.35,2.16,.30,.28,.14],[14.35,1.80,.34,.40,.24],[16.3,2.28,.40,.34,.20],[18.7,2.40,.36,.50,.26]]){const q=at(s,v),t=R(0,3),k=6,Q=[];for(let i=0;i<k;i++){const a=t+(i+R(-.22,.22))*6.2832/k,x=Math.cos(a)*w*.56*R(.85,1.1),y=Math.sin(a)*l*.56*R(.85,1.1);Q.push([q[0]+x,q[1]+y])}stone(Q,q[2]-.25,q[2]+h,LT,{bev:.05,tilt:.13,gap:.002,rag:.03})}
 // ---- 물길 어귀: 바닥돌과 두 돌기둥
 stone(box(4.98,5.56,-2.50,KO-.02),15.8,17.40,LK,{k:.8});
 for(const[v0,v1]of[[-2.58,-2.09],[KO-.05,KI+.06]]){const s0=5.30,s1=5.86,z=at(5.6,0)[2];if(v0<-2)stone(box(s0,s1,v0,v1),15.8,17.98,LK,{k:.85,tilt:0});stone(box(s0,s1,v0,v1),17.99,z+.21,LK,{tilt:.002,gap:.004});stone(box(s0-.05,s1+.05,v0-.05,v1+.05),z+.21,z+.33,LK,{bev:.034,tilt:.002,gap:.002})}
 // 분수실 벽을 지나는 물길의 바깥 옆: 벽돌이 비어 하늘이 희게 새던 틈을 막는다
 stone(box(19.35,20.52,-3.0,-2.11),16.4,18.13,LK,{k:1.5,tilt:0,gap:.002});
 // ---- 바깥 홍예의 받침돌
 stone(box(12.68,13.64,1.84,2.62),17.8,18.43,LA,{bev:.034});stone(box(12.75,13.56,1.90,2.55),18.43,18.72,LA,{bev:.04,gap:.004});
 stone(box(12.68,13.64,-2.80,-2.10),17.0,18.44,LA,{bev:.034});stone(box(12.75,13.56,-2.72,-2.10),18.44,18.74,LA,{bev:.04,gap:.004});
 hush(p.meshes);const geo=new THREE.BufferGeometry(),A=(n,a,k,q)=>geo.setAttribute(n,new THREE.BufferAttribute(a,k,q));A('position',new Float32Array(pos),3);A('normal',new Int8Array(nor),4,true);A('col',new Uint8Array(col),4,true);A('irr',new Uint8Array(irr),4,true);geo.setIndex(new THREE.BufferAttribute(new Uint16Array(idx),1));geo.computeBoundingSphere();
 // 이름이 hallgate 로 시작하면 main.js 가 가림 표(vis.json)의 서명에 넣지 않는다: 표는 그대로 쓰이고 이 돌은 늘 그린다
 p.meshes.push({name:'hallgate_way',mat:'way_st',geo});return idx.length/3}
// 새 돌에 덮이는 옛 형상: 흙바닥은 돌 밑으로 내리고, 옛 턱돌은 지운다
function hush(L){for(const m of L){if(m.name==='tube1'||m.name==='mouth'){const a=m.geo.attributes.position.array;for(let i=0;i<a.length;i+=3){const x=a[i],y=-a[i+2];if(x>260.5&&x<=266.4&&y>68.2&&y<71&&Math.abs(a[i+1]-18.42)<.13){a[i+1]-=.30;continue}   // 둑길 왼쪽 벽 밑으로 비어져 나온 갈색 흙
   if(x<264.5||x>281||y<53||y>71)continue;const[s,v,z]=sv(x,y),h=a[i+1]-z;if(v<-1.455||v>tab(VL,s)[0]+.1||h<-.2||h>.13)continue;a[i+1]=z-.45+Math.min(0,h)*.3}
  // 홍예 왼발 앞의 바위 턱을 낮춰 받침돌이 포장돌 위에 서게 한다
  // 그 옆의 막은 벽은 법선이 굴 안쪽을 보고 있어 앞에서 새까맣게 보인다. 앞을 보게 뒤집는다
  if(m.name==='mouth'){const N=m.geo.attributes.normal,n=N.array,K=m.geo.attributes.col;for(let i=0,j=0;i<a.length;i+=3,j+=N.itemSize){if(a[i]<272.5||a[i]>276.5)continue;const[s,v]=sv(a[i],-a[i+2]);if(s<12.6||s>13.4)continue;const q=at(s,0),d=n[j]*q[3]-n[j+2]*q[4];if(d>64)for(let c=0;c<3;c++)n[j+c]=-n[j+c];if(v>0)for(let c=0;c<3;c++)K.array[i/3*K.itemSize+c]*=1.12}}
  if(m.name==='mouth')for(let i=0;i<a.length;i+=3){const x=a[i],y=-a[i+2];if(x<271||x>276||y<59||y>66)continue;const[s,v,z]=sv(x,y),h=a[i+1]-z,k=cl((s-11)/.8)*cl((13.9-s)/.3);if(k<=0||v<1.2||v>2.9||h<-.1||h>.62)continue;a[i+1]-=k*(h+.12)*cl((.62-h)/.2)}}
 else if(m.name==='hallE'||m.name==='hall'){const a=m.geo.attributes.position.array,I=m.geo.index.array,M=new Map(),far=i=>a[i*3]>281||a[i*3+2]<-68.5||a[i*3+2]>-54||a[i*3]<266||Math.hypot(a[i*3]-283.56,a[i*3+2]+51.4)<6.84,f=i=>{let q=M.get(i);if(!q){q=sv(a[i*3],-a[i*3+2]);q.push(a[i*3+1]);M.set(i,q)}return q};
  for(let i=0;i<I.length;i+=3){if(far(I[i]))continue;const t=[f(I[i]),f(I[i+1]),f(I[i+2])];if(t.every(q=>q[1]>-2.37&&q[1]<-2.05&&q[3]>17.55&&q[3]<18.47)&&t.some(q=>q[0]<12.8)){I[i+1]=I[i+2]=I[i];continue}if(!t.every(q=>q[1]>-1.51&&q[1]<-1.11&&q[3]<18.52)||t.every(q=>q[3]<17.476))continue;const s=(t[0][0]+t[1][0]+t[2][0])/3;if(s>15.55&&s<16.27&&!t.some(q=>q[1]>-1.2||q[3]<18.14))continue;I[i+1]=I[i+2]=I[i]}}}}
