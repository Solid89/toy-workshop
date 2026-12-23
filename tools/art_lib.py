"""Shared helpers for cutting layers out of the approved screenshots."""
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
def behind_gears(im):
    """The frozen screenshot has gears of its own at both edges. The game draws and turns its own, so frost from the opposite edge grows over their place."""
    src=im.copy(); yy,xx=np.mgrid[0:im.shape[0],0:im.shape[1]]; soft=lambda m:cv2.GaussianBlur(m.astype(np.float32),(0,0),4)[...,None]
    left=soft((xx<72)&(yy<132)); right=soft((xx>972)&(yy>278)&(yy<398)); im[:]=im*(1-left-right)+src[:,::-1]*(left+right)
def crop(img,x0,y0,x1,y1,al):
    c=img[y0:y1,x0:x1].copy(); c[...,3]=al[y0:y1,x0:x1]; return c
def weave(patch,size,seed):
    """endless cloth from a small swatch: same thread spectrum, random phase, so no seams, repeats or grid lines (zero mean)"""
    p=patch-cv2.GaussianBlur(patch,(0,0),9); p=p-p.mean((0,1)); h,w=p.shape[:2]
    win=np.outer(np.hanning(h+2)[1:-1],np.hanning(w+2)[1:-1])[...,None]; noise=np.fft.fft2(np.random.default_rng(seed).normal(0,1,(size,size)))
    out=np.zeros((size,size,3),np.float32)
    for c in range(3):
        k=np.zeros((size,size)); k[:h,:w]=(p*win)[...,c]; out[...,c]=np.fft.ifft2(np.fft.fft2(k)*noise).real
    return out*(p.std()/out.std())
