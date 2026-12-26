// 자리 찾기(where.py 와 짝). 이 파일이 놓인 폴더를 기준으로 하고, 다른 곳에 두었으면 환경 변수 WORLD_SRC, SLICE_SRC, WORLD_TMP 로 알린다. 뜻은 where.py 에 있다
const fs=require('fs'),path=require('path'),os=require('os'),E=process.env,dir=p=>path.resolve(p)+'/',HERE=dir(__dirname);
const main=()=>{try{const g=path.resolve(HERE,fs.readFileSync(HERE+'.git','utf8').split(/:(.*)/s)[1].trim()).replace(/\\/g,'/'),i=g.indexOf('/.git/worktrees/');if(i>0)return g.slice(0,i)+'/'}catch(e){}return HERE};   // .git 이 폴더면(worktree 가 아니면) 읽다가 넘어진다
const SRC=E.WORLD_SRC?dir(E.WORLD_SRC):main(),SITE=HERE+'site/',L=(E.SLICE_SRC?[E.SLICE_SRC]:[HERE+'slice',HERE+'../slice',SRC+'../slice']).map(dir),SLICE=L.find(d=>fs.existsSync(d+'site/scene.json'))||L[0];
// 화면 자리(shot.js 의 slot)는 작업 사본끼리 나눠 쓰므로 중간 자료와 달리 기계에 하나다
exports.HERE=HERE;exports.SRC=SRC;exports.SITE=SITE;exports.SLICE=SLICE;exports.LOCKS=(E.WORLD_TMP?dir(E.WORLD_TMP):os.tmpdir()+'/glacier-')+'locks';
exports.tmp=()=>{const d=dir(E.WORLD_TMP||HERE+'out/tmp');fs.mkdirSync(d,{recursive:true});return d};
exports.asset=n=>[SITE,SRC+'site/'].map(d=>d+n).find(f=>fs.existsSync(f))||SITE+n;
// 시험할 때 three.js 는 인터넷 대신 vendor/three 에서 준다. 거기 없는 것(treetest 의 후처리)은 받아 둔 꾸러미에서 찾는다
exports.three=u=>{const r=u.split('three@0.170.0/')[1].split('?')[0];return[HERE+'vendor/three/',SLICE+'vendor/package/',SRC+'../slice/vendor/package/'].map(d=>d+r).find(f=>fs.existsSync(f))||HERE+'vendor/three/'+r};
