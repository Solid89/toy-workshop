"""Whole, turnable gears rebuilt from the slices visible in the approved screenshots. Run any time after art.py."""
import cv2, numpy as np
from art_lib import load, save
game=load('game.png')[...,:3]; mp=load('map.png')[...,:3]; N=2880; DR=.5
def polar(img,cx,cy,R):
    a=np.arange(N)*2*np.pi/N; r=np.arange(0,R,DR); X=(cx+np.outer(r,np.cos(a))).astype(np.float32); Y=(cy+np.outer(r,np.sin(a))).astype(np.float32)
    H,W=img.shape[:2]; return cv2.remap(img,X,Y,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE),(X>=0)&(X<W-1)&(Y>=0)&(Y<H-1)
goldish=lambda p:(p[...,2]-p[...,0]>16)&(p[...,2]>p[...,1]*.98)&(p[...,2]>38)
def fit(img,cx,cy,R,a0,a1,span=8):
    """centre from the tips of the teeth: they must all sit on one circle"""
    box=cv2.copyMakeBorder(img,0,0,0,0,cv2.BORDER_REPLICATE); best=None
    def err(x,y):
        a=np.radians(np.arange(a0,a1,.5)); r=np.arange(R*.6,R*1.35,.5); X=(x+np.outer(r,np.cos(a))).astype(np.float32); Y=(y+np.outer(r,np.sin(a))).astype(np.float32)
        p=cv2.remap(box,X,Y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0)); m=goldish(p); m=cv2.erode(m.astype(np.uint8),np.ones((3,3),np.uint8))
        out=np.where(m.any(0),r[len(r)-1-m[::-1].argmax(0)],0); w=int(span/.5); tips=np.array([out[i:i+w].max() for i in range(0,len(out)-w+1,w)]); return tips.std(),tips.mean()
    for step,rad in ((2,10),(.5,2)):
        c=(best[1],best[2]) if best else (cx,cy)
        for dx in np.arange(-rad,rad+.1,step):
            for dy in np.arange(-rad,rad+.1,step):
                e,m=err(c[0]+dx,c[1]+dy); v=(e,c[0]+dx,c[1]+dy,m)
                if best is None or v<best: best=v
    return best
def period(p,rows,a0,a1,lo,hi):
    """repeat angle of teeth (or spokes) inside the visible arc, rounded so that a whole number fits the circle"""
    i0,i1=int(a0/360*N),int(a1/360*N); s=p[rows[0]:rows[1]].mean((0,2)); s=np.take(s,np.arange(i0,i1),mode='wrap'); s=s-s.mean(); n=len(s)
    def c(k): return (s[:n-k]*s[k:]).sum()/np.sqrt((s[:n-k]**2).sum()*(s[k:]**2).sum()+1e-6)
    ks=[k for k in range(int(lo/360*N),min(int(hi/360*N),n-20))]; k=max(ks,key=c); return round(N/k)
def ring(p,a0,count,avail):
    """fill the circle with `count` copies of the piece that starts at a0"""
    P=N/count; i=np.arange(N)-a0/360*N; k=np.mod(i,P); src=(a0/360*N+k); a=np.take(p,np.round(src).astype(int)%N,1)
    F=min(P*.18,max(4,(avail/360*N)-P)); b=np.take(p,np.round(src+P).astype(int)%N,1); t=np.clip(1-k/F,0,1)[None,:,None]; return a*(1-t)+b*t
def unroll(p,R,pad=4):
    S=int(np.ceil(R+pad)); yy,xx=np.mgrid[0:4*S,0:4*S]; x=(xx+.5)/2-S; y=(yy+.5)/2-S; r=np.hypot(x,y)/DR; a=np.mod(np.arctan2(y,x)/(2*np.pi)*N,N)
    q=np.concatenate([p,p[:,:8]],1); return cv2.resize(cv2.remap(q.astype(np.float32),a.astype(np.float32),r.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0,0)),(2*S,2*S),interpolation=cv2.INTER_AREA)
def alpha(p):
    d=np.clip((p[...,2]-p[...,0]-9)/14,0,1)*np.clip((p[...,2]-26)/14,0,1); m=cv2.morphologyEx((d*255).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((5,9),np.uint8)); return cv2.GaussianBlur(m.astype(np.float32),(0,0),1)
def boss(g):
    """a domed brass bolt in the middle, where every source gear is hidden or cropped"""
    S=g.shape[0]//2; R=S*.17; yy,xx=np.mgrid[0:2*S,0:2*S]; x=xx+.5-S; y=yy+.5-S; r=np.hypot(x,y); br=np.array([58,128,186],np.float32)
    lit=np.clip(1.02-.55*(r/R)**2+.5*np.exp(-((x+R*.3)**2+(y+R*.35)**2)/(R*.3)**2)*1.2,.25,1.7)[...,None]; a=np.clip(R-r,0,1)[...,None]; ring_=np.clip(R*1.35-r,0,1)[...,None]
    out=g.copy(); out[...,:3]=out[...,:3]*(1-ring_*.75); out[...,:3]=out[...,:3]*(1-a)+br*lit*a; out[...,3]=np.maximum(out[...,3],255*np.clip(R*1.35-r,0,1)); return out
def finish(name,q,a,Rf,dark=1): save(name,boss(unroll(np.dstack([q*dark,a]),Rf)),92)
def wheel(name,c,Rf,teeth,start,arc,ringin,dark=1):
    """rim from the gear itself; spokes from the fine-toothed one, whose inside is in full view"""
    p,_=polar(game,*c,Rf+3); q=ring(p,start,teeth,arc); m=int(ringin/DR); inner=cv2.resize(core,(N,m),interpolation=cv2.INTER_AREA); ia=cv2.resize(corea,(N,m),interpolation=cv2.INTER_AREA)
    t=np.clip((np.arange(m)-(m-6))/6,0,1); a=alpha(q); a[m-8:int((ringin+4)/DR)]=255; q[:m]=inner*(1-t[:,None,None])+q[:m]*t[:,None,None]; a[:m]=np.maximum(ia,a[:m]*(t[:,None]>0)); a[int(Rf/DR):]=0; finish(name,q,a,Rf,dark)
if __name__=='__main__':
    e,cx,cy,Rf=fit(game,-2,1500,86,-72,14); p,_=polar(game,cx,cy,Rf+5); teeth=period(p,(int((Rf-9)/DR),int((Rf-2)/DR)),-72,14,9,20); print('fine gear',cx,cy,Rf,teeth)
    q=ring(p,-72,teeth,86); a=alpha(q); m=int(.74*Rf/DR); own=ring(p,-80,5,96); oa=alpha(own); t=np.clip((np.arange(m)-(m-8))/8,0,1)[:,None]; q[:m]=own[:m]*(1-t[...,None])+q[:m]*t[...,None]; a[:m]=oa[:m]*(1-t)+a[:m]*t; a[m-6:int(.8*Rf/DR)]=255
    a[int(Rf/DR):]=0; finish('gear_d',q,a,Rf); k=int(.66*Rf/DR); core,corea=q[:k].copy(),a[:k].copy()
    wheel('gear_a',(-12,-3),78,15,18.3,30,36); wheel('gear_b',(5.5,67.5),54.5,16,29.3,40,32); wheel('gear_dim',(5.5,67.5),54.5,16,29.3,40,32,.5)
    e,cx,cy,Rf=fit(game,1030,347,60,115,235); print('right',cx,cy,Rf); wheel('gear_c',(cx,cy),Rf+3,16,118,110,.62*Rf)
    # the riveted plate: no teeth, so only its rivets repeat
    e,cx,cy,Rf=fit(game,1008,1522,86,190,255); p,_=polar(game,cx,cy,Rf+4); q=ring(p,190,6,65); a=np.zeros(q.shape[:2],np.float32); a[int(.535*Rf/DR):int((Rf-1)/DR)]=255; print('plate',cx,cy,Rf); finish('gear_e',q,cv2.GaussianBlur(a,(0,0),1),Rf)
