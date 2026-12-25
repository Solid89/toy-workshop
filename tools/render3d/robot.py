"""The world-map robot and his cart, posed frame by frame. python robot.py out_dir test, or python robot.py out_dir part/parts [sequence...]"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit
sm = lambda t: (lambda t: t*t*(3-2*t))(max(0, min(1, t)))
mix = lambda a, b, t: a+(b-a)*t

class Robot:
    def __init__(s, parent=None):
        teal, red, orange = paint('#2f7d80'), paint('#a62c2a'), paint('#e8791c', rough=.28); brass, steel = metal('#c8923c'), metal('#9a968f', .38); cream, dark = glazed('#e9dcc0'), plain('#0a0808', .25, .5); brow = paint('#6b3a22', '#a5713d')
        s.m = dict(teal=teal, red=red, brass=brass, steel=steel, cream=cream, dark=dark)
        s.root = empty(parent); s.body = empty(s.root); s.hips = empty(s.body, (0,0,.82))
        # torso
        t = s.torso = empty(s.hips); box((1.0,.66,.84), red, t, (0,0,.42), r=.12, taper=(.9,.92))
        g = gear(.27, 9, .1, brass, t, (0,-.345,.42), tooth=.24, bevel=.02); cyl(.075,.09,brass,t,(0,-.40,.42),(90,0,0),bevel=.02); cyl(.03,.03,metal('#7a5520'),t,(0,-.45,.42),(90,0,0),bevel=.008)
        for x in (-.38,.38):
            for z in (.13,.70): ball(.05, brass, t, (x*(.93 if z < .4 else 1),-.325 if z > .4 else -.31,z), sub=3)
        box((.86,.6,.12), teal, t, (0,0,-.02), r=.05); cyl(.24,.2,steel,t,(0,0,.92)); ring(.24,.035,metal('#6d6a64',.4),t,(0,0,.92))
        for x in (-1,1): cyl(.24,.08,brass,t,(x*.5,0,.60),(0,90,0))
        # wind-up key on his back
        s.key = empty(t, (0,.34,.46)); cyl(.08,.62,brass,s.key,(0,.28,0),(90,0,0)); cyl(.12,.07,brass,s.key,(0,.05,0),(90,0,0))
        k = empty(s.key, (0,.62,0)); circ = lambda x,z,r,n=40,sg=1: [(x+math.cos(sg*2*math.pi*i/n)*r, z+math.sin(sg*2*math.pi*i/n)*r) for i in range(n)]
        for x in (-1,1): ring(.31,.095,brass,k,(x*.40,0,.0),(90,0,0))
        box((.3,.13,.2),brass,k,(0,0,0),r=.05)
        # head
        h = s.head = empty(t, (0,0,1.0)); box((1.5,1.16,1.22), teal, h, (0,0,.62), r=.2, seg=8)
        cyl(.33,.12,brass,h,(.0,0,1.27),bevel=.03); s.lamp = lathe([(.0,0),(.27,0),(.275,.1),(.25,.19),(.16,.25),(0,.27)], orange, h, (0,0,1.32), sub=1)
        for x in (-1,1): cyl(.36,.1,brass,h,(x*.78,.02,.62),(0,90,0)); ball((.13,.31,.31), red, h, (x*.86,.02,.62)); 
        for x in (-.62,.62):
            for z in (.14,1.09): ball(.05, brass, h, (x,-.555,z), sub=3)
        s.eyes = []
        for x in (-1,1):
            e = empty(h, (x*.33,-.55,.70)); ball((.27,.13,.33), cream, e); ring(.27,.022,metal('#5c4526',.5),e,(0,-.0,0),(90,0,0),(1.0,1.22,1))
            p = empty(e); ball((.125,.06,.155), dark, p, (0,-.098,0)); ball((.042,.02,.05), plain('#ffffff',.2), p, (-.035,-.152,.055), sub=3)
            lid = ball((.285,.145,.345), teal, e); lid.hide_render = True
            b = tube([(-.21,0,-.045),(0,-.02,.05),(.21,0,-.045)], .062, brow, h, radii=[.75,1.1,.75]); s.eyes.append(dict(e=e, p=p, lid=lid, brow=b, x=x))
        lathe([(0,0),(.115,.0),(.12,.03),(.03,.26),(0,.275)], red, h, (0,-.62,.33), sub=1)
        s.mouths = {}
        s.mouths['smile'] = [tube([(-.24,-.58,.255),(-.12,-.585,.185),(0,-.59,.165),(.12,-.585,.185),(.24,-.58,.255)], .026, dark, h)]
        pts = [(-.25,.27),(.25,.27)] + [(math.cos(a)*.25, .27+math.sin(a)*.22) for a in [-math.pi*i/20 for i in range(1,20)]]
        s.mouths['grin'] = [prism(pts, .06, dark, h, (0,-.57,0), bevel=.012), prism([(-.2,.262),(.2,.262),(.19,.215),(-.19,.215)], .07, cream, h, (0,-.575,0), bevel=.008)]
        s.mouths['oh'] = [ball((.09,.03,.11), dark, h, (0,-.585,.2))]
        # limbs, stretched between joints every frame
        s.arms = {}
        for k, x in (('l',-1),('r',1)):
            sh = ball(.215, teal, None); up = cyl(.115,1,steel,None,bevel=.0); el = ball(.135, brass, None, sub=4); fo = cyl(.17,1,teal,None,r2=.15,bevel=.0); cu = empty(None); ring(.165,.04,brass,cu); cyl(.16,.06,teal,cu)
            hand = empty(None); ball((.15,.15,.13), cream, hand, (0,0,.10)); fingers = []
            for i, a in enumerate((-.105,0,.105)):
                f1 = empty(hand, (a,0,.17)); capsule((0,0,0),(0,0,.11),.068,cream,f1); f2 = empty(f1, (0,0,.13)); capsule((0,0,0),(0,0,.09),.064,cream,f2); fingers.append((f1,f2,a))
            th = empty(hand, (-x*.13,-.02,.10)); capsule((0,0,0),(0,0,.15),.062,cream,th); s.arms[k] = dict(x=x, sh=sh, up=up, el=el, fo=fo, cu=cu, hand=hand, fingers=fingers, th=th)
        s.legs = {}
        for k, x in (('l',-1),('r',1)):
            up = cyl(.12,1,steel,None,bevel=0); kn = ball(.15, brass, None, sub=4); lo = cyl(.135,1,teal,None,bevel=0); ft = empty(None); box((.40,.62,.24), red, ft, (0,-.10,.12), r=.1); box((.42,.64,.07), metal('#7f5a28',.5), ft, (0,-.10,.035), r=.03); ring(.15,.04,brass,ft,(0,.02,.25)); s.legs[k] = dict(x=x, up=up, kn=kn, lo=lo, ft=ft)
    def parts(s): return [s.root] + [v for a in (*s.arms.values(), *s.legs.values()) for v in a.values() if hasattr(v, 'children')]
    def pose(s, x=0, y=0, z=0, yaw=0, lean=0, tilt=0, crouch=0, squash=0, headyaw=0, headpitch=0, headroll=0, look=(0,0), brow=0, browa=0, blink=0, mouth='smile', key=0,
             lh=(-.86,-.12,.62), rh=(.86,-.12,.62), lhd=(0,0,-1), rhd=(0,0,-1), lc=.35, rc=.35, lf=(-.26,0,0), rf=(.26,0,0), lfp=0, rfp=0, ltw=0, rtw=0, world_hands=False):
        """lh/rh: wrist targets, measured in body space from the feet (or world space); lf/rf: feet, relative to the ground under him before z is added."""
        s.root.location = (x, y, z); s.root.rotation_euler = (0, 0, rad(yaw)); q = 1-squash; s.body.scale = (1+squash*.45, 1+squash*.45, q)
        s.hips.location = (0, 0, .82-crouch); s.hips.rotation_euler = (rad(lean), rad(tilt), 0); s.key.rotation_euler = (0, rad(key), 0)
        s.head.rotation_euler = (rad(headpitch), rad(headroll), rad(headyaw))
        for e in s.eyes:
            e['p'].location = (look[0]*.095, abs(look[0])*.012+abs(look[1])*.012, look[1]*.12); e['lid'].hide_render = blink < .5; e['p'].scale = (1,1,1)
            e['brow'].location = (e['x']*.33, -.60, 1.075+brow*.05); hide([e['brow']], math.cos(rad(yaw+headyaw)) < -.25); e['brow'].rotation_euler = (0, rad(-e['x']*browa), 0)
        for n, objs in s.mouths.items(): hide(objs, n != mouth)
        C_ = kit.C; C_.view_layer.update()
        root, torso = s.root.matrix_world, s.torso.matrix_world
        def stretch(o, a, b):
            d = b-a; o.matrix_world = Matrix.Translation((a+b)/2) @ d.to_track_quat('Z','Y').to_matrix().to_4x4() @ Matrix.Diagonal((1,1,max(.01,d.length),1))
        def bend(a, b, l1, l2, hint):
            d = b-a; L = min(d.length, (l1+l2)*.999); u = d.normalized() if d.length > 1e-6 else Vector((0,0,-1)); b = a+u*L; c = (l1*l1-l2*l2+L*L)/(2*L) if L > 1e-6 else 0; hgt = math.sqrt(max(0, l1*l1-c*c)); h = hint-u*hint.dot(u); h = h.normalized() if h.length > 1e-6 else Vector((0,1,0)); return a+u*c+h*hgt, b
        R3 = root.to_3x3().normalized()
        for k, (t, dr, curl, tw) in {'l':(lh,lhd,lc,ltw),'r':(rh,rhd,rc,rtw)}.items():
            a = s.arms[k]; S = torso @ Vector((a['x']*.62, 0, .60)); W = Vector(t) if world_hands else root @ (Vector(t) - Vector((0,0,crouch*.9)));
            E, W = bend(S, W, .46, .46, R3 @ Vector((a['x']*.8,.45,-.55))); a['sh'].matrix_world = Matrix.Translation(S); stretch(a['up'], S, E); a['el'].matrix_world = Matrix.Translation(E); stretch(a['fo'], E, W)
            f = (W-E).normalized(); a['cu'].matrix_world = Matrix.Translation(W) @ f.to_track_quat('Z','Y').to_matrix().to_4x4()
            d = (Vector(dr) if world_hands else R3 @ Vector(dr)).normalized(); dz = (R3.inverted() @ d).z      # raised palms face forward, level ones face down, hanging ones face his side
            palm = R3 @ Vector((-a['x']*.7*max(0,-dz), .5*max(0,-dz)-max(0,dz), -(1-abs(dz)))); Y = -(palm - d*palm.dot(d)).normalized(); X = Y.cross(d); a['hand'].matrix_world = Matrix.Translation(W) @ Matrix((X, Y, d)).transposed().to_4x4() @ Matrix.Rotation(rad(tw), 4, 'Z')
            for f1, f2, off in a['fingers']: f1.rotation_euler = (rad(85*curl), 0, 0); f1.rotation_euler.y = off*(1.6*(1-curl)); f2.rotation_euler = (rad(95*curl), 0, 0)
            a['th'].rotation_euler = (rad(30*curl), rad(-a['x']*(62-34*curl)), 0)
        hips = s.hips.matrix_world
        for k, (t, p) in {'l':(lf,lfp),'r':(rf,rfp)}.items():
            a = s.legs[k]; H = hips @ Vector((a['x']*.24, 0, -.05)); F = root @ Vector(t); an = F + R3 @ (Matrix.Rotation(rad(p),3,'X') @ Vector((0,.02,.27))); K, an2 = bend(H, an, .30, .30, R3 @ Vector((a['x']*.25,-1,0)))
            stretch(a['up'], H, K); a['kn'].matrix_world = Matrix.Translation(K); stretch(a['lo'], K, an2); a['ft'].matrix_world = Matrix.Translation(an2 - R3 @ (Matrix.Rotation(rad(p),3,'X') @ Vector((0,.02,.27)))) @ (R3 @ Matrix.Rotation(rad(p),3,'X') @ Matrix.Rotation(rad(a['x']*9),3,'Z')).to_4x4()

class Cart:
    L, D, H, Z = 2.0, 1.5, .78, .42       # length, depth, height, floor above the rail
    def __init__(s):
        red, brass, dark = paint('#b2322a'), metal('#c8923c'), plain('#3a1512', .7); L, D, H, Z = s.L, s.D, s.H, s.Z
        s.root = empty(); s.tub = empty(s.root); t = s.tub
        def wall(w, loc, rot): box((w,.09,H+.04), red, t, loc, rot, r=.035); 
        for y in (-1,1): wall(L-.02, (0,y*(D/2-.08),Z+H/2), (y*9,0,0))
        for x in (-1,1): box((.09,D-.04,H+.04), red, t, (x*(L/2-.08),0,Z+H/2), (0,-x*-9,0), r=.035)
        box((L-.25,D-.25,.09), dark, t, (0,0,Z+.06), r=.02)
        top = Z+H+.03; a, b = L/2+.02, D/2+.02; tube([(-a,-b,top),(a,-b,top),(a,b,top),(-a,b,top)], .075, brass, t, closed=True, smooth=False)
        for x in (-a,a):
            for y in (-b,b): ball(.098, brass, t, (x,y,top), sub=4)
        for y in (-1,1):
            for x in (-.6,0,.6): ball(.062, brass, t, (x,y*(D/2-.01),Z+H*.62), sub=3)
            box((L*.8,.05,.09), brass, t, (0,y*(D/2-.045-.0),Z+H*.28), r=.02)
        for x in (-1,1):
            for y in (-.42,.42): ball(.062, brass, t, (x*(L/2-.01),y,Z+H*.62), sub=3)
        box((L*.82,.5,.12), metal('#5d4a33',.5), s.root, (0,0,.36), r=.03)
        s.wheels = []
        for x in (-.58,.58):
            cyl(.05,1.25,metal('#6d6a64'),s.root,(x,0,.32),(90,0,0))
            for y in (-.56,.56): w = empty(s.root, (x,y,.32)); gear(.32,12,.1,brass,w,tooth=.13,hole=.06,spokes=4,bevel=.015); cyl(.09,.16,brass,w,rot=(90,0,0),bevel=.02); s.wheels.append(w)
        for x in (-1,1): cyl(.07,.2,brass,s.root,(x*(L/2+.02),0,.36),(0,90,0)); ball((.05,.13,.13),brass,s.root,(x*(L/2+.13),0,.36),sub=4)
    def pose(s, x=0, y=0, z=0, yaw=0, roll=0, pitch=0, spin=0, sink=0):
        s.root.location = (x,y,z); s.root.rotation_euler = (0,0,rad(yaw)); s.tub.rotation_euler = (rad(roll),rad(pitch),0); s.tub.location = (0,0,-sink)
        for w in s.wheels: w.rotation_euler = (0,rad(spin),0)

# ----- choreography -----
# One unit is 64 stage units on the map. The cart's middle on the rail is the origin. Medals sit 174 stage units from a waiting cart.
MEDAL = 174/64; SIDE = 140/64; NEAR = 60/64/math.sin(math.radians(30))    # he waits beside the medal, a little nearer than the track
HERE, SEAT = (0,0,0), (.30,0,.50)
FROM = (SIDE-MEDAL, -NEAR, 0)                    # where he waits, seen from the cart that has rolled up behind him
TOP, SPOT = (MEDAL,0,.05), (MEDAL+SIDE,-NEAR,0)  # the medal ahead of an arriving cart, and his place beside it
REST = dict(yaw=-26, lh=(-.80,-.30,.86), lhd=(.35,-.35,-1), lc=.55, rh=(.84,-.18,.80), rhd=(-.1,-.25,-1), rc=.45, look=(-.1,-.1), browa=-9, headyaw=4)
def blend(a, b, t):
    out = {}
    for k in {**a, **b}:
        u, v = a.get(k, DEF.get(k)), b.get(k, DEF.get(k)); out[k] = (u if t < .5 else v) if isinstance(u, str) else tuple(mix(p, q, t) for p, q in zip(u, v)) if isinstance(u, (tuple, list)) else mix(u, v, t)
    return out
import inspect; DEF = {k:v.default for k, v in inspect.signature(Robot.pose).parameters.items() if k != 's'}
def track(t, keys, e=sm):
    """keys: [(time, pose)...]; eases from one to the next."""
    for (t0, a), (t1, b) in zip(keys, keys[1:]):
        if t <= t1: return blend(a, b, e((t-t0)/(t1-t0)))
    return dict(keys[-1][1])
at = lambda p, **k: dict(x=p[0], y=p[1], z=p[2], **k)

def idle(t):                                   # a loop: breathes, waves, looks up the line, blinks; the key keeps turning
    b = math.sin(2*math.pi*t*2); hi = dict(REST, lh=(-1.12,-.42,2.05), lhd=(-.18,-.1,1), lc=.04, look=(.05,-.12), mouth='grin', brow=.9, headroll=-7, tilt=-4, headyaw=14); up = dict(REST, headyaw=30, headpitch=-8, look=(.75,.55), brow=.6, headroll=5, tilt=3)
    p = track(t, [(0,REST),(.10,REST),(.20,hi),(.46,hi),(.56,REST),(.64,REST),(.72,up),(.86,up),(.96,REST),(1,REST)])
    if .20 <= t <= .46: w = math.sin(2*math.pi*(t-.2)/.26*2.5); x, y, z = p['lh']; p['lh'] = (x+.15*w, y, z-.03*abs(w)); p['lhd'] = (-.18+.42*w, -.1, 1)
    p.update(crouch=.018+.018*b, key=180*t, blink=1 if any(abs(t-k) < .012 for k in (.055,.60,.90)) else 0); p.update(at(HERE)); return p, None
CROUCH = dict(crouch=.24, squash=.07, lean=24, lh=(-.72,.42,.62), rh=(.72,.42,.62), lhd=(0,.5,-1), rhd=(0,.5,-1), headpitch=-14)
RIDE = dict(yaw=90, lean=9, lh=(-.42,-.80,.80), rh=(.42,-.80,.80), lhd=(0,-1,-.5), rhd=(0,-1,-.5), lc=.95, rc=.95, browa=-8, brow=.5, mouth='grin')
FLY = dict(lh=(-1.05,-.25,2.0), rh=(1.05,-.25,2.0), lhd=(-.4,-.1,1), rhd=(.4,-.1,1), lc=.05, rc=.05, mouth='grin', brow=1, browa=-10, squash=-.05, lean=8)
SIT = dict(RIDE, headyaw=-34, look=(-.4,-.1))
def seat(p): x, y, z = SEAT; return dict(p, x=x, y=y, z=z)
def hop(p, a, b, t, high):
    p.update(x=mix(a[0],b[0],t), y=mix(a[1],b[1],t), z=mix(a[2],b[2],t)+4*high*t*(1-t)); tuck = math.sin(math.pi*t)
    p['lf'] = (-.26,-.08*tuck,.30*tuck); p['rf'] = (.26,.12*tuck,.20*tuck); p['lfp'] = 24*tuck; p['rfp'] = 30*tuck; return p
def ready(t):                                  # hears the cart, watches it roll up behind him, turns to it and crouches
    p = track(t, [(0,REST),(.20,dict(REST,yaw=-34,headyaw=-38,look=(-.7,0),brow=.9,mouth='oh',squash=-.04)),(.52,dict(REST,yaw=20,headyaw=20,look=(.4,.1),brow=.9,mouth='grin')),(.80,dict(CROUCH,yaw=112,look=(.2,.1),mouth='grin',crouch=.10,lean=10)),(1,dict(CROUCH,yaw=126,mouth='grin'))]); p.update(at(HERE)); return p, None
def into(t):
    if t < .56: u = t/.56; return hop(track(u, [(0,dict(CROUCH,yaw=126,mouth='grin')),(.25,dict(FLY,yaw=122)),(.7,dict(FLY,yaw=96)),(1,dict(FLY,yaw=90,lh=(-.7,-.6,1.5),rh=(.7,-.6,1.5),squash=0))]), FROM, SEAT, u, 1.15), {}
    u = (t-.56)/.44; w = math.exp(-u*4)*math.cos(u*11); p = track(u, [(0,dict(RIDE,lh=(-.7,-.6,1.5),rh=(.7,-.6,1.5),lc=.2,rc=.2)),(.3,dict(RIDE,crouch=.16,squash=.10,headpitch=10)),(.65,dict(RIDE,squash=-.02)),(1,SIT)])
    return seat(p), dict(sink=.10*w*min(1,u*8), pitch=5*w*min(1,u*8))
def ride(a, spin=None):                        # a: heading in degrees, 0 right, 90 away, 180 left. Hands up on the climb.
    k = sm((min(a,180-a)-30)/28); s = -1 if a <= 90 else 1; side = abs(math.cos(rad(a)))
    p = blend(dict(RIDE, headyaw=s*34*side, look=(s*.4*side,-.1)), dict(FLY, yaw=90, lean=-4, squash=0, headpitch=-6), k); p['yaw'] = 90+a; c, d = math.cos(rad(a)), math.sin(rad(a)); x, y, z = SEAT; p.update(x=x*c, y=x*d, z=z, key=a*4)
    return p, dict(yaw=a, spin=(a*7 if spin is None else spin), roll=0)
LEAVE = .30                                    # the moment his feet leave the cart, in the arrival below
def out(t):                                    # brakes, stands, leaps to the medal, cheers on it, and hops down to his place
    if t < LEAVE:
        u = t/LEAVE; p = seat(track(u, [(0,SIT),(.28,dict(SIT,lean=24,headpitch=8,mouth='oh')),(.60,dict(SIT,lean=-2,lc=.3,rc=.3,lh=(-.7,-.5,1.0),rh=(.7,-.5,1.0))),(1,dict(CROUCH,yaw=84,headyaw=-20,mouth='grin'))]))
        return p, dict(pitch=6*math.exp(-u*4)*math.sin(u*12))
    if t < .50: u = (t-LEAVE)/(.50-LEAVE); return hop(track(u, [(0,dict(CROUCH,yaw=84,headyaw=-20,mouth='grin')),(.25,dict(FLY,yaw=74)),(1,dict(FLY,yaw=20,squash=0,lean=2))]), SEAT, TOP, u, 1.15), dict(sink=-.05*math.sin(u*9)*math.exp(-u*3))
    if t < .76: u = (t-.50)/.26; p = track(u, [(0,dict(FLY,yaw=20,squash=0,lean=2)),(.22,dict(FLY,yaw=6,crouch=.22,squash=.13,lean=12,lh=(-1.1,-.3,1.2),rh=(1.1,-.3,1.2))),(.48,dict(FLY,yaw=0,squash=-.06,lean=-3)),(.74,dict(FLY,yaw=0,lean=-3,headroll=7)),(1,dict(CROUCH,yaw=14,mouth='grin',crouch=.18))]); p.update(at(TOP)); return p, {}
    if t < .90: u = (t-.76)/.14; return hop(track(u, [(0,dict(CROUCH,yaw=14,mouth='grin',crouch=.18)),(.3,dict(FLY,yaw=6)),(1,dict(FLY,yaw=-14,squash=0,lh=(-1.1,-.3,1.4),rh=(1.1,-.3,1.4)))]), TOP, SPOT, u, .62), {}
    u = (t-.90)/.10; p = track(u, [(0,dict(FLY,yaw=-14,squash=0,lh=(-1.1,-.3,1.4),rh=(1.1,-.3,1.4))),(.4,dict(REST,crouch=.16,squash=.10,lean=8,mouth='grin')),(1,REST)]); p.update(at(SPOT)); return p, {}
# ----- when he is tapped: each starts and ends in his resting pose -----
LAUGH = dict(REST, lh=(-.34,-.66,1.02), rh=(.40,-.64,1.00), lhd=(.8,-.1,.1), rhd=(-.8,-.1,.1), lc=.3, rc=.3, mouth='grin', brow=.9, browa=-12, look=(0,.1))
def joy(t):                                    # jumps for joy, twice
    j = lambda p, u, high: (p.update(z=4*high*u*(1-u), lf=(-.26,-.10*math.sin(math.pi*u),.26*math.sin(math.pi*u)), rf=(.26,.12*math.sin(math.pi*u),.18*math.sin(math.pi*u)), lfp=22*math.sin(math.pi*u), rfp=28*math.sin(math.pi*u)), p)[1]
    F = dict(FLY, yaw=-10, lean=-2, squash=0); C1 = dict(CROUCH, yaw=-12, mouth='grin', crouch=.20)
    p = track(t, [(0,REST),(.13,C1),(.20,F),(.40,F),(.50,C1),(.57,dict(F,headroll=8)),(.77,dict(F,headroll=-6)),(.86,dict(REST,crouch=.14,squash=.08,mouth='grin')),(1,REST)])
    if .16 < t < .46: p = j(p, (t-.16)/.30, .62)
    elif .53 < t < .83: p = j(p, (t-.53)/.30, .78)
    x, y, z = HERE; p.update(x=x, y=y, z=z+p.get('z', 0)); return p, None
def giggle(t):                                 # ticklish: holds his middle and shakes
    k = sm(t/.18)*(1-sm((t-.80)/.20)); w = math.sin(2*math.pi*t*7)*k; p = blend(REST, LAUGH, k); p.update(tilt=p.get('tilt',0)+5*w, headroll=-9*w, crouch=.05*k+.03*abs(w), squash=.03*abs(w), yaw=mix(-26,-8,k), blink=1 if .22 < t < .74 and int(t*14)%4 != 3 else 0, headpitch=-6*k); p.update(at(HERE)); return p, None
def dance(t):                                  # a full turn with his hands in the air
    k = sm(t/.14)*(1-sm((t-.86)/.14)); b = math.sin(2*math.pi*t*4); D = dict(FLY, lh=(-1.02,-.30,2.0+.25*b), rh=(1.02,-.30,2.0-.25*b), squash=0, lean=0)
    p = blend(REST, D, k); p.update(yaw=-26+360*sm((t-.08)/.84), crouch=(.07+.06*b)*k, headroll=8*b*k, tilt=5*b*k, key=720*t, mouth='grin'); p.update(at(HERE)); return p, None
TAPS = dict(joy=26, giggle=24, dance=28)
IDLES, OUT, CLEAR = 120, 54, .42                # past CLEAR he is well away from the cart, so it is drawn on its own again
SEQ = dict(idle=[(idle, i/IDLES) for i in range(IDLES)], ready=[(ready, i/19) for i in range(20)], into=[(into, i/19) for i in range(20)], ride=[(ride, i*6) for i in range(31)], roll=[(lambda a: ride(0, a), i*15) for i in range(6)], out=[(out, i/(OUT-1)) for i in range(OUT)], **{n:[(f, i/(TAPS[n]-1)) for i in range(TAPS[n])] for n, f in (('joy',joy),('giggle',giggle),('dance',dance))})
PX, BOX, ELEV = 80, (-2.3, 2.3, -1.75, 4.45), 30  # pixels per unit; left, right, bottom, top of the frame in units, around a point that follows him

def main():
    out_, names = sys.argv[1], sys.argv[2:]; os.makedirs(out_, exist_ok=True); test = 'test' in names; reset(40 if not test else 20); lights(even=True)
    x0, x1, y0, y1 = BOX; w, h = x1-x0, y1-y0; e = rad(ELEV); mid = (y0+y1)/2; cam = camera((0, mid*math.sin(e), mid*math.cos(e)), ELEV, w, round(w*PX), aspect=h/w); home = cam.location.copy()
    r, c = Robot(), Cart(); robot, cart = r.parts(), [c.root]; log = open(f'{out_}/frames{names[0].split("/")[0]}.txt', 'a')
    def shot(name, p, q):
        """p: his pose or None, q: the cart's or None. The file name carries how far the view moved along the track."""
        path = f'{out_}/{name}.png'
        if os.path.exists(path): return
        hide(robot, p is None); hide(cart, q is None)
        if p: r.pose(**p)
        if q is not None: c.pose(**q)
        cx = 0 if not p else p['x'] if q is None else p['x']/2; cam.location = home+Vector((cx,0,0)); render(path); log.write(f'{name} {cx:.5f}\n'); log.flush()
    def job(n, i):
        f, a = SEQ[n][i]; p, q = f(a)
        if n == 'idle' or n in TAPS or (n == 'out' and a > CLEAR): q = None
        shot(f'{n}{i:02d}', p, q)
    jobs = [('ready',4),('into',19),('out',19),('out',36),('idle',14)] if test else [(n, i) for n in names[1:] or SEQ for i in range(len(SEQ[n]))]
    if not test: part, of = [int(v) for v in names[0].split('/')]; jobs = jobs[part::of]
    for j in jobs: job(*j)
    if not test and part == 0 and not names[1:]:                  # the empty cart: at rest and rolling
        for i in range(6): shot(f'cart{i:02d}', None, dict(spin=i*15))
if __name__ == '__main__': main()
