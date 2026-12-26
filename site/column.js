// 협곡의 기둥 바위(real.js 의 KIND 0, 협곡만). 기둥 면은 정점 법선이 면마다 일정하므로, 면을 따라 잰 좌표(uf)와 면마다 다른 수(id)로 무늬를 놓는다.
// 지의류는 둥근 조각, 빗물 자국은 위아래로 긴 띠. 모깎은 모서리에서는 법선이 급히 돌므로(cu) 거기서 무늬가 끊긴다. 둥근 바위(법선이 천천히 도는 곳)는 큰 축으로 투영한다.
// 비용: 세 방향 투영은 몫이 있는 축만 읽고, 그림은 점의 크기로 한 번 구한 단계(L0)로 한 겹씩 읽는다
export const COLFN=`
vec3 triL(sampler2D t,vec3 p,vec3 w,float l,out float h){vec3 r=vec3(0.),q;h=0.;if(w.x>0.){q=textureLod(t,p.zy,l).xyz;h+=q.z*w.x;r+=vec3(0.,q.y-.5,q.x-.5)*w.x;}if(w.y>0.){q=textureLod(t,p.xz,l).xyz;h+=q.z*w.y;r+=vec3(q.x-.5,0.,q.y-.5)*w.y;}if(w.z>0.){q=textureLod(t,p.xy,l).xyz;h+=q.z*w.z;r+=vec3(q.x-.5,q.y-.5,0.)*w.z;}return r;}
// 칸마다 둥근 조각 하나. 칸 밖으로 나가지 않아 이웃 칸을 볼 필요가 없다. (덮인 정도, 테두리, 난수)
vec3 disc(vec2 u,float s,float on,float nz){vec2 c=floor(u),e=u-c;vec3 z=fract((c.xyx+s)*vec3(.1031,.1030,.0973));z+=dot(z,z.yxz+33.33);z=fract((z.xxy+z.yzz)*z.zyx);float R=.12+.22*z.z,d=length((e-.34-.32*z.xy)*vec2(1.,.86))+nz,m=smoothstep(R,R*.52,d)*step(fract(z.x*7.7+z.y*3.1),on);return vec3(m,m*smoothstep(R*.35,R*.85,d),fract(z.z*9.7));}`;
export const COLUMN=`float tone=k.z;vec3 X_=dFdx(P),Y_=dFdy(P),nx_=dFdx(n),ny_=dFdy(n);float L0=.25*log2(max(dot(X_,X_)*dot(Y_,Y_),1e-16))+10.,cu=(dot(nx_,nx_)+dot(ny_,ny_))/max(dot(X_,X_)+dot(Y_,Y_),1e-12);vec3 wq=max(w-.05,0.);wq/=wq.x+wq.y+wq.z;
 vec3 d=triL(rn,P*vec3(.55,.30,.55),wq,L0-1.2,h),d2=triL(sn,P*1.15+3.,wq,L0+.2,h2),d3=triL(rn,P*.09+1.7,wq,L0-3.5,h3);b=normalize(n+d*.62+d2*.42+d3*.30);
 float fl=smoothstep(1.2,.3,cu),vf=1.-abs(n.y),id=.5;vec2 uf=w.x>w.z?P.zy:P.xy;if(n.y>.75)uf=P.xz;else if(cu<1.2&&vf>.6){vec2 nh=normalize(n.xz);id=fract(tone*7.31+nh.x*3.7+nh.y*5.3);uf=vec2(P.z*nh.x-P.x*nh.y,P.y)+vec2(id*13.,id*5.);}
 a=mix(vec3(.070,.074,.076),vec3(.150,.148,.138),clamp(h*.55+h2*.35+(tone-.5)*1.1,0.,1.));a=mix(a,vec3(.175,.120,.070),smoothstep(.55,.82,h3*.7+tone*.45)*.42);a*=.86+.28*id;cav=mix(.42,1.,k.w)*mix(.72,1.1,h2);
 float mc_=textureLod(rn,vec2(P.x+P.z*.7,P.y*.8)*.021,L0-5.6).z*.6+textureLod(rn,P.xz*.043+.3,L0-4.5).z*.4,ly=textureLod(rn,vec2((P.x-P.z)*.012,P.y*.085),L0-4.5).z;a*=mix(.62,1.42,smoothstep(.34,.66,mc_));a=mix(a,a*vec3(1.30,1.08,.82),smoothstep(.52,.70,ly)*.75);a=mix(a,vec3(.050,.062,.040),smoothstep(.58,.44,mc_)*vf*smoothstep(.45,.75,h2+.25*h)*.45);
 // 빗물 자국: 면마다 다른 자리에서 흘러내린 짙은 띠와, 그 사이의 옅게 바랜 바탕
 float sk_=textureLod(wn,vec2(uf.x*.34,P.y*.020+id*3.),L0-2.2).b,sm_=textureLod(wn,vec2(uf.x*.13+.4,uf.y*.09),L0-3.2).b;a*=mix(1.16,.54,smoothstep(.44,.74,sk_+(h2-.5)*.10)*vf);a=mix(a,vec3(.225,.222,.185),smoothstep(.40,.80,sm_+(h-.35)*.16)*vf*(1.-wet)*(.12+.30*id));
 // 지의류: 볕이 드는 면에 모여 붙은 둥근 조각. 큰 것은 잿빛, 작은 것은 누런빛이 섞인다. 모서리에서 끊긴다
 {float lc=(1.-wet)*fl*smoothstep(.3,.8,k.w)*smoothstep(60.,40.,dist)*smoothstep(-.4,.2,n.y);if(lc>.01){float on=clamp(smoothstep(.34,.62,sm_*.5+h3*.6)*.75+(id-.5)*.7,0.,.8),nz=(h2-.5)*.17+(h-.35)*.07+(sm_-.5)*.16;vec3 l1=disc(uf*2.3+(h3-.5)*.5,1.,on,nz),l2=disc(uf*6.1+3.7,7.,on*.8,nz)*smoothstep(18.,9.,dist);
  a=mix(a,mix(vec3(.205,.215,.180),vec3(.300,.305,.250),l1.y)*(.72+.56*h2),l1.x*lc*.62);a=mix(a,mix(vec3(.27,.28,.225),vec3(.235,.180,.095),step(.80,l2.z))*(.70+.60*h2),l2.x*lc*.66);}}
 a*=1.+.30*smoothstep(12.,90.,cu)*smoothstep(16.,6.,dist)*k.w;   // 닳은 모서리
`;
