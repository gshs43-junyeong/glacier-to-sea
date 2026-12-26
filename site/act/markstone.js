// 표식 돌: 물결 세 줄 아래에 금 n 개를 새긴 작은 선돌. 퍼즐 방식에서만 선다. 금의 수 = 물의 몫
// 한 구역의 돌을 한 형상에 담아 한 번에 그린다. 값은 돌마다 넷이다: 빛(0~1.5), 색(0 물빛, 1 호박빛), 금의 수, 이끼로 덮인 정도(1 이면 읽을 수 없다). lv 는 테두리 빛이 차 있는 높이
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {FIELD} from './field.js';
export const MAXS=8,GLYPH=`float wv_(float x){float t=abs(fract(x/.23)-.5)*4.-1.;return .030*sin(t*1.35)/.976;}
float gd(vec2 p,float n){float d=9.;for(int k=0;k<3;k++){float y=p.y-.150+float(k)*.092;d=min(d,length(vec2(max(abs(p.x)-.36,0.),(y-wv_(p.x+.0575))*.82)));}float sp=.115,w=(n-1.)*.5*sp,i=clamp(floor((p.x+w)/sp+.5),0.,n-1.);return min(d,length(vec2(p.x+w-i*sp,max(abs(p.y+.185)-.066,0.)))*.80);}
`;
export const CAVE=`precision highp float;`+FIELD+`uniform vec3 spot;uniform float time;vec3 air(vec3 c,vec3 p){float f=1.-exp(-distance(p,cameraPosition)*.016);return mix(c,vec3(.010,.022,.026)+vec3(.05,.045,.03)*exp(-length((p-spot).xz)*.17),f);}
vec3 lit(vec3 P,vec3 n){float d=length((P-spot).xz);return vec3(.030,.044,.046)*(.7+.5*n.y)+vec3(1.,.86,.6)*(.10+.9*max(dot(n,normalize(spot+vec3(0.,2.,0.)-P)),0.))*exp(-d*.24)*.85;}`,
 OPEN=`vec3 lit(vec3 P,vec3 n){return scol*sunv(P,n)*max(dot(n,sd),0.)+mix(vec3(.17,.165,.155),vec3(.30,.34,.40),n.y*.5+.5);}`;
// list: {p:[x,y,z], to:[x,z] 바라보는 곳, n, s 크기}. y 를 비우면 걷는 바닥에 세운다
export function markStones(act,zone,z,list,{amb=1}={}){const N=list.length,v=list.map(o=>new THREE.Vector4(0,0,o.n||1,o.cover||0)),lv=new Float32Array(MAXS).fill(1),P=[],Q=[],L=[],T=[],I=[],X=[],at=[];while(v.length<MAXS)v.push(new THREE.Vector4());
 const fz=(x,q,y)=>{for(const[a,b]of[[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5],[.9,.9],[-.9,-.9],[.9,-.9],[-.9,.9]]){const h=z.walk?.z(x+a,-(q+b));if(h!=null&&(y==null||Math.abs(h-y)<1.6))return h}return y??0};
 list.forEach((o,i)=>{const g=new RoundedBoxGeometry(.66,1.12,.25,3,.05),a=g.attributes.position,b=g.attributes.normal,u=g.index,s=o.s||1,y=o.p[1]??fz(o.p[0],o.p[2],o.y),dx=o.to[0]-o.p[0],dz=o.to[1]-o.p[2],l=Math.hypot(dx,dz)||1,fx=dx/l,fz_=dz/l,rx=fz_,rz=-fx,b0=P.length/3,lean=.02*Math.sin(i*7.3+o.p[0]);
  for(let k=0;k<a.count;k++){let x=a.getX(k),h=a.getY(k)+.56,q=a.getZ(k);const tp=1-.10*h*h,j=.012*Math.sin(h*9+i*3+x*7)+.010*Math.sin(x*13+i);x=x*tp+(Math.abs(x)>.2?j:0)+lean*h;q=q*(1-.12*h)-.05*h;const top=h>1.05?-.05*Math.abs(x+.1*Math.sin(i*4))/.33:0;h=(h+top)*1-.10;L.push(x+i*1.7,h,q);T.push(x,h-.60);X.push(i,b.getZ(k)>.6&&q>0?1:0);
   P.push(o.p[0]+(rx*x+fx*q)*s,y+h*s,o.p[2]+(rz*x+fz_*q)*s);const nx=b.getX(k),ny=b.getY(k),nz=b.getZ(k);Q.push(rx*nx+fx*nz,ny,rz*nx+fz_*nz)}
  if(u)for(let k=0;k<u.count;k++)I.push(b0+u.getX(k));else for(let k=0;k<a.count;k++)I.push(b0+k);g.dispose();at.push(new THREE.Vector3(o.p[0]+fx*.09*s,y+.62*s,o.p[2]+fz_*.09*s))});
 const g=new THREE.BufferGeometry();for(const[k,A,n]of[['position',P,3],['normal',Q,3],['lc',L,3],['uv',T,2],['ix',X,2]])g.setAttribute(k,new THREE.Float32BufferAttribute(A,n));g.setIndex(I);
 const G=z.fx?.glsl,U=G?z.fx.uniforms:{...act.U,spot:{value:z.fx.spot}},m=new THREE.ShaderMaterial({uniforms:{...U,qs:{value:v},ql:{value:lv}},
  vertexShader:`attribute vec3 lc;attribute vec2 ix;varying vec3 P,N,L;varying vec2 T;varying float F;flat varying float I;void main(){P=position;N=normal;L=lc;T=uv;I=ix.x;F=ix.y;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
  fragmentShader:(G?G.COM+OPEN:CAVE)+GLYPH+`varying vec3 P,N,L;varying vec2 T;varying float F;flat varying float I;uniform vec4 qs[${MAXS}];uniform float ql[${MAXS}];uniform sampler2D sc,sn,wn;
vec4 t3(sampler2D t,vec3 p,vec3 w){return texture2D(t,p.zy)*w.x+texture2D(t,p.xz)*w.y+texture2D(t,p.xy)*w.z;}
void main(){int id=int(I+.5);vec4 q=qs[id];vec3 n=normalize(N),w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;vec3 a=t3(sc,L*.9,w).rgb,d=t3(sn,L*.9,w).xyz-.5;float no=texture2D(wn,L.xy*.9+I*.37).b,n2=texture2D(wn,L.xy*3.1+I*.11).b;
 a=mix(vec3(.24,.23,.21),vec3(.44,.42,.375),dot(a,vec3(.8))*.9+no*.35);float ed=min(min(.33-abs(T.x),.46-T.y),T.y+.62);
 float mo=smoothstep(.50,.72,no*.55+n2*.25+max(n.y,0.)*.35+smoothstep(.15,-.6,T.y)*.22);a=mix(a,vec3(.055,.085,.022)*(.7+.9*n2),mo*.75);
 float cv=q.w*F,cm=cv*smoothstep(1.02-cv*1.1,1.12-cv*1.1,no*.5+n2*.5+.32);
 float s_=.72,aa=max(length(fwidth(T))/s_*.8,.004),gl=F>.5?gd(T/s_,q.z):9.,r=.0185,cut=(1.-smoothstep(r,r+aa,gl))*F,up=F>.5?gd(T/s_+vec2(0.,.012),q.z)-gd(T/s_-vec2(0.,.012),q.z):0.,rim=(1.-smoothstep(r,r+.014+aa,gl))*F-cut;
 vec3 b=normalize(n+d*.55+vec3(0.,1.,0.)*clamp(up*26.,-1.,1.)*.6*rim);
 vec3 c=mix(a,a*.20,cut)*lit(P,b)*${amb.toFixed(2)};c+=rim*step(0.,up)*lit(P,b)*.10;
 float k=q.x,halo=exp(-max(gl-r,0.)*26.)*F,bd=smoothstep(.055,.030,ed)*smoothstep(.004,.018,ed)*F*step((T.y+.62)/1.08,ql[id]);
 vec3 h=mix(vec3(.16,.95,.88),vec3(1.,.56,.22),q.y);c+=h*(cut*(.05+1.45*k)+halo*.22*k+bd*.85*k*smoothstep(.30,.75,k))*(1.-cm);
 c=mix(c,mix(vec3(.030,.052,.012),vec3(.10,.150,.035),n2)*lit(P,normalize(n+(n2-.5)*1.6))*${(amb*1.3).toFixed(2)},cm);
 c+=(a+.02)*life(P)*.6;gl_FragColor=vec4(clamp(air(c,P),0.,6.),1.);}`}),M=new THREE.Mesh(g,m);M.layers.set(1);M.frustumCulled=false;act.group(zone).add(M);act.warm(zone,M);
 // 걷는 이가 돌을 뚫고 지나가지 못한다. 산책 방식에서는 길을 막지 않는다
 if(z.walk){const f=z.walk.z.bind(z.walk);z.walk.z=(x,y)=>{if(act.puzzle&&M.parent)for(const o of list)if((x-o.p[0])**2+(-y-o.p[2])**2<.17*(o.s||1))return null;return f(x,y)}}
 return{M,v,lv,at,N,to:list.map(()=>[0,0]),
  // 돌 i 의 빛과 색의 목표값. tick 이 부드럽게 옮긴다
  set(i,k,hue){this.to[i][0]=k;if(hue!==undefined)this.to[i][1]=hue},tick(dt){for(let i=0;i<N;i++){const t=this.to[i];v[i].x=act.damp(v[i].x,t[0],t[0]>v[i].x?14:4,dt);v[i].y=act.damp(v[i].y,t[1],8,dt)}},
  pick(r=1.5,only){let q=-1,m=9;const a=new THREE.Vector3();for(let i=0;i<N;i++){if(only&&!only(i))continue;const d=at[i].distanceTo(act.eye),c=a.copy(at[i]).sub(act.eye).dot(act.dir)/Math.max(d,.01);const s=(1-c)*12*r+d*.12;if(s<m){m=s;q=i}}return q},
  close(){M.removeFromParent();g.dispose();m.dispose()}}}
