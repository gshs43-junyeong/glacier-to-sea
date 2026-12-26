// 저수조: 미리 구운 빛을 읽는 재질, 물 반사, 빛기둥, 먼지, 발광 유충
import * as THREE from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {FIELD,FU} from './act/field.js';
import {hall2} from './hall2.js';
// 저수조의 파면과 고요. 값은 act/cistern.js 가 채운다. 모두 0이면 원래 모습 그대로다
export const NW=6,CU={cW:{value:Array.from({length:NW},()=>new THREE.Vector4(0,0,-99,0))},cN:{value:0},cS:{value:new THREE.Vector4()},cX:{value:new THREE.Vector4()},cC:{value:0},cD:{value:0},cH:{value:new THREE.Vector4()},cB:{value:new THREE.Vector4(0,0,-99,0)},cE:{value:new THREE.Vector4()},cP:{value:new THREE.Vector4()}};
// cW=(x, z, 닿은 시각, 세기) cS=(선 자리 x, z, 번진 반지름, 세기) cX=(먼지 돌아간 각, 휘저음, 안개 걷힘, 0) cC 잔잔함 cD 다른 유충을 낮춤
// cH=(x, z, 번진 반지름, 머금은 힘. 놓으면 0을 지나 음수로 되튄다) cB=(x, z, 놓은 시각, 세기) cE=(숨의 방향 x, z, 당겨지는 물결의 위상, 0) cP=(돌대에서 떠난 빛의 머리(m), 세기, 꼬리 길이, 물 위의 지도)
export const wR=t=>1.9*t+1.-Math.exp(-3*t),REACH=a=>3+27*a;   // 파면의 반지름과 닿는 거리. 셰이더와 같은 식
export const WAVE=`uniform vec4 cW[${NW}],cS,cX;uniform int cN;uniform float cC,cD;uniform vec4 cH,cB,cE,cP;
float wR(float t){return 1.9*t+1.-exp(-3.*t);}
float reach(float a,float r){float R=3.+27.*a;return min(a*1.9,1.25)*smoothstep(R,R*.6,r);}
// 수면 기울기: 앞머리가 길고 뒤로 갈수록 잘아지는 물결 무리. 닿은 첫 순간에는 물이 먼저 내려앉는다
vec2 waves(vec2 p){vec2 n=vec2(0.);for(int i=0;i<cN;i++){float a=cW[i].w,t=tF-cW[i].z;if(a<.01||t<0.||t>18.)continue;vec2 e=p-cW[i].xy;float r=length(e),f=wR(t)-r;if(f<-.5)continue;f=max(f,0.);
 float v=smoothstep(-.02,.30,f)*exp(-f*.62)*min(a,.62)/(1.+r*.16)*exp(-t*.10);n+=e/max(r,.05)*sin(f*(7.5+f*2.2))*v;}return n;}
// 유충이 받는 빛. k 는 유충마다 다른 0~1. 두 파면이 겹치는 자리에서는 곱이 더해져 더 밝다
float lit(vec2 p,float k){float s=0.,f=0.,x=0.;for(int i=0;i<cN;i++){float a=cW[i].w,t=tF-cW[i].z;if(a<.01||t<0.||t>20.)continue;float r=distance(p,cW[i].xy),A=reach(a,r);if(A<.01)continue;
 float q=(wR(t)-r)/1.9-k*.22;if(q<0.)continue;float h=A*(1.-exp(-q*16.)),g=h*exp(-q*2.6);s+=g*3.0+h*.75*exp(-q*(.55+.5*k));x+=f*g;f+=g;}return s+x*3.2;}
// 넓은 면에 번지는 빛: 여러 유충을 합친 것이라 앞머리가 부드럽다
float glowW(vec2 p){float s=0.,f=0.,x=0.;for(int i=0;i<cN;i++){float a=cW[i].w,t=tF-cW[i].z;if(a<.01||t<0.||t>20.)continue;float r=distance(p,cW[i].xy),A=reach(a,r);if(A<.01)continue;
 float q=(wR(t)-r)/1.9;if(q<0.)continue;float h=A*(1.-exp(-q*q*5.)),g=h*exp(-q*1.5);s+=g*.9+h*.30*exp(-q*.8);x+=f*g;f+=g;}return s+x*1.8;}
// 숨: 놓는 순간 가까운 유충부터 켜지고 파면이 멀리 달려간다. k 는 유충마다 다른 0~1
float bre(vec2 p,float k,float sh){if(cB.w<.01)return 0.;vec2 e=p-cB.xy;float r=length(e),S_=7.+27.*cB.w,u=max(r-2.5,0.)/S_;if(u>.96)return 0.;float q=tF-cB.z+log(1.-u)*.62-k*.11;if(q<0.||q>7.)return 0.;
 float c=dot(cE.xy,cE.xy)<.1?1.:mix(.30,1.,smoothstep(-.1,.75,dot(e,cE.xy)/max(r,.5)));float h=cB.w*c*smoothstep(.96,.55,u)*(1.-exp(-q*sh));return h*(3.4*exp(-q*3.0)+.55*exp(-q*(.6+.4*k)));}
// 숨을 머금는 동안: 가까운 유충부터 숨죽인다
float hush(vec2 p,float k){return cH.w<.002?1.:1.-min(cH.w*1.15,.96)*smoothstep(cH.z,cH.z*.55,distance(p,cH.xy)+k*2.);}
// 가만히 서 있을 때 하나씩 켜지는 빛
float calmW(vec2 p,float k){float r=distance(p,cS.xy);return cS.w*smoothstep(cS.z,cS.z-3.,r+k*2.)*smoothstep(0.,.12,cS.z*.028+.08-fract(k*13.7));}
`;
export function make(H,base,lm){const TR_=lm[3],TS_=lm[4],G=new THREE.Group(),wl=H.wl,hole=new THREE.Vector3(...H.hole),sun=new THREE.Vector3(...H.sun),spot=hole.clone().addScaledVector(sun,-9.4/sun.y);let dust,worm;const seed=[];
const PX={value:1},U={...FU,...CU,time:base.time,hole:{value:hole},spot:{value:spot},wn:base.wn,wl:{value:wl}};
const COMMON=`precision highp float;`+FIELD+WAVE+`uniform float time,wl;uniform vec3 hole,spot;uniform sampler2D wn;
vec3 fogit(vec3 c,vec3 p){float d=distance(p,cameraPosition),wm=exp(-length((p-spot).xz)*.17);float f=1.-exp(-d*.016*(1.-.6*cX.z*wm));vec3 g=mix(vec3(.010,.022,.026),vec3(.11,.105,.08),wm*.55*(1.-.75*cX.z));return mix(c,g,f);}
float caus(vec2 p){float a=texture2D(wn,p*.10+vec2(time*.013,time*.009),2.6).b,b=texture2D(wn,p*.12-vec2(time*.011,-time*.012),2.6).b;return pow(max(0.,1.-abs(a-b)*3.6),6.);}`;
// 젖은 돌에 비치는 것: 빛기둥, 천창, 그 둘레의 옅은 빛. 자리에서 바로 셈하므로 반사 그림이 필요 없다
const ENV=`vec3 envC(vec3 p,vec3 r,float ro){vec2 a=mix(spot.xz,hole.xz,.3);float q=max(dot(r.xz,r.xz),.004),t=clamp(dot(a-p.xz,r.xz)/q,0.,40.);float y=p.y+r.y*t-wl;a=mix(spot.xz,hole.xz,clamp(y/9.4,0.,1.));float d=distance(p.xz+r.xz*t,a),w_=1.7+t*ro*.5;
 vec3 c=vec3(1.,.88,.68)*1.5*exp(-d*d/(w_*w_))*smoothstep(-2.5,.5,y)*smoothstep(12.,7.,y)*(1.7/w_);if(r.y>.02){float s=min((wl+9.4-p.y)/r.y,60.);float e=distance(p.xz+r.xz*s,hole.xz);c+=vec3(3.2,4.,4.8)*smoothstep(2.9+s*ro*.7,1.9,e)/(1.+s*ro*.35);}return c*exp(-distance(p.xz,a)*.055);}
`;
// 돌과 바위의 질감은 cistex.py 의 두 장(U.cr, U.cs)이다. 둘 다 큰 얼룩이 없고, 큰 변화는 돌마다의 색(col)과 낮은 무늬(mac), 물자국에서 온다
function stoneMat(c,n,lm,o){return new THREE.ShaderMaterial({side:o.side||THREE.FrontSide,defines:{ROCK:o.rock?1:0,BLK:o.blk?1:0},uniforms:{...U,...o.uniforms,tn:{value:n},lm:{value:lm}},
vertexShader:`${o.vh||''}
#if BLK==1
attribute vec4 col;varying vec4 B_;
#endif
varying vec3 P,N;varying vec2 L;void main(){P=position;N=normal;L=uv;
#if BLK==1
B_=vec4(col.xyz*2.-1.,col.w);
#endif
${o.vm||''}gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
fragmentShader:COMMON+ENV+`varying vec3 P,N;varying vec2 L;uniform sampler2D tn,lm;
#if BLK==1
varying vec4 B_;
#endif
`+(o.head||'')+`
vec3 bn(vec3 x,vec3 y,vec3 z,vec3 w){return vec3(0.,x.y-.5,x.x-.5)*w.x+vec3(y.x-.5,0.,y.y-.5)*w.y+vec3(z.x-.5,z.y-.5,0.)*w.z;}
vec3 dt(vec3 p,vec3 w,out float h){vec3 a=texture2D(tn,p.zy).xyz,b=texture2D(tn,p.xz).xyz,c=texture2D(tn,p.xy).xyz;h=a.z*w.x+b.z*w.y+c.z*w.z;return bn(a,b,c,w);}
// 물이 타고 내린 자국의 짙기. 두 방향에서 따로 읽어 섞으므로 휜 면에서도 결이 소용돌이치지 않는다
float strk(float wz,float f,vec2 y,float j){vec2 a=vec2((P.z+j)*f,P.y*y.x+.3),b=vec2((P.x+j)*f,P.y*y.x+.1),k=vec2(3.9,y.y/y.x);return mix(texture2D(wn,a).b,texture2D(wn,b).b,smoothstep(.3,.7,wz))*.66+texture2D(wn,(wz>.5?b:a)*k+.2).b*.34;}
void main(){vec3 n=normalize(N),V=cameraPosition-P;float dist=length(V),ht=P.y-wl;V/=dist;
 // 투영 축은 실제 면의 방향으로 고른다. 매끈하게 고른 법선으로 고르면 가파른 면에서 무늬가 늘어난다
 vec3 g_=cross(dFdx(P),dFdy(P));float gm=length(g_);g_=gm>1e-12?g_/gm:n;g_*=dot(g_,n)<0.?-1.:1.;vec3 w=ROCK==1?pow(abs(normalize(n*.6+g_)),vec3(8.)):pow(abs(n),vec3(7.));w/=w.x+w.y+w.z;
 vec3 W_=w.x>w.y&&w.x>w.z?vec3(1.,0.,0.):w.y>w.z?vec3(0.,1.,0.):vec3(0.,0.,1.);vec2 D_=W_.x>.5?P.zy:W_.y>.5?P.xz:P.xy;   // 가장 넓게 마주 보는 축. 잔 무늬와 물무늬는 이 한 축에서만 읽는다
 float h,h2=.5,k1=smoothstep(11.,3.5,dist),mac=texture2D(wn,vec2(dot(P,vec3(.7,.25,.66)),dot(P,vec3(-.6,.3,.74)))*.085).b,m2=texture2D(wn,vec2(dot(P,vec3(-.52,.44,.6)),dot(P,vec3(.62,.5,-.45)))*.31+.4).b;
 float vf=1.-smoothstep(.35,.8,abs(g_.y)),wz=clamp(w.z/max(w.x+w.z,1e-3),0.,1.);   // vf 세운 면
 vec3 d,alb;float eg_=9.,id=.5,wet0=0.;
#if ROCK==1
 d=dt(P*vec3(.235,.30,.235),w,h);if(k1>0.){vec3 a=texture2D(tn,D_*1.07+.37).xyz;h2=a.z;d+=bn(a,a,a,W_)*.45*k1;}
 // 물이 타고 내린 자국: 가운데는 젖어 검고, 가장자리에는 흰 돌가루가 굳었다
 float sk=strk(wz,.34,vec2(.028,.075),(m2-.5)*.5+(h-.5)*.05);
 float sw=smoothstep(.50,.63,sk)*vf,rim=smoothstep(.43,.50,sk)*(1.-smoothstep(.50,.58,sk))*vf;
 float bed=texture2D(wn,vec2((P.x+P.z)*.02+mac*.10,P.y*.19+m2*.08)).b;   // 비스듬한 층
 alb=mix(vec3(.050,.052,.052),vec3(.205,.196,.176),clamp(h*1.25+(h2-.5)*.35*k1+(mac-.5)*.18+(bed-.5)*.35*vf-.16,0.,1.));
 alb=mix(alb,alb*vec3(1.35,.98,.68),smoothstep(.52,.70,bed*.55+m2*.45)*.55);
 alb=mix(alb,vec3(.36,.345,.29)*(.55+.6*h2+.2*h),rim*.34*smoothstep(.15,.75,h2*.4+h*.6));
 wet0=clamp(sw*.9+smoothstep(.54,.68,mac)*.35,0.,1.);vec3 b=normalize(n+d*2.1),b0=b;
#else
 d=dt(P*.78,w,h);h=clamp((h-.62)*2.3+.5,0.,1.);if(k1>0.){vec3 e=dt(P*2.9+.37,w,h2);h2=clamp((h2-.62)*2.3+.5,0.,1.);d=d*(1.-.2*k1)+e*.7*k1;}
 float sk=strk(wz,.30,vec2(.030,.085),(m2-.5)*.25),sw=smoothstep(.54,.64,sk)*vf;
 alb=vec3(.485,.452,.388)*(.78+.30*h+.16*(h2-.5)*k1)*(.86+.28*mac);alb=mix(alb,alb*vec3(1.13,.98,.78),smoothstep(.48,.66,m2)*.5);
 vec3 b=normalize(n+d*1.35),b0=b;
#if BLK==1
 // 돌마다 다른 색, 모서리까지의 거리(m): 닳아 밝아진 모서리와 줄눈에 낀 때
 {id=B_.w;vec3 X=dFdx(P),Y=dFdy(P);float xx=dot(X,X),yy=dot(Y,Y),xy=dot(X,Y),D=max(xx*yy-xy*xy,1e-14);vec3 a=dFdx(B_.xyz),c=dFdy(B_.xyz),gr=sqrt(max((a*a*yy-2.*a*c*xy+c*c*xx)/D,0.));vec3 e=(1.-abs(B_.xyz))/max(gr,vec3(1e-3))+step(gr,vec3(.35))*9.;eg_=min(e.x,min(e.y,e.z));
  float i2=fract(id*7.31),i3=fract(id*13.7);alb*=mix(vec3(.80,.835,.87),vec3(1.13,1.03,.89),i2)*(.80+.36*i3);
  float q=eg_+(h-.5)*.030+(m2-.5)*.05;alb=mix(alb,vec3(.56,.535,.47)*(.75+.4*h2),smoothstep(.040,.012,q)*(P.y<wl+.56?.08:.40));alb*=mix(1.,P.y<wl+.56?.22:.50,smoothstep(P.y<wl+.56?.030:.016,.002,eg_+(h2-.5)*.008));}
#endif
 alb=mix(alb,alb*vec3(.55,.57,.52),sw*.62);wet0=sw*.45;
#endif
 `+(o.cut||'')+`
 vec3 T=`+(o.T||'hole-P')+`;T=normalize(T);vec3 l=normalize(mix(T,vec3(0.,1.,0.),.25));{float q=dot(l,n);l=normalize(l+n*(max(q,.30)-q));}   // 등진 면에서도 빗기는 빛을 남겨 결이 읽힌다
 float bump=clamp(1.+(ROCK==1?2.1:1.25)*(dot(b,l)-dot(n,l)),ROCK==1?.12:.22,ROCK==1?2.3:1.9);
 vec3 e=`+(o.irr||'texture2D(lm,L).rgb')+`;vec3 irr=e*e*e*${H.lmax.toFixed(1)};irr=irr/(1.+irr*.16)+vec3(.0040,.0062,.0068);
 float near=exp(-length((P-spot).xz)*.42),li=dot(irr,vec3(.3,.55,.15));
 // 이끼: 위를 향하고 빛이 드는 곳. 물가와 줄눈에서 짙다
 float up=smoothstep(.25,.8,b0.y),mg=mix(h,h2,k1),fl_=ROCK==1?0.:smoothstep(.8,.95,g_.y)*smoothstep(1.1,.6,ht)*step(.1,ht),mo=h*.20+m2*.50+mac*.32+near*.42-.06+.20*smoothstep(.06,.0,eg_)+.10*smoothstep(.6,.05,ht)-.17*fl_;
 float m=up*smoothstep(.48,.66,mo+(mg-.5)*.10)*smoothstep(-.05,.25,ht)*smoothstep(.02,.16,li)*smoothstep(1.6,.9,ht*step(3.,length((P-spot).xz)));
 vec3 mc=mix(vec3(.030,.052,.010),vec3(.135,.175,.030),clamp(mg*1.1-.12+(m2-.5)*.5,0.,1.));mc=mix(mc,vec3(.16,.145,.035),smoothstep(.55,.75,mac)*.4);alb=mix(alb,mc,m*.95);b=normalize(mix(b,normalize(n*1.2+vec3((mg-.5)*.9,.35,(h2-.5)*.7)),m*.6));
 // 물자국: 물가의 젖은 띠와 물때, 옛 수위의 흰 침전선
 float wet=`+(o.wet||'max(1.-smoothstep(.03,.34,ht+(m2-.5)*.30+(h-.5)*.10),wet0)')+`;
 float al=smoothstep(.95,.05,ht+(m2-.5)*1.1+(h-.5)*.25)*smoothstep(-.5,.0,ht)*(ROCK==1?.75:.62);alb=mix(alb,vec3(.040,.050,.022)*(.5+h),al*(1.-m));
#if ROCK==0
 {if(fl_>0.){   // 통로 바닥: 물이 고여 마르지 않는 자리와 발에 닳은 자리
   float pd=smoothstep(.50,.585,mac*.55+m2*.45-(h-.5)*.10+.06*smoothstep(.05,.0,eg_));wet=max(wet*.55,pd*fl_);b=normalize(mix(b,n,pd*fl_*.80));}
  float line=exp(-pow((ht-1.92-(mac-.5)*.16)/.05,2.))+.55*exp(-pow((ht-1.62-(m2-.5)*.14)/.10,2.));alb=mix(alb,vec3(.60,.585,.51),clamp(line*(.35+.9*h),0.,1.)*.30*step(abs(n.y),.6));}
#endif
 alb*=mix(1.,.50,wet);
 float cav=mix(ROCK==1?.34:.70,1.12,smoothstep(.12,.62,h))*mix(1.,.72+.5*h2,k1);
 vec3 col=alb*irr*bump*cav*1.25;
 {float cd=length(P-spot);if(cd<17.)col+=alb*vec3(1.,.86,.6)*caus(D_)*exp(-cd*.26)*1.05*smoothstep(.002,.014,li)*max(0.,dot(b,normalize(spot-P)))*smoothstep(-.1,.3,ht);}
 // 젖은 자리는 빛기둥과 천창을 비춘다. 거친 면에서는 넓게 번지고 옅다
 {vec3 bw=normalize(mix(b,n,ROCK==1?.72:.50+.35*wet)),R0=reflect(-V,bw);float fr=.035+.965*pow(max(1.-max(dot(V,bw),0.),0.),5.),gl=.10+.90*wet;float ro=mix(1.,ROCK==1?.34:.16,wet);
  vec3 ev=wl>1.?envC(P,R0,ro)*smoothstep(-.35,.25,dot(n,T)+.35)*(.25+.75*smoothstep(.0,.05,li)):irr*pow(max(dot(R0,T),0.),mix(14.,60.,wet))*7.;col+=(ev*gl*(1.-m*.85)+irr*wet*.30)*fr*cav;}
 if(ht<0.){float k=-ht*1.5+.15;col*=exp(-k*vec3(1.35,.42,.38));}
 if(lN>0){float lg=eg_<8.?smoothstep(.034,.004,eg_):smoothstep(.40,.20,h*.6+h2*.4);col+=lifeG(P,lg,1.-m)*(.012+alb*.9+m*.2+lg*.05);}
 // 켜진 유충이 둘레의 바위와 홍예에 비추는 빛
 if(cN>0||cB.w>.01)col+=(alb+.012)*(.35+.9*h)*vec3(.10,.62,.60)*(glowW(P.xz)+bre(P.xz,.5,7.)*.30)*(ROCK==1?.03+.42*smoothstep(1.5,7.,ht):(.02+.12*smoothstep(2.,7.,ht))*(.7+.5*b.y))*(1.-.6*cD);
 `+(o.lit||'')+`
 gl_FragColor=vec4(fogit(col,P),1.);}`})}
if(base.cr&&TR_){base.cr.value=TR_;TR_.addEventListener('dispose',()=>{if(base.cr.value===TR_)base.cr.value=base.rn.value})}   // 뒤쪽 통로의 벽(tunnel.js)도 홀의 바위와 같은 그림을 읽는다. 홀을 버리면 굴은 바위 그림으로 돌아간다(버린 그림을 다시 올리려다 검어진다)
for(const t of[TR_,TS_])if(t&&!t.generateMipmaps){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true}
const mats={rock_lm:stoneMat(0,TR_,lm[0],{rock:1,side:THREE.DoubleSide,irr:'min(texture2D(lm,L).rgb,vec3(P.x<239.?.19:9.))'}),stone_lm:stoneMat(0,TS_,lm[1],{blk:1,
 // 들머리 바닥판의 앞면은 구운 그림이 몇 칸뿐이라 흑백으로 튄다. 그 면만 고른 빛으로 바꾼다
 // 큰 방 끝 바닥판은 바위 속에 묻힌 쪽의 구운 빛이 벽 금을 넘어 하얗게 새어 나와서 위를 누른다
 irr:'mix(min(texture2D(lm,L).rgb,vec3(P.x>262.&&P.z<-68.4?.19:P.x<238.?.20:9.)+(P.y<18.8?vec3(-8.79,-8.755,-8.75)*(1.-smoothstep(1.4,1.9,distance(P.xz,vec2(251.4,-70.8)))):vec3(0.))),vec3(.112,.128,.130),step(P.x,234.02)*(1.-smoothstep(.35,.75,n.y))*.92)'}),fern:new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:U,vertexShader:FIELD+`attribute vec4 col;varying vec3 C,P,N;varying float L_;uniform float time,wl;uniform vec3 spot;void main(){L_=col.w;C=col.rgb*col.rgb*col.rgb*LMAX.;vec3 p=position;float k=smoothstep(.6,2.2,p.y-wl);p.x+=sin(time*.9+p.z*2.+p.x)*.016*k;p.y+=sin(time*1.3+p.x*3.)*.010*k;vec3 gw=gust(p);if(dot(gw,gw)>1e-5){float m=smoothstep(.2,1.6,p.y-wl);p+=gw*m*(.085+.03*sin(time*13.+p.x*7.+p.z*5.));p.y-=dot(gw,gw)*m*.018;}P=p;N=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`.replace('LMAX.',H.lmax.toFixed(1)),
fragmentShader:COMMON+`varying vec3 C,P,N;varying float L_;void main(){float v=.5+.5*sin(P.x*4.1+2.2*sin(P.z*3.3)+P.y*2.),o=fract(sin(floor(P.x*1.9+P.y)*12.9+floor(P.z*1.9)*78.)*437.);vec3 a=mix(vec3(.020,.058,.013),vec3(.070,.120,.024),v*.75+.1);a=mix(a,vec3(.085,.070,.026),smoothstep(.80,.95,o)*.55);a*=mix(1.15,.62,smoothstep(.25,1.,L_));a+=vec3(.045,.060,.016)*(1.-smoothstep(.03,.16,L_));vec3 Q=max(C,0.);Q=Q/(1.+Q*.22);vec3 V=normalize(cameraPosition-P);vec3 n=normalize(N+vec3(0.,1e-3,0.));if(dot(n,V)<0.)n=-n;vec3 l=normalize(hole-P);vec3 c=a*Q*1.15+Q*vec3(.07,.13,.01)*pow(max(dot(-V,l),0.),3.)*.8;c+=min(Q,vec3(3.))*pow(max(dot(reflect(-V,n),l),0.),22.)*.12;gl_FragColor=vec4(fogit(c,P),1.);}`})};
// 하늘 원판
const sky=new THREE.Mesh(new THREE.CircleGeometry(5.5,40),new THREE.MeshBasicMaterial({color:new THREE.Color(5.2,6.6,8),side:THREE.DoubleSide}));sky.position.set(hole.x,wl+11.2,hole.z);sky.rotation.x=Math.PI/2;G.add(sky);
// 빛기둥: 겹친 원통
const add={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending};
for(const [r,g] of [[2.55,.055],[1.9,.06],[1.15,.06],[.55,.05]]){const c=new THREE.CylinderGeometry(r,r*1.06,9.4,56,1,true);c.translate(0,-4.7,0);const a=c.attributes.position;for(let i=0;i<a.count;i++){const y=a.getY(i);a.setX(i,a.getX(i)+sun.x/sun.y*y);a.setZ(i,a.getZ(i)+sun.z/sun.y*y)}
 const m=new THREE.Mesh(c,new THREE.ShaderMaterial({...add,side:THREE.DoubleSide,uniforms:{...U,g:{value:g}},vertexShader:`varying vec3 P,N;varying vec2 U;void main(){U=uv;P=(modelMatrix*vec4(position,1.)).xyz;N=normal;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
 fragmentShader:`varying vec3 P,N;varying vec2 U;uniform vec4 cX,cH;uniform float g,time;uniform sampler2D wn;void main(){vec3 V=normalize(cameraPosition-P);vec3 n=normalize(N);float e=pow(abs(dot(n.xz,normalize(V.xz))),2.4);float s=.62+.8*(texture2D(wn,vec2(U.x*.9+cX.x*.05,U.y*.05+time*.002)).b-.3)*(1.+cX.y);float k=texture2D(wn,P.xz*.07+vec2(time*.006,P.y*.09-time*.01)).b;float d=clamp(distance(cameraPosition,P)*.35-.2,0.,1.)*(1.-.62*cX.z)*(1.-.30*max(cH.w,0.));
 // 휘저은 물안개: 기둥을 감아 도는 결
 if(cX.y>0.){float w=texture2D(wn,vec2(U.x*1.6+cX.x*.13+U.y*1.1,U.y*.42-time*.03),3.2).b,w2=texture2D(wn,vec2(U.x*3.1+cX.x*.21+U.y*1.7,U.y*.9),2.6).b;d*=mix(1.,.10+3.4*smoothstep(.36,.66,w*.65+w2*.35),min(1.,cX.y*1.1));}gl_FragColor=vec4(vec3(1.,.88,.68)*e*s*(.35+1.1*k)*g*2.6*smoothstep(0.,.10,U.y)*(.45+.55*U.y)*d,1.);}`}));m.position.set(hole.x,wl+9.4,hole.z);G.add(m)}
// 먼지와 발광 유충
const WORM=FIELD+WAVE+`
float glowOf(vec2 p,float a){float s=lit(p,a),k=.45+.55*fract(a*7.3);if(a>.9)k=1.5;return (s+bre(p,a,26.))*k+calmW(p,a)*(.55+.45*a)*(.8+.2*sin(tF*1.5+a*40.));}
`;const rnd=(a,b)=>a+Math.random()*(b-a),pts=(P,A,vs,fs)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('a',new THREE.Float32BufferAttribute(A,1));const m=new THREE.Points(g,new THREE.ShaderMaterial({...add,uniforms:{...U,px:PX},vertexShader:vs,fragmentShader:fs}));m.frustumCulled=false;G.add(m);return m};
{const P=[],A=[];for(let i=0;i<700;i++){const y=rnd(.1,8.6),r=2.5*Math.sqrt(Math.random()),t=rnd(0,6.283),k=(y-9.4)/sun.y;P.push(hole.x+sun.x*k+r*Math.cos(t),y,hole.z+sun.z*k+r*Math.sin(t));A.push(Math.random())}
dust=pts(P,A,`attribute float a;uniform vec4 cX;uniform vec3 hole,spot;uniform float time,px,wl;varying float v;void main(){vec3 p=position;p.x+=sin(time*.11+a*40.)*.35;p.y=wl+mod(p.y-time*.035*(.4+a),8.6)+.1;p.z+=cos(time*.09+a*70.)*.35;
 // 큰 숨: 기둥 축을 가운데 두고 안쪽이 더 빨리 돈다
 vec2 ax=mix(spot.xz,hole.xz,(p.y-wl)/9.4),d=p.xz-ax;float g=cX.x*(.6+.8*a)*1.6/(1.+length(d)*.7),cs=cos(g),sn=sin(g);d=mat2(cs,sn,-sn,cs)*d;p.xz=ax+d*(1.+cX.y*.35*(a-.35));p.y+=cX.y*.55*sin(g*1.3+a*30.);
 vec4 m=viewMatrix*vec4(p,1.);v=(.4+.6*sin(time*.8+a*90.))*(.3+a)*(1.+4.*cX.y);gl_Position=projectionMatrix*m;gl_PointSize=clamp(px*(.010+.012*a)*(1.+.8*cX.y)/-m.z,1.,11.);}`,`varying float v;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.9,.7)*max(0.,1.-d)*max(v,0.)*.9,1.);}`)}
{const P=[],A=[],Lp=[],La=[],Ls=[];for(const w of H.worms){P.push(...w);A.push(Math.random());seed.push(A[A.length-1]);const l=rnd(.06,.42);Lp.push(w[0],w[1],w[2],w[0],w[1]-l,w[2]);La.push(1,0);Ls.push(A[A.length-1],A[A.length-1])}
worm=pts(P,A,WORM+`attribute float a;uniform float time,px,wl;varying float v,lk;void main(){vec3 w=gust(position),p=position+w*.03;vec4 m=viewMatrix*vec4(p,1.);v=(.55+.45*sin(time*(.3+a*.5)+a*60.))*(.35+a*a*1.3);float k=glowOf(position.xz,a);if(cameraPosition.y<wl)v*=.34;v=v*(1.-.7*cD)*hush(position.xz,a)/(1.+2.6*dot(w,w))+k*hush(position.xz,a);lk=min(k,1.6);gl_Position=projectionMatrix*m;
 // 켜져 커진 빛이 바위에 반달로 잘리지 않게 깊이만 조금 앞으로 당긴다
 if(k>.01){vec4 q=projectionMatrix*vec4(m.xyz*(1.-.4*lk/1.6/max(length(m.xyz),1.)),1.);gl_Position.z=q.z/q.w*gl_Position.w;}gl_PointSize=clamp(px*.05*(1.+1.55*lk)/-m.z,1.6,40.);}`,`varying float v,lk;void main(){float d=length(gl_PointCoord-.5)*2.;float k=exp(-d*d*(9.+11.*lk))*2.6+.35*max(0.,1.-d)*mix(1.,max(0.,1.-d)*(1.-d)*1.1,min(1.,lk*1.5));gl_FragColor=vec4(vec3(.16,.95,.88)*k*v,1.);}`);
const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(Lp,3));g.setAttribute('a',new THREE.Float32BufferAttribute(La,1));g.setAttribute('b',new THREE.Float32BufferAttribute(Ls,1));G.add(new THREE.LineSegments(g,new THREE.ShaderMaterial({...add,uniforms:U,vertexShader:WORM+`attribute float a,b;varying float v;void main(){vec3 w=gust(position),p=position+w*(a>.5?.03:.11);v=(a*(1.-.6*cD)+(.25+a)*2.2*glowOf(position.xz,b))*hush(position.xz,b);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:`varying float v;void main(){gl_FragColor=vec4(vec3(.05,.26,.25)*v*.5,1.);}`})))}
// 물
const water=new Reflector(new THREE.PlaneGeometry(H.water[2],H.water[3]),{textureWidth:896,textureHeight:512,multisample:0,clipBias:.002,shader:{name:'water',uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},time:{value:0},hole:{value:hole.clone()},spot:{value:spot.clone()},wl:{value:wl},wn:{value:null}},
vertexShader:`uniform mat4 textureMatrix;varying vec4 Q;varying vec3 P;void main(){Q=textureMatrix*vec4(position,1.);P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
fragmentShader:COMMON+`const vec2 CX=vec2(${H.water[0].toFixed(2)},${H.water[1].toFixed(2)});uniform sampler2D tDiffuse;varying vec4 Q;varying vec3 P;
vec2 ring(vec2 c,float T,float o){float t=mod(time+o,T),r=distance(P.xz,c),f=r-t*.55;return normalize(P.xz-c+1e-4)*sin(f*26.)*exp(-f*f*22.)*exp(-t*.75)*exp(-r*.35);}
void main(){vec2 n=(texture2D(wn,P.xz*.21+vec2(time*.010,time*.007)).xy-.5)+(texture2D(wn,P.xz*.47-vec2(time*.013,-time*.009)).xy-.5)*.6;n*=.16*(1.-.95*max(cC,cP.w*.9));
 n+=(ring(CX+vec2(-5.5,-1.2),5.2,0.)+ring(CX+vec2(7.,1.9),6.7,2.)+ring(CX+vec2(12.,-2.1),7.9,4.)+ring(CX+vec2(-8.2,1.1),4.4,1.))*.30*(1.-.5*max(cC,cP.w));
 n+=ripple(P.xz)*.30+riffle(P);vec2 wv=vec2(0.);if(cN>0){vec2 rp=ripple(P.xz);wv=waves(P.xz)*.46+rp*.22;n+=wv;wv+=rp*.30;}
 // 머금은 숨이 물을 당긴다: 고운 물결이 이쪽으로 모여들고 수면이 이쪽으로 기운다
 if(abs(cH.w)>.003){vec2 e=P.xz-cH.xy;float r=max(length(e),.3),a=cH.w*smoothstep(cH.z*1.2,1.,r);vec2 pl=e/r*a*(.020+.075*(sin(r*4.6+cE.z)+.5*sin(r*9.7+cE.z*1.9+sin(e.x*1.3)*.6)))*smoothstep(.3,1.6,r);n+=pl;wv+=pl;}
 // 돌대에서 떠난 빛: 물결이 앞장서고 빛이 그 뒤를 따라 물속을 달린다
 float pg=0.;if(cP.y>.002){vec2 A_[6];A_[0]=vec2(254.1,-65.72);A_[1]=vec2(252.6,-65.15);A_[2]=vec2(250.5,-62.75);A_[3]=vec2(249.55,-60.6);A_[4]=vec2(249.7,-59.0);A_[5]=vec2(250.55,-58.05);float L_=0.,bd=1e3,bs=0.;vec2 bn=vec2(1.,0.),bt=bn;vec2 pp=P.xz+n*.35+.10*vec2(sin(P.z*3.1),sin(P.x*2.7));
  for(int i=0;i<5;i++){vec2 a=A_[i],d=A_[i+1]-a,q=pp-a;float l=length(d),u=clamp(dot(q,d)/(l*l),0.,1.);vec2 o=q-d*u;float e=length(o);if(e<bd){bd=e;bs=L_+u*l;bn=o/max(e,.02);bt=d/l;}L_+=l;}
  float f=bs-cP.x,b_=max(-f,0.);   // 머리에서 뒤로 잰 거리
  float bf=(f-.55)*2.6,bow=exp(-bf*bf)*exp(-bd*bd*1.6),vk=smoothstep(.1,.5,b_)*exp(-b_*.55),wk=(bd-b_*.42);n+=(bt*bow*.42*cos((f-.55)*7.)+bn*vk*sin(wk*11.)*exp(-wk*wk*3.2)*.34)*min(cP.y,1.);wv+=(bt*bow*.30+bn*vk*sin(wk*11.)*exp(-wk*wk*3.2)*.26)*min(cP.y,1.);
  float w=.055+.05*min(b_,1.),hd=smoothstep(.12,-.05,f)*exp(-b_/cP.z),fl=.45+.55*sin(bs*5.-tF*9.+sin(bs*2.3)*1.5);pg=cP.y*hd*(exp(-bd*bd/(w*w))*(.75+.75*fl+1.9*exp(-b_*2.2))+.20*exp(-bd*1.9)*(1.+1.2*exp(-b_*1.2)));}
 vec3 N=normalize(vec3(n.x,1.,n.y)),V=normalize(cameraPosition-P);float F=.02+.98*pow(max(1.-max(dot(N,V),0.),0.),5.);F=max(F,max(.40*cC,.46*cP.w));
 vec2 uv=Q.xy/Q.w;vec2 ru=uv+n*vec2(.11,.20);vec3 r=texture2D(tDiffuse,ru).rgb;
 if(cN>0||cP.y>.002){vec2 dx=clamp(dFdx(ru),-.03,.03),dy=clamp(dFdy(ru),-.03,.03);r=(r+texture2D(tDiffuse,ru+dx*.33+dy*.12).rgb+texture2D(tDiffuse,ru-dx*.33-dy*.12).rgb+texture2D(tDiffuse,ru-dx*.12+dy*.36).rgb+texture2D(tDiffuse,ru+dx*.12-dy*.36).rgb)*.2;}   // 물결이 지날 때만: 비친 그림이 몇 배로 줄어 점이 튀므로 다섯 자리를 고른다
 // 비친 유충: 물빛만 골라 조금 더 또렷하게. 아무 일이 없으면 0이다
 float on=min(1.,float(cN)*.6+cC+cS.w);r+=vec3(.16,.95,.88)*max(min(r.g,r.b)-r.r*1.3,0.)*(on*2.4+cP.w*.8);
 float g=exp(-dot((P-spot).xz,(P-spot).xz)*.11);vec3 mk=vec3(.0015,.0075,.0085)+vec3(.05,.12,.09)*g;
 float a=clamp(F+.30+.1*g,0.,1.);
 if(cN>0||abs(cH.w)>.003||cP.y>.002){vec3 T=hole-P;float l=length(wv),sl=dot(wv,normalize(T.xz+1e-3));   // 물결의 비탈: 한쪽은 물속을 밝히고 한쪽은 가린다. 천창 쪽으로 기운 비탈은 하늘빛을 받는다
  a=clamp(a-sl*1.2,.10,.80);float sp=pow(max(dot(reflect(-V,normalize(vec3(mix(wv,n,.35),1.).xzy)),normalize(T)),0.),90.)*smoothstep(.01,.10,l);mk+=vec3(1.,.93,.78)*sp*(.10+.9*exp(-dot(T.xz,T.xz)*.010))*.72;}if(cN>0||cB.w>.01){vec3 R=reflect(-V,normalize(vec3(wv.x,1.,wv.y)));R.y=max(R.y,.36);float L=glowW(P.xz+R.xz/R.y*7.4)+bre(P.xz+R.xz/R.y*7.4,.5,7.)*.35;   // 천장에 켜진 빛의 덩어리가 물결의 비탈에 비친다
  float cr=max(0.,-dot(wv,normalize(V.xz+1e-3)));mk+=vec3(.10,.62,.60)*(L*(.010+.35*F)+(.05+L)*min(cr*2.6,.8));}
  mk+=vec3(.16,.95,.88)*pg;if(pg>0.)a=clamp(a+pg*.6,0.,1.);
 vec3 c=(r*F*1.05+mk*(1.-F))/a;gl_FragColor=vec4(fogit(c,P),a);}`}});
water.material.transparent=true;water.material.uniforms.wn.value=base.wn.value;Object.assign(water.material.uniforms,FU,CU);water.rotation.x=-Math.PI/2;water.position.set(H.water[0],wl,H.water[1]);G.add(water);

water.camera.layers.enable(4);   // 층 4 = 저수조의 형상. 가려져 빠진 묶음도 물에는 비친다
// 분수실(hall2.js)
const H2=H.hall2&&lm[2]?hall2(H,base,lm[2],stoneMat,COMMON,TR_,TS_):null;if(H2){Object.assign(mats,H2.mats);G.add(H2.group)}
return{group:G,mats,water,hall:H2,spot,sky,PX,worms:H.worms,seed,stone:o=>stoneMat(0,TS_,lm[1],o),px(v){PX.value=v},tick(t,c){water.material.uniforms.time.value=t;H2?.tick(c,G.parent,water)}}}
