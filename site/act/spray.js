// 물보라: 터져 나온 물 한 바탕을 한 번에 그린다. 판 하나가 물안개 한 겹(종류 0), 굵은 물줄기(1), 물방울(2)이다
// 자리와 빠르기는 처음에 한 번 적어 두고 날아가는 것은 모두 셰이더가 셈하므로 tick 이 없다. 셈은 (떠난 자리, 빠르기, 공기 저항, 바람)의 닫힌 식
// 안개의 결은 협곡 폭포(fall.js SPRAYP)처럼 판이 아니라 공기에 붙어 있다. 이웃한 판들이 한 무늬를 나눠 읽어 한 장의 막이 바람에 끌려 찢기는 것으로 보인다
import * as THREE from 'three';
import {FIELD} from './field.js';
import {AIR} from '../mats.js';
import {maps} from '../fall.js';
let MP=null;const V=`attribute vec4 p,v,s;varying vec2 T;varying vec3 P;varying vec4 C,R,A,Fg;uniform vec4 bo;uniform vec3 wi,cA,sD,sC;   // p 떠난 자리, 떠나는 때  v 빠르기, 종류  s 크기, 수명, 씨앗, 되풀이하는 사이(0 = 한 번)  bo 터진 시각, 땅 높이, 솟는 몫, 솎는 몫
void main(){T=position.xy;float K=v.w,t=tF-bo.x-p.w,l;gl_Position=vec4(2.,2.,2.,1.);if(t<0.||s.z>bo.w)return;if(s.w>0.)t=mod(t,s.w);l=t/s.y;if(l>1.)return;bool mi=K<.5,dr=K>1.5;
 float k=mi?1.25:dr?.12+.5*s.z*s.z:.10,ds=distance(cameraPosition,p.xyz);vec3 w=wi*(mi?.45+.10*v.y+.5*s.z:.10),g=vec3(0.,mi?.12:-9.8,0.),a=w+g/k,u0=v.xyz*bo.z-a,u=a+u0*exp(-k*t),c=p.xyz+a*t+u0*(1.-exp(-k*t))/k;
 vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),D=normalize(c-cameraPosition);float al,sp=length(u),r=s.x;vec2 sc;
 if(mi){c+=vec3(sin(t*1.3+s.z*40.),.6*sin(t*1.7+s.z*23.),cos(t*1.1+s.z*31.))*.16*min(t,2.)+gust(c)*1.2*min(t,1.);
  // 솟을 때는 좁고 짙다. 위에서 느려지며 벌어지고 바람 쪽으로 눕는다
  r*=.34+1.55*l*(1.6-.6*l);al=smoothstep(0.,.05,l)*pow(1.-l,1.25)*mix(1.35,.75,smoothstep(0.,.35,l))*smoothstep(1.2,10.,ds);vec3 ax=mix(u,wi*2.+vec3(0.,.25,0.),smoothstep(.1,.6,l));vec2 y=vec2(dot(ax,X),dot(ax,Y));float m=length(y);y/=max(m,.02);sc=mix(vec2(1.05),vec2(1.38,.80),smoothstep(.2,1.,m));vec3 x=X*y.x+Y*y.y;Y=Y*y.x-X*y.y;X=x;if(al<.07)return;}
 else{vec2 y=vec2(dot(u,X),dot(u,Y));float m=length(y),mn=ds*.0015;y/=max(m,.02);vec3 x=Y*y.x-X*y.y;Y=X*y.x+Y*y.y;X=x;
  // 멀면 한 화소보다 가늘어지지 않게 하고 그만큼 옅게
  if(dr){float q=max(r,mn);al=.95*pow(r/q,.8)*smoothstep(0.,.03,l)*smoothstep(1.,.8,l);sc=vec2(1.,1.+min(m*.0105/q,3.2));al*=pow(sc.y,-.35);r=q;}
  else{al=smoothstep(0.,.06,l)*smoothstep(1.,.55,l);sc=vec2(max(1.+1.2*l,mn*3./r),min((.13+.036*m)/r,5.));}al*=smoothstep(bo.y-.02,bo.y+.10,c.y)*smoothstep(.5,1.4,ds);if(al<.02)return;}
 P=c+(X*position.x*sc.x+Y*position.y*sc.y)*r;float f=max(dot(D,sD),0.),f4=f*f*f*f;
 // 해를 등지면 두꺼운 데는 하늘빛 그늘이고 얇은 데는 볕이 비쳐 금빛이 된다
 C=vec4(cA+sC*(mi?.045+.07*f4:.09+.13*f4),l);R=vec4(sC*(mi?vec3(1.,.95,.80)*(.18+.36*f4):vec3(1.,.97,.92)*(.16+.30*f4)),t);A=vec4(al,s.z,K,ds);vec3 f0=air(vec3(0.),P);Fg=vec4(f0,(1.-exp(-distance(P,cameraPosition)*mix(.0032,.010,under)))*mix(1.,.35,under));   // 뒤의 값은 air() 가 섞는 몫과 같은 식
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
F=`precision highp float;uniform sampler2D fo,ft;uniform vec4 bo;uniform vec3 wi,og;uniform float tF;varying vec2 T;varying vec3 P;varying vec4 C,R,A,Fg;
void main(){float r=dot(T,T),l=C.w,a,e;if(A.z<.5){if(r>.80)discard;float ev=max(1.-sqrt(r)*1.12,0.);ev*=ev*(3.-2.*ev);   // 결을 읽기 전에 0 이 되므로 판의 가장자리는 드러날 수 없다
  float tt=tF-bo.x;vec2 h=normalize(vec2(-(og.z-cameraPosition.z),og.x-cameraPosition.x)+1e-4),q=vec2(dot(P.xz-og.xz,h)-dot(wi.xz,h)*tt*.55,P.y-og.y-2.6*(1.-exp(-tt*.8))-tt*.25);vec4 t=texture2D(fo,q*vec2(.105,.135)+A.y*vec2(.06,.05)),t2=texture2D(fo,q*vec2(.27,.36)+(t.ba-.5)*.30+A.y*vec2(.13,.21)),t3=texture2D(fo,q*vec2(.80,.95)+(t2.ba-.5)*.25);
  float n=t.b*.42+t2.b*.30+t2.a*.12+t3.a*.16,th=.32+.27*l;a=ev*smoothstep(th,th+.32,n+.20*ev-.05)*A.x;e=1.-smoothstep(.04,.50,a);a*=(.78+.12*smoothstep(12.,20.,A.w))*smoothstep(bo.y,bo.y+.35,P.y);e=clamp(e*e*.75+smoothstep(.66,.34,n)*.70+(t3.b-.5)*.6,0.,1.);}   // 성긴 결일수록 볕이 비친다. 결은 판끼리 나눠 쓰므로 겹쳐도 명암이 남는다
 else if(A.z<1.5){ // 굵은 물줄기: 머리는 뭉툭하고, 날아가며 올이 갈라지고 끊겨 방울이 된다
  float y=T.y*.5+.5,wd=mix(.22,.72,smoothstep(0.,.8,y))*smoothstep(1.,.60,y),x=abs(T.x+.26*sin(T.y*2.6+A.y*40.+R.w*5.)*(1.-.6*y));vec4 t=texture2D(ft,vec2(T.x*.10+A.y*7.3,-T.y*.085+A.y*3.7));float n=t.g*.7+t.r*.5+y*.10;a=smoothstep(wd,0.,x+(t.b-.5)*.6)*smoothstep(0.,.3,y)*smoothstep(.20+.60*l,.52+.50*l,n)*(1.-T.x*T.x)*A.x*mix(.55,.90,smoothstep(3.,12.,A.w));e=smoothstep(.35,1.1,n);}
 else{if(r>1.)discard;a=(1.-r)*(1.-.35*r)*A.x;e=fract(A.y*91.7);}
 if(a<.006)discard;gl_FragColor=vec4(mix(C.rgb,R.rgb,e)*(1.-Fg.a)+Fg.rgb,min(a,.94));}`;
// list: [자리[3], 때, 빠르기[3], 종류, 크기, 수명, 씨앗, 사이].  앞의 keep 개는 되풀이하는 것(터진 뒤에도 남는다)
export function spray(act,list,{ground=-99,wind=[0,0,0],amb=[.3,.3,.3],sun=[0,1,0],sunc=[0,0,0],og=[0,0,0],keep=0,order=6}){if(!MP)MP=maps();const n=list.length,a=new Float32Array(n*12);list.forEach((q,i)=>a.set([...q[0],q[1],...q[2],q[3],q[4],q[5],q[6],q[7]||0],i*12));
 const g=new THREE.InstancedBufferGeometry(),b=new THREE.InstancedInterleavedBuffer(a,12);g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);['p','v','s'].forEach((k,i)=>g.setAttribute(k,new THREE.InterleavedBufferAttribute(b,4,i*4)));g.instanceCount=n;
 const V3=a=>new THREE.Vector3(...a),u={...act.U,fo:{value:MP[1]},ft:{value:MP[0]},bo:{value:new THREE.Vector4(1e6,ground,1,2)},wi:{value:V3(wind)},cA:{value:V3(amb)},sD:{value:V3(sun)},sC:{value:V3(sunc)},og:{value:V3(og)}},m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:FIELD+AIR+V,fragmentShader:F}));
 m.frustumCulled=false;m.renderOrder=order;m.layers.set(1);m.visible=false;
 return{mesh:m,u,
  // 터뜨린다. still 이면 남는 것만 켠다
  go(still){u.bo.value.set(act.t-(still?20:0),ground,act.calm?.62:1,act.calm?.45:2);g.instanceCount=still?keep:n;m.visible=g.instanceCount>0},rest(){g.instanceCount=keep;m.visible=keep>0}}}
// 뿜어 나가는 물의 몸통. 방울만으로는 흩어진 막대로 보이므로, 구멍에서 떨어지는 자리까지 이어진 물줄기를 깔고 그 가장자리가 찢겨 방울이 되게 한다
// 떠난 때 te 가 같은 물은 한 덩이로 난다. 물이 약해지면 te 가 큰 쪽부터 짧고 가늘어져 저절로 구멍 쪽으로 오그라든다. o = {G 구멍, A 나는 쪽, y0, l 못 가운데까지, ground}
const JV=`varying vec4 J;varying vec2 M;varying vec3 P;varying float D_;uniform vec4 bo,jA;uniform vec3 jG;
void main(){float u=position.x-.5,sh=position.z,ag=position.y*1.12,te=tF-bo.x-.08-ag,k=clamp(1.-te/3.5,0.,1.),pu=sin(te*8.3+sh*2.)*.5+sin(te*13.7+1.)*.35;
 float h=.24+.27*k+.05*pu,vy=sqrt(19.6*h)*bo.z,dy=jG.y-bo.y,T=(vy+sqrt(vy*vy+19.6*dy))/9.8,R=jA.z*(.62+.36*k)*bo.z+.22*pu,w=R/T,wd=(.17+.40*ag)*(.5+.5*k);
 vec3 A=vec3(jA.x,0.,jA.y),S=vec3(-jA.y,0.,jA.x),c=jG+A*(.30+w*ag)+(sh>.5?vec3(0.,.85,0.):S)*(u*2.*wd)+S*((.16*sin(te*6.1)+.08*sin(te*15.))*ag);c.y+=vy*ag-4.9*ag*ag+(sh>.5?0.:(.25-u*u)*(.10+.42*ag));
 J=vec4(u,ag,te,sh);M=vec2(u*2.*wd,ag/T);P=c;D_=distance(cameraPosition,c);gl_Position=projectionMatrix*viewMatrix*vec4(c,1.);}`,
JF=`precision highp float;uniform sampler2D fo,ft;uniform vec4 bo;uniform vec3 cA,sC,sD;varying vec4 J;varying vec2 M;varying vec3 P;varying float D_;
void main(){float te=J.z,ag=J.y;if(te<0.||te>3.3)discard;float q=smoothstep(0.,.07,te)*smoothstep(3.3,2.3,te),z=smoothstep(.05,.75,ag);
 vec4 a=texture2D(ft,vec2(M.x*.55+J.w*.37+te*.13,te*1.15)),b=texture2D(ft,vec2(M.x*1.25+.4-te*.09,te*2.3+J.w*.4)),n=texture2D(fo,vec2(M.x*.6+J.w*.3,te*.9-ag*.35));
 float cv=a.r*.62+b.r*.34+b.g*.28+(n.b-.5)*.7,eu=.5-abs(J.x)+(n.a-.5)*.22*z,eg=1.-smoothstep(0.,.10+.26*z,eu),th=mix(-.25,.34,z)+eg*(.35+.6*z)+(1.-q)*.75,al=smoothstep(th-.05,th+.40,cv)*q*smoothstep(1.02,.88,M.y+(n.b-.5)*.10)*smoothstep(bo.y,bo.y+.10,P.y)*smoothstep(.25,.9,D_);
 if(al<.01)discard;float hv=clamp(cv-th*.6,0.,1.),nx=(a.a-.5)*1.2+(b.a-.5)*.8;vec3 c=cA*(.55+1.5*hv+nx*.9)+sC*max(.035+.115*hv*hv+nx*.10,.012);c*=mix(vec3(.72,.92,1.),vec3(1.),hv);
 gl_FragColor=vec4(max(air(c,P),0.),min(al*.88,1.));}`;
export function jet(act,u,o){const g=new THREE.BufferGeometry(),p=[],x=[],X=8,Y=30;for(let k=0;k<2;k++){const b=p.length/3;for(let i=0;i<=Y;i++)for(let j=0;j<=X;j++)p.push(j/X,i/Y,1-k);for(let i=0;i<Y;i++)for(let j=0;j<X;j++){const a=b+i*(X+1)+j;x.push(a,a+1,a+X+2,a,a+X+2,a+X+1)}}
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(x);const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{...u,jG:{value:new THREE.Vector3(o.G[0],o.y0,o.G[2])},jA:{value:new THREE.Vector4(o.A[0],o.A[1],o.l,0)}},transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:FIELD+JV,fragmentShader:FIELD+AIR+JF}));m.frustumCulled=false;m.renderOrder=5;m.layers.set(1);return m}
// 씨앗 있는 난수. 물보라의 모양은 늘 같다
export const rng=s=>()=>{s=(s*16807)%2147483647;return s/2147483647};
