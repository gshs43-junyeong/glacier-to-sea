// 바람과 걷는 몸. 날리는 것(잎, 솔잎, 풀잎, 씨앗), 바닥을 훑는 먼지와 물안개, 가는 숨결 줄. 그리기 호출은 세 번이다
// 풀과 나무가 휘는 식은 field.js(wind_, body)에 있고 여기서는 그 바람에 실려 가는 것만 다룬다. 잎은 납작한 판에 작용하는 항력으로 풀어서 저절로 뒤집히고 미끄러지며 내려앉는다
import {FU,windAt,NG,gk} from './field.js';
import {AIR} from '../mats.js';
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
let sd=20261224;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*rnd(),g3=()=>rnd()+rnd()+rnd()-1.5;
// 구역마다 날리는 것. leaf: [모양, 무게, 색 두 끝]. 모양 0 둥근 잎 1 단풍잎 2 솔잎·마른 풀잎 3 씨앗.  amb: 하늘빛, 볕이 없는 곳의 밝기.  dust: 바닥에서 이는 것 [모양, 색, 짙기, 크기, 많기]
const LEAF={lime:[[.190,.210,.040],[.340,.330,.075]],olive:[[.070,.095,.022],[.190,.200,.040]],gold:[[.200,.105,.022],[.380,.260,.055]],rust:[[.120,.066,.030],[.240,.145,.070]],dry:[[.300,.250,.140],[.500,.430,.270]],needle:[[.045,.060,.018],[.170,.095,.040]],fluff:[[.62,.60,.54],[.80,.78,.70]]};
const KIT={
 forest:{amb:[.86,.96,.88],leaf:[[1,3,'olive'],[1,2,'gold'],[1,1,'rust'],[0,3,'olive'],[0,2,'gold'],[2,5,'needle']],n:1,dust:[0,[.150,.115,.080],.30,.42,.7],fall:1},
 gorge:{amb:[.56,.64,.66],leaf:[[3,3,'fluff'],[2,3,'dry'],[0,2,'olive']],n:1.1,hover:1,dust:[0,[.30,.31,.27],.12,.55,.6],drops:1,fall:.4},
 ruins:{amb:[.42,.40,.44],leaf:[[2,6,'dry'],[3,1,'fluff'],[0,1,'dry']],n:.9,dust:[0,[.360,.315,.250],.26,.62,1.1],fall:0},
 sea:{amb:[.46,.42,.46],leaf:[[2,2,'dry']],n:.18,dust:[2,[.440,.375,.290],.80,.42,4.2],grain:[.62,.52,.38],spray:1,fall:0},
 ice:{amb:[.40,.52,.62],cave:[.33,.50,.90],leaf:[],n:0,dust:[1,[.82,.88,.92],.30,.68,2.6],snow:1,breath:0,fall:0},
 terrace:{amb:[.40,.50,.60],leaf:[[2,4,'dry'],[3,1,'fluff']],n:.6,hover:.6,dust:[1,[.62,.68,.72],.24,.70,1.2],breath:.25,fall:0},
 cistern:{amb:[.050,.095,.105],leaf:[],n:0,dust:[1,[.42,.58,.62],.36,.70,.8],breath:.5,fall:0}};
export default async function(act){
 const{THREE,U,S,Z}=act,V3=()=>new THREE.Vector3(),v0=V3(),v1=V3(),G=new THREE.Group();S.add(G);
 const sites=await fetch('treesites.json').then(r=>r.json()).catch(()=>[]);   // 잎이 지는 나무 자리
 // ---------- 구역의 해와 그림자를 빌려 쓴다. 재질은 하나를 두고 값만 갈아 끼운다
 const none=new THREE.DataTexture(new Uint16Array([0]),1,1,THREE.DepthFormat,THREE.UnsignedShortType);none.internalFormat='DEPTH_COMPONENT16';none.compareFunction=THREE.GreaterEqualCompare;none.needsUpdate=true;
 const X={...U,sh:{value:none},su:{value:new THREE.Vector3(1,0,0)},sv:{value:new THREE.Vector3(0,1,0)},sc_:{value:V3()},sd:{value:new THREE.Vector3(0,1,0)},scol:{value:V3()},sp:{value:new THREE.Vector4(1,1,0,1)},amb:{value:V3()},px1:{value:.002}};
 const LIB=`precision highp float;uniform highp sampler2DShadow sh;uniform vec3 su,sv,sc_,sd,scol,amb;uniform vec4 sp;uniform float px1;`;
 const SUN=`float sunP(vec3 P){vec3 r=P-sc_;vec2 q=vec2(dot(r,su),dot(r,sv)/sp.y)/sp.x+.5;return q.x<.0005||q.y<.0005||q.x>.9995||q.y>.9995?1.:textureLod(sh,vec3(q,clamp((dot(P,sd)-sp.z)/sp.w+.00045,0.,1.)),0.);}\n`;
 const zero=V3();let kit=null,zn='',low=null,walk=null;
 const place=()=>act.cur==='ruins'&&act.pos.x>384?'sea':act.cur==='ice'&&act.pos.x>59?'terrace':act.cur;
 let src=null;function enter(k){zn=k;kit=KIT[k]||KIT.forest;const z=Z[act.cur],f=z?.fx?.uniforms;src=f?.sh?{z,fx:z.fx}:null;low=z?.low;walk=z?.walk;X.amb.value.set(...(k==='ice'&&act.eye.x<56?kit.cave:kit.amb));if(f?.sh){for(const n of['sh','su','sv','sc_','sp','sd','scol'])X[n].value=f[n].value}else{X.sh.value=none;X.scol.value=zero}}
 // 그 자리에서 발밑에 있는 것의 높이. 길 격자, 땅, 돌 가운데 가장 높은 것을 고르고, 물이 더 높으면 수면이다. 아무것도 없으면(우물 구멍, 벼랑 너머) -99
 let wet=false;function land(x,z,y){let c=-99,h=walk?.z(x,-z);if(h!=null&&h<y+.6)c=h;if(low){h=low(x,z);if(h!=null&&h>c&&h<y+1.2)c=h;h=low.solid(x,z);if(h!=null&&h>c&&h<y+.25)c=h}if(c<-90&&!low?.in(x,z)&&act.cur!=='cistern')c=act.pos.y;const w=water(x,z);wet=w>c&&w<y+.6;return wet?w:c}
 const water=(x,z)=>act.cur==='cistern'?17.98:Math.max(low?low.water(x,z):-99,act.cur==='ruins'&&x>386?.04:-99);
 // ---------- 잎
 const N=380,px=new Float32Array(N*3),vx=new Float32Array(N*3),qx=new Float32Array(N*4),wx=new Float32Array(N*3),kd=new Uint8Array(N),st=new Uint8Array(N),sz=new Float32Array(N),ag=new Float32Array(N),gy=new Float32Array(N),gn=new Float32Array(N*2),se=new Float32Array(N),cn=new Float32Array(N),ct=new Float32Array(N),qt=new Float32Array(N),fd=new Float32Array(N),uc=new Float32Array(N*3),gw=new Uint8Array(N);   // st: 0 없음 1 날다 2 쉬다 3 줄어 사라지다 4 물에 떠 있다.  gw: 발밑이 물
 const lb=new THREE.InstancedInterleavedBuffer(new Float32Array(N*16),16),lg=new THREE.InstancedBufferGeometry();lb.setUsage(THREE.DynamicDrawUsage);
 {const p=[],ix=[],nx=6,ny=5;for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)p.push(i/nx*2-1,0,j/ny*2-1);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;ix.push(a,a+1,a+nx+2,a,a+nx+2,a+nx+1)}lg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));lg.setIndex(ix)}
 ['l0','l1','l2','l3'].forEach((n,i)=>lg.setAttribute(n,new THREE.InterleavedBufferAttribute(lb,4,i*4)));lg.instanceCount=0;
 const lm=new THREE.Mesh(lg,new THREE.ShaderMaterial({uniforms:X,side:THREE.DoubleSide,alphaToCoverage:true,vertexShader:`uniform float tF;attribute vec4 l0,l1,l2,l3;varying vec3 P,N,C;varying vec2 T;varying float Kd,Sd,Bl,Fd;   // l0 자리, 크기  l1 회전  l2 색, 종류+씨앗  l3 눈에 대한 속도, 도는 빠르기
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
// 마른 잎의 꼴: 잎맥을 따라 접히고, 길이로 말리고, 갈래마다 물결진다. 납작한 종이가 되지 않게 호를 따라 굽힌다
vec3 shp(vec2 t,vec2 as,float a){vec2 q=t*as;if(Kd>1.5){float k=.62*sin(a*3.);return vec3(q.x+q.y*q.y*.13*sin(a*5.),q.y*q.y*k*.5-abs(q.x)*.7,q.y);}
 float k=(Kd<.5?1.0:.85)*(.45+.75*Sd)*(sin(a*3.)>-.35?1.:-.8),m=.75+.7*fract(Sd*7.),x=abs(q.x);
 return vec3(sign(q.x)*sin(x*m)/m,(1.-cos(x*m))/m+x*(.10+.22*fract(Sd*3.))-(1.-cos(q.y*k))/k*1.2+(Kd<.5?.05:.10)*sin(q.y*5.+a+x*3.)*x*2.+.045*sin(q.x*7.+a*2.)*q.y,sin(q.y*k)/k);}
void main(){Kd=floor(l2.w);Sd=fract(l2.w)*1.0101;T=position.xz;C=l2.rgb;Bl=0.;float a=Sd*6.283,x=T.x,z=T.y;vec2 as=Kd<.5?vec2(.56,1.):Kd<1.5?vec2(1.):Kd<2.5?vec2(.050,1.25):vec2(1.);
 // 눈앞을 지나는 잎은 몇 장만 남긴다
 float eye=distance(l0.xyz,cameraPosition),nr=Kd>2.5?.55:Kd>1.5?1.05:Sd<.22?.45:.80+.55*Sd,sz=l0.w*(Kd>1.5?1.:smoothstep(nr,nr+.35,eye));Fd=smoothstep(nr,nr+.55,eye)*(Kd>2.5&&l0.w>.042?1.9:1.);
 if(Kd>2.5){   // 민들레 씨앗: 갓털이 바람을 먼저 받고 씨는 아래로 매달려 뒤따른다. 자루를 축으로 카메라를 향한다
  vec2 w_=vec2(sin(tF*(1.5+Sd)+a),cos(tF*(1.2+1.1*fract(Sd*7.))+a*2.))*.26+vec2(sin(a*3.),cos(a*5.))*.30;vec3 ax=normalize(vec3(0.,1.,0.)+vec3(w_.x,0.,w_.y)+clamp(l3.xyz*.16,-.9,.9)),V=normalize(cameraPosition-l0.xyz),rx=cross(ax,V);float sl=length(rx);rx/=max(sl,.02);vec3 up=cross(V,rx);
  Bl=dot(ax,V);N=vec3(tF*(.35+.5*fract(Sd*5.))*(Sd>.5?1.:-1.)+a,sl,sz);P=l0.xyz+(rx*x+up*z)*sz*1.05;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);return;}
 vec3 p=shp(T,as,a),px_=shp(T+vec2(.04,0.),as,a)-shp(T-vec2(.04,0.),as,a),pz=shp(T+vec2(0.,.04),as,a)-shp(T-vec2(0.,.04),as,a);
 N=rot(l1,normalize(cross(pz,px_)));vec3 o=rot(l1,p)*sz;P=l0.xyz+o;
 // 빠른 잎은 셔터가 열린 동안 지나간 만큼 늘어나고 옅어진다
 vec3 v=l3.xyz*.024,w=normalize(P-cameraPosition);v-=w*dot(v,w);float vl=length(v);if(vl>.004&&sz>0.){P+=v*.5*clamp(dot(o,v)/(vl*sz)*1.6,-1.,1.);Bl=min(vl/(sz*2.),2.5);}Bl+=l3.w*.010;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
 fragmentShader:LIB+AIR+SUN+`varying vec3 P,N,C;varying vec2 T;varying float Kd,Sd,Bl,Fd;uniform sampler2D sn;
void main(){vec2 q=T;float d,v=0.,th=1.;
 if(Kd<.5){float y=q.y*.5+.5,w=.98*pow(max(sin(3.14159*pow(y,.80)),0.),.85)*(1.-.10*abs(fract(y*11.)-.5));d=w-abs(q.x);v=max(smoothstep(.07,.0,abs(q.x)),.7*smoothstep(.13,.02,abs(fract(y*6.5-abs(q.x)*.9)-.5))*step(.06,y));if(y<.10)d=max(d,.10-abs(q.x));}
 else if(Kd<1.5){float ax=abs(q.x),ey=q.y+.34;d=-9.;for(int i=0;i<3;i++){vec3 k=i==0?vec3(0.,1.30,.30):i==1?vec3(.93,1.08,.27):vec3(1.85,.66,.20);float c=cos(k.x),s=sin(k.x),u=(ax*s+ey*c)/k.y,e=abs(ax*c-ey*s);   // 갈래 다섯: 어깨가 벌어졌다가 끝이 뾰족하다
   float h=k.z*(u<.58?.62+.655*max(u,0.):pow(clamp((1.-u)/.42,0.,1.),1.15))*(.92+.32*abs(fract(u*4.6)-.5));if(u<-.05)h=-1.;d=max(d,h-e);v=max(v,smoothstep(.040,.0,e)*step(0.,u)*step(u,.93));}if(ey<0.)d=max(d,.03-ax);}
 else if(Kd<2.5){float y=q.y*.5+.5;d=mix(.75,1.,smoothstep(0.,.2,y))*pow(max(1.-y,0.),.55)-abs(q.x);th=.72+.28*sin(q.x*9.+Sd*40.)+.25*smoothstep(.05,.0,abs(y-.30-.3*Sd))-.35*smoothstep(.25,.0,abs(q.x));}   // 짚: 밑동이 넓고 끝이 가늘며 세로 결과 마디가 있다
 else{   // 옆에서 본 씨앗: 부챗살처럼 펴진 갓털, 가는 자루, 매달린 씨. N=(도는 각, 자루의 옆모습, 크기)  Bl=자루가 이쪽으로 기운 정도
  float px=max(fwidth(T.x),1e-4),sl=N.y,a=0.;vec2 o=vec2(0.,.12*sl);for(int i=0;i<13;i++){float f=float(i)*.4833+N.x,r=.80+.18*sin(float(i)*2.4+Sd*9.);vec2 e=vec2(sin(f)*r,(.46+.10*sin(float(i)*1.7))*sl-cos(f)*r*Bl),p=q-o;float h=clamp(dot(p,e)/dot(e,e),0.,1.),l=length(p-e*h-vec2(0.,.10*h*(1.-h)*sl)),w=.016;a+=clamp((w+px*.5-l)/px,0.,1.)*min(w*2./px,1.)*(1.-.55*h);}
  float m_=smoothstep(.05,.13,px),d_=smoothstep(.14,.34,px);a=min(a,1.)*.75*(1.-m_)+(.10+.26*m_)*smoothstep(.75,.0,length((q-o-vec2(0.,.30*sl))/vec2(1.,.45+.55*abs(Bl))))*smoothstep(-.1,.15,q.y-o.y+abs(Bl));
  float s=clamp((o.y-q.y)/max(.80*sl,.01),0.,1.),ls=length(q-vec2(0.,o.y-.80*sl*s)),st=clamp((.013+px*.5-ls)/px,0.,1.)*min(.026/px,1.),b=length((q-vec2(0.,o.y-.92*sl))/vec2(.050,.05+.11*sl)),sd_=clamp((1.-b)*.05/px+.5,0.,1.)*min(1.,.16/px)*(1.-d_);st*=1.-d_;
  a=mix(a,.22*smoothstep(1.,.0,length(q)),d_);float al=max(a,max(st*.7,sd_))*Fd;if(al<.03)discard;   // 멀면 흐린 점
  float vis=sunP(P);vec3 V=normalize(P-cameraPosition),k=mix(C,vec3(.20,.13,.07),max(sd_,st*.6));vec3 c=k*(amb*.8+scol*vis*(.20+.60*pow(max(dot(V,sd),0.),4.)));gl_FragColor=vec4(air(c,P),al);return;}
 float w=max(fwidth(d),.004)+Bl*.05,al=clamp(d/w+.5,0.,1.)/(1.+.55*Bl)*(Kd>1.5?Fd:1.);if(al<.04)discard;
 vec3 V=normalize(cameraPosition-P),n=normalize(N);float bk=dot(n,V)<0.?1.:0.;if(bk>.5)n=-n;float g=texture2D(sn,T*.21+Sd*3.).z,g2=texture2D(sn,T*.06+Sd*7.).z;v/=1.+2.*Bl;
 vec3 a=C*th*(.60+.75*g);a=mix(a,a*vec3(.45,.36,.30),smoothstep(.56,.72,g2)*.75);a=mix(a,a*1.45+.012,v*.55);a*=mix(.72,1.,smoothstep(.0,.22,d));a=mix(a,(a*.62+dot(a,vec3(.36))*vec3(.52,.47,.34))*1.12,bk*.85);   // 뒷면은 옅고 윤기가 없다
 float vis=sunP(P+n*.01),nl=dot(n,sd),tr=pow(max(dot(-V,sd),0.),3.);vec3 c=a*(amb*(.34+.66*pow(n.y*.5+.5,1.4)+.10*bk)+scol*vis*max(nl,0.)*.85)+a*(Kd<1.5?vec3(1.25,1.08,.50):vec3(1.05,1.,.82))*scol*vis*(.34*max(-nl,0.)+.60*tr);vec3 hv=normalize(V+sd);float fr=pow(1.-abs(dot(n,V)),4.);c+=(1.-.85*bk)*(scol*vis*pow(max(dot(n,hv),0.),26.)*.055+amb*(fr*.05+.022*pow(max(reflect(-V,n).y,0.),6.)));
 gl_FragColor=vec4(max(air(c,P),0.),al);}`}));lm.frustumCulled=false;lm.layers.set(1);lm.visible=false;G.add(lm);
 let li=0,alive=0;
 function leaf(x,y,z,o={}){if(!kit.leaf.length)return-1;let i=-1;for(let n=0;n<14&&i<0;n++){const j=(li+n)%N;if(!st[j])i=j}if(i<0){for(let n=0;n<40&&i<0;n++){const j=(li+n)%N;if(st[j]===2)i=j}if(i<0)return-1}li=(i+1)%N;
  let w=0;const L=o.set||kit.leaf;for(const l of L)w+=l[1];w*=rnd();let k=L[0];for(const l of L){if((w-=l[1])<=0){k=l;break}}
  const K=k[0],c=LEAF[k[2]],m=rnd(),b=rr(.75,1.25),a=lb.array,j=i*16;kd[i]=K;st[i]=1;se[i]=rnd()*.98;sz[i]=K===0?rr(.032,.054):K===1?rr(.046,.080):K===2?(zn==='forest'?rr(.018,.030):rr(.016,.040)):.016+.022*rnd()*rnd();cn[i]=K===3?70:K===2?rr(2.6,4):rr(6,11);ct[i]=K===3?70:K===2?1.3:.28;
  px[i*3]=x;px[i*3+1]=y;px[i*3+2]=z;vx[i*3]=o.vx||0;vx[i*3+1]=o.vy||0;vx[i*3+2]=o.vz||0;for(let e=0;e<3;e++)wx[i*3+e]=g3()*(o.lie?0:5);const h=rnd()*6.283,t=o.lie?.12*g3():g3()*1.6;qx[i*4]=Math.sin(t/2)*Math.cos(h*3);qx[i*4+1]=Math.sin(h/2)*Math.cos(t/2);qx[i*4+2]=Math.sin(t/2)*Math.sin(h*3);qx[i*4+3]=Math.cos(h/2)*Math.cos(t/2);
  ag[i]=0;fd[i]=o.grow||.12;gw[i]=0;if(o.g!=null)gy[i]=o.g;else{gy[i]=land(x,z,y);gw[i]=wet?1:0}gn[i*2]=gn[i*2+1]=0;qt[i]=0;a[j+8]=(c[0][0]+(c[1][0]-c[0][0])*m)*b;a[j+9]=(c[0][1]+(c[1][1]-c[0][1])*m)*b;a[j+10]=(c[0][2]+(c[1][2]-c[0][2])*m)*b;a[j+11]=K+se[i];return i}
 // 모으는 소용돌이: 눈앞 한 점 둘레를 돌며 천천히 떠오른다
 const vort={x:0,y:0,z:0,k:0,r:.42};let fno=0,tg=-99,dropT=0;const WS=2.7;
 // 잎 하나의 일은 상태마다 다른 함수에 둔다. 한 함수에 몰아 두면 드문 갈래가 처음 불릴 때마다 엔진이 전체를 느린 길로 되돌려, 바람이 크게 이는 바로 그때 몇 배로 느려진다
 let up=-1,n=1,h=0,vk=0,wsp=0,on_=false,lift=0;const P=act.pos,a=lb.array;
 function sim(dt,t){fno++;alive=0;n=Math.max(1,Math.ceil(dt/.036));h=dt/n;vk=vort.k;wsp=Math.hypot(act.vel.x,act.vel.z);on_=FU.gOn.value>.5;lift=kit.hover?kit.hover*Math.exp(-Math.max(0,t-tg-1)/3.6)*(t-tg<14?1:0):0;up=-1;
  for(let i=0;i<N;i++){const s=st[i];if(!s)continue;alive++;const a3=i*3,dcx=px[a3]-act.eye.x,dcz=px[a3+2]-act.eye.z,far=dcx*dcx+dcz*dcz;if(far>2500||(s===2&&far>1200)){st[i]=0;a[i*16+3]=0;up=i;continue}
   if(s===2){if(!((i+fno)%4)&&(on_||wsp>=.4))lie(i);continue}
   if(s===5){stand(i,dt,far);continue}
   ag[i]+=dt;if(s===1&&kd[i]===3&&ag[i]>1.2&&px[a3+1]-gy[i]<.05){st[i]=3;fd[i]=.6}   // 땅에 닿은 씨앗은 풀 사이로 사라진다
   if(s===4){if(!((i+fno)&1))drift(i,dt,t);continue}
   if(s===3){fd[i]-=dt*1.5;if(fd[i]<=0){st[i]=0;a[i*16+3]=0;continue}}
   // 멀리(6 m 밖) 떠 가는 잎은 한 장 걸러 셈하고 그 사이는 빠르기대로 이어 옮긴다
   const alt=s===1&&far>36&&vk<.02&&ag[i]>.25&&px[a3+1]-gy[i]>.12;
   if(alt&&((i+fno)&1)){const j=i*16;a[j]=px[a3]+=vx[a3]*dt;a[j+1]=px[a3+1]=Math.max(gy[i]+.02,px[a3+1]+vx[a3+1]*dt);a[j+2]=px[a3+2]+=vx[a3+2]*dt;a[j+3]=sz[i]*cl(ag[i]/fd[i]);up=i;continue}
   fly(i,s,far,dt,t,alt?Math.min(h*2,.05):h)}
  if(up>=0)lb.needsUpdate=true;lm.visible=alive>0;lg.instanceCount=alive?N:0}
 // 쉬는 잎: 바람이 닿거나 발이 스치면 깨어난다
 function lie(i){const a3=i*3,x=px[a3],y=px[a3+1],z=px[a3+2];v0.set(x,y+.1,z);windAt(v0,v1);const m=v1.x*v1.x+v1.z*v1.z,dv=Math.hypot(x-vort.x,z-vort.z),fx=x-P.x,fz=z-P.z,ff=fx*fx+fz*fz;
    if(m>(.10+.12*se[i])||vk>.15&&dv<1.+5.*vk*(.5+.5*se[i])){st[i]=1;qt[i]=0;vx[a3+1]+=.7+1.6*rnd()*Math.min(1,m);for(let e=0;e<3;e++)wx[a3+e]+=g3()*7}
    else if(ff<.10&&wsp>.5&&Math.abs(y-P.y)<.3){st[i]=1;qt[i]=0;const l=Math.sqrt(ff)+.05;vx[a3]=act.vel.x*.7+fx/l*.5;vx[a3+2]=act.vel.z*.7+fz/l*.5;vx[a3+1]=.8+.8*rnd();for(let e=0;e<3;e++)wx[a3+e]+=g3()*9}}
 // 풀밭 길의 씨앗밭: 협곡 위 풀밭(길 115~150 m)에서 손에 닿는 것 하나. 풀 위로 솟은 갓털이 가만히 서 있다가, 걷는 몸이 스치면 몇 송이, 숨이 닿으면 파면을 따라 차례로 떠올라 한참 떠다닌다. 다 날아간 자리에는 바람이 잔 뒤 다시 돋는다
 const BED={x:131.3,z:-65.6,ax:.68,az:-.73,n:72,l:4.2,w:1.25},bv=V3();let bedN=0,bedT=0,bedW=-99;
 function stand(i,dt,far){if(ag[i]<3){ag[i]+=dt;a[i*16+3]=sz[i]*cl(ag[i]/2.4);up=i}if(!((i+fno)%3)&&(on_||wsp>=.4)&&far<1600)puffed(i)}
 function puffed(i){const a3=i*3,x=px[a3],y=px[a3+1],z=px[a3+2],fx=x-P.x,fz=z-P.z,ff=fx*fx+fz*fz;let k=0;if(on_){v0.set(x,y,z);windAt(v0,v1);const m=v1.x*v1.x+v1.z*v1.z;if(m>.05+.25*se[i]){k=1;vx[a3]=v1.x*.8;vx[a3+2]=v1.z*.8;vx[a3+1]=rr(.7,2.1)*(.6+.4*Math.min(1,m))}}
   if(!k&&wsp>.5&&ff<.5+1.1*se[i]&&Math.abs(y-P.y)<1.4){k=1;const l=Math.sqrt(ff)+.1;vx[a3]=act.vel.x*.35+fx/l*.5;vx[a3+2]=act.vel.z*.35+fz/l*.5;vx[a3+1]=rr(.7,1.4)}
   if(k){st[i]=1;ag[i]=.3;fd[i]=.12;qt[i]=0;bedW=act.t;tg=Math.max(tg,act.t-1);for(let e=0;e<3;e++)wx[a3+e]+=g3()*3}}
 function bed(dt,t){const dx=P.x-BED.x,dz=P.z-BED.z;if(zn!=='gorge'||dx*dx+dz*dz>1500){bedN=0;return}if((bedT-=dt)>0)return;const first=bedT<-90||bedW<-90;bedT=.35;let n=0;for(let i=0;i<N;i++)if(st[i]===5)n++;bedN=n;if(n>=BED.n||t-bedW<9&&bedW>-90)return;
   for(let c=0,m=first?BED.n:3;c<m&&n<BED.n;c++,n++){const q=Math.floor(rnd()*12),a=((q+.5)/12*2-1)*BED.l*.8+g3()*.14,b=Math.sin(q*2.4+.7)*BED.w*.8+g3()*.14,x=BED.x+BED.ax*a-BED.az*b,z=BED.z+BED.az*a+BED.ax*b,y=land(x,z,P.y+2);if(y<P.y-4||wet)continue;const i=leaf(x,y+rr(.30,.62),z,{g:y,set:SEED,lie:1});if(i<0)return;st[i]=5;sz[i]=rr(.066,.092);ag[i]=first?3:0;const j=i*16,A=lb.array;A[j]=x;A[j+1]=px[i*3+1];A[j+2]=z;A[j+3]=first?sz[i]:0;A[j+12]=A[j+13]=A[j+14]=A[j+15]=0;for(let e=0;e<3;e++)vx[i*3+e]=0;up=i;lb.needsUpdate=true}if(first&&bedW<-90)bedW=-90}
 act.target({id:'seedbed',zone:'gorge',r:5.2,label:'Blow the seeds',can:()=>bedN>14,pos(){const x=P.x-BED.x,z=P.z-BED.z,s=cl(x*BED.ax+z*BED.az+2.6*(act.dir.x*BED.ax+act.dir.z*BED.az),-3.4,3.4),b=cl((z*BED.ax-x*BED.az)*.5,-.9,.9);return bv.set(BED.x+BED.ax*s-BED.az*b,P.y+.75,BED.z+BED.az*s+BED.ax*b)},
  touch(){const d=v1.copy(bv).sub(act.eye).setY(0).normalize().clone();act.wind(act.eye.clone().addScaledVector(d,.3).setY(P.y+1.1),d,.40);act.sfx('leaves',{pos:bv.clone(),gain:.4});act.buzz(8)}});
 // 물에 뜬 잎
 function drift(i,dt,t){const a3=i*3,a4=i*4;let x=px[a3],y=px[a3+1],z=px[a3+2];const D=dt*2,w=water(x,z);
    if(w<y-.25){st[i]=w>-90||land(x,z,y)<y-.25?1:2;ag[i]=1;gy[i]=land(x,z,y);return}   // 폭포나 못 가장자리
    // 물길을 따라 흐르고, 고인 물에서는 아주 천천히 돈다
    const e=.3,wa=water(x-e,z),wb=water(x+e,z),wc=water(x,z-e),wd=water(x,z+e),sx=wa>-90&&wb>-90?cl((wa-wb)*9,-.8,.8):0,sz_=wc>-90&&wd>-90?cl((wc-wd)*9,-.8,.8):0;v0.set(x,y+.1,z);windAt(v0,v1);const q=se[i]*40,m=1-Math.exp(-D*1.3);
    vx[a3]+=(sx+.035*Math.sin(t*.21+z*.9+q)+v1.x*.34-vx[a3])*m;vx[a3+2]+=(sz_+.035*Math.cos(t*.17+x*.8+q)+v1.z*.34-vx[a3+2])*m;const X2=x+vx[a3]*D,Z2=z+vx[a3+2]*D,w2=water(X2,Z2);
    if(w2<-90||land(X2,Z2,y)>w2+.004){vx[a3]*=-.3;vx[a3+2]*=-.3}else{x=px[a3]=X2;z=px[a3+2]=Z2}
    const u=v1.x*v1.x+v1.z*v1.z;wx[a3+1]+=((se[i]>.5?.22:-.18)+(sx+sz_)*1.2+Math.min(u,2)*.8*Math.sin(q)-wx[a3+1])*m;wx[a3]+=wx[a3+1]*D;
    y=px[a3+1]=w+.012+.004*Math.sin(t*1.7+q);const hs=Math.sin(wx[a3]/2),hc=Math.cos(wx[a3]/2),tl=.05*Math.sin(t*1.3+q)*(1+Math.min(u,2)*3),up_=uc[a3]>0;let A=up_?tl:hc,B=up_?hs:tl,C_=up_?tl*.6:-hs,D_=up_?hc:tl;if(A*qx[a4]+B*qx[a4+1]+C_*qx[a4+2]+D_*qx[a4+3]<0){A=-A;B=-B;C_=-C_;D_=-D_}
    const r=1-Math.exp(-D*5);let a_=qx[a4]+(A-qx[a4])*r,b_=qx[a4+1]+(B-qx[a4+1])*r,c_=qx[a4+2]+(C_-qx[a4+2])*r,d_=qx[a4+3]+(D_-qx[a4+3])*r;const l=1/Math.sqrt(a_*a_+b_*b_+c_*c_+d_*d_);const j=i*16;a[j]=x;a[j+1]=y;a[j+2]=z;a[j+3]=sz[i];a[j+4]=qx[a4]=a_*l;a[j+5]=qx[a4+1]=b_*l;a[j+6]=qx[a4+2]=c_*l;a[j+7]=qx[a4+3]=d_*l;a[j+12]=a[j+13]=a[j+14]=a[j+15]=0;up=i;if(ag[i]>60){st[i]=3;fd[i]=1}}
 // 나는 잎. hv 는 빠르기와 도는 셈에 쓰는 시간(한 장 걸러 셈하면 두 배)
 function fly(i,s,far,dt,t,hv){const a3=i*3,a4=i*4;let x=px[a3],y=px[a3+1],z=px[a3+2];
   {const hg=y-gy[i];if((i+fno)%(hg>1.5&&hg<50?8:4)===0){gy[i]=land(x,z,Math.max(y,gy[i]));gw[i]=wet?1:0}}
   if((i+fno)%(far>80?6:far>16?4:3)===0||ag[i]<dt*1.5){v0.set(x,y,z);windAt(v0,v1);uc[a3]=v1.x*WS;uc[a3+1]=v1.y*WS;uc[a3+2]=v1.z*WS}let ux=uc[a3],uy=uc[a3+1],uz=uc[a3+2];const um=Math.hypot(ux,uz),hg=y-gy[i],bl=.42+.58*cl(hg/.5),sd_=se[i]*40;
   // 큰 바람 속의 잔 소용돌이
   const tb=.10+um*.34;ux=ux*bl+tb*Math.sin(t*3.1+x*1.3+sd_)+tb*.6*Math.sin(t*7.3+z*2.1+sd_*2.);uz=uz*bl+tb*Math.sin(t*2.7+z*1.5+sd_*1.7)+tb*.6*Math.sin(t*6.7+x*2.3);uy=uy*bl+um*(.16+.30*Math.sin(t*4.3+x*1.1+z*.9+sd_))*cl(1.3-hg*.25);
   if(vk>.02){const rx=x-vort.x,rz=z-vort.z,d=Math.hypot(rx,rz)+.02,r0=vort.r*(.55+.9*se[i])*(1.5-.6*vk),q=1-sm(1.2+5.5*vk,.6,d)>.5?sm(2+6*vk,.8,d):1,ur=cl((r0-d)*3.6,-(2.2+3.4*vk)*Math.min(1,.4+vk),2.2)*q,ut=(1.2+3.0*vk)*Math.exp(-(((d-r0)/1.0)**2)),ty=vort.y+(se[i]*7%1-.5)*.75-y,nr=sm(2.4,.7,d);
    ux+=(rx*ur-rz*ut)/d;uz+=(rz*ur+rx*ut)/d;uy+=(cl(ty*2.6,-1.4,2.4)+1.25)*nr*Math.min(1,vk*2.5)+.5*q*vk*Math.max(0,Math.sin(t*5+sd_))}
   if(lift>.02&&kd[i]===3){uy+=lift*(.62+.26*Math.sin(t*.9+sd_)+.22*Math.sin(x*.8+z*.6+t*.5))*(hg<.9?1.9:cl(2.8-hg*.6));ux+=lift*.30*Math.sin(t*.7+z*.5+sd_);uz+=lift*.30*Math.cos(t*.6+x*.5+sd_)}   // 씨앗은 바람이 지난 뒤에도 한동안 떠 있다
   let X_=qx[a4],Y_=qx[a4+1],Z_=qx[a4+2],W_=qx[a4+3],vX=vx[a3],vY=vx[a3+1],vZ=vx[a3+2],oX=wx[a3],oY=wx[a3+1],oZ=wx[a3+2];const ground=hg<.03;
   for(let c=0;c<n;c++){const nx=2*(X_*Y_-W_*Z_),ny=1-2*(X_*X_+Z_*Z_),nz=2*(Y_*Z_+W_*X_);   // 판의 법선 = q 로 돌린 (0,1,0)
    const ax=ux-vX,ay=uy-vY,az=uz-vZ,m=Math.sqrt(ax*ax+ay*ay+az*az)+1e-4,vn=ax*nx+ay*ny+az*nz,kn=cn[i]*m*hv,kt=ct[i]*m*hv,A=vn*kn/(1+kn),B=kt/(1+kt);vX+=nx*A+(ax-nx*vn)*B;vY+=ny*A+(ay-ny*vn)*B-9.8*hv;vZ+=nz*A+(az-nz*vn)*B;
    // 바람을 비껴 맞으면 판이 돈다
    const tq=(kd[i]===3?0:kd[i]===2?6:13)*vn/m*Math.min(m,9)*hv*m;oX+=(ny*az-nz*ay)/m*tq;oY+=(nz*ax-nx*az)/m*tq+.6*nz*hv;oZ+=(nx*ay-ny*ax)/m*tq;
    x+=vX*h;y+=vY*h;z+=vZ*h;let dm=1.6;const fl=gy[i]+.010+.012*se[i];
    if(y<fl&&gw[i]){y=fl;const f=Math.exp(-9*hv);vX*=f;vZ*=f;vY=0;if(s===1){st[i]=4;uc[a3]=ny>=0?1:-1;const yw=Math.atan2(2*(X_*Z_+W_*Y_),1-2*(X_*X_+Y_*Y_));oX=yw;oY=oY*.2;oZ=0;if(t>dropT&&(x-P.x)**2+(z-P.z)**2<120){dropT=t+.7;act.drop(x,z,.05)}break}}
    else if(y<fl){y=fl;if(vY<0)vY*=-.12;const f=Math.exp(-7*hv);vX*=f;vZ*=f;if(um*bl+vk*3>1.5+1.4*se[i]){if(rnd()<hv*14){vY+=.5+rnd()*Math.min(1.6,um*.35);oX+=g3()*10;oZ+=g3()*10}}else{const s_=ny<0?-1:1,gx=gn[i*2],gz=gn[i*2+1];oX+=(nz-gz*s_)*-90*hv*s_;oZ+=(nx-gx*s_)*90*hv*s_;dm=13}}
    const om=Math.sqrt(oX*oX+oY*oY+oZ*oZ),mx=om>26?26/om:1,e=Math.exp(-dm*hv)*mx;oX*=e;oY*=e;oZ*=e;const hx=oX*hv*.5,hy=oY*hv*.5,hz=oZ*hv*.5,a_=X_,b_=Y_,c_=Z_,d_=W_;X_+=hx*d_+hy*c_-hz*b_;Y_+=hy*d_+hz*a_-hx*c_;Z_+=hz*d_+hx*b_-hy*a_;W_-=hx*a_+hy*b_+hz*c_;const l=1/Math.sqrt(X_*X_+Y_*Y_+Z_*Z_+W_*W_);X_*=l;Y_*=l;Z_*=l;W_*=l}
   if(ground&&st[i]===1){if(!qt[i]&&low){const e=.3,g0=low(x,z),g1=low(x+e,z),g2=low(x,z+e);if(g0!=null&&g1!=null&&g2!=null){gn[i*2]=cl(-(g1-g0)/e,-.8,.8);gn[i*2+1]=cl(-(g2-g0)/e,-.8,.8)}}if(vX*vX+vY*vY+vZ*vZ<.012&&oX*oX+oZ*oZ<1&&um<.5&&vk<.05){qt[i]+=dt;if(qt[i]>.5){st[i]=kd[i]===3&&se[i]>.2?3:2;a[i*16+12]=a[i*16+13]=a[i*16+14]=a[i*16+15]=0;vX=vY=vZ=oX=oY=oZ=0}}else qt[i]=.001}
   px[a3]=x;px[a3+1]=y;px[a3+2]=z;vx[a3]=vX;vx[a3+1]=vY;vx[a3+2]=vZ;wx[a3]=oX;wx[a3+1]=oY;wx[a3+2]=oZ;qx[a4]=X_;qx[a4+1]=Y_;qx[a4+2]=Z_;qx[a4+3]=W_;
   const j=i*16;a[j]=x;a[j+1]=y;a[j+2]=z;a[j+3]=sz[i]*(s===3?cl(fd[i]*2):cl(ag[i]/fd[i]));a[j+4]=X_;a[j+5]=Y_;a[j+6]=Z_;a[j+7]=W_;a[j+12]=vX-act.vel.x;a[j+13]=vY;a[j+14]=vZ-act.vel.z;a[j+15]=ground?0:Math.sqrt(oX*oX+oY*oY+oZ*oZ);
   if(gy[i]<-90&&y<P.y-.6){const f=Math.exp(-dt*1.5);a[j+8]*=f;a[j+9]*=f;a[j+10]*=f;if(y<P.y-7&&st[i]===1){st[i]=3;fd[i]=1}}up=i}   // 구멍으로 떨어진 잎은 어둠에 잠긴다
 lb.array.fill(0);
 // ---------- 먼지, 모래, 물안개, 입김: 잡음으로 뜯긴 얇은 겹. 바람 쪽으로 늘어난다
 const M=360,db=new THREE.InstancedInterleavedBuffer(new Float32Array(M*16),16),dg=new THREE.InstancedBufferGeometry();db.setUsage(THREE.DynamicDrawUsage);dg.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));dg.setIndex([0,1,2,0,2,3]);['d0','d1','d2','d3'].forEach((n,i)=>dg.setAttribute(n,new THREE.InterleavedBufferAttribute(db,4,i*4)));dg.instanceCount=0;db.array.fill(-1e3);
 const dm=new THREE.Mesh(dg,new THREE.ShaderMaterial({uniforms:X,transparent:true,depthWrite:false,vertexShader:LIB+SUN+`uniform float tF;attribute vec4 d0,d1,d2,d3;varying vec2 T,Q;varying vec3 P,C;varying vec4 E;   // d0 자리, 시각  d1 속도, 수명  d2 크기, 짙기, 모양+씨앗, 땅 높이  d3 색, 늘어남
void main(){float t=tF-d0.w,l=t/d1.w;T=Q=position.xy;if(l<0.||l>1.){gl_Position=vec4(2.,2.,2.,1.);return;}float k=d2.z<1.?2.1:d2.z<2.?1.7:1.5;vec3 c=d0.xyz+d1.xyz*(1.-exp(-k*t))/k;c.y+=(d2.z>=2.?.02:d2.z<1.?.10:.16)*t;
 float r=d2.x*(.45+1.25*sqrt(l));vec3 v=(viewMatrix*vec4(d1.xyz,0.)).xyz;float vl=length(v.xy);vec2 a=vl>.05?v.xy/vl:vec2(1.,0.);float sp_=length(d1.xyz),st=1.+d3.w*vl/(1.+sp_);vec4 m=viewMatrix*vec4(c,1.);vec2 e=a*T.x*st*r+vec2(-a.y,a.x)*T.y*r*(d2.z>=2.?.42:.62);m.xy+=e;P=c+vec3(0.,dot(vec3(viewMatrix[1][0],viewMatrix[1][1],viewMatrix[1][2]),vec3(e,0.)),0.);
 E=vec4(fract(d2.z),l,d2.y*smoothstep(0.,.07,l)*pow(1.-l,1.35)*smoothstep(.25,1.3,-m.z),d2.w);C=d3.rgb*(amb+scol*sunP(c)*(.24+.70*pow(max(dot(normalize(c-cameraPosition),sd),0.),5.)));T.x*=st;gl_Position=projectionMatrix*m;}`,
 fragmentShader:LIB+AIR+`varying vec2 T,Q;varying vec3 P,C;varying vec4 E;uniform sampler2D wn;void main(){vec2 q=T*.16;float r=dot(Q,Q);if(r>1.)discard;float n=textureLod(wn,q+E.x*7.+vec2(-E.y*.10,E.y*.03),3.6).b*.62+textureLod(wn,q*2.7+E.x*13.+vec2(-E.y*.22,0.),2.8).b*.38;float k=(1.-r)*(1.-r);k*=smoothstep(.27+.20*E.y,.80+.10*E.y,n+.12*k);k*=E.z*smoothstep(0.,.16,P.y-E.w);if(k<.003)discard;gl_FragColor=vec4(max(air(C,P),0.),min(k,.8));}`}));dm.frustumCulled=false;dm.renderOrder=5;dm.layers.set(1);dm.visible=false;G.add(dm);
 let di=0,dl=0;function puff(k,x,y,z,ux,uy,uz,size,al,life,c,str,g){const b=rr(.8,1.2);db.array.set([x,y,z,act.t,ux,uy,uz,life*rr(.75,1.3),size*rr(.7,1.4),al*rr(.6,1.2),k+rnd()*.98,g,c[0]*b,c[1]*b,c[2]*b,str],di*16);di=(di+1)%M;dg.instanceCount=M;dl=Math.max(dl,act.t+life*1.4);db.needsUpdate=true}
 // ---------- 숨결 줄: 파면을 따라가는 가는 가닥. 몇 가닥은 한 번 감긴다
 const B=30,SG=44,rb=new THREE.InstancedInterleavedBuffer(new Float32Array(B*12),12),rg=new THREE.InstancedBufferGeometry();rb.setUsage(THREE.DynamicDrawUsage);{const p=[],ix=[];for(let i=0;i<=SG;i++)p.push(i/SG,-1,0,i/SG,1,0);for(let i=0;i<SG;i++){const a=i*2;ix.push(a,a+1,a+3,a,a+3,a+2)}rg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));rg.setIndex(ix)}['r0','r1','r2'].forEach((n,i)=>rg.setAttribute(n,new THREE.InterleavedBufferAttribute(rb,4,i*4)));rg.instanceCount=0;rb.array.fill(-1e3);
 const SV={value:new THREE.Vector4()},rm=new THREE.Mesh(rg,new THREE.ShaderMaterial({uniforms:{...X,vx:SV},transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:`uniform float tF,px1;uniform vec4 vx;attribute vec4 r0,r1,r2;varying vec3 P;varying float A,S_,L_;   // r0 자리, 시각  r1 방향, 세기(음수면 모으는 가닥)  r2 씨앗, 옆, 위, 감기는 거리
vec3 at(float q){float s=abs(r1.w),e=r2.x*6.283;
 if(r1.w<0.){float l=clamp(q,0.,1.3),a=e+l*(5.+3.*r2.x),r=mix(1.5+.9*r2.x,.12+.22*r2.x,1.-pow(max(1.-l/1.3,0.),1.6));return vx.xyz+vec3(cos(a)*r,(r2.z*1.1-.25)*(r*.55)+.12*sin(a*1.7),sin(a)*r);}
 float R=7.+22.*s,d=R*(1.-exp(-max(q,0.)/(.58+.77*min(s,1.))));vec3 f=r1.xyz,u=normalize(cross(f,vec3(0.,1.,0.))+1e-4),w=cross(u,f);float g=min(d/3.5,1.)*(1.+d*.10);
 vec3 p=r0.xyz+f*d+u*(r2.y*g+.42*g*sin(d*.62+e))+w*(r2.z*g+.26*g*sin(d*.74+e*2.3));if(r2.w>0.){float h=6.2832*smoothstep(r2.w-1.1,r2.w+1.1,d),o=.42+.30*r2.x;p+=-f*sin(h)*o+w*(1.-cos(h))*o+u*h*.05;}return p;}
void main(){float q=tF-r0.w,u=position.x,ln=r1.w<0.?.52:.40+.14*r2.x,L=r1.w<0.?1.5:2.0;if(q<0.||q>L+ln){gl_Position=vec4(2.,2.,2.,1.);return;}float a=q-u*ln;vec3 p=at(a),p2=at(a-.012);P=p;vec4 m=viewMatrix*vec4(p,1.),m2=viewMatrix*vec4(p2,1.);vec2 t=(m.xy/-m.z-m2.xy/-m2.z);float tl=length(t);t=tl>1e-7?t/tl:vec2(1.,0.);float fs=smoothstep(.30,.75,tl*-m.z/max(length(p-p2),1e-4));
 float w=(r1.w<0.?.030+.030*r2.x:.045+.070*r2.x)*sin(3.1416*u),mn=px1*-m.z*.75,ww=max(w,mn);m.xy+=vec2(-t.y,t.x)*position.y*ww;S_=position.y;L_=u*3.+r2.x*40.;
 A=fs*pow(sin(3.1416*u),2.)*min(w/mn,1.)*(a<=0.?0.:1.)*smoothstep(.8,2.0,-m.z)*(r1.w<0.?smoothstep(0.,.40,a)*smoothstep(1.22,.70,a)*vx.w*.42:smoothstep(1.15,.08,a)*smoothstep(0.,.20,a));gl_Position=projectionMatrix*m;}`,
 fragmentShader:LIB+AIR+`varying vec3 P;varying float A,S_,L_;void main(){float b=1.-S_*S_,n=.72+.28*sin(L_*1.7+S_*1.3)*sin(L_*.9+2.);float k=A*b*b*n*.060;   // 또렷한 결이 없는 옅은 숨. 바람은 풀과 잎으로 읽힌다
 if(k<.002)discard;vec3 c=vec3(${act.PAL.breath.join()})*(.10+1.5*dot(amb,vec3(.33)));gl_FragColor=vec4(air(c,P),k);}`}));rm.frustumCulled=false;rm.renderOrder=7;rm.layers.set(1);rm.visible=false;G.add(rm);
 let bi=0,bl_=0;function strand(o,d,s,sx,sy,loop,t0=act.t){rb.array.set([o.x,o.y,o.z,t0,d.x,d.y,d.z,s,rnd(),sx,sy,loop],bi*12);bi=(bi+1)%B;rg.instanceCount=B;rb.needsUpdate=true;bl_=Math.max(bl_,t0+2.8)}
 // ---------- 파면이 지나가는 자리에서 일어나는 것
 const F=[],W_=[];const dir=V3();
 // 제 숨은 더 멀리(40 m) 더 빨리 달리게 하고, 놓은 첫 순간에는 등 뒤에서 앞으로 한 번 확 민다
 const push={t:-9,a:0,w0:0};
 act.on('gust',({o,dir:d,s})=>{if(s<.06||!kit)return;const own=d&&o.distanceTo(act.eye)<1.2,e=d?d.clone().normalize():null;if(own){push.t=act.t;push.a=.30+.85*Math.min(1,s);push.w0=FU.gC.value.w;if(s>.3){const s2=s*(1+.30*Math.min(1,s));FU.gB.value.forEach((B,i)=>{if(Math.abs(FU.gA.value[i].w-act.t)<1e-3&&Math.abs(B.w-Math.min(s,1.2))<1e-3)B.w=s2});s=s2}}const R=7+22*s;F.push({o:o.clone(),d:e,s,R,t:act.t,p:.4,left:0,dl:0});if(F.length>NG)F.shift();
  const n=s<.3?1:Math.round(2+Math.min(1,s));for(let i=0;i<n;i++){dir.copy(e||v0.set(Math.cos(i/n*6.283),.08,Math.sin(i/n*6.283)));dir.y=cl(dir.y,-.10,.5);dir.normalize();const a=(i+.5)/n*2-1;strand(o,dir,s,a*1.7+g3()*.25,(rnd()-.55)*1.0,0,act.t+rnd()*.10)}
  // 입김: 추운 곳에서는 숨이 하얗게 서린다
  if(kit.breath&&e&&o.distanceTo(act.eye)<1.2)for(let i=0,m=9+Math.round(15*s);i<m;i++){const l=i/m,w=(.25+1.1*l)*(1.8+6.5*s),q=.05+.10*l,b=.12+.7*l*s;puff(1,o.x+e.x*b+g3()*q,o.y+e.y*b-.12+g3()*q,o.z+e.z*b+g3()*q,e.x*w+g3()*.4,e.y*w+g3()*.3,e.z*w+g3()*.4,(.10+.16*s)*(.7+.6*l),.42*kit.breath*(1-.4*l),1.5+1.4*s,[.86,.92,.96],1.1,-1e3)}
  if(e&&o.distanceTo(act.eye)<1.5&&vort.k>.1)for(let i=0;i<N;i++)if(st[i]===1){const a=i*3,x=px[a]-vort.x,y=px[a+1]-vort.y,z=px[a+2]-vort.z;if(x*x+y*y+z*z<9){const w=(3+8*Math.min(s,1.3))*rr(.45,1.2);vx[a]=vx[a]*.2+e.x*w+g3()*1.2;vx[a+1]=vx[a+1]*.3+e.y*w+rr(.1,1.5);vx[a+2]=vx[a+2]*.2+e.z*w+g3()*1.2;for(let c=0;c<3;c++)wx[a+c]+=g3()*14}}
  vort.k=0;if(o.distanceTo(act.eye)>1.5)act.sfx('gust',{pos:o,gain:.35+.65*Math.min(1,s)});   // 제 숨소리는 sound.js 가 release 에서 낸다
  if(s>.3&&kit.leaf.length)act.sfx('leaves',{pos:v0.copy(o).addScaledVector(e||v1.set(0,0,0),3).clone(),gain:.3+.5*s});
  tg=act.t;
  // 뒤늦게 지는 잎과 떠오르는 씨앗: 한꺼번에 만들지 않고 몇 초에 걸쳐 흘려보낸다
  if((kit.fall||kit.hover||kit.grain)&&s>.35){W_.push({o:o.clone(),e,s,R,t:act.t,n:0,m:0,near:kit.fall?sites.filter(q=>/maple|oak|alder|young|cedar|hemlock|fir/.test(q[0])&&Math.hypot(q[1]-o.x,q[3]-o.z)<Math.min(R*.8,18)&&(!e||(q[1]-o.x)*e.x+(q[3]-o.z)*e.z>1.5)):[]});if(W_.length>3)W_.shift();
   act.after(.9,()=>act.sfx('leaf_fall',{pos:o,gain:.35*s}))}});
 const LATE=[[[1,2,'lime'],[1,5,'gold'],[1,2,'rust']],[[0,2,'lime'],[0,5,'gold'],[0,2,'rust']]],NDL=[[2,1,'needle']],SEED=[[3,1,'fluff']];
 const w_=q=>1-.6*sm(1.5,5,q);
 function late(f,dt,t){const q=t-f.t,s=f.s,e=f.e;if(q>5||zn==='cistern')return false;if(q<.25)return true;const tree=kit.fall&&f.near.length;f.n+=dt*s*(tree?kit.fall*(q<1.1?46:46-9*(q-1.1)):0)+dt*s*(kit.hover&&q<3.6?(q<1?34:20):0);
  // 모래는 잦아드는 바람에 실뱀처럼 바닥을 기어간다
  if(kit.grain&&q>.5){f.m+=dt*s*(q<2.5?20:20-7.5*(q-2.5));for(let c=0;f.m>=1&&c<3;c++){f.m--;const a0=Math.atan2(e?.z??act.dir.z,e?.x??act.dir.x),a=a0+g3()*.8,b=a0+.35*Math.sin(t*1.3+a*3),r=rr(1.6,9),x=f.o.x+Math.cos(a)*r,z=f.o.z+Math.sin(a)*r,y=land(x,z,f.o.y),u=rr(1.5,2.7)*Math.exp(-q/4);if(wet||f.o.y-y>3)continue;puff(2,x,y+.05,z,Math.cos(b)*u,.02,Math.sin(b)*u,.34,.62*w_(q),1.9,kit.dust[1],4.2,y-.05);if(rnd()<.5)act.fx.emit({pos:v0.set(x,y+.02,z),vel:v1.set(Math.cos(b)*u*1.2,.25,Math.sin(b)*u*1.2),n:3,spread:.3,kind:4,size:.005,alpha:.8,color:kit.grain,life:.8,grav:.5,drag:.9,jitter:.25})}}
  for(let c=0;f.n>=1&&c<4;c++){f.n--;const wx_=e?.x||0,wz_=e?.z||0;
   if(kit.hover&&(!tree||rnd()<.75)){const a=Math.atan2(e?.z??act.dir.z,e?.x??act.dir.x)+g3()*.9,r=q<1?rr(1.2,9):rr(1.3,5.5),x=f.o.x+Math.cos(a)*r,z=f.o.z+Math.sin(a)*r,y=land(x,z,f.o.y);if(wet||f.o.y-y>3.5)continue;leaf(x,y+(q<1?rr(.1,.5):rr(.3,1.7)),z,{g:y,set:SEED,vx:wx_*(q<1?1.5:.3)*s,vz:wz_*(q<1?1.5:.3)*s,vy:rr(.8,2),grow:.25});continue}
   const k=f.near[Math.floor(rnd()*f.near.length)],cl_=rnd()<.72,a=cl_?Math.atan2(e?.z??act.dir.z,e?.x??act.dir.x)+g3()*.70:rnd()*6.283,r=cl_?rr(1.7,7.5):rr(.5,3.2)*k[4],x=(cl_?f.o.x:k[1])+Math.cos(a)*r,z=(cl_?f.o.z:k[3])+Math.sin(a)*r,y=(cl_?f.o.y-1.6:k[2])+(q<1.1?rr(2.1,3.7):rr(3.1,5.8));if(Math.hypot(x-f.o.x,z-f.o.z)>f.R*(1-Math.exp(-q/gk(s))))continue;
   leaf(x,y,z,{vx:wx_*rr(.4,2.2)*s,vz:wz_*rr(.4,2.2)*s,vy:-.2,grow:.35,set:!cl_&&!/maple|oak|alder|young/.test(k[0])?NDL:LATE[cl_?rnd()<.6?0:1:/maple/.test(k[0])?0:1]})}
  return true}
 // 파면이 지난 띠에서 자리를 골라 띄운다
 function shove(t){const q=t-push.t;if(q<0||q>.13)return;const C=FU.gC.value,k=sm(0,.10,q);C.w=push.w0+(-push.a-push.w0)*k;if(C.w<0){const e=act.dir,l=Math.hypot(e.x,e.z)||1;C.x=act.eye.x-e.x/l*1.6;C.z=act.eye.z-e.z/l*1.6;C.y=act.pos.y+.6}FU.gOn.value=1}
 function front(f,t){const d=Math.min(f.R*(1-Math.exp(-(t-f.t)/gk(f.s))),f.R*.95,40);if(d<=f.p+.02)return t-f.t<3;const a0=f.p,s=f.s,K=kit.dust;f.p=d;const area=Math.min((d*d-a0*a0)*.5,(d-a0)*9),w=Math.min(1.15,Math.sqrt(s));
  const pick=()=>{const l=Math.sqrt(a0*a0+(d*d-a0*a0)*rnd()),a=f.d?Math.atan2(f.d.z,f.d.x)+g3()*.62:rnd()*6.283,x=f.o.x+Math.cos(a)*l,z=f.o.z+Math.sin(a)*l,y=land(x,z,f.o.y);return[x,y,z,Math.cos(a),Math.sin(a),l]};
  f.dl+=area*.30*K[4]*w;f.left+=area*.55*kit.n*w;const cap=1-d/(f.R*1.02);
  // 마루: 파면 바로 앞줄. 물 위에서는 줄이 보이게 세우고, 땅에서는 파면 뒤로 몇 m 에 성기게 흩어 풀 사이에서 일어난 것처럼 둔다(한 줄의 흰 점은 인위적으로 보였다). 물 위에서는 물보라, 땅에서는 볕 받은 꽃가루와 먼지다
  if(s>.3&&d>2.2&&cap>.05){f.cr=(f.cr||0)+(d-a0)*(act.calm?1.:2.4);for(let c=0;f.cr>=1&&c<8;c++){f.cr--;const l=Math.max(1.6,a0+(d-a0)*rnd()-rnd()*rnd()*4),a=(f.d?Math.atan2(f.d.z,f.d.x):0)+(rnd()*2-1)*(f.d?.68:3.14),ux=Math.cos(a),uz=Math.sin(a),x=f.o.x+ux*l,z=f.o.z+uz*l,y=land(x,z,f.o.y);if(f.o.y-y>5+l*.3||y-f.o.y>4)continue;const U_=(2.6+5*Math.min(s,1.2))*Math.max(.3,cap),on=water(x,z)>=y-.001,h=on?.03:POL[zn]?.38:.06;
    act.fx.emit({pos:v0.set(x,y+h,z),vel:v1.set(ux*U_*.55,on?1.5:.9,uz*U_*.55),n:on?8:3,spread:on?.55:.8,jitter:on?.16+.02*l:.45+.07*l,kind:on?2:4,size:on?.005+.0021*l:.0035+.0011*l,alpha:on?.6:.42,color:on?[.80,.88,.92]:POL[zn]||kit.grain||[.60,.66,.70],life:on?.8:2.1,grav:on?.8:.05,drag:1.4})}}
  for(let c=0;f.dl>=1&&c<6;c++){f.dl--;const[x,y,z,ux,uz,l]=pick();if(f.o.y-y>4+l*.3||cap<.05)continue;const U_=(3.2+7*Math.min(s,1.2))*Math.max(.25,cap),far=l>13,sc=1+Math.max(0,l-6)*.07,wet=water(x,z)>=y-.001;
   if(wet&&(kit.spray||kit.drops||zn==='cistern')){puff(1,x,y+.10,z,ux*U_*.7,.35,uz*U_*.7,K[3]*1.0,.17*w,1.7,[.62,.70,.76],1.3,y);if(rnd()<.6)puff(1,x,y+.12,z,ux*U_*.22,.10,uz*U_*.22,K[3]*1.5,.24*w,4.2,[.62,.70,.76],1.2,y);if(rnd()<s)act.fx.emit({pos:v0.set(x,y+.04,z),vel:v1.set(ux*U_*.5,1.1+1.1*s,uz*U_*.5),n:5,spread:.8,kind:2,size:.007,jitter:.25})}
   else if(K[0]===2){for(let e=0;e<2;e++)puff(2,x+g3()*.4,y+.07,z+g3()*.4,ux*U_*1.1,.12,uz*U_*1.1,K[3]*sc,K[2]*w,1.25,K[1],3.2,y-.05);if(rnd()<.6)puff(2,x,y+.05,z,ux*U_*.34,.03,uz*U_*.34,K[3]*1.3,K[2]*w*.62,4.6,K[1],2.6,y-.05);if(!far)act.fx.emit({pos:v0.set(x,y+.03,z),vel:v1.set(ux*U_*1.0,.7+.6*s,uz*U_*1.0),n:8,spread:.8,kind:4,size:.0055,alpha:.9,color:kit.grain,life:.7,grav:.75,drag:1.1,jitter:.3})}
   else{puff(K[0],x,y+.12,z,ux*U_*.62,.25+.35*rnd(),uz*U_*.62,K[3]*sc,K[2]*w,1.7,K[1],1.5,y-.04);if(kit.snow&&!far)act.fx.emit({pos:v0.set(x,y+.05,z),vel:v1.set(ux*U_*.6,.8+s,uz*U_*.6),n:9,spread:.8,kind:4,size:.006,alpha:.75,grav:.10,drag:1.6,life:1.8,jitter:.35})}}
  for(let c=0;f.left>=1&&c<7;c++){f.left--;const[x,y,z,ux,uz,l]=pick();if(l>17||f.o.y-y>4||cap<.05||water(x,z)>=y-.001)continue;const w_=rr(.2,1)*(.8+3*s)*cap;leaf(x,y+.05,z,{g:y,vx:ux*w_,vz:uz*w_,vy:rr(.8,3.4)*(.5+s*.6),grow:.05})}
  return true}
 // ---------- 머금기: 둘레의 땅에서 잎과 티끌이 떠올라 눈앞으로 모인다
 let want=0,hold=0,nx=0,stk=0;
 let big=0;act.on('charge',({k,target:g})=>{hold=act.t;want=k;big=1.75;if(g?.big){const p=g.pos?.isVector3?g.pos:g.pos?.();if(p)big=cl(Math.hypot(p.x-act.eye.x,p.z-act.eye.z)*.5,1.75,5.5)}});   // 큰 대상을 깨울 때는 눈앞을 비우고 대상 쪽에서 모은다
 act.on('hold',()=>{nx=0;stk=0});
 function gather(dt,t){const on=t-hold<.09&&want>0,k=on?want:0;if(on&&kit){const e=act.dir,l=Math.hypot(e.x,e.z)||1,ax=act.eye.x+e.x*big,az=act.eye.z+e.z*big,ay=act.eye.y+cl(e.y,-.45,.5)*Math.min(big,2.4)-.22;if(vort.k<.02){vort.x=ax;vort.y=ay;vort.z=az}const m=1-Math.exp(-dt*7);vort.x+=(ax-vort.x)*m;vort.y+=(ay-vort.y)*m;vort.z+=(az-vort.z)*m;vort.k+=(Math.max(.12,k)-vort.k)*(1-Math.exp(-dt*8));
   const f=Math.atan2(e.z/l,e.x/l);nx+=dt*kit.n*(k<.35?120:k<1?52:7);while(nx>=1){nx--;const a=f+g3()*.95,d=rr(1.2,2.4+3.2*k),x=act.eye.x+Math.cos(a)*d,z=act.eye.z+Math.sin(a)*d,y=land(x,z,act.pos.y+.4);if(Math.abs(y-act.pos.y)<1.6)leaf(x,y+.015,z,{g:y,lie:1,grow:.12,vx:(vort.x-x)*.9,vz:(vort.z-z)*.9,vy:rr(.6,2.)})}
   stk+=dt*8;while(stk>=1){stk--;if(rnd()<.26)strand(v0.set(vort.x,vort.y,vort.z),v1.set(0,0,0),-1,0,rnd(),0);
    // 티끌: 눈가루, 모래, 물안개가 같은 점으로 빨려 든다
    const a=f+g3()*1.3,d=rr(1.2,2.6),x=vort.x+Math.cos(a)*d*.8,z=vort.z+Math.sin(a)*d*.8,y=Math.min(vort.y,Math.max(land(x,z,act.pos.y+.4),act.pos.y-.8)+rr(.05,.5)),c=kit.snow?[.62,.72,.80]:kit.grain||kit.dust[1];puff(kit.dust[0]===2?0:kit.dust[0],x,y,z,(vort.x-x)*1.9,(vort.y-y)*1.5+.2,(vort.z-z)*1.9,.20,kit.dust[2]*.30,1.0,c,1.2,-1e3);
    act.fx.emit({pos:v0.set(x,y,z),vel:v1.set((vort.x-x)*1.5,(vort.y-y)*1.4+.3,(vort.z-z)*1.5),n:3,spread:.25,kind:kit.snow?4:1,size:kit.snow?.005:.006,alpha:kit.snow?.8:.7,color:c,grav:0,drag:.7,life:1.2,jitter:.2})}}
  else vort.k*=Math.exp(-dt*9);if(vort.k<.01)vort.k=0;SV.value.set(vort.x,vort.y,vort.z,cl(vort.k*1.6))}
 // 달릴 때 발밑의 마른 것이 튄다
 act.on('step',({pos,run})=>{if(!kit||act.tour)return;const y=pos.y,w=water(pos.x,pos.z)>=y-.05;if(w||!run&&kit.dust[0]!==2)return;const k=kit.dust,b=run?1:.45;puff(k[0],pos.x,y+.05,pos.z,-act.vel.x*.12,.2,-act.vel.z*.12,.16,k[2]*.4*b,1.1,k[1],.6,y-.03)});
 // 자동 둘러보기: 아무것도 누르지 않아도 이따금 산들바람이 앞에서 지나간다
 // 스친 가지에서 한두 장이 떨어지고, 걸음마다 발치의 마른 잎이 뒤집힌다
 let bn=0;act.on('brush',({pos,dir:d,s,kind})=>{if(!kit||!kit.leaf.length||kind<2&&rnd()>.25||rnd()>.35+.6*s)return;const m=kind===3&&rnd()<.4+.4*s?2:1;for(let i=0;i<m;i++)leaf(pos.x+g3()*.25,pos.y+.05+g3()*.12,pos.z+g3()*.25,{vx:d.x*(.5+1.4*s)+g3()*.5,vz:d.z*(.5+1.4*s)+g3()*.5,vy:.2+.5*s,grow:.10})});
 act.on('step',({pos,run,foot})=>{if(!kit||!kit.fall||act.tour)return;bn+=run?1.6:.7;const v=act.vel,l=Math.hypot(v.x,v.z)||1,u=v.x/l,w=v.z/l,q=run?1:.45;while(bn>=1){bn--;const a=rr(.15,.75),b=(foot?1:-1)*rr(.08,.42),x=pos.x+u*a-w*b,z=pos.z+w*a+u*b,y=land(x,z,pos.y+.4);if(wet||Math.abs(y-pos.y)>.4)continue;const i=leaf(x,y+.015,z,{g:y,lie:1,grow:.08,vx:u*(.5+1.7*q)-w*b*2.2*q,vz:w*(.5+1.7*q)+u*b*2.2*q,vy:.7+1.1*q*rnd()});
  if(i>=0){const c=lb.array,j=i*16+8,d=rr(.30,.52);c[j]*=d;c[j+1]*=d*.80;c[j+2]*=d*.72}}});   // 오래 밟힌 잎은 갓 떨어진 잎보다 어둡고 갈색이다
 // 앞을 보고 걷는 눈에는 발밑이 들지 않는다(가장 가까운 땅이 3 m 앞이다). 그래서 걸음마다 밀린 공기가 고리로 퍼지며(field.js) 풀을 눕히는 바로 그때, 2~5 m 앞의 길섶에서 마른 잎이 뛰고 씨앗과 꽃가루가 인다
 // [잎, 씨앗, 꽃가루] 한 걸음에 몇 개. 꽃가루 색은 풀마다 다르지 않게 하나로 둔다
 const RISE={forest:[1.5,.25,.9],gorge:[.5,1.8,1.3],terrace:[.45,1.6,1.2],ruins:[1.2,1.1,1.3]},cr=[0,0,0],STRAW=[[2,3,'dry'],[0,1,'gold'],[0,1,'rust']];
 act.on('step',({pos,run})=>{const K=kit&&RISE[zn];if(!K||act.tour)return;const v=act.vel,s=Math.hypot(v.x,v.z);if(s<.6)return;const u=v.x/s,w=v.z/s,q=(run?1.5:1)*(act.calm?.45:1),lp=4.4+.6*s;for(let c=0;c<3;c++){cr[c]+=K[c]*q;while(cr[c]>=1){cr[c]--;const a=rr(1.9,5.2),b=(rnd()<.5?-1:1)*(c===0?rr(.1,1.2):rr(.5,1.7)),X=pos.x+u*a-w*b,Z=pos.z+w*a+u*b;
   act.after(Math.hypot(a,b)/lp,()=>{const y=land(X,Z,pos.y+.8);if(wet||Math.abs(y-pos.y)>1.4||!kit)return;const e=1/Math.hypot(a,b),ox=(u*a-w*b)*e,oz=(w*a+u*b)*e;   // 몸에서 바깥으로
    if(c===0)leaf(X,y+.02,Z,{g:y,lie:1,grow:.10,set:zn==='ruins'||zn==='gorge'||zn==='terrace'?STRAW:null,vx:ox*rr(.5,1.3)*q,vz:oz*rr(.5,1.3)*q,vy:rr(1.0,1.9)*(run?1.2:1)});
    else if(c===1)leaf(X,y+rr(.25,.6),Z,{g:y,set:SEED,grow:.25,vx:ox*.7,vz:oz*.7,vy:rr(.9,1.7)});
    else{for(let i=0;i<3;i++)puff(0,X+g3()*.12,y+rr(.18,.45),Z+g3()*.12,ox*rr(.25,.6),rr(.15,.42),oz*rr(.25,.6),.13,.30,2.1,[.46,.40,.20],.5,y-.05);act.fx.emit({pos:v0.set(X,y+.32,Z),vel:v1.set(ox*.45,.55,oz*.45),n:11,spread:.40,jitter:.13,kind:4,size:.0085,alpha:.9,color:POL[zn]||POL.gorge,life:2.6,grav:.012,drag:1.5})}})}}});
 const POL={forest:[.60,.56,.26],gorge:[1.0,.92,.52],terrace:[1.1,1.0,.66],ruins:[1.15,.84,.42]};   // 볕을 받은 밝기. 풀과 같은 밝기면 보이지 않는다
 let nb=14;function breeze(t){if(!act.tour||act.shot||t<nb)return;nb=t+rr(15,24);if(act.cur==='cistern'||U.under.value>.5)return;const a=rnd()*6.283,o=v0.copy(act.eye).addScaledVector(act.dir,4);o.x-=Math.cos(a)*7;o.z-=Math.sin(a)*7;act.wind(o,v1.set(Math.cos(a),0,Math.sin(a)),.42)}
 // 셰이더를 미리 만들어 첫 숨에서 멈칫하지 않게 한다
 let warm=0;
 return{zones:null,close(){},tick(dt,t){if(src&&src.z.fx!==src.fx){src=null;X.sh.value=none;zn=null}   // 그림자 그림을 빌려 온 구역이 버려졌다
   const p=place();if(p!==zn&&Z[act.cur]?.state===2||kit&&!low&&Z[act.cur]?.low)enter(p);if(!kit)return;
   if(warm<3){warm++;lm.visible=dm.visible=rm.visible=true;lg.instanceCount=dg.instanceCount=rg.instanceCount=1}
   {const f=Z[act.cur]?.fx?.uniforms,dk=act.cur==='cistern'||!f?.scol||act.cur==='ice'&&act.eye.x<56;X.scol.value=dk?zero:f.scol.value;const a=dk&&kit.cave||kit.amb;v0.set(a[0],a[1],a[2]);X.amb.value.lerp(v0,1-Math.exp(-dt*3))}
   X.px1.value=2*Math.tan(act.cam.fov*Math.PI/360)/act.R.domElement.height;breeze(t);gather(dt,t);shove(t);for(let i=F.length;i--;)if(!front(F[i],t))F.splice(i,1);for(let i=W_.length;i--;)if(!late(W_[i],dt,t))W_.splice(i,1);
   if(warm>=3){bed(dt,t);sim(Math.min(dt,.05),t);dm.visible=t<dl;rm.visible=t<bl_}}}}
