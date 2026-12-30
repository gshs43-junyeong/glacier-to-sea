// 협곡의 무지개. 해를 등진 쪽을 가운데로 42도에 서는 호와, 그 바깥 51도에 색이 뒤집혀 서는 옅은 호.
// 물체로 놓인 것이 아니라 보는 이마다 다른 자리에 선다: 호의 가운데는 언제나 해의 맞은편이고, 걸으면 함께 움직인다.
// 폭포에서 골짜기로 퍼진 물방울(D)에 햇볕이 닿는 데(sun1)만 보인다. 네 겹의 거리로 나눠 그려서, 바위나 나무에 닿는 데서 한 번에 잘리지 않고 옅어진다
import * as THREE from 'three';
const V=`attribute vec3 position_;varying float th,A;varying vec3 P;
void main(){vec3 a=-sd,r=normalize(cross(a,vec3(0.,1.,0.))),u=cross(r,a);th=position.x;float t=radians(th);vec3 d=a*cos(t)+sin(t)*(cos(position.y)*u+sin(position.y)*r);P=cameraPosition+d*position.z;
 vec2 q=P.xz-vec2(180.,-79.);float D=exp(-dot(q,q)/950.)*smoothstep(60.,40.,P.y)*smoothstep(-.40,-.12,d.y);   // 발밑의 풀에는 얹히지 않는다
 A=0.;if(D>.03)for(int i=0;i<3;i++)A+=sun1(P+d*position.z*(float(i)-1.)*.16);A*=D*.3333;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);if(D<.03)gl_Position=vec4(2.,2.,2.,1.);}`;
const F=`uniform sampler2D fo;uniform vec4 fM;uniform float rise;varying float th,A;varying vec3 P;
void main(){if(A<.004)discard;
 // 물방울이 고르지 않아 색이 서로 번진다. 안쪽은 희뿌옇게 밝고, 두 호 사이는 비어 있다
 vec3 e=(vec3(th)-vec3(42.3,41.35,40.35))/vec3(.74,.70,.80),b=exp(-e*e)*vec3(1.,.86,1.05);b+=vec3(.55,.60,.62)*.13*smoothstep(41.2,39.8,th)*smoothstep(36.,40.,th);e=(vec3(th)-vec3(50.4,51.7,53.1))/1.05;b+=.20*exp(-e*e);
 // 물안개의 짙고 옅음이 골짜기 바람에 끌려가며 호의 밝기를 바꾼다
 vec2 q=vec2(dot(P.xz,vec2(.86,-.51))-time*.55,P.y*.8-time*.10);float n=texture2D(fo,q*vec2(.017,.030)).b*.6+texture2D(fo,q*vec2(.043,.071)+.37).b*.4;
 gl_FragColor=vec4(scol*b*A*rise*(.62+.76*smoothstep(.32,.68,n))*(1.+.8*clamp(max(fM.x,fM.y),0.,1.2))*GAIN,1.);}`;
export function bow({U,COM}){const p=[],x=[],N=56,D=[6,10.5,17,27],R=[[36,37.5,39,40,41,42,43,44.2],[48.2,50,51.6,53.2,55.4]];
 for(const d of D)for(const t of R){const o=p.length/3,m=t.length;for(let i=0;i<=N;i++)for(const a of t)p.push(a,(i/N*2-1)*2.15,d);for(let i=0;i<N;i++)for(let j=0;j<m-1;j++){const a=o+i*m+j;x.push(a,a+m,a+1,a+1,a+m,a+m+1)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(x);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(180,32,-79),70);
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:COM+V.replace('attribute vec3 position_;',''),fragmentShader:COM+F.replace('GAIN','.050')}));
 m.frustumCulled=false;m.renderOrder=5;m.layers.set(1);m.userData.mk='무지개';return m}
