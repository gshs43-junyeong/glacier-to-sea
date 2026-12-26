// 유적과 바다. 물문을 열면 물머리가 물길을 달려 물레방아를 깨우고, 등잔에 불을 옮기고, 등대에 불을 붙인다. 젖은 모래는 발자국을 받고 파도가 지운다.
// 형상과 그림자는 ruinsgeo.js, 재질에 닿는 빛(등대 lmp, 등잔 lq, 발자국 fpA)은 mats.js 의 U 를 거쳐 모든 재질이 함께 읽는다.
import {FIELD} from './field.js';
import {flyGeo,FLY_V,FLY_F} from './lifegeo.js';
import {stones,line,rng,UP,WEST,SOUTH,GATE,BOX,LIP,PLATE,LAMPS,TIDE} from './ruinsgeo.js';
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),sm=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)},D3=.26;
export default function(act){const{THREE,U,S,R}=act,v3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),G=act.group('ruins'),rnd=rng(911),tmp=v3(),tm2=v3(),pos=act.pos;let zone=null,T=0;
 const add=(g,m,o={})=>{const h=new THREE.Mesh(g,m);h.layers.set(1);h.frustumCulled=!!o.cull;h.renderOrder=o.order||0;G.add(h);return h};
 // ================= 1. 물문, 물길, 물레방아
 const W=line(WEST,.14),SO=line(SOUTH,.14),DW=W.at(-1)[3],DS=SO.at(-1)[3],FALL=.46,V0=1.7,CE=DW+FALL*5;   // CE: 물이 바퀴 날개에 닿는 자리
 const gt={value:new THREE.Vector4(0,0,0,0)},fr={value:new THREE.Vector4(-9,-9,0,0)},ph={value:new THREE.Vector4(0,0,-1,-99)},wv={value:0},HIT=[366.27,12.97,-53.3];
 const water={jn:0,on:0,t:0,w:0,s:0,vw:0,vs:0,lift:0,open:0,hold:0,qk:false},wh={a:.13,v:0,hit:-1,amp:0,sn:0,tg:.13,k:0};
 let stoneM=null,waterM=null,flyM=null,made=false;
 function build(z){const m0=z.fx.mats.rstone,b0=z.fx.mats.brook,g=stones(),geo=new THREE.BufferGeometry();for(const[k,n]of[['pos',3],['nor',3],['col',4],['irr',3],['uv',2]])geo.setAttribute({pos:'position',nor:'normal'}[k]||k,new THREE.BufferAttribute(g[k],n));geo.setIndex(new THREE.BufferAttribute(g.idx,1));
  const once=(s,a,b)=>{if(!s.includes(a))console.error('유적: 재질에서 자리를 찾지 못함 '+a.slice(0,40));return s.replace(a,b)};
  // 돌: 있는 돌 재질에 문짝의 움직임과 새김의 빛만 더한다
  stoneM=new THREE.ShaderMaterial({uniforms:Object.assign({},m0.uniforms,{gt}),defines:{...m0.defines},vertexShader:'uniform vec4 gt;'+once(m0.vertexShader,'viewMatrix*vec4(P,1.)','viewMatrix*vec4(P+(T.x>16.?vec3(gt.y,gt.x,gt.y*.6):vec3(0.)),1.)'),
   fragmentShader:'uniform vec4 gt;\n'+once(m0.fragmentShader,' gl_FragColor=vec4(clamp(air(min(col',' if(T.x>48.&&gt.z>.002)col+=vec3(1.,.50,.17)*gt.z*(.35+2.1*exp(-pow((abs(P.x-345.1)-gt.w)/.07,2.))+.9*step(abs(P.x-345.1),gt.w))*smoothstep(.03,-.03,abs(P.x-345.1)-gt.w);\n gl_FragColor=vec4(clamp(air(min(col')});
  add(geo,stoneM,{cull:true});
  // 물: 띠(물길), 물막(떨어지는 물), 원판(마당의 둥근 돌판)을 한 형상에 담는다. a = (길이, 가로, 종류, 깊이)
  const P=[],A=[],F=[],I=[],strip=(L,hw,kind,dep,from,to=1e9,w2=hw,y1=0)=>{let n=0;const i0=P.length/3;for(let i=0;i<L.length;i++){const p=L[i];if(p[3]<from||p[3]>to)continue;const a=L[Math.max(0,i-1)],b=L[Math.min(L.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,dx=(b[0]-a[0])/l,dy=(b[1]-a[1])/l,h=p[2]<14.13?w2:hw;for(let j=0;j<5;j++){const e=j/2-1;P.push(p[0]-dy*e*h,p[2],-(p[1]+dx*e*h));A.push(p[3],e,kind,dep);F.push(dx,-dy)}n++}
   for(let i=0;i<n-1;i++)for(let j=0;j<4;j++){const p=i0+i*5+j,q=p+5;I.push(p,q,q+1,p,q+1,p+1)}};
  const LU=line(UP,.3);strip(LU,.262,0,.26,.1,LU.at(-1)[3]-1.17);strip(W,.262,1,D3,.15);strip(SO,.262,2,D3,.15,DS+.2,.205);
  {const n=LU.at(-1)[3];strip(LU,.45,6,D3,n-1.17,n-.55)}                                   // 문에서 나눔통까지
  {const i0=P.length/3,[x,y]=BOX;for(const a of[-1,0,1])for(const b of[-1,0,1]){P.push(x+a*.62,14.50,-(y+b*.62));A.push(.2+.3*Math.abs(a),a,5,.28);F.push(.3,.2)}for(let i=0;i<2;i++)for(let j=0;j<2;j++){const p=i0+i*3+j;I.push(p,p+3,p+4,p,p+4,p+1)}}
  {const i0=P.length/3,n=14,dx=.995,dy=-.02;for(let k=0;k<2;k++)for(let i=0;i<=n;i++){const t=(i/n*1.12)*FALL-.05,x=V0*t+k*.055,z=t>0?-4.9*t*t:0,hw=.25+.09*Math.max(t,0)/FALL;for(let j=0;j<5;j++){const e=j/2-1,b=(1-e*e)*.05;P.push(LIP[0]+(x+b)*dx,14.02+z,-(LIP[1]+e*hw));A.push(DW+Math.max(t,0)*5,e,3,k?.6:0);F.push(dx,0)}}
   for(let k=0;k<2;k++)for(let i=0;i<n;i++)for(let j=0;j<4;j++){const p=i0+k*(n+1)*5+i*5+j,q=p+5;I.push(p,q,q+1,p,q+1,p+1)}}
  {const i0=P.length/3,N=56,rr=[.40,.66,.95,1.2,1.45,1.7,1.95,2.2,2.42];for(const r of rr)for(let i=0;i<=N;i++){const an=i/N*6.28318;let q=Math.abs(((an-3.21)%6.28318+9.42478)%6.28318-Math.PI);P.push(PLATE[0]+r*Math.cos(an),14.062,-(PLATE[1]+r*Math.sin(an)));A.push(DS+q*1.75+(2.35-r)*1.15+.22*Math.sin(an*7+r*5)+.15*Math.sin(an*17-r*3),r,4,.03);F.push(-Math.sin(an)*.4,-Math.cos(an)*.4)}
   for(let i=0;i<rr.length-1;i++)for(let j=0;j<N;j++){const p=i0+i*(N+1)+j,q=p+N+1;I.push(p,q,q+1,p,q+1,p+1)}}
  for(let k=0;k<2;k++){const i0=P.length/3,N=26,m=6;for(let j=0;j<=m;j++)for(let i=0;i<=N;i++){P.push(...HIT);A.push(i/N*6.28318,j/m,7,k);F.push(1,0);if(i<N&&j<m){const p=i0+j*(N+1)+i,q=p+N+1;I.push(p,q,q+1,p,q+1,p+1)}}}   // 날개에 부딪혀 부서지는 물
  {const i0=P.length/3,N=18;for(let i=0;i<=N;i++)for(let j=0;j<5;j++){P.push(368,11.25,-53.3);A.push(i/N,j/2-1,8,0);F.push(1,0);if(i<N&&j<4){const p=i0+i*5+j,q=p+5;I.push(p,q,q+1,p,q+1,p+1)}}}   // 날개에서 넘쳐 바퀴 등을 타고 내리는 물
  for(let k=0;k<8;k++){const i0=P.length/3,N=12;for(let i=0;i<=N;i++)for(let j=0;j<5;j++){P.push(368,11.25,-53.3);A.push(i/N,j/2-1,9,k);F.push(1,0);if(i<N&&j<4){const p=i0+i*5+j,q=p+5;I.push(p,q,q+1,p,q+1,p+1)}}}   // 내려가는 날개마다 담겼던 물이 넘쳐 쏟아지는 줄기
  {const i0=P.length/3,N=14;for(let i=0;i<=N;i++)for(let j=0;j<5;j++){const x=365.5+6.2*i/N;P.push(x,9.375-(x-365.5)*.17,-53.3-(j/2-1)*.78);A.push(x-365.5,j/2-1,10,0);F.push(1,0);if(i<N&&j<4){const p=i0+i*5+j,q=p+5;I.push(p,q,q+1,p,q+1,p+1)}}}   // 그 물이 개울을 때려 이는 거품
  const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));wg.setAttribute('a',new THREE.Float32BufferAttribute(A,4));wg.setAttribute('d',new THREE.Float32BufferAttribute(F,2));wg.setIndex(I);
  const src=b0.fragmentShader,head=src.slice(0,src.indexOf('void main()')).replace('varying vec4 K;','');
  const d2=(p,q)=>{const x=q[0]-p[0],y=q[1]-p[1],l=Math.hypot(x,y)||1;return`vec2(${(x/l).toFixed(3)},${(-y/l).toFixed(3)})`},nU=LU.at(-1)[3],HD_=`#define DU_ ${d2(LU.at(-3),LU.at(-1))}\n#define DW_ ${d2(W[0],W[3])}\n#define DS_ ${d2(SO[0],SO[3])}\n#define BX_ vec2(${BOX[0].toFixed(3)},${(-BOX[1]).toFixed(3)})\n#define END_ ${(nU-.56).toFixed(3)}\n#define END0_ ${(nU-.80).toFixed(3)}\n`;
  waterM=new THREE.ShaderMaterial({uniforms:Object.assign({},b0.uniforms,{fr,ph,wv,wheel:act.U.wheel}),transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:`attribute vec4 a;attribute vec2 d;uniform vec4 fr,ph;uniform float time,wheel,wv;varying vec3 P;varying vec4 A;varying vec3 Q;
void main(){P=position;float k=a.z,s=a.x,on=1.,x=9.;
 if(k>.5&&k<4.5){float F_=(k<1.5||k>2.5&&k<3.5)?fr.x:fr.y;x=F_-s+(k<3.5?.10*sin(a.y*3.1+time*5.)*smoothstep(6.,0.,F_-s)-.26*a.y*a.y:0.);}
 if(k>2.5&&k<3.5){float f=max((s-${DW.toFixed(3)})/${(5*FALL).toFixed(3)},0.);P.z-=a.y*(.05+.12*f+ph.y*(.02+.24*f));P.y+=ph.y*.10*(1.-.4*f);P.x+=step(.3,a.w)*(.05+.12*ph.y);}   // 첫 물은 곱절로 굵다
 float h=1.;if(k>.5&&k<2.5){float q=max(x,0.);h=(.30*(1.-exp(-q*22.))+.70*(1.-exp(-q*q*1.6)))*(1.+.20*exp(-pow((q-1.3)/.5,2.)))*step(0.,x);   // 얇은 혀가 먼저 깔리고 뒤에서 물이 차오른다
 P.y+=a.w*(h-1.)-.012+(.011*sin(s*7.5-time*15.+a.y*1.6)+.008*sin(s*15.7-time*31.-a.y*2.2)+.020*sin(s*11.-time*22.)*exp(-q*.6))*min(h,1.)+.075*ph.y*step(k,1.5)*min(h,1.)*exp(-max(x-2.,0.)*.12);}
 else if(k>6.5&&k<7.5){float T=ph.z,g=.5+.6*ph.y,lb=.5+.5*sin(s*3.+time*2.3+a.w*2.)*sin(s*5.-time*3.1),tt=a.y*min(max(T,0.),.50+.14*ph.y),an=(a.w<.5?1.05:.52)+.22*sin(s*4.+time*1.7);vec3 n_=vec3(-.55,.835,0.),t_=vec3(.835,.55,0.);
  P+=vec3(0.,0.,sin(s)*(.24+.16*ph.y))+(n_*cos(an)+(t_*cos(s)+vec3(0.,0.,1.)*sin(s))*sin(an))*(1.7+1.9*g)*(.55+.75*lb)*tt-vec3(0.,4.9*tt*tt,0.);x=T<0.?-1.:lb;}
 else if(k>9.5){P.y+=.012*sin(time*9.+s*6.+a.y*4.);x=ph.z-1.1-s*.6;}
 else if(k>8.5){   // 날개 끝을 떠난 물은 떠날 때의 빠르기를 지닌 채 떨어진다. 줄기 위의 점마다 떠난 때가 달라 도는 바퀴를 따라 휜 자취가 된다
  float t_=s*.74,b=2.5+mod(wheel+a.w*.392699-2.5,3.141593)-wv*t_,j_=a.w*2.4+a.y*3.;vec2 o_=vec2(cos(b),sin(b)),v_=vec2(-o_.y,o_.x)*wv*2.5+o_*(.22+.16*sin(j_));P+=vec3(o_*(2.60-.10*a.y*a.y),a.y*(.47+.16*s))+vec3(v_*t_-vec2(0.,4.9*t_*t_),.05*sin(j_*1.7+s*5.));h=smoothstep(2.65,2.95,b)*smoothstep(5.1,4.3,b);x=ph.z-.9-s*.7;}
 else if(k>7.5){float b=2.42+1.75*s,q=2.56+.05*sin(time*7.+s*9.)+.35*pow(max(s-.72,0.)/.28,2.);P+=vec3(cos(b)*q,sin(b)*q,a.y*(.46+.10*s));x=ph.z-s*1.1;}
 else if(k<.5)P.y+=.055*fr.z*smoothstep(1.,-1.,s-ph.w)*smoothstep(0.,1.5,s)+.12*exp(-pow((s-ph.w)/.8,2.))+.012*sin(s*8.-time*16.)*fr.z;else if(k>4.5)P.y+=a.w*(clamp(fr.w,0.,1.)-1.)-.01+.014*sin(time*11.+P.x*9.+P.z*7.)*fr.z;
 A=vec4(s,a.y,k,x);Q=vec3(d,h);if(k>8.5&&k<9.5)Q.y=a.w*.125;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 if(k>3.5&&k<4.5){vec4 c_=projectionMatrix*viewMatrix*vec4(P+normalize(cameraPosition-P)*.14,1.);gl_Position.z=c_.z/c_.w*gl_Position.w;}}`,
  fragmentShader:head+HD_+`uniform vec4 fr,ph;uniform float wheel;uniform sampler2D seaT;varying vec4 A;varying vec3 Q;
void main(){float k=A.z,x=A.w,dist=distance(cameraPosition,P);vec3 V=normalize(cameraPosition-P);float gr_=0.;if(k>3.5&&k<4.5){float an=atan(-P.z-${PLATE[1].toFixed(1)},P.x-${PLATE[0].toFixed(1)});for(int i=0;i<2;i++){float r=i==0?1.38:2.05,w=abs(A.y-r-.045*sin(an*r/.115*1.05));gr_=max(gr_,exp(-w*w*2600.));}x+=1.7*gr_-1.1+(textureLod(wn,P.xz*.30,2.).b-.5)*2.4;}   // 새긴 홈으로 먼저 돌고, 그 뒤 돌 위로 번진다
 if(k>.5&&k<4.5&&x<0.)discard;float vis=sunv(P,vec3(0.,1.,0.));vec3 am=skyc(vec3(0.,1.,0.));am=mix(am,vec3(dot(am,vec3(.30,.55,.15))),.74);
 if(k>6.5){   // 부서지는 물: 뿌리는 이어진 막이고 끝으로 갈수록 구멍이 커져 술이 된다
  if(x<0.)discard;
  if(k>9.5){float a_=texture2D(seaT,vec2((A.x-time*1.55)*.21,A.y*.27+.2)).r,b_=texture2D(seaT,vec2((A.x-time*1.4)*.52,A.y*.6)).r,p_=texture2D(wn,vec2((A.x-time*1.55)*.13,A.y*.2)).b,f_=(.95*smoothstep(0.,.5,A.x)*exp(-max(A.x-1.6,0.)*.62)+.10)*(.55+.9*p_)*smoothstep(1.,.6,abs(A.y)+(p_-.5)*.5)*smoothstep(6.2,4.,A.x),o_=smoothstep(1.-f_,1.22-f_*.75,a_*.6+b_*.45);if(o_<.01)discard;gl_FragColor=vec4(max(air((am*.62+scol*vis*.20)*(.45+.65*b_),P),0.),o_*.85*smoothstep(0.,1.,x));return;}
  if(k>8.5){float t_=A.x*.74,e_=time-t_;vec4 n1=texture2D(wn,vec2(A.y*.34+Q.x*.0+floor(Q.y*7.99+.5)*.13,e_*.55)),n2=texture2D(wn,vec2(A.y*1.15+Q.y*3.1,e_*1.5));float s=n1.b*.62+n2.b*.52,th=.34+.24*A.x+(1.-Q.z)*.42,al=smoothstep(th,th+.17,s)*smoothstep(1.,.80,abs(A.y)+(n2.g-.5)*.5)*smoothstep(1.,.75,A.x)*smoothstep(0.,.5,x)*smoothstep(9.0-(P.x-367.)*.17,9.35-(P.x-367.)*.17,P.y);if(al<.01)discard;
   float bk=pow(max(dot(-V,sd),0.),2.);gl_FragColor=vec4(max(air((am*.66+vec3(.05,.07,.08))*(.45+.9*n2.b)+scol*vis*vec3(.95,1.,1.05)*(.09+.26*n2.b+.45*bk*s),P),0.),al*.80);return;}
  bool sp_=k<7.5;float v=sp_?A.y:A.x;vec2 q=sp_?vec2(A.x*.72+Q.z*.3,v*.30-time*1.05):vec2(A.y*.46+.3,v*1.5-wheel*.86-time*.22);vec4 n1=texture2D(wn,q),n2=texture2D(wn,q*vec2(2.7,1.9)+.37-vec2(0.,time*.6));float s=n1.b*.6+n2.b*.5,fn=texture2D(wn,q*vec2(6.1,3.2)+.71-vec2(0.,time*.9)).b,th=sp_?mix(.42,.74,v)-.06*ph.y:.60-.10*ph.y+.10*v,al=smoothstep(th,th+.20,s+(fn-.5)*.34*smoothstep(.1,.7,v))*(sp_?smoothstep(1.,.55,v):smoothstep(0.,.12,v)*smoothstep(1.,.9,abs(A.y)+(n2.g-.5)*.5)*smoothstep(1.,.85,v)*smoothstep(0.,.3,x));
  float bk=pow(max(dot(-V,sd),0.),2.);vec3 c=(am*.50+vec3(.05,.07,.08))*(.40+.8*n2.b)+scol*vis*vec3(.95,1.,1.05)*(.09+.26*n2.b+.45*bk*s);gl_FragColor=vec4(max(air(c,P),0.),clamp(al*(sp_?mix(.74,.52,v):.55),0.,1.));return;}
 if(k>2.5&&k<3.5){   // 떨어지는 물: 턱에서는 유리 같은 막, 내려가며 찢어져 술이 된다
  float t=(A.x-${DW.toFixed(3)})/5.,u=A.y*.5+Q.z*.37;vec4 n1=texture2D(wn,vec2(u*.55+.2,t*.55-time*1.05)),n2=texture2D(wn,vec2(u*1.5+.4,t*1.2-time*2.3));float s=n1.b*.55+n2.b*.55,e=smoothstep(1.,.72,abs(A.y)+(n2.g-.5)*.5),fz=t/${FALL};
  float o_=.30+.20*fz-.10*ph.y,al=max(smoothstep(o_,o_+.20,s),.50*smoothstep(.55,.05,fz))*e*smoothstep(0.,.25,x);vec3 c=(am*.45+vec3(.05,.07,.08))*(.35+.8*n2.b)+scol*vis*vec3(.9,1.,1.1)*(.06+.30*n2.b+.5*pow(max(dot(-V,sd),0.),2.)*s);gl_FragColor=vec4(max(air(c,P),0.),clamp(al*.9,0.,1.));return;}
 float fl=k<.5?fr.z:1.,adv=k<.5?ph.x:k>3.5&&k<4.5?time*.32:k>4.5&&k<5.5?0.:time*2.9;vec2 T_=normalize(Q.xy+1e-4),L_=vec2(-T_.y,T_.x);float l=k>3.5&&k<4.5?0.:A.y*.26,s_=A.x;
 vec2 q1,q2;if(k>3.5&&k<5.5){q1=P.xz*.5+vec2(time*.05,-time*.04);q2=P.xz*1.4-vec2(time*.09,time*.05);}else{q1=vec2(l*.62+s_*.012,(s_-adv)*.105);q2=vec2(l*1.5+.4,(s_-adv*1.13)*.24);}
 vec3 a,b;bool box_=k>4.5&&k<5.5;vec2 pa_=vec2(0.),pb_=vec2(0.);float pw_=0.;
 if(box_){const vec2 du=DU_,dw=DW_,ds=DS_;vec2 e_=(P.xz-BX_)/.62,f_=du*(.45+max(-dot(e_,du),0.))+dw*max(dot(e_,dw),0.)*1.5+ds*max(dot(e_,ds),0.)*1.5;f_*=1.5*fl;float ph_=time/.62+texture2D(wn,P.xz*.21).b*.8,p0=fract(ph_),p1=fract(ph_+.5);pw_=abs(p0*2.-1.);pa_=P.xz-f_*.62*(p0-.5);pb_=P.xz-f_*.62*(p1-.5)+vec2(.37,.71);T_=normalize(f_+1e-4);L_=vec2(-T_.y,T_.x);
  a=mix(texture2D(wn,pa_*.55).xyz,texture2D(wn,pb_*.55).xyz,pw_);b=mix(texture2D(wn,pa_*1.35+.3).xyz,texture2D(wn,pb_*1.35+.3).xyz,pw_);}
 else{a=texture2D(wn,q1,.6).xyz;b=texture2D(wn,q2,1.1).xyz;}float amp=k<.5?.05+.40*fl:k>3.5&&k<4.5?.10:k>4.5&&k<5.5?.24:.46;vec2 n=((a.xy-.5)*.6+(b.xy-.5)*.7)*amp;n=k>3.5&&k<5.5?n:L_*n.x+T_*n.y;
 float hd=k>.5&&k<2.5?exp(-max(x,0.)*1.1):0.;n+=T_*hd*(a.z-.35)*1.6;n+=ripple(P.xz)*.42+gust(P).xz*.10;n/=1.+dist*.03;vec3 N=normalize(vec3(-n.x,1.,-n.y));if(dot(N,V)<.03)N=normalize(N+V*.2);
 float F=.02+.98*pow(max(1.-max(dot(N,V),0.),0.),5.);vec3 Rf=reflect(-V,N);Rf.y=abs(Rf.y);float d=k>3.5&&k<4.5?.03:.24*min(Q.z,1.3),shd=k>3.5&&k<4.5?1.:.62;
 // 나눔통에서는 뒤에서 온 띠가 두 쪽으로 갈려 나간다. 띠의 끝은 통 안에서 스며들어 네모난 조각으로 보이지 않게 한다
 // 좁은 물길에서는 옆돌이 하늘의 절반을 가린다
 vec3 sk=skyc(Rf);sk=(sk/(1.+max(max(sk.r,max(sk.g,sk.b))-.7,0.)*1.1))*shd;sk=mix(sk,vec3(dot(sk,vec3(.30,.55,.15))),.50);{float wl=k>3.5&&k<5.5?smoothstep(.3,1.3,length(Rf.xz)/max(Rf.y,.05)):smoothstep(.25,1.1,abs(dot(Rf.xz,L_))/max(Rf.y,.05)*(1.-.4*abs(A.y)));sk=mix(sk,vec3(.13,.11,.085)*(am*.45+scol*vis*.35),wl*.8);}
 vec3 tr=exp(-d*vec3(2.1,.85,.95)*1.3),bed=vec3(.15,.13,.095)*(am*.30+scol*vis*(.22+(k<2.5?.20:.55)*pow(max(1.-abs(b.z-a.z)*2.6,0.),3.)));vec3 c=mix(mix(vec3(.010,.045,.042)*(am*.8+scol*vis*.35),bed,tr),sk,F);
 c+=scol*vis*(pow(max(dot(N,normalize(V+sd)),0.),260.)*(.7+3.2*smoothstep(.52,.74,b.z))*mix(1.,.45,F)+pow(max(dot(N,normalize(V+sd)),0.),40.)*.035);
 float tx=a.z*.5+b.z*.65,fo=k<.5?fl*(.16+.52*smoothstep(.6,-1.,s_-ph.w))+1.1*exp(-pow((s_-ph.w)/.7,2.)):k>3.5&&k<4.5?exp(-x*1.1)*.75+.05:k>4.5?.40*fl:clamp(.42*exp(-max(x,0.)*.55)+.05+.26*smoothstep(.70,1.,abs(A.y)),0.,1.);if(k>.5&&k<1.5)fo=max(fo,.55*smoothstep(${(DW-1.3).toFixed(2)},${DW.toFixed(2)},s_));
 float fx=box_?mix(texture2D(wn,pa_*2.1).b,texture2D(wn,pb_*2.1).b,pw_):texture2D(wn,k>3.5&&k<5.5?q2*2.3:vec2(l*3.4+.2,(s_-adv*1.02)*.62)).b,ft=tx*.62+fx*.42+.06;float foam=smoothstep(1.02-fo*1.05,1.42-fo*.75,ft+fo*.22);vec3 fc=(scol*vis*(.16+.20*max(dot(normalize(vec3(-n.x*1.6,1.,-n.y*1.6)),sd)*3.,0.))+am*.62)*(.34+.80*fx);c=mix(c,fc,foam*.86);
 float al=clamp((k>3.5&&k<4.5?.36:.66)+F+foam,0.,1.);if(k>.5&&k<2.5)al*=smoothstep(.26,.60,s_);else if(box_){vec2 e_=abs(P.xz-BX_);al*=smoothstep(.62,.46,max(e_.x,e_.y));}else if(k>5.5&&k<6.5)al*=smoothstep(END_,END0_,s_);
 if(k<2.5){   // 물머리가 지나간 뒤에도 빠른 물에는 옆돌을 스친 거품줄과 윤기가 흘러간다
  float w_=l*.9+sin(s_*1.7+A.y*2.)*.05,L=textureLod(seaT,vec2(w_*1.5+s_*.03,(s_-adv)*.33),1.).r*.6+textureLod(seaT,vec2(w_*3.1+.3,(s_-adv*.93)*.78),.6).r*.4,cv=(.10+.26*smoothstep(.35,1.,abs(A.y))+.16*smoothstep(.45,.75,textureLod(wn,vec2(.3,(s_-adv)*.05),1.).b))*fl,g_=smoothstep(1.-cv,1.14-cv*.6,L);
  c+=(am*.30+scol*vis*.05)*fl*smoothstep(.44,.74,a.z*.65+b.z*.35);c=mix(c,fc*(.6+.6*L),g_*.8);al=max(al,g_*.8);}
 if(k>.5&&k<2.5){float q=max(x,0.),L=textureLod(seaT,vec2(l*1.5+s_*.03,(s_-adv)*.42),1.).r*.6+textureLod(seaT,vec2(l*3.1+.3,x*.75+time*1.9),.5).r*.4,tr_=.52*exp(-q*.75),bd=exp(-pow((q-.07)/(.05+.05*a.z),2.));   // 구르는 머리: 끝에 가는 거품 띠, 뒤로는 성긴 그물
  float g_=max(smoothstep(1.-tr_,1.18-tr_*.6,L),bd*smoothstep(.12,.42,L+.18));c=mix(c,fc*(.55+.65*L),g_*.9);al=max(al,g_*.9);al*=mix(.55,1.,smoothstep(.0,.55,q)*.8+g_*.2);}if(k>.5&&k<3.)al*=smoothstep(0.,.10,x+(tx-.5)*.12);if(k>4.5&&k<5.5)al*=smoothstep(.62,.30,-P.z-57.6)*smoothstep(.62,.30,P.x-345.1);
 if(k>3.5&&k<4.5){
  // 석공의 물결 표식을 따라 물이 도는 순간 호박빛이 한 번 스친다
  float ed=smoothstep(2.44,2.10,A.y+(a.z-.5)*.5+(textureLod(wn,P.xz*.55,1.).b-.5)*.9)*smoothstep(.42,.52,A.y),wt=smoothstep(0.,.45,x)*ed,pu=max(gr_,smoothstep(.53,.60,textureLod(wn,P.xz*.27+.3,2.6).b*.9+textureLod(wn,P.xz*1.3,2.).b*.1+.16*exp(-x*.6)))*smoothstep(0.,.25,x)*ed;   // wt 젖은 정도, pu 물이 고인 자리
  vec2 m_=(textureLod(wn,P.xz*.9,1.5).xy-.5)*.16*(1.-pu)+(a.xy-.5)*.05*pu+ripple(P.xz)*.3+gust(P).xz*.04;vec3 M=normalize(vec3(-m_.x,1.,-m_.y)),R_=reflect(-V,M);R_.y=abs(R_.y);float f_=.025+.975*pow(max(1.-max(dot(M,V),0.),0.),5.),hv=max(dot(M,normalize(V+sd)),0.);
  vec3 s_k=skyc(normalize(vec3(R_.x,R_.y+.04,R_.z)));c=s_k*f_*mix(.10+.30*smoothstep(.35,.7,a.z),1.,pu)+scol*vis*(pow(hv,420.)*3.5*pu+pow(hv,46.)*.16+pow(hv,12.)*.012);
  float dk=clamp(wt*(.52-.14*gr_*smoothstep(1.2,.3,x))+pu*.16,0.,.8),bb=smoothstep(.30,.0,x)*smoothstep(.0,.05,x)*smoothstep(.55,.85,tx+.1)*(.30-.28*gr_);c+=fc*bb*.35*ed;dk=max(dk,bb*.4*ed);
  float g=exp(-pow((x-.22)/.16,2.))*pow(gr_,3.)*smoothstep(.35,.75,a.z);c+=vec3(1.,.46,.13)*g*.22*ed;al=max(dk,min(g,1.)*.10);c=c*ed/max(al,.02);al*=smoothstep(0.,.06,x);}
 if(lN>0)c+=life(P)*.10;gl_FragColor=vec4(max(air(c,P),0.),al);}`});
  add(wg,waterM,{order:1});flyM=new THREE.ShaderMaterial({uniforms:Object.assign({},U,b0.uniforms,{cave:{value:0}}),vertexShader:FLY_V,fragmentShader:FLY_F,side:THREE.DoubleSide});train();made=true}
 // 물길을 받치는 기둥 다섯: 이음돌에 걸린 물머리가 벽을 넘어 튄다
 const JN=[348.1,351.2,354.4,357.6,360.9,364.4].map(x=>W.find(p=>p[0]>=x)[3]),LIT={color:[.50,.51,.49],alpha:.50};
 const at=(L,s)=>{const i=Math.min(L.length-2,Math.max(0,Math.floor(s/L.at(-1)[3]*(L.length-1))));return L[i]};
 const gateT=act.target({id:'gate',zone:'ruins',pos:v3(GATE[0],15.05,-GATE[1]),r:23,big:true,   // 주 동선은 문에서 14 m 안으로 들지 않고, 19~23 m 앞에서만 화면에 든다
  can:()=>act.eye.x<341&&act.eye.z>-66||act.eye.x<351&&tmp.set(GATE[0],15.05,-GATE[1]).distanceToSquared(act.eye)<72,   // 멀리서는 길 쪽에서만. 마당에서는 벽에 가린다(seen.js 로 그려 본 자리)
  hold:1.8,label:'Open the channel',
  holding(k,dt){water.hold=k;if(rnd()<dt*(8+30*k))act.fx.emit({pos:tmp.set(GATE[0]+(rnd()-.5)*.8,14.30,-GATE[1]-.12),vel:tm2.set(0,.3+.5*k,-1.2-1.6*k),n:2,spread:.4,kind:2,size:.010});if(k>.35&&rnd()<dt*14)mist(tmp.set(GATE[0]+(rnd()-.5)*1.1,16.4,-GATE[1]+(rnd()-.5)*.4),tm2.set(0,-.2,0),2,.06,.30,DUST,{spread:.15});
   if(!gateT.g_||T-gateT.g_>.55){gateT.g_=T;act.sfx('stone_grind',{pos:gateT.pos,gain:.25+.4*k,pitch:.8+.2*k})}},
  nudge(){gTap=.10},touch(){gateTap()},letgo(k){if(k<.22)gateTap()},wake(q){water.on=1;water.t=0;water.qk=q;act.flow={W,U:line(UP,.3),water,ph,gate:gateT.pos,quick:q};if(q){ph.value.w=99;water.t=99;water.lift=.76;water.w=water.s=999;water.open=1;wh.hit=99;wh.v=.52;wh.k=9;return}
   act.sfx('water_gate',{pos:gateT.pos});act.sfx('stone_grind',{pos:gateT.pos,gain:.9});act.shake(.5);act.fov(6);act.slow(.5,.12);act.buzz([30,40,60])}});
 // 공용 알갱이는 알파를 미리 곱한 색을 받는다. 안개와 먼지는 바탕색을 넘기고 여기서 곱한다
 const mist=(p,v,n,size,alpha,c,o={})=>act.fx.emit({pos:p,vel:v,n,size,alpha,kind:1,color:c.map(q=>q*alpha*1.1),...o}),DUST=[.30,.26,.20],FOG=[.50,.49,.48],LFOG=[1.05,.92,.78];   // LFOG: 해를 등지고 뜬 물안개. 하늘보다 어두우면 그을음처럼 보인다
 const drop=(p,v,n,o={})=>act.fx.emit({pos:p,vel:v,n,spread:.7,kind:2,size:.006,alpha:.34,color:[.27,.29,.29],...o});
 // 짧게 대면: 문은 울리며 먼지를 털고 새김이 한 번 깜박인다. 등대는 유리가 희미하게 운다. 등잔은 불티 하나
 let gTap=9,lTap=9;const LDUST=[.52,.44,.33];
 function gateTap(){gTap=0;const p=gateT.pos,f=act.eye.z<p.z?-1:1;act.sfx('stone_thud',{pos:p,gain:.42,pitch:1.25});act.sfx('stone_grind',{pos:p,gain:.16,pitch:1.2});act.kick(.010);act.buzz(8);for(const a of[-1,1])mist(tmp.set(p.x+a*.50,15.5,p.z+f*.30),tm2.set(a*.12,-.28,f*.22),12,.13,.50,LDUST,{spread:.22,jitter:.26,life:1.5});mist(tmp.set(p.x,16.36,p.z+f*.34),tm2.set(0,-.25,f*.12),12,.12,.50,LDUST,{spread:.2,jitter:.36,life:1.5});
  act.fx.emit({pos:tmp.set(p.x,16.35,p.z+f*.34),vel:tm2.set(0,-.2,f*.1),n:26,spread:.3,kind:4,size:.007,color:[.34,.28,.20],alpha:.9,grav:.8,jitter:.3,life:.8})}
 function lightTap(){lTap=0;act.sfx('ice_ring',{pos:LP.clone(),gain:1.1,pitch:.5});act.buzz(8);act.kick(.006);const p=lightT.pos();mist(tmp.copy(p),tm2.set(0,.7,0),8,.26,.24,LFOG,{spread:.35,jitter:.25,life:1.6});act.fx.emit({pos:tmp,vel:tm2.set(0,-.1,0),n:18,spread:.35,kind:4,size:.010,color:[.42,.38,.31],alpha:.9,grav:.7,jitter:.35,life:1.1})}
 function lampTap(o){o.tp=1;act.sfx('lamp_light',{pos:o.p,gain:.22,pitch:1.5});act.buzz(8);act.fx.emit({pos:o.p,vel:tm2.set((rnd()-.5)*.35,1.15,(rnd()-.5)*.35),n:1,spread:.05,kind:3,size:.014,color:[1.9,.95,.32],life:1.0,jitter:.004,drag:.9,grav:.25})}
 // ---------- 물보다 앞서 가는 것: 물길 바닥과 벽 위에 앉아 있던 마른 잎, 풀숲에서 날아오른 나비. 눈길을 바퀴까지 데려간다
 // 나비의 재질과 형상 틀을 그대로 써서 셰이더를 늘리지 않는다. 잎은 날개 자리에 잎 모양을 넣은 것이다
 let LF=null,BT=null;const lv=[],bt=[],qn=new THREE.Quaternion(),q0=new THREE.Quaternion(),ax=v3(),wd=v3(),eu=new THREE.Euler(0,0,0,'YXZ');
 function train(){const g=flyGeo(60),P=[],Q=[],N=[],I=[],H=[0,.17,.235,.17,0];
  for(const s of[1,-1]){const i0=P.length/4;H.forEach((h,i)=>{for(const x of[0,h*(i%2?1.06:.92)]){P.push(x,0,i/4-.5+(x?.035:0),2);Q.push(0,0,0,s);N.push(0,1,0)}if(i)I.push(i0+i*2-2,i0+i*2-1,i0+i*2+1,i0+i*2-2,i0+i*2+1,i0+i*2)});const k=P.length/4;for(const[x,z]of[[0,-.48],[.012,-.48],[.014,-.74],[0,-.74]]){P.push(x,0,z,2);Q.push(0,0,0,s);N.push(0,1,0)}if(s>0)I.push(k,k+1,k+2,k,k+2,k+3)}
  g.setAttribute('aP',new THREE.Float32BufferAttribute(P,4));g.setAttribute('q',new THREE.Float32BufferAttribute(Q,4));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);LF=add(g,flyM);LF.visible=false;BT=add(flyGeo(8),flyM);BT.visible=false;
  for(let i=0;i<60;i++){const top=i%5>1,s=.9+rnd()*(DW-1.4),p=at(W,s),b=at(W,s+.3),l=Math.hypot(b[0]-p[0],b[1]-p[1])||1,e=top?(rnd()<.5?-1:1)*(.30+.13*rnd()):(rnd()-.5)*.36;lv.push({m:0,top,s,e,k:.72+.24*rnd(),p:v3(p[0]-(b[1]-p[1])/l*e,p[2]+(top?.128:-.235),-(p[1]+(b[0]-p[0])/l*e)),v:v3(),q:new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd()-.5)*.25,rnd()*6.28,(rnd()-.5)*.25)),w:v3(),L:.085+.055*rnd(),f:.12+.35*rnd(),sp:rnd()<.2?1:2,sd:rnd(),t:0})}
  for(let i=0;i<7;i++)bt.push({m:0,p:v3(),v:v3(),yaw:0,ph:rnd()*6,j:v3(),jt:0,L:.058+.012*rnd(),sp:[0,1,0,2,0,0,1][i],sd:rnd(),a:0,s:0})}
 const put=(h,L,f)=>{const u=h.geometry.userData,A=u.b.array;let n=0;for(const o of L){const y=f(o);if(!y)continue;A.set([o.p.x,o.p.y,o.p.z,y,o.q.x,o.q.y,o.q.z,o.q.w,o.f,o.sp,o.sd,.9],n++*u.k)}h.geometry.instanceCount=n;h.visible=n>0;u.b.needsUpdate=true};
 let fr_=0;
 function tickTrain(dt){fr_++;const w=water,hd=w.on?w.w:-1,far=pos.distanceTo(tmp.set(356,14,-55))>75;if(!LF)return;
  if(w.qk){LF.visible=BT.visible=false;return}if(far){LF.visible=BT.visible=false;return}
  for(const o of lv){if(o.m===0){if(hd<0||hd<o.s-(o.top?.5:-.05))continue;const p=at(W,o.s),b=at(W,o.s+.3),l=Math.hypot(b[0]-p[0],b[1]-p[1])||1;
     if(o.top){o.m=2;o.v.set((b[0]-p[0])/l*(2.6+2.4*rnd()),1.5+1.9*rnd(),-(b[1]-p[1])/l*2+(rnd()-.5)*1.4);o.w.set(rnd()-.5,rnd()-.5,rnd()-.5).multiplyScalar(17)}else{o.m=1;o.w.set(0,(rnd()-.5)*6,0)}}
   if(o.m===1)ride(o,dt,hd);else if(o.m===2)soar(o,dt,hd);
   else if(o.m===4){o.t+=dt;o.p.x+=dt*1.5;o.p.y-=dt*.12;if(o.t>2)o.m=5}}
  put(LF,lv,o=>o.m===5?0:o.L*(o.m===4?1-o.t/2:1));
  if(!w.on||w.t>24){BT.visible=false;return}
  bt.forEach((o,i)=>{if(!o.m){if(w.t<.35+i*.13)return;const p=at(W,1.0+i*.75);o.m=1;o.p.set(p[0],p[2]-.55,-(p[1]+(i%2?-.75:.75)));o.v.set(1.2,2.2,0);if(!i)act.sfx('butterfly',{pos:o.p.clone(),gain:.5})}
   o.s=Math.min(1,o.s+dt*4);const h=wh.hit;if(h<0){const p=at(W,Math.min(DW,hd+2.4+i*.62));tmp.set(p[0]+(hd>DW?1:0),p[2]+.55+.35*Math.sin(T*2.1+i*2),-p[1]+.55*Math.sin(T*1.7+i*1.9))}else{const a=T*1.5+i*.9,r_=1.3+.35*i*.5+h*.22;tmp.set(367+Math.cos(a)*r_,14.6+.28*i+h*.34,-53.3+Math.sin(a)*r_)}
   o.jt-=dt;if(o.jt<0){o.jt=.16+.3*rnd();o.j.set(rnd()-.5,rnd()-.42,rnd()-.5).multiplyScalar(2.6)}tm2.copy(tmp).sub(o.p);const l=tm2.length(),m=h<0?5.6:2.2;tm2.multiplyScalar(Math.min(m,l*2.6)/Math.max(l,.05)).add(o.j);o.v.lerp(tm2,1-Math.exp(-dt*4.5));o.p.addScaledVector(o.v,dt);
   o.ph+=dt*(h<0?11:8.6)*6.283;const c=Math.cos(o.ph);o.p.y+=Math.sin(o.ph)*.4*dt;o.f=.42+.98*c;const y=Math.atan2(o.v.x,o.v.z);o.yaw+=((y-o.yaw+9.42478)%6.28318-Math.PI)*(1-Math.exp(-dt*7));eu.set(-.25-.1*c,o.yaw,.25*Math.sin(T*3+i));(o.q||=new THREE.Quaternion()).setFromEuler(eu)});
  put(BT,bt,o=>o.m?o.L*o.s*cl((24-w.t)/3):0)}
 // 물에 떠서 간다. 물머리 가까이에서는 거품에 채여 튀어 오른다
 function ride(o,dt,hd){const w=water;
    o.s+=dt*(w.vw||3.3)*(hd-o.s<.5&&hd<DW?1:o.k);const s=o.s;if(s>DW){o.m=2;o.v.set(V0*1.15,.15,(rnd()-.5)*.4);o.w.set(rnd()*8,rnd()*6,rnd()*8);o.over=1;return}
    const p=at(W,s),b=at(W,s+.3),l=Math.hypot(b[0]-p[0],b[1]-p[1])||1;o.e+=(cl(o.e,-.19,.19)*.9+.05*Math.sin(T*3+o.sd*20)-o.e)*dt*3;o.p.set(p[0]-(b[1]-p[1])/l*o.e,p[2]+.055+.02*Math.sin(T*9+o.sd*30),-(p[1]+(b[0]-p[0])/l*o.e));o.w.y*=Math.exp(-dt*.5);eu.set(.18*Math.sin(T*7+o.sd*9),0,.18*Math.cos(T*6+o.sd*7));o.yw=(o.yw??o.sd*6)+o.w.y*dt;eu.y=o.yw;o.q.slerp(qn.setFromEuler(eu),1-Math.exp(-dt*9));
    if(hd<DW&&hd-s<1.0&&rnd()<dt*2.6){o.m=2;o.v.set((b[0]-p[0])/l*(w.vw||3.3)*1.15,1.7+1.2*rnd(),-(b[1]-p[1])/l*(w.vw||3.3)+(rnd()-.5)*.5);o.w.set(rnd()-.5,rnd()-.5,rnd()-.5).multiplyScalar(20)}}
 // 날아간다. 바람은 세 장에 한 번 묻는다
 function soar(o,dt,hd){o.t+=dt;const wd=o.wd||(o.wd=v3());if((fr_+(o.sd*64|0))%3===0||o.t<=dt*1.5)act.windAt(o.p,wd);const c=1-Math.exp(-dt*(o.over?.6:1.0)),y=1-Math.exp(-dt*1.7),fl_=Math.sin(o.t*7+o.sd*20);o.v.x+=(wd.x*1.2+(hd>0&&hd<DW?2.6:.5)-o.v.x)*c+fl_*dt*2.2;o.v.z+=(wd.z*1.2-o.v.z)*c+Math.cos(o.t*5.3+o.sd*9)*dt*2;o.v.y+=((o.over?-2.6:-1.0+.55*fl_)+wd.y-o.v.y)*y*(o.v.y>0?1.5:1);o.p.addScaledVector(o.v,dt);
    const a=o.w.length();if(a>.01)o.q.premultiply(q0.setFromAxisAngle(ax.copy(o.w).divideScalar(a),a*dt));o.w.multiplyScalar(Math.exp(-dt*.9));
    if(o.over&&!o.hit&&o.p.y<13.1){o.hit=1;o.v.set(-1.4*rnd(),1.4+1.6*rnd(),(rnd()-.5)*2.4);o.w.set(rnd()*14,rnd()*14,rnd()*14)}
    if(o.v.y<0&&!o.over&&o.p.x<LIP[0]){const i=cl(Math.round((o.p.x-W[0][0])/(LIP[0]-W[0][0])*(W.length-1)),0,W.length-1),p=W[i];if(o.p.y<p[2]+.06&&Math.abs(-o.p.z-p[1])<.27&&o.p.y>p[2]-.3){if(p[3]<hd){o.m=1;o.s=p[3];o.e=-o.p.z-p[1]}}}
    if(o.v.y<0){if((o.ft=(o.ft??o.sd*.15)-dt)<0){o.ft=.15;o.fl=act.floor(o.p.x,o.p.z,o.p.y+.3)}const f=o.fl;if(f!=null&&o.p.y<f+.02&&o.p.y>f-.6){o.p.y=f+.014;o.m=3;eu.set((rnd()-.5)*.3,rnd()*6.28,(rnd()-.5)*.3);o.q.setFromEuler(eu)}else if(o.p.y<9.05)o.m=4,o.t=0}}
 function tickGate(dt){gTap+=dt;const gp=.95*sm(0,.07,gTap)*Math.exp(-Math.max(gTap-.10,0)*4.2);const w=water,near=pos.distanceTo(tmp.set(352,14,-58))<70;
  if(!w.on){const jt=Math.exp(-gTap*9)*(gTap<1?1:0);gt.value.set(w.hold*.035+(w.hold?.004*Math.sin(T*71)*w.hold:0)+.010*jt*Math.abs(Math.sin(gTap*34)),.004*Math.sin(T*59)*w.hold+.005*jt*Math.sin(gTap*80),Math.max(w.hold*.9,gp),Math.max(w.hold*.42,.42*sm(0,.16,gTap)*(gTap<1.6?1:0)));if(!act.focus||act.focus!==gateT||!act.charge)w.hold=act.damp(w.hold,0,1.7,dt)}
  else{w.t+=dt;const t=w.t;
   // 문: 걸렸다 풀렸다 하며 갈려 올라가고, 끝에서 한 번 내려앉아 물린다
   if(w.lift<.76&&t<9){const st=Math.max(0,Math.sin(t*15.5)+.35)*(t<.10?3.2:1),up=.62*st+.05;w.lift=Math.min(.76,w.lift+up*dt);if(rnd()<dt*30)mist(tmp.set(GATE[0]+(rnd()<.5?-.47:.47),14.6+rnd()*1.7,-GATE[1]),tm2.set(0,-.3,0),2,.09,.30,DUST,{spread:.2});if(w.lift>=.76){act.sfx('stone_thud',{pos:gateT.pos,gain:.8});act.shake(.3);act.buzz(30);w.end=t;mist(tmp.set(GATE[0],16.38,-GATE[1]),tm2.set(0,.1,0),22,.18,.24,DUST,{spread:.55,jitter:.45})}}
   const e=w.end!==undefined?t-w.end:9;gt.value.set(w.lift-.022*(1-Math.exp(-e*22))*(w.end!==undefined?1:0),w.lift<.76?.006*Math.sin(t*64):0,(t<90?1:.0)*(.9*Math.exp(-Math.max(t-1.5,0)*.45)),.42);
   w.open=cl(w.lift/.5);const o=w.open;
   // 물머리: 문이 열린 만큼 밀려 나와 비탈에서 속도를 얻고 마당에서 느려진다
   if(t>.12){const go=(L,s,v,to,D)=>{v+=(to-v)*(1-Math.exp(-dt*(v<to?3.2:1.1)));return[s+v*dt*(1+.10*Math.sin(t*5.1+s)+.06*Math.sin(t*13)),v]};if(w.w<0||w.w===0&&w.vw===0){w.w=.02;w.s=.02;w.vw=4.6;w.vs=3.6}
    if(w.w<60)[w.w,w.vw]=go(W,w.w,w.vw,w.w<4?3.3:4.3);if(w.s<60)[w.s,w.vs]=go(SO,w.s,w.vs,w.s<7?2.7:w.s<DS?1.7:.95);
    for(const[L,s,v,D,key]of[[W,w.w,w.vw,DW,'w'],[SO,w.s,w.vs,DS,'s']])if(s<D&&s>.3&&near){const p=at(L,s),q=at(L,s+.3),l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;if(rnd()<dt*70*Math.min(1,v/2.4)){tmp.set(p[0],p[2]+.04,-p[1]);tm2.set((q[0]-p[0])/l*v*.9,.55+.35*v*rnd(),-(q[1]-p[1])/l*v*.9);drop(tmp,tm2,7,{spread:.5,jitter:.09,size:.0036,life:.5});}
     if(key==='w'){const gl=[1.5,1.2,.8];if(rnd()<dt*34)act.fx.emit({pos:tmp.set(p[0],p[2]+.17+.16*rnd(),-p[1]),vel:tm2.set((q[0]-p[0])/l*v*.8,.9*rnd(),-(q[1]-p[1])/l*v*.8),n:2,spread:.35,kind:0,size:.0085+.0006*s,color:gl,life:.24,jitter:.16,grav:.5});
      if(w.jn<JN.length&&s>JN[w.jn]){const i=w.jn++;for(const e of[-1,1]){tmp.set(p[0]-(q[1]-p[1])/l*e*.24,p[2]+.14,-(p[1]+(q[0]-p[0])/l*e*.24));tm2.set((q[0]-p[0])/l*v*.62-(q[1]-p[1])/l*e*.8,2.5+.12*i,-(q[1]-p[1])/l*v*.62-(q[0]-p[0])/l*e*.8);const g_=1+.22*i;drop(tmp,tm2,26,{spread:.75,jitter:.10,size:.0068*g_,life:.95,...LIT});act.fx.emit({pos:tmp,vel:tm2,n:30,spread:1.0,kind:3,size:.0042*g_,color:[.42,.43,.41],alpha:.40,life:.75,jitter:.12,grav:1,drag:.7});act.fx.emit({pos:tmp,vel:tm2,n:6,spread:.8,kind:0,size:.010*g_,color:gl,life:.45,jitter:.1,grav:1,drag:.6});mist(tmp,tm2.multiplyScalar(.55),5,.24+.16*i,.17,LFOG,{spread:.45,life:1.4})}
       act.sfx('splash',{pos:v3(p[0],p[2],-p[1]),gain:.42+.08*i,pitch:.86+.06*i})}}
     if(!w['n'+key]||t-w['n'+key]>.62){w['n'+key]=t;act.sfx('water_rush',{pos:v3(p[0],p[2],-p[1]),gain:key==='w'?.7:.45,pitch:.9+.02*s})}}
    if(t<1.6&&near&&rnd()<dt*60)drop(tmp.set(GATE[0]+(rnd()-.5)*.8,14.45,-GATE[1]-.25),tm2.set((rnd()-.5)*.8,1.5*rnd()+.4,-2.6),7,{spread:.7,size:.016})}
   if(wh.hit<0&&w.w>CE){wh.hit=0;wh.tg=wh.a;wh.k=0;act.sfx('splash',{pos:v3(366,12.8,-53.3),gain:1.5});act.sfx('stone_thud',{pos:v3(366.6,12,-53.3),gain:.6,pitch:.9});act.wind(tmp.set(366.4,13,-53.3),null,.42);
     if(near){for(const[n,z,q]of[[90,.010,1.7],[60,.016,1.3]])drop(tmp.set(...HIT),tm2.set(-1.0,2.6,0),n,{spread:q,jitter:.22,size:z,life:1.1,...LIT});mist(tmp,tm2.set(-.5,1.1,0),9,.55,.16,LFOG,{spread:.8,jitter:.35,life:1.9});act.fx.emit({pos:tmp,vel:tm2.set(-.4,6.2,0),n:90,spread:1.5,kind:3,size:.0085,color:[.42,.43,.41],alpha:.40,life:1.2,jitter:.25,grav:1,drag:.5});mist(tmp.set(366.2,14.1,-53.3),tm2.set(-.2,2.3,0),16,.95,.20,LFOG,{spread:.85,jitter:.45,life:2.8,drag:1.3})}}
  }
  fr.value.set(w.on?(w.w||-9):-9,w.on?(w.s||-9):-9,w.open,w.on?cl(w.t*2.2):0);ph.value.x+=dt*2.3*w.open;ph.value.y=w.on?.28+.72*(wh.hit<0?1:Math.exp(-Math.max(wh.hit-3.5,0)*.35)):0;ph.value.z=wh.hit;
  tickWheel(dt,near);tickTrain(dt)}
 // 물레방아: 물이 날개에 싣는 힘, 축의 마찰, 관성. 처음에는 녹슨 축이 걸렸다 풀린다
 const TUG=[[0,.17,.80],[.66,.24,.88],[1.36,.34,.96],[2.05,.50,1.06]],FREE=2.75;
 function tickWheel(dt,near){let tq=0,fric=0;const w=wh;
  if(w.hit<0){// 깨우기 전: 개울이 아래를 밀지만 축이 굳어 제자리에서 조금씩 흔들린다
   const g=.021*Math.sin(T*.83)+.011*Math.sin(T*1.93+1)+.006*Math.sin(T*3.1);w.a+=(.13+g-w.a)*(1-Math.exp(-dt*3));w.cr=(w.cr||4)-dt;if(w.cr<0){w.cr=5+4*rnd();if(near)act.sfx('wheel_creak',{pos:v3(368,11.25,-53.3),gain:.22,pitch:.8})}}
  else{w.hit+=dt;const t=w.hit,full=sm(0,1.1,t),C=v3(368,11.25,-53.3);
   // 첫 물이 날개를 때릴 때마다 한 칸씩 끌려 가다 녹슨 축에 걸려 되튄다. 네 번째에 축이 풀리고, 그 기세로 빨리 돌다 제 속도로 가라앉는다
   if(t<FREE){if(w.k<TUG.length&&t>=TUG[w.k][0]){const[,da,pt]=TUG[w.k++];w.tg+=da;act.sfx('wheel_creak',{pos:C,gain:1.35,pitch:pt});if(w.k>1)act.sfx('splash',{pos:v3(...HIT),gain:.7,pitch:.9});const c=pos.distanceTo(C);if(c<30)act.shake(.24*cl(1.3-c/30));act.buzz(14);
      if(near){for(let i=0;i<9;i++){const b=2+rnd()*2.9;tmp.set(368+Math.cos(b)*2.5,11.25+Math.sin(b)*2.5,-53.3+(rnd()-.5));if(!(i%3))mist(tmp.set(...HIT),tm2.set(-.4,1.5,0),2,.55,.14,FOG,{spread:.7,jitter:.3,life:1.6});tmp.set(368+Math.cos(b)*2.5,11.25+Math.sin(b)*2.5,-53.3+(rnd()-.5));drop(tmp,tm2.set(-Math.sin(b)*1.6-.3,Math.cos(b)*1.6+.5,0),7,{spread:.55,jitter:.14,life:.9,size:.0105,...LIT})}for(const e of[-1.62,1.62])mist(tmp.set(368,11.3,-53.3+e),tm2.set(0,-.15,0),6,.14,.34,[.30,.21,.14],{spread:.3,jitter:.14,life:1.4})}}
    for(let n=Math.ceil(dt/.008),h=dt/n;n--;){w.v+=((w.tg-w.a)*150-w.v*7.5)*h;w.a+=w.v*h}if(t+dt>=FREE){w.v=1.25;act.sfx('wheel_turn',{pos:C,gain:1.1});act.sfx('wheel_creak',{pos:C,gain:.8,pitch:1.2})}}
   else{tq=.50*(1-.30*w.v);fric=.10+.55*w.v;w.v=Math.max(0,w.v+(tq-fric)/1.5*dt);const ld=Math.sin(w.a*16+1.2);w.a+=w.v*dt*(1+.20*ld+.06*Math.sin(w.a*32))}wv.value=t<FREE?0:w.v;
   const n=Math.floor(w.a/.7854);if(n!==w.sn){w.sn=n;if(near&&t>FREE+.4&&t<90)act.sfx(t<9?'wheel_creak':'wheel_turn',{pos:C,gain:t<9?.55:.35,pitch:.9+.1*rnd()});else if(near&&t>=90)act.sfx('wheel_turn',{pos:C,gain:.35,pitch:.9+.1*rnd()})}
   if(near&&t>.02){const f=cl(w.v*1.6+.25)*full;   // 날개에 부딪혀 튀는 물, 바퀴가 퍼 올려 흘리는 물, 개울에 꽂히는 물
    const sg=ph.value.y;if(rnd()<dt*(26+44*sg)){drop(tmp.set(366.15+.25*rnd(),12.95-.2*rnd(),-53.3+(rnd()-.5)*.6),tm2.set(-.3+1.1*rnd(),.7+1.1*rnd(),0),5,{spread:.85+.7*sg,jitter:.12,life:.8,size:.0085+.004*sg,...LIT})}if(rnd()<dt*(6+16*sg))mist(tmp,tm2.set(-.2,.4,0),1,.26+.3*sg,.11,FOG,{spread:.35,life:1.0,jitter:.15});
    if(rnd()<dt*40*f){const b=2.5+rnd()*1.9,r=2.45;tmp.set(368+Math.cos(b)*r,11.25+Math.sin(b)*r,-53.3+(rnd()-.5)*.95);tm2.set(-Math.sin(b)*r*w.v*.9,Math.cos(b)*r*w.v*.9,0);drop(tmp,tm2,3,{spread:.16,jitter:.08,life:.8})}
    if(rnd()<dt*26*f){drop(tmp.set(367.6+rnd()*1.4,9.0,-53.3+(rnd()-.5)*1.0),tm2.set(.9+w.v,1.3+rnd()*.9,0),3,{spread:.55,jitter:.12,life:.7});if(rnd()<.35)mist(tmp,tm2.set(.5,.5,0),1,.38,.10,FOG,{spread:.3,life:1.5,jitter:.2})}}}
  U.wheel.value=w.a}
 // ================= 2. 등대
 const LP=v3(441,28.62,-62),DOOR=v3(439.48,10.55,-64.13),L={on:0,t:0,hold:0,I:0,a:2.2,v:0,sh:0,ready:false},beamU={B:{value:new THREE.Vector4()},tilt:{value:0},fr_:{value:0}};let beam=null,srt=null;
 {const P=[],I=[],n=46;for(let b=0;b<2;b++)for(let i=0;i<=n;i++){const r=1.0+430*Math.pow(i/n,2.3);for(const e of[-1,1])P.push(e,r,b?-1:1);if(i<n){const k=(b*(n+1)+i)*2;I.push(k,k+1,k+3,k,k+3,k+2)}}
  const k=P.length/3;for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]])P.push(x,y,0);I.push(k,k+1,k+2,k,k+2,k+3);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);
  beam=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{...U,...beamU},transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,side:THREE.DoubleSide,vertexShader:`uniform vec4 B;uniform float tilt,fr_;varying vec4 T;varying vec3 P;varying float K;const vec3 L=vec3(441.,28.62,-62.);
void main(){K=position.z==0.?1.:0.;vec3 C=cameraPosition;if(position.z==0.){vec3 v=normalize(L-C),s=normalize(cross(v,vec3(0.,1.,0.))),u=cross(s,v);float fc=max(dot(normalize(-v.xz),B.xz),0.),R=mix(3.4,5.2,pow(fc,40.));P=L-v*3.6+(s*position.x+u*position.y)*R;T=vec4(position.xy,-1.,fr_+.9*pow(fc,240.)+.25*pow(fc,20.));}
 else{vec3 A=normalize(vec3(B.x*position.z,tilt,B.z*position.z));float r=position.y,w=.75+r*mix(.088,.060,(tilt-.012)/.120);vec3 q=L+A*r,s=cross(A,q-C);s/=max(length(s),1e-3);P=q+s*position.x*w;T=vec4(position.x*w,r,position.z,w);}
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
  fragmentShader:FIELD+`uniform vec4 B;uniform float tilt,time;uniform sampler2D seaT;varying vec4 T;varying vec3 P;varying float K;const vec3 L=vec3(441.,28.62,-62.);
void main(){vec3 am=vec3(1.,.60,.26);if(T.z<-.5&&K>.5){float d=length(T.xy);if(d>1.)discard;float k=1.-d;gl_FragColor=vec4(am*(k*k*k*.42+pow(k,9.)*.9)*T.w,0.);return;}
 // 눈길이 빛줄기를 가로지르는 길이만큼 밝다: 거리로 옅어지고, 비스듬히 볼수록 길게 지난다
 vec3 A=normalize(vec3(B.x*T.z,tilt,B.z*T.z)),D=P-cameraPosition;float ds=length(D);D/=ds;float ca=dot(D,A),sa=sqrt(max(1.-ca*ca,.012)),r=T.y,e=clamp(T.x/max(T.w,.01),-1.,1.);
 float ry=textureLod(seaT,vec2(e*.030+T.z*.3,atan(B.z,B.x)*.35+time*.004),3.).g*.55+textureLod(seaT,vec2(e*.075+.3,atan(B.z,B.x)*.8-time*.006),2.5).g*.45;   // 렌즈의 유리 고리가 만드는 살
 float pr=pow(1.-e*e,2.)*(.46*exp(-e*e*2.6)+.46*exp(-e*e*13.))*(.62+.8*smoothstep(.36,.62,ry)),ph=.42+1.5*pow(max(-ca,0.),5.)+.35*pow(max(ca,0.),3.);
 vec2 mq=vec2(r*.0042,e*.035+T.z*.21);float mist=textureLod(seaT,mq+time*vec2(.0021,.0008),3.5).g*.6+textureLod(seaT,mq.yx*vec2(1.6,2.3)-time*vec2(.003,.001),3.).g*.4;mist=.55+.9*smoothstep(.34,.64,mist);
 float far_=(tilt-.012)/.120;   // 먼 구역에서는 옅은 띠로만 보이게 거리 감쇠를 늦춘다
 float g=pr*ph*mist*mix(2.5/(1.+r*.024)*exp(-r*.0050),.95*exp(-r*.0022),far_)/min(sa+.12,1.)*(T.z>0.?1.:.40);g*=smoothstep(1.,3.5,r)*smoothstep(1.5,16.,ds)*(1.-smoothstep(330.,430.,r));
 g=min(g,1.1)*B.w;gl_FragColor=vec4(vec3(1.,.55,.20)*g,g*.42);}`}));
  beam.frustumCulled=false;beam.renderOrder=5;beam.layers.set(1);beam.visible=false;S.add(beam)}
 // 렌즈에서 본 거리 네 면을 한 번만 그려 돌벽과 언덕이 빛을 가리게 한다
 // 한꺼번에 하면 불이 붙는 순간에 멈칫하므로, 숨을 모으는 동안 한 프레임에 한 면씩 그려 두고 불이 붙을 때 건넨다
 let face_=0,lsc=null;const lsM=new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:`varying vec3 P;void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,fragmentShader:`varying vec3 P;void main(){gl_FragColor=vec4(distance(P,vec3(441.,28.62,-62.))/400.);}`});
 function lampFace(z){if(face_>3||!z?.group)return;const m=lsM;srt??=new THREE.WebGLRenderTarget(2048,1024,{type:THREE.HalfFloatType,format:THREE.RedFormat,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});if(!lsc||lsc.z!==z.group){lsc={s:new THREE.Scene(),z:z.group};face_=0;const top=[];z.group.traverse(o=>{if(/^r(stone|rock|ground|wood)$/.test(o.userData.mk||'')&&!/_lod$|gravel/.test(o.userData.nm||'')){const q=new THREE.Mesh(o.geometry,m);top.push(q)}});G.children.forEach(o=>o.material===stoneM&&top.push(new THREE.Mesh(o.geometry,m)));lsc.s.add(...top)}
  const c=new THREE.PerspectiveCamera(2*Math.atan(.5)*180/Math.PI,2,3.2,420),old=R.getRenderTarget(),ac=R.autoClear,cc=new THREE.Color(),ca=R.getClearAlpha();R.getClearColor(cc);R.setClearColor(0xffffff,1);R.autoClear=false;srt.scissorTest=true;c.position.copy(LP);
  {const[x,y,i,j]=[[1,0,0,0],[-1,0,1,0],[0,1,0,1],[0,-1,1,1]][face_++];srt.viewport.set(i*1024,j*512,1024,512);srt.scissor.copy(srt.viewport);c.lookAt(LP.x+x,LP.y,LP.z+y);c.updateMatrixWorld();R.setRenderTarget(srt);R.clear();R.render(lsc.s,c)}
  R.setRenderTarget(old);R.autoClear=ac;R.setClearColor(cc,ca)}
 function lampShadow(z){if(!z?.group)return;while(face_<4)lampFace(z);lsc=null;U.lmpS.value=srt.texture}
 const face=v3();const lightT=act.target({id:'light',zone:'ruins',big:true,r:36,hold:2.6,label:'Breathe',can:()=>Math.hypot(pos.x-LP.x,pos.z-LP.z)<30,
  pos(){// 탑 어디를 보든 집힌다: 눈길과 탑의 가운데 선이 가장 가까운 높이
   const h=Math.hypot(LP.x-act.eye.x,LP.z-act.eye.z),d=Math.max(Math.hypot(act.dir.x,act.dir.z),.05),y=cl(act.eye.y+act.dir.y/d*(h-2.4),11,29);return face.set(LP.x-(LP.x-act.eye.x)/h*2.4*cl((29-y)/3),y,LP.z-(LP.z-act.eye.z)/h*2.4*cl((29-y)/3))},
  holding(k,dt){L.hold=k;if(!act.shot&&k>.1)lampFace(zone);   // 숨이 탑을 감고 올라가 심지에 모인다
   if(rnd()<dt*46){const h=cl(k*1.15-rnd()*.35),a=h*9+T*2.2+rnd()*.5,r=2.95-1.25*h;act.fx.emit({pos:tmp.set(LP.x+Math.cos(a)*r,10.4+h*18,LP.z+Math.sin(a)*r),vel:tm2.set(-Math.sin(a)*1.6,3.2,Math.cos(a)*1.6),n:2,spread:.18,kind:0,size:.055,color:[.7,.8,.85],life:1.1,jitter:.12});mist(tmp,tm2.multiplyScalar(.8),1,.50,.06,[.42,.45,.48],{spread:.12,life:1.2})}
   if(k>.5&&rnd()<dt*24*k)act.fx.emit({pos:tmp.copy(LP),vel:tm2.set(0,.5,0),n:1,spread:.7,kind:3,size:.02,color:[1,.56,.22],life:.6,jitter:.3})},
  nudge(){lTap=0},touch(){lightTap()},letgo(k){if(k<.2)lightTap()},wake(q){L.on=1;L.t=q?99:0;if(q){L.I=1;L.v=.40;if(zone)lampShadow(zone);return}lampShadow(zone);act.sfx('lighthouse_wake',{pos:LP.clone()});act.sfx('lamp_light',{pos:LP.clone(),gain:.8});act.shake(.6);act.fov(8);act.slow(.35,.25);act.buzz([40,60,120]);
   act.fx.emit({pos:LP,vel:tm2.set(0,1.2,0),n:70,spread:2.6,kind:3,size:.05,color:[1.6,.9,.35],life:1.3,jitter:.4});act.after(3.6,()=>act.emit('final',{pos:LP.clone()}))}});
 function tickLight(dt){if(L.on){L.t+=dt;const t=L.t,m=L.t<2.2;
   L.I=t>90?1:cl(.34*sm(0,.10,t)+.30*Math.exp(-(((t-.14)/.15)**2))+.66*sm(1.3,2.9,t));
   // 굳은 축이 끊기며 돌다가 제 속도를 얻는다. 한 바퀴 16초
   const to=t<.5?0:t<3.1?((t*1.75)%1<.38?1.35:.0):.393;L.v+=(to-L.v)*(1-Math.exp(-dt*(t<3.1?14:.9)));L.a+=L.v*dt;if(t<3.1&&t>.5){const n=Math.floor(t*1.75);if(n!==L.n){L.n=n;act.sfx('stone_grind',{pos:LP.clone(),gain:.4,pitch:1.3});act.shake(.10)}}
   L.bt=(L.bt??3)-dt;if(L.bt<0){L.bt=8;if(act.cur==='ruins')act.sfx('beam',{pos:LP.clone(),gain:.4})}}
  else{if(act.focus!==lightT||!act.charge)L.hold=act.damp(L.hold,0,1.6,dt);lTap+=dt;L.I=L.hold*L.hold*.24*(.8+.2*Math.sin(T*23))+(lTap<4?.20*sm(0,.12,lTap)*Math.exp(-lTap*1.5)*(.72+.28*Math.cos(lTap*19)):0)}
  U.lamp.value=L.I;const br=L.on?.94+.06*Math.sin(T*1.571):1,far=sm(120,230,Math.hypot(act.eye.x-LP.x,act.eye.z-LP.z)),B=L.on?sm(.34,1,L.I)*br:0,cur=act.cur;U.lmp.value.set(Math.cos(L.a),L.I*(.93+.07*Math.sin(T*9+Math.sin(T*3.7)*2)),Math.sin(L.a),B*1.0);
  beamU.B.value.set(Math.cos(L.a),0,Math.sin(L.a),B*(cur==='forest'||cur==='gorge'?.8:1)*1);beamU.fr_.value=L.I*.62;beamU.tilt.value=.012+.120*far;beam.visible=L.I>.004&&cur!=='cistern'&&!(cur==='ice'&&act.eye.x<55)}
 // ================= 3. 물가: 파도(sea.js 의 SWASH 와 같은 식), 발자국, 튀는 물, 바다로 보낸 숨
 const M=U.seaM?.value,mp=M?.image?.data?{d:M.image.data,w:M.image.width,h:M.image.height}:null,hf=THREE.DataUtils.fromHalfFloat,m4=[0,0,0,0];
 const seaAt=(x,z)=>{const u=cl((cl(x,384,480)-384)/.4,0,mp.w-1.01),v=cl((cl(-z,-10,170)+10)/.4,0,mp.h-1.01),i=u|0,j=v|0,a=u-i,b=v-j;for(let c=0;c<4;c++){const q=(p,r)=>hf(mp.d[((j+r)*mp.w+i+p)*4+c]);m4[c]=(q(0,0)*(1-a)+q(1,0)*a)*(1-b)+(q(0,1)*(1-a)+q(1,1)*a)*b}return m4};
 const swash=(x,z,t)=>{const m=seaAt(x,z),f=(t-m[1])/6.5+.10*Math.sin(x*.031+z*.047)+.055*Math.sin(z*.113-x*.041+1.3),n=Math.floor(f),l=.05*Math.sin(z*.9+x*.5+n)+.03*Math.sin(z*2.1-x*1.3+n*3);let r=-1;for(let i=0;i<3;i++){const k=n-i,a=f-k,vr=.9+.2*Math.sin(z*.071+x*.023+k*2.4)+.15*Math.sin(z*.163-x*.05+k*4.1+.7),RR=m[2]*(.25+.85*vr)+l*Math.min(m[2]*4,1),q=Math.pow(Math.min(a/1.35,1),.72);r=Math.max(r,(RR+.14)*4*q*(1-q)-.14)}return r};   // 지금 물이 닿은 높이
 const FP=U.fpA.value,fpS=FP.map(()=>({y:0,on:0,wash:0,to:0}));let fi=0,wetB=false,fpL=false,wt=0,sp=0,runs=[];
 act.on('step',({pos:p,foot,run})=>{if(!zone||p.x<386||p.x>432||p.y>2.9)return;const v=act.vel,s=Math.hypot(v.x,v.z);if(s<.2)return;const fx=v.x/s,fz=v.z/s,o=foot?.085:-.085,x=p.x-fz*o+fx*.05,z=p.z+fx*o+fz*.05,w=Math.max(mp?swash(x,z,U.time.value):-9,p.x<424?TIDE.y:-9)-p.y;   // 파도나 물웅덩이의 깊이
  if(w>.012){act.sfx('water_step',{pos:p,gain:.5+.3*!!run});act.drop(x+fx*.25,z+fz*.25,.9);drop(tmp.set(x,p.y+w+.01,z),tm2.set(fx*(1+s*.7),.9+.5*s,fz*(1+s*.7)),run?64:36,{spread:run?1.05:.75,jitter:.07,size:.0055});return}
  act.sfx('sand_step',{pos:p,gain:.35});if(p.x>413.4&&p.x<424.2&&p.z>-97.6)return;   // 징검돌 위에는 자국이 남지 않는다
  FP[fi].set(x,z,Math.atan2(fx,fz)+(foot?-.10:.10),(foot?1:-1)*.92);Object.assign(fpS[fi],{y:p.y,on:1,wash:0,sea:0});fpS[(fi+1)%14].wash=Math.max(fpS[(fi+1)%14].wash,.35);fpS[(fi+2)%14].wash=Math.max(fpS[(fi+2)%14].wash,.15);fi=(fi+1)%14;U.fpN.value=14;fpL=true;
  if(run)act.fx.emit({pos:tmp.set(x,p.y+.02,z),vel:tm2.set(-fx*.5,.8,-fz*.5),n:8,spread:.4,kind:4,size:.008,color:[.22,.17,.11],alpha:.9})});
 act.on('gust',({o,dir,s})=>{if(!zone||!dir||!mp||o.x<392||s<.15)return;const h=Math.hypot(dir.x,dir.z);if(h<.3)return;runs.push({x:o.x,z:o.z,dx:dir.x/h,dz:dir.z/h,s,R:7+22*s,t:0,hit:0});if(runs.length>3)runs.shift()});
 function tickShore(dt){if(!mp||!zone||pos.x<378)return;const t=U.time.value;
  for(let k=0;k<4;k++){const i=(wt=(wt+1)%14),f=fpS[i];if(!f.on)continue;const cov=swash(FP[i].x,FP[i].y,t)>f.y+.004;if(cov)f.sea=1;const w0=Math.abs(FP[i].w),rt=f.sea?(cov?(w0>.50?.55:.03):.05):f.wash;if(rt){const b=Math.max(0,w0-dt*3.5*rt);   // 물에 덮인 동안 절반쯤 뭉개지고, 물이 빠지면 고인 채로 천천히 메워진다
    FP[i].w=Math.sign(FP[i].w)*b;if(Math.abs(FP[i].w)<.02){FP[i].w=0;f.on=0;if(fpL&&FP.every(p=>!p.w)){fpL=false;U.fpN.value=0}}}}   // 자국이 다 지워지면 모래의 반복문도 쉰다
  // 밀려온 물이 발에 닿는 순간
  const over=swash(pos.x,pos.z,t)-pos.y,wet=over>.015&&pos.y<2;if(wet&&!wetB){act.sfx('water_step',{pos,gain:.35});act.drop(pos.x,pos.z,.4);const m=v3(-.8,1.0,0);drop(tmp.set(pos.x,pos.y+.05,pos.z),m,34,{spread:.7,jitter:.10,size:.0055})}wetB=wet;if(wet&&rnd()<dt*5)act.drop(pos.x+(rnd()-.5)*.3,pos.z+(rnd()-.5)*.3,.16);
  // 바다로 보낸 숨: 파면이 물 위를 달리며 마루의 물을 떼어 간다
  for(let i=runs.length;i--;){const r=runs[i];r.t+=dt;const d=r.R*.97*(1-Math.exp(-r.t/1.1));if(r.t>2.6){runs.splice(i,1);continue}const n=Math.ceil(dt*60*r.s);for(let k=0;k<n;k++){const a=(rnd()-.5)*(.5+d*.45),x=r.x+r.dx*d-r.dz*a,z=r.z+r.dz*d+r.dx*a,m=seaAt(x,z);if(x<384||m[0]>swash(x,z,t))continue;const y=Math.max(m[0],0)+.05,pw=r.s*(1-d/r.R)*9+1.5;
    if(!r.hit){r.hit=1;act.sfx('splash',{pos:v3(x,y,z),gain:.35+.5*r.s})}
    const up=.5+1.5*r.s*rnd(),q=.7+.6*rnd();   // 마루에서 뜯긴 물은 바람 쪽으로 길게 찢긴 가루 줄이 된다. 끝으로 갈수록 가늘고 빠르다
    for(let j=0;j<5;j++){const e=j*.16*q,g=.75+.14*j;tm2.set(r.dx*pw*g,up*(1-.12*j),r.dz*pw*g);if(j===2&&rnd()<.5)mist(tmp.set(x,y+.34,z),tm2,1,.26,.10,FOG,{spread:.25,jitter:.12,life:.8,drag:1.2,grav:.02});act.fx.emit({pos:tmp.set(x+r.dx*e,y+.03*j*up,z+r.dz*e),vel:tm2,n:9-j,spread:.22+.09*j,jitter:.05+.025*j,kind:3,size:.0105-.0011*j,alpha:.26,color:[.25,.25,.24],life:.70,drag:1.0,grav:.5})}}
   if(rnd()<dt*7){const a=(rnd()-.5)*(.5+d*.4);act.drop(r.x+r.dx*d-r.dz*a,r.z+r.dz*d+r.dx*a,.7*r.s)}}}
 // ================= 4. 등잔
 const Lq=U.lq.value,fl={value:LAMPS.map(()=>new THREE.Vector4())},lm=LAMPS.map(([x,y,z],i)=>{const p=v3(x,z+.135,-y+.13),o={p,on:0,t:0,h:0,lx:act.spring(70,7),lz:act.spring(70,7),sp:act.spring(90,9),seed:i*3.7+1};
  o.g=act.target({id:'lamp'+(i+1),zone:'ruins',pos:p,r:4.8,hold:.8,label:'Carry the flame',holding(k,dt){o.h=k;   // 손끝에서 불티가 심지로 옮겨 간다
    if(rnd()<dt*40){tmp.copy(act.eye).addScaledVector(act.dir,.85);tmp.y-=.20;tm2.copy(p).sub(tmp);act.fx.emit({pos:tmp,vel:tm2.multiplyScalar(2.6),n:1,spread:.12,kind:0,size:.0055,color:[1.4,.75,.28],life:.40,jitter:.035,drag:.1,grav:0})}},nudge(){o.tp=1;act.fx.emit({pos:o.p,vel:tm2.set(0,.8,0),n:3,spread:.10,kind:3,size:.009,color:[1.7,.85,.3],life:.8,jitter:.01,drag:.9,grav:.2})},touch(){lampTap(o)},letgo(k){if(k<.3)lampTap(o)},
   wake(q){o.on=1;o.t=q?99:0;o.sp.to=1;if(q){o.sp.x=1;return}o.sp.v=9;act.sfx('lamp_light',{pos:p});act.buzz([8]);act.fx.emit({pos:p,vel:tm2.set(0,.9,0),n:14,spread:.5,kind:3,size:.008,color:[1.5,.8,.3],life:.6})}});act.target({id:'lamp'+(i+1)+'_again',zone:'ruins',pos:p,r:3.2,label:'Touch',can:()=>o.on===1,touch(){poke(o)}});return o});
 // 짧은 손: 켜진 불은 손바람에 움츠렸다 되돌아온다
 function poke(o){act.sfx('lamp_light',{pos:o.p,gain:.45,pitch:1.33});act.buzz(8);act.fx.emit({pos:o.p,vel:tm2.set(0,.7,0),n:6,spread:.28,kind:3,size:.006,color:[1.5,.8,.3],life:.5});tmp.copy(o.p).sub(act.eye).setY(0).normalize();o.lx.v+=tmp.x*26;o.lz.v+=tmp.z*26;o.sp.v-=6}
 {const P=[],C=[],I=[];lm.forEach((o,i)=>{for(let k=0;k<3;k++){const b=P.length/3;for(const[x,y]of k===0?[[-1,0],[1,0],[-1,.33],[1,.33],[-1,.66],[1,.66],[-1,1],[1,1]]:[[-1,-1],[1,-1],[-1,1],[1,1]]){P.push(o.p.x,o.p.y,o.p.z);C.push(x,y,i,k)}for(let r=0;r<(k?1:3);r++)I.push(b+r*2,b+r*2+1,b+r*2+3,b+r*2,b+r*2+3,b+r*2+2)}});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('c',new THREE.Float32BufferAttribute(C,4));g.setIndex(I);
  const h=add(g,new THREE.ShaderMaterial({uniforms:{...U,fl},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,vertexShader:`attribute vec4 c;uniform vec4 fl[3];uniform float time;varying vec4 T;varying float S;void main(){vec4 f=fl[int(c.z+.5)];S=f.w;T=vec4(c.xy,c.w,f.z);vec3 X=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);X/=max(length(X),1e-3);vec3 P=position;
 if(c.w<.5){float y=c.y,h=.185*f.z;P+=X*c.x*.052*sqrt(max(f.z,0.))+vec3(0.,y*h/(1.+.8*length(f.xy)),0.)+vec3(f.x,0.,f.y)*y*(.35+.65*y)*.13*f.z;P.y-=.012;}
 else{vec3 Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),Xb=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),v=normalize(cameraPosition-P);float r=c.w<1.5?.36*f.z:.055;P+=vec3(f.x*.05,.075*f.z,f.y*.05)+(Xb*c.x+Y*c.y)*r+v*.10;}
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
   fragmentShader:`uniform float time;uniform sampler2D wn;varying vec4 T;varying float S;void main(){if(T.w<.01)discard;if(T.z>1.5){discard;}if(T.z>.5){float d=length(T.xy);if(d>1.)discard;float k=1.-d;gl_FragColor=vec4(vec3(1.,.50,.17)*k*k*k*.26*min(T.w,1.),0.);return;}
 // 불꽃: 아래는 좁고 푸르게 비치며, 가운데가 가장 밝고, 끝은 갈라져 흔들린다
 float y=T.y,t=time+S;vec2 n=texture2D(wn,vec2(T.x*.06+S*.13,y*.16-t*.62)).xy-.5+(texture2D(wn,vec2(T.x*.11+S*.4,y*.35-t*1.15)).xy-.5)*.6;float x=T.x+n.x*1.5*y*y;float w=.62*pow(max(sin(3.14159*pow(clamp(y,0.,1.),.62)),0.),.85)*(1.-.35*y)+.02,b=1.-abs(x)/w;b-=smoothstep(.62,1.,y+n.y*.5)*.9;if(b<=0.)discard;
 float e=smoothstep(0.,.38,b),core=smoothstep(.18,.85,b)*smoothstep(.98,.45,y);vec3 c=mix(vec3(1.0,.26,.045),vec3(1.,.62,.24),core)*(.55+2.5*core);c=mix(c,vec3(.10,.16,.34)*.8,smoothstep(.20,.02,y)*.75);float dk=exp(-pow(T.x/.16,2.))*smoothstep(.24,.10,y);c*=1.-.55*dk;gl_FragColor=vec4(c*e,e*.55);}`}),{order:7});h.layers.enable(2);lm.mesh=h}
 function tickLamps(dt){let n=0;lm.forEach((o,i)=>{
   // 자동 둘러보기: 지나가면 저절로 붙고, 둘러보기가 끝나면 식은 채로 돌아온다(기억하지 않음)
   if(act.tour){if(!o.on&&o.p.distanceTo(act.eye)<8){o.on=2;o.t=0;o.sp.x=0;o.sp.v=9;o.sp.to=1}}else if(o.on===2&&!o.g.done)o.on=0;
   if(!o.on){o.tp=(o.tp||0)>.02?o.tp*Math.exp(-dt*3.4):0;if(!(act.focus===o.g&&act.charge))o.h=o.h>.01?o.h*Math.exp(-dt*2):0;const u=Math.max(o.h,o.tp*.9);fl.value[i].set(0,0,Math.max(u*.22,o.tp*.42),o.seed);Lq[i].set(o.p.x,o.p.y+.08,o.p.z,.012*u);if(Lq[i].w)n=3;return}n=3;o.t+=dt;act.windAt(o.p,tmp);const t=T+o.seed,q=.10;
   o.lx.to=cl(tmp.x*1.5,-2.4,2.4)+.16*Math.sin(t*1.7)+.09*Math.sin(t*5.3);o.lz.to=cl(tmp.z*1.5,-2.4,2.4)+.14*Math.sin(t*2.1+2)+.08*Math.sin(t*6.1);o.lx.step(dt);o.lz.step(dt);const g=Math.min(1,Math.hypot(o.lx.x,o.lz.x)/2.4);o.sp.to=1-.42*g;const h=Math.max(.34,o.sp.step(dt)),fk=1+.05*Math.sin(t*11.3)+.04*Math.sin(t*17.9+1)+.03*Math.sin(t*1.571);
   const fu=1+(o.t<9?(act.calm?.8:2.0)*sm(0,.18,o.t)*Math.exp(-o.t*.75):0);fl.value[i].set(o.lx.x,o.lz.x,cl(h,0,1.7)*fu,o.seed);const b=sm(0,1.4,o.t);   // fu: 옮겨붙는 순간 불꽃이 크게 일었다 가라앉는다
   Lq[i].set(o.p.x+o.lx.x*.05,o.p.y+.10*h,o.p.z+o.lz.x*.05,(.045+.115*b)*h*fk*fu)});
  // 켜진 등대의 문간: 숨이 들어간 자리에 불빛이 남아 문설주와 디딤돌을 데우고, 이따금 불씨가 흘러나온다
  {const hd=L.on?0:L.hold,d=L.on||hd>.01?Math.hypot(act.eye.x-DOOR.x,act.eye.z-DOOR.z):99;if(d<46){n=4;const a=L.t,w=(L.on?sm(0,.5,a)*(.34+.5*Math.exp(-Math.max(a-1,0)*.5)):.72*hd*Math.sqrt(hd))*(.86+.10*Math.sin(T*1.571)+.04*Math.sin(T*9.3)+.03*Math.sin(T*14.1+1));Lq[3].set(DOOR.x,DOOR.y+.05*Math.sin(T*2.1),DOOR.z,w);
   if(d<26&&rnd()<dt*(act.calm?1.2:3+16*hd))act.fx.emit({pos:tmp.copy(DOOR),vel:tm2.set(-.35,.34+1.3*hd,-.5),n:1,spread:.22,jitter:.22,kind:0,size:.010+.0016*d,life:3,drag:.5,grav:-.02,color:[1.7,.85,.30]})}else Lq[3].w=0}
  U.lqN.value=zone?n:0;lm.mesh.visible=n>0}
 let warmed=false;
 return{zones:null,wheel:true,open(k,z){if(k!=='ruins')return;zone=z;if(!made)build(z);else{for(const m of[stoneM,waterM,flyM])for(const q in z.fx.uniforms)if(m.uniforms[q])m.uniforms[q]=z.fx.uniforms[q]}act.warm('ruins',G);if(!warmed){warmed=true;act.warm(null,beam);if(!srt){const o=R.getRenderTarget(),r=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,format:THREE.RedFormat});R.setRenderTarget(r);R.compile(new THREE.Mesh(beam.geometry,lsM),act.cam);R.setRenderTarget(o);r.dispose()}}if(L.on)act.after(.3,()=>lampShadow(z))},close(k){if(k==='ruins'){zone=null;lsc=null}},
  tick(dt,t){T=t;tickGate(dt);tickLight(dt);if(zone){tickShore(dt);tickLamps(dt)}else U.lqN.value=0},dbg:{water,wh,L,runs,swash,FP,TIDE}}}
