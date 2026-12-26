// 바닷가의 두 무리, 물떼새와 모래게의 형상과 셰이더. 새는 lifegeo.js 의 새를 물려받아 긴 부리, 달리는 다리, 흰 날개띠로 바꾼다
import * as THREE from 'three';
import {LIGHT,BIRD_V,BIRD_F,inst,Mesh_} from './lifegeo.js';
const swap=(s,...L)=>{for(const[a,b]of L){const i=s.indexOf(a);if(i<0)throw new Error('바꿀 자리 없음: '+a.slice(0,40));s=s.slice(0,i)+b+s.slice(i+a.length)}return s};
// ---------- 물떼새: 몸은 짧고 날개는 좁고 길다. 접은 날개의 i4 앞 두 칸(비틀림, 휨)을 걸음의 박자와 보폭으로 쓴다
export const WADER_V=swap(BIRD_V,['float WR=ga?1.52:th?.80:1.,FL=ga?.98:th?.80:1.,CH=ga?.86:th?.95:1.,TL=ga?.24:th?.37:.29,FA=ga?.88:th?.92:1.;','float WR=1.06,FL=.96,CH=.68,TL=.22,FA=1.07;'],
 ['(ga?2.3:th?1.25:1.)','3.3'],['(ga?1.25:th?.8:1.)','.52'],['(ga?b*b*8.:b*b*4.)','b*b*7.'],
 ['-vec3(0.,l,0.);float R_=ga?.0095:.0085;','-vec3(0.,l,0.);float st_=i4.y*C,fz=i4.x+s*1.5708;g+=f*cos(fz)*.15*st_+vec3(0.,max(-sin(fz),0.)*.10*st_,0.);float R_=.0078;']);
const c0=BIRD_F.indexOf(' else{float dk='),c1=BIRD_F.indexOf('tr=.30;}}',c0)+9;
export const WADER_F=swap(BIRD_F.slice(0,c0)+` else{vec3 wh=vec3(.70,.69,.65),gy=mix(vec3(.200,.165,.125),vec3(.255,.235,.205),sd_);
  if(pt<.5){float be=smoothstep(.030,-.012,L.y-.05*smoothstep(.22,.40,L.z)+.012*sin(L.z*70.)*nr);vec2 q=vec2(atan(L.x,L.y+.01)*7.,L.z*40.);q.x+=step(1.,mod(q.y,2.))*.5;vec2 f=fract(q)-.5;float dk=smoothstep(.40,.12,length(f*vec2(1.,.8)));
   a=mix(gy*(1.15-.62*dk*nr),wh,be);float br=smoothstep(.10,.18,L.z)*smoothstep(.30,.22,L.z);a=mix(a,gy*1.05,br*.45*(1.-smoothstep(-.02,-.07,L.y)));a=mix(a,wh*.92,smoothstep(.030,.012,abs(L.y-.080+.35*(L.z-.40)))*smoothstep(.33,.37,L.z)*.7);}
  else if(pt<1.5){a=mix(vec3(.06,.05,.042),wh,smoothstep(.35,.8,abs(j)));tr=.3;}
  else{a=und>.5?wh:gy*.92;if(und<.5){if(pt<2.5){a=mix(a,vec3(.045,.038,.034),smoothstep(.85,1.3,j)*.9);a=mix(a,wh,smoothstep(.40,.30,u)*step(j,1.75));a=mix(a,wh*.9,smoothstep(.93,.98,u)*step(j,.9)*.8);}else a=mix(a,wh,smoothstep(.62,.72,abs(u))*step(j,1.8)*(1.-C*.75));a=mix(a,a*.62+.03,C*nr*smoothstep(.3,.0,abs(v))*.8);}else if(pt<2.5)a=mix(a,vec3(.16),smoothstep(.80,1.,u)*step(1.,j)*.7);tr=.42;}}
`+BIRD_F.slice(c1),['if(!ga&&!th)a=mix(a,vec3(.5),smoothstep(.470,.462,L.z)*smoothstep(.040,.046,L.y));',''],[':vec3(.55,.16,.03)',':vec3(.03,.02,.012)'],[':vec3(.36,.075,.065)',':vec3(.030,.028,.026)']);
// ---------- 모래게. 등딱지 너비 1 로 만든다. 앞 +z, 걷는 쪽 ±x
// 부위: 0 등딱지 1 걷는 다리 2 집게팔 3 집게 손바닥 4 집게 손가락 5 눈자루 6 눈알.  q = (마디를 따라간 자리, 다리 번호 또는 손가락, 둘레 각, 좌우)
// i0 = 자리, 너비   i1 = (방향, 걸음 박자, 보폭(부호 = 가는 쪽), 몸 높이)   i2 = (든 집게, 씨앗, 옆으로 기울기, 집게 벌림)   i3 = (땅 기울기 x z, 바람에 엎드림, 모래 먹는 손)
export function crabGeo(max){const M=new Mesh_();
 const rows=[];for(let i=0;i<=6;i++){const u=i/6*Math.PI,sy=Math.cos(u),r=Math.sin(u);rows.push(Array.from({length:13},(_,k)=>{const t=k/12*6.28318,c=Math.cos(t),s=Math.sin(t),e=Math.sign(c)*Math.abs(c)**.72,g=Math.sign(s)*Math.abs(s)**.8,x=.5*e*r**.8*(1+.10*s),z=.40*g*r**.8,y=(sy>0?.20:.17)*Math.sign(sy)*Math.abs(sy)**.8;const n=[x*4,y*20,z*5.5],l=Math.hypot(...n)||1;return M.v([x,y,z],0,[0,0,t,0],n.map(v=>v/l))}))}M.strip(rows);
 const tube=(part,U,k,s,m)=>M.strip(U.map(u=>Array.from({length:m+1},(_,i)=>{const a=i/m*6.28318;return M.v([Math.cos(a),Math.sin(a),0],part,[u,k,a,s],[Math.cos(a),0,Math.sin(a)])})));
 for(const s of[1,-1]){for(let k=0;k<4;k++)tube(1,[0,1,2],k,s,3);tube(2,[0,1,2],0,s,4);
  const P=[];for(let i=0;i<=4;i++){const u=i/4,r=[.05,.13,.17,.155,.09][i];P.push(Array.from({length:7},(_,k)=>{const a=k/6*6.28318,c=Math.cos(a),d=Math.sin(a);return M.v([c*r,-.20+u*.40,d*r*.62],3,[u,0,a,s],[c,(u-.5)*.8,d])}))}M.strip(P);
  for(const f of[0,1]){const R=[0,.5,1].map(u=>Array.from({length:4},(_,k)=>{const a=k/3*6.28318,r=.062*(1-u*.88),o=(f?-1:1)*(.070+.075*Math.sin(u*2.6)-.05*u);return M.v([o+Math.cos(a)*r,.17+u*.30,Math.sin(a)*r*.8],4,[u,f,a,s],[Math.cos(a),0,Math.sin(a)])}));M.strip(R)}
  tube(5,[0,1],0,s,3);const E=[];for(let i=0;i<=3;i++){const u=i/3*Math.PI;E.push(Array.from({length:6},(_,k)=>{const a=k/5*6.28318,n=[Math.sin(u)*Math.cos(a),Math.cos(u),Math.sin(u)*Math.sin(a)];return M.v([n[0]*.040,n[1]*.058,n[2]*.040],6,[0,0,a,s],n)}))}M.strip(E)}
 return inst(M.geo(),max,['i0','i1','i2','i3'])}
const FRAME=`vec3 up_=normalize(vec3(i3.x,1.,i3.y)),f_=normalize(vec3(sin(i1.x),0.,cos(i1.x))-up_*dot(vec3(sin(i1.x),0.,cos(i1.x)),up_)),r_=cross(up_,f_);`;
export const CRAB_V=LIGHT+`attribute vec4 aP,q,i0,i1,i2,i3;varying vec3 P,N,L;varying vec4 K;varying float Vs,Oc;
void main(){float pt=aP.w,s=q.w,H=i1.w,sd2=i2.y,big=(fract(sd2*13.7)>.5?1.:-1.)*s,bz=big>0.?1.:.50;vec3 p=aP.xyz,n=normal;L=p;K=vec4(pt,q.x,sd2,big);Oc=1.;
 float go=i1.z,am=abs(go);
 if(pt<.5){p.y+=.02*sin(time*2.6+sd2*40.)*(1.-min(am*3.,1.));Oc=mix(.35,1.,smoothstep(-.16,.06,aP.y));}
 else if(pt<1.5){float k=q.y,fh=i1.y+3.14159*mod(k,2.)+(s<0.?3.14159:0.)+k*.35,z0=(1.5-k);
  vec3 h=vec3(s*.34,-.04,z0*.155),g=vec3(s*(.90+.10*cos(z0*1.3)+.18*i3.z),-H,z0*.34+s*0.);g.x+=go*.32*cos(fh);g.y+=am*.26*max(-sin(fh),0.);
  vec3 kn=mix(h,g,.46)+vec3(s*.03,.30+.24*(1.-i3.z)*smoothstep(.1,.4,H),0.);vec3 c=q.x<.5?h:q.x<1.5?kn:g,d=normalize(q.x<.5?kn-h:q.x<1.5?g-h:g-kn),e=normalize(cross(d,vec3(0.,0.,1.)));float r=q.x<.5?.060:q.x<1.5?.052:.010;
  p=c+(e*p.x+vec3(0.,0.,1.)*p.y*1.35)*r;n=e*normal.x+vec3(0.,0.,1.)*normal.z;Oc=q.x<.5?.35:q.x<1.5?1.:.7;}
 else if(pt<4.5){float R=big>0.?i2.x:i2.x*.35,ea=(1.-R)*max(0.,sin(i3.w+(s>0.?0.:3.1416)));vec3 sh=vec3(s*.30,-.03,.30),el=mix(vec3(s*(.56+.05*bz),-.04,.50),vec3(s*.74,.20,.42),R),w=mix(vec3(s*(.40+.06*bz),-.10,.66),vec3(s*.86,.62,.46),R);
  w=mix(w,vec3(s*.26,-H+.12,.72),ea*.8);w=mix(w,vec3(s*.12,.02,.52),max(0.,(1.-R)*sin(i3.w+(s>0.?0.:3.1416)-1.4))*.8);
  vec3 a=normalize(mix(vec3(-s*.80,-.10,.45),vec3(s*.18,.95,.22),R)+vec3(0.,-.9,.1)*ea),b=normalize(mix(vec3(.3*s,.9,.3),vec3(-s*.9,.1,.5),R)),c=normalize(cross(a,b));b=cross(c,a);
  if(pt<2.5){vec3 t=q.x<.5?sh:q.x<1.5?el:w,d=normalize(q.x<1.5?el-sh:w-el),e=normalize(cross(d,vec3(.1,1.,.2))),g=cross(d,e);float r=(q.x<.5?.075:q.x<1.5?.085:.06)*mix(.75,1.05,bz);p=t+(e*p.x+g*p.y)*r;n=e*normal.x+g*normal.z;}
  else{if(pt>3.5&&q.y>.5){float o=i2.w*.55,co=cos(o),so=sin(o);vec2 v=p.xy-vec2(-.07,.15);p.xy=vec2(v.x*co-v.y*so,v.y*co+v.x*so)+vec2(-.07,.15);}
   p=w+(b*p.x+a*(p.y+.20)+c*p.z)*1.25*bz;n=b*normal.x+a*normal.y+c*normal.z;}Oc=mix(.75,1.,R);}
 else{float dn=i3.z;vec3 b=vec3(s*.17,.13,.30),t=mix(vec3(s*.21,.40,.33),vec3(s*.40,.14,.31),dn);t.x+=.02*sin(time*1.7+sd2*30.+s);if(pt<5.5){p=mix(b,t,q.x)+vec3(p.x,0.,p.y)*.026;n=vec3(normal.x,0.,normal.z);}else p+=t;}
 // 몸통이 다리 위에서 좌우로 까딱이고, 구멍에 들 때는 앞서는 옆구리부터 기운다
 float ro=i2.z+(pt<.5||pt>1.5?go*.10*sin(i1.y*2.):0.),cr=cos(ro),sr=sin(ro);p.xy=vec2(p.x*cr-p.y*sr,p.y*cr+p.x*sr);n.xy=vec2(n.x*cr-n.y*sr,n.y*cr+n.x*sr);p.y+=H;
 ${FRAME}
 P=i0.xyz+(r_*p.x+up_*p.y+f_*p.z)*i0.w;N=r_*n.x+up_*n.y+f_*n.z;Vs=sun1(i0.xyz+sd*.08+vec3(0.,.05,0.));gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
export const CRAB_F=LIGHT+`varying vec3 P,N,L;varying vec4 K;varying float Vs,Oc;
void main(){vec3 n=normalize(N+1e-5),V=normalize(cameraPosition-P);if(!gl_FrontFacing&&dot(n,V)<0.)n=-n;float pt=K.x,e=K.z,dist=distance(P,cameraPosition),nr=smoothstep(5.,1.,dist);
 vec3 sand=mix(vec3(.40,.31,.205),vec3(.52,.44,.33),e),a=sand;float gl=.35;
 if(pt<.5){vec2 q=L.xz;float m=sin(q.x*19.+4.*sin(q.y*13.+e*9.))*sin(q.y*23.+3.*sin(q.x*11.-e*7.));float v=smoothstep(.10,.6,m);a=mix(sand*.86,vec3(.15,.105,.075),v*.75);a=mix(a,vec3(.60,.52,.41),smoothstep(.25,.5,sin(q.x*47.+e*5.)*sin(q.y*43.))*.5*nr);
  float gr=smoothstep(.035,.0,abs(abs(q.x)-.13-.25*q.y*q.y))*smoothstep(-.3,-.1,q.y);a*=1.-.30*gr;a=mix(a,vec3(.70,.64,.54),smoothstep(-.02,-.12,L.y));gl=.7;}
 else if(pt<1.5){float b=smoothstep(.35,.65,abs(fract(K.y*2.6+e)-.5)*2.);a=mix(sand*.95,vec3(.20,.13,.085),b*.55);a=mix(a,vec3(.13,.08,.05),smoothstep(1.6,2.,K.y));}
 else if(pt<4.5){vec3 cl_=mix(vec3(.74,.60,.42),vec3(.78,.42,.20),smoothstep(.35,.9,fract(e*5.3)));a=mix(sand,cl_,K.w>0.?.92:.35);if(pt>3.5)a=mix(a,vec3(.86,.80,.70),smoothstep(.1,.7,K.y));gl=.6;}
 else if(pt<5.5)a=sand*.8;else{a=vec3(.012,.010,.009);gl=3.;}
 vec3 S=scol*Vs;float nl=dot(n,sd);vec3 A=amb(n)*mix(.55,1.,smoothstep(-.6,.4,n.y))*Oc;vec3 c=a*(S*max(nl*.92+.08,0.)*mix(1.,Oc,.5)+A);
 vec3 h=normalize(V+sd);c+=S*pow(max(dot(n,h),0.),mix(22.,70.,min(gl,1.)))*(.03+.16*min(gl,1.6))*step(0.,nl);float fr=pow(max(1.-max(dot(n,V),0.),0.),4.);c+=skyc(reflect(-V,n))*(.03+.22*fr)*min(gl+.3,1.)*Oc;
 if(lN>0)c+=life(P)*a*.6;gl_FragColor=vec4(max(air(c,P),0.),1.);}`;
// ---------- 땅에 붙는 자국: 구멍과 파낸 모래 알, 그림자.  i0 = 자리, 크기   i1 = (0 그림자 1 구멍, 땅 기울기 x z, 그림자 키 또는 씨앗)
export function markGeo(max){const g=new THREE.InstancedBufferGeometry();g.setAttribute('aP',new THREE.Float32BufferAttribute([-1,-1,1,-1,1,1,-1,1],2));g.setIndex([0,2,1,0,3,2]);return inst(g,max,['i0','i1'])}
export const MARK_V=LIGHT+`attribute vec2 aP;attribute vec4 i0,i1;varying vec3 P;varying vec2 T;varying vec4 K;varying float Vs;
void main(){vec2 e=aP;K=vec4(i1.x,i1.w,1.,1.);float s=i0.w;vec2 o;Vs=sun1(i0.xyz+vec3(0.,.10,0.));
 if(i1.x<.5){vec2 d=-normalize(sd.xz+1e-5),x=vec2(-d.y,d.x);float l=min(i1.w*length(sd.xz)/max(sd.y,.05),s*7.);K.z=l/s;float a=mix(-1.25,1.3+l/s*Vs,e.y*.5+.5);T=vec2(e.x*1.25,a);o=(x*T.x+d*a)*s;}else{T=e;o=e*s;}
 P=i0.xyz+vec3(o.x,.006-(i1.y*o.x+i1.z*o.y),o.y);vec4 m=viewMatrix*vec4(P,1.);m.xyz*=.992;gl_Position=projectionMatrix*m;}`;
export const MARK_F=LIGHT+`varying vec3 P;varying vec2 T;varying vec4 K;varying float Vs;
void main(){float al;vec3 c=vec3(0.);if(K.x<.5){float b=exp(-dot(T,T)*2.6)*.62,w=1.+T.y*.10,u=T.y/max(K.z,.5);float s=exp(-pow(T.x/w,2.)*4.5)*smoothstep(-.3,.3,T.y)*smoothstep(1.,.25,u)*Vs*.55;al=max(b,s)*K.y/max(K.y,.001);if(al<.01)discard;}
 else{float r=length(T),an=atan(T.y,T.x),e=K.y;float ho=smoothstep(.235,.185,r+.02*sin(an*3.+e*9.));vec3 A=amb(vec3(0.,1.,0.)),S=scol*Vs;
  // 파낸 모래: 한쪽으로 부챗살처럼 놓인 작은 알갱이. 물먹은 속모래라 겉보다 어둡다
  vec2 q=T*8.5+e*7.,g=floor(q),f=fract(q)-.5;f-=(vec2(hs(g),hs(g+5.))-.5)*.5;float R=.20+.22*hs(g+9.),d=length(f),fan=smoothstep(-.2,.7,cos(an-e*6.283))*smoothstep(1.02,.55,r)*smoothstep(.22,.32,r);float pe=step(1.-fan*.9,hs(g+2.))*smoothstep(R,R-.10,d);vec3 n=normalize(vec3(f.x,.28,f.y));
  vec3 sa=vec3(.135,.100,.068);c=mix(sa*(A*.8+S*max(sd.y,0.)),sa*1.15*(amb(n)+S*max(dot(n,sd),0.)),pe);float rim=smoothstep(.36,.24,r)*(1.-ho);al=max(pe*.95,max(rim*.55,fan*.30));c=mix(c,vec3(.006,.005,.004)+sa*A*.10*smoothstep(.0,.2,dot(T,vec2(cos(e*6.283),sin(e*6.283)))),ho);al=max(al,ho);if(al<.01)discard;c=air(c,P);}
 gl_FragColor=vec4(max(c,0.),clamp(al,0.,1.));}`;
