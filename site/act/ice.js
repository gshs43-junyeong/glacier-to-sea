// 얼음동굴과 온천 단구: 손이 닿은 얼음의 갈라짐, 갇힌 나무줄기, 고드름, 입김, 온천의 김.
// 얼음 속 빛과 금은 site/ice.js 의 셰이더가 그리고(crA.. tkU.. frA..), 여기서는 언제 어디서 얼마나인지만 정한다.
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),sm=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)},PI=Math.PI;
// 어귀 처마의 고드름 자리: x, y, z, 길이, 굵기, 그 자리 얼음을 지나온 빛(선형). ice.py 의 얼음 형상에서 길 가까이 낮게 내려온 곳을 골랐다
const ICL=[[45.401,71.23,-78.078,1.1,.055,.03,.241,.425],[49.299,71.489,-76.349,1.35,.062,.051,.299,.482],[50.806,70.435,-74.599,.92,.056,.092,.341,.513],[51.054,71.353,-75.324,.7,.048,.07,.341,.524],[51.65,70.776,-74.445,1.35,.07,.109,.375,.546],[52.007,70.366,-74.076,.74,.045,.125,.387,.553],[52.626,70.662,-74.085,1.18,.064,.139,.41,.572],[52.85,70.88,-74.45,.62,.042,.157,.435,.592],[52.922,70.282,-73.698,.96,.058,.148,.417,.576],[53.71,70.531,-73.7,1.3,.068,.158,.44,.596],[53.75,70.033,-73.243,.58,.04,.169,.443,.596],[54.281,71.238,-74.8,1.05,.055,.25,.53,.661],[54.55,70.299,-72.841,1.15,.062,.194,.476,.624],[55.4,69.745,-73.061,.62,.043,.355,.588,.695],[55.486,70.783,-73.213,1.4,.074,.337,.585,.695],[55.513,69.916,-72.494,.8,.047,.34,.579,.689],[55.85,69.442,-72.792,.42,.032,.366,.595,.699],[56.05,69.18,-72.121,.3,.028,.352,.583,.69],[56.48,69.609,-71.951,.72,.045,.374,.606,.708],[57.782,70.027,-71.269,1.2,.06,.725,.913,.955]];
const NS=220,NE=8,NPU=18,NOTE=[0,3,5,7,10,12,15,17,19,22,24];   // 조각 수, 김 사건 수, 사건마다 덩이 수, D 단조 5음(반음)
export default function(act){
 const {THREE,U:_,R,Z}=act,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),V4=(...v)=>new THREE.Vector4(...v),G=act.group('ice');
 let seed=20261;const rnd=(a=0,b=1)=>{seed=(seed*48271)%2147483647;return a+seed/2147483647*(b-a)};
 let z=null,u=null,M=null;   // 구역, 그 유니폼, 우리 물체
 const a1=V(),a2=V(),a3=V(),up=V(0,1,0),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),floorAt=(x,k,y)=>{const f=z?.walk?.z(x,-k);return f!=null&&Math.abs(f-y)<4?f:null};
 const inCave=()=>act.cur==='ice'&&act.cam.position.x<61;
 // ================= 금의 그림: 한 점에서 가지 치며 뻗는 금. 칸마다 가장 가까운 금까지의 벡터와 금이 닿는 순서를 담는다
 // 금 하나 = 면 아홉 장. 면마다 벽에 드러나는 꺾인 선의 마디 32개와 기울기, 깊이를 정한다. 첫 장은 손 닿은 자리를 지나 양쪽으로 달리고, 나머지는 거기서 갈라진다. 식은 site/ice.js 의 cracks
 const NF=9,ND=32,CH=new Float32Array(6*NF*16),CK=new Uint16Array(6*NF*ND),tH=new THREE.DataTexture(CH,4,6*NF,THREE.RGBAFormat,THREE.FloatType),tK=new THREE.DataTexture(CK,ND,6*NF,THREE.RedFormat,THREE.HalfFloatType);tK.minFilter=tK.magFilter=THREE.LinearFilter;tK.unpackAlignment=1;tK.needsUpdate=tH.needsUpdate=true;
 function walk(la,lb,bend){const H=new Float32Array(ND),st=(la+lb)/(ND-1),i0=Math.round(la/st);for(const d of[1,-1]){let y=0,m=rnd(-.2,.2),run=0;for(let i=i0+d;i>=0&&i<ND;i+=d){if(run--<=0){m=cl(rnd(-.62,.62)-y/(la+lb)*1.6,-.75,.75);run=Math.floor(rnd()**2*6)}y+=(m+rnd(-.10,.10))*st;H[i]=y+bend*((i-i0)*st)**2/(la+lb)}}return{H,la,lb,at:a=>{const x=cl((a+la)/(la+lb))*(ND-1),k=Math.min(ND-2,Math.floor(x));return H[k]+(H[k+1]-H[k])*(x-k)}}}
 function sheets(k,r,th0){const put=(j,o,th,w,tilt,dep,t0,sp,amt,bow,side)=>{const q=k*NF+j;CH.set([o[0],o[1],Math.cos(th),Math.sin(th),w.la,w.lb,tilt,dep,t0,sp,rnd(),amt,bow,side,0,0],q*16);for(let i=0;i<ND;i++)CK[q*ND+i]=THREE.DataUtils.toHalfFloat(w.H[i])};
  const sg=()=>rnd()<.5?-1:1,de=r**.7*.24,th=th0??rnd(0,2*PI),la=r*rnd(.38,.72),lb=r*rnd(.88,1),W=walk(la,lb,rnd(-.25,.25)),tl=sg()*rnd(.55,1.25),sp=1/lb;put(0,[0,0],th,W,tl,de*rnd(.9,1.3),.02,sp,1,rnd(-.5,.5),0);
  const from=(o,t,w,a)=>{const y=w.at(a);return[o[0]+Math.cos(t)*a-Math.sin(t)*y,o[1]+Math.sin(t)*a+Math.cos(t)*y]};
  // 갈래: 줄기의 앞쪽 셋, 뒤쪽 하나, 손 닿은 데서 하나. 갈래마다 길이와 벌어짐이 다르다
  const A=[lb*rnd(.14,.30),lb*rnd(.38,.52),lb*rnd(.60,.76),-la*rnd(.25,.6),rnd(-.05,.05)*r],Ln=[rnd(.5,.75),rnd(.28,.5),rnd(.16,.3),rnd(.25,.5),rnd(.3,.62)];let s=sg();const Q=[];
  for(let j=0;j<5;j++){const a=A[j],o=from([0,0],th,W,a),f=a<0?-1:1,l=r*Ln[j],an=j===4?rnd(1.15,1.7):rnd(.42,1.0);s=j===4?-s:rnd()<.75?-s:s;const t=th+(f>0?0:PI)+s*f*an,w=walk(l*.12,l,rnd(-.4,.4));Q.push([o,t,w,l,.02+Math.abs(a)*sp]);put(j+1,o,t,w,sg()*rnd(.4,1.5),de*rnd(.5,1),.02+Math.abs(a)*sp+rnd(.01,.06),sp*rnd(1,1.5),[.9,.8,.7,.85,.8][j],rnd(-.6,.6),s)}
  // 벽과 거의 나란히 들뜬 얇은 조각. 선은 짧고 은빛 면이 넓다
  {const a=lb*rnd(.05,.25),o=from([0,0],th,W,a),l=r*rnd(.22,.36);put(6,o,th+rnd(-.3,.3),walk(l*.9,l,rnd(-.6,.6)),s*rnd(1.9,2.8),de*.62,.05+a*sp,sp*1.4,.42,rnd(-1,1),s)}
  // 잔가지 둘: 갈래에서 다시 갈라진다
  for(let j=0;j<2;j++){const[o,t,w,l,t0]=Q[j*3],a=l*rnd(.3,.6),k2=l*rnd(.35,.6);put(7+j,from(o,t,w,a),t+sg()*rnd(.5,1.0),walk(k2*.004,k2,rnd(-.3,.3)),sg()*rnd(.4,1.2),de*.4,t0+a*sp*1.2,sp*1.6,.7,0,0)}
  tH.needsUpdate=tK.needsUpdate=true}
 // ================= 보는 곳의 얼음과 물을 짚는다: 얼음 형상은 그래픽 메모리에만 있으므로 두 칸짜리 그림을 그려 자리와 법선을 읽는다. 한 번에 1초에 여덟 번까지
 const pk={rt:new THREE.WebGLRenderTarget(2,1,{type:THREE.FloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false}),cam:new THREE.PerspectiveCamera(.25,2,.05,40),grp:null,mats:[],busy:false,next:0,buf:new Float32Array(8)};
 const pmat=id=>new THREE.ShaderMaterial({uniforms:{id:{value:id}},side:id===2?THREE.DoubleSide:THREE.FrontSide,vertexShader:`varying vec3 P,N;void main(){P=position;N=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,fragmentShader:`uniform float id;varying vec3 P,N;void main(){gl_FragColor=gl_FragCoord.x<1.?vec4(P,id):vec4(dot(N,N)>.01?normalize(N):vec3(0.,1.,0.),1.);}`});
 const cc=new THREE.Color();
 function pick(o,d,cb){if(!pk.grp||pk.busy)return false;const c=pk.cam;c.position.copy(o);c.up.set(0,1,0);if(Math.abs(d.y)>.98)c.up.set(1,0,0);c.lookAt(a1.copy(o).add(d));c.updateMatrixWorld();const rt=R.getRenderTarget(),al=R.getClearAlpha(),ac=R.autoClear;R.getClearColor(cc);R.setClearColor(0,0);R.autoClear=true;R.setRenderTarget(pk.rt);R.render(pk.grp,c);R.setRenderTarget(rt);R.setClearColor(cc,al);R.autoClear=ac;
  const done=()=>{pk.busy=false;const b=pk.buf;cb(b[3],b)};if(act.shot){R.readRenderTargetPixels(pk.rt,0,0,2,1,pk.buf);done();return true}pk.busy=true;R.readRenderTargetPixelsAsync(pk.rt,0,0,2,1,pk.buf).then(done).catch(()=>{pk.busy=false});return true}
 const aim={id:0,p:V(),n:V(0,1,0),d:99,at:-9,o:V(),v:V()};
 // ================= 갈라짐
 const NC=6,C=[];let ci=0,lastHit=V(0,-99,0),hitT=-99,lev=0;
 // 금은 고르게 자라지 않는다. 튀고, 멈칫하고, 다시 튄다 (초, 닿은 길이)
 const FR=[[0,.06],[.017,.13],[.085,.15],[.125,.44],[.235,.47],[.268,.69],[.43,.71],[.465,.85],[.80,.88],[.84,.98],[1.5,1.02],[1.54,1.16]];
 const front=(a,w)=>{a*=w;for(let i=1;i<FR.length;i++)if(a<FR[i][0]){const[p,q]=[FR[i-1],FR[i]];return p[1]+(q[1]-p[1])*(a-p[0])/(q[0]-p[0])}return 1.2};
 function crack(p,n,r,heat=1,spd=1,al=null){let k=-1,m=-1;for(let i=0;i<NC;i++){const c=C[i];if(!c){k=i;break}const s=(act.t-c.t)-(c.p.distanceTo(act.eye)<6?0:-30);if(s>m){m=s;k=i}}const c=C[k]={p:p.clone(),n:act.eye.clone().sub(p).normalize().multiplyScalar(.45).add(n).normalize(),r,heat,spd,t:act.t,off:0};if(al){const x=new THREE.Vector3().crossVectors(c.n,Math.abs(c.n.y)<.8?up:a1.set(1,0,0)).normalize(),y=new THREE.Vector3().crossVectors(c.n,x);sheets(k,r,Math.atan2(al.dot(y),al.dot(x)))}else sheets(k,r);u.crA.value[k].set(p.x,p.y,p.z,r);u.crN.value[k].set(c.n.x,c.n.y,c.n.z,0);u.crB.value[k].set(1,0,1,0);u.crT.value[k].set(.06,heat,0,.01);u.crn.value=Math.max(u.crn.value,k+1);return c}
 function crackTick(t){let live=0,old=null;for(let i=0;i<NC;i++){const c=C[i];if(!c)continue;live++;const a=t-c.t,f=front(a,c.spd),T=u.crT.value[i],B=u.crB.value[i];
   let w=Math.exp(-a*.95)*.9;for(const j of[.105,.25,.448,.82,1.52]){const e=a*c.spd-j;if(e>0)w+=.42*Math.exp(-e*7)}   // 튈 때마다 하얗게 번쩍인다
   T.set(f,c.heat*Math.min(1.5,w),c.heat*sm(.2,1.1,a)*(.10*Math.exp(-Math.max(a-20,0)*.08)+.9*Math.exp(-Math.max(a-1.1,0)*.42))*(.85+.15*Math.sin(t*1.571)),Math.min(60,.01+a*7.5));
   if(c.off){const k=1-(t-c.off)/1.2;B.x=c.sc*Math.max(0,k);if(k<=0){C[i]=null;B.x=0;T.w=0;T.z=T.y=0}}else B.x=c.sc=.45+.55*Math.exp(-a*.12);B.z=f<1.15?c.heat*(.55+.45*Math.exp(-a*3)):0;
   if(!c.off&&(!old||c.t<old.t))old=c}
  if(live>=NC&&old&&t-old.t>2.5)old.off=t;if(!live)u.crn.value=0}
 const flecks=(p,n,k,v=1)=>act.fx.emit({pos:a3.copy(p).addScaledVector(n,.03),vel:a2.copy(n).multiplyScalar(.9*v),n:k,spread:.9*v,size:.0055,kind:2,color:[.62,.80,.90],life:.7,alpha:.7,jitter:.04});
 // 천장에서 눈가루가 떨어진다
 const dust=(x,y,k,h=0,n=14,sp=.5)=>act.fx.emit({pos:a3.set(x,y,k),vel:a2.set(0,-.25-h,0),n,spread:.16,size:.0075,kind:4,color:[.62,.80,.92],life:3.4,jitter:sp,grav:.05,drag:1.7,alpha:.55});
 const roof=(x,k)=>{const f=floorAt(x,k,act.pos.y)??act.pos.y;return f+3.9};
 const tgWall=act.target({id:'ice_wall',zone:'ice',label:'Touch',r:4.1,pos:()=>aim.p,can:()=>!(ic?.n&&act.puzzle)&&aim.id===1&&act.t-aim.at<.6&&aim.p.x<58.5&&!(!aw&&TKP.distanceTo(act.eye)<5.6&&act.dir.dot(a1.copy(TKP).sub(act.eye).normalize())>.8),touch(){touchIce(aim.p,aim.n)}});
 function touchIce(p,n){const near=p.distanceTo(lastHit)<2.4&&act.t-hitT<14;lev=near?Math.min(4,lev+1):1;hitT=act.t;lastHit.copy(p);const big=lev>=3,nr=cl(p.distanceTo(act.eye)/1.5,.32,1),r=[0,1.5,1.9,2.5,3.0][lev]*nr;crack(p,n,r,.55+.45*nr);   // 코앞에서는 작고 가늘게
  flecks(p,n,10+lev*8,.8+.2*lev);
  act.sfx('ice_crack',{pos:p,gain:.45+.14*lev,pitch:1.25-.14*lev});act.after(.11,()=>act.sfx('ice_ring',{pos:p,gain:.4+.1*lev,pitch:2**((big?0:NOTE[Math.floor(rnd(3,8))])/12)}));act.after(.27,()=>act.sfx('ice_crack',{pos:p,gain:.22,pitch:1.7}));act.after(.45,()=>act.sfx('ice_crack',{pos:p,gain:.14,pitch:2.2}));
  act.kick(.010+.006*lev,rnd(-.006,.006));act.buzz(big?[30,40,60]:[10,40,8]);if(lev>1)act.shake(.08+.09*lev);
  act.after(.12,()=>{act.fov(big?-3:-1.2);if(big){act.shake(.3);act.slow(.5,.12)}});
  if(big){act.sfx('root_groan',{pos:p,gain:.35,pitch:.7});for(let i=0;i<5;i++)act.after(.25+i*.13,()=>{const x=act.pos.x+rnd(-2.2,2.2),k=act.pos.z+rnd(-2.2,2.2);dust(x,roof(x,k),k,.3,18)})}
  else act.after(.35,()=>dust(p.x,p.y+1.2,p.z,0,6,.35));if(lev===4)lev=2;for(const c of I)if(c.s===0&&c.p.distanceTo(p)<5)act.after(p.distanceTo(c.p)*.06,()=>ringIt(c,.35))}
 // ================= 갇힌 나무줄기
 const TKP=V(31.25,70.1,-87.15),TKX=[.18,.42,.66,.90],TAX=V(4.4,2.65,.52).normalize(),tkH=[];let aw=false,tw=0,hk=0,hkTo=0,tpT=-99,tpA=0,tkGlow=null,tkQuick=false,puffT=0;
 act.target({id:'trunk',zone:'ice',label:'Breathe',hold:1.8,r:9,big:true,pos:()=>TKP,   // 길에서 5.6 m 안으로 들면 이미 화면 끝을 벗어나 집히지 않았다
  nudge(){tpT=act.t;tpA=1;const q=V(TKP.x,TKP.y,TKP.z+.3);bloom(q,.9,.8,.28,1.2,2.2);flecks(q,V(0,0,1),12,.8)},
  touch(){   // 짧게 대면 얼음이 짧게 울고 손 닿은 자리에 성에가 핀다. 줄기의 밑동이 잠깐 빛을 머금어 더 눌러 보라고 한다
   const h=aim.id===1&&act.t-aim.at<.8,p=h?aim.p.clone():V(TKP.x,TKP.y,TKP.z+.3),n=h?aim.n.clone():V(0,0,1);bloom(p,.75,1,.28,1.5,2.6);tpT=act.t;tpA=0;flecks(p,n,12,.8);act.sfx('ice_ring',{pos:p,gain:.5,pitch:.5});act.after(.10,()=>act.sfx('ice_ring',{pos:p,gain:.25,pitch:2**(NOTE[Math.floor(rnd(2,7))]/12)}));act.kick(.010,rnd(-.005,.005));act.buzz(10)},
  holding(k){hkTo=k;
   // 터질 때 금이 달릴 자리를 줄기 앞의 벽에서 미리 짚어 둔다
   if(tkH.length<TKX.length&&!pk.busy){const i=tkH.length,x=TKX[i];pick(act.eye,a2.set(28.94+4.4*x,68.79+2.65*x,-86.9+.52*x).sub(act.eye).normalize(),(id,b)=>{if(tkH.length===i)tkH.push(id===1?{p:V(b[0],b[1],b[2]),n:V(b[4],b[5],b[6])}:null)})}
   if(act.t>puffT){puffT=act.t+.62;breath(.16+.10*k);act.sfx('breath_out',{gain:.18+.1*k,pitch:.9})}if(rnd()<.10+.3*k){const x=TKP.x+rnd(-2.4,2.4),q=TKP.z+rnd(.2,3);dust(x,roof(x,q),q,0,3,.2)}},letgo(){hkTo=0;tkH.length=0},
  wake(quick){aw=true;tw=act.t;tkQuick=quick;hk=1;hkTo=0;if(quick){tw=act.t-1e3;return}
   act.wind(a1.copy(TKP).add(a2.set(0,-.2,.6)),a3.copy(act.eye).sub(TKP).normalize(),.29);   // 얼음에서 되밀린 숨이 김을 걷어 낸다
   // 첫 프레임에 터진다: 줄기를 따라 금이 뿌리에서 끝으로 달리고, 얼음 겉의 성에가 가루로 튄다
   tkH.forEach((h,i)=>{if(!h)return;const go=()=>{crack(h.p,h.n,[.62,.60,.52,.45][i],1.0,1.5,TAX);burst(h.p,h.n,[60,46,34,24][i]);ev(a2.copy(h.p).addScaledVector(h.n,.08),h.n,[.95,.8,.6,.5][i],0);if(i)act.sfx('ice_crack',{pos:h.p,gain:.45-.06*i,pitch:.8+.25*i})};i?act.after(.045*i,go):go()});
   act.after(.12,()=>act.slow(.35,.22));act.shake(.6);act.kick(.02);act.fov(8);act.buzz([40,60,120]);act.sfx('ice_crack',{pos:TKP,gain:.8,pitch:.6});act.sfx('spirit_wake',{pos:TKP,gain:.55,pitch:.75});
   act.after(.85,()=>{act.sfx('ice_ring',{pos:TKP,gain:1,pitch:.25});act.sfx('root_groan',{pos:TKP,gain:.8,pitch:.5});act.shake(.42)});act.after(2.1,()=>act.shake(.3));act.after(1.7,()=>act.sfx('ice_ring',{pos:TKP,gain:.5,pitch:.375}));
   // 울음이 굴을 따라 가며 천장의 눈가루를 턴다. 어귀에 닿으면 고드름이 떨고 몇은 떨어진다
   for(let i=0;i<26;i++){const x=6+i*2,d=Math.abs(x-31),k=act.floor?path(x):-88;act.after(arr(d),()=>{for(const s of[-1.1,.2,1.3])dust(x+s,roof(x,k),k+s*.8,.2,8,.55);if(i%5===0)act.sfx('ice_crack',{pos:V(x,72,k),gain:.18,pitch:1.4})})}
   for(const c of I){const d=c.p.distanceTo(TKP);act.after(arr(d)+.05,()=>{ringIt(c,.5);if(c.id%4===1)act.after(.25+rnd(0,.7),()=>snap(c))})}}});
 // 빛의 파면은 처음 0.18초에 6 m 를 달리고 그 뒤로 초속 9 m 로 번진다
 const arr=d=>d<6?d*.03:.18+(d-6)/9,wave=a=>a<.18?a/.03:6+(a-.18)*9,PZ=[[0,-96],[14,-84],[30,-90],[44,-80],[60,-72]],path=x=>{for(let i=1;i<PZ.length;i++)if(x<=PZ[i][0]){const[a,b]=[PZ[i-1],PZ[i]];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])}return-72};
 let tourTk=-99;
 function trunkTick(dt,t){const k=u.tkU.value,w=u.tkW.value,f=u.frT.value[0];
  if(!aw){hk+=(hkTo-hk)*(1-Math.exp(-dt*(hkTo>hk?14:1.7)));if(act.focus?.id!=='trunk')hkTo=0;
   const tt=t-tourTk,tr=tt<7?sm(0,.6,tt)*sm(7,4,tt):0;   // 둘러보기로 지나갈 때는 뿌리 쪽만 잠깐 밝아진다
   const tp=t-tpT,tq=tp<2.2?sm(0,.10,tp)*Math.exp(-tp*1.9):0;
   k.set(sm(.35,1,hk),hk>.02?.15+hk*.9:tq>.02?.35+tp*.8:tr>0?tt*.7:-1,-1,Math.max(hk>.02?hk*.8:tr*.35,tq*(.9+.7*tpA)));w.set(0,0,Math.max(hk*.85,tq*.9*tpA),0);if(tr>0&&hk<.02&&tt>5)k.y=-1;
   if(hk>.01){FR0.v=null;u.frA.value[0].set(TKP.x+.1,TKP.y+.05,TKP.z+.35,2.4);f.set(sm(0,.30,hk),-.3+sm(.34,1,hk)*1.15,hk<.05?grain(TKP):f.z,0)}else if(!FR0.v)f.x=0;return}
  const a=Math.max(t-tw,0),y=1.05+3.1*(1-Math.exp(-a*9))+a*.32+2.6*sm(.15,3.6,a),r=wave(a);   // 빛의 앞자리: 놓자마자 반 넘게 달리고, 남은 길은 천천히 스민다
  k.set(1,Math.min(y,20),r<75?r:-1,1.05*Math.exp(-Math.max(a-1.2,0)*.55)+1.5*Math.exp(-a*5));w.set(1.4*Math.exp(-r*.012)+1.7*Math.exp(-a*4),0,.50+.35*Math.exp(-Math.max(a-1.5,0)*.7)*sm(.05,.6,a),0);
  if(!tkGlow&&a>.1){tkGlow=act.glow({pos:V(30.6,68.7,-87.6),r:6.5,amp:.55,vein:1.4,secs:4,quick:a>50})}if(!FR0.v){f.y+=dt*4.5;f.x*=Math.exp(-dt*3.2);if(f.x<.01)f.x=0}}
 // ================= 성에: 자리 다섯(0 은 손과 큰 숨, 나머지는 걸음). 자라고, 머물고, 녹는다
 // 성에 무늬 256²: 빈자리에서 깃털이 돋아 자라다 이웃 깃털을 만나면 멈춘다. 줄기는 밝고 곁가지, 솜털로 갈수록 어두워서 문턱만 낮추면 그 차례로 자란다
 const fern=(()=>{const n=256,A=new Float32Array(n*n),O=new Uint8Array(n*n);let sd_=7;const rr=(a=0,b=1)=>{sd_=(sd_*16807)%2147483647;return a+(b-a)*sd_/2147483647},ix=(x,y)=>((Math.round(y)%n+n)%n)*n+(Math.round(x)%n+n)%n;
  const dab=(x,y,w,h,id)=>{const W=Math.ceil(w+1);for(let j=Math.floor(y)-W;j<=y+W+1;j++)for(let i=Math.floor(x)-W;i<=x+W+1;i++){const v=h*cl(w+.6-Math.hypot(i-x,j-y)),k=ix(i,j);if(v>A[k])A[k]=v;if(v>.15*h&&!O[k])O[k]=id}};
  let L=[];const seeds=[];for(let i=0;i<40;i++){let b=null,m=-1;for(let c=0;c<30;c++){const x=rr(0,n),y=rr(0,n);let d=1e9;for(const s of seeds){const ax=Math.abs(x-s[0]),ay=Math.abs(y-s[1]);d=Math.min(d,Math.hypot(Math.min(ax,n-ax),Math.min(ay,n-ay)))}if(d>m){m=d;b=[x,y]}}seeds.push(b);const a=rr(0,2*PI);for(let q=0;q<(i%3?1:2);q++)L.push({x:b[0],y:b[1],a:a+q*rr(1.7,2.6),len:rr(38,86),b:rr(-.018,.018),id:L.length+1,lv:0,h:1,w:1.1,s:0})}
  const DEP=[1,.70,.46];for(let lv=0;lv<3;lv++){const N=[],act_=L.map(l=>({...l,x0:l.x,y0:l.y,go:0}));let live=act_.length;while(live){live=0;for(const l of act_){if(l.go<0)continue;const X=l.x+Math.cos(l.a),Y=l.y+Math.sin(l.a),o=O[ix(X+Math.cos(l.a)*1.6,Y+Math.sin(l.a)*1.6)];if(l.go>=l.len||(o&&o!==l.id)){l.go=-1;continue}live++;const s=l.go/l.len;l.x=X;l.y=Y;l.a+=l.b+rr(-.02,.02);l.go++;dab(X,Y,l.w*(1-.55*s),DEP[lv]*(l.h-.22*s),l.id);
    const gap=[5,3.4][lv];if(lv<2&&l.go>2&&l.go%Math.round(gap)===0)for(const g of[-1,1]){const len=(lv?l.len*.34:l.len*.66)*(1-s)**.7*rr(.8,1.1)*Math.min(1,s*4+.3);if(len>2.5)N.push({x:X,y:Y,a:l.a+g*(lv?.92:1.02),len,b:-g*(lv?.01:.014),id:l.id,lv:lv+1,h:1-.25*s,w:lv?.6:.85})}}}L=N}
  const t=new THREE.DataTexture(new Uint8Array(A.length).map((_,i)=>Math.round(255*cl(A[i]))),n,n,THREE.RedFormat,THREE.UnsignedByteType);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.unpackAlignment=1;t.needsUpdate=true;return t})();
 const FRS=[null,null,null,null,null],FR0={get v(){return FRS[0]},set v(x){FRS[0]=x}};let fri=0;
 const grain=p=>.62+1.3*sm(3.2,1.2,p.distanceTo(act.eye));   // 가까이서 핀 성에는 결이 잘다
 const frost=(i,p,r,k,up_,stay,off)=>{if(!u)return;u.frA.value[i].set(p.x,p.y,p.z,r);u.frT.value[i].z=grain(p);FRS[i]={t:act.t,k,up:up_,stay,off}},bloom=(p,r,k,a,b,c)=>frost(0,p,r,k,a,b,c);
 const fogWall=k=>{if(aim.id!==1||aim.d>4||hk>.05)return;bloom(aim.p,.75+.95*k,.55+.45*k,.55,1.2,4.2)};
 const froTick=t=>{let n=0;for(let i=0;i<5;i++){const e=FRS[i],f=u.frT.value[i];if(e){const a=t-e.t;f.x=e.k*sm(0,e.up,a);f.y=-.35+1.5*sm(e.up+e.stay,e.up+e.stay+e.off,a);if(a>e.up+e.stay+e.off){FRS[i]=null;f.x=0}}if(f.x>.004)n++}u.frn.value=n};
 // 얼음 겉에서 성에가 가루로 튄다
 const burst=(p,n,k)=>{act.fx.emit({pos:a3.copy(p).addScaledVector(n,.04),vel:a2.copy(n).multiplyScalar(2.6),n:k*2,spread:1.8,size:.0055,kind:4,color:[.42,.78,.95],life:1.9,jitter:.32,grav:.8,drag:2.6,alpha:.85});act.fx.emit({pos:a3.copy(p).addScaledVector(n,.03),vel:a2.copy(n).multiplyScalar(3.4),n:k>>1,spread:2.0,size:.005,kind:2,color:[.50,.82,1.],life:.8,jitter:.25,alpha:.9})};
 // ================= 고드름과 조각: 같은 재질, 형상만 둘
 const I=ICL.map((v,i)=>({id:i,p:V(v[0],v[1]+.17,v[2]),len:v[3]+.17,r:v[4],e:v.slice(5),s:0,g:1,vib:0,vt:-99,hits:0,glow:0,gp:0,ax:V(rnd(-1,1),0,rnd(-1,1)).normalize(),yaw:rnd(0,6.28),q:new THREE.Quaternion(),v:V(),w:V(),pos:V(v[0],v[1]+.17,v[2]),sd:rnd(),note:0,t:0,dirty:true}));
 [...I].sort((a,b)=>b.len-a.len).forEach((c,i)=>c.note=NOTE[Math.min(NOTE.length-1,Math.floor(i*NOTE.length/I.length))]);
 const SH=Array.from({length:NS},()=>({on:0,p:V(),v:V(),q:new THREE.Quaternion(),w:V(),l:0,r:0,e:null,t:0,f:0,hits:0,rest:0,sd:0}));let si=0,active=0,quiet=true;
 const inst=(n)=>{const b=new THREE.InstancedInterleavedBuffer(new Float32Array(n*16),16);b.setUsage(THREE.DynamicDrawUsage);return b},wire=(g,b,n)=>{['iP','iQ','iS','iE'].forEach((k,i)=>g.setAttribute(k,new THREE.InterleavedBufferAttribute(b,4,i*4)));g.instanceCount=n;return g};
 function icicleGeo(){const m=9,n=30,P=[],X=[];for(let j=0;j<=n;j++){const y=j/n,yy=y*y*.25+y*.75;for(let i=0;i<m;i++){const a=i/m*2*PI,r=(j===n?.02:(1-yy)**.82*(1+.07*Math.sin(yy*64+Math.sin(a+yy*5)*.8)+.10*Math.sin(yy*17+a*2))+.03)*(1+.3*Math.exp(-yy*10))*(1+.13*Math.sin(a*2+yy*3)+.07*Math.sin(a*3-yy*8));P.push(Math.cos(a)*r+.35*Math.sin(yy*3.1)*yy,-yy,Math.sin(a)*r+.25*Math.sin(yy*4.3+1)*yy)}}
  for(let j=0;j<n;j++)for(let i=0;i<m;i++){const a=j*m+i,b=j*m+(i+1)%m;X.push(a,b,a+m,b,b+m,a+m)}const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(X);g.scale(1,8,1);g.computeVertexNormals();g.scale(1,.125,1);return g}
 function shardGeo(){const s=new THREE.OctahedronGeometry(1,0),p=s.attributes.position,h=new Map();for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(2)).join();if(!h.has(k))h.set(k,[rnd(-.38,.38),rnd(-.38,.38),rnd(-.3,.3)]);const[a,b,e]=h.get(k);p.setXYZ(i,p.getX(i)*1.25+a,(p.getY(i)+b)*.5,(p.getZ(i)*.75+e))}s.computeVertexNormals();const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',p);g.setAttribute('normal',s.attributes.normal);return g}
 const GV=`attribute vec4 iP,iQ,iS,iE;varying vec3 P,N,E;varying vec4 S;varying vec3 L;vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){float y=-position.y*iP.w,hu=step(iE.w,-.5);vec3 s=vec3(iS.x,iP.w,iS.x);   // 매달려 있는 동안만 뿌리가 천장으로 번지며 벌어진다. 떨어지면 부러진 막대다
 s.xz*=1.+hu*2.2*exp(-max(y-.15,0.)/.055);P=iP.xyz+rot(iQ,position*s);N=rot(iQ,normalize(normal/max(s,vec3(1e-4))));E=iE.rgb;S=iS;L=vec3(-position.y,iE.w<-1.5?iE.w+1.:max(iE.w,0.),1.-hu*exp(-pow(max(y-.13,0.)/.10,2.)));gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
 // 유리 같은 얼음: 꺾여 보이는 둘레, 가운데 뿌연 심, 물결진 겉, 해 받이
 GF=`varying vec3 P,N,E;varying vec4 S;varying vec3 L;uniform sampler2D wn;
void main(){vec3 V=normalize(cameraPosition-P),n=normalize(N+1e-5);float dist=distance(cameraPosition,P),sh=max(L.y,0.),pn=max(-L.y,0.);vec3 t=texture2D(wn,vec2(P.x+P.z,P.y*1.3)*2.1+S.y).xyz,t2=texture2D(wn,vec2(P.x-P.z,P.y*.8)*6.7+S.y*3.).xyz;vec3 b=normalize(n+vec3(t.x-.5,(t2.y-.5)*.8,t.y-.5)*.55*smoothstep(9.,1.5,dist));float nv=max(dot(V,b),0.),fr=.03+.97*pow(1.-min(nv,1.),4.);
 vec3 r=refract(-V,b,.76),R=reflect(-V,b);float o=smoothstep(56.,61.,P.x);vec3 er=mix(envI(P,R),skyc(normalize(vec3(R.x,abs(R.y)*.9+.05,R.z))),o),ei=mix(envI(P,r),skyc(normalize(vec3(r.x,abs(r.y)*.8+.1,r.z)))*.8,o);
 float st_=smoothstep(.40,.72,texture2D(wn,vec2(atan(n.x,n.z)*.35+S.y,P.y*.55)).z*.6+t2.z*.4),mk=.10+.55*st_+.25*sh,core=smoothstep(.55,1.,nv)*mk;vec3 am=E*2.1+vec3(.04,.07,.09);
 vec3 c=ei*vec3(.62,.88,.95)*mix(.30,1.05,smoothstep(.05,.75,nv));c=mix(c,am*vec3(1.05,1.08,1.05),clamp(core*(.45+.6*L.x*(1.-sh))+.30*sh*(.4+t2.z),0.,.85));   // 뿌연 심은 끝으로 갈수록 짙다
 c+=er*fr*1.5;vec3 lm=am*1.5+vec3(.12);float s1=max(dot(b,normalize(V+normalize(vec3(.95,.30,.18)))),0.),s2=max(dot(b,normalize(V+normalize(vec3(-.5,.2,.85)))),0.);c+=lm*(pow(s1,90.)*1.6+pow(s1,14.)*.16+pow(s2,60.)*.5);
 float vis=sun1(P+sd*.05);vec3 hv=normalize(V+sd);c+=scol*vis*(pow(max(dot(b,hv),0.),260.)*5.+.12*pow(max(dot(-V,sd),0.),3.)+.05);
 float g=exp(-pow((L.x-S.z)*3.2,2.))*S.w;if(pn>.5){   // 퍼즐의 고드름: 깊고 푸른 얼음에 화산재 띠가 제 몫만큼 끼어 있다. 울리면 띠를 따라 빛이 내려간다
  c*=mix(vec3(.60,.78,.84),vec3(.20,.37,.46)*(.75+.7*st_),smoothstep(.10,.80,nv));float w_=(pn-1.)*.5*.095,i_=clamp(floor((L.x-.50+w_)/.095+.5),0.,pn-1.),bd=smoothstep(.030,.016,abs(L.x-.50+w_-i_*.095+(t.z-.5)*.020))*(.80+.20*t2.z);c=mix(c,vec3(.035,.032,.030)+c*.10,bd*.93);c=mix(c,vec3(.10,.90,.84)*1.15,bd*min(S.w*1.1,1.));c*=1.-.35*min(S.w,1.)*(1.-bd);g*=.22;}
 c+=(vec3(.16,.95,.88)*1.1+vec3(.5,.7,.7)*nv)*g*(.35+.9*mk);
 gl_FragColor=vec4(clamp(air(min(c,vec3(9.)),P),0.,9.),L.z);}`;
 const set=(a,j,p,q,len,r,sd,gp,gl,e,f)=>{j*=16;a[j]=p.x;a[j+1]=p.y;a[j+2]=p.z;a[j+3]=len;a[j+4]=q.x;a[j+5]=q.y;a[j+6]=q.z;a[j+7]=q.w;a[j+8]=r;a[j+9]=sd;a[j+10]=gp;a[j+11]=gl;a[j+12]=e[0];a[j+13]=e[1];a[j+14]=e[2];a[j+15]=f};
 function ringIt(c,k=1){if(c.s)return;c.vib=Math.min(1.2,c.vib+k);c.vt=act.t;c.glow=Math.max(c.glow,k*1.3);c.gp=0;c.dirty=true;quiet=false;act.sfx('ice_ring',{pos:c.p,gain:.16+.4*k,pitch:2**(c.note/12)})}
 function flick(c){if(c.pz&&act.puzzle){c.gp=c.hy??.5;act.kick(.006,rnd(-.004,.004));act.buzz(8);c.pz();return}c.hits++;ringIt(c,1);c.gp=c.hy??.5;a1.set(c.p.x,c.p.y-c.len*c.gp,c.p.z);flecks(a1,a2.copy(act.dir).multiplyScalar(.5).clone(),7,.6);dust(c.p.x,c.p.y,c.p.z,.1,5,.08);act.kick(.006,rnd(-.004,.004));act.buzz(8);if(c.hits>=3)act.after(.10,()=>snap(c))}
 // 떨어짐: 뿌리에서 금이 가고 잠깐 매달려 기울다가 떨어진다
 function snap(c){if(c.s||c.pz&&act.puzzle)return;c.s=1;c.t=act.t;c.hits=0;quiet=false;act.sfx('ice_crack',{pos:c.p,gain:.35,pitch:1.5+.3*c.sd});flecks(c.p,a2.set(0,-.6,0).clone(),10,.7)}
 function shard(p,v,l,r,e,w=6){const s=SH[si];si=(si+1)%NS;s.on=1;s.p.copy(p);s.v.copy(v);s.l=l;s.r=r;s.e=e;s.t=act.t;s.hits=0;s.rest=0;s.sd=rnd();s.f=floorAt(p.x,p.z,p.y)??s.f;s.q.setFromAxisAngle(a1.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize(),rnd(0,6.28));s.w.set(rnd(-w,w),rnd(-w,w),rnd(-w,w));active++;quiet=false}
 function shatter(c,f){const T=a1.set(0,-c.len,0).applyQuaternion(c.q).add(c.pos).clone(),D=c.pos.clone().sub(T).normalize(),sp=c.v.length(),n=Math.round(9+c.len*9),e=c.e.map(v=>v*.9+.02);
  for(let i=0;i<n;i++){const k=((i+rnd(0,.8))/n)**1.15,lo=1-k,q=T.clone().addScaledVector(D,k*c.len);q.y=Math.max(q.y,f+.02);const a=rnd(0,6.28),o=sp*(.10+.42*lo)*rnd(.5,1.25);   // 끝은 세게 튀고, 위쪽 토막은 뒤따라 떨어진다
   shard(q,a2.set(Math.cos(a)*o+c.v.x*.3,lo>.55?sp*rnd(.10,.42):-sp*rnd(.45,.8),Math.sin(a)*o+c.v.z*.3),c.r*rnd(.5,1.0)+c.len/n*rnd(.2,.75),c.r*(.40+.50*k)*rnd(.6,1.25),e,4+10*lo)}
  const m=Math.round(10+c.len*10);for(let i=0;i<m;i++){const a=rnd(0,6.28),o=sp*rnd(.2,.62);shard(a3.copy(T).setY(f+.02),a2.set(Math.cos(a)*o,sp*rnd(.08,.5),Math.sin(a)*o),rnd(.008,.022),rnd(.005,.013),e,16)}
  act.fx.emit({pos:a3.copy(T).setY(f+.03),vel:a2.set(0,.9,0),n:Math.round(16+22*c.len),spread:1.5,size:.006,kind:2,color:[.70,.88,.96],life:.8,alpha:.8});
  const d=T.distanceTo(act.eye),k=cl(1.3-d/11)*(.5+.5*c.len);act.shake(.24*k);act.kick(-.006*k);act.buzz([12,30,20]);act.sfx('ice_shatter',{pos:T,gain:.35+.4*c.len,pitch:1.25-.35*c.len});act.sfx('icicle_fall',{pos:T,gain:.3,pitch:1.1})}
 const grow=c=>{c.s=0;c.q.setFromAxisAngle(up,c.yaw);c.pos.copy(c.p);c.v.set(0,0,0);c.dirty=true};I.forEach(grow);
 function iceTick(dt,t){if(quiet||!M)return;let any=false;const A=M.ib.array;
  for(const c of I){if(c.s===0){if(c.g<1){c.g=Math.min(1,c.g+dt/70);any=c.dirty=true}
     if(c.vib>.004){any=c.dirty=true;c.vib*=Math.exp(-dt*2.6);c.glow*=Math.exp(-dt*1.9);c.gp+=dt*(c.gp<2?.9:0);const w=c.vib*c.vib*.022*Math.sin((t-c.vt)*(62+20*c.sd));c.q.setFromAxisAngle(up,c.yaw).premultiply(q1.setFromAxisAngle(c.ax,w))}else if(c.vib){c.vib=c.glow=0;c.dirty=true;c.q.setFromAxisAngle(up,c.yaw)}}
   else if(c.s===1){any=c.dirty=true;const a=t-c.t;c.q.setFromAxisAngle(up,c.yaw).premultiply(q1.setFromAxisAngle(c.ax,.05*sm(0,.16,a)+.006*Math.sin(a*90)));if(a>.17){c.s=2;c.v.set(c.ax.z*.12,-.15,-c.ax.x*.12);c.w.copy(c.ax).multiplyScalar(rnd(.15,.75));c.f=floorAt(c.p.x,c.p.z,c.p.y-2)??floorAt(c.p.x,c.p.z-.8,c.p.y-2)??act.pos.y}}
   else if(c.s===2){any=c.dirty=true;for(let h=dt/2,i=2;i--;){c.v.y-=9.8*h;c.pos.addScaledVector(c.v,h);const w=c.w.length();q1.setFromAxisAngle(a1.copy(c.w).divideScalar(w||1),w*h);c.q.premultiply(q1)}a1.set(0,-c.len*c.g,0).applyQuaternion(c.q).add(c.pos);if(a1.y<c.f){shatter(c,c.f);c.s=3;c.t=t}}
   else if(c.s===3){any=true;if(t-c.t>24){c.g=.04;grow(c)}continue}
   if(c.s===3){set(A,c.id,c.p,c.q,0,0,0,0,0,c.e,0);M.ib.needsUpdate=true;c.dirty=false;continue}
   if(c.dirty){set(A,c.id,c.pos,c.q,c.len*sm(0,1,c.g),c.r*(.35+.65*c.g),c.sd,c.gp,c.glow,c.e,c.s<2?c.n&&act.puzzle?-1-c.n:-1:0);M.ib.needsUpdate=true;c.dirty=false}}
  const B=M.sb.array;let n=0;for(let i=0;i<NS;i++){const s=SH[i];if(!s.on)continue;n++;const age=t-s.t;if(age>46){s.on=0;set(B,i,s.p,s.q,0,0,0,0,0,s.e,1);M.sb.needsUpdate=true;continue}
   if(s.rest<6||age>30){if(s.rest<6){s.v.y-=9.8*dt;s.p.addScaledVector(s.v,dt);const f=floorAt(s.p.x,s.p.z,s.p.y);if(f==null){s.p.x-=s.v.x*dt*1.5;s.p.z-=s.v.z*dt*1.5;s.v.x*=-.35;s.v.z*=-.35}else s.f=f;const rr=s.r*.75;
      if(s.p.y<s.f+rr){s.p.y=s.f+rr;if(s.v.y<-.6){if(s.hits<2&&s.l>.045&&-s.v.y>1.3)act.sfx('ice_ring',{pos:s.p,gain:.035,pitch:2**((NOTE[5+i%6]+12)/12)});s.hits++;s.v.y*=-rnd(.18,.36);s.v.x*=.8;s.v.z*=.8;s.w.multiplyScalar(.6)}else{s.v.y=0;const k=Math.hypot(s.v.x,s.v.z),g=Math.max(0,k-1.25*dt)/(k||1);s.v.x*=g;s.v.z*=g;   // 얼음은 잘 미끄러진다
        a1.set(0,1,0).applyQuaternion(s.q);s.w.set(a1.z,0,-a1.x).multiplyScalar(-Math.sign(a1.y||1)*0);a2.set(a1.x,0,a1.z);if(a2.lengthSq()>1e-4){a2.normalize();s.w.crossVectors(a1,a2).multiplyScalar(11);s.w.y+=k*2.2*(s.sd-.5)}if(k<.02&&Math.abs(a1.y)<.12)s.rest++}}
      const w=s.w.length();if(w>.01){q1.setFromAxisAngle(a1.copy(s.w).divideScalar(w),w*dt);s.q.premultiply(q1).normalize()}}
    const k=age>30?1-sm(30,46,age):1;set(B,i,s.p,s.q,s.l*k,s.r*k,s.sd,0,0,s.e,1);M.sb.needsUpdate=true}}
  M.sm.visible=n>0;M.sm.geometry.instanceCount=NS;if(!any&&!n)quiet=true}
 // 걸음에 채인 조각이 미끄러져 간다
 act.on('step',({pos,run})=>{if(!M||quiet&&!M.sm.visible)return;let k=0;for(const s of SH)if(s.on){const x=s.p.x-pos.x,y=s.p.z-pos.z,d=Math.hypot(x,y);if(d<.62&&Math.abs(s.p.y-pos.y)<.4){const f=(run?2.6:1.5)*(1.1-d)*rnd(.7,1.2);s.v.set(act.vel.x*.7+x/(d||1)*f*.6,rnd(.2,.9),act.vel.z*.7+y/(d||1)*f*.6);s.w.set(rnd(-8,8),rnd(-8,8),rnd(-8,8));s.rest=0;s.hits=0;k++}}if(k)act.sfx('ice_ring',{pos,gain:Math.min(.12,.03*k),pitch:4})});
 let ic=null;const iTip=V(),tgI=act.target({id:'icicle',zone:'ice',label:'Flick',r:5.6,pos:()=>ic?iTip:null,can:()=>!!ic,touch(){ic&&flick(ic)}});
 function icFind(){ic=null;let m=.955;if(act.cam.position.x<42||act.cam.position.x>62)return;for(const c of I)if(!c.s&&c.g>.5){let bk=0,bc=0;const ad=c.pz&&act.puzzle?.03:0;for(const k of[.35,.6,.85]){a1.set(c.p.x,c.p.y-c.len*k,c.p.z).sub(act.eye);const d=a1.length();if(d>(c.pz&&act.puzzle?5.6:3.6))continue;const q=a1.dot(act.dir)/d;if(q>bc){bc=q;bk=k}}if(bc+ad>m){m=bc+ad;ic=c;c.hy=bk;iTip.set(c.p.x,c.p.y-c.len*bk,c.p.z)}}}
 // ================= 김: 사건마다 덩이 18개. 0 입김, 1 온천의 김
 let ei=0;const ev=(p,d,s,kind)=>{if(!M)return;const e=M.mist.material.uniforms;e.eA.value[ei].set(p.x,p.y,p.z,act.t);e.eB.value[ei].set(d.x,d.y,d.z,s);e.eC.value[ei].set(kind,rnd(),0,0);ei=(ei+1)%NE;M.till=Math.max(M.till,act.t+7)};
 const breath=(s,)=>{a2.set(0,-.10,0).add(act.eye).addScaledVector(act.dir,.16);ev(a2,a3.copy(act.dir).setY(act.dir.y-.10).normalize(),s,0)};
 const MV=`attribute vec4 q;uniform vec4 eA[${NE}],eB[${NE}],eC[${NE}];varying vec2 T;varying vec3 P,A3;varying vec4 K;
void main(){int i=int(q.x);vec4 a=eA[i],d=eB[i],c=eC[i];float s=fract(q.z+c.y),s2=fract(q.w*7.3+c.y*3.1),st=c.x>.5,u=0.;`.replace('st=c.x>.5,u=0.','st=step(.5,c.x)')+`float dl=q.y*mix(.42,1.6,st),t=tF-a.w-dl,life=mix(2.6+1.6*s,3.2+2.6*s,st);T=position.xy;K=vec4(0.);A3=vec3(0.);P=a.xyz;if(t<0.||t>life||d.w<.01){gl_Position=vec4(2.,2.,2.,1.);return;}
 float l=t/life,an=s*6.283+s2*3.;vec3 w,x=normalize(cross(d.xyz+vec3(1e-3),vec3(0.,1.,.01))),y=cross(x,d.xyz);float r;
 if(st<.5){float v=(1.5+1.5*d.w)*(1.-.45*q.y),k=2.0,D=v*(1.-exp(-k*t))/k,sp=.02+.20*D+.05*t;w=a.xyz+d.xyz*D+(x*cos(an)+y*sin(an))*sp*sqrt(s2)+vec3(0.,.055*t*t*.5+.05*t,0.);r=(.035+.21*sqrt(t)+.10*D)*(.7+.6*s2);K.x=smoothstep(0.,.10,t)*pow(1.-l,1.6)*min(1.,.18+.75*d.w)*.27;}
 else{float D=.12+.42*sqrt(t)*(.4+s2);w=a.xyz+vec3(cos(an)*D,.05+.30*t+.10*t*s,sin(an)*D);r=(.12+.34*sqrt(t))*(.7+.7*s2)*(.6+.6*d.w);K.x=smoothstep(0.,.7,t)*pow(1.-l,1.3)*.46*min(1.,d.w);}
 w+=vec3(sin(w.y*2.3+tF*.6+s*9.),.4*sin(w.x*2.+tF*.5),cos(w.y*1.9+tF*.5+s*5.))*.05*t;float vl=st*veil(a.xyz);w+=gust(w)*(.35+1.1*st)*min(t,1.5)+vl*vec3(0.,.25,0.);K.x*=1.-.96*vl;r*=1.+.8*vl;
 vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);P=w+(X*position.x+Y*position.y)*r;K.yzw=vec3(s,l,st);K.x*=smoothstep(.10,.55,-(viewMatrix*vec4(w,1.)).z);
 float o=smoothstep(56.,63.,w.x);vec3 e=o<1.?envI(w,vec3(0.,1.,0.))*.45+envI(w,normalize(vec3(-.6,.5,.6)))*.3+envI(w,normalize(vec3(.7,.4,-.5)))*.3:vec3(0.);A3=mix(e*vec3(1.05,1.,.95)*.85+vec3(.05,.07,.08),vec3(dot(skyc(vec3(.1,.8,.1)),vec3(.3,.5,.2)))*vec3(.80,.82,.80)+vec3(.10,.10,.09),o)+scol*sun1(w)*(.10+.5*pow(max(dot(normalize(w-cameraPosition),sd),0.),5.));gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
 MF=`varying vec2 T;varying vec3 P,A3;varying vec4 K;uniform sampler2D wn;void main(){float r=dot(T,T);if(r>1.||K.x<.002)discard;float k=1.-r;k*=k;float c=cos(K.y*6.3+K.z*.8),s=sin(K.y*6.3+K.z*.8);vec2 u=mat2(c,s,-s,c)*T*(.10+.05*K.z)+K.y*5.;float n=textureLod(wn,u,3.6).b*.55+textureLod(wn,u*2.7+.3-time*.006,2.8).b*.45;float a=k*smoothstep(.33+.12*K.z,.66,n+.14*k)*K.x;if(a<.003)discard;gl_FragColor=vec4(air(A3*(.86+.34*n),P),a);}`;
 // ================= 온천
 const tgW=act.target({id:'spring',zone:'ice',label:'Touch',r:4.2,pos:()=>aim.p,can:()=>aim.id===2&&act.t-aim.at<.6,touch(){const p=aim.p.clone();act.drop(p.x,p.z,.75);act.after(.13,()=>act.drop(p.x+rnd(-.05,.05),p.z+rnd(-.05,.05),.4));ev(p,up,1,1);act.after(.5,()=>ev(p,up,.7,1));
   act.fx.emit({pos:a3.copy(p).setY(p.y+.02),vel:a2.set(0,1.5,0),n:16,spread:.75,size:.008,kind:2,color:[.55,.80,.80],life:.7});act.kick(-.008);act.buzz(8);act.sfx('water_step',{pos:p,gain:.35,pitch:1.2});act.sfx('ripple_chime',{pos:p,gain:.5,pitch:2**(NOTE[Math.floor(rnd(2,8))]/12)});act.after(.25,()=>act.sfx('steam',{pos:p,gain:.4}));}});
 // 숨을 모으면 둘레 못에서 김이 짙게 일고, 놓으면 걷힌다(걷히는 식은 site/ice.js 의 veil)
 act.on('hold',({target})=>{if(target||!M||act.cur!=='ice'||act.cam.position.x<68)return;const L=[];for(const s of M.steam){a1.set(s[0],s[1],s[2]).sub(act.eye);const d=a1.length();if(d<13&&a1.dot(act.dir)/d>.55)L.push([d+rnd(0,5),s])}L.sort((a,b)=>a[0]-b[0]);L.slice(0,4).forEach(([,s],i)=>act.after(i*.12,()=>ev(a3.set(s[0],s[1]+.02,s[2]),up,1.6,1)));act.sfx('steam',{gain:.25})});
 // ================= 숨과 바람
 let nb=1.1,heldT=0;
 act.on('release',({k})=>{if(act.cur!=='ice'||!M||act.cam.position.x>66)return;breath(.52+.93*k);nb=act.t+4+rnd(0,1.2);if(k>.12)fogWall(k);
  // 손이 닿지 않는 벽도 숨이 닿으면 여린 금으로 답한다. 시작 자리에서 무엇을 눌러도 얼음이 대답하게 하려는 것이다
  if(aim.id===1&&aim.d<11&&aim.p.x<58&&act.t-aim.at<.8&&hk<.02){const p=aim.p.clone(),n=aim.n.clone(),d=aim.d;act.after(d/120,()=>{crack(p,n,1.6+.27*d+.6*k,1.15,1.15);act.sfx('ice_crack',{pos:p,gain:.22+.3*k,pitch:1.5-.5*k});act.after(.12,()=>act.sfx('ice_ring',{pos:p,gain:.2+.3*k,pitch:2**(NOTE[Math.floor(rnd(2,8))]/12)}))})}});
 act.on('charge',()=>{nb=Math.max(nb,act.t+2)});
 act.on('gust',({o,dir,s})=>{if(!M||act.cur!=='ice'||s<.3||o.x>72)return;const L=[];for(const c of I)if(!c.s){a1.copy(c.p).setY(c.p.y-c.len*.6).sub(o);const d=a1.length();if(d>7+15*s)continue;const f=dir?a1.dot(dir)/d:1;if(f<.45&&d>2)continue;L.push([d,c,f])}L.sort((a,b)=>a[0]-b[0]);
  L.forEach(([d,c,f],i)=>act.after(d/15+rnd(0,.10),()=>ringIt(c,(i<7?.45:.2)*s)));if(s>.62&&L.length){const n=Math.round(1+3.4*(s-.6)/.6+.6),P=L.filter(x=>x[1].g>.6).map(x=>[x[0]*rnd(.6,1.4),x]).sort((a,b)=>a[0]-b[0]).slice(0,n);P.forEach(([,[d,c]],i)=>act.after(d/15+.18+i*rnd(.16,.34),()=>snap(c)))}
  if(act.cam.position.x<58)for(let i=0;i<7;i++){const d=1.5+i*1.5;act.after(d/13+.1,()=>{const x=o.x+(dir?dir.x*d:rnd(-3,3)),q=o.z+(dir?dir.z*d:rnd(-3,3));if(floorAt(x,q,act.pos.y)!=null)dust(x,roof(x,q)-.2,q,.2*s,Math.round(6+14*s),.6)})}});
 // 걷기만 해도 동굴이 알아챈다. 앞쪽 벽을 왼쪽 오른쪽 번갈아 짚어, 숨과 체온이 닿은 자리에 성에가 피었다가 지나가면 녹고, 몇 걸음에 한 번은 발울림에 잔금이 간다
 let steps=0,nextStep=3,tourT=0,sd=1,run=false,seen=0;const sideCrack=(q,ck=true,re=0)=>{sd=-sd;a2.set(act.dir.x*1.3-act.dir.z*sd*rnd(.42,.68),rnd(-.08,.18),act.dir.z*1.3+act.dir.x*sd*rnd(.42,.68)).normalize();pick(act.eye,a2,(id,b)=>{const p=V(b[0],b[1],b[2]),n=V(b[4],b[5],b[6]),d=p.distanceTo(act.eye);if(id!==1||d>11||p.x>57){if(!re)act.after(.04,()=>pk.busy||sideCrack(q,ck,1));return}   // 한쪽 벽이 멀면 곧바로 반대쪽
   frost(1+(fri=(fri+1)%4),p,(.50+.115*d)*(run?1.35:1),(run?1:.84)*q,.6,.5,2.6);if(!ck||p.distanceTo(TKP)<2.2)return;act.after(.12,()=>{crack(p,n,rnd(.7,.95)+.12*d,.80*q,.95);act.sfx('ice_crack',{pos:p,gain:.15,pitch:2});act.after(.2,()=>act.sfx('ice_ring',{pos:p,gain:.09,pitch:2**(NOTE[Math.floor(rnd(5,10))]/12)}))})})};
 act.on('step',e=>{if(!M||!inCave()||pk.busy)return;run=!!e.run;steps++;const ck=steps>=nextStep&&act.t-hitT>4;if(!ck&&++seen%3)return;seen=0;if(ck){steps=0;nextStep=(run?4:6)+Math.floor(rnd(0,3))}sideCrack(1,ck)});   // 뛰면 더 넓게, 더 자주
 // ================= 열고 닫기
 act.ice={I,ringIt,snap,flecks,dust,ev,wake:()=>{quiet=false}};
 return{zones:['ice'],aim,I,snap,
  open(k,zz){z=zz;u=z.fx.uniforms;const ice=z.fx.mats.rice,mk=ice.userData.mk;u.crk.value=tK;u.crh.value=tH;u.fern.value=fern;FRS.fill(null);u.crn.value=0;C.length=0;
   const ig=icicleGeo(),sg=shardGeo(),ib=inst(I.length),sb=inst(NS),gm=mk({transparent:true},GV,GF);wire(ig,ib,I.length);wire(sg,sb,NS);const im=new THREE.Mesh(ig,gm),sm_=new THREE.Mesh(sg,gm);
   const mg=new THREE.InstancedBufferGeometry();mg.setIndex([0,1,2,0,2,3]);mg.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));const Q=[];for(let i=0;i<NE;i++)for(let j=0;j<NPU;j++)Q.push(i,j/NPU,rnd(),rnd());mg.setAttribute('q',new THREE.InstancedBufferAttribute(new Float32Array(Q),4));mg.instanceCount=NE*NPU;
   const A=()=>({value:Array.from({length:NE},()=>V4(0,-99,0,-99))}),mm=mk({transparent:true,depthWrite:false},ice.userData.VEIL+MV,MF);mm.uniforms={...u,eA:A(),eB:{value:Array.from({length:NE},()=>V4(0,1,0,0))},eC:{value:Array.from({length:NE},()=>V4())}};const mist=new THREE.Mesh(mg,mm);mist.renderOrder=5;
   for(const o of[im,sm_,mist]){o.frustumCulled=false;o.layers.set(1);G.add(o)}M={im,sm:sm_,mist,ib,sb,till:-1,steam:ice.userData.steam};quiet=false;for(const c of I)c.dirty=true;for(const s of SH)s.on=0;
   pk.grp=new THREE.Group();const ms=[pmat(1),pmat(2),pmat(3)];pk.mats=ms;for(const o of z.group.children[0]?.children||[]){const n=o.userData.nm,id=n==='ice'?0:n==='spring'?1:n==='lime'?2:-1;if(id<0||!o.geometry)continue;const x=new THREE.Mesh(o.geometry,ms[id]);x.matrixAutoUpdate=false;pk.grp.add(x)}
   // 처음 쓸 때 멈칫하지 않게 셰이더를 미리 만든다
   act.warm('ice',G);{const o=R.getRenderTarget();R.setRenderTarget(pk.rt);R.compile(pk.grp,pk.cam);R.setRenderTarget(o)}sm_.visible=mist.visible=false;   // 셰이더는 그릴 화면의 색 공간에 따라 달라지므로 쓸 화면을 걸고 만든다
   tkGlow?.stop(.1);tkGlow=null},
  close(){if(!M)return;for(const o of[M.im,M.sm,M.mist]){G.remove(o);o.geometry.dispose();o.material.dispose()}pk.mats.forEach(m=>m.dispose());pk.grp=null;M=null;z=null;tkGlow?.stop(.5);tkGlow=null},
  tick(dt,t){if(!M||!u)return;const e=act.cam.position;
   if(act.cur==='ice'&&!act.tour&&t>pk.next&&!pk.busy){const mv=aim.o.distanceToSquared(e)>1e-4||aim.v.distanceToSquared(act.dir)>1e-5;if(mv||t-aim.at>.45){pk.next=t+.12;aim.o.copy(e);aim.v.copy(act.dir);pick(e,act.dir,(id,b)=>{aim.id=id===1||id===2?id:0;aim.at=act.t;if(aim.id){aim.p.set(b[0],b[1],b[2]);aim.n.set(b[4],b[5],b[6]);aim.d=aim.p.distanceTo(act.eye)}})}else aim.at=Math.max(aim.at,t-.3)}
   if(act.tour&&inCave()&&t>tourT){tourT=t+5+rnd(0,2);a3.copy(act.eye);sideCrack(.9);if(e.distanceTo(TKP)<9&&!aw&&t-tourTk>40)tourTk=t}
   icFind();crackTick(t);trunkTick(dt,t);froTick(t);iceTick(dt,t);
   if(act.cur==='ice'&&t>nb&&e.x<64){nb=t+4.6+rnd(0,1.1);breath(.42);act.sfx('breath_out',{gain:.07,pitch:1})}
   M.im.visible=e.x>36&&e.x<92;M.mist.visible=t<M.till}}}
