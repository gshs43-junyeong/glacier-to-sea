// 뷰어: 구역을 걸음에 맞춰 불러오고 버린다. 먼 구역은 가벼운 원경으로 보여 준다.
import * as THREE from 'three';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {load,bytes,image,net,lean,upload,bitmap,pace,slowly,run,quiet,reserve,beat} from './zpk.js';
import * as M from './mats.js';
import {make as makeCistern} from './cistern.js';
import {make as makeReal} from './real.js';
import {loadTrees,makeTrees} from './tree.js';
import {TREES,makeFill} from './fill.js';
import {make as makePost} from './post.js';
import {loadSea,makeSea,makeSky} from './sea.js';
import {makeVis} from './vis.js';
import {makeTunnel} from './tunnel.js';
import {makeAct} from './act/core.js';
import {FIELD} from './act/field.js';
import {prog,expect,fail,ready as opened,skip,noBC,again,say} from './start.js';
import {lowMap} from './act/land.js';
import {makeStub} from './stub.js';
import {makeFar} from './far.js';
import {setup as multi,bundle,flip} from './bundle.js';
import {setup as packer,press,pressed,PICK,depthOnly} from './bc7.js';
const $=i=>document.getElementById(i),q=new URLSearchParams(location.search),shot=q.has('shot'),{U}=M;
net.wait=n=>say(n?'Checking the connection':'');
const W=JSON.parse(new TextDecoder().decode(await bytes('world.json')));
let R;try{R=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'})}catch(e){fail('WebGL is not available in this browser.',' Please use a recent Chrome, Edge or Safari.');throw e}
let dead=false;const die=t=>{if(dead)return;dead=true;fail(t);try{window.__snd?.ctx?.close()}catch(e){}};
R.domElement.addEventListener('webglcontextlost',()=>die('Stopped: the graphics memory ran out.'));   // 불러오는 동안이 메모리를 가장 많이 쓴다. 그래서 맨 먼저 듣는다
R.domElement.setAttribute('role','img');R.domElement.setAttribute('aria-label','3D landscape running from a glacier to the sea');document.body.prepend(R.domElement);R.info.autoReset=false;quiet(R,shot||q.has('fix'));
const BC=packer(R,q);if(!R.getContext().getExtension('EXT_texture_compression_bptc'))noBC();   // 그림을 GPU 에서 BC7 로 압축할 준비(bc7.js). 그림을 받는 동안 셰이더를 만든다
const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(62,1,.08,900);cam.rotation.order='YXZ';cam.layers.enable(1);
// ---------- 공용 자원과 원경
const tex=async(u,rep=true,srgb=false)=>{const t=await image(u);if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=rep?4:1;t.generateMipmaps=rep;if(!rep)t.minFilter=THREE.LinearFilter;return t};
const BACK=!q.has('z')&&W.zones[again.at?.z]?again.at:null,FIRST=q.get('z')||BACK?.z||'ice';   // 멈췄다가 '다시 열기'를 누르면 있던 자리에서 연다
expect(6.4e6+W.zones[FIRST].bytes);
await Promise.all([['rc','rock_c',1],['rn','rock_n'],['sc','stone_c',1],['sn','stone_n'],['wn','water_n']].map(async([k,f,s])=>{U[k].value=await tex(f+'.webp',true,!!s);prog(5e5)}));
const plants=await tex('plants.webp',false,false);plants.generateMipmaps=true;plants.minFilter=THREE.LinearMipmapLinearFilter;plants.anisotropy=2;plants.needsUpdate=true;
{const t=await tex('plants_n.webp',false,false);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true;U.pn={value:t};U.bk={value:null}}   // 땅 식물의 잎맥 굴곡과 두께. bk 는 나무껍질(그루터기도 쓴다)
await BC;await press(R,U.rc.value,PICK.rock_c);await press(R,U.sc.value,PICK.stone_c);await press(R,plants,PICK.plants);await press(R,U.pn.value,PICK.plants_n);
// 앞을 가리는 것부터 그린다: 바위와 줄기, 풀, 구역 땅, 나무 그림판, (채움 .4), 원경 땅, 하늘 순. 원경 땅은 셈이 무거운데 만든 차례로는 맨 먼저라, 뒤에 거의 다 덮일 점까지 셈하고 있었다
{const K=({object:o,material:m,renderOrder:r})=>{const n=o.userData.mk||o.userData.bundle||'';return r+(m.ord??(n[0]==='식'?.1:n.startsWith('rground')?.2:n==='나무 그림판'?.3:0))};R.setOpaqueSort((a,b)=>a.groupOrder-b.groupOrder||K(a)-K(b)||a.material.id-b.material.id||a.z-b.z||a.id-b.id)}
const matG=M.ground(),matI=M.ice(),matT=M.tube(),SHARED={ground:matG,ice:matI,tube:matT,grey:M.grey(),water:M.water(),fall:M.fall()},sky=new THREE.Mesh(new THREE.SphereGeometry(700,32,20),makeSky(U));sky.frustumCulled=false;sky.renderOrder=9;sky.material.vertexShader=sky.material.vertexShader.replace(/}\s*$/,'gl_Position.z=gl_Position.w*.999999;}');S.add(sky);matG.ord=.45;
const SEA=makeSea(U,{R,shot,...await loadSea()}),sea=SEA.group;prog(8e5);S.add(sea);
const Z={};for(const [k,z] of Object.entries(W.zones))Z[k]={...z,k,state:0,group:null,proxy:null,walk:null,need:0};
sky.layers.enable(2);sea.layers.enable(2);   // 2 = 협곡 못의 반사에 나오는 층
// 원경 땅은 4 m 칸이고 이웃 구역의 실제 땅은 .5 m 칸이라 맞닿은 변의 높이가 어긋난다. 원경 테두리에서 아래로 치마를 내려 그 틈을 막는다
const hem=(g,D=6)=>{const P=g.attributes.position.array,I=g.index.array,n=P.length/3,E=new Map();for(let t=0;t<I.length;t+=3)for(let k=0;k<3;k++){const a=I[t+k],b=I[t+(k+1)%3],r=b*n+a;E.has(r)?E.delete(r):E.set(a*n+b,[a,b])}
 const id=new Map(),src=[],F=[],dn=v=>{if(!id.has(v)){id.set(v,n+src.length);src.push(v)}return id.get(v)};for(const[a,b]of E.values())F.push(b,a,dn(a),b,dn(a),dn(b));
 for(const k in g.attributes){const q=g.attributes[k],s=q.itemSize,x=new q.array.constructor((n+src.length)*s);x.set(q.array);src.forEach((v,i)=>{for(let c=0;c<s;c++)x[(n+i)*s+c]=q.array[v*s+c]-(k==='position'&&c===1?D:0)});g.setAttribute(k,new THREE.BufferAttribute(x,s,q.normalized))}
 const N=n+src.length,J=new(N<65536?Uint16Array:Uint32Array)(I.length+F.length);J.set(I);J.set(F,I.length);g.setIndex(new THREE.BufferAttribute(J,1));g.computeBoundingSphere()};
const far=async(f)=>{const g=new THREE.Group();for(const m of (await load(f)).meshes){if(m.mat==='ground')hem(m.geo);const o=new THREE.Mesh(m.geo,SHARED[m.mat]);o.layers.set(1);g.add(o)}lean(g);S.add(g);if(f!=='p_rest.png')run(bundle(R,g));return g};
multi(R,S,!q.has('nomulti'));const rest=await far('p_rest.png');await Promise.all(Object.values(Z).filter(z=>z.proxy===null&&W.zones[z.k].proxy).map(async z=>z.proxy=await far(`p_${z.k}.png`)));
const STUB=makeStub(W,matT);S.add(STUB);   // 저수조를 못 받았을 때 문 안에 세우는 굴
// ---------- 구역 불러오기와 버리기
// 다듬은 돌의 질감은 굴과 저수조가 함께 쓴다. 한 번만 올리고 버리지 않는다
let STONE=null;const stone=()=>STONE??=(async()=>{const t=await bitmap('cis_s.webp');if(!t){const f=await tex('cis_s.webp');f.userData.keep=true;return f}t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;t.userData.keep=true;t.onUpdate=()=>t.image.close();return t})().catch(e=>{STONE=null;throw e});
const TN=makeTunnel({S,U,W,Z,cam,mat:matT,load,stone,rush:()=>rush(),ready:g=>shot?Promise.resolve():upload(R,C.scene,g,[],S,cam,()=>false)});   // 굴의 형상, 유적 쪽 돌문, 표식 돌
// 받기는 함께 해도 짓기(형상, 셰이더, 올리기)는 한 구역씩, 한 화면에 약 4 ms 씩 한다. rush = 걷는 이가 바로 그 구역을 기다려 한꺼번에 해야 하는 때
let line=Promise.resolve();const rush=()=>shot||!window.ready||Z[cur].state<2,breathe=()=>pace(rush,()=>waiting?14:beat.ms);
// 받지 못한 구역은 1, 2, 4, 8초 간격으로 계속 다시 받고, 그물이 돌아오면 바로 받는다
const miss=z=>{z.err=(z.err||0)+1;z.next=performance.now()+Math.min(8e3,1e3*2**(z.err-1))};addEventListener('online',()=>{for(const z of Object.values(Z))z.next=0});
async function open(z){if(z.state)return;z.state=1;let done;try{
  const p=await load(`z_${z.k}.png`,prog,0);await TN.before(z.k,p);const lm=await Promise.all(z.lm.map(async u=>u==='cis_s.webp'?stone():await bitmap(u)||tex(u,false)));z.lm.forEach((u,i)=>{const o=PICK[u.replace('.webp','')];if(o)lm[i].userData.bc={...o,w:lm[i].image.width,h:lm[i].image.height}});{const prev=line;line=new Promise(r=>done=r);if(!rush())await prev}
  const br=breathe(),g=new THREE.Group();await br();const low=await lowMap(p.meshes,rush);await br();let fx=null,mats={...SHARED};
  if(z.k==='cistern'){fx=makeCistern(p.info,U,lm);Object.assign(mats,fx.mats);g.add(fx.group);await br()}
  if(p.info.shadow){fx=await slowly(makeReal(p,U,plants,lm,W.tour),br);TN.after(z.k,fx);await br();g.add(fx.group)}else for(const m of p.meshes){const o=new THREE.Mesh(m.geo,mats[m.mat]);o.userData.k=m.name;if(z.k==='cistern'){o.userData.mk=/^hall(water|gate)/.test(m.name)?'rwet':'rstone';o.userData.nm=m.name;o.layers.enable(4)}if(!fx)o.layers.set(1);g.add(o)}
  g.visible=false;S.add(g);z.own=fx?[...(fx.own||Object.values(fx.mats)),...lm].filter(o=>!o.userData?.keep):lm;await br();lean(g,z.own);z.fx=fx;z.group=g;z.walk=p.walk;z.low=low;if(VIS)await slowly(VIS.warm(g,z.k),br);await slowly(bundle(R,g,o=>/^(r(rock|ground|stone|wood|ice))$/.test(o.userData.mk||'')||!!o.userData.k),br);
  if(shot)for(const t of lm){R.initTexture(t);await press(R,t,t.userData.bc)}else await upload(R,C.scene,g,z.own,S,cam,rush).catch(e=>console.warn(z.k,e.message));fx?.px?.(PX());z.state=2;z.err=0}
 catch(e){z.state=0;miss(z);console.warn(z.k,e.message)}finally{done?.()}}
function close(z){z.group.traverse(o=>{o.geometry?.dispose();if(o.dispose&&o!==z.group)o.dispose();if(o.material&&!Object.values(SHARED).includes(o.material))o.material.dispose()});z.own.forEach(o=>o.dispose());S.remove(z.group);Object.assign(z,{group:null,walk:null,low:null,fx:null,own:null,state:0})}
const near=(z,x,y,h)=>Math.min(...W.portals.filter(p=>p.a===z||p.b===z).map(p=>Math.hypot(p.p[0]-x,p.p[2]-y,(p.p[1]-h)*.7)));
const link=(a,b)=>W.portals.find(p=>p.a===a&&p.b===b||p.a===b&&p.b===a),FR=link('forest','ruins');
let FAR=null,cur=FIRST,seen=cur;const VIS=q.has('novis')?null:await makeVis('vis.json',{Z,rest,sea});if(VIS)run(VIS.warm(rest,'rest'));run(bundle(R,rest));{const f=makeFar({U,rest,mats:SHARED,shot,cam,pack:g=>bundle(R,g)}).catch(e=>console.warn('원경',e.message));if(shot)await f;else FAR=f}   // 벽에 가려 안 보이는 묶음을 뺀다
// 문이 48 m 안이면 열고, 62 m 밖으로 9초 넘게 멀어지면 버린다. 셋이 열려 있는데 또 열어야 하면 9초를 기다리지 않고 먼 것부터 버린다.
// 열 것이 없을 때는 이어진 구역의 꾸러미를 하나씩 미리 받아 둔다(자료 아끼기를 켠 사람은 빼고)
function manage(now){const c=cam.position,L=Object.values(Z).map(z=>{const l=link(z.k,cur);return[z,z.k===cur?0:l?Math.hypot(l.p[0]-c.x,l.p[2]-c.z):1e9]}).sort((a,b)=>a[1]-b[1]);let n=L.filter(e=>e[0].state).length;
 for(const[z,d]of[...L].reverse())if(z.state===2&&z.k!==cur&&d>62&&z.k!==seen&&(now-z.need>9000||n>=3&&L.some(e=>e[1]<48&&!e[0].state))){close(z);n--}
 for(const[z,d]of L)if(d<48){z.need=now;if(!z.state&&!(z.next>performance.now()))open(z)}
 if(shot||!window.ready||getting||navigator.connection?.saveData||L.some(e=>e[0].state===1))return;const U_=z=>`z_${z.k}.png`,near=L.filter(e=>e[1]<1e9);reserve.drop(u=>near.some(e=>U_(e[0])===u));
 const e=near.find(([z])=>!z.state&&!(z.next>performance.now())&&!reserve.has(U_(z)));if(e){getting=true;reserve.get(U_(e[0])).catch(()=>miss(e[0])).finally(()=>getting=false)}}
let getting=false;
// 굴 안에서 협곡 돌문 어귀가 화면에 걸리는가. 안쪽을 볼 때는 문밖의 먼 구역을 그리지 않는다
const GP=[[-1.4,25.9],[1.4,25.9],[-1.4,29],[1.4,29]].map(([l,y])=>new THREE.Vector3(200.75+.6*l,y,-71.65-.8*l)),gv=new THREE.Vector3();
function gateSeen(c){if((c.x-200.75)*.8+(c.z+71.65)*.6<1.2)return true;const t=Math.tan(cam.fov*Math.PI/360)*cam.aspect*1.4;let a=0,b=0;for(const p of GP){gv.copy(p).applyMatrix4(cam.matrixWorldInverse);if(gv.z>0||gv.x>-gv.z*t)a++;if(gv.z>0||gv.x<gv.z*t)b++}return a<4&&b<4}
function show(){if(Z[cur].state===2)seen=cur;const c=cam.position;{const cur=seen,under=cur==='cistern',cave=cur==='ice'&&c.x<20;for(const z of Object.values(Z)){let v=true;
  if(z.k!==cur){if(under)v=c.x<212&&(z.k==='gorge'||gateSeen(c))||c.x>292||near(z.k,c.x,c.z,c.y)<(z.k==='gorge'?28:36)&&!!link(z.k,cur);else if(z.k==='cistern')v=near('cistern',c.x,c.z,c.y)<26||Math.hypot(W.sky[0]-c.x,W.sky[2]-c.z)<30;else if(cave)v=false}
  if(z.group)z.group.visible=v&&z.state===2;if(z.proxy)z.proxy.visible=v&&z.state!==2;if(z.k==='cistern'&&z.fx){z.fx.water.visible=under;z.fx.sky.visible=under;const o=under||Math.hypot(W.sky[0]-c.x,W.sky[2]-c.z)<30;for(const m of z.group.children)if(m.userData.k)m.visible=o||m.userData.k.startsWith('tube')||c.x>296&&/^(hall|mouth)/.test(m.userData.k)}}
 const out=!under&&!cave;rest.visible=out||under&&(c.x<222||c.x>285);TR.group.visible=out||under&&(near('gorge',c.x,c.z,c.y)<28||near('ruins',c.x,c.z,c.y)<40||Math.hypot(W.sky[0]-c.x,W.sky[2]-c.z)<30);sea.visible=out&&cur!=='ice'||cur==='ice'&&!cave||under&&c.x>285;sky.visible=!under||c.x<222||c.x>272}
 const lack=Z.cistern.state!==2;STUB.visible=lack;if(lack)for(const h of STUB.children)h.visible=h.userData.at.distanceTo(c)<30}
// ---------- 후처리
const C=makePost(R,S,cam,U);
// 눈의 적응: 작은 그림으로 화면 밝기를 재어 노출을 옮긴다
const mr=new THREE.WebGLRenderTarget(16,8,{type:THREE.FloatType,depthBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}),mq=new ShaderPass({uniforms:{tDiffuse:{value:null}},vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`varying vec2 u;uniform sampler2D tDiffuse;void main(){float s=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec3 c=texture2D(tDiffuse,u+(vec2(i,j)-1.5)/vec2(64.,32.)).rgb;s+=log(clamp(dot(c,vec3(.3,.55,.15)),.004,6.));}gl_FragColor=vec4(s/16.);}`}),mb=new Float32Array(16*8*4);let eye=1,busy=false;
const setEye=()=>{let s=0,w=0;for(let y=0;y<8;y++)for(let x=0;x<16;x++){const k=(1.2-Math.abs(x-7.5)/9)*(1.2-Math.abs(y-3.5)/5);s+=mb[(y*16+x)*4]*k;w+=k}const l=Math.exp(s/w);if(isFinite(l))eye=Math.min(2.1,Math.max(.82,(.20/l)**.62))};
const meter=()=>{if(busy||!shot&&Object.values(Z).some(z=>z.state===1&&z.group))return;mq.render(R,mr,C.scene,0,false);if(shot){R.readRenderTargetPixels(mr,0,0,16,8,mb);setEye();return}busy=true;R.readRenderTargetPixelsAsync(mr,0,0,16,8,mb).then(setEye).catch(()=>{}).finally(()=>busy=false)};let mt2=0;
const dpr=()=>Math.min(devicePixelRatio,1.75);let maxS=dpr(),scale=maxS;   // 초당 24장 밑으로 떨어질 때 해상도를 낮춘다
const PX=()=>innerHeight*scale/Math.tan(cam.fov*Math.PI/360)*.95;function size(){const m=dpr();if(m!==maxS){scale=Math.max(Math.min(.75,m),scale*m/maxS);maxS=m}const w=innerWidth,h=innerHeight;R.setPixelRatio(scale);R.setSize(w,h,false);C.size(Math.floor(w*scale),Math.floor(h*scale));cam.aspect=w/h;cam.fov=w<h?74:60;cam.updateProjectionMatrix();for(const z of Object.values(Z))z.fx?.px(PX())}
addEventListener('resize',size);size();
// ---------- 숲 나무: 어느 구역에서나 보이므로 처음에 한 번 올리고 버리지 않는다. 해는 협곡과 같은 방향으로 고정한다
const TR=await (async()=>{const[A,L]=await Promise.all([loadTrees(''),bytes('treesites.json')]);U.bk.value=A.tex.bk;prog(3e6);for(const k in A.tex)await press(R,A.tex[k],PICK[k]);const T=makeTrees(A,U,JSON.parse(new TextDecoder().decode(L)).concat(TREES),{touch:-TREES.length,uniforms:{sd:{value:new THREE.Vector3(...W.zones.gorge.sun).normalize()}},mirror:2,cast:{R,center:new THREE.Vector3(265,30,-82),size:165,depth:140}});S.add(T.group);if(!q.has('nobc'))depthOnly(R,T.cast?.rt);
 for(const o of T.slots.flat())if(o)o.visible=true;await upload(R,C.scene,T.group,[],S,cam,()=>true);for(const t of A.trees)for(const g of t.geo){for(const a of [...Object.values(g.attributes),g.index])a.array=null}T.tick(null,cam,true);return T})();
const FL=makeFill(U,{value:TR.uniforms.lc.value});S.add(FL.group);FL.tick(cam,true);for(const o of FL.group.children)o.visible=true;await upload(R,C.scene,FL.group,[],S,cam,()=>true);   // 길 밖의 덤불과 풀(fill.js)
await upload(R,C.scene,sea,[],S,cam,()=>true);{const v=sea.visible;sea.visible=true;SEA.tick(0,cam);sea.visible=v}   // 바다 셰이더와 잔물결을 미리 준비한다
// ---------- 걷기
const pos=new THREE.Vector3(),K=new Set(),crv=new THREE.CatmullRomCurve3(W.tour.map(p=>new THREE.Vector3(...p)),true,'centripetal');crv.arcLengthDivisions=3000;const len=crv.getLength();
let yaw=0,pit=0,tour=skip&&!matchMedia('(prefers-reduced-motion:reduce)').matches,vx=0,vz=0,ph=0,dist=(+q.get('t')||0)*len;
const TZ=W.tour.length;
function put(k){const z=W.zones[k];cur=k;pos.set(...z.at);ph=0;yaw=z.yaw;pit=0;vx=vz=0}
// 바닥 높이. 지금 구역이 막혔으면 이어진 구역을 본다
function floor(x,z,y){const a=Z[cur].walk?.z(x,-z);if(a!=null&&Math.abs(a-y)<.8)return[a,cur];for(const p of W.portals){const o=p.a===cur?p.b:p.b===cur?p.a:0;if(!o||Math.hypot(p.p[0]-x,p.p[2]-z)>16)continue;const b=Z[o].state===2?Z[o].walk.z(x,-z):null;if(b!=null&&Math.abs(b-y)<.8)return[b,o];}return null}
// 걷는 이가 아직 받지 못한 구역 앞에서 막혔을 때만 기다리라고 알린다. 새나 바람이 바닥을 물을 때는 아니다
const held=(x,z,y)=>{for(const p of W.portals){const o=p.a===cur?p.b:p.b===cur?p.a:0;if(o&&Z[o].state<2&&Math.hypot(p.p[0]-x,p.p[2]-z)<16&&Math.abs(p.p[1]-y)<6)waiting=1.2}};
let waiting=0;
const stop=()=>{if(tour){tour=false;$('tour').setAttribute('aria-pressed','false')}};$('tour').setAttribute('aria-pressed',tour);
function land(){pos.copy(cam.position);pos.y-=1.65;if(!floor(pos.x,pos.z,pos.y)){let b=null,m=1e9;for(const p of W.tour){const d=Math.hypot(p[0]-pos.x,(p[1]-pos.y)*2,p[2]-pos.z);if(d<m&&floor(p[0],p[2],p[1])){m=d;b=p}}if(b)pos.set(...b)}}
function grab(){if(tour)land();stop()}
$('tour').onclick=()=>{if(tour){grab();return}tour=true;$('tour').setAttribute('aria-pressed','true');let m=1e9;for(let i=0;i<=1200;i++){const p=crv.getPointAt(i/1200),d=Math.hypot(p.x-pos.x,(p.y-pos.y)*2,p.z-pos.z);if(d<m){m=d;dist=i/1200*len}}};
$('go').innerHTML=Object.values(Z).map(z=>`<option value="${z.k}">${z.name}</option>`).join('');$('go').onchange=e=>{stop();put(e.target.value);e.target.blur()};
// 초점을 잃거나 탭을 숨기면 누르고 있던 것을 모두 놓는다. 맥은 Command 와 함께 누른 글쇠의 keyup 을 보내지 않는다
addEventListener('keydown',e=>{if(e.target.tagName==='SELECT'||document.body.classList.contains('pre'))return;if(/^(Key[WASD]|Arrow|Shift)/.test(e.code)&&!e.metaKey&&!e.ctrlKey&&!e.altKey){if(e.code.startsWith('Arrow'))e.preventDefault();if(!e.code.startsWith('Shift'))grab();K.add(e.code)}});addEventListener('keyup',e=>e.key==='Meta'?K.clear():K.delete(e.code));
{let id=null,X,Y;const c=R.domElement,off=e=>{if(e.pointerId===id)id=null},free=()=>{K.clear();id=null};c.onpointerdown=e=>{if(e.button||id!==null&&!e.isPrimary)return;id=e.pointerId;X=e.clientX;Y=e.clientY;grab();try{c.setPointerCapture(id)}catch(x){}};c.onpointermove=e=>{if(e.pointerId!==id)return;if(!e.buttons){id=null;return}const r=e.pointerType==='touch'?.0067:.0042;yaw+=(e.clientX-X)*r;pit=Math.max(-1.3,Math.min(1.4,pit+(e.clientY-Y)*r));X=e.clientX;Y=e.clientY};c.onpointerup=c.onpointercancel=c.onlostpointercapture=off;
 addEventListener('blur',free);addEventListener('focusin',e=>{if(e.target.tagName==='SELECT')K.clear()});document.addEventListener('visibilitychange',()=>{free();if(window.ready){last=performance.now();acc=fr=0}})}
// 화살표 단추: 누른 채 옆 단추로 미끄러뜨리면 방향이 바뀌고, 앞으로를 2초 넘게 누르면 달린다
{const pad=$('pad'),B=[...pad.querySelectorAll('button')];let id=null,on=null,h=0;const set=k=>{if(k===on)return;clearTimeout(h);if(on)K.delete(on);K.delete('ShiftLeft');on=k;if(k){K.add(k);if(k==='KeyW')h=setTimeout(()=>{if(on===k&&K.has(k))K.add('ShiftLeft')},2e3)}},
 at=e=>{let b=null,m=62;for(const q of B){const r=q.getBoundingClientRect(),d=Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2);if(d<m){m=d;b=q.dataset.k}}return b},off=e=>{if(!e||e.pointerId===id){id=null;set(null)}};
 pad.onpointerdown=e=>{if(e.button||id!==null||!e.target.closest('button'))return;e.preventDefault();id=e.pointerId;grab();set(at(e));try{pad.setPointerCapture(id)}catch(x){}};pad.onpointermove=e=>{if(e.pointerId===id)set(at(e))};pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=off;addEventListener('blur',()=>off());
 pad.oncontextmenu=e=>e.preventDefault();for(const b of B){const k=b.dataset.k;b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();grab();K.add(k)}};b.onkeyup=b.onblur=()=>{if(id===null)K.delete(k)}}
 addEventListener('keydown',e=>{if(/^(Key[WASD]|Arrow)/.test(e.code))document.body.classList.add('kb')});addEventListener('pointerdown',e=>{if(e.pointerType==='touch')document.body.classList.remove('kb')})}
// 손을 놓고 바라보기만 할 때는 단추들이 옅어진다. 무엇이든 건드리면 돌아온다
{const B=document.body.classList;let t=0;const wake=()=>{B.remove('idle');clearTimeout(t);t=setTimeout(()=>B.add('idle'),6000)};for(const n of['pointermove','pointerdown','focusin'])addEventListener(n,wake,{passive:true,capture:true});if(!q.has('shot'))wake()}
addEventListener('click',e=>{if(e.detail)e.target.closest?.('button')?.blur()});   // 마우스로 누른 단추에 초점이 남으면 다음 Space 가 그 단추를 또 누른다
if(!document.fullscreenEnabled)$('full').hidden=true;$('full').onclick=()=>{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{$('full').textContent='Full screen unavailable'})};
{const h=$('more'),b=$('menu'),dl=document.querySelector('#in dl').cloneNode(true),set=v=>{h.hidden=!v;b.setAttribute('aria-expanded',v)};$('help').prepend(dl);b.onclick=()=>set(h.hidden);addEventListener('keydown',e=>{if(e.key==='Escape'&&!h.hidden)set(false)});R.domElement.addEventListener('pointerdown',()=>set(false))}
$('perf').onclick=()=>{const s=$('st');s.hidden=!s.hidden;$('perf').setAttribute('aria-pressed',!s.hidden)};
// 자동 둘러보기가 어느 구역에 있는지: 가까운 구역 바닥을 따라간다
function follow(p){const f=floor(p.x,p.z,p.y);if(f&&f[1]!==cur)cur=f[1]}
let ACT=null,last=performance.now(),acc=0,fr=0,low=0,high=0,mt=0;const sv=new THREE.Vector3(),tmp=new THREE.Vector3();
// 한 장에서 예외가 나도 다음 장은 그린다. 서른 장을 잇달아 못 그리면 알린다
let slip=0,turn=0;function step(now){if(dead)return;if(shot||window.__hold)return frame(now);requestAnimationFrame(step);try{frame(now);slip=0}catch(e){if(!slip)console.error(e);if(++slip>30)die('Stopped while drawing the view.')}}
function frame(now){const dt=Math.max(0,Math.min(.08,(now-last)/1000))*(ACT?ACT.scale():1),raw=now-last;last=now;if(raw>0)beat.ms+=(Math.min(14,Math.max(4,raw*.25))-beat.ms)*.1;U.time.value+=dt;if(!ACT?.mods?.some(m=>m.wheel))U.wheel.value+=dt*.30;const ready=Z[cur].state===2;
 if(tour&&ready){dist=(dist+dt*1.6)%len;const p=crv.getPointAt(dist/len),a=crv.getPointAt((dist+7)%len/len);follow(p);const f=floor(p.x,p.z,p.y),y=(f?f[0]:p.y)+1.65;ph=ph&&Math.abs(ph-y)<2?ph+(y-ph)*(1-Math.exp(-dt*6)):y;cam.position.set(p.x,ph,p.z);
  const ty=Math.atan2(p.x-a.x,p.z-a.z);let d=((ty-yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;const k=shot?1:1-Math.exp(-dt*1.6);yaw+=d*k;pit+=(Math.max(-.35,Math.min(.25,(a.y-p.y)/9))-pit)*k}
 else if(ready){const f=(K.has('KeyW')||K.has('ArrowUp')?1:0)-(K.has('KeyS')||K.has('ArrowDown')?1:0),s=(K.has('KeyD')?1:0)-(K.has('KeyA')?1:0),sp=K.has('ShiftLeft')||K.has('ShiftRight')?3:1.6,k=1-Math.exp(-dt*7),L=Math.hypot(f,s)||1;turn+=(((K.has('ArrowLeft')?1:0)-(K.has('ArrowRight')?1:0))*1.7-turn)*k;yaw+=turn*dt;
  vx+=((-Math.sin(yaw)*f+Math.cos(yaw)*s)/L*sp-vx)*k;vz+=((-Math.cos(yaw)*f-Math.sin(yaw)*s)/L*sp-vz)*k;const mv=(x,z)=>{const g=floor(x,z,pos.y);if(g){pos.set(x,g[0],z);cur=g[1]}return g};
  const nx=pos.x+vx*dt,nz=pos.z+vz*dt;if(!mv(nx,nz)){held(nx,nz,pos.y);if(!mv(nx,pos.z))mv(pos.x,nz)}const y=pos.y+1.65;ph=ph&&Math.abs(ph-y)<2?ph+(y-ph)*(1-Math.exp(-dt*9)):y;cam.position.set(pos.x,ph,pos.z)}
 cam.rotation.set(pit,yaw,0);if(now-mt>200||shot){mt=now;manage(now)}   // 구역을 버리는 일은 ACT.tick 앞에서: 모듈이 버려진 그림자 그림을 한 프레임 더 그려 빈 텍스처가 다시 만들어지는 일을 막는다
 ACT?.tick(dt,U.time.value);show();TN.tick(dt,cur);
 // 빛: 해 높이, 지하 여부, 눈의 적응을 천천히 옮긴다
 const c=cam.position,snap=shot&&!window.__soft,dd=c.x<250?(c.x-200.75)*.8+(c.z+71.65)*.6:-((c.x-301.2)*.965+(c.z+47.48)*.262),dq=Math.max(0,Math.min(1,(dd+2.5)/10)),   // 돌문에서 굴 안으로 들어간 거리. 문 2.5 m 앞에서 7.5 m 안까지 걸쳐 안개와 밝기를 옮긴다
  dk=Z.cistern.fx&&(cur==='cistern'||(cur==='gorge'||cur==='ruins')&&near('cistern',c.x,c.z,c.y)<8)?dq*dq*(3-2*dq):cur==='cistern'?1:0,under=dk||cur==='cistern'?dk:cur==='ice'?1-Math.min(1,Math.max(0,(c.x-46)/16)):0,k1=snap?1:1-Math.exp(-dt*1.2);U.under.value+=(under-U.under.value)*k1;sv.set(...(cur==='cistern'?(c.x<250?W.zones.gorge:W.zones.ruins):Z[cur]).sun);if(cur==='forest'){const p=FR.p,w=Math.max(0,Math.min(1,(34-Math.hypot(p[0]-c.x,p[2]-c.z))/28));sv.lerp(tmp.set(...W.zones.ruins.sun),w*w*(3-2*w))}   // 숲길 끝 34 m 를 걷는 동안 해가 기운다. 문을 지나는 순간 하늘이 바뀌지 않는다
 U.sun.value.lerp(sv,snap?1:1-Math.exp(-dt*.25)).normalize();
 let e=1.12,ein=0;if(dk>0&&Z.cistern.fx){const sp=Z.cistern.fx.spot,f=tmp.set(0,0,-1).applyQuaternion(cam.quaternion),t=sv.set(sp.x,sp.y+1.6,sp.z).sub(c),D=t.length(),l=Math.max(0,f.dot(t)/D)**3/(1+(D/6)**2);e=3.6/(1+l*2.6);const ex=Math.min(1,near('cistern',c.x,c.z,c.y)/22);ein=1.3+(e-1.3)*ex;e=1.12}else if(cur==='ice')e=1.12+.35*under;U.undc.value.set(...(cur==='ice'?[.030,.105,.150]:[.012,.03,.036]));
 if(dk<1){e*=eye;if(snap||now-mt2>160){mt2=now;meter()}}
 if(ein)e+=(ein-e)*dk;C.ex.value+=(e-C.ex.value)*(snap?1:1-Math.exp(-dt*(e>C.ex.value?1.1:1.8)));   // 어둠에는 천천히, 밝은 데는 빨리 익는다
 VIS?.begin(cur,c,!window.__visoff);for(const z of Object.values(Z))z.fx?.tick(U.time.value,c,cur==='forest'&&z.k!==cur?.45:1);VIS?.end();
 TR.tick(U.time.value,cam);FL.tick(cam,TR.group.visible);if(!window.__norender)SEA.tick(U.time.value,cam);R.info.reset();if(!window.__norender)C.render();
 waiting=Math.max(0,waiting-dt);if(document.body.dataset.z!==cur)document.body.dataset.z=cur;{const w=$('wait'),t=Object.values(Z).some(z=>z.err>2&&z.state<2)?'Checking the connection':'Loading the next area';w.hidden=!(waiting||!ready);if(w.textContent!==t)w.textContent=t}
 acc+=raw;fr++;if(acc>900){const fps=fr*1000/acc;acc=fr=0;if(dpr()!==maxS)size();if(!q.has('fix')){if(fps<24){low++;high=0}else{low=0;fps>40?high++:high=0}if(low>1&&scale>.75){scale=Math.max(.75,scale*.85);low=0;size()}else if(high>6&&scale<maxS){scale=Math.min(maxS,scale*1.1);high=0;size()}}
  $('st').textContent=`${fps.toFixed(0)} frames per second\nResolution ${Math.round(innerWidth*scale)} × ${Math.round(innerHeight*scale)}\nTriangles ${(R.info.render.triangles/1e6).toFixed(2)} million (with reflections)\nDraw calls ${R.info.render.calls}${pressed()?`\nCompressed textures ${pressed()}`:""}\nAreas loaded ${Object.values(Z).filter(z=>z.state===2).map(z=>z.name).join(', ')}`;if($('go').value!==cur&&document.activeElement!==$('go'))$('go').value=cur}}
if(shot){tour=q.has('t');U.time.value=20}
put(cur);if(BACK?.p?.length===5){const v=BACK.p;pos.set(v[0],v[1],v[2]);yaw=v[3];pit=v[4]}if(q.has('p')){const v=q.get('p').split(',').map(Number);pos.set(v[0],v[2],-v[1]);yaw=v[3]||0;pit=v[4]||0}
if(q.has('t')){const p=crv.getPointAt(dist/len);let b='ice',m=1e9;for(const k in Z){await open(Z[k]);const h=Z[k].walk?.z(p.x,-p.z);if(h!=null&&Math.abs(h-p.y)<m){m=Math.abs(h-p.y);b=k}}cur=b;cam.position.copy(p)}else cam.position.set(pos.x,pos.y+1.65,pos.z);
for(let i=0;Z[cur].state!==2;i++){if(i>5)throw new Error('첫 구역을 받지 못함');if(i){say('Checking the connection');await new Promise(r=>setTimeout(r,Math.min(8e3,500*2**i)));say('')}await open(Z[cur])}if(shot)for(const k in Z)if(link(k,cur))await open(Z[k]);
again.get=()=>({z:cur,p:[pos.x,pos.y,pos.z,yaw,pit]});
window.__w={FL,flip,get act(){return ACT},TN,VIS,SEA,rest,set pit(v){pit=v},get yaw(){return yaw},get pit(){return pit},TR,S,Z,W,cam,pos,step,crv,len,K,get cur(){return cur},set cur(v){cur=v},open,set yaw(v){yaw=v},floor,manage,R,set tour(v){tour=v},get dist(){return dist}};
ACT=await makeAct({U,S,cam,Z,R,W,TR,q,shot,pos,FIELD,floor,grab,go:(k,p,y,t=0)=>{stop();K.clear();put(k);pos.set(...p);yaw=y;pit=t},rest:breathe,slowly,warm:(g,rush,off)=>shot?Promise.resolve():upload(R,C.scene,g,[],S,cam,rush,off),cur:()=>cur,tour:()=>tour,fov:()=>innerWidth<innerHeight?74:60});TN.tie(ACT);await ACT.load();
if(q.has('hold'))window.__hold=1;step(performance.now());if(R.getContext().isContextLost())die('Stopped: the graphics memory ran out.');window.ready=1;opened(()=>{stop();ACT.emit('start')},m=>ACT.mode(m));
// 동굴을 나서거나 원경이 열리는 순간 셰이더를 만들느라 멈칫하지 않게, 첫 화면 뒤에서 조금씩 준비한다
if(!shot)window.__warm=(async()=>{await FAR;for(const g of[rest,...Object.values(Z).map(z=>z.proxy)].filter(Boolean))await upload(R,C.scene,g,[],S,cam,()=>false).catch(e=>console.warn('원경 준비',e.message))})();
