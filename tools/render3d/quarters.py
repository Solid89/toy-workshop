"""The toy hunt's quarters: struck from the robot's own steel, with a picture in his enamel and brass. Every one is a different coin.
python quarters.py out_dir size [name...], then python quarters.py out_dir pack   -> app/art/quarters.webp, four in a row"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit
from extras import heart_shape
from math import sin, cos, pi
star = lambda R, r, n=5, a0=0: [(sin(pi*i/n+a0)*(R if i%2 == 0 else r), cos(pi*i/n+a0)*(R if i%2 == 0 else r)) for i in range(2*n)]
disc = lambda x, y, r, n=40, sg=1: [(x+cos(sg*2*pi*i/n)*r, y+sin(sg*2*pi*i/n)*r) for i in range(n)]
def paints():
    global TEAL, RED, ORANGE, CREAM, BRASS, STEEL, DARK, GREEN
    TEAL, RED, ORANGE, GREEN = paint('#2f7d80'), paint('#b02c2a'), paint('#e8791c', rough=.28), paint('#3f8a4c'); CREAM, DARK = glazed('#e9dcc0'), plain('#0d0b0a', .3, .5); BRASS, STEEL = metal('#d09a40', .28), metal('#b9b6ae', .34)
# every picture faces -Y with Z up, inside a circle of radius .66
def robot(p):
    box((.86,.2,.74),TEAL,p,(0,0,-.02),r=.12); cyl(.16,.1,BRASS,p,(0,0,.37)); ball((.13,.09,.13),ORANGE,p,(0,0,.46))
    for x in (-1,1): ball((.10,.10,.17),RED,p,(x*.47,0,0)); ball((.165,.08,.19),CREAM,p,(x*.19,-.10,.06)); ring(.165,.018,BRASS,p,(x*.19,-.10,.06),(90,0,0),(1,1.15,1)); ball((.075,.04,.09),DARK,p,(x*.17,-.17,.05)); ball((.024,.015,.028),plain('#ffffff',.2),p,(x*.17-.02,-.205,.085),sub=3); tube([(x*.31,-.13,.25),(x*.19,-.14,.31),(x*.08,-.13,.26)],.028,ORANGE,p)
    ball((.055,.07,.055),RED,p,(0,-.13,-.10)); tube([(-.17,-.11,-.20),(0,-.12,-.27),(.17,-.11,-.20)],.022,DARK,p)
def cog(p): gear(.64,12,.16,BRASS,p,tooth=.2,bevel=.03); [cyl(.105,.03,metal('#6f6c66',.4),p,(cos(2*pi*i/5+.3)*.35,-.07,sin(2*pi*i/5+.3)*.35),(90,0,0),bevel=.01) for i in range(5)]; ring(.17,.04,STEEL,p,(0,-.08,0),(90,0,0)); ball((.10,.08,.10),RED,p,(0,-.03,0))
def heart(p): prism(heart_shape(.60),.20,RED,p,(0,0,-.03),bevel=.075); line = heart_shape(.64); tube([(x,-.02,z-.03) for x, z in line],.035,BRASS,p,closed=True,smooth=False,caps=False); tube([(-.33,-.11,.24),(-.25,-.115,.31),(-.15,-.11,.30)],.022,CREAM,p)
def shine(p): prism(star(.66,.30),.18,BRASS,p,(0,0,-.03),bevel=.07); prism(star(.36,.165),.10,RED,p,(0,-.09,-.03),bevel=.035)
def wheels(p, xs, z, r):
    for x in xs: cyl(r,.14,DARK,p,(x,-.07,z),(90,0,0),bevel=.03); cyl(r*.6,.05,BRASS,p,(x,-.15,z),(90,0,0),bevel=.015); ball((.03,.03,.03),STEEL,p,(x,-.18,z),sub=3)
def car(p):
    prism([(-.62,-.22),(.62,-.22),(.64,.0),(.54,.10),(.30,.13),(.14,.38),(-.30,.38),(-.46,.12),(-.60,.08),(-.66,-.05)],.18,RED,p,bevel=.045); prism([(-.36,.13),(-.10,.13),(-.10,.31),(-.26,.31)],.05,CREAM,p,(0,-.09,0),bevel=.012); prism([(-.03,.13),(.20,.13),(.09,.31),(-.03,.31)],.05,CREAM,p,(0,-.09,0),bevel=.012)
    box((1.2,.05,.05),BRASS,p,(0,-.10,-.08),r=.02); ball((.05,.05,.06),ORANGE,p,(.60,-.07,.0),sub=4); wheels(p,(-.36,.36),-.25,.17)
def train(p):
    box((.72,.18,.30),TEAL,p,(.14,0,.0),r=.06); box((.36,.2,.62),RED,p,(-.34,0,.13),r=.05); box((.46,.22,.08),BRASS,p,(-.34,0,.46),r=.03); box((.20,.06,.20),CREAM,p,(-.34,-.09,.25),r=.03); prism([(-.07,0),(.07,0),(.13,.26),(-.13,.26)],.14,DARK,p,(.34,0,.15),bevel=.03); box((.30,.17,.05),BRASS,p,(.34,0,.42),r=.02); ball((.09,.09,.09),BRASS,p,(.06,0,.18)); ring(.02,.03,BRASS,p,(.50,-.05,.0),(90,0,0)); box((1.1,.2,.09),RED,p,(0,0,-.19),r=.03); wheels(p,(-.34,.04,.38),-.29,.15)
def rocket(p):
    prism([(sin(t)*.0+x, z) for t, x, z in [(0,-.16,-.36),(0,.16,-.36),(0,.24,-.1),(0,.22,.18),(0,.12,.44),(0,0,.62),(0,-.12,.44),(0,-.22,.18),(0,-.24,-.1)]],.22,CREAM,p,bevel=.08); prism([(-.125,.36),(.125,.36),(.05,.55),(0,.62),(-.05,.55)],.24,RED,p,bevel=.03)
    for x in (-1,1): prism([(x*.20,-.02),(x*.46,-.30),(x*.42,-.46),(x*.16,-.34)][::x],.12,RED,p,bevel=.03)
    ring(.10,.03,BRASS,p,(0,-.12,.12),(90,0,0)); ball((.09,.04,.09),TEAL,p,(0,-.11,.12)); box((.28,.18,.08),BRASS,p,(0,0,-.38),r=.03); prism([(-.12,-.42),(.12,-.42),(.04,-.56),(0,-.66),(-.04,-.56)],.12,ORANGE,p,bevel=.03)
def key(p):
    for x in (-1,1): ring(.19,.065,BRASS,p,(x*.235,0,.26),(90,0,0))
    box((.16,.16,.20),BRASS,p,(0,0,.24),r=.04); cyl(.075,.84,BRASS,p,(0,0,-.17)); ring(.09,.035,RED,p,(0,0,.08)); [box((.22,.10,.09),BRASS,p,(.13,0,z),r=.02) for z in (-.34,-.50)]
def crown(p):
    prism([(-.50,-.30),(.50,-.30),(.60,.28),(.29,.02),(0,.46),(-.29,.02),(-.60,.28)],.18,BRASS,p,bevel=.045); box((1.06,.22,.13),RED,p,(0,0,-.31),r=.05); [ball((.075,.07,.075),c,p,(x,-.02,z)) for x, z, c in ((-.58,.33,RED),(0,.50,TEAL),(.58,.33,RED))]; [ball((.055,.05,.055),c,p,(x,-.10,-.08),sub=4) for x, c in ((-.27,TEAL),(0,ORANGE),(.27,TEAL))]
def clover(p):
    for a in (0,90,180,270): t = rad(a+45); q = empty(p,(sin(t)*.27,0,cos(t)*.27),(0,a+45,0)); prism([(x*1.0,-z*-1.0) for x, z in heart_shape(.29)],.18,GREEN,q,bevel=.06)
    tube([(.02,.0,-.05),(.06,0,-.38),(.16,0,-.62)],.045,GREEN,p); ball((.075,.09,.075),BRASS,p,(0,-.06,0))
def boat(p):
    prism([(-.58,-.20),(.58,-.20),(.40,-.48),(-.40,-.48)],.20,RED,p,bevel=.05); box((1.14,.2,.07),BRASS,p,(0,0,-.18),r=.03); cyl(.03,.80,BRASS,p,(-.02,0,.20)); prism([(.05,-.08),(.05,.54),(.50,-.08)],.12,CREAM,p,bevel=.03); prism([(-.09,-.08),(-.42,-.08),(-.09,.40)],.12,ORANGE,p,bevel=.03); prism([(-.02,.56),(-.02,.68),(-.22,.62)],.06,TEAL,p,bevel=.015)
def bear(p):
    b, d = BRASS, metal('#8a5a26',.36)
    for x in (-1,1): ball((.20,.12,.20),b,p,(x*.37,0,.36)); ball((.11,.08,.11),RED,p,(x*.37,-.08,.36))
    ball((.54,.17,.48),b,p,(0,0,-.02)); ball((.24,.12,.18),CREAM,p,(0,-.13,-.17)); ball((.075,.05,.055),DARK,p,(0,-.25,-.10),sub=4); tube([(-.09,-.235,-.21),(0,-.24,-.26),(.09,-.235,-.21)],.018,DARK,p); [ball((.055,.04,.065),DARK,p,(x*.21,-.165,.09),sub=4) for x in (-1,1)]
FACES = dict(robot=(robot,-7), cog=(cog,9), heart=(heart,5), star=(shine,-10), car=(car,-6), train=(train,6), rocket=(rocket,16), key=(key,-13), crown=(crown,8), clover=(clover,-9), boat=(boat,7), bear=(bear,-5))
def coin(face, turn):
    paints(); lean = empty(rot=(0,-9,0)); c = empty(lean, rot=(0,0,turn)); lathe([(0,-.085),(.95,-.085),(1,-.06),(1,.06),(.95,.085),(0,.085)],STEEL,c,n=720,warp=lambda a, r, z: r+(.014*(1 if cos(a*72) > 0 else -1) if r > .99 else 0))
    ring(.90,.062,STEEL,c,(0,0,.085)); cyl(.86,.02,metal('#c2bfb8',.44),c,(0,0,.082),bevel=0,n=96)
    for i in range(36): a = 2*pi*i/36; ball((.021,.021,.018),STEEL,c,(cos(a)*.795,sin(a)*.795,.095),sub=2)
    p = empty(c,(0,0,.13),(-90,0,0)); p.scale = (1.04,.8,1.04); face(p)
def shoot(path, name, size, samples):
    reset(samples); area((-4,5,7),(0,0,0),2.6,560,(1,.93,.82)); area((5,3,3),(0,0,0),4,120,(.75,.9,1)); area((2,-6,4),(0,0,0),2.5,230,(1,.85,.65)); coin(*FACES[name]); cam = camera((0,0,0),90,2.12,size); cam.rotation_euler = (0,0,0); render(path); print(name, flush=True)
if __name__ == '__main__':
    out = sys.argv[1]
    if sys.argv[2] == 'pack':
        from PIL import Image
        N = 256; ims = [Image.open(f'{out}/{n}.png').convert('RGBA').resize((N,N), Image.LANCZOS) for n in FACES]; sheet = Image.new('RGBA',(N*4,N*3)); [sheet.paste(im,(i%4*N,i//4*N)) for i, im in enumerate(ims)]
        f = os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','app','art','quarters.webp'); sheet.save(f,quality=88,method=6,alpha_quality=85); print(sheet.size, os.path.getsize(f))
    else:
        size = int(sys.argv[2])
        for n in sys.argv[3:] or FACES: shoot(f'{out}/{n}.png', n, size, 12 if size < 300 else 64)
