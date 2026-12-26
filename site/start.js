// 첫 화면: 불러온 만큼 물길이 차오르고, 다 되면 '걷기 시작'으로 들어간다. 시험 질의(shot, hold, fix)가 있으면 기다리지 않는다
const $=i=>document.getElementById(i),ld=$('ld'),lt=$('lt'),q=new URLSearchParams(location.search);
// 걷는 방식 둘(산책, 퍼즐)과 저마다의 기억. 이름은 core.js 의 KEYS 와 같다
const MEMS={walk:'glacier-to-sea.woke',puzzle:'glacier-to-sea.puzzle'},MODE='glacier-to-sea.mode';let was='walk';try{if(q.has('puzzle')||localStorage.getItem(MODE)==='puzzle')was='puzzle'}catch(e){if(q.has('puzzle'))was='puzzle'}let mode=was,MEM=MEMS[mode];
export const skip=['shot','hold','fix'].some(k=>q.has(k));
let got=0,total=1,see=0,done=false,bad=false;
export const expect=n=>{total=n};
export const prog=n=>{got+=n;if(!done)ld.style.setProperty('--k',Math.min(.97,got/total))};
let note='';export const say=t=>{note=t};   // 비율 대신 보일 말
// 멈췄을 때 있던 구역과 자리를 적어 두고, 다시 열면 거기서 이어 걷는다. 적은 것은 한 번 쓰고 지운다
const AT='glacier-to-sea.at';export const again={get:null,at:null};try{again.at=JSON.parse(sessionStorage.getItem(AT));sessionStorage.removeItem(AT)}catch(e){}
export const fail=(t,then=' Press Reload to try again.')=>{bad=true;ld.className='bad';ld.hidden=false;document.body.classList.add('pre');lt.textContent=t+(navigator.onLine===false?'':then);const b=$('again');b.hidden=false;b.onclick=()=>{try{const a=again.get?.();if(a)sessionStorage.setItem(AT,JSON.stringify(a))}catch(e){}location.reload()}};window.__fail=1;$('again').hidden=true;
// 글자의 비율은 물길보다 앞서지 않게 천천히 따라간다. 막대는 CSS 전환이라 셰이더를 준비하느라 멈춘 동안에도 움직인다
if(!skip){document.body.classList.add('pre');const tick=()=>{if(done||bad)return;see+=(Math.min(.97,got/total)-see)*.12;lt.textContent=note||(see>.955?'Preparing light and water':`Loading ${Math.round(see*100)}%`);requestAnimationFrame(tick)};tick()}
const kept=(M=MEM)=>{try{const a=JSON.parse(localStorage.getItem(M)||'[]');return Array.isArray(a)&&a.some(i=>typeof i==='string')}catch(e){return false}};   // 망가진 값은 없는 것으로 본다
if(!skip&&kept()){$('anew').hidden=$('kept').hidden=false;$('anew').onclick=()=>{try{localStorage.removeItem(MEM)}catch(e){}if(done)location.reload();else $('anew').hidden=$('kept').hidden=true}}
// 방식 고르기. 이미 기억을 풀어 놓은 세계는 되감을 수 없으므로, 어느 쪽이든 기억이 있으면 다시 연다. 처음 온 사람은 그 자리에서 바뀐다
const show=()=>{for(const[i,m]of[['mW','walk'],['mP','puzzle']])$(i).setAttribute('aria-pressed',m===mode);document.body.classList.toggle('pzm',mode==='puzzle');$('mT').textContent=mode==='puzzle'?'The lighthouse is dark. To light it again, send the glacier’s water all the way to the sea.':'Follow the meltwater from the glacier down to the sea.'};
if(!skip){show();$('mW').disabled=$('mP').disabled=false;const pick=m=>{if(m===mode)return;let saved=false;try{localStorage.setItem(MODE,m);saved=localStorage.getItem(MODE)===m}catch(e){}mode=m;MEM=MEMS[m];show();if(m!==was&&saved&&!q.has('puzzle')&&(was==='puzzle'||kept(MEMS.walk)||kept(MEMS.puzzle)))location.reload()};$('mW').onclick=()=>pick('walk');$('mP').onclick=()=>pick('puzzle')}
// 메모리 아끼기: 그림을 GPU 에서 압축한다(bc7.js). 할 수 없는 기기에서는 단추를 감춘다
if(!skip){const b=$('bc'),K='glacier-to-sea.bc';let on=false;try{on=localStorage.getItem(K)==='1';b.setAttribute('aria-pressed',on);b.onclick=()=>{try{localStorage.setItem(K,on?'0':'1')}catch(e){}location.reload()}}catch(e){$('save').hidden=true}}
export const noBC=()=>{$('save').hidden=true};
const oops=e=>{if(!done&&!bad)fail(navigator.onLine===false?'No internet connection, so the world could not load.':'The world could not load.')};addEventListener('unhandledrejection',oops);addEventListener('error',oops);
// 준비가 끝났을 때 main.js 가 부른다. begin 은 첫 손짓 안에서 불리므로 소리를 켤 수 있다. choose 는 고른 방식을 세계에 알리고, 그 자리에서 바꿀 수 없으면 거짓을 돌려준다
export function ready(begin,choose){if(bad)return;done=true;const leave=()=>{document.body.classList.remove('pre');ld.classList.add('off');setTimeout(()=>{if(!bad)ld.hidden=true},skip?0:1000)};if(skip)return leave();
 ld.style.setProperty('--k',1);ld.classList.add('on');lt.textContent='';const s=$('start');s.disabled=false;let once=false;
 const go=()=>{if(once||bad)return;if(choose&&choose(mode)===false)return location.reload();once=true;removeEventListener('keydown',key,true);leave();begin()},key=e=>{if(/^(Key[WASDE]|Arrow|Space|Enter)/.test(e.code)&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.repeat&&!(/^(Space|Enter)$/.test(e.code)&&e.target.closest?.('button')&&e.target.id!=='start')){go();if(/^(Space|Enter|KeyE)$/.test(e.code)){e.preventDefault();e.stopPropagation()}}};s.onclick=go;addEventListener('keydown',key,true)}
