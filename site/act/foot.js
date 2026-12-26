// 발밑: 걷기도 손짓이다. 앞을 보고 걷는 눈에는 3 m 앞의 땅부터 보이므로, 발에서 앞쪽으로 달려 나가는 것만 만든다. 풀은 field.js, 잎과 꽃가루는 wind.js 가 맡고 여기서는 빛과 물이다
// 1. 어두운 굴의 바닥: 디딜 때마다 물빛이 앞으로 결을 따라 번졌다 진다. 숲은 넋을 깨운 뒤에만 이끼가 은은하게 답한다. 깨우기 전의 숲과 바다는 사실적인 풍경 그대로 두고 물결과 물방울, 모래알만 만든다
// 2. 얕은 물과 물가: 채인 물방울이 앞의 물에 떨어져 작은 고리를 만든다
import {inCave} from './cave.js';
export default function(act){const{THREE}=act,v=()=>new THREE.Vector3(),p=v(),q=v();
 const A={forest:.36,cistern:.16,ice:.42},WET=[.50,.56,.58],DIM=[.10,.17,.17];let side=1,woke=act.woke('spirit');act.on('wake',e=>{if(e.id==='spirit')woke=true});
 const water=(x,z)=>act.cur==='cistern'?17.98:Math.max(act.Z[act.cur]?.low?.water(x,z)??-99,act.cur==='ruins'&&x>386?.04:-99);
 act.on('step',({pos,run})=>{if(act.tour)return;const s=Math.hypot(act.vel.x,act.vel.z);if(s<.5)return;const u=act.vel.x/s,w=act.vel.z/s,k=act.cur;side=-side;
  const cave=inCave(pos,k),a0=cave?(pos.x>272?.22:.42):k==='forest'&&!woke?0:A[k];if(a0&&!(k==='ice'&&pos.x>57)){const b=.34*side,d=run?2.6:2.1,x=pos.x+u*d-w*b,z=pos.z+w*d+u*b,y=act.floor(x,z,pos.y)??pos.y;act.glow({pos:p.set(x,y+.03,z),r:run?2.0:1.6,amp:a0*(act.calm?.6:1)*(woke&&k==='forest'?1.7:1),vein:2.3,hue:0,secs:run?.6:.85}).stop(woke&&k==='forest'?1.9:1.3)}
  if(k==='ruins'&&pos.x>386){const stone=pos.x>413.4&&pos.x<425;
   // 바다의 징검돌: 디딘 울림이 돌 둘레 물에 고리로 번지고 물방울이 튄다. 물이 1.7 m 아래라 앞쪽 좌우 넓게 고른다
   if(stone){for(let i=0;i<3;i++){const a=2.2+Math.random()*4.2,b=(i&1?1:-1)*(1.1+Math.random()*1.6),x=pos.x+u*a-w*b,z=pos.z+w*a+u*b,h=water(x,z);if(h<-1||h>pos.y)continue;const g=act.floor(x,z,pos.y);if(g!=null&&g>h)continue;act.after(.05+a*.05,()=>{act.drop(x,z,run?1:.8);act.fx.emit({pos:p.set(x,h+.05,z),vel:q.set(u*.3,2.2+.8*!!run,w*.3),n:act.calm?4:11,spread:.55,jitter:.10,kind:2,size:.006+.0019*a,life:.75,color:[.95,.86,.76],alpha:.6})})}return}
   // 모래: 발끝에서 앞으로 튄 모래알이 볕을 받는다
   if(pos.y<4&&!act.calm)for(let i=0;i<2;i++){const a=2+Math.random()*1.4,b=.5*(i?1:-1)*Math.random(),x=pos.x+u*a-w*b,z=pos.z+w*a+u*b,y=act.floor(x,z,pos.y);if(y==null||water(x,z)>y)continue;act.after(.05,()=>act.fx.emit({pos:p.set(x,y+.02,z),vel:q.set(u*.9,1.3,w*.9),n:run?14:9,spread:.5,jitter:.07,kind:4,size:.0075,alpha:.9,color:[.95,.74,.48],life:.6,grav:.9,drag:.6}))}}
  if(k==='forest')return;let n=0;for(let i=0;i<5&&n<2;i++){const a=1.3+Math.random()*2.4,b=(Math.random()-.5)*1.7,x=pos.x+u*a-w*b,z=pos.z+w*a+u*b,h=water(x,z);if(h<pos.y-1||h>pos.y+.5)continue;const f=act.floor(x,z,pos.y);if(f!=null&&f>h-.012)continue;n++;
   act.after(.10+a*.11,()=>{act.drop(x,z,run?.34:.24);act.fx.emit({pos:p.set(x,h+.015,z),vel:q.set(u*.3,.9+.4*!!run,w*.3),n:5,spread:.30,jitter:.03,kind:2,size:.0055,life:.5,color:k==='cistern'?DIM:WET,alpha:.5})})}});
 return{zones:null}}
