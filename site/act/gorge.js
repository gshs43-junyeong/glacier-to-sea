// 협곡 폭포의 상호작용: 숨이 미는 폭포, 매달린 돌종, 물수제비, 물에 대는 손. 마음은 '후련함'이다.
// 움직임은 모두 간단한 물리로 푼다. 폭포 = 떨어지는 물덩이마다 바람의 힘을 더한다. 돌종 = 밧줄과 판의 이중 진자와 부딪힘. 돌 = 물을 때리는 납작한 돌의 떠오르는 힘.
import {windAt} from './field.js';
import {run} from '../zpk.js';
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),sm=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
let sd_=7;const rnd=(a=0,b=1)=>{sd_=(sd_*16807)%2147483647;return a+(b-a)*sd_/2147483647};   // 씨앗 있는 난수
// 앞머리: 숨을 놓은 뒤 .1초부터 폭포 겉이 떨리고, 물 위로 잔물결과 물보라가 달려가 바람이 닿는 때를 이어 준다
export default function(act){
 const T=act.THREE,V=(x,y,z)=>new T.Vector3(x,y,z),calm=act.calm,t1=V(0,0,0),t2=V(0,0,0),t3=V(0,0,0);let U=null,dead=true;
 // 공용 알갱이의 색은 알파를 미리 곱한 값이다
 const puff=o=>act.fx.emit(o.color&&o.alpha!=null&&o.kind!==4?{...o,color:o.color.map(v=>v*o.alpha*1.15)}:o);
 // ================= 1. 폭포 =================
 // 물덩이를 .045초마다 하나씩 떨어뜨린다. 바람은 지금 공중에 있는 물만 민다. 그래서 바람이 그치면 위에서부터 새 물이 제자리로 내려오며 닫히고, 닫힌 앞머리가 못을 때린다
 const LEAD=.5,DT=.045,NP=48,F=[
  {n:0,p:V(165.35,50.13,-66.),D:V(.821,0,-.571),S:V(-.571,0,-.821),T:1.72,v0:1.35,W:2.45,base:V(167.9,35.62,-67.9),R:3.4},
  {n:1,p:V(172.35,35.6,-71.95),D:V(.8,0,-.6),S:V(-.6,0,-.8),T:1.42,v0:1.15,W:2.8,base:V(174.2,25.7,-73.4),R:4.6}];
 for(const f of F)Object.assign(f,{a:new Float32Array(NP*8),k:0,push:[],live:0,pk:0,hold:0,surge:0,sg:0,cm:0,op:0,E:0,q0:0,q1:0,qa:0,m0:1,mist:act.spring(3.2,2.1),fl:0});
 const at=(f,ta,o)=>o.copy(f.p).addScaledVector(f.D,f.v0*ta).setY(f.p.y-4.9*ta*ta);
 // 바람 하나가 폭포를 얼마나, 언제, 어디를 미는지
 function hit(f,o,dir,s){let b=-2,bt=0,bd=0;for(let i=2;i<=10;i++){const ta=f.T*i/10;at(f,ta,t1).sub(o);const d=t1.length(),c=dir?t1.dot(dir)/Math.max(d,.3):1-d*.01;if(c>b){b=c;bt=ta;bd=d}}
  const R=14+29*s,cone=dir?sm(.78,.965,b):.6;if(bd>R*.96||cone<.02)return;const S=s*(1-bd/R)*cone;if(S<.03)return;
  at(f,bt,t1).sub(o);let cm=0,ws=0,wd=-.4;if(dir){const k=t1.dot(dir);cm=t2.copy(dir).multiplyScalar(k).sub(t1).dot(f.S);ws=dir.dot(f.S);wd=dir.dot(f.D)}
  const side=sm(.30,.62,Math.abs(cm)/f.W),A=10.5*S/Math.max(.45,1-bd/60);cm=cl(cm,-.36*f.W,.36*f.W);
  f.push.push({t:act.t-Math.log(1-bd/R)*LEAD,as:rnd(.26,.46)*(rnd()<.5?-1:1),d:.42+.55*s,cm,S,g:A*(1-side*.85),b:A*(ws*.55-Math.sign(cm||1)*side*.75),f:A*wd*(wd<0?.16:.6),y:f.p.y-4.9*bt*bt,r:2.6+.17*bd,on:0});
  if(f.push.length>4)f.push.shift();f.live=act.t+7;const ar=f.push[f.push.length-1].t;
  f.q0=act.t+.08;f.q1=Math.max(ar,f.q0+.05);f.qa=Math.max(f.qa,Math.min(1,.35+S));
  if(f.n&&dir&&S>.12&&o.y<32){const L=Math.hypot(f.base.x-o.x,f.base.z-o.z),hx=(f.base.x-o.x)/L,hz=(f.base.z-o.z)/L;U.fG.value.set(o.x,o.z,act.t,Math.min(1,.35+S));const TP=Math.max(.42,ar-act.t+.08);U.fH.value.set(hx,hz,L,TP);for(let i=1;i<8;i++){const d=i*L/8,x=o.x+hx*d,z=o.z+hz*d;if(hAt(x,-z)!==0)continue;
   act.after(TP*d/L,()=>{if(dead)return;act.drop(x+rnd(-.4,.4),z+rnd(-.4,.4),.35+.6*S);const v=3.5+5*S;   // 물낯에서 뜯긴 물방울이 숨과 함께 낮게 달려간다
    spray({pos:t3.set(x,25.78,z),vel:{x:hx*v,y:1.1+1.1*S,z:hz*v},n:Math.round(9+16*S),spread:.95,size:dsz(t3,.022),kind:2,life:.62,jitter:.75,color:wat,alpha:.75});
    if(i%2)puff({pos:t3,vel:{x:hx*v*.8,y:.5,z:hz*v*.8},n:1,spread:.4,size:.5,kind:1,life:.7,jitter:.5,color:[.52,.60,.67],alpha:.10*Math.min(1,S*2),grav:.02,drag:1.4})})}}}
 act.on('gust',g=>{if(!dead)for(const f of F)hit(f,g.o,g.dir,g.s)});
 // 숨을 모으는 동안 폭포 쪽을 보고 있으면 물이 엷어지고 물보라가 내려앉는다
 let inh=0,inhT=0;act.on('charge',c=>{if(dead||c.target)return;at(F[1],.7,t1).sub(act.eye);const d=t1.length();if(d<34&&t1.dot(act.dir)/d>.8){inh=c.k;inhT=act.t+.1}});
 const wat=[.46,.53,.57],dsz=(p,m)=>cl(p.distanceTo(act.eye)*.0018,.007,m);   // 물방울은 가까이서 작게, 멀리서는 물덩이로
 const spray=o=>{const d=o.pos.distanceTo(act.eye),k=sm(20,11,d);if(k<.5)return puff(o);puff({...o,n:Math.round(o.n*1.5),kind:3,size:cl(d*.00055,.0028,.0065),color:[.60,.65,.68],alpha:.34,drag:.3,life:o.life*.9})};
 function slam(f,k){k=cl(k,0,1.3);f.E=Math.max(f.E,k);const b=f.base,d=b.distanceTo(act.eye),near=1/(1+d*d/500);f.mist.v+=2.3*k;
  if(f.n){U.fI.value.set(b.x,b.z,act.t,.17*k);act.drop(b.x,b.z,1);act.after(.22,()=>act.drop(b.x+rnd(-.6,.6),b.z+rnd(-.6,.6),.8*k));act.after(1.5,()=>act.drop(183.6,-76.4,.6*k))}else act.drop(b.x,b.z,.8*k);
  const n=Math.round(150*k);spray({pos:t3.copy(b).setY(b.y+.15),vel:{x:f.D.x*.8,y:5.2*k+1.2,z:f.D.z*.8},n,spread:1.7+.7*k,size:dsz(b,.040),kind:2,life:1.25,jitter:.8,color:wat,alpha:.8});
  puff({pos:t3,vel:{x:f.D.x*1.4,y:1.6*k+.6,z:f.D.z*1.4},n:Math.round(16*k),spread:1.7,size:1.,kind:1,life:2.,jitter:.9,color:[.52,.60,.67],alpha:.16,grav:.01,drag:1.1});
  act.sfx('splash',{pos:b.clone(),gain:.55+.6*k,pitch:.42});act.sfx('water_rush',{pos:b.clone(),gain:.5*k,pitch:.7});act.shake(.24*k*near);act.buzz(k>.6?[18,30,26]:10)}
 function falls(dt,t){let any=0;if(inhT<t)inh*=Math.exp(-dt*5);for(const f of F){const bs=f.n*16,W=U.fw.value;f.E*=Math.exp(-dt*1.15);f.mist.to=-.45*inh;f.mist.step(dt);
   if(inh>.02)f.live=Math.max(f.live,t+3);if(f.live<t&&f.fl===0){if(f.op<.002)continue}
   any=1;if(f.live<t){f.fl=0;f.op=0;f.qa=0;f.n?U.fC.value.w=0:U.fC.value.z=0;f.pk=0;f.push.length=0;for(let j=0;j<16;j++)W[bs+j].set(0,0,0,1);continue}f.fl=1;
   let ho=0;for(const p of f.push){const q=t-p.t;p.e=q<0?0:(1-Math.exp(-q*11))*(q<p.d?1:Math.exp(-(q-p.d)*7));if(p.e>.01){if(!p.on){p.on=1;p.hit=1;f.cm=p.cm;if(f.n)U.fL.value.w=p.as;f.sg=Math.max(f.sg,p.S);f.mist.v-=.6*p.S;act.sfx('water_rush',{pos:f.base.clone(),gain:.35+.5*p.S,pitch:1.25})}ho=Math.max(ho,p.e*p.S);if(q>p.d&&!p.off){p.off=1;f.surge=t+.5}}}
   // 바람에 밀려 물마루에서 머뭇거린 물은 바람이 그친 뒤 한꺼번에 떨어진다
   const m0=1-.45*Math.min(ho,.8)-.30*inh+(f.surge>t?1.5*Math.min(f.sg*1.5,1)*Math.sin((f.surge-t)/.5*Math.PI):0);if(f.surge<t&&ho<.01)f.sg*=Math.exp(-dt*3);
   const a=f.a;while(f.k*DT<=t){if(t-f.k*DT>3){f.k=Math.floor(t/DT)-NP;for(let i=0;i<NP;i++)a.fill(0,i*8,i*8+8)}const i=(f.k%NP+NP)%NP*8;a.fill(0,i,i+8);a[i]=f.k*DT;a[i+7]=m0+(f.ring>t?.55*Math.sin(t*38):0);f.k++}
   for(let i=0;i<NP;i++){const j=i*8,ta=t-a[j];if(ta<0||ta>2.1)continue;const y=f.p.y-4.9*ta*ta;let g=0,b=0,w=0;const lip=sm(.0,.48,ta),tw=Math.exp(-(((ta/f.T-.36)/.20)**2));for(const p of f.push)if(p.e>.004||p.hit){const r=(y-p.y)/p.r,k=Math.exp(-r*r)*lip,e=p.e*k*(.10+1.05*tw)*(1+.28*Math.sin(t*13+ta*8)+.18*Math.sin(t*23-ta*13));g+=p.g*e;b+=p.b*e;w+=p.f*e;if(p.hit){const h=k*(.5+.5*tw);a[j+6]+=p.g*.13*h;a[j+2]+=p.b*.13*h;a[j+4]+=p.f*.08*h}}   // 턱을 막 넘은 물은 아직 붙어 있어 덜 밀린다. 바람 머리가 먼저 한 번 때린다
    
    const dr=Math.exp(-dt*.7),ds=Math.exp(-dt*(.7+2.6*sm(.30,.70,ta/f.T)));a[j+2]=(a[j+2]+b*dt)*ds;a[j+1]+=a[j+2]*dt;a[j+4]=(a[j+4]+w*dt)*dr;a[j+3]+=a[j+4]*dt;const lim=-.16*f.v0*ta;if(a[j+3]<lim){a[j+3]=lim;if(a[j+4]<0){a[j+6]-=a[j+4]*.5;a[j+4]=0}}a[j+6]=(a[j+6]+g*dt)*ds;a[j+5]+=a[j+6]*dt}
   for(const p of f.push)p.hit=0;
   const get=(ta,c)=>{const u=(t-ta)/DT,i=Math.floor(u),r=u-i,A=((i%NP+NP)%NP)*8,B=(((i+1)%NP+NP)%NP)*8;return i+1>=f.k?a[A+c]:a[A+c]+(a[B+c]-a[A+c])*r};
   for(let j=0;j<16;j++){const ta=Math.min(j*.12,2);W[bs+j].set(get(ta,1),get(ta,3),get(ta,5),get(ta,7));U.fv.value[bs+j].set(get(ta,2),get(ta,4),get(ta,6),0)}
   const lx=get(f.T,1),lf=get(f.T,3),lg=get(f.T,5),mag=Math.abs(lx)*.8+lg;{const o=cl(Math.max(lg,Math.abs(lx)*.8)/.7);f.op+=(o-f.op)*(1-Math.exp(-dt*(o>f.op?14:3)))}if(f.n){{const o=lf+.55*Math.abs(lx);const l_=lx+lg*U.fL.value.w;U.fL.value.set(f.base.x+f.S.x*l_+f.D.x*o,f.base.z+f.S.z*l_+f.D.z*o,lg,U.fL.value.w)};U.fM.value.z=f.op}
   f.n?U.fC.value.y=f.cm:U.fC.value.x=f.cm;
   {const q=t<f.q0?0:t<f.q1?.35+.65*(t-f.q0)/(f.q1-f.q0):Math.exp((f.q1-t)*2.2);if(t>f.q1+3)f.qa=0;f.n?U.fC.value.w=q*f.qa:U.fC.value.z=q*f.qa}
   // 찢긴 가장자리에서 물방울이 날린다
   if(ho>.05&&t>f.nx){f.nx=t+.034;const n=Math.ceil(7*ho);for(let i=0;i<n;i++){const ta=f.T*rnd(.35,.98),g=get(ta,5),sg=rnd()<.5?-1:1;at(f,ta,t3).addScaledVector(f.D,get(ta,3)+.1+.55*(Math.abs(get(ta,1))+g)).addScaledVector(f.S,get(ta,1)+f.cm+sg*g);const vs=get(ta,2)+sg*(get(ta,6)+.8),vf=get(ta,4)+.6;spray({pos:t3,vel:{x:f.S.x*vs+f.D.x*vf,y:-5.5*ta,z:f.S.z*vs+f.D.z*vf},n:3,spread:.9,size:dsz(t3,.030),kind:2,life:.9,jitter:.22,color:wat,alpha:.6});if(i<1&&rnd()<.6)puff({pos:t3,vel:{x:f.S.x*vs*1.5+f.D.x*(1+vf*.4),y:-1.6*ta,z:f.S.z*vs*1.5+f.D.z*(1+vf*.4)},n:1,spread:.9,size:.8,kind:1,life:1.1,jitter:.7,color:[.52,.60,.67],alpha:.07,grav:.35,drag:.7})}}
   f.pk=Math.max(f.pk*Math.exp(-dt*.12),mag);if(f.pk>.22&&mag<f.pk*.42){slam(f,.35+f.pk*.62);f.pk=0;f.sg=0}}
  const soft=x=>x>0?x/(1+.30*x):x;U.fM.value.x=soft(F[1].mist.x);U.fM.value.y=soft(F[0].mist.x);U.fM.value.w=F[1].E;return any}
 for(const f of F)f.nx=0;
 // 폭포에 다가서면 물보라가 눈앞을 스친다. 폭포에서 사람 쪽으로 부는 바람에 실려 온다
 let veil=0,vn=0;function eyeSpray(t){const b=F[1].base,e=act.eye,dx=e.x-b.x,dz=e.z-b.z,d=Math.hypot(dx,dz),k=sm(9,3.5,d)*sm(34,30,e.y);if(k<.03||t<veil)return;veil=t+.05;const ux=dx/(d||1),uz=dz/(d||1),v=1.6+1.6*k,q=Math.min(d*.6,2.2);
  puff({pos:t3.set(e.x-ux*q+rnd(-1.1,1.1),e.y+rnd(-.5,.9),e.z-uz*q+rnd(-1.1,1.1)),vel:{x:ux*v,y:-.5,z:uz*v},n:Math.ceil(3*k),spread:.5,size:.0032,kind:3,life:1.,jitter:.9,color:[.60,.65,.68],alpha:.30,drag:.4});
  if(++vn%7===0)puff({pos:t3.set(e.x-ux*q*1.4+rnd(-.8,.8),e.y+rnd(-.5,.3),e.z-uz*q*1.4+rnd(-.8,.8)),vel:{x:ux*v*.8,y:.05,z:uz*v*.8},n:1,spread:.2,size:.55,kind:1,life:1.3,jitter:.3,color:[.52,.60,.67],alpha:.07*k,drag:.2})}
 // ================= 2. 돌종 =================
 // 축 O 는 가로 들보의 가운데. 가로 X 는 벼랑을 따라, Z 는 벼랑에서 걷는 이 쪽
 const O=V(171.6,36.75,-101.9),BZ=V(.31,0,.951).normalize(),BY=V(0,1,0),BX=V(0,0,0).crossVectors(BY,BZ),fr=new T.Matrix4().makeBasis(BX,BY,BZ).setPosition(O),A=1.55,B=.78,H=.95,C=.86,I=.27,GAP=.05;
 const G=[],push=function*(g,mat,part,uv){g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,q=new Float32Array(n*4);for(let i=0;i<n;i++){q[i*4]=mat;q[i*4+1]=part;if(uv&&g.attributes.uv){q[i*4+2]=g.attributes.uv.getX(i)*uv[0];q[i*4+3]=g.attributes.uv.getY(i)*uv[1]}}g.setAttribute('q',new T.BufferAttribute(q,4));for(const k of Object.keys(g.attributes))if(!/^(position|normal|q)$/.test(k))g.deleteAttribute(k);yield;yield* smooth(g,mat===2?.72:.5);G.push(g)};
 // 각이 완만한 면끼리 법선을 섞어 모서리가 닳아 보이게 한다
 function* smooth(g,c){const p=g.attributes.position.array,n=p.length/9,fn=new Float32Array(n*3),M=new Map(),o=new Float32Array(p.length),a=V(0,0,0),b=V(0,0,0);for(let i=0;i<n;i++){if(i%400===399)yield;const j=i*9;a.set(p[j+3]-p[j],p[j+4]-p[j+1],p[j+5]-p[j+2]);b.set(p[j+6]-p[j],p[j+7]-p[j+1],p[j+8]-p[j+2]);a.cross(b);fn.set([a.x,a.y,a.z],i*3);for(let k=0;k<3;k++){const h=[0,1,2].map(u=>Math.round(p[j+k*3+u]*2e3)).join();(M.get(h)||M.set(h,[]).get(h)).push(i)}}
  for(let i=0;i<n;i++){if(i%300===0)yield;const l=Math.hypot(fn[i*3],fn[i*3+1],fn[i*3+2])||1;for(let k=0;k<3;k++){const j=i*9+k*3,h=[0,1,2].map(u=>Math.round(p[j+u]*2e3)).join();a.set(0,0,0);for(const q of M.get(h)){const lq=Math.hypot(fn[q*3],fn[q*3+1],fn[q*3+2])||1;if((fn[i*3]*fn[q*3]+fn[i*3+1]*fn[q*3+1]+fn[i*3+2]*fn[q*3+2])/l/lq>c)a.add(b.set(fn[q*3],fn[q*3+1],fn[q*3+2]))}a.normalize();o.set([a.x,a.y,a.z],j)}}g.setAttribute('normal',new T.BufferAttribute(o,3))}
 const bump=(x,y,z,s)=>Math.sin(x*3.1*s+z*1.7+1)*Math.sin(y*2.7*s+x*.9)+.6*Math.sin(z*4.3*s-y*2.2*s+2.);
 function* log(p,q,r0,r1,wob=.03){const L=p.distanceTo(q),g=new T.CylinderGeometry(r1,r0,L,14,Math.max(5,Math.round(L*4)),false),a=g.attributes.position,s=rnd(0,9);for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),k=1+wob*bump(x*3,y+s,z*3,1.3)+(Math.abs(Math.abs(y)-L/2)<.01?-.10:0);a.setXYZ(i,x*k+.035*Math.sin(y*1.1+s),y+(Math.abs(Math.abs(y)-L/2)<.01?rnd(-.03,.03)*0+.05*Math.sin(Math.atan2(z,x)*2+s)*Math.sign(y):0),z*k+.03*Math.sin(y*1.4+s*2))}
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(BY,t1.copy(q).sub(p).normalize()));g.translate((p.x+q.x)/2,(p.y+q.y)/2,(p.z+q.z)/2);yield* push(g,0,0,[1,L])}
 // 꼬인 밧줄: 세 가닥이 도는 굴곡을 형상에 새긴다
 function* rope(pts,r,part,closed=false,seg=.045){const c=new T.CatmullRomCurve3(pts,closed,'catmullrom',.35),L=c.getLength(),n=Math.max(6,Math.round(L/seg)),g=new T.TubeGeometry(c,n,r,9,closed),a=g.attributes.position,N=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<a.count;i++){const k=.20*r*Math.cos(3*(u.getY(i)*6.2832)-u.getX(i)*L*34)+.10*r*Math.sin(u.getX(i)*L*5+pts[0].x*9);a.setXYZ(i,a.getX(i)+N.getX(i)*k,a.getY(i)+N.getY(i)*k,a.getZ(i)+N.getZ(i)*k)}yield* push(g,1,part,[L,1])}
 function hexa(r,d,bev,chip,hole){const s=new T.Shape(),P=[];for(let k=0;k<6;k++){const a0=k/6*6.2832,a1=(k+1)/6*6.2832,x0=Math.cos(a0),y0=Math.sin(a0),x1=Math.cos(a1),y1=Math.sin(a1);for(let i=0;i<12;i++){const u=i/12,e=Math.min(u,1-u),w=1-.055*Math.exp(-e*e*160);P.push([(x0+(x1-x0)*u)*w,(y0+(y1-y0)*u)*w])}}
  const R=r/.866-bev,ph=rnd(0,9);P.forEach(([x,y],i)=>{const a=i/P.length*6.2832,k=R*(1+chip*(.5*Math.sin(a*5+ph)+.35*Math.sin(a*11+ph*2)+.45*Math.sin(a*23+ph*3)*(Math.sin(a*2+ph)>.2?1.5:.4)));i?s.lineTo(x*k,y*k):s.moveTo(x*k,y*k)});for(const[x,y,q]of hole||[]){const h=new T.Path();h.absarc(x,y,q,0,6.2832,true);s.holes.push(h)}
  const g=new T.ExtrudeGeometry(s,{depth:d-2*bev,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:3,curveSegments:9,steps:1});g.translate(0,0,-(d-2*bev)/2);return g}
 function* boulder(x,y,z,r,sy=.7){const g=new T.IcosahedronGeometry(1,3),a=g.attributes.position,P=[];for(let k=0;k<9;k++)P.push([V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize(),rnd(.52,.82)]);const rx=rnd(.8,1.2);for(let i=0;i<a.count;i++){t1.fromBufferAttribute(a,i);for(const[n,d]of P){const e=t1.dot(n)-d;if(e>0)t1.addScaledVector(n,-e*.93)}t1.multiplyScalar(1+.02*bump(t1.x*3,t1.y*3,t1.z*3,2));a.setXYZ(i,x+t1.x*r*rx,y+t1.y*r*sy,z+t1.z*r)}yield* push(g,3,0)}
 const loc=(x,y,z)=>V(x,y,z).sub(O),w2l=v=>{const d=v.sub(O);return V(d.dot(BX),d.y,d.dot(BZ))};
 // 약 130 ms 걸려 yield 마다 쉴 수 있게 했다. 구역이 열리는 동안 core.js 가 prep 으로 먼저 돌린다
 function* build(){G.length=0;
  // 판: 주상절리 기둥을 가로로 켠 여섯모 돌. 밧줄이 지나는 구멍 둘
  const g=hexa(H,.36,.05,.010,[[-.55,B,.075],[.55,B,.075]]);g.translate(0,-A-B,0);yield* push(g,2,2);
  for(const s of[-1,1]){const x=s*.55,r=.17+.035,h=-A;yield;yield* rope([V(x,h,-.19),V(x,h,0),V(x,h,.19),V(x,h+.07,.235),V(x,h+.30,.222),V(x,h*.5,.213),V(x,-.25,r),V(x,.0,r+.005),V(x,r*.72,r*.72),V(x,r+.01,0),V(x,r*.72,-r*.72),V(x,0,-r-.005),V(x,-.25,-r),V(x,h*.5,-.213),V(x,h+.30,-.222),V(x,h+.07,-.235)],.036,1,true);
   // 들보에 더 감은 바퀴
   for(let k=0;k<3;k++){const P=[],xx=x+s*(.085+k*.078);for(let i=0;i<14;i++){const a=i/14*6.2832;P.push(V(xx+.012*Math.sin(a+k),Math.cos(a)*(r+.004),Math.sin(a)*(r+.004)))}yield;yield* rope(P,.034,0,true,.05)}
   yield;yield* rope([V(x+s*.29,-.10,.19),V(x+s*.31,-.34,.225),V(x+s*.29,-.58,.215),V(x+s*.315,-.80,.23)],.024,0)}
  // 들보: 벼랑에 박은 통나무 둘 위에 가로 들보를 얹고 버팀목을 댄다
  yield;yield* log(V(-2.05,0,0),V(2.05,.03,0),.175,.16);
  for(const s of[-1,1]){const x=s*1.52;yield;yield* log(V(x,-.02,-3.7),V(x+.04*s,-.345,.62),.19,.165);yield;yield* log(V(x+.02,-4.02,-4.3),V(x,-.52,-.62),.125,.115);
   for(let k=0;k<3;k++){const P=[],kk=(k-1)*.075;for(let i=0;i<18;i++){const a=i/18*6.2832,c=Math.cos(a),q=Math.sin(a);P.push(V(x+c*.215+(k%2?1:-1)*q*.05,-.165+q*.385,kk+c*(k%2?.13:-.13)))}yield;yield* rope(P,.032,0,true,.055)}}
  // 부딪히는 돌: 판 뒤에 선 기둥. 맞은 자리가 닳아 희다
  const c=hexa(.30,3.2,.05,.012);c.rotateX(-Math.PI/2);c.rotateY(.5236);c.translate(0,-A-C+.22-1.6,-.18-GAP-.30);yield* push(c,4,0);
  for(const[x,y,r]of[[-.62,-.75,.30],[.55,-.92,.36],[.15,-1.05,.24],[-.95,-.35,.2]]){const z=ground(x,y);yield;yield* boulder(x,z+r*.2,y,r)}
  const n=G.reduce((s,g)=>s+g.attributes.position.count,0),out=new T.BufferGeometry();for(const[k,w]of[['position',3],['normal',3],['q',4]]){const a=new Float32Array(n*w);let o=0;for(const g of G){a.set(g.attributes[k].array,o);o+=g.attributes[k].array.length}out.setAttribute(k,new T.BufferAttribute(a,w))}out.boundingSphere=new T.Sphere(V(0,-2,-1),4.6);return out}
 // 종 자리의 땅(terrain.py 에서 잰 값). x, z 는 종 좌표
 const ground=(x,z)=>32.15-O.y-.27*x+.05*(-z);
 const LIT=`uniform vec3 hs;   // 자리의 하늘빛: 구운 정점에서 잰 값(위, 벼랑에서 바깥, 벼랑 쪽, 아래)
vec3 amb(vec3 n){vec3 o=mix(vec3(.030,.033,.034),vec3(.080,.104,.155),smoothstep(-.6,.8,dot(n,vec3(.31,0.,.951))));return mix(mix(o,vec3(.058,.060,.045),max(-n.y,0.)),vec3(.105,.155,.270),max(n.y,0.));}`;
 const bellMat=fx=>new T.ShaderMaterial({uniforms:{...fx.uniforms,th:{value:new T.Vector3()},vb:{value:new T.Vector2()},gl:{value:new T.Vector2()},hs:{value:V(0,0,0)}},vertexShader:`attribute vec4 q;varying vec3 P,N,L,Nl;varying vec4 q_;uniform vec3 th;uniform vec2 vb;
vec3 ry(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x*c+v.z*s,v.y,v.z*c-v.x*s);}
vec3 rx(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x,v.y*c+v.z*s,v.z*c-v.y*s);}
void main(){vec3 p=position,n=normal;L=p;Nl=n;q_=q;vec3 h=vec3(0.,-${A},0.);if(q.y>1.5){p=rx(h,th.x)+rx(ry(p-h,th.z),th.y);n=rx(ry(n,th.z),th.y);}
 else if(q.y>.5){float u=clamp(-p.y/${A},0.,1.),S=sign(p.x);p=ry(p,th.z*u);n=ry(n,th.z*u);float w_=sin(u*3.1416),w2=sin(u*6.2832);p.xz+=vb.x*(w_*vec2(S*sin(vb.y),.8*cos(vb.y*1.13+S))+w2*.5*vec2(cos(vb.y*2.03+S),sin(vb.y*1.9)));p=rx(p,th.x);n=rx(n,th.x);}
 P=(modelMatrix*vec4(p,1.)).xyz;N=mat3(modelMatrix)*n;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
 fragmentShader:fx.glsl.COM+fx.glsl.TRI+LIT+`varying vec3 P,N,L,Nl;varying vec4 q_;uniform vec2 gl;uniform sampler2D rn,sn,wn;
float wave(vec2 p){float d=9.;for(int k=-1;k<=1;k++){float y=p.y-float(k)*.175-.042*sin(p.x*21.+float(k)*.6);d=min(d,max(abs(y)/(1.+.35*abs(cos(p.x*21.)))-.0125,abs(p.x)-.40));}return d;}
void main(){vec3 n=normalize(N),nl=normalize(Nl),V=normalize(cameraPosition-P);float dist=distance(cameraPosition,P),cav=1.,h,h2,h3,wet=0.,moss=0.,mt=q_.x;vec3 a,b,em=vec3(0.),w=pow(abs(nl),vec3(5.));w/=w.x+w.y+w.z;mat3 M=mat3(vec3(${BX.x},0.,${BX.z}),vec3(0.,1.,0.),vec3(${BZ.x},0.,${BZ.z}));   // 무늬는 물체에 붙어 함께 움직인다
 if(mt<.5){vec2 T=vec2(q_.w,q_.z);vec3 g1=texture2D(sn,vec2(T.x*.30,T.y*1.7)).xyz,g2=texture2D(rn,vec2(T.x*.7,T.y*5.)+.3).xyz,g3=texture2D(sn,vec2(T.x*1.1,T.y*9.)+.6).xyz;h3=texture2D(rn,P.xz*.23+P.y*.11).z;float gr=clamp(g1.z*.62+g2.z*.5-.06,0.,1.);a=mix(vec3(.050,.040,.031),vec3(.225,.195,.158),gr);a=mix(a,vec3(.30,.29,.265),smoothstep(.40,.70,h3)*.5*smoothstep(-.2,.7,n.y));float ck=smoothstep(.30,.14,g3.z*.7+g2.z*.3);a*=mix(.30,1.,smoothstep(.20,.42,g2.z))*(1.-.6*ck);cav=mix(.5,1.05,g2.z);
  vec3 e_=normalize(cross(n,abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.)));b=normalize(n+(e_*(g1.x-.5)+cross(n,e_)*(g1.y-.5))*.7+(e_*(g2.x-.5)+cross(n,e_)*(g2.y-.5))*.6);moss=.62*smoothstep(-2.4,-3.4,L.z)+.34;h=g1.z;h2=g2.z;}
 else if(mt<1.5){float u=q_.z*34.,v=q_.w*18.85;float s=cos(v-u),f1=texture2D(wn,vec2(q_.z*5.+q_.w*1.2,q_.w*2.4-q_.z*3.)).b;a=mix(vec3(.052,.042,.028),vec3(.255,.205,.135),smoothstep(-.9,.9,s)*(.45+.8*f1));h3=texture2D(rn,P.xy*.5).z;a=mix(a,vec3(.085,.090,.050),smoothstep(.5,.75,h3)*.55);b=normalize(n+vec3(0.,sin(v-u)*.35,0.)+(f1-.5)*.5);cav=mix(.45,1.1,smoothstep(-1.,.6,s));h=f1;h2=f1;moss=.1;}
 else{vec3 S_=mt<2.5?L*.9+vec3(3.1,0.,1.7):L*.9+mt*2.3;vec3 d=triN(rn,S_*vec3(.75,.55,.75),w,h),d2=triN(sn,S_*1.25+3.,w,h2),d3=triN(rn,S_*.21+1.7,w,h3),d5;float h5;d5=triN(sn,S_*4.3,w,h5);float nr=smoothstep(12.,2.5,dist);b=nl+d*.62+d2*.46+d3*.3+d5*.75*nr;
  a=mix(vec3(.060,.064,.067),vec3(.155,.152,.142),clamp(h*.55+h2*.35+.1,0.,1.));a=mix(a,vec3(.175,.125,.080),smoothstep(.56,.80,h3*.8+h2*.2)*.35);float li=smoothstep(.60,.72,texture2D(sn,S_.xy*1.1+S_.zy*.4).z*.62+h3*.45)*smoothstep(-.2,.6,nl.y+.35);a=mix(a,vec3(.30,.31,.25),li*.45);a*=mix(1.,.66+.64*h5,nr);cav=mix(.72,1.1,h2);moss=.40*smoothstep(.1,.9,nl.y)+.10;
  if(mt<2.5){vec2 p=L.xy+vec2(0.,${A+B});float face=smoothstep(.8,.97,abs(nl.z));
   // 물이 흘러내린 자국과 닳은 가운데
   float sk=texture2D(wn,vec2(L.x*.55+.2,L.y*.05)).b;a*=mix(1.12,.62,smoothstep(.45,.68,sk)*face);float r=length(p*vec2(1.,1.15));float wr=smoothstep(.62,.18,r+(h2-.5)*.25)*face;a=mix(a,vec3(.170,.172,.166)*(.72+.5*h5),wr*.6);b=mix(b,nl+d2*.22+d5*.2*nr,wr*.7);
   float ed=smoothstep(.80,.93,max(abs(p.y),abs(p.y)*.5+abs(p.x)*.866));a=mix(a,vec3(.205,.200,.185)*(.6+.7*h5),ed*smoothstep(.42,.62,h2)*.55);
   for(int i=0;i<2;i++){float q=length(p-vec2(i==0?-.55:.55,${B}));a*=mix(1.,.45,smoothstep(.17,.08,q)*face);}
   // 석공 표식: 물결 셋. 새긴 골은 어둡고, 울릴 때 가운데에서 바깥으로 호박빛이 번진다
   if(face>.01){float e=.004,d0=wave(p),gv=smoothstep(.006,-.004,d0)*face;vec2 gd=vec2(wave(p+vec2(e,0.))-d0,wave(p+vec2(0.,e))-d0)/e;float lip=smoothstep(.016,.0,d0)*smoothstep(-.012,-.002,d0)*face;b-=vec3(gd,0.)*lip*1.1;a*=1.-.62*gv;cav*=1.-.45*gv;float rr=length(p),in_=smoothstep(gl.y,gl.y-.16,rr);em=vec3(1.,.56,.22)*in_*gl.x*(gv*(.55+.9*h5)*1.0+.13*exp(-max(d0,0.)*26.)*face);}}
  else if(mt>3.5){float k=exp(-pow2(L.y+${A+C})*22.)*smoothstep(.3,.9,nl.z);a=mix(a,vec3(.30,.295,.275)*(.6+.7*h5),k*.8);b=mix(b,nl,k*.5);moss*=1.-k;}
  moss+=smoothstep(-3.5,-4.5,L.y)*.4*step(2.5,mt);b=normalize(M*vec3(b)+(n-M*nl));}
 float up=smoothstep(-.15,.75,b.y),fz=texture2D(sn,(abs(n.y)>.5?P.xz:P.xy)*3.1).z,mm=smoothstep(.50,.72,moss*(.55+.75*up)+(h-.5)*.55+.06);vec3 mc=mix(vec3(.024,.040,.010),vec3(.112,.140,.034),clamp(fz*1.2-.18,0.,1.));a=mix(a,mc,mm*.9);
 float fc=dot(n,sd),vis=fc>-.02?sunv(P,n):0.,nd=max(dot(b,sd),0.)*smoothstep(-.02,.12,fc);vec3 S=scol*vis;
 // 들보와 판이 서로 가리는 하늘빛
 float ao=mt<2.5?1.:mix(.45,1.,smoothstep(0.,1.3,L.y-(${(32.15-O.y).toFixed(2)})));if(mt>3.5)ao*=mix(.45,1.,smoothstep(.10,.9,abs(L.y+${A+B})-.6));vec3 c=a*(S*nd*mix(1.,cav,.35)+amb(b)*1.25*cav*ao);
 vec3 R=reflect(-V,b);float F=.03+.97*pow(max(1.-max(dot(V,b),0.),0.),5.);c+=skyc(normalize(vec3(R.x,abs(R.y)*.9+.05,R.z)))*min(F,.45)*.07*ao;vec3 hv=normalize(V+sd);c+=S*pow(max(dot(b,hv),0.),22.)*30.*.0060*.35*smoothstep(0.,.1,fc);
 if(lN>0)c+=life(P)*(.012+a*.9);gl_FragColor=vec4(clamp(air(min(c,vec3(9.)),P)+em,0.,9.),1.);}`.replace('void main(){vec3 n=','float pow2(float x){return x*x;}\nvoid main(){vec3 n=')});
 let geo=null,dgeo=null,bell=null,dust=null,sg=null,stones=null,cg=null,crowns=null,grp=null;const th=[0,0],om=[0,0],SC=V(0,0,0);let drag=0,shove=0,ring=0,lastHit=-9,idle=0,ember=0,emr=0,firstRing=false;
 const slabC=()=>SC.set(0,-A*Math.cos(th[0])-B*Math.cos(th[1]),A*Math.sin(th[0])+B*Math.sin(th[1])).applyMatrix4(fr);slabC();
 // 두 마디 진자. f = 판의 무게중심을 미는 가속도(걷는 이 쪽이 +)
 function swing(dt){const n=Math.max(1,Math.ceil(dt/.004)),h=dt/n;let hit_=0;for(let k=0;k<n;k++){const d=th[0]-th[1],c=Math.cos(d),s=Math.sin(d),f=shove,m11=A*A,m12=A*B*c,m22=B*B+I,r1=-A*B*s*om[1]*om[1]-9.8*A*Math.sin(th[0])+f*A*Math.cos(th[0])-drag*A*A*om[0]-.05*om[0],r2=A*B*s*om[0]*om[0]-9.8*B*Math.sin(th[1])+f*B*Math.cos(th[1])-.16*(om[1]-om[0])-drag*.4*om[1],D=m11*m22-m12*m12;
   om[0]+=(m22*r1-m12*r2)/D*h;om[1]+=(m11*r2-m12*r1)/D*h;th[0]+=om[0]*h;th[1]+=om[1]*h;
   const x=A*Math.sin(th[0])+C*Math.sin(th[1]),j1=A*Math.cos(th[0]),j2=C*Math.cos(th[1]),v=j1*om[0]+j2*om[1];
   if(x<-GAP){if(v<0){const i1=(m22*j1-m12*j2)/D,i2=(m11*j2-m12*j1)/D,e=v<-.12?.62:0,J=-(1+e)*v/(j1*i1+j2*i2);om[0]+=i1*J;om[1]+=i2*J;hit_=Math.max(hit_,-v)}const p=(-GAP-x)/(j1*j1+j2*j2);th[0]+=j1*p*.5;th[1]+=j2*p*.5}}return hit_}
 const cSnd=18;   // 눈에 보이는 파면의 빠르기(m/s). 실제 소리보다 느려야 번지는 것이 보인다
 function strike(v,quiet){const k=cl(v/2.45,0,1.1),t=act.t,p=slabC().clone();if(k<.03)return;const d=p.distanceTo(act.eye),near=1/(1+d*d/400);act.sfx('bell',{pos:p,gain:.12+.95*k*k+.1*k,pitch:1});if(k>.12)act.sfx('stone_thud',{pos:p,gain:.5*k,pitch:.8});ring=Math.max(ring,k);lastHit=t;
  if(!quiet)act.shake(.25*k*near);if(k>.5){act.kick(.012*k*near);act.fov(3.2*k*near);act.buzz([12,30,20])}
  // 판과 기둥이 맞닿은 자리에서 돌가루
  const c=t3.set(0,-A-C+.05,-.18).applyMatrix4(fr);puff({pos:c,vel:{x:BZ.x*.3,y:.35,z:BZ.z*.3},n:Math.round(6+20*k),spread:.75*k+.15,size:.09,kind:1,life:1.7,color:[.36,.33,.28],alpha:.35*k+.1,jitter:.16});puff({pos:c,vel:{x:0,y:.5,z:0},n:Math.round(16*k),spread:1.1*k,size:.011,kind:4,life:.9,color:[.13,.125,.115],alpha:1,grav:1,drag:.2,jitter:.12});
  // 판의 둘레를 따라 돌가루가 떨려 나와 아래로 흘러내린다
  if(k>.12)for(let i=0;i<30;i++){const a=(i+rnd())/30*6.283,q=rnd(.80,.97),x=Math.cos(a)*q,y=Math.sin(a)*q*.97,o=c.set(x,-A-B+y,.20).applyMatrix4(fr).add(t2.copy(p).sub(V(0,-A-B,0).applyMatrix4(fr)));puff({pos:o,vel:{x:BX.x*x*.45+BZ.x*.40,y:y*.25-.15,z:BX.z*x*.45+BZ.z*.40},n:Math.round(1+4*k),spread:.34,size:.045+.05*k*rnd(),kind:1,life:1.5,color:[.60,.54,.45],alpha:.27*k+.04,jitter:.12,grav:.16,drag:2.6});puff({pos:o,vel:{x:BZ.x*.5,y:.2,z:BZ.z*.5},n:Math.round(4*k),spread:.45,size:.0095,kind:4,life:1.,color:[.34,.32,.28],alpha:1,grav:1,drag:.2,jitter:.08})}
  if(k>.5)for(let j=1;j<9;j++)act.after(j*.13,()=>{for(const x of[-1.5,-.75,.1,.8,1.55])if(rnd()<.6)puff({pos:t3.set(x+rnd(-.2,.2),-.15,.05).applyMatrix4(fr),vel:{x:0,y:-.4,z:0},n:2,spread:.10,size:.045,kind:1,life:1.3,color:[.60,.53,.43],alpha:.42*k*(1-j*.09),jitter:.05,grav:.10,drag:1.6})});
  for(const s of[-1,1])puff({pos:c.set(s*.55,-.12,0).applyMatrix4(fr),n:Math.round(8*k),spread:.12,size:.05,kind:1,life:1.5,color:[.30,.26,.20],alpha:.3,grav:.06,jitter:.10});
  ember=Math.max(ember,1.7*k);emr=Math.min(emr,.05);
  act.emit('bell',{pos:p,s:k});if(k<.3)return;
  if(dust&&(k>.6||t-dust.material.uniforms.tb.value.x>5)){dust.material.uniforms.tb.value.set(t,k);dust.visible=true;U.bL.value[1].w=t;wv=k}
  act.wind(t3.copy(p).setY(p.y-1.6),null,.78*k);   // 풀과 고사리가 파면을 따라 잠깐 눕는다
  // 파면이 가까운 벼랑 틈을 지날 때 잔돌과 물방울이 떨어진다
  let m=0;for(const q of DQ){const e=t1.copy(q).distanceTo(act.eye);if(e<26&&m<14&&rnd()<.6){m++;act.after(p.distanceTo(q)/cSnd+rnd(0,.12),()=>{puff({pos:q,vel:{x:0,y:-.2,z:0},n:6,spread:.35,size:.018,kind:4,life:1.6,color:[.11,.108,.10],alpha:1,grav:1,drag:.25,jitter:.16});puff({pos:q,n:5,spread:.22,size:.016,kind:2,life:1.5,color:wat,alpha:.8,drag:.2,jitter:.25})})}}
  // 못과 폭포가 답한다
  for(const[x,z,a]of[[188,-76.5,.5],[184.5,-76.4,.45],[180,-77.5,.6],[177.5,-74.5,.6],[192.5,-75.2,.5]])act.after(Math.hypot(p.x-x,p.z-z)/cSnd,()=>act.drop(x,z,a*k));for(const f of F){const dl=p.distanceTo(f.p)/cSnd;act.after(dl,()=>{f.ring=act.t+.55*k;f.live=Math.max(f.live,act.t+3.2);f.mist.v+=.9*k})}}
 // ----- 먼지 줄기: 벼랑의 기둥 턱에서 떨어지는 가는 흙먼지. 자리는 모형에서 골랐다(x,y,z,트인 높이 / 10 cm)
 const DQ=[],DH=[];{const s='64dd251764dk1n0s5gdj1x0x5ndj2d106edj2i1m52d61s0o6mdj1k0p6xdc2d1m51dc280x5edd2r1n72db1t1852d72n1i5ydv2k1l77db1f0q4od42f115tdj371s6pdl301t5ndt2z0m79da2o1y4gcx230p6cdr360o55de361u4ud2341q7kdd1q197ldd251o74dk322f7mdd190s6pdk3h2r5ldr3i156cdr3k1042cs2e0z51dc3m2h4gd5371v7hdd3c2u7vdg2r2d4od33l277xdt1x1h5adl3u0o5wdt3y0r7xdt180s3ycq2z1i6pdr3y0s6bdr431m7wdt312m4zdd420x7adl3x0n4nd4412n3jcj2d0r5mdt4a1x41d03p1l5adm4d183ick2y1c6tdt4d0w8fdt2q2f8kdq1i1983dm3l328fdt130t8mdr241t7tdm3y3j3hcu391j7adl4d135zds4m1e38cc2p0z8fdu392y40d0472382e33u3f4ydb4t1o37cb371g6jdu4t1n3dcl3l1y8te22d0n73ds4r3w5idr4x0y8fdu3s3h45d74l1f8te2311b7vdt4j0y93e11k173ecm431h56dj551z93e1130r6tds551o2uc3361998e2271b86dz4d0w2zcc3p0v8te23n1x98e12o1s6ee0590v4jdc55139edv1n0q7pdy4v0n3sct4t1p44d7501s37cd4b2k97e13a2d60e35f0t7ued4s2f9ldn150x6zeh560t7kek4x149mdt2n1h9odu250z38co4m0p8gdz4p0q9tdl1i1h2hc43j198xec430v5le15o0r44d75g284wde5q0p3jcq531y5bdt5s1s9sdl0r0q26bt2v0oa1dm1w0z9tdt341m9ie23n108nem4h172ica460m2zcf4w214hd75w3ga6df1j1la3dt2m0qa4dc0y102jca4k114tdd65303od15q0t58dv660s21c23u0s54ea620qaadc0l0o1rbs3411abds3115ajd81k19a3e33i214hd76b3wamdd2d0s1ibs2r0p25c14h1m2yce5h2n36cp5q0u4wdm6g3waod4161b4jdp6e1n2c9q2r0o3yd26c2r2ecb570m1kbr3y1w1sby4k1g3ecy690v18bl351123c25328b1d62f0v1bbp3k1hb2cx1k1p13bl2r0mb0cx0q0v41d86p3330cm691d2ecb5t183bcp6j3w1abx4a0rbccs2h2o209a2t0r23c15k2ibbdk2j1f1uby5c2abhcp1w232kcd672obbcs0g0m0xbi3q1k228x2q0zbjcq11183gd46y0p1s9a3c0t1abw4z1fbod02126bqcp1m1nbodj2c0v1wc15x0ubtcp2f2e0tbi4a241nbq5q3e2vcn6x171cbw5h3f0ib43g1926ca6h0n1o8s3415byco17160ubg4r2l0jb53x1q0cay310t1t8i2t1011bx590o2ecb6t273w711o0m1tby6c3a33d47b2cc6cz22281eby5z2gc5cn0q0x2pcl7b0w0wbi5h11ccco1l191pc76l3w12bt5z1e0gax4m2ec9cd0f0m14c7663w1f8b370s2jcy7g1e26ca761cckcb0x0p0gaw562y2dch7l0r0vbg623w1kc77011crcg1l0o0kb55n3g11bx6h1w128c3j0q157s320u13c06y2dd3cg11101pc77t3w0z7g2r0s685k0c0w0r80430m0aaz6b1e0u7p3n0w0lbf6w0t0qbp750r0kaz6t3w0xbx7g180p7e3a0r0h7r3s0u0jb87a190k782u0q564y1w0q644z0s0m5p4s1u120s6u33120f7g470q5s4r1g0o0sc7850n0f713h15624l1t140e743v1k0c6w2u0r1m5u2v0y6l4o0g10dwaz0a0o0r6h300w215k2m0t0cbw7w3w16632q0q1m5v3g1i186137170d754i1t0bca831j14633l1le2al0n136f4c1t1f674b1f0oe0a70p150e6p430we9ar131g1s5j3r151t5e390m0k6c3l1i1d5s3v0qe8ab1g0s324o2m0y24532i0n5v441s0o6k46160s0q6b481n2t4s30191m5m451j175z4j1e2t4s3f1o2g4t2f0m24512w11284w1y1n2f4v361k6v460g0t314q3u26e6a00d0tea9y0y0o23503n1r0i6d4o0n6e3w1h0t1e5m4l151x554226e79l0k0w79420f0p0w624v0x3h4e3x273a4b311bej9w1m0p3a4b3h1r1w594u1b1g5l511l2m4l3v0p2c4n3j1j344g472ie8920s173c422n0ueg9a1a0s2s4l4m0r6g3l1x100d68531y3h4e4w363l464a2heo9j1t0u364c4l2v1z4u4p0z1y4p4b3wef8t131b0u5o550v344h573iel911q0yea8k0o182m4k521v3j3v3w20274j4s0rf19s220u1y4c3z1v3i3l33163h43573e6a351w0p3j3w4r2wek8e1b0w2a4k5d1a1u4n52113i3l3l1o3k3g2j0mee870f11et8h230sen8a0r1c2g4h5u1r2m485h2if492220v33445n1221434k1q3l3d3y213p383g1i2v49600tes821v11eo7v14143h3l53363q384a2cel7i0w1jej7k0c0y3l3a4q2t3l2v31122y3y6b0n21445y343l395b3des7a1d203q2q3f1g3p2m2s0t2f446l0o1d3j3r0y333n690o3q2q4325ev73232q1n3u5k0qet740f121a425o0x1d3j4a1e3u2i3r1s3q2s4v2w3z2a2l0m3l2z5j0s3d39640t2w3n6n2h1d3h4r1df5721q0o3w2g4f2gf36v121p422434141e3v671e1d3i5d2b42253l1m4g1x2u0y432448293l2k5n0r4a244m2o3e2z6j0n1d3h5z2mf96p0l0p4o1s3e1jfi6v1x0p4g1v3z254u1n2y164t1m2d0m3w254z2pff6m190ofe6i1n121d3i6k3j4g1x4x312t2x6n0x571f2f0sfa690r1e4k1p4h2n3v255l0y4g1x5f3j4y1g3m1w4t1i432d581c301d5j172o18571f482k5c1b3n20ey5e0u1cft6g1p1b5k15371q4y1g4o2yf65n0o17ff5u1b0q481u5s0vex5c0b0w4u1j533d5p11260pfk5w1o12fk5w0l193z1x6b0p5u0w2k1c620w2z1t5q0y3f26f6551i1keo4p0i0y4l1j5v0r6c0s1q0v5q0y3y2pep4i1e10ey4s110t6d0q281ef64x1w0o4z1d5v1n5i0x4a1e5u0x4g384q195g345713530tek451l2b4m1k6f1bej450x1oed3y181z5i0x4t1xef430e15fo5c1w1het4b210n670o3m0ndy3l0b116h0i2n1r57135p1f5m0w582b6l0g1k0o6x0g1t176b0h3319780h1f0x700i392pel3v1z1n6u0f2f1r7b0g2r2e680k4a1c7q0i0v0pef3l1g267y0h17145m0w5s2wef3l111r7m0f34285811680z8o0k151b680l4v31610o581lfa4c260n8q0l0m0t7m0c2e1i7m0b1x118o0h2c2ham13272uam132o3b8o0h1w216j0b3r267n0f3v3nef3h0k1aam143g3w7w0b2p1aas13111j6w0d490s8l0e2y32b214242tas130g0yb2141d228c0c0l0oei3c2912970g2a0sb2142w3k6n0c4p18970i3f19730e4v1e940j3u0q8a0b3g2vb1143b3w9h0g1j1tee34161q9i0g2o1r7k0c4p0te12u0p1df03m2c0oea2x1x1f6i0b541m9i0d1x23am0w3y0v5s0k640w650d5k0pee320k149i0d0z15',n=k=>parseInt(s.substr(k,2),36)/10;for(let i=0;i<s.length;i+=8){DQ.push(V(150+n(i),29+n(i+4),-(56+n(i+2))));DH.push(n(i+6))}}
 const dustMat=fx=>new T.ShaderMaterial({uniforms:{...fx.uniforms,tb:{value:new T.Vector2(-99,0)},bo:{value:SC.clone()}},transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:`attribute vec4 iP;varying vec2 T;varying vec3 P;varying vec4 A;varying float Wd;uniform vec2 tb;uniform vec3 bo;uniform float time;
float fall(float t){return t<=0.?0.:2.9*(t-(1.-exp(-2.6*t))/2.6);}
void main(){float s=fract(sin(iP.x*12.7+iP.z*7.3)*437.5),s2=fract(s*17.3),d=distance(iP.xyz,bo),k=tb.y*(1.15-d*.012)*(.35+.9*s),t=time-tb.x-d/${cSnd.toFixed(1)}-.12*s2;T=position.xy;A=vec4(0.);if(t<0.||t>7.||k<.34){gl_Position=vec4(2.,2.,2.,1.);return;}
 float em=.9+1.5*s2,head=fall(t),tail=fall(t-em)*.92,H=iP.w-.3;float y=mix(tail-.10,head+.22*smoothstep(0.,.25,t),.5-.5*position.y);float wd=(.16+.14*s+.20*sqrt(max(y,0.))+.05*t)*(1.+.8*s2);Wd=wd;vec3 c=iP.xyz-vec3(0.,y,0.);vec3 r=normalize(vec3(cameraPosition.z-c.z,0.,c.x-cameraPosition.x));c+=vec3(.06,0.,.10)*y*.6;P=c+r*position.x*wd;c+=vec3(.31,0.,.95)*(.55+.5*s2)*(1.-exp(-t*3.2))*smoothstep(1.4,0.,y);P=c+r*position.x*wd*(1.+.6*exp(-t*1.6));A=vec4(k*(1.+.6*exp(-t*2.4))*smoothstep(0.,.08,t)*smoothstep(7.,2.2,t),y,s,smoothstep(H,H-1.2,y));gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
 fragmentShader:fx.glsl.COM+`varying vec2 T;varying vec3 P;varying vec4 A;varying float Wd;uniform sampler2D wn;void main(){float cx=T.x*1.25+.30*sin(A.y*1.3+A.z*20.+time*.5)*smoothstep(0.,2.,A.y),e=max(1.-T.x*T.x,0.);float n=textureLod(wn,vec2(T.x*Wd*.16+A.z*7.,A.y*.09-time*.10),4.).b,n2=textureLod(wn,vec2(T.x*Wd*.5+A.z*3.,A.y*.21-time*.26),3.).b;
 float a=(exp(-cx*cx*3.4)*.8+.35*exp(-cx*cx*30.)*smoothstep(3.5,.3,A.y))*e*(.25+1.1*smoothstep(.36,.64,n*.6+n2*.4))*smoothstep(-1.,-.1,T.y)*smoothstep(1.,.45,T.y)*A.x*A.w;if(a<.004)discard;vec3 c=vec3(.50,.455,.38)*(vec3(.10,.125,.18)*1.7+scol*sun1(P)*(.40+.40*pow(max(dot(normalize(P-cameraPosition),sd),0.),3.)));gl_FragColor=vec4(max(air(c,P),0.),min(a*.85,.52));}`});
 // ================= 3. 물수제비 =================
 // 못과 개울의 높이 그림(25 cm 칸, 물 위로 20 cm 단위, 0 = 물). 모형에서 잰 값을 값·길이로 줄여 적었다. x 172~206, 남 69~83
 // 높이 그림 HM 은 이 파일 맨 아래에 있다(fall.js 가 못의 흐름을 풀 때도 쓴다)
 const inW=(x,y)=>hAt(x,y)===0||x>195.2&&x<199.8&&Math.abs(y-75.1)<1.9,wy=x=>x<180.5?25.7:x<184.5?25.7-(x-180.5)*.0375:25.5-(x-184.5)*.0185;
 const PILE=[[188.35,78.95,26.52],[194.42,76.32,27.34],[192.6,71.85,26.25]],ST=[];for(let k=0;k<3;k++){let y=PILE[k][2]+.02;for(let i=0;i<4;i++){const r=.150-.021*i+rnd(-.008,.008),h=.027-.002*i+.004*rnd();y+=h;ST.push({k,r,h,home:V(PILE[k][0]+rnd(-.018,.018),y,-PILE[k][1]+rnd(-.018,.018)),p:V(0,0,0),q:new T.Quaternion(),hq:new T.Quaternion().setFromEuler(new T.Euler(rnd(-.05,.05),rnd(0,6),rnd(-.05,.05))),v:V(0,0,0),s:0,t0:0,sp:0});y+=h}}
 for(const s of ST){s.p.copy(s.home);s.q.copy(s.hq)}
 /*FLY*/
 // 나는 돌 하나. 물에 비스듬히 닿으면 잠긴 넓이만큼 떠받는 힘과 끄는 힘을 받는다. y 는 물 위 높이, e 는 튀어 오를 때 남는 힘, f 는 끌림. 겨눌 때와 날 때 똑같이 푼다
 const HF=.0012,Mk=500/.6;
 const fh=b=>b.y>.06?HF*5:HF;
 function flyStep(b){const h=fh(b),vh=b.v,g=hAt(b.x,b.z);let ax=0,ay=-9.8;if(b.y<0&&g<.05){const S=Math.min(.124*-b.y/b.st,.0121),k=Mk*(vh*vh+b.u*b.u)*S;if(vh>.4){ay+=k*(b.ct-b.st)*(b.u>0?b.e:1);ax=-k*(b.st+b.ct)*b.f}if(!b.w){b.w=1;b.n++;b.hit=vh}}else if(b.y>.004)b.w=0;
  b.v=Math.max(vh+ax*h,.05);b.u+=ay*h;b.x+=b.dx*b.v*h;b.z+=b.dz*b.v*h;b.y+=b.u*h;b.L+=b.v*h;b.t+=h;
  if(g<.05&&(b.y<-.075||b.v<.5&&b.y<.01))return 1;if((b.n||b.L>1.3)&&b.y<g-.06&&g>.05||b.y<-.075||b.t>4)return 2;return 0}
 const body=(o,a,v,e,f)=>({x:o.x,z:-o.z,y:o.y-wy(o.x),dx:Math.sin(a),dz:Math.cos(a),v,u:-1.7,e,f,st:Math.sin(.25),ct:Math.cos(.25),n:0,w:0,L:0,t:0,hit:0});
 // 겨눔: 보는 쪽 둘레로 각과 힘과 손목(e, f)을 조금씩 달리해 미리 던져 보고, 세 번 넘게 튀고 화면 안에서 물에 가라앉는 것을 고른다
 const TRY=[];for(let i=0;i<=14;i++)for(const g of i?[-1,1]:[1])for(const[v,e,f]of[[10.4,.50,.17],[9.2,.34,.19],[7.6,.42,.15],[6.4,.34,.12],[5.2,.42,.10],[4.4,.50,.08],[7,.28,.06],[5.4,.26,.03]])TRY.push([g*i*.085,v,e,f]);
 function tryOne(o,a0,c,lim,far){const b=body(o,a0+c[0],c[1],c[2],c[3]);let r=0,l1=0;while(!r){const n=b.n;r=flyStep(b);if(b.n>n&&n===0)l1=b.L}const da=Math.abs(c[0]);return(b.n>=3?7:b.n*1.6)+Math.min(b.n,5)*.35+(r===1?2.4:-1)+Math.min(b.L-l1,7)*.22-da*2.2-Math.max(0,da-lim)*22-Math.max(0,b.L-far)*1.4}
 // 던질 만한 물이 화면 안에 있는가
 const open_=(x,y,a0)=>{for(const d of[0,-.22,.22,-.44,.44]){const s=Math.sin(a0+d),c=Math.cos(a0+d);let L=0,m=0;for(let q=1.2;q<7;q+=.25){L=hAt(x+s*q,y+c*q)===0?L+.25:0;m=Math.max(m,L)}if(m>=3.2)return true}return false};
 /*END*/
 const top=k=>{for(let i=3;i>=0;i--)if(ST[k*4+i].s===0)return ST[k*4+i];return null};
 // 손: 화면 오른쪽 아래. 집을 때는 눈앞으로 들고, 던질 때는 옆으로 뺐다가 낮게 휘두른다
 const fwd=V(0,0,0),rgt=V(0,0,0),hand=(o,f,r,l)=>{fwd.set(act.dir.x,0,act.dir.z).normalize();rgt.set(-fwd.z,0,fwd.x);return o.copy(act.eye).addScaledVector(fwd,f).addScaledVector(rgt,r).setY(act.eye.y-l+Math.min(act.dir.y,0)*f*.45)};
 const cn=[[0,false],[0,false],[0,false]];PILE.forEach((_,k)=>act.target({id:'skip'+(k+1),zone:'gorge',r:2.9,label:'Skip a stone',pos:()=>{const s=top(k);return s?s.p:null},can:()=>{if(dead||!top(k)||act.eye.distanceToSquared(ST[k*4].home)>9.6)return false;if(act.t>cn[k][0]){cn[k][0]=act.t+.2;cn[k][1]=open_(act.eye.x,-act.eye.z,Math.atan2(act.dir.x,-act.dir.z))}return cn[k][1]},touch(){const s=top(k);if(s)throw_(s)}}));
 const PK=.22,SW=.18;
 // 손은 그리지 않으므로 손에 든 돌도 보이지 않는다. 집은 돌은 곧장 화면 오른쪽 아래 밖으로 당겨졌다가, 놓는 순간 거기서 날아 나온다
 const away=o=>{const c=act.cam,h=.62*Math.tan(c.fov*.00873);return o.set(h*c.aspect*.62,-(h+.26),-.62).applyQuaternion(c.quaternion).add(act.eye)};
 // 돌 밑에 있는 것의 높이(땅, 물바닥, y 보다 낮은 바위). 자료가 없으면 null
 const under=(x,z,y)=>{const l=act.Z.gorge.low;if(!l)return null;const a=l(x,z),b=l.solid(x,z);return b!=null&&b<y+.12?Math.max(a??-99,b):a},wall=(x,z,y)=>{const b=act.Z.gorge.low?.solid(x,z),a=act.Z.gorge.low?.(x,z);return b!=null&&b>=y+.12||a!=null&&a>y+.12};
 // 가만히 누운 돌: 바닥에 얹히고 납작하게 눕는다. 바닥을 모르면 치운다
 const rest=(s,f)=>{if(f==null)s.gone=1;else s.p.y=f+s.h*.8;s.v.set(0,0,0);s.sp=0;s.s=9};
 function throw_(s){s.s=1;s.gone=0;s.an=0;s.t0=act.t;s.o=hand(V(0,0,0),.80,.26,.62);s.o.y=Math.max(s.o.y,wy(s.o.x)+.6);s.a0=Math.atan2(act.dir.x,-act.dir.z);s.i=0;s.bs=-1e9;s.b=TRY[0];s.good=-1;s.lim=Math.atan(Math.tan(act.cam.fov*.00873)*act.cam.aspect)*.72;{const up=Math.asin(cl(act.dir.y,-1,1))+act.cam.fov*.00873*.86;s.far=up>-.03?30:Math.max((act.eye.y-wy(s.o.x))/Math.tan(-up)-.8,2.6)}act.sfx('stone_step',{pos:s.p.clone(),gain:.35,pitch:1.8});act.buzz(8)}
 const qa=new T.Quaternion(),NN=V(0,0,0),sky_=[.60,.66,.70];
 function stonesTick(dt,t){let mv=false;for(const s of ST){if(!s.s||s.s===9)continue;mv=true;const e=t-s.t0;
   if(s.s<3){const m=Math.min(TRY.length,Math.ceil((e+dt+(s.s===2?PK:0))/(PK+SW-.03)*TRY.length));for(;s.i<m&&(s.good<0||s.i<s.good);s.i++){const c=TRY[s.i],q=tryOne(s.o,s.a0,c,s.lim,s.far);if(q>s.bs){s.bs=q;s.b=c;if(q>9.6&&s.good<0)s.good=s.i+32}}}
   if(s.s===1){away(t2);const k=cl(e/PK),f=k*k*(1.6-.6*k);s.p.lerpVectors(s.home,t2,f);s.p.y+=.07*Math.sin(Math.min(k*1.6,1)*Math.PI);s.sp=3*f;if(k>=1){s.s=2;s.t0=t}}
   else if(s.s===2){const k=cl(e/SW);away(s.p);s.ax=s.a0+s.b[0];
     if(k>=1){const c=s.b;s.f=body(s.o,s.ax,c[1],c[2],c[3]);s.of=s.p.clone().sub(s.o);s.sp=40;s.s=3;s.t0=t;s.ac=0;s.n=0;act.sfx('breath_out',{pos:s.p.clone(),gain:.28,pitch:1.6});act.sfx('gust',{pos:s.p.clone(),gain:.22,pitch:2});act.kick(.014,-.014);act.fov(1.6);act.buzz(12)}}
   else if(s.s===3){const b=s.f;s.ac+=dt;let r=0;const x0=s.p.x,y0=s.p.y,z0=s.p.z;while(!r&&s.ac>=fh(b)){s.ac-=fh(b);const n=b.n;r=flyStep(b);if(b.n>n){s.n=b.n;s.p.set(b.x,wy(b.x)+.01,-b.z);skip(s,b)}}
     const k=Math.exp(-e*9);s.p.set(b.x,wy(b.x)+b.y,-b.z).addScaledVector(s.of,k);s.v.set(s.p.x-x0,s.p.y-y0,s.p.z-z0).divideScalar(Math.max(dt,.004));
     // 젖은 돌이 지나간 자리: 하늘빛을 받은 짧은 잔상과, 돌면서 털어 내는 물방울
     const far=s.p.distanceTo(act.eye);if(e>.03){act.fx.emit({pos:t3.copy(s.p).addScaledVector(s.v,-.030),vel:{x:s.v.x,y:s.v.y,z:s.v.z},n:1,spread:0,jitter:0,size:s.r*.13+far*.0008,kind:3,life:.09,color:sky_.map(v=>v*.085),alpha:.08,grav:0,drag:.02});
      puff({pos:s.p,vel:{x:s.v.x*.45,y:s.v.y*.3+.3,z:s.v.z*.45},n:s.n?3:1,spread:.9,jitter:.05,size:.0035+far*.0006,kind:3,life:.38,color:sky_,alpha:.55,grav:1,drag:.4})}
     if(r===1){s.s=4;s.t0=t;s.v.set(b.dx*b.v,-.3,-b.dz*b.v);act.drop(s.p.x,s.p.z,.7);act.sfx('drop',{pos:s.p.clone(),gain:.7,pitch:.7});crown(s.p,s.ax,.30,.12)}
     else if(r===2){s.v.set(-b.dx*b.v*.25,.8,b.dz*b.v*.25);act.sfx('stone_step',{pos:s.p.clone(),gain:.6,pitch:1.4});puff({pos:s.p,n:5,spread:.4,size:.05,kind:1,alpha:.4,color:[.36,.34,.30]});s.s=5;s.t0=t}}
   else if(s.s===4){   // 가라앉는다: 바닥에 닿을 때까지
     s.v.x*=Math.exp(-dt*3);s.v.z*=Math.exp(-dt*3);s.v.y+=(-.55-s.v.y)*(1-Math.exp(-dt*6));const x=s.p.x+s.v.x*dt+Math.sin(e*7)*.10*dt,z=s.p.z+s.v.z*dt;if(wall(x,z,s.p.y))s.v.x=s.v.z=0;else{s.p.x=x;s.p.z=z}s.p.y+=s.v.y*dt;const f=under(s.p.x,s.p.z,s.p.y);if(f==null?e>1.2:s.p.y<=f+s.h*.8||e>6)rest(s,f)}
   else if(s.s===5){   // 땅이나 바위: 튀고 구르다가 눕는다. 구르다 물에 빠지면 가라앉는다
     for(let n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;n--&&s.s===5;){s.v.y-=9.8*h;const x=s.p.x+s.v.x*h,z=s.p.z+s.v.z*h;if(wall(x,z,s.p.y)&&!wall(s.p.x,s.p.z,s.p.y)){s.v.x*=-.3;s.v.z*=-.3}else{s.p.x=x;s.p.z=z}s.p.y+=s.v.y*h;const f=under(s.p.x,s.p.z,s.p.y),W=act.Z.gorge.low?.water(s.p.x,s.p.z)??-99;
      if(f!=null&&s.p.y<=f+s.h*.8){s.p.y=f+s.h*.8;const u=-s.v.y;if(u>.7){act.sfx('stone_step',{pos:s.p.clone(),gain:Math.min(.45,.12*u),pitch:1.5});s.sp+=u*3}s.v.y=u>.7?u*.32:0;s.v.x*=u>.7?.62:1-6*h;s.v.z*=u>.7?.62:1-6*h;if(!s.v.y&&Math.hypot(s.v.x,s.v.z)<.12)rest(s,f)}
      else if(W>-90&&s.p.y<W&&(f==null||f<W-.05)){act.drop(s.p.x,s.p.z,.6);act.sfx('drop',{pos:s.p.clone(),gain:.5,pitch:.8});s.s=4;s.t0=t}
      else if(e>5)rest(s,f)}}
   s.sp*=Math.exp(-dt*(s.s>3?5:.25));s.an=(s.an||0)+s.sp*dt;const tl=s.s<3?.3:s.s===3?.22+.07*Math.sin(e*17)*Math.min(s.n,3):s.s===9?.04:.5*Math.sin(e*5)*Math.exp(-e*.9);qa.setFromAxisAngle(NN.set(Math.cos(s.ax??s.a0),0,Math.sin(s.ax??s.a0)),tl);s.q.setFromAxisAngle(BY,s.an).premultiply(qa)}
  // 멀리 떠나면 누가 다시 쌓아 둔 듯 돌아온다
  if(t>rst){rst=t+3;for(let k=0;k<3;k++)if(act.eye.distanceToSquared(ST[k*4].home)>1100)for(let i=0;i<4;i++){const s=ST[k*4+i];if(s.s===9){s.s=0;s.gone=0;s.ax=undefined;s.p.copy(s.home);s.q.copy(s.hq);mv=true}}}
  // 2 를 단위로 얹은 수가 젖은 정도다
  if(mv&&stones){const a=stones.geometry.attributes.iA,b=stones.geometry.attributes.iQ;ST.forEach((s,i)=>{a.setXYZW(i,s.p.x,s.p.y,s.p.z,s.gone?0:s.r*(s.s?1-.12*cl((t-s.t0)/PK+(s.s>1?1:0)):1)+2*(s.s>2?Math.min(1+s.n*3,8):0));b.setXYZW(i,s.q.x,s.q.y,s.q.z,s.q.w)});a.needsUpdate=b.needsUpdate=true}
  if(crowns)crowns.visible=t<crT}
 let rst=0,crI=0,crT=0;
 // 왕관 물보라 하나: 낮고 납작하며 나아가는 쪽으로 기운다. k 는 크기, f 는 앞으로 쏠린 정도
 function crown(p,a,k,f){if(!crowns)return;const A=crowns.geometry.attributes.iA,B=crowns.geometry.attributes.iB;A.setXYZW(crI,p.x,wy(p.x),p.z,act.t);B.setXYZW(crI,Math.sin(a)*f,-Math.cos(a)*f,k,rnd(0,9));crI=(crI+1)%6;crT=act.t+1;A.needsUpdate=B.needsUpdate=true}
 function skip(s,b){const vh=b.hit,k=cl(vh/10.5,.30,1),p=s.p.clone(),dx=b.dx,dz=-b.dz,far=p.distanceTo(act.eye);act.drop(p.x,p.z,.60+.40*k);crown(p,s.ax,k,.35+.55*k);
  // 왕관 끝에서 떨어져 나가는 물방울: 앞쪽일수록 멀리
  const z=cl(.0040+far*.0009,.005,.016);for(let i=0;i<14;i++){const a=(i+rnd())/14*6.283,c=Math.cos(a),q=Math.sin(a),f=.5+.5*c,r=(.55+.75*rnd())*(.5+.6*k),w=vh*(.05+.23*f*f);puff({pos:t3.set(p.x+(dx*c-dz*q)*.10,p.y+.05,p.z+(dz*c+dx*q)*.10),vel:{x:(dx*c-dz*q)*r+dx*w,y:(.75+1.25*f*rnd(.6,1.15))*(.55+.6*k),z:(dz*c+dx*q)*r+dz*w},n:4,spread:.38,size:z*(.35+.75*rnd()**2),kind:i%3?2:3,life:.62,jitter:.04,color:sky_,alpha:.42,grav:1,drag:.35})}
  puff({pos:p,vel:{x:dx*vh*.12,y:.45,z:dz*vh*.12},n:4,spread:.25,size:.13,kind:1,life:.6,color:wat,jitter:.08,alpha:.16*k});act.sfx('drop',{pos:p,gain:.5+.4*k,pitch:.9+.22*s.n});act.sfx('splash',{pos:p,gain:.22*k,pitch:1.9});if(s.n<4)act.buzz(6)}
 // ================= 4. 물에 대는 손 =================
 // 물에 선 몸 둘레의 물살. 개울은 흐르므로 가만히 서 있어도 다리에 물이 갈라진다(속도는 물에 대한 것)
 function wade(dt){const g=U.gW.value,q=act.pos,y=-q.z,i=!act.tour&&act.cur==='gorge'&&q.y-wy(q.x)<.04&&inW(q.x,y),m=1-Math.exp(-dt*5);let a=0,b=0;if(i){a=act.vel.x*.55-(q.x>181?.42:.10);b=act.vel.z*.55}
  if(!i&&Math.hypot(g.z,g.w)<.02){g.set(0,0,0,0);return}if(g.x===0)g.x=q.x,g.y=q.z;if(i){g.x=q.x;g.y=q.z}g.z+=(a-g.z)*m;g.w+=(b-g.w)*m}
 // 걸음: 얕은 물을 디디면 물결과 튀는 물이 일고, 물가의 돌을 디디면 돌에 닿은 물이 흔들린다
 act.on('step',({pos:q,run})=>{if(dead||act.cur!=='gorge')return;const x=q.x,y=-q.z,wl=wy(x),h=q.y-wl;if(h>.9||h<-1.2)return;
  if(inW(x,y)&&h<.04){const k=run?1:.55,a={x:act.vel.x*.5,z:act.vel.z*.5};t3.set(x,wl+.02,q.z);act.drop(x,q.z,.35+.35*k);act.after(.13,()=>act.drop(x-a.x*.25,q.z-a.z*.25,.18+.15*k));
   puff({pos:t3,vel:{x:a.x*.9,y:1.3+1.1*k,z:a.z*.9},n:Math.round(16+16*k),spread:.9,size:.0045,kind:3,life:.8,jitter:.16,color:[.60,.65,.68],alpha:.55,drag:.3});return}
  for(let i=0;i<8;i++){const c=i*.785+rnd(0,.7),r=.42+.05*i,X=x+Math.cos(c)*r,Y=y+Math.sin(c)*r;if(inW(X,Y)){act.drop(X,-Y,run?.30:.17);break}}});
 const wp=V(0,0,0);function gaze(){const d=act.dir,e=act.eye;if(dead||d.y>-.12||act.cur!=='gorge')return null;const h=e.y-wy(e.x);if(h<.35||h>3.8)return null;const k=h/-d.y;if(k>5.3)return null;for(let i=0;i<3;i++){const q=cn[i][1]&&top(i);if(q&&t1.copy(q.p).sub(e).length()<2.9&&t1.normalize().dot(d)>.93)return null}   // 돌무더기를 보고 있으면 돌이 먼저다
  wp.copy(e).addScaledVector(d,k);wp.y=wy(wp.x)+.01;return inW(wp.x,-wp.z)?wp:null}
 act.target({id:'gorge_water',zone:'gorge',r:5.4,label:'Touch the water',pos:gaze,touch(){const p=wp.clone();const go=()=>{act.drop(p.x,p.z,.75);act.sfx('ripple_chime',{pos:p,gain:.5});act.sfx('drop',{pos:p,gain:.45,pitch:1});puff({pos:p,vel:{x:act.dir.x*.4,y:.9,z:act.dir.z*.4},n:14,spread:.4,size:dsz(p,.012),kind:2,color:wat});act.buzz(8);
  act.after(.42,()=>{act.drop(p.x+act.dir.x*.16,p.z+act.dir.z*.16,.3);for(let i=0;i<3;i++)act.after(i*.16+.1,()=>{act.drop(p.x+rnd(-.2,.2),p.z+rnd(-.2,.2),.12);act.sfx('drop',{pos:p,gain:.12,pitch:1.8+i*.2})})})};act.eye.y-p.y>2.2?act.after(.22,go):go()}});   // 높은 데서는 손끝의 물이 떨어질 틈을 둔다
 // ----- 돌종의 손댈 자리
 let hk=0,hkT=0,wv=0;
 // 이미 깨운 종은 숨을 모으면 따라 들렸다가, 놓으면 다시 울린다
 const facing=()=>firstRing&&!dead&&(t1.copy(SC).sub(act.eye).length()<9.5)&&t1.normalize().dot(act.dir)>.86;
 act.on('charge',c=>{if(!c.target&&facing()){hk=c.k;hkT=act.t+.12;idle=act.t+30}});act.on('release',e=>{if(facing()){hk=0;kick(e.k>.8?1:e.k)}});
 act.target({id:'bell',zone:'gorge',r:9.5,big:true,hold:1.2,label:'Push the bell',pos:()=>dead?null:SC,touch(){om[0]+=.16;om[1]+=.16;act.sfx('stone_thud',{pos:SC.clone(),gain:.3,pitch:1.2});idle=act.t+20},
  holding(k){hk=k;hkT=act.t+.12;idle=act.t+30},letgo(k){hk=0;kick(.35+.5*k)},wake(quick){if(quick){firstRing=true;emr=1.2;ember=.3;return}firstRing=true;hk=0;kick(1);act.sfx('gust',{pos:SC.clone(),gain:.7});act.wind(act.eye.clone(),t1.copy(SC).sub(act.eye).normalize(),.55)}});
 let kt=0,ks=0,side=1,tw=0,twv=0,vbr=0;const kick=s=>{kt=act.t+.32;ks=s;side=cl(t1.copy(act.eye).sub(O).dot(BX)/2.2+(t1.x>0?.25:-.25),-1,1);twv+=.55*side*s;idle=act.t+40};
 const w=V(0,0,0);let near_=0,nearF=0;
 function bellTick(dt,t){const c=slabC();let sw=Math.abs(th[0])+Math.abs(om[0])+Math.abs(th[1])+Math.abs(om[1])+Math.abs(tw)+Math.abs(twv);windAt(c,w);const wz=w.dot(BZ);
  if(Math.abs(wz)>.05)idle=t+20;
  // 자동 둘러보기에서는 지나갈 때 바람이 민 듯 한 번 낮게 울린다
  if(act.tour&&c.distanceTo(act.eye)<11&&t>near_){near_=t+90;kick(.4);idle=t+30}
  shove=(hk>0?9.8*Math.tan(.40*Math.min(hk*1.6,1)):0)+(kt>t?-7.5*ks:0)+wz*.75+.012*Math.sin(t*.7);drag=hk>0?1.1:.035;if(t>hkT)hk=0;
  if(idle>t||sw>.004){const v=swing(dt);if(v>.10){strike(v);twv=twv*.6-.42*side*Math.min(v,2.6)/2.6;vbr=Math.max(vbr,Math.min(v/2.45,1))}
   // 밧줄이 둘이라 판은 비틀리기도 한다. 가운데를 벗어나 밀거나 부딪히면 천천히 좌우로 돈다
   for(let n=Math.ceil(dt/.01),h=dt/n;n--;){twv+=(-6.6*tw-.34*twv)*h;tw+=twv*h}}
  vbr*=Math.exp(-dt*2.1);
  bell.material.uniforms.th.value.set(th[0],th[1],tw);bell.material.uniforms.vb.value.set(calm?0:.030*vbr,t*74);
  ring*=Math.exp(-dt*.9);ember=Math.max(ember*Math.exp(-dt*.75),0);emr+=dt*(emr<1.3?.95:0);const rest=firstRing?.20+.07*Math.sin(t*1.57):0;bell.material.uniforms.gl.value.set(Math.max(ember,rest),emr);
  // 판의 자리와 기울기를 그림자 계산에 넘긴다
  const e=U.bM.value.elements,sa=Math.sin(th[1]),ca=Math.cos(th[1]);const cw=Math.cos(tw),nw=Math.sin(tw);t1.copy(BX).multiplyScalar(cw).addScaledVector(BY,-sa*nw).addScaledVector(BZ,-ca*nw);e[0]=t1.x;e[1]=t1.y;e[2]=t1.z;e[3]=H;e[4]=-BZ.x*sa;e[5]=ca;e[6]=-BZ.z*sa;e[7]=wv;t1.copy(BX).multiplyScalar(nw).addScaledVector(BY,sa*cw).addScaledVector(BZ,ca*cw);e[8]=t1.x;e[9]=t1.y;e[10]=t1.z;e[11]=0;e[12]=SC.x;e[13]=SC.y;e[14]=SC.z;e[15]=1;
  if(dust.visible&&t-dust.material.uniforms.tb.value.x>9.5)dust.visible=false}
 // ================= 구역이 올라오고 내려갈 때 =================
 function open(k,z){const fx=z.fx;if(!fx?.glsl)return;U=fx.uniforms;dead=false;grp=act.group('gorge');geo??=run(build());
  bell=new T.Mesh(geo,bellMat(fx));bell.matrixAutoUpdate=false;bell.matrix.copy(fr);bell.matrixWorldNeedsUpdate=true;
  U.bL.value[0].copy(V(-2.05,0,0).applyMatrix4(fr)).w=.165;U.bL.value[1].set(BX.x*4.1,0,BX.z*4.1,-99);wv=0;
  if(!dgeo){dgeo=new T.InstancedBufferGeometry();dgeo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));dgeo.setIndex([0,1,2,0,2,3]);dgeo.setAttribute('iP',new T.InstancedBufferAttribute(new Float32Array(DQ.flatMap((q,i)=>[q.x,q.y,q.z,DH[i]])),4));dgeo.instanceCount=DQ.length}
  dust=new T.Mesh(dgeo,dustMat(fx));dust.frustumCulled=false;dust.renderOrder=3;
  if(!sg){const b=new T.IcosahedronGeometry(1,3),a=b.attributes.position;for(let i=0;i<a.count;i++){t1.fromBufferAttribute(a,i);const f=Math.sign(t1.y)*Math.pow(Math.abs(t1.y),.7);a.setXYZ(i,t1.x*(1+.10*Math.sin(t1.z*2.3+1)),f*.20,t1.z*.86*(1+.08*Math.sin(t1.x*3.1)))}run(smooth(b,.55));sg=new T.InstancedBufferGeometry();sg.setAttribute('position',b.attributes.position);sg.setAttribute('normal',b.attributes.normal);const A_=new Float32Array(48),Q_=new Float32Array(48);ST.forEach((s,i)=>{A_.set([...s.p,s.r],i*4);Q_.set([s.q.x,s.q.y,s.q.z,s.q.w],i*4)});sg.setAttribute('iA',new T.InstancedBufferAttribute(A_,4).setUsage(T.DynamicDrawUsage));sg.setAttribute('iQ',new T.InstancedBufferAttribute(Q_,4).setUsage(T.DynamicDrawUsage));sg.instanceCount=12}
  stones=new T.Mesh(sg,new T.ShaderMaterial({uniforms:U,vertexShader:`attribute vec4 iA,iQ;varying vec3 P,N,L,Nl;flat varying float iw_;flat varying vec4 q_;vec3 ro(vec3 p){return p+2.*cross(iQ.xyz,cross(iQ.xyz,p)+iQ.w*p);}void main(){iw_=iA.w;q_=iQ;float r=mod(iA.w,2.);L=position+vec3(r*31.,0.,r*57.);P=iA.xyz+ro(position*r);Nl=normal;N=ro(normal);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
   fragmentShader:fx.glsl.COM+fx.glsl.TRI+`varying vec3 P,N,L,Nl;flat varying float iw_;flat varying vec4 q_;uniform sampler2D rn,sn;vec3 ro(vec3 p){return p+2.*cross(q_.xyz,cross(q_.xyz,p)+q_.w*p);}
void main(){float r_=mod(iw_,2.),wet=floor(iw_*.5)/8.;vec3 n=normalize(N),nl=normalize(Nl),V=normalize(cameraPosition-P),w=pow(abs(nl),vec3(5.));w/=w.x+w.y+w.z;float h,h2;vec3 d=triN(sn,L*.22,w,h),d2=triN(rn,L*.6,w,h2),b=normalize(n+d*.5+d2*.4);vec3 a=mix(vec3(.110,.112,.112),vec3(.330,.315,.285),h*.6+h2*.4)*(.55+.45*smoothstep(-.10,.10,L.y));a=mix(a,vec3(.36,.34,.30),smoothstep(.75,1.,length(L.xz-vec2(r_*31.,r_*57.)))*.35);
 a*=mix(1.,.52,wet);float vis=sunv(P,n);vec3 c=a*(scol*vis*max(dot(b,sd),0.)+mix(vec3(.055,.065,.085),vec3(.09,.135,.24),b.y*.5+.5)*(.6+.5*h2));
 // 젖은 겉: 하늘을 비추는 가장자리와, 깨져 나간 두 면이 돌 때마다 번쩍인다
 if(q_.w<2.){vec3 bw=normalize(mix(b,n,.6)),R=reflect(-V,bw);float F=.05+.95*pow(1.-max(dot(V,bw),0.),3.2);vec3 sk=vec3(.62,.70,.78);c+=sk*F*(.35+.65*smoothstep(-.3,.6,R.y))*mix(.38,.80,wet);for(int i=0;i<2;i++){vec3 fl=i==0?vec3(.56,.80,.21):vec3(-.50,.84,-.22);float m=smoothstep(.76,.92,dot(nl,fl))*step(.05,wet)*(.55+.45*wet);if(m>0.){vec3 rf=reflect(-V,ro(fl));c+=m*(sk*1.15*pow(max(dot(rf,normalize(vec3(sd.x*.4,1.,sd.z*.4))),0.),5.)+scol*vis*.10*pow(max(dot(rf,sd),0.),40.));}}}
 gl_FragColor=vec4(max(air(c,P),0.),1.);}`}));stones.frustumCulled=false;
  if(!cg){cg=new T.InstancedBufferGeometry();const p=[],x=[];for(let j=0;j<=6;j++)for(let i=0;i<=44;i++)p.push(i/44,j/6,0);for(let j=0;j<6;j++)for(let i=0;i<44;i++){const a=j*45+i;x.push(a,a+1,a+46,a,a+46,a+45)}cg.setAttribute('position',new T.Float32BufferAttribute(p,3));cg.setIndex(x);cg.setAttribute('iA',new T.InstancedBufferAttribute(new Float32Array(24).fill(-99),4).setUsage(T.DynamicDrawUsage));cg.setAttribute('iB',new T.InstancedBufferAttribute(new Float32Array(24),4).setUsage(T.DynamicDrawUsage));cg.instanceCount=6}
  crowns=new T.Mesh(cg,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:`attribute vec4 iA,iB;uniform float tF;varying vec3 P;varying vec3 C;varying vec3 N;flat varying float iw;
vec3 sh(vec2 u,float t,out float j){float a=u.x*6.2832,k=iB.z,F=length(iB.xy);vec2 D=iB.xy/max(F,.001),e=vec2(cos(a),sin(a));float f=dot(e,D),s=iB.w;j=.55+.16*sin(a*5.+s*3.)+.13*sin(a*11.+s*7.+sin(a*3.))+.12*sin(a*19.-s);
 float h=(.07+.15*k)*max(1.-F*.40+F*.62*f,.10)*(4.*t*(1.-t*.92))*(.62+.55*j),r=(.05+.34*k*sqrt(t))*(1.+.35*F*f);float v=u.y;vec2 q=e*(r+v*h*(.75+.7*t))+D*F*(v*h*.95+.34*k*t);return vec3(q.x,pow(v,.85)*h,q.y);}
void main(){float t=(tF-iA.w)/(.26+.20*iB.z);if(t<0.||t>1.){gl_Position=vec4(2.,2.,2.,1.);return;}float j,j2;vec3 p=sh(position.xy,t,j),q=sh(position.xy+vec2(.01,0.),t,j2),q2=sh(position.xy+vec2(0.,.05),t,j2);N=normalize(cross(q2-p,q-p)+1e-6);P=iA.xyz+p;C=vec3(position.xy,t);iw=iB.w;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
   fragmentShader:fx.glsl.COM+`varying vec3 P;varying vec3 C;varying vec3 N;flat varying float iw;uniform sampler2D wn;void main(){float n=texture2D(wn,vec2(C.x*1.3+iw*.37,C.y*.22+.3-C.z*.10)).b,n2=texture2D(wn,vec2(C.x*3.3+iw*.7,C.y*.55)).b,m=n*.6+n2*.4,t=C.z;vec3 V=normalize(cameraPosition-P);float rim=pow(1.-abs(dot(normalize(N),V)),2.);
 float a=(.08+.42*smoothstep(.42,.64,m)+.30*rim)*mix(.45,1.,C.y)*smoothstep(t*.62+.06,t*.62+.30,m+.22*(1.-C.y)*(1.-t))*smoothstep(1.,.6,t)*smoothstep(1.02,.86,C.y+.25*(.5-m));if(a<.01)discard;float vis=sunv(P,vec3(0.,1.,0.));vec3 c=vec3(.30,.38,.45)*(.45+.75*m+.45*rim)+scol*vis*(.08+.20*m);gl_FragColor=vec4(max(air(c,P),0.),min(a,.85));}`}));crowns.frustumCulled=false;crowns.renderOrder=4;crowns.visible=false;
  for(const m of[bell,dust,stones,crowns]){m.layers.set(1);grp.add(m)}
  act.warm('gorge',grp);   // 처음 보일 때와 처음 울릴 때 멈칫하지 않도록 셰이더와 버퍼를 미리 만든다
  dust.visible=false;
  // 종 밑과 돌무더기는 걸어서 뚫고 지나가지 못한다
  if(z.walk&&!z.walk.bell){const f=z.walk.z.bind(z.walk);z.walk.bell=true;z.walk.z=(x,y)=>{const dx=x-O.x,dy=-y-O.z,a=dx*BX.x+dy*BX.z,b=dx*BZ.x+dy*BZ.z;if(Math.abs(a)<1.35&&b>-1.4&&b<1.3)return null;for(const p of PILE)if((x-p[0])**2+(y-p[1])**2<.05)return null;return f(x,y)}}
  if(act.woke('bell')){firstRing=true;emr=1.2}}
 function close(){dead=true;for(const m of[bell,dust,stones,crowns])if(m){grp.remove(m);m.material.dispose()}bell=dust=stones=crowns=null;U=null}
 act.__gorge={F,th,om,ST,kick,strike,get grp(){return grp}};
 return{zones:['gorge'],*prep(){if(!geo){const g=yield* build();geo??=g}},open,close,tick(dt,t){if(dead||!bell)return;falls(dt,t);eyeSpray(t);wade(dt);bellTick(dt,t);stonesTick(dt,t);
  bell.visible=act.eye.distanceToSquared(O)<70*70;stones.visible=act.eye.distanceToSquared(ST[4].home)<900;
  if(act.tour&&t>nearF&&act.eye.distanceTo(F[1].base)<20){nearF=t+75;const f=F[1];at(f,.8,t1).sub(act.eye).normalize();hit(f,act.eye,t1.clone(),.62)}}}
}
// 못과 개울의 높이 그림(25 cm 칸, 물 위로 20 cm 단위, 0 = 물). x 172~206, 남 69~83
export const HM=(()=>{const s='fxd2e2d2e1948476695k6of577fzfed7a1938477685p6lf4e1728271fzffd792d1b18476675u6jf58371fzf8e1f5d4b1d3b1a1d28376665d6151495b6hf5817161fzf7c3b3d1b1d2c4b2c1e2a182756759437262514b586e71b1f662e1fzf6c3b3a192a1c3b2c1d1e3a18175665844617263514d566c72d1f663fzf571c3b394c2b2c1d1e1d1e2d1a173675746617182734f556a74f861fvd1f1d1c16151f2442161a161519251618271c1d2e3d2916854625146516171837161374b546776f763fte1c3415146223421327381d2e2d3b1716652617161817161496181523c48536677f86182ftc347312233247481c1d5c1a1665161829381514436413g4653657583f7718191fr9141c2314237223124324161527191c4a1716453819581443g5141394553637386f7e1foc261443b03233851647362547181928271423a274152413d43526281c19285fuc2b2433c032437516473516155847241382a415141312a35425281c29384fub341314131013602320424013651647456416181715141382b42312g3341c39484fs91816232220k21376374554636281c0d13c39683b1fr724232210m37637553463624150rd2c1a297b3fp916142310t3242637261716151463524130ud3a495b381c1fo63310u3145516372463424130vd3a693c2b252fnb16251210u1146516271514361413224120yd3a9c36131425162fid1817161430w4631524132634123110z01d3aac312213174fhd17343310w443665240zd3b1a8b19204112174fha173440w443764240yc1d2c1a8d30311021175e1ff8371430x4433413143615111220zc2d2a8d401230473618191fdb183330z36450z04c4a8d402221104516393fcb18261330z36450z03c4a8d40a6494fc82330z37450z02c4a8d40b416393b1fd330z21340z09b1c391a7d40e24b3fb81330z350z08b494a4d40f24b3fb7151320z340z09b396a3d30g2441b2fa817241320z210z0aa1b28196a2d30i220251a3f8817161340z0z0891a38395c40n21a4f86241320y2132410z01132192a2718493c43121110l21a4f86143210y3341310w12233293738492c3814131220k21617183f771430z3341310t122232438192617484b1c3524132210j21617282f7724131210y334202420n1122324252718363748191b36452413121110h21617282f6c331230w22445142520i1222324251637183657381a1b26652413221110f21617281f7d1c231230v2347520g132231425264837162726173a46752423121110e21617281f7d1c28132210v23314553210c31132233415265718177617191a368534232120c21617182f8c18331220t2235453221051442523122314352637d92a17267574231110b31617183f7b183240s223d1524516252324352637d8192726f52423121140531617183f7c1918191240s233c1326516351324252647c8391726h7151413221120311613171c1b182f993270n32213d29516351314252637e83726i7252423122012163c3b1fab193260m3d4131422a5161514352637e82746h736352423163c4fbd1942603120f3f534128344252637f81756f7b65c3fce29426112212072131213b2236534127344252637l6g7d6391c1e1fbe394291206213e2133122131534127334253627m6e7i82fee1a19271312211223121130321023f213221122241523125344252637n6d7b8bfde2c2b15143342535213f21112b354252637n6c7b8be1ffe2c2b1514234243g2135112b354252637o6b7b8cfge1c3b17151614133243f22352a364253627p6a7b8ce1fkb39281542236233621314428384252637p697c8dflc1b293815331213623374526394252637q677c8efmc393815161514131416133412337452231413121384252637q677c8ffmc3a19381617363514152314137443122415142374253627r657d8ffje1c1b1a2c2819583644152443c4151423543526374827m637d8gfkc2b2a2968471634152443c423544526274887w8hfe',o=[];for(let i=0;i<s.length;i+=2)for(let k=parseInt(s[i+1],36),v=parseInt(s[i],16);k--;)o.push(v*.2);return o})();
export const hAt=(x,y)=>{const i=Math.round((x-172)*4),j=Math.round((y-69)*4);return i<0||j<0||i>135||j>55?3:HM[j*136+i]};
