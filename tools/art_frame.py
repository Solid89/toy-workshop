"""Clean board frame, tool tile and frozen header, cut from the approved screenshots. Run after art.py and before art_robot.py."""
import cv2, numpy as np
from art_lib import load, save, rmask, smooth, weave, behind_gears, O
def retile(im,x0,x1,y0,y1,end):
    """repeat a clean run of stitched border (rows y0..y1) down to `end`, in step with its stitches"""
    seg=im[y0:y1,x0:x1,:3].copy(); lum=seg.mean((1,2)); lum=lum-lum.mean(); n=len(lum)
    lags=range(12,60); P=max(lags,key=lambda k:(lum[:n-k]*lum[k:]).sum()/np.sqrt((lum[:n-k]**2).sum()*(lum[k:]**2).sum()))
    F=10; L=((n-F)//P)*P; orig=im[:,x0:x1,:3].copy()
    def at(y):
        k=(y-y0)%L; v=seg[k]
        if y>=y0+L and k<F: a=(k+.5)/F; v=v*a+seg[L+k]*(1-a)
        return v
    e=min(range(end-P,end+1),key=lambda e:sum(np.abs(at(y)-orig[y]).mean() for y in range(e-14,e)))
    for y in range(y0,e): a=np.clip((e-y)/12,0,1); im[y,x0:x1,:3]=at(y)*a+orig[y]*(1-a)
for tag,name in (('','game.png'),('_ice','frozen.png')):
    raw=load(name); fr=raw.copy(); H,W=fr.shape[:2]; yy,xx=np.mgrid[0:H,0:W]
    retile(fr,82,164,540,692,1150); retile(fr,858,944,540,734,1150)
    # colour bounced off the screenshot's blocks onto the inner bevel: back to plain leather
    inner=np.clip(1-np.maximum(np.maximum(150-xx,xx-876),np.maximum(462-yy,yy-1226))/8.,0,1)
    lum=fr[...,:3].mean(2); ref=fr[500:680,130:150,:3].mean((0,1)); flat=ref/ref.mean()*np.minimum(lum,60)[...,None]
    warm=np.clip((fr[...,2]-fr[...,0]*.9)/6,0,1)*(lum<110); fr[...,:3]+=(flat-fr[...,:3])*(inner*warm)[...,None]
    if not tag: # the clock's shadow lies across the top rim
        row=fr[421:434,170:210,:3].mean(1)[:,None]; fx=np.clip((np.minimum(xx[0]-186,840-xx[0]))/24.,0,1)[None,:,None]*np.clip((13-np.arange(13))/4,0,1)[:,None,None]
        fr[421:434,:,:3]=fr[421:434,:,:3]*(1-fx)+(row+weave(raw[122:282,892:976],W,3)[:13]*.6)*fx
    pad=(88,414,940,1276) if tag else (98,421,928,1265); al=rmask(fr.shape,pad[0]+2,pad[1]+2,pad[2]-2,pad[3]-2,44)
    fr[...,3]=al; save('frame'+tag,fr[pad[1]:pad[3],pad[0]:pad[2]])
    # one blank tool tile (from the restart button, the only one without a badge)
    t=raw.copy(); m=np.zeros((210,210),bool); m[44:172,42:174]=True; smooth(t,715,1290,925,1500,(0,0),.1,2,m)
    grain=weave(raw[1318:1340,770:880],256,11)[:210,:210]*(.3 if tag else .5); a=cv2.GaussianBlur(m.astype(np.float32),(0,0),4)[...,None]
    t[1290:1500,715:925,:3]+=grain*a; t[...,3]=rmask(t.shape,729,1310,910,1488,38,1.2); save('tile'+tag,t[1300:1500,720:920],92)
    if tag:
        im=raw.copy(); behind_gears(im); smooth(im,348,20,670,106,(16,10)); smooth(im,398,124,624,168,(14,8),1.5); smooth(im,762,42,852,88,(5,6),1.5,1)
        face=rmask(im.shape,316,246,704,398,76,1)>128; smooth(im,296,226,724,418,(0,0),1.2,1,face[226:418,296:724])
        # stop before the board's own rim (y 410+); keep the iced placard and the robot whole
        solid=np.zeros((H,W),np.uint8); cv2.fillPoly(solid,[np.array([(300,190),(560,190),(640,90),(900,90),(905,300),(815,330),(780,385),(740,408),(690,417),(330,417),(280,398),(232,330),(250,270)])],1)
        solid=cv2.GaussianBlur(solid.astype(np.float32),(0,0),5)
        al=np.maximum(np.clip((404-yy)/90,0,1)*np.clip(yy/48,0,1),solid)*np.clip((424-yy)/6,0,1); im[...,3]=al*255; save('head_ice',im[:430])
