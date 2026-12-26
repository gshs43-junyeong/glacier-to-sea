// 가까운 넓은잎: 눈에서 REACH 안에 든 잎 카드를 숨기고, 그 자리에 잎을 한 장씩 단 잔가지를 세운다. tree.js 가 쓴다
// 잎 한 장의 그림은 treetex.py single 이 만든 leaf1.webp(왼쪽 단풍, 오른쪽 달걀꼴), 잔가지의 생김새는 treetex.py 의 broad() 와 같은 규칙이다
import * as THREE from 'three';
export const REACH=4.6,FADE=.5,HI=2.1,CAP_=520;                       // 바뀌는 거리, 섞이는 너비, 잎을 더 잘게 나누는 거리(m), 한 번에 세우는 최대 수
export const KIND={maple:0,vine:0,alder:1,oak:1};                     // 나무 종류 -> 잎 모양
const nz=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},add=(a,b,k=1)=>a.map((x,i)=>x+b[i]*k),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// 잔가지 하나: x 옆, y 뻗는 쪽(0~1), z 앞면. 정점마다 lf = (잎마다 다른 값, 위쪽 잎에 가린 정도, 잎자루에서 잰 거리, 잎이면 잎 크기(.5 아래) | 가지면 1)
export function sprigGeo(kind,hi,seed=41){
 let g=seed+kind*977;const rnd=()=>(g=(g*16807)%2147483647)/2147483647,U=(a,b)=>a+(b-a)*rnd(),G=(m,s)=>m+s*Math.sqrt(-2*Math.log(rnd()+1e-9))*Math.cos(6.2831853*rnd());
 const P=[],N=[],T=[],L=[],I=[],leaves=[],mp=kind===0,n=mp?9:10,tw=[],wood=(p,nn,u)=>{P.push(...p);N.push(...nn);T.push(u,0);L.push(.5,.8,0,1);return P.length/3-1};
 for(let i=0;i<n;i++){const a=(-74+148*i/(n-1)+G(0,6))*Math.PI/180,R=Math.min((.93-.20*Math.abs(a))*U(.74,1),.46/Math.max(Math.abs(Math.sin(a)),.05))*(i%3===1?U(.5,.72):1),z=G(0,.24),d0=nz([Math.sin(a),Math.cos(a),z]),y0=U(0,.12),bx=-Math.sin(a)*.05,bz=-U(.02,.10),at=u=>[d0[0]*R*u+bx*u*u*R,y0+d0[1]*R*u,d0[2]*R*u+bz*u*u*R*1.6],dir=u=>nz([d0[0]+2*bx*u,d0[1],d0[2]+3.2*bz*u]);
  tw.push([at,dir]);const us=mp?[...(R>.6?[.36,.60,.85]:[.45,.82]).flatMap(u=>[[u,-1],[u,1]]),[1,0]]:[...Array(R>.6?7:5)].map((_,j,A)=>[.22+.74*j/A.length,j%2?1:-1]).concat([[1,0]]),tb=rnd();
  for(const[u,sg]of us){const drop=rnd()<.07,q=at(u),d=dir(u),a2=U(42,80)*Math.PI/180*sg,D=nz([d[0]*Math.cos(a2)+d[1]*Math.sin(a2),-d[0]*Math.sin(a2)+d[1]*Math.cos(a2),G(-.10,.34)]),W=(mp?.160:.115)*U(.66,1.2)*(sg?1:1.08),st=mp?W*U(.34,.62):W*.14,b=[q[0]+D[0]*st,q[1]+D[1]*st,q[2]+D[2]*st+U(0,.07)];
   let nn=nz([G(0,.40),G(.10,.40),1]);const k=dot(nn,D);nn=nz(add(nn,D,-k));if(!drop)leaves.push({q,b,D,nn,S:cross(D,nn),W:W*(mp?1.10:1.07),r:tb*.45+rnd()*.55,y:u,fold:mp?U(.04,.26):U(.10,.40),curl:mp?U(.12,.55):U(.08,.42),tw:G(0,.12)})}}
 // 가지: 세모 대롱
 for(const[at,dir]of tw){const m=hi?4:2,R=[];for(let s=0;s<=m;s++){const u=s/m,p=at(u),d=dir(u),x=nz(cross(d,[0,0,1])),y=cross(x,d),r=.0062*(1-.72*u),q=[];for(let k=0;k<3;k++){const w=k*2.0944+.5,nn=add(x.map(v=>v*Math.cos(w)),y,Math.sin(w));q.push(wood(add(p,nn,r),nn,u))}R.push(q)}
  for(let s=0;s<m;s++)for(let k=0;k<3;k++){const a=R[s][k],b=R[s][(k+1)%3],c=R[s+1][k],d=R[s+1][(k+1)%3];I.push(a,b,d,a,d,c)}}
 // 잎: 가운데 맥에서 접히고 끝으로 갈수록 처진다. hi 는 세로 세 칸, 아니면 한 칸
 const BS=[],jy=mp?.22:.03,rows=hi?[0,.34,.68,1]:[0,1],hgt=(e,x,y)=>e.fold*Math.abs(x)*.9-e.curl*(x*x*(mp?.9:.35)+Math.max(y,0)*Math.max(y,0))*.62+e.tw*x*y;
 for(const e of leaves){const c=add(e.b,e.D,e.W*.36);e.c=c;
  const s=nz(cross(e.D,[0,0,1])),i0=wood(add(e.q,s,.0021),[0,0,1],1),i1=wood(add(e.q,s,-.0021),[0,0,1],1),i2=wood(add(e.b,e.D,e.W*.02),[0,0,1],1);L[i2*4+2]=0;I.push(i0,i1,i2)}
 for(const e of leaves){const i0=P.length/3;for(const v of rows)for(const x of[-.5,0,.5]){const y=v-jy,h=hgt(e,x,y),q=add(add(add(e.b,e.S,x*e.W),e.D,y*e.W),e.nn,h*e.W),f=.02,hx=(hgt(e,x+(x>0?-f:f)*1,y)-h)/(x>0?-f:f)*(x===0?0:1),hy=(hgt(e,x,y+f)-h)/f,nn=nz(add(add(e.nn,e.S,-hx*.8),e.D,-hy*.8));
   let o=0;for(const j of leaves){if(j===e)continue;const dz=j.c[2]-q[2];if(dz<.004)continue;const dx=j.c[0]-q[0],dy=j.c[1]-q[1],r=e.W*.42+dz*.55;o+=Math.exp(-(dx*dx+dy*dy)/(r*r))*(e.W*.42*e.W*.42)/(r*r)}
   BS[P.length/3]=e.b;P.push(...q);N.push(...nn);T.push((x+.5)*.5+(mp?0:.5),1-v);L.push(e.r,.24+.76*Math.exp(-1.15*o),Math.max(0,y),e.W)}
  for(let r=0;r<rows.length-1;r++)for(let k=0;k<2;k++){const a=i0+r*3+k;I.push(a,a+1,a+4,a,a+4,a+3)}}
 const lb=new Float32Array(P);BS.forEach((b,i)=>lb.set(b,i*3));   // 잎의 정점은 모두 잎자루 끝을 함께 안다: 흔들릴 때 잎이 늘어나지 않고 통째로 움직인다
 const o=new THREE.BufferGeometry();o.setAttribute('lb',new THREE.BufferAttribute(lb,3));o.setAttribute('position',new THREE.Float32BufferAttribute(P,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));o.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));o.setAttribute('lf',new THREE.Float32BufferAttribute(L,4));o.setIndex(I);o.userData.leaves=leaves.length;return o}
// 나무 원본에서 카드를 다시 읽는다. 카드 하나는 이어진 정점 여섯(zpk.py 가 놓는 순서: 뿌리 왼쪽, 뿌리 가운데, 끝 가운데, 끝 왼쪽, 뿌리 오른쪽, 끝 오른쪽)
// 돌려주는 값: 카드마다 16칸 (뿌리 xyz, 길이 | 뻗는 쪽 xyz, 무작위 | 앞면 xyz, 0 | 하늘이 트인 정도 넷). 정점에는 cc(제 카드의 뿌리)를 단다
export function cardsOf(geo){const p=geo.attributes.position,r=geo.attributes.irr,c=geo.attributes.col,n=p.count,O=[],cc=new Float32Array(n*3).fill(1e5),v=i=>[p.getX(i),p.getY(i),p.getZ(i)];
 for(let i=0;i<n;){if(r.getX(i)>.001){i++;continue}const a=v(i+1),t=v(i+2),l=v(i),q=v(i+4),S=nz(add(q,l,-1)),W=Math.hypot(...add(q,l,-1));let D=nz(add(t,a,-1));D=nz(add(D,S,-dot(D,S)));const Up=cross(S,D),m=[0,0,0,0];for(let k=0;k<6;k++){cc.set(a,(i+k)*3);m[0]+=c.getX(i+k)/6;m[1]+=c.getY(i+k)/6;m[2]+=c.getZ(i+k)/6;m[3]+=c.getW(i+k)/6}
  O.push(...a,W,...D,r.getZ(i),...Up,0,...m);i+=6}
 geo.setAttribute('cc',new THREE.BufferAttribute(cc,3));return new Float32Array(O)}
// 정점 셰이더 앞머리(tree.js 의 VS 에 끼운다). pos0, nor0, col0, irr0 를 만든다
export const SV=`attribute vec3 lb;attribute vec4 lf,sA,sD,sU,sC;varying vec4 Lf;varying vec3 Sq;flat varying vec3 Sl;flat varying vec4 Lt;uniform vec4 lfT[NT];uniform vec3 sd;
#define SPRIG_IN float mr_=fract(sD.w*7.31)>.5?-1.:1.;vec3 Sx=cross(sD.xyz,sU.xyz)*mr_,dl_=position-lb,rl_=(Sx*dl_.x+sD.xyz*dl_.y+sU.xyz*dl_.z)*sA.w,pos0=sA.xyz+(Sx*lb.x+sD.xyz*lb.y+sU.xyz*lb.z)*sA.w,nor0=Sx*normal.x+sD.xyz*normal.y+sU.xyz*normal.z,irr0=vec3(0.,.55*(.45+.55*lb.y),sD.w);vec4 col0=sC;
`;
export const SF=`varying vec3 P,N,I,O;varying vec4 K;varying vec3 T;varying vec4 G;varying vec4 Lf;varying vec3 Sq;flat varying vec3 Sl;flat varying vec4 Lt;uniform sampler2D l1,l1n,lc;
void main(){
 vec3 V=normalize(cameraPosition-P),n=normalize(N+1e-5),a;float al=1.,thin=1.,TT,sv,ao=Lf.y,wood=step(.5,Lf.w),r=Lf.x,r2=fract(r*17.3+G.z*5.1),r3=fract(r*41.7+G.z*13.3);
 if(wood<.5){
  vec2 dx=dFdx(T.xy),dy=dFdy(T.xy);vec4 t=textureGrad(l1,T.xy,dx,dy);float px=max(length(vec2(dx.x*1024.,dx.y*512.)),length(vec2(dy.x*1024.,dy.y*512.)));al=clamp((t.a-.5+.02*min(px,4.))*max(16./max(px,.7),2.4)+.5,0.,1.);if(al<.04)discard;   // 알파는 가장자리까지의 거리다: 코앞에서도 윤곽이 또렷하다
  vec3 m=textureGrad(l1n,T.xy,dx,dy).xyz;thin=m.z*1.15;
  float det=dx.x*dy.y-dx.y*dy.x;vec3 Px=dFdx(P),Py=dFdy(P),Tg=normalize((Px*dy.y-Py*dx.y)*sign(det)+1e-9),Bt=normalize((Py*dx.x-Px*dy.x)*sign(det)+1e-9);vec2 e=m.xy*2.-1.;float up=dot(n,V)<0.?-1.:1.;
  n=normalize(n+(Tg*e.x-Bt*e.y)*1.15)*up;if(dot(n,V)<.04)n=normalize(n+V*(.04-dot(n,V)));
  // 잎마다 나이와 빛깔이 다르다: 새잎은 노랗고 옅으며, 그늘 잎은 짙고 푸르다. 몇 장은 가장자리부터 물든다
  a=t.rgb*t.rgb*Lt.rgb*mix(.60,1.34,r2);a*=mix(vec3(.80,.95,1.12),vec3(1.30,1.09,.72),smoothstep(.15,.95,r3*.6+Lf.z*.25+G.w*.3));float edge=1.-smoothstep(.55,1.15,t.a+.35*r3);a=mix(a,dot(a,vec3(.4,.5,.1))*vec3(1.9,1.05,.30),step(.93,r3)*edge*.85);a=mix(a,a*vec3(1.7,1.25,.55),step(.978,fract(r3*7.7)));
  if(up<0.){a=mix(a,vec3(dot(a,vec3(.3,.6,.1)))*vec3(1.02,1.12,.82),.45)*1.22;ao=mix(1.,.62,Lf.y)*mix(.72,1.,Lf.y);}
  ao*=mix(.80,1.06,m.z);
 }else{if(G.y<.4)discard;a=mix(vec3(.085,.052,.030),vec3(.105,.095,.045),T.x*.7);n=dot(n,V)<0.?-n:n;}
 TT=clamp(K.x+dot(K.yzw,n)*.30,.02,1.);sv=clamp(K.x+dot(K.yzw,sd)*.75,0.,1.);
 // 이웃 가지가 드리우는 잎 그림자: 잔가지 그림의 알파를 해 쪽으로 밀어 읽는다
 {float h=(Sl.z<0.?-.17:.17)-Sq.z,s_=h/(abs(Sl.z)<.22?(Sl.z<0.?-.22:.22):Sl.z);vec2 q=Sq.xy+Sl.xy*s_+vec2(r2-.5,0.)*.0;q.x+=.13;q.y=q.y*.92+.05;vec2 w=smoothstep(vec2(-.5,0.),vec2(-.42,.06),q)*smoothstep(vec2(.5,1.),vec2(.42,.92),q);float g=textureLod(lc,vec2((Lt.w>9.?.25:0.)+(q.x+.5)*.25,.5+.5*(1.-clamp(q.y,0.,1.))),2.5).a;sv*=1.-.80*smoothstep(.30,.62,g)*w.x*w.y;}
 vec3 S=scol*sunT(P,vec3(0.,.25,0.)+sd*.6)*mix(1.,smoothstep(selfK.x,selfK.y,sv),.94);float nl=dot(n,sd),tl_=Lt.w>9.?Lt.w-10.:Lt.w;
 float Ts=.27+.73*pow(TT,.65);vec3 amb=I*Ts*mix(.45,1.05,n.y*.5+.5)*mix(vec3(1.),vec3(.95,1.05,.74),1.-Ts)+scol*vec3(.046,.044,.028)*(.65-.35*n.y);
 vec3 c=a*(amb*ao+S*max(nl,0.)*.92);
 if(wood<.5){
  // 뒤에서 든 볕: 잎살은 붉은색과 파란색을 삼키고, 맥과 겹친 곳에서 막힌다
  vec3 tc=mix(vec3(.80,1.36,.15),vec3(1.20,1.22,.14),smoothstep(.2,.9,r3))*a*thin*thin;c+=tc*(S*(max(-nl,0.)*1.30+.05)*mix(.45,1.,ao)+amb*.34*ao)*tl_;
  vec3 hv=normalize(V+sd+1e-4);float f=pw5(1.-max(dot(n,V),0.)),gh=max(dot(n,hv),0.);c+=(S*(pow(gh,70.)*.16+pow(gh,16.)*.018)*step(0.,nl)+I*Ts*(.014+.16*f)*max(n.y*.5+.5,0.))*ao;
 }
 if(lN>0)c+=life(P)*(.015+a*1.6)*ao;gl_FragColor=vec4(max(air(c,P),0.),al);
}`;
