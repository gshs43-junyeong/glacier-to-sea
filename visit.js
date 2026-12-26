// 처음 온 사람의 몇 분: 설명을 읽지 않고 주 동선을 걸으며 20 m 마다 멈춰 앞을 보고 한 번 짧게, 한 번 길게 누르는 사람을 흉내 낸다
// node visit.js 시작m 끝m 이름 [간격 m, 기본 20]      결과: OUT/visit_이름.json, visit_이름_번호.jpg (한 줄 = 멈춘 자리 하나: 누르기 전, 짧게 누름, 다 모았을 때, 놓은 뒤 셋)
// 화면이 얼마나 바뀌었는지는 화소로 본다. 누르기 전 1.4초 동안 각 화소가 저절로 오간 범위를 재고, 누른 뒤 그 범위를 확실히 벗어난 화소만 센다(폭포나 물결이 스스로 움직이는 몫을 뺀다)
// 걷는 동안에는 같은 순간을 반응을 켠 채와 끈 채로 두 번 그려 견준다. 몸 = 잎과 발밑, 모두 = 모듈의 물체와 알갱이까지
const s=require('./shot.js'),fs=require('fs'),path=require('path');const[,,A,B,name='v',gap='20']=process.argv,W=320,H=180;
(async()=>{const srv=s.serve(),b=await s.browser(),z0=process.env.Z||(+A<120?'ice':+A<250?'gorge':+A<350?'cistern':+A>790&&+A<960?'forest':'ruins'),p=await s.page(b,W,H,`shot=1&fix=1&hold=1&z=${z0}&${process.env.QS||''}`);
 await p.evaluate(([W,H])=>{let sd=7;Math.random=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const w=__w,act=w.act,THREE=act.THREE,c=document.querySelector('canvas'),k=new OffscreenCanvas(W,H),g=k.getContext('2d',{willReadFrequently:true}),at=act.tick,known=new Set([...Object.values(w.Z).flatMap(z=>[z.group,z.proxy]),w.rest,w.TR.group,w.SEA.group]);
  const V={t:performance.now()+1e3,time:0,log:[],foc:{},near:{},m:0};window.V=V;w.tour=false;let FU=null;import('/act/field.js').then(m=>FU=m.FU);window.__off=0;
  // 카메라의 흔들림과 화각은 되돌려 놓고 잰다. 세계가 바뀐 것만 센다
  const cr=new THREE.Vector3(),cp=new THREE.Vector3(),C=w.cam;act.tick=(a,b)=>{cr.set(C.rotation.x,C.rotation.y,C.rotation.z);cp.copy(C.position);at(a,b);C.rotation.set(cr.x,cr.y,cr.z);C.position.copy(cp);C.fov=60;C.updateProjectionMatrix();if(!window.__off)return;FU.bodyS.value.w=0;FU.rOn.value=0;if(window.__off>1){FU.lN.value=0;FU.gOn.value=FU.gF.value=0;V.hid=[];for(const o of w.S.children)if(o.visible&&!known.has(o)&&!Object.values(w.Z).some(z=>z.group===o||z.proxy===o)&&(o.type==='Group'&&!o.userData.keep||o.renderOrder===6)&&V.mine.has(o)){o.visible=false;V.hid.push(o)}}};
  // act 가 붙인 것만 끈다: 구역 묶음(act.group)과 wind 의 묶음, 공용 알갱이
  V.mine=new Set(Object.keys(w.Z).map(k=>act.group(k)));{const i=w.S.children.indexOf(act.group('ice'));for(const o of w.S.children.slice())if(!known.has(o)&&(o.renderOrder===6||o.type==='Group'&&o.children.length===3&&o.children.every(m=>m.isMesh&&m.frustumCulled===false)))V.mine.add(o)}
  const pr=new THREE.Vector3(),sc=q=>{pr.set(q.x,q.y,q.z);const d=pr.distanceTo(w.cam.position);pr.project(w.cam);return[+pr.x.toFixed(2),+pr.y.toFixed(2),+d.toFixed(1),pr.z<1&&Math.abs(pr.x)<1&&Math.abs(pr.y)<1?1:0]};
  for(const n of['wake','touch','brush','splash','drop','step','bell','final','footlight'])act.on(n,e=>{const q=e.pos||e.o||(e.target?.pos?(typeof e.target.pos==='function'?e.target.pos():e.target.pos):null)||(n==='drop'?{x:e.x,y:w.pos.y,z:e.z}:null);V.log.push([+V.time.toFixed(2),n,e.id||e.target?.id||'',q?sc(q):null])});
  V.watch=dt=>{const f=act.focus?.id;if(f)V.foc[f]=(V.foc[f]||0)+dt;for(const t of act.targets){if(!t.hold||t.zone&&t.zone!==w.cur)continue;const q=typeof t.pos==='function'?t.pos():t.pos;if(!q)continue;const e=sc(q),n=V.near[t.id]||=[99,0,0];n[0]=Math.min(n[0],e[2]);if(e[3]&&e[2]<Math.max(5,t.r*2))n[1]+=dt;if(t===act.focus)n[2]+=dt}};
  V.go=(sec,draw)=>{let n=Math.max(1,Math.round(sec*30));for(;n--;){window.__norender=!(draw&&n<1);V.t+=1000/30;V.time+=1/30;w.step(V.t);V.watch(1/30)}};
  V.grab=()=>{g.drawImage(c,0,0,W,H);return g.getImageData(0,0,W,H).data};V.redraw=()=>{window.__norender=false;for(let i=0;i<2;i++)w.step(V.t);return V.grab()};
  V.tile=(x,y,T)=>V.film.drawImage(c,x,y,320,180);
  V.sheet=n=>{V.oc=new OffscreenCanvas(1920,180*n);V.film=V.oc.getContext('2d');V.film.font='13px sans-serif'};
  V.text=(x,y,t)=>{V.film.fillStyle='#000a';V.film.fillRect(x,y,V.film.measureText(t).width+8,18);V.film.fillStyle='#fff';V.film.fillText(t,x+4,y+13)};
  V.jpg=async()=>{const a=new Uint8Array(await(await V.oc.convertToBlob({type:'image/jpeg',quality:.86})).arrayBuffer());let r='';for(let i=0;i<a.length;i+=8192)r+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(r)};
  // 저절로 오간 범위 [lo,hi] 를 벗어난 정도
  V.range=()=>({lo:new Uint8ClampedArray(W*H*3).fill(255),hi:new Uint8ClampedArray(W*H*3)});V.add=(r,d)=>{for(let i=0,j=0;i<d.length;i+=4)for(let c=0;c<3;c++,j++){const v=d[i+c];if(v<r.lo[j])r.lo[j]=v;if(v>r.hi[j])r.hi[j]=v}};
  V.out=(r,d)=>{let n=0,s=0,X=0,Y=0;for(let i=0,j=0;i<d.length;i+=4,j+=3){let m=0;for(let c=0;c<3;c++){const v=d[i+c];m+=Math.max(0,v-r.hi[j+c],r.lo[j+c]-v)}if(m>26){n++;s+=m;X+=(i/4)%W;Y+=i/4/W|0}}return[+(n/W/H*100).toFixed(2),n?Math.round(s/n):0,n?+(X/n/W*2-1).toFixed(2):0,n?+(1-Y/n/H*2).toFixed(2):0]};
  V.diff=(x,y)=>{let n=0;for(let i=0;i<x.length;i+=4)if(Math.abs(x[i]-y[i])+Math.abs(x[i+1]-y[i+1])+Math.abs(x[i+2]-y[i+2])>26)n++;return +(n/W/H*100).toFixed(2)};
  V.place=d=>{const a=w.crv.getPointAt(d/w.len);w.pos.copy(a);for(const k in w.Z){const h=w.Z[k].walk?.z(a.x,-a.z);if(h!=null&&Math.abs(h-a.y)<.8){w.cur=k;w.pos.y=h;break}}V.m=d};
  // 주 동선을 따라 걷는다: 4 m 앞을 보고 자판을 누른 것처럼
  V.walk=(to,draw)=>{w.K.add('KeyW');let n=0;while(V.m<to&&n++<2400){const a=w.crv.getPointAt(Math.min(1,(V.m+2.2)/w.len)),l=w.crv.getPointAt(Math.min(1,(V.m+7)/w.len));const y=Math.atan2(w.pos.x-a.x,w.pos.z-a.z);let d=((y-w.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;w.yaw+=d*.12;w.pit+=(Math.max(-.3,Math.min(.2,(l.y-w.pos.y)/9))-w.pit)*.08;const last=draw&&V.m>=to-.06;V.go(1/30,false);let b=V.m,m=1e9;for(let e=V.m-.5;e<V.m+1.5;e+=.05){const q=w.crv.getPointAt(Math.max(0,Math.min(1,e/w.len))),h=Math.hypot(q.x-w.pos.x,q.z-w.pos.z);if(h<m){m=h;b=e}}if(b>V.m)V.m=b;else V.stuck=(V.stuck||0)+1;if(V.stuck>60){V.place(V.m+1);V.stuck=0}else if(b>V.m)V.stuck=0}w.K.delete('KeyW')};
  V.load=async()=>{window.__norender=true;for(let i=0;i<400;i++){w.manage(1e9+V.t);V.t+=5;w.step(V.t);if(i>2&&!Object.values(w.Z).some(z=>z.state===1))break;await new Promise(r=>setTimeout(r,30))}};
 },[W,H]);
 const len=await p.evaluate(async d=>{V.place(d);await V.load();V.go(1);return __w.len},+A);console.log('길 전체',len.toFixed(0),'m');
 const R=[],t0=Date.now();let row=0,sheet=0;const N=6;const flush=async()=>{if(!row)return;fs.writeFileSync(path.join(s.OUT,`visit_${name}_${sheet}.jpg`),Buffer.from(await p.evaluate(()=>V.jpg()),'base64'));row=0};
 for(let d=+A;d<+B;d+=+gap){if(Date.now()-t0>+(process.env.LIMIT||85)*1e3){console.log('이어서',d);break}if(!row)await p.evaluate(n=>V.sheet(n),N);
  // 걷는 동안: 세 토막 사이 두 곳에서 켜고 끈 두 장을 견준다
  const r=await p.evaluate(async([d,gap,row])=>{const w=__w,o={d,walk:[]};V.log.length=0;const t0=V.time;for(let i=1;i<=3;i++){V.walk(d+gap*i/3);await V.load();if(i===3)break;w.K.add('KeyW');V.go(.2,true);w.K.delete('KeyW');const a=V.redraw();window.__off=1;const x=V.redraw();window.__off=2;const y=V.redraw();window.__off=0;for(const h of V.hid||[])h.visible=true;o.walk.push([V.diff(a,x),V.diff(a,y)]);window.__norender=true;w.step(V.t);(await import('/act/field.js')).FU.bodyS.value.w=1}
   o.at=[w.cur,...w.pos.toArray().map(v=>+v.toFixed(1)),+w.yaw.toFixed(2),+w.pit.toFixed(2)];o.steps=V.log.filter(e=>e[1]!=='step').map(e=>[+(e[0]-t0).toFixed(1),...e.slice(1)]);V.log.length=0;o.t=V.time;
   V.go(1.6,false);let r=V.range();const amb=(r,n,s)=>{for(let i=0;i<n;i++){V.go(s,true);V.add(r,V.grab())}};amb(r,4,.36);o.focus=w.act.focus?.id||'';V.tile(0,row*180);V.text(0,row*180,`${d+gap}m ${o.at[0]} (${o.at[1]},${-o.at[3]},${o.at[2]}) ${o.at[4]},${o.at[5]} ${o.focus}`);
   w.act.press('key');V.go(.1);w.act.lift();o.tap=[];let bm=-1,bt=0;for(const[q,s]of[[.1,.1],[.35,.25],[.8,.45],[1.5,.7]]){V.go(s,true);const v=V.out(r,V.grab());o.tap.push([q,...v]);if(q===.35){V.tile(320,row*180);V.text(320,row*180,`짧게 +.35 ${v[0]}%`)}}o.tapEv=V.log.filter(e=>e[1]!=='step').map(e=>e.slice(1));V.log.length=0;
   V.go(1.6);r=V.range();amb(r,4,.36);
   w.act.press('key');V.go(1.15,true);o.charge=V.out(r,V.grab());V.tile(640,row*180);V.text(640,row*180,`모음 ${o.charge[0]}% ${w.act.focus?.id||''}`);const wk=w.act.focus;w.act.lift();o.blow=[];let i=0;for(const[q,s]of[[.12,.12],[.4,.28],[.9,.5],[1.6,.7],[3,1.4]]){V.go(s,true);const v=V.out(r,V.grab());o.blow.push([q,...v]);if(q===.12||q===.4||q===.9){V.tile(960+320*i,row*180);V.text(960+320*i,row*180,`놓고 +${q} ${v[0]}%`);i++}}
   o.blowEv=V.log.filter(e=>e[1]!=='step').map(e=>e.slice(1));V.log.length=0;await V.load();return o},[d,+gap,row]);
  R.push(r);const mx=a=>a.reduce((m,e)=>e[1]>m[1]?e:m);const tp=mx(r.tap),bl=mx(r.blow);console.log(`${r.d+ +gap}m ${r.at.join()} | 걷기 몸 ${r.walk.map(e=>e[0]).join('/')} 모두 ${r.walk.map(e=>e[1]).join('/')} | 짧게[${r.focus}] ${tp[1]}% 세기${tp[2]} | 모음 ${r.charge[0]}% | 바람 ${r.blow.map(e=>e[1]).join('/')}% 세기${bl[2]} | ${[...new Set(r.steps.map(e=>e[1]+(e[2]?':'+e[2]:'')))].join(' ')}`);
  ++row;const k=row;await flush();row=k;if(row===N){row=0;sheet++}}
 const X=await p.evaluate(()=>({foc:V.foc,near:V.near,time:V.time}));console.log('집힌 시간(초)',JSON.stringify(X.foc,(k,v)=>typeof v==='number'?+v.toFixed(1):v));console.log('깨울 것 [가장 가까이 m, 화면에 든 초, 집힌 초]',JSON.stringify(X.near,(k,v)=>typeof v==='number'?+v.toFixed(1):v));
 fs.writeFileSync(path.join(s.OUT,`visit_${name}.json`),JSON.stringify({R,...X}));await b.close();srv.close();process.exit(0)})().catch(e=>{console.log('FAIL',e.message.slice(0,900));process.exit(1)});
