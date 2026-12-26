// 가려져 안 보이는 것 빼기. 걷는 자리(2 m 칸)마다 무엇이 보이는지 미리 구한 표(vis.json, 만드는 스크립트는 ../pvs.mjs)를 읽어, 벽 너머의 묶음을 그리지 않는다.
// 의심스러우면 모두 그린다: 표에 없는 자리나 물체, 구역을 다시 구워 바위 형상이 달라졌을 때, 눈높이가 걷는 높이와 다를 때.
import * as THREE from 'three';
import {bytes} from './zpk.js';
export const ST=2,SOLID=/^r(rock|ground|stone|wood)$/;
const h32=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return(h>>>0).toString(36)};
// 물체마다 형상으로 만든 이름. 형상이 바뀌면 이름도 바뀌어 표에서 빠지고, 그러면 늘 그린다
export const ident=(o,k)=>{const g=o.geometry,s=g.boundingSphere||(g.computeBoundingSphere(),g.boundingSphere),f=v=>Math.round(v*10);return h32([k,o.userData.mk||'',o.userData.nm||'',g.index?.count||0,g.attributes.iP?.count||0,g.attributes.position.count,f(s.center.x),f(s.center.y),f(s.center.z),f(s.radius)].join())};
export const items=(g,k,raw)=>{const L=[];g?.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&(o.layers.mask&3||o.userData.vm!=null||o.userData.lo))L.push(raw?o:[o.userData.vid=ident(o,k),o])});return L};
export const sign=g=>{const L=[];g.traverse(o=>{if(o.isMesh&&SOLID.test(o.userData.mk||''))L.push(ident(o,''))});return h32(L.sort().join())};
export async function makeVis(url,{Z,rest,sea}){
 let T={};try{const J=JSON.parse(new TextDecoder().decode(await bytes(url)));for(const k in J.zones){const z=J.zones[k],b=Uint8Array.from(atob(z.rows),c=>c.charCodeAt(0));z.rows=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());z.at=new Map(z.cells.map((c,i)=>[c,i]));z.id=new Map(z.keys.map((c,i)=>[c,i]));z.w=Math.ceil(z.keys.length/8);if(z.rows.length===z.w*z.cells.length)T[k]=z}}catch(e){console.warn('보이는 것 표: '+e.message);T={}}
 let hid=[],was='',sig=new WeakMap(),ids=new WeakMap();
 const list=(g,k)=>{let L=ids.get(g);if(!L)ids.set(g,L=items(g,k));return L};
 const row=(cur,c)=>{const t=T[cur],z=Z[cur];if(!t||z.state!==2||!z.walk)return-1;let s=sig.get(z.group);if(s==null)sig.set(z.group,s=sign(z.group));if(s!==t.sig)return-1;
  const f=z.walk.z(c.x,-c.z);if(f==null||Math.abs(c.y-f-1.65)>.5)return-1;return t.at.get(Math.floor(c.x/ST)*4096+Math.floor(-c.z/ST))??-1};
 return{// 이름 짓기는 물체가 많아 처음 한 번 20 ms 가 넘게 걸린다. 구역을 여는 동안 나눠서 미리 한다
  *warm(g,k){const L=items(g,k,1);const N=[];for(const o of L){N.push([o.userData.vid=ident(o,k),o]);yield}ids.set(g,N);if(T[k]){const q=[];const M=[];g.traverse(o=>{if(o.isMesh&&SOLID.test(o.userData.mk||''))M.push(o)});for(const o of M){q.push(ident(o,''));yield}sig.set(g,h32(q.sort().join()))}},
  get hidden(){return hid.length},get list(){return hid},
  // 물체의 tick 앞: 자리가 바뀌었으면 숨길 것을 다시 고르고, 이제 보일 것은 되돌린다
  begin(cur,c,on=true){const i=on?row(cur,c):-1;let k=i<0?'':cur+i;if(i>=0)for(const n in Z)if(Z[n].state===2)k+=n+Z[n].group.id;if(k===was)return;was=k;const N=[];
   if(i>=0){const t=T[cur],o=i*t.w,add=L=>{for(const[id,m]of L){const b=t.id.get(id);if(b!=null&&!(t.rows[o+(b>>3)]>>(b&7)&1))N.push(m)}};for(const n in Z)if(Z[n].state===2)add(list(Z[n].group,n));add(list(rest,'rest'));if(t.id.has('sea')&&!(t.rows[o+(t.id.get('sea')>>3)]>>(t.id.get('sea')&7)&1))N.push(sea)}
   const keep=new Set(N);for(const m of hid)if(!keep.has(m)){m.layers.mask=m.userData.vm;m.userData.vm=null}for(const m of N)m.userData.vm??=m.layers.mask;hid=N},
  // 물체의 tick 뒤: 층 0, 1(눈)에서만 뺀다. 못의 반사(층 2)에는 그대로 나온다
  end(){for(let i=0;i<hid.length;i++)hid[i].layers.mask&=~3}}}
