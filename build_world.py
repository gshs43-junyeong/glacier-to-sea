"""구역 목록과 전체 동선을 world.json 으로 쓴다."""
import json,os,where
from layout import *
O=where.OUT;sz=lambda f:os.path.getsize(where.asset(f,O))   # 작업 사본에 없는 큰 자료는 본디 폴더에서 크기를 읽는다
t3=lambda p:[round(p[0],2),round(p[2],2),round(-p[1],2)]
i,j=main.index(forest[0]),main.index(forest[-1]);tour=curve(main,2)+curve(main[j:],2)[::-1][1:]+curve(forest,2)[::-1][1:]+curve(main[:i+1],2)[::-1][1:-1]
def sun(z): s=SUN[z];l=math.hypot(*s);return [round(s[0]/l,4),round(s[2]/l,4),round(-s[1]/l,4)]
tex={'cistern':['cistern_rock_lm.webp','cistern_stone_lm.webp','cistern_hall_lm.webp','cis_r.webp','cis_s.webp'],'ice':['ice_env.webp']}
Z={k:{'name':n,'sun':sun(k),'at':t3(a),'yaw':y,'bytes':sz(f'z_{k}.png')+sum(sz(f) for f in tex.get(k,[])),'proxy':k!='cistern','lm':tex.get(k,[])} for k,n,a,y in(("ice","Ice Cave and Hot Springs",(6,91,69.8),-1.95),("gorge","Canyon Waterfall",(118,55,52.6),-1.6),("cistern","Cistern",(233.6,61.6,18.45),-1.57),("forest","Forest Path",(252,64,30.6),-2.65),("ruins","Ruins and Sea",(309,46,17),-1.57))}
P=[{'a':a,'b':b,'p':[x,round([q for q in curve(main if 'forest' not in(a,b) or b=='ruins' and 0 else forest,.5)][min(range(len(curve(main if 'forest' not in(a,b) else forest,.5))),key=lambda k:d2(curve(main if 'forest' not in(a,b) else forest,.5)[k],(x,y)))][2],2),-y]} for a,b,(x,y) in PORTAL]
json.dump({'zones':Z,'portals':P,'tour':[t3(p) for p in tour],'sky':[SKY[0],28.6,-SKY[1]]},open(O+'world.json','w'),ensure_ascii=False);print('동선 점',len(tour),'구역 바이트',{k:round(v['bytes']/1e6,2) for k,v in Z.items()},P)
