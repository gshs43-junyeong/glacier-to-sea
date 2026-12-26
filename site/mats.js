// 재질. 모두 세계 좌표로 질감을 입혀 구역 경계에서 무늬가 끊기지 않는다.
import * as THREE from 'three';
import {FU} from './act/field.js';
import {tubeMat} from './tunnel.js';
const FAR=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);FAR.needsUpdate=true;   // 등대 그림자의 빈 자리(가림 없음)
const T0={value:0};FU.tF=T0;
export const U={...FU,time:T0,wheel:{value:0},lamp:{value:0},lmp:{value:new THREE.Vector4(0,0,1,0)},lmpS:{value:FAR},lq:{value:[0,1,2,3].map(()=>new THREE.Vector4())},lqN:{value:0},fpA:{value:Array.from({length:14},()=>new THREE.Vector4())},fpN:{value:0},wn:{value:null},rc:{value:null},rn:{value:null},sc:{value:null},sn:{value:null},sun:{value:new THREE.Vector3(.8,.4,.3)},under:{value:0},undc:{value:new THREE.Vector3(.012,.03,.036)},tsh:{value:null},tshM:{value:new THREE.Matrix4().set(0,0,0,2,0,0,0,2,0,0,0,2,0,0,0,1)}};   // tsh: 숲 나무의 그림자(tree.js 가 채운다)
export const SHADOW=`uniform highp sampler2DShadow tsh;uniform mat4 tshM;
float treeShadow(vec3 P){vec3 q=(tshM*vec4(P,1.)).xyz;if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.))))return 1.;vec2 s=.85/vec2(textureSize(tsh,0));q.z-=.0009;

#if defined(MIR)||defined(LODI)&&LODI>0
 return(textureLod(tsh,q+vec3(-s.x,-s.y,0.),0.)+textureLod(tsh,q+vec3(s.x,s.y,0.),0.))*.5;}
#else
 return(textureLod(tsh,q+vec3(-s.x,-s.y,0.),0.)+textureLod(tsh,q+vec3(s.x,-s.y,0.),0.)+textureLod(tsh,q+vec3(-s.x,s.y,0.),0.)+textureLod(tsh,q+vec3(s.x,s.y,0.),0.))*.25;}
#endif
`;
const NOISE=`float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}`;
// tex1, lodP: 바위와 땅의 무늬(1024 점 그림)를 한 번에 읽는다. 비스듬한 면에서 여러 번 겹쳐 읽는(비등방) 대신 한 화소가 덮는 넓이의 평균으로 단계를 정하고, 긴 쪽으로 한 단계 넘게 거칠어지지 않게 한다
export const SKY=`uniform vec3 sun;float pw2(float x){return x*x;}float pw4(float x){x*=x;return x*x;}float pw5(float x){float y=x*x;return y*y*x;}vec3 pw4(vec3 x){x*=x;return x*x;}vec3 pw5(vec3 x){vec3 y=x*x;return y*y*x;}
#ifndef attribute
float lodT(float a,float b){return .5*log2(max(max(sqrt(a*b),max(a,b)*.25),1e-16))+10.;}
float lodP(vec3 p){vec3 X=dFdx(p),Y=dFdy(p);return lodT(dot(X,X),dot(Y,Y));}
vec4 tex1(sampler2D t,vec2 p){vec2 X=dFdx(p),Y=dFdy(p);return textureLod(t,p,lodT(dot(X,X),dot(Y,Y)));}
#endif
vec3 skyc(vec3 d){float y=max(d.y,0.),s=max(dot(d,sun),0.),s6=pw2(s*s*s),low=1.-smoothstep(.12,.7,sun.y);
 vec3 z=mix(vec3(.09,.25,.62),vec3(.09,.21,.52),low),hz=mix(vec3(.55,.75,.98),mix(vec3(.62,.70,.86),vec3(1.5,.86,.42),pow(s,1.6)),low);
 return mix(hz,z,1.-exp(-y*3.2))+vec3(1.,.66,.36)*(s6*.28+pw4(s6*s6)*.6)*(1.-exp(-(d.y+.12)*14.));}`;
// 등대 빛이 닿는 자리. lmp = (수평 방향 x·z, y 는 등롱 안의 불빛, 세기), lmpS = 렌즈에서 본 거리 네 면(act/ruins.js 가 한 번 그린다). 세기가 0이면 아무 일도 하지 않는다
export const LAMP=`uniform vec4 lmp;uniform sampler2D lmpS;const vec3 LPOS=vec3(441.,28.62,-62.);
float lampSh(vec3 v,float d){vec2 a=abs(v.xz);float x_=step(a.y,a.x),m=max(max(a.x,a.y),1e-3);vec2 f=x_>.5?vec2(v.x>0.?0.:1.,0.):vec2(v.z>0.?0.:1.,1.);float r=x_>.5?v.z*sign(v.x):-v.x*sign(v.z);vec2 q=vec2(r/m,v.y/m/.5);if(abs(q.y)>.98)return 1.;
 q=(q*vec2(.996,.99)*.5+.5+f)*.5;vec2 e=vec2(.6/2048.,.6/1024.);float b=d*.985-.35;return(step(b,textureLod(lmpS,q+e,0.).r*400.)+step(b,textureLod(lmpS,q-e,0.).r*400.)+step(b,textureLod(lmpS,q+vec2(e.x,-e.y),0.).r*400.)+step(b,textureLod(lmpS,q+vec2(-e.x,e.y),0.).r*400.))*.25;}
float lampAt(vec3 p,out vec3 v){v=p-LPOS;float d=length(v);v/=max(d,.01);float k=dot(v.xz/max(length(v.xz),1e-3),lmp.xz),a=1.-abs(k),h=exp(-a*300.)+.12*exp(-a*40.);if(h<.004)return 0.;h*=k>0.?1.:.42;
 h*=exp(-pow((v.y+.02)/.15,2.))+.42*smoothstep(.12,-.05,v.y)*smoothstep(-1.,-.2,v.y);h*=1./(1.+d*d*.00016)*smoothstep(230.,150.,d);return h<.003?0.:lmp.w*h*lampSh(v,d);}
`;
export const AIR=SKY+LAMP+`uniform float under;uniform vec3 undc;
vec3 air(vec3 c,vec3 p){
#ifndef attribute
 if(lmp.w+lmp.y>0.){vec3 w,n=cross(dFdx(p),dFdy(p));float e=lmp.w>0.?lampAt(p,w):0.;{vec3 q=p-LPOS;float d2=dot(q,q);if(d2<90.){w=q/sqrt(d2+.01);e+=lmp.y*.55/(1.+d2*.55)*smoothstep(90.,30.,d2);}}if(e>0.){float l=dot(n,n)>1e-14?max(dot(normalize(n),-w),0.):.5;c+=vec3(1.,.62,.27)*(c*30./(1.+11.*dot(c,vec3(.3,.5,.2)))+.03)*e*(.10+.90*l);}}   // 면의 방향은 이웃 점과의 차이로 구한다(꼭짓점 셰이더에는 없다)
#endif
 vec3 v=p-cameraPosition;float d=length(v);vec3 r=v/max(d,1e-3);float f=(1.-exp(-d*mix(.0032,.010,under)))*mix(1.,.35,under);r.y=max(r.y,.03);return mix(c,mix(min(skyc(normalize(r))*.92,vec3(.92,.78,.68)),undc,under),f);}`;
// 해가 비치는 방향은 서쪽으로 갈수록 낮아진다 (layout.py 의 SUN 과 같은 값)
const SUNX=`vec3 sunAt(float x){vec3 a=normalize(vec3(.78,.58,.34)),b=normalize(vec3(.80,.40,.30)),c=normalize(vec3(.93,.24,.12));return normalize(mix(mix(a,b,smoothstep(95.,125.,x)),c,smoothstep(290.,330.,x)));}
vec3 sunCol(float x){return mix(vec3(3.6,3.0,2.3),vec3(4.0,2.55,1.35),smoothstep(250.,340.,x));}`;
// 세 방향 투영: 몫이 4 % 가 안 되는 방향은 읽지 않는다. 몫에서 그만큼 뺀 뒤 다시 나누므로 끊기는 자리가 없다
const TRI=`vec4 tri(sampler2D t,vec3 p,vec3 w){w=max(w-.04,0.);w/=w.x+w.y+w.z;vec4 r=vec4(0.);float l=lodP(p);if(w.x>0.)r+=textureLod(t,p.zy,l)*w.x;if(w.y>0.)r+=textureLod(t,p.xz,l)*w.y;if(w.z>0.)r+=textureLod(t,p.xy,l)*w.z;return r;}
vec3 triN(sampler2D t,vec3 p,vec3 w,out float h){w=max(w-.04,0.);w/=w.x+w.y+w.z;vec3 r=vec3(0.),c;float l=lodP(p);h=0.;if(w.x>0.){c=textureLod(t,p.zy,l).xyz;h=c.z*w.x;r=vec3(0.,c.y-.5,c.x-.5)*w.x;}if(w.y>0.){c=textureLod(t,p.xz,l).xyz;h+=c.z*w.y;r+=vec3(c.x-.5,0.,c.y-.5)*w.y;}if(w.z>0.){c=textureLod(t,p.xy,l).xyz;h+=c.z*w.z;r+=vec3(c.x-.5,c.y-.5,0.)*w.z;}return r;}`;
const VS=`attribute vec4 col;attribute vec4 lit;varying vec3 P,N;varying vec4 K_;varying float L_;void main(){P=position;N=normal;K_=col;L_=lit.x;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
export function ground(){return new THREE.ShaderMaterial({uniforms:U,vertexShader:VS,fragmentShader:NOISE+SHADOW+AIR+SUNX+TRI+`varying vec3 P,N;varying vec4 K_;varying float L_;uniform sampler2D rc,rn,sn,wn;
void main(){vec4 K=clamp(K_,0.,1.);K.y=max(K.y,smoothstep(86.,102.,P.x)*smoothstep(192.,150.,P.x)*smoothstep(.45,.75,normalize(N).y)*(1.-K.z)*.72);   // 온천 단구에서 협곡까지: 불러온 땅은 푸른데 원경만 흙빛이던 것을 맞춘다
 float Li=clamp(L_,0.,1.);if(Li>0.)Li*=treeShadow(P);vec3 n=normalize(N),w=pw5(abs(n));w/=w.x+w.y+w.z;float h,h2;vec3 d=triN(rn,P*.33,w,h),d2=triN(rn,P*.061+2.7,w,h2);
 // 멀어질수록 잔무늬를 줄이고 큰 결과 지층, 골을 남긴다
 float D_=distance(cameraPosition,P),fa=smoothstep(22.,115.,D_);vec2 rd=vec2(dot(P,vec3(.7,.25,.66)),dot(P,vec3(-.6,.3,.74)));float m1=texture2D(rn,P.xz*.0067+.2).z*.6+texture2D(rn,rd*.0163).z*.4,ly=texture2D(rn,vec2(dot(P.xz,vec2(.6,.8))*.004,P.y*.052+m1*.35)).z,gu=texture2D(wn,vec2(dot(P.xz,vec2(.021,.017)),P.y*.006)).b;
 float hl=clamp(.5+(m1-.5)*1.5+(ly-.5)*.9*(1.-n.y)+(gu-.5)*.7*(1.-n.y),0.,1.);h2=mix(h2,mix(hl,h2,.08),fa);d2*=1.-.92*fa;vec3 b=normalize(n+d*1.3+d2*.9);
 vec3 a=vec3(dot(tri(rc,P*.33,w).rgb,vec3(.333)))*vec3(.62,.62,.58)*(.45+.7*h2);float up=b.y;
 a=mix(a,mix(vec3(.075,.062,.045),vec3(.13,.11,.08),h),smoothstep(.62,.9,up+(h2-.5)*.4)*(1.-K.z)*.8);
 float veg=K.y*smoothstep(.45,.8,up+(h-.5)*.5)*smoothstep(.15,.6,h2+K.x*.3+.25);a=mix(a,mix(vec3(.035,.062,.012),vec3(.12,.155,.035),h*.7+h2*.4),veg*.92);
 // 유적 둘레의 원경 땅: 이웃한 rground 와 풀빛, 모래빛을 맞춘다. 맞추지 않으면 구역 경계가 직선으로 드러난다
 {float ru_=smoothstep(70.,42.,distance(P.xz,vec2(372.,-62.)));if(ru_>0.){a=mix(a,mix(vec3(.052,.046,.017),vec3(.185,.158,.062),clamp(h*.7+h2*.5-.1,0.,1.)),veg*ru_*.72);float sa_=smoothstep(3.9,2.3,P.y+(h2-.5)*1.6)*smoothstep(383.,391.,P.x);a=mix(a,mix(vec3(.170,.130,.086),vec3(.315,.255,.178),clamp(h2*.7+h*.4,0.,1.)),sa_*(1.-.5*K.x));}}
 a*=mix(1.,.5,K.x);float sn_=smoothstep(.45,.7,K.z*.75+up*.45-.32+(h2-.5)*.6);a=mix(a,vec3(.82,.88,.94),sn_);
 vec3 s=sunAt(P.x);float g=Li/max(dot(n,s),.12);vec3 c=a*(sunCol(P.x)*min(g,1.2)*max(dot(b,s),0.)+skyc(normalize(b+vec3(0.,.6,0.)))*(.55+.45*b.y)*1.05*K.w+vec3(.16,.13,.09)*K.w*(1.-b.y)*.8);
 vec3 V=normalize(cameraPosition-P);float f=.03+.5*pw5(max(1.-max(dot(V,b),0.),0.));c+=K.x*f*skyc(abs(reflect(-V,normalize(n+(b-n)*.35)))*vec3(0.,1.,0.)+reflect(-V,normalize(n+(b-n)*.35))*vec3(1.,0.,1.))*.55*K.w*smoothstep(.2,.75,n.y);
 gl_FragColor=vec4(max(air(c,P),0.),1.);}`})}
export function grey(){return new THREE.ShaderMaterial({uniforms:U,vertexShader:VS,fragmentShader:NOISE+SHADOW+AIR+SUNX+TRI+`varying vec3 P,N;varying vec4 K_;varying float L_;uniform sampler2D sn;
void main(){vec4 K=max(K_,0.);vec3 n=normalize(N),w=pw5(abs(n));w/=w.x+w.y+w.z;float h;vec3 b=normalize(n+triN(sn,P*.62,w,h)*.5),s=sunAt(P.x);vec3 a=K.rgb*(.72+.5*h)*mix(vec3(1.),vec3(.88,.76,.60),smoothstep(.60,.50,K.b))*mix(vec3(1.),vec3(.62,.70,.82)*mix(.7,1.2,texture2D(sn,vec2((P.x+P.z)*.17,P.y*.03)).z),smoothstep(.34,.27,K.r));   // 바위와 돌: 하늘빛에 푸르게 뜨지 않게 실제 돌빛으로 낮춘다

 vec3 c=a*(sunCol(P.x)*clamp(L_,0.,1.)*treeShadow(P)*max(dot(b,s),0.)+skyc(normalize(b+vec3(0.,.6,0.)))*(.55+.45*b.y)*1.05*K.w+vec3(.17,.14,.10)*K.w*(1.-b.y)*.9);gl_FragColor=vec4(max(air(c,P),0.),1.);}`})}
const VW=`varying vec3 P;varying vec2 T;void main(){P=position;T=uv*vec2(1.,200.);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
export function water(){return new THREE.ShaderMaterial({uniforms:U,vertexShader:VW,transparent:true,side:THREE.DoubleSide,fragmentShader:AIR+`varying vec3 P;varying vec2 T;uniform sampler2D wn;uniform float time;
void main(){vec2 f=vec2(0.,-time*.35);float dd=1./(1.+distance(P,cameraPosition)*.09);vec2 n=((texture2D(wn,P.xz*.13+vec2(time*.03,-time*.02)).xy-.5)+(texture2D(wn,vec2(T.x*.3,T.y*.09)+f*.12).xy-.5)*.8)*dd;vec3 V=normalize(cameraPosition-P),N=normalize(vec3(n.x*.35,1.,n.y*.35));float F=.02+.98*pw5(max(1.-max(dot(N,V),0.),0.));vec3 r=reflect(-V,N);r.y=abs(r.y);
 vec3 c=mix(vec3(.012,.05,.05),skyc(r)*.75,clamp(F*1.1,0.,1.));gl_FragColor=vec4(air(c,P),clamp(.72+F,0.,1.));}`})}
// 원경 폭포. 협곡의 것은 T.y 가 떨어진 시간(초)이라(lip.js 의 farLip) 무늬가 떠난 시각에 붙어 중력대로 빨라진다. 다른 구역의 것은 높이로 어림한다
export function fall(){return new THREE.ShaderMaterial({uniforms:U,vertexShader:VW,transparent:true,depthWrite:false,side:THREE.DoubleSide,fragmentShader:AIR+`varying vec3 P;varying vec2 T;uniform sampler2D wn;uniform float time;
void main(){bool g_=P.x>160.&&P.x<180.&&P.z<-60.;float t=g_?max(T.y,0.):0.,e=g_?time-T.y:time*.8+P.y*.11,z=g_?clamp(t/1.5,0.,1.):.6,o=P.y>35.6?0.:.37,x=T.x*mix(.55,.95,z)+o;
 float a=texture2D(wn,vec2(x*.8,e*.31)).b,b=texture2D(wn,vec2(x*2.1+.4,e*.83)).b,c=a*.62+b*.50-.06,eg=min(T.x,1.-T.x),ed=smoothstep(0.,.05+.30*z,eg+(c-.5)*.5*z)*smoothstep(0.,.04,eg);
 float k=smoothstep(.30,.72,c),al=ed*mix(.72,smoothstep(.20+.12*z,.55,c),smoothstep(.1,.6,z));if(g_)al*=smoothstep(-.3,-.05,T.y)*smoothstep(25.6,27.6,P.y);
 gl_FragColor=vec4(air(mix(vec3(.20,.28,.33),vec3(.78,.80,.80),k*(.55+.45*z)),P),al*.94);}`})}
export function ice(){return new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:U,vertexShader:`varying vec3 P,N;void main(){P=position;N=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,fragmentShader:NOISE+AIR+TRI+`varying vec3 P,N;uniform sampler2D rn,rc;
void main(){vec3 n=normalize(N),w=pw4(abs(n));w/=w.x+w.y+w.z;float h,h2;vec3 d=triN(rn,P*.12,w,h);triN(rn,P*.5,w,h2);vec3 b=normalize(n+d*.8),V=normalize(cameraPosition-P);if(dot(b,V)<0.)b=-b;
 float out_=smoothstep(8.,60.,P.x),fl=smoothstep(.55,.9,n.y);vec3 deep=mix(vec3(.004,.045,.10),vec3(.05,.42,.62),out_*(.4+.6*h));vec3 c=deep*(.35+.9*pow(max(b.y*-.5+.5,0.),1.5))+vec3(.5,.8,.95)*pow(max(1.-max(dot(b,V),0.),0.),4.)*(.08+.5*out_);
 c=mix(c,tri(rc,P*.33,w).rgb*(vec3(.05,.12,.17)+out_*vec3(.35,.5,.6)),fl*.85);gl_FragColor=vec4(air(c,P),1.);}`})}
export function tube(){return tubeMat(U,AIR)}   // 두 굴. tunnel.js
