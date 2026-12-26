// site/ 의 형상 꾸러미를 풀어 make_blend.py 가 읽을 바이트로 적는다. node blend_dump.mjs 폴더
import fs from 'fs';import{fileURLToPath}from'url';const S=fileURLToPath(new URL('./site/',import.meta.url)),O=(process.argv[2]||'out/blend')+'/',src=fs.readFileSync(S+'zpk.js','utf8');fs.mkdirSync(O,{recursive:true});
const decode=(0,eval)('('+src.slice(src.indexOf('async function decode'),src.indexOf('// ---------- Worker')).trim()+')');
for(const f of fs.readdirSync(S).filter(f=>/^z_.*\.png$|^p_rest\.png$/.test(f))){const r=await decode(new Uint8Array(fs.readFileSync(S+f))),B=[],L=[];let n=0;
 const put=(a,T)=>{const t=T.from(a),b=Buffer.from(t.buffer,t.byteOffset,t.byteLength);B.push(b);const o=n;n+=b.length;return[o,t.length]};
 for(const m of r.meshes){if(m.name.endsWith('_lod')||m.mat==='base')continue;const e={name:m.name,mat:m.mat,pos:put(m.A.position[0],Float32Array)};
  if(m.mat!=='inst'&&m.idx.length)e.idx=put(m.idx,Uint32Array);for(const k of['uv','col','irr','lit'])if(m.A[k]){const a=m.A[k][0];e[k]=[...put(a,a instanceof Float32Array?Float32Array:a instanceof Uint16Array?Uint16Array:Uint8Array),a instanceof Float32Array?'f4':a instanceof Uint16Array?'u2':'u1',m.A[k][1]]}L.push(e)}
 const z=f.slice(0,-4);fs.writeFileSync(O+z+'.bin',Buffer.concat(B));fs.writeFileSync(O+z+'.json',JSON.stringify({irmax:r.H.irmax,sundir:r.H.sundir||r.H.sun,suncol:r.H.suncol,meshes:L}));console.log(z,L.length,(n/1e6).toFixed(1)+' MB')}
