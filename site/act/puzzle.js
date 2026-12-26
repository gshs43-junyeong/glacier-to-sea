// 물길 찾기(퍼즐). 표식 하나를 배워 읽고, 더한다. 물결 세 줄 아래의 금 수 = 물의 몫 = 음의 높이. 화면은 첫 화면에서 목표 하나만 말하고, 나머지는 곳마다 선 비석의 글과 표식에서 스스로 찾는다
// 비석(stele.js, 글은 words.js)에 손을 대면 탁본(rub.js)이 뜬다. 일곱 곳을 이으면 등대에 불이 켜진다. 얼음동굴 어귀(읽기)와 분수실(더하기)은 여기에, 나머지 다섯은 five.js 에 있다.
// 푼 것은 act.keep('pz_이름') 으로 남는다. 틀려도 잃는 것이 없고, 어디든 걸을 수 있다
import {HU} from '../hall2.js';
import {five} from './five.js';
import {makeRub} from './rub.js';
import {steles,loadText} from './stele.js';
import {ORDER} from './words.js';
import {PAGE,under} from './under.js';
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),sm=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
// 막힌 시간(초): 비석이 한 번 빛난다, 표식이 스스로 빛난다, 표식에서 빛이 한 줄기 나온다. 글로는 아무 말도 하지 않는다. 그 뒤로는 AGAIN 초마다
export const HINT=[75,170,290],AGAIN=80;
// 비석이 선 자리. to 는 바라보는 곳
const POST={ice:{p:[55.3,null,-77.2],y:67,to:[51.2,-75.2],n:7,amb:1.75},gorge:{p:[186.7,null,-82.7],y:26.5,to:[185.9,-87.5]},cistern:{p:[254.6,18.45,-69.35],to:[251.2,-66.9],n:4,amb:1.5},hall:{p:[283.2,null,-57.1],y:17.85,to:[280.7,-54.9],amb:1.5},forest:{p:[259.4,null,-66.4],y:30.5,to:[255.6,-68.6],amb:.62},ruins:{p:[341.2,null,-73.4],y:14.2,to:[338.2,-69.8]},light:{p:[438.5,null,-71.7],y:8.4,to:[435.4,-72.6]}};
export default function(act){
 const{THREE,PAL}=act,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),a=V(),b=V(),on=()=>!act.shotOff;
 // 빛 하나가 A 에서 B 로 간다. arc 는 가운데가 솟는 높이. 알갱이가 뒤따르고, 닿으면 fn 을 부른다
 const runs=[];const send=(A,B,secs,o={},fn)=>{const g=act.glow({pos:A,r:o.r??1.1,amp:(o.amp??1)*(act.calm?.7:1),hue:o.hue||0,vein:2.2,secs:.12});runs.push({A:A.clone(),B:B.clone(),t:0,secs,arc:o.arc||0,g,n:0,c:o.hue?PAL.ember:PAL.live,k:o.k??1,lin:o.lin,fn})};
 const runTick=dt=>{for(let i=runs.length;i--;){const r=runs[i];r.t+=dt/r.secs;const k=cl(r.t),e=r.lin?k:k*k*(3-2*k);r.g.pos.lerpVectors(r.A,r.B,e);r.g.pos.y+=r.arc*4*e*(1-e);if((r.n-=dt)<0){r.n=.022;const d=r.g.pos.distanceTo(act.eye);act.fx.emit({pos:r.g.pos,vel:a.subVectors(r.B,r.A).multiplyScalar(.25/r.secs),n:3,spread:.16,jitter:.05,kind:0,size:(.010+.0022*d)*r.k,life:.8,drag:1.6,grav:0,color:r.c})}if(k>=1){runs.splice(i,1);r.g.stop(1);r.fn?.()}}};

 // ==================== 1. 얼음동굴 어귀: 기둥의 표식 셋(2, 3, 1)을 위에서부터 읽어, 그만큼 물방울을 떨구는 고드름을 차례로 튕긴다
 const S=[2,3,1],PI_=[2,5,8];   // 켜의 자리. 기둥은 어귀를 보는 면이 조금 기울어 있다(z_ice 꾸러미에서 잰 값)
 const FACE=[[64.387,68.695,-75.435],[64.345,68.085,-75.367],[64.34,67.469,-75.31]],FN=V(-.934,.045,.350).normalize();
 const ICE=(()=>{let M=null,I=null,idx=0,lit=[0,0,0],to=[0,0,0],amb=0,done=false,doneT=-1e4,lock=0,front=1e3,nextPool=0,pools=null,flare=0,peek=0,tick0=0;const Z={},U={pzL:{value:new THREE.Vector3()},pzE:{value:0}};
  // 몫 n 의 고드름: 자리 번호, 길이, 굵기. 몫이 적을수록 길고 낮은 소리를 낸다
  const PICKED={1:[4,1.78,.150],2:[9,1.36,.125],3:[15,1.06,.105]},NOTE={1:0,2:3,3:5},PH={1:.2,2:1.5,3:3.1},CYC=5.2,GAP=.34,drip={1:-1,2:-1,3:-1};
  const tip=c=>a.set(c.p.x,c.p.y-c.len*c.g,c.p.z),mark=i=>V(...FACE[i]);
  // 물방울 하나: 끝에 맺혔다 떨어지고, 바닥에서 튀며 둥글게 번진다
  const dropOne=(n,loud)=>{const c=Z[n],t=tip(c).clone(),f=act.floor(t.x,t.z,67.2)??act.floor(t.x+.5,t.z-1.2,67.2)??67.1,h=Math.max(t.y-f,.4),T=Math.sqrt(2*h/9.8);c.glow=Math.max(c.glow,loud?1.3:.75);c.gp=.55;c.vib=Math.max(c.vib,.02);c.dirty=true;act.ice.wake();
   act.after(.24,()=>{act.fx.emit({pos:t,vel:b.set(0,-.2,0),n:3,spread:.02,jitter:.010,size:.030,kind:2,color:[.10,.62,.66],life:T*1.05,alpha:.95,drag:.02,grav:1});act.after(T,()=>{const p=V(t.x,f+.03,t.z);act.fx.emit({pos:p,vel:b.set(0,1.25,0),n:16,spread:.95,size:.016,kind:2,color:[.12,.80,.80],life:.5,alpha:.8});
    act.glow({pos:p,r:.62,amp:loud?1.5:1.0,vein:1.6,secs:.10}).stop(.75);act.sfx('drop',{pos:p,gain:loud?.6:.38,pitch:2**(NOTE[n]/12)})})})};
  const dripSet=(n,loud)=>{for(let j=0;j<n;j++)act.after(j*GAP,()=>dropOne(n,loud))};
  const ring=(n,k=1)=>{const c=Z[n];act.ice.ringIt(c,k);dripSet(n,true)};
  const setup=()=>{for(const n of[1,2,3]){const[i,l,r]=PICKED[n],c=I[i];Z[n]=c;c.len=l;c.r=r;c.n=n;c.note=NOTE[n];c.dirty=true;c.pz=()=>touch(n)}act.ice.wake()};
  const hush=()=>{for(let i=0;i<3;i++)act.after(i*.10,()=>{to[2-i]=0})};
  function touch(n){ring(n);act.ice.flecks(tip(Z[n]).clone(),b.set(0,-.4,0).clone(),8,.6);if(done||act.t<lock)return;H.moved=true;
   const ok=n===S[idx],i=ok?idx:n===S[0]?0:-1;if(!ok&&idx){hush();act.sfx('stone_thud',{pos:mark(1),gain:.35,pitch:1.3});act.sfx('ice_crack',{pos:Z[n].p,gain:.2,pitch:1.9})}
   if(i<0){idx=0;if(ok===false)act.ice.dust(Z[n].p.x,Z[n].p.y-.2,Z[n].p.z,.2,14,.25);return}
   idx=i+1;const last=idx===3;if(last)lock=1e9;H.good();
   act.after(ok?.10:.45,()=>send(tip(Z[n]).clone(),mark(i),last?.75:.65,{arc:.35,r:.8,amp:.9},()=>{if(idx<=i&&!last)return;to[i]=1;act.sfx('worm_note',{pos:mark(i),gain:.7,pitch:2**(NOTE[n]/12)});act.glow({pos:mark(i),r:1.2,amp:1.1,vein:2,secs:.15}).stop(1.2);if(last)act.after(.45,solve)}))}
  // 풀림: 표식이 호박빛으로 달아오르고, 어귀의 얼음이 울며 갈라지고, 녹은 물이 온천 못을 위에서부터 채운다
  function solve(){done=true;doneT=act.t;act.keep('pz_ice');flare=1;const m=mark(1);act.sfx('bell',{pos:m,gain:.5,pitch:1.5});act.shake(.2);act.buzz([30,40,60]);act.emit('solve',{id:'pz_ice'});act.after(4.2,()=>found('m_ice'));   // 빙하의 몫 7. 협곡 3 과 저수조 4 로 갈라지고, 등대에서 다시 쓰인다
   
   act.after(.55,()=>{act.sfx('ice_crack',{pos:V(55,71,-75),gain:.8,pitch:.65});act.sfx('root_groan',{pos:V(55,71,-75),gain:.5,pitch:.6});act.shake(.42);act.kick(.015);act.slow(.5,.12);for(const c of I){const d=c.p.distanceTo(Z[2].p);act.after(d/14,()=>{act.ice.ringIt(c,.6);act.ice.dust(c.p.x,c.p.y-.1,c.p.z,.3,7,.3);if(!c.pz&&c.id%3===1)act.after(.2+c.sd*.7,()=>act.ice.snap(c))})}});
   act.after(1.5,()=>{send(mark(2).setY(66.3),V(70.2,69.0,-84.6),1.3,{r:2.4,amp:1.6,arc:.8,k:1.4});act.sfx('water_rush',{pos:V(70,68,-78),gain:.7,pitch:.9})});act.after(2.3,()=>{front=70;nextPool=0;act.sfx('spirit_wake',{pos:V(74,66,-76),gain:.35,pitch:1})})}
  return{zone:'ice',id:'pz_ice',jump:['ice',[53.2,67.1,-75.4],-1.72,.06],
   get at(){return idx},get front(){return front},near:()=>act.cur==='ice'&&act.eye.x>45&&act.eye.x<67,done:()=>done,
   hint(s){if(s===0){for(let i=0;i<3;i++)act.after(i*.45,()=>{peek=1;act.sfx('worm_note',{pos:mark(i),gain:.35,pitch:2**(NOTE[S[i]]/12)});act.glow({pos:mark(i),r:1,amp:1,vein:2,secs:.2}).stop(1.4)});act.after(1.8,()=>[1,2,3].forEach((n,i)=>act.after(i*1.4,()=>dripSet(n,true))))}
    else if(s===1)send(mark(idx),tip(Z[S[idx]]).clone(),1.5,{arc:.6,r:1.1,amp:1.4,k:1.3},()=>ring(S[idx],.6));
    else{lock=act.t+6.2;hush();idx=0;S.forEach((n,i)=>act.after(.5+i*1.7,()=>{if(done)return;to[i]=.8;act.sfx('worm_note',{pos:mark(i),gain:.5,pitch:2**(NOTE[n]/12)});send(mark(i),tip(Z[n]).clone(),.55,{arc:.4,r:.8,amp:1.2},()=>ring(n,.7))}));act.after(6,()=>{if(!done)hush()})}},
   open(z){const bits=z.fx.mats.rice.userData,u=z.fx.uniforms;I=act.ice.I;const g=new THREE.BufferGeometry(),P=[],T=[],N=[],X=[],up=V(0,1,0).addScaledVector(FN,-FN.y).normalize(),rt=V().crossVectors(up,FN),s=.70;
    FACE.forEach((f,i)=>{for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const u_=x*.42,v_=y*.23-.01;a.set(...f).addScaledVector(FN,.012).addScaledVector(rt,u_*s).addScaledVector(up,v_*s);P.push(a.x,a.y,a.z);T.push(u_,v_);N.push(S[i],i)}X.push(...[0,1,2,0,2,3].map(k=>k+i*4))});
    g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));g.setAttribute('nk',new THREE.Float32BufferAttribute(N,2));g.setIndex(X);
    const m=bits.mk({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2},`attribute vec2 nk;varying vec3 P;varying vec2 T;varying vec2 K;void main(){P=position;T=uv;K=nk;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
`varying vec3 P;varying vec2 T;varying vec2 K;uniform vec3 pzL;uniform float pzE;uniform sampler2D wn;
float wv(float x){float t=abs(fract(x/.23)-.5)*4.-1.;return .030*sin(t*1.35)/.976;}
// 분수실 벽과 같은 표식(hall2.js 의 glyph). 겹 하나를 더 굵게 새겼다
float gd(vec2 p,float n){float d=9.;for(int k=0;k<3;k++){float y=p.y-.135+float(k)*.095;d=min(d,length(vec2(max(abs(p.x)-.36,0.),(y-wv(p.x+.0575))*.82)));}float w=(n-1.)*.5*.125,i=clamp(floor((p.x+w)/.125+.5),0.,n-1.);return min(d,length(vec2(p.x+w-i*.125,max(abs(p.y+.158)-.042,0.)))*.62);}
void main(){vec3 fn=${`vec3(${FN.toArray().map(v=>v.toFixed(3))})`};float aa=length(fwidth(T))*.8,d=gd(T,K.x),r=.0165,g=1.-smoothstep(r,r+max(aa,.007),d),e=(1.-smoothstep(r,r+.012+aa,d))-g;
 float up_=gd(T+vec2(0.,.012),K.x)-gd(T-vec2(0.,.012),K.x),wr=texture2D(wn,T*1.7+K.y*.3).b;vec3 b=normalize(fn+vec3(0.,1.,0.)*clamp(up_*28.,-1.,1.)*.8);
 vec3 L=scol*sun1(P)*max(dot(b,sd),0.)+skyc(normalize(b+vec3(0.,.25,0.)))*.75;vec3 c=mix(vec3(.030,.030,.026),vec3(.075,.074,.064),wr)*L;c=mix(c,vec3(.62,.60,.54)*L,(1.-g)*step(.0,up_));
 float l=K.y<.5?pzL.x:K.y<1.5?pzL.y:pzL.z,h=exp(-max(d-r,0.)*34.);vec3 glo=mix(vec3(.16,.95,.88),vec3(1.,.56,.22),pzE)*l;float al=max(max(g*.94,e*.60),h*l*.45*smoothstep(.42,.36,abs(T.x))*smoothstep(.235,.19,abs(T.y+.01)));
 c+=glo*(g*1.15+h*.30);if(al<.004)discard;gl_FragColor=vec4(clamp(air(c,P),0.,6.),al);}`);
    m.uniforms={...u,...U};M=new THREE.Mesh(g,m);M.frustumCulled=false;M.layers.set(1);M.renderOrder=3;M.visible=on();act.group('ice').add(M);act.warm('ice',M);this.u=u;pools=(bits.steam||[]).map(p=>V(p[0],p[1],p[2])).sort((p,q)=>q.y-p.y);
    done=act.woke('pz_ice');doneT=done?-1e4:doneT;if(done){to=[1,1,1];lit=[1,1,1];front=0;idx=3}else{to=[0,0,0];lit=[0,0,0];idx=0;front=1e3}if(on())setup();tick0=on()},
   close(){if(M){act.group('ice').remove(M);M.geometry.dispose();M.material.dispose();M=null}},
   tick(dt,t){if(!M)return;const o=on();M.visible=o;if(!o){this.u.pzF.value=-1e3;return}if(!tick0){tick0=true;setup()}
    // 윗못은 곧바로 차고, 나머지는 못이 보이는 데까지 걸어 나왔을 때 눈앞에서 차오른다
    if(done&&front>50&&front<=70){if(front>66.5||act.eye.x>61||act.cur!=='ice')front-=dt*2.3;while(nextPool<pools.length&&pools[nextPool].y>front){const p=pools[nextPool],j=nextPool++;act.drop(p.x,p.z,.9);act.ice.ev(p,b.set(0,1,0),.9,1);if(j%4===0){act.glow({pos:p,r:3,amp:.9,vein:1.6,secs:.3}).stop(2.5);act.sfx('ripple_chime',{pos:p,gain:.5,pitch:2**([24,22,19,17,15,12,10,7,5,3,0][Math.min(10,j>>2)]/12)})}if(j%9===2)act.sfx('splash',{pos:p,gain:.3,pitch:.9})}}
    this.u.pzF.value=done&&front<=50?-1e3:front;
    flare=Math.max(0,done?Math.exp(-Math.max(t-doneT-1.2,0)*.8):0);peek*=Math.exp(-dt*.9);U.pzE.value=flare;for(let i=0;i<3;i++){lit[i]+=(to[i]-lit[i])*(1-Math.exp(-dt*(to[i]>lit[i]?11:3.2)));const br=.5+.5*Math.sin(t*1.57-i*.8);U.pzL.value.setComponent(i,lit[i]*(done?.55+.12*br+1.1*flare:.95+.1*br)+(1-lit[i])*(.035+.05*br+.6*peek))}
    // 고드름은 가만히 두어도 제 몫만큼 물방울을 떨군다. 셋이 번갈아, 몫을 셀 수 있게 사이를 둔다
    if(act.cur==='ice'&&act.eye.x>40&&act.eye.x<76&&t>lock-1e8&&!(lock>t&&lock<1e8))for(const n of[1,2,3]){const k=Math.floor((t-PH[n])/CYC);if(drip[n]!==k){const first=drip[n]<0;drip[n]=k;if(!first&&!(done&&k%3))dripSet(n,false)}}}}})();

 // ==================== 2. 분수실: 표식 돌에 손을 대면 그 몫만큼 물이 기둥의 눈금을 타고 오른다. 넷째 금에 맞춘다. 넷째 돌은 깨져 있어 1과 3을 더해야 한다
 const HALL=(()=>{const GOAL=4;let h=null,done=false,use=new Set(),sum=0,lv=0,pend=0,lock=false,x=0,shown=0,openT=-1,near=0,xk=0,ghost=0;const post=V();
  const M=()=>h.H.MK,rim=n=>{const m=M()[n-1];return V(h.Q.c[0]+(m.x-h.Q.c[0])*.20,h.Q.w[4]+.08,h.Q.c[2]+(m.z-h.Q.c[2])*.20)},at=n=>h.Q.w[4]+.30*n,front=y=>{const dx=act.eye.x-h.Q.c[0],dz=act.eye.z-h.Q.c[2],r=Math.hypot(dx,dz)||1;return post.set(h.Q.c[0]+dx/r*.53,y,h.Q.c[2]+dz/r*.53)};
  const held=()=>!!h&&on()&&!done,live=()=>held()&&h.since>4.3;
  // 물이 한 칸 오르거나 내린다. 오를 때마다 제 높이의 음이 나고 못에 물결이 인다
  const stepUp=j=>{lv++;const p=front(at(Math.min(lv,6.4))).clone();act.sfx('worm_note',{pos:p,gain:.75,pitch:h.pitch(Math.min(lv,7)-1)});act.sfx('drop',{pos:p,gain:.35,pitch:.8+.1*lv});act.glow({pos:p,r:.8,amp:.8,vein:2,secs:.1}).stop(.8);act.drop(h.Q.c[0]+Math.cos(j*2.1)*.9,h.Q.c[2]+Math.sin(j*2.1)*.9,.55);act.fx.emit({pos:p,vel:b.set(0,.7,0),n:6,spread:.35,size:.006,kind:2,color:[.2,.5,.48],life:.5})};
  const stepDown=()=>{lv=Math.max(0,lv-1);act.sfx('drop',{pos:front(at(lv)).clone(),gain:.35,pitch:.7+.06*lv})};
  const settle=()=>{if(pend||lock||!held())return;if(sum===GOAL&&lv===GOAL)solve();else if(sum>GOAL)over()};
  function pour(n,demo){pend++;const m=M()[n-1].clone();act.sfx('worm_note',{pos:m,gain:.6,pitch:h.pitch(n-1)});act.sfx('stone_grind',{pos:m,gain:.18,pitch:1.5});act.glow({pos:m,r:1,amp:.7,vein:2.2,secs:.15}).stop(1.2);
   const w=h.race(Math.max(.3,(h.Q.mark[n-1]-h.Q.gate)/57.2958*5.88),.10);h.spray(w,b.set((h.Q.c[0]-w.x)*.12,1.5,(h.Q.c[2]-w.z)*.12).clone(),10+4*n,.45,.007,.7,1.2);
   send(w,rim(n),.45,{r:1.0,amp:1.1,k:.8},()=>{const r=rim(n);act.drop(r.x,r.z,.8);act.sfx('splash',{pos:r,gain:.25+.04*n,pitch:1.2-.05*n});for(let j=0;j<n;j++)act.after(j*.20,()=>stepUp(j));act.after(n*.20+.15,()=>{pend--;demo?demo():settle()})})}
  function touch(){const n=near+1,m=M()[near];if(n===4){act.sfx('stone_thud',{pos:m,gain:.45,pitch:1.4});act.sfx('stone_step',{pos:m,gain:.5,pitch:.8});act.fx.emit({pos:a.copy(m).lerp(act.eye,.04),vel:b.set(0,-.2,0),n:10,spread:.3,kind:1,size:.05,alpha:.22,life:1.1,color:[.05,.07,.065],jitter:.12});act.fx.emit({pos:a.setY(m.y-.05),vel:b.set(0,-.1,0),n:6,spread:.35,kind:2,size:.009,color:[.10,.12,.11],life:.6,jitter:.10});act.kick(.008);act.buzz(8);H.moved=true;return}
   act.kick(.008);act.buzz(12);act.sfx('stone_step',{pos:m,gain:.4});if(lock){act.sfx('stone_thud',{pos:m,gain:.25,pitch:1.6});return}H.moved=true;
   if(use.has(n)){use.delete(n);h.lit[n-1]=0;sum-=n;pend++;act.sfx('stone_grind',{pos:m,gain:.18,pitch:1.1});for(let j=0;j<n;j++)act.after(.2+j*.14,stepDown);act.after(.3+n*.14,()=>{pend--;settle()});return}
   if(sum>GOAL)return;use.add(n);h.lit[n-1]=1;sum+=n;if(sum<=GOAL)H.good();pour(n)}
  const drain=(d=0)=>{lock=true;act.after(d,()=>{act.sfx('water_rush',{pos:front(at(2)).clone(),gain:.4,pitch:.7});[...use].forEach((n,i)=>act.after(i*.12,()=>{h.lit[n-1]=0}));const k=lv;for(let j=0;j<k;j++)act.after(j*.11,stepDown);act.after(k*.11+.35,()=>{use.clear();h.lit.fill(0);sum=0;lv=0;lock=false})})};
  // 넘침: 맞출 금을 지나쳐 올라간 물이 잠깐 버티다가 쏟아져 빠진다. 벌은 없다
  function over(){lock=true;const p=front(at(Math.min(lv,6.2))).clone();act.after(.25,()=>{act.sfx('splash',{pos:p,gain:.6,pitch:.7});act.shake(.12);for(let i=0;i<4;i++)act.after(i*.09,()=>{const q=i*1.57+.4;act.fx.emit({pos:a.set(h.Q.c[0]+Math.cos(q)*.55,p.y-.05,h.Q.c[2]+Math.sin(q)*.55),vel:b.set(Math.cos(q)*.9,.5,Math.sin(q)*.9),n:20,spread:.45,size:.009,kind:2,color:[.18,.42,.40],life:.9,jitter:.12});act.drop(h.Q.c[0]+Math.cos(q)*1.3,h.Q.c[2]+Math.sin(q)*1.3,.9)})});drain(.7)}
  function solve(){done=true;act.keep('pz_hall');lock=true;const p=front(at(4)).clone();xk=1;act.sfx('bell',{pos:p,gain:.55,pitch:1.5});act.shake(.3);act.fov(3);act.buzz([30,40,60]);act.slow(.5,.12);act.glow({pos:p,r:2,amp:1.2,hue:1,vein:2,secs:.3}).stop(3);act.emit('solve',{id:'pz_hall'});
   for(let i=0;i<7;i++)if(i!==3)act.after(.5+i*.13,()=>{h.kick[i]=act.t;act.sfx('worm_note',{pos:M()[i],gain:.4,pitch:h.pitch(i)})});act.after(1.4,()=>{h.lit.fill(0);act.sfx('stone_slide',{pos:h.H.at(5.6,h.Q.end,h.Q.w[1]),gain:.6});act.shake(.3);h.free()})}
  act.target({id:'pz_mark',zone:'cistern',label:'Touch',top:1,r:3.6,mat:'stone',can:()=>live()&&act.eye.x>272,pos(){if(!h)return null;let q=null,m=9;for(let i=0;i<7;i++){const k=M()[i],d=k.distanceTo(act.eye),c=a.copy(k).sub(act.eye).dot(act.dir)/Math.max(d,.01);if(d-c*1.5<m){m=d-c*1.5;q=k;near=i}}return q},touch});
  act.on('release',e=>{if(e.k>.1&&act.focus?.id==='pz_mark')touch()});   // 숨을 불어도 손을 댄 것과 같다
  return{zone:'cistern',id:'pz_hall',jump:['cistern',[279.6,18.1,-55.9],-2.3,.0],
   get at(){return[sum,lv,[...use],lock]},near:()=>act.cur==='cistern'&&live()&&a.set(h.Q.c[0],act.eye.y,h.Q.c[2]).distanceTo(act.eye)<8,done:()=>done,
   hint(s){if(lock)return;if(s===0){ghost=1;act.sfx('chime',{pos:front(at(4)).clone(),gain:.5,pitch:.5});for(const[i,n]of[1,2,3,5,6,7].entries())act.after(.7+i*.16,()=>{if(!done)h.kick[n-1]=act.t-.1})}
    else if(s===1){ghost=1;const n=[1,3].find(n=>!use.has(n))||1;send(front(at(4)).clone(),M()[n-1].clone(),1.2,{hue:1,arc:.3,r:1.2,amp:1.2},()=>{h.kick[n-1]=act.t;act.sfx('worm_note',{pos:M()[n-1],gain:.5,pitch:h.pitch(n-1)})})}
    else{const go=()=>{if(done||lock)return;lock=true;ghost=1;h.lit[0]=.8;pour(1,()=>act.after(.6,()=>{h.lit[2]=.8;pour(3,()=>{ghost=1.4;act.sfx('chime',{pos:front(at(4)).clone(),gain:.6,pitch:.5});act.after(1.6,()=>{use=new Set([1,3]);drain()})})}))};if(sum){drain();act.after(2.6,go)}else go()}},
   open(){h=act.hall;if(!h)return;done=act.woke('pz_hall');use.clear();h.lit.fill(0);sum=lv=pend=0;lock=false;x=0},close(){h=null},
   tick(dt,t){if(!h)return;if(!on()){HU.qL.value=-1;HU.qX.value=0;return}const go=h.since;if(done){const to=xk>0?0:0;xk=Math.max(0,xk-dt*.16);HU.qL.value=act.damp(Math.max(HU.qL.value,0),GOAL,5,dt);HU.qX.value=.30+.06*Math.sin(t*1.57)+1.5*xk*xk;return}
    HU.qL.value=act.damp(Math.max(HU.qL.value,0),lv,lv>HU.qL.value?14:7,dt);ghost*=Math.exp(-dt*.55);
    // 물이 물길 끝까지 닿아 막히면, 맞출 금이 호박빛으로 달아오른다. 여기까지 채우라는 뜻이다
    if(go>3.7&&!shown){shown=1;if(go<30){ghost=1.5;act.sfx('lamp_light',{pos:front(at(4)).clone(),gain:.7});act.sfx('chime',{pos:front(at(4)).clone(),gain:.45,pitch:.5});act.sfx('stone_thud',{pos:h.H.at(5.6,h.Q.end,h.Q.w[1]),gain:.5,pitch:.9})}}
    x=act.damp(x,go>3.7?1:.12,3,dt);HU.qX.value=x*(.34+.07*Math.sin(t*1.57))+.6*ghost*(.7+.3*Math.sin(t*4))}}})();

 // ==================== 막혔을 때: 퍼즐 자리에 머문 시간만 센다. 맞는 손짓을 하면 처음부터 다시 센다
 const H={moved:false,cur:null,good(){if(this.cur){this.cur.w=0;this.cur.s=0}}},BAR={},ST={};
 // 비석: 구역마다 한 묶음. 글 그림이 늦게 오면 온 뒤에 세운다
 const stele=k=>{for(const S of Object.values(ST)){const i=S.list.findIndex(o=>o.k===k);if(i>=0)return[S,i]}return null},call=k=>{const q=stele(k);if(!q)return;q[0].call(q[1]);act.sfx('chime',{pos:q[0].at[q[1]].clone(),gain:.3,pitch:.5})};
 let R=null;const found=k=>{if(!R.has(k)){act.keep('rb_'+k);R.count();R.show(k,(t0=>()=>act.t-t0>4.5)(act.t))}const q=stele(k.slice(2));if(q&&POST[k.slice(2)].n)q[0].mark(q[1],1)};
 const X5=five({act,send,on,H,BAR,found,call}),L=[ICE,X5.GORGE,X5.CIST,HALL,X5.FOREST,X5.RUINS,X5.LIGHT];L.forEach((p,i)=>{p.w=p.s=0;p.k=ORDER[i];const d=p.done;p.done=()=>d()||act.woke(p.id)});   // 아직 올라오지 않은 구역의 것도 기억에서 안다
 X5.LIGHT.prev=L.slice(0,6);if(act.woke('pz_ice'))act.keep('rb_m_ice');R=makeRub(act,L);const UN=under(act);
 const live=new Map(),asked=new Set(),raise=(zone,z)=>{const l=L.filter(p=>p.zone===zone).map(p=>({k:p.k,...POST[p.k]}));if(zone===PAGE.zone)l.push(PAGE);loadText().then(t=>{if(ST[zone]||!live.has(zone))return;const S=ST[zone]=steles(act,zone,z,t,l,{amb:l[0].amb||1});l.forEach((o,i)=>{if(o===PAGE||o.n&&act.woke('pz_'+o.k))S.mark(i,1)});S.M.visible=on();
   l.forEach((o,i)=>act.target({id:'st_'+o.k,zone,r:4.6,label:'Read',mat:'stone',can:()=>ST[zone]===S&&on()&&R.cur!==o.k,pos:()=>S.at[i],touch(){act.kick(.006);act.buzz(10);act.sfx('stone_step',{pos:S.at[i].clone(),gain:.35});act.after(.12,()=>act.sfx('spirit_hum',{pos:S.at[i].clone(),gain:.22,pitch:1.5}));S.read(i);if(o===PAGE)UN.show(S,i);R.show(o.k,()=>act.cur!==zone||S.at[i].distanceTo(act.eye)>4.9||a.copy(S.at[i]).sub(act.eye).normalize().dot(act.dir)<.45)}}))}).catch(()=>{})};
 // 퍼즐이 다 풀리기 전에는 그곳의 깨우기 대상이 집히지 않는다
 act.barred=id=>!!BAR[id]&&!BAR[id]();
 const hints=dt=>{H.cur=null;if(!on()||act.tour)return;for(const p of L){if(p.done()||!p.near())continue;H.cur=p;p.w+=dt;const at=p.s<3?HINT[p.s]:HINT[2]+AGAIN*(p.s-2);if(p.w>=at){p.s?p.hint(Math.min(p.s-1,1)):call(p.k);p.s++;act.emit('hint',{id:p.id,s:p.s})}}};
 act.pz={ICE,HALL,...X5,L,R,ST,POST,send,call,get state(){return L.map(p=>[p.id,p.done(),p.at,+p.w.toFixed(1),p.s])}};
 const pits=act.U.stl||={value:new Float32Array(7)};let vis=null;
 return{open(k,z){for(const p of L)if(p.zone===k)p.open(z);if(L.some(p=>p.zone===k))live.set(k,z)},
  close(k){for(const p of L)if(p.zone===k)p.close();live.delete(k);asked.delete(k);const S=ST[k];if(S){S.close();delete ST[k];for(let i=act.targets.length;i--;)if(act.targets[i].zone===k&&/^st_/.test(act.targets[i].id))act.targets.splice(i,1)}},
  tick(dt,t){runTick(dt);for(const p of L)p.tick(dt,t);hints(dt);const o=on();if(o!==vis){vis=o;R.count()}if(o)for(const[k,z]of live)if(!asked.has(k)){asked.add(k);raise(k,z)}for(const S of Object.values(ST)){S.M.visible=o;if(o)S.tick(dt)}
   for(let i=0;i<7;i++){const v=pits.value[i],to=L[i].done()?1:0;if(v!==to)pits.value[i]=Math.abs(to-v)<.004?to:act.damp(v,to,1.1,dt)}R.tick();UN.tick(R.cur==='page')}}}
