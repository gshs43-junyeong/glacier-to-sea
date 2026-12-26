// 같은 재질의 붙박이 조각(땅, 바위, 돌, 나무, 원경)을 한 번에 그린다(WEBGL_multi_draw). 조각마다 따로 고르고 거르므로 그리는 삼각형과 순서는 그대로고 호출만 준다. 확장이 없으면 아무것도 하지 않는다.
// 조각 물체는 제자리에 남는다: visible 과 layers 를 바꾸는 코드(real.js 의 원근 바꾸기, vis.js 의 가림 표)는 그대로 쓰면 되고, 여기서 그릴 때마다 그 값을 읽는다. 다만 조각을 옮기거나 재질을 갈아 끼우면 안 된다.
import * as THREE from 'three';
const ALL=new Set(),none=new THREE.Sphere(new THREE.Vector3(),-Infinity),fr=new THREE.Frustum(),pm=new THREE.Matrix4(),sp=new THREE.Sphere(),v=new THREE.Vector3(),one=new THREE.Matrix4();
const TY=g=>new Map([[Float32Array,g.FLOAT],[Int8Array,g.BYTE],[Uint8Array,g.UNSIGNED_BYTE],[Int16Array,g.SHORT],[Uint16Array,g.UNSIGNED_SHORT]]);
let ext=null,now=null,live=true;   // now = 지금 그릴 묶음의 범위들. 바로 다음 drawElements 가 이것을 쓴다
export function setup(R,S,on=true){const gl=R.getContext();if(!on||!(ext=gl.getExtension('WEBGL_multi_draw')))return;
 const draw=gl.drawElements.bind(gl);gl.drawElements=(m,n,t,o)=>{const l=now;now=null;l?ext.multiDrawElementsWEBGL(m,l.count,0,t,l.start,0,l.n):draw(m,n,t,o)};
 // three 가 보이는 것을 고르기 직전. 반사처럼 그리는 도중에 다른 눈으로 또 그릴 수 있어 고른 것을 눈마다 따로 둔다
 S.onBeforeRender=(r,s,cam)=>{if(!ALL.size||!live){for(const b of ALL)b.visible=false;return}pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fr.setFromProjectionMatrix(pm,r.coordinateSystem);
  for(const b of ALL){let up=true;for(let p=b.parent;p;p=p.parent)if(!p.visible){up=false;break}b.visible=up&&pick(b,cam)>0}}}
// 시험용: 끄면 조각을 예전처럼 따로 그린다(multicheck.js 가 두 그림을 견준다)
export function flip(on){live=on;for(const b of ALL)for(const p of b.userData.parts)on?p.o.boundingSphere=none:delete p.o.boundingSphere;return ALL.size}
function pick(b,cam){const C=b.userData.parts;let l=b.userData.by.get(cam);if(!l)b.userData.by.set(cam,l={n:0,tris:0,on:[],start:new Int32Array(C.length),count:new Int32Array(C.length)});const L=l.on;L.length=0;
 for(let i=0;i<C.length;i++){const c=C[i],o=c.o;if(!o.visible||!o.layers.test(cam.layers)||o.frustumCulled&&!fr.intersectsSphere(o.geometry.boundingSphere))continue;c.z=v.copy(o.geometry.boundingSphere.center).applyMatrix4(pm).z;L.push(c)}
 L.sort((a,b)=>a.z-b.z||a.o.id-b.o.id);l.n=L.length;l.tris=0;for(let i=0;i<L.length;i++){l.start[i]=L[i].start;l.count[i]=L[i].count;l.tris+=L[i].count}return l.n}
// g 안의 조각을 묶는다. lean 과 VIS.warm 뒤, 올리기 앞에 부른다. pick(o) 가 참인 것만 묶는다. yield 마다 쉴 수 있고 한 번에 cap 바이트쯤 올린다
export function* bundle(R,g,ok=()=>true,cap=3e6){if(!ext)return;const gl=R.getContext(),T=TY(gl),B=new Map();g.updateMatrixWorld(true);
 g.traverse(o=>{const e=o.geometry,m=o.material;if(!o.isMesh||o.isInstancedMesh||e.isInstancedBufferGeometry||!e.index?.array||Array.isArray(m)||m.transparent||o.children.length||o.userData.sub||!ok(o)||!o.matrixWorld.equals(one)||o.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender||Object.keys(e.morphAttributes).length||e.drawRange.start||e.drawRange.count!==Infinity)return;
  let k=o.parent.id+' '+m.id+' '+o.renderOrder;for(const n of Object.keys(e.attributes).sort()){const a=e.attributes[n];if(!a.array||a.isInterleavedBufferAttribute||a.isInstancedBufferAttribute||!T.has(a.array.constructor))return;k+=n+a.itemSize+a.normalized+T.get(a.array.constructor)}(B.get(k)||B.set(k,[]).get(k)).push(o)});
 let sent=0;const buf=(tg,size)=>{const b=gl.createBuffer();put(tg,b,()=>gl.bufferData(tg,size,gl.STATIC_DRAW));return b},
  put=(tg,b,f)=>{const a=gl.getParameter(gl.VERTEX_ARRAY_BINDING);gl.bindVertexArray(null);gl.bindBuffer(tg,b);f();gl.bindBuffer(tg,null);gl.bindVertexArray(a)};   // three 가 걸어 둔 VAO 의 번호표를 건드리지 않는다
 for(const L of B.values()){if(L.length<2)continue;let nv=0,ni=0;const P=L.map(o=>{const e=o.geometry,p={o,base:nv,start:ni,count:e.index.count,z:0};nv+=e.attributes.position.count;ni+=e.index.count;return p}),big=nv>65535,E=big?4:2,e0=L[0].geometry,ge=new THREE.BufferGeometry(),A={},made=[];
  for(const n in e0.attributes){const a=e0.attributes[n],bp=a.array.BYTES_PER_ELEMENT,b=buf(gl.ARRAY_BUFFER,nv*a.itemSize*bp);made.push(b);const s=A[n]=new THREE.GLBufferAttribute(b,T.get(a.array.constructor),a.itemSize,bp,nv);s.normalized=a.normalized;ge.setAttribute(n,s)}
  const ib=buf(gl.ELEMENT_ARRAY_BUFFER,ni*E),ix=new THREE.GLBufferAttribute(ib,big?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,1,E,ni);made.push(ib);ge.index=ix;
  for(const p of P){const e=p.o.geometry;for(const n in A){const a=e.attributes[n],w=a.array,s=A[n],at=p.base*s.itemSize*s.elementSize;put(gl.ARRAY_BUFFER,s.buffer,()=>gl.bufferSubData(gl.ARRAY_BUFFER,at,w));sent+=w.byteLength;a.array=null;if(sent>cap){sent=0;yield}}
   const q=e.index.array,N=new(big?Uint32Array:Uint16Array)(q.length);for(let i=0;i<q.length;i++)N[i]=q[i]+p.base;put(gl.ELEMENT_ARRAY_BUFFER,ib,()=>gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,p.start*E,N));e.index.array=null;sent+=N.byteLength;
   e.boundingSphere||e.computeBoundingSphere();if(sent>cap)sent=0;yield}
  // 조각은 함께 쓰는 버퍼의 제 몫만 가리키게 하고, three 의 거르기에서는 늘 빠지게 한다(따로 그리면 그대로 그려진다)
  for(const p of P){const e=p.o.geometry;for(const n in A)e.attributes[n]=A[n];e.index=ix;e.setDrawRange(p.start,p.count);if(live)p.o.boundingSphere=none;p.o.userData.sub=1;p.start*=E}
  ge.boundingSphere=new THREE.Sphere();ge.addEventListener('dispose',()=>{ALL.delete(b);for(const x of made)gl.deleteBuffer(x)});
  const b=new THREE.Mesh(ge,L[0].material);b.renderOrder=L[0].renderOrder;b.frustumCulled=false;b.layers.mask=-1;b.userData={bundle:L[0].userData.mk||L[0].userData.k||'원경',parts:P,by:new WeakMap()};
  b.onBeforeRender=(r,s,cam)=>{const l=b.userData.by.get(cam);if(l){now=l;ge.drawRange.count=l.tris}};b.onAfterRender=()=>{now=null;ge.drawRange.count=Infinity};L[0].parent.add(b);ALL.add(b)}}
