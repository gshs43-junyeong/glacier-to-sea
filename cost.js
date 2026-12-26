// 재질마다 숨겨 가며 한 화면 시간을 재서 무엇이 무거운지 본다: node cost.js "쿼리"
const s=require('./shot.js');(async()=>{const srv=s.serve(),b=await s.browser(),p=await s.page(b,480,270,'shot=1&fix=1&'+process.argv[2]);
console.log(await p.evaluate(()=>{const g=__w.R.getContext(),px=new Uint8Array(4);let t=performance.now();const run=()=>{const L=[];for(let i=0;i<3;i++){const a=performance.now();__w.step(t+=20);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);L.push(performance.now()-a)}return Math.min(...L)};
const G={};__w.S.traverse(o=>{if(!o.isMesh&&!o.isPoints)return;let v=true;o.traverseAncestors(a=>v&&=a.visible);if(!v)return;const k=o.userData.mk||(o.isPoints?'물방울':o.renderOrder===3?'물보라':o.material.name||'그밖');(G[k]??=[]).push(o)});run();const base=run(),R=[['전체',base]];
for(const k in G){const m=G[k].map(o=>o.material);G[k].forEach(o=>{o.__o=o.onBeforeRender;o.__l=o.layers.mask;o.layers.mask=0});const x=run();G[k].forEach(o=>o.layers.mask=o.__l);R.push([k,base-x])}
return R.sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+v.toFixed(0)+' ms').join('\n')}));await b.close();srv.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
