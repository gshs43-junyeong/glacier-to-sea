// 걷는 이가 스치는 것: 고사리, 넓은잎, 덩굴, 낮은 가지에 몸이 닿는 순간을 알아내 brush 를 알린다. 휘는 모습은 field.js 의 wake 가 맡고, 여기서는 소리와 떨어지는 잎만 부른다(잎은 wind.js 가 날린다)
import {wakeState} from './field.js';
export default function(act){
 const C=1,sets=new Map(),key=(x,z)=>Math.floor(x/C)*4096+Math.floor(z/C);let n=0;
 // 자리(x,y,z,종류)를 1 m 칸에 나눠 담는다. 마지막 값은 마지막으로 스친 시각
 const put=(name,L)=>{if(!L||sets.has(name))return;const H=new Map();H.n=L.length/4;sets.set(name,H);for(let i=0;i<L.length;i+=4){const k=key(L[i],L[i+2]);let c=H.get(k);if(!c)H.set(k,c=[]);c.push(L[i],L[i+1],L[i+2],L[i+3],-9)}n+=H.n};
 // 구역마다 칸을 따로 두어, 구역이 버려지면 그 구역 것만 놓는다(모두 다시 담으면 한 장이 5 ms 넘게 멎는다)
 const raw={};
 let nx=0,quiet=0,hot=0;const p={pos:new act.THREE.Vector3(),dir:new act.THREE.Vector3(),s:0,kind:0};
 return{zones:null,open(k,z){const t=z.fx?.group?.userData.touch;if(t?.length){raw[k]=t;put(k,t)}},close(k){if(raw[k]){delete raw[k];n-=sets.get(k).n;sets.delete(k)}},
  tick(dt,t){if(!raw.tree){const L=act.TR?.group.userData.touch;if(L){raw.tree=L;put('tree',L)}else raw.tree=[]}
   const s=wakeState.s;if(s<.35||t<nx)return;nx=t+.05;const a=act.tour?act.eye:act.pos,y0=act.tour?a.y-1.65:a.y,fx=act.vel.x/(s||1),fz=act.vel.z/(s||1);let hit=0,best=-1,bc=null,m=9;
   for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const H of sets.values()){const c=H.get(key(a.x+i*C,a.z+j*C));if(!c)continue;for(let e=0;e<c.length;e+=5){const x=c[e]-a.x,z=c[e+2]-a.z,h=c[e+1]-y0,k=c[e+3],d=x*x+z*z;if(d>(k===0?1.45:k===3?.56:.68)||(k===3?h<.35||h>2.2:k===2?h<.6||h>3.2:Math.abs(h)>.8))continue;const old=c[e+4];c[e+4]=t;if(t-old<1.6)continue;hit++;if(d<m){m=d;best=e;bc=c}}}
   if(!hit||t<quiet)return;const q=Math.min(1,s/3);hot=Math.min(1,.35+hit*.12);p.pos.set(bc[best],bc[best+1]+(bc[best+3]<2?.35:0),bc[best+2]);p.dir.set(fx,0,fz);p.s=q*hot;p.kind=bc[best+3];quiet=t+.20-.08*q+.1*(1-hot);
   act.emit('brush',p);act.sfx('leaves',{pos:p.pos.clone(),gain:.05+.30*q*hot,pitch:p.kind===3?1.15:1.35})},
  get count(){return n}}}
