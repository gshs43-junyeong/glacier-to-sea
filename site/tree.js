// 숲 나무: 거리 따라 세 단계(가까운 형상, 가벼운 형상, 그림판)를 인스턴스로 그리고 디더로 섞는다. 원본은 trees.py, 그림판은 treetest.html?bake
// 쓰는 법: const A=await loadTrees('');  const T=makeTrees(A,U,자리목록,{...});  S.add(T.group);  매 장면 그리기 전에 T.tick(시간,카메라);  버릴 때 T.dispose();A.dispose()
//   U: mats.js 의 U (sun, under, time). 자리: [종류, x,y,z(three 좌표, 밑동), 크기, 돌림, 하늘빛 r,g,b]
//   opt.uniforms {sd,scol,...}  해 방향과 색(없으면 U.sun 과 기본색)      opt.glsl  real.js 의 COM(그 안의 sunv 로 구운 그림자를 쓴다)
//   opt.cast {R,center,size,res,depth}  나무 그림자를 한 번 그려 쓴다. 땅에도 얹으려면 T.cast.glsl 의 treeShadow(P) 와 T.cast.uniforms
//   opt.mirror  층 번호. 못 반사에 그림판만 비친다      opt.lod [가까움 안,밖,중간 안,밖] m
import * as THREE from 'three';
import {load,blob} from './zpk.js';
import {AIR,SHADOW} from './mats.js';
import {FIELD} from './act/field.js';
import {BODY} from './act/field.js';
import {REACH,FADE,HI,CAP_,KIND,sprigGeo,cardsOf,SV,SF} from './sprig.js';
export {SHADOW};
export const VIEWS=8,IW=128,IH=256,ICOL=16,IROW=6;   // 그림판: 나무마다 8방향, 한 칸 128x256
export const LOD=[21,25,66,74];                      // 가까움<->중간, 중간<->그림판 이 바뀌는 거리(m). 안쪽 값에서 들어오고 바깥 값에서 나간다
// ---------- 텍스처: 밉맵마다 알파가 덮는 비율을 지켜 멀리서 잎이 앙상해지지 않게 한다
// 사파리 16.4~16.6 의 OffscreenCanvas 에는 WebGL 이 없다(17 부터 있다). 그때는 보통 캔버스를 쓴다
async function pixels(url){const b=await createImageBitmap(await blob(url),{premultiplyAlpha:'none',colorSpaceConversion:'none'}),g=(self.OffscreenCanvas&&new OffscreenCanvas(1,1).getContext('webgl2'))||Object.assign(document.createElement('canvas'),{width:1,height:1}).getContext('webgl2'),t=g.createTexture(),w=b.width,h=b.height,d=new Uint8Array(w*h*4);
 g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,b);g.bindFramebuffer(g.FRAMEBUFFER,g.createFramebuffer());g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,d);b.close();g.getExtension('WEBGL_lose_context')?.loseContext();return{d,w,h}}
function mipped({d,w,h},cells,levels,cover=true){
 const M=[{data:d,width:w,height:h}],ref=cover&&cells.map(([x,y,cw,ch])=>{let n=0;for(let j=y;j<y+ch;j++)for(let i=x;i<x+cw;i++)if(d[(j*w+i)*4+3]>127)n++;return n/(cw*ch)});let s=d;
 for(let l=1;l<levels;l++){const W=w>>l,H=h>>l,pw=W*2,o=new Uint8Array(W*H*4);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const a=(j*2*pw+i*2)*4,q=[a,a+4,a+pw*4,a+pw*4+4],k=(j*W+i)*4;let A=0,r=0,g=0,b=0;for(const p of q){const v=cover?s[p+3]+2:1;A+=v;r+=s[p]*v;g+=s[p+1]*v;b+=s[p+2]*v}o[k]=r/A+.5;o[k+1]=g/A+.5;o[k+2]=b/A+.5;o[k+3]=(s[q[0]+3]+s[q[1]+3]+s[q[2]+3]+s[q[3]+3])/4+.5}
  s=o;const f=cover?o.slice():o;if(cover)cells.forEach(([x,y,cw,ch],c)=>{x>>=l;y>>=l;cw>>=l;ch>>=l;const N=new Uint32Array(256);for(let j=y;j<y+ch;j++)for(let i=x;i<x+cw;i++)N[o[(j*W+i)*4+3]]++;let t=255,n=0;const want=ref[c]*cw*ch;while(t>12&&n+N[t]<want)n+=N[t--];const k=Math.max(1,127/t);for(let j=y;j<y+ch;j++)for(let i=x;i<x+cw;i++){const p=(j*W+i)*4+3;f[p]=Math.min(255,f[p]*k)}});M.push({data:f,width:W,height:H})}
 const t=new THREE.DataTexture(d,w,h,THREE.RGBAFormat);t.mipmaps=M;t.generateMipmaps=false;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;t.onUpdate=()=>{for(const m of M)m.data=null;t.image.data=null;t.onUpdate=null};return t}
const LC=(w,h)=>[...Array(8)].map((_,i)=>[i*w/8,0,w/8,h/2]).concat([...Array(4)].map((_,i)=>[i*w/4,h/2,w/4,h/2]));
export async function loadTrees(dir='',imp=true){
 const [z,c,n,b,hw_,ia,ib,l1,l1n]=await Promise.all([load(dir+'trees.png'),pixels(dir+'leaf_c.webp'),pixels(dir+'leaf_n.webp'),pixels(dir+'bark.webp'),pixels(dir+'heart.webp'),imp&&pixels(dir+'tree_a.webp'),imp&&pixels(dir+'tree_b.webp'),imp&&pixels(dir+'leaf1.webp'),imp&&pixels(dir+'leaf1_n.webp')]),J=z.info.trees,own=[];
 J.forEach((t,i)=>{t.i=i;t.geo=[0,1].map(l=>z.meshes.find(m=>m.name===t.name+'_'+l).geo)});
 {const d=new b.d.constructor(b.d.length+hw_.d.length);d.set(b.d);d.set(hw_.d,b.d.length);b.d=d;hw_.d=null}   // 넷째 겹은 통나무 안벽의 썩은 심재
 const bk=new THREE.DataArrayTexture(b.d,b.w,b.w,4);bk.wrapS=bk.wrapT=THREE.RepeatWrapping;bk.minFilter=THREE.LinearMipmapLinearFilter;bk.magFilter=THREE.LinearFilter;bk.generateMipmaps=true;bk.anisotropy=2;bk.needsUpdate=true;bk.onUpdate=()=>{bk.image.data=null;bk.onUpdate=null};
 const cells=[...Array(ICOL*IROW)].map((_,i)=>[i%ICOL*IW,(i/ICOL|0)*IH,IW,IH]),T={lc:mipped(c,LC(c.w,c.h),7),ln:mipped(n,[],6,false),bk,...(imp?{ia:mipped(ia,cells,6),ib:mipped(ib,cells,5,false),l1:mipped(l1,[],7,false),l1n:mipped(l1n,[],7,false)}:{})};T.lc.anisotropy=2;own.push(...Object.values(T));   // 비스듬한 카드는 어차피 걷히므로(al) 두 번이면 된다
 return{trees:J,tex:T,own,dispose(){own.forEach(t=>t.dispose());J.forEach(t=>t.geo.forEach(g=>g.dispose()))}}}
// ---------- 셰이더
export const NO=`uniform vec3 sd,scol;uniform float time;uniform vec2 selfK;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+1.),f.x),f.y),f.z);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
// 빛: 하늘빛 + 해 x 그림자 + 잎을 통과한 빛. T: 하늘이 트인 정도, sv: 제 잎이 해를 가리고 남은 몫
export const LIT=`vec3 lit(vec3 a,vec3 n,vec3 V,vec3 P,vec3 I,float TT_,float sv,float ao,float leaf,float tl){float T;
 float vis=sunT(P,vec3(0.,.5,0.)+sd*2.)*mix(1.,smoothstep(selfK.x,selfK.y,sv),mix(.92,.55,1.-leaf));vec3 S=mix(scol,vec3(4.,2.55,1.35),smoothstep(328.,352.,P.x))*vis;float nl=dot(n,sd);
 T=mix(.27,.38,leaf);T+=(1.-T)*pow(max(TT_,0.),.65);vec3 amb=I*T*mix(mix(.45,.68,leaf),1.05,n.y*.5+.5)*mix(vec3(1.),mix(vec3(1.08,1.,.78),vec3(.95,1.05,.74),leaf),1.-T)+scol*vec3(.046,.044,.028)*(.65-.35*n.y);
 vec3 c=a*(amb*ao+S*mix(ao,1.,.15)*mix(max(nl,0.),max(nl*.80+.08,0.),leaf));
 float tr=pw4(max(dot(-V,sd),0.));c+=leaf*a*vec3(1.02,1.30,.26)*S*tl*(.05+.42*max(-nl,0.)+.52*tr)*mix(.35,1.,ao);
 vec3 hv=normalize(V+sd+1e-4);float f=pw4(max(1.-max(dot(n,V),0.),0.));float gh=max(dot(n,hv),0.),g2=gh*gh,g22=pw5(g2)*pw5(g2)*g2;c+=(S*mix(g22*.022,g22*g22*.085*step(0.,nl),leaf)+I*T*(.012+.045*f))*ao*mix(.35,1.,leaf);return c;}
`;
const TRUNK=`\n#define TRUNK(h) ((h)*(h)/((h)+14.)*.085)
float lean(vec3 p){float h=max(p.y,0.);return p.x*mix(1.,p.x>0.?.62:1.16,smoothstep(.5,3.,h))-.40*h*h/(h+4.);}\n`;   // 높이마다 줄기가 밀리는 정도. lean: 형태 번호에 10 을 더한 바닷가 나무는 뭍(-x)으로 눕고 바다 쪽 가지가 짧다
const VS=FIELD+BODY+TRUNK+`attribute vec4 iA,iB;attribute vec3 iL;
#if SPR
${SV}#else
attribute vec4 col;attribute vec3 irr;
#endif
#if NCUT
attribute vec3 cc;
#endif
varying vec3 P,N,I,O;varying vec4 K;varying vec3 T;varying vec4 G;uniform float time;
#if CAP==0&&LODI<2
varying float Fl;
#endif
void main(){
#if CAP==0&&LODI<2
 Fl=0.;
#endif
#if SPR
 SPRIG_IN
#else
 vec3 pos0=position,nor0=normal,irr0=irr;vec4 col0=col;
#endif
 float qf=floor(iB.x/6.2831853+1e-4),ln=step(9.5,qf);qf-=10.*ln;float mi=mod(qf,2.),tw=(floor(qf*.5)-2.)*.065;   // 돌림에 더한 바퀴 수가 형태 번호다: 홀수면 좌우를 뒤집고, 높이에 따라 비튼다
 float f=irr0.y,an=iB.x+tw*pos0.y*iA.w,c=cos(an),s=sin(an);vec3 p=pos0*iA.w,q=nor0,k=col0.yzw*2.-1.;if(mi>.5){p.x=-p.x;q.x=-q.x;k.x=-k.x;}mat3 m=mat3(c,0.,-s,0.,1.,0.,s,0.,c);
 float h=p.y;vec2 w=vec2(sin(time*.62+iA.x*.31+iA.z*.23),cos(time*.51+iA.z*.37+iA.x*.17))*.0016*h*h*.12+f*(vec2(sin(time*1.35+p.x*.9+iA.x+p.y*.7),cos(time*1.12+p.z*.9+iA.z+p.y*.6))*.030+vec2(sin(time*3.3+p.x*5.+p.y*3.),cos(time*2.9+p.z*5.+p.y*4.))*.008);
 p=m*p;if(ln>.5)p.x=lean(p);p.xz+=w;p.y+=f*sin(time*1.7+p.x*1.3+p.z)*.014;P=iA.xyz+p;
#if CAP==0&&LODI<2&&SPR==0
 if(irr0.x>.001&&f<.001&&h<1.){float fl_=exp(-max(h,0.)*6.5)*(.045+.030*sin(pos0.x*31.+pos0.z*23.+iB.y*40.));P.xz+=normalize((m*q).xz+1e-5)*fl_;}
#endif
#if CAP==0
 if(gOn>.5){   // 줄기는 나무 하나가 통째로 느리게(약 .3 Hz), 잎가지는 저마다 빠르게(약 1.2 Hz) 흔들린다
  vec3 l_=sway(P,7.2+1.3*sin(iA.x+p.y*.4)),t_=sway(iA.xyz+vec3(0.,min(h,5.),0.),2.);float a_=length(l_);P.xz+=t_.xz*TRUNK(h);P+=l_*f*(.40/(1.+.65*a_));P.y+=f*min(a_,1.6)*.045*sin(tF*(12.+5.*irr0.z)+p.x*4.+p.z*5.+p.y*2.);
#if LODI<2
  // 가지 층: 줄기에서 먼 가지일수록 층째로 밀렸다 되튄다(약 .5 Hz, 층마다 조금씩 다르게). 잎만 떨지 않고 나무의 덩치가 출렁인다
  float br_=smoothstep(.45,3.2,length(p.xz))*smoothstep(.6,2.2,h);if(br_>0.){vec3 m_=sway(P,3.2+.7*sin(h*1.9+iA.x));float c_=length(m_);P+=m_*br_*(.20/(1.+.40*c_));P.y-=br_*.10*(1.-exp(-c_*c_*.35));}
  if(f>.01){float n_=.75+.75*sin(P.x*1.7+P.y*2.3)*sin(P.z*2.1-P.y*1.4+iA.x);Fl=smoothstep(.45+n_,1.6+n_*1.2,length(gust(P)));}   // 파면이 지나는 잎은 한 번 뒤집혀 허연 뒷면을 보인다
#endif
 }
#endif
#if CAP==0&&LODI==0
 // 걷는 몸이 스치는 낮은 가지: 지나가는 쪽으로 딸려 왔다가 튕겨 돌아가며 떤다. 줄기는 f 가 0 이라 그대로 있다. 끝(f 가 큰 곳)일수록 늦다
 if(bodyS.w>.5&&f>.01){float hy=P.y-bodyS.y,hw_=smoothstep(.05,.5,hy)*smoothstep(3.9,2.5,hy);if(hw_>0.&&abs(P.x-bodyS.x)+abs(P.z-bodyS.z)<8.5){vec4 b_=wake(P,1.,f*.09+fract(irr0.z*7.3)*.05)*hw_;float a_=length(b_.xy),v_=min(length(b_.zw)*.16,1.);
  // 줄기 쪽에 붙은 가지는 늘어나지 않는다: 옆으로는 줄기를 축으로 돌고, 길이 쪽으로 밀리면 거의 안 늘어나는 대신 끝이 내려간다
  vec2 d_=b_.xy*f*.60/(1.+.40*a_);float r_=max(length(p.xz),.15);vec2 u_=p.xz/r_,e_=vec2(-u_.y,u_.x);float dt_=dot(d_,e_),dr_=dot(d_,u_);dt_=dt_/sqrt(1.+dt_*dt_/(r_*r_));P.xz+=e_*dt_+u_*(dr_*.30-.5*dt_*dt_/r_);P.y+=-abs(dr_)*.30-dt_*dt_*.18+f*v_*.05*sin(tF*17.+irr0.z*40.+p.x*3.);P.xz+=f*v_*.035*vec2(sin(tF*21.+irr0.z*60.+p.y*4.),cos(tF*18.+irr0.z*50.+p.y*3.));}
  P+=part(P,1.05)*smoothstep(.02,.3,f);}
#endif
 O=pos0;N=m*q;I=iL;K=vec4(col0.x,m*k);float id=floor(irr0.x*255.+.5);T=vec3(uv*(id>.5?16.:1.),id);
#if SPR
 Lf=lf;Lt=lfT[int(iB.z+.5)];
#endif

 G=vec4(iB.w,0.,irr0.z,iB.y);
#if NCUT||SPR
 // 가까운 잎 카드와 잎 한 장짜리 잔가지는 카드의 뿌리에서 잰 거리로 서로 갈린다
 {
#if SPR
 vec3 r0=sA.xyz;
#else
 vec3 r0=cc;
#endif
 float an0=iB.x+tw*r0.y*iA.w,c0=cos(an0),s0=sin(an0);r0*=iA.w;if(mi>.5)r0.x=-r0.x;r0=vec3(c0*r0.x+s0*r0.z,r0.y,c0*r0.z-s0*r0.x);if(ln>.5)r0.x=lean(r0);r0+=iA.xyz;G.y=smoothstep(NEAR0,NEAR0-NEAR1,distance(cameraPosition,r0));
#if SPR
 rl_*=smoothstep(0.,.55,G.y)*.98+.02;   // 갈릴 때 비쳐 보이는 점무늬 대신, 잎이 잎자루 끝에서 자라나고
#else
 if(G.y>.4)P=mix(P,r0,smoothstep(.40,1.,G.y));   // 카드는 그 잎 뒤에서 뿌리로 오므라든다
#endif
 }
#endif
#if SPR
 // 잎은 잎자루를 축으로 저마다 떨고, 몸이나 바람이 닿으면 크게 팔랑인다
 {float fl_=Lf.z*Lf.w*sA.w*iA.w*(1.-step(.5,Lf.w))*smoothstep(0.,.55,G.y),ph_=Lf.x*40.+irr0.z*23.,v1_=0.;
 if(bodyS.w>.5&&abs(P.x-bodyS.x)+abs(P.z-bodyS.z)<8.5)v1_=min(length(wake(P,1.,.05+Lf.x*.10).zw)*.22,1.);
 N=normalize(N);rl_*=iA.w;if(mi>.5)rl_.x=-rl_.x;float A_=((.03+.06*min(length(w),1.))*sin(time*(1.7+Lf.x*2.)+ph_)+v1_*.62*sin(tF*(15.+9.*Lf.x)+ph_));P+=m*rl_*cos(A_)+N*fl_*sin(A_);
 vec3 sl_=sd*m;if(mi>.5)sl_.x=-sl_.x;Sl=vec3(dot(sl_,Sx),dot(sl_,sD.xyz),dot(sl_,sU.xyz));Sq=position;}
#endif
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
#if NCUT
 if(G.y>=1.)gl_Position=vec4(0.,0.,-2.,1.);
#endif
}`;
const FS=`varying vec3 P,N,I,O;varying vec4 K;varying vec3 T;varying vec4 G;
#if CAP==0&&LODI<2
varying float Fl;
#endif
uniform sampler2D lc,ln;uniform highp sampler2DArray bk;uniform vec3 leafT,b0,b1;uniform float moss,hw,tl;uniform vec3 cr,cd;
void main(){
#if CAP==0
 float dz=ign(gl_FragCoord.xy);if(LODI==0?dz<G.x:G.x<1.?dz>=G.x:dz<G.x-1.)discard;
#endif
 vec2 dx=dFdx(T.xy),dy=dFdy(T.xy);vec3 Px=dFdx(P),Py=dFdy(P),n=normalize(N+1e-5),V=normalize(cameraPosition-P),a;float lg=-1.,al=1.,ao,leaf=T.z<.5?1.:0.,thin=1.,shd=1.;
 float det=dx.x*dy.y-dx.y*dy.x;vec3 Tg=normalize((Px*dy.y-Py*dx.y)*sign(det)+1e-9),Bt=normalize((Py*dx.x-Px*dy.x)*sign(det)+1e-9);
 if(leaf>.5){float nb_=1.;vec4 t=textureGrad(lc,T.xy,dx,dy);vec2 g1=dx*vec2(2560.,1280.),g2=dy*vec2(2560.,1280.);float d1=dot(g1,g1),d2=dot(g2,g2),lv=.5*log2(max(d1,d2)+1e-8),sf=clamp(.12+.21*lv,.08,.66);al=clamp((t.a*(1.+.35*sf)-.5)/max(fwidth(t.a),sf)+.5,0.,1.);al+=(ign(gl_FragCoord.xy+floor(G.z*255.)*vec2(17.3,5.7))-.5)*sf*.9*min(1.,5.*al*(1.-al));   // 겹친 카드가 같은 표본만 덮어 비쳐 보이지 않게 카드마다 흩뜨린다
#if CAP>0
  if(al<=fract(ign(gl_FragCoord.yx+G.z*61.)+.37))discard;al=1.;
#endif
  vec3 gn=normalize(cross(Px,Py)+1e-12);al*=smoothstep(.07,.30,abs(dot(gn,V)));
#if CAP==0&&LODI==0
 al*=smoothstep(.45,1.25,distance(cameraPosition,P));   // 코앞의 카드는 크게 번지기 전에 걷힌다
#endif
  if(al<.06)discard;vec4 m=textureLod(ln,T.xy,lodT(d1,d2)-11.32);ao=m.z*m.z*1.15*mix(.60,1.12,smoothstep(.05,.90,m.a));thin=.10+1.45*m.a;
#if CAP==0&&LODI==0
  {float c_=smoothstep(9.,3.5,distance(cameraPosition,P));ao=mix(ao,1.02,.26*c_);nb_=1.+.34*c_*(1.-smoothstep(-.1,.4,dot(n,sd)));}   // 가까운 가지의 그늘진 쪽: 땅과 둘레 잎에서 되비친 빛
#endif
    // 잎이 겹친 안쪽은 어둡고 바깥 잎은 밝다
 a=t.rgb*t.rgb*leafT*nb_;float r=G.z;a*=mix(.78,1.22,r);a=mix(a,a*vec3(1.30,1.10,.70),smoothstep(.72,1.,fract(r*7.3+G.w))*.45);a*=mix(vec3(.90,.96,1.04),vec3(1.10,1.03,.92),G.w);
#if CAP==0&&LODI<2
  if(Fl>.01){float u_=smoothstep(r*.75,r*.75+.30,Fl);a=mix(a,mix(a,vec3(dot(a,vec3(.35,.5,.15))),.48)*vec3(1.55,1.62,1.50)+vec3(.012,.016,.010),u_*.72);thin*=1.-.45*u_;}
#endif
  vec2 e=(m.xy*2.-1.);n=normalize(n+(Tg*e.x-Bt*e.y)*(gl_FrontFacing?1.:-1.)*.84);}
 else{
  float ly=T.z-1.,dst=distance(cameraPosition,P),nr=0.,Z=ly<.5?.027:ly<1.5?.019:.010;vec2 u=T.xy;
#if CAP==0&&LODI==0
  nr=smoothstep(5.5,1.6,dst);
  if(nr>0.){float h0=textureGrad(bk,vec3(u,ly),dx,dy).z,vz=max(dot(V,n),.38);u-=vec2(dot(V,Tg),dot(V,Bt))/vz*(1.-h0)*Z*nr;}   // 시차: 가까이서 골이 등 뒤로 숨는다
#endif
  vec4 m=textureGrad(bk,vec3(u,ly),dx,dy);lg=smoothstep(.42,.14,m.z);vec3 m3=textureLod(bk,vec3(u.yx*vec2(3.1,2.7)+.37,1.),lodT(dot(dx,dx),dot(dy,dy))+1.58).xyz;float h=m.z,q=vn(O*vec3(1.7,.55,1.7)+ly*9.),q2=vn(O*6.3+3.);
#if CAP==0&&LODI==0
  float lz=dot(sd,n);if(nr>0.&&lz>.02){float hs=textureGrad(bk,vec3(u+vec2(dot(sd,Tg),dot(sd,Bt))/max(lz,.25)*Z*.55,ly),dx,dy).z;shd=1.-nr*(ly<.5?.62:1.)*smoothstep(.06,.34,hs-h);}   // 등이 골에 드리우는 그늘
#endif
  vec2 e=(m.xy*2.-1.)*1.25+(m3.yx*2.-1.)*vec2(.32,-.32)*(ly>1.5?.5:1.);vec3 nb=normalize(n+Tg*e.x-Bt*e.y);
  float hc=mix(.46,h,.62+.38*nr);a=mix(b0*mix(.95,ly<.5?1.65*(.55+.95*m3.z):.60,nr),b1*1.02,smoothstep(.02,.96,hc*.86+(m3.z-.45)*.22+(q-.5)*.22));
  a*=mix(vec3(.80,.92,1.03),vec3(1.14,1.02,.86),q2)*mix(.66,1.34,m.a);
  if(ly>1.5){a=mix(vec3(.048,.042,.034),a,smoothstep(.22,.56,m.a));a=mix(a,vec3(.075,.070,.055),smoothstep(.56,.74,q)*.45);}
  else a=mix(a,a*vec3(1.42,.98,.68),smoothstep(.52,.26,m.a)*(ly>.5?.75:.40));   // 떨어져 나간 자리는 붉은 속껍질
  // 지의류: 마른 등에 붙은 옅은 회녹색 딱지
  float lq=q2*.52+q*.44+(m3.z-.45)*.30+(h-.5)*.16+(ly>1.5?.03:0.);a=mix(a,mix(vec3(.120,.135,.095),vec3(.205,.220,.165),m3.z),smoothstep(.655,.715,lq)*.62*smoothstep(.10,.45,h));
  // 이끼: 밑동에서 기어오르고, 위를 보는 면과 해를 등진 쪽, 껍질 등에 두껍게
  float lo=exp(-max(O.y,0.)*.42),mk=smoothstep(.48,.66,moss*(.36*lo+.28*n.y+.20*(.5-.5*n.z))+q*.50+(h-.5)*.26+(q2-.5)*.36);
  ao=mix(mix(.55,ly<.5?.64:.30,nr),1.06,smoothstep(0.,.62,h));
  if(mk>.004){
   vec3 m2=textureGrad(bk,vec3(T.xy*4.7,1.),dx*4.7,dy*4.7).xyz;float z=m2.z*.62+textureGrad(bk,vec3(T.xy*vec2(9.1,11.),0.),dx*9.,dy*11.).z*.38,z2=clamp(q2*.45+z*.95-.22,0.,1.);
   vec3 mc=mix(vec3(.013,.024,.007),vec3(.082,.108,.027),z2);mc=mix(mc,vec3(.120,.105,.034),smoothstep(.55,.85,q*.6+z*.4)*.35);float m0=mk;mk=smoothstep(.02,.26,mk*1.25-(1.-z)*.62);
   a=mix(a,mc,mk*.96);nb=mix(nb,normalize(n+Tg*(m2.x*2.-1.)*.9-Bt*(m2.y*2.-1.)*.9+(q2-.5)*.3),mk*.85);ao=mix(ao*(1.-.50*smoothstep(.05,.45,m0)),.42+.88*z,mk);a*=mix(1.-.35*smoothstep(.05,.45,m0),1.,mk);shd=mix(shd,1.,mk*.6);}
  // 땅에서 튄 흙이 밑동을 물들인다
  float so=smoothstep(.50,.02,O.y+(q2-.5)*.50+(h-.5)*.22+(m3.z-.5)*.24);a=mix(a,mix(vec3(.030,.022,.014),vec3(.090,.064,.040),m3.z),so*.82);ao*=1.-.40*smoothstep(.45,0.,O.y)-.32*smoothstep(.13+.10*q2,0.,O.y);
  n=normalize(nb);}
 float TT=clamp(K.x+dot(K.yzw,n)*.30,.02,1.),sv=clamp(K.x+dot(K.yzw,sd)*.75,0.,1.)*shd;
#if CAP==1
 gl_FragColor=vec4(sqrt(clamp(a,0.,1.)),1.);
#elif CAP==2
 gl_FragColor=vec4(dot(n,cr)*.5+.5,n.y*.5+.5,TT*mix(.45,1.,ao),dot(P,cd)/hw*.5+.5);
#elif CAP==3
 gl_FragColor=vec4(1.);
#else
 vec3 c_=lit(a,n,V,P,I,TT,sv,ao,leaf,tl*thin);if(lN>0)c_+=lifeG(P,lg,lg<0.?0.:1.)*(.015+a*1.6)*ao;gl_FragColor=vec4(max(air(c_,P),0.),al);
#endif
}`;
const IV=FIELD+TRUNK+`attribute vec4 iA,iB;attribute vec3 iL;varying vec3 P,I,R_,D_;varying vec2 T;varying vec4 G,F;uniform vec4 fr[NT];uniform float time;
void main(){int k=int(iB.z+.5);vec4 z=fr[k];vec2 e=cameraPosition.xz-iA.xz;float l=length(e);e=l>1e-3?e/l:vec2(1.,0.);D_=vec3(e.x,0.,e.y);R_=vec3(e.y,0.,-e.x);T=vec2(position.x,position.y);P=iA.xyz+(R_*(T.x*2.-1.)*z.x+vec3(0.,mix(z.y,z.z,T.y),0.))*iA.w;P.xz+=vec2(sin(time*.62+iA.x*.31+iA.z*.23),cos(time*.51+iA.z*.37+iA.x*.17))*.0002*pow(max(P.y-iA.y,0.),2.);if(gOn>.5){float h=max(P.y-iA.y,0.);P.xz+=sway(iA.xyz+vec3(0.,5.,0.),2.).xz*TRUNK(h);}
 float a=atan(e.y,e.x)+iB.x;{float qf=floor(iB.x/6.2831853+1e-4),ln=step(9.5,qf);qf-=10.*ln;if(ln>.5)P.x=iA.x+lean(P-iA.xyz);float mi=mod(qf,2.),tw=(floor(qf*.5)-2.)*.065;a+=tw*.55*z.z*iA.w;if(mi>.5){a=3.14159265-a;T.x=1.-T.x;R_=-R_;}}a=a/6.2831853*8.;F=vec4(a,float(k),0.,z.w);I=iL;G=vec4(iB.w-1.,z.x*iA.w,0.,iB.y);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
const IF=`varying vec3 P,I,R_,D_;varying vec2 T;varying vec4 G,F;uniform sampler2D ia,ib;
vec2 cel(float v,vec2 q){v=mod(v,8.);float k=floor(F.y+.5);vec2 o=vec2(mod(k,2.)*8.+v,floor(k*.5));return(o+vec2(clamp(q.x,.012,.988),clamp(1.-q.y,.006,.994)))/vec2(16.,6.);}
void main(){
#if MIR==0
 if(ign(gl_FragCoord.xy)>=G.x)discard;
#endif
 float v=floor(F.x),w=F.x-v,x=T.x*2.-1.;vec2 dx=dFdx(T)*vec2(.0625,-.1666667),dy=dFdy(T)*vec2(.0625,-.1666667);
 // 이웃한 두 방향의 그림을 깊이만큼 밀어 맞춘 뒤 섞는다
 float t0=w*.78539816,t1=(w-1.)*.78539816,d0=textureGrad(ib,cel(v,T),dx,dy).a*2.-1.,d1=textureGrad(ib,cel(v+1.,T),dx,dy).a*2.-1.;
 vec2 q0=vec2((x-d0*sin(t0))/cos(t0)*.5+.5,T.y),q1=vec2((x-d1*sin(t1))/cos(t1)*.5+.5,T.y),u0=cel(v,q0),u1=cel(v+1.,q1);w=smoothstep(.12,.88,w);
 vec4 a0=textureGrad(ia,u0,dx,dy),a1=textureGrad(ia,u1,dx,dy);float w0=a0.a*(1.-w)+1e-4,w1=a1.a*w+1e-4,A=w0+w1;float al=clamp((A-.5)/max(fwidth(A),.90)+.5,0.,1.);if(al<.06)discard;
 vec3 b=(textureGrad(ib,u0,dx,dy).xyz*w0+textureGrad(ib,u1,dx,dy).xyz*w1)/A,a=(a0.rgb*w0+a1.rgb*w1)/A;a*=a;a*=mix(vec3(.90,.96,1.04),vec3(1.10,1.03,.92),G.w);vec2 e=b.xy*2.-1.;vec3 n=normalize(R_*e.x+vec3(0.,e.y,0.)+D_*sqrt(max(1.-dot(e,e),.02))),V=normalize(cameraPosition-P);
 float leaf=smoothstep(1.02,1.22,a.g/max(max(a.r,a.b*1.4),1e-3)),Tt=b.z;gl_FragColor=vec4(max(air(lit(a,n,V,P+D_*mix(d0,d1,w)*G.y,I,clamp(Tt*1.08,0.,1.),clamp(Tt*1.02+dot(n,sd)*.42,0.,1.),mix(.45,1.,Tt),leaf,F.w),P),0.),al);}`;
function lowLeaves(J,D,n){const o=[],pts=J.map(t=>{const g=t.geo[0].attributes,p=g.position,r=g.irr,L=[];if(!p.array)return L;for(let i=0;i<p.count;i+=2)if(r.getX(i)<.002&&p.getY(i)<4.6)L.push(i);const s=Math.max(1,Math.floor(L.length/260));return L.filter((_,k)=>k%s===0).map(i=>[p.getX(i),p.getY(i),p.getZ(i)])});
 for(let i=0;i<n;i++){const d=D.subarray(i*11,i*11+11),s=d[3],q=Math.floor(d[4]/6.2831853+1e-4)%10,mi=q%2,tw=(Math.floor(q*.5)-2)*.065;for(const v of pts[d[6]]){const y=v[1]*s;if(y>3.4||y<.3)continue;const an=d[4]+tw*v[1]*s,c=Math.cos(an),k=Math.sin(an),x=v[0]*s*(mi?-1:1),z=v[2]*s;o.push(d[0]+c*x+k*z,d[1]+y,d[2]-k*x+c*z,3)}}return o}
// ---------- 자리 목록: [[종류(이름이나 번호), x,y,z (three 좌표, 밑동), 크기, 돌림(라디안), 하늘빛 r,g,b], ...]
export function makeTrees(A,base,list,opt={}){
 const G=new THREE.Group(),n=list.length,J=A.trees,id=Object.fromEntries(J.map(t=>[t.name,t.i])),layer=opt.layer??1,own=[];
 const U={...base,...(opt.uniforms||{}),...Object.fromEntries(Object.entries(A.tex).map(([k,t])=>[k,{value:t}])),selfK:{value:new THREE.Vector2(...(opt.self||(opt.cast?[.02,.34]:[.12,.62])))}};
 if(opt.cast){U.tsh??={value:null};U.tshM??={value:new THREE.Matrix4()}}U.time??={value:0};U.sd??=base.sun;U.scol??={value:new THREE.Vector3(3.7,2.95,2.15)};
 const head=(opt.glsl?''+opt.glsl+NO.split('\n').slice(1).filter(l=>!(l.startsWith('float h31')&&/float h31/.test(opt.glsl))).join('\n')+'uniform vec2 selfK;\n':'precision highp float;'+FIELD+AIR+NO+(opt.sunv||'float sunv(vec3 P,vec3 n){return 1.;}\n'))+(opt.cast?SHADOW+'float sunT(vec3 P,vec3 n){float s=sunv(P,n);return s>0.?s*treeShadow(P+n*.10):0.;}\n':'float sunT(vec3 P,vec3 n){return sunv(P,n);}\n');
 const mat=(t,l,cap=0)=>{const m=new THREE.ShaderMaterial({uniforms:{...U,leafT:{value:new THREE.Vector3(...t.leaf)},b0:{value:new THREE.Vector3(...t.bark[0])},b1:{value:new THREE.Vector3(...t.bark[1])},moss:{value:t.moss},tl:{value:t.tl},hw:{value:t.hw},cr:{value:new THREE.Vector3()},cd:{value:new THREE.Vector3()}},defines:{LODI:l,CAP:cap,SPR:0,NCUT:!cap&&!l&&t.cards?1:0,NEAR0:REACH.toFixed(2),NEAR1:FADE.toFixed(2)},side:THREE.DoubleSide,alphaToCoverage:!cap,vertexShader:VS,fragmentShader:head+LIT+FS});own.push(m);return m};
 // 자리 자료
 const D=new Float32Array(n*11),k_=new Uint8Array(n);list.forEach((q,i)=>{const k=typeof q[0]==='string'?id[q[0]]:q[0];if(k===undefined||!J[k])throw new Error('모르는 나무 '+q[0]);k_[i]=k;const r=((Math.sin((q[1]*12.9898+q[3]*78.233))*43758.5453)%1+1)%1;D.set([q[1],q[2],q[3],q[4],q[5],r,k,0,q[6]??.42,q[7]??.52,q[8]??.72],i*11)});
 const inst=(src,cap)=>{const g=new THREE.InstancedBufferGeometry();g.index=src.index;for(const a of['position','normal','uv','col','irr','cc'])if(src.attributes[a])g.setAttribute(a,src.attributes[a]);const B=new THREE.InstancedInterleavedBuffer(new Float32Array(Math.max(1,cap)*11),11);B.setUsage(THREE.DynamicDrawUsage);g.setAttribute('iA',new THREE.InterleavedBufferAttribute(B,4,0));g.setAttribute('iB',new THREE.InterleavedBufferAttribute(B,4,4));g.setAttribute('iL',new THREE.InterleavedBufferAttribute(B,3,8));g.instanceCount=0;g.userData.B=B;return g};
 // 가까운 잎가지: 잎 모양마다 자세한 것과 가벼운 것
 const SP=[],SW=27;if(A.tex.l1){J.forEach(t=>{if(KIND[t.name]!==undefined)t.cards??=cardsOf(t.geo[0])});
  const m=new THREE.ShaderMaterial({uniforms:{...U,lfT:{value:J.map(t=>new THREE.Vector4(...t.leaf,t.tl+(KIND[t.name]?10:0)))}},defines:{LODI:0,CAP:0,SPR:1,NCUT:0,NT:J.length,NEAR0:REACH.toFixed(2),NEAR1:FADE.toFixed(2)},side:THREE.DoubleSide,alphaToCoverage:true,vertexShader:VS,fragmentShader:head+SF});own.push(m);
  for(const kind of[0,1])for(const hi of[1,0]){const s=sprigGeo(kind,hi),g=new THREE.InstancedBufferGeometry();g.index=s.index;for(const a in s.attributes)g.setAttribute(a,s.attributes[a]);const B=new THREE.InstancedInterleavedBuffer(new Float32Array(CAP_*SW),SW);B.setUsage(THREE.DynamicDrawUsage);[['sA',4],['sD',4],['sU',4],['sC',4],['iA',4],['iB',4],['iL',3]].reduce((o,[k,n])=>(g.setAttribute(k,new THREE.InterleavedBufferAttribute(B,n,o)),o+n),0);g.instanceCount=0;g.userData.B=B;SP.push({g,B,n:0,kind,hi,tri:s.index.count/3})}
  SP.mat=m}
 const roots=[],rootOf=i=>roots[i]??=(()=>{const o=i*11,C=J[k_[i]].cards,n=C.length/16,R=new Float32Array(n*3),s=D[o+3],q=Math.floor(D[o+4]/6.2831853+1e-4)%10,mi=q%2,tw=(Math.floor(q*.5)-2)*.065;for(let j=0;j<n;j++){const x=C[j*16]*s*(mi?-1:1),y=C[j*16+1]*s,z=C[j*16+2]*s,a=D[o+4]+tw*y,c=Math.cos(a),k=Math.sin(a);R[j*3]=D[o]+c*x+k*z;R[j*3+1]=D[o+1]+y;R[j*3+2]=D[o+2]-k*x+c*z}return R})();
 const cnt=new Uint32Array(J.length);for(const k of k_)cnt[k]++;
 // 걷는 이가 스칠 만한 낮은 잎 자리(act/brush.js 가 읽는다). 정점 셰이더와 같은 뒤집기와 비틀기를 거친 세계 좌표
 if(opt.cast)G.userData.touch=lowLeaves(J,D,n+(opt.touch||0));
 const slots=[];const mesh=(g,m,name,ly=layer)=>{const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.layers.set(ly);o.userData.mk=name;o.visible=false;G.add(o);return o};
 J.forEach((t,k)=>{if(cnt[k])slots[k]=[0,1].map(l=>mesh(inst(t.geo[l],cnt[k]),mat(t,l),'나무 '+t.name+'_'+l))});
 for(const e of SP)e.o=mesh(e.g,SP.mat,'나무 잎가지');if(SP.length)slots[J.length]=SP.map(e=>e.o);
 let far=null,quad=null;if(A.tex.ia){quad=new THREE.BufferGeometry();quad.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,1,1,0,0,1,0],3));quad.setIndex([0,1,2,0,2,3]);
  const im=MIR=>{const m=new THREE.ShaderMaterial({uniforms:{...U,fr:{value:J.map(t=>new THREE.Vector4(t.hw,-.1,t.h,t.tl))}},defines:{NT:J.length,MIR},side:THREE.DoubleSide,alphaToCoverage:true,vertexShader:IV,fragmentShader:head+LIT+IF});own.push(m);return m};
  far=mesh(inst(quad,n),im(0),'나무 그림판');
  if(opt.mirror!=null){const o=mesh(inst(quad,n),im(1),'나무 반사',opt.mirror);o.geometry.userData.B.array.set(D);o.geometry.instanceCount=n;o.visible=n>0}}   // 못 반사에는 그림판만 비친다
 const n0=n+(opt.touch||0);   // 뒤에 붙은 길 밖의 나무는 키가 작은 만큼 일찍 가벼운 형상으로 바꾼다
 const pm=new THREE.Matrix4(),fr=new THREE.Frustum(),sp=new THREE.Sphere(),last=new THREE.Matrix4(),L=opt.lod||LOD,lv=new Float32Array(n).fill(9),seen=new Uint32Array(n);let fno=1,lt=null,busy=true;const st={near:0,mid:0,far:0,tri:0,calls:0};
 // 나무 i 의 카드 가운데 가까운 것만 고른다
 // 후보(REACH 보다 조금 넓게, 가까운 순)는 걸음 .25 m 마다 다시 고른다. 나무 훑기, 줄 세우기, 옮겨 담기를 여러 프레임에 나누고, 그동안은 앞의 후보를 쓴다. 멀리 건너뛰면 한 번에 끝낸다
 const MARG=.62,TC=J.map((t,k)=>!!t.cards),cand={x:1e9,y:0,z:0,n:0,h:new Float32Array(0),r:new Float32Array(0)},job={on:0,x:0,y:0,z:0,i:0,Q:[],m:0,h:new Float32Array(0),r:new Float32Array(0)},STEP=Math.max(40,Math.ceil(n/5));
 const work=()=>{const c=job,Q=c.Q;
  if(c.on===1){const RR=(REACH+MARG)**2,e=Math.min(n,c.i+STEP);for(let i=c.i;i<e;i++){const k=k_[i];if(!TC[k])continue;const o=i*11,T=J[k],s=D[o+3],dx=c.x-D[o],dz=c.z-D[o+2],w=REACH+MARG+T.hw*s;if(dx*dx+dz*dz>w*w||c.y>D[o+1]+T.h*s+REACH+MARG)continue;const R=rootOf(i);for(let j=0,m=R.length;j<m;j+=3){const x=R[j]-c.x,y=R[j+1]-c.y,z=R[j+2]-c.z,d=x*x+y*y+z*z;if(d<RR)Q.push([d,i,j/3,R])}}c.i=e;if(e>=n)c.on=2}
  else if(c.on===2){Q.sort((a,b)=>a[0]-b[0]);const m=Q.length;if(c.h.length<m*5||c.r.length<m*SW){c.h=new Float32Array(m*5+500);c.r=new Float32Array((m+100)*SW)}c.m=0;c.on=3}
  else{const e=Math.min(Q.length,c.m+90);for(let q=c.m;q<e;q++){const[,i,j,R]=Q[q],T=J[k_[i]],o=i*11,h=q*SW,a=j*16;for(let v=0;v<16;v++)c.r[h+v]=T.cards[a+v];for(let v=0;v<11;v++)c.r[h+16+v]=D[o+v];const g=q*5;c.h[g]=R[j*3];c.h[g+1]=R[j*3+1];c.h[g+2]=R[j*3+2];c.h[g+3]=T.cards[a+3]*D[o+3];c.h[g+4]=KIND[T.name]*2}
   c.m=e;if(e>=Q.length){const{h,r}=cand;cand.h=c.h;cand.r=c.r;c.h=h;c.r=r;cand.n=Q.length;cand.x=c.x;cand.y=c.y;cand.z=c.z;Q.length=0;c.on=0}}};
 const near=c=>{const w=Math.hypot(c.x-cand.x,c.y-cand.y,c.z-cand.z);
  if(!job.on&&w>.25){job.on=1;job.i=0;job.x=c.x;job.y=c.y;job.z=c.z;job.Q.length=0}
  if(job.on){if(w>MARG-.04){if(Math.hypot(c.x-job.x,c.y-job.y,c.z-job.z)>.2){job.on=1;job.i=0;job.x=c.x;job.y=c.y;job.z=c.z;job.Q.length=0}while(job.on)work()}else work();if(job.on)busy=true}
  const H=cand.h,X=cand.r;for(let q=0,o=0;q<cand.n;q++,o+=5){const x=H[o]-c.x,y=H[o+1]-c.y,z=H[o+2]-c.z,d=x*x+y*y+z*z;if(d>REACH*REACH)continue;const L=H[o+3];sp.center.set(H[o],H[o+1],H[o+2]);sp.radius=L*1.15;if(!fr.intersectsSphere(sp))continue;const e=SP[H[o+4]+(Math.max(0,Math.sqrt(d)-L*.5)<HI*Math.max(.7,L)?0:1)];if(e.n>=CAP_)continue;const A=e.B.array,g=e.n++*SW,h=q*SW;for(let k=0;k<SW;k++)A[g+k]=X[h+k]}};
 const ord=Uint16Array.from({length:n},(_,i)=>i),od=new Float32Array(n),oc=new THREE.Vector3(1e9,0,0);
 function tick(t,cam,force){const dt=t==null||lt==null?9:Math.max(0,t-lt);lt=t;if(t!=null&&!base.time)U.time.value=t;cam.updateMatrixWorld();pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);if(!busy&&!force&&pm.equals(last))return st;busy=false;last.copy(pm);fr.setFromProjectionMatrix(pm);fno++;
  const c=cam.position,N=[new Uint32Array(J.length),new Uint32Array(J.length)];let f=0;for(const e of SP)e.n=0;Object.assign(st,{near:0,mid:0,far:0,tri:0,calls:0,sprig:0});
  // 가까운 나무부터 그려, 뒤에 가린 잎은 색을 셈하지 않게 한다. 눈이 1.5 m 옮길 때만 차례를 다시 매긴다
  if(oc.distanceToSquared(c)>2.25){oc.copy(c);for(let i=0;i<n;i++){const o=i*11,x=D[o]-c.x,z=D[o+2]-c.z;od[i]=x*x+z*z}ord.sort((a,b)=>od[a]-od[b])}
  for(let r=0;r<n;r++){const i=ord[r],o=i*11,k=k_[i],T=J[k],s=D[o+3],x=D[o],y=D[o+1],z=D[o+2];sp.center.set(x,y+T.h*s*.5,z);sp.radius=Math.hypot(T.h*.5,T.hw)*s;if(!fr.intersectsSphere(sp))continue;
   const d=Math.hypot(c.x-x,c.y-(y+Math.max(0,Math.min(c.y-y,T.h*s))),c.z-z)/Math.sqrt(s)*(i<n0?1:Math.min(2.4,Math.max(1.2,23/(T.h*s)))),was=Math.round(lv[i]),fresh=was>2||seen[i]!==fno-1||dt>2;let to=d<L[0]?0:d<L[1]?(was===0?0:1):d<L[2]?1:d<L[3]?(was===2?2:1):2;if(to===2&&!far)to=1;seen[i]=fno;
   if(fresh)lv[i]=to;else if(lv[i]!==to){lv[i]=to>lv[i]?Math.min(to,lv[i]+dt*2):Math.max(to,lv[i]-dt*2);busy=true}
   const v=lv[i],put=(m,j)=>{const a=m.geometry.userData.B.array;a.set(D.subarray(o,o+11),j*11);a[j*11+7]=v};if(v<1){put(slots[k][0],N[0][k]++);}if(v>0&&v<2)put(slots[k][1],N[1][k]++);if(v>1&&far)put(far,f++)}
  const fin=(m,j,tri)=>{const g=m.geometry,B=g.userData.B;m.visible=j>0;g.instanceCount=j;if(j){B.clearUpdateRanges();B.addUpdateRange(0,j*11);B.needsUpdate=true;st.tri+=j*tri;st.calls++}};
  const fin2=(e,n)=>{e.o.visible=n>0;e.g.instanceCount=n;if(n){e.B.clearUpdateRanges();e.B.addUpdateRange(0,n*SW);e.B.needsUpdate=true;st.tri+=n*e.tri;st.calls++;st.sprig=(st.sprig||0)+n}};
  if(SP.length){near(c);for(const e of SP)fin2(e,e.n)}
  for(let k=0;k<J.length;k++)if(cnt[k])for(const l of[0,1]){fin(slots[k][l],N[l][k],J[k].tri[l]);st[l?'mid':'near']+=N[l][k]}if(far){fin(far,f,2);st.far=f}return st}
 // 해 쪽에서 본 나무 깊이를 한 번 그린다(굽지 않고 땅과 나무에 그림자를 얹을 때). 돌려준 glsl 의 treeShadow(P) 를 쓴다
 function shadow(R,{center,size,res=2048,depth=120}){const s=U.sd.value.clone().normalize(),c=new THREE.OrthographicCamera(-size/2,size/2,size/2,-size/2,0,depth*2);c.position.copy(center).addScaledVector(s,depth);c.up.set(0,1,0);c.lookAt(center);c.updateMatrixWorld();c.layers.set(7);
  const rt=new THREE.WebGLRenderTarget(res,res,{format:THREE.RedFormat,depthTexture:new THREE.DepthTexture(res,res,THREE.UnsignedShortType)});rt.depthTexture.minFilter=rt.depthTexture.magFilter=THREE.LinearFilter;rt.depthTexture.compareFunction=THREE.LessEqualCompare;const S=new THREE.Scene(),tmp=[];
  J.forEach((t,k)=>{if(!cnt[k])return;const g=inst(t.geo[1],cnt[k]);let j=0;for(let i=0;i<n;i++)if(k_[i]===k)g.userData.B.array.set(D.subarray(i*11,i*11+11),j++*11);g.instanceCount=j;const o=new THREE.Mesh(g,mat(t,1,3));o.frustumCulled=false;o.layers.set(7);S.add(o);tmp.push(o)});
  const p=R.getRenderTarget();R.setRenderTarget(rt);R.clear();R.render(S,c);R.setRenderTarget(p);tmp.forEach(o=>{o.material.dispose()});own.push(rt);
  const M=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  return{rt,uniforms:{tsh:{value:rt.depthTexture},tshM:{value:M}},glsl:SHADOW}}
 let cast=null;if(opt.cast){cast=shadow(opt.cast.R,opt.cast);U.tsh.value=cast.uniforms.tsh.value;U.tshM.value.copy(cast.uniforms.tshM.value);cast.uniforms={tsh:U.tsh,tshM:U.tshM}}
 return{group:G,cast,mats:own,own,uniforms:U,slots,far,tick,shadow,stats:st,mat,inst,dispose(){own.forEach(o=>o.dispose());G.children.forEach(o=>o.geometry.dispose())}}}
