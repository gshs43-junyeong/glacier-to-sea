// 저장해 두는 일꾼(sw.js)이 먼저 자리를 잡아야 처음 받는 파일부터 저장된다. 3초 안에 안 되면 그냥 시작한다. 내 컴퓨터에서 띄운 때는 쓰지 않는다
// 이 문서와 일꾼의 판이 같으면 기다리지 않는다. 다르면(새 판이 올라온 뒤 첫 방문) 새 일꾼으로 바꾼 다음 시작한다. 시작한 뒤에는 바꾸지 않아 옛 파일과 새 파일이 섞이지 않는다
const MY='@VER@',sw=navigator.serviceWorker,within=(ms,p)=>Promise.race([p,new Promise(r=>setTimeout(r,ms))]);
if(sw&&isSecureContext&&!/^(localhost|127\.|\[::1\])/.test(location.hostname)){let on=true;
 const change=()=>new Promise(ok=>sw.addEventListener('controllerchange',ok,{once:true}));
 const ver=()=>within(2000,new Promise(ok=>{const m=new MessageChannel();m.port1.onmessage=e=>ok(e.data);sw.controller.postMessage('ver',[m.port2])}));
 const first=!sw.controller,old=!first&&await ver().catch(()=>0)!==MY;
 await within(old?20000:3000,(async()=>{const r=await sw.register('sw.js',{updateViaCache:'none'});
  if(first){if(!sw.controller){const c=change();r.active?.postMessage('claim');await c}return}
  if(!old)return void r.update().catch(()=>{});   // 새 판이 있으면 뒤에서 받아 두고 다음에 열 때 쓴다
  await r.update();const w=r.installing||r.waiting;
  if(w){await new Promise(ok=>{const f=()=>/installed|activated|redundant/.test(w.state)&&ok();w.addEventListener('statechange',f);f()});if(on&&w.state==='installed'){const c=change();w.postMessage('go');await c}}
  // 일꾼이 더 새것이면 이 문서가 중간 서버에 남은 옛것이다. 한 번만 다시 연다
  else if(on){let k=1;try{k=sessionStorage.getItem('glacier-to-sea.re');sessionStorage.setItem('glacier-to-sea.re',MY)}catch(e){}if(k!==MY&&k!==1){location.reload();await new Promise(()=>{})}}})().catch(()=>{}));on=false}
await import('./main.js');
