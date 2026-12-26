// 분수실: 큰 방에서 온 물을 재고 나누던 둥근 방. 돌 재질(cistern.js 의 stoneMat 에 끼우는 조각), 물 띠, 가운데 못.
// 자리와 물 높이는 hallgeo.py 가 꾸러미(info.hall2)에 적어 준다. 움직이는 값(HU)은 act/hall.js 가 채운다. 모두 처음 값이면 물막이가 닫힌 모습이다
import * as THREE from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {FIELD,FU} from './act/field.js';
import {foamMap} from './fall.js';
// qT 물막이를 연 뒤의 시간(-1 = 닫힘) qG 돌판이 들린 높이 qI 가둔 물이 내려앉은 깊이 qP 못이 오른 정도 0~1 qN 맨 아래 금의 호박빛 qM 표식 일곱의 빛 qH 물머리 (x,y,z,세기) qF 네 물길의 흐른 거리(되감지 않는다) qB 물머리가 못에 닿은 뒤의 시간
export const HU={qT:{value:-1},qG:{value:0},qI:{value:0},qP:{value:0},qN:{value:0},qM:{value:new Float32Array(7)},qS:{value:0},qH:{value:new THREE.Vector4()},qF:{value:new THREE.Vector4()},qB:{value:-1},
 // 퍼즐: qL 기둥의 눈금을 타고 오른 물(-1 = 퍼즐 아님) qX 맞출 금의 호박빛 qD 넷째 돌이 깨짐 qE 물길 끝이 트인 뒤의 시간(음수 = 막힘)
 qL:{value:-1},qX:{value:0},qD:{value:0},qE:{value:1e4}};
// 물머리가 물길 s m 에 닿는 시각. 셰이더의 TA 와 같은 식
export const TA=s=>.20*s+.015*s*s,HEADS=t=>(-.20+Math.sqrt(.04+.06*Math.max(t,0)))/.03;
const f2=v=>{const s=(+v).toFixed(3);return s};
export function hall2(H,base,lm,stoneMat,COMMON,TR_,TS_){const Q=H.hall2,[cx,cy,cz]=Q.c,G=new THREE.Group(),d2=Math.PI/180,at=(r,a,y)=>new THREE.Vector3(cx+r*Math.cos(a*d2),y,cz-r*Math.sin(a*d2)),MK=Q.mark.map(a=>at(Q.R-.02,a,cy+.82));
 const W=at(6.4,Q.door[1],cy+1.2),E=at(6.6,Q.door[0],cy+1.75),MOUTH=new THREE.Vector3(302,18.9,-47.2),EAST=new THREE.Vector3(268.6,20.2,-66),PX=['x','y','z'],v3=v=>`vec3(${PX.map(k=>f2(v[k])).join()})`;
 const HEAD=`uniform float qT,qG,qI,qP,qN,qS,qB,qL,qX,qD,qE,qM[7];uniform vec4 qH,qF;const vec2 HC=vec2(${f2(cx)},${f2(cz)});const vec3 HW=${v3(W)},HE=${v3(E)};const vec3 MKP[7]=vec3[7](${MK.map(v3).join()});
float TA(float s){return .20*s+.015*s*s;}
float ageW(float s,float ty){float d=qT-TA(s);return ty>2.5?min(d,qE-.12*max(s-${f2(Q.race)},0.)):d;}
float degW(vec2 p){vec2 q=p-HC;float a=degrees(atan(-q.y,q.x));return a<0.?a+360.:a;}
`;
 // ---------- 돌
 const GL=`varying vec4 K_;
float wv(float x){float t=abs(fract(x/.23)-.5)*4.-1.;return .030*sin(t*1.35)/.976;}
// 물결 표식. 물결 세 줄과 그 아래의 몫(하나에서 일곱까지). 골의 깊이 0~1
float glyph(vec2 p,float n,float aa){float d=9.;for(int k=0;k<3;k++){float y=p.y-.135+float(k)*.095;d=min(d,length(vec2(max(abs(p.x)-.36,0.),(y-wv(p.x+.0575))*.82)));}
 float w=(n-1.)*.5*.085,i=clamp(floor((p.x+w)/.085+.5),0.,n-1.);d=min(d,length(vec2(p.x+w-i*.085,max(abs(p.y+.150)-.028,0.))));return 1.-smoothstep(.0125,.0125+max(aa,.006),d);}
// 해마다 그은 금: 아래로 갈수록 촘촘하고 짧다. x 는 둘레의 길이, y 는 높이
vec2 notch(vec2 p,float aa){float u=clamp((p.y-${f2(Q.w[4])})/1.70,0.,1.),i=floor(22.*(1.-pow(u,.62))+.5);if(p.y>${f2(Q.w[4]+1.74)}||p.y<${f2(Q.w[4]-.02)})return vec2(0.);
 float y=${f2(Q.w[4])}+1.70*pow(max(1.-i/22.,0.),1./.62),l=.21-.0065*i+.020*sin(i*7.3);return vec2(1.-smoothstep(.0045,.0045+max(aa,.004),length(vec2(max(abs(p.x+.02*sin(i*3.1))-l,0.),p.y-y+p.x*.03*sin(i*5.7)))),step(21.5,i));}
`;
 const cut=`vec2 hq=P.xz-HC;float rr=length(hq),dg=degW(P.xz),sR=radians(dg-${f2(Q.gate)})*5.88,wX=K_.x*.95,gv=0.,gw=0.,gk=0.,ge=0.;bool wall=ROCK==0&&rr>5.35&&rr<6.7&&P.y>17.5&&sR>0.&&sR<${f2(Q.race)};
 float aa=length(fwidth(P));
 // 돌마다 다른 색. 천장과 벽의 위쪽에는 흰 마감이 남았고, 모서리와 아래쪽부터 벗겨졌다
 #if ROCK==0
 if(K_.w<.4){alb*=mix(vec3(.76,.77,.80),vec3(1.12,1.07,.98),K_.z);float wr=smoothstep(.40,.66,h*.45+mac*.55+(K_.z-.5)*.22+.05*smoothstep(18.6,20.6,P.y))*smoothstep(18.05,18.9,P.y);alb=mix(alb,vec3(.56,.53,.455)*(.70+.45*h),wr*.62);
  float ln=exp(-pow((P.y-18.27-(mac-.5)*.10)/.035,2.))*step(5.95,rr)*step(rr,6.6);alb=mix(alb,vec3(.62,.60,.52),ln*.35*step(abs(n.y),.6));}
 #endif
 if(K_.w>.8){alb=mix(alb,vec3(.55,.525,.455)*(.75+.4*h),.55*smoothstep(.30,.55,h*.5+mac*.5));float a=mod(dg,360.),sa;vec2 e;
  // 앞: 재는 눈금. 두 자 간격의 고리와 그 사이의 짧은 금
  float y=P.y-${f2(Q.w[4])},m=abs(fract(y/.30+.5)-.5)*.30,ma=abs(fract(y/.10+.5)-.5)*.10;float s1=min(abs(a-120.),min(abs(a-20.),abs(a-250.)))*d2_*.5;gv=(1.-smoothstep(.006,.006+max(aa,.005),m))*step(.15,y)*step(P.y,19.40);gv=max(gv,(1.-smoothstep(.004,.004+max(aa,.005),ma))*step(abs(mod(a-10.,60.)-30.),4.)*step(.15,y)*step(P.y,19.40)*.8);
  // 뒤: 해마다 그은 금. 길에서 등진 북쪽에만 있다
  e=vec2((a-240.)*d2_*.5,P.y);if(abs(e.x)<.42){float s=smoothstep(.36,.30,abs(e.x));gv*=1.-s;vec2 q=notch(e,aa);gv=max(gv,q.x);gw=q.x*q.y;}
  // 퍼즐: 물이 고리 모양 눈금을 하나씩 타고 오른다. 넷째 고리가 맞출 금이고, 그 밑에 표식과 같은 금 네 개를 새겼다
  if(qL>-.5&&y<1.95){float lv=.30*qL+.03,r4=abs(y-1.20);gk=(exp(-pow(m/.012,2.))+.22*exp(-pow(m/.045,2.)))*step(.15,y)*smoothstep(lv+.01,lv-.02,y);wX=max(wX,smoothstep(lv+.02,lv-.06,y)*step(.01,qL)*.8);
   float x_=(mod(a-10.,60.)-30.)*d2_*.5,i_=clamp(floor((x_+.09)/.06+.5),0.,3.),b_=1.-smoothstep(.007,.007+max(aa,.004),length(vec2(x_+.09-i_*.06,max(abs(y-1.07)-.035,0.))));gv=max(gv,b_);ge=max(b_,exp(-pow(r4/.014,2.))+.22*exp(-pow(r4/.05,2.)));}
  float c=exp(-pow((P.y-17.80)/.05,2.));alb=mix(alb,vec3(.62,.60,.52),c*.35);}
 if(wall){
  // 물머리가 지난 자리: 튀어 오른 물이 먼저 닿고, 돌이 물을 빨아올려 젖은 자리가 표식 위까지 번진다
  float dt=qT-TA(sR);if(qT>=0.&&dt>0.){float f=.30+.80*(1.-exp(-dt*2.2))-.16*(1.-exp(-max(dt-4.,0.)*.12)),j=(h-.5)*.16+(mac-.5)*.42+.05*sin(P.x*7.3)+.05*sin(P.z*9.1);wX=max(wX,smoothstep(.07,-.05,P.y-17.92-f-j*(.55+.45*min(dt,1.))));}
  if(rr>6.05&&P.y>18.36&&P.y<18.86){float k=floor((dg-${f2(Q.mark[0])})/13.4+.5);if(k>=0.&&k<7.){vec2 p=vec2((dg-${f2(Q.mark[0])}-k*13.4)*d2_*${f2(Q.R)},P.y-18.62);
   if(abs(p.x)<.50){float e=.006;gv=glyph(p,k+1.,aa);vec2 g=vec2(glyph(p+vec2(e,0.),k+1.,aa)-glyph(p-vec2(e,0.),k+1.,aa),glyph(p+vec2(0.,e),k+1.,aa)-glyph(p-vec2(0.,e),k+1.,aa));vec2 t=normalize(hq);b=normalize(b+(vec3(t.y,0.,-t.x)*g.x+vec3(0.,1.,0.)*g.y)*.65);gw=gv*qM[int(k)];
    // 깨진 넷째 돌: 금이 가고 위쪽 물결이 떨어져 나갔다
    if(qD>.5&&k==3.){float c=p.x*.75+p.y*1.1-.03+.030*sin(p.y*34.+p.x*9.)+.018*sin(p.x*61.);gv*=.75*(1.-smoothstep(-.012,.012,c));alb*=mix(1.,.50+.3*h,smoothstep(-.01,.03,c)*smoothstep(.36,.22,abs(p.x))*smoothstep(.24,.17,p.y));alb*=1.-.85*exp(-pow(c/.013,2.))*smoothstep(.46,.38,abs(p.x));gw=0.;}}}}}
 if(K_.w>.4&&K_.w<.6){vec2 p=vec2(rr-5.86,P.y-qG-18.03);if(abs(n.y)<.5){gv=glyph(vec2(p.x*1.65,p.y*1.45),1.,aa)*step(-.09,p.y);}wX=max(wX,smoothstep(.12,-.10,P.y-qG-17.93));}
 // 마른 새김은 흰 침전에 메워져 거의 보이지 않는다. 젖으면 둘레가 어두워지고 새김의 흰 마감만 남는다
 alb*=1.-gv*(K_.w>.8?.55:.34)*(1.-wX);
`;
 const lit=`{vec3 Lv=vec3(.16,.95,.88);
 if(gv>0.){col=mix(col,col*.35+vec3(.50,.48,.41)*irr*bump,gv*wX*.7);if(K_.w<.4)col+=Lv*gw*(.35+.65*h)*(.55+.75*smoothstep(.45,.75,texture2D(wn,P.xz*.22+vec2(P.y*.3-time*.02,time*.015)).b));else if(K_.w>.8)col+=vec3(1.,.56,.22)*gw*qN;}
 if(gk+ge>0.)col+=Lv*gk*.80*(1.-min(ge*qX,1.))+vec3(1.,.56,.22)*ge*qX;
 // 못이 마지막 금에 닿을 때 그 둘레의 돌도 잠깐 물든다
 if(K_.w>.8&&qN>.002){float e=(dg-240.)*d2_*.5;col+=alb*vec3(1.,.56,.22)*qN*1.1*exp(-abs(P.y-${f2(Q.w[4])})*4.5-e*e*7.);}
 // 표식과 물머리가 둘레의 돌에 비추는 빛
 if(qS>.002&&rr<7.){vec3 s=vec3(0.);for(int k=0;k<7;k++){vec3 e=MKP[k]-P;e.xz+=(HC-MKP[k].xz)*.055;float d=dot(e,e);s+=Lv*qM[k]*(.25+.75*max(dot(b,e)/sqrt(d+.02),0.))/(1.+d*1.6);}
  if(qH.w>.002){vec3 e=qH.xyz-P;float d=dot(e,e);s+=mix(Lv,vec3(.6,.9,1.),.35)*qH.w*(.2+.8*max(dot(b,e)/sqrt(d+.02),0.))/(1.+d*1.2);}col+=(alb+.01)*s*.20;}
 // 물에 튕긴 빛이 벽과 천장에서 일렁인다: 서쪽 문에서는 저녁 해, 돌 물길 위에서는 켜진 물
 if(rr<6.8&&P.y>18.3){vec3 e=${v3(at(3.6,Q.out+4,17.35))}-P;float d=dot(e,e),a=(.55+.75*qP)*max(dot(b,e)/sqrt(d),0.)*exp(-sqrt(d)*.42)*smoothstep(18.3,19.4,P.y);vec2 cu=n.y<-.35?P.xz:vec2(dg*.10,P.y);if(a>.004)col+=alb*vec3(1.,.62,.30)*caus(cu*1.25)*a*1.25;
  if(qT>0.&&sR>-1.&&sR<11.5){float dt=qT-TA(max(sR,0.));if(dt>0.)col+=alb*vec3(.42,.86,.92)*caus(cu*4.2+vec2(qF.z*.05,0.))*min(dt,1.)*(.5+1.6*exp(-dt*.5))*exp(-max(P.y-18.3,0.)*.75)*smoothstep(3.6,5.6,rr)*.20;}}
 if(K_.y>.002)col*=exp(-(K_.y*2.2+.10)*vec3(1.35,.42,.38));
 }`;
 const o={irr:'texture2D(lm,L).rgb*mix(.66,1.,smoothstep(271.,278.,P.x))',vh:'attribute vec4 col;varying vec4 K_;uniform float qG;',vm:'K_=col;if(abs(col.w-.5)<.2)P.y+=qG;',head:HEAD+'#define d2_ .0174533\n'+GL,cut,lit,wet:'wX',T:`mix(HE-P,HW-P,smoothstep(.35,.62,texture2D(lm,L).r/max(texture2D(lm,L).r+texture2D(lm,L).b,1e-3)))+vec3(0.,.35,0.)`,uniforms:{...HU,wl:{value:0},spot:{value:new THREE.Vector3(0,-900,0)}}};
 const mats={hall_lm:stoneMat(0,TS_,lm,o),hallrock_lm:stoneMat(0,TR_,lm,{rock:1,side:THREE.DoubleSide,...o})};mats.hallgate_lm=mats.hall_lm;
 // 굴 어귀(돌 테두리 앞): 큰 방 바위와 같은 결에, 가까운 벽의 구운 빛을 정점마다 담아 온다
 mats.mouth_rk=stoneMat(0,TR_,lm,{rock:1,side:THREE.DoubleSide,vh:'attribute vec4 col;varying vec4 K_;',vm:'K_=col;',head:'varying vec4 K_;',irr:'K_.rgb'});
 // 협곡 쪽 굴 어귀의 돌 테두리. 빛은 정점마다 담아 온다
 mats.ring_st=stoneMat(0,TS_,lm,{blk:1,side:THREE.DoubleSide,vh:'attribute vec4 irr;varying vec4 K_;',vm:'K_=irr;',head:'varying vec4 K_;',irr:'K_.rgb'});
 // 둑길에서 문턱까지의 새 돌(causeway.js). 둑길 쪽에서는 물가의 물때가 끼고, 굴 안으로 갈수록 분수실 돌처럼 맑아진다
 mats.way_st=stoneMat(0,TS_,lm,{blk:1,vh:'attribute vec4 irr;varying vec4 K_;',vm:'K_=irr;',head:'varying vec4 K_;',irr:'clamp(K_.rgb,.03,.42)',T:'mix(vec3(260.,24.,-60.),vec3(277.,21.2,-59.5),smoothstep(266.,272.,P.x))-P',uniforms:{wl:{value:0},spot:{value:new THREE.Vector3(0,-900,0)}},wet:`max(wet0,smoothstep(.30,.02,P.y-18.+(m2-.5)*.3))`,
  cut:`{if(eg_<8.)eg_=eg_*1.6+.017;b=normalize(mix(b,n,.45));float y=P.y-18.,q=1.-smoothstep(267.,275.,P.x);alb=mix(alb,vec3(.040,.050,.022)*(.5+h),smoothstep(.95,.05,y+(m2-.5)*1.1+(h-.5)*.25)*smoothstep(-.5,0.,y)*mix(.16,.60,q));if(y<0.)alb*=exp(-(-y*1.5+.15)*vec3(1.35,.42,.38));}`});
 // ---------- 물 띠
 const LIGHT=`vec3 Lc(vec3 p){float a=distance(p,HW),b=distance(p,HE),m=distance(p,${v3(MOUTH)}),e=distance(p,${v3(EAST)});return vec3(1.,.60,.30)*(1.1*exp(-a*.42)+1.6*exp(-m*.30))+vec3(.20,.62,.70)*(.20*exp(-b*.45)+.16*exp(-e*.22))+vec3(.018,.022,.022);}
vec3 envR(vec3 p,vec3 r){vec3 c=Lc(p)*vec3(.26,.25,.23)*(.5+.5*r.y);bool w_=p.x>${f2(at(6.3,Q.door[1],0).x)};bool e_=distance(p.xz,HC)>7.&&!w_;vec3 w=(w_?${v3(MOUTH)}:HW)-p,e=(e_?${v3(EAST)}:HE)-p;float dw=length(w),de=length(e),a=max(dot(r,w)/dw,0.),b=max(dot(r,e)/de,0.);
 return c+vec3(1.,.62,.30)*(pow(a,40.)*(w_?5.:1.5)+pow(a,7.)*.22)/(1.+dw*.10)+vec3(.25,.80,.90)*(pow(b,18.)*.16+pow(b,5.)*.03)/(1.+de*.12);}
`;
 const fo=new THREE.DataTexture(foamMap(),512,512);fo.wrapS=fo.wrapT=THREE.RepeatWrapping;fo.minFilter=THREE.LinearMipmapLinearFilter;fo.magFilter=THREE.LinearFilter;fo.generateMipmaps=true;fo.anisotropy=4;fo.needsUpdate=true;   // 협곡의 못과 같은 거품 그물(코드로 만든 그림)
 const U={...FU,...HU,time:base.time,wn:base.wn,fo:{value:fo}};
 mats.hallwater=new THREE.ShaderMaterial({uniforms:U,transparent:true,side:THREE.DoubleSide,vertexShader:HEAD+`attribute vec4 col;varying vec3 P;varying vec2 T;varying vec4 K;varying float ty;void main(){vec3 p=position;T=vec2(uv.x,uv.y*32.);K=col;ty=floor(col.x*8.+.5);p.y+=col.z*.14*qP;
 if(ty>1.5&&ty<3.5){float dt=ageW(T.y,ty),v=K.y;if(dt<0.)p.y-=.32;else p.y+=(-.22*exp(-dt*7.)+.115*exp(-abs(dt-.35)*3.)+.020*sin(T.y*2.6-qF.z*1.4)*exp(-dt*.25)+.007*sin(T.y*5.1-qF.z*2.3+T.x*3.)+(T.x-.5)*.05*(1.+exp(-dt*.8)*1.5))*(1.-.7*v);}
 else if(ty<.5)p.y-=qI*smoothstep(8.,17.,T.y+(T.y>19.?20.:0.));P=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:FIELD+HEAD+LIGHT+`varying vec3 P;varying vec2 T;varying vec4 K;varying float ty;uniform float time;uniform sampler2D wn;
void main(){float f=ty<.5?qF.x:ty<1.5?qF.y:ty<3.5?qF.z:qF.w,rg=K.y,dt=99.,hd=0.;
 // 떨어지는 데(물길 끝에서 못으로, 늘 새는 턱에서 도랑으로): h_ = 턱에서 떨어진 높이. 무늬를 떨어진 만큼 늘이고, 못의 물낯 아래는 그리지 않는다
 float rc=distance(P.xz,HC),lp=rc<2.70?${f2(Q.w[2]-.05)}:ty>.5&&ty<1.5&&rc>5.1?${f2(Q.w[0]-.03)}:-9.,h_=ty>3.5||ty<.5?0.:max(lp-P.y,0.),lv=mix(${f2(Q.w[3])},${f2(Q.w[4])},qP),fk=max(smoothstep(.004,.05,h_),ty>.5&&ty<3.5?smoothstep(2.68,2.52,rc):0.),un=rc<2.70?P.y-lv:9.;if(un<-.004)discard;
 vec2 T_=vec2(T.x,T.y-h_*h_/(h_+.05)*.75),c=vec2(T.x*.62,T_.y-f);
 vec4 a=texture2D(wn,vec2(c.x*.55,c.y*.24)),b=texture2D(wn,vec2(c.x*1.3+.37,(T_.y-f*1.35)*.52+.2)),g=texture2D(wn,vec2(c.x*2.4+a.x*.25,(T_.y-f*.86)*.95));
 if(ty>1.5&&ty<3.5){dt=ageW(T.y,ty)+(b.b-.5)*.10-abs(T.x-.5)*.10;if(qT<0.||dt<0.)discard;hd=exp(-dt*1.9);}
 float sp=ty<.5?.5:ty>3.5?.7+.5*qP:1.;vec2 n2=((a.xy-.5)*.9+(b.xy-.5)*.7+(g.xy-.5)*.35)*sp*(.55+.9*rg+.9*hd);
 vec3 dx=dFdx(P),dy=dFdy(P),gn=normalize(cross(dx,dy));if(gn.y<0.)gn=-gn;
 if(fk>0.){vec2 o_=normalize(HC-P.xz);gn=normalize(mix(gn,vec3(o_.x,.18+1.6*exp(-h_*16.),o_.y),fk));n2.x*=1.+1.5*fk;}vec3 V=normalize(cameraPosition-P),N=normalize(gn+vec3(n2.x,0.,n2.y)*.55);float nv=max(dot(N,V),0.),F=.02+.98*pow(1.-nv,5.);vec3 r=reflect(-V,N);r.y=abs(r.y);
 vec3 L=Lc(P);if(qH.w>0.)L+=vec3(.16,.95,.88)*qH.w*.5/(1.+dot(P-qH.xyz,P-qH.xyz)*1.5);
 // 거품: 떨어지는 곳과 물머리. 결을 따라 찢어진다
 float edge=smoothstep(.5,.40,abs(T.x-.5)),fm=smoothstep(.62-.42*rg-.55*hd,1.02-.38*rg-.45*hd,g.b*.55+b.b*.45+.18*rg+.30*hd)*(rg*.85+hd)+(.20+.5*exp(-dt*.7))*smoothstep(.30,.0,min(T.x,1.-T.x)*6.)*step(1.5,ty)*step(ty,3.5)*g.b;fm=clamp(fm,0.,1.);
 vec3 col=vec3(.0010,.0042,.0046)*(1.+7.*L)+envR(P,r)*F*1.4;col=mix(col,vec3(.74,.80,.80)*(L*.42+.003),fm*.9);
 col+=vec3(.16,.95,.88)*(hd*(.55+1.5*smoothstep(.45,.8,g.b))*.9+(ty>1.5&&ty<3.5?.030+.05*smoothstep(.5,.8,b.b)*(1.+.3*sin(time*1.57-T.y*.5)):0.));
 float al=clamp(F+.42+.25*rg,0.,1.);al=max(al,fm*.95)*(ty>1.5&&ty<3.5?smoothstep(0.,.05,dt):1.)*mix(1.,edge,.35);if(ty<.5)al*=smoothstep(0.,1.6,T.y);
 // 떨어지는 막: 가운데는 매끈하고 얇아 뒤가 비치고, 내려갈수록 결을 따라 갈라져 끝이 술로 풀린다. 양옆은 도톰한 물줄기로 모인다
 if(fk>0.){float eu=min(T.x,1.-T.x)+(a.b-.5)*.26*fk+(g.b-.5)*.12*fk,tn=g.b*.55+b.b*.45,tr_=smoothstep(.02,.26,h_);al*=smoothstep(.05*fk,.20*fk+.02,eu)*smoothstep(-.004,.022,un+(g.b-.5)*.03)*mix(1.,smoothstep(.36+.10*tr_,.60+.06*tr_,tn+.22*smoothstep(.30,.08,eu)+.10*exp(-h_*20.)),tr_);
  float wh=smoothstep(.50,.74,tn+.10*tr_)*(.35+.65*tr_)+smoothstep(.045,.0,un)*(.25+1.1*g.b)+.35*smoothstep(.26,.10,eu)*g.b;col*=1.-.45*fk;col=mix(col,vec3(.70,.80,.80)*(L*.42+.004)+vec3(.12,.60,.56)*(ty>1.5?.045:.004),clamp(wh,0.,1.)*fk*.85);}
 gl_FragColor=vec4(max(col/max(al,.35),0.),al);}`});
 // ---------- 가운데 못
 const pool=new Reflector(new THREE.CircleGeometry(Q.pool+.03,56),{textureWidth:640,textureHeight:360,multisample:0,clipBias:.002,shader:{name:'hallpool',uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null}},
 vertexShader:`uniform mat4 textureMatrix;varying vec4 R_;varying vec3 P;void main(){R_=textureMatrix*vec4(position,1.);P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
 fragmentShader:FIELD+HEAD+LIGHT+`uniform float time;uniform sampler2D wn,fo,tDiffuse;varying vec4 R_;varying vec3 P;
 const vec2 IN1=${(p=>`vec2(${f2(p.x)},${f2(p.z)})`)(at(2.32,Q.in+(158-Q.in),0))},IN2=${(p=>`vec2(${f2(p.x)},${f2(p.z)})`)(at(2.30,Q.end,0))},OUT1=${(p=>`vec2(${f2(p.x)},${f2(p.z)})`)(at(2.6,Q.out,0))};
 vec2 src(vec2 p,vec2 c,float a,float k,float w){vec2 e=p-c;float r=length(e);return e/max(r,.05)*(sin(r*k-time*w)+.5*sin(r*k*1.7-time*w*1.5+e.x*2.))*a/(1.+r*r*1.8);}
 void main(){vec2 q=P.xz-HC;float pr=length(q),qs_=qB<0.?-1.:min(qB,ageW(${f2(Q.race+3.8)},3.)),in2=qs_>=0.?1.-exp(-qs_*3.):0.,bs=qs_>=0.?exp(-qs_*.45):0.;   // 물이 정말 닿은 뒤부터 끓는다
  // 못의 흐름: 든 물이 가운데로 밀고 나가 기둥을 돌아 나가는 물길로 빠진다. 무늬는 이 흐름을 타고 간다(두 벌을 어긋난 때에 되돌려 섞는다)
  vec2 e2=P.xz-IN2,i2=normalize(HC-IN2),eo=OUT1-P.xz;float al2=dot(e2,i2),ac2=dot(e2,vec2(-i2.y,i2.x)),r2=length(vec2(max(abs(ac2)-.17,0.)*1.15,al2*(al2>0.?.62:1.8))),sg=dot(q,vec2(-i2.y,i2.x))>0.?1.:-1.;
  vec2 fl=(.10+in2)*((i2*(.35+al2*.3)+vec2(-i2.y,i2.x)*ac2*.9)*.62*exp(-r2*1.1)+vec2(-q.y,q.x)*-sg*.085+eo/max(length(eo),.3)*(.05+.28*exp(-dot(eo,eo)*1.6)));
  float ph_=time/2.2+.3*sin(P.x*1.7+sin(P.z*2.1)),pa=fract(ph_),pb=fract(ph_+.5),pw_=abs(pa*2.-1.);vec2 qa=P.xz-fl*2.2*(pa-.5),qb=P.xz-fl*2.2*(pb-.5)+vec2(.37,.71);
  vec3 na=mix(texture2D(wn,qa*.52).xyz,texture2D(wn,qb*.52).xyz,pw_),nb=mix(texture2D(wn,qa*1.55+.3).xyz,texture2D(wn,qb*1.55+.3).xyz,pw_);
  vec2 n=((na.xy-.5)+(nb.xy-.5)*.7)*.11*(1.+(1.2+2.2*exp(-r2*1.2))*in2);
  n+=src(P.xz,IN1,.085,17.,6.5)+e2/max(length(e2),.05)*(sin(r2*15.-time*8.+(na.z-.5)*4.)+.5*sin(r2*27.-time*12.+(nb.z-.5)*5.))*.17*in2*(1.+bs)*exp(-r2*1.5)*smoothstep(0.,.12,r2);n+=ripple(P.xz)*.34+riffle(P);
  if(qs_>=0.&&bs>.02){float d=distance(P.xz,IN2),f=d-qs_*1.5,d3=pr-.55;n+=normalize(P.xz-IN2+1e-4)*sin(f*9.)*exp(-f*f*2.2)*bs*.55;float f2_=abs(mod(qs_*1.5-1.8+20.,10.)-5.)-d;n+=normalize(q+1e-4)*sin(pr*7.-qs_*5.)*bs*.16;}
  float dO=distance(P.xz,OUT1);n+=normalize(OUT1-P.xz+1e-4)*.10*(.4+qP)*exp(-dO*dO*3.);
  vec3 N=normalize(vec3(n.x,1.,n.y)),V=normalize(cameraPosition-P);float F=.02+.98*pow(max(1.-max(dot(N,V),0.),0.),5.);F=max(F,.10);vec2 uv=R_.xy/R_.w+(n-(nb.xy-.5)*.07*(1.+in2))*vec2(.12,.20);vec3 r=texture2D(tDiffuse,uv).rgb;
  vec3 L=Lc(P);if(qH.w>0.)L+=vec3(.16,.95,.88)*qH.w*.5/(1.+dot(P-qH.xyz,P-qH.xyz)*1.2);
  float w0=nb.z,w1=nb.z;vec4 fa=mix(texture2D(fo,qa*.62+n*.05),texture2D(fo,qb*.62+n*.05),pw_),fb=mix(texture2D(fo,qa*1.7+.31),texture2D(fo,qb*1.7+.31),pw_);float d1=distance(P.xz,IN1),d2=distance(P.xz,IN2);
  float fm=smoothstep(.55,.95,w0*.5+w1*.5+.62*exp(-d1*d1*9.)+in2*(.66*exp(-r2*r2*7.)+.36*exp(-r2*1.7)*(.55+bs)))*(exp(-d1*d1*7.)+in2*exp(-r2*1.15));
  // 떠내려가는 거품 줄기: 든 데서 멀수록 성기다
  // 덮는 넓이 cv_ 만큼만 거품 그물이 남는다: 떨어진 자리는 촘촘하고, 떠내려가며 구멍이 커지다 점점이 흩어진다
  float cv_=in2*clamp(.86*exp(-r2*r2*11.)+(.50+1.3*(na.z-.5)+.25*bs)*exp(-r2*1.25)+.03,0.,1.),nt=mix(fa.r,max(fa.r,fb.r)*.6+fb.g*.4,smoothstep(.5,.95,cv_))-(1.-fb.g)*.22*(1.-cv_);
  fm=max(fm*(1.-in2*step(.2,d1)),smoothstep(1.02-cv_,1.24-cv_,nt+.08)*(.34+.60*cv_)*(.45+.4*fb.g+.35*fb.r));fm+=.5*smoothstep(.05,.0,abs(pr-${f2(Q.pool-.02)}))*w1*(.3+in2*.6);
  vec3 mk=vec3(.0005,.0021,.0023)*(1.+7.*L)+vec3(.16,.95,.88)*bs*.022*exp(-abs(d2-qs_*1.5)*1.6);float a=clamp(F+.36,0.,1.);
  vec3 c=(r*F*1.6+mk*(1.-F))/a;c=mix(c,vec3(.74,.80,.80)*(mix(L,vec3(dot(L,vec3(.3,.45,.25))),.65*in2)*.85+.004)*(.15+1.1*fb.g*(.5+.8*fb.r))+vec3(.10,.52,.48)*.030*in2*exp(-r2*1.3)*(.4+.9*fb.g),clamp(fm,0.,1.)*.85);a=max(a,clamp(fm,0.,1.)*.9);gl_FragColor=vec4(max(c,0.),a);}`}});
 pool.material.transparent=true;Object.assign(pool.material.uniforms,U);pool.rotation.x=-Math.PI/2;pool.position.set(cx,Q.w[3],cz);pool.renderOrder=1;
 // 유적에서 들여다볼 때는 큰 방을 그리지 않으므로 돌 테두리 자리에 어둠 한 장을 세운다. 방 벽의 실틈까지 덮게 바위 속으로 넓게 둔다
 const plug=new THREE.Mesh(new THREE.PlaneGeometry(32,8),new THREE.MeshBasicMaterial({color:new THREE.Color(.0015,.005,.0055),side:THREE.DoubleSide}));{const m=Q.mouth;plug.position.set(m[0],m[1]+1.6,m[2]);plug.lookAt(m[0]+m[3],m[1]+1.6,m[2]+m[4]);plug.visible=false;G.add(plug)}
 pool.camera.layers.set(3);G.add(pool);   // 못의 반사에는 층 3(분수실과 그 옆의 굴)만 그린다
 const near2=(c,r)=>Math.hypot(c.x-cx,c.z-cz)<r;let was=null;
 return{group:G,mats,pool,Q,at,MK,W,E,tick(c,parent,water){plug.visible=!!water&&!water.visible&&c.x>296;pool.position.y=Q.w[3]+(Q.w[4]-Q.w[3])*HU.qP.value;const v=c.x>258;pool.visible=v&&near2(c,15);
  // 큰 방의 천창보다 동쪽에서는 분수실을, 분수실 안과 그 서쪽에서는 큰 방의 거울 물을 그리지 않는다. 나머지는 vis.json 이 가려낸다
  const k=!parent?0:c.x<236?1:near2(c,7.2)||c.x>284?2:0;if(k===2&&water)water.visible=false;
  if(parent&&k!==was){was=k;for(const m of parent.children){const n=m.userData.k;if(n?.startsWith('hall')){m.layers.enable(3);m.userData.off=k===1}else if(n==='tube2')m.layers.enable(3)}}
  if(parent)for(const m of parent.children)if(m.userData.off)m.visible=false}}}
