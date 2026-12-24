"""Every frame of the moving mock-up: act.py first step size samples [end]"""
import sys, math, os; sys.path.insert(0,'/home/user/tw35/repo/tools/render3d')
from kit import *
import kit, robot as R
sm=lambda t:(lambda t:t*t*(3-2*t))(max(0,min(1,t)))
FPS=20
UP=dict(lh=(-1.15,-.4,2.75),lhd=(-.3,-.1,1),rh=(1.15,-.4,2.75),rhd=(.3,-.1,1),lc=.05,rc=.05)
BASE=dict(yaw=10,headyaw=6,headroll=0,headpitch=0,lh=(-.80,-.30,.86),lhd=(.1,-.35,-1),lc=.5,rh=(.84,-.18,.80),rhd=(-.1,-.25,-1),rc=.45,look=(.1,-.05),brow=.3,browa=0,tilt=0,lean=0,crouch=0,squash=0,z=0,x=0,mouth='smile',blink=0,key=0)
def P(**k): return {**BASE,**k}
def mixp(a,b,t):
    o={}
    for k in BASE:
        u,v=a[k],b[k]
        if k in('mouth','blink'): o[k]=v if t>.5 else u
        elif isinstance(u,tuple): o[k]=tuple(p+(q-p)*t for p,q in zip(u,v))
        else: o[k]=u+(v-u)*t
    return o
S=math.sin; T=math.tau
def idle(t): return P(crouch=.02+.02*S(t*3),headroll=2*S(t*1.7),look=(.55*sm((t-.5)*4)-.9*sm((t-1.5)*4),-.05),headyaw=6+10*sm((t-.5)*3)-20*sm((t-1.5)*3),blink=float(.95<t<1.1 or 2.2<t<2.33))
def watch(t,b): # b: how far along the block is, 0..1
    return P(yaw=22,headyaw=16,headroll=-4,headpitch=3+5*S(b*3),look=(.95,.45-.75*b),brow=.6,browa=4,mouth='oh' if .25<b<.95 else 'smile',rh=(1.10,-.62,1.55-.35*b),rhd=(.8,-.5,.25-.3*b),rc=.12,crouch=.03,lean=3,blink=0)
def cheer(t):
    h=abs(S(t*T*1.15)); return P(**UP,z=.30*h,crouch=.10*(1-h),squash=.05*(1-h),yaw=6,headyaw=6*S(t*7),headroll=7*S(t*T*1.15),look=(.1,.25),brow=1,browa=-6,mouth='grin',tilt=4*S(t*7))
def giggle(t):
    w=S(t*T*4); return P(lh=(-.42,-.62,1.22),lhd=(.7,-.2,-.3),lc=.4,rh=(.42,-.62,1.12),rhd=(-.7,-.2,-.3),rc=.4,headroll=9*S(t*T*1.4),tilt=3*w,crouch=.06+.03*w,blink=1.0,brow=.8,browa=-8,mouth='grin',headpitch=-6,yaw=4)
def worry(t):
    w=S(t*T*7); return P(yaw=8,headyaw=2+1.6*w,headroll=2*w,headpitch=-7,lh=(-.98,-.70,1.98),lhd=(.35,-.1,1),lc=.25,rh=(.98,-.70,1.98),rhd=(-.35,-.1,1),rc=.25,look=(.15+.05*w,.85),brow=1.0,browa=-16,mouth='oh',crouch=.10,x=.012*w,tilt=1.2*w)
def dance(t):
    b=t*T*1.05; s=S(b); return P(yaw=16*s,tilt=8*s,headroll=-9*s,headyaw=4,lh=(-1.05,-.5,1.9+.75*max(0,s)),lhd=(-.25,-.1,1),lc=.1,rh=(1.05,-.5,1.9+.75*max(0,-s)),rhd=(.25,-.1,1),rc=.1,z=.10*abs(S(b)),crouch=.09*abs(math.cos(b)),look=(.0,.05),brow=1,browa=-6,mouth='grin',key=t*200)
# start second, length, what he does
SEG=[(0,2.6,lambda t:idle(t)),(2.6,2.9,lambda t:watch(t,sm((t-.5)/1.9))),(5.5,2.2,cheer),(7.7,.7,lambda t:P(look=(-.2,0))),(8.4,1.9,giggle),(10.3,3.0,worry),(13.3,2.9,dance)]
END=16.2
def pose(t):
    i=max(k for k,s in enumerate(SEG) if t>=s[0]); a,l,f=SEG[i]; p=f(t-a)
    if i and t-a<.3: pa,pl,pf=SEG[i-1]; p=mixp(pf(pl+(t-a)),p,sm((t-a)/.3))
    return p
STILLS={'freeze':P(yaw=0,headroll=4,lh=(.34,-.66,1.30),lhd=(.8,-.1,.4),lc=.45,rh=(-.34,-.66,1.42),rhd=(-.8,-.1,.4),rc=.45,crouch=.12,brow=.4,browa=-14,look=(0,-.1),mouth='oh'),
 'lose':P(yaw=6,headpitch=17,headroll=-6,lean=9,crouch=.07,lh=(-.70,-.42,.70),lhd=(.1,-.3,-1),lc=.25,rh=(.72,-.40,.68),rhd=(-.1,-.3,-1),rc=.25,look=(0,-.65),brow=.5,browa=-20,mouth='sad'),
 'hammer':P(yaw=6,headroll=7,lh=(-.98,-.6,2.05),lhd=(.5,-.1,.9),lc=.2,rh=(.98,-.6,2.05),rhd=(-.5,-.1,.9),rc=.2,brow=.5,browa=10,blink=1.0,mouth='oh',crouch=.13)}
if __name__=='__main__':
    out='/tmp/claude-0/s/609696677324/scratchpad/ipadmock/f/'; os.makedirs(out,exist_ok=True); mode=sys.argv[1]; size,spp=int(sys.argv[3]),int(sys.argv[4])
    reset(spp); kit.C.scene.render.threads_mode='FIXED'; kit.C.scene.render.threads=int(os.environ.get('TH','1')); kit.C.scene.render.use_persistent_data=True
    lights(); area((0,-7,2.2),(0,0,2.0),4,150,(1,.95,.9)); r=R.Robot(); r.parts(); m=r.m
    r.mouths['sad']=[tube([(-.2,-.58,.165),(-.1,-.585,.225),(0,-.59,.245),(.1,-.585,.225),(.2,-.58,.165)],.026,m['dark'],r.head)]
    shut=[tube([(-.17,-.17,-.05),(-.09,-.175,.03),(0,-.18,.055),(.09,-.175,.03),(.17,-.17,-.05)],.024,m['dark'],e['e']) for e in r.eyes]
    old=r.pose
    def act(**p):
        old(**p); c=p['blink']>=.5
        hide(shut,not c); [setattr(q,"hide_render",not c) for o in shut for q in o.children_recursive]; [setattr(o,"location",(0,0 if c else .3,0)) for o in shut]
        for e in r.eyes:
            for o in e['p'].children: o.hide_render=c
    r.pose=act
    camera((0,0,1.72),6,4.4,size)
    if mode=="time":
        import time
        for t in (3.9,6,9,11.5,14): u=time.time(); r.pose(**pose(t)); render(out+"t_%s.png"%t); print(t,round(time.time()-u,1))
    elif mode=="stills":
        for n,p in STILLS.items(): r.pose(**p); render(out+'s_'+n+'.png')
    else:
        a,b=int(mode),int(sys.argv[2])
        for i in range(a,round(END*FPS),b):
            q=out+'%04d.png'%i
            if os.path.exists(q): continue
            r.pose(**pose(i/FPS)); render(q+'.tmp.png'); os.rename(q+'.tmp.png',q)
