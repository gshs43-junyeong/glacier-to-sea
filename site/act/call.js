// 부름: 아직 깨우지 않은 것이 말없이 걷는 이를 부른다. 닿는 거리의 두 배쯤 안에 들어 화면에 보이면 3~4초마다 한 번, 1초 동안 스스로 숨을 쉰다. 세 번 불러도 오지 않으면 13초에 한 번으로 뜸해진다
// (빛이 한 점에서 결을 따라 번졌다 지고, 겉에서 티끌이 한 줌 피어오르고, 대상이 nudge() 를 가졌으면 제 몸도 살짝 움직인다).
// 가까이 지나치는데 화면 밖에 있으면, 눈앞에서 티끌 한 줄기가 그쪽으로 흘러가고 그 자리에서 낮은 소리가 한 번 난다. 화살표도 글자도 없다
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export default function(act){const{THREE,PAL}=act,v=()=>new THREE.Vector3(),p=v(),f=v(),a=v(),b=v(),st=new Map(),L=[];let nx=0,quiet=0;
 // 볕이 드는 곳에서는 빛이 묻히므로 세게, 어두운 곳에서는 여리게
 const LIT={ice:2.2,gorge:2.4,cistern:.75,forest:.7,ruins:2.6},warm=g=>/^(lamp|light|gate|bell)/.test(g.id);
 const face=(g,q)=>{f.copy(act.eye).sub(q);const d=f.length();return f.multiplyScalar(Math.min(g.big?.9:.18,d*.4)/Math.max(d,.01)).add(q)};
 function breathe(g,q,d,first){const w=warm(g),big=!!g.big,lp=/^lamp/.test(g.id),o=face(g,q);   // 등잔은 담에 붙어 있어, 세게 부르면 돌 틈이 전구처럼 빛난다
  act.glow({pos:q,r:(big?1.5:.7)+.07*d,amp:(LIT[act.cur]||1)*(first?1.25:1)*(lp?.5:1),hue:w?1:0,vein:big?1.5:lp?1.1:2.4,secs:.75}).stop(2.1);
  const c=w?PAL.ember:PAL.live,n=first?16:9;for(let i=0;i<3;i++)act.after(i*.12,()=>act.fx.emit({pos:o0.copy(q).add(a.copy(o).sub(q)),vel:b.copy(act.eye).sub(q).normalize().multiplyScalar(.22).setY(.30+.10*i),n:n/3,spread:.16+.012*d,jitter:(big?.34:.10)+.012*d,kind:0,size:.0065+.0042*Math.min(d,16),life:1.9,drag:1.1,grav:-.012,color:c}));
  if(first&&act.t>quiet){quiet=act.t+5;act.sfx(w?'chime':'ripple_chime',{pos:q.clone(),gain:.16,pitch:w?.5:.75})}try{g.nudge?.(first)}catch(e){}}
 const o0=v();let go=null;
 // 눈앞에서 대상 쪽으로 흘러가는 티끌 한 줄기
 function lead(g,q,d){const c=warm(g)?PAL.ember:PAL.live,l=Math.hypot(act.dir.x,act.dir.z)||1,sx=act.eye.x+act.dir.x/l*2.6+act.vel.x*.5,sz=act.eye.z+act.dir.z/l*2.6+act.vel.z*.5,sy=act.eye.y-.35;act.sfx(warm(g)?'chime':'ripple_chime',{pos:q.clone(),gain:.30,pitch:warm(g)?.5:.75});
  // 빛 한 점이 땅을 따라 그쪽으로 미끄러져 간다. 알갱이만으로는 볕에 묻힌다
  const gy=(act.floor(sx,sz,act.pos.y)??act.pos.y)+.05;go={t:0,a:new THREE.Vector3(sx,gy,sz),b:new THREE.Vector3(q.x,Math.max(gy-.4,Math.min(q.y,gy+1.2)),q.z),d,g:act.glow({pos:new THREE.Vector3(sx,gy,sz),r:2.3,amp:(LIT[act.cur]||1)*(act.calm?.6:1.1),hue:warm(g)?1:0,vein:2.4,secs:.25})};
  for(let i=0;i<12;i++)act.after(i*.085,()=>{const m=Math.min(1,3.6/d);a.set(q.x-sx,q.y-sy,q.z-sz).multiplyScalar(m);b.set(-a.z,.35,a.x).normalize().multiplyScalar(.28*Math.sin(i*.8));act.fx.emit({pos:o0.set(sx,sy,sz).add(b),vel:a.multiplyScalar(1.15),n:5,spread:.10,jitter:.055,kind:0,size:.016,life:1.7,drag:.75,grav:-.004,color:c})})}
 return{zones:null,tick(dt,t){if(go){go.t+=dt/Math.min(2.2,.5+go.d*.13);const k=cl(go.t),e=k*k*(3-2*k);go.g.pos.lerpVectors(go.a,go.b,e);const y=act.floor(go.g.pos.x,go.g.pos.z,go.a.y+.5);if(y!=null&&k<.9)go.g.pos.y=y+.05;if(k>=1){go.g.stop(1.6);go=null}}
  if(t<nx||act.tour)return;nx=t+.12;let best=null,bs=1e9,bq=null,bd=0;
  for(const g of act.targets){if(!g.hold||g.done||g.zone&&g.zone!==act.cur||g.pos.isVector3&&g.pos.distanceToSquared(act.eye)>1764||g.can&&!g.can()||act.barred(g.id))continue;const q=typeof g.pos==='function'?g.pos():g.pos;if(!q)continue;const d=q.distanceTo(act.eye);let s=st.get(g);if(!s)st.set(g,s={next:0,led:-1,in:0,miss:0});
   if(d>cl(Math.min(g.r*2.5,g.r+14),20,42)){s.in=0;s.miss=0;s.n=0;continue}
   const c=p.copy(q).sub(act.eye).dot(act.dir)/Math.max(d,.01);
   if(c>.76){s.miss=0;if(g===act.focus&&act.charge>0){s.next=t+2;continue}if(t<s.next)continue;const k=d*(1.6-c);if(k<bs){bs=k;best=g;bq=p.copy(q).clone();bd=d}}
   else if(d<(g.big?Math.min(18,g.r*2):Math.max(5.2,g.r*1.7))&&Math.abs(q.y-act.eye.y)<4&&t>s.led&&t>quiet){s.miss+=.12;if(s.miss>.3){s.led=t+24;s.miss=0;quiet=t+4;lead(g,q.clone(),d);return}}}
  if(best){const s=st.get(best);breathe(best,bq,bd,!s.in);s.in=1;s.n=(s.n||0)+(bd<best.r*1.2);s.next=t+(s.n>3?13:best===act.focus?2.6:bd>best.r*2?4.6:3.4)}}}}
