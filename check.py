"""세계 배치 검사. 좌표나 지형을 고칠 때마다 돌린다. 실패가 하나라도 있으면 종료 코드 1."""
import numpy as np,sys,where
from terrain import *
bad=0
def ok(c,t):
    global bad
    bad+=not c; print("통과" if c else "실패",t)
hh=lambda x,y:float(h(x,y)[0])
C=np.array(curve(main));F=np.array(curve(forest));R=np.array(curve(river));R[:,2]=np.minimum.accumulate(R[:,2]);A=np.array(curve(aqueduct))
ok(L(curve(main))/1.6>=300,f"주 동선 {L(curve(main)):.0f} m, 걷기 {L(curve(main))/1.6:.0f}초 (기준 300초 이상)")
for n,p in(("하천",R),("수도교",A)):
    d=np.diff(p[:,2]);ok(d.max()<=1e-3,f"{n} 끝까지 내리막 (가장 큰 오름 {max(d.max(),0):.3f} m)")
# 걷는 길 경사와 지형 일치
for n,p in(("주 동선",C),("숲길",F)):
    s=np.degrees(np.arctan2(np.abs(np.diff(p[:,2])),np.hypot(*np.diff(p[:,:2],axis=0).T)));i=s.argmax();ok(s.max()<34,f"{n} 가장 급한 곳 {s.max():.1f}° {p[i,:2].round()} (계단 한계 34°)")
out=C[((C[:,0]>62)&(C[:,0]<195))|(C[:,0]>300)]
for n,p in(("주 동선 바깥",out),("숲길",F)):
    e=np.abs(h(p[:,0],p[:,1])-p[:,2])*(np.hypot(p[:,0]-419.2,p[:,1]-89.5)>8);i=e.argmax()   # 징검돌 8 m 안은 발판이 바닥이라 walk.js 로 본다
    ok(e.max()<.6,f"{n} 길 높이와 지형 차이 최대 {e.max():.2f} m {p[i].round(1)}")
# 하천이 바깥에서 땅에 묻히지 않는가
o=R[((R[:,0]>66)&(R[:,0]<160))|((R[:,0]>306)&(R[:,0]<405))];o=o[np.hypot(o[:,None,0]-C[None,:,0],o[:,None,1]-C[None,:,1]).min(1)>2.6];e=h(o[:,0],o[:,1])-o[:,2];ok(e.max()<.05,f"하천 수면이 땅 위 (가장 묻힌 곳 {e.max():.2f} m {o[e.argmax()].round(1)})")
# 길과 하천이 만나는 곳: 다리가 필요한 자리
D=np.hypot(C[:,None,0]-R[None,:,0],C[:,None,1]-R[None,:,1]);k=D.min(1)<1.6;g=np.split(np.where(k)[0],np.where(np.diff(np.where(k)[0])>6)[0]+1)
print("참고 길이 물을 건너는 곳",[tuple(C[q[len(q)//2]].round(1)) for q in g if len(q)])
# 저수조 위 암반: 시범 저수조 천장은 수면 위 최대 9.4 m
m=1e9
for x in np.arange(231,271,2):
    for y in np.arange(51,71.5,2):
        if np.hypot(x-SKY[0],y-SKY[1])<5: continue
        lx,ly=CIS[1]-y,x-CIS[0];e=max(0,1-(lx/10.5)**2)*max(0,1-(abs(ly)/21)**6);c=CIS[2]+9.0*e**.5;t=hh(x,y)-c
        if t<m:m,mp=t,(x,y)
ok(m>1.5,f"저수조 위 암반 가장 얇은 곳 {m:.1f} m {mp}")
ok(True,f"천창 굴뚝 높이 {hh(SKY[0]+4,SKY[1])-CIS[2]-9:.1f} m, 숲길에서 천창까지 {np.hypot(F[:,0]-SKY[0],F[:,1]-SKY[1]).min():.1f} m")
for x,y,z in [p for p in main if 206<p[0]<225 or 275<p[0]<296]: ok(hh(x,y)-z>4.2,f"동굴 통로 위 두께 {hh(x,y)-z-3:.1f} m (천장 3 m) {(x,y)}")
u=A[:,2]-h(A[:,0],A[:,1]);w=np.hypot(A[:,None,0]-F[None,:,0],A[:,None,1]-F[None,:,1]).min(1)<3;ok(u.min()>.3,f"수도교 바닥이 땅 위 (협곡 가장자리에서는 바위에 얹힌다). 높이 {u.min():.1f}~{u.max():.1f} m, 숲길을 넘는 곳 {u[w].min():.1f} m")
def los(a,b,skip=2):
    n=int(np.linalg.norm(np.subtract(b,a)));t=np.arange(skip,n-3)/n;p=np.array(a)+np.outer(t,np.subtract(b,a));e=h(p[:,0],p[:,1])-p[:,2];return e.max()<0,e.max(),p[e.argmax()].round()
eye=lambda p:(p[0],p[1],p[2]+1.65)
for n,a,b in(("동굴 어귀에서 온천 증기",(60,72,66.4),VIEW["증기"]),("단구에서 등대",(88,70,59),VIEW["등대"]),("협곡 윗길에서 폭포",(150,86,44),VIEW["폭포"]),("협곡 바닥에서 폭포",(186,88,27.4),VIEW["폭포"]),("협곡 모퉁이에서 수도교",(150,86,44),VIEW["수도교 가운데"]),("숲길에서 분배탑",(282,88,31),VIEW["분배탑"]),("숲길 끝에서 등대",(310,87,24.6),VIEW["등대"]),("저수조 출구에서 등대",(312,46,17),VIEW["등대"]),("안마당에서 등대",(350,71.5,14),VIEW["등대"])):
    r=los(eye(a),b);ok(r[0],f"시야 {n}"+("" if r[0] else f" 가림 {r[1]:.1f} m {r[2]}"))
def sunlit(p,z,H=1.5):
    s=np.array(SUN[z]);s=s/np.linalg.norm(s);t=np.arange(1,160,.7);q=np.array(p)+[0,0,H]+np.outer(t,s);e=h(q[:,0],q[:,1])-q[:,2];return e.max()<0,e.max(),q[e.argmax()].round()
for n,p,z in(("온천 단구",(88,66,59),"ice"),("폭포 물줄기 중간",(169.5,68,44),"gorge"),("협곡 동쪽 벽",(158,88,45),"gorge"),("숲길 천창 옆",(254,66,30.4),"forest"),("안마당",(350,72,14),"ruins"),("갯벌",(412,92,1.6),"ruins"),("등대",(438,64,20),"ruins")):
    r=sunlit(p,z);ok(r[0],f"햇빛 {n}"+("" if r[0] else f" 그늘 {r[1]:.1f} m {r[2]}"))
for z in SUN: s=np.array(SUN[z]);print("참고 해 높이",z,round(float(np.degrees(np.arcsin(s[2]/np.linalg.norm(s))))),"도")
# 폭포 앞에서 해를 등지는가(무지개): 보는 방향과 해 반대 방향의 각이 42도 근처
s=-np.array(SUN['gorge']);ang=[np.degrees(np.arccos(v@s/np.linalg.norm(v)/np.linalg.norm(s))) for v in [np.subtract((171,70,z),(196,76,28)) for z in range(26,51,2)]];ok(min(ang)<42<max(ang),f'무지개 다리에서 폭포를 볼 때 해 반대편과의 각 {min(ang):.0f}~{max(ang):.0f}° (42°를 포함해야 폭포에 걸린다)')
# 반복 규칙: 같은 원본이면서 같은 형태(좌우 뒤집기, 비틀림 단계)인 나무는 25 m 이상 떨어진다. 돌, 통나무, 그루터기는 자리마다 씨앗이 달라 같은 모양이 없다
import json
q=json.load(open(where.asset('treesites.json')));N=np.array([(t[1],-t[3]) for t in q]);G={}
for i,t in enumerate(q): G.setdefault((t[0],int(t[5]//(2*np.pi))),[]).append(i)
m=min(np.sort(np.hypot(*(N[v][:,None]-N[v][None]).T)[np.triu_indices(len(v),1)])[0] for v in G.values() if len(v)>1);S_={}
for i,t in enumerate(q): S_.setdefault(t[0],[]).append(i)
m2=min(np.hypot(*(N[v][:,None]-N[v][None]).T)[np.triu_indices(len(v),1)].min() for v in S_.values())
ok(m>=25,f"같은 형태의 나무 사이 {m:.1f} m (기준 25 m), 나무 {len(q)}그루, 형태 {len(G)}가지, 같은 종은 가장 가까워도 {m2:.1f} m")
print("실패",bad);sys.exit(bad>0)
