// 소리 전체. 파일 없이 만든다: SYN 이 물리식으로 파형을 계산하고(Worker), makeEngine 이 WebAudio 로 자리, 울림, 섞기를 맡는다. 기준은 design.md 5장
/* 소리 더하는 법: SYN 의 X 에 만드는 식을 넣고 DEF 에 한 줄을 적는다. `node soundtest.js 이름` 으로 파형, 스펙트로그램, 숫자를 본다.
   음계: D 단조 5음. 번호 0 = D2 73.42 Hz, 5 마다 한 옥타브 (5 = D3, 10 = D4, 15 = D5, 20 = D6, 25 = D7) */
export const SR=48000;
const NOTE=[0,3,5,7,10],hz=i=>73.4162*2**(Math.floor(i/5)+NOTE[((i%5)+5)%5]/12);
//            세기dB 기준거리 울림 간격초 겹침 음번호 가짓수 절반표본 옥타브마다 만든 음   세기 = K 가중 100 ms 최대값(dBFS). 폭포 앞이 -24 쯤이다
const D=(db,ref,rev,gap,max,note=null,n=1,lo=0,oct=null)=>({db,ref,rev,gap,max,note,n,lo,oct});
export const DEF={
 breath_in:D(-34,2,.3,.4,1,null,1),breath_out:D(-31,2,.4,.12,2,null,2),gust:D(-24,4,.6,.3,2,null,2,1),leaves:D(-31,5,.4,.15,4,null,3),
 grass_step:D(-35,2,.3,.12,3,null,4),stone_step:D(-34,2,1,.12,3,null,4),water_step:D(-31,2,.8,.12,3,null,3),ice_step:D(-33,2,1,.12,3,null,4),sand_step:D(-32,2,.2,.12,3,null,4),wood_step:D(-32,2,.8,.12,3,null,3),
 drop:D(-31,3,1.4,.03,6,20,4),splash:D(-28,5,.9,.08,4,null,3),ripple_chime:D(-33,3,1.3,.1,4,15,3,0,[10,15,20]),
 ice_crack:D(-26,4,1.3,.08,4,null,4),ice_ring:D(-29,5,1.4,.05,9,10,4,0,[0,5,10,15]),icicle_fall:D(-28,4,1.2,.05,5,null,3),ice_shatter:D(-25,5,1.2,.07,4,null,3),steam:D(-32,4,.5,.2,3,null,2),
 stone_thud:D(-24,6,1,.06,4,null,3,1),stone_grind:D(-27,6,.9,.3,3,null,2),stone_slide:D(-26,6,.9,.4,2,null,1),water_gate:D(-26,6,.9,.5,2,null,1),water_rush:D(-26,6,.7,.4,4,null,2),wheel_creak:D(-29,6,.8,.2,3,null,3,1),wheel_turn:D(-28,6,.7,.4,2,null,1),
 bell:D(-23,14,1.6,.1,4,5,1,1),chime:D(-32,4,1.4,.04,8,15,3,0,[10,15,20]),
 spirit_wake:D(-24,9,1.3,1,1,5,1,1),spirit_hum:D(-31,7,1.1,.6,2,0,1,1),spirit_song:D(-29,9,1.4,1,2,10,2,1),worm_wave:D(-30,8,1.5,.5,2,15,1),worm_note:D(-31,7,1.5,.03,12,15,4,0,[10,15,20,25]),moss_glow:D(-34,3,.8,.06,5,15,1),mushroom_pop:D(-31,2,.6,.04,6,10,3),
 wing_burst:D(-29,8,.6,.12,4,null,3),bird_call:D(-33,9,.9,.25,3,25,3),fish_jump:D(-29,5,1,.15,3,null,2),butterfly:D(-38,2,.4,.2,2,null,2),firefly:D(-34,5,1,.05,6,25,1),
 lamp_light:D(-31,3,.8,.15,3,10,1),lighthouse_wake:D(-23,16,.8,2,1,0,1,1),beam:D(-31,16,.6,.8,2,5,1,1),wave_answer:D(-28,7,.3,.6,2,null,2),gull:D(-31,14,.4,.4,3,null,3),wader_call:D(-32,9,.3,.3,3,null,3),crab_run:D(-35,2,.15,.10,4,null,3),
 root_groan:D(-27,6,.9,.4,2,null,2,1),bark_crack:D(-27,5,.8,.07,4,null,3),leaf_fall:D(-36,4,.4,.1,4,null,3),final:D(-24,1e3,.9,5,1,0,1,1),
 // 바탕에 쓰는 것(밖에서 부르지 않는다)
 _air:D(-24,2,0,0,1),_fallL:D(-24,8,0,0,1,null,1,1),_fallH:D(-24,8,0,0,1),_creek:D(-24,3,0,0,1),_cave:D(-24,2,0,0,1,null,1,1),_deep:D(-24,2,0,0,1,null,1,1),_leaf:D(-24,2,0,0,1),_wind:D(-24,2,0,0,1,null,1,1),_sea:D(-24,2,0,0,1,null,1,1),_spring:D(-24,2,0,0,1,null,1,1),_wave:D(-24,9,.2,0,8,null,2),_paddle:D(-31,5,.7,.2,3,null,3),
 // 큰 순간의 박자(모듈이 부른 소리나 act.after 의 시각에 맞춰 엔진이 붙인다): 두 번째 맥박, 등대 축이 끊기는 마디, 물문이 들리는 마디, 종소리에 떨어지는 잔돌
 _heart:D(-25,9,1.2,.5,1,5,1,1),_ratchet:D(-23,20,.8,.2,3,null,3),_heave:D(-25,6,.9,.15,3,null,3),_pebble:D(-28,8,1.3,.1,4,null,3)};
export const ONCE=/^(?!_)|^_(wave|paddle|heart|ratchet|heave|pebble)$/;
// 구역의 울림: 잔향 시간, 보내는 양, 밝기(높은 소리가 남는 정도), 첫 반사까지 ms, 따로 들리는 메아리 [초, 세기]
export const ROOM={cave:[3,.34,.55,14,[]],terrace:[.55,.08,.4,20,[[.19,.10]]],gorge:[1.2,.24,.45,22,[[.135,.55],[.215,.42],[.36,.2]]],cistern:[3.8,.46,.42,19,[[.047,.5],[.071,.4],[.128,.3]]],forest:[.32,.05,.3,9,[]],ruins:[.6,.12,.45,16,[[.085,.3]]],sea:[.25,.03,.3,12,[]]};

// ==================== 파형 만들기. 글자 그대로 Worker 로 보내므로 바깥 이름을 쓰지 않는다
export function SYN(sr){
 const TAU=Math.PI*2,NT=[0,3,5,7,10],S=i=>73.4162*2**(Math.floor(i/5)+NT[((i%5)+5)%5]/12),NY=sr*.46;let sd=1;
 const rnd=()=>{sd=Math.imul(sd^sd>>>15,sd|1);sd^=sd+Math.imul(sd^sd>>>7,sd|61);sd=sd+0x6D2B79F5|0;return((sd^sd>>>14)>>>0)/4294967296},rn=(a,b)=>a+(b-a)*rnd(),ex=(a,b)=>a*(b/a)**rnd(),pick=a=>a[Math.floor(rnd()*a.length)];
 const B=s=>new Float32Array(Math.ceil(s*sr)),cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
 const white=n=>{const o=new Float32Array(n);for(let i=0;i<n;i++)o[i]=(rnd()+rnd()+rnd()-1.5)*1.15;return o};
 const pink=n=>{const o=new Float32Array(n);let a=0,b=0,c=0;for(let i=0;i<n;i++){const w=rnd()*2-1;a=.99765*a+w*.099046;b=.963*b+w*.2965164;c=.57*c+w*1.0526913;o[i]=(a+b+c+w*.1848)*.22}return o};
 // 시간에 따라 움직여도 안전한 상태변수 필터. f, q 는 숫자나 함수(초)
 const flt=(x,type,f,q=.8)=>{const n=x.length,o=new Float32Array(n),F=typeof f==='function',Q=typeof q==='function';let s1=0,s2=0,g=0,k=0,a1=0;for(let i=0;i<n;i++){if(!(i&31)&&(F||Q||!i)){const t=i/sr;g=Math.tan(Math.PI*Math.min(F?f(t):f,NY)/sr);k=1/(Q?q(t):q);a1=1/(1+g*(g+k))}
  const v3=x[i]-s2,v1=a1*s1+g*a1*v3,v2=s2+g*a1*s1+g*g*a1*v3;s1=2*v1-s1;s2=2*v2-s2;o[i]=type==='lp'?v2:type==='bp'?v1*k:x[i]-k*v1-v2}return o};
 const add=(o,x,g=1,t0=0)=>{const j=Math.round(t0*sr),F=typeof g==='function';let v=F?0:g;for(let i=0;i<x.length&&i+j<o.length;i++){if(F&&!(i&15))v=g(i/sr);if(i+j>=0)o[i+j]+=x[i]*v}return o};
 // 소리결: 계단 없이 이어지게 세기를 곱한다
 const shape=(x,g)=>{let a=g(0),b=a;for(let i=0;i<x.length;i++){if(!(i&31)){a=b;b=g((i+32)/sr)}x[i]*=a+(b-a)*(i&31)/32}return x};
 // 천천히 흔들리는 값 -1~1. dur 마다 되풀이되어 이어 붙인 자리가 드러나지 않는다
 const wob=(hz,dur)=>{const n=Math.max(2,Math.round(hz*dur)),v=Array.from({length:n},()=>rnd()*2-1);return t=>{const x=((t/dur)%1+1)%1*n,i=Math.floor(x),f=x-i,s=f*f*(3-2*f);return v[i%n]*(1-s)+v[(i+1)%n]*s}};
 // 울림 하나: 줄어드는 사인. t60 = 60 dB 줄어드는 시간. at 을 주면 그만큼 부드럽게 시작한다
 const mode=(o,t0,f,a,t60,at=0,ph=0)=>{if(f>NY||f<15)return;const j0=Math.round(t0*sr),w=TAU*f/sr,run=(A,T)=>{const r=10**(-3/(T*sr)),c=2*r*Math.cos(w),r2=r*r,N=Math.min(o.length-j0,Math.ceil(T*1.25*sr));let y2=A*Math.sin(ph-w)/r,y1=A*Math.sin(ph);if(j0>=0&&N>0)o[j0]+=y1;for(let i=1;i<N;i++){const y=c*y1-r2*y2;y2=y1;y1=y;if(i+j0>=0)o[i+j0]+=y}};run(a,t60);if(at)run(-a,Math.min(at*3,t60*.7))};
 const modes=(o,t0,f,R,a,T,at=0)=>R.forEach((r,i)=>mode(o,t0,f*r,a*(Array.isArray(R.a)?R.a[i]:1/(1+i*.8)),typeof T==='function'?T(f*r,i):T/(1+i*.7),at,i*1.7));
 // 높이와 세기가 움직이는 음
 const tone=(o,t0,dur,f,a,ph=0)=>{const j=Math.round(t0*sr),n=Math.round(dur*sr),F=typeof f==='function',A=typeof a==='function';let p=ph,v=A?a(0):a,nv=v,w=0;for(let i=0;i<n;i++){if(!(i&15)){const t=i/sr;w=TAU*(F?f(t):f)/sr;v=nv;nv=A?a(t+16/sr):a}p+=w;const k=i+j;if(k>=0&&k<o.length)o[k]+=Math.sin(p)*(v+(nv-v)*(i&15)/16)}};
 // 물속 공기방울: 미나르트 공명 f=3.26/r. 줄어드는 빠르기 .13/r+.0072 r^-1.5, 수면으로 오르며 음이 올라간다(xi). wrap = 이어 붙이는 바탕
 const bub=(o,t0,r,a,xi=.1,wrap=false)=>{const f0=3.26/r,d=.13/r+.0072*r**-1.5,N=Math.min(Math.ceil(6.2/d*sr),o.length),j=Math.round(t0*sr);if(f0>NY)return;let p=0,e=a;const m=Math.exp(-d/sr);for(let i=0;i<N;i++){p+=TAU*Math.min(f0*(1+xi*d*i/sr),NY)/sr;let k=i+j;if(wrap)k%=o.length;else if(k>=o.length)break;if(k>=0)o[k]+=Math.sin(p)*e*(i<24?i/24:1);e*=m}};
 // 방울 무리: 작은 것이 훨씬 많고, 큰 것이 크게 울린다
 const bubs=(o,t0,t1,rate,r0,r1,a=1,xi=.1,wrap=false,pw=1.6)=>{let t=t0;const F=typeof rate==='function';while(t<t1){const R=F?rate(t):rate;t+=-Math.log(1-rnd())/Math.max(R,1);if(t>=t1)break;if(F&&R<1.5)continue;const u=rnd(),R1=Math.max(r1*rn(.3,1)**1.2,r0*1.5),r=(r0**(1-pw)+u*(R1**(1-pw)-r0**(1-pw)))**(1/(1-pw));bub(o,t,r,a*(r/r1)**.8*rn(.3,1),rnd()<.35?rn(.05,.2)*xi*10*.1+xi*.5:xi*.15,wrap)}};
 // 알갱이 부딪힘: 아주 짧은 울림이 드문드문 이어진다. 모래, 자갈, 잎, 서리에 쓴다
 const grit=(o,t0,t1,rate,f0,f1,d0,d1,a=1,wrap=false)=>{let t=t0;const F=typeof rate==='function',G=typeof a==='function';while(t<t1){const R=F?rate(t):rate;t+=-Math.log(1-rnd())/Math.max(R,2);if(t>=t1)break;if(F&&R<3)continue;const v=rnd(),f=ex(f0,f1),T=ex(d0,d1),A=(G?a(t):a)*v*v*(rnd()<.5?-1:1);if(wrap&&t+T*1.3>o.length/sr){const x=B(T*1.3);mode(x,0,f,A,T);for(let i=0,j=Math.round(t*sr);i<x.length;i++)o[(i+j)%o.length]+=x[i]}else mode(o,t,f,A,T)}};
 // 갑자기 부서지는 순간: 2 ms 안쪽의 넓은 잡음
 const snap=(o,t0,a,T=.002,f=0)=>{let x=white(Math.ceil(T*8*sr));if(f)x=flt(x,'bp',f,.7);for(let i=0;i<x.length;i++)x[i]*=Math.exp(-i/(T*sr));add(o,x,a,t0)};
 const burst=(o,t0,dur,type,f,q,g,pk=false)=>{const x=flt(pk?pink(Math.ceil(dur*sr)):white(Math.ceil(dur*sr)),type,f,q);add(o,shape(x,g),1,t0)};
 // 붙었다 미끄러지기(삐걱, 돌 끌기): 불규칙한 톱니 힘이 몸통의 울림을 때린다
 const slip=(o,t0,dur,rate,jit,res,env,Q=14)=>{const x=B(dur+.05);let t=0;while(t<dur){const r=Math.max(rate(t),4),a=env(t)*rn(.55,1),j=Math.round(t*sr);for(let i=0,L=Math.ceil(sr*.0012);i<L&&i+j<x.length;i++)x[i+j]+=a*(1-i/L)*(rnd()*.7+.65);t+=(1+(rnd()-.5)*jit)/r}
  for(const[f,g,q]of res)add(o,flt(x,'bp',f,q||Q),g*6,t0)};
 // 들고 나는 세기: a 초에 오르고 b 초에 절반이 되며 e 초에 0
 const ad=(a,b,e=1e9)=>t=>t<0?0:(t<a?Math.sin(t/a*Math.PI/2)**2:2**(-(t-a)/b))*(1-sm(e*.75,e,t));
 const swell=(up,dn)=>t=>t<up?Math.sin(t/up*Math.PI/2)**2:t<up+dn?Math.cos((t-up)/dn*Math.PI/2)**2:0;
 // 되풀이 바탕: 앞머리에 꼬리를 겹쳐 끊긴 자리를 없앤다
 const loop=(dur,gen,fd=.7)=>{const n=Math.round(dur*sr),f=Math.round(fd*sr),x=gen(n+f),o=new Float32Array(n);for(let i=0;i<n;i++)o[i]=i<f?x[i]*Math.sqrt(i/f)+x[n+i]*Math.sqrt(1-i/f):x[i];return o};
 // 넋의 소리: 어긋난 두 사인과, 같은 음 둘레의 좁은 숨소리
 const pad=(o,t0,dur,f,env,breath=.5,H=[1,.32,.14,.05])=>{H.forEach((h,i)=>{const F=f*(i+1);if(F>NY)return;const v=rn(.12,.25),p=rnd()*6;for(const s of[-1,1])tone(o,t0,dur,t=>F*(1+s*.0014+.0016*Math.sin(TAU*v*t+p)),t=>env(t)*h*.5*(1-.35*i*(1-env(t))),rnd()*6)});if(breath){const n=pink(Math.ceil(dur*sr));for(const[m,g]of[[1,1],[2,.55],[3,.3]]){if(f*m>NY)continue;const x=flt(n,'bp',f*m,26);add(o,shape(x,env),breath*g*5,t0)}}};
 const BAR=[1,2.756,5.404,8.933,13.34],GLASS=[1,2.32,4.25,6.63,9.38,12.6],CANT=[1,6.267,17.55,34.39,56.84];   // 양 끝이 자유로운 막대, 유리잔, 한쪽이 붙은 막대(고드름)의 진동수 비
 const ice=f=>cl(2.2*320/f,.02,1.2);           // 얼음의 t60: Q 약 320 (t60 = 2.2 Q/f)
 const wood=f=>cl(2.2*42/f,.012,.4);           // 마른 나무 Q 약 40
 const rock=f=>cl(2.2*16/f,.006,.2);           // 땅에 놓인 현무암은 닿은 자리로 힘이 빠져 Q 가 낮다
 // 얼음판의 휨 파동: 높은 음이 먼저 온다. 도착 시각이 1/sqrt(f) 이므로 f = f0 (t0/t)^2 로 떨어진다
 const chirp=(o,t0,f0,f1,dur,a)=>{const tm=dur/(Math.sqrt(f0/f1)-1);tone(o,t0,dur,t=>f0*(tm/(tm+t))**2,t=>a*Math.exp(-t/dur*3.2)*Math.min(1,t*900)*(1-sm(.8,1,t/dur)))};
 // 물 한 줌: 첫 부딪힘(잡음)과 뒤이은 공기방울
 const slosh=(o,t0,a,len=.3,r1=.007,den=260)=>{burst(o,t0,len*1.2,'bp',t=>2600-1500*sm(0,len,t),.7,t=>a*.5*ad(.006,len*.16,len*1.2)(t));bubs(o,t0+.012,t0+len,t=>den*Math.exp(-(t-t0)/len*2.2),.0009,r1,a*1.1,.12)};
 const two=f=>[f(0),f(1)];
 const step=(o,g)=>{for(const[t,a]of[[0,1],[rn(.075,.105),rn(.42,.58)]]){const x=new Float32Array(o.length);g(x,0,1);let p=0;for(const v of flt(x,'hp',140,.7))p+=v*v;add(o,x,a/Math.sqrt(p+1e-9),t)}};   // 뒤꿈치, 그다음 조금 약한 앞꿈치

 const X={
 // ---------- 숨과 바람
 breath_in(){const o=B(1.35),n=pink(o.length),e=t=>Math.sin(cl(t/1.05)*Math.PI/2)**1.6*(1-sm(1.08,1.3,t));add(o,shape(flt(n,'bp',t=>420+1500*(t/1.2)**1.5,1.6),e));add(o,shape(flt(n,'bp',t=>2300+900*t,2.4),e),.35);return[o]},
 breath_out(v){const o=B(1.0),n=pink(o.length),e=ad(.022,.17,.95);add(o,shape(flt(n,'bp',t=>(v?760:980)*Math.exp(-t*1.1)+240,1.1),e));add(o,shape(flt(n,'bp',2700,1.5),t=>e(t)*Math.exp(-t*5)),.4);return[o]},
 gust(v){const c=pink(Math.ceil(3*sr)),f=t=>210+(v?900:1150)*Math.exp(-Math.pow((t-.13)/.34,2))+260*Math.exp(-t*1.2),e=t=>sm(-.004,.11,t)**.8*(t<.13?1:.25*Math.exp(-(t-.13)*.9)+.75*Math.exp(-(t-.13)*3.1))*(1-sm(2.3,3,t));
  return two(s=>{const n=pink(c.length),o=new Float32Array(c.length),w=wob(6,3);for(let i=0;i<n.length;i++)n[i]=n[i]*.75+c[i]*.66;add(o,shape(flt(n,'lp',f,.9),t=>e(t)*(1+.35*w(t)*sm(.1,.5,t))));add(o,shape(flt(n,'bp',t=>f(t)*1.7,2.2),t=>e(t)*1.5));add(o,shape(flt(n,'bp',t=>2600*Math.exp(-t*2.2)+500,1.2),t=>e(t)*.35*Math.exp(-t*2)));add(o,shape(flt(n,'lp',95,.8),t=>e(t)*.4));return flt(o,'hp',58,.7)})},
 leaves(v){const d=[2.2,2.6,1.8][v],e=t=>sm(0,.22+.1*v,t)*Math.exp(-Math.max(0,t-.3)*(2.1-.3*v))*(1-sm(d*.8,d,t));return two(s=>{const o=B(d),w=wob(9,d),g=t=>e(t)*(.55+.45*w(t));grit(o,0,d,t=>1500*g(t)+4,1900,7600,.0012,.006,t=>.9*Math.sqrt(g(t)));burst(o,0,d,'bp',3300,.7,t=>.16*g(t));burst(o,0,d,'hp',6500,.7,t=>.05*g(t)**1.4);return o})},
 leaf_fall(v){const o=B(1.7);for(let k=0,t=.04;k<5;k++){const a=.4+.6*Math.exp(-k*.5);burst(o,t,.09,'bp',rn(2400,4200),1.2,x=>.25*a*ad(.02,.02,.09)(x));grit(o,t,t+.06,160*a,2500,7e3,.001,.004,a*.8);t+=rn(.16,.42)}return[o]},
 // ---------- 발소리
 grass_step(){const o=B(.5);step(o,(o,t,a)=>{mode(o,t,rn(66,84),a*.5,.07,.004);burst(o,t,.2,'bp',rn(2500,3600),.8,x=>.30*a*ad(.018,.028,.2)(x));grit(o,t,t+.13,x=>900*Math.exp(-(x-t)*14),1800,6500,.001,.005,a*.8)});return[o]},
 stone_step(){const o=B(.42);step(o,(o,t,a)=>{mode(o,t,rn(92,118),a*.55,.05,.002);const f=rn(330,430);[1,1.83,3.1,5.2,8.7].forEach((r,i)=>mode(o,t+i*.0004,f*r*rn(.96,1.04),a*[.5,.42,.3,.2,.1][i],rock(f*r)));snap(o,t,a*.3,.0011,2600);grit(o,t+.004,t+.09,x=>190*Math.exp(-(x-t)*25),2600,7000,.0015,.005,a*.45)});return[o]},
 wood_step(){const o=B(.5);step(o,(o,t,a)=>{mode(o,t,rn(84,96),a*.8,.10,.002);const f=rn(168,196);modes(o,t,f,BAR.slice(0,4),a*.8,wood);mode(o,t,f*1.58,a*.35,wood(f*1.58));snap(o,t,a*.16,.0012,1500)});return[o]},
 ice_step(){const o=B(.5);step(o,(o,t,a)=>{mode(o,t,rn(70,90),a*.35,.05,.003);for(let k=0;k<5;k++){const q=t+k*.017*rn(.7,1.3);grit(o,q,q+.014,2600,2600,9500,.0015,.008,a*(.9-.13*k))}for(let k=0;k<4;k++)mode(o,t+rn(.005,.08),rn(2800,6200),a*.10,.05);burst(o,t,.13,'bp',5200,1,x=>.12*a*ad(.008,.025,.13)(x))});return[o]},
 sand_step(){const o=B(.52);step(o,(o,t,a)=>{mode(o,t,rn(58,70),a*.3,.06,.008);burst(o,t,.24,'bp',x=>1500-600*x/.24,.7,x=>.42*a*ad(.032,.035,.24)(x));grit(o,t,t+.17,x=>1500*Math.exp(-(x-t)*11),4200,9500,.0006,.002,a*.35)});return[o]},
 water_step(){const o=B(.75);mode(o,0,88,.25,.06,.004);slosh(o,0,1,.26,.0065,300);slosh(o,rn(.12,.16),.55,.34,.005,240);return[o]},
 // ---------- 물
 drop(v){const o=B(.45),r=3.26/S(20);snap(o,0,.05,.0008,5200);bub(o,.012,r*1.03,1,.05);if(v%2)bub(o,.075+v*.012,r*.72,.2,.06);if(v>1)bub(o,.05,r*1.5,.16,.04);return[o]},
 splash(v){const o=B(1.2);burst(o,0,.4,'bp',t=>3200*Math.exp(-t*5)+700,.6,t=>.55*ad(.004,.05,.4)(t));bub(o,.055,.0142+.002*v,1.1,.05);bub(o,.082,.0092,.6,.09);bubs(o,.02,.55,t=>420*Math.exp(-t*4.2),.0008,.008,.9,.12);bubs(o,.32,1.1,t=>70*Math.exp(-(t-.32)*3),.0009,.0035,.5,.1);return[o]},
 ripple_chime(v){const o=B(3.4),q=[1.3,1,.75][v];[[0,0,1],[.085,3,.7],[.17,5,.6],[.29,8,.3]].forEach(([t,d,a])=>{const f=S(10+5*v+d);tone(o,t,.05,x=>f*(1-.12*Math.exp(-x*90)),x=>a*.25*Math.sin(Math.PI*x/.05));for(const s of[-.0012,.0012])mode(o,t,f*(1+s),a*(s>0?.65:.35),(2.2-d*.11)*q,.009);mode(o,t,f*2.756,a*.10,.7*q,.004);mode(o,t,f*5.404,a*.03,.25*q)});return[o]},
 water_gate(){const o=B(3.8);/* 문틈으로 물이 뿜기 시작해(.15초) 문이 다 들릴 때(1.8초) 가장 크다. 문이 끊겨 들리는 소리는 _heave 가 맡는다 */slip(o,0,1.8,t=>22+14*t,.7,[[120,.8,9],[260,1,10],[540,.7],[1150,.35]],t=>.16*sm(0,.1,t)*(1-sm(1.6,1.8,t)));burst(o,.14,.9,'bp',t=>3400-1500*t,.8,t=>.55*ad(.05,.22,.9)(t));
  const e=t=>(.35*sm(.12,.3,t)+.65*sm(.3,1.75,t))*(1-sm(2.5,3.8,t));burst(o,0,3.8,'lp',t=>300+2600*sm(.1,1.6,t),.7,t=>.7*e(t),true);bubs(o,.15,3.5,t=>520*e(t),.0009,.0095,.6,.08);return[o]},
 _heave(v){const o=B(.85);/* 걸린 문이 툭 풀리며 .25초 갈려 올라간다 */mode(o,0,78-5*v,.8,.11,.002);modes(o,0,150+12*v,BAR.slice(0,3),.5,wood);snap(o,0,.35,.0016,1300);slip(o,.012,.27,t=>34+44*Math.sin(Math.PI*cl(t/.27)),.7,[[112,.9,7],[235,1,8],[470,.8,9],[960,.5,9],[1900,.25,9]],t=>.5*Math.sin(Math.PI*cl(t/.27))**.6);grit(o,.02,.7,t=>240*Math.exp(-t*6),1200,4600,.002,.006,t=>.22*Math.exp(-t*4));return[o]},
 _pebble(v){const o=B(1.6);/* 벼랑 틈에서 떨어진 잔돌이 바닥에서 튄다 */for(let k=0,t=.004;k<6+v;k++){let a=rn(.35,1)*Math.exp(-t*1.1),q=t,g=rn(.09,.16);const f=ex(900,2600);for(let b=0;b<4;b++){mode(o,q,f,a,.018);mode(o,q,f*2.3,a*.5,.012);mode(o,q,f*.41,a*.4,.02);snap(o,q,a*.25,.0007,4200);q+=g;g*=.62;a*=.5}t+=ex(.03,.3);if(t>1.1)break}grit(o,0,1.2,t=>90*Math.exp(-t*2.4),2200,6500,.001,.004,t=>.18*Math.exp(-t*2));return[o]},
 water_rush(v){const o=B(4.6),w=wob(3+v*.7,4.6),e=t=>sm(0,.9,t)*(1-sm(2.6,4.6,t))*(1+.22*w(t));burst(o,0,4.6,'lp',t=>260+2600*sm(0,1,t),.7,t=>.8*e(t),true);burst(o,0,4.6,'bp',420,1.6,t=>.6*e(t),true);bubs(o,0,4.4,t=>800*e(t),.0009,.0105,.75,.08);return[flt(o,'hp',110,.7)]},
 fish_jump(v){const o=B(1.2),t=.002;/* 물에 떨어지는 순간에 부른다 */bub(o,t+.045,.0125+.0018*v,1.1,.06);bub(o,t+.075,.0085,.6,.1);burst(o,t,.35,'bp',x=>2600*Math.exp(-x*6)+600,.7,x=>.5*ad(.004,.045,.35)(x));bubs(o,t+.02,t+.6,x=>330*Math.exp(-(x-t)*5),.0009,.007,.8,.12);return[o]},
 wave_answer(v){const d=4,w=wob(3,d),e=t=>sm(0,.28,t)*(t<.4?1:.35+.65*Math.exp(-(t-.4)*1.1))*(1-sm(2.6,4,t));return two(()=>{const o=B(d);burst(o,0,d,'lp',t=>2600*Math.exp(-t*.55)+400,.6,t=>.55*e(t)*(1+.2*w(t)),true);burst(o,0,d,'bp',t=>5200-700*t,.7,t=>.13*e(t));grit(o,.3,d,t=>700*sm(.4,1.4,t)*(1-sm(2.4,3.9,t))+2,1700+v*300,5200,.002,.007,.30);bubs(o,.05,3,t=>240*e(t),.0008,.004,.5);return flt(o,'hp',130,.6)})},
 // ---------- 얼음
 ice_crack(v){const o=B(1.5);let t=.002;const n=9+3*v;for(let k=0;k<n;k++){const a=(k===0?1:rn(.15,.7))*Math.exp(-k*.13);snap(o,t,a*.8,.0007);const f=ex(700,2600);GLASS.forEach((r,i)=>mode(o,t,f*r,a*.16/(1+i*.5),ice(f*r)*.45));if(k<3)chirp(o,t+.002,9000,rn(260,520),rn(.12,.3),a*.5);t+=ex(.006,.09)*(k>n*.6?2:1)}mode(o,.002,57,.4,.18,.003);mode(o,.002,131,.3,.12,.002);return[o]},
 ice_ring(v){const q=[1.35,1.1,.85,.6][v],o=B(6.2*q),f=S(5*v);GLASS.forEach((r,i)=>{for(const s of[-1,1])mode(o,i*.004,f*r*(1+s*(.0011+.0007*i)),[.42,.40,.32,.22,.13,.08][i]*(s>0?1.3:.7),[5.6,5,4,2.9,2,1.3][i]*q,.03/(1+i))});if(v<2)chirp(o,0,7000,420,.45,.14);snap(o,0,.05,.001);return[o]},
 icicle_fall(v){const o=B(1.0);snap(o,0,.9,.0006);const L=[.5,.42,.62][v],f=.5596/(L*L)*(.04/4)*3150;/* 길이 L, 굵기 4 cm 얼음 막대의 휨 진동 */CANT.forEach((r,i)=>mode(o,0,f*r,[.3,.8,.6,.4,.25][i],ice(f*r)*.7));for(let k=0;k<7;k++){const t=rn(.004,.12),q=ex(2500,7000);snap(o,t,.25,.0005);mode(o,t,q,.13,ice(q)*.6);mode(o,t,q*2.756,.05,ice(q*2.756))}chirp(o,.001,8000,900,.09,.35);return[o]},
 ice_shatter(v){const o=B(1.9);mode(o,0,64,.9,.16,.002);snap(o,0,1,.004);burst(o,0,.35,'hp',2600,.7,t=>.35*ad(.002,.035,.35)(t));for(let k=0;k<95;k++){const t=k<30?rn(0,.03):.03+.95*rnd()**2.1,L=ex(.07,.42),f=701/L,a=rn(.2,1)*(L/.42)**.5*Math.exp(-t*2.1)*.42;/* 굵기가 길이의 1/4 인 조각 */for(let i=0;i<3;i++)mode(o,t,f*BAR[i],a/(1+i),ice(f*BAR[i])*.55,0,rnd()*3);if(k%3===0){const u=t+rn(.07,.2);mode(o,u,f,a*.4,ice(f)*.4)}}return[o]},
 steam(v){const o=B(2.1),w=wob(14,2.1),e=t=>sm(0,.05,t)*Math.exp(-t*(1.7+.4*v))*(1-sm(1.6,2.1,t))*(1+.25*w(t));burst(o,0,2.1,'hp',t=>2200-600*t,.7,t=>.5*e(t));burst(o,0,2.1,'bp',5200,1.4,t=>.5*e(t));burst(o,0,.5,'lp',240,.8,t=>1.2*ad(.02,.07,.5)(t),true);return[o]},
 // ---------- 돌
 stone_thud(v){const o=B(1.3),f=[52,46,60][v];tone(o,0,.7,t=>f*(1+.45*Math.exp(-t*28)),t=>1.1*Math.min(1,t*500)*Math.exp(-t*9.5));for(const[r,a]of[[2.35,.5],[3.7,.34],[6.1,.2],[10.3,.1]])mode(o,0,f*r,a,rock(f*r)*1.3);burst(o,0,.2,'lp',900,.7,t=>.8*ad(.002,.018,.2)(t));grit(o,.02,1.0,t=>170*Math.exp(-t*3.6),900,4800,.002,.009,t=>.26*Math.exp(-t*3.4));burst(o,.02,.9,'lp',1400,.7,t=>.06*ad(.05,.14,.9)(t));return[o]},
 stone_grind(v){const o=B(2.3),w=wob(5,2.3),e=t=>sm(0,.12,t)*(1-sm(1.9,2.3,t))*(.6+.4*w(t));slip(o,0,2.2,t=>34+16*w(t)+(v?8:0),.9,[[105,1,6],[190,.9,7],[395,.8,8],[780,.5,8],[1480,.3,9],[2700,.16,9]],e);burst(o,0,2.3,'bp',900,.6,t=>.16*e(t));grit(o,0,2.2,t=>150*e(t),1400,5200,.002,.006,.22);return[o]},
 stone_slide(){const o=B(3.3),w=wob(4,3.3),e=t=>sm(0,.3,t)*(1-sm(2.1,2.32,t))*(.65+.35*w(t));slip(o,0,2.3,t=>18+26*sm(0,1.4,t)+7*w(t),.8,[[72,1.1,5],[150,1,6],[310,.8,7],[640,.45,8],[1300,.22,8]],e);burst(o,0,2.4,'lp',700,.7,t=>.4*e(t),true);grit(o,.1,2.4,t=>120*e(t),1200,4500,.002,.006,.2);tone(o,2.3,.6,t=>47*(1+.4*Math.exp(-t*26)),t=>1.5*Math.min(1,t*400)*Math.exp(-t*8));mode(o,2.3,152,.5,.12,.002);burst(o,2.3,.2,'lp',800,.7,t=>.9*ad(.002,.02,.2)(t));grit(o,2.32,3.2,t=>150*Math.exp(-(t-2.32)*3.6),900,4200,.002,.008,t=>.24*Math.exp(-(t-2.32)*3.4));return[o]},
 // ---------- 나무
 wheel_creak(v){const o=B(1.7),w=wob(4,1.7),f=[44,36,53][v];slip(o,0,1.5,t=>f*(1+.55*Math.sin(Math.PI*t/1.5))*(1+.12*w(t)),.16,[[265,1],[530,.85],[910,.6,16],[1620,.32,18],[2650,.13,18]],t=>sm(0,.08,t)*(1-sm(1.0,1.5,t))*(.55+.45*w(t)));mode(o,.01,92,.35,.12,.004);return[o]},
 _paddle(v){const o=B(1.2);mode(o,0,88-6*v,.35,.12,.004);modes(o,0,172+14*v,BAR.slice(0,3),.28,wood);slosh(o,.05,.55,.4,.009,230);bubs(o,.4,1.15,t=>60*Math.exp(-(t-.4)*3),.0009,.004,.5);return[o]},
 wheel_turn(){const o=B(3.6);for(let k=0;k<3;k++){const t=.1+k*.95;mode(o,t,84,.5,.14,.004);modes(o,t,165+9*k,BAR.slice(0,3),.4,wood);slosh(o,t+.06,.6,.45,.009,230)}slip(o,.4,1.9,t=>30+12*Math.sin(t*2.6),.18,[[245,.8],[495,.6],[880,.35],[1500,.15]],t=>.35*Math.sin(Math.PI*cl(t/1.9)));burst(o,0,3.6,'lp',900,.7,t=>.18*sm(0,.4,t)*(1-sm(2.6,3.6,t)),true);return[o]},
 root_groan(v){const o=B(2.9),w=wob(3,2.9),f=[21,27][v],e=t=>sm(0,.4,t)*(1-sm(1.9,2.7,t))*(.6+.4*w(t));slip(o,0,2.7,t=>f*(1+.35*Math.sin(t*1.7))*(1+.18*w(t)),.22,[[73.4,1.5,7],[146,1.2,9],[294,.8,11],[610,.35],[1250,.12]],e);burst(o,0,2.8,'lp',160,.8,t=>.9*e(t),true);grit(o,.2,2.4,t=>26*e(t),900,3200,.003,.01,.25);return[o]},
 bark_crack(v){const o=B(1.0);let t=.001;for(let k=0;k<5+v;k++){const a=k?rn(.2,.7):1,f=ex(380,620);snap(o,t,a*.7,.0009,2600);BAR.slice(0,4).forEach((r,i)=>mode(o,t,f*r,a*.4/(1+i*.6),wood(f*r)));mode(o,t,110,a*.35,.05,.001);t+=ex(.012,.14)}grit(o,.01,.7,t=>180*Math.exp(-t*5),1800,5200,.001,.005,t=>.3*Math.exp(-t*4));return[o]},
 mushroom_pop(v){const o=B(.55),f=S(10)*[1,1,1][v];tone(o,0,.13,t=>f*(1+.5*Math.exp(-t*70)),t=>Math.min(1,t*700)*Math.exp(-t*34));mode(o,.002,f*2,.16,.06,.002);burst(o,.012,.4,'bp',3400+600*v,.9,t=>.10*ad(.03,.05,.4)(t));grit(o,.02,.3,150,3e3,7e3,.001,.003,t=>.12*Math.exp(-t*7));return[o]},
 // ---------- 종
 bell(){const o=B(11),f=S(5);/* 종의 다섯 음: 아래울림, 본음, 단3도, 5도, 옥타브. 저마다 둘로 갈라져 천천히 맥놀이한다 */[[.5,.32,11],[1,.50,9],[1.1892,.38,7],[1.4983,.20,5],[2,.50,7],[2.52,.12,3.4],[2.997,.26,4.2],[4.04,.20,2.8],[5.2,.15,1.4],[6.55,.10,1],[8.1,.07,.6]].forEach(([r,a,T],i)=>{for(const s of[-1,1])mode(o,0,f*r*(1+s*.00055*(1+i*.15)),a*(s>0?.68:.32),T,.003,i)});mode(o,0,f*3.4,.25,.05);snap(o,0,.22,.0014,1700);mode(o,0,81,.4,.12,.003);return[o]},
 chime(v){const q=[1.25,1,.7][v],o=B(3.5*q),f=S(10+5*v);BAR.slice(0,4).forEach((r,i)=>{for(const s of[-1,1])mode(o,0,f*r*(1+s*.0006),[.5,.2,.09,.04][i]*(s>0?1.4:.6),[3,1.6,.7,.35][i]*q,.0015)});snap(o,0,.05,.0007,5e3);return[o]},
 // ---------- 넋과 빛
 spirit_wake(){const c=B(7.4);/* 누르는 동안의 들숨이 끝나는 바로 그때: 낮은 맥박과 날숨이 먼저 터진다. 빛이 결을 타고 우듬지까지 달리는 1.1초 동안 작은 음이 점점 빠르게 오르고, 뿌리가 빛나는 때(1.2초) 화음이 차며, 넋이 떠오르는 1.9초부터 높은 음이 드문드문 흩어진다. 우듬지에 닿는 두 번째 맥박은 _heart */tone(c,0,1.8,t=>S(0)*(1+.16*Math.exp(-t*11)),t=>1.0*Math.min(1,t*140)*Math.exp(-t*2.2));tone(c,0,1.2,t=>S(5)*(1+.10*Math.exp(-t*12)),t=>.45*Math.min(1,t*180)*Math.exp(-t*3));burst(c,0,2.6,'bp',t=>330+1200*Math.exp(-t*2.6),1,t=>.95*ad(.045,.30,2.6)(t),true);
  return two(s=>{const o=Float32Array.from(c);[[5,0,.62,.55],[8,.12,.42,.8],[10,.25,.42,.95],[11,.45,.26,1.1],[13,.7,.22,1.4],[15,1.1,.12,1.7]].forEach(([n,t0,a,up])=>pad(o,t0,7.2-t0,S(n)*(1+(s?1:-1)*.0007),t=>a*swell(up,7.1-t0-up)(t),.55));for(let k=0;k<13;k++){const u=k/12;mode(o,.06+1.06*u**.62+(s?.004:0),S(13+Math.round(u*11)),.10*(1-.35*u)*((k&1)===s?1:.55),.9,.006)}for(let k=0;k<20;k++){const u=k/19,t=1.9+3.9*u+rn(-.09,.09);if((k&1)===s||rnd()<.3)mode(o,t,S(18+Math.floor(rnd()*7)),.055*Math.sin(Math.PI*(.12+.8*u)),1,.012)}return o})},
 _heart(){const o=B(2.1);tone(o,0,2,t=>S(0)*(1+.14*Math.exp(-t*11)),t=>Math.min(1,t*110)*Math.exp(-t*2.5)*(1-sm(1.7,2,t)));tone(o,0,1.5,t=>S(5)*(1+.09*Math.exp(-t*12)),t=>.5*Math.min(1,t*140)*Math.exp(-t*3)*(1-sm(1.2,1.5,t)));tone(o,0,1.2,S(8),t=>.16*Math.min(1,t*60)*Math.exp(-t*3.2)*(1-sm(1,1.2,t)));burst(o,0,.7,'lp',420,.8,t=>.7*ad(.02,.09,.7)(t),true);return[o]},
 spirit_hum(){return two(s=>{const o=B(5.4),e=swell(1.7,3.5);pad(o,0,5.3,S(0)*(1+(s?1:-1)*.001),e,.7,[.7,.8,.35,.3,.1,.08]);pad(o,.3,5,S(3),t=>.35*e(t),.4);pad(o,.5,4.8,S(5),t=>.3*e(t),.5);return o})},
 spirit_song(v){const o=B(7.4),N=v?[[13,.0,1.3],[14,1.25,1.1],[13,2.3,.9],[11,3.15,2.6]]:[[10,0,1.2],[11,1.15,1],[13,2.1,1.5],[12,3.55,.8],[10,4.3,2.6]],T=N[N.length-1],end=T[1]+T[2];const f=t=>{let a=S(N[0][0]);for(const[n,t0]of N)a+=(S(n)-a)*sm(t0-.05,t0+.07,t);return a*(1+.0055*Math.sin(TAU*4.7*t)*sm(.35,1,t))},e=t=>{let a=0;for(const[,t0,d]of N)a=Math.max(a,sm(t0-.05,t0+.22,t)*(1-.75*sm(t0+d*.45,t0+d+.15,t)));return a*(1-sm(end-1.4,end,t))};
  [1,.30,.13,.045].forEach((h,i)=>tone(o,.1,end,t=>f(t)*(i+1),t=>h*.6*e(t)));const n=pink(o.length-Math.round(.1*sr));for(const[m,g]of[[1,2.6],[2,1.4],[3,.8]])add(o,shape(flt(n,'bp',t=>f(t)*m,18),e),g,.1);return[o]},
 worm_wave(){const N=Array.from({length:58},()=>[2.5*rnd()**.8,15+Math.floor(rnd()*11),rnd()]);N[0]=[0,20,.5];N[1]=[.04,18,.3];return two(s=>{const o=B(4.2);for(const[t,n,p]of N){const a=.16*(s?Math.sqrt(p):Math.sqrt(1-p))*(1.15-.07*(n-15));mode(o,t+(s?p:1-p)*.0004,S(n),a,1.3-.03*(n-15),.012);mode(o,t,S(n)*2,a*.18,.4,.006)}burst(o,0,3.4,'bp',t=>2600+500*t,1.6,t=>.035*swell(1.2,2.1)(t));return o})},
 worm_note(v){const q=[1.5,1.25,1,.8][v],o=B(1.45*q),f=S(10+5*v);for(const s of[-.0011,.0011])mode(o,0,f*(1+s),s>0?.7:.3,1.1*q,.007);mode(o,0,f*2,.14,.45*q,.005);mode(o,0,f*2.756,.05,.16*q,.002);burst(o,0,.18,'bp',f*2,5,t=>.06*ad(.01,.03,.18)(t));return[o]},
 moss_glow(){const o=B(1.5),e=swell(.22,1.2);for(const[n,a]of[[15,.5],[18,.28],[20,.16]])pad(o,0,1.45,S(n),t=>a*e(t),.8,[1,.15]);burst(o,0,1.4,'bp',4200,1.2,t=>.05*e(t));return[o]},
 firefly(){const o=B(1),f=S(25);mode(o,0,f,.5,.7,.015);mode(o,0,f*1.0022,.2,.6,.02);mode(o,.11,f*S(23)/S(25),.16,.45,.012);return[o]},
 lamp_light(){const o=B(2.3),w=wob(13,2.3);burst(o,0,.7,'lp',t=>1500*Math.exp(-t*6)+140,.8,t=>1.1*ad(.035,.075,.7)(t),true);burst(o,.1,2.1,'bp',360,.9,t=>.22*(.5+.5*w(t))*sm(0,.2,t)*(1-sm(1,2.1,t)),true);grit(o,.15,1.5,9,1500,4200,.002,.006,.18);for(const[n,a]of[[10,.18],[13,.1]])pad(o,.05,2.2,S(n),t=>a*swell(.25,1.85)(t),.3,[1,.2]);return[o]},
 lighthouse_wake(){const c=B(9.5);/* 첫 순간에 불이 붙고(낮은 '훅'), 불빛이 커지는 2.7초 동안 화음이 차오른다. 축이 끊기며 도는 마디는 _ratchet */burst(c,0,2.6,'lp',t=>1700*Math.exp(-t*2.4)+140,.8,t=>1.5*ad(.05,.34,2.6)(t),true);tone(c,0,1.6,t=>S(0)*(1+.14*Math.exp(-t*12)),t=>.9*Math.min(1,t*120)*Math.exp(-t*2.6));mode(c,.004,64,.5,.2,.003);snap(c,.004,.1,.0015,1400);
  return two(s=>{const o=Float32Array.from(c);[[0,.5],[3,.42],[5,.5],[8,.32],[10,.26],[11,.14],[13,.12]].forEach(([n,a],i)=>pad(o,.15+i*.16,9.1-i*.16,S(n)*(1+(s?1:-1)*.0008),t=>a*swell(2.7,6.2)(t),.35,[1,.42,.2,.08]));return o})},
 _ratchet(v){const o=B(1.1);/* 굳은 쇠축이 한 마디(.22초) 돌고 걸린다 */mode(o,0,64,.7,.18,.003);snap(o,0,.2,.0015,1400);slip(o,.008,.22,t=>52+30*t/.22+5*v,.5,[[205,.8,9],[410,.8,10],[830,.5,11],[1650,.25,11]],t=>.34*Math.sin(Math.PI*cl(t/.22))**.7);for(const[t,a]of[[.004,.7],[.222,1]])[196,311,523,870,1430].forEach((f,i)=>mode(o,t,f*(1+.012*v),a*[.32,.24,.16,.10,.05][i],[.5,.38,.25,.16,.1][i],.001));snap(o,.222,.22,.0012,1700);mode(o,.222,58,.5,.14,.002);return[o]},
 beam(){return two(s=>{const o=B(4),e=t=>Math.exp(-(((t-(s?2.2:1.75))/.72)**2));burst(o,0,4,'bp',t=>260+640*Math.exp(-(((t-2)/.7)**2)),1.8,t=>.5*e(t),true);[[5,.32],[8,.22],[10,.16]].forEach(([n,a])=>pad(o,0,3.95,S(n),t=>a*e(t)*sm(0,.4,t)*(1-sm(3.4,3.95,t)),.5,[1,.3,.12]));return o})},
 final(){return two(s=>{const o=B(14),e=t=>t<5?Math.sin(t/5*Math.PI/2)**2:Math.cos(cl((t-5)/8.6)*Math.PI/2)**2;tone(o,0,2.6,t=>S(0)*(1+.10*Math.exp(-t*9)),t=>.8*Math.min(1,t*45)*Math.exp(-t*1.7)*(1-sm(2,2.6,t)));tone(o,0,2,S(5),t=>.3*Math.min(1,t*60)*Math.exp(-t*2)*(1-sm(1.5,2,t)));burst(o,0,14,'bp',t=>240+620*e(t),1,t=>.42*e(t),true);[[0,.5],[3,.4],[5,.5],[6,.2],[8,.34],[10,.32],[11,.18],[13,.18],[15,.12],[18,.06]].forEach(([n,a],i)=>pad(o,i*.12,13.8-i*.12,S(n)*(1+(s?1:-1)*.0009),t=>a*e(t),.45,[1,.36,.16,.06]));for(let k=0;k<30;k++){const t=2.2+4.6*rnd();mode(o,t,S(15+Math.floor(rnd()*10)),.035,1.6,.02)}return o})},
 // ---------- 산 것
 wing_burst(v){const M=[11,6,8][v],N=Array.from({length:M},()=>[rnd()**1.5*.35,rn(8.5,14),rnd(),ex(700,2100)]);return two(s=>{const o=B(1.9);for(const[t0,r,p,f]of N){for(let k=0,t=t0;t<1.75;k++){const a=(s?Math.sqrt(p):Math.sqrt(1-p))*Math.exp(-(t-t0)*1.9)*rn(.6,1);burst(o,t,.055,'bp',f*rn(.9,1.1),.8,x=>a*ad(.011,.009,.055)(x));t+=1/r*rn(.94,1.06)}}return o})},
 butterfly(){const o=B(.8);for(let t=.01;t<.72;t+=rn(.045,.066))burst(o,t,.03,'bp',rn(700,1300),.9,x=>Math.sin(Math.PI*cl(t/.76))*ad(.008,.006,.03)(x));return[o]},
 bird_call(v){const o=B(1.3),n=(t,d,a,b,g,w=0)=>{const A=S(a),Z=S(b),h=x=>A*(Z/A)**sm(.1,.9,x/d)*(1+w*Math.sin(TAU*26*x)),e=x=>g*Math.sin(Math.PI*cl(x/d))**.7;tone(o,t,d,h,e);tone(o,t,d,x=>h(x)*2,x=>.07*e(x))};if(v===0){n(0,.16,28,27,.8);n(.24,.14,27,26,.7);n(.44,.34,25,26,1,.012)}else if(v===1){for(let k=0;k<11;k++)n(k*.066,.045,27+(k&1),26+(k&1),.35+.06*k);n(.78,.26,28,25,.9)}else{n(0,.32,25,28,.8);n(.42,.2,28,28,.9,.02);n(.7,.3,26,25,.7)}return[o]},
 // 물떼새 떼: 가늘고 떨리는 짧은 휘파람이 여럿에게서 어긋나게 들린다
 wader_call(v){const o=B(1.4),M=[5,7,4][v];for(let k=0;k<M;k++){const t=k*rn(.09,.17)+.01,d=rn(.09,.17),p=rn(3300,3900),h=x=>p*(1.06-.26*sm(0,1,x/d)),e=x=>.5*rn(.98,1.02)*Math.sin(Math.PI*cl(x/d))**.6*(.62+.38*Math.sin(TAU*74*x));if(t+d<1.35){tone(o,t,d,h,x=>e(x)*Math.exp(-k*.12));tone(o,t,d,x=>h(x)*2,x=>.10*e(x))}}return[o]},
 // 게의 잔발: 여덟 다리가 젖은 모래를 찍는 마른 톡톡 소리. 빨라졌다가 구멍에서 뚝 끊긴다
 crab_run(v){const o=B(.55),E=[.34,.42,.28][v];for(let t=.005;t<E;t+=rn(.010,.021)){mode(o,t,rn(1900,4200),rn(.10,.30),.006);burst(o,t,.016,'bp',rn(2600,5200),1.1,x=>rn(.3,.6)*ad(.0015,.004,.016)(x))}burst(o,E,.09,'bp',1300,.8,x=>.45*ad(.008,.018,.09)(x));grit(o,E,E+.12,700,2800,7000,.0008,.002,.3);return[o]},
 gull(v){const o=B(2.4),N=[4,2,5][v];let t=.02;for(let k=0;k<N;k++){const d=rn(.30,.42)*(k===0?1.5:1),p=rn(1180,1290)*(1-.03*k),f=x=>{const u=x/d;return p*(.58+.42*sm(0,.16,u))*(1-.32*sm(.3,1,u))},rough=wob(80,1);for(let h=1;h<8;h++){const w=x=>{const F=f(x)*h;return .9*Math.exp(-(((F-1500)/900)**2))+.55*Math.exp(-(((F-3300)/900)**2))+.05};tone(o,t,d,x=>f(x)*h,x=>.4*w(x)*sm(0,.03,x)*(1-sm(d*.6,d,x))*(1+.3*rough(x))*Math.exp(-k*.16))}t+=d+rn(.05,.12);if(t>1.9)break}return[o]},
 // ---------- 바탕 (끊김 없이 되풀이)
 _air(){return[loop(4,n=>pink(n),.3)]},
 // 폭포: 낮은 울림은 물덩이가 못을 때리는 큰 공기방울 무리, 높은 쪽은 부서지는 물보라. 멀수록 높은 쪽이 먼저 사라지게 둘로 나눈다
 _fallL(){const d=7.1,w=wob(2.2,d),K=200,E=new Float32Array(Math.ceil(d*K)+1);for(let t=.1;t<d-.25;t+=rn(.34,.92)){const a=.35+.65*rnd();for(let i=0;i<K*1.2;i++){const u=i/K;E[Math.round(t*K+i)%(E.length-1)]+=a*(1-Math.exp(-u*28))*Math.exp(-u*4.2)}}const q=t=>E[Math.floor(((t%d+d)%d)*K)];   // q = 물덩이가 못을 때리는 박자. 고르지 않게 .3~.9초마다
  return[loop(d,n=>{const p=pink(n),o=new Float32Array(n);add(o,shape(flt(p,'lp',480,.6),t=>.58+.10*w(t)+1.05*q(t)));add(o,shape(flt(p,'bp',95,1.1),t=>.30*(.45+.25*w(t+2)+2.4*q(t))));add(o,shape(flt(p,'bp',760,.6),t=>.8*(.8+.12*w(t+4)+.55*q(t))));for(let t=0;t<n/sr;){t+=rn(.0015,.009);bub(o,t,ex(.006,.030),.10*rnd(),.02)}return flt(o,'hp',62,.7)})]},
 _fallH(){const d=5.3,w=wob(5,d);return[loop(d,n=>{const o=new Float32Array(n);add(o,shape(flt(flt(white(n),'hp',700,.6),'lp',5200,.6),t=>.5*(1+.1*w(t))));bubs(o,0,n/sr,1900,.0005,.0045,.30,.08);return o})]},
 _creek(){const o=B(8),w=wob(1.2,8);bubs(o,0,8,t=>330*(1+.5*w(t)),.0009,.0105,1,.13,true,1.9);add(o,loop(8,n=>flt(flt(pink(n),'lp',1500,.6),'hp',240,.7)),.10);return[o]},
 _spring(){const o=B(6),w=wob(1,6);for(let t=0;t<6;){t+=ex(.03,.4);const r=ex(.007,.024);for(let k=0,m=1+Math.floor(rnd()*3);k<m;k++)bub(o,t+k*rn(.03,.07),r*rn(.9,1.1),rn(.4,1)*(1+.4*w(t)),.05,true)}add(o,loop(6,n=>flt(white(n),'hp',4500,.6)),.012);return[o]},
 // 굴의 공기: 넓은 굴의 낮은 울림. 좁은 띠 잡음 몇 개가 따로 숨 쉰다
 _cave(){const d=9.7;return two(s=>loop(d,n=>{const o=new Float32Array(n),p=pink(n);for(const[f,g,q]of[[52,.55,3],[73.4,.6,7],[110,.55,8],[165,.36,6],[330,.12,5],[587,.04,6]]){const w=wob(.35,d);add(o,shape(flt(p,'bp',f*(1+(s?.01:-.01)),q),t=>g*(1+.55*w(t))))}add(o,flt(flt(p,'lp',420,.6),'hp',90,.6),.16);return o},1))},
 _deep(){const d=11.3;return two(s=>loop(d,n=>{const o=new Float32Array(n),p=pink(n);for(const[f,g,q]of[[41,.6,2.5],[55,.7,5],[73.4,.65,9],[98,.42,8],[147,.26,10],[220,.10,9]]){const w=wob(.25,d);add(o,shape(flt(p,'bp',f*(1+(s?.012:-.012)),q),t=>g*(1+.6*w(t))))}add(o,flt(flt(p,'lp',360,.6),'hp',80,.6),.13);return o},1.2))},
 _leaf(){const d=8.3;return two(()=>{const o=B(d),w=wob(1.6,d);grit(o,0,d,t=>620*(1+.7*w(t)),1700,7200,.0012,.006,.8,true);add(o,loop(d,n=>shape(flt(flt(white(n),'bp',3100,.6),'lp',7200,.7),t=>.09*(1+.5*w(t)))));return o})},
 // 바람: 돌 모서리와 풀대에서 갈라지는 공기의 울음. 세기를 따라 음높이가 오르내린다(스트로할 f=.2 U/d)
 _wind(){const d=10.9;return two(()=>loop(d,n=>{const o=new Float32Array(n),p=pink(n),u=wob(.5,d);add(o,shape(flt(p,'lp',t=>340+220*u(t),.6),t=>.6*(1+.45*u(t))));o.set(flt(o,'hp',95,.6));for(const[f,g,q]of[[230,.5,7],[390,.32,9],[640,.12,10]]){const w=wob(.7,d);add(o,shape(flt(p,'bp',t=>f*(1+.28*u(t)),q),t=>g*Math.max(0,.45+.55*u(t)+.3*w(t))**2))}return o},1))},
 _sea(){const d=9.1;return two(()=>loop(d,n=>{const p=pink(n),o=new Float32Array(n),a=wob(.45,d),b=wob(.8,d);add(o,shape(flt(flt(p,'lp',240,.6),'hp',60,.7),t=>1.0*(1+.35*a(t))));add(o,shape(flt(p,'bp',700,.6),t=>.35*(1+.5*b(t))));add(o,shape(flt(p,'hp',2200,.6),t=>.07*(1+.5*b(t))));return o},1.2))},
 // 파도 하나(11.05초 = 파도 주기 6.5초의 1.7배). 2.28초에 물마루가 물가에 닿고, 5.62초에 가장 높이 오르고, 그 뒤 자갈을 훑으며 빠진다. sea.js 의 swashM 과 같은 박자
 _wave(v){const d=11.05,T=2.275,U=T+.5145*6.5,o=B(d),w=wob(2.5,d);const crash=t=>t<T-.25?.5*sm(.2,T-.25,t)**2:(.5+.5*sm(T-.25,T+.10,t))*Math.exp(-Math.max(0,t-T-.1)*1.25),up=t=>sm(T-.1,T+.7,t)*(1-.8*sm(T+.8,U+.2,t))*(1-sm(U,U+1.2,t)),back=t=>sm(U-.7,U+1,t)*(1-sm(U+1.6,d-.3,t));
  burst(o,0,d,'lp',t=>260+1500*crash(t),.6,t=>1.05*crash(t)*(1+.15*w(t)),true);burst(o,0,d,'bp',2600-300*v,.6,t=>.17*crash(t)**1.5+.13*up(t)*(1+.25*w(t)));burst(o,0,d,'hp',4200,.6,t=>.045*up(t)+.02*back(t));grit(o,T,d-.4,t=>1000*back(t)+130*up(t)+2,1500,4800,.002,.007,.16);bubs(o,T-.2,d-.5,t=>420*crash(t)+220*back(t)+140*up(t),.0007,.006,.24,.08);return[flt(o,'hp',58,.7)]}
 };
 // 구역의 울림: 줄어드는 잡음. 높은 소리가 먼저 사라지고, 큰 벽의 메아리는 따로 세운다
 const ir=([rt,,br,pre,ec])=>{const n=Math.ceil((rt*1.05+pre/1e3)*sr);return two(s=>{const o=new Float32Array(n),p=Math.round((pre+s*1.7)/1e3*sr);let y=0,z=0;for(let i=p;i<n;i++){const t=(i-p)/sr,a=(.10+.75*br)*Math.exp(-t/rt*3.2)+.03,x=(rnd()*2-1)*Math.exp(-6.91*t/rt)*Math.min(1,.35+t*30);y+=a*(x-y);z+=.016*(y-z);o[i]=y-z}
  for(let k=0;k<7;k++){const j=p+Math.round(rn(0,.045)*sr);if(j+3<n){const g=rn(-.5,.5)*Math.exp(-k*.2);o[j]+=g;o[j+1]+=g*.6;o[j+2]+=g*.25}}for(const[t,g]of ec){const j=Math.round((t+rn(-.004,.004))*sr),L=Math.round(.03*sr);let q=0;for(let i=0;i<L&&i+j<n;i++){q+=.35*((rnd()*2-1)-q);o[i+j]+=q*g*Math.sin(Math.PI*(i/L)**.5)}}return o})};
 // 크기 맞추기: K 가중(머리 모양과 낮은 소리 둔감)한 100 ms 세기의 최대값을 목표에 맞추고, 꼭대기는 -9 dBFS 를 넘지 않는다
 const loud=C=>{const w=Math.round(sr*.1),E=new Float64Array(Math.floor(C[0].length/w*2)+2);for(const c of C){const x=flt(c,'hp',60,.5),h=flt(c,'hp',1500,.7);for(let i=0;i<x.length;i++){const y=x[i]+h[i]*.585,e=y*y,k=Math.floor(i/w*2);E[k]+=e;if(k)E[k-1]+=e}}let m=0;for(const e of E)m=Math.max(m,e);return Math.sqrt(m/w/C.length)};
 return{sr,loud,ir(p){sd=77;return ir(p)},make(name,v,db){let h=7+v*7919;for(const c of name)h=Math.imul(h^c.charCodeAt(0),16777619);sd=h|1;for(let i=0;i<8;i++)rnd();const C=X[name](v),wrap=!/^(?!_)|^_(wave|paddle|heart|ratchet|heave|pebble)$/.test(name);let p=0;for(let i=0;i<C.length;i++){const c=C[i];if(!wrap){C[i]=flt(c,'hp',28,.7);const L=Math.min(c.length,Math.round(sr*.02));for(let k=0;k<L;k++)C[i][c.length-1-k]*=k/L}for(const x of C[i])if(Math.abs(x)>p)p=Math.abs(x)}
  const g=Math.min(10**(db/20)/Math.max(loud(C),1e-9),(wrap?9:.355)/Math.max(p,1e-9));for(const c of C)for(let i=0;i<c.length;i++)c[i]*=g;return C}}}

// ==================== 파형 창고: Worker 에서 만들어 받고, 쓰지 않는 구역의 것은 버린다
export function makeBank(){const M=new Map(),Q=new Map();let w=null,idle=0,id=0,local=null;
 const buf=(C,sr)=>{const b=new AudioBuffer({length:C[0].length,numberOfChannels:C.length,sampleRate:sr});C.forEach((c,i)=>b.copyToChannel(c,i));return b};
 const work=(S,j)=>j.room?[S.ir(j.room)]:Array.from({length:j.n},(_,v)=>S.make(j.name,v,j.db));
 const got=(j,V)=>{Q.delete(j.key);const e={b:V.map(C=>buf(C,j.sr)),last:-1};M.set(j.key,e);for(const f of j.cb)f(e)};
 const hire=()=>{if(w||local)return;try{const u=URL.createObjectURL(new Blob([`const SYN=${SYN};const S={},work=${work};onmessage=({data:j})=>{const V=work(S[j.sr]??=SYN(j.sr),j);postMessage([j.id,V],V.flat().map(c=>c.buffer))}`],{type:'text/javascript'}));w=new Worker(u);w.onmessage=({data:[i,V]})=>{for(const j of Q.values())if(j.id===i){got(j,V);break}clearTimeout(idle);if(!Q.size)idle=setTimeout(()=>{w?.terminate();w=null},6e3)};w.onerror=e=>{e.preventDefault?.();w=null;local={};for(const j of Q.values())slow(j)}}catch(e){local={}}};
 const slow=j=>setTimeout(()=>{if(Q.has(j.key))got(j,work(local[j.sr]??=SYN(j.sr),j))},30*Q.size);   // Worker 를 못 쓰면 하나씩 쉬어 가며 만든다
 const ask=(key,cb)=>{const m=M.get(key);if(m){cb?.(m);return m}const q=Q.get(key);if(q){cb&&q.cb.push(cb);return null}const r=key[0]==='@'&&ROOM[key.slice(1)],d=DEF[key];if(!r&&!d)return null;const j={key,id:++id,cb:cb?[cb]:[],name:key,room:r||null,n:d?.n,db:d?.db,sr:d?.lo?SR/2:SR};Q.set(key,j);clearTimeout(idle);hire();const{cb:_,...msg}=j;w?w.postMessage(msg):slow(j);return null};
 return{ask,get:k=>M.get(k),has:k=>M.has(k),keep(s){for(const k of M.keys())if(!s.has(k))M.delete(k)},pending:()=>Q.size,bytes(){let n=0;for(const e of M.values())for(const b of e.b)n+=b.length*b.numberOfChannels*4;return n},end(){w?.terminate();w=null}}}

// ==================== 섞기와 자리
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),dB=v=>10**(v/20),near2=(a,b,x,z)=>{const u=b[0]-a[0],w=b[2]-a[2],t=cl(((x-a[0])*u+(z-a[2])*w)/(u*u+w*w||1));return[a[0]+u*t,a[1]+(b[1]-a[1])*t,a[2]+w*t]};
// pitch 는 배율이다(1 = 본디 높이, 2 = 한 옥타브 위). 가락 있는 소리는 D 단조 5음 가운데 가장 가까운 음으로 맞춘다. 돌려주는 값 = [빠르기, 쓸 파형 번호(-1 이면 아무거나)]
export const rateOf=(p,d)=>{p=p==null||!(p>0)?1:cl(p,.1,12);if(d.note==null)return[cl(p,.2,5),-1];let m=d.note,e=9;for(let i=d.note-18;i<=d.note+19;i++){const x=Math.abs(Math.log(hz(i)/hz(d.note)/p));if(x<e){e=x;m=i}}if(!d.oct)return[hz(m)/hz(d.note),-1];let j=0;d.oct.forEach((o,i)=>{if(Math.abs(o-m+.5)<Math.abs(d.oct[j]-m+.5))j=i});return[hz(m)/hz(d.oct[j]),j]};
// 음계에서 n 칸 옮긴 배율(음번호 b 에서)
const deg=(n,b=0)=>hz(b+n)/hz(b);
export const placeOf=(z,p)=>z==='ice'?(p.x<62?'cave':'terrace'):z==='ruins'&&p.x>383?'sea':z;
// layout.py 의 자리를 three 좌표로: [x, 높이, -y]
const RIV=[[-7,69.2,-105],[4,69,-98.6],[14,68.65,-89.8],[22,68.15,-93],[30,67.6,-95.2],[38,67.1,-91],[45.5,66.6,-85.2],[53,66,-80.7],[60,65.3,-76.4],[67,63.75,-67.2],[76,61.5,-58],[92,56.5,-58],[106,52.6,-46],[124,51.4,-46],[146,50.8,-52],[163,50.2,-64],null,[178,26,-76],[191,25.5,-75.2],[197.6,25.35,-74.6],[206.5,24.6,-78.5],[211.5,21.2,-71],[217,19,-62.5],[224,18.3,-57.5],[270,17.98,-57],[284,17.4,-51],[302,16.4,-44],[328,15.4,-46],[356,11,-54],[376,7.6,-54],[385.5,4.7,-58],[398,1,-67],[410,.45,-78]];
const FALLS=[[170,37,-69.5],[176.3,27,-74.8]],LEAK=[282.04,31,-87.38],HOL=[[219,0,-96.1],[226,0,-90.4]],WHEEL=[368,10,-53.3],MOULIN=[21.6,68.5,-93];
// 바탕의 세기(구역 -> dB). 적지 않은 구역에서는 조용하다
const BED={_cave:{cave:-15},_deep:{cistern:-14,cave:-30},_spring:{terrace:-15},_leaf:{forest:-20,gorge:-34,ruins:-36},_wind:{ruins:-19,sea:-24,gorge:-27,forest:-30,terrace:-25},_sea:{sea:-17,ruins:-22,forest:-38}};
const OPEN={cave:.03,terrace:.35,gorge:1,cistern:.12,forest:.45,ruins:.12,sea:.05};   // 폭포 소리가 그 구역까지 새는 정도
const STEP={cave:'ice_step',terrace:'stone_step',gorge:'stone_step',cistern:'stone_step',forest:'grass_step',ruins:'stone_step',sea:'sand_step'};
const COMMON=['_air','breath_in','breath_out','gust','splash','drop','water_step','stone_step','stone_thud','stone_grind','chime','final','spirit_hum'],SETS={cave:['_cave','_deep','_creek','ice_step','ice_crack','ice_ring','icicle_fall','ice_shatter','steam','spirit_wake','_heart','root_groan','water_step','ripple_chime'],terrace:['_spring','_creek','_wind','_fallL','_fallH','steam','ice_step'],gorge:['_fallL','_fallH','_creek','_wind','_leaf','bell','_pebble','wing_burst','bird_call','leaves','water_rush','ripple_chime'],
 cistern:['_deep','_fallL','_creek','worm_note','worm_wave','ripple_chime','fish_jump','water_rush','leaf_fall','spirit_hum'],forest:['_leaf','_wind','_fallL','leaves','grass_step','wood_step','bird_call','spirit_wake','_heart','spirit_song','moss_glow','mushroom_pop','root_groan','bark_crack','leaf_fall','butterfly','firefly','wing_burst','ripple_chime'],
 ruins:['_wind','_creek','_sea','_paddle','_leaf','water_gate','_heave','water_rush','wheel_creak','wheel_turn','stone_slide','leaves','lamp_light','butterfly','bird_call','grass_step'],sea:['_sea','_wave','_wind','_creek','sand_step','gull','wave_answer','lamp_light','lighthouse_wake','_ratchet','beam','wing_burst','stone_step','wader_call','crab_run']},NEXT={cave:['terrace'],terrace:['cave','gorge'],gorge:['terrace','cistern','forest'],cistern:['gorge','ruins'],forest:['gorge','ruins'],ruins:['sea','forest','cistern'],sea:['ruins']};
export function makeEngine(ctx,bank,act,opt={}){
 const now=()=>ctx.currentTime,G=(v=1)=>{const g=ctx.createGain();g.gain.value=v;return g},sfxB=G(),bedB=G(),musB=G(),mix=G(),send=G(),dim=ctx.createBiquadFilter();dim.type='lowpass';dim.Q.value=-3;dim.frequency.value=18e3;send.channelCount=1;send.channelCountMode='explicit';
 // 리미터: 압축기가 큰 소리를 눌러 주고, 마지막 곡선이 -6 dBFS 를 넘지 못하게 한다. 압축기가 스스로 올리는 크기(TRIM)는 되돌린다
 const cp=ctx.createDynamicsCompressor();cp.threshold.value=-18;cp.knee.value=8;cp.ratio.value=16;cp.attack.value=.002;cp.release.value=.22;const trim=G(dB(-4.4)),top=ctx.createWaveShaper(),out=G(opt.quiet?0:1),N=2049,cv=new Float32Array(N);
 for(let i=0;i<N;i++){const x=i/(N-1)*2-1,a=Math.abs(x),k=.34,L=.498;cv[i]=Math.sign(x)*(a<k?a:k+(L-k)*Math.tanh((a-k)/(L-k)))}top.curve=cv;
 sfxB.connect(mix);bedB.connect(dim).connect(mix);musB.connect(mix);mix.connect(cp).connect(trim).connect(top).connect(out).connect(ctx.destination);
 const set=(p,v,tc=.06)=>p.setTargetAtTime(v,now(),tc);
 let place=null,rooms=[],voices=0;const lastT={},live={},told=new Set(),W={},since=n=>now()-(lastT[n]?.[0]??-99),far=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
 // 남은 크기: 꼬리만 남은 소리는 작게 친다. 자리가 모자라면 가장 작게 남은 것을 짧게 줄여 끊는다
 const left=o=>o.g*(1-cl((now()-o.t)/o.d))**2,least=L=>L.reduce((a,b)=>left(b)<left(a)?b:a),gone=o=>{const H=live[o.n],i=H.indexOf(o);if(i>=0){H.splice(i,1);voices--}},cut=o=>{const t=now();o.v.gain.cancelScheduledValues(t);set(o.v.gain,0,.02);o.s.stop(t+.14);gone(o)};
for(const k in ROOM)W[k]=0;
 const room=k=>bank.ask('@'+k,e=>{if(place!==k)return;for(const r of rooms){set(r.g.gain,0,.8);r.end=now()+3.5+ROOM[r.k][0]}const c=ctx.createConvolver(),g=G(0);c.buffer=e.b[0];send.connect(c).connect(g).connect(mix);g.gain.setValueAtTime(rooms.length?0:1,now());set(g.gain,1,.8);rooms.push({k,c,g,end:0})});
 const L=ctx.listener,lis=(p,d)=>{if(L.positionX){L.positionX.value=p.x;L.positionY.value=p.y;L.positionZ.value=p.z;L.forwardX.value=d.x;L.forwardY.value=d.y;L.forwardZ.value=d.z;L.upX.value=0;L.upY.value=1;L.upZ.value=0}else{L.setPosition(p.x,p.y,p.z);L.setOrientation(d.x,d.y,d.z,0,1,0)}};
 // 소리 하나. 끝나면 이어진 마디를 모두 끊는다
 const play=(name,{pos=null,gain=1,pitch=null,when=0,free=false,offset=0,ref,rev=1,rate=1,amb=false}={},late=0)=>{const d=DEF[name];if(!d){if(!told.has(name)){told.add(name);console.warn('소리 이름을 모릅니다: '+name)}return null}
  if(ctx.state!=='running'&&!opt.offline)return null;const t=now(),e=bank.get(name);
  if(!e){if(!late){const w=performance.now(),at=pos&&{x:pos.x,y:pos.y,z:pos.z};bank.ask(name,()=>{if(performance.now()-w<300)play(name,{pos:at,gain,pitch,when,free,offset,ref,rev,rate,amb},1)})}return null}
  let g=gain*(.86+.28*Math.random());if(!free){const s=lastT[name]??=[-9,0,0];if(t-s[0]<d.gap*(.8+.4*Math.random())&&g<s[2]*1.6)return null;s[2]=g;/* 한꺼번에 몰리면 솎고(훨씬 큰 것은 지나간다), 이어지면 조금씩 작아진다 */s[1]=s[1]*Math.exp(-(t-s[0])/.5)+1;s[0]=t;g/=Math.sqrt(1+Math.max(0,s[1]-3)*.35)}
  const R=ref||d.ref;let dist=0;if(pos){const p=act.eye;dist=Math.hypot(pos.x-p.x,pos.y-p.y,pos.z-p.z);if(R/Math.max(R,dist)*g<.012)return null}
  const H=live[name]??=[],lv_=g*R/Math.max(R,dist);if(H.length>=d.max){const o=least(H);if(left(o)>lv_*.8)return null;cut(o)}if(voices>=36){const o=least(Object.values(live).flat());if(left(o)>lv_*.5)return null;cut(o)}
  const s=ctx.createBufferSource(),v=G(g),all=[s,v],[rt,fix]=rateOf(pitch,d);let i=Math.max(0,fix);if(fix<0&&e.b.length>1)do i=Math.floor(Math.random()*e.b.length);while(i===e.last);e.last=i;s.buffer=e.b[i];
  s.playbackRate.value=rate*rt*(free&&name==='_wave'?1:d.note==null?.94+.12*Math.random():2**((Math.random()-.5)*8/1200));s.connect(v);let o=v,pan=null;
  if(d.note==null&&d.gap<=.15&&!free){const f=ctx.createBiquadFilter();f.type='peaking';f.Q.value=.6;f.frequency.value=700*6**Math.random();f.gain.value=8*Math.random()-4;o.connect(f);o=f;all.push(f)}   // 거듭 나는 소리는 빛깔도 매번 조금 다르다
  if(dist>14){const f=ctx.createBiquadFilter();f.type='lowpass';f.Q.value=-3;f.frequency.value=Math.max(900,17e3*Math.exp(-dist/45));o.connect(f);o=f;all.push(f)}   // 먼 소리는 공기와 잎이 높은 쪽을 먹는다
  const q=ROOM[place]?.[1]??0;if(q&&d.rev*rev){const w=G(q*d.rev*rev*(pos?(R/Math.max(R,dist))**.55:.7));o.connect(w).connect(send);all.push(w)}
  if(pos){const p=ctx.createPanner();p.panningModel='equalpower';p.distanceModel='inverse';p.refDistance=R;p.rolloffFactor=1;if(p.positionX){p.positionX.value=pos.x;p.positionY.value=pos.y;p.positionZ.value=pos.z}else p.setPosition(pos.x,pos.y,pos.z);o.connect(p).connect(amb?bedB:sfxB);all.push(p);pan=p}else o.connect(amb?bedB:sfxB);
  const rec={n:name,s,v,pan,g:lv_,t:t+when,d:Math.max(.05,(s.buffer.duration-offset)/s.playbackRate.value)};voices++;H.push(rec);if(!amb){const k=.42*cl((d.db+20*Math.log10(lv_)+34)/10);if(k>dip+.03){dip=k;duck(.04)}}   // 큰 소리가 나는 동안 바탕이 4 dB 쯤 비켜 준다
  s.onended=()=>{gone(rec);for(const n of all)n.disconnect();s.onended=null};s.start(when?t+when:0,offset);opt.log?.(rec);return rec};
 // ---------- 이어지는 바탕: 세기가 생기면 켜고, 5초 동안 조용하면 끈다
 const beds={},bed=(key,name,v,pan=0,lp=0,rate=1)=>{let b=beds[key];if(!b){if(v<.0006)return;const e=bank.ask(name);if(!e)return;const s=ctx.createBufferSource(),g=G(0),p=ctx.createStereoPanner(),f=lp?ctx.createBiquadFilter():null;s.buffer=e.b[0];s.loop=true;s.playbackRate.value=rate;if(f){f.type='lowpass';f.Q.value=-3;f.frequency.value=lp;s.connect(f).connect(g)}else s.connect(g);g.connect(p).connect(bedB);s.start(0,Math.random()*e.b[0].duration);b=beds[key]={s,g,p,f,v:0,pan:9,lp,off:0,name}}
  if(Math.abs(v-b.v)>.02*b.v+.0002){b.v=v;set(b.g.gain,v,.09)}if(Math.abs(pan-b.pan)>.012){b.pan=pan;set(b.p.pan,pan,.07)}if(b.f&&Math.abs(lp/b.lp-1)>.04){b.lp=lp;set(b.f.frequency,lp,.1)}
  if(v<.0006){b.off||=now();if(now()-b.off>5){b.s.stop();for(const n of[b.s,b.g,b.p,b.f])n?.disconnect();delete beds[key]}}else b.off=0};
 const rel=(p,q)=>{const e=act.eye,x=p[0]-e.x,y=p[1]-e.y,z=p[2]-e.z,d=Math.hypot(x,y,z)||.01,h=Math.hypot(x,z)||.01,D=act.dir,l=Math.hypot(D.x,D.z)||1;q.d=d;q.pan=cl((-x*D.z+z*D.x)/(h*l))*.85*cl(h/7);return q},q1={},q2={};
 // ---------- 숨: 누르는 동안 필터가 열리며 차오른다
 let br=null,brK=0;const inhale=k=>{brK=k;if(!br){const e=bank.ask('_air');if(!e||ctx.state!=='running'&&!opt.offline)return;const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),h=ctx.createBiquadFilter(),g=G(0),w=G(.3);s.buffer=e.b[0];s.loop=true;f.type='bandpass';h.type='highpass';h.frequency.value=160;f.frequency.value=300;f.Q.value=.9;s.connect(f).connect(h).connect(g).connect(sfxB);g.connect(w).connect(send);s.start(0,Math.random()*3);br={s,f,g,all:[s,f,h,g,w]}}
  const b=br;set(b.f.frequency,300*7.2**k,.04);set(b.f.Q,.9+1.6*k,.05);set(b.g.gain,.16+.95*k**.8,.035);inh=k;duck(.08)};
 // 둘레를 죽인다: 숨을 모으면 바탕이 조금 물러나고, 영혼 나무가 머금으면(hush) 더 작고 먹먹해진다. 놓으면 3초쯤에 걸쳐 돌아온다
 let inh=0,hk=0,hkT=-9,dip=0,dipR=1.1;const duck=tc=>{set(bedB.gain,(1-.56*inh)*(1-.6*hk)*(1-dip),tc);set(dim.detune,-4500*hk,tc)},hush=k=>{if(k>0&&act.charge){hk=k;hkT=now();duck(.12)}else if(hk){hk=0;duck(1.4)}};
 const inhaleEnd=(tc=.018)=>{if(!br)return;const b=br;br=null;const t=now();b.g.gain.cancelScheduledValues(t);set(b.g.gain,0,tc);b.s.stop(t+tc*9);b.s.onended=()=>{for(const n of b.all)n.disconnect()};inh=0;const q=hk;hk=0;duck(q?1.4:.5)};
 const release=k=>{inhaleEnd();if(k<.22){play('breath_out',{gain:.35+k*2,free:true});(lastT.breath_out??=[0,0])[0]=now();return}play('breath_out',{gain:.4,free:true,rate:1.1});play('gust',{gain:.28+.95*k**1.3,rate:1.28-.42*k,free:true});(lastT.gust??=[0,0])[0]=now();if(k>.6)play('gust',{gain:.4*k,rate:.55,when:.05,free:true})};
 // ---------- 음악 대신: 깨어난 것마다 한 겹. 저마다 다른 빠르기로 숨 쉰다
 const LAY=[0,3,5,8,6,10,11,2,13,12],lay=[];let nLay=0,brea=0;const layers=n=>{n=Math.min(n,LAY.length);if(n===nLay)return;nLay=n;for(let i=0;i<LAY.length;i++)level(i,i<n?1:0,i<n?3.5:2)};
 const level=(i,v,tc)=>{let l=lay[i];if(!l){if(!v)return;const f=hz(LAY[i]),g=G(0),a=G(1),lp=ctx.createBiquadFilter(),m=ctx.createOscillator(),md=G(.38),p=ctx.createStereoPanner(),o=[-1,1].map(s=>{const o=ctx.createOscillator();o.setPeriodicWave(wave);o.frequency.value=f;o.detune.value=s*3.2;o.connect(lp);o.start();return o});lp.type='lowpass';lp.frequency.value=Math.min(1400,f*3.2);p.pan.value=[0,-.3,.3,-.5,.5,-.2,.6,-.6,.2,-.4][i];m.frequency.value=1/(4.1+i*.83);m.connect(md).connect(a.gain);m.start();lp.connect(a).connect(g).connect(p).connect(musB);l=lay[i]={g,o,m,all:[...o,m,md,a,lp,g,p]}}
  l.v=v;const t=now();l.g.gain.cancelScheduledValues(t);l.g.gain.setTargetAtTime(v*dB(-47.5-i*.9),t,tc)};
 const wave=ctx.createPeriodicWave(new Float32Array(7),new Float32Array([0,1,.34,.16,.07,.03,.012]));
 const final=()=>{const t=now();play('final',{});for(let i=0;i<LAY.length;i++)level(i,1,2.5);const g=musB.gain;g.cancelScheduledValues(t);g.setTargetAtTime(dB(14),t,1.9);g.setTargetAtTime(1,t+5.5,2.6);brea=t+13};
 // ---------- 바다: sea.js 의 파도 식. 물가의 점마다 파도가 닿는 때를 알아 소리를 맞춘다
 let shore=null;const SWT=6.5,half=h=>{const e=h>>10&31,f=h&1023,s=h&32768?-1:1;return s*(e?2**(e-15)*(1+f/1024):f*2**-24)};
 const seaAt=(x,z)=>{const D=act.U?.seaM?.value?.image;if(!D?.data)return null;const i=Math.round((x-384)/.4),j=Math.round((-z+10)/.4);if(i<0||j<0||i>=D.width||j>=D.height)return null;const k=(j*D.width+i)*4,a=D.data;return[half(a[k]),half(a[k+1]),half(a[k+2]),half(a[k+3])]};
 const swPh=(x,z,m,t)=>(t-m[1])/SWT+.10*Math.sin(x*.031+z*.047)+.055*Math.sin(z*.113-x*.041+1.3),swVar=(x,z,n)=>.9+.2*Math.sin(z*.071+x*.023+n*2.4)+.15*Math.sin(z*.163-x*.05+n*4.1+.7);
 const swash=(x,z,t)=>{const m=seaAt(x,z);if(!m)return null;const f=swPh(x,z,m,t),n=Math.floor(f);let r=-1;for(let i=0;i<3;i++){const k=n-i,R=m[2]*(.25+.85*swVar(x,z,k)),q=Math.min((f-k)/1.35,1)**.72;r=Math.max(r,(R+.14)*4*q*(1-q)-.14)}return[r,m[0]]};
 const findShore=()=>{const o=[];for(let j=30;j<440;j+=20)for(let i=238;i>2;i--){const x=384+i*.4,z=10-j*.4,a=seaAt(x,z),b=seaAt(x-.4,z);if(!a)return null;if(a[0]<=0&&b[0]>0&&a[2]>.05)o.push({x,y:0,z,m:a,n:null})}return o};
 const waves=t=>{shore??=findShore();if(!shore)return;const e=act.eye,on=[];for(const s of shore)s.d=Math.hypot(s.x-e.x,s.z-e.z);shore.sort((a,b)=>a.d-b.d);for(const s of shore){if(on.length>2||s.d>75)break;if(!on.some(o=>Math.hypot(o.x-s.x,o.z-s.z)<14))on.push(s)}
  for(const s of shore){const f=swPh(s.x,s.z,s.m,t)+.35,n=Math.floor(f);if(!on.includes(s)){s.n=null;continue}if(s.n===n)continue;const first=s.n===null;s.n=n;play('_wave',{pos:s,gain:dB(-3)*cl(s.m[2]*swVar(s.x,s.z,n)/.16,.25,1.5),free:true,amb:true,offset:first?(f-n)*SWT:0,ref:10})}};
 // ---------- 드문 소리: 물방울, 새, 갈매기
 let nx={},wheel=null,pad=0,ws=0,acc=0;const v3=(x,y,z)=>({x,y,z}),around=(r0,r1,y0,y1)=>{const a=Math.random()*6.283,r=r0+(r1-r0)*Math.random(),e=act.eye;return v3(e.x+Math.cos(a)*r,e.y+y0+(y1-y0)*Math.random(),e.z+Math.sin(a)*r)};
 const every=(k,a,b,f)=>{const t=now();nx[k]??=t+a*Math.random();if(t>=nx[k]){nx[k]=t+a+(b-a)*Math.random()**1.4;f()}};
 const wnd=act.THREE?new act.THREE.Vector3():v3(0,0,0);wnd.set??=function(x,y,z){this.x=x;this.y=y;this.z=z;return this};const wp=v3(0,0,0);let blow=0;
 const fade=()=>{const s={};for(const k in W)s[k]=Math.sin(W[k]*Math.PI/2);return s},lv=(T,s)=>{let a=0;for(const k in T)a+=s[k]*dB(T[k]);return a};
 function tick(dt,t){const e=act.eye;lis(e,act.dir);const pl=placeOf(act.cur,e);if(pl!==place&&ROOM[pl]){const f=place===null;place=pl;if(f)W[pl]=.001;const keep=new Set([...COMMON,...SETS[pl],'@'+pl]);room(pl);for(const k of['_air','breath_out','gust',STEP[pl],...SETS[pl],...COMMON])bank.ask(k);for(const n of NEXT[pl]){for(const k of SETS[n]){keep.add(k);bank.ask(k)}keep.add('@'+n);bank.ask('@'+n)}bank.keep(keep)}
  for(const k in W)W[k]=cl(W[k]+(k===place?dt/3:-dt/3));
  if(br&&!act.charge)inhaleEnd(.05);if(hk&&now()-hkT>.15)hush(0);
  acc+=dt;if(acc<.05)return;const h=acc;acc=0;const c=now(),s=fade();
  for(let i=rooms.length;i--;)if(rooms[i].end&&c>rooms[i].end){const r=rooms.splice(i,1)[0];send.disconnect(r.c);r.c.disconnect();r.g.disconnect()}
  // 바람: 귀 옆과 앞쪽 세 자리에서 재어 잎과 풀이 같은 바람에 운다
  let w=0;for(let i=0;i<3;i++){wp.x=e.x+act.dir.x*i*4;wp.y=e.y+i*1.2;wp.z=e.z+act.dir.z*i*4;act.windAt?.(wp,wnd);w=Math.max(w,Math.hypot(wnd.x,wnd.y,wnd.z)*(1-.2*i))}blow+=(w-blow)*(1-Math.exp(-h*(w>blow?12:1.6)));
  const calm=.72+.28*Math.sin(t*.31+1.3*Math.sin(t*.13));
  bed('_cave','_cave',lv(BED._cave,s));bed('_deep','_deep',lv(BED._deep,s));bed('_spring','_spring',lv(BED._spring,s));bed('_leaf','_leaf',lv(BED._leaf,s)*(calm+blow*2.6));bed('_wind','_wind',lv(BED._wind,s)*(calm+blow*1.1));
  {const d=Math.max(0,415-e.x);bed('_sea','_sea',lv(BED._sea,s)*(place==='sea'?1:1/(1+Math.max(0,d-30)/28)))}
  // 폭포 두 단: 낮은 울림은 멀리, 물보라 소리는 가까이에서만
  {const op=lv({cave:20*Math.log10(OPEN.cave),terrace:20*Math.log10(OPEN.terrace),gorge:0,cistern:20*Math.log10(OPEN.cistern),forest:20*Math.log10(OPEN.forest),ruins:20*Math.log10(OPEN.ruins),sea:-60},s);let a=0,b=0,pn=0,f=0;for(const p of FALLS){rel(p,q1);const u=9/Math.max(6,q1.d);a+=u*u;b+=(u*Math.exp(-q1.d/75))**2;pn+=q1.pan*u*u;f+=u*u}const on=q1.d>150?0:1,lp=1500+11e3*Math.exp(-q1.d/38);surge*=Math.exp(-h*1.6);bed('fallL','_fallL',(1+.6*surge)*on*op*Math.min(1.05,Math.sqrt(a))*dB(-1.9),pn/f*.6);bed('fallH','_fallH',(1+.6*surge)*on*op*Math.min(1,Math.sqrt(b))*dB(-6.5),pn/f,lp)}
  // 개울: 가장 가까운 물길. 가파른 곳일수록 크다
  {let m=1e9,B=null,sl=0;for(let i=1;i<RIV.length;i++){const a=RIV[i-1],b=RIV[i];if(!a||!b||Math.min(Math.abs(a[0]-e.x),Math.abs(b[0]-e.x))>40)continue;const p=near2(a,b,e.x,e.z),d=Math.hypot(p[0]-e.x,p[1]-e.y,p[2]-e.z);if(d<m){m=d;B=p;sl=(a[1]-b[1])/Math.hypot(a[0]-b[0],a[2]-b[2])}}if(B&&m<34){rel(B,q2);bed('creek','_creek',Math.min(1,2.6/Math.max(2,q2.d))*dB(-6+cl(10*Math.log10(Math.max(sl,1e-4)/.12),-24,3))*(1-cl((m-22)/12)),q2.pan,2500+9e3*Math.exp(-m/16))}else bed('creek','_creek',0,0,4e3);
   rel(MOULIN,q2);bed('moulin','_creek',s.cave>.01&&q2.d<45?s.cave*Math.min(1,3/Math.max(2.4,q2.d))*dB(-7):0,q2.pan,9e3,1.45)}
  // 물레방아: 셰이더가 돌리는 각도에서 물갈퀴가 물을 치는 때를 얻는다
  const a=act.U?.wheel?.value;if(a!=null){const v=wheel===null?0:(a-wheel)/h;wheel=a;ws+=(v-ws)*.3;const n=Math.floor(a*16/6.2832);if(n!==pad){pad=n;if(Math.abs(ws)>.03&&now()-(lastT.wheel_turn?.[0]??-9)>6&&(place==='ruins'||place==='sea')){const p=v3(WHEEL[0],9,WHEEL[2]);play('_paddle',{pos:p,gain:cl(.5+Math.abs(ws)),free:true});if(Math.random()<.3)play('wheel_creak',{pos:v3(...WHEEL),gain:.35,free:true})}}}
  beams(h);if(dip){dip=dip<.02?0:dip*Math.exp(-h*dipR);if(!dip)dipR=1.1;if(!hk&&!inh)duck(.25)}
  if(place==='cave'){every('drip',.7,4.5,()=>play('drop',{pos:around(2.5,13,-1.5,-1),gain:.5+.6*Math.random(),pitch:deg(Math.floor(Math.random()*8)-5,20),free:true}))}
  else if(place==='cistern'){every('drip',1.6,7,()=>play('drop',{pos:around(7,24,-2,-1),gain:.5,pitch:deg(Math.floor(Math.random()*9)-7,20),free:true,rev:2.4,ref:7}))}
  else if(place==='forest'){every('bird',4,15,()=>since('bird_call')>25&&play('bird_call',{amb:true,pos:around(18,46,5,14),gain:.4+.4*Math.random(),pitch:deg(Math.floor(Math.random()*4)-2,25),free:true,rev:3}));if(Math.hypot(LEAK[0]-e.x,LEAK[2]-e.z)<28)every('leak',.12,.55,()=>play('drop',{pos:v3(LEAK[0]+Math.random()-.5,LEAK[1],LEAK[2]),gain:.5,pitch:deg(Math.floor(Math.random()*7)-3,20),free:true}))}
  else if(place==='gorge')every('bird',9,30,()=>since('bird_call')>25&&play('bird_call',{amb:true,pos:around(25,60,8,20),gain:.5,pitch:deg(Math.floor(Math.random()*3)-2,25),free:true,rev:3}));
  else if(place==='sea')every('gull',11,34,()=>since('gull')>25&&play('gull',{amb:true,pos:around(28,70,10,22),gain:.55,free:true}));
  if(place==='sea'||place==='ruins'&&e.x>350)waves(t);
  if(c>brea){if(brea){brea=0;const n=nLay;nLay=-1;layers(n)}else layers(act.wokeCount?.()||0)}}
 // ---------- 큰 순간의 박자
 // 등대 빛줄기: 렌즈가 도는 각도를 읽어, 빛이 걷는 이를 스치는 때(파형의 2초 자리)에 맞춘다. 뒤쪽 빛은 어둡다
 const LP=[441,28.62,-62],PI2=Math.PI*2;let la=null,lw=0,lit=-99;const beams=h=>{const m=act.U?.lmp?.value;if(!m)return;const e=act.eye,a=Math.atan2(m.z,m.x),v=la===null?0:(((a-la+Math.PI)%PI2+PI2)%PI2-Math.PI)/h;la=a;lw+=(v-lw)*.3;if(m.w<.05||lw<.25||place!=='sea'&&place!=='ruins')return;const r=((Math.atan2(e.z-LP[2],e.x-LP[0])-a)%PI2+PI2)%PI2,T=(r%Math.PI)/lw;if(T<2&&T>1.3&&now()-lit>4){lit=now();play('beam',{pos:v3(...LP),gain:r<Math.PI?.9:.5,free:true,offset:2-T})}};
 // 물머리가 달리며 거듭 부르는 water_rush 는 이미 나는 소리의 자리를 옮긴다. 소리가 물을 따라간다
 let runs=[];const rush=p=>{const t=now();runs=runs.filter(r=>t-r.t<1);let b=null,m=6;for(const r of runs){const d=far(r.p,p.pos);if(t-r.t>.3&&d<m&&Math.abs((p.pitch??1)-r.k)<.15){m=d;b=r}}const q=v3(p.pos.x,p.pos.y,p.pos.z);if(b&&m>.3){Object.assign(b,{p:q,t,k:p.pitch??1});const P=b.o.pan;if(P?.positionX)for(const c of'XYZ')set(P['position'+c],q[c.toLowerCase()],.3);if(t-b.born>2.1){const o=play(p.name,{...p,free:true});if(o){b.o=o;b.born=t}}return}const o=play(p.name,p);if(o)runs.push({p:q,t,born:t,o,k:p.pitch??1})};
 // 물문은 .405초마다 걸렸다 풀리며 들린다(ruins.js 의 sin(t*15.5)). 화면 시각으로 미루므로 느려짐도 함께 따른다
 let gate=0,surge=0;const heave=p=>{const P=v3(p.pos.x,p.pos.y,p.pos.z);gate=P;[0,.382,.788,1.193,1.598].forEach((w,i)=>{const f=()=>gate===P&&play('_heave',{pos:P,gain:[1,.7,.75,.8,.6][i],free:true});w?act.after?.(w,f):f()})};
 // 종소리의 파면(초속 26 m)이 지나면 폭포가 한 번 부풀고 벼랑에서 잔돌이 떨어진다
 const bell=({pos:p,s:k})=>{dipR=.35;if(!(k>.3)||place!=='gorge'||!act.after)return;for(const f of FALLS)act.after(Math.hypot(p.x-f[0],p.y-f[1],p.z-f[2])/26,()=>{surge=Math.max(surge,k)});for(let i=0,n=Math.round(4*k);i<n;i++){const q=around(5,15,-1.5,1);act.after(far(p,q)/26+.45+.55*i+.3*Math.random(),()=>play('_pebble',{pos:q,gain:(.9-.15*i)*k,free:true}))}};
 // 모듈이 부르는 소리는 모두 이리로 온다. 뜻이 다르게 쓰인 것을 받아 준다
 let wokeP=null;const sfx=q=>{const n=q.name;heard(q);if(n==='breath_in'&&br)return;if(n==='beam'&&act.U?.lmp)return;
  // 모듈은 세기를 '얼마나 세게'로 적는다. 귀에는 10 dB 이 절반이라 작은 값이 뜻보다 훨씬 작게 들리므로 작은 쪽을 올려 준다
  const p={...q,gain:Math.max(0,q.gain??1)**.7};
  // 영혼 나무가 깨는 동안 미뤄 부르는 소리는 자리가 이미 다른 값으로 바뀌어 엉뚱한 곳(원점 둘레)을 가리킨다. 깨운 자리로 되돌린다
  if(n==='spirit_wake')wokeP=p.pos&&v3(p.pos.x,p.pos.y,p.pos.z);else if(wokeP&&p.pos&&since('spirit_wake')<4&&far(p.pos,act.eye)>90&&far(wokeP,act.eye)<60)p.pos=wokeP;
  if(n.endsWith('_step')&&n!=='water_step'&&p.pitch==null&&p.pos&&Math.hypot(p.pos.x-act.pos.x,p.pos.z-act.pos.z)<1.2&&p.gain>.3)p.gain=Math.max(p.gain,.9);   // 제 발소리의 크기는 어느 모듈이 부르든 같다
  if(n==='gust'&&br)p.gain*=.35;   // 들이쉬는 동안 등 뒤에서 이는 바람은 들숨보다 작다
  if(n==='water_rush'&&p.pos)return rush(p);if(n==='water_gate'&&p.pos)heave(p);if(n==='stone_thud'&&gate&&p.pos&&far(gate,p.pos)<4)gate=0;
  if(n==='stone_grind'&&p.pos){if(gate&&far(gate,p.pos)<4)return;if(since('lighthouse_wake')<5&&Math.hypot(p.pos.x-LP[0],p.pos.z-LP[2])<4)return play('_ratchet',{pos:p.pos,gain:1.5*p.gain})}
  if((n==='leaves'||n==='ice_ring')&&p.gain>=.75&&since('spirit_wake')>.5&&since('spirit_wake')<2)play('_heart',{pos:p.pos,gain:.9});
  play(n,p)};
 // ---------- 발밑: 구역과 자리로 짐작한다
 let stepAt=-9;const heard=p=>{if(p.name.endsWith('_step')&&p.pitch==null&&(p.gain??1)>=.3&&p.pos&&Math.hypot(p.pos.x-act.pos.x,p.pos.z-act.pos.z)<1.2)stepAt=now()};
 function step({pos:p,foot,run}){if(!ROOM[place]||now()-stepAt<.05)return;const r=act.dir,side=foot?.16:-.16,q=v3(p.x-r.z*side,p.y,p.z+r.x*side),g=run?1.15:.8,wet=a=>play('water_step',{pos:q,gain:a*g});let n='stone_step',x=p.x,z=p.z;
  if(place==='cave')n=x<48?'ice_step':n;else if(place==='terrace'){if(Math.random()<.35)wet(.22)}else if(place==='gorge'){if(Math.hypot(x-176,z+75)<13&&p.y<32)wet(.3)}else if(place==='cistern'){if(p.y<17.96)n='water_step';else if(Math.random()<.3)wet(.16)}
  else if(place==='forest'){const h=near2(HOL[0],HOL[1],x,z);n=Math.hypot(h[0]-x,h[2]-z)<1.3?'wood_step':'grass_step';if(Math.hypot(LEAK[0]-x,LEAK[2]-z)<2)wet(.4)}
  else if(place==='sea'&&p.y<3&&Math.hypot(x-419.2,z+89.5)>5){n='sand_step';const s=swash(x,z,act.t);if(s&&s[0]>s[1]||p.y<1.03){n='water_step'}}
  play(n,{pos:q,gain:g});return n}
 return{mix,play,sfx,bell,hush,tick,step,heard,inhale,inhaleEnd,release,final,layers,out,set,swash,seaAt,get place(){return place},get voices(){return voices},get beds(){return beds},get rooms(){return rooms},get shore(){return shore},get layersOn(){return nLay},get busy(){return br}}}

// ==================== 연결
export default function(act){const KEY='glacier-to-sea.sound',bar=document.getElementById('bar');let on=true,ctx=null,E=null,pre=null;try{on=localStorage.getItem(KEY)!=='0'}catch(e){}
 const bank=makeBank(),b=document.createElement('button');b.id='snd';b.type='button';b.textContent='Sound';b.setAttribute('aria-pressed',on);document.querySelector('#more .row')?.insertBefore(b,document.getElementById('full'));
 // 단추가 하나 늘어 좁은 화면에서 줄이 늘어난다. 숨 단추가 단추 줄을 덮지 않게 그 위로 올린다
 const br=document.getElementById('breath');if(bar&&br){const fit=()=>{br.style.bottom=bar.getBoundingClientRect().top>innerHeight/2?Math.max(74,bar.offsetHeight+26)+'px':''};new ResizeObserver(fit).observe(bar);addEventListener('resize',fit)}
 const live=()=>on&&!document.hidden;
 // 브라우저는 손짓이 있어야 소리를 허락한다. 첫 손짓에서 시작하고, 막히면 다음 손짓에서 다시 해 본다
 const start=()=>{if(act.shot||!live())return;if(!ctx){try{ctx=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive',sampleRate:SR});E=makeEngine(ctx,bank,act,{quiet:true});E.set(E.out.gain,1,.5)}catch(e){console.warn('소리를 켤 수 없습니다: '+e.message);on=false;b.setAttribute('aria-pressed',false);return}}if(ctx.state!=='running')ctx.resume().catch(()=>{})};
 for(const n of['pointerdown','pointerup','keydown','touchend'])addEventListener(n,start,{capture:true,passive:true});
 let zz=0;const rest=()=>{clearTimeout(zz);if(!ctx)return;if(live()){start();E.set(E.out.gain,1,.12)}else{E.inhaleEnd();E.set(E.out.gain,0,.04);zz=setTimeout(()=>{if(!live())ctx.suspend().catch(()=>{})},document.hidden?60:260)}};
 b.onclick=()=>{on=!on;b.setAttribute('aria-pressed',on);try{localStorage.setItem(KEY,on?'1':'0')}catch(e){}on&&start();rest()};document.addEventListener('visibilitychange',rest);
 const ok=()=>E&&on&&ctx.state==='running';
 act.on('sfx',p=>{if(!ok())return;E.sfx(p)});act.on('hush',({k})=>ok()&&E.hush(k));act.on('bell',e=>ok()&&e?.pos&&E.bell(e));
 act.on('charge',({k})=>ok()&&E.inhale(k));act.on('release',({k})=>ok()&&E.release(k));act.on('wake',({quick})=>{if(ok()&&!quick)E.inhaleEnd(.05)});act.on('step',e=>ok()&&E.step(e));act.on('final',()=>ok()&&E.final());
 window.__snd={bank,get E(){return E},get ctx(){return ctx}};
 return{tick(dt,t){if(ok())E.tick(dt,t);else if(on&&!pre&&!act.shot&&window.ready){pre=setTimeout(()=>{const p=placeOf(act.cur,act.eye);for(const k of['_air','breath_out','gust',STEP[p],...SETS[p]])bank.ask(k)},1200)}}}}
