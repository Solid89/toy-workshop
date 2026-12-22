"""Walnut for the crates, coloured from the drawers in the approved map, and small copies of the supplied frost and icicle art."""
import cv2, numpy as np
from PIL import Image
from art_lib import load, save, R, O
rng=np.random.default_rng(11); H,W=256,512
def streak(sx,sy):
    n=cv2.GaussianBlur(np.tile(rng.normal(0,1,(H,W)).astype(np.float32),(3,3)),(0,0),sigmaX=sx,sigmaY=sy)[H:2*H,W:2*W]; return n/n.std()
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); bend=streak(70,16)*5
grain=.55*streak(60,1.1)+.45*streak(26,.7)+.5*streak(110,5); rings=np.sin((yy+bend*2.2)/H*2*np.pi*9)*.45
v=cv2.remap(np.tile(grain,(3,1)),xx,yy+bend+H,cv2.INTER_LINEAR)+rings; v=(v-v.mean())/v.std()
pores=np.clip(streak(9,.6)-1.55,0,2)
src=load('map.png')[...,:3]; face=np.concatenate([src[228:262,822:880].reshape(-1,3),src[228:262,912:968].reshape(-1,3),src[290:322,822:876].reshape(-1,3)]); lo,mid,hi=[np.percentile(face,p,axis=0) for p in (8,50,95)]; print('walnut BGR',lo.round(),mid.round(),hi.round())
t=np.clip(v*.24+.5,0,1)[...,None]; col=np.where(t<.5,lo+(mid-lo)*t*2,mid+(hi-mid)*(t-.5)*2)*1.32; col*=1-.4*np.clip(pores,0,1)[...,None]
save('wood',np.dstack([col,np.full((H,W),255)]),86)
for n,k in (('Freeze_Frost_Edge',.5),('Freeze_Icicles',.36)):
    i=Image.open(R/'assets'/(n+'.png')).convert('RGBA'); i=i.crop(i.getbbox()); i.resize((round(i.width*k),round(i.height*k)),Image.LANCZOS).save(O/({'Freeze_Frost_Edge':'ferns','Freeze_Icicles':'icicles'}[n]+'.webp'),quality=84,method=6)
    print(n,i.size)
