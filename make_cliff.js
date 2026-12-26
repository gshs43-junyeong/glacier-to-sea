// 길 옆 깎인 비탈에 매달린 식물: node make_cliff.js 가 구운 구역(z_*.png)의 가파른 땅에서 자리를 골라 site/cliff_data.js 에 쓴다(심는 쪽은 site/verge.js, 틀은 make_verge.js 와 같다).
// 빛은 그 자리 땅에 구운 하늘빛을 그대로 쓴다. 덩굴은 숲 길목에 가까운 묶음이 협곡에만 있어 협곡 묶음에 심는다. 다시 돌리면 node pvs.mjs gorge,ice,forest,ruins 3 도 돌린다.
const fs=require('fs'),path=require('path'),asset=process.env.SITE?n=>process.env.SITE+n:require('./where.js').asset,HERE=path.join(__dirname,'site')+'/';
const src=fs.readFileSync(HERE+'zpk.js','utf8'),decode=(0,eval)('('+src.slice(src.indexOf('async function decode'),src.indexOf('// ---------- Worker')).trim()+')');
let seed=11;const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},rr=(a,b)=>a+(b-a)*rnd();
const T=JSON.parse(fs.readFileSync(HERE+'world.json')).tour,KIND=['fern','broad','grass','vine'];
const pathAt=(x,z)=>{let m=1e9,y=0;for(const p of T){const d=Math.hypot(p[0]-x,p[2]-z);if(d<m){m=d;y=p[1]}}return[m,y]};
// 땅 구역, 심을 묶음의 구역, 범위 [x0,x1,y0,y1](세계 좌표), 종류별 수, 비우는 자리
const JOB=[
 {from:'forest',to:'forest',box:[193,214,88,108],n:{fern:34,grass:50}},
 {from:'forest',to:'gorge',box:[191,206,88,106],n:{vine:12}},
 {from:'ruins',to:'ruins',box:[295,314,36,58],n:{fern:30,grass:64},skip:(x,y,z)=>x<307&&Math.abs(y-47)<3.4&&z<22.2}];
(async()=>{const Z={},out={};for(const j of JOB){const r=Z[j.from]??=await decode(new Uint8Array(fs.readFileSync(asset(`z_${j.from}.png`)))),F=[];let area=0;
 const rock=[];for(const m of r.meshes)if(m.mat==='rrock'||m.mat==='rstone'){const P=m.A.position[0];for(let i=0;i<P.length;i+=3)if(P[i]>j.box[0]-1&&P[i]<j.box[1]+1&&-P[i+2]>j.box[2]-1&&-P[i+2]<j.box[3]+1)rock.push([P[i],P[i+1],P[i+2]])}
 for(const m of r.meshes){if(m.mat!=='rground'||m.name.endsWith('_lod'))continue;const P=m.A.position[0],I=m.idx;for(let t=0;t<I.length;t+=3){const q=[I[t],I[t+1],I[t+2]],v=q.map(i=>[P[i*3],P[i*3+1],P[i*3+2]]),c=[0,1,2].map(k=>(v[0][k]+v[1][k]+v[2][k])/3);if(c[0]<j.box[0]||c[0]>j.box[1]||-c[2]<j.box[2]||-c[2]>j.box[3])continue;
   const a=v[1].map((x,k)=>x-v[0][k]),b=v[2].map((x,k)=>x-v[0][k]),n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],l=Math.hypot(...n);if(l<1e-6)continue;const u=n.map(x=>x/l);if(u[1]<0)continue;if(u[1]>.80)continue;const[d]=pathAt(c[0],c[2]);if(d>9)continue;F.push({m,q,v,u,w:l/2,s:area+=l/2})}}
 const L=out[j.to]??=[];const mine=[];const cnt={};for(const kind in j.n){let k=0;for(let t=0;t<j.n[kind]*60&&k<j.n[kind];t++){const g=rnd()*area,f=F.find(f=>f.s>=g);let a=rnd(),b=rnd();if(a+b>1){a=1-a;b=1-b}const c=[0,1,2].map(i=>f.v[0][i]*(1-a-b)+f.v[1][i]*a+f.v[2][i]*b),[d,py]=pathAt(c[0],c[2]),up=c[1]-py;
   if(up<.25||up<2.1&&d<1.35||kind==='grass'&&f.u[1]<.38||kind==='fern'&&f.u[1]>.72||kind==='vine'&&(f.u[1]>.5||up<2.4)||kind==='broad'&&f.u[1]<.3)continue;if(j.skip?.(c[0],-c[2],c[1]))continue;
   if(mine.some(q=>Math.hypot(q.x-c[0],q.y-c[1],q.z-c[2])<(kind==='grass'&&q.k==='grass'?.16:.62)))continue;if(rock.some(p=>Math.hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2])<.30))continue;
   const h=Math.hypot(f.u[0],f.u[2])||1,o=[f.u[0]/h,f.u[2]/h],n=kind==='vine'?f.u.map((v,i)=>(i===1?1:0)-v*f.u[1]+v*.12):kind==='grass'?[o[0]*.55,.8,o[1]*.55]:[o[0]*.62,.78,o[1]*.62],e=[0,1,2].map(i=>f.q.reduce((s,p,r)=>s+(f.m.A.irr[0][p*4+i]/255)**3*[1-a-b,a,b][r],0)*(j.from==='forest'?.42+.58*Math.min(1,Math.max(0,(c[0]-195)/9)):1));   // 협곡 쪽 숲 땅은 뷰어가 이만큼 어둡게 잇는다(real.js 의 fg_)
  
   const s=kind==='fern'?rr(.55,1.05):kind==='broad'?rr(.55,.95):kind==='grass'?rr(.8,1.5):rr(.75,1.2),turn=kind==='vine'?((Math.atan2(-o[1],o[0])/6.28318)%1+1)%1:rnd();
   // 무리 짓기: 풀은 고른 자리 둘레에 두세 포기를 함께 놓는다
   for(let i=0;i<(kind==='grass'?2+(rnd()*2|0):1);i++){const g=i?rr(-.22,.22):0,q={k:kind,x:c[0]-o[1]*g+(kind==='vine'?o[0]*.10:0),y:c[1]-.03,z:c[2]+o[0]*g+(kind==='vine'?o[1]*.10:0),n,s:s*rr(.8,1.05),a:turn+(kind==='vine'?0:i*.31)%1,r:rr(0,.55),e};L.push(q);mine.push(q)}k++}cnt[kind]=k}
 console.log(j.from,'->',j.to,'가파른 넓이',area.toFixed(0),'m²',JSON.stringify(cnt))}
 const D={};for(const z in out){const L=out[z],lo=[0,1,2].map(c=>Math.floor(Math.min(...L.map(q=>[q.x,q.y,q.z][c])))),B=Buffer.alloc(L.length*16),E=Buffer.alloc(L.length*3);L.forEach((q,i)=>{const o=i*16,l=Math.hypot(...q.n);[q.x,q.y,q.z].forEach((v,c)=>B.writeUInt16LE(Math.round((v-lo[c])*400),o+c*2));B[o+6]=KIND.indexOf(q.k);B[o+7]=rnd()*256|0;q.n.forEach((v,c)=>B.writeInt8(Math.round(v/l*127),o+8+c));B[o+11]=Math.round((q.a%1)*255);B[o+12]=Math.round(q.s/2*255);B[o+13]=Math.round(q.r*254);q.e.forEach((v,c)=>E[i*3+c]=Math.round(Math.cbrt(Math.min(1,v*1.15))*255))});D[z]=[lo,B.toString('base64'),E.toString('base64')];console.log(z,L.length,'포기')}
 fs.writeFileSync(HERE+'cliff_data.js','// 깎인 비탈에 매달린 식물. make_cliff.js 가 만든다(손으로 고치지 않는다). 틀은 verge_data.js 와 같다\nexport default '+JSON.stringify(D)+';\n')})();
