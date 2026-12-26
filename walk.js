// 걷기 검사: 그리지 않고 자동으로 전 동선을 걸으며 막힘, 구역 전환, 불러오기와 버리기를 기록한다
const {serve,browser,page}=require('./shot.js');
(async()=>{const srv=serve(),b=await browser(),p=await page(b,160,90,'hold=1&fix=1',{reducedMotion:'reduce'});await p.evaluate(()=>{window.__norender=1});
const run=(from,to)=>p.evaluate(async([from,to])=>{const w=__w,L=[];let t=window.__t||performance.now(),d=from,stuck=0,walked=0,gap=0,maxStep=0;w.tour=false;const wp=s=>w.crv.getPointAt(((s%w.len)+w.len)%w.len/w.len);
  if(from===0){const a=wp(0);w.pos.set(a.x,a.y,a.z)}
  w.K.add('KeyW');let zone=w.cur;L.push([zone,0]);const seen=new Set();let peak=0;
  for(let i=0;i<60000&&d<to;i++){let a=wp(d);while(Math.hypot(a.x-w.pos.x,a.z-w.pos.z)<1.6&&d<to){d+=.4;a=wp(d)}
    w.yaw=Math.atan2(w.pos.x-a.x,w.pos.z-a.z);const o=w.pos.clone();t+=50;w.step(t);const m=o.distanceTo(w.pos);walked+=m;maxStep=Math.max(maxStep,Math.abs(o.y-w.pos.y));if(m<.02&&i>40){if(++stuck>40){L.push(['막힘',Math.round(walked),w.cur,w.pos.toArray().map(v=>+v.toFixed(1)).join(),'목표',a.toArray().map(v=>+v.toFixed(1)).join()]);break}}else stuck=0;
    if(w.cur!==zone){zone=w.cur;L.push([zone,Math.round(walked)])}
    const open=Object.values(w.Z).filter(z=>z.state===2).length;peak=Math.max(peak,open);
    if(i%20===0){await new Promise(r=>setTimeout(r,0));for(let k=0;k<200&&Object.values(w.Z).some(z=>z.state===1);k++)await new Promise(r=>setTimeout(r,10))}}
  w.K.clear();window.__t=t;return{L,walked:Math.round(walked),peak,maxStep:+maxStep.toFixed(2),d:Math.round(d),len:Math.round(w.len),left:Object.values(w.Z).filter(z=>z.state).map(z=>z.k),mem:w.R.info.memory}},[from,to]);
const r=await run(0,1e9>0?await p.evaluate(()=>__w.len-3):0);console.log(JSON.stringify(r,null,0));await b.close();srv.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
