"""Her clay portrait, rendered in layers that line up: skin and hair in white clay (coloured in the game), everything she wears in its own colours.
python avatar.py render out-dir [--only name,name] [--part k/n] [--force name,name|all]   python avatar.py look out-dir   python avatar.py pack out-dir (app/avatar/<kind>.webp + avatar.json)"""
import sys, os, json, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from clay import *
import clay, kit
import shelf_d, shelf_h                                               # shelf_i adds a toy to each of them
from shelf_i import flower, partyhat, circ
from shelf_f import crown
W, H, PX, EL, MID = 2.36, 2.84, 472, 8, (0, 0, 1.31)              # the frame in clay units, its width in pixels, how far the camera looks down, what it looks at
TAU = 2*pi; WHITE = '#eceae6'; kit.THUMB = .4
def skin():
    """Smooth clay that light shines into a little, so the shadows on her face stay warm."""
    m = kit.clay('#f4efe9'); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Subsurface Weight'].default_value = .55; b.inputs['Subsurface Radius'].default_value = (1,.34,.2); b.inputs['Subsurface Scale'].default_value = .16; b.inputs['Roughness'].default_value = .58; b.inputs['Coat Weight'].default_value = .04; return m
# ----- the sitter -----
def head(k): mg(k, lambda: [s(0,0,1.50,(.62,.56,.58),k,sub=5), s(0,-.05,1.36,(.55,.50,.44),k,sub=5), *[s(q*.61,.05,1.44,(.10,.08,.145),k) for q in (-1,1)], cy(0,.04,.92,.17,.50,k)], .025, 6); s(0,-.565,1.38,(.058,.045,.046),k if isinstance(k,str) else '#f6d9ca')
def cap(k, r=0): s(0,.13,1.62,(.655+r,.585+r,.575+r),k,sub=5)
def torso(k, r=0, sleeve=None, low=-.25):
    lt(k, [(0,low),(.50+r,low),(.53+r,.10),(.52+r,.40),(.43+r,.60),(.24+r,.74),(0,.78)], warp=lambda a,q,z: q*(1-.24*abs(sin(a))), sub=2)
    if sleeve is not False: two(lambda q: tb(sleeve or k, .165+r, [(q*.40,.02,.52),(q*.57,.0,.28),(q*.64,-.04,-.10),(q*.64,-.06,-.40)], [1.0,1.05,1,1]))
def fringe(k, way='side'):
    if way == 'side': mg(k, lambda: [s(-.34+i*.17,-.46-.04*(i in (1,2)),1.94-.035*i,(.17,.14,.15),k,(0,34,0)) for i in range(5)]+[s(-.52,-.26,1.78,(.13,.20,.24),k), s(.56,-.24,1.70,(.11,.20,.26),k)], .03, 5)
    elif way == 'bangs': mg(k, lambda: [s(-.42+i*.14,-.50+.03*abs(i-3),1.88+.0*i,(.10,.12,.20),k) for i in range(7)]+[s(q*.57,-.20,1.70,(.11,.20,.28),k) for q in (-1,1)], .028, 4)
    elif way == 'part': mg(k, lambda: [tb(k,.13,[(q*.02,-.42,2.08),(q*.30,-.50,1.92),(q*.52,-.34,1.70),(q*.59,-.16,1.44)],[.8,1.15,1.1,.8]) for q in (-1,1)], .03, 5)
    elif way == 'wisps': mg(k, lambda: [tb(k,.08,[(x*.7,-.42,2.06),(x*1.1,-.53,1.92),(x*1.35,-.50,1.80)],[1.2,1,.35]) for x in (-.36,-.18,0,.18,.36)]+[s(q*.58,-.16,1.66,(.09,.18,.22),k) for q in (-1,1)], .025, 4)
curl = lambda k, pts: mg(k, lambda: [s(*p[:3], p[3], k) for p in pts], .035, 2)
def around(n, r, z, R, y=.08, a0=0, a1=TAU): return [(cos(a)*r, y+sin(a)*r*.86, z, R) for a in [a0+(a1-a0)*i/(n-1 if a1-a0 < 6 else n) for i in range(n)]]
def braid(k, pts, r=.12):
    import numpy as np; P = np.array(pts, float); n = 9
    for i in range(n):
        t = i/(n-1)*(len(P)-1); j = min(int(t), len(P)-2); p = P[j]+(P[j+1]-P[j])*(t-j); q = r*(1.05-.35*i/(n-1)); s(p[0]-q*.35,p[1],p[2],(q*.75,q*.7,q*.62),k,(0,28,0)); s(p[0]+q*.35,p[1]-.01,p[2]-q*.35,(q*.75,q*.7,q*.62),k,(0,-28,0))
# name: (behind the shoulders, in front)
HAIR = {
 'bob':    (lambda k: mg(k, lambda: [s(0,.16,1.34,(.70,.52,.56),k), *[s(q*.56,.02,1.10,(.17,.30,.22),k) for q in (-1,1)]], .035, 5), lambda k: (cap(k), fringe(k), two(lambda q: tb(k,.13,[(q*.60,-.10,1.66),(q*.64,-.12,1.36),(q*.56,-.16,1.08)],[1,1.1,.6])))),
 'long':   (lambda k: mg(k, lambda: [s(0,.20,1.30,(.70,.44,.62),k), s(0,.22,.66,(.68,.36,.62),k), s(0,.24,.20,(.62,.30,.42),k)], .04, 6), lambda k: (cap(k), fringe(k,'part'), two(lambda q: tb(k,.14,[(q*.60,-.08,1.60),(q*.66,-.10,1.20),(q*.60,-.22,.74),(q*.54,-.30,.36)],[1,1.05,1,.4])))),
 'wavy':   (lambda k: mg(k, lambda: [s(0,.20,1.30,(.72,.44,.60),k)]+[s(x,.22,z,(.26,.28,.24),k) for z in (.92,.60,.28) for x in (-.52+.08*(z<.7),-.18,.18,.52-.08*(z<.7))], .04, 4), lambda k: (cap(k), fringe(k,'side'), two(lambda q: tb(k,.15,[(q*.60,-.06,1.62),(q*.72,-.08,1.36),(q*.60,-.14,1.10),(q*.72,-.20,.84),(q*.58,-.26,.58),(q*.64,-.28,.36)],[1,1.05,1.05,1.05,.95,.4])))),
 'curly':  (lambda k: curl(k, around(9,.62,1.16,.24)+around(9,.66,1.44,.25)+around(8,.58,.90,.21)), lambda k: (cap(k,-.02), curl(k, around(9,.58,1.86,.21,.12,pi*1.02,pi*1.98)+around(7,.42,2.08,.22,.14)+[(q*.64,-.12,z,.17) for q in (-1,1) for z in (1.62,1.38,1.14)]+[(0,.12,2.16,.26)]))),
 'afro':   (lambda k: s(0,.22,1.72,(.98,.66,.92),k,sub=5), lambda k: mg(k, lambda: [s(cos(a)*.62,-.10-.10*sin(a),1.70+sin(a)*.62,(.30,.34,.30),k) for a in [pi*(-.12+1.24*i/10) for i in range(11)]], .04, 6, .03)),
 'ponytail':(lambda k: (s(.10,.42,2.16,.13,'~H'), mg(k, lambda: [tb(k,.24,[(.10,.46,2.14),(.52,.56,2.16),(.86,.50,1.78),(.88,.44,1.30),(.78,.40,.98)],[.55,1.0,1.15,.95,.3])], .035, 4)), lambda k: (cap(k), fringe(k,'side'))),
 'bun':    (lambda k: None, lambda k: (s(0,.20,2.28,(.29,.28,.25),k), rg(0,.18,2.12,.20,.05,'~H',(8,0,0)), cap(k), fringe(k,'wisps'))),
 'spacebuns':(lambda k: None, lambda k: (two(lambda q: (s(q*.46,.14,2.14,(.24,.23,.23),k), rg(q*.41,.14,2.00,.15,.04,'~H',(0,q*28,0)))), cap(k), fringe(k,'part'))),
 'pigtails':(lambda k: None, lambda k: (cap(k), fringe(k,'bangs'), two(lambda q: (rg(q*.68,.04,1.44,.10,.045,'~H',(0,70,0)), mg(k, lambda: [tb(k,.19,[(q*.70,.04,1.44),(q*.90,.0,1.20),(q*.86,-.04,.84)],[.65,1.15,.35])], .03, 3))))),
 'braids': (lambda k: None, lambda k: (cap(k), fringe(k,'part'), two(lambda q: (braid(k,[(q*.58,-.10,1.24),(q*.60,-.30,.90),(q*.50,-.46,.42)],.15), rg(q*.50,-.46,.33,.07,.03,'~H'), s(q*.50,-.46,.24,(.07,.07,.09),k))))),
 'pixie':  (lambda k: None, lambda k: (cap(k), mg(k, lambda: [tb(k,.15,[(.42,-.22,2.02),(.10,-.48,2.02),(-.28,-.54,1.84),(-.52,-.36,1.62)],[1,1.2,1,.35]), tb(k,.10,[(.40,-.32,1.98),(.56,-.28,1.74),(.60,-.18,1.52)],[1,1,.3]), *[tb(k,.09,[(x,.10,2.14),(x*1.3+.05,.06,2.30),(x*1.5+.14,.04,2.36)],[1.3,.9,.3]) for x in (-.18,.02,.22)]], .03, 3))),
 'fringe': (lambda k: mg(k, lambda: [s(0,.20,1.30,(.70,.44,.62),k), s(0,.22,.70,(.68,.36,.60),k)], .04, 5), lambda k: (cap(k), fringe(k,'bangs'), two(lambda q: tb(k,.14,[(q*.60,-.08,1.60),(q*.67,-.12,1.20),(q*.62,-.22,.76),(q*.60,-.26,.54)],[1,1.05,1.05,.9])))),
 'sidebraid':(lambda k: None, lambda k: (cap(k), fringe(k,'side'), tb(k,.16,[(-.58,.06,1.56),(-.30,.40,1.20),(.36,.30,1.14),(.58,-.12,1.10)],[1,1,1,1]), braid(k,[(.58,-.16,1.08),(.56,-.38,.74),(.42,-.50,.24)],.17), rg(.42,-.50,.14,.08,.035,'~H'), s(.42,-.50,.04,(.08,.08,.10),k))),
 'updo':   (lambda k: None, lambda k: (cap(k), fringe(k,'wisps'), curl(k, around(7,.24,2.22,.16,.18)+[(0,.18,2.34,.17),(-.10,.08,2.30,.13),(.12,.10,2.32,.13)]), two(lambda q: tb(k,.045,[(q*.60,-.18,1.50),(q*.68,-.22,1.30),(q*.60,-.24,1.14),(q*.66,-.24,1.0)],[1,1,1,.5])))),
 'lob':    (lambda k: mg(k, lambda: [s(0,.18,1.28,(.71,.46,.60),k)]+[s(x,.16,.86,(.24,.30,.20),k) for x in (-.50,-.16,.16,.50)], .04, 4), lambda k: (cap(k), fringe(k,'part'), two(lambda q: tb(k,.15,[(q*.60,-.08,1.62),(q*.70,-.10,1.36),(q*.62,-.18,1.08),(q*.68,-.18,.84)],[1,1.05,1.05,.7])))),
}
# ----- what she wears -----
def buttons(k, zs, x=0, r=.032): [s(x,-.43+.10*max(0,z-.35),z,(r,r*.6,r),k,sub=3) for z in zs]
def neck_ring(k, r=.05, z=.74, R=.235): rg(0,.0,z,R,r,k,(8,0,0),(1,.92,1))
def stripes_(ks, zs, r=.012, w=.035): [rg(0,0,z,.525+r-.05*max(0,z-.40)*4,w,ks[i%len(ks)],Z0,(1,.77,.7)) for i,z in enumerate(zs)]
def lapels(k, x=.16, y=-.40): two(lambda q: pr(k,[(0,0),(q*.20,.10),(q*.24,.36),(q*.10,.36)][::q],.05,q*.05,y,.30,(-20,0,0),.018))
def overall(k, btn): (torso_front := pr(k,rr(.50,.44,.08),.06,0,-.42,.26,(-4,0,0),.02), two(lambda q:(tb(k,.05,[(q*.20,-.44,.44),(q*.24,-.34,.62),(q*.26,-.10,.74),(q*.26,.12,.72)]),s(q*.20,-.475,.42,.045,btn))), bx(0,-.455,.22,.22,.03,.18,k,(-4,0,0),.02), lt(k,[(0,-.3),(.545,-.3),(.56,.0),(.55,.04),(0,.04)],warp=lambda a,q,z:q*(1-.22*abs(sin(a)))))
def skirted(k): lt(k,[(0,-.4),(.86,-.4),(.70,-.1),(.54,.14),(.50,.20),(0,.20)],warp=lambda a,q,z:q*(1-.20*abs(sin(a)))*(1+.03*cos(14*a)*(z<.05)),sub=1)
BODY = {
 'tee-coral':  ('Coral tee', lambda:(torso('C'),neck_ring('W'))), 'tee-stripe': ('Sailor stripes', lambda:(torso('W'),stripes_('B',(.50,.36,.22,.08,-.06)),neck_ring('W'))),
 'sweater':    ('Cozy sweater', lambda:(torso('Q',.02),neck_ring('Q',.085,.76),[cp((x,-.44,-.1),(x,-.41,.52),.022,'#1a8582') for x in (-.24,-.12,0,.12,.24)])),
 'dungarees':  ('Workshop overalls', lambda:(torso('Y'),overall('B','~Y'),neck_ring('Y'))),
 'apron':      ('Toymaker’s apron', lambda:(torso('K'),pr('N',rr(.62,.62,.1),.05,0,-.43,.18,(-4,0,0),.02),tb('N',.035,[(-.28,-.42,.46),(-.22,-.20,.74),(0,.10,.80),(.22,-.20,.74),(.28,-.42,.46)]),pr('T',rr(.32,.18,.05),.04,0,-.47,.10,(-4,0,0),.015),cp((-.07,-.50,.10),(-.09,-.50,.28),.022,'R'),cp((.06,-.50,.10),(.08,-.50,.26),.022,'X'))),
 'gingham':    ('Picnic dress', lambda:(torso('R',0,'W'),[bx(x,-.43+.02*abs(x)*4,z,.055,.03,.055,'W',(-4,0,x*60),.01) for x in [-.33+i*.11 for i in range(7)] for z in (.42,.30,.18,.06,-.06)],neck_ring('W',.06),bow('W',0,-.36,.62,.6))),
 'chefcoat':   ('Chef’s coat', lambda:(torso('W'),neck_ring('W',.07),[s(q*.12,-.45,z,.036,'~Z',sub=3) for q in (-1,1) for z in (.42,.26,.10)],bow('R',0,-.30,.74,.55))),
 'raincoat':   ('Puddle raincoat', lambda:(torso('~Y',.02),neck_ring('Y',.09,.76),cp((0,-.44,-.2),(0,-.40,.54),.018,'#d98e12'),buttons('~B',(.42,.24,.06),.09,.04))),
 'peacoat':    ('Navy peacoat', lambda:(torso('U',.02),lapels('U'),neck_ring('U',.08,.76),[s(q*.13,-.47,z,.038,'~Y',sub=3) for q in (-1,1) for z in (.24,.08,-.08)])),
 'sailor':     ('Harbor sailor', lambda:(torso('W'),mg('U',lambda:[tb('U',.09,[(q*.02,-.40,.40),(q*.22,-.30,.62),(q*.30,.0,.74),(q*.20,.24,.72),(0,.30,.72)]) for q in (-1,1)],.03,2),bow('R',0,-.46,.38,.75))),
 'ballgown':   ('Midnight ball gown', lambda:(torso('V',0,'#f0c39a'),skirted('V'),[star('~Y',.05,.02,x,-.50-.0*z,z,(8,0,20*x),b=.006) for x,z in ((-.30,.02),(.24,.0),(.02,.10),(-.12,-.12),(.40,-.14))],rg(0,-.02,.66,.34,.055,'_',(6,0,0),(1,.86,1)))),
 'princess':   ('Rose princess gown', lambda:(torso('P',0,'P'),skirted('P'),two(lambda q:s(q*.48,.0,.52,(.20,.19,.18),'H')),rg(0,0,.20,.51,.045,'~Y',Z0,(1,.78,1)),hrt('~R',.16,.05,0,-.44,.48,(-6,0,0),.015),neck_ring('W',.05))),
 'hero':       ('Super cape', lambda:(torso('B'),pr('~Y',poly(5,.19,90),.04,0,-.45,.36,(-6,0,0),.012),pr('R',poly(5,.13,90,.06),.03,0,-.48,.36,(-6,0,0),.008),tb('R',.10,[(-.44,.06,.62),(-.24,-.22,.72),(0,-.30,.70),(.24,-.22,.72),(.44,.06,.62)]),neck_ring('R',.06))),
 'denim':      ('Denim jacket', lambda:(torso('W'),mg('#4a78b5',lambda:[tb('B',.17,[(q*.40,-.02,.50),(q*.42,-.06,.10),(q*.42,-.06,-.3)],[1,1.25,1.25]) for q in (-1,1)],.03,3),two(lambda q:(tb('#4a78b5',.175,[(q*.42,.02,.54),(q*.58,.0,.28),(q*.65,-.04,-.10),(q*.65,-.06,-.4)]),pr('#5c8bc8',[(0,0),(q*.22,.06),(q*.16,.20),(q*-.02,.14)][::q],.05,q*.14,-.32,.58,(-34,0,0),.015),s(q*.24,-.30,.16,.028,'~Y',sub=3))),neck_ring('W',.045))),
 'leather':    ('Rock star jacket', lambda:(torso('W'),mg('Z',lambda:[tb('Z',.17,[(q*.40,-.02,.50),(q*.42,-.06,.10),(q*.42,-.06,-.3)],[1,1.25,1.25]) for q in (-1,1)],.03,3),two(lambda q:(tb('~Z',.18,[(q*.42,.02,.54),(q*.58,.0,.28),(q*.65,-.04,-.10),(q*.65,-.06,-.4)]),pr('~Z',[(0,0),(q*.24,.06),(q*.18,.24),(q*-.02,.16)][::q],.05,q*.13,-.32,.56,(-34,0,0),.015),[s(q*(.20+i*.05),-.40,.60+i*.02,.018,'~X',sub=3) for i in range(3)])),star('~Y',.12,.03,0,-.42,.26,(-4,0,0),b=.01))),
 'hawaiian':   ('Island shirt', lambda:(torso('S'),[flower(x,-.44+.03*abs(x)*3,z,k,'Y',.075,(80,0,x*50)) for x,z,k in ((-.28,.36,'W'),(.24,.40,'H'),(-.10,.16,'H'),(.30,.12,'W'),(-.32,-.02,'Y'),(.08,-.08,'W'))],two(lambda q:pr('S',[(0,0),(q*.20,.05),(q*.14,.18),(0,.13)][::q],.04,q*.04,-.30,.60,(-34,0,0),.014)))),
 'kimono':     ('Blossom kimono', lambda:(torso('H'),two(lambda q:tb('W',.055,[(q*.26,.06,.76),(q*.14,-.30,.60),(q*-.10,-.45,.26)])),lt('V',[(0,.02),(.545,.02),(.555,.20),(0,.20)],warp=lambda a,q,z:q*(1-.22*abs(sin(a)))),cp((-.5,-.0,.11),(.5,.0,.11),.001,'Y'),[flower(x,-.40+.1*abs(x),z,'W','Y',.06,(80,0,x*60)) for x,z in ((-.36,.40),(.38,.36),(.34,-.10),(-.34,-.12))])),
 'doctor':     ('Doctor’s coat', lambda:(torso('S'),mg('W',lambda:[tb('W',.17,[(q*.40,-.02,.52),(q*.42,-.06,.10),(q*.42,-.06,-.3)],[1,1.25,1.25]) for q in (-1,1)],.03,3),two(lambda q:tb('W',.175,[(q*.42,.02,.54),(q*.58,.0,.28),(q*.65,-.04,-.10),(q*.65,-.06,-.4)])),tb('D',.03,[(-.22,-.20,.76),(-.20,-.44,.42),(0,-.50,.20),(.20,-.44,.42),(.22,-.20,.76)]),cy(0,-.52,.16,.06,.04,'~X',(86,0,0)))),
 'pirate':     ('Pirate captain', lambda:(torso('W'),mg('M',lambda:[tb('M',.17,[(q*.40,-.02,.52),(q*.42,-.06,.10),(q*.42,-.06,-.3)],[1,1.25,1.25]) for q in (-1,1)],.03,3),two(lambda q:(tb('M',.175,[(q*.42,.02,.54),(q*.58,.0,.28),(q*.65,-.04,-.10),(q*.65,-.06,-.4)]),tb('~Y',.02,[(q*.26,-.38,.50),(q*.24,-.48,.10),(q*.24,-.50,-.2)]),[s(q*.32,-.48,z,.03,'~Y',sub=3) for z in (.30,.14,-.02)])),puffs_('W',[(0,-.38,.56,.10),(-.08,-.40,.48,.08),(.08,-.40,.48,.08),(0,-.44,.40,.08)]))),
 'astronaut':  ('Space suit', lambda:(torso('W',.05),rg(0,0,.78,.33,.075,'~X',(6,0,0)),bx(0,-.47,.26,.34,.10,.22,'A',(-4,0,0),.03),s(-.09,-.53,.29,.035,'~R',sub=3),s(0,-.53,.29,.035,'~Y',sub=3),s(.09,-.53,.29,.035,'~G',sub=3),two(lambda q:rg(q*.60,-.02,.24,.20,.03,'B',(0,q*14,0))))),
 'jersey':     ('Lucky jersey', lambda:(torso('F'),neck_ring('Y',.055),pr('Y',[(-.05,0),(.05,0),(.05,.32),(-.03,.32),(-.12,.24),(-.05,.24)],.03,0,-.45,.12,(-4,0,0),.01),two(lambda q:rg(q*.62,-.03,.10,.185,.03,'Y',(0,q*8,0))))),
 'pajamas':    ('Starry pajamas', lambda:(torso('#5a6fc0'),[star('Y',.055,.025,x,-.44+.03*abs(x)*3,z,(-4,0,x*50),b=.008) for x,z in ((-.28,.36),(.26,.42),(-.06,.20),(.30,.12),(-.30,.0),(.08,-.06))],neck_ring('W',.05),buttons('W',(.42,.24,.06),0,.03))),
 'xmas':       ('Christmas sweater', lambda:(torso('R',.02),neck_ring('W',.075,.76),stripes_('W',(.12,-.12),.03,.022),[bx(x,-.47+.03*abs(x)*3,.0+.028*(i%2),.045,.02,.045,'W',(-4,45,0),.005) for i,x in enumerate([-.36+j*.09 for j in range(9)])],grp((0,-.46,.36),(-6,0,0),lambda:(cone(0,0,-.12,.15,.26,'F'),s(0,0,.16,.035,'~Y',sub=3))))),
 'witch':      ('Moonlight robe', lambda:(torso('Z',.02),neck_ring('V',.08,.76),[star('~Y',.05,.02,x,-.45+.03*abs(x)*3,z,(-4,0,x*50),b=.006) for x,z in ((-.26,.34),(.28,.20),(-.12,.04))],pr('~Y',[(cos(a)*.11,sin(a)*.11) for a in [pi*.4+i*pi*1.2/12 for i in range(13)]]+[(cos(a)*.085+.045,sin(a)*.085) for a in [pi*1.6-i*pi*1.2/12 for i in range(13)]],.03,.06,-.46,.38,(-6,0,0),.006))),
 'dino':       ('Dino onesie', lambda:(torso('#57b05a',.03),lt('#d8e8a0',[(0,-.3),(.30,-.3),(.30,.30),(.20,.46),(0,.50)],0,-.20,0,sub=1),[tb('#8fc46a',.016,[(-.22,-.49,z),(0,-.51,z-.02),(.22,-.49,z)]) for z in (.30,.16,.02,-.12)],neck_ring('#57b05a',.10,.76))),
 'bee':        ('Bumblebee suit', lambda:(torso('Y',.03),stripes_('Z',(.40,.20,.0,-.2),.04,.05),neck_ring('W',.09,.76))),
 'wedding':    ('Wedding dress', lambda:(torso('W',0,'W'),skirted('W'),rg(0,-.02,.66,.33,.05,'W',(6,0,0),(1,.86,1)),[s(cos(a)*.36,-.04+sin(a)*.32,.66,.03,'~W',sub=3) for a in [pi+i*pi/9 for i in range(10)]],flower(0,-.45,.20,'P','Y',.09,(84,0,0)),flower(-.13,-.44,.18,'W','P',.07,(84,0,0)),flower(.13,-.44,.18,'W','P',.07,(84,0,0)))),
 'royal':      ('Royal robe', lambda:(torso('~R',.03),mg('W',lambda:[tb('W',.13,[(-.40,-.04,.62),(-.24,-.30,.66),(0,-.38,.60),(.24,-.30,.66),(.40,-.04,.62)]),tb('W',.10,[(0,-.42,.56),(0,-.48,.20),(0,-.50,-.3)])],.03,3),[s(x,-.47-.02*(z<.5),z,(.022,.016,.04),'Z',sub=3) for x,z in ((-.28,.66),(-.10,.62),(.12,.60),(.28,.68),(.03,.40),(-.03,.22),(.03,.04))],s(0,-.52,.56,.05,'~Y'))),
 'knight':     ('Tin knight armor', lambda:(torso('*X',.03),neck_ring('*X',.07,.76),two(lambda q:(s(q*.50,-.02,.52,(.22,.22,.18),'*X'),s(q*.30,-.34,.60,.03,'~Y',sub=3))),hrt('~R',.24,.05,0,-.47,.30,(-4,0,0),.015),rg(0,0,.02,.555,.035,'~Y',Z0,(1,.78,1)))),
 'vest':       ('Clockwork vest', lambda:(torso('K'),mg('Q',lambda:[tb('Q',.15,[(q*.30,-.10,.56),(q*.33,-.12,.10),(q*.33,-.12,-.3)],[.9,1.35,1.35]) for q in (-1,1)],.03,3),buttons('~Y',(.20,.06,-.08),.10,.03),tb('~Y',.014,[(.12,-.47,.10),(.24,-.48,.00),(.36,-.42,.10)]),bow('M',0,-.36,.68,.6))),
 'tux':        ('Penguin tuxedo', lambda:(torso('W'),mg('Z',lambda:[tb('Z',.17,[(q*.40,-.02,.52),(q*.42,-.06,.10),(q*.42,-.06,-.3)],[1,1.25,1.25]) for q in (-1,1)],.03,3),two(lambda q:(tb('Z',.175,[(q*.42,.02,.54),(q*.58,.0,.28),(q*.65,-.04,-.10),(q*.65,-.06,-.4)]))),bow('~Z',0,-.36,.66,.75),buttons('~Z',(.40,.24,.08),0,.028))),
}
def puffs_(k, pts): return mg(k,lambda:[s(x,y,z,r,k) for x,y,z,r in pts],.03,3)
BACK = {'hero': lambda: mg('R', lambda: [s(0,.34,.30,(.74,.10,.60),'R'), s(0,.34,-.20,(.86,.12,.40),'R')], .04, 4), 'bee': lambda: two(lambda q: s(q*.72,.34,.78,(.34,.05,.22),'#dff1f5',(0,q*-32,0)))}
# ----- hats: brim(z) sits on the forehead -----
Z = 1.90; R = .665
def dome(k, h=.52, r=R, z=Z, y=.10): lt(k,[(0,-.02),(r,-.02),(r*1.005,.08),(r*.93,h*.5),(r*.62,h*.86),(r*.24,h*.99),(0,h)],0,y,z,(6,0,0),1)
def brim(k, w=.30, z=Z, y=.10, tilt=6, wave=0, th=.05): lt(k,[(R*.9,0),(R+w,-.02),(R+w+.02,.01),(R+w,.04),(R*.9,th)],0,y,z,(tilt,0,0),1,warp=(lambda a,q,_z:q*(1+wave*cos(5*a)*(q>R))) if wave else None)
def band(k, z=Z+.07, w=.045, r=R, y=.10): rg(0,y,z,r,w,k,(6,0,0))
def top(k, h=.62, r=.50, z=Z, y=.10, flare=1.06): cy(0,y+.02,z+h/2,r,h,k,(6,0,0),r*flare,.04)
def arc_band(k, w=.05, r=.70, y=.02): tb(k,w,[(cos(a)*r,y,1.52+sin(a)*r*.98) for a in [pi*(.04+.92*i/16) for i in range(17)]])
HAT = {                                                          # name, how high hair may show (None: all of it), build
 'bow':      ('Big pink bow', None, lambda:grp((.40,-.10,2.14),(0,22,0),lambda:bow('H',0,0,0,1.5))),
 'tiara':    ('Silver tiara', None, lambda:(tb('~X',.028,[(cos(a)*.66,-.06-.30*sin(a),1.86+.26*sin(a)) for a in [pi*(.06+.88*i/14) for i in range(15)]]),[cone(cos(a)*.62,-.08-.30*sin(a),1.88+.26*sin(a),.05,.12+.14*(1-abs(i-3)/3),'~X') for i,a in enumerate([pi*(.26+.48*j/6) for j in range(7)])],s(0,-.42,2.20,.055,'~H'),two(lambda q:s(q*.24,-.38,2.17,.035,'~S')))),
 'flowers':  ('Flower crown', None, lambda:[flower(cos(a)*.66,.06+sin(a)*.58,2.00-.05*sin(a),k,'Y',.15,(34,0,math.degrees(a)+90)) for a,k in zip([pi*(1.0+i/8) for i in range(9)]+[.1,pi-.1],'PWHYPWHPWHW')]),
 'crown':    ('Golden crown', 2.02, lambda:grp((0,.08,.10),(4,0,0),lambda:(cy(0,0,Z+.10,.56,.20,'~Y',b=.02),[cone(cos(a)*.52,sin(a)*.52,Z+.17,.10,.28,'~Y') for a in [i*TAU/9+.17 for i in range(9)]],[s(cos(a)*.57,sin(a)*.57,Z+.10,.05,'~'+'RBG'[i%3],sub=3) for i,a in enumerate([i*TAU/9-.18 for i in range(9)])]))),
 'beret':    ('Painter’s beret', 1.98, lambda:(mg('M',lambda:[s(.12,.12,2.12,(.74,.62,.24),'M',(0,14,0)),s(0,.10,1.98,(.64,.58,.14),'M',(0,8,0))],.035,5),cp((.16,.12,2.32),(.18,.12,2.44),.035,'M'))),
 'beanie':   ('Bobble hat', 1.96, lambda:(dome('Q',.56),[rg(0,.10,Z+.02+i*.07,R+.01,.045,'QW'[i%2],(6,0,0)) for i in range(3)],mg('W',lambda:[s(cos(a)*.08,.10+sin(a)*.08,Z+.62+b,.10,'W') for a,b in ((0,0),(2,.05),(4,.02),(5,-.05),(1,-.05),(3,.08))],.03,1,.03))),
 'sunhat':   ('Garden sun hat', 1.94, lambda:(brim('E',.46,wave=.03),dome('E',.46,.60),band('H',Z+.08,.05,.61),flower(-.42,-.42,Z+.08,'W','Y',.12,(70,0,-40)))),
 'party':    ('Birthday cone', 2.10, lambda:grp((0,.02,2.06),(8,-8,0),lambda:partyhat(-.02,'H',0,.23))),
 'tophat':   ('Ringmaster’s hat', 1.95, lambda:(brim('Z',.20),top('Z',.62,.54),band('R',Z+.10,.07,.545))),
 'witchhat': ('Witch’s hat', 1.95, lambda:(brim('Z',.40,wave=.03),mg('Z',lambda:[tb('Z',.56,[(0,.10,Z),(.02,.14,Z+.24),(.08,.16,Z+.42),(.24,.12,Z+.56)],[1,.66,.34,.12])],.035,3),band('V',Z+.07,.07,.555),bx(0,-.475,Z+.02,.18,.05,.16,'~Y',(6,0,0),.03))),
 'santahat': ('Santa hat', 1.97, lambda:(rg(0,.08,Z+.03,.64,.13,'W',(6,0,0)),mg('R',lambda:[tb('R',.60,[(0,.10,Z+.06),(.08,.14,Z+.30),(.42,.14,Z+.42),(.76,.06,Z+.18)],[1,.70,.38,.16])],.04,4),s(.84,.03,Z+.04,.15,'W'))),
 'bunnyears':('Bunny ears', None, lambda:(arc_band('W',.045),two(lambda q:(s(q*.28,.02,2.42,(.13,.08,.30),'W',(0,q*12,0)),s(q*.28,-.05,2.42,(.075,.04,.21),'P',(0,q*12,0)))))),
 'catears':  ('Kitty ears', None, lambda:(arc_band('Z',.04),two(lambda q:(pr('Z',[(-.18,0),(.18,0),(q*.05,.34)],.12,q*.40,.02,2.06,(0,q*20,0),.05),pr('P',[(-.10,0),(.10,0),(q*.03,.20)],.06,q*.40,-.05,2.08,(0,q*20,0),.03))))),
 'chefhat':  ('Chef’s hat', 1.96, lambda:(cy(0,.10,Z+.12,.60,.28,'W',(6,0,0)),mg('W',lambda:[s(cos(a)*.40,.12+sin(a)*.36,Z+.42,(.32,.30,.24),'W') for a in [i*TAU/7 for i in range(7)]]+[s(0,.12,Z+.48,(.44,.40,.24),'W')],.04,4))),
 'cowboy':   ('Cowgirl hat', 1.95, lambda:(mg('N',lambda:[lt('N',[(0,0),(R+.42,0),(R+.44,.03),(R+.42,.06),(0,.06)],0,.10,Z,(6,0,0),1,warp=lambda a,q,z:q*(1-.26*sin(a)**2))],.03,2),mg('N',lambda:[s(q*.16,.10,Z+.30,(.36,.46,.32),'N') for q in (-1,1)]+[cy(0,.10,Z+.12,.56,.24,'N')],.035,5),band('Y',Z+.08,.045,.565),star('~X',.13,.04,0,-.50,Z+.06,(6,0,0),b=.012),two(lambda q:mg('N',lambda:[tb('N',.06,[(q*1.0,-.36,Z+.06),(q*1.10,.10,Z+.20),(q*1.0,.50,Z+.06)])],.03,2)))),
 'pirate':   ('Captain’s hat', 1.95, lambda:(mg('Z',lambda:[s(0,.08,Z+.14,(.72,.62,.26),'Z'),s(0,-.38,Z+.24,(.70,.12,.28),'Z',(-10,0,0)),*[s(q*.66,-.10,Z+.12,(.26,.34,.14),'Z',(0,q*14,0)) for q in (-1,1)]],.035,4),tb('~Y',.024,[(-.82,-.34,Z+.12),(-.48,-.50,Z+.40),(0,-.52,Z+.54),(.48,-.50,Z+.40),(.82,-.34,Z+.12)]),s(0,-.52,Z+.28,(.12,.05,.11),'W'),bx(0,-.52,Z+.17,.12,.05,.07,'W',r=.02),two(lambda q:(s(q*.045,-.57,Z+.29,(.028,.015,.034),'Z',sub=3),cp((q*.18,-.52,Z+.10),(q*-.18,-.52,Z+.02),.026,'W'))))),
 'wizard':   ('Star wizard hat', 1.95, lambda:(brim('B',.34),lt('B',[(0,0),(.56,0),(.54,.06),(.24,.40),(.03,.64),(0,.65)],0,.12,Z,(4,0,0),1),[star('~Y',.07,.03,x,y,z,(24,0,x*60),b=.008) for x,y,z in ((-.24,-.36,Z+.16),(.20,-.34,Z+.20),(-.02,-.24,Z+.36),(.34,-.26,Z+.06))])),
 'gradcap':  ('Scholar’s cap', 1.95, lambda:(cy(0,.10,Z+.10,.60,.28,'U',(6,0,0)),bx(0,.06,Z+.28,1.24,1.24,.07,'U',(6,0,45),.02),s(0,.06,Z+.34,.05,'~Y'),tb('~Y',.022,[(0,.06,Z+.34),(.40,-.30,Z+.33),(.56,-.42,Z+.10)]),s(.56,-.42,Z+.02,(.05,.05,.10),'~Y'))),
 'propeller':('Propeller cap', 1.97, lambda:([dome_seg(k,i) for i,k in enumerate('RYBGRY')],cy(0,-.58,Z-.0,.34,.05,'R',(10,0,0)),cp((0,.10,Z+.44),(0,.10,Z+.60),.03,'~X'),two(lambda q:s(q*.24,.10,Z+.60,(.24,.07,.03),'Y' if q>0 else 'R',(20*q,0,0))),s(0,.10,Z+.61,.055,'~X'))),
 'headphones':('Studio headphones', None, lambda:(arc_band('Z',.06,.74),two(lambda q:(cy(q*.72,.02,1.48,.22,.16,'H',(0,90,0)),cy(q*.80,.02,1.48,.13,.06,'~X',(0,90,0)))))),
 'viking':   ('Viking helmet', 1.96, lambda:(dome('*X',.50),band('~Y',Z+.02,.05),tb('~Y',.04,[(0,-.56,Z+.06),(0,-.34,Z+.38),(0,.10,Z+.52),(0,.5,Z+.38)]),two(lambda q:tb('K',.13,[(q*.60,.10,Z+.14),(q*.88,.10,Z+.22),(q*.98,.10,Z+.50)],[1.1,.9,.2])))),
 'sailorhat':('Sailor cap', 1.96, lambda:(cy(0,.10,Z+.06,.62,.16,'U',(6,0,0)),mg('W',lambda:[s(0,.12,Z+.24,(.76,.68,.16),'W',(6,0,0))],.035,3),lt('Z',[(0,0),(.40,0),(.40,.04),(0,.04)],0,-.40,Z-.03,(16,0,0),1),s(0,-.52,Z+.08,(.06,.03,.09),'~Y'),cp((-.08,-.53,Z+.10),(.08,-.53,Z+.10),.018,'~Y'))),
 'lucky':    ('Leprechaun hat', 1.95, lambda:(brim('G',.24),top('G',.56,.54),band('Z',Z+.10,.075,.545),bx(0,-.48,Z+.06,.22,.05,.19,'~Y',(6,0,0),.03),bx(0,-.50,Z+.06,.12,.05,.10,'Z',(6,0,0),.02),[hrt('L',.13,.03,.36+u,-.40,Z+.22+v,(0,a,0),.01) for u,v,a in ((0,.08,0),(-.08,-.02,-112),(.08,-.02,112))])),
 'samhat':   ('Star-spangled hat', 1.95, lambda:(brim('B',.22),[cy(0,.12,Z+.24+i*.12,.545+.008*i,.125,'WR'[i%2],(6,0,0),b=.015) for i in range(4)],cy(0,.11,Z+.11,.565,.17,'B',(6,0,0),b=.02),[star('W',.07,.03,cos(a)*.57,.10+sin(a)*.57,Z+.10-.06*sin(a)-.06,(0,0,math.degrees(a)+90),b=.008) for a in (-2.3,-1.93,-1.57,-1.2,-.84)])),
 'earmuffs': ('Fluffy earmuffs', None, lambda:(arc_band('S',.04,.73),two(lambda q:mg('W',lambda:[s(q*.72+.03*cos(a),.02+.10*sin(a),1.48+.10*cos(a),.15,'W') for a in [i*TAU/7 for i in range(7)]],.03,1,.03)))),
 'antennae': ('Bee antennae', None, lambda:(arc_band('Z',.035),two(lambda q:(tb('Z',.024,[(q*.22,.02,2.20),(q*.30,-.04,2.38),(q*.44,-.08,2.44)]),s(q*.46,-.08,2.44,.075,'~Y'))))),
 'unicorn':  ('Unicorn horn', None, lambda:(arc_band('_',.035),lt('~Y',[(0,0),(.12,0),(.085,.16),(.05,.32),(.01,.46),(0,.47)],0,-.16,2.10,(14,0,0),1),tb('W',.018,[(cos(a)*(.115-.011*i),-.16-.02*i+sin(a)*(.115-.011*i),2.12+.045*i) for i,a in enumerate([j*.9 for j in range(9)])]),two(lambda q:(pr('W',[(-.10,0),(.10,0),(q*.03,.22)],.09,q*.40,.04,2.06,(0,q*18,0),.035),flower(q*.26,-.22,2.10,'PH'[q>0],'Y',.09,(50,0,q*20)))))),
 'gears':    ('Clockwork headband', None, lambda:(arc_band('N',.05),grp((-.36,-.12,2.06),(80,0,-20),lambda:gear(.24,10,.07,c('~J'),clay.g,Z0,Z0,hole=.08)),grp((-.10,-.16,2.24),(80,0,0),lambda:gear(.15,8,.06,c('*C'),clay.g,Z0,Z0,hole=.05)))),
 'toadstool':('Toadstool cap', 1.98, lambda:(lt('R',[(0,-.02),(.84,-.02),(.90,.06),(.80,.26),(.48,.46),(0,.54)],0,.08,Z,(6,0,0),2),[s(x,y,z,(.11,.09,.07),'W',(r_,0,0)) for x,y,z,r_ in ((-.44,-.50,Z+.18,50),(.10,-.62,Z+.20,54),(.56,-.38,Z+.16,40),(-.14,-.30,Z+.40,30),(.30,-.16,Z+.44,16))])),
 'leaves':   ('Autumn leaf crown', None, lambda:[leaf(k,cos(a)*.66,.06+sin(a)*.58,2.02-.05*sin(a)+(.05 if i%2 else 0),(20,-34 if cos(a)>0 else 34,math.degrees(a)+90),1.15) for i,(a,k) in enumerate(zip([pi*(1.0+i/12) for i in range(13)],'ROYJROYJROYJR'))]),
 'strawhat': ('Harvest straw hat', 1.95, lambda:(brim('J',.40,wave=.02),dome('J',.44,.60),band('R',Z+.08,.055,.61),[s(-.36+u,-.48,Z+.10+v,(.05,.05,.05),k,sub=3) for u,v,k in ((0,0,'O'),(.09,.03,'Y'),(.04,.10,'R'))],leaf('G',-.46,-.44,Z+.14,(0,30,0),.7))),
 'halo':     ('Angel halo', None, lambda:(rg(0,.04,2.42,.36,.05,'!Y',(14,0,0)),)),
 'veil':     ('Bridal veil', None, lambda:([flower(cos(a)*.60,.06+sin(a)*.54,2.02-.05*sin(a),k,'Y',.11,(34,0,math.degrees(a)+90)) for a,k in zip([pi*(1.1+.8*i/7) for i in range(8)],'WPWWPWWP')],)),
 'candy':    ('Candy headband', None, lambda:(arc_band('H',.05),grp((-.40,-.06,2.10),(0,-24,0),lambda:(cy(0,0,0,.17,.08,'~R',(90,0,0)),tb('W',.024,[(cos(a)*.03*a,-.05,sin(a)*.03*a) for a in [i*.5 for i in range(1,11)]]))),grp((-.12,-.06,2.24),(0,-8,0),lambda:(s(0,0,0,.10,'~S'),two(lambda q:cone(q*.09,0,0,.08,.13,'S',(0,q*90,0))))),grp((.18,-.06,2.24),(0,10,0),lambda:s(0,0,0,.11,'~Y')),grp((.42,-.06,2.10),(0,26,0),lambda:(cy(0,0,0,.14,.09,'~G',(90,0,0)),cy(0,-.02,0,.05,.09,'W',(90,0,0)))))),
 'tricorn':  ('Tricorn hat', 1.95, lambda:(mg('U',lambda:[s(0,.10,Z+.10,(.60,.54,.36),'U'),*[tb('U',.10,[(cos(a)*.88,.12+sin(a)*.80,Z+.10),(cos((a+b)/2)*.60,.12+sin((a+b)/2)*.58,Z+.26),(cos(b)*.88,.12+sin(b)*.80,Z+.10)],[.8,1.3,.8]) for a,b in ((-pi/2,pi/6),(pi/6,5*pi/6),(5*pi/6,1.5*pi))]],.035,4),*[tb('~Y',.026,[(cos(a)*.90,.12+sin(a)*.82-.04,Z+.19),(cos((a+b)/2)*.63,.10+sin((a+b)/2)*.61-.04,Z+.39),(cos(b)*.90,.12+sin(b)*.82-.04,Z+.19)]) for a,b in ((-pi/2,pi/6),(5*pi/6,1.5*pi))],s(-.42,-.40,Z+.26,(.10,.05,.10),'R'),s(-.42,-.445,Z+.26,(.045,.03,.045),'~Y'))),
 'service':  ('Service cap', 1.95, lambda:grp((0,.06,Z-.04),(6,0,0),lambda:(mg('#5d7046',lambda:[pr('F',[(-.62,0),(.62,0),(.56,.28),(0,.44),(-.56,.28)],1.00,0,.06,.02,b=.12)],.035,3),tb('~Y',.020,[(-.60,-.50,.20),(0,-.51,.27),(.60,-.50,.20)]),star('~Y',.12,.05,.26,-.50,.15,b=.014)))),
 'dinohood': ('Dino hood', 1.90, lambda:(mg('#57b05a',lambda:[s(0,.14,1.76,(.76,.64,.62),'G',sub=5)],.035,2) and None,[cone(0,.0+i*.16,2.36-.05*i*i,.12,.22,'Y',(-10-i*12,0,0)) for i in range(3)],two(lambda q:(s(q*.30,-.34,2.18,.13,'W'),s(q*.30,-.45,2.19,.06,'Z'),s(q*.26,-.52,1.98,.022,'F',sub=3))))),
}
def dome_seg(k, i, n=6):
    import bpy; vs = []; m = 8; J = 8
    for j in range(J+1):
        t = pi/2*j/J
        for q in range(m+1): a = TAU*(i+q/m)/n; vs.append((cos(a)*cos(t)*R, .10+sin(a)*cos(t)*R*.95, Z+sin(t)*.48-.06*sin(a)*cos(t)))
    fs = [(j*(m+1)+q, j*(m+1)+q+1, (j+1)*(m+1)+q+1, (j+1)*(m+1)+q) for j in range(J) for q in range(m)]
    me = bpy.data.meshes.new('d'); me.from_pydata(vs, [], fs); me.update(); o = bpy.data.objects.new('d', me); kit.C.collection.objects.link(o); d = o.modifiers.new('s','SOLIDIFY'); d.thickness = .04; kit._done(o, c(k), clay.g)
# ----- glasses: lenses at the eyes -----
EX, EY, EZ = .235, -.60, 1.50
def temples(k, r=.022): two(lambda q: tb(k,r,[(q*.44,-.53,EZ+.03),(q*.62,-.30,EZ+.03),(q*.66,.0,EZ+.02)]))
def bridge(k, r=.026, w=.07): tb(k,r,[(-w,EY-.02,EZ+.02),(0,EY-.05,EZ+.05),(w,EY-.02,EZ+.02)])
def lens(k, line, frame, d=.03, w=.034): two(lambda q: (k and pr(k,[(q*x,z) for x,z in line][::q],.014,q*EX,EY-.015+.03,EZ,(0,0,q*14),.004), tb(frame,w,[(q*EX+q*x*cos(rad(14)),EY-.02+x*sin(rad(14))+.02,EZ+z) for x,z in line],closed=True,smooth=len(line)>12)))
FACE = {
 'round':    ('Round spectacles', lambda:(lens(None,ov(.17,.17,24),'~Z',w=.026),bridge('~Z'),temples('~Z'))),
 'reading':  ('Gold reading glasses', lambda:(lens(None,ov(.18,.13,24),'~Y',w=.022),bridge('~Y'),temples('~Y'))),
 'cateye':   ('Cat-eye glasses', lambda:(lens(None,[(-.16,.06),(0,.10),(.14,.13),(.27,.20),(.20,.02),(.10,-.12),(-.06,-.13),(-.16,-.05)],'~R',w=.032),bridge('~R'),temples('~R'))),
 'shades':   ('Cool shades', lambda:(lens('~Z',ov(.185,.155,24),'~Z',w=.034),bridge('~Z'),temples('~Z'),two(lambda q:cp((q*EX-.07,EY-.07,EZ+.04),(q*EX-.01,EY-.07,EZ+.09),.012,'W')))),
 'aviators': ('Aviators', lambda:(lens('~#3f6d63',[(-.16,.10),(0,.13),(.16,.11),(.17,-.02),(.08,-.15),(-.04,-.16),(-.14,-.05)],'~Y',w=.02),bridge('~Y',.02),tb('~Y',.018,[(-.10,EY-.05,EZ+.13),(0,EY-.07,EZ+.14),(.10,EY-.05,EZ+.13)]),temples('~Y',.018))),
 'hearts':   ('Heart shades', lambda:(lens('~H',heart_line(.40,30),'~R',w=.028),bridge('~R'),temples('~R'))),
 'stars':    ('Star shades', lambda:(lens('~B',poly(5,.23,90,.115),'~Y',w=.026),bridge('~Y'),temples('~Y'))),
 'monocle':  ('Monocle', lambda:(tb('~Y',.028,[(EX+cos(a)*.18*.97,EY+.02+cos(a)*.05,EZ+sin(a)*.18) for a in [i*TAU/24 for i in range(24)]],closed=True),tb('~Y',.012,[(EX+.17,EY+.06,EZ-.06),(.52,-.44,1.20),(.46,-.44,.96),(.36,-.44,.74)]))),
 'movie':    ('3D movie glasses', lambda:(two(lambda q:pr('~R' if q<0 else '~B',rr(.30,.20,.03),.014,q*EX,EY+.01,EZ,(0,0,q*14),.004)),two(lambda q:tb('W',.036,[(q*EX+q*x*cos(rad(14)),EY+x*sin(rad(14)),EZ+z) for x,z in ((-.17,-.12),(.17,-.12),(.17,.12),(-.17,.12))],closed=True,smooth=False)),bridge('W',.034),temples('W',.028))),
 'snorkel':  ('Snorkel mask', lambda:(pr('~#bfe6ee',rr(.86,.40,.14),.05,0,EY-.02,EZ+.02,b=.015),tb('~B',.05,[(x,EY-.03+abs(x)*.22,EZ+.02+z) for x,z in rr(.90,.44,.16,4)],closed=True),s(0,EY-.05,EZ-.18,(.10,.08,.10),'~B'),temples('Z',.035),tb('~O',.045,[(.16,-.60,1.14),(.52,-.52,1.12),(.74,-.30,1.36),(.78,-.16,1.90),(.76,-.10,2.36)]),rg(.76,-.10,2.34,.045,.02,'~Y'))),
 'goggles':  ('Inventor goggles', lambda:(two(lambda q:(cy(q*EX,EY+.02,EZ+.02,.20,.12,'~J',(90,0,q*14)),cy(q*EX,EY-.03,EZ+.02,.145,.10,'~#27474d',(90,0,q*14)),[s(q*EX+cos(a)*.17,EY-.045,EZ+.02+sin(a)*.17,.018,'~X',sub=2) for a in [i*TAU/6 for i in range(6)]],cp((q*EX-.05,EY-.09,EZ+.05),(q*EX+.0,EY-.09,EZ+.09),.012,'W'))),bridge('N',.035),temples('N',.05))),
 'eyepatch': ('Pirate eye patch', lambda:(s(-EX,EY+.045,EZ+.0,(.17,.05,.17),'Z'),tb('Z',.020,[(-.60,-.20,1.60),(-.42,-.45,1.60),(-.24,-.58,1.66),(0,-.56,1.76),(.30,-.44,1.90),(.50,-.20,2.0)]))),
 'mask':     ('Masquerade mask', lambda:(two(lambda q:(pr('~V',[(q*x,z) for x,z in ((.03,-.02),(.10,-.12),(.26,-.15),(.42,-.06),(.52,.16),(.40,.14),(.24,.20),(.10,.16),(.03,.08))][::q],.05,0,EY-.03,EZ+.02,(0,0,0),.015,holes=()),tb('~Y',.016,[(q*x,EY-.065,EZ+.02+z) for x,z in ((.03,-.02),(.10,-.12),(.26,-.15),(.42,-.06),(.52,.16),(.40,.14),(.24,.20),(.10,.16),(.03,.08))]),s(q*EX,EY-.055,EZ+.02,(.10,.012,.075),'Z'),s(q*(EX-.03),EY-.07,EZ+.05,(.022,.01,.022),'W',sub=3))),[s(.50+.06*i,EY+.06,EZ+.32+.05*i,(.05,.02,.20),k,(0,18+12*i,0)) for i,k in enumerate(('H','Y','S'))])),
}
# ----- round her neck, and at her ears -----
def strand(k, r=.045, n=15, z=.62, R=.33, drop=.10): [s(cos(a)*R,-.06+sin(a)*R*1.02,z+drop*(1+sin(a))-.0,r,k if isinstance(k,str) and len(k)<8 and not k.isalpha() else ('~'+k[i%len(k)]),sub=3) for i,a in enumerate([pi+pi*i/(n-1) for i in range(n)])]
def chain(k, r=.014, z=.46, R=.30): tb(k,r,[(cos(a)*R,-.10+sin(a)*R*1.12,z+.24*(1+sin(a))**.8) for a in [pi+pi*i/14 for i in range(15)]])
NECK = {
 'pearls':   ('String of pearls', lambda:strand('~W',.05,14)), 'beads': ('Candy beads', lambda:strand('RYBGVO',.055,13)),
 'heart':    ('Heart pendant', lambda:(chain('~Y'),hrt('~R',.17,.06,0,-.49,.40,(-8,0,0),.02))),
 'star':     ('Star pendant', lambda:(chain('~X'),star('~Y',.11,.04,0,-.49,.40,(-8,0,0),b=.012))),
 'scarf':    ('Knitted scarf', lambda:(rg(0,-.04,.76,.30,.115,'R',(10,0,0)),bx(.20,-.44,.36,.20,.09,.52,'R',(-6,0,-4),.03),[bx(.20,-.445,z,.21,.095,.05,'W',(-6,0,-4),.015) for z in (.24,.38)],[cp((.13+i*.047,-.46,.10),(.13+i*.047,-.47,.02),.014,'W') for i in range(4)])),
 'bowtie':   ('Polka bow tie', lambda:(bow('B',0,-.36,.72,1.0),[s(q*x,-.44,.72+z,.022,'W',sub=3) for q in (-1,1) for x,z in ((.12,.02),(.22,.06),(.22,-.04),(.30,.01))])),
 'medal':    ('Winner’s medal', lambda:(two(lambda q:tb('B',.035,[(q*.26,.04,.80),(q*.18,-.34,.60),(q*.03,-.47,.34)])),cy(0,-.49,.24,.13,.05,'~Y',(84,0,0),b=.015),star('*J',.08,.02,0,-.525,.24,(-6,0,0),b=.006))),
 'lei':      ('Flower lei', lambda:[flower(cos(a)*.35,-.08+sin(a)*.36,.58+.12*(1+sin(a)),k,'Y',.095,(70,0,math.degrees(a)+90),5) for a,k in zip([pi+pi*i/10 for i in range(11)],'HYPOHYPOHYP')]),
 'locket':   ('Golden locket', lambda:(chain('~Y'),s(0,-.49,.40,(.10,.045,.12),'~Y'),hrt('~Y',.10,.03,0,-.53,.40,(-6,0,0),.008))),
 'bell':     ('Jingle bell collar', lambda:(rg(0,-.03,.78,.27,.05,'R',(10,0,0)),s(0,-.38,.68,.095,'~Y'),cp((-.05,-.465,.655),(.05,-.465,.655),.012,'Z'))),
 'gemcollar':('Royal ruby collar', lambda:(rg(0,-.04,.72,.31,.035,'~Y',(12,0,0)),[s(cos(a)*.32,-.06+sin(a)*.33,.655+.06*(1+sin(a)),(.05,.035,.065),'~R' if i%2==0 else '~S',(0,0,0)) for i,a in enumerate([pi*1.12+pi*.76*j/8 for j in range(9)])])),
 'dove':     ('Dove pendant', lambda:(chain('~X'),mg('W',lambda:[s(.01,-.50,.36,(.075,.035,.050),'W',(0,-14,0)),s(-.075,-.50,.405,.036,'W'),pr('W',[(.04,-.02),(.17,-.05),(.15,.03),(.05,.03)],.03,0,-.50,.35,b=.006),pr('W',[(-.03,0),(.05,0),(.11,.15),(.01,.12)],.03,0,-.51,.37,b=.006)],.012,2),cone(-.105,-.50,.40,.016,.045,'Y',(0,-90,0)),tb('F',.007,[(-.15,-.51,.41),(-.13,-.51,.375),(-.15,-.51,.34)]),[leaf('G',-.155,-.515,z,(0,q*40,0),.16) for z,q in ((.40,1),(.365,-1),(.34,1))])),
 'poppy':    ('Red poppy', lambda:grp((-.28,-.47,.38),(74,0,-10),lambda:([s(u*.065,v*.065,0,(.078,.078,.030),'R',sub=3) for u,v in ((1,0),(-1,0),(0,1),(0,-1))],s(0,0,.034,(.036,.036,.022),'Z',sub=3),leaf('G',.10,-.12,-.01,(0,0,-46),.5))),),
 'jubilee':  ('Jubilee medallion', lambda:(two(lambda q:(tb('R',.030,[(q*.26,.04,.80),(q*.18,-.34,.60),(q*.03,-.47,.36)]),tb('B',.018,[(q*.215,.03,.78),(q*.145,-.365,.61),(q*.01,-.49,.38)]))),pr('~Y',poly(12,.17,90,.125),.04,0,-.49,.26,(-8,0,0),.01),pr('B',poly(12,.125,90,.095),.03,0,-.515,.26,(-8,0,0),.006),star('W',.088,.03,0,-.535,.26,(-8,0,0),b=.007))),
 'rosette':  ('Number one rosette', lambda:(two(lambda q:pr('B',[(-.05,0),(.05,0),(q*.03+.07,-.24),(q*.03,-.20),(q*.03-.07,-.24)],.02,-.26+q*.055,-.475,.32,(-8,q*-8,0),.005)),grp((-.26,-.485,.40),(80,0,0),lambda:(lt('B',[(0,0),(.15,0),(.155,.02),(.09,.035),(0,.035)],warp=lambda a,r,z:r*(1+(.09*cos(12*a) if r>.1 else 0)),sub=1),cy(0,0,.04,.085,.03,'~Y',b=.008),cp((0,-.045,.062),(0,.045,.062),.013,'R'),cp((0,.045,.062),(-.025,.022,.062),.011,'R'))))),
 'spyglass': ('Captain’s spyglass', lambda:(chain('N',.018),grp((0,-.51,.30),(0,62,0),lambda:(cy(0,0,-.12,.058,.16,'~J',b=.01),cy(0,0,.02,.047,.14,'N',b=.008),cy(0,0,.14,.038,.12,'~J',b=.008),rg(0,0,-.20,.058,.012,'~Y'),rg(0,0,.20,.038,.010,'~Y'),rg(0,0,-.05,.056,.009,'~Y'),cy(0,0,-.202,.046,.01,'~S',b=.002))),rg(0,-.49,.42,.028,.010,'~J',(86,0,0)))),
 'dreidel':  ('Dreidel charm', lambda:(chain('~X'),grp((0,-.50,.32),(-6,8,0),lambda:(bx(0,0,.02,.14,.12,.13,'~B',(0,0,0),.02),cone(0,0,-.035,.075,.085,'~B',(180,0,0)),cp((0,0,.08),(0,0,.14),.014,'~Y'),star('~Y',.045,.02,0,-.062,.02,b=.004))),)),
 'tape':     ('Tape measure', lambda:(rg(0,.0,.77,.27,.045,'Y',(10,0,0),(1,1,.9)),two(lambda q:(bx(q*.17,-.455,.33,.10,.03,.56 if q<0 else .74,'Y',(-7,q*-3,0),.008),bx(q*(.185 if q<0 else .19),-.485,(.05 if q<0 else -.04),.105,.034,.045,'~X',(-7,q*-3,0),.006),[bx(q*.17+(.022 if i%2 else .012),-.478,.56-i*.075,.055 if i%2 else .075,.012,.010,'Z',(-7,q*-3,0),.002) for i in range(7 if q<0 else 8)])))),
 'key':      ('Key to the workshop', lambda:(chain('~X'),rg(0,-.49,.44,.055,.02,'~Y',(86,0,0)),cp((0,-.49,.39),(0,-.50,.20),.018,'~Y'),[bx(.035,-.50,z,.06,.03,.025,'~Y',r=.005) for z in (.21,.26)])),
}
def ears(f): return lambda: two(lambda q: grp((q*.665,-.02,1.30), Z0, lambda: f(q)))
hook = lambda k='~Y': rg(0,0,.03,.03,.009,k,(90,0,0))
EARS = {
 'studs':    ('Gold studs', ears(lambda q:s(0,-.05,.05,.04,'~Y'))), 'pearl': ('Pearl drops', ears(lambda q:(hook(),s(0,0,-.05,.06,'~W')))),
 'hoops':    ('Golden hoops', ears(lambda q:rg(0,0,-.08,.12,.018,'~Y',(90,0,0)))), 'cherries': ('Cherry earrings', ears(lambda q:(tb('F',.010,[(-.05,0,-.12),(0,0,.02),(.06,0,-.16)]),s(-.05,0,-.15,.05,'~R'),s(.06,0,-.19,.05,'~R')))),
 'heartdrops':('Heart drops', ears(lambda q:(hook(),hrt('~R',.15,.05,0,0,-.08,b=.016)))), 'stardrops': ('Star drops', ears(lambda q:(hook(),star('~Y',.09,.035,0,0,-.08,b=.01)))),
 'geardrops':('Gear earrings', ears(lambda q:(hook('~J'),grp((0,0,-.10),(90,0,0),lambda:gear(.09,8,.035,c('~J'),clay.g,Z0,Z0,hole=.03))))), 'snowdrops': ('Snowflake earrings', ears(lambda q:(hook('~X'),[cp((-cos(a)*.09,0,-.10-sin(a)*.09),(cos(a)*.09,0,-.10+sin(a)*.09),.012,'~S') for a in (0,pi/3,2*pi/3)]))),
 'moons':    ('Moon and stars', ears(lambda q:(hook('~X'),pr('~X',[(cos(a)*.09,sin(a)*.09) for a in [pi*.4+i*pi*1.2/10 for i in range(11)]]+[(cos(a)*.068+.036,sin(a)*.068) for a in [pi*1.6-i*pi*1.2/10 for i in range(11)]],.03,.02,0,-.10,b=.005)))),
 'feathers': ('Feather earrings', ears(lambda q:(hook(),s(0,0,-.15,(.045,.02,.14),'Q'),s(q*.05,.01,-.12,(.035,.02,.11),'H',(0,q*-16,0))))), 'gems': ('Emerald drops', ears(lambda q:(hook(),s(0,0,-.09,(.055,.04,.08),'~G'),rg(0,0,-.09,.062,.012,'~Y',(90,0,0),(1,1.35,1))))),
 'bolts':    ('Lightning bolts', ears(lambda q:(hook(),pr('~Y',[(-.05,.06),(.03,.08),(.0,-.02),(.05,-.01),(-.03,-.17),(-.01,-.06),(-.06,-.07)],.03,0,0,-.08,b=.006)))),
}
VEIL = lambda: mg('#fbfaf5', lambda: [s(0,.30,1.50,(.84,.36,.74),'W'), s(0,.34,.70,(.98,.28,.80),'W')], .04, 5)
HOOD = lambda: s(0,.16,1.66,(.80,.62,.74),'#57b05a',sub=5)
BACKHAT = {'veil': VEIL, 'dinohood': HOOD}
def hide(make):
    """Built, but only as a gap: whatever stands behind it is cut away."""
    before = set(kit.C.scene.objects); make(); kit.C.view_layer.update()
    for o in set(kit.C.scene.objects)-before: o.is_holdout = True
def jobs():
    yield 'skin', 'skin', '', lambda: head(skin())
    for n, (b, f) in HAIR.items():
        yield f'hair-{n}-back', 'hair', '', lambda b=b: b(WHITE)
        yield f'hair-{n}', 'hair', '', lambda f=f: (hide(lambda: head('W')), hide(lambda: torso('W')) if n in ('long','wavy','fringe','lob') and 0 else None, f(WHITE))
    for n, (name, f) in BODY.items(): yield f'body-{n}', 'body', name, lambda f=f: (hide(lambda: head('W')), f())
    for n, f in BACK.items(): yield f'body-{n}-back', 'body', '', f
    for n, (name, clip, f) in HAT.items(): yield f'hat-{n}', 'hat', name, lambda f=f: (hide(lambda: (head('W'), cap('W'))), f())
    for n, f in BACKHAT.items(): yield f'hat-{n}-back', 'hat', '', f
    for n, (name, f) in FACE.items(): yield f'face-{n}', 'face', name, lambda f=f: (hide(lambda: head('W')), f())
    for n, (name, f) in NECK.items(): yield f'neck-{n}', 'neck', name, lambda f=f: (hide(lambda: (head('W'), torso('W',-.02))), f())
    for n, (name, f) in EARS.items(): yield f'ears-{n}', 'ears', name, lambda f=f: (hide(lambda: head('W')), f())
# where a point of the model lands in the picture, 0-1
def spot(x, y, z): e = rad(EL); return ((x-MID[0])/W+.5, .5-((z-MID[2])*cos(e)+(y-MID[1])*sin(e))/H)
def arg(name, default=''): return sys.argv[sys.argv.index(name)+1] if name in sys.argv else default
if __name__ == '__main__':
    mode, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); only = [x for x in arg('--only').split(',') if x]; force = arg('--force').split(','); k, n = map(int, arg('--part','0/1').split('/')); 
    import men; J = list(jobs())+list(men.jobs_man())
    if mode == 'render':
        for i, (id, kind, name, make) in enumerate(J):
            path = f'{out}/{id}.png'
            if i%n != k or (only and id not in only) or (os.path.exists(path) and id not in force and force != ['all']): continue
            t0 = time.time()
            try:
                reset(20); fresh(); lights(.95, 1); kit.area((0,-7,.6), (0,0,1.35), 4.5, 130, (1,.93,.87)); make(); clay.g = None
                if not [o for o in kit.C.scene.objects if o.type in ('MESH','CURVE') and not o.is_holdout]: continue
                camera(MID, EL, W, PX, aspect=H/W, dist=30); render(path); print(id, f'{time.time()-t0:.1f}s', flush=True)
            except Exception as e: print('FAILED', id, type(e).__name__, e, flush=True)
    elif mode == 'look':
        from PIL import Image, ImageChops
        cell = 236; tint = lambda im, col: Image.composite(ImageChops.multiply(im.convert('RGB'), Image.new('RGB', im.size, col)).convert('RGBA'), Image.new('RGBA', im.size), im.getchannel('A')); op = lambda n: Image.open(f'{out}/{n}.png').convert('RGBA') if os.path.exists(f'{out}/{n}.png') else None
        from PIL import ImageDraw
        def person(hair='bob', body='tee-coral', extra=(), hc='#6b3f22', clip=None):
            S0 = op('skin'); im = Image.new('RGBA', S0.size); put = lambda q: q and im.alpha_composite(q); hx = lambda n: op(n) and tint(op(n), hc)
            for e in extra: put(op(e+'-back'))
            put(hx(f'hair-{hair}-back')); put(op(f'body-{body}-back')); put(tint(S0, '#f3c39c')); put(op(f'body-{body}')); d = ImageDraw.Draw(im); [d.ellipse([sx*im.width-14, sy*im.height-19, sx*im.width+14, sy*im.height+19], fill='#33211a') for sx, sy in (spot(-.235,-.52,1.50), spot(.235,-.52,1.50))]
            f = hx(f'hair-{hair}')
            if clip and f: f.paste((0,0,0,0), (0, 0, f.width, round(spot(0,-.2,clip)[1]*f.height)))
            put(f); [put(op(e)) for e in extra]; return im
        groups = {'hair': [person(h) for h in HAIR], 'body': [person('bun', b) for b in BODY], 'hat': [person('lob', 'sweater', (f'hat-{h}',), clip=v[1]) for h, v in HAT.items()], 'face': [person('pixie', 'tee-stripe', (f'face-{h}',)) for h in FACE], 'neck': [person('bun', 'peacoat', (f'neck-{h}',)) for h in NECK], 'ears': [person('bun', 'denim', (f'ears-{h}',)) for h in EARS]}
        B = men.BOTH; K = lambda n: tint(op(n), '#6b3f22') if op(n) else None
        def man(hair='short', body='tee-navy', extra=(), beard='', clip=None):
            S0 = op('skin-m') or op('skin'); im = Image.new('RGBA', S0.size); put = lambda q: q and im.alpha_composite(q); b = body+('-m' if body in B['body'] else '')
            for e in extra: put(op(e+'-back'))
            put(K(f'hair-m{hair}-back')); put(op(f'body-{b}-back')); put(tint(S0, '#f3c39c')); put(op(f'body-{b}')); [put(op(e)) for e in extra if e.startswith('neck')]; q = beard and K(f'beard-{beard}')
            if q and beard == 'stubble': q.putalpha(q.getchannel('A').point(lambda v: v*.38))
            put(q); d = ImageDraw.Draw(im); [d.ellipse([sx*im.width-14, sy*im.height-19, sx*im.width+14, sy*im.height+19], fill='#33211a') for sx, sy in (spot(-.235,-.52,1.50), spot(.235,-.52,1.50))]; mx, my = spot(0,-.54,1.20); d.arc([mx*im.width-20, my*im.height-14, mx*im.width+20, my*im.height+10], 20, 160, fill='#7a2a18', width=5)
            f = K(f'hair-m{hair}')
            if clip and f: f.paste((0,0,0,0), (0, 0, f.width, round(spot(0,-.2,clip)[1]*f.height)))
            put(f); [put(op(e)) for e in extra if not e.startswith('neck')]; return im
        groups |= {'mhair': [man(h) for h in men.MHAIR], 'beard': [man(beard=h) for h in men.BEARD], 'mbody': [man('crew', b) for b in [*men.MBODY, *B['body']]], 'mhat': [man('short', 'flannel', (f'hat-{h}',), clip=v[1]) for h, v in [*men.MHAT.items(), *((h, HAT[h]) for h in B['hat'])]],
            'mface': [man('quiff', 'polo', (f'face-{h}',)) for h in men.MFACE], 'mneck': [man('crew', 'tee-stripe', (f'neck-{h}',)) for h in men.MNECK], 'mears': [man('buzz', 'hoodie', (f'ears-{h}',)) for h in men.MEARS]}
        for g_, ims in groups.items():
            if only and g_ not in only: continue
            cols = 7; sh = Image.new('RGB', (cols*170, -(-len(ims)//cols)*204), (74,104,108)); [sh.paste(im.resize((170,204)), (i%cols*170, i//cols*204), im.resize((170,204))) for i, im in enumerate(ims)]; sh.save(f'{out}/_{g_}.png')
    else:
        from PIL import Image
        dest = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'app/avatar'); os.makedirs(dest, exist_ok=True); meta = {'w':PX, 'h':round(PX*H/W), 'eyes':[spot(-.235,-.52,1.50), spot(.235,-.52,1.50)], 'mouth':spot(0,-.54,1.20), 'cheeks':[spot(-.40,-.44,1.28), spot(.40,-.44,1.28)], 'parts':{}, 'names':{}, 'sheets':{}, 'men':[i for i, kd, n_, _m in J if n_ and kd in ('beard','bodym','hatm','facem','neckm','earsm')], 'women':men.HERS}
        for n_, v in [*HAT.items(), *men.MHAT.items()]: v[1] and meta.setdefault('clip',{}).__setitem__(f'hat-{n_}', round(spot(0,-.2,v[1])[1],4))
        total = 0
        for kind in ('skin','hair','body','hat','face','neck','ears','skinm','hairm','beard','bodym','hatm','facem','neckm','earsm'):
            ims = [];
            for id, kd, name, _m in J:
                if kd != kind: continue
                if name: meta['names'][id] = name
                p = f'{out}/{id}.png'
                if not os.path.exists(p): continue
                im = Image.open(p).convert('RGBA'); b = im.getchannel('A').point(lambda v: 255 if v > 4 else 0).getbbox(); b and ims.append((id, im.crop(b), b))
            wide = 1400; x = y = row = 0; place = []
            for id, im, b in sorted(ims, key=lambda t: -t[1].height):
                if x+im.width > wide: x = 0; y += row+4; row = 0
                place.append((id, im, b, x, y)); x += im.width+4; row = max(row, im.height)
            if not place: continue
            sh = Image.new('RGBA', (max(p[3]+p[1].width for p in place), y+row))
            for id, im, b, px, py in place: sh.paste(im, (px, py)); meta['parts'][id] = [px, py, im.width, im.height, b[0], b[1]]+([im.crop((0, 0, im.width//2, im.height)).getchannel('A').point(lambda v: 255 if v > 4 else 0).getbbox()[2]] if kind in ('ears','earsm') else [])   # earrings: how wide one is
            if kind != kind.split('m')[0] or kind == 'skinm': meta['sheets'] |= {id: kind for id, *_r in place}
            f = f'{dest}/{kind}.webp'; sh.save(f, quality=84, method=6, alpha_quality=88); total += os.path.getsize(f)
        json.dump(meta, open(f'{dest}/avatar.json','w'), separators=(',',':'), ensure_ascii=False); print(len(meta['parts']), 'parts', total//1024, 'kB')
