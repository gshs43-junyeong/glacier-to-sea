// 이음: 저수조에서 물길을 튼 뒤 유적에 들어서면, 깨어난 물이 걷는 이를 앞질러 물문까지 달려가 문의 새김을 두드린다.
// 물문을 열고 나면 같은 물이 물레방아 아래에서 개울을 타고 바다까지 내려가 등대를 한 번 깜박이게 한다. 다음 것을 깨우면 그 길은 쉰다
// 셰이더도 물체도 더하지 않는다. 움직이는 빛 하나(act.glow 의 자리를 옮긴다)와 알갱이, 물결뿐이다
import {UP,line} from './ruinsgeo.js';
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export default function(act){const{THREE,PAL}=act,v=()=>new THREE.Vector3(),p=v(),q=v();
 const mk=L=>{const A=[[...L[0],0]];for(let i=1;i<L.length;i++)A.push([...L[i],A.at(-1)[3]+Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1])]);return A};
 const up=line(UP,.6).map(e=>[e[0],e[1],e[2]]);
 const R=[{from:'sluice',to:'gate',L:mk([[302,44,16.4],[318,45.2,15.9],...up])},{from:'gate',to:'light',L:mk([[369.5,53.4,8.6],[376,54,7.6],[385.5,58,4.7],[391,61.5,2],[398,67,1],[410,78,.45],[430,104,.05]])}];
 const at=(L,s,o)=>{let i=1;while(i<L.length-1&&L[i][3]<s)i++;const a=L[i-1],b=L[i],k=cl((s-a[3])/(b[3]-a[3]||1));return o.set(a[0]+(b[0]-a[0])*k,a[2]+(b[2]-a[2])*k,-(a[1]+(b[1]-a[1])*k))};
 let run=null,nx=0,dp=0;
 // 걷는 이에게서 가장 가까운 물길의 자리
 const near=L=>{let s=0,d=1e9;for(let e=0;e<=L.at(-1)[3];e+=1){const h=at(L,e,p).distanceTo(act.eye);if(h<d){d=h;s=e}}return[s,d]};
 act.on('wake',e=>{if(!e.quick&&R.some(r=>r.from===e.id))nx=act.t+(e.id==='gate'?9:3)});
 return{zones:['ruins'],tick(dt,t){
  if(!run){if(t<nx||act.cur!=='ruins')return;nx=t+1;const r=R.find(r=>act.woke(r.from)&&!act.woke(r.to));if(!r)return;const[s,d]=near(r.L);if(d>26)return;
   run={r,s:Math.max(0,s-5),e:r.L.at(-1)[3],g:act.glow({pos:at(r.L,Math.max(0,s-5),p),r:2.9,amp:act.calm?1.2:2.3,vein:2.2,hue:0,secs:.4})};act.sfx('water_rush',{pos:p.clone(),gain:.35,pitch:1.2});return}
  const L=run.r.L;at(L,Math.min(run.s,run.e),p);
  // 앞질러 간 뒤에는 열두 걸음쯤 앞에서 늦춰 걷는 이를 데리고 간다. 멈춰 서 있어도 제 갈 길은 간다
  const far=cl((p.distanceTo(act.eye)-8)/7);run.s+=dt*(act.calm?3:6.4-3.7*far);at(L,Math.min(run.s,run.e),p);run.g.pos.copy(p);at(L,Math.min(run.s+.6,run.e),q).sub(p).normalize();
  if(!act.calm&&Math.random()<dt*26)act.fx.emit({pos:p.clone().setY(p.y+.12),vel:q.clone().multiplyScalar(2.6).setY(1.5),n:6,spread:.55,jitter:.20,kind:0,size:.007+.0022*p.distanceTo(act.eye),life:1.5,drag:1.2,grav:.10,color:PAL.live});
  if((dp-=dt)<0){dp=.16;act.drop(p.x,p.z,.55)}
  if(run.s>=run.e){run.g.stop(2.4);const g=act.targets.find(g=>g.id===run.r.to);try{g?.nudge?.(true)}catch(e){}if(run.r.to==='gate')act.sfx('stone_thud',{pos:p.clone(),gain:.35,pitch:1.2});nx=t+(run.r.to==='gate'?11:16);run=null}}}}
