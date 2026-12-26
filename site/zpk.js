// 구역 꾸러미 읽기: PNG 바이트를 직접 풀어 형상으로 되돌린다 (zpk.py 와 짝). 풀기는 Worker 에서 하고, 안 되면 메인 스레드에서 한다
import * as THREE from 'three';
import {press} from './bc7.js';
// ---------- 받기. 응답이 멎으면 브라우저는 끝없이 기다리므로 1초마다 세다가, 받는 것 가운데 어느 것에도 한 바이트도 오지 않은 지 30초가 되면 끊는다.
// 하나라도 오고 있으면 회선은 살아 있는 것이라 줄을 선 나머지도 끊지 않는다. 시계 대신 세는 까닭: 셰이더를 만드느라 멈췄거나 컴퓨터가 잠들었던 동안은 세지 않는다
const live=new Set();let clock=0;const word=()=>{for(const e of live)e.n=0};
function guard(stop){const e={n:0,stop};live.add(e);clock||=setInterval(()=>{for(const e of live)if(++e.n>=(window.__quiet||30)){live.delete(e);e.stop()}if(!live.size){clearInterval(clock);clock=0}},1000);return()=>live.delete(e)}
const cut=url=>Object.assign(new Error(url+' 받기가 멎음'),{cut:true});
async function pull(url,onBytes){const c=new AbortController();let off=false;const end=guard(()=>{off=true;c.abort()});
  try{const r=await fetch(url,{signal:c.signal});word();if(!r.ok)throw Object.assign(new Error(url+' '+r.status),{gone:r.status>=400&&r.status<500&&r.status!==408&&r.status!==429});
    const rd=r.body.getReader(),p=[];for(;;){const{done,value}=await rd.read();if(done)return p;p.push(value);word();onBytes?.(value.length)}}
  catch(e){throw off?cut(url):e}finally{end()}}
// 끊기거나 멎으면 1, 2, 4, 8초 간격으로 다시 받는다. 그물이 돌아오면 바로 받는다. 없는 파일이면 바로 그만둔다. net.wait 는 다시 받기를 기다리는 것이 있는지 첫 화면에 알리는 곳(main.js)
export const net={wait:null};let late=0;
async function retry(f,onBytes,tries=4){let top=0;for(let i=0;;i++){let n=0;try{return await f(k=>{n+=k;if(n>top){onBytes?.(n-top);top=n}})}catch(e){if(i>=tries||e.gone)throw e;console.warn(e.message,'다시 받는다');net.wait?.(++late);
  await new Promise(r=>{const go=()=>{clearTimeout(t);removeEventListener('online',go);r()},t=setTimeout(go,1e3*2**i);addEventListener('online',go)});net.wait?.(--late)}}}
export async function bytes(url,onBytes,tries){const p=await retry(k=>pull(url,k),onBytes,tries);let n=0;for(const c of p)n+=c.length;const o=new Uint8Array(n);n=0;for(const c of p){o.set(c,n);n+=c.length}return o}
export const blob=async url=>new Blob(await retry(k=>pull(url,k)),{type:/\.png$/.test(url)?'image/png':/\.webp$/.test(url)?'image/webp':''});
// <img> 로 푸는 그림. 주소를 바로 물리면 멎은 것을 알 수 없어 먼저 받아서 넘긴다
export async function image(url){const u=URL.createObjectURL(await blob(url));const L=new THREE.TextureLoader();try{return await L.loadAsync(u).catch(()=>L.loadAsync(url))}finally{URL.revokeObjectURL(u)}}   // blob: 그림을 막는 곳에서는 주소로 바로 읽는다
// 꾸러미 바이트 -> 배열 묶음. 글자 그대로 Worker 로 보내므로 바깥 이름(three 포함)을 쓰지 않는다
async function decode(b){
  const v=new DataView(b.buffer,b.byteOffset,b.length),ds=new DecompressionStream('deflate'),wr=ds.writable.getWriter(),no=()=>{};let i=8,w=0,h=0;
  while(i<b.length){const n=v.getUint32(i),t=String.fromCharCode(...b.subarray(i+4,i+8));if(t==='IHDR'){w=v.getUint32(i+8);h=v.getUint32(i+12)}if(t==='IDAT')wr.write(b.subarray(i+8,i+8+n)).catch(no);i+=12+n}
  wr.close().catch(no);
  // 크기를 알고 있으므로 한 번만 잡아 채우고, 줄 머리 바이트는 제자리에서 밀어 없앤다
  const s=w*3,D=new Uint8Array((s+1)*h),rd=ds.readable.getReader();let at=0;for(;;){const{done,value}=await rd.read();if(done)break;D.set(value,at);at+=value.length}
  if(!h||at!==D.length)throw new Error('꾸러미 길이가 맞지 않음');
  for(let y=0;y<h;y++)D.copyWithin(y*s,y*(s+1)+1,(y+1)*(s+1));
  const L=new DataView(D.buffer).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(D.subarray(4,4+L))),B=D.subarray(4+L);
  // 바이트 면 -> 차분 누적. k: 성분 수
  const undelta=([o],n,k,out)=>{for(let c=0;c<k;c++){let a=0;const b=o+c*n*4;for(let i=0;i<n;i++){const z=(B[b+i]|B[b+n+i]<<8|B[b+2*n+i]<<16|B[b+3*n+i]<<24)>>>0;a+=(z>>>1)^-(z&1);out[i*k+c]=a}}return out};
  const planes=([o],n,k,out,pad=k)=>{for(let c=0;c<k;c++)for(let i=0;i<n;i++)out[i*pad+c]=B[o+c*n+i];return out};
  const move=[],keep=a=>{move.push(a.buffer);return a};
  const meshes=H.meshes.map(m=>{const n=m.nv,P=m.parts,q=undelta(P.pos,n,3,new Uint16Array(n*3)),p=new Float32Array(n*3),A={};
    for(let i=0;i<n;i++)for(let c=0;c<3;c++)p[i*3+c]=m.lo[c]+q[i*3+c]*m.s[c];
    // 경계구: three 의 computeBoundingSphere 와 같은 계산
    const l=[1/0,1/0,1/0],g=[-1/0,-1/0,-1/0];for(let i=0;i<n;i++)for(let c=0;c<3;c++){const x=p[i*3+c];if(x<l[c])l[c]=x;if(x>g[c])g[c]=x}
    const C=n?l.map((x,c)=>(x+g[c])*.5):[0,0,0];let r=0;for(let i=0;i<n;i++){const x=C[0]-p[i*3],y=C[1]-p[i*3+1],z=C[2]-p[i*3+2];r=Math.max(r,x*x+y*y+z*z)}
    A.position=[keep(p),3,false];A.normal=[keep(new Int8Array(planes(P.nor,n,3,new Uint8Array(n*4),4).buffer)),4,true];
    if(P.uv)A.uv=[keep(undelta(P.uv,n,2,new Uint16Array(n*2))),2,true];
    if(P.col)A.col=[keep(planes(P.col,n,4,new Uint8Array(n*4))),4,true];
    if(P.lit)A.lit=[keep(planes(P.lit,n,1,new Uint8Array(n*4),4)),4,true];
    if(P.irr)A.irr=[keep(planes(P.irr,n,3,new Uint8Array(n*4),4)),4,true];
    return{name:m.name,mat:m.mat,A,idx:keep(undelta(P.idx,m.ni,1,n<65536?new Uint16Array(m.ni):new Uint32Array(m.ni))),bs:[...C,Math.sqrt(r)]}});
  // 해 그림자: 세로 줄마다 차분한 16비트 깊이
  if(H.shadow){const s=H.shadow,n=s.w*s.h,o=s.at[0],d=keep(new Uint8Array(n*2));for(let y=0;y<s.h;y++){let a=0;const r=y*s.w;for(let x=0;x<s.w;x++){const i=r+x,z=B[o+i]|B[o+n+i]<<8|B[o+2*n+i]<<16;a+=(z>>>1)^-(z&1);d[i*2]=a&255;d[i*2+1]=a>>8}}s.data=d}
  let walk=null;if(H.walk){const w=H.walk,n=w.nx*w.ny,o=w.at[0];walk=keep(new Uint16Array(n));for(let i=0;i<n;i++)walk[i]=B[o+i]|B[o+n+i]<<8}
  return{H,meshes,walk,move}}
// ---------- Worker: 필요할 때 만들고, 1초 놀면 닫아 메모리를 돌려준다. 못 띄우면 네 번까지 다시 해 본다(기계가 바빠 한 번 늦은 탓에 그 뒤로 계속 메인 스레드에서 300 ms 씩 풀던 일이 있었다)
let box=null,seq=0,idle=0,fails=0;const jobs=new Map();
function hire(){return box??=new Promise(ok=>{let w=null,u='';const dead=()=>{clearTimeout(idle);w?.terminate();ok(null);box=++fails<4?null:Promise.resolve(null);for(const j of jobs.values())j[1](new Error('Worker 멈춤'));jobs.clear()};
  try{u=URL.createObjectURL(new Blob([`const decode=${decode};const C=new Map(),pull=async(id,s,priority)=>{const c=new AbortController();C.set(id,c);try{const r=await fetch(s,{priority,signal:c.signal});if(!r.ok)throw new Error(s+' '+r.status);const rd=r.body.getReader(),p=[];for(;;){const{done,value}=await rd.read();if(done)break;p.push(value);postMessage([id,null,null,value.length])}postMessage([id,null,null,0]);return p}finally{C.delete(id)}};const got=async(id,s)=>{if(s instanceof Uint8Array)return s;if(s instanceof Blob)return new Uint8Array(await s.arrayBuffer());const p=await pull(id,s,'high');let n=0;for(const c of p)n+=c.length;const o=new Uint8Array(n);n=0;for(const c of p){o.set(c,n);n+=c.length}return o};onmessage=async({data:[id,s,hold]})=>{if(!s)return C.get(id)?.abort();try{if(hold)return postMessage([id,new Blob(await pull(id,s,'low'))]);const r=await decode(await got(id,s)),m=r.move;delete r.move;postMessage([id,r],m)}catch(e){postMessage([id,null,String(e)])}};postMessage(0)`],{type:'text/javascript'}));w=new Worker(u)}catch(e){return dead()}
  const t=setTimeout(dead,8000);w.onerror=e=>{e.preventDefault?.();clearTimeout(t);dead()};
  w.onmessage=({data:m})=>{if(!m){clearTimeout(t);URL.revokeObjectURL(u);fails=0;return ok(w)}const j=jobs.get(m[0]);if(m[3]!=null){word();m[3]?j?.[2]?.(m[3]):j?.[3]?.();return}jobs.delete(m[0]);m[1]?j?.[0](m[1]):j?.[1](new Error(m[2]));clearTimeout(idle);idle=setTimeout(()=>{if(!jobs.size&&box){box=null;w.terminate()}},1000)}})}
const ask=(w,s,onBytes,hold)=>new Promise((ok,no)=>{const id=++seq,end=typeof s==='string'?guard(()=>{jobs.delete(id);w.postMessage([id]);no(cut(s))}):()=>{};jobs.set(id,[r=>{end();ok(r)},e=>{end();no(e)},onBytes,end]);w.postMessage([id,s,hold],s.buffer?[s.buffer]:[])});   // 다 받고 푸는 동안(end)은 멎었는지 세지 않는다
// 받기와 풀기를 모두 Worker 에서 한다. 12 MB 를 이어 붙이고 넘기는 일이 메인 스레드를 20~35 ms 붙잡았다. 한 파일판(__url)은 자료가 문서 안에 있어 여기서 꺼내 Blob 째 넘긴다
const inside=()=>!!window.__url;
let raw=false;
async function unpack(url,onBytes){let n=0,have=await ahead.get(url)?.catch(()=>null);ahead.delete(url);if(!have&&inside())have=await(await fetch(url)).blob();const w=await hire()||await hire();
  if(w)try{if(have){onBytes?.(n=have.size);
      if(!raw)try{return await ask(w,have)}catch(e){raw=true}
      return await ask(await hire()||w,new Uint8Array(await have.arrayBuffer()))}   // 사파리: 파일로 연 문서(출처가 null)가 넘긴 Blob 을 Worker 가 읽지 못한다. 한 번 겪으면 그 뒤로는 바이트로 바꿔 넘긴다
    return await ask(w,new URL(url,document.baseURI).href,k=>{n+=k;onBytes?.(k)})}catch(e){if(e.cut)throw e;console.warn(url,e.message,'메인 스레드에서 다시 푼다')}
  return decode(await bytes(url,n?null:onBytes,0))}
// 미리 받기: 이어진 구역의 꾸러미를 한가할 때 하나씩 받아 Blob 으로 쥐고 있는다(브라우저가 필요하면 디스크로 내린다). 문 앞에서 기다리는 일을 없앤다
const ahead=new Map();export const reserve={has:u=>ahead.has(u),drop(keep){for(const u of ahead.keys())if(!keep(u))ahead.delete(u)},
  async get(url){if(inside())return;const w=await hire();if(!w)return;const p=ask(w,new URL(url,document.baseURI).href,null,true);ahead.set(url,p);try{await p}catch(e){ahead.delete(url);throw e}}};
// tries: 못 받았을 때 여기서 다시 받을 번수. 구역은 main.js 가 스스로 다시 열므로 0 을 준다
export async function load(url,onBytes,tries){
  const{H,meshes:M,walk:q}=await retry(k=>unpack(url,k),onBytes,tries);
  const meshes=M.map(({name,mat,A,idx,bs})=>{const g=new THREE.BufferGeometry();for(const k in A)g.setAttribute(k,new THREE.BufferAttribute(...A[k]));
    g.setIndex(new THREE.BufferAttribute(idx,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(bs[0],bs[1],bs[2]),bs[3]);return{name,mat,geo:g}});
  if(/p_gorge/.test(url))(await import('./lip.js')).farLip(meshes);   // 원경에도 폭포 턱을 세운다
  let walk=null;if(q){const w=H.walk;
    // 세계 좌표 (x, y=남) 에서 바닥 높이. 막힌 곳은 null
    const at=(i,j)=>i<0||j<0||i>=w.nx||j>=w.ny?0:q[i*w.ny+j];
    walk={z(x,y){const a=(x-w.x0)/w.st,b=(y-w.y0)/w.st,i=Math.floor(a),j=Math.floor(b),c=at(Math.round(a),Math.round(b));if(!c)return null;const u=a-i,v=b-j,s=(i,j)=>at(i,j)||c;
      return w.z0+((s(i,j)*(1-u)+s(i+1,j)*u)*(1-v)+(s(i,j+1)*(1-u)+s(i+1,j+1)*u)*v-1)*.01}}}
  return{meshes,walk,info:H}}
// 구운 빛 그림: 메인 스레드 밖에서 푼다. 뒤집기를 지원하지 않는 브라우저면 null
export async function bitmap(url){let ok=false;const f=await blob(url);try{const b=await createImageBitmap(f,{get imageOrientation(){ok=true;return'flipY'},premultiplyAlpha:'none',colorSpaceConversion:'none'});if(!ok)return b.close(),null;
  const t=new THREE.Texture(b);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t}catch(e){return null}}
// ---------- GPU 로 올리기
const list=g=>{const L=[];g.traverse(o=>{if(o.isMesh||o.isPoints||o.isLine)L.push(o)});return L},parts=g=>[...Object.values(g.attributes),...(g.index?[g.index]:[])];
function free(){this.array=null}
// 올라간 뒤에는 CPU 쪽 배열을 놓아준다. 이 뒤로 배열을 읽는 코드가 있으면 안 된다
export function lean(g,own=[]){for(const o of list(g)){const e=o.geometry;e.boundingSphere||e.computeBoundingSphere();for(const a of parts(e))a.onUpload(free)}
  for(const t of own)if(t.isDataTexture)t.onUpdate=()=>{t.image.data=null};else if(t.image?.close)t.onUpdate=()=>t.image.close()}
const frame=()=>new Promise(r=>{const t=setTimeout(r,120);requestAnimationFrame(()=>{clearTimeout(t);r()})});
// 한 화면에 여는 일에 쓸 시간(ms). 화면이 느린 기기에서는 main.js 가 한 장의 4분의 1까지 늘린다. 늘 4 로 두면 초당 10장일 때 문 앞에 닿도록 다 열리지 않는다
export const beat={ms:4};
// 한 화면에 ms 만큼만 일하게 하는 숨 고르기. rush() 가 참이면(그 구역을 기다리는 중) 쉬지 않는다
export const pace=(rush,ms=()=>beat.ms)=>{let t=performance.now();return async()=>{if(rush()||performance.now()-t<ms())return;await frame();t=performance.now()}};
// yield 마다 숨을 고르며 제너레이터를 끝까지 돌린다. run 은 같은 일을 쉬지 않고 한다
export const slowly=async(g,rest)=>{for(;;){const r=g.next();if(r.done)return r.value;await rest()}},run=g=>{for(;;){const r=g.next();if(r.done)return r.value}};
// three 가 화면을 되읽을 때마다 묻는 값 하나는 GPU 쪽의 답을 기다려야 한다(그동안 올리던 것이 다 끝날 때까지 멈춘다). 여기서 쓰는 형식(반정밀·단정밀 실수)에서는 답이 쓰이지 않으므로 묻지 않는다.
// 셰이더 오류 글도 시험할 때만 묻는다
export function quiet(R,test){const g=R.getContext(),f=g.getParameter.bind(g);g.getParameter=p=>p===g.IMPLEMENTATION_COLOR_READ_TYPE?g.FLOAT:f(p);R.debug.checkShaderErrors=test}
// 큰 그림은 줄 띠로 잘라 올린다. three 의 copyTextureToTexture 는 띠마다 GPU 의 답을 기다려 쓰지 않는다
const FORM=g=>({[THREE.DepthFormat]:g.DEPTH_COMPONENT,[THREE.RGBAFormat]:g.RGBA,[THREE.RedFormat]:g.RED}),TYPE=g=>({[THREE.UnsignedByteType]:g.UNSIGNED_BYTE,[THREE.UnsignedShortType]:g.UNSIGNED_SHORT});
async function strips(R,t,cap,rest,off){const g=R.getContext(),I=t.image,w=I.width,h=I.height,d=t.isDataTexture?I.data:null,f=FORM(g)[t.format],y=TYPE(g)[t.type],row=d?d.length/h:0,size=d?d.byteLength:w*h*4,up=t.onUpdate;
  if(!f||!y||size<=cap||t.flipY||t.isDataArrayTexture||t.isCubeTexture||!d&&!(self.ImageBitmap&&I instanceof ImageBitmap)){await rest();if(!off())R.initTexture(t);return}
  const n=Math.max(1,Math.floor(cap/(size/h)));t.onUpdate=null;t.source.dataReady=false;R.initTexture(t);const id=R.properties.get(t).__webglTexture;
  for(let a=0;a<h;a+=n){await frame();if(R.properties.get(t).__webglTexture!==id)return;const k=Math.min(n,h-a);R.state.activeTexture(g.TEXTURE0);R.state.bindTexture(g.TEXTURE_2D,id);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);g.pixelStorei(g.UNPACK_ALIGNMENT,t.unpackAlignment);
    if(d)g.texSubImage2D(g.TEXTURE_2D,0,0,a,w,k,f,y,d,a*row);else{const b=await createImageBitmap(I,0,a,w,k,{premultiplyAlpha:'none',colorSpaceConversion:'none'});if(R.properties.get(t).__webglTexture!==id)return b.close();R.state.activeTexture(g.TEXTURE0);R.state.bindTexture(g.TEXTURE_2D,id);g.texSubImage2D(g.TEXTURE_2D,0,0,a,w,k,f,y,b);b.close()}}
  if(t.generateMipmaps){R.state.bindTexture(g.TEXTURE_2D,id);g.generateMipmap(g.TEXTURE_2D)}R.state.unbindTexture();t.source.dataReady=true;if(up){t.onUpdate=up;up(t)}else if(d)I.data=null}
// 셰이더가 다 될 때까지 기다린다. three 의 compileAsync 는 기다리는 동안 재질이 버려지면 오류를 내고 영영 끝나지 않는다
async function compiled(R,g,cam,S){const M=[...R.compile(g,cam,S)],ok=R.extensions.get('KHR_parallel_shader_compile');for(let i=0;i<600;i++){await new Promise(r=>setTimeout(r,ok&&i?16:10));if(M.every(m=>{const p=R.properties.get(m).currentProgram;return!p||p.isReady()}))return}}
// 보이기 전에 한 프레임에 cap 바이트, 약 4 ms(beat), 새 재질 하나까지만 올린다. 실제 화면과 같은 형식의 4x4 화면에 삼각형 하나씩 그려 버퍼·셰이더·파이프라인을 미리 준비한다. rush() 가 참이면(그 구역을 기다리는 중) 나누지 않는다
// 여러 곳에서 한꺼번에 부르면 차례대로 한다(rush 면 바로)
let line=Promise.resolve();
export function upload(R,like,g,own,S,cam,rush,off=()=>false,cap=3e6){const go=()=>off()||send(R,like,g,own,S,cam,rush,cap,off);if(rush())return go();const p=line.then(go);line=p.catch(()=>{});return p}
// off() 가 참이 되면(그 사이 구역이 버려졌으면) 그만둔다. 계속 그리면 버린 그림자 그림이 빈 채로 다시 만들어져 12 MB 씩 샌다
async function send(R,like,g,own,S,cam,rush,cap,off){
  const rest=async()=>rush()||await frame(),rt=like.clone();rt.depthTexture=null;rt.setSize(4,4);const on=f=>{const o=R.getRenderTarget();R.setRenderTarget(rt);try{return f()}finally{R.setRenderTarget(o)}};
  try{await on(()=>compiled(R,g,cam,S));   // 셰이더는 그릴 화면의 색 공간에 따라 달라지므로 같은 형식의 화면을 걸고 컴파일한다
    if(off())return;const T=new Set(own.filter(t=>t.isTexture));for(const o of list(g))for(const v of Object.values(o.material.uniforms||{})){const t=v?.value;if(t?.isTexture&&!t.isRenderTargetTexture&&!t.isDepthTexture&&t.image&&t.image.data!==null&&t.version>0&&R.properties.get(t).__version!==t.version)T.add(t)}   // 재질만 쥐고 있는 그림도 함께
    for(const t of T)if(off())return;else{rush()?R.initTexture(t):await strips(R,t,cap,rest,off);if(t.userData.bc)await press(R,t,{...t.userData.bc,rush,stop:off})}
    const sc=new THREE.Scene(),c=new THREE.PerspectiveCamera(),seen=new Set();c.layers.enableAll();let n=0,t0=0,nm=0;
    for(const o of list(g)){if(off())break;if(o!==g&&!o.parent||o.userData.sub)continue;let k=0;for(const a of parts(o.geometry))if(!seen.has(a)){seen.add(a);k+=a.array?.byteLength||0}
      const m=!seen.has(o.material);seen.add(o.material);const w=beat.ms/4;if(!t0||m&&nm+1>w||n&&n+k>cap*w||performance.now()-t0>beat.ms){await rest();if(off())break;n=nm=0;t0=performance.now()}n+=k;if(m)nm++;
      const e=o.geometry,s=[o.visible,o.frustumCulled,o.onBeforeRender,e.drawRange.count];o.visible=true;o.frustumCulled=false;o.onBeforeRender=()=>{};e.drawRange.count=3;sc.children=[o];
      try{on(()=>R.render(sc,c))}finally{[o.visible,o.frustumCulled,o.onBeforeRender,e.drawRange.count]=s}}
    sc.children=[]}finally{rt.dispose()}}
