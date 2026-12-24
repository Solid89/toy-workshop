import sys, os, math; sys.path.insert(0,'/home/user/tw35/repo/tools/render3d')
from kit import *
import kit, robot
from robot import Cart
def button(c, r, par, loc, rot=(90,0,0), dark='#2a1410'):
    b=empty(par,loc,rot); cyl(r,.07,paint(c,worn=0),b,bevel=.025); ring(r*.80,.02,paint(c,worn=0),b,(0,0,.03))
    for i in range(4): a=math.pi/4+i*math.pi/2; cyl(r*.13,.02,plain(dark),b,(math.cos(a)*r*.33,math.sin(a)*r*.33,.035),bevel=0,n=20)
class Base(Cart):
    def __init__(s):
        s.root=empty(); s.tub=empty(s.root); s.wheels=[]; box((s.L-.25,s.D-.25,.09),plain('#3a1512',.7),s.tub,(0,0,s.Z+.06),r=.02); s.build(s.tub,s.L,s.D,s.H,s.Z)
    def walls(s,mat,r=.035):
        L,D,H,Z=s.L,s.D,s.H,s.Z
        for y in (-1,1): box((L-.02,.09,H+.04),mat,s.tub,(0,y*(D/2-.08),Z+H/2),(y*9,0,0),r=r)
        for x in (-1,1): box((.09,D-.04,H+.04),mat,s.tub,(x*(L/2-.08),0,Z+H/2),(0,x*9,0),r=r)
    def rim(s,mat,r=.075,knobs=True):
        a,b,top=s.L/2+.02,s.D/2+.02,s.Z+s.H+.03; tube([(-a,-b,top),(a,-b,top),(a,b,top),(-a,b,top)],r,mat,s.tub,closed=True,smooth=False)
        for x in (-a,a):
            for y in (-b,b): ball(r*1.3,mat,s.tub,(x,y,top),sub=4)
    def frame(s,mat): box((s.L*.82,.5,.12),mat,s.root,(0,0,.36),r=.03)
class Spool(Base):                                    # Spool Street: a streetcar on two spools of thread, with a needle for its pole
    def build(s,t,L,D,H,Z):
        teal,cream,brass,red=paint('#1d8a86'),paint('#f0dfb8',worn=.0),metal('#d09a42'),paint('#c2352d'); w=wood('#d69a58','#96602c')
        s.walls(teal); s.rim(brass)
        for y in (-1,1):
            box((L-.16,.05,.40),cream,t,(0,y*(D/2-.015),Z+H*.60),(y*9,0,0),r=.02)
            for x,c in zip((-.60,0,.60),('#d23b32','#f0b429','#2f6fc4')): button(c,.175,t,(x,y*(D/2+.022),Z+H*.60),(y*-90+(9 if y>0 else 9)*0,0,0) if y>0 else (90,0,0))
            box((L*.86,.05,.07),brass,t,(0,y*(D/2-.06),Z+H*.16),r=.02)
        for x in (-1,1):
            box((.05,D-.18,.40),cream,t,(x*(L/2-.015),0,Z+H*.60),(0,x*9,0),r=.02); cyl(.17,.12,brass,t,(x*(L/2+.07),0,Z+H*.62),(0,90,0)); ball((.06,.13,.13),glow('#ffe6a0',2.2),t,(x*(L/2+.13),0,Z+H*.62),sub=4)
        # rounded platforms at both ends, like a tram's
        for x in (-1,1): cyl(.62,.10,teal,s.root,(x*.74,0,.40),bevel=.03); ring(.60,.035,brass,s.root,(x*.74,0,.44))
        s.frame(metal('#5d4a33',.5))
        for x,c in ((-.56,'#c2352d'),(.56,'#e8a21f')):
            q=empty(s.root,(x,0,.33)); cyl(.21,1.0,paint(c,worn=0),q,rot=(90,0,0),bevel=.0)
            for i in range(17): ring(.215,.032,paint(c,worn=0),q,(0,(i-8)*.058,0),(90,0,0))
            for y in (-1,1): cyl(.34,.13,w,q,(0,y*.60,0),(90,0,0),bevel=.04); cyl(.10,.17,plain('#4a2812',.6),q,(0,y*.60,0),(90,0,0),bevel=.01); [cyl(.035,.15,plain('#8a5528',.6),q,(math.cos(a)*.22,y*.60,math.sin(a)*.22),(90,0,0),bevel=0,n=20) for a in [k*math.pi/2 for k in range(4)]]
            s.wheels.append(q)
        steel=metal('#d8dde2',.18); base=(-.98,0,1.24); tip=(-1.62,0,2.75); cyl(.10,.16,brass,t,(-.98,0,1.26)); tube([base,tip],.05,steel,t,radii=[1.15,.55]); d=empty(t,(-1.70,0,2.94),(0,-23,0)); ring(.10,.032,steel,d,(0,0,0),(90,0,0),(.62,1.5,1))
        tube([(-1.69,.0,2.92),(-1.95,-.05,2.6),(-1.80,-.1,2.1),(-1.98,-.05,1.65),(-1.72,0,1.3),(-1.40,-.02,1.0),(-1.02,0,.98)],.028,paint('#d23b32',worn=0),t)
class Brick(Base):                                    # Block Yard: built from bricks
    def build(s,t,L,D,H,Z):
        P=lambda c: plain(c,.22,.6); cols=['#d8342c','#2f6fd0','#f2b51d','#2fa04c','#ef7d1a','#8a49b8']
        for row in range(2):
            z=Z+.21+row*.40
            for y in (-1,1):
                xs=[(-.67,.62),(0,.66),(.67,.62)] if row else [(-.5,.96),(.5,.96)]
                for i,(x,w) in enumerate(xs): c=cols[(i*2+row*3+(y>0))%6]; box((w,.20,.39),P(c),t,(x,y*(D/2-.06),z),r=.03,seg=3); [cyl(.10,.10,P(c),t,(x+k*.26-(.13 if w<.8 else .39),y*(D/2-.06),z+.23),bevel=.015,n=28) for k in range(2 if w<.8 else 4) if row]
            for x in (-1,1): c=cols[(row*2+(x>0)+1)%6]; box((.20,D-.30,.39),P(c),t,(x*(L/2-.06),0,z),r=.03,seg=3); row and [cyl(.10,.10,P(c),t,(x*(L/2-.06),k*.3,z+.23),bevel=.015,n=28) for k in (-1,0,1)]
        box((.12,.5,.16),P('#f6f1e4'),t,(L/2+.08,0,Z+.45),r=.03); [ball(.11,glow('#ffe6a0',2.2),t,(L/2+.13,y*.40,Z+.5),sub=4) for y in (-1,1)]
        s.frame(P('#4b5560'))
        for x in (-.58,.58):
            for y in (-.60,.60): w=empty(s.root,(x,y,.34)); cyl(.34,.22,plain('#1b1d20',.55),w,rot=(90,0,0),bevel=.07); cyl(.19,.25,P('#f2b51d'),w,rot=(90,0,0),bevel=.02); [cyl(.045,.28,P('#d8342c'),w,(math.cos(a)*.11,0,math.sin(a)*.11),(90,0,0),bevel=.01,n=20) for a in (0,math.pi/2,math.pi,-math.pi/2)]; s.wheels.append(w)
class Cog(Base):                                      # Cog Corner: copper boiler plate, gears turning on its sides
    def build(s,t,L,D,H,Z):
        cop,brass,steel=metal('#c06a3c',.34),metal('#d8a548',.26),metal('#aab0b6',.3); plum=paint('#54386e'); s.walls(plum); s.rim(cop,.085)
        for y in (-1,1):
            for x,R,n,m in ((-.52,.40,12,brass),(.17,.30,9,steel),(.66,.24,8,cop)): gear(R,n,.10,m,t,(x,y*(D/2+.03),Z+H*(.56 if x<.5 else .42)+(.06 if n==9 else 0)),tooth=.2,hole=.07,spokes=4 if R>.35 else 0,bevel=.015); cyl(.07,.14,cop,t,(x,y*(D/2+.05),Z+H*(.56 if x<.5 else .42)+(.06 if n==9 else 0)),(90,0,0),bevel=.015)
        for x in (-1,1):
            for y in (-.45,0,.45): ball(.06,brass,t,(x*(L/2+.0),y,Z+H*.75),sub=3)
        lathe([(0,0),(.15,0),(.15,.55),(.24,.80),(.25,.90),(.19,.92),(0,.90)],cop,t,(-.86,.40,Z+H-.02)); ring(.24,.03,brass,t,(-.86,.40,Z+H+.85)); [ball(r,plain('#f2f4f6',.8),t,(-.86+dx,.40,z),sub=4) for r,dx,z in ((.17,-.06,2.32),(.22,-.26,2.62),(.27,-.52,3.0))]
        cyl(.20,.12,brass,t,(L/2+.05,0,Z+.5),(0,90,0)); ball((.06,.15,.15),glow('#ffe6a0',2.2),t,(L/2+.11,0,Z+.5),sub=4); s.frame(steel)
        for x in (-.58,.58):
            for y in (-.56,.56): w=empty(s.root,(x,y,.34)); gear(.36,14,.14,cop,w,tooth=.13,hole=.06,spokes=5,bevel=.015); cyl(.10,.2,brass,w,rot=(90,0,0),bevel=.02); s.wheels.append(w)
def star(R,n=5): return [(math.sin(i*math.pi/n)*(R*.48 if i%2 else R),math.cos(i*math.pi/n)*(R*.48 if i%2 else R)) for i in range(2*n)][::-1]
class Row(Base):                                      # Toymaker's Row: a parade coach
    def build(s,t,L,D,H,Z):
        blue,gold,red,white=paint('#27479c',worn=0),metal('#efc24e',.2),paint('#c9283a',worn=0),paint('#fbf3df',worn=0); s.walls(blue); s.rim(gold,.08)
        for y in (-1,1):
            for x in (-.62,0,.62): prism(star(.21),.06,paint('#f2c12e',worn=0),t,(x,y*(D/2+.02),Z+H*.50),bevel=.015)
            for i in range(8): ball((.125,.05,.11),red if i%2 else white,t,(-.875+i*.25,y*(D/2+.02),Z+H-.06),sub=4)
        for x in (-1,1):
            for i in range(5): ball((.05,.14,.11),red if i%2 else white,t,(x*(L/2+.02),-.54+i*.27,Z+H-.06),sub=4)
        for y in (-1,1): ball((.10,.26,.17),red,t,(L/2+.10,y*.23,Z+.46),(y*18,0,0)); tube([(L/2+.08,y*.05,Z+.42),(L/2+.12,y*.22,Z+.16)],.06,red,t)
        ball((.13,.11,.12),gold,t,(L/2+.15,0,Z+.46),sub=4)
        for i in range(9): cyl(.055,.16,red if i%2 else white,t,(-.98,0,1.30+i*.155),bevel=.0)
        prism([(0,0),(0,.52),(-.78,.26)],.04,red,t,(-1.0,0,2.12),bevel=.01); prism(star(.20),.10,paint('#f2c12e',worn=0),t,(-.98,0,2.86),bevel=.02); s.frame(gold)
        for x in (-.58,.58):
            for y in (-.60,.60):
                w=empty(s.root,(x,y,.36)); ring(.32,.06,red,w,rot=(90,0,0)); [tube([(0,0,0),(math.cos(a)*.3,0,math.sin(a)*.3)],.032,gold,w,caps=False) for a in [k*math.pi/4 for k in range(8)]]; ball(.10,gold,w,sub=4); s.wheels.append(w)
CARS=dict(cart=Cart,spool=Spool,brick=Brick,cog=Cog,row=Row)
if __name__=='__main__':
    mode,out=sys.argv[1:3]; os.makedirs(out,exist_ok=True)
    if mode=='show':                                  # each car with him in it, turned a little towards us
        for name in sys.argv[3:] or CARS:
            reset(48); lights(even=False); camera((0,0,1.45),22,5.0,900,aspect=.92); r,c=robot.Robot(),CARS[name](); c.pose(yaw=-32,spin=10); a=rad(-32); x,y,z=robot.SEAT
            r.pose(**dict(robot.RIDE,yaw=58,headyaw=-34,look=(-.35,-.05),lean=4,x=x*math.cos(a),y=x*math.sin(a),z=z,mouth='grin',browa=-10,brow=.8,lh=(-1.05,-.3,1.95),lhd=(-.3,-.1,1),lc=.05)); render(f'{out}/{name}.png'); print(name,flush=True)
    elif mode=='side':
        for name in sys.argv[3:] or CARS: reset(24); lights(even=True); camera((0,0,1.2),30,4.6,460); c=CARS[name](); c.pose(); render(f'{out}/{name}_side.png')
    else:                                             # frames for the map
        def cross(t):                                 # one hop in place, seen from behind, on his way over the platform
            p=robot.hop(robot.track(t,[(0,dict(robot.CROUCH,yaw=218,crouch=.12)),(.3,dict(robot.FLY,yaw=218)),(.75,dict(robot.FLY,yaw=218)),(1,dict(robot.CROUCH,yaw=218,crouch=.12))]),(0,0,0),(0,0,0),t,.75); return p,None
        S_=robot.SEQ; robot.SEQ={**{n:S_[n] for n in ('into','ride','roll')},'out':[q for q in S_['out'] if q[1]<=robot.CLEAR],'cross':[(cross,i/11) for i in range(12)]}; robot.TAPS['cross']=12; robot.Cart=Spool; sys.argv=['x',out,sys.argv[3]]; robot.main()
