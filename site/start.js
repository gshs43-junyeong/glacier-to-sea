// 첫 화면: 불러온 만큼 물길이 차오르고, 다 되면 '걷기 시작'으로 들어간다. 시험 질의(shot, hold, fix)가 있으면 기다리지 않는다
const $=i=>document.getElementById(i),ld=$('ld'),lt=$('lt'),q=new URLSearchParams(location.search);
// 푼 것과 찾은 것의 기억(core.js 의 KEY 와 같다), 걷던 자리
const MEM='glacier-to-sea.puzzle',POS='glacier-to-sea.pos';
export const skip=['shot','hold','fix'].some(k=>q.has(k));
let got=0,total=1,see=0,done=false,bad=false;
export const expect=n=>{total=n};
export const prog=n=>{got+=n;if(!done)ld.style.setProperty('--k',Math.min(.97,got/total))};
let note='';export const say=t=>{note=t};   // 비율 대신 보일 말
// 멈췄을 때 있던 구역과 자리를 적어 두고, 다시 열면 거기서 이어 걷는다. 적은 것은 한 번 쓰고 지운다
const AT='glacier-to-sea.at';export const again={get:null,at:null};try{again.at=JSON.parse(sessionStorage.getItem(AT));sessionStorage.removeItem(AT)}catch(e){}
if(!skip&&!again.at)try{again.at=JSON.parse(localStorage.getItem(POS))}catch(e){}
export const fail=(t,then=' Press Reload to try again.')=>{bad=true;ld.className='bad';ld.hidden=false;document.body.classList.add('pre');lt.textContent=t+(navigator.onLine===false?'':then);const b=$('again');b.hidden=false;b.onclick=()=>{try{const a=again.get?.();if(a)sessionStorage.setItem(AT,JSON.stringify(a))}catch(e){}location.reload()}};window.__fail=1;$('again').hidden=true;
// 글자의 비율은 물길보다 앞서지 않게 천천히 따라간다. 막대는 CSS 전환이라 셰이더를 준비하느라 멈춘 동안에도 움직인다
if(!skip){document.body.classList.add('pre');const tick=()=>{if(done||bad)return;see+=(Math.min(.97,got/total)-see)*.12;lt.textContent=note||(see>.955?'Preparing light and water':`Loading ${Math.round(see*100)}%`);requestAnimationFrame(tick)};tick()}
const kept=()=>{if(again.at)return true;try{const a=JSON.parse(localStorage.getItem(MEM)||'[]');return Array.isArray(a)&&a.some(i=>typeof i==='string')}catch(e){return false}};   // 망가진 값은 없는 것으로 본다
if(!skip&&kept()){$('anew').hidden=$('kept').hidden=false;$('anew').onclick=()=>{try{localStorage.removeItem(MEM);localStorage.removeItem(POS)}catch(e){}location.reload()}}
// 메모리 아끼기: 그림을 GPU 에서 압축한다(bc7.js). 할 수 없는 기기에서는 단추를 감춘다
if(!skip){const b=$('bc'),K='glacier-to-sea.bc';let on=false;try{on=localStorage.getItem(K)==='1';b.setAttribute('aria-pressed',on);b.onclick=()=>{try{localStorage.setItem(K,on?'0':'1')}catch(e){}location.reload()}}catch(e){$('save').hidden=true}}
export const noBC=()=>{$('save').hidden=true};
const oops=e=>{if(!done&&!bad)fail(navigator.onLine===false?'No internet connection, so the world could not load.':'The world could not load.')};addEventListener('unhandledrejection',oops);addEventListener('error',oops);
// 준비가 끝났을 때 main.js 가 부른다. begin 은 첫 손짓 안에서 불리므로 소리를 켤 수 있다. 걷기 시작하면 서 있는 자리를 4초마다 적는다(구역을 건너뛰는 단추가 없으니 돌아온 사람은 그 자리에서 이어 걷는다)
export function ready(begin){if(bad)return;done=true;const leave=()=>{document.body.classList.remove('pre');ld.classList.add('off');setTimeout(()=>{if(!bad)ld.hidden=true},skip?0:1000)};if(skip)return leave();
 ld.style.setProperty('--k',1);ld.classList.add('on');lt.textContent='';const s=$('start');s.disabled=false;let once=false;
 const go=()=>{if(once||bad)return;once=true;removeEventListener('keydown',key,true);leave();begin();const put=()=>{try{if(!bad)localStorage.setItem(POS,JSON.stringify(again.get()))}catch(e){}};setInterval(put,4e3);addEventListener('pagehide',put)},key=e=>{if(/^(Key[WASDE]|Arrow|Space|Enter)/.test(e.code)&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.repeat&&!(/^(Space|Enter)$/.test(e.code)&&e.target.closest?.('button')&&e.target.id!=='start')){go();if(/^(Space|Enter|KeyE)$/.test(e.code)){e.preventDefault();e.stopPropagation()}}};s.onclick=go;addEventListener('keydown',key,true)}
