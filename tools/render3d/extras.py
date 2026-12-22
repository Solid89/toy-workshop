"""Clay collectibles, hunt toys, chest, wheel, gift, hearts and bookcase. python extras.py out_dir scale name... (no names: all)"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit
pi = math.pi; cos, sin = math.cos, math.sin
RED, BLUE, GREEN, YELLOW, PURPLE, ORANGE = '#d8383c', '#2467cf', '#2fa45a', '#f6b21f', '#8d3aa0', '#f2791f'
CREAM, PINK, BROWN, SKY, MINT, INK = '#f6e7c8', '#f48fa5', '#7a4526', '#6ab8ea', '#8fd9b6', '#1a1210'
ink = lambda: plain(INK, .18, .6)
def eye(p, x, y, z, r=.085, look=0):
    ball((r,r*.7,r*1.15), ink(), p, (x,y,z), sub=4); ball(r*.33, plain('#ffffff',.2), p, (x-r*.28,y-r*.62,z+r*.5), sub=3)
def spot(p, c, x, y, z, r, flat=.3): ball((r,r*flat,r), clay(c), p, (x,y,z), sub=4)
def smile(p, x, y, z, w, d, r=.022): tube([(x-w,y+.05*w,z),(x-w*.5,y,z-d*.75),(x,y,z-d),(x+w*.5,y,z-d*.75),(x+w,y+.05*w,z)], r, ink(), p)

def duck():
    r = empty(rot=(0,0,-34)); y, o = clay(YELLOW), clay(ORANGE)
    merge([ball((.66,.84,.56),y,None,(0,.05,.62)), ball((.24,.30,.22),y,None,(0,.80,.92),(-35,0,0)), ball((.36,.36,.36),y,None,(0,-.34,1.02)), ball((.50,.48,.47),y,None,(0,-.42,1.46))], y, .035, 7, r)
    for x in (-1,1): w = ball((.13,.44,.28),clay('#ffc63a'),r,(x*.63,.10,.70),(14,0,x*8)); ball((.24,.33,.075),o,r,(x*.30,-.34,.07)); eye(r,x*.20,-.86,1.56,.082); spot(r,PINK,x*.35,-.79,1.38,.08)
    ball((.25,.29,.075),o,r,(0,-.98,1.40),(-8,0,0)); ball((.19,.22,.06),clay('#d9601a'),r,(0,-.92,1.31),(12,0,0))
    tube([(0,-.42,1.92),(.05,-.40,2.05),(.16,-.42,2.10)],.05,y,r); b = clay(BLUE); ball((.20,.09,.13),b,r,(-.17,-.80,1.02),(0,-18,0)); ball((.20,.09,.13),b,r,(.17,-.80,1.02),(0,18,0)); ball(.085,clay(RED),r,(0,-.86,1.02))
def turtle():
    r = empty(rot=(0,0,-40)); g, d, l = clay('#8ccf5a'), clay('#2f8a55'), clay('#f3cf62')
    lathe([(0,.40),(.78,.40),(.86,.46),(.84,.60),(.76,.80),(.58,1.05),(.32,1.22),(0,1.28)], d, r, (0,.12,0), sub=2); ring(.80,.10,l,r,(0,.12,.47))
    for a, z, q in [(0,1.27,.22)]+[(i*60+30,1.00,.19) for i in range(6)]:
        k = 0 if z > 1.2 else .60; n = Vector((cos(rad(a))*k, sin(rad(a))*k, .75 if k else 1)); o = ball((q,q,.06),clay('#5fc07a'),r,(n.x,n.y+.12,z)); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = n.to_track_quat('Z','Y')
    for x in (-1,1):
        for y0 in (-.42,.66): ball((.24,.27,.27),g,r,(x*.60,y0,.24))
    merge([ball((.38,.40,.38),g,None,(0,-1.02,.98)), capsule((0,-.55,.50),(0,-.95,.86),.22,g)], g, .03, 6, r); ball((.10,.2,.09),g,r,(0,.98,.36))
    for x in (-1,1): eye(r,x*.17,-1.36,1.08,.085); spot(r,PINK,x*.29,-1.30,.92,.07)
    smile(r,0,-1.41,.93,.12,.07)
def bunny():
    r = empty(rot=(0,0,-22)); w, p = clay('#f3e6d6'), clay(PINK)
    merge([ball((.56,.52,.60),w,None,(0,.08,.62)), ball((.52,.48,.48),w,None,(0,-.06,1.42))]+[tube([(x*.20,.02,1.75),(x*.27,.05,2.15),(x*(.34 if x < 0 else .50),.02,2.48)],.15,w,radii=[.9,1.15,.7]) for x in (-1,1)], w, .035, 6, r)
    for x in (-1,1):
        tube([(x*.205,-.12,1.92),(x*.265,-.10,2.15),(x*(.325 if x < 0 else .455),-.12,2.38)],.075,p,r,radii=[.7,1.1,.6]); ball((.22,.36,.15),w,r,(x*.30,-.38,.14)); spot(r,PINK,x*.30,-.73,.16,.09); eye(r,x*.19,-.50,1.52,.08); spot(r,PINK,x*.33,-.42,1.34,.085)
    ball((.075,.05,.055),p,r,(0,-.55,1.40)); smile(r,-.06,-.53,1.33,.06,.045,.018); smile(r,.06,-.53,1.33,.06,.045,.018); ball((.055,.03,.065),clay('#ffffff'),r,(0,-.52,1.235),sub=3); ball(.2,w,r,(0,.62,.5))
    c = empty(r,(.10,-.62,.72),(0,38,0)); lathe([(0,-.42),(.06,-.38),(.14,.0),(.17,.22),(.12,.32),(0,.34)],clay(ORANGE),c,sub=1); [tube([(0,0,.3),(x*.5,0,.45),(x,0,.58)],.04,clay(GREEN),c) for x in (-.12,0,.12)]
    for x, h in ((-1,(-.02,-.58,.62)),(1,(.24,-.56,.86))): capsule((x*.46,-.18,.84),h,.13,w,r)
def elephant():
    r = empty(rot=(0,0,-30)); g, p = clay('#7f9fc4'), clay('#f3a7b4')
    merge([ball((.66,.80,.60),g,None,(0,.22,.88)), ball((.54,.50,.52),g,None,(0,-.52,1.38)), tube([(0,-.92,1.30),(0,-1.20,1.02),(0,-1.46,.98),(0,-1.60,1.22),(0,-1.52,1.44)],.17,g,radii=[1.25,1,.82,.72,.66])]+[capsule((x*.36,y,.62),(x*.38,y,.20),.23,g) for x in (-1,1) for y in (-.22,.66)], g, .035, 6, r)
    for x in (-1,1):
        ball((.42,.09,.48),g,r,(x*.72,-.36,1.44),(8,0,x*24)); ball((.30,.06,.35),p,r,(x*.74,-.44,1.43),(8,0,x*24)); eye(r,x*.23,-.98,1.52,.08); spot(r,PINK,x*.37,-.92,1.32,.08); tube([(x*.20,-1.0,1.18),(x*.24,-1.16,1.10),(x*.25,-1.26,1.17)],.05,clay(CREAM),r,radii=[1,.8,.5])
        for y in (-.22,.66): [ball((.065,.04,.05),clay(CREAM),r,(x*.38+k*.12,y-.22+abs(k)*.03,.07),sub=3) for k in (-1,0,1)]
    tube([(0,1.0,1.0),(0,1.16,.86),(.04,1.18,.66)],.045,g,r)
    ball((.30,.30,.07),clay(RED),r,(0,-.44,1.90)); lathe([(0,0),(.22,0),(.19,.26),(0,.28)],clay(RED),r,(0,-.44,1.93),sub=1); ring(.215,.035,clay(YELLOW),r,(0,-.44,1.97))
def rocket():
    r = empty(loc=(.05,0,.12),rot=(0,20,0)); w, d = clay(CREAM), clay(RED)
    lathe([(0,.30),(.34,.32),(.46,.55),(.54,.95),(.52,1.40),(.42,1.78)], w, r, sub=2); lathe([(.44,1.74),(.40,1.88),(.28,2.16),(.12,2.42),(0,2.50)], d, r, sub=2); ring(.44,.055,clay(YELLOW),r,(0,0,1.76)); lathe([(0,.14),(.30,.14),(.36,.30),(.30,.38),(0,.38)],clay('#5b6b7c'),r,sub=1)
    ring(.21,.065,clay(YELLOW),r,(0,-.50,1.26),(90,0,0)); ball((.19,.08,.19),clay(SKY),r,(0,-.50,1.26)); ball((.05,.02,.05),plain('#ffffff',.2),r,(-.07,-.575,1.34),sub=3); ring(.50,.05,clay(BLUE),r,(0,0,.66))
    fin = [(0,.0),(.10,.34),(.0,.62),(-.12,.62),(-.12,.05)]
    for a in (20,160,270): f = empty(r,(0,0,.18),(0,0,a)); prism([(.40,.10),(.86,-.14),(.90,.16),(.72,.52),(.46,.72)],.17,d,f,bevel=.07)
    for q, c, z in ((.27,ORANGE,-.02),(.17,YELLOW,-.0)): lathe([(0,-.52*q/.27),(q*.45,-.30),(q,.02),(q*.8,.16),(0,.18)],clay(c),r,(0,-(.27-q)*1.3,z),sub=2)
    for x, y, z, q in ((-.62,-.1,.10,.18),(-.86,.05,.02,.13),(.36,-.2,-.06,.16)): ball((q*1.2,q,q*.9),clay('#ffffff'),None,(x,y,z+.08))
def sailboat():
    r = empty(rot=(0,0,-18)); h = clay(BLUE)
    prism([(-1.05,.72),(-.86,.30),(-.62,.10),(.60,.10),(.94,.34),(1.18,.76)],.62,h,r,bevel=.14,seg=6); prism([(-1.10,.80),(-1.04,.66),(1.14,.70),(1.22,.84)],.70,clay(CREAM),r,bevel=.05); capsule((.08,0,.6),(.08,0,2.36),.07,clay(BROWN),r)
    prism([(-.02,.95),(-.02,2.22),(-.40,1.62),(-.92,.98)],.16,clay(CREAM),r,bevel=.075); prism([(.20,.95),(.20,2.02),(.56,1.56),(.90,.97)],.16,clay(RED),r,bevel=.075); prism([(.08,2.30),(.08,2.56),(.42,2.43)],.07,clay(YELLOW),r,bevel=.03)
    for x in (-.45,0,.45): ring(.10,.035,clay(YELLOW),r,(x,-.31,.44),(90,0,0)); ball((.085,.04,.085),clay(SKY),r,(x,-.32,.44),sub=4)
    ball((.13,.05,.13),clay(ORANGE),r,(-.34,-.09,1.34),sub=4)
    for i, x in enumerate((-1.1,-.72,-.34,.04,.42,.80,1.18)): ball((.27,.42,.17+.03*(i%2)),clay(SKY if i%2 else '#3f93da'),r,(x,-.10,.08))
def train():
    r = empty(rot=(0,0,-42)); g, d, y = clay(GREEN), clay(RED), clay(YELLOW)
    box((.86,1.95,.20),clay('#3a4a5c'),r,(0,0,.40),r=.08); cyl(.42,1.10,g,r,(0,-.36,.90),(90,0,0),bevel=.08); cyl(.45,.12,y,r,(0,-.90,.90),(90,0,0),bevel=.05); cyl(.33,.10,clay('#26303a'),r,(0,-.95,.90),(90,0,0),bevel=.04); ring(.43,.045,y,r,(0,-.30,.90),(90,0,0))
    box((.94,.74,1.05),d,r,(0,.58,1.0),r=.11); box((1.14,.94,.15),clay(BLUE),r,(0,.58,1.60),r=.07)
    for x in (-1,1): box((.05,.40,.36),clay(CREAM),r,(x*.465,.58,1.18),r=.04)
    lathe([(0,0),(.13,0),(.13,.28),(.24,.42),(.22,.50),(0,.50)],clay('#26303a'),r,(0,-.66,1.26),sub=1); ball((.15,.15,.16),y,r,(0,-.18,1.34))
    for x in (-1,1):
        for v, q in ((-.60,.25),(-.06,.25),(.62,.33)): cyl(q,.15,y,r,(x*.47,v,q+.02),(0,90,0),bevel=.05); cyl(q*.45,.20,d,r,(x*.49,v,q+.02),(0,90,0),bevel=.04)
        eye(r,x*.14,-1.01,.98,.075); spot(r,PINK,x*.24,-1.0,.82,.06)
        capsule((x*.55,-.60,.26),(x*.55,-.06,.26),.045,clay(CREAM),r)
    smile(r,0,-1.015,.84,.11,.075); prism([(-.44,.10),(.44,.10),(.30,.40),(-.30,.40)],.16,d,r,(0,-1.02,0),(-20,0,0),bevel=.05)
    for x, v, z, q in ((.05,-.62,1.98,.19),(.20,-.44,2.20,.24),(.05,-.20,2.42,.20)): ball((q*1.15,q,q*.9),clay('#ffffff'),r,(x,v,z))
def balloon():
    r = empty(loc=(0,0,.05),rot=(0,0,8)); cs = [clay(RED),clay(YELLOW),clay(BLUE),clay(YELLOW)]
    for i in range(12): a = 2*pi*i/12; e = empty(r,(0,0,1.72),(0,0,math.degrees(a))); lathe_pts = [(cos(t)*.0,sin(t)) for t in (0,1)]; tube([(.10,0,.84),(.46,0,.66),(.66,0,.22),(.60,0,-.24),(.36,0,-.62),(.17,0,-.82)],.20,cs[i%4],e,radii=[.5,.95,1.12,1.08,.8,.5])
    ball((.60,.60,.78),clay(YELLOW),r,(0,0,1.70)); ball((.16,.16,.09),clay(RED),r,(0,0,2.58)); ring(.20,.05,clay(BROWN),r,(0,0,.88))
    for x in (-1,1):
        for v in (-1,1): capsule((x*.16,v*.16,.88),(x*.22,v*.22,.46),.026,clay(BROWN),r)
    b = clay('#b97a3e'); lathe([(0,.04),(.24,.04),(.30,.16),(.32,.44),(.27,.46),(0,.40)],b,r,sub=1); [ring(.305+.004*i,.035,clay('#8a5428') if i%2 else b,r,(0,0,.14+i*.09)) for i in range(4)]
    for x in (-1,1): ball((.10,.10,.12),clay('#c9a36a'),r,(x*.35,-.10,.26))
def cupcake():
    r = empty(); w = clay(SKY)
    lathe([(.0,.04),(.50,.04),(.56,.10),(.66,.46),(.76,.86),(.70,.90),(0,.88)],w,r,n=144,warp=lambda a,q,z:q*(1+.055*cos(a*18)) if q > .3 else q)
    pts, radii = [], []
    for i in range(64): t = i/63; a = t*2*pi*3.6; R = .60*(1-t)**.85+.02; pts.append((cos(a)*R,sin(a)*R,.98+.98*t)); radii.append(1.15-.62*t)
    p = clay(PINK); tube(pts,.235,p,r,radii=radii); lathe([(0,.86),(.62,.88),(.46,1.3),(.2,1.7),(0,1.8)],p,r)
    ball(.18,clay(RED),r,(0,-.02,2.14)); tube([(0,0,2.28),(.05,0,2.44),(.16,0,2.52)],.025,clay('#3f6b2a'),r); cs = [YELLOW,BLUE,GREEN,PURPLE,'#ffffff']
    for i in range(30): t = (i*.7549)%1; a = i*2.4; z = 1.0+.80*t; R = (.60*(1-t)**.85)+.255*(1.15-.62*t); e = empty(r,(cos(a)*R,sin(a)*R,z),(i*71%180,i*37%180,i*53%180)); capsule((-.055,0,0),(.055,0,0),.028,clay(cs[i%5]),e)
def donut():
    r = empty(loc=(0,0,1.02),rot=(58,0,0)); ring(.66,.38,clay('#d99a54'),r); p = clay('#ee6f9c')
    bpy.ops.mesh.primitive_torus_add(major_radius=.66,minor_radius=.405,major_segments=144,minor_segments=40); o = kit.C.object; import bmesh; bm = bmesh.new(); bm.from_mesh(o.data)
    kill = [v for v in bm.verts if v.co.z < (-.02+.09*sin(math.atan2(v.co.y,v.co.x)*7)+.05*sin(math.atan2(v.co.y,v.co.x)*11+1))]; bmesh.ops.delete(bm,geom=kill,context='VERTS'); bm.to_mesh(o.data); bm.free(); s = o.modifiers.new('s','SOLIDIFY'); s.thickness = .055; s.offset = 1; q = o.modifiers.new('q','SMOOTH'); q.iterations = 6; q.factor = .5; kit._done(o,p,r)
    cs = [YELLOW,BLUE,GREEN,PURPLE,'#ffffff',RED]
    for i in range(44): a = i*2.39996; f = (i*.7549)%1*1.9-.95; R = .66+sin(f)*.475; z = cos(f)*.475; e = empty(r,(cos(a)*R,sin(a)*R,z),(0,math.degrees(f)*cos(a)*.7,i*67%180)); capsule((-.07,0,0),(.07,0,0),.034,clay(cs[i%6]),e)
def icecream():
    r = empty(rot=(0,8,0)); c = clay('#d9974a')
    lathe([(0,0),(.05,.02),(.24,.52),(.47,1.12),(.50,1.20),(.42,1.22),(0,1.18)],c,r,sub=1)
    for s in (-1,1):
        for k in range(8): b = k*2*pi/8; tube([(cos(b+s*t*1.7)*(.05+.44*t),sin(b+s*t*1.7)*(.05+.44*t),.04+1.10*t) for t in (0,.2,.4,.6,.8,1)],.026,clay('#a8662a'),r)
    for col, z, q in ((PINK,1.40,.56),(MINT,1.98,.47)):
        m = clay(col); lumpy(ball((q,q,q*.92),m,r,(0,0,z),sub=6),.07,.22)
        for i in range(11): a = i*2*pi/11; k = .13+.05*(i*7%3); ball((k,k,k*(1+.5*(i%3 == 0))),m,r,(cos(a)*q*.86,sin(a)*q*.86,z-q*.46-.05*(i%3 == 0)))
    ball(.15,clay(RED),r,(-.05,-.02,2.52)); tube([(-.05,0,2.64),(0,0,2.80),(.12,0,2.88)],.024,clay('#3f6b2a'),r); capsule((.24,.05,2.2),(.44,.05,2.80),.075,clay('#b06a30'),r)
    for i in range(16): a = i*2.4; f = .35+(i*.7549%1)*.9; e = empty(r,(cos(a)*sin(f)*.49,sin(a)*sin(f)*.49,1.98+cos(f)*.45),(0,40,i*67)); capsule((-.05,0,0),(.05,0,0),.027,clay([YELLOW,RED,BLUE,PURPLE][i%4]),e)
def lollipop():
    r = empty(loc=(0,0,0),rot=(0,10,0)); capsule((0,0,.02),(0,0,1.1),.075,clay('#ffffff'),r); d = empty(r,(0,0,1.66)); cols = [clay(RED),clay(CREAM)]
    for k in (0,1): tube([(cos(t*2*pi*2.3+k*pi)*(.04+.70*t),-.02*0,sin(t*2*pi*2.3+k*pi)*(.04+.70*t)) for t in [i/46 for i in range(47)]],.165,cols[k],d,radii=[.55+.45*min(1,i/16) for i in range(47)])
    b = clay(BLUE); [ball((.24,.10,.15),b,r,(x*.21,-.10,.86),(0,x*20,0)) for x in (-1,1)]; ball(.10,b,r,(0,-.15,.86)); [capsule((x*.05,-.10,.80),(x*.20,-.08,.48),.055,b,r) for x in (-1,1)]
def car():
    r = empty(rot=(0,0,-38)); d = clay(RED)
    merge([box((1.05,2.05,.50),d,None,(0,0,.56),r=.20), box((.86,1.05,.56),d,None,(0,.14,.98),r=.20)], d, .035, 7, r); s = clay('#a9ddf5')
    box((.68,.10,.32),s,r,(0,-.40,1.03),(-24,0,0),r=.05); box((.68,.10,.30),s,r,(0,.67,1.03),(20,0,0),r=.05)
    for x in (-1,1):
        box((.10,.70,.30),s,r,(x*.42,.14,1.03),(0,x*6,0),r=.05); ball((.13,.09,.13),clay(YELLOW),r,(x*.33,-1.02,.62)); ball((.09,.06,.07),clay(ORANGE),r,(x*.36,1.02,.62))
        for v in (-.60,.62): cyl(.31,.22,clay('#2b2f36'),r,(x*.50,v,.31),(0,90,0),bevel=.08); cyl(.16,.26,clay(CREAM),r,(x*.50,v,.31),(0,90,0),bevel=.05)
    capsule((-.42,-1.03,.36),(.42,-1.03,.36),.075,clay(CREAM),r); capsule((-.42,1.03,.36),(.42,1.03,.36),.075,clay(CREAM),r); box((.24,2.02,.03),clay(CREAM),r,(0,0,.80),r=.012); cyl(.22,.05,clay(CREAM),r,(0,.14,1.27),bevel=.02)
def button():
    r = empty(loc=(0,0,.95),rot=(66,0,14)); b = clay(BLUE); cyl(.92,.26,b,r,bevel=.11,seg=6,n=96); ring(.76,.13,clay('#3f86ea'),r,(0,0,.12)); cyl(.60,.05,clay('#1d55b0'),r,(0,0,.125),bevel=.02)
    for x in (-1,1):
        for y in (-1,1): cyl(.115,.03,plain('#071226',.6),r,(x*.21,y*.21,.150),bevel=.008); ring(.125,.035,clay('#3f86ea'),r,(x*.21,y*.21,.155))
    t = clay(CREAM); [tube([(s*.21,.21,.10),(s*.12,.12,.215),(-s*.12,-.12,.215),(-s*.21,-.21,.10)],.052,t,r) for s in (-1,1)]
def gift(which='all'):
    r = empty(rot=(0,0,-24)); t, o = clay('#1f8f8c'), clay(ORANGE)
    if which in ('all','box'):
        box((1.42,1.42,1.06),t,r,(0,0,.54),r=.09)
        for a in (0,90): box((.30,1.50,1.02),o,r,(0,0,.53),(0,0,a),r=.05)
        for i in range(9): ball((.06,.03,.06),clay(CREAM),r,((-.52,-.32,.36,.54,-.44,.40,.56,-.56,.32)[i],-.71,(.24,.70,.30,.78,.48,.56,.50,.84,.86)[i]),sub=3)
        if which == 'box': box((1.30,1.30,.04),plain('#062322',.8),r,(0,0,1.075),r=.01)
    if which in ('all','lid'):
        l = empty(r,(0,0,1.12)); box((1.58,1.58,.34),clay('#27a5a0'),l,(0,0,.06),r=.09)
        for a in (0,90): box((.32,1.64,.37),o,l,(0,0,.06),(0,0,a),r=.05)
        for x in (-1,1): tube([(x*.05,0,.26),(x*.34,-.05,.62),(x*.66,-.06,.60),(x*.60,-.04,.34),(x*.05,0,.26)],.115,o,l,radii=[.8,1.1,1.15,1.1,.8]); tube([(x*.05,-.06,.26),(x*.30,-.44,.30),(x*.44,-.72,.26)],.10,o,l,radii=[.8,1.05,1])
        ball((.19,.17,.15),clay('#ffa13d'),l,(0,-.03,.31))
def wheel():
    P = [RED,'#f3b01c',BLUE,GREEN,PURPLE,'#ef7a1d','#17a0ab','#e0508a']; n = 8
    for i in range(n):
        a0, a1 = 2*pi*i/n-pi/n+.012, 2*pi*(i+1)/n-pi/n-.012; pts = [(cos(a0+(a1-a0)*k/20)*1.86*1, sin(a0+(a1-a0)*k/20)*1.86) for k in range(21)]; pts = [(cos((a0+a1)/2)*.10, sin((a0+a1)/2)*.10)]+pts
        prism([(-sin(math.atan2(y,x))*math.hypot(x,y), cos(math.atan2(y,x))*math.hypot(x,y)) for x, y in pts][::-1], .16, paint(P[i],worn=0,rough=.3), None, (0,0,0), bevel=.045)
    cyl(1.9,.06,plain('#1b0f08',.7),None,(0,.10,0),(90,0,0)); br = metal('#c8923c',.28); ring(1.98,.17,br,None,rot=(90,0,0)); ring(1.80,.045,br,None,(0,-.09,0),(90,0,0))
    for i in range(16): a = 2*pi*(i+.5)/16; ball((.085,.085,.085),glow('#ffe9b0',.9),None,(cos(a)*1.98,-.16,sin(a)*1.98),sub=4)
    for i in range(n): a = 2*pi*(i+.5)/n; cyl(.055,.22,br,None,(cos(a)*1.72,-.12,sin(a)*1.72),(90,0,0),bevel=.02)
    lathe([(0,0),(.44,0),(.46,.08),(.38,.16),(.30,.18),(0,.18)],br,None,(0,-.06,0),(90,0,0),sub=1); lathe([(0,0),(.27,0),(.27,.06),(.18,.18),(0,.22)],paint(RED,worn=0,rough=.2),None,(0,-.22,0),(90,0,0),sub=2)
def pointer():
    br = metal('#c8923c',.28); prism([(-.34,.62),(.34,.62),(.40,.40),(0,-.62),(-.40,.40)],.26,br,None,bevel=.07); prism([(-.23,.51),(.23,.51),(.26,.37),(0,-.38),(-.26,.37)],.32,paint(RED,worn=0,rough=.2),None,bevel=.07); lathe([(0,0),(.13,0),(.13,.05),(.07,.10),(0,.11)],br,None,(0,-.15,.32),(90,0,0),sub=1)
def heart_shape(k=1, n=72):
    return [(k*.0585*16*sin(t)**3, k*.0585*(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))+.10*k) for t in [2*pi*(i+.5)/n for i in range(n)]]
def heart(empty_=False):
    line = heart_shape(.90); back = plain('#2a1a10',.6)
    def pillow(k, depth, y, mat, steps=14):      # the outline drawn in towards its middle while it swells forward
        out = [[(x*q, y-depth*math.sqrt(max(0,1-q**2.6)), z*q+.06*(1-q)) for x, z in heart_shape(k)] for q in [1-(i/steps)**1.25 for i in range(steps)]]+[[(0,y-depth,.06)]*72]
        vs = [v for ring_ in out for v in ring_]; n = 72; fs = [(a*n+b, a*n+(b+1)%n, (a+1)*n+(b+1)%n, (a+1)*n+b) for a in range(len(out)-1) for b in range(n)]
        me = bpy.data.meshes.new('h'); me.from_pydata(vs, [], fs); me.validate(); me.update(); o = bpy.data.objects.new('h', me); kit.C.collection.objects.link(o); s = o.modifiers.new('w','WELD'); s.merge_threshold = .002; q = o.modifiers.new('q','SMOOTH'); q.iterations = 3; q.factor = .4; return kit._done(o, mat)
    tube([(x,0,z) for x, z in line], .115, metal('#d09a40',.24), closed=True, smooth=False, caps=False); pillow(.90,.03,.05,back)
    if empty_: pillow(.84,-.10,-.02,plain('#0e3034',.5)); return
    pillow(.90,.42,-.02,paint('#dd1f2c',worn=0,rough=.14))
def chest(open_=0):
    r = empty(rot=(0,0,-20)); w, w2, br = wood('#a5642f','#5a2f14',1), wood('#8f5226','#4a2610',1), metal('#c8923c',.3); L, D, H = 2.3, 1.45, .92
    for i in range(3): box((L,D,.30),w if i%2 else w2,r,(0,0,.16+i*.30),r=.05)
    box((L-.24,D-.24,.05),plain('#2a0d0d',.8),r,(0,0,.925),r=.01)
    for x in (-.78,.78): box((.20,D+.07,H+.05),br,r,(x,0,.46),r=.04); [ball(.045,br,r,(x,-D/2-.045,z),sub=3) for z in (.14,.46,.78)]
    box((L+.05,D+.05,.09),br,r,(0,0,.05),r=.035)
    if open_: g = glow('#ffcf58',2.2); lumpy(ball((L/2-.22,D/2-.20,.20),metal('#f2b632',.25),r,(0,0,.90),sub=5),.10,.12); area((0,-.2,1.05),(0,0,3),1.2,60*min(1,open_/60),(1,.78,.35)); [cyl(.13,.04,metal('#f5bd3a',.2),r,(-.8+i*.23,-.36+.2*(i%3),1.02+.05*(i%2)),(i*41%70-35,i*67%60-30,0),bevel=.012) for i in range(8)]
    lid = empty(r,(0,D/2-.03,.94),(-open_,0,0)); R = D/2; pts = [(cos(a)*R,sin(a)*R*.86) for a in [pi*i/28 for i in range(29)]]
    o = prism(pts,L,w,None,bevel=.04); o.parent = lid; o.rotation_euler = (0,0,rad(90)); o.location = (0,-D/2+.03,.0)
    for x in (-.78,.78): b = prism([(p[0]*1.05,p[1]*1.06-.0) for p in pts],.20,br,None,bevel=.03); b.parent = lid; b.rotation_euler = (0,0,rad(90)); b.location = (x,-D/2+.03,0)
    for z in (.30,.55): box((L+.01,.02,.02),plain('#3a1c0a',.7),lid,(0,-D/2+.03-cos(math.asin(min(1,z/(R*.86))))*R-.0,z),r=.006)
    box((L-.2,D-.2,.03),plain('#4a1512',.85),lid,(0,-D/2+.03,-.005),r=.01); box((.36,.10,.42),br,lid,(0,-D+.0,.02),r=.05); ball((.075,.04,.075),ink(),lid,(0,-D-.05,.05),sub=4); box((.05,.04,.14),ink(),lid,(0,-D-.05,-.04),r=.015)
def coin(parent, loc, rot):
    c = empty(parent, loc, rot); g, d = plain('#ffbe2e',.24,.7), plain('#ee9414',.35,.4); cyl(.62,.15,g,c,bevel=.04,n=96); ring(.52,.05,g,c,(0,0,.075)); cyl(.47,.02,d,c,(0,0,.078),bevel=.005)
    prism([(sin(pi*i/5)*(.36 if i%2 == 0 else .17), cos(pi*i/5)*(.36 if i%2 == 0 else .17)) for i in range(10)], .09, g, c, (0,0,.10), (-90,0,0), bevel=.025)
def coins():
    for i, (x, y) in enumerate(((0,0),(.05,-.03),(-.04,.03),(.03,.02),(-.03,-.02),(.04,.01))): coin(None, (-.42+x,.34+y,.08+i*.155), (0,0,i*37))
    for i, (x, y) in enumerate(((0,0),(.04,.02),(-.03,0))): coin(None, (.62+x,.30+y,.08+i*.155), (0,0,20+i*50))
    coin(None, (.30,-.42,.60), (74,0,14))
def bookcase():
    W, D, T = 9.2, 1.7, .26; w, dk, br = wood('#9a5a2b','#54290f',.5,0), wood('#8a4d26','#4b260f',.5,2), metal('#c8923c',.3); v = wood('#9a5a2b','#54290f',.5,2)
    TOP = 11.1; box((W,.12,TOP),dk,None,(0,D/2,TOP/2),r=.03)
    for x in (-1,1): box((.46,D,TOP),v,None,(x*(W/2-.10),0,TOP/2),r=.10); lathe([(0,0),(.26,0),(.20,.10),(.27,.28),(.18,.46),(0,.52)],br,None,(x*(W/2-.10),-.3,TOP+.36),sub=2)
    for i in range(4): z = .40+i*3.42; box((W,D+.10,.62 if i < 3 else .40),w,None,(0,-.05,z-.02 if i < 3 else TOP+.1),r=.10)
    for i in range(3): box((4.6,.07,.46),plain('#d6a44a',.35,.4),None,(0,-D/2-.12,.38+i*3.42),r=.05)
    box((W+.5,D+.4,.30),w,None,(0,-.05,.0),r=.12); box((W+.5,D+.4,.30),w,None,(0,-.05,TOP+.32),r=.12)
    # clay books and a cog on top
    x = -3.3
    for i, (c, wd, h) in enumerate(((RED,.42,1.5),(BLUE,.5,1.75),(YELLOW,.36,1.35),(GREEN,.46,1.62),(PURPLE,.40,1.48))): box((wd,1.0,h),clay(c),None,(x+wd/2,0,TOP+.47+h/2),(0,0 if i < 4 else 11,0),r=.07); box((wd+.02,.9,.09),clay(CREAM),None,(x+wd/2,-.06,TOP+.47+h*.78),(0,0 if i < 4 else 11,0),r=.03); x += wd+.03+(.10 if i == 3 else 0)
    gear(.82,12,.26,br,None,(2.9,0,TOP+1.26),tooth=.2,hole=.16,spokes=5,bevel=.04); ball((.42,.42,.40),clay('#c76a3a'),None,(1.45,0,TOP+.80)); [ball((.16,.12,.42),clay(GREEN),None,(1.45+sin(rad(a))*.36,0,TOP+1.24+cos(rad(a))*.18),(0,a,0)) for a in (-50,-18,16,48)]

def bounds():
    import numpy as np; kit.C.view_layer.update(); dg = kit.C.evaluated_depsgraph_get(); out = []
    for o in kit.C.scene.objects:
        if o.type not in ('MESH','CURVE') or o.hide_render: continue
        e = o.evaluated_get(dg); me = e.to_mesh(); n = len(me.vertices)
        if n: a = np.empty(n*3); me.vertices.foreach_get('co', a); m = np.array(e.matrix_world); out.append(a.reshape(-1,3) @ m[:3,:3].T + m[:3,3])
        e.to_mesh_clear()
    return np.concatenate(out)
def shoot(path, build, size, elev=16, even=False, k=1, r=1, pad=1.04, samples=56, wide=None, view=None):
    if os.path.exists(path): return
    reset(samples); lights(k, r, even); build(); pts = bounds(); e = rad(elev); xs = pts[:,0]; ys = pts[:,2]*cos(e)+pts[:,1]*sin(e)
    x0, x1, y0, y1 = view or (xs.min(), xs.max(), ys.min(), ys.max()); w = max(x1-x0, wide or 0)*pad; h = (y1-y0)*pad; m = (y0+y1)/2; s = size/max(w,h); camera(((x0+x1)/2, m*sin(e), m*cos(e)), elev, w, round(w*s), aspect=h/w, dist=40); render(path); print(os.path.basename(path), round(w*s), round(h*s), flush=True)

CLAY = dict(duck=duck, turtle=turtle, bunny=bunny, elephant=elephant, rocket=rocket, sailboat=sailboat, train=train, balloon=balloon, cupcake=cupcake, donut=donut, icecream=icecream, lollipop=lollipop)
JOBS = {**{'clay_'+n:(f, 420, 16, {}) for n, f in CLAY.items()}, 'toy_car':(car,240,24,{}), 'toy_button':(button,220,16,{}), 'gift':(gift,280,20,{}), 'coins':(coins,300,26,{}), 'gift_box':(lambda: gift('box'),260,20,{}), 'gift_lid':(lambda: gift('lid'),280,20,{}),
    'wheel':(wheel,800,0,dict(even=True,r=1.8,k=.9)), 'pointer':(pointer,190,0,dict(even=True)), 'heart':(heart,260,0,dict(even=True,k=.9)), 'heart_empty':(lambda: heart(True),260,0,dict(even=True,k=.9)), 'bookcase':(bookcase,1230,7,dict(r=4.6,k=1.05,samples=64))}
for i in range(9): JOBS[f'chest{i:02d}'] = ((lambda a: lambda: chest(a))(round(112*(lambda t: t*t*(3-2*t))(i/11),2)), 460, 22, dict(view=(-1.45,1.45,-.75,3.05)))
if __name__ == '__main__':
    out, scale, names = sys.argv[1], float(sys.argv[2]), sys.argv[3:]; os.makedirs(out, exist_ok=True)
    for n in names or JOBS:
        f, size, elev, kw = JOBS[n]; shoot(f'{out}/{n}.png', f, round(size*scale), elev, **({**kw, 'samples':14} if scale < 1 else kw))
