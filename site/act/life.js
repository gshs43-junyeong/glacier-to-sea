// 세계에 사는 작은 생물: 새 떼, 물고기, 나비와 날벌레, 반딧불. 걷는 이와 바람과 물결을 알아채고 저마다 겁내거나 다가온다.
// 형상과 셰이더와 앉는 자리는 lifegeo.js. 여기서는 마리마다 무엇을 하는지만 정한다. 그리기 호출은 모두 합쳐 5회(새 가까움, 새 먼, 물고기, 나비, 점)
import * as THREE from 'three';
import {gk} from './field.js';
import {ROOST,SITES,PATHS,TREEP,CLR,birdGeo,BIRD_V,BIRD_F,fishGeo,FISH_V,FISH_F,flyGeo,FLY_V,FLY_F,dotGeo,DOT_V,DOT_F} from './lifegeo.js';
let sd_=20261224;const rnd=()=>{sd_=sd_+0x6D2B79F5|0;let t=Math.imul(sd_^sd_>>>15,1|sd_);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},rr=(a,b)=>a+rnd()*(b-a),cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)},wrap=a=>{a=(a+Math.PI)%(2*Math.PI);return(a<0?a+2*Math.PI:a)-Math.PI},PI=Math.PI,hyp=(x,y,z=0)=>Math.sqrt(x*x+y*y+z*z);
// 정수로 시작한 칸에 소수를 넣을 때마다 엔진이 새 수 객체를 만든다. 태어날 때 한 번 소수를 넣어 두면 제자리에 고쳐 쓴다(값은 그대로)
const real=o=>{for(const k in o)if(typeof o[k]==='number'){const v=o[k];o[k]=v+.5;o[k]=v}return o};
// 종마다: 몸길이, 서는 높이(몸길이의 배), 앉은 몸 세움, 나는 빠르기, 날갯짓 Hz(날아오를 때, 갈 때), 폭(날아오를 때, 갈 때), 치는 초, 미끄러지는 초, 미끄러질 때 날개각(안, 밖), 겁내는 거리
const SP=[{L:.375,h:.215,up:.50,v:8.6,hz:[8.6,5.6],A:[1.08,.66],fl:[1.1,2.6],gl:[.35,1.1],g:[.20,.30],fear:1,turn:12},
 {L:.28,h:.235,up:.62,v:7.4,hz:[11.5,9.5],A:[1.0,.72],fl:[.55,1.0],gl:[.16,.34],g:[.10,.10],fear:.85,turn:16},
 {L:.60,h:.262,up:.20,v:7.8,hz:[4.6,2.9],A:[.92,.50],fl:[1.2,2.8],gl:[2.2,6],g:[.40,-.20],fear:1.25,turn:7}];
export default function(act){
 const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),cam=act.cam,wind=V(),t1=V(),t2=V(),eu=new THREE.Euler(0,0,0,'YXZ'),qt=new THREE.Quaternion();
 // ---------- 빛: 지금 있는 구역의 해 그림자를 함께 쓴다
 const no=new THREE.DataTexture(new Uint16Array([0]),1,1,THREE.DepthFormat,THREE.UnsignedShortType);no.internalFormat='DEPTH_COMPONENT16';no.compareFunction=THREE.GreaterEqualCompare;no.needsUpdate=true;const nosh={sh:no,su:V(1),sv:V(0,1),sc_:V(1e5),sp:new THREE.Vector4(1,1,0,1),sd:V(.85,.42,.32),scol:V(3.6,2.7,1.9)},LU={};for(const k in nosh)LU[k]={value:nosh[k]};
 const UN={...act.U,...LU,cave:{value:0},spot:{value:V()},pxs:{value:.001}},mat=(v,f,o={})=>new THREE.ShaderMaterial({uniforms:UN,vertexShader:v,fragmentShader:f,...o});
 const add=(g,m,o)=>{const x=new THREE.Mesh(g,m);x.frustumCulled=false;x.renderOrder=o;x.layers.set(1);act.S.add(x);return x},bm=mat(BIRD_V,BIRD_F,{side:THREE.DoubleSide}),BN=add(birdGeo(true,14),bm,0),BF=add(birdGeo(false,64),bm,0),FI=add(fishGeo(26),mat(FISH_V,FISH_F,{transparent:true,depthWrite:false}),2),FL=add(flyGeo(18),mat(FLY_V,FLY_F,{side:THREE.DoubleSide}),0),DT=add(dotGeo(204),mat(DOT_V,DOT_F,{transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor}),5),ALL=[BN,BF,FI,FL,DT];
 const beg=m=>{m.n=0},slot=m=>{const g=m.geometry.userData;W=g.b.array;return m.n>=g.max?-1:m.n++*g.k},end=m=>{m.visible=m.n>0;m.geometry.instanceCount=m.n;if(m.n){const b=m.geometry.userData.b;b.clearUpdateRanges();b.addUpdateRange(0,m.n*m.geometry.userData.k);b.needsUpdate=true}};
 let W=null,T=0,warm=3,lz=null;const eye=V(),ov=V(),old=V().copy(cam.position),dir=V();let spd=0,still=0,first=true;
 const light=()=>{let k=act.cur,f=act.Z[k]?.fx?.uniforms;if(!f)for(const o of['ruins','gorge','forest','ice'])if(act.Z[o]?.fx?.uniforms&&act.Z[o].group?.visible){f=act.Z[o].fx.uniforms;k=o;break}if(f===lz)return;lz=f;for(const n in nosh)LU[n].value=f?f[n].value:nosh[n]};
 // 트인 자리: 가장 가까운 형상까지의 거리(m)와 트이는 쪽. 나는 새가 벼랑과 나무를 비켜 가게 한다
 for(const k in CLR){const s=CLR[k].s,a=CLR[k].a=new Uint8Array(s.length);for(let i=0;i<a.length;i++)a[i]=s.charCodeAt(i)-48}let gX=0,gY=0,gZ=0;
 function room(z,x,y,w){const g=CLR[z];gX=gY=gZ=0;if(!g)return 9;const nx=g.n[0],ny=g.n[1],u=(x-g.o[0])*.5,v=(y-g.o[1])*.5,q=(w-g.o[2])*.5,i=Math.floor(u),j=Math.floor(v),k=Math.floor(q);if(i<0||j<0||k<0||i>nx-2||j>ny-2||k>g.n[2]-2)return 9;
  const a=g.a,o=(k*ny+j)*nx+i,e=o+nx,f=o+nx*ny,h=f+nx,U=u-i,V_=v-j,Q=q-k,U1=1-U,V1=1-V_,Q1=1-Q,A=a[o],B=a[o+1],C=a[e],D=a[e+1],E=a[f],F=a[f+1],G=a[h],H=a[h+1];
  gX=((B-A)*V1+(D-C)*V_)*Q1+((F-E)*V1+(H-G)*V_)*Q;gY=((C-A)*U1+(D-B)*U)*Q1+((G-E)*U1+(H-F)*U)*Q;gZ=(E-A)*U1*V1+(F-B)*U*V1+(G-C)*U1*V_+(H-D)*U*V_;
  return.6*(((A*U1+B*U)*V1+(C*U1+D*U)*V_)*Q1+((E*U1+F*U)*V1+(G*U1+H*U)*V_)*Q)}
 // ---------- 새
 const R=ROOST.map((r,i)=>{const p=[];for(let k=0;k<r.p.length;k+=6){const a=r.p[k+3]*PI/180;p.push({x:r.p[k]/100,y:r.p[k+1]/100,z:r.p[k+2]/100,yaw:Math.atan2(Math.cos(a),-Math.sin(a)),g:r.p[k+4]/100*2*PI,k:r.p[k+5],b:null})}
  const c=V();for(const q of p)c.add(q);c.divideScalar(p.length);const [x,y,z,rx,ry,tl,tp]=r.ring;return{...r,i,p,c,o:{x,y,z,rx,ry,tl,tp},th:rr(0,6.28),w:i%2?1:-1,air:0,calm:0,scare:-99,call:rr(4,12),birds:[],amb:r.z==='forest'?.50:r.z==='gorge'?.80:1.,on:false,big:0,beam:0,sh:V(),sl:[9,.7,.6,1.7,6][i],tr:0,tl:6}}),BIRDS=[];
 const TREE=V(255.5,30.7,-54.4);for(let k=0;k<TREEP.length;k+=6){const a=TREEP[k+3]*PI/180,x=TREEP[k]/100,z=TREEP[k+2]/100;R[1].p.push({x,y:TREEP[k+1]/100,z,yaw:Math.atan2(Math.cos(a),-Math.sin(a)),g:Math.atan2(TREE.z-z,x-TREE.x),k:1,b:null,t:1})}
 const ringAt=(r,t,o)=>{const q=r.o,b=r.beam,k=1+.35*r.big;o.set(q.x+q.rx*k*Math.cos(t),q.y+q.tl*Math.cos(t-q.tp)+2.5*r.big,q.z-q.ry*k*Math.sin(t)).add(r.sh);if(b>0){t1.set(441+13*Math.cos(t),29.5+2.5*Math.sin(t*2+r.i),-62-13*Math.sin(t));o.lerp(t1,b)}if(r.tr>0){{const x=eye.x-TREE.x,z=eye.z-TREE.z,k=1.7/Math.max(hyp(x,z),4);t1.set(TREE.x+x*k+5.2*Math.cos(t),TREE.y+3.9+.8*Math.sin(t*2.+1),TREE.z+z*k-5.*Math.sin(t))};o.lerp(t1,r.tr)}return o};
 for(const r of R)for(let i=0;i<r.cnt;i++){const s=SP[r.sp];let q=null;for(let n=0;n<40&&!q;n++){const g=rnd()<.46,L=r.p.filter(c=>!c.b&&!c.t&&(c.k===2)===g),c=L[Math.floor(rnd()*L.length)];if(c)q=c}const b={r,s,sp:r.sp,seed:rnd(),L:s.L*rr(.93,1.07),p:V(),v:V(),a:V(),qx:.1,qy:.1,qz:.1,qw:.9,per:q,st:0,yaw:0,pit:0,rol:0,ph:rnd()*6.28,A:0,F:1,tail:0,leg:s.h,hy:0,hp:0,ty:0,tp:0,look:rr(0,1.5),act:rr(.5,7),mode:'',mt:0,off:V(rr(-1,1),rr(-.6,.6),rr(-1,1)),lag:rr(-.35,.35),del:0,t:0,gm:0,gt:rnd(),nerve:rr(.75,1.25),settle:1,bp:0,bv:0,p0:V(),v0:V(),p1:V(),v1:V(),T:1,gx:0,gz:0,wx:0,wz:0,bob:0,flick:0,tw:0,bend:0,a1:0,a2:0,fd:1,tl:0,phi:0,sk:9,id:BIRDS.length,nx:0.1,ny:0.1,nz:0.1,ox:0.1,oy:0.1,oz:0.1,aX:0.1,aY:0.1,aZ:0.1,hf:0,wh:0,g1:.1,g2:.1,tpt:0,hopTo:null,cr:0,cx:V(),rm:0,far:false};q.b=b;sit(b,q,true);r.birds.push(b);BIRDS.push(b)}
 function sit(b,q,quick){b.per=q;q.b=b;b.st=0;b.p.set(q.x,q.y+b.s.h*b.L,q.z);b.wx=b.wz=0;if(quick){b.yaw=q.yaw+(rnd()<.3?PI:0)+rr(-.5,.5);b.F=1;b.pit=b.s.up;b.settle=9}b.v.set(0,0,0);b.act=rr(.8,5);b.mode='';b.leg=b.s.h}
 // 날아오르기: 먼저 움츠리고(머금기) 다리로 차고 뛴다(터짐)
 function scare(b,delay,from){if(b.st===0||b.st===1&&b.del>delay){b.st=1;b.del=delay;b.t=0;if(from){b.gx=b.p.x-from.x;b.gz=b.p.z-from.z}else b.gx=b.gz=0}else if(b.st===3||b.st===4){free(b);b.st=2;b.t=.4;b.gm=0;b.gt=rr(.8,1.6)}}
 const free=b=>{if(b.per?.b===b)b.per.b=null;b.per=null};
 function leap(b){const q=b.per,s=b.s;b.st=2;b.t=0;b.rm=Math.min(3.1,b.p.distanceTo(eye));if(b.cr){b.gx=b.cx.x-b.p.x;b.gz=b.cx.z-b.p.z}const l=hyp(b.gx,b.gz)||1,k=q&&q.k<2?1.5:.5,dx=q?Math.sin(q.yaw):0,dz=q?Math.cos(q.yaw):0;let x=dx*k+b.gx/l*(b.gx||b.gz?1:.0)+rr(-.35,.35),z=dz*k+b.gz/l*(b.gx||b.gz?1:.0)+rr(-.35,.35);if(q&&q.k<2){const d=x*dx+z*dz;if(d<.5){x+=dx*(.5-d);z+=dz*(.5-d)}}const m=hyp(x,z)||1;b.v.set(x/m*(b.cr?3.2:2.1),b.sp===2?2.3:3.1,z/m*(b.cr?3.2:2.1));b.yaw+=wrap(Math.atan2(x,z)-b.yaw)*.55;b.ph=.2;b.gm=0;b.gt=rr(1.1,2.);b.wx=b.wz=0;free(b);const r=b.r;r.air=Math.max(r.air,1e-3);
  if(T-(r.burst||-9)>.16&&b.p.distanceTo(eye)<45){r.burst=T;act.sfx('wing_burst',{pos:b.p,gain:b.sp===1?.35:.7,pitch:b.sp===1?1.5:b.sp===2?.75:1})}
  if(b.p.distanceTo(eye)<14){t1.copy(b.p);t1.y-=s.h*b.L*.8;act.fx.emit({pos:t1,vel:t2.set(-b.v.x*.15,.25,-b.v.z*.15),n:b.sp===1?2:4,kind:1,spread:.35,size:.05,life:.8,alpha:.16,jitter:.06})}}
 // 한 마리가 놀라면 둘레로 번진다. 파면은 초속 14 m, 뒤늦게 알아채는 새도 있다
 function alarm(b,from,all){const r=b.r;for(const o of r.birds)if(o.st<2){const d=o.p.distanceTo(b.p);if(d<4.5||all||rnd()<.45-d*.02)scare(o,(o===b?.0:.05)+d/14+rr(0,.16)+(d>9&&!all?rr(0,.8):0),from)}r.scare=T;r.calm=rr(8,14);if(all)van(r,from,.02)}
 act.on('gust',({o,dir:d,s})=>{for(const r of R){if(!r.on)continue;const Rg=7+22*s;let hit=0;for(const b of r.birds){t1.copy(b.p).sub(o);const l=t1.length();if(l>Rg*.9||d&&l>2.5&&t1.dot(d)<l*.45)continue;const del=-Math.log(1-l/Rg)*gk(s);if(s>.34&&b.st<2){scare(b,del+rr(0,.12),d?t2.copy(b.p).sub(d):o);hit++}else if(b.st===0){b.mode='brace';b.mt=del+rr(.9,1.6);b.bh=del}}if(hit){for(const b of r.birds)if(b.st===0&&rnd()<.7)scare(b,rr(.25,.8)+b.p.distanceTo(o)/38,o);r.scare=T;r.calm=rr(9,14);van(r,o,.04)}else if(s>.34&&r.sp!==2&&r.c.distanceTo(o)<34){van(r,o,.06);if(T-(r.van||-99)<.1){r.scare=T;r.calm=rr(7,10);for(const b of r.birds)if(b.st===0&&!b.cr&&rnd()<.5)scare(b,.5+b.p.distanceTo(o)/34+rr(0,.5),o)}}}});
 // 앞지르는 서넛: 가까운 새(없으면 눈 밖의 새를 가까운 빈 자리로 옮겨)를 골라 걷는 이의 앞을 가로질러 먼저 떠오르게 한다. 나머지는 뒤따라 고리로 모인다
 function van(r,o,d0){if(r.sp===2||T-(r.van||-99)<7)return;r.van=T;const h=hyp(dir.x,dir.z)||1,fx=dir.x/h,fz=dir.z/h;
  // 고리를 도는 때를 맞춰 두어, 모일 무렵 떼가 눈앞 하늘을 지나게 한다
  if(r.fly<3){let m=-9,th=r.th;for(let i=0;i<24;i++){ringAt(r,i*PI/12,t2);t2.sub(eye).normalize();const c=t2.x*dir.x+t2.y*(dir.y+.25)+t2.z*dir.z;if(c>m){m=c;th=i*PI/12}}r.th=th-r.w*2.3*SP[r.sp].v/((r.o.rx+r.o.ry)/2)}
  let n=0;for(let k=0;k<4;k++){let m=1e9,q0=null;for(const q of r.p){if(q.t&&spirit<.3||q.b&&(q.b.cr||q.b.st>1))continue;const x=q.x-eye.x,z=q.z-eye.z,l=hyp(x,z),f=(x*fx+z*fz)/l;if(l<1.4||l>12||q.y>eye.y+3.5||q.y<eye.y-6||f<-.8)continue;if(!q.b&&f>.62)continue;   // 보이는 빈자리에 갑자기 새가 생기면 안 된다
    const c=Math.abs(l-6)+(q.b?0:1.5)+(f>.9?1.5:0);if(c<m){m=c;q0=q}}
   if(!q0)break;let b=q0.b;if(!b){for(const c of r.birds){if(c.st>1||c.cr)continue;const x=c.p.x-eye.x,z=c.p.z-eye.z,l=hyp(x,z);if(l<30&&(x*fx+z*fz)/l>.6)continue;b=c;break}if(!b)break;free(b);sit(b,q0,true)}
   // 가로지를 자리: 앞쪽 반대편에서, 벽에 막히지 않고 눈높이보다 조금 높은 곳
   const x=q0.x-eye.x,z=q0.z-eye.z,sd=(z*fx-x*fz)>=0?1:-1,nd=r.sp===1?.7:1.1;let bs=-99;for(let i=0;i<60;i++){const a=rr(3.8,10),l=sd*rr(.15,.62)*a,h=rr(.3,3.6)+dir.y*a,X=eye.x+fx*a+fz*l,Y=eye.y+h,Z=eye.z+fz*a-fx*l,c=Math.min(room(r.z,X,Y,Z),room(r.z,(X+q0.x)/2,(Y+q0.y)/2+.5,(Z+q0.z)/2)),m=(c<nd?(c-nd)*9:0)-Math.abs(a-6.5-n*.6)*.35-Math.abs(h-dir.y*a-1.5-n*.3)*.3;if(m>bs){bs=m;b.cx.set(X,Y,Z)}}b.cr=1;b.st=0;b.settle=9;scare(b,d0+n*.13,o);n++}}
 act.on('bell',e=>{const p=e?.pos||e?.o;for(const r of R)if(r.on&&(r.z==='gorge'||p&&r.c.distanceTo(p)<45)){for(const b of r.birds)if(b.st<2)scare(b,(p?b.p.distanceTo(p)/60:rr(0,.4))+rr(0,.3),p);r.scare=T;r.calm=rr(15,20);r.bigT=T+14;van(r,p||eye,.12)}});
 let fin=0;act.on('final',()=>{fin=T||1e-3;const r=R[4];for(const b of r.birds)if(b.st<2)scare(b,rr(.3,3.2));r.scare=T});act.on('wake',e=>{if(e.id==='lighthouse'||e.id==='light')fin||=T||1e-3});
 const pick=(b,near)=>{const r=b.r;let m=1e9,o=null;for(const q of r.p){if(q.b||q.t&&spirit<.3)continue;const d=hyp(q.x-eye.x,(q.y-eye.y)*.7,q.z-eye.z);if(d<(still>3?1.9:4.5)*(q.k===2?1.15:1)*b.s.fear)continue;let c=(q.k===2&&rnd()<.5?-2:0)+(near?hyp(q.x-b.p.x,q.y-b.p.y,q.z-b.p.z):rr(0,9));if(near&&(c<-1.8||c>7))continue;if(!near){let k=9;for(const n of r.birds)if(n.per&&n.per!==q)k=Math.min(k,hyp(n.per.x-q.x,n.per.y-q.y,n.per.z-q.z));c+=Math.min(k,5)*.8;if(still>3)c+=Math.min(d,14)*.35}if(q.t)c-=9;if(c<m){m=c;o=q}}return o};
 // 앉는 길: 지금 빠르기에서 자리 앞 아래쪽으로 들어가 살짝 솟으며 멎는 곡선(에르미트)
 function glide(b,q,hop){free(b);b.per=q;q.b=b;b.st=4;b.t=0;b.p0.copy(b.p);b.p1.set(q.x,q.y+b.s.h*b.L,q.z);t1.copy(b.p1).sub(b.p0);const d=t1.length();b.T=hop?.32+d/3.6:Math.max(.85,d/(b.s.v*.36));if(hop)b.v0.set(t1.x/b.T*1.1,Math.max(1.5,t1.y/b.T+2.),t1.z/b.T*1.1);else b.v0.copy(b.v);const h=hyp(t1.x,t1.z)||1;b.v1.set(t1.x/h*.7,hop?-.5:.9,t1.z/h*.7);b.hop=hop;b.gm=0}
 const setIdle=b=>{const k=rnd(),g=b.per.k===2,busy=b.r.i;b.act=rr(1.2,6);if(g&&k<.55){b.mode='walk';b.mt=rr(.5,1.6);let a=b.yaw+rr(-1.3,1.3);const hx=b.per.x-b.p.x,hz=b.per.z-b.p.z;if(hyp(hx,hz)>.9)a=Math.atan2(hx,hz)+rr(-.4,.4);b.wy=a;b.act=rr(.3,1.6)}else if(g&&k<.82){b.mode='peck';b.mt=rr(.9,2.2)}else if(k<.30){b.mode='preen';b.mt=rr(1.6,3.6);b.ps=rnd()<.5?-1:1}else if(k<.42){b.flick=1}else if(k<.60){b.mode='turn';b.mt=.3;b.wy=b.yaw+(rnd()<.35?PI:rr(-.9,.9))}else if(k<.74&&!(b.per.k===1)){b.mode='bow';b.mt=rr(.8,1.4)}else if(k<.90&&(spd<.4||eye.distanceTo(b.p)>6)){const q=pick(b,true);if(q){b.st=1;b.hopTo=q;b.del=.14;b.t=0}}};
 // 앉은 새, 내려앉는 새, 나는 새를 서로 다른 함수에 둔다. 한 함수에 몰아 두면 떼가 떠오르는 순간 처음 가는 갈래마다 엔진이 전체를 느린 길로 되돌린다
 const FL_=new Float64Array(6);   // 나는 셈의 결과: 날개 접힘, 날갯짓 폭, 빠르기, 활공 각 둘, 꼬리
 function bird(b,dt){b.t+=dt;if(b.st<2)return perch(b,dt);if((fr+b.id)%3===0){act.windAt(b.p,wind);b.aX=wind.x;b.aY=wind.y;b.aZ=wind.z}
  if(b.st===4){if(!settleIn(b,dt))return}else if(!cruise(b,dt))return;flap(b,dt)}
 function perch(b,dt){const s=b.s,r=b.r;let F=1,A=0,pit=b.pit,tail=0,cr=0;
  if(b.st<2){const q=b.per;   // 앉아 있다
   if(b.st===1){b.del-=dt;b.mode='';const k=sm(.22,.02,b.del);cr=k;b.hy+=(0-b.hy)*(1-Math.exp(-dt*22));b.hp+=(-.12-b.hp)*(1-Math.exp(-dt*20));if(b.del<=0){if(b.hopTo){const h=b.hopTo;b.hopTo=null;if(!h.b){b.st=0;glide(b,h,true);return bird(b,0)}b.st=0}else{leap(b);return bird(b,0)}}}
   else{b.act-=dt;b.mt-=dt;b.look-=dt;if(b.mode&&b.mt<=0)b.mode='';if(!b.mode&&b.act<=0)setIdle(b);if(b.st===1)return bird(b,0);
    // 고개: 새는 눈을 굴리지 못해 고개를 툭 돌리고 멈춘다
    if(b.far){b.ty=b.tp=0}else if(b.look<=0){const w=eye.distanceTo(b.p)<9&&rnd()<.6;b.look=w?rr(.25,.8):rr(.35,1.9);if(w){const a=wrap(Math.atan2(eye.x-b.p.x,eye.z-b.p.z)-b.yaw);b.ty=cl(a+(rnd()<.5?.9:-.9),-1.7,1.7)}else b.ty=rr(-1.25,1.25);b.tp=rr(-.18,.16)}
    let y=b.ty,p=b.tp,k=26;if(b.mode==='preen'){y=b.ps*2.35+Math.sin(T*13)*.10;p=.75+.13*Math.sin(T*17+b.seed*9);k=9}else if(b.mode==='peck'){const c=(T*1.9+b.seed*7)%1;p=c<.42?1.15:.35;y=.1;k=20;b.bp+=((c<.42?-.95:-.45)-b.bp)*(1-Math.exp(-dt*13))}else if(b.mode==='brace'){if(b.mt<1.5-0){p=.18;y*=.3;cr=.55}}else if(b.mode==='bow'){p=.25+.35*Math.max(0,Math.sin(T*9));y=0}
    b.hy+=wrap(y-b.hy)*(1-Math.exp(-dt*k));b.hp+=(p-b.hp)*(1-Math.exp(-dt*k));
    if(b.mode==='walk'){b.yaw+=cl(wrap(b.wy-b.yaw),-6*dt,6*dt);const v=b.sp===1?0:.30;if(b.sp===1){const c=(b.mt*3.1)%1;b.bob=.22*Math.sin(cl(c*2)*PI);if(c<.5)step_(b,.75*dt)}else{step_(b,v*dt);const c=(b.mt*3.4)%1;b.hf=c<.35?1-c/.35:(c-.35)/.65}}else{b.bob*=Math.exp(-dt*14);b.hf=(b.hf||0)*Math.exp(-dt*9);if(b.mode==='turn')b.yaw+=cl(wrap(b.wy-b.yaw),-9*dt,9*dt)}}
   b.settle+=dt;if(b.mode!=='peck')b.bp*=Math.exp(-dt*8);
   const w=b.settle<1.3?Math.max(0,.55*Math.exp(-b.settle*7)*(1-0)+.20*sm(.12,0,Math.abs(b.settle-.42))+.10*sm(.10,0,Math.abs(b.settle-.70))):0;b.flick=Math.max(0,b.flick-dt*3.4);const fk=b.flick>0?Math.sin(b.flick*PI*2)**2:0;F=1-w-fk*.13;tail=w*1.2+fk*.22;A=0;
   // 내려앉은 뒤 몸이 앞뒤로 두 번 흔들린다
   const br=Math.sin(T*2.4+b.seed*20)*.010,tp=s.up+b.bp-cr*.38+br+(b.settle<1.5?.38*Math.exp(-b.settle*4.5)*Math.cos(b.settle*13):0);b.pit+=(tp-b.pit)*(1-Math.exp(-dt*24));pit=b.pit;b.rol*=Math.exp(-dt*12);
   b.leg=s.h*(1-.42*cr)+(b.bob||0)*.4;b.p.set(q.x+b.wx,q.y+(b.wh||0)+b.leg*b.L+(b.sp===1?b.bob*.12:0),q.z+b.wz);if(b.sp===1&&b.bob>.02)b.leg=s.h*.9;b.F=F;b.phi=0;b.fd=F;b.tl=tail;const hu=b.settle<.4?sm(.36,.07,b.settle):0;if(hu>0){b.fd=Math.min(F,1-.86*hu);b.F=b.fd}   // 닿은 뒤 잠깐 날개를 치켜든 채 멈췄다가 접는다
   b.tpt=-.12*cr+(b.sp===1?.10*Math.max(0,Math.sin(T*1.7+b.seed*30))**8:0);b.a1=1.0*hu;b.a2=.75*hu;b.tw=b.bend=0}}
  // ---------- 날고 있다
 const settleIn=(function(b,dt){const s=b.s;let F=1,A=0,hz=s.hz[1],g1=s.g[0],g2=s.g[1],pit=b.pit,tail=0;const k=cl(b.t/b.T),k2=k*k,k3=k2*k,h1=2*k3-3*k2+1,h2=k3-2*k2+k,h3=-2*k3+3*k2,h4=k3-k2,d1=(6*k2-6*k)/b.T,d2=(3*k2-4*k+1),d3=-d1,d4=(3*k2-2*k);
   if(b.per?.b!==b){b.st=2;b.t=.5;return false}
   b.p.set(0,0,0).addScaledVector(b.p0,h1).addScaledVector(b.v0,b.T*h2).addScaledVector(b.p1,h3).addScaledVector(b.v1,b.T*h4);b.v.set(0,0,0).addScaledVector(b.p0,d1).addScaledVector(b.v0,d2).addScaledVector(b.p1,d3).addScaledVector(b.v1,d4);
   if(k<1)b.p.y+=hopSag(b,k);const e=sm(b.hop?.35:.55,.95,k);if(hyp(b.v.x,b.v.z)>.25)turnTo(b,Math.atan2(b.v.x,b.v.z),dt,9);pit=(1-e)*Math.atan2(b.v.y,hyp(b.v.x,b.v.z)+.8)*.7+e*(b.sp===2?.75:.98);b.pit+=(pit-b.pit)*(1-Math.exp(-dt*12));F=.04;A=(b.hop?.95:.35)+(.95-(b.hop?.95:.35))*e;if(b.sp===2)A*=.8;hz=s.hz[0]*(.75+.25*e);tail=.15+.85*e;b.leg=s.h*sm(.55,.85,k);b.tpt=-.55*e;g1=.12+.25*e;g2=g1;
   if(k>=1){b.settle=0;const q=b.per;b.st=0;b.p.copy(b.p1);b.v.set(0,0,0);b.wx=b.wz=b.wh=0;b.act=rr(1.2,4);b.mode='';b.look=.3;b.leg=s.h;b.ty=b.tp=0;b.bp=0}
   FL_[0]=F;FL_[1]=A;FL_[2]=hz;FL_[3]=g1;FL_[4]=g2;FL_[5]=tail;return true});
 const cruise=(function(b,dt){const s=b.s,r=b.r;let F=1,A=0,hz=s.hz[1],g1=s.g[0],g2=s.g[1],pit=b.pit,rol=0,tail=0;const boost=sm(1.15,.35,b.t);   // 처음 1초가 가장 세차다
   if(b.st===3){const q=b.per;if(!q||q.b!==b){b.st=2}else{t1.set(q.x+Math.sin(q.yaw)*2.3,q.y+1.35,q.z+Math.cos(q.yaw)*2.3);t2.copy(t1).sub(b.p);const d=t2.length();b.a.copy(t2).multiplyScalar(Math.min(s.v,2.8+d*1.1)/Math.max(d,.1)).sub(b.v).multiplyScalar(3.4);if(d<1.5||b.t>12){glide(b,q,false);bird(b,0);return false}}}
   if(b.st===2&&b.cr){t2.copy(b.cx).sub(b.p);const d=t2.length();if(d<2.2||b.t>1.9)b.cr=0;b.a.copy(t2).multiplyScalar(s.v*1.12/Math.max(d,.1)).sub(b.v).multiplyScalar(3.6);b.a.y+=boost*3}
   else if(b.st===2)circle(b,dt,boost);
   if(b.st===2)skirt(b);
   const l=b.a.length(),mx=s.turn*(1+boost*.6);if(l>mx)b.a.multiplyScalar(mx/l);b.v.addScaledVector(b.a,dt);{const k=dt*(b.sp===1?2.6:1.7);b.v.x+=b.aX*k;b.v.y+=b.aY*k;b.v.z+=b.aZ*k}
   // 치고 미끄러지는 박자
   b.gt-=dt;if(b.gt<=0){b.gm^=1;const q=b.gm?s.gl:s.fl;b.gt=rr(q[0],q[1])*(b.gm&&b.v.y>1?.4:1)}const need=boost>.05||b.v.y>1.5||b.st===3&&b.t<.4;if(need)b.gm=0;
   if(b.sp===1&&!boost)b.v.y+=(b.gm?-5.2:3.2)*dt;b.p.addScaledVector(b.v,dt);shy(b,dt);
   const hv=hyp(b.v.x,b.v.z);if(hv>.4)turnTo(b,Math.atan2(b.v.x,b.v.z),dt,boost>.3?6:11);
   const al=b.a.x*Math.cos(b.yaw)-b.a.z*Math.sin(b.yaw);rol=-Math.atan(al/9.8)*(1-boost*.6);b.rol+=(cl(rol,-1.15,1.15)-b.rol)*(1-Math.exp(-dt*6.5));
   pit=Math.atan2(b.v.y,hv+1.2)*.75+boost*.55+.05;b.pit+=(pit-b.pit)*(1-Math.exp(-dt*9));
   A=boost>.0?s.A[1]+(s.A[0]-s.A[1])*boost:b.gm?0:s.A[1]*(.85+.3*cl(b.v.y*.3+.3));hz=s.hz[1]+(s.hz[0]-s.hz[1])*boost;F=b.gm?(b.sp===1?.86:.07+.06*Math.abs(b.rol)):.02;tail=boost*.75+Math.abs(b.rol)*.30+.05;b.leg*=Math.exp(-dt*(b.t<.18?2:16));b.tpt=boost*-.18;if(b.t<.12&&b.leg>.02)b.leg=s.h*(1+.5*b.t/.12);if(!b.gm){g1=.10;g2=.10}
   b.hy+=(cl(-b.rol*.25,-.4,.4)-b.hy)*(1-Math.exp(-dt*8))
   FL_[0]=F;FL_[1]=A;FL_[2]=hz;FL_[3]=g1;FL_[4]=g2;FL_[5]=tail;return true});
 const circle=(function(b,dt,boost){const s=b.s,r=b.r,o=r.o,th=r.th+b.lag*(1+6.5*r.tr),ko=1-.68*r.tr;ringAt(r,th,t1);const h=T*.35+b.seed*40;t1.x+=(b.off.x*2.4+Math.sin(h)*1.1)*ko;t1.y+=(b.off.y*2.2+Math.sin(h*1.3+2)*.7)*ko;t1.z+=(b.off.z*2.4+Math.cos(h*.9)*1.1)*ko;t2.copy(t1).sub(b.p);const d=t2.length();t2.multiplyScalar(1/Math.max(d,.1));
    const tx=-Math.sin(th)*r.w,tz=-Math.cos(th)*r.w,k=cl(d/5);b.a.set(t2.x*(.35+k)+tx*(1.2-k*.7),t2.y*(.5+k),t2.z*(.35+k)+tz*(1.2-k*.7));
    // 이웃 따르기: 떨어지기, 방향 맞추기, 모이기
    if((fr+b.id)%3===0){let n=0,ax=0,ay=0,az=0,cx=0,cy=0,cz=0,sx=0,sy=0,sz=0;const px=b.p.x,py=b.p.y,pz=b.p.z,sp=b.L*3.6;for(let i_=0;i_<r.birds.length;i_++){const m=r.birds[i_];if(m===b||m.st!==2)continue;const x=px-m.p.x,y=py-m.p.y,z=pz-m.p.z,q=x*x+y*y+z*z;if(q>30)continue;n++;ax+=m.v.x;ay+=m.v.y;az+=m.v.z;cx-=x;cy-=y;cz-=z;if(q<sp*sp){const d=Math.sqrt(q),f=(1-d/sp)*1.5/Math.max(d,.08);sx+=x*f;sy+=y*f;sz+=z*f}}
     if(n){const f=.45/n/s.v,g=.07/n;sx+=ax*f+cx*g;sy+=ay*f+cy*g;sz+=az*f+cz*g}b.nx=sx;b.ny=sy;b.nz=sz}b.a.x+=b.nx;b.a.y+=b.ny;b.a.z+=b.nz;
    const l=b.a.length()||1,vv=s.v*(d>7?1.55:1)*(1+.12*Math.sin(T*.7+b.seed*20))*(1-.35*boost);b.a.multiplyScalar(vv/l).sub(b.v).multiplyScalar(d>7?3:2.1);b.a.y+=boost*5.5;if(boost>0){const f=1-boost*.75;b.a.x*=f;b.a.z*=f}
    // 멈출 때가 되면 제 자리 앞을 지날 때 하나씩 빠져나온다
    if(b.t>3&&T-r.scare>r.calm&&!r.beam&&rnd()<dt*(b.sp===2?.10:.75)){const q=pick(b);if(q&&Math.abs(wrap(q.g-r.th-b.lag*(1+6.5*r.tr)))<.9){free(b);b.per=q;q.b=b;b.st=3;b.t=0}}});
 // 벽과 나무를 비켜 간다
 const skirt=(function(b){const r=b.r;if((fr+b.id)%3===0){const f=b.cr?.18:.42,c=room(r.z,b.p.x+b.v.x*f,b.p.y+b.v.y*f,b.p.z+b.v.z*f),n=r.sp===1?1.5:2.6;if(c<n){const k=(n-c)*(r.sp===1?9:11)/(hyp(gX,gY,gZ)+.2);b.ox=gX*k;b.oy=gY*k+(n-c)*2;b.oz=gZ*k}else b.ox=b.oy=b.oz=0}b.a.x+=b.ox;b.a.y+=b.oy;b.a.z+=b.oz});
 // 날갯짓과 고개
 const flap=(function(b,dt){const F=FL_[0],A=FL_[1],hz=FL_[2],g1=FL_[3],g2=FL_[4],tail=FL_[5];
  b.hp+=(b.pit*.55-b.hp)*(1-Math.exp(-dt*14));if(b.st===4)b.hp=Math.max(b.hp,b.pit*.8);
  // 날갯짓 한 번: 내려칠 때 곧게 펴 뒤로 비틀고, 올릴 때 손목을 접는다
  b.A+=(A-b.A)*(1-Math.exp(-dt*(A>b.A?26:9)));b.F+=(F-b.F)*(1-Math.exp(-dt*(F<b.F?30:16)));b.ph=(b.ph+dt*hz*2*PI)%(2*PI);b.g1=(b.g1??0)+(g1-(b.g1??0))*(1-Math.exp(-dt*7));b.g2=(b.g2??0)+(g2-(b.g2??0))*(1-Math.exp(-dt*7));
  const c=Math.cos(b.ph),sn=Math.sin(b.ph),up=Math.max(0,-Math.sin(b.ph-.25)),A_=b.A;b.a1=b.g1+A_*(c*.92+.10);b.a2=b.g2+A_*1.28*Math.cos(b.ph-.62)+A_*.04;b.fd=Math.min(1,b.F+(1-b.F)*(.50*Math.min(A_,1)*up));b.tw=.50*A_*Math.sin(b.ph-.35);b.bend=.62*A_*Math.sin(b.ph-.45)+.10;b.phi=-A_*c*.055*b.L*(b.sp===2?1.2:1);b.tl=tail});
 // 날개가 화면을 가리지 않게 눈 둘레 3 m 를 비켜 간다
 const shy=(b,dt)=>{b.rm=Math.min(3.1,b.rm+dt*5);const x=b.p.x-eye.x,y=b.p.y-eye.y,z=b.p.z-eye.z,d=hyp(x,y,z);if(d>5)return;if(d>b.rm){const f=(5-d)*dt*5/d;b.v.x+=x*f;b.v.z+=z*f;b.v.y+=Math.abs(y)*f*.5;return}const k=b.rm/Math.max(d,.2)-1;b.p.x+=x*k;b.p.y+=y*k;b.p.z+=z*k;const n=(b.v.x*x+b.v.y*y+b.v.z*z)/(d*d+.01);if(n<0){b.v.x-=x*n;b.v.y-=y*n;b.v.z-=z*n}},quat=b=>{const a=-b.pit*.5,c=b.yaw*.5,e=b.rol*.5,x=Math.cos(a),X=Math.sin(a),y=Math.cos(c),Y=Math.sin(c),z=Math.cos(e),Z=Math.sin(e);b.qx=X*y*z+x*Y*Z;b.qy=x*Y*z-X*y*Z;b.qz=x*y*Z-X*Y*z;b.qw=x*y*z+X*Y*Z};
 const hopSag=(b,k)=>0,step_=(b,d)=>{const x=b.wx+Math.sin(b.yaw)*d,z=b.wz+Math.cos(b.yaw)*d;if(hyp(x,z)>1.5)return;const f=act.floor(b.per.x+x,b.per.z+z,b.per.y),f0=b.per.f??=act.floor(b.per.x,b.per.z,b.per.y)??b.per.y;if(f==null||Math.abs(f-f0)>.07)return;b.wx=x;b.wz=z;b.wh=(b.wh||0)+(f-f0-(b.wh||0))*.2},turnTo=(b,a,dt,k)=>{b.yaw+=wrap(a-b.yaw)*(1-Math.exp(-dt*k))};
 const SH=[];let ch=0,blew=false;function birds(dt){{const c=act.charge||0;blew=ch>.35&&c<.05;ch=c<.05?0:Math.max(ch,c)}SH.length=0;beg(BN);beg(BF);let near=0;const far2=dt>.025?1:2,far3=dt>.025?2:3;   // 멀거나 등 뒤에 있는 새는 두세 장에 한 번 셈하고 그 사이는 빠르기대로 이어 그린다. 차례는 새마다 어긋난다
  const under=act.cur==='cistern'||act.cur==='ice'&&eye.x<20;
  for(let i_=0;i_<R.length;i_++){const r=R[i_];const d=r.c.distanceTo(eye),z=act.Z[r.z];r.on=!under&&d<(r.sp===1?48:105)&&!!(z.group?.visible||z.proxy?.visible);if(!r.on)continue;
   let fly=0;for(let j_=0;j_<r.birds.length;j_++)if(r.birds[j_].st>1)fly++;r.fly=fly;r.big+=((r.bigT>T?1:0)-r.big)*(1-Math.exp(-dt*.8));if(r.i===4&&fin)r.beam=sm(1.5,9,T-fin);
   if(r.i===2)r.tr=wokeAt>0&&T-wokeAt<16?spirit:Math.max(0,r.tr-dt*.3);   // 건너편 무리도 깨는 순간에는 날아와 한참 함께 돈다
   if(r.i===1&&spirit>.02){r.tr=spirit;if(wokeAt<0&&!r.home){for(const b of r.birds)if(b.st===0){const q=r.p.find(q=>q.t&&!q.b);if(q&&b.id%3){free(b);sit(b,q,true)}}}r.home=1;
    // 깬 나무에서는 서넛이 번갈아 가지를 떠나 둘레를 돌고 돌아온다
    r.tl-=dt;if(r.tl<0&&spirit>.6){r.tl=rr(4,7);const b=r.birds[Math.floor(rnd()*r.birds.length)];let n=0;for(const m of r.birds)if(m.st===0&&m.p.distanceTo(b.p)<9&&n<6)scare(m,.1+n++*.2);if(!fly){r.scare=T;r.calm=rr(5,8)}}}
   const o=r.o,b_=r.beam?13:(o.rx+o.ry)/2*(1+.35*r.big);r.th+=r.w*dt*SP[r.sp].v*.92/b_;
   // 평소에도 갈매기 몇은 늘 떠 있고, 비둘기 떼는 이따금 스스로 한 바퀴 돈다
   if(r.sp===2&&!fin&&act.woke?.('light'))fin=T-30;   // 이미 켠 등대로 다시 연 세계
   if(r.sp===2&&fly<(fin?12:5)&&rnd()<dt*(fin?3:.5)){const b=r.birds[Math.floor(rnd()*r.birds.length)];if(b.st===0&&(fin||b.settle>12))scare(b,.1)}if(r.sp!==2&&!fly&&rnd()<dt/75&&!first){const b=r.birds[Math.floor(rnd()*r.birds.length)];let n=0;for(const m of r.birds)if(m.st===0&&m.p.distanceTo(b.p)<5&&n++<7)scare(m,m.p.distanceTo(b.p)/9);r.scare=T-4;r.calm=rr(9,13)}
   // 떼의 고리를 걷는 이의 눈앞 하늘로 살짝 끌어온다(트인 만큼만)
   if(r.scare>T-14&&fly){t1.copy(dir);t1.y=0;t1.normalize().multiplyScalar(17).add(eye);t1.y=eye.y+6.8;t1.x-=r.o.x;t1.y-=r.o.y;t1.z-=r.o.z;t1.clampLength(0,r.i===3&&r.bigT>T?15:r.sl);r.sh.lerp(t1,1-Math.exp(-dt*2.2))}else r.sh.multiplyScalar(Math.exp(-dt*.25));
   r.call-=dt;if(r.call<0){r.call=r.sp===2?rr(5,14):rr(6,18);const b=r.birds[Math.floor(rnd()*r.birds.length)];if(b.p.distanceTo(eye)<60){act.sfx(r.sp===2?'gull':'bird_call',{pos:b.p,gain:.5,pitch:r.sp===1?1.35:1});if(b.st===0){b.mode='bow';b.mt=.9}}}
   if(blew){van(r,eye,.05);if(T-r.van<.1){r.scare=T;r.calm=rr(8,12)}}   // 모은 숨을 놓는 순간 곁의 몇 마리가 먼저 뜬다
   for(let j_=0;j_<r.birds.length;j_++){const b=r.birds[j_];const dd=b.p.distanceTo(eye);
    // 겁: 빠르게 다가올수록 멀리서 알아챈다. 가만히 서 있으면 곁에 와 앉는다
    if(b.st===0&&!first){const lim=(1.05+spd*1.75)*b.s.fear*b.nerve*(still>2?.8:1);if(dd<lim&&(spd>.35||dd<1.0))alarm(b,eye,spd>2.2);else if(dd<lim*1.7&&spd>.6&&b.mode!=='brace'){b.mode='brace';b.mt=.9;b.ty=wrap(Math.atan2(eye.x-b.p.x,eye.z-b.p.z)-b.yaw)}}
    const see=(b.p.x-eye.x)*dir.x+(b.p.y-eye.y)*dir.y+(b.p.z-eye.z)*dir.z>-1.5*b.L-.2;b.sk+=dt;b.far=b.st===0&&dd>9&&b.settle>2;
    if(b.st>1?b.st===4||dd<16&&see||(fr+b.id)%(see?dd>32?far3:far2:far3+1)===0:b.st>0||b.settle<2||b.sk>(!see?.6:dd>9?(b.mode==='walk'?.1:.42)+b.seed*.1:.03)){bird(b,b.sk);b.sk=0;quat(b)}if(!see)continue;
    const nr=dd<8.5&&near<10;if(nr){near++;if(b.st<2)SH.push(b)}const j=slot(nr?BN:BF);if(j<0)continue;const e=b.st>1?b.sk:0;W[j]=b.p.x+b.v.x*e;W[j+1]=b.p.y+b.phi+b.v.y*e;W[j+2]=b.p.z+b.v.z*e;W[j+3]=b.L;W[j+4]=b.qx;W[j+5]=b.qy;W[j+6]=b.qz;W[j+7]=b.qw;W[j+8]=b.a1;W[j+9]=b.a2;W[j+10]=b.fd;W[j+11]=b.tl;W[j+12]=b.sp+Math.min(b.seed,.995);W[j+13]=b.hy;W[j+14]=b.hp+(b.st<2?b.pit*.92-(b.mode==='peck'?b.pit*.3:0):0);W[j+15]=b.leg;W[j+16]=b.tw;W[j+17]=b.bend;W[j+18]=b.tpt||0;W[j+19]=Math.min(1.3,r.amb*(b.st>1&&r.sp===1?2.6:1))+(b.far?2:0)}}
  end(BN);end(BF)}
 // ---------- 물고기
 const POOLS=[{z:'gorge',wl:25.702,n:13,cave:0,dep:[.13,.46],c:V(177.4,0,-75.9),rx:4.4,ry:3.7,L:[.34,.54],bad:[[174.2,-73.4,1.9]]},{z:'cistern',wl:18,n:13,cave:1,dep:[.14,.5],c:V(249,0,-58),L:[.32,.5],bad:[[254.2,-61.9,3.9]],wp:[[243.5,-63.8],[246,-59.8],[250.6,-55.2],[258.5,-55.4],[262.8,-60.5],[260,-64.8],[250,-65.2]]}],FISH=[];
 for(const P of POOLS){P.t=V(P.c.x,0,P.c.z);P.nx=0;P.wi=2;P.rise=rr(3,8);P.jump=rr(16,30);P.f=[];for(let i=0;i<P.n;i++){const a=rr(0,6.28),l=Math.sqrt(rnd())*1.8,f={P,x:P.c.x+Math.cos(a)*l,z:P.c.z+Math.sin(a)*l,y:0,yaw:a,v:.25,ph:rnd()*6.28,bend:0,tb:0,d:rr(P.dep[0],P.dep[1]),td:0,L:rr(P.L[0],P.L[1]),seed:rnd(),am:.4,fear:0,del:-1,fx:0,fz:0,lit:0,air:0,vy:0,pit:0,cb:0,fw:rr(1,9),ft:9,fk:.4,pow:1};f.td=f.d;real(f);P.f.push(f);FISH.push(f)}if(P.wp){P.t.set(P.wp[2][0],0,P.wp[2][1]);for(const f of P.f){f.x=P.t.x+rr(-1.6,1.6);f.z=P.t.z+rr(-1.2,1.2)}}}
 let mine=false;const ring=(x,z,a)=>{mine=true;act.drop(x,z,a);mine=false};
 const spook=(P,x,z,k,n=0)=>{for(const f of P.f){const d=hyp(f.x-x,f.z-z);if(d<1.6+3.4*k&&f.air<=0){f.del=.02+d*.035+rnd()*.07;f.fx=x;f.fz=z;f.pow=cl(1.25-d/(1.8+3.6*k),.35,1)}}P.calm=T+rr(3,5)};
 // 물결의 앞머리(field.js 의 ripple 과 같은 빠르기)가 닿는 물고기는 몸을 눕혀 옆구리를 번쩍인다
 const glint=(P,x,z,a)=>{const c=.55+.25*Math.min(a,1),m=2.+3.5*Math.min(a,1);for(const f of P.f){const d=hyp(f.x-x,f.z-z);if(d<m&&f.air<=0){f.fw=d/c;f.fk=cl(1.3-d/m*.6)}}};
 act.on('drop',({x,z,amp})=>{if(amp>.1)for(const P of POOLS)if(P.on&&hyp(x-P.c.x,z-P.c.z)<16)glint(P,x,z,amp);if(mine)return;for(const P of POOLS)if(P.on&&hyp(x-P.c.x,z-P.c.z)<16)spook(P,x,z,amp)});
 act.on('gust',({o,s})=>{for(const P of POOLS)if(P.on&&s>.3&&hyp(o.x-P.c.x,o.z-P.c.z)<9+8*s)act.after(.25,()=>spook(P,o.x,o.z,s*1.6))});
 function fish(dt){beg(FI);let P=null;for(let i_=0;i_<POOLS.length;i_++){const q=POOLS[i_],me=!P&&q.z===act.cur;q.on=me&&hyp(eye.x-q.c.x,eye.z-q.c.z)<(q.cave?26:24)&&eye.y>q.wl;if(me)P=q}
  if(P?.on){UN.cave.value=P.cave;const s0=act.Z.cistern?.fx?.spot;if(P.cave&&s0)UN.spot.value.copy(s0);const near=hyp(eye.x-P.t.x,eye.z-P.t.z);
   // 무리의 가운데: 가만히 서 있으면 호기심에 이쪽 물가로 온다
   P.nx-=dt;if(P.nx<0||hyp(P.t.x-P.gx,P.t.z-P.gz)<.4){P.nx=rr(6,12);if(P.wp){P.wi=(P.wi+(rnd()<.7?1:P.wp.length-1))%P.wp.length;P.gx=P.wp[P.wi][0];P.gz=P.wp[P.wi][1]}else{const a=rr(0,6.28),l=Math.sqrt(rnd())*.6;P.gx=P.c.x+Math.cos(a)*P.rx*l;P.gz=P.c.z+Math.sin(a)*P.ry*l}
    if(still>2&&near<13){if(P.wp){let m=1e9;for(const w of P.wp){const d=hyp(w[0]-eye.x,w[1]-eye.z);if(d<m){m=d;P.gx=w[0];P.gz=w[1]}}P.nx=5}else{const x=eye.x-P.c.x,z=eye.z-P.c.z,l=hyp(x/P.rx,z/P.ry)||1,k=Math.min(1,l)*.72/l;P.gx=P.c.x+x*k;P.gz=P.c.z+z*k;P.nx=5}}}
   {const x=P.gx-P.t.x,z=P.gz-P.t.z,l=hyp(x,z)||1;P.t.x+=x/l*Math.min(l,.62*dt);P.t.z+=z/l*Math.min(l,.62*dt)}
   if(spd>1.2)for(const f of P.f)if(f.del<0&&f.fear<.3&&hyp(f.x-eye.x,f.z-eye.z)<1.4+spd*1.1){spook(P,eye.x,eye.z,.55);break}
   P.rise-=dt;if(P.rise<0){P.rise=rr(5,12);const f=P.f[Math.floor(rnd()*P.n)];if(f.fear<.1){f.up=1.6;f.td=.06}}P.jump-=dt;if(P.jump<0){P.jump=rr(30,60);const f=P.f[Math.floor(rnd()*P.n)];if(f.fear<.1&&!P.cave){f.up=0;f.leap=.9;f.td=.5}}
   for(let i_=0;i_<P.f.length;i_++){const f=P.f[i_];let ax=0,az=0;
    if(f.air>0){f.vy-=9.8*dt;f.y+=f.vy*dt;f.x+=Math.sin(f.yaw)*f.v*dt;f.z+=Math.cos(f.yaw)*f.v*dt;f.pit=Math.atan2(f.vy,f.v+.4);f.ph+=dt*34;f.am=1.1;if(f.y<P.wl-.12){f.air=0;f.d=P.wl-f.y;f.td=.7;ring(f.x,f.z,.75);act.sfx('fish_jump',{pos:t1.set(f.x,P.wl,f.z),gain:.7});act.fx.emit({pos:t1,vel:t2.set(0,1.7,0),n:30,kind:2,spread:.8,size:.008,jitter:.08})}}
    else{
     if(f.del>=0){f.del-=dt;if(f.del<0){const a=Math.atan2(f.x-f.fx,f.z-f.fz)+rr(-.7,.7);f.fear=1;f.tb=a;f.cb=.14;f.bend=wrap(a-f.yaw)>0?1:-1;f.v=.2;f.td=cl(f.d+.35,P.dep[0],P.dep[1]);f.up=0;f.ft=0;f.fk=1}}
     if(f.cb>0){f.cb-=dt;f.yaw+=wrap(f.tb-f.yaw)*(1-Math.exp(-dt*24));if(f.cb<=0)f.v=2.9*(f.pow||1)}   // 몸을 C 자로 굽혔다가 튕겨 나간다
     else{f.bend*=Math.exp(-dt*10);f.fear=Math.max(0,f.fear-dt*.38);const x=P.t.x-f.x,z=P.t.z-f.z,d=hyp(x,z)||1,k=(f.fear>.45?0:cl(d/2.4))*(1-f.fear);ax=x/d*k;az=z/d*k;const o=T*.35+f.seed*50;ax+=Math.sin(o)*.35+Math.sin(f.yaw)*.9;az+=Math.cos(o*1.2)*.35+Math.cos(f.yaw)*.9;
      for(let j_=0;j_<P.f.length;j_++){const m=P.f[j_];if(m===f)continue;const x=f.x-m.x,z=f.z-m.z,q=x*x+z*z;if(q>2.2)continue;const l=Math.sqrt(q)||.01;if(l<.42){ax+=x/l*(1-l/.42)*1.3;az+=z/l*(1-l/.42)*1.3}else{ax+=Math.sin(m.yaw)*.10*(1-f.fear);az+=Math.cos(m.yaw)*.10*(1-f.fear)}}
      if(P.rx){const x=(f.x-P.c.x)/P.rx,z=(f.z-P.c.z)/P.ry,l=hyp(x,z);if(l>.8){ax-=x/l*(l-.8)*9;az-=z/l*(l-.8)*9}}else{const x=f.x-251,z=f.z+59.3,ex=Math.max(0,Math.abs(x)-13),ez=Math.max(0,Math.abs(z)-5.9);ax-=Math.sign(x)*ex*3;az-=Math.sign(z)*ez*3}
      for(let j_=0;j_<P.bad.length;j_++){const w=P.bad[j_];const x=f.x-w[0],z=f.z-w[1],l=hyp(x,z)||.1;if(l<w[2]+.7){ax+=x/l*(w[2]+.7-l)*3;az+=z/l*(w[2]+.7-l)*3}}
      if(P.wp)for(let i=236.5;i<266;i+=6){const x=f.x-i-1.6,z=f.z+57.6,l=hyp(x,z)||.1;if(l<1.5){ax+=x/l*(1.5-l)*4;az+=z/l*(1.5-l)*4}}
      const ty=wrap(Math.atan2(ax,az)-f.yaw),tr=cl(ty*2.6,-2.2-f.v*1.5,2.2+f.v*1.5);f.yaw+=tr*dt;f.bend+=(cl(tr*.22,-.6,.6)-f.bend)*(1-Math.exp(-dt*6));const vt=(.20+.10*Math.sin(T*.6+f.seed*30)+.25*k)*(1+f.fear*1.5);f.v+=(vt-f.v)*(1-Math.exp(-dt*(f.v>vt?1.7:2.5)))}
     f.x+=Math.sin(f.yaw)*f.v*dt;f.z+=Math.cos(f.yaw)*f.v*dt;f.d+=(f.td-f.d)*(1-Math.exp(-dt*(f.leap?5:1.2)));f.y=P.wl-f.d;f.pit+=((f.td<f.d-.05?.35:f.td>f.d+.05?-.25:0)-f.pit)*(1-Math.exp(-dt*3));
     f.ph+=dt*(5+f.v*13);f.am+=(cl(.35+f.v*.55,0,1.25)-f.am)*(1-Math.exp(-dt*8));
     if(f.up>0){f.up-=dt;if(f.d<.10){f.up=0;f.td=rr(P.dep[0],P.dep[1]);ring(f.x+Math.sin(f.yaw)*.15,f.z+Math.cos(f.yaw)*.15,.16)}}
     if(f.leap>0){f.leap-=dt;if(f.leap<=0){f.leap=0;f.air=1;f.vy=2.6;f.v=1.1;f.y=P.wl-.1;ring(f.x,f.z,.45);act.fx.emit({pos:t1.set(f.x,P.wl,f.z),vel:t2.set(0,1.3,0),n:18,kind:2,spread:.55,size:.007,jitter:.06})}}else if(!(f.up>0)&&rnd()<dt*.12&&f.fear<.1)f.td=rr(P.dep[0],P.dep[1])}
    f.fw-=dt;f.ft+=dt;if(f.fw<0){f.fw=rr(5,16);if(f.ft>.5){f.ft=0;if(f.fear<.1&&f.bend<.3)f.bend=.35}else f.fk=.55}else if(f.ft>1.2)f.fk=.6;
    f.lit+=((P.cave?.40+.62*f.fear+.18*Math.sin(T*1.57+f.seed*3):0)-f.lit)*(1-Math.exp(-dt*(f.fear>.5?14:1.4)));
    const j=slot(FI);if(j<0)continue;W[j]=f.x;W[j+1]=f.y;W[j+2]=f.z;W[j+3]=f.L;W[j+4]=f.yaw;W[j+5]=f.ph%6.28318;W[j+6]=f.am;W[j+7]=f.bend*.9;W[j+8]=Math.floor(30*f.fk*(f.ft<.07?f.ft/.07:Math.exp(-(f.ft-.07)*4)))+Math.min(f.seed,.99);W[j+9]=f.lit;W[j+10]=P.wl;W[j+11]=f.pit}}
  end(FI)}
 // ---------- 나비: 치고 미끄러지며 위아래로 출렁인다. 꽃이나 볕 든 땅에 앉고, 가만히 서 있는 이에게 다가온다
 let fr=0;const ST={};for(const k in SITES){const f=a=>{const o=[];for(let i=0;i<a.length;i+=3)o.push(V(a[i]/100,a[i+1]/100,a[i+2]/100));return o};ST[k]={f:f(SITES[k].f),g:f(SITES[k].g),m:f(PATHS[k]),s:[]}}
 const shafts=()=>{const z=act.Z.forest?.fx,a=z?.info?.shafts;if(!a||ST.forest.key===a)return;ST.forest.key=a;ST.forest.s=[];for(let i=0;i<a.length;i+=4)ST.forest.s.push(V(a[i],a[i+1],a[i+2]))};
 const FLY=Array.from({length:14},(_,i)=>({k:[0,1,2,0,2,1,0,2][i%8],p:V(0,-99,0),v:V(),g:V(),yaw:0,rol:0,pit:.3,ph:rnd()*6,st:0,t:0,gl:0,L:rr(.034,.046)*(i%8===2||i%8===4?1.12:1),seed:rnd(),home:null,a:0,near:0,zn:'',wt:0})).map(real),tmpS=[];
 const place=(z,lo,hi)=>{const Q=ST[z];tmpS.length=0;for(const L of[Q.f,Q.s])for(const q of L){const d=q.distanceTo(eye);if(d>lo&&d<hi)tmpS.push(q)}return tmpS.length?tmpS[Math.floor(rnd()*tmpS.length)]:null};
 const inZone=()=>{const c=act.cur;return(c==='forest'||c==='ruins')&&act.Z[c].group?.visible?c:null};
 // 눈앞의 트인 땅에 내려앉는다(풀숲 속은 보이지 않는다)
 function perchNear(f,z){let o=null,m=1e9;const hx=hyp(dir.x,dir.z)||1;for(const q of ST[z].m){const x=q.x-eye.x,zz=q.z-eye.z,d=hyp(x,zz);if(d<1.||d>3.2||eye.y-q.y>2.4)continue;let c=(x*dir.x+zz*dir.z)/d/hx;if(c<.72)continue;let near=0;for(const g of FLY)if(g!==f&&g.near&&g.g.distanceTo(q)<.35)near=3;const s=Math.abs(d-1.7)+near+rr(0,.8);if(s<m){m=s;o=q}}
  if(o){f.g.copy(o);f.g.y+=.012;return f.g}
  for(let i=0;i<6;i++){const a=Math.atan2(dir.x,dir.z)+rr(-.4,.4),d=rr(1.3,2.2),x=eye.x+Math.sin(a)*d,zz=eye.z+Math.cos(a)*d,y=act.floor(x,zz,eye.y-1.65);if(y!=null)return f.g.set(x,y+.012,zz)}return null}
 function flies(dt){beg(FL);const z=inZone();shafts();let calls=0;if(z)for(let i_=0;i_<FLY.length;i_++)if(FLY[i_].near)calls++;
  if(z)for(let i_=0;i_<FLY.length;i_++){const f=FLY[i_];let d=f.p.distanceTo(eye);
   if(f.zn!==z||d>30||d>15&&t1.copy(f.p).sub(eye).dot(dir)<0&&rnd()<dt*.4){const h=place(z,first||f.zn!==z?2.5:9,20);if(!h)continue;f.zn=z;f.home=h;f.p.copy(h);f.p.y+=rr(.3,1.2);f.st=0;f.t=rr(1,6);f.near=0;f.g.copy(h);d=f.p.distanceTo(eye)}
   f.t-=dt;act.windAt(f.p,wind);const w=wind.length();
   if(f.near&&spd>.5){f.near=0;if(f.st===1&&d<2.2){f.st=0;f.t=rr(2,5)}}
   if(!f.near&&still>2.2&&calls<4&&d<16&&rnd()<dt*1.1){if(perchNear(f,z)){f.near=1;f.st=0;f.t=9;f.go=1;f.dn=rr(3.5,8);calls++}}
   if(f.st===1){   // 앉아 볕을 쬔다: 날개를 모았다 펴기를 천천히
    if(w>.35||spd>.5&&d<1.5||f.t<0&&!f.near||f.near&&f.t<-14){f.st=0;f.go=0;f.near=0;f.t=rr(3,8);f.v.set(rr(-.3,.3),1.1,rr(-.3,.3));f.gl=0}
    const o=(T*.23+f.seed*3)%1,open=sm(.0,.22,o)*sm(.62,.38,o);f.a+=((1.42-1.18*open)-f.a)*(1-Math.exp(-dt*7));f.pit+=(.08-f.pit)*(1-Math.exp(-dt*9));f.rol*=Math.exp(-dt*9)}
   else{
    if(f.t<0&&!f.go){f.go=1;f.t=9;const q=rnd()<.7?place(z,1.5,18):f.home;f.g.copy(q&&q.distanceTo(f.p)<9?q:f.home);}
    f.wt-=dt;if(f.wt<0){f.wt=rr(.18,.5);f.jx=rr(-1,1);f.jy=rr(-.7,.8);f.jz=rr(-1,1);if(rnd()<.24)f.gl=rr(.12,.34)}
    t1.copy(f.go?f.g:f.home);const dn=f.near&&f.dn>0;if(dn){if(d<4)f.dn-=dt;const a=T*1.1+f.seed*20;t1.copy(eye).addScaledVector(dir,1.3+.3*Math.sin(a*.7));t1.x+=dir.z*.75*Math.sin(a);t1.z-=dir.x*.75*Math.sin(a);t1.y=eye.y-.22+.22*Math.sin(a*1.7+1)}if(!f.go){t1.y+=.9+.5*Math.sin(T*.5+f.seed*9);t1.x+=Math.sin(T*.31+f.seed*30)*1.5;t1.z+=Math.cos(T*.27+f.seed*20)*1.5}t1.sub(f.p);const l=t1.length();if(f.go&&!dn&&l>.5)t1.y+=.35;const k=dn?cl(l/.6,.35,2.2):f.go?cl(l/.5,.12,1):cl(l/1.2);t1.multiplyScalar(1.25/Math.max(l,.05)*k);const j=f.go?cl(l*1.4,0,1):1;
    t1.x+=f.jx*.95*j;t1.y+=f.jy*.8*j;t1.z+=f.jz*.95*j;f.v.x+=(t1.x-f.v.x)*(1-Math.exp(-dt*5));f.v.y+=(t1.y-f.v.y)*(1-Math.exp(-dt*5));f.v.z+=(t1.z-f.v.z)*(1-Math.exp(-dt*5));f.v.addScaledVector(wind,dt*7);
    if(d<.55){t1.copy(f.p).sub(eye).multiplyScalar(dt*6);f.v.add(t1)}
    f.p.addScaledVector(f.v,dt);f.gl-=dt;const hz=f.go&&!dn&&l<.3?11:8.4;f.ph+=dt*hz*6.283;const gl=f.gl>0,c=Math.cos(f.ph);if(!gl)f.p.y-=Math.sin(f.ph)*-.42*dt;const a=gl?.30:.42+.98*c;f.a+=(a-f.a)*(1-Math.exp(-dt*(gl?18:60)));
    const y=Math.atan2(f.v.x,f.v.z),e=wrap(y-f.yaw);f.yaw+=e*(1-Math.exp(-dt*8));f.rol+=(cl(-e*.5+w*Math.sin(T*9+f.seed*9)*.3,-.9,.9)-f.rol)*(1-Math.exp(-dt*7));f.pit+=((.28+.12*c)-f.pit)*(1-Math.exp(-dt*12));
    if(f.go&&!dn&&l<.035){f.st=1;f.p.copy(f.g);f.t=f.near?0:rr(4,14);f.v.set(0,0,0);if(f.near)act.sfx('butterfly',{pos:f.p,gain:.25})}}
   if(d>26)continue;if(f.st===1&&d<5)SH.push(f);eu.set(-f.pit,f.yaw,f.rol);qt.setFromEuler(eu);const n=slot(FL);if(n<0)continue;W[n]=f.p.x;W[n+1]=f.p.y+(f.st===1?.006:0);W[n+2]=f.p.z;W[n+3]=f.L;W[n+4]=qt.x;W[n+5]=qt.y;W[n+6]=qt.z;W[n+7]=qt.w;W[n+8]=f.a;W[n+9]=f.k;W[n+10]=f.seed;W[n+11]=z==='forest'?.95:1.}
  end(FL)}
 // ---------- 날벌레(볕 기둥에서 춤추는 무리)와 반딧불(그늘). 영혼 나무가 깨면 반딧불이 늘어 나무 쪽으로 흐르고 빛이 나무에서 파문처럼 번진다
 const pu=x=>x<.22?x/.22:Math.exp(-(x-.22)*2.1),glow=(f,z)=>{const pr=3.2+2.6*f.seed,b=(T-f.p.distanceTo(TREE)*.085+f.seed*.35)%3.4;return(pu((T+f.ph*3)%pr)*(1-spirit*.75)+pu((b+3.4)%3.4)*spirit*.8+.20*spirit)*sm(0,1.2,f.t)*sm(0,1.6,f.life-f.t)*(z==='ruins'?.75:1)};
 const SW=Array.from({length:5},()=>({c:V(0,-99,0),zn:'',o:V(),v:V(),m:0})),FF=Array.from({length:104},(_,i)=>({p:V(0,-99,0),v:V(),t:0,life:0,g:0,seed:rnd(),orb:i%4<3,zn:'',ph:rr(0,5),r:2.5+3.2*rnd()*rnd()+rr(0,.5),h:.5+3.6*rnd()*rnd()}));let spirit=0,woke=false,wokeAt=0,hum=0;
 act.on('wake',e=>{if(e.id==='gate'&&!e.quick)for(const r of R)if(r.z==='ruins'&&r.on){for(const b of r.birds)if(b.st<2)scare(b,.75+b.p.distanceTo(e.target.pos)/30+rr(0,.45),e.target.pos);r.scare=T;r.calm=rr(13,17);r.bigT=T+15}});   // 물문이 들리는 소리에 마당의 떼가 한꺼번에 떠오른다
 act.on('wake',e=>{if(e.id==='spirit'){woke=true;wokeAt=e.quick?-99:T;if(!e.quick)for(const r of R)if(r.sp===1&&r.on){for(const b of r.birds)if(b.st<2)scare(b,.5+b.p.distanceTo(TREE)/22+rr(0,.5),null);r.scare=T;r.calm=rr(11,14)}}});
 function dots(dt){beg(DT);for(let i_=0;i_<SH.length;i_++){const b=SH[i_];const j=slot(DT);if(j<0)break;const q=b.per;W[j]=b.p.x;W[j+1]=(q?q.y+(b.wh||0):b.p.y)+.012;W[j+2]=b.p.z;W[j+3]=b.L*(q?.46:1.1);W[j+4]=W[j+5]=W[j+7]=0;W[j+6]=q?.62:.4}
  const z=inZone();if(!woke&&act.woke?.('spirit')){woke=true;wokeAt=-99}spirit+=((woke?sm(.3,4,T-wokeAt):0)-spirit)*(1-Math.exp(-dt*2));
  if(z){for(let i_=0;i_<SW.length;i_++){const s=SW[i_];let d=s.c.distanceTo(eye);if(s.zn!==z||d>24||d>12&&t1.copy(s.c).sub(eye).dot(dir)<0){const L=z==='forest'?ST.forest.s:ST.ruins.f;let q=null;for(let i=0;i<8&&!q;i++){const c=L[Math.floor(rnd()*L.length)];if(!c)break;const e=c.distanceTo(eye);if(e>2.5&&e<22&&!SW.some(o=>o!==s&&o.c.distanceTo(c)<3))q=c}if(!q)continue;s.zn=z;s.c.copy(q);s.c.y+=rr(1.1,1.9);if(z==='forest')s.c.addScaledVector(LU.sd.value,1.2);d=s.c.distanceTo(eye);s.m=0}
    s.m=Math.min(1,s.m+dt);act.windAt(s.c,wind);s.v.addScaledVector(wind,dt*5).addScaledVector(s.o,-dt*3).multiplyScalar(Math.exp(-dt*1.6));s.o.addScaledVector(s.v,dt);const sp=s.o.length()*1.6;if(d<20)for(let i=0;i<15;i++){const j=slot(DT);if(j<0)break;W[j]=s.c.x+s.o.x;W[j+1]=s.c.y+s.o.y;W[j+2]=s.c.z+s.o.z;W[j+3]=.0044;W[j+4]=i;W[j+5]=s.m*.8;W[j+6]=0;W[j+7]=sp}}
   const Q=ST[z].g,want=z==='forest'?Math.round(11+93*spirit):Math.round(9+22*spirit),dTree=eye.distanceTo(TREE);
   for(let i=0;i<want;i++){const f=FF[i];f.t+=dt;const orb=f.orb&&spirit>.3&&z==='forest'&&dTree<48;
    if(f.zn!==z||f.t>f.life||f.p.distanceTo(eye)>32&&!orb){let q=null;for(let n=0;n<7&&!q;n++){const c=Q[Math.floor(rnd()*Q.length)],e=c.distanceTo(eye);if(e>1.8&&e<(z==='forest'?21:24))q=c}if(!q){f.life=0;continue}f.zn=z;f.p.copy(q);f.p.x+=rr(-.8,.8);f.p.z+=rr(-.8,.8);f.p.y+=rr(.25,1.7);f.v.set(0,0,0);f.life=rr(13,24);f.t=first?rr(0,6):0;f.by=f.p.y;f.stay=spirit>.05?rr(.1,2):99}
    if((fr+i)%4===0||f.t<=dt){f.tg=glow(f,z);const h=T*.42+f.seed*60;t1.set(Math.sin(h)+.6*Math.sin(h*2.3+1),.55*Math.sin(h*1.4+3),Math.cos(h*.9)+.6*Math.cos(h*2.1)).multiplyScalar(.26);
    if(orb&&f.t>f.stay){const a=T*.17*(1.3-f.r*.08)+f.seed*44,tx=TREE.x+Math.cos(a)*f.r,ty=TREE.y+f.h+.6*Math.sin(T*.3+f.seed*9),tz=TREE.z+Math.sin(a)*f.r;t2.set(tx,ty,tz).sub(f.p);const l=t2.length();t1.addScaledVector(t2,Math.min(2.4,l*.8)/Math.max(l,.05));f.life=Math.max(f.life,f.t+4)}
    else if(spirit>.05&&z==='forest'&&f.t>f.stay){t2.copy(TREE).sub(f.p);t2.y+=1.2;const l=t2.length();t1.addScaledVector(t2,.75/Math.max(l,1));t1.y+=(f.by+.5-f.p.y)*.10}
    const e=f.p.distanceTo(eye);if(e<1.1){t2.copy(f.p).sub(eye);t1.addScaledVector(t2,1.2*(1.1-e))}act.windAt(f.p,wind);f.v.lerp(t1,1-Math.exp(-dt*6.8));f.v.addScaledVector(wind,dt*14.4)}
    f.p.addScaledVector(f.v,dt);
    // 깜빡임: 빨리 켜지고 천천히 진다. 깨어난 뒤에는 나무에서 바깥으로 번지는 차례를 따른다
    f.g+=(f.tg-f.g)*(1-Math.exp(-dt*16));
    if(f.g>.004){const j=slot(DT);if(j<0)break;W[j]=f.p.x;W[j+1]=f.p.y;W[j+2]=f.p.z;W[j+3]=.006+.002*f.seed;W[j+4]=f.g;W[j+5]=W[j+6]=W[j+7]=0}}
   hum-=dt;if(spirit>.5&&hum<0){hum=rr(5,10);act.sfx('firefly',{pos:TREE,gain:.2,pitch:rr(.8,1.3)})}}
  end(DT)}
 return{name:'life',birds:BIRDS,roosts:R,fish:FISH,pools:POOLS,flies:FLY,dots:FF,warm:()=>warm,
  tick(dt,t){T=t;fr++;eye.copy(cam.position);dir.copy(act.dir);ov.copy(eye).sub(old);old.copy(eye);let v=hyp(ov.x,ov.z)/Math.max(dt,.001);if(v>9||dt<=0)v=0;spd+=(v-spd)*(1-Math.exp(-dt*9));still=spd<.15?still+dt:0;light();{const c=act.R.domElement;UN.pxs.value=2*Math.tan(cam.fov*PI/360)/Math.max(c.height,200)}
   birds(dt);fish(dt);flies(dt);dots(dt);first=false;
   if(warm>0){warm--;for(const m of ALL){m.visible=true;m.geometry.instanceCount=Math.max(1,m.n||0)}}}}
}
