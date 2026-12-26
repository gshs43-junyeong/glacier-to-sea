// 길에서 10~150 m 떨어진 곳을 채우는 식생: 덤불, 히스, 풀 무더기, 떠밀려 온 나무. 자리는 make_fill.py 가 정해 fill_data.js 에 적는다.
// 나무(TREES)는 tree.js 의 목록 뒤에 붙어 그리기 호출을 늘리지 않는다. 그림은 새로 올리지 않는다: 잎은 숲 나무의 잎 그림(lc)을 쓰고 풀잎과 나무토막은 형상이다.
// 어느 구역에 있든 같은 자리에 같은 것이 선다. 해와 하늘빛은 원경 땅(mats.js 의 ground)과 같은 식으로 자리의 x 에서 구한다
import * as THREE from 'three';
import {AIR} from './mats.js';
import {FIELD} from './act/field.js';
import {TREES,WOOD,LOW} from './fill_data.js';
import {makeStones} from './stones.js';
export {TREES};
const D1=22,D2=185,CELL=20,W=8;   // 자세한 형상과 가벼운 형상이 바뀌는 거리, 그만 그리는 거리, 묶음 칸 크기
const REACH=[D2,140,85];   // 덤불, 히스, 풀이 보이는 끝
const SUNX=`vec3 sunAt(float x){vec3 a=normalize(vec3(.78,.58,.34)),b=normalize(vec3(.80,.40,.30)),c=normalize(vec3(.93,.24,.12));return normalize(mix(mix(a,b,smoothstep(95.,125.,x)),c,smoothstep(290.,330.,x)));}
vec3 sunCol(float x){return mix(vec3(3.6,3.0,2.3),vec3(4.0,2.55,1.35),smoothstep(250.,340.,x));}`;
// ---------- 형상. ex = (순번 0~1, 흔들리는 정도, 가림, 풀잎이면 가운데 줄에서 벗어난 쪽)
const rand=g=>()=>(g=(g*16807)%2147483647)/2147483647;
function shape(kind,hi){const R=rand(77+kind*131),P=[],N=[],T=[],E=[],F=[],I=[],U=(a,b)=>a+(b-a)*R(),nz=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const full=[32,38,26][kind],low=[7,7,5][kind],n=hi?full:low;
 for(let k=0;k<n;k++){const az=k*2.39996+U(-.4,.4),ra=k<low?0:(k-low+1)/(full-low+1);   // ra 0 은 끝까지 남고, 1 에 가까울수록 먼저 줄어든다
  if(kind===2){const r0=U(.02,.15),el=U(.95,1.50)-(k%4===0?.28:0),L=U(.62,1.12),d=[Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el)],s=[-Math.sin(az),0,Math.cos(az)],b=P.length/3,o=[Math.cos(az)*r0,-.06,Math.sin(az)*r0];
   for(const[t,w]of[[0,.75],[.55,1],[1,0]]){const c=o.map((v,i)=>v+d[i]*L*t+(i===1?-.42*t*t*L*(1-Math.sin(el)*.55):Math.cos(i?az-Math.PI/2:az)*.38*t*t*L));for(const q of w?[-1,1]:[0]){P.push(...c);const m=nz([d[0]*.2+Math.cos(az)*.55,.9,Math.sin(az)*.55]);N.push(...m);T.push(t,-1);E.push(ra,t*t,.30+.70*t,q*w*.0115);F.push(...s)}}
   I.push(b,b+1,b+2,b+1,b+3,b+2,b+2,b+3,b+4);continue}
  // 잎가지 카드: 뿌리 가까이에서 바깥으로 벌어진다
  const top=!kind&&k%5===0,hh=kind?0:Math.sqrt((k*.618)%1),r0=kind?.10+.80*Math.sqrt((k*.618)%1):U(.08,.34)*(1.15-hh*.6),el=top?U(1.05,1.45):kind?U(1.35,1.62)-r0*U(.35,.95):U(.30,1.05),L=kind?U(.24,.36):U(.46,.66),w=L*(kind?1.0:1.05),y0=kind?.10-.24*r0*r0:-.05+hh*U(.35,.62);
  const d=[Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el)],a2=U(-.9,.9),s0=[-Math.sin(az),0,Math.cos(az)],u0=nz(cr(s0,d)),s=nz(s0.map((v,i)=>v*Math.cos(a2)+u0[i]*Math.sin(a2))),o=[Math.cos(az)*r0,y0,Math.sin(az)*r0];
  const c=kind?(k%3?2:3):(k%4===1?0:1),m=R()<.5,b=P.length/3;for(const[x,t]of[[-1,0],[1,0],[-1,1],[1,1]]){const p=o.map((v,i)=>v+d[i]*L*t+s[i]*w*.5*x-(i===1?.10*t*t*L:0));P.push(...p);N.push(...nz([p[0]*(kind?.7:1.1),p[1]*.8+(kind?.62:.25),p[2]*(kind?.7:1.1)]));T.push((c+((x*(m?-1:1)+1)*.5)*.992+.004)/4,.5+(1-t)*.496+.002);const h=Math.min(1,Math.max(0,p[1]/(kind?.6:.9))),q=Math.min(1,Math.hypot(p[0],p[2])/.7);E.push(ra,t*.8,(kind?.42:.22)+(kind?.40:.50)*h+(kind?.18:.28)*q,0);F.push(...o)}
  I.push(b,b+1,b+2,b+1,b+3,b+2)}
 const g=new THREE.InstancedBufferGeometry(),A=(k,v,s)=>g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(v),s));A('position',P,3);A('normal',N,3);A('uv',T,2);A('ex',E,4);A('ro',F,3);g.setIndex(I);return g}
const COM=`varying vec3 P,N;varying vec2 T;varying vec4 K;varying vec3 sd_,sc_;`;
const VS=(k,hi,D2=REACH[k])=>FIELD+SUNX+`attribute vec4 ex,iA,iB;attribute vec3 ro;uniform float time;${COM}
void main(){float d=distance(cameraPosition,iA.xyz),far=smoothstep(${(D1*.45).toFixed(1)},${(D1*.97).toFixed(1)},d),r=ex.x,k_=r>0.?1.-smoothstep(.55*(1.-r),.55*(1.-r)+.45,far):1.+${[.42,.40,.30][k]}*far;
 float en=1.-smoothstep(${(D2*.72).toFixed(1)}+iB.y*${(D2*.12).toFixed(1)},${(D2*.86).toFixed(1)}+iB.y*${(D2*.12).toFixed(1)},d),s=iA.w*en;float c=cos(iB.x),q=sin(iB.x);mat3 m=mat3(c,0.,-q,0.,1.,0.,q,0.,c);
${k===2?` vec3 p=position*(.55+.45*k_);p+=ro*ex.w*k_*max(1.+far*1.2,min(d,70.)*.00062/.0115/max(iA.w,.1));`:` vec3 p=mix(ro,position,k_);`}
 // 바닷바람과 산바람에 한쪽으로 쏠린 모양
 float h=max(p.y,0.);p=m*p*s;p.x-=smoothstep(320.,400.,iA.x)*.26*h*h*s;P=iA.xyz+p;N=m*normal;
 float f=ex.y*min(s,1.2);P.xz+=f*(vec2(sin(time*1.35+iA.x*.9+p.y*2.),cos(time*1.12+iA.z*.9+p.y*2.))*.030+vec2(sin(time*3.3+iA.x*5.+ex.x*9.),cos(time*2.9+iA.z*5.+ex.x*7.))*.010)*(1.+smoothstep(300.,390.,iA.x)*.8);
 if(gOn>.5){vec3 w=sway(P,8.);P+=w*f*.55/(1.+.4*length(w));}
 T=uv;sd_=sunAt(iA.x);sc_=sunCol(iA.x)*mix(.10,1.,iB.z);   // 땅과 나무의 그늘은 make_fill.py 가 자리마다 구웠다
 K=vec4(iB.y,ex.z*mix(.72,1.,fract(iB.w)),h,floor(iB.w)/15.);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
const LITE=`vec3 lite(vec3 a,vec3 n,vec3 V,float ao,float tl){float nl=dot(n,sd_),tr=pw4(max(dot(-V,sd_),0.));
 vec3 c=a*(sc_*mix(ao,1.,.25)*max(nl*.80+.12,0.)+(skyc(normalize(n+vec3(0.,.7,0.)))*(.55+.45*n.y)*1.15+vec3(.20,.16,.10)*(1.-n.y)*.9)*ao);
 return c+tl*a*vec3(1.10,1.22,.34)*sc_*(.08+.40*max(-nl,0.)+.55*tr)*mix(.4,1.,ao);}`;
const FS=k=>AIR+COM+LITE+`uniform sampler2D lc;
void main(){vec3 V=normalize(cameraPosition-P),n=normalize(N),a;float al=1.,ao=K.y;
${k===2?` float t=clamp(T.x,0.,1.),dry=smoothstep(.30,.95,K.x*.8+smoothstep(300.,392.,P.x)*.55);
 a=mix(mix(vec3(.040,.058,.016),vec3(.115,.150,.042),t),mix(vec3(.072,.064,.032),vec3(.245,.222,.128),t),dry);
 gl_FragColor=vec4(max(air(lite(a,n,V,ao,.55),P),0.),1.);`:` vec2 dx=dFdx(T),dy=dFdy(T);vec4 t=textureGrad(lc,T,dx,dy);float lv=log2(max(length(dx*vec2(2560.,1280.)),length(dy*vec2(2560.,1280.)))+1e-4),sf=clamp(.12+.21*lv,.08,.66);al=clamp((t.a*(1.+.35*sf)-.5)/max(fwidth(t.a),sf)+.5,0.,1.);
 vec3 gn=normalize(cross(dFdx(P),dFdy(P))+1e-12);al*=smoothstep(.05,.24,abs(dot(gn,V)));if(al<.08)discard;a=t.rgb*t.rgb;float l_=dot(a,vec3(.3,.6,.1));
${k?` // 히스와 눈향나무: 묵은 풀빛에 녹슨 빛과 시든 꽃빛이 자리마다 섞인다
 vec3 he=mix(vec3(.92,.98,.52),vec3(1.12,.90,.56),smoothstep(.30,.62,K.x));he=mix(he,vec3(1.20,.86,.70),smoothstep(.62,.85,K.x));a=mix(a*vec3(1.75,1.70,1.15),l_*he*2.5,smoothstep(.10,.42,K.z)*smoothstep(.10,.40,K.x)*.85)*(.75+.5*fract(K.x*7.3));
 float q=smoothstep(9.,40.,distance(cameraPosition,P));vec3 g=mix(vec3(.086,.074,.050),vec3(.080,.112,.024),K.w*.92);a=mix(a,g*(.88+.24*fract(K.x*7.3)),q*.88);ao=mix(ao,1.,q*.9);n=normalize(mix(n,vec3(0.,1.,0.),q*.75));   // 멀수록 땅(mats.js 의 ground)의 빛깔에 녹아 점으로 보이지 않는다`:` a*=mix(vec3(.72,.86,.74),vec3(1.22,1.12,.70),K.x);a=mix(a,l_*vec3(2.1,1.35,.42),smoothstep(.86,.97,K.x)*.7);`}
 gl_FragColor=vec4(max(air(lite(a,n,V,ao,${k?'.30':'.75'}),P),0.),al);`}}`;
// ---------- 떠밀려 온 나무: 물에 씻겨 껍질이 없고 희끗하다
function drift(){const P=[],N=[],T=[],I=[],K=[];for(const[x,y,z,g,L,r,seed]of WOOD){const R=rand(seed*7+3),U=(a,b)=>a+(b-a)*R(),limb=(o,d,l,r0,r1,bend,seg)=>{const b=P.length/3,sd=6;let c=[...o],v=[...d],id=R();for(let i=0;i<=seg;i++){const t=i/seg,rr=(r0+(r1-r0)*t)*(1+.18*Math.sin(t*9+id*20))*(i===seg?.45:1),s=[-v[2],0,v[0]],sl=Math.hypot(...s)||1;s.forEach((q,k)=>s[k]=q/sl);const u=[s[1]*v[2]-s[2]*v[1],s[2]*v[0]-s[0]*v[2],s[0]*v[1]-s[1]*v[0]];
   for(let j=0;j<sd;j++){const a=j/sd*6.2832,e=1+.22*Math.sin(j*2.1+id*30+t*3),n=s.map((q,k)=>q*Math.cos(a)+u[k]*Math.sin(a));P.push(...c.map((q,k)=>q+n[k]*rr*e));N.push(...n);T.push(j/sd*r0*6+id,t*l);K.push(id)}
   if(i<seg)for(let j=0;j<sd;j++){const p=b+i*sd+j,q=b+i*sd+(j+1)%sd;I.push(p,p+sd,q,q,p+sd,q+sd)}c=c.map((q,k)=>q+v[k]*l/seg);v=v.map((q,k)=>q+bend[k]/seg);const m=Math.hypot(...v);v=v.map(q=>q/m)}return b};
  const d=[Math.cos(g),U(-.02,.05),-Math.sin(g)],s=[-d[2],0,d[0]],c0=[x-d[0]*L*.5,y+r*.45,z-d[2]*L*.5];limb(c0,d,L,r,r*U(.35,.6),[s[0]*U(-.3,.3),U(-.05,.04),s[2]*U(-.3,.3)],7);
  for(let k=0,m=1+Math.floor(R()*4);k<m;k++){const t=U(.25,.9),q=R()<.5?-1:1,e=[0,1,2].map(i=>c0[i]+d[i]*L*t),v=[d[0]*.5+s[0]*q*.7,U(.15,.75),d[2]*.5+s[2]*q*.7],l=Math.hypot(...v);limb(e,v.map(a=>a/l),L*U(.10,.30),r*U(.28,.45),r*.10,[0,U(-.2,.4),0],3)}
  if(L>3)for(let k=0;k<5;k++){const a=k*1.257+U(-.3,.3),v=[-d[0]*.45+s[0]*Math.cos(a),Math.sin(a)*.9,-d[2]*.45+s[2]*Math.cos(a)],l=Math.hypot(...v);limb(c0,v.map(q=>q/l),U(.25,.55)*Math.min(1,r*6),r*.5,r*.08,[0,U(-.3,.3),0],2)}}
 const g=new THREE.BufferGeometry(),A=(k,v,s)=>g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(v),s));A('position',P,3);A('normal',N,3);A('uv',T,2);A('id',K,1);g.setIndex(I);return g}
const DV=SUNX+`attribute float id;${COM}void main(){P=position;N=normal;T=uv;sd_=sunAt(P.x);sc_=sunCol(P.x);K=vec4(id);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
const DF=AIR+COM+LITE+`uniform sampler2D sn;void main(){vec3 V=normalize(cameraPosition-P),n=normalize(N),g=texture2D(sn,T*vec2(5.,.35)).xyz,g2=texture2D(sn,T*vec2(1.3,.9)+K.x).xyz;float h=clamp(g.z*.7+g2.z*.5-.1,0.,1.);n=normalize(n+vec3(-n.z,.2,n.x)*(g.x-.5)*1.1);
 vec3 a=mix(vec3(.060,.048,.038),mix(vec3(.300,.262,.215),vec3(.245,.190,.135),K.x),h);gl_FragColor=vec4(max(air(lite(a,n,V,mix(.45,1.,n.y*.5+.5),0.),P),0.),1.);}`;
export function makeFill(U,lc){const G=new THREE.Group(),uni={...U,lc},b=atob(LOW),n=b.length/12,D=new Float32Array(n*W),k_=new Uint8Array(n),by=new Map(),v=new DataView(Uint8Array.from(b,c=>c.charCodeAt(0)).buffer);
 for(let i=0;i<n;i++){const o=i*12,x=v.getUint16(o,true)/100-40,y=v.getUint16(o+2,true)/500-20,z=v.getUint16(o+4,true)/100-170;D.set([x,y,z,v.getUint8(o+7)/255*3,v.getUint8(o+8)/255*6.2832,v.getUint8(o+9)/255,v.getUint8(o+10)/255,v.getUint8(o+11)/255],i*W);k_[i]=v.getUint8(o+6)&3;D[i*W+7]=(v.getUint8(o+6)>>2)+D[i*W+7]*.99;const c=Math.floor(x/CELL)+','+Math.floor(z/CELL);by.has(c)?by.get(c).push(i):by.set(c,[i])}
 const cells=[...by.values()].map(L=>{const l=[1e9,1e9,1e9],g=[-1e9,-1e9,-1e9];for(const i of L)for(let c=0;c<3;c++){l[c]=Math.min(l[c],D[i*W+c]);g[c]=Math.max(g[c],D[i*W+c])}const m=l.map((q,c)=>(q+g[c])/2);return{L:Uint16Array.from(L),s:new THREE.Sphere(new THREE.Vector3(...m),Math.hypot(g[0]-m[0],g[1]-m[1],g[2]-m[2])+1.8)}});
 const own=[],cnt=[0,0,0];for(const k of k_)cnt[k]++;
 const M=[0,1,2].map(k=>[1,0].map(hi=>{const g=shape(k,hi),B=new THREE.InstancedInterleavedBuffer(new Float32Array(cnt[k]*W),W);B.setUsage(THREE.DynamicDrawUsage);g.setAttribute('iA',new THREE.InterleavedBufferAttribute(B,4,0));g.setAttribute('iB',new THREE.InterleavedBufferAttribute(B,4,4));g.instanceCount=0;
  const m=new THREE.ShaderMaterial({uniforms:uni,side:THREE.DoubleSide,alphaToCoverage:k<2,vertexShader:VS(k,hi),fragmentShader:FS(k)}),o=new THREE.Mesh(g,m);own.push(g,m);o.frustumCulled=false;o.layers.set(1);o.renderOrder=.4;o.userData.mk='채움 '+k+hi;G.add(o);return{o,g,B,n:0,tri:g.index.count/3}}));
 const wood=new THREE.Mesh(drift(),new THREE.ShaderMaterial({uniforms:uni,vertexShader:DV,fragmentShader:DF}));wood.layers.set(1);wood.userData.mk='채움 나무';G.add(wood);own.push(wood.geometry,wood.material);const ST=makeStones(uni,SUNX);G.add(...ST.out);own.push(...ST.own);
 // 눈이 .4 m 넘게 옮기거나 조금 돌아설 때만 다시 고른다. 그동안 빈 자리가 보이지 않게 화면보다 넉넉히 잡는다
 const pc=new THREE.PerspectiveCamera(),fr=new THREE.Frustum(),pm=new THREE.Matrix4(),lp=new THREE.Vector3(1e9,0,0),d0=new THREE.Vector3(),d1=new THREE.Vector3(),st={n:0,tri:0};let lf=0;
 function tick(cam,on){G.visible=on;if(!on)return st;const c=cam.position;cam.getWorldDirection(d1);if(lp.distanceToSquared(c)<.16&&d1.dot(d0)>.9976&&lf===cam.fov*cam.aspect)return st;lp.copy(c);d0.copy(d1);lf=cam.fov*cam.aspect;
  pc.fov=Math.min(150,cam.fov+12);pc.aspect=cam.aspect*1.06;pc.near=.1;pc.far=D2+5;pc.updateProjectionMatrix();cam.updateMatrixWorld();fr.setFromProjectionMatrix(pm.multiplyMatrices(pc.projectionMatrix,cam.matrixWorldInverse));for(const p of M)for(const e of p)e.n=0;
  for(const e of cells)e.d=e.s.center.distanceToSquared(c);cells.sort((a,b)=>a.d-b.d);   // 가까운 칸부터 그려 뒤에 가린 잎을 셈하지 않는다
  for(const{L,s}of cells){if(!fr.intersectsSphere(s))continue;for(let i=0;i<L.length;i++){const a=L[i],o=a*W;const x=D[o]-c.x,y=D[o+1]-c.y,z=D[o+2]-c.z,d=x*x+y*y+z*z,R=REACH[k_[a]]*(.86+.12*D[o+5])+.6;if(d>R*R)continue;const hi=d<D1*D1;const e=M[k_[a]][hi?0:1],A=e.B.array;let t=e.n++*W;A[t]=D[o];A[t+1]=D[o+1];A[t+2]=D[o+2];A[t+3]=D[o+3];A[t+4]=D[o+4];A[t+5]=D[o+5];A[t+6]=D[o+6];A[t+7]=D[o+7]}}
  st.n=st.tri=0;for(const p of M)for(const e of p){e.o.visible=e.n>0;e.g.instanceCount=e.n;if(e.n){e.B.clearUpdateRanges();e.B.addUpdateRange(0,e.n*W);e.B.needsUpdate=true}st.n+=e.n;st.tri+=e.n*e.tri}wood.visible=c.x>300;ST.see(c);return st}
 return{group:G,tick,stats:st,own}}
