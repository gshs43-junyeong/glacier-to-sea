// 보람: 멀리서 깨워도 "내가 저것을 깨웠다"가 곧바로 보이게 한다. 깨우는 일 자체는 각 모듈이 하고, 여기서는 깨운 이의 자리와 대상 사이를 잇는다
// 물문: 0~1초 손끝에서 풀밭을 가르는 빛과 바람의 골이 문까지 달려간다. 1~2.5초 문에서 물보라가 솟는다(새 떼는 life.js). 1.6초부터 상류의 물머리가 걷는 이 곁을 지나 물길을 타고 문을 뚫고 물레방아까지 간다. 그 뒤로 물길이 볕에 반짝인다
// 솟는 물과 쏟아지는 물은 spray.js 가 한 번에 그린다. 알갱이의 크기는 보는 거리에 견준다(21 m 에서도 화면에 남게)
import {spray,jet,rng} from './spray.js';
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export default function(act){const{THREE,PAL}=act,v=()=>new THREE.Vector3(),p=v(),q=v(),a=v(),run=[];
 const SUN=[1.42,1.28,1.10],SPRAY=[.95,.88,.78];   // 볕을 등진 물보라와 물방울
 const mist=(o,vel,n,size,alpha,x={})=>act.fx.emit({pos:o,vel,n,size,alpha,kind:1,color:SUN.map(c=>c*alpha),life:2.6,drag:1.1,grav:.02,...x});
 // 땅을 따라 달리는 빛: from 에서 to 까지 secs 초. 지나간 자리에 세 번 빛을 남긴다
 function trough(from,to,secs,amp,hue=0){const f=from.clone(),e=to.clone(),g=act.glow({pos:f,r:2.6,amp,vein:1.7,hue,secs:.12}),dir=e.clone().sub(f).setY(0),L=dir.length();dir.normalize();act.wind(f.clone().addScaledVector(dir,-2).setY(f.y+.8),dir,act.calm?.5:1.05);act.sfx('breath_out',{pos:f.clone(),gain:.5});
  let t=0,left=0,n=0;run.push(dt=>{t+=dt/secs;const k=cl(t);g.pos.lerpVectors(f,e,k);const y=act.floor(g.pos.x,g.pos.z,g.pos.y+1);if(y!=null&&k<.9)g.pos.y=y+.35;const d=g.pos.distanceTo(act.eye);
   if((left-=dt)<0){left=.045;act.fx.emit({pos:g.pos,vel:q.copy(dir).multiplyScalar(3.2).setY(1.6),n:act.calm?5:12,spread:.8,jitter:.45,kind:0,size:.010+.0030*d,life:1.1,drag:1.6,grav:.03,color:hue?PAL.ember:PAL.live});if(!act.calm)act.fx.emit({pos:g.pos,vel:q.copy(dir).multiplyScalar(4).setY(2.4),n:7,spread:1.1,jitter:.5,kind:4,size:.008+.0016*d,life:1.5,drag:1.4,grav:.18,color:[.95,.78,.42],alpha:.9})}
   if(k*3>n+.6){n++;act.glow({pos:g.pos,r:2.2,amp:amp*.7,vein:1.7,hue,secs:.3}).stop(2.2)}
   if(k>=1){g.stop(1.2);return true}})}
 const at=(L,s,o)=>{const D=L.at(-1)[3],f=cl(s/D)*(L.length-1),i=Math.min(L.length-2,Math.floor(f)),k=f-i,m=L[i],n=L[i+1];return o.set(m[0]+(n[0]-m[0])*k,m[2]+(n[2]-m[2])*k,-(m[1]+(n[1]-m[1])*k))};
 // 물머리: 상류 물길을 달려 문을 지나고, 그 뒤는 ruins.js 의 물머리(water.w)를 따라간다
 function surge(F){const U=F.U,DU=U.at(-1)[3],DW=F.W.at(-1)[3];let s=-3.5,left=0,far=0;const g=act.glow({pos:at(U,0,p),r:2.0,amp:0,vein:2,hue:0,secs:.2});act.sfx('water_rush',{pos:p.clone(),gain:.8});
  run.push(dt=>{s+=dt*(4.4+1.2*cl(s/DU));F.ph.value.w=s;const up=s<DU,w=F.water.w;if(up)at(U,Math.max(s,0),p);else at(F.W,Math.min(w,DW),p);const e=up?at(U,Math.max(s,0)+.4,q):at(F.W,Math.min(w+.4,DW),q);a.copy(e).sub(p).setY(0).normalize();g.pos.copy(p);const d=p.distanceTo(act.eye);g.r=.9+1.5*cl(d/16);g.amp=(act.calm?1.6:3)*cl(d/16,.25,1);   // 곁을 지날 때는 여리고 좁게
   if((left-=dt)<0&&s>0){left=.04;const h=act.calm?.5:1;p.y+=.12;act.fx.emit({pos:p,vel:q.copy(a).multiplyScalar(3.4).setY(2.1*h),n:9,spread:1.0*h,jitter:.16,kind:3,size:.006+.0011*d,life:.75,drag:.8,grav:.8,color:SPRAY,alpha:.6});act.fx.emit({pos:p,vel:q.copy(a).multiplyScalar(3).setY(.8),n:4,spread:.5,jitter:.2,kind:0,size:.008+.0030*d,life:.9,color:PAL.live});if((far^=1))mist(p,q.copy(a).multiplyScalar(1.6).setY(.6),1,.35+.012*d,.26,{life:1.5,spread:.3})}
   if(s>DU+.5&&(w>DW||w<0)){g.stop(1.6);F.ph.value.w=99;return true}})}
 function gate(F){const G=F.gate,e=act.eye,d=e.distanceTo(G),N=cl(d/18,.28,1);a.copy(G).sub(e).setY(0).normalize();const o=e.clone().addScaledVector(a,Math.min(2.2,d*.3)),y=act.floor(o.x,o.z,act.pos.y);o.y=(y??act.pos.y)+.35;
  if(d>4)trough(o,G.clone().setY(14.1),cl(d/24,.35,.95),3.4*N);
  const T=d>4?cl(d/24,.35,.95):.2,h=act.calm?.6:1;
  act.after(T,()=>{act.glow({pos:G,r:1.6+1.8*N,amp:2.6*N,vein:1.2,hue:0,secs:.5}).stop(3.2);act.sfx('stone_thud',{pos:G,gain:1.2,pitch:.5});act.sfx('water_gate',{pos:G,gain:1.1,pitch:.75})});
  act.after(T+.06,()=>{gs?.go();act.after(7,()=>gs?.rest())});
  act.after(T+.75,()=>surge(F))}
 // 등잔: 불이 옮겨붙는 순간 불빛이 돌의 결을 따라 번지고, 불티가 사람 키만큼 솟아 바람에 눕는다(불꽃이 크게 일었다 가라앉는 것은 ruins.js)
 function lamp(P){const d=P.distanceTo(act.eye),h=act.calm?.5:1;act.glow({pos:P,r:3.0,amp:2.3,vein:2.0,hue:1,secs:.8}).stop(5);act.sfx('breath_out',{pos:P,gain:.4,pitch:1.4});
  for(let i=0;i<16;i++)act.after(.02+i*.09,()=>act.fx.emit({pos:P,vel:q.set(.25,(2.6-.08*i)*h,.1),n:(i<5?9:4)*h,spread:.75,jitter:.06,kind:0,size:.007+.0032*d,life:1.5,drag:1.0,grav:-.02,color:[2.0,1.0,.36]}))}
 // 등대: 발치에서 깨우면 불은 머리 위 18 m 에서 붙어 보이지 않는다. 불씨가 문간에서 나와 이쪽 벽을 타고 천천히 오르며(보이는 높이에서 1.6초) 눈길을 끌고, 위로 갈수록 빨라져 2.4초에 심지에 닿는다. 붙는 순간 불티가 사람 곁으로 쏟아져 내린다
 function tower(X,Z){const E=act.eye,a0=Math.atan2(E.z-Z,E.x-X),aD=Math.atan2(-2.13,-1.52),da=((a0-aD+3*Math.PI)%(2*Math.PI))-Math.PI,h=act.calm?.5:1,D=Math.hypot(E.x-X,E.z-Z),
   on=(k,o)=>{const y=10.4+17.9*k,r=2.95-1.0*k,w=aD+da*cl(k*5)+.62*Math.sin(k*13)*cl(k*6)*(1-.4*k);return o.set(X+Math.cos(w)*r,y,Z+Math.sin(w)*r)},g=act.glow({pos:on(0,p),r:2.2,amp:3.0,vein:1.8,hue:1,secs:.15}),EM=[2.6,1.15,.34];let t=0,left=0,n=0;
  on(0,p);act.fx.emit({pos:p,vel:q.set(Math.cos(aD)*2.2,1.0,Math.sin(aD)*2.2),n:40*h,spread:1.1,jitter:.35,kind:0,size:.012+.0036*D,life:1.8,drag:1.3,grav:.05,color:EM});
  run.push(dt=>{t+=dt;const k=t<1.6?.36*(t/1.6)**1.15:cl(.36+.64*((t-1.6)/.8)**1.5);on(k,g.pos);const d=g.pos.distanceTo(E);if((left-=dt)<0){left=.03;
     act.fx.emit({pos:g.pos,vel:q.set(Math.cos(a0)*.5,1.5,Math.sin(a0)*.5),n:7*h,spread:.30,jitter:.16,kind:0,size:.018+.0062*d,life:.85,drag:1.2,grav:.02,color:EM});
     act.fx.emit({pos:g.pos,vel:q.set(Math.cos(a0)*1.3,.9,Math.sin(a0)*1.3),n:5*h,spread:.7,jitter:.25,kind:0,size:.008+.0026*d,life:2.2,drag:1,grav:.14,color:[2.0,1.0,.36]})}
   if(k*6>n+.3&&n<4){n++;act.glow({pos:g.pos,r:2.4,amp:2.2,vein:1.8,hue:1,secs:.3}).stop(4.5)}
   if(t<2.4)return;g.stop(1.5);act.sfx('lamp_light',{pos:g.pos.clone(),gain:1,pitch:.6});for(let i=0;i<14;i++)act.after(i*.09,()=>{const w=a0+(Math.random()-.5)*1.5,r=2.6+Math.random()*Math.max(1,D-5);act.fx.emit({pos:p.set(X+Math.cos(w)*2.4,27.5,Z+Math.sin(w)*2.4),vel:q.set(Math.cos(w)*r*.55,1.2,Math.sin(w)*r*.55),n:11*h,spread:.9,jitter:.5,kind:0,size:.075,life:5,drag:.5,grav:.42,color:[1.9,.95,.34]})});return true})}
 // 물막이: 돌판 밑에서 터진 물이 방을 가로질러 가운데 못까지 날아가 쏟아진다. 문밖에서는 홍예 오른쪽에서 못으로 넘어오는 물줄기로 보인다. 못에 번진 빛은 홍예 안쪽과 천장에서 일렁인다
 function sluice(F){const Q=F.Q,C=new THREE.Vector3(Q.c[0],Q.w[3]+.05,Q.c[2]),k0=(act.calm?.6:1)*cl(C.distanceTo(act.eye)/7,.45,1);
  // 날아가는 물은 덩이마다 때와 빠르기가 다르다(SL). 떨어진 자리마다 튀고 고리가 번진다
  ss?.go();act.after(5.5,()=>ss?.rest());SL.forEach((e,i)=>act.after(e.t+e.T,()=>{act.drop(e.x,e.z,.5+.5*e.m);if(i%4===0)act.sfx('splash',{pos:new THREE.Vector3(e.x,Q.w[3],e.z),gain:.6*e.k,pitch:.9})}));
  // 되비침: 못, 홍예 안쪽, 못 위 천장. 세기가 물결처럼 떨린다
  const door=new THREE.Vector3(278.1,20.0,-56.7),g=[[C.clone(),3.5,.40,.55],[door,2.1,.17,.95],[C.clone().setY(21.0),3.4,.30,1.1]].map(([o,r,m,s])=>({s,m,on:null,o,r}));let t=0;run.push(dt=>{t+=dt;for(const e of g){if(!e.on&&t>e.s){e.on=act.glow({pos:e.o,r:e.r,amp:e.m,vein:3.1,hue:0,secs:.7});e.b=e.o.clone()}if(e.on){const f=t-e.s,w=Math.exp(-Math.max(f-3.2,0)*.55);e.on.amp=e.m*k0*w*(1+(act.calm?.08:.32)*Math.sin(t*6.1+e.r*3)*Math.sin(t*3.7+e.r));e.on.pos.set(e.b.x+.25*Math.sin(t*2.3+e.r),e.b.y,e.b.z+.25*Math.cos(t*1.9+e.r))}}if(t>10){for(const e of g)e.on.stop(.6);return true}})}
 act.on('wake',e=>{if(e.quick&&e.id==='gate')gs?.go(true);if(e.quick||act.tour&&e.id!=='gate')return;if(e.id==='sluice'&&act.hall)sluice(act.hall);else if(e.id==='light')tower(441,-62);else if(/^lamp\d$/.test(e.id))lamp(e.target.pos);if(e.id==='gate'&&act.flow)gate(act.flow)});
 // 물문의 물보라. 무리마다 떠나는 때, 기운 쪽, 빠르기가 다르다: [때, 솟는 빠르기, 물 흐르는 쪽(-z)으로, 옆(x)으로, 물의 양]. 한 무리는 머리가 빠르고 꼬리가 느려 저절로 길게 늘어지며 휜다
 let gs=null,ss=null;const g3=r=>r()+r()+r()-1.5;
 function* gateSpray(){const r=rng(41),L=[],G=[345.1,14.62,-56.35],B=[[0,9.6,.5,.2,1.2],[.08,7.0,2.3,-.5,.8],[.19,10.4,-.4,-.3,1.3],[.30,5.6,-2.4,.5,.7],[.47,8.6,1.3,.6,1],[.56,4.6,3.2,.1,.7],[.83,7.7,-1.1,-.6,.9],[.98,6.2,1.9,.4,.8],[1.32,6.9,.3,.2,.9],[1.44,4.0,-2.0,-.3,.5],[1.85,5.4,1.2,-.2,.7],[2.3,4.3,.6,.4,.5]];
  // 열린 뒤에도 남는 것: 문 아래에서 부서지는 물
  for(let i=0;i<9;i++){const e=2.6+1.2*r();L.push([[G[0]+g3(r)*.3,14.7,G[2]+.2-1.0*r()],r()*e+.4,[g3(r)*.3,1.0+.9*r(),-.5*r()],0,.62+.35*r(),e*.96,r(),e])}
  for(let i=0;i<44;i++){const e=.75+.5*r();L.push([[G[0]+g3(r)*.35,14.56,G[2]-.1-.7*r()],r()*e+.4,[g3(r)*.8,1.2+2.3*r()*r(),-1.1*r()+.3],2,.007+.013*r()**3,e*.96,r(),e])}const keep=L.length;
  for(const[t,v,f,n,m]of B){yield;const sd=f<0?1:-1,at=(j=.16)=>[G[0]+g3(r)*j*1.5,G[1]+.1*r(),G[2]+sd*.42+g3(r)*j*1.6];   // 문틀의 앞뒤로 나온다
   for(let i=0;i<6*m;i++){const s=.34+.72*r();L.push([at(.2),t+.065*i+.05*r(),[n*s+g3(r)*.8,v*s*1.06,-f*s+g3(r)*1.1],0,(1.15+1.0*r())*(.7+.3*m),2.6+2.2*r(),r(),0])}
   for(let i=0;i<9*m;i++){const s=.55+.50*r();L.push([at(.10),t+.12*(1-s)+.06*r(),[n*s+g3(r)*.6,v*s,-f*s+g3(r)*.8],1,.045+.085*r()**2*m,.55+.055*v+.35*r(),r(),0])}
   for(let i=0;i<115*m;i++){const s=1.06-.66*r()**1.4,b=.34+1.0*(1.06-s);L.push([at(.12),t+.18*(1-s)+.05*r(),[n*s+g3(r)*b*1.4,v*s+g3(r)*b,-f*s+g3(r)*b*1.8],2,.006+.019*r()**4,2.4,r(),0])}}
  yield;return spray(act,L,{ground:14.45,wind:[-.28,.10,-1.35],amb:[.47,.45,.455],sun:[.961,.248,.124],sunc:[4,2.55,1.35],og:G,keep})}
 // 물막이에서 못으로 날아가 쏟아지는 물. 처음이 가장 멀리 가고 차츰 짧아진다
 const SL=[];function* hallSpray({Q,gate:G}){const r=rng(67),L=[],c=[Q.c[0]-G.x,Q.c[2]-G.z],l=Math.hypot(...c),A=c.map(x=>x/l),y0=Q.w[1]+.55,S=[-A[1],A[0]];let t=.10;SL.length=0;
  for(let j=0;t<2.9;j++){if(j%3===0)yield;const k=1-t/3.5,m=.55+.75*r(),h=.26+.42*r()*k,vy=Math.sqrt(19.6*h),dy=y0-Q.w[3],T=(vy+Math.sqrt(vy*vy+19.6*dy))/9.8,R=l*(.66+.36*k)-1.2*r(),w=R/T,o=g3(r)*1.1,V=[A[0]*w+S[0]*o,vy,A[1]*w+S[1]*o],at=()=>[G.x+A[0]*.35+g3(r)*.16,y0+g3(r)*.12,G.z+A[1]*.35+g3(r)*.16],e={t,T,k,m,x:G.x+A[0]*(R+.35)+S[0]*o*T,z:G.z+A[1]*(R+.35)+S[1]*o*T};SL.push(e);
   for(let i=0;i<7*m;i++){const s=.90+.16*r();L.push([at(),t+.09*r(),[V[0]*s+g3(r)*.3,V[1]*s+g3(r)*.35,V[2]*s+g3(r)*.3],1,.018+.032*r()**2*m,T*1.15,r(),0])}
   for(let i=0;i<48*m;i++){const s=1.05-.34*r()**1.6,b=.22+.9*(1.05-s);L.push([at(),t+.16*(1.05-s)+.05*r(),[V[0]*s+g3(r)*b,V[1]*s+g3(r)*b*1.3,V[2]*s+g3(r)*b],2,.003+.010*r()**3,1.8,r(),0])}
   for(let i=0;i<2.2*m;i++)L.push([at(),t+.06*i,[V[0]*1.15+g3(r)*.4,.15*r(),V[2]*1.15+g3(r)*.4],0,.26+.20*r(),.8+.6*r(),r(),0]);
   for(let i=0;i<26*m;i++){const b=6.283*r(),q=.2+1.0*r();L.push([[e.x+g3(r)*.2,Q.w[3]+.04,e.z+g3(r)*.2],t+T+.10*r(),[Math.cos(b)*q+A[0]*.5,(1.0+1.9*r())*(.6+.4*k),Math.sin(b)*q+A[1]*.5],2,.004+.012*r()**3,1.2,r(),0])}
   for(let i=0;i<2.4*m;i++)L.push([[e.x+g3(r)*.3,Q.w[3]+.10,e.z+g3(r)*.3],t+T+.08*i,[A[0]*.5+g3(r)*.5,.35+.35*r(),A[1]*.5+g3(r)*.5],0,.36+.28*r(),1.1+.8*r(),r(),0]);
   t+=.09+.24*r()}
  yield;const o=spray(act,L,{ground:Q.w[3]-.02,amb:[.05,.11,.105],sunc:[.9,1.75,1.7],og:[G.x,y0,G.z]});o.mesh.add(jet(act,o.u,{G:[G.x,0,G.z],A,y0,l}));return o}
 // 깨어난 뒤의 물길: 흐르는 물이 볕을 되비춰 이따금 반짝인다
 let tw=0;
 const end=g=>{let q;do q=g.next();while(!q.done);return q.value};
 return{zones:['ruins','cistern'],*prep(k){if(k==='ruins'&&!gs)gs=yield* gateSpray();else if(k==='cistern'&&!ss&&act.hall)ss=yield* hallSpray(act.hall)},open(k){if(k==='ruins'){if(gs?.fresh!==false){gs??=end(gateSpray());gs.fresh=false;act.group('ruins').add(gs.mesh)}if(act.woke('gate'))gs.go(true);act.warm('ruins',gs.mesh)}else if(k==='cistern'&&act.hall){if(ss?.fresh!==false){ss??=end(hallSpray(act.hall));ss.fresh=false;act.group('cistern').add(ss.mesh)}act.warm('cistern',ss.mesh)}},tick(dt){for(let i=run.length;i--;)if(run[i](dt))run.splice(i,1);
  const F=act.flow;if(!F||act.cur!=='ruins'||(tw-=dt)>0)return;tw=.05+.07*Math.random();const w=F.ph.value.w;if(w<1)return;
  const U=F.U,DU=U.at(-1)[3],up=Math.random()<.6,L=up?U:F.W,s=Math.random()*(up?Math.min(w,DU):Math.max(0,Math.min(F.water.w,F.W.at(-1)[3])));if(!s)return;at(L,s,p);const d=p.distanceTo(act.eye);if(d>38)return;p.y+=.04;act.fx.emit({pos:p,vel:q.set(0,.05,0),n:2,spread:.1,jitter:.16,kind:0,size:.004+.0024*d,life:.42,color:SUN})}}}
