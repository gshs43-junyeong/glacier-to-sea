// 나무만 세운 시험 장면. 쿼리: set=row|forest|one&k=fir  p=x,y,z,yaw,pitch(three 좌표)  lod=0|1|2(강제)  sh=0(그림자 끔)  live=1(움직임)  bake=1(그림판 자료)
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import * as M from './mats.js';import {loadTrees,makeTrees,SHADOW,VIEWS,IW,IH,ICOL} from './tree.js';
const q=new URLSearchParams(location.search),{U}=M,R=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});document.body.prepend(R.domElement);R.info.autoReset=false;
const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.08,900);cam.rotation.order='YXZ';cam.layers.enable(1);
const TL=new THREE.TextureLoader();for(const[k,f]of[['rc','rock_c'],['rn','rock_n'],['sn','stone_n'],['wn','water_n']]){const t=await TL.loadAsync(f+'.webp');t.wrapS=t.wrapT=THREE.RepeatWrapping;U[k].value=t}
U.sun.value.set(.848,.424,.318).normalize();U.time.value=20;const scol={value:new THREE.Vector3(3.7,2.95,2.15)};
const t0=performance.now(),A=await loadTrees('',!q.has('bake'));console.log('나무 읽기 ms',Math.round(performance.now()-t0));
const hgt=(x,z)=>q.get('set')==='forest'?1.6*Math.sin(x*.045+1)*Math.cos(z*.052)+.5*Math.sin(x*.13+z*.09)-1.1:0;
// 자리: 줄 세우기, 숲, 한 그루
let g=7;const rnd=()=>(g=(g*16807)%2147483647)/2147483647,L=[],set=q.get('set')||'row';
if(set==='row')A.trees.forEach((t,i)=>L.push([t.name,(i-(A.trees.length-1)/2)*8.5,0,0,1,.7]));
if(set==='one')L.push([q.get('k')||'fir',0,0,0,1,+q.get('yaw')||0]);
if(set==='forest'){const w={fir:5,fir2:4,hemlock:6,cedar:4,spruce:4,maple:4,alder:4,oak:2,young:4,young2:4,vine:4,snag:1},b=Object.entries(w).flatMap(([k,n])=>Array(n).fill(k));for(let i=0;i<9000&&L.length<330;i++){const x=(rnd()-.5)*190,z=(rnd()-.5)*190,k=b[Math.floor(rnd()*b.length)],small=/young|vine/.test(k);if(Math.abs(z-6*Math.sin(x*.05))<(small?2.6:3.6)||L.some(t=>Math.hypot(t[1]-x,t[3]-z)<(small||/young|vine/.test(t[0])?2.5:4.6)))continue;const d=.75+.25*rnd();L.push([k,x,hgt(x,z)-.05,z,.72+.42*rnd(),rnd()*6.283,.30*d,.40*d,.55*d])}}
const lod={0:[1e4,1e4,1e6,1e6],1:[-2,-1,1e5,1e6],2:[-4,-3,-2,-1]}[q.get('lod')];
const on=q.get('sh')!=='0'&&!q.has('bake'),big={forest:215,row:120}[q.get('set')]||50;
const T=makeTrees(A,U,L,{lod,uniforms:{sd:U.sun,scol},cast:on&&{R,center:new THREE.Vector3(0,4,0),size:big,res:4096,depth:160}});S.add(T.group);window.__t={T,A,cam,R,L};
const sh=on?T.cast.uniforms:{};
if(q.has('bake')){window.__bake=bake;window.ready=1}else{
// 땅과 하늘
const gg=new THREE.PlaneGeometry(500,500,250,250);gg.rotateX(-Math.PI/2);{const a=gg.attributes.position;for(let i=0;i<a.count;i++)a.setY(i,hgt(a.getX(i),a.getZ(i)));gg.computeVertexNormals()}
const gm=new THREE.Mesh(gg,new THREE.ShaderMaterial({uniforms:{...U,sd:U.sun,scol,...sh},vertexShader:`varying vec3 P,N;void main(){P=position;N=normal;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,fragmentShader:M.AIR+(on?SHADOW:'float treeShadow(vec3 P){return 1.;}')+`varying vec3 P,N;uniform sampler2D rn,sn;uniform vec3 sd,scol;void main(){vec3 a=texture2D(rn,P.xz*.23).xyz,b=texture2D(sn,P.xz*1.1).xyz,c=texture2D(rn,P.xz*.037).xyz;vec3 n=normalize(N+vec3(a.x-.5,0.,a.y-.5)*.8+vec3(b.x-.5,0.,b.y-.5)*.6);vec3 k=mix(mix(vec3(.042,.032,.020),vec3(.115,.085,.050),b.z),mix(vec3(.022,.036,.010),vec3(.085,.105,.028),a.z*.6+b.z*.5),smoothstep(.42,.60,c.z*.7+a.z*.3));
 vec3 r=k*(scol*max(dot(n,sd),0.)*treeShadow(P+N*.05)+vec3(.30,.38,.50)*mix(.6,1.1,b.z));gl_FragColor=vec4(air(r,P),1.);}`}));gm.visible=q.get('gr')!=='0';S.add(gm);
const sky=new THREE.Mesh(new THREE.SphereGeometry(700,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:U,vertexShader:`varying vec3 D;void main(){D=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,fragmentShader:M.SKY+`varying vec3 D;void main(){vec3 d=normalize(D);gl_FragColor=vec4(skyc(d)+vec3(1.,.78,.5)*smoothstep(.99975,.9999,dot(d,sun))*40.,1.);}`}));sky.frustumCulled=false;sky.renderOrder=-1;S.add(sky);
const C=new EffectComposer(R,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4}));C.addPass(new RenderPass(S,cam));C.addPass(new UnrealBloomPass(new THREE.Vector2(4,4),.22,.7,1.15));
C.addPass(new ShaderPass({uniforms:{tDiffuse:{value:null},ex:{value:+q.get('ex')||1.25}},vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`varying vec2 u;uniform sampler2D tDiffuse;uniform float ex;vec3 aces(vec3 v){v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
void main(){vec2 d=u-.5;vec3 c=texture2D(tDiffuse,u).rgb*ex*(1.-dot(d,d)*.75);c=aces(c);gl_FragColor=vec4(mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)),1.);}`}));
const v=(q.get('p')||'0,1.65,30,0,0.1').split(',').map(Number);cam.position.set(...v);cam.rotation.set(v[4]||0,v[3]||0,0);
const size=()=>{const s=q.has('live')?Math.min(devicePixelRatio,1.5):1;R.setPixelRatio(s);R.setSize(innerWidth,innerHeight,false);C.setPixelRatio(s);C.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.fov=+q.get('fov')||60;cam.updateProjectionMatrix()};size();addEventListener('resize',size);
const step=()=>{R.info.reset();const s=T.tick(q.has('live')?U.time.value:null,cam);C.render();document.getElementById('s').textContent=q.has('live')?`가까움 ${s.near} 중간 ${s.mid} 그림판 ${s.far}\n나무 삼각형 ${s.tri} 호출 ${s.calls}`:'';return s};window.__t.step=step;step();window.ready=1;
if(q.has('live')){const K={};onkeydown=e=>K[e.code]=1;onkeyup=e=>K[e.code]=0;onpointermove=e=>{if(e.buttons){cam.rotation.y+=e.movementX*.004;cam.rotation.x+=e.movementY*.004}};let l=performance.now();const f=t=>{const d=Math.min(.05,(t-l)/1000);l=t;U.time.value+=d;const s=(K.ShiftLeft?14:3)*d,a=cam.rotation.y,m=(K.KeyW?1:0)-(K.KeyS?1:0),r=(K.KeyD?1:0)-(K.KeyA?1:0);cam.position.x+=(-Math.sin(a)*m+Math.cos(a)*r)*s;cam.position.z+=(-Math.cos(a)*m-Math.sin(a)*r)*s;cam.position.y=hgt(cam.position.x,cam.position.z)+(v[1]-hgt(v[0],v[2]));step();requestAnimationFrame(f)};requestAnimationFrame(f)}}
// 그림판: 나무 k 를 방향 v 에서 네 배로 찍어 줄인다. 색(곱한 알파)과 법선·가림·깊이를 돌려준다
function bake(k,v){const SS=4,w=IW*SS,h=IH*SS,t=A.trees[k],th=v/VIEWS*Math.PI*2,d=new THREE.Vector3(Math.cos(th),0,Math.sin(th)),r=new THREE.Vector3(Math.sin(th),0,-Math.cos(th));const rt=bake.rt??=new THREE.WebGLRenderTarget(w,h,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
 const c=new THREE.OrthographicCamera(-t.hw,t.hw,t.h,-.1,0,200),s=new THREE.Scene(),o=T.slots[k][0].geometry;const B=o.userData.B;B.array.set([0,0,0,1,0,.5,k,0,1,1,1]);B.clearUpdateRanges();B.needsUpdate=true;o.instanceCount=1;U.time.value=0;c.position.copy(d).multiplyScalar(60);c.lookAt(0,0,0);c.updateMatrixWorld();c.updateProjectionMatrix();c.layers.enableAll();
 const out=[];for(const p of[1,2]){const m=T.mat(t,0,p);m.uniforms.cr.value.copy(r);m.uniforms.cd.value.copy(d);m.alphaToCoverage=false;const e=new THREE.Mesh(o,m);e.frustumCulled=false;s.clear();s.add(e);R.setRenderTarget(rt);R.setClearColor(0,0);R.clear();R.render(s,c);const x=new Uint8Array(w*h*4);R.readRenderTargetPixels(rt,0,0,w,h,x);m.dispose();out.push(x)}R.setRenderTarget(null);
 const a=new Uint8Array(IW*IH*8);   // 위 행부터
 for(let j=0;j<IH;j++)for(let i=0;i<IW;i++){const u=[0,0,0,0,0,0,0];let n=0;for(let y=0;y<SS;y++)for(let x=0;x<SS;x++){const z=(((IH-1-j)*SS+y)*w+i*SS+x)*4;if(out[0][z+3]<128)continue;n++;for(let f=0;f<3;f++)u[f]+=out[0][z+f];for(let f=0;f<4;f++)u[3+f]+=out[1][z+f]}const z=(j*IW+i)*8;if(n)for(let f=0;f<7;f++)a[z+f]=u[f]/n+.5;a[z+7]=n*255/(SS*SS)}
 let b='';for(let i=0;i<a.length;i+=8192)b+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(b)}
