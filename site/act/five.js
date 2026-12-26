// 퍼즐 다섯 곳: 협곡(찾아 읽기), 저수조(오래가는 것부터), 숲(순서 외우기), 유적(나누기), 등대(모아 쓰기). 얼음동굴과 분수실은 puzzle.js 에 있다
// 저마다 {zone, id, near, done, hint, open, close, tick}. jump 와 pts 는 시험할 때 서는 자리와 겨누는 자리. 화면에 글을 띄우지 않는다. 무엇을 할지는 비석(words.js)과 표식이 말하고, 틀린 것은 소리와 빛으로 안다
// 몫: 협곡 3 + 저수조 4 = 유적에 들어온 물 7 = 수조 2 + 물레방아 5. 숲의 노래와 등대의 다섯 자리는 7 3 4 2 5
import {markStones,GLYPH} from './markstone.js';
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),PITCH=n=>2**([0,3,5,7,10,12,15][n-1]/12);
export const SONG=[7,3,4,2,5];
export function five({act,send,on,H,BAR,found,call}){
 const{THREE,PAL}=act,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),a=V(),b=V(),dist=(x,z)=>Math.hypot(act.eye.x-x,act.eye.z-z);
 const note=(p,n,g=.6)=>act.sfx('worm_note',{pos:p.clone(),gain:g,pitch:PITCH(n)}),flash=(p,r=1.2,amp=1,hue=0,s=1.2)=>act.glow({pos:p,r,amp,hue,vein:2,secs:.15}).stop(s);
 const tapStone=p=>{act.kick(.008);act.buzz(12);act.sfx('stone_step',{pos:p.clone(),gain:.4})};
 const win=(id,p)=>{act.keep(id);act.sfx('bell',{pos:p.clone(),gain:.5,pitch:1.5});act.shake(.25);act.buzz([30,40,60]);act.emit('solve',{id})};
 // 빛이 꺾은선을 따라 달린다
 const along=(L,v,o,fn)=>{let i=0;const go=()=>{if(i>=L.length-1)return fn?.();const A=L[i],B=L[++i];send(A,B,Math.max(.12,A.distanceTo(B)/v),{...o,lin:1},go)};go()};

 // ==================== 협곡: 폭포 뒤의 표식(3)을 숨으로 찾아 읽고, 돌종을 그만큼 친다
 const GORGE=(()=>{const N=3,E=V(),bell=()=>act.targets.find(g=>g.id==='bell');let F=null,M=null,done=false,seen=0,sn=0,peek=0,n=0,last=-9,lock=0,z0=null;const u={k:{value:0}};
  const mid=(o=E)=>{const f=F[1],t=.86;return o.copy(f.p).addScaledVector(f.D,f.v0*t+.45).setY(f.p.y-4.9*t*t)};
  const ring=()=>{if(done||act.t<lock)return;const p=bell()?.pos();if(!p)return;lock=act.t+.75;n++;last=act.t;H.moved=true;const q=p.clone();act.__gorge.kick(.55);act.after(.34,()=>{act.__gorge.strike(1.5);act.glow({pos:q,r:3,amp:1.6,hue:1,vein:1.5,secs:.2}).stop(1.4)});if(n>N)last-=1.2};
  const judge=()=>{const k=n;n=0;last=-9;if(k===N)solve();else{act.sfx('stone_thud',{pos:bell().pos().clone(),gain:.4,pitch:.8});sn=seen?.8:0}};
  function solve(){done=true;const p=bell().pos().clone();win('pz_gorge',p);if(!act.woke('bell'))act.wake('bell');for(const f of F){f.ring=act.t+1.6;f.live=Math.max(f.live,act.t+5);f.mist.v+=2.4}act.shake(.4);
   // 종소리가 폭포에 닿고, 물의 빛이 수도교를 타고 저수조 쪽으로 간다
   act.after(.7,()=>send(p,V(168.6,41.2,-66),1.3,{r:3,amp:1.8,arc:1,k:1.6},()=>{act.sfx('water_rush',{pos:V(181,41,-59.5),gain:.9,pitch:.8});along([[168.6,41.2,-66],[181,41.1,-59.5],[198,41,-61],[214,40.8,-71],[230,40.6,-85]].map(q=>V(...q)),13,{r:3.4,amp:2,k:2.2})}))}
  act.target({id:'pz_bell',zone:'gorge',r:9.5,big:true,label:'Ring',mat:'stone',can:()=>on()&&!done&&!!F,pos:()=>bell()?.pos()||null,touch:ring});
  act.on('release',e=>{if(e.k>.1&&act.focus?.id==='pz_bell')ring()});
  act.on('gust',({o,dir,s})=>{if(!F||!on()||done||act.cur!=='gorge')return;const m=mid(a);const d=m.distanceTo(o);if(!dir||d>26||m.sub(o).normalize().dot(dir)<.88)return;if(s<.35){if(!seen&&s>.1)peek=Math.min(.5,s*1.5);return}
   if(seen)return;H.good();act.after(.3+d*.025,()=>{if(seen)return;seen=1;const p=mid().clone();act.sfx('chime',{pos:p,gain:.6,pitch:.5});for(let j=0;j<N;j++)act.after(.5+j*.35,()=>note(p,N,.7));found('m_gorge')})});
  return{zone:'gorge',id:'pz_gorge',jump:['gorge',[187.4,27.2,-84.2],2.28,.02],pts:()=>[mid()],
   get at(){return[seen,n]},near:()=>act.cur==='gorge'&&act.eye.x>158&&act.eye.x<204&&act.eye.y<41,done:()=>done,
   hint(s){if(!F)return;if(!seen){if(s>=2){act.wind(act.eye.clone(),mid(a).clone().sub(act.eye).normalize(),.8)}else act.after(0,()=>flash(mid().clone(),2.4,1.8,1,2));return}const p=bell().pos().clone();if(s===0)for(let j=0;j<N;j++)act.after(j*.6,()=>{sn=1.5;note(mid(),N,.8)});else if(s===1)send(mid().clone(),p,1.6,{hue:1,arc:2,r:2,amp:1.6,k:1.5});else for(let j=0;j<N;j++)act.after(j*1.1,()=>{if(!done){act.__gorge.kick(.3);act.after(.34,()=>act.__gorge.strike(.6));flash(p,2.4,1.6,1)}})},
   open(z){z0=z;F=act.__gorge?.F||null;if(!F)return;done=act.woke('pz_gorge');seen=done?1:0;n=0;last=-9;const f=F[1],g=new THREE.PlaneGeometry(2.5,2.1),N_=f.D.clone();N_.y=.06;N_.normalize();const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{...act.U,k:u.k},vertexShader:'varying vec2 T;void main(){T=vec2(uv.x-.5,(uv.y-.5)*.84-.02)*1.08;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     fragmentShader:GLYPH+'varying vec2 T;uniform float k,time;uniform sampler2D wn;void main(){vec2 q=T;float n=texture2D(wn,vec2(T.x*.9,T.y*.3+time*.9)).b,m=texture2D(wn,vec2(T.x*1.7+.3,T.y*.5+time*1.3)).b;q.x+=(n-.5)*.10*(1.-k*.8);float d=gd(q,3.),g=1.-smoothstep(.020,.036,d),h=exp(-max(d-.02,0.)*20.);vec3 c=vec3(1.,.60,.26)*(g*2.2+h*.55)*mix(.16*smoothstep(.42,.62,n),.80+.35*m,min(k,1.))*max(k,1.);c*=smoothstep(.54,.44,abs(T.x));gl_FragColor=vec4(c,1.);}'});
    M=new THREE.Mesh(g,m);mid(M.position);M.lookAt(a.copy(M.position).add(N_));M.renderOrder=5;M.layers.set(1);M.frustumCulled=false;act.group('gorge').add(M);act.warm('gorge',M)},
   close(){if(M){M.removeFromParent();M.geometry.dispose();M.material.dispose();M=null}F=null},
   tick(dt,t){if(!M)return;M.visible=on()&&!done&&act.eye.distanceTo(M.position)<60;sn*=Math.exp(-dt*1.2);peek*=Math.exp(-dt*.9);u.k.value=act.damp(u.k.value,seen?1+sn:peek,3,dt);if(on()&&n&&!done&&t-last>2.6)judge()}}})();
 BAR.bell=()=>GORGE.done();

 // ==================== 저수조: 물결이 닿은 돌은 금의 수만큼 오래 켜져 있다. 넷을 한꺼번에 켜 둔다
 const CIST=(()=>{const X=[[241.7,1],[247.7,3],[259.7,4],[265.7,2]],UNIT=13,Z_=-63.1,REACH=3.5;let S=null,done=false,end=[0,0,0,0];
  const lit=()=>end.filter(e=>e>act.t).length;
  const arrive=(i,x,z)=>{if(done||!S)return;const p=S.at[i];end[i]=act.t+X[i][1]*UNIT;note(p,X[i][1],.7);flash(p,1.6,1.1);H.moved=true;H.good();if(lit()===4)solve()};
  function solve(){done=true;const c=S.at[2];win('pz_cistern',c);for(let i=0;i<4;i++)act.after(i*.18,()=>note(S.at[i],[1,3,5,7][i],.6));act.after(1.0,()=>{S.at.forEach((p,i)=>send(p,V(254.1,19.1,-66),.9,{r:1.2,amp:1.2,arc:.5}))});act.after(2.0,()=>act.wake('starmap'));act.after(3.2,()=>found('m_cistern'))}
  act.on('drop',({x,z,amp})=>{if(!S||!on()||done||act.cur!=='cistern'||amp<.45||amp>.9)return;X.forEach((q,i)=>{const r=Math.hypot(x-q[0],z-Z_);if(r>9)return;act.after(Math.max(.05,(r-.6)/1.9),()=>{if(!S||done)return;if(r<=REACH)arrive(i,x,z);else S.v[i].x=Math.max(S.v[i].x,.45)})})});
  return{zone:'cistern',id:'pz_cistern',jump:['cistern',[253,18.45,-68.3],3.14,-.10],
   get at(){return end.map(e=>+Math.max(0,e-act.t).toFixed(1))},near:()=>act.cur==='cistern'&&act.eye.x>232&&act.eye.x<271,done:()=>done,
   hint(s){const O=[2,1,3,0];if(s===0)O.forEach((i,k)=>act.after(k*.5,()=>{if(!done&&S){S.v[i].x=.9;note(S.at[i],X[i][1],.4)}}));else if(s===1){const i=O.find(i=>end[i]<act.t)??2;send(act.eye.clone().setY(act.eye.y-.4),S.at[i].clone(),1.3,{r:1.2,amp:1.4,arc:.5})}},
   open(z){done=act.woke('pz_cistern');end=[0,0,0,0];S=markStones(act,'cistern',z,X.map(([x,n])=>({p:[x,17.62,Z_],to:[x+(253-x)*.12,-69],n,s:1.3})),{amb:1.5})},close(){S?.close();S=null},
   tick(dt,t){if(!S)return;S.M.visible=on();for(let i=0;i<4;i++){const l=end[i]-t,T=X[i][1]*UNIT;if(done)S.set(i,.5,1);else S.set(i,l>0?(l<4?.55+.45*Math.cos(t*9):1):(i?.05:.10)+.05*Math.sin(t*1.57+i),0);S.lv[i]=done||l<=0?1:l/T}S.tick(dt)}}})();
 BAR.starmap=()=>CIST.done();

 // ==================== 숲: 나무가 부른 차례대로 표식 돌에 손을 댄다. 처음은 셋, 다음은 다섯
 const FOREST=(()=>{const C=[255,-60],STAND=[255.75,-67.6];let S=null,done=false,part=0,i=0,busy=0,heard=false,lv=new Float32Array(8),sung=0,sungT=0;const song=()=>SONG.slice(0,part?5:3),tree=()=>act.targets.find(g=>g.id==='spirit')?.pos()||V(255,32.5,-55.5);
  const play=(d=0)=>{if(!S)return;const L=song();busy=act.t+d+L.length*.85+.4;i=0;heard=true;act.after(d,()=>{const p=tree().clone();act.sfx('spirit_hum',{pos:p,gain:.6});flash(p,3.2,1.2,0,2)});L.forEach((n,k)=>{act.after(d+k*.85,()=>{if(S&&!done)send(tree().clone(),S.at[n-1].clone(),.35,{r:.8,amp:.9,arc:.2,k:.8})});act.after(d+.35+k*.85,()=>{if(!S||done)return;const p=S.at[n-1];lv[n-1]=1.5;sung=n;sungT=act.t+.78;note(p,n,.8);flash(p,1.3,1.2);act.fx.emit({pos:p,vel:b.set(0,.5,0),n:6,spread:.3,kind:0,size:.012,life:1.2,drag:1.2,grav:0,color:PAL.live})})})};
  function touch(){const k=S.pick(1.6);if(k<0)return;const n=k+1,p=S.at[k];tapStone(p);lv[k]=1.4;note(p,n,.8);H.moved=true;if(done||act.t<busy)return;if(!heard)return play(.4);const L=song();
   if(n!==L[i]){i=0;busy=act.t+1.2;act.sfx('stone_thud',{pos:p.clone(),gain:.4,pitch:1.2});act.after(1.1,()=>{if(!done)play()});return}
   i++;H.good();send(p.clone(),tree().clone(),.8,{r:1,amp:1,arc:.6});if(i<L.length)return;
   if(!part){part=1;i=0;busy=act.t+6;act.after(.9,()=>act.sfx('chime',{pos:tree().clone(),gain:.6,pitch:.75}));act.after(2.0,()=>play())}else solve()}
  function solve(){done=true;const p=tree().clone();win('pz_forest',p);act.after(.9,()=>act.wake('spirit'))}
  act.target({id:'pz_song',zone:'forest',r:6.5,top:1,label:'Touch',mat:'stone',can:()=>!!S&&on()&&!done,pos(){const k=S.pick(1.6);return k<0?null:S.at[k]},touch});
  act.target({id:'pz_tree',zone:'forest',r:13,big:true,cos:.93,label:'Touch',can:()=>!!S&&on()&&!done&&act.t>busy&&S.pick(1.6)<0,pos:()=>tree(),touch(){H.moved=true;play()}});
  return{zone:'forest',id:'pz_forest',jump:['forest',[255.7,30.5,-67.8],3.14,.0],
   get at(){return[part,i]},near:()=>act.cur==='forest'&&dist(...C)<11,done:()=>done,
   hint(s){if(!S)return;if(s===0)play();else{const n=song()[i];send(tree().clone(),S.at[n-1].clone(),1.1,{r:1.2,amp:1.4},()=>{lv[n-1]=1.5;note(S.at[n-1],n,.7)})}},
   open(z){done=act.woke('pz_forest');part=i=0;heard=false;busy=0;S=markStones(act,'forest',z,[0,1,2,3,4,5,6].map(k=>{const q=(3-k)*13.6/57.2958,r=3.15+.22*Math.abs(3-k);return{p:[STAND[0]+Math.sin(q)*r,null,STAND[1]+Math.cos(q)*r],y:30.5,to:STAND,n:k+1,s:.92}}),{amb:.62})},close(){S?.close();S=null},
   tick(dt,t){if(!S)return;S.M.visible=on();for(let k=0;k<7;k++){lv[k]*=Math.exp(-dt*2.1);S.set(k,done?.35:.05+lv[k],done?1:0)}S.tick(dt);if(on()&&!done&&!heard&&!act.tour&&act.cur==='forest'&&dist(...STAND)<5&&act.dir.z>.55){heard=true;busy=t+5;act.after(1.,()=>{if(!done&&S)play()})}}}})();
 BAR.spirit=()=>FOREST.done();

 // ==================== 유적: 들어온 물 7 을 수조(이끼 밑에 새긴 2)와 물레방아(나머지 5)로 나눈다
 const RUINS=(()=>{let S=null,C=null,done=false,seen=false,ok=false,d=[1,1],sumT=0;const WANT=[2,5];   // d: 수조, 물레방아
  const check=()=>{if(ok||d[0]!==WANT[0]||d[1]!==WANT[1])return;ok=true;H.good();act.sfx('stone_slide',{pos:S.at[1].clone(),gain:.6});act.sfx('chime',{pos:S.at[1].clone(),gain:.6,pitch:.75});act.shake(.2);for(let i=0;i<3;i++)flash(S.at[i],1.8,1.6,1,1.6);};
  act.target({id:'pz_dial',zone:'ruins',r:6.5,top:1,label:'Touch',mat:'stone',can:()=>!!S&&on()&&!ok,pos(){const k=S.pick(1.6,i=>i<2);return k<0?null:S.at[k]},touch(){const k=S.pick(1.6,i=>i<2);if(k<0)return;d[k]=d[k]%7+1;S.v[k].z=d[k];S.v[k].x=1.1;tapStone(S.at[k]);act.sfx('stone_grind',{pos:S.at[k].clone(),gain:.25,pitch:1.4});note(S.at[k],d[k],.6);H.moved=true;sumT=act.t+1.2;check()}});
  act.on('gust',({o,dir,s})=>{if(!C||!on()||seen||done)return;const p=C.at[0],l=p.distanceTo(o);if(l>7||dir&&a.copy(p).sub(o).normalize().dot(dir)<.82)return;if(s<.30){C.v[0].w=Math.max(.8,C.v[0].w-.08);return}seen=true;H.good();act.fx.emit({pos:p,vel:dir?b.copy(dir).multiplyScalar(2.4).setY(1.2):b.set(0,1,0),n:46,spread:1.2,kind:4,size:.018,color:[.09,.13,.03],alpha:1,life:1.4,jitter:.22,grav:.5,drag:1});act.sfx('leaves',{pos:p.clone(),gain:.8});act.after(.5,()=>{note(p,2,.8);flash(p,1.4,1.5,1)});act.after(.9,()=>found('m_tank'))});
  act.on('wake',e=>{if(e.id==='gate'&&on()&&!done&&!e.quick){done=true;act.after(1.2,()=>{win('pz_ruins',S?S.at[1]:V(345,15,-57));found('m_wheel')})}});
  return{zone:'ruins',id:'pz_ruins',jump:['ruins',[343.0,14.05,-71.6],-.8,-.12],pts:()=>[C.at[0],...S.at],
   get at(){return[seen,...d,ok]},near:()=>act.cur==='ruins'&&act.eye.x>332&&act.eye.x<364&&act.eye.z<-52,done:()=>done,
   hint(s){if(!S||!C)return;if(!seen){flash(C.at[0],1.8,1.6,1,2);C.v[0].w=Math.max(.7,C.v[0].w-.1);if(s>=1)send(act.eye.clone().setY(act.eye.y-.5),C.at[0].clone(),1.2,{hue:1,r:1.2,amp:1.4});return}
    if(!ok){if(s===0){S.v[2].x=1.4;C.v[0].x=1.3;note(S.at[2],7);act.after(.7,()=>note(C.at[0],2))}else send(C.at[0].clone(),S.at[0].clone(),1.8,{hue:1,r:1.4,amp:1.6,arc:1.5,k:1.3})}else flash(act.targets.find(g=>g.id==='gate').pos,2,1.8,1,2)},
   open(z){done=act.woke('pz_ruins')||act.woke('gate');seen=ok=done;d=done?[2,5]:[1,1];S=markStones(act,'ruins',z,[{p:[344.15,null,-59.7],n:d[0]},{p:[343.35,null,-57.35],n:d[1]},{p:[341.7,null,-55.5],n:7}].map(o=>({...o,y:14.3,to:[340.3,-60.6],s:.98})),{amb:1});C=markStones(act,'ruins',z,[{p:[346.35,null,-74.3],y:14,to:[341.6,-70.6],n:2,cover:done?0:1}])},
   close(){S?.close();C?.close();S=C=null},
   tick(dt,t){if(!S)return;const o=on();S.M.visible=C.M.visible=o;
    // 두 몫을 더해 일곱이 되면 들어오는 물의 돌이 대답한다. 나눈 것이 틀렸으면 돌 울림이 뒤따른다
    if(sumT&&t>sumT){sumT=0;if(!ok&&d[0]+d[1]===7){S.v[2].x=1.5;note(S.at[2],7,.6);act.after(.8,()=>{if(!ok&&S)act.sfx('stone_thud',{pos:S.at[2].clone(),gain:.35,pitch:1.1})})}}
S.set(0,ok?.8:.12,ok?1:0);S.set(1,ok?.8:.12,ok?1:0);S.set(2,.55+.1*Math.sin(t*1.57),1);S.tick(dt);C.set(0,seen?.8:.10+.08*Math.sin(t*1.57),1);C.tick(dt);if(seen)C.v[0].w=act.damp(C.v[0].w,0,3.5,dt)}}})();
 BAR.gate=()=>RUINS.at[3];BAR.lamp2=()=>RUINS.at[0]||RUINS.done();

 // ==================== 등대: 곳마다 흐른 몫을 물이 흐른 차례로 맞춘다. 앞의 여섯 곳이 이어져야 불이 붙는다
 const LIGHT=(()=>{let S=null,done=false,ok=false,d=[1,1,1,1,1],told=0;const ST=[436.4,-69.2],left=()=>LIGHT.prev.filter(p=>!p.done()),right=()=>d.filter((n,i)=>n===SONG[i]).length;
  const check=()=>{if(ok||right()<5)return;const l=left();if(l.length){if(act.t-told>6){told=act.t;S.at.forEach((p,i)=>{S.v[i].x=1.2});act.sfx('stone_thud',{pos:S.at[2].clone(),gain:.5,pitch:.7});act.after(.7,()=>call('light'))}return}ok=true;H.good();act.shake(.3);act.sfx('stone_slide',{pos:S.at[2].clone(),gain:.7});for(let i=0;i<5;i++)act.after(i*.22,()=>{note(S.at[i],SONG[i],.8);flash(S.at[i],1.6,1.6,1,1.8);if(i===4)act.after(.4,()=>S.at.forEach(p=>send(p,V(439.5,12.5,-64.1),.9,{hue:1,r:1.4,amp:1.6,arc:.6})))})};
  act.target({id:'pz_final',zone:'ruins',r:7,top:1,label:'Touch',mat:'stone',can:()=>!!S&&on()&&!ok&&act.eye.x>424,pos(){const k=S.pick(1.6);return k<0?null:S.at[k]},touch(){const k=S.pick(1.6);if(k<0)return;d[k]=d[k]%7+1;S.v[k].z=d[k];tapStone(S.at[k]);act.sfx('stone_grind',{pos:S.at[k].clone(),gain:.25,pitch:1.4});note(S.at[k],d[k],.6);H.moved=true;S.v[k].x=1;check()}});
  act.on('wake',e=>{if(e.id==='light'&&on()&&!done&&!e.quick){done=true;act.keep('pz_light');act.emit('solve',{id:'pz_light'})}});
  return{zone:'ruins',id:'pz_light',prev:[],jump:['ruins',[435.7,9.6,-70.4],-2.56,.0],pts:()=>S.at,
   get at(){return[...d,ok]},near:()=>act.cur==='ruins'&&act.eye.x>426,done:()=>done,
   hint(s){if(!S)return;if(ok){flash(V(439.6,12.4,-64.3),2.4,2,1,2);return}d.forEach((n,i)=>{if(n===SONG[i])act.after(i*.3,()=>{if(S&&!ok){S.v[i].x=1.4;note(S.at[i],n,.5)}})})},
   open(z){done=act.woke('pz_light')||act.woke('light');ok=done;d=done?[...SONG]:[1,1,1,1,1];const h=Math.atan2(441-ST[0],-62-ST[1]);S=markStones(act,'ruins',z,[0,1,2,3,4].map(i=>{const q=h+(50-25*i)/57.2958;return{p:[ST[0]+Math.sin(q)*3.35,null,ST[1]+Math.cos(q)*3.35],y:9.6,to:ST,n:d[i],s:.84}}),{amb:1})},close(){S?.close();S=null},
   tick(dt,t){if(!S)return;S.M.visible=on()&&act.eye.x>380;for(let i=0;i<5;i++){S.set(i,ok?.9+.15*Math.sin(t*2-i*.7):.11,ok?1:0)}S.tick(dt);if(!ok&&act.eye.x>424&&right()===5&&!left().length)check()}}})();
 BAR.light=()=>LIGHT.at[5];
 return{GORGE,CIST,FOREST,RUINS,LIGHT}}
