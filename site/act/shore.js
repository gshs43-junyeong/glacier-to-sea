// 바닷가에 사는 것: 물웅덩이 가를 종종걸음치는 물떼새 한 떼와, 젖은 모래에 구멍을 파고 사는 게.
// 몸이 다가가면 게는 옆걸음으로 제 구멍에 숨고 새는 앞으로 달려 비킨다. 손으로 모래를 두드리면 울림이 닿는 차례로 게가 집게를 들고 새가 한 걸음 뛴다. 숨을 보내면 게는 엎드려 밀리고 새는 함께 날아올라 바다를 한 바퀴 돌고 앉는다
// 형상과 셰이더는 shoregeo.js. 그리기 호출은 넷(가까운 새, 먼 새, 게, 땅의 자국)
import * as THREE from 'three';
import {gk} from './field.js';
import {birdGeo,CLR} from './lifegeo.js';
import {WADER_V,WADER_F,crabGeo,CRAB_V,CRAB_F,markGeo,MARK_V,MARK_F} from './shoregeo.js';
import {TIDE} from './ruinsgeo.js';
let sd_=771203;const rnd=()=>{sd_=sd_+0x6D2B79F5|0;let t=Math.imul(sd_^sd_>>>15,1|sd_);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},rr=(a,b)=>a+rnd()*(b-a),cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)},PI=Math.PI,TAU=2*PI,wrap=a=>{a=(a+PI)%TAU;return(a<0?a+TAU:a)-PI},hyp=(x,y,z=0)=>Math.sqrt(x*x+y*y+z*z);
const real=o=>{for(const k in o)if(typeof o[k]==='number'){const v=o[k];o[k]=v+.5;o[k]=v}return o};   // 처음부터 소수 칸으로 만든다(life.js 와 같은 까닭)
const NB=26,NC=36,L0=.225,LEG=.275;   // 새 마릿수, 게 마릿수, 새 몸길이(m), 서는 높이(몸길이의 배)
const X0=390,X1=416,Z0=-101,Z1=-80,ST=.25;   // 사는 곳(three 좌표)
export default function(act){
 const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),eye=V(),old=V(1e6),tA=V(),tB=V(),w3=V();let zone=null,BN,BF,CR,MK,UN,T=0,spd=0,near_=false,fr=0,W=null;
 const GX=Math.round((X1-X0)/ST)+1,GZ=Math.round((Z1-Z0)/ST)+1,H=new Float32Array(GX*GZ).fill(-9);let ready=false;const wet=[],birds=[],crabs=[],path=[];
 // 걷는 바닥의 높이표. 돌과 바깥은 -9
 function hAt(x,z){const u=(x-X0)/ST,v=(z-Z0)/ST,i=Math.floor(u),j=Math.floor(v);if(i<0||j<0||i>GX-2||j>GZ-2)return-9;const o=j*GX+i,a=H[o],b=H[o+1],c=H[o+GX],d=H[o+GX+1];if(a<-8||b<-8||c<-8||d<-8)return-9;const p=u-i,q=v-j;return(a*(1-p)+b*p)*(1-q)+(c*(1-p)+d*p)*q}
 const toPath=(x,z)=>{let m=1e9;for(let i=0;i+1<path.length;i++){const a=path[i],b=path[i+1],dx=b.x-a.x,dz=b.z-a.z,k=cl(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz));m=Math.min(m,hyp(a.x+dx*k-x,a.z+dz*k-z))}return m};
// 걷는 바닥은 거칠어 모래 물결과 10 cm 까지 어긋난다. 발이 묻히지 않게 형상에서 찍은 높이(land.js)를 쓰고, 돌이 솟은 칸은 뺀다
 function*survey(){const lo=act.Z.ruins.low;for(const p of act.W.tour)if(p[0]>390&&p[0]<430&&p[1]<8){path.push({x:p[0],z:p[2]});if(p[0]>412)break}
  for(let j=0;j<GZ;j++){for(let i=0;i<GX;i++){const x=X0+i*ST,z=Z0+j*ST,f=act.floor(x,z,1.4),g=lo?.(x,z),r=lo?.solid(x,z),y=g!=null&&f!=null&&Math.abs(g-f)<.3?g:f;H[j*GX+i]=y==null||y>4||r!=null&&r>y+.015?-9:y}if(j%6===5)yield}
  const wl=TIDE.y>-5?TIDE.y:1.02,cs=[];
  for(let j=1;j<GZ-1;j++)for(let i=1;i<GX-1;i++){const x=X0+i*ST,z=Z0+j*ST,y=H[j*GX+i];if(y<-8)continue;let ok=true;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const h=H[(j+b)*GX+i+a];if(h<-8||Math.abs(h-y)>.13)ok=false}if(!ok)continue;
   if(y>wl-.035&&y<wl+.17)wet.push({x,y,z});if(y>wl+.10&&y<2.15)cs.push({x,y,z})}yield;
  for(const q of wet){q.n=0;for(const o of wet)if(Math.abs(o.x-q.x)<2.2&&Math.abs(o.z-q.z)<2.2)q.n++}yield;   // 떼가 다 설 만큼 넓은 물가인지
  // 게 구멍: 길 양옆 0.8~5 m, 서로 45 cm 넘게. 걷는 눈에 드는 길가일수록 배다
  for(let n=0;n<9000&&crabs.length<NC;n++){const c=cs[Math.floor(rnd()*cs.length)];if(!c)break;const x=c.x+rr(-.12,.12),z=c.z+rr(-.12,.12),d=toPath(x,z);if(d<.75||d>5||rnd()>Math.exp(-(d-.75)/1.7))continue;let ok=true;for(const o of crabs)if(hyp(o.hx-x,o.hz-z)<.45){ok=false;break}if(!ok)continue;const y=hAt(x,z);if(y<-8)continue;
   const s=rr(.060,.094);crabs.push(real({hx:x,hy:y,hz:z,x,y,z,s,st:0,yaw:rr(0,TAU),ph:rnd()*6,am:0,v:0,dir:1,gx:x,gz:z,gt:rr(0,3),mt:0,del:0,rs:0,rt:0,rv:0,hd:1,hh:.34,eat:0,ep:rnd()*6,fl:0,sink:0,tilt:0,nx:0,nz:0,seed:rnd()*.99,nerve:rr(.8,1.3),wx:0,wz:0,wt:0,open:0,id:crabs.length,g:0,run:0}))}yield;
  for(const c of crabs){place(c,rr(.15,.6));c.yaw=rr(0,TAU)}
  // 새: 길에서 가장 잘 보이는 웅덩이 가에 모여 있다
  let b0=wet[0],m=1e9;for(const q of wet){const d=Math.abs(toPath(q.x,q.z)-4.2)+hyp(q.x-405.5,q.z+92.4)*.35+Math.max(0,60-q.n)*.05;if(d<m){m=d;b0=q}}if(b0)Object.assign(C,b0);
  for(let i=0;i<NB&&b0;i++){const q=pickWet(C.x,C.z,2.6,birds)||b0;birds.push(real({x:q.x+rr(-.1,.1),y:q.y+LEG*L0,z:q.z+rr(-.1,.1),gy:q.y,vx:0,vy:0,vz:0,yaw:rr(0,TAU),pit:.1,rol:0,hy:0,hp:0,ty:0,look:rr(0,1.5),st:0,nx:0,nz:0,mode:rnd()<.6?2:0,mt:rr(.2,1.4),gx:q.x,gz:q.z,v:0,ph:rnd()*6,am:0,leg:LEG,L:L0*rr(.93,1.07),seed:rnd()*.99,nerve:rr(.8,1.25),sl:0,del:0,t:0,lag:rr(-.27,.27),ol:rr(-1,1),ou:rr(-1,1),F:1,A:0,wp:0,g1:.1,g2:.1,tl:0,a1:0,a2:0,fd:1,tw:0,be:0,gt:rr(.5,1.5),gm:0,phi:0,ax:0,az:0,ay:0,x0:0,y0:0,z0:0,vx0:0,vy0:0,vz0:0,x1:0,y1:0,z1:0,T1:1,ux:0,uz:0,settle:9,pk:0,pp:rnd(),sx:0,sy:0,sz:0,id:i,wx:0,wy:0,wz:0,hop:0,esc:0}))}ready=true}
 const C={x:405,y:1,z:-92},pickWet=(x,z,r,sp,away)=>{let b=null,m=-1e9;for(let n=0;n<14;n++){const q=wet[Math.floor(rnd()*wet.length)];for(let k=0,c=q;k<1;k++){if(!c)break;const d=hyp(c.x-x,c.z-z);if(d>r){n-=.93;continue}let s=rnd()*.8-(sp?0:Math.max(0,60-c.n)*.05);if(away)s+=hyp(c.x-away.x,c.z-away.z)*.9;if(sp){let e=9;for(const o of sp)e=Math.min(e,hyp(o.gx-c.x,o.gz-c.z));s+=Math.min(e,.6)*4-(e<.28?3:0)}if(s>m){m=s;b=c}}}return b};
 // ---------- 나는 길: 웅덩이에서 바다로 나가 도는 고리. 돌기둥과 난파선 위로는 높이를 올린다
 const RN=64,RY=new Float32Array(RN),RC={x:413,z:-97,a:10,b:7};let th=0,tw_=1,fw=0,up=0,fly0=-99,calm=0,called=-9;
 function clear(x,y,z){const g=CLR.ruins;if(!g)return 9;if(!g.a){const s=g.s,a=g.a=new Uint8Array(s.length);for(let i=0;i<a.length;i++)a[i]=s.charCodeAt(i)-48}const i=Math.round((x-g.o[0])/2),j=Math.round((y-g.o[1])/2),k=Math.round((z-g.o[2])/2);if(i<0||j<0||k<0||i>=g.n[0]||j>=g.n[1]||k>=g.n[2])return 9;return g.a[(k*g.n[1]+j)*g.n[0]+i]*.6}
 for(let i=0;i<RN;i++){const t=i/RN*TAU,x=RC.x+RC.a*Math.cos(t),z=RC.z-RC.b*Math.sin(t);let y=2.9-.7*Math.cos(t)+.5*Math.sin(3*t);for(let n=0;n<16&&Math.min(clear(x,y,z),clear(x+1.5,y,z),clear(x-1.5,y,z),clear(x,y,z+1.5),clear(x,y,z-1.5))<2.1;n++)y+=.5;RY[i]=y}
 for(let n=0;n<4;n++){const o=RY.slice();for(let i=0;i<RN;i++)RY[i]=Math.max(o[i],(o[(i+RN-2)%RN]+o[(i+RN-1)%RN]+o[i]+o[(i+1)%RN]+o[(i+2)%RN])/5)}
 const ringAt=(t,o)=>{const u=((t/TAU)%1+1)%1*RN,i=Math.floor(u)%RN,f=u-Math.floor(u);return o.set(RC.x+RC.a*Math.cos(t),RY[i]*(1-f)+RY[(i+1)%RN]*f,RC.z-RC.b*Math.sin(t))};
 function flush(from,s,dl){if(!birds.length)return;const first=!fw;let n=0,cx=0,cz=0;for(const b of birds){cx+=b.x;cz+=b.z}cx/=birds.length;cz/=birds.length;
  for(const b of birds)if(b.st===0||b.st===4){b.st=1;b.t=0;b.del=(dl?dl(b):.02+hyp(b.x-from.x,b.z-from.z)*.045)+rr(0,.13);const x=b.x-from.x,z=b.z-from.z,l=hyp(x,z)||1;b.ux=x/l;b.uz=z/l;n++}
  if(!n)return;if(first){fw=1;up=0;fly0=T;calm=rr(7.5,9);let m=1e9;for(let i=0;i<48;i++){ringAt(i/48*TAU,tA);const d=hyp(tA.x-cx,tA.z-cz);if(d<m){m=d;th=i/48*TAU}}const dx=cx-from.x,dz=cz-from.z;tw_=(-Math.sin(th)*dx*RC.a-Math.cos(th)*dz*RC.b)>=0?1:-1;th+=tw_*.12}else calm+=2.5}
 // 놀라 뛰기: 제자리에서 날개를 한 번 펴고 한 걸음 옆에 내린다
 function hop(b,from){if(b.st!==0)return;const q=pickWet(b.x,b.z,1.7,birds,from);if(!q)return;b.st=4;b.t=0;b.hop=1;arc(b,q.x+rr(-.1,.1),q.z+rr(-.1,.1),.40,2.3)}
 function arc(b,x,z,T1,vy){const y=hAt(x,z);b.x0=b.x;b.y0=b.y;b.z0=b.z;b.x1=x;b.gy=y<-8?b.gy:y;b.y1=b.gy+LEG*b.L;b.z1=z;b.gx=x;b.gz=z;const dx=x-b.x,dz=z-b.z,l=hyp(dx,dz)||1;b.T1=T1+l*.10;b.vx0=dx/b.T1;b.vy0=vy;b.vz0=dz/b.T1;b.ux=dx/l;b.uz=dz/l}
 // ---------- 새 한 마리
 const damp=(a,b,r,dt)=>b+(a-b)*Math.exp(-r*dt);
 function ground(b,dt){b.t+=dt;b.settle+=dt;const ex=b.x-eye.x,ez=b.z-eye.z,d=hyp(ex,ez);let cr=0;
  if(b.st===1){b.del-=dt;cr=sm(.20,.03,b.del);b.v*=Math.exp(-dt*12);if(b.del<=0){b.st=2;b.t=0;b.vx=b.ux*2.6+b.vx*.3;b.vz=b.uz*2.6+b.vz*.3;b.vy=3.0;b.A=1.1;b.wp=.2;b.F=.1;
    if(T-called>.13&&d<40){called=T;act.sfx('wing_burst',{pos:tA.set(b.x,b.y,b.z),gain:.42,pitch:1.7});if(T-fly0<.5)act.sfx('wader_call',{pos:tA,gain:.9})}if(d<12)act.fx.emit({pos:tA.set(b.x,b.gy+.02,b.z),vel:tB.set(-b.ux*.3,.6,-b.uz*.3),n:4,kind:2,spread:.35,jitter:.04,size:.006,life:.5,alpha:.5});return}}
  else{b.mt-=dt;b.look-=dt;
   // 겁: 가까워지면 등을 돌려 달리고, 바싹 붙거나 뛰어들면 떼가 함께 뜬다
   const lim=(2.3+1.5*spd)*b.nerve;if(d<(1.35+.5*Math.max(0,spd-1.8))*b.nerve&&spd>.3||d<lim*.8&&spd>2.6){flush(eye,1);return}
   if(d<lim&&(b.mode!==1||b.esc<=0)){const q=pickWet(b.x+ex/d*1.6,b.z+ez/d*1.6,1.9,birds,eye);if(q){b.gx=q.x+rr(-.1,.1);b.gz=q.z+rr(-.1,.1);b.mode=1;b.mt=4;b.esc=rr(.5,1.1)}}b.esc-=dt;
   if(b.mt<=0){const k=rnd();if(hyp(b.x-C.x,b.z-C.z)>2.6||k<.42){const q=pickWet(C.x,C.z,2.4,birds);if(q){b.mode=1;b.mt=5;b.gx=q.x+rr(-.12,.12);b.gz=q.z+rr(-.12,.12)}}else if(k<.85){b.mode=2;b.mt=rr(.8,2.2)}else{b.mode=0;b.mt=rr(.5,1.6)}}
   let to=0;if(b.mode===1){const dx=b.gx-b.x,dz=b.gz-b.z,l=hyp(dx,dz);if(l<.07){b.mode=rnd()<.7?2:0;b.mt=rr(.6,2.)}else{b.yaw+=wrap(Math.atan2(dx,dz)-b.yaw)*(1-Math.exp(-dt*13));to=(b.esc>0?1.75:rr(.95,1.05)*(.75+.5*b.seed))*cl(l*5,.25,1)}}
   b.v=damp(b.v,to,to>b.v?14:18,dt);
   if(b.v>.02){const x=b.x+Math.sin(b.yaw)*b.v*dt,z=b.z+Math.cos(b.yaw)*b.v*dt,y=hAt(x,z);if(y>-8&&Math.abs(y-b.gy)<.10&&y>.90){b.x=x;b.z=z;b.gy=damp(b.gy,y,30,dt)}else{b.v=0;b.mode=0;b.mt=rr(.1,.5)}}}
  b.am=damp(b.am,cl(b.v/.8),16,dt);b.ph=(b.ph+dt*TAU*Math.min(b.v/(.60*b.L),7.6))%TAU;   // 보폭보다 빨리 갈 때는 발이 물레처럼 흐려진다
  // 쪼기: 부리를 재봉틀처럼 찍고, 달릴 때는 고개를 낮게 앞으로 둔다
  let p=.10,hp=-.05,cy=0;if(b.mode===2&&b.st===0){b.pp+=dt;const c=b.pp%1.5;if(c<.95){const s=.5+.5*Math.sin(c*TAU*4.2-1.57);p=-.62-.16*s;hp=.62+.25*s;b.pk=1;if(b.pp-dt<=0||(b.pp-dt)%1.5>c)b.yaw+=rr(-.6,.6)}else{p=-.2;hp=.3}cy=.25}else if(b.v>.2){p=-.02;hp=.10}if(b.st===1){p=.28;hp=.1}
  if(b.look<=0){b.look=rr(.3,1.6);b.ty=d<9&&rnd()<.5?cl(wrap(Math.atan2(-ex,-ez)-b.yaw),-1.3,1.3):rr(-1,1)}const by=b.mode===0?b.ty:0;b.hy+=wrap(by-b.hy)*(1-Math.exp(-dt*24));b.hp=damp(b.hp,hp,22,dt);b.pit=damp(b.pit,p-cr*.25,18,dt);b.rol*=Math.exp(-dt*14);
  const ld=b.settle<1?.5*Math.exp(-b.settle*7)+.22*Math.exp(-(((b.settle-.38)/.09)**2)):0;b.F=1-ld;b.a1=.9*sm(.3,.05,b.settle);b.a2=b.a1*.8;b.tl=ld;b.leg=LEG*(1-.45*cr-.22*cy);b.y=b.gy+b.leg*b.L+.008*b.am*Math.sin(b.ph*2);b.fd=b.F;b.tw=b.ph;b.be=b.am;b.phi=0;b.vx=Math.sin(b.yaw)*b.v;b.vz=Math.cos(b.yaw)*b.v;b.vy=0;
  if((fr+b.id)%4===0){const s=UN.sd.value,l=hyp(s.x,s.z)||1,dx=-s.x/l,dz=-s.z/l,y=hAt(b.x+dx*.5,b.z+dz*.5),g=y>-8?cl((b.gy-y)/.5,-.3,.3):0;b.nx=dx*g;b.nz=dz*g}}   // 그림자가 눕는 쪽의 땅 기울기
 function flap(b,dt,F,A,hz,g,tail){b.A=damp(b.A,A,A>b.A?26:9,dt);b.F=damp(b.F,F,F<b.F?30:15,dt);b.wp=(b.wp+dt*hz*TAU)%TAU;b.g1=damp(b.g1,g,7,dt);const c=Math.cos(b.wp),u=Math.max(0,-Math.sin(b.wp-.25)),a=b.A;b.a1=b.g1+a*(c*.92+.10);b.a2=b.g1+a*1.28*Math.cos(b.wp-.62)+a*.04;b.fd=Math.min(1,b.F+(1-b.F)*.5*Math.min(a,1)*u);b.tw=.5*a*Math.sin(b.wp-.35);b.be=.62*a*Math.sin(b.wp-.45)+.10;b.phi=-a*c*.055*b.L;b.tl=tail}
 function air(b,dt){b.t+=dt;const boost=sm(.85,.2,b.t);if((fr+b.id)%3===0){act.windAt(tA.set(b.x,b.y,b.z),w3);b.wx=w3.x;b.wy=w3.y;b.wz=w3.z}
  // 고리 위의 제 자리. 앞뒤로 어긋나 있어 몸을 눕히는 물결이 떼를 훑고 지나간다
  const t=th+b.lag*(1+.35*Math.sin(T*.9+b.seed*20)),wd=1+.35*Math.sin(th*2.+1);ringAt(t,tA);ringAt(t+tw_*.05,tB).sub(tA).normalize();const s=b.ol*1.75*wd+.35*Math.sin(T*1.3+b.seed*31),h=b.ou*.85*wd+.30*Math.sin(T*1.7+b.seed*47);
  const px=tA.x+tB.z*s-b.x,py=tA.y+h-b.y,pz=tA.z-tB.x*s-b.z,l=hyp(px,py,pz),k=Math.min(1,3.4/Math.max(l,.01)),v=8*Math.min(up,1);let ax=(px*k*2.3+tB.x*v-b.vx)*2.7,ay=(py*k*2.6+tB.y*v-b.vy)*3.,az=(pz*k*2.3+tB.z*v-b.vz)*2.7;
  if((fr+b.id)%2===0){let sx=0,sy=0,sz=0;for(let i=0;i<birds.length;i++){const o=birds[i];if(o===b||o.st!==2)continue;const x=b.x-o.x,y=b.y-o.y,z=b.z-o.z,q=x*x+y*y+z*z;if(q<.42){const e=(1-q/.42)*7/Math.sqrt(q+.01);sx+=x*e;sy+=y*e;sz+=z*e}}b.sx=sx;b.sy=sy;b.sz=sz}ax+=b.sx;ay+=b.sy;az+=b.sz;
  if(boost>0){ax=ax*(1-boost*.8)+b.ux*5*boost;az=az*(1-boost*.8)+b.uz*5*boost;ay=ay*(1-boost*.7)+6.5*boost}
  {const x=b.x-eye.x,y=b.y-eye.y,z=b.z-eye.z,e=hyp(x,y,z);if(e<3.4){const q=(3.4-e)*7/Math.max(e,.3);ax+=x*q;ay+=Math.abs(y)*q*.4+(3.4-e)*2;az+=z*q}}
  const m=hyp(ax,ay,az);if(m>17){ax*=17/m;ay*=17/m;az*=17/m}b.vx+=(ax+b.wx*1.5)*dt;b.vy+=(ay+b.wy)*dt;b.vz+=(az+b.wz*1.5)*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
  const hv=hyp(b.vx,b.vz);if(hv>.4)b.yaw+=wrap(Math.atan2(b.vx,b.vz)-b.yaw)*(1-Math.exp(-dt*(boost>.3?7:12)));const al=ax*Math.cos(b.yaw)-az*Math.sin(b.yaw);b.rol=damp(b.rol,cl(-Math.atan(al/9.8*1.75)*(1-boost*.7),-1.35,1.35),8,dt);b.pit=damp(b.pit,Math.atan2(b.vy,hv+1.2)*.7+boost*.5,9,dt);
  b.gt-=dt;if(b.gt<=0){b.gm^=1;b.gt=b.gm?rr(.12,.32):rr(.7,1.6)}const gl=b.gm&&!boost&&b.vy<1;b.hy=damp(b.hy,cl(-b.rol*.2,-.4,.4),8,dt);b.hp=damp(b.hp,b.pit*.6,12,dt);b.leg*=Math.exp(-dt*(b.t<.16?2:14));
  flap(b,dt,gl?.10:.02,gl?0:.72+.36*boost,9.2+2.4*boost,gl?.12:.06,boost*.7+Math.abs(b.rol)*.25+.05);
  // 한 바퀴를 거의 돌면 앞에 온 새부터 하나씩 떼를 떠나 내린다
  if(T-fly0>calm&&rnd()<dt*4){if(!b.landQ){const q=b.landQ=pickWet(C.x,C.z,3.2,birds);if(q){b.gx=q.x;b.gz=q.z}}const q=b.landQ;if(!q)return;const x=q.x-b.x,z=q.z-b.z,e=hyp(x,z);if(e<13&&e>3&&(x*b.vx+z*b.vz)>e*hv*.35){b.landQ=null;b.st=3;b.t=0;arc(b,q.x+rr(-.12,.12),q.z+rr(-.12,.12),0,0);b.T1=Math.max(.9,hyp(x,b.y1-b.y,z)/(8.6*.42));b.vx0=b.vx;b.vy0=b.vy;b.vz0=b.vz}}}
 function glide(b,dt){b.t+=dt;const k=cl(b.t/b.T1),k2=k*k,k3=k2*k,h1=2*k3-3*k2+1,h2=k3-2*k2+k,h3=3*k2-2*k3,h4=k3-k2,T1=b.T1,hp_=b.st===4,ex=b.ux*(hp_?.5:1.1),ez=b.uz*(hp_?.5:1.1),ey=hp_?-1.6:-.15,ox=b.x,oy=b.y,oz=b.z;
  b.x=b.x0*h1+b.vx0*T1*h2+b.x1*h3+ex*T1*h4;b.y=b.y0*h1+b.vy0*T1*h2+b.y1*h3+ey*T1*h4;b.z=b.z0*h1+b.vz0*T1*h2+b.z1*h3+ez*T1*h4;if(dt>0){b.vx=(b.x-ox)/dt;b.vy=(b.y-oy)/dt;b.vz=(b.z-oz)/dt}
  const e=sm(.5,.95,k),hv=hyp(b.vx,b.vz);if(hv>.3)b.yaw+=wrap(Math.atan2(b.vx,b.vz)-b.yaw)*(1-Math.exp(-dt*9));b.pit=damp(b.pit,(1-e)*Math.atan2(b.vy,hv+1)*.6+e*.62+(hp_?.2:0),12,dt);b.rol*=Math.exp(-dt*7);b.hp=damp(b.hp,b.pit*.8,14,dt);b.hy*=Math.exp(-dt*9);b.leg=LEG*(hp_?1:sm(.6,.9,k));flap(b,dt,.04,hp_?.95:.30+.65*e,hp_?11:8+3*e,.12+.2*e,.15+.8*e);
  if(k>=1){b.st=0;b.settle=0;b.mode=hp_?0:1;b.mt=hp_?rr(.3,.9):rr(.5,.9);b.v=hp_?.1:.9;b.x=b.x1;b.z=b.z1;if(!hp_){const y=hAt(b.x+b.ux*.7,b.z+b.uz*.7);if(y>.95){b.gx=b.x+b.ux*.7;b.gz=b.z+b.uz*.7}}b.wander=0}}
 function flock(dt){let n=0;for(const b of birds)if(b.st>0&&b.st<4)n++;if(fw){up=Math.min(1,up+dt*1.6);th+=tw_*dt*8*up/8.6;if(!n&&T-fly0>1)fw=0;
   // 내릴 자리: 걷는 이에게서 5 m 넘게 떨어진, 되도록 눈앞의 물가
   if(T-fly0>calm-1.5&&!fw_){fw_=1;let m=-1e9,q0=null;for(let i=0;i<40;i++){const q=wet[Math.floor(rnd()*wet.length)],x=q.x-eye.x,z=q.z-eye.z,l=hyp(x,z),f=(x*act.dir.x+z*act.dir.z)/Math.max(l,.1);const s=(l<5.5?-(5.5-l)*6:0)-Math.abs(l-7.5)*.6+f*2.5+rnd()*.6-Math.max(0,60-q.n)*.12;if(s>m){m=s;q0=q}}if(q0)Object.assign(C,q0);for(const b of birds){b.landQ=null;b.gx=b.gz=1e4}}}else fw_=0;
  if(!fw){wn-=dt;if(wn<0){wn=rr(7,13);const q=pickWet(C.x,C.z,5,null,hyp(C.x-eye.x,C.z-eye.z)<7?eye:null);if(q)Object.assign(C,q);if(hyp(C.x-eye.x,C.z-eye.z)<26&&rnd()<.5)act.sfx('wader_call',{pos:tA.set(C.x,C.y+.3,C.z),gain:.35})}const d=hyp(C.x-eye.x,C.z-eye.z);if(d<4.2&&spd>.3){const q=pickWet(C.x+(C.x-eye.x)/d*3,C.z+(C.z-eye.z)/d*3,2.6,null,eye);if(q)Object.assign(C,q)}}
  for(let i=0;i<birds.length;i++){const b=birds[i];b.st===2?air(b,dt):b.st>2?glide(b,dt):ground(b,dt)}}
 let fw_=0,wn=6;
 // ---------- 게
 function place(c,r){for(let n=0;n<9;n++){const a=rnd()*TAU,x=c.hx+Math.cos(a)*r,z=c.hz+Math.sin(a)*r,y=hAt(x,z);if(y>-8&&Math.abs(y-c.hy)<.18){c.x=x;c.z=z;c.y=y;tilt(c);return}}c.x=c.hx;c.z=c.hz}
 function tilt(c){const e=.10,a=hAt(c.x+e,c.z),b=hAt(c.x-e,c.z),d=hAt(c.x,c.z+e),f=hAt(c.x,c.z-e);if(a>-8&&b>-8&&d>-8&&f>-8){c.nx=(b-a)/(2*e);c.nz=(f-d)/(2*e)}}
 // 숨기: 잠깐 얼어붙었다가 제 구멍까지 옆으로 내달린다
 const flee=(c,del)=>{if(c.st===0||c.st===5){c.st=1;c.del=del;c.mt=0}else if(c.st===1)c.del=Math.min(c.del,del)};
 function scuttle(c,x,z,v,dt){const dx=x-c.x,dz=z-c.z,l=hyp(dx,dz);if(l<.012)return l;   // 옆으로만 걷는다: 몸을 가는 쪽에 직각으로 돌린다
  const a=Math.atan2(dx,dz)-c.dir*PI/2;c.yaw+=wrap(a-c.yaw)*(1-Math.exp(-dt*(v>1?20:7)));c.v=damp(c.v,Math.min(v,l*14+.05),v>c.v?22:16,dt);const s=Math.min(l,c.v*dt)/l,nx=c.x+dx*s,nz=c.z+dz*s,y=hAt(nx,nz);c.x=nx;c.z=nz;if(y>-8)c.y=damp(c.y,y,40,dt);return l}
 function crab(c,dt){const ex=c.x-eye.x,ez=c.z-eye.z,d=hyp(ex,ez);let hh=.34,up_=0,fl=0,tl=0,am=0,eat=0;
  if(c.st===0||c.st===5){const lim=(1.25+1.35*spd)*c.nerve;if(d<lim&&(spd>.25||d<.8)){flee(c,rr(.06,.22));for(const o of crabs)if(o!==c&&(o.st===0)){const e=hyp(o.x-c.x,o.z-c.z);if(e<1.1)flee(o,.1+e*.16+rr(0,.12))}}}
  if(c.st===0){c.gt-=dt;if(c.g){const l=scuttle(c,c.gx,c.gz,.22+.2*c.seed,dt);if(l<.02||c.gt<-2){c.g=0;c.gt=rr(.8,3.4);tilt(c)}}else{c.v=damp(c.v,0,14,dt);eat=1;if(c.gt<0){if(rnd()<.24&&!c.rt){c.rt=1.1;c.gt=1.4}else{for(let n=0;n<5;n++){const a=rnd()*TAU,r=rr(.1,.62),x=c.hx+Math.cos(a)*r,z=c.hz+Math.sin(a)*r,y=hAt(x,z);if(y>-8&&Math.abs(y-c.hy)<.16&&hyp(x-c.x,z-c.z)<.5){c.gx=x;c.gz=z;c.g=1;c.gt=2;c.dir=rnd()<.5?-1:1;break}}}}}
   if(c.rt>0){c.rt-=dt;const k=1.1-c.rt;up_=sm(0,.22,k)*sm(1.1,.62,k)*(.85+.15*Math.sin(k*16));hh=.40;eat=0;if(c.rt<=0)c.rt=0}}
  else if(c.st===1){c.del-=dt;hh=.22;c.v=damp(c.v,0,20,dt);if(c.del<=0){c.st=2;c.run=rr(1.5,2.3);const a=Math.atan2(c.hx-c.x,c.hz-c.z);c.dir=Math.abs(wrap(a-PI/2-c.yaw))<Math.abs(wrap(a+PI/2-c.yaw))?1:-1;c.g=0;c.rt=0;
    if(d<7){act.fx.emit({pos:tA.set(c.x,c.y+.01,c.z),vel:tB.set((c.x-c.hx)*1.6,.55,(c.z-c.hz)*1.6),n:7,spread:.35,jitter:.02,kind:4,size:.0045,alpha:.9,color:[.42,.32,.21],life:.45,grav:.9,drag:.6});if(T-pat>.14){pat=T;act.sfx('crab_run',{pos:tA,gain:cl(1.15-d*.12,.2,1),pitch:rr(.9,1.15)})}}}}
  else if(c.st===2){hh=.27;const l=scuttle(c,c.hx,c.hz,c.run,dt);if(l<.05){c.st=3;c.mt=0}}
  else if(c.st===3){c.mt+=dt;const k=cl(c.mt/.20);c.sink=k*k*(3-2*k);tl=c.dir*-1.15*c.sink;c.x=damp(c.x,c.hx,20,dt);c.z=damp(c.z,c.hz,20,dt);c.v=damp(c.v,.6,8,dt);if(k>=1){c.st=4;c.mt=rr(3.5,8.5);c.v=0;if(d<6)act.fx.emit({pos:tA.set(c.hx,c.hy+.015,c.hz),vel:tB.set(0,.5,0),n:4,spread:.3,jitter:.015,kind:4,size:.004,alpha:.8,color:[.40,.30,.20],life:.4,grav:.9,drag:.6})}}
  else if(c.st===4){c.sink=1;tl=c.dir*-1.15;const cl_=d<(1.9*c.nerve);if(!(cl_&&spd>.2)&&d>.6)c.mt-=dt;else c.mt=Math.max(c.mt,1.2);if(c.mt<=0){c.st=5;c.mt=0;c.yaw=Math.atan2(-ex,-ez)+rr(-1,1);tilt(c)}}
  else if(c.st===5){c.mt+=dt;const k=c.mt;   // 다시 나오기: 눈이 먼저 나와 살피고, 몸을 반쯤 내밀었다가, 나와서 집게를 든다
   c.sink=k<.5?1-.42*sm(0,.5,k):k<1.9?.58-.03*Math.sin(k*5):.58*(1-sm(1.9,2.5,k));tl=0;hh=.34;if(k>2.6){up_=sm(2.6,2.85,k)*sm(3.8,3.3,k)}if(k>3.9){c.st=0;c.sink=0;c.gt=.2}}
  // 울림을 들은 게: 납작 멎었다가 집게를 치켜든다
  if(c.rs>0){c.rs-=dt;const k=1.55-c.rs;if(c.st===0||c.st===5&&c.sink<.1){eat=0;c.g=0;c.v=damp(c.v,0,22,dt);if(k<.13){hh=.17}else if(k>.13){up_=1;hh=.44}}if(c.rs<=0){c.rs=0;if(c.rn){c.rn=0;flee(c,rr(0,.25))}}}
  // 바람: 엎드려 다리를 벌리고 밀린다
  if(c.wt>0){c.wt-=dt;const k=1.25-c.wt;if(k>0&&(c.st===0||c.st===1||c.st===2)){fl=sm(0,.10,k)*sm(1.25,.9,k);hh=.34-.21*fl;eat=0;up_=0;const s=Math.exp(-k*3.2)*c.wp*(k<.10?k*10:1),x=c.x+c.wx*s*dt,z=c.z+c.wz*s*dt,y=hAt(x,z);if(y>-8){c.x=x;c.z=z;c.y=damp(c.y,y,30,dt)}if(rnd()<dt*22*s&&d<9)act.fx.emit({pos:tA.set(c.x,c.y+.01,c.z),vel:tB.set(c.wx*1.4*s,.35,c.wz*1.4*s),n:3,spread:.25,jitter:.05,kind:4,size:.004,alpha:.8,color:[.42,.32,.21],life:.5,grav:.7,drag:.8});c.st=0;c.g=0;if(c.wt<=0){c.wt=0;c.st=0;flee(c,rr(0,.35))}}}
  am=c.st===3?.7:cl(c.v/.5+(fl>.3?.0:0));c.am=damp(c.am,am,20,dt);c.ph=(c.ph+dt*TAU*Math.min(c.v/(1.15*c.s),9.5))%(TAU*8);c.hd=damp(c.hd,1,9,dt);
  c.rv+=((up_-c.rr_)*190-c.rv*15)*dt;c.rr_=cl(c.rr_+c.rv*dt,-.15,1.2);c.hv+=((hh-c.hh)*260-c.hv*19)*dt;c.hh=cl(c.hh+c.hv*dt,.12,.55);c.fl=damp(c.fl,fl,14,dt);c.tilt=damp(c.tilt,tl,18,dt);c.eat=damp(c.eat,eat,6,dt);c.ep=(c.ep+dt*5.2)%TAU}
 let pat=-9;const near=V();
 // ---------- 세 가지 행동
 act.on('gust',({o,dir,s})=>{if(!zone||!ready||!near_)return;const Rg=7+22*s;let hit=0;
  for(const c of crabs){const x=c.x-o.x,z=c.z-o.z,l=hyp(x,c.y-o.y,z);if(l>Rg*.8||dir&&l>1.5&&(x*dir.x+(c.y-o.y)*dir.y+z*dir.z)<l*.5)continue;const del=-Math.log(1-l/Rg)*gk(s);if(s>.34){const h=hyp(x,z)||1,k=dir?hyp(dir.x,dir.z):0;c.wx=k>.2?dir.x/k*.8+x/h*.3:x/h;c.wz=k>.2?dir.z/k*.8+z/h*.3:z/h;c.wt=1.25+del;c.wp=2.6*s*(1-l/Rg)}else if(c.st===0){c.rs=0;c.rt=0;c.gt=1;c.g=0;c.hv-=3.5}}
  for(const b of birds){const x=b.x-o.x,z=b.z-o.z,l=hyp(x,b.y-o.y,z);if(l>Rg*.92||dir&&l>2.5&&(x*dir.x+(b.y-o.y)*dir.y+z*dir.z)<l*.45)continue;if(s>.34)hit++;else if(b.st===0){b.mode=0;b.mt=rr(.7,1.3);b.ty=wrap(Math.atan2(-x,-z)-b.yaw)}}
  if(hit){const f=dir?{x:C.x-dir.x*8,z:C.z-dir.z*8}:o;flush(f,s,b=>{const l=Math.min(hyp(b.x-o.x,b.z-o.z),Rg*.95);return-Math.log(1-l/Rg)*gk(s)})}});
 const best=()=>{let m=1e9,g=null;for(const c of crabs){if(c.st>1)continue;tA.set(c.x,c.y+.06,c.z).sub(act.eye);const l=tA.length();if(l>3.7)continue;const k=(1-tA.dot(act.dir)/l)*8+l/4;if(k<m){m=k;g=c}}return g};
 let pickd=null;act.target({id:'crab',zone:'ruins',r:3.6,label:'Touch',cos:.93,can:()=>{if(!near_||!ready||act.pos.x<395||act.pos.x>415||spd>2.4)return false;pickd=best();return!!pickd},pos:()=>pickd?near.set(pickd.x,pickd.y+.05,pickd.z):null,touch(){knock(near)}});
 // 모래를 두드린다: 울림이 초속 5 m 로 번진다. 바로 곁의 게는 놀라 숨고, 둘레의 게는 멎었다가 차례로 집게를 든다. 새는 울림이 닿을 때 한 걸음 뛴다
 function knock(p){const y=hAt(p.x,p.z);act.sfx('sand_step',{pos:p.clone(),gain:.8,pitch:.75});act.kick(.010);act.buzz(10);for(let n=0;n<6;n++)act.after(n*.075,()=>{const r=.08+n*.38;for(let i=0,m=9+n*7;i<m;i++){const a=(i+rnd()*.6)/m*TAU,x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r,h=hAt(x,z);if(h>-8)act.fx.emit({pos:tA.set(x,h+.006,z),vel:tB.set(Math.cos(a)*.35,1.45-n*.19,Math.sin(a)*.35),n:3,spread:.22,jitter:.05,kind:4,size:.0075-n*.0007,alpha:.95,color:[.33,.245,.155],life:.42,grav:.9,drag:.4})}});
  if(y>-8&&TIDE.y>y)act.drop(p.x,p.z,.6);for(const c of crabs){const d=hyp(c.x-p.x,c.z-p.z);if(c.st!==0&&c.st!==5||d>5)continue;if(d<.55)flee(c,.04+d*.2);else{const e=.05+d/5;act.after(e,()=>{if(c.st===0||c.st===5&&c.sink<.1){c.rs=1.55+rr(-.1,.35);c.hv-=2.5;if(d<1.3)c.rn=1}})}}
  for(const b of birds){const d=hyp(b.x-p.x,b.z-p.z);if(d<8)act.after(d/7+rr(0,.08),()=>{if(d<5&&rnd()<.8)hop(b,p);else if(b.st===0){b.mode=0;b.mt=rr(.8,1.4)}})}}
 // ---------- 그리기
 const beg=m=>{m.n=0},slot=m=>{const g=m.geometry.userData;W=g.b.array;return m.n>=g.max?-1:m.n++*g.k},end=m=>{m.visible=m.n>0;m.geometry.instanceCount=m.n;if(m.n){const g=m.geometry.userData;g.b.clearUpdateRanges();g.b.addUpdateRange(0,m.n*g.k);g.b.needsUpdate=true}};
 function mark(x,y,z,s,k,nx,nz,h){const j=slot(MK);if(j<0)return;W[j]=x;W[j+1]=y;W[j+2]=z;W[j+3]=s;W[j+4]=k;W[j+5]=nx;W[j+6]=nz;W[j+7]=h}
 function draw(){beg(BN);beg(BF);beg(CR);beg(MK);const D=act.dir;let nn=0;
  for(let i=0;i<birds.length;i++){const b=birds[i],x=b.x-eye.x,y=b.y-eye.y,z=b.z-eye.z,d=hyp(x,y,z);if(x*D.x+y*D.y+z*D.z<-.6)continue;const nr=d<7&&nn<9;if(nr)nn++;const j=slot(nr?BN:BF);if(j<0)continue;W[j]=b.x;W[j+1]=b.y+b.phi;W[j+2]=b.z;W[j+3]=b.L;
   const a=-b.pit*.5,c=b.yaw*.5,e=b.rol*.5,cx=Math.cos(a),sx=Math.sin(a),cy=Math.cos(c),sy=Math.sin(c),cz=Math.cos(e),sz=Math.sin(e);W[j+4]=sx*cy*cz+cx*sy*sz;W[j+5]=cx*sy*cz-sx*cy*sz;W[j+6]=cx*cy*sz-sx*sy*cz;W[j+7]=cx*cy*cz+sx*sy*sz;W[j+8]=b.a1;W[j+9]=b.a2;W[j+10]=b.fd;W[j+11]=b.tl;W[j+12]=b.seed;W[j+13]=b.hy;W[j+14]=b.hp;W[j+15]=b.leg;W[j+16]=b.tw;W[j+17]=b.be;W[j+18]=0;W[j+19]=1.05;
   const h=b.y-b.leg*b.L-b.gy;if(b.st!==2&&h<.5&&d<24)mark(b.x,b.gy,b.z,b.L*.40,0,b.nx||0,b.nz||0,b.L*.55*(1-h*2))}
  for(let i=0;i<crabs.length;i++){const c=crabs[i];if((c.hx-eye.x)*D.x+(c.hz-eye.z)*D.z<-.8)continue;const d=hyp(c.hx-eye.x,c.hz-eye.z);if(d>24)continue;mark(c.hx,c.hy,c.hz,c.s*2.6,1,c.nx,c.nz,c.seed);if(c.sink>.98)continue;const j=slot(CR);if(j<0)continue;
   W[j]=c.x;W[j+1]=c.y-c.sink*c.s*1.25;W[j+2]=c.z;W[j+3]=c.s;W[j+4]=c.yaw;W[j+5]=c.ph;W[j+6]=c.am*c.dir;W[j+7]=c.hh;W[j+8]=c.rr_;W[j+9]=c.seed;W[j+10]=c.tilt;W[j+11]=Math.max(0,c.rr_)*(.6+.4*Math.sin(T*7+c.seed*9));W[j+12]=c.nx;W[j+13]=c.nz;W[j+14]=c.fl;W[j+15]=c.eat>.02?c.ep*1.:0;if(c.sink<.4)mark(c.x,c.y,c.z,c.s*.95,0,c.nx,c.nz,c.s*.55)}
  end(BN);end(BF);end(CR);end(MK)}
 return{zones:['ruins'],dbg:{birds,crabs,C},
  *prep(k,z){if(!ready)yield*survey();build(z)},
  open(k,z){if(!ready)for(const _ of survey());if(!BN)build(z);zone=z},
  close(){zone=null;for(const m of[BN,BF,CR,MK])if(m){act.group('ruins').remove(m);m.geometry.dispose();m.material.dispose()}BN=null},
  tick(dt,t){T=t;fr++;if(!zone||!ready||!BN)return;const e=act.eye,s=hyp(e.x-old.x,e.z-old.z)/Math.max(dt,.001);spd=s>9?0:spd+(s-spd)*(1-Math.exp(-dt*8));old.copy(e);eye.copy(e);near_=e.x>372&&hyp(e.x-406,e.z+90)<48;if(!near_){if(BN.visible||BF.visible||CR.visible||MK.visible)BN.visible=BF.visible=CR.visible=MK.visible=false;return}
   dt=Math.min(dt,.05);flock(dt);for(let i=0;i<crabs.length;i++){const c=crabs[i];if(hyp(c.x-e.x,c.z-e.z)<16||(fr+i)%4===0)crab(c,hyp(c.x-e.x,c.z-e.z)<16?dt:dt*4)}draw()}};
 function build(z){if(BN)return;UN={...act.U};for(const n of['sh','su','sv','sc_','sp','sd','scol'])UN[n]=z.fx.uniforms[n];
  const G=act.group('ruins'),add=(g,v,f,o={},ord=0)=>{const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:UN,vertexShader:v,fragmentShader:f,...o}));m.frustumCulled=false;m.renderOrder=ord;m.layers.set(1);m.visible=false;G.add(m);act.warm('ruins',m);return m};
  BN=add(birdGeo(true,9),WADER_V,WADER_F,{side:THREE.DoubleSide});BF=add(birdGeo(false,NB),WADER_V,WADER_F,{side:THREE.DoubleSide});CR=add(crabGeo(NC),CRAB_V,CRAB_F,{side:THREE.DoubleSide});MK=add(markGeo(NC*2+NB),MARK_V,MARK_F,{transparent:true,depthWrite:false,side:THREE.DoubleSide},-1);BN.layers.enable(2);BF.layers.enable(2);
  for(const c of crabs){c.rr_??=.001;c.hv??=.001;c.rn??=0;c.wp??=.1}}}
