# 비석에 새긴 글을 거리 그림(글자 가장자리까지의 거리)으로 굽고, 화면에 쓰는 글자만 남긴 글꼴을 만든다
# 쓰기: python stele_text.py GowunBatang-Bold.ttf GowunBatang-Regular.ttf   (Google Fonts 의 고운바탕, OFL. numpy, scipy, pillow, fonttools, brotli)
import re,json,sys,glob
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import distance_transform_edt as edt
B,R=sys.argv[1:3];src=open('site/act/words.js',encoding='utf-8').read()
W=json.loads(re.search(r'WORDS=(\{.*?\});',src,re.S).group(1));O=json.loads(re.search(r'ORDER=(\[.*?\]);',src).group(1))
TW,TH,K,SP=384,240,6,7.0   # 칸 하나의 크기, 크게 그려 줄이는 배수, 거리 폭(칸 화소)
NC=4;NR=(len(O)+NC-1)//NC;A=np.zeros((TH*NR,TW*NC),np.uint8)
F=ImageFont.truetype(B,int(33.6*K))
for i,k in enumerate(O):
    im=Image.new('L',(TW*K,TH*K));d=ImageDraw.Draw(im)
    for j,t in enumerate(W[k]):
        w=d.textlength(t,font=F);f=F
        if w>TW*K*.80:f=ImageFont.truetype(B,int(33.6*K*TW*K*.80/w))
        d.text((TW*K/2,(TH/2+(j-(len(W[k])-1)/2)*45.8)*K),t,font=f,fill=255,anchor='mm')
    m=np.asarray(im)>127;s=(edt(m)-edt(~m))/K
    s=s.reshape(TH,K,TW,K).mean((1,3));y,x=i//NC*TH,i%NC*TW
    A[y:y+TH,x:x+TW]=np.clip(127.5+s/SP*127.5,0,255)
Image.fromarray(A).save('site/stele.png',optimize=True)
# 화면 글꼴: 첫 화면 제목과 탁본에 쓰는 글자
from fontTools import subset
txt=''.join(''.join(v) for v in W.values())+open('site/index.html',encoding='utf-8').read()+''.join(open(f,encoding='utf-8').read() for f in ['site/act/rub.js'] if glob.glob(f))
ch=''.join(sorted(set(c for c in txt+''.join(map(chr,range(32,127)))+'’‘“”…–' if c.isprintable() and not '가'<=c<='힣')))   # 화면의 글은 영어다. 한글은 주석뿐이다
for f,o in[(R,'site/font/batang.woff2')]:
    op=subset.Options();op.flavor='woff2';op.layout_features=['kern'];op.name_IDs=[0,1,2,13,14];ft=subset.load_font(f,op);s=subset.Subsetter(op);s.populate(text=ch);s.subset(ft);subset.save_font(ft,o,op)
print(len(ch),'자')
