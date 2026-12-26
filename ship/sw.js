// 쓴 파일만 저장해 두 번째부터는 인터넷 없이 연다. ship.py 가 판 번호와 파일마다의 지문(sha-256 의 앞 12자)을 넣는다
const VER='@VER@',FILES=@FILES@;
const BASE=new URL('./',location).href,PRE='glacier@'+BASE+'@',NAME=PRE+VER,key=p=>BASE+encodeURI(p)+'?v='+FILES[p];
// 주소에 지문을 붙여 받아 중간 서버에 남은 옛 파일을 피하고, 지문이 맞는 것만 저장한다. 한 번 잘못 저장하면 다음 판이 나올 때까지 그것만 내주기 때문이다
const mark=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].slice(0,6).map(x=>x.toString(16).padStart(2,'0')).join('');
const store=async(c,p,r)=>{try{const b=await r.arrayBuffer();if(await mark(b)===FILES[p])await c.put(key(p),new Response(b,{headers:{'content-type':r.headers.get('content-type')||''}}))}catch(e){}};
// 새 일꾼은 기다렸다가 새 문서(boot.js)가 'go' 라고 할 때, 또는 옛 판을 연 창이 모두 닫혔을 때 자리를 넘겨받는다. 걷는 도중에 바뀌면 옛 코드와 새 자료가 섞인다
self.addEventListener('install',e=>e.waitUntil((async()=>{const r=await fetch(key('index.html'),{cache:'no-store'});if(!r.ok)throw new Error(r.status);await(await caches.open(NAME)).put(key('index.html'),r)})()));
// 새 판으로 바뀔 때 내용이 그대로인 파일은 옮겨 담아 다시 받지 않는다. 같은 주소를 나눠 쓰는 다른 사이트의 저장분은 건드리지 않는다
self.addEventListener('activate',e=>e.waitUntil((async()=>{const c=await caches.open(NAME),want=new Set(Object.keys(FILES).map(key));
 for(const n of await caches.keys())if(n.startsWith(PRE)&&n!==NAME){const o=await caches.open(n);for(const q of await o.keys())if(want.has(q.url)&&!await c.match(q.url)){const r=await o.match(q);if(r)await c.put(q.url,r).catch(()=>{})}await caches.delete(n)}
 await self.clients.claim()})()));
self.addEventListener('message',e=>{if(e.data==='claim')e.waitUntil(self.clients.claim());if(e.data==='go')self.skipWaiting();if(e.data==='ver')e.ports[0].postMessage(VER)});
// 첫 문서는 새 판이 있을 수 있으니 먼저 물어보고, 답이 없으면 저장한 것을 연다
async function page(){const old=()=>caches.open(NAME).then(c=>c.match(key('index.html')));let t;const slow=new Promise(r=>t=setTimeout(async()=>{const o=await old();if(o)r(o)},2500));
 try{return await Promise.race([fetch(BASE+'?t='+Date.now(),{cache:'no-store'}).then(async r=>r.ok?r.redirected?new Response(r.body,{headers:r.headers}):r:await old()||r),slow])}catch(e){return await old()||Response.error()}finally{clearTimeout(t)}}
async function file(e,p){const c=await caches.open(NAME),hit=await c.match(key(p));if(hit)return hit;const r=await fetch(key(p),{cache:'no-store'});if(r.ok&&r.status===200)e.waitUntil(store(c,p,r.clone()));return r}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(BASE))return;const p=decodeURI((u.origin+u.pathname).slice(BASE.length))||'index.html';if(p==='index.html'&&e.request.mode==='navigate')e.respondWith(page());else if(Object.hasOwn(FILES,p))e.respondWith(file(e,p))});
