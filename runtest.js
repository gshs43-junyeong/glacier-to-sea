// 처음 자리에서 바다까지 달려서 이어지는지. 앞으로 글쇠와 달리기만 쓰고, 둘러보기 길의 점을 차례로 바라본다. 아무 퍼즐도 풀지 않는다
// node runtest.js [all]      all 은 숲을 지나 처음 자리로 돌아오는 길까지. 막히면 1 로 끝난다
const s=require('./shot.js');(async()=>{const srv=s.serve(),b=await s.browser(),p=await s.page(b,320,200,'hold=1&fix=1');let err=0;p.on('pageerror',e=>{err++;console.log('오류',e.message)});
const r=await p.evaluate(async half=>{const w=__w,T=w.W.tour,out=[],nap=ms=>new Promise(r=>setTimeout(r,ms));window.__norender=true;w.tour=false;const z=w.W.zones[w.cur];w.act.go(w.cur,z.at,z.yaw);let t=performance.now()+1e3;
 const L=w.len,N=Math.round(L/1.5),P=[...Array(N)].map((_,i)=>w.crv.getPointAt(i/N));let i=0,m=1e9;P.forEach((q,j)=>{const d=Math.hypot(q.x-w.pos.x,q.z-w.pos.z)+Math.abs(q.y-w.pos.y)*2;if(d<m){m=d;i=j}});
 const LT=[435.7,-70.4];let best=0,stuck=0,far=0,sec=0,top=0,zs=[w.cur],k=0;document.getElementById('dash').click();
 for(;k<P.length;k++){const q=P[(i+k)%N];let n=0,wait=0;for(;;){const d=Math.hypot(q.x-w.pos.x,q.z-w.pos.z);if(d<1)break;w.yaw=Math.atan2(-(q.x-w.pos.x),-(q.z-w.pos.z));w.K.add('KeyW');const a=[w.pos.x,w.pos.z];w.step(t+=33);const v=Math.hypot(w.pos.x-a[0],w.pos.z-a[1]);far+=v;sec+=.033;top=Math.max(top,v/.033);if(zs[zs.length-1]!==w.cur)zs.push(w.cur);
   if(v<.01&&Object.values(w.Z).some(z=>z.state===1)&&wait++<600){await nap(60);continue}if(++n>400){out.push(['막힘',w.cur,...w.pos.toArray().map(v=>+v.toFixed(1)),'→',+q.x.toFixed(1),+q.y.toFixed(1),+q.z.toFixed(1)]);break}}
  if(n>400&&++stuck>3)break;if(k%8===0)await nap(1);if(!best&&Math.hypot(w.pos.x-LT[0],w.pos.z-LT[1])<9){out.push(['등대 앞',far.toFixed(0)+' m',(sec/60).toFixed(1)+'분']);best=1;if(half)break}}if(!half)out.push(['한 바퀴',far.toFixed(0)+' m',(sec/60).toFixed(1)+'분']);
 return{best,stuck,top:top.toFixed(2),zs,out}},process.argv[2]!=='all');console.log(JSON.stringify(r));await b.close();srv.close();process.exit(r.best&&!r.stuck&&!err?0:1)})().catch(e=>{console.log('실패',e.message.slice(0,300));process.exit(1)})
