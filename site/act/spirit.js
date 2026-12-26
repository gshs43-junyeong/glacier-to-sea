// 영혼 나무: 천창 위의 늙은 나무 한 그루. 형상은 spirit_tree.py 가 만든 spirit.png, 여기서는 숨, 결을 달리는 빛, 기우는 가지, 넋을 다룬다.
// 결 거리(s): 밑동이 0, 뿌리 쪽이 음수, 가지 끝이 양수. 손 닿은 가닥에서 시작해 뿌리를 타고 밑동으로, 거기서 모든 가닥으로 번진다.
import * as THREE from 'three';
import {load} from '../zpk.js';
import {NO,LIT,SHADOW} from '../tree.js';
import {AIR} from '../mats.js';
import {FIELD,PAL,FU} from './field.js';
const TILE=.95,live=`vec3(${PAL.live})`,f1=v=>(+v).toFixed(3);
// 가지가 갈라지는 곳에서는 두 가닥의 결 좌표가 한 세모 안에서 당겨지고 꺾여 껍질과 빛줄기가 네모난 겹무늬가 된다. 점마다 그 어긋난 정도를 재어 wq 에 담고, 셰이더는 그 자리만 결 좌표를 쓰지 않는 껍질로 바꾼다
async function knot(e){if(!e||e.attributes.wq)return;const p=e.attributes.position,u=e.attributes.uv,q=e.attributes.irr,ix=e.index.array,n=p.count,X=new Float32Array(n*3),U=new Float32Array(n*2),I=new Int16Array(n),to=new Uint32Array(n),W=new Float32Array(n),S=new Float32Array(n),A=new Float32Array(n);let t0=performance.now();const rest=async()=>{if(performance.now()-t0>4){await new Promise(r=>setTimeout(r));t0=performance.now()}},M=new Map();
 for(let i=0;i<n;i++){const x=X[i*3]=p.getX(i),y=X[i*3+1]=p.getY(i),z=X[i*3+2]=p.getZ(i);U[i*2]=u.getX(i)*16;U[i*2+1]=u.getY(i)*48;I[i]=Math.round(q.getX(i)*255);const k=(Math.round(x*500)*73856093^Math.round(y*500)*19349663^Math.round(z*500)*83492791)>>>0,o=M.get(k);if(o===undefined){M.set(k,i);to[i]=i}else to[i]=o;if(!(i&2047))await rest()}
 const f=(x,l,h)=>Math.max(0,Math.min(1,(x-l)/(h-l)));
 for(let t=0;t<ix.length;t+=3){if(!(t%6144))await rest();const i=ix[t],j=ix[t+1],k=ix[t+2],ax=X[j*3]-X[i*3],ay=X[j*3+1]-X[i*3+1],az=X[j*3+2]-X[i*3+2],bx=X[k*3]-X[i*3],by=X[k*3+1]-X[i*3+1],bz=X[k*3+2]-X[i*3+2],a=ax*ax+ay*ay+az*az,b=ax*bx+ay*by+az*bz,c=bx*bx+by*by+bz*bz,D=a*c-b*b;if(D<1e-12)continue;
  const u1=U[j*2]-U[i*2],v1=U[j*2+1]-U[i*2+1],u2=U[k*2]-U[i*2],v2=U[k*2+1]-U[i*2+1],gu=Math.sqrt((c*u1*u1-2*b*u1*u2+a*u2*u2)/D),gs=Math.sqrt((c*v1*v1-2*b*v1*v2+a*v2*v2)/D),co=Math.abs((c*u1*v1-b*(u1*v2+u2*v1)+a*u2*v2)/D)/Math.max(gu*gs,1e-6);
  const w=Math.max(I[i]!==I[j]||I[i]!==I[k]?1:0,f(-gu,-.55,-.30),f(gu,1.9,3),f(-gs,-.55,-.30),f(gs,1.9,3),f(co,.55,.85)),r=Math.sqrt(D);for(const o of[to[i],to[j],to[k]]){S[o]+=w*r;A[o]+=r}}
 for(let i=0;i<n;i++)W[i]=A[i]?S[i]/A[i]:0;
 for(let m=0;m<2;m++){S.fill(0);A.fill(0);for(let t=0;t<ix.length;t+=3){if(!(t%6144))await rest();const i=to[ix[t]],j=to[ix[t+1]],k=to[ix[t+2]],w=(W[i]+W[j]+W[k])/3;S[i]+=w;S[j]+=w;S[k]+=w;A[i]++;A[j]++;A[k]++}for(let i=0;i<n;i++)if(A[i])W[i]=Math.max(W[i]*.75,S[i]/A[i])}   // 이웃과 고르게 이어 경계가 서지 않게 한다
 const o=new Uint8Array(n);for(let i=0;i<n;i++)o[i]=Math.round(Math.min(1,W[to[i]])*255);e.setAttribute('wq',new THREE.BufferAttribute(o,1,true))}
export default async function(act){
 const {shot}=act,V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),V4=(...a)=>new THREE.Vector4(...a);
 const X={ln_:{value:V3()},br:{value:0},aw:{value:0},hk:{value:0},wO:{value:V4(0,0,0,-9)},wD:{value:V4()},tO:{value:V4(0,0,0,-9)},tD:{value:V4()},sc_a:{value:V4()},born:{value:0},mkT:{value:-1},mir:{value:1},em:{value:0},tip:{value:Array.from({length:6},()=>V4(0,0,0,0))},vs:{value:V4(0,0,0,-9)},vt:{value:V4(0,0,0,0)},ga:{value:V4(-20,0,0,0)},rt:{value:V4(-1,0,0,0)},iL_:{value:V3(.46,.57,.80)}};
 let P=null,J=null,rig=null,low=null,bones=[],base=V3(),busy=null;
 const get=()=>busy??=load('spirit.png').then(async p=>{for(const n of['wood','well'])await knot(p.meshes.find(m=>m.name===n)?.geo);P=p;J=p.info;base.set(...J.base);for(let i=0;i<J.bones.length;i+=6){const b=J.bones;bones.push({p:V3(b[i],b[i+1],b[i+2]),s:b[i+3],id:b[i+4],r:b[i+5]})}return p});
 if(shot)await get();
 // ---------- 셰이더
 const MOVE=()=>`uniform vec3 ln_;uniform float br,aw,hk;uniform vec4 wO,wD,tO,tD;
const vec3 BS=vec3(${J.base.map(f1)});
float brP(float h){return smoothstep(-.2,1.4,h)*smoothstep(8.5,3.6,h);}
// 가지의 움직임: 자리만으로 정해지는 장이라 줄기와 잎이 어긋나지 않는다
vec3 bend(vec3 P,float fx,float sd_){vec3 q=P-BS;float h=max(q.y,0.),r=length(q.xz),o=pow(max(r-1.2,0.),1.4)*smoothstep(3.,7.,h);vec2 u=q.xz/max(r,.05);
 vec3 d=vec3(0.);d.xz+=vec2(sin(tF*.47+.4),cos(tF*.39))*.00035*h*h;d.y+=sin(tF*.83+r*.35+u.x*2.)*.0045*o;
 float a=length(ln_.xz);if(a>.001){vec2 L=ln_.xz/a;float f=dot(u,L);d.xz+=ln_.xz*(.0042*h*h+.15*min(o,11.));d.y-=a*min(o,9.)*.23*max(f*.62+.42,-.12);}
 d.y+=br*(.030*min(o,10.)+.0030*h*h);d.xz+=u*br*.034*min(o,10.);
 vec3 g=gust(P);d+=g*(.0010*h*h+.018*o)*(.8+.3*sin(tF*2.1+r*.6));
 d+=vec3(sin(tF*1.5+P.x*1.3+sd_*6.),sin(tF*1.8+P.z*1.1+sd_*9.)*.6,cos(tF*1.3+P.z*1.4+sd_*4.))*fx*.022+vec3(sin(tF*4.1+sd_*40.),cos(tF*3.7+sd_*31.),sin(tF*3.3+sd_*23.))*fx*(.006+.10*min(length(g),1.6));return d;}
// 빛의 앞머리까지 남은 거리. O=(시작 자리, 결 거리) D=(가닥, 지나온 거리, 세기, 이미 끝남)
float wave(vec4 O,vec4 D,vec3 P,float s,float id){float g=abs(id-D.x)<.5?abs(s-O.w):abs(O.w)+abs(s);return max(g,distance(P,O.xyz)*.72);}
`;
 const VW=()=>FIELD+MOVE()+`attribute vec4 col,irr,lit;attribute float wq;varying float Wq;varying vec3 Pw,N,O;varying vec4 K,W;varying vec3 T;varying vec2 Cv;
void main(){O=position;Wq=wq;vec3 q=position-BS;float r=length(q.xz),h=q.y,s=uv.y*48.-16.,id=floor(irr.x*255.+.5);vec3 rd=vec3(q.x,0.,q.z)/max(r,.05),d=vec3(0.);
 float k=brP(h)*smoothstep(3.4,1.6,r);d+=rd*br*.050*k*(1.-.9*irr.z);
 // 틈이 벌어졌다 닫힌다
 float z=clamp(h,.4,4.4),ca=CLA+1.15*(z-.4)/6.+.10*sin(z*2.3);vec3 c=vec3(cos(ca),0.,-sin(ca)),tg=vec3(-c.z,0.,c.x);float e=dot(q,tg),f=smoothstep(.2,.9,dot(rd,c))*exp(-e*e*5.)*smoothstep(.5,1.3,h)*smoothstep(4.6,3.4,h);d+=tg*(e>0.?1.:-1.)*smoothstep(0.,.05,abs(e))*f*br*.050;
 vec3 P=position+d;P+=bend(position,irr.y,irr.x*7.);
#ifdef CIS
 {float v=smoothstep(30.5,29.,position.y);P+=normal*v*(-.026+.020*sin(position.y*8.3+position.x*5.)*sin(position.y*3.1+position.z*9.)+.010*sin(position.y*21.+position.x*17.));}
#endif
 Pw=P;N=normal;K=vec4(col.x,col.yzw*2.-1.);T=vec3((uv.x-.5)*16.,s,id);Cv=vec2(lit.x,smoothstep(1.30,.55,r));
 W=vec4(wave(wO,wD,position,s,id),wave(tO,tD,position,s,id),irr.z,h);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
 const SUN=z=>z?`uniform highp sampler2DShadow sh;uniform vec3 su,sv,sc_;uniform vec4 sp;
float shade1(vec2 q,float d){return q.x<.0005||q.y<.0005||q.x>.9995||q.y>.9995?1.:textureLod(sh,vec3(q,clamp(d,0.,1.)),0.);}
float sunT(vec3 P,vec3 n){vec3 r=P-sc_;vec2 q=vec2(dot(r,su),dot(r,sv)/sp.y)/sp.x+.5;float d=(dot(P,sd)-sp.z)/sp.w+.0006;vec2 e=vec2(.83,.56)*1.6/vec2(textureSize(sh,0));return(shade1(q+e,d)+shade1(q-e,d)+shade1(q+vec2(e.y,-e.x),d)+shade1(q-vec2(e.y,-e.x),d))*.25;}
`:'float sunT(vec3 P,vec3 n){return 1.;}\n';
 // 결을 따라 흐르는 빛줄기. u 둘레(m), s 결 거리(m), h 껍질의 깊이(0 이 골)
 const VEIN=`float line(float x,float gap,float w,float a){float e=(fract(x)-.5)*gap;return exp(-e*e/(w*w+a*a*.35))*w/sqrt(w*w+a*a*.35);}
float vein(float u,float s,float id,float h,float pw){float a=max(abs(dFdx(u)),abs(dFdy(u)));a=a>.2?.02:a;float wa=min(a*.30,.011);float x=u/.21+.50*sin(s*1.7+id*2.1)+.26*sin(s*4.1+id+u*2.)+.12*sin(s*11.+u*7.),y=u/.083+.8*sin(s*2.3+id*1.7+2.)+.45*sin(s*6.3+u*5.);
 float g=smoothstep(.40,.66,vn(vec3(floor(x)*3.17+id*1.3,s*.42,id*.7))),g2=smoothstep(.52,.74,vn(vec3(floor(y)*2.31+id,s*.8+4.,id*1.9))),f=mix(.05,1.,smoothstep(.60,.22,h));return(line(x,.21,.0042+pw*.0020+wa,a)*g+line(y,.083,.0022+wa*.35,a)*g2*.6)*f;}
`;
 const head=z=>'precision highp float;\n#ifdef CIS\n#define PWX 2.4\n#else\n#define PWX 0.\n#endif\n'+FIELD+AIR+NO+SUN(z)+LIT;
// 천창 아래 매달린 것이 받는 빛: 해, 안개, 어둠
 const CISL=`vec3 cisl(vec3 P,vec3 n,vec3 nv,vec3 V){vec3 S_=normalize(vec3(.23,1.,.20));vec2 x_=vec2(255.,-60.)+(P.y-27.4)*vec2(.23,.20);float d=length(P.xz-x_),b=smoothstep(3.1,1.7,d),e=1.-abs(dot(nv,V)),up=smoothstep(26.,31.,P.y);
 return vec3(1.,.90,.72)*b*1.5*(1.9*max(dot(n,S_)*.85+.15,0.)+(.34+1.25*e*e)*(.75+.35*n.y))+vec3(.42,.48,.48)*up*(.5+.5*n.y)*1.6+vec3(.09,.12,.12)*(.6+.4*n.y);}
`;
 const FW=z=>head(z)+CISL+VEIN+`const vec3 BS=vec3(${J.base.map(f1)});uniform float br,aw,hk,mir,em;uniform vec4 wO,wD,tO,tD,ga;uniform highp sampler2DArray bk;uniform vec3 iL_;varying float Wq;varying vec3 Pw,N,O;varying vec4 K,W;varying vec3 T;varying vec2 Cv;
void main(){vec3 P=Pw,n=normalize(N+1e-5),V=normalize(cameraPosition-P);vec2 t=T.xy/vec2(${f1(TILE*1.35)},${f1(TILE*1.75)});vec2 dx=dFdx(t),dy=dFdy(t);vec3 Px=dFdx(P),Py=dFdy(P);
 float det=dx.x*dy.y-dx.y*dy.x;vec3 Tg=normalize((Px*dy.y-Py*dx.y)*sign(det)+1e-9),Bt=normalize((Py*dx.x-Px*dy.x)*sign(det)+1e-9);
 vec3 m=textureGrad(bk,vec3(t,0.),dx,dy).xyz,m1=textureGrad(bk,vec3(t*vec2(1.7,1.5)+.21,1.),dx*1.7,dy*1.5).xyz,m3=textureGrad(bk,vec3(t*vec2(4.3,4.9)+.37,0.),dx*4.3,dy*4.9).xyz;
 m.z=m.z*.80-.06;m1.z=m1.z*.88-.02;m3.z=m3.z*.80-.06;   // 껍질 그림을 새로 만들며 높아진 평균을 되돌린다
 float kn=smoothstep(.16,.50,Wq);vec3 gb=vec3(0.);
 if(kn>.003){   // 결 좌표가 어긋난 옹이: 세 쪽에서 비춘 껍질
  vec3 w_=pow(abs(normalize(N+1e-5)),vec3(5.));w_/=w_.x+w_.y+w_.z;vec2 o_=vec2(vn(O*2.3)-.5,vn(O*2.3+7.)-.5)*.16,a_=vec2(.74,.58);vec3 k0=vec3(0.),k1=vec3(0.),p_,r_,ox=dFdx(O),oy=dFdy(O);
  if(w_.x>.02){vec2 v_=(O.zy+o_)*a_,gx=ox.zy*a_,gy=oy.zy*a_;p_=textureGrad(bk,vec3(v_,0.),gx,gy).xyz;r_=textureGrad(bk,vec3(v_*2.3+.21,1.),gx*2.3,gy*2.3).xyz;k0+=w_.x*p_;k1+=w_.x*r_;gb.zy+=w_.x*(p_.xy+r_.xy-1.);}
  if(w_.y>.02){vec2 v_=(O.xz+o_)*a_,gx=ox.xz*a_,gy=oy.xz*a_;p_=textureGrad(bk,vec3(v_,0.),gx,gy).xyz;r_=textureGrad(bk,vec3(v_*2.3+.21,1.),gx*2.3,gy*2.3).xyz;k0+=w_.y*p_;k1+=w_.y*r_;gb.xz+=w_.y*(p_.xy+r_.xy-1.);}
  if(w_.z>.02){vec2 v_=(O.xy+o_)*a_,gx=ox.xy*a_,gy=oy.xy*a_;p_=textureGrad(bk,vec3(v_,0.),gx,gy).xyz;r_=textureGrad(bk,vec3(v_*2.3+.21,1.),gx*2.3,gy*2.3).xyz;k0+=w_.z*p_;k1+=w_.z*r_;gb.xy+=w_.z*(p_.xy+r_.xy-1.);}
  m=mix(m,vec3(.5,.5,k0.z*.80-.06),kn);m1=mix(m1,vec3(.5,.5,k1.z*.88-.02),kn);m3=mix(m3,vec3(.5,.5,k1.z*.80-.06),kn);}
 float q=vn(O*vec3(1.1,.45,1.1)),q2=vn(O*5.3+3.),q3=vn(O*.55+9.),crk=W.z,h=m.z*.36+m1.z*.46+m3.z*.18;m.xy=(m.xy-.5)*1.05+(m1.xy-.5)*1.05+(m3.xy-.5)*.55;vec3 nb=normalize(n+(Tg*m.x-Bt*m.y)*2.1-gb*kn*1.5);
 vec3 a=mix(vec3(.066,.055,.043),vec3(.232,.203,.165),smoothstep(-.05,.95,h+(q-.5)*.30));a*=mix(vec3(.80,.90,1.),vec3(1.14,1.02,.86),q2)*mix(.72,1.18,m3.z);a=mix(a,a*vec3(1.35,1.02,.70),smoothstep(.55,.80,q3)*.6);a*=1.-.55*crk*crk;
 a=mix(a,vec3(.235,.250,.205),smoothstep(.62,.80,q2*.55+q*.55)*smoothstep(.35,.7,h)*.55*step(-1.,W.w));   // 마른 껍질에 붙은 지의류
 // 이끼: 뿌리 등과 북쪽, 골 언저리에 두껍고 위로 갈수록 성기다
 float up=n.y,no=n.z*-.5+.5,lo=exp(-max(W.w,0.)*.30);float mk=smoothstep(.47,.70,.36*up+.20*no+.30*lo+(q-.5)*.75+(q3-.5)*.55+(h-.5)*.62+(q2-.5)*.45+.09+.10*crk*(1.-Cv.x));mk*=1.-smoothstep(0.,.5,Cv.x);
 vec3 m2=textureGrad(bk,vec3(t*5.1,1.),dx*5.1,dy*5.1).xyz;float zt=m2.z*.7+textureGrad(bk,vec3(t*vec2(10.,13.),0.),dx*10.,dy*13.).z*.4;vec3 mc=mix(vec3(.018,.034,.007),vec3(.120,.158,.034),smoothstep(.12,.92,q2*.40+zt*.75-.10));mc=mix(mc,vec3(.135,.118,.032),smoothstep(.6,.85,q3+q2*.2)*.45);
 a=mix(a,mc,mk*.95);n=normalize(mix(nb,normalize(n+Tg*(m2.x-.5)*1.7-Bt*(m2.y-.5)*1.7+(q2-.5)*.25),mk*.88));float ao=mix(mix(.45,1.10,smoothstep(.05,.70,h)),.65+.55*zt,mk)*(1.-.35*crk);
 float TT=clamp(K.x*1.35+dot(K.yzw,n)*.34,.0,1.),sv=clamp(K.x*1.2+dot(K.yzw,sd)*.80,0.,1.);TT*=1.-.75*Cv.x;
#ifdef CIS
 // 저수조 안: 천창에서 떨어지는 빛만 받는다
 // 빛기둥 속에서는 둘레의 밝은 물안개가 옆에서도 비춘다. 가장자리가 더 밝아 둥글게 보인다
 vec3 c_=a*mix(.55,1.35,smoothstep(.15,.75,h))*cisl(P,n,normalize(n*.35+normalize(N+1e-5)),V)*(.45+.55*ao);
#else
 vec3 c_=lit(a,n,V,P,iL_,TT,sv*step(-.3,dot(normalize(N+1e-5),sd)),ao,0.,.1);
#endif
 if(lN>0){float lg=smoothstep(.46,.20,h);c_+=lifeG(P,lg,1.-mk)*(.006+a*.9+lg*.04)*mix(ao,1.,lg)*(1.-Cv.x);}
 // ---------- 빛
 float on=smoothstep(wD.y+.6,wD.y-1.4,W.x)*wD.z,fr=exp(-pow(max(abs(W.x-wD.y)-.1,0.)/.75,2.))*wD.w,tail=on*exp(-max(wD.y-W.x,0.)*.16)*wD.w;
 float tf=exp(-pow((W.y-tD.y)/.65,2.))*tD.z,tl=smoothstep(tD.y+.4,tD.y-.6,W.y)*exp(-max(tD.y-W.y,0.)*.9)*tD.z;
 float fl=.5+.5*sin(T.y*.85-time*1.35+T.z*1.7),fl2=pow(.5+.5*sin(T.y*.42-time*.92+T.z*2.9+1.),5.);float pul=.80+.45*br;
 float e_=on*aw*pul*(.30+.85*fl2+.26*fl)*exp(-max(W.w-4.,0.)*.030)+fr*3.2+tail*1.5+tf*1.9+tl*.55+hk*.35*exp(-W.x*.34)+on*em*(.50+.46*clamp((br+.30)/.75,0.,1.2))*(.55+.60*fl2+.35*fl)*exp(-max(W.w-2.,0.)*.040);
 // 머금기: 뿌리 끝에서 떠난 빛이 줄기 밑동으로 모인다. 놓으면 앞머리가 뿌리 끝으로 되돌아간다
 if(ga.y>.002){float gd=T.y-ga.x,gs=pow(.5+.5*sin(T.y*2.1-time*7.+T.z*2.3),4.);e_+=ga.y*(1.9*exp(-gd*gd/(gd<0.?.9:.18))+smoothstep(.2,-.6,gd)*(.22+.75*gs)*smoothstep(-16.,-9.,T.y)+smoothstep(1.6,-.8,T.y)*smoothstep(-3.2,-.8,T.y)*smoothstep(-4.,.8,ga.x)*1.1);}

#ifdef CIS
 e_=on*aw*(.80+2.1*fl2+.45*fl)*(.75+.5*br)+tail*2.+tf*2.;e_*=mir;
#endif
 if(e_>.002){float kv=0.;if(kn>.003){vec3 q_=vec3(O.x*.80+O.z*.52+O.y*.30,O.y*.62-O.x*.35+O.z*.15,O.z*.76-O.x*.48+O.y*.36)*2.4;q_+=(vec3(vn(q_*1.7),vn(q_*1.7+5.),vn(q_*1.7+9.))-.5)*.9;float v_=vn(q_)-.5,ps_=max(length(dFdx(O)),1e-5),gr_=length(vec2(dFdx(v_),dFdy(v_)))/ps_,d_=v_/max(gr_,.5),w_=max(ps_*.7,.0055);kv=kn*exp(-d_*d_/(w_*w_))*.0055/w_*smoothstep(.5,1.1,gr_)*mix(.15,1.,smoothstep(.55,.25,h))*smoothstep(.42,.62,vn(O*1.7+8.))*.7;}   // 옹이에서는 빛이 결 대신 굽이치는 골 한두 줄로 이어진다
  float me=length(dFdx(T.xy)),mp=length(Px),ra=me/max(mp,1e-5);float v=vein(T.x,T.y,T.z,m.z*.5+m1.z*.3+m3.z*.2,fr+tf+PWX)*smoothstep(.25,.6,ra)*smoothstep(3.5,2.,ra)*(1.-kn)+kv,cr=smoothstep(.45,.95,crk)*mix(.25,1.,smoothstep(.55,.25,h))*.8*smoothstep(.30,.65,vn(vec3(T.y*1.3,T.z*3.,4.)));float I=v+cr*.55*smoothstep(5.2,4.2,W.w)*smoothstep(.25,.6,ra);I*=(1.-mk*.55)*(1.-smoothstep(.15,.8,Cv.x))*mix(.10,1.25,smoothstep(.36,.66,vn(vec3(T.y*.42+time*.05,T.z*1.9,m1.z*.6))*.7+q*.3))*mix(.30,1.,smoothstep(.10,.50,dot(normalize(N+1e-5),V)));   // 모든 골이 고르게 켜지면 그린 선처럼 보인다. 자리마다 굵고 여리게, 줄기의 옆선에서는 잦아들게
  c_+=${live}*(e_*I+e_*.012*ao)+vec3(.55,.62,.60)*pow(max(e_*I-.9,0.),1.3)*.35;}
 // 틈: 입술은 그늘지고 한가운데 깊은 곳만 밝다. 들숨에 벌어지며 밝아지고 날숨에 잦아든다
 {vec3 q_=O-BS;float z_=clamp(q_.y,.4,4.4),ca=CLA+1.15*(z_-.4)/6.+.10*sin(z_*2.3),cu=clamp((q_.y-.55)/3.6,0.,1.),hw=.165*pow(max(sin(3.14159*pow(cu,.75)),0.),.8)+.004,ed=dot(q_,vec3(sin(ca),0.,cos(ca)))+(vn(vec3(O.x*3.,O.y*3.4,O.z*3.))-.5)*.07,in_=smoothstep(.2,1.,Cv.x),x_=abs(ed)/hw,b_=clamp((br+.30)/.75,0.,1.3);
 if(q_.y>.3&&q_.y<4.4){float L_=on*aw*(.50+.40*em+(1.15-.15*em)*b_*b_)+fr*.5+tail*.7+hk*.9*(.35+.65*hk)+tD.z*.3*exp(-abs(tD.y-1.5)*.7),en=smoothstep(.0,.30,cu)*smoothstep(1.,.45,cu),nn=vn(vec3(O.x*4.,O.y*2.1-time*.13,O.z*4.)),co=exp(-x_*x_*mix(26.,9.,nn)),dp=mix(.22,1.,Cv.y*Cv.y*(3.-2.*Cv.y)),fa=step(.2,dot(normalize(vec2(q_.x,q_.z)),vec2(cos(ca),-sin(ca))));
  c_*=1.-in_*(.86-.3*co);c_*=1.-.45*fa*en*(1.-in_)*smoothstep(1.9,.9,x_);
  float g_=in_*en*L_*(co*.66+.12*exp(-x_*x_*2.2)+.02)*dp*(.25+.95*nn)*(.35+.95*vn(vec3(O.x*31.,O.y*2.4,O.z*31.)));c_+=${live}*g_+vec3(.30,.10,.12)*max(g_-.8,0.)*.6;
  c_+=${live}*a*fa*(1.-in_)*en*L_*.55*exp(-max(x_-1.,0.)*1.5);}
 else c_*=1.-.6*in_;}
 gl_FragColor=vec4(clamp(air(min(c_,vec3(8.)),P),0.,8.),1.);}`;
 const VL=()=>FIELD+MOVE()+`attribute vec3 iP;attribute vec4 iN,col,irr,lit;attribute vec2 iD;varying vec3 Pw,N;varying vec4 K;varying vec3 T;varying vec2 G;uniform vec3 su_;
void main(){vec2 e=iD*2.-1.;vec3 D=vec3(e.x,1.-abs(e.x)-abs(e.y),e.y);float t_=clamp(-D.y,0.,1.);D.x+=D.x>=0.?-t_:t_;D.z+=D.z>=0.?-t_:t_;D=normalize(D);vec3 n=normalize(iN.xyz+1e-4),A=normalize(n-D*dot(n,D)+1e-4),Bn=cross(D,A);float ro=(lit.x-.5)*6.2831853;vec3 U=A*cos(ro)+Bn*sin(ro),S=cross(D,U);float L=irr.x*1.5+.5;
 vec3 g=gust(iP);float fl=min(length(g),2.);U=normalize(U+S*sin(tF*7.+irr.z*50.)*.35*fl);S=cross(D,U);vec3 c=iP+D*L*.5,o=D*L*position.y+S*L*position.x-vec3(0.,1.,0.)*L*position.y*position.y*.12;vec3 P=iP+o;P+=bend(iP+D*L*.3,irr.y,irr.z)+D*sin(tF*2.3+irr.z*30.)*.01*position.y;
 N=normalize(n+(P-c)*.35/L);Pw=P;K=vec4(col.x,col.yzw*2.-1.);T=vec3((512.+512.*(.5+position.x*.985))/2048.,(1024.-4.-504.*position.y)/1024.,irr.z);float d=max(9.+distance(iP,BS+vec3(0.,9.,0.)),0.)+abs(wO.w);G=vec2(d,irr.z*6.);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
 const FL=z=>head(z)+`uniform float br,aw,em;uniform vec4 wD;uniform sampler2D lc,ln;uniform vec3 iL_;varying vec3 Pw,N;varying vec4 K;varying vec3 T;varying vec2 G;
void main(){vec3 P=Pw,n=normalize(N+1e-5),V=normalize(cameraPosition-P);vec2 dx=dFdx(T.xy),dy=dFdy(T.xy);vec3 Px=dFdx(P),Py=dFdy(P);float det=dx.x*dy.y-dx.y*dy.x;vec3 Tg=normalize((Px*dy.y-Py*dx.y)*sign(det)+1e-9),Bt=normalize((Py*dx.x-Px*dy.x)*sign(det)+1e-9);
 vec4 t=textureGrad(lc,T.xy,dx,dy);float lv=log2(max(length(dx*vec2(2560.,1280.)),length(dy*vec2(2560.,1280.)))+1e-4),sf=clamp(.12+.24*lv,.08,.80),al=clamp((t.a*(1.+.35*sf)-.5)/max(fwidth(t.a),sf)+.5,0.,1.);al+=(ign(gl_FragCoord.xy+floor(T.z*255.)*vec2(17.3,5.7))-.5)*sf*.9*min(1.,5.*al*(1.-al));
 vec3 gn=normalize(cross(Px,Py)+1e-12);al*=smoothstep(.04,.24,abs(dot(gn,V)));if(al<.06)discard;vec4 m=textureGrad(ln,T.xy,dx,dy);float ao=m.z*m.z*1.15,r=T.z;vec3 a=t.rgb*t.rgb*vec3(.74,.80,.70);a*=mix(.74,1.22,r);a=mix(a,a*vec3(1.45,1.12,.62),smoothstep(.70,1.,fract(r*7.3))*.5);
 vec2 e=m.xy*2.-1.;n=normalize(n+(Tg*e.x-Bt*e.y)*(gl_FrontFacing?1.:-1.)*.62);float TT=clamp(K.x+dot(K.yzw,n)*.30,.02,1.),sv=clamp(K.x+dot(K.yzw,sd)*.75,0.,1.);
 vec3 c_=lit(a,n,V,P,iL_,TT,sv,ao,1.,.10+1.45*m.a);if(lN>0)c_+=life(P)*(.004+a*.8)*ao;
 float on=smoothstep(wD.y+1.,wD.y-2.,G.x)*wD.z,fr=exp(-pow((G.x-wD.y)/1.5,2.))*wD.w,fl2=pow(.5+.5*sin(G.x*.42-time*.92+G.y),6.);float lm=smoothstep(.10,.42,dot(t.rgb,vec3(.35,.5,.15)))*ao;
 c_+=${live}*(a*2.+.05)*lm*(fr*.55+on*(aw*(.03+.16*fl2)*(.8+.4*br)+em*.06*(1.+br)));gl_FragColor=vec4(max(air(c_,P),0.),al);}`;
 // 얇은 것들을 한 번에 그린다. b.w 의 정수부: 0 넋의 얇은 천, 1 넋에 실린 홀씨, 2 이정표의 물결, 3 땅에 뻗는 잔뿌리의 빛, 4 끌려오는 낙엽
 const VS=()=>FIELD+MOVE()+`attribute vec4 a,b;uniform vec4 sc_a,ga,rt;uniform float born,mkT;uniform vec4 tip[6],vs,vt;varying vec2 T;varying vec3 P_;varying float A;flat varying float Q,R_;
// 넋의 길: 우물 위를 스치고 줄기를 감아 올라 가지 사이를 돌아온다. f 한 바퀴가 한 번 도는 길
vec3 way(float f,float k){float a=f*12.566+k*2.094+.5*sin(f*18.85+k),c=.5-.5*cos(f*6.2832),h=1.75+(mod(k,2.)<.5?2.7+.5*sin(k*2.7):6.6+1.6*sin(k*2.7))*c+.45*sin(f*25.13+k*2.),r=4.1+(1.2+1.5*sin(k*4.1+1.))*c+.40*sin(f*18.85+k*3.);float w=pow(1.-c,3.)*2.5;return BS+vec3(cos(a)*r-.4,h,-sin(a)*r+.1+w*max(-sin(a),0.));}
// 넋 한 줄기의 가운데 선. lg 는 앞 0, 뒤 1. 처음에는 가지 끝에서 풀려나오고, 걷는 이를 맞을 때는 그 둘레를 한 번 돈다
vec3 ctr(float k,float lg){vec3 P=way(k*.381+tF*(.0165+.003*sin(k*7.1))-lg*.150,k)+vec3(sin(lg*9.-tF*.8+k*2.),.8*sin(lg*11.-tF*.6+k),cos(lg*8.-tF*.7+k*3.))*.24*smoothstep(0.,.5,lg);
 if(born<12.){vec4 t_=tip[int(k+.5)];float q=clamp((born-t_.w-lg*1.5)/2.8,0.,1.),e=q*q*(3.-2.*q);P=mix(t_.xyz,P,e)+vec3(.5*sin(k*3.+e*5.),1.1,.5*cos(k*5.+e*4.))*sin(3.14159*e)*.8;}
 if(abs(k-vs.w)<.5){float t_=vt.x-lg*1.5,w=smoothstep(0.,3.0,t_)*(1.-smoothstep(7.0,10.2,t_)),n=smoothstep(1.4,8.4,t_),a=vt.y+6.2832*n;vec2 c_=vec2(cos(a),sin(a));float f_=.5+.5*cos(6.2832*n);P=mix(P,vs.xyz+vec3(c_.x,0.,c_.y)*mix(1.5,3.0,f_)+vec3(0.,.12+.34*sin(n*12.6+.6)-.25*lg,0.),w);}
 float K=sc_a.w;if(K>.002)P+=(vec3(sin(lg*7.+k*3.+tF*.9),sin(k-lg*6.-tF*.7)+.4,cos(lg*8.+k*2.))*.8+sc_a.xyz*(1.9+1.1*sin(lg*5.+k)))*K*(.35+.65*lg);
 return P+bend(P,0.,0.)*.7;}
float bq(float k,float lg){return born<12.?clamp((born-tip[int(k+.5)].w-lg*1.5)/2.8,0.,1.):1.;}
void main(){float kd=floor(b.w+.001);Q=kd;R_=a.w;T=position.xy;P_=vec3(0.);vec4 off=vec4(2.,2.,2.,1.);
 if(kd<.5){float k=a.x,lg=a.y+(position.y*.5+.5)*b.x,q=bq(k,lg),K=min(sc_a.w,1.4);if(bq(k,a.y)<=0.){gl_Position=off;return;}vec3 C=ctr(k,lg),Da=ctr(k,lg-.045)-C,Db=C-ctr(k,lg+.045),D=normalize(Da+Db),s_=normalize(cross(D,vec3(.05,1.,.02))),u_=cross(s_,D);
  // 세 겹이 서로를 천천히 감으며 뒤로 갈수록 벌어진다. 겹마다 늘 보는 이를 향한다
  float an=a.z*2.094+lg*6.-tF*.45+k*2.;C+=(s_*cos(an)+u_*sin(an))*(.05+.30*lg)*(1.+K)*q;vec3 V=normalize(cameraPosition-C),e_=cross(D,V);float el=length(e_),wd=(.20+.50*sqrt(clamp(lg,0.,1.)))*(.8+.35*sin(k*5.+lg*6.-tF*.23+a.z))*(1.+.6*K)*(.25+.75*q)*mix(.30,1.,smoothstep(1.5,8.,distance(cameraPosition,C)));   // 눈앞에서는 가늘어 판처럼 보이지 않는다
 
  vec3 P=C+e_/max(el,1e-3)*position.x*wd;T=vec2(position.x,lg);R_=k*3.+a.z;vec4 m=viewMatrix*vec4(P,1.);
  // 나무보다 앞은 또렷하고 뒤는 옅다. 갓 풀려난 자리는 밝다
  float zt=(viewMatrix*vec4(BS+vec3(0.,5.,0.),1.)).z;A=smoothstep(0.,.10,q)*(1.+.7*(1.-q)*(1.-q))*mix(2.6,1.,smoothstep(4.,11.,born))*smoothstep(.30,.92,el)*smoothstep(.2,.9,dot(normalize(Da),normalize(Db)))*mix(1.2,.45,smoothstep(-3.5,3.5,zt-m.z))*smoothstep(1.1,3.,-m.z)*smoothstep(62.,38.,-m.z);gl_Position=projectionMatrix*m;return;}
 if(kd<1.5){float lg=a.y,K=min(sc_a.w,1.4),q=bq(a.x,lg);if(q<=0.){gl_Position=off;return;}vec3 h_=fract(a.w*vec3(91.7,37.3,151.))*2.-1.;vec3 P=ctr(a.x,lg),D=ctr(a.x,lg-.01)-P;P+=h_*(.10+.85*lg*lg)*q+vec3(h_.x,h_.y*.7+.35,h_.z)*K*2.0+gust(P)*.5+vec3(sin(tF*.9+a.w*40.),sin(tF*.7+a.w*60.),cos(tF*.8+a.w*50.))*.07;
  A=smoothstep(0.,.08,q)*smoothstep(1.2,.95,lg)*(.5+.9*lg)*(.35+.65*pow(.5+.5*sin(tF*(1.3+2.*fract(a.w*17.))+a.w*80.),2.));float sz=(.0062+.012*pow(fract(a.w*13.),3.))*(1.+.8*min(K,1.));vec4 m=viewMatrix*vec4(P,1.);vec3 d=(viewMatrix*vec4(D,0.)).xyz;vec2 u=d.xy/max(length(d.xy),1e-5);float px_=-m.z*.0008;A*=min(1.,sz*sz/(px_*px_))*(1.+1.8*min(K,1.));sz=max(sz,px_);
  float zt=(viewMatrix*vec4(BS+vec3(0.,5.,0.),1.)).z;A*=mix(1.2,.45,smoothstep(-3.5,3.5,zt-m.z))*smoothstep(1.2,4.5,-m.z)*smoothstep(58.,34.,-m.z);m.xy+=u*position.y*sz*(1.7+2.2*min(K,1.))+vec2(u.y,-u.x)*position.x*sz;gl_Position=projectionMatrix*m;return;}
 // 새긴 물결: 한 줄이 왼쪽부터 차오르고, 처음 밝았다가 은은히 남는다
 if(kd<2.5){vec3 x_=normalize(b.xyz),f_=normalize(vec3(-x_.z,0.,x_.x)),y_=cross(f_,x_);T=position.xy*vec2(.20,.05);vec3 P=a.xyz+x_*T.x+y_*T.y;float t=mkT-2.6-floor(a.w)*.85-fract(a.w)*1.6,dd=distance(P,cameraPosition);A=t;gl_Position=t<0.||dd>42.?off:projectionMatrix*viewMatrix*vec4(P,1.);return;}
 // 잔뿌리: 뿌리 끝에서 이어져 땅을 기는 가는 선. a.w 는 나무에서부터의 거리, b.w 의 소수부는 굵기
 if(kd<3.5){if(rt.y<.003){gl_Position=off;return;}float w=fract(b.w)*.045,l=length(b.xyz);vec3 d=b.xyz/l,V_=normalize(cameraPosition-a.xyz),s_=normalize(mix(cross(d,vec3(0.,1.,0.)),cross(d,V_),.45)+1e-5);w=max(w,distance(a.xyz,cameraPosition)*.0014);vec3 P=a.xyz+b.xyz*(position.y*.5+.5)+s_*position.x*w;T=vec2(position.x,a.w+l*(position.y*.5+.5));A=smoothstep(34.,20.,distance(P,cameraPosition))*(.45+fract(b.w)*.8);P_=P;R_=w;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);return;}
 // 낙엽: a=(도는 각, 자리, 무작위, 크기) b=(세 거리에서의 땅 높이). ga.w 만큼 안으로 끌려간다. 음수로 되밀리면 흩어진다
 if(ga.z<.004){gl_Position=off;return;}float u=fract(a.y-ga.w/11.),r=2.5+u*11.,sp=abs(ga.z),th=a.x+(.35+.3*a.z)*log(r/6.)*1.6+.12*sin(ga.w*1.3+a.z*30.);
 float hy=r<7.5?mix(b.x,b.y,(r-2.5)/5.):mix(b.y,b.z,(r-7.5)/6.);float hop=pow(abs(sin(ga.w*(1.1+a.z)+a.z*50.)),2.)*(.10+.42*fract(a.z*7.))*sp+rt.w*(.25+2.6*fract(a.z*7.)*fract(a.z*23.))*(.8+.2*sin(ga.w*.7+a.z*40.));vec3 P=BS+vec3(cos(th)*r,hy+.03+hop,-sin(th)*r);
 float e1=ga.w*(2.+3.*a.z)+a.z*60.,e2=ga.w*(1.3+2.*fract(a.z*5.))+a.z*20.,ti=min(1.,hop*7.);vec3 X_=vec3(cos(e2),sin(e1)*.8*ti,sin(e2)),Z_=normalize(cross(X_,vec3(sin(e1*.7)*ti,1.,cos(e1*.9)*ti)));X_=normalize(X_);A=smoothstep(0.,.10,u)*smoothstep(1.,.86,u)*min(1.,ga.z*2.5);
 float sz=a.w*A*smoothstep(.9,2.2,distance(P,cameraPosition));P+=X_*position.y*sz+Z_*position.x*sz;P_=cross(Z_,X_);R_=a.z;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
 const FSo=()=>'uniform float tF;'+NO+`uniform vec4 sc_a,rt;varying vec2 T;varying vec3 P_;varying float A;flat varying float Q,R_;
void main(){
 if(Q<.5){   // 안개: 가운데와 너비가 흐름을 따라 바뀌고, 뭉쳤다 옅어지며, 뒤로 갈수록 성기게 풀린다. 빛을 더하기만 하므로 밝은 하늘 앞에서는 옅게 비친다
  float v=T.x,lg=T.y,K=min(sc_a.w,1.4),s=lg*9.+R_*13.7,t=tF*.24,w1=vn(vec3(s*.55+t,R_*2.1,tF*.07)),w2=vn(vec3(s*1.7+t*1.6,v*1.3+R_*3.,tF*.11));
  float wi=mix(.34,.95,vn(vec3(s*.8+t*1.2,R_*5.+9.,tF*.05))),x=(v-(w1-.5)*1.1*(1.-wi*.6))/wi+(w2-.5)*1.1,ed=1.-v*v,en=exp(-x*x*2.4)*ed*ed;
  float cl=smoothstep(.26,.74,vn(vec3(s*.95+t*1.4,x*.45,R_+tF*.09))*.65+w2*.35),y=x*2.2+(w2-.5)*3.,f1=vn(vec3(s*.50+t*1.8,y,R_*7.)),f2=vn(vec3(s*1.0+t*2.2,y*2.3+f1*2.6,R_+3.));
  float d=en*(.05+.95*cl*cl)*(.10+.85*f1*f1+1.9*f2*f2*f2)-(.012+lg*lg*.13+K*.07)*(.35+f2);d=max(d,0.)*smoothstep(0.,.30,lg)*smoothstep(1.,.50,lg)*A*(1.-.35*min(K,1.))*.26;d/=1.+2.2*d;gl_FragColor=vec4(${live}*d,0.);return;}
 if(Q<1.5){float d=dot(T,T);if(d>1.)discard;float k=1.-d;k=k*k*1.7;k=min(k*A,.80);gl_FragColor=vec4(${live}*k,k*.12);return;}
 if(Q<2.5){float u=T.x/.058,z=(abs(fract(u*.5)*2.-1.)-.5)*.036,w=fwidth(T.y)+1e-4,e=abs(T.y-z)*.86,h=smoothstep(.178,.168,abs(T.x))*smoothstep(-.02,.05,A*.42-(T.x+.18));float s=exp(-e*e/(.0045*.0045+w*w*.5))*.0045/sqrt(.0045*.0045+w*w*.5)+exp(-e*e/.00025)*.13;float k=h*s*(1.5*exp(-A*.55)+.17+.05*sin(tF*1.57+T.x*9.));gl_FragColor=vec4(${live}*k,0.);return;}
 if(Q<3.5){float x=min(abs(T.x),1.),w=fwidth(T.x),c=.17,s=T.y,co=exp(-x*x/(c*c+w*w*.4))*sqrt(c*c/(c*c+w*w*.4)),d=rt.x-s;   // 앞머리가 지나가면 밝았다가 잦아들고, 이따금 나무 쪽으로 맥이 돌아온다
  float bu=smoothstep(.30,.62,vn(P_*vec3(3.1,1.,3.1)))*(.55+.7*vn(P_*17.));float k=(co+.05*(1.-x)*(1.-x))*bu*smoothstep(-.35,.35,d)*(1.35*exp(-max(d,0.)*.50)*rt.z+rt.y*(.10+.45*pow(.5+.5*sin(s*.62+tF*.85+R_*90.),10.)))*A;gl_FragColor=vec4(${live}*k,0.);return;}
 // 낙엽
 {float y=T.y*.5+.5,hw=.92*pow(max(sin(3.14159*pow(y,.8)),0.),.85),d=hw-abs(T.x),w=max(fwidth(d),.01),al=clamp(d/w+.5,0.,1.);if(al<.05)discard;float r=fract(R_*17.);vec3 c=r<.45?vec3(.30,.175,.040):r<.78?vec3(.17,.090,.040):vec3(.13,.145,.032);vec3 n=normalize(P_);n*=sign(n.y+1e-4);
  c*=(.75+.5*fract(R_*41.))*mix(.75,1.15,smoothstep(.12,.0,abs(T.x)))*(vec3(.36,.42,.46)*(.45+.55*n.y)+scol*.05*max(dot(n,sd),0.));gl_FragColor=vec4(c*al,al);}
}`;
 // 이정표에 새긴 물결 줄: (가운데 x,y,z, 줄 방향). 숲 꾸러미의 형상에서 쟀다. 먼 돌부터 나무 쪽으로 놓았다
 const MK=[[311.282,25.484,-88.022,.807,.018,.59],[211.33,32.345,-96.567,-.942,-.053,-.33],[211.336,32.216,-96.563,-.941,-.05,-.334],[211.341,32.085,-96.56,-.942,-.048,-.333],[211.347,31.956,-96.556,-.942,-.05,-.333],[281.54,31.853,-89.651,.834,-.056,-.548],[281.541,31.722,-89.638,.834,-.08,-.546],[244.409,32.188,-68.973,-.771,.049,-.635],[244.41,32.058,-68.973,-.769,.062,-.637],[244.407,31.927,-68.978,-.768,.064,-.637]],MO=[0,1,1,1,1,2,2,3,3,3];
 // ---------- 세우기
 function build(z){const TR=act.TR,tu=TR.uniforms,own=[],G=new THREE.Group(),U={...z.fx.uniforms,...X,bk:tu.bk,lc:tu.lc,ln:tu.ln,selfK:{value:new THREE.Vector2(.02,.40)}},g=n=>P.meshes.find(m=>m.name===n).geo;
  const ca=J.cla,mat=o=>{const m=new THREE.ShaderMaterial({uniforms:U,...o});own.push(m);return m},put=(ge,m,n,to=G)=>{const o=new THREE.Mesh(ge,m);o.layers.set(1);o.userData.nm=n;to.add(o);return o};
  const vw=VW().replace('CLA',f1(ca)),wm=mat({vertexShader:vw,fragmentShader:FW(1).replace('CLA',f1(ca))});for(const n of['wood','well']){const e=g(n);if(!e.userData.big){e.userData.big=1;e.computeBoundingSphere?.();e.boundingSphere.radius+=2.5}put(e,wm,n)}
  // 잎: 한 점에 담긴 자리와 방향을 카드로 편다
  const q=g('leaf'),L=new THREE.InstancedBufferGeometry(),A=q.attributes,I=(a,k=a.itemSize)=>new THREE.InstancedBufferAttribute(a.array,a.itemSize,a.normalized);L.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));L.setIndex([0,1,2,0,2,3]);L.setAttribute('iP',I(A.position));L.setAttribute('iN',I(A.normal));L.setAttribute('iD',I(A.uv));for(const k of['col','irr','lit'])L.setAttribute(k,I(A[k]));L.instanceCount=A.position.count;L.boundingSphere=q.boundingSphere.clone();L.boundingSphere.radius+=3;
  own.push(L);put(L,mat({vertexShader:VL(),fragmentShader:FL(1),side:THREE.DoubleSide,alphaToCoverage:true}),'leaf');
  const D=[];let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,rr=(p,q)=>p+(q-p)*rnd(),add=(...v)=>D.push(v),low=(x,y)=>z.low?.(x,y)??null;
  for(let k=0;k<6;k++)for(let i=0;i<36;i++)for(let j=0;j<3;j++)add(k,i/36,j,0,1/36,0,0,0);
  for(let i=0;i<310;i++)add(i%6,1.15*rnd()**.62,0,rnd(),0,0,0,1);
  {let kr=0;MK.forEach((m,i)=>{kr=i&&MO[i]===MO[i-1]?kr+1:0;add(m[0],m[1],m[2],MO[i]+kr*.13,m[3],m[4],m[5],2)})}
  // 잔뿌리: 큰 뿌리의 땅 위 끝에서 시작해 구불구불 뻗고 두세 번 갈라진다. 돌과 우물은 타고 오르지 않는다
  const wx=act.W.sky[0],wz=act.W.sky[2],starts=[],okp=(x,y)=>Math.hypot(x-wx,y-wz)>4.5;for(const o of bones){const r=Math.hypot(o.p.x-base.x,o.p.z-base.z);if(o.s>-2.6||o.s<-7.5||r<2.4||!okp(o.p.x,o.p.z))continue;const h=low(o.p.x,o.p.z);if(h==null||Math.abs(o.p.y-h)>.5)continue;if(starts.every(q=>Math.hypot(q.x-o.p.x,q.z-o.p.z)>1.25))starts.push({x:o.p.x,z:o.p.z,s:-o.s,a:Math.atan2(o.p.z-base.z,o.p.x-base.x)})}
  const grow=(x,zz,an,s,n,w,dp)=>{let h=low(x,zz);if(h==null)return;h+=.035;let bend_=rr(-.12,.12);for(let i=0;i<n;i++){const l=.27,t=1-i/n;bend_=bend_*.86+rr(-.10,.10);an+=bend_;const x1=x+Math.cos(an)*l,z1=zz+Math.sin(an)*l;let h1=low(x1,z1);if(h1==null||!okp(x1,z1))return;h1+=.035;if(Math.abs(h1-h)>.20)return;add(x,h,zz,s,x1-x,h1-h,z1-zz,3+Math.max(.12,w*(.35+.65*t)));s+=l;x=x1;zz=z1;h=h1;if(dp<2&&i>2&&rnd()<.10)grow(x,zz,an+(rnd()<.5?-1:1)*rr(.45,.95),s,Math.round(n*t*.65),w*.7,dp+1)}};
  for(const q of starts.slice(0,18))grow(q.x,q.z,q.a+rr(-.3,.3),q.s,Math.round(rr(17,27)),rr(.55,.85),0);
  // 낙엽: 우물 위로는 갓돌을 넘어 날아온다
  const hg=(th,r)=>{const x=base.x+Math.cos(th)*r,y=base.z-Math.sin(th)*r,d=Math.hypot(x-wx,y-wz);return(d<4.3?31.75:(low(x,y)??base.y))-base.y};for(let i=0;i<390;i++){const th=rr(0,6.283),t2=r=>th+.8*Math.log(r/6);add(th,rnd(),rnd(),rr(.040,.092),hg(t2(2.5),2.5),hg(t2(7.5),7.5),hg(t2(13.5),13.5),4)}
  // 낙엽은 깨우기 전과 터지는 동안만, 넋은 그 뒤에만 있으므로 꾸러미를 둘로 나누어 갈아 끼운다
  const pq=new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3),pack=(k0,k1)=>{const S=new THREE.InstancedBufferGeometry(),R=D.filter(v=>v[7]>=k0&&v[7]<k1),a=new Float32Array(R.length*4),b=a.slice();R.forEach((v,i)=>{a.set(v.slice(0,4),i*4);b.set(v.slice(4),i*4)});S.setAttribute('position',pq);S.setIndex([0,1,2,0,2,3]);S.setAttribute('a',new THREE.InstancedBufferAttribute(a,4));S.setAttribute('b',new THREE.InstancedBufferAttribute(b,4));S.instanceCount=R.length;S.boundingSphere=new THREE.Sphere(base.clone().add(V3(0,8,0)),14);return S};
  // 나무 전체가 삼각형 6만을 넘지 않게, 넋 쪽은 1380 개에서 끊는다
  {const n=D.filter(v=>v[7]<4).length;let over=n-1380;for(let i=D.length-1;i>=0&&over>0;i--)if(D[i][7]>=3&&D[i][7]<4){D.splice(i,1);over--}}
  const S=pack(2,9),S2=pack(0,4),S3=pack(0,9);own.push(S,S2,S3);
  const so=put(S,mat({vertexShader:VS(),fragmentShader:FSo(),side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor}),'넋');so.renderOrder=5;so.frustumCulled=false;so.visible=false;so.userData.g=[S,S2,S3];
  // 저수조를 아직 불러오지 않았을 때 우물 밑이 하늘로 뚫려 보이지 않게, 어두운 굴과 하늘이 비치는 물을 둔다
  const pg=new THREE.LatheGeometry([[2.95,28.35],[2.6,27.4],[9,27.1],[11,22],[10,18.02],[0,18.02]].map(p=>new THREE.Vector2(...p)),40);pg.translate(act.W.sky[0],0,act.W.sky[2]);own.push(pg);const pit=put(pg,mat({side:THREE.DoubleSide,vertexShader:`varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,fragmentShader:head(0)+`varying vec3 P;void main(){vec3 V=normalize(cameraPosition-P),c=vec3(.0035,.0060,.0065);vec2 C=vec2(${f1(act.W.sky[0])},${f1(act.W.sky[2])});if(P.y<18.2){vec2 n=ripple(P.xz)*.10+vec2(sin(P.x*3.1+tF*.9+sin(P.z*2.)),cos(P.z*2.7-tF*.8+sin(P.x*2.3)))*.010;vec3 R=reflect(-V,normalize(vec3(n.x,1.,n.y)));R.y=max(R.y,.05);float e=length((P.xz+R.xz/R.y*10.)-C);float f=.03+.97*pow(1.-max(V.y,0.),5.);c=vec3(.004,.012,.012)+skyc(R)*f*smoothstep(2.5,1.9,e)*1.2+vec3(.010,.030,.028)*smoothstep(5.,.5,length(P.xz-C-vec2(2.,-2.)));}else c+=vec3(.030,.036,.034)*smoothstep(20.,28.,P.y)*smoothstep(4.5,2.5,length(P.xz-C));gl_FragColor=vec4(max(c,0.),1.);}`}),'우물 밑');
  return{G,own,so,pit,sun:[...new Set([z.fx.uniforms.scol?.value,tu.scol?.value].filter(Boolean))].map(v=>[v,v.clone()])}}
 // 저수조에서 올려다보이는 뿌리. 숲을 아직 부르지 않았어도 보여야 하므로 따로 세운다
 function buildLow(){const tu=act.TR.uniforms,g=P.meshes.find(m=>m.name==='well').geo,m=new THREE.ShaderMaterial({uniforms:{...tu,...X},vertexShader:VW().replace('CLA',f1(J.cla)),fragmentShader:FW(0).replace('CLA',f1(J.cla)),defines:{CIS:1}}),o=new THREE.Mesh(g,m);
  // 실뿌리: 굵은 뿌리에서 갈라져 늘어지는 가는 뿌리. 굵기가 여럿이라야 종이처럼 보이지 않는다
  {const A=g.attributes.position,Nn=g.attributes.normal,q=[],n=[],ix=[];let sd=11;const R_=()=>(sd=(sd*16807)%2147483647)/2147483647;for(let k=0,tr=0;k<110&&tr<6000;tr++){const i=Math.floor(R_()*A.count),y=A.getY(i);if(y>28.6||y<20.4||R_()>.25+(y-20)*.11)continue;k++;
    let x=A.getX(i),z=A.getZ(i),Y=y,vx=Nn.getX(i)*.6+(R_()-.5)*.5,vz=Nn.getZ(i)*.6+(R_()-.5)*.5,L=.45+2.1*R_()*R_(),r=.009+.014*R_()*(y>25?1.2:.8),M=7,h=L/M,b=q.length/3,a1=R_()*6,a2=R_()*6;x-=Nn.getX(i)*.01;z-=Nn.getZ(i)*.01;
    for(let j=0;j<=M;j++){const t=j/M,w=r*(1-t*.86);for(let c=0;c<4;c++){const a=c*1.5708+t;q.push(x+Math.cos(a)*w,Y,z+Math.sin(a)*w);n.push(Math.cos(a),0,Math.sin(a));if(j<M){const p=b+j*4+c,u=b+j*4+(c+1)%4;ix.push(p,u,p+4,u,u+4,p+4)}}const dr=.75**j;x+=(vx*dr*.42+.16*Math.sin(a1+j*1.3))*h;z+=(vz*dr*.42+.16*Math.sin(a2+j*1.1))*h;Y-=h*(j?1:.35)}}
   const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(q,3));e.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));e.setIndex(ix);
   const mm=new THREE.ShaderMaterial({uniforms:tu,side:THREE.DoubleSide,vertexShader:FIELD+`varying vec3 P,N;void main(){vec3 p=position;float k=smoothstep(29.,22.,p.y);p.xz+=vec2(sin(tF*.7+p.y*1.1+p.x*5.),cos(tF*.6+p.y*1.3))*.012*k;p+=gust(p)*.05*k;P=p;N=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:CISL+`varying vec3 P,N;void main(){vec3 n=normalize(N+1e-5),V=normalize(cameraPosition-P);gl_FragColor=vec4(mix(vec3(.10,.075,.05),vec3(.19,.15,.10),fract(sin(floor(P.y*23.)*12.9)*437.))*cisl(P,n,n,V),1.);}`}),f=new THREE.Mesh(e,mm);f.layers.set(1);f.layers.enable(0);f.frustumCulled=false;o.add(f);o.userData.fine=f}o.layers.set(1);o.layers.enable(0);o.onBeforeRender=(_,__,c)=>{X.mir.value=c===act.cam?1:5;m.uniformsNeedUpdate=true};o.frustumCulled=false;o.visible=false;return o}
 // ---------- 상태
 const wv={on:false,w:0,v:0,t0:0},tv={w:0,on:false},brS=act.spring(5.2,1.55),lnX=act.spring(2.4,2.5),lnZ=act.spring(2.4,2.5),sca=act.spring(3.2,2.6);let awake=false,charge=0,hush=0,mote=0,last=null,crown=false,mk0=null,back=null,lv=0,ls=0,nxP=0,pl=false,up=0,ph0=0,vk=null,vNext=0,near0=false,nxN=0;const tmp=V3(),tmp2=V3(),aim=V3();
 const near=(p,dir,rmax=1e9,far=false)=>{let b=null,m=1e9;const y0=base.y-1.2;for(const o of bones){const q=o.p;if(q.y<y0||far&&(o.s<-2.4||o.s>1.2))continue;const x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,d=Math.sqrt(x*x+y*y+z*z);if(d>rmax)continue;const s=d*(dir?7-6*(x*dir.x+y*dir.y+z*dir.z)/Math.max(d,.01):1);if(s<m){m=s;b=o}}return b};
 const ori=(u,d,b)=>{u.value.set(b.p.x,b.p.y,b.p.z,b.s);d.value.x=b.id};
 // 넋의 길(셰이더의 way 와 같은 식). 가지 끝을 짝지을 때와 걷는 이에게 갈 줄기를 고를 때만 쓴다
 const S_=Math.sin,wayJ=(k,o)=>{const f=k*.381+act.t*(.0165+.003*S_(k*7.1)),a=f*12.566+k*2.094+.5*S_(f*18.85+k),c=.5-.5*Math.cos(f*6.2832),h=1.75+(k%2?6.6+1.6*S_(k*2.7):2.7+.5*S_(k*2.7))*c+.45*S_(f*25.13+k*2),r=4.1+(1.2+1.5*S_(k*4.1+1))*c+.4*S_(f*18.85+k*3),w=(1-c)**3*2.5;return o.set(base.x+Math.cos(a)*r-.4,base.y+h,base.z-S_(a)*r+.1+w*Math.max(-S_(a),0))};
 // 먼저 풀려나오는 세 줄기는 지금 화면에 보이는 가지에서, 나머지는 우듬지에서 난다
 function tips(){const T=[],V=[],put=(L,o,n,g)=>{if(L.length<n&&L.every(q=>q.p.distanceTo(o.p)>g))L.push(o)};const B=bones.filter(o=>o.s>4.5).sort((a,b)=>b.s-a.s);for(const o of B){tmp.copy(o.p).project(act.cam);if(tmp.z<1&&Math.abs(tmp.x)<.8&&tmp.y<.86&&tmp.y>-.3)put(V,o,3,1.6)}for(const o of B)if(o.s>9)put(T,o,12,2);if(!T.length)return;
  const L=[0,1,2,3,4,5].map(k=>({k,d:wayJ(k,V3()).distanceTo(act.eye)})).sort((a,b)=>a.d-b.d);L.sort((a,b)=>(a.k%2)-(b.k%2)||a.d-b.d);L.forEach(({k},i)=>{if(i<3){const c=J.cleft[1];tmp.set(c[0],c[1]+.5*(i-1),c[2]);tmp2.copy(act.eye).sub(tmp).setY(0).normalize();tmp.addScaledVector(tmp2,.25);X.tip.value[k].set(tmp.x,tmp.y,tmp.z,[0,.75,1.6][i]);return}wayJ(k,tmp);const Q=V.length?V:T;let b=0,m=1e9;Q.forEach((o,j)=>{const d=o.p.distanceTo(tmp);if(d<m){m=d;b=j}});const o=Q.length>1||Q===V?Q.splice(b,1)[0]:Q[b];tmp.copy(act.eye).sub(o.p).normalize().multiplyScalar(o.r+.12).add(o.p);X.tip.value[k].set(tmp.x,tmp.y,tmp.z,1.2+i*.3)})}
 // 여운: 잔뿌리의 빛이 땅으로 뻗고, 지나는 자리의 이끼와 풀이 차례로 옅게 밝아졌다 가라앉는다 (무늬 없는 빛, vein 0)
 let rt0=null;function rootsGlow(quick){rt0=quick?-99:act.t;if(quick)return;[[5.0,.15],[5.4,2.95],[7.6,.5],[7.8,2.5]].forEach(([r,a],i)=>act.after(.7+i*.55,()=>{const x=base.x+Math.cos(a)*r,y=base.z+Math.sin(a)*r,h=rig&&act.Z.forest.low?.(x,y);if(h==null||h===false)return;const g=act.glow({pos:V3(x,h+.1,y),r:.75,amp:.055,vein:0,secs:1.6});act.after(2.6,()=>g.stop(3))}))}
 function wake(quick){awake=true;back=null;lv=-11;ls=1;up=quick?0:.01;if(quick)X.ga.value.y=0;X.aw.value=1;X.hk.value=0;if(quick)hush=0;act.emit('hush',{k:0});if(quick||!bones.length){Object.assign(wv,{on:false,w:999});X.wD.value.set(-1,999,1,0);X.born.value=99;X.em.value=1;if(bones.length)ori(X.wO,X.wD,bones[0]),X.wD.value.x=-1;rootsGlow(true);return}
  mk0=act.t;const b=last||near(act.eye,act.dir,1e9,Math.hypot(act.eye.x-base.x,act.eye.z-base.z)>30);ori(X.wO,X.wD,b);X.wD.value.y=0;X.wD.value.z=1;X.wD.value.w=1;Object.assign(wv,{on:true,w:Math.max(.4,b.p.distanceTo(base)-.4),v:8,t0:act.t});crown=false;brS.v+=.4;brS.to=1.25;ph0=act.t+2.1;tips();act.after(1.25,()=>{brS.to=.5});
  act.slow(.35,.25);act.shake(.6);act.fov(8);act.kick(-.03);act.buzz([40,60,120]);act.sfx('spirit_wake',{pos:b.p,gain:1});act.sfx('root_groan',{pos:base,gain:.8});
  const at=base.clone();at.y+=1.6;act.after(.10,()=>act.wind(at,null,1.15));act.fx.emit({pos:b.p.clone().addScaledVector(tmp.copy(act.eye).sub(b.p).normalize(),b.r+.06),n:46,spread:1.5,kind:0,size:.013,life:1.6,jitter:.10,drag:2.4,grav:-.03});
  act.after(.9,()=>{act.shake(.18);act.sfx('leaves',{pos:at,gain:.8})});act.after(.55,()=>rootsGlow(false));
  // 벌어진 틈에서 빛 알갱이가 이쪽으로 흘러나와 눈높이에서 떠돈다
  {const c=J.cleft[1],o=V3(c[0],c[1],c[2]),d=act.eye.clone().sub(o).setY(0).normalize(),n=act.calm?9:22;o.addScaledVector(d,.3);for(let i=0;i<n;i++)act.after(.25+i*.13,()=>act.fx.emit({pos:tmp.copy(o).setY(o.y+(Math.random()-.5)*1.6),vel:tmp2.copy(d).multiplyScalar(1.3+1.4*Math.random()).add(V3((Math.random()-.5)*1.5,.25+.5*Math.random(),(Math.random()-.5)*1.5)),n:5,spread:.35,kind:0,size:.012+.0019*o.distanceTo(act.eye),life:3.4,jitter:.10,drag:.55,grav:-.004,color:act.PAL.live.map(v=>v*1.3)}))}act.after(2.3,()=>act.sfx('spirit_song',{pos:at,gain:.9}))}
 const T1=act.target({id:'spirit',zone:'forest',r:23,big:true,cos:.68,hold:2.6,label:'Breathe',pos:()=>{if(!J)return null;const c=J.cleft[1],d=Math.hypot(act.eye.x-base.x,act.eye.z-base.z);if(d>30&&!charge){last=null;return aim.set(c[0],c[1],c[2])}last=near(act.eye,act.dir);if(last&&last.p.distanceTo(act.eye)>4.4)last=near(act.eye,act.dir,1e9,true);return d<6.5&&last?aim.copy(last.p):aim.set(c[0],c[1],c[2])},
  holding(k){if(!charge&&last){ori(X.wO,X.wD,last);X.wD.value.y=-9;X.wD.value.z=0;act.sfx('breath_in',{pos:last.p,gain:.7});tmp2.copy(base).sub(act.eye).setY(0).normalize();act.wind(act.eye.clone().addScaledVector(tmp2,-3),tmp2,.34);back=null;ls=0}charge=k},letgo(k){charge=0;if(k<.06)return;back={t:act.t,k};lv=-(3+7*k);brS.v-=1.2*k;const at=base.clone();at.y+=1.4;act.sfx('breath_out',{pos:at,gain:.4+.4*k});act.sfx('root_groan',{pos:base,gain:.12+.3*k,pitch:1.2});act.after(.05,()=>act.wind(at,null,.22+.38*k));act.buzz(k>.4?[8,40,8]:8)},touch(){ripple(last,.5)},wake,
  nudge(){const b=near(act.eye,act.dir,1e9,true);if(!b||charge)return;ori(X.tO,X.tD,b);tv.on=true;tv.slow=false;tv.w=0;tv.t=act.t;tv.a=X.tD.value.z=.6}});   // 부를 때: 소리 없이 결 하나만 스쳐 간다
 function ripple(b,a=1){if(!b)return;ori(X.tO,X.tD,b);tv.on=true;tv.slow=false;tv.w=0;tv.t=act.t;tv.a=a;X.tD.value.z=a;act.sfx('spirit_hum',{pos:b.p,gain:.5*a});act.fx.emit({pos:b.p.clone().addScaledVector(tmp.copy(act.eye).sub(b.p).normalize(),b.r+.05),n:awake?9:4,spread:.25,kind:0,size:.010,life:1.8,jitter:.08,drag:1.6,grav:-.02});act.buzz(8);if(awake){brS.v+=.9;act.wind(b.p,null,.16)}}
 let tb=null,tk=0;act.target({id:'spirit-touch',zone:'forest',r:4.4,label:'Touch',can:()=>awake,pos:()=>{if(!J)return null;if(act.eye.distanceToSquared(base)>900)return null;if(act.t-tk>.12||!tb){tk=act.t;tb=near(act.eye,act.dir,4.4)}return tb&&tb.p},touch(){last=tb;ripple(tb,1)}});
 act.on('gust',({o,s,dir})=>{if(!awake||!J)return;const d=o.distanceTo(tmp.copy(base).setY(base.y+5));if(d>24||s<.2||o.distanceTo(tmp.copy(base).setY(base.y+7))<.2)return;act.after(Math.min(.5,d*.03),()=>{sca.v+=(2.2+3.4*s)*(1-d/28);if(dir)X.sc_a.value.set(dir.x,dir.y*.4+.1,dir.z,0);else X.sc_a.value.set(0,.3,0,0)})});
 act.on('step',({pos})=>{if(!J||act.cur!=='forest'||act.tour&&0)return;const w=awake&&pos.distanceTo(base)<45;if(!w)return;const g=act.glow({pos:tmp.copy(pos).setY(pos.y+.02),r:.30,amp:.13,vein:0,secs:.35});act.after(.45,()=>g.stop(1.3))});
 return{zones:['forest','cistern'],
  async open(k,z){await get();if(k==='forest'){if(z.state!==2)return;const r=rig=build(z),G=act.group('forest');await act.warm(null,r.G);if(rig!==r){r.own.forEach(m=>m.dispose());return}G.add(r.G);if(act.woke('spirit')&&awake&&rt0==null)rootsGlow(true)}
   if(k==='cistern'&&!low){low=buildLow();act.group('cistern').add(low);act.warm(null,low)}},
  close(k){if(k==='cistern'&&low){act.group('cistern').remove(low);low.material.dispose();{const f=low.userData.fine;f.geometry.dispose();f.material.dispose()}low=null}if(k==='forest'&&rig){for(const[v,b]of rig.sun)v.copy(b);act.group('forest').remove(rig.G);rig.own.forEach(m=>m.dispose());rig=null}},
  tick(dt,t){if(!rig&&!low)return;const c=act.eye,D=Math.hypot(c.x-base.x,c.z-base.z),far=D>95;const dn=act.cur==='cistern'&&D<34;if(low)low.visible=dn;if(rig){rig.G.visible=act.cur!=='cistern'&&!far;rig.pit.visible=D<34&&act.Z.cistern.state!==2;rig.so.visible=(awake||ls>.004)&&D<95;rig.so.geometry=rig.so.userData.g[!awake?0:mk0==null||t-mk0>2.4?1:t-mk0>1.0?2:0]}X.mkT.value=awake?(mk0==null?99:act.t-mk0):-1;if(far)return;
   // 머금기
   // 숲이 숨을 들이쉰다: 공용 숨의 중심을 나무로 옮겨 풀, 고사리, 잎이 모두 안으로 기운다. 크기는 이 프레임에만 키우고 다음 프레임에 제 값으로 돌려준다
   const h=charge,Gc=FU.gC.value;if(h>0)pl=true;else if(act.charge>0||Math.abs(Gc.w)<.004)pl=false;if(pl){const w0=Gc.w;Gc.set(base.x,base.y+2,base.z,w0*2.2);act.after(0,()=>{Gc.w=w0})}
   hush+=((h>0?h:0)-hush)*(1-Math.exp(-dt*(h>0?5:mk0!=null&&t-mk0<3.2?.28:mk0!=null&&t-mk0<9?.9:2.4)));   // 깨어난 직후 몇 초는 숲이 어둑하게 남아, 나무가 내는 빛이 둘레를 밝힌다
   // 모으는 동안 볕이 구름에 가린 듯 잦아든다
   if(rig){const q=1-.80*act.ease.inOut(Math.min(1,hush*1.15));for(const[v,b]of rig.sun)v.copy(b).multiplyScalar(q)}
   // 낙엽과 먼지가 땅을 스치며 끌려온다
   const vt=h>0?1+5.5*h:0;lv+=(vt-lv)*(1-Math.exp(-dt*(h>0?3.2:1.5)));ls+=((h>0?1:Math.abs(lv)>.5?.8:0)-ls)*(1-Math.exp(-dt*(h>0?4:1.6)));if(!h&&ls<.004)ls=0;X.ga.value.w+=lv*dt;X.ga.value.z=ls*(.4+.6*Math.min(1,Math.abs(lv)/4));
   if(h>0&&last){act.emit('hush',{k:h});mote+=dt*(40+90*h);while(mote>1){mote--;const a=Math.random()*6.283,r=4.5+Math.random()*7,x=base.x+Math.cos(a)*r,z=base.z+Math.sin(a)*r,y=act.Z.forest.low?.(x,z)??base.y,q=1.1+1.6*h;
     if(mote&1||Math.random()<.35)act.fx.emit({pos:tmp.set(x,y+.12,z),vel:tmp2.set(-Math.cos(a)*q*2-Math.sin(a)*.9,.12,-Math.sin(a)*q*2+Math.cos(a)*.9),n:1,spread:.15,kind:1,size:.011,alpha:.75,color:[.30,.24,.15],life:1.7,drag:.5,grav:.004});
     else act.fx.emit({pos:tmp.set(x*.6+base.x*.4,y+.2+Math.random()*1.4,z*.6+base.z*.4),vel:tmp2.set(-Math.cos(a)*q*1.5-Math.sin(a)*1.1,.35,-Math.sin(a)*q*1.5+Math.cos(a)*1.1),n:1,spread:.05,kind:3,size:.0065,life:1.4,jitter:.2,drag:.8,grav:0})}}
   // 뿌리 끝의 빛: 모을수록 밑동으로, 놓치면 다시 끝으로
   {const g=X.ga.value;if(h>0&&!awake){g.x=-15.5+17*h**.85;g.y+=(.55+.6*h-g.y)*(1-Math.exp(-dt*7))}else if(back){const k=t-back.t;g.x-=(2.5+9*k)*dt;g.y=(.75+.9*back.k)*Math.max(0,1-(k/1.7)**2);if(k>1.7){back=null;g.y=0}}else{g.y*=Math.exp(-dt*(awake?2.8:9));if(awake&&g.y>.01)g.x+=3.5*dt}}
   // 땅에 뻗는 잔뿌리의 빛
   {const k=rt0==null?-1:t-rt0,g=X.rt.value;if(k<0)g.set(-1,0,0,0);else g.set(2.2+2.3*Math.min(k,60),Math.min(1,k/3),Math.max(0,Math.min(1,1.9-k*.15)),0);if(up>0){const a=t-mk0;up=a<.35?1-(1-a/.35)**3:Math.exp(-(a-.35)*.6)*(1-Math.min(1,a/2.4)**3);ls=Math.min(1,(2.4-a)*2.5);if(a>2.4)up=ls=0}g.w=Math.max(0,up)}
   if(charge&&act.charge===0)charge=0;X.hk.value=awake?0:hush;
   // 숨: 들숨이 조금 빠르고 날숨이 길다. 4 초
   const p=(((t-ph0)%4+4)%4)/4,idle=p<.42?act.ease.inOut(p/.42):1-act.ease.inOut((p-.42)/.58);if(awake&&(!wv.on||t-wv.t0>2.1))brS.to=-.30+.75*idle;else if(!awake)brS.to=-hush*.55+hush*.10*Math.sin(t*5.2);X.br.value=brS.step(dt);
   // 결을 달리는 빛: 뿌리에서는 천천히, 밑동을 지나며 빨라진다
   if(wv.on){{const k_=act.t-wv.t0;wv.v+=k_<1.7?(3.0-wv.v)*(1-Math.exp(-dt*5)):5.5*dt}   // 손닿은 자리에서 확 번지고, 줄기에서 천천히 머물다, 가지로 가며 다시 빨라진다
    wv.w+=wv.v*dt;X.wD.value.y=wv.w;const k=act.t-wv.t0;X.wD.value.w=Math.max(0,Math.min(1,1.9-k*.30));X.born.value=Math.max(0,k-.2);X.em.value=Math.max(0,Math.min(1,(k-1)/.9));if(k>8){wv.on=false;wv.w=999;X.wD.value.set(-1,999,1,0)}}else if(awake&&X.born.value<50)X.born.value+=dt
   if(tv.on){const k=act.t-tv.t,T=tv.slow?8:2.4;tv.w=tv.slow?1.7*k+.18*k*k:2.6*k+1.1*k*k;X.tD.value.y=tv.w;X.tD.value.z=tv.a*Math.max(0,1-k/T)*Math.min(1,.4+k*6);if(k>T){tv.on=false;X.tD.value.z=0}}
   // 깨어난 뒤에도 이따금 물이 오르듯 뿌리에서 가지로 빛이 한 번 지나간다
   if(awake&&!wv.on&&!tv.on&&bones.length&&t>nxP){if(nxP){const L=bones.filter(o=>o.s<-5),b=L[Math.floor(Math.random()*L.length)];ori(X.tO,X.tD,b);tv.on=true;tv.slow=true;tv.t=t;tv.a=.62;if(D<30)act.sfx('spirit_hum',{pos:base,gain:.16})}nxP=t+(nxP?13+Math.random()*7:6)}
   // 걷는 이를 알아챈다
   const L=awake?Math.max(0,Math.min(1,(18-D)/7)):0,k=L/Math.max(D,.5);lnX.to=(c.x-base.x)*k;lnZ.to=(c.z-base.z)*k;X.ln_.value.set(lnX.step(dt),0,lnZ.step(dt));
   // 다가온 이에게 넋 한 줄기가 와서 한 바퀴 돌고 간다. 들어설 때 한 번, 머물면 이따금 다시
   {const v=X.vs.value,n=X.vt.value,in_=awake&&D<13.5&&act.cur==='forest';if(vk!=null){n.x+=dt;const f=1-Math.exp(-dt*2.6);v.x+=(c.x-v.x)*f;v.y+=(c.y-v.y)*f;v.z+=(c.z-v.z)*f;if(n.x>12){vk=null;v.w=-9;vNext=t+26+Math.random()*14}}
    else if(in_&&X.born.value>5.5&&t>vNext){let m=1e9;for(let i=0;i<6;i++){const d=wayJ(i,tmp).distanceTo(c);if(d<m){m=d;vk=i}}v.set(c.x,c.y,c.z,vk);n.set(0,Math.atan2(base.z-c.z,base.x-c.x),0,0);act.after(1.6,()=>act.sfx('spirit_hum',{pos:act.eye.clone().addScaledVector(act.dir,2),gain:.22,pitch:1.5}))}
    if(in_&&!near0)vNext=Math.min(vNext,t+.8);
    // 다가선 순간: 나무 쪽에서 잎이 이쪽으로 한 번 일렁인다(이 바람에는 넋이 흩어지지 않는다)
    if(in_&&!near0&&X.born.value>7&&t>nxN){nxN=t+15;const o=base.clone();o.y+=7;act.wind(o,c.clone().sub(o),.26);act.sfx('leaves',{pos:o,gain:.35})}
    near0=awake&&D<(near0?17:13.5)&&act.cur==='forest'}
   sca.step(dt);sca.x=Math.max(0,sca.x);X.sc_a.value.w=Math.min(1.6,sca.x)}}}
