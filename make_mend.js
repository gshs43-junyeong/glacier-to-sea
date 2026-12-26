// 뿌리가 뜬 식물의 표: node make_mend.js 폴더 -> site/mend_data.js. 폴더에는 구역마다 pl_구역.json([[x,y,z](three 좌표), 종류, [서, 남, 위 로 옮길 m], 틈]) 이 있다.
// 묶음(이름.차례)마다 [번호의 차이(2바이트), dx, dy, dz(cm)] 를 잇는다. 읽는 쪽은 site/mend.js. 꾸러미를 다시 구우면 번호가 달라지므로 다시 돌린다
const fs=require('fs'),path=require('path'),HERE=path.join(__dirname,'site')+'/',DIR=process.argv[2]||'.';
const src=fs.readFileSync(HERE+'zpk.js','utf8'),decode=(0,eval)('('+src.slice(src.indexOf('async function decode'),src.indexOf('// ---------- Worker')).trim()+')');
(async()=>{const out={};for(const z of['ice','gorge','forest','ruins']){const f=`${DIR}/pl_${z}.json`;if(!fs.existsSync(f))continue;const r=await decode(new Uint8Array(fs.readFileSync(HERE+`z_${z}.png`))),K=(x,y,h)=>Math.round(x*50)+','+Math.round(y*50)+','+Math.round(h*50),M=new Map(),C={};
  for(const m of r.meshes){if(m.mat!=='inst')continue;const nm=m.name+'.'+(C[m.name]=(C[m.name]??-1)+1);   // 같은 이름의 묶음이 여럿이라 몇 번째인지를 붙인다
   const P=m.A.position[0];for(let i=0;i<P.length/3;i++)M.set(K(P[i*3],P[i*3+1],P[i*3+2]),[nm,i])}
  const B={};let miss=0;for(const[p,,d]of JSON.parse(fs.readFileSync(f))){let h=null;for(let a=-1;a<2&&!h;a++)for(let b=-1;b<2&&!h;b++)for(let c=-1;c<2&&!h;c++)h=M.get(K(p[0]+a*.01,p[1]+b*.01,p[2]+c*.01));if(!h){miss++;continue}(B[h[0]]??=new Map()).set(h[1],[d[0],d[2],-d[1]].map(v=>Math.max(-127,Math.min(127,Math.round(v*100)))))}
  let n=0;out[z]={};for(const k in B){const b=[];let q=0;for(const[i,d]of[...B[k]].sort((a,c)=>a[0]-c[0])){const e=i-q;q=i;b.push(e&255,e>>8,...d.map(v=>v&255));n++}out[z][k]=Buffer.from(b).toString('base64')}console.log(z,'옮김',n,'원본에 없음(불러올 때 더 심은 것)',miss)}
 fs.writeFileSync(HERE+'mend_data.js','// make_mend.js 가 만든다(손으로 고치지 않는다)\nexport default '+JSON.stringify(out)+';\n');console.log('mend_data.js',fs.statSync(HERE+'mend_data.js').size)})();
