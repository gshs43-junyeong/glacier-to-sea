// 물머리: 한 곳을 풀 때마다 풀린 물이 다음 곳으로 달려가고, 지나간 길은 등대 쪽으로 흐르는 물띠로 남는다. 마지막에는 바다 어귀에서 언덕과 탑을 거슬러 올라 심지까지 차오른다
// 길은 세계 설계(layout.py 의 river, aqueduct)를 그대로 따른다: 얼음동굴 개울 - 협곡 윗개울 - 수도교 - 숲 / 저수조 - 유적 물길 - 물문 - 물레방아 - 갯벌 - 등대
// 물띠는 구역마다 물체 하나, 셰이더 하나다. H = 물이 닿은 데(m), Q = 지금 달리는 물마루(m). 다시 찾아온 걷는 이 앞에서는 가까운 자리에서부터 앞질러 달린다
import {UP} from './ruinsgeo.js';
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const LIT=[441,-62],DOOR=Math.atan2(-2.13,-1.52);
// key 를 풀면 흐르고, next 를 풀면 더 재촉하지 않는다. y 가 있으면 그 높이, 없으면 물이나 땅에 얹는다. w 반너비, v 빠르기, drip 은 공중의 물길
const WAY=[
 {id:'cave',zone:'ice',key:'pz_ice',next:'pz_gorge',w:.85,v:9,wait:2.6,L:[[51,82],[53,80.7],[60,76.4],[67,67.2],[76,58],[92,58],[106,46],[118,46]]},
 {id:'brow',zone:'gorge',key:'pz_ice',next:'pz_gorge',w:.8,v:9,L:[[106,46],[124,46],[146,52],[163,64],[165.6,66]]},
 {id:'aque',zone:'gorge',key:'pz_gorge',next:'pz_cistern',w:.42,v:7.5,drip:1,wait:2,L:[[168.6,66,40.45],[181,59.5,40.35],[198,61,40.2],[214,71,40.05],[230,85,39.85]]},
 {id:'wood',zone:'forest',key:'pz_forest',next:'gate',w:.42,v:7.5,drip:1,wait:4,L:[[214,71,40.05],[230,85,39.85],[250,93,39.65],[275,90,39.35],[300,77,39.15]]},
 {id:'yard',zone:'ruins',key:'sluice',next:'gate',to:'gate',w:.7,v:6.4,L:[[302,44],[310,44.6],[318,45.2],[326,46],...UP.slice(0,-1).map(p=>[p[0],p[1],p[2]+.03])]},
 {id:'tide',zone:'ruins',key:'gate',next:'light',to:'light',w:.95,v:8,wait:10,L:[[369.5,53.4],[376,54],[385.5,58],[391,61.5],[398,67],[405,72.5],[412,76.5],[419,77.5],[424,75.5]]},
 {id:'rise',zone:'ruins',key:'pz_five',next:'light',w:.60,v:8.5,L:[[419,77.5],[424,75.5],[428,72.6],[431.6,69.8],[434.6,67.6],[437.2,66.3]],climb:1}];
export default function(act){const{THREE,PAL}=act,v=()=>new THREE.Vector3(),p=v(),q=v(),n_=v(),PX=[];let flare=0;
 // 굽은 선(Catmull-Rom)을 .4 m 마다
 const curve=P=>{const o=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)],n=Math.max(2,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/.4));for(let k=0;k<n;k++){const t=k/n,f=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);o.push([f(0),f(1),b[2]==null||c[2]==null?null:b[2]+(c[2]-b[2])*t])}}o.push([...P.at(-1)]);return o};
 const VS=`attribute vec3 aS;varying vec3 P;varying vec3 S;uniform float H,Q;void main(){S=aS;P=position;float e=H-aS.x,f=Q-aS.x,b=(1.-aS.y*aS.y)*(exp(-(e-.7)*(e-.7)*1.4)+.7*exp(-(f-.7)*(f-.7)*1.1));P.y+=b*.10*step(aS.z,1.5);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
 // S = (길을 따라 온 거리, 옆 -1~1, 0 물 위, 1 마른 땅, 2 탑의 벽)
 const FS=`varying vec3 P;varying vec3 S;uniform float H,Q,K,tF,A;uniform sampler2D wn;void main(){float a=texture2D(wn,vec2(S.y*.30+S.x*.009,S.x*.046-tF*.14)).b,b=texture2D(wn,vec2(S.y*.52-.2,S.x*.115-tF*.33)).r,c=texture2D(wn,vec2(S.x*.05,S.y*.2+S.x*.02)).b;
  float e=H-S.x+(a-.5)*2.2-S.y*S.y*.9;if(e<0.)discard;float ed=smoothstep(1.02,.42,abs(S.y)+(c-.5)*.75+(b-.5)*.25);if(ed<.01)discard;
  float f=Q-S.x+(b-.5)*1.2,hd=exp(-e*.42)*step(H,9e3)*.9+(f>0.?exp(-f*.50):exp(f*3.)),fo=hd*hd*smoothstep(.40,.66,b),th=smoothstep(.50,.74,a*.62+b*.42);
  float cr=pow(.5+.5*cos((S.x-tF*3.1)*.42),10.);   // 이어 내려가는 물결: 어느 쪽으로 흐르는지 멈춰 서서도 보인다
  float D=distance(P,cameraPosition),fa=exp(-D*.0055);vec3 L=vec3(${PAL.live.join()});
  vec3 o=L*ed*(.030+.17*th+cr*(.07+.34*th)+hd*(.40+1.05*th))*A+vec3(.42,.50,.50)*th*th*(.16+.30*cr)*ed+vec3(.85,1.,.98)*fo*ed*.75*(.4+.6*A);o*=1.+K*1.8;
  float dr=min(S.z,1.),al=dr*ed*(.34+.12*th)*smoothstep(0.,1.2,e);o+=dr*ed*vec3(.030,.040,.045)*(.6+b);gl_FragColor=vec4(o*fa,clamp(al+fo*ed*.35,0.,.8)*fa);}`;
 const MAT=(U)=>new THREE.ShaderMaterial({uniforms:U,vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});
 // 탑을 오르는 다섯 갈래: 문 앞에서 갈라져 벽 밑으로 가고, 돌 틈을 따라 휘며 오른다
 const strands=o=>[-1.30,-.82,-.41,.41,.88].map((a,i)=>{const L=[],w0=DOOR+a,b=[LIT[0]+Math.cos(w0)*2.80,LIT[1]+Math.sin(w0)*2.80];for(let k=0;k<=8;k++){const t=k/8,x=o.x+(b[0]-o.x)*t,z=o.z+(b[1]-o.z)*t+Math.sin(t*3.14)*.25*(i-2);const m=cl((t-.6)/.4)*.62,l=Math.hypot(m,1);L.push([x,null,z,Math.cos(w0)*m/l,1/l,Math.sin(w0)*m/l])}
  for(let k=1;k<=54;k++){const t=k/54,y=9.80+17.2*t,w=w0+.22*Math.sin(t*5.2+i*1.9)*cl(t*5-.6)+.07*Math.sin(t*17+i*3)*cl(t*5-.6),r=2.745-.98*Math.min(1,(y-9.6)/17.6)**.86;   // 벽의 반지름은 ruins.py 의 rad
   L.push([LIT[0]+Math.cos(w)*r,y,LIT[1]+Math.sin(w)*r,Math.cos(w),.05,Math.sin(w)])}return L});
 function build(W,z){const low=z.low,pos=[],at=[],ix=[],T=W.T=[];if(!low)return null;
  const top=(x,z_,y0)=>{const a=low.water(x,z_);if(a>-90)return[a+.035,0];const g=low(x,z_),s=low.solid(x,z_);if(g==null)return[y0,1];return[(s!=null&&s>g&&s<g+.5?s:g)+.04,1]};
  const strip=(L,w,s0,M)=>{let s=s0,i0=pos.length/3;for(let i=0;i<L.length;i++){const a=L[Math.max(0,i-1)],b=L[Math.min(L.length-1,i+1)],c=L[i];if(i)s+=Math.hypot(c[0]-L[i-1][0],c[1]-L[i-1][1],c[2]-L[i-1][2]);q.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();n_.set(c[3],c[4],c[5]);p.crossVectors(n_,q).normalize();const wi=w*(.82+.18*Math.sin(s*.9+i0)+.12*Math.sin(s*2.3));
    for(let k=0;k<5;k++){const u=k/2-1,x=c[0]+p.x*u*wi,zz=c[2]+p.z*u*wi;let y=c[1]+p.y*u*wi,d=2;if(c[4]>.5){if(c[6]!=null){d=c[6]}else{const h=top(x,zz,c[1]);d=h[1];y=Math.abs(h[0]-c[1])>.45?c[1]+Math.sign(h[0]-c[1])*.2:h[0]}}pos.push(x,y,zz);at.push(s,u,d)}
    if(i)for(let k=0;k<4;k++){const e=i0+(i-1)*5+k,f=e+5;ix.push(e,f,e+1,e+1,f,f+1)}M?.push([c[0],c[1],c[2],s])}return s};
  let y=null;const C=curve(W.L).map(c=>{let h;if(c[2]!=null)h=[c[2],0];else{h=top(c[0],-c[1],y??0);if(low(c[0],-c[1])==null&&h[1]&&y!=null)h[0]=y}y=h[0];return[c[0],h[0],-c[1],0,1,0,c[2]!=null?0:null]});
  let e=strip(C,W.w,0,T);W.gnd=e;W.len=e;
  // 수도교는 밑에서 올려다본다: 넘친 물이 갓돌 바깥 면을 적시며 함께 달린다(물길 돌의 바깥은 가운데에서 .99 m, gorge.py 의 channel)
  if(W.drip)for(const d of[-1,1])strip(C.map((c,i)=>{const a=C[Math.max(0,i-1)],b=C[Math.min(C.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[2]-a[2])||1,x=-(b[2]-a[2])/l*d,z=(b[0]-a[0])/l*d;return[c[0]+x*1.05,c[1]+.12,c[2]+z*1.05,x,0,z]}),.52,0);
  if(W.climb){const o={x:C.at(-1)[0],z:C.at(-1)[2]},X=W.X=[];for(const L of strands(o)){let yy=C.at(-1)[1];for(const c of L)if(c[1]==null)c[1]=yy=top(c[0],c[2],yy)[0];const M=[];W.len=Math.max(W.len,strip(L,.30,e,M));X.push(M)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('aS',new THREE.Float32BufferAttribute(at,3));g.setIndex(ix);g.computeBoundingSphere();
  W.u={...act.U,H:{value:-9},Q:{value:-99},K:{value:0},A:{value:{ice:1.25,gorge:1.35,forest:1.1,ruins:1.15}[W.zone]}};const m=new THREE.Mesh(g,MAT(W.u));m.renderOrder=3;m.layers.set(1);m.visible=false;m.name='river_'+W.id;act.group(W.zone).add(m);act.warm(W.zone,m);return m}
 const on=(T,s,o)=>{let a=0,b=T.length-1;while(b-a>1){const m=a+b>>1;T[m][3]<=s?a=m:b=m}const A=T[a],B=T[b],k=cl((s-A[3])/(B[3]-A[3]||1));return o.set(A[0]+(B[0]-A[0])*k,A[1]+(B[1]-A[1])*k,A[2]+(B[2]-A[2])*k)};
 const near=T=>{let s=0,d=1e9;for(const c of T){const h=Math.hypot(c[0]-act.eye.x,(c[1]-act.eye.y)*.6,c[2]-act.eye.z);if(h<d){d=h;s=c[3]}}return[s,d]};
 // 물마루를 띄운다. s 부터 달린다
 function go(W,s=0,lead=false){if(!W.m||W.run)return;W.m.visible=true;const full=W.u.H.value>1e3;if(!full)W.u.H.value=Math.max(W.u.H.value,s);W.run={s,lead,full,dp:0,sd:0,sp:0,g:act.glow({pos:on(W.T,s,p),r:2.9,amp:act.calm?1.2:2.3,vein:2.2,hue:0,secs:.4})}}
 function fill(W){if(!W.m)return;W.m.visible=true;W.u.H.value=1e4}
 const done=k=>act.woke(k),open=W=>done(W.key);
 function step(W,dt,t){const r=W.run,calm=act.calm;const G=W.gnd,up=W.climb&&r.s>G;on(W.T,Math.min(r.s,G),p);
  // 앞질러 갈 때는 열두 걸음쯤 앞에서 늦춰 걷는 이를 데리고 간다. 탑을 오를 때는 갈수록 빨라진다
  const far=r.lead?cl((p.distanceTo(act.eye)-8)/7):0;r.s+=dt*(calm?.6:1)*(up?3.4+5.*cl((r.s-G)/(W.len-G)):W.v-(W.v*.55)*far);W.u.Q.value=r.s;if(!r.full)W.u.H.value=Math.max(W.u.H.value,r.s);
  const s=Math.min(r.s,W.len);if(!up){on(W.T,Math.min(s,G),p);on(W.T,Math.min(s+.6,G),q).sub(p).normalize()}else{on(W.X[2+(r.k=(r.k||0)+1)%2],s,p);q.set(0,1,0)}r.g.pos.copy(p);const D=p.distanceTo(act.eye);
  if((r.sp-=dt)<0){r.sp=calm?.10:.042;const L=up?W.X:[null];for(const X of L){if(X)on(X,s,p);act.fx.emit({pos:n_.copy(p).setY(p.y+.10),vel:v0.copy(q).multiplyScalar(up?1.6:3.1).setY(up?2.2:1.5),n:up?3:6,spread:up?.5:.75,jitter:.22,kind:2,size:.006+.0014*D,life:up?.9:.7,alpha:.75,color:[.62,.92,.95]});
    if(!calm)act.fx.emit({pos:n_,vel:v0.copy(q).multiplyScalar(2.2).setY(1.),n:up?2:3,spread:.45,jitter:.2,kind:0,size:.007+.0022*D,life:1.3,drag:1.2,grav:.08,color:PAL.live});
    if(W.drip)for(const e of[-1,1])act.fx.emit({pos:n_.set(p.x-q.z*e*1.1,p.y-.2,p.z+q.x*e*1.1),vel:v0.set(q.x*1.5-q.z*e*.8,.3,q.z*1.5+q.x*e*.8),n:calm?3:8,spread:.95,jitter:.55,kind:2,size:.007+.0012*D,life:2.4,grav:1,drag:.1,alpha:.7,color:[.62,.88,.92]})}}
  if(!up&&(r.dp-=dt)<0){r.dp=.16;act.drop(p.x,p.z,.55)}
  if((r.sd-=dt)<0){r.sd=1.5;act.sfx('water_rush',{pos:p.clone(),gain:up?.7:.45,pitch:up?1.1+.5*(s-G)/(W.len-G):1.15})}
  if(r.s<W.len+1.5)return;W.run=null;if(!r.full)W.u.H.value=1e4;W.u.Q.value=-99;r.g.stop(2.4);W.nx=t+(W.to==='gate'?12:17);
  if(W.to){const g=act.targets.find(g=>g.id===W.to);try{g?.nudge?.(true)}catch(e){}if(W.to==='gate')act.sfx('stone_thud',{pos:p.clone(),gain:.35,pitch:1.2})}
  if(W.climb)crown()}
 const v0=v();
 // 심지에 닿은 물: 꼭대기에서 물방울이 한 번 솟아 사람 곁으로 떨어진다
 function crown(){const c=v().set(LIT[0],27.6,LIT[1]);act.sfx('chime',{pos:c,gain:.9,pitch:.75});act.sfx('splash',{pos:c,gain:.7,pitch:1.2});act.shake(.15);act.glow({pos:c,r:4.5,amp:2.4,vein:1.6,hue:0,secs:.3}).stop(4);for(let i=0;i<10;i++)act.after(i*.10,()=>{const w=Math.atan2(act.eye.z-LIT[1],act.eye.x-LIT[0])+(Math.random()-.5)*2.6;act.fx.emit({pos:c.clone().add(v0.set(Math.cos(w)*2.3,0,Math.sin(w)*2.3)),vel:n_.set(Math.cos(w)*1.8,2.2,Math.sin(w)*1.8),n:act.calm?6:14,spread:.8,jitter:.35,kind:2,size:.045,life:2.6,grav:.8,drag:.15,alpha:.8,color:[.62,.92,.95]})})}
 const byKey=k=>WAY.filter(W=>W.key===k&&W.m);
 const start=(k,extra=0)=>{for(const W of byKey(k))if(W.u.H.value<0&&!W.run){W.q=1;act.after((W.wait||0)+extra,()=>{W.q=0;if(W.m&&W.u.H.value<0)go(W)})}};
 act.on('solve',e=>start(e.id));act.on('river',k=>start(k));act.on('wake',e=>{if(e.quick)return;if(e.id==='light')flare=1;else start(e.id)});
 act.river={ways:WAY,go,fill,start};
 return{zones:['ice','gorge','forest','ruins'],
  open(k,z){for(const W of WAY)if(W.zone===k){W.run=null;W.q=0;W.nx=0;W.m=build(W,z);if(W.m&&open(W)&&done(W.next))fill(W)}},
  close(k){for(const W of WAY)if(W.zone===k&&W.m){W.run?.g.stop(0);W.run=null;W.m.removeFromParent();W.m.geometry.dispose();W.m.material.dispose();W.m=null}},
  tick(dt,t){flare*=Math.exp(-dt*.35);for(const W of WAY){if(!W.m)continue;W.u.K.value=flare>.01?flare:0;if(W.run){step(W,dt,t);continue}if(W.q||t<(W.nx||0)||act.cur!==W.zone||!open(W))continue;
    // 푼 뒤 처음 이곳에 온 걷는 이, 또는 다음 것을 아직 풀지 못한 걷는 이 곁을 앞질러 달린다
    const f=W.u.H.value>1e3;if(f&&done(W.next)){W.nx=t+5;continue}W.nx=t+1;const[s,d]=near(W.T);if(d>(W.drip?48:26))continue;if(!f&&done(W.next)){fill(W);continue}go(W,Math.max(0,s-5),true)}}}}
