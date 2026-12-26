// 굴: 협곡에서 저수조로 드는 굴과 분수실 앞뒤의 굴에는 풀도 물도 없어, 누르든 불든 아무것도 달라지지 않았다. 어두운 굴에서는 숨이 빛이 된다
// 모으면 눈앞의 바닥과 벽의 결이 서서히 밝아지고, 놓으면 그 빛이 굴이 굽은 대로 달려가며 벽을 훑는다. 짧게 누르면 눈앞의 벽만 한 번 숨 쉰다
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export const inCave=(p,z)=>p.x>197&&p.x<231&&p.z>-78&&p.z<-54&&p.y<29&&(z==='gorge'||z==='cistern')||z==='cistern'&&p.x>272&&p.x<305;
export default function(act){const{THREE,PAL}=act,v=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),p=v(),q=v();let hold=null,runs=[];
 // 굴이 굽은 대로 걸을 수 있는 자리를 짚어 간다
 const trace=len=>{const L=[act.pos.clone()];let a=Math.atan2(act.dir.z,act.dir.x),x=act.pos.x,z=act.pos.z,y=act.pos.y;for(let s=0;s<len;s+=.8){let ok=false;for(const e of[0,.2,-.2,.42,-.42,.7,-.7]){const b=a+e,X=x+Math.cos(b)*.8,Z=z+Math.sin(b)*.8,h=act.floor(X+Math.cos(b)*.5,Z+Math.sin(b)*.5,y);if(h==null||Math.abs(h-y)>.9)continue;a=b;x=X;z=Z;y=h;L.push(v(x,y,z));ok=true;break}if(!ok)break}return L};
 const amp=()=>(act.calm?.6:1)*(act.pos.x>272?.6:1);   // 분수실 앞뒤는 볕이 들어 벽이 밝다
 act.on('charge',({k,target})=>{if(target||!inCave(act.pos,act.cur))return;p.copy(act.eye).addScaledVector(act.dir,4.2);p.y=act.pos.y+.5;if(!hold)hold=act.glow({pos:p,r:1.2,amp:.1,vein:2.3,hue:0,secs:.3});hold.pos.lerp(p,.3);hold.r=.9+.9*k;hold.amp=(.12+.45*k)*amp()});
 // 저수조 큰 방에서 짧게 누르면, 손끝의 숨이 앞의 물이나 바닥에 닿아 세 번 튀며 멀어진다(물수제비). 닿은 자리마다 고리와 빛
 const skip=()=>{const l=Math.hypot(act.dir.x,act.dir.z)||1,dx=act.dir.x/l,dz=act.dir.z/l,L=[2.8,4.9,7.6];L.forEach((s,i)=>{const x=act.eye.x+dx*s,z=act.eye.z+dz*s,g=act.floor(x,z,act.pos.y),wet=g==null||g<17.97;if(g!=null&&g>act.pos.y+1)return;const y=wet?18.02:g+.03,A=1-.22*i;act.after(.04+i*.15,()=>{p.set(x,y,z);if(wet)act.drop(x,z,.9*A);act.glow({pos:p,r:.35+.10*s,amp:.42*A*amp(),vein:2.2,hue:0,secs:.22}).stop(1.1);act.fx.emit({pos:p,vel:q.set(dx*.7,1.5*A,dz*.7),n:act.calm?4:12,spread:.5,jitter:.08,kind:wet?2:0,size:.004+.0021*s,life:.8,color:wet?[.22,.40,.40]:PAL.live,alpha:.6});act.sfx(i?'drop':'ripple_chime',{pos:p.clone(),gain:.32*A,pitch:1+.2*i})})})};
 act.on('release',({k})=>{if(!inCave(act.pos,act.cur)){if(act.cur==='cistern'&&k<=.2&&act.pos.x<272&&act.pos.y<20)skip();return}if(hold){hold.stop(.5);hold=null}const L=trace(k>.2?6+22*k:3.2);if(L.length<2){L.push(p.copy(act.eye).addScaledVector(act.dir,1.6).clone())}
  runs.push({L,s:Math.min(k>.2?6:3,L.length-1),k,v:k>.2?6.5+4*k:4,g:act.glow({pos:L[Math.min(k>.2?6:3,L.length-1)],r:k>.2?1.5+.7*k:1.2,amp:(k>.2?.75+.4*k:.5)*amp(),vein:2.2,hue:0,secs:.16})});if(runs.length>2)runs.shift().g.stop(.4);if(k>.2)act.after(.5,()=>act.sfx('ripple_chime',{pos:L.at(-1).clone(),gain:.35,pitch:.5}))});
 return{zones:null,tick(dt){if(hold&&!act.charge){hold.stop(.8);hold=null}
  for(let i=runs.length;i--;){const r=runs[i],n=r.L.length-1;r.s+=dt*r.v/.8;const s=Math.min(r.s,n),j=Math.min(n-1,s|0);r.g.pos.lerpVectors(r.L[j],r.L[j+1],s-j);r.g.pos.y+=.6;
   if(r.k>.2&&!act.calm&&Math.random()<dt*34)act.fx.emit({pos:q.copy(r.g.pos),vel:p.subVectors(r.L[j+1],r.L[j]).multiplyScalar(3).setY(.4),n:4,spread:.7,jitter:.35,kind:0,size:.006+.002*q.distanceTo(act.eye),life:1.6,drag:1.3,grav:-.005,color:PAL.live});
   if(r.s>=n){r.g.stop(r.k>.2?2.2:1.4);runs.splice(i,1)}}}}}
