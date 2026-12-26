// 가파른 땅(걷는 길 옆의 깎인 비탈)을 주상절리 바위로 잇는다. real.js 의 바닥 재질(KIND 1)이 끼워 넣고, 경사로만 켜지므로 모든 구역에 함께 먹는다.
// 무늬는 벽이 보는 쪽에 맞춘 두 옆면 투영(P.zy, P.xy)으로만 읽고 위아래와 옆의 크기를 거의 같게 두어, 가파른 면에서 늘어지지 않는다. 두 투영은 비스듬한 벽에서만 섞고 나머지는 한쪽만 읽는다.
// 흙벽(ea=1: 숲과 유적의 비탈)은 가로로 층진 흙, 박힌 잔돌, 드러난 잔뿌리, 이끼 낀 턱으로, 바위벽(ea=0: 유적 굴 입구 위, 협곡, 얼음 구역)은 옆의 기둥과 이어지는 넓은 쪽과 끊긴 자리로 그린다. 또렷한 기둥은 형상(scree.js, corner.js)이 맡는다.
// 비용: 셈은 가파른 점에서만 한다. 그림은 rn, wn 만, 점의 크기로 단계(L0)를 한 번 구해 한 겹씩 읽는다. 흙과 바위는 필요한 쪽만 셈한다
// cs 는 바위로 덮는 정도, ny 는 실제 면을 섞은 기울기, fy 는 실제 면의 기울기. 먼저 구해 두면 다 덮인 점에서 바닥 셈(자갈, FLOOR)을 건너뛸 수 있다
// 경계는 매끈한 기울기에 크기가 다른 얼룩 셋을 얹어 정한다. 실제 면의 기울기를 많이 섞으면 삼각형 모양의 톱니가 드러난다
export const STEEP=`float cs=0.,ny=n.y,fy=n.y;vec3 gf=n;if(n.y<.93){gf=normalize(cross(dFdx(P),dFdy(P))+1e-12);gf*=dot(gf,n)<0.?-1.:1.;fy=gf.y;ny=mix(n.y,fy,.30);cs=smoothstep(.79,.68,ny+(h3-.5)*.26+(h2-.5)*.22+(h-.5)*.08)*(1.-smoothstep(.1,.5,path)*smoothstep(.50,.72,mix(n.y,fy,.75)));}`;
export const CLIFF=`if(cs>.004){
 vec2 nh=normalize(n.xz+1e-5),ah=abs(nh);vec3 X_=dFdx(P),Y_=dFdy(P);bool zx=ah.x>ah.y;vec2 uc=zx?P.zy:P.xy;float bx=smoothstep(.40,.60,ah.x/(ah.x+ah.y)),L0=.25*log2(max(dot(X_,X_)*dot(Y_,Y_),1e-16))+10.;   // uc: 잔돌과 쪽을 놓는 벽 위의 좌표(옆, 위)
#define RD(t,k,l) (bx>.99?textureLod(t,P.zy*(k),L0+(l)):bx<.01?textureLod(t,P.xy*(k)+.3,L0+(l)):mix(textureLod(t,P.xy*(k)+.3,L0+(l)),textureLod(t,P.zy*(k),L0+(l)),bx))
 float ea=0.,jn=.38;   // jn: 쪽 사이 금의 세기. 돌문 둘레 밖에서는 옅게 두어 돌담처럼 보이지 않게 한다
#ifdef FO
 ea=1.;
#endif
#ifdef RU
 jn=1.;{vec2 e=P.xz-vec2(301.2,-47.48);float o=e.x*.965+e.y*.262,s=e.x*.262-e.y*.965;ea=max(smoothstep(1.5,3.5,o),smoothstep(5.2,7.2,abs(s)+(h3-.5)*2.));}   // 돌문 위와 양옆의 벽은 바위
#endif
 float wb=textureLod(rn,vec2(P.x+P.z*.7,P.x*.4-P.z)*.031,5.).z,m2=RD(rn,.085,-3.6).z,mc=textureLod(rn,vec2(P.x+P.z*.7,P.y*.8-P.z*.3)*.019,L0-5.8).z*.7+wb*.3,dk=dot(irr,vec3(.333)),sh=smoothstep(.55,.12,dk);   // sh: 하늘이 덜 보이는 젖은 그늘
 // 층: 높이가 조금씩 오르내리고, 자리마다(pt) 뭉쳐 나타났다 끊긴다. 완만한 비탈에서는 층이 등고선처럼 되풀이되어 보이므로 거둔다
 float pt_=smoothstep(.36,.56,m2*.55+mc*.45),lh=P.y/1.35+(wb-.5)*2.4+(m2-.5)*.55*ea,lf=fract(lh),ct=max(n.y,0.)/max(length(n.xz),.35),led=smoothstep(.25,.75,ct)*mix(1.,pt_*smoothstep(1.15,.70,ct),ea),lt=smoothstep(.86,1.,lf+(h2-.5)*.10)*led,lb=smoothstep(.62,.18,lf+(h2-.5)*.07+(m2-.5)*.9+(.62-min(ct,1.5))*.5)*led;   // lt: 층의 윗모서리, lb: 턱에 쌓인 흙이 닿는 밑동
 float sk=RD(wn,vec2(.24,.13),-2.5).b,so=max(ea,smoothstep(.68,.88,ny+(mc-.5)*.4+(h2-.5)*.16)),ck=0.,px_=length(X_)*.7+length(Y_)*.7;so=max(so,lb*.85);vec3 r_=vec3(0.),s_=r_,fn=n,en=n;
 if(so<.99){   // 바위: 폭이 고르지 않은 쪽마다 밝기와 기울기가 조금씩 다르고, 저마다 다른 높이에서 끊긴다
  float nc=smoothstep(70.,40.,dist),u=uc.x*1.15,wv=u+.33*sin(u*1.9+wb*4.)+(h2-.5)*.05,ic=floor(wv),f=wv-ic,id=fract(sin(ic*12.99+4.1)*437.5),y=P.y*(.40+.35*id)+id*17.+(h2-.5)*.05,iy=floor(y),g=y-iy,ib=fract(sin(iy*7.13+ic*3.7)*437.5);
  float e_=min(f,1.-f)*.87,eg=min(g,1.-g)*1.8;ck=max(smoothstep(.030+px_,.006,e_),smoothstep(.026+px_,.004,eg)*step(.62,ib))*nc*jn;float tone=mix(.5,id*.55+ib*.45,nc*jn);
  r_=mix(vec3(.066,.070,.072),vec3(.135,.133,.124),clamp(h*.55+h2*.35+(tone-.5)*.7,0.,1.));r_=mix(r_,vec3(.165,.113,.066),smoothstep(.55,.82,m2*.7+tone*.45)*.18);r_*=mix(.76,1.12,smoothstep(.34,.66,mc));r_=mix(r_,r_*vec3(1.30,1.08,.82),smoothstep(.52,.66,wb*.5+m2*.5)*.35);r_*=mix(1.06,.80,smoothstep(.42,.68,sk));
  r_=mix(r_,vec3(.23,.23,.185),smoothstep(.62,.80,1.-sk)*smoothstep(.45,.65,h2)*.22*(1.-sh));r_=mix(r_,vec3(.016,.015,.012),ck*.62);
  // 가까운 바위: 쪽마다 끊기는 얇은 켜가 턱을 지고 튀어나오며(위 모서리는 밝고 밑은 그늘), 그 위에 자잘하게 깨진 결이 얹힌다
  float nl_=smoothstep(15.,5.,dist);vec3 kn=vec3(0.);if(nl_>0.){vec3 q1=RD(rn,1.9,-.1).xyz,q2=RD(sn,5.7,1.6).xyz;float sj=(1.-smoothstep(.5,.9,jn))*nl_,ks=P.y*(2.6+1.3*id)+uc.x*(id-.5)*.5+(wb-.5)*2.6+(mc-.5)*.5+(q1.z-.5)*.07+id*9.,ki=floor(ks),kf=ks-ki,kr=fract(sin(ki*5.17+ic*2.3)*437.5),ke=(smoothstep(.70,.96,kf)-1.5*smoothstep(.20,.02,kf))*(.35+.65*kr)*sj;
   vec2 e=(q1.xy-.5)*1.1+(q2.xy-.5)*1.3;kn=(zx?vec3(0.,e.y,e.x):vec3(e.x,e.y,0.))*nl_+vec3(0.,ke*.85,0.);r_*=mix(1.,(.52+.50*q1.z+.46*q2.z)*(.72+.62*kr*sj),nl_);r_*=1.-.74*sj*smoothstep(.19,.03,kf)*(.4+.6*kr);r_=mix(r_,r_*1.35+.012,smoothstep(.80,.97,kf)*sj*kr);ck=max(ck,.42*smoothstep(.08,.02,kf)*sj*kr);lb=max(lb,smoothstep(.72,.95,kf)*sj*step(.62,kr)*smoothstep(.34,.52,m2)*.75);}
  float tl=((id-.5)*.55+sign(f-.5)*smoothstep(.17,.03,e_)*.55)*nc*jn;fn=normalize(mix(n,gf,.6)+(zx?vec3(0.,(ib-.5)*.22,tl):vec3(tl,(ib-.5)*.22,0.))+kn);}
 if(so>.01){   // 흙: 가로로 층진 색 위에 잔돌이 박히고, 층의 위쪽에서 잔뿌리가 드러난다
  float yb=P.y+(m2-.5)*.30+(wb-.5)*.5,sb=textureLod(rn,vec2(yb*.37,.37),max(2.,L0-1.4)).z,sf_=mix(.45,textureLod(rn,vec2(yb*1.9,.71+wb*.05),max(1.,L0+.9)).z,.50+.60*pt_),bd=smoothstep(.34,.60,mix(.47+(m2-.5)*.4,sb,.50+.55*pt_));
  s_=mix(vec3(.038,.029,.020),vec3(.126,.098,.067),clamp(h2*.5+h*.45,0.,1.))*mix(.55,1.28,bd)*mix(.68,1.24,smoothstep(.38,.56,sf_));s_=mix(s_,vec3(.118,.108,.088)*(.55+.8*h2),smoothstep(.40,.66,sf_*.5+(1.-bd)*.35+(h-.5)*.10)*.45);s_=mix(s_,s_*vec3(1.28,.98,.70),smoothstep(.52,.64,sb)*.5);s_*=mix(1.,.72,sh)*mix(1.06,.80,smoothstep(.40,.70,sk));en=normalize(n+d*.45+d2*.55);
  float nd=smoothstep(26.,13.,dist);if(nd>0.){for(int i=0;i<2;i++){float k_=i==0?2.3:6.3;vec2 q=uc*k_+vec2(wb*3.,0.)+float(i)*3.7,c=floor(q),f=q-c-.5;vec3 z=fract((c.xyx+float(i)*31.)*vec3(.1031,.1030,.0973));z+=dot(z,z.yxz+33.33);z=fract((z.xxy+z.yzz)*z.zyx);float r2=fract(z.z*91.7);if(z.z>mix(.74,.36,bd)*smoothstep(.22,.42,m2+.12*r2))continue;
    float R=.08+.21*r2*r2,an=z.x*3.1;f-=(z.xy-.5)*.42;vec2 e=vec2(f.x*cos(an)+f.y*sin(an),(f.y*cos(an)-f.x*sin(an))*(1.15+.7*z.y));float l=length(e)+(h2-.5)*.05+.022*sin(atan(e.y,e.x)*3.+z.x*9.),aa=px_*k_*.5,m=smoothstep(R+aa,R-.03-aa,l+max(f.y+.35*z.x-R*.35,0.)*.6)*nd;   // 비딱하고 모난 돌
    s_*=1.-.55*nd*smoothstep(R+.13,R-.02,length(f+vec2(0.,.06))*1.1);vec3 pc=mix(vec3(.060,.060,.057),vec3(.150,.132,.106),z.y*z.y)*(.50+.95*h2)*mix(.75,1.1,bd);s_=mix(s_,pc,m);en=normalize(mix(en,normalize(n+(zx?vec3(0.,f.y,f.x):vec3(f.x,f.y,0.))*(.62/R)+d2*.45+d*.3),m*.75));}
   // 잔뿌리: 칸마다 한 가닥씩, 구불거리며 늘어지고 아래로 갈수록 가늘어진다. 층의 위쪽에 모인다
   float rw=smoothstep(.34,.52,mc*.35+m2*.40+lf*.25)*smoothstep(16.,9.,dist);if(rw>.02)for(int i=0;i<2;i++){float k_=i==0?3.1:5.3;vec2 q=vec2(uc.x,uc.y*.42)*k_+float(i)*5.3+wb,c=floor(q),f=q-c;float z=h31(vec3(c,151.+float(i)));if(z>.75)continue;float r2=fract(z*57.31),r3=fract(z*131.7),y=1.-f.y,x=(f.x-.5-(r2-.5)*.5-(r3-.5)*.5*y-.07*sin(y*(6.+5.*r3)+r2*6.)-.025*sin(y*23.+r3*6.))/k_,
     t_=(.0035+.0060*r2)*(1.-.75*y),al=rw*smoothstep(0.,.08,y)*smoothstep(.55+.4*r3,.35+.4*r3,y)*min(1.,t_/(px_*.5)+.1),w_=max(t_,px_*.5);
     s_*=1.-.45*al*smoothstep(w_*3.5,w_,abs(x-w_*.9));float m=al*smoothstep(w_*1.2,w_*.6,abs(x));s_=mix(s_,mix(vec3(.080,.056,.037),vec3(.190,.146,.100),r3)*(.7+.6*h2),m*.9);}}}
 // 이끼와 풀: 틈과 턱, 젖은 그늘에 모인다
 float gm=smoothstep(.40,.60,mc*.55+m2*.45),mo=max(gm*(.38+.35*sh+.45*ck+.12*so),max(lb,lt*.7)*smoothstep(.20,.46,m2+.1*led)*1.15);mo+=.40*smoothstep(.42,.66,n.y);
 h3=mix(h3,m2,cs);h=mix(h,.42+(h-.42)*.35,cs);a=mix(a,mix(r_,s_,so)*(1.+.12*lt),cs);vec3 bc=normalize(mix(fn+d*.34+d2*.34,en,so)+vec3(0.,.9,0.)*(lt+lb*.7));b=normalize(mix(b,bc,cs));cav=mix(cav,clamp(1.+.35*dot(b-n,normalize(vec3(sd.x,.35,sd.z))),.82,1.2)*mix(.70,1.06,h2)*mix(1.,.42,ck)*mix(1.,.62,smoothstep(.60,.05,lf)*led)*(1.+.15*lt),cs);
 moss=mix(moss,mo*.95,cs);
#undef RD
 wet=max(wet,cs*sh*smoothstep(.40,.66,sk+(mc-.5)*.5)*.75);}`;
// 협곡 들머리의 이끼와 짧은 풀: 가까이에서 덩이의 높낮이와 가장자리의 두께, 누운 풀잎을 그린다. real.js 가 협곡 땅의 이끼 다음에 끼운다
// 무늬는 면이 보는 쪽의 투영(mq)에서 읽어 기운 면에서 늘어지지 않고, 가파를수록 풀잎이 아래로 늘어진다. 멀면(12 m 밖) 셈하지 않는다
export const TURFG=`{float nm=smoothstep(12.,5.,dist)*smoothstep(152.,146.,P.x);if(nm>0.){
 // 가장자리: 덩이의 두께만큼 밑에 그늘이 지고 테는 볕을 받는다
 float eg=smoothstep(.40,.52,mw_)*(1.-mm)*nm;a*=1.-.24*eg;cav*=1.-.16*eg;
 if(mm>.01){float sp=smoothstep(.93,.70,n.y),l2=textureLod(rn,mq*.21+.3,2.).z,dry=smoothstep(.40,.62,l2*.7+h*.35),hc=0.,cr=1.;vec2 sl=vec2(0.);
  for(int i=0;i<2;i++){if(i==1&&dist>8.)break;float k_=i==0?4.3:10.7;vec2 q=mq*k_*(i==0?vec2(1.):vec2(.94,1.06))+(vec2(fz2,h2)-.5)*.9+float(i)*3.3,c=floor(q-.5),bs=vec2(0.);float m=9.,ir=0.;for(int j=0;j<4;j++){vec2 g=c+vec2(float(j&1),float(j>>1));float r=h31(vec3(g,61.+float(i)));vec2 e=q-g-.5-(vec2(r,fract(r*57.31))-.5)*.75;float l=dot(e,e)*(1.+.9*fract(r*131.7));if(l<m){m=l;bs=e;ir=fract(r*317.);}}
   float t=clamp(1.-m*1.9,0.,1.);hc+=(i==0?.6:.4)*t*(.6+.4*ir);cr*=mix(i==0?.50:.66,1.,smoothstep(.02,.45,t));sl+=bs*(i==0?1.15:.9)*(.55+.45*ir);}
  vec3 t_=pr==0?vec3(sl.x,0.,sl.y):pr==1?vec3(0.,sl.y,sl.x):vec3(sl.x,sl.y,0.),tc=mix(mix(vec3(.030,.046,.012),vec3(.118,.150,.036),clamp(hc*.9+(fz-.5)*.9,0.,1.)),mix(vec3(.056,.046,.020),vec3(.210,.176,.078),clamp(hc*.9+(fz-.5)*.9,0.,1.)),dry*.75);
  vec3 bt=normalize(n+t_*.95+vec3(fz-.5,0.,fz2-.5)*.5);float cv=cr*(.76+.62*hc),nb=smoothstep(8.,3.5,dist);
  if(nb>0.){float px=dist*.0009;for(int i=0;i<3;i++){float fi=float(i),k_=6.3+fi*2.2,t=fi*1.31+.7;vec2 q=mix(mat2(cos(t),sin(t),-sin(t),cos(t))*mq,mq,sp)*k_+fi*5.7,c=floor(q),f=q-c-.5;float r=h31(vec3(c,131.+fi));if(r>.92)continue;float r2=fract(r*57.31),r3=fract(r*131.7),an=mix(r2*6.283,-1.571+(r2-.5)*1.9,sp);f-=vec2(r3-.5,fract(r*23.9)-.5)*.24;vec2 e=vec2(f.x*cos(an)+f.y*sin(an),f.y*cos(an)-f.x*sin(an));e.y+=(r3-.5)*1.6*e.x*e.x;
    float tp=smoothstep(.44,-.30,e.x),wd=max(.0030*tp+.0008,px),en=smoothstep(.44,.38,abs(e.x)),y=e.y/k_,al=min(1.,(.0030*tp+.0008)/wd)*en*nb;tc*=1.-.5*al*smoothstep(wd*3.6,wd,abs(y+.0024));float ln=al*smoothstep(wd*1.15,wd*.6,abs(y));vec3 lc=mix(mix(vec3(.046,.072,.018),vec3(.122,.158,.044),r3),mix(vec3(.130,.102,.052),vec3(.290,.235,.130),r3),step(.80-.45*dry,fract(r*317.)));tc=mix(tc,lc*(1.-.3*step(0.,y))*(.70+.45*tp),ln*.92);cv=mix(cv,1.02,ln*.75);}}
  a=mix(a,tc,mm*nm*.95);b=normalize(mix(b,bt,mm*nm*.9));cav=mix(cav,cv,mm*nm);}}}`;
