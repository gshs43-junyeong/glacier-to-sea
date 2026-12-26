// 후처리: 장면을 가벼운 HDR(32비트) 4중 표본으로 한 번만 그리고, 빛 번짐은 절반 크기부터 줄였다 늘려 만들며, 마지막에 한 번에 합친다.
import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
const VS=`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export function make(R,S,cam,U,samples=4){
 const T=(o={})=>{const t=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,format:THREE.RGBFormat,depthBuffer:false,...o});t.texture.internalFormat='R11F_G11F_B10F';return t};
 const sc=T({samples,depthBuffer:true}),N=6,D=Array.from({length:N},()=>T()),Up=Array.from({length:N-1},()=>T());
 const M=(uniforms,fragmentShader)=>new THREE.ShaderMaterial({uniforms,vertexShader:VS,fragmentShader:'varying vec2 u;\n'+fragmentShader,depthTest:false,depthWrite:false,toneMapped:false}),V=()=>({value:null}),px=()=>({value:new THREE.Vector2()});
 // 밝은 곳만 고르기. 작은 점이 깜빡이지 않게 밝기로 나눠 평균한다
 const pre=M({t:V(),e:px()},`uniform sampler2D t;uniform vec2 e;vec4 k(vec2 o){vec3 c=min(texture2D(t,u+o*e).rgb,vec3(24.));float l=dot(c,vec3(.2126,.7152,.0722));c*=smoothstep(.95,2.4,l);return vec4(c,1.)/(1.+l);}void main(){vec4 s=k(vec2(-1.,-1.))+k(vec2(1.,-1.))+k(vec2(-1.,1.))+k(vec2(1.,1.));gl_FragColor=vec4(s.rgb/s.a,1.);}`);
 const dn=M({t:V(),e:px()},`uniform sampler2D t;uniform vec2 e;vec3 k(float x,float y){return texture2D(t,u+vec2(x,y)*e).rgb;}void main(){vec3 c=k(0.,0.)*.125+(k(-1.,-1.)+k(1.,-1.)+k(-1.,1.)+k(1.,1.))*.125+(k(-2.,-2.)+k(2.,-2.)+k(-2.,2.)+k(2.,2.))*.03125+(k(0.,-2.)+k(0.,2.)+k(-2.,0.)+k(2.,0.))*.0625;gl_FragColor=vec4(c,1.);}`);
 const up=M({t:V(),b:V(),e:px(),w:{value:1}},`uniform sampler2D t,b;uniform vec2 e;uniform float w;vec3 k(float x,float y){return texture2D(b,u+vec2(x,y)*e).rgb;}void main(){vec3 c=k(0.,0.)*.25+(k(-1.,0.)+k(1.,0.)+k(0.,-1.)+k(0.,1.))*.125+(k(-1.,-1.)+k(1.,-1.)+k(-1.,1.)+k(1.,1.))*.0625;gl_FragColor=vec4(texture2D(t,u).rgb+c*w,1.);}`);
 const fin=M({t:V(),b:V(),e:px(),time:U.time,ex:{value:1},sharp:{value:.35}},`uniform sampler2D t,b;uniform vec2 e;uniform float time,ex,sharp;
vec3 aces(vec3 v){v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
vec3 g(vec2 o){vec3 c=texture2D(t,u+o*e).rgb;return c/(1.+max(c.r,max(c.g,c.b)));}
void main(){vec2 d=u-.5;vec3 c=g(vec2(0.)),n=g(vec2(0.,1.)),s=g(vec2(0.,-1.)),w=g(vec2(-1.,0.)),q=g(vec2(1.,0.));
 // 대비에 맞춰 세기를 바꾸는 선명화: 윤곽에 테가 생기지 않게 이웃 범위를 넘지 않는다
 vec3 lo=min(c,min(min(n,s),min(w,q))),hi=max(c,max(max(n,s),max(w,q)));vec3 a=sqrt(clamp(min(lo,1.-hi)/max(hi,1e-4),0.,1.))*(-.2*sharp);c=clamp((c+(n+s+w+q)*a)/(1.+4.*a),lo*.92,min(hi*1.06,vec3(.995)));
 c/=max(1.-max(c.r,max(c.g,c.b)),.004);c+=texture2D(b,u).rgb*.15;c*=ex*(1.-dot(d,d)*.75);c=aces(c);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(gl_FragCoord.xy+fract(time)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.02;gl_FragColor=vec4(c,1.);}`);
 const fs=new FullScreenQuad(),go=(m,to)=>{R.setRenderTarget(to);fs.material=m;fs.render(R)},ws=[1,.9,.8,.7,.6];
 return{ex:fin.uniforms.ex,scene:sc,sharp:fin.uniforms.sharp,
  size(w,h){sc.setSize(w,h);fin.uniforms.e.value.set(1/w,1/h);for(let i=0;i<N;i++){w=Math.max(2,w>>1);h=Math.max(2,h>>1);D[i].setSize(w,h);Up[i]?.setSize(w,h)}},
  render(){const ac=R.autoClear;R.setRenderTarget(sc);R.clear();R.autoClear=false;R.render(S,cam);R.autoClear=false;
   const e=(m,t)=>m.uniforms.e.value.set(1/t.width,1/t.height);pre.uniforms.t.value=sc.texture;e(pre,sc);go(pre,D[0]);
   for(let i=1;i<N;i++){dn.uniforms.t.value=D[i-1].texture;e(dn,D[i-1]);go(dn,D[i])}
   let b=D[N-1];for(let i=N-2;i>=0;i--){up.uniforms.t.value=D[i].texture;up.uniforms.b.value=b.texture;up.uniforms.w.value=i?ws[i]:1;e(up,b);go(up,Up[i]);b=Up[i]}
   fin.uniforms.t.value=sc.texture;fin.uniforms.b.value=b.texture;R.setRenderTarget(null);fs.material=fin;fs.render(R);R.autoClear=ac}}
}
