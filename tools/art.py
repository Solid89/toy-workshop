"""Cut the game's layers out of the three approved screenshots (artwork-source/screens).
Needs: pip install opencv-python-headless numpy pillow. Output: app/art/*.webp"""
import cv2, numpy as np
from pathlib import Path
from PIL import Image
R=Path(__file__).resolve().parents[1]; O=R/'app/art'; S=R/'artwork-source/screens'
load=lambda n:cv2.cvtColor(cv2.imread(str(S/n)),cv2.COLOR_BGR2BGRA).astype(np.float32)
def save(n,a,q=88):
    Image.fromarray(cv2.cvtColor(np.clip(a,0,255).astype(np.uint8),cv2.COLOR_BGRA2RGBA)).save(O/(n+'.webp'),quality=q,method=6)
def rmask(shape,x0,y0,x1,y1,r,soft=1.5):
    m=np.zeros(shape[:2],np.uint8)
    cv2.rectangle(m,(x0+r,y0),(x1-r,y1),255,-1); cv2.rectangle(m,(x0,y0+r),(x1,y1-r),255,-1)
    for c in ((x0+r,y0+r),(x1-r,y0+r),(x0+r,y1-r),(x1-r,y1-r)): cv2.circle(m,c,r,255,-1,cv2.LINE_AA)
    return cv2.GaussianBlur(m.astype(np.float32),(0,0),soft)
def smooth(img,x0,y0,x1,y1,inset,noise=2.0,order=2,mask=None):
    """repaint a flat plate: polynomial colour fit to its rim, plus grain. Removes baked lettering without smears."""
    a=img[y0:y1,x0:x1,:3]; h,w=a.shape[:2]; yy,xx=np.mgrid[0:h,0:w]; X=xx/w-.5; Y=yy/h-.5
    inner=np.zeros((h,w),bool); inner[inset[1]:h-inset[1],inset[0]:w-inset[0]]=True
    if mask is not None: inner=mask
    ring=cv2.dilate(inner.astype(np.uint8),np.ones((13,13),np.uint8)).astype(bool)&~inner
    F=np.stack([np.ones_like(X),X,Y]+([X*X,Y*Y,X*Y] if order==2 else []),2); fit=np.zeros_like(a)
    for c in range(3): fit[...,c]=F@np.linalg.lstsq(F[ring],a[...,c][ring],rcond=None)[0]
    g=cv2.GaussianBlur(np.random.default_rng(7).normal(0,1,(h,w)).astype(np.float32),(0,0),1.0); fit+=(g/g.std()*noise)[...,None]
    al=cv2.GaussianBlur(inner.astype(np.float32),(0,0),3)[...,None]; img[y0:y1,x0:x1,:3]=a*(1-al)+fit*al
def crop(img,x0,y0,x1,y1,al):
    c=img[y0:y1,x0:x1].copy(); c[...,3]=al[y0:y1,x0:x1]; return c

for tag,name in (('','game.png'),('_ice','frozen.png')):
    im=load(name); raw=im.copy()
    smooth(im,348,20,670,106,(16,10)); smooth(im,398,124,624,168,(14,8),1.5); smooth(im,762,42,852,88,(5,6),1.5,1)
    # empty clock face, keeping the screenshot's frame: dim segments are redrawn live
    face=rmask(im.shape,316,246,704,398,76,1)>128
    smooth(im,296,226,724,418,(0,0),1.2,1,face[226:418,296:724])
    head=im.copy(); yy,xx=np.mgrid[0:430,0:1024]
    # feathered edges so the header melts into the fabric on taller or wider screens
    soft=np.clip((430-yy)/70,0,1)*np.clip(yy/10+.35,0,1); frame_=(np.clip((yy-200)/20,0,1)*((xx>235)&(xx<785)))
    soft=np.where(frame_>0,np.maximum(soft,frame_*np.clip((420-yy)/8,0,1)),soft)
    al=np.zeros(im.shape[:2],np.float32); al[:430]=soft*255
    save('head'+tag,crop(head,0,0,1024,430,al))
    pad=(88,414,940,1276) if tag else (98,421,928,1265)
    fr=raw.copy()
    # take the baked gates off the frame
    for x0,x1,y0,y1,sy in ((82,163,698,936,948),(860,942,742,936,520)):
        h=y1-y0; al=np.clip(np.minimum(np.arange(h),np.arange(h)[::-1])/14,0,1)[:,None,None]
        fr[y0:y1,x0:x1,:3]=fr[y0:y1,x0:x1,:3]*(1-al)+fr[sy:sy+h,x0:x1,:3]*al
    save('frame'+tag,crop(fr,*pad,rmask(fr.shape,pad[0]+2,pad[1]+2,pad[2]-2,pad[3]-2,44)))
    for i,x in enumerate((112,322,526,735)):
        x1=x+(174 if i<2 else 173 if i==2 else 170)
        t=raw.copy(); w,h=x1-x,158
        m=np.zeros((h,w),bool); m[10:h-12,12:w-12]=True
        if i<3: m[:44,w-52:]=False
        smooth(t,x,1318,x1,1476,(0,0),2.0,1,m)
        al=rmask(t.shape,x,1318,x1,1476,30,2 if not (tag and i==0) else 4)
        if i<3:
            cx=(264,470,677)[i]; al=np.maximum(al,rmask(t.shape,cx-27,1322-27,cx+27,1322+27,27))
            smooth(t,cx-20,1304,cx+20,1340,(8,7),1,1)
        if tag and i==0:
            al=np.maximum(al,rmask(t.shape,x-12,1306,x1+12,1488,38,7)*.85)
        save('tool%d%s'%(i,tag),crop(t,x-18,1290,x1+18,1496,al))
    if not tag:
        # fabric swatch for any screen size, and the two corner gears
        sw=raw[1000:1256,0:88,:3]; sw=np.concatenate([sw,sw[:,::-1]],1); sw=np.concatenate([sw,sw[::-1]],0)
        sw=sw-cv2.GaussianBlur(sw,(0,0),12)+np.array(raw[1100:1200,20:80,:3].mean((0,1)))
        save('fabric',np.dstack([sw,np.full(sw.shape[:2],255)]),92)
        for n,(cx,cy,r,box) in {'gearl':(22,1462,82,(0,1378,110,1536)),'gearr':(1005,1500,82,(918,1415,1024,1536))}.items():
            m=np.zeros(im.shape[:2],np.uint8); cv2.circle(m,(cx,cy),r,255,-1); save(n,crop(raw,*box,cv2.GaussianBlur(m,(0,0),3).astype(np.float32)))
    else:
        # frost fern border: brighten-only layer from the frozen screenshot
        base=load('game.png'); d=(raw[...,:3]-base[...,:3]).clip(0).mean(2); al=np.clip((raw[...,:3].mean(2)-52)*2.4,0,255)
        yy,xx=np.mgrid[0:1536,0:1024]; edge=np.clip((105-np.minimum(np.minimum(xx,1023-xx),np.minimum(yy,1535-yy)*1.1))/45,0,1)
        al[:140,335:880]=0; f=raw.copy(); f[...,3]=al*edge; save('frost',f,80)
# one gate sprite, cut from the yellow gate, chevron removed (drawn live), other colours re-tinted in game
g=load('game.png')[706:924,89:161].copy(); hsv=cv2.cvtColor(g[...,:3].astype(np.uint8),cv2.COLOR_BGR2HSV)
m=((hsv[...,0]>=8)&(hsv[...,0]<=40)&(hsv[...,1]>110)&(hsv[...,2]>95)).astype(np.uint8)
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)); cs,_=cv2.findContours(m,0,2); f=np.zeros_like(m); cv2.drawContours(f,[max(cs,key=cv2.contourArea)],-1,255,-1)
white=((hsv[...,1]<120)&(hsv[...,2]>150)).astype(np.uint8); white[:, :24]=0; white[:,56:]=0; white[:60]=0; white[150:]=0
g[...,:3]=cv2.inpaint(g[...,:3].astype(np.uint8),cv2.dilate(white,np.ones((7,7),np.uint8)),7,cv2.INPAINT_TELEA)
x,y,w,h=cv2.boundingRect(f); g[...,3]=cv2.GaussianBlur(f,(0,0),.8); save('gate',g[y:y+h,x:x+w],95); print('gate',w,h)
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
