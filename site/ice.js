// 얼음동굴과 온천 단구의 재질: 빛을 머금은 얼음, 둘레가 비치는 물기, 석회 단구, 온천 못, 김, 빛줄기. real.js 가 부른다
import * as THREE from 'three';
import {FIELD,PAL} from './act/field.js';
// 갇힌 나무에 덧붙이는 가지와 뿌리(three 좌표, 처음 굵기, 끝 굵기). 길에서 6 m 앞에 서면 옛 줄기는 벽 모퉁이에 가려 밑동만 보이므로, 이쪽 벽 속에 밑동에서 갈라진 다른 줄기를 세워 나무로 읽히게 한다
// 마지막 수는 밑동에서 그 가지까지의 길이로, 깨울 때 빛이 이 차례로 오른다
const LIMB=[[29.05,68.85,-86.78,.21,28.72,70.35,-86.60,.150,0],[28.72,70.35,-86.60,.145,28.05,71.25,-86.80,.095,1.5],[28.05,71.25,-86.80,.095,27.85,72.25,-86.75,.040,2.6],
 [28.66,70.30,-86.62,.090,27.55,71.00,-86.50,.048,1.5],[27.55,71.00,-86.50,.046,27.12,71.70,-86.35,.016,2.8],[28.36,70.82,-86.72,.065,28.52,72.00,-87.08,.022,2.1],[29.00,68.90,-86.80,.13,28.02,69.12,-86.28,.040,.2]];
export function iceMats({H,U,COM,TRI,VS,IR,SKYFULL,env,G,V3}){
 const pr=H.probes,N=pr.length,tr=[...(H.trunk||[]),...(H.trunk?.length?LIMB:[])].map(q=>[q.slice(0,4),q.slice(4,8),q[8]]),own=[];U.env={value:env};
 // 손이 바꾸는 값(act/ice.js 가 채운다). 모두 0이면 아래 식은 처음 그림과 같다
 const NC=6,NF=9,NR=5,V4=(...v)=>new THREE.Vector4(...v),A4=()=>({value:Array.from({length:NC},()=>V4(0,-99,0,0))});
 Object.assign(U,{crk:{value:null},crh:{value:null},crn:{value:0},crA:A4(),crN:A4(),crT:A4(),crB:A4(),tkU:{value:V4(0,-1,-1,0)},tkW:{value:V4(0,0,0,0)},frA:{value:Array.from({length:NR},()=>V4(0,-99,0,1))},frT:{value:Array.from({length:NR},()=>V4(0,0,0,0))},frn:{value:0},fern:{value:null}});
 const LIVE=`vec3(${PAL.live})`.replace(/(\D)(\d+)(?=[,)])(?!\.)/g,'$1$2');
 // 갈라짐: crk = 면마다 꺾인 선의 마디 32개, crh = 면의 자리와 기울기(act/ice.js 의 sheets 가 채운다)
 const CRACK=`uniform highp sampler2D crk,crh;uniform vec4 crA[${NC}],crN[${NC}],crT[${NC}],crB[${NC}];uniform int crn,frn;uniform vec4 tkU,tkW,frA[${NR}],frT[${NR}];uniform sampler2D fern;
// 금 하나는 면 ${NF}장이다. 면은 벽에서 꺾인 선(crk 의 마디 높이)으로 시작해 얼음 속으로 비스듬히 휘어 들어간다. 첫 장이 줄기이고 나머지는 거기서 갈라진다
// crh 한 줄: (뿌리 xy, 방향 xy) (뒤 길이, 앞 길이, 기울기, 깊이) (닿는 때, 빠르기, 씨앗, 세기) (휨, 줄기의 어느 쪽, 0, 0)
float cf(float a,int q,vec4 h){return textureLod(crk,vec2(clamp((a+h.x)/(h.x+h.y),0.,1.)*.96875+.015625,(float(q)+.5)/${NC*NF}.),0.).r;}
vec3 cl3(vec3 v,vec2 d){return vec3(dot(v.xy,d),dot(v.xy,vec2(-d.y,d.x)),v.z);}
// rgb 빛, a 는 금이 뒤를 가리는 정도
vec4 cracks(vec3 P,vec3 n,vec3 V,vec3 r,vec3 dx,vec3 dy,float dist,vec3 amb,float in_){vec3 o=vec3(0.);float cov=0.;for(int i=0;i<${NC};i++){if(i>=crn)break;vec3 e=P-crA[i].xyz;float R=crA[i].w,rr=length(e);vec4 T=crT[i],B=crB[i];
 float rg=rr-T.w;o+=${LIVE}*exp(-rg*rg*5.)*exp(-T.w*.55)*in_*T.x*.22*step(.01,T.w);if(rr>R*1.2||B.x<.004)continue;float fac=smoothstep(R*.21+.10,R*.10+.05,abs(dot(e,crN[i].xyz)))*smoothstep(.28,.58,dot(crN[i].xyz,n));if(fac<.01)continue;
 vec3 cn_=crN[i].xyz,t=normalize(cross(cn_,abs(cn_.y)<.8?vec3(0.,1.,0.):vec3(1.,0.,0.))),b=cross(cn_,t);mat3 M=mat3(t,b,-cn_);vec3 p0=e*M,rl=r*M,xl=dx*M,yl=dy*M,nl=n*M;float rn_=max(-dot(r,n),.25),tr=1.,Fm=0.,wm=1.,pw=dist*.0012;vec4 m0,m1,m3;vec3 sh=vec3(0.);float lnT=0.,tip=0.;
 for(int j=0;j<${NF};j++){int q=i*${NF}+j;vec4 h1=texelFetch(crh,ivec2(1,q),0);if(h1.y<=0.)continue;vec4 h0=texelFetch(crh,ivec2(0,q),0),h2=texelFetch(crh,ivec2(2,q),0),h3=texelFetch(crh,ivec2(3,q),0);
  vec3 p=cl3(vec3(p0.xy-h0.xy,p0.z),h0.zw),d=cl3(rl,h0.zw);float f0=cf(p.x,q,h1),fp=(cf(p.x+.02,q,h1)-cf(p.x-.02,q,h1))*25.,F=p.y-f0-(h1.z+h3.x*p.z)*p.z;vec3 g=vec3(-fp,1.,-h1.z-2.*h3.x*p.z);
  float fw=max(abs(dot(g,cl3(xl,h0.zw)))+abs(dot(g,cl3(yl,h0.zw))),1e-5),sd_=1.;if(j==0){Fm=F;wm=fw;m0=h0;m1=h1;m3=h3;}else sd_=h3.y==0.?1.:smoothstep(-.6,.6,h3.y*Fm/wm);
  // 벽에 드러난 선: 화면에서 한두 픽셀
  float ql=p.x>0.?p.x/h1.y:-p.x/h1.x,px=abs(F)/fw,ar=h2.x+abs(p.x)*h2.y,hw=.22+.0005/fw;if(ql<1.&&px<9.){float tp=1.-ql*ql,k_=sd_*h2.w*tp;lnT=max(lnT,smoothstep(hw+.70,hw-.25,px)*smoothstep(0.,.02,T.x-ar)*k_*(.45+.55*smoothstep(.35,.62,textureLod(wn,vec2(p.x*.7+h2.z,h2.z),1.5).b)));float z_=(T.x-ar)/.03;tip+=exp(-z_*z_)*exp(-px*px*.10)*k_*step(ar,1.1);}
  // 얼음 속의 면: 꺾인 눈길이 만나는 곳
  float dn=d.y-h1.z*d.z;float gz_=smoothstep(.10,.30,abs(dn));if(gz_<=0.)continue;float s=-F/dn,s0=s;for(int k=0;k<4;k++){float z=p.z+d.z*s;s0=s;s=(cf(p.x+d.x*s,q,h1)+h1.z*p.z+h3.x*z*z-p.y)/dn;}gz_*=smoothstep(.03,.006,abs(s-s0));if(s<=0.||s>1.7||gz_<=0.)continue;   // 눈길이 면과 나란해 교점이 흔들리는 곳은 그리지 않는다
  vec3 c=p+d*s;float qa=c.x>0.?c.x/h1.y:-c.x/h1.x;if(qa>=1.)continue;float dp=s*rn_,ns=.5+.28*sin(c.x*5.1/R*1.5+h2.z*40.)+.22*sin(c.x*11.7/R*1.5+h2.z*90.),dm=h1.w*sqrt(1.-qa*qa)*(.50+.75*ns);if(dp>dm)continue;
  if(h3.y!=0.){vec3 u=cl3(vec3(p0.xy+rl.xy*s-m0.xy,p0.z+rl.z*s),m0.zw);if(h3.y*(u.y-cf(u.x,i*${NF},m1)-(m1.z+m3.x*u.z)*u.z)<0.)continue;}
  float on=smoothstep(0.,.07,T.x-h2.x-abs(c.x)*h2.y-.20*dp/h1.w);if(on<=0.)continue;
  // 조개껍질 결: 갈라짐이 시작된 자리를 둘러싼 둥근 물결
  vec2 rv=vec2(c.x,dp*1.25)+vec2(.02,.06);float ro=length(rv),fa=(textureLod(wn,vec2(c.x*.55+h2.z,dp*.55),2.5).b-.5),wv=sin(ro*(95.+30.*h2.z)+fa*9.)*smoothstep(.030,.006,pw)*smoothstep(.0,.12,ro),fs=(cf(c.x+.03,q,h1)-cf(c.x-.03,q,h1))*16.7;
  vec3 N=vec3(-fs,1.,-h1.z-2.*h3.x*c.z);N=normalize(N);N+=vec3(rv.x,0.,rv.y)/ro*(wv*.045+fa*.42);N=normalize(N);float ci=abs(dot(N,normalize(d))),fr=.05+.95*smoothstep(.74,.40,ci);   // 얼음과 틈의 전반사
  vec3 Rl=reflect(normalize(d),N);vec2 rw=Rl.x*h0.zw+Rl.y*vec2(-h0.w,h0.z);vec3 Rw=M*vec3(rw,Rl.z),ab=exp(-s*vec3(.95,.30,.18)*1.5);
  float gl=pow(max(dot(Rw,vec3(.50,.84,.21)),0.),5.),edge=smoothstep(dm,dm*.35,dp),rim=exp(-pow((dp-dm+.003+pw*1.6)/(.0015+pw*.8),2.)),al_=on*gz_*h2.w*smoothstep(.022,.008,pw)*min(.34,(.02+fr*(.22+.05*wv))*(.10+.90*edge)*smoothstep(-.35,.30,fa+.07*wv+.12)+rim*(.03+.14*fr));
  sh+=tr*al_*ab*((envI(P,Rw)*1.5+amb*(.25+2.6*gl))*vec3(.92,1.,1.03)*(1.+1.3*T.y)+vec3(.55,.72,.78)*T.y*.35+${LIVE}*T.z*.30);tr*=1.-al_;
 }
 o+=(sh+lnT*(amb*(.75+.6*T.y)+vec3(.90,1.0,1.04)*T.y*1.5+vec3(.05,.10,.12)+${LIVE}*T.z*.50)*min(1.,.45+4./dist))*B.x*fac+tip*fac*vec3(.75,1.25,1.3)*B.z*.55+vec3(.25,.55,.62)*T.y*.10*exp(-rr*rr/(R*R)*14.)*in_;cov=max(cov,(1.-tr*(1.-.6*lnT))*B.x*fac);}
 return vec4(o,cov);}
float sgd(vec3 p,vec3 a,vec3 b){vec3 e=b-a;return length(p-a-e*clamp(dot(p-a,e)/dot(e,e),0.,1.));}
`;
 // 굴 안 일곱 자리에서 미리 그린 둘레 그림. 보는 자리 양쪽의 두 장을 섞는다
 const ENV=`uniform sampler2D env;const vec3 PB[${N}]=vec3[${N}](${pr.map(p=>`vec3(${p.map(v=>v.toFixed(2)).join()})`).join()});
vec3 env1(int i,vec3 P,vec3 R){vec3 d=normalize(P+R*3.6-PB[i]);vec2 u=vec2(atan(d.x,-d.z)*.15915494+.5,asin(clamp(d.y,-.999,.999))*.31830989+.5);u.y=clamp(u.y,.006,.994);u.x=clamp(u.x,.003,.997);vec3 c=textureLod(env,vec2(u.x,1.-(float(i)+1.-u.y)/${N}.),0.).rgb;return c*c*c*4.;}
vec3 envI(vec3 P,vec3 R){int i=0;for(int k=1;k<${N}-1;k++)if(P.x>PB[k].x)i=k;float t=smoothstep(PB[i].x,PB[i+1].x,P.x);return mix(env1(i,P,R),env1(i+1,P,R),t);}
`;
 const F3=v=>`vec3(${v.slice(0,3).map(x=>x.toFixed(3)).join()})`;
 const tc=tr.length?[0,1,2].map(k=>(tr[0][0][k]+tr[0][1][k])/2):[0,-99,0];
 // 얼음 속에 갇힌 나무: 꺾여 들어간 눈길이 줄기와 가지를 만나는지 식으로 푼다
 const S0=i=>{if(!i)return 0;if(tr[i][2]!=null)return tr[i][2];const[a,b]=tr[0],p=tr[i][0],d=[0,1,2].map(k=>b[k]-a[k]),l=Math.hypot(...d);return Math.max(0,[0,1,2].reduce((s,k)=>s+(p[k]-a[k])*d[k],0)/l)};
 const TRUNK=!tr.length?'':`
float tkL=0.,tkE=1.,tkP=.01,tkR=0.;
float tkD(vec3 p){return ${tr.map(([a,b])=>`sgd(p,${F3(a)},${F3(b)})`).reduce((x,y)=>`min(${x},${y})`)};}
float cap(vec3 o,vec3 d,vec3 a,vec3 b,float r){vec3 ba=b-a,oa=o-a;float bb=dot(ba,ba),bd=dot(ba,d),bo=dot(ba,oa),A=bb-bd*bd,B=bb*dot(d,oa)-bo*bd,C=bb*dot(oa,oa)-bo*bo-r*r*bb,h=B*B-A*C;if(h<0.)return 9.;float t=(-B-sqrt(h))/A,y=bo+t*bd;if(y>0.&&y<bb)return t;vec3 oc=y<=0.?oa:o-b;B=dot(d,oc);C=dot(oc,oc)-r*r;h=B*B-C;return h>0.?-B-sqrt(h):9.;}
// 곧은 막대가 아니라 비틀리고 옹이 진 통나무. 가지는 뿌리목에서 살이 이어진다
vec3 tkQ(vec3 p){return p+vec3(sin(p.y*2.3+p.z*1.1),sin(p.x*1.9+.7),sin(p.x*2.7+p.y*1.3+2.))*.045;}
float tkS(vec3 p){vec3 q=tkQ(p);float o=9.,e,h;
${tr.map(([a,b])=>`e=0.;{vec3 A=${F3(a)},B=${F3(b)}-A;h=clamp(dot(q-A,B)/dot(B,B),0.,1.);e=length(q-A-B*h)-mix(${a[3].toFixed(3)},${b[3].toFixed(3)},h);}h=max(.09-abs(o-e),0.);o=min(o,e)-h*h*2.8;`).join('\n')}
return o+.010*sin(p.x*7.+p.y*5.)*sin(p.z*8.+p.y*6.);}
// 껍질의 높이: 엇갈려 만나는 두 갈래의 골이 비늘을 나누고, 비늘마다 높이가 다르며 가로로 끊긴다. 그 위에 섬유
vec4 tkB(float s_,float an,float S,float lp){float nw=textureLod(sn,vec2(s_*.10+.2,.31+S),2.5).z-.5,f1=an*.63662+.55*sin(s_*.85+S*3.)+1.3*nw,v1=abs(fract(f1)-.5),
  wa=nw*2.2+.35*sin(s_*2.7+S),fa=an*1.27324+s_*1.05+wa,fd=an*1.27324-s_*.85+.5-wa*.7,va=abs(fract(fa)-.5),vb=abs(fract(fd)-.5),v2=min(va,vb),
  id=floor(fa+.5)+7.*floor(fd+.5),cr=abs(fract(s_*1.55+fract(id*.618)+.10*sin(an*5.))-.5),fb=textureLod(sn,vec2(s_*.35,an*.47746),max(lp-.6,0.)).z,fc=textureLod(rn,vec2(s_*.9+.3,an*1.27324),max(lp+.6,0.)).z;
 float pl=.12*fract(id*.618+.3);return vec4((1.-exp(-v1*v1*90.))*.16+(1.-exp(-va*va*42.))*(1.-exp(-vb*vb*42.))*(.42+pl)*(.62+.38*smoothstep(.0,.06,cr))+(fb-.5)*.50+(fc-.5)*.42+.12,v1,v2,fb);}
vec4 trunk(vec3 P,vec3 d,vec3 lt){float t=9.;
${tr.map(([a,b])=>`t=min(t,cap(P,d,${F3(a)},${F3(b)},${(Math.max(a[3],b[3])+.10).toFixed(3)}));`).join('\n')}
 if(t>4.2)return vec4(0.,0.,0.,9.);t=max(t,0.);float e=1.;for(int i=0;i<16;i++){e=tkS(P+d*t);if(e<.002||t>4.2)break;t+=e*.86;}float pw=(distance(cameraPosition,P)+t)*.0012;if(e>.006+pw)return vec4(0.,0.,0.,9.);
 vec3 h=P+d*t,q=tkQ(h),A=vec3(0.),B=vec3(1.);float r=1.,S=0.,m=9.,k,o;vec2 ee=vec2(.012,-.012);vec3 n=normalize(ee.xyy*tkS(h+ee.xyy)+ee.yyx*tkS(h+ee.yyx)+ee.yxy*tkS(h+ee.yxy)+ee.xxx*tkS(h+ee.xxx));
${tr.map(([a,b],i)=>`{vec3 a_=${F3(a)},b_=${F3(b)};k=clamp(dot(q-a_,b_-a_)/dot(b_-a_,b_-a_),0.,1.);o=length(q-mix(a_,b_,k))-mix(${a[3].toFixed(3)},${b[3].toFixed(3)},k);if(o<m){m=o;A=a_;B=b_;r=mix(${a[3].toFixed(3)},${b[3].toFixed(3)},k);S=${S0(i).toFixed(3)};}}`).join('\n')}
 vec3 ax=normalize(B-A),c=q-A;float y=dot(c,ax);vec3 rd=normalize(c-ax*y),s=normalize(cross(ax,vec3(.3,.1,.9))),u=cross(ax,s),ta=s*dot(rd,u)-u*dot(rd,s);float an=atan(dot(rd,s),dot(rd,u)),nd=max(dot(n,-d),0.);
 tkP=pw/(r*max(nd,.12));tkE=smoothstep(0.,.62,nd)*smoothstep(0.,1.,r*(1.-sqrt(max(1.-nd*nd,0.)))/(pw*3.+t*.022));
 // 얼음을 지나온 만큼 결이 흐려진다
 float lp=log2(max(tkP*r*1024.,1e-3))+t*1.5,de=.050*r/.25,s_=S+max(y,0.);vec4 b0=tkB(s_,an,S,lp);vec3 of=(d+n*nd)/max(nd,.35)*(1.-b0.x)*de;an+=dot(of,ta)/r;s_+=dot(of,ax);b0=tkB(s_,an,S,lp);float hx=max(.030,tkP),hy=max(.010,pw*1.5);
 vec3 nb=normalize(n-(ta*(tkB(s_,an+hx,S,lp).x-b0.x)/(hx*r)+ax*(tkB(s_+hy,an,S,lp).x-b0.x)/hy)*de*exp(-t*.5));k=b0.w;
 if(tkU.y>0.){float v1=b0.y,v2=b0.z,nz=textureLod(rn,vec2(s_*.23-time*.012,an*.15915+.7),2.5).z,sg=smoothstep(.36,.62,nz),
  w1=1./(1./1100.+tkP*tkP*.55),w2=1./(1./520.+tkP*tkP*5.),   // 빛은 골의 바닥을 흐른다. 화면에서 한 픽셀보다 가늘어지지 않고, 넓힌 만큼 옅다
  gk=smoothstep(.30,.75,k),ri=((exp(-v1*v1*w1)*1.1*sqrt(w1/1100.)+.40*exp(-v1*v1*45.))*(.22+1.0*sg)+(exp(-v2*v2*w2)*.7*sqrt(w2/520.)+.14*exp(-v2*v2*50.))*(1.02-.98*sg))*(.35+1.25*gk),fl=.45+.75*pow(.5+.5*sin(s_*1.9-time*1.5+an*2.),3.),bt=.78+.22*sin(time*1.571);
  tkL=ri*smoothstep(0.,.6,tkU.y-s_)*(fl*bt+tkU.w*.8)*smoothstep(.10,.9,tkE)+exp(-pow((tkU.y-s_)/(tkU.y>s_?.42+.5*tkU.w:.10),2.))*(.16+1.9*ri)*tkU.w*smoothstep(.0,.8,tkE);
  // 윤곽: 뿌리에서 위로 차례로 드러나고, 지나간 뒤에도 옅게 남아 얼음 속의 것이 나무임을 보인다
  tkR=smoothstep(.62,.12,nd)*smoothstep(0.,.9,tkU.y-s_)*(.15+.05*sin(time*1.571)+.80*tkU.w*exp(-max(tkU.y-s_,0.)*.55));}
 // 빛은 위와 어귀에서 온다. 골은 어둡고 밑은 그늘진다. 나무와 얼음 사이가 뜬 자리는 은빛 공기막이다
 float H=clamp(b0.x,0.,1.),li=(.30+1.05*max(dot(nb,normalize(vec3(.42,.80,.30))),0.)+.30*max(dot(nb,-d),0.))*mix(.30,1.05,smoothstep(.05,.75,H)),fm=smoothstep(.56,.70,textureLod(rn,vec2(s_*.31+.1,an*.31831),3.).z)*smoothstep(.75,.25,nd)*smoothstep(-.2,.5,n.y);
 float rl=mix(.38,1.18,smoothstep(-.75,.75,dot(n,normalize(vec3(.42,.80,.30)))))*mix(.62,1.,smoothstep(.0,.55,nd));vec3 wd=mix(vec3(.050,.034,.022),mix(vec3(.31,.215,.13),vec3(.37,.345,.30),smoothstep(.45,.62,textureLod(rn,vec2(s_*.17+.6,an*.15915),3.).z)),smoothstep(.08,.70,H));
 return vec4(wd*li*rl*1.35+vec3(.30,.36,.38)*fm*(.4+.6*H),t);}`;
 const ice=new THREE.ShaderMaterial({uniforms:U,vertexShader:VS,fragmentShader:COM+TRI+ENV+`centroid varying vec3 P,N,I;centroid varying vec4 K;centroid varying vec2 T;uniform sampler2D rn,sn,wn;${CRACK}${TRUNK}
float lay(vec3 q,vec3 w){w=max(w-.04,0.);w/=w.x+w.y+w.z;float r=0.,l=lodP(q)+2.4;if(w.x>0.)r+=textureLod(wn,q.zy,l).b*w.x;if(w.y>0.)r+=textureLod(wn,q.xz,l).b*w.y;if(w.z>0.)r+=textureLod(wn,q.xy,l).b*w.z;return r;}   // 몫이 4 % 가 안 되는 방향은 읽지 않는다(mats.js 의 TRI 와 같은 식)
void main(){vec3 Px_=dFdx(P),Py_=dFdy(P);vec4 k=clamp(K,0.,1.);float ext=clamp(T.x/32.,0.,1.),dist=distance(cameraPosition,P),h,h2,h3;vec3 n=normalize(N+1e-5),w=pw4(abs(n));w/=w.x+w.y+w.z;vec3 V=normalize(cameraPosition-P),c3=max(I,0.),irr=c3*c3*c3*${IR};
 vec3 E=k.rgb*k.rgb*k.rgb*vec3(2.6,2.75,2.9);E/=1.+.75*E;float nr=smoothstep(9.,1.5,dist);
 vec3 d1=triN(wn,P*.36,w,h),d2=triN(wn,P*1.15+.4,w,h2),d3=triN(rn,P*.16+.7,w,h3);vec3 b=normalize(n+d1*.42*(1.-.5*ext)+d2*(.10+.22*nr)+d3*.30);
 float cn=(1.-ext);vec3 r=-V;if(cn>.01)r=refract(-V,normalize(n+(vec3(lay(P*.23,w),lay(P*.23+.4,w),lay(P*.23+.8,w))-.5)*.5),.763);
 // 얼음 속 세 겹: 뿌연 층, 금, 공기 방울, 화산재 띠
 vec3 q1=P+r*.10,q2=P+r*.38,q3=P+r*1.0;float m1=lay(q1*.55,w),m2=lay(q2*.31+.3,w),m3=.5;if(cn>.01||lN>0||crn>0)m3=lay(q3*.17+.6,w);float milk=m1*.25+m2*.35+m3*.55;
 float ck=0.;{float a=dot(q2,vec3(.27,.46,.19))+(m2-.5)*.20,c=dot(q3,vec3(-.21,.23,.33))+(m3-.5)*.24,e=dot(q1,vec3(.52,-.31,.44))+(m1-.5)*.12;ck=smoothstep(.016,.0,abs(fract(a)-.5))*.8+smoothstep(.013,.0,abs(fract(c)-.5))*.6+smoothstep(.010,.0,abs(fract(e)-.5))*.5*nr;ck*=smoothstep(.47,.60,m3+.25*(m2-.5));}
 float bu=0.;if(nr>.01&&cn>.01){float a=texture2D(sn,(w.x>w.z?q1.zy:q1.xy)*3.7).z,c=texture2D(sn,(w.x>w.z?q2.zy:q2.xy)*2.6+.5).z;bu=(smoothstep(.76,.86,a)*.8+smoothstep(.77,.86,c)*.5)*nr*smoothstep(.54,.70,m2);}
 float am=textureLod(wn,vec2(q2.x*.026+q2.y*.012,q2.z*.026-q2.y*.015)+.37,2.6).b,a2=textureLod(wn,vec2(q2.x*.085+q2.y*.03,q2.z*.085-q2.y*.04)+.11,3.).b,az=smoothstep(.38,.62,am),yb=q2.y*.62+P.x*.06+P.z*.03+(am-.5)*1.5+(a2-.5)*.30+(m1-.5)*.04,fb=fract(yb),ash=smoothstep(mix(.03,.15,az),.0,abs(fb-.5))*smoothstep(.30,.66,a2*.6+m2*.4+.12*(az-.5))*mix(.45,1.,az)+smoothstep(.13,.0,abs(fract(yb*1.7+.31)-.5))*.30*(1.-az)*smoothstep(.42,.60,a2);ash=clamp(ash,0.,1.)*mix(1.,.85,ext);
 float dT=distance(P,vec3(${tc.map(v=>v.toFixed(2)).join()})),nT=smoothstep(6.2,2.6,dT)*(1.-ext);ck*=1.-.88*nT;bu*=1.-.70*nT;   // 나무를 가두는 얼음은 맑다: 흰 금과 방울이 줄기를 가리지 않는다
 float cup=k.w;vec3 body=E*.50*(.50+.95*smoothstep(.30,.75,milk))*mix(.50,2.0,cup*cup*cup);body=mix(body,vec3(dot(body,vec3(.25,.6,.15))),.10)*vec3(1.1,1.08,.84);body+=E*(ck*vec3(.75,.6,.5)+bu*vec3(1.5,1.1,1.));body*=mix(vec3(1.),vec3(.26,.24,.23),ash*.80);
 {vec2 mo=P.xz-vec2(22.2,-93.2);float md=dot(mo,mo);if(md<30.)body*=1.+vec3(2.1,1.75,1.5)*exp(-md*.20)*smoothstep(70.5,79.,P.y)*(1.-ext);}   // 굴뚝으로 드는 하늘빛이 둘레의 얼음을 밝힌다
 float th=tkU.x*smoothstep(7.,1.5,dT);body*=1.-tkW.z*.78*smoothstep(6.5,1.5,dT);if(tkU.z>0.){float wv=tkU.z-dT,in3=smoothstep(.15,.95,milk);float ed=exp(-wv*wv*(wv<0.?3.:.30)),tl=wv>0.?exp(-wv*.13):0.;float up_=tkW.x*(ed+.22*tl);body=body*(1.+.85*up_)+${LIVE}*vec3(.45,.88,1.)*up_*(.030+.055*in3);}
 vec3 al=mix(mix(vec3(.13,.27,.35),vec3(.30,.47,.54),milk),vec3(.10,.10,.10),ash*.6);
 float hz=clamp(h*.5+h3*.6+b.y*.18,0.,1.);vec3 cr=mix(vec3(.095,.200,.270),vec3(.300,.335,.360),smoothstep(.34,.64,hz+cup*.22-.10));cr=mix(cr,vec3(.30,.29,.28),clamp(ash*.55+smoothstep(.56,.78,h3+.2*n.y)*.5,0.,1.));al=mix(al,cr,ext);
 // 바깥면: 해마다 쌓인 수평 층, 흙이 낀 띠, 세로로 갈라진 틈, 자갈에 묻혀 더러워진 밑동. 굵은 층은 멀리서도 읽히고 가는 층은 다가가면 보인다
 float out_=smoothstep(44.,50.,P.x),sw=smoothstep(.02,.40,ext)*smoothstep(.88,.55,abs(n.y))*out_,bt=0.;if(ext*out_>.01){float u=P.z*.8+P.x*.6,o1=textureLod(wn,vec2(u*.018,P.y*.022)+.2,3.).b-.5,o2=textureLod(wn,vec2(u*.10,P.y*.07)+.6,3.).b-.5,Y=P.y+u*.05+o1*1.3+o2*.28,
   ya=Y/.95,ia=floor(ya),fa=ya-ia,ha=fract(sin(ia*91.7)*437.5),hb=fract(ha*57.3),yf=Y/.17+h*.35,i_=floor(yf),hf=fract(sin(i_*47.3)*917.1),ff=yf-i_,ne=smoothstep(34.,8.,dist);
  float ln=(ha-.5)*1.0+(hf-.5)*.55*ne-smoothstep(.10,.0,min(fa,1.-fa))*.35-smoothstep(.22,.0,min(ff,1.-ff))*.16*ne,mud=step(.66,hb)*smoothstep(.0,.10,fa)*smoothstep(.20+.45*ha,.06,fa)*(.45+.55*smoothstep(.30,.60,h2*.5+h3*.5))*.9;
  float ca=u/2.7+o1*1.3+o2*.35+P.y*.035,ic=floor(ca),hc=fract(sin(ic*63.1)*313.7),wc=abs(ca-ic-.5)*2.7,cb=u/.74+o2*1.1+o1*2.-P.y*.05,ib=floor(cb),hd=fract(sin(ib*29.9)*731.3),wb=abs(cb-ib-.5)*.74,pw=dist*.0016;
  float cut=smoothstep(.13+.16*hc+pw,.02,wc)*step(.18,hc)*smoothstep(-.26,-.12,o2+(hc-.5)*.16),cu2=smoothstep(.022+pw,.004,wb)*step(.45,hd)*smoothstep(-.20,-.06,o1+(hd-.6)*.2)*ne*.8,fis=max(cut,cu2)*smoothstep(.81,.94,ext);
  al*=mix(1.,.78+.50*ln,sw);al=mix(al,al*vec3(.50,.80,.98),clamp(-ln*.9+.05,0.,.6)*sw);bt=smoothstep(.0,.8,T.y/32.*1.3+(h-.5)*.5+(h2-.5)*.4+o2*.6-.30)*smoothstep(.0,.2,ext);mud=max(mud*sw,bt*.97);
  al=mix(al,mix(vec3(.085,.075,.064),vec3(.215,.195,.165),clamp(h2*1.7-.35,0.,1.)),clamp(mud,0.,1.));al=mix(al,vec3(.012,.055,.092),fis*sw*.92*(1.-bt));b=normalize(b+d2*.45*bt+vec3(0.,(hf-.5)*.25*ne*sw,0.));cn*=1.-.8*mud;}
${tr.length?` al*=1.-tkW.z*.72*smoothstep(6.5,1.5,dT);if(ext<.5&&distance(P,vec3(${tc.map(v=>v.toFixed(2)).join()}))<5.4){vec4 tk=trunk(P,refract(-V,normalize(n+(vec3(lay(P*.23,w),lay(P*.23+.4,w),lay(P*.23+.8,w))-.5)*.15),.763),vec3(0.));float tz=min(tkD(q3),tkD(q2));body*=1.-.30*smoothstep(.55,.12,tz);al*=1.-.22*smoothstep(.55,.12,tz);if(tkU.y>0.){float h_=tkD(q2),h4=tkD(q3);body+=${LIVE}*(exp(-h_*5.)*.42+exp(-h4*3.2)*.20)*(.35+1.3*milk)*smoothstep(1.,-1.2,dot(P-${F3(tr[0][0])},normalize(${F3(tr[0][1])}-${F3(tr[0][0])}))-tkU.y)*(.8+.2*sin(time*1.571));}if(tk.w<8.){vec3 ab=exp(-tk.w*vec3(.80,.26,.17)*(1.-.82*max(th,tkU.x)));float vv=(1.-smoothstep(mix(2.0,2.7,tkU.x),mix(4.0,4.1,tkU.x),tk.w))*tkE;vec3 lk=vec3(dot(irr*.7+E*1.5,vec3(.2,.5,.3)))*vec3(1.,.93,.86);body=mix(body,tk.rgb*(1.-.55*smoothstep(1.,4.,tkU.y))*lk*vec3(.70,.95,.80)*ab*mix(.42,1.9,tkU.x)+body*(1.-exp(-tk.w*mix(.26,.09,tkU.x)))*.85,vv*(1.-.45*clamp(ck+bu,0.,1.)*(1.-.8*th)));body+=mix(${LIVE}*vec3(.15,.95,1.),vec3(.75,1.15,1.1),clamp(tkL*.8-1.1,0.,.8))*tkL*mix(vec3(1.),ab,.6)*vv*mix(1.35,.60,tkU.x);body+=${LIVE}*vec3(.55,1.,1.)*tkR*(1.-smoothstep(2.8,4.1,tk.w))*mix(vec3(1.),ab,.5);al=mix(al,al*mix(mix(.26,.42,tkU.x),mix(.55,.80,tkU.x),1.-exp(-tk.w*1.4)),vv*.9);}}`:''}
 float fc=dot(n,sd),vis=fc>-.05?sunv(P+n*.16*out_,n):0.;vis*=mix(1.,smoothstep(.04,.48,fc),out_);vec3 S=scol*vis;float cav=mix(.82,1.12,cup);
 vec3 col=body*cn+al*irr*mix(.62,1.,ext)*cav*clamp(1.+(b.y-n.y)*.6,.5,1.5);col+=al*S*(max(dot(b,sd),0.)*.85+.10)+S*vec3(.05,.16,.20)*cn*(.4+.6*milk);
 if(crn>0){vec4 q=cracks(P,n,V,refract(-V,normalize(n+(vec3(lay(P*.11,w),lay(P*.11+.4,w),lay(P*.11+.8,w))-.5)*.06),.763),Px_,Py_,dist,irr*.55+E*1.1,.25+1.2*milk+1.5*ck);float ie=(1.-.75*ext)*(1.-.72*nT);col*=1.-q.a*.70*ie;col+=q.rgb*ie;}
 // 숨이 닿은 자리의 성에: 줄기, 잔가지, 솜털의 차례로 깃털 결정이 자라고, 녹을 때는 거꾸로 솜털부터 스러진다
 if(frn>0){float L_=0.,sc=.62;for(int i=0;i<${NR};i++){if(frT[i].x<.004)continue;float rr=distance(P,frA[i].xyz)/frA[i].w;if(rr>1.2)continue;rr+=(m1-.5)*.30+(h2-.5)*.10;float l_=frT[i].x*smoothstep(1.,.30,rr)*smoothstep(frT[i].y-.40,frT[i].y+.06,rr);if(l_>L_){L_=l_;sc=frT[i].z;}}
  if(L_>.004){vec3 sx=dFdx(P)*sc,sy=dFdy(P)*sc,fv=vec3(textureGrad(fern,P.zy*sc,sx.zy,sy.zy).r,textureGrad(fern,P.xz*sc+.3,sx.xz,sy.xz).r,textureGrad(fern,P.xy*sc+.6,sx.xy,sy.xy).r),w4=w*w;w4/=w4.x+w4.y+w4.z;vec2 f2_=w.x>w.z?P.zy:P.xy;f2_=vec2(f2_.x*.8-f2_.y*.6,f2_.x*.6+f2_.y*.8)*2.3;float fh=dot(fv,w4),fi=texture2D(fern,f2_).r*smoothstep(7.,2.,dist);fh=max(fh,min(fi*.62,.55));
   float th_=.86-L_*.68,aa=.16+dist*.018,fm=smoothstep(th_-aa*.5,th_+aa,fh)*smoothstep(0.,.70,L_)*(.62+.55*smoothstep(.30,.68,h2)),ve=L_*L_*.22;vec3 fc_=(irr*.62+E*1.35)*vec3(.94,1.0,1.02);col=mix(col,fc_*(.86+.40*fh),clamp(fm*.80+ve,0.,.9));b=normalize(mix(b,n+d2*.8,fm*.6));}}
 vec3 rb=normalize(mix(b,n,.25)),R=reflect(-V,rb);float nv=max(dot(V,rb),0.),fr=.022+.978*pw5(1.-min(nv,1.));vec3 es=vec3(0.);if(ext>0.||P.x>=64.)es=skyc(normalize(vec3(R.x,abs(R.y)*.9+.05,R.z)));vec3 er=es;if(P.x<64.&&ext<.995)er=envI(P,R);er=mix(er,es*clamp(dot(irr,vec3(.5)),0.,1.),ext);
 col+=er*fr*mix(1.,.35,ext);if(cn>.1&&P.x<62.)col+=envI(P,r)*vec3(.035,.10,.13)*cn;
 vec3 hv=normalize(V+sd);col+=S*pow(max(dot(rb,hv),0.),mix(320.,40.,ext))*mix(5.,.25,ext);
 if(lN>0)col+=lifeG(P,clamp(ck*1.6,0.,1.),1.)*(.05+.30*clamp(dot(col,vec3(.3)),0.,1.));gl_FragColor=vec4(clamp(air(min(col,vec3(9.)),P),0.,9.),1.);}`});
 // 석회 단구: solid() 안에서 재질 색만 정한다
 const LIME=` vec3 d=triN(rn,P*.55,w,h),d2=triN(sn,P*2.1,w,h2),d3=triN(rn,P*.12+.6,w,h3);float up=n.y,sl=1.-smoothstep(.55,.95,up);
 // 옆면: 넘친 물이 흘러내리며 굳힌 세로 골. 굵은 골과 잔 골을 두 방향에서 읽어 면을 따라 섞는다(휜 면에서도 결이 아래로 곧다)
 float gr=smoothstep(16.,4.,dist),lb=1.5+1.8*smoothstep(7.,2.,dist),wq=w.z/max(w.x+w.z,1e-4),wz=step(.5,wq),wa=smoothstep(.02,.30,abs(wq-.5)),jw=(h3-.5)*.5;vec2 fa=vec2(mix(P.z,P.x,wz)+jw,P.y*.11+.37*wz);
 // 한 면은 한 쪽에서만 읽고, 읽는 쪽이 바뀌는 모서리에서는 골을 재워 이음선이 보이지 않게 한다
 float f0=texture2D(wn,fa*.62,lb).b,fe=(texture2D(wn,vec2(fa.x+.09,fa.y)*.62,lb).b-f0)*wa,fl2=texture2D(wn,fa*vec2(2.9,1.3)+.4,1.4).b,fl=mix(.47,f0*.70+fl2*.30,wa),ph=smoothstep(.30,.62,fl);vec3 tg=mix(vec3(0.,0.,1.),vec3(1.,0.,0.),wz);
 b=normalize(n+d*.30*(1.-.6*sl)+d2*(.18+.22*gr)*(1.-.75*sl)-tg*(fe*mix(1.7,1.15,lb*.55-.82)+(fl2-.5)*.22*gr)*sl);
 a=mix(vec3(.47,.415,.33),vec3(.80,.765,.70),clamp(h*.45+h2*.35+(k.z-.5)*.9+.12,0.,1.));a*=.68*(1.-.26*sl*(1.-ph)*(.6+.4*gr));a=mix(a,vec3(.86,.85,.82),smoothstep(.52,.70,fl)*sl*.34);
 float tn=smoothstep(.42,.86,k.y+(h3-.5)*.55+(fl2-.5)*.35*sl);vec3 oc_=mix(vec3(.52,.335,.130),vec3(.36,.165,.060),smoothstep(.42,.66,h3+.3*(fl2-.5)));oc_=mix(oc_,vec3(.20,.215,.085),smoothstep(.55,.75,tex1(rn,P.xz*.19+.3).z)*.7);a=mix(a,oc_*(.7+.6*h2),tn*.72);
 float dr_=smoothstep(.40,.70,tex1(rn,P.xz*.07+.9).z)*(1.-wet)*smoothstep(.5,.9,up);a=mix(a,vec3(.36,.335,.29)*(.6+.8*h2),dr_*.55);a*=mix(.72,1.06,smoothstep(.1,.55,k.w));cav=mix(.58,1.12,k.w)*mix(.82,1.08,h2);wet*=.38;moss=0.;
 {float h5,g5=smoothstep(7.,1.5,dist);if(g5>0.){vec3 d5=triN(sn,P*6.3+.7,w,h5);b=normalize(b+d5*.55*g5*(1.-.65*sl));a*=mix(1.,.74+.52*h5,g5);}}`;
 // 바람이 걷어 낸 정도. 바람(gust)보다 오래 남았다가 천천히 다시 덮인다
 const VEIL=`float veil(vec3 P){float o=0.;for(int i=0;i<4;i++){float s=gB[i].w;if(s<.24)continue;vec3 r=P-gA[i].xyz;float d=length(r),R=7.+22.*s;if(d>R*.97)continue;float q=tF-gA[i].w+log(1.-d/R)*(.58+.77*min(s,1.));if(q<0.)continue;float c=dot(gB[i].xyz,gB[i].xyz)<.1?1.:smoothstep(.40,.80,dot(r,gB[i].xyz)/max(d,.3));o=max(o,c*smoothstep(.24,.7,s)*smoothstep(0.,.35,q)*exp(-max(q-4.5,0.)*.45));}return o;}
`;
 // 온천 못: 석회가 떠 있어 뿌옇고 푸르다. 바닥이 얕은 테두리에서는 투명해진다
 // pzF: 물이 찬 높이의 아래 끝. 이보다 낮은 못은 비어 있다(퍼즐에서만 쓰고, 평소에는 모두 차 있다). 못마다 수면 높이가 달라서 위에서부터 하나씩 찬다
 U.pzF={value:-1e3};
 const spring=new THREE.ShaderMaterial({uniforms:U,transparent:true,vertexShader:`uniform float pzF;attribute vec4 col;varying vec3 P;varying vec4 K;void main(){P=position;K=col;P.y-=.34*(1.-smoothstep(pzF-.1,pzF+.7,position.y));gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,fragmentShader:COM+SKYFULL+VEIL+`uniform float pzF;varying vec3 P;varying vec4 K;uniform sampler2D wn;
void main(){vec3 V=normalize(cameraPosition-P);float dist=distance(cameraPosition,P),d=K.x;vec3 a=texture2D(wn,P.xz*.42+time*vec2(.021,.012)).xyz,b=texture2D(wn,P.xz*1.35-time*vec2(.030,.041)).xyz;vec2 n=((a.xy-.5)*.16+(b.xy-.5)*.11)/(1.+dist*.05);vec2 rp_=ripple(P.xz);n+=rp_*.95+riffle(P);vec3 N=normalize(vec3(n.x,1.,n.y));
 float F=.02+.98*pw5(max(1.-max(dot(N,V),0.),0.)),vis=sunv(P,vec3(0.,1.,0.));vec3 L=scol*vis*sd.y+skyc(vec3(.2,.9,.1))*.85;float cl=texture2D(wn,P.xz*.11+time*.004).b*.6+a.z*.4;
 vec3 deep=mix(vec3(.050,.300,.345),vec3(.150,.460,.470),smoothstep(.3,.7,cl+K.y*.3-.12)),sh_=vec3(.42,.60,.53);vec3 body=mix(sh_,deep,smoothstep(.06,.42,d))*L*.62;float cs=pw5(max(0.,1.-abs(b.z-a.z)*3.6));body+=scol*vis*vec3(.22,.32,.28)*cs*.35*smoothstep(.5,.05,d);
 float vl=veil(P);if(vl>.003){float lo_=3.1+dist*.09,c2=pow(max(0.,1.-abs(textureLod(wn,P.xz*.33+time*vec2(.03,-.02),lo_).z-textureLod(wn,P.xz*.41-time*vec2(.024,.031)+.4,lo_).z)*5.5),3.2);body=mix(body,body*vec3(.62,1.12,1.16)+vec3(.05,.34,.32)*L*(.16+.9*c2),vl*smoothstep(.04,.25,d));}
 vec3 R=reflect(-V,N);R.y=abs(R.y);float cv;vec3 rf=min(skyFull(R,1.6,cv),vec3(2.2))*.9;vec3 c=mix(body,rf,F);c+=scol*vis*pow(max(dot(N,normalize(V+sd)),0.),500.)*5.;c+=${LIVE}*smoothstep(.04,.45,length(rp_))*.42*smoothstep(.01,.12,d);
 if(pzF>-9e2){float z_=P.y-pzF;c+=${LIVE}*smoothstep(-.3,.3,z_)*exp(-max(z_,0.)*.55)*(.35+.65*cl)*.55*smoothstep(0.,.10,d);}
 float al=clamp(smoothstep(.004,.05,d)*mix(.30,.90,smoothstep(.03,.38,d))+F*.9,0.,1.);gl_FragColor=vec4(max(air(c,P),0.),al);}`});
 // ---------- 김과 물보라: 떠오르며 퍼지고, 해를 마주 보면 밝아진다
 const quad=()=>{const g=new THREE.InstancedBufferGeometry();g.setIndex([0,1,2,0,2,3]);g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));return g},put=(g,m,o)=>{const x=new THREE.Mesh(g,m);x.frustumCulled=false;x.renderOrder=o;x.layers.set(1);x.userData.mk='김';G.add(x);own.push(m);return x};
 let sd_=7;const rnd=(a,b)=>{sd_=(sd_*16807)%2147483647;return a+(sd_/2147483647)*(b-a)};
 const S=[],SK=[];for(const p of H.steam||[]){S.push(...p,rnd(.9,1.9));SK.push(rnd(0,1),1)}for(let i=0;i<9;i++){S.push(21.6+rnd(-1.6,1.6),rnd(68.1,69.4),-93+rnd(-1.6,1.6),rnd(.9,1.7));SK.push(rnd(0,1),0)}
 const g=quad();g.setAttribute('q',new THREE.InstancedBufferAttribute(new Float32Array(S),4));g.setAttribute('s',new THREE.InstancedBufferAttribute(new Float32Array(SK),2));g.instanceCount=SK.length/2;
 const steam=put(g,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:FIELD+VEIL+`attribute vec4 q;attribute vec2 s;varying vec2 T;varying vec3 P;varying float A,B,W;uniform float time;void main(){T=position.xy;W=s.y;float l=fract(time*mix(.05,.045+.03*s.x,s.y)+s.x*7.),y=l*mix(1.3,3.6+2.*s.x,s.y);vec3 c=q.xyz+vec3(l*l*mix(.2,1.6,s.y)+.25*sin(time*.23+s.x*19.),y,-l*mix(.1,.7,s.y)+.25*sin(time*.19+s.x*31.));c+=gust(c)*2.6*(.3+l);float r=q.w*(.45+1.15*l);vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);P=c+(X*position.x+Y*position.y*1.25)*r;A=smoothstep(0.,.18,l)*pow(1.-l,1.4)*smoothstep(.8,3.5,distance(cameraPosition,c))*(1.-.92*veil(q.xyz)*s.y);B=s.x;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
 fragmentShader:COM+`varying vec2 T;varying vec3 P;varying float A,B,W;uniform sampler2D wn;void main(){float r=dot(T,T);if(r>1.)discard;float k=(1.-r);k*=k;vec2 u=T*.11+B*5.+vec2(time*.004,-time*.013);float n=textureLod(wn,u,4.6).b*.6+textureLod(wn,u*2.6+.3,3.6).b*.4;float a=k*smoothstep(.36,.62,n+.10*k)*A*mix(.06,.34,W);if(a<.003)discard;vec3 D=normalize(P-cameraPosition);float vis=W>.5?sun1(P):0.,fw=pow(max(dot(D,sd),0.),5.);vec3 c=W>.5?skyc(vec3(.1,.8,.1))*.62+vec3(.10,.09,.08)+scol*vis*(.13+.55*fw):vec3(.12,.40,.60);gl_FragColor=vec4(air(c,P),a);}`}),4);
 // ---------- 빛줄기: 줄기 축을 지나는 얇은 판을 겹쳐 안개에 걸린 빛을 더한다. 해 줄기는 그림자 그림으로 가장자리를 자른다
 const shafts=[];if(H.beam)for(let i=0;i<11;i++)shafts.push(...H.beam[0],1.95,...H.beam[1],(i-5)/5.5);for(let i=0;i<7;i++)shafts.push(21.6,68.0,-93.0,2.3,22.0,79.5,-92.9,(i-3)/3.5+4.);
 const gb=quad(),pick=o=>new THREE.InstancedBufferAttribute(new Float32Array(shafts.filter((_,i)=>(i&7)>=o&&(i&7)<o+4)),4);gb.setAttribute('a',pick(0));gb.setAttribute('b',pick(4));gb.instanceCount=shafts.length/8;
 const beam=put(gb,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,vertexShader:`attribute vec4 a,b;varying vec3 P;varying vec3 Q;void main(){float sky=b.w>2.?1.:0.,o=sky>.5?b.w-4.:b.w;vec3 ax=normalize(b.xyz-a.xyz),m=mix(a.xyz,b.xyz,position.y*.5+.5),t=normalize(cameraPosition-(a.xyz+b.xyz)*.5),s=normalize(cross(ax,t)),f=cross(s,ax);float R=a.w*mix(1.,mix(1.,.5,position.y*.5+.5),sky);P=m+s*position.x*R+f*o*R;Q=vec3(length(vec2(position.x,o)),position.y*.5+.5,sky);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
 fragmentShader:COM+`varying vec3 P,Q;uniform sampler2D wn;void main(){float e=smoothstep(1.,.35,Q.x);if(e<.004)discard;float n=texture2D(wn,vec2(P.x*.10+time*.011,P.y*.13-time*.017)).b*.6+texture2D(wn,vec2(P.z*.17-time*.009,P.y*.11+.3)).b*.4;vec3 c;if(Q.z<.5){float v=sun1(P);c=scol*v*.040*(.35+1.3*smoothstep(.3,.7,n))*smoothstep(0.,.08,Q.y)*smoothstep(1.,.82,Q.y);}else c=vec3(.26,.60,.74)*.075*e*(.45+n)*mix(.35,1.,Q.y)*smoothstep(0.,.12,Q.y);float nr=smoothstep(.3,1.6,distance(cameraPosition,P));gl_FragColor=vec4(c*(Q.z<.5?1.:e)*nr,1.);}`}),5);
 // act/ice.js 가 같은 빛과 둘레 그림으로 고드름과 김을 만들 때 쓴다
 ice.userData={NF,NR,VEIL,mk:(o,v,f)=>new THREE.ShaderMaterial({uniforms:U,...o,vertexShader:COM+ENV+v,fragmentShader:COM+ENV+f}),SKYFULL,NC,trunk:tr,steam:H.steam||[]};
 own.push(ice,spring);return{ENV,LIME,mats:{rice:ice,spring},own,tick(t,c){beam.visible=c.x<66;steam.visible=true}}}
