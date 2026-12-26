// 길의 돌계단과 디딤돌: 밟혀 닳은 가운데, 뒤꿈치 쪽에 쌓인 흙, 이 빠진 앞턱, 물이 흘러내린 자국. 형상은 그대로 두고 돌마다 제 자리를 정점에 적어(tread) 셰이더(STEPS)가 읽는다.
// st = [길 가운데에서 옆으로 잰 거리 mm + 8000 (0 이면 계단이 아니다), 앞턱에서 안으로 mm + 24 + 512 x 돌의 반너비(2 cm 단위), 윗면에서 아래로 mm + 24 + 512 x 돌마다 다른 수, 돌 가운데에서 옆으로 mm]. 24 는 보간 오차로 앞 칸의 수가 읽히지 않게 둔 여유다
// 땅에 반쯤 묻힌 돌은 땅 밑에서 빛을 구워 새까맣다. 둘레 땅의 빛(GL)을 읽어 어두운 정점(irr)을 그만큼 끌어올리고, 그림자도 땅 위에서 재도록 표시한다(st.x 에 16384 를 더하거나, 멀리서 쓰는 성긴 돌은 -1). 그늘에 놓인 돌은 땅도 어두우므로 그늘대로 남는다
// GL: 동선의 점마다 둘레 1.9 m 땅의 구운 빛(세 색의 평균, 다섯 점의 가운데 값). 글자 하나가 6 단계(255 가운데)이고 '(' 는 땅이 없는 곳이다. 계단과 그 둘레 땅이 다른 구역에 든 곳이 있어 미리 적어 둔다. 동선(world.json)이나 구운 빛이 바뀌면 다시 적는다
const GL='777888899::;;<<<=>?@AABCDEFGHJKKKH:64466=@@@@@@@????????????>>>>>=========<<<===966663333445444544555553333489:::9862222(((((((((((((((((((((((((((((((((((((((((((((((((9:;;;;;<<;<<<<<<<<<<<<<:::;===:::<<<<::99:;::99999::;<======>>>>>>>>>==;;888778888:::888877888;;==>>>>>>>>>======<;::99999::;:99::<<<<:::===:::;CCCCBAA@?>====>>>>>==<<<<<<;:9988888899999877778899999::9999988544446:;;;;=>?@@@@@;;9984223455555445444544333366669===<<<=========>>>>>????????????@@@@@@@=66446:HKKKJHGFEDCBAA@?>=<<<;;::99888877';
// three 를 들여오지 않는다. 붙일 속성은 부르는 쪽(real.js)이 만든다. 조금씩 쉬며 돈다(zpk.js 의 slowly)
export function* tread(geos,tour){let t_=performance.now();const late=()=>performance.now()-t_>1.5;const G=new Map(),key=(x,z)=>Math.floor(x)*4096+Math.floor(z);
 // 동선을 .2 m 마다 1 m 칸에 적는다
 for(let i=0;i<tour.length;i++){if(i%16===0&&late()){yield;t_=performance.now()}const a=tour[i],b=tour[(i+1)%tour.length],L=Math.hypot(b[0]-a[0],b[2]-a[2]),n=Math.max(1,Math.ceil(L/.2));if(L>8||L<.05)continue;for(let k=0;k<n;k++){const t=k/n,q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,(b[0]-a[0])/L,(b[2]-a[2])/L,(b[1]-a[1])/L,(GL.charCodeAt(i)-40)*6.012],c=key(q[0],q[2]);(G.get(c)||G.set(c,[]).get(c)).push(q)}}
 const at=(x,y,z,R)=>{let m=R*R,r=null;const X=Math.floor(x),Z=Math.floor(z);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=G.get((X+i)*4096+Z+j);if(l)for(const q of l){const d=(q[0]-x)**2+(q[2]-z)**2;if(d<m&&Math.abs(q[1]-y)<.75){m=d;r=q}}}return r};
 // 돌은 너비 2.9 m, 가운데가 길에서 1.25 m 안이다. 둘레 3칸을 미리 넓혀 두어 돌 하나의 정점이 빠짐없이 들어오게 한다(빠지면 삼각형 안에서 값이 섞여 줄무늬가 진다)
 const D=new Set();let nd=0;for(const c of G.keys()){if(++nd%16===0&&late()){yield;t_=performance.now()}for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)D.add(c+i*4096+j)}yield;
 const out=[];let work=0;for(const{P,I,N,E,lod}of geos){const n=P.length/3,done=new Uint8Array(n),st=new Int16Array(n*4);out.push(st);const near=new Uint8Array(n);let any=0;for(let i=0;i<n;i++){if(i%2000===1999&&late()){yield;t_=performance.now()}if(D.has(key(P[i*3],P[i*3+2])))any+=near[i]=1}
  if(late()){yield;t_=performance.now()}if(!any)continue;const up=new Int32Array(n).map((_,i)=>i),find=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};for(let t=0;t<I.length;t+=3){if(t%3000===2997&&late()){yield;t_=performance.now()}const a=I[t],b=I[t+1],c=I[t+2];if(near[a]+near[b]+near[c]===0)continue;const r=find(a);up[find(b)]=r;up[find(c)]=r}if(late()){yield;t_=performance.now()}
  const C=new Map();for(let i=0;i<n;i++)if(near[i]){if(i%1000===0&&late()){yield;t_=performance.now()}const r=find(i);(C.get(r)||C.set(r,[]).get(r)).push(i)}
  let k=0;for(const L of C.values()){if(L.length<6||L.length>400)continue;if((work+=L.length)>400){work=0;if(late()){yield;t_=performance.now()}}const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const i of L)for(let c=0;c<3;c++){const v=P[i*3+c];if(v<lo[c])lo[c]=v;if(v>hi[c])hi[c]=v}const H=hi[1]-lo[1],W=Math.hypot(hi[0]-lo[0],hi[2]-lo[2]);if(H>.62||W>2.9||W<.25)continue;
   const cx=(lo[0]+hi[0])/2,cz=(lo[2]+hi[2])/2,q=at(cx,hi[1],cz,1.25);if(!q||hi[1]-q[1]>.42||hi[1]-q[1]<-.45)continue;const flat=Math.abs(q[5])<.15||H<.24,g=q[5]<0?-1:1,ux=q[3]*g,uz=q[4]*g;   // (ux,uz): 오르막 쪽
   let a0=1e9,w0=1e9,w1=-1e9;for(const i of L){const x=P[i*3]-cx,z=P[i*3+2]-cz;a0=Math.min(a0,x*ux+z*uz);const w=z*q[3]-x*q[4];w0=Math.min(w0,w);w1=Math.max(w1,w)}const wm=(w0+w1)/2,hw=flat?62:Math.min(62,Math.round((w1-w0)/.04)),s0=(cz-q[2])*q[3]-(cx-q[0])*q[4],R=k++*37%61;
   const lt=q[6]*.92,te=[];for(const i of L)if(N[i*4+1]>80)te.push(E[i*4+1]);te.sort((a,b)=>a-b);const bu=te.length&&te[te.length>>1]<lt*.8?16384:0;   // bu: 윗면이 땅보다 뚜렷이 어두운 돌
   for(const i of L){const ny=N[i*4+1];if(ny>-60)raise(E,i,lt*(ny>80?1:.8));done[i]=1}
   for(const i of L){const x=P[i*3]-cx,z=P[i*3+2]-cz,w=z*q[3]-x*q[4],c=v=>24+Math.max(0,Math.min(464,Math.round(v*1000)));st[i*4]=Math.round((s0+w)*1000)+8000+bu;st[i*4+1]=hw*512+(flat?224:c(x*ux+z*uz-a0));st[i*4+2]=R*512+c(hi[1]-P[i*3+1]);st[i*4+3]=flat?0:Math.round((w-wm)*1000)}}
  // 멀리서 쓰는 성긴 돌은 면마다 흩어져 있어 돌로 묶이지 않는다. 길바닥 높이의 윗면만 정점마다 끌어올린다
  if(lod)for(let i=0;i<n;i++){if(i%500===499&&late()){yield;t_=performance.now()}if(!near[i]||done[i]||N[i*4+1]<80)continue;const y=P[i*3+1],q=at(P[i*3],y,P[i*3+2],1.4);if(!q||Math.abs(y-q[1])>.42)continue;if(E[i*4+1]<q[6]*.74)st[i*4]=-1;raise(E,i,q[6]*.92)}}
 return out}
const raise=(E,i,t)=>{for(let c=0;c<3;c++){const e=E[i*4+c],v=t*(.94+.05*c)*.88+e*.12;if(v>e)E[i*4+c]=Math.min(255,v)}};
// KIND 2 안에서 돌빛(a)과 결(b)을 정한 뒤 끼운다
export const STEPS=`if(St.x>0.){float hu=floor(St.y/512.),hr=floor(St.z/512.),s=mod(St.x,16384.)*.001-8.,u=(St.y-hu*512.-24.)*.001,q=(St.z-hr*512.-24.)*.001,e=hu*.02-abs(St.w)*.001,rd=fract(hr*.618+.1),tp=smoothstep(.55,.88,n.y);
 vec3 c1=tex1(rn,P.xz*.37+P.y*.29).xyz,c2=tex1(wn,vec2(P.x*.61+P.z*.53,P.y*.10+rd*7.)).xyz;
 float s2=(s+(c1.z-.35)*.7)/.46,wr=exp(-s2*s2),nz=(h2-.34)*.8+(h-.5)*.7,lo=c1.z*1.5;
 // 돌빛: 옆 벼랑의 현무암보다 조금 밝은 회갈색. 돌마다 조금씩 다르다
 a=mix(vec3(.088,.083,.073),vec3(.205,.190,.160),clamp(h*.55+h2*.45+(rd-.5)*.55,0.,1.));a*=mix(vec3(.90,.98,1.04),vec3(1.08,1.,.88),fract(rd*7.3));
 a=mix(a,mix(a,vec3(.200,.186,.158),.45)*1.12,wr*tp);b=normalize(mix(b,n,wr*tp*.55));                                   // 밟혀 닳은 가운데는 매끈하고 고르다
 a*=1.-.38*(1.-wr)*tp*smoothstep(.25,.55,c1.z+nz*.3);                                                                  // 밟히지 않는 양 끝은 때와 이끼 자국으로 짙다
 // 이 빠진 모서리: 앞턱과 양 끝, 자리마다 깊이가 다르다. 닳은 가운데는 더 둥글게 깎였다
 float ed=mix(min(q,e),min(u,e),tp),dp=.085*smoothstep(.30,.75,h2*.7+c1.z*.75)+.020*wr+.004,cp=smoothstep(dp,dp*.45,ed+(h-.5)*.030);a=mix(a,mix(vec3(.052,.048,.042),vec3(.150,.138,.116),h2*1.2),cp*.80);
 // 물자국: 앞면을 타고 흘러내린 짙은 줄, 디딤면에 고였다 마른 테두리
 float sk=smoothstep(.40,.72,c2.z)*(1.-tp);a*=1.-.55*sk;float wm=c1.z+(h-.5)*.10,wq=(wm-.40)/.022,rg=exp(-wq*wq);a*=1.-tp*(.30*rg+.16*smoothstep(.38,.44,wm));
 // 흙: 디딤면 안쪽 구석과 돌 사이 틈, 앞면 밑동
 float bk_=smoothstep(.255,.345,u+nz*.09-wr*.035)*tp,jn=smoothstep(.045,.008,e+nz*.035),ft=smoothstep(.07,.17,q+nz*.06)*(1.-tp),so=max(max(bk_,jn*.9),ft*.75);vec3 s_=mix(vec3(.030,.023,.015),vec3(.098,.076,.050),clamp(h*.6+h2*.6,0.,1.));a=mix(a,s_,so*.92);cav*=1.-.35*max(ft,jn);
 moss=max(moss,(.62*max(bk_*(1.-wr*.75),jn)+.42*(1.-wr)*smoothstep(.30,.60,lo*.8+nz*.3)+.30*ft)*smoothstep(-.4,.4,.25+nz*.6+(c1.z-.3)));wet=max(wet,sk*.35+tp*.25*smoothstep(.40,.46,wm)*wr);}`;
