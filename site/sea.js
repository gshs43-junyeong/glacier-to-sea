// 바다와 구름 하늘. 바다는 보는 쪽으로 펼친 부채꼴 격자 하나, 잔물결은 매 프레임 512² 그림에 새로 그린다. 구름은 미리 구운 그림(sky_bake.py)이다.
import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {bytes,image} from './zpk.js';
import {SKY,LAMP} from './mats.js';
import {FIELD} from './act/field.js';
const sm=(a,b,v)=>{v=Math.min(1,Math.max(0,(v-a)/(b-a)));return v*v*(3-2*v)};
// ---------- 하늘: skyc 위에 새털구름과 층적운을 얹는다. l = 흐림 단계(반사에서 거칠수록 크게)
export const SKYFULL=`uniform sampler2D cld,seaT;uniform float cldA;
vec2 cldUV(vec3 d){float a=atan(d.z,d.x)+cldA;return vec2((a+.6*sin(a))*.15915494+.5,pow(max(asin(clamp(d.y,0.,1.))*.63661977,0.),.6));}
// 덮임, 해를 받은 정도, 하늘빛. 가장자리는 잔 잡음으로 뜯어 또렷하게 한다
vec3 cldAt(vec3 d,float l,float hi){vec2 u=cldUV(d);vec4 c=textureLod(cld,u,l);vec2 q=d.xz/(d.y+.14);
 float n=textureLod(seaT,q*.55+cldA*.4,l).g*.6+textureLod(seaT,q.yx*1.7-cldA*.9,l+.4).g*.4-.5;n/=1.+l*l;float e=4.*c.r*(1.-c.r);c.r=clamp(c.r+n*e*.85*smoothstep(.03,.2,d.y),0.,1.);
 c.r-=hi*.34*(1.-c.r*.6);
 return vec3(smoothstep(.04,.92-hi*.2,c.r)*smoothstep(0.,.011,d.y),mix(mix(c.g,c.b,hi)*(1.+n*.35*smoothstep(.03,.2,d.y)),.38,min(l,1.5)*.5),c.a);}
vec3 skyFull(vec3 d,float l,out float cov){vec3 b=skyc(vec3(d.x,max(d.y,-.02),d.z));float s=max(dot(d,sun),0.),hi=smoothstep(.27,.40,sun.y),y=max(d.y,0.);
 vec3 sc=mix(vec3(2.35,1.04,.40),vec3(1.75,1.42,1.08),hi),am=mix(vec3(.23,.24,.36),vec3(.34,.44,.62),hi);
 // 새털구름: 높은 평면에 비춘 결 두 겹
 vec2 q=d.xz/(y+.10);float lc=max(l,log2(.35/((y+.1)*(y+.1))+1.)-1.5);float w=textureLod(seaT,q*.021+vec2(.31,.12)+cldA*.05,0.).g,f=textureLod(seaT,mat2(.8,.6,-.6,.8)*q*.085+vec2(cldA*.22,.4),lc).b,f2=textureLod(seaT,mat2(.95,-.3,.3,.95)*q*.23+vec2(cldA*.4,.1),lc+.5).b;
 float ci=smoothstep(.42,1.05,f*.62+f2*.22+w*.42-.12-hi*.10)*smoothstep(.05,.22,y)*.62;b=mix(b,b*.55+sc*(.26+.55*s*s*s+.8*pow(s,24.)),ci);
 vec3 c=cldAt(d,l,hi);vec3 k=sc*c.y*(.55+(.9*s*s*s+2.2*pow(s,14.))*(1.-.5*hi))+(b*.35+am*.6)*c.z*1.3;
 k=mix(b,k,1.-exp(-asin(min(y,1.))*18.));cov=c.x;
 b+=vec3(1.,.70,.38)*(pow(s,260.)*.55+pow(s,1500.)*1.3)*(1.-.75*c.x);   // 해 둘레 번짐
 return mix(b,k,c.x);}`;
export function makeSky(U){return new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:U,vertexShader:`varying vec3 D;void main(){D=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
 fragmentShader:SKY+SKYFULL+`varying vec3 D;void main(){vec3 d=normalize(D);float a;vec3 c=skyFull(d,0.,a);gl_FragColor=vec4(c*(1.+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.03)+vec3(1.,.78,.5)*smoothstep(.99975,.9999,dot(d,sun))*40.*(1.-a)*(1.-a),1.);}`})}
// ---------- 물가: 땅 재질도 쓰는 조각. seaM = 땅 높이, 파도가 닿는 시각, 파도 세기, 바위까지 거리
export const SWASH=`uniform sampler2D seaM;
const float SWT=6.5;
// 바닷가 그림 읽기. 그림 밖에서는 먼바다로 이어 준다
vec4 swMap(vec2 p){vec2 b=vec2(p.x,-p.y),c=clamp(b,vec2(384.,-10.),vec2(480.,170.)),o=b-c;vec4 m=textureLod(seaM,((c-vec2(384.,-10.))/.4+.5)/vec2(241.,451.),0.);float e=length(o);
 m.x=mix(m.x,-12.,smoothstep(0.,7.,e));m.y+=(dot(o,vec2(-.99027,.13917)))/7.67;m.z*=exp(-e*.012);m.w+=e;return m;}
float swPh(vec2 p,vec4 m,float t){return(t-m.y)/SWT+.10*sin(p.x*.031+p.y*.047)+.055*sin(p.y*.113-p.x*.041+1.3);}
// 파도마다, 자리마다 다른 세기 (.55~1.25)
float swVar(vec2 p,float n){return .9+.2*sin(p.y*.071+p.x*.023+n*2.4)+.15*sin(p.y*.163-p.x*.05+n*4.1+.7);}
// x = 지금 물이 닿는 땅 높이, y = 최근에 닿았던 높이(서서히 내려간다). 밀려올 때 빠르고 빠질 때 느리다
vec2 swashM(vec2 p,vec4 m,float t){float f=swPh(p,m,t),n=floor(f),r=-1.,w=-1.,l=.05*sin(p.y*.9+p.x*.5+n)+.03*sin(p.y*2.1-p.x*1.3+n*3.);
 for(int i=0;i<3;i++){float k=n-float(i),a=f-k,R=m.z*(.25+.85*swVar(p,k))+l*min(m.z*4.,1.),q=min(a/1.35,1.);q=pow(q,.72);float u=(R+.14)*4.*q*(1.-q)-.14;r=max(r,u);w=max(w,a<.5145?u:R-(R+.14)*pow(clamp((a-.5145)/2.4855,0.,1.),1.6));}
 return vec2(r,max(r,w));}
vec2 swash(vec2 xz,float time){return swashM(xz,swMap(xz),time);}
`;
// 물가의 얇은 물과 거품. 바다 판과 모래 재질이 같은 식을 읽어 이음새가 없다. x = 물 깊이(음수면 마른 땅), y = 거품이 덮은 정도, z = 거품 두께, w = 앞머리 띠
// 앞머리가 지나간 지 오래될수록 문턱이 올라가 그물의 구멍이 커진다. px = 화면 한 점이 덮는 길이
export const SURF=`float sfT(vec2 u,float k,float px){return textureLod(seaT,u*k,max(log2(px*k*512.),0.)).r;}
vec4 swFilm(vec2 p,vec4 m,float t,float px){const vec2 D_=vec2(-.990,-.139);float f=swPh(p,m,t),n=floor(f),l=.05*sin(p.y*.9+p.x*.5+n)+.03*sin(p.y*2.1-p.x*1.3+n*3.),g1=textureLod(seaT,p*.13,max(log2(px*66.),1.)).g,g2=textureLod(seaT,p.yx*.61,max(log2(px*312.),1.)).g;
 float h=m.x+(g1-.5)*.050+(g2-.5)*.022,r=-1.,A=9.,ps=0.,up=0.;
 for(int i=0;i<3;i++){float k=n-float(i),a=f-k,R=m.z*(.25+.85*swVar(p,k))+l*min(m.z*4.,1.),q=pow(min(a/1.35,1.),.72);r=max(r,(R+.14)*4.*q*(1.-q)-.14);if(R<h)continue;
  float s=sqrt(clamp(1.-(h+.14)/(R+.14),0.,1.)),a1=1.35*pow(.5-.5*s,1.389),a2=1.35*pow(.5+.5*s,1.389);if(a>a1&&a-a1<A){A=a-a1;ps=max(a-a2,0.);up=smoothstep(.62,.40,a);}}
 float ov=r-h,sg=smoothstep(.03,.14,m.z),T=A*SWT,bd=ov>0.?exp(-ov/(.009+.016*g1))*(.30+.70*up)*(.55+.75*g2):0.,la=(.50*exp(-T*.60)+.26*exp(-T*.17))*(.55+.90*g1);
 la=mix(la,mix(.10*g1,la,smoothstep(0.,1.4,T)),smoothstep(-.02,-.16,m.x));if(ps>0.)la*=exp(-ps*SWT*1.5);float fo=clamp(max(bd,la),0.,1.)*sg*step(A,8.);if(fo<.02)return vec4(ov,0.,0.,bd*sg);
 vec2 u=p-D_*max(r,h)*3.2;u+=(vec2(g2,g1)-.5)*.10;float L=sfT(u,.27,px)*.58+sfT(mat2(.8,.6,-.6,.8)*u,.83,px)*.42,th=1.-fo*.92;
 return vec4(ov,smoothstep(th,th+.10+.16*fo,L)*smoothstep(-.004,.004,ov+ps*9.),smoothstep(th,th+.62,L)*(.35+.65*fo),bd*sg);}
`;
// 너울과 부서지는 파도: x = 높이, y = 한계에 견준 높이(1 이면 부서진다), z = 마루에서 벌어진 정도(-는 앞쪽)
const SWELL=`vec3 swell(vec2 p,vec4 m,float t){float f=swPh(p,m,t)+.5,n=floor(f),a=f-n-.5,v=swVar(p,n),H=m.z*v,lim=max(-m.x,0.)*.40+.03,s=smoothstep(.35,1.15,H/lim),A=min(H,lim);
 float x=a<0.?max(a/(1.-.78*s),-.5):a*(1.-.15*s);float c=pow(max(.5+.5*cos(6.2831853*x),0.),1.+1.6*s);return vec3(A*c-min(m.z*.9,lim)*.33,H/lim,a);}
`;
// ---------- 큰 물결 여덟: 방향, 길이, 높이. 격자가 성긴 곳과 얕은 곳에서는 잦아든다
const BIG=[[173,43,.060],[196,31,.062],[158,23.3,.050],[184,17.1,.043],[212,12.3,.034],[149,8.9,.025],[178,6.3,.018],[205,4.4,.012]].map(([d,l,a],i)=>{d*=Math.PI/180;const k=2*Math.PI/l;return[Math.cos(d)*k,-Math.sin(d)*k,a,Math.sqrt(9.81*k),l,i*2.399]});
const G=v=>v.toFixed(5),BIGS=(body)=>BIG.map(([x,z,a,w,l,o])=>`{const vec2 k=vec2(${G(x)},${G(z)});float g=dot(k,q)-${G(w)}*t+${G(o)},a=${G(a)}*smoothstep(1.8,5.,${G(l)}/cell)*smoothstep(0.,1.,dep/${G(.09*l+.3)});${body}}`).join('\n');
const VS=`uniform float time;uniform vec2 apex;uniform vec2 fan;varying vec3 P;varying vec2 Q;varying float vis;varying float cell;`+SWASH+SWELL+`
uniform vec3 sun;uniform sampler2D cld;uniform float cldA;
void main(){float t=time,r=position.y,an=fan.x+(position.x-.5)*fan.y;vec2 q=apex+r*vec2(-sin(an),-cos(an));cell=max(r*.026,.05);vec4 m=swMap(q);float dep=max(-m.x,0.),Y=0.;vec2 D=vec2(0.);
${BIGS('Y+=a*sin(g);D+=normalize(k)*(a*cos(g)*.8);')}
 float kc=1.-smoothstep(3.,9.,cell);vec3 s=swell(q,m,t);Y+=s.x*kc;
 // 물가: 얇은 물이 땅을 타고 오르내린다. 앞머리 너머에서는 땅속으로 숨긴다
 vec2 w=swashM(q,m,t);float over=w.x-m.x,film=m.x+.018+cell*.012+.05*smoothstep(0.,.45,over)-max(-over-.22,0.)*2.;
 float near=smoothstep(-.9,-.15,m.x);Y=mix(Y,max(Y,film),near);if(m.x>0.)Y=max(film,min(Y,film));
 P=vec3(q.x+D.x*min(dep,1.),Y,q.y+D.y*min(dep,1.));Q=q;
 // 해가 구름에 가렸는지
 {float a=atan(sun.z,sun.x)+cldA;vis=1.-smoothstep(.1,.8,textureLod(cld,vec2((a+.6*sin(a))*.15915494+.5,pow(asin(sun.y)*.63661977,.6)),2.).r)*.92;}
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);{float b_=.12*smoothstep(-.40,-.08,m.x)*smoothstep(.1,.9,m.w);if(b_>0.){vec4 c_=projectionMatrix*viewMatrix*vec4(P+normalize(cameraPosition-P)*b_,1.);gl_Position.z=c_.z/c_.w*gl_Position.w;}}
 gl_Position.z=min(gl_Position.z,gl_Position.w*.999995);}`;
const FS=()=>FIELD+SKY+LAMP+SKYFULL+SWASH+SURF+SWELL+`uniform float time;uniform sampler2D wav;uniform vec4 OB[NOB];varying vec3 P;varying vec2 Q;varying float vis;varying float cell;
// 기둥과 곶이 가리는 정도: 물에서 d 쪽으로 본 원기둥들
float block(vec3 p,vec3 d,float so){float hl=max(length(d.xz),1e-3),o=0.;vec2 h=d.xz/hl;float sl=d.y/hl;for(int i=0;i<NOB;i++){vec2 e=OB[i].xy-p.xz;float a=dot(e,h);if(a<=0.)continue;float w=abs(e.x*h.y-e.y*h.x),f=.12+a*so;o=max(o,smoothstep(OB[i].z+f,OB[i].z-f,w)*smoothstep(OB[i].w+f,OB[i].w-f,a*sl+p.y));}return o;}
// 땅이 가리는 정도: 바닷가 높이 그림을 따라 여섯 걸음 (d.y 가 낮을 때만 뜻이 있다)
float land(vec3 p,vec3 d,float so){float hl=max(length(d.xz),1e-3),sl=d.y/hl,o=0.,s=1.1;vec2 h=d.xz/hl;for(int i=0;i<6;i++){float z=swMap(p.xz+h*s).x;o=max(o,smoothstep(-.10-s*so,.10+s*so,z-p.y-s*sl));s*=1.95;}return o;}
void main(){vec3 gv=gust(vec3(P.x,1.,P.z));float gw=length(gv.xz);vec3 v=cameraPosition-P;float D=length(v);vec3 V=v/D;float t=time;vec2 q=Q;vec4 m=swMap(q);float dep=max(-m.x,0.),fp=max(cell*.3,D*.0012/max(V.y,.004));   // fp: 화면 한 점이 덮는 물의 길이
 vec2 sw=swashM(q,m,t);float over=sw.x-m.x;float fr_=smoothstep(26.,40.,D);if(m.x>.10&&fr_<=0.||m.x>-.02&&over<-.05)discard;   // fr_: 먼 해안은 모래 재질이 아닐 수 있어 바다 판이 끝까지 그린다. 뭍 위의 얇은 물은 모래 재질이 그린다. 여기서 그리면 모래 형상과 엇갈려 모서리가 각진다
 vec4 sf_=m.x>-.6?swFilm(q,m,t,D*.0012/sqrt(max(V.y,.05))):vec4(0.);float sk_=smoothstep(-.6,-.12,m.x);
 // ---- 물결의 기울기
 vec2 S=vec2(0.);
${BIGS('S+=k*(a*cos(g));').replace(/smoothstep\(1\.8,5\.,([\d.]+)\/cell\)/g,'smoothstep(1.5,5.,$1/fp)')}
 vec3 s0=swell(q,m,t);const float E=.4;float sf=1.-smoothstep(4.,14.,fp);
 if(sf>0.){vec2 g=vec2(swell(q+vec2(E,0.),swMap(q+vec2(E,0.)),t).x,swell(q+vec2(0.,E),swMap(q+vec2(0.,E)),t).x)-s0.x;S+=g/E*sf*smoothstep(.03,.4,dep);}
 // 잔물결 그림을 크기와 방향을 바꿔 세 번 읽는다. 뒤 두 채널은 제곱 평균이라 줄여 읽어도 거칠기가 남는다
 float gust=textureLod(seaT,q*.0045+t*vec2(-.0011,.0004),1.).g*.65+textureLod(seaT,q.yx*.017+t*vec2(.0012,-.003),1.).g*.35;float calm=mix(.55,1.25,smoothstep(.25,.75,gust))*mix(.35,1.,smoothstep(.05,1.1,dep));
 const mat2 M1=mat2(.8,.6,-.6,.8),M2=mat2(.39,-.92,.92,.39);vec4 a=texture2D(wav,q*.0526,.7),b=texture2D(wav,M1*q*.0191,.7),c=texture2D(wav,M2*q*.19,.5);float fn=1.-smoothstep(8.,40.,D);
 vec2 sa=a.xy,sb=b.xy*M1,sc=c.xy*M2;S+=(sa*.80+sb*.62+sc*.55*fn)*calm;
 float va=dot(a.zw,vec2(1.))-dot(a.xy,a.xy),vb=dot(b.zw,vec2(1.))-dot(b.xy,b.xy),vc=dot(c.zw,vec2(1.))-dot(c.xy,c.xy);
 float s2=.5*(max(va,0.)*.64+max(vb,0.)*.38+max(vc,0.)*.30*fn+.0035*(1.-fn))*calm*calm+.0011+.0018*smoothstep(2.,30.,D);
 {float k=smoothstep(2.,14.,fp);s2+=.0022*k;}
  // 숨이 지나는 자리는 잔물결이 일고 어두워진다
  S-=ripple(P.xz)*.35+riffle(P);if(gw>.01)s2+=.012*min(gw,1.5);vec3 N=normalize(vec3(-S.x,1.,-S.y));
 // 낮게 볼수록 나를 향한 면이 더 보인다: 퍼짐만큼 법선을 눈 쪽으로 기울인다
 float sg=sqrt(s2);vec2 vh=V.xz/max(length(V.xz),1e-3);N=normalize(N+vec3(vh.x,0.,vh.y)*min(s2/max(V.y,.02),sg*1.1));
 float nv=dot(N,V);if(nv<.02){N=normalize(N+V*(.02-nv));nv=max(dot(N,V),.01);}
 float F=.02+.98*pow(max(1.-nv,0.),5.*exp(-2.69*sg))/(1.+22.7*pow(sg,1.5));
 // ---- 하늘 반사
 vec3 r=reflect(-V,N);r.y=abs(r.y)+.004;r=normalize(r);float cv;vec3 sky=skyFull(r,clamp(log2(max(sg*150.,length(fwidth(r))*750.)),0.,6.),cv);
 float nr=1.-smoothstep(160.,320.,distance(P.xz,vec2(450.,-65.))),bl=nr>0.?block(P,r,sg*.7)*nr:0.;if(D<140.)bl=max(bl,land(P,r,sg*.5)*smoothstep(140.,90.,D));sky=mix(sky,vec3(.045,.043,.05)+skyc(vec3(-r.x,.35,-r.z))*.10,bl);
 // ---- 해길: 해를 비추는 기울기가 얼마나 있는지 (정규 분포)
 vec3 sE=mix(vec3(4.0,2.55,1.35),vec3(3.6,3.0,2.3),smoothstep(.27,.40,sun.y))*vis;float sh=nr>0.?1.-block(P,sun,.03)*nr:1.;if(D<140.)sh*=1.-land(P,sun,.03)*smoothstep(140.,90.,D);vec3 h=normalize(V+sun);vec2 ds=-h.xz/max(h.y,.05)-(-N.xz/max(N.y,.05));float g2=s2+.0006;
 float pd=exp(-min(dot(ds,ds)*.5/g2,60.))/(6.2831853*g2),hv=max(dot(h,V),0.);float gl=pd*(.02+.98*pow(1.-hv,5.))/(4.*max(h.y*h.y*h.y*h.y,.05)*max(V.y+sg*.6,.06));vec3 glit=sE*vec3(1.,.88,.68)*min(gl*.7,7.)*sh;
 // ---- 물속: 하늘빛과 해가 흩어진 색, 마루를 뒤에서 비추는 빛
 vec3 am=skyc(normalize(vec3(-.2,.75,.1)));float ny=max(sun.y,0.);vec3 lit=am*.8+sE*ny*sh*.55;
 float shal=exp(-dep*.55);vec3 wc=mix(vec3(.010,.050,.060),vec3(.055,.120,.098),shal);vec3 body=wc*lit;
 float up=clamp((P.y+.05)*2.2,0.,1.),bk=pow(max(dot(-V.xz,normalize(sun.xz)),0.),3.);body+=sE*sh*vec3(.030,.090,.052)*bk*up*(.25+1.6*clamp(dot(S,-normalize(sun.xz))*2.+.3,0.,1.));
 float cw=sqrt(1.-(1.-V.y*V.y)*.565),wd=max(P.y-m.x,0.),pa=wd*(.6+1./cw);wd=pa;vec3 T=exp(-vec3(.95,.34,.30)*pa*1.7-.05*shal*pa);
 vec2 mb=vec2(P.x,-P.z);float edge=max(smoothstep(6.,0.,min(min(mb.y+10.,170.-mb.y),480.-mb.x)),0.);T*=1.-edge;T*=exp(-max(max(dep,s0.x-m.x)/max(V.y,.03)-1.2,0.)*.75);   // 비스듬히 볼 때 깊은 바닥과 물에 잠긴 기둥은 비치지 않는다
 // ---- 거품
 float ft=texture2D(seaT,q*.145+vec2(.012,.02)*sin(t*.4+q.yx*.3)+t*vec2(.004,.002)).r*.62+texture2D(seaT,M1*q*.41-t*vec2(.006,.003)).r*.38;
 float ns=textureLod(seaT,q*.031+t*.004,1.).g,fo=0.;
 float z=s0.z,cr=z<0.?smoothstep(-.085,-.02,z):exp(-z*5.);fo=smoothstep(.62,1.15,s0.y)*cr*(.5+.75*ns);fo=max(fo,smoothstep(.30,.95,s0.y)*exp(-2.4*(z<0.?1.+z:z))*(.30+.75*ns))*smoothstep(.0,.2,dep)*smoothstep(.03,.14,m.z);
 fo=max(fo,(.16+.34*ns)*smoothstep(.02,.14,m.z)*smoothstep(1.1,.1,dep)*smoothstep(-.6,.1,m.x+.55)*(1.-sk_));
 float rk=m.w+.25*sin(t*.9+q.x*1.7+q.y*1.1),wash=.45+.55*smoothstep(-.12,.2,s0.x);fo=max(fo,smoothstep(1.5,.0,rk)*wash*(.55+.5*ns));fo=max(fo,.42*smoothstep(3.4,.6,rk)*wash*ns);
 fo=max(fo,smoothstep(.35,1.7,gw)*(.22+.5*ns)*smoothstep(-.1,.2,dep)); fo=clamp(fo,0.,1.)*(1.-smoothstep(150.,500.,D));float lod=smoothstep(12.,90.,D),fm=mix(smoothstep(1.-fo,1.-fo+.30,ft),fo*fo*.8,lod)*smoothstep(0.,.05,fo),fz=smoothstep(1.-fo,1.55-fo*.7,ft);{float g_=sf_.y*sk_*(1.-lod);fz=mix(fz,sf_.z,step(fm,g_));fm=max(fm,g_);}
 vec3 fN=normalize(N+vec3(0.,.6,0.));vec3 fc=vec3(.60,.61,.60)*(sE*sh*max(dot(fN,sun),0.)*.9+am*.5+skyc(normalize(vec3(sun.x,.3,sun.z)))*.28)*(.72+.45*ft);fc*=mix(.62,1.05,fz);fm*=mix(.55,1.,fz);
 if(lmp.w>0.){vec3 w;float e=lampAt(P,w);if(e>0.){vec3 h=normalize(V-w);vec2 d_=-h.xz/max(h.y,.05)-(-N.xz/max(N.y,.05));float g_=s2*1.6+.004,p_=exp(-min(dot(d_,d_)*.5/g_,60.))/(6.2831853*g_)*(.02+.98*pow(1.-max(dot(h,V),0.),5.))/(4.*max(h.y*h.y*h.y*h.y,.05)*max(V.y+sg*.6,.06));glit+=vec3(1.,.60,.25)*e*min(p_*4.,6.);body+=vec3(1.,.66,.34)*e*1.1;fc+=vec3(1.,.64,.32)*e*2.2;}}
 // ---- 합치기: 앞에 곱한 투명도. 얕은 곳은 뒤의 실제 바닥이 비친다
 float Tm=dot(T,vec3(.3,.45,.25));vec3 col=body*(1.-T)*(1.-F)+sky*F+glit;float al=1.-Tm*(1.-F);col=mix(col,fc,fm*.9);al=mix(al,1.,fm*.9);
 // 뭍에 오르면 모래 재질이 그리는 물에 자리를 넘긴다
 if(m.x>-.12){float cu=smoothstep(-.004,.014,sf_.x)*max(smoothstep(.09,-.03,m.x),fr_);col*=cu;al*=cu;}
 // ---- 대기: 가까이는 다른 재질과 같게, 멀리는 수평선 하늘로
 vec3 e=-V;float fg=1.-exp(-D*.0025);vec3 e1=normalize(vec3(e.x,max(e.y,.03),e.z)),e0=normalize(vec3(e.x,.012,e.z));vec3 hz=mix(min(skyc(e1)*.92,vec3(.92,.78,.68)),skyc(e0),smoothstep(120.,700.,D));
 fg=min(fg,.76+.16*smoothstep(1500.,9000.,D));col=mix(col,hz*al,fg)+glit*fg*.45*exp(-D*.0004);
 // 뭍 쪽 바깥(지도 밖)은 하늘과 같은 색으로 지운다
 float ld=smoothstep(395.,300.,Q.x);if(ld>0.){col=mix(col,skyc(vec3(e.x,max(e.y,-.02),e.z)),ld);al=mix(al,1.,ld);}
 gl_FragColor=vec4(clamp(col,0.,30.),clamp(al,0.,1.));}`;
// ---------- 잔물결 그림: 이어 붙는 파 44개를 물리 속도로 움직여 기울기와 그 제곱을 적는다
const NW=44,LW=19;
function ripples(){let x=7;const rnd=()=>(x=(x*16807)%2147483647)/2147483647,W=[];for(let i=0;i<20;i++)rnd();
 for(let i=0;W.length<NW&&i<4000;i++){const f=W.length/(NW-1),n=4*Math.pow(18,Math.pow(f,.9))*(1+.12*(rnd()-.5)),d=Math.PI+(rnd()+rnd()+rnd()-1.5)*1.25*(1+.5*f)-.12,a=Math.round(n*Math.cos(d)),b=Math.round(-n*Math.sin(d));if(!a&&!b||W.some(w=>w.a===a&&w.b===b))continue;const k=2*Math.PI/LW*Math.hypot(a,b);W.push({a,b,k,w:Math.sqrt(9.81*k+7.4e-5*k*k*k),p:rnd()*6.283,s:.0305*(1-.30*f)*(.7+.6*rnd())})}
 return W}
// 회색 판을 세로로 쌓은 그림 -> RGBA 한 장 (판마다 색 채널 하나)
function unpack(R,src,w,h,n,aniso){src.flipY=false;src.format=THREE.RedFormat;src.colorSpace=THREE.NoColorSpace;src.generateMipmaps=false;src.minFilter=src.magFilter=THREE.NearestFilter;src.needsUpdate=true;
 const rt=new THREE.WebGLRenderTarget(w,h,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping,wrapT:n===3?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping,anisotropy:aniso});
 const m=new THREE.ShaderMaterial({uniforms:{t:{value:src}},depthTest:false,depthWrite:false,vertexShader:`void main(){gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`uniform sampler2D t;float k(int i){return texelFetch(t,ivec2(gl_FragCoord.xy)+ivec2(0,i*${h}),0).r;}void main(){gl_FragColor=vec4(k(0),k(1),k(2),${n===4?'k(3)':'1.'});}`}),f=new FullScreenQuad(m);
 draw(R,f,rt);m.dispose();f.dispose();src.dispose();return rt}
function draw(R,f,rt){const o=R.getRenderTarget(),a=R.autoClear;R.autoClear=false;R.setRenderTarget(rt);f.render(R);R.setRenderTarget(o);R.autoClear=a}
// 바닷가 그림: PNG 바이트를 직접 풀어 색 관리의 영향을 받지 않는다 (sea_map.py 와 짝)
async function seaMap(url){const b=await bytes(url),v=new DataView(b.buffer);let i=8,w=0,h=0;const p=[];while(i<b.length){const n=v.getUint32(i),t=String.fromCharCode(...b.subarray(i+4,i+8));if(t==='IHDR'){w=v.getUint32(i+8)*3;h=v.getUint32(i+12)}if(t==='IDAT')p.push(b.subarray(i+8,i+8+n));i+=12+n}
 const D=new Uint8Array(await new Response(new Blob(p).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());for(let y=0;y<h;y++)D.copyWithin(y*w,y*(w+1)+1,(y+1)*(w+1));
 const L=new DataView(D.buffer).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(D.subarray(4,4+L))),n=H.nx*H.ny,o=new Uint16Array(n*4),half=THREE.DataUtils.toHalfFloat;
 H.q.forEach(([a,s],c)=>{const B=4+L+c*n*3;for(let y=0;y<H.ny;y++){let z=0;for(let x=0;x<H.nx;x++){const k=y*H.nx+x,d=D[B+k]|D[B+n+k]<<8|D[B+2*n+k]<<16;z+=(d>>>1)^-(d&1);o[k*4+c]=half(a+z*s)}}});
 const t=new THREE.DataTexture(o,H.nx,H.ny,THREE.RGBAFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;t.userData.ob=H.ob;return t}
export async function loadSea(base=''){const[map,cld,tex]=await Promise.all([seaMap(base+'sea_map.png'),image(base+'sky_c.webp'),image(base+'sea_t.webp')]);return{map,cld,tex}}
export function makeSea(U,opt){const{R,map,cld,tex}=opt,own=[],objects=map.userData.ob;   // objects: 물에 비치고 그늘을 드리우는 원기둥 (x, y, 반지름, 높이)
 const ct=unpack(R,cld,2048,576,4,1),tt=unpack(R,tex,512,512,3,8);U.cld={value:ct.texture};U.seaT={value:tt.texture};U.seaM={value:map};U.cldA={value:0};
 // 잔물결
 const WV=ripples(),wu={w:{value:WV.map(o=>new THREE.Vector4(o.a,o.b,0,o.s))}},wr=new THREE.WebGLRenderTarget(512,512,{type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,anisotropy:8});
 const wm=new THREE.ShaderMaterial({uniforms:wu,depthTest:false,depthWrite:false,vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`varying vec2 u;uniform vec4 w[${NW}];void main(){vec2 s=vec2(0.);for(int i=0;i<${NW};i++){vec4 a=w[i];float g=6.2831853*dot(a.xy,u)+a.z;s+=normalize(a.xy)*a.w*(cos(g)-.35*sin(2.*g));}gl_FragColor=vec4(s,s*s);}`}),wq=new FullScreenQuad(wm);
 // 부채꼴 격자: 앞 150도, 65,280점. 가로 .59도, 세로는 거리의 2.6% 씩 성겨진다
 const NA=255,NR=254,FAN=150*Math.PI/180,rr=[0];{let r=.35;for(let i=1;i<=NR;i++){rr.push(r);r=r<1.6?r+.16:r<700?r*1.0263:r*1.16}rr[NR]=Math.max(rr[NR],30000)}
 const p=new Float32Array((NA+1)*(NR+1)*3),ix=new Uint16Array(NA*NR*6);let k=0;for(let j=0;j<=NR;j++)for(let i=0;i<=NA;i++){p[k++]=i/NA;p[k++]=rr[j];p[k++]=0}k=0;for(let j=NR-1;j>=0;j--)for(let i=0;i<NA;i++){const a=j*(NA+1)+i,b=a+NA+1;ix[k++]=a;ix[k++]=a+1;ix[k++]=b;ix[k++]=b;ix[k++]=a+1;ix[k++]=b+1}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(new THREE.BufferAttribute(ix,1));
 const mat=new THREE.ShaderMaterial({uniforms:Object.assign(Object.create(null),U,{wav:{value:wr.texture},apex:{value:new THREE.Vector2()},fan:{value:new THREE.Vector2(0,FAN)},OB:{value:objects.map(o=>new THREE.Vector4(o[0],-o[1],o[2],o[3]))}}),defines:{NOB:objects.length},vertexShader:VS,fragmentShader:FS(),side:THREE.DoubleSide,transparent:true,depthWrite:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor});
 const mesh=new THREE.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=-2;own.push(g,mat,wr,wm,wq,ct,tt,map);const f=new THREE.Vector3(),st=FAN/NA;
 // 바다가 산이나 벽에 가려 한 점도 보이지 않으면 잔물결 그림(512x512, 물결 44개)을 새로 만들지 않는다. 가림은 그래픽 장치에 물어보고 답은 몇 장 뒤에 온다. 12장 이어서 안 보일 때만 쉬고, 다시 보일 때 튀지 않게 쉬는 동안에도 6장에 한 번은 만든다
 const gl=R.getContext(),Q=opt.shot?[]:Array.from({length:10},()=>({q:gl.createQuery(),on:0}));let still=0,cq=null;
 mesh.onBeforeRender=()=>{cq=Q.find(e=>!e.on);if(cq){cq.on=1;gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE,cq.q)}else still=0};mesh.onAfterRender=()=>{if(cq){gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE);cq=null}};
 const look=()=>{if(!Q.length)return;still++;for(const e of Q)if(e.on&&gl.getQueryParameter(e.q,gl.QUERY_RESULT_AVAILABLE)){e.on=0;if(gl.getQueryParameter(e.q,gl.QUERY_RESULT))still=0}};
 function tick(t,cam){U.cldA.value=-.10*Math.sin(t*.006);if(!mesh.visible)return;   // 구름은 6도 안에서 아주 느리게 오간다
  look();if(still<12||still%6===0){WV.forEach((o,i)=>{wu.w.value[i].z=(o.p-o.w*t)%6.283185307});draw(R,wq,wr)}
  cam.getWorldDirection(f);const c=cam.position,a=Math.round(Math.atan2(-f.x,-f.z)/st)*st,b=2+Math.min(30,Math.max(0,c.y)*.7),u=mat.uniforms;u.fan.value.x=a;u.apex.value.set(c.x+Math.sin(a)*b,c.z+Math.cos(a)*b);
  // 뭍 깊숙이 있을 때는 바다가 시작되는 거리부터만 그린다
  const d=Math.max(0,(384-c.x)*.9);let j=0;while(j<NR-1&&rr[j+1]<d)j++;g.setDrawRange(0,(NR-j)*NA*6)}
 return{group:mesh,tick,own,dispose(){for(const o of own)o.dispose()}}}
