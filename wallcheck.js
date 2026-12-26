// 걷는 바닥 검사: 바닥 칸에 섰을 때 눈높이(1.3~1.78 m) 둘레 .35 m 안에 돌·바위·나무 형상이 들어오는 칸을 센다: node wallcheck.js [구역,구역] [보일 무리 수]
// WRITE=1: 몸(.8~1.78 m, 반지름 .4 m)에 걸리는 칸을 site/solid_t.js 의 표로 적는다. 불러올 때 solid.js 가 그 칸을 걷는 바닥에서 지운다. 담이나 길을 고치면 다시 돌린다
// 동선에서 걸어서 닿는 칸만 본다. 동선 위의 칸이 걸리면 지우지 않고 '길 위' 로 알린다
const {serve,browser,page}=require('./shot.js'),fs=require('fs'),W=!!process.env.WRITE,F=__dirname+'/site/solid_t.js';
(async()=>{const s=serve(),b=await browser(),p=await page(b,160,90,'shot=1&fix=1&hold=1&z=ice'),want=(process.argv[2]||'ice,gorge,cistern,forest,ruins').split(','),top=+(process.argv[3]||12);
 const R=await p.evaluate(async([want,W])=>{window.__norender=true;const w=__w,{load}=await import('/zpk.js'),S=await import('/solid.js').catch(()=>null),Q={},T=[];
  const cls=m=>/_lod$|gravel/.test(m.name)?0:/^(rstone|stone_lm|hall|hallgate_lm|mouth_rk|ring_st|hallrock_lm)/.test(m.mat)?'돌':/^rwood/.test(m.mat)?'나무':/^(rrock|rock_lm|tube|tn|rice|rlime)/.test(m.mat)?'바위':0;
  // 표를 적을 때는 이미 지운 칸도 다시 본다
  if(W&&S)S.off(true);
  for(const k in w.Z){const q=await load(`z_${k}.png`);await w.TN.before(k,q);Q[k]=q;for(const m of q.meshes){const c=cls(m);if(c)T.push([c,m.geo.attributes.position.array,m.geo.index.array,m.name==='tube0'])}}
  for(let i=0;i<200&&!w.TN.ready;i++)await new Promise(r=>setTimeout(r,50));w.TN.group.traverse(o=>{const g=o.geometry;if(o.isMesh&&g.attributes.position?.array&&g.index?.array&&g.attributes.lit)T.push(['돌',g.attributes.position.array,g.index.array])});
  const out={};for(const k of want){const h=Q[k].info.walk,nx=h.nx,ny=h.ny,st=h.st,H=new Float32Array(nx*ny).fill(NaN),wk=Q[k].walk;
   for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const z=wk.z(h.x0+i*st,h.y0+j*st);if(z!=null)H[i*ny+j]=z}
   // 동선 위의 칸
   const path=new Uint8Array(nx*ny),seed=[];for(let d=0;d<w.len;d+=.1){const q=w.crv.getPointAt(d/w.len),i=Math.round((q.x-h.x0)/st),j=Math.round((-q.z-h.y0)/st);if(i<0||j<0||i>=nx||j>=ny)continue;const n=i*ny+j;if(Math.abs(H[n]-q.y)<1&&!path[n]){path[n]=1;seed.push(n)}}
   const near=new Uint8Array(nx*ny);for(const n of seed){const i=n/ny|0,j=n%ny;for(let a=-4;a<5;a++)for(let b=-4;b<5;b++)if(a*a+b*b<13&&i+a>=0&&j+b>=0&&i+a<nx&&j+b<ny)near[(i+a)*ny+j+b]=1}   // 동선에서 .9 m 안: 좁은 문과 통나무 속이 막히지 않게 반지름을 .32 m(나무는 .2 m)로 줄인다
   const keep=new Uint8Array(nx*ny);for(const n of seed)for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const m=n+a*ny+b;if(m>=0&&m<keep.length)keep[m]=1}   // 동선에서 한 칸 안은 지우지 않는다
   // 형상 -> 칸
   const eye=new Uint8Array(nx*ny),body=new Uint8Array(nx*ny),C=['','돌','바위','나무'];
   const clip=(P,z,up)=>{const o=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],da=up?a[2]-z:z-a[2],db=up?b[2]-z:z-b[2];if(da>=0)o.push(a);if(da>=0!==db>=0){const t=da/(da-db);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,z])}}return o};
   const dist=(P,x,y)=>{let m=1e9,a=0,s=0,inn=true;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],dx=q[0]-p[0],dy=q[1]-p[1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((x-p[0])*dx+(y-p[1])*dy)/l)):0;m=Math.min(m,Math.hypot(p[0]+dx*t-x,p[1]+dy*t-y));const c=dx*(y-p[1])-dy*(x-p[0]);if(Math.abs(c)>1e-9){if(s&&Math.sign(c)!==s)inn=false;s=Math.sign(c)}}return inn&&s?0:m};
   const r0=.4;for(const[c,a,I,old]of T){if(old)continue;const ci=C.indexOf(c);for(let t=0;t<I.length;t+=3){if(I[t]===I[t+1]&&I[t]===I[t+2])continue;const P=[0,1,2].map(j=>{const v=I[t+j]*3;return[a[v],-a[v+2],a[v+1]]}),x0=Math.min(P[0][0],P[1][0],P[2][0])-r0,x1=Math.max(P[0][0],P[1][0],P[2][0])+r0;if(x1<h.x0||x0>h.x0+nx*st)continue;const y0=Math.min(P[0][1],P[1][1],P[2][1])-r0,y1=Math.max(P[0][1],P[1][1],P[2][1])+r0,z0=Math.min(P[0][2],P[1][2],P[2][2]),z1=Math.max(P[0][2],P[1][2],P[2][2]);
     for(let i=Math.max(0,Math.ceil((x0-h.x0)/st));i<nx&&h.x0+i*st<=x1;i++)for(let j=Math.max(0,Math.ceil((y0-h.y0)/st));j<ny&&h.y0+j*st<=y1;j++){const n=i*ny+j,g=H[n];if(!(g===g)||z1<g+.8||z0>g+1.78||eye[n]&&body[n])continue;const x=h.x0+i*st,y=h.y0+j*st;
      if(!body[n]){const q=clip(clip(P,g+.8,true),g+1.78,false);if(q.length>1&&dist(q,x,y)<=(near[n]?ci===3?.2:.32:.4))body[n]=ci}if(!eye[n]&&z1>g+1.3){const q=clip(clip(P,g+1.3,true),g+1.78,false);if(q.length>1&&dist(q,x,y)<=.35)eye[n]=ci}}}}
   const flood=X=>{const v=new Uint8Array(nx*ny),q=seed.filter(n=>!X||!X[n]);for(const n of q)v[n]=1;while(q.length){const n=q.pop(),i=n/ny|0,j=n%ny;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const I=i+a,J=j+b,m=I*ny+J;if(I<0||J<0||I>=nx||J>=ny||v[m]||!(H[m]===H[m])||Math.abs(H[m]-H[n])>=.8||X?.[m])continue;v[m]=1;q.push(m)}}return v};
   const v0=flood(null),cut=new Uint8Array(nx*ny),onp=[],alone=X=>{const v=new Uint8Array(nx*ny),q=[seed[0]];v[seed[0]]=1;while(q.length){const n=q.pop(),i=n/ny|0,j=n%ny;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const m=(i+a)*ny+j+b;if(i+a<0||j+b<0||i+a>=nx||j+b>=ny||v[m]||X[m]||!(H[m]===H[m])||Math.abs(H[m]-H[n])>=.8)continue;v[m]=1;q.push(m)}}return seed.filter(n=>!v[n]&&!X[n]).length};for(let n=0;n<cut.length;n++)if(body[n]&&v0[n]){if(keep[n])onp.push([+(h.x0+(n/ny|0)*st).toFixed(2),+(h.y0+n%ny*st).toFixed(2),C[body[n]],eye[n]?'눈':'몸']);else cut[n]=1}
   const v1=flood(cut),grp=[],seen=new Uint8Array(nx*ny),cnt={돌:0,바위:0,나무:0};let reach=0,after=0;for(let n=0;n<cut.length;n++){reach+=v0[n];after+=v1[n];if(eye[n]&&v0[n]){cnt[C[eye[n]]]++;if(!seen[n]){const q=[n],G=[];seen[n]=1;while(q.length){const m=q.pop();G.push(m);const i=m/ny|0,j=m%ny;for(let a=-2;a<3;a++)for(let b=-2;b<3;b++){const I=i+a,J=j+b,u=I*ny+J;if(I>=0&&J>=0&&I<nx&&J<ny&&!seen[u]&&eye[u]&&v0[u]){seen[u]=1;q.push(u)}}}let X=0,Y=0,Z=0;for(const m of G){X+=m/ny|0;Y+=m%ny;Z+=H[m]}grp.push([G.length,+(h.x0+X/G.length*st).toFixed(1),+(h.y0+Y/G.length*st).toFixed(1),+(Z/G.length).toFixed(1),C[eye[n]]])}}}
   let run='',at=0;for(let n=0;n<cut.length;n++)if(cut[n]){let e=n;while(e<cut.length&&cut[e])e++;run+=(run?' ':'')+(n-at).toString(36)+(e-n>1?'.'+(e-n).toString(36):'');at=e;n=e}
   out[k]={닿는칸:reach,눈높이에걸린칸:cnt,지울칸:cut.reduce((a,b)=>a+b,0),지운뒤닿는칸:after,끊긴길칸:[alone(new Uint8Array(nx*ny)),alone(cut)],길위:onp,grp:grp.sort((a,b)=>b[0]-a[0]),run}}return out},[want,W]);
 for(const k in R){const{run,grp,길위,...o}=R[k];console.log(k,JSON.stringify(o),'\n  길 위',길위.length,JSON.stringify(길위.slice(0,30)),'\n  무리',grp.length,grp.slice(0,top).map(g=>g.join(',')).join(' | '))}
 if(W){const m=fs.existsSync(F)?fs.readFileSync(F,'utf8'):'',old={};for(const x of m.matchAll(/^ (\w+):'([^']*)'/gm))old[x[1]]=x[2];for(const k in R)old[k]=R[k].run;fs.writeFileSync(F,HEAD+'export const T={\n'+Object.entries(old).map(([k,v])=>` ${k}:'${v}'`).join(',\n')+'};\n');console.log('solid_t.js',fs.statSync(F).size>>10,'KB')}
 await b.close();s.close();process.exit(0)})().catch(e=>{console.log('FAIL',e.stack.slice(0,800));process.exit(1)});
const HEAD=`// 걷는 바닥에서 지울 칸(solid.js 가 읽는다). WRITE=1 node wallcheck.js 가 적는다. 손으로 고치지 않는다
// 칸 번호는 i*ny+j. '건너뛴 수.이어진 수' 를 36진법으로 이어 적었다
`;
