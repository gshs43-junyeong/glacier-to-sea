// 땅 식물(고사리, 넓은 잎, 덩굴, 풀, 풀꽃)의 겉모습. 그림은 planttex.py 가 만든 plants.webp(색, 투명도)와 plants_n.webp(법선 xy, 빛이 새는 정도)
// 정점 쪽은 real.js 의 leafM 에 있고, 여기서는 잎마다 다른 값(Lf)을 넘기는 줄만 끼워 넣는다
import * as THREE from 'three';
// 잎 번호. 고사리는 잎 한 장이 정점 21개(먼 칸 4개), 넓은 잎은 16개다
export function leafId(g,kind,lod){const n=g.attributes.position.count,k=kind==='fern'?(lod?4:21):kind==='broad'?16:kind==='vine'?Math.max(1,Math.round(n/3)):n,a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=Math.floor(i/k);return new THREE.BufferAttribute(a,1)}
// Lf = (잎마다 다른 값, 포기마다 다른 값, 잎마다 다른 값 2)
export const leafV=v=>v.replace('void main(){',`attribute float iD;flat varying vec3 Lf;
void main(){float lf_=fract(sin(dot(iP.xz,vec2(12.9898,78.233)))*4375.85);Lf=vec3(fract(sin(iD*12.71+lf_*61.3)*437.58),lf_,fract(sin(iD*7.13+lf_*91.7+2.)*731.61));
`);
export const leafF=(COM,IR,RU,k,IC)=>COM+`varying vec3 P,N,I;varying vec2 T;varying float R,Hh;flat varying vec3 Lf;uniform sampler2D pl,pn,wn;
#define BR ${k==='broad'?1:0}
void main(){
 vec3 n=normalize(N+1e-5),V=normalize(cameraPosition-P),a,tc;float al=1.,ao,gl=1.,up=dot(n,V)<0.?-1.:1.;   // up: 1 윗면, -1 아랫면
#if GR==1
 a=mix(vec3(.028,.044,.015),vec3(.082,.106,.038),clamp(T.y*.75+T.x*.30,0.,1.));
 a*=mix(vec3(.82,.96,1.10),vec3(1.20,1.04,.82),Lf.y);
 a=mix(a,vec3(.255,.205,.100)*(.7+.5*T.x),smoothstep(.62,1.,T.x*.55+R*.5)*smoothstep(.1,.9,T.y));   // 끝부터 마른다
 ao=mix(.30,1.,smoothstep(0.,.55,T.y));n*=up;tc=a*vec3(1.45,1.45,.50);
#else
 vec2 uv=T;float lum,b_=.5;
#if BR==1
 // 한 칸에 잎이 두 가지 들어 있다. 잎마다 하나를 고르고 좌우를 뒤집는다
 float v1=(T.y-.505)/.49;uv.y=(Lf.x<.62?.75:.5)+.25*(.004+.98*clamp(v1,0.,1.));if(Lf.z>.5)uv.x=1.75-uv.x;
 vec2 sp=vec2((T.x-.875)*4.,v1)*.31;
#else
 vec2 sp=T*(VI==1?vec2(1.7,4.):vec2(.55,1.9));
#endif
 vec2 dx=dFdx(uv),dy=dFdy(uv);vec4 t=texture2D(pl,uv);float lv=clamp(log2(max(length(dx),length(dy))*2048.+1e-4),0.,5.);
 al=clamp((t.a-.46+(uv.x>.5&&uv.x<.752?-.012:.055)*lv)/max(fwidth(t.a),.03)+.5,0.,1.);if(al<.04)discard;
 if(uv.x>.5&&uv.x<.752){float c_=(uv.x-.5)*30.+Lf.x*7.,i_=floor(c_),l0=fract(sin(i_*12.99+Lf.y*78.2)*437.58),l1=fract(sin((i_+1.)*12.99+Lf.y*78.2)*437.58),l_=mix(l0,l1,smoothstep(.35,.65,c_-i_));if(1.-uv.y>.10+.95*l_)discard;}   // 덩굴 가닥마다 길이를 다르게 끊어 겹친 카드가 네모로 보이지 않게
 vec3 m=textureLod(pn,uv,lodT(dot(dx,dx),dot(dy,dy))).xyz;b_=textureLod(wn,sp+Lf.xz*7.1,2.5).z;a=t.rgb*t.rgb;
 // 나이와 자리: 새순은 노랗고 옅으며, 묵은 잎은 짙고 푸르다. 몇 장은 얼룩지며 누렇게 시든다
 a*=mix(.66,1.34,R)*mix(.80,1.20,Lf.x)*mix(vec3(.78,.94,1.12),vec3(1.26,1.08,.78),Lf.y);
 if(BR==1&&abs(T.x-.875)+abs(T.y-.70)<3e-4)a=mix(vec3(.074,.052,.030),vec3(.060,.074,.028),smoothstep(0.,.3,Hh));   // 잎자루
 lum=dot(a,vec3(.3,.6,.1));a=max(mix(vec3(lum),a,1.16),.004);   // 옅은 하늘빛 아래에서도 초록이 살아 있게
 float old=smoothstep(.80,1.,fract(Lf.x*3.7+Lf.y*1.9)),bl=smoothstep(.48,.76,b_+old*.12);
 a*=mix(.80,1.14,smoothstep(.25,.72,b_));
 a=mix(a,lum*vec3(1.75,1.28,.40),old*(.25+.65*bl));
 float dry=smoothstep(.80,.92,b_+old*.16-.03*float(VI));a=mix(a,vec3(.120,.078,.036)*(.45+.8*b_),dry*.80);
#if BR==1
 if(Lf.z<.62){float h_=smoothstep(.800,.825,b_-.09*Lf.z);al*=1.-h_*step(.02,abs(uv.x-.875));if(al<.04)discard;a=mix(a,vec3(.085,.052,.024),smoothstep(.735,.795,b_-.09*Lf.z));}   // 벌레 먹은 구멍과 마른 테두리
#endif
 ${RU?'if(VI==1)a*=vec3(.90,.84,.80);':''}
 float det=dx.x*dy.y-dx.y*dy.x;vec3 Px=dFdx(P),Py=dFdy(P),Tg=normalize((Px*dy.y-Py*dx.y)*sign(det)+1e-9),Bt=normalize((Py*dx.x-Px*dy.x)*sign(det)+1e-9);vec2 e=m.xy*2.-1.;
 n=normalize(n+(Tg*e.x+Bt*e.y)*1.5)*up;if(dot(n,V)<.03)n=normalize(n+V*(.03-dot(n,V)));
 // 빛은 잎살을 지나며 붉은색과 파란색을 잃고, 잎맥과 겹친 곳에서 막힌다
 tc=mix(vec3(.205,.265,.042),vec3(.40,.255,.050),max(old*.8,dry*.7))*(.42+6.5*lum)*m.z*m.z*(1.-.6*dry);
 if(up<0.){a=mix(a,vec3(lum)*vec3(1.02,1.12,.80),.35)*1.12;gl=.20;}   // 아랫면은 옅고 윤이 없다
 ao=(VI==1?.85:mix(.40,1.,smoothstep(.0,.40,Hh)))*mix(.72,1.05,m.z);gl*=1.-.8*dry;
#endif
 vec3 c3=I*I*I*${IR};c3=mix(c3,dot(c3,vec3(.3,.5,.2))*vec3(1.02,1.09,.76),.55)*1.24;c3=max(c3,vec3(.060,.075,.052)*(1.-c3));   // 숲 안의 하늘빛은 잎 사이에서 여러 번 튀며 푸른빛을 잃는다
 float vis=sunv(P,vec3(0.,.6,0.)),nl=dot(n,sd),t1_=max(dot(-V,sd),0.),tr=t1_*t1_*t1_;vec3 S=scol*vis${IC?'*(1.-.80*smoothstep(98.,104.,P.x)*smoothstep(-55.,-51.,P.z))':''};   // 얼음 구역의 해는 협곡보다 높다. 협곡 들머리 비탈의 그늘에 선 것은 땅과 같이 그늘로 둔다
 vec3 c=a*(c3*ao*(1.02+.22*n.y)+S*(max(nl,0.)*.62+.04)*mix(ao,1.,.5));
 c+=tc*(S*(max(-nl,0.)*.58+.07+.40*tr)+c3*.30)*ao;
 // 젖은 듯한 윤: 하늘은 비스듬히 볼 때 옅게, 해는 잎맥의 굴곡에서 좁게
 vec3 hv=normalize(V+sd+1e-4);float f=pw5(max(1.-max(dot(n,V),0.),0.));
 c+=(S*pow(max(dot(n,hv),0.),${k==='grass'||k==='turf'||k==='tuft'?'24.)*.05':'58.)*.11'}*step(0.,nl)+c3*(BR==1?.018+.13*f:.008+.045*f)*max(n.y*.6+.4,0.))*gl*ao;
 if(lN>0)c+=life(P)*(.01+a*1.6)*ao;
 gl_FragColor=vec4(max(air(c,P),0.),al);}`;
