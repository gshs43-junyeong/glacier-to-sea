// 분수실의 상호작용: 물막이 돌판을 들면 가둔 물이 돌 물길을 달려가고, 물이 닿는 차례로 벽의 물결 표식이 젖어 드러난다.
// 마지막에는 가운데 못의 물이 올라 기둥 뒤 맨 아래 금(사람들이 마지막으로 그은 금)에 닿는다. 그리는 식은 ../hall2.js 에 있고 여기서는 값(HU)만 채운다.
import * as THREE from 'three';
import {HU,TA,HEADS} from '../hall2.js';
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),PENTA=[0,3,5,7,10],pitch=k=>2**(Math.floor(k/5)+PENTA[k%5]/12);
export default function(act){
 let H=null,Q=null,gate=new THREE.Vector3(),open=0,on=false,byTour=false,hold=0,step=0,jet=0,spent=0,fell=false;const v=()=>new THREE.Vector3(),p=v(),q=v(),lug=v(),F=HU.qF.value,M=HU.qM.value,kick=new Float32Array(7).fill(-99),share=new Float32Array(7),lift=act.spring(320,30);
 // 퍼즐에서는 물길 끝이 막혀 있다. 표식의 몫을 더해 기둥의 넷째 금에 맞추면(act/puzzle.js) 트인다
 const shutEnd=()=>act.puzzle&&!act.woke('pz_hall');let endT=-1e4;
 const here=()=>H&&act.cur==='cistern'&&act.eye.x>272,DIR=v(),WET=[.42,.50,.50];
 const race=(s,y=.12)=>H.at(5.88,Q.gate+s/5.88*57.2958,Q.w[1]+y),sm=(i)=>(Q.mark[i]-Q.gate)/57.2958*5.88;
 const lit=(x)=>{const a=Math.exp(-x.distanceTo(H.W)*.42),b=Math.exp(-x.distanceTo(H.E)*.45);return[.10+1.0*a+.05*b,.13+.62*a+.16*b,.14+.36*a+.20*b]};   // 물방울은 그 자리의 밝기만큼만 빛난다
 const spray=(o,vel,n,spread,size=.007,life=.8,k=1)=>act.fx.emit({pos:o,vel,n,spread,kind:2,size,life,color:lit(o).map(x=>x*k),jitter:.07});
 // ---------- 손으로 들기: 돌이 한 치씩 걸리며 올라오고, 틈으로 물이 뿜는다
 const go=()=>on;
 function burst(remember){if(go())return;back?.stop(1.2);back=null;on=true;open=act.t;fell=false;byTour=!remember;hold=0;lift.k=150;lift.c=21;lift.to=.60;lift.v+=3.2;act.sfx('stone_slide',{pos:gate,gain:.55});act.sfx('water_gate',{pos:gate,gain:.9});act.sfx('water_rush',{pos:gate,gain:.75});act.shake(.45);act.fov(6);act.kick(.03);act.buzz([30,40,60]);act.slow(.5,.12);
  q.copy(gate).setY(Q.w[1]+.05).addScaledVector(DIR,.25);for(let i=0;i<3;i++)act.after(i*.09,()=>{spray(q,p.copy(DIR).multiplyScalar(3.4-i*.5).setY(1.5+.3*i),34,1.0,.009,.9);act.fx.emit({pos:q,vel:p.copy(DIR).multiplyScalar(1.6).setY(.5),n:7,spread:.6,kind:1,size:.22,alpha:.11,life:1.5,color:lit(q),jitter:.15})});
  act.after(.16,()=>act.sfx('stone_thud',{pos:gate,gain:.6,pitch:.8}));act.after(.35,()=>spray(p.copy(gate).setY(Q.w[0]+.25),q.clone().set(0,-.2,0),10,.15,.006,.9));   // 들린 돌판에서 물이 흘러내린다
  // 표식마다: 휜 벽을 물머리가 때리고, 튄 물이 표식을 적신다
  for(let i=0;i<7;i++){const s=sm(i),t=TA(s);act.after(t,()=>{if(!go())return;const dead=act.puzzle&&i===3;if(!dead)kick[i]=act.t;const m=H.MK[i],o=race(s,.10),n=v().set(m.x-o.x,0,m.z-o.z).normalize();spray(o,n.clone().multiplyScalar(.55).addScaledVector(tang(s),1.3).setY(2.5),30,.62,.0075,.85,1.3);dead?act.sfx('stone_step',{pos:m.clone(),gain:.5,pitch:.7}):act.sfx('worm_note',{pos:m.clone(),gain:.55,pitch:pitch(i)});act.sfx('splash',{pos:o.clone(),gain:.22,pitch:1.1+.05*i});if(!dead)act.glow({pos:m.clone(),r:.9,amp:.5,vein:2.2,secs:.25}).stop(1.6)})}
  // 물길 끝에서 못으로
  if(!shutEnd())pour(TA(Q.race+3.8)-.45)}   // 물막이 실제로 못에 닿는 때에 맞춘다
 function pour(E){act.after(E+.55,()=>{if(!go())return;const o=H.at(2.45,Q.end,Q.w[3]+.12);fell=act.t;act.sfx('splash',{pos:o,gain:.8,pitch:.75});act.sfx('water_rush',{pos:o,gain:.5,pitch:.8});act.shake(.18);act.buzz(20);for(let i=0;i<3;i++)act.after(i*.12,()=>spray(o,q.clone().set((Q.c[0]-o.x)*.25,1.9,(Q.c[2]-o.z)*.25),24,.8,.008,.9));act.drop(o.x,o.z,1)});
  act.after(E+4.9,()=>{if(!go())return;const o=H.at(.55,240,Q.w[4]);act.sfx('bell',{pos:o,gain:.34,pitch:1.5});act.sfx('ripple_chime',{pos:o,gain:.4,pitch:.5})});
  act.after(E+3.2,()=>go()&&act.sfx('water_rush',{pos:H.at(5.4,Q.out,Q.w[5]),gain:.35,pitch:.7}))}
 const tang=s=>{const a=(Q.gate+s/5.88*57.2958)/57.2958;return v().set(-Math.sin(a),0,-Math.cos(a))};
 // 물막이는 문 안쪽 벽에 있어, 주 동선에서는 방에 들어선 뒤 옆과 뒤로만 지나친다(벽 너머로는 집히지 않아야 한다).
 // 그래서 문을 들어설 때 눈앞에 서는 가운데 기둥도 손잡이가 된다. 기둥에 숨을 불면 빛이 마른 물길을 거슬러 물막이까지 달려가 돌판을 든다
 const post=v(),lamp=v();let far=false,back=null;
 const grip=()=>{if(!H)return null;lug.copy(gate).setY(gate.y+HU.qG.value);const e=act.eye,dx=e.x-Q.c[0],dz=e.z-Q.c[2],r=Math.hypot(dx,dz)||1;
  if(!hold){const d=p.copy(lug).sub(e).length();far=!(r<6.4&&e.x>278.7&&(d<2.9||p.dot(act.dir)/d>.6)&&(e.x<Q.c[0]||Math.abs(p.x*dz-p.z*dx)/d>.8))}   // 끝 조건: 기둥이 사이를 가리면 기둥이 손잡이   // 누르고 있는 동안에는 바꾸지 않는다
  if(!far)return lug;return e.x<275.4||e.x>291.5?null:post.set(Q.c[0]+dx/r*.62,Q.w[4]+1.05,Q.c[2]+dz/r*.62)};
 const G=act.target({id:'sluice',zone:'cistern',label:'Open the channel',r:9.6,hold:1.3,pos:grip,
  nudge(){for(let i=6;i>=0;i--)act.after((6-i)*.09,()=>{if(!go())kick[i]=act.t-.25})},
  holding(k){hold=k;if(far&&H){const s=Q.race*(1-Math.min(1,k*1.15));lamp.copy(race(s,.05));if(!back)back=act.glow({pos:lamp,r:1.5,amp:1.1*(act.calm?.6:1),vein:2.3,hue:0,secs:.2});back.pos.copy(lamp);if(!act.calm&&Math.random()<.5)act.fx.emit({pos:lamp,vel:q.set(0,.5,0),n:4,spread:.4,jitter:.12,kind:0,size:.022,life:1.2,drag:1,grav:0,color:act.PAL.live});const j=Math.round(s/Q.race*7);if(j<7&&act.t-kick[j]>1)kick[j]=act.t-.1}const n=Math.floor(k*6);if(n!==step){step=n;act.sfx('stone_grind',{pos:gate,gain:.28+.07*n,pitch:.85+.05*n});act.shake(.05+.012*n);act.buzz(10);p.copy(gate).setY(Q.w[1]+.42);act.fx.emit({pos:p,vel:q.set(0,.12,0),n:3,spread:.22,kind:1,size:.05,alpha:.16,life:.8,color:lit(gate).map(x=>x*.6),jitter:.12})}
   lift.k=320;lift.c=24;lift.to=.018+.026*n;jet-=1;if(jet<0){jet=2;q.copy(gate).setY(Q.w[1]-.20).addScaledVector(DIR,.08);spray(q,p.copy(DIR).multiplyScalar(1.4+2.6*k).setY(.5+.6*k),2+Math.round(5*k),.28+.3*k,.0055,.55)}},
  letgo(){hold=0;step=0;back?.stop(.6);back=null;lift.k=16;lift.c=8;lift.to=0;act.after(.95,()=>{if(hold||go())return;act.sfx('stone_thud',{pos:gate,gain:.5,pitch:1.2});act.shake(.08);spray(p.copy(gate).setY(Q.w[0]+.1),q.set(0,.9,0),8,.4)})},
  wake(quick){if(quick){on=true;open=act.t-1e3;fell=shutEnd()?false:act.t-1e3;byTour=false;lift.x=lift.to=.60;lift.v=0}else if(H)burst(true)}});
 // 연 뒤: 표식에 손을 대면 그 자리에서 물이 흘러가는 쪽으로 빛이 다시 지나간다
 let near=0;act.target({id:'hall_mark',zone:'cistern',label:'Touch',r:2.7,mat:'stone',can:()=>here()&&go()&&!shutEnd()&&act.t-open>9,pos(){if(!H)return null;let b=null,m=9;for(let i=0;i<7;i++){const x=H.MK[i],d=x.distanceTo(act.eye),c=p.copy(x).sub(act.eye).dot(act.dir)/Math.max(d,.01);if(d-c*1.5<m){m=d-c*1.5;b=x;near=i}}return b},
  touch(){const n=near;act.sfx('stone_step',{pos:H.MK[n],gain:.4});spray(p.copy(H.MK[n]).addScaledVector(q.copy(act.eye).sub(H.MK[n]).normalize(),.06),q.clone().multiplyScalar(.5),6,.3,.005,.6);for(let i=n;i<7;i++)if(!act.puzzle||i!==3)act.after((i-n)*.16,()=>{kick[i]=act.t-.02;act.sfx('worm_note',{pos:H.MK[i],gain:.42-.03*(i-n),pitch:pitch(i)})})}});
 // 못에 손 대기
 const wp=v(),reach=()=>{if(!here()||act.dir.y>-.12)return null;const h=act.eye.y-HL(),s=h/-act.dir.y;wp.copy(act.eye).addScaledVector(act.dir,s);const r=Math.hypot(wp.x-Q.c[0],wp.z-Q.c[2]);return r>.75&&r<2.45?wp:null},HL=()=>Q.w[3]+(Q.w[4]-Q.w[3])*HU.qP.value;
 act.target({id:'hall_pool',zone:'cistern',label:'Touch',r:4.2,pos:reach,touch(){const o=reach();if(!o)return;const a=o.clone();act.drop(a.x,a.z,.5);spray(a.setY(HL()+.03),q.set(0,1.4,0),12,.6,.0065,.7);act.sfx('drop',{pos:a,gain:.4});act.sfx('ripple_chime',{pos:a,gain:.45,pitch:.75});act.buzz(8)}});
 const shut=()=>{on=false;fell=false;byTour=false;lift.to=0;lift.x=0;lift.v=0;HU.qP.value=0;HU.qB.value=-1;G.done=false};
 return{zones:['cistern'],open(k,z){H=z.fx.hall;if(!H)return;Q=H.Q;gate.copy(H.at(5.86,Q.gate,Q.c[1]+.64));DIR.copy(tang(0));act.hall={gate,Q,H,kick,lit:share,race,pitch,spray,get since(){return on?act.t-open:-1},get level(){return HL()},free(){endT=act.t;pour(0)}};if(act.woke('sluice')&&!on){on=true;open=act.t-1e3;fell=shutEnd()?false:act.t-1e3;lift.x=lift.to=.60}},close(){H=null},
  tick(dt,t){if(!H)return;if(byTour&&!G.done&&act.eye.x<250)shut();
   if(act.tour&&!shutEnd()&&!go()&&here()&&act.eye.distanceTo(gate)<6.5)burst(false);
   HU.qG.value=cl(lift.step(dt),0,.66);const a=go()?t-open:-1;HU.qT.value=a;HU.qE.value=shutEnd()?-1:t-endT;HU.qD.value=act.puzzle?1:0;
   HU.qI.value=act.damp(HU.qI.value,go()?a<6?.13*Math.exp(-a*.35)+.03:.03:.045*hold,go()?9:5,dt);
   const s=a<0?0:Math.min(HEADS(a),99),end=s>Q.race,X=HU.qH.value;if(a>=0&&s<Q.race+(shutEnd()?0:3)){const o=end?H.at(5.6-Math.min((s-Q.race),3)*1.0,Q.end,Q.w[2]+.15):race(s,.12);X.set(o.x,o.y,o.z,2.4*Math.min(1,a*9))}else X.w=X.w<.003?0:act.damp(X.w,0,1.6,dt);
   let sum=0;for(let i=0;i<7;i++){const d=t-kick[i],w=a<0?-1:a-TA(sm(i));let e=0;if(w>0)e=.075+.022*Math.sin(t*1.57-i*.75);if(d<9&&d>=0)e+=.85*Math.min(1,d*16)*Math.exp(-d*.95);M[i]=e*(w>0&&w<1.2&&d>9?w/1.2:1);M[i]=act.puzzle&&i===3?0:M[i]+share[i]*(.62+.06*Math.sin(t*1.57-i));sum+=M[i]}HU.qS.value=sum+X.w;
   const b=fell!==false?t-fell:-1;HU.qB.value=b;const to=b<0?0:1-Math.exp(-Math.max(b-.3,0)*.62);HU.qP.value=b>60?1:Math.max(to,Math.min(HU.qL.value,4)/4);HU.qN.value=b<3.6?0:b>400?.10+.03*Math.sin(t*1.57):(2.0*Math.exp(-(b-3.6)*.42)+.10)*Math.min(1,(b-3.6)*2.5);
   // 흐름: 물길마다 빠르기가 다르고, 연 뒤에는 처음이 가장 빠르다. 되감기지 않게 거리를 쌓는다
   F.x=(F.x+dt*(.16+(go()?.42+1.2*Math.exp(-a*.4):0)))%1e4;F.y=(F.y+dt*1.1)%1e4;F.z=(F.z+dt*(1.35+2.2*Math.exp(-Math.max(a,0)*.35)))%1e4;F.w=(F.w+dt*(.45+.75*HU.qP.value))%1e4;
   // 물머리가 지나는 동안 앞에서 물방울이 튄다
   if(a>=0&&s<Q.race&&(spent-=dt)<0){spent=.045;const o=race(s,.14);spray(o,tang(s).multiplyScalar(2.6).setY(1.3),6,.75,.007,.6,1.2)}
   if(b>=0&&(b<9||here())&&(spent-=dt)<0){spent=Math.min(.10+.05*b,.26);const o=H.at(2.36,Q.end,HL()+.04);spray(o,q.set(0,1.1,0),b<9?4:2,.55,.006,.6)}}}}
