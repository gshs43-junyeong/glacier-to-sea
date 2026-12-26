// 비석: 글을 새긴 선돌. 퍼즐 방식에서만 선다. 읽는 것은 플레이어의 몫이라, 화면이 먼저 알려 주지 않는다
// 앞면 위쪽에 글(stele.png 는 글자 가장자리까지의 거리를 담은 그림), 그 아래에 물길로 이어진 구멍 일곱. 물이 이어진 곳의 구멍에 물빛이 고이고, 이 비석이 선 곳의 구멍에는 테가 있다
// 값은 비석마다 넷이다: x 다가섰을 때 글에 스미는 빛, y 읽을 때 위에서 아래로 지나는 빛(0~1), z 아래에 드러나는 표식(0 이면 없다), w 부르는 빛
import * as THREE from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLYPH,CAVE,OPEN} from './markstone.js';
import {ORDER} from './words.js';
const MAXN=3,W=1.02,H=2.36,D=.30,DEEP=.55;let TEX=null;
export const loadText=()=>TEX||=new Promise((ok,no)=>new THREE.TextureLoader().load('stele.png',t=>{t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;t.colorSpace=THREE.NoColorSpace;ok(t)},undefined,no)).catch(e=>{TEX=null;throw e});
// 선돌 한 덩이: 윗변이 둥글고, 모서리가 닳고, 귀퉁이 하나가 떨어져 나갔다. 앞면은 글을 새기려고 편평하게 다듬었다
function slab(seed){const g0=new THREE.BoxGeometry(W,H,D,18,34,5);g0.deleteAttribute('uv');g0.deleteAttribute('normal');const g=mergeVertices(g0,1e-4),a=g.attributes.position,r=.05,c=(v,h)=>Math.max(r-h,Math.min(h-r,v)),sd=Math.sin(seed)>0?1:-1,n=(x,y,z)=>Math.sin(x*7.1+seed)*Math.sin(y*5.3+seed*1.7)*.6+Math.sin(x*17+y*13+z*11+seed*2.3)*.4;
 // 떨어져 나간 귀퉁이 둘: 이 면보다 바깥은 면으로 민다
 const cut=[[.62*sd,.74,.26,1.735],[-.80*sd,.10,.59,.575+.06*Math.sin(seed*3)]];
 for(let k=0;k<a.count;k++){let x=a.getX(k),y=a.getY(k),z=a.getZ(k);const cx=c(x,W/2),cy=c(y,H/2),cz=c(z,D/2),l=Math.hypot(x-cx,y-cy,z-cz)||1;if(l>1e-6&&(x-cx||y-cy||z-cz)){x=cx+(x-cx)/l*r;y=cy+(y-cy)/l*r;z=cz+(z-cz)/l*r}
  y+=H/2-DEEP;const f=Math.max(0,(y-1.30)/(H-DEEP-1.30));y-=.24*Math.abs(x/.51)**2.4*f;x*=1.03-.05*y/1.8;const e=Math.max(Math.abs(x)>.47?1:0,z<.06?1:0,y>1.60?1:0);const q=n(x,y,z)*(e?.020:.0025);x+=q*Math.sign(x)*(Math.abs(x)>.44?1:0);z+=(z>0?1:-1)*q;y+=e&&y>1.5?q*.8:0;
  for(const p of cut){const d=x*p[0]+y*p[1]+z*p[2]-p[3];if(d>0&&(p!==cut[1]||y>.9)){x-=p[0]*d;y-=p[1]*d;z-=p[2]*d}}a.setXYZ(k,x,y,z)}
 g.computeVertexNormals();return g}
// list: {k 글의 이름, p:[x, y, z], to:[x, z] 바라보는 곳, n 드러날 금의 수, y 바닥 어림}
export function steles(act,zone,z,tex,list,{amb=1}={}){const N=list.length,v=Array.from({length:MAXN},()=>new THREE.Vector4(0,0,0,0)),lit=act.U.stl||={value:new Float32Array(7)},P=[],Q=[],L=[],T=[],X=[],I=[],at=[],feet=[];
 list.forEach((o,i)=>{const g=slab(i*37+(o.k.length*13+o.k.charCodeAt(0))),a=g.attributes.position,b=g.attributes.normal,u=g.index,h0=o.p[1]??act.floor(o.p[0],o.p[2],o.y)??o.y,dx=o.to[0]-o.p[0],dz=o.to[1]-o.p[2],l=Math.hypot(dx,dz)||1,fx=dx/l,fz=dz/l,rx=fz,rz=-fx,b0=P.length/3,lean=.016*Math.sin(i*5.1+o.p[0]),wr=(x,s,q)=>[o.p[0]+rx*x+fx*q,h0+s,o.p[2]+rz*x+fz*q];
  for(let k=0;k<a.count;k++){const x=a.getX(k),s=a.getY(k),q=a.getZ(k),nx=b.getX(k),ny=b.getY(k),nz=b.getZ(k);L.push(x+i*2.3,s,q);T.push(x,s);X.push(i,ORDER.indexOf(o.k),Math.min(1,Math.max(0,(nz-.72)*6)));P.push(...wr(x+lean*s,s,q-.05*s));Q.push(rx*nx+fx*nz,ny+.05*nz,rz*nx+fz*nz)}
  for(let k=0;k<u.count;k++)I.push(b0+u.getX(k));g.dispose();at.push(new THREE.Vector3(...wr(0,o.n?.22:.56,.13)));feet.push([o.p[0],o.p[2],rx,rz])});
 const g=new THREE.BufferGeometry();for(const[k,A,n]of[['position',P,3],['normal',Q,3],['lc',L,3],['uv',T,2],['ix',X,3]])g.setAttribute(k,new THREE.Float32BufferAttribute(A,n));g.setIndex(I);
 const G=z.fx?.glsl,U=G?z.fx.uniforms:{...act.U,spot:{value:z.fx.spot}},m=new THREE.ShaderMaterial({uniforms:{...U,qs:{value:v},pl:lit,tx:{value:tex},gn:{value:list.map(o=>o.n||1).concat(Array(MAXN).fill(1)).slice(0,MAXN)}},
  vertexShader:`attribute vec3 lc,ix;varying vec3 P,N,L;varying vec2 T;varying float F;flat varying vec2 I;void main(){P=position;N=normal;L=lc;T=uv;I=ix.xy;F=ix.z;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
  fragmentShader:(G?G.COM+OPEN:CAVE)+GLYPH+`varying vec3 P,N,L;varying vec2 T;varying float F;flat varying vec2 I;uniform vec4 qs[${MAXN}];uniform float gn[${MAXN}],pl[7];uniform sampler2D sc,sn,wn,tx;
vec4 t3(sampler2D t,vec3 p,vec3 w){return texture2D(t,p.zy)*w.x+texture2D(t,p.xz)*w.y+texture2D(t,p.xy)*w.z;}
// 글자 가장자리까지의 거리(m, 안이 음수)
float td(vec2 p){vec2 u=vec2(p.x/.88+.5,(p.y-1.215)/.55+.5);if(abs(u.x-.5)>.497||abs(u.y-.5)>.497)return .02;float k=I.y,c=mod(k,4.),r=floor(k/4.);return(.5-texture2D(tx,vec2((c+u.x)/4.,1.-(r+1.-u.y)/2.)).r)*2.*7./384.*.88;}
void main(){vec4 q=qs[int(I.x+.5)];vec3 n=normalize(N),w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;vec3 S_=vec3(L.y*.31+L.x*.12,L.x*.43-L.y*.09,L.z*.5),a=t3(sc,S_,w).rgb,d=t3(sn,S_*2.1,w).xyz-.5;float no=texture2D(wn,L.xy*.55+I.y*.37).b,n2=texture2D(wn,L.xy*2.3+I.y*.11).b;
 a=mix(vec3(.23,.22,.20),vec3(.45,.43,.385),dot(a,vec3(.8))*.55+no*.40+n2*.22);
 float mo=smoothstep(.52,.74,no*.52+n2*.24+max(n.y,0.)*.38+smoothstep(.62,-.05,T.y)*.30+smoothstep(.40,.52,abs(T.x))*.10);float pw=F*smoothstep(.50,.42,abs(T.x))*smoothstep(.62,.72,T.y)*smoothstep(1.58,1.50,T.y);mo*=1.-.85*pw;a=mix(a,vec3(.055,.085,.022)*(.7+.9*n2),mo*.8);
 // 글과 표식이 있는 면은 조금 갈아 낸 자리라 매끈하고 밝다
 float pn=F*smoothstep(.475,.455,abs(T.x))*smoothstep(.66,.68,T.y)*smoothstep(1.555,1.535,T.y),pe=F*(1.-smoothstep(.0,.010,abs(max(abs(T.x)-.463,max(.672-T.y,T.y-1.545)))));a=mix(a,a*1.22+.03,pn*(1.-mo*.7));d*=1.-.6*pn;
 vec2 e=vec2(0.,.007);float aa=max(length(fwidth(T))*.7,.0014),t=F>.5?td(T):.02,up=F>.5?td(T+e)-td(T-e):0.;
 // 구멍 일곱과 그 사이의 물길
 vec2 p=vec2(T.x,T.y-.80);float s=.122,ci=clamp(floor(p.x/s+3.5),0.,6.),cx=p.x-(ci-3.)*s,pd=length(vec2(cx,p.y))-.0215,ln=max(abs(p.y+.006*sin(p.x*26.))-.0042,abs(p.x)-3.*s),me=abs(ci-I.y)<.5?abs(length(vec2(cx,p.y))-.038)-.0034:9.;
 float dg=min(min(t,pd),min(max(ln,.012-pd),me));if(F<.5)dg=9.;
 if(q.z>.01&&F>.5){float gg=gd(vec2(T.x,T.y-.47)/.46,gn[int(I.x+.5)])*.46-.0085;dg=mix(dg,min(dg,gg),smoothstep(0.,.6,q.z));}
 float cut=1.-smoothstep(-aa,aa,dg),rim=(1.-smoothstep(.0,.007+aa,dg))*(1.-cut),lo=clamp(up*60.,-1.,1.);
 vec3 b=normalize(n+d*.55+vec3(0.,1.,0.)*lo*(.75*rim+.5*cut)),lt=lit(P,b);vec3 c=mix(a,a*.10,max(cut*F,pe*.45))*lt*${amb.toFixed(2)};c+=rim*step(0.,up)*lt*.06;
 // 물빛: 다가서면 글에 엷게 스미고, 읽으면 위에서 아래로 차오른다
 float ty=(1.50-T.y)/.55,sw=q.y*1.35,fl=smoothstep(ty-.02,ty+.10,sw),hd=exp(-pow((ty+.04-sw)*11.,2.))*step(.001,q.y)*step(q.y,.999),wv=.75+.25*sin(T.x*9.+T.y*21.-time*1.6),k=fl*.85*wv+hd*1.6+q.w*(.5+.5*sin(T.y*9.+time*2.2));
 float tc=1.-smoothstep(-aa,aa,t),th=max(exp(-max(t,0.)*190.)-.055,0.)*1.1;vec3 h=vec3(.16,.95,.88);c+=h*F*(tc*k+(th*(1.-tc)*(.22*k+.08*q.x*wv)+tc*q.x*.34*(1.-smoothstep(.012,.040,dot(a*lt,vec3(.33))))));
 float on_=pl[int(ci+.5)],pc=1.-smoothstep(-aa,aa,pd),ph=exp(-max(pd,0.)*42.);c+=h*F*on_*(pc*(1.0+.25*sin(time*1.57-ci*.7))+ph*.22);
 float a_=clamp(floor(p.x/s+3.),0.,5.),lk=min(pl[int(a_+.5)],pl[int(a_+1.5)]);c+=h*F*lk*(1.-smoothstep(-aa,aa,ln))*(.30+.9*pow(.5+.5*sin(p.x*15.-time*2.4),6.));
 if(q.z>.01&&F>.5){float gg=gd(vec2(T.x,T.y-.47)/.46,gn[int(I.x+.5)])*.46-.0085;c+=vec3(1.,.56,.22)*q.z*((1.-smoothstep(-aa,aa,gg))*1.1+exp(-max(gg,0.)*60.)*.16);}
 c+=(a+.02)*life(P)*.6;gl_FragColor=vec4(clamp(air(c,P),0.,6.),1.);}`}),M=new THREE.Mesh(g,m);M.layers.set(1);M.frustumCulled=false;act.group(zone).add(M);act.warm(zone,M);
 if(z.walk){const f=z.walk.z.bind(z.walk);z.walk.z=(x,y)=>{if(act.puzzle&&M.parent)for(const o of feet){const a=x-o[0],b=-y-o[1],r=a*o[2]+b*o[3];if(Math.abs(r)<.66&&a*a+b*b-r*r<.075)return null}return f(x,y)}}
 const S={M,v,at,N,list,near:-1,rd:Array(N).fill(0),read(i){S.rd[i]=1;v[i].y=0},call(i){v[i].w=1},mark(i,k){v[i].z=k},
  tick(dt){for(let i=0;i<N;i++){const d=at[i].distanceTo(act.eye);v[i].x=act.damp(v[i].x,d<6?1:0,2,dt);if(S.rd[i])v[i].y=Math.min(1,v[i].y+dt/1.5);else v[i].y=act.damp(v[i].y,0,1.4,dt);v[i].w*=Math.exp(-dt*.42)}},
  close(){M.removeFromParent();g.dispose();m.dispose()}};return S}
