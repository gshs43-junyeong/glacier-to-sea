// 불러온 그림을 GPU 가 스스로 BC7 로 압축해 텍스처 메모리를 4분의 1로 줄인다. 내려받는 파일은 그대로다.
// 조각 셰이더가 4x4 칸을 블록 하나(RGBA32UI 화소 하나)로 적고, 그 화소를 GPU 버퍼로 옮겨(CPU 로 가져오지 않는다) 압축 텍스처로 올린다. 밉 단계도 원본의 밉에서 하나씩 압축하므로 잎의 덮는 비율이 그대로다.
// THREE.Texture 물체는 그대로 두고 속의 GL 텍스처만 갈아 끼운다. 그래서 유니폼, 버리기(dispose), needsUpdate(다시 올리면 압축하지 않은 그림으로 돌아간다)가 예전과 같다.
// 쓸 수 없으면(확장 없음, 셰이더나 화면 형식 실패, 시험 그림이 다르게 나옴) press 가 아무 일도 하지 않고 원본을 쓴다. 기본은 꺼짐이고 첫 화면의 '메모리 아끼기'나 주소의 bc 로 켠다. nobc 가 있으면 늘 끈다.
import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
const FMT=36492,FMTS=36493,BW=1024,BH=64;   // COMPRESSED_(RGBA|SRGB_ALPHA)_BPTC_UNORM_EXT, 한 번에 그리는 블록 수
// 두 갈래로 나누는 무늬 64개(아래 16비트)와 둘째 갈래의 닻 자리(위 4비트). BC7 규격의 표
const PART='1035468u,1017992u,1044206u,1043656u,1034368u,1048300u,1048264u,1043584u,1034240u,1048556u,1048192u,1042432u,1048552u,1048320u,1048560u,1044480u,1046288u,131214u,553216u,133326u,131212u,553744u,536832u,1019086u,133260u,536848u,157286u,145004u,530408u,528368u,160142u,145820u,1026730u,1044720u,416346u,537548u,146492u,546218u,1021590u,1025370u,160718u,529352u,143948u,146396u,158102u,1033020u,1022310u,394848u,393842u,132324u,413248u,534304u,1034550u,1020780u,145862u,156572u,1020726u,1023174u,1016190u,1042200u,1035504u,135116u,161604u,1044002u';
const FS=arr=>`precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;
uniform ${arr?'sampler2DArray':'sampler2D'} s;uniform int lv,lay,y0;uniform ivec2 sz;uniform float srgb,cut,thr;out uvec4 o;
vec4 P[16],F0,F1,cw;int J[16];uvec4 B;int bp;
void put(uint v,int n){int i=bp>>5,k=bp&31;B[i]|=v<<k;if(k+n>32)B[i+1]|=v>>(32-k);bp+=n;}
void put2(float a,float b,int n){put(uint(a),n);put(uint(b),n);}
// 끝점을 형식에 맞는 정수 F 로 바꾸고 되풀었을 때의 값을 돌려준다. K 0: 7비트+끝마다 한 비트(mode 6), 1: 7비트(mode 5), 2: 6비트+둘이 함께 쓰는 한 비트(mode 1), 3: 5비트+끝마다 한 비트(mode 7)
vec4 q6(vec4 e,out vec4 F){vec4 a=clamp(floor(e*.5+.5),0.,127.),b=clamp(floor((e-1.)*.5+.5),0.,127.),x=a*2.-e,y=b*2.+1.-e;float A=dot(x*x,cw),B_=dot(y*y,cw);F=A<=B_?a*2.:b*2.+1.;return F;}
vec4 up7(vec4 c){return c*2.+floor(c/64.);}
void quant(int K,vec4 a,vec4 b,out vec4 A,out vec4 B_){
 if(K==0){A=q6(a,F0);B_=q6(b,F1);return;}
 if(K==1){F0=clamp(floor(a*(127./255.)+.5),0.,127.);F1=clamp(floor(b*(127./255.)+.5),0.,127.);A=up7(F0);B_=up7(F1);return;}
 if(K==3){vec4 u=vec4(0.),v=u;float m=1e9,k=1e9;for(int p=0;p<2;p++){float f=float(p);vec4 x=clamp(floor((a*(63./255.)-f)*.5+.5),0.,31.)*2.+f,y=clamp(floor((b*(63./255.)-f)*.5+.5),0.,31.)*2.+f,s_=x*4.+floor(x/16.),t=y*4.+floor(y/16.),i=s_-a,j=t-b;float d=dot(i*i,cw),e=dot(j*j,cw);if(d<m){m=d;F0=x;A=s_;}if(e<k){k=e;F1=y;B_=t;}}return;}
 float m=1e9;for(int p=0;p<2;p++){float f=float(p);vec4 x=clamp(floor((a*(127./255.)-f)*.5+.5),0.,63.)*2.+f,y=clamp(floor((b*(127./255.)-f)*.5+.5),0.,63.)*2.+f,u=up7(x),v=up7(y),i=u-a,j=v-b;float e=dot(i*i+j*j,cw);if(e<m){m=e;F0=x;F1=y;A=u;B_=v;}}}
// 표식 m 에 든 화소를 곧은 선 하나로 맞춘다: 주축에서 시작해 최소제곱으로 두 번 다듬는다. C 는 보는 채널, N 은 색인의 가장 큰 값
float line(uint m,vec4 C,float N,int K){
 vec4 mu=vec4(0.);float n=0.;for(int i=0;i<16;i++)if((m>>i&1u)>0u){mu+=P[i]*C;n+=1.;}mu/=n;
 mat4 V=mat4(0.);for(int i=0;i<16;i++)if((m>>i&1u)>0u){vec4 d=P[i]*C-mu;V+=outerProduct(d,d);}
 vec4 g=vec4(V[0][0],V[1][1],V[2][2],V[3][3]);float gm=max(max(g.x,g.y),max(g.z,g.w));vec4 d=g.x==gm?V[0]:g.y==gm?V[1]:g.z==gm?V[2]:V[3];
 for(int i=0;i<5;i++){d=V*d;d/=max(max(max(abs(d.x),abs(d.y)),max(abs(d.z),abs(d.w))),1e-9);}d/=max(length(d),1e-6);
 float lo=0.,hi=0.;for(int i=0;i<16;i++)if((m>>i&1u)>0u){float t=dot(P[i]*C-mu,d);lo=min(lo,t);hi=max(hi,t);}
 vec4 a=mu+d*lo,b=mu+d*hi,A,E,G0,G1;float best=1e18;int T[16];
 for(int r=0;r<3;r++){quant(K,a,b,A,E);vec4 D=(E-A)*C;float dd=dot(D*cw,D),er=0.,aa=0.,ab=0.,bb=0.;vec4 X=vec4(0.),Y=vec4(0.);
  for(int i=0;i<16;i++)if((m>>i&1u)>0u){float j=dd>0.?floor(clamp(dot((P[i]-A)*C*cw,D)/dd,0.,1.)*N+.5):0.,w=floor(j*64./N+.5);vec4 v=(floor((A*(64.-w)+E*w+32.)/64.)-P[i])*C;er+=dot(v*v,cw);T[i]=int(j);w/=64.;aa+=(1.-w)*(1.-w);ab+=w*(1.-w);bb+=w*w;X+=(1.-w)*P[i];Y+=w*P[i];}
  if(er<best){best=er;G0=F0;G1=F1;for(int i=0;i<16;i++)if((m>>i&1u)>0u)J[i]=T[i];}
  float q=aa*bb-ab*ab;if(q<1e-3)break;a=clamp((bb*X-ab*Y)/q,0.,255.)*C;b=clamp((aa*Y-ab*X)/q,0.,255.)*C;}
 F0=G0;F1=G1;return best;}
void swp(int r){for(int i=0;i<16;i++){vec4 p=P[i];P[i]=r==1?p.agbr:r==2?p.rabg:r==3?p.rgab:p;}cw=r==1?cw.agbr:r==2?cw.rabg:r==3?cw.rgab:cw;}
uvec4 mode6(){B=uvec4(0u);bp=0;vec4 a=F0,b=F1;bool f=J[0]>7;if(f){a=F1;b=F0;}put(64u,7);vec4 c=floor(a*.5),d=floor(b*.5);for(int k=0;k<4;k++)put2(c[k],d[k],7);put2(mod(a.x,2.),mod(b.x,2.),1);for(int i=0;i<16;i++)put(uint(f?15-J[i]:J[i]),i==0?3:4);return B;}
// 한 채널을 따로 적는 형식(mode 5): 색과 알파가 서로 다르게 변하는 잎 가장자리에 쓴다. r 은 따로 적을 채널(0 알파, 1 빨강, 2 초록, 3 파랑)
float mode5(int r,float lim,inout uvec4 R_){swp(r);float e=line(65535u,vec4(1.,1.,1.,0.),3.,1);if(e<lim){
  float a=255.,b=0.;for(int i=0;i<16;i++){a=min(a,P[i].w);b=max(b,P[i].w);}int S[16],T[16];float m=1e18,g0,g1;
  for(int k=0;k<3;k++){a=floor(a+.5);b=floor(b+.5);float er=0.,aa=0.,ab=0.,bb=0.,X=0.,Y=0.;for(int i=0;i<16;i++){float j=b!=a?floor(clamp((P[i].w-a)/(b-a),0.,1.)*3.+.5):0.,w=floor(j*64./3.+.5),v=floor((a*(64.-w)+b*w+32.)/64.)-P[i].w;er+=v*v*cw.w;T[i]=int(j);w/=64.;aa+=(1.-w)*(1.-w);ab+=w*(1.-w);bb+=w*w;X+=(1.-w)*P[i].w;Y+=w*P[i].w;}
   if(er<m){m=er;g0=a;g1=b;S=T;}float q=aa*bb-ab*ab;if(q<1e-3)break;a=clamp((bb*X-ab*Y)/q,0.,255.);b=clamp((aa*Y-ab*X)/q,0.,255.);}
  e+=m;if(e<lim){lim=e;B=uvec4(0u);bp=0;bool f=J[0]>1,h=S[0]>1;put(32u,6);put(uint(r),2);for(int k=0;k<3;k++)put2(f?F1[k]:F0[k],f?F0[k]:F1[k],7);put2(h?g1:g0,h?g0:g1,8);for(int i=0;i<16;i++)put(uint(f?3-J[i]:J[i]),i==0?1:2);for(int i=0;i<16;i++)put(uint(h?3-S[i]:S[i]),i==0?1:2);R_=B;}}
 swp(r);return lim;}
const uint PT[64]=uint[64](${PART});
// 두 갈래로 나눠 선 두 개로 맞춘다: 불투명한 블록은 mode 1(색 3비트 색인), 아니면 mode 7(2비트 색인). 갈래 무늬는 선에서 벗어난 양을 어림해 가장 나은 둘만 끝까지 해 본다
float off(vec4 S,mat4 A,float n){S/=n;mat4 V=A/n-outerProduct(S,S);vec4 g=vec4(V[0][0],V[1][1],V[2][2],V[3][3]);float m=max(max(g.x,g.y),max(g.z,g.w));vec4 d=V*((g.x==m?V[0]:g.y==m?V[1]:g.z==m?V[2]:V[3])+1e-6);d=V*(d/max(length(d),1e-9));return max(dot(g,vec4(1.))-length(V*d)/max(length(d),1e-9),0.)*n;}
float two(bool al,float lim,inout uvec4 R_){vec4 S=vec4(0.);mat4 A=mat4(0.),O[16];for(int i=0;i<16;i++){O[i]=outerProduct(P[i],P[i]);S+=P[i];A+=O[i];}
 float e0=1e18,e1=1e18;int p0=0,p1=0;for(int k=0;k<64;k++){uint m=PT[k];vec4 s_=vec4(0.);mat4 a=mat4(0.);float n=0.;for(int i=0;i<16;i++)if((m>>i&1u)>0u){s_+=P[i];a+=O[i];n+=1.;}float e=off(s_,a,n)+off(S-s_,A-a,16.-n);if(e<e0){e1=e0;p1=p0;e0=e;p0=k;}else if(e<e1){e1=e;p1=k;}}
 vec4 K=vec4(1.,1.,1.,al?1.:0.);float N=al?3.:7.;int kd=al?3:2,ib=al?2:3,nb=al?5:6,mx=al?3:7;
 for(int t=0;t<2;t++){int k=t==0?p0:p1;uint m=PT[k]&65535u;int an=int(PT[k]>>16);float e=line(65535u^m,K,N,kd);if(e>=lim)continue;vec4 a=F0,b=F1;e+=line(m,K,N,kd);if(e>=lim)continue;lim=e;vec4 c=F0,d=F1;
  bool f=J[0]*2>mx,h=J[an]*2>mx;if(f){vec4 x=a;a=b;b=x;}if(h){vec4 x=c;c=d;d=x;}B=uvec4(0u);bp=0;if(al)put(128u,8);else put(2u,2);put(uint(k),6);for(int q=0;q<(al?4:3);q++){put2(floor(a[q]*.5),floor(b[q]*.5),nb);put2(floor(c[q]*.5),floor(d[q]*.5),nb);}
  if(al){put2(mod(a.x,2.),mod(b.x,2.),1);put2(mod(c.x,2.),mod(d.x,2.),1);}else put2(mod(a.x,2.),mod(c.x,2.),1);
  for(int i=0;i<16;i++)put(uint(((m>>i&1u)>0u?h:f)?mx-J[i]:J[i]),i==0||i==an?ib-1:ib);R_=B;}
 return lim;}
void main(){ivec2 b=(ivec2(gl_FragCoord.xy)+ivec2(0,y0))*4;cw=vec4(1.);vec4 M=vec4(0.);
 for(int i=0;i<16;i++){ivec2 c=min(b+ivec2(i&3,i>>2),sz-1);vec4 t=${arr?'texelFetch(s,ivec3(c,lay),lv)':'texelFetch(s,c,lv)'};if(srgb>0.)t.rgb=mix(t.rgb*12.92,1.055*pow(max(t.rgb,1e-6),vec3(1./2.4))-.055,step(.0031308,t.rgb));P[i]=floor(t*255.+.5);float w=t.a*t.a;M+=vec4(t.rgb*w,w);}
 // 잘라 쓰는 잎: 안 보이는 화소의 색은 보이는 화소의 평균으로 바꿔 끝점을 아낀다
 if(cut>0.&&M.w>1e-4){M.rgb*=255./M.w;for(int i=0;i<16;i++)P[i].rgb=mix(M.rgb,P[i].rgb,smoothstep(0.,cut,P[i].a/255.));}
 float e=line(65535u,vec4(1.),15.,0);o=mode6();
 if(e>thr){bool al=false;for(int i=0;i<16;i++)if(P[i].w<254.5)al=true;e=two(al,e,o);if(al)e=mode5(0,e,o);if(e>thr*4.){e=mode5(1,e,o);e=mode5(2,e,o);e=mode5(3,e,o);}}}`;
// 압축하는 그림(이름은 파일, 또는 tree.js 의 tex 이름)과 방법. 재어 보고 고른 것이다: 색 40 dB, 법선 38 dB 에 못 미치는 그림은 넣지 않는다
export const PICK={rock_c:{thr:60},stone_c:{thr:60},plants:{cut:.1,thr:60},plants_n:{thr:40},lc:{cut:.1,thr:60},ia:{cut:.1,thr:60},l1:{thr:60},l1n:{thr:40},cistern_rock_lm:{thr:40},cistern_stone_lm:{thr:40},cistern_hall_lm:{thr:40}};
let K=null;
export const pressed=()=>K?.n||0;   // 압축한 그림 수(성능 보기)
const frame=()=>new Promise(r=>{const t=setTimeout(r,120);requestAnimationFrame(()=>{clearTimeout(t);r()})});
const mat=arr=>new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,blending:THREE.NoBlending,uniforms:{s:{value:null},lv:{value:0},lay:{value:0},y0:{value:0},sz:{value:new THREE.Vector2()},srgb:{value:0},cut:{value:0},thr:{value:0}},vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FS(arr)});
const GLW={1000:10497,1001:33071,1002:33648},GLF={1003:9728,1004:9984,1005:9986,1006:9729,1007:9985,1008:9987};
const ready=async(R,m)=>{const q=R.properties;for(let i=0;i<900;i++){const p=q.get(m).currentProgram;if(p&&(!R.extensions.get('KHR_parallel_shader_compile')||p.isReady()))return R.getContext().getProgramParameter(p.program,35714);await new Promise(r=>setTimeout(r,8))}return false};
function off(why){if(K){K.rt?.dispose();if(K.pbo)K.g.deleteBuffer(K.pbo);for(const m of K.mats)m.dispose();K.fs?.dispose()}K=null;if(why)console.info('그림을 압축하지 않고 쓴다:',why);return false}
// 준비와 시험. 참이면 press 를 쓸 수 있다
export async function setup(R,q){const g=R.getContext();
  // 실제 맥에서 확인하기 전이라 고른 사람에게만 켠다: 첫 화면의 '메모리 아끼기'또는 주소의 bc
  try{let on=q?.has('bc');if(!on)try{on=localStorage.getItem('glacier-to-sea.bc')==='1'}catch(e){}if(!on||q?.has('nobc'))return false;
    // 소프트웨어 렌더러에서는 이득 없이 준비에만 몇 초가 걸린다. bc 를 붙이면 거기서도 한다(시험)
    if(!q?.has('bc')){const d=g.getExtension('WEBGL_debug_renderer_info');if(d&&/swiftshader|llvmpipe|software|basic render/i.test(g.getParameter(d.UNMASKED_RENDERER_WEBGL)))return false}
    const x=R.extensions.get('EXT_texture_compression_bptc');if(!x||!g.texStorage3D)return off('BC7 확장이 없음');
    const rt=new THREE.WebGLRenderTarget(BW,BH,{format:THREE.RGBAIntegerFormat,type:THREE.UnsignedIntType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false});rt.texture.internalFormat='RGBA32UI';
    K={g,R,rt,pbo:g.createBuffer(),mats:[mat(false),...(q?.has('bcarr')?[mat(true)]:[])],fs:new FullScreenQuad(),q:Promise.resolve(),saved:0,n:0};
    const o=R.getRenderTarget();let ok;R.setRenderTarget(rt);ok=g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE;if(ok)for(const m of K.mats){K.fs.material=m;R.compile(K.fs._mesh||new THREE.Mesh(new THREE.PlaneGeometry(2,2),m),new THREE.OrthographicCamera())}R.setRenderTarget(o);if(!ok)return off('RGBA32UI 화면을 쓸 수 없음');
    for(const m of K.mats)if(!await ready(R,m))return off('압축 셰이더가 되지 않음');
    g.bindBuffer(g.PIXEL_PACK_BUFFER,K.pbo);g.bufferData(g.PIXEL_PACK_BUFFER,BW*BH*16,g.STREAM_COPY);g.bindBuffer(g.PIXEL_PACK_BUFFER,null);
    return await test()||off('시험 그림이 다르게 나옴')}catch(e){return off(e.message)}}
// 작은 그림 셋(알파, 색만, 두 겹)을 끝까지 압축해 되읽는다. 기기의 드라이버가 어디서든 틀리면 여기서 걸러 화면이 까맣게 되는 일을 막는다
async function test(){const R=K.R,n=64,mk=(l,al)=>{const d=new Uint8Array(n*n*4*l);for(let i=0;i<n*n*l;i++){const x=i%n,y=((i/n|0)%n>>4)*20,z=i/(n*n)|0;d.set([30+x*2+y,z?200-x-y:60+x+y,z?20+x:90+x*2,al?120+x*2:255],i*4)}const t=l>1?new THREE.DataArrayTexture(d,n,n,l):new THREE.DataTexture(d,n,n);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t};
  for(const[l,al]of[[1,1],[1,0],[2,1]]){if(!K.mats[l-1])continue;const t=mk(l,al),v=probe(R,l>1),L=[0,1,2,6],A=L.map(q=>v.read(t,q,l-1));let e=await press(R,t,{thr:4})?0:99;L.forEach((q,i)=>v.read(t,q,l-1).forEach((x,k)=>e=Math.max(e,Math.abs(x-A[i][k]))));v.free();t.dispose();if(!(e<12))return false}return true}
// 텍스처의 한 단계를 4x4 로 읽어 온다(시험할 때만)
function probe(R,arr){const rt=new THREE.WebGLRenderTarget(4,4,{depthBuffer:false}),m=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,blending:THREE.NoBlending,uniforms:{s:{value:null},lv:{value:0},lay:{value:0}},vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;precision highp int;uniform highp ${arr?'sampler2DArray':'sampler2D'} s;uniform float lv,lay;out vec4 o;void main(){o=textureLod(s,${arr?'vec3(gl_FragCoord.xy/4.,lay)':'gl_FragCoord.xy/4.'},lv);}`}),f=new FullScreenQuad(m);
  return{read(t,lv,lay){const b=new Uint8Array(64);m.uniforms.s.value=t;m.uniforms.lv.value=lv;m.uniforms.lay.value=lay;to(R,rt,()=>f.render(R));R.readRenderTargetPixels(rt,0,0,4,4,b);return b},free(){rt.dispose();m.dispose();f.dispose()}}}
function to(R,rt,f){const o=R.getRenderTarget(),a=R.autoClear;R.autoClear=false;R.setRenderTarget(rt);try{f()}finally{R.setRenderTarget(o);R.autoClear=a}}
// 깊이만 쓰는 그릴 곳의 빈 색 그림을 버린다(한 번 그리고 다시 그리지 않는 것만. 나무 그림자 2048x2048 에서 4 MB)
export function depthOnly(R,rt){const q=rt&&R.properties.get(rt.texture);if(q?.__webglTexture){R.getContext().deleteTexture(q.__webglTexture);q.__webglTexture=null}}
// 그림 하나를 압축해 갈아 끼운다. 다 되면 참. o.cut: 이 알파 밑의 색은 덜 본다, o.thr: 블록 오차(16화소의 제곱 오차 합)가 이보다 크면 다른 형식도 해 본다
// rush() 가 참이 아니면 한 화면에 블록 BW x BH 개씩만 한다. stop() 이 참이 되면(구역이 버려지면) 그만두고 원본을 둔다. 부르는 차례대로 하나씩 한다
export function press(R,t,o){if(!K||!t||!o)return Promise.resolve(false);const k=K,run=()=>one(R,t,o).catch(e=>(console.warn('그림 압축',e.message),false));if(o.rush?.()??true)return one(R,t,o).catch(e=>(console.warn('그림 압축',e.message),false));const p=k.q.then(run);k.q=p;return p}
async function one(R,t,{cut=0,thr=0,w=0,h=0,rush=()=>true,stop=()=>false}={}){
  const g=K.g,arr=!!t.isDataArrayTexture,I=t.image,q=R.properties.get(t),ST=R.state;w||=I?.width;h||=I?.height;if(stop()||!w||w%4||h%4||w>BW*4||t.isCubeTexture||t.isDepthTexture||t.type!==THREE.UnsignedByteType||t.format!==THREE.RGBAFormat||!K.mats[arr?1:0]||q.bc===t.version+1)return false;
  if(q.__version!==t.version)R.initTexture(t);const old=q.__webglTexture,ver=t.version;if(!old)return false;
  const T=arr?g.TEXTURE_2D_ARRAY:g.TEXTURE_2D,n=t.mipmaps?.length||(t.generateMipmaps?Math.floor(Math.log2(Math.max(w,h)))+1:1),sr=t.colorSpace===THREE.SRGBColorSpace,F=sr?FMTS:FMT,L=arr?I.depth:1,tex=g.createTexture();
  ST.bindTexture(T,tex);if(arr)g.texStorage3D(T,n,F,w,h,L);else g.texStorage2D(T,n,F,w,h);
  g.texParameteri(T,g.TEXTURE_WRAP_S,GLW[t.wrapS]);g.texParameteri(T,g.TEXTURE_WRAP_T,GLW[t.wrapT]);g.texParameteri(T,g.TEXTURE_MAG_FILTER,GLF[t.magFilter]);g.texParameteri(T,g.TEXTURE_MIN_FILTER,GLF[t.minFilter]);
  {const x=R.extensions.get('EXT_texture_filter_anisotropic');if(x&&t.anisotropy>1&&t.minFilter===THREE.LinearMipmapLinearFilter)g.texParameterf(T,x.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(t.anisotropy,R.capabilities.getMaxAnisotropy()))}
  const m=K.mats[arr?1:0],U=m.uniforms,rt=K.rt;let done=0;const gone=()=>!K||stop()||q.__webglTexture!==old||t.version!==ver;
  for(let a=0;a<L;a++)for(let l=0;l<n;l++){const W=Math.max(1,w>>l),H=Math.max(1,h>>l),bw=Math.ceil(W/4),bh=Math.ceil(H/4);
    for(let y=0;y<bh;y+=BH){const c=Math.min(BH,bh-y);if(done+bw*c>BW*BH&&!rush()){await frame();done=0;if(gone()){g.deleteTexture(tex);return false}}done+=bw*c;
      U.s.value=t;U.srgb.value=sr?1:0;U.cut.value=cut;U.thr.value=thr;U.lv.value=l;U.lay.value=a;U.y0.value=y;U.sz.value.set(W,H);K.fs.material=m;rt.viewport.set(0,0,bw,c);rt.scissor.set(0,0,bw,c);
      to(R,rt,()=>{K.fs.render(R);g.bindBuffer(g.PIXEL_PACK_BUFFER,K.pbo);g.readPixels(0,0,bw,c,g.RGBA_INTEGER,g.UNSIGNED_INT,0);g.bindBuffer(g.PIXEL_PACK_BUFFER,null)});
      ST.bindTexture(T,tex);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.bindBuffer(g.PIXEL_UNPACK_BUFFER,K.pbo);const ph=Math.min(c*4,H-y*4);
      if(arr)g.compressedTexSubImage3D(T,l,0,y*4,a,W,ph,1,F,bw*c*16,0);else g.compressedTexSubImage2D(T,l,0,y*4,W,ph,F,bw*c*16,0);g.bindBuffer(g.PIXEL_UNPACK_BUFFER,null)}}
  U.s.value=null;ST.unbindTexture();q.__webglTexture=tex;q.bc=ver+1;g.deleteTexture(old);K.n++;return true}
