// 받기가 멎는 회선 시험: node stalltest.js      파일 몇 개를 처음 한 번은 보내다 말고 멈춘 채 두고, 하나는 아주 천천히 보낸다.
// 멎은 것은 끊고 다시 받아 끝까지 열려야 하고, 천천히 오는 것은 한 번에 받아야 한다. 기다리는 시간은 30초 대신 QUIET(6)초로 줄인다
const s=require('./shot.js'),WH=require('./where.js'),fs=require('fs'),path=require('path'),http=require('http'),Q=+(process.env.QUIET||6);
const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png'},N={},cut={};
const HANG={'/z_ice.png':2e6,'/rock_n.webp':0,'/bark.webp':5e4,'/p_gorge.png':1e5,'/sky_c.webp':-1,'/z_gorge.png':3e6},SLOW='/world.json';   // 몇 바이트 보내고 멈출지. -1 은 머리말도 보내지 않는다
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=fs.existsSync(WH.SITE+u)?WH.SITE+u:WH.SRC+'site'+u;if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
 const b=fs.readFileSync(f),n=N[u]=(N[u]||0)+1,h={'content-type':T[path.extname(f)]||'application/octet-stream','content-length':b.length};r.on('close',()=>{if(!r.writableFinished)cut[u]=(cut[u]||0)+1});
 if(n===1&&u in HANG){if(HANG[u]<0)return;r.writeHead(200,h);r.flushHeaders();if(HANG[u])r.write(b.subarray(0,HANG[u]));return}
 r.writeHead(200,h);if(u!==SLOW)return r.end(b);let i=0;const k=Math.ceil(b.length/8),t=setInterval(()=>{r.write(b.subarray(i,i+=k));if(i>=b.length){clearInterval(t);r.end()}},Q*500)});
(async()=>{await new Promise(r=>srv.listen(0,r));const b=await s.browser(),p=await b.newPage({viewport:{width:320,height:180}}),t0=Date.now(),sec=()=>((Date.now()-t0)/1000).toFixed(0)+'초';let bad=0;
 p.on('console',m=>/warn|error/i.test(m.type())&&/멎음|다시|못/.test(m.text())&&console.log('  ',sec(),m.text().slice(0,160)));p.on('pageerror',e=>{bad++;console.log('오류',e.message)});await p.addInitScript(q=>{window.__quiet=q},Q);
 await p.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**',r=>r.fulfill({path:WH.three(r.request().url()),contentType:'text/javascript'}));await p.goto(`http://localhost:${srv.address().port}/index.html?fix=1&z=ice`);
 await p.waitForFunction('window.ready',null,{timeout:150000}).catch(async()=>{bad++;console.log('열리지 않음:',await p.textContent('#lt'))});console.log('첫 구역 열림',sec());
 await p.evaluate(()=>{__norender=true;__w.tour=false});for(let i=0;i<150&&!((N['/z_gorge.png']||0)>1);i++)await p.waitForTimeout(500);await p.waitForTimeout(1500);
 for(const u in HANG){const ok=N[u]>=2&&cut[u]>=1;if(!ok)bad++;console.log(ok?'통과':'틀림',u,'보낸 번수',N[u]||0,'끊긴 번수',cut[u]||0)}
 {const ok=N[SLOW]===1&&!cut[SLOW];if(!ok)bad++;console.log(ok?'통과':'틀림',SLOW,`${Q*4}초 넘게 천천히 보낸 것을 한 번에 받음`,N[SLOW],cut[SLOW]||0)}
 console.log(bad?`문제 ${bad}건`:'문제 없음');await b.close();srv.closeAllConnections();srv.close();process.exit(bad?1:0)})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
