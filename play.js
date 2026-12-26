// 상호작용 시험: 정해진 시간 간격으로 세계를 돌리며 손짓을 흉내 내고 장면을 이어 붙인 필름을 만든다
// node play.js 너비 높이 "질의" "대본" 결과.png [열 수]      SITE, OUT, SLOTS 환경 변수는 shot.js 와 같다
//  질의 예: "z=forest&p=209,99.2,30.8,-1.5,0.08&only=spirit"   (p = 세계 x,y,z, yaw, pitch. only = 돌릴 모듈. woke=id1,id2 나 woke=all 은 이미 깨운 상태)
//  대본: 세미콜론으로 나눈 명령
//    shot [이름]         지금 장면 한 장           strip n 간격초 [이름]   n장을 간격을 두고
//    wait 초             시간 보내기               walk 초 [w|a|s|d|run]   걷기
//    look yaw pitch      보는 쪽 바꾸기            turn 초 yaw pitch       천천히 돌리기
//    at x,y,z,yaw,pitch  옮기기                    aim id                  그 대상을 똑바로 보기
//    tap                 짧게 누르기               hold 초                 누르고 있다 놓기 (놓는 순간까지)
//    press / lift        누르기 시작 / 놓기        wind yaw 세기           바로 바람 만들기
//    wake id             깨우기                    eval 자바스크립트       act, w 를 쓸 수 있다. 값이 있으면 찍는다
const s=require('./shot.js'),fs=require('fs'),path=require('path');
(async()=>{const [,,W,H,q,script,out,cols]=process.argv,srv=s.serve(),b=await s.browser(),p=await s.page(b,+W,+H,'shot=1&fix=1&'+q);const F=[];
 await p.evaluate(()=>{const w=__w;w.__t=performance.now()+1e3;window.__cpu=[0,0];const at=w.act.tick;w.act.tick=(a,b)=>{const t0=performance.now();at(a,b);__cpu[0]+=performance.now()-t0;__cpu[1]++};window.__adv=(sec,draw)=>{let n=Math.max(1,Math.round(sec*30));for(;n--;){window.__norender=!(draw&&n<1);w.__t+=1000/30;w.step(w.__t)}}});
 const adv=(t,d)=>p.evaluate(([t,d])=>__adv(t,d),[t,d]),grab=async n=>{await adv(.034,true);const r=await p.evaluate(()=>{__w.step(__w.__t+=1);const i=__w.R.info.render;return{u:document.querySelector('canvas').toDataURL('image/png').split(',')[1],i:[(i.triangles/1e4).toFixed(0)+'만',i.calls+'회','힘 '+__w.act.charge.toFixed(2),'대상 '+(__w.act.focus?.id||'-'),__w.cur,__w.pos.toArray().map(v=>v.toFixed(1)).join()].join(' ')}});F.push([n,r.u]);console.log(F.length+'.',n,r.i)};
 let k=0;for(const c of script.split(';').map(x=>x.trim()).filter(Boolean)){const [o,...a]=c.split(/\s+/),n=a.map(Number);
  if(o==='shot')await grab(a.join(' ')||'장면'+(++k));else if(o==='strip'){for(let i=0;i<n[0];i++){await grab((a[2]||'띠')+(i+1)+' +'+((i+1)*n[1]).toFixed(2));await adv(Math.max(.034,n[1]-.034))}}
  else if(o==='wait')await adv(n[0]);else if(o==='walk')await p.evaluate(([t,m])=>{const K=m==='run'?['KeyW','ShiftLeft']:['Key'+(m||'w').toUpperCase()];K.forEach(k=>__w.K.add(k));__adv(t);K.forEach(k=>__w.K.delete(k))},[n[0],a[1]]);
  else if(o==='look')await p.evaluate(([y,t])=>{__w.yaw=y;__w.pit=t;__adv(.034)},n);else if(o==='turn')await p.evaluate(([t,y,q])=>{const a=__w.yaw,b=__w.pit,m=Math.round(t*30);for(let i=1;i<=m;i++){const e=i/m,f=e*e*(3-2*e);__w.yaw=a+(y-a)*f;__w.pit=b+(q-b)*f;__adv(.034)}},n);
  else if(o==='at')await p.evaluate(v=>{__w.pos.set(v[0],v[2],-v[1]);__w.yaw=v[3]||0;__w.pit=v[4]||0;__adv(.1)},a[0].split(',').map(Number));
  else if(o==='aim')console.log('조준',await p.evaluate(id=>{const g=__w.act.targets.find(x=>x.id===id);if(!g)return'없는 대상. 있는 것: '+__w.act.targets.map(x=>x.id).join();const t=typeof g.pos==='function'?g.pos():g.pos,c=__w.cam.position,d=t.clone().sub(c);__w.yaw=Math.atan2(-d.x,-d.z);__w.pit=Math.atan2(d.y,Math.hypot(d.x,d.z));__adv(.07);return id+' 거리 '+d.length().toFixed(2)+' m, 닿는 거리 '+g.r+' m, 집힘 '+(__w.act.focus?.id===id)},a[0]));
  else if(o==='tap')await p.evaluate(()=>{__w.act.press('key');__adv(.1);__w.act.lift();__adv(.034)});else if(o==='hold')await p.evaluate(t=>{__w.act.press('key');__adv(t);__w.act.lift();__adv(.034)},n[0]);
  else if(o==='press')await p.evaluate(()=>__w.act.press('key'));else if(o==='lift')await p.evaluate(()=>__w.act.lift());
  else if(o==='wind')await p.evaluate(([y,s])=>{const A=__w.act,d=new A.THREE.Vector3(-Math.sin(y),0,-Math.cos(y));A.wind(__w.cam.position,d,s)},n);
  else if(o==='wake')await p.evaluate(id=>__w.act.wake(id),a[0]);else if(o==='eval'){const r=await p.evaluate(c=>{const act=__w.act,w=__w;try{const v=(0,eval)('(function(act,w){return ('+c+')})')(act,w);return typeof v==='object'?JSON.stringify(v):String(v)}catch(e){return'오류 '+e.message}},c.slice(5));console.log('값',(r||'').slice(0,9000))}else console.log('모르는 명령',c)}
 console.log('모듈',await p.evaluate(()=>[(__w.act.mods||[]).map(m=>m.name).join(),'tick 평균 '+(__cpu[0]/__cpu[1]).toFixed(3)+' ms'].join('  ')));
 if(F.length){const c=+cols||Math.min(4,F.length),t=await b.newPage({viewport:{width:c*+W,height:Math.ceil(F.length/c)*+H}});await t.setContent(`<style>body{margin:0;background:#111;display:grid;grid-template-columns:repeat(${c},${W}px)}figure{margin:0;position:relative}img{display:block;width:${W}px;height:${H}px}b{position:absolute;left:4px;top:3px;font:12px sans-serif;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000}</style>`+F.map(f=>`<figure><img src="data:image/png;base64,${f[1]}"><b>${f[0]}</b></figure>`).join(''));await t.screenshot({path:path.resolve(out||s.OUT+'/play.png')});console.log('저장',path.resolve(out||s.OUT+'/play.png'))}
 await b.close();srv.close();process.exit(0)})().catch(e=>{console.log('FAIL',e.message.slice(0,600));process.exit(1)});
