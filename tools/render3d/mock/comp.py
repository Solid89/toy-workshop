import sys,os,io,json,math,glob; sys.path.insert(0,'/home/user/tw35/repo/tools/render3d'); import numpy as np
from PIL import Image, ImageOps, ImageChops, ImageFilter
import robot; from robot import SEQ,BOX,PX,CLEAR
Q=dict(quality=86,method=6,alpha_quality=80); C30=math.cos(math.radians(30)); size={}
def packed(name,files):                                  # as the game would hold them: trimmed, in one compressed sheet
    ims=[Image.open(f).convert('RGBA') for f in files]; bs=[(i.getchannel('A').point(lambda v:255 if v>5 else 0).getbbox()) for i in ims]; W=max(1400,0); x=y=h=0; spots=[]
    for b in bs:
        w,hh=b[2]-b[0],b[3]-b[1]
        if x+w+2>W: x,y,h=0,y+h+2,0
        spots.append((x,y)); x+=w+2; h=max(h,hh)
    s=Image.new('RGBA',(W,y+h)); [s.paste(i.crop(b),p) for i,b,p in zip(ims,bs,spots)]; o=io.BytesIO(); s.save(o,'WEBP',**Q); size[name]=o.tell(); s=Image.open(o).convert('RGBA'); res={}
    for f,i,b,p in zip(files,ims,bs,spots): im=Image.new('RGBA',i.size); im.paste(s.crop((p[0],p[1],p[0]+b[2]-b[0],p[1]+b[3]-b[1])),b[:2]); res[os.path.basename(f)[:-4]]=im
    return res
Rb=packed('robot, once for all cars',sorted(glob.glob('L/R_*.png'))); shutil=0
Ca=packed('one car',sorted(glob.glob('L/C_*.png'))+sorted(glob.glob('r/cart0*.png')))
a,b=[np.asarray(Image.open(f'L/{n}.png').convert('RGBA')).astype(float) for n in ('shade','bare')]
lum=lambda v:v[...,:3].mean(2); k=np.where((a[...,3]>250)&(b[...,3]>250),np.clip(1-(lum(a)+4)/(lum(b)+4),0,.85),0); sh=np.zeros(a.shape,np.uint8); sh[...,3]=(k*255).astype(np.uint8); SH=Image.fromarray(sh,'RGBA').filter(ImageFilter.GaussianBlur(1.2)); o=io.BytesIO(); SH.save(o,'WEBP',**Q); size['shadow, once']=o.tell()
def cx_at(p): return p['x']/2
def move(im,q,cx,cx0=0):                                 # the car dips and tips a little when he lands in it
    th=math.radians(q.get('pitch',0)); sink=q.get('sink',0)*C30*PX; O0=np.array([(-cx0-BOX[0])*PX,BOX[3]*PX]); O=np.array([(-cx-BOX[0])*PX,BOX[3]*PX]); M=np.array([[1,-th/C30],[th*C30,1]]); I=np.linalg.inv(M); t=O0-I@(O+[0,sink]); return im.transform(im.size,Image.AFFINE,(I[0,0],I[0,1],t[0],I[1,0],I[1,1],t[1]),Image.BICUBIC)
def layer(*L):
    out=Image.new('RGBA',L[0].size)
    for l in L: out=Image.alpha_composite(out,l)
    return out
faded=lambda im,k: Image.merge('RGBA',(*im.split()[:3],im.getchannel('A').point(lambda v:int(v*k))))
os.makedirs('m',exist_ok=True); diff=[]
def done(n,im):
    im.save(f'm/{n}.png'); t=Image.open(f'r/{n}.png').convert('RGBA'); g=[Image.alpha_composite(Image.new('RGBA',im.size,(70,56,40,255)),v).convert('RGB') for v in (t,im)]; d=np.asarray(ImageChops.difference(*g)).astype(float).max(2); m=np.asarray(t.getchannel('A'))>20; diff.append((round(d[m].mean(),2),round((d[m]>40).mean()*100,2),n))
base=float(SEQ['roll'][0][0](0)[0]['x'])/2
for i in range(31):
    j=min(i,30-i); im=layer(Rb[f'R_ride{j:02d}'],Ca[f'C_ride{j:02d}']); done(f'ride{i:02d}',ImageOps.mirror(im) if i>15 else im)
for i in range(6): done(f'roll{i:02d}',layer(Rb['R_ride00'],Ca[f'C_roll{i:02d}']))
for n in ('into','out'):
    for i,(f,a_) in enumerate(SEQ[n]):
        if n=='out' and a_>CLEAR: continue
        p,q=f(a_); cx=p['x']/2; seat=max(0,1-(abs(p['x']-.3)+abs(p['z']-.5)+abs(p['y']))/.9); full=move(Ca['cart00'],q,cx); front=move(Ca['C_front'],q,cx); s=faded(move(SH,q,cx,base),seat); R=Rb[f'R_{n}{i:02d}']
        done(f'{n}{i:02d}',layer(full,s,R,front) if p['y']>-.75 else layer(full,front,R))
print(size); diff.sort(reverse=True); print('mean difference of 255, % of pixels plainly different:'); print(diff[:10]); print('average',np.mean([d[0] for d in diff]),np.mean([d[1] for d in diff]))
