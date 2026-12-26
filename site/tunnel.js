// 굴 두 곳의 재질과 빛, 유적 쪽 돌문, 협곡 쪽 굴의 물받이와 표식 돌.
// 협곡 쪽 굴은 tunnel_geo.py 와 cave_light.py 가 만든 꾸러미(tn_in.png)로 그리고 꼭짓점마다 구운 빛을 쓴다. irr 은 눈이 익은 뒤의 화면 밝기까지 담고, 바위의 lit 앞 네 비트는 덩이의 돌빛이다. 꾸러미가 없으면 저수조 꾸러미의 tube0 을 그대로 쓴다.
// 유적 쪽 굴은 저수조 꾸러미의 관(재질 이름 tube)에 구운 빛이 없으므로, 걷는 길(W.tour)을 따라 잰 거리로 빛을 셈한다. 관의 모양이 바뀌어도 그대로 된다.
import{carve,foot,proud,solid}from'./solid.js';
import{mend}from'./mend.js';
import{causeway}from'./causeway.js';
import * as THREE from 'three';
import {FIELD,PAL} from './act/field.js';
export const MAXP=26,TU={tnP:{value:Array.from({length:MAXP},()=>new THREE.Vector4())},tnN:{value:0},
 tnA:{value:new THREE.Vector4(-1e3,0,0,-1e3)},   // 표식 돌: 물빛이 떠난 시각, 세기, 머금기, 마지막 물방울이 닿은 시각
 gs:{value:null},cr:{value:null},tnO:{value:0},tnE:{value:1},tnM:{value:0},                    // 눈이 굴 밖에 있는 거리, 돌문이 섰는지
 // 분수실의 두 문: 동쪽 문 밖은 청록, 서쪽 문 밖은 돌에 되비친 따뜻한 빛
 tnL:{value:[new THREE.Vector4(278.2,19.3,-56.8,5),new THREE.Vector4(290.6,18.9,-49.9,4.5),new THREE.Vector4()]},tnC:{value:[new THREE.Vector4(.020,.066,.073,1),new THREE.Vector4(.20,.11,.05,1),new THREE.Vector4()]}};   // 굴 가운데의 다른 빛(새 방 따위). tnL=(x,y,z,닿는 거리) tnC=(rgb, 켜짐)
// 유적 쪽 돌문(tunnel_geo.py 의 P0, TO, OUTP)
const P0=[301.2,17.32,-47.48],TO=[.96505,.26202],DOOR={w:1.5,sp:1.5,rise:1.05};
export const RILL=`float rill(float s){return -1.40+.07*sin(s*.9)+.05*sin(s*2.1+1.);}`;
const V=v=>`vec3(${v.map(x=>x.toFixed(4)).join()})`;
const VS=`attribute vec4 col,lit,irr;varying vec3 P,N,E_,D_;varying vec4 Q_;varying vec3 G_;uniform vec4 tnP[${MAXP}],tnL[3],tnC[3];uniform int tnN;uniform float tnE;
float adapt(float l){return .95*pow(l/.06,.42)/(1.+l*2.2)+l*.5+.15;}
void main(){P=position;N=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
 if(irr.a<.5){E_=irr.rgb*irr.rgb*irr.rgb*2.5;D_=(col.xyz-.5)*3.;Q_=vec4(uv.x*64.,(uv.y-.5)*8.,floor(lit.x*8.+.5),col.w);G_=vec3(uv,1.);
  // 굴의 밝기는 cave_light.py 가 눈이 익은 값까지 정해 담았다. 돌문 안감(kind 5, 6)만 여기서 누른다
  if(Q_.z>4.5){float l=max(dot(E_,vec3(.3,.55,.15)),1e-5);E_*=adapt(l)/l*mix(.42,1.,smoothstep(.6,6.5,Q_.x));}
  E_*=tnE;G_.z=fract(lit.x*8.+.5)*2.-1.;return;}
 // 길 위에서 가장 가까운 자리를 찾는다: s = 길을 따라 온 거리, l = 옆으로 벗어난 거리
 float bd=1e9,s=0.,l=0.,fy=P.y,S1=tnP[max(tnN-1,0)].w;vec2 T=vec2(1.,0.);
 for(int i=0;i+1<tnN;i++){vec2 a=tnP[i].xz,e=tnP[i+1].xz-a,q=P.xz-a;float L=max(length(e),1e-3);e/=L;float u=clamp(dot(q,e),0.,L);vec2 r=q-e*u;float d=dot(r,r);if(d<bd){bd=d;s=tnP[i].w+u;l=dot(q,vec2(-e.y,e.x));fy=mix(tnP[i].y,tnP[i+1].y,u/L);T=e;}}
 Q_=vec4(s,l,-1.,1.);G_=vec3(P.y-fy,max(S1-s,0.),0.);vec3 n=normalize(N);
 // 양 끝에서 드는 빛. 트인 자리가 보이는 만큼은 곧게 들고, 나머지는 벽에 되튀며 줄어든다
 vec3 e1=${V(P0)}+vec3(0.,1.35,0.),e0=tnP[0].xyz+vec3(0.,1.5,0.),A=vec3(0.),B=vec3(0.);
 for(int k=0;k<2;k++){vec3 v=(k==0?e1:e0)-P;float d=length(v)+.05,ds=abs((k==0?S1:0.)-s);v/=d;float se=smoothstep(1.10,1.0,max(ds,.5)/max(d,.5)),w=6./(3.14*d*d+6.),f=max(dot(n,v),0.);vec3 c=k==0?vec3(1.10,.80,.52):vec3(.15,.25,.25);
  float di=w*se*1.6,bo=.34*exp(-ds*.24)*(.75+.25*n.y);A+=c*(di*(f*.85+.15)+bo);B+=v*dot(c,vec3(.3,.55,.15))*(di*.85+bo*.45);}
 for(int k=0;k<3;k++)if(tnC[k].w>0.){vec3 v=tnL[k].xyz-P;float d=length(v)+.05;v/=d;float w=tnC[k].w*exp(-d/max(tnL[k].w,.1)*2.);A+=tnC[k].rgb*w*(.35+.65*max(dot(n,v),0.));B+=v*w*dot(tnC[k].rgb,vec3(.3,.55,.15))*.7;}
 E_=A+vec3(.0030,.0033,.0034);D_=B/max(dot(E_,vec3(.3,.55,.15)),.01);float el=max(dot(E_,vec3(.3,.55,.15)),1e-4);E_*=(1.05*pow(el/.10,.62)/(1.+el*1.3)+.15)/el*.45;}`;
const FS=air=>`precision highp float;`+FIELD+air+RILL+`varying vec3 P,N,E_,D_;varying vec4 Q_;varying vec3 G_;uniform sampler2D rc,rn,sc,sn,wn,gs,cr;uniform float time,tnO,tnM;uniform vec4 tnA;
uint hu(ivec3 p){uvec3 q=uvec3(p+4096);uint n=q.x*1597334677u^q.y*3812015801u^q.z*2798796415u;n=(n^(n>>15u))*2246822519u;return n^(n>>13u);}
vec3 h3u(ivec3 p){uint n=hu(p);return vec3(float(n&1023u),float((n>>10u)&1023u),float((n>>20u)&1023u))/1023.;}
// 깨진 바위: 칸이 만나는 틈까지의 거리. 벽과 나란히 누운 칸막이는 벽을 비스듬히 베어 겹친 천자락처럼 보이므로 틈으로 치지 않는다
float frac3(vec3 p,vec3 n,out vec3 id){vec3 i=floor(p-.5),va=vec3(0.),vb=vec3(0.);float a=9.,b=9.;for(int k=0;k<8;k++){vec3 c=i+vec3(float(k&1),float((k>>1)&1),float(k>>2)),r=h3u(ivec3(c)),v=c+.2+.6*r-p;float d=dot(v,v);if(d<a){b=a;vb=va;a=d;va=v;id=r;}else if(d<b){b=d;vb=v;}}return sqrt(b)-sqrt(a)+smoothstep(.35,.65,abs(dot(normalize(vb-va),n)))*.3;}
float frac2(vec2 p,out vec3 id,out vec2 to){vec2 i=floor(p-.5);float a=9.,b=9.;for(int k=0;k<4;k++){vec2 c=i+vec2(float(k&1),float(k>>1));vec3 r=h3u(ivec3(ivec2(c),7));vec2 v=c+.2+.6*r.xy-p;float d=dot(v,v);if(d<a){b=a;a=d;id=r;to=v;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
vec4 T3(sampler2D t,vec3 p,vec3 w){return texture2D(t,p.zy)*w.x+texture2D(t,p.xz)*w.y+texture2D(t,p.xy)*w.z;}
vec3 bn(vec4 t,vec4 u,vec4 v,vec3 w){return vec3(0.,t.y-.5,t.x-.5)*w.x+vec3(u.x-.5,0.,u.y-.5)*w.y+vec3(v.x-.5,v.y-.5,0.)*w.z;}
vec3 dt(sampler2D s,vec3 p,vec3 w,out float h){vec4 a=texture2D(s,p.zy),b=texture2D(s,p.xz),c=texture2D(s,p.xy);h=a.z*w.x+b.z*w.y+c.z*w.z;return bn(a,b,c,w);}
// 표식 돌에 새긴 홈: 물방울 고리 하나와 굴이 내려가는 쪽으로 흐르는 물결 셋. x = 홈까지의 거리(m), y = 물빛이 지나는 차례
vec2 carve(vec2 q){vec2 p=q*vec2(1.18,1.60);float d=abs(length(p-vec2(.27,1.30))-.085),o=0.;for(int k=0;k<3;k++){float f=float(k),x0=.12+.10*f,y=1.02-.27*f-.10*p.x,c=(p.x-x0)*4.6,t=abs(fract(c)-.5)*4.-1.;t=t*(1.5-.5*t*t);float sl=abs(fract(c)-.5)>.08&&abs(fract(c)-.5)<.42?1.18:1.;
  float e=abs(p.y-y-.050*t)/sl;e=max(e,max(x0-p.x,p.x-1.07+.04*f));if(e<d){d=e;o=.25+f*.45+(p.x-x0)*.8;}}return vec2(d,o);}
float fr0(float c){return .03+.97*pow(1.-clamp(c,0.,1.),5.);}
// 유적 쪽 돌문으로 곧게 드는 저녁 해
float doorSun(vec3 p,vec3 sd){vec3 o=${V(P0)};vec2 t=vec2(${TO[0]},${TO[1]});vec3 r=p-o;float a=dot(r.xz,t),k=-a/max(dot(sd.xz,t),.05);if(k<0.)return 0.;r+=sd*k;float l=abs(dot(r.xz,vec2(-t.y,t.x))),e=.02+k*.012,Ra=${((DOOR.w**2+DOOR.rise**2)/(2*DOOR.rise)).toFixed(4)};
 float c=${(DOOR.sp+DOOR.rise).toFixed(3)}-Ra;return smoothstep(e,-e,l-${DOOR.w.toFixed(2)})*smoothstep(e,-e,r.y>c?length(vec2(l,r.y-c))-Ra:-1.)*smoothstep(-e,e,r.y);}
void main(){bool bk=Q_.z>-.5;float kind=floor(Q_.z+.5),s=Q_.x,l=Q_.y;vec3 V=cameraPosition-P;float dist=length(V);V/=dist;
 if(!bk&&tnM>.5){vec2 q=P.xz-vec2(${P0[0]},${P0[2]}),t=vec2(${TO[0]},${TO[1]});float a=dot(q,t);if(a>-1.||a>-2.62&&(P.y>${(P0[1]+.45).toFixed(2)}||abs(dot(q,vec2(-t.y,t.x)))>1.25))discard;}   // 관의 끝은 돌문 안에서 멈춘다
 vec3 n=normalize(N),g=cross(dFdx(P),dFdy(P));float gn_=length(g);g=gn_>1e-12?g/gn_:n;g*=dot(g,V)<0.?-1.:1.;if(dot(n,g)<0.)n=-n;
 // 투영 축은 매끈하게 고른 법선이 아니라 실제 면에서 고른다. 가파른 면에서 무늬가 늘어나지 않는다
 vec3 w=pow(abs(normalize(n*.35+g)),vec3(12.));w/=w.x+w.y+w.z;float k1=smoothstep(16.,6.,dist),k2=smoothstep(6.,2.2,dist);
 float hy=bk?G_.y*8.:G_.x,fl=bk?(kind==1.?1.:0.):smoothstep(.60,.86,g.y)*smoothstep(1.9,1.5,abs(l)),h=.5,h2=.5,h3=.5,big=.5,lg=0.;vec3 a,b,d,d2;bool pw=!bk&&kind<.5&&fl<.02;if(!pw){d=dt(rn,P*.52,w,h);d2=dt(rn,P*1.9+3.1,w,h2);big=T3(rn,P*.085+.3,w).z;}   // pw: 저수조 뒤쪽 통로의 벽. 제 그림을 따로 읽는다
 float wet=0.,cav=Q_.w,flow=0.;vec3 id,bf=n;
 vec2 hz=vec2(abs(n.x)>abs(n.z)?P.z:P.x,P.y);   // 벽을 따라가는 자리. 매끈한 법선으로 골라야 화소마다 튀지 않는다
 if(kind==2.||kind==4.||kind>4.5){   // 다듬은 돌: 협곡 돌문과 같은 결
  float q,q2;vec3 e,e2;
  if(kind>4.5){   // 돌문 안감(gate_geo.py): 무늬를 돌마다 제 틀에서 읽는다. 홍예돌은 부채꼴로 돌려 읽으므로 비스듬한 면에서도 늘어나지 않는다
   vec2 q0=P.xz-vec2(200.75,-71.65);float g0=dot(q0,vec2(.8,.6)),i=clamp(floor((g0+.27)/.6),0.,5.),v,i1=max(i-1.,0.);vec2 u=vec2(dot(q0,vec2(.6,-.8))+.075*i1,P.y-27.5+.12*i1),r=vec2(1.,0.);
   if(kind<5.5&&u.y>0.){v=floor(atan(u.y,u.x)*3.50141);float an=(v+.5)*.285599;r=vec2(cos(an),sin(an));}else if(kind<5.5)v=20.+floor(-u.y/.43)+(u.x>0.?10.:0.);else v=40.+floor(u.y/.41)*7.+floor(u.x/.6+floor(u.y/.41)*.37);
   vec3 A=vec3(.6*r.x,r.y,-.8*r.x),B=vec3(-.6*r.y,r.x,.8*r.y),Z=vec3(.8,0.,.6),rn_=h3u(ivec3(i,v,kind)),p=vec3(dot(u,r),dot(u,vec2(-r.y,r.x)),g0)+rn_*7.;vec3 m=normalize(n*.35+g),wl=pow(abs(vec3(dot(m,A),dot(m,B),dot(m,Z))),vec3(12.));wl/=wl.x+wl.y+wl.z;
   vec3 x=dt(gs,p*.78,wl,q),y=dt(gs,p*2.9+.37,wl,q2);q=clamp((q-.62)*2.3+.5,0.,1.);q2=clamp((q2-.62)*2.3+.5,0.,1.);e=A*x.x+B*x.y+Z*x.z;e2=A*y.x+B*y.y+Z*y.z;e*=2.;e2*=1.5;
   float jd=kind>5.5?9.:min(u.y>0.?(.142800-abs(atan(u.y,u.x)-(v+.5)*.285599))*length(u):.215-abs(fract(max(-u.y,0.)/.43)-.5)*.43,.3-abs(fract((g0+.27)/.6)-.5)*.6);   // 이음매까지의 거리: 모서리는 닳아 밝고 틈에는 때가 낀다
   a=vec3(.300,.286,.252)*(.70+.42*q+.24*(q2-.5)*k1)*(.80+.34*rn_.x)*mix(vec3(.92,.97,1.02),vec3(1.05,1.,.92),rn_.y);jd+=(q-.5)*.012;a=mix(a,a*1.35,smoothstep(.055,.02,jd)*.5);a*=mix(1.,.45,smoothstep(.018,.0,jd));lg=smoothstep(.030,.004,jd);
  }else{e=dt(sn,P*.62,w,q);e2=dt(sn,P*2.7+1.3,w,q2);a=T3(sc,P*.62,w).rgb*(.50+.45*q2);}
  b=normalize(n+e*.55+e2*.45*k1);a=mix(a,a*vec3(.62,.66,.62),smoothstep(.40,.65,big+(q-.5)*.5));h=q;h2=q2;cav*=mix(.65,1.08,q2);
  if(kind<4.5){a=mix(a,vec3(dot(a,vec3(.33))),.35);if(bk)a=mix(a,vec3(.27,.26,.235),.55)*(.78+.45*q2);}a=mix(a,vec3(.040,.046,.028),smoothstep(.56,.74,big*.6+q*.5)*.40);if(bk)a*=.72;wet=smoothstep(.50,.66,big+(q-.5)*.4)*.6;
 }else if(bk&&fl<.5){
  // 협곡 쪽 굴의 벽(돌문 밖 기둥 바위 COLUMN 과 같은 돌빛): 형상은 큰 칸 하나가 판판한 면이라, 면을 가는 기둥 여럿으로 가르고 마디마다 끊는다. 기둥은 가운데 면과 비스듬한 옆면을 갖고, 마디 귀퉁이는 깨져 있다
  float tone=G_.z,lum=dot(E_,vec3(.3,.55,.15)),near=smoothstep(13.,4.,s),jt=0.,gv=0.,ch=0.,rt,kn=1./(1.+dist*dist*.012),side=smoothstep(.80,.66,abs(g.y));float aq=floor(atan(n.z,n.x)*2.546479+.5)*.392699;vec2 nh=vec2(cos(aq),sin(aq)),uf=vec2(P.z*nh.x-P.x*nh.y,P.y);float id0=fract(tone*7.31+aq*1.7),lo=smoothstep(1.1,.1,hy+(big-.5)*2.+(h-.5)*.35);
  if(side>.5){vec3 tg=vec3(-nh.y,0.,nh.x);float cw=mix(.27,.44,fract(id0*5.7)),x=uf.x/cw+id0*13.;int iq=int(id0*977.),i=int(floor(x));float b0=float(i)+.34*h3u(ivec3(i,iq,3)).x,b1;if(x<b0){b1=b0;i--;b0=float(i)+.34*h3u(ivec3(i,iq,3)).x;}else b1=float(i+1)+.34*h3u(ivec3(i+1,iq,3)).x;
   vec3 r=h3u(ivec3(i,iq,5));float t=(x-b0)/(b1-b0)*2.-1.,e=min(x-b0,b1-x)*cw+(h2-.5)*.012,hc=.42+.62*r.z,y=(uf.y+(h-.5)*.035+t*(r.x-.5)*.05)/hc+r.y*7.;int j=int(floor(y));float fy=y-float(j),dj=min(fy,1.-fy)*hc;vec3 q=h3u(ivec3(i*31+j,iq,9));rt=q.x;
   float sl=sign(t)*smoothstep(.34,.50,abs(t))*(.34+.26*r.x)+(r.y-.5)*.24;bf=normalize(n+tg*sl+vec3(0.,(fy<.5?-1.:1.)*smoothstep(.05,.0,dj)*.55+(q.y-.5)*.12,0.));
   gv=smoothstep(.022,.004,e);jt=smoothstep(.016,.003,dj)*step(.22,q.z);float cr=.035+.15*q.y*q.y;ch=smoothstep(0.,.025,cr-(dj+e*.8)+(h2-.5)*.06)*step(q.z,.62);bf=normalize(bf+(tg*sign(t)*.5+vec3(0.,fy<.5?-.6:.6,0.))*ch);
   gv=max(gv,smoothstep(.07,.0,e)*.45);jt=max(jt,smoothstep(.055,.0,dj)*.35);
  }else{vec3 i3;vec2 to;float c=frac2(P.xz*2.7+tone*9.,i3,to);rt=i3.x;bf=normalize(n+vec3(i3.y-.5,0.,i3.z-.5)*.75);gv=max(smoothstep(.045,.005,c+(h2-.5)*.05)*mix(.35,1.,i3.y),smoothstep(.16,.0,c)*.3);ch=smoothstep(.16,.05,c+(h2-.5)*.1)*step(i3.z,.45)*.6;}
  b=normalize(bf+d*.42*mix(.5,1.,kn)+d2*.48*kn);if(k2>0.){vec3 d3=dt(rn,P*6.3,w,h3);b=normalize(b+d3*.42*k2);}
  a=mix(vec3(.074,.078,.080),vec3(.168,.165,.152),clamp(h*.40+h2*.34+(rt-.5)*.62+(tone-.5)*.5,0.,1.));a=mix(a,vec3(.180,.122,.070),smoothstep(.52,.74,big*.75+rt*.32)*.42);a*=mix(1.,.66+.68*h3,k2);a=mix(a,vec3(.205,.200,.182)*(.65+.6*h2),ch*.75);
  // 물 자국: 천장 틈에서 스며 기둥 골을 타고 내린다. 짙은 줄 옆에 석회가 마른 테가 남는다
  float vf=side*smoothstep(.36,.60,big*.55+id0*.55),sk=texture2D(wn,vec2(uf.x*.22,P.y*.022+id0*3.),2.5).b*.85+h2*.15,sw=smoothstep(.44,.68,sk)*vf,rim=smoothstep(.34,.46,sk)*(1.-smoothstep(.46,.60,sk))*vf;a=mix(a,vec3(.215,.206,.180)*(.6+.6*h2),rim*.24);a*=1.-.46*sw;flow=sw;
  // 지의류의 둥근 점은 바깥 공기가 닿는 문 가까이에만, 이끼는 빛이 드는 마디와 발치에 붙는다
  if(near>.01&&k1>0.){vec3 i3;vec2 to;float c=frac2(uf*vec2(4.3,3.9)+id0*17.,i3,to),R=.10+.24*i3.x,m=smoothstep(R,R*.55,length(to)+(h2-.5)*.16)*step(i3.y,.16+.55*smoothstep(.42,.66,big))*side;a=mix(a,mix(vec3(.225,.235,.195),vec3(.235,.190,.105),step(.82,i3.z))*(.65+.65*h2),m*near*k1*.70*(1.-sw));}
  float mo=max(smoothstep(.30,.62,jt+ch*.35+(big-.5)*.7)*side,max(smoothstep(.9,.1,hy+(big-.5)*1.4),smoothstep(.55,.85,n.y)))*smoothstep(.33,.50,h*.4+big*.6)*smoothstep(.02,.12,lum)*mix(.45,1.,near);a=mix(a,vec3(.058,.086,.028)*(.55+1.*h2),mo*.85);
  a*=(1.-.72*max(gv,jt*.9))*mix(1.,.62,lo);cav*=mix(.74,1.08,h*.3+h2*.7)*(1.-.45*max(gv,jt));wet=max(max(sw*.9,lo*.7),smoothstep(.56,.72,big+(h-.5)*.3)*.40)*(1.-.7*mo);
 }else if(pw){
  // 저수조 뒤쪽 통로의 벽: 홀의 바위(cistern.js 의 ROCK)와 같은 결. 비스듬한 층, 큰 굴곡, 벽을 타고 내린 물 자국
  vec3 wr=pow(abs(normalize(n*.6+g)),vec3(8.));wr/=wr.x+wr.y+wr.z;vec3 W_=wr.x>wr.y&&wr.x>wr.z?vec3(1.,0.,0.):wr.y>wr.z?vec3(0.,1.,0.):vec3(0.,0.,1.);d=dt(cr,P*vec3(.235,.30,.235),wr,h);if(k1>0.){vec4 q=texture2D(cr,(W_.x>.5?P.zy:W_.y>.5?P.xz:P.xy)*1.07+.37);h2=q.z;d+=bn(q,q,q,W_)*.45*k1;}
  float mac=texture2D(wn,vec2(dot(P,vec3(.7,.25,.66)),dot(P,vec3(-.6,.3,.74)))*.085).b,m2=texture2D(wn,vec2(dot(P,vec3(-.52,.44,.6)),dot(P,vec3(.62,.5,-.45)))*.31+.4).b,vf=1.-smoothstep(.35,.8,abs(g.y)),wz=clamp(wr.z/max(wr.x+wr.z,1e-3),0.,1.),j=(m2-.5)*.5+(h-.5)*.05;
  vec2 ya=vec2((P.z+j)*.34,P.y*.028+.3),yb=vec2((P.x+j)*.34,P.y*.028+.1);float sk=mix(texture2D(wn,ya).b,texture2D(wn,yb).b,smoothstep(.3,.7,wz))*.66+texture2D(wn,(wz>.5?yb:ya)*vec2(3.9,2.68)+.2).b*.34,sw=smoothstep(.50,.63,sk)*vf,rim=smoothstep(.43,.50,sk)*(1.-smoothstep(.50,.58,sk))*vf,bed=texture2D(wn,vec2((P.x+P.z)*.02+mac*.10,P.y*.19+m2*.08)).b;
  a=mix(vec3(.050,.052,.052),vec3(.205,.196,.176),clamp(h*1.25+(h2-.5)*.35*k1+(mac-.5)*.18+(bed-.5)*.35*vf-.16,0.,1.));a=mix(a,a*vec3(1.35,.98,.68),smoothstep(.52,.70,bed*.55+m2*.45)*.55);a=mix(a,vec3(.36,.345,.29)*(.55+.6*h2+.2*h),rim*.34*smoothstep(.15,.75,h2*.4+h*.6));
  wet=clamp(sw*.9+smoothstep(.54,.68,mac)*.35,0.,1.);flow=sw;n=normalize(mix(n,g,.45));b=normalize(n+d*2.1);bf=n;cav*=mix(.55,1.15,h);
 }else{
  // 큰 덩이가 먼저 읽힌다. 협곡 쪽은 형상이 덩이와 단을 갖고 돌빛도 덩이마다 담겨 있고, 유적 쪽은 관을 눌러 만든 덩이(blocks)와 같은 칸에서 금만 가져온다.
  // 칸마다 돌빛이나 기울기를 달리하면 형상에 없는 경계가 생겨 천이 겹친 듯하다. 바닥에서는 금이 덮이므로 세지 않는다
  float tone=G_.z,ck=0.,kn=1./(1.+dist*dist*.018);if(!bk&&fl<1.){float c1=frac3(P*vec3(.62,.55,.62),n,id);tone=clamp(.5+(big-.5)*1.6,.1,.9);n=normalize(mix(n,g,.55*(1.-fl)));bf=n;ck=smoothstep(mix(.008,.075,smoothstep(.42,.62,big*.6+h2*.4)),0.,c1)*.45;}
  ck=max(ck*(1.-fl),smoothstep(.40,.16,h)*(bk?.26:.08));b=normalize(bf+d*(bk?.70:.45)*mix(.5,1.,kn)+d2*(bk?.55:.50)*kn);if(k2>0.){vec3 d3=dt(rn,P*6.3,w,h3);b=normalize(b+d3*.40*k2);}
  float lum=dot(E_,vec3(.3,.55,.15)),lo=smoothstep(1.25,.15,hy+(big-.5)*2.2+(h-.5)*.35)*(1.-fl),hi=smoothstep(1.3,2.5,hy+(big-.5)*.8);
  a=mix(vec3(.056,.060,.063),vec3(.186,.174,.153),clamp(.08+(bk?h*.30:.10+h*.10)+h2*.18*mix(.5,1.,kn)+tone*.48,0.,1.));a=mix(a,vec3(.165,.112,.066),smoothstep(.55,.76,big*.7+tone*.28)*.40);a*=mix(1.,.66+.68*h3,k2)*mix(1.,1.18,hi)*mix(1.,.56,lo);
  // 물때: 천장과 틈에서 스민 물이 벽을 타고 내린 자국. 가운데는 젖어 어둡고 가장자리에 석회가 남는다
  float ts=bk?tone:.0575,gr_=fract(ts*7.31+.13),vf=(bk?1.-abs(g.y):smoothstep(.55,.15,abs(g.y)))*(1.-fl)*smoothstep(.41,.56,texture2D(rn,hz*vec2(.071,.047)+ts).z*.62+gr_*.38)*mix(.6,1.,h2),x=hz.x*mix(.30,.80,gr_)+ts*5.+.020*sin(P.y*1.9+hz.x*1.3)+.010*sin(P.y*4.3+hz.x*2.7),sk=texture2D(wn,vec2(x*.30,P.y*.030+.3)).b*.66+texture2D(rn,vec2(x*1.5,P.y*.12)).z*.34,sw=smoothstep(.48,.66,sk)*vf,rim=smoothstep(.36,.48,sk)*(1.-smoothstep(.50,.66,sk))*vf;
  a=mix(a,mix(vec3(.27,.258,.225),vec3(.215,.150,.088),smoothstep(.48,.64,big))*(.62+.55*h2),rim*.55*smoothstep(.30,.60,big*.5+h*.5)*mix(1.,.45,lo));a*=1.-.60*sw;wet=max(max(sw*.9,lo*.75),smoothstep(.56,.72,big+(h-.5)*.3)*.45*(1.-fl));flow=sw;
  // 이끼: 빛이 드는 자리의 젖은 발치와 단 위
  float mo=smoothstep(.40,.52,h*.45+big*.55+.10*g.y)*max(smoothstep(1.0,.1,hy+(big-.5)*1.2),smoothstep(.55,.85,g.y)*step(hy,1.9))*smoothstep(.16,.42,lum)*(1.-fl);a=mix(a,vec3(.062,.090,.030)*(.6+.9*h2),mo*.85);wet*=1.-.7*mo;
  lg=max(clamp(ck*1.5,0.,1.),smoothstep(.36,.18,h2)*.5);a*=1.-.62*clamp(ck,0.,1.);cav*=mix(.76,1.08,h*.3+h2*.7)*(1.-.30*ck);
  if(fl>0.){   // 바닥: 가운데는 발에 닳아 매끈하고, 가장자리로 갈수록 부스러기가 쌓이며 물이 홈을 따라 흐른다
   float wr=exp(-pow(l/.62,2.)),r_=rill(s),gx=(l-r_)/.13,gu=exp(-gx*gx),r2=exp(-pow((l-1.52+.1*sin(s*.7))/.17,2.)),p1,p2;vec3 i3;vec2 to;vec3 e=dt(sn,P*1.7,vec3(0.,1.,0.),p1),e2=dt(sn,P*5.1,vec3(0.,1.,0.),p2);
   vec3 f=mix(vec3(.060,.052,.042),vec3(.150,.132,.108),p1*.55+p2*.35);f=mix(f,vec3(.205,.190,.165)*(.70+.5*p1),wr*.60*smoothstep(.35,.6,h+.15));vec3 fb=normalize(n+e*mix(.80,.30,wr)+e2*mix(.75,.25,wr)*k1);
   if(k1>0.){float gp=frac2(P.xz*mix(9.,15.,h3u(ivec3(floor(P.xz*.7),3)).x),i3,to),m=step(i3.z,mix(.24,.04,wr))*smoothstep(.02,.14,gp)*k1*(1.-gu);f=mix(f,mix(vec3(.052,.050,.048),vec3(.21,.195,.17),i3.x*i3.x)*(.7+.5*p2),m*.85);fb=normalize(mix(fb,normalize(n+vec3(-to.x,0.,-to.y)*2.2+e2*.3),m*.8));}
   float pd=smoothstep(.56,.66,texture2D(rn,P.xz*.13+.7).z+(p1-.5)*.12)*(1.-.4*wr);wet=mix(wet,clamp(max(max(gu*1.3,r2*.9),pd*.75)+.10*(1.-wr),0.,1.),fl);
   float wv=smoothstep(.45,.85,gu);if(wv>0.){vec2 fu=vec2(l*2.2,s*.55-time*.62);vec3 q1=texture2D(wn,fu).xyz,q2=texture2D(wn,fu*vec2(1.7,2.1)+vec2(.3,-time*.31)).xyz;fb=normalize(mix(fb,normalize(vec3(0.,1.,0.)+vec3(q1.x-.5,0.,q1.y-.5)*.55+vec3(q2.x-.5,0.,q2.y-.5)*.35),wv));f=mix(f,vec3(.018,.024,.022),wv*.8);}
   f=mix(f,vec3(.19,.115,.055)*(.6+.6*p1),smoothstep(.55,.25,abs(abs(gx)-1.7))*.35*(1.-wv));
   a=mix(a,f,fl);b=normalize(mix(b,fb,fl));cav=mix(cav,Q_.w*mix(.70,1.08,p1*.6+p2*.4),fl);}
 }
 vec3 sky_=vec3(0.),em=vec3(0.),live=vec3(${PAL.live.join()});float t0=tF-tnA.x;
 if(kind==4.){vec2 c=carve(G_.xy),cx=carve(G_.xy+vec2(.002,0.)),cy=carve(G_.xy+vec2(0.,.0015));vec2 e=vec2(cx.x-c.x,cy.x-c.x)/.0024;vec3 ax=normalize(cross(vec3(0.,1.,0.),n));float gr=smoothstep(.021,.008,c.x+(h2-.5)*.016+(big-.5)*.010),sl=smoothstep(.026,.017,c.x)*smoothstep(.004,.012,c.x);
  ax*=dot(ax,vec3(1.,0.,0.))<0.?-1.:1.;b=normalize(b-(ax*e.x+vec3(0.,1.,0.)*e.y)*sl*1.1);a=mix(a,a*vec3(.42,.44,.42),gr*.85);cav*=1.-.45*gr;a=mix(a,vec3(.40,.385,.34),smoothstep(.034,.026,c.x)*(1.-gr)*.45*smoothstep(.4,.6,h2));
  float he=t0*.95-c.y,on=smoothstep(0.,.10,he)*(1.5*exp(-he*1.1)+.22*exp(-max(t0-3.,0.)*.30))*tnA.y;em+=live*(gr*(.35+1.1*h2)*(on*.62+tnA.z*.05*(.7+.3*sin(tF*1.57)))+exp(-c.x*c.x*260.)*on*.05*(a.g+.1)*4.);}
 vec3 E=E_*max(1.+dot(D_,b-n),.10);if(pw){vec3 l_=normalize((length(D_)>.02?normalize(D_):vec3(0.))+vec3(0.,.35,0.));float q=dot(l_,n);l_=normalize(l_+n*(max(q,.30)-q));E=E_*clamp(1.+2.1*(dot(b,l_)-dot(n,l_)),.12,2.3);}float lw=dot(E_,vec3(.3,.55,.15));vec3 Ld=length(D_)>.02?normalize(D_):vec3(0.,1.,0.);
 a*=mix(1.,kind==2.||kind>3.5?.62:.50,wet);vec3 bw=kind<.5&&fl<.5?normalize(mix(b,bf,mix(.85,.45,1./(1.+dist*dist*.03)))):normalize(mix(b,n,wet*(fl>.5?.25:.45)));if(kind==3.){   // 물받이: 방울이 떨어진 자리에서 고리가 퍼진다
  vec2 q=(G_.xy-.5)*vec2(.72,.52);float r=length(q),t=tF-tnA.w,f=r-t*.42,rg=t>0.&&t<3.?sin(f*70.)*exp(-f*f*90.)*exp(-t*1.4):0.;vec2 wq=(texture2D(wn,P.xz*.8+time*.012).xy-.5)*.10+q/max(r,.01)*rg*.5;bw=normalize(vec3(wq.x,1.,wq.y));a=vec3(.008,.013,.012);wet=1.;sky_=vec3(.30,.36,.38)*(fr0(dot(V,bw))*1.6+.012)*smoothstep(.35,.95,reflect(-V,bw).y+rg*.3);}
 if(bk){   // 빛은 돌문에서 들어온다: 문을 보는 면은 밝고 등진 면은 어둡다. 안으로 갈수록 눌러 깊이를 만든다
  float gd=smoothstep(3.,13.,s),fc=max(dot(b,Ld),0.);if(kind<.5)E*=mix(1.,.48+1.6*fc*fc,.85*smoothstep(.05,.45,length(D_)));E*=mix(1.30,.78,gd)+.30*smoothstep(17.,24.,s);if(kind<.5)E+=vec3(.030,.036,.035);
  if(Q_.w<.03&&kind<.5){cav=.7;E=max(E,vec3(.085,.098,.094)*mix(1.6,.7,gd));}}   // 기둥 사이로 보이는 뒤막: 빛을 담지 않아 새까만 판으로 떠 있던 것을 그늘진 바위로 읽는다
 vec3 c=a*E*cav;float fr=.03+.97*pow(max(1.-max(dot(V,bw),0.),0.),5.);/* 유적 쪽 마른 바위는 비스듬히 보아도 번들거리지 않는다. 이 빛이 모서리마다 얹히면 비단 주름이 된다 */if(kind<.5&&fl<.5)fr*=bk?.42:.08*wet;vec3 R=reflect(-V,bw);
 // 젖은 자리의 윤기: 빛이 오는 쪽이 비치고, 거친 면에서는 옅다
 float rd=max(dot(R,Ld),0.),aw=smoothstep(.15,.8,length(D_));c+=E_*(kind==3.?1.6:1.)*(fr*(.10+.90*wet)*(.28+.9*pow(rd,3.)*aw)+wet*(.10+.25*flow)*pow(rd,mix(9.,24.,wet))*aw*mix(.12,.8,k1))*cav;
 if(!bk){vec3 sd=normalize(vec3(.93,.24,.12));float v=doorSun(P,sd),nl=max(dot(b,sd),0.)*smoothstep(0.,.12,dot(n,sd));if(v>0.)c+=v*vec3(4.,2.55,1.35)*(a*nl*cav+wet*fr*pow(max(dot(R,sd),0.),40.)*.5);}
 if(bk&&tnA.y>.01){   // 표식 돌을 떠난 물빛이 홈을 따라 저수조 쪽으로 달린다
  float hd=15.4+(t0-1.9)*3.4,f=hd-s;if(fl>.5&&t0>1.9&&f>-.4&&s>14.6){float gx=(l-rill(s))/.10,wv=.6+.4*sin(s*7.-tF*6.+sin(s*2.7)*2.);em+=live*tnA.y*smoothstep(-.3,.25,f)*exp(-max(f,0.)*.34)*(exp(-gx*gx)*wv*1.5+exp(-gx*gx*.05)*.05);}
  if(s>14.6&&t0>1.9&&fl<.5&&dot(D_,D_)>=0.)em+=live*(a+.01)*tnA.y*.45*smoothstep(-1.2,.6,f)*exp(-max(f,0.)*.5)*exp(-hy*2.6)*step(kind,.5);}
 if(lN>0){float lm_=1.-fl*step(kind,.5);em+=lifeG(P,lg,lm_)*(.012+a*.9+lg*lm_*.05);}
 c+=em+sky_;
 // 굴 속의 공기는 하늘빛으로 뜨지 않는다. 밖에서 들여다볼 때만 바깥 공기의 몫을 더한다
 float o=min(tnO,dist),f=1.-exp(-o*.0032);vec3 r=-V;r.y=max(r.y,.03);c=mix(c,min(skyc(normalize(r))*.92,vec3(.92,.78,.68)),f);c=mix(c,vec3(.010,.018,.019)+E_*.02,1.-exp(-max(dist-o,0.)*.010));
 gl_FragColor=vec4(max(c,0.),1.);}`;
export function tubeMat(U,AIR){return new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:Object.assign(U,TU),vertexShader:VS,fragmentShader:FS(AIR)})}

// ---------- 꾸러미, 돌문, 물방울, 표식 돌
export function makeTunnel({S,U,W,Z,cam,mat,load,ready,stone,rush=()=>true}){
 const G=new THREE.Group(),O=new THREE.Group(),A3=(x,y,z)=>new THREE.Vector3(x,y,z);G.visible=O.visible=false;S.add(G,O);
 // 유적 쪽 길: 자동 둘러보기의 길 점에서 가져온다
 {const L=W.tour.filter((p,i)=>i<W.tour.length/2&&p[0]>=261&&p[0]<=301.2&&p[1]<24);let s=0;const n=Math.min(MAXP-1,L.length),pick=Array.from({length:n},(_,i)=>L[Math.round(i*(L.length-1)/Math.max(n-1,1))]);pick.push(P0);pick.forEach((p,i)=>{if(i){const q=pick[i-1];s+=Math.hypot(p[0]-q[0],p[2]-q[2])}TU.tnP.value[i].set(p[0],p[1],p[2],s)});TU.tnN.value=pick.length}
 // 굴 안벽의 기둥은 큰 방의 돌 테두리(build_cistern.py 의 PS) 속에서 끝난다. 그 너머로 나온 바위를 지운다. 바닥과 판돌은 둑길로 이어지므로 둔다
 const PS=[230.508,60.915,.9870,.1606];
 function trim(L){for(const m of L){const g=m.geo,A=g.attributes,a=A.position.array,k=A.lit?.array,q=A.lit?.itemSize||1,I=g.index.array;if(!k)continue;const mv=new Set(),CUT=3.2;for(let i=0;i<I.length;i+=3){const v=I[i];{const b_=k[v*q];if(b_<16||b_>50&&b_<80){const x=(a[v*3]+a[I[i+1]*3]+a[I[i+2]*3])/3-200.75,z=(a[v*3+2]+a[I[i+1]*3+2]+a[I[i+2]*3+2])/3+71.65,g_=x*.8+z*.6;if(b_<16){let n=0;for(let j=0;j<3;j++)if((a[I[i+j]*3]-200.75)*.8+(a[I[i+j]*3+2]+71.65)*.6<CUT)n++;if(n===3){const nn=A.normal.array,s_=A.normal.array instanceof Float32Array?1:127;if(g_>1.2&&Math.abs(nn[v*A.normal.itemSize]*.8+nn[v*A.normal.itemSize+2]*.6)/s_>.45){for(let j=0;j<3;j++)mv.add(I[i+j]);continue}I[i+1]=I[i+2]=v;continue}if(n)for(let j=0;j<3;j++)mv.add(I[i+j])}else if(g_<3.35){I[i+1]=I[i+2]=v;continue}}{const x_=(a[v*3]+a[I[i+1]*3]+a[I[i+2]*3])/3,y_=-(a[v*3+2]+a[I[i+1]*3+2]+a[I[i+2]*3+2])/3,z_=(a[v*3+1]+a[I[i+1]*3+1]+a[I[i+2]*3+1])/3;if(b_<16&&x_>229.3&&x_<230.5&&y_>61.6&&y_<62.7&&z_<19.2||b_>=16&&b_<48&&x_>229.7&&y_>63.1){I[i+1]=I[i+2]=v;continue}}if(b_>16)continue}const x=(a[v*3]+a[I[i+1]*3]+a[I[i+2]*3])/3,z=(a[v*3+2]+a[I[i+1]*3+2]+a[I[i+2]*3+2])/3;const y=(a[v*3+1]+a[I[i+1]*3+1]+a[I[i+2]*3+1])/3-18.54,p=x-PS[0],q_=-z-PS[1],t=p*PS[2]+q_*PS[3],l=q_*PS[2]-p*PS[3];if(x>226&&(t>-.1||Math.abs(l)>1.75&&t>-.55+.13*l+.3*(y-1.5)))I[i+1]=I[i+2]=v}for(const i of mv){const d=CUT-(a[i*3]-200.75)*.8-(a[i*3+2]+71.65)*.6;if(d>0){a[i*3]+=d*.8;a[i*3+2]+=d*.6}}}}   // 문 쪽에서는 걸친 면의 끝을 안감 끝에 맞춰 민다. 가운데로 잘라 내면 큰 면이 톱니로 남는다. 문을 보고 선 면은 지우지 않고 안감 끝의 평면으로 눌러, 안감과 기둥 사이의 틈을 메운다
 let inn=null,out=null,info=null,busy=0,tries=0,made=null,act=null,drop=null;const L1=o=>(o.layers.set(1),o),GATE=A3(200.75,27.5,-71.65);
 async function getIn(){if(busy||inn)return;busy=1;try{const p=await load('tn_in.png');info=p.info;trim(p.meshes);if(!TU.gs.value)TU.gs.value=await stone();inn=[...p.meshes,...(await load('tn_gate.png')).meshes].map(m=>L1(new THREE.Mesh(m.geo,mat)));   // tn_gate: 협곡 돌문의 안감(gate_geo.py). trim 이 지운 옛 홍예 네 틀을 대신한다
  G.add(...inn);
   // 천장 틈에서 떨어지는 물방울: 가는 줄 하나
   const g=new THREE.PlaneGeometry(1,1);drop=L1(new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{...U,o:{value:A3(info.pool[0],info.pool[2],-info.pool[1])},t:{value:-1},top:{value:info.drop}},transparent:true,depthWrite:false,vertexShader:`uniform vec3 o;uniform float t,top;varying vec2 q;void main(){q=position.xy*2.;float y=top-4.9*t*t,v=9.8*t,L=.012+v*.010;vec3 c=vec3(o.x,max(y,o.y),o.z),e=normalize(cross(vec3(0.,1.,0.),cameraPosition-c));vec3 P=c+e*position.x*.013+vec3(0.,position.y*L,0.);gl_Position=t<0.||y<o.y?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(P,1.);}`,fragmentShader:`varying vec2 q;void main(){float d=dot(q,q);if(d>1.)discard;gl_FragColor=vec4(vec3(.42,.52,.54)*(1.-d*.5),.75*(1.-d));}`})));drop.frustumCulled=false;drop.renderOrder=3;G.add(drop);
   await ready(G)}catch(e){console.warn('굴',e.message);inn=null;busy=-1;if(++tries<8)setTimeout(()=>busy=0,Math.min(8e3,1e3*2**tries));return}busy=0}
 // 새로 세운 돌문 자리에 남은 옛 형상을 지운다: 굴 속으로 들어온 땅 조각과 풀. 번호 수는 그대로 두므로 가려짐 표(vis.json)가 그대로 맞는다
 const RUL={ruins:{zap(x,y,z){const a=x-P0[0],b=z-P0[2],s=a*TO[0]+b*TO[1],l=b*TO[0]-a*TO[1],h=y-P0[1];return s>-6&&s<-.45&&(s<-2.6||h>.12)&&Math.abs(l)<2.5&&h<3.25&&h>-1.2},sink(x,y,z){const a=x-P0[0],b=z-P0[2],s=a*TO[0]+b*TO[1],l=b*TO[0]-a*TO[1];return s>-3.2&&s<.30&&Math.abs(l)<1.72&&y<P0[1]+1.5?Math.min(y,P0[1]-.10):y},grass(x,y,z){const a=x-P0[0],b=z-P0[2],s=a*TO[0]+b*TO[1],l=b*TO[0]-a*TO[1];return s>-6&&s<.55&&Math.abs(l)<2.35||s>0&&s<1.5&&Math.abs(l)<1.75||s>-1.1&&s<.35&&l>-4.6&&l<5.6&&y<21.6},c:P0,r:8},
  gorge:{box(c){const a=c[0]-200.75,b=-c[2]-71.65,s=a*.8-b*.6,l=a*.6+b*.8;return s>(l<-1?.1:.45)&&s<4&&Math.abs(l)<1.75&&c[1]<27.1&&(c[1]>26.33||s>.9&&c[1]>25.9)},in(x,y,z){const a=x-200.75,b=-z-71.65,s=a*.8-b*.6,l=a*.6+b*.8+.075*Math.max((s-.8)/.6,0),h=y-27.5+.12*Math.max((s-.8)/.6,0);return s>.2&&s<4.8&&Math.abs(l)<1.62&&h>-2.4&&(h<0||Math.hypot(l,h)<1.7)},zap(x,y,z){const a=x-200.75,b=-z-71.65,s=a*.8-b*.6,l=a*.6+b*.8,f=26.3-.207*Math.max(0,s-1);return s>.55&&s<11&&Math.abs(l)<(s>3?3:2.4)&&y<f+(s>3?3.7:2.95)&&y>f-1.6||s>-.5&&s<=.2&&Math.abs(l)<1.3&&y>26.42&&y<28.6},grass(x,y,z){const a=x-200.75,b=-z-71.65,s=a*.8-b*.6,l=a*.6+b*.8;return s>-.25&&s<9&&Math.abs(l)<(s>.8?3:1.8)&&y<29.5},c:[203,26,-70],r:9}};
 // 유적 쪽 굴: 매끈한 관을 큰 바위 덩이로 눌러 모양을 낸다. 셰이더의 frac3(P*(.62,.55,.62)) 와 같은 칸, 같은 난수라서 금과 단이 맞는다
 const HX=(x,y,z)=>{let n=(Math.imul(x+4096,1597334677)^Math.imul(y+4096,3812015801)^Math.imul(z+4096,2798796415))>>>0;n=Math.imul(n^n>>>15,2246822519)>>>0;n=(n^n>>>13)>>>0;return[(n&1023)/1023,(n>>>10&1023)/1023,(n>>>20&1023)/1023]};
 // 큰 셈은 한 번에 2 ms 남짓만 하고 다음 화면으로 미룬다(걷는 동안 멈칫하지 않게). 처음 불러올 때와 건너뛸 때(rush)는 쉬지 않는다
 let t0=0;const late=()=>performance.now()-t0>2,rest=async()=>{if(!rush())await new Promise(r=>{const t=setTimeout(r,120);requestAnimationFrame(()=>{clearTimeout(t);r()})});t0=performance.now()};
 async function blocks(L){t0=performance.now();const T=W.tour,sm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};for(const m of L){if(!/^tube[12]$/.test(m.name))continue;const g=m.geo,a=g.attributes.position.array,N=g.attributes.normal,b=a.slice();
  for(let i=0;i<a.length;i+=3){if(i%96===0&&late())await rest();const x=a[i],y=a[i+1],z=a[i+2];let c=null,bd=1e9;for(const p of T){const d=Math.hypot(p[0]-x,p[2]-z);if(d<bd){bd=d;c=p}}if(bd>6)continue;
   if(m.name==='tube2'&&x<290.4){const k=.16*sm(2.35,2.75,y-c[1])*sm(290.4,289.7,x);b[i]+=k*.984;b[i+2]-=k*.178;continue}   // 분수실 문 위의 막음 바위를 내밀어, 뚫고 나온 검게 구워진 뒷돌을 덮는다
   const hy=y-c[1],e=sm(.6,1.5,hy)*(m.name==='tube1'?sm(273.2,271.8,x)*sm(266.8,268.6,x):sm(293.2,294.8,x)*sm(299.6,298.,x));if(e<=0)continue;const q=[x*.62,y*.55,z*.62],f=q.map(v=>Math.floor(v-.5));let A=9,id=null,cc=null;
   for(let k=0;k<8;k++){const u=[f[0]+(k&1),f[1]+(k>>1&1),f[2]+(k>>2)],r=HX(...u),v=u.map((w,j)=>w+.2+.6*r[j]),d=(v[0]-q[0])**2+(v[1]-q[1])**2+(v[2]-q[2])**2;if(d<A){A=d;id=r;cc=v}}
   let nx=x-c[0],ny=y-c[1]-1.35,nz=z-c[2];{const j=T.indexOf(c),p0=T[Math.max(0,j-1)],p1=T[Math.min(T.length-1,j+1)];let tx=p1[0]-p0[0],tz=p1[2]-p0[2];const L_=Math.hypot(tx,tz)||1;tx/=L_;tz/=L_;const o=nx*tx+nz*tz;nx-=o*tx;nz-=o*tz}const ln=Math.hypot(nx,ny,nz)||1;
   // 덩이마다 깊이와 기울기가 다르다. 길 쪽으로는 조금만, 바위 쪽으로는 넉넉히
   const w=e*(m.name==='tube1'?1:.7)*(.34*id[1]-.10+((q[0]-cc[0])*(id[0]-.5)+(q[1]-cc[1])*(id[2]-.5)+(q[2]-cc[2])*(id[1]-.5))*.42);b[i]=x+nx/ln*w;b[i+1]=y+ny/ln*w;b[i+2]=z+nz/ln*w}
  a.set(b);const I=g.index.array,o=N.array,st=N.itemSize,F=new Float32Array(a.length);for(let i=0;i<I.length;i+=3){if(i%768===0&&late())await rest();const A=I[i]*3,B=I[i+1]*3,C=I[i+2]*3,p=a[B]-a[A],q=a[B+1]-a[A+1],r=a[B+2]-a[A+2],u=a[C]-a[A],v=a[C+1]-a[A+1],w=a[C+2]-a[A+2],X=q*w-r*v,Y=r*u-p*w,Z_=p*v-q*u;for(const k of[A,B,C]){F[k]+=X;F[k+1]+=Y;F[k+2]+=Z_}}
  for(let i=0;i<F.length;i+=3){if(i%768===0&&late())await rest();const k=i/3*st,l=Math.hypot(F[i],F[i+1],F[i+2])*(F[i]*o[k]+F[i+1]*o[k+1]+F[i+2]*o[k+2]<0?-1:1);if(l)for(let c=0;c<3;c++)o[k+c]=Math.round(F[i+c]/l*(o instanceof Int8Array?127:1))}g.computeBoundingSphere()}}
 // 바다 쪽 궁륭 끝의 암벽(back)은 안쪽 테두리가 궁륭돌보다 8 cm 안으로 나와 얇은 띠로 비쳤다. 테두리를 밖으로 벌려 돌 뒤에 숨긴다
 const ease=M=>{for(const m of M){if(m.name!=='back'||m.geo.userData.ez)continue;m.geo.userData.ez=1;const a=m.geo.attributes.position.array;for(let i=0;i<a.length;i+=3){const x=a[i]-P0[0],z=a[i+2]-P0[2],l=z*TO[0]-x*TO[1],h=a[i+1]-P0[1]-1.1,r=Math.hypot(l,h)||1,k=.17/r;a[i]-=TO[1]*l*k;a[i+2]+=TO[0]*l*k;a[i+1]+=h*k}}};
 async function before(k,p){carve(k,p);mend(k,p);foot(k,p);solid(k,p);if(k==='cistern'){await getIn();await blocks(p.meshes);causeway(p)}const r=RUL[k];if(!r)return;if(k==='ruins'){try{out??=(await load('tn_out.png')).meshes;proud(out,P0,TO);ease(out)}catch(e){console.warn('돌문',e.message);return}}
  let nT=0;t0=performance.now();for(const m of p.meshes){if(late())await rest();const g=m.geo,s=g.boundingSphere,a=g.attributes.position.array;if(!s||Math.hypot(s.center.x-r.c[0],s.center.y-r.c[1],s.center.z-r.c[2])>s.radius+r.r)continue;
   if(r.box&&/stone$/.test(m.mat)){   // 굴 안까지 놓인 다리 난간돌과 바닥돌은 돌 덩이째로 치운다(안감의 바닥돌이 대신한다). 문턱의 바닥돌은 빛이 까맣게 구워져 있어 안감의 빛만큼 채운다
    const q=g.attributes.irr;if(q){const c=q.array,n=q.itemSize,o=c instanceof Uint8Array?255:c instanceof Uint16Array?65535:1;for(let i=0;i<a.length;i+=3){if(i%768===0&&late())await rest();const X=a[i]-200.75,Y=-a[i+2]-71.65,s=X*.8-Y*.6,l=X*.6+Y*.8;if(s<-.9||s>2.7||Math.abs(l)>1.6||a[i+1]>26.7||a[i+1]<25.6)continue;const e=Math.min(1,(s+.9)/1.1)*.25,j=i/3*n;[.86,1.,1.14].forEach((v,k)=>{c[j+k]=Math.max(c[j+k],e*v*o)})}q.needsUpdate=true}
    const I=g.index.array,id=new Map(),up=[],B=[],T=[],key=i=>Math.round(a[i]*500)+','+Math.round(a[i+1]*500)+','+Math.round(a[i+2]*500),fd=i=>{while(up[i]!==i)i=up[i];return i};
    for(let i=0;i<I.length;i+=3){if(i%192===0&&late())await rest();const v=[I[i]*3,I[i+1]*3,I[i+2]*3];if(v.some(j=>Math.hypot(a[j]-201.8,a[j+1]-26,a[j+2]+70.8)>3.2))continue;const q=v.map(j=>{const k=key(j);if(!id.has(k)){id.set(k,up.length);up.push(up.length);B.push([a[j],a[j+1],a[j+2],a[j],a[j+1],a[j+2]])}return id.get(k)});for(const w of[q[1],q[2]]){const A=fd(q[0]),C=fd(w);if(A!==C){up[C]=A;for(let c=0;c<3;c++){B[A][c]=Math.min(B[A][c],B[C][c]);B[A][c+3]=Math.max(B[A][c+3],B[C][c+3])}}}T.push(i,q[0])}
    for(let i=0;i<T.length;i+=2){const b=B[fd(T[i+1])];if(b[3]-b[0]<1.4&&b[5]-b[2]<1.4&&r.box([(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2])){const t=T[i];I[t+1]=I[t+2]=I[t];nT++}}}
   if(r.sink&&m.mat==='rground')for(let i=0;i<a.length;i+=3)a[i+1]=r.sink(a[i],a[i+1],a[i+2]);   // 문턱 판돌 밑으로 땅을 눌러 잇는다. 지워 버리면 판돌 끝에서 하늘이 비친다
   if(/^r(ground|rock)$/.test(m.mat)){const I=g.index.array;for(let i=0;i<I.length;i+=3){if(i%384===0&&late())await rest();const x=I[i]*3,y=I[i+1]*3,z=I[i+2]*3;if(r.in&&(r.in(a[x],a[x+1],a[x+2])||r.in(a[y],a[y+1],a[y+2])||r.in(a[z],a[z+1],a[z+2]))||r.zap((a[x]+a[y]+a[z])/3,(a[x+1]+a[y+1]+a[z+1])/3,(a[x+2]+a[y+2]+a[z+2])/3)){I[i+1]=I[i+2]=I[i];nT++}}}}
  return nT}
 // 풀은 real.js 가 길가에 더 심은 뒤에 치운다. 자리만 땅속으로 내리고 묶음의 경계구는 그대로 둔다
 function after(k,fx){const r=RUL[k];if(!r||k==='ruins'&&!out)return;fx.group.traverse(o=>{const p=o.geometry?.attributes.iP;if(!p||p.array.__tn)return;p.array.__tn=1;const a=p.array;for(let i=0;i<a.length;i+=3)if(r.grass(a[i],a[i+1],a[i+2]))a[i+1]-=60})}
 // 유적의 돌 재질을 그대로 빌려 쓴다. 구역이 버려지면 재질도 사라지므로 다시 열릴 때 새로 만든다
 function gate(){const z=Z.ruins,on=z.state===2&&z.fx&&out;if(on&&made!==z.fx){O.clear();for(const m of out)O.add(L1(new THREE.Mesh(m.geo,z.fx.mats[m.mat]||mat)));made=z.fx}else if(!on&&made){O.clear();made=null}TU.tnM.value=made?1:0}
 const pd=A3(0,0,0);let next=0,near=0,cool=-1e3,hit=true;
 function tick(dt,cur){const c=cam.position,dg=c.distanceTo(GATE);if(!inn&&(cur==='cistern'||dg<70))getIn();gate();
  G.visible=!!inn&&!busy&&(cur==='cistern'||dg<26);O.visible=!!made&&(cur!=='cistern'||c.x>255)&&Z.ruins.group.visible;
  if(inn&&!busy){const z=Z.cistern.group,t=z&&(z.__t0??=z.children.find(o=>o.userData.k==='tube0'));if(t)t.visible=false;if(G.visible){const f=Z.gorge.group;if(f){const q=f.__pl??=(()=>{let r=null;f.traverse(o=>{if('go'in o.userData)r=o});return r})();if(q)q.visible=false}inn[1]&&(inn[1].visible=cur==='cistern'||dg<14)}}
  {const s=(c.x-P0[0])*TO[0]+(c.z-P0[2])*TO[1],g=-((c.x-200.75)*.8+(c.z+71.65)*.6);TU.cr.value??=U.rn.value;TU.tnO.value=c.x>250?Math.max(0,s):Math.max(0,g);
   // 밝은 데서 들여다본 굴은 어둡고, 들어서면 눈이 익는다
   const u=Math.max(0,Math.min(1,(5-g)/9));TU.tnE.value=c.x>250?1:.34+.66*u*u*(3-2*u)}
  if(!G.visible||!info||!act)return;const t=act.t;
  // 물방울: 2.6초마다 하나
  const T=Math.sqrt((info.drop-info.pool[2])/4.9);if(t>next){next=t+2.2+Math.random()*1.3;drop.userData.t=t;hit=false}const u=t-(drop.userData.t??-9);drop.material.uniforms.t.value=u<T?u:-1;pd.set(info.pool[0],info.pool[2],-info.pool[1]);const d=pd.distanceTo(c);
  if(!hit&&u>=T){hit=true;TU.tnA.value.w=t;if(d<16){act.sfx('drop',{pos:pd.clone(),gain:Math.min(.5,1.6/(1+d)),pitch:.9+Math.random()*.5});if(d<7)act.fx.emit({pos:pd,vel:{x:0,y:.9,z:0},n:5,spread:.28,kind:2,size:.006,jitter:.01,life:.5})}}
  // 표식 돌: 네 걸음 앞에서 홈에 물빛이 고이고, 더 다가서면 저수조 쪽으로 흘러간다
  const k=Math.max(0,Math.min(1,(4.6-d)/1.2));near=act.damp(near,k,3,dt);TU.tnA.value.z=near;if(d<3.3&&t>cool)go()}
 function go(){const t=act.t;cool=t+24;TU.tnA.value.x=t;TU.tnA.value.y=1;act.sfx('ripple_chime',{pos:pd.clone(),gain:.35,pitch:.75});act.after(1.9,()=>act.sfx('water_rush',{pos:pd.clone(),gain:.10,pitch:1.4}))}
 function tie(a){act=a;const p=A3(0,0,0);a.target({id:'tunnel_stone',zone:'cistern',r:2.8,label:'Touch',mat:'stone',pos:()=>{if(!info||!G.visible)return null;return p.set(info.slab[0],info.slab[2],-info.slab[1])},touch(){if(a.t>TU.tnA.value.x+3)go();a.buzz(8)}})}
 return{group:G,gate:O,before,after,tick,tie,get ready(){return!!inn&&!busy}}}
