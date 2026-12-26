// 공용 장(場): 바람, 걷는 몸, 물결, 생명. 모든 재질이 같은 식을 읽어서 풀과 나무와 물이 같은 바람에 함께 움직인다.
// CPU 쪽 값은 core.js 가 채운다. 숫자를 바꾸면 windAt() 도 같이 바꾼다.
import * as THREE from 'three';
export const NG=4,NR=8,NL=6;
export const PAL={live:[.16,.95,.88],ember:[1.,.56,.22],breath:[.82,.93,1.]};   // design.md 2장. 다른 발광색을 새로 만들지 않는다
const V=n=>Array.from({length:n},()=>new THREE.Vector4(0,0,0,0));
export const FU={tF:{value:0},gOn:{value:0},gF:{value:0},rOn:{value:0},gA:{value:V(NG)},gB:{value:V(NG)},gC:{value:V(1)[0]},rA:{value:V(NR)},lA:{value:V(NL)},lB:{value:V(NL)},lN:{value:0}};
export const GAMP=2.6;   // 바람 전체의 크기. windAt 도 함께 쓴다
export const gk=s=>.58+.77*Math.min(s,1);   // 파면이 느려지는 시간(초). 약한 입김도 곧장 닿게 짧게 잡는다. 파면의 거리 = R(1-e^(-t/gk(s))), R = 7+22s
export const FIELD=`uniform float tF,gOn,gF,rOn;uniform vec4 gA[${NG}],gB[${NG}],gC,rA[${NR}],lA[${NL}],lB[${NL}];uniform int lN;
// 바람. gA=(일어난 자리, 시각) gB=(방향, 세기 0~1.2). 방향이 0이면 사방으로 퍼진다. gC=(숨을 모으는 점, 모은 힘). gOn 은 바람이 있을 때만 1
// gF 는 공기 자체의 바람(w_=0)이 남은 동안만 1: 파면이 끝까지 가고 6초가 지나면(8~10초) 0 이라, 줄기만 아직 흔들리는 동안 픽셀 쪽 반복문은 돌지 않는다. rOn 은 7초 안에 떨어진 물결이 있을 때만 1
// w_ 가 0이면 공기 자체의 세기, 0보다 크면 그 고유 진동(라디안/초)을 가진 줄기가 바람을 맞고 휘었다 되튀는 정도
// 살아 있는 바람으로 보이게 하는 세 가지: 파면의 앞이 들쭉날쭉해 옆자리끼리도 0~0.35초 어긋나고(rg), 세기가 한 번에 치지 않고 차올랐다 빠지며(줄기의 답은 두 지수의 차에 대한 정확한 풀이), 바람결의 골과 마루가 초속 3.5 m 로 바람을 타고 내려간다(ed)
vec3 wind_(vec3 P,float w_){vec3 w=vec3(0.);if(gOn<.5||w_<=0.&&gF<.5)return w;for(int i=0;i<${NG};i++){float s=gB[i].w;if(s<.01)continue;vec3 r=P-gA[i].xyz;float d=length(r),R=7.+22.*s;if(d>R*.97)continue;float rg=sin(P.x*.83+P.z*.47+float(i)*2.1)+sin(P.z*1.13-P.x*.39)+.5*sin(P.x*2.1+P.z*1.7);
 float q=tF-gA[i].w+log(1.-d/R)*(.58+.77*min(s,1.))-smoothstep(.8,5.,d)*.07*(2.5+rg);if(q<=0.||q>(w_>4.?4.5:w_>0.?15.:6.))continue;
 bool all_=dot(gB[i].xyz,gB[i].xyz)<.1;float c=all_?1.:mix(1.,smoothstep(.30,.90,dot(r,gB[i].xyz)/max(d,.3)+.05*rg),smoothstep(.5,2.5,d)),k;
 if(w_>0.){float z=.17*w_,m=w_*.9854,W=w_*w_,E=exp(-z*q),C=E*cos(m*q),D=E*sin(m*q)/m;k=1.6*(W/(4.-4.*z+W)*(exp(-2.*q)-C+(2.-z)*D)-W/(64.-16.*z+W)*(exp(-8.*q)-C+(8.-z)*D));}
 else k=(1.-exp(-q*9.))*(.7*exp(-q*2.)+.3*exp(-q*.85));
  vec2 f_=all_?r.xz/max(d,.3):gB[i].xz;k*=.74+.30*sin(dot(P.xz,f_)*1.55-tF*5.4+1.8*sin((P.z*f_.x-P.x*f_.y)*.9+tF*.6))+.12*sin(P.x*2.7-P.z*2.2-tF*3.1);
 vec3 h=gB[i].xyz+r/max(d,.3)*.5+1e-4;h+=vec3(-h.z,0.,h.x)*(.38*sin(d*.8-q*3.4+rg*1.3)*smoothstep(.6,2.5,d));   // 바람은 곧지 않고 좌우로 굽이친다
 w+=normalize(h)*(${GAMP.toFixed(2)}*pow(s,.6)*c*sqrt(1.-d/R)*k);}
 if(abs(gC.w)>.002){vec3 r=gC.xyz-P;float d=length(r),R=3.5+6.5*abs(gC.w);w+=r/max(d,.8)*gC.w*1.15*smoothstep(R,R*.15,d)*(w_>0.?(w_>4.?.30:.10)*(1.+.45*sin(P.x*1.9+P.z*1.3-tF*2.6)+.35*sin(P.z*2.7-P.x*.8+tF*1.9)):.6);}   // 모으는 숨은 풀끝만 살짝 기울인다. 풀밭이 한 점으로 빨려 들면 안 된다
 return w;}
vec3 gust(vec3 P){return wind_(P,0.);}
vec3 sway(vec3 P,float w){return wind_(P,w);}
// 바람이 훑는 수면의 잔물결. 파면이 지나는 곳에만 고운 결이 선다. 수면 기울기를 돌려준다
vec2 riffle(vec3 P){vec3 g_=gust(P);float a=length(g_.xz);if(a<.01)return vec2(0.);vec2 g=g_.xz/a,n=vec2(0.);float wb=sin(P.x*1.1+P.z*.7+tF*.7)+sin(P.z*1.9-P.x*.8),l=distance(cameraPosition,P);
 for(int i=0;i<6;i++){float f=float(i)*1.0472+.3;vec2 e=vec2(cos(f),sin(f));float u=max(dot(e,g),0.);if(u<.05)continue;float x=dot(P.xz,e),k=8.+float(i)*1.7;n+=e*u*u*(cos(x*k-tF*k*.62+wb)*.6*smoothstep(60.,12.,l)+cos(x*k*2.3-tF*k*1.05-wb*1.6+f)*.5*smoothstep(26.,5.,l));}
 return n*min(a,2.)*.115+g*a*.045;}
// 물결. rA=(x, z, 시각, 세기). 수면 기울기를 돌려준다
vec2 ripple(vec2 p){vec2 n=vec2(0.);if(rOn<.5)return n;for(int i=0;i<${NR};i++){float a=rA[i].w,t=tF-rA[i].z;if(a<.01||t>7.||t<0.)continue;vec2 e=p-rA[i].xy;float r=length(e),f=r-t*(.55+.25*min(a,1.));n+=e/max(r,.02)*(sin(f*22.)*exp(-f*f*14.)*exp(-t*.62)*exp(-r*.20)*a);}return n;}
// 생명. lA=(중심, 지금 반지름) lB=(시각, 세기, 색 0 물빛~1 호박빛, 결을 고르는 자리의 잘기. 0 이면 무늬 없는 빛). 깨어난 자리에서 번지는 빛
// lifeG: g 는 재질 제 결의 깊이(0~1: 줄눈, 껍질 골, 바위와 얼음의 금), m 은 결이 있는 재질이면 1. 빛은 그 골을 따라서만 선이 되고, 풀과 흙과 물(m=0)에서는 선 없이 은은하게만 밝아진다
// 어느 골이 먼저 켜지고 어디까지 가는지는 켜진 시각에서 난수를 뽑아 정하므로 같은 자리를 다시 눌러도 다르게 번진다
vec3 lifeG(vec3 P,float g,float m){vec3 o=vec3(0.);for(int i=0;i<lN;i++){float d=distance(P,lA[i].xyz),R=lA[i].w;if(d>R+1.2)continue;float t=tF-lB[i].x,k=lB[i].w,l;
 if(k<.01)l=smoothstep(R,R-2.2,d)+exp(-(d-R)*(d-R)*2.2)*.5;
 else{float s=fract(lB[i].x*.6180)*6.283;vec3 q=P*(.55+.35*k);float w=.5+.25*(sin(q.x*1.3+s+1.9*sin(q.y*.9+s*2.3))+sin(q.z*1.5-s*1.7+1.7*sin(q.x*.8-q.y*.7+s))),e=d-R*mix(1.04,.62+.42*w,m),in_=smoothstep(.0,-1.6,e),fr=exp(-e*e*3.),pu=.5+.5*sin(d*2.1-t*3.4+w*7.+s);
  l=m*g*(in_*smoothstep(.22,.62,w+.12*sin(t*.7+s))*(.30+.95*pu*pu)+fr*1.5)+mix(.17*smoothstep(R,R*.15,d)*(.55+.9*w)+.05*fr,in_*.045+fr*.07,m);}
 o+=mix(vec3(${PAL.live}),vec3(${PAL.ember}),lB[i].z)*lB[i].y*l;}return o;}
vec3 life(vec3 P){return lifeG(P,0.,0.);}
`.replace(/vec3\((\d[\d.,]*)\)/g,(m,a)=>'vec3('+a.split(',').map(x=>x.includes('.')?x:x+'.').join()+')');
// 셰이더의 gust 와 같은 식
const sm=(a,b,v)=>{v=Math.min(1,Math.max(0,(v-a)/(b-a)));return v*v*(3-2*v)};
const gs_=new Float64Array(NG),gp_=new Float64Array(NG);
export function windAt(p,out){out.set(0,0,0);if(!FU.gF.value)return out;const t=FU.tF.value;for(let i=0;i<NG;i++){const A=FU.gA.value[i],B=FU.gB.value[i],s=B.w;if(s<.01||t-A.w>10.1)continue;const x=p.x-A.x,y=p.y-A.y,z=p.z-A.z,d=Math.sqrt(x*x+y*y+z*z),R=7+22*s;if(d>R*.97)continue;const rg=Math.sin(p.x*.83+p.z*.47+i*2.1)+Math.sin(p.z*1.13-p.x*.39)+.5*Math.sin(p.x*2.1+p.z*1.7);
 const q=t-A.w+Math.log(1-d/R)*gk(s)-sm(.8,5,d)*.07*(2.5+rg);if(q<=0||q>6)continue;
 const all=B.x*B.x+B.y*B.y+B.z*B.z<.1,m=Math.max(d,.3),c=all?1:1+(sm(.30,.90,(x*B.x+y*B.y+z*B.z)/m+.05*rg)-1)*sm(.5,2.5,d);if(c<.001)continue;if(gs_[i]!==s){gs_[i]=s;gp_[i]=s**.6}
 const fx=all?x/m:B.x,fz=all?z/m:B.z,e=.38*Math.sin(d*.8-q*3.4+rg*1.3)*sm(.6,2.5,d),X0=B.x+x/m*.5,Z0=B.z+z/m*.5,X=X0-Z0*e,Y=B.y+y/m*.5,Z=Z0+X0*e,l=Math.sqrt(X*X+Y*Y+Z*Z)||1,k=GAMP*gp_[i]*c*Math.sqrt(1-d/R)*(1-Math.exp(-q*9))*(.7*Math.exp(-q*2)+.3*Math.exp(-q*.85))*(.74+.30*Math.sin((p.x*fx+p.z*fz)*1.55-t*5.4+1.8*Math.sin((p.z*fx-p.x*fz)*.9+t*.6))+.12*Math.sin(p.x*2.7-p.z*2.2-t*3.1))/l;out.x+=X*k;out.y+=Y*k;out.z+=Z*k}
 const C=FU.gC.value;if(Math.abs(C.w)>.002){const x=C.x-p.x,y=C.y-p.y,z=C.z-p.z,d=Math.sqrt(x*x+y*y+z*z),R=3.5+6.5*Math.abs(C.w),k=C.w*1.15*(1-sm(R*.15,R,d))*.6/Math.max(d,.8);out.x+=x*k;out.y+=y*k;out.z+=z*k}return out}
// 매 프레임 core.js 가 부른다: 다 지난 바람 치우기, 숨 모으기
let sv=0;
export function fieldTick(a,dt){const t=a.t;let on=0,air=0,rip=0;for(let i=0;i<NG;i++){const B=FU.gB.value[i];if(B.w>0&&t-FU.gA.value[i].w>15)B.w=0;if(B.w>.01){on=1;if(t-FU.gA.value[i].w<=6.1+3.51*gk(B.w))air=1}}for(const r of FU.rA.value)if(r.w>=.01&&t-r.z<=7)rip=1;FU.rOn.value=rip;
 // 숨: 모으는 동안은 묵직하게 따라가고, 놓으면 0을 지나 살짝 반대로 넘어갔다 온다
 const C=FU.gC.value,to=a.charge>0?.22+.78*a.charge:0;for(let n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;n--;){sv+=((to-C.w)*(to?90:420)-sv*(to?17:17))*h;C.w+=sv*h}if(!to&&Math.abs(C.w)+Math.abs(sv)*.05<.004)C.w=sv=0;
 if(to){C.x=a.eye.x+a.dir.x*.9;C.y=a.eye.y+a.dir.y*.9-.35;C.z=a.eye.z+a.dir.z*.9}if(Math.abs(C.w)>.002)on=air=1;FU.gOn.value=on;FU.gF.value=air;}
// ---------- 걷는 몸이 가르는 공기와 닿는 잎
// 발 둘레 13 m 를 .27 m 칸으로 나눠 칸마다 감쇠 용수철을 하나씩 둔다. 몸은 그 용수철을 밀 뿐이고, 늦게 따라오고 두세 번 되튀는 것은 용수철이 스스로 한다. 셰이더는 그 결과를 한 번 읽는다.
// 칸은 세계에 붙어 있고 그림의 끝과 끝이 이어진다(걸음마다 그림을 옮기지 않는다). 층 0 = 풀(약 2.3 Hz), 층 1 = 고사리, 넓은잎, 덩굴, 낮은 가지(약 1.35 Hz)
export const WN=48,WC=.27;
const wh=new Float32Array(WN*WN*8),wt=new THREE.DataArrayTexture(wh,WN,WN,2);wt.format=THREE.RGBAFormat;wt.type=THREE.FloatType;wt.minFilter=wt.magFilter=THREE.LinearFilter;wt.wrapS=wt.wrapT=THREE.RepeatWrapping;wt.generateMipmaps=false;wt.needsUpdate=true;
FU.bodyT={value:wt};FU.bodyS={value:new THREE.Vector4(0,0,0,0)};   // bodyS = (발, 켜짐). 두 글자 이름을 쓰지 않는다: real.js 의 구역 유니폼과 겹치면 그림이 덮여 잎이 멈춘다(gW 가 그랬다)
// 정점 셰이더에서만 쓴다. FIELD 뒤에 붙인다. xy = 휨(x, z), zw = 그 속도. lag 초만큼 늦은 값을 어림해 돌려준다: 끝일수록 늦게 주면 채찍처럼 따라온다
export const BODY=`uniform highp sampler2DArray bodyT;uniform vec4 bodyS;
vec4 wake(vec3 P,float ly,float lag){vec2 r=abs(P.xz-bodyS.xz);float e=max(r.x,r.y);if(bodyS.w<.5||e>6.2)return vec4(0.);vec4 v=textureLod(bodyT,vec3(P.xz*${(1/(WN*WC)).toFixed(9)},ly),0.);v.xy-=v.zw*lag;return v*smoothstep(6.2,5.2,e);}
// 눈앞의 잎을 보는 방향의 옆으로 비킨다. 가까운 만큼만 밀면 카드가 찢어지듯 늘어나므로 넓고 완만하게 민다
vec3 part(vec3 P,float R){vec3 e=P-cameraPosition;float d=dot(e,e);if(d>R*R)return vec3(0.);d=sqrt(d);vec3 f=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]),s=e-f*dot(e,f);float k=1.-d*d/(R*R);return s/(length(s)+.12)*k*k*R*.40;}
`;
// ---------- 몸의 물살. 매 프레임 core.js 가 부른다. 몸이 멈추고 용수철이 가라앉으면 계산도 올리기도 멈춘다
const W0=[14.6,8.5],WZ=[.125,.13],RN=4,rg=new Float32Array(RN*7),rR=new Float32Array(RN),sc=new Float32Array(WN*2),pu=u=>{u=1-u*u;return u>0?u*u:0};
let half=null,ox=1e9,oz=0,ovx=0,ovz=0,pci=1e9,pcj=0,awake=1,st_=0,ri_=0,side=1;
export const wakeState={s:0,e:0,on:false};   // 빠르기, 남은 흔들림, 계산하는지(시험과 brush.js 가 본다)
export function wakeTick(a,dt){const t=a.t,T=a.tour,x=T?a.eye.x:a.pos.x,z=T?a.eye.z:a.pos.z,y=T?a.eye.y-1.65:a.pos.y;if(!(dt>0))return;
 if(half===null){half=a.R?.extensions&&!a.R.extensions.has('OES_texture_float_linear')?new Uint16Array(wh.length):0;if(half){wt.image.data=half;wt.type=THREE.HalfFloatType}}   // 실수 그림을 부드럽게 읽지 못하는 기기는 반 정밀도로 올린다
 let ux=(x-ox)/dt,uz=(z-oz)/dt;const jump=Math.hypot(x-ox,z-oz)>Math.max(.6,dt*9);if(jump){ux=uz=ovx=ovz=0;rg.fill(0)}ox=x;oz=z;{const m=1-Math.exp(-dt*14);ovx+=(ux-ovx)*m;ovz+=(uz-ovz)*m}
 const s=Math.hypot(ovx,ovz),fx=s>.02?ovx/s:0,fz=s>.02?ovz/s:0,q=Math.min(s/3,1.1);FU.bodyS.value.set(x,y,z,1);wakeState.s=s;
 // 걸음마다 공기를 한 번 민다: 발에서 고리로 퍼져 앞쪽의 잎이 몸보다 먼저 고개를 숙인다. 앞을 보고 걸을 때 화면에 드는 풀은 거의 3 m 밖이라 몸에서 앞으로 5 m, 옆으로 3.5 m 까지 간다
 st_+=s*dt;if(st_>(s>2.2?1.05:.72)){st_=0;side=-side;const o=ri_*7;ri_=(ri_+1)%RN;rg[o]=x-fz*.12*side;rg[o+1]=z+fx*.12*side;rg[o+2]=t;rg[o+3]=q*(1.25-.72*q)*Math.min(1,s/1.4)*(.75+.45*Math.abs(Math.sin(t*7.3)));rg[o+4]=fx;rg[o+5]=fz;rg[o+6]=side}
 let ring=0;for(let k=0;k<RN;k++)if(rg[k*7+3]>0){if(t-rg[k*7+2]>1.3)rg[k*7+3]=0;else ring=1}
 if(s>.04||ring||jump)awake=1;if(!awake)return;
 const ci=Math.floor(x/WC)-WN/2,cj=Math.floor(z/WC)-WN/2,n=Math.max(1,Math.ceil(dt/.0175)),h=dt/n,cw=2.5,ww=Math.max(.42,s*.17),rw=.6+.22*s;let mv=0;
 for(let i=0;i<WN;i++){const e=t*5.1+(ci+i)*.55;sc[i*2]=Math.sin(e);sc[i*2+1]=Math.cos(e)}for(let k=0;k<RN;k++)rR[k]=rg[k*7+3]>0?.3+(t-rg[k*7+2])*(4.4+.6*s):99;
 for(let j=0;j<WN;j++){const gj=cj+j,jj=((gj%WN)+WN)%WN,rz=(gj+.5)*WC-z,nj=gj<pcj||gj>=pcj+WN,e_=Math.sin(gj*.41+t*2.3)*1.5,es=Math.sin(e_),ec=Math.cos(e_);
  for(let i=0;i<WN;i++){const gi=ci+i,ii=((gi%WN)+WN)%WN,c=(jj*WN+ii)*4,rx=(gi+.5)*WC-x,d2=rx*rx+rz*rz,nw=jump||nj||gi<pci||gi>=pci+WN;
   let ax=0,az=0,bx=0,bz=0,ct=0,cb=0;   // a 풀, b 잎이 서고 싶은 자리
   if(d2<30){const d=Math.sqrt(d2)+1e-4,nx=rx/d,nz=rz/d;
    if(d<1.15){ct=sm(-1.12,-.2,-d);const k=sm(-1,-.18,-d);ax=nx*1.43*k+fx*.45*q*ct;az=nz*1.43*k+fz*.45*q*ct;bx=nx*1.43*k+fx*.8*q*ct;bz=nz*1.43*k+fz*.8*q*ct}
    if(q>.01){const co=cb=nx*fx+nz*fz,al=rx*fx+rz*fz,lx=rx-fx*al,lz=rz-fz*al,lb=Math.sqrt(lx*lx+lz*lz)+1e-4,ox_=lx/lb*Math.min(lb*4,1),oz_=lz/lb*Math.min(lb*4,1);
     // 앞: 밀린 공기에 앞과 바깥으로 기운다. 옆과 뒤: 뱃머리 물결이 비스듬히 벌어지며 지나가고, 곧이어 빈자리로 빨려든다
     const bow=q*.45*(1-ct)*sm(-5.4,-1.2,-d)*(co>0?.30+.70*co:.30+.30*co)*(.8+.35*(sc[i*2]*ec+sc[i*2+1]*es)),f_=al+lb*s/cw,fall=1-sm(.5,4.4,lb),p1=q*.85*fall*pu((f_+.15)/(ww*1.6)),p2=q*.70*fall*pu((f_+.15+ww*2.3)/(ww*1.9));
     ax+=nx*bow*.8+fx*bow*.35+ox_*(p1-p2*.7)*.85+fx*(p1*.45+p2*.55);az+=nz*bow*.8+fz*bow*.35+oz_*(p1-p2*.7)*.85+fz*(p1*.45+p2*.55);
     bx+=nx*bow*.6+fx*bow*.6+ox_*(p1-p2*.7)*.6+fx*(p1*.8+p2*.6);bz+=nz*bow*.6+fz*bow*.6+oz_*(p1-p2*.7)*.6+fz*(p1*.8+p2*.6)}}
   if(ring&&d2<30)for(let k=0;k<RN;k++){const R=rR[k];if(R>9.5)continue;const o=k*7,ex=(gi+.5)*WC-rg[o],ez=(gj+.5)*WC-rg[o+1],l2=ex*ex+ez*ez;if(l2>(R+rw)*(R+rw)||R>rw+.05&&l2<(R-rw-.05)*(R-rw-.05))continue;const A=rg[o+3],l=Math.sqrt(l2)+.05,w=pu((l-R)/rw);if(w<=0)continue;const sd=(ez*rg[o+4]-ex*rg[o+5])/l*rg[o+6],cp=cb>0?cb:0,Rm=3.5+1.8*cp,g=d2<Rm*Rm?A*2.0*w*(1-d2/(Rm*Rm))*(.40+.60*cp)*(l<2?.25+.375*l:1)*(1+.45*sd):0;ax+=(ex/l+rg[o+4]*.3)*g;az+=(ez/l+rg[o+5]*.3)*g;bx+=(ex/l*.8+rg[o+4]*.5)*g;bz+=(ez/l*.8+rg[o+5]*.5)*g}
   {const m=ax*ax+az*az,k=bx*bx+bz*bz;if(m>2.1){const e=1.45/Math.sqrt(m);ax*=e;az*=e}if(k>2.1){const e=1.45/Math.sqrt(k);bx*=e;bz*=e}}
   for(let l=0;l<2;l++){const X=wh,o=c+l*WN*WN*4,Tx=l?bx:ax,Tz=l?bz:az;let px=X[o],pz=X[o+1],vx=X[o+2],vz=X[o+3];if(!(px||pz||Tx||Tz||vx||vz))continue;
    if(nw){px=jump?Tx:0;pz=jump?Tz:0;vx=vz=0}
    else{const K=W0[l]*W0[l]*(1+4*ct),D=2*WZ[l]*W0[l]+ct*(l?18:24);for(let m=0;m<n;m++){vx+=((Tx-px)*K-vx*D)*h;vz+=((Tz-pz)*K-vz*D)*h;px+=vx*h;pz+=vz*h}
     const e=Math.abs(vx)+Math.abs(vz)+(Math.abs(Tx-px)+Math.abs(Tz-pz))*6;if(e<.012){px=Tx;pz=Tz;vx=vz=0}else if(e>mv)mv=e}
    X[o]=px;X[o+1]=pz;X[o+2]=vx;X[o+3]=vz}}}
 if(half)for(let i=0;i<wh.length;i++)half[i]=THREE.DataUtils.toHalfFloat(wh[i]);
 pci=ci;pcj=cj;wt.needsUpdate=true;wakeState.e=mv;wakeState.on=true;if(mv<.03&&s<.04&&!ring){awake=0;wakeState.on=false}}
