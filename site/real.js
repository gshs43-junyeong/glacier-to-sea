// 실사 구역의 재질: 구운 하늘빛(정점), 해 그림자 한 장, 젖은 바위, 물 반사, 폭포, 물보라와 무지개, 식물
import * as THREE from 'three';
import {BODY} from './act/field.js';
import {planting,ears} from './verge.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {SKY,AIR} from './mats.js';
import {SWASH,SURF,SKYFULL} from './sea.js';
import {iceMats} from './ice.js';
import {woodAir,FLOOR,ROCKN,STONEN,MOSSN,MOSSB,HOLLOW0,HOLLOW,splinters} from './wood.js';
import {CLIFF,STEEP,TURFG} from './cliff.js';
import {FIELD} from './act/field.js';
import {tread,STEPS} from './steps.js';
import {MEADOW} from './meadow.js';
import {corner} from './corner.js';
import {lip} from './lip.js';
import {foot} from './foot.js';
import {stack} from './stack.js';
import {rims} from './lime.js';
import {scree} from './scree.js';
import {COLUMN,COLFN} from './column.js';
import {leafF,leafV,leafId} from './leaf.js';
import {prep} from './act/ruinsgeo.js';
import {hAt} from './act/gorge.js';
import {brooks,stamp,brookV,brookF} from './brook.js';
import {bow} from './bow.js';   // 협곡의 무지개
import {iceFall} from './icefall.js';   // 얼음동굴의 폭포
import {splash,spatter,make as makeFall,small as smallFall,fallGeo,flow,waterP,maps,BOIL,WET,WETSH} from './fall.js';   // 협곡의 폭포, 못, 물보라
// 못에 번지는 너울. fI=(떨어진 자리 x,z, 시각, 높이)
const SWELL_=`uniform vec4 fI,fL,fM,fG,fH;
float swell(vec2 p,out vec2 g){g=vec2(0.);float t=tF-fI.z;if(fI.w<.002||t<0.||t>7.)return 0.;vec2 e=p-fI.xy;float r=length(e),f=r-2.3*t,v=fI.w*exp(-(f+1.1)*(f+1.1)*.30)*exp(-t*.42)/sqrt(.6+r*.6)*smoothstep(0.,.25,t);g=-e/max(r,.05)*v*2.9*sin(f*2.9);return v*cos(f*2.9);}
`;
// 매달린 돌종의 그림자: 해 쪽으로 쏜 선이 여섯모 판과 들보에 닿는지 본다. bM=(가로축, 세로축, 법선, 중심 | 켜짐)  bL=(들보 끝, 굵기),(들보 방향x길이)
const BELLSH=`uniform mat4 bM;uniform vec4 bL[2];
float bellSh(vec3 P){vec3 e=P-bM[3].xyz;if(bM[3].w<.5||dot(e,e)>260.)return 1.;float t=-dot(e,bM[2].xyz)/dot(sd,bM[2].xyz),s=1.;
 if(t>.32){vec3 q=e+sd*t;vec2 a=abs(vec2(dot(q,bM[0].xyz),dot(q,bM[1].xyz)));s=smoothstep(-.015-.011*t,.015+.011*t,max(a.y,a.y*.5+a.x*.866)-bM[0].w);}
 vec3 w=P-bL[0].xyz,B=bL[1].xyz;float bb=dot(B,B),bd=dot(B,sd),k=clamp((dot(w,B)-bd*dot(w,sd))/max(bb-bd*bd,.01),0.,1.);vec3 c=w-B*k;float u=-dot(c,sd);if(u>.4)s*=smoothstep(-.02-.010*u,.02+.010*u,length(c+sd*u)-bL[0].w);return s;}
`;
const LINEZ=['ice','gorge','ruins'];
let rfT=-1;   // 마지막으로 못의 반사를 그린 때
// 제너레이터다: 형상을 만드는 긴 일 사이사이에 yield 하고, main.js 가 그때마다 화면을 쉬게 한다(zpk.js 의 slowly)
// 유적의 그림자 지도. 유적 들머리의 땅 한 조각은 숲 구역의 것이라, 경계 가까이에서는 이것을 함께 읽어 아치의 그림자가 경계선에서 끊기지 않는다
// 빈 그림자 지도: 유적이 아직 올라오지 않았을 때 숲의 땅이 읽는다. 자리를 비워 두면(null) 그래픽 장치가 땅 그리기를 통째로 버려 길이 사라진다
const NOSH=new THREE.DataTexture(new Uint16Array([0]),1,1,THREE.DepthFormat,THREE.UnsignedShortType);NOSH.internalFormat='DEPTH_COMPONENT16';NOSH.compareFunction=THREE.GreaterEqualCompare;NOSH.needsUpdate=true;
const RSH={sh2:{value:NOSH},u2:{value:new THREE.Vector3()},v2:{value:new THREE.Vector3()},c2:{value:new THREE.Vector3()},d2:{value:new THREE.Vector3()},p2:{value:new THREE.Vector4(1,1,0,1)},o2:{value:0}};
export function* make(p,base,plants,lm=[],tour=null){
 if(p.info.zone==='ruins')yield* prep(p);   // 새로 세운 물길의 해 그림자를 찍고 풀과 바닥을 손본다
 const CO=tour&&(p.info.zone||'gorge')==='gorge'?yield* corner(p,tour):null;   // 모퉁이 벽을 잇는 기둥. 그림자 그림을 올리기 전에 만든다
 const FT=tour&&p.info.zone==='ice'?yield* foot(p,tour,stamp):null;if(FT)yield* rims(p);   // 눈금 기둥의 받침을 받치는 흙과 돌
 const SK=tour&&p.info.zone==='ruins'?yield* stack(p,tour,stamp):null;   // 바다 기둥 무리의 속심과 겉줄
 const SC=tour?yield* scree(p,tour,stamp):null;   // 길가 비탈의 기둥 무더기와 흙 턱(숲, 유적)
 const H=p.info,GO=(H.zone||'gorge')==='gorge',h=H.shadow,G=new THREE.Group(),own=[],V3=a=>new THREE.Vector3(...a);
 const LP=GO&&p.meshes.some(m=>m.mat==='brook')&&h.data?yield* lip(p,h,new Uint16Array(h.data.buffer,h.data.byteOffset,h.w*h.h),stamp):null;   // 위 폭포의 턱: 벼랑 위 개울과 물줄기 사이를 메우는 기둥과 물
 const sh=new THREE.DataTexture(new Uint16Array(h.data.buffer,h.data.byteOffset,h.w*h.h),h.w,h.h,THREE.DepthFormat,THREE.UnsignedShortType);sh.internalFormat='DEPTH_COMPONENT16';sh.compareFunction=THREE.GreaterEqualCompare;sh.minFilter=sh.magFilter=THREE.LinearFilter;sh.needsUpdate=true;own.push(sh);h.data=null;
 if(H.zone==='ruins'){RSH.sh2.value=sh;RSH.u2.value.set(...h.u);RSH.v2.value.set(...h.v);RSH.c2.value.set(...h.c);RSH.d2.value.set(...H.sundir);RSH.p2.value.set(h.sz,h.h/h.w,h.d0,h.ds);RSH.o2.value=1;own.push({dispose(){if(RSH.sh2.value===sh){RSH.sh2.value=NOSH;RSH.o2.value=0}}})}
 const U={...base,sh:{value:sh},su:{value:V3(h.u)},sv:{value:V3(h.v)},sc_:{value:V3(h.c)},sp:{value:new THREE.Vector4(h.sz,h.h/h.w,h.d0,h.ds)},sd:{value:V3(H.sundir)},scol:{value:V3(H.suncol)},pl:{value:plants},px:{value:1},ctr:{value:GO?new THREE.Vector3(178,25.7,-76):new THREE.Vector3(0,-1e4,0)}};
 // 협곡의 상호작용(act/gorge.js 가 채운다). 처음 값은 모두 '아무 일 없음'이다
 const V4=(n,w=0)=>Array.from({length:n},()=>new THREE.Vector4(0,0,0,w));Object.assign(U,{fw:{value:V4(32,1)},fv:{value:V4(32)},gW:{value:V4(1)[0]},fC:{value:V4(1)[0]},fI:{value:new THREE.Vector4(0,0,-99,0)},fL:{value:V4(1)[0]},fM:{value:V4(1)[0]},...(H.zone==='forest'?RSH:{}),fG:{value:new THREE.Vector4(0,0,-99,0)},fH:{value:V4(1)[0]},bM:{value:new THREE.Matrix4().makeScale(0,0,0)},bL:{value:V4(2)}});U.bM.value.elements[15]=0;
 const SWELL=GO?SWELL_:'',BSH=GO?BELLSH:'';
 const COM=`precision highp float;uniform highp sampler2DShadow sh;uniform vec3 su,sv,sc_,sd,scol,ctr;uniform vec4 sp;uniform float time;`+FIELD+AIR+`
float shade1(vec2 q,float d){return q.x<.0005||q.y<.0005||q.x>.9995||q.y>.9995?1.:textureLod(sh,vec3(q,clamp(d,0.,1.)),0.);}   // 그래픽 칩이 네 칸을 한 번에 비교해 섞는다
${BSH}float sunv(vec3 P,vec3 n){float gz=dot(n,n)>0.?1.-abs(dot(normalize(n+1e-5),sd)):0.;vec3 o_=n*(sp.x*.00033*(1.+3.8*gz*gz));vec3 r=P+o_-sc_;vec2 q=vec2(dot(r,su),dot(r,sv)/sp.y)/sp.x+.5;float d=(dot(P+o_,sd)-sp.z)/sp.w+.00045;vec2 e=vec2(.83,.56)*1.3/vec2(textureSize(sh,0));float s_=shade1(q+e,d)+shade1(q-e,d);   // 멀리서는 두 번만 읽는다: 40 m 밖에서 가장자리의 번짐은 한두 점이다. 먼 나무(LODI 1)와 그림판(MIR)도 같다
#if defined(MIR)||defined(LODI)&&LODI>0
 s_*=.5;
#else
 s_=distance(cameraPosition,P)>40.?s_*.5:(s_+shade1(q+vec2(e.y,-e.x)*.5,d)+shade1(q-vec2(e.y,-e.x)*.5,d))*.25;
#endif
 return s_${GO?'*(s_>0.?bellSh(P):0.)':''};}
float sun1(vec3 P){vec3 r=P-sc_;return shade1(vec2(dot(r,su),dot(r,sv)/sp.y)/sp.x+.5,(dot(P,sd)-sp.z)/sp.w+.00045);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
${H.zone==='forest'?`uniform highp sampler2DShadow sh2;uniform vec3 u2,v2,c2,d2;uniform vec4 p2;uniform float o2;
float sh2_(vec2 q,float d){return q.x<.0005||q.y<.0005||q.x>.9995||q.y>.9995?1.:textureLod(sh2,vec3(q,clamp(d,0.,1.)),0.);}
float sun2(vec3 P){P.y+=.05;vec3 r=P-c2;vec2 q=vec2(dot(r,u2),dot(r,v2)/p2.y)/p2.x+.5,e=vec2(.83,.56)*1.3/vec2(textureSize(sh2,0));float d=(dot(P,d2)-p2.z)/p2.w+.00045;return(sh2_(q+e,d)+sh2_(q-e,d)+sh2_(q+vec2(e.y,-e.x)*.5,d)+sh2_(q-vec2(e.y,-e.x)*.5,d))*.25;}
`:''}float sun_facing(vec3 b){return max(dot(b,sd),0.);}`;
 // 세 방향 투영: 몫이 4 % 가 안 되는 방향은 읽지 않는다(mats.js 와 같은 식)
 const TRI=`vec4 tri(sampler2D t,vec3 p,vec3 w){w=max(w-.04,0.);w/=w.x+w.y+w.z;vec4 r=vec4(0.);float l=lodP(p);if(w.x>0.)r+=textureLod(t,p.zy,l)*w.x;if(w.y>0.)r+=textureLod(t,p.xz,l)*w.y;if(w.z>0.)r+=textureLod(t,p.xy,l)*w.z;return r;}
vec3 triN(sampler2D t,vec3 p,vec3 w,out float h){w=max(w-.04,0.);w/=w.x+w.y+w.z;vec3 r=vec3(0.),c;float l=lodP(p);h=0.;if(w.x>0.){c=textureLod(t,p.zy,l).xyz;h=c.z*w.x;r=vec3(0.,c.y-.5,c.x-.5)*w.x;}if(w.y>0.){c=textureLod(t,p.xz,l).xyz;h+=c.z*w.y;r+=vec3(c.x-.5,0.,c.y-.5)*w.y;}if(w.z>0.){c=textureLod(t,p.xy,l).xyz;h+=c.z*w.z;r+=vec3(c.x-.5,c.y-.5,0.)*w.z;}return r;}`;
 const IR=`(float(${H.irmax.toFixed(2)})*vec3(2.15,1.95,1.75))`,VS=`attribute vec4 col;attribute vec3 irr;centroid varying vec3 P,N,I;centroid varying vec4 K;centroid varying vec2 T;uniform float time,wheel;
#ifdef ST
attribute vec4 st;centroid varying vec4 St;
#endif
void main(){P=position;N=normal;K=col;I=irr;T=uv*32.;
#ifdef ST
 St=st;
#endif
#ifdef WHEEL
 vec2 c_=vec2(368.,11.25);float g_=wheel,cs=cos(g_),sn_=sin(g_);mat2 m_=mat2(cs,sn_,-sn_,cs);P.xy=c_+m_*(P.xy-c_);N.xy=m_*N.xy;
#endif
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
 // 바위(0), 바닥(1), 돌(2)이 같은 빛 계산을 쓴다
 const RU=H.zone==='ruins',IC=H.zone==='ice',FO=H.zone==='forest',X=IC?iceMats({H,U,COM,TRI,VS,IR,SKYFULL,env:lm[0],G,V3}):null;if(IC)U.env={value:lm[0]};const solid=(k,d={})=>new THREE.ShaderMaterial({uniforms:U,vertexShader:VS,defines:{KIND:k,...(RU?{RU:1}:{}),...(IC?{IC:1}:{}),...(FO?{FO:1}:{}),...(k===2?{ST:1}:{}),...d},side:k===3?THREE.DoubleSide:THREE.FrontSide,fragmentShader:COM+TRI+((GO||d.COL)&&k===0?COLFN:'')+(RU?SWASH+(k===1?'uniform sampler2D seaT;'+SURF:'')+'uniform vec4 lq[4],fpA[14];uniform int lqN,fpN;':'')+(IC?X.ENV:'')+`centroid varying vec3 P,N,I;centroid varying vec4 K;centroid varying vec2 T;uniform sampler2D rc,rn,sc,sn,wn;
#ifdef ST
centroid varying vec4 St;
#endif
${FO?'uniform highp sampler2DArray bk;\n':''}void main(){vec4 k=clamp(K,0.,1.);vec3 n=normalize(N+1e-5),w=pw5(abs(n));${FO||IC&&k===2?`
#if KIND<4
 // 세 방향 투영의 축은 매끈하게 고른 법선이 아니라 실제 면에서 고른다. 그러지 않으면 모난 바위의 옆면에 무늬가 길게 늘어진다
 {vec3 g_=cross(dFdx(P),dFdy(P));float gn_=length(g_);if(gn_>1e-12){g_/=gn_;g_*=dot(g_,n)<0.?-1.:1.;vec3 w_=abs(normalize(n*.5+g_));w=pw4(w_)*pw5(w_);}}
#endif
`:k===1?` ${d.FAR?'if(P.x<150.)':''}{vec3 g_=cross(dFdx(P),dFdy(P));float gn_=length(g_);if(gn_>1e-12){g_/=gn_;g_*=dot(g_,n)<0.?-1.:1.;float my=min(n.y,g_.y);if(my<.88){n=normalize(mix(n,g_,.85*smoothstep(.12,.36,n.y-g_.y)));w=mix(w,pow(abs(normalize(n*.5+g_)),vec3(${IC?'14.':'5.'})),smoothstep(.88,.78,my));}}}   // 비탈: 고른 법선보다 실제 면이 훨씬 가파른 곳에서 무늬가 길게 늘어지지 않게 하고, 크게 어긋난 법선은 실제 면으로 돌린다
`:''}w/=w.x+w.y+w.z;${FO||IC?'vec2 dq=w.y>.42?P.xz:w.x>w.z?P.zy:P.xy;':''}vec3 V=normalize(cameraPosition-P);float dist=distance(cameraPosition,P),h,h2,h3;vec3 c3=max(I,0.);vec3 irr=c3*c3*c3*${IR};${IC?'irr*=1.+1.1*smoothstep(60.,48.,P.x)*smoothstep(60.,63.,-P.z);':''}
 ${FO?'float hol=0.;vec2 hx_=vec2(0.),hy_=vec2(0.);':''}float wet=k.x,moss=k.y,sand=0.,film=0.,fsh=0.,fr_=0.,pl_=0.;vec4 sf=vec4(-1.,0.,0.,0.);
#ifdef RU
 if(P.x>384.&&P.y<1.6){vec2 q=swash(P.xz,time);wet=max(wet,smoothstep(-.04,.06,q.y-P.y));}   // 물이 쓸고 간 모래
#endif
vec3 a,b;float cav=1.,rough=1.;
#if KIND==0
${GO||d.COL?COLUMN:` float tone=k.z;vec3 d=triN(rn,P*vec3(.55,.30,.55),w,h),d2=triN(sn,P*1.15+3.,w,h2),d3=triN(rn,P*.09+1.7,w,h3);b=normalize(n+d*.62+d2*.42+d3*.30);
 a=mix(vec3(.070,.074,.076),vec3(.150,.148,.138),clamp(h*.55+h2*.35+(tone-.5)*1.1,0.,1.));a=mix(a,vec3(.175,.120,.070),smoothstep(.55,.82,h3*.7+tone*.45)*.42);
 float li=smoothstep(.60,.72,tex1(sn,${FO?'dq*.97':'P.xy*.9+P.zy*.37'}).z*.6+h3*.5)*(1.-wet)*smoothstep(-.1,.5,n.y+.35);a=mix(a,vec3(.30,.31,.25),li*.50);cav=mix(.42,1.,k.w)*mix(.72,1.1,h2);
 float mc_=tex1(rn,${FO?'dq':'vec2(P.x+P.z*.7,P.y*.8)'}*.021).z*.6+tex1(rn,P.xz*.043+.3).z*.4,ly=tex1(rn,${FO?'dq*.083+.4':'vec2((P.x-P.z)*.012,P.y*.085)'}).z;a*=mix(.62,1.42,smoothstep(.34,.66,mc_));a=mix(a,a*vec3(1.30,1.08,.82),smoothstep(.52,.70,ly)*.75);a=mix(a,vec3(.050,.062,.040),smoothstep(.58,.44,mc_)*(1.-abs(n.y))*smoothstep(.45,.75,h2+.25*h)*.45);${RU?` if(P.x>398.&&P.y>.2){   // 바다 기둥: 기둥마다 높이가 다른 가로 마디와, 마디에서 떨어져 나간 귀퉁이
  float id=fract(floor(tone*255.+.5)*.6180340),jh=.75+.85*fract(id*7.3),y_=P.y/jh+id*17.+(h-.5)*.05,q_=fract(y_),dj=min(q_,1.-q_)*jh,j_=smoothstep(.34,.20,abs(n.y))*smoothstep(1.0,1.7,P.y),pj=dist*.0011,rj=fract(sin(floor(y_)*12.99+id*78.2)*437.58);a*=1.-.70*j_*smoothstep(.020+pj,.004,dj)*min(1.,.024/(.012+pj));b=normalize(b+vec3(0.,(q_<.5?1.:-1.)*.55*j_*smoothstep(.07,.0,dj),0.));a*=1.+j_*(rj-.5)*.42;a=mix(a,vec3(.185,.180,.160)*(.6+.7*h2),j_*smoothstep(.10,.03,dj+(h2-.5)*.10)*step(rj,.45)*.45);}`:''}`}${GO?'if(bM[1].w>.01&&tF-bL[1].w<9.){float d_=distance(P,bM[3].xyz),q_=(tF-bL[1].w)*18.-d_;if(q_>0.){float lv=bM[1].w*exp(-d_*.010)*smoothstep(0.,1.1,q_)*(1.2*exp(-q_*.42)+.55*exp(-q_*.11)+.25*exp(-q_*.02)),cr=clamp((1.-k.w)*1.6+smoothstep(.55,.30,h)*.55+smoothstep(.50,.30,h2)*.45,0.,1.);a=mix(a,vec3(.34,.300,.235),clamp(lv*cr*(1.-wet),0.,.85));}}':''}
${GO||d.COL?'':` float sk_=tex1(wn,${FO?'dq*vec2(.19,.11)':'vec2(P.x*.21+P.z*.27,P.y*.022)'}).b,sm_=tex1(wn,${FO?'dq*.23+.4':'vec2(P.z*.16-P.x*.19+.4,P.y*.05)'}).b;a*=mix(1.18,${FO?'.66':'.52'},smoothstep(.42,.68,sk_)*(1.-abs(n.y)));a=mix(a,vec3(.25,.25,.20),smoothstep(.60,.76,sm_)*(1.-abs(n.y))*(1.-wet)*.42);`}${FO&&!d.COL?ROCKN:''}
#elif KIND==1
 float path=k.z,soil=k.w;${FO?'float fg_=smoothstep(204.,195.,P.x);':''}vec3 d=triN(rn,P*.42,w,h),d2=triN(sn,P*1.6,w,h2),d3;{vec3 t3=tex1(rn,${FO?'dq':GO||IC?'(P.xz+P.y*vec2(.71,-.53))':'P.xz'}*.075+2.7).xyz;h3=t3.z;d3=vec3(t3.x-.5,0.,t3.y-.5);}float up=n.y;b=normalize(n+d*mix(.85,.35,path)+d2*.55);
 ${k===1?d.FAR?STEEP.replace('if(n.y<','if(P.x<150.&&n.y<'):STEEP:''}
 vec3 rk=mix(vec3(.075,.078,.076),vec3(.16,.155,.14),h*.6+h3*.4),dirt=mix(vec3(.052,.040,.027),vec3(.125,.100,.070),h2*.55+h*.45),gv=mix(vec3(.085,.080,.070),vec3(.24,.225,.195),smoothstep(.35,.75,cs<.996?tex1(sn,${FO||IC?'dq':'P.xz'}*2.7).z:.5));

 float st=smoothstep(.70,.42,up+(h-.5)*.35);float nr=smoothstep(16.,3.,dist),h5=.5;if(nr>0.&&cs<.996){vec3 d5=triN(sn,P*4.7,w,h5);b=normalize(b+d5*.9*nr);float g5=smoothstep(.52,.70,h5+h2*.25-.1);dirt*=mix(1.,.55+.95*h5,nr);rk*=mix(1.,.62+.75*h5,nr);dirt=mix(dirt,vec3(.20,.185,.155)*(.6+.6*h),g5*nr*.45);gv*=mix(1.,.6+.8*h5,nr);}float pg=cs>.996?0.:${IC?'mix(smoothstep(.44,.56,h3*.7+h2*.35),1.,smoothstep(58.,66.,P.x))*max(path,smoothstep(62.,56.,P.x)*.9)':FO?'path*mix(.75*smoothstep(.36,.58,tex1(rn,P.xz*.11+.2).z),1.,max(fg_,smoothstep(312.,330.,P.x)))':'path'}*smoothstep(8.5,3.5,dist)*smoothstep(.20,.42,h3*.6+h2*.5)*(1.-st);
 if(pg>.01){vec2 p_=P.xz*${IC?'(P.x<60.+(h3-.5)*7.?19.:13.)':'13.'}+(d2.xz)*.3,ic=floor(p_),fc_=p_-ic,bd=vec2(0.);float f1=9.,f2=9.,id=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g_=vec2(float(i),float(j));vec3 q3=vec3(ic+g_,7.);vec2 r_=g_+.12+.76*vec2(h31(q3),h31(q3+19.7))-fc_;float dd_=dot(r_,r_);if(dd_<f1){f2=f1;f1=dd_;bd=r_;id=h31(q3+41.3);}else if(dd_<f2)f2=dd_;}
  float gp=sqrt(f2)-sqrt(f1),dm_=smoothstep(.02,.20,gp);vec3 pc=mix(vec3(.075,.070,.062),vec3(.270,.245,.205),id*.75+.35*(h5-.3));pc=mix(vec3(.045,.036,.026),pc,dm_);gv=mix(gv,pc,pg);b=normalize(mix(b,normalize(n+vec3(-bd.x,0.,-bd.y)*1.5*dm_+d2*.2),pg*.85));}
 a=mix(mix(dirt,gv,smoothstep(.35,.7,path*.75+h2*.45-.1)*(.35+.65*path)),rk,st);float pt=smoothstep(.30,.62,soil*.65+h3*.45+h*.2-.12);moss=k.y*(1.-path)*smoothstep(.40,.62,up+(h-.5)*.4)*mix(.55,1.25,pt)+wet*.35*(1.-path);a=mix(a,mix(vec3(.105,.085,.045),vec3(.175,.150,.075),h2),(1.-path)*(1.-st)*smoothstep(.25,.7,h3)*.6);a=mix(a,mix(vec3(.052,.060,.020),vec3(.125,.128,.050),clamp(h2*.7+h3*.4,0.,1.)),clamp(k.y*1.5,0.,1.)*(1.-path)*(1.-st)*.62);cav=mix(.62,1.12,h2)*mix(.75,1.05,h);
${FO?'// 협곡 길목과, 유적 옆에 떨어져 있는 숲의 땅 조각: 이웃한 땅의 빛과 길, 풀빛으로 서서히 넘긴다\n fr_=smoothstep(312.,330.,P.x);float fx_=max(fr_,fg_);vec3 a0_=a,b0_=b;float c0_=cav;'+'if(cs<.996)'+FLOOR+'a=mix(a,a0_,fx_);b=normalize(mix(b,b0_,fx_));cav=mix(cav,c0_,fx_);irr*=mix(1.,.42,fx_);':''}
#ifdef IC
 {float dk=smoothstep(70.,58.,P.x+(h3-.5)*8.);if(dk>.003){float gm=dot(gv,vec3(.4));vec3 t_=mix(vec3(.050,.053,.056),vec3(.098,.100,.099),smoothstep(.25,.75,h2*.55+h*.45));t_=mix(t_,vec3(gm)*vec3(.62,.68,.71),smoothstep(.40,.58,h3*.7+h2*.35));t_=mix(t_,gv*vec3(.66,.75,.80),pg);a=mix(a,t_,dk);}
  float ou=max(smoothstep(57.,60.,P.x),smoothstep(60.,57.,-P.z));if(ou>0.&&P.y>62.){float hi=smoothstep(61.5,70.,P.y+(h3-.5)*5.)*ou*(1.-path);a=mix(a,vec3(dot(rk,vec3(.333)))*vec3(.92,.92,.87),hi*.75);float sn0=smoothstep(66.,76.,P.y)*smoothstep(120.,70.,P.x)*smoothstep(.55,.8,n.y);a=mix(a,vec3(.58,.63,.68),smoothstep(.45,.7,sn0*.75+b.y*.45-.32+(h2-.5)*.6)*ou);}}
#endif
${k===1?CLIFF:''}
#ifdef RU
 // 갯벌과 모래: 낮은 바닷가에서 흙을 덮는다. 잔물결 골은 물결 방향으로 휘어 흐른다
 sand=smoothstep(3.9,2.3,P.y+(h3-.5)*1.6+(h-.5)*.5)*smoothstep(383.,391.,P.x)*(1.-st*.8);if(sand>.003){vec3 s_=mix(vec3(.170,.130,.086),vec3(.315,.255,.178),clamp(h3*.7+h2*.45-.05,0.,1.));float gr=nr>0.?tex1(sn,P.xz*7.3).z:.5;s_*=.78+.44*gr;s_=mix(s_,vec3(.42,.39,.33),smoothstep(.70,.80,tex1(sn,P.xz*3.3+.2).z)*.35);
  vec2 wq=P.xz+(textureLod(wn,P.xz*.045,6.).xy-.5)*2.+(textureLod(wn,P.xz*.21,5.).xy-.5)*.4;float ph=dot(wq,vec2(.93,-.36))*41.,rp=smoothstep(22.,5.,dist)*smoothstep(.30,.60,tex1(rn,P.xz*.031+.4).z)*smoothstep(1.75,1.25,P.y);vec3 bs=normalize(n+vec3(d2.x,0.,d2.z)*.34*(1.-.75*wet)+vec3(.93,0.,-.36)*cos(ph)*.34*rp);s_*=1.-.16*rp*(.5-.5*sin(ph));
  a=mix(a,s_,sand);b=normalize(mix(b,bs,sand));cav=mix(cav,1.,sand);moss*=1.-sand;
  if(dist<14.)for(int i=0;i<fpN;i++){vec4 f_=fpA[i];vec2 e=P.xz-f_.xy;if(abs(f_.w)<.01||dot(e,e)>.09)continue;float cs=cos(f_.z),sn_=sin(f_.z);vec2 u=vec2(e.x*cs-e.y*sn_,e.x*sn_+e.y*cs);u.x*=sign(f_.w);float y=u.y/.135,wd_=mix(.040,.052,smoothstep(-.6,.7,y))*(1.-.25*exp(-pow((y+.12)/.35,2.)));vec2 r_=vec2((u.x+.010*y*y-.004)/wd_,y);float am=min(abs(f_.w)/.92,1.),ml=1.-am,nz=(h2-.5)*.16+(tex1(wn,P.xz*2.1).b-.5)*(.18+.5*ml),g_=length(r_)+nz,e_=.10+.42*ml,in_=smoothstep(1.02+e_,.98-e_,g_),rim=exp(-pow((g_-1.24)/.17,2.));   // ml: 뭉개진 정도. 가장자리부터 무뎌진다
   vec2 sl_=normalize(sd.xz),ss=vec2(sl_.x*cs-sl_.y*sn_,sl_.x*sn_+sl_.y*cs);ss.x*=sign(f_.w);float g2_=length(r_+vec2(ss.x/wd_,ss.y/.135)*.030)+nz,shd=in_*smoothstep(.96-e_,1.10+e_,g2_)*am,pool=in_*smoothstep(.10,.35,ml)*smoothstep(1.,.80,ml)*smoothstep(.25,.7,wet);   // shd: 낮은 해가 턱 안쪽에 드리우는 그늘. pool: 고인 물
   vec2 o_=normalize(r_+1e-4);o_=vec2(o_.x*cs+o_.y*sn_,-o_.x*sn_+o_.y*cs);float sl=(exp(-pow((g_-.98)/(.21+.3*ml),2.))*1.05-exp(-pow((g_-1.42)/.25,2.))*.42*smoothstep(.30,.62,h2+.2*sin(y*4.+f_.x*9.)))*pow(am,1.15);b=normalize(b-vec3(o_.x,0.,o_.y)*sl);a*=1.-(.30*in_*(.75+.25*y*y)-.03*rim)*am;cav*=1.-.42*in_*am;fsh=max(fsh,shd);wet=max(wet,in_*am*.35);if(pool>.01){b=normalize(mix(b,normalize(n+vec3(0.,1.,0.)),pool*.97));wet=max(wet,pool);a*=1.-.50*pool;pl_=max(pl_,pool);cav=mix(cav,1.,pool);fsh*=1.-pool*.7;}}}
 // 밀려온 얇은 물: 모래를 어둡게 적시고 하늘을 비춘다. 앞머리는 도톰하게 말려 해를 받는다
 if(P.x>384.&&P.y<1.6){vec4 m_=swMap(P.xz);sf=swFilm(P.xz,m_,time,dist*.0012/sqrt(max(V.y,.05)));float d_=max(sf.x,0.);film=smoothstep(0.,.010,sf.x);if(film>0.){vec2 g_=vec2(swMap(P.xz+vec2(.4,0.)).x,swMap(P.xz+vec2(0.,.4)).x)-m_.x;g_/=length(g_)+.004;
   vec2 u_=vec2(dot(P.xz,g_),dot(P.xz,vec2(-g_.y,g_.x)));vec2 r1=texture2D(wn,P.xz*.55+vec2(time*.05,-time*.03),1.5).xy-.5,r2=texture2D(wn,P.xz*1.3-vec2(time*.11,time*.04),2.5).xy-.5;vec2 s_=(r1*.13+r2*.05)*smoothstep(0.,.05,d_)+ripple(P.xz)*.35+riffle(P)*.8-g_*exp(-d_/.010)*.55;
   b=normalize(mix(b,normalize(n-vec3(s_.x,0.,s_.y)),film*.94));a*=mix(vec3(1.),exp(-d_*vec3(2.6,1.5,1.7)),film);wet=max(wet,film);cav=mix(cav,1.,film);}}
#endif
#elif KIND==4
${IC?X.LIME:''}
#elif KIND==3
 // 바랜 나무: 결을 따라 늘인 무늬, 젖은 곳은 짙다
 vec3 g1=tex1(sn,vec2(T.x*.22,T.y*2.3)).xyz,g2=tex1(rn,vec2(T.x*.55,T.y*7.5)+.3).xyz;h=g1.z;h2=g2.z;h3=texture2D(rn,P.xz*.21+P.y*.13,2.6).z;float gr=clamp(h*.62+h2*.5-.06,0.,1.);a=mix(vec3(.060,.045,.032),vec3(.235,.200,.158),gr);a=mix(a,vec3(.30,.285,.255),smoothstep(.42,.72,h3)*(1.-wet)*.55*smoothstep(.1,.8,n.y+.3));a*=mix(.40,1.,smoothstep(.22,.42,h2));cav=mix(.6,1.05,h2);vec3 q_=abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.);vec3 e_=normalize(cross(n,q_));b=normalize(n+(e_*(g1.x-.5)+cross(n,e_)*(g1.y-.5))*.7+(e_*(g2.x-.5)+cross(n,e_)*(g2.y-.5))*.5);
#ifdef FO
 ${HOLLOW0}
 {
  // 그루터기와 통나무: 나무와 같은 껍질 그림(T.x 길이 m, T.y 둘레 m). 군데군데 껍질이 벗겨져 바랜 속나무가 드러난다
  float he=dot(gn,er);vec2 tu=vec2(T.y,T.x)/.9,tx=dFdx(tu),ty=dFdy(tu);if(hol>.5){tu=hu/.9;tx=hux/.9;ty=huy/.9;}
  if(hol<.5||he>.52&&T.x<29.){   // 통나무 안벽과 단면은 아래 HOLLOW 가 통째로 칠한다
  float dt_=tx.x*ty.y-tx.y*ty.x;vec3 Px=Px_,Py=Py_,Tg=normalize((Px*ty.y-Py*tx.y)*sign(dt_)+1e-9),Bt=normalize((Py*tx.x-Px*ty.x)*sign(dt_)+1e-9);
  float nr=smoothstep(5.5,1.6,dist);if(nr>0.){float h0=textureGrad(bk,vec3(tu,0.),tx,ty).z,vz=max(dot(V,n),.38);tu-=vec2(dot(V,Tg),dot(V,Bt))/vz*(1.-h0)*.027*nr;}
  vec4 mb=textureGrad(bk,vec3(tu,0.),tx,ty);float pe=smoothstep(.40,.47,h3*.72+mb.a*.22+(1.-mb.z)*.12);   // 벗겨진 곳
  vec3 bc=mix(vec3(.036,.027,.020),mix(vec3(.108,.088,.069),vec3(.150,.136,.115),h3*1.6),smoothstep(.10,.95,mix(.46,mb.z,.70+.30*nr)));bc*=mix(.62,1.36,mb.a);bc=mix(bc,bc*vec3(1.28,.96,.72),smoothstep(.55,.25,mb.a)*.5);
  bc=mix(bc,vec3(.205,.220,.170),smoothstep(.50,.60,h2*.55+mb.a*.40)*smoothstep(.2,.6,mb.z)*.55);
  vec3 wc=mix(vec3(.050,.036,.025),mix(vec3(.150,.116,.084),vec3(.200,.180,.150),h3*1.5),smoothstep(.22,.75,gr));wc*=1.-.65*smoothstep(.30,.16,g1.z);
  a=mix(bc,wc,pe);h=mix(mb.z,.35+.3*gr,pe);vec2 e2=mb.xy*2.-1.;b=normalize(mix(n+Tg*e2.x*1.3-Bt*e2.y*1.3,b,pe));
  cav=mix(mix(mix(.55,.32,nr),1.10,smoothstep(0.,.65,mb.z)),mix(.55,1.05,gr),pe);
  moss=moss*1.25+.16*(.5-.5*n.z);}
 }
 ${HOLLOW}
#endif
#ifdef WHEEL
 moss=.30*smoothstep(.45,.75,g1.z);
#endif
#else
 vec3 d=triN(sn,P*.62,w,h),d2=triN(rn,P*1.3,w,h2),d3=triN(rn,P*.13+.9,w,h3);b=normalize(n+d*.70+d2*.38);a=mix(vec3(.255,.235,.195),vec3(.47,.425,.34),h*.55+h3*.55+(k.z-.5)*.8);a*=mix(vec3(.80,.86,.88),vec3(1.06,1.,.92),h3);
 float str=smoothstep(.45,.75,tex1(wn,vec2(${FO?'dq.x*.5':'P.x*.35+P.z*.35'},P.y*.035)).b);a*=1.-${FO?'.24':'.38'}*str*(1.-abs(n.y))*smoothstep(1.5,9.,dist);cav=mix(.72,1.08,h2);{float nr=smoothstep(12.,2.5,dist),h5;if(nr>0.){vec3 d5=triN(sn,P*3.9+.7,w,h5);b=normalize(b+d5*.75*nr);a*=mix(1.,.72+.56*h5,nr);}}${FO?STONEN:''}
 ${STEPS}${IC&&k===2?`
 // 얼음 구역 개울의 다리: 한 장으로 길게 뻗은 판돌을 토막으로 나눈다. 비스듬한 이음매, 토막마다 다른 돌빛, 가장자리와 이음매에 낀 때와 이끼
 {vec2 q_=vec2(P.x-66.53,-P.z-67.85);float u=dot(q_,vec2(.843,-.538)),l=dot(q_,vec2(.538,.843));if(abs(u)<6.95&&abs(l)<1.32&&P.y>64.35-.2295*u){float sd_=step(0.,l),lc=abs(l-(sd_-.5)*1.21),nz=(h2-.5)*.05+(h-.5)*.04,x=u/1.62+sd_*.47+(l-(sd_-.5)*1.21)*.09+.16*sin(floor(u/1.62+sd_*.47)*7.3+sd_*2.),i=floor(x),dj=min(x-i,1.-x+i)*1.62,r1=h31(vec3(i,sd_*7.,3.)),r2_=h31(vec3(i,sd_*7.,9.)),g_=smoothstep(.016,.005,dj+nz*.12),ed=smoothstep(.20,.02,min(dj,.585-lc)+nz*1.6+(h3-.5)*.10);
  a*=mix(.66,1.08,r1)*mix(vec3(1.),mix(vec3(1.06,1.,.90),vec3(.90,.97,1.02),r2_),.8);float dt_=smoothstep(.42,.66,h3*.75+h2*.30+(r2_-.5)*.18);a=mix(a,a*vec3(.50,.47,.40),max(ed*.80,dt_*.55));a*=1.-.35*smoothstep(.52,.72,tex1(wn,vec2(u*.31,l*.10+r1*3.)).b);
  b=normalize(b+vec3(.843,0.,.538)*sign(fract(x)-.5)*-1.*smoothstep(.05,.0,dj)*.5+vec3(r1-.5,0.,r2_-.5)*.05);a*=1.-.86*g_;cav*=1.-.6*g_;moss=max(moss,smoothstep(.50,.72,ed*.55+h3*.45+(r1-.5)*.25)*.85);}}`:''}
#endif
 // 옛 물자국: 건물마다 높이가 다르다. 물에 잠겼던 아래쪽은 짙고 경계에는 소금기가 희게 남았다
#if defined(RU)&&KIND==2
 float wl=P.x<326.?19.35:P.x<336.?18.9:P.x<359.?15.32:P.x<378.?10.9:P.x<420.?(P.z<-70.?9.2:7.6):11.75;wl+=(h3-.5)*.10+(tex1(wn,vec2(P.x+P.z,1.)*.11).b-.5)*.10;float wd_=P.y-wl,vf=1.-abs(n.y);a*=mix(vec3(1.),mix(vec3(.66,.62,.56),vec3(.80,.77,.70),clamp(-wd_*.7,0.,1.)),smoothstep(.02,-.03,wd_)*vf);a=mix(a,vec3(.52,.50,.45),(exp(-wd_*wd_*1600.)*.5+exp(-pow(wd_+.16,2.)*900.)*.28)*vf*smoothstep(.3,.6,h2+.2));
#endif
 // 이끼: 위를 보는 면과 틈, 젖은 곳에 두껍게
 float up2=smoothstep(-.15,.75,${k===1?'mix(b.y,n.y+.12,cs)':'b.y'}),mm=smoothstep(.50,.72,moss*(.55+.75*up2)+(h-.5)*.55+(h3-.5)*.55+.06);${GO&&k===1?'float mw_=moss*(.55+.75*up2)+(h-.5)*.55+(h3-.5)*.55+.06;int pr=w.y>.46?0:w.x>w.z?1:2;if(P.x<152.){float br=smoothstep(.43,.54,tex1(rn,(P.xz+P.y*vec2(.71,-.53))*.19+.4).z+(h2-.5)*.22)*smoothstep(.97,.84,n.y)*(1.-cs);mw_-=br*.45;mm=smoothstep(.50,.72,mw_);}':''}
 ${FO&&!d.COL?MOSSN:'vec2 mq='+(GO&&k===1?'pr==0':'w.y>.34')+'?P.xz:w.x>w.z?P.zy:P.xy;float fz='+((GO||d.COL)&&k===0?'mm>.003?textureLod(sn,mq*3.1,L0+1.6).z:.5,fz2=mm>.003?textureLod(rn,mq*.8,L0-.3).z:.5;':'.5,fz2=.5;if(mm>.003){fz=tex1(sn,mq*3.1).z;fz2=tex1(rn,mq*.8).z;}')}vec3 mc=mix(vec3(.024,.040,.010),vec3(.112,.140,.034),clamp(fz*.75+fz2*.55-.18,0.,1.));mc=mix(mc,vec3(.16,.135,.045),smoothstep(.62,.85,h3)*.45);
 a=mix(a,mc,mm*.95);${FO&&!d.COL?MOSSB:'b=normalize(mix(b,normalize(n+vec3(fz-.5,0.,fz2-.5)*.9),mm*.8));cav=mix(cav,.72+.5*fz,mm);'}${GO&&k===1?TURFG:''}
 ${k===1&&(RU||FO)?MEADOW(RU?'(1.-sand)':'fr_'):''}
 float ww=wet*(1.-mm*.7);${GO&&k<3?WET:'a*=mix(1.,.42,ww);'}
 float fc=dot(n,sd),vis=fc>-.02||mm>.01&&fc>-.3?sunv(${k===2?'P+vec3(0.,St.x<-.5||St.x>16000.?.6:0.,0.)':k===4?'P+sd*.30+vec3(0.,.06,0.)':'P'},n):0.;${FO&&k===1?'if(o2>.5&&fr_>0.)vis=mix(vis,sun2(P),fr_);':''}float nl=max(dot(b,sd),0.)*${RU?'smoothstep(.0,.26,fc)':'smoothstep(-.02,.12,fc)'};${k===2&&!GO?'{float cu_=length(fwidth(N))/max(length(fwidth(P)),1e-5);nl*=1.-.75*smoothstep(3.,12.,cu_)*smoothstep(.92,.55,fc);}':''}${IC&&k===1?'{float gk=smoothstep(88.,106.,P.x);nl*=mix(1.,clamp(max(dot(b,vec3(.848,.318,.424)),0.)/max(dot(b,sd),.05),0.,1.3),gk);irr*=1.-.08*gk;}':''}   // 얼음 구역의 해는 협곡보다 높다. 경계로 갈수록 협곡의 해에 맞춘다. 돌의 깎인 모서리는 닳고 때가 껴, 그늘진 담에서 해를 받는 좁은 모서리만 하얗게 빛나지 않는다
vec3 S=${FO?'mix(scol,vec3(4.,2.55,1.35),fr_)':'scol'}*vis*(1.-.88*fsh*(1.-film));
 float hem=clamp(1.+(b.y-n.y)*.55+dot(b-n,V)*.10,.45,1.6);vec3 col=a*(S*nl*mix(1.,cav,.35)+irr*hem*cav);
 
#if defined(RU)&&KIND==2
 // 수조에 튕긴 해가 벽에서 일렁인다: 빛이 온 길을 되짚어 수면에 닿는 자리를 찾는다
 if(P.y>14.45&&P.y<18.5&&abs(P.x-350.)<9.5&&abs(P.z+73.)<11.){vec3 rd_=vec3(sd.x,-sd.y,sd.z);float t_=(P.y-14.4)/sd.y;vec3 q_=P+rd_*t_;vec2 e_=smoothstep(vec2(3.3,2.2),vec2(2.9,1.8),abs(q_.xz-vec2(350.5,-77.)));float g_=e_.x*e_.y*max(dot(n,rd_),0.);if(g_>.004){vec2 c1=q_.xz*vec2(.22,.30);float x1=tex1(wn,c1+time*vec2(.021,.013)).b,x2=tex1(wn,c1*1.7-time*vec2(.017,.024)+.4).b;float ca=pow(1.-clamp(abs(x1-x2)*3.4,0.,1.),7.);col+=a*scol*g_*sunv(q_,vec3(0.,1.,0.))*(.10+1.9*ca);}}
#endif
 col+=a*S*mm*pow(max(1.-max(dot(b,V),0.),0.),3.)*.35;
 ${GO&&k<3?WETSH:` vec3 bw=normalize(mix(b,n,ww*.45)),R=reflect(-V,bw);float fr=.03+.97*pw5(max(1.-max(dot(V,bw),0.),0.)),oc=clamp(dot(irr,vec3(.4))*1.5,0.,1.);vec3 sk=skyc(normalize(vec3(R.x,abs(R.y)*.9+.05,R.z)));sk=mix(irr*.30,sk,smoothstep(-.05,.45,R.y)*oc);
#ifdef IC
 if(P.x<64.)sk=mix(envI(P,R),sk,max(smoothstep(58.,64.,P.x),smoothstep(63.,60.,-P.z)));
#endif

 col+=sk*(fr+.05*pl_)*(.05+.95*ww)*(1.-mm*.6);vec3 hv=normalize(V+sd);float gl=mix(14.,240.,ww);col+=S*pow(max(dot(bw,hv),0.),gl)*(gl+8.)*.0060*(.10+.90*ww)*(1.-.6*sand)*(1.-mm*.7)*smoothstep(0.,.1,dot(n,sd));`}
 if(lN>0){float lg=0.,lm_=1.;   // 숨의 빛이 따라갈 이 재질의 결
#if KIND==0
  lg=max(smoothstep(.40,.20,h*.62+h2*.38),smoothstep(.30,.14,h2)*.6);
#elif KIND==1
  lm_=smoothstep(.55,.95,st);lg=smoothstep(.42,.22,h);
#elif KIND==3
  lg=smoothstep(.40,.20,h2);
#else
  lg=max(smoothstep(2.,9.,length(fwidth(N))/max(length(fwidth(P)),1e-5)),smoothstep(.34,.18,h)*.45);
#endif
  lm_*=1.-mm;col+=lifeG(P,lg,lm_)*(.012+a*.9+mm*.22+lg*lm_*.06);}
#if defined(RU)&&KIND==1
 if(sf.y>0.){vec3 fc_=vec3(.60,.61,.60)*(S*(.25+.75*max(dot(normalize(b+vec3(0.,.5,0.)),sd),0.))+mix(irr,vec3(dot(irr,vec3(.33))),.35)*1.05)*mix(.50,1.,sf.z);col=mix(col,fc_,sf.y*mix(.42,.95,sf.z));}
#endif
#ifdef RU
 for(int i=0;i<lqN;i++){vec3 l_=lq[i].xyz-P;float d_=length(l_);if(d_<6.&&lq[i].w>0.){l_/=d_;float nl_=max(dot(b,l_)*.85+.15*dot(n,l_),0.)*smoothstep(-.05,.15,dot(n,l_));col+=vec3(1.,.50,.17)*(a+fr*ww*.5)*lq[i].w*nl_/(d_*d_+.035)*smoothstep(6.,2.5,d_);}}   // 등잔
#endif
 gl_FragColor=vec4(clamp(air(min(col,vec3(9.)),P),0.,9.),1.);}`});
 const mats={rrock:solid(0),rground:solid(1),rstone:solid(2)},plain=GO?solid(1,{FAR:1}):null;if(SC)mats.rcol=solid(0,{COL:1});if(plain)own.push(plain);   // plain: 폭포 둘레의 땅. 가파른 곳을 기둥 바위가 가리고 있어 깎인 비탈(cliff.js) 셈을 뺀 셰이더를 쓴다
 if(FO)mats.rwood=solid(3);const FA=FO?woodAir({H,U,COM,G}):null;if(IC)Object.assign(mats,X.mats,{rlime:solid(4),rwood:solid(3)});if(RU){mats.rwood=solid(3);mats.rwheel=solid(3,{WHEEL:1});mats.rlamp=new THREE.ShaderMaterial({uniforms:U,vertexShader:`varying vec3 P,N;void main(){P=position;N=normal;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,fragmentShader:COM+`uniform float lamp;varying vec3 P,N;void main(){vec3 V=normalize(cameraPosition-P),n=normalize(N);float f=max(dot(n,V),0.);
 // 유리 고리가 층층이 쌓인 렌즈. 여섯 면마다 볼록한 눈이 있고 lmp 방향으로 함께 돈다. 불이 없으면 거꾸로 맺힌 풍경만 보인다
 vec3 q=P-LPOS;float a=atan(q.z,q.x)-atan(lmp.z,lmp.x),pn=a/1.0472,pf=(fract(pn+.5)-.5)*1.0472*.72;vec2 e=vec2(pf,q.y);float rr=length(e),rg=.5+.5*cos(rr*70.),fr_=smoothstep(.47,.50,abs(fract(pn+.5)-.5))+smoothstep(.70,.74,abs(q.y));
 vec3 b=normalize(n+vec3(-n.z,0.,n.x)*(pf*.9+.22*sign(pf)*(rg-.5))+vec3(0.,e.y*.7+.22*sign(e.y)*(rg-.5),0.));vec3 R=refract(-V,b,.72);R=vec3(R.x,-R.y*1.3,R.z);
 vec3 bg=R.y>0.?skyc(normalize(R+1e-4))*.62:mix(vec3(.10,.085,.05),skyc(normalize(vec3(R.x,.02,R.z)))*.5,smoothstep(-.35,0.,R.y));vec3 rf=skyc(normalize(vec3(reflect(-V,b).x,abs(reflect(-V,b).y)+.02,reflect(-V,b).z)));
 vec3 c=bg*(.35+.45*rg)*vec3(.80,.95,.90)+rf*(.05+.9*pow(1.-f,4.))+scol*pow(max(dot(b,normalize(V+sd)),0.),180.)*.5*sun1(P+sd*.2);
 // 심지: 렌즈 가운데의 작은 불꽃을 눈길로 찾아 키워 보여 준다
 if(lamp>0.){vec3 ax=vec3(LPOS.x,0.,LPOS.z)-vec3(P.x,0.,P.z);vec2 vh=normalize(-V.xz);float side=abs(ax.x*vh.y-ax.z*vh.x),up=(P.y-V.y/max(length(V.xz),.05)*dot(ax.xz,vh))-LPOS.y;float fl=.94+.06*sin(time*9.+sin(time*3.7)*2.);
  float k=smoothstep(0.,.25,lamp),core=exp(-pow(side/(.03+.10*k),2.)-pow(up/(.06+.16*k),2.));float eye_=exp(-rr*rr*9.)*smoothstep(.75,1.,abs(cos(pn*3.14159265)));
  c+=vec3(1.,.55,.20)*(core*(1.2+3.2*k)+lamp*(.30+.9*rg*f)*(.35+1.1*f*f)+lamp*lamp*eye_*1.7)*fl;}
 c=mix(c,vec3(.055,.040,.022)+rf*.10+vec3(1.,.5,.18)*lamp*.08,min(fr_,1.)*.9);
 gl_FragColor=vec4(air(c,P),1.);}`})}
 // ---------- 물
 const ring=`vec3 flowN(vec2 q,vec2 f,float t){float a=fract(t),b=fract(t+.5);vec3 x=texture2D(wn,q-f*(a-.5)).xyz,y=texture2D(wn,q-f*(b-.5)+.37).xyz;return mix(x,y,abs(a*2.-1.));}`;
 const waterF=(refl,tide)=>COM+`uniform sampler2D wn;`+(IC?X.ENV:'')+SWELL+ring+`varying vec3 P;varying vec4 K,Q;varying vec3 I;${refl?'uniform sampler2D tDiffuse;':''}${refl&&!tide?'uniform sampler2D fo;':''}
void main(){vec2 f=(K.zw*2.-1.);float sp_=length(f);vec3 V=normalize(cameraPosition-P);float dist=distance(cameraPosition,P);vec3 a=flowN(P.xz*.34,f*.5,time*.55),b=flowN(P.xz*.95+.3,f*1.1,time*.8);vec2 n=((a.xy-.5)*.55+(b.xy-.5)*.7)*(${tide?'.045+.05*smoothstep(.45,.7,texture2D(wn,P.xz*.022+time*.006).b)':refl?'.05+.35*sp_+K.y*.5':'.12+.55*sp_+K.y*.9'});
 ${refl&&!tide?`vec2 e=P.xz-vec2(347.4,-77.);float r=length(e);n+=normalize(e+1e-4)*sin(r*7.-time*6.5)*exp(-r*.42)*.10;n+=normalize(e+1e-4)*sin(r*13.-time*9.)*exp(-r*.75)*.10;`:''}
 n+=ripple(P.xz)*.42+riffle(P);n*=1./(1.+dist*.03);vec3 N=normalize(vec3(n.x,1.,n.y));float F=.02+.98*pw5(max(1.-max(dot(N,V),0.),0.));float vis=sunv(P,vec3(0.,1.,0.));
 float d=K.x*${tide?'.6':'2.'};vec3 tr=exp(-d*vec3(2.1,.85,.95)*1.35);vec3 bed=vec3(.16,.145,.10)*(.16+1.6*vis*pw4(max(0.,1.-abs(b.z-a.z)*3.2))+.5*vis);vec3 body=mix(vec3(.007,.030,.029)*(.32+${RU?'.62':'2.6'}*vis),${RU?'bed*mix(1.,.42,vis)':'bed'},tr);
 ${tide?'body=vec3(.105,.080,.056)*(scol*vis*sd.y*1.1+skyc(vec3(0.,1.,0.))*.75)*mix(1.,.55,smoothstep(0.,.45,d));':''}vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 rf=${refl?`texture2D(tDiffuse,Q.xy/Q.w+n*vec2(.16,.28)).rgb`:`min(skyc(R)*.36,vec3(.85,.80,.74))*smoothstep(-.1,.5,R.y+.25)`};vec3 c=mix(body,rf,F);
 ${IC?`if(P.x<62.){float ek=smoothstep(62.,57.,P.x);vec3 up_=envI(P,vec3(0.,1.,0.)),bd=vec3(.055,.065,.070)*(.7+.6*b.z);c=mix(c,mix(mix(up_*vec3(.10,.34,.40),bd*(up_*1.1+scol*vis),exp(-d*vec3(2.2,.75,.6))),envI(P,R),F),ek);}`:''}vec3 hv=normalize(V+sd);c+=scol*vis*pow(max(dot(N,hv),0.),420.)*4.;
 float fk_=K.y;float tx=a.z*.55+b.z*.6;float foam=smoothstep(.98-fk_*1.05,1.18-fk_*.55,tx+fk_*.18);foam=max(foam,smoothstep(.05,.0,d)*.22*smoothstep(.45,.7,tx));${refl&&!tide?`{ // 떨어진 자리에서 끓은 거품이 바깥으로 밀려나며 성긴 그물로 풀리고 꺼진다
  float t1=fract(time*.8),t2=fract(time*.8+.5);vec2 o_=e/max(r,.2)*.42;vec4 F=mix(texture2D(fo,P.xz*1.25-o_*(t1-.5)),texture2D(fo,P.xz*1.25-o_*(t2-.5)+.37),abs(t1*2.-1.));float m=clamp(exp(-r*r*3.4)*1.15+exp(-r*1.5)*.42+(F.a-.5)*.35*smoothstep(2.6,.4,r),0.,1.)*smoothstep(2.8,1.2,r);foam=smoothstep(1.-m,1.75-m*.75,F.r*.6+F.g*.45)*(.55+.45*F.g)+exp(-r*r*5.)*.30;tx=.30+.60*F.g+.25*F.b;}`:''}c=mix(c,(scol*vis*.26+${IC?'mix(vec3(.30,.38,.45),envI(P,vec3(0.,1.,0.))*.62,smoothstep(62.,57.,P.x))':'vec3(.30,.38,.45)'})*(.45+.65*tx),clamp(foam,0.,1.)*.88);
 if(lN>0)c+=life(P)*.10;float al=${tide?'smoothstep(-.005,.030,d)*clamp(.55+F,0.,1.)':'clamp(smoothstep(0.,.10,d)*.75+F+foam,0.,1.)'};${RU&&!tide?'al*=smoothstep(20.,11.,dot(P.xz-vec2(410.,-78.),vec2(.61,-.79)));':''}gl_FragColor=vec4(max(air(c,P),0.),al);}`;
 yield;const W_=GO?(yield* makeFall({U,COM,IR,rocks:p.meshes.filter(m=>/^r(rock|ground|stone)$/.test(m.mat)&&!/_lod$/.test(m.name)).map(m=>m.geo)})):p.meshes.some(m=>m.mat==='rfall')?smallFall({U,COM,IR,...(IC?{amb:'vec3(.16,.36,.50)'}:{})}):null;if(W_){mats.rfall=W_.mat;own.push(...W_.own);if(GO){const B=bow({U,COM});own.push(B.geometry,B.material);G.add(W_.spray,W_.drops,W_.blow,B)}else if(IC){const F=iceFall({U,COM});own.push(...F.own);G.add(...F.out);for(const m of p.meshes)if(m.mat==='rfall')m.geo.setDrawRange(0,0)}else if(RU){const m=splash({U,COM},[347.33,14.42,-77.02],46,.62,.16);own.push(m.material);G.add(m)}}
 const waterG=refl=>COM+SWELL+waterP(H,refl);   // 협곡의 못과 개울
 mats.brook=new THREE.ShaderMaterial({uniforms:U,transparent:true,
  vertexShader:`attribute vec4 col;varying vec3 P;varying vec4 K;void main(){P=position;K=col;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:GO?waterG(false):waterF(false).replace('varying vec4 K,Q;varying vec3 I;','varying vec4 K;')});
 // 여울과 개울: 받은 물 형상에서 흐름을 풀어 새 형상과 물길의 돌을 만든다(brook.js)
 const bm=p.meshes.find(m=>m.mat==='brook'),BK=bm&&LINEZ.includes(H.zone||'gorge')?yield* brooks(H.zone||'gorge',bm.geo,p.meshes.filter(m=>/^(rground|rlime)$/.test(m.mat)&&!/_lod$/.test(m.name)).map(m=>m.geo).concat(LP?[LP.bed]:[]),p.meshes.filter(m=>/^r(rock|stone)$/.test(m.mat)&&!/_lod$/.test(m.name)).map(m=>m.geo).concat(LP?[LP.geo]:[]),(x,y)=>p.walk?.z(x,y)):null;
 if(BK){if(!U.fo){const[ft,fo]=maps();ft.dispose();U.fo={value:fo};own.push(fo)}
  mats.stream=new THREE.ShaderMaterial({uniforms:U,transparent:true,vertexShader:brookV,fragmentShader:COM+(IC?X.ENV:'')+brookF(IC?{deep:'vec3(.026,.098,.100)',hill:'vec3(.075,.085,.055)',mud:'1.1',cave:1}:RU?{deep:'vec3(.022,.060,.055)',hill:'vec3(.090,.075,.050)',bed:'bk*=smoothstep(402.,391.,P.x);',end:'al*=smoothstep(20.,11.,dot(P.xz-vec2(410.,-78.),vec2(.61,-.79)));'}:{deep:'vec3(.018,.078,.078)',hill:'vec3(.070,.080,.052)',end:'{vec2 e_=P.xz-vec2(165.35,-66.);float a_=dot(e_,vec2(.821,-.571));al*=smoothstep(.12,-.22,a_)*mix(1.,smoothstep(1.25,.90,abs(dot(e_,vec2(.571,.821)))),smoothstep(-1.4,-.5,a_));}'})});
  if(BK.jet.length){const m=spatter({U,COM},BK.jet);own.push(m.material);G.add(m)}
  if(BK.rocks)yield* stamp(BK.rocks,h,sh.image.data,H.sundir)}
 const pool=function*(geo,tide){
  // 협곡의 못은 흐름을 풀어 정점에 적어 둔다: 떨어진 자리에서 솟아 물목으로 빠진다. 돌이 솟은 칸은 막힌 것으로 본다
  if(GO)yield* flow(geo,{x0:170,z0:-84.5,s:.33,src:[174.2,-73.4],q:4.2,jet:1.1,decay:.11,riff:.7,out:x=>x>205.2,
   dry:(x,z)=>x>172.3&&x<205&&hAt(x,-z)>0&&!(x>194.6&&x<200.4&&Math.abs(-z-75.1)<2.2)});
  const y=geo.attributes.position.getY(0),R_=GO?52:tide?72:24,g=geo.clone(),a=g.attributes.position,l=new Float32Array(a.count*3),box=new THREE.Box3();
  for(let i=0;i<a.count;i++){l[i*3]=a.getX(i);l[i*3+1]=-a.getZ(i);l[i*3+2]=a.getY(i)-y;box.expandByPoint(new THREE.Vector3(a.getX(i),a.getY(i),a.getZ(i)))}
  g.setAttribute('position',new THREE.BufferAttribute(l,3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(a.count*3).map((_,i)=>i%3===2?1:0),3));g.computeBoundingSphere();
  const m=new Reflector(g,{textureWidth:GO?768:1024,textureHeight:GO?432:576,multisample:0,clipBias:.01,shader:{name:'pool',uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null}},
   vertexShader:(GO?FIELD+SWELL+'uniform float time;'+BOIL:'')+`uniform mat4 textureMatrix;attribute vec4 col;varying vec4 K,Q;varying vec3 P;
void main(){K=col;Q=textureMatrix*vec4(position,1.);P=(modelMatrix*vec4(position,1.)).xyz;${GO?'vec2 g_;P.y+=swell(P.xz,g_)*smoothstep(0.,.06,K.x)+boil(P.xz,time)*smoothstep(0.,.3,K.x);':''}gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
   fragmentShader:GO?waterG(true):waterF(true,tide).replace('varying vec3 I;','')}});
  for(const k of Object.keys(U))if(!m.material.uniforms[k])m.material.uniforms[k]=U[k];
  m.material.transparent=true;m.rotation.x=-Math.PI/2;m.position.y=y;m.camera.layers.set(2);own.push(m);
  // 반사는 가까우면 두 화면에 한 번 다시 그린다. 물이 화면 안에 없으면 그리지 않고, 다시 보이는 첫 화면에서 곧바로 그린다
  const f=m.onBeforeRender,pc=GO?U.ctr.value:g.boundingSphere.center.clone().applyMatrix4((m.updateMatrixWorld(),m.matrixWorld)),fs=new THREE.Frustum(),pm=new THREE.Matrix4();let fr=0;box.min.y-=.2;box.max.y+=.3;
  m.onBeforeRender=(r,s,c)=>{const d=c.position.distanceToSquared(pc);if(d>=R_*R_)return;
   if(!fs.setFromProjectionMatrix(pm.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)).intersectsBox(box)){fr=0;return}
   if((fr++)%(d<30*30?2:4))return;
   // 물이 둘 보이면 반사를 서로 다른 화면에 그린다
   if(fr>1&&rfT===U.time.value){fr--;return}rfT=U.time.value;
   // 거울에 비치는 것은 늘 물보다 위에 있다. 바다보다 높은 못에는 바다가 비칠 자리가 없으니 뺀다
   const hid=[];if(!tide)for(const o of s.children)if(o.visible&&o.renderOrder===-2&&o.layers.mask&4){o.visible=false;hid.push(o)}
   f.call(m,r,s,c);for(const o of hid)o.visible=true};
  return m};
 // ---------- 식물: 원본 몇 가지를 자리마다 돌리고 키우고 휘어 놓는다
 // 그 식물의 길이(m): 휘는 각도를 길이에 견주어 준다
 const tall=k=>{let m=.01;for(const n in B)if(n.replace(/(\d+)(_lod)?$/,'')===k){const a=B[n].attributes.position.array;for(let i=0;i<a.length;i+=3)m=Math.max(m,a[i]*a[i]+a[i+1]*a[i+1]+a[i+2]*a[i+2])}return Math.sqrt(m)};
 const leafM=k=>new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,alphaToCoverage:!/^(grass|turf|tuft)$/.test(k),defines:{GR:/^(grass|turf|tuft)$/.test(k)?1:0,VI:k==='vine'?1:0,FE:k==='fern'||k==='broad'?1:0,HT:tall(k).toFixed(3)},vertexShader:FIELD+BODY+`attribute vec3 iP,iN,iL;attribute vec4 iC;${/^(grass|turf|tuft)$/.test(k)?'attribute vec3 eP;':''}varying vec3 P,N,I;varying vec2 T;varying float R,Hh;uniform float time;void main(){float y=iC.x*6.28318,s=iC.y*2.,c=cos(y),d=sin(y);vec3 p=position${/^(grass|turf|tuft)$/.test(k)?'+eP*iC.w':''},q=normal;if(FE==1){float r1=iP.x*7.3+iP.z*3.1,r2=iP.x*2.9-iP.z*8.3,a0=atan(p.z,p.x),l0=length(p.xz),a1=.30*sin(2.*a0+r1)+.20*sin(3.*a0+r2),l1=1.+.26*sin(a0+r2)+.14*sin(2.*a0-r1);p=vec3(cos(a0+a1)*l0*l1,p.y*(1.+.16*sin(a0+r1)),sin(a0+a1)*l0*l1);float c_=cos(a1),s_=sin(a1);q=vec3(q.x*c_-q.z*s_,q.y,q.x*s_+q.z*c_);}if(VI==1){float r1=iP.x*7.3+iP.z*3.1,r2=iP.x*2.9-iP.z*8.3;p.z+=.15*sin(p.y*2.4+r1)*-p.y;p.x+=.05*sin(p.y*3.1+r2)*-p.y;p.y*=1.+.28*sin(r2+position.z*2.);}p=vec3(p.x*c+p.z*d,p.y,p.z*c-p.x*d);q=vec3(q.x*c+q.z*d,q.y,q.z*c-q.x*d);
  vec3 n=normalize(iN),t=normalize(cross(n,vec3(0.,0.,1.))),b=cross(t,n);p=(t*p.x+n*p.y+b*p.z)*s;q=t*q.x+n*q.y+b*q.z;P=iP+p;float e=abs(position.y);vec2 w=vec2(sin(time*1.3+iP.x*.8+iP.z*.5+position.x*3.),cos(time*1.1+iP.z*.9+position.z*3.))+.5*vec2(sin(time*3.7+iP.x*4.+position.y*6.),cos(time*3.1+iP.z*5.));float near=exp(-distance(iP.xz,vec2(174.,-73.))*.16);P.xz+=w*e*e*(GR==1?.16:.045)*(1.+2.*near)*(VI==1?.35:1.);if(gOn>.5||bodyS.w>.5&&abs(iP.x-bodyS.x)<8.5&&abs(iP.z-bodyS.z)<8.5){   // 바람이 없으면 몸이 닿지 않는 먼 포기는 셈하지 않는다
  // 바람과 몸에 휜다: 뿌리에서 잰 길이만큼 각도를 주어 둥글게 눕히므로 뿌리는 붙어 있고 줄기 길이가 늘지 않는다. 땅에 가까울수록 덜 돌아가 땅을 뚫지 않는다
  float hs=fract(iP.x*3.71+iP.z*5.13+iC.x*7.);vec3 g_=sway(iP+n*.2,(GR==1?13.:VI==1?6.:9.5)*(.72+.56*hs)),f_=vec3(g_.x,0.,g_.z)*((GR==1?.92:VI==1?.36:.80)*(.72+.56*fract(hs*7.3)));float L=length(p),k=min(L/(HT*s),1.);
  // 걷는 몸: 포기마다 조금씩 어긋나고(hs) 잎 끝일수록 늦게(k) 따라온다. 길로 뻗은 잎이 먼저 밀리게 뿌리가 아니라 잎의 가운데쯤에서 읽는다. 발보다 많이 높거나 낮은 비탈의 풀은 덜 움직인다
  float hy_=iP.y-(VI==1?L*.6:0.)-bodyS.y;vec4 b_=wake(iP+(VI==1?vec3(0.):p*.62),GR==1?0.:1.,hs*.055+k*(GR==1?.030:.085))*smoothstep(3.6,2.1,abs(hy_-.3))*(${k==='broad'?'.62':'VI==1?.75:FE==1?.66+.40*hs:1.'});${k==='broad'?'b_/=1.+.7*length(b_.xy);':''}f_+=vec3(b_.x,0.,b_.y);
  float B_=length(f_);
#if GR==0
  if(B_<=.003)P+=part(P,.95)*smoothstep(.05,.5,length(P-iP));   // 눈앞의 잎은 옆으로 비킨다
#endif
  if(B_>.003){vec3 u=f_-n*dot(f_,n);u/=max(length(u),1e-4);vec3 ax=VI==1?-n:n;float F=1.32*(1.-exp(-B_))*k*(FE==1?.78+.44*fract(sin(floor(atan(position.z,position.x)*4.)*7.1+iC.x*50.)*43.7):.85+.3*fract(position.x*37.+position.z*53.));
   F+=k*k*.055*min(length(g_),1.4)*(sin(tF*(11.+6.*hs)+position.x*17.+position.z*13.+hs*40.)+.6*sin(tF*(19.+9.*hs)-position.x*11.+position.z*19.+hs*70.));   // 끝의 떨림: 포기마다 빠르기가 다르다
   F+=k*k*.085*min(length(b_.zw)*.16,1.)*sin(tF*(GR==1?27.:19.)+position.x*19.+position.z*15.+hs*40.);
   float x_=dot(p,u),y_=dot(p,ax),a0=atan(y_,x_+(abs(x_)+abs(y_)<1e-5?1e-4:0.)),ac=max(a0,.02),da=F>0.?ac*(1.-exp(-F/ac)):F*.5,rr=length(vec2(x_,y_))*(abs(da)>.01?sin(da)/da:1.);
#if GR==0
   {vec3 e_=P+u*(rr*cos(a0-da)-x_)+ax*(rr*sin(a0-da)-y_);P+=part(e_,.95)*smoothstep(.05,.5,length(e_-iP));}
#endif
   P+=u*(rr*cos(a0-da)-x_)+ax*(rr*sin(a0-da)-y_);float cs=cos(2.*da),sn=sin(2.*da),qx=dot(q,u),qy=dot(q,ax);q+=u*(qx*cs+qy*sn-qx)+ax*(qy*cs-qx*sn-qy);}}N=q;I=iL;T=uv;R=iC.z;Hh=position.y;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
  fragmentShader:leafF(COM,IR,RU,k,IC)});
 const leafX=k=>{const m=leafM(k);m.vertexShader=leafV(m.vertexShader);return m};   // 잎마다 다른 값을 넘기는 줄을 끼운다
 // 길섶에 더 심은 식물을 있는 묶음에 끼워 넣는다(verge.js). 새 묶음이 없으므로 호출은 그대로다
 {const L=p.meshes.filter(m=>m.mat==='inst').map(m=>{const a=m.geo.attributes;return{m,name:m.name,P:a.position.array,N:a.normal.array,C:a.col.array,E:a.irr.array}}),put=v=>{const g=v.m.geo,A=(n,x,s,t)=>g.setAttribute(n,new THREE.BufferAttribute(x,s,t));A('position',v.P,3);A('normal',v.N,4,true);A('col',v.C,4,true);A('irr',v.E,4,true)};if(yield* planting(H.zone,L))for(const v of L)if(v.n)put(v);if(SC)yield* SC.plants(L.map(v=>v.n?v:{name:v.name,P:v.P,C:v.C}))}
 const B={},LM={},far=[];for(const m of p.meshes)if(m.mat==='base')B[m.name]=m.geo;
 // 걷는 이가 스치는 식물 자리(act/brush.js 가 읽는다): [x,y,z,종류 0 고사리 1 넓은잎 2 덩굴]
 G.userData.touch=[];for(const m of p.meshes){const k=m.mat==='inst'?['fern','broad','vine'].indexOf(m.name.replace(/\d+$/,'')):-1;if(k>=0){const a=m.geo.attributes.position.array;for(let i=0;i<a.length;i+=3)G.userData.touch.push(a[i],a[i+1],a[i+2],k)}}
 // 계단과 디딤돌: 돌마다 제 자리를 정점에 적는다(steps.js)
 if(tour){const L=p.meshes.filter(m=>m.mat==='rstone'&&m.geo.index),A=yield* tread(L.map(m=>({P:m.geo.attributes.position.array,I:m.geo.index.array,N:m.geo.attributes.normal.array,E:m.geo.attributes.irr.array,lod:/lod/.test(m.name)})),tour);L.forEach((m,i)=>m.geo.setAttribute('st',new THREE.BufferAttribute(A[i],4)))}
 if(CO&&p.walk){const w=p.walk,z0=w.z;w.z=(x,y)=>CO.hit(x,y)?null:z0.call(w,x,y)}   // 새 기둥 속으로 걸어 들어가지 못하게
 for(const q of[FT,SK])if(q&&p.walk){const w=p.walk,z0=w.z;w.z=(x,y)=>q.hit(x,y)?null:z0.call(w,x,y)}
 if(SC&&p.walk){const w=p.walk,z0=w.z;w.z=(x,y)=>{if(SC.hit(x,y))return null;const z=z0.call(w,x,y);return z==null?z:z+SC.rise(x,y)}}
 for(const[q,m,k]of[[CO,'rrock','모퉁이'],[LP,'rrock','폭포턱'],[SC?.rock,'rcol','무더기'],[SC?.soil,'rground','흙턱'],[FT,'rrock','받침돌'],[SK,'rrock','속심']])if(q){const g=new THREE.BufferGeometry(),A=(n,a,k,t)=>g.setAttribute(n,new THREE.BufferAttribute(a,k,t));A('position',q.pos,3,false);A('normal',q.nor,4,true);A('col',q.col,4,true);A('irr',q.irr,4,true);g.setIndex(new THREE.BufferAttribute(q.idx,1));const o=new THREE.Mesh(g,mats[m]);o.userData.k=k;if(m==='rcol')o.renderOrder=-.5;o.layers.enable(1);G.add(o)}   // mk 를 적지 않는다: 가려짐 표의 이름표(vis.js 의 sign)가 달라지지 않게 한다
 if(FO){const g=yield* splinters(p.meshes);if(g)p.meshes.push({name:'가시',mat:'rwood',tag:'통나무 가시',geo:g})}   // 다른 이름을 주어 vis.js 의 형상 서명에서 빠지게 한다(섞이면 가림 표가 통째로 꺼진다)
 if(BK){const w=new THREE.Mesh(BK.water,mats.stream);w.renderOrder=1;w.userData.mk='stream';w.layers.enable(2);G.add(w);if(BK.rocks){const o=new THREE.Mesh(BK.rocks,mats.rrock);o.userData.mk='streamrock';G.add(o)}}
 const add=[];for(const m of p.meshes){yield;if(m.mat==='base')continue;if(BK&&m===bm){if(!BK.rest)continue;const o=new THREE.Mesh(BK.rest,mats.brook);o.userData.mk='brook';o.renderOrder=1;G.add(o);continue}if(m.mat==='pool'||m.mat==='tide'){G.add(yield* pool(m.geo,m.mat==='tide'));continue}
  if(m.mat==='inst'){const k=m.name.replace(/\d+$/,''),g=new THREE.InstancedBufferGeometry(),b=B[m.name],a=m.geo.attributes;g.index=b.index;for(const q of['position','normal','uv'])g.setAttribute(q,b.attributes[q]);g.setAttribute('iD',leafId(b,k));if(/^(grass|turf|tuft)$/.test(k))g.setAttribute('eP',b.userData.eP??=new THREE.BufferAttribute(ears(b.attributes.position,b.attributes.uv,5),3));const I=(x,s,n)=>new THREE.InstancedBufferAttribute(x,s,n);g.setAttribute('iP',I(a.position.array,3));g.setAttribute('iN',I(a.normal.array,4,true));g.setAttribute('iC',I(a.col.array,4,true));g.setAttribute('iL',I(a.irr.array,4,true));g.instanceCount=a.position.count;a.position.needsUpdate=true;m.geo.computeBoundingSphere();const o=new THREE.Mesh(g,LM[k]??=leafX(k));g.boundingSphere=m.geo.boundingSphere.clone();g.boundingSphere.radius+=1.5;o.layers.set(1);o.userData.mk='식물 '+k;o.userData.far=k==='grass'||k==='flower'?48:k==='turf'||k==='tuft'?150:k==='vine'?80:95;far.push(o);G.add(o);const b2=B[m.name+'_lod'];if(b2){const g2=new THREE.InstancedBufferGeometry();g2.index=b2.index;for(const q of['position','normal','uv'])g2.setAttribute(q,b2.attributes[q]);g2.setAttribute('iD',leafId(b2,k,1));if(g.attributes.eP)g2.setAttribute('eP',b2.userData.eP??=new THREE.BufferAttribute(ears(b2.attributes.position,b2.attributes.uv,3),3));for(const q of['iP','iN','iC','iL'])g2.setAttribute(q,g.attributes[q]);g2.instanceCount=g.instanceCount;g2.boundingSphere=g.boundingSphere;const o2=new THREE.Mesh(g2,o.material);o2.layers.set(1);o2.userData={mk:o.userData.mk+' 먼',far:o.userData.far,near:o};o.userData.lod=1;far.push(o2);G.add(o2)}continue}
  const o=new THREE.Mesh(GO&&m.mat==='rfall'?(yield* fallGeo(m.geo)):m.geo,plain&&m.mat==='rground'&&(m.geo.boundingSphere||(m.geo.computeBoundingSphere(),m.geo.boundingSphere)).center.x>152?plain:mats[m.mat]);o.userData.mk=m.tag||m.mat;o.userData.nm=m.name;if(m.tag){o.userData.far=16;far.push(o)}if(m.mat==='rfall')o.renderOrder=2;if(m.mat==='brook'||m.mat==='spring')o.renderOrder=1;G.add(o)}
 const lods=[];let last=null;for(const o of G.children){const k=o.userData.mk,n=o.userData.nm||'';if(k==='rfall'||k==='brook'||k==='rwood'||k==='rlamp')o.layers.enable(2);if(!/^(r(rock|ground|stone|wood)|rice)$/.test(k||''))continue;const g=o.geometry;g.boundingSphere||g.computeBoundingSphere();const s=g.boundingSphere,d=RU?Math.min(Math.hypot(s.center.x-350.5,s.center.z+77)-s.radius,Math.hypot(s.center.x-405,s.center.z+97)-s.radius-22):s.center.distanceTo(U.ctr.value)-s.radius;
  if(n==='gravel'){o.userData.far=64;far.push(o)}else if(n.endsWith('_lod')){lods.push([last,o]);o.userData.re=d<26;if(last)last.layers.disable(2)}else{last=o;if(d<(RU?{rrock:-99,rstone:-99,rground:12}:{rrock:18,rstone:18,rground:-2})[k])o.layers.enable(2)}}
 for(const o of lods.flat())if(o)o.userData.lo=1;
 // 멀어서 저수조 굴을 그리지 않을 때 돌문 안을 어둡게 막는다
 const plug=new THREE.Mesh(new THREE.PlaneGeometry(3.6,4),new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,vertexShader:`varying vec3 P;void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,fragmentShader:COM+`varying vec3 P;void main(){gl_FragColor=vec4(air(vec3(.012,.012,.011),P),1.);}`}));plug.userData.go=GO;plug.position.set(202.1,27.9,-70.6);plug.lookAt(202.1-.8,27.9,-70.6-.6);G.add(plug);
 if(FA)own.push(...FA.own);own.push(plug.material,...Object.values(mats),...Object.values(LM));
 G.traverse(o=>{if(!IC||!o.isMesh)return;const s=o.geometry.boundingSphere;o.userData.cave=s&&s.center.x+s.radius<43?1:s&&s.center.x-s.radius*.6>66?2:0});if(IC)own.push(...X.own);const CV=IC?G.children.filter(o=>o.userData.cave):[];
 return{group:G,mats,own,uniforms:U,glsl:{COM,TRI,IR},info:H,px(v){U.px.value=v},tick(t,c,cut=1){if(GO)W_.tick();plug.visible=GO&&plug.position.distanceTo(c)>24;for(let i=0;i<lods.length;i++){const a=lods[i][0],b=lods[i][1],s=a.geometry.boundingSphere,d=s.center.distanceTo(c)-s.radius,o=a.userData.on=d<(a.userData.on?33:30);a.visible=o;b.layers.mask=(o?0:1)|(b.userData.re?4:0)}FA?.tick(t,c);if(IC){X.tick(t,c);for(let i=0;i<CV.length;i++){const u=CV[i].userData;u.hide=u.cave===1?c.x>112:c.x<24}}for(let i=0;i<far.length;i++){const o=far[i],g=o.geometry,d=g.boundingSphere.center.distanceTo(c)-g.boundingSphere.radius;const w_=o.userData.near;if(o.userData.lod)o.userData.on=d<(o.userData.on?5.5:4);const lim=o.userData.far*cut;o.visible=d<lim&&(w_?!w_.userData.on:o.userData.lod?o.userData.on:true);if(g.isInstancedBufferGeometry){g.userData.n??=g.instanceCount;g.instanceCount=Math.max(1,Math.round(g.userData.n*(o.userData.far<60?Math.min(1,1.0-d/lim):Math.min(1,1.5-d/lim))))}}if(IC)for(let i=0;i<CV.length;i++){const o=CV[i],u=o.userData;if(u.hide)o.visible=false;else if(!u.far&&!u.lo)o.visible=true}}}}
