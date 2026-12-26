// 얼음동굴의 폭포: 빙하 굴뚝(물랭)에서 쏟아지는 녹은 물. 물기둥, 흩어지는 방울, 물안개, 떨어진 자리의 거품. real.js 가 부른다
// 물은 떠난 시각 e = 지금 - 떨어진 시간 t 로 무늬를 읽는다. 그래서 덩이가 중력대로 빨라지고 아래로 갈수록 벌어진다
import * as THREE from 'three';
const C=[22.2,-93.2],Y0=81.2,V0=1.6,YW=68.03,T=(-V0+Math.sqrt(V0*V0+19.6*(Y0-YW)))/9.8,f=v=>v.toFixed(4);
const HEAD=`const vec2 C0=vec2(${f(C[0])},${f(C[1])});const float TF=${f(T)},Y0=${f(Y0)},YW=${f(YW)};
float hs(float n){return fract(sin(n*91.7)*4375.85);}
float yAt(float t){return Y0-${f(V0)}*t-4.9*t*t;}
float wAt(float z){return .19+.13*z+.38*z*z;}                       // 물기둥의 반지름: 매끈한 밧줄로 나와 떨어지며 풀린다
vec2 sway(float t,float e){float z=t/TF;return vec2(sin(e*1.7)+.6*sin(e*3.9+1.),cos(e*1.3)+.5*sin(e*4.7))*.055*z*(1.+z);}
float surge(float e){return .5+.5*sin(e*2.3+1.4*sin(e*.83))*.55+.225*sin(e*5.9+2.*sin(e*1.7));}   // 물의 양이 숨 쉬듯 늘고 준다
vec3 amb(float y){return mix(vec3(.12,.42,.66),vec3(.36,.92,1.24),smoothstep(YW,Y0-3.,y));}   // 빛은 굴뚝에서 내려온다
`;
export function iceFall({U,COM}){
 const own=[],out=[],rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(9241);
 const add=(g,m,o,r=9)=>{const x=new THREE.Mesh(g,m);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(C[0],(Y0+YW)/2,C[1]),r);x.renderOrder=o;x.layers.set(1);x.userData.mk='빙하 폭포';own.push(m);out.push(x);return x};
 const mat=(v,fr)=>new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:COM+HEAD+v,fragmentShader:COM+HEAD+'uniform sampler2D ft,fo;'+fr});
 // ---------- 물기둥: 보는 쪽을 향한 띠 하나에서 동그란 껍질 세 겹의 앞뒤를 셈한다. 돌아가며 보아도 둥글다
 {const N=44,p=[],ix=[];for(let i=0;i<=N;i++){p.push(-1,i/N,0,1,i/N,0);if(i<N){const a=i*2;ix.push(a,a+1,a+3,a,a+3,a+2)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);
 add(g,mat(`varying vec4 Q;varying vec3 P;void main(){float t=position.y*TF,e=time-t,z=position.y,W=wAt(z);vec2 c=C0+sway(t,e);vec3 q=vec3(c.x,yAt(t),c.y);q.xz+=gust(q).xz*z*z*.9;vec2 d=normalize(cameraPosition.xz-q.xz),r=vec2(-d.y,d.x);float x=position.x*W*1.75;q.xz+=r*x;P=q;Q=vec4(x,t,W,atan(d.y,d.x));gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,
 `varying vec4 Q;varying vec3 P;
void main(){float x=Q.x,t=Q.y,W=Q.z,z=t/TF,e=time-t,sg=surge(e),fl=YW-P.y;if(fl>.10)discard;
 float dl=smoothstep(.10,.55,z),lo=smoothstep(.45,1.,z),y=Y0-P.y,tau=0.,lit=0.,nx=0.;
 // 공기에 붙들려 늦게 내려오는 솜뭉치(초속 8 m)
 float az=Q.w*.1591549,pf=texture2D(fo,vec2(az*2.+x*.55,y*.21-time*1.7)).a,pg=texture2D(fo,vec2(az*3.+x*1.1+.37,y*.44-time*3.3)).a;
 for(int i=0;i<3;i++){float k=float(i),R=W*(.52+.30*k)*(1.+((pf-.5)*.34+(pg-.5)*.36)*dl),s=x/R;if(abs(s)>=1.)continue;float as_=asin(s)*.1591549,pl=min(1./sqrt(1.-s*s+.02),2.1),n=2.+k;
  vec2 u1=vec2((az+as_)*n+k*.31,e*(.85+.42*k)+k*.23),u2=vec2((az+.5-as_)*n+k*.31+.5,e*(.85+.42*k)+k*.23);float bi=2.7-.45*k+.5*lo;vec4 a=texture2D(ft,u1,bi),b=texture2D(ft,u2,bi+.5);
  float m=.62*a.r+.16*a.g+.22*b.r+(a.b-.5)*.55*dl+(pf-.5)*.26*dl+(pg-.5)*.62*lo+(sg-.5)*.13*dl;
  float hole=mix(.06,.10+.17*k,dl),den=smoothstep(hole,hole+mix(.60,.62,dl),m);if(k<.5)den=max(den,.20+.42*a.r);
  den*=mix(1.,smoothstep(1.,.50,abs(s)+(.45-a.r)*.55),dl*.9);   // 겉은 판의 끝이 아니라 덩이의 테두리다
  float w=(k<.5?1.05:k<1.5?.72:.42)*mix(1.,.80,lo);tau+=den*w*pl*mix(.75,1.,dl);lit+=den*w*(.55+.45*a.r+.35*(a.a-.5));nx+=(a.a-.5)*den*w;}
 // 바깥으로 풀려 나가는 고운 물보라
 float ho=exp(-x*x/(W*W)*2.1)*z*z;tau+=ho*smoothstep(.25,.85,pf*.65+pg*.45+(sg-.5)*.25)*.85;
 float al=(1.-exp(-tau*mix(.85,1.35,dl)))*smoothstep(1.75,1.25,abs(x)/W)*smoothstep(-.10,.12,-fl);if(al<.01)discard;
 float th=clamp(lit*.75+ho*.4,0.,1.25);vec3 A=amb(P.y),c=A*mix(vec3(.45,.74,.88),vec3(1.06,1.03,1.02),smoothstep(.10,.95,th))*(.50+.72*th+nx*1.1);
 // 갓 나온 물은 아직 유리 같다. 결을 따라 빛이 길게 비친다
 c+=(1.-dl)*A*pow(max(nx*2.2+.35,0.),3.)*.9;
 vec3 f0=air(vec3(0.),P);gl_FragColor=vec4(max(air(c,P),0.),min(al,.97));}`),4)}
 const quads=(n,fn)=>{const g=new THREE.InstancedBufferGeometry(),a=[];for(let i=0;i<n;i++)a.push(...fn(i));g.setIndex([0,1,2,0,2,3]);g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setAttribute('s',new THREE.InstancedBufferAttribute(new Float32Array(a),4));g.instanceCount=n;return g};
 // ---------- 물기둥에서 떨어져 나온 방울. 빠르기만큼 길어 보인다
 add(quads(230,()=>[rnd(),rnd(),rnd(),rnd()]),mat(`attribute vec4 s;varying vec2 T;varying float A;varying vec3 P;void main(){float q=time/TF+s.x,l=fract(q),id=floor(q),t0=.25+.5*hs(id+s.y*37.),z=t0+(1.-t0)*l,t=z*TF,h=hs(id*1.7+s.z*53.),a=6.2832*hs(id*2.3+s.w*71.);float W=wAt(z),out_=(z-t0)*TF*(.25+1.0*h*h);vec2 c=C0+sway(t,time-t);vec3 p=vec3(c.x+cos(a)*(W*.75+out_),yAt(t),c.y+sin(a)*(W*.75+out_));p.xz+=gust(p).xz*z*1.4;float v=${f(V0)}+9.8*t,r=.005+.011*s.w*s.w;
  vec3 F=normalize(cameraPosition-p),R=normalize(cross(vec3(0.,1.,0.),F));T=position.xy;A=smoothstep(0.,.12,l)*step(YW,p.y);p+=R*position.x*r+vec3(0.,1.,0.)*position.y*(r+v*.0075);P=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 `varying vec2 T;varying float A;varying vec3 P;void main(){float d=dot(T,T);if(d>1.||A<.01)discard;gl_FragColor=vec4(air(amb(P.y)*1.15,P),A*(1.-d)*.42);}`),5);
 // ---------- 떨어진 자리에서 튀는 물. 낮게 넓게 퍼지는 것과 높이 솟는 것
 add(quads(170,()=>[rnd(),rnd(),rnd(),rnd()]),mat(`attribute vec4 s;varying vec2 T;varying float A;varying vec3 P;void main(){float vy=mix(1.1,4.3,s.y*s.y),L=2.*vy/9.8+.04,q=time/L+s.x*17.,l=fract(q)*L,id=floor(q),a=6.2832*hs(id*1.9+s.z*41.),vh=mix(1.7,.45,s.y)*(.35+hs(id+s.w*29.)),k=.55+.9*surge(time-l-TF);vec3 p=vec3(C0.x+cos(a)*(.18+.30*s.w+vh*l),YW+.02+(vy*l-4.9*l*l)*k,C0.y+sin(a)*(.18+.30*s.w+vh*l)),v=vec3(cos(a)*vh,(vy-9.8*l)*k,sin(a)*vh);float r=.004+.010*s.w*s.w*s.w+.003*s.z;vec3 F=normalize(cameraPosition-p),D=normalize(v+1e-4),R=normalize(cross(D,F));T=position.xy;A=smoothstep(L,L*.8,l);p+=R*position.x*r+D*position.y*(r+length(v)*.007);P=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 `varying vec2 T;varying float A;varying vec3 P;void main(){float d=dot(T,T);if(d>1.)discard;gl_FragColor=vec4(air(amb(P.y+4.)*1.15,P),A*(1.-d)*.55);}`),5,4);
 // ---------- 물안개: 부딪힌 바람에 밀려 바닥을 따라 퍼지다 천천히 떠오른다
 add(quads(30,i=>[(i+rnd()*.6)/30,rnd(),rnd(),rnd()]),mat(`attribute vec4 s;varying vec2 T;varying vec3 P;varying float A,B;void main(){float big=step(.62,s.w),rt=mix(.62,.16,big),q=time*rt*(.8+.4*s.z)+s.x*13.,l=fract(q),id=floor(q),a=6.2832*hs(id*1.3+s.y*61.),d=(1.-exp(-l*3.))*mix(1.05,2.3,big)*(.5+.7*s.z);vec3 p=vec3(C0.x+cos(a)*d+l*.35,YW+.12+mix(.75,1.9,big)*pow(l,.8)*(.45+.6*s.y),C0.y+sin(a)*d);p+=gust(p)*1.6*(.3+l);float r=mix(.20,.45,big)+l*mix(.55,1.25,big);vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);T=position.xy;A=smoothstep(0.,.12,l)*pow(1.-l,1.5)*mix(.66,.24,big)*smoothstep(.5,2.6,distance(cameraPosition,p));B=s.x*7.+id*.37;p+=(X*position.x+Y*position.y)*r+normalize(cameraPosition-p)*min(r*.95,distance(cameraPosition,p)*.5);P=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 `varying vec2 T;varying vec3 P;varying float A,B;void main(){float r=dot(T,T);if(r>1.)discard;float n=texture2D(fo,T*.16+vec2(B,B*.7-time*.05)).a*.65+texture2D(fo,T*.37+vec2(B*.6+.3,B-time*.11)).a*.35,k=1.-r;float a=k*k*smoothstep(.22,.74,n+.12*k)*A*smoothstep(-.02,.38,P.y-YW);if(a<.004)discard;gl_FragColor=vec4(air(amb(YW+4.5)*(.62+.30*n),P),a);}`),6,5);
 // ---------- 웅덩이: 끓는 거품이 바깥으로 밀려나 그물로 풀리고, 물살을 따라 서쪽 아래로 흘러간다
 {const g=new THREE.PlaneGeometry(11,6.4,22,12);g.rotateX(-Math.PI/2);g.translate(2.2,0,0);
 add(g,mat(`varying vec3 P;void main(){vec3 q=vec3(position.x+C0.x,0.,position.z+C0.y);q.y=YW+.055-.055*position.x+.025*position.z;float r=length(position.xz);q.y+=.05*exp(-r*r*2.4);P=q;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,
 `varying vec3 P;void main(){vec2 o=P.xz-C0;float r=length(o),dn=max(o.x,0.),sg=surge(time-TF),an=atan(o.y,o.x);vec2 rd=o/max(r,.15),fl=rd*(1.15*exp(-r*.62))+vec2(.62,0.)*smoothstep(.3,1.8,r);
 // 무늬는 물살을 타고 간다. 두 벌을 어긋난 때에 되돌려 섞고, 되돌릴 때마다 자리를 바꿔 같은 그림이 돌아오지 않는다
 float p_=time*.8+.35*sin(P.x*1.3+sin(P.z*1.9)),t1=fract(p_),t2=fract(p_+.5),bl=abs(t1*2.-1.),wn_=1./sqrt(bl*bl+(1.-bl)*(1.-bl));vec2 q0=P.xz-fl*1.25*(t1-.5)+floor(p_)*vec2(.373,.617),q1=P.xz-fl*1.25*(t2-.5)+floor(p_+.5)*vec2(.373,.617)+vec2(.37,.71);
 vec4 F=mix(texture2D(fo,q0*.40),texture2D(fo,q1*.40),bl),G=mix(texture2D(fo,q0*1.15),texture2D(fo,q1*1.15),bl);
 // m = 이 자리를 덮는 넓이. 부딪힌 데는 꽉 차고, 물덩이가 때릴 때마다 밀려난 고리가 바깥으로 달리며, 물살 쪽으로는 줄기 몇 가닥으로 풀린다
 float ring=pow(.5+.5*sin(r*3.1-time*3.4+(F.a-.5)*3.+.6*sin(an*3.)),2.),jt=.5+.5*sin(o.y*4.2+sin(o.x*1.1+1.)*1.3+(F.b-.5)*2.5);
 float m=clamp(exp(-r*r*1.5)*(1.1+.3*(sg-.5))+exp(-r*.95)*(.34+.42*ring)+exp(-abs(o.y)*1.05-dn*.30)*(.16+.52*jt)*smoothstep(.2,1.5,dn)+(F.a-.5)*.45*smoothstep(4.,.6,r),0.,1.);
 float rk=clamp(.5+((F.r-.5)*.62+(G.r-.5)*.50)*wn_*1.2,0.,1.),lo_=1.-m,sf=mix(.05,.20,m),net=smoothstep(lo_-sf,lo_+sf,rk)*smoothstep(.04,.16,m),core=exp(-r*r*2.)*smoothstep(.25,.7,G.a*.6+F.a*.4+.35*exp(-r*r*3.));float foam=clamp(net*(.52+.28*G.g+.20*smoothstep(lo_,lo_+.5,rk))+core*.5,0.,1.);
 foam=max(foam,smoothstep(.15,.7,m)*.26*(.4+1.2*F.b));   // 그물 구멍 속도 잔공기로 뿌옇다
 // 고리 물결의 마루가 빛을 받는다
 float w=r*7.5-time*8.5+(F.a-.5)*2.2,rg=pow(.5+.5*sin(w),4.)*exp(-r*.85)*smoothstep(.6,1.4,r)*.15*smoothstep(.3,.7,F.a);
 float ed=smoothstep(3.2,2.3,abs(o.y))*smoothstep(-3.2,-2.2,o.x)*smoothstep(7.6,4.5,o.x),al=clamp(foam*.92+rg,0.,1.)*ed;if(al<.008)discard;
 vec3 A=amb(YW+4.);vec3 c=A*(.30+.34*G.g+.42*smoothstep(lo_,lo_+.7,rk)+.35*(F.b-.3)+.25*(G.a-.5))+A*rg*.6;gl_FragColor=vec4(max(air(c,P),0.),al);}`),3,8)}
 return{out,own};
}
