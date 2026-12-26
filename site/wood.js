// 숲길의 공기: 잎 사이로 드는 빛줄기, 떠다니는 티끌, 수도교에서 새는 물방울
import * as THREE from 'three';
export function woodAir({H,U,COM,G}){
 const own=[],put=(g,m,o)=>{const x=o?new THREE.Points(g,m):new THREE.Mesh(g,m);x.frustumCulled=false;x.renderOrder=3;x.layers.set(1);G.add(x);own.push(m);return x},rnd=(a,b)=>a+Math.random()*(b-a);
 // 빛줄기: 자리는 pack.py 가 그림자 그림에서 고른다. 땅이 볕을 받는 자리라 해까지 가는 길이 모두 트여 있다
 let beams=null;const S=H.shafts||[];if(S.length){const g=new THREE.InstancedBufferGeometry();g.setIndex([0,1,2,0,2,3]);g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));const a=[];for(let i=0;i<S.length;i+=4)a.push(S[i],S[i+1],S[i+2],S[i+3]);g.setAttribute('a',new THREE.InstancedBufferAttribute(new Float32Array(a),4));g.instanceCount=a.length/4;
  beams=put(g,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,vertexShader:`attribute vec4 a;varying vec3 P,Q;varying float A;uniform vec3 sd;void main(){vec3 c=a.xyz+sd*7.,t=normalize(cameraPosition-c),s=normalize(cross(sd,t));P=a.xyz+sd*(position.y*17.-.4)+s*position.x*a.w*1.5;Q=vec3(position.xy,fract(a.x*3.7+a.z*1.9));float sn=length(cross(sd,t));A=smoothstep(.12,.5,sn)*smoothstep(2.,6.,distance(cameraPosition,a.xyz+sd*clamp(dot(cameraPosition-a.xyz,sd),0.,14.)))*smoothstep(60.,34.,distance(cameraPosition,a.xyz));gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
  fragmentShader:COM+`varying vec3 P,Q;varying float A;uniform sampler2D wn;void main(){float e=1.-abs(Q.x);if(A<.01||e<=0.)discard;float n=textureLod(wn,vec2(Q.x*.055+Q.z*7.,Q.z*3.),2.5).b,m=textureLod(wn,P.xz*.035+vec2(P.y*.03-time*.006,time*.004),3.).b,y=Q.y;vec3 V=normalize(P-cameraPosition);float f=.35+1.9*pow(max(dot(V,sd),0.),5.)+.35*pow(max(-dot(V,sd),0.),3.);
  float k=e*e*smoothstep(.36,.62,n)*smoothstep(.25,.65,m)*smoothstep(.02,.24,y)*smoothstep(1.,.40,y);gl_FragColor=vec4(scol*k*f*A*.050,1.);}`}))}
 // 티끌: 눈 둘레 상자 안에서 되풀이되고, 볕이 닿을 때만 반짝인다
 const n=340,p=[],v=[];for(let i=0;i<n;i++){p.push(rnd(0,14),rnd(0,7),rnd(0,14));v.push(Math.random(),Math.random(),Math.random(),Math.random())}const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));mg.setAttribute('v',new THREE.Float32BufferAttribute(v,4));
 const motes=put(mg,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:COM+`attribute vec4 v;uniform float px;varying float A;void main(){vec3 L=vec3(14.,7.,14.),q=position+vec3(sin(time*.11+v.x*20.)*.9+time*.05,sin(time*.17+v.y*20.)*.5-time*.015*v.w,cos(time*.09+v.z*20.)*.9),c=cameraPosition-L*.5;vec3 P=c+mod(q-c,L);P+=gust(P)*1.8;vec4 m=viewMatrix*vec4(P,1.);float d=-m.z;A=sun1(P)*smoothstep(.4,1.2,d)*smoothstep(7.,4.,d)*(.45+.55*sin(time*(1.+3.*v.w)+v.x*50.));gl_Position=projectionMatrix*m;gl_PointSize=A<.01?0.:clamp(px*(.0030+.0040*v.z*v.z)/max(d,.3),1.,5.);}`,
  fragmentShader:COM+`varying float A;void main(){vec2 e=gl_PointCoord-.5;float d=dot(e,e)*4.;if(d>1.||A<.01)discard;gl_FragColor=vec4(scol*A*(1.-d)*.34,1.);}`}),1);
 // 수도교에서 새는 물
 let drips=null;if(H.leak){const[x,y,z,y0]=H.leak,D=[],E=[];for(let i=0;i<260;i++){const s=i>150,k=Math.floor(rnd(0,7));D.push(x+(k-3)*.21+rnd(-.02,.02),y0+.03,z+Math.sin(k*2.3)*.16);E.push(Math.random(),s?1:0,rnd(0,6.283),y-y0)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(D,3));g.setAttribute('v',new THREE.Float32BufferAttribute(E,4));
  drips=put(g,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:`attribute vec4 v;uniform float time,px;varying float A;varying vec3 P;void main(){float T=sqrt(2.*v.w/9.8);if(v.y<.5){float t=fract(time*.23+v.x)*1./.23;P=position+vec3(0.,v.w-4.9*t*t,0.);A=step(t,T);}else{float t=fract(time*2.1+v.x*9.)*.42;P=position+vec3(cos(v.z)*t*(.4+v.x),1.7*(.5+v.x*.6)*t-4.9*t*t,sin(v.z)*t*(.4+v.x));A=.7*step(position.y,P.y);}vec4 m=viewMatrix*vec4(P,1.);gl_Position=projectionMatrix*m;gl_PointSize=A<.01?0.:clamp(px*(v.y<.5?.030:.012)/-m.z,1.,9.);}`,
  fragmentShader:COM+`varying float A;varying vec3 P;void main(){vec2 e=(gl_PointCoord-.5)*vec2(5.5,2.);float d=length(e);if(d>1.||A<.01)discard;gl_FragColor=vec4(vec3(.32,.40,.42)+scol*sun1(P)*.5,A*(1.-d*d)*.6);}`}),1)}
 return{own,tick(t,c){if(drips)drips.visible=Math.hypot(H.leak[0]-c.x,H.leak[2]-c.z)<38;const h=c.x>200&&c.x<326&&c.y>15;motes.visible=h;if(beams)beams.visible=c.x>188&&c.x<340}}}
// 숲의 바위, 돌, 이끼, 바닥의 가까운 결. 5 m 안에서만 켜지고 새 그림 없이 껍질 그림(bk)과 있는 무늬를 다른 배율로 읽는다. real.js 가 끼워 넣는다
// 바위: 갈라진 틈과 떨어져 나간 조각, 거친 알갱이, 딱지처럼 붙은 지의류
export const ROCKN=`{float nk=smoothstep(5.,2.4,dist);if(nk>0.){vec2 dx=dFdx(P.xy),dy=dFdy(P.xy),dz=vec2(dFdx(P.z),dFdy(P.z));vec2 gx=w.y>.42?vec2(dx.x,dz.x):w.x>w.z?vec2(dz.x,dx.y):dx,gy=w.y>.42?vec2(dy.x,dz.y):w.x>w.z?vec2(dz.y,dy.y):dy;
 vec4 c1=textureGrad(bk,vec3(dq*.41,1.),gx*.41,gy*.41);vec3 c2=textureGrad(rn,dq*5.3,gx*5.3,gy*5.3).xyz;vec2 e=(c1.xy*2.-1.)*.55+(c2.xy-.5)*1.05;vec3 t_=w.y>.42?vec3(e.x,0.,-e.y):w.x>w.z?vec3(0.,-e.y,e.x):vec3(e.x,-e.y,0.);b=normalize(b+t_*nk);
 float cr=smoothstep(.34,.10,c1.z)*smoothstep(.36,.56,h3+(h-.5)*.4)*nk;a*=mix(1.,.66+.68*c2.z,nk)*mix(1.,.80+.40*c1.a,nk);a=mix(a,vec3(.020,.019,.015),cr*.85);cav*=1.-.55*cr;
 float ls=0.;vec3 lc_=vec3(0.);for(int i=0;i<2;i++){float k_=i==0?6.3:11.7;vec2 q=dq*k_+float(i)*4.1,c=floor(q),f=q-c-.5;float r=h31(vec3(c,51.+float(i))),r2=fract(r*71.7);f-=(vec2(r2,fract(r*37.3))-.5)*.36;float d_=length(f)+(c2.z-.5)*.34+(h2-.5)*.22,R_=.14+.18*r2;float s_=smoothstep(R_,R_-.05,d_)*step(r,.46);ls=max(ls,s_);lc_=mix(lc_,mix(mix(vec3(.225,.245,.195),vec3(.30,.31,.28),fract(r*13.)),vec3(.265,.190,.060),step(.40,r))*(.72+.5*smoothstep(R_-.13,R_-.02,d_)),s_);}
 a=mix(a,lc_*(.62+.7*c2.z),ls*nk*(1.-wet)*(1.-cr)*smoothstep(.30,.52,h3+.12*n.y+(h2-.5)*.3)*.85);}}`;
// 다듬은 돌: 닳은 모서리는 밝고 둥글며, 줄눈과 틈은 어둡고 이끼가 낀다. 돌마다 색이 다르다
export const STONEN=`{a*=mix(vec3(.84,.93,1.),vec3(1.16,1.02,.84),smoothstep(.38,.62,h3*.6+k.z*.4));float ed_=smoothstep(2.5,14.,length(fwidth(n))/max(length(fwidth(P)),1e-5))*smoothstep(26.,12.,dist);   // 모서리: 고른 법선이 휘는 곳
 float nk=smoothstep(5.,2.4,dist);
 moss+=.34*smoothstep(.80,.35,k.w)+.10*smoothstep(.55,.35,h3)+ed_*(.30*smoothstep(-.1,.5,n.y)+.14*smoothstep(.45,.62,h3+(h2-.5)*.4));cav*=mix(.62,1.,smoothstep(.2,.8,k.w));
 if(nk>0.){vec2 dx=dFdx(P.xy),dy=dFdy(P.xy),dz=vec2(dFdx(P.z),dFdy(P.z));vec2 gx=w.y>.42?vec2(dx.x,dz.x):w.x>w.z?vec2(dz.x,dx.y):dx,gy=w.y>.42?vec2(dy.x,dz.y):w.x>w.z?vec2(dz.y,dy.y):dy;
  vec4 c1=textureGrad(bk,vec3(dq.yx*.63,1.),gx.yx*.63,gy.yx*.63);vec3 c2=textureGrad(rn,dq*6.1,gx*6.1,gy*6.1).xyz;vec2 e=(c1.yx*2.-1.)*.30+(c2.xy-.5)*1.2;vec3 t_=w.y>.42?vec3(e.x,0.,-e.y):w.x>w.z?vec3(0.,-e.y,e.x):vec3(e.x,-e.y,0.);b=normalize(b+t_*nk);
  float pit=smoothstep(.30,.12,c1.z)*smoothstep(.50,.62,h3+(h2-.5)*.5);a*=mix(1.,(.62+.72*c2.z)*(.84+.32*c1.a),nk);a*=1.-.6*pit*nk;cav*=1.-.4*pit*nk;ed_*=mix(1.,.55+.9*c2.z,nk);}
 float wr=smoothstep(.46,.66,h2*.6+h*.45);a*=1.-ed_*mix(.52,.06,wr)*mix(.55,1.1,smoothstep(.35,.60,h3+(h2-.5)*.3));cav*=1.-.32*ed_*(1.-wr)*smoothstep(.6,-.2,n.y);a=mix(a,a*1.35+vec3(.030,.027,.021),ed_*wr*.75);}`;
// 이끼: 두께를 높이로 보고 가장자리에서 법선을 굴린다
export const MOSSN=`vec2 mq=dq;float mw_=moss*(.55+.75*up2)+(h-.5)*.55+(h3-.5)*.55+.06,nm=smoothstep(5.,2.6,dist),fz=h2,fz2=h;vec2 me=vec2(0.);
 {vec2 X_=vec2(dFdx(P.y),dFdy(P.y)),dx=dFdx(P.xz),dy=dFdy(P.xz);bool t_=w.y>.42,s_=w.x>w.z;vec2 gx=t_?dx:s_?vec2(dx.y,X_.x):vec2(dx.x,X_.x),gy=t_?dy:s_?vec2(dy.y,X_.y):vec2(dy.x,X_.y);
#if KIND==3
 if(hol>.5){gx=hx_;gy=hy_;}
#endif
 if(mm>.004){fz=textureGrad(sn,mq*3.1,gx*3.1,gy*3.1).z;fz2=textureGrad(rn,mq*.8,gx*.8,gy*.8).z;if(nm>0.){vec3 m1=textureGrad(bk,vec3(mq*4.3,1.),gx*4.3,gy*4.3).xyz;vec4 m2=textureGrad(bk,vec3(mq.yx*9.7+.3,1.),gx.yx*9.7,gy.yx*9.7);me=(m1.xy*2.-1.)*.9+(m2.yx*2.-1.)*.7;fz=mix(fz,clamp(m1.z*.62+m2.z*.55-.10+(fz-.5)*.6,0.,1.),nm);}}}`;
export const MOSSB=`{vec3 t_=w.y>.42?vec3(me.x,0.,-me.y):w.x>w.z?vec3(0.,-me.y,me.x):vec3(me.x,-me.y,0.);vec3 mb_=normalize(n+vec3(fz-.5,0.,fz2-.5)*.5+t_*nm*.8);
 if(nm>0.){float mh=smoothstep(.46,.74,mw_)*.022;vec3 X_=dFdx(P),Y_=dFdy(P),r1=cross(Y_,n),r2=cross(n,X_);float dt=dot(X_,r1);vec3 g_=(dt<0.?-1.:1.)*(dFdx(mh)*r1+dFdy(mh)*r2)/max(abs(dt),1e-9);g_*=min(1.,1.3/max(length(g_),1e-4));mb_=normalize(mb_-g_*nm);float sh_=smoothstep(.36,.50,mw_)*(1.-mm)*nm;a*=1.-.5*sh_;cav*=1.-.35*sh_;a*=mix(1.,.45+.95*fz,mm*nm);}
 b=normalize(mix(b,mb_,mm*.88));cav=mix(cav,mix(.72,.45,nm)+mix(.5,.85,nm)*fz,mm);}`;
// 숲 바닥: 바늘잎과 낙엽, 잔가지, 흙 부스러기, 다져진 흙길과 젖은 자리. real.js 의 KIND 1 안에서 쓴다
export const FLOOR=`{vec4 lz=texture(bk,vec3(vec2(P.x*.8+P.z*.6,P.z*.8-P.x*.6)*.62,1.));float na=tex1(sn,P.xz*1.7).z,nc=na*.5+lz.z*.5,big=tex1(rn,P.xz*.052+.6).z,edge=4.*path*(1.-path);
 vec3 li=mix(vec3(.034,.023,.014),vec3(.128,.080,.043),smoothstep(.28,.72,nc)*(.55+.6*h2));li=mix(li,vec3(.165,.120,.066),smoothstep(.52,.80,lz.a)*.45);
 float nf=smoothstep(11.,4.,dist),ny=smoothstep(5.2,2.6,dist);b=normalize(b+vec3(lz.x-.5,0.,.5-lz.y)*1.1*nf*(1.-.6*path));
 float wp=smoothstep(.54,.68,big+(h2-.5)*.25)*smoothstep(.4,.9,path);
 float tr_=path*(.55+.45*smoothstep(.30,.62,big+(h2-.5)*.4));vec3 so=mix(vec3(.056,.042,.028),vec3(.180,.138,.094),h2*.5+h*.25+na*.25);so=mix(so,so*vec3(.50,.47,.45),wp);a=mix(li,mix(so,li,.22),tr_*.90);
 if(nf>0.){for(int i=0;i<2;i++){float k_=i==0?6.5:9.7;vec2 q=P.xz*k_+float(i)*3.3,c=floor(q),f=q-c-.5;vec3 r=vec3(h31(vec3(c,3.+float(i))),h31(vec3(c,11.)),h31(vec3(c,23.)));if(r.z<mix(.46,.24,path)){float an=r.x*6.28;vec2 e=f-(r.xy-.5)*.42;e=vec2(e.x*cos(an)+e.y*sin(an),e.y*cos(an)-e.x*sin(an));float l=length(e*vec2(3.1,5.4+3.*r.y)+vec2(0.,.35*e.x*e.x*9.))+.25*abs(e.x);float lf=smoothstep(1.,.88,l)*nf,ls=smoothstep(1.35,.95,length(e*vec2(3.1,5.4+3.*r.y)-vec2(.12,.22)))*nf*ny;a*=1.-.5*ls;vec3 lc_=mix(vec3(.085,.045,.020),vec3(.225,.145,.058),r.y);lc_=mix(lc_,vec3(.130,.125,.048),step(.86,r.x));a=mix(a,lc_*(.60+.7*na)*(1.-.4*smoothstep(.05,.0,abs(e.y))*ny),lf*.92);b=normalize(mix(b,normalize(n+vec3(r.x-.5,0.,r.y-.5)*.8+vec3(-sin(an),0.,cos(an))*e.y*3.),lf*.7));}}}
 if(ny>0.){float px=dist*.0009;
  // 바늘잎: 여러 겹이 엇갈려 쌓인다. 화면 한 점보다 가늘어지면 굵기를 지키고 옅어진다
  for(int i=0;i<5;i++){float fi=float(i),k_=9.5+fi*2.1,t=fi*1.31+.4;vec2 q=mat2(cos(t),sin(t),-sin(t),cos(t))*P.xz*k_+fi*5.7,c=floor(q),f=q-c-.5;float r=h31(vec3(c,31.+fi)),dn=mix(.80,.34,path)+.3*edge;if(r>dn)continue;float r2=fract(r*57.31),r3=fract(r*131.7),an=r2*6.283;f-=vec2(r3-.5,fract(r*23.9)-.5)*.22;vec2 e=vec2(f.x*cos(an)+f.y*sin(an),f.y*cos(an)-f.x*sin(an));e.y+=(r3-.5)*1.1*e.x*e.x;float ay=abs(e.y)/k_,wd=max(.0013,px),en=smoothstep(.40,.35,abs(e.x)),al=min(1.,.0013/wd+.15)*en*ny;a*=1.-.45*al*smoothstep(wd*3.4,wd,abs(e.y/k_+.0016));float ln=al*smoothstep(wd*1.15,wd*.55,ay);a=mix(a,mix(vec3(.125,.062,.028),vec3(.285,.200,.105),r3)*(1.-.35*step(0.,e.y)),ln*.9);b=normalize(b+vec3(-sin(an),0.,cos(an))*clamp(e.y/k_/wd,-1.,1.)*ln*.5);}
  // 잔가지
  {vec2 q=P.xz*2.7+1.7,c=floor(q),f=q-c-.5;float r=h31(vec3(c,71.));if(r<.40+.25*edge){float r2=fract(r*57.31),r3=fract(r*131.7),an=r2*6.283;vec2 e=vec2(f.x*cos(an)+f.y*sin(an),f.y*cos(an)-f.x*sin(an));e.y+=.030*sin(e.x*13.+r3*6.)+.016*sin(e.x*31.);float wd=(.0022+.0030*r3)*(1.-.9*abs(e.x+.1)),y=e.y/2.7,en=smoothstep(.45,.42,abs(e.x))*ny;a*=1.-.60*en*smoothstep(wd*3.4,wd*.9,abs(y+wd*1.1));float ln=en*smoothstep(wd+px*.6,wd-px*.6,abs(y));a=mix(a,mix(vec3(.060,.044,.032),vec3(.155,.128,.100),r2)*(.7+.6*na),ln);b=normalize(b+vec3(-sin(an),0.,cos(an))*clamp(y/wd,-1.,1.)*ln*1.1);}}
  // 부스러기와 잔돌: 길과 길 가장자리에 모인다
  for(int i=0;i<2;i++){float k_=i==0?19.:37.;vec2 q=P.xz*k_+float(i)*7.7,c=floor(q),f=q-c-.5;float r=h31(vec3(c,83.+float(i)));if(r>.09*path+.30*edge*smoothstep(.35,.6,h3)+.04)continue;float r2=fract(r*57.31),r3=fract(r*131.7);f-=vec2(r2-.5,r3-.5)*.4;float R_=.13+.17*r3,d_=length(f*vec2(1.,1.+.5*r2))+(na-.5)*.12,cv=smoothstep(R_+.03,R_-.03,d_)*ny;a*=1.-.5*ny*smoothstep(R_+.16,R_,length(f+vec2(.05,.03)));a=mix(a,mix(vec3(.070,.052,.035),vec3(.165,.138,.105),r2*r2)*(.6+.7*na),cv);b=normalize(mix(b,normalize(n+vec3(f.x,0.,f.y)*4.),cv*.8));}}
 a=mix(a,gv*vec3(.72,.68,.62),pg*.8);a=mix(a,rk,st*.8);wet=max(wet,wp*.55);
 moss=max(k.y*(1.-path),(1.-smoothstep(.25,.75,path))*smoothstep(.40,.60,big*.65+h3*.42)*1.05)*smoothstep(.35,.62,up+(h-.5)*.3)+k.x*.25*(1.-path);cav=mix(.66,1.10,h2)*mix(.8,1.05,nc);}`;
// 속 빈 통나무(길이 지나는 곳): 자리(P)에서 곧장 둘레와 길이를 재므로 어느 면에서도 무늬가 늘어나지 않는다. 겉은 껍질 그대로 두고 부러진 단면, 썩은 안벽, 이끼를 다시 칠한다. KIND 3 안에서 쓴다
// u = (둘레 m, 길이 m), fr_n = 면이 바깥을 보면 1, 안을 보면 -1, 단면이면 0
export const HOLLOW0=`vec3 ex,er,Px_=dFdx(P),Py_=dFdy(P),gn=n;vec2 hu,hux,huy;float hs_=0.,hy=0.,ra=1.;
 {vec2 hq=P.xz-vec2(219.,-96.1);const vec2 A_=vec2(.7754,.6314);float d=hq.y*A_.x-hq.x*A_.y;hs_=dot(hq,A_);hy=P.y-33.2-.055*hs_;if(hs_>-2.4&&hs_<11.4&&d*d+hy*hy<5.5&&hy>-2.2){
  hol=1.;ex=normalize(vec3(A_.x,.055,A_.y));er=normalize(vec3(-A_.y*d,hy,A_.x*d));vec3 et=cross(ex,er),g_=cross(Px_,Py_);float gL=length(g_);gn=gL>1e-12?g_/gL:n;gn*=dot(gn,V)<0.?-1.:1.;gn=normalize(mix(n,gn,smoothstep(.22,.60,dist)));ra=max(length(vec2(d,hy)),.8);
  hu=vec2(atan(d,hy)*1.6,hs_);hux=vec2(dot(Px_,et)/ra*1.6,dot(Px_,ex));huy=vec2(dot(Py_,et)/ra*1.6,dot(Py_,ex));
  vec3 g3=abs(vec3(dot(gn,et),dot(gn,er),dot(gn,ex)));vec2 rr_=vec2(dot(Px_,er),dot(Py_,er));dq=hu;hx_=hux;hy_=huy;   // 이끼는 면이 보는 쪽에 맞춰 편다
  if(g3.z>max(g3.x,g3.y)){dq=vec2(hu.x,ra);hx_=vec2(hux.x,rr_.x);hy_=vec2(huy.x,rr_.y);}else if(g3.x>g3.y){dq=vec2(ra,hs_);hx_=vec2(rr_.x,hux.y);hy_=vec2(rr_.y,huy.y);}}}`;
export const HOLLOW=`if(hol>.5){float s=hs_,y=hy,fr_n=dot(gn,er),rim=smoothstep(.74,.52,abs(fr_n)),inn=step(fr_n,0.),tf=step(31.5,T.x);if(T.x>29.)rim=1.;vec3 et=cross(ex,er),Px=Px_,Py=Py_;vec2 u=hu,ux=hux,uy=huy;
 float nr=smoothstep(6.,1.8,dist),big=h3,big2=tex1(sn,u*vec2(.31,.16)+.4).z;
 if(inn>.5&&rim<1.){
  // 안벽: 곧은 섬유와 길이로 벌어진 금, 가로로 끊긴 금, 네모나게 쪼개져 꺼진 갈색 부후(bk 의 3번 겹, treetex.py heart). 한 칸은 1.25 m x 8.7 m: 길이로 크게 늘여 네모 조각이 세로로 갈라진 길쭉한 쪽이 되게 한다
  const vec2 QS=vec2(.80,.115);vec2 q=u*QS,qx=ux*QS,qy=uy*QS;float n3=smoothstep(3.6,1.4,dist)*smoothstep(.25,1.3,dist)*smoothstep(.12,.45,dot(V,n));
  if(n3>0.){float h0=textureGrad(bk,vec3(q,3.),qx,qy).z,vz=max(dot(V,n),.45);q-=vec2(dot(V,et)*1.6/ra,dot(V,ex))*QS/vz*(1.-h0)*.014*n3;}
  vec4 c1=textureGrad(bk,vec3(q,3.),qx,qy);float hh=smoothstep(.10,.98,c1.z),ps=smoothstep(.36,.62,big2*.6+big*.4),so=mix(smoothstep(.34,.56,c1.a),.62,max(ps*.80,.55*smoothstep(3.,10.,dist))),ck=smoothstep(.42,.08,c1.z),n4=smoothstep(2.4,.8,dist);
  if(n4>0.){vec4 c4=textureGrad(bk,vec3(q*vec2(4.7,5.1)+.41,3.),qx*vec2(4.7,5.1),qy*vec2(4.7,5.1));hh=clamp(hh+(c4.z-.70)*.75*n4,0.,1.);c1.xy=mix(c1.xy,c1.xy+c4.xy-.5,n4*.8);}   // 코앞에서는 더 가는 섬유
  // 길이로 벌어진 금: 둘레를 칸으로 나눠 한 줄씩, 구불거리며 가다 가늘어져 끊긴다
  vec2 sk=vec2(0.);for(int i=0;i<2;i++){if(i==1&&dist>4.)break;float k_=i==0?3.1:8.3,x=u.x*k_+.22*sin(u.y*2.1+float(i)*2.)+.10*sin(u.y*5.3+u.x*3.)+float(i)*4.7,ic=floor(x),f=x-ic-.5,y=u.y*(i==0?.42:.95)+h31(vec3(ic,5.,float(i)))*9.,iy=floor(y),g=y-iy,r=h31(vec3(ic,iy,17.+float(i)));if(r>.72)continue;f-=(fract(r*57.3)-.5)*.55;float wd=(i==0?.075:.060)*(.4+.6*fract(r*131.7))*smoothstep(0.,.35,g)*smoothstep(1.,.55,g),px=(length(ux)+length(uy))*k_*.5,m=smoothstep(wd+px,wd*.35,abs(f))*min(1.,wd/(px+.004));sk.x=max(sk.x,m);sk.y+=clamp(f/(wd+px+.01),-1.,1.)*smoothstep(wd*3.+px,wd,abs(f))*(i==0?.8:.5);}
  ck=max(ck*.75,sk.x);c1.x=clamp(c1.x+sk.y*.22,0.,1.);
  float lg=tex1(rn,u*vec2(.09,.05)+.13).z;   // 되풀이가 얼룩으로 보이지 않게 넓은 자리마다 빛깔을 달리한다
 
  vec3 wa=mix(mix(vec3(.030,.017,.010),vec3(.150,.080,.044),hh),mix(vec3(.036,.024,.015),vec3(.178,.119,.072),hh*.65+c1.a*.40-.05),so);
  wa=mix(wa,wa*vec3(.92,.62,.45),smoothstep(.42,.60,lg)*.75);wa=mix(wa,vec3(.150,.138,.114)*(.40+.75*hh),smoothstep(.50,.36,lg+(big2-.5)*.4)*so*.60);                       // 잿빛으로 바랜 겉
  wa=mix(wa,vec3(.33,.31,.25)*(.5+.6*hh),smoothstep(.40,.30,big2)*(1.-so)*smoothstep(.75,.35,c1.z)*.55);   // 부후 덩이 틈에 핀 흰 균사
  wa*=1.-.60*ck;wa*=mix(.72,1.22,h3);wa*=mix(.42,1.,smoothstep(-1.25,-.2,y+(big2-.5)*.6));               // 바닥 가까이는 젖어 짙다
  vec2 e_=(c1.xy*2.-1.)*mix(1.,1.55,nr);a=wa;b=normalize(n+et*e_.x-ex*e_.y);cav=mix(.36,1.06,hh)*(1.-.45*ck);h=.5+(c1.z-.6)*.30;
  moss=.62*smoothstep(-.15,-1.1,y+(big2-.5)*1.1)*(smoothstep(3.2,.2,s)+smoothstep(6.6,9.4,s))+.62*smoothstep(.56,.68,big2*.7+big*.3)*smoothstep(1.35,.2,y);
 }else if(rim<1.)moss=max(moss,.30+.62*smoothstep(-.35,.75,er.y))*mix(.35,1.,smoothstep(-1.1,.1,y));
 if(rim>0.){
  // 부서진 단면: 섬유 다발이 저마다 다른 길이로 끊겨 솟는다. 옆으로 찢긴 면에는 결이 길이로 흐른다
  float eg=T.x>29.1&&T.x<29.8?1.:smoothstep(.45,.80,abs(dot(gn,ex)));vec2 v=vec2(u.x,ra),vx=vec2(ux.x,dot(Px,er)),vy=vec2(uy.x,dot(Py,er));
  v.x+=.05*sin(ra*9.+u.x*4.);const vec2 R1=vec2(8.5,.75),R2=vec2(23.,1.9);vec3 c1=textureGrad(sn,v*R1,vx*R1,vy*R1).xyz,c2=textureGrad(rn,v*R2,vx*R2,vy*R2).xyz;   // 결은 심에서 바깥으로 뻗는다(둘레로는 촘촘하고 바깥 방향으로는 길다)
  vec4 cl=textureGrad(bk,vec3(ra+u.x,s*.625,3.),vec2(vx.y+ux.x,ux.y*.625),vec2(vy.y+uy.x,uy.y*.625));float lump=textureGrad(sn,dq*2.3+.17,hx_*2.3,hy_*2.3).z;
  float ph=ra*190.+(c1.z-.5)*9.,ring=.5+.5*sin(ph)*nr*smoothstep(2.4,.8,length(vec2(vx.y,vy.y))*190.),hh=clamp(mix(smoothstep(.1,.98,cl.z),c1.z*.62+c2.z*.42+ring*.05-.06,eg),0.,1.),ck=mix(smoothstep(.42,.08,cl.z),smoothstep(.34,.20,c2.z*.45+c1.z*.55)*.6,eg);
  // 바깥으로 갈라진 금: 심 쪽이 넓고 겉으로 가며 가늘어진다
  {float x=v.x*5.3+.12*sin(ra*17.),ic=floor(x),f=x-ic-.5,r=h31(vec3(ic,41.,2.));f-=(r-.5)*.5;float wd=.085*(.3+fract(r*57.3))*smoothstep(2.25,1.35,ra+fract(r*13.7)*.35),px=(abs(vx.x)+abs(vy.x))*2.7,m=smoothstep(wd+px,wd*.3,abs(f))*min(1.,wd/(px+.004))*step(.25,r)*eg;ck=max(ck,m);hh*=1.-.6*m;c1.x+=clamp(f/(wd+px+.01),-1.,1.)*smoothstep(wd*3.+px,wd,abs(f))*.45*eg;}
  vec3 wa=mix(vec3(.038,.025,.016),vec3(.205,.138,.084),hh);wa=mix(wa,vec3(.185,.166,.134)*(.45+.8*hh),smoothstep(.44,.64,big2+.25*n.y)*.55);wa=mix(wa,vec3(.140,.066,.032)*(.4+hh),smoothstep(.50,.66,big)*.55);wa*=1.-.62*ck;wa*=mix(.5,1.,smoothstep(-1.35,-.5,y));
  if(T.x>29.)wa*=mix(.55,1.35,T.y);
  vec3 e_=mix(er*(cl.x*2.-1.)*1.3-ex*(cl.y*2.-1.)*1.3,(et*((c1.x-.5)*1.5+(c2.x-.5)*1.6)+er*((c1.y-.5)*.35+(c2.y-.5)*.35))*mix(.45,1.,nr),eg);
  // 이끼는 단면의 결을 따르지 않고 포기 덩이(lump)로 덮이다 끊긴다. 두께와 가장자리 그늘은 MOSSB 가 h 로 만든다
  a=mix(a,wa,rim);b=normalize(mix(b,normalize(gn+e_),rim));h=mix(h,lump,rim);cav=mix(cav,mix(.40,1.08,smoothstep(.05,.6,hh))*(1.-.45*ck),rim);moss=mix(moss,1.05*smoothstep(.10,.62,mix(n.y,gn.y,.35)+(big2-.5)*.8+(lump-.5)*.7),rim);moss*=mix(1.,(.55+.75*smoothstep(-.15,.75,gn.y))/(.55+.75*smoothstep(-.15,.75,b.y)),rim);if(T.x>29.8)moss=min(moss,.25);
 }
 if(tf<.5)a*=mix(vec3(1.),vec3(.92,1.,1.08),inn);   // 심재의 붉은 기를 눌러 둔다
 // 선반버섯: 나이테처럼 두른 갈색 띠, 희끗한 가장자리와 밑면
 if(T.x>30.5&&T.x<31.4){float rb=.5+.5*sin(T.y*21.+big2*5.);a=mix(mix(vec3(.050,.028,.016),vec3(.190,.112,.058),rb*.7+.3*T.y),vec3(.290,.232,.160),smoothstep(.80,.95,T.y));a=mix(a,vec3(.170,.138,.098),smoothstep(.0,-.5,n.y));b=normalize(n+et*(rb-.5)*.25);h=.5;cav=mix(.75,1.05,T.y);moss=0.;}
 // 도톰한 이끼: 짧은 가닥(splinters 가 세운 것). 밑은 어둡고 끝은 볕을 비춘다
 if(tf>.5){a=mix(vec3(.012,.022,.006),mix(vec3(.105,.140,.030),vec3(.165,.150,.045),smoothstep(.45,.7,big2)),T.y*T.y)*mix(.75,1.25,fract(u.x*37.+s*23.));b=normalize(n);cav=mix(.30,1.05,T.y);moss=0.;}
 }`;
// 부러진 자리의 가시: 단면 삼각형 위에 끝이 뾰족한 나무쪽을 세워 모난 윤곽을 깬다. real.js 가 조각을 만들기 전에 부른다
export function* splinters(meshes){let t_=performance.now();const late=()=>performance.now()-t_>1.5;const A=[.7754,.055,.6314],P=[],N=[],C=[],E=[],I=[],T=[];let g=9173;const rnd=()=>(g=(g*16807)%2147483647)/2147483647,U=(a,b)=>a+(b-a)*rnd(),nz_=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};
 for(const m of meshes){if(m.mat!=='rwood'||/_lod$/.test(m.name))continue;const q=m.geo.attributes.position,c=m.geo.attributes.col,r=m.geo.attributes.irr,x=m.geo.index.array;
  for(let i=0;i<x.length;i+=3){if(i%48===0&&late()){yield;t_=performance.now()}const V=[0,1,2].map(k=>[q.getX(x[i+k]),q.getY(x[i+k]),q.getZ(x[i+k])]),o=[0,1,2].map(k=>(V[0][k]+V[1][k]+V[2][k])/3),hx=o[0]-219,hz=o[2]+96.1,s=hx*A[0]+hz*A[2],d=hz*A[0]-hx*A[2],y=o[1]-33.2-.055*s,ra=Math.hypot(d,y);if(s<-2.4||s>11.4||ra>2.25||ra<1.05||y<-1.5)continue;
   const e=V[1].map((v,k)=>v-V[0][k]),f=V[2].map((v,k)=>v-V[0][k]),n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...n);if(l<1e-6)continue;const er=[-A[2]*d/ra,y/ra,A[0]*d/ra],fr=(n[0]*er[0]+n[1]*er[1]+n[2]*er[2])/l;const mo=(o,p,nn,h,w)=>{const t=U(0,6.28),lean=U(0,.7),up=nz_([nn[0]+Math.cos(t)*lean,nn[1]+.35,nn[2]+Math.sin(t)*lean]),sx=nz_([up[1]*.3-up[2],up[2]*.2-up[0]*.3,up[0]-up[1]*.2]),i0=P.length/3;P.push(p[0]-sx[0]*w-nn[0]*.004,p[1]-sx[1]*w-nn[1]*.004,p[2]-sx[2]*w-nn[2]*.004,p[0]+sx[0]*w-nn[0]*.004,p[1]+sx[1]*w-nn[1]*.004,p[2]+sx[2]*w-nn[2]*.004,p[0]+up[0]*h,p[1]+up[1]*h,p[2]+up[2]*h);for(let z=0;z<3;z++){N.push(nn[0]+up[0]*.3+U(-.35,.35),nn[1]+.3,nn[2]+up[2]*.3+U(-.35,.35));for(let k=0;k<4;k++){C.push(c.array[o*c.itemSize+k]);E.push(k<3?r.array[o*r.itemSize+k]:0)}T.push(65535,z<2?0:2048)}I.push(i0,i0+1,i0+2)};
   // 이끼는 두 입구와 틈 둘레의 겉, 위를 보는 단면에 앉는다
   const ny=n[1]/l,en=Math.max(0,1-Math.min(Math.abs(s+.6),Math.abs(s-9.6))/1.2),dm=(fr>.5?Math.min(1,Math.max(0,er[1]+.35)*1.5)*en*1700:Math.abs(fr)<=.5?Math.max(0,ny-.15)*1.2*3200:0),nn=n.map(v=>v/l);
   for(let j=0,k=Math.floor(l*.5*dm+rnd());j<k;j++){if(j%16===15&&late()){yield;t_=performance.now()}let a=rnd(),b=rnd();if(a+b>1){a=1-a;b=1-b}const p=V[0].map((v,k)=>v+e[k]*a+f[k]*b),cl=Math.sin(p[0]*9+p[1]*5)*Math.sin(p[2]*8-p[1]*7);if(cl<-.25)continue;mo(x[i],p,nn,U(.006,.015)*(1.2+.5*cl),U(.0012,.0026))}
   // 선반버섯 무리: 안벽 옆구리와 입구 둘레 겉에 층층이 붙는다
   if(Math.abs(fr)>.6&&Math.abs(er[1])<.75&&y>-1.&&y<.9&&rnd()<l*.5*(fr<0?1.0:en*1.6)){const nn=n.map(v=>v/l),tt=nz_([nn[2],0,-nn[0]]),c0=V[0].map((v,k)=>v+(e[k]+f[k])/3),m=2+Math.floor(rnd()*4),fz=Math.abs(fr)>.6?nz_([nn[0],.12,nn[2]]):nn;
    for(let q=0,h0=0;q<m;q++){const w=U(.022,.062)*(q?.9:1.15),sx=U(-.07,.07),cp=[0,1,2].map(k=>c0[k]+tt[k]*sx-nn[k]*.012+(k===1?h0:0));h0+=U(.035,.075);
     // 벽이 기울어 있으니 높이가 달라진 만큼 벽을 따라 옮긴다
     const dh=cp[1]-c0[1],hz2=nn[0]*nn[0]+nn[2]*nn[2]+1e-6;cp[0]-=nn[0]*nn[1]*dh/hz2;cp[2]-=nn[2]*nn[1]*dh/hz2;const i0=P.length/3,M=7,put=(p_,n_,t_)=>{P.push(...p_);N.push(...n_);for(let k=0;k<4;k++){C.push(c.array[x[i]*c.itemSize+k]);E.push(k<3?r.array[x[i]*r.itemSize+k]:0)}T.push(63283,t_)};
     put([cp[0],cp[1]+w*.16,cp[2]],[0,1,0],0);put([cp[0],cp[1]-w*.42,cp[2]],[0,-1,0],0);
     for(let k=0;k<M;k++){const t=-1.57+3.14*k/(M-1),R=w*(1+.10*Math.sin(t*3+q)),a=Math.sin(t)*R*1.25,d_=Math.cos(t)*R*.95,o=[tt[0]*a+fz[0]*d_,0,tt[2]*a+fz[2]*d_],on=nz_(o),dp=.05*Math.sin(t*5+q*2)*w;put([cp[0]+o[0],cp[1]+dp,cp[2]+o[2]],[on[0]*.45,.9,on[2]*.45],2048);put([cp[0]+o[0]*.90,cp[1]-w*.15+dp,cp[2]+o[2]*.90],[on[0]*.5,-.85,on[2]*.5],2048)}
     for(let k=0;k<M-1;k++){const a=i0+2+k*2;I.push(i0,a,a+2,a,a+1,a+3,a,a+3,a+2,i0+1,a+3,a+1)}}}
   if(Math.abs(fr)>.5)continue;
   const na=(n[0]*A[0]+n[1]*A[1]+n[2]*A[2])/l,dir=Math.abs(na)>.3?Math.sign(na):s<.8?-1:s>8.8?1:rnd()<.5?-1:1,cnt=Math.floor(l*.5*120+rnd());
   for(let j=0;j<cnt;j++){if(j%16===15&&late()){yield;t_=performance.now()}let a=rnd(),b=rnd();if(a+b>1){a=1-a;b=1-b}const p=V[0].map((v,k)=>v+e[k]*a+f[k]*b),w=U(.004,.013),L=U(.03,.13)+(rnd()<.16?U(.06,.22):0),ax=[0,1,2].map(k=>A[k]*dir+er[k]*U(-.16,.16)+U(-.13,.13)),al=Math.hypot(...ax),D=ax.map(v=>v/al),et=[A[1]*er[2]-A[2]*er[1],A[2]*er[0]-A[0]*er[2],A[0]*er[1]-A[1]*er[0]],i0=P.length/3,k0=U(0,6.28),flat=U(.35,.8);
    for(let z=0;z<2;z++)for(let k=0;k<3;k++){const t=k0+k*2.0944,cx=Math.cos(t),cy=Math.sin(t)*flat,ww=w*(z?.62:1.1),nn=[0,1,2].map(v=>et[v]*cx+er[v]*cy);for(let v=0;v<3;v++){P.push(p[v]+nn[v]*ww+D[v]*(z?L*.55:-.05));N.push(nn[v])}}
    for(let v=0;v<3;v++){P.push(p[v]+D[v]*L+er[v]*w*U(-.6,.6));N.push(D[v])}
    for(let z=0;z<7;z++){for(let k=0;k<4;k++){C.push(k<4&&c.array?c.array[x[i]*c.itemSize+k]:0);E.push(k<3?r.array[x[i]*r.itemSize+k]:0)}T.push(61440,z<3?0:z<6?1100:2048)}
    for(let k=0;k<3;k++){const u=(k+1)%3;I.push(i0+k,i0+u,i0+3+u,i0+k,i0+3+u,i0+3+k,i0+3+k,i0+3+u,i0+6)}}}}
 yield* lip(meshes,{P,N,C,E,T,I});
 if(!I.length)return null;const G=new THREE.BufferGeometry(),n=P.length/3,nb=new Int8Array(n*4);for(let i=0;i<n;i++){if(i%1000===0&&late()){yield;t_=performance.now()}const l=Math.hypot(N[i*3],N[i*3+1],N[i*3+2])||1;for(let k=0;k<3;k++)nb[i*4+k]=Math.round(N[i*3+k]/l*127)}
 yield;G.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));yield;G.setAttribute('normal',new THREE.BufferAttribute(nb,4,true));G.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(T),2,true));G.setAttribute('col',new THREE.BufferAttribute(new Uint8Array(C),4,true));G.setAttribute('irr',new THREE.BufferAttribute(new Uint8Array(E),4,true));G.setIndex(new THREE.BufferAttribute(n<65536?new Uint16Array(I):new Uint32Array(I),1));return G}
// 단면의 테: 꾸러미의 단면은 둘레 .2 m 마다 꺾인 띠라서, 그 위에 둥글린 띠를 덮는다. 둘레를 .022 라디안씩 훑어 띠의 안팎 반지름과 끝(길이)을 재고, 고르게 한 곡선에 섬유 다발의 들쭉날쭉함을 얹는다
function* lip(meshes,o){const A=[.7754,.055,.6314],M=286,st=6.2832/M;let t0=performance.now();for(const end of[-1,1]){const lo=new Float32Array(M).fill(9),hi=new Float32Array(M),S=new Float32Array(M).fill(-99),src=new Array(M);
  for(const m of meshes){if(m.mat!=='rwood'||/_lod$/.test(m.name))continue;const q=m.geo.attributes.position,x=m.geo.index.array;for(let i=0;i<x.length;i+=3){if(i%96===0&&performance.now()-t0>1.5){yield;t0=performance.now()}
    const V=[0,1,2].map(k=>{const X=q.getX(x[i+k])-219,Z=q.getZ(x[i+k])+96.1,s=X*A[0]+Z*A[2],d=Z*A[0]-X*A[2],y=q.getY(x[i+k])-33.2-.055*s;return[s,Math.hypot(d,y),Math.atan2(d,y)]});if(V.some(v=>end<0?v[0]>-.25||v[0]<-1.9:v[0]<9.8||v[0]>10.85))continue;if(V.some(v=>v[1]<.85||v[1]>2.3))continue;
    const p=V.map(v=>[Math.sin(v[2])*v[1],Math.cos(v[2])*v[1],v[0]]),e=p[1].map((c,k)=>c-p[0][k]),f=p[2].map((c,k)=>c-p[0][k]),n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...n),cx=p[0][0]+p[1][0]+p[2][0],cy=p[0][1]+p[1][1]+p[2][1];if(l<.004||Math.abs(n[0]*cx+n[1]*cy)/l/Math.hypot(cx,cy)>.55)continue;
    const a0=V[0][2],an=V.map(v=>{let a=v[2]-a0;if(a>3.1416)a-=6.2832;if(a<-3.1416)a+=6.2832;return a0+a});for(let j=Math.ceil(Math.min(...an)/st);j*st<=Math.max(...an);j++){const k=(j%M+M)%M;for(let u=0;u<3;u++){const w=(u+1)%3,g=an[w]-an[u];if(Math.abs(g)<1e-6)continue;const t=(j*st-an[u])/g;if(t<0||t>1)continue;const r=V[u][1]+(V[w][1]-V[u][1])*t,s=(V[u][0]+(V[w][0]-V[u][0])*t)*end;lo[k]=Math.min(lo[k],r);hi[k]=Math.max(hi[k],r);if(s>S[k]){S[k]=s;src[k]=[m,x[i+u]]}}}}}
  const ok=k=>{k=(k+M)%M;return src[k]&&hi[k]-lo[k]>.08&&hi[k]-lo[k]<.42},sm=(F,k,w)=>{let a=0,b=0;for(let i=-w;i<=w;i++)if(ok(k+i)){const g=Math.exp(-i*i*3/(w*w));a+=F[(k+i+M)%M]*g;b+=g}return a/b},H=i=>{const s=Math.sin(i*127.1+end*31.7)*43758.5453;return s-Math.floor(s)};
  let prev=-1;for(let k=0;k<=M;k++){const j=k%M;if(!ok(j)){prev=-1;continue}if(performance.now()-t0>1.5){yield;t0=performance.now()}
   const r0=sm(lo,j,7)-.010,r1=sm(hi,j,7)+.010,s0=Math.max(S[j],sm(S,j,8))-.03,a=j*st,b=o.P.length/3,[m,vi]=src[j],c=m.geo.attributes.col,r=m.geo.attributes.irr,Q=10;
   for(let i=0;i<Q;i++){const th=(i/(Q-1)*2-1)*2.35,sn=Math.sin(th),cs=Math.cos(th),fr=Math.sign(sn)*Math.pow(Math.abs(sn),.7),bev=1-Math.max(0,cs),jag=(H(Math.floor(j/2)*7+i)*.030+H(j*3+i*11)*.016)*(1-bev),s=(s0+.080*Math.sign(cs)*Math.pow(Math.abs(cs),.8)+jag)*end,R=(r0+r1)/2+(r1-r0)/2*fr,d=Math.sin(a)*R,y=Math.cos(a)*R,ax=Math.max(cs,-.1)*end,ra=sn*1.0+(H(j*5+i)-.5)*.3;
    o.P.push(219+s*A[0]-d*A[2],33.2+.055*s+y,-96.1+s*A[2]+d*A[0]);o.N.push(A[0]*ax-A[2]*Math.sin(a)*ra,Math.cos(a)*ra+.05*ax,A[2]*ax+A[0]*Math.sin(a)*ra);for(let z=0;z<4;z++){o.C.push(c.array[vi*c.itemSize+z]);o.E.push(z<3?r.array[vi*r.itemSize+z]:0)}o.T.push(60416,1150)}
   if(prev>=0)for(let i=0;i<Q-1;i++){const p=prev+i,q=b+i;end>0?o.I.push(p,q,p+1,q,q+1,p+1):o.I.push(p,p+1,q,q,p+1,q+1)}prev=b}}}
