"""Cut the game's layers out of the three approved screenshots (artwork-source/screens).
Needs: pip install opencv-python-headless numpy pillow. Output: app/art/*.webp
Then run tools/art_frame.py (frame, tool tile, frozen header) and tools/art_robot.py (header, clock, robot, cloth)."""
import cv2, numpy as np
from art_lib import load, save, rmask, smooth, crop

for tag,name in (('','game.png'),('_ice','frozen.png')):
    raw=load(name); im=raw.copy()
    if not tag:
        # the two corner gears
        for n,(cx,cy,r,box) in {'gearl':(22,1462,82,(0,1378,110,1536)),'gearr':(1005,1500,82,(918,1415,1024,1536))}.items():
            m=np.zeros(im.shape[:2],np.uint8); cv2.circle(m,(cx,cy),r,255,-1); save(n,crop(raw,*box,cv2.GaussianBlur(m,(0,0),3).astype(np.float32)))
    else:
        # frost fern border: brighten-only layer from the frozen screenshot
        base=load('game.png'); d=(raw[...,:3]-base[...,:3]).clip(0).mean(2); al=np.clip((raw[...,:3].mean(2)-52)*2.4,0,255)
        yy,xx=np.mgrid[0:1536,0:1024]; edge=np.clip((105-np.minimum(np.minimum(xx,1023-xx),np.minimum(yy,1535-yy)*1.1))/45,0,1)
        al[:140,335:880]=0; 
        # frost only: no gears (warm colours), buttons, board rim or tool tiles, which would double up on taller screens
        warm=cv2.dilate((raw[...,2]>raw[...,0]).astype(np.uint8),np.ones((5,5),np.uint8)); al[warm>0]=0
        solid=np.zeros(raw.shape[:2],np.float32)
        for x0,y0,x1,y1 in ((62,14,972,124),(84,124,948,1500),(58,400,966,660)): solid[y0:y1,x0:x1]=1
        al=al*(1-cv2.GaussianBlur(solid,(0,0),7))
        f=raw.copy(); f[...,3]=al*edge; save('frost',f,80)
src=load('game.png')
def gold(n,x0,y0,x1,y1,hole):
    a=cv2.resize(src[y0:y1,x0:x1,:3],None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC); b,gg,r=cv2.split(a)
    m=((gg-b)>6)&(r>gg*.9)
    if hole: q=np.zeros_like(m); q[hole[1]:hole[1]+hole[3],hole[0]:hole[0]+hole[2]]=1; m|=q.astype(bool)
    m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)); _,l,st,_=cv2.connectedComponentsWithStats(m); m=(l==1+np.argmax(st[1:,4])).astype(np.uint8)
    save(n,np.dstack([a,cv2.GaussianBlur(cv2.erode(m,np.ones((3,3),np.uint8))*255,(0,0),.8)]),92)
gold('key',564,836,654,914,None); gold('lock',296,1014,366,1096,(22,66,88,64))

# world map: background with blank lettering areas, and blank medals
mp=load('map.png'); raw=mp.copy()
smooth(mp,802,44,894,82,(5,5),1.5,1); smooth(mp,70,856,240,898,(10,5),2,1); smooth(mp,250,1322,790,1405,(10,8),2.5)
save('map',mp,86)
def medal(n,cx,cy,r,br,lo):
    m=raw.copy(); h=w=2*br; disc=np.zeros((h,w),np.uint8); cv2.circle(disc,(br,br),r,1,-1)
    cv2.rectangle(disc,(br-r,br+lo),(br+r,br+r+20),0,-1)
    smooth(m,cx-br,cy-br,cx+br,cy+br,(0,0),1.2,2,disc.astype(bool))
    al=np.zeros(m.shape[:2],np.uint8); cv2.circle(al,(cx,cy),r+22,255,-1,cv2.LINE_AA); cv2.ellipse(al,(cx,cy),(r+40,24),0,0,360,255,-1,cv2.LINE_AA)
    save(n,crop(m,cx-br,cy-br,cx+br,cy+br,cv2.GaussianBlur(al,(0,0),1).astype(np.float32)),92)
medal('node_done',556,912,58,110,20); medal('node_now',556,474,66,110,48); medal('node_locked',540,254,56,110,18)
print('ok')
