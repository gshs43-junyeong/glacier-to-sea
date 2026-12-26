"""real.js 와 post.js 에 권하는 고침을 넣는다: python3 sea_patch.py <site 폴더>.  글자가 그대로 있을 때만 바꾸고, 없거나 이미 바꾼 것은 알려 준다."""
import sys,os
D=sys.argv[1]
L=[('real.js','물가 젖음: 조각 읽기',"import {SKY,AIR} from './mats.js';","import {SKY,AIR} from './mats.js';\nimport {SWASH} from './sea.js';"),
('real.js','물가 젖음: 셰이더에 넣기',"fragmentShader:COM+TRI+`centroid varying vec3 P,N,I;","fragmentShader:COM+TRI+(RU?SWASH:'')+`centroid varying vec3 P,N,I;"),
('real.js','물가 젖음: wet 에 더하기',"float wet=k.x,moss=k.y,sand=0.;","float wet=k.x,moss=k.y,sand=0.;\n#ifdef RU\n if(P.x>384.&&P.y<1.6){vec2 q=swash(P.xz,time);wet=max(wet,smoothstep(-.04,.06,q.y-P.y));}   // 물이 쓸고 간 모래\n#endif\n"),
('real.js','모래 물결의 점무늬',"(texture2D(wn,P.xz*.045).xy-.5)*3.2+(texture2D(wn,P.xz*.21).xy-.5)*.5","(textureLod(wn,P.xz*.045,6.).xy-.5)*2.+(textureLod(wn,P.xz*.21,5.).xy-.5)*.4"),
('real.js','하구에서 냇물 지우기',"gl_FragColor=vec4(max(air(c,P),0.),al);}`;","${RU&&!tide?'al*=smoothstep(20.,11.,dot(P.xz-vec2(410.,-78.),vec2(.61,-.79)));':''}gl_FragColor=vec4(max(air(c,P),0.),al);}`;"),
('post.js','해 둘레 네모난 자국',"smoothstep(1.15,1.16,l)","smoothstep(.95,2.4,l)")]
for f,n,a,b in L:
    p=os.path.join(D,f);s=open(p).read()
    if b in s: print('이미 됨',n);continue
    if s.count(a)!=1: print('못 넣음',n,s.count(a));continue
    open(p,'w').write(s.replace(a,b));print('넣음',n)
