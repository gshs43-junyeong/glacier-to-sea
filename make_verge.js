// 길섶 식물: node make_verge.js 가 구운 구역(z_*.png)을 읽어 걷는 이의 몸에 닿을 자리(길 가운데에서 .9~1.7 m)에 포기를 더 심고 site/verge_data.js 에 쓴다(심는 쪽은 site/verge.js). 빛은 다시 굽지 않는다.
// 밝기: 그 자리 땅에 구운 하늘빛(삼각형 안에서 섞은 값) x 둘레 식물이 제 발밑 땅보다 밝거나 어두운 비. 해가 드는지는 뷰어의 그림자 지도가 정하므로 저절로 맞는다. 구역을 다시 구우면 이것도 다시 돌린다
const fs=require('fs'),path=require('path'),asset=process.env.SITE?n=>process.env.SITE+n:require('./where.js').asset,HERE=path.join(__dirname,'site')+'/';
const src=fs.readFileSync(HERE+'zpk.js','utf8'),decode=(0,eval)('('+src.slice(src.indexOf('async function decode'),src.indexOf('// ---------- Worker')).trim()+')');
const W=JSON.parse(fs.readFileSync(HERE+'world.json'));let seed=7;const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},rr=(a,b)=>a+(b-a)*rnd(),nor=()=>Math.sqrt(-2*Math.log(1-rnd()))*Math.cos(6.2832*rnd());
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},h2=(i,j)=>{const s=Math.sin(i*127.1+j*311.7)*43758.5453;return s-Math.floor(s)};
const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=sm(0,1,x-i),v=sm(0,1,z-j);return(h2(i,j)*(1-u)+h2(i+1,j)*u)*(1-v)+(h2(i,j+1)*(1-u)+h2(i+1,j+1)*u)*v};
// 길을 .25 m 마다 고르게 나눈 점(three 좌표)과 굽은 정도. 양수면 왼쪽으로 굽는다
const PT=[];{const T=W.tour;let c=0;for(let i=0;i<T.length;i++){const a=T[i],b=T[(i+1)%T.length],l=Math.hypot(b[0]-a[0],b[2]-a[2]);while(c<l){const u=c/l;PT.push([0,1,2].map(k=>a[k]+(b[k]-a[k])*u));c+=.25}c-=l}}
const N=PT.length,at=i=>PT[(i+N)%N],tan=(i,k=4)=>{const a=at(i-k),b=at(i+k),l=Math.hypot(b[0]-a[0],b[2]-a[2])||1;return[(b[0]-a[0])/l,(b[2]-a[2])/l]};
const G=.5,KIND=['fern','broad','grass'],SPEC={   // 구역마다 길의 어디(x 범위), 얼마나 자주, 무엇을 심는지
 ice:{x:[62,107],every:3.0,fern:.25,broad:0,tall:.75,dry:.35,ear:.15},
 gorge:{x:[107,199],every:1.9,fern:.62,broad:.34,tall:.55,dry:.18,ear:.05},
 ruins:{x:[300,440],every:1.9,fern:.16,broad:.16,tall:.95,dry:.80,ear:.60}};
(async()=>{const out={};let total={};for(const zone in SPEC){const Q=SPEC[zone],r=await decode(new Uint8Array(fs.readFileSync(asset(`z_${zone}.png`)))),near=new Map(),key=(x,z)=>Math.floor(x/G)*8192+Math.floor(z/G);
 const seg=[];for(let i=0;i<N;i++){const p=PT[i];if(p[0]>=Q.x[0]&&p[0]<=Q.x[1])seg.push(i)}for(const i of seg){const p=PT[i];for(let a=-6;a<=6;a++)for(let b=-6;b<=6;b++)near.set(key(p[0]+a*G,p[2]+b*G),[[],[]])}
 // 땅(0)과 땅 아닌 것(1)의 삼각형을 칸에 담는다
 const water=[];for(const m of r.meshes){if(m.mat==='inst'||m.mat==='base'||m.name.endsWith('_lod'))continue;const P=m.A.position[0],I=m.idx,g=m.name==='ground'?0:1,wet=/^(pool|brook|spring)$/.test(m.name);if(/^(fall|lamp|wheel|tide)$/.test(m.name))continue;if(wet){for(let i=0;i<P.length;i+=3)water.push([P[i],P[i+1],P[i+2]]);}
  for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,x0=Math.min(P[a],P[b],P[c]),x1=Math.max(P[a],P[b],P[c]),z0=Math.min(P[a+2],P[b+2],P[c+2]),z1=Math.max(P[a+2],P[b+2],P[c+2]);for(let i=Math.floor(x0/G);i<=Math.floor(x1/G);i++)for(let j=Math.floor(z0/G);j<=Math.floor(z1/G);j++)near.get(i*8192+j)?.[g].push([m,a,b,c])}}
 // 곧게 내려다본 면들. 땅이면 높이, 법선, 구운 빛(펼친 값)
 const hit=([m,a,b,c],x,z)=>{const P=m.A.position[0],ax=P[a],az=P[a+2],ux=P[b]-ax,uz=P[b+2]-az,vx=P[c]-ax,vz=P[c+2]-az,D=ux*vz-uz*vx;if(Math.abs(D)<1e-10)return null;const u=((x-ax)*vz-(z-az)*vx)/D,v=(ux*(z-az)-uz*(x-ax))/D;if(u<-1e-4||v<-1e-4||u+v>1.0001)return null;return[P[a+1]+u*(P[b+1]-P[a+1])+v*(P[c+1]-P[a+1]),u,v]};
 const ground=(x,z,y)=>{let B=null;for(const t of near.get(key(x,z))?.[0]||[]){const h=hit(t,x,z);if(h&&Math.abs(h[0]-y)<1.6&&(!B||Math.abs(h[0]-y)<Math.abs(B.y-y))){const[m,a,b,c]=t,n=m.A.normal[0],e=m.A.irr[0],w=[1-h[1]-h[2],h[1],h[2]],q=[a,b,c].map(k=>k/3*4);B={y:h[0],n:[0,1,2].map(k=>q.reduce((s,i,j)=>s+n[i+k]/127*w[j],0)),e:[0,1,2].map(k=>q.reduce((s,i,j)=>s+(e[i+k]/255)**3*w[j],0))}}}return B};
 const solid=(x,z,lo,hi)=>{for(const t of near.get(key(x,z))?.[1]||[]){const h=hit(t,x,z);if(h&&h[0]>lo&&h[0]<hi)return h[0]}return null};
 const clear=(x,z,y,R)=>{for(let k=0;k<7;k++){const a=k*1.0472,q=k<6?R:0;if(solid(x+q*Math.cos(a),z+q*Math.sin(a),y+.015,y+1.7)!=null)return false}return true};
 // 돌 밑동: 둘레 .2~.6 m 에 무릎 아래 돌이 얼마나 있나
 const foot=(x,z,y)=>{let n=0;for(let k=0;k<12;k++){const a=k*.5236,q=k%2?.28:.55;if(solid(x+q*Math.cos(a),z+q*Math.sin(a),y+.08,y+1.4)!=null)n++}return n/12};
 const wetAt=(x,z,y)=>{let m=9;for(const w of water)if(Math.abs(w[1]-y)<1.2)m=Math.min(m,Math.hypot(w[0]-x,w[2]-z));return m};
 // 이미 있는 식물: 자리와, 발밑 땅에 견준 밝기
 const old=[];for(const m of r.meshes){if(m.mat!=='inst')continue;const k=m.name.replace(/\d+$/,'');if(k==='vine'||k==='flower')continue;const P=m.A.position[0],e=m.A.irr[0];for(let i=0;i<P.length/3;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];if(!near.has(key(x,z)))continue;const g=ground(x,z,y);if(!g)continue;const rt=[0,1,2].map(c=>((e[i*4+c]/255)**3+2e-4)/(g.e[c]+2e-4));old.push([x,y,z,k==='fern'||k==='broad'?k:'grass',rt])}}
 const ratio=(x,z,grass)=>{const L=old.map(o=>[Math.hypot(o[0]-x,o[2]-z)+((o[3]==='grass')===grass?0:1.5),o[4]]).sort((a,b)=>a[0]-b[0]).slice(0,11);return[0,1,2].map(c=>{const v=L.map(l=>l[1][c]).sort((a,b)=>a-b);return Math.min(1.8,Math.max(.5,v[v.length>>1]??1))})};
 const pathD=(x,z)=>{let m=9;for(const i of seg){const p=PT[i],d=Math.abs(p[0]-x)+Math.abs(p[2]-z);if(d<m*1.5)m=Math.min(m,Math.hypot(p[0]-x,p[2]-z))}return m};
 const L=[],put=(kind,x,z,y0,s,dry,ear=0,gap=.22)=>{const d=pathD(x,z);if(d<(kind==='grass'?.80:.90+.72*Math.max(0,s-1.05))||d>2.6)return false;const g=ground(x,z,y0);if(!g||g.n[1]<.62||!clear(x,z,g.y,kind==='grass'?.07:.14))return false;
   for(const q of L)if(Math.hypot(q.x-x,q.z-z)<(kind==='grass'||q.k==='grass'?.10:gap))return false;if(kind!=='grass')for(const o of old)if(o[3]!=='grass'&&Math.hypot(o[0]-x,o[2]-z)<.45)return false;
   const rt=ratio(x,z,kind==='grass'),n=[g.n[0]*.55,1,g.n[2]*.55],l=Math.hypot(...n);L.push({k:kind,x,y:g.y-.02,z,n:n.map(v=>v/l),s:Math.min(2,s),a:rnd(),r:dry,ear,e:g.e.map((v,c)=>Math.min(1,v*rt[c]))});return true};
 // 무리의 한가운데를 고른다. 굽은 안쪽, 돌 밑동, 물가, 느린 얼룩(noise)이 겹칠수록 잘 뽑히고, 좁은 데와 낮은 천장 아래는 뺀다
 const C=[];for(const i of seg){const p=PT[i],t=tan(i),t0=tan(i-8),t1=tan(i+8),bend=(t0[0]*t1[1]-t0[1]*t1[0]);const g0=ground(p[0],p[2],p[1]);if(!g0||Math.abs(g0.y-p[1])>.6&&!W)continue;
  for(const side of[-1,1])for(let k=0;k<2;k++){const d=rr(.98,1.65),x=p[0]-t[1]*side*d+t[0]*rr(-.12,.12),z=p[2]+t[0]*side*d+t[1]*rr(-.12,.12);if(pathD(x,z)<.92)continue;const g=ground(x,z,p[1]);if(!g||!clear(x,z,g.y,.12)||!old.some(o=>Math.hypot(o[0]-x,o[2]-z)<5))continue;
   // 좁은 자리: 이쪽이 길에서 2 m 안에 벽이면 심지 않는다
   if(solid(p[0]-t[1]*side*(d+.45),p[2]+t[0]*side*(d+.45),g.y+1.1,g.y+3)!=null&&solid(p[0]+t[1]*side*1.3,p[2]-t[0]*side*1.3,p[1]+1.1,p[1]+3)!=null)continue;
   const w=.10+1.5*sm(.02,.35,-bend*side)+.9*sm(0,.35,foot(x,z,g.y))+.8*sm(2.2,.4,wetAt(x,z,g.y))+1.5*sm(.50,.82,noise(x*.23+9,z*.23));C.push([w*(.35+rnd()),x,z,g.y,i,side,wetAt(x,z,g.y),foot(x,z,g.y)])}}
 C.sort((a,b)=>b[0]-a[0]);const want=Math.round(seg.length*.25*2/Q.every/2),M=[];for(const c of C){if(M.length>=want)break;const gap=1.0+1.9*h2(c[1]*3.1,c[2]*2.7)**2*2;if(M.some(m=>Math.hypot(m[1]-c[1],m[2]-c[2])<gap))continue;M.push(c)}
 for(const[w,x,z,y,i,side,wet,ft]of M){const t=tan(i),st_=sm(.14,.34,Math.abs(at(i+8)[1]-at(i-8)[1])/4),damp=sm(2.5,.5,wet)*.35+ft*.25,f=rnd(),big=.75+.55*rnd()**.7;let main='tall';if(f<Q.fern+damp*Q.fern)main='fern';else if(f<Q.fern+Q.broad+damp)main='broad';
  const spot=(r)=>{const a=rnd()*6.2832,q=r*Math.sqrt(rnd()),al=q*Math.cos(a)*1.5,ac=q*Math.sin(a)*.8;return[x+t[0]*al-t[1]*ac,z+t[1]*al+t[0]*ac]},near_=(k,n,r,s0,s1,dry,ear=0)=>{for(let j=0;j<n;j++)for(let q=0;q<5;q++){const[a,b]=spot(r),e=Math.hypot(a-x,b-z)/r;if(put(k,a,b,y,rr(s0,s1)*(1.12-.35*e)*(k==='grass'?1:big),Math.min(1,Math.max(0,dry+nor()*.16)),ear&&rnd()<ear?rr(.7,1):0,k==='broad'?.28:.42))break}};
  if(main==='fern'){   // 비탈에서는 앞을 보면 발밑 7 m 안이 화면 아래로 빠진다. 허리까지 오는 큰 고사리를 조금 물려 심어 눈에 들게 한다
   if(st_>.5){const o=pathD(x,z),n=Math.max(0,1.55-o),e=.05;const gx=(pathD(x+e,z)-pathD(x-e,z))/.1,gz=(pathD(x,z+e)-pathD(x,z-e))/.1;put('fern',x+gx*n,z+gz*n,y,rr(1.30,1.62),rr(0,.5));near_('fern',rnd()<.5?1:0,.9,.9,1.2,.3)}
   else{put('fern',x,z,y,big*rr(1.0,1.25),rr(0,.6));near_('fern',rnd()<.55?1:rnd()<.5?2:0,.75,.65,.95,.3)};if(rnd()<Q.broad*1.5)near_('broad',1+(rnd()*2|0),.7,.8,1.15,.35);near_('grass',3+(rnd()*4|0),.9,.9,1.6,Q.dry*.7,Q.ear)}
  else if(main==='broad'){near_('broad',2+(rnd()*4|0),.55,.8,1.35,.35);near_('grass',2+(rnd()*4|0),.8,.8,1.5,Q.dry*.7,Q.ear)}
  if(rnd()<Q.tall||main==='tall'){const n=main==='tall'?8+(rnd()*13|0):4+(rnd()*5|0);near_('grass',n,main==='tall'?.62:.8,1.35+.35*st_,2.0+.1*st_,Q.dry,Q.ear)}}
 // 띠 엮음: 7바이트 자리(무리 원점에서 2 mm) ... 그냥 숫자 줄이면 충분히 작다
 const lo=[0,1,2].map(c=>Math.floor(Math.min(...L.map(q=>[q.x,q.y,q.z][c])))),B=Buffer.alloc(L.length*16);L.forEach((q,i)=>{const o=i*16;[q.x,q.y,q.z].forEach((v,c)=>B.writeUInt16LE(Math.round((v-lo[c])*400),o+c*2));B[o+6]=KIND.indexOf(q.k);B[o+7]=rnd()*256|0;q.n.forEach((v,c)=>B.writeInt8(Math.round(v*127),o+8+c));B[o+11]=Math.round(q.a*255);B[o+12]=Math.round(q.s/2*255);B[o+13]=Math.round(q.r*127)*2+(0);B[o+14]=Math.round(q.ear*255);B[o+15]=0});
 const E=Buffer.alloc(L.length*3);L.forEach((q,i)=>q.e.forEach((v,c)=>E[i*3+c]=Math.round(Math.cbrt(v)*255)));out[zone]=[lo,B.toString('base64'),E.toString('base64')];
 const n={};for(const q of L)n[q.k]=(n[q.k]||0)+1;const tri=(n.fern||0)*330+(n.broad||0)*100+(n.grass||0)*47;let mx=0;for(const i of seg){const p=PT[i];let s=0;for(const q of L)if(Math.hypot(q.x-p[0],q.z-p[2])<45)s+=q.k==='fern'?330:q.k==='broad'?100:47;mx=Math.max(mx,s)}
 // 길을 따라가며 2.2 m 안에 심은 것이 닿는 비율
 const cov=seg.filter(i=>L.some(q=>Math.hypot(q.x-PT[i][0],q.z-PT[i][2])<1.7)).length/seg.length,far=seg.filter(i=>old.some(o=>o[3]!=='grass'&&Math.hypot(o[0]-PT[i][0],o[2]-PT[i][2])<1.7)).length/seg.length;
 console.log(zone,'무리',M.length,'/',want,JSON.stringify(n),'삼각형',tri,'45 m 안 최대',mx,'| 길에서 1.7 m 안 닿는 곳: 전',far.toFixed(2),'새로',cov.toFixed(2),'밝기비 가운데',ratio(L[0].x,L[0].z,true).map(v=>v.toFixed(2)).join())}
 fs.writeFileSync(HERE+'verge_data.js','// 길섶에 더 심은 식물. make_verge.js 가 만든다(손으로 고치지 않는다). 구역: [원점, 포기마다 16바이트(자리 3x2 (1/400 m), 종류, 난수, 법선 3, 돌림, 크기/2, 마름, 이삭, 빈칸), 하늘빛 3바이트]\nexport default '+JSON.stringify(out)+';\n');console.log('verge_data.js',fs.statSync(HERE+'verge_data.js').size)})();
