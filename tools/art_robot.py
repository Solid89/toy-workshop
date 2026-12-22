"""Split the approved screenshot's robot and clock placard into separately moving layers.
Run after tools/art.py. Output sprites share one stage crop: x 560-920, y 90-450."""
import cv2, numpy as np
from art_lib import load, save, smooth, rmask, weave
A=(560,90,920,450)
im=load('game.png'); src=im[...,:3].copy(); Hh,Ww=src.shape[:2]; yy,xx=np.mgrid[0:Hh,0:Ww]
def poly(pts,soft=0):
    m=np.zeros((Hh,Ww),np.uint8); cv2.fillPoly(m,[np.round(np.array(pts)*16).astype(np.int32)],255,cv2.LINE_AA,4)
    return cv2.GaussianBlur(m,(0,0),soft).astype(np.float32)/255 if soft else m.astype(np.float32)/255
z=lambda pts:[(600+x/4,90+y/4) for x,y in pts]      # points read off a 4x enlargement
# --- placard silhouette: symmetric about x=510
L=[(362,220),(345,222),(330,226),(318,231.5),(306,239.5),(296,248.5),(288,258.5),(282,269),(279,277),(270,280.5),(259,288),(250,300),(245,315),(243.5,330),(246,347),(253,362),(263,374),(275,382),(283,386),(289,397),(298,406),(310,414),(322,419),(335,421.5)]
plac=poly(L+[(1020-x,y) for x,y in L[::-1]],.7)
# --- robot silhouette
body=poly(z([(385,470),(352,375),(352,290),(385,212),(436,205),(450,160),(500,125),(560,108),(612,112),(640,75),(700,62),(775,85),(797,150),(890,205),(908,250),(903,335),(935,360),(935,430),(905,500),(870,515),(835,520),(800,562),(815,600),(815,645),(850,665),(870,650),(862,600),(890,560),(940,550),(1000,590),(1015,628),(1070,630),(1115,690),(1105,750),(1045,785),(990,768),(965,722),(905,755),(885,752),(860,800),(815,880),(795,915),(770,945),(735,948),(690,915),(600,890),(480,760),(420,585),(400,560),(340,540),(330,480),(370,470)]))
gm=np.full((Hh,Ww),cv2.GC_BGD,np.uint8); gm[body>.5]=cv2.GC_PR_FGD
core=cv2.erode((body>.5).astype(np.uint8),np.ones((13,13),np.uint8)); gm[core>0]=cv2.GC_FGD
for cx,cy,r in ((935,615,34),(1040,705,34)): cv2.circle(gm,(int(600+cx/4),int(90+cy/4)),int(r/4),cv2.GC_PR_BGD,-1)
part_=gm[A[1]:A[3],A[0]:A[2]].copy(); cv2.grabCut(src[A[1]:A[3],A[0]:A[2]].astype(np.uint8).copy(),part_,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK); gm[:]=0; gm[A[1]:A[3],A[0]:A[2]]=part_
fg=((gm==1)|(gm==3)).astype(np.uint8); fg=cv2.morphologyEx(fg,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
n,l,st,_=cv2.connectedComponentsWithStats(fg); fg=(l==1+np.argmax(st[1:,4])).astype(np.uint8)
# --- hands (in front of the placard)
top=poly(z([(143,520),(146,480),(170,442),(205,428),(240,432),(300,440),(340,448),(362,478),(395,478),(412,495),(408,540),(372,545),(345,530),(330,560),(305,578),(275,574),(262,555),(235,566),(207,550),(190,540),(165,546)]),.6)
side=poly(z([(490,755),(500,725),(540,703),(585,703),(620,728),(660,755),(690,790),(730,825),(757,845),(790,880),(792,910),(770,940),(735,946),(700,925),(665,890),(640,872),(600,886),(565,876),(556,845),(530,833),(520,805),(530,782),(505,780)]),.6)
# --- robot-free header: mirrored placard corner, repainted fabric
near=cv2.dilate(np.maximum(fg,(np.maximum(top,side)>.1).astype(np.uint8)),np.ones((25,25),np.uint8))
near=np.maximum(near,poly(z([(120,400),(420,60),(960,60),(1150,540),(1150,820),(820,980),(620,900),(440,700),(130,600)]))>.5).astype(np.float32)
clean=src.copy(); keep=(near<.5)&(plac<.02)&(xx>905-0)|((near<.5)&(xx>640)&(yy>98)&(yy<112))|((near<.5)&(xx>790)&(yy>200)&(yy<405))|((xx>430)&(xx<625)&(yy>180)&(yy<212))
keep&=(yy<410)&(yy>98)&(xx<972); keep&=~((xx>850)&(yy<118))
X=(xx-760)/200; Y=(yy-250)/200; F=np.stack([np.ones_like(X),X,Y,X*X,Y*Y,X*Y],2).astype(np.float32); fit=np.zeros_like(src)
for c in range(3): fit[...,c]=F@np.linalg.lstsq(F[keep],src[...,c][keep],rcond=None)[0]
tex=np.tile(weave(src[122:282,892:976],512,5),(Hh//512+1,Ww//512+1,1))[:Hh,:Ww]
cloth=weave(src[1000:1256,4:84],512,9)+src[1100:1200,20:80].mean((0,1)); save('fabric',np.dstack([cloth,np.full((512,512),255)]),90)
al=cv2.GaussianBlur(near,(0,0),5)[...,None]; clean=clean*(1-al)+(np.clip(fit,2,90)+tex)*al
shade=cv2.GaussianBlur(plac,(0,0),9)[...,None]; clean=np.where(near[...,None]>0,clean*(1-.45*shade*al),clean)   # soft contact shadow
mir=np.zeros_like(src); mir[:,:1021]=src[:,:1021][:,::-1]; mir=np.where(mir>95,95+(mir-95)*.4,mir)*.86
redo=cv2.GaussianBlur(cv2.dilate(np.maximum(fg,(np.maximum(top,side)>.1).astype(np.uint8)),np.ones((21,21),np.uint8)).astype(np.float32),(0,0),7)[...,None]
face=((xx-510)/(0+1)>0)&(yy>246)&(xx<600)
pl=src*(1-redo)+mir*redo; pl[face]=src[face]
P=np.dstack([pl,np.full((Hh,Ww),255,np.float32)]); f=rmask(P.shape,316,246,704,398,76,1)>128
smooth(P,296,226,724,418,(0,0),1.2,1,f[226:418,296:724])
p=plac[...,None]; clean=clean*(1-p)+P[...,:3]*p
full=np.dstack([clean,np.zeros((Hh,Ww),np.float32)])
smooth(full,348,20,670,106,(16,10)); smooth(full,398,124,624,168,(14,8),1.5); smooth(full,762,42,852,88,(5,6),1.5,1)
# the corner gears turn in the game, so the header must not have its own (whole ones come from art_gears.py)
gear=np.zeros((Hh,Ww),np.uint8)
for c,r in (((-12,-3),92),((5,67),68),((56,42),48),((1034,341),68)): cv2.circle(gear,c,r,1,-1)
knob=np.zeros((Hh,Ww),np.uint8); cv2.circle(knob,(119,64),44,1,-1); t=cv2.GaussianBlur(src,(0,0),4)[::8,::8]; gs=cv2.dilate(np.maximum(gear,knob)[::8,::8],np.ones((3,3),np.uint8))
low=cv2.resize(cv2.GaussianBlur(cv2.inpaint(np.clip(t,0,255).astype(np.uint8),gs,4,cv2.INPAINT_TELEA),(0,0),1.6),(Ww,Hh),interpolation=cv2.INTER_CUBIC)
al=(cv2.GaussianBlur(gear.astype(np.float32),(0,0),4)*(1-cv2.GaussianBlur(knob.astype(np.float32),(0,0),1.2)))[...,None]; full[...,:3]=full[...,:3]*(1-al)+(low+tex)*al
soft=np.clip((404-yy)/90,0,1)*np.clip(yy/48,0,1); full[...,3]=soft*255   # the placard is its own layer, so nothing needs a hard edge
save('head',full[:430,:1024])
P[...,3]=plac*255; save('placard',P[210:430,235:785],92)
# --- body: erase brows, eyes; grow it under the placard so small bobs never show a cut edge
b=src.copy(); vis=((fg>0)&(plac<.5)&(np.maximum(top,side)<.3)).astype(np.uint8)
hole=((cv2.dilate(vis,np.ones((25,25),np.uint8))>0)&((plac>.4)|(np.maximum(top,side)>.2))&(vis==0)&(body>.5)).astype(np.uint8)
b=cv2.inpaint(b.astype(np.uint8),cv2.dilate(hole,np.ones((3,3),np.uint8)),5,cv2.INPAINT_TELEA).astype(np.float32); bm=np.maximum(vis,hole)
EYES=[(724.6,181.3,17.6,20.6,-6),(769.6,194.6,18.8,21.4,-4)]; BROWS=[z([(455,245),(466,226),(510,213),(560,214),(580,232),(572,254),(520,250),(480,262),(460,262)]),z([(660,270),(672,250),(695,250),(745,285),(770,318),(766,338),(745,336),(715,306),(675,290)])]
rub=np.zeros((Hh,Ww),np.uint8)
for x,y,rx,ry,a in EYES: cv2.ellipse(rub,((x,y),(2*rx+3,2*ry+3),a),1,-1)
for q in BROWS: rub|=cv2.dilate((poly(q)>.1).astype(np.uint8),np.ones((8,8),np.uint8))
face=poly(z([(455,170),(805,275),(765,560),(398,455)]))>.5; ref=face&(cv2.dilate(rub,np.ones((5,5),np.uint8))==0)&(src[...,1]>85)&(src[...,0]>85)&(src[...,2]<110)
X=(xx-748)/50; Y=(yy-180)/50; F=np.stack([np.ones_like(X),X,Y,X*X,Y*Y,X*Y],2).astype(np.float32); ff=np.zeros_like(src)
for c in range(3): ff[...,c]=F@np.linalg.lstsq(F[ref],src[...,c][ref],rcond=None)[0]
al=cv2.GaussianBlur(rub.astype(np.float32),(0,0),1.2)[...,None]; ff+=np.random.default_rng(3).normal(0,1.5,(Hh,Ww,1)); b=b*(1-al)+ff*al
part=lambda n,img,m:save(n,np.dstack([img,m*255])[A[1]:A[3],A[0]:A[2]].astype(np.float32),93)
part('robot_body',b,cv2.GaussianBlur(cv2.erode(bm,np.ones((2,2),np.uint8)).astype(np.float32),(0,0),.7))
part('robot_top',src,top); part('robot_side',src,side)
part('robot_brow_l',src,poly(BROWS[0],.6)); part('robot_brow_r',src,poly(BROWS[1],.6))
# --- eyeballs without pupils (pupils are drawn live so he can look around)
e=src.copy()
for x,y,rx,ry,a in EYES:
    m=np.zeros((Hh,Ww),np.uint8); cv2.ellipse(m,((x,y),(2*rx-6,2*ry-6),a),1,-1); lum=src.mean(2)
    dark=cv2.dilate(((lum<150)&(m>0)).astype(np.uint8),np.ones((5,5),np.uint8))&m; X=(xx-x)/20; Y=(yy-y)/20; F=np.stack([np.ones_like(X),X,Y,X*X+Y*Y],2).astype(np.float32); ref=(m>0)&(dark==0)
    al=cv2.GaussianBlur(dark.astype(np.float32),(0,0),.8)[...,None]; q=np.zeros_like(src)
    for c in range(3): q[...,c]=F@np.linalg.lstsq(F[ref],src[...,c][ref],rcond=None)[0]
    e=e*(1-al)+np.clip(q,0,245)*al
for i,(x,y,rx,ry,a) in enumerate(EYES):
    m=np.zeros((Hh,Ww),np.uint8); cv2.ellipse(m,((x,y),(2*rx,2*ry),a),255,-1,cv2.LINE_AA); part('robot_eye_'+'lr'[i],e,cv2.GaussianBlur(m,(0,0),.6)/255.)
