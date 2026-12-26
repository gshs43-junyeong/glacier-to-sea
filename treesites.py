"""blocks.py 가 정한 숲 나무 자리를 가로채 나무 종류와 크기를 붙여 site/treesites.json 으로 남긴다(three 좌표 [종류,x,y,z,크기,돌림,하늘빛 r,g,b]).
하늘빛은 이웃 나무가 가리는 정도로 어림한다. 숲을 구울 때는 bake.py 의 probe 값으로 바꾸면 된다."""
import bpy,json,math,sys,types,where,numpy as np
import blocks
from layout import *
from scipy.spatial import cKDTree
class Stop(Exception): pass
L=[];_t=blocks.tree
def tree(c,h,seed): L.append((*c,h));return _t(c,h,seed)
def pr(*a):
    if a and a[0]=='나무': raise Stop
blocks.tree=tree;blocks.print=pr;
class Dummy(types.ModuleType):
    def __getattr__(s,k): return lambda *a,**q:None
sys.modules['gorge']=blocks.gorge=Dummy('gorge')   # 협곡 모델은 만들지 않는다
Z={'ice':[p for p in main if 60<=p[0]<=107],'gorge':[p for p in main if 107<=p[0]<=200],'cistern':[],'forest':[p for p in forest if p[0]>=196],'ruins':[p for p in main if p[0]>=299]}   # build_ground.py 와 같다
try: blocks.build(Z)
except Stop: pass
P=np.array(L);N=len(P);g=np.random.default_rng(12);W=dict(fir=5,fir2=4,hemlock=6,cedar=5,spruce=4,maple=5,alder=5,oak=3,young=4,young2=4,vine=4,snag=1.6);n=list(W);w=np.array(list(W.values()));w=w/w.sum();TR_=cKDTree(P[:,:2]);d=TR_.query(P[:,:2],k=9)[0]
WY=cKDTree(np.array(curve(forest,.5))[:,:2]);dw=WY.query(P[:,:2])[0];big=np.isin(n,('maple','oak','fir','cedar'));small=np.isin(n,('young','young2','vine'));D2=np.hypot(P[:,None,0]-P[None,:,0],P[:,None,1]-P[None,:,1]);np.fill_diagonal(D2,99)
# 종 고르기: 자리에 어울리는 정도에서 같은 종이 가까울 때의 벌점을 뺀 값을 되풀이해 좋게 한다
fit=np.log(w)[None]+np.where((d[:,1:2]<3.8)&big,-1.1,0)+np.where((d[:,1:2]<3.8)&small,.7,0)+np.where((dw[:,None]<3.4)&big,-.6,0);HT=np.array([dict(fir=24.5,fir2=19.5,hemlock=21.5,cedar=22.5,spruce=27.5,maple=16,alder=15,oak=13.4,young=6.8,young2=9.9,vine=5.9,snag=12.5)[k] for k in n]);GH=np.array([glade_h(*p[:2]) for p in P]);fit=fit-40*(HT[None]*.86>GH[:,None]+1);print('빈터 통로의 나무',int((GH<99).sum()),file=sys.stderr);R_=np.exp(-(D2/9.)**2)*7.+(D2<25)*.12;S_=g.integers(len(n),size=N)
for t in range(60):
    for i in g.permutation(N):
        c=np.bincount(S_,R_[i],len(n))-R_[i,i]*(np.arange(len(n))==S_[i]);cnt=np.bincount(S_,minlength=len(n))-(np.arange(len(n))==S_[i]);S_[i]=(fit[i]-c-1.2*np.log((cnt+1)/(N*w+1))).argmax()
# 형태 번호(좌우 뒤집기 2 x 비틀림 5): 같은 종은 25 m 안에서 같은 번호를 쓰지 않는다
Q=np.full(N,-1)
for i in g.permutation(N):
    near=(S_==S_[i])&(D2[i]<25.5)&(Q>=0);use=np.bincount(Q[near],minlength=10);far=np.array([min(D2[i][(S_==S_[i])&(Q==q)].min(initial=99),99) for q in range(10)]);Q[i]=int(np.argmax(far-use*1000+g.uniform(0,3,10)))
same=np.where((S_[:,None]==S_[None]),D2,99);form=np.where(Q[:,None]==Q[None],same,99);print('같은 종 가장 가까운 거리',same.min().round(1),'중앙값',np.median(same.min(1)).round(1),'같은 형태 가장 가까운 거리',form.min().round(1),file=sys.stderr)
o=[]
for i,(x,y,z,h) in enumerate(P):
    q=n[S_[i]];s=g.uniform(.75,1.25) if small[S_[i]] else (.70+.38*(h-5.6)/8.9)*g.uniform(.92,1.08);s=min(s,max(.55,(GH[i]+2)/HT[S_[i]]));sky=.80+.45*min(1,(d[i,1:7].mean()-3)/5);o.append([q,*[round(float(t),2) for t in(x,z-.08,-y)],round(float(s),3),round(float(g.uniform(.01,6.27)+2*math.pi*Q[i]),3),*[round(float(t*sky),3) for t in(.46,.57,.80)]])
from spirit_tree import dropped;o=[t for t in o if not dropped(t[1],-t[3])]   # 영혼 나무와 겹치는 나무를 뺀다
json.dump(o,open(where.OUT+'treesites.json','w'),separators=(',',':'));print('나무',len(o),{k:int((S_==j).sum()) for j,k in enumerate(n)})
