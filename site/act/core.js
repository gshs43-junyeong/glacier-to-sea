// 상호작용의 뼈대. 입력, 바람, 물결, 생명, 손맛, 알갱이, 기억을 한곳에서 다루고 모듈(site/act/*.js)에 같은 도구를 준다.
/* 모듈의 모양:  export default async function(act){ ...; return {zones:['forest'], open(zone,z){}, close(zone){}, tick(dt,t){}} }
   zones 를 적으면 그 구역 가운데 하나라도 화면에 있을 때만 tick 이 불린다. 적지 않으면 늘 불린다. open/close 는 구역 자료(z.group, z.fx)가 올라오고 버려질 때.
   오래 걸리는 준비는 *prep(zone,z) 제너레이터에 둔다. 걷는 이가 다른 구역에 있을 때 open 앞에서 yield 마다 화면을 쉬며 돌린다. 바로 열리는 때(첫 화면, 시험)에는 불리지 않으므로 open 이 스스로도 만들 수 있어야 한다.
 도구:
   act.THREE, U(공용 유니폼), S(장면), cam, Z(구역), R, W(world.json), TR(숲 나무: 텍스처는 TR.uniforms 의 lc ln bk), PAL(발광색), shot(화면 시험 중), calm(움직임 줄이기), tour(자동 둘러보기 중), t(시각), cur(지금 구역)
   act.pos (발, Vector3)   act.vel (걷는 속도, Vector3)   act.eye (눈)   act.dir (보는 방향)
   act.group(zone)         그 구역이 보일 때만 그려지는 THREE.Group. 층은 1. 모듈의 물체는 여기에 넣는다
   act.floor(x,z,y)        걷는 바닥 높이나 null
   act.wind(o,dir,s)       바람을 일으킨다. s 0~1.2. dir 이 없으면 사방으로.   act.windAt(p,out) 그 자리의 바람
   act.drop(x,z,amp)       물결 하나. amp .1 빗방울, .5 손, 1 돌
   act.glow({pos,r,amp,hue,vein,secs}) 생명의 빛을 땅과 나무에 번지게 한다. {stop(secs)} 를 돌려준다. 동시에 6곳까지, 가까운 것이 우선
   act.target({id,zone,pos,r,label,hold,touch(),holding(k,dt),letgo(k),wake(quick),can(),big})
                           손댈 수 있는 것. pos 는 Vector3 또는 함수. hold(초)를 적으면 누르고 있어야 하고, 차면 wake 가 불린다. 짧게 누르면 touch 이고, 없으면 재질(mat: stone ice lamp)에 맞는 작은 기본 반응이 나온다.
                           wake 는 한 번만 불리고 기억된다. 다시 왔을 때는 wake(true) 로 불리니 연출 없이 끝난 모습으로 만든다
                           nudge(first) 를 두면 아직 깨우지 않은 대상이 걷는 이를 부를 때(act/call.js, 3~4초마다) 함께 불린다. 제 몸을 살짝 움직이거나 빛내는 데 쓴다
   act.woke(id)            이미 깨웠는지     act.wokeCount()     act.keep(id) 깨우는 대상이 아닌 것(푼 퍼즐)을 기억한다
   act.puzzle              퍼즐 방식인가(아니면 산책). 퍼즐은 act/puzzle.js 가 맡는다     act.barred(id)  퍼즐을 풀기 전이라 집히지 않는 대상인가     act.go(zone,[x,y,z],yaw,pit)  그 자리로 옮긴다
   act.on(name,fn)/emit    gust{o,dir,s} step{pos,foot,run,ground} drop{x,z,amp} charge{k} release{k} touch{target} wake{id,target,quick} focus{target} splash zone{from,to}
   act.sfx(name,{pos,gain,pitch})  소리(sound.js 가 받는다. 없으면 조용하다)
                           pitch 는 배율이다(1 = 본디 높이, 2 = 한 옥타브 위, .5 = 아래). 가락 있는 소리는 가장 가까운 D 단조 5음으로 저절로 맞춘다
   act.shake(a) .2 발밑 .5 돌문 1 큰 것   act.kick(pitch,yaw) 라디안   act.fov(d) 도   act.slow(scale,sec) 느려짐   act.buzz(ms|배열)
   act.spring(k,c,x)       감쇠 용수철 {x,v,to,step(dt)}     act.ease{outBack,outExpo,inOut,outElastic}   act.damp(a,b,rate,dt)
   act.fx.emit({pos,vel,n,spread,life,size,kind,color,grav,drag,jitter})  공용 알갱이. kind 0 빛 1 먼지 2 물방울 3 불티(가는 줄) 4 눈·얼음 가루
   act.warm(zone,물체)     셰이더와 버퍼를 실제 화면과 같은 형식으로 미리 만든다(open 에서 부른다. visible 이 false 인 것도 된다). 걷는 이가 다른 구역에 있으면 끝날 때까지 그 구역의 물체를 그리지 않는다
   act.after(sec,fn)       화면 시간(느려짐 반영)으로 미룬 일
*/
import * as THREE from 'three';
import {FU,PAL,windAt,fieldTick,NG,NR,NL} from './field.js';
import {wakeTick} from './field.js';   // 몸이 가르는 공기
import {mods} from './index.js';
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),v3=()=>new THREE.Vector3();
export async function makeAct(o){
 const{U,S,cam,Z,R,W,q,shot}=o,mq=matchMedia('(prefers-reduced-motion:reduce)');let calm=mq.matches;mq.addEventListener?.('change',e=>{calm=e.matches;if(calm){sl=1;slEnd=0;tr=0;try{navigator.vibrate?.(0)}catch(x){}}});const Q=[],ev={},G={},T=[],later=[],mem=new Set(),wait={};
 const KEYS={walk:'glacier-to-sea.woke',puzzle:'glacier-to-sea.puzzle'},had=m=>{try{const a=JSON.parse(localStorage.getItem(KEYS[m])||'[]');return Array.isArray(a)?a.filter(i=>typeof i==='string'&&i.length<64):[]}catch(e){return[]}};let mode=q.has('puzzle')?'puzzle':'walk';if(!shot&&!q.has('puzzle'))try{if(localStorage.getItem('glacier-to-sea.mode')==='puzzle')mode='puzzle'}catch(e){}if(!shot)for(const i of had(mode))mem.add(i);for(const i of(q.get('woke')||'').split(','))if(i)mem.add(i);const all=q.get('woke')==='all';
 const save=()=>{try{if(!shot)localStorage.setItem(KEYS[mode],JSON.stringify([...mem]))}catch(e){}};
 const act={THREE,U,S,cam,Z,R,W,TR:o.TR,PAL,shot,get calm(){return calm},t:0,get tour(){return o.tour()},get cur(){return o.cur()},get puzzle(){return mode==='puzzle'},pos:o.pos,vel:v3(),eye:cam.position,dir:v3(),windAt,focus:null,charge:0,ts:1,barred:()=>false,go:(...a)=>o.go(...a),floor:(x,z,y)=>{const f=o.floor(x,z,y??o.pos.y);return f?f[0]:null},
  group(k){if(!G[k]){G[k]=new THREE.Group();G[k].visible=false;S.add(G[k])}return G[k]},
  on(n,f){(ev[n]??=[]).push(f);return()=>ev[n].splice(ev[n].indexOf(f),1)},emit(n,d={}){for(const f of ev[n]||[])try{f(d)}catch(e){console.error('상호작용 '+n+': '+e.message)}},
  async warm(k,g){const n=k&&k!==act.cur,on=zs[k];if(n)wait[k]=(wait[k]||0)+1;try{await o.warm(g,()=>!window.ready||k===act.cur,()=>!!k&&zs[k]!==on)}catch(e){console.warn('상호작용 '+(k||'')+' 준비: '+e.message)}finally{if(n)wait[k]--}},
  sfx(name,p){act.emit('sfx',{name,...p})},after(s,f){later.push([act.t+s,f])},
  damp:(a,b,r,dt)=>b+(a-b)*Math.exp(-r*dt),
  ease:{outBack:x=>1+2.70158*(x-1)**3+1.70158*(x-1)**2,outExpo:x=>x>=1?1:1-2**(-10*x),inOut:x=>x*x*(3-2*x),outElastic:x=>x<=0?0:x>=1?1:2**(-10*x)*Math.sin((x*10-.75)*2.0944)+1},
  spring(k=120,c=12,x=0){return{x,v:0,to:x,k,c,step(dt){for(let n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;n--;){this.v+=((this.to-this.x)*this.k-this.v*this.c)*h;this.x+=this.v*h}return this.x}}}};
 // ---------- 바람과 물결
 let gi=0,ri=0;act.wind=(p,d,s=.5)=>{const A=FU.gA.value[gi],B=FU.gB.value[gi];gi=(gi+1)%NG;A.set(p.x,p.y,p.z,act.t);d?B.set(d.x,d.y,d.z,0).normalize():B.set(0,0,0,0);B.w=cl(s,0,1.2);act.emit('gust',{o:p.clone(),dir:d?d.clone():null,s:B.w})};
 act.drop=(x,z,a=.5)=>{FU.rA.value[ri].set(x,z,act.t,a);FU.rOn.value=1;ri=(ri+1)%NR;act.emit('drop',{x,z,amp:a})};
 // ---------- 생명의 빛: 번지는 반지름과 세기는 여기서 계산하고 가까운 여섯 곳만 셰이더에 넘긴다
 const L=[],byNear=(a,b)=>a.pos.distanceToSquared(cam.position)-b.pos.distanceToSquared(cam.position);act.glow=g=>{const e={pos:g.pos.clone(),r:g.r??5,amp:g.amp??1,hue:g.hue??0,vein:g.vein??1,secs:g.secs??3,t0:act.t-(g.quick?1e3:0),end:0,stop(s=2){this.end=act.t+s;this.es=s}};L.push(e);return e};
 const lifeTick=()=>{if(!L.length){FU.lN.value=0;return}for(let i=L.length;i--;)if(L[i].end&&act.t>L[i].end)L.splice(i,1);if(L.length>1)L.sort(byNear);let n=0;for(const e of L){if(n>=NL||e.pos.distanceTo(cam.position)>e.r+70)break;const k=cl((act.t-e.t0)/e.secs),f=e.end?cl((e.end-act.t)/e.es):1;FU.lA.value[n].set(e.pos.x,e.pos.y,e.pos.z,e.r*(1-(1-k)**3));FU.lB.value[n].set(e.t0,e.amp*f*Math.min(1,k*4),e.hue,e.vein);n++}FU.lN.value=n};
 // ---------- 손맛
 let tr=0;const kp=act.spring(150,15),ky=act.spring(150,15),fv=act.spring(90,13);let base=0,sl=1,slEnd=0;
 act.shake=a=>{if(!calm)tr=Math.min(1,tr+a)};act.kick=(p=0,y=0)=>{if(!calm){kp.v+=p*12;ky.v+=y*12}};act.fov=d=>{if(!calm)fv.v+=d*8};act.slow=(s,sec)=>{if(!calm&&!shot){sl=s;slEnd=performance.now()+sec*1e3}};act.buzz=p=>{try{if(!calm)navigator.vibrate?.(p)}catch(e){}};
 // ---------- 알갱이: 그리기 한 번. 곱해 둔 알파로 빛과 먼지를 함께 섞는다
 const N=2200,pb=new THREE.InstancedInterleavedBuffer(new Float32Array(N*16),16),pg=new THREE.InstancedBufferGeometry();pb.setUsage(THREE.DynamicDrawUsage);pg.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));pg.setIndex([0,1,2,0,2,3]);['p0','v0','a0','c0'].forEach((n,i)=>pg.setAttribute(n,new THREE.InterleavedBufferAttribute(pb,4,i*4)));pg.instanceCount=0;pb.array.fill(-1e3);
 const pm=new THREE.Mesh(pg,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,vertexShader:o.FIELD+`attribute vec4 p0,v0,a0,c0;varying vec2 T;varying vec4 C;varying float Kd;varying vec3 Sd;
 vec3 at(float t){float k=max(v0.w,.02);vec3 g=vec3(0.,-9.8*c0.w,0.);vec3 q=p0.xyz+(v0.xyz-g/k)*(1.-exp(-k*t))/k+g*t/k;return q+gust(q)*min(k,3.)*.5*t;}
 void main(){float t=tF-p0.w,l=t/a0.x;T=position.xy;Kd=a0.z;if(l<0.||l>1.){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 P=at(t);float f=smoothstep(0.,.08,l)*(Kd==1.?pow(1.-l,1.5):smoothstep(1.,.55,l)),r=a0.y*(Kd==1.?.4+1.6*sqrt(l):Kd==0.?1.-.4*l:1.);
 vec4 m=viewMatrix*vec4(P,1.);vec2 e=position.xy*r;Sd=vec3(fract(p0.x*7.31+p0.y*3.7+v0.x*5.1)*17.,fract(p0.z*5.93+v0.z*4.3+v0.y*2.9)*17.,l);if(Kd==1.){float an=Sd.x*2.+l*(Sd.y*.12-1.),q_=.78+.028*Sd.y;vec2 h=vec2(e.x*q_,e.y/q_);e=vec2(h.x*cos(an)-h.y*sin(an),h.x*sin(an)+h.y*cos(an));}if(Kd==3.||Kd==2.){vec3 u=(viewMatrix*vec4(at(t+.02)-P,0.)).xyz;vec2 d=u.xy/max(length(u.xy),1e-4);float s=1.+min(length(u.xy)*(Kd==3.?90.:26.),Kd==3.?9.:3.);e=d*position.y*r*s+vec2(d.y,-d.x)*position.x*r;}m.xy+=e;C=vec4(c0.rgb,a0.w)*f*smoothstep(.15,.6,-m.z);gl_Position=projectionMatrix*m;}`,
 fragmentShader:`varying vec2 T;varying vec4 C;varying float Kd;varying vec3 Sd;
 float h2(vec2 p){uvec2 q=uvec2(ivec2(p)+4096);uint n=q.x*1597334677u^q.y*3812015801u;n=(n^(n>>15u))*2246822519u;return float((n^(n>>13u))&0xffffu)/65535.;}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
 void main(){float d=dot(T,T);if(d>1.)discard;float k=1.-d;
 if(Kd==1.){vec2 q=T*1.35+Sd.xy*3.;q+=.55*vec2(vn(q*1.1+Sd.z*.7),vn(q*1.1+9.-Sd.z*.5));float n=vn(q*1.7)*.56+vn(q*3.9+3.1)*.29+vn(q*8.3+7.7)*.15;k=k*k*smoothstep(.30+.22*Sd.z,.86,n+.30*k)*.95;}   // 먼지: 뭉게뭉게한 결이 있고 흩어질수록 성겨진다
 else if(Kd==0.)k=k*k*k;else if(Kd==4.)k=smoothstep(0.,.5,k);gl_FragColor=vec4(C.rgb*k,C.a*k);}`}));pm.frustumCulled=false;pm.renderOrder=6;pm.layers.set(1);S.add(pm);
 let pi=0,plive=0;const KIND=[[.02,0,.6,1.2,-.01,1.2],[.18,.5,1.2,2.2,.01,2.4],[.012,.55,.5,1.1,1,.25],[.007,0,.35,.8,.6,1.4],[.016,.8,1,2.4,.12,2]];   // 크기, 알파, 수명 최소, 최대, 무게, 저항
 const g3=()=>Math.random()+Math.random()+Math.random()-1.5,CB=[.30,.26,.21],CW=[.55,.66,.70];
 act.fx={emit({pos,vel,n=8,spread=.6,life,size,kind=0,color,grav,drag,jitter=.05,alpha}){const K=KIND[kind],c=color||(kind===0||kind===3?PAL.live:kind===1?CB:CW),a=pb.array;n=Math.ceil(Math.min(n,400));if(!(n>0)){plive=act.t+6;return}const p0=pi;const all=pg.instanceCount<N;
   for(let i=0;i<n;i++){const j=pi*16,s=(size??K[0])*(.6+.8*Math.random()),b=kind===0||kind===3?.7+Math.random()*1.4:.7+.5*Math.random();
   a[j]=pos.x+g3()*jitter;a[j+1]=pos.y+g3()*jitter;a[j+2]=pos.z+g3()*jitter;a[j+3]=act.t;a[j+4]=(vel?.x||0)+g3()*spread;a[j+5]=(vel?.y||0)+g3()*spread;a[j+6]=(vel?.z||0)+g3()*spread;a[j+7]=drag??K[5];a[j+8]=(life??(K[2]+(K[3]-K[2])*Math.random()))*(life?.7+.6*Math.random():1);a[j+9]=s;a[j+10]=kind;a[j+11]=alpha??K[1];a[j+12]=c[0]*b;a[j+13]=c[1]*b;a[j+14]=c[2]*b;a[j+15]=grav??K[4];pi=(pi+1)%N;if(all)pg.instanceCount=Math.min(N,Math.max(pg.instanceCount,pi||N))}
   // 바뀐 칸만 올린다(전체는 141 kB). 한 바퀴 돌았으면 두 토막이다
   if(pb.updateRanges.length>40){pb.clearUpdateRanges();pb.addUpdateRange(0,N*16)}else if(p0+n<=N)pb.addUpdateRange(p0*16,n*16);else{pb.addUpdateRange(p0*16,(N-p0)*16);pb.addUpdateRange(0,(p0+n-N)*16)}pb.needsUpdate=true;plive=act.t+6}};
 // ---------- 손댈 수 있는 것과 입력
 // 방식을 고른다. 산책과 퍼즐은 기억을 따로 두므로, 어느 쪽이든 깨운 것이 있으면 false 를 돌려주어 새로 열게 한다
 act.mode=m=>{if(m===mode)return true;const free=!mem.size&&!had(m).length;try{localStorage.setItem('glacier-to-sea.mode',m)}catch(e){}if(!free)return false;mode=m;return true};
 act.keep=id=>{if(!mem.has(id)){mem.add(id);save()}};
 act.woke=id=>all||mem.has(id);act.wokeCount=()=>mem.size;const at=g=>typeof g.pos==='function'?g.pos():g.pos;
 act.wake=(g,quick=false)=>{g=typeof g==='string'?T.find(x=>x.id===g):g;if(!g||g.done)return;g.done=true;if(!quick&&!act.tour){mem.add(g.id);save()}try{g.wake?.(quick)}catch(e){console.error('상호작용 '+g.id+': '+e.message)}act.emit('wake',{id:g.id,target:g,quick})};
 act.target=g=>{g={r:3.6,label:'',...g};T.push(g);if(g.id&&g.hold&&act.woke(g.id))act.after(0,()=>act.wake(g,true));return g};act.targets=T;
 const ui=document.createElement('div');ui.id='act';ui.innerHTML='<svg viewBox="-24 -24 48 48" aria-hidden="true"><circle r="17" class="o"/><circle r="17" class="w"/><circle r="17" pathLength="1" class="p"/><circle r="2.4" class="d"/></svg><span aria-live="polite" aria-atomic="true"><b></b><i>Hold</i></span>';ui.hidden=true;document.body.append(ui);const ring=ui.querySelector('.p'),lab=ui.querySelector('span'),svg=ui.firstChild;
 const btn=document.createElement('button');btn.id='breath';btn.type='button';btn.textContent='Breath';btn.setAttribute('aria-label','Breath: tap to touch, or hold and let go to send a gust');document.body.append(btn);
 const css=document.createElement('style');css.textContent=`#act{position:absolute;left:0;top:0;width:48px;height:48px;margin:-24px;pointer-events:none;color:#e9f6f2;opacity:0;transition:opacity .25s;will-change:transform}#act.on{opacity:1}#act svg{width:48px;height:48px;overflow:visible;filter:drop-shadow(0 0 3px #0009)}#act circle{fill:none;stroke:currentColor;stroke-width:1;opacity:.55}#act .p{stroke:var(--ky);stroke-width:2.4;opacity:1;stroke-dasharray:0 1;transform:rotate(-90deg);stroke-linecap:round}#act .d{fill:currentColor;stroke:none;opacity:.95}#act .o{transform:scale(1.7);opacity:0;transition:transform .42s cubic-bezier(.2,.9,.25,1),opacity .3s}#act.on .o{transform:none;opacity:.6}#act .w{opacity:0}#act.pop .w{animation:apw .55s cubic-bezier(.1,.7,.3,1)}#act.pop .d{animation:apd .3s}@keyframes apw{from{transform:scale(.5);opacity:.95;stroke:#8af0e0;stroke-width:2.5}to{transform:scale(1.75);opacity:0}}@keyframes apd{40%{transform:scale(1.9)}}#act span{position:absolute;left:50%;top:52px;transform:translate(-50%,0);white-space:nowrap;font:15px/20px Batang_,Georgia,serif;text-align:center;padding:3px 13px 4px;border-radius:14px;background:color-mix(in srgb,var(--sf) 72%,transparent)}#act b{font-weight:400}#act i{display:block;font:12px system-ui,sans-serif;line-height:16px;opacity:.78}#act .hey i{color:var(--ky);opacity:1}
#breath.dn{transform:scale(.92);border-color:var(--ky);box-shadow:0 0 0 5px color-mix(in srgb,var(--ky) 15%,transparent),0 0 22px color-mix(in srgb,var(--ky) 33%,transparent)}#breath{position:absolute;right:18px;bottom:22px;width:68px;height:68px;border-radius:50%;font:16.5px Batang_,Georgia,serif;transition:transform .3s,box-shadow .5s,border-color .3s,opacity .5s;padding:0;touch-action:none;user-select:none;-webkit-user-select:none}@media(prefers-reduced-motion:reduce){#act *{animation:none!important;transition:none!important}}@media(max-width:600px){#breath{bottom:60px}}`;document.head.append(css);
 act.on('touch',()=>{ui.classList.remove('pop');void ui.offsetWidth;ui.classList.add('pop')});
 // 재질마다 손이 닿는 소리와 부스러기. 모듈이 mat 를 적지 않으면 자리로 짐작한다
 const MAT={stone:{s:'stone_step',p:.9,g:.5,e:{kind:1,n:7,size:.045,alpha:.20,life:1,spread:.36}},ice:{s:'ice_ring',p:2,g:.28,e:{kind:4,n:10,size:.008,life:.9,spread:.35}},lamp:{s:'stone_step',p:1.6,g:.35,e:{kind:3,n:4,size:.005,color:PAL.ember.map(v=>v*.5),life:.5,spread:.35}}},mat=g=>MAT[g.mat]||(/^lamp/.test(g.id)?MAT.lamp:g.zone==='ice'?MAT.ice:MAT.stone);
 const hv=v3(),face=g=>{const p=at(g);if(!p)return null;hv.copy(cam.position).sub(p);const d=hv.length();return hv.multiplyScalar(Math.min(g.big?.9:.18,d*.4)/Math.max(d,.01)).add(p)};   // 대상의 눈 쪽 겉면
 // 고리: 누르면 그 장면에서 바로 오므라들고 놓으면 되튄다
 const rg=act.spring(230,13,1);
 // touch 가 없는 대상도 손에 답한다: 부스러기, 재질의 소리, 겉에 번졌다 지는 옅은 빛. 오래 눌러야 한다는 말이 잠깐 또렷해진다
 const tapped=g=>{const m=mat(g),p=face(g);if(!p)return;const d=p.distanceTo(cam.position),k=Math.max(1,d*.22);act.sfx(m.s,{pos:p.clone(),gain:m.g,pitch:m.p});act.fx.emit({pos:p,vel:{x:0,y:.25,z:0},...m.e,size:m.e.size*k,jitter:.05*k});act.glow({pos:p,r:.7+.12*d,amp:.45,hue:m===MAT.lamp?1:0,secs:.35}).stop(1.5);act.kick(.008);act.buzz(8);rg.v+=5;if(g.hold){lab.classList.add('hey');clearTimeout(tapped.t);tapped.t=setTimeout(()=>lab.classList.remove('hey'),1400)}};
 // 누르기는 한 번에 하나다. 끌기로 바뀐 손(moved)과 아직 모으지 않은 화면 누르기는 숨 단추와 자판에 자리를 내준다
 // 퍼즐에서는 화면을 누른 그 자리의 것을 집는다: 누르고 있는 동안 눈길(act.dir)을 손끝 쪽으로 돌린다. 거기에 아무것도 없으면 가운데 것이 집힌다
 const tip=()=>{if(!down||down.src!=='mouse'||down.moved||!act.puzzle||Math.hypot(down.x-innerWidth/2,down.y-innerHeight/2)<18)return false;act.dir.set(down.x/innerWidth*2-1,1-down.y/innerHeight*2,.5).unproject(cam).sub(cam.position).normalize();return true};
 let down=null,ph=0;const letgo=(g,k)=>{try{g.letgo?.(k)}catch(e){console.error('상호작용 '+g.id+': '+e.message)}};
 const press=(src,x=0,y=0,id=null,slop=7)=>{if(down&&!down.moved&&(down.held||down.src!=='mouse'||src==='mouse'))return;down={src,id,x,y,slop,t:act.t,moved:false};if(src==='mouse'&&tip())focus();
  const g=act.focus;rg.x=Math.min(rg.x,.88);rg.to=.80;if(g||src!=='mouse'){const p=g&&at(g);act.sfx(p?mat(g).s:'breath_in',{...(p&&{pos:p.clone()}),gain:.10,pitch:1.5});act.kick(-.004)}};
 // 그만두기: 바람도 깨우기도 없이 모으던 것만 푼다. 초점을 잃거나, 끌거나, 대상에서 멀어질 때
 // 놓친 숨은 한꺼번에 사라지지 않고 1~2초에 걸쳐 빠진다(dr). 빠지기 전에 다시 누르면 남은 데서 이어진다. 거의 다 채웠으면(.9) 깨운 것으로 본다
 let dr=null;const drain=(g,k)=>{if(g&&k>.08)dr={g,k,v:k/(1+k)}},done=g=>{down=null;dr=null;act.charge=0;act.kick(.03);rg.v+=7;act.wake(g)};
 const cancel=()=>{const d=down,k=act.charge;down=null;act.charge=0;if(d?.held&&d.g){drain(d.g,k);letgo(d.g,0)}};
 const lift=src=>{if(!down||src&&down.src!==src)return;if(tip()&&!down.held)focus();const d=down;down=null;const g=act.focus;const k=act.charge;if(d.held&&k-(d.k0||0)>.08){if(d.g){if(k>=.9)return done(d.g);drain(d.g,k);letgo(d.g,k)}else{act.emit('release',{k});blow(k)}}else if(!d.moved){if(d.held&&d.g){drain(d.g,k);letgo(d.g,0)}   // 조금 길게 눌렀을 뿐 모은 것이 없으면 손으로 본다
  if(g&&!(g.done&&g.hold)){try{g.touch?g.touch():tapped(g)}catch(e){console.error('상호작용 '+g.id+': '+e.message)}act.emit('touch',{target:g})}else{act.emit('release',{k:.1});blow(.1)}}act.charge=0};
 const blow=k=>{const p=cam.position.clone().addScaledVector(act.dir,.4);act.wind(p,act.dir,.18+1.02*k*k);act.kick(.018+.05*k,0);act.fov(2+6*k);if(k>.6)act.shake(.18);act.buzz(k>.6?[12,30,26]:10)};act.breathe=blow;act.press=press;act.lift=lift;act.cancel=cancel;
 // 화면: 처음에 조금이라도 끌면 둘러보기다. 모으는 중에 크게 끌어도 둘러보기로 보고 숨을 거둔다. 두 번째 손가락이 닿으면 손짓이 아니다
 const c=R.domElement,mine=e=>down&&down.id===e.pointerId;c.addEventListener('pointerdown',e=>{if(e.button)return;if(!e.isPrimary){if(down?.src==='mouse'){cancel();return}if(down)return}press('mouse',e.clientX,e.clientY,e.pointerId,e.pointerType==='mouse'?7:11)});
 c.addEventListener('pointermove',e=>{if(!mine(e)||down.src!=='mouse')return;const m=Math.hypot(e.clientX-down.x,e.clientY-down.y);if(!down.held){if(m>down.slop)down.moved=true}else if(m>(down.g?64:down.slop*3))cancel()});
 c.addEventListener('pointerup',e=>{if(mine(e))lift('mouse')});for(const n of['pointercancel','lostpointercapture'])c.addEventListener(n,e=>{if(mine(e))cancel()});
 btn.onpointerdown=e=>{if(e.button)return;e.preventDefault();o.grab();press('btn',0,0,e.pointerId);try{btn.setPointerCapture(e.pointerId)}catch(x){}};btn.onpointerup=e=>{if(mine(e))lift('btn')};btn.onpointercancel=btn.onlostpointercapture=e=>{if(mine(e))cancel()};
 const go=e=>e.code==='Space'||e.code==='Enter';btn.onkeydown=e=>{if(!go(e))return;e.preventDefault();if(!e.repeat){o.grab();press('tab')}};btn.onkeyup=e=>{if(go(e)){e.preventDefault();lift('tab')}};btn.onblur=()=>{if(down?.src==='tab')cancel()};btn.onclick=e=>{if(e.detail===0){o.grab();press('tab');lift('tab')}};
 for(const x of[c,btn])x.addEventListener('contextmenu',e=>e.preventDefault());   // 휴대전화에서 길게 누르면 뜨는 창
 addEventListener('keydown',e=>{const s=e.code==='Space';if(!s&&e.code!=='KeyE'||e.ctrlKey||e.metaKey||e.altKey||/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)||s&&e.target.tagName==='BUTTON')return;e.preventDefault();if(!e.repeat){o.grab();press('key',0,0,e.code)}});addEventListener('keyup',e=>{if(down?.src==='key'&&down.id===e.code)lift('key');else if(e.key==='Meta'&&down?.src==='key')cancel()});
 addEventListener('blur',cancel);document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
 const tmp=v3(),old=v3().copy(o.pos),fp=v3();let ft=-9,fk=null,lw=0,lh=0,box=[],mt=0;const TOP=[28,-28,58,-58,90,-90,122,-122,154,186,218],UP=[-64,-96,-128,...TOP];   // top: 세어야 할 금을 이름표가 가리지 않게 위에 단다
 const measure=()=>{mt=act.t+1;lw=lab.offsetWidth/2;lh=lab.offsetHeight;box=['bar','pad','breath','st'].map(i=>document.getElementById(i)?.getBoundingClientRect()).filter(r=>r?.width)};addEventListener('resize',measure);
 // 이름표의 너비는 바뀐 다음 장에 잰다. 글자를 바꾼 그 장에서 재면 브라우저가 화면 배치를 그 자리에서 다시 셈하느라 멎는다
 function seek(){let b=null,m=1e9;if(!act.tour)for(const g of T){if(g.zone&&!G[g.zone]?.visible&&g.zone!==act.cur||g.done&&g.hold&&!g.again||g.can&&!g.can()||act.barred(g.id))continue;const p=at(g);if(!p)continue;tmp.copy(p).sub(cam.position);const d=tmp.length();if(d>g.r)continue;const c=tmp.dot(act.dir)/Math.max(d,.01),need=d<1.2?.55:g.cos?g.cos:g.big?.80:g.hold&&!g.done?.85:d<3.2?.86:.90;if(c<need)continue;const s=(1-c)*6+d/g.r;if(s<m){m=s;b=g}}return b}
 function focus(){let b=seek();const tipped=down?.src==='mouse'&&tip();if(!b&&tipped){cam.getWorldDirection(act.dir);b=seek();if(!b)tip()}
  // 지나가며 뜬 이름표는 1.5초는 남는다. 그동안 누르면 그 대상에 통한다. 누르고 있어야 깨는 것이 새로 집히면 곧장 넘어간다
  let st=false;const f=act.focus;if(f&&b!==f&&!(tipped&&b)&&act.t-ft<1.5&&!(b&&b.hold&&!b.done)&&!act.tour&&!(f.done&&f.hold&&!f.again)&&!(f.can&&!f.can())&&(f.zone===undefined||f.zone===act.cur)){const p=at(f)||(f===fk&&fp);if(p&&p.distanceTo(cam.position)<f.r+3){b=f;st=true}}
  if(down?.held&&down.g&&at(down.g))b=down.g;if(b!==act.focus){act.focus=b;ft=act.t;act.emit('focus',{target:b});if(b){lab.firstChild.textContent=b.label;lab.lastChild.hidden=!b.hold;lab.classList.remove('hey');ui.hidden=false;mt=act.t}else ui.classList.remove('on')}
  const p=b&&(at(b)||st&&fp);if(p){fk=b;if(p!==fp)fp.copy(p);if(act.t>mt)measure();tmp.copy(p).project(cam);const x=cl((tmp.x*.5+.5)*innerWidth,40,innerWidth-40),y=cl((.5-tmp.y*.5)*innerHeight,60,innerHeight-84);   // 대상이 화면 끝에 걸려도 고리는 온전히 보인다
   const on=tmp.z<1&&Math.abs(tmp.x)<1.1&&Math.abs(tmp.y)<1.1;if(!on&&st)return;ui.classList.toggle('on',on);ui.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
   // 이름표는 화면 안에 머물고, 단추에 가려지면 고리 위나 더 떨어진 빈 자리로 간다
   const cx=cl(x,lw+10,innerWidth-lw-10),hit=t=>t<4||t+lh>innerHeight-4||box.some(r=>cx+lw>r.left-4&&cx-lw<r.right+4&&t+lh>r.top-4&&t<r.bottom+4),q=(b.top?UP:TOP).find(d=>!hit(y+(d<0?d-lh:d)))??28,up=q<0?q-lh:q;lab.style.transform=`translate(calc(-50% + ${(cx-x).toFixed(1)}px),${up-28}px)`}}
 // ---------- 걸음: 발자국마다 step 을 알린다
 let wk=0,foot=0;
 function walk(dt){act.vel.copy(o.pos).sub(old).divideScalar(Math.max(dt,.001));if(act.vel.length()>8)act.vel.set(0,0,0);old.copy(o.pos);const s=Math.hypot(act.vel.x,act.vel.z);wk+=s*dt;if(wk>(s>2.2?1.05:.72)){wk=0;foot^=1;act.emit('step',{pos:o.pos.clone(),foot,run:s>2.2})}fieldTick(act,dt)}
 let M=[],zs={},pz=null;const ui_={z:'',b:null,r:null};
 // 구역이 올라오면 모듈을 연다. 걷는 이가 아직 다른 구역에 있으면 한 화면에 하나씩 나눠 열고, 다 될 때까지(wait) 그 구역의 물체를 그리지 않는다.
 // 그 사이 걷는 이가 들어서면 tick 이 남은 것을 그 자리에서 다 연다(버려진 구역의 그림을 쥔 옛 물체가 그려지지 않도록). zs[k] = 이번에 열린 모듈, todo = 남은 모듈
 const oops=(m,e)=>console.error('상호작용 '+m.name+': '+e.message),begin=(k,m)=>{try{zs[k].push(m);m.open?.(k,Z[k])}catch(e){oops(m,e)}},rush=k=>{for(const m of zs[k].todo.splice(0))begin(k,m)};
 const enter=async k=>{const on=zs[k]=[],T=on.todo=M.filter(m=>!m.zones||m.zones.includes(k)),off={};if(shot||!window.ready||k===act.cur)return rush(k);
  wait[k]=(wait[k]||0)+1;try{const rest=o.rest(),br=m=>async()=>{await rest();if(zs[k]!==on||T[0]!==m)throw off};for(let m;m=T[0];){try{if(m.prep)await o.slowly(m.prep(k,Z[k]),br(m));else await br(m)()}catch(e){if(e===off)return;oops(m,e)}if(zs[k]!==on)return;T.shift();begin(k,m)}}finally{wait[k]--}},
 leave=k=>{const on=zs[k];zs[k]=null;for(const m of on)try{m.close?.(k)}catch(e){oops(m,e)}};
 const has=m=>{if(!m.zones)return true;for(const k of m.zones)if(G[k]?.visible||k===act.cur)return true;return false};
 Object.assign(act,{
  async load(){M=await mods(act,q.has('noact')?[]:q.get('only')?.split(','));act.mods=M;act.warm(null,pm)},
  scale(){if(performance.now()>slEnd)sl+=(1-sl)*.12;return act.ts=sl},   // main.js 가 시간에 곱한다
  tick(dt,t){act.t=FU.tF.value=t;cam.getWorldDirection(act.dir);tip();if(pz!==act.cur){act.emit('zone',{from:pz,to:act.cur});pz=act.cur}
   for(const k in Z){const z=Z[k],g=act.group(k),up=z.state===2;if(up!==!!zs[k])up?enter(k):leave(k);if(k===act.cur&&zs[k]?.todo.length)rush(k);g.visible=!!(up&&z.group.visible&&(!wait[k]||k===act.cur))}
   for(let i=later.length;i--;)if(later[i][0]<=t){const f=later.splice(i,1)[0][1];try{f()}catch(e){console.error('상호작용: '+e.message)}}
   walk(dt);focus();
   wakeTick(act,dt);   // 몸이 가르는 공기. 이 줄이 빠지면 지나갈 때 잎이 흔들리지 않는다
   if(down&&!down.moved){const g=down.g||act.focus,held=t-down.t;if(!down.held&&held>(down.src==='mouse'?.22:.16)){down.held=true;down.g=g&&g.hold&&!g.done?g:null;if(dr&&dr.g===down.g)act.charge=down.k0=dr.k;dr=null;act.emit('hold',{target:down.g})}if(down.held){if(down.g){const p=at(down.g),r=down.g.r;if(act.tour||!p||tmp.copy(p).sub(cam.position).length()>r+1.5||r>1.5&&tmp.dot(act.dir)<0&&tmp.length()>1.5)cancel()}}if(down?.held){const s=down.g?.hold||1.1;act.charge=Math.min(1,act.charge+dt/s);act.emit('charge',{k:act.charge,target:down.g});if(down.g){down.g.holding?.(act.charge,dt);if(act.charge>=1)done(down.g)}}}if(dr&&(dr.k-=dr.v*dt)<=0)dr=null;
   if(!down||down.moved)rg.to=1;const z=rg.step(dt).toFixed(3),bd=!!down&&down.src!=='mouse',rk=act.charge||(dr&&dr.g===act.focus?dr.k:0),ro=act.focus&&rk?rk.toFixed(3):'';   // 화면 요소는 값이 바뀐 때만 만진다
   if(z!==ui_.z)svg.style.transform=`scale(${ui_.z=z})`;if(bd!==ui_.b)btn.classList.toggle('dn',ui_.b=bd);if(ro!==ui_.r){ui_.r=ro;ring.style.opacity=ro?1:0;ring.style.strokeDasharray=`${ro||0} 1`}
   lifeTick();for(const m of M)if(m.tick&&has(m))try{m.tick(dt,t)}catch(e){if(!m.bad){m.bad=1;console.error('상호작용 '+m.name+' tick: '+e.message+' '+(e.stack||'').split('\n')[1])}}
   pm.visible=plive>t;
   // 카메라에 얹는 흔들림
   tr=Math.max(0,tr-dt*1.6);const s=.775*tr**1.5;kp.step(dt);ky.step(dt);fv.step(dt);const ch=down?.held&&!calm?act.charge:0;ph+=(ch-ph)*(1-Math.exp(-dt*6));cam.rotation.x+=kp.x+s*.030*Math.sin(t*41+1)+ph*.012;cam.rotation.y+=ky.x+s*.026*Math.sin(t*37);cam.rotation.z=s*.022*Math.sin(t*33+2);cam.position.y+=s*.03*Math.sin(t*47)-ph*.02;
   const f=(base||=cam.fov)&&o.fov()+fv.x-ph*3.2;if(Math.abs(f-cam.fov)>.01){cam.fov=f;cam.updateProjectionMatrix()}},
  forget(){mem.clear();save()}});
 window.__act=act;return act}
