"""The man for the clay portrait and what is made for him alone. Same head size and frame as in avatar.py, so hats and glasses fit both;
the jaw, neck and shoulders are his own. avatar.py renders and packs these together with hers."""
from avatar import *
import clay
def head_man(k):
    mg(k, lambda: [s(0,0,1.50,(.62,.56,.58),k,sub=5), s(0,-.05,1.33,(.575,.505,.45),k,sub=5), s(0,-.10,1.17,(.52,.43,.285),k,sub=5), s(0,-.12,1.08,(.40,.38,.20),k,sub=5), *[s(q*.61,.05,1.44,(.10,.08,.145),k) for q in (-1,1)], cy(0,.04,.90,.225,.50,k)], .025, 14); s(0,-.57,1.375,(.072,.056,.056),k if isinstance(k,str) else '#f6d9ca')
broad = lambda f: lambda: grp(Z0, Z0, f, (1.11,1.04,1))
# ----- hair: (behind the shoulders, in front) -----
none = lambda k: None
def close(k): s(0,.11,1.605,(.640,.578,.572),k,sub=5); two(lambda q: tb(k,.05,[(q*.60,-.10,1.62),(q*.605,-.15,1.48),(q*.59,-.17,1.36)],[1.2,1,.5]))
def swept(k, zs=0): mg(k, lambda: [tb(k,.14,[(.34,-.26,2.10+zs),(.04,-.42,2.13+zs),(-.28,-.46,2.02),(-.52,-.30,1.82)],[.9,1.2,1.1,.5]), tb(k,.12,[(.34,-.10,2.16),(-.05,-.22,2.22+zs),(-.40,-.20,2.08)],[1,1.2,.7]), tb(k,.10,[(.34,-.30,2.06),(.50,-.32,1.92),(.60,-.20,1.70)],[1,1,.4])], .03, 4)
def back_strands(k): mg(k, lambda: [tb(k,.10,[(x,-.41+abs(x)*.40,2.02-abs(x)*.26),(x*1.02,-.22,2.17-abs(x)*.30),(x*.85,.24,2.20-abs(x)*.25)],[.7,1.1,.8]) for x in (-.50,-.38,-.25,-.12,0,.12,.25,.38,.50)], .026, 5)
MHAIR = {
 'short':   (none, lambda k: (cap(k), swept(k))),
 'crew':    (none, lambda k: (cap(k), mg(k, lambda: [s(x,-.35+abs(x)*.30,2.00-abs(x)*.20,(.13,.15,.13),k,(0,x*60,0)) for x in (-.46,-.28,-.09,.09,.28,.46)]+[s(0,.02,2.02,(.58,.54,.21),k,(-6,0,0))], .03, 5))),
 'buzz':    (none, close),
 'quiff':   (none, lambda k: (close(k), mg(k, lambda: [s(0,.10,1.98,(.56,.50,.24),k)]+[tb(k,.15,[(x-.05,-.42+abs(x)*.25,1.98),(x*1.05,-.52+abs(x)*.25,2.15),(x*.95+.06,-.34,2.29-abs(x)*.25),(x*.8+.10,.06,2.20-abs(x)*.2)],[.8,1.15,1.1,.6]) for x in (-.38,-.22,-.05,.12,.28)], .028, 3))),
 'slick':   (none, lambda k: (cap(k), back_strands(k))),
 'curls':   (none, lambda k: (close(k), curl(k, around(9,.44,2.02,.17,.02)+around(6,.24,2.18,.18,.02)+[(x,-.44+abs(x)*.3,1.96,.13) for x in (-.34,-.12,.12,.34)]))),
 'spiky':   (none, lambda k: (cap(k), mg(k, lambda: [tb(k,.12,[(x,y,2.12-abs(x)*.45-abs(y)*.2),(x*1.25,y*1.2-.02,2.30-abs(x)*.40),(x*1.55+.03,y*1.35-.04,2.46-abs(x)*.42)],[1.35,.9,.15]) for x in (-.44,-.22,0,.22,.44) for y in (-.34,.02)], .026, 2))),
 'flattop': (none, lambda k: (close(k), mg(k, lambda: [bx(0,.02,2.16,1.04,.92,.40,k,(4,0,0),.12), s(0,.04,1.96,(.62,.56,.26),k)], .03, 5))),
 'shag':    (lambda k: mg(k, lambda: [s(0,.18,1.26,(.66,.46,.50),k)]+[s(x,.20,.86,(.20,.22,.16),k) for x in (-.42,-.14,.14,.42)], .035, 3), lambda k: (cap(k,.01), mg(k, lambda: [tb(k,.10,[(x*.7,-.38,2.10),(x*1.15,-.53,1.94),(x*1.35+.05,-.50,1.74)],[1.2,1.1,.3]) for x in (-.40,-.22,-.04,.14,.32)]+[tb(k,.12,[(q*.56,-.14,1.80),(q*.67,-.12,1.48),(q*.66,-.10,1.16)],[1,1.1,.35]) for q in (-1,1)], .028, 3))),
 'topknot': (none, lambda k: (s(0,.16,2.30,(.21,.20,.19),k), rg(0,.14,2.16,.14,.04,'~H',(8,0,0)), close(k), back_strands(k))),
 'flow':    (lambda k: mg(k, lambda: [s(0,.20,1.30,(.70,.44,.60),k), s(0,.22,.86,(.66,.36,.34),k)], .04, 5), lambda k: (cap(k), back_strands(k), two(lambda q: tb(k,.13,[(q*.56,-.10,1.80),(q*.67,-.08,1.44),(q*.66,-.12,1.10),(q*.58,-.20,.80)],[1,1.05,1.05,.45])))),
 'locs':    (lambda k: [tb(k,.075,[(x*.9,.30,1.9),(x*1.1,.34,1.3),(x*1.12,.30,.72)],[1,1.05,.8]) for x in [-.66+i*.165 for i in range(9)]], lambda k: (cap(k,-.01), [tb(k,.066,[(x*.3,.0,2.20),(x*.75,-.36+abs(x)*.3,2.08-abs(x)*.12),(x*1.12,-.40+abs(x)*.34,1.84-abs(x)*.18)],[1,1.1,.8]) for x in (-.36,-.20,-.04,.12,.28)], two(lambda q: [tb(k,.070,[(q*.30,.06+j*.02,2.18),(q*(.62+.02*j),-.20+j*.14,1.80),(q*(.68+.03*j),-.20+j*.13,1.36),(q*(.66+.05*j),-.24+j*.13,.92-.05*j)],[1,1.1,1.05,.7]) for j in range(3)]))),
 'mohawk':  (none, lambda k: (close(k), mg(k, lambda: [tb(k,.15,[(0,y,1.98-abs(y)*.12),(0,y*1.08,2.20+y*.12),(q*(.02+.10*(y+.4)),y*1.1,2.42+y*.42)],[1.15,.95,.15]) for y,q in ((-.42,0),(-.24,1),(-.06,-1),(.14,1),(.34,-1))], .024, 2))),
 'afro':    (lambda k: s(0,.22,1.72,(.80,.56,.72),k,sub=5), lambda k: (cap(k), mg(k, lambda: [s(cos(a)*.52,-.10-.12*sin(a),1.78+sin(a)*.46,(.26,.30,.25),k) for a in [pi*(-.06+1.12*i/9) for i in range(10)]]+[s(0,.05,2.18,(.44,.42,.26),k)], .035, 5, .025))),
 'bald':    (none, none),
}
# ----- beards: they follow his jaw and leave the mouth free -----
def jaw(k, r=.13, top=1.44, way=1, bulge=1): return [tb(k,r,[(q*.595,-.13,top),(q*.565,-.24,1.22),(q*.43,-.39,1.02),(q*.20,-.475,.945),(0,-.495,.935)],[.45,.8*bulge,1*bulge,1.05*bulge,1.05*bulge]) for q in (-1,1)]
def tache(k, r=.062, w=.23, drop=.06, curl_=0): return [tb(k,r,[(0,-.575,1.30),(q*w*.5,-.572,1.288),(q*w,-.535,1.29-drop)]+([(q*(w+.09),-.50,1.25),(q*(w+.13),-.475,1.345)] if curl_ else []),[1,1.15,.8,.5,.25] if curl_ else [1,1.15,.35]) for q in (-1,1)]
def mouthgap(): hide(lambda: s(0,-.58,1.185,(.145,.14,.062),'W'))
def bearded(k): return jaw(k,.155)+[s(q*.27,-.455,1.05,(.20,.12,.15),k) for q in (-1,1)]+[s(0,-.50,.985,(.24,.12,.13),k)]+tache(k,.07,.27,.09)+[s(q*.235,-.52,1.15,(.08,.07,.12),k) for q in (-1,1)]
def shadow(k):
    """A day's growth: his own jaw, a hair wider, seen only below the cheekbones."""
    hide(lambda: s(0,-.40,1.70,(.80,.62,.46),'W',sub=5)); mg(k, lambda: [s(0,-.05,1.33,(.585,.515,.46),k,sub=5), s(0,-.10,1.17,(.53,.44,.295),k,sub=5), s(0,-.12,1.08,(.41,.39,.21),k,sub=5)], .02, 8)
BEARD = {
 'stubble':   ('Stubble', lambda k: (mouthgap(), shadow(k))),
 'mustache':  ('Mustache', lambda k: mg(k, lambda: tache(k,.066,.23,.055), .018, 3)),
 'handlebar': ('Handlebar mustache', lambda k: mg(k, lambda: tache(k,.066,.24,.06,1), .016, 2)),
 'goatee':    ('Goatee', lambda k: mg(k, lambda: [s(0,-.51,.985,(.15,.10,.12),k), s(0,-.53,1.07,(.05,.05,.07),k)], .02, 3)),
 'circle':    ('Circle beard', lambda k: (mouthgap(), mg(k, lambda: tache(k,.06,.20,.05)+[tb(k,.055,[(q*.20,-.545,1.25),(q*.235,-.53,1.14),(q*.17,-.52,1.02)],[1,1,1.1]) for q in (-1,1)]+[s(0,-.505,.99,(.20,.10,.10),k)], .02, 3))),
 'vandyke':   ('Musketeer', lambda k: mg(k, lambda: tache(k,.056,.23,.05,1)+[tb(k,.12,[(0,-.52,1.05),(0,-.54,.94),(0,-.55,.76)],[.55,1.05,.12])], .017, 2)),
 'chinstrap': ('Chin strap', lambda k: mg(k, lambda: jaw(k,.075), .02, 3)),
 'chops':     ('Mutton chops', lambda k: mg(k, lambda: [tb(k,.13,[(q*.60,-.12,1.52),(q*.57,-.24,1.28),(q*.45,-.38,1.12),(q*.33,-.46,1.10)],[.5,1,1.2,.5]) for q in (-1,1)], .024, 3)),
 'full':      ('Full beard', lambda k: (mouthgap(), mg(k, lambda: bearded(k)+[s(x,-.49+abs(x)*.25,.90+abs(x)*.12,(.13,.12,.12),k) for x in (-.36,-.18,0,.18,.36)], .026, 2))),
 'long':      ('Long beard', lambda k: (mouthgap(), mg(k, lambda: bearded(k)+[tb(k,.15,[(x,-.47+abs(x)*.22,.96),(x*.95,-.55,.68),(x*.55,-.58,.30-abs(x)*-.5)],[1,1.1,.25]) for x in (-.34,-.17,0,.17,.34)], .028, 2))),
 'braided':   ('Viking braids', lambda k: (mouthgap(), mg(k, lambda: bearded(k)+[s(x,-.49+abs(x)*.25,.90+abs(x)*.12,(.13,.12,.12),k) for x in (-.36,-.18,0,.18,.36)], .026, 2), two(lambda q: (braid(k,[(q*.17,-.56,.84),(q*.18,-.60,.56),(q*.16,-.61,.34)],.095), rg(q*.16,-.61,.27,.05,.024,'~H'), s(q*.16,-.61,.20,(.055,.055,.07),k))))),
}
# ----- clothes, on the same body as hers; broad() widens them -----
def flaps(k, y=-.30, z=.60): two(lambda q: pr(k,[(0,0),(q*.20,.05),(q*.14,.18),(0,.13)][::q],.045,q*.035,y,z,(-34,0,0),.014))
def jacket(k, shine=''): mg(k, lambda: [tb(k,.17,[(q*.40,-.02,.52),(q*.42,-.06,.10),(q*.42,-.06,-.3)],[1,1.25,1.25]) for q in (-1,1)], .03, 3); two(lambda q: tb(shine+k,.178,[(q*.42,.02,.54),(q*.58,.0,.28),(q*.65,-.04,-.10),(q*.65,-.06,-.4)]))
def vest(k): mg(k, lambda: [tb(k,.15,[(q*.30,-.10,.58),(q*.33,-.12,.10),(q*.33,-.12,-.3)],[.9,1.35,1.35]) for q in (-1,1)], .03, 3)
def revers(k): two(lambda q: tb(k,.055,[(q*.25,-.06,.76),(q*.24,-.30,.60),(q*.20,-.44,.36),(q*.09,-.485,.10)],[.8,1.2,1.3,.4]))
def tie(k, bits=None, z=.62, y=-.40): s(0,y-.02,z,(.062,.05,.055),k); pr(k,[(-.040,0),(-.092,-.42),(0,-.53),(.092,-.42),(.040,0)],.045,0,y-.055,z-.03,(-7,0,0),.012); bits and grp((0,y-.055,z-.03),(-7,0,0),lambda:bits(-.026))
def zipper(k='~X', lo=-.3, hi=.62, y=-.46): cp((0,y-.02,lo),(0,y+.07,hi),.017,k)
fur = lambda k, z=.72, R=.30, r=.10, n=13: mg(k, lambda: [s(cos(a)*R,-.03+sin(a)*R*.95,z-.05*(1-sin(a)),r,k) for a in [i*TAU/n for i in range(n)]], .03, 1, .02)
MBODY = {
 'tee-navy':  ('Navy tee', lambda:(torso('#2f4f8f'),neck_ring('#7f9bd1'))),
 'flannel':   ('Lumberjack flannel', lambda:(torso('#c23a35'),[bx(q*(.115+.10*i),-.425+.10*(.115+.10*i)**1.5+.10*max(0,z-.35),z,.098,.03,.098,'#571a1c' if (i+j)%2 else '#8a2a28',(-6,0,q*(8+14*i)),.008) for q in (-1,1) for i in range(3) for j,z in enumerate((.44,.34,.24,.14,.04,-.06,-.16))],bx(0,-.42,.14,.10,.03,.86,'#d9534c',(-6,0,0),.012),buttons('W',(.42,.26,.10,-.06),0,.024),flaps('#c23a35'))),
 'hoodie':    ('Gray hoodie', lambda:(torso('A',.03),mg('A',lambda:[rg(0,.02,.78,.30,.13,'A',(12,0,0)),s(0,.26,.84,(.40,.20,.20),'A')],.03,4),pr('#7c8791',[(-.24,0),(.24,0),(.17,.24),(-.17,.24)],.05,0,-.45,-.14,(-3,0,0),.02),two(lambda q:(cp((q*.08,-.40,.62),(q*.085,-.475,.30),.016,'W'),s(q*.085,-.48,.29,.024,'W'))))),
 'polo':      ('Golf polo', lambda:(torso('#3aa27a'),flaps('W'),bx(0,-.405,.44,.10,.03,.26,'W',(-14,0,0),.01),[s(0,-.425+.02*i,.38+.12*i,.022,'#3aa27a',sub=3) for i in range(2)],two(lambda q:rg(q*.62,-.03,.10,.180,.022,'W',(0,q*8,0))))),
 'suit':      ('Charcoal suit', lambda:(torso('W'),jacket('#454b57'),revers('#363b45'),flaps('W'),tie('~R'),bx(-.33,-.425,.34,.13,.03,.07,'W',(-6,0,8),.01))),
 'varsity':   ('Varsity jacket', lambda:(torso('U',.02,'K'),neck_ring('Y',.075,.76),zipper('~Y'),[s(-.0+.05*0,-.475+.10*max(0,z-.35),z,.032,'~Y',sub=3) for z in (.42,.22,.02,-.18)],pr('K',[(-.10,-.13),(-.03,-.13),(-.03,.05),(-.10,.05),(-.10,.12),(.10,.12),(.10,.05),(.03,.05),(.03,-.13)][::-1],.04,-.25,-.42,.26,(-5,0,-14),.008),two(lambda q:[rg(q*.63,-.04,z,.185,.022,'Y',(0,q*5,0)) for z in (-.02,-.12)]))),
 'mechanic':  ('Garage coveralls', lambda:(torso('#4f6f94',.01),flaps('#4f6f94'),zipper(),bx(-.25,-.44,.30,.22,.03,.11,'W',(-6,0,-12),.02),cp((-.31,-.46,.30),(-.19,-.475,.30),.012,'R'),bx(.25,-.44,.26,.20,.04,.20,'#42607f',(-6,0,12),.02),cp((.25,-.47,.28),(.25,-.45,.48),.022,'~X'),rg(.25,-.45,.50,.036,.018,'~X',(84,0,0)))),
 'racer':     ('Racing suit', lambda:(torso('~R',.01),neck_ring('W',.075,.76),zipper(),two(lambda q:(tb('W',.045,[(q*.30,-.28,.62),(q*.24,-.41,.30),(q*.24,-.43,-.3)]),bx(q*.40,-.36,.36,.12,.03,.10,'~Y' if q>0 else '~B',(-6,0,q*34),.02))),cy(0,-.45,.16,.13,.04,'W',(86,0,0)),pr('Z',[(-.03,-.07),(.01,-.07),(.07,.07),(-.06,.07),(-.06,.04),(.02,.04)],.02,0,-.485,.16,(-4,0,0),.003))),
 'fire':      ('Firefighter coat', lambda:(torso('#c79a3c',.03),neck_ring('#8d6a22',.09,.76),stripes_(('!L',),(.22,-.10),.035,.034),bx(0,-.455,.14,.13,.05,.84,'#a97f2c',(-4,0,0),.02),[bx(0,-.495,z,.16,.03,.045,'~X',(-4,0,0),.01) for z in (.42,.06)],two(lambda q:rg(q*.63,-.04,.0,.195,.03,'!L',(0,q*6,0))))),
 'karate':    ('Black belt gi', lambda:(torso('W',.01),two(lambda q:tb('Z',.050,[(q*.27,.04,.77),(q*.18,-.30,.60),(q*-.05,-.44,.28),(q*-.16,-.45,.10)])),lt('Z',[(0,.0),(.548,.0),(.553,.12),(0,.12)],warp=lambda a,q,z:q*(1-.22*abs(sin(a)))),s(0,-.47,.06,(.085,.055,.075),'Z'),two(lambda q:cp((q*.03,-.48,.03),(q*.15,-.49,-.20),.04,'Z')))),
 'bomber':    ('Aviator jacket', lambda:(torso('*#6b4227',.02),torso('#6b4227',.022),fur('E',.74,.29,.105),zipper('~J'),two(lambda q:(bx(q*.27,-.43,.06,.20,.04,.05,'#54321c',(-4,0,q*14),.015),s(q*.27,-.46,.06,.018,'~J',sub=3))),pr('~Y',[(-.17,.02),(-.05,.03),(0,-.02),(.05,.03),(.17,.02),(.06,-.03),(0,-.06),(-.06,-.03)][::-1],.03,-.26,-.43,.36,(-6,0,-12),.006))),
 'norse':     ('Norse tunic', lambda:(torso('#5f7a58'),fur('#8a6b4d',.70,.34,.125,15),two(lambda q:cy(q*.24,-.44,.50,.07,.04,'~Y',(80,0,0),b=.012)),tb('~Y',.016,[(-.24,-.47,.48),(0,-.52,.36),(.24,-.47,.48)]),lt('N',[(0,-.06),(.548,-.06),(.553,.05),(0,.05)],warp=lambda a,q,z:q*(1-.22*abs(sin(a)))),bx(0,-.45,-.005,.16,.05,.14,'~Y',(-2,0,0),.03),stripes_(('~J',),(.20,),.004,.018))),
 'puffer':    ('Puffer vest', lambda:(torso('#3d4a5c'),mg('O',lambda:[rg(0,-.01,z,.44+.03*(z<.3)-.10*(z>.45),.115,'O',Z0,(1,.80,1)) for z in (.52,.34,.16,-.02,-.20)],.028,2),rg(0,.0,.74,.26,.085,'O',(8,0,0)),zipper('~Z',-.3,.60,-.50))),
 'sheriff':   ('Sheriff’s vest', lambda:(torso('K'),flaps('K'),vest('N'),star('~Y',.12,.035,-.27,-.43,.28,(-5,0,-12),5,.45,.01),[s(-.27+cos(a)*.12,-.445+.03*cos(a)*-1,.28+sin(a)*.12,.020,'~Y',sub=3) for a in [pi/2+i*TAU/5 for i in range(5)]],buttons('~J',(.16,.0,-.16),.12,.024),s(0,-.40,.60,(.05,.04,.05),'R'),two(lambda q:pr('R',[(0,0),(q*.12,-.06),(q*.08,-.20)][::q],.04,q*.01,-.42,.58,(-14,0,0),.012)))),
 'angler':    ('Fishing vest', lambda:(torso('#7fa3b8'),flaps('#7fa3b8'),vest('#8b8a5a'),two(lambda q:[(bx(q*.31,-.445,z,.20,.06,.17,'#767548',(-4,0,q*16),.025),bx(q*.31,-.475,z+.06,.21,.03,.06,'#9a9966',(-4,0,q*16),.012)) for z in (.24,-.02)]),s(-.29,-.46,.44,.045,'~R'),cp((-.29,-.47,.42),(-.25,-.48,.34),.012,'W'),s(.27,-.46,.45,(.05,.02,.03),'~Y'))),
 'soccer':    ('Soccer stripes', lambda:(torso('W',0,'#2f6fd0'),[tb('#2f6fd0',.055,[(x*.80,-.33+abs(x)*.18,.58),(x,-.385+abs(x)*.30,.24),(x*1.02,-.385+abs(x)*.30,-.3)]) for x in (-.36,-.12,.12,.36)],neck_ring('Y',.055),cy(-.24,-.44,.36,.065,.03,'~Y',(84,0,-12),b=.01))),
 # from events
 'velvet':    ('Velvet dinner jacket', lambda:(torso('W'),jacket('#8f1f3d'),revers('Z'),bow('~Z',0,-.36,.68,.75),buttons('~Z',(.36,.20),0,.024),hrt('~R',.12,.05,-.32,-.44,.38,(-6,0,-10),.012))),
 'luckyvest': ('Lucky green vest', lambda:(torso('W'),vest('G'),buttons('~Y',(.20,.06,-.08),.10,.03),bow('F',0,-.36,.68,.75),[hrt('L',.10,.035,-.30+u,-.46,.32+v,(0,a,0),.01) for u,v,a in ((0,.055,0),(-.055,-.02,-112),(.055,-.02,112))],cp((-.30,-.46,.30),(-.28,-.46,.20),.012,'L'))),
 'groom':     ('White dinner jacket', lambda:(torso('#eef0f2'),jacket('W'),revers('K'),bow('~Z',0,-.36,.68,.78),buttons('~Z',(.38,.22),0,.026),flower(-.33,-.45,.40,'R','Y',.075,(80,0,-16)),leaf('F',-.27,-.45,.33,(0,50,0),.32))),
}
# ----- hats -----
def bill(k, r=.36, y=-.56, z=Z-.01, th=.05): cy(0,y,z,r,th,k,(11,0,0),b=.02)
def pinch(k): mg(k, lambda: [s(q*.15,.10,Z+.28,(.34,.44,.29),k) for q in (-1,1)]+[cy(0,.10,Z+.11,.565,.24,k)], .035, 5)
MHAT = {
 'ballcap':  ('Ball cap', 1.97, lambda:(dome('B',.50),bill('R'),s(0,.10,Z+.50,.045,'R'),[tb('#1d56ae',.012,[(cos(a)*R*1.0,.10+sin(a)*R*.99,Z+.06),(cos(a)*R*.80,.10+sin(a)*R*.8,Z+.33),(0,.10,Z+.49)]) for a in (-pi/2+.62,-pi/2-.62)],star('W',.13,.04,0,-.50,Z+.20,(26,0,0),b=.01))),
 'fedora':   ('Detective’s fedora', 1.95, lambda:(brim('#59606b',.30,wave=.02),pinch('#59606b'),band('Z',Z+.08,.06,.565),leaf('R',.44,-.36,Z+.18,(0,-60,0),.6))),
 'rancher':  ('Cowboy hat', 1.95, lambda:(mg('#4a3021',lambda:[lt('#4a3021',[(0,0),(R+.42,0),(R+.44,.03),(R+.42,.06),(0,.06)],0,.10,Z,(6,0,0),1,warp=lambda a,q,z:q*(1-.26*sin(a)**2))],.03,2),pinch('#4a3021'),band('K',Z+.08,.040,.572),bx(0,-.49,Z+.05,.14,.04,.11,'~X',(6,0,0),.02),two(lambda q:mg('#4a3021',lambda:[tb('N',.06,[(q*1.0,-.36,Z+.06),(q*1.10,.10,Z+.20),(q*1.0,.50,Z+.06)])],.03,2)))),
 'flatcap':  ('Newsboy cap', 1.97, lambda:(mg('#8d7355',lambda:[s(0,.06,2.04,(.73,.70,.23),'T',(8,0,0)),s(0,-.20,2.00,(.62,.44,.17),'T',(14,0,0))],.03,4),s(0,-.62,1.93,(.44,.26,.05),'#6b543a',(16,0,0)),s(0,.06,2.27,.045,'#6b543a'),[tb('#6b543a',.011,[(cos(a)*.66,.06+sin(a)*.62,2.09),(cos(a)*.36,.06+sin(a)*.34,2.23),(0,.06,2.265)]) for a in (-1.0,-2.14,-1.57)])),
 'hardhat':  ('Builder’s hard hat', 1.96, lambda:(brim('~Y',.12),dome('~Y',.54,R+.01),[tb('~Y',.05,[(x,-.52+abs(x)*.4,Z+.14),(x,-.30,Z+.42),(x,.12,Z+.56),(x,.5,Z+.36)]) for x in (-.16,.16)],tb('~Y',.06,[(0,-.56,Z+.12),(0,-.32,Z+.44),(0,.12,Z+.59),(0,.5,Z+.38)]))),
 'firehat':  ('Fire helmet', 1.95, lambda:(brim('~R',.24),dome('~R',.54,R-.02),[tb('~R',.035,[(cos(a)*.64,.10+sin(a)*.62,Z+.08),(cos(a)*.48,.10+sin(a)*.46,Z+.36),(0,.10,Z+.55)]) for a in [i*TAU/8+TAU/16 for i in range(8)]],pr('~Y',[(-.15,.0),(.15,.0),(.19,.20),(0,.38),(-.19,.20)],.05,0,-.60,Z+.06,(16,0,0),.015),pr('~R',[(-.06,0),(.06,0),(.075,.09),(0,.17),(-.075,.09)],.04,0,-.62,Z+.14,(16,0,0),.008))),
 'fishing':  ('Fishing hat', 1.95, lambda:(lt('#8f9468',[(0,-.02),(R+.20,-.14),(R+.22,-.11),(R*.92,.10),(R*.86,.36),(R*.62,.46),(0,.47)],0,.10,Z+.02,(6,0,0),2),band('#6d724a',Z+.13,.045,.605),s(-.34,-.44,Z+.20,.05,'~R'),cp((-.34,-.47,Z+.18),(-.26,-.50,Z+.08),.014,'W'),s(.30,-.48,Z+.18,(.09,.03,.045),'~S',(0,-20,0)),pr('~S',[(-.03,-.04),(.05,0),(-.03,.04)][::1],.03,.41,-.45,Z+.21,(0,0,0),.005))),
 'bowler':   ('Bowler hat', 1.95, lambda:(brim('Z',.17,th=.07),dome('Z',.52,.60),band('#4a4744',Z+.09,.055,.605))),
 'bandana':  ('Red bandana', 1.97, lambda:(dome('R',.42,R+.005),band('M',Z+.02,.035),[s(cos(a)*r_*R*1.0,.10+sin(a)*r_*R,Z+z_,(.040,.040,.030),'W',(45,0,0),3) for a,r_,z_ in ((-1.57,.95,.17),(-1.05,.96,.15),(-2.09,.96,.15),(-.55,.98,.13),(-2.6,.98,.13),(-1.3,.76,.31),(-1.85,.76,.31),(-.8,.78,.29),(-2.35,.78,.29))],s(.66,.20,Z+.04,.10,'R'),pr('R',[(0,0),(.26,-.16),(.20,-.30),(.06,-.12)][::-1],.05,.68,.16,Z+.02,(0,0,0),.02),pr('R',[(0,0),(.10,-.32),(-.02,-.36),(-.04,-.08)][::-1],.05,.70,.14,Z+.0,(0,0,0),.02))),
 'sombrero': ('Fiesta sombrero', 1.95, lambda:(lt('J',[(0,0),(R+.10,-.02),(R+.42,.06),(R+.47,.17),(R+.41,.14),(R+.08,.05),(0,.05)],0,.08,Z,(6,0,0),1),lt('J',[(0,0),(.58,0),(.52,.16),(.34,.46),(.22,.58),(0,.60)],0,.10,Z,(6,0,0),2),band('R',Z+.09,.05,.575),band('F',Z+.19,.035,.515),[s(cos(a)*(R+.44),.08+sin(a)*(R+.44),Z+.17-.10*sin(a),.045,'RGYBH'[i%5],sub=3) for i,a in enumerate([pi*1.04+pi*.92*j/12 for j in range(13)])])),
 'race':     ('Racing helmet', 1.98, lambda:(dome('~W',.56,R+.05,Z-.02),tb('~R',.10,[(0,-.60,Z+.10),(0,-.36,Z+.42),(0,.10,Z+.53),(0,.5,Z+.36)]),two(lambda q:cy(q*.70,.02,Z-.02,.10,.06,'~X',(0,90,0))),rg(0,.09,Z+.09,R+.055,.085,'~#27474d',(8,0,0),(1,.97,1.25)))),
 # from events
 'trapper':  ('Trapper hat', 1.96, lambda:(dome('#4d3222',.52),mg('#a07c56',lambda:[s(x,-.50+x*x*.55,Z+.15,(.16,.12,.17),'#a07c56') for x in (-.50,-.34,-.17,0,.17,.34,.50)],.03,2,.025),two(lambda q:(mg('#a07c56',lambda:[s(q*.68,.02,1.74,(.13,.22,.20),'#a07c56'),s(q*.71,-.02,1.46,(.13,.20,.22),'#a07c56'),s(q*.68,-.04,1.24,(.10,.14,.12),'#a07c56')],.03,2,.025))))),
 'duckcap':  ('Duckling cap', 1.97, lambda:(dome('Y',.54,R+.01),s(0,-.64,Z+.06,(.34,.24,.055),'O',(10,0,0)),s(0,-.62,Z-.01,(.28,.20,.045),'#d9661a',(10,0,0)),two(lambda q:(s(q*.24,-.47,Z+.30,(.085,.06,.10),'~Z'),s(q*.24-.025,-.53,Z+.34,.028,'~W',sub=3))),[tb('Y',.05,[(x*.3,.10,Z+.50),(x,.08,Z+.62),(x*1.8+.04,.06,Z+.68)],[1.2,.9,.3]) for x in (-.07,.02,.10)])),
 'boater':   ('Garden party boater', 1.95, lambda:(brim('E',.27,th=.06),top('E',.32,.565,flare=1.0),lt('U',[(.50,0),(.582,0),(.582,.13),(.50,.13)],0,.12,Z+.05,(6,0,0),1),rg(0,.115,Z+.115,.583,.018,'W',(6,0,0)),flower(.40,-.36,Z+.14,'W','Y',.10,(74,0,40)))),
 'pumpkin':  ('Pumpkin hat', 1.98, lambda:(mg('O',lambda:[s(cos(a)*.40,.10+sin(a)*.38,Z+.22,(.34,.33,.34),'O') for a in [i*TAU/9 for i in range(9)]]+[s(0,.10,Z+.24,(.48,.46,.30),'O')],.03,2),tb('F',.07,[(0,.10,Z+.48),(.04,.10,Z+.62),(.14,.08,Z+.70)],[1.4,1,.8]),leaf('G',.20,-.02,Z+.55,(0,16,-30),.9),two(lambda q:pr('Z',[(-.09,-.05),(.09,-.05),(0,.10)],.10,q*.20,-.58,Z+.28,(0,0,q*16),.01)),tb('Z',.030,[(-.24,-.585,Z+.13),(-.10,-.625,Z+.07),(0,-.605,Z+.10),(.10,-.625,Z+.07),(.24,-.585,Z+.13)],smooth=False))),
 'pilgrim':  ('Pilgrim hat', 1.95, lambda:(brim('Z',.28),lt('Z',[(0,0),(.56,0),(.42,.60),(.39,.64),(0,.64)],0,.12,Z,(6,0,0),1),lt('W',[(.50,0),(.565,0),(.535,.15),(.47,.15)],0,.12,Z+.045,(6,0,0),1),bx(0,-.475,Z+.09,.22,.05,.20,'~Y',(12,0,0),.03),bx(0,-.50,Z+.095,.12,.05,.10,'W',(12,0,0),.02))),
}
# ----- glasses -----
MFACE = {
 'square':   ('Square black frames', lambda:(lens(None,rr(.34,.27,.05,4),'~Z',w=.036),bridge('~Z',.032),temples('~Z',.028))),
 'tortoise': ('Tortoiseshell shades', lambda:(lens('~#4b3a2c',[(-.17,.10),(0,.13),(.19,.13),(.18,.0),(.11,-.13),(-.05,-.14),(-.15,-.06)],'~#8a5426',w=.034),bridge('~#8a5426',.03),temples('~#8a5426',.028),two(lambda q:cp((q*EX-.07,EY-.075,EZ+.03),(q*EX-.02,EY-.075,EZ+.07),.011,'W')))),
 'browline': ('Professor’s browlines', lambda:(lens(None,ov(.165,.15,24),'~Y',w=.016),two(lambda q:tb('~#4a2a18',.040,[(q*EX+q*x*cos(rad(14)),EY-.03+x*sin(rad(14))+.02,EZ+z) for x,z in ((-.17,.07),(-.09,.135),(.06,.15),(.18,.09))],[.7,1,1,.7])),bridge('~Y',.018),temples('~#4a2a18',.024))),
 'sport':    ('Sport wraparounds', lambda:(two(lambda q:pr('~O',[(q*x,z) for x,z in ((.02,-.02),(.10,-.11),(.28,-.13),(.46,-.03),(.50,.10),(.30,.13),(.02,.09))][::q],.035,0,EY-.045,EZ,(0,0,q*9),.012)),two(lambda q:tb('~Z',.028,[(q*.0,EY-.06,EZ+.10),(q*.28,EY-.04,EZ+.135),(q*.50,EY+.06,EZ+.10),(q*.64,-.24,EZ+.05),(q*.66,.0,EZ+.02)])))),
 'ski':      ('Ski goggles', lambda:(pr('~#e88a3a',rr(.84,.34,.16),.05,0,EY-.02,EZ+.02,b=.015),tb('W',.055,[(x,EY-.03+abs(x)*.22,EZ+.02+z) for x,z in rr(.90,.40,.18,4)],closed=True),temples('U',.06),cp((-.28,EY-.075,EZ+.05),(-.18,EY-.08,EZ+.12),.018,'W'))),
 'pixel':    ('Pixel shades', lambda:(two(lambda q:[bx(q*.045+q*.082*i,EY-.045+.010*i,EZ+z,.086,.05,.086,'W' if (i,j) in ((2,0),(3,1)) else 'Z',r=.004) for j,z in enumerate((.085,.0,-.085)) for i in ((0,1,2,3,4,5),(1,2,3,4),(2,3))[j]]),temples('Z',.03))),
 # from events
 'phantom':  ('Phantom mask', lambda:(mg('W',lambda:[s(EX+.03,EY+.09,EZ+.06,(.245,.12,.27),'W',(0,0,16)),s(EX+.10,EY+.12,EZ-.14,(.17,.11,.17),'W',(0,0,20))],.02,4),s(EX,EY-.022,EZ,(.105,.03,.085),'Z',(0,0,8)),s(EX-.03,EY-.055,EZ+.03,(.024,.012,.024),'W',sub=3))),
}
# ----- round his neck, and at his ears -----
def pendant(k='~X'): chain(k)
MNECK = {
 'dogtags':   ('Dog tags', lambda:(chain('~X',.012),grp((-.035,-.49,.36),(-8,10,0),lambda:pr('~X',rr(.13,.21,.06),.02,b=.005)),grp((.045,-.505,.33),(-8,-12,0),lambda:(pr('*X',rr(.13,.21,.06),.02,b=.005),[cp((-.035,-.018,z),(.035,-.018,z),.006,'D') for z in (.03,0,-.03)])))),
 'goldchain': ('Gold chain', lambda:[rg(cos(a)*.33,-.08+sin(a)*.38,.50+.22*(1+sin(a))**.8,.040,.017,'~Y',(90 if i%2 else 20,0,math.degrees(a)+90),(1.25,1,1)) for i,a in enumerate([pi+pi*j/20 for j in range(21)])]),
 'silver':    ('Silver rope chain', lambda:[s(cos(a)*.30,-.08+sin(a)*.34,.58+.16*(1+sin(a))**.8,(.030,.024,.022),'~X',(0,35,math.degrees(a)),3) for a in [pi+pi*j/30 for j in range(31)]]),
 'necktie':   ('Striped necktie', lambda:tie('U',lambda y:[cp((-.048-.010*i,y,-.10-i*.095),(.048+.010*i,y,-.04-i*.095),.015,'R' if i%2 else 'W') for i in range(4)])),
 'bandana':   ('Cowboy bandana', lambda:(rg(0,-.02,.76,.27,.075,'R',(10,0,0)),pr('R',[(-.30,.10),(0,-.26),(.30,.10),(0,.14)],.06,0,-.40,.56,(-24,0,0),.03),[s(x,-.455+.14*(z-.5),z,.022,'W',sub=3) for x,z in ((-.12,.60),(.12,.60),(0,.52),(-.06,.44),(.07,.43),(0,.64))])),
 'bolo':      ('Bolo tie', lambda:(two(lambda q:tb('N',.022,[(q*.25,.04,.78),(q*.13,-.34,.62),(q*.03,-.43,.46),(q*.06,-.47,.10)])),two(lambda q:cp((q*.06,-.475,.10),(q*.065,-.48,.02),.030,'~X')),cy(0,-.455,.47,.085,.04,'~X',(80,0,0),b=.012),s(0,-.48,.47,(.055,.025,.06),'~Q'))),
 'compass':   ('Explorer’s compass', lambda:(chain('~J'),cy(0,-.49,.36,.125,.05,'~J',(84,0,0),b=.015),cy(0,-.515,.36,.098,.02,'W',(84,0,0),b=.004),pr('~R',[(-.018,0),(.018,0),(0,.075)],.015,0,-.533,.36,(-6,30,0),.002),pr('B',[(-.018,0),(0,-.075),(.018,0)],.015,0,-.533,.36,(-6,30,0),.002),rg(0,-.49,.505,.026,.010,'~J',(86,0,0)))),
 'anchor':    ('Anchor pendant', lambda:(chain('~X'),rg(0,-.49,.46,.035,.013,'~X',(86,0,0)),cp((0,-.49,.43),(0,-.50,.23),.020,'~X'),cp((-.055,-.49,.39),(.055,-.49,.39),.015,'~X'),tb('~X',.020,[(-.10,-.49,.30),(-.07,-.50,.235),(0,-.50,.21),(.07,-.50,.235),(.10,-.49,.30)],[.5,1,1.1,1,.5]))),
 'tooth':     ('Shark tooth necklace', lambda:(chain('N',.018),two(lambda q:[s(q*(.10+.055*i),-.475+.02*i,.425+.012*i*i,.024,'NTE'[i%3],sub=3) for i in range(3)]),pr('W',[(-.075,.05),(-.05,-.05),(.0,-.17),(.05,-.05),(.075,.05),(0,.07)],.045,0,-.49,.39,(-8,0,0),.014),cp((-.055,-.51,.44),(.055,-.51,.44),.018,'~X'))),
 'whistle':   ('Coach’s whistle', lambda:(chain('R',.018),cy(.0,-.49,.36,.075,.09,'~Y',(0,90,0),b=.015),bx(.0,-.555,.405,.08,.13,.05,'~Y',r=.012),rg(0,-.45,.45,.026,.010,'~X',(86,0,0)))),
 'camera':    ('Travel camera', lambda:(two(lambda q:tb('N',.026,[(q*.26,.06,.80),(q*.26,-.30,.62),(q*.22,-.44,.30)])),bx(0,-.47,.18,.46,.14,.26,'#2f3338',(-4,0,0),.04),bx(0,-.475,.255,.47,.142,.08,'~X',(-4,0,0),.02),cy(0,-.57,.17,.105,.12,'~Z',(86,0,0),b=.02),cy(0,-.635,.17,.070,.02,'~B',(86,0,0),b=.004),s(.15,-.555,.27,(.04,.02,.025),'W',sub=3),cy(-.15,-.47,.33,.035,.04,'~R'))),
 # from events
 'lovetie':   ('Heart tie', lambda:tie('~H',lambda y:[hrt('W',.075,.02,x,y,z,Z0,.004) for x,z in ((0,-.12),(-.022,-.25),(.026,-.38))])),
 'eggtie':    ('Easter egg tie', lambda:tie('S',lambda y:[s(x,y,z,(.034,.014,.045),k,sub=3) for x,z,k in ((0,-.10,'Y'),(-.026,-.21,'H'),(.030,-.31,'W'),(-.018,-.42,'L'))])),
 'carnation': ('Carnation boutonniere', lambda:(mg('P',lambda:[s(-.30+cos(a)*.055*(i>0),-.47,.42+sin(a)*.055*(i>0),.052,'P') for i,a in enumerate([j*TAU/6 for j in range(7)])],.015,1,.014),s(-.30,-.52,.42,.032,'H',sub=3),cp((-.30,-.46,.37),(-.26,-.475,.22),.014,'F'),leaf('G',-.22,-.47,.30,(0,-40,0),.38),leaf('G',-.33,-.47,.30,(0,46,0),.34))),
}
MEARS = {
 'onyx':       ('Onyx studs', ears(lambda q:(s(0,-.055,.05,.050,'~Z'),rg(0,-.05,.05,.052,.012,'~X',(90,0,0))))),
 'diamond':    ('Diamond studs', ears(lambda q:(cy(0,-.05,.05,.052,.04,'~X',(90,0,0),b=.01),cone(0,-.115,.05,.045,.05,'!#e8f6ff',(-90,0,0),.022)))),
 'silverhoop': ('Silver hoops', ears(lambda q:rg(0,-.02,-.005,.068,.022,'~X',(90,q*20,0)))),
 'plugs':      ('Wooden plugs', ears(lambda q:(cy(0,-.05,.04,.075,.07,'N',(90,0,0),b=.015),rg(0,-.085,.04,.045,.008,'T',(90,0,0)),rg(0,-.085,.04,.022,.007,'T',(90,0,0))))),
 'bar':        ('Steel bars', ears(lambda q:(cp((-.075,-.05,.085),(.075,-.05,.0),.015,'~X'),s(-.085,-.05,.09,.032,'~X',sub=3),s(.085,-.05,-.005,.032,'~X',sub=3)))),
 'fang':       ('Tooth drops', ears(lambda q:(hook('~X'),tb('W',.036,[(0,0,-.02),(q*.012,0,-.09),(q*-.012,0,-.17)],[1,.9,.12]),cy(0,0,-.015,.036,.035,'~X',b=.008)))),
}
# What the two of them share: her costumes in his cut, and the hats, glasses and pendants that suit anyone. Everything else of hers is hers.
BOTH = {
 'body': 'tee-stripe sweater dungarees apron chefcoat raincoat peacoat sailor hero denim leather hawaiian doctor pirate astronaut jersey pajamas xmas witch dino bee royal knight vest tux',
 'hat':  'crown beret beanie party tophat santahat chefhat pirate wizard gradcap propeller headphones viking sailorhat lucky samhat antennae gears toadstool strawhat halo dinohood tricorn service',
 'face': 'round reading shades aviators stars monocle movie snorkel goggles eyepatch', 'neck': 'star scarf bowtie medal lei bell key dove poppy jubilee rosette spyglass dreidel tape', 'ears': 'studs bolts'}
BOTH = {k: v.split() for k, v in BOTH.items()}
HERS = [f'{kind}-{n}' for kind, table in (('body',BODY),('hat',HAT),('face',FACE),('neck',NECK),('ears',EARS)) for n in table if n not in BOTH[kind]]
def jobs_man():
    """(part, sheet, name, build): his own things get sheets of their own, so a phone fetches only what its portrait needs."""
    his = lambda: hide(lambda: head_man('W'))
    yield 'skin-m', 'skinm', '', lambda: head_man(skin())
    for n, (b, f) in MHAIR.items():
        if n == 'bald': continue
        yield f'hair-m{n}-back', 'hairm', '', lambda b=b: b(WHITE)
        yield f'hair-m{n}', 'hairm', '', lambda f=f: (his(), f(WHITE))
    for n, (name, f) in BEARD.items(): yield f'beard-{n}', 'beard', name, lambda f=f: (his(), f(WHITE))
    for n in BOTH['body']:
        yield f'body-{n}-m', 'bodym', '', lambda f=BODY[n][1]: (his(), broad(f)())
        if n in BACK: yield f'body-{n}-m-back', 'bodym', '', broad(BACK[n])
    for n, (name, f) in MBODY.items(): yield f'body-{n}', 'bodym', name, lambda f=f: (his(), broad(f)())
    for n, (name, clip, f) in MHAT.items(): yield f'hat-{n}', 'hatm', name, lambda f=f: (hide(lambda: (head_man('W'), cap('W'))), f())
    for n, (name, f) in MFACE.items(): yield f'face-{n}', 'facem', name, lambda f=f: (his(), f())
    for n, (name, f) in MNECK.items(): yield f'neck-{n}', 'neckm', name, lambda f=f: (hide(lambda: (head_man('W'), broad(lambda: torso('W',-.02))())), f())
    for n, (name, f) in MEARS.items(): yield f'ears-{n}', 'earsm', name, lambda f=f: (his(), f())
