// 비탈과 해변에 박힌 돌: 협곡 들머리의 바위 켜와 외톨이 돌, 바닷가 큰 돌 둘레의 작은 돌. 자리는 make_edge.js 가 정해 edge_data.js 에 적는다.
// 어깨가 각진 덩이를 평면 몇 장으로 깎아 현무암처럼 모나게 만든다. 무늬는 있는 그림(rn, sn)을 세 방향에서 읽고, 빛은 fill.js 와 같은 식이다(자리의 해와 가림은 구웠다). fill.js 가 한 번 부른다
import * as THREE from 'three';
import {AIR} from './mats.js';
import D from './edge_data.js';
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
// 정육면체를 나눈 껍데기. 모서리의 점을 함께 써서 틈이 없다
const shell=n=>{const V=[],I=[],M=new Map(),id=(...p)=>{const k=p.join();if(!M.has(k)){M.set(k,V.length);V.push(p.map(c=>c/n*2-1))}return M.get(k)};for(let a=0;a<3;a++)for(const s of[0,n])for(let i=0;i<n;i++)for(let j=0;j<n;j++){const q=(u,v)=>{const p=[0,0,0];p[a]=s;p[(a+1)%3]=u;p[(a+2)%3]=v;return id(...p)},A=q(i,j),B=q(i+1,j),C=q(i+1,j+1),E=q(i,j+1);s?I.push(A,B,C,A,C,E):I.push(A,C,B,A,E,C)}return{V,I}};
const VS=SUNX=>`attribute vec4 k,l;varying vec3 P,N;varying vec4 K,L;varying vec3 sd_,sc_;${SUNX}void main(){P=position;N=normal;K=k;L=l;sd_=sunAt(P.x);sc_=sunCol(P.x)*l.x;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
const FS=AIR+`varying vec3 P,N;varying vec4 K,L;varying vec3 sd_,sc_;uniform sampler2D rn,sn;
vec3 t3(sampler2D t,vec3 p,vec3 w,out float h){vec3 a=texture2D(t,p.zy).xyz,b=texture2D(t,p.xz).xyz,c=texture2D(t,p.xy).xyz;h=a.z*w.x+b.z*w.y+c.z*w.z;return vec3(0.,a.y-.5,a.x-.5)*w.x+vec3(b.x-.5,0.,b.y-.5)*w.y+vec3(c.x-.5,c.y-.5,0.)*w.z;}
void main(){float D=distance(cameraPosition,P),h,h2;vec3 V=(cameraPosition-P)/D,n=normalize(N),g=normalize(cross(dFdx(P),dFdy(P))+1e-12);g*=dot(g,n)<0.?-1.:1.;n=normalize(mix(n,g,.55));vec3 w=pow(abs(n),vec3(6.));w/=w.x+w.y+w.z;
 vec3 o=P+K.x*7.,d=t3(rn,o*1.5,w,h),d2=t3(sn,o*6.1,w,h2);vec3 b=normalize(n+d*1.15+d2*1.25);float big=texture2D(rn,P.xz*.17+P.y*.11).z,wet=smoothstep(384.,388.,P.x)*smoothstep(2.1,1.2,P.y);
 vec3 a=mix(vec3(.050,.053,.055),vec3(.190,.184,.168),clamp((h-.5)*1.1+(h2-.5)*1.1+.45+(K.x-.5)*.45,0.,1.));a=mix(a,vec3(.170,.120,.074),smoothstep(.50,.80,big*.6+K.x*.5)*.40);a=mix(a,vec3(.27,.28,.23),smoothstep(.62,.72,h2*.65+big*.4)*step(P.x,300.)*smoothstep(-.2,.5,n.y)*.55);
 // 이끼: 윗면과 틈에. 비탈의 이끼와 같은 빛깔이다
 float m=smoothstep(.46,.62,K.z*.62+n.y*.34+(h-.5)*.5+(big-.5)*.7-.14)*step(P.x,300.);vec3 mc=mix(vec3(.022,.036,.010),vec3(.112,.140,.034),clamp(h2*1.1+h*.3-.2,0.,1.));a=mix(a,mc,m*.95);b=normalize(mix(b,normalize(n+d2*1.4),m*.7));
 // 밑동: 흙이 튀어 묻고 하늘이 가린다
 float ft=smoothstep(.0,.55,K.y+(h-.5)*.35);a=mix(mix(a,vec3(.060,.046,.031),.55),a,ft);float ao=L.y*mix(.30,1.,smoothstep(-.15,.75,K.y))*mix(.62,1.08,h2);a*=mix(1.,.45,wet);
 vec3 c=a*(sc_*max(dot(b,sd_),0.)*smoothstep(-.02,.15,dot(n,sd_))*mix(ao,1.,.4)+(skyc(normalize(b+vec3(0.,.6,0.)))*(.55+.45*b.y)*1.05+vec3(.17,.14,.10)*(1.-b.y)*.9)*ao);
 vec3 R=reflect(-V,normalize(mix(b,n,.4)));c+=wet*(.03+.6*pow(max(1.-max(dot(V,b),0.),0.),5.))*skyc(vec3(R.x,abs(R.y),R.z))*ao;gl_FragColor=vec4(max(air(c,P),0.),1.);}`;
export function makeStones(uni,SUNX){const b=atob(D.stone),v=new DataView(Uint8Array.from(b,c=>c.charCodeAt(0)).buffer),n=b.length/16,own=[],out=[],SH=[shell(3),shell(3),shell(2)],B=[];for(let i=0;i<2;i++)B.push({P:[],N:[],k:[],l:[],I:[]});
 for(let i=0;i<n;i++){const o=i*16,X=v.getUint16(o,true)/100,Y=v.getUint16(o+2,true)/100,Z=v.getUint16(o+4,true)/500-20,kind=v.getUint8(o+6),s=v.getUint8(o+7)/250,yaw=v.getUint8(o+8)/255*6.28318,gx=v.getInt8(o+9)/63,gy=v.getInt8(o+10)/63,L=v.getUint8(o+11)/255,ao=v.getUint8(o+12)/255,moss=v.getUint8(o+13)/255;if(X<145&&Y<44.7+Math.max(0,X-126)*.25&&Math.hypot(gx,gy)>1.6)continue;   // 물 건너 곧추선 벼랑에서는 붙여 놓은 검은 판처럼 보인다
  let g=(v.getUint8(o+14)*257+i*7919+1)%2147483646+1;const R=()=>(g=(g*16807)%2147483647)/2147483647,U=(a,b)=>a+(b-a)*R();for(let q=0;q<4;q++)R();
  const S=SH[kind===2?(s>.11?1:2):kind===0?0:1],e=kind===2?.80:.52,sc=kind===0?[s,s*U(.42,.66),s*U(.55,.85)]:kind===1?[s,s*U(.6,.85),s*U(.7,1)]:[s,s*U(.55,.8),s*U(.7,1)],cut=[];for(let q=0,m=kind===2?2:6;q<m;q++){const a=U(0,6.28),t=kind===0&&q<2?1.35+U(-.12,.12):U(-.5,1.1),c=Math.cos(t);cut.push([Math.cos(a)*c,Math.sin(t),Math.sin(a)*c,kind===2?U(.75,.95):U(.60,.88)])}
  const ca=Math.cos(yaw),sa=Math.sin(yaw),ti=kind===2?1:.45,W=B[X>300?1:0],b0=W.P.length/3,Q=S.V.map(p=>{let l=Math.hypot(...p),q=p.map(c=>c*(e*(1/l)+(1-e)*.82));for(const[a,b,c,h]of cut){const d=q[0]*a+q[1]*b+q[2]*c-h;if(d>0)q=[q[0]-a*d,q[1]-b*d,q[2]-c*d]}const j=.05*Math.sin(p[0]*5.1+i)*Math.sin(p[1]*4.3+i*2.1)*Math.sin(p[2]*4.7+i*.7);q=q.map((c,a)=>c*(1+j)*sc[a]);
   // 돌림은 문서 좌표(x, y 는 남쪽)로, 땅의 기울기를 조금 따른다
   const x=q[0]*ca-q[2]*sa,y=q[0]*sa+q[2]*ca;return[X+x-gx*q[1]*ti*.6,Z+q[1]+(gx*x+gy*y)*ti,-(Y+y-gy*q[1]*ti*.6),(q[1]-(gx*x+gy*y)*(1-ti))/s]});
  const F=Q.map(()=>[0,0,0]);for(let t=0;t<S.I.length;t+=3){const[a,b,c]=[S.I[t],S.I[t+1],S.I[t+2]],u=Q[b].map((x,k)=>x-Q[a][k]),w=Q[c].map((x,k)=>x-Q[a][k]),m=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];for(const q of[a,b,c])for(let k=0;k<3;k++)F[q][k]-=m[k];W.I.push(b0+a,b0+c,b0+b)}
  const to=R();Q.forEach((q,k)=>{W.P.push(q[0],q[1],q[2]);const l=Math.hypot(...F[k])||1;W.N.push(...F[k].map(c=>c/l*127));W.k.push(to*255,cl(q[3]*.5+.5)*255,moss*255,0);W.l.push(L*255,ao*255,0,0)})}
 for(const W of B){const q=new THREE.BufferGeometry(),A=(k,a,s,m)=>q.setAttribute(k,new THREE.BufferAttribute(a,s,m));A('position',new Float32Array(W.P),3);A('normal',new Int8Array(W.N.length/3*4).map((_,i)=>i%4===3?0:W.N[(i>>2)*3+i%4]),4,true);A('k',new Uint8Array(W.k),4,true);A('l',new Uint8Array(W.l),4,true);q.setIndex(W.I);q.computeBoundingSphere();
  const m=new THREE.ShaderMaterial({uniforms:uni,vertexShader:VS(SUNX),fragmentShader:FS}),o=new THREE.Mesh(q,m);o.layers.set(1);o.userData.mk='채움 돌';own.push(q,m);out.push(o)}
 // 가까울 때만 그린다. 멀면 땅의 무늬와 구별되지 않는다
 return{own,out,see:c=>{out[0].visible=c.x>62&&c.x<176&&c.y>40;out[1].visible=c.x>340}}}
