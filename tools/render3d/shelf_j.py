"""The little things to collect from the blocks, one kind for every month, and the golden one on a stand that a full month of them wins.
The plain ones are packed apart, into app/art/tokens.webp (python toybox.py tokens out-dir)."""
from clay import *
import clay
from shelf_i import pumpkin, flower, circ
def snow(k='S', k2='W'): grp((0,0,1.0),(0,0,0),lambda:([grp(Z0,(0,a*60,0),lambda:(cp((0,0,0),(0,0,.88),.12,k),two(lambda q: cp((0,0,.46),(q*.26,0,.72),.09,k)),s(0,0,.90,.15,k2))) for a in range(6)],s(0,-.06,0,(.24,.20,.24),k2)))
def heart(k='R'): mg(k,lambda:[pr(k,heart_line(1.9),.44,0,0,1.0,b=.13)]+[s(q*.44,0,1.24,(.44,.32,.42),k) for q in (-1,1)]+[s(0,0,.80,(.42,.28,.46),k)],.035,7); s(-.52,-.27,1.42,(.13,.05,.09),'~W',(0,30,0),sub=3)
def clover(k='G', k2='F'): [mg(k,lambda a=a:[s(cos(a)*.42+cos(a+q*.62)*.20,0,1.18+sin(a)*.42+sin(a+q*.62)*.20,(.30,.17,.30),k) for q in (-1,1)]+[s(cos(a)*.24,0,1.18+sin(a)*.24,(.20,.13,.20),k)],.04,4) for a in (pi/2,pi*1.12,-pi*.12)]; tb(k2,.085,[(0,.02,1.05),(.04,.02,.55),(.24,.02,.06)],[.9,1,1.3]); s(0,-.12,1.18,.10,k2)
def egg(k='V', a='Y', b='I'): lt(k,[(0,0),(.38,.04),(.66,.34),(.72,.72),(.62,1.16),(.38,1.62),(.16,1.80),(0,1.83)]); rg(0,0,.72,.70,.075,a); [s(cos(t)*.68,sin(t)*.68,1.02,.10,b,sub=3) for t in [i*pi/6 for i in range(12)]]; [s(cos(t)*.68,sin(t)*.68,.42,.10,b,sub=3) for t in [i*pi/6 for i in range(12)]]; rg(0,0,1.32,.52,.06,a)
def bloom(k='P', mid='Y'): grp((0,0,1.0),(90,0,0),lambda:([s(u*.56,v*.56,0,(.42,.42,.20),k) for u,v in circ(5,a0=pi/2)],s(0,0,.16,(.32,.32,.18),mid),[s(u*.18,v*.18,.32,.05,'O' if mid=='Y' else mid,sub=3) for u,v in circ(6)]))
def shell(k='C', k2='K'): grp((0,0,.16),(-8,0,0),lambda:(mg(k,lambda:[tb(k,.20,[(0,0,.10),(sin(a)*.62,-.05,.14+cos(a)*.86),(sin(a)*.94,0,.14+cos(a)*1.36)],[.5,.95,1.15]) for a in [q*.36 for q in (-3,-2,-1,0,1,2,3)]],.035,3),[tb(k2,.045,[(sin(a)*.22,-.20,.20+cos(a)*.42),(sin(a)*.60,-.28,.14+cos(a)*.90),(sin(a)*.90,-.24,.14+cos(a)*1.32)]) for a in [(q+.5)*.36 for q in (-3,-2,-1,0,1,2)]],s(0,0,.06,(.36,.18,.17),k)))
def bigstar(k='Y', dots='Y'): grp((0,0,.94),(0,0,0),lambda:(mg(k,lambda:[star(k,.98,.34,rot=Z0,b=.10,q=.52)],.035,9),two(lambda q: ey(q*.17,-.24,.06,.075)),sm(0,-.25,-.08,.10,.07,.024)))
def pine_(k='J', k2='F'): lt(k,[(0,0),(.40,.02),(.58,.30),(.60,.66),(.46,1.04),(.24,1.18),(0,1.20)]); [s(cos(t+j*.26)*r,sin(t+j*.26)*r,z,.10,'O' if k=='J' else k,sub=3) for j,(z,r) in enumerate(((.24,.54),(.48,.60),(.72,.58),(.94,.50))) for t in [i*pi/6 for i in range(12)]]; [grp((0,0,1.14),(0,0,a),lambda:tb(k2,.13,[(0,0,0),(0,-.16,.32),(0,-.44,.52)],[1,.8,.1])) for a in range(0,360,60)]; [grp((0,0,1.18),(0,0,a),lambda:tb(k2,.13,[(0,0,0),(0,-.07,.42),(0,-.22,.76)],[1,.8,.1])) for a in range(30,390,90)]
def acorn(k='T', k2='N'): lt(k,[(0,0),(.05,.05),(.34,.22),(.56,.56),(.60,.92),(.56,1.04),(0,1.06)]); lt(k2,[(0,1.60),(.30,1.55),(.58,1.36),(.72,1.08),(.70,.96),(.60,.92),(0,.98)]); [s(cos(t+j*.2)*r,sin(t+j*.2)*r,z,.085,k2,sub=3) for j,(z,r) in enumerate(((1.06,.68),(1.24,.62),(1.42,.46))) for t in [i*pi/8 for i in range(16)]]; tb(k2,.09,[(0,0,1.54),(.03,0,1.74),(.12,0,1.88)],[1.1,.9,1])
def squash(k='O'): pumpkin(0,0,0,1.5,k)
def leaf(k='C', k2='M'):
    half = [(0,1.06),(.16,.70),(.34,.80),(.30,.44),(.62,.62),(.66,.44),(.94,.42),(.80,.18),(.90,.04),(.46,-.20),(.50,-.38),(.10,-.32)]; line = half+[(-x,y) for x, y in half[1:][::-1]]; grp((0,0,.86),(0,0,0),lambda:(mg(k,lambda:[pr(k,line,.24,b=.06)],.03,4),tb(k2,.05,[(0,-.17,.72),(0,-.18,0),(0,-.12,-.40),(.10,-.02,-.80)],[.6,1,1.2,1.4]),two(lambda q:(tb(k2,.035,[(0,-.17,-.12),(q*.62,-.16,.26)],[1,.5]),tb(k2,.03,[(0,-.17,.20),(q*.28,-.16,.52)],[1,.5])))))
def cane(k='R', k2='W'):
    path = [(-.34,0,.0+i*.12) for i in range(11)]+[(.06-.40*cos(a),0,1.32+.46*sin(a)) for a in [i*pi/12 for i in range(1,13)]]+[(.46,0,1.18)]; tb(k2,.19,path)
    for i in range(1,len(path)-1,3):
        a, b = path[i], path[min(i+1,len(path)-1)]; tb(k,.197,[(a[0]+(b[0]-a[0])*t,0,a[2]+(b[2]-a[2])*t) for t in (-.25,.4,1.05)])
KINDS = [('jan','snowflakes','Golden snowflake',snow),('feb','hearts','Golden heart',heart),('mar','clovers','Golden clover',clover),('apr','eggs','Golden egg',egg),('may','blossoms','Golden blossom',bloom),('jun','seashells','Golden seashell',shell),('jul','stars','Golden sparkler star',bigstar),('aug','pineapples','Golden pineapple',pine_),('sep','acorns','Golden acorn',acorn),('oct','pumpkins','Golden pumpkin',squash),('nov','leaves','Golden leaf',leaf),('dec','canes','Golden candy cane',cane)]
def golden(make):
    """The same shape, all in gold: every colour becomes a lighter or deeper gold."""
    def build():
        plain_c = clay.c; warm = clay.metal('#ffc136', .24); pale = clay.metal('#ffe08a', .22); deep = clay.metal('#d08a1a', .28); lum = lambda h: sum(int(h[i:i+2],16)*w for i, w in ((1,.3),(3,.59),(5,.11)))
        def gold(k):
            if not isinstance(k, str): return k
            h = PAL.get(k.lstrip('*!~'), k.lstrip('*!~')); v = lum(h); return pale if v > 205 else deep if v < 95 else warm
        lt('M',[(0,0),(.74,0),(.78,.05),(.74,.20),(.62,.26),(0,.26)]); rg(0,0,.24,.63,.045,'*J'); clay.c = gold; cy(0,0,.34,.11,.22,'Y')
        try: grp((0,0,.33),Z0,make,.92)
        finally: clay.c = plain_c
    return build
TOKENS = [(id, name, make, 10) for _, id, name, make in KINDS]
shelf('ev-gold','The Golden Year',kind='event')
for m, _id, name, make in KINDS: toy('gold-'+m, name, golden(make))
