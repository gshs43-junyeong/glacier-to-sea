// 저수조를 아직 못 받았을 때 문 안쪽에 세우는 짧은 굴. 저수조에는 원경 꾸러미가 없어, 없으면 문 너머로 땅속의 빈 곳이 보였다.
// 받는 자료 없이 동선(world.json 의 tour)의 점을 따라 굴 벽을 만들고, 안쪽 끝도 같은 바위로 막는다(20 m 밖이라 공기 색에 묻힌다). 진짜 굴이 올라오면 숨긴다
import * as THREE from 'three';
const N=18,R=1.95,UP=1.32,LEN=21,OUT=1.4;
export function makeStub(W,mat){const G=new THREE.Group(),T=W.tour.map(p=>new THREE.Vector3(...p)),C=W.zones.cistern.at;
 for(const p of W.portals){if(p.a!=='cistern'&&p.b!=='cistern')continue;const at=new THREE.Vector3(...p.p);let i=0,m=1e9;T.forEach((q,k)=>{const d=q.distanceTo(at);if(d<m){m=d;i=k}});
  const far=k=>{const q=T[(k+T.length)%T.length];return Math.hypot(q.x-C[0],q.z-C[2])},s=far(i+7)<far(i-7)?1:-1,L=[];for(let k=-3;k<18;k++)L.push(T[(i+k*s+T.length)%T.length]);
  const crv=new THREE.CatmullRomCurve3(L,false,'centripetal'),len=crv.getLength(),wp=crv.getPointAt.bind(crv);let s0=0;m=1e9;for(let d=0;d<len;d+=.1){const e=wp(d/len).distanceTo(at);if(e<m){m=e;s0=d}}
  const P=[],Q=[],I=[],n=Math.ceil((LEN+OUT)/.6);let e=null,tan=null;for(let k=0;k<=n;k++){const d=Math.max(0,Math.min(len-.01,s0-OUT+k*.6));e=wp(d/len);tan=crv.getTangentAt(d/len);const sx=-tan.z,sz=tan.x,l=Math.hypot(sx,sz)||1;
   for(let j=0;j<=N;j++){const i_=j%N,a=i_/N*6.28318,w=1+.05*Math.sin(i_*2.1+k*.9)+.04*Math.sin(i_*4.7-k*1.7),x=Math.cos(a)*R*w,y=Math.max(UP+Math.sin(a)*R*w,-.03);P.push(e.x+sx/l*x,e.y+y,e.z+sz/l*x);const f=y<=0;Q.push(f?0:-sx/l*Math.cos(a),f?1:-Math.sin(a),f?0:-sz/l*Math.cos(a))}
   if(k)for(let j=0;j<N;j++){const a=(k-1)*(N+1)+j,b=a+N+1;I.push(a,a+1,b+1,a,b+1,b)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Q,3));g.setIndex(I);const o=new THREE.Mesh(g,mat),c=new THREE.Mesh(new THREE.CircleGeometry(R*1.12,16),mat);
  c.position.copy(e).setY(e.y+UP);c.lookAt(c.position.clone().sub(tan));c.updateMatrix();c.geometry.applyMatrix4(c.matrix);c.position.set(0,0,0);c.quaternion.identity();c.updateMatrix();   // 이 재질은 정점 자리를 세계 좌표로 읽는다
  o.layers.set(1);c.layers.set(1);const h=new THREE.Group();h.userData.at=at;h.add(o,c);G.add(h)}
 G.visible=false;return G}
