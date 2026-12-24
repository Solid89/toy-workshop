"""The cars the robot drives, one for every neighbourhood, and the robot drawn without any car, so that he is stored once and fits them all.
python cars.py frames DIR part/parts [name...]: pictures for the map   python cars.py show DIR: portraits   python cars.py pack DIR: app/cars and app/art
A new car: a class with build(), walls and seat as in Base (everything he touches must stay where it is), and its line in CARS."""
import sys, os, math, json; HERE_ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE_)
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
        cop,brass,steel=metal('#c06a3c',.34),metal('#d8a548',.26),metal('#aab0b6',.3); plum=paint('#8656b8'); s.walls(plum); s.rim(cop,.085)
        for y in (-1,1):
            for x,R,n,m in ((-.52,.40,12,brass),(.17,.30,9,steel),(.66,.24,8,cop)): gear(R,n,.10,m,t,(x,y*(D/2+.03),Z+H*(.56 if x<.5 else .42)+(.06 if n==9 else 0)),tooth=.2,hole=.07,spokes=4 if R>.35 else 0,bevel=.015); cyl(.07,.14,cop,t,(x,y*(D/2+.05),Z+H*(.56 if x<.5 else .42)+(.06 if n==9 else 0)),(90,0,0),bevel=.015)
        for x in (-1,1):
            for y in (-.45,0,.45): ball(.06,brass,t,(x*(L/2+.0),y,Z+H*.75),sub=3)
        lathe([(0,0),(.15,0),(.15,.55),(.24,.80),(.25,.90),(.19,.92),(0,.90)],cop,t,(-.86,.40,Z+H-.02)); ring(.24,.03,brass,t,(-.86,.40,Z+H+.85))   # the game draws the smoke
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
CARS = dict(cart=Cart, spool=Spool, brick=Brick, cog=Cog, row=Row)          # in the order of the neighbourhoods
class Plain(Base):                                    # stands in for any car while the robot is drawn: the same tub in quiet colours
    def build(s,t,L,D,H,Z): s.walls(paint('#7d6a55',worn=0)); s.rim(metal('#c8923c')); s.frame(metal('#5d4a33',.5))
def every(o): return [o]+[q for c in o.children for q in every(c)]
def flag(objs, **k):
    for o in objs:
        for q in every(o):
            for a, v in k.items(): setattr(q, a, v)
def cross(t):                                         # one hop on the spot, seen from behind, on his way over the platform
    return robot.hop(robot.track(t,[(0,dict(robot.CROUCH,yaw=218,crouch=.12)),(.3,dict(robot.FLY,yaw=218)),(.75,dict(robot.FLY,yaw=218)),(1,dict(robot.CROUCH,yaw=218,crouch=.12))]),(0,0,0),(0,0,0),t,.75), None
def jobs():
    """(who, name, his pose, the car's, what is drawn). Headings past 90 degrees are the mirror image of those before."""
    out = [('bot', f'ride{i:02d}', *robot.ride(i*6), 'robot') for i in range(16)] + [('bot', f'cross{i:02d}', *cross(i/11), 'alone') for i in range(12)] + [('bot', 'seat', *robot.ride(0), 'shade'), ('bot', 'bare', robot.ride(0)[0], {}, 'bare')]
    for n in ('into', 'out'): out += [('bot', f'{n}{i:02d}', *f(a), 'alone' if n == 'out' and a > robot.CLEAR else 'robot') for i, (f, a) in enumerate(robot.SEQ[n])]
    for c in CARS: out += [(c, f'ride{i:02d}', *robot.ride(i*6), 'car') for i in range(16)] + [(c, f'roll{i:02d}', *robot.ride(0, i*15), 'car') for i in range(1, 6)] + [(c, f'rest{i:02d}', None, dict(spin=i*15), 'rest') for i in range(6)] + [(c, 'side', None, {}, 'front')]
    return out
def frames(out, part, only):
    k, n = map(int, part.split('/')); os.makedirs(out, exist_ok=True); todo = [j for j in jobs() if (not only or j[0] in only) and not os.path.exists(f'{out}/{j[0]}_{j[1]}.png')][k::n]
    for who in dict.fromkeys(j[0] for j in todo):
        reset(40); lights(even=True); x0,x1,y0,y1 = robot.BOX; w, h = x1-x0, y1-y0; e = rad(robot.ELEV); mid = (y0+y1)/2; cam = camera((0,mid*math.sin(e),mid*math.cos(e)),robot.ELEV,w,round(w*robot.PX),aspect=h/w); home = cam.location.copy()
        r, car = robot.Robot(), (Plain if who == 'bot' else CARS[who])(); R, C1 = r.parts(), [car.root]; slab = box((12,6,12),metal('#888888'),None,(0,2.4,0),r=.001); slab.is_holdout = True    # hides all but the near side
        for _, name, p, q, mode in [j for j in todo if j[0] == who]:
            hide(R, mode in ('front','bare','rest')); hide(C1, mode == 'alone'); hide([slab], mode != 'front')
            if p: r.pose(**p)                          # after hide: the pose decides on eyelids and mouth
            car.pose(**(q or {})); cx = 0 if not p else p['x'] if mode == 'alone' else p['x']/2; cam.location = home+Vector((cx,0,0))
            flag(R, is_holdout=mode == 'car', visible_camera=mode != 'shade'); flag(C1, visible_camera=mode != 'robot'); render(f'{out}/{who}_{name}.png'); print(who, name, flush=True)
def pack(src):
    """Sheets of trimmed pictures. Every picture: x, y, w, h, where the car's middle on the rail lies in it, his feet, whether the car is out of it;
    for those in which he gets in or out also how far the car dips, its tilt, how much of his shadow lies in it, and whether he is in front of it."""
    import numpy as np; from PIL import Image, ImageFilter; app = os.path.join(HERE_,'../../app'); os.makedirs(app+'/cars', exist_ok=True); PX, BOX, U = robot.PX, robot.BOX, 64; SE, CE = .5, math.cos(rad(30)); meta = json.load(open(app+'/art/frames.json')); all_ = jobs()
    read = lambda who, n: Image.open(f'{src}/{who}_{n}.png').convert('RGBA')
    def sheet(path, shots):
        cut = []
        for im, cx, foot, extra in shots: a = im.getchannel('A').point(lambda v: 255 if v > 5 else 0).getbbox(); cut.append((im.crop(a), [round((-cx-BOX[0])*PX-a[0],1), round(BOX[3]*PX-a[1],1), *foot], extra))
        W = 1400 if len(cut) > 1 else cut[0][0].width; x = y = h = 0; spots, out = [], []
        for c, at, extra in cut:
            if x and x+c.width+2 > W: x, y, h = 0, y+h+2, 0
            spots.append((x,y)); out.append([x,y,c.width,c.height,*at,*extra]); x += c.width+2; h = max(h,c.height)
        im = Image.new('RGBA',(W,y+h)); [im.paste(c[0],s) for c, s in zip(cut,spots)]; im.save(path, quality=86, method=6, alpha_quality=80); print(os.path.relpath(path,app), len(cut), im.size, os.path.getsize(path)); return out
    for n in ('ride','into','out','cross'):
        shots = []
        for who, name, p, q, mode in all_:
            if who != 'bot' or name[:-2] != n: continue
            foot = [round(p['x']*U,1), round(-p['y']*SE*U,1), round(p['z']*U,1)]; bare = mode == 'alone'; extra = [int(bare)]
            if n in ('into','out') and not bare: extra += [round(q.get('sink',0)*CE*U,2), round(rad(q.get('pitch',0)),4), round(max(0,1-(abs(p['x']-.3)+abs(p['z']-.5)+abs(p['y']))/.9),2), int(p['y'] < -.75)]
            shots.append((read(who,name), 0 if not p else p['x'] if bare else p['x']/2, foot, extra))
        meta[n] = sheet(f'{app}/art/bot_{n}.webp', shots)
    a, b = [np.asarray(read('bot',n)).astype(float) for n in ('seat','bare')]; lum = lambda v: v[...,:3].mean(2); k = np.where((a[...,3] > 250)&(b[...,3] > 250), np.clip(1-(lum(a)+4)/(lum(b)+4),0,.85), 0); sh = np.zeros(a.shape,np.uint8); sh[...,3] = (k*255).astype(np.uint8); meta['seat'] = sheet(f'{app}/art/bot_seat.webp', [(Image.fromarray(sh,'RGBA').filter(ImageFilter.GaussianBlur(1.2)), .15, [0,0,0], [0])])
    for i, c in enumerate(CARS):                       # ride 0-15, roll 16-20, rest 21-26, the near side 27
        shots = [(read(c,name), p['x']/2 if p else 0, [0,0,0], [0]) for who, name, p, q, mode in all_ if who == c]; meta[f'car{i+1}'] = sheet(f'{app}/art/bot_car1.webp' if not i else f'{app}/cars/car{i+1}.webp', shots)
    for old in ('roll','cart'): meta.pop(old, None); os.path.exists(f'{app}/art/bot_{old}.webp') and os.remove(f'{app}/art/bot_{old}.webp')
    json.dump(meta, open(app+'/art/frames.json','w'), separators=(',',':'))
if __name__ == '__main__':
    mode, out = sys.argv[1:3]
    if mode == 'frames': frames(out, sys.argv[3], sys.argv[4:])
    elif mode == 'pack': pack(out)
    else:                                             # each car with him in it, turned a little towards us
        os.makedirs(out, exist_ok=True)
        for name in sys.argv[3:] or CARS:
            reset(48); lights(even=False); camera((0,0,1.45),22,5.0,900,aspect=.92); r,c=robot.Robot(),CARS[name](); c.pose(yaw=-32,spin=10); a=rad(-32); x,y,z=robot.SEAT
            r.pose(**dict(robot.RIDE,yaw=58,headyaw=-34,look=(-.35,-.05),lean=4,x=x*math.cos(a),y=x*math.sin(a),z=z,mouth='grin',browa=-10,brow=.8,lh=(-1.05,-.3,1.95),lhd=(-.3,-.1,1),lc=.05)); render(f'{out}/{name}.png'); print(name,flush=True)
