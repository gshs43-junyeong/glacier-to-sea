// 지나갈 때 잎이 정말 흔들리는지 화소로 본다: node brushtest.js [구역 x,y,z,yaw ...]
// 걷다가 멈춘 한 장면을 몸의 물살을 켠 채와 끈 채로 그려 견준다. 합치다가 호출 한 줄이 빠져도, 유니폼 이름이 겹쳐도 여기서 걸린다. 하나라도 틀리면 1
const {serve,browser,page}=require('./shot.js');const L=process.argv.slice(2);if(!L.length)L.push('forest 235.2,80.5,32.2,0.95','ruins 344,72,14.2,-1.6');
(async()=>{const sv=serve(),b=await browser();let bad=0;for(const l of L){const[z,q]=l.split(' '),p=await page(b,400,225,`shot=1&fix=1&z=${z}&p=${q},-.25`);
 const r=await p.evaluate(async()=>{const w=__w,F=(await import('/act/field.js')).FU,c=document.querySelector('canvas'),k=document.createElement('canvas');k.width=400;k.height=225;const g=k.getContext('2d',{willReadFrequently:true});
  let t=performance.now()+1e3;window.__norender=true;const go=n=>{for(let i=0;i<n;i++)w.step(t+=33)};go(12);const a=w.pos.clone();w.K.add('KeyW');go(26);window.__norender=false;w.step(t+=33);
  const grab=()=>{w.step(t);g.drawImage(c,0,0,400,225);return g.getImageData(0,0,400,225).data};const S=F.bodyS;if(!S)return{no:1};
  const A=grab(),A2=grab(),v=S.value.w;S.value.w=0;const B=grab();S.value.w=v;const d=(x,y)=>{let n=0;for(let i=0;i<x.length;i+=4)if(Math.abs(x[i]-y[i])+Math.abs(x[i+1]-y[i+1])+Math.abs(x[i+2]-y[i+2])>24)n++;return n/x.length*400};
  return{걸은:a.distanceTo(w.pos),켜짐:v,가만:d(A,A2),물살:d(A,B)}});
 const ok=!r.no&&r.걸은>.5&&r.켜짐>.5&&r.물살>.4&&r.물살>r.가만*4;if(!ok)bad++;console.log(ok?'맞음':'틀림',z,r.no?'bodyS 없음':`걸은 거리 ${r.걸은.toFixed(2)} m, 켜짐 ${r.켜짐}, 같은 장면 두 번 ${r.가만.toFixed(2)}%, 물살 켬/끔 ${r.물살.toFixed(2)}%`);await p.close()}
 await b.close();sv.close();process.exit(bad?1:0)})().catch(e=>{console.log('FAIL',e.message.slice(0,500));process.exit(1)});
