// 한 파일판: 뒤에 이어지는 자료 덩어리를 읽는 대로 Blob 으로 바꾸고 원래 글자는 버린다. fetch 는 여기 있는 것을 먼저 돌려준다
{const F=new Map(),N=@N@,real=window.fetch.bind(window),lt=document.getElementById('lt');
window.__take=type=>{const s=document.currentScript.previousElementSibling,t=s.textContent;let a;if(Uint8Array.fromBase64)a=Uint8Array.fromBase64(t);else{const b=atob(t);a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i)}
 F.set(s.dataset.f,new Blob([a],{type}));s.remove();document.currentScript.remove();lt.textContent='Opening files '+Math.round(F.size/N*100)+'%'};
const urls=new Map();window.__url=u=>{if(!F.has(u))return u;if(!urls.has(u))urls.set(u,URL.createObjectURL(F.get(u)));return urls.get(u)};
window.fetch=(u,o)=>typeof u==='string'&&F.has(u)?Promise.resolve(new Response(F.get(u))):real(u,o)}
