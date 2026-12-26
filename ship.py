#!/usr/bin/env python3
"""내보내기. 바깥 꾸러미 없이 파이썬 3.8 이상이면 돈다.
  python3 ship.py                      site/ -> dist/ (어느 하위 경로에 올려도 도는 사이트)
  python3 ship.py 원본폴더 --out dist --url https://주소/경로/      미리보기 그림 태그에 쓸 온전한 주소
  python3 ship.py --zip release        내려받기 두 가지: glacier-to-sea-one-file.zip, glacier-to-sea-folder.zip
  python3 ship.py --repo 폴더          저장소에 올릴 나무를 새 폴더에 모은다
three.js 는 vendor/three 에서 읽는다. 거기 없는 파일은 --three 자리(npm 꾸러미 three@0.170.0 을 푼 폴더)에서 찾아 vendor/three 에 넣는다."""
import argparse,base64,hashlib,json,os,re,shutil,sys,zipfile,where
HERE=os.path.dirname(os.path.abspath(__file__));J=os.path.join
ap=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('src',nargs='?',default=J(HERE,'site'));ap.add_argument('--out',default=J(HERE,'dist'));ap.add_argument('--url',default='')
ap.add_argument('--data',default=where.SRC+'site',help='원본 폴더에 없는 그림 자료를 대신 읽을 곳(WORLD_SRC 로도 정한다)');ap.add_argument('--three',default=where.SLICE+'vendor/package');ap.add_argument('--zip');ap.add_argument('--repo')
A=ap.parse_args();VEN=J(HERE,'vendor','three');bad=[]
MIME={'.webp':'image/webp','.png':'image/png','.json':'application/json','.js':'text/javascript'}
JUNK=re.compile(r'(^|/)(\.(?!github)|__pycache__)|\.(log|pyc|tmp|bak|orig|blend\d*)$|~$|^private\.txt$')   # 저장소에 넣지 않는 것
SKIP=re.compile(r'(^|/)(\.|treetest\.)|\.(md|py|log|txt)$|~$')   # 시험용과 숨은 파일
rd=lambda p:open(p,'rb').read()
def three(rel):
    p=J(VEN,rel)
    if not os.path.exists(p):
        q=J(A.three,rel)
        if not os.path.exists(q): sys.exit(f'three.js 파일이 없습니다: {rel}')
        os.makedirs(os.path.dirname(p),exist_ok=True);shutil.copyfile(q,p);print('vendor/three 에 넣음:',rel)
    return rd(p)
# 1. 원본 모으기. 그림 자료는 작업 사본에 없을 수 있어 --data 에서 채운다
F={}
for root in [A.src]+([A.data] if os.path.isdir(A.data) else []):
    for d,_,fs in os.walk(root):
        for f in fs:
            r=os.path.relpath(J(d,f),root).replace(os.sep,'/')
            if SKIP.search(r) or r in F or root!=A.src and not re.search(r'\.(png|webp)$',r): continue
            F[r]=rd(J(d,f))
if 'index.html' not in F: sys.exit(f'index.html 이 없습니다: {A.src}')
W=json.loads(F['world.json']);need={x for k,z in W['zones'].items() for x in [f'z_{k}.png',*([f'p_{k}.png'] if z['proxy'] else []),*z['lm']]}
code='\n'.join(F[k].decode() for k in F if k.endswith(('.js','.html')))
need|=set(re.findall(r"['\"`]([\w/-]+\.(?:webp|png|json))['\"`]",code));need|={k for k in F if k.endswith(('.png','.webp')) and '/' not in k and re.search(r'[\'"`]'+re.escape(os.path.splitext(k)[0])+r'[\'"`]',code)}   # 이름만 적고 .webp 를 붙이는 곳
bad+=[f'쓰는 파일이 없음: {x}' for x in sorted(need) if x not in F]
ACT=re.search(r'LIST\s*=\s*\[([^\]]*)\]',F.get('act/index.js',b'').decode())   # 이름을 이어 붙여 부르는 상호작용 모듈은 목록에서 읽어 확인한다
bad+=[f'목록에 있는 모듈이 없음: act/{m}.js' for m in(re.findall(r"['\"](\w+)['\"]",ACT[1]) if ACT else['(index.js 의 LIST 를 읽지 못함)']) if f'act/{m}.js' not in F]
# 2. three.js 가운데 실제로 쓰는 것만. import 를 따라간다
IMP=re.compile(r"""((?:\bfrom|\bimport)\s*\(?\s*)(['"])([^'"\n]+)\2""");V={}
def norm(base,s): return os.path.normpath(J(os.path.dirname(base),s)).replace(os.sep,'/')
def follow(name,src):
    for _,_,s in IMP.findall(src):
        if s=='three': t='build/three.module.min.js'
        elif s.startswith('three/addons/'): t='examples/jsm/'+s[13:]
        elif s.startswith('.') and name in V: t=norm(name,s)
        elif s.startswith('.'):
            if norm(name,s) not in F: bad.append(f'{name}: 없는 모듈 {s}')
            continue
        else: bad.append(f'{name}: 알 수 없는 import {s}');continue
        if t not in V:
            V[t]=three(t)
            if not t.startswith('build/'): follow(t,V[t].decode())   # 줄인 three 본체는 혼자 완결된다
def strip(s): return re.sub(r'/\*.*?\*/|^\s*//[^\n]*','',s,flags=re.S|re.M)
for k in list(F):
    if k.endswith('.js'):
        s=strip(F[k].decode());follow(k,s)
        for m in re.findall(r"""(?:fetch|import|loadAsync|load|href\s*=|src\s*=|url)\s*\(?\s*['"`](/[^/'"`][^'"`]*|https?://[^'"`]+)""",s): bad.append(f'{k}: 절대 경로 {m}')
follow('index.html','import "three"');LIC=three('LICENSE')
# 3. index.html 고치기
html=F.pop('index.html').decode();html=re.sub(r'<meta name="[\w-]+:search"[^>]*>\n?','',html);RUN='<script type="module" src="main.js"></script>';MAP=re.compile(r'<script type="importmap">.*?</script>',re.S)
if html.count(RUN)!=1 or len(MAP.findall(html))!=1: sys.exit('index.html 의 importmap 이나 main.js 줄이 바뀌었습니다')
plain=html
out={k:v for k,v in F.items()};out['LICENSE-three.js.txt']=LIC;out['LICENSE-font.txt']=rd(J(A.src,'font/OFL.txt'))
for k,v in V.items(): out['vendor/three/'+k]=v
page=MAP.sub(lambda _:'<script type="importmap">{"imports":{"three":"./vendor/three/build/three.module.min.js","three/addons/":"./vendor/three/examples/jsm/"}}</script>',html)
page=page.replace(RUN,'<script type="module">\n'+rd(J(HERE,'ship/boot.js')).decode()+'</script>')
u=A.url.rstrip('/')+'/' if A.url else ''
if u: page=page.replace('content="og.jpg"',f'content="{u}og.jpg"').replace('<meta property="og:type"',f'<meta property="og:url" content="{u}"><link rel="canonical" href="{u}"><meta property="og:type"')
out['index.html']=page.encode();out['.nojekyll']=b''
for m in re.findall(r"""(?:src|href)="(/[^"]*|https?://[^"]*)\"""",page):
    if m!=u: bad.append(f'index.html: 절대 경로 {m}')
H=lambda b:hashlib.sha256(b).hexdigest()[:12]
FH={k:H(v) for k,v in sorted(out.items()) if k!='.nojekyll' and not k.startswith('LICENSE') and k!='og.jpg'};VER=H(json.dumps(FH).encode()+rd(J(HERE,'ship/sw.js')))
out['index.html']=out['index.html'].replace(b'@VER@',VER.encode())   # 첫 문서도 제 판을 알아야 일꾼과 짝이 맞는지 견준다. 지문은 채우기 전의 글로 낸다
out['sw.js']=rd(J(HERE,'ship/sw.js')).decode().replace('@VER@',VER).replace('@FILES@',json.dumps(FH,separators=(',',':'))).encode()
def tree(dst,files):
    if os.path.exists(dst):
        a=os.path.realpath(dst);b=os.path.realpath(A.src)
        if a==b or a.startswith(b+os.sep) or b.startswith(a+os.sep): sys.exit(f'{dst} 는 원본 폴더와 겹쳐 쓰지 않습니다')
        if os.listdir(dst) and not os.path.exists(J(dst,'.nojekyll')): sys.exit(f'{dst} 는 이 도구가 만든 폴더가 아니어서 지우지 않았습니다')   # 만든 폴더에는 늘 .nojekyll 이 있다
        shutil.rmtree(dst)
    for k,v in files.items(): p=J(dst,k);os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'wb').write(v)
tree(A.out,out)
tot=sum(map(len,out.values()));big=[k for k,v in out.items() if len(v)>100e6];top=sorted(out,key=lambda k:-len(out[k]))[:5]
print(f'{A.out}: 파일 {len(out)}개, 합 {tot/1e6:.1f} MB, 판 {VER}');print('three.js',len(V),'개',round(sum(map(len,V.values()))/1e3),'KB');print('큰 파일:',', '.join(f'{k} {len(out[k])/1e6:.1f} MB' for k in top));print('100 MB 넘는 파일:',big or '없음')
bad+=[f'100 MB 를 넘어 GitHub 에 올릴 수 없음: {k}' for k in big]
idle=[k for k in F if re.search(r'\.(png|webp)$',k) and k not in need and not k.startswith('icon/')]
if idle: print('코드에서 이름을 찾지 못한 그림(확인 필요):',', '.join(idle))
# 4. 한 파일판: 모든 것을 HTML 하나에 넣어 file:// 에서 바로 연다
def one():
    b64=lambda b:base64.b64encode(b).decode();im={}
    def spec(base,s):
        if s=='three' or s.startswith('three/addons/'): return s
        return ('three/addons/'+norm(base,s)[13:]) if base in V else '@/'+norm(base,s)
    def mod(base,src):   # 상대 import 를 importmap 에 적을 이름으로 바꾼다. import(`./${n}.js`) 꼴도 함께
        if base.startswith('build/'): return 'data:text/javascript;base64,'+b64(src.encode())
        src=IMP.sub(lambda m:m[1]+m[2]+(spec(base,m[3]) if m[3].startswith('.') else m[3])+m[2],src)
        d=os.path.dirname(base);src=re.sub(r'\bimport\(`\./',lambda m:'import(`@/'+(d+'/' if d else ''),src)
        if re.search(r'import\.meta|import\(\s*(?![\'"`])',strip(src)): bad.append(f'한 파일판에서 풀 수 없는 import: {base}')
        return 'data:text/javascript;base64,'+b64(src.encode())
    for k,v in V.items(): im['three' if k.startswith('build/') else 'three/addons/'+k[13:]]=mod(k,v.decode())
    for k,v in F.items():
        if k.endswith('.js'): im['@/'+k]=mod(k,v.decode())
    data=[k for k in F if k in need or k.endswith('.json')]
    h=re.sub(r'<link rel="(?:manifest|apple-touch-icon)"[^>]*>|<meta property="og:[^>]*>|<meta name="twitter:[^>]*>','',plain)
    h=h.replace('url(font/batang.woff2)','url(data:font/woff2;base64,'+b64(F['font/batang.woff2'])+')')   # 글꼴의 라이선스는 글꼴 안(name 표)에도 적혀 있다
    h=MAP.sub(lambda _:'<!-- three.js 0.170.0\n'+LIC.decode()+'-->\n<script type="importmap">'+json.dumps({'imports':im},separators=(',',':'))+'</script>',h);a,b=h.split(RUN)
    go="<script type=\"module\">\nimport * as THREE from 'three';THREE.DefaultLoadingManager.setURLModifier(__url);await import('@/main.js');\n</script>"
    return ''.join([a,'<script>\n',rd(J(HERE,'ship/one.js')).decode().replace('@N@',str(len(data))),'</script>\n',*(f'<script type="text/plain" data-f="{k}">{b64(F[k])}</script><script>__take({json.dumps(MIME[os.path.splitext(k)[1]])})</script>\n' for k in data),go,b]).encode()
def pack(path,items):
    os.makedirs(os.path.dirname(path) or '.',exist_ok=True)
    with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for n,b,x in items:
            i=zipfile.ZipInfo(n,(2026,1,1,0,0,0));i.create_system=3;i.external_attr=(0o100755 if x else 0o100644)<<16;i.compress_type=zipfile.ZIP_STORED if n.endswith(('.png','.webp','.jpg')) else zipfile.ZIP_DEFLATED;z.writestr(i,b)
    print(path,round(os.path.getsize(path)/1e6,1),'MB')
if A.zip:
    S=lambda n:rd(J(HERE,'ship',n));crlf=lambda b:b.replace(b'\r\n',b'\n').replace(b'\n',b'\r\n');txt=lambda n:b'\xef\xbb\xbf'+crlf(S(n));h=one();print(f'한 파일판 HTML {len(h)/1e6:.1f} MB')
    pack(J(A.zip,'glacier-to-sea-one-file.zip'),[('glacier-to-sea/glacier-to-sea.html',h,0),('glacier-to-sea/README.txt',txt('read-one.txt'),0)])
    R='glacier-to-sea-folder/';pack(J(A.zip,'glacier-to-sea-folder.zip'),[(R+'Start.command',S('start.command'),1),(R+'Start.bat',crlf(S('start.bat')),0),(R+'README.txt',txt('read-folder.txt'),0),
        *((R+'server/'+f,crlf(S('server/'+f)) if f.endswith('.ps1') else S('server/'+f),0) for f in sorted(os.listdir(J(HERE,'ship/server')))),*((R+'site/'+k,v,0) for k,v in out.items() if k not in('sw.js','.nojekyll'))])
# 5. 저장소에 올릴 나무. 작업 기록(STATE.md), 기획서 만드는 스크립트, 중간 결과물은 넣지 않는다
if A.repo:
    if os.path.exists(A.repo) and os.listdir(A.repo): sys.exit(f'{A.repo} 는 빈 폴더여야 합니다')
    def cp(a,b): b=J(A.repo,b);os.makedirs(os.path.dirname(b),exist_ok=True);shutil.copy2(a,b)
    for f in sorted(os.listdir(HERE)):
        if re.search(r'\.(py|js|mjs|sh)$|^(README(\.ko)?|design)\.md$',f) and f not in('build_plan.py','figs.py','sheet.py','t_g.py'): cp(J(HERE,f),f)
    for top in('ship','vendor','docs','.github'):
        for d,_,fs in os.walk(J(HERE,top)):
            for f in fs:
                if not JUNK.search(f) and '__pycache__' not in d: cp(J(d,f),os.path.relpath(J(d,f),HERE))
    cp(J(HERE,'ship/gitignore'),'.gitignore')
    cp(J(HERE,'ship/pages_index.html'),'index.html');open(J(A.repo,'.nojekyll'),'w').close()   # Pages 를 가지에서 바로 올리게 두어도 첫 주소에서 게임이 열리게 한다
    for f in('scene.py','tex.py','pack.py'): cp(J(HERE,'slice',f),'slice/'+f)   # 저수조의 원본을 만드는 스크립트. 없으면 넘어가지 않고 멈춘다
    for root in(A.data,A.src):   # 원본 쪽이 이긴다
        for d,_,fs in os.walk(root):
            for f in fs:
                r=os.path.relpath(J(d,f),root)
                if JUNK.search(r.replace(os.sep,'/')): continue
                if root==A.src or re.search(r'\.(png|webp)$',f) and r.replace(os.sep,'/') in F: cp(J(d,f),J('site',r))
    n=[(J(d,f)) for d,_,fs in os.walk(A.repo) for f in fs]
    # 만든 이의 기계에만 있는 경로와 드러나면 안 되는 말. 규칙은 ship/private.txt 에 있고 그 파일은 저장소에 넣지 않는다
    rule=[x.split(' => ') for x in rd(J(HERE,'ship/private.txt')).decode().splitlines() if x and x[0]!='#'] if os.path.exists(J(HERE,'ship/private.txt')) else []
    if not rule: print('ship/private.txt 가 없어 드러나면 안 되는 말을 살피지 못했습니다')
    mail=re.compile(rb'[\w.+-]+@(?!v?\d)[\w-]+\.(?:com|net|org|kr|io|dev)\b')
    for p in n:
        if '/vendor/' in p: continue
        t=rd(p);pic=p.endswith(('.png','.webp','.jpg'))
        if not pic:
            for x in rule:
                if len(x)>1: t=re.sub(x[0].encode(),x[1].encode(),t)
            if t!=rd(p): m=os.stat(p).st_mode;open(p,'wb').write(t);os.chmod(p,m)
        for x in [re.compile(x[0].encode(),re.I) for x in rule if len(x)==1]+([] if pic else [mail]):
            for m in x.finditer(t): bad.append(f'{p}: 올리기 전에 확인할 글자 {m[0].decode(errors="replace")}')
    print(A.repo,len(n),'개',round(sum(map(os.path.getsize,n))/1e6,1),'MB')
for b in dict.fromkeys(bad): print('문제:',b)
sys.exit(1 if bad else 0)
