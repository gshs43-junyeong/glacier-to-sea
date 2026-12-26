"""자리 찾기. 만드는 스크립트가 함께 쓴다(자바스크립트 쪽은 where.js). 모두 이 파일이 놓인 폴더를 기준으로 하고, 다른 곳에 두었으면 환경 변수로 알린다.
  WORLD_SRC  이 폴더에 없는 그림 자료(site/*.png, *.webp)를 대신 읽을 세계 폴더. git worktree 에서는 본디 폴더를 저절로 쓴다
  SLICE_SRC  저수조의 원본을 만든 폴더(site/scene.json 이 있는 곳). 없으면 slice/ 와 이웃 폴더 ../slice 에서 찾는다
  WORLD_TMP  다시 만들 수 있는 중간 자료를 둘 곳. 없으면 out/tmp/
  OUT        만든 꾸러미와 그림을 적을 곳. 없으면 site/"""
import os
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
def _main():   # worktree 의 .git 은 폴더가 아니라 'gitdir: 본디폴더/.git/worktrees/이름' 이 적힌 파일이다
    p=HERE+'.git'
    if os.path.isfile(p):
        g=os.path.join(HERE,open(p,encoding='utf8').read().split(':',1)[1].strip()).replace(os.sep,'/')
        if '/.git/worktrees/' in g: return g.split('/.git/worktrees/')[0]+'/'
    return HERE
_dir=lambda p:os.path.join(os.path.abspath(p),'')
SRC=_dir(os.environ['WORLD_SRC']) if os.environ.get('WORLD_SRC') else _main()
SITE=HERE+'site/'
OUT=_dir(os.environ['OUT']) if os.environ.get('OUT') else SITE
_S=[_dir(p) for p in([os.environ['SLICE_SRC']] if os.environ.get('SLICE_SRC') else [HERE+'slice',HERE+'../slice',SRC+'../slice'])]
SLICE=next((d for d in _S if os.path.exists(d+'site/scene.json')),_S[0])
def tmp():
    d=_dir(os.environ.get('WORLD_TMP') or HERE+'out/tmp');os.makedirs(d,exist_ok=True);return d
def asset(n,*first):   # site/ 의 파일. 이 폴더에 없으면 WORLD_SRC 에서 찾는다
    for d in(*first,SITE,SRC+'site/'):
        if os.path.exists(d+n): return d+n
    raise SystemExit(f'site/{n} 이 없습니다. 그림 자료가 다른 폴더에 있으면 WORLD_SRC=세계폴더 로 알려 주세요.')
