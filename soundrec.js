// 실제 뷰어를 그리지 않고 1/60초씩 돌려, 모듈이 부르는 소리를 시각, 자리, 걷는 이의 자리와 함께 out/rec.json 에 적는다. soundtest.js 겹침 이 이것을 다시 낸다(화면 자리를 한 번 쓴다)
// node soundrec.js [장면,장면]   장면: 폭포 깨우기 해변 등대 물문 돌종 줄기 얼음 물결 숲길. 모듈의 시각이나 세기가 바뀌면 다시 적는다
module.exports=async(s,fs,OUT,only)=>{const L={
 폭포:['gorge','182,80,27,1,0','look(174,-74,30);adv(1);press();adv(1.4);lift();adv(4);press();adv(1.4);lift();adv(5)'],
 깨우기:['forest','241,74,31.6','stand("spirit",3.2);adv(1);press();adv(2.75);lift();adv(12)'],
 해변:['ruins','402,84,1.6','walk(12);run(5);adv(2)'],
 등대:['ruins','418,70,2','stand("light",22);adv(1);press();adv(2.75);lift();adv(22)'],
 물문:['ruins','362,60,12.6','stand("gate",6);adv(1);press();adv(1.95);lift();adv(15)'],
 돌종:['gorge','176,96,33','stand("bell",5);adv(1);press();adv(1.35);lift();adv(12)'],
 줄기:['ice','32,84,68.6','stand("trunk",4);adv(1);press();adv(1.95);lift();adv(9)'],
 얼음:['ice','30,90,68.6','walk(3);w.yaw+=1.4;w.pit=.05;go0(2.5,["KeyW"]);for(let i=0;i<6;i++){adv(1.2);tap()}adv(3)'],
 물결:['cistern','251,68,18.45','walk(3);for(let i=0;i<3;i++){adv(1.4);tap()}adv(1);press();adv(1.3);lift();adv(8)'],
 숲길:['forest','232,80,31.6','walk(5);press();adv(1.3);lift();walk(6);run(4);adv(3)']};
 const ks=only?only.split(','):Object.keys(L),f=OUT+'/rec.json',R=fs.existsSync(f)?JSON.parse(fs.readFileSync(f)):{},srv=s.serve(),b=await s.browser();
 for(const k of ks){const[z,p0,c]=L[k],p=await s.page(b,160,90,`hold=1&fix=1&z=${z}&p=${p0}`);
  const r=await p.evaluate(async c=>{const w=__w,A=w.act;w.tour=false;window.__norender=1;let V=performance.now()+100;performance.now=()=>V;const E=[],F=[];let T=0,on=0;const log=[];const r2=v=>+v.toFixed(3);
   for(const n of['sfx','charge','release','wake','step','final','hush','bell','start'])A.on(n,d=>{if(!on)return;const o={t:r2(T),w:r2(A.t),n};if(d){for(const q of['name','gain','pitch','k','id','quick','foot','run','s'])if(d[q]!=null)o[q]=typeof d[q]==='number'?r2(d[q]):d[q];if(d.pos)o.pos=[d.pos.x,d.pos.y,d.pos.z].map(r2)}E.push(o)});
   let fr=0;const adv=s=>{for(let n=Math.round(s*60);n--;){V+=1e3/60;T+=1/60;w.step(V);if(on&&fr++%3===0)F.push([T,A.t,...A.eye.toArray(),A.dir.x,A.dir.y,A.dir.z,A.charge,A.U.wheel.value,...A.U.lmp.value.toArray(),A.vel.length()].map(r2))}};
   const look=(x,z,y)=>{const e=A.eye;w.yaw=Math.atan2(-(x-e.x),-(z-e.z));w.pit=Math.atan2(y-e.y,Math.hypot(x-e.x,z-e.z));adv(.05)},press=()=>A.press('key'),lift=()=>A.lift(),tap=()=>{press();adv(.1);lift();adv(.03)};
   const near0=()=>{const W=A.W.tour;let j=0,m=1e9;W.forEach((q,i)=>{const d=Math.hypot(q[0]-A.pos.x,q[2]-A.pos.z)+Math.abs(q[1]-A.pos.y)*2;if(d<m){m=d;j=i}});return j};let ti=null;const go=(s,K)=>{const W=A.W.tour;ti??=near0();K.forEach(k=>w.K.add(k));for(let q=s;q>0;q-=.1){while(ti<W.length-1&&Math.hypot(W[ti][0]-A.pos.x,W[ti][2]-A.pos.z)<1.2)ti++;w.yaw=Math.atan2(-(W[ti][0]-A.pos.x),-(W[ti][2]-A.pos.z));w.pit=-.05;adv(.1)}K.forEach(k=>w.K.delete(k))},go0=(s,K)=>{K.forEach(k=>w.K.add(k));adv(s);K.forEach(k=>w.K.delete(k))},walk=s=>go(s,['KeyW']),run=s=>go(s,['KeyW','ShiftLeft']);
   const stand=(id,d)=>{const g=A.targets.find(x=>x.id===id),P=()=>typeof g.pos==='function'?g.pos():g.pos;let q=P().clone(),ok=0;{log.push('q '+q.toArray().map(v=>v.toFixed(1)));const e=()=>P();for(const c of A.W.tour){if(ok)break;if(Math.hypot(c[0]-q.x,c[2]-q.z)>14||Math.abs(c[1]-q.y)>12)continue;w.pos.set(...c);adv(.05);let t=e();look(t.x,t.z,t.y);adv(.05);t=e();look(t.x,t.z,t.y);ok=A.focus?.id===id;log.push([c.map(v=>+v.toFixed(1)).join(),t.toArray().map(v=>+v.toFixed(1)).join(),A.focus?.id,w.cur].join(' '))}}for(let i=0;i<120&&!ok;i++){const a=i*2.4,D=d*(.8+.5*(i%7)/7),x=q.x+Math.cos(a)*D,z=q.z+Math.sin(a)*D,y=[1.5,4,8,12,16,20,24].map(h=>A.floor(x,z,q.y-h)).find(v=>v!=null);if(y==null||Math.abs(y+1.65-q.y)>(id==='light'?40:9))continue;w.pos.set(x,y,z);adv(.05);const t=P();look(t.x,t.z,t.y);adv(.05);ok=A.focus?.id===id}return ok};
   adv(1.5);for(let i=0;i<40&&w.Z[w.cur].state!==2;i++){adv(.2);await new Promise(r=>setTimeout(r,250))}adv(.5);
   for(let i=0;i<60&&/stand\("(\w+)/.test(c);i++){const g=A.targets.find(x=>x.id===RegExp.$1);if(g&&(typeof g.pos==='function'?g.pos():g.pos))break;adv(.1);await new Promise(r=>setTimeout(r,200))}{const W=A.W.tour,j=near0();if(!/^(stand|look)/.test(c))w.pos.set(...W[j]);adv(.2)}
   const pre=c.match(/^(stand|look)\([^;]*\);/)?.[0]||'';let st=pre?eval(pre):1;on=1;T=0;eval(c.slice(pre.length));return{log:log.slice(0,6),z:w.cur,st,focus:A.focus?.id,slow:!A.calm&&!A.shot,E,F}},c).catch(e=>({err:e.message}));
  if(r.err){console.log(k,'오류',r.err.slice(0,300));await p.close();continue}R[k]=r;fs.writeFileSync(f,JSON.stringify(R));console.log(k,'구역 '+r.z,'집힘 '+r.st,r.st?'':JSON.stringify(r.log),'사건 '+r.E.length,Object.entries(r.E.filter(e=>e.n==='sfx').reduce((o,e)=>(o[e.name]=(o[e.name]||0)+1,o),{})).map(x=>x.join(' ')).join(', '));await p.close()}
 await b.close();srv.close()};
if(require.main===module)module.exports(require('./shot.js'),require('fs'),require('path').join(__dirname,'out'),process.argv[2]).then(()=>process.exit(0),e=>{console.log('FAIL',e.message.slice(0,600));process.exit(1)});
