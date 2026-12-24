"""Robot and car as separate layers. python layers.py out part/parts"""
import sys,os,math; sys.path.insert(0,'/home/user/tw35/repo/tools/render3d')
from kit import *
import kit, robot, cars
from robot import SEQ,BOX,PX,ELEV,CLEAR
class Plain(cars.Base):                       # stands in for any car while the robot alone is drawn: same tub, quiet colours
    def build(s,t,L,D,H,Z): s.walls(paint('#7d6a55',worn=0)); s.rim(metal('#c8923c')); s.frame(metal('#5d4a33',.5))
def every(o): return [o]+[q for c in o.children for q in every(c)]
def flag(objs,**k):
    for o in objs:
        for q in every(o):
            for a,v in k.items(): setattr(q,a,v)
out,part=sys.argv[1:3]; k,n=map(int,part.split('/')); os.makedirs(out,exist_ok=True); reset(40); lights(even=True)
x0,x1,y0,y1=BOX; w,h=x1-x0,y1-y0; e=rad(ELEV); mid=(y0+y1)/2; cam=camera((0,mid*math.sin(e),mid*math.cos(e)),ELEV,w,round(w*PX),aspect=h/w); home=cam.location.copy()
r,car,plain=robot.Robot(),cars.Spool(),Plain(); R,C1,P=r.parts(),[car.root],[plain.root]
slab=box((12,6,12),metal('#888888'),None,(0,-(1.5/2-.15)+3,0),r=.001); slab.is_holdout=True
def shot(name,p,q,mode):
    path=f'{out}/{name}.png'
    if os.path.exists(path): return
    car.pose(**(q or {})); plain.pose(**(q or {})); cx=p['x']/2 if p else 0; cam.location=home+Vector((cx,0,0))
    hide(R,mode in('front','bare')); hide(C1,mode in('robot','shade','bare')); hide(P,mode not in('robot','shade','bare')); hide([slab],mode!='front')
    
    if p: r.pose(**p)                          # after hide: the pose itself decides on eyelids and mouth
    flag(R,is_holdout=mode=='car',visible_camera=mode!='shade'); flag(P,visible_camera=mode!='robot'); render(path); print(name,flush=True)
f_ride=robot.ride; jobs=[]
for i in range(16): jobs+=[(f'R_ride{i:02d}',*f_ride(i*6),'robot'),(f'C_ride{i:02d}',*f_ride(i*6),'car')]
for i in range(6): jobs.append((f'C_roll{i:02d}',*f_ride(0,i*15),'car'))
for nme in ('into','out'):
    for i,(f,a) in enumerate(SEQ[nme]):
        if nme=='into' or a<=CLEAR: jobs.append((f'R_{nme}{i:02d}',*f(a),'robot'))
jobs+=[('C_front',None,None,'front'),('shade',*f_ride(0),'shade'),('bare',f_ride(0)[0],{},'bare')]
for j in jobs[k::n]: shot(*j)
